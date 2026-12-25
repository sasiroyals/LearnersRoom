/* 14-gpu-autoscaling.js: the live chapter "GPU autoscaling". One hour with a launch in it, played five seconds at a time: count, decide, order
   servers, and wait minutes until they have loaded the model. The board shows one moment of that hour. */
import { SD_LIVE } from './13s-story.js';
import { kaiTalk, kaiUsd } from './13u-live-ai.js';
import { kAt, kBars, kDiff, kDots, kKeep, kLoad, kN, kPart, kPct, kRow } from './13u-live-kit.js';
import { AI_GPUS, aiServe } from './70-aisd-0-model.js';
{
const P = 1000, O = 250, DT = 5, END = 60, CALM = 200, UP = 10, FAST = 2, LONG = 30, LOAD = 1e9;   /* tokens in and out; s; minutes; questions a second before and after; the minute it begins, how long it takes to climb, how long it stays; bytes a second from the store into the GPU */
const S0 = aiServe({prompt:P, output:O}), ONE = S0.rps, BOOT = [['Machine', 240], ['Program', 40], ['Model', S0.weights/LOAD], ['Warm up', 30]], COLD = BOOT.reduce((s, b)=> s + b[1], 0), AWAKE = 90, KEEP = .15;   /* s until a new server helps, one that sleeps with all loaded needs; what a sleeping one costs */
/* rps: the launch; auto: the loop decides; n: servers without it; by: how busy (never more than 100%) or how many wait; keep: how busy it wants them; pool: sleeping servers; plan: ordered before the launch; at: minute on the board */
const base = {rps:200, auto:0, n:12, by:'gpu', keep:.7, pool:0, plan:0, at:5};
const come = (c, m)=> m < UP ? CALM : m < UP + FAST ? CALM + (c.rps - CALM)*(m - UP)/FAST : m < UP + FAST + LONG ? c.rps : m < UP + LONG + 3*FAST ? c.rps + (CALM - c.rps)*(m - UP - FAST - LONG)/(2*FAST) : CALM;
const hour = kKeep(c=>{
  const N = END*60/DT, rate = [], up = [], soon = [], line = []; let run = c.auto ? Math.ceil(CALM/ONE/c.keep) : c.n, boot = [], wait = 0, lost = 0, all = 0, sec = 0, low = [], sleep = c.pool;
  for(let i = 0; i < N; i++){
    const s = i*DT, r = come(c, s/60); boot = boot.filter(t=>{ if(t > s) return true; run++; return false; });
    /* a line of at most ten seconds of work forms; whoever comes then is sent away */
    const can = run*ONE; wait += (r - can)*DT; if(wait < 0) wait = 0; const most = can*10; if(wait > most){ lost += wait - most; wait = most; } all += r*DT; sec += (run + boot.length)*DT;
    rate.push(r); up.push(run); soon.push(boot.length); line.push(wait);
    if(c.auto && s % 15===0 && s){
      const busy = Math.min(1, r/can), seen = c.by==='gpu' ? busy*run : (r + wait/60)/ONE; let need = Math.ceil(seen/c.keep - 1e-9); if(c.plan && s >= (UP - COLD/60 - 1)*60 && s < (UP + FAST + 1)*60) need = Math.max(need, Math.ceil(c.rps/ONE/c.keep));
      low.push(need); if(low.length > 20) low.shift(); const have = run + boot.length;
      /* it looks at how busy the running ones are, so it cannot know how many more are needed until they run */
      if(need > have && !(c.by==='gpu' && boot.length)) for(let k = have; k < need; k++){ const warm = sleep > 0; if(warm) sleep--; boot.push(s + (warm ? AWAKE : COLD)); }
      else if(!boot.length){ const to = Math.max(...low); if(to < run && low.length===20) run = to; }
    }
  }
  return {rate, up, soon, line, lost, all, cost:sec/3600*AI_GPUS.h100.usd + c.pool*AI_GPUS.h100.usd*KEEP*END/60};
});
const past = c=> Object.assign({}, c, {at:0});
const solve = kKeep(c=>{
  const D = hour(past(c)), i = Math.min(END*60/DT - 1, Math.round(c.at*60/DT)), r = D.rate[i], n = D.up[i], use = r/(n*ONE), o = {D, i, rate:r, n, soon:D.soon[i], use, busy:use, top:n*ONE, lost:D.lost/D.all, gone:D.lost, cost:D.cost, bad:0};
  let end = 0; for(let k = UP*60/DT; k < D.rate.length; k++) if(D.rate[k] > D.up[k]*ONE) end = (k + 1)*DT - UP*60; o.short = end/60; return use >= 1 ? Object.assign(o, {stuck:true, come:r, out:n*ONE}) : o;
});
const thin = c=> Math.max(1, Math.round(solve(c).rate/6));
function run(c, n, seed, keep = true){ const M = solve(c), z = keep ? thin(c) : 1, B = M.stuck ? S0.batch : 40, w = O*S0.stepAt(B); return kaiTalk({n, rate:M.rate/z, seed, keep, path:['u', 'rt', 'gpu'], read:S0.prefill, write:w, say:5, no:M.stuck ? s=> s.R() < 1 - M.out/M.rate : undefined}); }
const clock = m=> 'minute ' + m;
function scene(c, tight){
  const N = [kPart('u', 'client', 'People', ...kAt(0, 0), {tag:''})], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c);
  N.push(kPart('rt', 'gateway', 'Router', ...kAt(3.3, 0), {tag:''}), kPart('gpu', 'gpu', M.n + ' GPUs', ...kAt(6.6, 0), Object.assign({n:6}, kLoad(M.use)))); E.push(['u', 'rt'], ['rt', 'gpu']);
  if(c.auto){ N.push(kPart('as', 'cron', tight ? 'Counts' : 'Counts, orders', ...kAt(3.4, 2.7), {low:1, small:1, tag:M.soon ? 'ordered ' + M.soon : ''})); E.push(['rt', 'as']); }
  if(M.soon){ N.push(kPart('new', 'gpu', tight ? 'Loading' : 'Loading the model', ...kAt(6.8, 2.7), {n:Math.min(6, M.soon), small:1, low:1, state:'dead', tag:M.soon + ' more'})); E.push(['as', 'new']); }
  else if(c.pool){ N.push(kPart('new', 'gpu', tight ? 'Asleep' : 'Asleep, ready', ...kAt(6.8, 2.7), {n:Math.min(6, c.pool), small:1, low:1, state:'dead', tag:c.pool + ' of them'})); }
  return {nodes:N, edges:E};
}
function plot(c, a, b){
  const D = hour(past(c)), W = 210, H = 84, i0 = a*60/DT, i1 = Math.min(D.rate.length - 1, b*60/DT), at = Math.max(i0, Math.min(i1, c.at*60/DT)); let top = 0; for(let i = i0; i <= i1; i++) top = Math.max(top, D.rate[i], D.up[i]*ONE);
  const x = i=> (4 + (i - i0)/(i1 - i0)*(W - 8)).toFixed(1), y = v=> (H - 4 - v/top/1.04*(H - 10)).toFixed(1); let L = '', U = ''; for(let i = i0; i <= i1; i += 2){ L += (i > i0 ? 'L' : 'M') + x(i) + ' ' + y(D.rate[i]); U += i > i0 ? `H${x(i)}V${y(D.up[i]*ONE)}` : `M${x(i)} ${y(D.up[i]*ONE)}`; }
  return `<svg viewBox="0 0 ${W} ${H + 14}" class="st-plot"><path class="ax" d="M4 4V${H - 4}H${W - 4}"/><path class="l2" d="${U}"/><path class="ln" d="${L}"/><path class="mk" d="M${x(at)} 4V${H - 4}"/><text x="4" y="${H + 11}">${a}</text><text x="${W - 4}" y="${H + 11}" text-anchor="end">${b} min</text></svg><p class="st-key"><i class="ln"></i>come <i class="l2"></i>GPUs can do</p>`;
}
const like = (c, o)=> solve(Object.assign({}, c, o)), usd = v=> '$' + Math.round(v), went = M=> M.gone < 1 ? 'nobody' : kN(M.gone);
const PANELS = {
  hour:(c, M)=> ['One hour', plot(c, 0, END) + kRow('Sent away', went(M), M.gone > 1 ? 'bad' : 'good') + kRow('This hour costs', usd(M.cost))],
  loop:(c, M)=> ['Every fifteen seconds', kRow('There come', kN(M.rate) + '/s') + kRow('One GPU does', ONE.toFixed(1) + '/s') + kRow('It wants them', kPct(c.keep) + ' busy') + `<p class="st-sum"><b>${kN(M.rate)}</b> ÷ <b>${ONE.toFixed(1)}</b> ÷ <b>${c.keep}</b> = <b>${(M.rate/ONE/c.keep).toFixed(1)}</b></p>` + kRow('So it runs', M.n, 'good') + kRow('The hour costs', usd(M.cost), 'good')],
  start:(c, M)=> ['Until a GPU helps', kBars(BOOT.map(([t, s])=> [t, s, Math.round(s) + ' s', s > 100 ? 'bad' : ''])) + kRow('Together', (COLD/60).toFixed(1) + ' min', 'bad') + kRow('The launch climbs in', FAST + ' min') + kRow('Too few for', M.short ? M.short.toFixed(1) + ' min' : 'no time', M.short ? 'bad' : 'good') + kRow('Sent away', went(M), M.gone > 1 ? 'bad' : 'good')],
  look:(c, M)=>{ const a = like(c, {by:'gpu'}), b = like(c, {by:'line'}); return ['What does it look at?', plot(c, 5, 35) + kRow('“100%”', 'and how much more?', c.by==='gpu' ? 'bad' : '') + kBars([['How busy', a.gone, went(a), 'bad', c.by==='gpu'], ['Who comes', b.gone, went(b), 'good', c.by==='line']])]; },
  pool:(c, M)=> ['Sleeping, but ready', plot(c, 5, 35) + kRow('From nothing', (COLD/60).toFixed(1) + ' min', 'bad') + kRow('From sleep', AWAKE/60 + ' min', 'good') + kRow('Asleep, each costs', kPct(KEEP) + ' of a GPU') + kRow('Sent away', went(M), M.gone > 1 ? 'warm' : 'good')],
  plan:(c, M)=> ['It is in the calendar', plot(c, 0, 35) + kRow('Ordered at', `minute ${(UP - COLD/60 - 1).toFixed(0)}`) + kRow('Launch at', 'minute ' + UP) + kRow('Sent away', went(M), M.gone > 1 ? 'bad' : 'good') + kRow('The hour costs', usd(M.cost))],
  keep:(c, M)=> ['How full?', kBars([.5, .7, .9].map(k=>{ const X = like(c, {keep:k}); return [kPct(k) + ' busy', X.cost, usd(X.cost), k===.5 ? 'bad' : '', c.keep===k]; })) + kRow('Some more come at 90%', 'too few', 'bad') + kRow('At 70%', 'enough', 'good') + kRow('A GPU costs', '$6.88 an hour')],
  sum:(c, M)=>{ const a = like(c, {auto:0, n:Math.ceil(c.rps/ONE/.7), pool:0, plan:0}); return ['The whole design', plot(c, 0, END) + kRow('Sent away', went(M), M.gone > 1 ? 'bad' : 'good') + kRow('This hour', usd(M.cost), 'good') + kRow('All GPUs, all hour', usd(a.cost), 'bad')]; },
};
SD_LIVE['gpu-autoscaling'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, slow:1, thin, legend:[['up', 'to a GPU'], ['fail', 'sent away']], warm:()=> 9000,
  cards:(c, M)=> [{k:'rate', t:'In ' + clock(c.at), v:M.rate, fmt:v=> kN(v) + '/s', tone:''}, {k:'n', t:'GPUs that help', v:M.n, fmt:kN, tone:M.stuck ? 'bad' : 'good'}, {k:'gone', t:'Sent away in this hour', v:M.gone, fmt:v=> v < 1 ? 'nobody' : kN(v), tone:M.gone > 1 ? 'bad' : 'good'}, {k:'cost', t:'This hour costs', v:M.cost, fmt:usd, tone:''}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['at', 'The time', clock], ['rps', 'The launch', v=> v > CALM ? kN(v) + '/s' : 'none'], ['auto', 'GPUs are ordered', v=> v ? 'by the loop' : 'by hand'], [c=> c.auto ? null : c.n, 'GPUs all hour', kN], [c=> c.auto ? c.by : null, 'It looks at', v=> v==='gpu' ? 'how busy they are' : 'how many come and wait'], ['pool', 'Asleep and ready', kN], ['plan', 'Before the launch', v=> v ? 'they are ordered' : 'nobody knows'], ['keep', 'It wants them busy', kPct]], [['Sent away', M=> M.gone, v=> v < 1 ? 'nobody' : kN(v), true], ['This hour costs', M=> M.cost, usd, true]]),
  operate:{
    start:{rps:800, auto:1, at:13}, rps:[200, 1500], rate:'The launch', panels:[['hour', 'The hour'], ['start', 'The start'], ['look', 'The signal'], ['keep', 'How full']],
    segs:[{k:'at', t:'Look at', o:[[5, 'Minute 5'], [13, '13'], [30, '30'], [55, '55']]}, {k:'auto', t:'GPUs are ordered', o:[[0, 'By hand, 12'], [1, 'By the loop']]}, {k:'by', t:'It looks at', when:S=> !!S.auto, o:[['gpu', 'How busy'], ['line', 'Who comes']]}, {k:'pool', t:'Asleep and ready', when:S=> !!S.auto, o:[[0, 'None'], [20, '20'], [40, '40']]}, {k:'plan', t:'Before the launch', when:S=> !!S.auto, o:[[0, 'Nobody knows'], [1, 'Order them']]}, {k:'keep', t:'It wants them', when:S=> !!S.auto, o:[[.5, '50% busy'], [.7, '70%'], [.9, '90%']]}],
    why(c, M){
      const e = M.gone > 1 ? ` In this hour **${kN(M.gone)}** are sent away.` : ' Nobody is sent away in this hour.';
      if(M.stuck) return `In ${clock(c.at)}, **${kN(M.rate)}** a second come, and ${M.n} GPUs can do ${kN(M.top)}. ${M.soon ? `${M.soon} more have been ordered, but they are still loading the model.` : c.auto ? 'The loop has not ordered more yet.' : 'Nobody orders more.'}${e}`;
      return `In ${clock(c.at)}, ${kN(M.rate)} a second come, and ${M.n} GPUs are **${kPct(M.use)} busy**. The hour costs **${usd(M.cost)}**.${e}`;
    },
    goals:[
      {text:'Face the launch with a **better signal**: under 150,000 sent away.', test:(c, M)=> c.rps >= 780 && c.auto && !c.plan && M.gone < 150000 && !c.pool, win:'“100% busy” does not say how much is missing. The people do.'},
      {text:'Under **30,000**, and the launch is still a surprise.', test:(c, M)=> c.rps >= 780 && c.auto && !c.plan && M.gone < 30000, win:'Sleeping GPUs have the model loaded already.'},
      {text:'Send **nobody** away, for under $300 this hour.', test:(c, M)=> c.rps >= 780 && c.auto && M.gone < 1 && M.cost < 300, win:'The quickest start is the one that began before.'},
    ],
  },
};
}
