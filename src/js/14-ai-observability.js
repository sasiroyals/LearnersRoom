/* 14-ai-observability.js: the live chapter "AI observability". Every answer comes in time, without an error, and more of them are wrong. When does
   somebody notice? Times, storage and marks are worked out by aiObs. */
import { SD_LIVE } from './13s-story.js';
import { kaiEach, kaiGb, kaiTalk, kaiUsd } from './13u-live-ai.js';
import { kAt, kBars, kDiff, kDots, kKeep, kN, kPart, kPct, kRow } from './13u-live-kit.js';
import { AI_OBS, AI_SHAPE, aiObs } from './13u-live-safe.js';
import { aiServe } from './70-aisd-0-model.js';
{
const TELL = 6*3600;   /* s until customers have complained often enough, when nobody measures anything (assumed) */
const ONE = aiServe(AI_SHAPE), TWO = aiServe({prompt:2*AI_SHAPE.prompt, output:AI_SHAPE.output});
/* rps questions a second; bug: 'none', 'twice' (each prompt holds the talk two times) or 'half' (half of the pages are missing in the search); count: numbers for each answer; keep: which share of whole conversations is kept and marked; mask: names are taken out */
const base = {rps:100, bug:'none', count:0, keep:0, mask:0};
const solve = kKeep(c=>{
  const O = aiObs(Math.max(1e-9, c.keep), c.keep ? 'full' : 'none', c.bug==='twice' ? 'tokens' : 'quality', c.rps), found = c.bug==='none' ? 0 : c.bug==='twice' ? c.count ? O.detect : TELL : c.keep ? Math.max(60, O.need/(c.rps*60*c.keep)*60) : TELL;
  const good = c.bug==='half' ? AI_OBS.p1 : AI_OBS.p0, each = c.bug==='twice' ? kaiEach(TWO) : kaiEach(ONE), more = (kaiEach(TWO) - kaiEach(ONE))*c.rps;
  return {O, found, seen:c.bug==='none' ? 1 : found < TELL ? 1 : 0, good, each, more, wrong:c.bug==='half' ? c.rps*(AI_OBS.p0 - AI_OBS.p1)*found : 0, lost:c.bug==='twice' ? more*found : 0, store:c.keep ? O.stored : 0, judge:c.keep ? O.judgeDay : 0, need:O.need, minute:c.rps*60*c.keep, use:.5, busy:.5, bad:0};
});
const thin = c=> Math.max(1, Math.round(c.rps/5));
function run(c, n, seed, keep = true){
  const M = solve(c), z = keep ? thin(c) : 1; let i = 0; const every = c.keep >= 1 ? 1 : c.keep >= .01 ? 5 : 16;   /* of the dots, one in five stands for one in a hundred: else there would be nothing to see */
  return kaiTalk({n, rate:c.rps/z, seed, keep, stream:0, hop:80, look:320, path:['u', 'app', 'gpu'], read:c.bug==='twice' ? .4 : .2, write:1.1, cls:'req', also:s=>{
    if(c.count) for(let k = 1; k < 300; k++) s.at(k*260, ()=> s.side(function*(){ yield ['go', 'app', 'num', 420, 'ask']; if(M.seen && c.bug==='twice' && k % 4===0) yield ['go', 'num', 'man', 420, 'fail']; }));
    if(c.keep) for(let k = 1; k < 400; k++) s.at(k*220*every, ()=> s.side(function*(){ yield ['go', 'app', 'tr', 420, c.mask ? 'up' : 'wait']; yield ['go', 'tr', 'judge', 420, 'up']; if(c.bug==='half' && k % 2===0 && M.seen) yield ['go', 'judge', 'man', 420, 'fail']; })); i++; }});
}
function scene(c, tight){
  const N = [kPart('u', 'client', 'People', ...kAt(0, -.8))], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), man = c.count || c.keep;
  N.push(kPart('app', 'app', 'The service', ...kAt(3, -.8), {tag:'no errors'}), kPart('gpu', 'gpu', 'The model', ...kAt(6.6, -1.4), {tag:c.bug==='twice' ? 'reads twice as much' : c.bug==='half' ? 'half the pages gone' : '', state:c.bug==='none' ? 'ok' : 'warm'})); E.push(['u', 'app'], ['app', 'gpu']);
  if(c.count){ N.push(kPart('num', 'monitor', 'Counts', ...kAt(3.2, 2.1), {low:1, tag:c.bug==='twice' ? 'tokens ×2' : 'all fine', state:c.bug==='twice' ? 'over' : 'ok'})); E.push(['app', 'num']); }
  if(c.keep){ N.push(kPart('tr', 'blob', tight ? 'Kept' : 'Kept talks', ...kAt(6.3, 1), {small:1, tag:kPct(c.keep) + ' of all'}), kPart('judge', 'gpu', tight ? 'Marks' : 'Gives marks', ...kAt(8, 2.9), {small:1, low:1, tag:kPct(M.good) + ' good', state:c.bug==='half' ? 'over' : 'ok'})); E.push(['app', 'tr'], ['tr', 'judge']); }
  if(man){ N.push(kPart('man', 'client', 'On call', ...kAt(.2, 2.4), {small:1, low:1, tag:c.bug!=='none' && M.seen ? 'woken up' : 'sleeps', state:c.bug!=='none' && M.seen ? 'warm' : 'ok'})); if(c.count) E.push(['num', 'man']); if(c.keep) E.push(['judge', 'man']); }
  return {nodes:N, edges:E};
}
const like = (c, o)=> solve(Object.assign({}, c, o)), time = s=> !s ? 'nothing to find' : s < 5400 ? Math.max(1, Math.round(s/60)) + ' min' : Math.round(s/3600) + ' hours', gb = v=> kaiGb(v*1e9), share = v=> v ? (v*100).toFixed(v < .001 ? 2 : 0) + '%' : 'none';
const PANELS = {
  green:(c, M)=> ['All lights are green', kRow('Servers', 'up', 'good') + kRow('Errors', '0', 'good') + kRow('First token', 'as always', 'good') + kRow('Are the answers right?', 'nobody asks', 'warm') + kRow('What does it cost?', 'the bill will say', 'warm')],
  twice:(c, M)=> ['Everything is in there twice', kBars([['Before', 1000, '1,000'], ['Since today', 2000, '2,000', 'bad']]) + kRow('Shown', 'tokens in a prompt') + kRow('The answers', 'are as good as ever') + kRow('Each costs', '+' + Math.round((kaiEach(TWO)/kaiEach(ONE) - 1)*100) + '%', 'bad') + kRow('In a day', kaiUsd(M.more*86400) + ' more', 'bad') + kRow('Seen after', time(M.found), M.seen ? 'good' : 'bad')],
  count:(c, M)=> ['A few numbers for each', kRow('Tokens in and out', '1,000 and 250') + kRow('First token, whole time', '') + kRow('Which version', 'of prompt and model') + kRow('What it costs', kaiUsd(M.each)) + kRow('That is', 'some 100 bytes', 'good') + kRow('Kept for', 'every single answer', 'good') + kRow('Twice the tokens?', 'an alarm in 5 min', 'good')],
  half:(c, M)=> ['Half of the pages are gone', kRow('Errors', '0', 'good') + kRow('Tokens, time, cost', 'as always', 'good') + kBars([['Good before', AI_OBS.p0, kPct(AI_OBS.p0), 'good'], ['Good now', M.good, kPct(M.good), 'bad']]) + kRow('The counts say', 'all is well', 'bad') + kRow('Seen after', time(M.found), M.seen ? 'good' : 'bad')],
  marks:(c, M)=> ['A few whole talks, marked', kRow('Kept', share(c.keep) + ' of all') + kRow('Marked in a minute', kN(M.minute)) + kRow('Needed to be sure', String(M.need)) + kRow('An alarm after', time(M.found), 'good') + kRow('Marks cost', kaiUsd(M.judge) + ' a day', 'good') + kRow('Worse till then', kN(M.wrong), 'warm')],
  share:(c)=> ['How many do you need?', kBars([.0001, .01, 1].map(k=>{ const x = like(c, {keep:k, bug:'half'}); return [share(k), x.found, time(x.found), x.found > 900 ? 'bad' : 'good', k===c.keep]; })) + kBars([.01, 1].map(k=>{ const x = like(c, {keep:k}); return ['Store ' + share(k), x.store, gb(x.store), k===1 ? 'bad' : 'good', k===c.keep]; })) + kRow('Marks for all', kaiUsd(like(c, {keep:1}).judge) + ' a day', 'bad')],
  mask:(c)=> ['What do people write?', kRow('“I am', c.mask ? '[name],' : 'Ann Miller,', c.mask ? 'good' : 'bad') + kRow('my number is', c.mask ? '[number],' : '555 0142,', c.mask ? 'good' : 'bad') + kRow('where is my parcel?”', '') + kRow('Can it be marked?', 'yes, all the same', 'good') + kRow('Kept for', '30 days, then gone') + kRow('Who may read it?', c.mask ? 'a few, by name' : 'the whole team', c.mask ? 'good' : 'bad')],
  alarm:()=> ['A good alarm', kRow('Says', 'what is worse') + kRow('Since', 'when, which version') + kRow('Shows', 'three bad answers', 'good') + kRow('And the way back', 'to yesterday', 'good') + kRow('One bad answer', 'wakes nobody', 'good') + kRow('Ten false alarms', 'and nobody looks', 'warm')],
  sum:(c, M)=> ['The whole design', kRow('Numbers', 'for every answer', 'good') + kRow('Whole talks', share(c.keep), 'good') + kRow('Names', c.mask ? 'taken out' : 'still in there', c.mask ? 'good' : 'bad') + kRow('More tokens, seen in', time(like(c, {bug:'twice'}).found), 'good') + kRow('Worse answers, in', time(like(c, {bug:'half'}).found), 'good') + kRow('Store', gb(M.store)) + kRow('Marks', kaiUsd(M.judge) + ' a day')],
};
SD_LIVE['ai-observability'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:1, thin, legend:[['ask', 'numbers'], ['up', 'a kept talk'], ['fail', 'an alarm']], warm:()=> 5000,
  cards:(c, M)=> [{k:'err', t:'Errors', v:0, fmt:()=> 'none', tone:'good'}, {k:'good', t:'Good answers', v:M.good, fmt:kPct, tone:c.bug==='half' ? 'bad' : 'good'}, {k:'each', t:'An answer costs', v:M.each, fmt:kaiUsd, tone:c.bug==='twice' ? 'bad' : ''}, {k:'found', t:'Somebody notices after', v:M.found, fmt:v=> v ? time(v) : '–', tone:!M.found ? '' : M.found > 900 ? 'bad' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Questions', v=> kN(v) + '/s'], ['bug', 'What is wrong', v=> ({none:'nothing', twice:'prompts are twice as long', half:'half of the pages are missing'})[v]], ['count', 'Numbers', v=> v ? 'for every answer' : 'none'], ['keep', 'Whole talks kept', share], ['mask', 'Names', v=> v ? 'are taken out' : 'stay in there']], [['Somebody notices after', M=> M.found || null, time, true], ['Good answers', M=> M.good, kPct, false], ['Store', M=> M.store, v=> v ? gb(v) : 'nothing', true]]),
  operate:{
    start:{bug:'half', count:1}, rps:[10, 1000], rate:'Questions', panels:[['marks', 'The marks'], ['share', 'How many?'], ['twice', 'The tokens'], ['mask', 'The names']],
    segs:[{k:'bug', t:'What is wrong', o:[['none', 'Nothing'], ['twice', 'Prompts twice as long'], ['half', 'Pages missing']]}, {k:'count', t:'Numbers', o:[[0, 'None'], [1, 'For every answer']]}, {k:'keep', t:'Whole talks kept', o:[[0, 'None'], [.0001, '0.01%'], [.01, '1%'], [1, 'All']]}, {k:'mask', t:'Names', when:S=> !!S.keep, o:[[0, 'Stay in'], [1, 'Taken out']]}],
    why(c, M){
      if(c.bug==='none') return `Nothing is wrong just now. The question is **who would notice**, and how soon.`;
      if(!M.seen) return `${c.bug==='twice' ? 'The answers are fine, only dearer, and nobody counts tokens.' : 'No error, no delay, only worse answers. Counting does not show that.'} It takes **${time(M.found)}** until enough people have complained.`;
      if(c.bug==='twice') return `Tokens are counted for every answer, so five minutes of twice as many are enough. The alarm comes after **${time(M.found)}**.`;
      return `${kN(M.minute)} talks a minute are kept and marked, and it takes ${M.need} to be sure. So the alarm comes after **${time(M.found)}**.${c.keep >= 1 ? ` But that needs ${gb(M.store)} and ${kaiUsd(M.judge)} a day.` : ''}${c.mask ? '' : ' And people’s names are in there.'}`;
    },
    goals:[
      {text:'Half of the pages are missing. Notice it **within 15 minutes**.', test:(c, M)=> c.bug==='half' && M.seen && M.found <= 900, win:'You have to look at some answers. Not at all of them.'},
      {text:'The same, with **under 50 GB** kept, and **no names** in it.', test:(c, M)=> c.bug==='half' && M.seen && M.found <= 900 && M.store < 50 && c.mask, win:'A small sample is enough, and it can be a clean one.'},
      {text:'Only **10 questions** a second. Still notice it **within 15 minutes**.', test:(c, M)=> c.rps < 10.4 && c.bug==='half' && M.seen && M.found <= 900 && c.mask, win:'With fewer questions, the same share takes longer to be sure.'},
    ],
  },
};
}
