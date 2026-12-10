"use strict";
/* 39-db-fx.js: the motion layer for the SQL and NoSQL simulations.

   dbMorph(el, html, ms) draws the next step the way dsMorph (27-dsa.js) does, gliding every piece that carries a
   data-k, then adds what makes the data feel like it is travelling:
   - a piece that moves to a different table or machine lifts off (an ember glow and a small swell) and leaves a
     short streak behind it, so the eye follows the row from where it was to where it landed,
   - a piece that leaves the picture does not vanish: a copy of it falls away and fades where it was,
   - a row a test rejects (.fail.cur) shakes; a row that lands in a result (.new) flashes on arrival,
   - the arrow between two tables acts as a gate: it lights green with a tick when a row passed through it this
     step, red with a cross when the row being tested was turned away,
   - a piece that appears for the first time drops in from above, glowing, with a small bounce,
   - the table or machine that received something pulses once.
   Nothing here decides what happens: every piece that moves is one the step's real result put there. Under
   reduced motion the step is drawn without any of this.

   dbBump(box) makes each number inside box that changed since the last call swell once (the counters beside the
   stage), so a changing count catches the eye. */
function dbHome(n){
  const m = n.closest('[data-node]'); if(m && m!==n) return 'm:' + m.dataset.node;
  const t = n.closest('.sq-t'); if(t){ const h = t.querySelector('.sq-t-h span'); return 't:' + (h ? h.textContent : ''); }
  const g = n.closest('[data-home]'); return g ? 'g:' + g.dataset.home : '';
}
function dbMorph(el, html, ms){
  if(dsReduce() || !el.firstElementChild){ dsMorph(el, html, ms); return; }
  const base = el.getBoundingClientRect();
  const before = {};
  el.querySelectorAll('[data-k]').forEach(n=>{ const r = n.getBoundingClientRect(); if(!r.width) return;
    before[n.dataset.k] = {r, home:dbHome(n), html:n.outerHTML, cls:n.className, w:r.width, h:r.height}; });
  if(getComputedStyle(el).position==='static') el.style.position = 'relative';
  dsMorph(el, html, ms);
  ms = ms || 620;
  const now = el.getBoundingClientRect(), sx = el.scrollLeft, sy = el.scrollTop;
  const seen = new Set(), landed = new Set();
  let moved = 0;
  el.querySelectorAll('[data-k]').forEach(n=>{
    const k = n.dataset.k, was = before[k]; seen.add(k);
    /* a new piece of data drops in from above with a little bounce and a glow, and its table or machine pulses */
    if(!was){ if(/^m-/.test(k) || n.closest('.db-ghost')) return;
      n.animate([{transform:'translateY(-28px) scale(.85)'}, {transform:'translateY(4px) scale(1.04)', offset:.6}, {transform:'none'}], {duration:ms, easing:'ease-out', composite:'add'});
      n.animate([{boxShadow:'0 0 0 2px var(--ref)'}, {boxShadow:'0 0 0 2px var(--ref)', offset:.6}, {boxShadow:'0 0 0 0 transparent'}], {duration:ms + 500, easing:'ease-out'});
      landed.add(n.parentElement && n.parentElement.closest('[data-node], .sq-t, [data-k]'));
      return; }
    const home = dbHome(n);
    if(was.home && home && was.home!==home){
      moved++; landed.add(n.closest('[data-node], .sq-t'));
      n.animate([{boxShadow:'0 0 0 0 transparent', zIndex:5}, {boxShadow:'0 10px 26px -6px rgba(0,0,0,.45), 0 0 0 2px var(--ref)', zIndex:5, offset:.35}, {boxShadow:'0 0 0 0 transparent', zIndex:5}], {duration:ms + 200, easing:'ease-out'});
      n.animate([{transform:'scale(1)'}, {transform:'scale(1.07)', offset:.4}, {transform:'scale(1)'}], {duration:ms, easing:'ease-out', composite:'add'});
      /* where it lands: its layout box, not its rectangle on screen, which the glide has just moved back to the start */
      let x = n.offsetWidth/2, y = n.offsetHeight/2, e = n;
      while(e && e!==el){ x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; }
      if(e===el) dbStreak(el, [was.r.left + was.r.width/2 - now.left + sx, was.r.top + was.r.height/2 - now.top + sy], [x, y], ms);
    }
    if(/\bfail\b/.test(n.className) && /\bcur\b/.test(n.className)) n.animate([{transform:'translateX(0)'}, {transform:'translateX(-7px)'}, {transform:'translateX(6px)'}, {transform:'translateX(-4px)'}, {transform:'translateX(2px)'}, {transform:'translateX(0)'}], {duration:460, delay:120, composite:'add'});
    if(/\bnew\b/.test(n.className) && !/\bnew\b/.test(was.cls)) n.animate([{filter:'brightness(1.6)'}, {filter:'none'}], {duration:700, delay:ms*.7, easing:'ease-out'});
  });
  /* pieces that left the picture fall away where they were, unless the step merged them into something new
     (the picture marks that with data-nofall, as when $group turns piles into one document each) */
  const merged = !!el.querySelector('[data-nofall]');
  Object.entries(before).forEach(([k, was])=>{
    if(merged || seen.has(k) || /^m-/.test(k)) return;
    const g = document.createElement('div'); g.className = 'db-ghost'; g.setAttribute('aria-hidden', 'true');
    g.innerHTML = was.html; const inner = g.firstElementChild; if(!inner) return;
    inner.removeAttribute('data-k');
    Object.assign(g.style, {left:(was.r.left - now.left + sx) + 'px', top:(was.r.top - now.top + sy) + 'px', width:was.w + 'px', height:was.h + 'px'});
    if(/sq-t-r/.test(was.cls)){ inner.style.gridTemplateColumns = getComputedStyle(el.querySelector('.sq-t-g') || el).gridTemplateColumns; }
    el.appendChild(g);
    const a = g.animate([{transform:'none', opacity:1}, {transform:'translateY(34px) rotate(-3deg)', opacity:0}], {duration:700, easing:'cubic-bezier(.5,0,.75,0)', fill:'forwards'});
    a.onfinish = ()=> g.remove();
  });
  /* gates: the arrow next to a result lights up when a row went through it, or was turned away */
  const failing = el.querySelector('.fail.cur, .st-bad.cur');
  const passed = moved > 0 || el.querySelector('.res .new');
  if(passed || failing) el.querySelectorAll('.sq-arw').forEach(a=>{
    const ok = !failing; a.classList.remove('db-pass', 'db-stop'); void a.offsetWidth; a.classList.add(ok ? 'db-pass' : 'db-stop');
    const s = document.createElement('i'); s.className = 'db-stamp ' + (ok ? 'ok' : 'no'); s.setAttribute('aria-hidden', 'true');
    s.innerHTML = ok ? '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    a.appendChild(s); s.animate([{transform:'translate(-50%,-50%) scale(.3)', opacity:0}, {transform:'translate(-50%,-50%) scale(1.15)', opacity:1, offset:.35}, {transform:'translate(-50%,-90%) scale(1)', opacity:0}], {duration:900, delay:ms*.35, easing:'ease-out', fill:'both'}).onfinish = ()=> s.remove();
  });
  landed.forEach(box=>{ if(box) box.animate([{boxShadow:'0 0 0 0 var(--ref-soft)'}, {boxShadow:'0 0 0 8px var(--ref-soft)', offset:.5}, {boxShadow:'0 0 0 0 transparent'}], {duration:620, delay:ms*.75, easing:'ease-out'}); });
}
/* a short ember streak along the way a piece travelled */
function dbStreak(el, a, b, ms){
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy); if(len < 60) return;
  const s = document.createElement('i'); s.className = 'db-streak'; s.setAttribute('aria-hidden', 'true');
  Object.assign(s.style, {left:a[0] + 'px', top:a[1] + 'px', width:len + 'px', transform:`rotate(${Math.atan2(dy, dx)}rad)`});
  el.appendChild(s);
  s.animate([{clipPath:'inset(0 100% 0 0)', opacity:.9}, {clipPath:'inset(0 0 0 0)', opacity:.9, offset:.55}, {clipPath:'inset(0 0 0 100%)', opacity:0}], {duration:ms + 260, easing:'ease-out', fill:'forwards'}).onfinish = ()=> s.remove();
}
function dbBump(box){
  if(!box || dsReduce()) return;
  box.querySelectorAll('dd').forEach((d, i)=>{
    const key = d.dataset.c || d.previousElementSibling && d.previousElementSibling.textContent || String(i);
    const v = d.textContent; box._db = box._db || {};
    if(box._db[key]!==undefined && box._db[key]!==v) d.animate([{transform:'scale(1)', color:'inherit'}, {transform:'scale(1.3)', color:'var(--ref)', offset:.3}, {transform:'scale(1)'}], {duration:520, easing:'ease-out'});
    box._db[key] = v;
  });
}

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
const DB_MACHINES = {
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
const DB_RIGS = new Set();
function dbMachine(host, which, o={}){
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
function dbHero(o){
  return `<header class="db-hero"><div class="db-hero-t"><p class="al-eye">${esc(o.kick)}</p><h1>${esc(o.title)}</h1><p class="ds-lede">${esc(o.lede)}</p>
      <p class="db-facts">${o.facts.map(([n, w])=> `<span><b class="tnum">${esc(n)}</b>${esc(w)}</span>`).join('')}</p>
      <div class="db-prog"><span class="db-prog-t"><b class="tnum">${o.done}</b> of ${o.all} lessons watched to the end</span><span class="ds-bar"><i style="width:${Math.round(100*o.done/Math.max(1, o.all))}%"></i></span></div>
      ${o.next ? `<button type="button" class="btn-ink ds-cont" ${o.next.attr}>${esc(o.next.text)} ${DS_ICON.next}</button>` : ''}</div>
    <div class="db-hero-m" id="${o.id}"></div></header>`;
}
/* a lesson tile: its own simulation, frozen at a real step of a real run, as the picture */
function dbThumb(el, draw){
  el.innerHTML = `<div class="db-thumb-in" aria-hidden="true" inert>${draw}</div>`;
}

lrBundleDone("dbfx");
