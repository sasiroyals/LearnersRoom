/* 47-sql-sims3.js: simulations for what happens underneath a query. Every number comes from PostgreSQL itself:
   page numbers from ctid, page layouts from pageinspect (page_header, heap_page_items, bt_metap, bt_page_items,
   bt_multi_page_stats), and plans, row counts, pages read and costs from EXPLAIN (ANALYZE, BUFFERS).

   scan     the table as its 8 kB pages. A full scan reads every page; an index scan walks the B-tree and then reads
            only the pages that hold matching rows. Both plans are run for real and their page counts compared.
            With zoom = true the lesson first opens one page: header, line pointers, free space, rows.
   btree    one lookup through a real B-tree index: the root page's keys, the child it picks, the leaf entry and
            the table row it points at, all read from the index pages with pageinspect.
   plans    the same query under different conditions (no index, an index, other settings): each variant's real
            plan is drawn and the numbers compared; every variant must return the same rows.
   joinalg  one join algorithm (nested loop, hash join or merge join), forced with PostgreSQL's enable_* settings.
            The plan and its counts are PostgreSQL's; the moves on stage replay that algorithm on the same rows and
            must produce the same result. */
import { esc } from './00-core.js';
import { sqInline } from './00e-ui.js';
import { sqlErr, sqlExplain, sqlFmt, sqlLab, sqlPlanTotals, sqlSetupOf, sqlSplit } from './41-sql-db.js';
import { SQL_NODE_SAY } from './43-sql-play.js';
import { sqArrow, sqStage, sqStmtCard, sqTbl } from './44-sql-learn.js';
import { SQL_SIMS, sqClauses, sqColsIn, sqIdent, sqLinesOfClause, sqMeta, sqPl, sqQ, sqResolve, sqSay, sqSplitList, sqSubs } from './45-sql-sims.js';
import { SQ_FAIL, SQ_WORDS, sqParseFrom, sqReal, sqSame, sqShort } from './46-sql-sims2.js';
export async function sqInspect(db){ await db.exec('CREATE EXTENSION IF NOT EXISTS pageinspect'); }
export const sqBlk = t=> +t.slice(1, t.indexOf(','));
export const sqOff = t=> +t.slice(t.indexOf(',') + 1, -1);
export function sqPlanNodes(p){ const out = []; (function walk(n, d){ out.push({n, d}); (n.Plans || []).forEach(c=> walk(c, d + 1)); })(p.Plan, 0); return out; }
export const sqNodePages = n=> (n['Shared Hit Blocks'] || 0) + (n['Shared Read Blocks'] || 0);
export const sqMs = v=> v==null ? '' : v < 1 ? v.toFixed(3) + ' ms' : v.toFixed(2) + ' ms';
export async function sqForced(db, s, force){
  const sets = {seq:['enable_indexscan', 'enable_bitmapscan', 'enable_indexonlyscan'], index:['enable_seqscan'],
    nested:['enable_hashjoin', 'enable_mergejoin'], hash:['enable_nestloop', 'enable_mergejoin'], merge:['enable_nestloop', 'enable_hashjoin']}[force] || [];
  for(const x of sets) await db.exec(`SET ${x} = off`);
  /* the first read of freshly loaded pages also sets their hint bits, which costs extra page visits once; the second
     run shows the steady count a learner would see every time after that */
  try{ await sqlExplain(db, s); return await sqlExplain(db, s); } finally { for(const x of sets) await db.exec(`RESET ${x}`); }
}
export async function sqOneTable(db, s, what){
  const K = sqClauses(s, SQ_WORDS);
  if(!K.SELECT || !K.FROM) throw new Error(`This ${what} follows a query of the form SELECT … FROM table WHERE … .`);
  const from = K.FROM.trim();
  if(/\bjoin\b/i.test(from) || sqSplitList(from).length > 1 || sqSubs(from, []).length) throw new Error(`This ${what} follows a query on one table. Joins have their own lessons.`);
  const parts = from.split(/\s+/), tname = parts[0], alias = parts.length > 1 ? parts[parts.length - 1] : tname;
  return {K, T:await sqResolve(db, tname), alias, aliasSql:alias!==tname ? alias : ''};
}
export async function sqRelPages(db, T){ return +(await sqQ(db, `SELECT pg_relation_size('${T.q.replace(/'/g, "''")}'::regclass) / current_setting('block_size')::int`)).rows[0][0]; }
/* the table as its pages: each page a box of row slots, each slot lit when its row matches */
export function sqPageGrid(pages, o={}){
  return `<div class="sq-heap ${o.cls || ''}" aria-label="${esc(o.label || 'table pages')}">${pages.map(p=>{
    const st = o.state ? o.state(p) : '';
    return `<div class="sq-hp ${st}" data-k="pg:${p.blk}" title="page ${p.blk}: ${p.n} rows${p.hit.size ? ', ' + p.hit.size + ' match' : ''}"><b>${p.blk}</b><span class="sq-hp-c">${Array.from({length:p.max}, (_, i)=> `<i class="${!p.live.has(i + 1) ? 'empty' : p.hit.has(i + 1) ? 'hit' : ''}"></i>`).join('')}</span></div>`; }).join('')}</div>`;
}
export function sqBars(rows, unit){
  const max = Math.max(1, ...rows.map(r=> r.v));
  return `<div class="sq-bars">${rows.map(r=> `<div class="sq-vbar ${r.cls || ''}" data-k="bar:${esc(r.k)}"><span class="l">${esc(r.label)}</span><span class="t"><i style="width:${Math.max(2, r.v / max * 100).toFixed(1)}%"></i></span><span class="v tnum">${r.v.toLocaleString('en-US')} ${esc(unit || '')}</span></div>`).join('')}</div>`;
}
export function sqPlanTree(p, o={}){
  const rec = n=>{ const loops = n['Actual Loops'] || 1;
    return `<div class="sq-pnode ${o.lit && o.lit(n) ? 'lit' : ''} ${o.done && o.done(n) ? 'done' : ''}"><p class="h"><b>${esc(n['Node Type'])}</b>${n['Relation Name'] ? ` on ${esc(n['Relation Name'])}` : ''}${n['Index Name'] ? ` using ${esc(n['Index Name'])}` : ''}</p>
      <p class="m tnum">${n['Actual Rows']!=null ? `${n['Actual Rows']}${loops > 1 ? ' × ' + loops + ' loops' : ''} rows (estimated ${n['Plan Rows']})` : `estimated ${n['Plan Rows']} rows`} · ${sqNodePages(n)} pages · cost ${n['Total Cost']}</p>${(n.Plans || []).length ? `<div class="kids">${n.Plans.map(rec).join('')}</div>` : ''}</div>`; };
  return `<div class="sq-ptree">${rec(p.Plan)}</div>`;
}
/* a key as it sits in an index page: whole numbers and short text are decoded, anything else is shown as bytes */
export function sqKeyOf(data, type){
  if(!data) return '−∞';
  const b = data.trim().split(/\s+/).map(h=> parseInt(h, 16));
  if(/^(integer|smallint|bigint)$/.test(type)){
    const n = type==='smallint' ? 2 : type==='integer' ? 4 : 8; let v = 0n;
    for(let i = n - 1; i >= 0; i--) v = (v << 8n) | BigInt(b[i] || 0);
    if(v >= 1n << BigInt(n * 8 - 1)) v -= 1n << BigInt(n * 8);
    return v.toString();
  }
  if(/^(text|character varying)$/.test(type) && b[0] & 1){ const len = b[0] >> 1; return "'" + new TextDecoder().decode(new Uint8Array(b.slice(1, len))) + "'"; }
  return b.slice(0, 8).map(x=> x.toString(16).padStart(2, '0')).join(' ');
}

/* ---------- scan: pages, full scans and index scans ---------- */
SQL_SIMS.scan = {
  async build(C, sql){
    const s = sql.trim().replace(/;\s*$/, '');
    if(sqlSplit(s).length!==1) throw new Error('This simulation follows one SELECT statement.');
    const authored = s===C.sql.trim().replace(/;\s*$/, '') ? C.say || {} : {};
    return sqlLab(sqlSetupOf(C), db=> SQL_SIMS.scan.run(db, s, authored, C));
  },
  async run(db, s, authored, C){
    const {K, T, aliasSql} = await sqOneTable(db, s, 'simulation');
    const real = await sqReal(db, s);
    await sqInspect(db);
    const where = K.WHERE;
    const all = (await sqQ(db, `SELECT ctid::text, ${where ? `(${where}) IS TRUE` : 'true'} FROM ${T.q} ${aliasSql}`)).rows;
    const npages = await sqRelPages(db, T);
    if(npages > 48) throw new Error(`This table has ${npages} pages, more than this simulation draws (48). The query runs in the Playground.`);
    const pages = Array.from({length:npages}, (_, blk)=> ({blk, n:0, max:0, live:new Set(), hit:new Set()}));
    all.forEach(([t, ok])=>{ const p = pages[sqBlk(t)]; if(!p) return; const o = sqOff(t); p.n++; p.live.add(o); p.max = Math.max(p.max, o); if(ok) p.hit.add(o); });
    const total = all.length, matches = all.filter(r=> r[1]).length;
    const chosen = await sqForced(db, s, null), seqP = await sqForced(db, s, 'seq'), idxP = await sqForced(db, s, 'index');
    const scanOf = p=> sqPlanNodes(p).map(x=> x.n).find(n=> /Scan$/.test(n['Node Type']) && (n['Relation Name'] || n['Index Name'])) || p.Plan;
    const kindOf = p=> scanOf(p)['Node Type'];
    const hasIdx = kindOf(idxP)!=='Seq Scan';
    const tot = p=> sqlPlanTotals(p);
    const steps = [], c = {pages:0, rows:0, match:0};
    const L = w=> sqLinesOfClause(s, w);
    const grid = (state, o={})=> sqStage([`${o.top || ''}${sqPageGrid(pages, {state, label:T.name + ' pages'})}${o.under || ''}`]);
    const per = pages.length ? Math.round(total / pages.length) : 0;
    steps.push({view:grid(()=> 'idle'), lines:L('FROM'), label:'the table on disk', c:{...c},
      note:sqSay(authored.from, `<b>${esc(T.name)}</b> is stored in <b>${sqPl(npages, 'page')}</b> of 8 kB, about ${per} rows each. Each box is a page; each dot is a row. A query can only read whole pages.`), why:authored.from_why});
    /* one page opened up: header, line pointers, free space and rows, from pageinspect */
    if(C.zoom && npages){
      const h = (await db.query(`SELECT lower, upper, special, pagesize FROM page_header(get_raw_page('${T.q.replace(/'/g, "''")}', 0))`)).rows[0];
      const items = (await db.query(`SELECT lp, lp_off, lp_len, t_xmin::text AS xmin, t_ctid::text AS ctid FROM heap_page_items(get_raw_page('${T.q.replace(/'/g, "''")}', 0)) ORDER BY lp LIMIT 6`)).rows;
      const size = h.pagesize, hdr = 24, lp = h.lower - hdr, free = h.upper - h.lower, tup = h.special - h.upper;
      const pct = v=> (v / size * 100).toFixed(2) + '%';
      const bar = `<div class="sq-anat" data-k="anat"><p class="sq-anat-h">page 0, ${size.toLocaleString('en-US')} bytes</p><div class="sq-anat-b"><span class="hd" style="width:${pct(hdr)}" title="header ${hdr} bytes"></span><span class="lp" style="width:${pct(lp)}" title="line pointers ${lp} bytes"></span><span class="fr" style="width:${pct(free)}" title="free space ${free} bytes"></span><span class="tp" style="width:${pct(tup)}" title="rows ${tup} bytes"></span></div>
        <dl class="sq-anat-k"><div><dt class="hd">Header</dt><dd>${hdr} bytes</dd></div><div><dt class="lp">Line pointers</dt><dd>${lp} bytes: ${lp / 4} rows × 4</dd></div><div><dt class="fr">Free space</dt><dd>${free} bytes</dd></div><div><dt class="tp">Rows</dt><dd>${tup} bytes</dd></div></dl></div>`;
      const vals = await sqQ(db, `SELECT ctid::text, * FROM ${T.q} WHERE ctid = ANY(ARRAY[${items.map(i=> `'${i.ctid}'::tid`).join(', ')}])`);
      const byCtid = new Map(vals.rows.map(v=> [v[0], v.slice(1)]));
      const lpT = sqTbl({name:'line pointers on page 0', cap:`first ${items.length} of ${lp / 4}`, cols:['lp', 'offset', 'bytes', 'row'], rows:items.map(i=> ({k:'lp:' + i.lp, v:[i.lp, i.lp_off, i.lp_len, (byCtid.get(`(0,${i.lp})`) || []).slice(0, 3).map(sqlFmt).join(', ')]})), cls:'src'});
      steps.push({view:grid(p=> p.blk===0 ? 'read' : 'skip', {under:sqArrow('page 0, opened') + bar + lpT}), lines:L('FROM'), label:'inside one page', c:{...c},
        note:sqSay(authored.page, `Page 0 opened up: a ${hdr}-byte header, then <b>line pointers</b> growing forward (4 bytes per row), <b>rows</b> stored from the end backwards, and <b>${free} bytes</b> free in the middle. The line pointer number is the second half of a ctid: row (0,1) is page 0, pointer 1.`), why:authored.page_why});
    }
    /* full scan: every page, every row */
    const nb = Math.max(1, Math.ceil(npages / 8)), seqT = tot(seqP);
    for(let i = 0; i < npages; i += nb){
      const hi = Math.min(npages, i + nb);
      c.pages = hi; c.rows = pages.slice(0, hi).reduce((a, p)=> a + p.n, 0); c.match = pages.slice(0, hi).reduce((a, p)=> a + p.hit.size, 0);
      const m = pages.slice(i, hi).reduce((a, p)=> a + p.hit.size, 0), r = pages.slice(i, hi).reduce((a, p)=> a + p.n, 0);
      steps.push({view:grid(p=> p.blk >= i && p.blk < hi ? 'read' : p.blk < i ? 'done' : 'idle'), lines:L('WHERE').length ? L('WHERE') : L('FROM'), label:'full scan', c:{...c},
        note:i===0 && authored.seq ? sqInline(authored.seq) : `<b>Full table scan</b>, page${hi - i > 1 ? `s ${i} to ${hi - 1}` : ' ' + i}: every row is read and tested${where ? ` against <code>${esc(sqShort(where, 40))}</code>` : ''}. ${r} rows read, ${m} match.`, why:i===0 ? authored.seq_why : ''});
    }
    const seqNote = `A full scan reads all ${npages} pages to find ${sqPl(matches, 'row')}. PostgreSQL's own count for this plan: <b>${seqT.pages} pages</b>, estimated cost ${seqT.cost}.`;
    steps.push({view:grid(()=> 'done', {under:sqBars([{k:'seq', label:'Full scan', v:seqT.pages}], 'pages')}), lines:[], label:'full scan total', c:{...c}, note:sqSay(authored.seq_done, seqNote)});
    let idxT = null;
    if(hasIdx){
      idxT = tot(idxP);
      const node = scanOf(idxP), idx = node['Index Name'] || (sqPlanNodes(idxP).map(x=> x.n).find(n=> n['Index Name']) || {})['Index Name'];
      const kind = kindOf(idxP);
      let depth = 1; try{ depth = (await db.query(`SELECT level FROM bt_metap('${idx}')`)).rows[0].level + 1; }catch(e){ depth = 1; }
      const tree = `<div class="sq-bt-mini" data-k="tree"><p>B-tree <b>${esc(idx || 'index')}</b></p>${Array.from({length:depth}, (_, i)=> `<span class="lv${i===depth - 1 ? ' leaf' : ''}">${i===0 ? 'root' : i===depth - 1 ? 'leaf' : 'level ' + i}</span>`).join('')}</div>`;
      c.pages = 0; c.rows = 0; c.match = 0;
      steps.push({view:grid(()=> 'skip', {top:tree}), lines:L('WHERE'), label:'index: walk the tree', c:{...c, pages:depth},
        note:sqSay(authored.idx, `<b>${esc(kind)}</b> starts in the index <code>${esc(idx || '')}</code>: it walks down ${sqPl(depth, 'index page')} (${depth > 1 ? 'root to leaf' : 'the root is also the leaf'}) to find which rows match, without touching the table yet.`), why:authored.idx_why});
      /* the table pages that hold matching rows, in the order an index scan meets them (page order for a bitmap scan) */
      let order = [];
      if(where){
        const ord = kind==='Bitmap Heap Scan' ? 'ORDER BY ctid' : (node['Index Cond'] || idx) ? '' : '';
        const rows = (await sqQ(db, `SELECT ctid::text FROM ${T.q} ${aliasSql} WHERE ${where} ${ord}`)).rows.map(r=> sqBlk(r[0]));
        if(kind==='Bitmap Heap Scan') order = [...new Set(rows)].sort((a, b)=> a - b);
        else { order = []; rows.forEach(b=>{ if(order[order.length - 1]!==b) order.push(b); }); }
      }
      const visited = new Set(), nbi = Math.max(1, Math.ceil(order.length / 8));
      for(let i = 0; i < order.length; i += nbi){
        const now = order.slice(i, i + nbi); now.forEach(b=> visited.add(b));
        c.pages = depth + visited.size; c.match = [...visited].reduce((a, b)=> a + pages[b].hit.size, 0); c.rows = c.match;
        steps.push({view:grid(p=> now.includes(p.blk) ? 'read' : visited.has(p.blk) ? 'done' : 'skip', {top:tree}), lines:L('WHERE'), label:'index: fetch rows', c:{...c},
          note:i===0 && authored.fetch ? sqInline(authored.fetch) : `The index points straight at page${now.length > 1 ? 's ' + now.join(', ') : ' ' + now[0]}. Only the pages holding matching rows are read; ${sqPl(npages - visited.size, 'page')} ${npages - visited.size===1 ? 'is' : 'are'} never touched so far.`});
      }
      if(!order.length) steps.push({view:grid(()=> 'skip', {top:tree}), lines:L('WHERE'), label:'index: no rows', c:{...c}, note:'The index has no entry for this value, so no table page needs reading at all.'});
    }
    /* what PostgreSQL chose, and both plans' real numbers */
    const ck = kindOf(chosen), ct = tot(chosen);
    const bars = [{k:'seq', label:'Full scan', v:seqT.pages, cls:ck==='Seq Scan' ? 'win' : ''}].concat(hasIdx ? [{k:'idx', label:kindOf(idxP), v:idxT.pages, cls:ck!=='Seq Scan' ? 'win' : ''}] : []);
    const sel = total ? (matches / total * 100) : 0;
    c.pages = ct.pages; c.rows = ck==='Seq Scan' ? total : matches; c.match = matches;
    if(ct.rows!==real.rows.length && !K.LIMIT && !('GROUP BY' in K)) throw new Error(SQ_FAIL);
    steps.push({view:grid(p=> ck==='Seq Scan' || !where ? 'done' : p.hit.size ? 'done' : 'skip', {under:sqBars(bars, 'pages')}), lines:[], label:'what PostgreSQL chose', c:{...c},
      note:sqSay(authored.done, `${sqPl(matches, 'row')} of ${total} match (${sel < 1 ? sel.toFixed(2) : sel.toFixed(0)}%). ${hasIdx ? `Estimated cost: full scan ${seqT.cost}, ${esc(kindOf(idxP))} ${idxT.cost}. PostgreSQL picked the cheaper one: <b>${esc(ck)}</b>, reading ${ct.pages} pages.` : `There is no index it can use, so PostgreSQL has only one choice: <b>${esc(ck)}</b>.`}`), why:authored.done_why});
    return {steps, counters:[['pages', 'Pages read'], ['rows', 'Rows read'], ['match', 'Rows that match']], sideTitle:'What the database did'};
  },
};

/* ---------- btree: one lookup through real index pages ---------- */
SQL_SIMS.btree = {
  async build(C, sql){
    const s = sql.trim().replace(/;\s*$/, '');
    if(sqlSplit(s).length!==1) throw new Error('This simulation follows one SELECT statement.');
    const authored = s===C.sql.trim().replace(/;\s*$/, '') ? C.say || {} : {};
    return sqlLab(sqlSetupOf(C), db=> SQL_SIMS.btree.run(db, s, authored, C));
  },
  async run(db, s, authored, C){
    const {K, T, aliasSql} = await sqOneTable(db, s, 'simulation');
    if(!K.WHERE) throw new Error('Add a WHERE on the indexed column, such as WHERE id = 777, so there is something to look up.');
    const real = await sqReal(db, s);
    await sqInspect(db);
    const oid = `'${T.q.replace(/'/g, "''")}'::regclass`;
    const idxs = (await db.query(`SELECT i.indexrelid::regclass::text AS name, a.attname AS col, format_type(a.atttypid, a.atttypmod) AS type
      FROM pg_index i JOIN pg_class c ON c.oid = i.indexrelid JOIN pg_am am ON am.oid = c.relam JOIN pg_attribute a ON a.attrelid = i.indrelid AND a.attnum = i.indkey[0]
      WHERE i.indrelid = ${oid} AND am.amname = 'btree' ORDER BY i.indexrelid`)).rows;
    const ix = (C.index && idxs.find(x=> x.name===C.index)) || idxs.find(x=> sqColsIn(K.WHERE, [x.col]).length);
    if(!ix) throw new Error(`${T.name} has no B-tree index on a column this WHERE uses. Create one first, e.g. CREATE INDEX ON ${T.name} (column).`);
    const meta = (await db.query(`SELECT root, level FROM bt_metap('${ix.name}')`)).rows[0];
    const stats = (await db.query(`SELECT blkno, type, live_items, btpo_next, btpo_level FROM bt_multi_page_stats('${ix.name}', 1, -1)`)).rows;
    if(stats.length > 60) throw new Error(`This index has ${stats.length} pages, more than this simulation draws (60).`);
    const pg = new Map(stats.map(r=> [r.blkno, {blk:r.blkno, type:r.type, live:r.live_items, next:r.btpo_next, level:r.btpo_level, items:[]}]));
    for(const p of pg.values()){
      p.items = (await db.query(`SELECT itemoffset AS o, ctid::text AS ctid, data, htid::text AS htid, tids::text AS tids FROM bt_page_items('${ix.name}', ${p.blk}) ORDER BY itemoffset`)).rows;
      p.high = p.next!==0 ? p.items[0] : null;                      // a page with a right sibling starts with its high key
      p.keys = p.next!==0 ? p.items.slice(1) : p.items.slice();
    }
    const parent = new Map();
    for(const p of pg.values()) if(p.level > 0) p.keys.forEach((it, j)=> parent.set(sqBlk(it.ctid), {blk:p.blk, j}));
    /* which leaf entry points at each heap row */
    const leafOf = new Map();
    for(const p of pg.values()) if(p.level===0) p.keys.forEach((it, j)=>{ const tids = it.tids ? it.tids.replace(/[{}"]/g, '').split(/,(?=\()/) : [it.htid]; tids.filter(Boolean).forEach(t=> leafOf.set(t, {blk:p.blk, j})); });
    const hits = (await sqQ(db, `SELECT ctid::text FROM ${T.q} ${aliasSql} WHERE ${K.WHERE} ORDER BY ${sqIdent(ix.col)}`)).rows.map(r=> r[0]);
    if(hits.some(t=> !leafOf.has(t))) throw new Error(SQ_FAIL);
    /* the leaves in left-to-right order, and the path from the root to the first leaf that holds a match */
    const leaves = []; { let first = [...pg.values()].find(p=> p.level===0 && ![...pg.values()].some(q=> q.level===0 && q.next===p.blk)); while(first){ leaves.push(first); first = first.next ? pg.get(first.next) : null; } }
    const target = hits.length ? leafOf.get(hits[0]).blk : null;
    const path = []; if(target!==null){ let b = target; while(parent.has(b)){ const up = parent.get(b); path.unshift({blk:up.blk, j:up.j}); b = up.blk; } }
    if(target!==null && (path.length ? path[0].blk : target)!==meta.root) throw new Error(SQ_FAIL);
    const key = it=> sqKeyOf(it.data, ix.type);
    const npages = await sqRelPages(db, T);
    const levels = []; for(let l = meta.level; l >= 0; l--) levels.push([...pg.values()].filter(p=> p.level===l));
    levels[levels.length - 1] = leaves;
    const firstKey = p=> p.keys.length ? key(p.keys[0]) : '', lastKey = p=> p.keys.length ? key(p.keys[p.keys.length - 1]) : '';
    const tree = (lit, done)=> `<div class="sq-bt">${levels.map((row, li)=> `<div class="sq-bt-l"><span class="sq-bt-n">${li===0 ? 'root' : li===levels.length - 1 ? 'leaves' : 'level ' + (levels.length - 1 - li)}</span>${row.map(p=> `<div class="sq-bt-p ${lit===p.blk ? 'lit' : done && done.has(p.blk) ? 'done' : ''}" data-k="bt:${p.blk}"><b>page ${p.blk}</b><small>${p.level===0 ? `${firstKey(p)} … ${lastKey(p)}` : sqPl(p.keys.length, 'key')}</small></div>`).join('')}</div>`).join('')}</div>`;
    const heap = (lit)=> `<div class="sq-bt-heap" data-k="heap"><span class="sq-bt-n">table</span>${Array.from({length:Math.min(npages, 48)}, (_, b)=> `<span class="${lit && lit.has(b) ? 'lit' : ''}">${b}</span>`).join('')}</div>`;
    const chips = (p, pick, label)=>{
      const list = p.keys, from = Math.max(0, Math.min(list.length - 9, (pick[0] ?? 0) - 4)), shown = list.slice(from, from + 9);
      return `<div class="sq-bt-items" data-k="items"><p class="sq-bt-ih">${esc(label)} · ${sqPl(list.length, 'entry')}${from ? ` · showing ${from + 1}–${from + shown.length}` : ''}</p><div>${shown.map((it, i)=>{ const j = from + i;
        return `<span class="${pick.includes(j) ? 'on' : ''}"><b>${esc(key(it))}</b>${p.level===0 ? `<small>→ row ${esc(it.htid || '')}</small>` : `<small>→ page ${sqBlk(it.ctid)}</small>`}</span>`; }).join('')}</div></div>`;
    };
    const steps = [], c = {ipages:0, tpages:0, rows:0}, done = new Set();
    const L = w=> sqLinesOfClause(s, w);
    steps.push({view:sqStage([tree(null, done), heap(null)]), lines:L('FROM'), label:'the index', c:{...c},
      note:sqSay(authored.tree, `The index <code>${esc(ix.name)}</code> on <code>${esc(ix.col)}</code> is a B-tree of ${sqPl(meta.level + 1, 'level')}: ${meta.level ? `a root page, ` : ''}${sqPl(leaves.length, 'leaf page')} holding every key in order, each leaf linked to the next. The table itself has ${sqPl(npages, 'page')}.`), why:authored.tree_why});
    if(target===null){
      steps.push({view:sqStage([tree(meta.root, done), heap(null)]), lines:L('WHERE'), label:'no match', c:{...c, ipages:meta.level + 1}, note:`PostgreSQL walks from the root to the leaf where this key would be, and finds no entry: ${sqPl(meta.level + 1, 'index page')} read, no table page.`});
    } else {
      for(const [d, st] of path.entries()){
        const p = pg.get(st.blk), child = sqBlk(p.keys[st.j].ctid), lo = key(p.keys[st.j]), hi = p.keys[st.j + 1] ? key(p.keys[st.j + 1]) : null;
        c.ipages = d + 1; done.add(p.blk);
        steps.push({view:sqStage([tree(p.blk, done), chips(p, [st.j], `page ${p.blk}`), heap(null)]), lines:L('WHERE'), label:d===0 ? 'root page' : 'page ' + p.blk, c:{...c},
          note:d===0 && authored.root ? sqInline(authored.root) : `${d===0 ? 'Root' : 'Inner'} page ${p.blk}: the key we want sorts ${lo==='−∞' ? `before ${hi}` : hi ? `between ${lo} and ${hi}` : `after ${lo}`}, so PostgreSQL follows the pointer to page <b>${child}</b>. One page read rules out all the others at this level.`, why:d===0 ? authored.root_why : ''});
      }
      /* the leaves that hold matches, walked left to right */
      const byLeaf = []; hits.forEach(t=>{ const L0 = leafOf.get(t); let g = byLeaf.find(x=> x.blk===L0.blk); if(!g){ g = {blk:L0.blk, js:[]}; byLeaf.push(g); } if(!g.js.includes(L0.j)) g.js.push(L0.j); });
      const fetched = new Set();
      byLeaf.forEach((g, gi)=>{
        const p = pg.get(g.blk); c.ipages = path.length + gi + 1; done.add(p.blk);
        const ts = hits.filter(t=> leafOf.get(t).blk===g.blk); ts.forEach(t=> fetched.add(sqBlk(t)));
        c.rows += ts.length; c.tpages = fetched.size;
        steps.push({view:sqStage([tree(p.blk, done), chips(p, g.js, `leaf page ${p.blk}`), heap(new Set(ts.map(sqBlk)))]), lines:L('WHERE'), label:gi===0 ? 'leaf page' : 'next leaf', c:{...c},
          note:gi===0 && authored.leaf ? sqInline(authored.leaf) : gi===0 ? `Leaf page ${p.blk}: the matching ${g.js.length===1 ? 'entry holds' : 'entries hold'} the key and the address of ${ts.length===1 ? 'its row' : 'their rows'} in the table: ${ts.slice(0, 4).map(t=> `<code>${t}</code>`).join(', ')}${ts.length > 4 ? '…' : ''}. That address is the row's ctid: (page, slot).`
            : `The matches carry on into the next leaf, page ${p.blk}. Leaves are linked, so PostgreSQL steps sideways instead of starting again from the root.`, why:gi===0 ? authored.leaf_why : ''});
      });
      const rows = await sqQ(db, `SELECT ctid::text AS __ctid, * FROM ${T.q} WHERE ctid = ANY(ARRAY[${hits.slice(0, 12).map(t=> `'${t}'::tid`).join(', ')}]) ORDER BY ${sqIdent(ix.col)}`);
      steps.push({view:sqStage([tree(null, done), heap(fetched), sqArrow('fetch'), sqTbl({name:T.name, cap:`${sqPl(hits.length, 'row')} from ${sqPl(fetched.size, 'table page')}`, cols:rows.fields.map(f=> f.name), rows:rows.rows.map(v=> ({k:'r:' + v[0], v, cls:'new'})), cls:'res'})]), lines:L('SELECT'), label:'fetch the rows', c:{...c},
        note:sqSay(authored.fetch, `PostgreSQL reads only table page${fetched.size > 1 ? 's ' + [...fetched].join(', ') : ' ' + [...fetched][0]} and takes the row${hits.length > 1 ? 's' : ''} straight from ${hits.length > 1 ? 'their slots' : 'its slot'}. ${c.ipages + c.tpages} pages in all, instead of ${npages} for a full scan.`), why:authored.fetch_why});
    }
    const ip = sqlPlanTotals(await sqForced(db, s, 'index')), sp = sqlPlanTotals(await sqForced(db, s, 'seq')), ch = sqlPlanTotals(await sqForced(db, s, null));
    if(ip.rows!==real.rows.length && !K.LIMIT) throw new Error(SQ_FAIL);
    steps.push({view:sqStage([tree(null, done), sqBars([{k:'i', label:'Using the index', v:ip.pages, cls:ch.nodes.some(n=> /Index|Bitmap/.test(n)) ? 'win' : ''}, {k:'s', label:'Full scan', v:sp.pages, cls:ch.nodes.includes('Seq Scan') ? 'win' : ''}], 'pages')]), lines:[], label:'PostgreSQL’s count', c:{...c},
      note:sqSay(authored.done, `PostgreSQL's own count from EXPLAIN (ANALYZE, BUFFERS): <b>${ip.pages} pages</b> using the index, ${sp.pages} for a full scan. For this query it chose <b>${esc(ch.nodes.find(n=> /Scan$/.test(n)) || ch.nodes[0])}</b>.`), why:authored.done_why});
    return {steps, counters:[['ipages', 'Index pages read'], ['tpages', 'Table pages read'], ['rows', 'Rows found']], sideTitle:'What the database did'};
  },
};

/* ---------- plans: one query, several conditions ---------- */
SQL_SIMS.plans = {
  async build(C, sql){
    const s = sql.trim().replace(/;\s*$/, '');
    if(sqlSplit(s).length!==1) throw new Error('Write one query. The lesson runs it under each condition.');
    const authored = s===C.sql.trim().replace(/;\s*$/, '');
    return sqlLab(sqlSetupOf(C), db=> SQL_SIMS.plans.run(db, s, authored, C));
  },
  async run(db, s, authored, C){
    const V = C.variants && C.variants.length ? C.variants : [{label:'as written'}];
    const steps = [], done = [], c = {pages:0, cost:0, rows:0};
    let firstRows = null;
    const bars = (cur, key)=> sqBars(done.map(d=> ({k:d.label, label:d.label, v:d.t[key], cls:d===cur ? 'win' : ''})), key==='pages' ? 'pages' : '');
    for(const [i, v] of V.entries()){
      const A = authored ? v : {};
      if(v.pre){
        for(const st of sqlSplit(v.pre)){ try{ await db.exec(st.sql); }catch(e){ throw new Error(`PostgreSQL rejected "${st.sql.split('\n')[0]}": ${sqlErr(e).message}`); } }
        steps.push({view:sqStage([sqStmtCard(v.pre.trim(), {kind:'ok', msg:'ran'}), done.length ? bars(null, 'pages') : '']), lines:[], label:v.label, c:{...c},
          note:A.pre_say ? sqInline(A.pre_say) : `<b>${esc(v.label)}</b>: first, <code>${esc(sqShort(v.pre.trim().replace(/\s+/g, ' '), 90))}</code>.`});
      }
      const q = (v.sql || s).trim().replace(/;\s*$/, '');
      const real = await sqReal(db, q);
      const p = await sqForced(db, q, v.force || null);
      const t = sqlPlanTotals(p);
      if(firstRows===null) firstRows = real.rows;
      else if(!v.differs && !sqSame(firstRows, real.rows, false)) throw new Error(`The ${v.label} run returned different rows from the first. A plan changes how rows are found, never which rows.`);
      const D = {label:v.label, p, t}; done.push(D);
      c.pages = t.pages; c.cost = t.cost; c.rows = t.rows;
      /* walk the plan's nodes in the order they produce rows: children before parents */
      if(C.walk && i===0){
        const order = []; (function post(n){ (n.Plans || []).forEach(post); order.push(n); })(p.Plan);
        order.forEach((n, j)=>{
          const say = SQL_NODE_SAY[n['Node Type']] || '';
          steps.push({view:sqStage([sqPlanTree(p, {lit:x=> x===n, done:x=> order.indexOf(x) < j})]), lines:[], label:n['Node Type'], c:{pages:sqNodePages(n), cost:n['Total Cost'], rows:n['Actual Rows']},
            note:j===0 && A.walk ? sqInline(A.walk) : `<b>${esc(n['Node Type'])}</b>${n['Relation Name'] ? ` on ${esc(n['Relation Name'])}` : ''}: ${esc(say)} It produced <b>${n['Actual Rows']}</b> row${n['Actual Rows']===1 ? '' : 's'}${(n['Actual Loops'] || 1) > 1 ? ` per loop, ${n['Actual Loops']} loops` : ''}; the planner had guessed ${n['Plan Rows']}.`});
        });
      }
      const top = sqPlanNodes(p).map(x=> x.n).find(n=> /Scan|Join|Nested Loop/.test(n['Node Type'])) || p.Plan;
      steps.push({view:sqStage([sqPlanTree(p, {lit:n=> n===top}), sqArrow('pages read'), bars(D, 'pages')]), lines:[], label:v.label + ': plan', c:{...c},
        note:A.say ? sqInline(A.say) : `<b>${esc(v.label)}</b>: PostgreSQL's plan starts with <b>${esc(top['Node Type'])}</b>${top['Index Name'] ? ` using <code>${esc(top['Index Name'])}</code>` : ''}. It read <b>${t.pages} pages</b>, estimated cost ${t.cost}, and returned ${sqPl(t.rows, 'row')}.`, why:A.why});
    }
    const tbl = sqTbl({name:'every run, side by side', cols:['condition', 'plan', 'pages read', 'est. cost', 'rows', 'time this run'], rows:done.map(d=> ({k:'cmp:' + d.label, v:[d.label, (sqPlanNodes(d.p).map(x=> x.n['Node Type']).filter(n=> /Scan|Join|Loop|Sort|Aggregate/.test(n)).slice(0, 3).join(' → ')), d.t.pages, d.t.cost, d.t.rows, sqMs(d.t.ms)]})), cls:'res'});
    steps.push({view:sqStage([tbl, bars(null, 'pages')]), lines:[], label:'compare', c:{...c},
      note:authored && C.say && C.say.done ? sqInline(C.say.done) : `Every run returned the same rows; only the work changed. Pages read and estimated cost are steady from run to run; the time is this browser's and varies a little.`, why:authored && C.say ? C.say.done_why : ''});
    return {steps, counters:[['pages', 'Pages read'], ['cost', 'Estimated cost'], ['rows', 'Rows returned']], sideTitle:'What the database did'};
  },
};

/* ---------- joinalg: nested loop, hash join, merge join ---------- */
SQL_SIMS.joinalg = {
  async build(C, sql){
    const s = sql.trim().replace(/;\s*$/, '');
    if(sqlSplit(s).length!==1) throw new Error('Write one join query.');
    const authored = s===C.sql.trim().replace(/;\s*$/, '') ? C.say || {} : {};
    return sqlLab(sqlSetupOf(C), db=> SQL_SIMS.joinalg.run(db, s, authored, C));
  },
  async run(db, s, authored, C){
    const algo = C.algo || 'nested';
    const want = {nested:'Nested Loop', hash:'Hash Join', merge:'Merge Join'}[algo];
    const K = sqClauses(s, SQ_WORDS), J = K.FROM && sqParseFrom(K.FROM);
    if(!J || J.kind!=='INNER' || !J.cond) throw new Error('This simulation follows one inner join written as FROM a JOIN b ON a.x = b.y.');
    const m = J.cond.match(/^\(?\s*(\w+)\.(\w+)\s*=\s*(\w+)\.(\w+)\s*\)?$/);
    if(!m) throw new Error('This simulation needs a join on one equality, such as ON o.customer_id = c.customer_id.');
    const real = await sqReal(db, s);
    const p = await sqForced(db, s, algo);
    const node = sqPlanNodes(p).map(x=> x.n).find(n=> /Nested Loop|Hash Join|Merge Join/.test(n['Node Type']));
    if(!node || node['Node Type']!==want) throw new Error(`PostgreSQL would not run this join as a ${want} (it chose ${node ? node['Node Type'] : 'no join node'}).`);
    /* outer and inner as PostgreSQL ordered them in the plan */
    const relOf = n=>{ let r = null; (function walk(x){ if(r) return; if(x['Alias']) { r = x['Alias']; return; } (x.Plans || []).forEach(walk); })(n); return r; };
    const outerAl = relOf(node.Plans[0]), innerAl = relOf(node.Plans[1]);
    const side = al=> al===J.a.al ? {...J.a, col:m[1]===al ? m[2] : m[4]} : {...J.b, col:m[1]===al ? m[2] : m[4]};
    const O = side(outerAl), I = side(innerAl);
    const TO = await sqResolve(db, O.t), TI = await sqResolve(db, I.t), MO = await sqMeta(db, TO), MI = await sqMeta(db, TI);
    const pick = (M, col)=> [...new Set([...M.pk, col, ...M.cols])].slice(0, 3);
    const co = pick(MO, O.col), ci = pick(MI, I.col);
    const load = async (T, cs, col, sorted)=> (await sqQ(db, `SELECT ctid::text, ${cs.map(sqIdent).join(', ')}, ${sqIdent(col)}${algo==='hash' ? `, (hashtext(${sqIdent(col)}::text)::bigint & 3)` : ''} FROM ${T.q} ORDER BY ${sorted ? sqIdent(col) + ', ctid' : 'ctid'}`)).rows;
    const ro = (await load(TO, co, O.col, algo==='merge')).map((v, i)=> ({k:'o:' + v[0], v:v.slice(1, 1 + co.length), key:v[1 + co.length], b:v[2 + co.length]}));
    const ri = (await load(TI, ci, I.col, algo==='merge')).map((v, i)=> ({k:'i:' + v[0], v:v.slice(1, 1 + ci.length), key:v[1 + ci.length], b:v[2 + ci.length]}));
    if(ro.length > 12 || ri.length > 12) throw new Error('This simulation replays joins of tables up to 12 rows each. Bigger joins run in the Playground.');
    const eq = (a, b)=> a!==null && b!==null && sqlFmt(a)===sqlFmt(b);
    const cmp = (a, b)=>{ const x = sqlFmt(a), y = sqlFmt(b); const nx = Number(x), ny = Number(y); return !isNaN(nx) && !isNaN(ny) ? nx - ny : x < y ? -1 : x > y ? 1 : 0; };
    const res = [], steps = [], c = {cmp:0, out:0};
    const resCols = [...co.map(x=> O.al + '.' + x), ...ci.map(x=> I.al + '.' + x)];
    const T = (nm, rows, cols, o={})=> sqTbl({name:nm, cap:o.cap || sqPl(rows.length, 'row'), cols, rows:rows.map(r=> ({k:r.k, v:r.v, cls:o.cls && o.cls[r.k] || '', tag:o.tag && o.tag[r.k] && o.tag[r.k][0], tagc:o.tag && o.tag[r.k] && o.tag[r.k][1]})), cls:o.tcls || 'src', empty:o.empty || 'no rows'});
    const tR = ()=> T('joined rows', res, resCols, {tcls:'res', empty:'nothing yet'});
    const add = (a, b)=>{ res.forEach(x=> x.cls = ''); res.push({k:`j:${a.k}|${b.k}`, v:[...a.v, ...b.v], cls:'new'}); c.out = res.length; };
    const oName = `${TO.name} ${O.al} (outer)`, iName = `${TI.name} ${I.al} (inner)`;
    const plan = `<p class="sq-ord-n">PostgreSQL's plan (forced with enable_* settings): <b>${esc(want)}</b>, outer ${esc(O.al)}, inner ${esc(I.al)}. ${node['Node Type']==='Nested Loop' ? `Inner side run ${node.Plans[1]['Actual Loops']} times.` : ''}${node.Plans[1].Plans && node.Plans[1].Plans[0] && node.Plans[1]['Hash Buckets'] ? '' : ''}</p>`;
    const hashN = algo==='hash' ? sqPlanNodes(p).map(x=> x.n).find(n=> n['Node Type']==='Hash') : null;
    steps.push({view:sqStage([`<div class="sq-pair">${T(oName, ro, co)}${T(iName, ri, ci)}</div>`, sqArrow(want), tR()]), lines:sqLinesOfClause(s, 'FROM'), side:plan, label:want, c:{...c},
      note:sqSay(authored.from, `PostgreSQL's plan for this join is a <b>${want}</b>, with <code>${esc(O.al)}</code> as the outer side and <code>${esc(I.al)}</code> as the inner side. The moves below replay that algorithm on these exact rows.`), why:authored.from_why});
    if(algo==='nested'){
      ro.forEach((r, i)=>{
        const ms = ri.filter(x=> eq(r.key, x.key)); c.cmp += ri.length; ms.forEach(x=> add(r, x));
        const cls = {}, tag = {}; ri.forEach(x=>{ cls[x.k] = eq(r.key, x.key) ? 'cur' : 'fail'; if(eq(r.key, x.key)) tag[x.k] = ['match', 'good']; });
        steps.push({view:sqStage([`<div class="sq-pair">${T(oName, ro, co, {cls:{[r.k]:'cur'}})}${T(iName, ri, ci, {cls, tag})}</div>`, sqArrow(want), tR()]), lines:[], side:plan, label:`outer row ${i + 1}`, c:{...c},
          note:i===0 && authored.row ? sqInline(authored.row) : `Outer row ${i + 1} (${esc(O.col)} = ${esc(sqlFmt(r.key) ?? 'NULL')}): the inner loop reads all ${ri.length} inner rows and compares each one. ${ms.length ? `${(ms.length + (ms.length===1 ? ' match' : ' matches'))}.` : 'No match.'} ${sqPl(c.cmp, 'comparison')} so far.`});
      });
      if(node.Plans[1]['Actual Loops']!==ro.length) throw new Error(SQ_FAIL);
    } else if(algo==='hash'){
      const bk = [[], [], [], []];
      const bucketsV = (hl, lit)=> `<div class="sq-bk">${bk.map((b, j)=> sqTbl({name:`bucket ${j}`, cap:sqPl(b.length, 'row'), cols:ci, rows:b.map(r=> ({k:r.k, v:r.v, cls:lit && lit[r.k] || ''})), cls:'bucket' + (hl===j ? ' lit' : ''), empty:'empty'})).join('')}</div>`;
      const nb = Math.max(1, Math.ceil(ri.length / 4));
      for(let i = 0; i < ri.length; i += nb){
        const now = ri.slice(i, i + nb); now.forEach(r=> bk[r.b].push(r));
        const left = ri.slice(i + nb);
        steps.push({view:sqStage([T(iName, left, ci, {empty:'all hashed', cap:left.length ? sqPl(left.length, 'row') + ' left' : `all ${ri.length} in buckets`}), sqArrow('build'), bucketsV(null, Object.fromEntries(now.map(r=> [r.k, 'new'])))]), lines:[], side:plan, label:'build the hash table', c:{...c},
          note:i===0 && authored.build ? sqInline(authored.build) : `<b>Build</b>: each inner row goes into a bucket chosen by hashing its <code>${esc(I.col)}</code>: ${now.map(r=> `${esc(sqlFmt(r.key))} → bucket ${r.b}`).join(', ')}. Equal keys always land in the same bucket.`});
      }
      ro.forEach((r, i)=>{
        const b = bk[r.b], ms = b.filter(x=> eq(r.key, x.key)); c.cmp += b.length; ms.forEach(x=> add(r, x));
        const lit = {}; b.forEach(x=> lit[x.k] = eq(r.key, x.key) ? 'cur' : 'fail');
        steps.push({view:sqStage([T(oName, ro, co, {cls:{[r.k]:'cur'}}), sqArrow('probe bucket ' + r.b), bucketsV(r.b, lit), sqArrow(want), tR()]), lines:[], side:plan, label:`probe with outer row ${i + 1}`, c:{...c},
          note:i===0 && authored.probe ? sqInline(authored.probe) : `<b>Probe</b>: outer row ${i + 1} hashes ${esc(sqlFmt(r.key) ?? 'NULL')} to bucket ${r.b} and compares only with the ${sqPl(b.length, 'row')} there. ${ms.length ? (ms.length + (ms.length===1 ? ' match' : ' matches')) + '.' : 'No match.'} ${sqPl(c.cmp, 'comparison')} so far, against ${ro.length * ri.length} for a nested loop.`});
      });
      if(hashN) steps[steps.length - 1].why = `PostgreSQL's real hash table here has ${hashN['Hash Buckets']} buckets; the picture folds the same hash values into 4 so they fit on screen.`;
    } else {
      let a = 0, b = 0;
      const view = (cls1, cls2, label)=> sqStage([`<div class="sq-pair">${T(oName + ', sorted', ro, co, {cls:cls1})}${T(iName + ', sorted', ri, ci, {cls:cls2})}</div>`, sqArrow(want), tR()]);
      steps.push({view:view({}, {}), lines:[], side:plan, label:'sort both sides', c:{...c},
        note:sqSay(authored.sort, `<b>Merge join</b> needs both sides sorted on the join key. Now one pointer walks down each side, like zipping two sorted lists together.`)});
      let guard = 0;
      while(a < ro.length && b < ri.length && guard++ < 60){
        const x = ro[a], y = ri[b], d = cmp(x.key, y.key); c.cmp++;
        const st = (ka, kb)=> ({[ka]:'cur'});
        if(d < 0 || x.key===null){ steps.push({view:view(st(x.k), {[y.k]:'cur'}), lines:[], side:plan, label:'move left', c:{...c}, note:`${esc(sqlFmt(x.key) ?? 'NULL')} &lt; ${esc(sqlFmt(y.key))}: no inner row can match it any more, so the outer pointer moves down.`}); a++; continue; }
        if(d > 0 || y.key===null){ steps.push({view:view({[x.k]:'cur'}, {[y.k]:'cur'}), lines:[], side:plan, label:'move right', c:{...c}, note:`${esc(sqlFmt(x.key))} &gt; ${esc(sqlFmt(y.key) ?? 'NULL')}: the inner pointer moves down to catch up.`}); b++; continue; }
        /* equal keys: every inner row with this key pairs with this outer row */
        let e = b; const hitI = {}; while(e < ri.length && cmp(ri[e].key, x.key)===0){ add(x, ri[e]); hitI[ri[e].k] = 'cur'; e++; }
        c.cmp += e - b - 1;
        steps.push({view:view({[x.k]:'cur'}, hitI), lines:[], side:plan, label:'match', c:{...c}, note:`${esc(sqlFmt(x.key))} = ${esc(sqlFmt(x.key))}: a match. ${e - b > 1 ? `The ${e - b} inner rows with this key all pair with it.` : 'It pairs with this inner row.'}`});
        a++;
        if(a < ro.length && cmp(ro[a].key, x.key)!==0) b = e;
      }
      steps.push({view:view({}, {}), lines:[], side:plan, label:'one side ends', c:{...c}, note:`One side has run out, so nothing further can match. Each row was passed over about once: ${c.cmp} comparisons, against ${ro.length * ri.length} for a nested loop.`});
    }
    /* the replay must make exactly the rows PostgreSQL's join made */
    const keyCols = [...co.map(x=> `${O.al}.${sqIdent(x)}`), ...ci.map(x=> `${I.al}.${sqIdent(x)}`)];
    const truth = (await sqQ(db, `SELECT ${keyCols.join(', ')} FROM ${K.FROM}`)).rows;
    if(!sqSame(truth, res.map(r=> r.v), false)) throw new Error(SQ_FAIL);
    const nodeRows = node['Actual Rows'];
    steps.push({view:sqStage([tR(), sqPlanTree(p, {lit:n=> n===node})]), lines:[], side:plan, label:'result', c:{...c},
      note:sqSay(authored.done, `${sqPl(res.length, 'joined row')}, exactly what PostgreSQL's ${want} produced (${nodeRows}). ${c.cmp} comparisons in the replay.`), why:authored.done_why});
    if(real.rows.length!==nodeRows && !K.LIMIT && !K.WHERE) throw new Error(SQ_FAIL);
    return {steps, counters:[['cmp', 'Key comparisons'], ['out', 'Joined rows']], sideTitle:'What the database did'};
  },
};
