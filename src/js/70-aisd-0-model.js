/* 70-aisd-0-model.js: AI System Design. The serving maths behind every GPU number in the module, and the module's place
   in the learning catalog. The lessons themselves are System Design lessons (content/ai-sd/, shown by 12-design.js in
   the AI deck), so this file only adds what is new: how fast a GPU server generates tokens and what that costs.

   The GPU model (aiServe) is a roofline estimate, the method serving engineers use on a whiteboard:
   - Weights: parameters × bytes per parameter. They must fit in GPU memory (split over `tp` GPUs with tensor parallelism).
   - KV cache: every token in a running request keeps a key and a value per layer: 2 × layers × KV heads × head size ×
     2 bytes (16-bit cache). Memory left after the weights, divided by one request's cache, is how many requests fit
     in one batch.
   - Decode (one new token for every request in the batch) must read all the weights and every request's cache from
     GPU memory once per step, so a step takes (weights + cache) ÷ memory bandwidth, unless the arithmetic
     (2 × parameters FLOPs per token) takes longer. Each request gets one token per step.
   - Prefill (reading the prompt) is arithmetic-bound: 2 × parameters × prompt tokens FLOPs, done once per request.
     Servers read new prompts in chunks inside the same steps (chunked prefill), so a step must also do the arithmetic
     for the prompts arriving while it runs: B ÷ output tokens new requests a step.
   - A replica finishes batch ÷ (output tokens × step) requests a second; each user gets one token per step.
   Stated assumptions: 90% of GPU memory is usable, memory runs at 80% of its peak bandwidth and arithmetic at 50% of
   peak (dense, no sparsity), tensor-parallel communication is ignored, one scheduler admits at most 256 requests at once.
   These give the right shape and order of magnitude; real engines differ by tens of percent. No AI model runs here. */

/* GPU spec sheets (NVIDIA, checked 2026-12-08): H100 SXM 80 GB, 3.35 TB/s, 1,979 TFLOPS BF16 with sparsity (989 dense);
   L4 24 GB, 300 GB/s, 242 TFLOPS FP16 with sparsity (121 dense). Hourly prices: AWS us-east-1 on-demand list prices
   checked 2026-12-08: p5.48xlarge (8 × H100) $55.04/h, so $6.88 per GPU; g6.xlarge (1 × L4) $0.8048/h. */
import { RM, lrOn, store } from './00-core.js';
import { setMode } from './00d-modes.js';
import { lrTrack } from './07a-catalog.js';
import { sd } from './12-design.js';
import { PL_CAP, PL_COST, PL_MS, SD_KIND, SD_RIG } from './12-parts.js';
import { sdNextDeck } from './12z-sd-start.js';
import { Rig, RigModel } from './17-rig.js';
import { SD_PROBLEMS } from './gen/design.SD_PROBLEMS.js';
import { SD_CONCEPTS } from './gen/design.SD_CONCEPTS.js';
import { AI_CATALOG } from './gen/design.AI_CATALOG.js';
import { AI_CONCEPT_CATALOG } from './gen/design.AI_CONCEPT_CATALOG.js';
export const AI_GPUS = {
  h100:{name:'H100', mem:80e9, bw:3.35e12, flops:989e12, usd:6.88, note:'H100 SXM: 80 GB, 3.35 TB/s, 989 dense TFLOPS; $6.88 an hour (one of the 8 GPUs in an AWS p5.48xlarge at $55.04/h)'},
  l4:  {name:'L4',   mem:24e9, bw:300e9,  flops:121e12, usd:0.8048, note:'L4: 24 GB, 300 GB/s, 121 dense TFLOPS; $0.80 an hour (AWS g6.xlarge)'},
};
/* model shapes: parameters, layers, KV heads, head size and hidden width, as published for the Llama 3.2 1B and Llama 3 8B and 70B architectures */
export const AI_MODELS = {
  '1b': {name:'1B model',  params:1.24e9,  layers:16, kvHeads:8, headDim:64,  hidden:2048},
  '8b': {name:'8B model',  params:8.03e9,  layers:32, kvHeads:8, headDim:128, hidden:4096},
  '70b':{name:'70B model', params:70.6e9,  layers:80, kvHeads:8, headDim:128, hidden:8192},
};
export const AI_MEM_USE = .9, AI_BW_EFF = .8, AI_MFU = .5, AI_MAX_BATCH = 256, AI_STATIC_CTX = 4096;
export const aiKvPerToken = M=> 2 * M.layers * M.kvHeads * M.headDim * 2;      /* bytes: K and V, every layer, 16-bit */

/* o: {gpu, model, bits (16|8|4), tp (GPUs per copy), prompt, output (tokens), batching (true|false), paged (true|false),
       batch (run at most this many at once), shared (prompt tokens every request shares, cached once: prefix caching),
       extra (bytes of GPU memory held by something else, such as LoRA adapters)} */
export function aiServe(o){
  const G = AI_GPUS[o.gpu || 'h100'], M = AI_MODELS[o.model || '8b'];
  const tp = Math.max(1, o.tp || 1), P = Math.max(1, o.prompt || 1000), O = Math.max(1, o.output || 250), bits = o.bits || 16;
  const paged = o.paged!==false, sh = paged ? Math.max(0, Math.min(o.shared || 0, P - 1)) : 0;
  const weights = M.params * bits/8, mem = tp * G.mem * AI_MEM_USE, kvTok = aiKvPerToken(M);
  const kvFree = mem - weights - (o.extra || 0) - sh * kvTok, fits = mem - weights - (o.extra || 0) > 0;
  /* paged cache keeps only the tokens a request really has (on average its own prompt and half its answer; a shared
     prefix is kept once for everyone); a static cache reserves the whole context window for every request */
  const own = P - sh + O/2, ctx = paged ? own : Math.max(AI_STATIC_CTX, P + O), kvSeq = kvTok * ctx;
  const memBatch = fits && kvFree > 0 ? Math.floor(kvFree / kvSeq) : 0;
  const cap = o.batch ? Math.max(1, Math.round(o.batch)) : o.batching===false ? 1 : AI_MAX_BATCH;
  const batch = memBatch < 1 ? 0 : Math.min(cap, AI_MAX_BATCH, memBatch);
  const bw = tp * G.bw * AI_BW_EFF, fl = tp * G.flops * AI_MFU;
  /* chunked prefill: in steady state every step writes one token for each of the B running requests and also reads the
     prompts of the requests that replace finished ones (B ÷ O new requests a step, P − shared tokens each). The step is
     as slow as the larger of reading memory and doing that arithmetic, so reading prompts is free while a step is
     memory-bound and slows everyone once it is not. A server running one request at a time has nothing to hide a
     prompt behind, so it reads each prompt on its own before decoding. */
  const read = B=> weights + sh * kvTok + B * kvTok * own;           /* bytes one step reads */
  const work = B=> B * (1 + (B > 1 ? (P - sh)/O : 0)) * 2 * M.params; /* operations one step does */
  const stepAt = B=> Math.max(read(B) / bw, work(B) / fl);
  const step = batch ? stepAt(batch) : 0, memBound = batch ? read(batch)/bw >= work(batch)/fl : true;
  const decode = batch ? Math.max(read(batch) / bw, batch * 2 * M.params / fl) : 0;   /* a step with no prompts in it */
  const prefill = 2 * M.params * (P - sh) / fl;                       /* one prompt read on its own */
  const rps = !batch ? 0 : batch === 1 ? 1 / (O*step + prefill) : batch / (O*step);
  const usd = tp * G.usd;
  return {
    G, M, tp, P, O, bits, sh, weights, mem, fits, kvTok, kvSeq, kvFree: Math.max(0, kvFree), memBatch, batch, step, stepAt, decode, memBound, prefill,
    rps, tokS: rps * O, perUser: step ? 1/step : 0, ttft: batch ? prefill + step : 0, gen: batch ? prefill + O*step : 0,
    kvUsed: batch * kvSeq + sh * kvTok, usdHour: usd, usdPerM: rps ? usd / (rps * O * 3600) * 1e6 : Infinity,
  };
}
/* number formats for this module */
export const aiFmt = {
  gb: b=> (b/1e9 >= 100 ? Math.round(b/1e9) : (b/1e9).toFixed(1).replace(/\.0$/, '')) + ' GB',
  mb: b=> b >= 1e9 ? aiFmt.gb(b) : Math.round(b/1e6) + ' MB',
  ms: s=> s >= 10 ? (s >= 120 ? (s >= 600 ? Math.round(s/60) : (s/60).toFixed(1).replace(/\.0$/, '')) + ' min' : Math.round(s) + ' s') : s >= 1 ? s.toFixed(1) + ' s' : Math.round(s*1000) + ' ms',
  usd: v=> !isFinite(v) ? '—' : v >= 100 ? '$' + Math.round(v).toLocaleString('en-US') : v >= 1 ? '$' + v.toFixed(2) : '$' + v.toFixed(3),
  n: v=> v >= 1e6 ? (v/1e6).toFixed(1).replace(/\.0$/, '') + 'M' : v >= 1e4 ? Math.round(v/1e3) + 'k' : v >= 1e3 ? (v/1e3).toFixed(1).replace(/\.0$/, '') + 'k' : v >= 10 ? String(Math.round(v)) : v.toFixed(1).replace(/\.0$/, ''),
};

/* ---------- the lessons' own parts on the System Design canvases ---------- */
/* SD kind -> Rig glyph. gpu: a model server; vector: a vector store. */
Object.assign(SD_KIND, {gpu:'GPU model server', vector:'vector store'});
Object.assign(SD_RIG, {gpu:'gpu', vector:'vector'});
/* the live-traffic playground: one GPU server answers ~20 requests a second; a vector store shard ~1,500 queries.
   A concept can name `serve = {...}` on a [play] node to work its capacity out with aiServe instead (13-play.js). */
Object.assign(PL_CAP, {gpu:20, vector:1500});
Object.assign(PL_MS, {gpu:300, vector:8});
Object.assign(PL_COST, {gpu:5000, vector:700});

/* ---------- the learning catalog ---------- */
export const AI_SEEN_KEY = 'lr.aisd.opened';
export const aiSeen = ()=>{ try{ return JSON.parse(store.get(AI_SEEN_KEY) || '[]'); }catch(e){ return []; } };
export const aiLessons = ()=> AI_CONCEPT_CATALOG.concat(AI_CATALOG).map(c=> c.id).filter(id=> SD_CONCEPTS[id] || SD_PROBLEMS[id]);
/* opening an AI lesson counts it as opened (the only progress this module claims) */
lrOn('sd:open', ()=>{
    if(sd.deck==='ai' && aiLessons().includes(sd.id)){ const s = aiSeen(); if(!s.includes(sd.id)){ s.push(sd.id); store.set(AI_SEEN_KEY, JSON.stringify(s)); } } });
export function aiOpenDeck(cat){ sdNextDeck('ai'); sd.cat = cat || 'concepts'; sd.view = 'list'; setMode('design'); }
/* the hub card's picture: a small AI system under real traffic. RigModel answers for the numbers, the pictures and the
   busy bars; the traffic climbs and falls so the GPU servers fill up and calm down again. */
export function aiLive(el){
  const nodes = [{id:'users', kind:'client', x:46, y:92, label:'Users'}, {id:'gw', kind:'gateway', x:170, y:92, label:'API gateway'}, {id:'gpu', kind:'gpu', n:3, x:300, y:92, label:'GPU servers'}], edges = [['users', 'gw'], ['gw', 'gpu']];
  el.classList.add('ai-live'); el.innerHTML = '<div class="ai-live-r"></div><p class="ml-live-n tnum"></p>';
  const R = Rig.mount(el.firstChild, {id:'aihub', solid:true, w:350, h:184, label:'A model server fleet under live traffic', compact:true, tools:false, nodes, edges});
  const load = [18, 30, 42, 54, 42, 30]; let i = 0;
  const show = ()=>{ const M = RigModel.solve({nodes, edges, rps:load[i], reads:1}); Rig.paint(R, M);
    el.lastChild.textContent = `${load[i]} prompts a second · GPUs ${Math.round(M.node.gpu.util*100)}% busy`; };
  el.firstChild.inert = true;   /* a picture inside a card: its parts are not controls here */
  Rig.draw(R); show(); if(RM) return;
  const tick = ()=>{ if(!document.contains(el)) return Rig.stop(R); i = (i + 1) % load.length; show(); setTimeout(tick, 2200); };
  setTimeout(tick, 2200);
}
/* the live parts of the catalog entry (07a-catalog.js LR_TRACKS has its title, words and place) */
if(AI_CONCEPT_CATALOG.length) lrTrack({ id:'ai-sd',
  stats:()=> [[AI_CONCEPT_CATALOG.length, 'concepts']].concat(AI_CATALOG.length ? [[AI_CATALOG.length, 'design problems']] : []),
  progress:()=>{ const all = aiLessons(), d = aiSeen().filter(x=> all.includes(x)).length; return d ? `${d} of ${all.length} opened` : ''; },
  pct:()=>{ const all = aiLessons(); return aiSeen().filter(x=> all.includes(x)).length / Math.max(1, all.length); },
  next:()=>{ const s = aiSeen(), n = AI_CONCEPT_CATALOG.find(c=> SD_CONCEPTS[c.id] && !s.includes(c.id)); return n ? `${s.length ? 'Continue' : 'Start'}: ${n.title}` : ''; },
  visual:el=> aiLive(el), open:()=> aiOpenDeck('concepts') });
window.LR_AISD = Object.assign(window.LR_AISD || {}, { serve: aiServe, gpus: AI_GPUS, models: AI_MODELS, open: aiOpenDeck });
