/* 14-latency.js: the model behind the live chapter "Latency and throughput" (concept `latency`).

   One simulation makes everything the learner sees. latRun() plays requests one by one through the design: they arrive
   at random (the average is the traffic), cross the network, wait for a free worker, are worked on, may ask several
   search parts at once, may be saved by the database, and travel back. The numbers on the board are measured on
   LAT_N of those requests; the dots are the same function, played 25 times slower than real life.
   tests/e2e/check_sd_live.cjs compares the measured numbers with the exact queueing formula (Erlang C). */
import { SD_LIVE } from './13s-story.js';
import { RIG_KINDS } from './17-rig.js';

export const LAT_N = 60000, LAT_WORKERS = 4, LAT_KM = 200;   /* light in fibre covers about 200 km a millisecond */
/* what can be set: traffic a second, app servers, work per request (ms), network round trip (ms), search parts asked at
   once, whether each request is saved, rows per commit and how long a row may wait for company (ms) */
export const LAT_BASE = {rps:20, n:1, down:0, S:20, rtt:40, fan:0, db:0, rows:1, hold:0, place:'London'};
export const LAT_PLACES = {London:{rtt:40, km:0, t:'Users in London'}, York:{rtt:75, km:5600, t:'Users in New York'}, Sydney:{rtt:270, km:17000, t:'Users in Sydney'}};
const LAT_FAST = 8, LAT_SLOW = 80, LAT_SLOW_P = .01, LAT_COMMIT = 5, LAT_ROW = .1;
export const latCommit = c=> LAT_COMMIT + LAT_ROW*c.rows;
/* how full the servers and the database are: work arriving a second over work that can be done a second */
export function latLoad(c){
  const up = Math.max(0, c.n - c.down), cap = up*LAT_WORKERS*1000/c.S, dbCap = c.db ? 1000*c.rows/latCommit(c) : Infinity;
  return {up, cap, busy: cap ? c.rps/cap : Infinity, dbCap, dbBusy: c.db ? c.rps/dbCap : 0};
}
/* a random number stream that always starts the same way, so the same settings always give the same numbers */
function latRand(seed){ let a = seed >>> 0; return ()=>{ a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* plays n requests. Returns, for each: t0 it leaves the user, t1 reaches us, ts work starts, on worker w, te work ends,
   t2 the last search part has answered (tf: each part's time), td the save starts, tb it is saved, t3 back at the user */
export function latRun(c, n, seed){
  const R = latRand(seed || 7), up = Math.max(0, c.n - c.down), W = up*LAT_WORKERS, free = new Float64Array(Math.max(1, W)), q = [];
  const exp = m=> -Math.log(1 - R())*m; let t = 0;
  for(let i = 0; i < n; i++){
    t += exp(1000/c.rps);
    const t1 = t + c.rtt/2; let w = 0; for(let j = 1; j < W; j++) if(free[j] < free[w]) w = j;
    const ts = W ? Math.max(t1, free[w]) : Infinity, te = ts + exp(c.S); free[w] = te;
    let t2 = te, tf = null;
    if(c.fan){ tf = []; for(let j = 0; j < c.fan; j++){ const f = R() < LAT_SLOW_P ? LAT_SLOW : LAT_FAST/2 + exp(LAT_FAST/2); tf.push(f); t2 = Math.max(t2, te + f); } }
    q.push({t0:t, t1, ts, w, te, tf, t2, td:t2, tb:t2, t3:t2 + c.rtt/2});
  }
  if(c.db){
    /* one disk, one commit at a time. A commit takes every row that is ready, up to `rows`; it starts when it is full or
       its first row has waited `hold` ms, and never before the disk is free */
    const o = q.slice().sort((a, b)=> a.t2 - b.t2); let disk = 0;
    for(let i = 0; i < o.length;){
      const full = i + c.rows - 1 < o.length ? o[i + c.rows - 1].t2 : Infinity, start = Math.max(disk, Math.min(full, o[i].t2 + c.hold)); let k = 1;
      while(k < c.rows && i + k < o.length && o[i + k].t2 <= start) k++;
      const end = start + LAT_COMMIT + LAT_ROW*k; for(let j = i; j < i + k; j++){ o[j].td = start; o[j].tb = end; o[j].t3 = end + c.rtt/2; o[j].k = k; }
      disk = end; i += k;
    }
  }
  return q;
}
const latKept = new Map();
/* the numbers of a setting, measured on LAT_N simulated requests once the start has settled */
export function latSolve(c, n){
  const key = JSON.stringify([c.rps, c.n - c.down, c.S, c.rtt, c.fan, c.db, c.rows, c.hold, n]); if(latKept.has(key)) return latKept.get(key);
  const L = latLoad(c), stuck = L.busy >= 1 || L.dbBusy >= 1; let M;
  if(stuck){
    /* more arrives than can leave: the line has no end. What gets out is the smaller limit; the wait grows by the excess */
    const out = Math.min(L.cap, L.dbCap); M = Object.assign(L, {stuck, out, grow: out ? (c.rps - out)/out : Infinity, at: L.busy >= 1 ? 'app' : 'db'});
  } else {
    const q = latRun(c, n || LAT_N, 7), a = q.slice(Math.floor(q.length*.1)), T = Float64Array.from(a, r=> r.t3 - r.t0).sort(), at = p=> T[Math.min(T.length - 1, Math.floor(p*T.length))];
    const avg = T.reduce((s, v)=> s + v, 0)/T.length, bins = new Array(24).fill(0), top = at(.99)*1.25;
    T.forEach(v=>{ bins[Math.min(23, Math.floor(v/top*24))]++; });
    let lone = 0; if(c.fan) a.forEach(r=>{ if(r.tf.some(f=> f >= LAT_SLOW)) lone++; });
    let inUs = 0; a.forEach(r=>{ inUs += r.tb - r.t1; });
    M = Object.assign(L, {stuck, out:c.rps, p50:at(.5), p95:at(.95), p99:at(.99), avg, flight:c.rps*avg/1000, inUs:inUs/a.length, wait:a.reduce((s, r)=> s + r.ts - r.t1, 0)/a.length, bins, top, slowPages:lone/a.length});
  }
  if(latKept.size > 400) latKept.clear(); latKept.set(key, M); return M;
}
/* p99 at every level of fullness, for the curve: the same servers and work, only the traffic changes */
export function latCurve(c){ const cap = latLoad(c).cap; return [.1, .2, .3, .4, .5, .6, .7, .75, .8, .85, .9, .93, .95, .97].map(u=> [u, latSolve(Object.assign({}, c, {rps:u*cap, fan:0, db:0}), 30000).p99]); }

/* ---------- the board ---------- */
const latPart = (id, kind, label, x, y, o)=> Object.assign({id, kind, label, x, y}, o);
/* which parts the design needs and where they stand (floor units: x runs away from the users, y across) */
export function latScene(c, tight){   /* tight: a phone's board, with short names and a shorter road */
  const L = latLoad(c), far = c.near ? 0 : {London:0, York:-2.2, Sydney:tight ? -2.6 : -4.6}[c.place] || 0, who = tight ? c.place==='York' ? 'New York' : c.place : LAT_PLACES[c.place].t, one = c.n===1 && !c.lb, deep = c.fan || c.db, group = c.n > 1 && (deep || c.n > 6), N = [], E = [];
  if(c.off) return {nodes:[latPart('u', 'client', LAT_PLACES[c.place].t, 0, 0)], edges:[], entry:'u', app:null};
  const state = b=> b >= 1 ? 'over' : b >= .9 ? 'hot' : b >= .7 ? 'warm' : 'ok', tag = b=> b >= 1 ? 'Overloaded' : Math.round(b*100) + '% busy';
  N.push(latPart('u', 'client', who, far, 0));
  const app = (id, label, x, y, o)=> latPart(id, 'app', label, x, y, Object.assign({tag:tag(L.busy), state:state(L.busy)}, o));
  if(!one) { N.push(latPart('lb', 'lb', tight ? 'LB' : 'Load balancer', 2.9, 0)); E.push(['u', 'lb']); }
  if(one || group){ N.push(app('s0', one ? 'App server' : `${tight ? 'Apps' : 'App servers'} ×${c.n}`, one ? 3.6 : 5.6, 0, {n:c.n, down:c.down, pips:one ? [0] : null})); E.push([one ? 'u' : 'lb', 's0']); }
  else for(let i = 0; i < c.n; i++){ const dead = i >= c.n - c.down; N.push(app('s' + i, 'App ' + (i + 1), 6 + (i - (c.n - 1)/2)*.7, (i - (c.n - 1)/2)*2.3, dead ? {n:1, down:1, tag:'Down', state:'dead'} : {pips:[i]})); E.push(['lb', 's' + i]); }
  const x = one ? 3.6 : 5.6;
  if(c.fan) for(let i = 0; i < c.fan; i++){ const m = Math.min(3, c.fan), j = i % m - (m - 1)/2; N.push(latPart('f' + i, 'search', (tight ? '' : 'Part ') + (i + 1), x + 3.3 + (i >= m ? 2.5 : 0) + j*.6, j*1.9, {small:1})); E.push(['s0', 'f' + i]); }
  if(c.db){ N.push(latPart('db', 'sql', tight ? 'Orders' : 'Orders database', x + (c.fan ? -1.5 : 3.2), c.fan ? 4.1 : 0, {tag:tag(L.dbBusy), state:state(L.dbBusy), low:c.fan ? 1 : 0})); E.push(['s0', 'db']); }
  return {nodes:N, edges:E, entry:one ? 's0' : 'lb', app:one || group ? 's0' : null};
}
/* where every request is at time t (simulated ms). put(a, b, share of the wire, kind), line(part, how many wait there) */
export function latDots(c, sc, q, t, put, wait, work){
  if(c.off) return {now:0, queue:0, rows:0};
  let queue = 0, rows = 0, now = 0; const pips = {}, up = Math.max(0, c.n - c.down);
  for(let i = q.lo || 0; i < q.length; i++){
    const r = q[i]; if(r.t0 > t) break;
    if(r.t3 < t){ if(i===(q.lo || 0)) q.lo = i + 1; continue; }
    now++;
    const srv = 's' + (sc.app ? 0 : Math.floor(r.w/LAT_WORKERS));
    if(t < r.t1) put('u', sc.entry, (t - r.t0)/(r.t1 - r.t0), 'req');
    else if(t < r.ts) queue++;
    else if(t < r.te){ pips[srv] = (pips[srv] || 0) + 1; const hop = Math.min(6, (r.te - r.ts)*.5); if(sc.entry==='lb' && t - r.ts < hop) put('lb', srv, (t - r.ts)/hop, 'req'); }
    else if(t < r.t2) r.tf.forEach((f, j)=>{ const g = (t - r.te)/f; if(g < 1){ put(srv, 'f' + j, g < .5 ? g*2 : 2 - g*2, f >= LAT_SLOW ? 'slow' : g < .5 ? 'ask' : 'res'); if(f >= LAT_SLOW) work('f' + j, 'slow'); } });
    else if(t < r.td) rows++;
    else if(t < r.tb) put(srv, 'db', .75 + .25*(t - r.td)/(r.tb - r.td), 'row');
    else { const g = (t - r.tb)/(r.t3 - r.tb); if(sc.entry==='lb' && g < .12) put('lb', srv, 1 - g/.12, 'res'); else put('u', sc.entry, 1 - (sc.entry==='lb' ? (g - .12)/.88 : g), 'res'); }
  }
  wait(sc.entry, sc.entry==='lb' ? 'u' : 'u', queue); if(c.db) wait('db', 's0', rows);
  for(let i = 0; i < (sc.app ? 1 : up); i++) work('s' + i, pips['s' + i] || 0);
  return {now, queue, rows};
}

/* ---------- words for numbers ---------- */
export const latMs = v=> v==null || !isFinite(v) ? '–' : v >= 10000 ? Math.round(v/1000) + ' s' : v >= 1000 ? (v/1000).toFixed(1) + ' s' : Math.round(v) + ' ms';
const latN = v=> Math.round(v).toLocaleString('en');
export const latCost = c=> c.n*(RIG_KINDS.app.cost || 0);
/* what differs between two settings, and what it did to the numbers: worked out, never written by hand */
export function latDiff(a, A, b, B){
  const D = [], add = (t, x, y, good)=> D.push({t, x, y, good});
  if(a.rps!==b.rps) add('Traffic', latN(a.rps) + '/s', latN(b.rps) + '/s');
  if(a.n - a.down !== b.n - b.down) add('App servers', a.n - a.down, b.n - b.down);
  if(a.S!==b.S) add('Work each', a.S + ' ms', b.S + ' ms');
  if(!a.near && b.near) add('Servers near the users', 'no', 'yes');
  if(a.rtt!==b.rtt) add('Round trip', a.rtt + ' ms', b.rtt + ' ms');
  if(a.fan!==b.fan) add('Search parts asked', a.fan, b.fan);
  if(a.db!==b.db) add('Saved to the database', a.db ? 'yes' : 'no', b.db ? 'yes' : 'no');
  if(a.db && b.db && a.rows!==b.rows) add('Orders per commit', a.rows, b.rows);
  const p = m=> m.stuck ? (m.at==='app' ? Infinity : Infinity) : m.p99, x = p(A), y = p(B);
  if(Math.round(A.busy*100)!==Math.round(B.busy*100)) add('Servers busy', isFinite(A.busy) ? Math.round(A.busy*100) + '%' : 'none left', isFinite(B.busy) ? Math.round(B.busy*100) + '%' : 'none left', B.busy < A.busy);
  if(x!==y && !(Math.abs(x - y) < .04*x)) add('Slowest 1%', x===Infinity ? 'no limit' : latMs(x), y===Infinity ? 'no limit' : latMs(y), y < x);
  return D;
}

/* ---------- the pictures beside the board: each is drawn from the model's own result ---------- */
const latRow = (a, b, c)=> `<div class="st-row${c ? ' ' + c : ''}"><span>${a}</span><b>${b}</b></div>`;
export const LAT_PANELS = {
  curve:(c, M)=>{ const W = 210, H = 84, pts = latCurve(c), top = pts[pts.length - 1][1]*1.02, x = u=> 4 + u*(W - 8), y = v=> H - 4 - Math.min(1, v/top)*(H - 10), u = Math.min(1, M.busy), v = M.stuck ? top : latSolve(Object.assign({}, c, {fan:0, db:0})).p99;
    return ['The slowest 1% against how busy', `<svg viewBox="0 0 ${W} ${H + 14}" class="st-plot"><path class="ax" d="M4 4V${H - 4}H${W - 4}"/><path class="ln" d="M${pts.map(([a, b])=> x(a).toFixed(1) + ' ' + y(b).toFixed(1)).join('L')}"/><circle class="me${u >= .9 ? ' bad' : ''}" cx="${x(u).toFixed(1)}" cy="${y(v).toFixed(1)}" r="5"/><text x="4" y="${H + 11}">0%</text><text x="${W - 4}" y="${H + 11}" text-anchor="end">100% busy</text></svg>` + latRow(M.stuck ? 'Past 100%' : Math.round(M.busy*100) + '% busy', M.stuck ? 'no limit' : latMs(M.p99), u >= .9 ? 'bad' : '')]; },
  grow:(c, M)=> ['If it stays like this', latRow('Arriving', latN(c.rps) + '/s') + latRow('Getting out', latN(M.out) + '/s') + latRow('Wait after 1 minute', latMs(60000*M.grow), 'bad') + latRow('Wait after 5 minutes', latMs(300000*M.grow), 'bad')],
  tail:(c, M)=>{ const W = 210, H = 70, mx = Math.max(...M.bins), bw = W/M.bins.length, at = v=> (v/M.top*W).toFixed(1);
    return ['How long requests took', `<svg viewBox="0 -12 ${W} ${H + 14}" class="st-plot">${M.bins.map((b, i)=> `<rect class="${(i + .5)/M.bins.length*M.top > M.p99 ? 'bad' : (i + .5)/M.bins.length*M.top > M.p95 ? 'warm' : ''}" x="${(i*bw + .6).toFixed(1)}" y="${(H - Math.max(b ? 1.5 : 0, b/mx*H)).toFixed(1)}" width="${(bw - 1.2).toFixed(1)}" height="${Math.max(b ? 1.5 : 0, b/mx*H).toFixed(1)}"/>`).join('')}<path class="mk" d="M${at(M.avg)} -2V${H}"/><text x="${at(M.avg)}" y="-4" text-anchor="middle">average</text><path class="mk bad" d="M${at(M.p99)} -2V${H}"/><text x="${at(M.p99)}" y="-4" text-anchor="middle">p99</text></svg>` + latRow('Average', latMs(M.avg)) + latRow('Half are faster than (p50)', latMs(M.p50)) + latRow('1 in 100 is slower than (p99)', latMs(M.p99), 'bad')]; },
  cost:(c, M)=> ['What it buys, what it costs', latRow('Can serve', latN(M.cap) + '/s', 'good') + latRow('Room to spare', Math.round(100 - M.busy*100) + '%', 'good') + latRow('Servers', `${c.n} × $${latN(latCost(c)/c.n)} a month`)],
  road:(c, M)=> ['Where the time goes', latRow('On the road', latMs(c.rtt), c.rtt > 150 ? 'bad' : '') + latRow('In our servers', latMs(M.inUs)) + latRow(`${latN(LAT_PLACES[c.place].km*2)} km there and back`, latMs(LAT_PLACES[c.place].km*2/LAT_KM) + ' at best')],
  little:(c, M)=> ["Little's law", `<p class="st-sum"><b>${latN(c.rps)}</b> a second × <b>${(M.avg/1000).toFixed(3)} s</b> each</p>` + latRow('In flight, on average', '≈ ' + latN(M.flight), 'good') + `<div class="st-row"><span>Counted on the board now</span><b data-live="now">–</b></div>`],
  fan:(c, M)=> [`Each part is slow 1 time in 100`, [1, 6, 100].map(n=> latRow(n===1 ? 'Ask 1 part' : `Ask ${n} parts`, (100*(1 - Math.pow(1 - LAT_SLOW_P, n))).toFixed(n===100 ? 0 : 1) + '% of pages slow', n===100 ? 'bad' : '')).join('') + latRow('Measured here', (100*M.slowPages).toFixed(1) + '%', 'good')],
  disk:(c, M)=> ['One disk, one commit at a time', latRow('A commit takes', latCommit(c).toFixed(1) + ' ms') + latRow('So the most it can save', latN(M.dbCap) + ' orders/s', M.dbBusy >= 1 ? 'bad' : 'good') + latRow('Orders arriving', latN(c.rps) + '/s')],
  batch:(c, M)=>{ const one = Object.assign({}, c, {rows:1, hold:0}); return [`Up to ${c.rows} orders per commit`, latRow('One by one', latN(latLoad(one).dbCap) + ' orders/s') + latRow('Together', latN(M.dbCap) + ' orders/s', 'good') + latRow('The price: each waits up to', c.hold + ' ms more')]; },
  sum:(c, M)=> ['The whole design', latRow('Serving', latN(c.rps) + '/s', 'good') + latRow('Half answered in', latMs(M.p50)) + latRow('99% answered in', latMs(M.p99)) + latRow('Cost of the servers', '$' + latN(latCost(c)) + ' a month')],
};

/* ---------- Latency and throughput ---------- */
const stPct = v=> isFinite(v) ? Math.round(v*100) + '%' : 'none left', stN = v=> Math.round(v).toLocaleString('en');
SD_LIVE.latency = {
  base:LAT_BASE, solve:latSolve, scene:latScene, run:latRun, dots:latDots, diff:latDiff, panels:LAT_PANELS,
  fix:c=> Object.assign({}, c, {rtt:c.near ? LAT_PLACES.London.rtt : LAT_PLACES[c.place].rtt, rows:c.save==='batch' ? 20 : 1, hold:c.save==='batch' ? 25 : 0, db:c.save && c.save!=='off' ? 1 : 0}),
  cards:(c, M)=> [
    {k:'p50', t:'Half answered in', v:M.stuck ? NaN : M.p50, fmt:v=> isFinite(v) ? latMs(v) : 'no limit', tone:M.stuck ? 'bad' : ''},
    {k:'p99', t:M.stuck ? 'A new request waits' : 'Slowest 1% over', v:M.stuck ? NaN : M.p99, fmt:v=> isFinite(v) ? latMs(v) : M.stuck ? 'no limit' : '…', tone:M.stuck ? 'bad' : M.p99 > 4*(c.rtt + c.S) ? 'warm' : ''},
    {k:'out', t:'Answered', v:M.out, fmt:v=> stN(v) + '/s', tone:M.stuck ? 'bad' : ''},
    {k:'busy', t:'Servers busy', v:M.busy, fmt:stPct, tone:M.busy >= .9 ? 'bad' : M.busy >= .7 ? 'warm' : 'good'}],
  operate:{
    start:{rps:120, n:1, near:0, save:'off'}, rps:[10, 1200], counts:[{k:'n', t:'App servers', most:6, down:'down'}],
    segs:[{k:'S', t:'Work per request', o:[[10, '10 ms'], [20, '20 ms'], [40, '40 ms']]},
      {k:'place', t:'Users are in', o:[['London', 'London'], ['York', 'New York'], ['Sydney', 'Sydney']]},
      {k:'near', t:'Our servers are', when:S=> S.place!=='London', o:[[0, 'Only in London'], [1, 'Near the users too']]},
      {k:'fan', t:'Search parts asked per page', o:[[0, 'None'], [2, '2'], [6, '6']]},
      {k:'save', t:'Save every order', o:[['off', 'No'], ['one', 'One by one'], ['batch', 'In batches']]}],
    panels:[['curve', 'Busy or not'], ['tail', 'Slow ones'], ['little', "Little's law"], ['road', 'Time']],
    why(c, M){
      const up = c.n - c.down;
      if(!up) return 'No server is left, so nothing is answered. Bring one back.';
      if(M.stuck && M.at==='db') return `The database can save **${stN(M.dbCap)}** orders a second and **${stN(c.rps)}** arrive. The app servers are fine; the line is now at the database. Save orders in batches.`;
      if(M.stuck) return `${up} server${up > 1 ? 's' : ''} can answer **${stN(M.cap)}** a second and **${stN(c.rps)}** arrive. The extra ${stN(c.rps - M.cap)} a second join a line that never gets shorter.`;
      if(M.busy >= .9) return `The workers are free only ${Math.max(1, Math.round(100 - M.busy*100))}% of the time, so a small burst has nowhere to go. That is why the slowest 1% take **${latMs(M.p99)}** while half take ${latMs(M.p50)}.`;
      if(c.rtt > 60) return `The servers are only ${Math.round(M.busy*100)}% busy. **${latMs(c.rtt)}** of every request is the road there and back, and no faster server can shorten it.`;
      if(c.fan) return `A page waits for the slowest of ${c.fan} search parts. **${(M.slowPages*100).toFixed(1)}%** of pages met a slow part, although each part is slow only 1% of the time.`;
      if(c.rows > 1) return `Up to ${c.rows} orders share one commit, so the disk can save ${stN(M.dbCap)} a second. Each order waits up to ${c.hold} ms for company.`;
      return `At ${Math.round(M.busy*100)}% busy a request almost always finds a free worker, so it takes little more than the road (${c.rtt} ms) and the work (${c.S} ms).`;
    },
    goals:[
      {text:'Raise the traffic until the line **never gets shorter**.', test:(c, M)=> M.stuck && M.at==='app', win:'Past 100% busy, more arrives than leaves. Latency has no limit.'},
      {text:'Serve **500** a second with the slowest 1% under **170 ms**, using at most **4** servers.', test:(c, M)=> c.rps >= 500 && c.n <= 4 && c.S===20 && !M.stuck && M.p99 < 170, win:'Adding servers did not make the work faster. It removed the waiting.'},
      {text:'Keep 500 a second, then **kill a server** and stay under **90%** busy.', test:(c, M)=> c.rps >= 500 && c.down > 0 && !M.stuck && M.busy < .9, win:'Spare servers are what you pay so that one failure is not an outage.'},
      {text:'Users are in **Sydney**. Get half of the answers under **100 ms**.', test:(c, M)=> c.place==='Sydney' && !M.stuck && M.p50 < 100, win:'More servers in London cannot do this. Only a shorter road can.'},
      {text:'**Save every order** at **400** a second or more without a line at the database.', test:(c, M)=> !!c.db && c.rps >= 400 && !M.stuck, win:'Batches trade a few milliseconds for many times the throughput.'}],
  },
};
