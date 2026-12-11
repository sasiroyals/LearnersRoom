/* 39-db-look.js: the live machines on the Databases hub and on the SQL and NoSQL module pages.

   Each module page opens with a small working system the student can push and break: traffic flows over the wires,
   parts warm up and overload, and a challenge row ticks its goals off as they are met. The numbers come from
   RigModel.solve (17-rig.js), the same capacity model as the home page and the System Design labs, and the card
   says so. They are a teaching model with stated assumptions, not a benchmark of PostgreSQL or any NoSQL product.

   dbMachine(host, which, {live})
     which  'sql'    students -> app servers -> PostgreSQL, with read replicas and an optional Redis cache
            'nosql'  clients -> a router -> 3 to 5 nodes that each hold a copy of every key's neighbours, one of
                     which the student can switch off (its keys are served by the copies on the other nodes)
     live   true draws the controls, the four numbers and the challenge; false draws only the picture, in a calm
            working state (`card`), for the hub card. */
import { esc } from './00-core.js';
import { Rig, RigModel, rigFmt } from './17-rig.js';
import { DS_ICON, dsReduce } from './20k-kit.js';
import { dbBump } from './39-db-fx.js';
export const DB_MACHINES = {
  sql:{
    label:'A live model of an app on PostgreSQL: students, app servers, an optional Redis cache, and PostgreSQL with read replicas',
    st:{rps:3000, replicas:0, cache:false}, card:{rps:6000, replicas:1},
    rps:[500, 20000, 500],
    goal:{rps:12000, busy:.85, fail:1},
    spec(s){
      const nodes = [{id:'c', kind:'client', x:70, y:130, label:'Students'}, {id:'a', kind:'app', x:230, y:130, n:12, label:'App servers'},
        {id:'db', kind:'sql', x:450, y:130, replicas:s.replicas, label:s.replicas ? `PostgreSQL + ${s.replicas} replica${s.replicas===1 ? '' : 's'}` : 'PostgreSQL'}];
      const edges = [['c', 'a'], ['a', 'db']];
      if(s.cache){ nodes.push({id:'cache', kind:'cache', x:340, y:46, label:'Redis cache', hit:.9}); edges.splice(1, 1, ['a', 'cache'], ['cache', 'db']); }
      return {nodes, edges, rps:s.rps, reads:.9};
    },
    nums(M, s){ const db = M.node.db; return [
      ['p95 latency', rigFmt.ms(M.p95), M.p95 > 400 ? 'bad' : M.p95 > 150 ? 'warn' : ''],
      ['Failed', rigFmt.pct(M.errPct), M.errPct >= 1 ? 'bad' : ''],
      ['PostgreSQL busy', rigFmt.pct(Math.min(999, db.util*100)), db.util > 1 ? 'bad' : db.util > .85 ? 'warn' : ''],
      ['Cost a month', rigFmt.usd(M.cost), '']]; },
    goals(M, s, G){ const db = M.node.db; return [
      {ok:s.rps >= G.rps, t:'Traffic ≥ 12k', v:rigFmt.rps(s.rps) + '/s'},
      {ok:db.util < G.busy, t:'Postgres < 85%', v:rigFmt.pct(Math.min(999, db.util*100))},
      {ok:M.errPct < G.fail, t:'Failed < 1%', v:rigFmt.pct(M.errPct)}]; },
    ask:'Serve 12,000 requests a second without burying PostgreSQL. Every write must go to the one primary.',
    met:(M, s)=> s.cache ? 'Redis answered most reads, so PostgreSQL only saw the misses and the writes.' : `${s.replicas} read replica${s.replicas===1 ? '' : 's'} shared the reads; the primary kept every write.`,
    toggles:s=> [['cache', 'Redis cache', s.cache], ['rep', s.replicas < 3 ? `Add a replica (${s.replicas})` : 'Remove replicas', s.replicas > 0]],
    act(s, k){ if(k==='cache') s.cache = !s.cache; if(k==='rep') s.replicas = (s.replicas + 1) % 4; },
  },
  nosql:{
    label:'A live model of a NoSQL cluster: clients, a router, and three to five nodes, one of which you can switch off',
    st:{rps:20000, nodes:3, down:false}, card:{rps:24000},
    rps:[2000, 70000, 1000],
    goal:{rps:40000, busy:.85, fail:1},
    spec(s){
      const ys = {3:[50, 130, 210], 4:[38, 102, 166, 230], 5:[30, 80, 130, 180, 230]}[s.nodes];
      const nodes = [{id:'c', kind:'client', x:60, y:130, label:'Clients'}, {id:'r', kind:'lb', x:210, y:130, label:'Router'}];
      const edges = [['c', 'r']];
      ys.forEach((y, i)=>{ const dead = s.down && i===0; nodes.push({id:'n' + (i + 1), kind:'nosql', x:430 + (i % 2 ? 40 : 0), y, label:'Node ' + (i + 1), down:dead ? 1 : 0}); if(!dead) edges.push(['r', 'n' + (i + 1)]); });
      return {nodes, edges, rps:s.rps, reads:.7};
    },
    busiest(M){ return Math.max(...Object.entries(M.node).filter(([id])=> /^n\d/.test(id)).map(([, r])=> r.util)); },
    nums(M, s){ const b = this.busiest(M); return [
      ['p95 latency', rigFmt.ms(M.p95), M.p95 > 400 ? 'bad' : M.p95 > 150 ? 'warn' : ''],
      ['Failed', rigFmt.pct(M.errPct), M.errPct >= 1 ? 'bad' : ''],
      ['Busiest node', rigFmt.pct(Math.min(999, b*100)), b > 1 ? 'bad' : b > .85 ? 'warn' : ''],
      ['Nodes up', `${s.nodes - (s.down ? 1 : 0)} of ${s.nodes}`, s.down ? 'warn' : '']]; },
    goals(M, s, G){ const b = this.busiest(M); return [
      {ok:s.rps >= G.rps, t:'Traffic ≥ 40k', v:rigFmt.rps(s.rps) + '/s'},
      {ok:s.down, t:'A node down', v:s.down ? 'Node 1' : 'none'},
      {ok:b < G.busy && M.errPct < G.fail, t:'Nodes < 85%', v:rigFmt.pct(Math.min(999, b*100))}]; },
    ask:'Keep 40,000 requests a second flowing while a node is down. The copies on the other nodes must take its share.',
    met:(M, s)=> `${s.nodes - 1} live nodes split the traffic, so no single machine was overloaded.`,
    toggles:s=> [['kill', 'Switch off Node 1', s.down], ['add', s.nodes < 5 ? `Add a node (${s.nodes})` : 'Back to 3 nodes', s.nodes > 3]],
    act(s, k){ if(k==='kill') s.down = !s.down; if(k==='add') s.nodes = s.nodes===5 ? 3 : s.nodes + 1; },
  },
};
export const DB_RIGS = new Set();
export function dbMachine(host, which, o={}){
  const D = DB_MACHINES[which], s = Object.assign({}, D.st);
  if(!o.live) Object.assign(s, D.card);
  DB_RIGS.forEach(R=>{ if(!document.contains(R.host)){ Rig.stop(R); DB_RIGS.delete(R); } });
  const uid = 'db-' + which + '-' + (o.live ? 'live' : 'card');
  host.innerHTML = `<div class="db-mach${o.live ? ' db-on' : ''}"><div class="db-mach-h"><span class="db-dot" aria-hidden="true"></span><span>${esc(o.title || '')}</span><span class="spacer"></span>
      <span class="db-model" title="RigModel: each part has a stated capacity and service time; waiting grows as 1 / (1 - busy). A teaching model, not a benchmark.">Capacity model</span></div>
    <div class="db-rig" id="${uid}-rig"></div>
    ${o.live ? `<div class="h-ctl db-ctl"><label class="h-slide"><span class="h-slide-h"><span>Traffic</span><output id="${uid}-o"></output></span>
        <input type="range" id="${uid}-rps" min="${D.rps[0]}" max="${D.rps[1]}" step="${D.rps[2]}" value="${s.rps}" aria-label="Requests a second"></label>
        <div class="h-toggles db-tog"></div></div>
      <dl class="h-nums db-nums"></dl><div class="h-chal db-chal" aria-live="polite"></div>` : ''}</div>`;
  const q = x=> host.querySelector(x), rigEl = q('.db-rig');
  const S0 = D.spec(s);
  const R = Rig.mount(rigEl, {id:uid, w:540, h:260, label:D.label, compact:true, fx:true, tools:false, nodes:S0.nodes, edges:S0.edges,
    onNode: id=>{ if(!o.live) return; if(which==='nosql' && id==='n1'){ D.act(s, 'kill'); sync(); } if(which==='sql' && id==='cache'){ D.act(s, 'cache'); sync(); } }});
  DB_RIGS.add(R);
  let shape = '';
  const tick = ok=> `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ok ? '<path d="M5 12.5l4.5 4.5L19 7.5"/>' : '<circle cx="12" cy="12" r="6.5"/>'}</svg>`;
  function sync(){
    const S = D.spec(s), M = RigModel.solve(S);
    const sh = S.nodes.map(n=> n.id + (n.down ? 'x' : '') + (n.label || '')).join() + '|' + S.edges.join(';');
    R.o.nodes = S.nodes; R.o.edges = S.edges;
    if(sh!==shape){ shape = sh; Rig.draw(R); }
    Rig.paint(R, M);
    if(!o.live) return M;
    q(`#${uid}-o`).textContent = rigFmt.rps(s.rps) + ' a second';
    q('.db-tog').innerHTML = D.toggles(s).map(([k, t, on])=> `<button type="button" class="tog" data-db="${k}" aria-pressed="${on}"><span class="tog-k" aria-hidden="true"></span>${esc(t)}</button>`).join('');
    q('.db-tog').querySelectorAll('[data-db]').forEach(b=> b.onclick = ()=>{ D.act(s, b.dataset.db); sync(); });
    const nums = q('.db-nums');
    nums.innerHTML = D.nums(M, s).map(([t, v, c])=> `<div class="${c}"><dt>${t}</dt><dd>${v}</dd></div>`).join('');
    dbBump(nums);
    const G = D.goals(M, s, D.goal), done = G.every(x=> x.ok), box = q('.db-chal');
    const was = box.classList.contains('done');
    box.classList.toggle('done', done);
    box.innerHTML = `<div class="h-chal-q">${done ? `<b>Challenge met.</b> ${esc(D.met(M, s))}` : `<b>Challenge</b> ${esc(D.ask)}`}</div>
      <ul class="h-chal-c">${G.map(x=> `<li class="${x.ok ? 'ok' : ''}">${tick(x.ok)}<span>${x.t}</span><span class="h-chal-v">${x.v}</span></li>`).join('')}</ul>`;
    if(done && !was && !dsReduce()) box.animate([{background:'var(--good-soft)'}, {background:'transparent'}], {duration:1200, easing:'ease-out'});
    return M;
  }
  if(o.live){ const r = q(`#${uid}-rps`); r.oninput = ()=>{ s.rps = +r.value; sync(); }; }
  sync();
  return {sync, state:s, rig:R};
}
window.LR_DB_LOOK = { machine: dbMachine, machines: DB_MACHINES };

/* ---------- the module page head: words and the next lesson on the left, the live machine on the right ---------- */
export function dbHero(o){
  return `<header class="db-hero"><div class="db-hero-t"><p class="al-eye">${esc(o.kick)}</p><h1>${esc(o.title)}</h1><p class="ds-lede">${esc(o.lede)}</p>
      <p class="db-facts">${o.facts.map(([n, w])=> `<span><b class="tnum">${esc(n)}</b>${esc(w)}</span>`).join('')}</p>
      <div class="db-prog"><span class="db-prog-t"><b class="tnum">${o.done}</b> of ${o.all} lessons watched to the end</span><span class="ds-bar"><i style="width:${Math.round(100*o.done/Math.max(1, o.all))}%"></i></span></div>
      ${o.next ? `<button type="button" class="btn-ink ds-cont" ${o.next.attr}>${esc(o.next.text)} ${DS_ICON.next}</button>` : ''}</div>
    <div class="db-hero-m" id="${o.id}"></div></header>`;
}
/* a lesson tile: its own simulation, frozen at a real step of a real run, as the picture */
export function dbThumb(el, draw){
  el.innerHTML = `<div class="db-thumb-in" aria-hidden="true" inert>${draw}</div>`;
}
