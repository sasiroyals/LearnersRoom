/* 13u-live-kit.js: what the live chapters (14-<chapter>.js) share: a small simulator, the statistics of a run, the
   dots, and the rows and plots of the pictures.

   kPlay() plays requests through a design one event at a time. A chapter writes one request as a generator that
   yields what happens to it:
     yield 12                            12 ms pass
     yield ['go', a, b, ms, cls]         it crosses the wire a-b towards b ('back': towards a)
     yield ['in', S, ms, from]           it waits for a free worker of station S, then is worked on for ms
     yield ['take', S, from]             it waits for a place in S and keeps it until s.free(S)
     yield ['all', [gen, gen]]           parts of it run at the same time; it goes on when all are done
   Everything it did is kept in r.leg, so the dots on the board are the same run the numbers are measured on. */
export function kRand(seed){ let a = seed >>> 0; return ()=>{ a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const GO = 0, WAIT = 1, WORK = 2;
export function kPlay({n, rate, seed, make, setup, keep}){
  const R = kRand(seed || 7), H = [], out = []; let seq = 0, left = n;
  const less = (a, b)=> a.t < b.t || a.t===b.t && a.i < b.i;
  const push = (t, f)=>{ const e = {t, i:seq++, f}; let k = H.length; H.push(e); while(k){ const p = k - 1 >> 1; if(!less(e, H[p])) break; H[k] = H[p]; k = p; } H[k] = e; };
  const pop = ()=>{ const top = H[0], e = H.pop(); if(H.length){ let k = 0; for(;;){ let c = 2*k + 1; if(c >= H.length) break; if(c + 1 < H.length && less(H[c + 1], H[c])) c++; if(!less(H[c], e)) break; H[k] = H[c]; k = c; } H[k] = e; } return top; };
  const s = {t:0, R, exp:m=> -Math.log(1 - R())*m, on:()=> left > 0, at:(t, f)=> push(t, f),
    st:(id, c, o)=> Object.assign({id, c, busy:0, q:[], done:0, work:0, full:0}, o),
    /* a place in S is given back: the first in line gets it */
    free(S){ S.busy--; next(S); }, wake:S=> next(S),
    /* something that is not a user's request (a health check, a copy to a replica): drawn, never counted */
    side(g, o){ const r = Object.assign({t0:s.t, t3:Infinity, leg:[], bg:1}, o); out.push(r); step(r, g(r), null); return r; }};
  const next = S=>{ while(S.busy < S.c && S.q.length){ const w = S.lifo ? S.q.pop() : S.q.shift(); if(w.gone) continue; S.busy++; w.go(); } };
  const leg = (r, l)=>{ if(keep) r.leg.push(l); return l; };
  function step(r, g, end){
    const x = g.next(); if(x.done){ if(end) end(); else r.t3 = s.t; return; }
    const v = x.value, on = ()=> step(r, g, end);
    if(typeof v==='number') return push(s.t + v, on);
    const [k, a, b, ms, cls] = v;
    if(k==='go' || k==='back'){ leg(r, [GO, a, b, s.t, s.t + ms, cls || (k==='go' ? 'req' : 'res'), k==='back']); return push(s.t + ms, on); }
    if(k==='all'){ let open = a.length; if(!open) return on(); a.forEach(c=> step(r, c, ()=>{ if(!--open) on(); })); return; }
    if(k==='in' || k==='take'){
      const from = k==='in' ? ms : b, t = s.t, S = a, look = k==='in' ? cls : ms;
      const go = ()=>{ if(s.t > t) leg(r, [WAIT, S.id, from, t, s.t]); r.wait = (r.wait || 0) + s.t - t;
        if(k==='take') return on();
        leg(r, [WORK, S.id, from, s.t, s.t + b, look]); S.work += b; push(s.t + b, ()=>{ S.done++; S.busy--; next(S); on(); }); };
      if(S.busy < S.c && !S.q.length){ S.busy++; go(); } else S.q.push({go, r});
    }
  }
  const arrive = ()=>{ const r = {t0:s.t, t3:Infinity, leg:[], i:n - left}; out.push(r); left--; step(r, make(r, s), null); if(left > 0) push(s.t + s.exp(1000/rate), arrive); };
  if(setup) setup(s);
  push(s.exp(1000/rate), arrive);
  while(H.length){ const e = pop(); s.t = e.t; e.f(); }
  if(keep) out.sort((a, b)=> a.t0 - b.t0);
  out.sim = s; return out;
}
/* the numbers of a run, once its start has settled. A request with r.bad set failed: it counts there, not in the times */
export function kStats(q, rate){
  const a = q.filter(r=> !r.bg), b = a.slice(Math.floor(a.length*.1)), ok = b.filter(r=> !r.bad && isFinite(r.t3)), T = Float64Array.from(ok, r=> r.t3 - r.t0).sort(), at = p=> T.length ? T[Math.min(T.length - 1, Math.floor(p*T.length))] : NaN;
  const avg = T.reduce((s, v)=> s + v, 0)/(T.length || 1), top = (at(.99) || 1)*1.25, bins = new Array(24).fill(0); T.forEach(v=>{ bins[Math.min(23, Math.floor(v/top*24))]++; });
  return {p50:at(.5), p95:at(.95), p99:at(.99), avg, top, bins, bad:1 - ok.length/(b.length || 1), out:rate*ok.length/(b.length || 1), wait:ok.reduce((s, r)=> s + (r.wait || 0), 0)/(ok.length || 1), flight:rate*avg/1000};
}
/* keeps the answers of a function of settings */
export function kKeep(f, max = 300){ const m = new Map(); return c=>{ const k = JSON.stringify(c); if(m.has(k)) return m.get(k); if(m.size > max) m.clear(); const v = f(c); m.set(k, v); return v; }; }
/* where every request of a run is at time t (the engine's dots, 13s-story.js) */
export function kDots(c, sc, q, t, put, wait, work){
  if(c.off) return {now:0, queue:0, rows:0};
  let now = 0, queue = 0; const line = {}, busy = {};
  for(let i = q.lo || 0; i < q.length; i++){
    const r = q[i]; if(r.t0 > t) break;
    if(r.t3 < t){ if(i===(q.lo || 0)) q.lo = i + 1; continue; }
    if(!r.bg) now++;
    for(const l of r.leg){
      if(t < l[3] || t >= l[4]) continue; const f = (t - l[3])/(l[4] - l[3]);
      if(l[0]===GO) put(l[1], l[2], l[6] ? 1 - f : f, l[5]);
      else if(l[0]===WAIT){ const k = l[1] + '|' + l[2]; line[k] = (line[k] || 0) + 1; queue++; }
      else { busy[l[1]] = (busy[l[1]] || 0) + 1; if(l[5]==='slow') work(l[1], 'slow'); const hop = Math.min(6, (l[4] - l[3])*.5); if(l[2] && t - l[3] < hop) put(l[2], l[1], (t - l[3])/hop, l[5] || 'req'); }
    }
  }
  Object.entries(line).forEach(([k, v])=>{ const [id, from] = k.split('|'); wait(id, from, v); });
  sc.nodes.forEach(n=>{ if(n.pips) work(n.id, busy[n.id] || 0); });
  return {now, queue, rows:0};
}

/* ---------- parts, words and pictures ---------- */
export const kPart = (id, kind, label, x, y, o)=> Object.assign({id, kind, label, x, y}, o);
export const kLoad = b=> ({state:b >= 1 ? 'over' : b >= .9 ? 'hot' : b >= .7 ? 'warm' : 'ok', tag:b >= 1 ? 'Overloaded' : Math.round(b*100) + '% busy'});
export const kN = v=> v==null || !isFinite(v) ? '–' : Math.abs(v) >= 1e6 ? (v/1e6).toFixed(v >= 1e7 ? 0 : 1) + 'M' : Math.round(v).toLocaleString('en');
export const kMs = v=> v==null || !isFinite(v) ? '–' : v >= 10000 ? Math.round(v/1000) + ' s' : v >= 1000 ? (v/1000).toFixed(1) + ' s' : v < 9.95 && v % 1 ? v.toFixed(1) + ' ms' : Math.round(v) + ' ms';
export const kPct = v=> !isFinite(v) ? '–' : v > 0 && v < .0095 ? (v*100).toFixed(1) + '%' : Math.round(v*100) + '%';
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
  {k:'p50', t:'Half answered in', v:M.stuck ? NaN : M.p50, fmt:v=> isFinite(v) ? kMs(v) : 'no limit', tone:M.stuck ? 'bad' : ''},
  {k:'p99', t:M.stuck ? 'A new request waits' : 'Slowest 1% over', v:M.stuck ? NaN : M.p99, fmt:v=> isFinite(v) ? kMs(v) : '…', tone:M.stuck ? 'bad' : ''}, ...more];
export const kBusyCard = (v, t = 'Servers busy')=> ({k:'busy', t, v, fmt:kPct, tone:v >= .9 ? 'bad' : v >= .7 ? 'warm' : 'good'});
export const kFailCard = v=> ({k:'bad', t:'Failed', v, fmt:kPct, tone:v > .001 ? 'bad' : 'good'});
/* what differs between two settings, and what it did to the numbers: `set` [key, name, words], `out` [name, value of a result, words, is less better] */
export function kDiff(a, A, b, B, set, out){
  const D = []; set.forEach(([k, t, w])=>{ const v = typeof k==='function' ? k : c=> c[k], x = v(a), y = v(b); if(x!==y && x!=null && y!=null) D.push({t, x:w ? w(x) : x, y:w ? w(y) : y}); });
  out.forEach(([t, v, w, less])=>{ const x = v(A), y = v(B); if(x==null || y==null || Number.isNaN(x) || Number.isNaN(y) || w(x)===w(y) || Math.abs(x - y) < .04*Math.abs(x)) return; D.push({t, x:w(x), y:w(y), good:less==null ? undefined : less ? y < x : y > x}); });
  return D;
}
export const kP99 = ['Slowest 1%', M=> M.stuck ? Infinity : M.p99, v=> v===Infinity ? 'no limit' : kMs(v), true], kBusyOut = ['Servers busy', M=> M.busy, v=> isFinite(v) ? kPct(v) : 'none left', true], kFail = ['Failed', M=> M.bad, kPct, true];
