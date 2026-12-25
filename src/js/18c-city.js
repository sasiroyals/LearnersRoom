/* 18c-city.js: the first thing on the home page. A drafting plan of a shop's system lies flat on the paper; as the page
   opens the sheet tilts, the parts rise out of their outlines and the system starts to run.
   It is the same live model as ever: 18-home.js solves the design with RigModel (17-rig.js) and hands over {nodes, rps,
   cache, n, kill} and the solved M. The number of servers, each part's colour, the share of requests that Redis answers
   and the share that fail all come from M. A light stands for many requests (cityScale says how many).
   The words and the button beside it never wait for the drawing. With reduced motion the finished picture is drawn once. */
import { $, RM } from './00-core.js';
import { mode } from './00d-modes.js';
import { ISO_UP, isoBox, isoClamp, isoCyl, isoDraw, isoEase, isoHex, isoLight, isoMix, isoNear, isoP, isoPoly, isoPool, isoPop, isoRgb } from './18b-solid.js';

const CITY_W = 900, CITY_H = 452, CITY_K = 101, CITY_YAW = .5;   /* the drawing's own size; scaled to the room there is */
const AT = {users:[-4, 0], lb:[-1.75, 0], app:[1.05, 0], cache:[1.9, -2.75], db:[4.3, 0]};
const TINT = {users:isoHex('#3D6BE0'), lb:isoHex('#2F6FEB'), app:isoHex('#5B54E8'), cache:isoHex('#0F9488'), db:isoHex('#2E5BD8')};
const WARM = isoHex('#E8932B'), HOT = isoHex('#DB3340'), DEAD = [92, 96, 108];
const CITY_THEME = {
  dark:{ink:'237,238,240', grid:.075, plan:'255,138,76', shade:.5, glow:.42, req:'255,106,43', ans:'186,220,255', bad:'242,85,90', reqDot:'#FFE3D3', ansDot:'#FFFFFF', add:'lighter', track:.2},
  light:{ink:'15,17,21', grid:.085, plan:'194,65,12', shade:.2, glow:.3, req:'245,84,18', ans:'30,96,214', bad:'217,45,32', reqDot:'rgb(245,84,18)', ansDot:'rgb(30,96,214)', add:'source-over', track:.2}};

export const city = {host:null, cv:null, th:null, S:1, D:1, Q:1, w:0, h:0, raf:0, last:0, t:0, seen:true, spec:null, M:null, hooks:{}, hover:'', px:0, py:0, vx:0, vy:0,
  boxes:[], lights:[], acc:0, made:0, lift:{}, heat:{}, cache:0, lag:0, slow:0, frames:0, lbs:{}};

/* ---------- the plan: where everything stands ---------- */
/* the servers stand in rows, centred on their plate; the plate grows with them */
export function cityGrid(n){ const cols = Math.min(4, Math.ceil(Math.sqrt(n))), rows = Math.ceil(n/cols), gap = n > 12 ? .5 : .58; return {cols, rows, gap, at: i=>{ const r = Math.floor(i/cols), inRow = r===rows - 1 ? n - r*cols : cols; return [AT.app[0] + (r - (rows - 1)/2)*gap, AT.app[1] + ((i % cols) - (inRow - 1)/2)*gap]; }}; }
function cityPlate(id){ if(id!=='app') return id==='users' ? [.82, .82] : id==='lb' ? [.62, .62] : [.72, .72]; const g = cityGrid(city.spec.n); return [Math.max(.6, g.rows*g.gap/2 + .22), Math.max(.6, g.cols*g.gap/2 + .22)]; }
const heatOf = u=> u > 1 ? 1 : u > .85 ? .6 : u > .6 ? .28 : 0;
const heated = (col, h)=> h <= .5 ? isoMix(col, WARM, h*1.5) : isoMix(isoMix(col, WARM, .75), HOT, (h - .5)*1.9);

/* ---------- requests ---------- */
/* a light's trip: points on the floor, with where it turns back. Shares come from the solved model. */
export function cityTrip(rnd, M, S){
  const nd = M.node, lane = (rnd() - .5)*.12, U = AT.users, B = AT.lb, A = AT.app, alive = city.boxes.filter(b=> b.want && !b.dead), pass = r=> r && r.offered > 0 ? r.served/r.offered : 0;
  const go = [[U[0] + .7, U[1] + lane], [B[0], B[1] + lane]];
  if(!alive.length) return {go, fail:true};
  const b = alive[Math.floor(rnd()*alive.length)], cx = AT.cache[0] + lane; go.push([b.x, B[1] + lane], [b.x, b.y]);
  if(rnd() > pass(nd.app)) return {go, fail:true};
  const read = rnd() < S.reads;
  if(S.cache && read){ go.push([b.x, A[1] + lane], [cx, A[1] + lane], [cx, AT.cache[1] + .62]); if(rnd() < S.hit) return {go, fail:false}; go.push([cx, A[1] + lane]); }
  else go.push([b.x, A[1] + lane]);
  go.push([AT.db[0] - .6, A[1] + lane]);
  return {go, fail: rnd() > pass(nd.db)};
}
const lengths = pts=> pts.slice(1).map((p, i)=> Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]));
function along(l, d){ if(d < 0) return null; let i = 0; while(i < l.L.length && d > l.L[i]){ d -= l.L[i]; i++; } if(i >= l.L.length) return null; const a = l.pts[i], b = l.pts[i + 1], k = l.L[i] ? d/l.L[i] : 0; return [a[0] + (b[0] - a[0])*k, a[1] + (b[1] - a[1])*k, i >= l.turn]; }
function cityLight(){
  const T = cityTrip(Math.random, city.M, city.spec), back = T.fail ? [] : T.go.slice(0, -1).reverse().map(p=> [p[0] + .1, p[1] + .1]);
  const pts = T.go.concat(back); return {pts, L:lengths(pts), turn:T.go.length - 1, d:0, fail:T.fail, dead:0, end:T.go[T.go.length - 1]};
}
/* lights a second: more traffic, more lights, on a log scale, because thousands a second cannot be drawn one by one */
export const cityRate = rps=> 5 + 9*Math.log10(Math.max(1, rps/200));
export const cityScale = rps=> Math.max(1, Math.round(rps/cityRate(rps)/10)*10);

/* ---------- one frame ---------- */
function cityView(c, k){
  const open = RM ? 1 : isoEase((city.t - .35)/1.5);
  return {c, x: CITY_W*.5 - 12, y: CITY_H*.5 - 4*open, K: CITY_K*(.86 + .14*open), yaw: CITY_YAW*open + city.vx*.085*open, up: 1 - (1 - ISO_UP)*open - city.vy*.045*open, k};
}
const rise = i=> RM ? 1 : isoPop((city.t - .95 - i*.17)/.85);
export function cityDraw(){
  const cv = city.cv, c = cv.getContext('2d'), T = city.th, k = city.S*city.D, M = city.M, S = city.spec; if(!T || !M) return;
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.setTransform(k, 0, 0, k, (cv.width - CITY_W*k)/2, (cv.height - CITY_H*k)/2); c.lineCap = 'round'; c.lineJoin = 'round';
  const v = cityView(c), plan = RM ? 1 : isoEase(city.t/.95), ink = (a)=> `rgba(${T.ink},${a})`;
  /* the sheet: a drafting grid that fades into the page's own paper */
  const g = c.createRadialGradient(v.x, v.y, 40, v.x, v.y, 470); g.addColorStop(0, ink(T.grid*1.5)); g.addColorStop(.55, ink(T.grid)); g.addColorStop(1, ink(0));
  c.strokeStyle = g; c.lineWidth = 1; c.beginPath(); for(let i = -6; i <= 6; i++){ const a = isoP(v, i, -6), b = isoP(v, i, 6), p = isoP(v, -6, i), q = isoP(v, 6, i); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); } c.globalAlpha = plan; c.stroke(); c.globalAlpha = 1;
  /* the tracks between the parts */
  const flow = (from, to, share, i)=>{ const w = 1.4 + 2.2*Math.sqrt(share); isoDraw(v, [AT[from], AT[to]], plan*1.6 - i*.15, `rgba(${T.req},${T.track + .16*Math.sqrt(share)})`, w); };
  const share = id=> M.node[id] ? isoClamp(M.node[id].offered/Math.max(1, M.rps)) : 0;
  flow('users', 'lb', 1, 0); flow('lb', 'app', 1, 1); if(city.cache > .02){ c.globalAlpha = city.cache; flow('app', 'cache', share('cache'), 2); c.globalAlpha = 1; } flow('app', 'db', share('db'), 3);
  /* each part's outline, drawn first, like the plan it came from */
  ['users', 'lb', 'app', 'cache', 'db'].forEach((id, i)=> cityOutline(v, id, plan*1.7 - i*.16));
  /* light and shade on the floor */
  const parts = ['users', 'lb', 'cache', 'db'];
  parts.concat('app').forEach((id, i)=>{ const r = id==='app' ? rise(2) : rise(['users', 'lb', 'app', 'cache', 'db'].indexOf(id)), a = id==='cache' ? city.cache : 1, [hx, hy] = cityPlate(id), big = Math.max(hx, hy), p = AT[id], h = city.heat[id] || 0;
    isoPool(v, p[0] + .1, p[1] + .1, big*1.7, heated(TINT[id], h), T.glow*r*a*(1 + (city.lift[id] || 0)*.7)); isoPool(v, p[0] + .16, p[1] + .16, big*1.05, [0, 0, 0], T.shade*r*a); });
  cityLights(v, T);
  /* the solids, far ones first */
  const draw = [];
  parts.forEach(id=> draw.push([isoNear(v, AT[id][0], AT[id][1]), ()=> citySolid(v, id, T)]));
  city.boxes.forEach(b=> draw.push([isoNear(v, b.x, b.y), ()=> cityServer(v, b)]));
  draw.sort((a, b)=> a[0] - b[0]).forEach(d=> d[1]());
  cityLabels(v);
}
function cityOutline(v, id, part){
  const [hx, hy] = cityPlate(id), [x, y] = AT[id], T = city.th, hov = city.lift[id] || 0, off = id==='cache' ? 1 - city.cache : 0, c = v.c;
  if(off > .5) c.setLineDash([5, 6]);
  isoDraw(v, [[x - hx, y + hy], [x + hx, y + hy], [x + hx, y - hy], [x - hx, y - hy], [x - hx, y + hy]], part, `rgba(${hov > .05 || part < 1 ? T.plan : T.ink},${(part < 1 ? .75 : .2 + hov*.6)})`, 1.2 + hov*.6);
  c.setLineDash([]);
}
function citySolid(v, id, T){
  const [x, y] = AT[id], i = {users:0, lb:1, cache:3, db:4}[id], r = rise(i), c = v.c, z = (city.lift[id] || 0)*.12, col = heated(TINT[id], city.heat[id] || 0); if(r <= .004) return;
  if(id==='users'){   /* a laptop and two phones */
    isoBox(v, x - .1, y - .32, .5, .035, .05*r, .05*r + .62*r, [54, 60, 78], {top:.4});
    isoPoly(v, [[x - .55, y - .28, .12*r], [x + .35, y - .28, .12*r], [x + .35, y - .28, .61*r], [x - .55, y - .28, .61*r]], isoRgb(isoMix(TINT.users, [255, 255, 255], .22)));
    for(let n = 0; n < 3; n++) isoPoly(v, [[x - .45, y - .28, (.5 - n*.12)*r], [x - .45 + [.5, .66, .34][n], y - .28, (.5 - n*.12)*r]], null, 'rgba(255,255,255,.75)', 2);
    isoBox(v, x - .1, y - .02, .5, .27, 0, .06*r, [120, 128, 150], {top:.55});
    [[.5, .5], [-.05, .56]].forEach(([a, b], n)=>{ isoBox(v, x + a, y + b, .13, .035, 0, .5*r, [54, 60, 78], {top:.4}); isoPoly(v, [[x + a - .1, y + b + .04, .05*r], [x + a + .1, y + b + .04, .05*r], [x + a + .1, y + b + .04, .45*r], [x + a - .1, y + b + .04, .45*r]], isoRgb(isoMix(n ? TINT.cache : [255, 122, 60], [255, 255, 255], .25))); });
  }
  if(id==='lb'){ isoCyl(v, x, y, .46, z, z + .16*r, isoMix(col, [20, 26, 40], .45)); isoCyl(v, x, y, .38, z + .16*r, z + .46*r, col);
    const h = z + .462*r, a = 'rgba(255,255,255,.95)'; if(r > .5){ isoPoly(v, [[x - .24, y, h], [x + .02, y, h]], null, a, 2.4); [-.2, 0, .2].forEach(d=>{ isoPoly(v, [[x + .02, y, h], [x + .22, y + d, h]], null, a, 2.4); const q = isoP(v, x + .22, y + d, h); c.fillStyle = a; c.beginPath(); c.arc(q[0], q[1], 2.6, 0, TAU2); c.fill(); }); } }
  if(id==='cache' && city.cache > .01){ const a = isoPop(city.cache)*r, fall = (1 - city.cache)*.5; c.save(); c.globalAlpha = Math.min(1, city.cache*1.4);
    [0, 1, 2].forEach(n=> isoBox(v, x, y, .44, .44, z + n*(.21*a + fall*n*.4), z + n*(.21*a + fall*n*.4) + .14*a, col));
    const t = isoP(v, x, y, z + 2*(.21*a) + .15*a); c.translate(t[0], t[1]); c.scale(1.05, .66); c.rotate(.25); c.fillStyle = '#fff'; c.beginPath(); [[4, -24], [-15, 5], [-2, 5], [-5, 24], [15, -6], [2, -6]].forEach((p, n)=> n ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fill(); c.restore(); }
  if(id==='db') [0, 1, 2].forEach(n=> isoCyl(v, x, y, .5, z + n*.29*r, z + n*.29*r + .24*r, col));
}
const TAU2 = Math.PI*2;
function cityServer(v, b){
  const r = b.h*rise(2); if(r < .01) return;
  const s = city.spec.n > 12 ? .175 : .205, c = v.c, z = (city.lift.app || 0)*.1, col = isoMix(heated(TINT.app, city.heat.app || 0), DEAD, b.off), H = (b.off > 0 ? .78 - .5*b.off : .78)*r;
  isoBox(v, b.x, b.y, s, s, z, z + H, col);
  if(r < .6 || v.up > .8) return;
  c.lineWidth = 1.7;
  for(let n = 0; n < (b.off > .5 ? 1 : 4); n++){ const on = b.off > .5 ? 0 : ((b.i*7 + n*5 + Math.floor(city.t*(2 + 5*isoClamp(city.M.node.app.util)))) % 7) > 1, h = z + H - .14 - n*.15, x0 = b.x - s*.7, y0 = b.y + s + .002;
    isoPoly(v, [[x0, y0, h], [x0 + s*.5, y0, h]], null, b.off > .5 ? 'rgba(242,85,90,.95)' : on ? 'rgba(190,255,220,.95)' : 'rgba(255,255,255,.28)', 1.8); isoPoly(v, [[x0 + s*.7, y0, h], [x0 + s*1.4, y0, h]], null, 'rgba(255,255,255,.22)', 1.6); }
}
function cityLights(v, T){
  const c = v.c;
  for(const l of city.lights){
    if(l.dead){ const p = isoP(v, l.end[0], l.end[1], .05), z = 5 + l.dead*7; c.strokeStyle = `rgba(${T.bad},${1 - l.dead})`; c.lineWidth = 2.4; c.beginPath(); c.moveTo(p[0] - z, p[1] - z); c.lineTo(p[0] + z, p[1] + z); c.moveTo(p[0] + z, p[1] - z); c.lineTo(p[0] - z, p[1] + z); c.stroke(); continue; }
    const a = along(l, l.d); if(!a) continue; const p = isoP(v, a[0], a[1], .05), col = a[2] ? T.ans : T.req; let q = p; c.globalCompositeOperation = T.add;
    for(let i = 1; i <= 4; i++){ const b = along(l, l.d - i*.09); if(!b) break; const z = isoP(v, b[0], b[1], .05); c.strokeStyle = `rgba(${col},${.55*(1 - i/5)})`; c.lineWidth = 4.6 - i*.8; c.beginPath(); c.moveTo(q[0], q[1]); c.lineTo(z[0], z[1]); c.stroke(); q = z; }
    c.globalCompositeOperation = 'source-over'; c.fillStyle = `rgba(${col},.22)`; c.beginPath(); c.arc(p[0], p[1], 8, 0, TAU2); c.fill(); c.fillStyle = a[2] ? T.ansDot : T.reqDot; c.beginPath(); c.arc(p[0], p[1], 2.8, 0, TAU2); c.fill();
  }
}
/* each part's name stands at the near corner of its plate; Redis is at the back, so its name stands above it, clear of
   Postgres. Names stay inside the drawing on a narrow screen. */
function cityLabels(v){
  const S = city.S, off = (city.w - CITY_W*S)/2, oy = (city.h - CITY_H*S)/2;
  for(const id in city.lbs){ const e = city.lbs[id], [hx, hy] = cityPlate(id), up = id==='cache', p = up ? isoP(v, AT.cache[0], AT.cache[1], .22 + .62*city.cache) : isoP(v, AT[id][0] + hx, AT[id][1] + hy);
    const half = (e._w || (e._w = e.offsetWidth))/2 + 4, x = Math.round(isoClamp(off + p[0]*S, half, city.w - half)*2)/2, y = Math.round((oy + p[1]*S + (up ? -10 : 6))*2)/2, k = x + ',' + y;
    if(e._k!==k){ e._k = k; e.style.transform = `translate(${x}px,${y}px) translate(-50%,${up ? '-100%' : '0'})`; } }
}

/* ---------- time ---------- */
export function cityStep(dt){
  city.t += dt; const S = city.spec, M = city.M, to = (v, w, k)=> v + (w - v)*(1 - Math.exp(-dt*k));
  city.vx = to(city.vx, city.px, 4); city.vy = to(city.vy, city.py, 4); city.cache = to(city.cache, S.cache ? 1 : 0, 6); if(Math.abs(city.cache - (S.cache ? 1 : 0)) < .003) city.cache = S.cache ? 1 : 0;
  for(const id in AT){ city.lift[id] = to(city.lift[id] || 0, city.hover===id ? 1 : 0, 10); const n = M.node[id]; city.heat[id] = to(city.heat[id] || 0, n && id!=='users' ? heatOf(n.util) : 0, 3); }
  const G = cityGrid(S.n); city.boxes.forEach(b=>{ if(b.want){ const p = G.at(b.i); b.x = to(b.x, p[0], 7); b.y = to(b.y, p[1], 7); } b.h = to(b.h, b.want ? 1 : 0, 8); b.off = to(b.off, b.dead ? 1 : 0, 7); });
  city.boxes = city.boxes.filter(b=> b.want || b.h > .02);
  if(city.t < 2.1 && !RM) return;
  city.acc += cityRate(S.rps)*dt; while(city.acc >= 1){ city.acc -= 1; if(city.lights.length < 160){ city.lights.push(cityLight()); city.made++; } }
  city.lights = city.lights.filter(l=>{ if(l.dead){ l.dead += dt*2.2; return l.dead < 1; } l.d += dt*3.1; const n = l.L.reduce((a, b)=> a + b, 0); if(l.d < n) return true; if(l.fail){ l.dead = .01; return true; } return false; });
}
export function cityStill(){ if(!city.th || !city.M) return; city.lights = []; city.t = 9; city.boxes = city.boxes.filter(b=> b.want); const G = cityGrid(city.spec.n); for(let i = 0; i < 130; i++) cityStep(.033); city.boxes.forEach(b=>{ const p = G.at(b.i); b.x = p[0]; b.y = p[1]; b.h = 1; }); cityDraw(); }
export function cityFrame(now){
  city.raf = 0; if(!city.seen || mode!=='home' || document.hidden) return;
  const gap = city.last ? now - city.last : 16; city.last = now; cityStep(Math.min(.033, gap/1000)); cityDraw();
  if(gap < 250 && city.t > 1){ city.frames++; city.slow += gap; if(city.frames >= 40){ city.lag = city.slow/city.frames > 24 ? city.lag + 1 : 0; if(city.lag > 1 && city.Q > .5){ city.lag = 0; city.Q -= .25; citySize(); } city.frames = city.slow = 0; } }
  city.raf = requestAnimationFrame(cityFrame);
}
export function cityKick(){ if(!city.cv || mode!=='home') return; if(RM) return cityStill(); if(!city.raf && city.seen && !document.hidden){ city.last = 0; city.frames = city.slow = 0; city.raf = requestAnimationFrame(cityFrame); } }
export function cityStop(){ if(city.raf){ cancelAnimationFrame(city.raf); city.raf = 0; } }

/* the model changed: servers come and go, a broken one goes dark, colours follow the load */
export function citySync(spec, M, words){
  city.spec = spec; city.M = M; const G = cityGrid(spec.n);
  for(let i = 0; i < spec.n; i++) if(!city.boxes.some(b=> b.i===i && b.want)){ const p = G.at(i); city.boxes.push({i, x:p[0], y:p[1], h: city.t < 1 ? 1 : 0, off:0, want:true, dead:false}); }
  city.boxes.forEach(b=>{ if(b.i >= spec.n) b.want = false; b.dead = b.want && b.i >= spec.n - spec.kill; });
  for(const id in city.lbs){ const e = city.lbs[id], w = words[id]; if(e.lastChild.textContent!==w[1]) { e.lastChild.textContent = w[1]; e._w = 0; } e.dataset.s = w[2] || ''; }
  if(RM) cityStill(); else cityKick();
}
export function citySize(){
  const w = city.host.clientWidth, h = city.host.clientHeight; if(!w || !h) return;
  city.th = CITY_THEME[document.documentElement.dataset.theme==='dark' ? 'dark' : 'light']; city.w = w; city.h = h; city.S = Math.min(w/(w < 600 ? CITY_W - 60 : CITY_W), h/CITY_H, 1.25); city.D = Math.min(2, window.devicePixelRatio || 1)*city.Q;
  city.cv.width = Math.round(w*city.D); city.cv.height = Math.round(h*city.D); for(const id in city.lbs) city.lbs[id]._k = '';
  if(RM) cityStill(); else cityDraw();
}
export function cityHit(e){
  const b = city.cv.getBoundingClientRect(), v = cityView(null), k = city.S, x = (e.clientX - b.left - (city.w - CITY_W*k)/2)/k, y = (e.clientY - b.top - (city.h - CITY_H*k)/2)/k;
  let best = '', d0 = 1; for(const id in AT){ const p = isoP(v, AT[id][0], AT[id][1], .3), h = cityPlate(id), d = Math.hypot((x - p[0])/(Math.max(h[0], h[1])*118), (y - p[1])/(Math.max(h[0], h[1])*88)); if(d < d0){ d0 = d; best = id; } } return best;
}
export function cityMount(host, hooks, names){
  if(city.cv){ citySize(); cityKick(); return; }
  city.host = host; city.hooks = hooks; const cv = city.cv = document.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); host.append(cv);
  for(const id in AT){ const e = document.createElement('div'); e.className = 'hc-lb'; const a = document.createElement('b'), s = document.createElement('span'); a.textContent = names[id]; e.append(a, s); host.append(e); city.lbs[id] = e; }
  const hero = $('#h-hero');
  hero.addEventListener('pointermove', e=>{ if(e.pointerType==='touch' || RM) return; const b = hero.getBoundingClientRect(); city.px = isoClamp((e.clientX - b.left)/b.width*2 - 1, -1, 1); city.py = isoClamp((e.clientY - b.top)/b.height*2 - 1, -1, 1); });
  hero.addEventListener('pointerleave', ()=>{ city.px = city.py = 0; });
  cv.onpointermove = e=>{ if(e.pointerType==='touch') return; const h = cityHit(e); if(h===city.hover) return; city.hover = h; cv.style.cursor = h==='app' || h==='cache' ? 'pointer' : ''; for(const id in city.lbs) city.lbs[id].classList.toggle('on', id===h); hooks.look(h); if(RM) cityStill(); };
  cv.onpointerleave = ()=>{ city.hover = ''; for(const id in city.lbs) city.lbs[id].classList.remove('on'); hooks.look(''); };
  cv.onclick = e=>{ const h = cityHit(e); if(h==='app') hooks.kill(); if(h==='cache') hooks.cache(); };
  new IntersectionObserver(es=>{ city.seen = es[es.length - 1].isIntersecting; if(city.seen) cityKick(); else cityStop(); }).observe(host);
  new ResizeObserver(()=>{ if(mode==='home' && (host.clientWidth!==city.w || host.clientHeight!==city.h)) citySize(); }).observe(host);
  new MutationObserver(()=>{ if(mode==='home') citySize(); }).observe(document.documentElement, {attributes:true, attributeFilter:['data-theme']});
  document.addEventListener('visibilitychange', ()=> cityKick());
  citySize();
}
