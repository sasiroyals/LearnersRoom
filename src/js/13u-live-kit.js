/* 13u-live-kit.js: what the live chapters (14-<chapter>.js) share: a small simulator, the statistics of a run, the
   dots, and the rows and plots of the pictures.

   kPlay() plays requests through a design one event at a time. A chapter writes one request as a generator that
   yields what happens to it:
     yield 12                            12 ms pass
     yield ['go', a, b, ms, cls]         it crosses the wire a-b towards b ('back': towards a)
     (a sixth value: how long it is drawn on the wire, when the real hop is too quick to see)
     yield ['in', S, ms, from]           it waits for a free worker of station S, then is worked on for ms
     yield ['take', S, from]             it waits for a place in S and keeps it until s.free(S)
     yield ['all', [gen, gen]]           parts of it run at the same time; it goes on when all are done
   Everything it did is kept in r.leg, so the dots on the board are the same run the numbers are measured on. */
export function kRand(seed){ let a = seed >>> 0; return ()=>{ a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const GO = 0, WAIT = 1, WORK = 2;
/* look: a hop shorter than this many ms is still drawn that long, so the eye can follow it (its time in the numbers is the real one) */
/* even: requests come at a steady beat instead of at random, for a story about one request */
export function kPlay({n, rate, seed, make, setup, keep, look = 0, even}){
  const R = kRand(seed || 7), gap = m=> even ? m*(.8 + .4*R()) : -Math.log(1 - R())*m, H = [], out = []; let seq = 0, left = n;
  /* the queue of what happens next: a heap in three plain lists (time, order, action), so a long run makes no garbage */
  const Q = [], O = []; let size = 0;
  const push = (t, f)=>{ const i = seq++; let k = size++; while(k){ const p = k - 1 >> 1, q = Q[p]; if(q <= t) break; Q[k] = q; O[k] = O[p]; H[k] = H[p]; k = p; } Q[k] = t; O[k] = i; H[k] = f; };   /* of two at the same time, the older one goes first */
  const pop = ()=>{ const f = H[0]; s.t = Q[0]; const n = --size, t = Q[n], i = O[n], e = H[n]; H[n] = null; let k = 0;
    for(;;){ let c = 2*k + 1; if(c >= n) break; const d = c + 1; if(d < n && (Q[d] < Q[c] || Q[d]===Q[c] && O[d] < O[c])) c = d; const q = Q[c]; if(q > t || q===t && O[c] > i) break; Q[k] = q; O[k] = O[c]; H[k] = H[c]; k = c; }
    if(n){ Q[k] = t; O[k] = i; H[k] = e; } return f; };
  const s = {t:0, R, exp:m=> -Math.log(1 - R())*m, on:()=> left > 0, at:(t, f)=> push(t, f),
    st:(id, c, o)=> Object.assign({id, c, busy:0, q:[], done:0, work:0, used:0, idle:[]}, o),
    /* a place in S is given back: the first in line gets it */
    free(S){ S.busy--; next(S); }, wake:S=> next(S),
    /* something that is not a user's request (a health check, a copy to a replica): drawn, never counted */
    side(g, o){ const r = Object.assign({t0:s.t, t3:Infinity, leg:[], bg:1}, o); out.push(r); step(r, g(r), null); return r; }};
  const next = S=>{ while(S.busy < S.c && S.q.length){ const w = S.lifo ? S.q.pop() : S.q.shift(); if(w.gone) continue; S.busy++; w.go(); } };
  const leg = (r, l)=>{ if(keep) r.leg.push(l); return l; };
  function step(r, g, end){
    const x = g.next(); if(x.done){ if(end) end(); else r.t3 = s.t; return; }
    const v = x.value; const on = ()=> step(r, g, end);
    if(typeof v==='number') return push(s.t + v, on);
    const [k, a, b, ms, cls, seen] = v;
    if(k==='go' || k==='back'){ leg(r, [GO, a, b, s.t, s.t + Math.max(seen || look, ms), cls || (r.bg ? 'ask' : k==='go' ? 'req' : 'res'), k==='back']); return push(s.t + ms, on); }
    if(k==='all'){ let open = a.length; if(!open) return on(); a.forEach(c=> step(r, c, ()=>{ if(!--open) on(); })); return; }
    if(k==='in' || k==='take'){
      const from = k==='in' ? ms : b, t = s.t, S = a, look = k==='in' ? cls : ms;
      const go = ()=>{ if(s.t > t) leg(r, [WAIT, S.id, from, t, s.t]); r.wait = (r.wait || 0) + s.t - t;
        if(k==='take') return on();
        const w = S.idle.length ? S.idle.shift() : S.used++; r.w = w;   /* which worker */
        leg(r, [WORK, S.id, from, s.t, s.t + b, look, w]); S.work += b; push(s.t + b, ()=>{ S.idle.push(w); S.done++; S.busy--; next(S); on(); }); };
      if(S.busy < S.c && !S.q.length){ S.busy++; go(); } else S.q.push({go, r});
    }
  }
  const arrive = ()=>{ const r = {t0:s.t, t3:Infinity, leg:[], i:n - left}; out.push(r); left--; step(r, make(r, s), null); if(left > 0) push(s.t + gap(1000/(typeof rate==='function' ? rate(s.t) : rate)), arrive); };
  if(setup) setup(s);
  push(gap(1000/(typeof rate==='function' ? rate(0) : rate)), arrive);
  while(size) pop()();
  if(keep) out.sort((a, b)=> a.t0 - b.t0);
  if(keep) out.forEach(r=>{ r.show = Math.max(r.t3, ...r.leg.map(l=> l[4])); });
  out.sim = s; return out;
}
/* ---------- the front of most designs: users, one address, a fleet of equal servers ----------
   c.n servers, c.down of them broken; more than `max` are drawn as one part with the count in its name */
export function kFleet(c, {w = 4, max = 4, ms = 20, rtt = 40, name = 'App', group = 'App servers', user = 'Users', tightUser = 'Users', kind = 'app', lb = c.n > 1} = {}){
  const F = {w, ms, rtt, lb, name, group, user, tightUser, kind, n:c.n, down:c.down || 0, up:Math.max(0, c.n - (c.down || 0)), many:c.n > max, S:[]}; F.cap = F.up*w*1000/ms; F.id = i=> 's' + (F.many ? 0 : i);
  /* the stations, once per run */
  F.setup = s=>{ F.S = Array.from({length:F.up}, (_, i)=> s.st(F.id(i), w)); };
  /* one request: there, the least busy server does body(server, where it came from), and back. body sets r.bad when it failed */
  F.via = function*(r, s, body){
    const last = lb ? 'lb' : F.id(0); yield ['go', 'u', last, rtt/2];
    if(!F.up){ r.bad = 1; yield ['back', 'u', last, rtt/2, 'fail']; return; }
    const o = Math.floor(s.R()*F.up); let x = F.S[o]; for(let j = 1; j < F.up; j++){ const y = F.S[(o + j) % F.up]; if(y.busy + y.q.length < x.busy + x.q.length) x = y; }
    r.srv = F.S.indexOf(x); yield* body(x, last);
    const cls = r.bad ? 'fail' : 'res'; if(lb){ yield ['back', 'lb', x.id, 2.4, cls]; yield ['back', 'u', 'lb', rtt/2 - 2.4, cls]; } else yield ['back', 'u', x.id, rtt/2, cls];
  };
  /* the parts: [nodes, wires, ids of the servers, x of the next column] */
  F.parts = (tight, look = {}, o = {})=>{
    const N = [kPart('u', 'client', tight ? tightUser : user, 0, 0)], E = [], ids = []; if(c.off) return [N, E, ids, 0];
    if(lb){ N.push(kPart('lb', 'lb', tight ? 'LB' : 'Load balancer', 2.9, 0)); E.push(['u', 'lb']); }
    const x = lb ? 5.8 : 3.6, from = lb ? 'lb' : 'u';
    if(F.many){ ids.push('s0'); N.push(kPart('s0', kind, `${tight ? group.split(' ')[0] : group} ×${c.n}`, x, 0, Object.assign({n:Math.min(6, c.n), down:Math.min(F.down, 5)}, look, o))); E.push([from, 's0']); }
    else for(let i = 0; i < c.n; i++){ const dead = i >= F.up, y = i - (c.n - 1)/2; ids.push('s' + i); N.push(kPart('s' + i, kind, c.n===1 ? (o.one || name + ' server') : name + ' ' + (i + 1), x + y*.7, y*2.3, dead ? {n:1, down:1, tag:'Down', state:'dead'} : Object.assign({pips:w <= 4 ? 1 : 0}, look, c.n > 3 && look.state!=='over' ? {tag:''} : {}, o))); E.push([from, 's' + i]); }
    return [N, E, ids, x + 3.2 + (F.many || c.n < 2 ? 0 : .3)];
  };
  return F;
}
/* the numbers of a run, once its start has settled. A request with r.bad set failed: it counts there, not in the times */
export function kStats(q, rate){
  const a = q.filter(r=> !r.bg), b = a.slice(Math.floor(a.length*.1)), ok = b.filter(r=> !r.bad && isFinite(r.t3)), T = Float64Array.from(ok, r=> r.t3 - r.t0).sort(), at = p=> T.length ? T[Math.min(T.length - 1, Math.floor(p*T.length))] : NaN;
  const avg = T.reduce((s, v)=> s + v, 0)/(T.length || 1), top = (at(.99) || 1)*1.25, bins = new Array(24).fill(0); T.forEach(v=>{ bins[Math.min(23, Math.floor(v/top*24))]++; });
  return {p50:at(.5), p95:at(.95), p99:at(.99), avg, top, bins, bad:1 - ok.length/(b.length || 1), out:rate*ok.length/(b.length || 1), wait:ok.reduce((s, r)=> s + (r.wait || 0), 0)/(ok.length || 1), flight:rate*avg/1000};
}
/* heavy traffic: only one request in `every` keeps its dots, so the board stays readable. All of them still count in
   the lines, because the run is the same (the chapter says so in its `thin`) */
export const kThin = (q, every)=>{ if(every > 1) q.forEach((r, i)=>{ if(!r.bg && i % every) r.leg = r.leg.filter(l=> l[0]===WAIT); }); return q; };
/* a gate: requests wait at it (yield ['take', gate, from]) until open(gate) lets all of them through */
export const kGate = (s, id)=> s.st(id, 0);
export const kOpen = (s, G)=>{ G.c = 1e9; s.wake(G); };
/* keeps the answers of a function of settings */
export function kKeep(f, max = 300){ const m = new Map(); return c=>{ const k = JSON.stringify(c); if(m.has(k)) return m.get(k); if(m.size > max) m.clear(); const v = f(c); m.set(k, v); return v; }; }
/* where every request of a run is at time t (the engine's dots, 13s-story.js) */
export function kDots(c, sc, q, t, put, wait, work){
  if(c.off) return {now:0, queue:0, rows:0};
  let now = 0, queue = 0; const line = {}, busy = {};
  for(let i = q.lo || 0; i < q.length; i++){
    const r = q[i]; if(r.t0 > t) break;
    if((r.show || r.t3) < t){ if(i===(q.lo || 0)) q.lo = i + 1; continue; }
    if(!r.bg && r.t3 >= t) now++;
    for(const l of r.leg){
      if(t < l[3] || t >= l[4]) continue; const f = (t - l[3])/(l[4] - l[3]);
      if(l[0]===GO) put(l[1], l[2], l[6] ? 1 - f : f, l[5]);
      else if(l[0]===WAIT){ const k = l[1] + '|' + l[2]; line[k] = (line[k] || 0) + 1; queue++; }
      else { busy[l[1]] = (busy[l[1]] || 0) + 1; if(l[5]==='slow') work(l[1], 'slow'); const hop = Math.min(6, (l[4] - l[3])*.5); if(l[2] && t - l[3] < hop) put(l[2], l[1], (t - l[3])/hop, l[5] || 'req', l[6]); }
    }
  }
  Object.entries(line).forEach(([k, v])=>{ const [id, from] = k.split('|'); wait(id, from, v); });
  sc.nodes.forEach(n=>{ if(n.pips) work(n.id, busy[n.id] || 0); });
  return {now, queue, rows:0};
}

/* ---------- parts, words and pictures ---------- */
/* where n equal parts stand: one row across, or two staggered rows when there are more than four ([x, y] round 0) */
export function kSpots(n){ const m = n > 4 ? Math.ceil(n/2) : n; return Array.from({length:n}, (_, i)=>{ const b = i >= m, k = b ? i - m : i, w = b ? n - m : m, y = (k - (w - 1)/2)*2.3; return [(b ? 3.1 : 0) + y*.3, y + (b && w===m ? 1.15 : 0)]; }); }
/* a place on the board, given as steps to the right and down on the screen */
export const kAt = (X, Y)=> [.921*X - .695*Y, .389*X + 1.645*Y];
export const kPart = (id, kind, label, x, y, o)=> Object.assign({id, kind, label, x, y}, o);
export const kLoad = b=> ({state:b >= 1 ? 'over' : b >= .9 ? 'hot' : b >= .7 ? 'warm' : 'ok', tag:b >= 1 ? 'Overloaded' : Math.round(b*100) + '% busy'});
export const kN = v=> v==null || !isFinite(v) ? '–' : Math.abs(v) >= 1e6 ? (v/1e6).toFixed(v >= 1e7 ? 0 : 1) + 'M' : Math.round(v).toLocaleString('en');
export const kMs = v=> v==null || !isFinite(v) ? '–' : v >= 10000 ? Math.round(v/1000) + ' s' : v >= 1000 ? (v/1000).toFixed(1) + ' s' : v < 9.95 && v % 1 ? v.toFixed(1) + ' ms' : Math.round(v) + ' ms';
export const kPct = v=> !isFinite(v) ? '–' : v > 0 && v < .0095 ? (v*100).toFixed(1) + '%' : v > .99 && v < 1 ? Math.min(99.9, v*100).toFixed(1) + '%' : Math.round(v*100) + '%';
export const kRow = (a, b, c)=> `<div class="st-row${c ? ' ' + c : ''}"><span>${a}</span><b>${b}</b></div>`;
/* bars to compare: [name, value, words, tone, chosen] */
export function kBars(rows){ const m = Math.max(...rows.map(r=> r[1]).filter(isFinite), 1e-9); return `<div class="st-bars">${rows.map(([t, v, w, tone, me])=> `<div class="${tone || ''}${me ? ' me' : ''}"><span>${t}</span><i><u style="width:${(100*Math.min(1, (isFinite(v) ? v : m)/m)).toFixed(1)}%"></u></i><b>${w}</b></div>`).join('')}</div>`; }
/* a curve with the present setting marked on it */
export function kCurve(pts, me, lo, hi, bad){ const W = 210, H = 84, x0 = Math.min(...pts.map(p=> p[0])), x1 = Math.max(...pts.map(p=> p[0])), top = Math.max(...pts.map(p=> p[1]))*1.04 || 1, x = v=> 4 + (Math.max(x0, Math.min(x1, v)) - x0)/(x1 - x0 || 1)*(W - 8), y = v=> H - 4 - Math.min(1, v/top)*(H - 10);
  return `<svg viewBox="0 0 ${W} ${H + 14}" class="st-plot"><path class="ax" d="M4 4V${H - 4}H${W - 4}"/><path class="ln" d="M${pts.map(([a, b])=> x(a).toFixed(1) + ' ' + y(b).toFixed(1)).join('L')}"/>${me ? `<circle class="me${bad ? ' bad' : ''}" cx="${x(me[0]).toFixed(1)}" cy="${y(me[1]).toFixed(1)}" r="5"/>` : ''}<text x="4" y="${H + 11}">${lo}</text><text x="${W - 4}" y="${H + 11}" text-anchor="end">${hi}</text></svg>`; }
/* what a line that never gets shorter does to the next request */
export const kGrow = (rps, out)=> { const g = out ? (rps - out)/out : Infinity; return kRow('Arriving', kN(rps) + '/s') + kRow('Getting out', kN(out) + '/s') + kRow('Wait after 1 minute', kMs(60000*g), 'bad') + kRow('Wait after 5 minutes', kMs(300000*g), 'bad'); };
/* the four numbers most chapters show; more: other cards to put after the first two */
export const kCards = (M, more)=> [
  {k:'p50', t:'Half answered in', v:M.stuck ? NaN : M.p50, fmt:v=> isFinite(v) ? kMs(v) : M.stuck ? 'no limit' : '–', tone:M.stuck ? 'bad' : ''},
  {k:'p99', t:M.stuck ? 'A new request waits' : 'Slowest 1% over', v:M.stuck ? NaN : M.p99, fmt:v=> isFinite(v) ? kMs(v) : M.stuck ? 'no limit' : '–', tone:M.stuck ? 'bad' : ''}, ...more];
export const kBusyCard = (v, t = 'Servers busy')=> ({k:'busy', t, v, fmt:kPct, tone:v >= .9 ? 'bad' : v >= .7 ? 'warm' : 'good'});
export const kFailCard = v=> ({k:'bad', t:'Failed', v, fmt:kPct, tone:v > .001 ? 'bad' : 'good'});
/* what differs between two settings, and what it did to the numbers: `set` [key, name, words], `out` [name, value of a result, words, is less better] */
export function kDiff(a, A, b, B, set, out){
  const D = []; set.forEach(([k, t, w])=>{ const v = typeof k==='function' ? k : c=> c[k], x = v(a), y = v(b); if(x!==y && x!=null && y!=null) D.push({t, x:w ? w(x) : x, y:w ? w(y) : y}); });
  out.forEach(([t, v, w, less])=>{ const x = v(A), y = v(B); if(x==null || y==null || Number.isNaN(x) || Number.isNaN(y) || w(x)===w(y) || Math.abs(x - y) < .04*Math.abs(x)) return; D.push({t, x:w(x), y:w(y), good:less==null ? undefined : less ? y < x : y > x}); });
  return D;
}
export const kP99 = ['Slowest 1%', M=> M.stuck ? Infinity : M.p99, v=> v===Infinity ? 'no limit' : kMs(v), true], kBusyOut = ['Servers busy', M=> M.busy, v=> isFinite(v) ? kPct(v) : 'none left', true], kFail = ['Failed', M=> M.bad, kPct, true];
/* n things asked for unequally, like pages or songs: the k-th most popular is asked for 1/k^a as often as the first */
export function kPopular(n, a = 1){ const c = new Float64Array(n); let s = 0; for(let i = 0; i < n; i++) c[i] = s += 1/Math.pow(i + 1, a); const p = i=> (c[i] - (i ? c[i - 1] : 0))/s;
  return {p, pick(u){ let lo = 0, hi = n - 1; u *= s; while(lo < hi){ const m = lo + hi >> 1; if(c[m] < u) lo = m + 1; else hi = m; } return lo; }}; }
/* where the time of one request goes, piece after piece: [name, ms, tone]; tone 'wait' for the way, '' for work */
export function kWater(rows, end){ const all = rows.reduce((s, r)=> s + r[1], 0), top = end || all || 1; let at = 0;
  return `<div class="st-water">${rows.map(([t, ms, tone])=>{ const a = at; at += ms; return `<div class="${tone || ''}"><span>${t}</span><i><u style="margin-left:${(100*a/top).toFixed(1)}%;width:${Math.max(1.5, 100*ms/top).toFixed(1)}%"></u></i><b>${ms ? kMs(ms) : '–'}</b></div>`; }).join('')}</div>`; }
