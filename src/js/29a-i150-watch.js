/* 29a-i150-watch.js: the live simulation on every Important 150 problem page: Visualize My Code (the learner's own
   code) and the Watch it run step of Understand Optimal (our solution).

   Nothing here is hand-animated. The Python judge (Pyodide in the worker from 29-i150.js) runs the code with
   sys.settrace (harness.py, trace) and records each line of solution.py that runs: the line, the call stack and the
   variables of the running function. This file turns those steps into the picture: lists and strings as cells with
   their index variables as pointers, grids, dicts as tables, sets as chips, linked lists as chains, trees as trees and
   objects (design problems) by their fields. The sentence under the picture is worked out from what really changed
   between two steps. The counters are counted from the same steps, and "How the work grows" runs every test with a
   line counter (harness.py, measure). You can watch your own code or the reference solution, on any test or on your
   own input. */
const IW_STEPS_MS = 10000;      // time limit for recording one run
const IW_MEASURE_MS = 20000;    // time limit for counting the work on every test
const IW_IDX = /^(i|j|k|l|r|lo|hi|low|high|left|right|mid|start|end|slow|fast|read|write|idx|index|pos|head|tail|p|q|p1|p2|i1|i2|a|b|x|y|col|row|top|bottom|first|last|cur|w|best_i)$/;
const IW_RC = [['r', 'c'], ['row', 'col'], ['i', 'j'], ['nr', 'nc'], ['x', 'y'], ['y', 'x']];
const iw = { tok:0, src:null, test:0, custom:null, run:null, P:null, form:false, pid:null };

/* ---------- values ---------- */
const IW_NODE = {ln:1, tn:1, rn:1, xn:1, gn:1, qn:1};
const iwIsNode = v => !!(v && typeof v==='object' && IW_NODE[v._]);
/* a heap entry is [val, next] (list), [val, left, right] (tree) or {k, v, ...} for the other node kinds */
const iwNV = x => Array.isArray(x) ? x[0] : x.k==='q' ? (x.leaf ? {_:'repr', v:'leaf ' + iwFmt(x.v)} : {_:'repr', v:'split'}) : x.v;
const iwScalar = v => v===null || typeof v!=='object' || v._==='num';
function iwFmt(v, h, n=0){
  if(v===null) return 'None';
  if(v===true) return 'True'; if(v===false) return 'False';
  if(typeof v==='number') return String(v);
  if(typeof v==='string') return `'${v}'`;
  if(v._==='num') return v.v==='inf' ? 'inf' : v.v==='-inf' ? '-inf' : v.v;
  if(IW_NODE[v._]){ const x = h && h[v.id]; return x ? `node ${iwFmt(iwNV(x))}` : 'a node'; }
  if(v._==='more') return '…';
  if(v._==='repr') return v.v;
  if(v._==='obj') return v.cls;
  const more = v.n > v.v.length ? ', …' : '';
  if(n > 1) return v._==='dict' || v._==='counter' ? '{…}' : v._==='set' ? '{…}' : '[…]';
  if(v._==='tuple') return '(' + v.v.map(x=> iwFmt(x, h, n + 1)).join(', ') + (v.v.length===1 ? ',' : '') + more + ')';
  if(v._==='list' || v._==='deque') return '[' + v.v.map(x=> iwFmt(x, h, n + 1)).join(', ') + more + ']';
  if(v._==='set') return v.n ? '{' + v.v.map(x=> iwFmt(x, h, n + 1)).join(', ') + more + '}' : 'set()';
  if(v._==='dict' || v._==='counter') return '{' + v.v.map(([k, x])=> iwFmt(k, h, n + 1) + ': ' + iwFmt(x, h, n + 1)).join(', ') + more + '}';
  return '?';
}
const iwShort = (v, h, max=40)=>{ const s = iwFmt(v, h); return s.length > max ? s.slice(0, max - 1) + '…' : s; };
const iwSame = (a, b)=> JSON.stringify(a)===JSON.stringify(b);
const iwKey = k => JSON.stringify(k);

/* ---------- what changed between two steps, in words ---------- */
function iwDiffVal(name, a, b, ha, hb, out){
  if(out.length > 4) return;
  if(iwSame(a, b) && !(iwIsNode(b) && ha && hb && !iwSame(ha[b.id], hb[b.id]))) return;
  if(a===undefined){ out.push(`<code>${esc(name)} = ${esc(iwShort(b, hb))}</code>`); return; }
  if(iwScalar(a) || iwScalar(b) || a._!==b._){
    if(iwIsNode(a) && iwIsNode(b) && a.id===b.id) return;
    out.push(`<code>${esc(name)}</code> ${esc(iwShort(a, ha, 24))} → <b>${esc(iwShort(b, hb, 24))}</b>`); return; }
  if(iwIsNode(b)){ out.push(`<code>${esc(name)}</code> moves to ${esc(iwFmt(b, hb))}`); return; }
  if(b._==='obj'){ Object.keys(b.v).forEach(k=> iwDiffVal(name + '.' + k, a.v[k], b.v[k], ha, hb, out)); return; }
  if(b._==='list' || b._==='deque' || b._==='tuple'){
    const A = a.v, B = b.v;
    if(b.n===a.n + 1 && iwSame(A, B.slice(0, A.length))) out.push(`<code>${esc(name)}</code> gets <b>${esc(iwShort(B[B.length - 1], hb, 24))}</b> at the end`);
    else if(b.n===a.n + 1 && iwSame(A, B.slice(1))) out.push(`<code>${esc(name)}</code> gets <b>${esc(iwShort(B[0], hb, 24))}</b> at the front`);
    else if(b.n===a.n - 1 && iwSame(B, A.slice(0, B.length)) && a.n <= A.length) out.push(`<code>${esc(name)}</code> loses <b>${esc(iwShort(A[A.length - 1], ha, 24))}</b> from the end`);
    else if(b.n===a.n - 1 && iwSame(B, A.slice(1))) out.push(`<code>${esc(name)}</code> loses <b>${esc(iwShort(A[0], ha, 24))}</b> from the front`);
    else if(b.n===a.n){ const ch = []; B.forEach((x, i)=>{ if(!iwSame(x, A[i])) ch.push(i); });
      if(ch.length && ch.length <= 2) ch.forEach(i=> out.push(`<code>${esc(name)}[${i}]</code> ${esc(iwShort(A[i], ha, 20))} → <b>${esc(iwShort(B[i], hb, 20))}</b>`));
      else if(ch.length) out.push(`<code>${esc(name)}</code> changes in ${ch.length} places`); }
    else out.push(`<code>${esc(name)}</code> now has ${b.n} item${b.n===1 ? '' : 's'}`);
    return; }
  if(b._==='dict' || b._==='counter'){
    const ma = new Map(a.v.map(([k, x])=> [iwKey(k), x]));
    const mb = new Map(b.v.map(([k, x])=> [iwKey(k), x]));
    const ks = b.v.filter(([k])=> !ma.has(iwKey(k))), cs = b.v.filter(([k, x])=> ma.has(iwKey(k)) && !iwSame(ma.get(iwKey(k)), x)), gone = a.v.filter(([k])=> !mb.has(iwKey(k)));
    ks.slice(0, 2).forEach(([k, x])=> out.push(`<code>${esc(name)}[${esc(iwFmt(k, hb))}] = ${esc(iwShort(x, hb, 24))}</code> is added`));
    cs.slice(0, 2).forEach(([k, x])=> out.push(`<code>${esc(name)}[${esc(iwFmt(k, hb))}]</code> ${esc(iwShort(ma.get(iwKey(k)), ha, 20))} → <b>${esc(iwShort(x, hb, 20))}</b>`));
    gone.slice(0, 2).forEach(([k])=> out.push(`<code>${esc(name)}[${esc(iwFmt(k, ha))}]</code> is removed`));
    return; }
  if(b._==='set'){
    const sa = new Set(a.v.map(iwKey)), sb = new Set(b.v.map(iwKey));
    const add = b.v.filter(x=> !sa.has(iwKey(x))), rm = a.v.filter(x=> !sb.has(iwKey(x)));
    if(add.length) out.push(`<code>${esc(name)}</code> gets ${add.slice(0, 3).map(x=> `<b>${esc(iwShort(x, hb, 16))}</b>`).join(', ')}`);
    if(rm.length) out.push(`<code>${esc(name)}</code> loses ${rm.slice(0, 3).map(x=> `<b>${esc(iwShort(x, ha, 16))}</b>`).join(', ')}`);
  }
}
/* node links that changed, like "node 1 now points to None" */
function iwDiffHeap(ha, hb, out){
  if(!ha || !hb) return;
  Object.keys(hb).forEach(id=>{ const a = ha[id], b = hb[id]; if(!a || iwSame(a, b) || out.length > 4) return;
    const nm = x=> x==null ? 'None' : hb[x] ? 'node ' + iwFmt(iwNV(hb[x])) : 'a node';
    if(!Array.isArray(b)){ const me = `node ${esc(iwFmt(iwNV(b)))}`;
      [['n', 'next'], ['r', b.k==='r' ? 'random' : 'right'], ['l', 'left']].forEach(([f, word])=>{ if(f in b && a[f]!==b[f]) out.push(`${me}'s <code>${word}</code> → <b>${esc(nm(b[f]))}</b>`); });
      if(b.e && !iwSame(a.e, b.e)) out.push(`${me} now has ${b.e.length} neighbour${b.e.length===1 ? '' : 's'}`);
      if(b.c && !iwSame(a.c, b.c)) out.push(`${me} gets its four parts`);
      if(!iwSame(a.v, b.v) || a.leaf!==b.leaf) out.push(`a node becomes <b>${esc(iwFmt(iwNV(b)))}</b>`);
      return; }
    if(b.length===2 && a[1]!==b[1]) out.push(`node ${esc(iwFmt(b[0]))}'s <code>next</code> → <b>${esc(nm(b[1]))}</b>`);
    if(b.length===3){ if(a[1]!==b[1]) out.push(`node ${esc(iwFmt(b[0]))}'s <code>left</code> → <b>${esc(nm(b[1]))}</b>`); if(a[2]!==b[2]) out.push(`node ${esc(iwFmt(b[0]))}'s <code>right</code> → <b>${esc(nm(b[2]))}</b>`); }
    if(a[0]!==b[0] && !iwSame(a[0], b[0])) out.push(`a node's value ${esc(iwFmt(a[0]))} → <b>${esc(iwFmt(b[0]))}</b>`);
  });
}
const iwIndent = t => (t.match(/^\s*/) || [''])[0].length;
function iwBranch(lines, from, to){
  const t = (lines[from - 1] || '').trim(), deeper = to > from && iwIndent(lines[to - 1] || '') > iwIndent(lines[from - 1] || '');
  if(/^(if|elif)\b/.test(t)) return deeper ? 'The condition is <b>true</b>, so its block runs.' : 'The condition is <b>false</b>, so its block is skipped.';
  if(/^while\b/.test(t)) return deeper ? 'The loop condition is <b>true</b>: one more pass.' : 'The loop condition is <b>false</b>: the loop ends.';
  if(/^for\b/.test(t)) return deeper ? '' : 'Nothing is left to loop over: the loop ends.';
  if(/^else\b/.test(t)) return '';
  return '';
}
function iwSay(R, i, lines){
  const S = R.steps, s = S[i], pv = S[i - 1];
  const args = v => Object.keys(v).filter(k=> k!=='self').map(k=> `${k}=${iwShort(v[k], s.h, 22)}`).join(', ');
  if(s.e==='call'){
    const back = s.st.length > 1 ? ` <code>${esc(s.st[s.st.length - 2])}</code> waits for it; the stack is ${s.st.length} calls deep.` : '';
    return `Call <code>${esc(s.fn)}(${esc(args(s.v))})</code>.${back}`;
  }
  if(s.e==='return'){
    const last = i===S.length - 1;
    return `<code>${esc(s.fn)}</code> returns <b>${esc(iwShort(s.r, s.h, 60))}</b>` + (s.st.length > 1 ? ` to <code>${esc(s.st[s.st.length - 2])}</code>.` : '.') + (last ? '' : '');
  }
  if(!pv) return `Start on line ${s.l}.`;
  if(pv.e==='call' && pv.fn===s.fn) return `<code>${esc(s.fn)}</code> starts on line ${s.l}.`;
  if(pv.e==='return'){ return `Back in <code>${esc(s.fn)}</code>: the call to <code>${esc(pv.fn)}</code> gave <b>${esc(iwShort(pv.r, pv.h, 40))}</b>.`; }
  const out = [];
  if(pv.fn===s.fn && pv.st.length===s.st.length){
    const ks = Object.keys(s.v); ks.forEach(k=> iwDiffVal(k, pv.v[k], s.v[k], pv.h, s.h, out));
    iwDiffHeap(pv.h, s.h, out);
  }
  const code = (lines[pv.l - 1] || '').trim();
  const head = `Line ${pv.l} <code>${esc(code.length > 50 ? code.slice(0, 48) + '…' : code)}</code>`;
  if(out.length) return `${head} ran. Now ${out.slice(0, 4).join('; ')}.`;
  const br = iwBranch(lines, pv.l, s.l);
  return `${head} ran. ${br || 'No variable changed.'}`;
}

/* ---------- the picture ---------- */
function iwPtrs(v, len){
  const o = {};
  Object.keys(v).forEach(k=>{ const x = v[k]; if(typeof x==='number' && Number.isInteger(x) && IW_IDX.test(k) && x >= 0 && x < len) alPtr(o, x, k); });
  return o;
}
function iwCells(name, x, s, pv){
  const was = pv && pv.v && iwPath(pv.v, name), ptr = iwPtrs(s.v, x.v.length), cls = {}, seen = {};
  const old = was && was._===x._ ? was.v : null;
  x.v.forEach((y, i)=>{ if(old && (i >= old.length || !iwSame(old[i], y))) alAdd(cls, i, 'win'); if(ptr[i]) alAdd(cls, i, 'cur'); });
  const keys = x.v.map(y=>{ const k = iwFmt(y, s.h); seen[k] = (seen[k] || 0) + 1; return esc(name + ':' + k + ':' + seen[k]); });
  const wide = x.v.some(y=> iwFmt(y, s.h).length > 3);
  const body = x.v.length ? alCells(x.v, {cls, ptr, fmt: y=> iwShort(y, s.h, 14), keys, small: x.v.length > 14, label:`${name}: ${iwShort(x, s.h, 200)}`}) : '<p class="iw-empty">empty</p>';
  return `<div class="iw-cells${wide ? ' wide' : ''}">${body}${x.n > x.v.length ? `<p class="iw-more">… and ${x.n - x.v.length} more</p>` : ''}</div>`;
}
function iwStr(name, x, s){
  const ch = [...x], ptr = iwPtrs(s.v, ch.length), cls = {};
  Object.keys(ptr).forEach(i=> alAdd(cls, i, 'cur'));
  return `<div class="iw-cells">${alCells(ch, {cls, ptr, small: ch.length > 14, fmt: c=> c===' ' ? '␣' : c, label:`${name}: '${x}'`})}</div>`;
}
function iwGrid(name, x, s, pv){
  const rows = x.v, was = pv && iwPath(pv.v, name), mark = {};
  IW_RC.forEach(([a, b])=>{ const r = s.v[a], c = s.v[b]; if(Number.isInteger(r) && Number.isInteger(c) && r >= 0 && c >= 0 && r < rows.length && rows[r] && c < rows[r].v.length) mark[r + ',' + c] = a + ',' + b; });
  const cols = Math.max(...rows.map(r=> r.v.length), 1);
  const ri = Number.isInteger(s.v.i) && !Object.values(mark).length ? s.v.i : -1;
  return `<div class="iw-grid" style="--cols:${cols}" role="img" aria-label="${esc(name)}: a grid of ${rows.length} rows and ${cols} columns">${rows.map((r, i)=> r.v.map((y, j)=>{
    const o = was && was.v && was.v[i] && was.v[i].v, ch = o && !iwSame(o[j], y), m = mark[i + ',' + j];
    return `<span class="iw-g${ch ? ' chg' : ''}${m ? ' on' : ''}${i===ri ? ' row' : ''}" title="${esc(name)}[${i}][${j}]">${esc(typeof y==='string' ? y.slice(0, 5) : iwShort(y, s.h, 6))}${m ? `<i>${esc(m.replace(',', ', '))}</i>` : ''}</span>`; }).join('')).join('')}</div>${x.n > rows.length ? `<p class="iw-more">… and ${x.n - rows.length} more rows</p>` : ''}`;
}
/* a dict of dicts is a trie: one circle per dict, the key on the way in, green where a word ends ("$" key) */
function iwDictRefs(v, out={}, pre=''){
  Object.keys(v).forEach(k=>{ const x = v[k]; if(x && x._==='dict' && x.id) (out[x.id] = out[x.id] || []).push(pre + k); if(x && x._==='obj') iwDictRefs(x.v, out, pre + k + '.'); });
  return out;
}
function iwTrie(name, x, s){
  const refs = iwDictRefs(s.v), nodes = [], edges = [], st = {}; let leaf = 0, maxD = 0, k = 0;
  const walk = (d, key, depth)=>{
    const id = 'd' + (k++), kids = [], end = d.v && d.v.some(([kk])=> kk==='$');
    maxD = Math.max(maxD, depth);
    if(d.v && nodes.length < 80) d.v.forEach(([kk, y])=>{ if(kk!=='$' && y && y._==='dict') kids.push(walk(y, kk, depth + 1)); });
    const x0 = kids.length ? (kids[0].x + kids[kids.length - 1].x)/2 : 24 + (leaf++)*40;
    const me = {id, x:x0, y: 24 + depth*52, t: key, sub: d.id && refs[d.id] && depth ? refs[d.id].filter(r=> r!==name).join(' ') : ''};
    nodes.push(me); kids.forEach(c=> edges.push([id, c.id, refs[c.did] ? 'on' : '']));
    if(end) st[id] = 'done'; if(d.id && refs[d.id] && refs[d.id].some(r=> r!==name)) st[id] = (st[id] ? st[id] + ' ' : '') + 'active';
    me.did = d.id; return me;
  };
  walk(x, '·', 0);
  const W = Math.max(leaf*40 + 8, 200), dx = (W - leaf*40 - 8)/2; nodes.forEach(n=> n.x += dx);
  return alTreeSvg(nodes, edges, st, {w: W, h: (maxD + 1)*52 + 28, max: W, r: 14, label:`${name}: a trie of ${nodes.length} nodes`}) + '<p class="iw-more">Green: a word ends here.</p>';
}
function iwMap(name, x, s, pv){
  if(x.v.some(([k, y])=> y && y._==='dict')) return iwTrie(name, x, s);
  const was = pv && iwPath(pv.v, name), old = was && was.v ? new Map(was.v.map(([k, y])=> [iwKey(k), y])) : null;
  if(!x.v.length) return '<p class="iw-empty">empty</p>';
  return `<div class="al-map"><table><thead><tr><th>key</th><th>value</th></tr></thead><tbody>${x.v.map(([k, y])=>{ const kk = iwKey(k), cl = old ? !old.has(kk) ? 'new' : !iwSame(old.get(kk), y) ? 'hit' : '' : '';
    return `<tr class="${cl}"><td>${esc(iwShort(k, s.h, 24))}</td><td>${esc(iwShort(y, s.h, 32))}</td></tr>`; }).join('')}</tbody></table>${x.n > x.v.length ? `<p class="iw-more">… and ${x.n - x.v.length} more</p>` : ''}</div>`;
}
function iwSet(name, x, s, pv){
  const was = pv && iwPath(pv.v, name), old = was && was.v ? new Set(was.v.map(iwKey)) : null;
  return x.v.length ? `<div class="iw-set">${x.v.map(y=> `<b class="${old && !old.has(iwKey(y)) ? 'new' : ''}" data-k="${esc(name + ':' + iwKey(y))}">${esc(iwShort(y, s.h, 16))}</b>`).join('')}${x.n > x.v.length ? `<span class="iw-more">… and ${x.n - x.v.length} more</span>` : ''}</div>` : '<p class="iw-empty">empty</p>';
}
function iwPath(v, name){ const [a, ...rest] = name.split('.'); let x = v[a]; for(const part of rest) x = x && x._==='obj' ? x.v[part] : undefined; return x; }

/* linked lists: one chain per start; variables that point at a node are written under it */
function iwChains(refs, h){
  const inDeg = {}; Object.keys(h).forEach(id=>{ const n = h[id]; if(n.length===2 && n[1]!=null) inDeg[n[1]] = (inDeg[n[1]] || 0) + 1; });
  const order = [], drawn = new Set(), labels = {};
  refs.forEach(([nm, id])=> (labels[id] = labels[id] || []).push(nm));
  const starts = [...refs.map(r=> r[1]).filter(id=> !inDeg[id]), ...Object.keys(h).map(Number).filter(id=> !inDeg[id] && h[id].length===2), ...refs.map(r=> r[1])];
  starts.forEach(id=>{ if(drawn.has(id) || !h[id]) return; const ch = []; let cur = id, end = 'none';
    while(cur!=null){ if(drawn.has(cur)){ end = cur; break; } if(!h[cur]){ end = 'more'; break; } drawn.add(cur); ch.push(cur); cur = h[cur][1]; }
    order.push({ch, end}); });
  const lab = id=> `<span class="al-p">${(labels[id] || []).map(p=> `<i>${esc(p)}</i>`).join('')}</span>`;
  return order.map(({ch, end})=> `<div class="al-ll" role="img" aria-label="Linked list ${ch.map(id=> iwFmt(h[id][0])).join(' to ')}">${ch.map((id, k)=> `<div class="al-node${labels[id] ? ' cur' : ''}" data-k="n${id}"><span class="al-v">${esc(iwShort(h[id][0], h, 6))}</span>${lab(id)}</div><div class="al-ar">→</div>`).join('')}${
    end==='none' ? '<div class="al-none">None</div>' : end==='more' ? '<div class="al-none">…</div>' : `<div class="al-none">node ${esc(iwFmt(h[end][0]))}${ch.includes(end) ? ' (a cycle)' : ''}</div>`}</div>`).join('');
}
function iwTrees(refs, h){
  const kids = new Set(); Object.values(h).forEach(n=>{ if(n.length===3){ if(n[1]!=null) kids.add(n[1]); if(n[2]!=null) kids.add(n[2]); } });
  const labels = {}; refs.forEach(([nm, id])=> (labels[id] = labels[id] || []).push(nm));
  const roots = [...new Set([...Object.keys(h).map(Number).filter(id=> h[id].length===3 && !kids.has(id)), ...refs.map(r=> r[1])])];
  const done = new Set();
  return roots.map(root=>{
    if(done.has(root) || !h[root]) return '';
    const nodes = [], edges = []; let x = 0, maxD = 0;
    const walk = (id, d)=>{ if(id==null || !h[id] || done.has(id) || nodes.length > 63) return null; done.add(id); const n = h[id];
      const l = walk(n[1], d + 1); const me = {id, x: 28 + (x++)*44, y: 26 + d*58, t: iwShort(n[0], h, 4), sub:(labels[id] || []).join(' ')}; nodes.push(me); maxD = Math.max(maxD, d);
      const r = walk(n[2], d + 1); if(l!=null) edges.push([id, l, labels[l] ? 'on' : '']); if(r!=null) edges.push([id, r, labels[r] ? 'on' : '']); return id; };
    walk(root, 0);
    const st = {}; nodes.forEach(n=>{ if(labels[n.id]) st[n.id] = 'active'; });
    const W = Math.max(x*44 + 12, 220), dx = (W - x*44 - 12)/2; nodes.forEach(n=> n.x += dx);
    return alTreeSvg(nodes, edges, st, {w: W, h: (maxD + 1)*58 + 24, max: W, label:'Binary tree'});
  }).join('');
}
const iwLabels = refs => { const l = {}; refs.forEach(([nm, id])=> (l[id] = l[id] || []).push(nm)); return l; };
/* lists whose nodes also hold a random pointer: each chain along next, and under every node where random points */
function iwRandList(refs, h){
  const ids = Object.keys(h).map(Number).filter(id=> h[id].k==='r'), inDeg = {}, labels = iwLabels(refs), drawn = new Set(), out = [];
  ids.forEach(id=>{ const n = h[id].n; if(n!=null) inDeg[n] = (inDeg[n] || 0) + 1; });
  [...ids.filter(id=> !inDeg[id]), ...refs.map(r=> r[1]), ...ids].forEach(id=>{ if(drawn.has(id) || !h[id]) return; const ch = []; let cur = id;
    while(cur!=null && h[cur] && !drawn.has(cur)){ drawn.add(cur); ch.push(cur); cur = h[cur].n; }
    const nm = x => x==null ? 'None' : h[x] ? iwShort(h[x].v, h, 5) : '…';
    out.push(`<div class="al-ll" role="img" aria-label="List ${ch.map(i=> iwFmt(h[i].v)).join(' to ')}">${ch.map(i=> `<div class="al-node${labels[i] ? ' cur' : ''}" data-k="n${i}"><span class="al-v">${esc(iwShort(h[i].v, h, 6))}</span><small class="iw-rnd">random → ${esc(nm(h[i].r))}</small><span class="al-p">${(labels[i] || []).map(p=> `<i>${esc(p)}</i>`).join('')}</span></div><div class="al-ar">→</div>`).join('')}<div class="al-none">${cur==null ? 'None' : '…'}</div></div>`); });
  return out.join('');
}
/* a binary tree whose nodes also point to the next node on their level: the tree, then each level read along next */
function iwNextTree(refs, h){
  const labels = iwLabels(refs), kids = new Set(), ids = Object.keys(h).map(Number).filter(id=> h[id].k==='x');
  ids.forEach(id=>{ const n = h[id]; if(n.l!=null) kids.add(n.l); if(n.r!=null) kids.add(n.r); });
  const done = new Set();
  return [...new Set([...ids.filter(id=> !kids.has(id)), ...refs.map(r=> r[1])])].map(root=>{
    if(done.has(root) || !h[root]) return '';
    const nodes = [], edges = [], levels = []; let x = 0, maxD = 0;
    const walk = (id, d)=>{ if(id==null || !h[id] || done.has(id) || nodes.length > 63) return null; done.add(id); const n = h[id];
      (levels[d] = levels[d] || []).push(id);
      const l = walk(n.l, d + 1); nodes.push({id, x: 28 + (x++)*44, y: 26 + d*58, t: iwShort(n.v, h, 4), sub:(labels[id] || []).join(' ')}); maxD = Math.max(maxD, d);
      const r = walk(n.r, d + 1); if(l!=null) edges.push([id, l, '']); if(r!=null) edges.push([id, r, '']); return id; };
    walk(root, 0);
    const st = {}; nodes.forEach(n=>{ if(labels[n.id]) st[n.id] = 'active'; });
    const W = Math.max(x*44 + 12, 220), dx = (W - x*44 - 12)/2; nodes.forEach(n=> n.x += dx);
    const rows = levels.map((lv, d)=>{ const seen = new Set(), ch = []; let cur = lv[0];
      while(cur!=null && h[cur] && !seen.has(cur) && ch.length < 64){ seen.add(cur); ch.push(cur); cur = h[cur].n; }
      const missing = lv.length - ch.filter(i=> lv.includes(i)).length;
      return `<li><span>level ${d}</span> ${ch.map(i=> `<b${labels[i] ? ' class="cur"' : ''}>${esc(iwShort(h[i].v, h, 5))}</b>`).join(' → ')} → ${cur==null ? 'None' : '…'}${missing ? ` <em>${missing} not linked yet</em>` : ''}</li>`; });
    return alTreeSvg(nodes, edges, st, {w: W, h: (maxD + 1)*58 + 24, max: W, label:'Binary tree with next links'}) + `<ol class="iw-lv">${rows.join('')}</ol>`;
  }).join('');
}
/* an undirected graph: nodes round a circle, an edge for every neighbour link; a copy is drawn as its own circle */
function iwGraph(refs, h){
  const labels = iwLabels(refs), ids = Object.keys(h).map(Number).filter(id=> h[id].k==='g'), comp = [], seen = new Set();
  [...refs.map(r=> r[1]), ...ids].forEach(s=>{ if(seen.has(s) || !h[s]) return; const c = [s]; seen.add(s);
    for(let i = 0; i < c.length; i++) (h[c[i]].e || []).forEach(m=>{ if(h[m] && !seen.has(m)){ seen.add(m); c.push(m); } }); comp.push(c); });
  return comp.slice(0, 4).map(c=>{
    c = c.slice(0, 40).sort((a, b)=> (+h[a].v || 0) - (+h[b].v || 0));
    const n = c.length, R = n < 2 ? 0 : Math.max(46, n*13), W = 2*R + 60, nodes = c.map((id, i)=>({id, x: W/2 + R*Math.sin(2*Math.PI*i/n), y: W/2 - R*Math.cos(2*Math.PI*i/n), t: iwShort(h[id].v, h, 4), sub:(labels[id] || []).join(' ')}));
    const inC = new Set(c), edges = [], key = new Set();
    c.forEach(a=> (h[a].e || []).forEach(b=>{ if(!inC.has(b)) return; const k = a < b ? a + '-' + b : b + '-' + a; if(key.has(k)) return; key.add(k); edges.push([a, b, labels[a] || labels[b] ? 'on' : '']); }));
    const st = {}; c.forEach(id=>{ if(labels[id]) st[id] = 'active'; });
    return alTreeSvg(nodes, edges, st, {w: W, h: W + 14, max: W, label:'Graph'});
  }).join('');
}
/* a quad tree drawn as the square it describes: a leaf fills its square with its value, an inner node splits it in four */
function iwQuad(refs, h){
  const labels = iwLabels(refs), ids = Object.keys(h).map(Number).filter(id=> h[id].k==='q'), kids = new Set();
  ids.forEach(id=> (h[id].c || []).forEach(c=>{ if(c!=null) kids.add(c); }));
  const box = (id, d)=>{ const n = h[id];
    if(id==null) return '<div class="iw-q none">·</div>';
    if(!n || d > 6) return '<div class="iw-q none">…</div>';
    const cur = labels[id] ? ' cur' : '', tip = labels[id] ? ` title="${esc(labels[id].join(' '))}"` : '';
    return n.leaf ? `<div class="iw-q leaf v${n.v ? 1 : 0}${cur}"${tip}><b>${n.v ? 1 : 0}</b></div>` : `<div class="iw-q split${cur}"${tip}>${(n.c || []).map(c=> box(c, d + 1)).join('')}</div>`; };
  return [...new Set([...ids.filter(id=> !kids.has(id)), ...refs.map(r=> r[1])])].slice(0, 3).map(r=> `<div class="iw-qt" role="img" aria-label="Quad tree">${box(r, 0)}</div>`).join('');
}
function iwDraw(s, pv){
  const blocks = [], scal = [], v = s.v, h = s.h || {};
  const R = {ln:[], tn:[], rn:[], xn:[], gn:[], qn:[]}, lref = R.ln, tref = R.tn;
  const block = (name, x)=>{
    if(iwIsNode(x)){ R[x._].push([name, x.id]); return; }
    if(iwScalar(x)){ scal.push([name, x]); return; }
    if(x._==='obj'){ Object.keys(x.v).forEach(k=> block(name + '.' + k, x.v[k])); return; }
    if(x._==='more' || x._==='repr'){ scal.push([name, x]); return; }
    let body = '';
    if(x._==='list' || x._==='tuple' || x._==='deque'){
      const grid = x.v.length && x.v.every(r=> r && r._==='list' && r.v.every(iwScalar)) && x.v.some(r=> r.v.length > 1);
      const nodes = x.v.length && x.v.every(y=> y===null || iwIsNode(y));
      if(nodes){ x.v.forEach((y, i)=>{ if(y) R[y._].push([`${name}[${i}]`, y.id]); }); return; }
      body = grid ? iwGrid(name, x, s, pv) : iwCells(name, x, s, pv);
    }
    else if(x._==='dict' || x._==='counter') body = iwMap(name, x, s, pv);
    else if(x._==='set') body = iwSet(name, x, s, pv);
    blocks.push(`<figure class="iw-b"><figcaption><code>${esc(name)}</code><span>${esc(x._==='counter' ? 'Counter' : x._==='deque' ? 'deque' : x._)}${x.n!=null ? ' · ' + x.n : ''}</span></figcaption>${body}</figure>`);
  };
  Object.keys(v).forEach(k=>{ const x = v[k]; if(typeof x==='string' && x.length > 1 && x.length <= 48) blocks.push(`<figure class="iw-b"><figcaption><code>${esc(k)}</code><span>str · ${x.length}</span></figcaption>${iwStr(k, x, s)}</figure>`); else block(k, x); });
  const hv = Object.values(h), kind = k => hv.some(n=> n.k===k);
  if(R.gn.length || kind('g')) blocks.unshift(`<figure class="iw-b"><figcaption><span>Graph</span></figcaption>${iwGraph(R.gn, h)}</figure>`);
  if(R.qn.length || kind('q')) blocks.unshift(`<figure class="iw-b"><figcaption><span>Quad tree</span></figcaption>${iwQuad(R.qn, h)}</figure>`);
  if(R.xn.length || kind('x')) blocks.unshift(`<figure class="iw-b"><figcaption><span>Tree with next links</span></figcaption>${iwNextTree(R.xn, h)}</figure>`);
  if(R.rn.length || kind('r')) blocks.unshift(`<figure class="iw-b"><figcaption><span>List with random links</span></figcaption>${iwRandList(R.rn, h)}</figure>`);
  if(lref.length || hv.some(n=> n.length===2)) blocks.unshift(`<figure class="iw-b"><figcaption><span>Linked list</span></figcaption>${iwChains(lref, h)}</figure>`);
  if(tref.length || hv.some(n=> n.length===3)) blocks.unshift(`<figure class="iw-b"><figcaption><span>Tree</span></figcaption>${iwTrees(tref, h)}</figure>`);
  const sc = scal.length ? `<div class="iw-sc">${scal.map(([k, x])=>{ const was = pv && pv.fn===s.fn ? iwPath(pv.v, k) : undefined, ch = pv && pv.fn===s.fn && !iwSame(was, x);
    return `<span class="${ch ? 'chg' : ''}"><code>${esc(k)}</code><b>${esc(iwShort(x, h, 18))}</b></span>`; }).join('')}</div>` : '';
  const ret = s.e==='return' ? `<p class="iw-ret">returns <b>${esc(iwShort(s.r, h, 60))}</b></p>` : '';
  return sc + blocks.join('') + ret || '<p class="iw-empty">No variables yet.</p>';
}

/* ---------- the panel ---------- */
function iwCanSeeSolution(p){ return ivCanSee(p); }
function iwArgs(p){
  if(iw.custom) return iw.custom;
  const [a, w] = ivSplit(p.tests[Math.min(iw.test, p.tests.length - 1)]);
  return {args:a, expect:w};
}
/* src 'mine': the learner's own code (Visualize My Code); 'ref': our solution (Understand Optimal). One or the other,
   never swapped behind the learner's back. */
function iwPanel(p, host, src){
  if(iw.pid!==p.id){ iw.pid = p.id; iw.test = 0; iw.custom = null; iw.run = null; iw.form = false; }
  if(iw.src!==src){ iw.src = src; iw.run = null; }
  const fields = p.kind==='design' ? [['calls', 'Calls'], ['args', 'Arguments']] : p.params.map(n=> [n, n]);
  const cur = iwArgs(p), vals = p.kind==='design' ? [cur.args[0], cur.args[1]] : cur.args;
  const R = iv.res[p.id], failed = src==='mine' && R && !R.own && R.lg==='py' ? new Set(R.results.filter(x=> !x.ok).map(x=> x.i)) : new Set();
  host.innerHTML = `<div class="iw">
    <div class="iw-bar">
      <div class="iw-tests" role="radiogroup" aria-label="Input">${p.tests.map((t, i)=> `<button type="button" role="radio" data-t="${i}" aria-checked="${!iw.custom && iw.test===i}"${failed.has(i) ? ' class="no" title="Your code failed this test"' : ''}>${failed.has(i) ? '<span aria-hidden="true">✗ </span>' : ''}Test ${i + 1}${failed.has(i) ? '<span class="sr-only"> (failed)</span>' : ''}</button>`).join('')}<button type="button" role="radio" data-t="own" aria-checked="${!!iw.custom}" aria-expanded="${iw.form}">${DS_ICON.edit}Your input</button></div>
    </div>
    <form class="iw-form" ${iw.form ? '' : 'hidden'}><p class="ds-note">Each value is written as JSON, like <code>[2, 7, 11]</code>, <code>"text"</code> or <code>[[1, 0], [0, 1]]</code>. Keep it small: every step is drawn.</p>${fields.map(([k, t], i)=> `<label class="al-f"><span>${esc(t)}</span><input name="${esc(k)}" value="${esc(JSON.stringify(vals[i]))}" autocomplete="off" spellcheck="false"></label>`).join('')}
      <div class="al-fbtn"><button type="submit" class="btn-ink sm">Watch with this input</button></div><p class="al-err" role="alert" hidden></p></form>
    <div id="iw-player"></div>
    ${src==='mine' ? `<details class="ds-card iw-cost" id="iw-costd"><summary><span class="ds-kick">Count my code's work on every test</span></summary><div id="iw-cost"></div></details>` : ''}
  </div>`;
  host.querySelectorAll('[data-t]').forEach(b=> b.onclick = ()=>{
    if(b.dataset.t==='own'){ iw.form = !iw.form; iwPanel(p, host, src); if(iw.form) host.querySelector('.iw-form input').focus(); return; }
    iw.test = +b.dataset.t; iw.custom = null; iw.form = false; iwPanel(p, host, src); });
  const f = host.querySelector('.iw-form');
  f.onsubmit = async e=>{ e.preventDefault();
    const got = ivReadForm(p, f); if(!got) return;
    const err = f.querySelector('.al-err');
    if(JSON.stringify(got).length > 4000){ err.textContent = 'That input is too big to watch step by step. Keep it under about 4,000 characters; Solve can run bigger inputs.'; err.hidden = false; return; }
    /* the expected answer comes from our solution, so the end of the run can say whether the code got it right */
    let expect = null;
    try{ const r = await ivJudge(p, p.py, [{args:got}]), r0 = r.results && r.results[0]; if(r0 && !r0.err) expect = JSON.parse(r0.got); else if(r0 && r0.err){ err.textContent = 'This input breaks the problem\'s rules (our solution stops with ' + r0.err.replace(/ \(line \d+\)$/, '') + '). Check the rules in the problem panel.'; err.hidden = false; return; } }catch(x){}
    iw.custom = {args:got, expect}; iw.form = false; iwPanel(p, host, src); };
  const cd = host.querySelector('#iw-costd'); if(cd) cd.ontoggle = ()=>{ if(cd.open && !cd.dataset.done){ cd.dataset.done = 1; iwCost(p, host.querySelector('#iw-cost'), ivMine(p, 'py'), iw.run, 'mine'); } };
  iwRecord(p, host);
}
async function iwRecord(p, host){
  const ph = host.querySelector('#iw-player'), code = iw.src==='ref' ? p.py : ivMine(p, 'py');
  const {args, expect} = iwArgs(p), key = JSON.stringify([iw.src, code, args]), tok = ++iw.tok;
  if(iw.P){ iw.P.kill(); iw.P = null; }
  if(iw.run && iw.run.key===key){ iwPlay(p, ph, iw.run, code); return; }
  ph.innerHTML = `<p class="iw-wait"><span class="ix-spin" aria-hidden="true"></span>${ivJ.w ? 'Running the code line by line…' : 'Starting Python in your browser. The first time downloads about 12 MB, then it stays ready.'} <button type="button" class="link-btn inline" id="iw-stop">Stop</button></p>`;
  const sb = ph.querySelector('#iw-stop'); if(sb) sb.onclick = ()=> ivStop();
  let R;
  try{ R = await ivAsk({type:'trace', code, spec: JSON.stringify(p.spec), args: JSON.stringify(args), expect: JSON.stringify(expect===undefined ? null : expect)}, IW_STEPS_MS); }
  catch(e){ ph.innerHTML = `<p class="iw-wait bad">${esc(e.message)}</p>`; return; }
  if(!host.isConnected || tok!==iw.tok) return;
  if(R.cancelled){ ph.innerHTML = `<p class="iw-wait">Stopped. <button type="button" class="link-btn inline" id="iw-again">Run it again</button></p>`; ph.querySelector('#iw-again').onclick = ()=> iwRecord(p, host); return; }
  R.key = key; R.args = args; R.expect = expect; R.src = iw.src;
  iw.run = R; iwPlay(p, ph, R, code);
}
/* o.compact: stage above code, for two players side by side; o.own: the caller keeps the player (not the page's) */
function iwPlay(p, ph, R, code, o={}){
  if(R.limit){ ph.innerHTML = `<p class="iw-wait bad">The code ran for more than ${IW_STEPS_MS/1000} seconds, so it was stopped. Is there a loop that never ends?</p>`; return; }
  if(R.load){ ph.innerHTML = `<p class="iw-wait bad">The code did not load: ${esc(R.load)}</p>`; return; }
  const lines = code.replace(/\n$/, '').split('\n'), S = R.steps;
  if(!S.length){ ph.innerHTML = `<p class="iw-wait bad">${R.err ? esc(R.err) : 'No line of the code ran.'}</p>`; return; }
  const empty = R.src==='mine' && !R.err && (code.trim()===p.start_py.trim() || S.filter(s=> s.e==='line').length <= 1);
  const P = { i:0, play:false, speed:1, timer:0, alive:true, host:ph };
  ph.innerHTML = `${empty ? `<p class="ds-note iw-hint">Your function does no work yet, so there is little to watch. Write some code in the Code tab${iwCanSeeSolution(p) ? ', or watch the solution' : ''}.</p>` : ''}<div class="ds-ws${o.compact ? ' compact iw-two' : dsCodeHidden() ? ' noside' : ''}">
    <section class="ds-stage" aria-label="Your code running, line by line">
      <div class="ds-stage-top"><span class="ds-inp">${esc(p.kind==='design' ? R.args[0].join(', ') : p.params.map((n, i)=> `${n} = ${JSON.stringify(R.args[i])}`).join('   ·   ')).slice(0, 160)}</span><span class="spacer"></span><span class="ds-chip" title="Lines of code run so far, counted as the code runs"><span>Lines run</span><b class="tnum" data-c="lines">0</b></span>${o.compact ? '' : `<button type="button" class="ds-tb" data-a="side" aria-pressed="${!dsCodeHidden()}" title="Show or hide the code and variables panel">${DS_ICON.code}<span>Code panel</span></button><button type="button" class="ds-tb" data-a="full" aria-label="Full screen" title="Full screen">${DS_ICON.full}</button>`}</div>
      <div class="al-canvas ds-canvas iw-canvas"></div>
      <div class="ds-say"><div aria-live="polite" class="ds-said"><p class="ds-what"></p><p class="ds-ev iw-stack" aria-label="Call stack"></p></div><button type="button" class="btn-ink ds-next" data-a="next"></button></div>
      <div class="ds-ctl" role="group" aria-label="Playback">
        <button type="button" class="al-b" data-a="first" aria-label="First step" title="First step (Home)">${DS_ICON.first}</button>
        <button type="button" class="al-b" data-a="back" aria-label="Step back" title="Step back (←)">${DS_ICON.prev}</button>
        <button type="button" class="al-b al-play" data-a="play" aria-label="Play" title="Play or pause (Space)"></button>
        <button type="button" class="al-b" data-a="fwd" aria-label="Step forward" title="Step forward (→)">${DS_ICON.next}</button>
        <button type="button" class="al-b" data-a="last" aria-label="Last step" title="Last step (End)">${DS_ICON.last}</button>
        <input type="range" class="al-scrub" min="0" max="${S.length - 1}" value="0" aria-label="Jump to step">
        <span class="al-count tnum"></span>
        <div class="al-speed" role="radiogroup" aria-label="Speed">${[.5, 1, 2, 4].map(x=> `<button type="button" role="radio" data-sp="${x}" aria-checked="${x===1}">${x}×</button>`).join('')}</div>
      </div>
      <div class="iw-end" hidden></div>
    </section>
    <aside class="ds-side">
      <section class="al-panel ds-codep" aria-label="Code"><div class="al-ph"><span>${o.name || (R.src==='ref' ? 'Our solution' : 'Your code')} · Python</span><span class="iw-hits-k">runs per line</span></div><pre class="al-code ds-code">${lines.map((t, j)=> `<div class="ln" data-ln="${j + 1}"><span class="n">${j + 1}</span><span>${dsHl(t, 'py') || ' '}</span><span class="iw-hit tnum"></span></div>`).join('')}</pre></section>
      <section class="al-panel" aria-label="State"><div class="al-ph"><span>Variables</span><span class="iw-fn"></span></div><dl class="al-vars ds-vars"></dl>
        <div class="al-ph ds-cph"><span>Counted as it runs</span></div><dl class="ds-ctr"><div><dt>Lines run</dt><dd class="tnum" data-c="lines">0</dd></div><div><dt>Function calls</dt><dd class="tnum" data-c="calls">0</dd></div><div><dt>Call stack depth</dt><dd class="tnum" data-c="depth">0</dd></div></dl></section>
    </aside></div>`;
  const q = s => ph.querySelector(s);
  /* counts up to each step, from the steps themselves */
  /* a step shows the moment before its line runs, so "run so far" counts the lines of the steps before it */
  const cum = []; { let ln = 0, cl = 0; S.forEach(s=>{ if(s.e==='call') cl++; cum.push({lines:ln, calls:cl, depth:s.st.length}); if(s.e==='line') ln++; }); }
  const hits = i=>{ const o = {}; for(let k = 0; k < i; k++) if(S[k].e==='line') o[S[k].l] = (o[S[k].l] || 0) + 1; return o; };
  P.stop = ()=>{ clearTimeout(P.timer); P.play = false; P.sync(); };
  P.kill = ()=>{ clearTimeout(P.timer); P.play = false; P.alive = false; };
  P.sync = ()=>{ const b = q('[data-a="play"]'); if(!b) return; b.innerHTML = P.play ? DS_ICON.pause : DS_ICON.play; b.setAttribute('aria-label', P.play ? 'Pause' : 'Play'); };
  P.go = i=>{
    if(!P.alive) return;
    P.i = Math.max(0, Math.min(S.length - 1, i));
    const s = S[P.i], pv = S[P.i - 1], last = P.i===S.length - 1;
    dsMorph(q('.iw-canvas'), iwDraw(s, pv && pv.fn===s.fn ? pv : null));
    q('.ds-what').innerHTML = iwSay(R, P.i, lines);
    q('.iw-stack').innerHTML = s.st.length > 1 ? s.st.map((f, k)=> `<code>${k ? '→ ' : ''}${esc(f)}</code>`).join('') : '';
    const pre = q('.ds-code'), H = hits(P.i);
    pre.querySelectorAll('.ln').forEach(l=>{ const n = +l.dataset.ln, on = n===s.l; l.classList.toggle('active', on); if(on) l.setAttribute('aria-current', 'true'); else l.removeAttribute('aria-current');
      l.classList.toggle('err', last && !!R.err && R.line===n); l.querySelector('.iw-hit').textContent = H[n] ? '×' + H[n] : ''; });
    const a = pre.querySelector('.ln.active'); if(a){ const t = a.offsetTop - pre.offsetTop; if(t < pre.scrollTop || t > pre.scrollTop + pre.clientHeight - 24) pre.scrollTop = t - 40; }
    const vv = q('.ds-vars'), ks = Object.keys(s.v);
    q('.iw-fn').textContent = s.fn==='<module>' ? '' : 'in ' + s.fn;
    vv.innerHTML = ks.length ? ks.map(k=> `<div class="${pv && pv.fn===s.fn && !iwSame(pv.v[k], s.v[k]) ? 'chg' : ''}"><dt>${esc(k)}</dt><dd>${esc(iwShort(s.v[k], s.h, 60))}</dd></div>`).join('') : '<p class="al-none-v">No variables yet.</p>';
    const c = cum[P.i], c0 = cum[P.i - 1] || {lines:0, calls:0, depth:0};
    ph.querySelectorAll('[data-c]').forEach(d=>{ const k = d.dataset.c, before = d.textContent; d.textContent = c[k].toLocaleString('en-US');
      const row = d.closest('.ds-ctr > div'); if(row) row.classList.toggle('chg', c[k]!==c0[k]);
      if(d.closest('.ds-chip') && before!==d.textContent && !dsReduce()) d.animate([{transform:'translateY(-6px)', color:'var(--ref)'}, {transform:'none'}], {duration:360, easing:DS_EASE}); });
    const nb = q('.ds-next'), nx = S[P.i + 1], code = nx ? (lines[nx.l - 1] || '').trim() : '';
    nb.innerHTML = last ? `${DS_ICON.first}<span>Watch it again</span>` : nx.e==='call' ? `<span>Next: call</span><code>${esc(nx.fn)}</code>${DS_ICON.next}` : nx.e==='return' ? `<span>Next: return from</span><code>${esc(nx.fn)}</code>${DS_ICON.next}` : `<span>Next:</span><code>${esc(code.length > 46 ? code.slice(0, 44) + '…' : code)}</code>${DS_ICON.next}`;
    nb.title = last ? 'Back to the first step' : 'Run the next line (→)';
    const sc = q('.al-scrub'); sc.value = P.i;
    q('.al-count').textContent = `${P.i + 1} / ${S.length}${R.truncated ? '+' : ''}`;
    q('[data-a="first"]').disabled = q('[data-a="back"]').disabled = P.i===0;
    q('[data-a="fwd"]').disabled = q('[data-a="last"]').disabled = last;
    const end = q('.iw-end'); end.hidden = !last;
    if(last && !end.dataset.on){ end.dataset.on = 1; end.innerHTML = iwEnd(p, R, lines); end.querySelectorAll('[data-go]').forEach(b=> b.onclick = ()=> P.go(+b.dataset.go)); const ab = end.querySelector('[data-ask]'); if(ab) ab.onclick = ()=> ivAskAbout(p, {code, lg:'py', own: !!iw.custom, args:R.args}, {args: JSON.stringify(R.args), expect: JSON.stringify(R.expect), got: R.err ? '' : JSON.stringify(R.result), err: R.err || ''}, ab.dataset.ask); const cb = end.querySelector('[data-cmp]'); if(cb) cb.onclick = ()=> ivCompare(p); }
    if(!last) end.dataset.on = '';
  };
  P.act = a=>{
    if(a==='first'){ P.stop(); P.go(0); }
    else if(a==='back'){ P.stop(); P.go(P.i - 1); }
    else if(a==='fwd'){ P.stop(); P.go(P.i + 1); }
    else if(a==='next'){ P.stop(); P.go(P.i >= S.length - 1 ? 0 : P.i + 1); }
    else if(a==='last'){ P.stop(); P.go(S.length - 1); }
    else if(a==='play'){ if(P.play) return P.stop(); P.start(); }
    else if(a==='side'){ const hide = !dsCodeHidden(); store.set('lr.dsa.code', hide ? 'hide' : 'show'); q('.ds-ws').classList.toggle('noside', hide); q('[data-a="side"]').setAttribute('aria-pressed', !hide); }
    else if(a==='full'){ const el = q('.ds-ws'); if(document.fullscreenElement) document.exitFullscreen(); else if(el.requestFullscreen) el.requestFullscreen().catch(e=> console.warn('Full screen was refused:', e && e.message)); }
  };
  P.start = ()=>{
    if(P.i >= S.length - 1) P.go(0);
    P.play = true; P.sync();
    const tick = ()=>{ if(!P.play || !P.alive || !ph.isConnected) return; if(P.i >= S.length - 1){ P.stop(); return; } P.go(P.i + 1); P.timer = setTimeout(tick, 850/P.speed); };
    P.timer = setTimeout(tick, 850/P.speed);
  };
  ph.querySelectorAll('[data-a]').forEach(b=> b.onclick = ()=> P.act(b.dataset.a));
  ph.querySelectorAll('[data-sp]').forEach(b=> b.onclick = ()=>{ P.speed = +b.dataset.sp; ph.querySelectorAll('[data-sp]').forEach(x=> x.setAttribute('aria-checked', x===b)); });
  q('.al-scrub').oninput = e=>{ P.stop(); P.go(+e.target.value); };
  if(!o.own) iw.P = ds.player = P;
  P.go(0); P.sync();
  if(!dsReduce() && !empty && !o.still) P.start();
  return P;
}
function iwEnd(p, R, lines){
  const mine = R.src==='mine', res = R.err ? `<span class="bad">Error.</span> ${esc(R.err)}` : `${mine ? 'Your code returned' : 'Result'} <code>${esc(ivJson(R.result))}</code>`;
  const chk = R.err || R.expect==null ? (R.expect==null && !R.err ? ' <span class="ds-note">This input has no expected answer to check against.</span>' : '') : R.ok ? ` <span class="good">That is the expected answer.</span>` : ` <span class="bad">The expected answer is <code>${esc(ivJson(R.expect))}</code>.</span>`;
  const tr = R.truncated ? `<p class="ds-note">The first ${R.steps.length.toLocaleString('en-US')} steps are shown. The code went on to the end: ${R.counts.lines.toLocaleString('en-US')} lines and ${R.counts.calls.toLocaleString('en-US')} calls in all. A smaller input shows every step.</p>` : '';
  const why = mine && !R.ok && R.expect!=null ? iwWhy(p, R, lines) : null;
  const ask = mine && !R.ok && R.expect!=null ? ivAskName() : '';
  return `<p>${res}${chk}</p>${R.print ? `<pre class="iw-print">${esc(R.print)}</pre>` : ''}${tr}${why ? `<div class="iw-why">${why.html}</div>` : ''}
    ${ask || (mine && R.ok) ? `<div class="ds-links">${ask ? `<button type="button" class="btn sm" data-ask="${esc(why && why.step || '')}">${esc(ask)}</button>` : ''}${mine && R.ok && !ivTest() ? '<button type="button" class="btn sm" data-cmp>Compare with the optimal solution</button>' : ''}</div>` : ''}`;
}
/* where a wrong answer came from, read off the recorded steps: the line that returned it and the line that last
   changed the returned variable. Only what the trace shows; nothing is guessed. */
function iwWhy(p, R, lines){
  const S = R.steps, out = [];
  let step = '';
  if(R.err){
    const at = S.length - 1;
    out.push(`<p>The error happened on line ${R.line || S[at].l}, <code>${esc((lines[(R.line || S[at].l) - 1] || '').trim())}</code>. The last step shows the variables at that moment. <button type="button" class="link-btn inline" data-go="${at}">Go to that step</button></p>`);
    return {html: out.join(''), step: `step ${at + 1}: line ${R.line || S[at].l}`};
  }
  if(R.truncated || p.kind==='design') return null;
  if(Array.isArray(R.expect) && Array.isArray(R.result)){
    const n = Math.min(R.expect.length, R.result.length); let i = 0;
    while(i < n && JSON.stringify(R.expect[i])===JSON.stringify(R.result[i])) i++;
    if(i < n) out.push(`<p>The first wrong item is at index ${i}: <code>${esc(ivJson(R.result[i]))}</code> where <code>${esc(ivJson(R.expect[i]))}</code> was expected.</p>`);
    else if(R.expect.length!==R.result.length) out.push(`<p>The answer has ${R.result.length} item${R.result.length===1 ? '' : 's'}; ${R.expect.length} were expected.</p>`);
  }
  let ri = -1; for(let k = S.length - 1; k >= 0; k--) if(S[k].e==='return' && S[k].st.length===1){ ri = k; break; }
  if(ri < 0) return out.length ? {html: out.join(''), step} : null;
  const src = (lines[S[ri].l - 1] || '').trim(), m = src.match(/^return\s+([A-Za-z_]\w*)\s*$/);
  if(!m){ out.push(`<p>The answer was returned on line ${S[ri].l}, <code>${esc(src)}</code>. <button type="button" class="link-btn inline" data-go="${ri}">Go to that step</button></p>`); step = `step ${ri + 1}: return on line ${S[ri].l}`; return {html: out.join(''), step}; }
  const name = m[1], fn = S[ri].fn;
  let j = -1; for(let k = ri; k > 0; k--){ const a = S[k], b = S[k - 1]; if(a.st.length!==1 || a.fn!==fn || b.st.length!==1) continue; if(JSON.stringify(a.v[name])!==JSON.stringify(b.v[name])){ j = k; break; } }
  if(j > 0){ const L = S[j - 1].l;
    const loop = S.slice(0, j).filter(x=> x.e==='line' && x.l===L).length;
    out.push(`<p>Your function returned <code>${esc(name)}</code>. It was last changed by line ${L}, <code>${esc((lines[L - 1] || '').trim())}</code>${loop > 1 ? ` (the ${loop}${['th', 'st', 'nd', 'rd'][(loop % 100 > 10 && loop % 100 < 14) || loop % 10 > 3 ? 0 : loop % 10]} time that line ran)` : ''}, which set it to <code>${esc(iwShort(S[j].v[name], S[j].h, 60))}</code>. Was that the right moment to change it? <button type="button" class="link-btn inline" data-go="${j}">Go to that step</button></p>`);
    step = `step ${j + 1}: line ${L} set ${name} = ${iwShort(S[j].v[name], S[j].h, 40)}`;
  } else out.push(`<p>Your function returned <code>${esc(name)}</code>, which never changed after it was first set. <button type="button" class="link-btn inline" data-go="${ri}">Go to the return</button></p>`);
  return {html: out.join(''), step};
}

/* ---------- how the work grows: every test, counted ---------- */
async function iwCost(p, el, code, R, src){
  if(!el) return;
  el.innerHTML = `<span class="ds-kick">How the work grows</span><p class="iw-wait"><span class="ix-spin" aria-hidden="true"></span>Counting the lines run on all ${p.tests.length} tests…</p>`;
  let M;
  try{ M = await ivAsk({type:'measure', code, spec: JSON.stringify(p.spec), tests: JSON.stringify(p.tests)}, IW_MEASURE_MS); }
  catch(e){ el.innerHTML = `<span class="ds-kick">How the work grows</span><p class="bad">${esc(e.message)}</p>`; return; }
  if(!el.isConnected) return;
  if(M.limit || M.load){ el.innerHTML = `<span class="ds-kick">How the work grows</span><p class="bad">${M.limit ? 'Counting took too long and was stopped.' : 'The code did not load.'}</p>`; return; }
  const rows = M.rows.map((r, i)=> Object.assign({i}, r)), byN = [...rows].sort((a, b)=> a.n - b.n || a.lines - b.lines);
  const busy = R && R.perLine ? Object.entries(R.perLine).sort((a, b)=> b[1] - a[1])[0] : null;
  const lines = code.split('\n');
  const showSpace = src==='ref';
  el.innerHTML = `<span class="ds-kick">How the work grows</span>
    ${showSpace ? `<p class="ds-space"><b>Time</b> <code>${esc(p.time)}</code> · <b>Space</b> <code>${esc(p.space)}</code> <span class="ds-note">for the solution</span></p>` : ''}
    ${busy && R.n ? `<p>On this input (n = ${R.n.toLocaleString('en-US')}), the busiest line was line ${busy[0]}, <code>${esc((lines[busy[0] - 1] || '').trim())}</code>, which ran <b>${busy[1].toLocaleString('en-US')}</b> time${busy[1]==1 ? '' : 's'}: ${iwRatio(busy[1], R.n, p)}.${R.counts.depth > 1 ? ` The call stack went ${R.counts.depth} calls deep, and each waiting call keeps its own variables, which is extra memory.` : ''}</p>` : ''}
    ${iwChart(byN)}
    <table class="iw-tab"><thead><tr><th>Test</th><th>n${p.spec.size ? ' = ' + esc(p.spec.size.replace(/\*/g, '×')) : ''}</th><th>Lines run</th><th>Calls</th><th>Deepest stack</th><th>Lines ÷ n</th></tr></thead><tbody>${byN.map(r=> `<tr><td>${r.i + 1}${r.err ? ` <span class="bad">${esc(r.err)}</span>` : r.ok===false ? ' <span class="bad">wrong</span>' : ''}</td><td class="tnum">${r.n.toLocaleString('en-US')}</td><td class="tnum">${r.lines.toLocaleString('en-US')}</td><td class="tnum">${r.calls.toLocaleString('en-US')}</td><td class="tnum">${r.depth}</td><td class="tnum">${r.n ? (r.lines/r.n).toFixed(1) : '–'}</td></tr>`).join('')}</tbody></table>
    <p class="ds-note">n is the size of the input: ${p.spec.size ? `here <code>${esc(p.spec.size.replace(/\*/g, '×'))}</code>, the quantity the time bound is written in` : p.kind==='design' ? 'the number of calls' : 'the length of the longest list or string, the number of nodes, or the number when there is no list'}. Every number here was counted while ${src==='ref' ? 'our solution' : 'your code'} ran these tests in your browser. If lines ÷ n stays about the same as n grows, the work grows like n; if it grows in step with n, the work grows like n².</p>`;
}
/* what the count of the busiest line means, said only when the numbers show it */
function iwRatio(k, n, p){
  const r = k/n;
  if(p.kind==='design') return `${r.toFixed(1)} times per call`;
  if(r >= .8 && r <= 1.25) return `about once per item (${k} for ${n})`;
  const sq = /²|\^2|n \* n|n × n/.test(p.time), near = (a, b)=> Math.abs(a - b) <= Math.max(1, b*.1);
  if(sq && n > 3 && near(k, n*n)) return `about n × n times (${n} × ${n} = ${n*n})`;
  if(sq && n > 3 && near(k, n*(n - 1)/2)) return `about n × (n − 1) ÷ 2 times, once per pair (${n} × ${n - 1} ÷ 2 = ${n*(n - 1)/2})`;
  if(n > 7 && /log/.test(p.time) && k <= Math.ceil(Math.log2(n)) + 1) return `about log₂ n times (log₂ ${n} ≈ ${Math.log2(n).toFixed(1)}), because each pass halves what is left`;
  return `${r.toFixed(1)} times per item of the input`;
}
function iwChart(rows){
  const pts = rows.filter(r=> r.n > 0 && !r.err); if(pts.length < 2) return '';
  const W = 520, H = 160, L = 46, B = 26, mx = Math.max(...pts.map(r=> r.n)), my = Math.max(...pts.map(r=> r.lines), 1);
  const X = n => L + (n/mx)*(W - L - 14), Y = v => H - B - (v/my)*(H - B - 12);
  return `<svg class="iw-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Lines run against input size, one point per test"><line class="ax" x1="${L}" y1="${H - B}" x2="${W - 8}" y2="${H - B}"/><line class="ax" x1="${L}" y1="8" x2="${L}" y2="${H - B}"/>
    <text x="${L - 6}" y="${Y(my) + 4}" text-anchor="end">${my.toLocaleString('en-US')}</text><text x="${L - 6}" y="${H - B + 4}" text-anchor="end">0</text><text x="${W - 8}" y="${H - 6}" text-anchor="end">n = ${mx.toLocaleString('en-US')}</text><text x="${L}" y="${H - 6}">input size n →</text>
    <polyline class="ln" points="${pts.map(r=> `${X(r.n).toFixed(1)},${Y(r.lines).toFixed(1)}`).join(' ')}"/>${pts.map(r=> `<circle cx="${X(r.n).toFixed(1)}" cy="${Y(r.lines).toFixed(1)}" r="4"><title>Test ${r.i + 1}: n = ${r.n}, ${r.lines} lines</title></circle>`).join('')}</svg>`;
}

window.LR_I150.watch = { trace:(p, code, args, expect)=> ivAsk({type:'trace', code, spec: JSON.stringify(p.spec), args: JSON.stringify(args), expect: JSON.stringify(expect===undefined ? null : expect)}, IW_STEPS_MS), draw: iwDraw, say: iwSay, state: iw };
