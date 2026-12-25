/* 14-admission-control.js: the live chapter "Admission control". More questions than the GPUs can answer, from three kinds of people. Who gets in,
   who hears "later", and what can wait until the night. */
import { SD_LIVE } from './13s-story.js';
import { kaiLoad, kaiPer, kaiSec, kaiTalk, kaiUsd } from './13u-live-ai.js';
import { kAt, kBars, kDiff, kDots, kKeep, kLoad, kN, kPart, kPct, kRow } from './13u-live-kit.js';
{
const P = 1000, O = 250, MOST = 1000, WHO = {pay:.25, free:.55, job:.2}, LINE = .9, NIGHT = .2, QUIET = 8;   /* tokens in, out, and the most an answer may have; who sends how much; how full the servers may get at the door; traffic at night against the day; hours of it */
/* rps questions a second; door: when full, some hear "later"; first: those who pay go first; budget: tokens a second that all free users share (0: no limit); back: what an answer did not use is given back; later: jobs wait for the night; n: servers */
const base = {rps:120, door:0, first:0, budget:0, back:0, later:0, n:8};
const solve = kKeep(c=>{
  const S = kaiLoad({rps:1e-6, n:c.n, prompt:P, output:O}).S, top = S.rps*c.n, room = top*LINE, ask = {}, got = {}; for(const k in WHO) ask[k] = c.rps*WHO[k];
  const may = c.budget ? c.budget/(P + (c.back ? O : MOST)) : Infinity, want = {pay:ask.pay, free:Math.min(ask.free, may), job:c.later ? 0 : ask.job}; const sum = want.pay + want.free + want.job;
  if(!c.door) Object.assign(got, want);
  else if(c.first){ let left = room; for(const k of ['pay', 'free', 'job']){ got[k] = Math.min(want[k], left); left -= got[k]; } }
  else for(const k in WHO) got[k] = want[k]*Math.min(1, room/sum);
  const run = got.pay + got.free + got.job, L = kaiLoad({rps:run, n:c.n, prompt:P, output:O}), no = k=> 1 - got[k]/ask[k], tonight = c.later ? ask.job : 0;
  const o = {S, top, ask, got, may, run, use:L.use, busy:L.use, B:L.B, words:L.words, first:L.first, gen:L.gen, pay:no('pay'), free:no('free'), job:c.later ? 0 : no('job'), tonight, spare:top*LINE - (ask.pay + ask.free)*NIGHT, month:S.usdHour*730*c.n, bad:(c.rps - run - tonight)/c.rps};
  o.hours = tonight ? tonight*(24 - QUIET)/o.spare : 0; o.wait = L.stuck ? 60*(run - top)/top : L.first; return L.stuck ? Object.assign(o, {stuck:true, come:run, out:top}) : o;
});
const thin = c=> Math.max(1, Math.round(c.rps/8));
const kind = s=>{ const u = s.R(); return u < WHO.pay ? 'pay' : u < WHO.pay + WHO.free ? 'free' : 'job'; };
function run(c, n, seed, keep = true){
  const M = solve(c), z = keep ? thin(c) : 1;
  return kaiTalk({n, rate:c.rps/z, seed, keep, seats:M.stuck ? {gpu:Math.max(8, Math.round(M.S.batch*c.n/z))} : 0, path:(s, r)=>{ r.k = kind(s); return r.k==='job' && c.later ? ['job', 'door', 'night'] : [r.k, 'door', 'gpu']; }, cls:(s, r)=> r.k==='pay' ? 'req' : r.k==='free' ? 'cdc' : 'ask',
    no:(s, r)=> !(r.k==='job' && c.later) && s.R() < 1 - M.got[r.k]/M.ask[r.k], read:(s, r)=> r.k==='job' && c.later ? .02 : M.S.prefill, write:(s, r)=> r.k==='job' && c.later ? .02 : M.gen - M.S.prefill, say:(s, r)=> r.k==='job' && c.later ? 1 : 3});
}
function scene(c, tight){
  const N = [kPart('pay', 'client', 'Paying', ...kAt(0, -1.7), {tag:'', small:1})], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), no = v=> v > .001 ? {tag:kPct(v) + ' hear no', state:v > .3 ? 'over' : 'warm'} : {tag:''};
  Object.assign(N[0], no(M.pay)); N.push(kPart('free', 'client', 'Free', ...kAt(0, .5), Object.assign({small:1}, no(M.free))), kPart('job', 'worker', tight ? 'Jobs' : 'Big jobs', ...kAt(0, 2.7), Object.assign({small:1}, no(M.job))));
  N.push(kPart('door', 'ratelimit', 'The door', ...kAt(4, .5), {tag:''}), kPart('gpu', 'gpu', c.n + ' GPUs', ...kAt(7.6, .5), Object.assign({n:Math.min(6, c.n)}, kLoad(M.use)))); E.push(['pay', 'door'], ['free', 'door'], ['job', 'door'], ['door', 'gpu']);
  if(c.later){ N.push(kPart('night', 'queue', tight ? 'Tonight' : 'For tonight', ...kAt(4.3, 3), {low:1, small:1, tag:''})); E.push(['door', 'night']); }
  return {nodes:N, edges:E};
}
const NAME = {pay:'Paying', free:'Free', job:'Big jobs'}, like = (c, o)=> solve(Object.assign({}, c, o)), says = v=> v > .001 ? kPct(v) : 'nobody';
const three = (c, M)=> kBars(['pay', 'free', 'job'].filter(k=> k!=='job' || !c.later).map(k=> [NAME[k], M.got[k], `${Math.round(M.got[k])} of ${Math.round(M.ask[k])}/s`, M.got[k] >= M.ask[k] - .5 ? 'good' : k==='pay' ? 'bad' : '']));
const PANELS = {
  day:(c, M)=> ['Who asks', kBars(['pay', 'free', 'job'].map(k=> [NAME[k], M.ask[k], Math.round(M.ask[k]) + '/s'])) + kRow('Together', c.rps + '/s') + kRow('The GPUs can do', Math.round(M.top) + '/s', M.stuck ? 'bad' : 'good') + kRow('First token', kaiSec(M.first), 'good')],
  line:(c, M)=> ['One line for all', kRow('There come', Math.round(M.run) + '/s') + kRow('They can do', Math.round(M.top) + '/s', M.stuck ? 'bad' : 'good') + kRow('The line grows by', M.stuck ? Math.round(M.run - M.top) + ' a second' : 'nothing', M.stuck ? 'bad' : 'good') + kRow('In a minute', M.stuck ? 'all wait ' + Math.round(M.wait) + ' s' : 'as before', M.stuck ? 'bad' : 'good') + kRow('Give up after', 'about 10 s') + kRow('GPUs work for', M.stuck ? 'who has left' : 'you', M.stuck ? 'bad' : 'good')],
  door:(c, M)=> ['At the door', three(c, M) + kRow('Those inside wait', kaiSec(M.first), 'good') + kRow('The others hear', '“in 20 seconds”') + kRow('Paying, turned away', says(M.pay), M.pay > .001 ? 'bad' : 'good') + kRow('GPUs', kPct(M.use) + ' busy')],
  budget:(c, M)=> ['Tokens, not questions', three(c, M) + kRow('Free users get', c.budget ? kN(c.budget) + ' tokens/s' : 'all that is left', c.budget ? 'good' : 'warm') + kRow('An answer is counted as', c.budget ? kN(P + (c.back ? O : MOST)) : '–') + kRow('It really was', kN(P + O)) + kRow('So of them get in', Math.round(M.got.free) + ' a second')],
  back:(c, M)=> ['How long will it be?', kRow('The question', kN(P) + ' tokens') + kRow('The answer, at most', kN(MOST)) + kRow('Taken from the budget', kN(P + MOST), 'warm') + kRow('The answer was', O) + kRow('Given back', c.back ? kN(MOST - O) : 'nothing', c.back ? 'good' : 'bad') + kBars([['Not back', like(c, {back:0}).got.free, Math.round(like(c, {back:0}).got.free) + '/s', 'bad', !c.back], ['Back', like(c, {back:1}).got.free, Math.round(like(c, {back:1}).got.free) + '/s', 'good', !!c.back]])],
  night:(c, M)=> ['It can wait', kRow('Big jobs', Math.round(M.ask.job) + '/s') + kRow('Who waits for them?', 'nobody', 'good') + kRow('Kept until', 'midnight') + kRow('Free at night', Math.round(M.spare) + '/s', 'good') + kRow('Done in', (Math.round(M.ask.job)*(24 - QUIET)/M.spare).toFixed(1) + ' hours', 'good') + kRow('Turned away', c.later ? 'none of them' : says(M.job), c.later ? 'good' : 'bad')],
  more:(c, M)=> ['Or more GPUs?', kBars([8, 12, 16].map(n=>{ const X = like(c, {n}); return [n + ' GPUs', X.month, kaiUsd(X.month), n===16 ? 'bad' : '', c.n===n]; })) + kRow('Free, turned away', [8, 12, 16].map(n=> kPct(like(c, {n, budget:0}).free)).join(' · ')) + kRow('This rush lasts', 'two hours') + kRow('A new GPU', 'needs minutes', 'warm')],
  sum:(c, M)=> ['The whole design', three(c, M) + kRow('Paying wait', kaiSec(M.first), 'good') + kRow('Free, turned away', says(M.free), 'warm') + kRow('Big jobs', 'done by morning', 'good') + kRow('GPUs', kPct(M.use) + ' busy')],
};
SD_LIVE['admission-control'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:1, thin, legend:[['cdc', 'free'], ['ask', 'a job'], ['fail', 'later, please']], warm:()=> 9000,
  cards:(c, M)=> [{k:'rps', t:'Questions', v:c.rps, fmt:kaiPer, tone:''}, {k:'wait', t:M.stuck ? 'Wait after a minute' : 'First token after', v:M.wait, fmt:kaiSec, tone:M.stuck ? 'bad' : 'good'}, {k:'pay', t:'Paying, turned away', v:M.pay, fmt:says, tone:M.pay > .001 ? 'bad' : 'good'}, {k:'busy', t:'GPUs', v:M.use, fmt:v=> kPct(v) + ' busy', tone:M.use >= 1 ? 'bad' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Questions', kaiPer], ['door', 'When it is full', v=> v ? 'some hear “later”' : 'all wait'], ['first', 'Who goes first', v=> v ? 'those who pay' : 'whoever comes'], ['budget', 'Free users', v=> v ? 'share ' + kN(v) + ' tokens/s' : 'have no limit'], ['back', 'Tokens not used', v=> v ? 'are given back' : 'are lost'], ['later', 'Big jobs', v=> v ? 'wait for the night' : 'run at once'], ['n', 'GPUs', kN]], [['Wait', M=> M.wait, kaiSec, true], ['Paying, turned away', M=> M.pay, says, true], ['Free, turned away', M=> M.free, says, true], ['GPUs', M=> M.use, v=> kPct(v) + ' busy', true]]),
  operate:{
    start:{rps:300}, rps:[50, 500], rate:'Questions', panels:[['line', 'The line'], ['door', 'The door'], ['back', 'The budget'], ['night', 'The night']],
    counts:[{k:'n', t:'GPUs', most:16}],
    segs:[{k:'door', t:'When it is full', o:[[0, 'All wait'], [1, 'Some hear “later”']]}, {k:'first', t:'Who goes first', when:S=> !!S.door, o:[[0, 'Whoever comes'], [1, 'Who pays']]}, {k:'budget', t:'Free users', o:[[0, 'No limit'], [75000, '75,000 tokens/s'], [125000, '125,000']]}, {k:'back', t:'Tokens not used', when:S=> !!S.budget, o:[[0, 'Are lost'], [1, 'Given back']]}, {k:'later', t:'Big jobs', o:[[0, 'Run at once'], [1, 'Tonight']]}],
    why(c, M){
      if(M.stuck) return `**${Math.round(M.run)}** a second want to be answered, and ${c.n} GPUs can do ${Math.round(M.top)}. Everyone stands in the same line, and after a minute **everyone waits ${Math.round(M.wait)} s**.`;
      const no = [['pay', 'paying'], ['free', 'free'], ['job', 'job']].filter(([k])=> M[k] > .001).map(([k, t])=> `${kPct(M[k])} of the ${t} ones`).join(', ');
      return `${Math.round(M.run)} a second get in, and see the first token after **${kaiSec(M.first)}**. ${no ? `Turned away: **${no}**.` : 'Nobody is turned away.'}${M.tonight ? ` ${Math.round(M.tonight)} a second are kept for the night, and done in ${M.hours.toFixed(1)} hours.` : ''}`;
    },
    goals:[
      {text:'300 a second come. Let nobody who gets in **wait**.', test:(c, M)=> c.rps >= 290 && !M.stuck, win:'A quick no is better than a slow nothing.'},
      {text:'Turn **no paying** customer away.', test:(c, M)=> c.rps >= 290 && !M.stuck && M.pay < .001, win:'If not all fit in, somebody has to choose. You did.'},
      {text:'Turn away **no jobs**, and at most **four in ten** free users, with 8 GPUs.', test:(c, M)=> c.rps >= 290 && c.n===8 && !M.stuck && M.pay < .001 && M.job < .001 && M.free < .4, win:'What nobody waits for makes room for those who do.'},
    ],
  },
};
}
