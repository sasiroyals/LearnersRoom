/* 14-capacity.js: the live chapter "Capacity". One kind of worker (a clerk at a desk), a rate and a time for each
   booking: how many are busy, how long the line gets near the top, and how much room to keep. */
import { SD_LIVE } from './13s-story.js';
import { kBars, kBusyCard, kBusyOut, kCurve, kDiff, kDots, kGrow, kKeep, kLoad, kMs, kN, kPart, kPct, kPlay, kRow, kSpots, kStats } from './13u-live-kit.js';
{
const RTT = 40, DESK = 8, COST = 90;
/* rps bookings a second, S ms each, n servers of DESK workers, split: every server has its own line, even: every booking
   takes the same time, down: broken servers */
const base = {rps:10, S:200, n:1, down:0, split:0, even:0};
const W = c=> Math.max(0, c.n - c.down)*DESK, capOf = c=> W(c)*1000/c.S;
function run(c, n, seed, keep = true){
  let S;
  return kPlay({n, rate:c.rps, seed, keep, setup(s){ const up = c.n - c.down; S = c.split && up > 1 ? Array.from({length:up}, (_, i)=> s.st('s' + i, DESK)) : [s.st('all', W(c), {idle:Array.from({length:W(c)}, (_, i)=> (i % up)*DESK + Math.floor(i/up))})]; },
    *make(r, s){ const lb = c.n > 1, x = S[Math.floor(s.R()*S.length)], ms = c.even ? c.S : s.exp(c.S), from = lb ? 'lb' : 'u';
      yield ['go', 'u', lb ? 'lb' : 's0', RTT/2]; if(!W(c)){ r.bad = 1; yield ['back', 'u', lb ? 'lb' : 's0', RTT/2, 'fail']; return; }
      yield ['in', x, ms, from]; if(lb){ yield ['back', 'lb', x.id==='all' ? 's' + Math.floor(r.w/DESK) : x.id, 2.4]; yield ['back', 'u', 'lb', RTT/2 - 2.4]; } else yield ['back', 'u', 's0', RTT/2]; }});
}
const solve = kKeep(c=>{
  const cap = capOf(c), busy = cap ? c.rps/cap : Infinity, o = {cap, busy, inUse:c.rps*c.S/1000, seats:W(c), cost:c.n*COST};
  if(busy >= 1) return Object.assign(o, {stuck:true, out:cap, bad:cap ? 0 : 1});
  const M = kStats(run(c, 24000, 7, false), c.rps); return Object.assign(M, o, {inside:c.rps*(M.avg - RTT)/1000});
});
/* one shared line is one station: its line stands at the balancer and each worker belongs to a server */
function dots(c, sc, q, t, put, wait, work){
  if(c.off) return {now:0, queue:0, rows:0};
  const up = Math.max(1, c.n - c.down), n = {};
  const seen = kDots(c, sc, q, t, (a, b, f, cls, w)=> b==='all' ? put(a, 's' + Math.floor(w/DESK), f, cls) : put(a, b, f, cls), (id, from, k)=> id==='all' ? wait(c.n > 1 ? 'lb' : 's0', 'u', k) : wait(id, from, k), ()=>{});
  for(let i = q.lo || 0; i < q.length && q[i].t0 <= t; i++) for(const l of q[i].leg) if(l[0]===2 && t >= l[3] && t < l[4]){ const id = l[1]==='all' ? 's' + Math.floor(l[6]/DESK) : l[1]; n[id] = (n[id] || 0) + 1; }
  for(let i = 0; i < up; i++) work('s' + i, n['s' + i] || 0);
  return seen;
}
function scene(c, tight){
  const N = [kPart('u', 'client', tight ? 'Buyers' : 'Travellers booking', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E};
  const M = solve(c), L = kLoad(M.busy), lb = c.n > 1; if(lb){ N.push(kPart('lb', 'lb', c.split ? 'Splitter' : tight ? 'One line' : 'One shared line', 2.9, 0)); E.push(['u', 'lb']); }
  kSpots(c.n).forEach(([dx, y], i)=>{ const dead = i >= c.n - c.down; N.push(kPart('s' + i, 'app', c.n===1 ? 'Booking server' : 'Server ' + (i + 1), (lb ? 5.9 : 3.6) + dx, y, dead ? {n:1, down:1, state:'dead', tag:'Down'} : Object.assign({pips:DESK}, L, c.n > 3 && M.busy < 1 ? {tag:''} : {}))); E.push([lb ? 'lb' : 'u', 's' + i]); });
  return {nodes:N, edges:E};
}
const curve = kKeep(c=> [.2, .4, .5, .6, .7, .8, .85, .9, .94, .97].map(u=> [u*100, solve(Object.assign({}, c, {rps:u*capOf(c)})).wait]));
const PANELS = {
  little:(c, M)=> ["Little's law", `<p class="st-sum"><b>${kN(c.rps)}</b> a second × <b>${(c.S/1000).toFixed(1)} s</b> each</p>` + kRow('Workers busy, on average', M.inUse % 1 ? M.inUse.toFixed(1) : M.inUse, 'good') + kRow('Workers there are', M.seats) + `<div class="st-row"><span>Bookings on the board now</span><b data-live="now">–</b></div>`],
  grow:(c, M)=> ['If it stays like this', kGrow(c.rps, M.cap)],
  knee:(c, M)=> ['Average wait against how busy', kCurve(curve(Object.assign({}, c, {rps:0})), [Math.min(97, M.busy*100), M.stuck ? 1e9 : M.wait], '20% busy', '97% busy', M.busy >= .85) + kRow(kPct(M.busy) + ' busy', M.stuck ? 'no limit' : kMs(M.wait) + ' in line', M.busy >= .85 ? 'bad' : '')],
  tail:(c, M)=> ['What it does to people', kRow('Half are done in', kMs(M.p50)) + kRow('1 in 20 waits over', kMs(M.p95), 'warm') + kRow('1 in 100 waits over', kMs(M.p99), 'bad')],
  lines:c=> ['Average wait, same servers', kBars([[0, 'One line'], [1, 'Own lines']].map(([k, t])=>{ const M = solve(Object.assign({}, c, {split:k})); return [t, M.wait, kMs(M.wait), '', k===c.split]; }))],
  even:c=> ['Average wait, same traffic', kBars([[0, 'Mixed work'], [1, 'Equal work']].map(([k, t])=>{ const M = solve(Object.assign({}, c, {even:k})); return [t, M.stuck ? Infinity : M.wait, M.stuck ? 'no limit' : kMs(M.wait), '', k===c.even]; }))],
  plan:(c, M)=>{ const need = Math.ceil(c.rps*c.S/1000/DESK/.7); return ['The plan, in three lines', kRow('Busy workers', `${kN(c.rps)} × ${c.S/1000} = ${kN(M.inUse)}`) + kRow('Kept to 70% busy', kN(M.inUse/.7) + ' workers') + kRow(`Servers of ${DESK}`, need) + kRow('Plus one to lose', need + 1, 'good')]; },
  price:c=> ['Servers against the wait', kBars([-1, 0, 1, 2].map(d=>{ const n = Math.max(1, c.n + d), M = solve(Object.assign({}, c, {n, down:0})); return [`${n} · $${n*COST}`, M.stuck ? Infinity : M.wait, M.stuck ? 'no limit' : kMs(M.wait), M.stuck ? 'bad' : '', d===0]; }))],
  sum:(c, M)=> ['The whole plan', kRow('Bookings', kN(c.rps) + '/s', 'good') + kRow('Busy at the peak', kPct(M.busy)) + kRow('With one down', kPct(c.rps/((c.n - 1)*DESK*1000/c.S))) + kRow('Price', '$' + kN(c.n*COST) + ' a month')],
};
SD_LIVE.capacity = {
  base, solve, run, scene, dots, panels:PANELS, slow:10, warm:()=> 2500,
  cards:(c, M)=> [{k:'use', t:'Workers busy', v:Math.min(M.inUse, M.seats), fmt:v=> `${v < 10 && v % 1 > .05 ? v.toFixed(1) : Math.round(v)} of ${M.seats}`, tone:M.busy >= .9 ? 'bad' : M.busy >= .75 ? 'warm' : 'good'},
    {k:'wait', t:'Average wait in line', v:M.stuck ? NaN : M.wait, fmt:v=> isFinite(v) ? kMs(v) : 'no limit', tone:M.stuck || M.wait > c.S ? 'bad' : ''}, {k:'p99', t:M.stuck ? 'A new booking waits' : 'Slowest 1% over', v:M.stuck ? NaN : M.p99, fmt:v=> isFinite(v) ? kMs(v) : '…', tone:M.stuck ? 'bad' : ''}, kBusyCard(M.busy, 'Utilisation')],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Bookings', v=> kN(v) + '/s'], ['S', 'Time for each', kMs], [c=> c.n - c.down, 'Servers working'], ['split', 'Lines', v=> v ? 'one per server' : 'one shared'], ['even', 'Time varies', v=> v ? 'no' : 'yes']], [['Workers busy', M=> Math.min(M.inUse, M.seats), v=> v.toFixed(v < 10 ? 1 : 0)], kBusyOut, ['Average wait', M=> M.stuck ? Infinity : M.wait, v=> v===Infinity ? 'no limit' : kMs(v), true]]),
  operate:{
    start:{rps:20, S:200, n:1}, rps:[5, 400], rate:'Bookings', counts:[{k:'n', t:'Servers of 8 workers', most:8, down:'down'}],
    segs:[{k:'S', t:'Time for each booking', o:[[100, '100 ms'], [200, '200 ms'], [500, '500 ms']]}, {k:'split', t:'Lines', when:S=> S.n > 1, o:[[0, 'One shared'], [1, 'One per server']]}, {k:'even', t:'Every booking takes', o:[[0, 'Its own time'], [1, 'The same time']]}],
    panels:[['little', "Little's law"], ['knee', 'The knee'], ['price', 'Price']],
    why(c, M){
      if(!M.seats) return 'No server is working, so every booking fails. Bring one back.';
      if(M.stuck) return `**${kN(c.rps)}** bookings × ${c.S/1000} s need **${kN(M.inUse)}** workers and there are ${M.seats}. The missing ones become a line that never ends.`;
      if(M.busy >= .85) return `On average ${M.inUse.toFixed(0)} of ${M.seats} workers are busy, which sounds fine. But a free one is rare, so every small burst becomes a line: **${kMs(M.wait)}** on average and ${kMs(M.p99)} for the unlucky.`;
      if(c.split && c.n > 1) return `Each server has its own line. A booking can wait at one server while another has free workers. The average wait is **${kMs(M.wait)}**; with one shared line it would be ${kMs(solve(Object.assign({}, c, {split:0})).wait)}.`;
      return `${kN(c.rps)} a second × ${c.S/1000} s keeps **${M.inUse.toFixed(1)}** workers busy out of ${M.seats}. With ${kPct(1 - M.busy)} free, a new booking almost always finds one, so the average wait is only ${kMs(M.wait)}.`;
    },
    goals:[
      {text:'Keep **exactly 16 workers** busy on average, on as many servers as you need, without a line that grows.', test:(c, M)=> Math.abs(M.inUse - 16) < .7 && !M.stuck, win:'Rate × time. Halving the time frees as many workers as halving the traffic.'},
      {text:'Push one or more servers to between **90% and 99%** busy and watch the wait.', test:(c, M)=> M.busy >= .9 && M.busy < .995 && !M.stuck, win:'The last few percent cost more waiting than all the percent before them.'},
      {text:'Serve **100** a second at 200 ms with an average wait under **10 ms**, and survive **one server down**.', test:(c, M)=> c.rps >= 100 && c.S===200 && c.down > 0 && !M.stuck && M.wait < 10, win:'That is a capacity plan: the peak, room below the knee, and one to lose.'}],
  },
};
}
