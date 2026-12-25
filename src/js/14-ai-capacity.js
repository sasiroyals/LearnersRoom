/* 14-ai-capacity.js: the live chapter "Estimating AI capacity". A sum on the back of an envelope: people, questions, tokens, GPUs, money. */
import { SD_LIVE } from './13s-story.js';
import { kaiEach, kaiLoad, kaiMonth, kaiPer, kaiTalk, kaiUsd } from './13u-live-ai.js';
import { kAt, kBars, kCurve, kDiff, kDots, kKeep, kLoad, kN, kPart, kPct, kRow } from './13u-live-kit.js';
{
const EACH = 8, DAY = 86400, FULL = .8, ZERO = .6;   /* questions of a person in a day; how full servers may get at the peak; what a GPU costs if you take it for a year, against by the hour */
/* rps: people, in thousands a day (the slider counts them); peak: the loudest hour against the average; inn, out: tokens; model; room: leave some; plan: for the average or for the peak; follow: GPUs come and go with the day; year: part of them is taken for a year */
const base = {rps:100, peak:1, inn:1500, out:300, model:'8b', plan:'avg', room:0, follow:0};
const solve = kKeep(c=>{
  const avg = c.rps*1000*EACH/DAY, top = avg*c.peak, S = kaiLoad({rps:.001, prompt:c.inn, output:c.out, model:c.model, tp:c.model==='70b' ? 4 : 1}).S, n = Math.max(1, Math.ceil((c.plan==='avg' ? avg : top)/S.rps/(c.room ? FULL : 1))), R = kaiLoad({rps:top, n, prompt:c.inn, output:c.out, model:c.model, tp:S.tp});
  const hours = Array.from({length:24}, (_, h)=> avg*hourly(h, c.peak)), need = hours.map(v=> Math.max(1, Math.ceil(v/S.rps/FULL))), mean = need.reduce((a, b)=> a + b, 0)/24, paid = c.follow ? Math.min(n, mean*1.1) : n;
  const o = {avg, top, can:S.rps, n, gpus:n*S.tp, use:R.use, busy:R.use, month:kaiMonth(S, paid), mean, hours, need, night:avg*hourly(4, c.peak)/S.rps/n, tokens:top*(c.inn + c.out), S, gen:R.gen, read:S.prefill, bad:0, each:kaiEach(S)}; o.head = o.month/(c.rps*1000);
  return R.stuck ? Object.assign(o, {stuck:true, come:top, out:S.rps*n}) : o;
});
/* a day: quiet at four in the morning, loud in the evening. The mean is 1 and the top is `peak` */
const wave = p=>{ if(p <= 1) return Array(24).fill(1); let lo = .2, hi = 30; const shape = k=> Array.from({length:24}, (_, h)=> Math.pow((1 + Math.cos((h - 20)/24*2*Math.PI))/2, k) + .04); const ratio = k=>{ const v = shape(k); return Math.max(...v)/(v.reduce((a, b)=> a + b, 0)/24); }; for(let i = 0; i < 40; i++){ const m = (lo + hi)/2; if(ratio(m) < p) lo = m; else hi = m; } const v = shape(lo), a = v.reduce((x, y)=> x + y, 0)/24; return v.map(x=> x/a); };
const waves = kKeep(({p})=> wave(p)), hourly = (h, p)=> waves({p})[h];
const thin = c=> Math.max(1, Math.round(solve(c).top/6));
function run(c, n, seed, keep = true){ const M = solve(c), z = keep ? thin(c) : 1; return kaiTalk({n, rate:M.top/z, seed, keep, path:['u', 'rt', 'gpu'], seats:M.stuck ? Math.max(4, Math.round(M.S.batch*M.n/z)) : 1e6, read:M.read, write:M.stuck ? M.S.gen : M.gen - M.read}); }
const folk = v=> v >= 1000 ? (v/1000).toFixed(v % 1000 ? 1 : 0) + ' million' : kN(v*1000);
function scene(c, tight){
  const N = [kPart('u', 'client', 'People', ...kAt(0, 0), {tag:folk(c.rps)})], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c);
  N.push(kPart('rt', 'gateway', 'Router', ...kAt(3.7, 0), {tag:kaiPer(M.top)}), kPart('gpu', 'gpu', M.gpus > 1 ? kN(M.gpus) + ' GPUs' : 'One GPU', ...kAt(7.4, 0), Object.assign({n:Math.min(6, M.gpus)}, kLoad(M.use)))); E.push(['u', 'rt'], ['rt', 'gpu']);
  if(c.follow){ N.push(kPart('sc', 'cron', tight ? 'Adds, takes' : 'Adds and takes away', ...kAt(7.3, 2.7), {low:1, small:1, tag:''})); E.push(['sc', 'gpu']); }
  return {nodes:N, edges:E};
}
const like = (c, o)=> solve(Object.assign({}, c, o));
const PANELS = {
  one:(c, M)=> ['People to questions', kRow('People in a day', folk(c.rps)) + kRow('Each asks', EACH + ' times') + kRow('In a day', kN(c.rps*1000*EACH) + ' questions') + kRow('A day has', '86,400 seconds') + kRow('On average', M.avg.toFixed(1) + ' a second', 'good')],
  tokens:(c, M)=> ['Questions to GPUs', kRow('To read', kN(c.inn) + ' tokens each') + kRow('To write', kN(c.out) + ' tokens each') + kRow('One server does', M.can.toFixed(1) + ' a second') + kRow('On average', M.avg.toFixed(1) + ' a second') + kRow('So we need', M.n + (M.n > 1 ? ' servers' : ' server'), M.stuck ? 'bad' : 'good') + kRow('A month', kaiUsd(M.month))],
  day:(c, M)=> ['A day', kCurve(M.hours.map((v, h)=> [h, v]), [20, M.top], '0:00', '23:00', M.stuck) + kRow('On average', kaiPer(M.avg)) + kRow('At eight in the evening', kaiPer(M.top), M.stuck ? 'bad' : '') + kRow('We can do', kaiPer(M.can*M.n), M.stuck ? 'bad' : 'good') + kRow('GPUs then', kPct(M.use) + ' busy', M.use >= 1 ? 'bad' : 'good')],
  room:(c, M)=> ['Not to the brim', kRow('Needed at the peak', (M.top/M.can).toFixed(1) + ' servers') + kRow('Divide by', c.room ? '0.8' : '1') + kRow('We take', M.n) + kRow('Then they are', kPct(M.use) + ' busy', M.use > .9 ? 'bad' : 'good') + kRow('One of them dies', M.n > 1 && M.top/M.can < M.n - 1 ? 'still enough' : 'too few', M.n > 1 && M.top/M.can < M.n - 1 ? 'good' : 'bad')],
  size:(c, M)=>{ const a = like(c, {inn:1500}), b = like(c, {inn:6000}); return ['The same people', kBars([['A chat', a.gpus, a.gpus + ' GPUs', '', c.inn===1500], ['8 pages with it', b.gpus, b.gpus + ' GPUs', 'bad', c.inn===6000]]) + kRow('To read', kN(c.inn) + ' tokens each') + kRow('One server does', M.can.toFixed(1) + ' a second') + kRow('In a month', kaiUsd(M.month), M.month > 1e5 ? 'bad' : '')]; },
  model:(c, M)=>{ const a = like(c, {model:'8b'}), b = like(c, {model:'70b'}); return ['Which model?', kBars([['8 billion', a.month, kaiUsd(a.month), 'good', c.model==='8b'], ['70 billion', b.month, kaiUsd(b.month), 'bad', c.model==='70b']]) + kRow('GPUs', `${a.gpus} or ${b.gpus}`) + kRow('For each person', kaiUsd(M.head) + ' a month') + kRow('One pays', 'say $5 a month?')]; },
  follow:(c, M)=>{ const a = like(c, {follow:0}), b = like(c, {follow:1}); return ['At four in the morning', kRow('Busy then', c.follow ? 'a few are left' : kPct(M.night), c.follow ? 'good' : 'bad') + kBars([['All, all day', a.month, kaiUsd(a.month), 'bad', !c.follow], ['As needed', b.month, kaiUsd(b.month), 'good', !!c.follow]]) + kRow('On average', M.mean.toFixed(0) + ' servers') + kRow('A new one', 'needs minutes', 'warm')]; },
  wrong:(c, M)=> ['If a guess is wrong by half', kBars([['As planned', M.gpus, M.gpus + ' GPUs', '', true], ['More people', like(c, {rps:c.rps*1.5}).gpus, like(c, {rps:c.rps*1.5}).gpus + ' GPUs'], ['Long answers', like(c, {out:c.out*1.5}).gpus, like(c, {out:c.out*1.5}).gpus + ' GPUs'], ['More to read', like(c, {inn:c.inn*1.5}).gpus, like(c, {inn:c.inn*1.5}).gpus + ' GPUs']]) + kRow('Measure first', 'what is sent', 'good')],
  sum:(c, M)=> ['On one envelope', kRow('People × ' + EACH + ' ÷ 86,400', kaiPer(M.avg)) + kRow('× ' + c.peak + ' for the evening', kaiPer(M.top)) + kRow('÷ ' + M.can.toFixed(1) + ' for a server', (M.top/M.can).toFixed(1)) + kRow('÷ 0.8 to breathe', M.n + ' servers', 'good') + kRow('In a month', kaiUsd(M.month)) + kRow('For each person', kaiUsd(M.head), 'good')],
};
SD_LIVE['ai-capacity'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:1, thin, legend:[['up', 'questions']], warm:()=> 9000,
  cards:(c, M)=> [{k:'top', t:'At the peak', v:M.top, fmt:v=> (v < 100 ? v.toFixed(0) : kN(v)) + '/s', tone:''}, {k:'gpus', t:'GPUs', v:M.gpus, fmt:kN, tone:''}, {k:'busy', t:'Busy at the peak', v:M.use, fmt:kPct, tone:M.use >= 1 ? 'bad' : M.use > .9 ? 'warm' : 'good'}, {k:'month', t:'In a month', v:M.month, fmt:kaiUsd, tone:''}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'People in a day', folk], ['peak', 'In the evening', v=> v > 1 ? v + ' times as many' : 'like all day'], ['plan', 'Planned for', v=> v==='avg' ? 'the average' : 'the evening'], ['room', 'Room to breathe', v=> v ? 'a fifth' : 'none'], ['inn', 'Tokens to read', kN], ['out', 'Tokens to write', kN], ['model', 'The model', v=> v==='8b' ? '8 billion' : '70 billion'], ['follow', 'GPUs', v=> v ? 'come and go with the day' : 'are there all day']], [['At the peak', M=> M.top, kaiPer, true], ['GPUs', M=> M.gpus, kN, true], ['Busy at the peak', M=> M.use, kPct, true], ['In a month', M=> M.month, kaiUsd, true]]),
  operate:{
    start:{rps:500, peak:3, plan:'avg'}, rps:[50, 2000], rate:'People, in thousands', per:[1, 'thousand'], panels:[['day', 'A day'], ['room', 'Room'], ['model', 'The model'], ['follow', 'At night']],
    segs:[{k:'plan', t:'Planned for', o:[['avg', 'The average'], ['peak', 'The evening']]}, {k:'room', t:'Room to breathe', o:[[0, 'None'], [1, 'A fifth']]}, {k:'inn', t:'Tokens to read', o:[[1500, '1,500'], [6000, '6,000']]}, {k:'model', t:'The model', o:[['8b', '8 billion'], ['70b', '70 billion']]}, {k:'follow', t:'GPUs', o:[[0, 'All day'], [1, 'With the day']]}],
    why(c, M){
      if(M.stuck) return `On average ${kaiPer(M.avg)} come, and for that it is enough. But in the evening it is **${kaiPer(M.top)}**, and ${M.n} server${M.n > 1 ? 's' : ''} can do ${kaiPer(M.can*M.n)}.`;
      if(M.use > .92) return `In the evening the GPUs are **${kPct(M.use)} busy**. If a few more people come, or one server dies, the line starts to grow.`;
      return `${folk(c.rps)} people ask ${kaiPer(M.top)} in the evening. That takes **${M.gpus} GPUs**, ${kaiUsd(M.month)} a month, or ${kaiUsd(M.head)} for each person.`;
    },
    goals:[
      {text:'Get through **the evening** with 500,000 people.', test:(c, M)=> c.rps >= 490 && !M.stuck, win:'Nobody is served by an average.'},
      {text:'Leave some room: **at most 85% busy** at the peak, with 2 million people.', test:(c, M)=> c.rps >= 1960 && !M.stuck && M.use <= .85, win:'Four times the people, four times the GPUs. This sum is honest.'},
      {text:'Bring it **under $140,000** a month, with the same people and model.', test:(c, M)=> c.rps >= 1960 && !M.stuck && M.use <= .85 && M.month < 140000, win:'At four in the morning you need only a few.'},
    ],
  },
};
}
