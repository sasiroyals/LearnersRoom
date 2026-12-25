/* 14-ai-cost.js: the live chapter "Cost per request". Pay for each answer, or for GPUs that stand there day and night? What a GPU can do comes from
   aiServe. The prices of the provider are examples, not anybody's price list. */
import { SD_LIVE } from './13s-story.js';
import { kaiLoad, kaiPer, kaiSec, kaiTalk, kaiUsd } from './13u-live-ai.js';
import { kAt, kBars, kCurve, kDiff, kDots, kKeep, kLoad, kN, kPart, kPct, kRow } from './13u-live-kit.js';
import { aiServe } from './70-aisd-0-model.js';
{
const P = 1000, O = 250, PRICE = {low:[.15, .6], mid:[1, 4]}, WAVE = 3, FULL = .7, THERE = .3;   /* tokens in and out; $ for a million tokens in and out (examples); the busiest hour against the average; how full GPUs may get then; s that the provider needs longer (assumed) */
const S8 = aiServe({prompt:P, output:O}), DAY = S8.usdHour*24;
/* rps questions a second, on average over the day; way: 'api', 'own', 'mix'; price: what the provider takes; n: own GPUs; burst: today ten times as many come */
const base = {rps:.12, way:'api', price:'mid', n:2, burst:0};
const solve = kKeep(c=>{
  const one = (P*PRICE[c.price][0] + O*PRICE[c.price][1])/1e6, day = c.rps*86400, now = c.rps*(c.burst ? 10 : 1), top = c.n*S8.rps, own = c.way==='api' ? 0 : c.way==='own' ? now : Math.min(now, top*FULL), out = now - own, L = kaiLoad({rps:Math.max(1e-6, own), n:c.n, prompt:P, output:O});
  const need = Math.max(2, Math.ceil(c.rps*WAVE/S8.rps/FULL)), gpus = c.way==='api' ? 0 : c.n*DAY, calls = out*86400*one, usd = gpus + calls, all = now*86400;
  const o = {one, day, now, own, out, L, use:c.way==='api' ? 0 : L.use, busy:c.way==='api' ? 0 : L.use, need, gpus, calls, usd, each:usd/Math.min(all, c.way==='own' ? top*86400 : Infinity), self:need*DAY/day, even:crossing(one), first:c.way==='api' ? THERE : L.first, bad:0};
  return c.way==='own' && L.use >= 1 ? Object.assign(o, {stuck:true, come:now, out:top, first:NaN}) : o;
});
/* from how many answers a day own GPUs cost less than the provider: with n of them the bill is fixed, but n has to be enough for the busiest hour, too */
function crossing(one){ for(let n = 2; n < 400; n++){ const d = n*DAY/one; if(d <= n*S8.rps*FULL/WAVE*86400) return d; } return Infinity; }
const thin = c=> Math.max(1, Math.round(c.rps*(c.burst ? 10 : 1)/5));
function run(c, n, seed, keep = true){
  const M = solve(c), z = keep ? thin(c) : 1, g = M.L.stuck ? S8.gen : M.L.gen; return kaiTalk({n, rate:Math.max(.3, M.now/z), seed, keep, even:M.now < 1, say:4, seats:{gpu:M.stuck ? Math.max(4, Math.round(S8.batch*c.n/z)) : 1e6, api:1e6},
    path:(s, r)=>{ r.api = s.R() < M.out/M.now && c.way!=='own'; return ['u', 'app', r.api ? 'api' : 'gpu']; }, read:(s, r)=> r.api ? THERE : S8.prefill, write:(s, r)=> r.api ? 1.6 : g - S8.prefill});
}
function scene(c, tight){
  const N = [kPart('u', 'client', 'People', ...kAt(0, 0), {tag:c.burst ? 'ten times as many' : '', state:c.burst ? 'warm' : 'ok'})], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c), two = c.way==='mix';
  N.push(kPart('app', 'app', tight ? 'Service' : 'Your service', ...kAt(3.2, 0))); E.push(['u', 'app']);
  if(c.way!=='api'){ N.push(kPart('gpu', 'gpu', c.n + ' own GPUs', ...kAt(6.7, two ? -1.5 : 0), Object.assign({n:Math.min(4, c.n)}, kLoad(M.use)))); E.push(['app', 'gpu']); }
  if(c.way!=='own'){ N.push(kPart('api', 'ext', 'A provider', ...kAt(6.7, two ? 1.7 : 0), {tag:two ? kPct(M.out/M.now) + ' go there' : 'pay for each', low:two ? 1 : 0})); E.push(['app', 'api']); }
  return {nodes:N, edges:E};
}
const like = (c, o)=> solve(Object.assign({}, c, o)), cent = v=> v >= .01 ? (v*100).toFixed(1) + ' ¢' : (v*100).toFixed(2) + ' ¢', mil = v=> v >= 1e6 ? (v/1e6).toFixed(1).replace(/\.0$/, '') + 'M' : kN(v);
const PANELS = {
  api:(c, M)=> ['Pay for each answer', kRow('1,000 tokens in', cent(P*PRICE[c.price][0]/1e6)) + kRow('250 tokens out', cent(O*PRICE[c.price][1]/1e6)) + kRow('One answer', cent(M.one)) + kRow('Answers in a day', mil(M.day)) + kRow('In a day', kaiUsd(M.day*M.one), 'good') + kRow('Nobody asks?', '$0', 'good')],
  own:(c, M)=> ['Two GPUs of your own', kRow('One costs', '$6.88 an hour') + kRow('Why two?', 'one may fail') + kRow('In a day', kaiUsd(M.gpus), 'bad') + kRow('Answers in a day', mil(M.day)) + kBars([['A provider', M.one, cent(M.one), 'good'], ['Your own', M.each, cent(M.each), 'bad']]) + kRow('They are', kPct(M.use) + ' busy', 'bad')],
  idle:(c, M)=> ['What you pay for', kBars([['They write', M.use, kPct(M.use), 'good'], ['They wait', 1 - M.use, kPct(1 - M.use), 'bad']]) + kRow('Two GPUs could do', mil(2*S8.rps*86400) + ' a day') + kRow('You need', mil(M.day)) + kRow('The day’s work takes', kaiSec(M.day/S8.rps)) + kRow('The rest', 'is rent', 'warm')],
  many:(c, M)=>{ const a = M.day*M.one; return ['Side by side', kBars([['A provider', a, kaiUsd(a), 'bad', c.way==='api'], ['Your own', M.need*DAY, kaiUsd(M.need*DAY), 'good', c.way==='own']]) + kRow('Shown', 'in a day') + kRow('GPUs for the peak', String(M.need)) + kRow('They are', kPct(M.day/86400/(M.need*S8.rps)) + ' busy', 'good') + kRow('One answer', cent(M.need*DAY/M.day), 'good')]; },
  cross:(c, M)=> ['Where do they cross?', kCurve(Array.from({length:40}, (_, i)=>{ const d = 4e4 + i*1.2e4; return [d, Math.max(2, Math.ceil(d/86400*WAVE/S8.rps/FULL))*DAY/d/.002]; }), [like(c, {price:'mid'}).even, 1], '40,000 a day', '500,000') + kRow('The line', 'own ÷ provider') + kRow('The dot', 'the same price') + kRow('Your GPUs', kaiUsd(2*DAY) + ' a day') + kRow('÷ one answer', cent(M.one)) + kRow('= from', mil(Math.round(M.even/1000)*1000) + ' a day', 'good')],
  burst:(c, M)=> ['Ten times as many', kRow('Usually', Math.round(c.rps) + '/s') + kRow('Today', Math.round(M.now) + '/s', 'bad') + kRow('Your GPUs do', Math.round(c.n*S8.rps) + '/s', M.stuck ? 'bad' : '') + kRow('For today', Math.ceil(c.rps*10/S8.rps/FULL) + ' GPUs') + kRow('New ones take', 'minutes, or days', 'warm') + kRow('And tomorrow', 'they stand idle', 'warm')],
  mix:(c, M)=> ['Own GPUs, and help', kBars([['Your own', M.own, Math.round(M.own) + '/s', 'good'], ['A provider', M.out, Math.round(M.out) + '/s', 'warm']]) + kRow('First token', kaiSec(M.L.first), 'good') + kRow('A day like today', kaiUsd(M.usd)) + kRow('A usual day', kaiUsd(like(c, {burst:0}).usd), 'good') + kRow('Is it the same model?', 'better be', 'warm')],
  price:(c, M)=>{ const a = like(c, {price:'mid'}), b = like(c, {price:'low'}); return ['A cheaper provider', kBars([['$1 and $4', a.one, cent(a.one), '', c.price==='mid'], ['$0.15, $0.60', b.one, cent(b.one), 'good', c.price==='low']]) + kRow('For a million tokens', 'in and out') + kRow('Own ones paid', `from ${mil(Math.round(a.even/1000)*1000)} a day`) + kRow('And now', isFinite(b.even) ? `from ${mil(Math.round(b.even/1e4)*1e4)} a day` : 'never', 'bad') + kRow('Work it out again', 'twice a year', 'good')]; },
  hidden:(c, M)=> ['What is not on the bill', kRow('Your own', 'someone on call', 'warm') + kRow('', 'your data at home', 'good') + kRow('', 'a model of your own', 'good') + kRow('A provider', 'no work for you', 'good') + kRow('', 'the newest model', 'good') + kRow('', 'its price can change', 'warm')],
  sum:(c, M)=> ['The whole design', kRow('Answers in a day', mil(M.day)) + kRow('Own GPUs', `${c.n}, ${kPct(M.use)} busy`, 'good') + kRow('In a day', kaiUsd(M.usd), 'good') + kRow('One answer', cent(M.each), 'good') + kRow('At a provider', cent(M.one)) + kRow('Too many?', 'to the provider', 'good')],
};
SD_LIVE['ai-cost'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:1, thin, legend:[['up', 'to the model']], warm:()=> 9000,
  cards:(c, M)=> [{k:'day', t:'Answers in a day', v:M.now*86400, fmt:mil, tone:''}, {k:'usd', t:'All in a day', v:M.usd, fmt:kaiUsd, tone:''}, {k:'each', t:'One answer costs', v:M.each, fmt:cent, tone:M.each > .01 ? 'bad' : M.each < .0011 ? 'good' : ''}, {k:'busy', t:'Own GPUs', v:M.use, fmt:v=> c.way==='api' ? 'none' : kPct(v) + ' busy', tone:c.way==='api' ? '' : M.use >= 1 || M.use < .05 ? 'bad' : 'good'}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Answers in a day', v=> mil(v*86400)], ['way', 'You', v=> ({api:'pay a provider', own:'have your own GPUs', mix:'have both'})[v]], ['price', 'The provider takes', v=> v==='mid' ? '$1 and $4' : '$0.15 and $0.60'], ['n', 'Own GPUs', kN], ['burst', 'Today', v=> v ? 'ten times as many come' : 'is a usual day']], [['One answer costs', M=> M.each, cent, true], ['All in a day', M=> M.usd, kaiUsd, true], ['First token', M=> M.stuck ? null : M.first, kaiSec, true]]),
  operate:{
    start:{rps:1}, rps:[1, 200], rate:'Questions', panels:[['many', 'Side by side'], ['cross', 'The crossing'], ['burst', 'A wild day'], ['price', 'The price']],
    counts:[{k:'n', t:'Own GPUs', least:2, most:20, when:S=> S.way!=='api'}],
    segs:[{k:'way', t:'You', o:[['api', 'Pay a provider'], ['own', 'Have your own'], ['mix', 'Have both']]}, {k:'price', t:'A million tokens', o:[['low', '$0.15 and $0.60'], ['mid', '$1 and $4']]}, {k:'burst', t:'Today', o:[[0, 'A usual day'], [1, 'Ten times more']]}],
    why(c, M){
      if(M.stuck) return `${kaiPer(M.now)} come, and your ${c.n} GPUs do ${kaiPer(c.n*S8.rps)}. **People wait**, and new GPUs are not there in a minute.`;
      if(c.way==='api') return `You pay ${cent(M.one)} for each answer, however many there are. ${mil(M.now*86400)} a day are **${kaiUsd(M.usd)}**. ${isFinite(M.even) ? `Your own GPUs would pay from ${mil(Math.round(M.even/1000)*1000)} a day` : 'At this price your own GPUs would never be cheaper'}.`;
      if(M.out > 1e-6) return `Your ${c.n} GPUs take what they can do well, and **${kPct(M.out/M.now)}** go to the provider. Nobody waits.`;
      return `${c.n} GPUs cost ${kaiUsd(M.gpus)} a day, busy or not. They are **${kPct(M.use)}** busy, so one answer costs ${cent(M.each)}, against ${cent(M.one)} at the provider.`;
    },
    goals:[
      {text:'Get one answer **under 0.1 ¢** with the provider at **$1 and $4**.', test:(c, M)=> M.each < .001 && c.price==='mid' && !M.stuck, win:'Own GPUs are cheap when they have something to do.'},
      {text:'**Ten times as many** come today. Let nobody wait, with at most **6 GPUs**.', test:(c, M)=> c.burst && c.rps >= 9.8 && !M.stuck && c.n <= 6 && c.way==='mix', win:'Buy for every day, rent for the wild ones.'},
      {text:'A usual day with **50 a second**, one answer **under 0.05 ¢**.', test:(c, M)=> !c.burst && c.rps >= 49 && c.rps < 60 && M.each < .0005 && !M.stuck, win:'Few GPUs, and all of them busy.'},
    ],
  },
};
}
