/* 14-rag-chat.js: the live design "Chat over company documents". What comes after the first right answer: a second question, a page that changes, and
   nine o'clock in the morning. Times and machines come from aiServe, aiRerank and aiEmbed. */
import { SD_LIVE } from './13s-story.js';
import { kaiLoad, kaiMonth, kaiPer, kaiSec, kaiStops, kaiUsd } from './13u-live-ai.js';
import { kAt, kBars, kDiff, kDots, kKeep, kLoad, kN, kPart, kPct, kRow } from './13u-live-kit.js';
import { aiServe } from './70-aisd-0-model.js';
import { aiEmbed, aiRerank } from './70-aisd-1-retrieval.js';
{
const RULES = 180, ASK = 30, PAGE = 400, BEST = 5, O = 300, TURN = 330, TURNS = 8, NEXT = .5;   /* tokens: rules, a question, a page, an answer, one question with its answer; how long a talk gets; half of all questions go on from the one before (assumed) */
const GOT = {one:.92, bare:.15, all:.6, re:.9};   /* how often the right page is found: for a full question, for "and in Paris?", for a whole talk at once, for a question written anew (assumed) */
const R = aiRerank({top:50, chunk:PAGE}), E = aiEmbed({}), W = aiServe({prompt:600, output:30, batch:16}), DOCS = 2000, CUTS = 9, NIGHT = 24*3600, SOON = 60, WORK = 10*5/(24*7);   /* documents that change in a day, and the pieces of one; s until a change is seen; the hours that people are at work */
/* rps questions a second; go: how a second question is searched: '' nobody asks one, 'bare', 'all' or 're'; fresh: 'night' or 'soon'; new: the travel rules have changed today; rs, n: close readers and GPU servers; sleep: they are switched off after work */
const base = {rps:.25, go:'', fresh:'night', new:0, rs:1, n:1, sleep:0};
const solve = kKeep(c=>{
  const prompt = RULES + ASK + BEST*PAGE + (c.go==='all' ? TURNS/2*TURN : 0), S0 = aiServe({prompt, output:O}), extra = c.go==='re' ? NEXT*S0.rps/W.rps : 0, L = kaiLoad({rps:c.rps*(1 + extra), n:c.n, prompt, output:O}), ur = c.rps/R.qps/c.rs, line = ur < 1 ? ur/(1 - ur)/2/R.qps/c.rs : Infinity;
  const rank = R.ms/1000 + line, look = (E.queryMs + 1)/1000, re = c.go==='re' ? W.prefill + 30*W.step : 0, got = c.go ? GOT[c.go] : GOT.one, use = Math.max(L.use, ur), month = (kaiMonth(L.S, c.n) + R.usdHour*730*c.rs)*(c.sleep ? WORK : 1);
  const o = {S:L.S, prompt, got, ur, ug:L.use, use, busy:use, rank, re, look, read:L.first, gen:L.gen, month, old:c.fresh==='night' ? NIGHT : SOON, stale:c.new && c.fresh==='night' ? 1 : 0, bad:0};
  return use >= 1 ? Object.assign(o, {stuck:true, come:c.rps, out:Math.min(L.S.rps*c.n, R.qps*c.rs), first:NaN}) : Object.assign(o, {first:look + rank + L.first + re});
});
const thin = c=> Math.max(1, Math.round(c.rps/4));
function run(c, n, seed, keep = true){
  const M = solve(c), z = keep ? thin(c) : 1, q = kaiStops({n, rate:c.rps/z, seed, keep, even:c.rps < 1, front:['u', 'app'], seats:{rr:M.ur >= 1 ? 1 : 1e6, gpu:M.ug >= 1 ? Math.max(3, Math.round(M.S.batch*c.n/z)) : 1e6}, stops:(s, r)=>{
    const on = c.go && (c.rps < 1 || s.R() < NEXT), miss = on && s.R() > M.got; if(miss || M.stale) r.end = 'wait';
    return [...(on ? [['talk', .005, 0]] : []), ...(on && c.go==='re' ? [['gpu', M.re, 0]] : []), ['v', M.look, 0], ['rr', M.ur >= 1 ? z/R.qps/c.rs : R.ms/1000, 0], ['gpu', M.gen, miss ? 0 : 5]]; }});
  if(keep && c.new && c.fresh==='soon') for(let i = 0; i < n; i++){ const t = i*2600 + 300; q.push({t0:t, t3:t + 900, show:t + 900, bg:1, leg:[[0, 'doc', 'v', t, t + 800, 'cdc', false]]}); }
  return q.sort((a, b)=> a.t0 - b.t0);
}
function scene(c, tight){
  const N = [kPart('u', 'client', c.rps < 1 ? 'Ann' : 'Everybody', ...kAt(0, .2))], X = []; if(c.off) return {nodes:N, edges:X}; const M = solve(c);
  N.push(kPart('app', 'app', tight ? 'Chat' : 'Chat service', ...kAt(3.1, .2)), kPart('v', 'vector', tight ? 'Pages' : 'Your pages', ...kAt(6.2, -2.1), {tag:c.new ? M.stale ? 'still say £180' : 'say £200' : '', state:M.stale ? 'warm' : 'ok'}), kPart('rr', 'embed', c.rs > 1 ? c.rs + ' readers' : 'Close reader', ...kAt(7.2, .5), Object.assign({n:Math.min(3, c.rs)}, kLoad(M.ur))), kPart('gpu', 'gpu', c.n > 1 ? c.n + ' GPUs' : 'The model', ...kAt(5, 2.9), Object.assign({n:Math.min(3, c.n)}, kLoad(M.ug)))); X.push(['u', 'app'], ['app', 'v'], ['app', 'rr'], ['app', 'gpu']);
  if(c.go){ N.push(kPart('talk', 'nosql', tight ? 'Talks' : 'Last talks', ...kAt(3.3, -2.4), {small:1})); X.push(['app', 'talk']); }
  if(c.new){ N.push(kPart('doc', 'blob', tight ? 'Papers' : 'Travel rules', ...kAt(9, -2.6), {small:1, tag:'now £200'})); if(c.fresh==='soon') X.push(['doc', 'v']); }
  return {nodes:N, edges:X};
}
const like = (c, o)=> solve(Object.assign({}, c, o)), ago = s=> s >= 3600 ? 'a day' : 'a minute';
const PANELS = {
  way:(c, M)=> ['Until the first token', kBars([['Find 50 pages', M.look, kaiSec(M.look)], ['Pick 5', M.rank, kaiSec(M.rank), 'warm'], ['Read them', M.read, kaiSec(M.read), 'warm']]) + kRow('Together', kaiSec(M.first), 'good') + kRow('The right page', `is there ${kPct(M.got)}`, 'good') + kRow('She sees', 'only what she may') + kRow('It names', 'the page', 'good')],
  bare:(c, M)=> ['“And in Paris?”', kRow('Searched for', '“and in Paris?”', c.go==='bare' ? 'bad' : '') + kRow('Nearest page', 'the Paris office', 'bad') + kRow('Not a word of', 'hotels, or money') + kRow('The right page', `is there ${kPct(M.got)}`, M.got < .8 ? 'bad' : 'good') + kRow('Such questions', '1 in 2', 'warm')],
  all:(c, M)=> ['The whole talk', kBars([['Before', RULES + ASK + BEST*PAGE, kN(RULES + ASK + BEST*PAGE)], ['Now', M.prompt, kN(M.prompt), 'bad']]) + kRow('Shown', 'tokens to read') + kRow('Looks for', 'hotels, trains, lunch', 'warm') + kRow('The right page', `is there ${kPct(M.got)}`, M.got < .8 ? 'bad' : 'good') + kRow('One GPU does', `${like(c, {go:'bare'}).S.rps.toFixed(1)} → ${M.S.rps.toFixed(1)}/s`, 'bad')],
  re:(c, M)=> ['Written anew', kRow('It was about', '“hotel in London”') + kRow('Then she says', '“and in Paris?”') + kRow('Now', '“hotel limit in Paris”', 'good') + kRow('The right page', `is there ${kPct(M.got)}`, 'good') + kRow('It takes', kaiSec(M.re) + ' more', 'warm') + kRow('First token', kaiSec(M.first))],
  stale:(c, M)=> ['At ten o’clock', kRow('The rules say', '£200', 'good') + kRow('The copy says', c.fresh==='night' ? '£180' : '£200', c.fresh==='night' ? 'bad' : 'good') + kRow('It names its page', 'and is still wrong', c.fresh==='night' ? 'bad' : '') + kRow('Copied', c.fresh==='night' ? 'every night' : 'at once') + kRow('Wrong for up to', ago(M.old), c.fresh==='night' ? 'bad' : 'good')],
  soon:(c, M)=> ['Each change is a note', kRow('Papers that change', kN(DOCS) + ' a day') + kRow('Pieces of each', String(CUTS)) + kRow('One small GPU', `needs ${kaiSec(DOCS*CUTS/E.chunkS)}`, 'good') + kRow('For', 'the whole day') + kRow('Old pieces', 'are taken out', 'good') + kRow('Seen after', ago(M.old), 'good')],
  who:()=> ['Ben changes to Sales', kRow('No paper', 'has changed') + kRow('But he must not', 'read pay slips now', 'warm') + kRow('What he may read', 'is asked each time', 'good') + kRow('Who may read a page', 'is written on it') + kRow('If that changes', 'a note, too', 'good') + kRow('Sent to the model', 'only what fits both', 'good')],
  load:(c, M)=> ['Nine o’clock', kRow('Questions', kaiPer(c.rps)) + kBars([['Close readers', M.ur, kPct(M.ur), M.ur >= 1 ? 'bad' : 'good'], ['GPU servers', M.ug, kPct(M.ug), M.ug >= 1 ? 'bad' : 'good']]) + kRow('One reader does', R.qps.toFixed(1) + '/s') + kRow('One GPU server', M.S.rps.toFixed(1) + '/s') + kRow('The search', 'has hardly begun', 'good')],
  night:(c)=>{ const a = like(c, {sleep:0}), b = like(c, {sleep:1}); return ['Nobody asks at night', kRow('People work', '50 of 168 hours') + kBars([['Always on', a.month, kaiUsd(a.month), 'bad', !c.sleep], ['Work hours', b.month, kaiUsd(b.month), 'good', !!c.sleep]]) + kRow('In', 'a month') + kRow('The first at 7:55', 'waits for a start', 'warm') + kRow('So start', 'a little before', 'good')]; },
  sum:(c, M)=> ['The whole design', kRow('First token', M.stuck ? 'too late' : kaiSec(M.first), M.stuck ? 'bad' : 'good') + kRow('Next question', 'is written anew', 'good') + kRow('A change is seen', 'after ' + ago(M.old), 'good') + kRow('Readers, GPUs', `${c.rs} and ${c.n}`) + kRow('A month', kaiUsd(M.month)) + kRow('It names', 'its page', 'good')],
};
SD_LIVE['rag-chat'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:1, thin, legend:[['up', 'asks a part'], ['cdc', 'a change'], ['wait', 'wrong']], warm:()=> 9000,
  cards:(c, M)=> [{k:'got', t:c.go ? 'Page for the 2nd question' : 'The right page is there', v:M.got, fmt:kPct, tone:M.got > .85 ? 'good' : 'bad'}, {k:'first', t:'First token after', v:M.first, fmt:v=> isFinite(v) ? kaiSec(v) : 'no end', tone:!isFinite(M.first) ? 'bad' : M.first > 1 ? 'warm' : 'good'}, {k:'old', t:'A change is seen in', v:M.old, fmt:v=> v > 3600 ? 'a day' : 'a minute', tone:M.stale ? 'bad' : ''}, {k:'month', t:'GPUs, a month', v:M.month, fmt:kaiUsd, tone:''}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Questions', kaiPer], ['go', 'A second question', v=> ({'':'is not asked', bare:'is searched as it is', all:'brings the whole talk', re:'is written anew'})[v]], ['new', 'The travel rules', v=> v ? 'have changed' : 'are as before'], ['fresh', 'Copied', v=> v==='night' ? 'every night' : 'at once'], ['rs', 'Close readers', kN], ['n', 'GPU servers', kN], ['sleep', 'After work', v=> v ? 'all is off' : 'all stays on']], [['The right page is there', M=> M.got, kPct, false], ['First token', M=> M.stuck ? null : M.first, kaiSec, true], ['A month', M=> M.month, kaiUsd, true]]),
  operate:{
    start:{rps:5, go:'bare', new:1}, rps:[1, 50], rate:'Questions', panels:[['load', 'The machines'], ['bare', 'Next question'], ['stale', 'A change'], ['night', 'The bill']],
    counts:[{k:'rs', t:'Close readers', most:12}, {k:'n', t:'GPU servers', most:8}],
    segs:[{k:'go', t:'“And in Paris?”', o:[['bare', 'As it is'], ['all', 'The whole talk'], ['re', 'Written anew']]}, {k:'fresh', t:'Papers are copied', o:[['night', 'Every night'], ['soon', 'At once']]}, {k:'sleep', t:'After work', o:[[0, 'All stays on'], [1, 'Off']]}],
    why(c, M){
      if(M.stuck) return M.ur >= M.ug ? `One close reader does ${R.qps.toFixed(1)} questions a second. ${kaiPer(c.rps)} come, and there ${c.rs > 1 ? 'are' : 'is'} **${c.rs}**. The line grows there, not at the search.` : `One GPU server writes ${M.S.rps.toFixed(1)} answers a second. ${kaiPer(c.rps)} come, and **${c.n}** ${c.n > 1 ? 'are' : 'is'} not enough.`;
      if(M.got < .8) return c.go==='bare' ? `“And in Paris?” does not say what it is about. So the right page is found only **${kPct(M.got)}** of the time.` : `The whole talk is searched at once: hotels, trains, lunch. The right page is found **${kPct(M.got)}** of the time, and each prompt has ${kN(M.prompt)} tokens.`;
      if(M.stale) return `The second question is fine. But the rules changed at ten, and the copy is **from last night**. It still says £180.`;
      return `The first token comes after **${kaiSec(M.first)}**, with the right page ${kPct(M.got)} of the time, and a change is seen after ${ago(M.old)}. The GPUs cost ${kaiUsd(M.month)} a month.`;
    },
    goals:[
      {text:'Make “**And in Paris?**” find the right page.', test:(c, M)=> M.got > .85 && !M.stuck, win:'Do not search what they said. Search what they meant.'},
      {text:'The rules changed at ten. **No old answers.**', test:(c, M)=> !M.stale && M.got > .85 && !M.stuck, win:'A copy is only as good as its last note.'},
      {text:'**25 questions** a second, for under **$10,000** a month.', test:(c, M)=> c.rps >= 24.5 && M.got > .85 && !M.stuck && !M.stale && M.month < 10000, win:'Enough machines at nine, and none at midnight.'},
    ],
  },
};
}
