/* 17b-scene.js: the System Design pictures in 3D. Every part (a server rack, a database, a cache...) is a small solid
   standing on a plate on a floor seen from above at an angle.

   The board stays SVG: a part's solid is painted once on a canvas with the shapes of 18b-solid.js, kept as a picture
   and placed inside the part's own <g>, so clicking, keyboard use, names, wires, zoom and the lesson camera work on it
   like on any other part.

   A floor F says where things stand. F.at(x, y) is the board position of a point of the flat layout, F.inv the way
   back (for dragging), F.K the length of one floor unit in board units, F.yaw and F.up how the floor is turned. */
import { NIGHT, TAU, WHITE, isoBall, isoBox, isoCyl, isoHex, isoMix, isoP, isoPoly, isoRgb } from './18b-solid.js';

const S3_UP = .56;
/* the picture of a part covers this much of the floor around it, in floor units */
const S3_L = 1.2, S3_T = 1.45, S3_B = .8, S3_PX = 150;

/* ---------- the parts ---------- */
/* what each kind looks like, standing at (0, 0) on the floor of view v; k is its colour */
function s3Shapes(v){
  const c = v.c;
  const L = (p, col, w)=> isoPoly(v, p, null, col, w), W9 = 'rgba(255,255,255,.92)';
  const fr = (x, y, h, z, x0, x1, col = W9, w = 2)=> L([[x+x0, y+h+.004, z], [x+x1, y+h+.004, z]], col, w);
  const rack = (x, y, s, h, col, dead, q = 0)=> {const hh = dead?h*.45:h; isoBox(v, x, y, s, s, 0, hh, dead?[84, 88, 98]:col); for(let i = 0; i<(dead?1:4); i++){const z = hh-.15-i*.19; if(z<.06)break; fr(x, y, s, z, -s*.72, -s*.3, dead?'#ff5a5f':(i*3+q)%4?'#b8ffd9':'rgba(255,255,255,.3)', 2); fr(x, y, s, z, s*.0, s*.72,'rgba(255,255,255,.28)', 1.8)}};
  const disc = (x, y, col, r = .46)=> {isoCyl(v, x, y, r, 0, .16, isoMix(col, [20, 26, 40], .45)); isoCyl(v, x, y, r*.84, .16, .5, col)};
  const wall = (x, y, hx, z0, z1, fill, off = 0)=> isoPoly(v, [[x-hx, y+off, z0], [x+hx, y+off, z0], [x+hx, y+off, z1], [x-hx, y+off, z1]], fill);
  const ring = (x, y, z, r, col, w, fill)=> {const q = isoP(v, x, y, z); c.beginPath(); c.arc(q[0], q[1], r*v.K, 0, 7); if(fill){c.fillStyle = fill; c.fill()}c.strokeStyle = col; c.lineWidth = w; c.stroke(); return q};
  const M = {
   client:(x, y, k)=> {isoBox(v, x-.12, y-.3, .5, .04, .05, .74, [54, 60, 78], {top:.4}); wall(x-.12, y-.255, .45, .12, .69, isoRgb(isoMix(k, WHITE, .22))); [.38, .58, .3].forEach((w, i)=> L([[x-.48, y-.25, .58-i*.13], [x-.48+w, y-.25, .58-i*.13]],'rgba(255,255,255,.85)', 2)); isoBox(v, x-.12, y+.04, .5, .28, 0, .06, [120, 128, 150], {top:.55}); isoBox(v, x+.52, y+.34, .13, .04, 0, .5, [54, 60, 78], {top:.4}); wall(x+.52, y+.385, .1, .05, .45,'#ff8a5c')},
   dns:(x, y, k)=> {isoBox(v, x, y, .46, .4, 0, .2, k); isoBox(v, x, y, .42, .36, .24, .44, isoMix(k, WHITE, .12)); isoBall(v, x, y, .78, .3, isoMix(k, WHITE, .1)); const q = isoP(v, x, y, .78), R = .3*v.K; c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1; c.beginPath(); c.ellipse(...q, R*.45, R, 0, 0, 7); c.moveTo(q[0]-R, q[1]); c.lineTo(q[0]+R, q[1]); c.stroke()},
   cdn:(x, y, k)=> {isoCyl(v, x, y, .42, 0, .12, isoMix(k, [20, 26, 40], .4)); isoBall(v, x, y, .64, .46, k); const q = isoP(v, x, y, .64), R = .46*v.K; c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.1; [.35, .78].forEach(t=> {c.beginPath(); c.ellipse(...q, R*t, R, 0, 0, 7); c.stroke()}); [-.45, 0, .45].forEach(t=> {c.beginPath(); c.ellipse(q[0], q[1]+R*t, R*Math.sqrt(1-t*t), R*.18, 0, 0, 7); c.stroke()})},
   firewall:(x, y, k)=> {for(let r = 0; r<4; r++)for(let i = 0; i<3; i++){const w = .17, X = x-.36+i*.36+(r%2?.06:-.06); isoBox(v, X, y, w, .16, r*.22, r*.22+.19, isoMix(k, [255, 140, 70], r%2?.35:.15))}},
   lb:(x, y, k)=> {disc(x, y, k); const h = .505; L([[x-.28, y, h], [x+.0, y, h]],'#fff', 2.4); [-.22, 0, .22].forEach(q=> L([[x, y, h], [x+.24, y+q, h]],'#fff', 2.4))},
   gateway:(x, y, k)=> {[-.4, .4].forEach(d=> isoBox(v, x+d, y, .13, .24, 0, .66, k)); isoBox(v, x, y, .56, .28, .66, .88, isoMix(k, WHITE, .08)); fr(x, y, .28, .77, -.4, .4,'rgba(255,255,255,.7)', 2.2); isoPoly(v, [[x-.25, y+.05, .02], [x+.25, y+.05, .02], [x+.25, y+.05, .5], [x-.25, y+.05, .5]],'rgba(120,240,255,.16)','rgba(160,250,255,.6)', 1)},
   web:(x, y, k)=> {rack(x, y, .36, .8, k); isoBall(v, x, y, .93, .16, [190, 230, 255])},
   worker:(x, y, k)=> {isoBox(v, x, y, .44, .4, 0, .42, k); fr(x, y, .4, .22, -.3, .1); const q = isoP(v, x, y, .46), R = .3*v.K; c.save(); c.translate(q[0], q[1]); c.scale(1, .72); c.fillStyle = isoRgb(isoMix(k, WHITE, .72)); c.beginPath(); for(let i = 0; i<36; i++){const a = i/36*TAU, r = (i%4<2?1.12:.84)*R; c.lineTo(r*Math.cos(a), r*Math.sin(a))}c.fill(); c.fillStyle = isoRgb(isoMix(k, NIGHT, .4)); c.beginPath(); c.arc(0, 0, R*.36, 0, 7); c.fill(); c.restore()},
   cache:(x, y, k)=> {[0, 1, 2].forEach(i=> isoBox(v, x, y, .48, .44, i*.25, i*.25+.18, k)); const q = isoP(v, x, y, .7), z = v.K/60; c.save(); c.translate(...q); c.scale(.85*z, .56*z); c.rotate(.25); c.fillStyle = '#fff'; c.beginPath(); [[4, -20], [-13, 4], [-2, 4], [-5, 20], [13, -5], [2, -5]].forEach(p=> c.lineTo(...p)); c.fill(); c.restore()},
   sql:(x, y, k)=> [0, 1, 2].forEach(i=> isoCyl(v, x, y, .5, i*.3, i*.3+.25, k)),
   nosql:(x, y, k)=> [[-.24, -.2], [.26, -.12], [-.02, .28]].forEach(([a, b], i)=> [0, 1].forEach(j=> isoCyl(v, x+a, y+b, .24, j*.27, j*.27+.22, isoMix(k, WHITE, i*.08)))),
   queue:(x, y, k)=> {isoBox(v, x, y, .66, .26, 0, .12, isoMix(k, NIGHT, .5)); [-.46, -.15, .16, .47].forEach((d, i)=> isoBox(v, x+d, y, .12, .17, .12, .42, i<3?k:isoMix(k, NIGHT, .45)))},
   kafka:(x, y, k)=> [-.3, 0, .3].forEach((d, j)=> {for(let i = 0; i<5; i++)isoBox(v, x-.52+i*.26, y+d, .11, .11, 0, .24, isoMix(k, WHITE, i<4-j?.12:0), {top:i<4-j?.62:.25})}),
   blob:(x, y, k)=> {isoCyl(v, x, y, .42, 0, .6, k); const q = isoP(v, x, y, .6); c.fillStyle = 'rgba(20,12,6,.55)'; c.beginPath(); c.ellipse(q[0], q[1], .34*v.K, .34*v.K*v.up, 0, 0, 7); c.fill(); isoBox(v, x-.1, y-.04, .12, .1, .56, .78, [255, 214, 170]); isoBall(v, x+.14, y+.02, .7, .13, [255, 160, 90])},
   ratelimit:(x, y, k)=> {disc(x, y, k); const q = isoP(v, x, y, .505), R = .27*v.K; c.strokeStyle = '#fff'; c.lineWidth = 2.2; c.beginPath(); c.ellipse(q[0], q[1]+3, R, R*.62, 0, Math.PI, TAU); c.moveTo(q[0], q[1]+3); c.lineTo(q[0]+R*.6, q[1]-R*.32); c.stroke()},
   monitor:(x, y, k)=> {isoBox(v, x, y, .52, .06, .12, .86, [46, 54, 74], {top:.4}); wall(x, y+.065, .46, .18, .8, isoRgb(isoMix(k, NIGHT, .55))); L([[x-.4, y+.07, .36], [x-.2, y+.07, .52], [x-.05, y+.07, .4], [x+.15, y+.07, .7], [x+.4, y+.07, .58]],'#8affc8', 2.2); isoBox(v, x, y, .26, .18, 0, .08, [90, 100, 124])},
   search:(x, y, k)=> {[0, 1].forEach(i=> isoBox(v, x, y, .48, .4, i*.2, i*.2+.15, k)); const q = ring(x-.02, y, .74, .2,'#fff', 3.4,'rgba(190,170,255,.4)'), R = .2*v.K; c.beginPath(); c.moveTo(q[0]+R*.72, q[1]+R*.72); c.lineTo(q[0]+R*1.5, q[1]+R*1.5); c.lineWidth = 4.4; c.lineCap = 'round'; c.stroke()},
   ws:(x, y, k)=> {isoBox(v, x, y, .44, .38, 0, .44, k); fr(x, y, .38, .28, -.3, .22); fr(x, y, .38, .14, -.18, .32,'#ffb27a'); [-.24, .24].forEach(d=> {L([[x+d, y, .44], [x+d, y, .84]], isoRgb(isoMix(k, WHITE, .5)), 2.4); isoBall(v, x+d, y, .88, .09, [255, 170, 220])})},
   stream:(x, y, k)=> {isoBox(v, x, y, .54, .36, 0, .3, k); for(let j = 0; j<3; j++){const p = []; for(let i = 0; i<=16; i++)p.push([x-.46+i*.0575, y-.18+j*.18+.05*Math.sin(i*.8+j), .305]); L(p, W9, 1.8)}},
   ext:(x, y, k)=> {[[-.3, .1, .26, .27], [.32, .1, .24, .25], [0, -.02, .4, .38], [.02, .2, .24, .28]].forEach(([a, b, z, r])=> isoBall(v, x+a, y+b, z, r, isoMix(k, [235, 242, 255], .35)))},
   auth:(x, y, k)=> {isoBox(v, x, y, .36, .24, 0, .52, k); const q = isoP(v, x, y+.24, .52); c.strokeStyle = isoRgb(isoMix(k, WHITE, .6)); c.lineWidth = 5; const a = isoP(v, x, y, .56), R = .21*v.K; c.beginPath(); c.arc(a[0], a[1]-R*.5, R, Math.PI, TAU); c.lineTo(a[0]+R, a[1]+2); c.moveTo(a[0]-R, a[1]-R*.5); c.lineTo(a[0]-R, a[1]+2); c.stroke(); const h = isoP(v, x, y+.245, .3); c.fillStyle = '#fff'; c.beginPath(); c.arc(h[0], h[1], .065*v.K, 0, 7); c.fill(); c.fillRect(h[0]-1.5, h[1], 3, .15*v.K)},
   cron:(x, y, k)=> {isoCyl(v, x, y, .48, 0, .3, k); const q = isoP(v, x, y, .305), R = .36*v.K; c.fillStyle = 'rgba(255,250,240,.92)'; c.beginPath(); c.ellipse(...q, R, R*v.up, 0, 0, 7); c.fill(); c.strokeStyle = '#3a2410'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(q[0], q[1]-R*.4); c.lineTo(...q); c.lineTo(q[0]+R*.5, q[1]+2); c.stroke()},
   breaker:(x, y, k)=> {isoBox(v, x, y, .5, .3, 0, .22, k); [-.3, .3].forEach(d=> isoCyl(v, x+d, y, .09, .22, .36, [255, 225, 210])); L([[x-.3, y, .4], [x+.18, y, .72]],'#fff', 3.6)},
   registry:(x, y, k)=> {isoBox(v, x, y, .4, .06, 0, .86, k); wall(x, y+.065, .33, .07, .78,'rgba(240,255,246,.9)'); [.64, .46, .28].forEach(z=> {L([[x-.25, y+.07, z], [x-.19, y+.07, z-.04], [x-.11, y+.07, z+.06]],'#1c8a4c', 2); L([[x-.02, y+.07, z], [x+.25, y+.07, z]],'#4a6658', 2)})},
   cdc:(x, y, k)=> {[0, 1, 2].forEach(i=> isoCyl(v, x-.2, y, .32, i*.24, i*.24+.2, k)); L([[x+.18, y, .36], [x+.62, y, .36]],'#fff', 3); L([[x+.48, y-.14, .36], [x+.62, y, .36], [x+.48, y+.14, .36]],'#fff', 3)},
   geo:(x, y, k)=> {isoBox(v, x, y, .54, .46, 0, .1, k); [-.18, .18].forEach(d=> {L([[x+d, y-.46, .105], [x+d, y+.46, .105]],'rgba(255,255,255,.55)', 1.2); L([[x-.54, y+d, .105], [x+.54, y+d, .105]],'rgba(255,255,255,.55)', 1.2)}); const q = isoP(v, x, y, .12), R = .2*v.K; c.fillStyle = '#ff6a4d'; c.beginPath(); c.moveTo(...q); c.quadraticCurveTo(q[0]-R*1.3, q[1]-R*1.5, q[0]-R, q[1]-R*2.2); c.arc(q[0], q[1]-R*2.2, R, Math.PI, TAU); c.quadraticCurveTo(q[0]+R*1.3, q[1]-R*1.5, ...q); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(q[0], q[1]-R*2.2, R*.4, 0, 7); c.fill()},
   dwh:(x, y, k)=> {isoBox(v, x, y, .56, .4, 0, .14, isoMix(k, NIGHT, .3)); [.42, .72, .34, .9].forEach((h, i)=> isoBox(v, x-.39+i*.26, y, .1, .26, .14, h, isoMix(k, WHITE, i*.08)))},
   gpu:(x, y, k)=> {isoBox(v, x, y, .52, .46, 0, .16, [44, 50, 66], {top:.3}); isoBox(v, x, y, .38, .34, .16, .34, k); [-.24, -.08, .08, .24].forEach(d=> isoBox(v, x+d, y, .03, .3, .34, .52, isoMix(k, WHITE, .3)))},
   vector:(x, y, k)=> {isoCyl(v, x, y, .5, 0, .28, k); [[-.2, -.1, .6], [.15, .18, .48], [.2, -.22, .76], [-.1, .2, .84]].forEach(([a, b, z], i)=> isoBall(v, x+a, y+b, z, .085, i%2?[255, 138, 76]:[196, 161, 255]))},
   embed:(x, y, k)=> {isoBox(v, x, y, .46, .4, 0, .34, k); [.3, .55, .4, .7].forEach((h, i)=> isoBox(v, x-.3+i*.2, y, .06, .06, .34, .34+h*.6, [255, 214, 150]))},
   guard:(x, y, k)=> {isoCyl(v, x, y, .4, 0, .12, isoMix(k, NIGHT, .4)); const q = isoP(v, x, y, .6), R = .36*v.K; c.fillStyle = isoRgb(isoMix(k, WHITE, .15)); c.strokeStyle = '#fff'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(q[0], q[1]-R*1.1); c.lineTo(q[0]+R*.9, q[1]-R*.7); c.quadraticCurveTo(q[0]+R*.9, q[1]+R*.7, q[0], q[1]+R*1.2); c.quadraticCurveTo(q[0]-R*.9, q[1]+R*.7, q[0]-R*.9, q[1]-R*.7); c.closePath(); c.fill(); c.stroke(); c.lineWidth = 3; c.beginPath(); c.moveTo(q[0]-R*.4, q[1]); c.lineTo(q[0]-R*.05, q[1]+R*.35); c.lineTo(q[0]+R*.45, q[1]-R*.35); c.stroke()}};
  M.semcache = M.cache;
  const app = (n, k)=> {const N = Math.min(12, n.n||1), dead = N===(n.n||1)?n.down||0:Math.min(N, Math.ceil(N*(n.down||0)/n.n)), cols = N<2?1:N<5?2:N<7?3:4, r = Math.ceil(N/cols), g = N<2?0:N<5?.52:N<7?.42:.36, s = N<2?.36:N<5?.21:N<7?.17:.145, h = N<2?.95:N<5?.86:.74; for(let i = 0; i<N; i++)rack((i%cols-(cols-1)/2)*g, (Math.floor(i/cols)-(r-1)/2)*g, s, h, k, n.dead && n.dead.length ? n.dead.includes(i) : i>=N-dead, i)};
  return {shape: M, servers: app};
}
/* a part with copies: app servers show up to twelve racks, dead ones dark; other machines show one more behind */
function s3Paint(v, kind, o, k){
  const S = s3Shapes(v); v.c.lineCap = 'round';
  if(kind==='app' || !S.shape[kind]) return S.servers(o, k);
  if(o.n > 1 && (kind==='worker' || kind==='web' || kind==='gpu')){ S.shape[kind](-.16, -.22, isoMix(k, NIGHT, .2)); S.shape[kind](.1, .12, k); return; }
  S.shape[kind](0, 0, k);
}
const s3Kept = new Map();
function s3Canvas(key, draw){
  if(s3Kept.has(key)) return s3Kept.get(key);
  const cv = document.createElement('canvas'), f = S3_PX/58; cv.width = Math.round(2*S3_L*S3_PX); cv.height = Math.round((S3_T + S3_B)*S3_PX);
  const c = cv.getContext('2d'); c.scale(f, f); draw({c, x:S3_L*58, y:S3_T*58, K:58, up:S3_UP, yaw:0});
  const url = cv.toDataURL('image/png'); s3Kept.set(key, url); return url;
}
/* the picture of a part. o: {n, down, bad, yaw}; tint: its colour; bad paints it red (it gets more than it can serve) */
export function s3Picture(kind, tint, o){
  const n = Math.min(kind==='app' ? 250 : 2, o.n || 1), down = kind==='app' ? Math.min(n, o.down || 0) : 0, racks = Math.min(12, n), dead = down && n <= 12 && o.dead && o.dead.length===down ? o.dead : null;   /* dead: which ones, when that is known */
  return s3Canvas([kind, tint, racks, down ? n + '-' + (dead ? dead.join('.') : down) : 0, o.bad ? 1 : 0, o.yaw].join('|'), v=>{ v.yaw = o.yaw;
    let k = isoMix(isoHex(tint), WHITE, .06); if(o.bad) k = isoMix(k, [229, 52, 60], .85); s3Paint(v, kind, {n, down, dead}, k); });
}
/* the light a part throws on the floor */
export function s3Light(tint){
  return s3Canvas('light|' + tint, v=>{ const c = v.c, R = 1.15*v.K, k = isoHex(tint); c.translate(v.x, v.y); c.scale(1, S3_UP);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, R); g.addColorStop(0, isoRgb(k, .62)); g.addColorStop(.5, isoRgb(k, .24)); g.addColorStop(1, isoRgb(k, 0)); c.fillStyle = g; c.fillRect(-R, -R, 2*R, 2*R); });
}
/* one <image> of a part (or its light) for a floor, centred on the part's own place */
export function s3Image(F, href, cls){
  const K = F.K; return `<image class="${cls}" href="${href}" x="${(-S3_L*K).toFixed(1)}" y="${(-S3_T*K).toFixed(1)}" width="${(2*S3_L*K).toFixed(1)}" height="${((S3_T + S3_B)*K).toFixed(1)}"/>`;
}

/* ---------- the floor ---------- */
/* a floor with its layout spread gx along the floor's x and gy along its y, and point (0, 0) of the layout at (ox, oy) */
export function s3Floor(K, yaw, gx, gy, ox, oy){
  const cs = Math.cos(yaw), sn = Math.sin(yaw), up = S3_UP, F = {K, yaw, up, gx, gy, ox, oy, ex:[cs, sn*up], ey:[-sn, cs*up]};
  F.at = (x, y)=> ({x: ox + (x*gx*cs - y*gy*sn), y: oy + (x*gx*sn + y*gy*cs)*up});
  F.inv = (px, py)=>{ const a = px - ox, b = (py - oy)/up; return {x: (a*cs + b*sn)/gx, y: (b*cs - a*sn)/gy}; };
  /* a board direction measured along the floor */
  F.flat = (dx, dy)=> [dx*cs + dy/up*sn, dy/up*cs - dx*sn];
  /* how far a part reaches from its place: above, below (to the line its name stands on), to the sides, to where wires start */
  F.top = .95*K; F.foot = .4*K; F.side = .74*K; F.half = .68*K;
  return F;
}
/* the plate a part stands on, around (0, 0) */
export function s3Plate(F){ const h = .62*F.K, p = (a, b)=> `${(a*F.ex[0] + b*F.ey[0]).toFixed(1)} ${(a*F.ex[1] + b*F.ey[1]).toFixed(1)}`; return `M${p(-h, h)}L${p(h, h)}L${p(h, -h)}L${p(-h, -h)}Z`; }
/* a wire between two places on the board: it leaves and arrives along the floor's own directions, like a road */
export function s3Road(F, A, B){
  const [dx, dy] = F.flat(B.x - A.x, B.y - A.y), h = F.half, to = (a, b)=> [A.x + a*F.ex[0] + b*F.ey[0], A.y + a*F.ex[1] + b*F.ey[1]];
  if(Math.abs(dx) >= Math.abs(dy)*.6){ const s = Math.sign(dx) || 1, m = dx/2; return [to(s*h, 0), to(m, 0), to(m, dy), to(dx - s*h, dy)]; }
  const s = Math.sign(dy) || 1, m = dy/2; return [to(0, s*h), to(0, m), to(dx, m), to(dx, dy - s*h)];
}
/* the lines on the floor, as an SVG pattern */
export function s3Grid(F, id){
  const K = F.K.toFixed(1), m = [...F.ex, ...F.ey].map(v=> v.toFixed(4)).join(' ');
  return `<pattern id="${id}" width="${K}" height="${K}" patternUnits="userSpaceOnUse" patternTransform="matrix(${m} ${F.ox.toFixed(1)} ${F.oy.toFixed(1)})"><path class="s3-line" d="M${K} 0H0V${K}"/></pattern>`;
}
/* The floor for a layout that has to fit a box {x, y, w, h}: parts as large as they can be while their pictures and
   names keep clear of each other. nodes: [{x, y, name: width of its name, foot: room for the lines under it}]. */
export function s3Fit(nodes, box, o = {}){
  const yaw = o.yaw==null ? (nodes.length > 6 ? .17 : .3) : o.yaw, cs = Math.cos(yaw), sn = Math.sin(yaw), max = o.max || 100, min = o.min || 44, N = nodes.length;
  let K = max, gx = 1, gy = 1; const q = nodes.map(()=> [0, 0]);
  const half = n=> Math.max(.72*K, n.name/2), top = .96, low = .42;
  const put = ()=>{ let a = 1e9, b = 1e9, c = -1e9, d = -1e9; nodes.forEach((n, i)=>{ const X = n.x*gx, Y = n.y*gy, p = q[i]; p[0] = X*cs - Y*sn; p[1] = (X*sn + Y*cs)*S3_UP; const e = half(n);
    a = Math.min(a, p[0] - e); c = Math.max(c, p[0] + e); b = Math.min(b, p[1] - top*K); d = Math.max(d, p[1] + low*K + n.foot); }); return [a, b, c, d]; };
  const fits = ()=>{ const b = put(); return b[2] - b[0] <= box.w && b[3] - b[1] <= box.h; };
  const cover = ()=>{ let hit = 0, all = 0; put(); for(let i = 0; i < N; i++){ const e = half(nodes[i]); all += 2*e*((top + low)*K + nodes[i].foot);
    for(let j = i + 1; j < N; j++){ const f = half(nodes[j]), [ax, ay] = q[i], [bx, by] = q[j]; hit += Math.max(0, Math.min(ax + e, bx + f) - Math.max(ax - e, bx - f)) * Math.max(0, Math.min(ay + low*K + nodes[i].foot, by + low*K + nodes[j].foot) - Math.max(ay, by) + top*K); } } return hit/all; };
  /* no layout is spread so far that two neighbours stand more than a few parts apart */
  const xs = [...new Set(nodes.map(n=> n.x))].sort((a, b)=> a - b), gap = xs.length > 1 ? Math.min(...xs.slice(1).map((x, i)=> x - xs[i]).filter(d=> d > 30), 400) : 200;
  let best = null;
  for(K = max; K >= min; K -= 2){
    const far = Math.max(1, (K < max*.7 ? 4.2 : 3.4)*K/gap); let own = null;
    for(gy = .5; gy <= far*1.6; gy *= 1.1){
      gx = .4; if(!fits()) continue;
      let lo = .4, hi = far; for(let i = 0; i < 11; i++){ gx = (lo + hi)/2; if(fits()) lo = gx; else hi = gx; } gx = lo;
      const cost = cover() - .004*Math.min(gy, 2) - .02*Math.min(gx, 1); if(!own || cost < own.cost) own = {cost, gx, gy};
    }
    if(!own) continue; const score = K*(1 - 40*own.cost); if(!best || score > best.score) best = {score, K, gx:own.gx, gy:own.gy};
  }
  if(!best) best = {K:min, gx:1, gy:1};
  ({K, gx, gy} = best); const b = put();
  return s3Floor(K, yaw, gx, gy, box.x + (box.w - (b[2] - b[0]))/2 - b[0], box.y + (box.h - (b[3] - b[1]))/2 - b[1]);
}
