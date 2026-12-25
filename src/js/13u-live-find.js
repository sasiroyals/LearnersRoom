/* 13u-live-find.js: the small samples that finding is shown on, and the real searches over them: a document cut into pieces, 14 products with 4
   questions, 17 support questions. The labs (15n, 15o) and the live chapters use the same ones. The vectors are made by hand. */
import { nqBm25, nqRrf } from './20k-kit.js';
/* ---------- chunking: a sample document, split the way a chunker would (about 4 characters per token) ---------- */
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

/* ---------- semantic cache: support questions with hand-made vectors ----------
   Each vector has one number per theme: refund, returns, shipping abroad, Canada, Mexico, delivery time, password,
   something broken, cancel, subscription, order. `it` is what the question really asks (questions with the same `it`
   have the same answer); `ent` is a named thing in the question that changes the answer. */
export const AI_SC_DIMS = ['refund','return','abroad','canada','mexico','delivery time','password','broken','cancel','subscription','order'];
export const aiScV = o=> AI_SC_DIMS.map(d=> o[d] || 0);
export const AI_SC_Q = [
  {q:'What is your refund policy?', it:'refund', v:aiScV({refund:1, return:.3})},
  {q:'Do you ship to Canada?', it:'ship-ca', ent:'Canada', v:aiScV({abroad:1, canada:.2})},
  {q:'How do I reset my password?', it:'pw', v:aiScV({password:1})},
  {q:'How long does delivery take?', it:'dtime', v:aiScV({'delivery time':1, abroad:.15})},
  {q:'Can I return an item for a refund?', it:'refund', v:aiScV({refund:.8, return:.8, order:.1})},
  {q:'Do you ship to Mexico?', it:'ship-mx', ent:'Mexico', v:aiScV({abroad:1, mexico:.2})},
  {q:'How can I cancel my subscription?', it:'cancel-sub', v:aiScV({cancel:1, subscription:.45})},
  {q:'I forgot my password', it:'pw', v:aiScV({password:1, broken:.15})},
  {q:'How many days until my parcel arrives?', it:'dtime', v:aiScV({'delivery time':1, order:.3})},
  {q:'How do I cancel an order?', it:'cancel-order', v:aiScV({cancel:1, order:.45})},
  {q:'Can you deliver to Canada?', it:'ship-ca', ent:'Canada', v:aiScV({abroad:.9, canada:.2, 'delivery time':.25})},
  {q:'What\'s the refund policy?', it:'refund', v:aiScV({refund:1, return:.3})},
  {q:'Is shipping to Mexico available?', it:'ship-mx', ent:'Mexico', v:aiScV({abroad:1, mexico:.2})},
  {q:'Stop my subscription', it:'cancel-sub', v:aiScV({cancel:.75, subscription:.75})},
  {q:'The password reset link isn\'t working', it:'pw-broken', v:aiScV({password:1, broken:.45})},
  {q:'How long is delivery?', it:'dtime', v:aiScV({'delivery time':1, abroad:.15})},
  {q:'Do you ship to Canada?', it:'ship-ca', ent:'Canada', v:aiScV({abroad:1, canada:.2})},
];
export const aiNorm = q=> q.toLowerCase().replace(/[^a-z ]/g, '').trim();
/* replay the questions in order. mode 'exact': a hit needs the same text; 'semantic': the nearest stored question
   at or above the threshold (and, with `ent`, naming the same thing). A miss is answered by the model and stored. */
export function aiSemCache(mode, th, ent){
  const store = [], rows = AI_SC_Q.map(Q=>{
    let best = null, sim = 0;
    store.forEach(C=>{
      if(ent && (C.ent || '') !== (Q.ent || '')) return;
      const s = mode==='exact' ? (aiNorm(C.q)===aiNorm(Q.q) ? 1 : 0) : aiCos(Q.v, C.v);
      if(s > sim){ sim = s; best = C; }
    });
    const hit = best && (mode==='exact' ? sim===1 : sim >= th);
    if(!hit) store.push(Q);
    return {Q, best, sim, hit, wrong: hit && best.it !== Q.it};
  });
  const hits = rows.filter(r=> r.hit).length, wrong = rows.filter(r=> r.wrong).length;
  return {rows, hits, wrong, right: hits - wrong, miss: rows.length - hits, n: rows.length};
}

/* an office-hours day, relative to the busiest hour (assumed shape): busy 08:00 to 18:00, quiet at night */
export const AI_DAY = [.3,.2,.15,.15,.2,.35,.6,.85,1,1,.95,.95,.9,.95,.95,.9,.85,.8,.75,.7,.65,.6,.5,.4];
