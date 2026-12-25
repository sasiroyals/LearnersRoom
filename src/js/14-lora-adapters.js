/* 14-lora-adapters.js: the live chapter "Many fine-tuned models". Each customer wants a model of their own. A copy for each, or one for all
   with a thin sheet on top. */
import { SD_LIVE } from './13s-story.js';
import { kaiEach, kaiGb, kaiLoad, kaiMap, kaiMb, kaiMonth, kaiPer, kaiSec, kaiTalk, kaiUsd } from './13u-live-ai.js';
import { kAt, kBars, kDiff, kDots, kKeep, kLoad, kN, kPart, kPct, kPopular, kRow } from './13u-live-kit.js';
import { AI_GPUS, AI_MODELS, aiServe } from './70-aisd-0-model.js';
{
const P = 1000, O = 250, FULL = .8, STORE = 1.2e9, HOLD = 200, M8 = AI_MODELS['8b'];   /* tokens in and out; how full servers may get; bytes a second from the store into the GPU; sheets that stay in the GPU when not all of them do */
/* rps of all customers together; cust: how many; way: a copy for each, or one for all; rank: how thick a sheet is; keep: all sheets in the GPU, or those that are used; loud: one customer sends half of it all; fair: each has a share */
const base = {rps:.5, cust:1, way:'own', rank:16, keep:'all', loud:0, fair:0};
/* two thin matrices beside each of the four of attention, in every layer, two bytes a number: q and o are hidden × hidden, k and v hidden × what the KV heads have */
const sheet = r=>{ const h = M8.hidden, k = M8.kvHeads*M8.headDim; return M8.layers*r*(2*(h + h) + 2*(h + k))*2; };
const solve = kKeep(c=>{
  const one = sheet(c.rank), held = c.keep==='all' ? c.cust : Math.min(HOLD, c.cust), extra = c.way==='own' ? 0 : one*held, S = aiServe({prompt:P, output:O, extra}), copy = M8.params*2;
  const o = {S, one, held, extra, copy, sheets:one*c.cust, bad:0}; if(!S.batch) return Object.assign(o, {none:true, n:4, use:Infinity, busy:Infinity, month:kaiMonth(S, 4), each:Infinity, wait:NaN, words:0, gen:0, B:0, quiet:NaN, stuck:true, come:c.rps, out:0, hit:0});
  const pop = kPopular(c.cust, .9); let hit = 0; for(let i = 0; i < held; i++) hit += pop.p(i);
  const n = c.way==='own' ? c.cust*Math.max(1, Math.ceil(c.rps/c.cust/S.rps/FULL)) : Math.ceil(c.rps/S.rps/FULL) + 1, load = one/STORE, L = kaiLoad({rps:c.rps, n, prompt:P, output:O, extra});
  /* one customer suddenly sends much more: the servers were made for the usual traffic */
  const total = c.loud ? c.rps + n*S.rps : c.rps, over = total/(n*S.rps), wait = L.first + (c.way==='own' || hit > .999 ? 0 : (1 - hit)*load), quiet = c.loud && !c.fair && c.way==='share' ? wait + 30*(over - 1) : wait;
  return Object.assign(o, {n, use:c.loud ? Math.min(over, c.fair ? .99 : 9) : L.use, busy:c.loud ? Math.min(over, c.fair ? .99 : 9) : L.use, month:kaiMonth(S, n), each:kaiMonth(S, n)/(c.rps*730*3600), per:kaiMonth(S, n)/c.cust, wait, load, hit, quiet, words:L.words, gen:L.gen, B:L.B, over}, c.loud && !c.fair && over >= 1 ? {stuck:true, come:total, out:n*S.rps} : {});
});
const thin = c=> Math.max(1, Math.round(c.rps/6));
/* three customers stand for all of them: Ann, Ben, and the rest */
const three = c=> c.cust > 1 ? ['a', 'b', 'x'] : ['a'];
function run(c, n, seed, keep = true){
  const M = solve(c), z = keep ? thin(c) : 1, W = three(c), own = c.way==='own';
  return kaiTalk({n, rate:(c.loud ? c.rps*1.6 : c.rps)/z, seed, keep, say:4, seats:{gpu:M.none ? .5 : c.loud && !c.fair ? Math.max(4, Math.round(M.n*20/z)) : 1e6}, path:(s, r)=>{ const u = s.R(); r.k = W.length < 2 ? 'a' : c.loud ? (u < .6 ? 'a' : u < .75 ? 'b' : 'x') : W[Math.floor(u*3)]; return own ? [r.k, 'g' + r.k] : [r.k, 'rt', 'gpu']; },
    cls:(s, r)=> r.k==='a' ? 'req' : r.k==='b' ? 'cdc' : 'ask', no:(s, r)=> M.none || c.loud && c.fair && r.k==='a' && s.R() < .6, read:M.none ? 1 : M.S.prefill, write:M.none ? 1 : M.gen});
}
function scene(c, tight){
  const W = three(c), at = W.length > 1 ? [-1.8, .4, 2.6] : [0], own = c.way==='own', name = {a:'Ann', b:'Ben', x:tight ? `${c.cust - 2} more` : `${kN(c.cust - 2)} others`}, N = W.map((k, i)=> kPart(k, 'client', name[k], ...kAt(0, at[i]), {tag:c.loud && k==='a' ? 'very loud' : '', state:c.loud && k==='a' ? 'warm' : 'ok', small:1})), E = []; if(c.off) return {nodes:N.slice(0, 1), edges:E};
  const M = solve(c);
  if(own){ W.forEach((k, i)=>{ N.push(kPart('g' + k, 'gpu', k==='x' ? `${kN(c.cust - 2)} GPUs` : tight ? 'A GPU' : name[k] + '’s own', ...kAt(6, at[i]), Object.assign({n:k==='x' ? 6 : 1, small:1}, kLoad(M.use)))); E.push([k, 'g' + k]); }); return {nodes:N, edges:E}; }
  N.push(kPart('rt', 'gateway', 'Router', ...kAt(3.3, .4), {tag:c.fair ? 'fair shares' : ''}), kPart('gpu', 'gpu', M.none ? 'GPUs' : M.n + ' GPUs', ...kAt(6.8, .4), Object.assign({n:Math.min(4, M.n)}, M.none ? {tag:'Does not fit', state:'over'} : kLoad(M.use)))); W.forEach(k=> E.push([k, 'rt'])); E.push(['rt', 'gpu']);
  N.push(kPart('st', 'blob', 'The sheets', ...kAt(6.9, 3.1), {low:1, small:1, tag:kaiGb(M.sheets)})); E.push(['st', 'gpu']);
  return {nodes:N, edges:E};
}
const like = (c, o)=> solve(Object.assign({}, c, o));
const PANELS = {
  own:(c, M)=> ['A copy for each', kRow('Customers', kN(c.cust)) + kRow('Each has', kaiGb(M.copy) + ' of model') + kRow('GPUs', kN(M.n), M.n > 10 ? 'bad' : '') + kRow('Busy', kPct(M.use), M.use < .1 ? 'bad' : 'good') + kRow('In a month', kaiUsd(M.month), M.month > 1e5 ? 'bad' : '') + kRow('For each customer', kaiUsd(M.per), 'bad')],
  sheet:(c, M)=> ['What has changed?', kBars([['The model', M.copy, kaiGb(M.copy), 'bad'], ['The sheet', M.one, kaiMb(M.one), 'good']]) + kRow('Of the model that is', (M.one/M.copy*100).toFixed(2) + '%', 'good') + kRow('It is laid', 'over the model') + kRow('And added', 'to each result') + kRow('The model itself', 'stays as it is', 'good')],
  share:(c, M)=>{ const a = like(c, {way:'own'}), b = like(c, {way:'share'}); return ['One for all', kaiMap([['w', M.S.weights/AI_GPUS.h100.mem, 'the model'], ['s', M.extra/AI_GPUS.h100.mem, 'all the sheets'], ['f', 1, '']]) + kBars([['A copy each', a.month, kaiUsd(a.month), 'bad', c.way==='own'], ['One for all', b.month, kaiUsd(b.month), 'good', c.way==='share']]) + kRow('GPUs', `${b.n} instead of ${a.n}`, 'good') + kRow('For each customer', kaiUsd(M.per), 'good')]; },
  mix:(c, M)=> ['One step, many customers', kRow('Seat 1, Ann', 'model + her sheet') + kRow('Seat 2, Ben', 'model + his sheet') + kRow('Seat 3, Cleo', 'model + her sheet') + kRow('The model is read', 'once for all', 'good') + kRow('The sheets add', (M.one/M.copy*100).toFixed(1) + '% more', 'good') + kRow('In one step', kN(M.B) + ' answers')],
  full:(c, M)=>{ const m = AI_GPUS.h100.mem; return ['The memory of a GPU', kaiMap([['w', M.S.weights/m, 'the model'], [M.none ? 'r' : 's', Math.min(M.extra/m, 1 - M.S.weights/m), 'sheets'], ['f', 1, '']]) + kRow('Customers', kN(c.cust)) + kRow('A sheet', kaiMb(M.one)) + kRow('All of them', kaiGb(M.sheets), M.sheets > 5e10 ? 'bad' : '') + kRow('Kept in the GPU', kN(M.held), 'good') + kRow('Room for chats', M.none ? 'none' : kN(M.S.memBatch), M.none ? 'bad' : 'good')]; },
  keep:(c, M)=> ['Only those in use', kRow('In the GPU', kN(M.held) + ' sheets', 'good') + kRow('In the store', kN(c.cust) + ' sheets') + kRow('It is there already', kPct(M.hit), 'good') + kRow('Else it is fetched in', kaiSec(M.load)) + kRow('First token', kaiSec(M.wait), 'good') + kRow('Room for chats', M.none ? 'none' : kN(M.S.memBatch), 'good')],
  fair:(c, M)=> ['One is very loud', kBars([['Usual', c.rps, kN(c.rps) + '/s'], ['Ann alone', M.n*M.S.rps, kN(M.n*M.S.rps) + '/s', 'bad']]) + kRow('Each has a share', c.fair ? 'yes' : 'no', c.fair ? 'good' : 'bad') + kRow('Ann', c.fair ? 'waits for her turn' : 'fills all seats', c.fair ? 'warm' : 'bad') + kRow('Ben waits', M.stuck ? kaiSec(M.quiet) + ' and more' : kaiSec(M.quiet), M.stuck ? 'bad' : 'good')],
  rank:(c, M)=> ['How thick a sheet?', kBars([8, 16, 64].map(r=> ['Rank ' + r, sheet(r), kaiMb(sheet(r)), r===64 ? 'bad' : '', c.rank===r])) + kRow('A tone, a form', 'rank 8 is enough') + kRow('A new skill', 'needs more') + kRow('Its own model pays', `above ${kN(M.S.rps ? M.S.rps*FULL : 0)}/s`, 'warm') + kRow('One customer has', kaiPer(c.rps/c.cust))],
  sum:(c, M)=>{ const a = like(c, {way:'own', loud:0}); return ['The whole design', kRow('Customers', kN(c.cust)) + kRow('GPUs', `${M.n} instead of ${kN(a.n)}`, 'good') + kRow('For each', kaiUsd(M.per) + ' a month', 'good') + kRow('It was', kaiUsd(a.per), 'bad') + kRow('First token', kaiSec(M.wait), 'good') + kRow('Sheets', 'in a store, by version', 'good')]; },
};
SD_LIVE['lora-adapters'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:1, thin, legend:[['cdc', 'Ben'], ['ask', 'others'], ['fail', 'later, please']], warm:()=> 9000,
  cards:(c, M)=> [{k:'cust', t:'Customers', v:c.cust, fmt:kN, tone:''}, {k:'n', t:'GPUs', v:M.n, fmt:kN, tone:M.n > 20 ? 'bad' : 'good'}, {k:'busy', t:'They are', v:M.use, fmt:v=> isFinite(v) ? kPct(Math.min(v, 9.99)) + ' busy' : 'too small', tone:M.use < .1 || M.use >= 1 ? 'bad' : 'good'}, {k:'quiet', t:'Ben’s first token', v:M.quiet, fmt:v=> isFinite(v) ? kaiSec(v) : 'never', tone:!isFinite(M.quiet) || M.quiet > 1 ? 'bad' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['cust', 'Customers', kN], ['rps', 'Questions, all together', kaiPer], ['way', 'Each customer has', v=> v==='own' ? 'a copy of the model' : 'a thin sheet'], ['rank', 'Rank of a sheet', kN], ['keep', 'In the GPU are', v=> v==='all' ? 'all sheets' : 'the sheets in use'], ['loud', 'Ann', v=> v ? 'is very loud' : 'is like the others'], ['fair', 'Each customer', v=> v ? 'has a share' : 'takes what they get']], [['GPUs', M=> M.n, kN, true], ['In a month', M=> M.month, kaiUsd, true], ['Ben’s first token', M=> M.quiet, v=> isFinite(v) ? kaiSec(v) : 'never', true]]),
  operate:{
    start:{rps:50, cust:100}, rps:[10, 200], rate:'Questions', panels:[['own', 'The price'], ['full', 'The memory'], ['fair', 'The share'], ['rank', 'The sheet']],
    segs:[{k:'cust', t:'Customers', o:[[10, '10'], [100, '100'], [1000, '1,000']]}, {k:'way', t:'Each customer has', o:[['own', 'A copy'], ['share', 'A thin sheet']]}, {k:'rank', t:'Rank of a sheet', when:S=> S.way==='share', o:[[8, '8'], [16, '16'], [64, '64']]}, {k:'keep', t:'In the GPU are', when:S=> S.way==='share', o:[['all', 'All sheets'], ['used', 'Those in use']]}, {k:'loud', t:'Ann', o:[[0, 'Like the others'], [1, 'Very loud']]}, {k:'fair', t:'Each customer', when:S=> S.way==='share', o:[[0, 'Takes what they get'], [1, 'Has a share']]}],
    why(c, M){
      if(M.none) return `${kN(M.held)} sheets of ${kaiMb(M.one)} are **${kaiGb(M.extra)}**. Together with the model that is more than the GPU has.`;
      if(c.way==='own') return `Each of the ${kN(c.cust)} customers has ${kaiGb(M.copy)} of model on a GPU of their own, and uses it for ${kaiPer(c.rps/c.cust)}. So **${kN(M.n)} GPUs** are ${kPct(M.use)} busy, for ${kaiUsd(M.month)} a month.`;
      if(M.stuck) return `Ann sends as much as all the servers can do, and nobody stops her. **Ben waits**, though he has done nothing.`;
      return `The model is there once on each GPU, with ${kN(M.held)} sheets of ${kaiMb(M.one)} over it. **${M.n} GPUs** do the work of ${kN(like(c, {way:'own', loud:0}).n)}, for ${kaiUsd(M.per)} a customer.${c.fair && c.loud ? ' Ann is loud, but she only gets her share.' : ''}`;
    },
    goals:[
      {text:'Serve **100 customers** for under **$25,000** a month.', test:(c, M)=> c.cust===100 && c.rps >= 49 && !M.stuck && M.month < 25000, win:'They all share what is the same, and keep what is theirs.'},
      {text:'Now **1,000 customers** with sheets of rank 64.', test:(c, M)=> c.cust===1000 && c.rank===64 && c.rps >= 49 && !M.stuck, win:'Most of them are not asking right now.'},
      {text:'Ann gets **very loud**. Do not let Ben wait.', test:(c, M)=> c.loud && c.cust >= 100 && c.way==='share' && !M.stuck && M.quiet < .5, win:'Sharing works when nobody can take it all.'},
    ],
  },
};
}
