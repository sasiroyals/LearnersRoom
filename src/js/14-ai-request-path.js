/* 14-ai-request-path.js: the live chapter "Anatomy of a model call". One question on its way to a model and back. How long the GPU needs is
   worked out by aiServe, for as many people as are asking at the moment. */
import { SD_LIVE } from './13s-story.js';
import { kaiEach, kaiLoad, kaiPer, kaiSec, kaiTalk, kaiUsd } from './13u-live-ai.js';
import { kAt, kBars, kDiff, kDots, kKeep, kLoad, kN, kPart, kPct, kRow } from './13u-live-kit.js';
{
const P = 1000, O = 250, NET = .04, LINE = .9, SHARE = .75, FAIR = 3;   /* tokens in and out; s on the way there and back; how full a server may get before the router says no; what one customer sends of all; tokens a minute, in millions, that a customer may use */
/* rps questions a second; stream: words come as they are written; n: GPU servers; router: picks the least busy one; budget: each customer has so many tokens a minute; greedy: one customer sends three quarters; no: when full, say so at once */
const base = {rps:.2, stream:0, n:1, budget:0, greedy:0, no:0};
const solve = kKeep(c=>{
  const one = c.greedy ? c.rps*SHARE : 0, may = c.budget ? FAIR*1e6/60/(P + O) : Infinity, cut = Math.max(0, one - may), top = kaiLoad({rps:1e-6, n:c.n, prompt:P, output:O}).S.rps*c.n, want = c.rps - cut, full = c.no ? Math.max(0, want - top*LINE) : 0, L = kaiLoad({rps:want - full, n:c.n, prompt:P, output:O});
  const o = {S:L.S, use:L.use, busy:L.use, B:L.B, step:L.step, words:L.words, cut:cut/c.rps, full:full/c.rps, bad:(cut + full)/c.rps, read:L.S.prefill, top, each:kaiEach(L.S), first:L.first + NET, all:L.gen + NET};
  o.see = c.stream ? o.first : o.all; return L.stuck ? Object.assign(o, {stuck:true, come:c.rps, out:top, see:NaN}) : o;
});
const thin = c=> Math.max(1, Math.round(c.rps/6));
function run(c, n, seed, keep = true){ const M = solve(c), z = keep ? thin(c) : 1, gw = c.budget || c.no;
  return kaiTalk({n, rate:c.rps/z, seed, keep, path:gw || c.n > 1 ? ['u', 'gw', 'gpu'] : ['u', 'gpu'], seats:M.stuck ? Math.max(4, Math.round(M.S.batch*c.n/z)) : 1e6, read:M.read, write:M.stuck ? M.S.gen : M.all - NET - M.read, stream:c.stream, even:c.rps < 1, no:s=> s.R() < M.bad}); }
function scene(c, tight){
  const N = [kPart('u', 'client', 'People', ...kAt(0, 0), {tag:''})], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), gw = c.budget || c.no || c.n > 1;
  if(gw){ N.push(kPart('gw', 'gateway', tight ? 'Gateway' : c.n > 1 ? 'Gateway, router' : 'Gateway', ...kAt(3.7, 0), M.bad > .001 ? {tag:kPct(M.bad) + ' hear no', state:'warm'} : {tag:''})); E.push(['u', 'gw'], ['gw', 'gpu']); } else E.push(['u', 'gpu']);
  N.push(kPart('gpu', 'gpu', c.n > 1 ? c.n + ' GPUs' : 'One GPU', ...kAt(gw ? 7.4 : 5.4, 0), Object.assign({n:Math.min(4, c.n)}, kLoad(M.use))));
  return {nodes:N, edges:E};
}
const PANELS = {
  way:(c, M)=> ['Your question', kRow('You', '“Why is the sky blue?”') + kRow('With all before it', kN(P) + ' tokens') + kRow('A token is', 'about ¾ of a word') + kRow('The answer', O + ' tokens') + kRow('That takes', kaiSec(M.all))],
  two:(c, M)=> ['Read once, then write', kBars([['On the way', NET, kaiSec(NET)], ['Read ' + kN(P), M.read, kaiSec(M.read)], ['Write ' + O, M.all - NET - M.read, kaiSec(M.all - NET - M.read), 'bad']]) + kRow('One token', kaiSec(M.step)) + kRow('For each token', '16 GB are read', 'warm') + kRow('It writes', Math.round(M.words) + ' tokens a second')],
  wait:(c, M)=> ['When do you see something?', kBars([['All at the end', M.all, kaiSec(M.all), 'bad', !c.stream], ['Word by word', M.first, kaiSec(M.first), 'good', !!c.stream]]) + kRow('Questions', kaiPer(c.rps)) + kRow('Written at once', kN(M.B) + ' answers') + kRow('Each gets', Math.round(M.words) + ' tokens a second') + kRow('You read', 'about 5 a second', 'good')],
  many:(c, M)=> ['How many can it take?', kRow('Questions', kaiPer(c.rps)) + kRow('One GPU server', kaiPer(M.S.rps)) + kRow('Servers', c.n) + kRow('Together', kaiPer(M.top), M.stuck ? 'bad' : 'good') + kRow('Busy', kPct(M.use), M.use >= 1 ? 'bad' : 'good') + kRow('A new server', 'takes minutes', 'warm')],
  greedy:(c, M)=> ['One customer', kBars([['One sends', c.rps*SHARE, kaiPer(c.rps*SHARE), 'bad'], ['All others', c.rps*(1 - SHARE), kaiPer(c.rps*(1 - SHARE))]]) + kRow('In tokens a minute', kN(c.rps*SHARE*(P + O)*60)) + kRow('May use', c.budget ? kN(FAIR*1e6) : 'as many as it likes', c.budget ? 'good' : 'bad') + kRow('Hears “later”', c.budget ? kPct(M.cut/SHARE) + ' of its own' : 'nobody', c.budget ? 'warm' : '') + kRow('The others', M.stuck ? 'wait with it' : 'notice nothing', M.stuck ? 'bad' : 'good')],
  price:(c, M)=>{ const a = p=> kaiEach(kaiLoad({rps:.01, prompt:p, output:O}).S); return ['What does it cost?', kBars([['A chat', a(1000), kaiUsd(a(1000))], ['8 pages', a(4000), kaiUsd(a(4000))], ['16 pages', a(8000), kaiUsd(a(8000)), 'bad']]) + kRow('A GPU server', '$6.88 an hour') + kRow('A usual request', 'under 0.0001 ¢') + kRow('Count', 'tokens, not questions', 'good')]; },
  full:(c, M)=> ['More than fits', kRow('Questions', kaiPer(c.rps)) + kRow('There is room for', kaiPer(M.top*LINE)) + kRow('“Try in 5 seconds”', c.no ? kPct(M.full) : 'nobody', c.no ? 'warm' : 'bad') + kRow('First word', M.stuck ? 'later and later' : 'after ' + kaiSec(M.first), M.stuck ? 'bad' : 'good') + kRow('Servers', kPct(M.use) + ' busy', M.use >= 1 ? 'bad' : 'good')],
  fill:(c, M)=>{ const T = M.S.rps*c.n, a = u=> kaiLoad({rps:T*u, n:c.n, prompt:P, output:O}); return ['How full?', kBars([.3, .6, .9].map(u=> [kPct(u) + ' busy', a(u).words, Math.round(a(u).words) + ' tokens/s', u > .8 ? 'bad' : u < .4 ? 'good' : ''])) + kRow('Cost at 30%', kaiUsd(M.each/.3) + ' each', 'bad') + kRow('Cost at 90%', kaiUsd(M.each/.9) + ' each', 'good')]; },
  sum:(c, M)=> ['The whole design', kRow('First word', 'after ' + kaiSec(M.first), 'good') + kRow('Then', Math.round(M.words) + ' tokens a second', 'good') + kRow('GPUs', kPct(M.use) + ' busy', 'good') + kRow('One customer', c.budget ? 'has a budget' : 'can take all', c.budget ? 'good' : 'bad') + kRow('An answer costs', kaiUsd(M.each/M.use)) + kRow('Hear “later”', M.bad > .001 ? kPct(M.bad) : 'nobody')],
};
SD_LIVE['ai-request-path'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:1, thin, legend:[['up', 'to the GPU'], ['fail', 'later, please']], warm:()=> 9000,
  cards:(c, M)=> [{k:'rps', t:'Questions', v:c.rps, fmt:kaiPer, tone:''}, {k:'see', t:'You see something after', v:M.see, fmt:v=> isFinite(v) ? kaiSec(v) : 'never', tone:!isFinite(M.see) ? 'bad' : M.see > 2 ? 'bad' : M.see > 1 ? 'warm' : 'good'}, {k:'words', t:'Each one gets', v:M.words, fmt:v=> Math.round(v) + ' tokens/s', tone:''}, {k:'busy', t:'GPUs', v:M.use, fmt:v=> kPct(v) + ' busy', tone:M.use >= 1 ? 'bad' : M.use > .92 ? 'warm' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Questions', kaiPer], ['stream', 'The answer comes', v=> v ? 'word by word' : 'all at once'], ['n', 'GPU servers', kN], ['greedy', 'One customer', v=> v ? 'sends most of it' : 'is like the others'], ['budget', 'Tokens a minute', v=> v ? 'have a limit' : 'have no limit'], ['no', 'When it is full', v=> v ? 'some hear “later”' : 'all wait']], [['You see something after', M=> M.stuck ? null : M.see, kaiSec, true], ['Each one gets', M=> M.words, v=> Math.round(v) + ' tokens/s', false], ['GPUs', M=> M.use, v=> kPct(v) + ' busy', true], ['Hear “later”', M=> M.bad, v=> v > .001 ? kPct(v) : 'nobody', true]]),
  operate:{
    start:{rps:15}, rps:[1, 120], rate:'Questions', panels:[['wait', 'The wait'], ['many', 'The servers'], ['greedy', 'One customer'], ['full', 'When full']],
    counts:[{k:'n', t:'GPU servers', most:6}],
    segs:[{k:'stream', t:'The answer comes', o:[[0, 'All at once'], [1, 'Word by word']]}, {k:'greedy', t:'One customer', o:[[0, 'Like the others'], [1, 'Sends most']]}, {k:'budget', t:'Tokens a minute', o:[[0, 'No limit'], [1, '3 million']]}, {k:'no', t:'When it is full', o:[[0, 'All wait'], [1, 'Some hear “later”']]}],
    why(c, M){
      if(M.stuck) return `${kaiPer(c.rps)} questions come, and ${c.n > 1 ? c.n + ' GPU servers' : 'one GPU server'} can answer **${kaiPer(M.top)}**. The line grows and grows${c.greedy && !c.budget ? ', and it is one customer who fills it' : ''}.`;
      if(!c.stream) return `The GPU writes ${kN(M.B)} answers at the same time, each at ${Math.round(M.words)} tokens a second. You see **nothing for ${kaiSec(M.see)}**, though the first word was ready long ago.`;
      if(M.bad > .001) return `**${kPct(M.bad)}** of the questions are turned away at the door. All the others see the first word after ${kaiSec(M.first)}.`;
      return `The first word is there after **${kaiSec(M.first)}**. Then ${Math.round(M.words)} tokens a second follow, faster than you read.`;
    },
    goals:[
      {text:'Let people see something in **under half a second**.', test:(c, M)=> !M.stuck && M.see < .5, win:'The answer does not get done sooner. But you can start to read.'},
      {text:'Answer **60 questions** a second, and turn nobody away.', test:(c, M)=> c.rps >= 58.8 && !M.stuck && M.bad < .001 && M.see < .5, win:'Three servers, and a router that picks the least busy one.'},
      {text:'Now **one customer sends most** of 110 a second. Keep the others happy.', test:(c, M)=> c.rps >= 107 && c.greedy && c.budget && !M.stuck && M.see < .5, win:'A budget in tokens keeps one from eating for all.'},
    ],
  },
};
}
