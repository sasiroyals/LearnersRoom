/* =====================================================================
   42c-nosql-interview.js: NoSQL interview questions (#/nosql/interview, #/nosql/interview/<id>)

   Questions are written for this site (content/nosql/interview/*.toml), in the same shape as the SQL module's and
   the main Interview section's: level, area, question, a strong answer, the points it should cover, a common trap
   and a follow-up. Learners think (or write) first, then reveal the answer, tick the points they covered and rate
   themselves. `see` links open the NoSQL lesson (nosql/<id>) or practice problem (nqp/<id>) that shows the idea
   running; questions with `code` and `engine` open those commands in the NoSQL Playground.
   Progress is shared with the NoSQL topic of the Interview section (32-interview.js lists these same questions):
   lr.iq.rate {id: {r, at}} and lr.iq.ans {id: {t, ticks, shown}}, both synced with the account.
   ===================================================================== */
import { lrPremOpen } from './00c-loader.js';
import { esc, store } from './00-core.js';
import { mode, setMode } from './00d-modes.js';
import { sqInline } from './00e-ui.js';
import { routeSync } from './16-router.js';
import { IQ_ANS, IQ_RATE, IQ_RATES, iqJ, iqSet } from './20k-kit.js';
import { NQ_LES, nq, nqGo, nqOpen, nqStop, renderNosql } from './42-nosql-page.js';
import { NP_FRESH, np, npExec } from './42a-nosql-play.js';
import { nqOpenProblem, nqpById } from './42b-nosql-practice.js';
import { NOSQL_INTERVIEW } from './gen/interview.NOSQL_INTERVIEW.js';
import { NOSQL_DATA as NQ } from './gen/nosql.NOSQL_DATA.js';
NQ.interview = NOSQL_INTERVIEW;
NOSQL_INTERVIEW.forEach(q=>{ q.lessons = (q.see || []).filter(s=> s.startsWith('nosql/')).map(s=> s.slice(6)); });
export const nqi = { lvl:'all', area:'all', open:{} };
export const NQI_LV = ['Junior', 'Mid-level', 'Senior'];
export const NQI_ENG = {mongo:'MongoDB', redis:'Redis', ddb:'DynamoDB'};
export function nqiState(){
  const R = iqJ(IQ_RATE), A = iqJ(IQ_ANS), out = {};
  NOSQL_INTERVIEW.forEach(q=>{ if(R[q.id] || A[q.id]) out[q.id] = Object.assign({}, A[q.id], R[q.id] ? {r:R[q.id].r} : {}); });
  return out;
}
export function nqiSave(id, patch){
  if(patch.r) iqSet(IQ_RATE, id, ()=> ({r:patch.r, at:Date.now()}));
  const rest = Object.assign({}, patch); delete rest.r;
  if(Object.keys(rest).length) iqSet(IQ_ANS, id, cur=> Object.assign({}, cur, rest));
}
/* open a question's example commands in the Playground, on that engine's console */
export function nqTryCode(engine, code){ np.eng = engine; np.out = []; np.hl = null; store.set('lr.nosql.play.' + engine, code.trim() + '\n'); nqGo('play'); }
export function nqiSee(ref){
  const [kind, id] = ref.split('/');
  if(kind==='nosql' && NQ_LES[id]) return {t:NQ_LES[id].title, k:'Lesson', go:`data-nqilearn="${id}"`};
  if(kind==='nqp'){ const p = nqpById(id); if(p) return {t:p.title, k:'Problem', go:`data-nqiprob="${id}"`}; }
  return null;
}
export function nqiCard(q, s){
  const open = !!nqi.open[q.id], ticks = s.ticks || [];
  const see = (q.see || []).map(nqiSee).filter(Boolean);
  return `<article class="sqi-q${open ? ' open' : ''}" id="nqi-${q.id}">
    <button type="button" class="sqi-h" data-nqiopen="${q.id}" aria-expanded="${open}"><span class="sqp-lv ${q.level==='Junior' ? 'easy' : q.level==='Senior' ? 'hard' : 'medium'}">${esc(q.level)}</span><span class="t">${sqInline(q.q)}</span><span class="r">${s.r ? esc((IQ_RATES.find(x=> x[0]===s.r) || [])[1] || '') : ''}</span></button>
    ${open ? `<div class="sqi-b">
      ${q.code ? `<pre class="sqp-code">${esc(q.code.trim())}</pre>` : ''}
      <textarea class="sqi-ans" data-nqians="${q.id}" rows="3" placeholder="Your answer, in your own words (stays in this browser)">${esc(s.t || '')}</textarea>
      ${s.shown ? `<div class="sqi-a">${String(q.answer).trim().split(/\n\s*\n/).map(x=> `<p>${sqInline(x.trim())}</p>`).join('')}
        <p class="sqi-sub">Did you cover…</p><ul class="sqi-pts">${q.points.map((p, i)=> `<li><label><input type="checkbox" data-nqitick="${q.id}" value="${i}" ${ticks.includes(i) ? 'checked' : ''}> ${sqInline(p)}</label></li>`).join('')}</ul>
        <p class="sqi-trap"><b>Common trap</b> ${sqInline(q.trap)}</p>
        <p class="sqi-fu"><b>Likely follow-up</b> ${sqInline(q.follow)}</p>
        ${see.length || q.code ? `<p class="sqi-see">${q.code ? `<button type="button" class="btn sm" data-nqitry="${q.id}">Run it in the ${NQI_ENG[q.engine]} Playground</button> ` : ''}${see.map(x=> `<button type="button" class="ds-tb" ${x.go}>${x.k}: ${esc(x.t)}</button>`).join(' ')}</p>` : ''}
        <div class="sqi-rate" role="group" aria-label="How did you do?">${IQ_RATES.map(([k, t])=> `<button type="button" class="ds-tb" data-nqirate="${q.id}" data-r="${k}" aria-pressed="${s.r===k}">${t}</button>`).join('')}</div></div>`
      : `<button type="button" class="btn-ink sm" data-nqishow="${q.id}">Show a strong answer</button>`}
    </div>` : ''}
  </article>`;
}
export function nqInterviewRender(host){
  const Q = NOSQL_INTERVIEW, st = nqiState();
  if(nq.iq && lrPremOpen(Q.find(q=> q.id===nq.iq), (id=> ()=> nqOpenQuestion(id))(nq.iq))) nq.iq = null;
  if(nq.iq && Q.some(q=> q.id===nq.iq)){ nqi.open[nq.iq] = true; if(nqi.lvl!=='all' || nqi.area!=='all'){ const q = Q.find(x=> x.id===nq.iq); if((nqi.lvl!=='all' && q.level!==nqi.lvl) || (nqi.area!=='all' && q.area!==nqi.area)){ nqi.lvl = 'all'; nqi.area = 'all'; } } }
  const areas = [...new Set(Q.map(q=> q.area))];
  const list = Q.filter(q=> (nqi.lvl==='all' || q.level===nqi.lvl) && (nqi.area==='all' || q.area===nqi.area));
  const rated = Q.filter(q=> st[q.id] && st[q.id].r).length, good = Q.filter(q=> st[q.id] && st[q.id].r==='good').length;
  const groups = areas.map(a=>{ const qs = list.filter(q=> q.area===a); if(!qs.length) return '';
    return `<section class="sqi-g"><h2>${esc(a)} <small>${qs.length}</small></h2>${qs.map(q=> nqiCard(q, st[q.id] || {})).join('')}</section>`; }).join('');
  host.innerHTML = `<div class="nqi"><div class="sqp-top"><p class="sqp-lede">${Q.length} questions from junior to senior. Answer out loud or in the box first, then open the strong answer, tick what you covered and rate yourself. The same questions, with the same progress, are under Interview, NoSQL.${rated ? ` <b>${good} of ${rated} rated "I had it".</b>` : ''}</p>
    <div class="sqp-f" role="group" aria-label="Level">${[['all', 'All levels'], ...NQI_LV.map(l=> [l, l])].map(([k, t])=> `<button type="button" class="ds-tb" data-nqilv="${k}" aria-pressed="${nqi.lvl===k}">${t}</button>`).join('')}</div>
    <div class="sqp-f" role="group" aria-label="Area">${[['all', 'All areas'], ...areas.map(a=> [a, a])].map(([k, t])=> `<button type="button" class="ds-tb" data-nqiarea="${esc(k)}" aria-pressed="${nqi.area===k}">${esc(t)}</button>`).join('')}</div></div>
    ${groups || '<p class="sq-muted">No questions match these filters.</p>'}</div>`;
  const re = id=>{ nq.iq = nqi.open[id] ? id : null; nqInterviewRender(host); routeSync(); const el = document.getElementById('nqi-' + id); if(el) el.scrollIntoView({block:'nearest'}); };
  host.querySelectorAll('[data-nqilv]').forEach(b=> b.onclick = ()=>{ nqi.lvl = b.dataset.nqilv; nq.iq = null; nqInterviewRender(host); routeSync(); });
  host.querySelectorAll('[data-nqiarea]').forEach(b=> b.onclick = ()=>{ nqi.area = b.dataset.nqiarea; nq.iq = null; nqInterviewRender(host); routeSync(); });
  host.querySelectorAll('[data-nqiopen]').forEach(b=> b.onclick = ()=>{ const id = b.dataset.nqiopen, go = ()=>{ nqi.open[id] = !nqi.open[id]; re(id); }; if(!lrPremOpen(NOSQL_INTERVIEW.find(q=> q.id===id), go)) go(); });
  host.querySelectorAll('[data-nqishow]').forEach(b=> b.onclick = ()=>{ const id = b.dataset.nqishow, t = host.querySelector(`[data-nqians="${id}"]`); nqiSave(id, {shown:true, t:t ? t.value : ''}); re(id); });
  host.querySelectorAll('[data-nqians]').forEach(t=> t.oninput = ()=> nqiSave(t.dataset.nqians, {t:t.value}));
  host.querySelectorAll('[data-nqitick]').forEach(c=> c.onchange = ()=>{ const id = c.dataset.nqitick; nqiSave(id, {ticks:[...host.querySelectorAll(`[data-nqitick="${id}"]`)].filter(x=> x.checked).map(x=> +x.value)}); });
  host.querySelectorAll('[data-nqirate]').forEach(b=> b.onclick = ()=>{ nqiSave(b.dataset.nqirate, {r:b.dataset.r}); re(b.dataset.nqirate); });
  host.querySelectorAll('[data-nqilearn]').forEach(b=> b.onclick = ()=> nqOpen(b.dataset.nqilearn));
  host.querySelectorAll('[data-nqiprob]').forEach(b=> b.onclick = ()=> nqOpenProblem(b.dataset.nqiprob));
  host.querySelectorAll('[data-nqitry]').forEach(b=> b.onclick = ()=>{ const q = Q.find(x=> x.id===b.dataset.nqitry); if(q) nqTryCode(q.engine, q.code); });
  if(nq.iq){ const el = document.getElementById('nqi-' + nq.iq); if(el) requestAnimationFrame(()=> el.scrollIntoView({block:'start'})); }
}
export function nqOpenQuestion(id){ if(!NOSQL_INTERVIEW.some(q=> q.id===id)) return; nqStop(); nq.tab = 'interview'; nq.id = null; nq.iq = id;   /* nqInterviewRender opens it */
  if(mode!=='nosql') setMode('nosql'); else { renderNosql(); routeSync(); } }
/* test hook: run a question's example commands on the Playground's starting data; returns the replies */
window.LR_NOSQL_INTERVIEW = { questions:NOSQL_INTERVIEW,
  run: id=>{ const q = NOSQL_INTERVIEW.find(x=> x.id===id); const db = NP_FRESH[q.engine](false); return npExec(q.engine, db, q.code).map(o=> ({st:o.st, err:!!o.err, reply:o.reply})); } };
