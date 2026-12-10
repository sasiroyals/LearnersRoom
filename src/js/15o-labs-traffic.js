/* 15o-labs-traffic.js: labs for the AI System Design concepts on traffic control (routing, admission, fallbacks,
   LoRA adapters) and on cost (semantic caching, prefix reuse, batch jobs, self-hosting versus a per-token API).
   GPU numbers come from aiServe (70-aisd-0-model.js), classifier and adapter numbers from aiGuard and aiLora
   (70-aisd-2-traffic.js). Every other assumption is written in the lab's `note`. The semantic cache lab runs real
   cosine similarity over small hand-made vectors; no model runs anywhere. */

/* the request shape every lab here uses unless it says otherwise: a 1,000-token prompt and a 250-token answer */
import { esc } from './00-core.js';
import { LABS, labSeg } from './15-labs.js';
import { labBars, labBig, labSheet } from './15a-labs-web.js';
import { labNote, labPct } from './15f-labs-found.js';
import { aiSetup, aiUsd } from './15m-labs-ai.js';
import { aiCos } from './15n-labs-retrieval.js';
import { AI_GPUS, aiFmt, aiServe } from './70-aisd-0-model.js';
import { AI_LORA_SLOW, aiGuard, aiLora } from './70-aisd-2-traffic.js';
export const AI_SHAPE = {prompt:1000, output:250};
export const aiPer = S=> S.usdHour/3600/S.rps;                               /* GPU cost of one answer at full use */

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

Object.assign(LABS, {
/* ---------- Model routing and cascades ---------- */
route: {
  intro: 'Every question goes to a model. Send everything to the big one, everything to the small one, let a router decide, or try the small one first and escalate. Watch good answers and the GPU bill per 1,000 questions.',
  note: 'Model: answers of 1,000 prompt and 250 output tokens. Small = 8B on 1 H100, big = 70B on 4 H100s (aiServe, full batches); cost = GPU price a second ÷ answers a second. Assumed, to make the trade visible: the small model answers easy questions well and hard ones badly; the big one answers both well. The router is a small classifier (aiGuard, 300 tokens) that sends a question the right way with the accuracy you pick. The cascade checks every small answer and escalates the bad ones it catches (90% caught, assumed); an escalated question waits for the whole small answer first.',
  init: ()=>({hard:.2, how:'big', acc:.95}),
  controls: S=> labSeg('hard','Share of hard questions',[[.1,'10%'],[.2,'20%'],[.4,'40%']],S.hard)
    + labSeg('how','Send questions',[['big','All to the big model'],['small','All to the small model'],['router','Router decides'],['cascade','Small first, escalate']],S.how)
    + (S.how==='router' ? labSeg('acc','Router accuracy (assumed)',[[.85,'85%'],[.95,'95%'],[.99,'99%']],S.acc) : ''),
  model(S){
    const sm = aiServe(Object.assign({model:'8b', tp:1}, AI_SHAPE)), bg = aiServe(Object.assign({model:'70b', tp:4}, AI_SHAPE));
    const R = aiGuard({tokens:300}), cs = aiPer(sm), cb = aiPer(bg), cr = R.usdHour/3600/R.qps, h = S.hard, a = S.acc, c = .9;
    let good, each, toBig, waitBig = bg.ttft;
    if(S.how==='big'){ good = 1; each = cb; toBig = 1; }
    else if(S.how==='small'){ good = 1 - h; each = cs; toBig = 0; }
    else if(S.how==='router'){ toBig = h*a + (1-h)*(1-a); good = 1 - h*(1-a); each = cr + toBig*cb + (1-toBig)*cs; }
    else { toBig = h*c; good = 1 - h*(1-c); each = cs + toBig*cb; waitBig = sm.gen + bg.ttft; }
    const first = S.how==='big' ? bg.ttft : S.how==='small' ? sm.ttft : S.how==='router' ? R.ms/1000 + (toBig*bg.ttft + (1-toBig)*sm.ttft) : sm.ttft;
    return {sm, bg, R, cs, cb, good, each, per1k: each*1000, all: cb*1000, toBig, waitBig, first};
  },
  view(S, M){
    const L = [['All to big', M.all, 1], ['This setup', M.per1k, M.good]];
    return labBars(L.map(([n, v, g])=> [n, v, M.all, v <= M.all/2 && g >= .95 ? 'good' : 'ref', `$${v.toFixed(3)} · ${labPct(g*100)} good`]), 'GPU cost per 1,000 questions')
      + labSheet([
        ['Small model', `8B on 1 × H100: ${M.sm.rps.toFixed(1)} answers/s`, `$${(M.cs*1000).toFixed(3)} per 1,000`],
        ['Big model', `70B on 4 × H100: ${M.bg.rps.toFixed(1)} answers/s`, `$${(M.cb*1000).toFixed(3)} per 1,000`],
        ['Sent to the big model', S.how==='cascade' ? 'escalated after the small answer' : S.how==='router' ? 'by the router, right or wrong' : '', labPct(M.toBig*100)],
        ['Good answers', `${labPct(S.hard*100)} of questions are hard`, labPct(M.good*100), 'lx-key'],
      ])
      + labNote(this.note);
  },
  nums: (S, M)=>[['Good answers', labPct(M.good*100), M.good >= .97 ? 'good' : M.good < .9 ? 'bad' : ''], ['Per 1,000 questions', '$' + M.per1k.toFixed(3), M.per1k <= M.all/2 ? 'good' : ''], ['Escalated wait', S.how==='cascade' ? aiFmt.ms(M.waitBig) : '—', S.how==='cascade' && M.waitBig > 5 ? 'bad' : '']],
  say(S, M){
    if(S.how==='small') return `Cheap, but **${labPct((1-M.good)*100)}** of answers are bad: every hard question gets the small model.`;
    if(S.how==='big') return `Every answer is good and every answer pays for the 70B model: **$${M.per1k.toFixed(3)}** per 1,000, about ${(M.cb/M.cs).toFixed(0)} times the small one.`;
    if(S.how==='cascade') return `Most questions stop at the small model. The ${labPct(M.toBig*100)} that escalate wait **${aiFmt.ms(M.waitBig)}** for the small answer, the check and then the big model.`;
    return `The router sends **${labPct(M.toBig*100)}** to the big model. Its mistakes cost twice: easy questions sent big waste money, hard ones sent small come back bad.`;
  },
  goals: [
    {text:'Send everything to the small model and see what share of answers goes bad.', test:(S)=> S.how==='small'},
    {text:'Keep **97%** of answers good for under **half** the cost of sending everything to the big model.', test:(S,M)=> M.good >= .97 && M.per1k <= M.all/2, win:'A router or cascade sends only the hard questions to the expensive model.'},
    {text:'Use the cascade and see how long an escalated question waits.', test:(S)=> S.how==='cascade'},
  ],
},

/* ---------- Admission control and priority tiers ---------- */
admit: {
  intro: 'A fixed GPU fleet, three kinds of traffic and a sudden surge of free users. Decide who gets in when demand is bigger than the fleet.',
  note: 'Model: 8 copies of an 8B model on H100s, each finishing about 25 answers a second (aiServe, 1,000-token prompts, 250-token answers): about 197 a second in all. Normal demand: paying users 80, free users 60 and a batch API 40 answers a second; the surge multiplies the free users. With no control everyone joins one queue: when demand is above capacity the queue grows every second, so the wait after one minute = 60 s × (demand − capacity) ÷ capacity, for everyone. A token budget caps free users at their normal 60 a second and answers the rest "429, try later". Priority serves paying users first, then free users, and holds batch work in a queue for quiet hours.',
  init: ()=>({surge:1, how:'fifo'}),
  controls: S=> labSeg('surge','Free-user surge',[[1,'None'],[2,'2×'],[3,'3×']],S.surge)
    + labSeg('how','Admission control',[['fifo','None: one queue'],['budget','Token budget per tier'],['priority','Priority tiers']],S.how),
  model(S){
    const one = aiServe(Object.assign({model:'8b', tp:1}, AI_SHAPE)), cap = one.rps * 8;
    const T = [{n:'Paying users', d:80}, {n:'Free users', d:60*S.surge}, {n:'Batch API', d:40}], D = T.reduce((s, t)=> s + t.d, 0);
    let wait = 0;
    if(S.how==='fifo'){ const f = Math.min(1, cap/D); T.forEach(t=>{ t.ok = t.d*f; t.out = D > cap ? 'waits, then times out' : ''; }); wait = D > cap ? 60*(D - cap)/cap : 0; }
    else if(S.how==='budget'){ const fr = Math.min(T[1].d, 60), rest = cap - T[0].d - fr; T[0].ok = T[0].d; T[1].ok = fr; T[1].out = T[1].d > fr ? '429: try later' : ''; T[2].ok = Math.min(T[2].d, Math.max(0, rest)); T[2].out = T[2].ok < T[2].d ? '429: try later' : ''; }
    else { let left = cap; T.forEach((t, i)=>{ t.ok = Math.min(t.d, left); left -= t.ok; t.out = t.ok < t.d ? (i===2 ? 'held for quiet hours' : '429: try later') : ''; }); }
    T.forEach(t=> t.f = t.d ? t.ok/t.d : 1);
    return {one, cap, T, D, wait, load: D/cap};
  },
  view(S, M){
    return labBars(M.T.map(t=> [t.n, t.f, 1, t.f >= 1 ? 'good' : t.f < .7 ? 'bad' : 'ref', `${Math.round(t.ok)} of ${Math.round(t.d)} a second${t.out ? ' · rest: ' + t.out : ''}`]), 'Answered at once, by tier')
      + labSheet([
        ['Fleet', `10 × 8B on H100, ${M.one.rps.toFixed(1)} answers/s each`, `${Math.round(M.cap)} a second`],
        ['Demand', `paying 80 + free ${60*S.surge} + batch 40`, `${Math.round(M.D)} a second`, M.D > M.cap ? 'lx-key' : ''],
        ['Queue wait after 1 minute', S.how==='fifo' ? 'everyone, paying users too' : 'admitted work only', S.how==='fifo' ? aiFmt.ms(M.wait) : 'about 0 s'],
      ])
      + labNote(this.note);
  },
  nums: (S, M)=>[['Demand ÷ capacity', labPct(M.load*100), M.load > 1 ? 'bad' : 'good'], ['Paying users answered', labPct(M.T[0].f*100), M.T[0].f >= 1 ? 'good' : 'bad'], ['Wait after 1 min', S.how==='fifo' ? aiFmt.ms(M.wait) : '0 s', S.how==='fifo' && M.wait > 10 ? 'bad' : '']],
  say(S, M){
    if(M.D <= M.cap) return `Demand is **${labPct(M.load*100)}** of the fleet: everyone gets in. Admission control matters when it is not.`;
    if(S.how==='fifo') return `One queue for everyone: it grows by ${Math.round(M.D - M.cap)} requests every second, so after a minute **paying users wait ${aiFmt.ms(M.wait)}** like everyone else, and most give up.`;
    if(S.how==='budget') return `Free users are capped at their budget; the extra ${Math.round(M.T[1].d - M.T[1].ok)} a second get a fast "try later" instead of a long wait. Paying users are untouched.`;
    return `Paying users first, then free users; batch work waits for quiet hours instead of being lost.`;
  },
  goals: [
    {text:'With a **3×** surge and no control, see how long paying users wait after a minute.', test:(S,M)=> S.surge===3 && S.how==='fifo'},
    {text:'In the **3×** surge, answer **100%** of paying users at once.', test:(S,M)=> S.surge===3 && M.T[0].f >= 1, win:'Shed or cap the low tiers early, so the queue never forms.'},
    {text:'In the **3×** surge, keep batch work instead of refusing it.', test:(S,M)=> S.surge===3 && S.how==='priority'},
  ],
},

/* ---------- Fallbacks and failover ---------- */
fallback: {
  intro: 'Your main model fleet is good but not perfect. Add a fallback, pick a timeout and a retry count, and see availability, the wait during an outage and the extra load retries put on a struggling fleet.',
  note: 'Model: availability is the share of a month the path answers. With a fallback, a request fails only if both fail: 1 − (1 − a) × (1 − b), true only if their failures are independent (another region or provider; a shared gateway or bug breaks both, and is not counted here). The fallbacks are assumed 99.9% available. When the main fleet hangs, a request waits the timeout on every try before falling back: timeout × (retries + 1). Each retry is another request on the fleet that is already struggling: load × (retries + 1). A month is 43,800 minutes.',
  init: ()=>({main:.995, fb:'none', timeout:30, retries:3}),
  controls: S=> labSeg('main','Main fleet availability',[[.995,'99.5%'],[.999,'99.9%']],S.main)
    + labSeg('fb','Fallback',[['none','None'],['small','Our own smaller model'],['other','Another region or provider']],S.fb)
    + labSeg('timeout','Timeout',[[2,'2 s to first token'],[10,'10 s'],[30,'30 s']],S.timeout)
    + labSeg('retries','Retries before falling back',[[0,'0'],[1,'1'],[3,'3']],S.retries),
  model(S){
    const b = S.fb==='none' ? 0 : .999, av = 1 - (1 - S.main)*(1 - b), down = (1 - av)*43800;
    return {b, av, down, wait: S.timeout*(S.retries + 1), mult: S.retries + 1};
  },
  view(S, M){
    return labBars([['Main fleet alone', S.main, 1, 'ref', labPct(S.main*100) + ` · ${Math.round((1-S.main)*43800)} min down a month`], ['With this fallback', M.av, 1, M.av >= .9999 ? 'good' : 'ref', (M.av*100).toFixed(M.av >= .9999 ? 4 : 2) + '%' + ` · ${M.down < 10 ? M.down.toFixed(1) : Math.round(M.down)} min down a month`]].map(r=> [r[0], (r[1] - .99)/.01, 1, r[3], r[4]]), 'Availability (bars start at 99%)')
      + labSheet([
        ['Wait before the fallback answers', `${S.timeout} s × ${S.retries + 1} tries`, aiFmt.ms(M.wait), M.wait > 10 ? 'lx-key' : ''],
        ['Load on the struggling fleet', `each user request becomes ${M.mult} requests`, `${M.mult}×`],
        ['What users get', S.fb==='small' ? 'shorter, plainer answers while it lasts' : S.fb==='other' ? 'the same quality, at another price' : 'an error', ''],
      ])
      + labNote(this.note);
  },
  nums: (S, M)=>[['Availability', (M.av*100).toFixed(M.av >= .9999 ? 4 : 2) + '%', M.av >= .9999 ? 'good' : ''], ['Wait in an outage', aiFmt.ms(M.wait), M.wait <= 5 ? 'good' : M.wait > 30 ? 'bad' : ''], ['Retry load', M.mult + '×', M.mult > 2 ? 'bad' : '']],
  say(S, M){
    if(S.fb==='none') return `Without a fallback the path is only as good as the main fleet: **${Math.round(M.down)} minutes** down a month.`;
    if(M.wait > 10) return `The fallback exists, but users wait **${aiFmt.ms(M.wait)}** before it answers, and ${S.retries} retries multiply the load on a fleet that is already failing.`;
    return `Fail fast, fall back fast: users wait **${aiFmt.ms(M.wait)}** in an outage, and the path is up **${(M.av*100).toFixed(4)}%** of the time.`;
  },
  goals: [
    {text:'Reach **99.99%** availability.', test:(S,M)=> M.av >= .9999},
    {text:'With a fallback, keep the wait in an outage at **5 s** or less.', test:(S,M)=> S.fb!=='none' && M.wait <= 5, win:'A short timeout on the first token, and few retries, hand over quickly.'},
    {text:'See **3** retries put **4×** the load on a struggling fleet.', test:(S,M)=> S.retries===3},
  ],
},

/* ---------- LoRA adapters: many fine-tunes on shared GPUs ---------- */
lora: {
  intro: 'Every customer wants their own fine-tuned model. Give each one a dedicated copy, or serve one base model with a small adapter per customer.',
  note: 'Model: 8B model, 1,000-token prompts and 250-token answers (aiServe), GPUs kept at most 70% busy, H100 at $6.88 an hour. Dedicated: each customer gets at least one GPU with its own full copy. Shared: every GPU holds the base model once plus every customer\'s adapter (aiLora: rank r on the query, key, value and output matrices of every layer, 16-bit), which takes memory from the KV cache; mixing adapters in a batch costs 10% more time per step (assumed). Above 20 GB of adapters, a GPU keeps only the busiest in memory and loads the rest from CPU memory when needed (not modelled further).',
  init: ()=>({n:100, rank:16, rps:.5, how:'dedicated'}),
  controls: S=> labSeg('n','Customers',[[10,'10'],[100,'100'],[1000,'1,000']],S.n)
    + labSeg('rps','Traffic per customer',[[.05,'0.05 a second'],[.5,'0.5 a second']],S.rps)
    + labSeg('rank','Adapter rank',[[8,'8'],[16,'16'],[64,'64']],S.rank)
    + labSeg('how','Serving',[['dedicated','A dedicated model per customer'],['shared','One base model + adapters']],S.how),
  model(S){
    const L = aiLora({rank:S.rank, n:S.n}), held = Math.min(L.total, 20e9), base = aiServe(Object.assign({model:'8b'}, AI_SHAPE));
    const sh = aiServe(Object.assign({model:'8b', extra:held}, AI_SHAPE)), shRps = sh.rps / (1 + AI_LORA_SLOW);
    const ded = S.n * Math.max(1, Math.ceil(S.rps / (base.rps*.7))), tot = S.n*S.rps, shared = Math.max(1, Math.ceil(tot / (shRps*.7)));
    const gpus = S.how==='dedicated' ? ded : shared, month = g=> g * AI_GPUS.h100.usd * 730;
    return {L, held, base, sh, shRps, ded, shared, gpus, tot, cost: month(gpus), dedCost: month(ded), shCost: month(shared), busy: tot / (gpus * (S.how==='dedicated' ? base.rps : shRps))};
  },
  view(S, M){
    return labBars([['Dedicated', M.dedCost, M.dedCost, 'ref', `${M.ded.toLocaleString('en')} GPUs · ${aiUsd(M.dedCost)} a month`], ['Shared + adapters', M.shCost, M.dedCost, 'good', `${M.shared.toLocaleString('en')} GPUs · ${aiUsd(M.shCost)} a month`]], 'GPU bill a month')
      + labSheet([
        ['One adapter', `rank ${S.rank}: ${aiFmt.n(M.L.params)} numbers (${(M.L.share*100).toFixed(2)}% of the model)`, aiFmt.mb(M.L.bytes)],
        ['All adapters', `${S.n.toLocaleString('en')} customers`, aiFmt.mb(M.L.total) + (M.L.total > 20e9 ? ' (only 20 GB kept on the GPU)' : ''), M.L.total > 20e9 ? 'lx-key' : ''],
        ['Shared GPU', `batch ${M.sh.batch} after adapters, 10% mixing cost`, M.shRps.toFixed(1) + ' answers/s'],
        ['GPUs busy', `${M.tot.toLocaleString('en')} answers a second in all`, labPct(M.busy*100)],
      ])
      + labNote(this.note);
  },
  nums: (S, M)=>[['GPUs', M.gpus.toLocaleString('en')], ['Per month', aiUsd(M.cost), S.how==='shared' ? 'good' : ''], ['GPUs busy', labPct(M.busy*100), M.busy < .2 ? 'bad' : '']],
  say(S, M){
    if(S.how==='dedicated') return `**${M.ded.toLocaleString('en')} GPUs**, most of them ${labPct(M.busy*100)} busy: a quiet customer still needs a whole GPU to hold a 16 GB copy of the model.`;
    if(M.L.total > 20e9) return `${S.n.toLocaleString('en')} rank-${S.rank} adapters need **${aiFmt.gb(M.L.total)}**: more than a GPU should give up. Keep the busy ones on the GPU and load the rest on demand.`;
    return `One base model serves every customer: adapters of **${aiFmt.mb(M.L.bytes)}** each, and **${M.shared} GPU${M.shared > 1 ? 's' : ''}** instead of ${M.ded.toLocaleString('en')}.`;
  },
  goals: [
    {text:'Serve **100** customers on shared GPUs for under a **tenth** of the dedicated bill.', test:(S,M)=> S.n===100 && S.how==='shared' && M.shCost*10 < M.dedCost},
    {text:'Make all the adapters together need more than **20 GB**.', test:(S,M)=> M.L.total > 20e9, win:'Then adapters must move between CPU and GPU memory, and the busiest stay put.'},
    {text:'See the dedicated bill for **1,000** customers.', test:(S,M)=> S.n===1000 && S.how==='dedicated'},
  ],
},

/* ---------- Semantic caching ---------- */
semcache: {
  intro: 'Seventeen support questions arrive one after another. A miss goes to the model and is stored; a later question close enough to a stored one gets its answer. Move the threshold and count right and wrong hits.',
  note: 'Model: each question has a hand-made vector with one number per theme (refund, returns, shipping abroad, Canada, Mexico, delivery time, password, something broken, cancel, subscription, order); real embeddings have hundreds of unnamed numbers. Similarity is the real cosine of the two vectors. A hit is wrong when the stored question needs a different answer. "Exact" matches the text after lower-casing and dropping punctuation. "Same named things" lets a hit through only if both questions name the same country. Each hit saves one model call: about $0.00008 for an 8B answer (aiServe, 1,000 + 250 tokens).',
  init: ()=>({mode:'semantic', th:.8, ent:false}),
  controls: S=> labSeg('mode','Cache key',[['exact','Exact text'],['semantic','Meaning (embedding)']],S.mode)
    + (S.mode==='semantic' ? labSeg('th','Similarity threshold',[[.8,'0.80'],[.85,'0.85'],[.9,'0.90'],[.95,'0.95'],[.98,'0.98']],S.th) + labSeg('ent','Also require',[[false,'Nothing more'],[true,'Same named things']],S.ent) : ''),
  model(S){ const C = aiSemCache(S.mode, S.th, S.ent), one = aiPer(aiServe(Object.assign({model:'8b'}, AI_SHAPE))); return Object.assign(C, {one, saved: C.hits*one}); },
  view(S, M){
    return `<ol class="ai-sc">${M.rows.map((r, k)=> `<li class="${r.wrong ? 'bad' : r.hit ? 'hit' : 'miss'}" style="animation-delay:${k*.03}s"><span class="ai-sc-q">${esc(r.Q.q)}</span><span class="ai-sc-r">${r.hit ? (r.wrong ? 'wrong answer' : 'hit') + ` · ${S.mode==='exact' ? 'same text' : r.sim.toFixed(3)}: "${esc(r.best.q)}"` : 'miss: asked the model' + (S.mode==='semantic' && r.best ? `, nearest ${r.sim.toFixed(3)}` : '')}</span></li>`).join('')}</ol>`
      + labBars([['Right hits', M.right, M.n, 'good', String(M.right)], ['Wrong answers', M.wrong, M.n, M.wrong ? 'bad' : 'good', String(M.wrong)], ['Misses (model called)', M.miss, M.n, 'ref', String(M.miss)]], `${M.n} questions`)
      + labNote(this.note);
  },
  nums: (S, M)=>[['Hit rate', labPct(M.hits/M.n*100)], ['Wrong answers', String(M.wrong), M.wrong ? 'bad' : 'good'], ['Model calls saved', String(M.hits)]],
  say(S, M){
    if(S.mode==='exact') return `Exact text catches only **${M.hits}** of ${M.n}: people almost never type the same words twice.`;
    if(M.wrong){ const w = M.rows.find(r=> r.wrong); return `**${M.wrong} wrong answer${M.wrong > 1 ? 's' : ''}**. "${w.Q.q}" got the answer to "${w.best.q}" (similarity ${w.sim.toFixed(3)}): close in meaning, different in what matters.`; }
    return `**${M.right}** right hits and no wrong answers at ${S.th.toFixed(2)}${S.ent ? ' with named things checked' : ''}: ${M.miss} questions still went to the model.`;
  },
  goals: [
    {text:'See how few hits an **exact** text cache gets.', test:(S)=> S.mode==='exact'},
    {text:'At threshold **0.80**, find a wrong answer.', test:(S,M)=> S.mode==='semantic' && S.th===.8 && M.wrong > 0},
    {text:'Get **at least 6** right hits with **no** wrong answers.', test:(S,M)=> M.right >= 6 && M.wrong===0, win:'A threshold alone either lets the Canada answer reach Mexico or catches only 5. Checking the named things makes 0.95 safe.'},
  ],
},

/* ---------- Prompt prefix reuse ---------- */
prefix: {
  intro: 'Every request starts with the same system prompt. With prefix caching the GPU reads it once and every request reuses it. See what that does to the wait and the bill, and how the order of the prompt decides whether it works.',
  note: 'Model: 8B on one H100 (aiServe), a system prompt of the size you pick, 300 tokens of user text and a 250-token answer. With caching on and the fixed part first, the shared tokens are prefilled once and kept once in the KV cache for every request (paged cache). If the user text comes first, no two prompts start the same, so nothing is shared.',
  init: ()=>({sys:2000, cache:false, order:'fixed'}),
  controls: S=> labSeg('sys','System prompt and examples',[[500,'500 tokens'],[2000,'2,000 tokens'],[4000,'4,000 tokens']],S.sys)
    + labSeg('cache','Prefix caching',[[false,'Off'],[true,'On']],S.cache)
    + labSeg('order','Prompt order',[['fixed','Fixed part first, user text last'],['user','User text first']],S.order),
  model(S){
    const P = S.sys + 300, shared = S.cache && S.order==='fixed' ? S.sys : 0;
    const G = aiServe({model:'8b', prompt:P, output:250, shared}), O = aiServe({model:'8b', prompt:P, output:250});
    return {G, O, P, shared, each: aiPer(G), off: aiPer(O)};
  },
  view(S, M){
    const seg = (w, c, t)=> `<i class="${c}" style="width:${(w/M.P*100).toFixed(2)}%" title="${esc(t)}"></i>`;
    return `<div class="lx-h">One prompt, ${M.P.toLocaleString('en')} tokens</div><div class="ai-stack ai-pfx">${S.order==='fixed' ? seg(S.sys, M.shared ? 'ai-s1' : 'ai-s3', 'system prompt') + seg(300, 'ai-s0', 'user text') : seg(300, 'ai-s0', 'user text') + seg(S.sys, 'ai-s3', 'system prompt')}</div>`
      + `<div class="ai-mem-k"><span><i class="ai-s1"></i>Reused from the cache</span><span><i class="ai-s3"></i>Read again for every request</span><span><i class="ai-s0"></i>This user's text</span></div>`
      + labSheet([
        ['Prefill per request', `${(M.P - M.shared).toLocaleString('en')} new tokens`, aiFmt.ms(M.G.prefill)],
        ['Requests in a batch', M.shared ? 'the shared part is stored once' : 'each request stores the whole prompt', String(M.G.batch)],
        ['Answers a second', '1 × H100', labBig(M.G.rps)],
        ['Per answer', M.shared ? `was $${M.off.toFixed(5)} without reuse` : '', '$' + M.each.toFixed(5), 'lx-key'],
      ])
      + labNote(this.note);
  },
  nums: (S, M)=>[['First token', aiFmt.ms(M.G.ttft), M.G.ttft < .05 ? 'good' : M.G.ttft > .15 ? 'bad' : ''], ['Answers/s per GPU', M.G.rps.toFixed(1)], ['Per answer', '$' + M.each.toFixed(5), M.shared ? 'good' : '']],
  say(S, M){
    if(S.cache && S.order==='user') return `Caching is on but saves nothing: the prompt starts with the user's text, so **no two prompts share a beginning**.`;
    if(!M.shared) return `Every request reads the same ${S.sys.toLocaleString('en')} tokens again: **$${M.each.toFixed(5)}** an answer.`;
    return `The ${S.sys.toLocaleString('en')}-token prefix is read once: **${(M.off/M.each).toFixed(1)}×** cheaper per answer and the first token comes in **${aiFmt.ms(M.G.ttft)}**.`;
  },
  goals: [
    {text:'With a **4,000**-token system prompt, make answers at least **5×** cheaper.', test:(S,M)=> S.sys===4000 && M.off/M.each >= 5},
    {text:'Turn caching on but put the **user text first**, and see it save nothing.', test:(S,M)=> S.cache && S.order==='user'},
    {text:'Get the first token in under **30 ms**.', test:(S,M)=> M.G.ttft < .03, win:'Only the new tokens are prefilled.'},
  ],
},

/* ---------- Batch versus online inference ---------- */
offline: {
  intro: 'A nightly job: summarise a pile of documents. Push them through the live API, rent GPUs just for the job, or run them in the hours when the live fleet is idle.',
  note: 'Model: 8B on H100s (aiServe), 2,000-token documents and 200-token summaries. The live fleet keeps batches at 16 so each user gets fast tokens (about 130 a second), and is sized for its busiest hour of 400 answers a second at 70% busy; through the day it follows an assumed office-hours shape (1.0 at the busiest hour, 0.15 at night). Its idle capacity is the spare answers in the quiet hours, when traffic is under half the busiest hour: (copies × answers a second − traffic) over those hours. Batch jobs run with batches as full as memory allows (203 of these requests). GPUs for the job alone are rented by the hour at $6.88; the idle hours are already paid for.',
  init: ()=>({docs:1e6, how:'live'}),
  controls: S=> labSeg('docs','Documents',[[1e6,'1 million'],[1e7,'10 million'],[1e8,'100 million']],S.docs)
    + labSeg('how','Run it',[['live','Through the live API now'],['own','On GPUs rented for 8 hours'],['idle','In the live fleet\'s idle hours']],S.how),
  model(S){
    const on = aiServe({model:'8b', prompt:2000, output:200, batch:16}), off = aiServe({model:'8b', prompt:2000, output:200});
    const copies = Math.ceil(400 / (on.rps*.7)), idle = AI_DAY.reduce((s, f)=> s + (f <= .5 ? Math.max(0, copies*on.rps - 400*f)*3600 : 0), 0) / on.rps * off.rps;
    const gpuH = S.docs / off.rps / 3600, liveH = S.docs / on.rps / 3600;
    const usd = S.how==='idle' ? (S.docs <= idle ? 0 : (S.docs - idle)/off.rps/3600 * AI_GPUS.h100.usd) : (S.how==='live' ? liveH : gpuH) * AI_GPUS.h100.usd;
    const hours = S.how==='own' ? 8 : S.how==='live' ? S.docs / (copies*on.rps*.3) / 3600 : null;
    return {on, off, copies, idle, gpuH, liveH, usd, fits: S.docs <= idle, rent: Math.ceil(gpuH/8), hours};
  },
  view(S, M){
    return labBars([['Through the live API', M.liveH*AI_GPUS.h100.usd, M.liveH*AI_GPUS.h100.usd, 'ref', aiUsd(M.liveH*AI_GPUS.h100.usd)], ['Rented, full batches', M.gpuH*AI_GPUS.h100.usd, M.liveH*AI_GPUS.h100.usd, 'ref', aiUsd(M.gpuH*AI_GPUS.h100.usd)], ['Idle hours', M.fits ? 0 : (S.docs - M.idle)/M.off.rps/3600*AI_GPUS.h100.usd, M.liveH*AI_GPUS.h100.usd, 'good', M.fits ? '$0 extra' : aiUsd((S.docs - M.idle)/M.off.rps/3600*AI_GPUS.h100.usd) + ' for the overflow']], `GPU cost for ${aiFmt.n(S.docs)} summaries`)
      + labSheet([
        ['Live fleet', `${M.copies} copies, batch ${M.on.batch}: ${M.on.rps.toFixed(1)} answers/s each`, `${Math.round(1/M.on.step)} tokens/s per user`],
        ['Batch job', `full batches of ${M.off.batch}`, `${M.off.rps.toFixed(1)} answers/s per GPU`],
        ['Idle capacity a night', 'the quiet hours the live fleet is not using', `about ${aiFmt.n(M.idle)} summaries`, M.fits ? '' : 'lx-key'],
        ['This plan', S.how==='own' ? `${M.rent} GPUs for 8 hours` : S.how==='live' ? `about ${aiFmt.ms(M.hours*3600)} using 30% of the fleet` : M.fits ? 'fits in tonight\'s idle hours' : 'more than one night of idle hours', M.usd===0 ? '$0' : aiUsd(M.usd)],
      ])
      + labNote(this.note);
  },
  nums: (S, M)=>[['GPU cost', M.usd===0 ? '$0' : aiUsd(M.usd), M.usd===0 ? 'good' : ''], ['GPU-hours of work', aiFmt.n(S.how==='live' ? M.liveH : M.gpuH)], ['Fits idle hours', M.fits ? 'yes' : 'no', M.fits ? 'good' : 'bad']],
  say(S, M){
    if(S.how==='live') return `Through the live API the job runs at the live fleet's small batches, competes with users, and costs **${aiUsd(M.usd)}** of GPU time.`;
    if(S.how==='own') return `Full batches make each GPU-hour count: **${M.rent} GPUs for 8 hours**, ${aiUsd(M.usd)}.`;
    return M.fits ? `The live fleet is mostly idle at night: **${aiFmt.n(S.docs)}** summaries fit in it for no extra GPUs.` : `Too big for one night of quiet hours (about ${aiFmt.n(M.idle)}): spread it over nights or rent for the rest.`;
  },
  goals: [
    {text:'Summarise **1 million** documents for **$0** of extra GPUs.', test:(S,M)=> S.docs===1e6 && M.usd===0},
    {text:'Find a job too big for one night of idle capacity.', test:(S,M)=> S.how==='idle' && !M.fits},
    {text:'Compare the live API and rented full-batch GPUs for **10 million** documents.', test:(S)=> S.docs===1e7 && S.how!=='idle'},
  ],
},

/* ---------- Cost per request: self-hosted or per-token API ---------- */
selfhost: {
  intro: 'Run your own GPUs, or pay a provider per token? Pick a daily volume, a model and a per-token price, and find where the lines cross.',
  note: 'Model: 1,000 prompt tokens and 250 output tokens per request. Self-hosted: 8B on 1 H100 or 70B on 4 (aiServe), sized for a busiest hour 3 times the daily average at 70% busy, never fewer than 2 copies (one can fail), running all day at $6.88 per H100 an hour; people, monitoring and spare capacity are not counted. API: price per million input and output tokens. The three price points are examples of cheap, middle and premium tiers, not any provider\'s list price; check your provider\'s current page.',
  init: ()=>({day:1e5, model:'8b', price:1}),
  controls: S=> labSeg('day','Requests a day',[[1e4,'10k'],[1e5,'100k'],[1e6,'1 million'],[1e7,'10 million']],S.day)
    + labSeg('model','Self-hosted model',[['8b','8B on 1 H100'],['70b','70B on 4 H100s']],S.model)
    + labSeg('price','API price per million tokens (in / out)',[[0,'$0.15 / $0.60'],[1,'$1 / $4'],[2,'$3 / $15']],S.price),
  model(S){
    const P = [[.15, .6], [1, 4], [3, 15]][S.price], api = (1000*P[0] + 250*P[1]) / 1e6;
    const G = aiServe(Object.assign(aiSetup(S.model), AI_SHAPE)), peak = S.day/86400*3;
    const copies = Math.max(2, Math.ceil(peak / (G.rps*.7))), dayUsd = copies * G.usdHour * 24, self = dayUsd / S.day;
    const even = copies===2 ? dayUsd / api : null;   /* below the 2-copy floor, the daily bill is fixed */
    return {P, api, G, peak, copies, dayUsd, self, even, busy: S.day/86400 / (copies*G.rps)};
  },
  view(S, M){
    const top = Math.max(M.api, M.self);
    return labBars([['Per-token API', M.api, top, M.api <= M.self ? 'good' : 'ref', '$' + M.api.toFixed(5) + ' a request'], ['Self-hosted', M.self, top, M.self < M.api ? 'good' : 'ref', '$' + M.self.toFixed(5) + ' a request']], 'Cost per request')
      + labSheet([
        ['Self-hosted fleet', `${M.copies} × ${M.G.M.name} on ${M.G.tp} H100${M.G.tp > 1 ? 's' : ''}, ${M.G.rps.toFixed(1)} answers/s each`, aiUsd(M.dayUsd) + ' a day'],
        ['Average use', `busiest hour ${M.peak.toFixed(1)} a second`, labPct(M.busy*100) + ' busy'],
        ['API', `1,000 × $${M.P[0]} + 250 × $${M.P[1]} per million`, '$' + M.api.toFixed(5)],
        ['Break-even', M.even ? 'below this, the 2-copy floor costs more than the API' : 'past the floor: cost grows with traffic', M.even ? aiFmt.n(M.even) + ' a day' : '—', 'lx-key'],
      ])
      + labNote(this.note);
  },
  nums: (S, M)=>[['Self-hosted', '$' + M.self.toFixed(5), M.self < M.api ? 'good' : ''], ['API', '$' + M.api.toFixed(5), M.api <= M.self ? 'good' : ''], ['GPUs busy', labPct(M.busy*100), M.busy < .1 ? 'bad' : '']],
  say(S, M){
    if(M.self > M.api) return `At ${aiFmt.n(S.day)} a day the self-hosted fleet is **${labPct(M.busy*100)}** busy: you pay for ${M.copies} copies that mostly wait. The API is cheaper here.`;
    return `At ${aiFmt.n(S.day)} a day the GPUs are busy enough: **$${M.self.toFixed(5)}** a request against $${M.api.toFixed(5)} on the API.`;
  },
  goals: [
    {text:'At **10k** requests a day, see that the API is cheaper.', test:(S,M)=> S.day===1e4 && M.api < M.self},
    {text:'Find a volume where self-hosting the **8B** model beats the **$1 / $4** API.', test:(S,M)=> S.model==='8b' && S.price===1 && M.self < M.api, win:'Self-hosting wins when the GPUs are kept busy.'},
    {text:'See what a request costs on the self-hosted **70B** model at **10 million** a day.', test:(S,M)=> S.model==='70b' && S.day===1e7},
  ],
},
});
