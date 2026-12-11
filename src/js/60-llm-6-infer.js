/* 60-llm-6-infer.js: maths for track 4, "Inference".

   Two kinds of numbers appear in this track, and each stage says which:
   - the teaching model's real forward pass (logits, softmax, sampling, greedy and beam search, the KV cache, which is
     checked against the full forward pass to the last digit);
   - the "Serving model": a stated cost model for large models. It counts the operations and bytes one request needs
     from a model's shape and divides by round numbers for one accelerator. Nothing in it is measured or random. */

/* ---------- the teaching model, one token at a time, with a KV cache ---------- */
/* C = {k:[], v:[]} holds every earlier token's key and value; one call adds one token and returns its logits */
import { LMM, LM_CTX, LM_D, LM_DH, LM_H, LM_POS, LM_V, LM_W, lmAdd, lmDot, lmDraw, lmLayerNorm, lmNext, lmRng, lmVM } from './60-llm-0-engine.js';
import { lmSafe } from './60-llm-1-kit.js';
export function lmCacheStep(C, id){
  const W = LM_W, p = C.k.length;
  if(p >= LM_CTX) throw new Error(`The teaching model reads at most ${LM_CTX} tokens.`);
  const x0 = lmAdd(W.emb[id], LM_POS[p]), aIn = lmLayerNorm(x0, W.ln1_g, W.ln1_b);
  const q = lmVM(aIn, W.wq); C.k.push(lmVM(aIn, W.wk)); C.v.push(lmVM(aIn, W.wv));
  const cat = [];
  for(let h = 0; h < LM_H; h++){
    const sl = r => r.slice(h*LM_DH, (h + 1)*LM_DH), qh = sl(q);
    const sc = C.k.map(k=> lmDot(qh, sl(k))/Math.sqrt(LM_DH)), m = Math.max(...sc), e = sc.map(x=> Math.exp(x - m)), z = e.reduce((a, b)=> a + b, 0);
    const out = new Array(LM_DH).fill(0); e.forEach((w, j)=>{ const vj = sl(C.v[j]); for(let d = 0; d < LM_DH; d++) out[d] += w/z*vj[d]; });
    cat.push(...out);
  }
  const x1 = lmAdd(x0, lmVM(cat, W.wo)), mIn = lmLayerNorm(x1, W.ln2_g, W.ln2_b);
  const hid = lmAdd(lmVM(mIn, W.w1), W.b1).map(z=> Math.max(0, z)), x2 = lmAdd(x1, lmAdd(lmVM(hid, W.w2), W.b2));
  return lmAdd(lmVM(lmLayerNorm(x2, W.lnf_g, W.lnf_b), W.wout), W.bout);
}
/* multiply-adds for the teaching model, counted from its shapes:
   all = one forward pass over n tokens; one = adding token number n (1-based) when the earlier keys and values are cached */
export const lmOpsAll = n => n*(4*LM_D*LM_D + 2*LM_D*LMM.hidden + LM_D*LM_V.length) + 2*LM_H*(n*(n + 1)/2)*LM_DH;
export const lmOpsOne = n => 4*LM_D*LM_D + 2*LM_D*LMM.hidden + LM_D*LM_V.length + 2*LM_H*n*LM_DH;

/* ---------- sampling helpers on the real odds ---------- */
export const lmEntropy = p => -p.reduce((s, x)=> s + (x > 0 ? x*Math.log(x) : 0), 0);
/* n seeded draws from a filtered list: counts per word, most drawn first */
export function lmDraws(kept, n, seed){
  const r = lmRng(seed), c = {};
  for(let i = 0; i < n; i++){ const x = lmDraw(kept, r()); c[x.w] = (c[x.w] || 0) + 1; }
  return Object.entries(c).sort((a, b)=> b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
}
/* greedy and beam search over the teaching model: sequences end at "." or when the window is full */
export function lmGreedy(ids0){
  const ids = ids0.slice(), picks = [];
  while(ids.length < LM_CTX){ const o = lmNext(ids)[0]; ids.push(o.id); picks.push(o); if(o.w==='.') break; }
  return {ids, picks, lp:picks.reduce((s, x)=> s + Math.log(x.p), 0)};
}
export function lmBeam(ids0, width){
  let beams = [{ids:ids0.slice(), lp:0, done:false}]; const rounds = [];
  while(beams.some(b=> !b.done)){
    const cand = [];
    beams.forEach(b=>{ if(b.done || b.ids.length >= LM_CTX){ cand.push({...b, done:true}); return; }
      lmNext(b.ids).slice(0, width).forEach(o=> cand.push({ids:b.ids.concat(o.id), lp:b.lp + Math.log(o.p), done:o.w==='.' || b.ids.length + 1 >= LM_CTX})); });
    cand.sort((a, b)=> b.lp - a.lp);
    beams = cand.slice(0, width);
    rounds.push({beams:beams.map(b=> ({...b})), considered:cand.length});
  }
  return {best:beams[0], rounds};
}
export const lmSent = ids => ids.slice(1).map(i=> LM_V[i]).join(' ');

/* ---------- the Serving model ---------- */
/* one accelerator, in round numbers; a multiply-add counts as two operations */
export const LM_ACC = {ops:300e12, bw:2e12, mem:80e9};
/* example shapes, rounded, in the range of common open models: weights, layers, and the key+value width per layer
   (fewer key/value heads than query heads, as most current models use) */
export const LM_SHAPES = {
  '1b':{label:'1B', n:1.2e9, layers:16, kv:512},
  '8b':{label:'8B', n:8e9, layers:32, kv:1024},
  '70b':{label:'70B', n:70e9, layers:80, kv:1024},
};
export const LM_SHAPE_OPTS = [['1b', '1B'], ['8b', '8B'], ['70b', '70B']];
/* everything the cost model needs for one shape: how many accelerators the 16-bit weights need, and the totals */
export function lmServe(key){
  const S = LM_SHAPES[key], wBytes = 2*S.n, acc = Math.max(1, Math.ceil(wBytes/(.9*LM_ACC.mem)));
  return {...S, key, wBytes, acc, ops:acc*LM_ACC.ops, bw:acc*LM_ACC.bw, mem:acc*LM_ACC.mem, kvTok:2*S.layers*S.kv*2,
    /* the prompt in one pass: every weight used once per prompt token (compute), weights read once (memory) */
    prefill(P){ return Math.max(2*S.n*P/this.ops, wBytes/this.bw); },
    /* one decode step for B requests that each hold ctx tokens: compute for B tokens, weights read once, every cache read */
    step(B, ctx){ return Math.max(2*S.n*B/this.ops, (wBytes + B*ctx*this.kvTok)/this.bw); }};
}
export const lmTime = s => s >= 1 ? s.toFixed(2) + ' s' : s >= .1 ? (s*1e3).toFixed(0) + ' ms' : s >= .01 ? (s*1e3).toFixed(1) + ' ms' : (s*1e3).toFixed(2) + ' ms';
export const lmGB = b => b >= 1e9 ? (b/1e9).toFixed(b >= 1e10 ? 0 : 1) + ' GB' : b >= 1e6 ? (b/1e6).toFixed(0) + ' MB' : (b/1e3).toFixed(0) + ' KB';
export const lmA = w => (/^(8|11|18|80)/.test(w) ? 'An ' : 'A ') + w;
export const lmBig = x => x < 10 ? x.toFixed(1) : lmNum(x);
export const lmNum = x => Math.round(x).toLocaleString('en-US');
/* a horizontal bar of parts laid end to end: parts = [[label, amount, cls]]; amounts are seconds unless o.fmt says otherwise */
export function lmTimeline(parts, o={}){
  const tot = o.total || parts.reduce((s, p)=> s + p[1], 0) || 1, fmt = o.fmt || lmTime;
  return `<div class="lm-tl" role="img" aria-label="${lmSafe(o.label || 'timeline')}">${parts.map(([l, t, c], i)=> `<span class="lm-tlp ${c || ''}" data-k="${lmSafe((o.k || 't') + i)}" style="width:${Math.max(.6, 100*t/tot).toFixed(2)}%" title="${lmSafe(l + ': ' + fmt(t))}"><b>${lmSafe(l)}</b><small>${fmt(t)}</small></span>`).join('')}</div>`;
}
