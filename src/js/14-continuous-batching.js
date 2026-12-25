/* 14-continuous-batching.js: the live chapter "Batching". A GPU server has seats, and each step writes one token for everyone who sits there.
   One at a time, all together, or whoever is next takes the seat that has just become free. */
import { SD_LIVE } from './13s-story.js';
import { kaiEach, kaiLanes, kaiLoad, kaiPer, kaiSec, kaiUsd } from './13u-live-ai.js';
import { kAt, kBars, kDiff, kDots, kKeep, kLoad, kN, kPart, kPct, kPlay, kRand, kRow } from './13u-live-kit.js';
import { aiServe } from './70-aisd-0-model.js';
{
const P = 1000, O = 250, LONG = [50, 100, 250, 600], DOTS = 8;   /* tokens in; tokens out on average; how long answers are, a quarter each; seats that are drawn */
/* rps questions a second; way: one after the other, a group that begins and ends together, or a free seat is filled at once; seats; n: servers */
const base = {rps:.5, way:'one', seats:32, n:1};
/* the longest answer in a group of B, on average */
const longest = B=>{ let was = 0, sum = 0; LONG.forEach((l, i)=>{ const p = Math.pow((i + 1)/LONG.length, B); sum += l*(p - was); was = p; }); return sum; };
const solve = kKeep(c=>{
  const B = c.way==='one' ? 1 : c.seats, S = aiServe({prompt:P, output:O, batch:B, batching:c.way!=='one'}); let can, step, words, seats, gen, wait = 0;
  if(c.way==='static'){ const E = longest(B); step = S.decode; gen = B*S.prefill + E*step; can = B/gen; seats = O/E; words = 1/step; }
  else { const L = kaiLoad({rps:c.rps, n:c.n, prompt:P, output:O, batch:B, batching:c.way!=='one'}); can = S.rps; step = L.step; words = L.words; gen = L.gen; seats = Math.min(1, L.B/B); }
  const top = can*c.n, use = c.rps/top, o = {S, B, step, words, can, top, use, busy:use, seats, gen, wait, long:longest(B), bad:0, each:kaiEach(Object.assign({}, S, {rps:can}))};
  return use >= 1 ? Object.assign(o, {stuck:true, come:c.rps, out:top}) : o;
});
const zoom = c=> c.way==='one' ? 1 : Math.max(1, c.seats*c.n/DOTS), thin = c=> Math.max(1, Math.round(zoom(c)));
function run(c, n, seed, keep = true){
  const M = solve(c), z = keep ? zoom(c) : 1, C = c.way==='one' ? c.n : keep ? DOTS : c.seats*c.n, group = c.way==='static'; let G, W, open = 0;
  return kPlay({n, rate:c.rps/z, seed, keep, look:500, setup(s){ G = s.st('wait', group ? 0 : C); W = s.st('gpu', 1e9); },
    *make(r, s){
      const start = ()=>{ if(open || !G.q.length) return; open = Math.min(C, G.q.length); G.busy = 0; G.c = open; s.wake(G); }, len = LONG[Math.floor(s.R()*LONG.length)], back = function*(){ yield ['back', 'wait', 'gpu', 20, 'res']; yield ['back', 'u', 'wait', 20, 'res']; };
      yield ['go', 'u', 'wait', 20, 'req']; if(group) s.at(s.t + 300, start);
      yield ['take', G, 'u']; yield ['go', 'wait', 'gpu', 1, 'up'];
      const T = ((group ? c.seats*M.S.prefill : M.S.prefill) + len*M.step)*1000, say = Math.max(2, Math.round(len/60)); if(keep) for(let i = 1; i < say; i++) s.at(s.t + T*i/say, ()=> s.side(back));
      yield ['in', W, T, 'wait', 'up']; if(group){ if(--open===0){ G.c = 0; start(); } } else s.free(G); yield* back();
    }});
}
function scene(c, tight){
  const N = [kPart('u', 'client', 'People', ...kAt(0, 0), {tag:''})], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), L = kLoad(M.use);
  N.push(kPart('wait', 'queue', tight ? 'Line' : 'Waiting line', ...kAt(3.7, 0), {tag:''}), kPart('gpu', 'gpu', c.n > 1 ? c.n + ' GPUs' : 'One GPU', ...kAt(7.4, 0), Object.assign({n:Math.min(4, c.n), pips:c.way==='one' ? undefined : DOTS}, L))); E.push(['u', 'wait'], ['wait', 'gpu']);
  return {nodes:N, edges:E};
}
/* six seats and one line of people, sorted into them by the rule of the way */
const lanes = kKeep(({way, seats})=>{
  const R = kRand(5), who = Array.from({length:90}, ()=> LONG[Math.floor(R()*4)]), rows = Array.from({length:6}, ()=> []), end = 1500;
  if(way==='one'){ let t = 0; for(const w of who){ if(t >= end) break; rows[0].push([t, t + w, 'k']); t += w; } return {rows, end}; }
  if(way==='static'){ let t = 0, i = 0; while(t < end){ const g = who.slice(i, i += 6), m = Math.max(...g); g.forEach((w, k)=>{ rows[k].push([t, t + w, 'k']); if(w < m) rows[k].push([t + w, t + m, 'r']); }); t += m; } }
  else { const at = Array(6).fill(0); for(const w of who){ const k = at.indexOf(Math.min(...at)); if(at[k] >= end) break; rows[k].push([at[k], at[k] + w, 'k']); at[k] += w; } }
  return {rows:rows.map(r=> r.filter(x=> x[0] < end)), end};
});
const seen = c=>{ const L = lanes({way:c.way}); return kaiLanes(L.rows, L.end, c.way==='static' || c.way==='one' ? [['k', 'an answer'], c.way==='static' ? ['r', 'nobody sits here'] : ['f', 'empty']] : [['k', 'an answer']]); };
const at = B=> aiServe({prompt:P, output:O, batch:B});
const PANELS = {
  one:(c, M)=> ['Six seats, seen over time', seen(c) + kRow('A step', kaiSec(M.step)) + kRow('It reads', 'all 16 GB') + kRow('And writes', 'one token', 'bad') + kRow('It can do', kaiPer(M.can), M.stuck ? 'bad' : '')],
  step:(c, M)=> ['One step of the GPU', kBars([1, 32, 64].map(b=>{ const s = at(b); return [b===1 ? 'For one' : 'For ' + b, s.step, kaiSec(s.step), b===1 ? '' : 'good']; })) + kRow('It reads', '16 GB, each time') + kRow('Writes', 'a token for each', 'good') + kRow('32 at once', 'a third slower', 'good')],
  group:(c, M)=> ['All together', seen(c) + kRow('The longest of ' + c.seats, Math.round(M.long) + ' tokens') + kRow('The average', O + ' tokens') + kRow('Seats at work', kPct(M.seats), M.seats < .6 ? 'bad' : 'good') + kRow('It can do', kaiPer(M.can), M.stuck ? 'bad' : 'good')],
  cont:(c, M)=>{ const s = like(c, {way:'static'}); return ['A free seat is filled', seen(c) + kBars([['All together', s.can, kaiPer(s.can), 'bad', c.way==='static'], ['Seat by seat', like(c, {way:'cont'}).can, kaiPer(like(c, {way:'cont'}).can), 'good', c.way==='cont']]) + kRow('An answer costs', kaiUsd(M.each), 'good')]; },
  seats:(c, M)=> ['How many seats?', kBars([16, 32, 64, 128, 256].map(b=>{ const s = at(b); return [b + ' seats', s.rps, s.rps.toFixed(1) + '/s', b > 64 ? 'bad' : '', b===c.seats]; })) + kRow('Full, each gets', Math.round(1/at(c.seats).step) + ' tokens/s', c.seats > 64 ? 'bad' : 'good') + kRow('A step then', kaiSec(at(c.seats).step))],
  limit:(c, M)=>{ const s = at(c.seats); return ['What holds it up?', kRow('Read the model', kaiSec(s.weights/(3.35e12*.8))) + kRow('Do the sums for ' + c.seats, kaiSec(s.batch*(1 + P/O)*2*s.M.params/(989e12*.5)), s.memBound ? '' : 'bad') + kRow('So it is held up by', s.memBound ? 'reading' : 'the sums', s.memBound ? 'good' : 'bad') + kRow('More seats', s.memBound ? 'help' : 'help nobody', s.memBound ? 'good' : 'bad') + kRow('Servers', c.n)]; },
  sum:(c, M)=>{ const o = aiServe({prompt:P, output:O, batching:false}); return ['The whole design', kBars([['One by one', o.rps, o.rps.toFixed(2) + '/s', 'bad'], ['Seat by seat', M.can, M.can.toFixed(1) + '/s', 'good']]) + kRow('Seats', c.seats) + kRow('Each gets', Math.round(M.words) + ' tokens a second', 'good') + kRow('An answer costs', kaiUsd(M.each), 'good') + kRow('Before', kaiUsd(kaiEach(o)), 'bad')]; },
};
const like = (c, o)=> solve(Object.assign({}, c, o));
SD_LIVE['continuous-batching'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:1, thin, legend:[['up', 'takes a seat']], warm:c=> Math.min(14000, solve(c).gen*1500),
  cards:(c, M)=> [{k:'rps', t:'Questions', v:c.rps, fmt:v=> v < 1 ? kaiPer(v) : Math.round(v) + '/s', tone:''}, {k:'can', t:'It can do', v:M.top, fmt:v=> v < 10 ? v.toFixed(1) + '/s' : Math.round(v) + '/s', tone:M.stuck ? 'bad' : 'good'}, {k:'words', t:'Each one gets', v:M.words, fmt:v=> Math.round(v) + ' tokens/s', tone:M.words < 40 ? 'warm' : ''}, {k:'each', t:'An answer costs', v:M.each, fmt:kaiUsd, tone:M.each > 3e-4 ? 'bad' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Questions', kaiPer], ['way', 'Answers are written', v=> ({one:'one by one', static:'in groups', cont:'seat by seat'})[v]], ['seats', 'Seats', kN], ['n', 'GPU servers', kN]], [['It can do', M=> M.top, v=> v.toFixed(1) + '/s', false], ['An answer costs', M=> M.each, kaiUsd, true], ['GPUs busy', M=> M.use, kPct, true]]),
  operate:{
    start:{rps:5, way:'one', seats:16}, rps:[1, 100], rate:'Questions', panels:[['group', 'The seats'], ['cont', 'Seat by seat'], ['seats', 'How many'], ['limit', 'The limit']],
    counts:[{k:'n', t:'GPU servers', most:6}],
    segs:[{k:'way', t:'Answers are written', o:[['one', 'One by one'], ['static', 'In groups'], ['cont', 'Seat by seat']]}, {k:'seats', t:'Seats', when:S=> S.way!=='one', o:[[16, '16'], [32, '32'], [64, '64'], [256, '256']]}],
    why(c, M){
      const e = `${c.n > 1 ? c.n + ' servers' : 'The server'} can do **${M.top.toFixed(1)} a second**, and ${kaiPer(c.rps)} come.`;
      if(c.way==='one') return `Each step reads all 16 GB of the model, to write **one token for one person**. ${e}`;
      if(c.way==='static') return `The group ends when its longest answer ends, after about ${Math.round(M.long)} tokens. The average has ${O}, so **${kPct(1 - M.seats)} of the seats** are paid for and empty. ${e}`;
      if(c.seats > 64) return `With ${c.seats} seats the server writes no more than with 64, because it is busy with the sums. When it is full, each one gets only **${Math.round(1/at(c.seats).step)} tokens** a second. ${e}`;
      return `As soon as one answer ends, the next person sits down. ${e}`;
    },
    goals:[
      {text:'Answer **15 a second** with one server.', test:(c, M)=> c.n===1 && c.rps >= 14.7 && !M.stuck, win:'Same GPU, same model. Only the seats are never empty.'},
      {text:'Answer **20 a second** with one server.', test:(c, M)=> c.n===1 && c.rps >= 19.6 && !M.stuck, win:'More seats, up to the point where the sums take longer than the reading.'},
      {text:'Answer **70 a second**, and let everyone have at least 40 tokens a second even when it is full.', test:(c, M)=> c.rps >= 68.6 && !M.stuck && 1/at(c.seats).step >= 40 && c.way==='cont', win:'Past the limit only another server helps.'},
    ],
  },
};
}
