/* 15e-labs-more.js: labs for the later concepts: geospatial indexes, stream processing, distributed locks,
   monitoring and alerts, authentication and Bloom filters. Every number in them is computed from the model on screen:
   real geohashes, a real event stream, a real lease timeline, real HMAC signatures and a real Bloom filter. */

/* a small seeded random generator, so a "city" of drivers is the same on every visit */
import { esc } from './00-core.js';
import { LABS, lab, labRender, labSeg } from './15-labs.js';
import { labBig, labBtn, labMsF } from './15a-labs-web.js';
import { labHash } from './15b-labs-data.js';
export function labRng(seed){ let a = seed >>> 0; return ()=>{ a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/* ---------- geohash: encode, decode a cell's box, and the 8 neighbours ---------- */
export const GH32 = '0123456789bcdefghjkmnpqrstuvwxyz';
export function ghEncode(lat, lng, p){
  let la0 = -90, la1 = 90, lo0 = -180, lo1 = 180, bit = 0, ch = 0, even = true, s = '';
  while(s.length < p){
    if(even){ const m = (lo0 + lo1)/2; if(lng >= m){ ch = ch*2 + 1; lo0 = m; } else { ch = ch*2; lo1 = m; } }
    else { const m = (la0 + la1)/2; if(lat >= m){ ch = ch*2 + 1; la0 = m; } else { ch = ch*2; la1 = m; } }
    even = !even;
    if(++bit === 5){ s += GH32[ch]; bit = 0; ch = 0; }
  }
  return s;
}
export function ghSize(p){ const bits = 5*p, lo = Math.ceil(bits/2), la = Math.floor(bits/2); return {dLat:180/2**la, dLng:360/2**lo}; }
export function ghBox(h){
  let la0 = -90, la1 = 90, lo0 = -180, lo1 = 180, even = true;
  for(const c of h){ const v = GH32.indexOf(c); for(let b = 4; b >= 0; b--){ const on = (v >> b) & 1;
    if(even){ const m = (lo0 + lo1)/2; if(on) lo0 = m; else lo1 = m; } else { const m = (la0 + la1)/2; if(on) la0 = m; else la1 = m; } even = !even; } }
  return {la0, la1, lo0, lo1};
}
export function ghNine(h){
  const b = ghBox(h), cy = (b.la0 + b.la1)/2, cx = (b.lo0 + b.lo1)/2, dy = b.la1 - b.la0, dx = b.lo1 - b.lo0, out = [];
  for(let i = -1; i <= 1; i++) for(let j = -1; j <= 1; j++) out.push(ghEncode(cy + i*dy, cx + j*dx, h.length));
  return out;
}
export function geoKm(a, b){   /* haversine distance in km */
  const R = 6371, r = Math.PI/180, dLa = (b.lat - a.lat)*r, dLo = (b.lng - a.lng)*r;
  const h = Math.sin(dLa/2)**2 + Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin(dLo/2)**2;
  return 2*R*Math.asin(Math.sqrt(h));
}
export const GEO_KM_LAT = 110.574, GEO_KM_LNG = lat=> 111.32*Math.cos(lat*Math.PI/180);
export function geoFmtKm(km){ return km < 1 ? Math.round(km*1000)+' m' : (Math.round(km*10)/10)+' km'; }

/* ---------- real tokens for the authentication lab (Web Crypto: HMAC-SHA256) ---------- */
export const jwtB64 = bytes=> btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const jwtB64s = str=> jwtB64(new TextEncoder().encode(str));
export const JWT = {key:null, sid:null, us:null};
export async function jwtPrep(S){
  const C = window.crypto && crypto.subtle;
  if(!C){ S.tok = {err:'This browser does not allow Web Crypto on this page, so no real token can be signed here.'}; return labRender(); }
  if(!JWT.key) JWT.key = await C.generateKey({name:'HMAC', hash:'SHA-256'}, false, ['sign', 'verify']);
  if(!JWT.sid) JWT.sid = [...crypto.getRandomValues(new Uint8Array(16))].map(b=> b.toString(16).padStart(2, '0')).join('');
  const iat = Math.floor(Date.now()/1000), exp = iat + (S.how==='jwt24' ? 86400 : 900);
  const head = jwtB64s(JSON.stringify({alg:'HS256', typ:'JWT'}));
  const claims = {sub:'u_4812', name:'Asha', role:'student', iat, exp};
  const body = jwtB64s(JSON.stringify(claims));
  const sig = jwtB64(await C.sign('HMAC', JWT.key, new TextEncoder().encode(head + '.' + body)));
  const sent = S.tamper ? jwtB64s(JSON.stringify({...claims, role:'admin'})) : body;
  const sigBytes = Uint8Array.from(atob(sig.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((sig.length + 3) % 4)), c=> c.charCodeAt(0));
  const data = new TextEncoder().encode(head + '.' + sent);
  const valid = await C.verify('HMAC', JWT.key, sigBytes, data);
  if(JWT.us===null){ const n = 300, t0 = performance.now(); for(let i = 0; i < n; i++) await C.verify('HMAC', JWT.key, sigBytes, data); JWT.us = (performance.now() - t0)*1000/n; }
  S.tok = {head, body:sent, sig, valid, claims: JSON.parse(atob(sent.replace(/-/g, '+').replace(/_/g, '/')))};
  if(lab.kind==='jwt') labRender();
}

Object.assign(LABS, {
/* ---------- Geospatial indexes: geohash cells over real coordinates ---------- */
geo: {
  intro: 'A rider in Manhattan asks for drivers within a radius. The drivers are a fixed sample city spread over 12 by 12 km. Every geohash, cell and distance below is computed for real: pick how the search works and watch which drivers it **measures**, which it **finds** and which it **misses**.',
  init: ()=>({density:'downtown', where:'middle', how:'scan', prec:6, radius:0.5}),
  riders: {middle:{lat:40.7484, lng:-73.9857}, edge:{lat:40.7520, lng:-73.9602}},
  city(density){
    const key = 'c' + density; if(this[key]) return this[key];
    const rnd = labRng(density==='downtown' ? 41 : 7), n = density==='downtown' ? 2000 : 60, c = this.riders.middle, out = [];
    for(let i = 0; i < n; i++){
      const dy = (rnd() - .5)*12, dx = (rnd() - .5)*12;
      out.push({lat:c.lat + dy/GEO_KM_LAT, lng:c.lng + dx/GEO_KM_LNG(c.lat)});
    }
    out.push({lat:40.7521, lng:-73.9594, edge:true});   /* about 70 m east of the edge rider, across a cell edge */
    return (this[key] = out);
  },
  controls: S=> labSeg('density','Drivers online',[['downtown','Downtown: 2,000'],['suburb','Suburb: 60']],S.density)
    + labSeg('where','Rider stands',[['middle','In Midtown'],['edge','20 m from a cell edge']],S.where)
    + labSeg('radius','Search radius',[[0.5,'500 m'],[2,'2 km']],S.radius)
    + labSeg('how','How to search',[['scan','Measure every driver'],['one','Only the rider\'s cell'],['nine','The cell and its 8 neighbours']],S.how)
    + (S.how==='scan' ? '' : labSeg('prec','Geohash length',[[5,'5 letters (3.7 x 4.9 km here)'],[6,'6 letters (0.9 x 0.6 km here)'],[7,'7 letters (120 x 150 m here)']],S.prec)),
  model(S){
    const rider = this.riders[S.where], all = this.city(S.density), h = ghEncode(rider.lat, rider.lng, S.prec);
    const cells = S.how==='nine' ? ghNine(h) : S.how==='one' ? [h] : null, set = cells && new Set(cells);
    const truth = [], checked = [], found = [];
    all.forEach(d=>{
      d.km = geoKm(rider, d); const inR = d.km <= S.radius;
      const look = !set || set.has(ghEncode(d.lat, d.lng, S.prec));
      if(inR) truth.push(d); if(look) checked.push(d); if(look && inR) found.push(d);
    });
    const missed = truth.filter(d=> !found.includes(d)), sz = ghSize(S.prec);
    const cellH = sz.dLat*GEO_KM_LAT, cellW = sz.dLng*GEO_KM_LNG(rider.lat);
    found.sort((a, b)=> a.km - b.km);
    return {rider, all, h, cells, checked, found, missed, truth, cellH, cellW, nearest:found[0]};
  },
  view(S, M){
    const W = 560, H = 420, span = 5.6, k = W/span, r = M.rider, kx = GEO_KM_LNG(r.lat);
    const X = lng=> W/2 + (lng - r.lng)*kx*k, Y = lat=> H/2 - (lat - r.lat)*GEO_KM_LAT*k;
    let g = '';
    if(S.how!=='scan'){
      const sz = ghSize(S.prec), lo0 = r.lng - span/kx, lo1 = r.lng + span/kx, la0 = r.lat - span/GEO_KM_LAT, la1 = r.lat + span/GEO_KM_LAT;
      {
        for(let x = Math.floor((lo0 + 180)/sz.dLng)*sz.dLng - 180; x <= lo1; x += sz.dLng) g += `<line class="lx-geo-grid" x1="${X(x).toFixed(1)}" x2="${X(x).toFixed(1)}" y1="0" y2="${H}"/>`;
        for(let y = Math.floor((la0 + 90)/sz.dLat)*sz.dLat - 90; y <= la1; y += sz.dLat) g += `<line class="lx-geo-grid" y1="${Y(y).toFixed(1)}" y2="${Y(y).toFixed(1)}" x1="0" x2="${W}"/>`;
      }
      M.cells.forEach(c=>{ const b = ghBox(c); g += `<rect class="lx-geo-cell${c===M.h ? ' own' : ''}" x="${X(b.lo0).toFixed(1)}" y="${Y(b.la1).toFixed(1)}" width="${(X(b.lo1) - X(b.lo0)).toFixed(1)}" height="${(Y(b.la0) - Y(b.la1)).toFixed(1)}"/>`; });
      const own = ghBox(M.h); g += `<text class="lx-geo-lbl" x="${(X(own.lo0) + 4).toFixed(1)}" y="${(Y(own.la1) + 13).toFixed(1)}">${M.h}</text>`;
    }
    const chk = new Set(M.checked), fnd = new Set(M.found), mis = new Set(M.missed);
    M.all.forEach(d=>{ const x = X(d.lng), y = Y(d.lat); if(x < -4 || x > W + 4 || y < -4 || y > H + 4) return;
      const c = fnd.has(d) ? 'found' : mis.has(d) ? 'missed' : chk.has(d) ? 'checked' : 'idle';
      g += `<circle class="lx-geo-d ${c}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${c==='idle' ? 1.8 : c==='checked' ? 2.4 : 3.6}"/>`; });
    g += `<circle class="lx-geo-r" cx="${W/2}" cy="${H/2}" r="${(S.radius*k).toFixed(1)}"/><circle class="lx-geo-me" cx="${W/2}" cy="${H/2}" r="5"/>`;
    return `<div class="lx-geo"><svg viewBox="0 0 ${W} ${H}" class="lx-geo-map" role="img" aria-label="Map of drivers around the rider">${g}</svg>
      <div class="lx-pills"><span class="lx-pill">rider's cell <code>${ghEncode(r.lat, r.lng, 7)}</code></span><span class="lx-k g">found</span><span class="lx-k m">measured, outside the radius</span><span class="lx-k b">missed</span><span class="sd-mini">map is 5.6 km across</span></div></div>`;
  },
  nums: (S, M)=>[['Drivers measured', M.checked.length.toLocaleString('en'), M.checked.length > 500 ? 'bad' : ''], ['Found in radius', String(M.found.length), M.found.length ? 'good' : ''], ['Missed', String(M.missed.length), M.missed.length ? 'bad' : 'good'], ['Cell size', S.how==='scan' ? 'no cells' : `${geoFmtKm(M.cellW)} x ${geoFmtKm(M.cellH)}`]],
  say(S, M){
    const n = M.all.length.toLocaleString('en');
    if(S.how==='scan') return `Measuring every driver is always right, but it computes **${n}** distances for every search. With 50,000 searches a second that is the whole database's work.`;
    if(M.missed.length && S.how==='one') return `The search read only cell **${M.h}**, so **${M.missed.length}** driver${M.missed.length===1?'':'s'} inside the radius, just over the edge, ${M.missed.length===1?'was':'were'} never looked at.`;
    if(M.missed.length) return `The 9 cells are smaller than the ${geoFmtKm(S.radius)} radius (each is ${geoFmtKm(Math.min(M.cellW, M.cellH))} on its short side), so they do not reach the whole circle and **${M.missed.length}** drivers are missed. Pick cells at least as big as the radius.`;
    return `The search measured **${M.checked.length.toLocaleString('en')}** of ${n} drivers (${(100*M.checked.length/M.all.length).toFixed(1)}%) and found all **${M.found.length}** inside ${geoFmtKm(S.radius)}${M.nearest ? `; the nearest is **${geoFmtKm(M.nearest.km)}** away` : ''}.`;
  },
  goals: [
    {text:'Downtown, **measure every driver** and see how much work one search is.', test:S=> S.how==='scan' && S.density==='downtown', win:'2,001 distances for one rider. This is what a normal table has to do.'},
    {text:'Stand by a **cell edge**, search only the rider\'s cell, and **miss** a driver who is close.', test:(S,M)=> S.where==='edge' && S.how==='one' && M.missed.length > 0, win:'Cells have hard edges. Distance does not matter to a one-cell search.'},
    {text:'Downtown, find **every** driver within 500 m while measuring under **10%** of them.', test:(S,M)=> S.density==='downtown' && S.radius===0.5 && S.how==='nine' && !M.missed.length && M.checked.length < .1*M.all.length, win:'Nine cells at least as big as the radius: always complete, and only a few percent of the work.'},
    {text:'Use cells **smaller** than the radius and watch drivers go missing even with 9 cells.', test:(S,M)=> S.how==='nine' && M.missed.length > 0 && Math.min(M.cellW, M.cellH) < S.radius, win:'The 9 cells must cover the whole circle. Choose the cell size from the radius.'},
  ],
},
/* ---------- Stream processing: one real stream of clicks, counted in windows ---------- */
window: {
  intro: 'A stream of real-looking clicks: about **4 a second** for four minutes, each with the time it **happened** and the time it **arrived**. Most arrive within 2 seconds; some phones are on a train (5 to 25 s late) and a few were offline (60 to 100 s late). Choose how the processor counts the first two minutes, and compare every window with the true count.',
  init: ()=>({size:10, basis:'arrival', wm:0, late:'drop'}),
  stream(){
    if(this._ev) return this._ev;
    const rnd = labRng(99), ev = [];
    for(let t = 0; t < 250; t++){ const n = 2 + Math.floor(rnd()*5);
      for(let i = 0; i < n; i++){ const et = t + rnd(), r = rnd(), d = r < .9 ? .2 + rnd()*1.8 : r < .98 ? 5 + rnd()*20 : 60 + rnd()*40; ev.push({et, at:et + d}); } }
    ev.sort((a, b)=> a.at - b.at);
    return (this._ev = ev);
  },
  controls: S=> labSeg('basis','Group clicks by',[['arrival','When they arrived'],['event','When they happened']],S.basis)
    + labSeg('size','Window',[[10,'10 seconds'],[30,'30 seconds']],S.size)
    + (S.basis==='event' ? labSeg('wm','Watermark: wait past the window end',[[0,'0 s'],[5,'5 s'],[30,'30 s'],[120,'2 min']],S.wm)
      + labSeg('late','Clicks after a window closed',[['drop','Drop them'],['update','Send a correction']],S.late) : ''),
  model(S){
    const ev = this.stream(), N = Math.floor(120/S.size), truth = Array(N).fill(0), first = Array(N).fill(null), fin = Array(N).fill(0), emitAt = Array(N).fill(null);
    ev.forEach(e=>{ const w = Math.floor(e.et/S.size); if(w < N) truth[w]++; });
    let dropped = 0, updates = 0, late = 0;
    if(S.basis==='arrival'){
      ev.forEach(e=>{ const w = Math.floor(e.at/S.size); if(w < N) fin[w]++; });
      for(let w = 0; w < N; w++){ first[w] = fin[w]; emitAt[w] = (w + 1)*S.size; }
    } else {
      const closed = Array(N).fill(false); let maxEt = -1, next = 0;
      ev.forEach(e=>{
        maxEt = Math.max(maxEt, e.et); const w = Math.floor(e.et/S.size);
        if(w < N){ if(closed[w]){ late++; if(S.late==='update'){ fin[w]++; updates++; } else dropped++; } else fin[w]++; }
        while(next < N && (next + 1)*S.size <= maxEt - S.wm){ closed[next] = true; first[next] = fin[next]; emitAt[next] = e.at; next++; }
      });
    }
    const delays = emitAt.map((t, w)=> t - (w + 1)*S.size), delay = delays.reduce((a, b)=> a + b, 0)/N;
    const rightFirst = first.filter((c, w)=> c===truth[w]).length, rightFinal = fin.filter((c, w)=> c===truth[w]).length;
    const total = truth.reduce((a, b)=> a + b, 0), lateIn = ev.filter(e=> e.et < 120 && e.at - e.et > 5).length;
    return {N, truth, first, fin, dropped, updates, late, delay, rightFirst, rightFinal, total, lateIn};
  },
  view(S, M){
    const W = 560, H = 190, pad = 22, bw = (W - 8)/M.N, mx = Math.max(...M.truth, ...M.fin)*1.12;
    const Y = v=> H - pad - v/mx*(H - pad - 8);
    let g = '';
    for(let w = 0; w < M.N; w++){
      const x = 4 + w*bw, cw = bw*.62, ok1 = M.first[w]===M.truth[w], okF = M.fin[w]===M.truth[w];
      g += `<rect class="lx-sw-true" x="${(x + bw*.19).toFixed(1)}" y="${Y(M.truth[w]).toFixed(1)}" width="${cw.toFixed(1)}" height="${(H - pad - Y(M.truth[w])).toFixed(1)}"/>`;
      g += `<rect class="lx-sw-got ${ok1 ? 'ok' : 'bad'}" x="${(x + bw*.29).toFixed(1)}" y="${Y(M.first[w]).toFixed(1)}" width="${(cw*.68).toFixed(1)}" height="${(H - pad - Y(M.first[w])).toFixed(1)}"/>`;
      if(M.fin[w]!==M.first[w]) g += `<line class="lx-sw-fix ${okF ? 'ok' : 'bad'}" x1="${(x + bw*.14).toFixed(1)}" x2="${(x + bw*.86).toFixed(1)}" y1="${Y(M.fin[w]).toFixed(1)}" y2="${Y(M.fin[w]).toFixed(1)}"/>`;
      if(bw > 30 || w % 2 === 0) g += `<text class="lx-sw-t" x="${(x + bw/2).toFixed(1)}" y="${H - 6}">${w*S.size}s</text>`;
    }
    return `<div class="lx-sw"><svg viewBox="0 0 ${W} ${H}" class="lx-sw-svg" role="img" aria-label="Count per window compared with the true count">${g}</svg>
      <div class="lx-pills"><span class="lx-k m">true count</span><span class="lx-k g">first result, right</span><span class="lx-k b">first result, wrong</span>${S.basis==='event' && S.late==='update' ? '<span class="sd-mini">line: after corrections</span>' : ''}</div>
      <p class="sd-mini">${M.total.toLocaleString('en')} clicks happened in these two minutes; ${M.lateIn} of them arrived more than 5 seconds late.</p></div>`;
  },
  nums: (S, M)=>[['Windows right at first', `${M.rightFirst} of ${M.N}`, M.rightFirst===M.N ? 'good' : 'bad'], ['Right after corrections', `${M.rightFinal} of ${M.N}`, M.rightFinal===M.N ? 'good' : ''], ['Late clicks dropped', String(M.dropped), M.dropped ? 'bad' : 'good'], ['First result after', labMsF(M.delay*1000), M.delay > 30 ? 'bad' : '']],
  say(S, M){
    if(S.basis==='arrival') return `Grouping by arrival puts every late click in a later window, so **${M.N - M.rightFirst}** of ${M.N} windows are wrong. Results are instant, and wrong.`;
    if(S.late==='drop' && M.dropped) return `A watermark of ${S.wm} s closes each window ${S.wm} s after it ends, about **${Math.round(M.delay)} s** after on average. **${M.dropped}** clicks came later still and were dropped.`;
    if(S.late==='update' && M.updates) return `First results come about **${Math.round(M.delay)} s** after each window ends; **${M.updates}** late clicks were sent as corrections, so ${M.rightFinal} of ${M.N} windows end up right.`;
    return `Waiting ${S.wm} s past each window catches every late click, but every result waits about **${Math.round(M.delay)} s**.`;
  },
  goals: [
    {text:'Group by **arrival time** and see windows come out wrong.', test:(S,M)=> S.basis==='arrival' && M.rightFirst < M.N, win:'Slow networks move clicks into the wrong window.'},
    {text:'Group by event time with a **0 s** watermark and **drop** late clicks.', test:(S,M)=> S.basis==='event' && S.wm===0 && S.late==='drop' && M.dropped > 0, win:'Fast, but every straggler is lost.'},
    {text:'Get **every** window right in the end, with first results within **10 seconds**.', test:(S,M)=> S.basis==='event' && M.rightFinal===M.N && M.delay <= 10, win:'A short watermark plus corrections: quick numbers that become exact.'},
    {text:'Get every window right in the **first** result, and see the delay it costs.', test:(S,M)=> S.basis==='event' && M.rightFirst===M.N, win:'Waiting two minutes catches everything, and makes every result two minutes late.'},
  ],
},
/* ---------- Distributed locks: a lease timeline with pauses, crashes and fencing ---------- */
lease: {
  intro: 'Two booking servers want the last seat. **A** takes the lock at 0 s with a lease and needs 2 seconds of work; **B** asks at 0.5 s and waits. A renews its lease every third of the lease while it is running. Choose the lease, what happens to A, and whether the seat database checks **fencing tokens**. The timeline is worked out step by step from those rules.',
  init: ()=>({ttl:10, what:'pause20', fence:'off'}),
  controls: S=> labSeg('ttl','Lease',[[5,'5 s'],[10,'10 s'],[30,'30 s']],S.ttl)
    + labSeg('what','What happens to server A',[['ok','Nothing, it finishes'],['pause8','Freezes for 8 s at 1 s (GC)'],['pause20','Freezes for 20 s at 1 s'],['crash','Crashes at 1 s']],S.what)
    + labSeg('fence','Seat database',[['off','Accepts any write'],['on','Checks fencing tokens']],S.fence),
  model(S){
    const T = S.ttl, ev = [], bars = [];
    const P = {pause8:8, pause20:20}[S.what] || 0, crash = S.what==='crash';
    let maxTok = 32, owners = [], refused = 0, bGot = null, aEnd, leaseEnd;
    /* A: takes the lock at 0 with token 33 */
    ev.push([0, 'A', 'takes the lock · token 33']);
    if(crash){ aEnd = 1; leaseEnd = T; bars.push(['A', 0, 1, 'run'], ['A', 1, 36, 'dead']); ev.push([1, 'A', 'crashes; renewals stop']); }
    else if(P && 1 + P > T){                       /* the lease runs out during the pause */
      leaseEnd = T; bars.push(['A', 0, 1, 'run'], ['A', 1, 1 + P, 'pause'], ['A', 1 + P, 2 + P, 'run']); ev.push([1, 'A', `freezes for ${P} s`]);
    } else {                                       /* A keeps (or regains) the lease and finishes */
      const done = 2 + P; leaseEnd = done + .2;
      bars.push(['A', 0, Math.min(1, done), 'run']); if(P) bars.push(['A', 1, 1 + P, 'pause'], ['A', 1 + P, done, 'run']); else bars.push(['A', 1, done, 'run']);
      if(P) ev.push([1, 'A', `freezes for ${P} s, wakes at ${1 + P} s and renews in time`]);
    }
    bars.push(['Lock', 0, leaseEnd, 'a']);
    /* B gets the lock when A releases it or the lease expires */
    bGot = leaseEnd; ev.push([bGot, 'B', (P && 1 + P > T) || crash ? `lease expired at ${T} s · B takes the lock · token 34` : `A released · B takes the lock · token 34`]);
    bars.push(['B', .5, bGot, 'wait'], ['B', bGot, bGot + 1, 'run'], ['Lock', bGot, bGot + 1.2, 'b']);
    /* the writes, in time order */
    const writes = [];
    if(!crash) writes.push({t: 2 + P, who:'A', tok:33, sawFree: true});
    writes.push({t: bGot + 1, who:'B', tok:34, sawFree: null});
    writes.sort((a, b)=> a.t - b.t);
    writes.forEach(w=>{
      if(w.sawFree===null) w.sawFree = !owners.length;          /* B checks the seat inside its lock */
      if(!w.sawFree){ ev.push([w.t, w.who, 'sees F12 sold · tells its buyer it is gone']); w.res = 'gone'; return; }
      if(S.fence==='on' && w.tok < maxTok){ refused++; ev.push([w.t, w.who, `write with token ${w.tok} refused: ${maxTok} already seen`]); w.res = 'refused'; return; }
      maxTok = Math.max(maxTok, w.tok); owners.push(w.who); w.res = 'sold';
      ev.push([w.t, w.who, owners.length > 1 ? `sells F12 again · token ${w.tok} · overwrites ${owners[0]}'s sale` : `sells F12 · token ${w.tok}`]);
    });
    ev.sort((a, b)=> a[0] - b[0]);
    const firstSale = writes.find(w=> w.res==='sold');
    return {ev, bars, writes, sold: owners.length, refused, bWait: bGot - .5, saleAt: firstSale ? firstSale.t : null, end: Math.max(...writes.map(w=> w.t)) + 1};
  },
  view(S, M){
    const W = 560, rows = ['A', 'Lock', 'B'], H = 30 + rows.length*34, tMax = Math.max(12, Math.ceil(M.end/5)*5), x = t=> 64 + t/tMax*(W - 76);
    let g = '';
    for(let t = 0; t <= tMax; t += tMax > 20 ? 5 : 2) g += `<line class="lx-tl-grid" x1="${x(t)}" x2="${x(t)}" y1="8" y2="${H - 18}"/><text class="lx-tl-t" x="${x(t)}" y="${H - 4}">${t}s</text>`;
    rows.forEach((r, i)=> g += `<text class="lx-tl-row" x="4" y="${30 + i*34}">${r==='Lock' ? 'Lock held by' : 'Server ' + r}</text>`);
    M.bars.forEach(([r, a, b, k])=>{ const i = rows.indexOf(r), y = 18 + i*34; b = Math.min(b, tMax);
      g += `<rect class="lx-tl-b ${k}" x="${x(a).toFixed(1)}" y="${y}" width="${Math.max(2, x(b) - x(a)).toFixed(1)}" height="18" rx="4"/>`;
      if(r==='Lock' && x(b) - x(a) > 28) g += `<text class="lx-tl-in" x="${(x(a) + 6).toFixed(1)}" y="${y + 13}">${k==='a' ? 'A · 33' : 'B · 34'}</text>`; });
    M.writes.forEach(w=>{ const i = rows.indexOf(w.who), cx = x(Math.min(w.t, tMax)), cy = 27 + i*34;
      g += `<circle class="lx-tl-w ${w.res==='sold' ? (M.sold > 1 ? 'bad' : 'good') : w.res==='refused' ? 'stop' : 'gone'}" cx="${cx.toFixed(1)}" cy="${cy}" r="6"/>`; });
    return `<div class="lx-tl"><svg viewBox="0 0 ${W} ${H}" class="lx-tl-svg" role="img" aria-label="Timeline of the two servers and the lock">${g}</svg>
      <div class="lx-pills"><span class="lx-k tl-run">working</span><span class="lx-k tl-pause">frozen</span><span class="lx-k tl-wait">waiting for the lock</span><span class="lx-k g">sale written</span></div>
      <ol class="lx-tl-ev">${M.ev.map(([t, who, what])=> `<li><code>${(Math.round(t*10)/10).toString().padStart(4, ' ')} s</code><b>${who}</b><span>${esc(what)}</span></li>`).join('')}</ol></div>`;
  },
  nums: (S, M)=>[['Buyers told they got F12', String(M.sold), M.sold > 1 ? 'bad' : 'good'], ['Stale writes refused', String(M.refused), M.refused ? 'good' : ''], ['B waited for the lock', labMsF(M.bWait*1000), M.bWait > 15 ? 'bad' : ''], ['Seat sold at', M.saleAt===null ? 'never' : labMsF(M.saleAt*1000)]],
  say(S, M){
    if(M.sold > 1) return `A froze longer than its ${S.ttl} s lease. The lock went to B, B sold the seat, then A woke up and sold it **again**. Two buyers were told F12 is theirs.`;
    if(M.refused) return 'A woke up after its lease had passed to B and tried to write with token **33**. The database had already seen **34**, so it refused: one seat, one owner.';
    if(S.what==='crash') return `A crashed holding the lock. Nobody could sell F12 until its ${S.ttl} s lease ran out; B waited **${labMsF(M.bWait*1000)}**. Shorter leases recover faster.`;
    if(S.what!=='ok') return `A froze for ${S.what==='pause8' ? 8 : 20} s, but the ${S.ttl} s lease had not run out, so A renewed it when it woke and nobody else got the lock. B simply waited longer.`;
    return 'A takes the lock, sells the seat in 2 seconds and releases it. B gets the lock, sees the seat is sold and tells its buyer.';
  },
  goals: [
    {text:'Let A **freeze longer than its lease** with no fencing, and sell F12 **twice**.', test:(S,M)=> M.sold > 1, win:'A lease frees the lock, but cannot stop a holder who does not know it slept.'},
    {text:'Same freeze, but have the database **refuse** A\'s stale write.', test:(S,M)=> M.refused > 0 && M.sold===1, win:'Fencing tokens: the resource, not the sleeper, decides.'},
    {text:'Crash A with a **30 s** lease and see how long the seat is stuck.', test:(S,M)=> S.what==='crash' && S.ttl===30, win:'Long leases make crashes expensive: nobody can sell until it expires.'},
    {text:'With a **5 s** lease and fencing on, freeze A for 8 s and still sell exactly once.', test:(S,M)=> S.ttl===5 && S.fence==='on' && S.what==='pause8' && M.sold===1, win:'Short leases for quick recovery, fencing for safety: both together.'},
  ],
},
/* ---------- Monitoring and alerts: an SLO, its error budget and two alert rules over 12 hours ---------- */
slo: {
  intro: 'Twelve hours of checkout traffic at a steady rate. At **1:00** something goes wrong. Pick the incident, the **SLO** and the alert rule, and see when (or whether) someone is paged, and how much of the month\'s **error budget** the incident used. Every number is worked out minute by minute.',
  init: ()=>({inc:'blip', slo:99.9, rule:'static'}),
  INC: {outage:['Full outage: 100% errors for 3 min', 1, 3], deploy:['Bad deploy: 5% errors for 20 min', .05, 20], leak:['Slow leak: 0.8% errors for 8 h', .008, 480], blip:['Blip: 2% errors for 6 min', .02, 6]},
  controls(S){ return labSeg('inc','What goes wrong at 1:00',Object.entries(this.INC).map(([k, v])=> [k, v[0]]),S.inc)
    + labSeg('slo','SLO: checkouts that succeed over 30 days',[[99.9,'99.9%'],[99.99,'99.99%']],S.slo)
    + labSeg('rule','Alert rule',[['static','Errors above 1% for 5 min'],['burn','Error-budget burn rate']],S.rule); },
  model(S){
    const [, rate, dur] = this.INC[S.inc], N = 720, start = 60, base = .0001, err = [];
    for(let m = 0; m < N; m++) err.push(m >= start && m < start + dur ? rate : base);
    const pre = [0]; err.forEach(e=> pre.push(pre[pre.length - 1] + e));
    const avg = (m, w)=> (pre[m + 1] - pre[Math.max(0, m + 1 - w)] + base*Math.max(0, w - m - 1)) / w;   /* before the chart starts, errors were at the base rate */
    const allow = 1 - S.slo/100, burn = (m, w)=> avg(m, w)/allow;
    let page = null, ticket = null;
    for(let m = start; m < N; m++){
      if(S.rule==='static'){ if(page===null && m >= 4 && [0,1,2,3,4].every(k=> err[m - k] > .01)) page = m; }
      else {
        if(page===null && burn(m, 60) >= 14.4 && burn(m, 5) >= 14.4) page = m;
        if(ticket===null && burn(m, 360) >= 6 && burn(m, 30) >= 6) ticket = m;
      }
    }
    const bad = err.slice(start, start + dur).reduce((a, b)=> a + b, 0);       /* minutes of full outage the incident is worth */
    const budget = allow*43200, used = bad/budget;
    return {err, start, dur, rate, page: page===null ? null : page - start + 1, ticket: ticket===null || (page!==null && page <= ticket) ? null : ticket - start + 1, used, budget, allow, peakBurn: rate/allow};
  },
  view(S, M){
    const W = 560, H = 170, L = 44, top = 10, bot = 24, x = m=> L + m/720*(W - L - 6), lg = v=> Math.log10(Math.max(v, 1e-4));
    const y = v=> top + (0 - lg(v))/4*(H - top - bot);                       /* 100% at the top, 0.01% at the bottom */
    let g = '';
    [[1, '100%'], [.01, '1%'], [.0001, '0.01%']].forEach(([v, t])=> g += `<line class="lx-tl-grid" x1="${L}" x2="${W - 6}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}"/><text class="lx-slo-ax" x="${L - 6}" y="${(y(v) + 4).toFixed(1)}">${t}</text>`);
    for(let h = 0; h <= 12; h += 2) g += `<text class="lx-tl-t" x="${x(h*60).toFixed(1)}" y="${H - 6}">${h}:00</text>`;
    g += `<line class="lx-slo-allow" x1="${L}" x2="${W - 6}" y1="${y(M.allow).toFixed(1)}" y2="${y(M.allow).toFixed(1)}"/><text class="lx-slo-note" x="${W - 8}" y="${(y(M.allow) - 4).toFixed(1)}">SLO allows ${(M.allow*100).toFixed(2).replace(/0+$/, '')}%</text>`;
    g += `<polyline class="lx-slo-line" points="${M.err.map((e, m)=> `${x(m).toFixed(1)},${y(e).toFixed(1)}`).join(' ')}"/>`;
    const mark = (t, cls, txt)=>{ const m = M.start + t - 1; g += `<line class="lx-slo-mk ${cls}" x1="${x(m).toFixed(1)}" x2="${x(m).toFixed(1)}" y1="${top}" y2="${H - bot}"/><text class="lx-slo-mt ${cls}" x="${(x(m) + 4).toFixed(1)}" y="${top + 10}">${txt}</text>`; };
    if(M.page!==null) mark(M.page, 'page', 'page');
    if(M.ticket!==null) mark(M.ticket, 'ticket', 'ticket');
    const pct = Math.min(1, M.used);
    return `<div class="lx-slo"><svg viewBox="0 0 ${W} ${H}" class="lx-tl-svg" role="img" aria-label="Error rate over twelve hours">${g}</svg>
      <div class="lx-slo-bud"><span>Monthly error budget: ${M.budget >= 10 ? Math.round(M.budget) : (Math.round(M.budget*10)/10)} minutes of full outage</span><div class="lx-track"><i class="${M.used > .05 ? 'lx-bad' : 'lx-ref'}" style="width:${(pct*100).toFixed(1)}%"></i><b>${(M.used*100).toFixed(M.used < .1 ? 1 : 0)}% used by this incident</b></div></div></div>`;
  },
  nums(S, M){ const t = v=> v===null ? 'never' : v < 60 ? v + ' min' : (Math.round(v/6)/10) + ' h';
    return [['Budget used', (M.used*100).toFixed(M.used < .1 ? 1 : 0) + '%', M.used > .05 ? 'bad' : ''], ['Burn rate at peak', (Math.round(M.peakBurn*10)/10) + 'x'], ['Paged after', t(M.page), M.page===null && M.used > .05 ? 'bad' : M.page!==null && M.used < .01 ? 'bad' : M.page!==null ? 'good' : ''], ['Ticket after', S.rule==='static' ? 'no tickets' : t(M.ticket)]]; },
  say(S, M){
    const pct = (M.used*100).toFixed(M.used < .1 ? 1 : 0) + '%';
    if(S.rule==='static' && M.page!==null && M.used < .01) return `Someone is woken up for an incident that used only **${pct}** of the month's budget. Pages like this teach people to ignore pages.`;
    if(S.rule==='static' && M.page===null && M.used > .05) return `The threshold rule never fired, yet the incident used **${pct}** of the month's error budget. ${S.inc==='outage' ? 'It was over before the 5 minutes were up.' : 'It never went above 1%.'}`;
    if(S.rule==='burn' && M.page!==null) return `The budget was burning **${Math.round(M.peakBurn)}x** faster than the SLO allows, so the page fired after **${M.page} min**. This one needs a person now.`;
    if(S.rule==='burn' && M.ticket!==null) return `Too slow to need anyone at night, too big to ignore: a **ticket** opened after ${(Math.round(M.ticket/6)/10)} h, to fix during working hours.`;
    if(M.page===null && M.used < .01) return `No alert: the incident used only **${pct}** of the budget, and nobody needed to act.`;
    return `The incident used **${pct}** of the monthly budget${M.page!==null ? ` and paged after ${M.page} min` : ''}.`;
  },
  goals: [
    {text:'With the **threshold** rule, get paged for a **blip** that uses under 1% of the budget.', test:(S,M)=> S.rule==='static' && M.page!==null && M.used < .01, win:'A noisy page: fixed itself, cost almost nothing, woke someone up.'},
    {text:'Find an incident the threshold rule **never** pages for, though it uses over 5% of the budget.', test:(S,M)=> S.rule==='static' && M.page===null && M.used > .05, win:'Short total outages and slow leaks both slip past a fixed threshold.'},
    {text:'With the **burn-rate** rule, get paged for the full outage within **2 minutes**.', test:(S,M)=> S.rule==='burn' && S.inc==='outage' && M.page!==null && M.page <= 2, win:'Fast burn over both 1 hour and 5 minutes: quick to fire, quick to clear.'},
    {text:'With the burn-rate rule at **99.9%**, see the slow leak open a **ticket** instead of a page.', test:(S,M)=> S.rule==='burn' && S.inc==='leak' && S.slo===99.9 && M.ticket!==null && M.page===null, win:'Slow burns get fixed in working hours. Nobody is woken up for them.'},
  ],
},
/* ---------- Authentication: a real signed token, and what each choice costs at scale ---------- */
jwt: {
  intro: 'One million signed-in students, each making a request about every 10 seconds: **100,000** requests a second. Pick how each request proves who it is. The token below is real: signed with HMAC-SHA256 by a secret key made in your browser just now, and checked the way a gateway would.',
  init(){ const S = {how:'jwt15', tamper:false}; setTimeout(()=> jwtPrep(S)); return S; },
  changed(S){ jwtPrep(S); },
  controls: S=> labSeg('how','Proof on each request',[['session','Session id, looked up in Redis'],['jwt15','JWT for 15 min, plus refresh token'],['jwt24','JWT for 24 hours']],S.how)
    + (S.how==='session' ? '' : `<div class="lab-grp"><span class="lab-grp-h">Try to cheat</span>${labBtn('tamper', S.tamper ? 'Put the real payload back' : 'Change role to admin in the payload')}</div>`),
  act: { tamper(S){ S.tamper = !S.tamper; jwtPrep(S); } },
  model(S){
    const users = 1e6, rps = 1e5, exp = S.how==='jwt24' ? 86400 : 900;
    return {rps, lookups: S.how==='session' ? rps : 0, refresh: S.how==='session' ? 0 : users/exp, stolen: S.how==='session' ? 0 : exp, tok: S.tok};
  },
  view(S, M){
    const T = M.tok;
    if(!T) return `<p class="sd-mini">Signing a token…</p>`;
    if(T.err) return `<p class="sd-mini">${esc(T.err)}</p>`;
    if(S.how==='session') return `<div class="lx-tok"><div class="lx-h">What the browser sends</div><code class="lx-tok-raw">Cookie: sid=<b class="s">${JWT.sid}</b></code>
      <div class="lx-h">What the session store holds</div><code class="lx-tok-raw">sess:${JWT.sid.slice(0, 8)}… → {"user": "u_4812", "expires": "in 7 days"}</code>
      <p class="sd-mini">128 random bits from your browser's secure random generator. It means nothing on its own: the gateway must look it up on every request, and deleting the record logs the user out everywhere at once.</p></div>`;
    const json = JSON.stringify(T.claims, null, 2).replace(/"role": "admin"/, '<b class="bad">"role": "admin"</b>');
    return `<div class="lx-tok"><div class="lx-h">The token in the cookie: header . payload . signature</div><code class="lx-tok-raw"><span class="h">${T.head}</span>.<span class="p${S.tamper ? ' bad' : ''}">${T.body}</span>.<span class="s">${T.sig}</span></code>
      <div class="lx-cols"><div><div class="lx-h">Payload, readable by anyone</div><pre class="lx-tok-json">${json}</pre></div>
      <div><div class="lx-h">What the gateway decides</div><div class="lx-tok-v ${T.valid ? 'ok' : 'bad'}"><b>${T.valid ? 'Signature matches: request accepted' : 'Signature does not match: 401, rejected'}</b><span>${T.valid ? `user u_4812, role ${esc(T.claims.role)}, expires ${new Date(T.claims.exp*1000).toLocaleTimeString('en-GB', {hour:'2-digit', minute:'2-digit'})}` : 'The payload was changed after signing. Without the key, nobody can make a matching signature.'}</span></div>
      <p class="sd-mini">Checking a signature took about <b>${JWT.us ? (Math.round(JWT.us*10)/10) : '…'} µs</b> in your browser (average of 300 checks), with no lookup.</p></div></div></div>`;
  },
  nums(S, M){ return [['Store lookups', labBig(M.lookups) + ' / s', M.lookups ? 'bad' : 'good'], ['Token refreshes', labBig(M.refresh) + ' / s'], ['A stolen token works after logout for', M.stolen ? (M.stolen >= 3600 ? 'up to 24 h' : 'up to 15 min') : '0 s', M.stolen >= 3600 ? 'bad' : M.stolen ? '' : 'good'], ['Revocable', S.how==='session' ? 'instantly' : 'refresh token only']]; },
  say(S, M){
    if(S.how==='session') return 'Every request costs one store lookup, **100,000** a second here, but logging out or banning a user takes effect on the very next request.';
    if(S.tamper && M.tok && !M.tok.valid) return 'The payload now says **admin**, but the signature was made over the original payload. The gateway recomputes it, it does not match, and the request is rejected.';
    if(S.how==='jwt24') return 'No lookups at all, but a token copied by a thief keeps working for **up to 24 hours** after the user logs out. Nothing is stored, so nothing can be deleted.';
    return `No lookups on the hot path; about **${labBig(M.refresh)}** refreshes a second, each checked against the store, so a stolen token works for at most 15 minutes after logout.`;
  },
  goals: [
    {text:'Change the role to **admin** and see the gateway **reject** the token.', test:(S,M)=> S.tamper && M.tok && M.tok.valid===false, win:'The signature covers the payload. Only the key holder can sign a change.'},
    {text:'Find the choice where a stolen token works for **24 hours** after logout.', test:(S,M)=> S.how==='jwt24', win:'Long-lived JWTs cannot be revoked. Keep access tokens short.'},
    {text:'Find the choice that revokes **instantly**, and what it costs per second.', test:(S,M)=> S.how==='session', win:'Sessions: instant logout, one fast lookup on every request.'},
    {text:'Get **zero** lookups per request with revocation within **15 minutes**.', test:(S,M)=> S.how==='jwt15' && !M.lookups, win:'Short access tokens plus a revocable refresh token: the common middle ground.'},
  ],
},
/* ---------- Bloom filters: a real bit array, real hashes, false positives measured on 1,000 URLs ---------- */
bloom: {
  intro: 'A real Bloom filter. Add some crawled URLs, then check **1,000 URLs that were never added** and count how many it wrongly calls "probably seen". Change the number of bits, hashes and URLs and compare the measured rate with the formula **(1 − e^(−k·n/m))^k**.',
  init: ()=>({m:512, k:3, n:40, probe:0, foundFP:false}),
  changed(S){ S.probe = 0; },
  controls: S=> labSeg('m','Bits in the filter (m)',[[128,'128'],[512,'512'],[2048,'2,048']],S.m)
    + labSeg('k','Hashes per URL (k)',[[1,'1'],[3,'3'],[6,'6'],[10,'10']],S.k)
    + labSeg('n','URLs added (n)',[[10,'10'],[40,'40'],[120,'120']],S.n)
    + `<div class="lab-grp"><span class="lab-grp-h">Check a URL</span><div class="lx-bl-btns">${labBtn('next', 'Check the next new URL')}${labBtn('added', 'Check an added URL')}</div></div>`,
  act: { next(S){ S.probe = Math.max(1, S.probe + 1); }, added(S){ S.probe = 0; } },
  pos(url, S){ const out = []; for(let i = 0; i < S.k; i++) out.push(labHash(i + '|' + url) % S.m); return out; },   /* k independent hashes */
  build(S, k){
    const T = {...S, k}, bits = new Uint8Array(S.m);
    for(let i = 0; i < S.n; i++) this.pos(`https://news.example/story/${i}`, T).forEach(p=> bits[p] = 1);
    let fp = 0; for(let j = 0; j < 1000; j++) if(this.pos(`https://blog.example/post/${j}`, T).every(p=> bits[p])) fp++;
    return {bits, fp};
  },
  model(S){
    const {bits, fp} = this.build(S, S.k), set = bits.reduce((a, b)=> a + b, 0), pred = Math.pow(1 - Math.exp(-S.k*S.n/S.m), S.k);
    const url = S.probe ? `https://blog.example/post/${S.probe - 1}` : 'https://news.example/story/0', pos = this.pos(url, S), hit = pos.every(p=> bits[p]);
    if(S.probe && hit) S.foundFP = true;
    const best = Math.max(1, Math.round(S.m/S.n*Math.LN2));
    return {bits, fp, set, pred, url, pos, hit, best, fp3: S.k===10 ? this.build(S, 3).fp : null};
  },
  view(S, M){
    const cols = S.m===128 ? 16 : S.m===512 ? 32 : 64, rows = S.m/cols, sz = S.m===2048 ? 8 : S.m===512 ? 14 : 26, W = cols*sz, H = rows*sz, on = new Set(M.pos);
    let g = '';
    for(let i = 0; i < S.m; i++){ const x = (i % cols)*sz, y = Math.floor(i/cols)*sz;
      g += `<rect class="lx-bl-b${M.bits[i] ? ' on' : ''}${on.has(i) ? ' pr' + (M.bits[i] ? '' : ' zero') : ''}" x="${x + 1}" y="${y + 1}" width="${sz - 2}" height="${sz - 2}" rx="${sz > 10 ? 2 : 1}"/>`; }
    const verdict = M.hit ? (S.probe ? '<b class="lx-bl-v fp">All its bits are 1: "probably seen". It was never added, so this is a false positive.</b>' : '<b class="lx-bl-v ok">All its bits are 1: "probably seen". Correct, it was added.</b>')
      : '<b class="lx-bl-v no">At least one of its bits is 0: "definitely not seen".</b>';
    return `<div class="lx-bl"><div class="lx-h">${S.m.toLocaleString('en')} bits, ${M.set} set to 1 (${Math.round(100*M.set/S.m)}%)</div>
      <svg viewBox="0 0 ${W} ${H}" class="lx-bl-svg" style="max-width:${Math.min(560, W*2)}px" role="img" aria-label="The bit array">${g}</svg>
      <div class="lx-bl-q"><code>${esc(M.url)}</code><span>hashes to bits ${M.pos.join(', ')}</span>${verdict}</div></div>`;
  },
  nums: (S, M)=>[['False positives, measured', `${M.fp} of 1,000`, M.fp > 300 ? 'bad' : M.fp < 10 ? 'good' : ''], ['Formula predicts', (M.pred*100).toFixed(M.pred < .01 ? 2 : 1) + '%'], ['Bits per URL', (Math.round(S.m/S.n*10)/10).toString()], ['Best k for this size', String(M.best), S.k===M.best ? 'good' : '']],
  say(S, M){
    const r = (M.fp/10).toFixed(1);
    if(M.set/S.m > .85) return `The filter is **${Math.round(100*M.set/S.m)}%** ones, so almost any URL finds all its ${S.k} bits set: **${r}%** false positives. It is overfull for ${S.n} URLs.`;
    if(S.k > M.best*1.5) return `Each URL sets ${S.k} bits, which fills the array faster than it helps. For ${(Math.round(S.m/S.n*10)/10)} bits per URL the best is about **${M.best}** hashes.`;
    return `${S.n} URLs in ${S.m.toLocaleString('en')} bits with ${S.k} hash${S.k===1?'':'es'}: **${r}%** of never-added URLs are wrongly "probably seen", close to the formula's ${(M.pred*100).toFixed(1)}%. Added URLs are never missed.`;
  },
  goals: [
    {text:'Overfill the filter until over **30%** of new URLs are false positives.', test:(S,M)=> M.fp > 300, win:'Too few bits per item: almost every check says "probably".'},
    {text:'Hold **120** URLs with under **1%** false positives, measured.', test:(S,M)=> S.n===120 && M.fp < 10, win:'About 17 bits per URL and 6 hashes. Bits per item is what matters.'},
    {text:'With **512** bits and **120** URLs, show that **10** hashes is worse than **3**.', test:(S,M)=> S.m===512 && S.n===120 && S.k===10 && M.fp3!==null && M.fp > M.fp3, win:'More hashes fill the array faster. The best k is (m/n) × ln 2.'},
    {text:'Check new URLs until you catch a **false positive** yourself. A fuller filter makes it quicker.', test:S=> S.foundFP, win:'All of its bits were set by other URLs. Rare with enough bits, never zero.'},
  ],
},
});
