/* 24-build.js: the architecture playground, a sandbox at #/build.
   Add parts from the palette, drag them around, connect them, size them, then send traffic through and watch
   throughput, errors, p50/p95/p99, utilisation, cache hits, database connections, queue depth and cost.
   Scenarios replay a story over time (a flash sale from 1k to 50k requests a second, a cold cache, a dead
   database primary, a lost zone), and a review lists what would break and why.
   The numbers come from RigModel (17-rig.js): stated teaching assumptions, not benchmarks. The page says so. */
import { $, esc, store } from './00-core.js';
import { PAGES, setMode } from './00d-modes.js';
import { toast } from './00e-ui.js';
import { RIG_DWH_SCAN, RIG_GEO_CELLS, RIG_GLYPH, RIG_KINDS, RIG_SEM_HIT, Rig, RigModel, rigFmt, rigState } from './17-rig.js';
import { s3Floor } from './17b-scene.js';
import { bdCanLink, bdCommit, bdDecorate, bdDuplicate, bdEdgeMark, bdEdgeSide, bdEditBind, bdMenuClose, bdNewId, bdRedo, bdReverse, bdSends, bdSendsWhy, bdUndo, bdUnlink } from './24a-build-edit.js';
import { bdBottleneck, bdMultiSide, bdToggleMulti, bdToolButtons, bdToolsBind } from './24b-build-tools.js';
import { chAiFacts, chDeadEnds, chMarkLost, chSpec } from './24c-challenge-engine.js';
import { chBind, chHead, chPlayStop, chPlayTick, chRenderLib, chRoute, chStale, chTabs, chTabsBind, chTestsPanel } from './24d-challenges.js';
import { chSaveB } from './24e-challenge-modes.js';

export const BD_W = 1000, BD_H = 560;
/* the most instances one part can have: large enough for the hard interview challenges' reference designs */
export const BD_MAX_N = 250;
export const BD_PALETTE = ['dns','cdn','lb','gateway','ws','registry','web','app','worker','cron','cache','sql','nosql','blob','search','geo','dwh','queue','kafka','stream','cdc','firewall','ratelimit','auth','breaker','monitor','ext','gpu','semcache','vector','embed','guard'];
/* the library, grouped the way engineers talk about infrastructure; a part sits in one group */
export const BD_CATS = [['Networking', ['dns','cdn','lb','gateway','ws','registry']], ['Compute', ['web','app','worker','cron']], ['Caching', ['cache']], ['Storage', ['sql','nosql','blob','search','geo','dwh']], ['Messaging', ['queue','kafka','stream','cdc']], ['Security', ['firewall','ratelimit','auth']], ['Reliability', ['breaker']], ['Observability', ['monitor']], ['Outside services', ['ext']], ['AI', ['gpu','semcache','vector','embed','guard']]];
/* the choices an AI part offers (src/js/70-aisd-*.js work out what each one means) */
export const BD_AI = {model:[['1b', '1B'], ['8b', '8B'], ['70b', '70B']], gpu:[['l4', 'L4'], ['h100', 'H100']], tp:[[1, '1'], [2, '2'], [4, '4'], [8, '8']], bits:[[16, '16-bit'], [8, '8-bit'], [4, '4-bit']],
  prompt:[[300, '300'], [1000, '1,000'], [4000, '4,000'], [16000, '16,000']], output:[[50, '50'], [250, '250'], [1000, '1,000']],
  vectors:[[1e6, '1M'], [1e7, '10M'], [1e8, '100M'], [1e9, '1B']], dims:[[384, '384'], [768, '768'], [1024, '1,024']], vbits:[[32, '32-bit'], [8, '8-bit']],
  enc:[['small', 'Small'], ['base', 'Base'], ['large', 'Large']], tokens:[[100, '100'], [500, '500'], [2000, '2,000']]};
export const BD_AI_DEF = {model:'8b', gpu:'h100', tp:1, bits:16, prompt:1000, output:250, vectors:1e6, dims:768, vbits:32, enc:'base', tokens:500};
/* scheduler: jobs a minute; warehouse: share of reads that are reports */
export const BD_JOBS = [600, 6000, 60000, 600000, 6000000];
export const BD_OLAP = [0, .0001, .001, .01];
export const BD_DENS = [10, 100, 1000, 10000];
/* stream processor: the distinct-keys slider steps */
export const BD_KEYS = [100, 300, 1000, 3000, 10000, 30000, 100000, 300000, 1000000];
export const BD_PRESETS = {
  starter:{name:'Three tiers', note:'Users, a load balancer, app servers and one database.', nodes:[
    {id:'users', kind:'client', x:80, y:280, label:'Users'}, {id:'lb', kind:'lb', x:270, y:280}, {id:'app', kind:'app', x:470, y:280, n:3}, {id:'db', kind:'sql', x:700, y:280}],
    edges:[['users','lb'],['lb','app'],['app','db']], rps:2000},
  cached:{name:'Read-heavy with a cache', note:'A CDN for static files, Redis in front of Postgres, two read replicas.', nodes:[
    {id:'users', kind:'client', x:70, y:280, label:'Users'}, {id:'cdn', kind:'cdn', x:220, y:280, hit:.6}, {id:'lb', kind:'lb', x:370, y:280}, {id:'app', kind:'app', x:540, y:280, n:6},
    {id:'cache', kind:'cache', x:720, y:160, hit:.9}, {id:'db', kind:'sql', x:870, y:330, replicas:2}],
    edges:[['users','cdn'],['cdn','lb'],['lb','app'],['app','cache'],['cache','db']], rps:8000},
  async:{name:'Async jobs', note:'Writes become jobs on a queue; workers drain it at their own pace.', nodes:[
    {id:'users', kind:'client', x:70, y:280, label:'Users'}, {id:'gw', kind:'gateway', x:230, y:280}, {id:'app', kind:'app', x:400, y:280, n:4}, {id:'q', kind:'queue', x:590, y:170},
    {id:'wk', kind:'worker', x:770, y:170, n:4}, {id:'db', kind:'sql', x:770, y:390}],
    edges:[['users','gw'],['gw','app'],['app','q'],['q','wk'],['wk','db'],['app','db']], rps:3000, reads:.5},
  blank:{name:'Empty', note:'Just the users. Add parts from the left.', nodes:[{id:'users', kind:'client', x:90, y:280, label:'Users'}], edges:[], rps:1000},
};
export const BD_SCENARIOS = {
  flash:{name:'Flash sale', line:'Traffic climbs from 1k to 50k requests a second over 40 seconds, holds for 20, then falls back.', secs:70,
    at(t, B){ B.rps = t < 5 ? 1000 : t < 45 ? 1000 * Math.pow(50, (t - 5)/40) : t < 65 ? 50000 : 50000 - (t - 65)/5*49000; }},
  cold:{name:'Cold cache', line:'Every cache restarts empty. The hit rate climbs back as hot keys are stored again.', secs:40,
    at(t, B){ B.nodes.forEach(n=>{ if(n.kind==='cache' || n.kind==='cdn'){ n._hit = n._hit==null ? (n.hit==null ? (n.kind==='cdn' ? .8 : .9) : n.hit) : n._hit; n.hit = n._hit * (1 - Math.exp(-t/8)); } }); },
    end(B){ B.nodes.forEach(n=>{ if(n._hit!=null){ n.hit = n._hit; delete n._hit; } }); }},
  dbdown:{name:'Database primary fails', line:'The primary dies at 5 s. With a replica, it is promoted after 15 s; without one, it stays down until 35 s.', secs:45,
    at(t, B){ const db = B.nodes.find(n=> n.kind==='sql'); if(!db) return; if(db._r0==null) db._r0 = db.replicas || 0; const back = db._r0 ? 20 : 35;   /* remember the replicas at the start: promotion uses one up */ db.down = t >= 5 && t < back ? (db.n || 1) : 0; if(t >= back && db.replicas && !db._promoted){ db._promoted = 1; db.replicas -= 1; } },
    end(B){ B.nodes.forEach(n=>{ if(n.kind==='sql'){ n.down = 0; if(n._promoted){ n.replicas = (n.replicas || 0) + 1; delete n._promoted; } delete n._r0; } }); }},
  zone:{name:'Lose a zone', line:'At 5 s, a third of every server group goes down for 25 seconds. Parts with a single instance are lost entirely if they were in that zone.', secs:40,
    at(t, B){ B.nodes.forEach(n=>{ if(n.kind==='client' || n.kind==='ext') return; const k = n.n || 1; n.down = t >= 5 && t < 30 ? (k >= 3 ? Math.floor(k/3) : (B.nodes.indexOf(n) % 3===0 ? k : 0)) : 0; }); },
    end(B){ B.nodes.forEach(n=> n.down = 0); }},
};
export const bd = { clock:0, R:null, sel:null, esel:null, multi:[], link:null, undo:[], redo:[], B:null, M:null, timer:0, t:0, scen:null, hist:[], drag:null, speed:1 };
export function bdLoad(){ try{ const s = JSON.parse(store.get('lr.build') || 'null'); if(s && s.nodes && s.nodes.some(n=> n.kind==='client') && s.nodes.every(n=> n && /^[A-Za-z0-9_-]{1,40}$/.test(n.id))) return s; }catch(e){} return null; }
export function bdPreset(k){ const P = BD_PRESETS[k]; return {nodes:P.nodes.map(n=> Object.assign({}, n)), edges:P.edges.map(e=> [...e]), rps:P.rps, reads:P.reads==null ? .9 : P.reads, preset:k}; }
export function bdClean(n){ const c = Object.assign({}, n); delete c.depth; delete c.down; delete c._hit; delete c._promoted; delete c._r0; delete c.backlog; delete c._downAt; delete c.downFor; return c; }
export function bdSave(){ const B = bd.B; if(bd.ch){ chSaveB(B); return; } store.set('lr.build', JSON.stringify({nodes:B.nodes.map(bdClean), edges:B.edges, rps:B.rpsBase || B.rps, reads:B.reads})); }
export function bdStop(){ clearInterval(bd.timer); bd.timer = 0; bd.chPlay = null; if(bd.R) Rig.stop(bd.R); bd.R = null; if(bd.chR){ Rig.stop(bd.chR); bd.chR = null; } }

/* ---------- the model, over time ---------- */
export function bdSolve(){
  const B = bd.B;
  B.nodes.forEach(n=>{ if(n.kind==='queue' || n.kind==='kafka') n.backlog = n.depth || 0; });   /* consumers also drain what is already waiting */
  /* requests that stop at a part which only passes them on get no answer (24c-challenge-engine.js) */
  /* on a challenge's canvas the live picture uses that challenge's traffic shape too */
  /* a running clock: schedulers fire on it, and a registry notices dead instances some seconds after they die */
  B.nodes.forEach(n=>{ if((n.down || 0) > 0){ if(n._downAt==null) n._downAt = bd.clock; n.downFor = bd.clock - n._downAt; } else { delete n._downAt; n.downFor = 0; } });
  B.t = bd.clock;
  const M = chDeadEnds(B, RigModel.solve(bd.ch ? chSpec(B, bd.ch.traffic) : {nodes:B.nodes, edges:B.edges, rps:B.rps, reads:B.reads, t:bd.clock}));
  /* queues: what arrives faster than the consumers can take piles up; the depth is kept between ticks */
  B.nodes.filter(n=> n.kind==='queue' || n.kind==='kafka').forEach(q=>{
    const inflow = M.node[q.id].offered, cons = B.edges.filter(e=> e[0]===q.id).map(e=> B.nodes.find(n=> n.id===e[1])).filter(Boolean);
    const cap = cons.reduce((s, c)=> s + (c.cap || RIG_KINDS[c.kind].cap) * Math.max(0, (c.n || 1) - (c.down || 0)), 0);
    q.depth = Math.max(0, (q.depth || 0) + (inflow - cap) * .25);
    M.node[q.id].depth = q.depth; M.node[q.id].drain = cap;
  });
  /* database connections by Little's law: queries in flight = arrival rate × time inside; each instance has a pool of 100 */
  B.nodes.filter(n=> n.kind==='sql' || n.kind==='nosql').forEach(d=>{ const r = M.node[d.id]; r.conns = (r.offered - r.failed) * (r.wait || 0)/1000; r.pool = 100 * Math.max(1, (d.n || 1)) * (1 + (d.replicas || 0)) * (d.shards || 1); });
  bd.M = M; return M;
}
export function bdTick(){
  if(bd.chPlay){ chPlayTick(); return; }
  const B = bd.B; bd.clock += .25 * bd.speed;
  if(bd.scen){ const S = BD_SCENARIOS[bd.scen]; bd.t += .25 * bd.speed; S.at(bd.t, B); if(bd.t >= S.secs){ if(S.end) S.end(B); B.rps = B.rpsBase; bd.scen = null; bdControls(); toast(`${S.name} finished. The review below covers what happened.`); } }
  const M = bdSolve();
  bd.hist.push({t:bd.t, rps:B.rps, err:M.errPct, p95:M.p95}); if(bd.hist.length > 400) bd.hist.shift();
  if(bd.R){ Rig.paint(bd.R, M); chMarkLost(bd.R, M); }
  bdNums(M); bdChart(); bdNodeBars(M); bdBottleneck(M); if(bd.ch) chStale();
  if(bd.scen) bdScenBar();
}

/* ---------- the page ---------- */
export function renderBuild(){
  const box = $('#build'); if(!box) return;
  bdStop();
  if(bd.view==='lib'){ chRenderLib(box); return; }
  if(!bd.B){ bd.B = bdLoad() || bdPreset('starter'); if(bd.B.reads==null) bd.B.reads = .9; }
  bd.B.rpsBase = bd.B.rpsBase || bd.B.rps;
  box.innerHTML = `<div class="bd-in${bd.ch ? ' ch-on' : ''}">${bd.ch ? chHead() : `${chTabs('free')}<header class="bd-head"><div><p class="al-eye">System design</p><h1>Architecture playground</h1>
      <p class="bd-lede">Build a system, then send it traffic. Drag from the dots on a part to another part to route its requests there. Click a part to size it, then run a scenario to see what breaks.</p></div>
      <div class="bd-presets"><label for="bd-preset">Start from</label><select id="bd-preset">${Object.entries(BD_PRESETS).map(([k, P])=> `<option value="${k}">${esc(P.name)}</option>`).join('')}</select><button type="button" class="btn sm" id="bd-load">Load</button></div></header>`}
    <div class="bd-grid">
      <aside class="bd-pal" aria-label="Parts"><h2>Add a part</h2><input type="search" id="bd-pal-q" class="bd-pal-q" placeholder="Search parts" aria-label="Search parts" autocomplete="off"><div class="bd-pal-in" id="bd-pal-in">${BD_CATS.map(([c, ks])=> `<div class="bd-pal-g" data-cat="${esc(c)}"><h3>${esc(c)}</h3>${ks.map(k=> `<button type="button" class="bd-part" data-add="${k}" draggable="true" title="${esc(RIG_KINDS[k].help)}"><svg viewBox="-36 -30 72 60" aria-hidden="true" style="--k:${RIG_KINDS[k].tint}" class="bd-glyph rig-n">${RIG_GLYPH[k]}</svg><span>${esc(RIG_KINDS[k].name)}</span></button>`).join('')}</div>`).join('')}<p class="bd-muted" id="bd-pal-none" hidden></p></div></aside>
      <section class="bd-stage" aria-label="Your design">
        <div class="bd-tool"><div class="bd-ur" role="group" aria-label="History"><button type="button" class="bd-ib" id="bd-undo" aria-label="Undo" title="Undo (Ctrl Z)" disabled><svg class="ico" viewBox="0 0 24 24"><path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 010 11H11"/></svg></button><button type="button" class="bd-ib" id="bd-redo" aria-label="Redo" title="Redo (Ctrl Shift Z)" disabled><svg class="ico" viewBox="0 0 24 24"><path d="M15 14l5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 000 11H13"/></svg></button></div><span class="bd-hint" id="bd-hint"></span><div class="bd-tr" role="group" aria-label="Design">${bdToolButtons()}</div></div>
        <div class="bd-rig" id="bd-rig"></div>
        <div class="bd-traffic" id="bd-traffic"></div>
      </section>
      <aside class="bd-side" id="bd-side" aria-label="Selected part"></aside>
    </div>
    <section class="bd-out" aria-label="Results">
      <div class="bd-nums" id="bd-nums"></div>
      <div class="bd-two"><div class="bd-panel"><h3>Over time</h3><div id="bd-chart" class="bd-chart"></div></div><div class="bd-panel"><h3>Each part</h3><div id="bd-bars" class="bd-bars"></div></div></div>
      ${bd.ch ? chTestsPanel() : ''}<div class="bd-panel bd-review"${bd.ch ? ' hidden' : ''}><div class="bd-rh"><h3>Review</h3><button type="button" class="btn sm" id="bd-review">Review my design</button></div><div id="bd-rev"><p class="bd-muted">Press Review for a check of single points of failure, overloaded parts, latency, wasted capacity and cost, at the current traffic.</p></div></div>
      <details class="op-model"><summary>How the numbers are worked out</summary><p>Each part has a capacity per instance and a time per request (hover a part to see them). Traffic flows along the wires: caches and CDNs answer their hit rate of reads and pass misses on; app servers send reads to a cache when there is one, writes to a queue when there is one, otherwise to the database. Waiting time at a part grows as 1 ÷ (1 − utilisation); p50, p95 and p99 come from sampling 2,000 requests through those waits, plus 35 ms of internet on the first hop. A request that stops at a part which only passes traffic on (a load balancer or gateway with nothing behind it, say) gets no answer and counts as failed. Queue depth is what arrives minus what the consumers can take, added up over time. Database connections use Little's law: queries in flight = rate × time inside, against a pool of 100 per instance. A search index sends every query to one copy of every shard and waits for the slowest. A WebSocket gateway answers the "anything new?" reads over open connections (users online = read rate × poll interval) and passes only writes on. A stream processor writes one result per key per window. An outside API is called once per write and refuses calls above its quota. An auth service checks every request (session lookup) or only sign-ins (signed tokens, assumed 1 request in 100). A scheduler starts a minute's jobs in its first second unless they are spread over the minute. Each web, app or worker instance holds up to 200 requests in flight (assumed), so calls that hang until the 2 s timeout use them up; a circuit breaker opens when more than half the calls behind it fail and answers at once. A service wired to a registry stops calling a dead instance after its health check; one without keeps sending it its share. Change data capture turns committed writes into events, off the user's path. A geo index reads every cell a search circle touches and checks every point in them. A report scans its data at 4 GB/s per warehouse node, or 0.5 GB/s on one production database instance (assumed). Cost is an assumed monthly list price per instance, for comparing designs, not a quote.</p></details>
    </section></div>`;
  bdMount(); bdControls(); bdSide(); bdTick();
  if(bd.ch) chBind(); else chTabsBind();
  if(!bd.ch) $('#bd-load').onclick = ()=>{ const k = $('#bd-preset').value; bdCommit(); const P = bdPreset(k); bd.B.nodes = P.nodes; bd.B.edges = P.edges; bd.B.rps = P.rps; bd.B.reads = P.reads; bd.B.rpsBase = P.rps; bd.esel = null; bd.sel = null; bd.scen = null; bd.hist = []; bdSave(); renderBuild(); };
  bdEditBind(); bdToolsBind();
  $('#bd-review').onclick = ()=> bdReview();
  box.querySelectorAll('[data-add]').forEach(b=>{
    b.onclick = ()=> bdAdd(b.dataset.add);
    b.ondragstart = e=>{ try{ e.dataTransfer.setData('text/plain', 'add:' + b.dataset.add); }catch(x){} };
  });
  const rig = $('#bd-rig');
  rig.ondragover = e=> e.preventDefault();
  rig.ondrop = e=>{ e.preventDefault(); let d = ''; try{ d = e.dataTransfer.getData('text/plain'); }catch(x){} if(d.startsWith('add:')){ const p = Rig.toFlat(bd.R, e.clientX, e.clientY); bdAdd(d.slice(4), Math.max(40, Math.min(BD_W - 40, p.x)), Math.max(40, Math.min(BD_H - 70, p.y))); } };
  bd.timer = setInterval(bdTick, 250);
}
/* the playground's floor does not move while you build on it: the whole layout (BD_W by BD_H) always fits, centred in a board
   as tall as its place on the page */
export function bdFloor(h){ const F = s3Floor(80, .3, .86, 1.3, 0, 0), a = F.at(40, 40), b = F.at(BD_W - 40, BD_H - 70), l = F.at(40, BD_H - 70), r = F.at(BD_W - 40, 40);
  return s3Floor(80, .3, .86, 1.3, BD_W/2 - (l.x + r.x)/2, h/2 + 14 - (a.y + b.y)/2); }
export function bdMount(){
  const B = bd.B;
  if(bd.R) Rig.stop(bd.R);
  const host = $('#bd-rig'), h = Math.round(Math.max(BD_H, Math.min(900, host.clientWidth ? BD_W*host.clientHeight/host.clientWidth : 0)));
  bd.R = Rig.mount(host, {id:'bd', solid:true, floor:bdFloor(h), w:BD_W, h, label:'Your design', nodes:B.nodes, edges:B.edges, editing:true, fullEl:$('#build .bd-grid'), onNode:(id, e)=> bdPick(id, e)});
  bdDecorate(); bdDragBind(); bdMarkSel();
  if(bd.M) Rig.paint(bd.R, bd.M);
}
/* redraw after the layout changed: the Rig redraws parts and wires, then the editor adds its handles back */
export function bdRedraw(){ const R = bd.R; if(!R) return; if(bd.chPlay) chPlayStop(); R.o.nodes = bd.B.nodes; R.o.edges = bd.B.edges; if(R.hover && !bd.B.nodes.some(n=> n.id===R.hover)) Rig.tipHide(R); Rig.draw(R); bdDecorate(); bdDragBind(); bdMarkSel(); }
export function bdMarkSel(){ if(!bd.R) return; bd.R.gN.querySelectorAll('.rig-n').forEach(g=> g.classList.toggle('bd-sel', g.dataset.id===bd.sel || bd.multi.includes(g.dataset.id))); bdEdgeMark(); }
export function bdDragBind(){
  const R = bd.R;
  R.gN.querySelectorAll('.rig-n').forEach(g=>{
    g.addEventListener('pointerdown', e=>{
      if(e.button!==0) return;
      const n = bd.B.nodes.find(x=> x.id===g.dataset.id), p = Rig.toFlat(R, e.clientX, e.clientY);
      /* dragging a part that is in a multi-selection moves the whole group */
      const grp = bd.multi.length > 1 && bd.multi.includes(n.id) ? bd.B.nodes.filter(x=> bd.multi.includes(x.id)).map(x=> ({n:x, ox:x.x - n.x, oy:x.y - n.y})) : null;
      bd.drag = {n, g, grp, dx:p.x - n.x, dy:p.y - n.y, x0:e.clientX, y0:e.clientY, moved:false};
      g.setPointerCapture && g.setPointerCapture(e.pointerId);
    });
    g.addEventListener('pointermove', e=>{
      const D = bd.drag; if(!D || D.g!==g) return;
      if(!D.moved && Math.abs(e.clientX - D.x0) + Math.abs(e.clientY - D.y0) < 5) return;
      if(!D.moved) bdCommit();
      D.moved = true; Rig.tipHide(R); bdMenuClose();
      const p = Rig.toFlat(R, e.clientX, e.clientY);
      const cl = (v, lo, hi)=> Math.round(Math.max(lo, Math.min(hi, v)));
      const moving = D.grp || [{n:D.n, ox:0, oy:0}];
      /* keep the whole group inside the canvas */
      const minOx = Math.min(...moving.map(m=> m.ox)), maxOx = Math.max(...moving.map(m=> m.ox)), minOy = Math.min(...moving.map(m=> m.oy)), maxOy = Math.max(...moving.map(m=> m.oy));
      const ax = cl(p.x - D.dx, 40 - minOx, BD_W - 40 - maxOx), ay = cl(p.y - D.dy, 40 - minOy, BD_H - 70 - maxOy);
      const ids = new Set();
      moving.forEach(m=>{ m.n.x = ax + m.ox; m.n.y = ay + m.oy; ids.add(m.n.id); const mg = R.gN.querySelector(`.rig-n[data-id="${CSS.escape(m.n.id)}"]`); if(mg){ const q = Rig.at(R, m.n); mg.setAttribute('transform', `translate(${q.x.toFixed(1)},${q.y.toFixed(1)})`); } });
      Object.entries(R.wires).forEach(([k, w])=>{ const [a, b] = k.split('>'); if(ids.has(a) || ids.has(b)){ const d = Rig.path(R.byId[a], R.byId[b], R); w.querySelectorAll('path').forEach(pp=> pp.setAttribute('d', d)); } });
    });
    g.addEventListener('pointerup', ()=>{ const D = bd.drag; bd.drag = null; if(D && D.moved){ R.moved = true; setTimeout(()=> R.moved = false, 0); bdSave(); bdRedraw(); } });
    g.addEventListener('keydown', e=>{
      const n = bd.B.nodes.find(x=> x.id===g.dataset.id); const mv = {ArrowLeft:[-20, 0], ArrowRight:[20, 0], ArrowUp:[0, -20], ArrowDown:[0, 20]}[e.key];
      if(mv && e.altKey){ e.preventDefault(); bdCommit(); n.x = Math.max(40, Math.min(BD_W - 40, n.x + mv[0])); n.y = Math.max(40, Math.min(BD_H - 70, n.y + mv[1])); bdSave(); bdRedraw(); const ng = R.gN.querySelector(`.rig-n[data-id="${CSS.escape(n.id)}"]`); if(ng) ng.focus(); }
    });
  });
}
export function bdPick(id, e){
  if(bd.link) return;
  if(e && (e.shiftKey || e.metaKey || e.ctrlKey)){ bdToggleMulti(id); return; }
  bd.multi = [];
  bd.sel = bd.sel===id ? null : id; bd.esel = null; bdMarkSel(); bdSide();
}
export function bdReach(from, to){ const seen = new Set(), st = [from]; while(st.length){ const x = st.pop(); if(x===to) return true; if(seen.has(x)) continue; seen.add(x); bd.B.edges.forEach(([a, b])=>{ if(a===x) st.push(b); }); } return false; }
export function bdLink(a, b){
  const v = bdCanLink(a, b);
  if(!v.ok){ toast(v.why); return false; }
  bdCommit(); bd.B.edges.push([a, b]); bdSave(); bdRedraw(); bdSide(); bdTick();
  return true;
}
export function bdAdd(kind, x, y, link){
  const B = bd.B, id = bdNewId(kind);
  bdCommit();
  if(x==null){ /* first free spot on a loose grid, left to right */
    outer: for(let gx = 120; gx < BD_W - 40; gx += 150) for(let gy = 100; gy < BD_H - 60; gy += 130){ if(!B.nodes.some(n=> Math.abs(n.x - gx) < 90 && Math.abs(n.y - gy) < 90)){ x = gx; y = gy; break outer; } }
    if(x==null){ x = BD_W/2; y = BD_H/2; }
  }
  const n = {id, kind, x:Math.round(x), y:Math.round(y)};
  if(kind==='app' || kind==='web' || kind==='worker') n.n = 2;
  B.nodes.push(n);
  if(link!==false && bd.sel && bdCanLink(bd.sel, id).ok){ B.edges.push([bd.sel, id]); }
  bd.sel = id; bd.esel = null; bdSave(); bdRedraw(); bdSide(); bdTick();
  const g = bd.R.gN.querySelector(`.rig-n[data-id="${id}"]`); if(g) g.focus({preventScroll:true});
}
export function bdRemove(id){
  const B = bd.B; if(!B.nodes.some(n=> n.id===id && n.kind!=='client')) return; bdCommit(); B.nodes = B.nodes.filter(n=> n.id!==id); B.edges = B.edges.filter(([a, b])=> a!==id && b!==id);
  bd.R.o.nodes = B.nodes; bd.R.o.edges = B.edges;
  if(bd.sel===id) bd.sel = null; if(bd.esel && bd.esel.split('>').includes(id)) bd.esel = null; bdSave(); bdRedraw(); bdSide(); bdTick();
}
export function bdSide(){
  const box = $('#bd-side'), B = bd.B; if(!box) return;
  bd.R.o.nodes = B.nodes; bd.R.o.edges = B.edges;
  const n = bd.sel && B.nodes.find(x=> x.id===bd.sel);
  if(bd.multi.length > 1){ bdMultiSide(box); return; }
  if(!n && bd.esel){ bdEdgeSide(box); return; }
  if(!n){ box.innerHTML = `<h2>Nothing selected</h2><p class="bd-muted">Click a part to size it, or click a wire to see what it carries.</p><p class="bd-muted">To connect two parts, hover one and drag from any of its dots onto the part its requests should go to. Every request starts at <b>Users</b>; a part with no wire into it gets no traffic.</p><p class="bd-muted">Right-click a part, a wire or the empty canvas for more actions. Press <kbd>?</kbd> for keyboard shortcuts.</p>`; return; }
  const K = RIG_KINDS[n.kind], outs = B.edges.filter(e=> e[0]===n.id), ins = B.edges.filter(e=> e[1]===n.id), nm = id=>{ const x = B.nodes.find(y=> y.id===id); return x ? (x.label || RIG_KINDS[x.kind].name) : id; };
  const range = (k, label, min, max, val, fmt)=> `<label class="bd-f"><span>${esc(label)}<b id="bd-v-${k}">${esc(fmt(val))}</b></span><input type="range" data-set="${k}" min="${min}" max="${max}" value="${val}"></label>`;
  let f = '';
  if(n.kind!=='client'){
    if(n.kind!=='ext' && n.kind!=='breaker') f += range('n', n.kind==='search' ? 'Copies of each shard' : 'Instances', 1, BD_MAX_N, n.n || 1, v=> String(v));
    if(n.kind==='cache' || n.kind==='cdn') f += range('hit', 'Hit rate for reads', 0, 99, Math.round((n.hit==null ? (n.kind==='cdn' ? .8 : .9) : n.hit)*100), v=> v + '%');
    if(n.kind==='sql') f += range('replicas', 'Read replicas', 0, 6, n.replicas || 0, v=> String(v));
    if(n.kind==='sql' || n.kind==='nosql' || n.kind==='search') f += range('shards', 'Shards', 1, 16, n.shards || 1, v=> String(v));
    /* a challenge fixes the facts of its world (how often users poll, how many keys, the provider's quota) */
    const CT = bd.ch ? bd.ch.traffic : {}, fixed = (label, val)=> `<div class="bd-f"><span>${esc(label)}</span><b class="ch-fixed">${esc(val)} <em>set by the challenge</em></b></div>`;
    if(n.kind==='ext') f += CT.quota ? fixed('Your quota', rigFmt.rps(CT.quota) + ' calls a second') : range('cap', 'Your quota (calls a second)', 1, 200, Math.round((n.cap || K.cap)/100), v=> rigFmt.rps(v*100));
    if(n.kind==='ws') f += CT.poll ? fixed('Users would otherwise poll every', CT.poll + ' s') : range('poll', 'Users would otherwise poll every', 1, 60, n.poll || 5, v=> v + ' s');
    if(n.kind==='stream'){ f += range('win', 'Window', 1, 60, n.win || 10, v=> v + ' s');
      f += CT.keys ? fixed('Distinct keys counted', rigFmt.rps(CT.keys)) : range('keys', 'Distinct keys counted', 0, BD_KEYS.length - 1, Math.max(0, BD_KEYS.indexOf(n.keys || 1000)), v=> rigFmt.rps(BD_KEYS[v])); }
    const seg = (key, label, opts, cur)=> `<div class="bd-f"><span id="bd-sg-${key}">${esc(label)}</span><div class="seg-tabs sm" role="radiogroup" aria-labelledby="bd-sg-${key}">${opts.map(([v, l])=> `<button type="button" role="radio" data-seg="${key}" data-v="${v}" aria-checked="${String(cur)===String(v)}" aria-selected="${String(cur)===String(v)}">${esc(l)}</button>`).join('')}</div></div>`;
    if(n.kind==='cron'){ f += CT.jobs ? fixed('Jobs', rigFmt.rps(CT.jobs) + ' a minute') : range('jobs', 'Jobs a minute', 0, BD_JOBS.length - 1, Math.max(0, BD_JOBS.indexOf(n.jobs || 6000)), v=> rigFmt.rps(BD_JOBS[v]));
      f += seg('spread', 'When they start', [['', 'All at :00'], ['1', 'Spread over the minute']], n.spread ? '1' : ''); }
    if(n.kind==='breaker') f += seg('fallback', 'When open', [['', 'Fail fast'], ['1', 'Answer with a fallback']], n.fallback ? '1' : '');
    if(n.kind==='registry') f += range('ttl', 'Health check: dead after', 1, 30, n.ttl || 10, v=> v + ' s');
    if(n.kind==='geo'){ f += range('cell', 'Cell size', 0, RIG_GEO_CELLS.length - 1, n.cell==null ? 2 : n.cell, v=> bdCellLabel(v));
      f += CT.radius ? fixed('Search radius', CT.radius + ' km') : range('radius', 'Search radius', 1, 20, n.radius || 2, v=> v + ' km');
      f += CT.density ? fixed('Points per km²', rigFmt.rps(CT.density)) : range('density', 'Points per km²', 0, BD_DENS.length - 1, Math.max(0, BD_DENS.indexOf(n.density || 100)), v=> rigFmt.rps(BD_DENS[v])); }
    if(n.kind==='dwh'){ f += seg('part', 'Data split by day', [['', 'No'], ['1', 'Yes (partitioned)']], n.part ? '1' : '');
      f += CT.olap!=null ? fixed('Reads that are reports', (CT.olap*100) + '%') : range('olap', 'Reads that are reports', 0, BD_OLAP.length - 1, Math.max(0, BD_OLAP.indexOf(n.olap==null ? .01 : n.olap)), v=> (BD_OLAP[v]*100) + '%'); }
    if(n.kind==='auth') f += `<div class="bd-f"><span id="bd-am-l">How requests are checked</span><div class="seg-tabs sm" role="radiogroup" aria-labelledby="bd-am-l">${[['session', 'Session lookup'], ['token', 'Signed tokens']].map(([m, l])=> `<button type="button" role="radio" data-amode="${m}" aria-checked="${(n.mode || 'session')===m}" aria-selected="${(n.mode || 'session')===m}">${l}</button>`).join('')}</div></div>`;
    /* AI parts: the choices that set their capacity, time and price; a challenge fixes the facts of its traffic */
    const pick = (key, label, field)=> `<div class="bd-f"><span id="bd-pk-${key}">${esc(label)}</span><div class="seg-tabs sm" role="radiogroup" aria-labelledby="bd-pk-${key}">${BD_AI[key].map(([v, l])=>{ const cur = n[field || key]==null ? BD_AI_DEF[key] : n[field || key]; return `<button type="button" role="radio" data-pick="${key}" data-field="${field || key}" data-v="${v}" aria-checked="${String(cur)===String(v)}" aria-selected="${String(cur)===String(v)}">${esc(l)}</button>`; }).join('')}</div></div>`;
    const tok = v=> rigFmt.rps(v) + ' tokens';
    if(n.kind==='gpu'){ f += (CT.model ? fixed('Model', CT.model.toUpperCase()) : pick('model', 'Model')) + pick('gpu', 'GPU') + pick('tp', 'GPUs per copy (tensor parallel)') + pick('bits', 'Weights stored in');
      f += CT.prompt ? fixed('Each prompt', tok(CT.prompt)) : pick('prompt', 'Prompt tokens');
      f += CT.output ? fixed('Each answer', tok(CT.output)) : pick('output', 'Answer tokens'); }
    if(n.kind==='vector'){ f += CT.vectors ? fixed('Vectors stored', rigFmt.rps(CT.vectors)) : pick('vectors', 'Vectors stored');
      f += pick('dims', 'Numbers per vector') + pick('vbits', 'Each number stored in', 'bits'); }
    if(n.kind==='embed') f += pick('enc', 'Encoder', 'model');
    if(n.kind==='guard') f += CT.tokens ? fixed('Text checked per request', tok(CT.tokens)) : pick('tokens', 'Text checked per request');
    if(n.kind==='semcache') f += CT.repeat!=null ? fixed('Questions it answers', Math.round(CT.repeat*100) + '%') : range('hit', 'Questions it answers', 0, 99, Math.round((n.hit==null ? RIG_SEM_HIT : n.hit)*100), v=> v + '%');
    if(n.kind==='ratelimit') f += range('cap', 'Allowed per instance (requests a second)', 1, 200, Math.round((n.cap || K.cap)/250), v=> rigFmt.rps(v*250));
  }
  const P = K.prep && n.kind!=='client' ? K.prep(bd.ch ? chAiFacts(n, bd.ch.traffic) : n) : null;
  box.innerHTML = `<div class="bd-sh"><svg viewBox="-36 -30 72 60" aria-hidden="true" style="--k:${K.tint}" class="bd-glyph rig-n">${RIG_GLYPH[n.kind]}</svg><div><h2>${esc(n.label || K.name)}</h2><span>${esc(K.name)}</span></div></div>
    <p class="bd-help">${esc(K.help)}</p>
    ${n.kind!=='client' ? `<dl class="bd-facts"><div>${({cron:'<dt>Instances</dt><dd>one fires, the rest stand by</dd>', breaker:'<dt>Adds</dt><dd>0.1 ms a call</dd>', dwh:`<dt>Each node</dt><dd>scans ${RIG_DWH_SCAN} GB/s</dd>`, geo:`<dt>Each instance</dt><dd>${rigFmt.rps(K.cap)} units/s: 1 a cell, 1 per 100 points</dd>`})[n.kind] || `<dt>${n.kind==='ext' ? 'Quota' : n.kind==='search' ? 'Each machine' : 'Each instance'}</dt><dd>${rigFmt.rps(n.cap || (P ? P.cap : K.cap))}/s${K.conns ? `, ${rigFmt.rps(K.conns)} connections` : ''}${K.wcap ? ` queries, ${rigFmt.rps(K.wcap)}/s indexing` : ''}</dd>`}</div><div><dt>${P && n.kind==='gpu' ? 'First token' : 'Time inside'}</dt><dd>${rigFmt.ms(P ? P.ms : K.ms)}</dd></div><div><dt>Cost</dt><dd>${rigFmt.usd(P ? P.cost : K.cost)}/mo each</dd></div>${P && P.facts ? P.facts.map(([a, b])=> `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('') : ''}</dl>` : ''}
    ${f}
    <div class="bd-wires">${bdSends(n) || outs.length ? `<h3>Sends requests to</h3>` : ''}${outs.length ? `<ul>${outs.map(([a, b])=> `<li>${esc(nm(b))}<button type="button" data-unlink="${a}>${b}" aria-label="Disconnect ${esc(nm(b))}">×</button></li>`).join('')}</ul>` : bdSends(n) ? '<p class="bd-muted">Nothing yet. Drag from one of its dots to the part its requests go to.</p>' : ''}
      ${bdSends(n) ? `<label class="bd-f"><span>Connect to</span><select id="bd-to"><option value="">Choose a part…</option>${B.nodes.filter(x=> x.id!==n.id && x.kind!=='client' && bdCanLink(n.id, x.id).ok).map(x=> `<option value="${x.id}">${esc(x.label || RIG_KINDS[x.kind].name)}</option>`).join('')}</select></label>` : `<p class="bd-muted">${esc(bdSendsWhy(n))}</p>`}
      ${n.kind==='client' ? '' : `<h3>Gets requests from</h3>${ins.length ? `<ul>${ins.map(([a, b])=> `<li>${esc(nm(a))}<button type="button" data-unlink="${a}>${b}" aria-label="Disconnect ${esc(nm(a))}">×</button></li>`).join('')}</ul>` : '<p class="bd-warn">Nothing sends requests here yet.</p>'}
      <label class="bd-f"><span>Receive from</span><select id="bd-from"><option value="">Choose a part…</option>${B.nodes.filter(x=> x.id!==n.id && bdCanLink(x.id, n.id).ok).map(x=> `<option value="${x.id}">${esc(x.label || RIG_KINDS[x.kind].name)}</option>`).join('')}</select></label>`}</div>
    ${n.kind!=='client' && n.kind!=='breaker' ? `<div class="bd-act"><button type="button" class="btn sm" id="bd-kill">${(n.down || 0) >= (n.n || 1) ? 'Bring it back' : n.kind==='ext' ? 'Provider outage' : 'Kill one instance'}</button><button type="button" class="btn sm" id="bd-dup">Duplicate</button><button type="button" class="btn sm bd-del" id="bd-del">Remove</button></div>` : ''}`;
  box.querySelectorAll('[data-set]').forEach(r=> r.oninput = ()=>{
    const k = r.dataset.set, v = +r.value;
    if(!r._armed){ bdCommit(); r._armed = true; }
    const capStep = n.kind==='ext' ? 100 : 250;
    const LIST = {keys:BD_KEYS, jobs:BD_JOBS, olap:BD_OLAP, density:BD_DENS};
    if(k==='hit') n.hit = v/100; else if(k==='cap') n.cap = v*capStep; else if(LIST[k]) n[k] = LIST[k][v]; else n[k] = v;
    if(k==='n') bdRedrawSoon();
    $('#bd-v-' + k).textContent = k==='hit' ? v + '%' : k==='cap' ? rigFmt.rps(v*capStep) : k==='olap' ? (BD_OLAP[v]*100) + '%' : LIST[k] ? rigFmt.rps(LIST[k][v]) : k==='cell' ? bdCellLabel(v) : k==='radius' ? v + ' km' : ['poll', 'win', 'ttl'].includes(k) ? v + ' s' : String(v); bdSave(); bdTick();
  });
  box.querySelectorAll('[data-set]').forEach(r=> r.onchange = ()=>{ r._armed = false; });
  box.querySelectorAll('[data-unlink]').forEach(b=> b.onclick = ()=> bdUnlink(b.dataset.unlink));
  box.querySelectorAll('[data-seg]').forEach(b=> b.onclick = ()=>{ const k = b.dataset.seg, v = !!b.dataset.v; if(!!n[k]===v) return; bdCommit(); if(v) n[k] = true; else delete n[k]; bdSave(); bdTick(); bdSide(); });
  box.querySelectorAll('[data-pick]').forEach(b=> b.onclick = ()=>{ const key = b.dataset.pick, fld = b.dataset.field, opt = BD_AI[key].find(([v])=> String(v)===b.dataset.v); if(!opt) return;
    const cur = n[fld]==null ? BD_AI_DEF[key] : n[fld]; if(String(cur)===String(opt[0])) return; bdCommit(); n[fld] = opt[0]; bdSave(); bdTick(); bdSide(); });
  box.querySelectorAll('[data-amode]').forEach(b=> b.onclick = ()=>{ if((n.mode || 'session')===b.dataset.amode) return; bdCommit(); n.mode = b.dataset.amode; bdSave(); bdTick(); bdSide(); });
  const to = $('#bd-to'); if(to) to.onchange = ()=>{ if(to.value) bdLink(n.id, to.value); };
  const fr = $('#bd-from'); if(fr) fr.onchange = ()=>{ if(fr.value) bdLink(fr.value, n.id); };
  const k = $('#bd-kill'); if(k) k.onclick = ()=>{ n.down = (n.down || 0) >= (n.n || 1) ? 0 : (n.down || 0) + 1; bdTick(); bdSide(); };
  const d = $('#bd-del'); if(d) d.onclick = ()=> bdRemove(n.id);
  const du = $('#bd-dup'); if(du) du.onclick = ()=> bdDuplicate(n.id);
}
export let bdRT = 0;
export function bdRedrawSoon(){ clearTimeout(bdRT); bdRT = setTimeout(()=>{ if(bd.R){ bdRedraw(); } }, 120); }
export function bdControls(){
  const box = $('#bd-traffic'), B = bd.B; if(!box) return;
  const lg = v=> Math.round(Math.log10(v)*100), un = x=> Math.round(Math.pow(10, x/100)/100)*100;
  if(bd.ch) B.reads = bd.ch.traffic.reads;
  box.innerHTML = `<label class="bd-f bd-rps"><span>Traffic<b id="bd-rps-v">${rigFmt.rps(B.rps)}/s</b></span><input type="range" id="bd-rps" min="${lg(100)}" max="${lg(200000)}" value="${lg(B.rps)}" ${bd.scen || bd.chPlay ? 'disabled' : ''}></label>
    ${bd.ch ? `<div class="bd-f"><span id="ch-tr-l">Challenge traffic</span><div class="seg-tabs sm" role="radiogroup" aria-labelledby="ch-tr-l">${[['rps','Normal'],['peak','Peak'],['spike','Spike']].map(([k, l])=> `<button type="button" role="radio" data-chrps="${bd.ch.traffic[k]}" aria-checked="${B.rps===bd.ch.traffic[k]}" aria-selected="${B.rps===bd.ch.traffic[k]}">${l} ${rigFmt.rps(bd.ch.traffic[k])}</button>`).join('')}</div></div><div class="bd-f"><span>Reads</span><b class="ch-fixed">${Math.round(B.reads*100)}% <em>set by the challenge</em></b></div>` : `<div class="bd-f"><span id="bd-rd-l">Reads</span><div class="seg-tabs sm" role="radiogroup" aria-labelledby="bd-rd-l">${[[.5,'50%'],[.9,'90%'],[.99,'99%']].map(([v, l])=> `<button type="button" role="radio" data-reads="${v}" aria-checked="${B.reads===v}" aria-selected="${B.reads===v}">${l}</button>`).join('')}</div></div>`}
    <div class="bd-scen"><span>Scenario</span>${Object.entries(BD_SCENARIOS).map(([k, S])=> `<button type="button" class="btn sm${bd.scen===k ? ' on' : ''}" data-scen="${k}" title="${esc(S.line)}">${esc(S.name)}</button>`).join('')}${bd.scen || bd.chPlay ? '<button type="button" class="btn sm" id="bd-stop">Stop</button>' : ''}</div>
    <div class="bd-scenbar" id="bd-scenbar" ${bd.scen || bd.chPlay ? '' : 'hidden'}></div>`;
  $('#bd-rps').oninput = e=>{ B.rps = B.rpsBase = Math.max(100, un(+e.target.value)); $('#bd-rps-v').textContent = rigFmt.rps(B.rps) + '/s'; bdSave(); };
  box.querySelectorAll('[data-reads]').forEach(b=> b.onclick = ()=>{ B.reads = +b.dataset.reads; bdSave(); bdControls(); });
  box.querySelectorAll('[data-scen]').forEach(b=> b.onclick = ()=>{ if(bd.chPlay) chPlayStop(true); const S0 = bd.scen && BD_SCENARIOS[bd.scen]; if(S0 && S0.end) S0.end(B); bd.scen = b.dataset.scen; bd.t = 0; bd.hist = []; B.nodes.forEach(n=>{ if(n.kind==='queue' || n.kind==='kafka') n.depth = 0; }); bdControls(); });
  box.querySelectorAll('[data-chrps]').forEach(b=> b.onclick = ()=>{ B.rps = B.rpsBase = +b.dataset.chrps; bdSave(); bdControls(); });
  const st = $('#bd-stop'); if(st && bd.chPlay){ st.onclick = ()=>{ chPlayStop(); bdTick(); }; return; }
  if(st) st.onclick = ()=>{ const S = BD_SCENARIOS[bd.scen]; if(S.end) S.end(B); bd.scen = null; B.rps = B.rpsBase; bdControls(); };
  if(bd.scen) bdScenBar();
}
export function bdScenBar(){ const el = $('#bd-scenbar'), S = BD_SCENARIOS[bd.scen]; if(!el || !S) return; el.hidden = false; el.innerHTML = `<b>${esc(S.name)}</b><span>${esc(S.line)}</span><i style="--w:${Math.min(100, bd.t/S.secs*100).toFixed(1)}%"></i><em>${Math.floor(bd.t)} s of ${S.secs} s · ${rigFmt.rps(bd.B.rps)}/s</em>`; }
export function bdNums(M){
  const el = $('#bd-nums'); if(!el) return;
  const B = bd.B, caches = B.nodes.filter(n=> n.kind==='cache' || n.kind==='cdn'), dbs = B.nodes.filter(n=> n.kind==='sql' || n.kind==='nosql'), qs = B.nodes.filter(n=> n.kind==='queue' || n.kind==='kafka');
  const hits = caches.reduce((s, n)=> s + (M.node[n.id].hits || 0), 0), reads = B.rps * B.reads;
  const conns = dbs.reduce((s, n)=> s + (M.node[n.id].conns || 0), 0), pool = dbs.reduce((s, n)=> s + (M.node[n.id].pool || 0), 0);
  const depth = qs.reduce((s, n)=> s + (n.depth || 0), 0);
  const cell = (k, v, c='')=> `<div class="bd-num ${c}"><span>${esc(k)}</span><b>${v}</b></div>`;
  el.innerHTML = cell('Served', rigFmt.rps(M.ok) + '/s') + cell('Failed', rigFmt.pct(M.errPct), M.errPct >= 1 ? 'bad' : M.errPct > 0 ? 'warn' : '') +
    cell('p50', rigFmt.ms(M.p50)) + cell('p95', rigFmt.ms(M.p95), M.p95 > 500 ? 'bad' : M.p95 > 200 ? 'warn' : '') + cell('p99', rigFmt.ms(M.p99), M.p99 > 1000 ? 'bad' : M.p99 > 400 ? 'warn' : '') +
    cell('Cache hits', caches.length ? rigFmt.pct(reads ? Math.min(100, hits/reads*100) : 0) : 'no cache') +
    cell('DB connections', dbs.length ? `${Math.round(conns)} / ${pool}` : 'no database', dbs.length && conns > pool ? 'bad' : dbs.length && conns > pool*.8 ? 'warn' : '') +
    cell('Queue depth', qs.length ? Math.round(depth).toLocaleString('en-US') : 'no queue', depth > 10000 ? 'bad' : depth > 1000 ? 'warn' : '') +
    cell('Cost', rigFmt.usd(M.cost) + '/mo');
}
export function bdChart(){
  const el = $('#bd-chart'); if(!el) return;
  const H = bd.hist.slice(-160); if(H.length < 2){ el.innerHTML = '<p class="bd-muted">Collecting…</p>'; return; }
  const W = 560, Ht = 150, n = H.length, x = i=> 30 + i*(W - 40)/(160 - 1);
  const maxP = Math.max(300, ...H.map(h=> Math.min(3000, h.p95))), maxR = Math.max(1000, ...H.map(h=> h.rps));
  const line = (f, max)=> H.map((h, i)=> (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + (Ht - 18 - Math.min(1, f(h)/max)*(Ht - 30)).toFixed(1)).join('');
  el.innerHTML = `<svg viewBox="0 0 ${W} ${Ht}" role="img" aria-label="Traffic, p95 and failures over time">
    <path class="bd-c-rps" d="${line(h=> h.rps, maxR)}"/><path class="bd-c-p95" d="${line(h=> Math.min(3000, h.p95), maxP)}"/><path class="bd-c-err" d="${line(h=> h.err, 100)}"/>
    <line class="bd-c-ax" x1="30" x2="${W - 10}" y1="${Ht - 18}" y2="${Ht - 18}"/></svg>
    <p class="bd-leg"><span class="rps"></span>traffic (up to ${rigFmt.rps(maxR)}/s) <span class="p95"></span>p95 (up to ${rigFmt.ms(maxP)}) <span class="err"></span>failed (0–100%)</p>`;
}
export function bdNodeBars(M){
  const el = $('#bd-bars'); if(!el) return;
  const nodes = bd.B.nodes.filter(n=> n.kind!=='client');
  const row = n=>{ const r = M.node[n.id], u = r.util || 0;
    return {st:rigState(u, (n.n || 1) - (n.down || 0) <= 0), name:(n.label || RIG_KINDS[n.kind].name) + ((n.n || 1) > 1 ? ` ×${n.n}` : ''), w:Math.min(100, u*100).toFixed(1) + '%', v:(n.down || 0) >= (n.n || 1) ? 'down' : rigFmt.pct(Math.min(999, u*100))}; };
  /* this runs on every tick: while the same parts are listed, change the bars in place, so a click or the
     keyboard focus on a bar is not lost when the list is redrawn under it */
  const have = [...el.querySelectorAll('[data-pick]')];
  if(nodes.length && have.length===nodes.length && have.every((b, i)=> b.dataset.pick===nodes[i].id)){
    nodes.forEach((n, i)=>{ const b = have[i], R = row(n); b.className = 'bd-bar s-' + R.st;
      if(b.firstChild.textContent!==R.name) b.firstChild.textContent = R.name;
      b.children[1].style.setProperty('--w', R.w); if(b.lastChild.textContent!==R.v) b.lastChild.textContent = R.v; });
    return;
  }
  el.innerHTML = nodes.map(n=>{ const R = row(n);
    return `<button type="button" class="bd-bar s-${R.st}" data-pick="${esc(n.id)}"><span>${esc(R.name)}</span><i style="--w:${R.w}"></i><b>${R.v}</b></button>`; }).join('') || '<p class="bd-muted">Add parts to see how busy each one is.</p>';
  el.querySelectorAll('[data-pick]').forEach(b=> b.onclick = ()=>{ bd.sel = b.dataset.pick; bd.esel = null; bdMarkSel(); bdSide(); });
}
/* ---------- the review: rules over the solved model, each with the reason ---------- */
/* what to do about an overloaded part, by kind */
export function bdCellLabel(i){ const c = RIG_GEO_CELLS[i]; return c ? `${c.km >= 1 ? c.km + ' km' : Math.round(c.km*1000) + ' m'} (geohash ${c.p})` : ''; }
export function bdOverAdvice(n, B){
  const from = B.edges.filter(e=> e[1]===n.id).map(e=> B.nodes.find(x=> x.id===e[0])).filter(Boolean);
  if(n.kind==='sql') return 'Add a cache in front for reads, read replicas, or shards for writes.';
  if(n.kind==='search') return 'Every query asks every shard, so more shards do not add query capacity: add copies of each shard, or a results cache in front. If indexing is the problem, more shards spread it.';
  if(n.kind==='ws') return 'Its limit is open connections (users online), not requests. Add instances so every online user has a connection.';
  if(n.kind==='ext') return from.some(x=> x.kind==='app' || x.kind==='web') ? 'You cannot add servers to someone else\'s API. Put a queue and workers in front so calls above the quota wait instead of failing, and size the workers to the quota.' : 'You cannot add servers to someone else\'s API. Size the workers to the quota (or buy a bigger one), so the queue holds the excess instead of the provider refusing it.';
  if(n.kind==='auth') return n.mode==='token' ? 'Add instances: sign-ins and refreshes are all that reach it.' : 'Every request is checked here. Switch to signed tokens, which callers check themselves, or add instances.';
  if(n.kind==='stream') return 'Add instances: each one processes a share of the log\'s partitions.';
  if(n.kind==='geo') return 'Check the cell size first: too small and every search reads hundreds of cells, too big and it scans thousands of points. Then add instances.';
  if(n.kind==='dwh') return n.part ? 'Add nodes: every report is split across all of them.' : 'Every report reads all the data. Split it by day (partitioning) so a report of last week reads only last week, then add nodes if needed.';
  if(n.kind==='registry') return 'Add instances: every service instance sends it a heartbeat each second.';
  if(n.kind==='cdc') return 'Add instances: change events wait in the database log until it catches up, so search and caches fall behind.';
  return 'Add instances, or put a cache or CDN in front so less reaches it.';
}
export function bdReview(){
  const B = bd.B, M = bdSolve(), out = [], nm = n=> n.label || RIG_KINDS[n.kind].name;
  const fed = new Set(B.edges.map(e=> e[1]));
  B.nodes.filter(n=> n.kind!=='client' && n.kind!=='cron' && !fed.has(n.id)).forEach(n=> out.push(['warn', `${nm(n)} gets no traffic`, 'Nothing sends requests to it, so it costs money and does nothing. Connect it or remove it.']));
  const users = B.nodes.find(n=> n.kind==='client');
  if(!B.edges.some(e=> e[0]===users.id)) out.push(['bad', 'Users are not connected', 'Connect Users to the first part requests reach, such as a CDN, load balancer or API gateway.']);
  B.nodes.filter(n=> n.kind!=='client' && (M.node[n.id].lost || 0) > .5).forEach(n=> out.push(['bad', `${nm(n)} has nothing behind it`, `A ${RIG_KINDS[n.kind].name.toLowerCase()} only passes requests on. About ${rigFmt.rps(M.node[n.id].lost)} a second stop here and nobody answers them. Wire it to the part that does the work.`]));
  B.nodes.filter(n=> n.kind!=='client' && n.kind!=='dns' && n.kind!=='blob' && n.kind!=='monitor' && n.kind!=='ext' && n.kind!=='breaker' && (fed.has(n.id) || n.kind==='cron') && (n.n || 1)===1 && !(n.kind==='sql' && n.replicas)).forEach(n=>
    out.push(['warn', `${nm(n)} is a single point of failure`, n.kind==='sql' ? 'One database with no replica: if it dies, every write and read fails until it is restored. Add a read replica so one can be promoted.' : `Only one instance. If it dies, everything behind it is cut off. Run at least two${n.kind==='lb' ? ' (managed load balancers do this for you)' : ''}.`]));
  B.nodes.filter(n=> n.kind!=='client').forEach(n=>{ const u = M.node[n.id].util || 0;
    if(u > 1) out.push(['bad', `${nm(n)} is overloaded (${Math.round(u*100)}%)`, `It gets ${rigFmt.rps(M.node[n.id].offered)}/s and can serve ${rigFmt.rps(M.node[n.id].offered/u)}/s, so it drops the rest. ${bdOverAdvice(n, B)}`]);
    else if(u > .85) out.push(['warn', `${nm(n)} is near its limit (${Math.round(u*100)}%)`, 'Waiting time grows fast near 100%: at 90% a request waits about ten times its work. Leave headroom for spikes.']);
    else if(u < .15 && (n.n || 1) > 2 && M.rps > 0) out.push(['info', `${nm(n)} is mostly idle (${Math.round(u*100)}%)`, `${n.n} instances for this traffic. Fewer would cost ${rigFmt.usd(RIG_KINDS[n.kind].cost*((n.n || 1) - Math.max(2, Math.ceil((n.n || 1)*u/.6))))} a month less, if you keep two for safety.`]); });
  const dbs = B.nodes.filter(n=> (n.kind==='sql' || n.kind==='nosql') && fed.has(n.id));
  if(dbs.length && B.reads >= .9 && !B.nodes.some(n=> n.kind==='cache') && M.rps > 3000) out.push(['warn', 'No cache for a read-heavy load', `${Math.round(B.reads*100)}% of requests are reads, and every one reaches the database. A cache in front usually answers most of them in under a millisecond.`]);
  dbs.forEach(d=>{ const r = M.node[d.id]; if(r.conns > r.pool) out.push(['bad', `${nm(d)} has run out of connections`, `About ${Math.round(r.conns)} queries are in flight at once (rate × time inside) against a pool of ${r.pool}. Slow queries hold connections longer, so this goes with high latency.`]); });
  B.edges.forEach(([a, b])=>{ const na = B.nodes.find(x=> x.id===a), nb = B.nodes.find(x=> x.id===b);
    if(na && nb && nb.kind==='ext' && (na.kind==='app' || na.kind==='web') && (M.node[b].util || 0) <= 1) out.push(['info', `Users wait on ${nm(nb)}`, `${nm(na)} calls it while the user waits, so every write takes about ${rigFmt.ms(RIG_KINDS.ext.ms)} longer, and a surge above the quota fails. A queue and workers in front let the user get an answer at once.`]); });
  B.nodes.filter(n=> (n.kind==='queue' || n.kind==='kafka')).forEach(q=>{ const r = M.node[q.id]; if(!B.edges.some(e=> e[0]===q.id)) out.push(['bad', `${nm(q)} has no consumers`, 'Jobs go in and nothing takes them out. Connect workers to it.']); else if(r.offered > (r.drain || 0)) out.push(['warn', `${nm(q)} is growing`, `${rigFmt.rps(r.offered)} jobs a second arrive and the consumers take ${rigFmt.rps(r.drain || 0)}. The backlog grows without limit. Add workers.`]); });
  if(M.p95 > 500) out.push(['bad', `p95 is ${rigFmt.ms(M.p95)}`, 'One request in twenty takes this long or longer. Look for the busiest part on the path: queueing there is usually the cause.']);
  else if(M.p95 > 200) out.push(['warn', `p95 is ${rigFmt.ms(M.p95)}`, 'Fine for many pages, slow for an API that other calls wait on.']);
  if(M.errPct >= 1) out.push(['bad', `${rigFmt.pct(M.errPct)} of requests fail`, 'See the overloaded or down parts above.']);
  if(!out.some(x=> x[0]==='bad' || x[0]==='warn')) out.unshift(['good', 'This design holds at the current traffic', `Nothing is overloaded, p95 is ${rigFmt.ms(M.p95)}, and every part has a backup. Try the flash sale scenario next.`]);
  $('#bd-rev').innerHTML = `<p class="bd-muted">At ${rigFmt.rps(B.rps)} requests a second, ${Math.round(B.reads*100)}% reads, costing about ${rigFmt.usd(M.cost)} a month.</p><ul class="bd-revl">${out.map(([k, h, w])=> `<li class="r-${k}"><b>${esc(h)}</b><span>${esc(w)}</span></li>`).join('')}</ul>`;
}
PAGES.build = {
  el:'#build', tab:'design',
  render: renderBuild,
  stop: bdStop,
  home(){ renderBuild(); },
  route(){ return bd.view==='lib' ? '/challenges' : bd.daily ? '/daily' : bd.ch ? '/c/' + bd.ch.id : ''; },
  open(sub){ chRoute(sub); },
  search(add){ add('Architecture playground', 'System design · build a system and send it traffic', ()=> setMode('build')); },
};
window.LR_BUILD = Object.assign(window.LR_BUILD || {}, { state: bd, solve: bdSolve, presets: BD_PRESETS, scenarios: BD_SCENARIOS, review: bdReview, add: bdAdd, link: bdLink, unlink: bdUnlink, canLink: bdCanLink, undo: bdUndo, redo: bdRedo, remove: bdRemove, duplicate: bdDuplicate, reverse: bdReverse });
