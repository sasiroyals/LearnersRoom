/* 14-model-routing.js: the live chapter "Model routing". A small model for easy questions and a large one for hard ones. Somebody has to tell
   them apart, before the answer or after it, and is sometimes wrong. */
import { SD_LIVE } from './13s-story.js';
import { kaiEach, kaiLoad, kaiMonth, kaiPer, kaiSec, kaiTalk, kaiUsd } from './13u-live-ai.js';
import { kAt, kBars, kDiff, kDots, kKeep, kLoad, kN, kPart, kPct, kRow } from './13u-live-kit.js';
import { aiServe } from './70-aisd-0-model.js';
{
const P = 1000, O = 250, FULL = .8, LOOK = .006, CATCH = .9, FALSE = .05;   /* tokens in and out; how full servers may get; s to tell easy from hard; how many wrong answers the check finds, and good ones it takes for wrong */
/* how sure it must be to take the small one: hard ones that go to the small model, easy ones that go to the large */
const LEAN = {bold:[.2, .01], even:[.05, .05], safe:[.01, .2]};
const base = {rps:40, way:'big', hard:.2, lean:'even'};
const SMALL = aiServe({prompt:P, output:O}), BIG = aiServe({model:'70b', tp:4, prompt:P, output:O});
const solve = kKeep(c=>{
  const h = c.hard, [miss, over] = LEAN[c.lean]; let s, b, wrong, twice = 0;
  if(c.way==='big'){ s = 0; b = 1; wrong = 0; } else if(c.way==='small'){ s = 1; b = 0; wrong = h; }
  else if(c.way==='route'){ b = h*(1 - miss) + (1 - h)*over; s = 1 - b; wrong = h*miss; }
  else { twice = h*CATCH + (1 - h)*FALSE; s = 1; b = twice; wrong = h*(1 - CATCH); }
  const fleet = (share, S, tp)=>{ if(!share) return {n:0, gpus:0, use:0, gen:0, first:0, words:0}; const r = c.rps*share, n = Math.max(1, Math.ceil(r/S.rps/FULL)), L = kaiLoad({rps:r, n, model:tp > 1 ? '70b' : '8b', tp, prompt:P, output:O}); return {n, gpus:n*tp, use:L.use, gen:L.gen, first:L.first, words:L.words}; };
  const A = fleet(s, SMALL, 1), B = fleet(b, BIG, 4), look = c.way==='route' ? LOOK : 0, month = kaiMonth(SMALL, A.n) + kaiMonth(BIG, B.n);
  return {A, B, s, b, wrong, twice, gpus:A.gpus + B.gpus, month, each:s*kaiEach(SMALL) + b*kaiEach(BIG), hardWait:c.way==='big' || c.way==='route' ? look + B.first : c.way==='both' ? A.gen + B.first : A.first, easyWait:look + (s ? A.first : B.first), over:c.way==='route' ? (1 - h)*over : 0, miss:c.way==='route' ? h*miss : 0, use:Math.max(A.use, B.use), busy:Math.max(A.use, B.use), bad:0};
});
const thin = c=> Math.max(1, Math.round(c.rps/6));
function run(c, n, seed, keep = true){
  const M = solve(c), z = keep ? thin(c) : 1, [miss, over] = LEAN[c.lean];
  return kaiTalk({n, rate:c.rps/z, seed, keep, say:4, path:(s, r)=>{ r.hard = s.R() < c.hard; const u = s.R(); r.big = c.way==='big' || c.way==='route' && (r.hard ? u >= miss : u < over) || c.way==='both' && (r.hard ? u < CATCH : u < FALSE); return c.way==='both' && r.big ? ['u', 'rt', 's', 'b'] : ['u', 'rt', r.big ? 'b' : 's']; },
    cls:(s, r)=> r.hard ? 'up' : 'req', read:(s, r)=> r.big ? .07 + (c.way==='both' ? M.A.gen : 0) : .03, write:(s, r)=> r.big ? M.B.gen : M.A.gen});
}
function scene(c, tight){
  const N = [kPart('u', 'client', 'People', ...kAt(0, 0), {tag:''})], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), one = c.way==='big' || c.way==='small';
  N.push(kPart('rt', 'gateway', c.way==='route' ? (tight ? 'Sorts' : 'Sorts them') : 'Router', ...kAt(3.4, 0), {tag:c.way==='route' ? 'easy or hard?' : ''})); E.push(['u', 'rt']);
  if(M.A.n){ N.push(kPart('s', 'gpu', tight ? 'Small' : 'Small model', ...kAt(6.6, one ? 0 : -1.4), Object.assign({n:Math.min(4, M.A.n)}, kLoad(M.A.use)))); E.push(['rt', 's']); }
  if(M.B.n){ N.push(kPart('b', 'gpu', tight ? 'Large' : 'Large model', ...kAt(6.9, one ? 0 : 1.6), Object.assign({n:Math.min(6, M.B.gpus)}, kLoad(M.B.use)))); E.push(c.way==='both' ? ['s', 'b'] : ['rt', 'b']); }
  return {nodes:N, edges:E};
}
const like = (c, o)=> solve(Object.assign({}, c, o)), pct = v=> v < .0005 ? 'none' : (v*100).toFixed(v < .1 ? 1 : 0) + '%';
const WAYS = [['big', 'All to large'], ['small', 'All to small'], ['route', 'Sort first'], ['both', 'Small first']];
const PANELS = {
  big:(c, M)=> ['Everything to the large one', kRow('It has', '70 billion numbers') + kRow('One copy', '4 GPUs') + kRow('Does', BIG.rps.toFixed(0) + ' a second') + kRow('We need', M.gpus + ' GPUs', 'bad') + kRow('In a month', kaiUsd(M.month), 'bad') + kRow('Wrong answers', pct(M.wrong), 'good')],
  who:(c, M)=> ['What do they ask?', kBars([['Easy', 1 - c.hard, kPct(1 - c.hard), 'good'], ['Hard', c.hard, kPct(c.hard), 'bad']]) + kRow('“When do you open?”', 'easy') + kRow('“Say it more kindly”', 'easy') + kRow('“Find the mistake”', 'hard') + kRow('Large, for each', kaiUsd(kaiEach(BIG))) + kRow('Small, for each', kaiUsd(kaiEach(SMALL)), 'good')],
  ways:(c, M)=> ['Four ways', kBars(WAYS.map(([w, t])=>{ const X = like(c, {way:w}); return [t, X.month, kaiUsd(X.month), w==='big' ? 'bad' : '', c.way===w]; })) + kRow('Wrong answers', pct(M.wrong), M.wrong > .1 ? 'bad' : 'good') + kRow('GPUs', M.gpus)],
  sort:(c, M)=> ['Easy or hard?', kRow('It needs', kaiSec(LOOK), 'good') + kRow('Easy, to small', kPct((1 - c.hard) - M.over), 'good') + kRow('Hard, to large', kPct(c.hard - M.miss), 'good') + kRow('Easy, to large', pct(M.over) + ', dear', 'warm') + kRow('Hard, to small', pct(M.miss) + ', wrong', 'bad') + kRow('In a month', kaiUsd(M.month), 'good')],
  check:(c, M)=> ['Look at the answer', kRow('The small one tries', 'all of them') + kRow('A check says', '“not good enough”') + kRow('Goes on to large', pct(M.twice), 'warm') + kRow('Of the wrong ones it finds', kPct(CATCH), 'good') + kRow('Wrong answers', pct(M.wrong), M.wrong > .015 ? 'warm' : 'good') + kRow('In a month', kaiUsd(M.month), 'good')],
  wait:(c, M)=> ['The hard ones wait', kBars([['Sort first', like(c, {way:'route'}).hardWait, kaiSec(like(c, {way:'route'}).hardWait), 'good', c.way==='route'], ['Small first', like(c, {way:'both'}).hardWait, kaiSec(like(c, {way:'both'}).hardWait), 'bad', c.way==='both']]) + kRow('Until', 'a good first token') + kRow('Paid for', c.way==='both' ? 'both models' : 'one of them', c.way==='both' ? 'warm' : 'good') + kRow('Wrong answers', pct(M.wrong))],
  lean:(c, M)=> ['When in doubt', kBars([['bold', 'Take small'], ['even', 'Even'], ['safe', 'Take large']].map(([l, t])=>{ const X = like(c, {lean:l, way:'route'}); return [t, X.month, kaiUsd(X.month), '', c.lean===l]; })) + kRow('Wrong', ['bold', 'even', 'safe'].map(l=> pct(like(c, {lean:l, way:'route'}).wrong)).join(' · ')) + kRow('A letter to a friend', 'take small') + kRow('A contract', 'take large')],
  drift:(c, M)=> ['The people change', kRow('Hard ones were', '20%') + kRow('Hard ones are', kPct(c.hard), c.hard > .2 ? 'bad' : '') + kRow('GPUs', M.gpus) + kRow('Wrong answers', pct(M.wrong), M.wrong > .015 ? 'warm' : 'good') + kRow('1 in 100', 'is sent to both', 'good') + kRow('And compared', 'every day', 'good')],
  sum:(c, M)=>{ const a = like(c, {way:'big'}); return ['The whole design', kRow('In a month', kaiUsd(M.month), 'good') + kRow('All to large', kaiUsd(a.month), 'bad') + kRow('GPUs', `${M.gpus} instead of ${a.gpus}`, 'good') + kRow('Wrong answers', pct(M.wrong), 'good') + kRow('First token, easy', kaiSec(M.easyWait), 'good') + kRow('First token, hard', kaiSec(M.hardWait), 'good')]; },
};
SD_LIVE['model-routing'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:1, thin, legend:[['up', 'a hard one']], warm:()=> 9000,
  cards:(c, M)=> [{k:'rps', t:'Questions', v:c.rps, fmt:kaiPer, tone:''}, {k:'month', t:'In a month', v:M.month, fmt:kaiUsd, tone:''}, {k:'wrong', t:'Wrong answers', v:M.wrong, fmt:pct, tone:M.wrong > .05 ? 'bad' : M.wrong > .015 ? 'warm' : 'good'}, {k:'wait', t:'Hard ones begin after', v:M.hardWait, fmt:kaiSec, tone:M.hardWait > 1 ? 'warm' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Questions', kaiPer], ['way', 'They go', v=> ({big:'to the large model', small:'to the small model', route:'where they fit', both:'to the small one first'})[v]], ['hard', 'Hard questions', kPct], [c=> c.way==='route' ? c.lean : null, 'In doubt', v=> ({bold:'take the small one', even:'it is even', safe:'take the large one'})[v]]], [['In a month', M=> M.month, kaiUsd, true], ['Wrong answers', M=> M.wrong, pct, true], ['Hard ones begin after', M=> M.hardWait, kaiSec, true]]),
  operate:{
    start:{rps:40}, rps:[10, 200], rate:'Questions', panels:[['ways', 'The price'], ['sort', 'Sorting'], ['lean', 'In doubt'], ['wait', 'The wait']],
    segs:[{k:'way', t:'They go', o:[['big', 'To large'], ['small', 'To small'], ['route', 'Sort first'], ['both', 'Small first']]}, {k:'lean', t:'In doubt', when:S=> S.way==='route', o:[['bold', 'Small'], ['even', 'Even'], ['safe', 'Large']]}, {k:'hard', t:'Hard questions', o:[[.1, '10%'], [.2, '20%'], [.4, '40%']]}],
    why(c, M){
      const e = `That takes **${M.gpus} GPUs**, ${kaiUsd(M.month)} a month.`;
      if(c.way==='big') return `Every question goes to the large model, also “when do you open?”. ${e}`;
      if(c.way==='small') return `The small model answers all of them, and the hard ones badly: **${pct(M.wrong)}** are wrong. ${e}`;
      if(c.way==='route') return `${pct(M.miss)} are hard and went to the small one, so they are wrong. ${pct(M.over)} are easy and went to the large one, so they cost too much. ${e}`;
      return `The small one tries everything, and ${pct(M.twice)} go on to the large one. They wait **${kaiSec(M.hardWait)}** for the first token, and are paid for twice. ${e}`;
    },
    goals:[
      {text:'Halve the bill, with at most **2%** wrong.', test:(c, M)=> M.month <= like(c, {way:'big'}).month*.505 && M.wrong <= .0201 && c.rps >= 40, win:'Most questions never needed the large model.'},
      {text:'At most **0.3%** wrong, and still cheaper than sending all to the large one.', test:(c, M)=> M.wrong <= .003 && c.way!=='big' && M.month < like(c, {way:'big'}).month && c.rps >= 40, win:'When in doubt, take the large one. You pay for being sure.'},
      {text:'Now **40%** are hard. At most 2.1% wrong, and the hard ones begin **within a second**.', test:(c, M)=> c.hard===.4 && M.wrong <= .021 && M.hardWait < 1 && c.way!=='big', win:'Who asks can change. Keep looking.'},
    ],
  },
};
}
