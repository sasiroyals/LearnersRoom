/* 45-sql-sims.js: the builders that turn a lesson's SQL into simulation steps. Every builder runs the SQL on the real
   PostgreSQL engine in a fresh scratch database (sqlLab) and draws only what came back.

   script    runs statements one at a time and shows every table after each one: rows that arrive glide in, rows a
             statement is about to change are lit first, changed cells flash, deleted rows leave, and a statement
             PostgreSQL rejects shows its row bouncing off with the real error. With links = true, every foreign key
             value is drawn as a line to the row it points at.
   pipeline  takes one SELECT on one table apart in the order PostgreSQL works through it (FROM, WHERE, SELECT,
             DISTINCT, ORDER BY, LIMIT/OFFSET): each row is tested and either glides into the result or stays behind,
             rows slide into sorted order, duplicates merge. Every stage is a real query, and the final picture is
             checked against the real result of the learner's query.
   arch      follows one statement through the parts of the server (parser, planner, executor, buffer cache, data
             pages, write-ahead log) using that statement's real plan, buffer counts, page numbers and WAL bytes.

   A lesson's narration (steps = [...] in its TOML) is shown only while its SQL is unchanged; for the learner's own
   SQL the captions are written from the run itself. */
import { esc, lrOn } from './00-core.js';
import { sqInline } from './00e-ui.js';
import { sqlCommand, sqlErr, sqlExplain, sqlFmt, sqlLab, sqlPlanTotals, sqlSetupOf, sqlSplit } from './41-sql-db.js';
import { SQ_ORDER, sqArrow, sqStage, sqStmtCard, sqTbl } from './44-sql-learn.js';
export const SQL_SIMS = {};
export const sqSay = (authored, auto)=> authored ? sqInline(authored) : auto;
export const sqQ = (db, s, p)=> db.query(s, p || [], {rowMode:'array'});
export const sqIdent = s => /^[a-z_][a-z0-9_]*$/.test(s) ? s : '"' + s.replace(/"/g, '""') + '"';
/* the user tables in the scratch database, in the order they were created */
export async function sqTables(db){
  return (await db.query(`SELECT n.nspname AS s, c.relname AS t FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE c.relkind IN ('r','p') AND n.nspname NOT IN ('pg_catalog','information_schema','pg_toast') AND NOT c.relispartition ORDER BY c.oid`)).rows.map(r=>{ const temp = /^pg_temp/.test(r.s), bare = r.s==='public' || temp;
    return {s:r.s, t:r.t, temp, q:(bare ? '' : sqIdent(r.s) + '.') + sqIdent(r.t), name:(bare ? '' : r.s + '.') + r.t}; });
}
/* a table by the name a query uses: a temporary table (a CTE the simulation built) hides a normal one of that name */
export async function sqResolve(db, name){
  const n = name.replace(/"/g, ''), all = await sqTables(db);
  const T = all.find(t=> t.temp && t.t===n) || all.find(t=> t.name===n || t.q===name);
  if(!T) throw new Error(`There is no table called ${name} in this lesson.`);
  return T;
}
export async function sqMeta(db, T){
  const oid = `'${T.q.replace(/'/g, "''")}'::regclass`;
  const cols = (await db.query(`SELECT attname AS n FROM pg_attribute WHERE attrelid = ${oid} AND attnum > 0 AND NOT attisdropped ORDER BY attnum`)).rows.map(r=> r.n);
  const pk = (await db.query(`SELECT a.attname AS n FROM pg_index i JOIN pg_attribute a ON a.attrelid = i.indrelid AND a.attnum = ANY(i.indkey) WHERE i.indrelid = ${oid} AND i.indisprimary ORDER BY array_position(i.indkey, a.attnum)`)).rows.map(r=> r.n);
  const fks = (await db.query(`SELECT (SELECT array_agg(a.attname ORDER BY x.o) FROM unnest(k.conkey) WITH ORDINALITY x(n,o) JOIN pg_attribute a ON a.attrelid = k.conrelid AND a.attnum = x.n) AS cols,
      k.confrelid::regclass::text AS ref, (SELECT array_agg(a.attname ORDER BY x.o) FROM unnest(k.confkey) WITH ORDINALITY x(n,o) JOIN pg_attribute a ON a.attrelid = k.confrelid AND a.attnum = x.n) AS refcols
    FROM pg_constraint k WHERE k.conrelid = ${oid} AND k.contype = 'f'`)).rows;
  const uq = (await db.query(`SELECT (SELECT array_agg(a.attname) FROM unnest(k.conkey) x(n) JOIN pg_attribute a ON a.attrelid = k.conrelid AND a.attnum = x.n) AS cols FROM pg_constraint k WHERE k.conrelid = ${oid} AND k.contype = 'u'`)).rows.map(r=> r.cols);
  return {cols, pk, fks, uq};
}
/* a table's rows, keyed by its primary key (or, without one, by the row's own values) so a row keeps its identity */
export async function sqSnap(db, T, M){
  const r = await sqQ(db, `SELECT * FROM ${T.q}${M.pk.length ? ' ORDER BY ' + M.pk.map(sqIdent).join(', ') : ''}`);
  const seen = {};
  return r.rows.map(v=>{
    let k;
    if(M.pk.length) k = T.name + ':' + M.pk.map(p=> sqlFmt(v[M.cols.indexOf(p)])).join('|');
    else { const base = T.name + '~' + v.map(sqlFmt).join('|'); seen[base] = (seen[base] || 0) + 1; k = base + '#' + seen[base]; }
    return {k, v};
  });
}
export async function sqSnapAll(db){
  const out = [];
  for(const T of await sqTables(db)){ const M = await sqMeta(db, T); out.push({T, M, rows:await sqSnap(db, T, M)}); }
  return out;
}
/* the top-level clauses of a statement, found outside quotes and brackets */
export function sqClauses(sql, words){
  const s = sql.replace(/;\s*$/, ''), U = s.toUpperCase(), hits = [];
  let depth = 0, quote = '';
  for(let i = 0; i < s.length; i++){
    const c = s[i];
    if(quote){ if(c===quote) quote = ''; continue; }
    if(c==="'" || c==='"'){ quote = c; continue; }
    if(c==='-' && s[i + 1]==='-'){ const e = s.indexOf('\n', i); i = e < 0 ? s.length : e; continue; }
    if(c==='('){ depth++; continue; } if(c===')'){ depth--; continue; }
    if(depth || (i && /[A-Za-z0-9_]/.test(s[i - 1]))) continue;
    for(const w of words){ if(U.startsWith(w, i) && !/[A-Za-z0-9_]/.test(s[i + w.length] || '')){ hits.push({w, i}); i += w.length - 1; break; } }
  }
  const out = {};
  hits.forEach((h, j)=>{ out[h.w] = s.slice(h.i + h.w.length, j + 1 < hits.length ? hits[j + 1].i : s.length).trim(); });
  out._hits = hits;
  return out;
}
export const sqLineOf = (sql, at)=> sql.slice(0, at).split('\n').length;
export function sqLinesOfClause(sql, word){
  const cl = sqClauses(sql, [word]); const h = cl._hits.find(x=> x.w===word); if(!h) return [];
  const start = sqLineOf(sql, h.i), end = sqLineOf(sql, h.i + word.length + (cl[word] || '').length);
  return Array.from({length:end - start + 1}, (_, i)=> start + i);
}
/* the index of the bracket that closes the one at i, skipping quoted text (-1 if it never closes) */
export function sqParen(s, i){
  let depth = 0, q = '';
  for(let j = i; j < s.length; j++){ const c = s[j];
    if(q){ if(c===q) q = ''; continue; }
    if(c==="'" || c==='"'){ q = c; continue; }
    if(c==='(') depth++; else if(c===')'){ depth--; if(!depth) return j; } }
  return -1;
}
/* a comma list split at its top level only, so f(a, b) stays one item */
export function sqSplitList(s){
  const out = []; let depth = 0, q = '', start = 0;
  for(let i = 0; i < s.length; i++){ const c = s[i];
    if(q){ if(c===q) q = ''; continue; }
    if(c==="'" || c==='"'){ q = c; continue; }
    if(c==='(') depth++; else if(c===')') depth--; else if(c===',' && !depth){ out.push(s.slice(start, i).trim()); start = i + 1; } }
  out.push(s.slice(start).trim());
  return out.filter(Boolean);
}
/* the bracketed SELECTs inside an expression; corr = it names an outer table, so it runs again for every outer row */
export function sqSubs(txt, outer){
  const out = [], re = /\(\s*select\b/gi; let m;
  while((m = re.exec(txt))){ const e = sqParen(txt, m.index); if(e < 0) break;
    const sql = txt.slice(m.index + 1, e).trim();
    out.push({sql, exists:/\bexists\s*$/i.test(txt.slice(0, m.index)), corr:outer.filter(Boolean).some(n=> new RegExp(`(^|[^\\w."])${n}\\.`, 'i').test(sql))});
    re.lastIndex = e + 1; }
  return out;
}
export const sqPl = (n, w)=> `${n} ${w}${n===1 ? '' : 's'}`;
/* columns named in an expression, so a row's tag can show the values the test used */
export function sqColsIn(expr, cols){ const bare = expr.replace(/'(?:[^']|'')*'/g, ''); return cols.filter(c=> new RegExp('(^|[^A-Za-z0-9_."])' + c + '($|[^A-Za-z0-9_("])', 'i').test(bare)); }

/* ---------- script: statements one at a time ---------- */
SQL_SIMS.script = {
  async build(C, sql){
    const stmts = sqlSplit(sql);
    if(!stmts.length) throw new Error('Write at least one SQL statement.');
    if(stmts.length > 24) throw new Error('This simulation shows up to 24 statements. Run longer scripts in the Playground.');
    const authored = sql.trim()===C.sql.trim() ? C.steps || [] : [];
    return sqlLab(sqlSetupOf(C), async db=>{
      const steps = []; let snaps = await sqSnapAll(db);
      const c = {ok:0, bad:0, rows:0};
      const view = (snapsNow, o={})=>{
        const tables = snapsNow.filter(x=> !C.watch || C.watch.includes(x.T.name)).map(x=>{
          const rows = x.rows.map(r=> ({k:r.k, v:r.v, cls:(o.cls && o.cls[r.k]) || '', cc:o.cc && o.cc[r.k], tag:o.tag && o.tag[r.k], tagc:o.tagc && o.tagc[r.k]}));
          (o.gone || []).filter(g=> g.T===x.T.name).forEach(g=> rows.splice(Math.min(g.at, rows.length), 0, {k:g.k, v:g.v, cls:'gone', tag:'deleted', tagc:'bad'}));
          (o.ghost || []).filter(g=> g.T===x.T.name).forEach(g=> rows.push({k:'ghost:' + g.T, v:g.v, cls:'ghost', tag:g.tag, tagc:'bad'}));
          const keys = {}; x.M.pk.forEach(p=> keys[p] = 'pk'); x.M.fks.forEach(f=> f.cols.forEach(cl=>{ if(!keys[cl]) keys[cl] = 'fk'; }));
          return sqTbl({name:x.T.name, cap:`${x.rows.length} row${x.rows.length===1 ? '' : 's'}`, cols:x.M.cols, keys, rows, cls:o.lit===x.T.name ? 'lit' : ''});
        });
        if(o.result) tables.push(sqArrow('result') + sqTbl(o.result));
        const links = C.links ? sqLinkData(snapsNow) : [];
        return sqStage([`<div class="sq-tbls">${tables.join('') || '<p class="sq-none">No tables yet.</p>'}</div>`], {top:o.stmt || '', under:links.length ? `<template class="sq-links" data-links="${esc(JSON.stringify(links))}"></template>` : ''});
      };
      const say0 = (snaps.length ? `The database starts with ${snaps.map(x=> `<code>${esc(x.T.name)}</code> (${x.rows.length} rows)`).join(', ')}.` : 'The database starts empty.');
      steps.push({view:view(snaps), note:C.intro ? sqInline(C.intro) : say0, c:{...c}, label:''});
      for(let j = 0; j < stmts.length; j++){
        const st = stmts[j], A = authored[j] || {}, cmd = sqlCommand(st.sql), lines = Array.from({length:st.sql.split('\n').length}, (_, i)=> sqLineOf(sql, st.at) + i);
        const label = st.sql.split('\n')[0].slice(0, 44);
        /* UPDATE and DELETE first light the rows their WHERE matches */
        if(cmd==='UPDATE' || cmd==='DELETE'){
          const m = cmd==='UPDATE' ? /^\s*UPDATE\s+([\w."]+)(?:\s+(?:AS\s+)?\w+)?\s+SET\s+[\s\S]*?$/i.exec(st.sql) : /^\s*DELETE\s+FROM\s+([\w."]+)/i.exec(st.sql);
          const w = sqClauses(st.sql, ['WHERE', 'RETURNING']).WHERE;
          const x = m && snaps.find(s=> s.T.name===m[1].replace(/"/g, '') || s.T.q===m[1]);
          if(x && x.M.pk.length){
            try{
              const r = await sqQ(db, `SELECT ${x.M.pk.map(sqIdent).join(', ')} FROM ${x.T.q}${w ? ' WHERE ' + w : ''}`);
              const hit = new Set(r.rows.map(v=> x.T.name + ':' + v.map(sqlFmt).join('|'))), cls = {};
              hit.forEach(k=> cls[k] = 'cur');
              steps.push({view:view(snaps, {cls, lit:x.T.name, stmt:sqStmtCard(st.sql)}), lines, label,
                note:sqSay(A.pre, (hit.size ? `${w ? `The WHERE test <code>${esc(w)}</code>` : 'With no WHERE, every row'} matches ${hit.size} row${hit.size===1 ? '' : 's'} of <code>${esc(x.T.name)}</code>: ${cmd==='UPDATE' ? 'these are the rows that will change' : 'these are the rows that will go'}.` : `No row of <code>${esc(x.T.name)}</code> passes <code>${esc(w)}</code>, so this ${cmd} will touch nothing.`)), c:{...c}});
            }catch(e){ /* the statement itself will report the error below */ }
          }
        }
        let res = null, err = null;
        try{ res = await sqQ(db, st.sql); }catch(e){ err = sqlErr(e); }
        const after = await sqSnapAll(db);
        if(A.expect && (A.expect==='error')!==!!err) throw new Error(`Lesson check failed at statement ${j + 1}: expected ${A.expect}, PostgreSQL ${err ? 'raised: ' + err.message : 'accepted it'}.`);
        const o = {stmt:'', cls:{}, cc:{}, tag:{}, tagc:{}, gone:[], ghost:[]};
        let changed = 0;
        if(err){
          c.bad++;
          const m = /^\s*INSERT\s+INTO\s+([\w."]+)\s*(\(([^)]*)\))?\s*VALUES\s*([\s\S]+?)\s*(ON\s+CONFLICT[\s\S]*)?$/i.exec(st.sql);
          const x = m && after.find(s=> s.T.name===m[1].replace(/"/g, ''));
          if(x){ try{
            const vals = (await sqQ(db, `SELECT * FROM (VALUES ${m[4]}) AS v`)).rows;
            const names = m[3] ? m[3].split(',').map(s=> s.trim().replace(/"/g, '')) : x.M.cols;
            vals.slice(0, 1).forEach(v=> o.ghost.push({T:x.T.name, v:x.M.cols.map(cn=> names.includes(cn) ? v[names.indexOf(cn)] : null), tag:sqErrTag(err)}));
          }catch(e2){ /* values PostgreSQL cannot read alone (for example a bad date) stay in the statement card */ } }
          o.stmt = sqStmtCard(st.sql, {kind:'bad', msg:err.message});
          o.lit = x && x.T.name;
        } else {
          c.ok++;
          after.forEach(x=>{
            const was = snaps.find(s=> s.T.name===x.T.name), old = new Map((was ? was.rows : []).map(r=> [r.k, r]));
            x.rows.forEach(r=>{ const p = old.get(r.k);
              if(!p){ if(was){ o.cls[r.k] = 'new'; changed++; } }
              else { const cc = {}; r.v.forEach((v, i)=>{ if(sqlFmt(v)!==sqlFmt(p.v[i])) cc[i] = 'chg'; }); if(Object.keys(cc).length){ o.cc[r.k] = cc; o.cls[r.k] = 'upd'; changed++; } } });
            if(was) was.rows.forEach((r, i)=>{ if(!x.rows.some(y=> y.k===r.k)){ o.gone.push({T:x.T.name, k:r.k, v:r.v, at:i}); changed++; } });
          });
          c.rows += changed;
          const tag = cmd==='SELECT' || cmd==='WITH' ? `${res.rows.length} row${res.rows.length===1 ? '' : 's'} returned` : /^(INSERT|UPDATE|DELETE)$/.test(cmd) ? `${res.affectedRows} row${res.affectedRows===1 ? '' : 's'} ${({INSERT:'inserted', UPDATE:'updated', DELETE:'deleted'})[cmd]}` : cmd==='BEGIN' ? 'transaction started' : cmd==='COMMIT' ? 'committed' : cmd==='ROLLBACK' ? 'rolled back: every change since BEGIN is undone' : cmd.toLowerCase();
          o.stmt = sqStmtCard(st.sql, {kind:'ok', msg:tag});
          if(res.fields && res.fields.length && !/^(INSERT|UPDATE|DELETE)$/.test(cmd)) o.result = {name:'result', cap:`${res.rows.length} row${res.rows.length===1 ? '' : 's'}`, cols:res.fields.map(f=> f.name), rows:res.rows.slice(0, 40).map((v, i)=> ({k:'res' + j + ':' + i, v})), cls:'res'};
          else if(res.fields && res.fields.length && res.rows.length) o.result = {name:'RETURNING', cap:`${res.rows.length} row${res.rows.length===1 ? '' : 's'}`, cols:res.fields.map(f=> f.name), rows:res.rows.slice(0, 40).map((v, i)=> ({k:'ret' + j + ':' + i, v})), cls:'res'};
        }
        const auto = err ? `PostgreSQL rejects the statement: <b>${esc(err.message)}</b>.${err.detail ? ' ' + esc(err.detail) : ''} Nothing it would have written is kept.`
          : cmd==='CREATE TABLE' ? `The table now exists, empty, with its columns and rules.` : changed ? `${changed} row${changed===1 ? '' : 's'} changed.` : o.result ? `PostgreSQL answers with ${res.rows.length} row${res.rows.length===1 ? '' : 's'}.` : 'Done.';
        steps.push({view:view(after, o), note:A.say ? sqInline(A.say) : auto, why:A.why, lines, label, c:{...c}});
        snaps = after;
      }
      return {steps, counters:[['ok', 'Statements accepted'], ['bad', 'Statements rejected'], ['rows', 'Rows written or removed']]};
    });
  },
};
export function sqErrTag(e){
  return ({'23505':'duplicate key', '23503':'no matching parent row', '23502':'missing a required value', '23514':'breaks a CHECK rule', '22P02':'not a valid value for this type', '22001':'too long for the column', '22003':'number out of range', '22007':'not a valid date or time', '22008':'date out of range'})[e.code] || 'rejected';
}
/* foreign key lines: from the referring row's key cell to the row it refers to */
export function sqLinkData(snaps){
  const out = [];
  snaps.forEach(x=> x.M.fks.forEach(f=>{
    const parent = snaps.find(s=> s.T.name===f.ref || s.T.q===f.ref); if(!parent) return;
    x.rows.forEach(r=>{
      const vals = f.cols.map(cn=> sqlFmt(r.v[x.M.cols.indexOf(cn)])); if(vals.some(v=> v===null)) return;
      const p = parent.rows.find(pr=> f.refcols.every((rc, i)=> sqlFmt(pr.v[parent.M.cols.indexOf(rc)])===vals[i]));
      if(p) out.push({from:r.k, to:p.k, col:x.M.cols.indexOf(f.cols[0])});
    });
  }));
  return out;
}
export function sqLinkLayout(root){
  root.querySelectorAll('template.sq-links').forEach(t=>{
    const stage = t.closest('.sq-stage'); if(!stage) return;
    let svg = stage.querySelector('svg.sq-lk'); if(!svg){ svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'sq-lk'); svg.setAttribute('aria-hidden', 'true'); stage.appendChild(svg); }
    const B = stage.getBoundingClientRect(); svg.setAttribute('viewBox', `0 0 ${B.width} ${B.height}`); svg.style.width = B.width + 'px'; svg.style.height = B.height + 'px';
    let links; try{ links = JSON.parse(t.dataset.links); }catch(e){ return; }
    svg.innerHTML = links.map(l=>{
      const a = stage.querySelector(`[data-k="${CSS.escape(l.from)}"]`), b = stage.querySelector(`[data-k="${CSS.escape(l.to)}"]`); if(!a || !b) return '';
      const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect(), hot = a.classList.contains('new') || b.classList.contains('cur');
      let x1, x2, c1, c2; const y1 = ra.top + ra.height/2 - B.top, y2 = rb.top + rb.height/2 - B.top;
      if(ra.right <= rb.left - 4){ x1 = ra.right; x2 = rb.left; const m = (x2 - x1)/2; c1 = x1 + m; c2 = x2 - m; }
      else if(ra.left >= rb.right + 4){ x1 = ra.left; x2 = rb.right; const m = (x1 - x2)/2; c1 = x1 - m; c2 = x2 + m; }
      else {
        const roomL = Math.min(ra.left, rb.left) - B.left, roomR = B.right - Math.max(ra.right, rb.right), out = Math.min(18 + Math.abs(y2 - y1)*.18, 60);
        if(roomL > roomR){ x1 = ra.left; x2 = rb.left; const edge = Math.min(x1, x2) - Math.min(out, roomL - 2); c1 = c2 = edge; }
        else { x1 = ra.right; x2 = rb.right; const edge = Math.max(x1, x2) + Math.min(out, roomR - 2); c1 = c2 = edge; }
      }
      x1 -= B.left; x2 -= B.left; c1 -= B.left; c2 -= B.left;
      return `<g class="${hot ? 'hot' : ''}"><path d="M${x1.toFixed(1)} ${y1.toFixed(1)} C${c1.toFixed(1)} ${y1.toFixed(1)} ${c2.toFixed(1)} ${y2.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}"/><circle cx="${x1.toFixed(1)}" cy="${y1.toFixed(1)}" r="2.5"/><circle cx="${x2.toFixed(1)}" cy="${y2.toFixed(1)}" r="3.5"/></g>`;
    }).join('');
  });
}
lrOn('morph', el=>{ if(el.classList.contains('sq-canvas')){ sqLinkLayout(el); setTimeout(()=> sqLinkLayout(el), 660); } });
export const sqLinkRO = typeof ResizeObserver==='function' ? new ResizeObserver(es=> es.forEach(e=> sqLinkLayout(e.target))) : null;
export function sqObserve(el){ if(sqLinkRO && el) sqLinkRO.observe(el); }

/* ---------- pipeline: one SELECT, clause by clause ---------- */
SQL_SIMS.pipeline = {
  async build(C, sql){
    const s = sql.trim().replace(/;\s*$/, '');
    if(sqlSplit(s).length!==1) throw new Error('This simulation follows one SELECT statement. Run several statements in the Playground.');
    const authored = s===C.sql.trim().replace(/;\s*$/, '') ? C.say || {} : {};
    return sqlLab(sqlSetupOf(C), db=> SQL_SIMS.pipeline.run(db, s, authored));
  },
  async run(db, s, authored){
    const K = sqClauses(s, ['SELECT', 'FROM', 'WHERE', 'GROUP BY', 'HAVING', 'ORDER BY', 'LIMIT', 'OFFSET', 'FETCH', 'WINDOW', 'UNION', 'INTERSECT', 'EXCEPT']);
    if(!K.SELECT || !K.FROM || K._hits[0].w!=='SELECT') throw new Error('This simulation follows a query of the form SELECT … FROM one_table [WHERE …] [ORDER BY …] [LIMIT … OFFSET …].');
    if(K['GROUP BY'] || K.HAVING || K.UNION || K.INTERSECT || K.EXCEPT || K.WINDOW || K.FETCH) throw new Error('GROUP BY, HAVING, UNION and window clauses have their own lessons. This one follows SELECT, WHERE, DISTINCT, ORDER BY, LIMIT and OFFSET on one table.');
    const from = K.FROM.trim();
    if(!/^[A-Za-z_][\w.]*(\s+(AS\s+)?[A-Za-z_]\w*)?$/i.test(from) || /\bjoin\b/i.test(from)) throw new Error('This simulation follows a query on one table. Joins have their own lessons.');
    let list = K.SELECT, distinct = false;
    if(/^distinct\b/i.test(list)){ if(/^distinct\s+on\b/i.test(list)) throw new Error('DISTINCT ON is not shown in this simulation; plain DISTINCT is.'); distinct = true; list = list.replace(/^distinct\s+/i, ''); }
    const where = K.WHERE, order = K['ORDER BY'], limit = K.LIMIT, offset = K.OFFSET;
    {
      let real;
      try{ real = await sqQ(db, s); }catch(e){ const x = sqlErr(e); throw new Error('PostgreSQL rejected the query: ' + x.message + (x.hint ? ' Hint: ' + x.hint : '')); }
      const tname = from.split(/\s+/)[0];
      const T = await sqResolve(db, tname);
      const M = await sqMeta(db, T), alias = from.split(/\s+/).slice(-1)[0];
      /* the table in the order its rows sit in storage, with the key we use to follow each row */
      const src = await sqQ(db, `SELECT ctid::text, * FROM ${T.q} ${alias!==tname ? alias : ''} ORDER BY ctid`);
      const keyOf = v=> M.pk.length ? 'r:' + M.pk.map(p=> sqlFmt(v[1 + M.cols.indexOf(p)])).join('|') : 'r:' + v[0];
      const rows = src.rows.map(v=> ({k:keyOf(v), ctid:v[0], v:v.slice(1)}));
      const keyExpr = M.pk.length ? M.pk.map(p=> `${alias}.${sqIdent(p)}::text`).join(` || '|' || `) : `${alias}.ctid::text`;
      const keyFrom = M.pk.length ? r=> 'r:' + r : r=> 'r:' + r;
      const steps = [], c = {read:0, kept:0, out:0};
      const order_ = [['from', true], ['where', !!where], ['select', true], ['distinct', distinct], ['order', !!order], ['limit', !!(limit || offset)]];
      const side = cur=> `<ol class="sq-ord">${SQ_ORDER.filter(([k])=> order_.some(o=> o[0]===k && o[1])).map(([k, t])=> `<li class="${k===cur ? 'on' : ''}">${t}</li>`).join('')}</ol><p class="sq-ord-n">The order PostgreSQL works through a SELECT. It is not the order the clauses are written in.</p>`;
      const head = M.cols;
      const srcTbl = (cls, tag, tagc, gone)=> sqTbl({name:T.name, cap:`${rows.length} rows, in storage order`, cols:head, keys:Object.fromEntries(M.pk.map(p=> [p, 'pk'])),
        rows:rows.filter(r=> !(gone && gone.has(r.k))).map(r=> ({k:r.k, v:r.v, cls:cls[r.k] || '', tag:tag[r.k], tagc:tagc[r.k]})), cls:'src'});
      const L = w=> sqLinesOfClause(s, w);
      steps.push({view:sqStage([srcTbl({}, {}, {}), sqArrow(), sqTbl({name:'result', cols:head, rows:[], cls:'res', empty:'nothing yet'})]), lines:L('FROM'), side:side('from'), label:'FROM',
        note:sqSay(authored.from, `<b>FROM ${T.name}</b>: PostgreSQL starts from every row of the table, ${rows.length} of them, in the order they sit on disk.`), c:{read:rows.length, kept:0, out:0}});
      c.read = rows.length;
      /* WHERE: each row is tested; a row whose test is TRUE moves across, FALSE or UNKNOWN stays behind */
      let kept = rows.slice();
      /* a bracketed SELECT in WHERE: one that stands alone runs once and is shown first; one that names the outer
         table runs again for every row, and each row's own answer is shown beside it */
      const subs = where ? sqSubs(where, [alias, tname]) : [];
      for(const sq of subs.filter(x=> !x.corr)){
        const r = await sqQ(db, sq.sql), n = r.rows.length, one = n===1 && r.fields.length===1;
        steps.push({view:sqStage([srcTbl({}, {}, {}), sqArrow('inner query'), sqTbl({name:'inner query (runs once)', cap:n > 12 ? `first 12 of ${n} rows` : sqPl(n, 'row'), cols:r.fields.map(f=> f.name), rows:r.rows.slice(0, 12).map((v, i)=> ({k:'iq:' + i, v, cls:'new'})), cls:'res', empty:'no rows'})]),
          lines:L('WHERE'), side:side('where'), label:'inner query', c:{...c},
          note:sqSay(authored.inner, `The query in brackets does not depend on the outer row, so PostgreSQL runs it <b>once</b>. It returns ${one ? `<b>${esc(sqlFmt(r.rows[0][0]) ?? 'NULL')}</b>` : sqPl(n, 'row')}. Every row is then tested against that answer.`), why:authored.inner_why});
      }
      let perRow = null, inCols = [];
      const corr = subs.find(x=> x.corr);
      if(corr){
        const pr = await sqQ(db, `SELECT ${keyExpr}, (SELECT json_agg(__s) FROM (${corr.sql}) __s)::text FROM ${T.q} ${alias!==tname ? alias : ''}`);
        perRow = new Map(pr.rows.map(v=> [keyFrom(v[0]), v[1] ? JSON.parse(v[1]) : []]));
        for(const a of perRow.values()) if(a.length){ inCols = Object.keys(a[0]); break; }
        if(!inCols.length) inCols = ['result'];
      }
      if(where){
        const t = await sqQ(db, `SELECT ${keyExpr}, (${where}) IS TRUE, (${where}) IS NULL FROM ${T.q} ${alias!==tname ? alias : ''}`);
        const verdict = new Map(t.rows.map(v=> [keyFrom(v[0]), v[1] ? 'true' : v[2] ? 'unknown' : 'false']));
        const used = sqColsIn(where, M.cols);
        const moved = [], cls = {}, tag = {}, tagc = {}, gone = new Set();
        rows.forEach((r, i)=>{
          const vd = verdict.get(r.k), vals = used.map(cn=> `${cn} = ${sqlFmt(r.v[M.cols.indexOf(cn)]) ?? 'NULL'}`).join(', ');
          if(vd==='true'){ moved.push(r); gone.add(r.k); }
          else { cls[r.k] = 'fail'; tag[r.k] = vd==='unknown' ? 'unknown: dropped' : 'false'; tagc[r.k] = vd==='unknown' ? 'warn' : 'bad'; }
          c.kept = moved.length;
          const curTag = {...tag}, curTagc = {...tagc};
          const res = moved.map(m=> ({k:m.k, v:m.v, cls:m===r ? 'new' : '', tag:m===r ? 'true' : '', tagc:'good'}));
          let inner = '', inSay = '';
          if(perRow){ const a = perRow.get(r.k) || [], one = a.length===1 && inCols.length===1;
            inner = sqTbl({name:'inner query for this row', cap:sqPl(a.length, 'row'), cols:inCols, rows:a.slice(0, 8).map((o, j)=> ({k:'ir:' + j, v:inCols.map(cn=> o[cn]), cls:'upd'})), empty:'no rows'}) + sqArrow('WHERE');
            inSay = corr.exists ? `For this row the inner query finds <b>${a.length ? sqPl(a.length, 'row') : 'no rows'}</b>, so EXISTS is ${a.length ? 'TRUE' : 'FALSE'}. ` : `For this row the inner query returns ${one ? `<b>${esc(sqlFmt(a[0][inCols[0]]) ?? 'NULL')}</b>` : a.length ? sqPl(a.length, 'row') : '<b>no rows</b>'}. `; }
          steps.push({view:sqStage([srcTbl({...cls, [r.k]:vd==='true' ? '' : 'fail cur'}, curTag, curTagc, gone), perRow ? sqArrow('inner query') + inner : sqArrow('WHERE'), sqTbl({name:'kept by WHERE', cap:`${moved.length} of ${i + 1} tested`, cols:head, rows:res, cls:'res', empty:'nothing yet'})]),
            lines:L('WHERE'), side:side('where'), label:'WHERE ' + where.slice(0, 30), c:{...c},
            note: i===0 && authored.where ? sqInline(authored.where) : perRow ? `Row ${i + 1}: ${inSay}So the test is <b>${vd==='true' ? 'TRUE' : vd==='unknown' ? 'UNKNOWN' : 'FALSE'}</b> and the row ${vd==='true' ? 'moves into the result' : 'stays behind'}.` : vd==='true' ? `Row ${i + 1}: ${vals ? `<code>${esc(vals)}</code>, so ` : ''}<code>${esc(where)}</code> is <b>TRUE</b>. The row moves into the result.`
              : vd==='unknown' ? `Row ${i + 1}: ${vals ? `<code>${esc(vals)}</code>. ` : ''}Comparing with NULL gives <b>UNKNOWN</b>, not TRUE, so WHERE drops this row.` : `Row ${i + 1}: ${vals ? `<code>${esc(vals)}</code>, so ` : ''}<code>${esc(where)}</code> is <b>FALSE</b>. The row stays behind.`,
            why: i===0 ? authored.where_why : ''});
        });
        kept = moved;
      } else c.kept = rows.length;
      /* SELECT: the result keeps only the listed columns and expressions, worked out by PostgreSQL for each kept row */
      const proj = await sqQ(db, `SELECT ${keyExpr} AS __k, ${list} FROM ${T.q} ${alias!==tname ? alias : ''}${where ? ' WHERE ' + where : ''}`);
      const pcols = proj.fields.slice(1).map(f=> f.name), pv = new Map(proj.rows.map(v=> [keyFrom(v[0]), v.slice(1)]));
      let cur = kept.map(r=> ({k:r.k, v:pv.get(r.k)}));
      const resTbl = (rs, o={})=> sqTbl({name:o.name || 'result', cap:o.cap || `${rs.length} row${rs.length===1 ? '' : 's'}`, cols:pcols, rows:rs, cls:'res'});
      if(list.trim()!=='*' || pcols.length!==head.length){
        steps.push({view:sqStage([srcTbl(Object.fromEntries(rows.map(r=> [r.k, 'fail'])), {}, {}, new Set(kept.map(r=> r.k))), sqArrow('SELECT'), resTbl(cur.map(r=> ({...r, cls:'upd'})))]), lines:L('SELECT'), side:side('select'), label:'SELECT ' + list.slice(0, 30), c:{...c},
          note:sqSay(authored.select, `<b>SELECT ${esc(list)}</b>: only now does PostgreSQL work out the columns you asked for, for the ${cur.length===1 ? 'one row that is' : cur.length + ' rows that are'} left.`)});
      }
      if(distinct){
        const seen = new Map(), cls = {}, tag = {};
        cur.forEach(r=>{ const key = r.v.map(sqlFmt).join('\u0001'); if(seen.has(key)){ cls[r.k] = 'dup'; tag[r.k] = 'same as an earlier row'; } else seen.set(key, r.k); });
        const dups = Object.keys(cls).length;
        steps.push({view:sqStage([resTbl(cur.map(r=> ({...r, cls:cls[r.k] || '', tag:tag[r.k], tagc:'warn'})))]), lines:L('SELECT'), side:side('distinct'), label:'DISTINCT', c:{...c},
          note:sqSay(authored.distinct, (dups ? `<b>DISTINCT</b> compares whole result rows. ${dups} row${dups===1 ? ' is' : 's are'} an exact copy of a row already kept.` : `<b>DISTINCT</b> compares whole result rows. No two are the same here, so nothing is removed.`))});
        cur = cur.filter(r=> !cls[r.k]).map(r=> ({k:'d:' + r.v.map(sqlFmt).join('|'), v:r.v, from:r.k}));
        if(dups) steps.push({view:sqStage([resTbl(cur)]), lines:L('SELECT'), side:side('distinct'), label:'', c:{...c, out:cur.length}, note:`The copies are gone: ${cur.length} different row${cur.length===1 ? '' : 's'} remain.`});
      }
      /* ORDER BY and LIMIT: the final order is the order of PostgreSQL's own answer */
      let final = cur;
      if(order || limit || offset){
        const kq = distinct ? null : await sqQ(db, `SELECT ${list}, ${keyExpr} AS __k FROM ${T.q} ${alias!==tname ? alias : ''}${where ? ' WHERE ' + where : ''}${order ? ' ORDER BY ' + order : ''}`);
        const byKey = new Map(cur.map(r=> [r.k, r]));
        let ordered;
        if(distinct){ const all = await sqQ(db, `SELECT DISTINCT ${list} FROM ${T.q} ${alias!==tname ? alias : ''}${where ? ' WHERE ' + where : ''}${order ? ' ORDER BY ' + order : ''}`); ordered = all.rows.map(v=> byKey.get('d:' + v.map(sqlFmt).join('|')) || cur.find(r=> r.v.map(sqlFmt).join('|')===v.map(sqlFmt).join('|'))); }
        else ordered = kq.rows.map(v=> byKey.get(keyFrom(v[v.length - 1])));
        if(order){
          const used = sqColsIn(order, [...new Set([...M.cols, ...pcols])]);
          const full = new Map(rows.map(r=> [r.k, r]));
          const tg = r=>{ const base = full.get(r.from || r.k); return used.map(cn=>{ const i = M.cols.indexOf(cn), j = pcols.indexOf(cn); const v = j >= 0 ? r.v[j] : base && i >= 0 ? base.v[i] : undefined; return v===undefined ? '' : `${cn} ${sqlFmt(v) ?? 'NULL'}`; }).filter(Boolean).join(', '); };
          steps.push({view:sqStage([resTbl(ordered.map(r=> ({...r, tag:tg(r), tagc:''})))]), lines:L('ORDER BY'), side:side('order'), label:'ORDER BY ' + order.slice(0, 28), c:{...c, out:ordered.length},
            note:sqSay(authored.order, `<b>ORDER BY ${esc(order)}</b>: the rows slide into order. Without ORDER BY, SQL promises no order at all.`)});
        }
        if(limit || offset){
          const off = offset ? +((await sqQ(db, `SELECT (${offset})::bigint`)).rows[0][0]) : 0;
          const lim = limit && !/^all$/i.test(limit) ? +((await sqQ(db, `SELECT (${limit})::bigint`)).rows[0][0]) : Infinity;
          const tagged = ordered.map((r, i)=> ({...r, cls:i < off ? 'fail' : i < off + lim ? 'cur' : 'fail', tag:i < off ? 'skipped by OFFSET' : i < off + lim ? `kept (${i - off + 1})` : 'past the LIMIT', tagc:i < off || i >= off + lim ? 'bad' : 'good'}));
          steps.push({view:sqStage([resTbl(tagged)]), lines:[...L('LIMIT'), ...L('OFFSET')], side:side('limit'), label:(limit ? 'LIMIT ' + limit : '') + (offset ? ' OFFSET ' + offset : ''), c:{...c},
            note:sqSay(authored.limit, `<b>${offset ? `OFFSET ${off}` : ''}${offset && limit ? ' and ' : ''}${limit ? `LIMIT ${limit}` : ''}</b>: ${off ? `skip the first ${off} row${off===1 ? '' : 's'}, ` : ''}${lim < Infinity ? `then keep at most ${lim}` : 'then keep the rest'}. They count rows of the sorted result, so they only make sense after ORDER BY.`)});
          final = ordered.slice(off, off + lim);
        } else final = ordered;
      }
      /* the picture must agree with PostgreSQL's real answer to the learner's query */
      const fmt = r=> r.map(sqlFmt).join('\u0001'), want = real.rows.map(fmt), got = final.map(r=> fmt(r.v));
      const ok = order ? want.join('\n')===got.join('\n') || want.slice().sort().join('\n')===got.slice().sort().join('\n') : want.slice().sort().join('\n')===got.slice().sort().join('\n');
      if(!ok) throw new Error('The simulation could not follow this query exactly. It still runs: try it in the Playground.');
      c.out = final.length;
      steps.push({view:sqStage([resTbl(final.map(r=> ({k:r.k, v:r.v, cls:'done'})), {name:'result', cap:`${final.length} row${final.length===1 ? '' : 's'} returned`})]), lines:[], side:side(''), label:'result', c:{...c},
        note:sqSay(authored.done, `That is the answer PostgreSQL returns: ${final.length} row${final.length===1 ? '' : 's'}.`)});
      return {steps, counters:[['read', 'Rows read from the table'], ['kept', 'Rows that passed WHERE'], ['out', 'Rows in the result']], sideTitle:'What the database did'};
    }
  },
};

/* ---------- arch: one statement's trip through the server ---------- */
export const SQ_PARTS = [['client', 'Your app', 'sends SQL text'], ['parser', 'Parser', 'checks the grammar'], ['analyzer', 'Analyzer', 'looks up tables and columns'], ['planner', 'Planner', 'chooses a plan'],
  ['executor', 'Executor', 'runs the plan'], ['buffers', 'Buffer cache', 'pages kept in memory'], ['pages', 'Data pages', '8 KB blocks on disk'], ['wal', 'Write-ahead log', 'changes, written first']];
SQL_SIMS.arch = {
  async build(C, sql){
    const s = sql.trim().replace(/;\s*$/, '');
    if(sqlSplit(s).length!==1) throw new Error('This simulation follows one statement through the server. Write one statement.');
    return sqlLab(sqlSetupOf(C), async db=>{
      const steps = [], c = {pages:0, rows:0, wal:0};
      const writes = /^\s*(insert|update|delete)\b/i.test(s);
      const scene = (at, o={})=> `<div class="sq-arch">${SQ_PARTS.filter(p=> p[0]!=='wal' || writes).map(([k, t, d])=> `<div class="sq-ap ${k===at ? 'on' : ''} ${o.done && o.done.includes(k) ? 'done' : ''} ${o.bad===k ? 'bad' : ''}" data-ap="${k}"><b>${t}</b><span>${d}</span>${k===at ? `<i class="sq-pkt" data-k="pkt">${esc(o.pkt || 'SQL')}</i>` : ''}${o.info && o.info[k] ? `<em>${o.info[k]}</em>` : ''}</div>`).join('')}</div>${o.under || ''}`;
      const done = [];
      const push = (at, note, o={})=>{ steps.push({view:scene(at, {...o, done:[...done]}), note, label:o.label || '', c:{...c}, lines:[1]}); if(!o.bad) done.push(at); };
      push('client', sqSay(C.say && C.say.client, 'Your app sends the statement to the database server as plain text. Nothing has been read or changed yet.'), {pkt:s.split(/\s+/)[0].toUpperCase()});
      /* parse and analyse with EXPLAIN without running: a syntax error stops at the parser, an unknown name at the analyzer */
      let plan;
      try{ plan = await sqlExplain(db, s, false); }
      catch(e){ const x = sqlErr(e), stage = x.code==='42601' ? 'parser' : 'analyzer';
        if(stage==='analyzer') push('parser', 'The parser reads the text and finds the grammar is fine.', {pkt:'tree'});
        push(stage, `The ${stage} stops here: <b>${esc(x.message)}</b>. Nothing runs, nothing is read.`, {bad:stage, pkt:'error'});
        return {steps, counters:[['pages', 'Pages touched'], ['rows', 'Rows returned or changed'], ['wal', 'WAL bytes written']]}; }
      push('parser', 'The parser checks the grammar and turns the text into a tree of parts: which statement, which tables, which conditions.', {pkt:'tree', label:'parse'});
      push('analyzer', 'The analyzer looks up every table and column name in the catalog and checks the types fit.', {pkt:'checked', label:'analyse'});
      const top = plan.Plan, nodes = []; (function w(n){ nodes.push(n['Node Type'] + (n['Relation Name'] ? ' on ' + n['Relation Name'] : '') + (n['Index Name'] ? ' using ' + n['Index Name'] : '')); (n.Plans || []).forEach(w); })(top);
      push('planner', `The planner weighs the ways it could run this and picks the cheapest it can see: <b>${esc(nodes.join(', then '))}</b>, estimated cost ${top['Total Cost']}.`, {pkt:'plan', label:'plan', info:{planner:esc(top['Node Type'])}});
      const lsn0 = (await sqQ(db, 'SELECT pg_current_wal_lsn()')).rows[0][0];
      const real = await sqlExplain(db, s, true);
      const T = sqlPlanTotals(real); c.pages = T.pages; c.rows = writes ? (real.Plan.Plans && real.Plan.Plans[0] ? real.Plan.Plans[0]['Actual Rows'] : real.Plan['Actual Rows']) : T.rows;
      push('executor', `The executor runs the plan step by step and produces ${c.rows} row${c.rows===1 ? '' : 's'} in ${T.ms.toFixed(3)} ms.`, {pkt:`${c.rows} rows`, label:'execute'});
      push('buffers', `Every row lives on an 8 KB page. The executor asks the buffer cache for pages: it touched <b>${T.pages}</b> page${T.pages===1 ? '' : 's'}, ${T.hit} already in memory${T.read ? ` and ${T.read} read from storage` : ''}.`, {pkt:`${T.pages} pages`, label:'buffers', info:{buffers:`${T.hit} hit · ${T.read} read`}});
      /* which pages hold the rows: the ctid of a row is (page, slot) */
      const tbl = (real.Plan['Relation Name'] || (real.Plan.Plans || [])[0] && real.Plan.Plans[0]['Relation Name']);
      let pagesInfo = '', strip = '';
      if(tbl && !writes){ try{ const w = sqClauses(s, ['WHERE', 'ORDER BY', 'LIMIT', 'GROUP BY']).WHERE; const r = await sqQ(db, `SELECT ctid::text FROM ${sqIdent(tbl)}${w ? ' WHERE ' + w : ''} LIMIT 200`); const n = +((await sqQ(db, `SELECT (pg_relation_size('${tbl}') / 8192)::int`)).rows[0][0]);
        const hit = new Set(r.rows.map(v=> +v[0].slice(1).split(',')[0]));
        pagesInfo = r.rows.length ? `${r.rows.slice(0, 4).map(v=> v[0]).join(' ')}${r.rows.length > 4 ? ' …' : ''}` : '';
        strip = `<div class="sq-pages" role="img" aria-label="${n} pages of ${esc(tbl)}, ${hit.size} holding matching rows"><p>${esc(tbl)}: ${n} page${n===1 ? '' : 's'} of 8 KB</p><div>${Array.from({length:Math.min(n, 120)}, (_, i)=> `<i class="${hit.has(i) ? 'hit' : ''}" title="page ${i}"></i>`).join('')}</div></div>`; }catch(e){ pagesInfo = ''; } }
      push('pages', `The pages themselves sit in the table's file. ${pagesInfo ? `The matching rows are at <code>${esc(pagesInfo)}</code>: each position is (page number, slot on that page). The lit squares below are the pages that hold them.` : 'A table is a list of these pages.'}`, {pkt:'page', label:'pages', under:strip});
      if(writes){
        await db.exec(s); const lsn1 = (await sqQ(db, 'SELECT pg_current_wal_lsn()')).rows[0][0];
        c.wal = +((await sqQ(db, `SELECT pg_wal_lsn_diff('${lsn1}', '${lsn0}')::bigint`)).rows[0][0]);
        push('wal', `Before a changed page may be written back, the change is recorded in the write-ahead log: this statement added <b>${c.wal.toLocaleString('en-US')} bytes</b> of WAL. After a crash, the log is replayed so nothing committed is lost.`, {pkt:`${c.wal} B`, label:'WAL', info:{wal:`${lsn0} → ${lsn1}`}});
      }
      push('client', writes ? `The server answers <b>${sqlCommand(s)} ${c.rows}</b>: the change is done.` : `The rows travel back to your app: ${c.rows} row${c.rows===1 ? '' : 's'}.`, {pkt:writes ? 'done' : `${c.rows} rows`, label:'reply'});
      return {steps, counters:[['pages', 'Pages touched'], ['rows', 'Rows returned or changed'], ['wal', 'WAL bytes written']]};
    });
  },
};
