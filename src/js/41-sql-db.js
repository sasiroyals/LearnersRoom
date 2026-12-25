/* 41-sql-db.js: the real PostgreSQL behind every SQL page.

   PGlite (assets/vendor/pglite-0.6.2, PostgreSQL 19 compiled to WebAssembly) runs inside the learner's browser. It is
   downloaded only when a SQL page first needs it, then kept for the visit. Nothing here imitates a database: every
   result, error, plan and page number on the SQL pages comes back from this engine.

   Two kinds of database are used:
     sqlPlayDb()      the Playground's database, saved in this browser (IndexedDB) so tables survive a reload.
                      Each practice dataset lives in its own schema (shop, bank, staff, clinic, warehouse, social).
     sqlLab(setup)    a scratch database for lessons and practice problems. One engine is shared; each use wipes the
                      public schema and runs the lesson's own setup, so lessons never see each other's tables.

   What PGlite cannot do, and the SQL pages say so where it matters: it has one connection, so two truly concurrent
   sessions (locks, isolation anomalies, deadlocks) cannot happen inside it. The two-session lessons use a teaching
   model that is labelled as one. */
import { lrBytes, lrImport } from './00c-loader.js';
import { sp } from './43-sql-play.js';
import { SQL_DATASETS } from './gen/sql.SQL_DATASETS.js';
export const SQL_VENDOR = 'assets/vendor/pglite-0.6.2/';
export const sqlEng = { lib:null, play:null, lab:null, labQ:Promise.resolve(), labBusy:0, open:{}, labImg:null, labGlobals:null };   // open.play / open.lab: the started engines
/* One PostgreSQL engine at a time (LR2-FUNC-006). Each PGlite engine reserves about 190 MB of WebAssembly memory, and
   the Playground (kept in IndexedDB) and the lab (lessons and Practice) each had one, so a visit to both held about
   380 MB until the tab closed. Starting one now closes the other: the Playground's tables are saved in IndexedDB and
   come back on the next visit; the lab is wiped before every use anyway. Nothing is closed in use: not the lab while
   a lesson or problem is running on it, and not the Playground while the learner has a transaction open. */
export async function sqlRelease(which){
  const db = sqlEng.open[which]; if(!db) return;
  if(which==='lab' && sqlEng.labBusy) return;
  if(which==='play' && db.isInTransaction && db.isInTransaction()) return;
  sqlEng[which] = null; delete sqlEng.open[which];
  if(which==='play' && typeof sp!=='undefined' && sp.db===db) sp.db = null;
  if(which==='lab' && !sqlEng.labImg) await sqlLabSnapshot(db);
  try{ await db.close(); }catch(e){ console.warn('Could not close the database engine:', e && e.message); }
}
/* Phase 4 (LR-PERF-005): a new lab engine runs PostgreSQL's initdb, which held the page still for about 1.1 s every
   time a learner came back to a lesson from the Playground (2 s the first time). The first lab engine to be closed
   leaves a copy of its data directory, wiped as before every use, and later lab engines start from that copy (about
   0.3 s, no long freeze). The copy is kept gzipped in memory (about 4 MB), for this visit only. It is taken only when
   the learner left nothing outside the schemas the wipe removes (roles, databases, server settings), so a lab started
   from it is the same as a fresh one after its wipe. */
const SQL_GLOBALS = `SELECT (SELECT count(*) FROM pg_roles) AS r, (SELECT count(*) FROM pg_database) AS d, (SELECT count(*) FROM pg_db_role_setting) AS s, (SELECT count(*) FROM pg_file_settings WHERE sourcefile LIKE '%auto.conf') AS a`;
export async function sqlLabSnapshot(db){
  try{
    if(db.isInTransaction && db.isInTransaction()) return;
    const now = JSON.stringify((await db.query(SQL_GLOBALS)).rows[0]);
    if(now!==sqlEng.labGlobals) return;
    await sqlWipe(db);
    const tar = await db.dumpDataDir('none');
    sqlEng.labImg = tar;
    if(typeof CompressionStream==='function') new Response(tar.stream().pipeThrough(new CompressionStream('gzip'))).blob()
      .then(gz=>{ if(sqlEng.labImg===tar) sqlEng.labImg = gz; }, ()=>{});
  }catch(e){ sqlEng.labImg = null; }
}
/* the lab's wipe: every table, temporary object and schema a lesson or the learner made, and every setting */
async function sqlWipe(db){
  await db.exec(`DISCARD TEMP; DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public; RESET ALL; SET search_path TO public;`);
  /* every schema a lesson made (datasets, CREATE SCHEMA lessons, the server-model schemas) goes too */
  await db.exec(`DO $$ DECLARE s text; BEGIN FOR s IN SELECT nspname FROM pg_namespace WHERE nspname NOT LIKE 'pg\\_%' AND nspname NOT IN ('information_schema', 'public') LOOP EXECUTE format('DROP SCHEMA %I CASCADE', s); END LOOP; END $$;`);
}
/* Checked bytes that a library fetches by address. PGlite reads its extension archive with fetch(): answering a blob:
   address instead would need blob: in the page's connect-src, so the archive's real address answers with the copy
   that lrBytes already checked, for any caller, and every other request goes to the network as before. The deploy
   stores *.gz files with Content-Encoding: gzip, so the checked copy may already be unpacked: the answer says so the
   same way the server would, and PGlite then skips its own gunzip. */
const sqlServed = new Map();
function sqlServe(url, bytes){
  if(!sqlServed.size){
    const real = window.fetch;
    window.fetch = function(input, init){
      const b = sqlServed.get(typeof input === 'string' ? input : input && input.url || String(input));
      if(!b) return real.apply(this, arguments);
      const packed = new Uint8Array(b, 0, 2), gz = packed[0] === 0x1f && packed[1] === 0x8b;
      return Promise.resolve(new Response(b.slice(0), {status: 200, headers: gz ? {'Content-Type': 'application/gzip'} : {'Content-Type': 'application/x-tar', 'Content-Encoding': 'gzip'}}));
    };
  }
  sqlServed.set(url, bytes);
}
export function sqlVendorUrl(f){ return new URL(SQL_VENDOR + f, document.baseURI).href; }
/* PGlite: its ES modules, its WebAssembly (the database and initdb), its file system image and the pageinspect extension,
   each checked against the hash build.py recorded before it is used (00c-loader.js lrImport, lrBytes; Phase 2B), and
   handed to PGlite so it fetches nothing itself. Downloaded once per visit; both engines (lab, Playground) share them. */
export function sqlLib(){
  const bytes = f=> lrBytes(SQL_VENDOR + f);
  if(!sqlEng.lib) sqlEng.lib = Promise.all([lrImport(SQL_VENDOR + 'index.js'), lrImport(SQL_VENDOR + 'contrib/pageinspect.js'),
    bytes('pglite.wasm').then(b=> WebAssembly.compile(b)), bytes('initdb.wasm').then(b=> WebAssembly.compile(b)), bytes('pglite.data'), bytes('pageinspect.tar.gz')])
    .then(([m, pi, wasm, initdb, data, ext])=>{
      /* PGlite fetches the extension's archive itself (fetch(bundlePath)); its address answers with the checked copy */
      sqlServe(sqlVendorUrl('pageinspect.tar.gz'), ext);
      return {PGlite:m.PGlite, wasm, initdb, data: new Blob([data]),
        pageinspect: {...pi.pageinspect, setup: async ()=> ({bundlePath: new URL(sqlVendorUrl('pageinspect.tar.gz'))})}};
    })
    .catch(e=>{ sqlEng.lib = null; throw new Error('The database engine could not be downloaded (' + (e && e.message || e) + '). Check your connection and try again.'); });
  return sqlEng.lib;
}
export async function sqlCreate(dataDir, image){
  const {PGlite, pageinspect, wasm, initdb, data} = await sqlLib();
  const opts = {extensions:{pageinspect}, pgliteWasmModule: wasm, initdbWasmModule: initdb, fsBundle: data};
  const db = await PGlite.create(dataDir ? {dataDir, ...opts} : image ? {...opts, loadDataDir: image} : opts);
  await db.exec('CREATE EXTENSION IF NOT EXISTS pageinspect');
  return db;
}
/* the error PostgreSQL raised, as the learner should see it */
export function sqlErr(e){
  return { message: e && e.message || String(e), detail: e && e.detail || '', hint: e && e.hint || '', code: e && e.code || '',
    position: e && e.position ? +e.position : 0 };
}
/* split a script into statements the way psql would: semicolons outside quotes, comments and dollar-quoted bodies */
export function sqlSplit(src){
  const out = []; let i = 0, start = 0, n = src.length;
  const push = end=>{ const t = src.slice(start, end); if(t.replace(/--[^\n]*|\/\*[\s\S]*?\*\//g, '').trim()) out.push({sql:t.trim(), at:start + t.length - t.trimStart().length}); };
  while(i < n){
    const c = src[i], d = src[i + 1];
    if(c==='-' && d==='-'){ const e = src.indexOf('\n', i); i = e < 0 ? n : e + 1; continue; }
    if(c==='/' && d==='*'){ const e = src.indexOf('*/', i + 2); i = e < 0 ? n : e + 2; continue; }
    if(c==="'" || c==='"'){ let j = i + 1; while(j < n){ if(src[j]===c){ if(src[j + 1]===c){ j += 2; continue; } break; } j++; } i = j + 1; continue; }
    if(c==='$'){ const m = /^\$[A-Za-z_]*\$/.exec(src.slice(i)); if(m){ const e = src.indexOf(m[0], i + m[0].length); i = e < 0 ? n : e + m[0].length; continue; } }
    if(c===';'){ push(i); start = i + 1; }
    i++;
  }
  push(n);
  return out;
}
/* run a script one statement at a time and report each: rows, the command tag, how long it took, or the error.
   A failed statement stops the script, like psql with ON_ERROR_STOP. */
export async function sqlRunScript(db, src){
  const out = [];
  for(const st of sqlSplit(src)){
    const t0 = performance.now();
    try{
      const r = await db.query(st.sql, [], {rowMode:'array'});
      out.push({sql:st.sql, at:st.at, ms:performance.now() - t0, fields:(r.fields || []).map(f=> ({name:f.name, type:f.dataTypeID})), rows:r.rows || [],
        affected:r.affectedRows, cmd:sqlCommand(st.sql)});
    }catch(e){
      out.push({sql:st.sql, at:st.at, ms:performance.now() - t0, err:sqlErr(e)});
      break;
    }
  }
  return out;
}
export function sqlCommand(s){ const m = /^\s*(?:\(\s*)*(\w+)(?:\s+(\w+))?/i.exec(s.replace(/^(\s*(--[^\n]*\n|\/\*[\s\S]*?\*\/))*/, '')); if(!m) return ''; const a = m[1].toUpperCase(), b = (m[2] || '').toUpperCase();
  return ['CREATE', 'DROP', 'ALTER'].includes(a) && b ? a + ' ' + b : a; }
/* the Playground's database: kept in IndexedDB, with every dataset in its own schema */
export function sqlPlayDb(){
  if(!sqlEng.play) sqlEng.play = (async()=>{
    await sqlRelease('lab');
    let db;
    try{ db = await sqlCreate('idb://learnersroom-sql-playground'); }
    catch(e){ console.warn('IndexedDB storage is not available, so the Playground keeps its tables only until the page closes:', e && e.message); db = await sqlCreate(); db.lrMemoryOnly = true; }
    for(const d of SQL_DATASETS) await sqlEnsureDataset(db, d.id);
    sqlEng.open.play = db;
    return db;
  })().catch(e=>{ sqlEng.play = null; throw e; });
  return sqlEng.play;
}
export async function sqlEnsureDataset(db, id, fresh){
  const d = SQL_DATASETS.find(x=> x.id===id);
  const has = (await db.query('SELECT 1 FROM pg_namespace WHERE nspname = $1', [id])).rows.length;
  if(has && !fresh) return;
  await db.exec(`DROP SCHEMA IF EXISTS ${id} CASCADE; CREATE SCHEMA ${id}; SET search_path TO ${id}, public;\n${d.sql}\nRESET search_path;`);
}
/* a scratch database for one lesson or problem: the shared lab engine, wiped and set up again for each use */
export function sqlLabDb(){
  if(!sqlEng.lab) sqlEng.lab = (async()=>{ await sqlRelease('play');
    let db = null;
    if(sqlEng.labImg){ try{ db = await sqlCreate(null, sqlEng.labImg); db.lrFromImage = true; }catch(e){ sqlEng.labImg = null; console.warn('The saved lab database could not be used; starting a new one:', e && e.message); } }
    if(!db){ db = await sqlCreate(); sqlEng.labGlobals = JSON.stringify((await db.query(SQL_GLOBALS)).rows[0]); }
    sqlEng.open.lab = db; return db; })().catch(e=>{ sqlEng.lab = null; throw e; });
  return sqlEng.lab;
}
/* uses of the lab are queued, so one lesson's setup can never interleave with another's queries */
export function sqlLab(setup, fn){
  const job = sqlEng.labQ.then(async()=>{ sqlEng.labBusy++; try{
    const db = await sqlLabDb();
    if(db.isInTransaction && db.isInTransaction()) await db.exec('ROLLBACK');
    await sqlWipe(db);
    if(setup) await db.exec(setup);
    return await fn(db);
  } finally { sqlEng.labBusy--; } });
  sqlEng.labQ = job.catch(()=>{});
  return job;
}
/* the setup text for a lesson: a dataset's tables (into public), its own SQL, or both */
export function sqlSetupOf(x){
  const d = x.dataset ? SQL_DATASETS.find(s=> s.id===x.dataset) : null;
  return (d ? d.sql + '\n' : '') + (x.setup || '');
}
/* EXPLAIN (ANALYZE, BUFFERS) of one statement, as PostgreSQL's JSON plan. A statement that writes is run inside a
   transaction that is rolled back, so asking for its plan never changes the data. */
export async function sqlExplain(db, sql, analyze){
  const writes = /^\s*(insert|update|delete|merge)\b/i.test(sql);
  const opts = analyze===false ? 'FORMAT JSON' : 'ANALYZE, BUFFERS, FORMAT JSON';
  const inTx = db.isInTransaction && db.isInTransaction();
  if(writes && !inTx) await db.exec('BEGIN');
  try{
    const r = await db.query(`EXPLAIN (${opts}) ${sql.replace(/;\s*$/, '')}`);
    const v = r.rows[0]['QUERY PLAN'];
    return (typeof v==='string' ? JSON.parse(v) : v)[0];
  } finally { if(writes && !inTx) await db.exec('ROLLBACK'); }
}
/* the numbers a learner compares: what the plan read and how long it took */
export function sqlPlanTotals(p){
  const all = []; (function walk(n){ all.push(n); (n.Plans || []).forEach(walk); })(p.Plan);
  const sum = k=> all.reduce((s, n)=> s + (n[k] || 0) * (k.startsWith('Rows Removed') ? n['Actual Loops'] || 1 : 1), 0);
  return { ms: p['Execution Time'], planMs: p['Planning Time'], hit: p.Plan['Shared Hit Blocks'] || 0, read: p.Plan['Shared Read Blocks'] || 0,
    pages: (p.Plan['Shared Hit Blocks'] || 0) + (p.Plan['Shared Read Blocks'] || 0), rows: p.Plan['Actual Rows'], removed: sum('Rows Removed by Filter'),
    cost: p.Plan['Total Cost'], nodes: all.map(n=> n['Node Type']) };
}
export function sqlFmt(v){
  if(v===null || v===undefined) return null;
  if(v instanceof Date){ const iso = v.toISOString(); return iso.endsWith('T00:00:00.000Z') ? iso.slice(0, 10) : iso.replace('T', ' ').replace(/\.000Z$|Z$/, ''); }
  if(Array.isArray(v)) return '{' + v.map(x=> x===null ? 'NULL' : sqlFmt(x)).join(',') + '}';
  if(typeof v==='object') return JSON.stringify(v);
  return String(v);
}
window.LR_SQL = { engines: ()=> Object.keys(sqlEng.open), labState: ()=> ({image: !!sqlEng.labImg, fromImage: !!(sqlEng.open.lab && sqlEng.open.lab.lrFromImage)}), lib: sqlLib, play: sqlPlayDb, lab: sqlLab, run: sqlRunScript, explain: sqlExplain, totals: sqlPlanTotals, split: sqlSplit, ensure: sqlEnsureDataset };
