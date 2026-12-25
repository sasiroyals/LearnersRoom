/* =====================================================================
   49-sql-practice.js: SQL practice problems (#/sql/practice, #/sql/practice/<id>)

   Every answer is judged by running it on real PostgreSQL (the lab engine in 41-sql-db.js) next to the reference
   solution, twice: on the practice database as it is, and on a changed copy of it (the dataset's `tweak`, or the
   problem's own). Both must give the same rows, so an answer that copies numbers from the data can't pass.
   Problems that change data (`check`) are judged by running the `check` query after the learner's SQL.
   ===================================================================== */
import { lrPremOpen } from './00c-loader.js';
import { $, esc, store } from './00-core.js';
import { sqInline } from './00e-ui.js';
import { routeSync } from './16-router.js';
import { DS_ICON } from './20k-kit.js';
import { sqlFmt, sqlLab, sqlRunScript } from './41-sql-db.js';
import { renderSql, sqGo } from './42-sql-page.js';
import { spErrBox } from './43-sql-play.js';
import { sqPl } from './45-sql-sims.js';
import { SQL_CONCEPTS } from './gen/sql.SQL_CONCEPTS.js';
import { SQL_DATASETS } from './gen/sql.SQL_DATASETS.js';
import { SQL_PROBLEMS } from './gen/sql.SQL_PROBLEMS.js';
export const sqp = { id:null, lvl:'all', only:false, busy:false, out:null, verdict:null };
export const SQP_LV = [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']];
export const sqpById = id=> SQL_PROBLEMS.find(p=> p.id===id);
export function sqpState(){ try{ return JSON.parse(store.get('lr.sql.prob') || '{}'); }catch(e){ return {}; } }
export function sqpSave(id, patch){ const s = sqpState(); s[id] = Object.assign(s[id] || {}, patch); store.set('lr.sql.prob', JSON.stringify(s)); }
export function sqpNum(p){ return SQL_PROBLEMS.indexOf(p) + 1; }
export function sqlPracticeRoute(){ return sqp.id ? '/' + sqp.id : ''; }
export function sqlPracticeOpen(id){ sqp.id = id && sqpById(id) ? id : null; sqp.out = null; sqp.verdict = null; }

export function sqlPracticeList(){
  /* a problem after the free preview whose text is not here yet: the list shows, and it opens once it arrives */
  if(sqp.id && lrPremOpen(sqpById(sqp.id), (id=> ()=>{ sqlPracticeOpen(id); sqGo('practice'); })(sqp.id))) sqp.id = null;
  if(sqp.id) return sqpPage(sqpById(sqp.id));
  const st = sqpState(), solved = SQL_PROBLEMS.filter(p=> st[p.id] && st[p.id].solved).length;
  const list = SQL_PROBLEMS.filter(p=> (sqp.lvl==='all' || p.level===sqp.lvl) && (!sqp.only || !(st[p.id] && st[p.id].solved)));
  const groups = SQP_LV.map(([k, t])=>{
    const ps = list.filter(p=> p.level===k); if(!ps.length) return '';
    const done = SQL_PROBLEMS.filter(p=> p.level===k && st[p.id] && st[p.id].solved).length, all = SQL_PROBLEMS.filter(p=> p.level===k).length;
    return `<section class="sqp-g"><h2>${t} <small>${done} of ${all} solved</small></h2><ol class="sqp-list">${ps.map(p=>{
      const s = st[p.id] || {};
      return `<li><button type="button" class="sqp-item${s.solved ? ' done' : ''}" data-sqp="${p.id}"><span class="n tnum">${sqpNum(p)}</span><span class="t">${esc(p.title)}</span><span class="d">${esc((SQL_DATASETS.find(d=> d.id===p.dataset) || {}).title || p.dataset)}</span><span class="s">${s.solved ? 'Solved' : s.tried ? 'Tried' : ''}</span></button></li>`;
    }).join('')}</ol></section>`;
  }).join('');
  return `<div class="sqp-top"><p class="sqp-lede">${SQL_PROBLEMS.length} problems on the six practice databases. Your answer runs on real PostgreSQL and is checked twice: on the data you see, and on a changed copy of it. ${solved ? `<b>${solved} solved.</b>` : ''}</p>
    <div class="sqp-f" role="group" aria-label="Filter problems">${[['all', 'All'], ...SQP_LV].map(([k, t])=> `<button type="button" class="ds-tb" data-sqlv="${k}" aria-pressed="${sqp.lvl===k}">${t}</button>`).join('')}
      <button type="button" class="ds-tb" data-sqonly="1" aria-pressed="${sqp.only}">Unsolved only</button></div></div>
    ${groups || '<p class="sq-muted">Every problem here is solved. Clear the filter to see them all.</p>'}`;
}
export function sqpPage(p){
  const st = sqpState()[p.id] || {}, ds = SQL_DATASETS.find(d=> d.id===p.dataset) || {};
  const i = SQL_PROBLEMS.indexOf(p), prev = SQL_PROBLEMS[i - 1], next = SQL_PROBLEMS[i + 1];
  const hints = p.hints || [], shown = st.hint || 0;
  const learn = (p.topics || []).filter(t=> SQL_CONCEPTS[t]).map(t=> `<button type="button" class="link-btn inline" data-sqlearn="${t}">${esc(SQL_CONCEPTS[t].title.split(':')[0])}</button>`).join(', ');
  const ed = store.get('lr.sql.pe.' + p.id) || `-- ${ds.name || p.dataset}: ${(p.tables || ds.tables || []).join(', ')}\n`;
  return `<div class="sqp-page">
    <div class="sqp-nav"><button type="button" class="link-btn" data-sqback="1">All problems</button><span class="spacer"></span>
      ${prev ? `<button type="button" class="btn sm" data-sqp="${prev.id}">Previous</button>` : ''}${next ? `<button type="button" class="btn sm" data-sqp="${next.id}">Next</button>` : ''}</div>
    <div class="sqp-cols">
      <section class="sqp-l" aria-label="Problem">
        <p class="sqp-meta"><span class="sqp-lv ${p.level}">${esc(p.level[0].toUpperCase() + p.level.slice(1))}</span> Problem ${sqpNum(p)} · ${esc(ds.title || p.dataset)} database${st.solved ? ' · <b class="ok">Solved</b>' : ''}</p>
        <h1>${esc(p.title)}</h1>
        ${String(p.prompt).trim().split(/\n\s*\n/).map(x=> `<p>${sqInline(x.trim())}</p>`).join('')}
        ${p.ordered ? '<p class="sqp-note">Row order matters for this one.</p>' : '<p class="sqp-note">Row order doesn\'t matter.</p>'}
        <p class="sqp-tbls">Tables: ${(p.tables || ds.tables || []).map(t=> `<button type="button" class="ds-tb" data-sqpeek="${esc(t)}">${esc(t)}</button>`).join(' ')}</p>
        ${learn ? `<p class="sqp-learn">Lessons that help: ${learn}</p>` : ''}
        <div class="sqp-hints">${hints.slice(0, shown).map((h, k)=> `<p class="sqp-hint"><b>Hint ${k + 1}</b> ${sqInline(h)}</p>`).join('')}
          ${shown < hints.length ? `<button type="button" class="btn sm" data-sqhint="1">${shown ? 'Another hint' : 'Show a hint'} (${hints.length - shown} left)</button>` : ''}</div>
        <div class="sqp-sol">${st.solved || st.shown ? `<p class="sqp-sh">${st.solved ? 'A reference solution' : 'Solution'}</p><pre class="sqp-code">${esc(p.solution.trim())}</pre>${p.explain ? String(p.explain).trim().split(/\n\s*\n/).map(x=> `<p>${sqInline(x.trim())}</p>`).join('') : ''}`
          : `<button type="button" class="link-btn" data-sqshow="1">Show the solution</button>`}</div>
      </section>
      <section class="sqp-r" aria-label="Your SQL">
        <div class="sq-bar"><button type="button" class="btn-ink sm" id="sqp-run" title="Run (Ctrl+Enter)">${DS_ICON.play}<span>Run</span></button>
          <button type="button" class="btn sm" id="sqp-sub" title="Check your answer on real PostgreSQL">Submit</button>
          <button type="button" class="btn sm" id="sqp-reset" title="Clear the editor">Clear</button><span class="spacer"></span><span class="sq-state" id="sqp-state" aria-live="polite"></span></div>
        <textarea class="sq-ed sqp-ed" id="sqp-ed" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Your SQL">${esc(ed)}</textarea>
        <div class="sqp-out" id="sqp-out" aria-live="polite">${sqpOutHtml()}</div>
      </section>
    </div></div>`;
}
export function sqlPracticeWire(box){
  box.querySelectorAll('[data-sqp]').forEach(b=> b.onclick = ()=>{ sqlPracticeOpen(b.dataset.sqp); renderSql(); routeSync(); window.scrollTo(0, 0); });
  box.querySelectorAll('[data-sqlv]').forEach(b=> b.onclick = ()=>{ sqp.lvl = b.dataset.sqlv; renderSql(); });
  box.querySelectorAll('[data-sqonly]').forEach(b=> b.onclick = ()=>{ sqp.only = !sqp.only; renderSql(); });
  box.querySelectorAll('[data-sqback]').forEach(b=> b.onclick = ()=>{ sqlPracticeOpen(null); renderSql(); routeSync(); });
  box.querySelectorAll('[data-sqlearn]').forEach(b=> b.onclick = ()=> sqGo('learn', b.dataset.sqlearn));
  const p = sqp.id && sqpById(sqp.id); if(!p) return;
  const ed = $('#sqp-ed');
  ed.oninput = ()=> store.set('lr.sql.pe.' + p.id, ed.value);
  ed.onkeydown = e=>{
    if((e.ctrlKey || e.metaKey) && e.key==='Enter'){ e.preventDefault(); sqpRun(p, false); }
    else if(e.key==='Tab' && !e.shiftKey){ e.preventDefault(); ed.setRangeText('  ', ed.selectionStart, ed.selectionEnd, 'end'); ed.dispatchEvent(new Event('input')); }
  };
  $('#sqp-run').onclick = ()=> sqpRun(p, false);
  $('#sqp-sub').onclick = ()=> sqpRun(p, true);
  $('#sqp-reset').onclick = ()=>{ ed.value = ''; store.set('lr.sql.pe.' + p.id, ''); ed.focus(); };
  box.querySelectorAll('[data-sqhint]').forEach(b=> b.onclick = ()=>{ sqpSave(p.id, {hint:(sqpState()[p.id] || {}).hint + 1 || 1}); renderSql(); });
  box.querySelectorAll('[data-sqshow]').forEach(b=> b.onclick = ()=>{ sqpSave(p.id, {shown:true}); renderSql(); });
  box.querySelectorAll('[data-sqpeek]').forEach(b=> b.onclick = ()=>{ const t = b.dataset.sqpeek; ed.value = `${ed.value.replace(/\s*$/, '')}\nSELECT *\nFROM ${t}\nLIMIT 10;`.replace(/^\n/, ''); store.set('lr.sql.pe.' + p.id, ed.value); sqpRun(p, false); });
}
/* the setup for one run: the dataset, the problem's own setup, and (for the second check) the changes */
export function sqpSetup(p, changed){
  const d = SQL_DATASETS.find(x=> x.id===p.dataset);
  const tweak = p.tweak!=null ? p.tweak : d && d.tweak || '';
  return (d ? d.sql + '\n' : '') + (p.setup || '') + '\n' + (changed ? tweak : '');
}
/* what an answer produces: the last result with columns, or the `check` query's result after it */
export async function sqpRunOn(p, sql, changed){
  return sqlLab(sqpSetup(p, changed), async db=>{
    const rs = await sqlRunScript(db, sql);
    const bad = rs.find(r=> r.err);
    if(bad) return {err:bad.err, sql:bad.sql, all:rs};
    if(p.check){ const c = await sqlRunScript(db, p.check); return {res:c[c.length - 1], all:rs}; }
    const last = [...rs].reverse().find(r=> r.fields && r.fields.length);
    return last ? {res:last, all:rs} : {none:true, all:rs};
  });
}
export const sqpCell = v=>{ const s = sqlFmt(v); if(s===null) return null; return /^-?\d+(\.\d+)?$/.test(s) ? String(Number(s)) : s; };
export const sqpRowKey = r=> JSON.stringify(r.map(sqpCell));
export function sqpCompare(p, want, got){
  if(got.err) return {ok:false, why:`PostgreSQL rejected your SQL: ${got.err.message}`};
  if(got.none) return {ok:false, why:p.check ? 'Your SQL ran, but the check found nothing to compare.' : 'Your SQL ran but returned no result table. End with the SELECT that answers the question.'};
  const W = want.res, G = got.res;
  if(W.fields.length!==G.fields.length) return {ok:false, why:`Your result has ${sqPl(G.fields.length, 'column')}; the answer has ${W.fields.length} (${W.fields.map(f=> f.name).join(', ')}).`};
  const wk = W.rows.map(sqpRowKey), gk = G.rows.map(sqpRowKey);
  if(p.ordered){ if(wk.join('\n')===gk.join('\n')) return {ok:true}; }
  else if([...wk].sort().join('\n')===[...gk].sort().join('\n')) return {ok:true};
  const left = new Map(); gk.forEach(k=> left.set(k, (left.get(k) || 0) + 1));
  const missing = [], extra = [];
  wk.forEach((k, i)=>{ if(left.get(k)) left.set(k, left.get(k) - 1); else missing.push(W.rows[i]); });
  G.rows.forEach((r, i)=>{ const k = gk[i]; const n = wk.filter(x=> x===k).length, m = gk.slice(0, i + 1).filter(x=> x===k).length; if(m > n) extra.push(r); });
  if(!missing.length && !extra.length) return {ok:false, why:'You have the right rows, but not in the order asked for.', W, G};
  return {ok:false, why:`${W.rows.length} rows expected, you returned ${G.rows.length}.${missing.length ? ` ${sqPl(missing.length, 'row')} missing` : ''}${missing.length && extra.length ? ',' : ''}${extra.length ? ` ${sqPl(extra.length, 'row')} that shouldn't be there` : ''}.`, missing, extra, W, G};
}
export async function sqpRun(p, judge){
  if(sqp.busy) return;
  const sql = $('#sqp-ed').value;
  if(!sql.replace(/--[^\n]*/g, '').trim()){ $('#sqp-state').textContent = 'Write some SQL first.'; return; }
  sqp.busy = true; $('#sqp-state').textContent = judge ? 'Checking on real PostgreSQL…' : 'Running…';
  try{
    if(!judge){ sqp.out = await sqpRunOn(p, sql, false); sqp.verdict = null; }
    else {
      const runs = [];
      for(const [label, changed] of [['on the practice data', false], ['on a changed copy of the data', true]]){
        const want = await sqpRunOn(p, p.solution, changed);
        if(want.err || want.none) throw new Error(`The reference solution failed ${label}: ${want.err ? want.err.message : 'no result'}. This is a bug in the problem, not your answer.`);
        const got = await sqpRunOn(p, sql, changed);
        runs.push({label, ...sqpCompare(p, want, got)});
        if(!runs[runs.length - 1].ok) break;
        if(!changed) sqp.out = got;
      }
      const ok = runs.length===2 && runs.every(r=> r.ok);
      sqp.verdict = {ok, runs};
      sqpSave(p.id, ok ? {solved:true, tried:true, at:Date.now()} : {tried:true});
      if(!ok && runs[runs.length - 1].G) sqp.out = {res:runs[runs.length - 1].G};
    }
  }catch(e){ sqp.verdict = {ok:false, runs:[{label:'', why:e.message}]}; }
  finally { sqp.busy = false; }
  if(judge && sqp.verdict && sqp.verdict.ok){ renderSql(); return; }
  $('#sqp-state').textContent = ''; $('#sqp-out').innerHTML = sqpOutHtml();
}
export function sqpGrid(r, cap){
  if(!r || !r.fields) return '';
  const show = r.rows.slice(0, 200);
  return `<div class="sq-gridw"><table class="sq-grid"><caption>${esc(cap || sqPl(r.rows.length, 'row'))}${r.rows.length > 200 ? ', first 200 shown' : ''}</caption><thead><tr>${r.fields.map(f=> `<th>${esc(f.name)}</th>`).join('')}</tr></thead>
    <tbody>${show.map(row=> `<tr>${row.map(v=>{ const s = sqlFmt(v); return s===null ? '<td class="null">NULL</td>' : `<td>${esc(s)}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>`;
}
export function sqpOutHtml(){
  const v = sqp.verdict, o = sqp.out;
  let h = '';
  if(v){
    const last = v.runs[v.runs.length - 1];
    h += v.ok ? `<div class="sqp-v ok" role="status"><b>Correct.</b> Your answer matches on the practice data and on a changed copy of it.</div>`
      : `<div class="sqp-v bad" role="status"><b>Not yet${last.label ? ` (${esc(last.label)})` : ''}.</b> ${esc(last.why)}</div>`;
    if(!v.ok && last.missing && last.missing.length) h += sqpGrid({fields:last.W.fields, rows:last.missing.slice(0, 5)}, `rows the answer has that yours doesn't${last.missing.length > 5 ? ' (first 5)' : ''}`);
    if(!v.ok && last.extra && last.extra.length) h += sqpGrid({fields:last.G.fields, rows:last.extra.slice(0, 5)}, `rows yours has that the answer doesn't${last.extra.length > 5 ? ' (first 5)' : ''}`);
  }
  if(o){
    if(o.err) h += spErrBox(o.err, o.sql);
    else if(o.none) h += '<p class="sq-muted">It ran. There was no result table to show.</p>';
    else if(o.res) h += sqpGrid(o.res, `your result: ${sqPl(o.res.rows.length, 'row')}`);
  }
  return h || '<p class="sq-muted">Run shows your result on the practice data. Submit checks it against the answer, on the data and on a changed copy.</p>';
}
window.LR_SQL_PRACTICE = { judge: async (id, sql)=>{ const p = sqpById(id); const out = [];
  for(const changed of [false, true]){ const want = await sqpRunOn(p, p.solution, changed); if(want.err || want.none) return {ok:false, broken:true, why:want.err ? want.err.message : 'no result'}; const got = await sqpRunOn(p, sql, changed); const c = sqpCompare(p, want, got); out.push({changed, ok:c.ok, why:c.why, rows:want.res.rows.length}); if(!c.ok) break; }
  return {ok:out.length===2 && out.every(x=> x.ok), runs:out}; },
  solutionOf: id=> sqpById(id).solution, ids: ()=> SQL_PROBLEMS.map(p=> p.id),
  /* does the changed copy give a different reference answer? */
  differs: async id=>{ const p = sqpById(id); const a = await sqpRunOn(p, p.solution, false), b = await sqpRunOn(p, p.solution, true); if(!a.res || !b.res) return false; return a.res.rows.map(sqpRowKey).sort().join('\n')!==b.res.rows.map(sqpRowKey).sort().join('\n'); } };
