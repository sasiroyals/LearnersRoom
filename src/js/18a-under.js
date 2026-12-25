/* 18a-under.js: "Under the page", the home page's look beneath the glass.
   A shop page lies on a block of smoked glass. Pointing at it opens the block into five sheets: the page, the CDN,
   the app servers, Redis and Postgres. Every light is one shopper's request. It falls through the glass to the first
   part that can answer it, and the answer rises back.
   What is real: the counts and the route of every light come from RigModel.solve (17-rig.js) on UP_SPEC, with Redis on
   and off. What is slowed down: a trip takes seconds here and milliseconds in life.
   How it is drawn: one 2D canvas, back to front. Everything that never changes (glass, servers, disks) is painted once
   into small canvases and copied each frame. Frosted glass is the picture so far, shrunk and stretched back inside the
   sheet, so it needs no canvas filter (Safari has none). The picture so far is kept a second time at a third of the
   size for that, because reading back the full-size canvas for every sheet was most of the cost of a frame. The loop runs only while the section is on screen, and lowers
   its own resolution on a slow computer. With reduced motion there is no loop: each change draws one still picture. */
import { $, RM } from './00-core.js';
import { mode } from './00d-modes.js';
import { RigModel } from './17-rig.js';
import { NIGHT, TAU, WHITE } from './18b-solid.js';

/* ---------- the model ---------- */
export const UP_SPEC = {rps:30000, reads:1, cdn:.8, redis:.9, servers:9};
export function upModel(redis){
  const nodes = [{id:'users', kind:'client'}, {id:'cdn', kind:'cdn', hit:UP_SPEC.cdn}, {id:'app', kind:'app', n:UP_SPEC.servers},
    ...(redis ? [{id:'cache', kind:'cache', hit:UP_SPEC.redis}] : []), {id:'db', kind:'sql'}];
  return RigModel.solve({nodes, edges: nodes.slice(1).map((n, i)=> [nodes[i].id, n.id]), rps:UP_SPEC.rps, reads:UP_SPEC.reads});
}
/* the solved system as "out of 100 shoppers": how many arrive at each part, and how many get an error */
export function upFacts(redis){
  const M = upModel(redis), of100 = id=> M.node[id] ? Math.round(M.node[id].offered / UP_SPEC.rps * 100) : 0;
  return {cdn:of100('cdn'), app:of100('app'), cache:of100('cache'), db:of100('db'), err:Math.round(M.errPct)};
}

/* ---------- geometry: a sheet is a square in (u, v), drawn from above at an angle ---------- */
const UP_LV = ['page', 'cdn', 'app', 'cache', 'db'];
const HW = 292, HH = 134, V = .8, THICK = 11;
const UP_PAD = 34, UP_W = 2*(HW + UP_PAD), UP_H = 844;   /* the drawing's own size; it is scaled to the space there is */
const PORT = [-.5, .42], SPOT = [null, [.18, -.12], [.24, -.08], [.18, -.12], [.18, -.12]];
const lerp = (a, b, x)=> a + (b - a)*x, clamp = (x, a = 0, b = 1)=> Math.max(a, Math.min(b, x));
const P = (u, v, z = 0)=> [(u - v)*HW/(1 + V), (u + v)*HH/(1 + V) - z];   /* relative to the sheet's centre */

const UP_TINT = {cdn:[14, 143, 176], app:[91, 84, 232], cache:[15, 148, 136], db:[46, 91, 216], hot:[199, 51, 66]};
const UP_THEME = {
  dark:{smoke:'38,44,58', a:.5, edge:'210,222,245', sheen:.13, ink:'237,238,240', grid:.07, shadow:.55, req:'255,106,43', ans:'196,226,255', bad:'242,85,90',
    reqDot:'#FFE3D3', ansDot:'#FFFFFF', add:'lighter', side:.32, glow:.55, beam:.42, page:'rgba(18,20,25,.86)', art:['#3A2A20', '#1C1614'], line:'#F4EDE6'},
  light:{smoke:'70,80,102', a:.3, edge:'255,255,255', sheen:.34, ink:'15,17,21', grid:.09, shadow:.2, req:'245,84,18', ans:'30,96,214', bad:'217,45,32',
    reqDot:'rgb(245,84,18)', ansDot:'rgb(30,96,214)', add:'source-over', side:.75, glow:.38, beam:.34, page:'rgba(255,255,255,.88)', art:['#FCE3D3', '#F6C9AE'], line:'#20242C'}};
const mix = (a, b, x)=> a.map((v, i)=> Math.round(lerp(v, b[i], x))), rgb = (a, o = 1)=> `rgba(${a[0]},${a[1]},${a[2]},${o})`;

/* ---------- state ---------- */
export const up = {
  el:null, cv:null, c:null, th:null, S:1, D:2, Q:1, w:0, h:0, spr:{}, small:[], raf:0, last:0, t:0, seen:false, ready:false,
  /* keep: opened with a click, so leaving does not close it. armed: the button may now switch Redis (not on the visit that opened the stack). peek: Redis is off only while the pointer rests on the button */
  open:false, keep:false, armed:false, peek:false, away:0, redis:true, hover:-1, pin:-1, px:0, py:0,
  reqs:[], due:0, born:0, F:null, slow:0, frames:0, lag:0,
  /* everything that moves eases towards its target like a damped spring: [value, speed, target, stiffness] */
  s:{open:[0, 0, 0, 3.4], f1:[0, 0, 0, 9], f2:[0, 0, 0, 9], f3:[0, 0, 0, 9], f4:[0, 0, 0, 9], redis:[1, 0, 1, 8], hot:[0, 0, 0, 3.2], num:[0, 0, 0, 7], px:[0, 0, 0, 5], py:[0, 0, 0, 5]},
};
const sv = k=> up.s[k][0];
export const upFocus = ()=> !up.open ? -1 : up.hover > 0 ? up.hover : up.pin;

/* ---------- parts that are painted once ---------- */
function upSprite(key, x0, y0, x1, y1, paint){
  const k = up.S*up.D, cv = document.createElement('canvas');
  cv.width = Math.max(1, Math.ceil((x1 - x0)*k)); cv.height = Math.max(1, Math.ceil((y1 - y0)*k));
  const c = cv.getContext('2d'); c.setTransform(k, 0, 0, k, -x0*k, -y0*k); paint(c);
  up.spr[key] = {cv, x:x0, y:y0, w:cv.width/k, h:cv.height/k};
}
function upPut(key, alpha = 1){ const s = up.spr[key]; if(!s || alpha <= .004) return; const c = up.c, a = c.globalAlpha; c.globalAlpha = a*alpha; c.drawImage(s.cv, s.x, s.y, s.w, s.h); c.globalAlpha = a; }
function poly(c, pts){ c.beginPath(); pts.forEach((p, i)=> i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); }
function round(c, x, y, w, h, r){ c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
/* draw in sheet units x 100, so text and corners keep whole-number sizes */
function flat(c, fn){ c.save(); const a = HW/(1 + V)/100, b = HH/(1 + V)/100; c.transform(a, b, -a, b, 0, 0); fn(); c.restore(); }
function sheetPath(c){
  const r = .07, co = [[1 - r, -V + r, -90], [1 - r, V - r, 0], [-1 + r, V - r, 90], [-1 + r, -V + r, 180]];
  c.beginPath(); let first = true;
  co.forEach(([u, v, a])=>{ for(let i = 0; i <= 6; i++){ const g = (a + 15*i)*Math.PI/180, p = P(u + r*Math.cos(g), v + r*Math.sin(g)); if(first) c.moveTo(p[0], p[1]); else c.lineTo(p[0], p[1]); first = false; } });
  c.closePath();
}
function box(c, u, v, d, z0, z1, col){
  const A = P(u - d, v + d, z0), B = P(u + d, v + d, z0), C = P(u + d, v - d, z0), A1 = P(u - d, v + d, z1), B1 = P(u + d, v + d, z1), C1 = P(u + d, v - d, z1), D1 = P(u - d, v - d, z1);
  const face = (pts, x0, y0, x1, y1, from, to)=>{ const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, rgb(from)); g.addColorStop(1, rgb(to)); poly(c, pts); c.fillStyle = g; c.fill(); };
  face([A1, B1, B, A], 0, A1[1], 0, B[1], mix(col, WHITE, .1), mix(col, NIGHT, .35));
  face([B1, C1, C, B], 0, C1[1], 0, B[1], mix(col, NIGHT, .25), mix(col, NIGHT, .6));
  face([D1, C1, B1, A1], D1[0] - 30, D1[1], B1[0] + 20, B1[1], mix(col, WHITE, .62), mix(col, WHITE, .22));
  c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = .8; c.beginPath(); c.moveTo(A1[0], A1[1]); c.lineTo(B1[0], B1[1]); c.lineTo(C1[0], C1[1]); c.stroke();
}
function cylinder(c, u, v, r, z0, z1, col){
  const o = P(u, v, z0), rx = r*HW/(1 + V)*1.414, ry = r*HH/(1 + V)*1.414, h = z1 - z0;
  let g = c.createLinearGradient(o[0] - rx, 0, o[0] + rx, 0); g.addColorStop(0, rgb(mix(col, WHITE, .35))); g.addColorStop(.3, rgb(mix(col, WHITE, .12))); g.addColorStop(1, rgb(mix(col, NIGHT, .6)));
  c.beginPath(); c.ellipse(o[0], o[1], rx, ry, 0, 0, Math.PI); c.lineTo(o[0] - rx, o[1] - h); c.ellipse(o[0], o[1] - h, rx, ry, 0, Math.PI, 0, true); c.closePath(); c.fillStyle = g; c.fill();
  g = c.createLinearGradient(o[0] - rx, o[1] - h - ry, o[0] + rx, o[1] - h + ry); g.addColorStop(0, rgb(mix(col, WHITE, .7))); g.addColorStop(1, rgb(mix(col, WHITE, .2)));
  c.beginPath(); c.ellipse(o[0], o[1] - h, rx, ry, 0, 0, TAU); c.fillStyle = g; c.fill(); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = .8; c.stroke();
}
function pool(c, u, v, r, col, a){ flat(c, ()=>{ const g = c.createRadialGradient(u*100, v*100, 0, u*100, v*100, r*100); g.addColorStop(0, rgb(col, a)); g.addColorStop(.5, rgb(col, a*.36)); g.addColorStop(1, rgb(col, 0)); c.fillStyle = g; c.fillRect((u - r)*100, (v - r)*100, 2*r*100, 2*r*100); }); }
const server = (i, j)=> [SPOT[2][0] - .24 + i*.27, SPOT[2][1] - .3 + j*.27];
const GLOBE = {z:56, r:43};

export function upPaintSprites(){
  const T = up.th; up.spr = {};
  /* one sheet of glass: two lit edges, the drafting grid etched in it, the rim */
  upSprite('glass', -HW - 4, -HH - 4, HW + 4, HH + THICK + 4, c=>{
    const a = P(-1, V), b = P(1, V), d = P(1, -V), l1 = P(-1 + .028, V), l2 = P(1 - .028, V), l3 = P(1, -V + .028), l4 = P(1, V - .028), dn = p=> [p[0], p[1] + THICK];
    let g = c.createLinearGradient(a[0], 0, b[0], 0); g.addColorStop(0, `rgba(${T.edge},${T.side*.9})`); g.addColorStop(1, `rgba(${T.edge},${T.side*.35})`);
    poly(c, [l1, l2, dn(l2), dn(l1)]); c.fillStyle = g; c.fill();
    g = c.createLinearGradient(b[0], 0, d[0], 0); g.addColorStop(0, `rgba(${T.edge},${T.side*.5})`); g.addColorStop(1, `rgba(${T.edge},${T.side*.16})`);
    poly(c, [l2, l4, l3, dn(l3), dn(l4), dn(l2)]); c.fillStyle = g; c.fill();
    c.save(); sheetPath(c); c.clip(); flat(c, ()=>{ c.strokeStyle = `rgba(${T.ink},${T.grid})`; c.lineWidth = .4; c.beginPath(); for(let i = -100; i <= 100; i += 20){ c.moveTo(i, -100); c.lineTo(i, 100); c.moveTo(-100, i); c.lineTo(100, i); } c.stroke(); }); c.restore();
    sheetPath(c); g = c.createLinearGradient(a[0], -HH, d[0], HH); g.addColorStop(0, `rgba(${T.edge},.95)`); g.addColorStop(.5, `rgba(${T.edge},.35)`); g.addColorStop(1, `rgba(${T.edge},.7)`); c.strokeStyle = g; c.lineWidth = 1.2; c.stroke();
  });
  /* the light each part throws on its sheet, with its contact shadow */
  const glow = (key, k, col)=> upSprite(key, -HW, -HH, HW, HH, c=>{ const [u, v] = SPOT[k]; c.save(); sheetPath(c); c.clip(); pool(c, u + .06, v + .06, .66, col, T.glow*1.25); pool(c, u + .1, v + .1, .5, [0, 0, 0], T.shadow*.8); c.restore(); });
  glow('g1', 1, UP_TINT.cdn); glow('g2', 2, UP_TINT.app); glow('g3', 3, UP_TINT.cache); glow('g4', 4, UP_TINT.db); glow('g4hot', 4, UP_TINT.hot);
  /* CDN: a globe on a stand (its meridians turn, so they are drawn live) */
  { const o = P(SPOT[1][0], SPOT[1][1], GLOBE.z), r = GLOBE.r, col = UP_TINT.cdn;
    upSprite('p1', o[0] - 58, o[1] - r - 4, o[0] + 58, o[1] + 98, c=>{
      cylinder(c, SPOT[1][0], SPOT[1][1], .22, 0, 10, mix(col, [20, 26, 40], .45));
      const g = c.createRadialGradient(o[0] - 15, o[1] - 18, 4, o[0], o[1], r*1.05); g.addColorStop(0, rgb(mix(col, WHITE, .8))); g.addColorStop(.35, rgb(mix(col, WHITE, .22))); g.addColorStop(1, rgb(mix(col, [4, 10, 22], .6)));
      c.beginPath(); c.arc(o[0], o[1], r, 0, TAU); c.fillStyle = g; c.fill();
      c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1.1;
      [-.5, 0, .5].forEach(y=>{ c.beginPath(); c.ellipse(o[0], o[1] + y*r, r*Math.sqrt(1 - y*y), r*.2, 0, 0, Math.PI); c.stroke(); });
      c.beginPath(); c.arc(o[0], o[1], r, 0, TAU); c.stroke(); }); }
  { const o = P(SPOT[2][0], SPOT[2][1]); upSprite('p2', o[0] - 150, o[1] - 126, o[0] + 150, o[1] + 90, c=>{ for(let j = 0; j < 3; j++) for(let i = 0; i < 3; i++){ const [u, v] = server(i, j); box(c, u, v, .098, 0, 50, UP_TINT.app); } }); }
  { const o = P(SPOT[3][0], SPOT[3][1]); upSprite('p3', o[0] - 92, o[1] - 100, o[0] + 92, o[1] + 46, c=>{
      [0, 20, 40].forEach(z=> box(c, SPOT[3][0], SPOT[3][1], .27, z, z + 13, UP_TINT.cache));
      const t = P(SPOT[3][0], SPOT[3][1], 53); c.transform(1, 0, 0, .62, t[0], t[1]); c.rotate(.25); c.fillStyle = '#fff'; poly(c, [[4, -24], [-15, 5], [-2, 5], [-5, 24], [15, -6], [2, -6]]); c.fill(); }); }
  const disks = (key, col)=>{ const o = P(SPOT[4][0], SPOT[4][1]); upSprite(key, o[0] - 68, o[1] - 110, o[0] + 68, o[1] + 34, c=> [0, 27, 54].forEach(z=> cylinder(c, SPOT[4][0], SPOT[4][1], .27, z, z + 22, col))); };
  disks('p4', UP_TINT.db); disks('p4hot', UP_TINT.hot);
  upSprite('page', -HW, -HH, HW, HH, c=> flat(c, ()=> upPageArt(c, T)));
  /* the stack's shadow on the paper */
  upSprite('ground', -HW - UP_PAD, -HH, HW + UP_PAD, HH, c=>{ c.scale(1, .36); const g = c.createRadialGradient(0, 0, 0, 0, 0, HW + UP_PAD); g.addColorStop(0, `rgba(0,0,0,${T.shadow})`); g.addColorStop(.62, `rgba(0,0,0,${T.shadow*.72})`); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, HW + UP_PAD, 0, TAU); c.fill(); });
  const dot = (key, col, core, a)=> upSprite(key, -15, -15, 15, 15, c=>{ const g = c.createRadialGradient(0, 0, 0, 0, 0, 15); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(-15, -15, 30, 30); if(core){ c.fillStyle = core; c.beginPath(); c.arc(0, 0, 2.7, 0, TAU); c.fill(); } });
  dot('req', T.req, T.reqDot, .6); dot('ans', T.ans, T.ansDot, .6);
}
/* the shop page on the top sheet: a desk lamp for sale */
function upPageArt(c, T){
  const ink = a=> `rgba(${T.ink},${a})`, bar = (x, y, w, h, r, f)=>{ round(c, x, y, w, h, r); c.fillStyle = f; c.fill(); };
  round(c, -93, -73, 186, 146, 5); c.clip(); c.fillStyle = T.page; c.fillRect(-100, -100, 200, 200);
  c.fillStyle = ink(.07); c.fillRect(-100, -73, 200, 17); bar(-86, -67.5, 20, 5.5, 2, ink(.85)); [20, 40, 60].forEach(x=> bar(x, -66.5, 13, 3.5, 1.5, ink(.3)));
  const g = c.createLinearGradient(-86, -48, 0, 60); g.addColorStop(0, T.art[0]); g.addColorStop(1, T.art[1]); bar(-86, -47, 92, 112, 5, g);
  c.strokeStyle = T.line; c.lineWidth = 3.5; c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(-50, 47); c.lineTo(-62, 8); c.lineTo(-36, -20); c.stroke();
  c.fillStyle = 'rgba(255,196,120,.45)'; poly(c, [[-42, -10], [-22, 45], [4, 20], [-22, -24]]); c.fill();
  c.fillStyle = '#FF6A2B'; poly(c, [[-50, -16], [-27, -36], [-14, -16], [-36, 4]]); c.fill();
  c.fillStyle = T.line; c.beginPath(); c.ellipse(-50, 50, 17, 5.5, 0, 0, TAU); c.fill();
  const font = getComputedStyle(up.el).fontFamily;
  c.fillStyle = ink(.95); c.font = `600 13.5px ${font}`; c.fillText('Desk lamp', 16, -30); c.fillStyle = ink(.65); c.font = `500 10px ${font}`; c.fillText('$48', 16, -13);
  [62, 55, 38].forEach((w, i)=> bar(16, i*7, w, 2.8, 1.4, ink(.2)));
  bar(16, 34, 62, 20, 5, '#FF6A2B'); c.fillStyle = '#fff'; c.font = `600 9.5px ${font}`; c.fillText('Buy', 39.5, 47.2);
}

/* ---------- requests ----------
   In every 100, the model says how many stop at each part. The hundred are shuffled once, so they arrive mixed. */
const UP_ORDER = (()=>{ const a = [...Array(100).keys()]; let r = 7; for(let i = 99; i > 0; i--){ r = (r*16807) % 2147483647; const j = r % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; })();
const FALL = .42, RUN = .26, UP_RATE = 22;
/* where request number o (0 to 99) is answered: 1 CDN, 3 Redis, 4 Postgres */
export function upRoute(o, F, redis){
  if(o < F.cdn - F.app) return {stop:1, fail:false};
  if(redis && o < 100 - F.db) return {stop:3, fail:false};
  return {stop:4, fail: o >= 100 - F.err};
}
function upTrip(stop, redis){
  const T = [];
  for(let k = 1; k <= stop; k++){ T.push(['fall', k, FALL]); if(k===3 && !redis) continue; T.push(['in', k, RUN]); if(k < stop) T.push(['out', k, RUN]); }
  T.push(['ans', stop, RUN]); for(let k = stop; k >= 1; k--) T.push(['rise', k, FALL*.8]);
  return T;
}
function upAt(T, x){ if(x < 0) return null; for(const p of T){ if(x < p[2]) return {how:p[0], k:p[1], x:x/p[2], air:p[0]==='fall' || p[0]==='rise', back:p[0]==='ans' || p[0]==='rise'}; x -= p[2]; } return null; }
function upSpawn(t){
  const n = up.born++, F = up.F[up.redis ? 'on' : 'off'], r = upRoute(UP_ORDER[n % 100], F, up.redis);
  up.reqs.push({T:upTrip(r.stop, up.redis), redis:up.redis, stop:r.stop, fail:r.fail, born:t, j:[((n*37) % 11)/5 - 1, ((n*53) % 13)/6 - 1]});
}
/* a request's place, relative to the stack's centre line; Y and X are the sheets' offsets this frame */
function upPos(a, j, Y, X){
  const at = (k, u, v)=>{ const p = P(u, v); return [p[0] + X[k], p[1] + Y[k]]; };
  if(a.air){ const u = PORT[0] + j[0]*.05, v = PORT[1] + j[1]*.05, A = at(a.k - 1, u, v), B = at(a.k, u, v), e = a.how==='fall' ? a.x*a.x*.5 + a.x*.5 : 1 - a.x; return [lerp(A[0], B[0], e), lerp(A[1], B[1], e)]; }
  const [su, sv_] = SPOT[a.k], bu = su - .12, L1 = bu - PORT[0], L2 = PORT[1] - (sv_ + .25), d = (a.how==='in' ? a.x : 1 - a.x)*(L1 + L2);
  return d < L1 ? at(a.k, PORT[0] + d, PORT[1] + j[1]*.02) : at(a.k, bu + j[0]*.02, PORT[1] - (d - L1));
}

/* ---------- one frame ---------- */
/* where the sheets are: closed they lie as one block, open they part, and the one being looked at gets more room */
export function upSheets(rest){
  const o = sv('open'), f = [1, 2, 3, 4].map(k=> rest ? 0 : sv('f' + k)), sum = f[0] + f[1] + f[2] + f[3], g = lerp(27, 121, o), Y = [lerp(up.list ? 256 : 330, 178, o) - UP_H/2];
  for(let k = 0; k < 4; k++) Y.push(Y[k] + g + o*(f[k]*58 - (sum - f[k])*19));
  return Y;
}
export function upDraw(){
  const o = sv('open'), f = [0, sv('f1'), sv('f2'), sv('f3'), sv('f4')], red = clamp(sv('redis')), hot = clamp(sv('hot')), t = up.t;
  const Y = upSheets(), X = Y.map((_, k)=> sv('px')*(k - 2)*-3.2*o), F = up.F[up.redis ? 'on' : 'off'], share = [0, 100, F.app, up.redis ? F.cache : F.db, F.db];
  Y.forEach((_, k)=>{ Y[k] += sv('py')*(k - 2)*-2.2*o; });
  const any = Math.max(f[1], f[2], f[3], f[4]), look = lerp(.15, .62, 1 - any)*o;
  const clear = [Math.max(.6*o, .97*f[1]), ...[1, 2, 3, 4].map(k=> Math.max(look, f[k]*.9, k < 4 ? f[k + 1]*.75 : 0, k < 3 ? f[k + 2]*.35 : 0))];
  const [lo, a, b] = up.small, main = up.cv.getContext('2d'), low = lo.getContext('2d');
  /* everything is drawn twice: into the small copy, then into the picture on the page */
  const both = fn=>{ for(const c of [low, main]){ up.c = c; const k0 = up.S*up.D*c.canvas.width/up.cv.width; fn(c, ()=> c.setTransform(k0, 0, 0, k0, c.canvas.width/2, c.canvas.height/2)); } };
  both((c, base)=>{ c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, c.canvas.width, c.canvas.height); c.lineCap = 'round';
    base(); c.translate(X[4] + 14, Y[4] + HH*.45); upPut('ground'); });
  const live = []; up.reqs.forEach(r=>{ const a = upAt(r.T, t - r.born); if(a) live.push([r, a]); });
  for(let k = 4; k >= 0; k--){
    const smoke = 1 - clamp(clear[k]), frost = k < 4 && smoke > .04;
    if(frost){ const ca = a.getContext('2d'), cb = b.getContext('2d'); cb.globalCompositeOperation = 'copy'; cb.drawImage(lo, 0, 0, b.width, b.height);
      /* four copies half a step apart, averaged, so the stretched pixels do not show as squares */
      ca.clearRect(0, 0, a.width, a.height); ca.globalCompositeOperation = 'lighter'; ca.globalAlpha = .25;
      [[-1, -1], [2, -1], [-1, 2], [2, 2]].forEach(([dx, dy])=> ca.drawImage(b, dx - .5, dy - .5, a.width, a.height)); }
    both((c, base)=>{
      base(); c.translate(X[k], Y[k]); upGlass(smoke, frost && a);
      if(!k) return upPut('page', lerp(lerp(1, .3, clamp(o)), .1, clamp(f[1])));
      upWires(k, red); upPart(k, f[k], red, hot, t);
      base(); upLights(live, k, false, Y, X, t); upBeam(k, share[k], o, hot, Y, X); upLights(live, k, true, Y, X, t);
    });
  }
}
function upGlass(smoke, frosted){
  const c = up.c, T = up.th;
  /* frosted: inside this sheet, what is already drawn fades into its blurred copy */
  if(frosted){
    c.save(); sheetPath(c); c.clip(); c.globalAlpha = smoke; c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000'; c.fillRect(-HW, -HH, 2*HW, 2*HH);
    c.globalCompositeOperation = 'lighter'; c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(frosted, 0, 0, c.canvas.width, c.canvas.height); c.restore();
  }
  sheetPath(c); c.fillStyle = `rgba(${T.smoke},${lerp(T.a*.28, T.a, smoke)})`; c.fill();
  /* one window, reflected; it slides a little as the pointer moves */
  const p = P(-.9, -.6), sx = sv('px')*46, g = c.createLinearGradient(p[0] - 60 + sx, p[1] - 120, p[0] + 300 + sx, p[1] + 170), s = T.sheen*(.55 + .45*smoke);
  [[0, 0], [.2, .9], [.44, .25], [.445, 0], [.5, 0], [.505, .5], [.56, .3], [.565, 0], [1, 0]].forEach(([q, a])=> g.addColorStop(q, `rgba(255,255,255,${s*a})`));
  c.fillStyle = g; c.fill(); upPut('glass');
}
/* the hole the light falls through, and the track from it to the part */
function upWires(k, red){
  const c = up.c, T = up.th, [u, v] = SPOT[k], a = k===3 ? red : 1;
  flat(c, ()=>{ c.strokeStyle = `rgba(${T.req},${.35*a})`; c.lineWidth = 2.2; c.lineJoin = 'miter'; c.beginPath(); c.moveTo(PORT[0]*100, PORT[1]*100); c.lineTo((u - .12)*100, PORT[1]*100); c.lineTo((u - .12)*100, (v + .25)*100); c.stroke();
    c.strokeStyle = `rgba(${T.req},.9)`; c.lineWidth = 1.4; c.beginPath(); c.arc(PORT[0]*100, PORT[1]*100, 8.5, 0, TAU); c.stroke(); c.fillStyle = `rgba(${T.req},.16)`; c.fill(); });
}
function upPart(k, lit, red, hot, t){
  const c = up.c, a = k===3 ? red : 1; if(a < .01) return;
  const bright = a*(.72 + .28*clamp(lit));
  if(k===4){ upPut('g4', bright*(1 - hot)); upPut('g4hot', bright*hot); upPut('p4'); upPut('p4hot', hot); return; }
  upPut('g' + k, bright); upPut('p' + k, a);
  if(k===1){ const o = P(SPOT[1][0], SPOT[1][1], GLOBE.z), r = GLOBE.r; c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 1.1;
    for(let i = 0; i < 5; i++){ const g = ((t*.09 + i/5) % 1)*Math.PI - Math.PI/2; c.beginPath(); c.ellipse(o[0], o[1], Math.abs(Math.sin(g))*r, r, 0, g > 0 ? -Math.PI/2 : Math.PI/2, g > 0 ? Math.PI/2 : Math.PI*1.5); c.stroke(); } }
  if(k===2){ c.lineWidth = 1.7;
    for(const on of [true, false]){ c.strokeStyle = on ? 'rgba(190,255,220,.95)' : 'rgba(255,255,255,.28)'; c.beginPath();
      for(let j = 0; j < 3; j++) for(let i = 0; i < 3; i++) for(let y = 0; y < 4; y++){ if((((i*7 + j*3 + y*5 + Math.floor(t*5)) % 7) > 1)!==on) continue;
        const [u, v] = server(i, j), A = P(u - .098, v + .098, 50), B = P(u + .098, v + .098, 50), x0 = lerp(A[0], B[0], .2), y0 = lerp(A[1], B[1], .2) + 8 + y*10, x1 = lerp(A[0], B[0], .42), y1 = lerp(A[1], B[1], .42) + 8 + y*10; c.moveTo(x0, y0); c.lineTo(x1, y1); }
      c.stroke(); } }
}
/* the light between two sheets: as wide as the share of shoppers who come this far */
function upBeam(k, share, open, hot, Y, X){
  if(!share) return;
  const c = up.c, T = up.th, p = P(PORT[0], PORT[1]), q = Math.sqrt(share/100), w = lerp(3, 17, q), x = p[0] + X[k], a = T.beam*lerp(.45, 1, q)*lerp(.25, 1, clamp(open)), col = k===4 && hot > .3 ? T.bad : T.req;
  const g = c.createLinearGradient(x - w, 0, x + w, 0); g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(.5, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`);
  c.globalCompositeOperation = T.add; c.fillStyle = g; c.fillRect(x - w, p[1] + Y[k - 1], 2*w, Y[k] - Y[k - 1]); c.globalCompositeOperation = 'source-over';
  c.save(); c.translate(X[k], Y[k]); pool(c, PORT[0], PORT[1], .26, col.split(',').map(Number), a*1.1*clamp(open)); c.restore();
}
function upLights(live, k, air, Y, X, t){
  const c = up.c, T = up.th, big = Math.max(1, .8/up.S);
  for(const [r, a] of live){
    if(a.k!==k || a.air!==air) continue;
    if(r.fail && a.back){   /* Postgres could not take it: a red cross where it stops, and nothing rises */
      if(a.how!=='ans') continue; const p = upPos({k, how:'in', x:.8}, r.j, Y, X), z = (5 + a.x*6)*big; c.strokeStyle = `rgba(${T.bad},${1 - a.x*.6})`; c.lineWidth = 2.4*big;
      c.beginPath(); c.moveTo(p[0] - z, p[1] - z); c.lineTo(p[0] + z, p[1] + z); c.moveTo(p[0] + z, p[1] - z); c.lineTo(p[0] - z, p[1] + z); c.stroke(); continue; }
    const p = upPos(a, r.j, Y, X), col = a.back ? T.ans : T.req; let q = p;
    c.globalCompositeOperation = T.add;
    for(let i = 1; i <= 5; i++){ const b = upAt(r.T, t - r.born - i*.032); if(!b || b.k!==k || b.air!==air) break; const z = upPos(b, r.j, Y, X); c.strokeStyle = `rgba(${col},${.5*(1 - i/6)})`; c.lineWidth = lerp(4.6, 1.2, i/5)*big; c.beginPath(); c.moveTo(q[0], q[1]); c.lineTo(z[0], z[1]); c.stroke(); q = z; }
    c.globalCompositeOperation = 'source-over'; c.save(); c.translate(p[0], p[1]); c.scale(big, big); upPut(a.back ? 'ans' : 'req'); c.restore();
  }
}

/* ---------- time ---------- */
export function upTargets(){
  const f = upFocus(), s = up.s; s.open[2] = up.open ? 1 : 0; [1, 2, 3, 4].forEach(k=>{ s['f' + k][2] = f===k ? 1 : 0; });
  s.redis[2] = up.redis ? 1 : 0; s.num[2] = up.F[up.redis ? 'on' : 'off'].db; s.px[2] = up.px; s.py[2] = up.py;
  /* Postgres turns red when the first request sent without Redis reaches it, not when the button is pressed */
  s.hot[2] = !up.redis && up.reqs.some(r=>{ const a = !r.redis && r.stop===4 && upAt(r.T, up.t - r.born); return a && a.k===4 && !a.air; }) ? 1 : up.redis ? 0 : s.hot[2];
}
export function upStep(dt){
  up.t += dt; upTargets();
  for(const k in up.s){ const s = up.s[k], w = s[3]; s[1] += ((s[2] - s[0])*w*w - 2*w*s[1])*dt; s[0] += s[1]*dt; if(Math.abs(s[2] - s[0]) < .0005 && Math.abs(s[1]) < .0005){ s[0] = s[2]; s[1] = 0; } }
  while(up.due <= up.t){ upSpawn(up.due); up.due += 1/UP_RATE; }
  if(up.reqs.length > 40) up.reqs = up.reqs.filter(r=> up.t - r.born < 9);
}
/* a still picture: every value at rest, and four seconds of requests on their way */
export function upStill(){
  if(!up.th) return;
  up.reqs = []; up.due = up.t; const end = up.t + 4; while(up.due <= end){ upSpawn(up.due); up.due += 1/UP_RATE; } up.t = end;
  upTargets(); up.s.hot[2] = up.redis ? 0 : 1; for(const k in up.s){ up.s[k][0] = up.s[k][2]; up.s[k][1] = 0; }
  upDraw(); upLabels();
}
export function upFrame(now){
  up.raf = 0; if(!up.seen || mode!=='home' || document.hidden) return;
  const gap = up.last ? now - up.last : 16; up.last = now; upStep(Math.min(.033, gap/1000)); upDraw(); upLabels();
  /* on a slow computer, draw fewer pixels rather than fewer frames */
  if(gap < 250){ up.frames++; up.slow += gap; if(up.frames >= 40){ up.lag = up.slow/up.frames > 24 ? up.lag + 1 : 0; if(up.lag > 1 && up.Q > .5){ up.lag = 0; up.Q -= .25; upSize(); } up.frames = up.slow = 0; } }
  up.raf = requestAnimationFrame(upFrame);
}
export function upKick(){ if(!up.ready || mode!=='home') return; if(RM){ upStill(); return; } if(!up.raf && up.seen && !document.hidden){ up.last = 0; up.frames = up.slow = 0; up.raf = requestAnimationFrame(upFrame); } }
export function upStop(){ if(up.raf){ cancelAnimationFrame(up.raf); up.raf = 0; } }

/* ---------- words and controls ---------- */
export const upTouch = ()=> matchMedia('(hover:none)').matches;
export function upWords(){
  const A = up.F.on, B = up.F.off, f = upFocus(), hits = A.cache - A.db;
  if(!up.open) return ['You only ever see the page.', `Every tap falls through layers most people never see. ${upTouch() ? 'Look underneath.' : 'Point at it to look underneath.'}`];
  if(!up.redis) return ['Take one layer away.', f===3 ? `Redis is off, so nothing is remembered. All ${B.app} requests pass straight through.` : f===4 ? `${B.db} arrive and it can only answer ${B.db - B.err}. The other ${B.err} shoppers get an error.`
    : f===1 ? `The CDN still answers ${B.cdn - B.app} of every 100. It cannot help with the rest.` : `Redis had been answering ${hits} of every ${A.cache} that got this far. Now they all fall through to Postgres.`];
  return ['Under it is a machine.', f===1 ? 'Most requests stop at the first layer. A copy of the page is already close by.' : f===2 ? 'Some need the shop itself, so your code runs.' : f===3 ? 'Has someone just asked this? Then the answer is still in memory.'
    : f===4 ? 'Hardly anything falls this far. That is what the layers are for.' : `Each light is one shopper’s request. ${upTouch() ? 'Tap' : 'Point at'} a layer to follow it down.`];
}
export const upReach = on=> on ? 'of 100 shoppers reach the database' : `of 100 reach the database, and ${up.F.off.err} get an error`;
export function upSync(){
  const A = up.F.on, B = up.F.off, set = (e, v)=>{ if(e.textContent!==v) e.textContent = v; }, [h, p] = upWords(), f = upFocus();
  set($('#up-h'), h); set($('#up-p'), p);
  up.el.classList.toggle('open', up.open);
  set($('#up-go-t'), !up.open ? 'Look underneath' : up.redis || up.peek ? 'Turn Redis off' : 'Turn Redis back on');
  $('#up-close').hidden = !up.open || !(up.keep || upTouch()); $('#up-list').inert = !up.open;
  set($('#up-num-t'), upReach(up.redis));
  const sub = ['100 shoppers open it', `answers ${A.cdn - A.app} of them, from a city nearby`, `${A.app} get this far. ${UP_SPEC.servers===9 ? 'Nine' : UP_SPEC.servers} copies share the work`,
    up.redis ? `remembers the answer for ${A.cache - A.db} more` : 'switched off', up.redis ? `only ${A.db} ever reach it` : `${B.db} arrive. ${B.err} get an error`];
  up.el.querySelectorAll('.up-lb').forEach((e, k)=>{ set(e.querySelector('.up-lb-s'), sub[k]); e.classList.toggle('hot', f===k); if(k) e.setAttribute('aria-pressed', up.pin===k); });
  if(RM) upStill(); else upKick();
}
/* the heading, the line under it and the words beside the number keep the height of their longest text, so the button below never moves: if it did,
   resting on it could push it out from under the pointer, which puts the words back, which brings it back, for ever */
export function upHold(){
  const was = [up.open, up.redis, up.hover], all = [[], [], [true, false].map(upReach)];
  [[false, true], [true, true], [true, false]].forEach(([o, r])=> [-1, 1, 2, 3, 4].forEach(k=>{ up.open = o; up.redis = r; up.hover = k; upWords().forEach((s, i)=> all[i].push(s)); }));
  [up.open, up.redis, up.hover] = was;
  ['#up-h', '#up-p', '#up-num-t'].forEach((q, i)=>{ const e = $(q), c = e.cloneNode(false); c.removeAttribute('id'); c.removeAttribute('aria-live'); c.setAttribute('aria-hidden', 'true');
    const cs = getComputedStyle(e); c.style.cssText = `position:absolute;visibility:hidden;min-height:0;margin:0;font:${cs.font};letter-spacing:${cs.letterSpacing};width:${e.clientWidth}px`; e.after(c);
    e.style.minHeight = Math.max(...[...new Set(all[i])].map(s=>{ c.textContent = s; return c.getBoundingClientRect().height; })) + 'px'; c.remove(); });
}
/* the names follow the corners of their sheets */
export function upLabels(){
  set0($('#up-num-n'), String(Math.round(sv('num'))));
  up.el.classList.toggle('hot', sv('hot') > .3);
  if(up.list) return;
  const Y = upSheets(); (up.lbs || []).forEach((e, k)=>{ const p = P(1, -V), y = Math.round((up.h/2 + (Y[k] + p[1])*up.S)*2)/2 - 12; if(e._y!==y){ e._y = y; e.style.transform = `translate(${up.lx}px,${y}px)`; } });
}
const set0 = (e, v)=>{ if(e.textContent!==v) e.textContent = v; };
export function upSize(){
  const st = $('#up-stage'), W = st.clientWidth, theme = document.documentElement.dataset.theme==='dark' ? 'dark' : 'light'; if(!W) return;
  up.list = W < 600; up.el.classList.toggle('up-rows', up.list);
  const side = up.list ? 0 : 214, wide = matchMedia('(min-width:1081px)').matches, S = Math.min(1, (W - side)/(up.list ? UP_W - 30 : 2*HW + 12), wide ? st.clientHeight/UP_H : 1);
  up.S = S; up.h = wide ? st.clientHeight : Math.round(UP_H*S); if(!wide) $('#up-c').parentNode.style.setProperty('--up-ch', up.h + 'px');
  const D = Math.min(2, window.devicePixelRatio || 1)*up.Q; up.D = D; up.th = UP_THEME[theme]; up.w = UP_W*S;
  const cx = (W - side)/2; up.lx = Math.round(cx + HW*S + 4);
  const cv = up.cv; cv.width = Math.round(up.w*D); cv.height = Math.round(up.h*D); cv.style.width = up.w + 'px'; cv.style.height = up.h + 'px'; cv.style.left = (cx - up.w/2) + 'px';
  up.small = [3, 3, 9].map(n=>{ const e = document.createElement('canvas'); e.width = Math.ceil(up.w/n); e.height = Math.ceil(up.h/n); return e; });
  up.lbs = [...up.el.querySelectorAll('.up-lb')]; up.lbs.forEach(e=>{ e._y = null; if(up.list) e.style.transform = ''; });
  upHold(); upPaintSprites(); if(RM) upStill(); else { upDraw(); upLabels(); }
}
/* which sheet the pointer is over: the nearest one to its height, measured on the sheets at rest so that a sheet
   moving to make room never slides out from under the pointer */
export function upHit(e){
  const b = up.cv.getBoundingClientRect(), x = (e.clientX - b.left - up.w/2)/up.S, y = (e.clientY - b.top - up.h/2)/up.S, Y = upSheets(true);
  if(Math.abs(x) > HW || y < Y[0] - HH || y > Y[4] + HH) return -1;
  let best = 0; Y.forEach((v, k)=>{ if(Math.abs(y - (v - 26)) < Math.abs(y - (Y[best] - 26))) best = k; }); return best;
}
export function upSetOpen(v, keep){ clearTimeout(up.away); up.open = v; up.keep = !!(v && keep); up.armed = false; up.peek = false; up.hover = up.pin = -1; if(!v) up.redis = true; upSync(); }
export function upBind(){
  /* a mouse needs no click: pointing at the page (or the button) opens it, resting on the button takes Redis away for
     as long as it rests there, and leaving the section folds everything up again. A click makes either one stay. */
  const go = $('#up-go'), mouse = e=> e.pointerType!=='touch';
  go.onclick = ()=>{ if(!up.open){ upSetOpen(true, true); up.armed = true; return; } up.keep = true;
    if(!up.armed){ up.armed = true; return upSync(); }
    if(up.peek) up.peek = false; else up.redis = !up.redis; upSync(); };
  go.onpointerenter = e=>{ if(!mouse(e)) return; if(!up.open) return upSetOpen(true); up.armed = true; if(up.redis){ up.peek = true; up.redis = false; upSync(); } };
  go.onpointerleave = ()=>{ if(up.open) up.armed = true; if(up.peek){ up.peek = false; up.redis = true; upSync(); } };
  up.el.onpointerenter = ()=> clearTimeout(up.away);
  up.el.onpointerleave = e=>{ if(mouse(e) && up.open && !up.keep){ clearTimeout(up.away); up.away = setTimeout(()=> upSetOpen(false), 700); } };
  $('#up-close').onclick = ()=>{ upSetOpen(false); $('#up-go').focus({preventScroll:true}); };
  const cv = up.cv, look = k=>{ if(k!==up.hover){ up.hover = k; upSync(); } };
  cv.onpointermove = e=>{ if(e.pointerType==='touch') return; const b = cv.getBoundingClientRect(); if(!RM){ up.px = clamp((e.clientX - b.left)/b.width*2 - 1, -1, 1); up.py = clamp((e.clientY - b.top)/b.height*2 - 1, -1, 1); } const k = upHit(e); cv.style.cursor = up.open ? (k > 0 ? 'pointer' : '') : k >= 0 ? 'pointer' : ''; if(up.open) look(k); else if(k >= 0) upSetOpen(true); };
  cv.onpointerleave = ()=>{ up.px = up.py = 0; look(-1); };
  cv.onclick = e=>{ const k = upHit(e); if(!up.open){ if(k >= 0) upSetOpen(true, true); return; } up.keep = true; up.pin = k > 0 && up.pin!==k ? k : -1; upSync(); };
  up.el.querySelectorAll('.up-lb').forEach((b, k)=>{ if(!k) return;
    b.onclick = ()=>{ up.keep = true; up.pin = up.pin===k ? -1 : k; upSync(); };
    b.onpointerenter = e=>{ if(e.pointerType!=='touch') look(k); }; b.onpointerleave = ()=> look(-1); });
}
/* drawn the first time the section comes near the window, so the hero never waits for it */
export function upStart(){
  if(up.el){ if(up.ready){ upSize(); upKick(); } return; }
  up.el = $('#h-up'); up.cv = $('#up-c'); up.F = {on:upFacts(true), off:upFacts(false)}; up.s.num[0] = up.F.on.db; up.lbs = [];
  upBind(); upSync();
  const begin = ()=>{ if(up.ready) return; up.ready = true; upSize(); if(document.fonts && document.fonts.ready) document.fonts.ready.then(()=>{ if(mode==='home') upSize(); }); };
  const near = new IntersectionObserver(es=>{ if(es.some(e=> e.isIntersecting)){ near.disconnect(); begin(); upKick(); } }, {rootMargin:'500px 0px'}); near.observe(up.el);
  new IntersectionObserver(es=>{ up.seen = es[es.length - 1].isIntersecting; if(up.seen) upKick(); else upStop(); }).observe(up.cv);   /* the drawing itself: its box has no height on a wide screen */
  /* no mouse: it opens by itself the first time it is well in view */
  if(upTouch() && !RM){ const io = new IntersectionObserver(es=>{ if(es.some(e=> e.intersectionRatio > .7)){ io.disconnect(); if(!up.open) upSetOpen(true, true); up.armed = true; } }, {threshold:[.7]}); io.observe(up.cv.parentNode); }
  let tm = 0; const later = ()=>{ clearTimeout(tm); tm = setTimeout(()=>{ if(up.ready && mode==='home') upSize(); }, 120); };
  window.addEventListener('resize', later); document.addEventListener('visibilitychange', ()=> upKick());
  new MutationObserver(()=>{ if(up.ready && mode==='home') upSize(); }).observe(document.documentElement, {attributes:true, attributeFilter:['data-theme']});
}
