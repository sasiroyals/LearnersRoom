/* 24b-build-tools.js: building tools around the playground canvas.
   - The parts library: grouped (networking, compute, caching, storage, messaging, security, observability) and searchable.
   - Selecting several parts: Shift or Ctrl click, Shift-drag a box on the canvas, Ctrl A. A group moves, duplicates
     (with the wires between its parts), lines up and is removed together.
   - Tidy the layout: arranges parts in columns by how many hops they are from the users, so wires run left to right.
   - Designs: save the current design under a name in this browser, reopen or delete saved ones, open a design file.
   - Export: the diagram as SVG or PNG (with the live numbers in a caption), or the design as a JSON file.
   - Reset: back to just the users. Every one of these goes through undo.
   - The bottleneck: the busiest part at or above 85% (or down while traffic still reaches it) gets a tag on the canvas. */
import { $, esc, store } from './00-core.js';
import { toast } from './00e-ui.js';
import { RIG_GEO_CELLS, RIG_GLYPH, RIG_KINDS, RIG_SVG, Rig, rigFmt } from './17-rig.js';
import { BD_AI, BD_DENS, BD_H, BD_JOBS, BD_KEYS, BD_MAX_N, BD_OLAP, BD_W, bd, bdAdd, bdClean, bdMarkSel, bdRedraw, bdRoom, bdSave, bdSide, bdTick, renderBuild } from './24-build.js';
import { bdAnnounce, bdCanLink, bdCommit, bdDecorate, bdMenu, bdMenuClose, bdMenuPlace, bdName, bdNewId } from './24a-build-edit.js';

export const BD_SAVED_KEY = 'lr.build.saved';
export const BD_SAVED_MAX = 40;

/* ---------- toolbar ---------- */
export function bdToolButtons(){
  return `<button type="button" class="btn sm" id="bd-tidy" title="Arrange parts in columns, users on the left">Tidy up</button>
    <button type="button" class="btn sm" id="bd-designs" aria-haspopup="dialog" title="Save this design, or open one you saved">Save</button>
    <button type="button" class="btn sm" id="bd-export" aria-haspopup="menu">Export</button>
    <button type="button" class="btn sm" id="bd-reset" title="Start again with only the users (undo brings it back)">Reset</button>`;
}
export function bdToolsBind(){
  $('#bd-tidy').onclick = ()=> bdTidy();
  $('#bd-reset').onclick = ()=> bdReset();
  $('#bd-designs').onclick = e=>{ const b = e.currentTarget.getBoundingClientRect(); bdDesigns(b.left, b.bottom + 6); };
  $('#bd-export').onclick = e=>{ const b = e.currentTarget.getBoundingClientRect(); bdMenu(b.left, b.bottom + 6, [
    {label:'Picture (SVG)', run:()=> bdExportSvg()},
    {label:'Picture (PNG)', run:()=> bdExportPng()},
    {label:'Design file (JSON)', run:()=> bdExportJson()},
  ], 'Export this design'); };
  /* library search */
  const q = $('#bd-pal-q');
  q.oninput = ()=> bdPalFilter(q.value);
  q.onkeydown = e=>{ if(e.key==='Enter'){ const b = $('#bd-pal-in .bd-part:not([hidden])'); if(b){ e.preventDefault(); bdAdd(b.dataset.add); } } else if(e.key==='Escape' && q.value){ e.stopPropagation(); q.value = ''; bdPalFilter(''); } };
  /* Shift-drag on empty canvas draws a selection box */
  const R = bd.R;
  R.svg.addEventListener('pointerdown', e=>{
    if(!e.shiftKey || e.button!==0 || bd.link || !e.target.classList.contains('rig-bg')) return;
    e.stopPropagation(); e.preventDefault();
    const p = Rig.toSvg(R, e.clientX, e.clientY); bd.marquee = {x0:p.x, y0:p.y, x1:p.x, y1:p.y};
    bdOverlay().insertAdjacentHTML('beforeend', '<rect class="bd-box" x="0" y="0" width="0" height="0"/>');
  }, true);
}
export function bdOverlay(){ let ov = bd.R.svg.querySelector('.bd-ov'); if(!ov){ bdDecorate(); ov = bd.R.svg.querySelector('.bd-ov'); } return ov; }
window.addEventListener('pointermove', e=>{
  const M = bd.marquee; if(!M || !bd.R) return;
  const p = Rig.toSvg(bd.R, e.clientX, e.clientY); M.x1 = p.x; M.y1 = p.y;
  const r = bd.R.svg.querySelector('.bd-box'); if(!r) return;
  r.setAttribute('x', Math.min(M.x0, M.x1)); r.setAttribute('y', Math.min(M.y0, M.y1)); r.setAttribute('width', Math.abs(M.x1 - M.x0)); r.setAttribute('height', Math.abs(M.y1 - M.y0));
});
window.addEventListener('pointerup', ()=>{
  const M = bd.marquee; if(!M) return;
  const r = bd.R && bd.R.svg.querySelector('.bd-box'); if(r) r.remove();
  const x0 = Math.min(M.x0, M.x1), x1 = Math.max(M.x0, M.x1), y0 = Math.min(M.y0, M.y1), y1 = Math.max(M.y0, M.y1);
  const ids = bd.B.nodes.filter(n=>{ const p = Rig.at(bd.R, n); return p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1; }).map(n=> n.id);
  setTimeout(()=> bd.marquee = null, 0);
  if(ids.length) bdSelectMany(ids);
});

/* ---------- the library ---------- */
export function bdPalFilter(t){
  t = t.trim().toLowerCase(); let shown = 0;
  const has = txt=> (' ' + txt.toLowerCase().replace(/[^a-z0-9 ]/g, ' ')).includes(' ' + t);
  $('#bd-pal-in').querySelectorAll('.bd-pal-g').forEach(g=>{
    let any = false;
    g.querySelectorAll('.bd-part').forEach(b=>{ const K = RIG_KINDS[b.dataset.add]; const on = !t || has(K.name + ' ' + K.short + ' ' + g.dataset.cat + ' ' + K.help); b.hidden = !on; if(on){ any = true; shown++; } });
    g.hidden = !any;
  });
  const none = $('#bd-pal-none'); none.hidden = !!shown; none.textContent = shown ? '' : `No part matches “${t}”.`;
}

/* ---------- several parts at once ---------- */
export function bdToggleMulti(id){
  let m = bd.multi.length ? bd.multi.slice() : (bd.sel ? [bd.sel] : []);
  m = m.includes(id) ? m.filter(x=> x!==id) : m.concat(id);
  bdSelectMany(m);
}
export function bdSelectMany(ids){
  ids = ids.filter(id=> bd.B.nodes.some(n=> n.id===id));
  bd.esel = null;
  if(ids.length <= 1){ bd.multi = []; bd.sel = ids[0] || null; } else { bd.multi = ids; bd.sel = null; }
  bdMarkSel(); bdSide();
}
export function bdSelectConnected(id){
  const seen = new Set([id]), st = [id];
  while(st.length){ const x = st.pop(); bd.B.edges.forEach(([a, b])=>{ const y = a===x ? b : b===x ? a : null; if(y && !seen.has(y)){ seen.add(y); st.push(y); } }); }
  bdSelectMany([...seen]);
}
export function bdRemoveMany(ids){
  const B = bd.B, kill = new Set(ids.filter(id=> B.nodes.some(n=> n.id===id && n.kind!=='client')));
  if(!kill.size){ toast('The users stay: every request starts there.'); return 0; }
  bdCommit();
  B.nodes = B.nodes.filter(n=> !kill.has(n.id)); B.edges = B.edges.filter(([a, b])=> !kill.has(a) && !kill.has(b));
  bd.multi = []; bd.sel = null; bd.esel = null;
  bdSave(); bdRedraw(); bdSide(); bdTick(); bdAnnounce(`Removed ${kill.size} part${kill.size > 1 ? 's' : ''}`);
  return kill.size;
}
export function bdDuplicateMany(ids){
  const B = bd.B, src = B.nodes.filter(n=> ids.includes(n.id) && n.kind!=='client'); if(!src.length) return [];
  bdCommit();
  const map = {};
  src.forEach(n=>{ const c = bdClean(n); c.id = bdNewId(n.kind); delete c.label; Object.assign(c, bdRoom(n.x + 40, n.y + 100)); map[n.id] = c.id; B.nodes.push(c); });
  B.edges.filter(([a, b])=> map[a] && map[b]).forEach(([a, b])=> B.edges.push([map[a], map[b]]));
  bdSave(); bdRedraw(); bdSelectMany(Object.values(map)); bdTick();
  bdAnnounce(`Duplicated ${src.length} parts`); return Object.values(map);
}
export function bdAlign(how){
  const ns = bd.B.nodes.filter(n=> bd.multi.includes(n.id)); if(ns.length < 2) return;
  bdCommit();
  if(how==='row'){
    const y = Math.round(ns.reduce((s, n)=> s + n.y, 0)/ns.length); ns.sort((a, b)=> a.x - b.x);
    const x0 = ns[0].x, span = Math.max(ns[ns.length - 1].x - x0, (ns.length - 1)*130), step = span/(ns.length - 1), start = Math.max(40, Math.min(x0, BD_W - 40 - span));
    ns.forEach((n, i)=>{ n.y = y; n.x = Math.round(Math.min(BD_W - 40, start + i*step)); });
  } else {
    const x = Math.round(ns.reduce((s, n)=> s + n.x, 0)/ns.length); ns.sort((a, b)=> a.y - b.y);
    const y0 = ns[0].y, span = Math.max(ns[ns.length - 1].y - y0, (ns.length - 1)*110), step = span/(ns.length - 1), start = Math.max(40, Math.min(y0, BD_H - 70 - span));
    ns.forEach((n, i)=>{ n.x = x; n.y = Math.round(Math.min(BD_H - 70, start + i*step)); });
  }
  bdSave(); bdRedraw();
}
export function bdMultiSide(box){
  const ns = bd.B.nodes.filter(n=> bd.multi.includes(n.id)), M = bd.M;
  const cost = ns.reduce((s, n)=> s + (RIG_KINDS[n.kind].cost || 0)*(n.n || 1)*(n.kind==='sql' ? 1 + (n.replicas || 0) : 1)*(n.shards || 1), 0);
  box.innerHTML = `<h2>${ns.length} parts selected</h2>
    <ul class="bd-multi">${ns.map(n=> `<li><svg viewBox="-36 -30 72 60" aria-hidden="true" style="--k:${RIG_KINDS[n.kind].tint}" class="bd-glyph rig-n">${RIG_GLYPH[n.kind]}</svg><span>${esc(bdName(n))}${(n.n || 1) > 1 ? ` ×${n.n}` : ''}</span><b>${M && M.node[n.id] && n.kind!=='client' ? rigFmt.pct(Math.min(999, (M.node[n.id].util || 0)*100)) : ''}</b></li>`).join('')}</ul>
    <p class="bd-muted">Together they cost ${rigFmt.usd(cost)} a month. Drag any of them to move the group; Shift-click adds or removes a part.</p>
    <div class="bd-act"><button type="button" class="btn sm" id="bd-m-row">Line up in a row</button><button type="button" class="btn sm" id="bd-m-col">Line up in a column</button></div>
    <div class="bd-act"><button type="button" class="btn sm" id="bd-m-dup">Duplicate</button><button type="button" class="btn sm bd-del" id="bd-m-del">Remove</button></div>`;
  $('#bd-m-row').onclick = ()=> bdAlign('row'); $('#bd-m-col').onclick = ()=> bdAlign('col');
  $('#bd-m-dup').onclick = ()=> bdDuplicateMany(bd.multi); $('#bd-m-del').onclick = ()=> bdRemoveMany(bd.multi);
}

/* ---------- tidy: columns by hops from the users ---------- */
export function bdTidy(){
  const B = bd.B; if(B.nodes.length < 2) return;
  const inDeg = {}, kids = {}; B.nodes.forEach(n=>{ inDeg[n.id] = 0; kids[n.id] = []; });
  B.edges.forEach(([a, b])=>{ if(kids[a] && inDeg[b]!=null){ kids[a].push(b); inDeg[b]++; } });
  /* longest path from a start (users first) gives each part its column; the graph has no loops */
  const layer = {}, order = [], deg = Object.assign({}, inDeg), q = B.nodes.filter(n=> !deg[n.id]).sort((a, b)=> (a.kind==='client' ? -1 : 0) - (b.kind==='client' ? -1 : 0)).map(n=> n.id);
  q.forEach(id=> layer[id] = 0);
  while(q.length){ const id = q.shift(); order.push(id); kids[id].forEach(c=>{ layer[c] = Math.max(layer[c] || 0, layer[id] + 1); if(--deg[c]===0) q.push(c); }); }
  /* parts nothing reaches and that reach nothing sit in the column after the last */
  const lone = B.nodes.filter(n=> n.kind!=='client' && !inDeg[n.id] && !kids[n.id].length);
  const maxL = Math.max(0, ...B.nodes.filter(n=> !lone.includes(n)).map(n=> layer[n.id] || 0));
  lone.forEach(n=> layer[n.id] = maxL + 1);
  const L = Math.max(...Object.values(layer)) + 1, cols = Array.from({length:L}, ()=> []);
  B.nodes.forEach(n=> cols[layer[n.id]].push(n));
  bdCommit();
  const xs = i=> L===1 ? BD_W/2 : Math.round(90 + i*(BD_W - 180)/(L - 1));
  const parents = id=> B.edges.filter(e=> e[1]===id).map(e=> B.nodes.find(n=> n.id===e[0])).filter(Boolean);
  cols.forEach((col, i)=>{
    col.forEach(n=>{ const ps = parents(n.id); n._k = ps.length ? ps.reduce((s, p)=> s + p.y, 0)/ps.length : n.y; });
    col.sort((a, b)=> a._k - b._k || a.y - b.y);
    const c = col.length, gap = Math.min(150, (BD_H - 110)/Math.max(1, c - 1)), mid = (BD_H - 30)/2;
    col.forEach((n, j)=>{ n.x = xs(i); n.y = Math.round(Math.max(40, Math.min(BD_H - 70, mid + (j - (c - 1)/2)*gap))); delete n._k; });
  });
  bdSave(); bdRedraw(); bdAnnounce('Layout tidied');
}
export function bdReset(){
  const B = bd.B; if(B.nodes.length===1 && !B.edges.length) return;
  bdCommit();
  const u = B.nodes.find(n=> n.kind==='client');
  B.nodes = [Object.assign(bdClean(u), {x:90, y:280})]; B.edges = []; bd.sel = null; bd.esel = null; bd.multi = [];
  bdSave(); bdRedraw(); bdSide(); bdTick(); toast('Back to just the users. Undo brings the design back.');
}

/* ---------- the bottleneck tag ---------- */
export function bdBottleneck(M){
  if(!bd.R) return;
  const ov = bd.R.svg.querySelector('.bd-ov'); if(!ov) return;
  let g = ov.querySelector('.bd-bn'); if(!g){ g = document.createElementNS(RIG_SVG, 'g'); g.setAttribute('class', 'bd-bn'); ov.prepend(g); }
  let top = null, tu = 0;
  bd.B.nodes.forEach(n=>{ if(n.kind==='client' || n.kind==='monitor') return; const r = M.node[n.id]; if(!r) return;
    const dead = (n.down || 0) >= (n.n || 1) && r.offered > 0.5, u = dead ? 99 : (r.util || 0);
    if(u >= .85 && u > tu){ tu = u; top = n; } });
  bd.busy = top && !bd.link ? top.id : null;
  if(!top || bd.link){ g.innerHTML = ''; return; }
  const dead = tu===99, txt = dead ? 'Down: requests fail here' : `Bottleneck · ${Math.round(tu*100)}% busy`, w = txt.length*6.3 + 18;
  const at = Rig.at(bd.R, top);
  g.innerHTML = `<g transform="translate(${at.x},${at.y - bd.R.F.top - 12})" class="${dead || tu > 1 ? 'bad' : 'warn'}"><rect x="${-w/2}" y="-11" width="${w}" height="22" rx="11"/><text text-anchor="middle" y="4">${esc(txt)}</text></g>`;
}

/* ---------- designs saved in this browser ---------- */
export function bdSaved(){ try{ const L = JSON.parse(store.get(BD_SAVED_KEY) || '[]'); return Array.isArray(L) ? L : []; }catch(e){ return []; } }
export function bdDesignNow(){ const B = bd.B; return {nodes:B.nodes.map(bdClean), edges:B.edges.map(e=> [...e]), rps:B.rpsBase || B.rps, reads:B.reads}; }
export function bdSaveAs(name){
  name = String(name || '').trim().slice(0, 60); if(!name){ toast('Give the design a name first.'); return false; }
  const L = bdSaved(), i = L.findIndex(d=> d.name.toLowerCase()===name.toLowerCase());
  const d = Object.assign({name, at:new Date().toISOString()}, bdDesignNow());
  if(i >= 0) L[i] = d; else L.unshift(d);
  if(L.length > BD_SAVED_MAX){ toast(`You can keep ${BD_SAVED_MAX} designs here. Delete one first, or download this one as a file.`); return false; }
  try{ store.set(BD_SAVED_KEY, JSON.stringify(L)); }catch(e){ toast('This browser refused to store the design (storage is full). Download it as a file instead.'); return false; }
  toast(i >= 0 ? `Updated “${name}”.` : `Saved “${name}” in this browser.`); return true;
}
/* checks a design from storage or a file: known parts, one set of users, wires that obey the routing rules */
export function bdCheckDesign(d){
  if(!d || !Array.isArray(d.nodes) || !Array.isArray(d.edges)) return {err:'This is not a playground design file.'};
  const ids = new Set(), nodes = [];
  for(const n of d.nodes){
    /* ids are names the playground made (letters, digits, - and _): a design file from someone else cannot smuggle markup in */
    if(!n || typeof n.id!=='string' || !/^[A-Za-z0-9_-]{1,40}$/.test(n.id) || !RIG_KINDS[n.kind] || ids.has(n.id)) return {err:`Part ${n && typeof n.id==='string' && /^[A-Za-z0-9_-]{1,40}$/.test(n.id) ? '“' + n.id + '”' : ''} is not valid (unknown kind, repeated id or an id with characters other than letters, digits, - and _).`};
    ids.add(n.id);
    const c = {id:n.id, kind:n.kind, x:Math.max(40, Math.min(BD_W - 40, +n.x || 100)), y:Math.max(40, Math.min(BD_H - 70, +n.y || 100))};
    ['n', 'replicas', 'shards'].forEach(k=>{ if(n[k]!=null) c[k] = Math.max(k==='replicas' ? 0 : 1, Math.min(k==='n' ? BD_MAX_N : 16, Math.round(+n[k] || 1))); });
    if(n.hit!=null) c.hit = Math.max(0, Math.min(.99, +n.hit || 0));
    if(n.kind==='ratelimit' && n.cap) c.cap = Math.max(250, Math.min(50000, Math.round(+n.cap/250)*250));
    if(n.kind==='ext' && n.cap) c.cap = Math.max(100, Math.min(20000, Math.round(+n.cap/100)*100));
    if(n.kind==='ws' && n.poll) c.poll = Math.max(1, Math.min(60, Math.round(+n.poll) || 5));
    if(n.kind==='stream'){ if(n.win) c.win = Math.max(1, Math.min(60, Math.round(+n.win) || 10)); if(BD_KEYS.includes(+n.keys)) c.keys = +n.keys; }
    if(n.kind==='auth' && n.mode==='token') c.mode = 'token';
    const ix = (v, list)=> list.includes(+v) ? +v : null, clampI = (v, a, b)=> Math.max(a, Math.min(b, Math.round(+v) || a));
    if(n.kind==='cron'){ if(ix(n.jobs, BD_JOBS)!=null) c.jobs = +n.jobs; if(n.spread) c.spread = true; }
    if(n.kind==='breaker' && n.fallback) c.fallback = true;
    if(n.kind==='registry' && n.ttl) c.ttl = clampI(n.ttl, 1, 30);
    if(n.kind==='geo'){ if(n.cell!=null) c.cell = clampI(n.cell, 0, RIG_GEO_CELLS.length - 1); if(n.radius) c.radius = clampI(n.radius, 1, 20); if(ix(n.density, BD_DENS)!=null) c.density = +n.density; }
    if(n.kind==='dwh'){ if(n.part) c.part = true; if(ix(n.olap, BD_OLAP)!=null) c.olap = +n.olap; }
    /* AI parts keep only the choices the inspector offers */
    const one = (key, field)=>{ const v = n[field || key]; const o = BD_AI[key].find(([x])=> String(x)===String(v)); if(o) c[field || key] = o[0]; };
    if(n.kind==='gpu') ['model', 'gpu', 'tp', 'bits', 'prompt', 'output'].forEach(k=> one(k));
    if(n.kind==='vector'){ one('vectors'); one('dims'); one('vbits', 'bits'); }
    if(n.kind==='embed') one('enc', 'model');
    if(n.kind==='guard') one('tokens');
    if(n.kind==='semcache' && n.hit!=null) c.hit = Math.max(0, Math.min(.99, +n.hit || 0));
    if(typeof n.label==='string') c.label = n.label.slice(0, 40);
    nodes.push(c);
  }
  if(!nodes.some(n=> n.kind==='client')) return {err:'The design has no users, so no traffic would enter it.'};
  const keep = bd.B; bd.B = {nodes, edges:[]};
  let dropped = 0; d.edges.forEach(e=>{ if(Array.isArray(e) && bdCanLink(e[0], e[1]).ok) bd.B.edges.push([e[0], e[1]]); else dropped++; });
  const out = bd.B; bd.B = keep;
  return {design:{nodes:out.nodes, edges:out.edges, rps:Math.max(100, Math.min(200000, +d.rps || 1000)), reads:[.5, .9, .99].includes(+d.reads) ? +d.reads : .9}, dropped};
}
export function bdOpenDesign(d, label){
  const v = bdCheckDesign(d); if(v.err){ toast(v.err); return false; }
  bdCommit();
  const B = bd.B; B.nodes = v.design.nodes; B.edges = v.design.edges; B.rps = B.rpsBase = v.design.rps; B.reads = v.design.reads;
  bd.sel = null; bd.esel = null; bd.multi = []; bd.scen = null; bd.hist = [];
  bdSave(); renderBuild();
  toast(`Opened ${label}.${v.dropped ? ` ${v.dropped} wire${v.dropped > 1 ? 's' : ''} broke the routing rules and ${v.dropped > 1 ? 'were' : 'was'} left out.` : ''}`);
  return true;
}
export function bdDesigns(cx, cy){
  bdMenuClose(); bd.menuFrom = document.activeElement;
  const m = document.createElement('div'); m.id = 'bd-menu'; m.className = 'bd-menu bd-designs'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-label', 'Saved designs');
  const draw = ()=>{
    const L = bdSaved();
    m.innerHTML = `<p class="bd-menu-h">Save this design in this browser</p>
      <form class="bd-save"><input class="bd-menu-q" id="bd-save-n" maxlength="60" placeholder="Name, for example Flash sale v2" aria-label="Design name" required><button type="submit" class="btn sm">Save</button></form>
      <p class="bd-menu-h">Saved designs</p>
      ${L.length ? `<ul class="bd-saved">${L.map((d, i)=> `<li><button type="button" class="bd-open" data-i="${i}"><span>${esc(d.name)}</span><em>${d.nodes.length} parts · ${esc(new Date(d.at).toLocaleDateString(undefined, {day:'numeric', month:'short'}))}</em></button><button type="button" class="bd-x" data-del="${i}" aria-label="Delete ${esc(d.name)}">×</button></li>`).join('')}</ul>` : '<p class="bd-muted bd-pad">Nothing saved yet.</p>'}
      <hr><button type="button" id="bd-file" role="menuitem"><span>Open a design file…</span></button><input type="file" id="bd-file-in" accept=".json,application/json" hidden>`;
    m.querySelector('form').onsubmit = e=>{ e.preventDefault(); if(bdSaveAs($('#bd-save-n').value)) draw(); };
    m.querySelectorAll('.bd-open').forEach(b=> b.onclick = ()=>{ const d = bdSaved()[+b.dataset.i]; bdMenuClose(); bdOpenDesign(d, `“${d.name}”`); });
    m.querySelectorAll('[data-del]').forEach(b=> b.onclick = ()=>{
      /* deleting a saved design cannot be undone, so the first press asks */
      if(b.dataset.sure!=='1'){ b.dataset.sure = '1'; b.textContent = 'Delete?'; b.classList.add('sure'); return; }
      const L2 = bdSaved(); const [gone] = L2.splice(+b.dataset.del, 1); store.set(BD_SAVED_KEY, JSON.stringify(L2)); toast(`Deleted “${gone.name}”.`); draw();
    });
    $('#bd-file').onclick = ()=> $('#bd-file-in').click();
    $('#bd-file-in').onchange = e=>{ const f = e.target.files[0]; if(!f) return; f.text().then(t=>{ let d; try{ d = JSON.parse(t); }catch(x){ toast('That file is not valid JSON.'); return; } bdMenuClose(); bdOpenDesign(d.design || d, `“${f.name}”`); }); };
    const n = $('#bd-save-n'); if(n) n.focus();
  };
  document.body.append(m); draw(); bdMenuPlace(m, cx, cy);
  m.addEventListener('keydown', e=>{ if(e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); bdMenuClose(); } });
}

/* ---------- export ---------- */
export function bdDownload(blob, name){ const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(()=> URL.revokeObjectURL(a.href), 4000); }
export function bdFileName(ext){ return `architecture-${new Date().toISOString().slice(0, 10)}.${ext}`; }
export function bdExportJson(){ bdDownload(new Blob([JSON.stringify({kind:'learnersroom-architecture', version:1, design:bdDesignNow()}, null, 2)], {type:'application/json'}), bdFileName('json')); }
/* a standalone SVG: styles are copied onto every element, so it looks the same outside the site */
export function bdSvgString(){
  const R = bd.R, src = R.svg;
  /* the picture shows the design, not the editor's selection */
  const marked = [...src.querySelectorAll('.bd-sel, .bd-esel')]; marked.forEach(el=> el.classList.add('bd-unsel'));
  marked.forEach(el=> el.classList.remove('bd-sel', 'bd-esel'));
  const clone = src.cloneNode(true);
  const A = [src, ...src.querySelectorAll('*')], C = [clone, ...clone.querySelectorAll('*')];
  clone.querySelectorAll('.bd-ports, .bd-ov, .bd-hit, .rig-pk > *').forEach(x=> x.setAttribute('data-drop', ''));
  const props = ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-dasharray', 'stroke-linecap', 'stroke-linejoin', 'opacity', 'font-family', 'font-size', 'font-weight', 'paint-order', 'display', 'visibility'];
  A.forEach((el, i)=>{ const cs = getComputedStyle(el), c = C[i]; c.setAttribute('style', props.map(p=> `${p}:${cs.getPropertyValue(p)}`).join(';')); c.removeAttribute('class'); c.removeAttribute('tabindex'); c.removeAttribute('role'); });
  clone.querySelectorAll('[data-drop]').forEach(x=> x.remove());
  marked.forEach(el=>{ el.classList.remove('bd-unsel'); });
  bdMarkSel();
  const at = bd.B.nodes.map(n=> Rig.at(R, n)), xs = at.map(p=> p.x), ys = at.map(p=> p.y);
  const x0 = Math.min(...xs) - 90, y0 = Math.min(...ys) - 80, w = Math.max(...xs) - Math.min(...xs) + 180, h = Math.max(...ys) - Math.min(...ys) + 190;
  const M = bd.M, cap = M ? `${rigFmt.rps(bd.B.rps)} requests a second · ${Math.round(bd.B.reads*100)}% reads · p95 ${rigFmt.ms(M.p95)} · ${rigFmt.pct(M.errPct)} failed · about ${rigFmt.usd(M.cost)} a month (Learners Room teaching model)` : '';
  clone.setAttribute('viewBox', `${x0} ${y0} ${w} ${h + 28}`); clone.setAttribute('width', Math.round(w)); clone.setAttribute('height', Math.round(h + 28));
  clone.setAttribute('xmlns', RIG_SVG); clone.removeAttribute('style');
  const bg = getComputedStyle($('#bd-rig')).backgroundColor, ink = getComputedStyle(document.body).color;
  clone.insertAdjacentHTML('afterbegin', `<rect x="${x0}" y="${y0}" width="${w}" height="${h + 28}" fill="${bg}"/>`);
  const t = document.createElementNS(RIG_SVG, 'text'); t.setAttribute('x', x0 + 16); t.setAttribute('y', y0 + h + 14);
  t.style.font = `500 12px ${getComputedStyle(document.body).fontFamily}`; t.style.fill = ink; t.style.opacity = '.7'; t.textContent = cap; clone.appendChild(t);
  return {svg:new XMLSerializer().serializeToString(clone), w:Math.round(w), h:Math.round(h + 28)};
}
export function bdExportSvg(){ const S = bdSvgString(); bdDownload(new Blob([S.svg], {type:'image/svg+xml'}), bdFileName('svg')); }
export function bdExportPng(){
  const S = bdSvgString(), img = new Image(), url = URL.createObjectURL(new Blob([S.svg], {type:'image/svg+xml'}));
  img.onload = ()=>{ const c = document.createElement('canvas'), k = 2; c.width = S.w*k; c.height = S.h*k; const x = c.getContext('2d'); x.scale(k, k); x.drawImage(img, 0, 0, S.w, S.h); URL.revokeObjectURL(url); c.toBlob(b=>{ if(b) bdDownload(b, bdFileName('png')); else toast('The browser could not draw the picture. Try SVG instead.'); }, 'image/png'); };
  img.onerror = ()=>{ URL.revokeObjectURL(url); toast('The browser could not draw the picture. Try SVG instead.'); };
  img.src = url;
}
window.LR_BUILD = Object.assign(window.LR_BUILD || {}, {selectMany:bdSelectMany, removeMany:bdRemoveMany, duplicateMany:bdDuplicateMany, align:bdAlign, tidy:bdTidy, reset:bdReset, saveAs:bdSaveAs, saved:bdSaved, open:bdOpenDesign, check:bdCheckDesign, svg:bdSvgString});
