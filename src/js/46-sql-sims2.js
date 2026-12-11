/* 46-sql-sims2.js: simulations for queries that combine or summarise rows. Like 45-sql-sims.js, every builder runs
   the SQL on the real PostgreSQL engine in a scratch database and draws only what came back; each one checks its last
   picture against PostgreSQL's own answer to the learner's query and refuses to show a picture that disagrees.

   join       FROM a JOIN b: each row of a is compared with every row of b; pairs whose ON test is TRUE glide into the
              joined rows, and outer joins add the rows nobody matched, padded with NULL.
   group      rows glide into one bucket per GROUP BY value, each bucket is squashed into one row by the aggregates,
              HAVING drops buckets, and the summary rows slide into the result.
   window     rows are split into partitions and sorted as OVER ( … ) says, then the window column is filled in one row
              at a time while the rows it reads (its frame) are lit.
   setop      the two halves of UNION / INTERSECT / EXCEPT run on their own, then their rows are merged or compared.
   cte        each WITH query is worked out first and shown as a named table; the main query is then drawn by the
              builder that fits it.
   recursive  WITH RECURSIVE, one round at a time: the starting rows, then each round's new rows, until a round adds
              nothing.
   query      picks one of the above (or pipeline) from the shape of the SQL, so a learner can edit a lesson's query
              into a different kind of query and still get a simulation. */
import { esc } from './00-core.js';
import { sqInline } from './00e-ui.js';
import { sqlErr, sqlFmt, sqlLab, sqlSetupOf, sqlSplit } from './41-sql-db.js';
import { sqArrow, sqStage, sqTbl } from './44-sql-learn.js';
import { SQL_SIMS, sqClauses, sqColsIn, sqIdent, sqLineOf, sqLinesOfClause, sqMeta, sqParen, sqPl, sqQ, sqResolve, sqSay, sqSplitList, sqSubs } from './45-sql-sims.js';
export const SQ_WORDS = ['SELECT', 'FROM', 'WHERE', 'GROUP BY', 'HAVING', 'WINDOW', 'ORDER BY', 'LIMIT', 'OFFSET', 'FETCH', 'UNION', 'INTERSECT', 'EXCEPT'];
export const SQ_AGG_RE = /\b(count|sum|avg|min|max|string_agg|array_agg|bool_and|bool_or|every)\s*\(/gi;
export const SQ_FAIL = 'The simulation could not follow this query exactly. It still runs: try it in the Playground.';
/* text with every bracketed SELECT blanked out (same length), so tests on the outer query ignore inner ones */
export function sqBlankSubs(s){
  let out = s; const re = /\(\s*select\b/gi; let m;
  while((m = re.exec(out))){ const e = sqParen(out, m.index); if(e < 0) break; out = out.slice(0, m.index) + ' '.repeat(e - m.index + 1) + out.slice(e + 1); re.lastIndex = m.index + 1; }
  return out;
}
/* the calls of the functions matched by re, outside inner SELECTs: name, whole text and the text between the brackets */
export function sqCalls(s, re){
  const bare = sqBlankSubs(s), out = []; re.lastIndex = 0; let m;
  while((m = re.exec(bare))){ const open = m.index + m[0].length - 1, e = sqParen(s, open); if(e < 0) break; out.push({name:m[1].toLowerCase(), text:s.slice(m.index, e + 1), arg:s.slice(open + 1, e).trim()}); }
  return out;
}
/* a SELECT list item: its expression and the name it was given with AS */
export function sqItem(it){ const m = it.match(/^([\s\S]*?)\s+as\s+("?)([A-Za-z_][\w$]*)\2\s*$/i); return m ? {expr:m[1].trim(), name:m[3]} : {expr:it.trim(), name:''}; }
export async function sqReal(db, s){ try{ return await sqQ(db, s); }catch(e){ const x = sqlErr(e); throw new Error('PostgreSQL rejected the query: ' + x.message + (x.hint ? ' Hint: ' + x.hint : '')); } }
export const sqRowKey = v=> v.map(x=>{ const f = sqlFmt(x); return f===null ? '\u0000' : f; }).join('\u0001');
/* the picture's final rows against PostgreSQL's answer: in order when the query has ORDER BY, as a bag otherwise */
export function sqSame(real, rows, ordered){ const a = real.map(sqRowKey), b = rows.map(sqRowKey); return ordered ? a.join('\n')===b.join('\n') : a.slice().sort().join('\n')===b.slice().sort().join('\n'); }
export const sqShort = (t, n)=> t.length > (n || 34) ? t.slice(0, (n || 34) - 1) + '…' : t;
export const sqTail = K=> (K.WHERE ? ' WHERE ' + K.WHERE : '');
export const sqEnd = K=> (K['ORDER BY'] ? ' ORDER BY ' + K['ORDER BY'] : '') + (K.LIMIT ? ' LIMIT ' + K.LIMIT : '') + (K.OFFSET ? ' OFFSET ' + K.OFFSET : '');
/* the order PostgreSQL works through a SELECT, with the clauses this query has */
export function sqOrderSide(K, cur, extra){
  const has = {from:true, where:'WHERE' in K, group:'GROUP BY' in K || extra==='agg', having:'HAVING' in K, select:true, window:extra==='window', order:'ORDER BY' in K, limit:'LIMIT' in K || 'OFFSET' in K};
  const list = [['from', 'FROM / JOIN'], ['where', 'WHERE'], ['group', 'GROUP BY'], ['having', 'HAVING'], ['window', 'Window functions'], ['select', 'SELECT'], ['order', 'ORDER BY'], ['limit', 'LIMIT']].filter(([k])=> has[k]);
  return `<ol class="sq-ord">${list.map(([k, t])=> `<li class="${k===cur ? 'on' : ''}">${t}</li>`).join('')}</ol><p class="sq-ord-n">The order PostgreSQL works through a SELECT. It is not the order the clauses are written in.</p>`;
}
export const sqKeys = (M, cols)=> Object.fromEntries(cols.filter(c=> M.pk.includes(c)).map(c=> [c, 'pk']).concat(cols.filter(c=> M.fks.some(f=> f.cols.includes(c)) && !M.pk.includes(c)).map(c=> [c, 'fk'])));

/* ---------- which builder fits a query ---------- */
export function sqShape(s){
  if(/^\s*with\s+recursive\b/i.test(s)) return 'recursive';
  if(/^\s*with\b/i.test(s)) return 'cte';
  if(!/^\s*select\b/i.test(s)) throw new Error('This simulation follows one SELECT query. Other statements run in the Playground.');
  const K = sqClauses(s, SQ_WORDS);
  if('UNION' in K || 'INTERSECT' in K || 'EXCEPT' in K) return 'setop';
  const sel = sqBlankSubs(K.SELECT || '');
  if(/\bover\s*\(/i.test(sel)) return 'window';
  SQ_AGG_RE.lastIndex = 0;
  if('GROUP BY' in K || 'HAVING' in K || SQ_AGG_RE.test(sel)) return 'group';
  if(/\bjoin\b/i.test(K.FROM || '') || sqSplitList(K.FROM || '').length > 1) return 'join';
  return 'pipeline';
}
SQL_SIMS.query = {
  async build(C, sql){
    const s = sql.trim().replace(/;\s*$/, '');
    if(sqlSplit(s).length!==1) throw new Error('This simulation follows one SELECT statement. Run several statements in the Playground.');
    const authored = s===C.sql.trim().replace(/;\s*$/, '') ? C.say || {} : {};
    const shape = sqShape(s);
    return sqlLab(sqlSetupOf(C), db=> SQL_SIMS[shape].run(db, s, authored));
  },
};

/* ---------- join: two tables, compared row by row ---------- */
export function sqParseFrom(from){
  const f = from.trim().replace(/\s+/g, ' ');
  const tbl = `("?[A-Za-z_][\\w.]*"?)(?: (?:AS )?(?!(?:INNER|LEFT|RIGHT|FULL|CROSS|NATURAL|JOIN|ON|USING|OUTER)\\b)([A-Za-z_]\\w*))?`;
  const side = (t, al)=> ({t, al:al || t.replace(/"/g, '').split('.').pop()});
  let m = f.match(new RegExp(`^${tbl} ?, ?${tbl}$`, 'i'));
  if(m) return {a:side(m[1], m[2]), b:side(m[3], m[4]), kind:'comma', how:'', cond:''};
  m = f.match(new RegExp(`^${tbl} (NATURAL )?(?:(INNER|LEFT|RIGHT|FULL|CROSS) )?(?:OUTER )?JOIN ${tbl}(?: (ON|USING) ([\\s\\S]+))?$`, 'i'));
  if(!m) return null;
  return {a:side(m[1], m[2]), b:side(m[5], m[6]), natural:!!m[3], kind:(m[4] || 'INNER').toUpperCase(), how:(m[7] || '').toUpperCase(), cond:(m[8] || '').trim()};
}
SQL_SIMS.join = {
  async run(db, s, authored){
    const K = sqClauses(s, SQ_WORDS);
    if(!K.SELECT || !K.FROM) throw new Error('This simulation follows a query of the form SELECT … FROM a JOIN b ON … .');
    if((K.FROM.match(/\bjoin\b/gi) || []).length + Math.max(0, sqSplitList(K.FROM).length - 1) > 1) throw new Error('This simulation follows one join between two tables. Queries that join three or more tables run in the Playground.');
    if(/^distinct\b/i.test(K.SELECT)) throw new Error('DISTINCT after a join is not drawn here. The query runs in the Playground.');
    if(sqSubs(K.FROM, []).length) throw new Error('A join with a query in brackets in FROM is not drawn here. Put it in a WITH query to see it step by step.');
    const J = sqParseFrom(K.FROM);
    if(!J) throw new Error('This simulation could not read the FROM clause. Write it as FROM a [alias] JOIN b [alias] ON … .');
    const real = await sqReal(db, s);
    const A = await sqResolve(db, J.a.t), B = await sqResolve(db, J.b.t), MA = await sqMeta(db, A), MB = await sqMeta(db, B);
    const a = J.a.al, b = J.b.al, kind = J.kind;
    let cond = J.cond;
    if(J.how==='USING') cond = cond.replace(/^\(|\)$/g, '').split(',').map(x=> x.trim()).map(cn=> `${a}.${cn} = ${b}.${cn}`).join(' AND ');
    if(J.natural){ const cs = MA.cols.filter(cn=> MB.cols.includes(cn)); cond = cs.map(cn=> `${a}.${cn} = ${b}.${cn}`).join(' AND '); }
    const cross = kind==='CROSS' || kind==='comma' || !cond;
    const outerL = kind==='LEFT' || kind==='FULL', outerR = kind==='RIGHT' || kind==='FULL';
    /* columns worth showing: all of a small table, otherwise the keys and the columns the query names */
    const pick = (M, al)=>{ if(M.cols.length <= 4) return M.cols;
      const used = new Set(sqColsIn(s, M.cols)), re = new RegExp(`\\b${al}\\.("?)(\\w+)\\1`, 'gi'); let m; while((m = re.exec(s))) used.add(m[2]);
      let cs = M.cols.filter(cn=> M.pk.includes(cn) || used.has(cn)); if(cs.length < 2) cs = M.cols.slice(0, 3); return cs.slice(0, 5); };
    const ca = pick(MA, a), cb = pick(MB, b);
    const load = async (T, cs, p)=> (await sqQ(db, `SELECT ctid::text, ${cs.map(sqIdent).join(', ')} FROM ${T.q} ORDER BY ctid`)).rows.map(v=> ({k:p + v[0], ctid:v[0], v:v.slice(1)}));
    const ra = await load(A, ca, 'a:'), rb = await load(B, cb, 'b:');
    const big = ra.length > 16 ? [A.name, ra.length] : rb.length > 16 ? [B.name, rb.length] : null;
    if(big) throw new Error(`This simulation steps through tables of up to 16 rows, and ${big[0]} has ${big[1]}. The query runs at any size in the Playground.`);
    const V = new Map((await sqQ(db, `SELECT ${a}.ctid::text, ${b}.ctid::text, ${cross ? 'true' : `(${cond}) IS TRUE`} FROM ${A.q} ${a} CROSS JOIN ${B.q} ${b}`)).rows.map(v=> [v[0] + '|' + v[1], v[2]]));
    /* the values of a's columns that the ON test reads, so a caption can say what was compared */
    const refs = (al, cs)=>{ const out = [], re = new RegExp(`\\b${al}\\.("?)(\\w+)\\1`, 'gi'); let m; while((m = re.exec(cond))) if(cs.includes(m[2]) && !out.includes(m[2])) out.push(m[2]); return out; };
    const aRefs = refs(a, ca);
    const L = w=> sqLinesOfClause(s, w), steps = [], res = [];
    const c = {a:ra.length, b:rb.length, cmp:0, out:0};
    const resCols = [...ca.map(x=> a + '.' + x), ...cb.map(x=> b + '.' + x)];
    const nameOf = (T, al)=> T.name + (al!==T.t ? ' ' + al : '');
    const tA = cls=> sqTbl({name:nameOf(A, a), cap:sqPl(ra.length, 'row'), cols:ca, keys:sqKeys(MA, ca), rows:ra.map(r=> ({k:r.k, v:r.v, cls:cls[r.k] || ''})), cls:'src'});
    const tB = (cls, tag)=> sqTbl({name:nameOf(B, b), cap:sqPl(rb.length, 'row'), cols:cb, keys:sqKeys(MB, cb), rows:rb.map(r=> ({k:r.k, v:r.v, cls:cls[r.k] || '', tag:tag[r.k] && tag[r.k][0], tagc:tag[r.k] && tag[r.k][1]})), cls:'src'});
    const tR = (rows, o={})=> sqTbl({name:o.name || 'joined rows', cap:o.cap || sqPl(rows.length, 'row'), cols:o.cols || resCols, rows, cls:'res', empty:'nothing yet'});
    const view = (clsA, clsB, tagB, label, rows)=> sqStage([`<div class="sq-pair">${tA(clsA)}${tB(clsB, tagB)}</div>`, sqArrow(label), tR(rows || res)]);
    const jl = kind==='comma' ? 'every pair' : kind==='INNER' ? 'JOIN' : kind + ' JOIN';
    const side = cur=> sqOrderSide(K, cur);
    const word = kind==='comma' ? 'FROM a, b' : (kind==='INNER' ? '' : kind + ' ') + 'JOIN';
    steps.push({view:view({}, {}, {}, jl), lines:L('FROM'), side:side('from'), label:'FROM', c:{...c},
      note:sqSay(authored.from, cross ? `<b>${esc(word)}</b> pairs every row of <b>${esc(a)}</b> with every row of <b>${esc(b)}</b>: ${ra.length} × ${rb.length} = ${ra.length * rb.length} combined rows, before any filter.`
        : `<b>${esc(word)}</b>: PostgreSQL takes each row of <b>${esc(a)}</b> in turn and compares it with every row of <b>${esc(b)}</b>. A pair joins the result when <code>${esc(cond)}</code> is TRUE.`), why:authored.from_why});
    ra.forEach((r, i)=>{
      const m = rb.filter(x=> V.get(r.ctid + '|' + x.ctid)); c.cmp += rb.length;
      res.forEach(x=>{ x.cls = ''; x.tag = ''; });
      m.forEach(x=> res.push({k:`j:${r.ctid}|${x.ctid}`, ka:r.ctid, kb:x.ctid, v:[...r.v, ...x.v], cls:'new'}));
      if(!m.length && outerL) res.push({k:`j:${r.ctid}|`, ka:r.ctid, kb:null, v:[...r.v, ...cb.map(()=> null)], cls:'new', tag:'no match', tagc:'warn'});
      c.out = res.length;
      const clsA = {[r.k]:'cur'}, clsB = {}, tagB = {};
      rb.forEach(x=>{ if(V.get(r.ctid + '|' + x.ctid)){ clsB[x.k] = 'cur'; if(!cross) tagB[x.k] = ['match', 'good']; } else clsB[x.k] = 'fail'; });
      const vals = aRefs.map(cn=> `${a}.${cn} = ${sqlFmt(r.v[ca.indexOf(cn)]) ?? 'NULL'}`).join(', ');
      const who = `Row ${i + 1} of ${esc(a)}${vals ? ` (<code>${esc(vals)}</code>)` : ''}`;
      const note = i===0 && authored.row ? sqInline(authored.row) : cross ? `${who}: it is paired with all ${rb.length} rows of ${esc(b)}, so ${rb.length} combined rows join the result.`
        : m.length ? `${who}: ${sqPl(m.length, 'row')} of ${esc(b)} make${m.length===1 ? 's' : ''} the ON test TRUE, so ${m.length===1 ? 'one combined row joins' : m.length + ' combined rows join'} the result.`
        : outerL ? `${who}: no row of ${esc(b)} matches. ${kind} JOIN keeps it anyway, with NULL in every ${esc(b)} column.`
        : `${who}: no row of ${esc(b)} matches, so this row adds nothing. ${kind==='RIGHT' ? 'RIGHT JOIN only keeps unmatched rows of the right table.' : 'An inner join leaves it out.'}`;
      steps.push({view:view(clsA, clsB, tagB, jl), lines:L('FROM'), side:side('from'), label:`row ${i + 1} of ${a}`, c:{...c}, note, why:i===0 ? authored.row_why : ''});
    });
    if(outerR){
      const used = new Set(res.map(x=> x.kb).filter(Boolean)), um = rb.filter(x=> !used.has(x.ctid));
      res.forEach(x=>{ x.cls = ''; x.tag = ''; });
      um.forEach(x=> res.push({k:`j:|${x.ctid}`, ka:null, kb:x.ctid, v:[...ca.map(()=> null), ...x.v], cls:'new', tag:'no match', tagc:'warn'}));
      c.out = res.length;
      const clsB = {}, tagB = {}; rb.forEach(x=>{ clsB[x.k] = used.has(x.ctid) ? 'fail' : 'cur'; if(!used.has(x.ctid)) tagB[x.k] = ['no match', 'warn']; });
      steps.push({view:view({}, clsB, tagB, jl), lines:L('FROM'), side:side('from'), label:'unmatched rows of ' + b, c:{...c},
        note:sqSay(authored.right, um.length ? `${kind} JOIN also keeps the ${sqPl(um.length, 'row')} of ${esc(b)} that no row of ${esc(a)} matched, with NULL in every ${esc(a)} column.` : `Every row of ${esc(b)} found a match, so ${kind} JOIN has nothing more to add.`), why:authored.right_why});
    }
    /* the joined rows must be exactly the pairs PostgreSQL's own join produces */
    const pairs = (await sqQ(db, `SELECT ${a}.ctid::text, ${b}.ctid::text FROM ${K.FROM}`)).rows.map(v=> (v[0] || '') + '|' + (v[1] || '')).sort().join(' ');
    if(pairs!==res.map(x=> (x.ka || '') + '|' + (x.kb || '')).sort().join(' ')) throw new Error(SQ_FAIL);
    let rows = res.map(x=> ({...x, cls:'', tag:''}));
    if(K.WHERE){
      const W = new Map((await sqQ(db, `SELECT ${a}.ctid::text, ${b}.ctid::text, (${K.WHERE}) IS TRUE, (${K.WHERE}) IS NULL FROM ${K.FROM}`)).rows.map(v=> [(v[0] || '') + '|' + (v[1] || ''), v[2] ? 'true' : v[3] ? 'unknown' : 'false']));
      const vd = x=> W.get((x.ka || '') + '|' + (x.kb || ''));
      const tagged = rows.map(x=> ({...x, cls:vd(x)==='true' ? '' : 'fail', tag:vd(x)==='true' ? '' : vd(x), tagc:vd(x)==='unknown' ? 'warn' : 'bad'}));
      const keep = rows.filter(x=> vd(x)==='true'), unk = rows.filter(x=> vd(x)==='unknown').length;
      steps.push({view:view({}, {}, {}, jl, tagged), lines:L('WHERE'), side:side('where'), label:'WHERE ' + sqShort(K.WHERE, 28), c:{...c},
        note:sqSay(authored.where, `<b>WHERE ${esc(K.WHERE)}</b> tests each joined row: ${keep.length} of ${rows.length} pass.${unk ? ` ${unk === 1 ? 'One row gives' : unk + ' rows give'} UNKNOWN because a NULL from the join was compared, and WHERE drops ${unk===1 ? 'it' : 'them'} too.` : ''}`), why:authored.where_why});
      rows = keep;
    }
    const fq = await sqQ(db, `SELECT ${K.SELECT}, ${a}.ctid::text AS __a, ${b}.ctid::text AS __b FROM ${K.FROM}${sqTail(K)}${sqEnd(K)}`);
    const fcols = fq.fields.slice(0, -2).map(f=> f.name);
    const fin = fq.rows.map(v=> ({k:`j:${v[v.length - 2] || ''}|${v[v.length - 1] || ''}`, v:v.slice(0, -2), cls:'done'}));
    if(!sqSame(real.rows, fin.map(x=> x.v), 'ORDER BY' in K)) throw new Error(SQ_FAIL);
    c.out = fin.length;
    const parts = [K.SELECT.trim()!=='*' ? `<b>SELECT ${esc(sqShort(K.SELECT, 60))}</b> keeps the columns you asked for` : '', K['ORDER BY'] ? `<b>ORDER BY ${esc(K['ORDER BY'])}</b> sorts them` : '', K.LIMIT || K.OFFSET ? 'LIMIT and OFFSET keep one slice' : ''].filter(Boolean);
    steps.push({view:sqStage([`<div class="sq-pair">${tA({})}${tB({}, {})}</div>`, sqArrow('result'), tR(fin, {name:'result', cap:sqPl(fin.length, 'row') + ' returned', cols:fcols})]), lines:[], side:side(K['ORDER BY'] ? 'order' : 'select'), label:'result', c:{...c},
      note:sqSay(authored.done, `${parts.length ? parts.join(', ') + '. ' : ''}PostgreSQL returns ${sqPl(fin.length, 'row')}.`), why:authored.done_why});
    return {steps, counters:[['a', `Rows in ${a}`], ['b', `Rows in ${b}`], ['cmp', 'Pairs compared'], ['out', 'Joined rows']], sideTitle:'What the database did'};
  },
};

/* ---------- group: buckets and aggregates ---------- */
SQL_SIMS.group = {
  async run(db, s, authored){
    const K = sqClauses(s, SQ_WORDS);
    if(!K.SELECT || !K.FROM) throw new Error('This simulation follows a query of the form SELECT … FROM … GROUP BY … .');
    if(/^distinct\b/i.test(K.SELECT)) throw new Error('DISTINCT together with GROUP BY is not drawn here. The query runs in the Playground.');
    if(/\b(rollup|cube|grouping\s+sets)\b/i.test(K['GROUP BY'] || '')) throw new Error('ROLLUP, CUBE and GROUPING SETS are not drawn here. The query runs in the Playground.');
    const real = await sqReal(db, s);
    const items = sqSplitList(K.SELECT), alias = {};
    items.forEach(it=>{ const x = sqItem(it); if(x.name) alias[x.name.toLowerCase()] = x.expr; });
    const gb = K['GROUP BY'] ? sqSplitList(K['GROUP BY']).map(g=> /^\d+$/.test(g) ? sqItem(items[+g - 1] || g).expr : alias[g.toLowerCase()] || g) : [];
    const aggs = sqCalls(K.SELECT + ' , ' + (K.HAVING || ''), SQ_AGG_RE);
    const norm = t=> t.replace(/\s+/g, ' ').trim().toLowerCase();
    const disp = [];
    [...gb, ...aggs.map(x=> sqSplitList(x.arg.replace(/^distinct\s+/i, '').replace(/\border\s+by[\s\S]*$/i, ''))[0] || '')].forEach(e=>{ if(e && e!=='*' && !disp.some(d=> norm(d)===norm(e))) disp.push(e); });
    const shown = disp.slice(0, 5), dsql = shown.length ? shown : ['row_number() OVER ()'], dnames = shown.length ? shown.map(e=> sqShort(e, 24)) : ['row'];
    const gkey = gb.length ? `ROW(${gb.join(', ')})::text` : `'all'`;
    const src = await sqQ(db, `SELECT ${dsql.map(e=> `(${e})`).join(', ')}, ${gkey}, ${K.WHERE ? `(${K.WHERE}) IS TRUE` : 'true'}${gb.map(g=> `, (${g})`).join('')} FROM ${K.FROM}`);
    const nd = dsql.length;
    if(src.rows.length > 40) throw new Error(`This simulation moves up to 40 rows into groups, and this query starts from ${src.rows.length}. It runs at any size in the Playground.`);
    const rows = src.rows.map((v, i)=> ({k:'s:' + i, v:v.slice(0, nd), g:v[nd], w:v[nd + 1], gv:v.slice(nd + 2)}));
    const kept = rows.filter(r=> r.w);
    const groups = [];
    kept.forEach(r=>{ let g = groups.find(x=> x.g===r.g); if(!g){ g = {g:r.g, rows:[], label:gb.length ? gb.map((e, j)=> `${sqShort(e, 18)} = ${sqlFmt(r.gv[j]) ?? 'NULL'}`).join(', ') : 'all rows'}; groups.push(g); } g.rows.push(r); });
    if(!gb.length && !groups.length) groups.push({g:'all', rows:[], label:'all rows'});
    const gq = await sqQ(db, `SELECT ${K.SELECT}, ${gkey} AS __g${K.HAVING ? `, (${K.HAVING}) IS TRUE AS __h` : ''} FROM ${K.FROM}${sqTail(K)}${gb.length ? ' GROUP BY ' + K['GROUP BY'] : ''}${K['ORDER BY'] ? ' ORDER BY ' + K['ORDER BY'] : ''}`);
    const nOut = gq.fields.length - (K.HAVING ? 2 : 1), outCols = gq.fields.slice(0, nOut).map(f=> f.name);
    const summary = new Map(gq.rows.map(v=> [v[nOut], {v:v.slice(0, nOut), h:K.HAVING ? v[nOut + 1] : true}]));
    if(groups.length!==gq.rows.length || groups.some(g=> !summary.has(g.g))) throw new Error(SQ_FAIL);
    if(groups.length > 14) throw new Error(`This query makes ${groups.length} groups, more than this simulation can lay out (14). It runs in the Playground.`);
    const L = w=> sqLinesOfClause(s, w), steps = [], c = {read:rows.length, kept:kept.length, groups:0, out:0};
    const side = cur=> sqOrderSide(K, cur, 'agg');
    const srcT = (left, cls, tag)=> sqTbl({name:'rows', cap:`${left.length} of ${rows.length}`, cols:dnames, rows:left.map(r=> ({k:r.k, v:r.v, cls:cls && cls[r.k] || '', tag:tag && tag[r.k], tagc:'bad'})), cls:'src', empty:'all grouped'});
    const bucketsT = (bs, o={})=> bs.length ? `<div class="sq-bk">${bs.map(b=> o.sum ? sqTbl({name:b.label, cap:o.cap ? o.cap(b) : '1 row', cols:outCols, rows:[{k:'g:' + b.g, v:summary.get(b.g).v, cls:o.cls ? o.cls(b) : 'upd', tag:o.tag && o.tag(b), tagc:o.tagc && o.tagc(b)}], cls:'bucket' + (o.dim && o.dim(b) ? ' dim' : '')})
      : sqTbl({name:b.label, cap:sqPl(b.rows.length, 'row'), cols:dnames, rows:b.rows.map(r=> ({k:r.k, v:r.v, cls:b.fresh ? 'new' : ''})), cls:'bucket', empty:'no rows'})).join('')}</div>` : '<div class="sq-bk"><p class="sq-bk-e">groups appear here</p></div>';
    steps.push({view:sqStage([srcT(rows), sqArrow(gb.length ? 'GROUP BY' : 'one group'), bucketsT([])]), lines:L('FROM'), side:side('from'), label:'FROM', c:{...c, kept:0},
      note:sqSay(authored.from, `<b>FROM ${esc(sqShort(K.FROM, 50))}</b>: ${sqPl(rows.length, 'row')} to summarise. The table shows only the values the grouping and the totals use.`), why:authored.from_why});
    let left = rows;
    if(K.WHERE){
      const cls = {}, tag = {}; rows.forEach(r=>{ if(!r.w){ cls[r.k] = 'fail'; tag[r.k] = 'WHERE: false'; } });
      steps.push({view:sqStage([srcT(rows, cls, tag), sqArrow(gb.length ? 'GROUP BY' : 'one group'), bucketsT([])]), lines:L('WHERE'), side:side('where'), label:'WHERE ' + sqShort(K.WHERE, 26), c:{...c},
        note:sqSay(authored.where, `<b>WHERE ${esc(K.WHERE)}</b> runs first, on single rows: ${kept.length} of ${rows.length} pass. Only those are grouped.`), why:authored.where_why});
      left = kept;
    }
    const placed = [];
    const batch = groups.length > 8 ? 2 : 1;
    for(let j = 0; j < groups.length; j += batch){
      const now = groups.slice(j, j + batch);
      placed.forEach(b=> b.fresh = false); now.forEach(b=>{ b.fresh = true; placed.push(b); });
      const done = new Set(placed.flatMap(b=> b.rows.map(r=> r.k)));
      left = left.filter(r=> !done.has(r.k)); c.groups = placed.length;
      const g = now[0];
      steps.push({view:sqStage([srcT(left), sqArrow(gb.length ? 'GROUP BY' : 'one group'), bucketsT(placed)]), lines:L('GROUP BY'), side:side('group'), label:gb.length ? 'group ' + sqShort(g.label, 26) : 'one group', c:{...c},
        note:j===0 && authored.group ? sqInline(authored.group) : gb.length ? `Rows with <code>${esc(now.map(x=> x.label).join('</code> and <code>'))}</code> go into ${now.length===1 ? 'their own group' : 'their own groups'}: ${now.map(x=> sqPl(x.rows.length, 'row')).join(' and ')}.`
          : `Without GROUP BY, all ${sqPl(g.rows.length, 'row')} form <b>one group</b>, so the query returns one summary row.`, why:j===0 ? authored.group_why : ''});
    }
    /* each bucket becomes one row; for the first one, the first total is worked out in words and checked */
    let how = '';
    const g0 = groups[0], s0 = summary.get(g0.g), first = aggs[0];
    if(first && g0){
      const arg = sqSplitList(first.arg.replace(/^distinct\s+/i, ''))[0] || '', at = shown.findIndex(d=> norm(d)===norm(arg));
      const oi = items.findIndex(it=> norm(sqItem(it).expr)===norm(first.text));
      if(oi >= 0 && oi < nOut){
        const got = s0.v[oi], vals = at >= 0 ? g0.rows.map(r=> r.v[at]).filter(v=> v!==null && v!==undefined) : [];
        const nums = vals.map(Number), list = vals.map(v=> sqlFmt(v));
        let calc = null, txt = '';
        if(first.name==='count'){ calc = arg==='*' ? g0.rows.length : vals.length; txt = arg==='*' ? `${g0.rows.length} rows` : `${vals.length} values that are not NULL`; }
        else if(at >= 0 && vals.length && nums.every(n=> !isNaN(n)) && /^(sum|avg|min|max)$/.test(first.name) && !/^distinct/i.test(first.arg)){
          const sum = nums.reduce((x, y)=> x + y, 0);
          calc = first.name==='sum' ? sum : first.name==='avg' ? sum / nums.length : first.name==='min' ? Math.min(...nums) : Math.max(...nums);
          txt = first.name==='sum' ? (list.length <= 6 ? list.join(' + ') : `the ${list.length} values`) : first.name==='avg' ? `${list.length <= 6 ? '(' + list.join(' + ') + ')' : 'the total'} ÷ ${nums.length}` : `the ${first.name==='min' ? 'smallest' : 'largest'} of ${list.length <= 6 ? list.join(', ') : list.length + ' values'}`;
        }
        if(calc!==null && Math.abs(calc - Number(got)) <= 1e-6 * Math.max(1, Math.abs(calc))) how = ` For <code>${esc(g0.label)}</code>, <code>${esc(first.text)}</code> is ${esc(txt)} = <b>${esc(sqlFmt(got))}</b>.`;
      }
    }
    steps.push({view:sqStage([bucketsT(groups, {sum:true})]), lines:L('SELECT'), side:side('select'), label:'aggregate', c:{...c},
      note:sqSay(authored.agg, `Each group is squashed into <b>one row</b>: the grouped values, plus every aggregate worked out over that group's rows.${how}`), why:authored.agg_why});
    let survivors = groups;
    if(K.HAVING){
      const ok = b=> summary.get(b.g).h;
      survivors = groups.filter(ok);
      steps.push({view:sqStage([bucketsT(groups, {sum:true, cls:b=> ok(b) ? 'cur' : 'fail', tag:b=> ok(b) ? 'kept' : 'dropped', tagc:b=> ok(b) ? 'good' : 'bad', dim:b=> !ok(b)})]), lines:L('HAVING'), side:side('having'), label:'HAVING ' + sqShort(K.HAVING, 26), c:{...c},
        note:sqSay(authored.having, `<b>HAVING ${esc(K.HAVING)}</b> tests whole groups, after the totals exist: ${survivors.length} of ${groups.length} pass. WHERE could not do this, because it runs before the groups are made.`), why:authored.having_why});
    }
    /* the summary rows, in PostgreSQL's order, then LIMIT/OFFSET */
    let fin = gq.rows.filter(v=> !K.HAVING || v[nOut + 1]).map(v=> ({k:'g:' + v[nOut], v:v.slice(0, nOut), cls:'done'}));
    if(K.LIMIT || K.OFFSET){
      const off = K.OFFSET ? +((await sqQ(db, `SELECT (${K.OFFSET})::bigint`)).rows[0][0]) : 0;
      const lim = K.LIMIT && !/^all$/i.test(K.LIMIT) ? +((await sqQ(db, `SELECT (${K.LIMIT})::bigint`)).rows[0][0]) : Infinity;
      fin = fin.slice(off, off + lim);
    }
    if(!sqSame(real.rows, fin.map(x=> x.v), 'ORDER BY' in K)) throw new Error(SQ_FAIL);
    c.out = fin.length;
    steps.push({view:sqStage([sqTbl({name:'result', cap:sqPl(fin.length, 'row') + ' returned', cols:outCols, rows:fin, cls:'res'})]), lines:[...L('ORDER BY'), ...L('LIMIT')], side:side(K['ORDER BY'] ? 'order' : 'select'), label:'result', c:{...c},
      note:sqSay(authored.done, `${K['ORDER BY'] ? `<b>ORDER BY ${esc(K['ORDER BY'])}</b> sorts the summary rows. ` : ''}One row per group: PostgreSQL returns ${sqPl(fin.length, 'row')}.`), why:authored.done_why});
    return {steps, counters:[['read', 'Rows read'], ['kept', 'Rows grouped'], ['groups', 'Groups'], ['out', 'Rows in the result']], sideTitle:'What the database did'};
  },
};

/* ---------- window: partitions, order and frames ---------- */
SQL_SIMS.window = {
  async run(db, s, authored){
    const K = sqClauses(s, SQ_WORDS);
    if(!K.SELECT || !K.FROM) throw new Error('This simulation follows a query of the form SELECT …, f(…) OVER (…) FROM … .');
    if('GROUP BY' in K || 'HAVING' in K) throw new Error('Window functions over grouped rows are not drawn here. The query runs in the Playground.');
    if('WINDOW' in K) throw new Error('Named windows (WINDOW w AS …) are not drawn here. Write the window inside OVER ( … ) to see it.');
    if(/^distinct\b/i.test(K.SELECT)) throw new Error('DISTINCT with a window function is not drawn here. The query runs in the Playground.');
    const real = await sqReal(db, s);
    const items = sqSplitList(K.SELECT);
    const wi = items.map((it, i)=> ({i, it, bare:sqBlankSubs(it)})).filter(x=> /\bover\s*\(/i.test(x.bare));
    const W = wi[0], ov = W.bare.search(/\bover\s*\(/i), open = W.it.indexOf('(', ov), close = sqParen(W.it, open);
    const spec = W.it.slice(open + 1, close).trim();
    if(!spec && /^\s*\w+\s*$/.test(W.it.slice(ov + 4))) throw new Error('Named windows are not drawn here.');
    const head = W.it.slice(0, ov).trim(), fm = head.match(/^([A-Za-z_]+)\s*\(/), fopen = fm ? head.indexOf('(') : -1;
    const exact = !!fm && sqParen(head, fopen)===head.length - 1;
    const fname = fm ? fm[1].toLowerCase() : '', fArgs = fm ? sqSplitList(head.slice(fopen + 1, sqParen(head, fopen))) : [];
    const part = (spec.match(/^\s*partition\s+by\s+([\s\S]*?)(?=\border\s+by\b|\b(?:rows|range|groups)\s+(?:between|unbounded|current|\d)|$)/i) || [])[1];
    const ord = (spec.match(/\border\s+by\s+([\s\S]*?)(?=\b(?:rows|range|groups)\s+(?:between|unbounded|current|\d)|$)/i) || [])[1];
    const fr = spec.match(/\b(rows|range|groups)\s+((?:between|unbounded|current|\d)[\s\S]*)$/i);
    const bare = [part ? 'PARTITION BY ' + part.trim() : '', ord ? 'ORDER BY ' + ord.trim() : ''].join(' ');
    const pItems = part ? sqSplitList(part) : [];
    const argSql = fArgs[0] && fArgs[0]!=='*' && !/^\d+$/.test(fArgs[0]) ? `(${fArgs[0]})` : 'NULL';
    const q = await sqQ(db, `SELECT __q.*, row_number() OVER () AS __o FROM (SELECT ${K.SELECT}, row_number() OVER (${bare}) AS __rn, rank() OVER (${bare}) AS __rk, ${part ? `dense_rank() OVER (ORDER BY ${part})` : '1'} AS __p, ${pItems.length ? `json_build_array(${part})::text` : `'[]'`} AS __pv, ${argSql} AS __a FROM ${K.FROM}${sqTail(K)}${sqEnd(K)}) __q`);
    const nOut = q.fields.length - 6, cols = q.fields.slice(0, nOut).map(f=> f.name);
    if(q.rows.length > 30) throw new Error(`This simulation fills in up to 30 rows one at a time, and this query returns ${q.rows.length}. It runs at any size in the Playground.`);
    /* which result columns are window columns: a * in the list widens the columns after it */
    const stars = items.filter(it=> /(^|\.)\*$/.test(it.trim()));
    if(stars.length > 1) throw new Error('Use at most one * with a window function in this simulation.');
    const width = it=> /(^|\.)\*$/.test(it.trim()) ? nOut - (items.length - 1) : 1;
    const colOf = i=> items.slice(0, i).reduce((n, it)=> n + width(it), 0);
    const wcols = wi.map(x=> colOf(x.i)), wc = wcols[0];
    const rows = q.rows.map(v=> ({k:'w:' + v[nOut + 5], v:v.slice(0, nOut), rn:+v[nOut], rk:+v[nOut + 1], p:+v[nOut + 2], pv:JSON.parse(v[nOut + 3]), a:v[nOut + 4], o:+v[nOut + 5]}));
    const parts = [...new Set(rows.map(r=> r.p))].sort((x, y)=> x - y).map(p=> rows.filter(r=> r.p===p).sort((x, y)=> x.rn - y.rn));
    const plabel = P=> pItems.length ? pItems.map((e, j)=> `${sqShort(e, 18)} = ${sqlFmt(P[0].pv[j]) ?? 'NULL'}`).join(', ') : 'all rows (one window)';
    /* the rows the function reads for the row at idx, or null when the frame is one this picture does not draw */
    const frameOf = (P, idx)=>{
      const r = P[idx], n = P.length;
      const peersEnd = ()=>{ let j = idx; while(j + 1 < n && P[j + 1].rk===r.rk) j++; return j; }, peersStart = ()=>{ let j = idx; while(j > 0 && P[j - 1].rk===r.rk) j--; return j; };
      if(fname==='lag' || fname==='lead'){ const off = fArgs[1]==null ? 1 : /^\d+$/.test(fArgs[1].trim()) ? +fArgs[1] : null; if(off===null) return null; const j = fname==='lag' ? idx - off : idx + off; return {rows:j >= 0 && j < n ? [j] : [], off}; }
      if(fname==='row_number') return {rows:[idx]};
      if(/^(rank|dense_rank|percent_rank|cume_dist|ntile)$/.test(fname)){ const out = []; for(let j = 0; j < n; j++) if(P[j].rk===r.rk) out.push(j); return {rows:out}; }
      let lo = 0, hi = n - 1, how = ord ? 'def' : 'all';
      if(fr){
        const mode = fr[1].toLowerCase(), t = fr[2].toLowerCase().replace(/\s+/g, ' ').trim(); if(/exclude/.test(t)) return null;
        const m = t.match(/^between (.+) and (.+)$/), x = m ? m[1] : t, y = m ? m[2] : 'current row';
        const bound = (b, start)=>{ if(b==='unbounded preceding') return 0; if(b==='unbounded following') return n - 1; if(b==='current row') return mode==='rows' ? idx : start ? peersStart() : peersEnd();
          const k = b.match(/^(\d+) (preceding|following)$/); return k && mode==='rows' ? idx + (k[2]==='preceding' ? -1 : 1) * +k[1] : null; };
        lo = bound(x, true); hi = bound(y, false); if(lo===null || hi===null) return null; lo = Math.max(0, lo); hi = Math.min(n - 1, hi); how = 'own';
      } else if(ord) hi = peersEnd();
      const out = []; for(let j = lo; j <= hi; j++) out.push(j); return {rows:out, how};
    };
    const L = w=> sqLinesOfClause(s, w), steps = [], c = {rows:rows.length, parts:parts.length, done:0, read:0};
    const side = cur=> sqOrderSide(K, cur, 'window');
    const wline = (()=>{ const at = s.indexOf(W.it); if(at < 0) return L('SELECT'); const a = sqLineOf(s, at), b = sqLineOf(s, at + W.it.length); return Array.from({length:b - a + 1}, (_, i)=> a + i); })();
    const filled = new Set();
    const cellsOf = (r, cur)=> r.v.map((v, j)=> wcols.includes(j) && !filled.has(r.k) ? '…' : v);
    const ccOf = (r, cur)=> r.v.map((v, j)=> wcols.includes(j) ? (filled.has(r.k) ? (cur ? 'chg' : '') : 'wait') : '');
    const tbl = (name, list, o={})=> sqTbl({name, cap:o.cap || sqPl(list.length, 'row'), cols, rows:list.map(r=> ({k:r.k, v:cellsOf(r), cc:ccOf(r, o.cur===r.k), cls:o.cls && o.cls[r.k] || '', tag:o.tag && o.tag[r.k], tagc:'good'})), cls:o.tcls || 'src'});
    const byOut = rows.slice().sort((x, y)=> x.o - y.o);
    steps.push({view:sqStage([tbl('rows', byOut)]), lines:L('FROM'), side:side('from'), label:'FROM', c:{...c},
      note:sqSay(authored.from, `<b>FROM ${esc(sqShort(K.FROM, 40))}</b>${K.WHERE ? ` and <b>WHERE</b>` : ''}: ${sqPl(rows.length, 'row')}. The window column${wi.length > 1 ? 's start' : ' starts'} empty.`), why:authored.from_why});
    const ptables = (o={})=> `<div class="sq-bk">${parts.map(P=> tbl(plabel(P), P, {...o, tcls:'bucket'})).join('')}</div>`;
    steps.push({view:sqStage([ptables()]), lines:wline, side:side('window'), label:'OVER (' + sqShort(spec, 24) + ')', c:{...c},
      note:sqSay(authored.split, `<b>OVER (${esc(spec)})</b>: ${part ? `PARTITION BY splits the rows into ${sqPl(parts.length, 'group')}` : 'with no PARTITION BY, all rows form one window'}${ord ? `, and ORDER BY ${esc(ord.trim())} sorts each one` : ''}. Unlike GROUP BY, every row stays: each one just gets a new value.`), why:authored.split_why});
    let shownFirst = false;
    for(const P of parts){
      for(let idx = 0; idx < P.length; idx++){
        const r = P[idx], F = frameOf(P, idx), val = r.v[wc];
        filled.add(r.k); c.done++;
        const cls = {}; if(F) F.rows.forEach(j=>{ cls[P[j].k] = 'frm'; }); cls[r.k] = 'cur';
        if(F) c.read = F.rows.length;
        /* the totals are worked out again from the frame's values and must match PostgreSQL's */
        let calc = '';
        if(exact && F && F.how && /^(sum|count|avg|min|max)$/.test(fname) && !/^distinct/i.test(fArgs[0] || '')){
          const vals = F.rows.map(j=> P[j].a).filter(v=> v!==null && v!==undefined), nums = vals.map(Number);
          const want = fname==='count' ? (fArgs[0]==='*' ? F.rows.length : vals.length) : !nums.length ? null : fname==='sum' ? nums.reduce((x, y)=> x + y, 0) : fname==='avg' ? nums.reduce((x, y)=> x + y, 0) / nums.length : fname==='min' ? Math.min(...nums) : Math.max(...nums);
          const got = val===null ? null : Number(val);
          if(want===null ? got!==null : Math.abs(want - got) > 1e-6 * Math.max(1, Math.abs(want))) throw new Error(SQ_FAIL);
          const ls = vals.map(v=> sqlFmt(v));
          calc = fname==='sum' ? (ls.length <= 6 ? ls.join(' + ') : `the ${ls.length} values`) : fname==='count' ? sqPl(fArgs[0]==='*' ? F.rows.length : vals.length, 'row') : fname==='avg' ? `${ls.length <= 5 ? '(' + ls.join(' + ') + ')' : 'their total'} ÷ ${ls.length}` : `the ${fname==='min' ? 'smallest' : 'largest'} of ${ls.length <= 6 ? ls.join(', ') : ls.length + ' values'}`;
        }
        const v = `<b>${esc(sqlFmt(val) ?? 'NULL')}</b>`, pos = `Row ${idx + 1} of ${parts.length > 1 ? `<code>${esc(plabel(P))}</code>` : 'the window'}`;
        const peers = F ? F.rows.length : 1;
        let note;
        if(fname==='row_number') note = `${pos}${ord ? ` in order of <code>${esc(ord.trim())}</code>` : ''}, so <b>row_number</b> = ${v}.${ord ? '' : ' With no ORDER BY in OVER, that order is whatever order the rows arrived in.'}`;
        else if(fname==='rank') note = `${pos}: ${r.rk - 1} row${r.rk - 1===1 ? ' comes' : 's come'} strictly before it${peers > 1 ? `, and ${peers - 1} other${peers - 1===1 ? ' row ties' : ' rows tie'} with it` : ''}, so <b>rank</b> = ${v}.${peers > 1 ? ' Ties share a rank, and the next rank skips ahead.' : ''}`;
        else if(fname==='dense_rank') note = `${pos}: <b>dense_rank</b> = ${v}, the number of different values up to and including this one${peers > 1 ? `. It ties with ${peers - 1} other${peers - 1===1 ? ' row' : ' rows'}` : ''}. No gaps after ties.`;
        else if((fname==='lag' || fname==='lead') && F) note = `${pos}: <code>${esc(head)}</code> looks ${F.off} row${F.off===1 ? '' : 's'} ${fname==='lag' ? 'back' : 'ahead'}. ${F.rows.length ? `That row has <code>${esc(fArgs[0])}</code> = ${v}.` : `There is no such row in this ${parts.length > 1 ? 'partition' : 'window'}, so the answer is ${v}${fArgs[2] ? ' (the default you gave)' : ''}.`}`;
        else if(calc) note = `${pos}: <code>${esc(head)}</code> reads ${F.how==='def' ? 'from the first row up to this one' + (peers > idx + 1 ? ' and its ties' : '') : F.how==='all' ? `the whole ${parts.length > 1 ? 'partition' : 'window'}` : `rows ${F.rows[0] + 1} to ${F.rows[F.rows.length - 1] + 1}`}: ${esc(calc)} = ${v}.`;
        else note = `${pos}: <code>${esc(sqShort(head, 40))}</code> = ${v}.`;
        if(!shownFirst && authored.row){ note = sqInline(authored.row); }
        steps.push({view:sqStage([ptables({cls, cur:r.k})]), lines:wline, side:side('window'), label:`row ${idx + 1}${parts.length > 1 ? ' of ' + sqShort(plabel(P), 20) : ''}`, c:{...c}, note, why:!shownFirst ? authored.row_why : ''});
        shownFirst = true;
      }
    }
    if(!sqSame(real.rows, byOut.map(r=> r.v), 'ORDER BY' in K)) throw new Error(SQ_FAIL);
    steps.push({view:sqStage([tbl('result', byOut, {cap:sqPl(rows.length, 'row') + ' returned', tcls:'res'})]), lines:L('ORDER BY'), side:side(K['ORDER BY'] ? 'order' : 'select'), label:'result', c:{...c, read:0},
      note:sqSay(authored.done, K['ORDER BY'] ? `<b>ORDER BY ${esc(K['ORDER BY'])}</b> puts the rows in their final order. Every input row is still here, each with its new value.` : `Every input row is still here, each with its new value. There is no ORDER BY at the end, so PostgreSQL returns them in the order it worked them out.`), why:authored.done_why});
    return {steps, counters:[['rows', 'Rows'], ['parts', parts.length > 1 || part ? 'Partitions' : 'Windows'], ['done', 'Values filled in'], ['read', 'Rows this value reads']], sideTitle:'What the database did'};
  },
};

/* ---------- setop: UNION, INTERSECT, EXCEPT ---------- */
SQL_SIMS.setop = {
  async run(db, s, authored){
    const top = sqClauses(s, ['UNION', 'INTERSECT', 'EXCEPT']), hits = top._hits;
    if(hits.length!==1) throw new Error('This simulation follows one UNION, INTERSECT or EXCEPT between two queries. Longer chains run in the Playground.');
    const h = hits[0], op = h.w;
    let rest = s.slice(h.i + op.length).trim(), all = false;
    const am = rest.match(/^(all|distinct)\b/i); if(am){ all = am[1].toLowerCase()==='all'; rest = rest.slice(am[0].length).trim(); }
    const tl = sqClauses(rest, ['ORDER BY', 'LIMIT', 'OFFSET']), cut = tl._hits.length ? tl._hits[0].i : rest.length;
    const unwrap = x=>{ x = x.trim(); return x[0]==='(' && sqParen(x, 0)===x.length - 1 ? x.slice(1, -1).trim() : x; };
    const left = unwrap(s.slice(0, h.i)), right = unwrap(rest.slice(0, cut)), tail = rest.slice(cut).trim();
    const real = await sqReal(db, s);
    const qa = await sqQ(db, left), qb = await sqQ(db, right);
    if(qa.rows.length > 20 || qb.rows.length > 20) throw new Error('This simulation lays out up to 20 rows from each side. The query runs at any size in the Playground.');
    const cols = real.fields.map(f=> f.name);
    const A = qa.rows.map((v, i)=> ({k:'a:' + i, v, key:sqRowKey(v)})), B = qb.rows.map((v, i)=> ({k:'b:' + i, v, key:sqRowKey(v)}));
    const name = op + (all ? ' ALL' : '');
    const lineA = Array.from({length:sqLineOf(s, h.i)}, (_, i)=> i + 1).slice(0, -1), opLine = sqLineOf(s, h.i);
    const lineB = Array.from({length:sqLineOf(s, h.i + op.length + rest.length - (rest.length - cut)) - opLine}, (_, i)=> opLine + i + 1);
    const steps = [], c = {a:A.length, b:B.length, out:0};
    const T = (nm, rs, o={})=> sqTbl({name:nm, cap:o.cap || sqPl(rs.length, 'row'), cols, rows:rs.map(r=> ({k:r.k, v:r.v, cls:o.cls && o.cls[r.k] || '', tag:o.tag && o.tag[r.k] && o.tag[r.k][0], tagc:o.tag && o.tag[r.k] && o.tag[r.k][1]})), cls:o.tcls || 'src', empty:o.empty || 'no rows'});
    const pair = (o={})=> `<div class="sq-pair">${T('first query', A, o.a || {})}${T('second query', B, o.b || {})}</div>`;
    const sideTxt = `<p class="sq-ord-n">Both queries run on their own first. ${op==='UNION' ? 'UNION stacks their rows' : op==='INTERSECT' ? 'INTERSECT keeps rows found in both' : 'EXCEPT keeps rows of the first that the second does not have'}${all ? ', counting copies' : ', and removes copies'}.${tail ? ' ORDER BY and LIMIT at the end apply to the combined result.' : ''}</p>`;
    steps.push({view:sqStage([pair(), sqArrow(name), T('result', [], {tcls:'res', empty:'nothing yet'})]), lines:[...lineA, ...lineB], side:sideTxt, label:'both queries', c:{...c},
      note:sqSay(authored.from, `Both queries run on their own: the first returns ${sqPl(A.length, 'row')}, the second ${sqPl(B.length, 'row')}. They must have the same number of columns, with matching types. The result takes its column names from the first query.`), why:authored.from_why});
    let kept;
    const count = (list, key)=> list.filter(x=> x.key===key).length;
    if(op==='UNION'){
      const stacked = [...A, ...B], seen = new Set(), dup = {};
      stacked.forEach(r=>{ if(seen.has(r.key)) dup[r.k] = ['copy', 'warn']; seen.add(r.key); });
      const nd = Object.keys(dup).length;
      steps.push({view:sqStage([T('first query + second query', stacked, {tcls:'res', cls:all ? {} : Object.fromEntries(Object.keys(dup).map(k=> [k, 'dup'])), tag:all ? {} : dup})]),
        lines:[opLine], side:sideTxt, label:name, c:{...c, out:stacked.length},
        note:sqSay(authored.op, all ? `<b>UNION ALL</b> stacks the second result under the first: ${sqPl(stacked.length, 'row')}, copies and all. Nothing is compared, so it is the cheaper choice.` : `<b>UNION</b> stacks the two results, ${sqPl(stacked.length, 'row')}, and marks ${nd ? `${sqPl(nd, 'row')} that ${nd===1 ? 'is a copy' : 'are copies'} of a row already there` : 'no copies: every row is different'}.`), why:authored.op_why});
      kept = all ? stacked : stacked.filter(r=> !dup[r.k]);
      if(!all && nd) steps.push({view:sqStage([T('result', kept, {tcls:'res'})]), lines:[opLine], side:sideTxt, label:'remove copies', c:{...c, out:kept.length},
        note:sqSay(authored.dedupe, `The copies are removed: ${sqPl(kept.length, 'different row')} remain. Two NULLs count as the same here.`)});
    } else {
      const inB = r=> B.some(x=> x.key===r.key);
      if(all){ const used = {}; kept = A.filter(r=>{ used[r.key] = (used[r.key] || 0) + 1; const nb = count(B, r.key); return op==='INTERSECT' ? used[r.key] <= nb : used[r.key] > nb; }); }
      else { const seen = new Set(); kept = A.filter(r=>{ if(seen.has(r.key)) return false; const ok = op==='INTERSECT' ? inB(r) : !inB(r); if(ok) seen.add(r.key); return ok; }); }
      const keep = new Set(kept.map(r=> r.k)), tagA = {}, clsA = {}, clsB = {};
      A.forEach(r=>{ tagA[r.k] = [inB(r) ? 'in both' : 'only first', inB(r)===(op==='INTERSECT') ? 'good' : 'bad']; clsA[r.k] = keep.has(r.k) ? 'cur' : 'fail'; });
      B.forEach(r=>{ clsB[r.k] = A.some(x=> x.key===r.key) ? 'cur' : 'fail'; });
      steps.push({view:sqStage([pair({a:{cls:clsA, tag:tagA}, b:{cls:clsB}}), sqArrow(name), T('result', [], {tcls:'res', empty:'nothing yet'})]), lines:[opLine], side:sideTxt, label:name, c:{...c},
        note:sqSay(authored.op, op==='INTERSECT' ? `<b>${name}</b> checks each row of the first result against the second: ${sqPl(A.filter(inB).length, 'row')} ${A.filter(inB).length===1 ? 'is' : 'are'} in both.` : `<b>${name}</b> checks each row of the first result against the second: ${sqPl(A.filter(r=> !inB(r)).length, 'row')} ${A.filter(r=> !inB(r)).length===1 ? 'is' : 'are'} only in the first.`), why:authored.op_why});
      c.out = kept.length;
      steps.push({view:sqStage([`<div class="sq-pair">${T('first query', A.filter(r=> !keep.has(r.k)), {cap:sqPl(A.length, 'row'), cls:Object.fromEntries(A.map(r=> [r.k, 'fail'])), empty:'all moved'})}${T('second query', B)}</div>`, sqArrow(name), T('result', kept, {tcls:'res'})]), lines:[opLine], side:sideTxt, label:'result rows', c:{...c},
        note:sqSay(authored.keep, `${sqPl(kept.length, 'row')} ${kept.length===1 ? 'moves' : 'move'} into the result${all ? '' : ', each value once'}.`)});
    }
    /* ORDER BY / LIMIT at the end: PostgreSQL's real answer, matched back to the rows above */
    const pool = kept.slice(), fin = [];
    for(const v of real.rows){ const key = sqRowKey(v), j = pool.findIndex(r=> r.key===key); if(j < 0) throw new Error(SQ_FAIL); fin.push({...pool[j], cls:'done'}); pool.splice(j, 1); }
    if(!/\blimit\b|\boffset\b/i.test(tail) && pool.length) throw new Error(SQ_FAIL);
    c.out = fin.length;
    steps.push({view:sqStage([T('result', fin, {tcls:'res', cap:sqPl(fin.length, 'row') + ' returned'})]), lines:tail ? [sqLineOf(s, s.length)] : [], side:sideTxt, label:'result', c:{...c},
      note:sqSay(authored.done, `${tail ? `<b>${esc(tail)}</b> applies to the combined result. ` : ''}PostgreSQL returns ${sqPl(fin.length, 'row')}.`), why:authored.done_why});
    return {steps, counters:[['a', 'Rows from the first query'], ['b', 'Rows from the second'], ['out', 'Rows in the result']], sideTitle:'What the database did'};
  },
};

/* ---------- WITH: named queries first ---------- */
export function sqParseWith(s){
  const m = s.match(/^\s*with\s+(recursive\s+)?/i); if(!m) return null;
  let i = m[0].length; const ctes = [];
  for(;;){
    const nm = s.slice(i).match(/^\s*("?[A-Za-z_]\w*"?)\s*(\(([^)]*)\))?\s*as\s+(?:(?:not\s+)?materialized\s+)?\(/i);
    if(!nm) return null;
    const open = i + nm[0].length - 1, close = sqParen(s, open); if(close < 0) return null;
    ctes.push({name:nm[1].replace(/"/g, ''), cols:nm[3] ? nm[3].split(',').map(x=> x.trim()) : null, body:s.slice(open + 1, close).trim(), at:open + 1, end:close});
    i = close + 1; const cm = s.slice(i).match(/^\s*,/); if(cm){ i += cm[0].length; continue; } break;
  }
  const lead = s.slice(i).match(/^\s*/)[0].length;
  return {recursive:!!m[1], ctes, main:s.slice(i + lead), mainAt:i + lead};
}
export const sqSpan = (s, a, b)=>{ const x = sqLineOf(s, a), y = sqLineOf(s, b); return Array.from({length:y - x + 1}, (_, i)=> x + i); };
SQL_SIMS.cte = {
  async run(db, s, authored){
    const W = sqParseWith(s);
    if(!W || !W.ctes.length || !W.main) throw new Error('This simulation could not read the WITH clause. Write it as WITH name AS ( … ) SELECT … .');
    await sqReal(db, s);
    const steps = [], shown = [];
    for(const [j, q] of W.ctes.entries()){
      try{ await db.exec(`CREATE TEMP TABLE ${sqIdent(q.name)}${q.cols ? '(' + q.cols.join(', ') + ')' : ''} AS ${q.body}`); }
      catch(e){ throw new Error('PostgreSQL rejected the WITH query ' + q.name + ': ' + sqlErr(e).message); }
      const r = await sqQ(db, `SELECT * FROM ${sqIdent(q.name)}`), n = r.rows.length;
      shown.forEach(t=> t.fresh = false);
      shown.push({name:q.name, cols:r.fields.map(f=> f.name), rows:r.rows.slice(0, 12), n, fresh:true});
      steps.push({view:sqStage([`<div class="sq-bk">${shown.map(t=> sqTbl({name:t.name, cap:t.n > 12 ? `first 12 of ${t.n} rows` : sqPl(t.n, 'row'), cols:t.cols, rows:t.rows.map((v, i)=> ({k:`c:${t.name}:${i}`, v, cls:t.fresh ? 'new' : ''})), cls:'bucket', empty:'no rows'})).join('')}</div>`]),
        lines:sqSpan(s, q.at, q.end), side:`<p class="sq-ord-n">WITH runs first. Each named query becomes a temporary result that the main query reads like a table.</p>`, label:'WITH ' + q.name, c:{},
        note:sqSay(j===0 ? authored.cte : authored['cte' + (j + 1)], `<b>WITH ${esc(q.name)} AS ( … )</b>: PostgreSQL works out this query first and names the result <b>${esc(q.name)}</b>: ${sqPl(n, 'row')}.${j ? '' : ' The main query can read it like a table.'}`), why:j===0 ? authored.cte_why : ''});
    }
    const shape = sqShape(W.main);
    if(shape==='cte' || shape==='recursive') throw new Error('A WITH inside the main query is not drawn here.');
    const sub = await SQL_SIMS[shape].run(db, W.main, authored);
    const off = sqLineOf(s, W.mainAt) - 1;
    sub.steps.forEach(st=>{ st.lines = (st.lines || []).map(n=> n + off); });
    return {...sub, steps:[...steps, ...sub.steps]};
  },
};

/* ---------- WITH RECURSIVE: round by round ---------- */
SQL_SIMS.recursive = {
  async run(db, s, authored){
    const W = sqParseWith(s);
    if(!W || !W.recursive || !W.main) throw new Error('This simulation could not read the WITH RECURSIVE clause.');
    if(W.ctes.length!==1) throw new Error('This simulation follows one recursive query. Several WITH queries together run in the Playground.');
    const q = W.ctes[0], P = sqClauses(q.body, ['UNION']);
    if(P._hits.length!==1) throw new Error(`A recursive query needs two parts joined by UNION or UNION ALL: a starting query, and a query that reads ${q.name}.`);
    const h = P._hits[0]; let anchor = q.body.slice(0, h.i).trim(), rec = q.body.slice(h.i + 5).trim(), all = false;
    const am = rec.match(/^(all|distinct)\b/i); if(am){ all = am[1].toLowerCase()==='all'; rec = rec.slice(am[0].length).trim(); }
    const recW = rec.replace(new RegExp(`(^|[^\\w."])("?)${q.name}\\2(?![\\w"])`, 'gi'), '$1__work');
    if(recW===rec) throw new Error(`The second part of a recursive query must read ${q.name} itself.`);
    const colsTxt = q.cols ? '(' + q.cols.join(', ') + ')' : '';
    const pg = (e, what)=> new Error(`PostgreSQL rejected the ${what}: ${sqlErr(e).message}`);
    try{ await db.exec(`CREATE TEMP TABLE __acc${colsTxt} AS ${all ? anchor : `SELECT DISTINCT * FROM (${anchor}) __s`}`); }catch(e){ throw pg(e, 'starting query'); }
    const cols = (await sqQ(db, 'SELECT * FROM __acc LIMIT 0')).fields.map(f=> f.name), cl = '(' + cols.map(sqIdent).join(', ') + ')';
    await db.exec(`CREATE TEMP TABLE __work${cl} AS SELECT * FROM __acc`);
    const rounds = [(await sqQ(db, 'SELECT * FROM __acc')).rows];
    let total = rounds[0].length;
    for(let k = 1; ; k++){
      if(k > 30) throw new Error('The recursion was still finding new rows after 30 rounds, so this simulation stopped it. Check that the second part has a condition that makes it stop.');
      try{ await db.exec(`CREATE TEMP TABLE __next${cl} AS ${all ? `SELECT * FROM (${recW}) __s` : `SELECT * FROM (${recW}) __s EXCEPT SELECT * FROM __acc`}`); }catch(e){ throw pg(e, 'recursive part'); }
      const nx = (await sqQ(db, 'SELECT * FROM __next')).rows;
      rounds.push(nx); total += nx.length;
      if(total > 60) throw new Error('This recursion makes more than 60 rows, more than this simulation lays out. It runs in the Playground.');
      await db.exec('INSERT INTO __acc SELECT * FROM __next; DROP TABLE __work; ALTER TABLE __next RENAME TO __work;');
      if(!nx.length) break;
    }
    const acc = rounds.flat();
    const realCte = await sqReal(db, `WITH RECURSIVE ${sqIdent(q.name)}${colsTxt} AS (${q.body}) SELECT * FROM ${sqIdent(q.name)}`);
    if(!sqSame(realCte.rows, acc, false)) throw new Error(SQ_FAIL);
    const real = await sqReal(db, s);
    await db.exec(`DROP TABLE IF EXISTS __work; CREATE TEMP TABLE ${sqIdent(q.name)} AS SELECT * FROM __acc; DROP TABLE __acc;`);
    const mine = await sqQ(db, W.main);
    const ordered = 'ORDER BY' in sqClauses(W.main, SQ_WORDS);
    if(!sqSame(real.rows, mine.rows, ordered)) throw new Error(SQ_FAIL);
    const linesA = sqSpan(s, q.at, q.at + h.i), linesR = sqSpan(s, q.at + h.i, q.end), linesM = sqSpan(s, W.mainAt, s.length);
    const keyed = rounds.map((rs, k)=> rs.map((v, i)=> ({k:`r:${k}:${i}`, v})));
    const steps = [], c = {round:0, fresh:0, total:0};
    const tb = (nm, rs, o={})=> sqTbl({name:nm, cap:o.cap || sqPl(rs.length, 'row'), cols, rows:rs.map(r=> ({k:o.pre ? o.pre + r.k : r.k, v:r.v, cls:o.cls || ''})), cls:o.tcls || 'src', empty:o.empty || 'no rows'});
    const sideTxt = `<p class="sq-ord-n">A recursive query runs its starting part once, then runs the second part again and again on the rows the last round found (the working table), until a round finds nothing new.</p>`;
    const soFar = k=> keyed.slice(0, k).flat();
    steps.push({view:sqStage([tb('starting rows', keyed[0], {cls:'new'}), sqArrow(), tb(q.name + ' so far', [], {tcls:'res', empty:'nothing yet'})]), lines:linesA, side:sideTxt, label:'starting query', c:{round:0, fresh:keyed[0].length, total:0},
      note:sqSay(authored.anchor, `The starting query runs once and returns ${sqPl(keyed[0].length, 'row')}. They are the first rows of <b>${esc(q.name)}</b>, and the first working table.`), why:authored.anchor_why});
    for(let k = 1; k < keyed.length; k++){
      const work = keyed[k - 1], fresh = keyed[k];
      c.round = k; c.total = soFar(k).length;
      steps.push({view:sqStage([tb('working table', work, {pre:'w', cap:`round ${k - 1}: ${sqPl(work.length, 'row')}`}), sqArrow('recursive part'), tb(`new in round ${k}`, fresh, {cls:'new', empty:'no new rows'}), sqArrow(), tb(q.name + ' so far', soFar(k), {tcls:'res'})]),
        lines:linesR, side:sideTxt, label:`round ${k}`, c:{...c, fresh:fresh.length},
        note:k===1 && authored.round ? sqInline(authored.round) : fresh.length ? `Round ${k}: the second part reads the ${sqPl(work.length, 'row')} found last round and finds ${sqPl(fresh.length, 'new row')}${all ? '' : ' (UNION drops any it has seen before)'}.`
          : `Round ${k}: the second part reads the ${sqPl(work.length, 'row')} found last round and finds <b>nothing new</b>, so the recursion stops.`, why:k===1 ? authored.round_why : ''});
      if(fresh.length){ c.total = soFar(k + 1).length;
        steps.push({view:sqStage([tb('working table', fresh, {pre:'w', cap:`round ${k}: ${sqPl(fresh.length, 'row')}`}), sqArrow('recursive part'), tb(`new in round ${k + 1}`, [], {empty:'not run yet'}), sqArrow(), tb(q.name + ' so far', soFar(k + 1), {tcls:'res'})]),
          lines:linesR, side:sideTxt, label:'', c:{...c, fresh:0}, note:`They join <b>${esc(q.name)}</b> (${sqPl(c.total, 'row')} now) and become the working table for round ${k + 1}.`}); }
    }
    const fin = mine.rows.map((v, i)=> ({k:'f:' + i, v, cls:'done'}));
    steps.push({view:sqStage([tb(q.name, acc.map((v, i)=> ({k:'all:' + i, v})), {cap:sqPl(acc.length, 'row')}), sqArrow('main query'), sqTbl({name:'result', cap:sqPl(fin.length, 'row') + ' returned', cols:mine.fields.map(f=> f.name), rows:fin, cls:'res'})]),
      lines:linesM, side:sideTxt, label:'main query', c:{...c, fresh:0, total:acc.length},
      note:sqSay(authored.done, `The main query reads <b>${esc(q.name)}</b> like a table: PostgreSQL returns ${sqPl(fin.length, 'row')}.`), why:authored.done_why});
    return {steps, counters:[['round', 'Round'], ['fresh', 'New rows this round'], ['total', `Rows in ${q.name}`]], sideTitle:'What the database did'};
  },
};
/* test hook: build any simulation for any SQL without opening a lesson */
window.LR_SQL_SIM = { shape: s=> sqShape(s), build: (C, sql)=> SQL_SIMS[C.sim || 'query'].build(C, sql) };
