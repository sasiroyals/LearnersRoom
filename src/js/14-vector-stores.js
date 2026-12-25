/* 14-vector-stores.js: the live chapter "Vector stores at scale". Finding the nearest lists among many: compare all, or walk towards them. How long
   it takes and how many machines it needs come from aiVector; how often a near one is missed is a curve that is written down here. */
import { SD_LIVE } from './13s-story.js';
import { kaiGb, kaiStops, kaiUsd } from './13u-live-ai.js';
import { kAt, kBars, kCurve, kDiff, kDots, kKeep, kLoad, kMs, kN, kPart, kPct, kRow } from './13u-live-kit.js';
import { AI_SHARD, aiVector } from './70-aisd-1-retrieval.js';
{
const BYTE = .015, AGAIN = .1;   /* one byte a number: what it misses more, and how much of that is left when the best 100 are compared again with the full numbers (assumed) */
/* of the ten that are really nearest, how many a walk with a list of ef finds: 97% at 96, as in Weaviate's published test (see 70-aisd-1); the shape of the curve is assumed */
const finds = (ef, bits, again)=> Math.max(0, 1 - .9*Math.pow(ef, -.75) - (bits===8 ? BYTE*(again ? AGAIN : 1) : 0));
/* rps questions a second; m: million lists; how: compare all, or walk; ef: how many good ones a walk keeps in mind; bits: 32 or 8 for each number; copies of everything; down: one machine is gone */
const base = {rps:2, m:1, how:'all', ef:64, bits:32, copies:1, down:0};
const solve = kKeep(c=>{
  const V = aiVector({n:c.m*1e6, ef:c.ef, bits:c.bits, exact:c.how==='all'}), left = c.copies - (c.down ? 1 : 0), all = c.how==='all';
  const miss = c.down && !left ? 1/V.shards : 0, share = c.rps/V.qps, use = share/Math.max(1, left)*.7, o = {V, use, busy:use, cap:V.qps*Math.max(1, left), found:(all ? 1 : finds(c.ef, c.bits, c.bits===8))*(1 - miss), miss, bad:0, machines:V.shards*c.copies, month:V.usdMonth*c.copies};
  /* V.qps is at 70% busy: above that people wait too long, so that is where it counts as full */
  const u = Math.min(use, .999)/8; return use >= 1 ? Object.assign(o, {stuck:true, come:c.rps, out:o.cap/.7, took:NaN}) : Object.assign(o, {took:V.ms*(1 + u/(1 - use)), out:c.rps});
});
const thin = c=> c.how==='all' ? 1 : Math.max(1, Math.round(c.rps/800));
const shown = (V, tight)=> Math.min(tight ? 3 : 4, V.shards);
function run(c, n, seed, keep = true){
  const M = solve(c), z = keep ? thin(c) : 1, all = c.how==='all', k = shown(M.V); return kaiStops({n, rate:c.rps/z, seed, keep, look:all ? 350 : 1.6, front:['u', 'app'], seats:Object.fromEntries(Array.from({length:4}, (_, i)=> ['s' + i, 8*c.copies/(all ? 1 : z)])),
    cls:'req', stops:(s, r)=>{ if(c.down && M.miss) r.end = 'wait'; const L = Array.from({length:k}, (_, i)=> ['s' + i, c.down && M.miss && !i ? 0 : M.V.cpu*(all ? .8 + .4*s.R() : 1), 0]); return k > 1 ? [L] : L; }});
}
function scene(c, tight){
  const N = [kPart('u', 'client', 'Questions', ...kAt(0, 0))], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), V = M.V, k = shown(V, tight);
  N.push(kPart('app', 'app', tight ? 'Search' : 'Search service', ...kAt(3, 0), {tag:V.shards > 1 ? 'asks all parts' : ''})); E.push(['u', 'app']);
  for(let i = 0; i < k; i++){ const rest = V.shards - k + 1, last = i===k - 1 && rest > 1, gone = c.down && i===0; N.push(kPart('s' + i, 'vector', V.shards===1 ? 'The store' : last ? `${rest} more` : 'Part ' + (i + 1), ...kAt(6.8, (i - (k - 1)/2)*2.4), Object.assign({small:k > 1 ? 1 : 0}, kLoad(M.use), {n:c.copies}, gone && c.copies===1 ? {state:'down', tag:'Gone'} : gone ? {tag:'one copy gone'} : k > 1 && M.use < .7 ? {tag:''} : {}))); E.push(['app', 's' + i]); }
  return {nodes:N, edges:E};
}
const like = (c, o)=> solve(Object.assign({}, c, o));
const PANELS = {
  all:(c, M)=> ['Compare with all', kRow('Lists in the store', kN(c.m*1e6)) + kRow('It compares', kN(M.V.comps), c.how==='all' ? 'bad' : 'good') + kRow('One question', kMs(M.V.cpu*1000), M.V.cpu > .1 ? 'bad' : 'good') + kRow('The machine has', AI_SHARD.vcpu + ' cores') + kRow('So it can do', kN(M.cap) + ' a second', M.stuck ? 'bad' : 'good') + kRow('It finds', kPct(M.found), 'good')],
  walk:(c, M)=> ['Ask your way there', kRow('A list knows', '16 to 32 near ones') + kRow('Start', 'anywhere') + kRow('Then', 'to the nearer ones') + kBars([['Compare all', 1e6, kN(1e6), 'bad'], ['Walk', M.V.comps, kN(M.V.comps), 'good']]) + kRow('One question', kMs(M.V.cpu*1000), 'good') + kRow('It can do', kN(M.cap) + '/s', 'good')],
  miss:(c, M)=> ['How many does it find?', kCurve(Array.from({length:24}, (_, i)=> [16 + i*11, finds(16 + i*11, c.bits, c.bits===8) - .85]), [c.ef, M.found - .85], 'little in mind', 'a lot') + kBars([32, 64, 256].map(e=> [`Keeps ${e}`, like(c, {ef:e}).V.comps, kPct(finds(e, c.bits, c.bits===8)), '', c.ef===e])) + kRow('The bar shows', 'the work') + kRow('It can do', kN(M.cap) + '/s')],
  size:(c, M)=>{ const V = M.V; return ['Does it fit?', kRow('One list', kN(V.vecBytes) + ' bytes') + kRow('With links and name', kN(V.perVec) + ' bytes') + kRow('Lists', kN(c.m*1e6)) + kBars([['All of it', V.bytes, kaiGb(V.bytes), V.shards > 1 ? 'bad' : ''], ['One machine', V.usable, kaiGb(V.usable), 'good']]) + kRow('Machines needed', String(V.shards), V.shards > 3 ? 'warm' : '')]; },
  parts:(c, M)=> ['In parts', kRow('Parts', String(M.V.shards)) + kRow('A question goes to', 'all', 'warm') + kRow('Each finds', 'its nearest ten') + kRow('The service keeps', 'the best ten', 'good') + kRow('One question', kMs(M.took)) + kRow('More parts', 'not more answers', 'warm')],
  byte:(c, M)=>{ const a = like(c, {bits:32}), b = like(c, {bits:8}); return ['Shorter numbers', kBars([['4 bytes each', a.V.bytes, kaiGb(a.V.bytes), 'bad', c.bits===32], ['1 byte each', b.V.bytes, kaiGb(b.V.bytes), 'good', c.bits===8]]) + kRow('Machines', `${a.V.shards} → ${b.V.shards}`, 'good') + kRow('In a month', `${kaiUsd(a.month)} → ${kaiUsd(b.month)}`, 'good') + kRow('Best 100', 'compared again') + kRow('It finds', kPct(M.found), 'good')]; },
  copies:(c, M)=> ['Parts and copies', kRow('Parts are for', 'memory') + kRow('Copies are for', 'questions') + kRow('Questions', kN(c.rps) + '/s') + kRow('One copy does', kN(M.V.qps) + '/s') + kRow('Copies', String(c.copies), M.stuck ? 'bad' : 'good') + kRow('Machines', `${M.V.shards} × ${c.copies} = ${M.machines}`) + kRow('In a month', kaiUsd(M.month))],
  down:(c, M)=> ['A machine is gone', kRow('Copies', String(c.copies)) + kRow('Lists that are missing', M.miss ? kPct(M.miss) : 'none', M.miss ? 'bad' : 'good') + kRow('An error', M.miss ? 'is not shown' : 'nothing to show', M.miss ? 'bad' : '') + kRow('It finds', kPct(M.found), M.miss ? 'bad' : 'good') + kRow('The others are', kPct(M.use) + ' busy', M.use > .7 ? 'warm' : 'good')],
  how:(c)=> ['What do you need?', kRow('Under 50,000 lists', 'compare all', 'good') + kRow('Some millions', 'your own database') + kRow('A hundred million', 'parts and one byte') + kRow('Finds too little?', 'keep more in mind') + kRow('Too slow?', 'keep less, or copies')],
  sum:(c, M)=> ['The whole design', kRow('Lists', kN(c.m*1e6)) + kRow('Parts and copies', `${M.V.shards} × ${c.copies}`) + kRow('One question', kMs(M.took), 'good') + kRow('It finds', kPct(M.found), 'good') + kRow('It can do', kN(M.cap) + '/s', 'good') + kRow('In a month', kaiUsd(M.month))],
};
SD_LIVE['vector-stores'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:c=> c.how==='all' ? 1 : 200, thin, legend:[['up', 'asks a part'], ['wait', 'something is missing']], warm:c=> c.how==='all' ? 6000 : 40,
  cards:(c, M)=> [{k:'took', t:'One search takes', v:M.took, fmt:v=> isFinite(v) ? kMs(v) : 'no limit', tone:!isFinite(M.took) || M.took > 100 ? 'bad' : 'good'}, {k:'found', t:'Of the ten nearest, it finds', v:M.found, fmt:kPct, tone:M.found > .96 ? 'good' : M.found > .9 ? 'warm' : 'bad'}, {k:'busy', t:'Machines', v:M.use, fmt:v=> kPct(v) + ' busy', tone:M.use >= .95 ? 'bad' : M.use > .7 ? 'warm' : 'good'}, {k:'n', t:'Machines needed', v:M.machines, fmt:kN, tone:''}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Questions', v=> kN(v) + '/s'], ['m', 'Lists', v=> kN(v*1e6)], ['how', 'It', v=> v==='all' ? 'compares all' : 'walks there'], ['ef', 'It keeps in mind', kN], ['bits', 'A number takes', v=> v===32 ? '4 bytes' : '1 byte'], ['copies', 'Copies', kN], ['down', 'One machine', v=> v ? 'is gone' : 'works again']], [['One search', M=> M.stuck ? null : M.took, kMs, true], ['It finds', M=> M.found, kPct, false], ['Machines', M=> M.machines, kN, true]]),
  operate:{
    start:{rps:1000, m:100, how:'walk'}, rps:[2, 20000], rate:'Questions', panels:[['miss', 'What it finds'], ['size', 'The memory'], ['copies', 'The copies'], ['down', 'A failure']],
    counts:[{k:'copies', t:'Copies', most:6}],
    segs:[{k:'m', t:'Lists', o:[[1, '1 million'], [10, '10 million'], [100, '100 million']]}, {k:'how', t:'It', o:[['all', 'Compares all'], ['walk', 'Walks there']]}, {k:'ef', t:'It keeps in mind', when:S=> S.how==='walk', o:[[32, '32'], [64, '64'], [256, '256']]}, {k:'bits', t:'A number takes', o:[[32, '4 bytes'], [8, '1 byte']]}, {k:'down', t:'One machine', o:[[0, 'All work'], [1, 'Is gone']]}],
    why(c, M){
      if(M.miss) return `The part on the lost machine has no copy. The others answer as if nothing had happened, and **${kPct(M.miss)}** of the lists are never looked at.`;
      if(c.how==='all') return `For each question it compares ${kN(M.V.comps)} lists on each machine. That is **${kMs(M.V.cpu*1000)}** of work${M.stuck ? `, so it manages ${kN(M.out)} a second and no more.` : '.'}`;
      if(M.stuck) return `One copy does ${kN(M.V.qps)} questions a second, and ${kN(c.rps)} come. More parts do not help, because each question goes to all of them. **More copies do.**`;
      return `It compares about ${kN(M.V.comps)} lists in each of ${M.V.shards} part${M.V.shards > 1 ? 's' : ''} and finds **${kPct(M.found)}** of the ten nearest. ${kaiGb(M.V.bytes)} on ${M.machines} machine${M.machines > 1 ? 's' : ''}, for ${kaiUsd(M.month)} a month.`;
    },
    goals:[
      {text:'Keep **100 million** lists on at most **4 machines**.', test:(c, M)=> c.m===100 && M.machines <= 4 && !M.stuck && !M.miss, win:'A quarter of the memory, and hardly a miss.'},
      {text:'Now answer **20,000 questions** a second.', test:(c, M)=> c.m===100 && c.rps >= 19600 && M.use <= .7 && !M.miss, win:'Copies share the questions. Parts only share the memory.'},
      {text:'**Lose a machine**, and miss nothing.', test:(c, M)=> c.m===100 && c.down && c.rps >= 19600 && M.use <= .75 && !M.miss, win:'One copy more than you need is what you pay for sleeping well.'},
    ],
  },
};
}
