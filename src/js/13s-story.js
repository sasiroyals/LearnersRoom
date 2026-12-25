/* 13s-story.js: live chapters. A live chapter is one board that never resets: each step changes the settings of a
   running model, and the parts, the traffic, the numbers and the picture beside them follow from the model.

   A chapter registers in SD_LIVE (13t-latency.js is the first) with:
     base            the settings before the first step; a step's `set` in the lesson file changes some of them
     solve(c)        the numbers of a setting (stuck: more arrives than can leave)
     scene(c)        the parts and wires it needs, and where they stand
     run(c, n)       n simulated requests; dots(...) where each is at a moment, so the traffic is the model itself
     diff, panels, cards, words for what changed, the picture for a step and the four numbers on top
     operate         the controls, goals and explanations of Operate It
   Everything on the board stays in the page from step to step: parts drop in, slide or leave, never redraw. */
import { $, RM, esc, store } from './00-core.js';
import { sdFmt } from './12-design.js';
import { SD_RIG } from './12-parts.js';
import { LAT_BASE, LAT_PANELS, LAT_PLACES, latDiff, latDots, latMs, latRun, latScene, latSolve } from './13t-latency.js';
import { RIG_KINDS } from './17-rig.js';
import { s3Floor, s3Grid, s3Image, s3Light, s3Picture, s3Plate, s3Road } from './17b-scene.js';

const ST_K = 100, ST_YAW = -.4, ST_SLOW = 25, ST_F = s3Floor(ST_K, ST_YAW, ST_K, ST_K, 0, 0), ST_PLATE = s3Plate(ST_F);
export const SD_LIVE = {};
const st = {host:null, raf:null, nodes:new Map(), wires:new Map(), cam:null, dots:[], t:0, paused:false};
export const stStop = ()=>{ if(st.raf) cancelAnimationFrame(st.raf); st.raf = null; };
export const stOn = ()=> !!st.raf;

/* the settings after k steps of a chapter */
export function stCfg(S, k){ const L = SD_LIVE[S.live], c = Object.assign({}, L.base); for(let i = 0; i < k; i++) Object.assign(c, S.step[i].set || {}); if(!k) c.off = 1; return L.fix ? L.fix(c) : c; }

/* ---------- mounting ---------- */
export function stMount(host, L, label){
  stStop();
  host.innerHTML = `<div class="st-stage" id="st-stage"><svg class="sd-svg st-svg" id="st-svg" role="img" aria-label="${esc(label)}"><defs>${s3Grid(ST_F, 'st-fl')}</defs><g class="st-world"><rect class="s3-floor" x="-4000" y="-4000" width="8000" height="8000" fill="url(#st-fl)"/><g class="st-wires"></g><g class="st-nodes"></g><g class="st-dots"></g></g></svg>
    <dl class="st-cards" id="st-cards" aria-live="off"></dl>
    <div class="st-tools"><button type="button" class="ghost" id="st-replay"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.6-5.9M4 4v5h5"/></svg>Replay</button><button type="button" class="ghost" id="st-pause" aria-pressed="false">Pause</button></div>
    <p class="st-legend" aria-label="What the dots are"><span class="req">request</span><span class="res">answer</span><span class="wait">waiting</span><i>Shown ${ST_SLOW} times slower than real life</i></p>
    <div class="st-panel" id="st-panel" hidden></div></div>`;
  Object.assign(st, {host, L, svg:$('#st-svg'), world:host.querySelector('.st-world'), nodes:new Map(), wires:new Map(), cam:null, dots:[], paused:false, c:null, q:null, t:0, shown:{}});
  st.gW = host.querySelector('.st-wires'); st.gN = host.querySelector('.st-nodes'); st.gD = host.querySelector('.st-dots');
  /* a phone's board is too small for it: the picture stands under the words (under the board in Operate It), so Next never moves */
  if(innerWidth <= 640){ const old = document.querySelector('.st-under'); if(old) old.remove(); const p = $('#st-panel'), cap = $('#sd-cap'); (cap && host.id==='sd-canvas' ? cap : $('#st-stage')).after(p); p.classList.add('st-under'); }
  $('#st-pause').onclick = ()=>{ st.paused = !st.paused; const b = $('#st-pause'); b.textContent = st.paused ? 'Resume' : 'Pause'; b.setAttribute('aria-pressed', st.paused); };
  $('#st-replay').onclick = ()=>{ if(st.paused) $('#st-pause').click(); if(st.replay) st.replay(); };
  let W = 0; if(window.ResizeObserver) new ResizeObserver(()=>{ const box = $('#st-stage'); if(st.host!==host || !box) return; const w = box.clientWidth; if(w!==W){ W = w; if(st.c) stFrame(false); } }).observe($('#st-stage'));
}

/* ---------- a setting on the board ---------- */
export function stSet(c, o = {}){
  const L = st.L, go = o.animate && !RM, was = st.M; st.c = c; st.M = L.solve(c); st.sc = L.scene(c, innerWidth <= 640); st.key = o.panel;
  const now = performance.now(), seen = new Set(); let late = 0;
  st.sc.nodes.forEach(n=>{
    seen.add(n.id); let g = st.nodes.get(n.id);
    const look = JSON.stringify([n.kind, n.n || 1, n.down || 0, n.state==='over', n.state==='dead']);
    if(!g){ g = {x:n.x, y:n.y, el:null}; st.nodes.set(n.id, g); stNode(g, n, go, late++*130); }
    else { if(g.look!==look || g.n.label!==n.label || g.n.tag!==n.tag || g.n.state!==n.state) stPaint(g, n, go && (g.look!==look || g.n.label!==n.label)); }
    g.look = look; g.n = n; g.from = [g.x, g.y]; g.to = [n.x, n.y]; g.t0 = go ? now : -1e9;
  });
  [...st.nodes].forEach(([id, g])=>{ if(!seen.has(id)){ st.nodes.delete(id); g.el.classList.add('st-gone'); setTimeout(()=> g.el.remove(), go ? 420 : 0); } });
  const keys = new Set(st.sc.edges.map(e=> e.join('|')));
  [...st.wires].forEach(([k, w])=>{ if(!keys.has(k)){ st.wires.delete(k); w.el.remove(); } });
  st.sc.edges.forEach(([a, b])=>{ const k = a + '|' + b; if(st.wires.has(k)) return; const el = document.createElementNS('http://www.w3.org/2000/svg', 'path'); el.setAttribute('class', 'st-wire' + (go ? ' grow' : '')); el.setAttribute('pathLength', 1); if(go) el.style.setProperty('--at', (late*130 + 260) + 'ms'); st.gW.append(el); st.wires.set(k, {a, b, el}); });
  /* new traffic for the new setting. A full system starts in its everyday state; one that cannot keep up starts empty, so the line is seen growing */
  st.q = L.run(c, 4000, 1 + (st.runs = (st.runs || 0) + 1)); st.t = st.M.stuck ? c.rtt/2 : 900 + c.rtt; st.hold = go && late ? now + 650 : 0;
  stCards(go && was); stPanel(); stFrame(go);
  if(!st.raf) st.raf = requestAnimationFrame(stTick);
  if(RM){ stPlace(now); stLive(); }
}
function stNode(g, n, go, at){
  const el = document.createElementNS('http://www.w3.org/2000/svg', 'g'), tint = RIG_KINDS[SD_RIG[n.kind] || n.kind].tint;
  el.setAttribute('class', `sd-node st-node${go ? ' new' : ''}${n.small ? ' small' : ''}`); el.dataset.node = n.id; el.style.setProperty('--k', tint); el.style.setProperty('--at', at + 'ms');
  el.innerHTML = `<g class="st-in"><g class="sd-spot">${s3Image(ST_F, s3Light(tint), 's3-light')}<path class="sd-box" d="${ST_PLATE}"/></g><path class="sd-ring" d="${ST_PLATE}"/><g class="rig-g"></g></g><g class="st-px st-name" transform="translate(0,${.42*ST_K})"><text class="sd-lbl" text-anchor="middle" y="15"></text><g class="st-pips"></g></g><g class="st-px st-tag" transform="translate(0,${-.98*ST_K})"></g>`;
  g.el = el; st.gN.append(el); g.n = n; stPaint(g, n, false);
}
function stPaint(g, n, ring){
  const el = g.el, tint = RIG_KINDS[SD_RIG[n.kind] || n.kind].tint;
  el.querySelector('.rig-g').innerHTML = s3Image(ST_F, s3Picture(n.kind, tint, {n:n.n, down:n.down, bad:n.state==='over', yaw:ST_YAW}), 's3-pic');
  el.querySelector('.sd-lbl').textContent = n.label; el.dataset.state = n.state || '';
  const w = n.tag ? n.tag.length*7.1 + 26 : 0; el.querySelector('.st-tag').setAttribute('transform', `translate(0,${(n.low ? .42 : -.98)*ST_K})`);
  el.querySelector('.st-tag').innerHTML = n.tag ? `<g><g transform="translate(0,${n.low ? 47 : 0})"><rect x="${-w/2}" y="-22" width="${w}" height="20" rx="10"/><circle cx="${-w/2 + 11}" cy="-12" r="3.5"/><text x="${7}" y="-8" text-anchor="middle">${esc(n.tag)}</text></g></g>` : '';
  el.querySelector('.st-pips').innerHTML = n.pips ? [0, 1, 2, 3].map(i=> `<circle cx="${(i - 1.5)*11}" cy="27" r="3.6"/>`).join('') : '';
  if(ring){ const r = el.querySelector('.sd-ring'), c = r.cloneNode(); c.style.setProperty('--at', '0ms'); r.replaceWith(c); }
}

/* ---------- the camera: as close as it can be while no part is under the numbers, the picture or the edge ---------- */
function stFrame(go){
  const box = $('#st-stage'); if(!box) return; const W = box.clientWidth, H = box.clientHeight; if(!W || !H) return;
  const rel = e=>{ const r = e.getBoundingClientRect(), b = box.getBoundingClientRect(); return {x:r.left - b.left, y:r.top - b.top, w:r.width, h:r.height}; };
  const busy = [$('#st-cards'), box.querySelector('.st-tools'), $('#st-panel'), box.querySelector('.st-legend')].filter(e=> e && !e.hidden && e.offsetWidth).map(rel);
  const parts = st.sc.nodes.map(n=>{ const p = ST_F.at(n.x, n.y); return {x:p.x, y:p.y, name:Math.max(n.label.length*7.4, (n.tag || '').length*7.1 + 26)/2 + 4, word:n.label.length*3.7 + 4, foot:n.low ? 66 : n.pips ? 34 : 20, tag:n.tag && !n.low ? 40 : 0}; });
  const at = (p, s, x, y)=> ({l:p.x*s + x - Math.max(.74*ST_K*s, p.name), r:p.x*s + x + Math.max(.74*ST_K*s, p.name), t:p.y*s + y - .98*ST_K*s - p.tag, b:p.y*s + y + .42*ST_K*s + p.foot});
  let best = null; box.classList.remove('tight');
  /* a very small phone: first everything, then without the notes over the parts and the worker dots (the numbers above say the same) */
  for(const tight of [false, true]) for(let s = 1.1; s >= .14 && !best; s -= .04){
    if(tight && !box.classList.contains('tight')){ box.classList.add('tight'); parts.forEach(p=>{ p.tag = 0; p.foot = 20; p.name = p.word; }); }
    const B = parts.map(p=> at(p, s, 0, 0)), l = Math.min(...B.map(b=> b.l)), r = Math.max(...B.map(b=> b.r)), t = Math.min(...B.map(b=> b.t)), b = Math.max(...B.map(q=> q.b)); if(r - l > W - 16 || b - t > H - 12) continue;
    for(let i = 0; i <= 14; i++) for(let j = 0; j <= 14; j++){
      const x = 8 - l + (W - 16 - (r - l))*i/14, y = 6 - t + (H - 12 - (b - t))*j/14;
      const hit = B.some(q=> busy.some(o=> q.l + x < o.x + o.w + 6 && q.r + x > o.x - 6 && q.t + y < o.y + o.h + 4 && q.b + y > o.y - 4)); if(hit) continue;
      const off = Math.abs(i - 7) + Math.abs(j - 7); if(!best || off < best.off) best = {s, x, y, off};
    }
  }
  if(!best){ const c = parts.reduce((a, p)=> [a[0] + p.x/parts.length, a[1] + p.y/parts.length], [0, 0]); best = {s:.36, x:W/2 - c[0]*.36, y:H/2 - c[1]*.36}; }
  st.svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  st.camFrom = go && st.cam ? Object.assign({}, st.cam) : best; st.camTo = best; st.camT = go && st.cam ? performance.now() : -1e9; stCam(performance.now());
}
const stEase = k=> k < .5 ? 4*k*k*k : 1 - Math.pow(2 - 2*k, 3)/2, stPart = (now, t0, D)=> Math.max(0, Math.min(1, (now - t0)/D));
function stCam(now){
  const k = stEase(stPart(now, st.camT, 750)), a = st.camFrom, b = st.camTo; st.cam = {s:a.s + (b.s - a.s)*k, x:a.x + (b.x - a.x)*k, y:a.y + (b.y - a.y)*k};
  st.world.setAttribute('transform', `translate(${st.cam.x.toFixed(2)} ${st.cam.y.toFixed(2)}) scale(${st.cam.s.toFixed(4)})`);
  st.world.style.setProperty('--px', (1/st.cam.s).toFixed(4));
}
/* where parts stand now, and the wires between them */
function stPlace(now){
  st.nodes.forEach(g=>{ const k = stEase(stPart(now, g.t0, 750)); g.x = g.from[0] + (g.to[0] - g.from[0])*k; g.y = g.from[1] + (g.to[1] - g.from[1])*k; const p = g.p = ST_F.at(g.x, g.y), s = `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`; if(g.s!==s){ g.s = s; g.el.setAttribute('transform', s); } });
  const o = [...st.nodes.values()].sort((a, b)=> a.p.y - b.p.y).map(g=> g.n.id).join(); if(o!==st.order){ st.order = o; [...st.nodes.values()].sort((a, b)=> a.p.y - b.p.y).forEach(g=> st.gN.append(g.el)); }
  st.wires.forEach(w=>{ const A = st.nodes.get(w.a), B = st.nodes.get(w.b); if(!A || !B) return; const key = A.s + B.s; if(w.key===key) return; w.key = key;
    const P = w.P = s3Road(ST_F, A.p, B.p); w.el.setAttribute('d', `M${P[0]}C${P[1]} ${P[2]} ${P[3]}`);
    w.at = t=>{ const u = 1 - t, a = u*u*u, b = 3*u*u*t, c = 3*u*t*t, d = t*t*t; return [a*P[0][0] + b*P[1][0] + c*P[2][0] + d*P[3][0], a*P[0][1] + b*P[1][1] + c*P[2][1] + d*P[3][1]]; };
    w.len = Math.hypot(P[3][0] - P[0][0], P[3][1] - P[0][1]) || 1; });
}

/* ---------- time ---------- */
function stTick(now){
  if(!st.host || !st.host.isConnected || !$('#st-stage')) return stStop();
  const dt = Math.min(60, now - (st.last || now)); st.last = now;
  if(now - st.camT < 900) stCam(now);
  stPlace(now); stCount(now);
  if(!document.hidden && !RM && !st.paused && now > st.hold) st.t += dt/ST_SLOW;
  if(!RM) stLive();
  st.raf = requestAnimationFrame(stTick);
}
function stLive(){
  if(!st.cam) return;   /* the board is not on screen yet */
  const q = st.q, L = st.L; if(!q) return; if(RM) stPlace(performance.now());
  if(st.t > q[q.length - 1].t0 - 50 || st.M.stuck && st.t > 12000){ q.lo = 0; st.t = st.M.stuck ? st.c.rtt/2 : 900 + st.c.rtt; }
  let i = 0; const dot = (x, y, cls, r)=>{ let d = st.dots[i]; if(!d){ d = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); st.gD.append(d); st.dots.push(d); } i++; if(d._c!==cls){ d._c = cls; d.setAttribute('class', 'st-dot ' + cls); } d.setAttribute('cx', x.toFixed(1)); d.setAttribute('cy', y.toFixed(1)); d.setAttribute('r', (r || 4.5)/st.cam.s); };
  const quiet = performance.now() < st.hold, slow = new Set(), pips = {};
  const wire = (a, b)=> st.wires.get(a + '|' + b);
  const asked = new Set(), seen = L.dots(st.c, st.sc, q, st.t,
    (a, b, f, cls)=>{ const w = wire(a, b); if(!w || !w.at || quiet) return; const [x, y] = w.at(Math.max(0, Math.min(1, f))), side = cls==='res' ? 5/st.cam.s : -5/st.cam.s; dot(x, y + side*.55, cls); },
    (id, from, n)=>{ asked.add(id); const w = wire(from, id) || [...st.wires.values()].find(v=> v.b===id); const g = st.nodes.get(id); if(!w || !w.at || !g) return;
      const gap = 11/st.cam.s/w.len, room = Math.max(3, Math.floor(.92/gap)), k = quiet ? 0 : Math.min(n, room); for(let j = 0; j < k; j++){ const [x, y] = w.at(1 - .02 - j*gap); dot(x, y - 3/st.cam.s, 'wait', 5); }
      stBadge(g, n > 1 && !quiet ? n + ' waiting' : ''); },
    (id, v)=>{ if(v==='slow') slow.add(id); else pips[id] = v; });
  for(let j = i; j < st.dots.length; j++) if(st.dots[j]._c!=='off'){ st.dots[j]._c = 'off'; st.dots[j].setAttribute('class', 'st-dot off'); }
  st.nodes.forEach((g, id)=>{ if(g.badge && !asked.has(id)) stBadge(g, ''); if(g.n.pips){ const n = pips[id] || 0; if(g.lit!==n){ g.lit = n; g.el.querySelectorAll('.st-pips circle').forEach((c, j)=> c.classList.toggle('on', j < n)); } } const s = slow.has(id); if(g.slow!==s){ g.slow = s; g.el.classList.toggle('st-slow', s); } });
  st.seen = seen; const e = st.host.querySelector('[data-live=now]');
  if(performance.now() - (st.said || 0) > 250){ st.said = performance.now(); if(e) e.textContent = seen.now; if(st.M.stuck){ const c = $('#st-cards [data-c="p99"] dd'); const wait = 1000*(seen.queue + seen.rows)/st.M.out; if(c) c.textContent = latMs(wait) + ' ↑'; } }
}
function stBadge(g, t){ if(g.badge===t) return; g.badge = t; let b = g.el.querySelector('.st-badge'); if(!t){ if(b) b.remove(); return; }
  if(!b){ b = document.createElementNS('http://www.w3.org/2000/svg', 'g'); b.setAttribute('class', 'st-badge'); g.el.querySelector('.st-tag').after(b); b.outerHTML = `<g class="st-px st-badge" transform="translate(0,${(g.n.low ? .42 : -.98)*ST_K})"><g><text text-anchor="middle" y="${g.n.low ? 62 : g.n.tag ? -28 : -8}"></text></g></g>`; b = g.el.querySelector('.st-badge'); }
  b.querySelector('text').textContent = t; }

/* ---------- the numbers on top: they count from the last value to the new one ---------- */
function stCards(go){
  const el = $('#st-cards'), C = st.L.cards(st.c, st.M), t0 = performance.now(); el.hidden = !!st.c.off; st.host.querySelector('.st-legend').hidden = !!st.c.off;
  if(el.children.length!==C.length) el.innerHTML = C.map(c=> `<div data-c="${c.k}"><dt>${esc(c.t)}</dt><dd></dd></div>`).join('');
  C.forEach((c, i)=>{ const d = el.children[i], old = st.shown[c.k]; d.className = c.tone || ''; d.querySelector('dt').textContent = c.t; d.classList.toggle('st-ch', !!go && old!=null && c.fmt(old)!==c.fmt(c.v)); c.el = d.querySelector('dd'); c.from = go && old!=null && isFinite(old) && isFinite(c.v) ? old : c.v; c.t0 = t0; st.shown[c.k] = c.v; });
  st.cards = C; stCount(go ? t0 : t0 + 1e4);
}
function stCount(now){ if(!st.cards) return; let live = false; st.cards.forEach(c=>{ if(st.M.stuck && c.k==='p99' && c.done) return; const k = stEase(stPart(now, c.t0, 700)); if(k < 1) live = true; else c.done = true; c.el.textContent = c.fmt(c.from + (c.v - c.from)*k); }); if(!live) st.cards = null; }
function stPanel(){ const el = $('#st-panel'), p = st.key && st.L.panels[st.key]; el.hidden = !p; if(!p) return; const [t, h] = p(st.c, st.M); el.innerHTML = `<h3>${esc(t)}</h3>${h}`; }

/* ---------- Watch It ---------- */
export function stShow(S, k, animate){
  const host = $('#sd-canvas'), L = SD_LIVE[S.live], s = k ? S.step[k - 1] : null;
  if(st.host!==host || !$('#st-stage')){ stMount(host, L, S.title); }
  st.replay = ()=>{ if(k){ stSet(stCfg(S, k - 1), {panel:k > 1 ? S.step[k - 2].panel : null}); setTimeout(()=>{ if(st.host===host && $('#st-stage')) stSet(stCfg(S, k), {animate:true, panel:s.panel}); }, 500); } else stSet(stCfg(S, 0)); };
  stSet(stCfg(S, k), {animate, panel:s && s.panel});
}
/* the words of a step: a title, two or three sentences, the idea to keep, and what the step changed (from the model) */
export function stWords(S, k){
  const L = SD_LIVE[S.live], n = S.step.length;
  if(!k) return `<div class="sd-count">${n} steps</div><h2 class="st-t">${esc(S.title)}</h2><p>${sdFmt(S.intro)}</p>`;
  const s = S.step[k - 1], a = stCfg(S, k - 1), b = stCfg(S, k), D = k > 1 ? L.diff(a, L.solve(a), b, L.solve(b)) : [];
  return `<div class="sd-count">Step <b>${k}</b> of ${n}<span class="st-kind ${esc(s.kind)}">${esc(s.kind)}</span></div><h2 class="st-t">${esc(s.t)}</h2><p>${sdFmt(s.say)}</p>`
    + (D.length ? `<div class="st-diff"><h3>What changed</h3><dl>${D.map(d=> `<div${d.good==null ? '' : ` class="${d.good ? 'good' : 'bad'}"`}><dt>${esc(d.t)}</dt><dd>${esc(d.x)} <span aria-label="to">→</span> <b>${esc(d.y)}</b></dd></div>`).join('')}</dl></div>` : '')
    + (s.idea ? `<p class="st-idea"><b>Keep this</b> ${sdFmt(s.idea)}</p>` : '');
}

/* ---------- Operate It ---------- */
export function stOperate(id){
  const L = SD_LIVE[id], O = L.operate, root = $('#sd-playground'), key = 'lr.sd.live.' + id, done = new Set(JSON.parse(store.get(key) || '[]'));
  let S = Object.assign({}, L.base, O.start), panel = O.panels[0][0];
  root.innerHTML = `<div class="st-op"><div class="st-board"><div id="st-host"></div><div class="st-why" id="st-why" aria-live="polite"></div></div><aside class="st-side"><div class="st-goals" id="st-goals"></div><div class="st-ctl" id="st-ctl"></div></aside></div>`;
  stMount($('#st-host'), L, 'The live system');
  const apply = go=>{ stSet(L.fix(S), {animate:go, panel}); $('#st-why').innerHTML = `<h3>Why it behaves like this</h3><p>${sdFmt(O.why(st.c, st.M))}</p>`; let hit = null;
    O.goals.forEach((g, i)=>{ if(!done.has(i) && g.test(st.c, st.M)){ done.add(i); hit = i; } }); if(hit!=null) store.set(key, JSON.stringify([...done])); goals(hit); };
  const goals = hit=>{ const all = $('#st-goals details'), open = !!all && all.open, next = O.goals.findIndex((g, i)=> !done.has(i)); $('#st-goals').innerHTML = `<h3>Try this <span>${done.size} of ${O.goals.length} done</span></h3>${hit!=null ? `<p class="st-won"><b>Done.</b> ${sdFmt(O.goals[hit].win)}</p>` : ''}${next >= 0 ? `<p class="st-next">${sdFmt(O.goals[next].text)}</p>` : '<p class="st-next">All done. Keep changing things and see what breaks first.</p>'}<details${open ? ' open' : ''}><summary>All ${O.goals.length} goals</summary><ol>${O.goals.map((g, i)=> `<li class="${done.has(i) ? 'done' : i===next ? 'on' : ''}${i===hit ? ' just' : ''}"><span class="st-gn">${done.has(i) ? '✓' : i + 1}</span><div>${sdFmt(g.text)}${done.has(i) ? `<p>${sdFmt(g.win)}</p>` : ''}</div></li>`).join('')}</ol></details>`; };
  const seg = (k, label, opts)=> `<div class="lab-grp"><span class="lab-grp-h">${esc(label)}</span><div class="seg-tabs" role="group" aria-label="${esc(label)}">${opts.map(([v, t])=> `<button type="button" data-k="${k}" data-v="${esc(JSON.stringify(v))}" aria-pressed="${JSON.stringify(k==='panel' ? panel : S[k])===JSON.stringify(v)}">${esc(t)}</button>`).join('')}</div></div>`;
  const ctl = ()=>{
    const el = $('#st-ctl'), lg = v=> Math.round(1000*Math.log(v/O.rps[0])/Math.log(O.rps[1]/O.rps[0]));
    el.innerHTML = `<label class="lab-grp st-range"><span class="lab-grp-h">Traffic <output id="st-rps-o">${S.rps.toLocaleString('en')} a second</output></span><input type="range" id="st-rps" min="0" max="1000" value="${lg(S.rps)}" aria-label="Requests a second"></label>
      <div class="st-srv"><span class="lab-grp-h">App servers</span><div class="st-srv-b"><button type="button" class="btn" data-act="less" aria-label="Remove a server" ${S.n < 2 ? 'disabled' : ''}>−</button><b>${S.n}</b><button type="button" class="btn" data-act="more" aria-label="Add a server" ${S.n >= O.most ? 'disabled' : ''}>+</button></div><button type="button" class="btn st-kill" data-act="kill" ${S.n - S.down < 1 ? 'disabled' : ''}>Kill a server</button><button type="button" class="btn" data-act="heal" ${S.down ? '' : 'disabled'}>Bring it back</button></div>
      ${O.segs.filter(g=> !g.when || g.when(S)).map(g=> seg(g.k, g.t, g.o)).join('')}${seg('panel', 'Picture on the board', O.panels)}
      <button type="button" class="ghost st-reset" data-act="reset">Start again</button>`;
    $('#st-rps').oninput = e=>{ const v = O.rps[0]*Math.pow(O.rps[1]/O.rps[0], e.target.value/1000); S.rps = v < 100 ? Math.round(v/5)*5 : Math.round(v/10)*10; $('#st-rps-o').textContent = S.rps.toLocaleString('en') + ' a second'; clearTimeout(st.wait); st.wait = setTimeout(()=>{ if($('#st-host')) apply(true); }, 60); };
    el.querySelectorAll('[data-k]').forEach(b=> b.onclick = ()=>{ const v = JSON.parse(b.dataset.v); if(b.dataset.k==='panel') panel = v; else S[b.dataset.k] = v; ctl(); apply(true); const same = [...el.querySelectorAll('[data-k]')].find(x=> x.dataset.k===b.dataset.k && x.dataset.v===b.dataset.v); if(same) same.focus(); });
    el.querySelectorAll('[data-act]').forEach(b=> b.onclick = ()=>{ const a = b.dataset.act; if(a==='more') S.n++; if(a==='less'){ S.n--; S.down = Math.min(S.down, S.n - 1); } if(a==='kill') S.down++; if(a==='heal') S.down--; if(a==='reset'){ S = Object.assign({}, L.base, O.start); panel = O.panels[0][0]; } ctl(); apply(true); const same = el.querySelector(`[data-act="${a}"]:not([disabled])`); if(same) same.focus(); });
  };
  st.replay = ()=> stSet(st.c, {panel}); ctl(); apply(false);
}

/* ---------- Latency and throughput ---------- */
const stPct = v=> isFinite(v) ? Math.round(v*100) + '%' : 'none left', stN = v=> Math.round(v).toLocaleString('en');
SD_LIVE.latency = {
  base:LAT_BASE, solve:latSolve, scene:latScene, run:latRun, dots:latDots, diff:latDiff, panels:LAT_PANELS,
  fix:c=> Object.assign({}, c, {rtt:c.near ? LAT_PLACES.London.rtt : LAT_PLACES[c.place].rtt, rows:c.save==='batch' ? 20 : 1, hold:c.save==='batch' ? 25 : 0, db:c.save && c.save!=='off' ? 1 : 0}),
  cards:(c, M)=> [
    {k:'p50', t:'Half answered in', v:M.stuck ? NaN : M.p50, fmt:v=> isFinite(v) ? latMs(v) : 'no limit', tone:M.stuck ? 'bad' : ''},
    {k:'p99', t:M.stuck ? 'A new request waits' : 'Slowest 1% over', v:M.stuck ? NaN : M.p99, fmt:v=> isFinite(v) ? latMs(v) : '…', tone:M.stuck ? 'bad' : M.p99 > 4*(c.rtt + c.S) ? 'warm' : ''},
    {k:'out', t:'Answered', v:M.out, fmt:v=> stN(v) + '/s', tone:M.stuck ? 'bad' : ''},
    {k:'busy', t:'Servers busy', v:M.busy, fmt:stPct, tone:M.busy >= .9 ? 'bad' : M.busy >= .7 ? 'warm' : 'good'}],
  operate:{
    start:{rps:120, n:1, near:0, save:'off'}, rps:[10, 1200], most:6,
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
window.LR_LIVE = {state:()=> ({c:st.c, M:st.M, t:st.t, seen:st.seen, paused:st.paused, nodes:[...st.nodes.keys()], at:st.camTo}), chapters:()=> Object.keys(SD_LIVE), solve:(id, c)=> SD_LIVE[id].solve(c), cfg:stCfg, run:latRun};
