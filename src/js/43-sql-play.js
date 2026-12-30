/* 43-sql-play.js: the SQL Playground (#/sql/play). A real PostgreSQL database in the learner's browser, kept in
   IndexedDB so it survives a reload. Each of the six practice datasets is its own schema; picking one sets the
   search_path, so `SELECT * FROM orders` finds the shop's orders.

   What the learner can do, all against the real engine: write and run any SQL (several statements at once), see
   each statement's rows or command result and how long it took, inspect the plan PostgreSQL chose with the real
   EXPLAIN ANALYZE numbers, draw the tables and their foreign keys, generate rows for a table, create indexes, run
   transactions (the header shows when one is open), compare two queries side by side, chart a result, reset a dataset
   and re-run anything from the history. */
import { $, esc, store } from './00-core.js';
import { routeSync } from './16-router.js';
import { DS_ICON } from './20k-kit.js';
import { sqlEnsureDataset, sqlErr, sqlExplain, sqlFmt, sqlPlanTotals, sqlPlayDb, sqlRunScript, sqlSplit } from './41-sql-db.js';
import { sq } from './42-sql-page.js';
import { SQL_DATASETS } from './gen/sql.SQL_DATASETS.js';
export const sp = { db:null, err:'', out:null, plan:null, cmp:false, view:'res', busy:false, hist:null, chart:false };
export const SP_SNIP = [
  ['Create a table', `CREATE TABLE wishlist (\n  customer_id integer NOT NULL REFERENCES customers(customer_id),\n  product_id  integer NOT NULL REFERENCES products(product_id),\n  added_on    date NOT NULL DEFAULT current_date,\n  PRIMARY KEY (customer_id, product_id)\n);`, 'shop'],
  ['Insert rows', `INSERT INTO wishlist (customer_id, product_id)\nVALUES (1, 8), (1, 16), (4, 6);\n\nSELECT * FROM wishlist;`, 'shop'],
  ['Add an index', `CREATE INDEX orders_customer_idx ON orders (customer_id);\n\nEXPLAIN ANALYZE\nSELECT * FROM orders WHERE customer_id = 8;`, 'shop'],
  ['Transaction', `BEGIN;\nUPDATE accounts SET balance = balance - 100 WHERE account_id = 101;\nUPDATE accounts SET balance = balance + 100 WHERE account_id = 102;\nSELECT account_id, balance FROM accounts WHERE account_id IN (101, 102);\n-- now run COMMIT; to keep it, or ROLLBACK; to undo both`, 'bank'],
];
export const SP_TYPES = {16:'boolean', 20:'bigint', 21:'smallint', 23:'integer', 25:'text', 700:'real', 701:'double', 1042:'char', 1043:'varchar', 1082:'date', 1083:'time', 1114:'timestamp', 1184:'timestamptz', 1186:'interval', 1700:'numeric', 114:'json', 3802:'jsonb', 2950:'uuid', 1009:'text[]', 1007:'integer[]', 19:'name', 26:'oid', 18:'char', 1005:'smallint[]'};
export const SP_NUM = new Set([20, 21, 23, 700, 701, 1700]);
export function spHist(){ if(!sp.hist){ try{ sp.hist = JSON.parse(store.get('lr.sql.hist') || '[]'); }catch(e){ sp.hist = []; } } return sp.hist; }
export function spEdKey(k){ return 'lr.sql.ed.' + sq.ds + (k ? '.' + k : ''); }
export function spStarter(){ const d = SQL_DATASETS.find(x=> x.id===sq.ds); return `-- ${d.name}: ${d.blurb}\n-- Press Run (Ctrl+Enter). Click a table on the left to look inside it.\nSELECT *\nFROM ${d.tables[0]}\nLIMIT 10;`; }
export function sqlPlayground(host){
  const d = SQL_DATASETS.find(x=> x.id===sq.ds) || SQL_DATASETS[0]; sq.ds = d.id; sp.schema = null;
  host.innerHTML = `<div class="sq-pg${sp.cmp ? ' cmp' : ''}">
    <aside class="sq-side" aria-label="Datasets and tables">
      <p class="sq-side-h">Practice databases</p>
      <div class="sq-dsl" role="tablist" aria-label="Dataset">${SQL_DATASETS.map(x=> `<button type="button" role="tab" data-spds="${x.id}" aria-selected="${x.id===d.id}"><b>${esc(x.title)}</b><span>${esc(x.name)}</span></button>`).join('')}</div>
      <p class="sq-side-h">Tables in <code>${d.id}</code></p>
      <div class="sq-tables" id="sp-tables"><p class="sq-muted">Starting PostgreSQL…</p></div>
      <button type="button" class="btn sm sq-reset" id="sp-reset" title="Drop this dataset's schema and build it again from the original rows">Reset ${esc(d.title.toLowerCase())} data</button>
    </aside>
    <section class="sq-main" aria-label="SQL editor">
      <div class="sq-bar">
        <button type="button" class="btn-ink sm" id="sp-run" title="Run (Ctrl+Enter). With text selected, only the selection runs.">${DS_ICON.play}<span>Run</span></button>
        <button type="button" class="btn sm" id="sp-plan" title="Show how PostgreSQL runs the statement under the cursor (EXPLAIN ANALYZE)">Explain</button>
        <button type="button" class="btn sm" id="sp-cmp" aria-pressed="${sp.cmp}" title="Write a second query and compare the two">Compare</button>
        <span class="sq-snips">${SP_SNIP.map(([t], i)=> `<button type="button" class="ds-tb" data-snip="${i}">${esc(t)}</button>`).join('')}<button type="button" class="ds-tb" id="sp-gen">Generate rows</button></span>
        <span class="spacer"></span><span class="sq-state" id="sp-state" aria-live="polite"></span>
      </div>
      <div class="sq-eds">
        <label class="sq-edw"><span class="sq-edl">${sp.cmp ? 'Query A' : 'SQL'}</span><textarea class="sq-ed" id="sp-ed" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="SQL to run">${esc(store.get(spEdKey()) || spStarter())}</textarea></label>
        ${sp.cmp ? `<label class="sq-edw"><span class="sq-edl">Query B</span><textarea class="sq-ed" id="sp-ed2" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Second query to compare">${esc(store.get(spEdKey('b')) || '')}</textarea></label>` : ''}
      </div>
      <div class="sq-gen" id="sp-genbox" hidden></div>
      <nav class="lr-strip sq-otabs" role="tablist" aria-label="Output">${[['res', 'Results'], ['plan', 'Plan'], ['er', 'Relationships'], ['hist', 'History']].map(([k, t])=> `<button type="button" role="tab" data-spv="${k}" aria-selected="${sp.view===k}">${t}</button>`).join('')}</nav>
      <div class="sq-out" id="sp-out" aria-live="polite"></div>
    </section></div>`;
  const ed = $('#sp-ed'), ed2 = $('#sp-ed2');
  ed.oninput = ()=> store.set(spEdKey(), ed.value);
  if(ed2) ed2.oninput = ()=> store.set(spEdKey('b'), ed2.value);
  [ed, ed2].filter(Boolean).forEach(t=> t.onkeydown = e=>{
    if((e.ctrlKey || e.metaKey) && e.key==='Enter'){ e.preventDefault(); spRun(); }
    else if(e.key==='Tab' && !e.shiftKey){ e.preventDefault(); const s = t.selectionStart; t.setRangeText('  ', s, t.selectionEnd, 'end'); t.dispatchEvent(new Event('input')); }
  });
  $('#sp-run').onclick = spRun;
  $('#sp-plan').onclick = ()=> spExplain();
  $('#sp-cmp').onclick = ()=>{ sp.cmp = !sp.cmp; sp.out = null; sqlPlayground(host); };
  $('#sp-reset').onclick = spReset;
  $('#sp-gen').onclick = spGenOpen;
  host.querySelectorAll('[data-snip]').forEach(b=> b.onclick = ()=>{ const [, text, ds] = SP_SNIP[+b.dataset.snip];
    if(ds!==sq.ds){ sq.ds = ds; store.set('lr.sql.ds', ds); routeSync(); sqlPlayground(host); }
    const t = $('#sp-ed'); t.value = text; store.set(spEdKey(), text); t.focus(); });
  host.querySelectorAll('[data-spds]').forEach(b=> b.onclick = ()=>{ sq.ds = b.dataset.spds; store.set('lr.sql.ds', sq.ds); sp.out = null; sp.plan = null; routeSync(); sqlPlayground(host); });
  host.querySelectorAll('[data-spv]').forEach(b=> b.onclick = ()=>{ sp.view = b.dataset.spv; host.querySelectorAll('[data-spv]').forEach(x=> x.setAttribute('aria-selected', x===b)); spShow(); });
  spShow();
  spBoot();
}
export async function spBoot(){
  spState('Starting PostgreSQL… the first visit downloads the database engine (about 16 MB).', 'wait');
  try{
    sp.db = await sqlPlayDb();
    await sp.db.exec(`SET search_path TO ${sq.ds}, public`);
    spState('', '');
    await spTables();
    if(sp.view==='er') spShow();
  }catch(e){ spState(e.message || String(e), 'err'); const t = $('#sp-tables'); if(t) t.innerHTML = `<p class="sq-err-t">${esc(e.message || e)}</p>`; }
}
export function spState(msg, kind){
  const el = $('#sp-state'); if(!el) return;
  const tx = sp.db && sp.db.isInTransaction && sp.db.isInTransaction();
  const store_ = sp.db && sp.db.lrMemoryOnly ? '<span class="sq-chip warn" title="This browser does not allow IndexedDB here, so tables last until the page closes">Not saved</span>' : '';
  el.innerHTML = msg ? `<span class="sq-chip ${kind}">${kind==='wait' ? '<i class="sq-spin" aria-hidden="true"></i>' : ''}${esc(msg)}</span>`
    : `${tx ? '<span class="sq-chip tx" title="Changes are not saved until you run COMMIT; ROLLBACK undoes them">Inside a transaction: COMMIT or ROLLBACK</span>' : ''}${store_}<span class="sq-chip ok"><i aria-hidden="true"></i>PostgreSQL ${sp.ver || ''}</span>`;
  if(sp.db && !sp.ver) sp.db.query('SHOW server_version').then(r=>{ sp.ver = String(r.rows[0].server_version).split(' ')[0]; if(!msg) spState('', ''); }).catch(()=>{});
}
/* the tables of the current dataset, with their columns, keys and row counts, read from the catalog */
export async function spSchema(){
  const db = sp.db, s = sq.ds;
  const cols = (await db.query(`SELECT c.relname AS t, a.attname AS col, format_type(a.atttypid, a.atttypmod) AS type, a.attnotnull AS nn, a.attnum AS n
    FROM pg_class c JOIN pg_namespace ns ON ns.oid = c.relnamespace JOIN pg_attribute a ON a.attrelid = c.oid
    WHERE ns.nspname = $1 AND c.relkind IN ('r','p') AND a.attnum > 0 AND NOT a.attisdropped ORDER BY c.relname, a.attnum`, [s])).rows;
  const cons = (await db.query(`SELECT c.relname AS t, k.contype AS kind, k.conname AS name, (SELECT array_agg(a.attname ORDER BY x.o) FROM unnest(k.conkey) WITH ORDINALITY x(n, o) JOIN pg_attribute a ON a.attrelid = k.conrelid AND a.attnum = x.n) AS cols,
      r.relname AS ref, (SELECT array_agg(a.attname ORDER BY x.o) FROM unnest(k.confkey) WITH ORDINALITY x(n, o) JOIN pg_attribute a ON a.attrelid = k.confrelid AND a.attnum = x.n) AS refcols
    FROM pg_constraint k JOIN pg_class c ON c.oid = k.conrelid JOIN pg_namespace ns ON ns.oid = c.relnamespace LEFT JOIN pg_class r ON r.oid = k.confrelid
    WHERE ns.nspname = $1 AND k.contype IN ('p','f','u') ORDER BY c.relname, k.conname`, [s])).rows;
  const idx = (await db.query(`SELECT t.relname AS t, i.relname AS name, pg_get_indexdef(i.oid) AS def FROM pg_index x JOIN pg_class i ON i.oid = x.indexrelid JOIN pg_class t ON t.oid = x.indrelid JOIN pg_namespace ns ON ns.oid = t.relnamespace WHERE ns.nspname = $1 ORDER BY 1, 2`, [s])).rows;
  const T = {};
  cols.forEach(r=>{ (T[r.t] = T[r.t] || {name:r.t, cols:[], pk:[], fk:[], uq:[], idx:[], rows:0}).cols.push({name:r.col, type:r.type, nn:r.nn}); });
  cons.forEach(k=>{ const t = T[k.t]; if(!t) return; if(k.kind==='p') t.pk = k.cols; else if(k.kind==='u') t.uq.push(k.cols); else t.fk.push({cols:k.cols, ref:k.ref, refcols:k.refcols, name:k.name}); });
  idx.forEach(i=>{ if(T[i.t]) T[i.t].idx.push(i); });
  for(const t of Object.values(T)) t.rows = (await db.query(`SELECT count(*)::int AS n FROM ${s}.${JSON.stringify(t.name)}`)).rows[0].n;
  return Object.values(T);
}
export async function spTables(){
  const box = $('#sp-tables'); if(!box || !sp.db) return;
  try{
    const now = await spSchema();
    if(!box.isConnected) return;   /* the page was drawn again meanwhile (another dataset): these are the last one's tables */
    sp.schema = now;
    spGenDraw();
    box.innerHTML = sp.schema.length ? sp.schema.map(t=> `<details class="sq-tbl"><summary><button type="button" class="link-btn" data-sptbl="${esc(t.name)}" title="SELECT * FROM ${esc(t.name)}">${esc(t.name)}</button><span class="tnum">${t.rows.toLocaleString('en-US')} rows</span></summary>
      <ul>${t.cols.map(c=>{ const pk = t.pk.includes(c.name), fk = t.fk.find(f=> f.cols.includes(c.name));
        return `<li><span class="sq-cn">${pk ? '<i class="sq-k pk" title="Primary key">PK</i>' : ''}${fk ? `<i class="sq-k fk" title="References ${esc(fk.ref)}">FK</i>` : ''}${esc(c.name)}</span><span class="sq-ct">${esc(c.type)}${c.nn && !pk ? '' : ''}</span></li>`; }).join('')}</ul>
      ${t.idx.length ? `<p class="sq-idx">${t.idx.length} index${t.idx.length > 1 ? 'es' : ''}: ${t.idx.map(i=> esc(i.name)).join(', ')}</p>` : ''}</details>`).join('')
      : '<p class="sq-muted">No tables. Reset the data to build them again.</p>';
    box.querySelectorAll('[data-sptbl]').forEach(b=> b.onclick = e=>{ e.preventDefault(); const t = $('#sp-ed'); t.value = `SELECT *\nFROM ${b.dataset.sptbl}\nLIMIT 20;`; store.set(spEdKey(), t.value); spRun(); });
  }catch(e){ box.innerHTML = `<p class="sq-err-t">${esc(e.message)}</p>`; }
}
export function spSelected(t){ return t.selectionEnd > t.selectionStart ? t.value.slice(t.selectionStart, t.selectionEnd) : t.value; }
export async function spRun(){
  if(sp.busy) return;
  if(!sp.db){ spState('The database is still starting. Try again in a moment.', 'wait'); return; }
  const t = $('#sp-ed'), t2 = $('#sp-ed2');
  const a = spSelected(t), off = t.selectionEnd > t.selectionStart ? t.selectionStart : 0;
  if(!a.trim()) return;
  sp.busy = true; $('#sp-run').disabled = true;
  try{
    await sp.db.exec(`SET search_path TO ${sq.ds}, public`);
    const ra = await sqlRunScript(sp.db, a);
    let rb = null;
    if(sp.cmp && t2 && t2.value.trim()) rb = await sqlRunScript(sp.db, t2.value);
    sp.out = {a:ra, b:rb, off};
    if(sp.cmp && rb) sp.cmpPlans = await spComparePlans(ra, rb);
    const h = spHist(); h.unshift({sql:a.trim(), ds:sq.ds, t:Date.now(), ok:!ra.some(r=> r.err)}); h.length = Math.min(h.length, 40); store.set('lr.sql.hist', JSON.stringify(h));
    if(sp.view!=='res' && sp.view!=='er'){ sp.view = 'res'; document.querySelectorAll('[data-spv]').forEach(x=> x.setAttribute('aria-selected', x.dataset.spv==='res')); }
    spShow();
    const bad = ra.find(r=> r.err); if(bad && bad.err.position){ const at = off + bad.at + bad.err.position - 1; t.focus(); t.setSelectionRange(at, Math.min(t.value.length, at + 1)); }
    if(ra.some(r=> /^(CREATE|DROP|ALTER|INSERT|UPDATE|DELETE|TRUNCATE|COMMIT|ROLLBACK|END)/.test(r.cmd || ''))) spTables();
  } finally { sp.busy = false; const b = $('#sp-run'); if(b) b.disabled = false; spState('', ''); }
}
/* for Compare: the plans of both queries' last SELECT, measured the same way */
export async function spComparePlans(ra, rb){
  const last = r=> [...r].reverse().find(x=> !x.err && /^(SELECT|WITH|TABLE|VALUES)$/.test(x.cmd));
  const qa = last(ra), qb = last(rb); if(!qa || !qb) return null;
  try{
    const [pa, pb] = [await sqlExplain(sp.db, qa.sql), await sqlExplain(sp.db, qb.sql)];
    return {a:sqlPlanTotals(pa), b:sqlPlanTotals(pb), same:spSameRows(qa, qb)};
  }catch(e){ return {err:e.message}; }
}
export function spSameRows(x, y){
  if(x.fields.length!==y.fields.length) return false;
  const k = r=> r.map(v=> sqlFmt(v)).join('\u0001'), a = x.rows.map(k).sort(), b = y.rows.map(k).sort();
  return a.length===b.length && a.every((v, i)=> v===b[i]);
}
/* the statement under the cursor, for Explain */
export function spCurrent(){
  const t = $('#sp-ed'); if(t.selectionEnd > t.selectionStart) return t.value.slice(t.selectionStart, t.selectionEnd);
  const parts = sqlSplit(t.value), at = t.selectionStart;
  return (parts.find(p=> at >= p.at && at <= p.at + p.sql.length + 1) || parts[parts.length - 1] || {sql:''}).sql;
}
export async function spExplain(){
  if(!sp.db) return;
  let s = spCurrent().replace(/^\s*explain\s*(\([^)]*\))?\s*(analyze\s+)?/i, '');
  if(!s.trim()) return;
  sp.view = 'plan'; document.querySelectorAll('[data-spv]').forEach(x=> x.setAttribute('aria-selected', x.dataset.spv==='plan'));
  try{ await sp.db.exec(`SET search_path TO ${sq.ds}, public`); sp.plan = {sql:s, p:await sqlExplain(sp.db, s)}; }
  catch(e){ sp.plan = {sql:s, err:sqlErr(e)}; }
  spShow();
}
export function spShow(){
  const o = $('#sp-out'); if(!o) return;
  if(sp.view==='res') o.innerHTML = spResults();
  else if(sp.view==='plan') o.innerHTML = sp.plan ? (sp.plan.err ? spErrBox(sp.plan.err, sp.plan.sql) : sqlPlanView(sp.plan.p, sp.plan.sql)) : '<p class="sq-muted sq-pad">Put the cursor in a query and press Explain. PostgreSQL runs it with EXPLAIN ANALYZE and you see each step it took, how many rows each step produced and how many 8 KB pages it read. A query that changes data is run inside a transaction and rolled back, so nothing changes.</p>';
  else if(sp.view==='er'){ o.innerHTML = '<div class="sq-er" id="sp-er"></div>'; if(sp.schema) sqlErDiagram($('#sp-er'), sp.schema); else o.innerHTML = '<p class="sq-muted sq-pad">Loading the tables…</p>'; }
  else o.innerHTML = spHistView();
  o.querySelectorAll('[data-hist]').forEach(b=> b.onclick = ()=>{ const h = spHist()[+b.dataset.hist]; if(h.ds!==sq.ds){ sq.ds = h.ds; store.set('lr.sql.ds', h.ds); routeSync(); sqlPlayground($('#sq-play')); } const t = $('#sp-ed'); t.value = h.sql; store.set(spEdKey(), h.sql); spRun(); });
  o.querySelectorAll('[data-chart]').forEach(b=> b.onclick = ()=>{ sp.chart = !sp.chart; spShow(); });
}
export function spErrBox(e, sql){
  return `<div class="sq-errbox" role="alert"><p class="sq-err-h">PostgreSQL said: ${esc(e.message)}</p>${e.detail ? `<p>${esc(e.detail)}</p>` : ''}${e.hint ? `<p><b>Hint</b> ${esc(e.hint)}</p>` : ''}${e.position && sql ? `<pre class="sq-caret">${esc(spCaret(sql, e.position))}</pre>` : ''}${e.code ? `<p class="sq-code-t">Error code ${esc(e.code)}</p>` : ''}</div>`;
}
export function spCaret(sql, pos){ const before = sql.slice(0, pos - 1), line = before.split('\n').length - 1, lines = sql.split('\n'), col = before.length - before.lastIndexOf('\n') - 1; return lines[line] + '\n' + ' '.repeat(Math.max(0, col)) + '^'; }
export function spResults(){
  if(!sp.out) return `<p class="sq-muted sq-pad">Results appear here. Every statement runs on PostgreSQL in this browser, and the tables you create are kept in this browser until you reset them.</p>`;
  const one = (list, label)=> `<div class="sq-res">${label ? `<p class="sq-res-l">${label}</p>` : ''}${list.map(r=> spOne(r)).join('')}</div>`;
  let h = '';
  if(sp.out.b){
    const c = sp.cmpPlans;
    h += c && !c.err ? `<div class="sq-cmp"><table class="sq-grid sq-cmpt"><thead><tr><th></th><th>Query A</th><th>Query B</th></tr></thead><tbody>
        <tr><th>Same rows</th><td colspan="2">${c.same ? 'Yes: both return exactly the same rows (order ignored)' : 'No: the results differ'}</td></tr>
        <tr><th>Execution time</th><td class="tnum">${c.a.ms.toFixed(3)} ms</td><td class="tnum">${c.b.ms.toFixed(3)} ms</td></tr>
        <tr><th>Pages read (8 KB)</th><td class="tnum">${c.a.pages}</td><td class="tnum">${c.b.pages}</td></tr>
        <tr><th>Rows thrown away by filters</th><td class="tnum">${c.a.removed}</td><td class="tnum">${c.b.removed}</td></tr>
        <tr><th>Planner's cost estimate</th><td class="tnum">${c.a.cost}</td><td class="tnum">${c.b.cost}</td></tr>
        <tr><th>Steps</th><td>${esc(c.a.nodes.join(' → '))}</td><td>${esc(c.b.nodes.join(' → '))}</td></tr></tbody></table>
        <p class="sq-muted">Measured with EXPLAIN (ANALYZE, BUFFERS) on the last query of each side. Times this small move a little from run to run; pages read do not.</p></div>` : c && c.err ? `<p class="sq-err-t">${esc(c.err)}</p>` : '';
    h += `<div class="sq-two">${one(sp.out.a, 'Query A')}${one(sp.out.b, 'Query B')}</div>`;
  } else h += one(sp.out.a);
  return h;
}
export function spOne(r){
  const head = `<p class="sq-res-h"><code>${esc(r.cmd || 'SQL')}</code><span class="tnum">${r.ms < 1 ? r.ms.toFixed(2) : r.ms.toFixed(1)} ms</span></p>`;
  if(r.err) return `<div class="sq-stmt bad">${head}${spErrBox(r.err, r.sql)}</div>`;
  if(r.fields.length){
    const N = r.rows.length, show = r.rows.slice(0, 500);
    const canChart = N > 1 && N <= 60 && r.fields.length >= 2 && !SP_NUM.has(r.fields[0].type) && r.fields.slice(1).some(f=> SP_NUM.has(f.type));
    const grid = `<div class="sq-gridw"><table class="sq-grid"><thead><tr>${r.fields.map(f=> `<th><span>${esc(f.name)}</span><small>${esc(SP_TYPES[f.type] || 'type ' + f.type)}</small></th>`).join('')}</tr></thead>
      <tbody>${show.map(row=> `<tr>${row.map((v, i)=>{ const s = sqlFmt(v); return s===null ? '<td class="null">NULL</td>' : `<td class="${SP_NUM.has(r.fields[i].type) ? 'num' : ''}">${esc(s)}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>`;
    return `<div class="sq-stmt">${head}<p class="sq-res-n">${N.toLocaleString('en-US')} row${N===1 ? '' : 's'}${N > 500 ? ', showing the first 500' : ''}${canChart ? ` <button type="button" class="link-btn inline" data-chart="1">${sp.chart ? 'Show the table' : 'Show as a chart'}</button>` : ''}</p>${canChart && sp.chart ? sqlBarChart(r) : grid}</div>`;
  }
  const n = r.affected;
  const say = /^(INSERT|UPDATE|DELETE|MERGE)$/.test(r.cmd) ? `${n} row${n===1 ? '' : 's'} ${({INSERT:'inserted', UPDATE:'updated', DELETE:'deleted', MERGE:'merged'})[r.cmd]}`
    : r.cmd==='BEGIN' ? 'Transaction started. Nothing is saved until COMMIT.' : r.cmd==='COMMIT' || r.cmd==='END' ? 'Committed: the changes are saved.' : r.cmd==='ROLLBACK' ? 'Rolled back: every change since BEGIN is undone.' : 'Done.';
  return `<div class="sq-stmt">${head}<p class="sq-res-n">${esc(say)}</p></div>`;
}
/* a horizontal bar chart of the first number column against the first column's labels */
export function sqlBarChart(r){
  const vi = r.fields.findIndex((f, i)=> i > 0 && SP_NUM.has(f.type)), rows = r.rows.map(x=> [sqlFmt(x[0]) ?? 'NULL', x[vi]===null ? null : +x[vi]]);
  const max = Math.max(0, ...rows.map(x=> x[1] || 0)), min = Math.min(0, ...rows.map(x=> x[1] || 0)), span = (max - min) || 1;
  return `<figure class="sq-chart" aria-label="${esc(r.fields[vi].name)} by ${esc(r.fields[0].name)}"><figcaption>${esc(r.fields[vi].name)} by ${esc(r.fields[0].name)}</figcaption>
    ${rows.map(([k, v])=> `<div class="sq-cr"><span class="sq-ck" title="${esc(k)}">${esc(k)}</span><span class="sq-cb">${v===null ? '<em>NULL</em>' : `<i style="margin-left:${(100*(Math.min(v, 0) - min)/span).toFixed(2)}%;width:${(100*Math.abs(v)/span).toFixed(2)}%"></i>`}</span><span class="sq-cv tnum">${v===null ? '' : v.toLocaleString('en-US')}</span></div>`).join('')}</figure>`;
}
export function spHistView(){
  const h = spHist();
  if(!h.length) return '<p class="sq-muted sq-pad">Queries you run are listed here, newest first, so you can run them again.</p>';
  return `<ol class="sq-hist">${h.map((x, i)=> `<li><button type="button" data-hist="${i}"><code>${esc(x.sql.length > 160 ? x.sql.slice(0, 158) + '…' : x.sql)}</code><span>${esc(SQL_DATASETS.find(d=> d.id===x.ds)?.title || x.ds)} · ${new Date(x.t).toLocaleString()}${x.ok ? '' : ' · failed'}</span></button></li>`).join('')}</ol>`;
}
export async function spReset(){
  if(!sp.db) return;
  const d = SQL_DATASETS.find(x=> x.id===sq.ds);
  spState(`Rebuilding ${d.title.toLowerCase()}…`, 'wait');
  try{
    if(sp.db.isInTransaction()) await sp.db.exec('ROLLBACK');
    await sqlEnsureDataset(sp.db, sq.ds, true);
    await sp.db.exec(`SET search_path TO ${sq.ds}, public`);
    sp.out = {a:[{sql:'', cmd:'RESET', ms:0, fields:[], rows:[], affected:0}], b:null, off:0};
    spShow(); $('#sp-out').innerHTML = `<p class="sq-muted sq-pad">The ${esc(d.title.toLowerCase())} tables were dropped and built again from the original rows.</p>`;
    await spTables();
  }catch(e){ $('#sp-out').innerHTML = spErrBox(sqlErr(e)); }
  spState('', '');
}
/* Generate rows: builds an INSERT … SELECT over generate_series from the table's own column types and foreign keys,
   puts it in the editor for the learner to read, and runs it only when they press Run. */
export function spGenOpen(){
  const box = $('#sp-genbox'); if(!box) return;
  if(!box.hidden){ box.hidden = true; return; }
  box.hidden = false; spGenDraw();
}
/* drawn again when the tables change (spTables), so the box never offers a table that is gone; the table and the number
   already chosen stay */
function spGenDraw(){
  const box = $('#sp-genbox'); if(!box || box.hidden) return;
  if(!sp.schema){ box.innerHTML = '<p class="sq-muted">Reading the tables…</p>'; return; }
  if(!sp.schema.length){ box.innerHTML = '<p class="sq-muted">There are no tables to fill. Create one, or press Reset.</p>'; return; }
  const names = sp.schema.map(t=> t.name), had = [...box.querySelectorAll('[data-gt]')], on = had.find(b=> b.getAttribute('aria-checked')==='true');
  if(had.length && had.map(b=> b.dataset.gt).join()===names.join()) return;   /* the same tables: leave the box as the learner set it */
  let pick = on && names.includes(on.dataset.gt) ? on.dataset.gt : names[0]; const rows = had.length ? $('#sp-gn').value : 1000;
  box.innerHTML = `<p class="sq-gen-h">Generate rows for a table</p><div class="sq-gen-t" role="radiogroup" aria-label="Table">${names.map(t=> `<button type="button" role="radio" data-gt="${esc(t)}" aria-checked="${t===pick}">${esc(t)}</button>`).join('')}</div>
    <label class="sq-gen-n">How many rows <input type="number" id="sp-gn" min="1" max="200000" value="${esc(String(rows))}"></label><button type="button" class="btn-ink sm" id="sp-gw">Write the INSERT</button>
    <p class="sq-muted">The statement goes into the editor so you can read it first. Values follow a fixed pattern from each row's number, and foreign keys point at rows that exist.</p>`;
  box.querySelectorAll('[data-gt]').forEach(b=> b.onclick = ()=>{ pick = b.dataset.gt; box.querySelectorAll('[data-gt]').forEach(x=> x.setAttribute('aria-checked', x===b)); });
  $('#sp-gw').onclick = ()=>{ const n = Math.max(1, Math.min(200000, Math.round(+$('#sp-gn').value || 1000))); const t = $('#sp-ed'); t.value = spGenSql(sp.schema.find(x=> x.name===pick), n); store.set(spEdKey(), t.value); box.hidden = true; t.focus(); };
}
export function spGenSql(t, n){
  const keyed = t.pk.length===1 ? t.pk[0] : null;
  const cols = t.cols.filter(c=> !(keyed===c.name && /^(integer|bigint|smallint)$/.test(c.type)) || true);
  const exprs = cols.map(c=>{
    const fk = t.fk.find(f=> f.cols.length===1 && f.cols[0]===c.name);
    if(fk) return `(SELECT ${fk.refcols[0]} FROM ${fk.ref} ORDER BY ${fk.refcols[0]} OFFSET (g * 7) % (SELECT count(*) FROM ${fk.ref}) LIMIT 1)`;
    if(c.name===keyed && /^(integer|bigint|smallint)$/.test(c.type)) return `(SELECT coalesce(max(${c.name}), 0) FROM ${t.name}) + g`;
    if(/^(integer|bigint)$/.test(c.type)) return '(g * 37) % 1000';
    if(c.type==='smallint') return '1 + g % 5';
    if(/^numeric/.test(c.type) || /double|real/.test(c.type)) return 'round(((g * 37) % 10000) / 100.0, 2)';
    if(c.type==='boolean') return 'g % 2 = 0';
    if(c.type==='date') return `date '2025-01-01' + g % 365`;
    if(/^timestamp/.test(c.type)) return `timestamp '2025-01-01 09:00' + g * interval '17 minutes'`;
    if(/^char/.test(c.type)) return `upper(substr(md5(g::text), 1, ${(/\((\d+)\)/.exec(c.type) || [0, 1])[1]}))`;
    if(/\[\]$/.test(c.type)) return `'{}'`;
    return `'${c.name} ' || g`;
  });
  return `-- ${n.toLocaleString('en-US')} generated rows for ${t.name}. Check constraints still apply: if one fails, PostgreSQL rejects the\n-- whole statement and tells you which rule a row broke. Edit the expressions to fit.\nINSERT INTO ${t.name} (${cols.map(c=> c.name).join(', ')})\nSELECT ${exprs.map((e, i)=> (i ? '       ' : '') + e).join(',\n')}\nFROM generate_series(1, ${n}) AS g\nON CONFLICT DO NOTHING;\n\nSELECT count(*) FROM ${t.name};`;
}
/* the plan PostgreSQL chose, as a tree of cards: each step's job in plain words, the rows it produced against the
   planner's guess, the time it took and the pages it read. All numbers come from EXPLAIN (ANALYZE, BUFFERS). */
export const SQL_NODE_SAY = {
  'Seq Scan':'Reads every row of the table, page by page',
  'Index Scan':'Walks the index to the matching keys, then fetches each row from the table',
  'Index Only Scan':'Answers from the index alone, without visiting the table',
  'Bitmap Index Scan':'Collects the locations of matching rows from the index',
  'Bitmap Heap Scan':'Visits only the table pages the index pointed at',
  'Nested Loop':'For each row on one side, looks up matching rows on the other side',
  'Hash Join':'Builds a hash table from one side, then probes it with each row of the other',
  'Merge Join':'Walks two sorted inputs side by side, matching equal keys',
  'Hash':'Builds the in-memory hash table for the join above',
  'Sort':'Sorts its input',
  'Aggregate':'Combines rows into totals',
  'HashAggregate':'Groups rows using a hash table, then combines each group',
  'GroupAggregate':'Groups already-sorted rows and combines each group',
  'Limit':'Stops once it has enough rows',
  'Materialize':'Keeps its input in memory so it can be read again',
  'Memoize':'Remembers lookups it has already done',
  'Unique':'Drops repeated rows from sorted input',
  'Append':'Stacks the rows of its inputs one after another',
  'Result':'Computes values without reading a table',
  'WindowAgg':'Computes window functions over ordered rows',
  'CTE Scan':'Reads the rows a WITH query produced',
  'Subquery Scan':'Reads the rows of a subquery',
  'Incremental Sort':'Finishes sorting input that is already partly in order',
  'Gather':'Collects rows from parallel workers',
  'ModifyTable':'Writes the changes to the table',
  'Values Scan':'Reads the rows written in a VALUES list',
  'Function Scan':'Reads the rows a function returns',
  'SetOp':'Combines two inputs for INTERSECT or EXCEPT',
  'Recursive Union':'Repeats the recursive part until it finds no new rows',
  'WorkTable Scan':'Reads the rows found in the previous round of a recursive query',
};
export function sqlPlanView(p, sql){
  const T = sqlPlanTotals(p), maxMs = Math.max(0.001, p.Plan['Actual Total Time'] || 0);
  const node = (n, depth)=>{
    const loops = n['Actual Loops'] || 1, act = n['Actual Rows'], est = n['Plan Rows'], ms = n['Actual Total Time'], pages = (n['Shared Hit Blocks'] || 0) + (n['Shared Read Blocks'] || 0);
    const what = [n['Relation Name'] ? `on <code>${esc(n['Relation Name'])}</code>` : '', n['Index Name'] ? `using index <code>${esc(n['Index Name'])}</code>` : '',
      n['Join Type'] && n['Node Type'].includes('Join') || n['Node Type']==='Nested Loop' ? `${esc(n['Join Type'])} join` : '', n['Sort Key'] ? `by <code>${esc(n['Sort Key'].join(', '))}</code>` : '',
      n['Group Key'] ? `by <code>${esc(n['Group Key'].join(', '))}</code>` : ''].filter(Boolean).join(' ');
    const cond = ['Index Cond', 'Filter', 'Hash Cond', 'Merge Cond', 'Join Filter', 'Recheck Cond'].filter(k=> n[k]).map(k=> `<p class="sq-pn-c"><span>${k==='Index Cond' ? 'Index condition' : k==='Filter' ? 'Filter' : k}</span><code>${esc(n[k])}</code></p>`).join('');
    const removed = n['Rows Removed by Filter'] ? `<span class="sq-pn-x">${(n['Rows Removed by Filter']*loops).toLocaleString('en-US')} rows thrown away by the filter</span>` : '';
    return `<li class="sq-pn"><div class="sq-pn-card" style="--w:${(100*(ms || 0)/maxMs).toFixed(1)}%">
        <p class="sq-pn-h"><b>${esc(n['Node Type'])}</b> ${what}</p><p class="sq-pn-s">${esc(SQL_NODE_SAY[n['Node Type']] || '')}</p>${cond}
        <p class="sq-pn-m"><span><b class="tnum">${(act*loops).toLocaleString('en-US')}</b> rows out${loops > 1 ? ` (${loops} loops)` : ''}</span><span class="${est && act && (est/act > 10 || act/est > 10) ? 'off' : ''}">planner guessed <b class="tnum">${est.toLocaleString('en-US')}</b>${loops > 1 ? ' a loop' : ''}</span><span><b class="tnum">${ms!=null ? ms.toFixed(3) : '–'}</b> ms</span><span><b class="tnum">${pages}</b> pages</span>${removed}</p></div>
      ${n.Plans ? `<ul class="sq-pt">${n.Plans.map(c=> node(c, depth + 1)).join('')}</ul>` : ''}</li>`;
  };
  return `<div class="sq-plan"><p class="sq-plan-t">PostgreSQL ran this in <b class="tnum">${T.ms.toFixed(3)} ms</b> (planning took ${T.planMs.toFixed(3)} ms) and touched <b class="tnum">${T.pages}</b> page${T.pages===1 ? '' : 's'} of 8 KB. Read the tree from the bottom up: each step feeds the one above it.</p>
    <ul class="sq-pt root">${node(p.Plan, 0)}</ul>
    <details class="sq-plan-raw"><summary>The plan as PostgreSQL printed it</summary><pre>${esc(sqlPlanText(p.Plan, 0))}</pre></details></div>`;
}
export function sqlPlanText(n, d){
  const pad = d ? ' '.repeat(d*6 - 4) + '->  ' : '';
  let s = `${pad}${n['Node Type']}${n['Relation Name'] ? ' on ' + n['Relation Name'] : ''}${n['Index Name'] ? ' using ' + n['Index Name'] : ''}  (cost=${n['Startup Cost']}..${n['Total Cost']} rows=${n['Plan Rows']} width=${n['Plan Width']})${n['Actual Rows']!=null ? ` (actual time=${n['Actual Startup Time']}..${n['Actual Total Time']} rows=${n['Actual Rows']} loops=${n['Actual Loops']})` : ''}\n`;
  ['Index Cond', 'Filter', 'Hash Cond', 'Merge Cond', 'Join Filter', 'Recheck Cond', 'Sort Key'].forEach(k=>{ if(n[k]) s += ' '.repeat(d*6 + 2) + k + ': ' + (Array.isArray(n[k]) ? n[k].join(', ') : n[k]) + '\n'; });
  (n.Plans || []).forEach(c=> s += sqlPlanText(c, d + 1));
  return s;
}
/* the tables and their foreign keys: tables nobody points at on the left, tables that point at them to the right */
export function sqlErDiagram(host, tables){
  const by = Object.fromEntries(tables.map(t=> [t.name, t])), depth = {};
  const dep = (n, seen)=>{ if(depth[n]!=null) return depth[n]; if(seen.has(n)) return 0; seen.add(n); const t = by[n]; const refs = t.fk.map(f=> f.ref).filter(r=> r!==n && by[r]); depth[n] = refs.length ? 1 + Math.max(...refs.map(r=> dep(r, seen))) : 0; return depth[n]; };
  tables.forEach(t=> dep(t.name, new Set()));
  const cols = []; tables.forEach(t=> (cols[depth[t.name]] = cols[depth[t.name]] || []).push(t));
  host.innerHTML = `<p class="sq-er-t">Each line is a foreign key: it starts at the column that refers and ends at the key it refers to. Tables on the left are referred to; tables to the right refer to them.</p>
    <div class="sq-er-c"><svg class="sq-er-w" aria-hidden="true"></svg>${cols.map(c=> `<div class="sq-er-col">${c.map(t=> `<div class="sq-er-tb" data-ert="${esc(t.name)}"><p class="sq-er-h">${esc(t.name)}<span class="tnum">${t.rows.toLocaleString('en-US')}</span></p><ul>${t.cols.map(cl=>{ const pk = t.pk.includes(cl.name), fk = t.fk.some(f=> f.cols.includes(cl.name));
      return `<li data-erc="${esc(cl.name)}">${pk ? '<i class="sq-k pk">PK</i>' : ''}${fk ? '<i class="sq-k fk">FK</i>' : ''}<span>${esc(cl.name)}</span><small>${esc(cl.type)}</small></li>`; }).join('')}</ul></div>`).join('')}</div>`).join('')}</div>`;
  const draw = ()=>{
    const wrap = host.querySelector('.sq-er-c'), svg = host.querySelector('.sq-er-w'); if(!wrap) return;
    const R = wrap.getBoundingClientRect(); svg.setAttribute('viewBox', `0 0 ${R.width} ${R.height}`); svg.style.width = R.width + 'px'; svg.style.height = R.height + 'px';
    let s = '';
    tables.forEach(t=> t.fk.forEach(f=>{
      const a = host.querySelector(`[data-ert="${CSS.escape(t.name)}"] [data-erc="${CSS.escape(f.cols[0])}"]`), b = host.querySelector(`[data-ert="${CSS.escape(f.ref)}"] [data-erc="${CSS.escape(f.refcols[0])}"]`);
      if(!a || !b) return;
      const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
      const self = f.ref===t.name, ax = (self || ra.left > rb.left ? ra.left : ra.right) - R.left, ay = ra.top + ra.height/2 - R.top;
      const bx = (self ? rb.left : rb.left < ra.left ? rb.right : rb.left) - R.left, by_ = rb.top + rb.height/2 - R.top;
      const bend = self ? -44 : (bx - ax)/2;
      s += `<path d="M${ax} ${ay} C${ax + (self ? bend : -bend)} ${ay} ${bx + (self ? bend : bend)} ${by_} ${bx} ${by_}"/><circle cx="${bx}" cy="${by_}" r="3"/>`;
    }));
    svg.innerHTML = s;
  };
  requestAnimationFrame(draw);
  if(typeof ResizeObserver==='function'){ const ro = new ResizeObserver(draw); ro.observe(host); }
}
