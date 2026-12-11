/* 15n-labs-retrieval.js: labs for the AI System Design retrieval concepts. Sizes and speeds come from aiVector,
   aiEmbed, aiRerank (70-aisd-1-retrieval.js) and aiServe; search results come from real BM25, cosine similarity and
   reciprocal rank fusion (nqBm25, nqRrf from the NoSQL vector track) over a small labelled sample with hand-made
   vectors. Nothing here calls or runs an AI model. */

/* ---------- chunking: a sample document, split the way a chunker would (about 4 characters per token) ---------- */
import { esc } from './00-core.js';
import { LABS, labSeg } from './15-labs.js';
import { labBars, labBig, labBytes, labSheet, labTiles } from './15a-labs-web.js';
import { labNote, labPct } from './15f-labs-found.js';
import { aiSetup, aiUsd } from './15m-labs-ai.js';
import { nqBm25, nqRrf } from './20k-kit.js';
import { aiFmt, aiServe } from './70-aisd-0-model.js';
import { aiEmbed, aiRerank, aiVector } from './70-aisd-1-retrieval.js';
export const AI_DOC = "Travel policy for employees. Book trains and flights through the travel desk at least two weeks ahead, unless a manager approves a late booking in writing. Economy class is the standard for every flight under six hours; longer flights may be booked in premium economy. Taxis are allowed when public transport is not running or when you carry equipment for work. Keep every receipt and upload it within thirty days of the trip. For hotels, choose a property within walking distance of the office you are visiting where possible. Hotel stays in London are reimbursed up to £180 a night, including breakfast and local taxes. In other cities the limit is £130 a night. Meals on travel days are covered up to £40 a day, and alcohol is never reimbursed. If your plans change, cancel unused bookings as early as you can, because late cancellation fees are charged to your team's budget.";
export const AI_DOC_ANS = "Hotel stays in London are reimbursed up to £180 a night, including breakfast and local taxes.";
export const aiTok = s=> Math.ceil(s.length/4);
/* fill each chunk with whole words up to `size` tokens; the next chunk starts `ov` tokens back */
export function aiChunk(text, size, ov){
  const w = text.split(' '), out = []; let i = 0;
  while(i < w.length){
    let j = i + 1; while(j < w.length && aiTok(w.slice(i, j + 1).join(' ')) <= size) j++;
    out.push(w.slice(i, j).join(' ')); if(j >= w.length) break;
    let b = j; while(b - 1 > i && aiTok(w.slice(b - 1, j).join(' ')) <= ov) b--; i = b;
  }
  return out;
}

/* ---------- hybrid search: 14 products, 4 labelled queries. Vectors are hand-made, one number per named theme:
   [hot drinks, tea, travel, charging, outdoor and rain, clothing, kitchen] ---------- */
export const AI_THEMES = ['hot drinks', 'tea', 'travel', 'charging', 'outdoor', 'clothing', 'kitchen'];
export const AI_PRODUCTS = [
  ['Steel travel mug, vacuum insulated: keeps drinks hot for 6 hours on the commute', [.9,.1,.9,0,.1,0,.2]],
  ['Thermos flask, 1 litre, double wall for hot or cold drinks', [.9,.2,.6,0,.3,0,.2]],
  ['Burr coffee grinder with 15 grind settings', [.5,0,0,.2,0,0,.9]],
  ['Hot water bottle with knitted cover', [.3,0,.1,0,0,.2,.1]],
  ['Glass teapot with loose leaf infuser, 900 ml', [.6,.9,0,0,0,0,.5]],
  ['Stainless tea infuser ball for loose tea', [.4,.9,.1,0,0,0,.4]],
  ['Cotton tea towels, pack of three', [0,.2,0,0,0,.3,.6]],
  ['TX-4471 USB-C charger, 65 W, for laptops and phones', [0,0,0,.7,0,0,.35]],
  ['Fast phone charger, 30 W, USB-C', [0,0,.2,1,0,0,0]],
  ['Wireless charging pad for phones, 15 W', [0,0,0,1,0,0,.05]],
  ['Car charger with two USB ports', [0,0,.4,.95,0,0,0]],
  ['Portable power bank, 20,000 mAh, charges phones on the go', [0,0,.5,.9,.1,0,0]],
  ['Lightweight rain shell jacket, waterproof and breathable, for hiking', [0,0,.3,0,.9,.8,0]],
  ['Leather hiking boots, waterproof membrane', [0,0,.3,0,.8,.5,0]],
];
export const AI_QUERIES = [
  {q:'keep my coffee hot on the commute', v:[.9,0,.8,0,0,0,.1], rel:[0,1]},
  {q:'TX-4471 charger', v:[0,0,.2,1,0,0,0], rel:[7]},
  {q:'waterproof jacket for hiking', v:[0,0,.3,0,.9,.8,0], rel:[12]},
  {q:'tea lover gift', v:[.5,.9,0,0,0,0,.4], rel:[4,5]},
];
export const aiCos = (a, b)=>{ let d = 0, x = 0, y = 0; a.forEach((v, i)=>{ d += v*b[i]; x += v*v; y += b[i]*b[i]; }); return d/Math.sqrt(x*y); };
export function aiHybrid(qi){
  const Q = AI_QUERIES[qi], docs = AI_PRODUCTS.map(p=> p[0]);
  const kw = nqBm25(docs, Q.q).filter(r=> r.s > 0).sort((a, b)=> b.s - a.s || a.i - b.i).map(r=> ({i:r.i, s:r.s}));
  const vec = AI_PRODUCTS.map((p, i)=> ({i, s:aiCos(p[1], Q.v)})).sort((a, b)=> b.s - a.s || a.i - b.i);
  /* each method returns its top 5; fusion merges them by rank */
  const fused = nqRrf([kw.slice(0, 5).map(r=> r.i), vec.slice(0, 5).map(r=> r.i)]).map(r=> ({i:r.id, s:r.s}));
  const r3 = L=> Q.rel.filter(x=> L.slice(0, 3).some(r=> r.i===x)).length / Q.rel.length;
  return {Q, kw, vec, fused, recall:{keyword:r3(kw), vector:r3(vec), hybrid:r3(fused)}};
}
export const aiHybridAll = m=> AI_QUERIES.reduce((s, _, i)=> s + aiHybrid(i).recall[m], 0) / AI_QUERIES.length;

/* ---------- freshness: how stale answers get ---------- */
export const AI_DOC_TOKENS = 3000, AI_CHUNK_STEP = 350, AI_FRESH_FIXED = 2;   /* 400-token chunks, 50 overlap; capture + queue + upsert ≈ 2 s (assumed) */
export function aiFresh(S){
  const E = aiEmbed({model:S.model}), cap = S.gpus*E.chunkS, perDoc = Math.ceil(AI_DOC_TOKENS/AI_CHUNK_STEP);
  const rate = S.changes*perDoc/86400, rho = rate/cap, svc = perDoc/cap;
  /* streamed: a document waits behind others in the queue (M/M/1 estimate) and is embedded; nightly: wrong until the next run */
  const lag = S.how==='nightly' ? null : rho >= 1 ? Infinity : AI_FRESH_FIXED + svc + svc*rho/(1 - rho);
  const nightlyRun = S.changes*perDoc/cap;
  const imp = S.event==='import' ? 1e6*perDoc/cap : 0;
  const all = Math.ceil(5e6*AI_DOC_TOKENS/AI_CHUNK_STEP), reHours = S.event==='upgrade' ? all*400/(S.gpus*E.tokS)/3600 : 0;
  const V = aiVector({n:all, dims:E.E.dims});
  return {E, cap, rate, rho, lag, nightlyRun, imp, reHours, reUsd: reHours*S.gpus*E.usdHour, V, all};
}

Object.assign(LABS, {
/* ---------- Chunking and the embedding pipeline ---------- */
chunking: {
  intro: 'Split the travel policy into chunks and see whether the hotel answer survives in one piece, then size the whole pipeline for a library of documents.',
  note: 'Model: about 4 characters per token (the LLMs module shows real tokenizers). The sample document is short, so its picture uses a quarter of the chosen size (a 400-token setting cuts 100-token pieces), filling each chunk with whole words. The library: documents of 3,000 tokens; chunks = tokens ÷ (size − overlap). Embedding throughput and price from aiEmbed (encoder on an L4 at 25% of peak arithmetic, $0.80 an hour); index size from aiVector (float32, 70% of a 64 GiB machine per shard).',
  init: ()=>({size:400, ov:0, model:'base', docs:2e5, gpus:1}),
  controls: S=> labSeg('size','Chunk size',[[200,'200 tokens'],[400,'400 tokens'],[800,'800 tokens']],S.size)
    + labSeg('ov','Overlap',[[0,'None'],[.1,'10%'],[.25,'25%']],S.ov)
    + labSeg('model','Encoder',[['small','Small (384 numbers)'],['base','Base (768)'],['large','Large (1,024)']],S.model)
    + labSeg('docs','Library',[[2e4,'20,000 documents'],[2e5,'200,000'],[5e6,'5 million']],S.docs)
    + labSeg('gpus','Embedding GPUs',[[1,'1 L4'],[4,'4'],[16,'16']],S.gpus),
  model(S){
    const demo = aiChunk(AI_DOC, S.size/4, Math.round(S.size/4*S.ov)), whole = demo.some(c=> c.includes(AI_DOC_ANS));
    const E = aiEmbed({model:S.model, chunk:S.size}), tokens = S.docs*AI_DOC_TOKENS, chunks = Math.ceil(tokens/(S.size*(1 - S.ov)));
    const hours = chunks*S.size/(S.gpus*E.tokS)/3600, V = aiVector({n:chunks, dims:E.E.dims});
    return {demo, whole, E, tokens, chunks, hours, usd: hours*S.gpus*E.usdHour, V, prompt: 5*S.size};
  },
  view(S, M){
    const a = AI_DOC.indexOf(AI_DOC_ANS), b = a + AI_DOC_ANS.length;
    /* every chunk shows its text; the part of the answer sentence inside it is marked */
    const cards = M.demo.map((c, k)=>{ const at = AI_DOC.indexOf(c), from = Math.max(a, at), to = Math.min(b, at + c.length);
      const has = to > from, full = c.includes(AI_DOC_ANS);
      const txt = has ? esc(c.slice(0, from - at)) + `<mark class="${full ? 'whole' : 'cut'}">${esc(c.slice(from - at, to - at))}</mark>` + esc(c.slice(to - at)) : esc(c);
      return `<div class="ai-chunk${has ? (full ? ' whole' : ' cut') : ''}" style="animation-delay:${k*.08}s"><b>Chunk ${k + 1}</b><p>${txt}</p></div>`; }).join('');
    return `<div class="lx-h">The travel policy in ${M.demo.length} chunks (the hotel answer is marked)</div><div class="ai-chunks">${cards}</div>`
      + labSheet([
        ['Library', `${labBig(S.docs)} × 3,000 tokens`, labBig(M.tokens) + ' tokens'],
        ['Chunks', `÷ (${S.size} − ${Math.round(S.size*S.ov)}) new tokens each`, labBig(M.chunks)],
        ['Embedding', `${labBig(M.chunks*S.size)} tokens ÷ (${S.gpus} × ${aiFmt.n(M.E.tokS)}/s)`, aiFmt.ms(M.hours*3600) + ` · ${aiUsd(M.usd)}`, 'lx-key'],
        ['Index', `${labBig(M.chunks)} × ${labBytes(M.V.perVec)}`, `${aiFmt.gb(M.V.bytes)} · ${M.V.shards} shard${M.V.shards > 1 ? 's' : ''}`],
        ['Prompt from 5 chunks', `5 × ${S.size}`, `${M.prompt.toLocaleString('en')} tokens`],
      ], 'The whole library')
      + labNote(this.note);
  },
  nums: (S, M)=>[['Answer sentence', M.whole ? 'in one chunk' : 'cut in two', M.whole ? 'good' : 'bad'], ['Chunks', labBig(M.chunks)], ['Embedding time', aiFmt.ms(M.hours*3600)], ['GPU cost', aiUsd(M.usd)]],
  say(S, M){
    if(!M.whole) return `The hotel sentence is **cut across two chunks**: one has "London", the other has "£180". Neither matches the question well. Add overlap, or cut at sentence boundaries.`;
    if(S.size===800) return `Big chunks keep the answer whole, but each one mixes several rules and five of them make a **${M.prompt.toLocaleString('en')}-token** prompt for every question.`;
    return `The answer sits whole in one chunk. The library makes **${labBig(M.chunks)}** chunks: ${aiFmt.ms(M.hours*3600)} of embedding on ${S.gpus} L4${S.gpus > 1 ? 's' : ''}, about ${aiUsd(M.usd)}.`;
  },
  goals: [
    {text:'Cut the hotel answer in two with **200**-token chunks.', test:(S,M)=> S.size===200 && !M.whole},
    {text:'Keep it whole with **200**-token chunks.', test:(S,M)=> S.size===200 && M.whole, win:'A quarter of overlap: the sentence cut at one boundary is whole in the next chunk.'},
    {text:'Embed **5 million** documents in under **2 hours**.', test:(S,M)=> S.docs===5e6 && M.hours < 2, win:'Chunks are independent: more GPUs, or a smaller encoder, finish sooner.'},
  ],
},

/* ---------- Vector stores at scale ---------- */
vecsize: {
  intro: 'Size a vector store: how many vectors, how big each one is, how hard each search works, and how many queries a second it must answer.',
  note: 'Model (aiVector): memory per vector = dims × 4 bytes (float32) or 1 byte (int8) + 32 links × 4 bytes + 100 bytes of id and metadata; 70% of a 64 GiB r7g.2xlarge ($0.4284 an hour) holds the index. Shards = vectors ÷ vectors per machine. HNSW computes about ef × 16 distances per query on each shard; exact search computes one per vector. One distance: 0.2 µs + the vector\'s bytes at 3.5 GB/s per vCPU, calibrated on Weaviate\'s published ANN benchmark. Every query asks every shard, so a copy answers what one shard can, at 70% busy. Copies = peak ÷ per copy, at least two so one can fail.',
  init: ()=>({n:1e8, dims:768, bits:32, ef:64, exact:false, qps:2000}),
  controls: S=> labSeg('n','Vectors',[[1e6,'1 million'],[1e7,'10 million'],[1e8,'100 million'],[1e9,'1 billion']],S.n)
    + labSeg('dims','Numbers per vector',[[384,'384'],[768,'768'],[1536,'1,536']],S.dims)
    + labSeg('bits','Stored as',[[32,'float32'],[8,'int8']],S.bits)
    + labSeg('exact','Search',[[false,'HNSW'],[true,'Exact (compare all)']],S.exact)
    + (S.exact ? '' : labSeg('ef','HNSW ef',[[32,'32'],[64,'64'],[128,'128']],S.ef))
    + labSeg('qps','Peak queries a second',[[2000,'2,000'],[10000,'10,000'],[50000,'50,000']],S.qps),
  model(S){
    const V = aiVector({n:S.n, dims:S.dims, bits:S.bits, ef:S.ef, exact:S.exact}), copies = Math.max(2, Math.ceil(S.qps/V.qps));
    return {V, copies, machines: copies*V.shards, usd: copies*V.usdMonth, fits: V.qps*copies >= S.qps};
  },
  view(S, M){
    const V = M.V, show = Math.min(V.shards, 24);
    const tiles = Array.from({length:show}, (_, i)=> [`Shard ${i + 1}`, `${labBig(Math.min(V.perShard, S.n - i*V.perShard))} vectors`, Math.min(1, (S.n - i*V.perShard)/V.perShard), 'ok']);
    return `<div class="lx-h">One copy: ${V.shards} machine${V.shards > 1 ? 's' : ''}${V.shards > show ? ` (first ${show} shown)` : ''}, × ${M.copies} copies</div>` + labTiles(tiles, Math.min(6, show))
      + labSheet([
        ['Per vector', `${S.dims} × ${S.bits/8} B + 128 B links + 100 B`, labBytes(V.perVec)],
        ['Index', `${labBig(S.n)} × ${labBytes(V.perVec)}`, aiFmt.gb(V.bytes)],
        ['Shards', `÷ ${aiFmt.gb(V.usable)} usable per machine`, String(V.shards)],
        ['Each query, each shard', S.exact ? `${labBig(V.comps)} distances (all)` : `ef ${S.ef} × 16 = ${V.comps.toLocaleString('en')} distances`, aiFmt.ms(V.cpu) + ' of one vCPU'],
        ['Per copy', `8 vCPUs × 70% ÷ ${aiFmt.ms(V.cpu)}`, labBig(V.qps) + ' queries/s'],
        ['Copies', `${labBig(S.qps)} ÷ ${labBig(V.qps)}, at least 2`, `${M.copies} × ${V.shards} = ${labBig(M.machines)} machines`, 'lx-key'],
      ])
      + labNote(this.note);
  },
  nums: (S, M)=>[['Machines', labBig(M.machines), M.machines > 100 ? 'bad' : ''], ['Per month', aiUsd(M.usd), M.usd > 15000 ? 'bad' : 'good'], ['Search time', aiFmt.ms(M.V.ms/1000), M.V.ms > 100 ? 'bad' : 'good']],
  say(S, M){
    if(S.exact) return `Exact search reads every vector: **${aiFmt.ms(M.V.cpu)}** of CPU per query on each shard, **${labBig(M.V.qps)}** queries a second per copy. Fine for thousands of vectors, not millions.`;
    if(S.bits===8) return `int8 stores each number in one byte: **${M.V.shards}** shard${M.V.shards > 1 ? 's' : ''} per copy and faster distances. Check recall on your own questions before shipping.`;
    return `**${M.V.shards}** machine${M.V.shards > 1 ? 's' : ''} hold one copy; **${M.copies}** copies answer ${labBig(S.qps)} a second: ${labBig(M.machines)} machines, about ${aiUsd(M.usd)} a month.`;
  },
  goals: [
    {text:'Try **exact** search on **10 million** vectors.', test:(S,M)=> S.exact && S.n===1e7, win:'Seconds of CPU per query: this is why vector stores use approximate indexes.'},
    {text:'Hold **1 billion** vectors with under **30** machines per copy.', test:(S,M)=> S.n===1e9 && M.V.shards < 30, win:'int8 storage, or smaller vectors, cut memory per vector.'},
    {text:'Serve **50,000** queries a second over **100 million** vectors for under **$15,000** a month.', test:(S,M)=> S.n===1e8 && S.qps===5e4 && !S.exact && M.usd < 15000},
  ],
},

/* ---------- The RAG request path ---------- */
ragpath: {
  intro: 'Build one RAG answer: how many chunks go into the prompt, how big they are, whether a reranker picks them, and which model writes. Watch the time to the first token and the cost of every answer.',
  note: 'Model: embedding the question and searching (aiEmbed, aiVector for 1.7 million chunks): about 6 ms. Reranking 50 candidates of the chunk size on an L4 (aiRerank). Prompt = 300 tokens of instructions + 30 of question + chunks × size; the generator\'s first token = prefill + one step at full load (aiServe, 300-token answers, H100 at $6.88 an hour). Cost per answer = GPU price a second ÷ answers a second for the generator, plus the reranker\'s share of an L4.',
  init: ()=>({k:5, size:400, rerank:true, model:'8b'}),
  controls: S=> labSeg('k','Chunks in the prompt',[[3,'3'],[5,'5'],[10,'10'],[20,'20']],S.k)
    + labSeg('size','Chunk size',[[200,'200 tokens'],[400,'400 tokens'],[800,'800 tokens']],S.size)
    + labSeg('rerank','Reranker',[[false,'Off: nearest chunks as they come'],[true,'On: rerank 50, keep the best']],S.rerank)
    + labSeg('model','Generator',[['8b','8B on 1 H100'],['70b','70B on 4 H100s']],S.model),
  model(S){
    const Q = aiEmbed({}), V = aiVector({n:1714286}), R = S.rerank ? aiRerank({top:50, chunk:S.size}) : null;
    const prompt = 330 + S.k*S.size, G = aiServe(Object.assign(aiSetup(S.model), {prompt, output:300}));
    const parts = [['Embed', Q.queryMs], ['Search', V.ms], ['Rerank', R ? R.ms : 0], ['Prefill + first step', G.ttft*1000]];
    const first = parts.reduce((s, p)=> s + p[1], 0), gen = G.usdHour/3600/G.rps, rr = R ? R.usdHour/3600/R.qps : 0;
    return {Q, V, R, G, prompt, parts, first, gen, rr, each: gen + rr};
  },
  view(S, M){
    const tot = Math.max(M.first, 400);
    return `<div class="lx-h">Time to the first token</div><div class="ai-stack" role="img" aria-label="Time to first token ${Math.round(M.first)} ms">${M.parts.filter(p=> p[1] > 0).map(([n, v], i)=> `<i class="ai-s${i}" style="width:${(v/tot*100).toFixed(2)}%" title="${esc(n)}: ${Math.round(v)} ms"></i>`).join('')}</div>`
      + `<div class="ai-mem-k">${M.parts.filter(p=> p[1] > 0).map(([n, v], i)=> `<span><i class="ai-s${i}"></i>${esc(n)} ${v < 10 ? v.toFixed(1) : Math.round(v)} ms</span>`).join('')}</div>`
      + labSheet([
        ['Prompt', `330 + ${S.k} × ${S.size}`, M.prompt.toLocaleString('en') + ' tokens'],
        ['Generator', `${M.G.M.name} on ${M.G.tp} × H100, batch ${M.G.batch}`, labBig(M.G.rps) + ' answers/s'],
        ['Per answer', M.R ? `generator $${M.gen.toFixed(5)} + reranker $${M.rr.toFixed(5)}` : 'generator only', '$' + M.each.toFixed(5), 'lx-key'],
      ])
      + labNote(this.note);
  },
  nums: (S, M)=>[['First token', Math.round(M.first) + ' ms', M.first < 300 ? 'good' : M.first > 600 ? 'bad' : ''], ['Prompt', M.prompt.toLocaleString('en') + ' tokens'], ['Per answer', '$' + M.each.toFixed(5), M.each < .0002 ? 'good' : M.each > .0005 ? 'bad' : '']],
  say(S, M){
    if(M.prompt > 8000) return `A **${M.prompt.toLocaleString('en')}-token** prompt for every question: the GPU fits only ${M.G.batch} requests in a batch and each answer costs **$${M.each.toFixed(5)}**. Rerank and send fewer chunks.`;
    if(!S.rerank) return `Without a reranker the top ${S.k} chunks are whatever was nearest by vector distance: fast, but the best chunk is often 7th or 15th.`;
    return `First token after **${Math.round(M.first)} ms**: search is ${M.V.ms.toFixed(1)} ms of it; the reranker and the generator take the rest.`;
  },
  goals: [
    {text:'With the reranker on and **5** chunks, get the first token in under **300 ms**.', test:(S,M)=> S.rerank && S.k===5 && M.first < 300},
    {text:'Build a prompt of more than **8,000** tokens and see the cost per answer.', test:(S,M)=> M.prompt > 8000, win:'Every chunk is prefill work and cache memory on every question.'},
    {text:'Keep the reranker and at least **3** chunks for under **$0.00013** an answer.', test:(S,M)=> S.rerank && S.k >= 3 && M.each < .00013},
  ],
},

/* ---------- Hybrid search and reranking ---------- */
hybrid: {
  intro: 'Search a small shop with keyword search (BM25), vector search, or both merged by rank. Every result list is computed live; relevant products are marked.',
  note: 'Model: 14 product descriptions and 4 queries with their relevant products marked by hand. Keyword: BM25 (k1 1.2, b 0.75) over the descriptions. Vector: cosine similarity between hand-made vectors with one number per theme (hot drinks, tea, travel, charging, outdoor, clothing, kitchen); real embeddings have hundreds of unnamed numbers. Hybrid: the top 5 of each merged with reciprocal rank fusion (1 ÷ (60 + rank)). Recall@3 = share of the relevant products in the top 3.',
  init: ()=>({qi:0, method:'keyword', seen:[]}),
  changed(S){ if(S.method==='hybrid' && !S.seen.includes(S.qi)) S.seen.push(S.qi); },
  controls: S=> labSeg('qi','Query',AI_QUERIES.map((q, i)=> [i, `"${q.q}"`]),S.qi)
    + labSeg('method','Search with',[['keyword','Keyword (BM25)'],['vector','Vector'],['hybrid','Hybrid (RRF)']],S.method),
  model(S){ const H = aiHybrid(S.qi); return {H, list: S.method==='keyword' ? H.kw : S.method==='vector' ? H.vec : H.fused, r: H.recall[S.method], all: aiHybridAll(S.method)}; },
  view(S, M){
    const rel = new Set(M.H.Q.rel);
    const col = (title, L, on)=> `<div class="ai-rank${on ? ' on' : ''}"><div class="lx-h">${title}</div><ol>${L.slice(0, 5).map((r, k)=> `<li class="${rel.has(r.i) ? 'rel' : ''}${k < 3 ? ' top' : ''}" style="animation-delay:${k*.06}s"><span>${esc(AI_PRODUCTS[r.i][0])}</span></li>`).join('') || '<li class="none">no word matches</li>'}</ol></div>`;
    return `<div class="ai-ranks">${col('Keyword (BM25)', M.H.kw, S.method==='keyword')}${col('Vector (cosine)', M.H.vec, S.method==='vector')}${col('Hybrid (RRF)', M.H.fused, S.method==='hybrid')}</div>`
      + labBars(['keyword', 'vector', 'hybrid'].map(m=> [m==='keyword' ? 'Keyword' : m==='vector' ? 'Vector' : 'Hybrid', aiHybridAll(m), 1, aiHybridAll(m) >= 1 ? 'good' : 'ref', labPct(aiHybridAll(m)*100)]), 'Relevant products in the top 3, over all 4 queries')
      + labNote(this.note);
  },
  nums: (S, M)=>[['This query: relevant in top 3', labPct(M.r*100), M.r >= 1 ? 'good' : 'bad'], ['All 4 queries', labPct(M.all*100)]],
  say(S, M){
    const miss = M.H.Q.rel.filter(x=> !M.list.slice(0, 3).some(r=> r.i===x)).map(x=> AI_PRODUCTS[x][0].split(',')[0]);
    if(!miss.length) return `Every relevant product is in the top 3 for "${M.H.Q.q}".`;
    if(S.method==='keyword') return `Keyword search missed **${miss.join(' and ')}**: the description says it in other words.`;
    if(S.method==='vector') return `Vector search missed **${miss.join(' and ')}**: an embedding captures "a charger", not the code.`;
    return `Hybrid still missed ${miss.join(' and ')}.`;
  },
  goals: [
    {text:'Find a query where **keyword** search misses a relevant product.', test:(S,M)=> S.method==='keyword' && M.r < 1},
    {text:'Find a query where **vector** search misses one.', test:(S,M)=> S.method==='vector' && M.r < 1, win:'Exact codes and names are keyword territory.'},
    {text:'Check **all four** queries with **hybrid** search.', test:S=> S.seen.length===AI_QUERIES.length, win:'Merging by rank keeps what each method is good at.'},
  ],
},

/* ---------- Keeping the index fresh ---------- */
fresh: {
  intro: 'Choose how changes reach the index, how many documents change a day and how many embedding GPUs you run, then try a bulk import and an embedding-model upgrade.',
  note: 'Model: 5 million documents of 3,000 tokens, 400-token chunks with 50 overlap (9 chunks a document). Embedding throughput from aiEmbed on L4s. Streamed: change capture, queue and upsert take about 2 s (assumed), plus the document\'s embedding time and an M/M/1 queueing wait at the GPUs\' utilisation. Nightly: a changed document is wrong until the next run, 12 hours on average and up to 24. Bulk import: 1 million documents at once. Upgrade: re-embed all 42.9 million chunks with the chosen encoder into a new index (aiVector), built beside the live one.',
  init: ()=>({how:'nightly', changes:1e5, gpus:1, model:'base', event:'none'}),
  controls: S=> labSeg('how','Updates',[['nightly','Nightly rebuild of changed documents'],['stream','Streamed by change capture']],S.how)
    + labSeg('changes','Documents changed a day',[[1e4,'10,000'],[1e5,'100,000'],[1e6,'1 million']],S.changes)
    + labSeg('gpus','Embedding GPUs',[[1,'1 L4'],[4,'4'],[16,'16']],S.gpus)
    + labSeg('model','Encoder',[['base','Base'],['large','Large']],S.model)
    + labSeg('event','Event',[['none','An ordinary day'],['import','Bulk import: 1 million documents'],['upgrade','New embedding model: re-embed everything']],S.event),
  model: S=> aiFresh(S),
  view(S, M){
    const st = S.how==='nightly' ? 'up to 24 h' : !isFinite(M.lag) ? 'falls behind' : aiFmt.ms(M.lag);
    return labBars([
      ['Answers wrong after an edit', S.how==='nightly' ? 1 : isFinite(M.lag) ? Math.min(1, M.lag/86400*50) : 1, 1, S.how==='nightly' || !isFinite(M.lag) || M.lag > 60 ? 'bad' : 'good', st],
      ['GPU busy with daily changes', Math.min(1, M.rho), 1, M.rho > .8 ? 'bad' : 'ref', labPct(M.rho*100)],
    ].concat(S.event==='import' ? [['Bulk import searchable after', M.imp, 4*3600, M.imp > 7200 ? 'bad' : 'good', aiFmt.ms(M.imp)]] : [])
     .concat(S.event==='upgrade' ? [['Re-embedding everything', M.reHours, 120, M.reHours > 12 ? 'bad' : 'good', aiFmt.ms(M.reHours*3600) + ` · ${aiUsd(M.reUsd)}`]] : []), 'Freshness')
      + labSheet([
        ['Daily changes', `${labBig(S.changes)} × 9 chunks ÷ 86,400 s`, labBig(M.rate) + ' chunks/s'],
        ['Embedding capacity', `${S.gpus} × ${labBig(M.E.chunkS)} chunks/s`, labBig(M.cap) + ' chunks/s'],
      ].concat(S.event==='upgrade' ? [['New index beside the old', `${labBig(M.all)} × ${labBytes(M.V.perVec)}`, `${aiFmt.gb(M.V.bytes)} · ${M.V.shards} more shards per copy`, 'lx-key']] : []))
      + labNote(this.note);
  },
  nums: (S, M)=>[['Staleness', S.how==='nightly' ? '≤ 24 h' : isFinite(M.lag) ? aiFmt.ms(M.lag) : 'falls behind', S.how==='nightly' || !isFinite(M.lag) ? 'bad' : 'good'], ['GPU busy', labPct(M.rho*100)]].concat(S.event==='upgrade' ? [['Re-embed', aiFmt.ms(M.reHours*3600)]] : S.event==='import' ? [['Import done', aiFmt.ms(M.imp)]] : []),
  say(S, M){
    if(S.event==='upgrade') return `Re-embedding all ${labBig(M.all)} chunks with the ${S.model} encoder takes **${aiFmt.ms(M.reHours*3600)}** on ${S.gpus} L4${S.gpus > 1 ? 's' : ''} (${aiUsd(M.reUsd)}), into a new ${aiFmt.gb(M.V.bytes)} index built beside the live one.`;
    if(S.event==='import') return `A million documents land at once: **${aiFmt.ms(M.imp)}** until the last one is searchable on ${S.gpus} L4${S.gpus > 1 ? 's' : ''}. Bulk imports, not daily edits, size the GPUs.`;
    if(S.how==='nightly') return `Each night the changed documents take ${aiFmt.ms(M.nightlyRun)} to embed, but an edit made in the morning is wrong in answers until then: **up to a day**.`;
    if(!isFinite(M.lag)) return `Changes arrive faster than the GPUs embed them: the backlog grows without end. Add GPUs.`;
    return `Edits are searchable in about **${aiFmt.ms(M.lag)}**; the GPUs are ${labPct(M.rho*100)} busy on an ordinary day.`;
  },
  goals: [
    {text:'Keep **nightly** rebuilds and see how long answers stay wrong.', test:S=> S.how==='nightly'},
    {text:'Make **100,000** daily changes searchable in under a **minute**.', test:(S,M)=> S.changes===1e5 && S.how==='stream' && M.lag < 60},
    {text:'Make a **bulk import** searchable within **2 hours**.', test:(S,M)=> S.event==='import' && M.imp < 7200},
    {text:'Re-embed everything with the **large** encoder in under **12 hours**.', test:(S,M)=> S.event==='upgrade' && S.model==='large' && M.reHours < 12, win:'About 106 L4-hours: spread over 16 GPUs it finishes overnight for about $85.'},
  ],
},
});
