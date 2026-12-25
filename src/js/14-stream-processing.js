/* 14-stream-processing.js: the live chapter "Stream processing". A taxi app counts rides in every ten seconds. Phones in tunnels
   send late. Each event is put into its window by the rule that is set, and the counts are compared with the truth. */
import { SD_LIVE } from './13s-story.js';
import { kAt, kBars, kDiff, kDots, kKeep, kMs, kN, kPart, kPct, kPlay, kRow } from './13u-live-kit.js';
{
const WIN = 10000, SOON = 200, LATE = 9000, SHARE = .2, SAVE = 5000, SPAN = 12;
/* by: a ride is counted when it arrives, or when it started; wait: ms a window stays open after its end; tunnel: a fifth of the phones
   have no signal for a while; fix: late rides still correct a result; crash: the counter dies once a minute; snap: it saves its
   counts every five seconds and reads on from there */
const base = {rps:30, by:'arrival', tunnel:0, wait:0, fix:0, crash:0, snap:0};
function run(c, n, seed, keep = true){
  const out = kPlay({n, rate:c.rps, seed, keep, look:250, setup(s){ if(keep) for(let k = 1; k < 40; k++) s.at(k*WIN + c.wait, ()=> s.side(function*(){ yield ['go', 'cnt', 'board', 400, 'cdc']; })); if(keep && c.snap) for(let k = 1; k < 80; k++) s.at(k*SAVE, ()=> s.side(function*(){ yield ['go', 'cnt', 'snap', 300, 'ask']; })); },
    *make(r, s){ const d = SOON*(.5 + s.R()) + (c.tunnel && s.R() < SHARE ? s.exp(LATE) : 0); r.start = r.t0; yield Math.max(0, d - 200); r.arr = r.t0 + d; const f = fate(c, r); yield ['go', 'u', 'log', 200, 'req']; yield ['go', 'log', 'cnt', 200, f.in===f.true ? 'up' : 'fail']; }}); return out;
}
/* where a ride is counted: the number of its window, or -1 for nowhere; `late` is for one that only a correction brings in */
function fate(c, r){
  const t = Math.floor(r.start/WIN), a = Math.floor(r.arr/WIN), out = {true:t, in:t, late:false}; if(c.by==='arrival') out.in = a; else if(r.arr > (t + 1)*WIN + c.wait){ out.late = true; if(!c.fix) out.in = -1; }
  /* a crash in the middle of every sixth window: what the counter had in its head is gone, unless it was saved and the rest is read again */
  if(c.crash && !c.snap && out.in >= 0){ const k = out.in - out.in % 6 + 3, at = (k + .8)*WIN; if(out.in===k && r.arr < at) out.in = -1; } return out;
}
const solve = kKeep(c=>{
  const q = run(c, Math.round(c.rps*SPAN*WIN/1000*2), 7, false).filter(r=> !r.bg && r.arr), last = Math.floor(q[q.length - 1].start/WIN) - 3, T = {}, G = {}; let late = 0, n = 0;
  q.forEach(r=>{ const f = fate(c, r); if(f.true < last){ T[f.true] = (T[f.true] || 0) + 1; n++; if(f.late) late++; } if(f.in >= 0) G[f.in] = (G[f.in] || 0) + 1; });
  const W = Array.from({length:last}, (_, i)=> [T[i] || 0, G[i] || 0]).slice(c.by==='arrival' && c.tunnel ? 1 : 0), all = W.reduce((s, w)=> s + w[0], 0), wrong = W.reduce((s, w)=> s + Math.abs(w[0] - w[1]), 0)/all; let placed = 0; q.forEach(r=>{ const f = fate(c, r); if(f.true < last && f.in!==f.true) placed++; });
  return {W, wrong, placed:placed/n, late:late/n, ready:c.by==='arrival' ? 0 : c.wait, open:c.by==='arrival' ? 1 : 1 + Math.ceil(c.wait/WIN), bad:0, p50:0, p99:0, out:c.rps};
});
function scene(c, tight){
  const N = [kPart('u', 'client', tight ? 'Phones' : 'Riders’ phones', 0, 0)], E = []; if(c.off) return {nodes:N, edges:E}; const M = solve(c);
  N.push(kPart('log', 'kafka', tight ? 'Rides' : 'Stream of rides', 3.1, 0), kPart('cnt', 'stream', 'Counter', 6.2, 0, c.crash ? {state:c.snap ? 'ok' : 'hot', tag:tight ? '' : 'Dies once a minute'} : {tag:tight ? '' : `${M.open} window${M.open > 1 ? 's' : ''} open`}), kPart('board', 'dwh', tight ? 'Prices' : 'Rides in 10 s', 9.1, 0)); E.push(['u', 'log'], ['log', 'cnt'], ['cnt', 'board']);
  if(c.snap){ N.push(kPart('snap', 'blob', tight ? 'Saved' : 'Saved counts', ...kAt(4.6, .7), {small:1})); E.push(['cnt', 'snap', 'dash']); } return {nodes:N, edges:E};
}
const like = (c, o)=> solve(Object.assign({}, c, o)), sec = v=> v ? v/1000 + ' s' : 'at once';
/* six windows: what really happened, and what was counted */
function pairs(M, from = 0){ const P = M.W.slice(from, from + 6), top = Math.max(...P.flat(), 1)*1.08, H = 72; return `<svg viewBox="0 0 210 ${H + 14}" class="st-plot">${P.map(([t, g], i)=>{ const x = 6 + i*34, off = Math.abs(t - g) > .06*t; return `<rect class="soft" x="${x}" y="${(H - t/top*H).toFixed(1)}" width="12" height="${(t/top*H).toFixed(1)}"/><rect class="${off ? 'bad' : ''}" x="${x + 13}" y="${(H - g/top*H).toFixed(1)}" width="12" height="${(g/top*H).toFixed(1)}"/><text x="${x + 12}" y="${H + 12}" text-anchor="middle">${i*10}s</text>`; }).join('')}</svg><p class="st-key"><i class="soft"></i>really <i></i>counted</p>`; }
const PANELS = {
  count:(c, M)=> ['Rides in each ten seconds', pairs(M) + kRow('In the wrong place', kPct(M.placed), M.placed > .03 ? 'bad' : 'good') + kRow('Result ready', sec(M.ready))],
  one:(c)=> ['One ride in a tunnel', kRow('It started', '12:00:07') + kRow('It arrives', '12:00:24') + kRow('Counted in', c.by==='arrival' ? '12:00:20' : '12:00:00', c.by==='arrival' ? 'bad' : 'good') + kRow('It belongs to', '12:00:00') + kRow('The ride itself says', 'when it started')],
  wait:(c)=> ['How long to wait?', kBars([0, 5000, 20000, 60000].map(v=>{ const X = like(c, {by:'event', wait:v, fix:0, crash:0}); return [sec(v), X.late, kPct(X.late) + ' too late', X.late > .03 ? 'bad' : 'good', v===c.wait]; })) + kRow('Windows open at once', solve(c).open) + kRow('Price known after', sec(c.wait))],
  fix:(c, M)=> ['First quick, then right', kRow('12:00:00, first', like(c, {fix:0}).W[0][1] + ' rides') + kRow('12:00:00, corrected', M.W[0][1] + ' rides', 'good') + kRow('There really were', M.W[0][0]) + kRow('First result', sec(c.wait)) + kRow('Came after it', kPct(M.late)) + kRow('Still wrong', kPct(M.placed), M.placed > .01 ? 'bad' : 'good')],
  crash:(c, M)=> ['The counter dies at 0:38', pairs(M, 0) + (c.snap ? kRow('Saved every', '5 s') + kRow('Then read again', 'from that place', 'good') : kRow('What it had counted', 'was in its memory', 'bad'))],
  sum:(c, M)=> ['The whole design', kRow('Counted by', 'when it started') + kRow('First result', sec(c.wait)) + kRow('In the wrong place', kPct(M.placed), 'good') + kRow('After a crash', 'reads on') + kRow('Windows open', M.open)],
};
SD_LIVE['stream-processing'] = {
  base, solve, run, scene, dots:kDots, panels:PANELS, legend:[['up', 'counted right'], ['fail', 'counted wrong'], ['cdc', 'a result']], slow:.5,
  cards:(c, M)=> [{k:'wrong', t:'In the wrong place', v:M.placed, fmt:kPct, tone:M.placed > .03 ? 'bad' : 'good'}, {k:'ready', t:'First result', v:M.ready, fmt:sec, tone:M.ready > 10000 ? 'warm' : 'good'}, {k:'late', t:'Came too late', v:M.late, fmt:kPct, tone:M.late > .03 && !c.fix ? 'bad' : 'good'}, {k:'open', t:'Windows open', v:M.open, fmt:v=> String(Math.round(v)), tone:M.open > 4 ? 'warm' : ''}],
  diff:(a, A, b, B)=> kDiff(a, A, b, B, [['rps', 'Rides', v=> kN(v) + '/s'], ['tunnel', 'Phones in tunnels', v=> v ? '1 in 5' : 'none'], ['by', 'A ride counts', v=> v==='arrival' ? 'when it arrives' : 'when it started'], [c=> c.by==='event' ? c.wait : null, 'A window waits', sec], ['fix', 'Late rides', v=> v ? 'correct the result' : 'are dropped'], ['crash', 'The counter', v=> v ? 'dies once a minute' : 'runs'], ['snap', 'Its counts', v=> v ? 'are saved' : 'are in memory only']], [['In the wrong place', M=> M.placed, kPct, true], ['Windows open', M=> M.open, String, true]]),
  operate:{
    start:{tunnel:1}, rps:[5, 60], rate:'Rides', panels:[['count', 'The counts'], ['wait', 'How long to wait'], ['crash', 'The crash']],
    segs:[{k:'by', t:'A ride counts', o:[['arrival', 'When it arrives'], ['event', 'When it started']]}, {k:'wait', t:'A window waits', when:S=> S.by==='event', o:[[0, 'Not at all'], [5000, '5 s'], [20000, '20 s'], [60000, '60 s']]}, {k:'fix', t:'Late rides', when:S=> S.by==='event', o:[[0, 'Are dropped'], [1, 'Correct it']]}, {k:'crash', t:'The counter', o:[[0, 'Runs'], [1, 'Dies once a minute']]}, {k:'snap', t:'Its counts', when:S=> S.crash, o:[[0, 'In memory only'], [1, 'Saved too']]}],
    why(c, M){
      if(c.crash && !c.snap) return `The counter dies, and what it had counted in this window was only in its memory. Everything before the crash is **missing**.`;
      if(c.by==='arrival') return c.tunnel ? `A ride from a tunnel arrives late and is counted in a later window. **${kPct(M.placed)}** of the rides are in the wrong place.` : 'Everything arrives at once, so it does not matter which time you take.';
      if(M.late > .001 && !c.fix) return `A window closes ${c.wait ? sec(c.wait) + ' after its end' : 'as soon as it ends'}. **${kPct(M.late)}** of the rides come later than that and are dropped.`;
      return c.fix ? `The first number comes ${c.wait ? 'after ' + sec(c.wait) : 'at once'}, and the last ${kPct(M.late)} correct it later. Whoever reads it must be able to **change a number**.` : `Each window waits ${sec(c.wait)}, so nearly all rides are in it. But a price is that much older, and **${M.open}** windows are in memory.`;
    },
    goals:[
      {text:'Get fewer than **3%** of the rides in the wrong place.', test:(c, M)=> c.tunnel===1 && M.placed < .03, win:'By the time of the ride, and with some patience.'},
      {text:'The same, with the first result **within 5 seconds**.', test:(c, M)=> c.tunnel===1 && M.placed < .03 && M.ready <= 5000, win:'First quick, then right.'},
      {text:'And now with a counter that **dies**.', test:(c, M)=> c.tunnel===1 && c.crash===1 && M.placed < .03, win:'It reads on from where it saved.'}],
  },
};
}
