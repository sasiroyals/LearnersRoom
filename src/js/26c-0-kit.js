/* 26c-0-kit.js: drawing pieces shared by the lessons written for the topics that were still "coming later"
   (the 26c-* files). Each simulation in those files has the same shape as the ones in 26a-dsa-sims.js: Python, Java and
   pseudocode sharing #@tags, a JavaScript mirror that records one step per line run with real counters, a picture per
   step, inputs, and count(I). The pictures draw only what the step recorded.

   Motion comes from the player's dsMorph (27-dsa.js): every node block carries data-k (its identity), so when a step
   moves a node it glides to its new place, a new node grows in, and pointer flags (.al-p i, matched by name) slide from
   the node they were under to the one they name now. Wires are redrawn each step; the wire a step just changed is
   drawn in with a short stroke animation so the eye catches the one reference that changed.

   lxScene: an HTML stage positioned in scene units (--u), so it fits the stage at any width, with one SVG layer for
   the wires underneath. Node blocks reuse the look of the array cells: raised, with a "next" compartment. */
import { esc } from './00-core.js';
import { alCells } from './20k-scenes.js';

export const LX_W = 64, LX_H = 46;
export function lxEsc(s){ return esc(String(s)); }
export function lxEdge(cx, cy, dx, dy, w, h){
  const ax = Math.abs(dx) || 1e-9, ay = Math.abs(dy) || 1e-9, t = Math.min((w/2)/ax, (h/2)/ay);
  return [cx + dx*t, cy + dy*t];
}
export function lxArrowHead(x, y, fx, fy, s){
  const a = Math.atan2(y - fy, x - fx), k = s || 9, b = 0.45;
  return `M${(x - k*Math.cos(a - b)).toFixed(1)} ${(y - k*Math.sin(a - b)).toFixed(1)} L${x.toFixed(1)} ${y.toFixed(1)} L${(x - k*Math.cos(a + b)).toFixed(1)} ${(y - k*Math.sin(a + b)).toFixed(1)}`;
}
export const lxFlags = f => `<span class="al-p">${(f || []).map(p=> `<i>${lxEsc(p)}</i>`).join('')}</span>`;
export const lxSize = n => n.kind==='none' ? [52, 30] : [n.w || LX_W, n.h || LX_H];
/* nodes: [{id, k, x, y, t, cls, flags:[names], top:'head', kind:'node'|'none'|'box'|'slot', w, h}]
     k is the identity used for gliding (defaults to id); a 'box' has no next compartment.
   links: [{a, b, cls, bend, label}]  bend: sideways offset of the curve's middle, in scene units; cls 'new' draws in.
   o: {w, h, label, key:[[cls, text]], extra:html drawn after the stage} */
export function lxScene(nodes, links, o){
  const by = {}; nodes.forEach(n=> by[n.id] = n);
  const W = o.w, H = o.h;
  let wires = '';
  links.forEach(L=>{
    const A = by[L.a], B = by[L.b]; if(!A || !B) return;
    const [aw, ah] = lxSize(A), [bw, bh] = lxSize(B);
    const mx = (A.x + B.x)/2, my = (A.y + B.y)/2, dx = B.x - A.x, dy = B.y - A.y, len = Math.hypot(dx, dy) || 1, bend = L.bend || 0;
    const cx = mx - dy/len*bend, cy = my + dx/len*bend;
    /* a list node's wire leaves from its next compartment, on the right */
    const sx = A.kind==='node' || !A.kind ? A.x + aw/2 - 9 : A.x;
    const [x1, y1] = A.kind==='node' || !A.kind ? [sx, A.y] : lxEdge(A.x, A.y, cx - A.x, cy - A.y, aw, ah);
    const [x2, y2] = lxEdge(B.x, B.y, cx - B.x, cy - B.y, bw + 8, bh + 8);
    const d = `M${x1.toFixed(1)} ${y1.toFixed(1)} Q${cx.toFixed(1)} ${cy.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
    wires += `<g class="lx-l ${L.cls || ''}"><path pathLength="100" d="${d}"/><path class="lx-hd" d="${lxArrowHead(x2, y2, cx, cy)}"/>` +
      (L.label ? `<text class="lx-ll" x="${cx.toFixed(1)}" y="${(cy - 7).toFixed(1)}">${lxEsc(L.label)}</text>` : '') + `</g>`;
  });
  let s = `<div class="lx" style="--W:${W};--H:${H}${o.scale ? ';--s:' + o.scale : ''}" role="img" aria-label="${lxEsc(o.label || '')}">`;
  s += `<svg class="lx-wires" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${o.under || ''}${wires}</svg>`;
  nodes.forEach(n=>{
    const pos = `left:calc(${n.x}*var(--u));top:calc(${n.y}*var(--u))`;
    if(n.kind==='none'){ s += `<div class="lx-none ${n.cls || ''}" style="${pos}"><span>${lxEsc(n.t || 'None')}</span>${lxFlags(n.flags)}</div>`; return; }
    const [w, h] = lxSize(n), nx = n.kind!=='box' && n.kind!=='slot';
    s += `<div class="lx-node ${n.kind || 'node'} ${n.cls || ''}" style="${pos};--w:${w};--h:${h}">
      ${n.top ? `<span class="lx-top">${lxEsc(n.top)}</span>` : ''}
      <div class="lx-blk" data-k="${lxEsc(n.k!=null ? n.k : n.id)}"><span class="lx-v">${lxEsc(n.t)}</span>${nx ? '<span class="lx-nx"><i></i></span>' : ''}</div>
      ${n.sub!=null && n.sub!=='' ? `<span class="lx-sub">${lxEsc(n.sub)}</span>` : ''}
      ${lxFlags(n.flags)}</div>`;
  });
  s += `</div>`;
  if(o.key) s += `<p class="lx-key">${o.key.map(([c, t])=> `<span><i class="${c}"></i>${t}</span>`).join('')}</p>`;
  return s + (o.extra || '');
}
/* a list in a row: vals with next wires, and the pointer flags under the nodes. ids give nodes an identity that
   survives being moved (defaults to the position). */
export function lxRow(vals, o={}){
  const gap = o.gap || 104, x0 = o.x0 || 52, y = o.y || 46, nodes = [], links = [], ids = o.ids || vals.map((_, i)=> i);
  vals.forEach((v, i)=> nodes.push({id:'n' + ids[i], k:(o.kp || 'n') + ids[i], x:x0 + i*gap, y, t:v, cls:(o.cls || {})[i] || '', flags:(o.ptr || {})[i] || [], top: i===(o.head==null ? 0 : o.head) ? (o.headName || 'head') : ''}));
  if(o.none!==false) nodes.push({id:'none', kind:'none', x:x0 + vals.length*gap - 14, y, flags:(o.ptr || {})[vals.length] || []});
  vals.forEach((_, i)=>{ if(i + 1 < vals.length || o.none!==false) links.push({a:'n' + ids[i], b: i + 1 < vals.length ? 'n' + ids[i + 1] : 'none', cls:(o.lcls || {})[i] || ''}); });
  return {nodes, links, w: x0 + vals.length*gap + (o.none!==false ? 20 : -30), h: y + 74};
}
/* a ring of k positions (a circular buffer or a circular list), position 0 at the top, going clockwise */
export function lxRingPos(k, R){ const r = R || Math.max(110, k*22), c = r + 66; return {R:r, cx:c, cy:c - 6, W:2*c, H:2*c, at:i=>{ const a = -Math.PI/2 + 2*Math.PI*i/k; return [c + r*Math.cos(a), c - 6 + r*Math.sin(a), a]; }}; }
export function lxRing(slots, o={}){
  const k = slots.length, P = lxRingPos(k, o.r), nodes = [];
  slots.forEach((v, i)=>{ const [x, y] = P.at(i), empty = v==null || v==='';
    nodes.push({id:'s' + i, k: o.keys ? o.keys[i] : 'v' + i + ':' + v, kind:'slot', x, y, w:58, h:46, t: empty ? '' : v, cls:(empty ? 'empty ' : '') + ((o.cls || {})[i] || ''), flags:(o.ptr || {})[i] || [], top: o.idx===false ? '' : String(i)}); });
  /* the direction of travel: short arrows on the track between neighbouring positions */
  let under = `<circle class="lx-track" cx="${P.cx}" cy="${P.cy}" r="${P.R}"/>`;
  for(let i = 0; i < k; i++){
    const a = -Math.PI/2 + 2*Math.PI*(i + .5)/k, x = P.cx + P.R*Math.cos(a), y = P.cy + P.R*Math.sin(a);
    under += `<path class="lx-tick" d="${lxArrowHead(x, y, P.cx + P.R*Math.cos(a - .1), P.cy + P.R*Math.sin(a - .1), 8)}"/>`;
  }
  if(o.centre) under += `<text class="lx-cen" x="${P.cx}" y="${P.cy - 4}">${lxEsc(o.centre[0])}</text><text class="lx-cen2" x="${P.cx}" y="${P.cy + 20}">${lxEsc(o.centre[1] || '')}</text>`;
  return lxScene(nodes, [], {w:P.W, h:P.H, label:o.label, under, key:o.key, extra:o.extra, scale:o.scale || .66});
}
/* a labelled row of values (a Python list or Java array) drawn with the array cells; an empty one shows one hatched slot */
export function lxTray(label, a, o={}){
  return `<div class="lx-tray"><p class="lx-th">${label}${o.sub ? ` <span>${o.sub}</span>` : ''}</p>${alCells(a.length ? a : [''], {cls: a.length ? (o.cls || {}) : {0:'hole'}, ptr: o.ptr || {}, label, noIdx: !a.length || o.noIdx, keys: a.length ? o.keys : null, small: o.small})}</div>`;
}
/* what the run has produced so far, as a row of small blocks */
export const lxOut = (label, a, o={})=> `<p class="lx-out"><span class="lx-oh">${label}</span>${a.length ? a.map((x, i)=> `<b class="${i===a.length - 1 && o.fresh ? 'new' : ''}"${o.keys ? ` data-k="${lxEsc(o.keys[i])}"` : ''}>${lxEsc(x)}</b>`).join('') : '<em>nothing yet</em>'}</p>`;
/* reading an "ops" string: tokens separated by spaces */
export const lxTokens = s => String(s).trim().split(/\s+/).filter(Boolean);

/* A linked structure drawn from its real pointers. v.ns: [{id, t, nx, pv, kind, w, hx}] where nx and pv are node ids
   (or null); v.start: the id the walk starts from. Nodes are laid out in the order you meet them following next from
   start, so when a step rewires the list the nodes glide to their new places. A node that cannot be reached is drawn
   lifted below the row at slot hx (its home), still showing where its own next points.
   v.ptr: {name: id | 'none'}; v.cls: {id: class}; v.ch: [id, 'n' | 'p'], the reference this step changed.
   o: {dll: draw prev wires too, gap, key} */
export function lxLinked(v, o={}){
  const by = {}; v.ns.forEach(n=> by[n.id] = n);
  const order = [], seen = {}; let c = v.start;
  while(c!=null && by[c] && !seen[c]){ seen[c] = 1; order.push(c); c = by[c].nx; }
  const cyc = c!=null && seen[c];
  const gap = o.gap || 104, x0 = 52, y = 50, pos = {};
  order.forEach((id, i)=> pos[id] = [x0 + i*gap, y]);
  let lifted = false, maxSlot = order.length;
  v.ns.forEach(n=>{ if(!pos[n.id]){ const hx = n.hx!=null ? n.hx : order.length; pos[n.id] = [x0 + hx*gap, y + 118]; lifted = true; maxSlot = Math.max(maxSlot, hx + 1); } });
  const last = order[order.length - 1], noneAt = [x0 + order.length*gap - 14, y];
  const ptrAt = {}; Object.entries(v.ptr || {}).forEach(([p, id])=>{ (ptrAt[id==null ? 'none' : id] = ptrAt[id==null ? 'none' : id] || []).push(p); });
  const nodes = v.ns.map(n=> ({id:n.id, k:'n' + n.id, x:pos[n.id][0], y:pos[n.id][1], t:n.t, kind:n.kind || (o.dll ? 'box' : 'node'), w:n.w, cls:(v.cls || {})[n.id] || '', flags:ptrAt[n.id] || [], top:(v.top || {})[n.id] || ''}));
  const showNone = !cyc && (o.none!==false);
  if(showNone) nodes.push({id:'none', kind:'none', x:noneAt[0], y, flags:ptrAt.none || []});
  const links = [], ch = v.ch || [];
  v.ns.forEach(n=>{
    const isNew = ch[0]===n.id && ch[1]==='n';
    if(n.nx==null){ if(n.id===last && showNone) links.push({a:n.id, b:'none', cls:isNew ? 'new' : '', bend:o.dll ? -14 : 0}); return; }
    const A = pos[n.id], B = pos[n.nx]; if(!B) return;
    const back = B[1]===A[1] && B[0] <= A[0];
    links.push({a:n.id, b:n.nx, cls:(isNew ? 'new ' : '') + ((v.lcls || {})[n.id] || ''), bend: back ? -(A[0] - B[0])*0.32 - 40 : o.dll ? -14 : 0});
  });
  if(o.dll) v.ns.forEach(n=>{ if(n.pv==null || !pos[n.pv]) return; links.push({a:n.id, b:n.pv, cls:'p' + (ch[0]===n.id && ch[1]==='p' ? ' new' : ''), bend:-14}); });
  const W = x0 + Math.max(maxSlot, order.length + (showNone ? 1 : 0))*gap - (showNone ? 40 : 52) + 10;
  const fl = Math.max(0, ...nodes.map(n=> n.flags.length));
  const H = (lifted ? y + 118 + 40 : y + 40) + (cyc ? 60 : 0) + fl*24 + 12;
  return lxScene(nodes, links, {w:Math.max(W, 220), h:H, label:o.label || ('Linked list: ' + order.map(id=> by[id].t).join(', ')), key:o.key, extra:o.extra});
}
