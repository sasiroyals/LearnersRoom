/* 24a-build-edit.js: editing the architecture playground by hand.
   - Drag-to-connect: every part shows four dots (handles) on hover or when selected. Drag from one onto another part
     and the wire snaps to it. While dragging, parts that can take the wire light up and the rest fade, with the reason.
     Drop on empty canvas to add a new part there, already connected. A click on a dot (no drag) starts the same thing
     and follows the pointer until the next click, which also works on touch screens.
   - Wires carry real traffic in RigModel, so the rules below are the routing rules the model uses: storage answers
     requests and never forwards them, queues are drained by workers or services, a cache passes its misses to storage,
     nothing sends requests to the users, and no request can go round in a circle.
   - A selected wire shows handles at both ends; drag one to move that end. Wires can be reversed or deleted.
   - Undo and redo cover every change to the design. Right-click (or the Menu key) opens actions for a part, a wire
     or the canvas. Shortcuts: Delete, Ctrl Z, Ctrl Shift Z / Ctrl Y, Ctrl D, C (connect from the selected part), Esc. */
import { $, esc } from './00-core.js';
import { mode } from './00d-modes.js';
import { toast } from './00e-ui.js';
import { RIG_GLYPH, RIG_KINDS, RIG_SVG, Rig, rigFmt } from './17-rig.js';
import { BD_H, BD_PALETTE, BD_W, bd, bdAdd, bdClean, bdLink, bdMarkSel, bdRedraw, bdRoom, bdRemove, bdSave, bdSide, bdTick } from './24-build.js';
import { bdAlign, bdDuplicateMany, bdRemoveMany, bdSelectConnected, bdSelectMany, bdTidy } from './24b-build-tools.js';
import { bdGrow, bdHasServers, bdHeal, bdKill, bdOne } from './24f-build-servers.js';

/* the four dots of a part: on the edges of its plate, along the floor */
export function bdPorts(){ const F = bd.R.F, h = .72*F.K; return [['r', h, 0], ['l', -h, 0], ['t', 0, -h], ['b', 0, h]].map(([s, a, b])=> [s, +(a*F.ex[0] + b*F.ey[0]).toFixed(1), +(a*F.ex[1] + b*F.ey[1]).toFixed(1)]); }
export const BD_STORE = ['sql', 'nosql', 'blob'];
export const BD_HISTORY = 100;

export function bdNewId(kind){ let id; do id = kind + '-' + Math.random().toString(36).slice(2, 6); while(bd.B.nodes.some(n=> n.id===id)); return id; }
export function bdName(id){ const n = typeof id==='string' ? bd.B.nodes.find(x=> x.id===id) : id; return n ? (n.label || RIG_KINDS[n.kind].name) : String(id); }
/* can this part send requests on at all? */
/* stores send only to a change data capture process; the rest of these never send */
export function bdSends(n){ return !['monitor', 'search', 'ext', 'blob', 'geo', 'dwh', 'registry', 'gpu', 'vector', 'embed', 'guard'].includes(n.kind); }
/* AI parts your servers call: a GPU model server, a vector store, an embedding service, a guardrail classifier */
export const BD_AI_CALLED = ['gpu', 'vector', 'embed', 'guard', 'semcache'];
export const BD_COMPUTE = ['web', 'app', 'worker'];
/* where a cache's misses can go, and what a stream processor can write its results to */
export const BD_DATA = ['sql', 'nosql', 'blob', 'search', 'geo'];
export const BD_STREAM_TO = ['sql', 'nosql', 'blob', 'search', 'geo', 'dwh', 'cache', 'queue', 'kafka'];
export function bdSendsWhy(n){ return n.kind==='gpu' ? 'A GPU model server answers the prompts it is sent. It does not send requests on; the app server that called it does the rest.' : n.kind==='vector' ? 'A vector store answers nearest-neighbour searches. It does not send requests on; whatever embeds documents (an app server or a worker) writes to it.' : n.kind==='embed' ? 'The embedding service turns text into a vector and hands it back to the caller. It does not send requests on.' : n.kind==='guard' ? 'The guardrail scores text and hands the verdict back to the caller, which decides what to do. It does not send requests on.' : n.kind==='geo' ? 'A geo index answers nearby searches. Whatever updates locations (an app server or a worker) writes to it.' : n.kind==='dwh' ? 'A warehouse answers reports. Loads arrive from a stream processor or a worker; it does not send requests on.' : n.kind==='registry' ? 'The registry only receives heartbeats and lookups. Wire services to it; nothing is routed through it.' : n.kind==='search' ? 'A search index answers queries. It does not send requests on; whatever writes documents to it (an app server or an indexing worker) keeps it up to date.' : n.kind==='ext' ? 'This is someone else\'s service. It answers your calls; it does not send requests into your system.' : n.kind==='monitor' ? 'The metrics and logs collector only receives telemetry. Nothing is routed through it.' : n.kind==='blob' ? 'Object storage answers reads by URL. It does not send requests anywhere.' : `A database answers queries; it does not send requests on. To react to new writes, have an app server or worker publish to a queue.`; }
/* the routing rules, with the reason a learner sees when a wire is refused */
export function bdCanLink(a, b, edges){
  const B = bd.B, E = edges || B.edges, na = B.nodes.find(x=> x.id===a), nb = B.nodes.find(x=> x.id===b);
  if(!na || !nb) return {ok:false, why:'That part is no longer in the design.'};
  if(a===b) return {ok:false, why:'A part cannot send requests to itself.'};
  if(nb.kind==='client') return {ok:false, why:'Requests start at the users; nothing sends requests to them.'};
  if(!bdSends(na)) return {ok:false, why:bdSendsWhy(na)};
  if(nb.kind==='monitor'){ /* any part can report telemetry */ }
  else if((na.kind==='sql' || na.kind==='nosql') && nb.kind!=='cdc') return {ok:false, why:`A database answers queries; it does not send requests on. To publish its changes, connect it to a Change data capture part.`};
  else if(nb.kind==='cdc' && !['sql', 'nosql'].includes(na.kind)) return {ok:false, why:`${bdName(nb)} reads a database's commit log. Connect it from a SQL or NoSQL database.`};
  else if(na.kind==='cdc' && !['kafka', 'queue'].includes(nb.kind)) return {ok:false, why:`${bdName(na)} publishes change events to a log or queue. Connect it to Kafka or a queue.`};
  else if(nb.kind==='cron') return {ok:false, why:`${bdName(nb)} starts work on its own timetable; nothing sends requests to it.`};
  else if(na.kind==='cron' && !['queue', 'kafka', 'web', 'app', 'worker'].includes(nb.kind)) return {ok:false, why:`${bdName(na)} hands its jobs to a queue or to the servers that run them.`};
  else if(nb.kind==='registry' && !BD_COMPUTE.includes(na.kind)) return {ok:false, why:`Services use ${bdName(nb)}: connect it from the app servers, web servers or workers that call other services.`};
  else if(nb.kind==='breaker' && !BD_COMPUTE.includes(na.kind)) return {ok:false, why:`A circuit breaker lives in the caller: connect it from the app server, web server or worker that makes the calls.`};
  else if(na.kind==='breaker' && !['ext', ...BD_COMPUTE].includes(nb.kind)) return {ok:false, why:`${bdName(na)} guards calls to another service or an outside API. Connect it to that.`};
  else if(na.kind==='breaker' && E.some(([x, y])=> x===a && y!==b)) return {ok:false, why:`${bdName(na)} already guards one dependency. Use one breaker per dependency.`};
  else if(nb.kind==='dwh' && ![...BD_COMPUTE, 'stream'].includes(na.kind)) return {ok:false, why:`Reports reach ${bdName(nb)} from a reports server, and loads from a worker or stream processor.`};
  else if((na.kind==='queue' || na.kind==='kafka') && !['worker', 'app', 'web', 'stream'].includes(nb.kind)) return {ok:false, why:`${bdName(na)} is read by consumers. Connect it to a worker, an app server or a stream processor, which then writes where it needs to.`};
  else if(na.kind==='cache' && !BD_DATA.includes(nb.kind)) return {ok:false, why:`${bdName(na)} passes its misses to the place the data really lives: a database, a search index or object storage.`};
  else if(na.kind==='stream' && !BD_STREAM_TO.includes(nb.kind)) return {ok:false, why:`${bdName(na)} writes its results to a store, a cache, a search index or another log. It does not call services.`};
  else if(nb.kind==='stream' && !['queue', 'kafka'].includes(na.kind)) return {ok:false, why:`${bdName(nb)} reads events from a log or queue. Send them to Kafka or a queue first, and connect that to it.`};
  else if(nb.kind==='gpu' && ![...BD_COMPUTE, 'semcache'].includes(na.kind)) return {ok:false, why:`${bdName(nb)} is called by your app servers or workers (or answers a semantic cache's misses). Connect it from one of those.`};
  else if(BD_AI_CALLED.includes(nb.kind) && nb.kind!=='gpu' && !BD_COMPUTE.includes(na.kind)) return {ok:false, why:`${bdName(nb)} is called by the app server or worker handling the request. Connect it from one of those.`};
  else if(na.kind==='semcache' && nb.kind!=='gpu') return {ok:false, why:`${bdName(na)} passes the questions it has no answer for to the model. Connect it to a GPU model server.`};
  else if(nb.kind==='ext' && !['web', 'app', 'worker', 'breaker'].includes(na.kind)) return {ok:false, why:`Only your servers and workers call ${bdName(nb)}: connect it from an app server, a web server or a worker.`};
  if(E.some(([x, y])=> x===a && y===b)) return {ok:false, why:'Those two are already connected.'};
  if(E.some(([x, y])=> x===b && y===a)) return {ok:false, why:`${bdName(nb)} already sends requests to ${bdName(na)}. Reverse that wire instead if the direction is wrong.`};
  const seen = new Set(), st = [b];
  while(st.length){ const x = st.pop(); if(x===a) return {ok:false, why:'That would send requests round in a circle.'}; if(seen.has(x)) continue; seen.add(x); E.forEach(([p, q])=>{ if(p===x) st.push(q); }); }
  return {ok:true};
}

/* ---------- undo and redo ---------- */
export function bdSnap(){ return JSON.stringify({nodes:bd.B.nodes.map(bdClean), edges:bd.B.edges}); }
export function bdCommit(){ bd.undo.push(bdSnap()); if(bd.undo.length > BD_HISTORY) bd.undo.shift(); bd.redo = []; bdHistUI(); }
export function bdRestore(json){
  const S = JSON.parse(json), B = bd.B;
  B.nodes = S.nodes; B.edges = S.edges;
  if(bd.sel && !B.nodes.some(n=> n.id===bd.sel)) bd.sel = null;
  if(bd.esel && !B.edges.some(e=> e.join('>')===bd.esel)) bd.esel = null;
  bdSave(); bdRedraw(); bdSide(); bdTick(); bdHistUI();
}
export function bdUndo(){ if(!bd.undo.length) return false; bd.redo.push(bdSnap()); bdRestore(bd.undo.pop()); bdAnnounce('Undone'); return true; }
export function bdRedo(){ if(!bd.redo.length) return false; bd.undo.push(bdSnap()); bdRestore(bd.redo.pop()); bdAnnounce('Redone'); return true; }
export function bdHistUI(){ const u = $('#bd-undo'), r = $('#bd-redo'); if(u) u.disabled = !bd.undo.length; if(r) r.disabled = !bd.redo.length; }
export function bdAnnounce(t){ const el = $('#bd-live'); if(el){ el.textContent = ''; setTimeout(()=> el.textContent = t, 30); } }

/* ---------- wire and part actions ---------- */
export function bdUnlink(key){ const [a, b] = key.split('>'), B = bd.B; if(!B.edges.some(e=> e[0]===a && e[1]===b)) return false; bdCommit(); B.edges = B.edges.filter(e=> !(e[0]===a && e[1]===b)); if(bd.esel===key) bd.esel = null; bdSave(); bdRedraw(); bdSide(); bdTick(); bdAnnounce(`Disconnected ${bdName(a)} from ${bdName(b)}`); return true; }
export function bdReverse(key){
  const [a, b] = key.split('>'), B = bd.B, rest = B.edges.filter(e=> !(e[0]===a && e[1]===b));
  const v = bdCanLink(b, a, rest); if(!v.ok){ toast(v.why); return false; }
  bdCommit(); B.edges = rest.concat([[b, a]]); bd.esel = b + '>' + a; bdSave(); bdRedraw(); bdSide(); bdTick(); return true;
}
/* move one end of a wire: keep the other end, check the new wire as if the old one were gone */
export function bdRewire(key, from, to){
  const [a, b] = key.split('>'), B = bd.B, rest = B.edges.filter(e=> !(e[0]===a && e[1]===b));
  if(from===a && to===b) return true;
  const v = bdCanLink(from, to, rest); if(!v.ok){ toast(v.why); return false; }
  bdCommit(); B.edges = rest.concat([[from, to]]); bd.esel = from + '>' + to; bd.sel = null; bdSave(); bdRedraw(); bdSide(); bdTick(); return true;
}
export function bdDuplicate(id){
  const B = bd.B, n = B.nodes.find(x=> x.id===id); if(!n || n.kind==='client') return null;
  bdCommit();
  const c = bdClean(n); c.id = bdNewId(n.kind); delete c.label;
  Object.assign(c, bdRoom(n.x + 36, n.y + 100));
  B.nodes.push(c); bd.sel = c.id; bd.esel = null; bdSave(); bdRedraw(); bdSide(); bdTick();
  bdAnnounce(`Added a copy of ${bdName(n)}`); return c.id;
}

/* ---------- the editor layer: handles, hit areas for wires, arrowheads ---------- */
export function bdDecorate(){
  const R = bd.R; if(!R) return;
  const defs = R.svg.querySelector('defs');
  if(!defs.querySelector('#bd-arrow')) defs.insertAdjacentHTML('beforeend', `<marker id="bd-arrow" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="9" markerHeight="9" markerUnits="userSpaceOnUse" orient="auto"><path class="bd-arrow" d="M0 1.2L9 5 0 8.8z"/></marker><marker id="bd-arrow-on" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="11" markerHeight="11" markerUnits="userSpaceOnUse" orient="auto"><path class="bd-arrow on" d="M0 1.2L9 5 0 8.8z"/></marker>`);
  if(!R.svg.querySelector('.bd-ov')) R.svg.insertAdjacentHTML('beforeend', '<g class="bd-ov"><path class="bd-prev" d="" hidden/><g class="bd-ends"></g></g>');
  R.gW.querySelectorAll('.rig-w').forEach(g=>{
    const base = g.querySelector('.rig-w-base'), [a, b] = g.dataset.e.split('>');
    base.setAttribute('marker-end', 'url(#bd-arrow)');
    const hit = document.createElementNS(RIG_SVG, 'path'); hit.setAttribute('class', 'bd-hit'); hit.setAttribute('d', base.getAttribute('d'));
    g.appendChild(hit);
    g.setAttribute('tabindex', '0'); g.setAttribute('role', 'button');
    g.setAttribute('aria-label', `Wire from ${bdName(a)} to ${bdName(b)}`);
    g.addEventListener('click', e=>{ if(bd.link || R.moved) return; e.stopPropagation(); bdEdgePick(g.dataset.e); });
    g.addEventListener('keydown', e=>{ if(e.key==='Enter' || e.key===' '){ e.preventDefault(); bdEdgePick(g.dataset.e); } });
    g.addEventListener('pointerenter', ()=> g.classList.add('bd-hov')); g.addEventListener('pointerleave', ()=> g.classList.remove('bd-hov'));
  });
  R.gN.querySelectorAll('.rig-n').forEach(g=>{
    const n = bd.B.nodes.find(x=> x.id===g.dataset.id); if(!n || !bdSends(n)) return;
    g.insertAdjacentHTML('beforeend', `<g class="bd-ports">${bdPorts().map(([s, x, y])=> `<g class="rig-port" data-side="${s}" transform="translate(${x},${y})"><circle class="bd-port-hit" r="13"/><circle class="bd-port" r="5"/></g>`).join('')}</g>`);
    g.querySelectorAll('.rig-port').forEach(p=> p.addEventListener('pointerdown', e=>{
      if(e.button!==0) return; e.stopPropagation(); e.preventDefault(); Rig.tipHide(R); bdMenuClose();
      bdLinkStart({fixed:n.id, src:true, x0:e.clientX, y0:e.clientY, port:p.dataset.side});
    }));
  });
  bdEdgeMark();
}
export function bdEdgePick(key){ bd.esel = bd.esel===key ? null : key; bd.sel = null; bd.multi = []; bdMarkSel(); bdSide(); }
export function bdEdgeMark(){
  const R = bd.R; if(!R) return;
  R.gW.querySelectorAll('.rig-w').forEach(g=>{ const on = g.dataset.e===bd.esel; g.classList.toggle('bd-esel', on); const b = g.querySelector('.rig-w-base'); if(b) b.setAttribute('marker-end', on ? 'url(#bd-arrow-on)' : 'url(#bd-arrow)'); });
  const ends = R.svg.querySelector('.bd-ends'); if(!ends) return;
  const w = bd.esel && R.wires[bd.esel];
  if(!w || bd.link){ ends.innerHTML = ''; return; }
  const p = w.querySelector('.rig-w-base'), L = p.getTotalLength(), s = p.getPointAtLength(0), t = p.getPointAtLength(L), [a, b] = bd.esel.split('>');
  ends.innerHTML = [['src', s, a], ['dst', t, b]].map(([k, pt, id])=> `<g class="bd-end" data-end="${k}" transform="translate(${pt.x.toFixed(1)},${pt.y.toFixed(1)})" tabindex="-1" aria-label="${k==='src' ? 'Move the start' : 'Move the end'} of this wire"><circle class="bd-port-hit" r="13"/><circle class="bd-port" r="6"/></g>`).join('');
  ends.querySelectorAll('.bd-end').forEach(h=> h.addEventListener('pointerdown', e=>{
    if(e.button!==0) return; e.stopPropagation(); e.preventDefault();
    /* dragging the far end keeps the source; dragging the start keeps the destination */
    bdLinkStart(h.dataset.end==='dst' ? {fixed:a, src:true, rewire:bd.esel, x0:e.clientX, y0:e.clientY} : {fixed:b, src:false, rewire:bd.esel, x0:e.clientX, y0:e.clientY});
  }));
}
export function bdEdgeSide(box){
  const [a, b] = bd.esel.split('>'), M = bd.M, e = (M && M.edge[bd.esel]) || {rate:0, fail:0}, na = bd.B.nodes.find(x=> x.id===a), nb = bd.B.nodes.find(x=> x.id===b);
  box.innerHTML = `<h2>Wire</h2><p class="bd-edge-h"><b>${esc(bdName(na))}</b><svg class="ico" viewBox="0 0 24 24" aria-label="sends requests to"><path d="M5 12h14M13 6l6 6-6 6"/></svg><b>${esc(bdName(nb))}</b></p>
    <dl class="bd-facts bd-facts2"><div><dt>Carrying now</dt><dd>${rigFmt.rps(e.rate)}/s</dd></div><div><dt>Failing at ${esc(bdName(nb))}</dt><dd>${rigFmt.rps(e.fail)}/s</dd></div></dl>
    <p class="bd-help">${esc(bdEdgeRule(na, nb))}</p>
    <div class="bd-act"><button type="button" class="btn sm" id="bd-rev-w">Reverse direction</button><button type="button" class="btn sm bd-del" id="bd-del-w">Delete wire</button></div>
    <p class="bd-muted">Drag either end handle onto another part to move that end.</p>`;
  $('#bd-rev-w').onclick = ()=> bdReverse(bd.esel);
  $('#bd-del-w').onclick = ()=> bdUnlink(bd.esel);
}
/* what RigModel does with this wire, in words (see 17-rig.js solve) */
export function bdEdgeRule(na, nb){
  const k = na.kind, t = nb.kind, sibs = bd.B.edges.filter(e=> e[0]===na.id && bd.B.nodes.find(x=> x.id===e[1]).kind!=='monitor').length;
  if(t==='registry') return `${bdName(na)} sends a heartbeat every second and looks up live instances of the services it calls, so it stops calling dead ones after the registry's health-check interval.`;
  if(k==='cdc') return `Every committed write in the database becomes an event on this wire. Nothing here is on a user's path: if it backs up, data downstream lags.`;
  if(t==='cdc') return `The capture process reads the commit log: each committed write, once. It adds no work to the user's request.`;
  if(k==='cron') return `Jobs leave ${bdName(na)} ${na.spread ? 'spread evenly over each minute' : 'all at the top of each minute, in one burst'}.`;
  if(k==='breaker') return `Calls pass through while ${bdName(nb)} is healthy. When more than half fail, the breaker opens and ${na.fallback ? 'answers with a fallback' : 'fails them at once'}, and nothing travels this wire.`;
  if(t==='dwh') return k==='stream' || k==='worker' ? `Rows are loaded into the warehouse here.` : `The share of reads that are reports goes to the warehouse instead of the production database.`;
  if(t==='geo') return `Reads are nearby searches${bd.B.edges.some(e=> e[0]===na.id && bd.B.nodes.find(x=> x.id===e[1]).kind==='cache') ? ' that the cache misses' : ''}; writes are location updates.`;
  if(t==='monitor') return `A copy of every request ${bdName(na)} serves arrives here as a log line and metrics. It is not on the users' path: if the collector falls behind, telemetry is lost and users are not affected.`;
  if(k==='cache' || k==='cdn') return `${bdName(na)} answers its hit rate of reads itself. Only misses and writes travel this wire${sibs > 1 ? `, split evenly over its ${sibs} wires` : ''}.`;
  if(k==='app' || k==='web' || k==='worker'){
    if(t==='cache') return `Reads go to the cache first. Writes skip it unless there is no database or queue wired up.`;
    if(t==='sql' || t==='nosql') return `Writes land here${bd.B.edges.some(e=> e[0]===na.id && ['queue', 'kafka'].includes(bd.B.nodes.find(x=> x.id===e[1]).kind)) ? ' only if there is no queue; this app has one, so writes go there' : ' unless a queue is wired up'}. Reads come here only when there is no cache.`;
    if(t==='queue' || t==='kafka') return `Every write becomes a job on this queue, so the caller gets an answer as soon as it is queued.`;
    if(t==='blob') return `About 5% of reads fetch a file from object storage.`;
    if(t==='search') return `Reads are queries to the index${bd.B.edges.some(e=> e[0]===na.id && bd.B.nodes.find(x=> x.id===e[1]).kind==='cache') ? ' when the cache misses' : ''}. Writes are indexed here too, unless they go to a queue first.`;
    if(t==='ext') return `Every write ${bdName(na)} does calls this provider once, and waits for its answer. Reads do not call it.`;
    return `Requests are split evenly over this part's other wires.`;
  }
  if(k==='ws') return `Reads are "anything new?" checks, answered over the open connections, so none travel this wire. Only messages (writes) go on.`;
  if(k==='auth') return na.mode==='token' ? `Every request passes on. Callers check the signed tokens themselves; only sign-ins and refreshes are handled by ${bdName(na)}.` : `Every request passes on once ${bdName(na)} has looked up its session.`;
  if(k==='stream') return `One result per key that changed in each ${na.win || 10} s window travels this wire, not one write per event.`;
  if(k==='queue' || k==='kafka') return `Consumers pull jobs at their own pace. When jobs arrive faster than they can take them, the backlog grows.`;
  return sibs > 1 ? `Requests are split evenly over the ${sibs} wires leaving ${bdName(na)}.` : `Everything ${bdName(na)} serves goes down this wire.`;
}

/* ---------- connecting by dragging ---------- */
export function bdAnchor(n, side){ const p = bdPorts().find(x=> x[0]===side), q = Rig.at(bd.R, n); return p ? {x:q.x + p[1], y:q.y + p[2]} : q; }
export function bdLinkStart(L){
  const R = bd.R; L.moved = false; L.target = null; bd.link = L;
  if(L.rewire){ R.wires[L.rewire] && R.wires[L.rewire].classList.add('bd-ghost'); R.svg.querySelector('.bd-ends').innerHTML = ''; }
  const rest = L.rewire ? bd.B.edges.filter(e=> e.join('>')!==L.rewire) : null;
  L.ok = {}; L.why = {};
  bd.B.nodes.forEach(n=>{ if(n.id===L.fixed) return; const v = L.src ? bdCanLink(L.fixed, n.id, rest) : bdCanLink(n.id, L.fixed, rest); L.ok[n.id] = v.ok; if(!v.ok) L.why[n.id] = v.why; });
  R.gN.querySelectorAll('.rig-n').forEach(g=>{ const id = g.dataset.id; g.classList.toggle('bd-from', id===L.fixed); if(id!==L.fixed){ g.classList.toggle('bd-ok', !!L.ok[id]); g.classList.toggle('bd-no', !L.ok[id]); } });
  $('#bd-rig').classList.add('linking');
  bdHint();
}
export function bdLinkMove(cx, cy){
  const L = bd.link, R = bd.R; if(!L) return;
  if(!L.moved && Math.abs(cx - L.x0) + Math.abs(cy - L.y0) > 6) L.moved = true;
  const p = Rig.toFlat(R, cx, cy), F = bd.B.nodes.find(n=> n.id===L.fixed);
  /* snap: the part under the pointer, else the nearest part within reach */
  let tid = null; const el = document.elementFromPoint(cx, cy), g = el && el.closest && el.closest('#bd-rig .rig-n');
  if(g && g.dataset.id!==L.fixed) tid = g.dataset.id;
  else { let best = 64; bd.B.nodes.forEach(n=>{ if(n.id===L.fixed) return; const d = Math.hypot(n.x - p.x, n.y - p.y); if(d < best){ best = d; tid = n.id; } }); }
  bdLinkTarget(tid);
  const T = tid && bd.B.nodes.find(n=> n.id===tid);
  const pv = R.svg.querySelector('.bd-prev');
  let d;
  if(T && L.ok[tid]) d = L.src ? Rig.path(F, T, R) : Rig.path(T, F, R);
  else { const A = L.port ? bdAnchor(F, L.port) : Rig.at(R, F), q = Rig.toSvg(R, cx, cy); d = L.src ? bdFree(A, q) : bdFree(q, A); }
  pv.setAttribute('d', d); pv.removeAttribute('hidden'); pv.classList.toggle('snap', !!(T && L.ok[tid])); pv.classList.toggle('bad', !!(T && !L.ok[tid]));
  pv.setAttribute('marker-end', 'url(#bd-arrow-on)');
  const why = $('#bd-why'), sb = $('#bd-rig').getBoundingClientRect();
  if(T && !L.ok[tid]){ why.textContent = L.why[tid]; why.hidden = false; why.style.transform = `translate(${Math.round(Math.min(sb.width - 280, Math.max(8, cx - sb.left + 14)))}px,${Math.round(Math.max(8, cy - sb.top + 16))}px)`; }
  else why.hidden = true;
}
export function bdFree(A, B){
  /* a smooth curve between two points that leaves and arrives horizontally, like the finished wires */
  const mx = (A.x + (B.x - A.x)/2).toFixed(1), f = v=> v.toFixed(1);
  return `M${f(A.x)} ${f(A.y)}C${mx} ${f(A.y)} ${mx} ${f(B.y)} ${f(B.x)} ${f(B.y)}`;
}
export function bdLinkTarget(tid){
  const L = bd.link; if(L.target===tid) return; L.target = tid;
  bd.R.gN.querySelectorAll('.rig-n').forEach(g=> g.classList.toggle('bd-snap', g.dataset.id===tid && !!L.ok[tid]));
}
/* finish: on a valid part make the wire; on an invalid one say why; on empty canvas offer to add a part there */
export function bdLinkEnd(cx, cy){
  const L = bd.link; if(!L) return;
  const tid = L.target, p = cx==null ? null : Rig.toFlat(bd.R, cx, cy);
  bdLinkClear();
  if(tid && L.ok[tid]){
    if(L.rewire){ const [a, b] = L.rewire.split('>'); L.src ? bdRewire(L.rewire, a, tid) : bdRewire(L.rewire, tid, b); }
    else { L.src ? bdLink(L.fixed, tid) : bdLink(tid, L.fixed); bdAnnounce(`Connected ${bdName(L.src ? L.fixed : tid)} to ${bdName(L.src ? tid : L.fixed)}`); }
    return;
  }
  if(tid){ toast(L.why[tid]); bdEdgeMark(); return; }
  if(p && !L.rewire && L.src){ bdPartMenu(cx, cy, {x:p.x, y:p.y, from:L.fixed}); return; }
  bdEdgeMark();
}
export function bdLinkClear(){
  const R = bd.R; bd.link = null; if(!R) return;
  const pv = R.svg.querySelector('.bd-prev'); if(pv){ pv.setAttribute('hidden', ''); pv.setAttribute('d', ''); }
  R.gN.querySelectorAll('.rig-n').forEach(g=> g.classList.remove('bd-ok', 'bd-no', 'bd-snap', 'bd-from'));
  R.gW.querySelectorAll('.bd-ghost').forEach(g=> g.classList.remove('bd-ghost'));
  const why = $('#bd-why'); if(why) why.hidden = true;
  const rig = $('#bd-rig'); if(rig) rig.classList.remove('linking');
  bdHint();
}
export function bdLinkCancel(){ if(!bd.link) return; bdLinkClear(); bdEdgeMark(); bdAnnounce('Connection cancelled'); }
export function bdHint(){
  const h = $('#bd-hint'); if(!h) return;
  const L = bd.link;
  h.textContent = L ? (L.rewire ? 'Drop the end on the part it should connect to. Esc cancels.' : L.kbd ? `Connecting from ${bdName(L.fixed)}: arrow keys choose a part, Enter connects, Esc cancels.` : L.src ? `Drop on a highlighted part to send ${bdName(L.fixed)}'s requests there, or on empty canvas to add a new part. Esc cancels.` : 'Drop on the part that should send requests here.')
    : 'Click a part to change it. Drag from one of its dots to connect it. Right-click for more.';
}
/* keyboard connecting: C on a selected part, arrows choose among the parts that can take the wire */
export function bdLinkKeys(){
  const id = bd.sel; if(!id) return;
  const n = bd.B.nodes.find(x=> x.id===id); if(!n || !bdSends(n)){ toast(n ? bdSendsWhy(n) : 'Select a part first.'); return; }
  bdLinkStart({fixed:id, src:true, kbd:true, x0:0, y0:0, moved:true});
  const L = bd.link; L.list = bd.B.nodes.filter(x=> L.ok[x.id]).sort((p, q)=> p.x - q.x || p.y - q.y).map(x=> x.id);
  if(!L.list.length){ bdLinkClear(); toast(`Nothing in the design can take requests from ${bdName(n)} yet. Add a part first.`); return; }
  L.i = 0; bdLinkKbdShow();
}
export function bdLinkKbdShow(){
  const L = bd.link, id = L.list[L.i], F = bd.B.nodes.find(n=> n.id===L.fixed), T = bd.B.nodes.find(n=> n.id===id);
  bdLinkTarget(id);
  const pv = bd.R.svg.querySelector('.bd-prev'); pv.setAttribute('d', Rig.path(F, T, bd.R)); pv.removeAttribute('hidden'); pv.classList.add('snap'); pv.setAttribute('marker-end', 'url(#bd-arrow-on)');
  bdAnnounce(`${bdName(T)}. Enter to connect.`);
}

/* ---------- menus: right-click actions and the part picker ---------- */
export function bdMenuClose(){ const m = $('#bd-menu'); if(m){ m.remove(); if(bd.menuFrom && document.contains(bd.menuFrom)) bd.menuFrom.focus({preventScroll:true}); bd.menuFrom = null; } }
export function bdMenu(cx, cy, items, head){
  bdMenuClose(); bd.menuFrom = document.activeElement;
  const m = document.createElement('div'); m.id = 'bd-menu'; m.className = 'bd-menu'; m.setAttribute('role', 'menu');
  m.innerHTML = (head ? `<p class="bd-menu-h">${esc(head)}</p>` : '') + items.map((it, i)=> it==='-' ? '<hr>' : `<button type="button" role="menuitem" data-i="${i}" ${it.off ? 'disabled' : ''}><span>${esc(it.label)}</span>${it.key ? `<kbd>${esc(it.key)}</kbd>` : ''}</button>`).join('');
  document.body.append(m);
  bdMenuPlace(m, cx, cy);
  m.querySelectorAll('[data-i]').forEach(b=> b.onclick = ()=>{ const it = items[+b.dataset.i]; bdMenuClose(); it.run(); });
  bdMenuKeys(m);
  const first = m.querySelector('button:not([disabled])'); if(first) first.focus();
}
export function bdMenuPlace(m, cx, cy){ const w = m.offsetWidth, h = m.offsetHeight; m.style.left = Math.max(8, Math.min(innerWidth - w - 8, cx)) + 'px'; m.style.top = Math.max(8, Math.min(innerHeight - h - 8, cy)) + 'px'; }
export function bdMenuKeys(m){
  m.addEventListener('keydown', e=>{
    const bs = [...m.querySelectorAll('button:not([disabled])')], i = bs.indexOf(document.activeElement);
    if(e.key==='ArrowDown'){ e.preventDefault(); (bs[(i + 1) % bs.length] || bs[0]).focus(); }
    else if(e.key==='ArrowUp'){ e.preventDefault(); (bs[(i - 1 + bs.length) % bs.length] || bs[0]).focus(); }
    else if(e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); bdMenuClose(); }
    else if(e.key==='Tab'){ e.preventDefault(); }
  });
}
/* the part picker: search the parts and add one at a point, connected to the part the drag started from */
export function bdPartMenu(cx, cy, at){
  bdMenuClose(); bd.menuFrom = document.activeElement;
  const from = at.from && bd.B.nodes.find(n=> n.id===at.from);
  const m = document.createElement('div'); m.id = 'bd-menu'; m.className = 'bd-menu bd-pick'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-label', 'Add a part');
  m.innerHTML = `<p class="bd-menu-h">${from ? `Add a part that ${esc(bdName(from))} sends to` : 'Add a part here'}</p><input type="search" class="bd-menu-q" placeholder="Search parts" aria-label="Search parts"><div class="bd-menu-l" role="listbox" aria-label="Parts"></div>`;
  document.body.append(m);
  const q = m.querySelector('input'), list = m.querySelector('.bd-menu-l');
  const okFor = k=> !from || bdKindOk(from, k);
  const draw = ()=>{
    const t = q.value.trim().toLowerCase();
    /* names first, then categories, then the description */
    const has = (txt)=> (' ' + txt.toLowerCase()).includes(' ' + t);   /* a word that starts with what was typed */
    const score = k=>{ if(!t) return 1; const K = RIG_KINDS[k]; return has(K.name + ' ' + K.short) ? 3 : has(bdCat(k)) ? 2 : has(K.help.replace(/[^a-z ]/gi, ' ')) ? 1 : 0; };
    const ks = BD_PALETTE.filter(k=> okFor(k) && score(k) > 0).sort((a, b)=> score(b) - score(a));
    list.innerHTML = ks.length ? ks.map((k, i)=> `<button type="button" role="option" data-k="${k}" aria-selected="${i===0}"><svg viewBox="-36 -30 72 60" aria-hidden="true" style="--k:${RIG_KINDS[k].tint}" class="bd-glyph rig-n">${RIG_GLYPH[k]}</svg><span>${esc(RIG_KINDS[k].name)}</span></button>`).join('') : `<p class="bd-muted">No part matches “${esc(q.value)}”.</p>`;
    list.querySelectorAll('[data-k]').forEach(b=> b.onclick = ()=> pick(b.dataset.k));
  };
  const pick = k=>{
    bdMenuClose();
    const keep = bd.sel; bd.sel = null;
    bdAdd(k, Math.max(40, Math.min(BD_W - 40, at.x)), Math.max(40, Math.min(BD_H - 70, at.y)), false);
    const id = bd.sel;
    if(from){ const v = bdCanLink(from.id, id); if(v.ok){ bd.B.edges.push([from.id, id]); bdSave(); bdRedraw(); bdSide(); bdTick(); bdAnnounce(`Added ${RIG_KINDS[k].name}, connected from ${bdName(from)}`); } }
    else if(!id) bd.sel = keep;
  };
  q.oninput = draw; draw(); bdMenuPlace(m, cx, cy);
  m.addEventListener('keydown', e=>{
    const bs = [...list.querySelectorAll('[data-k]')], i = bs.findIndex(b=> b.getAttribute('aria-selected')==='true');
    const sel = j=>{ bs.forEach((b, x)=> b.setAttribute('aria-selected', String(x===j))); if(bs[j]) bs[j].scrollIntoView({block:'nearest'}); };
    if(e.key==='ArrowDown'){ e.preventDefault(); sel(Math.min(bs.length - 1, i + 1)); }
    else if(e.key==='ArrowUp'){ e.preventDefault(); sel(Math.max(0, i - 1)); }
    else if(e.key==='Enter'){ e.preventDefault(); if(bs[i]) pick(bs[i].dataset.k); }
    else if(e.key==='Escape'){ e.preventDefault(); e.stopPropagation(); bdMenuClose(); }
  });
  q.focus();
}
/* is a part of this kind a valid destination for `from`? (same rules as bdCanLink, before the part exists) */
export function bdKindOk(from, k){ if(k==='client' || k==='cron' || !bdSends(from)) return false; if(k==='monitor') return true; if(from.kind==='semcache') return k==='gpu'; if(k==='gpu') return [...BD_COMPUTE, 'semcache'].includes(from.kind); if(BD_AI_CALLED.includes(k)) return BD_COMPUTE.includes(from.kind); if(from.kind==='sql' || from.kind==='nosql') return k==='cdc'; if(k==='cdc') return false; if(from.kind==='cdc') return ['kafka', 'queue'].includes(k); if(from.kind==='cron') return ['queue', 'kafka', ...BD_COMPUTE].includes(k); if(k==='registry' || k==='breaker') return BD_COMPUTE.includes(from.kind); if(from.kind==='breaker') return ['ext', ...BD_COMPUTE].includes(k); if(k==='dwh') return [...BD_COMPUTE, 'stream'].includes(from.kind); if(from.kind==='queue' || from.kind==='kafka') return ['worker', 'app', 'web', 'stream'].includes(k); if(from.kind==='cache') return BD_DATA.includes(k); if(from.kind==='stream') return BD_STREAM_TO.includes(k); if(k==='stream') return false; if(k==='ext') return ['web', 'app', 'worker', 'breaker'].includes(from.kind); return true; }
export function bdCat(k){ return {dns:'networking', cdn:'networking caching', lb:'networking', gateway:'networking security', firewall:'security', web:'compute', app:'compute', worker:'compute', cache:'caching', sql:'storage database', nosql:'storage database', blob:'storage', queue:'messaging', kafka:'messaging stream', search:'storage search elasticsearch index', ws:'networking realtime websocket push chat', stream:'messaging stream flink aggregate window', auth:'security login session token jwt', ext:'external third party provider payment email push sms', cron:'compute scheduler cron timer jobs', breaker:'reliability circuit breaker fallback resilience', registry:'networking service discovery registry consul', cdc:'messaging change data capture debezium outbox', geo:'storage geo location nearby geohash quadtree', dwh:'storage data warehouse analytics reports olap bigquery'}[k] || ''; }
export function bdNodeMenu(id, cx, cy){
  const n = bd.B.nodes.find(x=> x.id===id); if(!n) return;
  if(!bd.multi.includes(id)) bd.multi = [];
  bd.sel = id; bd.esel = null; bdMarkSel(); bdSide();
  if(bd.multi.length > 1){ bdMenu(cx, cy, [
    {label:`Duplicate ${bd.multi.length} parts`, key:'Ctrl D', run:()=> bdDuplicateMany(bd.multi)},
    {label:'Line up in a row', run:()=> bdAlign('row')}, {label:'Line up in a column', run:()=> bdAlign('col')},
    {label:`Remove ${bd.multi.length} parts`, key:'Del', run:()=> bdRemoveMany(bd.multi)},
  ], `${bd.multi.length} parts selected`); return; }
  const dead = (n.down || 0) >= (n.n || 1), user = n.kind==='client';
  bdMenu(cx, cy, [
    {label:'Connect to…', key:'C', off:!bdSends(n), run:()=> bdLinkKeys()},
    {label:'Add a part after this…', off:!bdSends(n), run:()=> bdPartMenu(cx, cy, {x:Math.min(BD_W - 40, n.x + 170), y:n.y, from:n.id})},
    '-',
    {label:'Duplicate', key:'Ctrl D', off:user, run:()=> bdDuplicate(id)},
    {label:'Select everything connected', run:()=> bdSelectConnected(id)},
    {label:`Add a ${bdOne(n)}`, off:!bdHasServers(n), run:()=> bdGrow(n, 1)},
    {label:n.kind==='ext' ? (dead ? 'Bring it back' : 'Provider outage') : `Kill one ${bdOne(n)}`, off:user || n.kind==='breaker' || (dead && n.kind!=='ext'), run:()=> dead ? bdHeal(n) : bdKill(n)},
    {label:'Bring all back', off:!n.down, run:()=> bdHeal(n)},
    {label:'Remove', key:'Del', off:user, run:()=> bdRemove(id)},
  ], bdName(n));
}
export function bdEdgeMenu(key, cx, cy){
  const [a, b] = key.split('>'); bd.esel = key; bd.sel = null; bdMarkSel(); bdSide();
  bdMenu(cx, cy, [
    {label:'Reverse direction', run:()=> bdReverse(key)},
    {label:'Delete wire', key:'Del', run:()=> bdUnlink(key)},
  ], `${bdName(a)} → ${bdName(b)}`);
}
export function bdCanvasMenu(cx, cy){
  const p = Rig.toFlat(bd.R, cx, cy);
  bdMenu(cx, cy, [
    {label:'Add a part here…', run:()=> bdPartMenu(cx, cy, {x:p.x, y:p.y})},
    {label:'Select all', key:'Ctrl A', run:()=> bdSelectMany(bd.B.nodes.map(n=> n.id))},
    {label:'Tidy the layout', run:()=> bdTidy()},
    '-',
    {label:'Undo', key:'Ctrl Z', off:!bd.undo.length, run:bdUndo},
    {label:'Redo', key:'Ctrl Shift Z', off:!bd.redo.length, run:bdRedo},
    '-',
    {label:'Fit to view', key:'0', run:()=> Rig.setView(bd.R, bd.R.base)},
  ]);
}

/* ---------- wiring it up ---------- */
export function bdEditBind(){
  const R = bd.R, rig = $('#bd-rig');
  $('#bd-undo').onclick = bdUndo; $('#bd-redo').onclick = bdRedo; bdHistUI(); bdHint();
  rig.insertAdjacentHTML('beforeend', '<div class="bd-why" id="bd-why" role="status" hidden></div><p class="sr-only" id="bd-live" aria-live="polite"></p>');
  /* a click while a sticky connection follows the pointer finishes it */
  R.svg.addEventListener('pointerdown', e=>{
    if(bd.link && !bd.link.kbd && (bd.link.sticky)){ e.stopPropagation(); e.preventDefault(); bdLinkMove(e.clientX, e.clientY); bdLinkEnd(e.clientX, e.clientY); }
  }, true);
  R.svg.addEventListener('click', e=>{ if(R.moved || bd.link || bd.marquee) return; if(e.target.classList.contains('rig-bg') && (bd.sel || bd.esel || bd.multi.length)){ bd.sel = null; bd.esel = null; bd.multi = []; bdMarkSel(); bdSide(); } });
  R.svg.addEventListener('contextmenu', e=>{
    if(bd.link){ e.preventDefault(); bdLinkCancel(); return; }
    const g = e.target.closest('.rig-n'), w = e.target.closest('.rig-w');
    e.preventDefault(); Rig.tipHide(R);
    if(g) bdNodeMenu(g.dataset.id, e.clientX, e.clientY); else if(w) bdEdgeMenu(w.dataset.e, e.clientX, e.clientY); else bdCanvasMenu(e.clientX, e.clientY);
  });
}
window.addEventListener('pointermove', e=>{ if(bd.link && !bd.link.kbd) bdLinkMove(e.clientX, e.clientY); });
window.addEventListener('pointerup', e=>{
  const L = bd.link; if(!L || L.kbd || L.sticky) return;
  if(!L.moved && !L.rewire){ L.sticky = true; bdAnnounce('Now click the part to connect to'); return; }   /* a plain click on a dot: follow the pointer until the next click */
  bdLinkEnd(e.clientX, e.clientY);
});
window.addEventListener('pointerdown', e=>{ const m = $('#bd-menu'); if(m && !m.contains(e.target)) bdMenuClose(); }, true);
window.addEventListener('blur', ()=>{ if(bd.link && !bd.link.kbd) bdLinkCancel(); });
window.addEventListener('pointercancel', ()=>{ if(bd.link && !bd.link.kbd && !bd.link.sticky) bdLinkCancel(); });
/* a sticky connection ends when the learner clicks outside the canvas */
window.addEventListener('pointerdown', e=>{ if(bd.link && bd.link.sticky && bd.R && !bd.R.svg.contains(e.target)) bdLinkCancel(); }, true);
document.addEventListener('keydown', e=>{
  if(mode!=='build' || !bd.R) return;
  const typing = e.target.closest && e.target.closest('input, textarea, select, [contenteditable]');
  const mod = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
  if($('#bd-menu') || $('#ws-keysbox')) return;
  if(bd.link && bd.link.kbd){
    const L = bd.link;
    if(e.key==='ArrowRight' || e.key==='ArrowDown'){ e.preventDefault(); L.i = (L.i + 1) % L.list.length; bdLinkKbdShow(); }
    else if(e.key==='ArrowLeft' || e.key==='ArrowUp'){ e.preventDefault(); L.i = (L.i - 1 + L.list.length) % L.list.length; bdLinkKbdShow(); }
    else if(e.key==='Enter' || e.key===' '){ e.preventDefault(); bdLinkEnd(); }
    else if(e.key==='Escape' || e.key==='Tab'){ e.preventDefault(); bdLinkCancel(); }
    return;
  }
  if(e.key==='Escape'){ if(bd.link){ e.preventDefault(); bdLinkCancel(); } else if(bd.sel || bd.esel || bd.multi.length){ bd.sel = null; bd.esel = null; bd.multi = []; bdMarkSel(); bdSide(); } return; }
  if(typing) return;
  if(mod && k==='z' && !e.shiftKey){ e.preventDefault(); bdUndo(); }
  else if(mod && (k==='y' || (k==='z' && e.shiftKey))){ e.preventDefault(); bdRedo(); }
  else if(mod && k==='d'){ if(bd.multi.length > 1){ e.preventDefault(); bdDuplicateMany(bd.multi); } else if(bd.sel){ e.preventDefault(); bdDuplicate(bd.sel); } }
  else if(mod && k==='a'){ e.preventDefault(); bdSelectMany(bd.B.nodes.map(n=> n.id)); }
  else if(!mod && !e.altKey && (e.key==='Delete' || e.key==='Backspace')){
    if(bd.multi.length > 1){ e.preventDefault(); bdRemoveMany(bd.multi); }
    else if(bd.esel){ e.preventDefault(); bdUnlink(bd.esel); }
    else if(bd.sel){ e.preventDefault(); bdRemove(bd.sel); }
  }
  else if(!mod && !e.altKey && k==='c' && bd.sel){ e.preventDefault(); bdLinkKeys(); }
  else if((e.key==='ContextMenu' || (e.shiftKey && e.key==='F10'))){
    const g = e.target.closest && e.target.closest('#bd-rig .rig-n, #bd-rig .rig-w'); if(!g) return;
    e.preventDefault(); const b = g.getBoundingClientRect();
    g.classList.contains('rig-n') ? bdNodeMenu(g.dataset.id, b.right, b.top) : bdEdgeMenu(g.dataset.e, b.left + b.width/2, b.top + b.height/2);
  }
});
