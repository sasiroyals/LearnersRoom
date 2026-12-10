/* 41-nosql-0-kit.js: the scene kit and simulation registry for the NoSQL module.

   A simulation is data plus two functions:
     NQ_SIMS[id] = {
       title, engine:'doc'|'redis'|'ddb'|'dist'|'vector'|'graph'|'ts'|'calc',   which model computes it (see NQ_ENGINES)
       controls:[{k, type:'seg'|'range'|'text'|'select', label, opts|min|max|step, def, fmt}],
       run(p)  -> {steps:[{note, view, why?, log?:[[cmd, out]], metrics?:[[label, value, tone]], kind?}]}
       draw(view, p) -> the stage's HTML for one step
     }
   run() does the real work with the engines in 40-nosql-*.js and records a step for every moment worth seeing;
   draw() turns one step into a picture. Pieces carry data-k so the player glides them between steps, machines carry
   data-node so messages (ember packets) can travel between them. */
import { esc } from './00-core.js';
import { dsReduce } from './20k-kit.js';
export const NQ_SIMS = {};
/* what computes each simulation, said plainly on the stage */
export const NQ_ENGINES = {
  doc:{name:'Document engine', real:'Runs your queries on Learners Room\'s document engine, which follows MongoDB\'s documented query semantics and is tested against an independent implementation (mingo). It is not a MongoDB server.'},
  redis:{name:'Redis model', real:'Runs your commands on a Redis model whose replies are tested against a real Redis 7 server. Memory sizes are simplified (a fixed overhead per key). It is not a Redis server.'},
  ddb:{name:'DynamoDB model', real:'Runs your requests on a DynamoDB model that follows AWS\'s documented key, expression, index and capacity rules, tested against moto (an AWS emulator). Which partition an item lands on is this model\'s own hash. It is not DynamoDB.'},
  dist:{name:'Cluster model', real:'A deterministic model of machines, messages and failures. Tokens use Cassandra\'s real Murmur3 hash; network delays are stated assumptions. The same settings always replay the same way.'},
  vector:{name:'Vector maths', real:'Real distance calculations, exact search and real HNSW and IVF indexes on the points shown. The small vectors are built by hand so you can read every number; real embedding models output hundreds of numbers.'},
  graph:{name:'Graph model', real:'A real property graph and real traversals on the people and edges shown. Counts are edges actually followed.'},
  ts:{name:'Time-series model', real:'Real bucketing, downsampling and encoding on a seeded series of readings.'},
  calc:{name:'Capacity model', real:'Arithmetic from stated assumptions (shown below the stage). Not a benchmark.'},
};
export const nqEsc = s => esc(String(s));
export const nqPct = (x, W)=> (100*x/W).toFixed(3) + '%';

/* ---------- machines on a stage (positions in stage units; the stage scales with its box) ---------- */
/* kind: client | app | node | db | cache | shard | coord ; st: up | down | hot | busy | ok | bad | dim | cur */
export function nqMachine(m, W, H){
  const cls = ['nq-m', 'k-' + (m.kind || 'node'), ...(m.st ? String(m.st).split(' ').map(s=> 'st-' + s) : [])].join(' ');
  return `<div class="${cls}" data-node="${nqEsc(m.id)}" data-k="m-${nqEsc(m.id)}" style="left:${nqPct(m.x, W)};top:${nqPct(m.y, H)};${m.w ? `--mw:${m.w};` : ''}">
    <div class="nq-mh"><span class="nq-mi" aria-hidden="true">${NQ_GLYPH[m.kind || 'node'] || ''}</span><b>${nqEsc(m.title || m.id)}</b>${m.tag ? `<em>${nqEsc(m.tag)}</em>` : ''}</div>
    ${m.body ? `<div class="nq-mb">${m.body}</div>` : ''}${m.sub ? `<div class="nq-ms">${m.sub}</div>` : ''}</div>`;
}
export const NQ_GLYPH = {
  client:'<svg viewBox="0 0 20 20"><rect x="3" y="4" width="14" height="10" rx="1.5"/><path d="M7 17h6M10 14v3"/></svg>',
  app:'<svg viewBox="0 0 20 20"><rect x="3" y="3" width="14" height="14" rx="2"/><path d="M7 8l-2 2 2 2M13 8l2 2-2 2"/></svg>',
  node:'<svg viewBox="0 0 20 20"><ellipse cx="10" cy="5" rx="6" ry="2.2"/><path d="M4 5v10c0 1.2 2.7 2.2 6 2.2s6-1 6-2.2V5M4 10c0 1.2 2.7 2.2 6 2.2s6-1 6-2.2"/></svg>',
  db:'<svg viewBox="0 0 20 20"><ellipse cx="10" cy="5" rx="6" ry="2.2"/><path d="M4 5v10c0 1.2 2.7 2.2 6 2.2s6-1 6-2.2V5M4 10c0 1.2 2.7 2.2 6 2.2s6-1 6-2.2"/></svg>',
  cache:'<svg viewBox="0 0 20 20"><path d="M11 2L4 11h5l-1 7 7-9h-5z"/></svg>',
  coord:'<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="3"/><path d="M10 2v4M10 14v4M2 10h4M14 10h4"/></svg>',
  shard:'<svg viewBox="0 0 20 20"><rect x="3" y="3" width="6" height="6" rx="1"/><rect x="11" y="3" width="6" height="6" rx="1"/><rect x="3" y="11" width="6" height="6" rx="1"/><rect x="11" y="11" width="6" height="6" rx="1"/></svg>',
};
/* wires between machines: [[a, b, cls]] drawn under the machines */
export function nqWires(ms, links, W, H){
  const at = {}; ms.forEach(m=> at[m.id] = m);
  return `<svg class="nq-wires" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${links.map(([a, b, c])=>{ const A = at[a], B = at[b]; if(!A || !B) return ''; return `<line class="${c || ''}" x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}"/>`; }).join('')}</svg>`;
}
export function nqStage(W, H, ms, links, extra){
  return `<div class="nq-sc" style="--W:${W};--H:${H}" data-w="${W}" data-h="${H}">${nqWires(ms, links || [], W, H)}${ms.map(m=> nqMachine(m, W, H)).join('')}${extra || ''}</div>`;
}

/* ---------- small pictures that go inside machines or on their own ---------- */
/* a document drawn as nested boxes; `hi` lists dotted paths to highlight */
export function nqDocCard(doc, o={}){
  const hi = new Set(o.hi || []), dim = o.dim;
  const val = (v, path, d)=>{
    if(v===null) return '<span class="nq-null">null</span>';
    if(v instanceof Date) return `<span class="nq-date">${nqEsc(v.toISOString().slice(0, 10))}</span>`;
    if(v && v.$oid) return `<span class="nq-oid" title="ObjectId('${v.$oid}')">…${nqEsc(v.$oid.slice(-6))}</span>`;
    if(Array.isArray(v)){ if(v.length && v.every(x=> x===null || typeof x!=='object')) return `<span class="nq-arr">[${v.map(x=> val(x, path, d + 1)).join(', ')}]</span>`;
      return `<div class="nq-sub nq-arrb">${v.map((x, i)=> `<div class="nq-fld${hi.has(path + '.' + i) ? ' hi' : ''}"><span class="nq-k">${i}</span>${val(x, path + '.' + i, d + 1)}</div>`).join('')}</div>`; }
    if(typeof v==='object') return `<div class="nq-sub">${Object.entries(v).map(([k, x])=> fld(k, x, path ? path + '.' + k : k, d + 1)).join('')}</div>`;
    if(typeof v==='string') return `<span class="nq-str">"${nqEsc(v.length > 26 ? v.slice(0, 25) + '…' : v)}"</span>`;
    if(typeof v==='boolean') return `<span class="nq-bool">${v}</span>`;
    return `<span class="nq-num">${nqEsc(v)}</span>`;
  };
  const fld = (k, v, path, d)=> `<div class="nq-fld${hi.has(path) ? ' hi' : ''}${o.newPaths && o.newPaths.includes(path) ? ' new' : ''}"><span class="nq-k">${nqEsc(k)}</span>${val(v, path, d)}</div>`;
  return `<div class="nq-doc${o.cls ? ' ' + o.cls : ''}${dim ? ' dim' : ''}"${o.k ? ` data-k="${nqEsc(o.k)}"` : ''}>${o.title ? `<div class="nq-doc-t">${nqEsc(o.title)}</div>` : ''}${Object.entries(doc).filter(([k])=> !(o.hideId && k==='_id')).map(([k, v])=> fld(k, v, k, 0)).join('')}</div>`;
}
/* a compact table of rows: cols = [[key, label]], rows = [{…, _k, _c}] */
export function nqTable(cols, rows, o={}){
  return `<table class="nq-tab${o.cls ? ' ' + o.cls : ''}">${o.cap ? `<caption>${o.cap}</caption>` : ''}<thead><tr>${cols.map(([, t])=> `<th scope="col">${nqEsc(t)}</th>`).join('')}</tr></thead>
    <tbody>${rows.map(r=> `<tr${r._k ? ` data-k="${nqEsc(r._k)}"` : ''} class="${r._c || ''}">${cols.map(([k])=> `<td>${r[k]===undefined ? '<span class="nq-null">–</span>' : nqEsc(r[k])}</td>`).join('')}</tr>`).join('')}${!rows.length ? `<tr><td colspan="${cols.length}" class="nq-empty">${o.empty || 'no rows'}</td></tr>` : ''}</tbody></table>`;
}
/* a bar per thing: [{label, v, max, tone, k}] */
export function nqBars(items, o={}){
  const max = o.max || Math.max(1, ...items.map(x=> x.v));
  return `<div class="nq-bars${o.cls ? ' ' + o.cls : ''}">${items.map(x=> `<div class="nq-bar${x.tone ? ' t-' + x.tone : ''}"${x.k ? ` data-k="${nqEsc(x.k)}"` : ''}><span class="nq-bl">${x.label}</span><span class="nq-bt"><i style="width:${Math.min(100, 100*x.v/max).toFixed(2)}%"></i>${o.limit ? `<b class="nq-lim" style="left:${Math.min(100, 100*o.limit/max).toFixed(2)}%"></b>` : ''}</span><span class="nq-bv tnum">${x.show!=null ? x.show : x.v}</span></div>`).join('')}</div>`;
}
export const nqChip = (t, tone)=> `<span class="nq-chip${tone ? ' t-' + tone : ''}">${t}</span>`;
export const nqFmt = n => typeof n==='number' ? (Math.abs(n) >= 1000 ? n.toLocaleString('en-US', {maximumFractionDigits:0}) : String(Math.round(n*100)/100)) : String(n);

/* ---------- messages: ember packets that travel between machines after a step is drawn ---------- */
export function nqPackets(el, msgs, ms){
  if(!msgs || !msgs.length || dsReduce()) return;
  const sc = el.querySelector('.nq-sc'); if(!sc) return;
  const box = sc.getBoundingClientRect(); if(!box.width) return;
  const pos = id => { const n = sc.querySelector(`[data-node="${CSS.escape(id)}"]`); if(!n) return null; const r = n.getBoundingClientRect(); return [r.left - box.left + r.width/2, r.top - box.top + r.height/2]; };
  msgs.forEach((m, i)=>{
    const a = pos(m.from), b = pos(m.to); if(!a || !b) return;
    const p = document.createElement('div'); p.className = 'nq-pk k-' + (m.kind || 'msg'); p.innerHTML = m.label ? `<span>${nqEsc(m.label)}</span>` : '';
    p.style.left = a[0] + 'px'; p.style.top = a[1] + 'px'; sc.appendChild(p);
    const lost = m.kind==='lost';
    const end = lost ? [a[0] + (b[0] - a[0])*.55, a[1] + (b[1] - a[1])*.55] : b;
    const dur = (ms || 900) * (m.slow || 1), delay = i*Math.min(140, 600/msgs.length);
    const anim = p.animate([{transform:'translate(-50%,-50%) scale(.6)', opacity:0}, {opacity:1, offset:.12}, {transform:`translate(calc(-50% + ${end[0] - a[0]}px), calc(-50% + ${end[1] - a[1]}px)) scale(1)`, opacity: lost ? 0 : 1, offset:.92}, {transform:`translate(calc(-50% + ${end[0] - a[0]}px), calc(-50% + ${end[1] - a[1]}px)) scale(${lost ? 1.6 : .4})`, opacity:0}], {duration:dur, delay, easing:'cubic-bezier(.45,0,.25,1)', fill:'both'});
    /* the machine a message reaches gives a small jolt as it arrives; a lost one never arrives */
    anim.onfinish = ()=>{ p.remove(); if(lost) return; const t = sc.querySelector(`[data-node="${CSS.escape(m.to)}"]`); if(t) t.animate([{boxShadow:'0 0 0 0 var(--ref-soft)'}, {boxShadow:'0 0 0 7px var(--ref-soft)', offset:.4}, {boxShadow:'var(--shadow-sm)'}], {duration:480, easing:'ease-out'}); };
  });
}

/* ---------- input parsing helpers shared by the simulations ---------- */
export function nqTry(f, fallback){ try{ return f(); }catch(e){ return fallback===undefined ? {err:e.message} : fallback; } }
