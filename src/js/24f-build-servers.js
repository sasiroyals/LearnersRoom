/* 24f-build-servers.js: the servers behind a part of the playground. Every way to add one, kill one or bring one back
   goes through here: the tiles and buttons in the part's panel, the small bar that stands above the clicked part, and
   the right-click menu (24a-build-edit.js). Also the score card, which says in a sentence how the design is doing. */
import { $, esc } from './00-core.js';
import { RIG_KINDS, Rig, rigFmt } from './17-rig.js';
import { BD_MAX_N, bd, bdRedraw, bdSave, bdSide, bdTick } from './24-build.js';
import { bdAnnounce, bdCommit, bdName } from './24a-build-edit.js';

/* the user, a circuit breaker and someone else's API have no servers of ours to add or kill */
export const bdHasServers = n=> !!n && !['client', 'breaker', 'ext'].includes(n.kind);
/* what one of them is called */
export const bdOne = n=> n.kind==='gpu' ? 'GPU server' : n.kind==='worker' ? 'worker' : n.kind==='search' ? 'copy' : 'server';
/* which ones are down. A click names one; a scenario only gives a number, and then the last ones are the dead ones */
export function bdDeadList(n){
  const all = n.n || 1, down = Math.min(all, n.down || 0), L = (n._dead || []).filter(i=> i < all);
  while(L.length > down) L.pop();
  for(let i = all - 1; i >= 0 && L.length < down; i--) if(!L.includes(i)) L.push(i);
  n._dead = L; return L;
}
export function bdChanged(n, say){ bdTick(); bdSide(); bdBarPlace(); bdAnnounce(say); }
export function bdKill(n, i){
  const L = bdDeadList(n), all = n.n || 1; if(L.length >= all) return;
  if(i==null){ i = all - 1; while(L.includes(i)) i--; }
  L.push(i); n.down = L.length; bdChanged(n, `${bdName(n)}: ${all - n.down} of ${all} running`);
}
export function bdHeal(n, i){
  if(i==null) n._dead = []; else n._dead = bdDeadList(n).filter(x=> x!==i);
  n.down = n._dead.length; bdChanged(n, `${bdName(n)}: ${(n.n || 1) - n.down} of ${n.n || 1} running`);
}
export function bdGrow(n, by){
  const v = Math.max(1, Math.min(BD_MAX_N, (n.n || 1) + by)); if(v===(n.n || 1)) return;
  const L = bdDeadList(n); bdCommit(); n.n = v; n._dead = L.filter(i=> i < v); n.down = n._dead.length;
  bdSave(); bdRedraw(); bdChanged(n, `${bdName(n)}: ${v} ${v===1 ? bdOne(n) : bdMany(n)}`);
}
export const bdMany = n=> n.kind==='search' ? 'copies' : bdOne(n) + 's';

/* ---------- in the part's panel ---------- */
export const BD_TILES = 23;   /* tiles shown; more servers than that are counted */
export function bdTiles(n){
  const all = n.n || 1, dead = bdDeadList(n), one = bdOne(n), show = all > BD_TILES ? BD_TILES - 1 : all;
  const face = '<svg viewBox="0 0 20 22" aria-hidden="true"><rect x="3" y="1.5" width="14" height="19" rx="2.5"/><path d="M6.5 6.5h3M6.5 11h3M6.5 15.5h3M13 6.5h.1M13 11h.1M13 15.5h.1"/></svg>';
  return Array.from({length:show}, (_, i)=>{ const x = dead.includes(i); return `<button type="button" class="${x ? 'x' : ''}" data-srv="${i}" aria-pressed="${!x}" aria-label="${esc(one)} ${i + 1}, ${x ? 'down' : 'running'}" title="${x ? 'Bring it back' : 'Kill it'}">${face}<span>${x ? 'down' : i + 1}</span></button>`; }).join('')
    + (all > show ? `<span class="bd-more">+${all - show}</span>` : '') + `<button type="button" class="add" id="bd-tile-add" aria-label="Add a ${esc(one)}" title="Add a ${esc(one)}"${all >= BD_MAX_N ? ' disabled' : ''}>+</button>`;
}
export function bdServers(n){
  if(n.kind==='ext') return `<div class="bd-act"><button type="button" class="btn sm bd-del" id="bd-kill">${n.down ? 'Bring it back' : 'Provider outage'}</button></div>`;
  if(!bdHasServers(n)) return '';
  const all = n.n || 1, one = bdOne(n);
  return `<div class="bd-srv" role="group" aria-label="Its ${esc(bdMany(n))}" id="bd-srv">${bdTiles(n)}</div><p class="bd-muted">Click one to kill it or bring it back</p>
    <div class="bd-many"><label for="bd-n">How many</label><div class="bd-step"><button type="button" id="bd-less" aria-label="One fewer">−</button><b id="bd-v-n">${all}</b><button type="button" id="bd-one-more" aria-label="One more">+</button></div>
      <input type="range" id="bd-n" data-set="n" min="1" max="${BD_MAX_N}" value="${all}"></div>
    <div class="bd-act bd-act2"><button type="button" class="btn sm bd-pri" id="bd-add1">Add a ${esc(one)}</button><button type="button" class="btn sm bd-kill" id="bd-kill">Kill one</button><button type="button" class="btn sm bd-heal" id="bd-heal"></button></div>`;
}
export function bdServersBind(n){
  const on = (id, f)=>{ const b = $(id); if(b) b.onclick = f; };
  on('#bd-kill', ()=> n.kind==='ext' && n.down ? bdHeal(n) : bdKill(n)); on('#bd-heal', ()=> bdHeal(n));
  on('#bd-add1', ()=> bdGrow(n, 1)); on('#bd-one-more', ()=> bdGrow(n, 1)); on('#bd-less', ()=> bdGrow(n, -1));
  const box = $('#bd-srv'); if(!box) return;
  box._key = bdServersKey(n);
  box.onclick = e=>{ const b = e.target.closest('button'); if(!b) return;
    if(b.id==='bd-tile-add'){ bdGrow(n, 1); const a = $('#bd-tile-add'); if(a) a.focus({preventScroll:true}); return; }
    const i = +b.dataset.srv; bdDeadList(n).includes(i) ? bdHeal(n, i) : bdKill(n, i); const a = $(`#bd-srv [data-srv="${i}"]`); if(a) a.focus({preventScroll:true}); };
}
export const bdServersKey = n=> (n.n || 1) + ':' + bdDeadList(n).join('.');
/* the panel follows the model on every tick: how many run, how busy they are, and what a scenario has switched off */
export function bdServersLive(M){
  const n = bd.sel && bd.B.nodes.find(x=> x.id===bd.sel), s = $('#bd-state'); if(!n || !s) return;
  const all = n.n || 1, down = bdHasServers(n) ? bdDeadList(n).length : n.down || 0, r = M.node[n.id] || {}, busy = Math.round(Math.min(999, (r.util || 0)*100));
  const t = n.kind==='client' ? `${rigFmt.rps(bd.B.rps)} requests a second` : (bdHasServers(n) ? `${all - down} of ${all} running · ` : n.kind==='ext' && down ? 'Down · ' : '') + `${busy}% busy`;
  if(s.textContent!==t) s.textContent = t;
  s.classList.toggle('bad', n.kind!=='client' && ((r.util || 0) > 1 || down >= all && r.offered > .5));
  const box = $('#bd-srv'); if(!box) return;
  const k = bdServersKey(n); if(box._key!==k){ box._key = k; box.innerHTML = bdTiles(n); const v = $('#bd-v-n'); if(v) v.textContent = all; const rg = $('#bd-n'); if(rg && +rg.value!==all) rg.value = all; }
  const h = $('#bd-heal'), kb = $('#bd-kill'); h.hidden = !down; h.textContent = down > 1 ? `Bring all ${down} back` : 'Bring it back'; kb.disabled = down >= all; $('#bd-less').disabled = all <= 1;
}

/* ---------- the small bar above the clicked part ---------- */
export function bdBarBind(){
  const host = $('#bd-rig'), old = $('#bd-bar'); if(!host) return; if(old) old.remove();
  host.insertAdjacentHTML('beforeend', '<div class="bd-bar3" id="bd-bar" role="toolbar" aria-label="The selected part" hidden><button type="button" class="a" data-bar="add">+ Add</button><button type="button" class="k" data-bar="kill">Kill one</button><button type="button" data-bar="heal">Bring back</button></div>');
  $('#bd-bar').onclick = e=>{ const b = e.target.closest('[data-bar]'), n = bd.B.nodes.find(x=> x.id===bd.sel); if(!b || !n) return; ({add:()=> bdGrow(n, 1), kill:()=> bdKill(n), heal:()=> bdHeal(n)})[b.dataset.bar](); };
  bdBarPlace();
}
export function bdBarPlace(){
  const bar = $('#bd-bar'), R = bd.R; if(!bar || !R || !R.F) return;
  const n = bd.sel && bd.multi.length < 2 && bd.B.nodes.find(x=> x.id===bd.sel);
  if(!bdHasServers(n) || bd.link || bd.chPlay || (bd.drag && bd.drag.moved)){ bar.hidden = true; return; }
  const all = n.n || 1, down = bdDeadList(n).length, [a, k, h] = bar.children;
  a.disabled = all >= BD_MAX_N; k.disabled = down >= all; h.hidden = !down; bar.hidden = false;
  const p = Rig.at(R, n), s = R.svg.getBoundingClientRect(), o = $('#bd-rig').getBoundingClientRect(), z = s.width/R.view.w;
  /* above the part, and above its "Bottleneck" tag when it wears one; under its name when there is no room there */
  const x = s.left - o.left + (p.x - R.view.x)*z, top = s.top - o.top + (p.y - R.view.y - R.F.top)*z - (bd.busy===n.id ? 30*z : 6) - bar.offsetHeight, w = bar.offsetWidth/2 + 6;
  const y = top >= 4 ? top : s.top - o.top + (p.y - R.view.y + R.F.foot)*z + 40*z;
  bar.style.left = Math.max(w, Math.min(o.width - w, x)).toFixed(1) + 'px'; bar.style.top = y.toFixed(1) + 'px';
}

/* ---------- the score card ---------- */
export function bdVerdict(M){
  const B = bd.B, U = B.nodes.find(n=> n.kind==='client'), k = rigFmt.rps, of = n=> M.node[n.id] || {}, nm = n=> esc(bdName(n));
  if(!B.edges.some(e=> e[0]===U.id)) return ['', '<b>Nothing is connected yet.</b> Drag from a dot on Users to the first part.'];
  const P = B.nodes.filter(n=> n.kind!=='client' && n.kind!=='monitor'), dead = P.find(n=> (n.down || 0) >= (n.n || 1) && of(n).offered > .5);
  if(dead) return ['bad', `<b>${nm(dead)} is down.</b> ${k(of(dead).offered)} requests a second reach it and nobody answers.`];
  const lost = P.find(n=> (of(n).lost || 0) > .5); if(lost) return ['bad', `<b>${nm(lost)} has nothing behind it.</b> Connect it to the part that does the work.`];
  const top = P.reduce((a, n)=> !a || (of(n).util || 0) > (of(a).util || 0) ? n : a, null); if(!top) return ['', ''];
  const u = of(top).util || 0;
  if(u > 1) return ['bad', `<b>${nm(top)} is the bottleneck.</b> ${k(of(top).offered)} a second arrive and it can take ${k(of(top).offered/u)}.`];
  if(M.errPct >= 1) return ['bad', `<b>${rigFmt.pct(M.errPct)} of requests fail.</b> Press Review below to see why.`];
  if(u > .85) return ['warn', `<b>${nm(top)} is near its limit.</b> It is ${Math.round(u*100)}% busy, so waiting time is climbing.`];
  return ['good', `<b>All calm.</b> The busiest part, ${nm(top)}, is at ${Math.round(u*100)}%. Push the traffic up.`];
}
export function bdScore(M){
  const el = $('#bd-score'); if(!el) return;
  if(!el.firstChild) el.innerHTML = `<div class="bd-sc">${['Requests answered', 'p95 latency', 'Busiest part', 'Cost a month'].map(t=> `<div><span>${t}</span><b></b></div>`).join('')}</div><p class="bd-say"></p>`;
  const slow = bd.B.nodes.some(n=> n.kind==='gpu') ? 4000 : 500, max = Math.max(0, ...bd.B.nodes.filter(n=> n.kind!=='client').map(n=> (M.node[n.id] || {}).util || 0));
  const [st, say] = bdVerdict(M), on = Math.max(0, 100 - M.errPct);
  const V = [[(M.errPct >= .05 && M.errPct < 99.95 ? on.toFixed(1) : Math.round(on)) + '%', M.errPct >= 1 ? 'bad' : 'good'], [rigFmt.ms(M.p95), M.p95 > slow ? 'bad' : ''], [Math.round(Math.min(9.99, max)*100) + '%', max > 1 ? 'bad' : ''], [rigFmt.usd(M.cost), '']];
  el.querySelectorAll('.bd-sc>div').forEach((d, i)=>{ const b = d.lastChild; if(b.textContent!==V[i][0]) b.textContent = V[i][0]; d.className = V[i][1]; });
  const p = el.lastChild; if(p._say!==say){ p._say = say; p.innerHTML = say; p.className = 'bd-say ' + st; }
}
