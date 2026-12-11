/* 20k-scenes.js (bundle "kit"): scene pieces shared by the DSA simulations and the morph helper. Each is a small renderer that takes plain data
   and returns HTML for a stage, like alCells. Keys (data-k) let dsMorph glide items from one step to the next.

   scArcs(arcs)          ink arcs between two items of the same scene, drawn after layout (scLayout)
   scQueue(items, o)     a queue tray: front on the left, back on the right
   scStack(frames, o)    a call stack: the running call on top, the waiting ones under it
   scHeap(a, o)          a binary heap as a tree and as the array that stores it, the same items in both
   scBits(n, o)          a number as a row of bits with their place values
   scChip(key, label, v) a named value, such as "best so far", that tokens can fly into
   scWrap(html, arcs)    wraps a scene so arcs can be drawn over it
   scFly(list)           tokens that fly from one item to another as the step appears: a key into its bucket, a
                         value into a running total. list: [{from, to, text, cls}], from and to are data-k keys; from
                         may be an item of the previous step that has gone. Drawn by scFlyAll (called by dsMorph). */

/* ---------- arcs ----------
   arcs: [{from, to, label, cls}] where from and to are data-k keys inside the same scWrap. The SVG is filled in by
   scLayout once the browser has placed the items, and again when the stage changes size. */
import { esc } from './00-core.js';
import { DS_EASE, dsReduce } from './20k-kit.js';
export function scArcs(arcs){
  return arcs && arcs.length ? `<svg class="sc-arcs" aria-hidden="true" data-arcs="${esc(JSON.stringify(arcs))}"></svg>` : '';
}
export function scWrap(html, arcs){ return `<div class="sc-wrap">${html}${scArcs(arcs)}</div>`; }
export function scLayout(root){
  if(!root) return;
  root.querySelectorAll('.sc-arcs').forEach(svg=>{
    const wrap = svg.parentElement, box = wrap.getBoundingClientRect();
    if(!box.width) return;
    let arcs; try{ arcs = JSON.parse(svg.dataset.arcs); }catch(e){ return; }
    svg.setAttribute('viewBox', `0 0 ${box.width.toFixed(1)} ${box.height.toFixed(1)}`);
    svg.setAttribute('width', box.width.toFixed(1)); svg.setAttribute('height', box.height.toFixed(1));
    svg.innerHTML = arcs.map(a=>{
      const A = wrap.querySelector(`[data-k="${CSS.escape(a.from)}"]`), B = wrap.querySelector(`[data-k="${CSS.escape(a.to)}"]`);
      if(!A || !B) return '';
      const ra = A.getBoundingClientRect(), rb = B.getBoundingClientRect();
      const x1 = ra.left + ra.width/2 - box.left, x2 = rb.left + rb.width/2 - box.left;
      const top = Math.min(ra.top, rb.top) - box.top;
      const lift = Math.min(70, 22 + Math.abs(x2 - x1)*.28), y = top - 4, cy = y - lift;
      const hx = x2, hy = y;
      return `<g class="sc-arc ${esc(a.cls || '')}"><path d="M${x1.toFixed(1)} ${y.toFixed(1)} C ${x1.toFixed(1)} ${cy.toFixed(1)}, ${x2.toFixed(1)} ${cy.toFixed(1)}, ${x2.toFixed(1)} ${y.toFixed(1)}"/>` +
        `<path class="hd" d="M${(hx - 5).toFixed(1)} ${(hy - 8).toFixed(1)} L${hx.toFixed(1)} ${hy.toFixed(1)} L${(hx + 5).toFixed(1)} ${(hy - 8).toFixed(1)}"/>` +
        (a.label ? `<text x="${((x1 + x2)/2).toFixed(1)}" y="${(cy + lift*.25 - 2).toFixed(1)}">${esc(a.label)}</text>` : '') + `</g>`;
    }).join('');
  });
}
/* arcs depend on where things landed: redraw when a stage changes size */
export const scRO = typeof ResizeObserver==='function' ? new ResizeObserver(es=> es.forEach(e=> scLayout(e.target))) : null;
export function scWatch(canvas){ if(scRO && canvas && !canvas.dataset.scw){ canvas.dataset.scw = '1'; scRO.observe(canvas); } scLayout(canvas); }

/* ---------- a queue ---------- */
export function scQueue(items, o={}){
  const key = o.key || (x=> String(x)), fmt = o.fmt || String;
  return `<div class="sc-q" role="img" aria-label="${esc((o.label || 'queue') + ': ' + (items.length ? items.map(fmt).join(', ') : 'empty'))}">
    <span class="sc-ql">${esc(o.label || 'queue')}</span>
    <div class="sc-qt">${items.length ? items.map((x, i)=> `<b data-k="q-${esc(key(x))}" class="${o.cls && o.cls(x, i) || ''}">${esc(fmt(x))}${i===0 ? '<i>front</i>' : i===items.length - 1 ? '<i>back</i>' : ''}</b>`).join('') : '<em>empty</em>'}</div></div>`;
}

/* ---------- a call stack ----------
   frames: outermost first, [{name, note, cls}]; drawn with the running call on top */
export function scStack(frames, o={}){
  return `<div class="sc-st" role="img" aria-label="${esc('Call stack: ' + frames.map(f=> f.name).join(' then '))}">
    <span class="sc-ql">${esc(o.label || 'call stack')}</span>
    ${frames.length ? frames.slice().reverse().map((f, i)=> `<div class="sc-fr ${i===0 ? 'top' : ''} ${f.cls || ''}" data-k="fr-${esc(f.key || f.name)}"><code>${esc(f.name)}</code><span>${esc(f.note || (i===0 ? 'running' : 'waiting'))}</span></div>`).join('') : '<em>empty</em>'}
  </div>`;
}

/* ---------- a binary heap: tree and array, the same items ----------
   a: the array; o.cls[i]: classes for item i (e.g. 'cur', 'cmp', 'found'); o.ptr[i]: labels under array slots */
export function scHeap(a, o={}){
  const n = a.length, depth = n ? Math.floor(Math.log2(n)) + 1 : 1, dy = 64, W = Math.max(1, 2 ** (depth - 1)) * 54 + 20, H = depth*dy + 10;
  const nodes = a.map((v, i)=>{ const d = Math.floor(Math.log2(i + 1)), first = 2 ** d - 1, slots = 2 ** d;
    return {id:i, x:10 + (W - 20)*((i - first) + .5)/slots, y:28 + d*dy, t:String(v), sub:'[' + i + ']'}; });
  const edges = []; for(let i = 1; i < n; i++) edges.push([Math.floor((i - 1)/2), i, o.edge && o.edge(i) || '']);
  const st = {}; a.forEach((_, i)=> st[i] = (o.cls && o.cls[i]) || 'idle');
  const keys = o.keys || a.map((_, i)=> 'h' + i);
  return `<div class="sc-heap">${n ? alTreeSvg(nodes, edges, st, {w:W, h:H, r:17, label:o.label || 'Heap as a tree', max:Math.max(280, W*1.1)}) : '<p class="iw-empty">empty heap</p>'}
    <p class="al-cap">the same heap, stored as an array: the children of index i are at 2i + 1 and 2i + 2</p>
    ${n ? alCells(a, {cls:Object.fromEntries(Object.entries(o.cls || {}).map(([k, c])=> [k, c==='active' ? 'cur' : c==='done' ? 'found' : c==='wait' ? 'from' : c])), ptr:o.ptr || {}, keys, label:'Heap array'}) : ''}</div>`;
}

/* ---------- a number as bits ---------- */
export function scBits(n, o={}){
  const w = o.width || Math.max(4, (n >>> 0).toString(2).length), bits = [];
  for(let k = w - 1; k >= 0; k--) bits.push({k, b:(n >>> k) & 1});
  const hl = o.hl || {};
  return `<div class="sc-bits" role="img" aria-label="${esc((o.name || 'n') + ' = ' + n + ' = ' + bits.map(x=> x.b).join('') + ' in binary')}">
    ${o.name ? `<span class="sc-bn">${esc(o.name)}</span>` : ''}
    <div class="sc-br">${bits.map(x=> `<span class="sc-bit ${x.b ? 'one' : ''} ${hl[x.k] || ''}" data-k="${esc((o.key || 'b') + x.k)}"><b>${x.b}</b><i>${2 ** x.k}</i></span>`).join('')}</div>
    <span class="sc-bv">= <b>${n}</b></span></div>`;
}

/* ---------- a named value, such as "best so far" or "window sum" ---------- */
export function scChip(key, label, value, cls){
  return `<div class="sc-chip ${cls || ''}" data-k="${esc(key)}"><span>${esc(label)}</span><b>${esc(String(value))}</b></div>`;
}

/* ---------- flying tokens ---------- */
export function scFly(list){ return list && list.length ? `<template class="sc-fx" data-fly="${esc(JSON.stringify(list))}"></template>` : ''; }
export function scFlyAll(el, old){
  if(typeof dsReduce==='function' && dsReduce()) return;
  const box = el.getBoundingClientRect();
  el.querySelectorAll('template.sc-fx').forEach(t=>{
    let list; try{ list = JSON.parse(t.dataset.fly); }catch(e){ return; }
    list.forEach((f, i)=>{
      const find = k=> el.querySelector(`[data-k="${CSS.escape(k)}"], [data-fx="${CSS.escape(k)}"]`);
      const B = find(f.to); if(!B) return;
      const A = find(f.from);
      const r0 = old && old[f.from] || (A && A.getBoundingClientRect()); if(!r0) return;
      const r1 = B.getBoundingClientRect();
      const tok = document.createElement('span'); tok.className = 'sc-token ' + (f.cls || ''); tok.textContent = f.text; tok.setAttribute('aria-hidden', 'true');
      el.appendChild(tok);
      const w = tok.offsetWidth, h = tok.offsetHeight;
      const x0 = r0.left + r0.width/2 - box.left - w/2, y0 = r0.top + r0.height/2 - box.top - h/2;
      const x1 = r1.left + r1.width/2 - box.left - w/2, y1 = r1.top + r1.height/2 - box.top - h/2;
      const lift = Math.min(90, 30 + Math.hypot(x1 - x0, y1 - y0)*.25);
      tok.style.left = tok.style.top = '0px';
      const a = tok.animate([
        {transform:`translate(${x0}px, ${y0}px) scale(.7)`, opacity:0},
        {transform:`translate(${x0}px, ${y0}px) scale(1.1)`, opacity:1, offset:.12},
        {transform:`translate(${(x0 + x1)/2}px, ${Math.min(y0, y1) - lift}px) scale(1.15)`, opacity:1, offset:.55},
        {transform:`translate(${x1}px, ${y1}px) scale(1)`, opacity:1, offset:.92},
        {transform:`translate(${x1}px, ${y1}px) scale(.6)`, opacity:0}], {duration:900, delay:i*140, easing:'cubic-bezier(.45,0,.25,1)', fill:'both'});
      a.onfinish = ()=>{ tok.remove(); if(B.isConnected && !(B instanceof SVGElement)) B.animate([{transform:'scale(1)'}, {transform:'scale(1.12)'}, {transform:'scale(1)'}], {duration:320, easing:DS_EASE}); };
    });
  });
}

window.LR_SCENES = { fly:scFly, arcs:scArcs, wrap:scWrap, layout:scLayout, queue:scQueue, chip:scChip, stack:scStack, heap:scHeap, bits:scBits };

/* ---------- pictures: a row of cells, a tree (from 21-algo.js) ---------- */
export function alCells(a, o={}){
  const cls = Object.assign({}, o.cls || {}), ptr = o.ptr || {}, f = o.fmt || String;
  /* a run of window cells gets a start and an end, so the stage can draw one frame around the whole window */
  const inWin = i => /(^| )win( |$)/.test(cls[i] || '');
  a.forEach((_, i)=>{ if(inWin(i)){ if(!inWin(i - 1)) alAdd(cls, i, 'ws'); if(!inWin(i + 1)) alAdd(cls, i, 'we'); } });
  return `<div class="al-cells${o.small ? ' sm' : ''}" style="--n:${a.length}" role="img" aria-label="${esc(o.label || 'List: ' + a.map(f).join(', '))}">` + a.map((v, i)=>
    `<div class="al-cell ${cls[i] || ''}"${o.keys ? ` data-k="${o.keys[i]}"` : ''}><span class="al-v">${esc(f(v))}</span><span class="al-i">${o.noIdx ? '' : i}</span><span class="al-p">${(ptr[i] || []).map(p=>`<i>${esc(p)}</i>`).join('')}</span></div>`).join('') + `</div>`;
}
export const alAdd = (o, i, c)=>{ o[i] = o[i] ? o[i] + ' ' + c : c; };
export const alPtr = (o, i, p)=>{ (o[i] = o[i] || []).push(p); };
export function alTreeSvg(nodes, edges, st, o={}){
  /* nodes: [{id, x, y, t, sub}], edges: [[a, b, cls]], st: {id: class} */
  const W = o.w, H = o.h, by = {}; nodes.forEach(n=> by[n.id] = n);
  return `<svg class="al-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.label || '')}" style="max-width:${o.max || W}px">` +
    edges.map(([a, b, c])=> `<line class="al-e ${c || ''}" x1="${by[a].x}" y1="${by[a].y}" x2="${by[b].x}" y2="${by[b].y}"/>`).join('') +
    nodes.map(n=> `<g class="al-n ${st[n.id] || ''}" transform="translate(${n.x} ${n.y})"${o.fx ? ` data-fx="${esc(o.fx + n.id)}"` : ''}><circle class="al-nd" cy="3" r="${o.r || 17}"/><circle r="${o.r || 17}"/><text dy="4">${esc(n.t)}</text>${n.sub!=null && n.sub!=='' ? `<text class="al-sub" dy="${(o.r || 17) + 15}">${esc(n.sub)}</text>` : ''}</g>`).join('') + `</svg>`;
}

