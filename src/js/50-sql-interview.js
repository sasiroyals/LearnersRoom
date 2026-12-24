/* =====================================================================
   50-sql-interview.js: SQL and database interview questions (#/sql/interview)

   Questions are written for this site (content/sql/interview/*.toml), in the same shape as the main Interview
   section's bank: level, area, question, a strong answer, the points it should cover, a common trap and a
   follow-up. Learners think (or write) first, then reveal the answer, tick the points they covered and rate
   themselves. `see` links open the lesson or practice problem that shows the idea running on real PostgreSQL;
   questions with `code` and `ds` open that SQL in the Playground.
   Progress is shared with the SQL topic of the Interview section (32-interview.js, which lists these same questions):
   lr.iq.rate {id: {r, at}} and lr.iq.ans {id: {t, ticks, shown}}, both synced with the account.
   ===================================================================== */
import { lrPremOpen } from './00c-loader.js';
import { esc, store } from './00-core.js';
import { sqInline } from './00e-ui.js';
import { IQ_ANS, IQ_RATE, iqJ, iqSet } from './20k-kit.js';
import { sqlLab, sqlRunScript } from './41-sql-db.js';
import { renderSql, sq, sqGo } from './42-sql-page.js';
import { sqlPracticeOpen } from './49-sql-practice.js';
import { SQL_INTERVIEW } from './gen/interview.SQL_INTERVIEW.js';
import { SQL_CONCEPTS } from './gen/sql.SQL_CONCEPTS.js';
import { SQL_DATASETS } from './gen/sql.SQL_DATASETS.js';
import { SQL_PROBLEMS } from './gen/sql.SQL_PROBLEMS.js';
export const sqi = { lvl:'all', area:'all', open:{} };
export const SQI_LV = ['Junior', 'Mid-level', 'Senior'];
export const SQI_RATES = [['good', 'I had it'], ['part', 'Partly'], ['miss', 'Missed it']];
export function sqiState(){
  const R = iqJ(IQ_RATE), A = iqJ(IQ_ANS), out = {};
  SQL_INTERVIEW.forEach(q=>{ if(R[q.id] || A[q.id]) out[q.id] = Object.assign({}, A[q.id], R[q.id] ? {r:R[q.id].r} : {}); });
  return out;
}
export function sqiSave(id, patch){
  if(patch.r) iqSet(IQ_RATE, id, ()=> ({r:patch.r, at:Date.now()}));
  const rest = Object.assign({}, patch); delete rest.r;
  if(Object.keys(rest).length) iqSet(IQ_ANS, id, cur=> Object.assign({}, cur, rest));
}
/* open a question's example SQL in the Playground, on its dataset */
export function sqlTryCode(ds, code){ sq.ds = ds; store.set('lr.sql.ds', ds); store.set('lr.sql.ed.' + ds, code.trim() + '\n'); sqGo('play'); }
export function sqiSee(ref){
  const [kind, id] = ref.split('/');
  if(kind==='sql' && SQL_CONCEPTS[id]) return {t:SQL_CONCEPTS[id].title.split(':')[0], k:'Lesson', go:`data-sqlearn="${id}"`};
  if(kind==='sqlp'){ const p = SQL_PROBLEMS.find(x=> x.id===id); if(p) return {t:p.title, k:'Problem', go:`data-sqp="${id}"`}; }
  return null;
}
export function sqlInterviewList(){
  const st = sqiState();
  const areas = [...new Set(SQL_INTERVIEW.map(q=> q.area))];
  const list = SQL_INTERVIEW.filter(q=> (sqi.lvl==='all' || q.level===sqi.lvl) && (sqi.area==='all' || q.area===sqi.area));
  const rated = SQL_INTERVIEW.filter(q=> st[q.id] && st[q.id].r).length, good = SQL_INTERVIEW.filter(q=> st[q.id] && st[q.id].r==='good').length;
  const byArea = areas.map(a=>{
    const qs = list.filter(q=> q.area===a); if(!qs.length) return '';
    return `<section class="sqi-g"><h2>${esc(a)} <small>${qs.length}</small></h2>${qs.map(q=> sqiCard(q, st[q.id] || {})).join('')}</section>`;
  }).join('');
  return `<div class="sqp-top"><p class="sqp-lede">${SQL_INTERVIEW.length} questions from junior to senior. Answer out loud or in the box first, then open the strong answer, tick what you covered and rate yourself.${rated ? ` <b>${good} of ${rated} rated "I had it".</b>` : ''}</p>
    <div class="sqp-f" role="group" aria-label="Level">${[['all', 'All levels'], ...SQI_LV.map(l=> [l, l])].map(([k, t])=> `<button type="button" class="ds-tb" data-sqilv="${k}" aria-pressed="${sqi.lvl===k}">${t}</button>`).join('')}</div>
    <div class="sqp-f" role="group" aria-label="Area">${[['all', 'All areas'], ...areas.map(a=> [a, a])].map(([k, t])=> `<button type="button" class="ds-tb" data-sqiarea="${esc(k)}" aria-pressed="${sqi.area===k}">${esc(t)}</button>`).join('')}</div></div>
    ${byArea || '<p class="sq-muted">No questions match these filters.</p>'}`;
}
export function sqiCard(q, s){
  const open = !!sqi.open[q.id], ticks = s.ticks || [];
  const see = (q.see || []).map(sqiSee).filter(Boolean);
  return `<article class="sqi-q${open ? ' open' : ''}" id="sqi-${q.id}">
    <button type="button" class="sqi-h" data-sqiopen="${q.id}" aria-expanded="${open}"><span class="sqp-lv ${q.level==='Junior' ? 'easy' : q.level==='Senior' ? 'hard' : 'medium'}">${esc(q.level)}</span><span class="t">${sqInline(q.q)}</span><span class="r">${s.r ? esc((SQI_RATES.find(x=> x[0]===s.r) || [])[1] || '') : ''}</span></button>
    ${open ? `<div class="sqi-b">
      ${q.code ? `<pre class="sqp-code">${esc(q.code.trim())}</pre>` : ''}
      <textarea class="sqi-ans" data-sqians="${q.id}" rows="3" placeholder="Your answer, in your own words (stays in this browser)">${esc(s.t || '')}</textarea>
      ${s.shown ? `<div class="sqi-a">${String(q.answer).trim().split(/\n\s*\n/).map(x=> `<p>${sqInline(x.trim())}</p>`).join('')}
        <p class="sqi-sub">Did you cover…</p><ul class="sqi-pts">${q.points.map((p, i)=> `<li><label><input type="checkbox" data-sqitick="${q.id}" value="${i}" ${ticks.includes(i) ? 'checked' : ''}> ${sqInline(p)}</label></li>`).join('')}</ul>
        <p class="sqi-trap"><b>Common trap</b> ${sqInline(q.trap)}</p>
        <p class="sqi-fu"><b>Likely follow-up</b> ${sqInline(q.follow)}</p>
        ${see.length || (q.code && q.ds) ? `<p class="sqi-see">${q.code && q.ds ? `<button type="button" class="btn sm" data-sqitry="${q.id}">Run it in the Playground</button> ` : ''}${see.map(x=> `<button type="button" class="ds-tb" ${x.go}>${x.k}: ${esc(x.t)}</button>`).join(' ')}</p>` : ''}
        <div class="sqi-rate" role="group" aria-label="How did you do?">${SQI_RATES.map(([k, t])=> `<button type="button" class="ds-tb" data-sqirate="${q.id}" data-r="${k}" aria-pressed="${s.r===k}">${t}</button>`).join('')}</div></div>`
      : `<button type="button" class="btn-ink sm" data-sqishow="${q.id}">Show a strong answer</button>`}
    </div>` : ''}
  </article>`;
}
export function sqlInterviewWire(box){
  const re = id=>{ renderSql(); const el = document.getElementById('sqi-' + id); if(el) el.scrollIntoView({block:'nearest'}); };
  box.querySelectorAll('[data-sqilv]').forEach(b=> b.onclick = ()=>{ sqi.lvl = b.dataset.sqilv; renderSql(); });
  box.querySelectorAll('[data-sqiarea]').forEach(b=> b.onclick = ()=>{ sqi.area = b.dataset.sqiarea; renderSql(); });
  box.querySelectorAll('[data-sqiopen]').forEach(b=> b.onclick = ()=>{ const id = b.dataset.sqiopen, go = ()=>{ sqi.open[id] = !sqi.open[id]; re(id); }; if(!lrPremOpen(SQL_INTERVIEW.find(q=> q.id===id), go)) go(); });
  box.querySelectorAll('[data-sqishow]').forEach(b=> b.onclick = ()=>{ const id = b.dataset.sqishow, t = box.querySelector(`[data-sqians="${id}"]`); sqiSave(id, {shown:true, t:t ? t.value : ''}); re(id); });
  box.querySelectorAll('[data-sqians]').forEach(t=> t.oninput = ()=> sqiSave(t.dataset.sqians, {t:t.value}));
  box.querySelectorAll('[data-sqitick]').forEach(c=> c.onchange = ()=>{ const id = c.dataset.sqitick; const ticks = [...box.querySelectorAll(`[data-sqitick="${id}"]`)].filter(x=> x.checked).map(x=> +x.value); sqiSave(id, {ticks}); });
  box.querySelectorAll('[data-sqirate]').forEach(b=> b.onclick = ()=>{ sqiSave(b.dataset.sqirate, {r:b.dataset.r}); re(b.dataset.sqirate); });
  box.querySelectorAll('[data-sqlearn]').forEach(b=> b.onclick = ()=> sqGo('learn', b.dataset.sqlearn));
  box.querySelectorAll('.sqi-see [data-sqp]').forEach(b=> b.onclick = ()=>{ sqlPracticeOpen(b.dataset.sqp); sqGo('practice'); });
  box.querySelectorAll('[data-sqitry]').forEach(b=> b.onclick = ()=>{
    const q = SQL_INTERVIEW.find(x=> x.id===b.dataset.sqitry); if(q) sqlTryCode(q.ds, q.code);
  });
}
/* test hook: run a question's example SQL on its dataset (real PostgreSQL); returns the first error, if any */
window.LR_SQL_INTERVIEW = { ids: ()=> SQL_INTERVIEW.filter(q=> q.code).map(q=> q.id),
  run: id=>{ const q = SQL_INTERVIEW.find(x=> x.id===id), d = SQL_DATASETS.find(x=> x.id===q.ds);
    return sqlLab(d.sql, async db=>{ const rs = await sqlRunScript(db, q.code); const bad = rs.find(r=> r.err); return {err:bad ? bad.err.message : null, rows:Math.max(0, ...rs.map(r=> r.rows ? r.rows.length : 0))}; }); } };
