/* 14-eval-platform.js: the live design "AI evaluation and release platform". Forty teams change something every day, and each change is tried on thousands of
   questions first. How long that takes and what it needs comes from aiServe; the margins from the same sum as aiEval. */
import { SD_LIVE } from './13s-story.js';
import { kaiSec, kaiStops, kaiUsd } from './13u-live-ai.js';
import { kAt, kBars, kDiff, kDots, kKeep, kLoad, kN, kPart, kPct, kRow } from './13u-live-kit.js';
import { AI_SHAPE } from './13u-live-safe.js';
import { aiServe } from './70-aisd-0-model.js';
{
const A = aiServe(AI_SHAPE), G = aiServe({prompt:1400, output:50}), EACH = 1/A.rps + 1/G.rps, FULL = 5000, FEW = 500, HOURS = 8, KINDS = 5, SHIFT = .05, REAL = -.02;   /* s of a GPU for one question, answered and marked; questions; hours of a working day, and of a night; by how much the new marker is kinder, and how the new version really is (assumed) */
/* rps changes a day; keep: what the old version said is kept; split: a few questions by day, all of them at night; mark: the marker is 'same' as ever or 'new' since Tuesday; pin: each result knows its marker, and both sides get the same; n: GPUs */
const base = {rps:10, keep:0, split:0, mark:'same', pin:0, n:2};
const margin = n=> 1.96*Math.sqrt(2*.85*.15/(n/KINDS));
const solve = kKeep(c=>{
  const sides = c.keep ? 1 : 2, day = c.split ? FEW : FULL, one = day*EACH*sides, own = c.split ? 1 : c.n, load = c.rps/HOURS/3600*one/own, night = c.split ? c.rps*FULL*EACH*sides/HOURS/3600/c.n : 0, use = Math.max(load, night), first = one/own;
  const seen = REAL + (c.mark==='new' && !c.pin ? SHIFT : 0), o = {sides, day, one, own, load, night, use, busy:use, need:Math.ceil(c.rps*FULL*EACH*sides/HOURS/3600/.8), margin:margin(day), full:margin(FULL), seen, fooled:c.mark==='new' && !c.pin ? 1 : 0, usd:own*HOURS*A.usdHour, lent:c.split ? c.n*HOURS*A.usdHour : 0, bad:0};
  return use >= 1 ? Object.assign(o, {stuck:true, come:c.rps, out:c.rps/use, wait:NaN}) : Object.assign(o, {wait:first*(1 + load/(1 - load)/2)});
});
const thin = ()=> 1;
/* one change after another is on the board; each dot is one question of its test */
function run(c, n, seed, keep = true){
  const M = solve(c); return kaiStops({n, rate:c.rps < 50 ? 1.4 : 4, seed, keep, look:420, front:['set', 'run'], cls:'req', seats:M.stuck ? {gpu:2} : undefined, stops:()=>[['gpu', M.stuck ? 1.4 : .5, 0], ['mark', .3, 0], ['res', .05, 0]]});
}
function scene(c, tight){
  const N = [kPart('set', 'blob', tight ? 'Tests' : 'The questions', ...kAt(0, -.8), {tag:c.split ? '500 now' : '5,000'})], X = []; if(c.off) return {nodes:N, edges:X}; const M = solve(c);
  N.push(kPart('run', 'app', tight ? 'Runs' : 'Runs the test', ...kAt(3, -.8)), kPart('gpu', 'gpu', c.n + ' GPUs', ...kAt(6, -2), Object.assign({n:Math.min(4, c.n)}, kLoad(M.use))), kPart('mark', 'gpu', tight ? 'Marks' : 'Gives marks', ...kAt(6.4, .2), {small:1, tag:c.mark==='new' ? 'a new one' : '', state:M.fooled ? 'over' : 'ok'}), kPart('res', 'sql', 'Results', ...kAt(3.2, 1.8), {small:1, low:1, tag:c.keep ? 'old ones kept' : ''}), kPart('gate', 'monitor', tight ? 'Gate' : 'The gate', ...kAt(.2, 1.8), {small:1, low:1, tag:M.seen > 0 ? 'lets it go' : 'says no', state:M.fooled ? 'over' : 'ok'})); X.push(['set', 'run'], ['run', 'gpu'], ['run', 'mark'], ['run', 'res'], ['res', 'gate']);
  return {nodes:N, edges:X};
}
const like = (c, o)=> solve(Object.assign({}, c, o)), pt = v=> (v > 0 ? '+' : '−') + Math.abs(v*100).toFixed(0) + ' points', plus = v=> '± ' + (v*100).toFixed(1);
const PANELS = {
  one:(c, M)=> ['One change', kRow('Questions', kN(M.day)) + kRow('Answered by', 'old and new') + kRow('And marked by', 'a second model') + kBars([['Answer', M.day/A.rps*M.sides, kaiSec(M.day/A.rps*M.sides)], ['Mark', M.day/G.rps*M.sides, kaiSec(M.day/G.rps*M.sides)]]) + kRow('Shown', 'work for one GPU') + kRow('The team waits', M.stuck ? 'no end' : kaiSec(M.wait), M.stuck ? 'bad' : 'good')],
  many:(c, M)=> ['Forty teams', kRow('Changes a day', kN(c.rps)) + kRow('Questions a day', kN(c.rps*FULL*M.sides/1e6) + 'M') + kRow('In eight hours', 'all of it', 'warm') + kBars([['It would take', M.need, M.need + ' GPUs', M.need > c.n ? 'bad' : ''], ['There are', c.n, String(c.n), M.need > c.n ? '' : 'good']]) + kRow('The team waits', M.stuck ? 'no end' : kaiSec(M.wait), M.stuck ? 'bad' : 'good')],
  keep:(c)=>{ const a = like(c, {keep:0}), b = like(c, {keep:1}); return ['The old one has not changed', kRow('It answered', 'these very questions') + kRow('And that', 'each time anew', 'bad') + kBars([['Both, each time', a.need, a.need + ' GPUs', 'bad', !c.keep], ['Only the new one', b.need, b.need + ' GPUs', 'good', !!c.keep]]) + kRow('Kept with it', 'version of the test') + kRow('And the version', 'of the marker', 'good')]; },
  split:(c)=>{ const a = like(c, {split:0}), b = like(c, {split:1}); return ['A few now, all at night', kBars([['All at once', isFinite(a.wait) ? a.wait : 3600, kaiSec(a.wait), 'bad', !c.split], ['500 first', b.wait, kaiSec(b.wait), 'good', !!c.split]]) + kRow('GPUs by day', `${a.own} → ${b.own}`, 'good') + kRow('At night', 'borrowed ones') + kRow('Customers', 'are asleep then', 'good') + kRow('By nine', 'all is there', 'good')]; },
  sure:(c)=> ['How sure is that?', kBars([FEW, FULL].map(n=> [kN(n), margin(n), plus(margin(n)), n===FEW ? 'warm' : 'good', c.split ? n===FEW : n===FULL])) + kRow('In', 'points, for each kind') + kRow('500 see', 'a disaster') + kRow('5,000 see', 'a small step back', 'good') + kRow('So the 500 say', '“go on”, never “go”', 'good')],
  mark:(c, M)=> ['Everybody got better', kRow('On Tuesday', 'all teams: +5') + kRow('Who has changed?', 'the marker', 'bad') + kRow('Really it is', pt(REAL), 'bad') + kRow('The gate sees', pt(M.seen), M.seen > 0 ? 'bad' : 'good') + kRow('And says', M.seen > 0 ? 'go' : 'no', M.seen > 0 ? 'bad' : 'good') + kRow('It compares', c.pin ? 'like with like' : 'old marks, new marks', c.pin ? 'good' : 'bad')],
  test:()=> ['Who marks the marker?', kRow('People marked', 'some hundred') + kRow('The new marker', 'does them again') + kRow('It agrees', 'in 94 of 100', 'good') + kRow('The old one', 'in 91', '') + kRow('Better?', 'then for all, at once', 'good') + kRow('And the old results', 'are marked again', 'good')],
  heart:()=> ['Learned by heart', kRow('A team sees', 'what went wrong') + kRow('And mends', 'just that', 'warm') + kRow('After ten rounds', 'the test is easy') + kRow('Real people', 'notice nothing of it', 'bad') + kRow('So a part', 'stays secret', 'good') + kRow('And new ones', 'come each week', 'good')],
  sum:(c, M)=> ['The whole design', kRow('Changes a day', kN(c.rps)) + kRow('First answer', kaiSec(M.wait), 'good') + kRow('The whole test', c.split ? 'by nine' : 'at once', 'good') + kRow('GPUs by day', String(M.own), 'good') + kRow('At night', c.n + ' borrowed') + kRow('For one change', kaiUsd((M.usd + M.lent)/c.rps), 'good')],
};
SD_LIVE['eval-platform'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:1, thin, legend:[['up', 'to be answered, marked']], warm:()=> 4000,
  cards:(c, M)=> [{k:'wait', t:'The team waits', v:M.wait, fmt:v=> isFinite(v) ? kaiSec(v) : 'no end', tone:!isFinite(M.wait) ? 'bad' : M.wait > 300 ? 'warm' : 'good'}, {k:'busy', t:c.split ? 'GPUs at night' : 'GPUs', v:M.use, fmt:v=> kPct(v) + ' busy', tone:M.use >= 1 ? 'bad' : 'good'}, {k:'own', t:'GPUs by day', v:M.own, fmt:kN, tone:''}, {k:'seen', t:'The gate sees', v:M.seen, fmt:pt, tone:M.fooled ? 'bad' : ''}],
  diff:(a, A1, b, B)=> kDiff(a, A1, b, B, [['rps', 'Changes a day', kN], ['keep', 'The old version', v=> v ? 'is not asked again' : 'is asked each time'], ['split', 'The test', v=> v ? '500 now, 5,000 at night' : '5,000 at once'], ['mark', 'The marker', v=> v==='new' ? 'is a new one' : 'is the same'], ['pin', 'Compared', v=> v ? 'only with the same marker' : 'with whatever is there'], ['n', 'GPUs', kN]], [['The team waits', M=> M.stuck ? null : M.wait, kaiSec, true], ['GPUs by day', M=> M.own, kN, true], ['The gate sees', M=> M.seen, pt, null]]),
  operate:{
    start:{rps:100, mark:'new'}, rps:[10, 1000], rate:'Changes a day', panels:[['many', 'The machines'], ['keep', 'The old version'], ['sure', 'How sure?'], ['mark', 'The marker']],
    counts:[{k:'n', t:'GPUs', most:20}],
    segs:[{k:'keep', t:'The old version', o:[[0, 'Asked each time'], [1, 'Kept']]}, {k:'split', t:'The test', o:[[0, 'All at once'], [1, '500 now, rest at night']]}, {k:'mark', t:'The marker', o:[['same', 'The same'], ['new', 'New on Tuesday']]}, {k:'pin', t:'Compared', o:[[0, 'With what is there'], [1, 'Same marker only']]}],
    why(c, M){
      if(M.stuck) return `${kN(c.rps)} changes a day, ${M.sides > 1 ? 'old and new, ' : ''}5,000 questions each. That is work for **${M.need} GPUs**${c.split ? ' at night' : ' by day'}, and there are ${c.n}.`;
      if(M.fooled) return `The marker is new since Tuesday and **kinder by 5 points**. So a version that is 2 points worse looks 3 better, and the gate lets it go.`;
      return `A team hears something after **${kaiSec(M.wait)}**${c.split ? `, from 500 questions. The whole test runs at night, on ${c.n} borrowed GPUs` : ''}. Both sides had the same marker, so the gate sees what is really there.`;
    },
    goals:[
      {text:'The marker has changed. See that the new version is **really worse**.', test:(c, M)=> c.mark==='new' && !M.fooled, win:'Compare only what was marked by the same hand.'},
      {text:'**400 changes** a day, and each team hears something **within 2 minutes**.', test:(c, M)=> c.rps >= 392 && !M.stuck && M.wait <= 120 && !M.fooled, win:'A quick no is worth more than a slow perhaps.'},
      {text:'The same with **8 GPUs** or fewer at night.', test:(c, M)=> c.rps >= 392 && !M.stuck && M.wait <= 120 && c.n <= 8 && !M.fooled, win:'What has not changed need not be asked again.'},
    ],
  },
};
}
