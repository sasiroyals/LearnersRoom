/* 18b-solid.js: small solid shapes seen from above at an angle, for the home page's drawings (18c-city.js, 18d-tracks.js).
   A view is {c, x, y, K, yaw, up}: the canvas context, where world (0, 0, 0) lands, pixels per unit, the turn of the
   floor, and how steeply we look down (1 = a flat plan, .46 = the usual angled view). World x and y lie on the floor,
   z points up. With a turn between 0 and 90 degrees the two visible sides of a box are the ones facing +y and +x. */
export const ISO_UP = .46;
export const TAU = Math.PI*2, WHITE = [255, 255, 255], NIGHT = [8, 10, 18];
export const isoHex = h=> [1, 3, 5].map(i=> parseInt(h.slice(i, i + 2), 16));
export const isoMix = (a, b, x)=> a.map((v, i)=> Math.round(v + (b[i] - v)*x));
export const isoRgb = (a, o = 1)=> `rgba(${a[0]},${a[1]},${a[2]},${o})`;
export const isoClamp = (x, a = 0, b = 1)=> Math.max(a, Math.min(b, x));
export const isoEase = x=>{ x = isoClamp(x); return x < .5 ? 4*x*x*x : 1 - Math.pow(-2*x + 2, 3)/2; };
/* rises past its height a little and settles, like something set down on a table */
export const isoPop = x=>{ x = isoClamp(x); return x >= 1 ? 1 : 1 - Math.pow(1 - x, 3)*Math.cos(x*5.2); };
export const isoLight = c=> isoMix(c, WHITE, .5);

export function isoP(v, x, y, z = 0){
  const cs = Math.cos(v.yaw), sn = Math.sin(v.yaw), rx = x*cs - y*sn, ry = x*sn + y*cs;
  return [v.x + rx*v.K, v.y + ry*v.K*v.up - z*v.K*Math.sqrt(1 - v.up*v.up)];
}
/* how near the viewer a point is: things with a larger value are drawn later */
export const isoNear = (v, x, y)=> x*Math.sin(v.yaw) + y*Math.cos(v.yaw);
export function isoPoly(v, pts, fill, stroke, w = 1){
  const c = v.c; c.beginPath(); pts.forEach((p, i)=>{ const q = isoP(v, p[0], p[1], p[2]); if(i) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); });
  if(fill){ c.closePath(); c.fillStyle = fill; c.fill(); }
  if(stroke){ c.strokeStyle = stroke; c.lineWidth = w; c.stroke(); }
}
export function isoBox(v, x, y, hx, hy, z0, z1, col, o = {}){
  if(z1 - z0 < .004 && !o.flat) return;
  const c = v.c, a = isoP(v, 0, 0, z0)[1], b = isoP(v, 0, 0, z1)[1], cy = isoP(v, x, y, 0)[1] - v.y;
  const side = (from, to)=>{ const g = c.createLinearGradient(0, cy + b, 0, cy + a + 6); g.addColorStop(0, isoRgb(from)); g.addColorStop(1, isoRgb(to)); return g; };
  isoPoly(v, [[x - hx, y + hy, z1], [x + hx, y + hy, z1], [x + hx, y + hy, z0], [x - hx, y + hy, z0]], side(isoMix(col, WHITE, .1), isoMix(col, NIGHT, .35)));
  isoPoly(v, [[x + hx, y + hy, z1], [x + hx, y - hy, z1], [x + hx, y - hy, z0], [x + hx, y + hy, z0]], side(isoMix(col, NIGHT, .25), isoMix(col, NIGHT, .6)));
  const p = isoP(v, x - hx, y - hy, z1), q = isoP(v, x + hx, y + hy, z1), t = c.createLinearGradient(p[0], p[1], q[0], q[1] + .1); t.addColorStop(0, isoRgb(isoMix(col, WHITE, o.top || .62))); t.addColorStop(1, isoRgb(isoMix(col, WHITE, (o.top || .62)*.36)));
  isoPoly(v, [[x - hx, y - hy, z1], [x + hx, y - hy, z1], [x + hx, y + hy, z1], [x - hx, y + hy, z1]], t);
  isoPoly(v, [[x - hx, y + hy, z1], [x + hx, y + hy, z1], [x + hx, y - hy, z1]], null, 'rgba(255,255,255,.5)', .8);
}
export function isoCyl(v, x, y, r, z0, z1, col){
  if(z1 - z0 < .004) return;
  const c = v.c, o = isoP(v, x, y, z0), h = o[1] - isoP(v, x, y, z1)[1], rx = r*v.K, ry = rx*v.up;
  let g = c.createLinearGradient(o[0] - rx, 0, o[0] + rx, 0); g.addColorStop(0, isoRgb(isoMix(col, WHITE, .35))); g.addColorStop(.3, isoRgb(isoMix(col, WHITE, .12))); g.addColorStop(1, isoRgb(isoMix(col, NIGHT, .6)));
  c.beginPath(); c.ellipse(o[0], o[1], rx, ry, 0, 0, Math.PI); c.lineTo(o[0] - rx, o[1] - h); c.ellipse(o[0], o[1] - h, rx, ry, 0, Math.PI, 0, true); c.closePath(); c.fillStyle = g; c.fill();
  g = c.createLinearGradient(o[0] - rx, o[1] - h - ry, o[0] + rx, o[1] - h + ry); g.addColorStop(0, isoRgb(isoMix(col, WHITE, .7))); g.addColorStop(1, isoRgb(isoMix(col, WHITE, .2)));
  c.beginPath(); c.ellipse(o[0], o[1] - h, rx, ry, 0, 0, TAU); c.fillStyle = g; c.fill(); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = .8; c.stroke();
}
export function isoBall(v, x, y, z, r, col){
  const c = v.c, o = isoP(v, x, y, z), R = r*v.K, g = c.createRadialGradient(o[0] - R*.35, o[1] - R*.42, R*.08, o[0], o[1], R*1.05);
  g.addColorStop(0, isoRgb(isoMix(col, WHITE, .85))); g.addColorStop(.35, isoRgb(isoMix(col, WHITE, .22))); g.addColorStop(1, isoRgb(isoMix(col, NIGHT, .55)));
  c.beginPath(); c.arc(o[0], o[1], R, 0, TAU); c.fillStyle = g; c.fill();
}
/* light or shade lying on the floor */
export function isoPool(v, x, y, r, col, a, z = 0){
  if(a <= .004) return;
  const c = v.c, o = isoP(v, x, y, z), R = r*v.K; c.save(); c.translate(o[0], o[1]); c.scale(1, v.up);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, R); g.addColorStop(0, isoRgb(col, a)); g.addColorStop(.5, isoRgb(col, a*.36)); g.addColorStop(1, isoRgb(col, 0)); c.fillStyle = g; c.fillRect(-R, -R, 2*R, 2*R); c.restore();
}
/* a line that draws itself: `part` of its length, from the start */
export function isoDraw(v, pts, part, stroke, w){
  if(part <= 0) return;
  const L = pts.slice(1).map((p, i)=> Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])), all = L.reduce((a, b)=> a + b, 0); let left = all*isoClamp(part); const out = [pts[0]];
  for(let i = 0; i < L.length && left > 0; i++){ const k = Math.min(1, left/L[i]), a = pts[i], b = pts[i + 1]; out.push([a[0] + (b[0] - a[0])*k, a[1] + (b[1] - a[1])*k, a[2] || 0]); left -= L[i]; }
  isoPoly(v, out, null, stroke, w);
}
