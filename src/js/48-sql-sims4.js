/* =====================================================================
   SQL Level 4: transactions, row versions and the write-ahead log (real PostgreSQL)

   versions  runs a script one statement at a time and, after each, reads every row version stored in one table's
             pages with pageinspect (heap_page_item_attrs): the slot, the values, the transaction that made it (xmin),
             the one that ended or locked it (xmax), and what pg_xact_status says about each. It also measures the
             write-ahead log PostgreSQL wrote for the statement (pg_current_wal_lsn before and after).
             "Another session would see" is worked out from those real xmin/xmax states with PostgreSQL's
             visibility rule; PGlite has one connection, so no second session runs, and the stage says so.
   ===================================================================== */
import { esc } from './00-core.js';
import { sqInline } from './00e-ui.js';
import { sqlCommand, sqlErr, sqlFmt, sqlLab, sqlSetupOf, sqlSplit } from './41-sql-db.js';
import { sqArrow, sqStage, sqStmtCard, sqTbl } from './44-sql-learn.js';
import { SQL_SIMS, sqIdent, sqLineOf, sqMeta, sqPl, sqQ, sqSplitList, sqTables } from './45-sql-sims.js';
import { SQ_FAIL, sqShort } from './46-sql-sims2.js';
import { sqBars, sqInspect } from './47-sql-sims3.js';
export const SQ_LOCK_ONLY = 0x0080;   /* HEAP_XMAX_LOCK_ONLY: xmax is a row lock (SELECT … FOR UPDATE), not a delete */
export function sqAttr(bytes, type){
  if(bytes==null) return null;
  const b = Array.from(bytes);
  if(/^(integer|smallint|bigint)$/.test(type)){
    const n = type==='smallint' ? 2 : type==='integer' ? 4 : 8; let v = 0n;
    for(let i = n - 1; i >= 0; i--) v = (v << 8n) | BigInt(b[i] || 0);
    if(v >= 1n << BigInt(n * 8 - 1)) v -= 1n << BigInt(n * 8);
    return Number(v);
  }
  if(type==='boolean') return b[0] ? 'true' : 'false';
  if(/^(text|character varying)$/.test(type)){
    if(b[0] & 1) return new TextDecoder().decode(new Uint8Array(b.slice(1, b[0] >> 1)));
    const len = ((b[0] | b[1] << 8 | b[2] << 16 | b[3] << 24) >>> 2) - 4;
    return new TextDecoder().decode(new Uint8Array(b.slice(4, 4 + len)));
  }
  return '…';
}
/* every version of every row in the table, page by page */
export async function sqVersions(db, T){
  const q = T.q.replace(/'/g, "''");
  const cols = (await db.query(`SELECT attname AS n, format_type(atttypid, atttypmod) AS t, attnum AS i, attisdropped AS d FROM pg_attribute WHERE attrelid = '${q}'::regclass AND attnum > 0 ORDER BY attnum`)).rows;
  const pages = Math.ceil(Number((await db.query(`SELECT pg_relation_size('${q}') AS b`)).rows[0].b) / 8192);
  const out = [];
  for(let blk = 0; blk < pages; blk++){
    const r = (await db.query(`SELECT lp, lp_flags, t_xmin::text AS xmin, t_xmax::text AS xmax, t_ctid::text AS ctid, t_infomask AS im, t_attrs AS a,
        CASE WHEN t_xmin IS NULL OR t_xmin::text::bigint < 3 THEN NULL ELSE pg_xact_status(t_xmin::text::xid8) END AS xs,
        CASE WHEN t_xmax IS NULL OR t_xmax::text = '0' THEN NULL ELSE pg_xact_status(t_xmax::text::xid8) END AS ms
      FROM heap_page_item_attrs(get_raw_page('${q}', ${blk}), '${q}'::regclass) ORDER BY lp`)).rows;
    r.forEach(x=>{
      const vals = cols.filter(c=> !c.d).map(c=> x.a ? (c.i - 1 < x.a.length ? sqAttr(x.a[c.i - 1], c.t) : null) : null);
      out.push({k:`v:${blk},${x.lp}`, slot:`(${blk},${x.lp})`, flags:x.lp_flags, xmin:x.xmin, xmax:x.xmax && x.xmax!=='0' ? x.xmax : null,
        lock:!!(x.im & SQ_LOCK_ONLY), xs:x.xs, ms:x.ms, next:x.ctid, vals, short:x.a && x.a.length < cols.length});
    });
  }
  return {cols:cols.filter(c=> !c.d).map(c=> c.n), list:out};
}
/* PostgreSQL's visibility rule for a session that starts now (no snapshot of its own yet) */
export function sqSeen(v){
  if(v.flags!==1) return false;
  if(v.xs && v.xs!=='committed') return false;
  if(!v.xmax || v.lock) return true;
  return v.ms!=='committed';
}
export const SQ_XS = {committed:'✓', aborted:'✗', 'in progress':'…'};
SQL_SIMS.versions = {
  async build(C, sql){
    const stmts = sqlSplit(sql);
    if(!stmts.length) throw new Error('Write at least one SQL statement.');
    if(stmts.length > 24) throw new Error('This simulation shows up to 24 statements. Run longer scripts in the Playground.');
    const authored = sql.trim()===C.sql.trim() ? C.steps || [] : [];
    return sqlLab(sqlSetupOf(C), async db=>{
      await sqInspect(db);
      const tbls = await sqTables(db);
      const T = tbls.find(t=> t.name===C.watch?.[0]) || tbls[0];
      if(!T) throw new Error('This simulation needs a table to watch. Create one in the setup.');
      if(Number((await db.query(`SELECT pg_relation_size('${T.q.replace(/'/g, "''")}') AS b`)).rows[0].b) > 8192 * 2) throw new Error('This simulation draws tables of up to 2 pages.');
      const steps = [], c = {tx:0, wal:0, dead:0};
      let V = await sqVersions(db, T), tx = null, failed = false;
      const view = (o={})=>{
        const rows = V.list.map(v=>{
          const freed = v.flags!==1, seen = sqSeen(v);
          const made = v.xmin ? `${v.xmin}${v.xs ? ' ' + (SQ_XS[v.xs] || '') : ''}` : '';
          const ended = v.xmax ? `${v.lock ? 'lock ' : ''}${v.xmax}${v.ms ? ' ' + (SQ_XS[v.ms] || '') : ''}` : '';
          const cls = freed ? 'gone' : o.cls && o.cls[v.k] ? o.cls[v.k] : !seen ? 'dim' : '';
          return {k:v.k, v:[v.slot, ...(freed ? V.cols.map(()=> '') : v.vals), freed ? 'space freed by VACUUM' : made, freed ? '' : ended || '—'],
            cls, tag:freed ? 'freed' : !seen ? (v.xs==='aborted' ? 'rolled back' : v.xs==='in progress' ? 'not committed' : 'old version') : v.lock ? 'locked' : 'visible', tagc:freed || !seen ? 'bad' : 'ok'};
        });
        const tblV = sqTbl({name:`every version stored in ${T.name}`, cap:`${sqPl(V.list.filter(v=> v.flags===1).length, 'version')} on ${sqPl(new Set(V.list.map(v=> v.slot.split(',')[0])).size, 'page')}`,
          cols:['slot', ...V.cols, 'xmin', 'xmax'], rows, empty:'no rows yet'});
        const seen = V.list.filter(sqSeen);
        const other = sqTbl({name:'another session would see', cap:sqPl(seen.length, 'row'), cols:V.cols, rows:seen.map(v=> ({k:'o' + v.k, v:v.vals})), empty:'no rows'});
        const chip = `<p class="sq-txc ${tx ? (failed ? 'bad' : 'on') : ''}" data-k="txchip">${tx ? (failed ? `Transaction ${tx} failed: only ROLLBACK is accepted now` : `Inside transaction ${tx}: changes are not committed yet`) : 'No open transaction: each statement commits on its own'}${o.wal!=null ? ` <span>WAL written: ${o.wal.toLocaleString('en-US')} bytes</span>` : ''}</p>`;
        const key = `<p class="sq-vkey">xmin = transaction that made the version, xmax = the one that ended (or locked) it. ✓ committed · ✗ rolled back · … still open</p>`;
        return sqStage([`<div class="sq-vers">${tblV}${key}${sqArrow('visibility rule')}${other}</div>`], {top:chip + (o.stmt || '')});
      };
      steps.push({view:view(), lines:[], label:'', c:{...c}, note:C.intro ? sqInline(C.intro) : `PostgreSQL keeps <code>${esc(T.name)}</code> as row <b>versions</b> in its pages. Each version records the transaction that made it (xmin) and the one that ended it (xmax).`});
      for(let j = 0; j < stmts.length; j++){
        const st = stmts[j], A = authored[j] || {}, cmd = sqlCommand(st.sql);
        const lines = Array.from({length:st.sql.split('\n').length}, (_, i)=> sqLineOf(sql, st.at) + i);
        const before = V, inFail = failed;
        const lsn0 = inFail ? null : (await db.query('SELECT pg_current_wal_lsn()::text AS l')).rows[0].l;
        let res = null, err = null;
        try{ res = await sqQ(db, st.sql); }catch(e){ err = sqlErr(e); }
        if(A.expect && (A.expect==='error')!==!!err) throw new Error(`Lesson check failed at statement ${j + 1}: expected ${A.expect}, PostgreSQL ${err ? 'raised: ' + err.message : 'accepted it'}.`);
        const open = db.isInTransaction ? db.isInTransaction() : false;
        if(err && open) failed = true;
        if(!open){ if(tx) c.tx++; tx = null; failed = false; } else if(/^ROLLBACK/.test(cmd) && !err) failed = false;
        let wal = null;
        if(!failed){
          if(open && !tx) tx = (await db.query('SELECT txid_current_if_assigned()::text AS t')).rows[0].t;
          V = await sqVersions(db, T);
          if(open && !tx){ const t = (await db.query('SELECT txid_current_if_assigned()::text AS t')).rows[0].t; if(t) tx = t; }
          if(lsn0) wal = Number((await db.query(`SELECT pg_wal_lsn_diff(pg_current_wal_lsn(), '${lsn0}') AS d`)).rows[0].d);
        }
        if(wal) c.wal += wal;
        c.dead = V.list.filter(v=> v.flags===1 && !sqSeen(v) && v.xmax && v.ms==='committed').length;
        const was = new Map(before.list.map(v=> [v.k, v])), cls = {};
        V.list.forEach(v=>{ const p = was.get(v.k); if(!p) cls[v.k] = 'new'; else if(p.xmax!==v.xmax || p.xs!==v.xs || p.ms!==v.ms || p.flags!==v.flags) cls[v.k] = 'upd'; });
        const tag = err ? null : cmd==='SELECT' ? sqPl(res.rows.length, 'row') + ' returned' : /^(INSERT|UPDATE|DELETE)$/.test(cmd) ? sqPl(res.affectedRows, 'row') + ' ' + ({INSERT:'inserted', UPDATE:'updated', DELETE:'deleted'})[cmd] : cmd;
        const stmt = sqStmtCard(st.sql, err ? {kind:'bad', msg:err.message} : {kind:'ok', msg:tag});
        const made = V.list.filter(v=> cls[v.k]==='new'), ended = V.list.filter(v=> cls[v.k]==='upd');
        const locked = V.list.filter(v=> cls[v.k]==='upd' && v.lock).length;
        const auto = err && inFail ? 'Ignored. The transaction has already failed, so PostgreSQL refuses everything except ROLLBACK.'
          : err ? `PostgreSQL rejects it: <b>${esc(err.message)}</b>.${failed ? ' The whole transaction is now failed: nothing more runs until ROLLBACK.' : ''}`
          : cmd==='SELECT' && locked ? `${sqPl(locked, 'row')} locked. PostgreSQL writes this transaction's id into the row's xmax as a <b>lock</b>, not a delete: anyone else who tries to change it must wait.`
          : cmd==='SELECT' ? `This session sees ${sqPl(res.rows.length, 'row')}${tx && V.list.some(v=> v.xs==='in progress') ? ', including its own changes that are not committed yet' : ''}.`
          : inFail && !open && /^(ROLLBACK|ABORT|COMMIT|END)$/.test(cmd) ? `The failed transaction ends. Every version it made is marked rolled back, so no session will ever see them.`
          : inFail && open && /^ROLLBACK/.test(cmd) ? 'Back to the savepoint. Only the work after it is undone (its sub-transaction is marked rolled back), and the transaction can carry on.'
          : cmd==='BEGIN' || cmd==='START TRANSACTION' ? 'A transaction starts. Nothing is committed until COMMIT.'
          : cmd==='COMMIT' || cmd==='END' ? `Commit. PostgreSQL records the transaction as committed${wal ? ` and writes ${wal.toLocaleString('en-US')} bytes to the WAL` : ''}; its versions are now what every new session sees.`
          : /^ROLLBACK/.test(cmd) && open ? 'Back to the savepoint. The versions made after it belonged to a sub-transaction, which is now marked rolled back; the transaction itself carries on.'
          : /^SAVEPOINT/.test(cmd) ? 'A savepoint: a bookmark inside the transaction that you can roll back to without losing the work before it.'
          : cmd==='ROLLBACK' ? 'Rollback. Nothing is erased: PostgreSQL marks the transaction as rolled back, and its versions simply stop counting.'
          : /^VACUUM/.test(cmd) ? `VACUUM frees the slots of versions no session can see any more.`
          : made.length || ended.length ? `${made.length ? `${sqPl(made.length, 'new version')} written` : ''}${made.length && ended.length ? '; ' : ''}${ended.length ? `${sqPl(ended.length, 'version')} stamped with an xmax` : ''}. ${tx ? 'Not committed yet, so another session still sees the old versions.' : ''}`
          : `Done.`;
        const o = {cls, stmt, wal};
        if(cmd==='SELECT' && res && res.fields && res.fields.length){ o.stmt += sqTbl({name:'this session sees', cap:sqPl(res.rows.length, 'row'), cols:res.fields.map(f=> f.name), rows:res.rows.slice(0, 6).map((r, i)=> ({k:'res' + i, v:r}))}); }
        steps.push({view:view(o), note:A.say ? sqInline(A.say) : auto, why:A.why, lines, label:st.sql.split('\n')[0].slice(0, 44), c:{...c}});
      }
      return {steps, counters:[['tx', 'Transactions finished'], ['wal', 'WAL bytes written'], ['dead', 'Old versions waiting for VACUUM']],
        sideTitle:'What PostgreSQL recorded'};
    });
  },
};

/* ---------- sessions: two sessions at once (teaching model) ----------
   PGlite has a single connection, so two real sessions cannot run side by side. This model applies PostgreSQL's
   documented rules (MVCC snapshots, READ COMMITTED vs REPEATABLE READ, row locks, waiting, deadlock and
   serialization errors) to one table. Every value is still computed by real PostgreSQL: each statement runs on a
   private copy of the rows that session can see. At the end, the committed transactions are replayed one after
   another, in commit order, on real PostgreSQL, and the model's final table must match. */
export const SQ_ISO = {'read uncommitted':'read committed', 'read committed':'read committed', 'repeatable read':'repeatable read'};
export function sqSessParse(sql){
  return sqlSplit(sql).map(st=>{
    const m = /^([AB])\s*:\s*([\s\S]+)$/i.exec(st.sql);
    if(!m) throw new Error('Start every statement with the session that runs it, A: or B:. For example: A: BEGIN;');
    return {who:m[1].toUpperCase(), sql:m[2].trim(), at:st.at};
  });
}
SQL_SIMS.sessions = {
  async build(C, sql){
    const list = sqSessParse(sql);
    if(list.length > 30) throw new Error('This simulation shows up to 30 statements.');
    const authored = sql.trim()===C.sql.trim() ? C.steps || [] : [];
    return sqlLab(sqlSetupOf(C), db=> SQL_SIMS.sessions.run(db, C, sql, list, authored));
  },
  async run(db, C, sql, list, authored){
    await db.exec('DROP SCHEMA IF EXISTS sq_a CASCADE; DROP SCHEMA IF EXISTS sq_b CASCADE;');
    try{ return await SQL_SIMS.sessions.model(db, C, sql, list, authored); }
    finally { await db.exec('SET search_path TO public; DROP SCHEMA IF EXISTS sq_a CASCADE; DROP SCHEMA IF EXISTS sq_b CASCADE;'); }
  },
  async model(db, C, sql, list, authored){
    const tbls = await sqTables(db);
    const T = tbls.find(t=> t.name===C.watch?.[0]) || tbls[0];
    if(!T) throw new Error('This simulation needs one table in the setup.');
    const M = await sqMeta(db, T), cols = M.cols, tn = sqIdent(T.name);
    const key = r=> M.pk.length ? M.pk.map(p=> sqlFmt(r[p])).join('|') : JSON.stringify(r);
    const start = (await db.query(`SELECT row_to_json(x) AS r FROM ${T.q} x${M.pk.length ? ' ORDER BY ' + M.pk.map(sqIdent).join(', ') : ''}`)).rows.map(x=> x.r);
    if(start.length > 12) throw new Error('This simulation draws tables of up to 12 rows.');
    for(const s of ['sq_a', 'sq_b']) await db.exec(`DROP SCHEMA IF EXISTS ${s} CASCADE; CREATE SCHEMA ${s}; CREATE TABLE ${s}.${tn} (LIKE ${T.q} INCLUDING DEFAULTS INCLUDING CONSTRAINTS INCLUDING INDEXES);`);
    let vn = 0, nextX = 101;
    const vers = start.map(r=> ({k:'mv' + (vn++), row:key(r), r, xmin:100, xmax:null, lock:null}));
    const tx = {100:'committed'}, order = [];
    const S = {A:{n:'A', sch:'sq_a', xid:null, iso:'read committed', snap:null, st:'idle', wait:null, writes:[], last:null, res:null},
               B:{n:'B', sch:'sq_b', xid:null, iso:'read committed', snap:null, st:'idle', wait:null, writes:[], last:null, res:null}};
    const c = {commit:0, wait:0, fail:0};
    const active = ()=> new Set(Object.keys(tx).filter(x=> tx[x]==='active').map(Number));
    const snapOf = s=> ({top:nextX, act:new Set([...active()].filter(x=> x!==s.xid))});
    const done = (x, snap)=> tx[x]==='committed' && !snap.act.has(x) && x < snap.top;
    const sees = (v, s, snap)=>{
      const mine = x=> s.xid!=null && x===s.xid;
      if(!(mine(v.xmin) || done(v.xmin, snap))) return false;
      if(v.xmax==null || tx[v.xmax]==='aborted') return true;
      if(mine(v.xmax)) return false;
      return !done(v.xmax, snap);
    };
    const newSee = v=> tx[v.xmin]==='committed' && (v.xmax==null || tx[v.xmax]!=='committed');
    /* run SQL on the session's private copy of the rows it can see; returns the copy's ctid for each version */
    const load = async (s, rows)=>{
      await db.exec(`TRUNCATE ${s.sch}.${tn}`);
      const at = new Map();
      for(const v of rows){ const r = await db.query(`INSERT INTO ${s.sch}.${tn} SELECT * FROM json_populate_record(null::${s.sch}.${tn}, $1) RETURNING ctid::text AS c`, [JSON.stringify(v.r)]); at.set(r.rows[0].c, v); }
      return at;
    };
    const onCopy = async (s, q)=>{ await db.exec(`SET search_path TO ${s.sch}`); try{ return await db.query(q); } finally { await db.exec('SET search_path TO public'); } };
    const visible = (s, snap)=> vers.filter(v=> sees(v, s, snap));
    const endTx = (s, ok)=>{
      if(s.xid!=null){ tx[s.xid] = ok ? 'committed' : 'aborted'; if(ok){ order.push(s.writes); c.commit++; } vers.forEach(v=>{ if(v.lock===s.xid) v.lock = null; }); }
      s.xid = null; s.snap = null; s.writes = [];
    };
    const begin = s=>{ if(s.xid==null){ s.xid = nextX++; tx[s.xid] = 'active'; } };
    const blockerOf = (v, s)=> [v.xmax, v.lock].find(x=> x!=null && x!==s.xid && tx[x]==='active');
    const waitsOn = (s, x)=>{ const o = Object.values(S).find(z=> z.xid===x); return o; };
    const fail = (s, msg, detail)=>{ c.fail++; const wasAuto = s.st==='auto'; endTx(s, false); s.st = wasAuto ? 'idle' : 'failed'; return {err:{message:msg, detail}}; };
    /* one statement for a session; returns {res|err|wait} */
    const exec = async (s, q, snap0)=>{
      const cmd = sqlCommand(q), ql = q.replace(/;\s*$/, '');
      if(s.st==='failed' && !/^(ROLLBACK|ABORT|COMMIT|END)$/.test(cmd)) return {err:{message:'current transaction is aborted, commands ignored until end of transaction block'}};
      if(/^(BEGIN|START TRANSACTION)$/.test(cmd)){
        const m = /isolation\s+level\s+(read\s+uncommitted|read\s+committed|repeatable\s+read|serializable)/i.exec(ql);
        const iso = m ? m[1].toLowerCase().replace(/\s+/g, ' ') : 'read committed';
        if(iso==='serializable') throw new Error('This model covers READ COMMITTED and REPEATABLE READ. SERIALIZABLE adds checks it does not draw.');
        s.iso = SQ_ISO[iso]; s.asked = iso; s.st = 'active'; s.snap = null; return {res:{tag:'BEGIN'}};
      }
      if(/^(COMMIT|END)$/.test(cmd)){ const was = s.st; endTx(s, was!=='failed'); s.st = 'idle'; return {res:{tag:was==='failed' ? 'ROLLBACK' : 'COMMIT'}}; }
      if(/^(ROLLBACK|ABORT)$/.test(cmd)){ endTx(s, false); s.st = 'idle'; return {res:{tag:'ROLLBACK'}}; }
      const auto = s.st==='idle';
      if(auto) s.st = 'auto';
      const snap = snap0 || (s.iso==='repeatable read' && s.snap ? s.snap : snapOf(s));
      if(s.iso==='repeatable read' && !auto) s.snap = snap;
      const finish = r=>{ if(auto){ endTx(s, true); s.st = 'idle'; } return r; };
      const sel = /^\s*SELECT\b/i.test(ql);
      const lockM = sel && /\bFOR\s+(UPDATE|NO\s+KEY\s+UPDATE|SHARE)\b/i.exec(ql);
      if(sel && !lockM){
        const at = await load(s, visible(s, snap));
        const r = await onCopy(s, ql); void at;
        return finish({res:{tag:'SELECT', fields:r.fields.map(f=> f.name), rows:r.rows.map(x=> r.fields.map(f=> x[f.name]))}});
      }
      const um = /^\s*UPDATE\s+([\w."]+)\s+SET\s+([\s\S]+?)(?:\s+WHERE\s+([\s\S]+?))?\s*$/i.exec(ql);
      const dm = /^\s*DELETE\s+FROM\s+([\w."]+)(?:\s+WHERE\s+([\s\S]+?))?\s*$/i.exec(ql);
      const im = /^\s*INSERT\s+INTO\s+([\w."]+)/i.exec(ql);
      const fm = lockM && /\bFROM\s+([\w."]+)(?:\s+(?:AS\s+)?\w+)?(?:\s+WHERE\s+([\s\S]+?))?\s+(?:ORDER\s+BY[\s\S]+?)?FOR\s+/i.exec(ql);
      const tname = (um || dm || im || fm || [])[1];
      if(!tname) throw new Error('The two-session model follows SELECT, SELECT … FOR UPDATE, UPDATE, INSERT and DELETE on one table, plus BEGIN, COMMIT and ROLLBACK.');
      if(tname.replace(/"/g, '')!==T.name) throw new Error(`The two-session model watches one table, ${T.name}.`);
      begin(s);
      if(im){
        await load(s, visible(s, snap));
        let r; try{ r = await onCopy(s, ql.replace(/\s+RETURNING[\s\S]*$/i, '') + ' RETURNING row_to_json(' + tn + ') AS r'); }catch(e){ const er = sqlErr(e); return fail(s, er.message, er.detail); }
        r.rows.forEach(x=> vers.push({k:'mv' + (vn++), row:key(x.r), r:x.r, xmin:s.xid, xmax:null, lock:null}));
        s.writes.push(ql);
        return finish({res:{tag:'INSERT', n:r.rows.length}});
      }
      const where = um ? um[3] : dm ? dm[2] : fm[2];
      const match = async rows=>{ const at = await load(s, rows); const r = await onCopy(s, `SELECT ctid::text AS c FROM ${tn}${where ? ' WHERE ' + where : ''}`); return r.rows.map(x=> at.get(x.c)); };
      let targets = await match(visible(s, snap));
      const touched = [];
      for(let v of targets){
        const b = blockerOf(v, s);
        if(b!=null){
          /* would waiting close a cycle? then PostgreSQL's deadlock detector cancels this statement */
          const o = waitsOn(s, b);
          if(o && o.wait && o.wait.on===s.xid) return fail(s, 'deadlock detected', `Session ${s.n} (tx ${s.xid}) waits for tx ${b}; session ${o.n} (tx ${b}) waits for tx ${s.xid}.`);
          c.wait++; return {wait:b, snap};
        }
        if(v.xmax!=null && v.xmax!==s.xid && tx[v.xmax]==='committed'){
          if(s.iso==='repeatable read') return fail(s, 'could not serialize access due to concurrent update');
          /* READ COMMITTED: follow the row to its newest version and test the WHERE again on it */
          let nv = v; while(nv && nv.xmax!=null && tx[nv.xmax]==='committed') nv = vers.find(x=> x.k===nv.next);
          if(!nv || !(await match([nv])).length) continue;
          v = nv;
        }
        touched.push(v);
      }
      for(const v of touched){
        if(fm){ v.lock = s.xid; continue; }
        if(dm){ v.xmax = s.xid; continue; }
        await load(s, [v]);
        let r; try{ r = await onCopy(s, `UPDATE ${tn} SET ${um[2]} RETURNING row_to_json(${tn}) AS r`); }catch(e){ const er = sqlErr(e); return fail(s, er.message, er.detail); }
        const nv = {k:'mv' + (vn++), row:v.row, r:r.rows[0].r, xmin:s.xid, xmax:null, lock:null};
        v.xmax = s.xid; v.next = nv.k; vers.push(nv);
      }
      if(!fm && touched.length) s.writes.push(ql);
      if(fm){ const at = await load(s, touched); void at; const r = await onCopy(s, ql.replace(/\bFOR\s+(UPDATE|NO\s+KEY\s+UPDATE|SHARE)\b[\s\S]*$/i, ''));
        return finish({res:{tag:'SELECT', fields:r.fields.map(f=> f.name), rows:r.rows.map(x=> r.fields.map(f=> x[f.name])), locked:touched.length}}); }
      return finish({res:{tag:um ? 'UPDATE' : 'DELETE', n:touched.length}});
    };
    const steps = [];
    const vName = v=> `${v.xmin===100 ? 'setup' : 'tx ' + v.xmin}`;
    const view = (o={})=>{
      const rows = vers.map(v=>{
        const st = x=> x==null ? '' : x===100 ? 'committed' : tx[x]==='active' ? 'open' : tx[x]==='aborted' ? 'rolled back' : 'committed';
        const cls = o.cls && o.cls[v.k] || (newSee(v) ? '' : 'dim');
        return {k:v.k, v:[...cols.map(cn=> v.r[cn]), `${vName(v)} · ${st(v.xmin)}`, v.xmax!=null ? `tx ${v.xmax} · ${st(v.xmax)}` : '—'],
          cls, tag:v.lock!=null && tx[v.lock]==='active' ? `locked by ${v.lock}` : !newSee(v) ? (tx[v.xmin]!=='committed' ? 'not committed' : 'old version') : '', tagc:v.lock!=null && tx[v.lock]==='active' ? 'warn' : 'bad'};
      });
      const lane = s=>{
        const chip = s.st==='failed' ? `<b>failed</b>: only ROLLBACK is accepted` : s.wait ? `<b>waiting</b> for tx ${s.wait.on}` : s.xid!=null ? `in tx ${s.xid}` : s.st==='active' ? 'in a transaction' : 'no open transaction';
        const iso = (s.st==='active' || s.xid!=null || s.wait) ? `<small>${esc((s.asked || s.iso).toUpperCase())}</small>` : '';
        const res = s.res && s.res.fields ? sqTbl({name:`${s.n} sees`, cap:sqPl(s.res.rows.length, 'row'), cols:s.res.fields, rows:s.res.rows.map((r, i)=> ({k:`r${s.n}${i}`, v:r})), empty:'no rows'}) : '';
        return `<div class="sq-lane ${s.wait ? 'wait' : s.st==='failed' ? 'bad' : o.who===s.n ? 'cur' : ''}" data-k="lane${s.n}"><p class="sq-lane-h"><span>Session ${s.n}</span>${iso}</p><p class="sq-lane-s">${chip}</p>${s.last ? sqStmtCard(s.last.sql, s.last.st) : ''}${res}</div>`;
      };
      const mid = sqTbl({name:`${T.name}: every version`, cap:'shared by both sessions', cols:[...cols, 'made by', 'ended by'], rows, empty:'no rows'});
      return sqStage([`<div class="sq-lanes">${lane(S.A)}${lane(S.B)}<div class="sq-lane-m">${mid}</div></div>`]);
    };
    steps.push({view:view(), lines:[], label:'', c:{...c}, note:C.intro ? sqInline(C.intro) : `Two sessions, A and B, share the table <code>${esc(T.name)}</code>. Each runs its statements in the order written; a session that must wait stays stuck until the other one finishes.`});
    const tagOf = r=> r.tag==='SELECT' ? (r.locked!=null ? `${sqPl(r.rows.length, 'row')}, ${sqPl(r.locked, 'row')} locked` : sqPl(r.rows.length, 'row') + ' returned') : r.n!=null ? sqPl(r.n, 'row') + ' ' + ({INSERT:'inserted', UPDATE:'updated', DELETE:'deleted'})[r.tag] : r.tag;
    for(let j = 0; j < list.length; j++){
      const {who, sql:q, at} = list[j], s = S[who], other = S[who==='A' ? 'B' : 'A'], A = authored[j] || {};
      const lines = Array.from({length:q.split('\n').length}, (_, i)=> sqLineOf(sql, at) + i);
      if(s.wait) throw new Error(`Session ${who} is still waiting for its previous statement, so it cannot run "${q.split('\n')[0]}" yet. Finish the other session first.`);
      const before = new Map(vers.map(v=> [v.k, {xmax:v.xmax, lock:v.lock, xs:tx[v.xmin], ms:tx[v.xmax]}]));
      const r = await exec(s, q);
      const notes = [];
      if(r.wait!=null){ s.wait = {on:r.wait, sql:q, snap:r.snap}; s.last = {sql:q, st:{kind:'', msg:`waiting for tx ${r.wait}`}}; s.res = null; }
      else { s.last = {sql:q, st:r.err ? {kind:'bad', msg:r.err.message} : {kind:'ok', msg:tagOf(r.res)}}; if(r.res && r.res.fields) s.res = r.res; else if(r.err) s.res = null; }
      if(A.expect){ const got = r.wait!=null ? 'wait' : r.err ? 'error' : 'ok'; if(A.expect!==got) throw new Error(`Lesson check failed at statement ${j + 1}: expected ${A.expect}, the model gave ${got}.`); }
      /* the other session may be released by this commit, rollback or failure */
      if(other.wait && tx[other.wait.on]!=='active'){
        const q2 = other.wait.sql, sn = other.wait.snap; other.wait = null;
        const r2 = await exec(other, q2, sn);
        if(r2.wait!=null){ other.wait = {on:r2.wait, sql:q2, snap:r2.snap}; }
        else { other.last = {sql:q2, st:r2.err ? {kind:'bad', msg:r2.err.message} : {kind:'ok', msg:tagOf(r2.res)}}; if(r2.res && r2.res.fields) other.res = r2.res;
          notes.push(r2.err ? `Session ${other.n} wakes up and its statement fails: <b>${esc(r2.err.message)}</b>.` : `Session ${other.n} stops waiting and its statement finishes: ${esc(tagOf(r2.res))}.`); }
      }
      const cls = {};
      vers.forEach(v=>{ const p = before.get(v.k); if(!p) cls[v.k] = 'new'; else if(p.xmax!==v.xmax || p.lock!==v.lock || p.xs!==tx[v.xmin] || p.ms!==tx[v.xmax]) cls[v.k] = 'upd'; });
      const auto = r.wait!=null ? `Session ${who} must <b>wait</b>: tx ${r.wait} has changed or locked that row and has not finished.`
        : r.err ? `Session ${who}: <b>${esc(r.err.message)}</b>.${r.err.detail ? ' ' + esc(r.err.detail) : ''}`
        : `Session ${who}: ${esc(tagOf(r.res))}.`;
      steps.push({view:view({cls, who}), note:A.say ? sqInline(A.say) : [auto, ...notes].join(' '), why:A.why, lines, label:`${who}: ${q.split('\n')[0].slice(0, 40)}`, c:{...c}});
    }
    if(S.A.wait || S.B.wait) throw new Error('The script ends with a session still waiting. Add the COMMIT or ROLLBACK that releases it.');
    /* replay the committed transactions in commit order on real PostgreSQL; the model must end with the same table */
    for(const w of order){ if(!w.length) continue; await db.exec('BEGIN'); try{ for(const q of w) await db.query(q); await db.exec('COMMIT'); }catch(e){ await db.exec('ROLLBACK'); throw new Error(`${SQ_FAIL} Replaying the committed transactions on real PostgreSQL failed: ${sqlErr(e).message}`); } }
    const real = (await db.query(`SELECT row_to_json(x) AS r FROM ${T.q} x`)).rows.map(x=> JSON.stringify(x.r)).sort();
    const model = vers.filter(newSee).map(v=> JSON.stringify(v.r)).sort();
    if(real.join('\n')!==model.join('\n')) throw new Error(`${SQ_FAIL} The model's final table differs from replaying the committed transactions on real PostgreSQL.`);
    steps[steps.length - 1].side = `<p class="sq-ord-n">Checked: replaying the committed transactions one after another on real PostgreSQL gives exactly this final table.</p>`;
    return {steps, counters:[['commit', 'Transactions committed'], ['wait', 'Times a session waited'], ['fail', 'Statements that failed']], sideTitle:'What the sessions did'};
  },
};

/* ---------- nodes: primaries, replicas, shards and backups (teaching model, real data) ----------
   One browser cannot run several PostgreSQL servers, so each server here is a schema in the same PostgreSQL. Every
   query still runs for real on that server's own copy of the tables. What is modelled is the network around them:
   which server a statement goes to, the change log the primary ships (each committed statement stands in for its
   WAL records), when a replica applies it, a crash, a promotion, a backup and a restore. */
export const SQ_NODE_CMDS = /^(APPLY|CRASH|PROMOTE|TAKE|RESTORE)\b/i;
SQL_SIMS.nodes = {
  async build(C, sql){
    const list = sqlSplit(sql).map(st=>{
      const m = /^([A-Za-z][\w]*)\s*:\s*([\s\S]+)$/.exec(st.sql);
      if(!m) throw new Error('Start every line with the server it goes to, for example primary: or replica:.');
      return {who:m[1].toLowerCase(), sql:m[2].trim(), at:st.at};
    });
    if(list.length > 30) throw new Error('This simulation shows up to 30 statements.');
    const authored = sql.trim()===C.sql.trim() ? C.steps || [] : [];
    return sqlLab(sqlSetupOf(C), async db=>{
      const names = C.nodes || ['primary', 'replica'];
      const drop = ()=> db.exec(names.concat(['backup']).map(n=> `DROP SCHEMA IF EXISTS n_${n} CASCADE;`).join(' ') + ' SET search_path TO public;');
      await drop();
      try{ return await SQL_SIMS.nodes.model(db, C, sql, list, authored, names); } finally { await drop(); }
    });
  },
  async model(db, C, sql, list, authored, names){
    const tbls = await sqTables(db);
    if(!tbls.length) throw new Error('This simulation needs at least one table in the setup.');
    const watch = C.watch ? tbls.filter(t=> C.watch.includes(t.name)) : tbls;
    const shard = C.shard || null;
    const copy = async (from, to, where)=>{
      await db.exec(`DROP SCHEMA IF EXISTS ${to} CASCADE; CREATE SCHEMA ${to};`);
      for(const T of tbls){ const tn = sqIdent(T.name); await db.exec(`CREATE TABLE ${to}.${tn} (LIKE ${from}.${tn} INCLUDING ALL); INSERT INTO ${to}.${tn} SELECT * FROM ${from}.${tn} ${where && where[T.name] ? 'WHERE ' + where[T.name] : ''};`); }
    };
    const N = {};
    for(const [i, n] of names.entries()){
      const where = shard ? {[shard.table]:`abs(hashtext(${sqIdent(shard.key)}::text)) % ${names.length} = ${i}`} : null;
      await copy('public', 'n_' + n, where);
      N[n] = {n, role:shard ? 'shard' : i===0 ? 'primary' : 'replica', up:true, applied:0, i};
    }
    const log = [];                         /* {n, sql}: the primary's committed changes, in order */
    let backup = null;
    const c = {log:0, behind:0, rows:0};
    const on = async (n, q)=>{ await db.exec(`SET search_path TO n_${n}`); try{ return await db.query(q); } finally { await db.exec('SET search_path TO public'); } };
    const snap = async n=>{ const out = []; for(const T of watch){ const r = await sqQ(db, `SELECT * FROM n_${n}.${sqIdent(T.name)} ORDER BY 1`); const f = (await db.query(`SELECT * FROM n_${n}.${sqIdent(T.name)} LIMIT 0`)).fields.map(x=> x.name); out.push({T, cols:f, rows:r.rows}); } return out; };
    const primary = ()=> Object.values(N).find(x=> x.role==='primary' && x.up);
    const shardOf = async v=> Number((await db.query(`SELECT abs(hashtext($1::text)) % ${names.length} AS s`, [String(v)])).rows[0].s);
    const keyIn = q=>{
      if(!shard) return null;
      const k = shard.key.replace(/[^\w]/g, '');
      const w = new RegExp(`\\b${k}\\s*=\\s*('(?:[^']|'')*'|-?\\d+)`, 'i').exec(q);
      if(w) return w[1].replace(/^'|'$/g, '').replace(/''/g, "'");
      const ins = /^\s*INSERT\s+INTO\s+[\w."]+\s*\(([^)]*)\)\s*VALUES\s*\(([^)]*)\)\s*;?\s*$/i.exec(q);
      if(ins){ const cs = ins[1].split(',').map(x=> x.trim().replace(/"/g, '')), vs = sqSplitList(ins[2]); const j = cs.indexOf(k); if(j >= 0) return vs[j].trim().replace(/^'|'$/g, '').replace(/''/g, "'"); }
      return null;
    };
    const steps = [];
    const view = async (o={})=>{
      const boxes = [];
      for(const x of Object.values(N)){
        const tabs = (await snap(x.n)).map(s=> sqTbl({name:s.T.name, cap:sqPl(s.rows.length, 'row'), cols:s.cols, rows:s.rows.map(r=> ({k:`${x.n}:${s.T.name}:${sqlFmt(r[0])}`, v:r, cls:o.cls && o.cls[`${x.n}:${s.T.name}:${sqlFmt(r[0])}`] || ''}))})).join('');
        const lag = x.role==='replica' && x.up ? log.length - x.applied : 0;
        const st = !x.up ? 'down' : x.role==='primary' ? 'primary: takes writes' : x.role==='shard' ? `shard ${x.i} of ${names.length}` : lag ? `${sqPl(lag, 'change')} behind` : 'up to date';
        const res = o.res && o.res[x.n] ? sqTbl(o.res[x.n]) : '';
        boxes.push(`<div class="sq-node ${x.up ? x.role : 'down'} ${o.hot && o.hot.includes(x.n) ? 'cur' : ''}" data-k="node:${x.n}"><p class="sq-node-h"><b>${esc(x.n)}</b><span>${esc(st)}</span></p>${o.stmt && o.stmt[x.n] ? o.stmt[x.n] : ''}${res}${tabs}</div>`);
      }
      const strip = shard ? '' : `<div class="sq-wal" data-k="wal"><p>change log (stands in for the WAL)</p><ol>${log.map((e, i)=> `<li data-k="wal:${i}" class="${o.newLog===i ? 'new' : ''}" title="${esc(e.sql)}">#${i + 1} ${esc(sqShort(e.sql.replace(/\s+/g, ' '), 34))}</li>`).join('') || '<li class="none">empty</li>'}</ol>${backup ? `<p class="sq-bk-n">backup taken after change #${backup.at}</p>` : ''}</div>`;
      return sqStage([`${strip}<div class="sq-nodes" style="--n:${names.length}">${boxes.join('')}</div>`], {top:o.router || ''});
    };
    steps.push({view:await view(), lines:[], label:'', c:{...c}, note:C.intro ? sqInline(C.intro) : (shard ? `<code>${esc(shard.table)}</code> is split across ${names.length} shards by a hash of <code>${esc(shard.key)}</code>, computed by PostgreSQL's <code>hashtext</code>.` : names.length > 1 ? `One primary takes the writes; ${names.length===2 ? 'a replica copies' : sqPl(names.length - 1, 'replica') + ' copy'} its changes.` : 'One server takes every read and write.')});
    for(let j = 0; j < list.length; j++){
      const {who, sql:q, at} = list[j], A = authored[j] || {};
      const lines = Array.from({length:q.split('\n').length}, (_, i)=> sqLineOf(sql, at) + i);
      const o = {stmt:{}, res:{}, cls:{}, hot:[]};
      let auto = '', err = null;
      const cmd = (SQ_NODE_CMDS.exec(q) || [])[1];
      const before = {}; for(const x of Object.values(N)) before[x.n] = new Map((await snap(x.n)).flatMap(s=> s.rows.map(r=> [`${x.n}:${s.T.name}:${sqlFmt(r[0])}`, JSON.stringify(r)])));
      if(who==='backup'){
        const p = primary(); if(!p) throw new Error('There is no primary to back up.');
        if(/^TAKE/i.test(q)){ await copy('n_' + p.n, 'n_backup', null); backup = {at:log.length}; auto = `A full backup copies every table from <b>${esc(p.n)}</b>, up to change #${log.length}. The change log keeps growing after it.`; }
        else throw new Error('backup: takes TAKE.');
      } else if(who==='router' || (shard && !N[who])){
        if(!shard) throw new Error('router: is for sharded lessons.');
        const k = keyIn(q), sel = /^\s*SELECT\b/i.test(q);
        const targets = k!=null ? [names[await shardOf(k)]] : sel ? names : null;
        if(!targets) throw new Error(`A write without ${shard.key} = … cannot be routed to one shard.`);
        o.hot = targets;
        o.router = sqStmtCard(q) + `<p class="sq-route" data-k="route">${k!=null ? `router: hash(${esc(shard.key)} = ${esc(k)}) → <b>${esc(targets[0])}</b>` : `router: no ${esc(shard.key)} in the query, so it asks <b>every shard</b>`}</p>`;
        const parts = [];
        for(const t of targets){
          try{ const r = await on(t, q); if(!(r.fields && r.fields.length)) o.stmt[t] = `<p class="sq-node-ok">${sqPl(r.affectedRows || 0, 'row')} written here</p>`;
            if(r.fields && r.fields.length){ o.res[t] = {name:'answer', cap:sqPl(r.rows.length, 'row'), cols:r.fields.map(f=> f.name), rows:r.rows.slice(0, 6).map((x, i)=> ({k:`res:${t}:${i}`, v:r.fields.map(f=> x[f.name])}))}; parts.push(r); }
            else { await db.query(q); }
          }catch(e){ err = sqlErr(e); o.stmt[t] = sqStmtCard(q, {kind:'bad', msg:err.message}); }
        }
        if(!err && sel && targets.length > 1){
          const whole = await db.query(q);
          const got = parts.flatMap(r=> r.rows.map(x=> JSON.stringify(r.fields.map(f=> sqlFmt(x[f.name]))))).sort(), want = whole.rows.map(x=> JSON.stringify(whole.fields.map(f=> sqlFmt(x[f.name])))).sort();
          const same = got.join('\n')===want.join('\n');
          auto = `The query goes to all ${names.length} shards. ${same ? `Putting their rows together gives exactly the answer of the whole table (${sqPl(want.length, 'row')}).` : `Each shard answers only for its own rows, so their answers must be <b>combined</b> by the router: run on the whole table, the answer is ${want.length===1 ? `<code>${esc(JSON.parse(want[0]).join(', '))}</code>` : sqPl(want.length, 'row')}, not the shards' answers stuck together.`}`;
        } else if(!err) auto = k!=null ? `Only <b>${esc(targets[0])}</b> is asked. The other shards do no work at all.` : '';
      } else {
        const x = N[who]; if(!x) throw new Error(`There is no server called ${who}. This lesson has ${names.join(', ')}.`);
        o.hot = [who];
        if(cmd==='CRASH'){ x.up = false; auto = `<b>${esc(who)}</b> crashes. Anything sent to it now fails.`; }
        else if(cmd==='PROMOTE'){
          if(x.role!=='replica' || !x.up) throw new Error('Only a running replica can be promoted.');
          const lost = log.length - x.applied;
          Object.values(N).forEach(y=>{ if(y.role==='primary') y.role = 'old primary'; });
          x.role = 'primary'; log.splice(x.applied); c.log = log.length;
          Object.values(N).forEach(y=>{ if(y.role==='replica') y.applied = Math.min(y.applied, log.length); });
          auto = `<b>${esc(who)}</b> is promoted and takes the writes from now on.${lost ? ` It had not applied the last ${sqPl(lost, 'change')}, so ${lost===1 ? 'that change is' : 'those changes are'} <b>lost</b>.` : ' It had applied every change, so nothing is lost.'}`;
        }
        else if(cmd==='APPLY'){
          if(x.role!=='replica') throw new Error('APPLY is for a replica.');
          const todo = log.slice(x.applied); for(const e of todo) await on(who, e.sql); x.applied = log.length;
          auto = todo.length ? `<b>${esc(who)}</b> applies ${sqPl(todo.length, 'change')} from the log, in order. It now matches the primary.` : `${esc(who)} has nothing new to apply.`;
        }
        else if(cmd==='RESTORE'){
          if(!backup) throw new Error('Take a backup first: backup: TAKE;');
          const m = /UNTIL\s+(\d+)/i.exec(q), until = m ? Math.min(+m[1], log.length) : log.length;
          if(until < backup.at) throw new Error(`The backup already contains change #${backup.at}; restore can only replay forward from it.`);
          await copy('n_backup', 'n_' + who, null);
          for(const e of log.slice(backup.at, until)) await on(who, e.sql);
          x.up = true; x.role = 'primary'; x.applied = until;
          Object.values(N).forEach(y=>{ if(y!==x && y.role==='primary') y.role = 'old primary'; });
          auto = `<b>${esc(who)}</b> is rebuilt from the backup, then replays changes #${backup.at + 1} to #${until} from the log${until < log.length ? `, and stops before #${until + 1}` : ''}.`;
        }
        else if(!x.up){ err = {message:`could not connect to server "${who}": it is down`}; }
        else {
          const write = !/^\s*(SELECT|WITH|SHOW|EXPLAIN)\b/i.test(q);
          if(write && x.role!=='primary' && x.role!=='shard') err = {message:'cannot execute ' + sqlCommand(q) + ' in a read-only transaction'};
          else {
            try{
              const r = await on(who, q);
              if(write && x.role==='primary'){ log.push({sql:q}); o.newLog = log.length - 1; c.log = log.length;
                if(C.sync) for(const y of Object.values(N)) if(y.role==='replica' && y.up){ for(const e of log.slice(y.applied)) await on(y.n, e.sql); y.applied = log.length; } }
              o.stmt[who] = sqStmtCard(q, {kind:'ok', msg:r.fields && r.fields.length ? sqPl(r.rows.length, 'row') : sqPl(r.affectedRows || 0, 'row') + ' changed'});
              if(r.fields && r.fields.length) o.res[who] = {name:'answer', cap:sqPl(r.rows.length, 'row'), cols:r.fields.map(f=> f.name), rows:r.rows.slice(0, 6).map((y, i)=> ({k:`res:${who}:${i}`, v:r.fields.map(f=> y[f.name])}))};
              auto = write ? `<b>${esc(who)}</b> commits the change and adds it to the log as #${log.length}.${!Object.values(N).some(y=> y.role==='replica' && y.up) ? '' : C.sync ? ' Synchronous replication: the commit waits until every replica has it.' : ' The replicas have not seen it yet.'}`
                : `<b>${esc(who)}</b> answers from its own copy${x.role==='replica' && log.length - x.applied ? `, which is ${sqPl(log.length - x.applied, 'change')} behind the primary` : ''}.`;
            }catch(e){ err = sqlErr(e); }
          }
        }
        if(err){ o.stmt[who] = sqStmtCard(q, {kind:'bad', msg:err.message}); auto = `<b>${esc(who)}</b>: ${esc(err.message)}.`; }
        else if(!o.stmt[who]) o.stmt[who] = sqStmtCard(q, {kind:'ok', msg:cmd ? cmd.toLowerCase() : 'done'});
      }
      if(A.expect && (A.expect==='error')!==!!err) throw new Error(`Lesson check failed at statement ${j + 1}: expected ${A.expect}, got ${err ? 'error: ' + err.message : 'ok'}.`);
      let changed = 0;
      for(const x of Object.values(N)) for(const s of await snap(x.n)) for(const r of s.rows){ const k = `${x.n}:${s.T.name}:${sqlFmt(r[0])}`, p = before[x.n].get(k); if(p===undefined){ o.cls[k] = 'new'; changed++; } else if(p!==JSON.stringify(r)){ o.cls[k] = 'upd'; changed++; } }
      c.rows += changed;
      c.behind = Object.values(N).filter(y=> y.role==='replica' && y.up).reduce((a, y)=> Math.max(a, log.length - y.applied), 0);
      steps.push({view:await view(o), note:A.say ? sqInline(A.say) : auto, why:A.why, lines, label:`${who}: ${q.split('\n')[0].slice(0, 36)}`, c:{...c}});
    }
    return {steps, counters:shard ? [['rows', 'Rows written or changed']] : [['log', 'Changes in the log'], ['behind', 'Most changes a replica is behind'], ['rows', 'Rows written or changed']], sideTitle:'What the servers did'};
  },
};

/* ---------- pool: connections with and without a pool (teaching model) ----------
   Time is counted in model ticks, stated on the stage: opening a connection costs C.pool.open ticks and the query
   C.pool.run ticks. The query itself runs once on real PostgreSQL so its answer is real; the clock is the model's. */
SQL_SIMS.pool = {
  async build(C, sql){
    const P = Object.assign({clients:8, max:5, size:3, open:3, run:1}, C.pool || {});
    return sqlLab(sqlSetupOf(C), async db=>{
      const s = sql.trim().replace(/;\s*$/, '');
      if(sqlSplit(s).length!==1) throw new Error('Every client runs the same one query.');
      const real = await db.query(s);
      const ans = real.fields && real.fields.length ? sqTbl({name:'each client gets', cap:sqPl(real.rows.length, 'row'), cols:real.fields.map(f=> f.name), rows:real.rows.slice(0, 3).map((r, i)=> ({k:'ans' + i, v:real.fields.map(f=> r[f.name])}))}) : '';
      /* plays one way of serving the clients, tick by tick */
      const play = pooled=>{
        const cl = Array.from({length:P.clients}, (_, i)=> ({i, st:'wait', left:0, conn:null, cells:[], done:false, refused:false}));
        const conns = pooled ? Array.from({length:P.size}, (_, i)=> ({i, busy:null})) : [];
        let opened = pooled ? P.size : 0, t = 0, open = 0;
        const frames = [];
        while(cl.some(x=> !x.done) && t < 80){
          const free = [];
          for(const x of cl){
            if(x.done) continue;
            if(x.st==='wait'){
              if(pooled){ const c = conns.find(k=> k.busy==null); if(c){ c.busy = x.i; x.conn = c.i; x.st = 'run'; x.left = P.run; } }
              else if(open < P.max){ open++; opened++; x.st = 'open'; x.left = P.open; }
              else { x.refused = true; x.done = true; x.cells.push('refused'); continue; }
            }
            x.cells.push(x.st); x.left--;
            if(x.left===0){
              if(x.st==='open'){ x.st = 'run'; x.left = P.run; }
              else if(x.st==='run'){ x.done = true; free.push(x); }
            }
          }
          /* a connection handed back (or closed) is free from the next tick */
          free.forEach(x=>{ if(pooled) conns[x.conn].busy = null; else open--; });
          t++; frames.push({t, cells:cl.map(x=> x.cells.slice()), done:cl.filter(x=> x.done && !x.refused).length, refused:cl.filter(x=> x.refused).length, opened, busy:cl.filter(x=> /^(run|open)$/.test(x.cells[t - 1] || '')).length});
        }
        return frames;
      };
      const steps = [], c = {opened:0, refused:0, ticks:0};
      const grid = (f, pooled)=>{
        const W = Math.max(...f.cells.map(x=> x.length), 1);
        const word = {open:'opening a connection', run:'running the query', wait:'waiting for a free connection', refused:'refused'};
        return `<div class="sq-pool" data-k="pool"><p class="sq-pool-h">${pooled ? `with a pool of ${P.size} open connections` : `no pool: every client opens its own connection (server limit ${P.max})`} · tick ${f.t}</p>
          <div class="sq-pool-g" style="--w:${W}">${f.cells.map((row, i)=> `<div class="sq-pool-r" data-k="cl${i}"><span>client ${i + 1}</span><span class="cells">${row.map(x=> `<i class="${x}" title="${word[x]}"></i>`).join('')}</span></div>`).join('')}</div>
          <p class="sq-pool-k"><i class="open"></i> opening a connection (${P.open} ticks) <i class="run"></i> query (${P.run} tick${P.run===1 ? '' : 's'}) <i class="wait"></i> waiting <i class="refused"></i> refused</p></div>`;
      };
      const runs = [['no pool', false], ['pool', true]];
      const totals = [];
      for(const [label, pooled] of runs){
        const fr = play(pooled), last = fr[fr.length - 1];
        const pick = fr.filter((f, i)=> i===0 || i===fr.length - 1 || i % 2===1);
        pick.forEach((f, i)=>{
          const end = i===pick.length - 1;
          Object.assign(c, {opened:f.opened, refused:f.refused, ticks:f.t});
          steps.push({view:sqStage([grid(f, pooled), end ? ans : '']), lines:[], label:`${label}: tick ${f.t}`, c:{...c},
            note:end ? (pooled ? `With the pool, all ${P.clients} clients are served in <b>${f.t} ticks</b> using only ${P.size} connections, opened once. Clients queue for a moment instead of paying to connect.`
                : `Without a pool, ${sqPl(f.opened, 'connection')} were opened and ${f.refused ? `<b>${sqPl(f.refused, 'client')} refused</b> (PostgreSQL says <code>sorry, too many clients already</code>)` : 'none refused'}. The last client finished at tick ${f.t}.`)
              : pooled ? `Tick ${f.t}: ${f.busy} of ${P.size} pooled connections busy, ${sqPl(f.done, 'client')} done; the others wait their turn.` : `${f.busy} connections open at once; each one spends ${P.open} ticks just connecting before a ${P.run}-tick query.`});
        });
        totals.push({label, t:last.t, opened:last.opened, refused:last.refused});
      }
      steps.push({view:sqStage([sqBars(totals.map((x, i)=> ({k:x.label, label:x.label, v:x.t, cls:i===1 ? 'win' : ''})), 'ticks'), ans]), lines:[], label:'compare', c:{...c},
        note:`Same ${P.clients} clients, same query. The pool finishes in ${totals[1].t} ticks with ${totals[1].opened} connections; without it, ${totals[0].t} ticks, ${totals[0].opened} connections opened${totals[0].refused ? ` and ${totals[0].refused} refused` : ''}.`});
      return {steps, counters:[['opened', 'Connections opened'], ['refused', 'Clients refused'], ['ticks', 'Ticks so far']], sideTitle:'Teaching model: model ticks, not milliseconds'};
    });
  },
};
