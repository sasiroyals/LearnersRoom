/* 62-llm-interview.js: LLM and AI engineering interview questions, the "Interview prep" tab of #/llms.

   Questions are written for this site (content/llm/interview/*.toml) in the Interview section's shape: level, area,
   question, a strong answer, the points it should cover, a common trap and a likely follow-up. Learners answer
   first, then reveal the answer, tick the points they covered and rate themselves. `see` links open the lesson
   whose simulation shows the idea running. Progress is shared with the LLMs topic of the Interview section
   (32-interview.js lists the same questions): lr.iq.rate and lr.iq.ans, synced with the account. */
import { lrPremOpen } from './00c-loader.js';
import { esc } from './00-core.js';
import { cxInline } from './07e-refs.js';
import { IQ_ANS, IQ_RATE, iqJ, iqSet } from './20k-kit.js';
import { LM_LES, LM_TAB_HOOK, lmOpen } from './61-llm-page.js';
import { LLM_INTERVIEW } from './gen/interview.LLM_INTERVIEW.js';
export const lmi = { lvl:'all', area:'all', open:{} };
export const LMI_LV = ['Junior', 'Mid-level', 'Senior'];
export const LMI_RATES = [['good', 'I had it'], ['part', 'Partly'], ['miss', 'Missed it']];
export function lmiState(){
  const R = iqJ(IQ_RATE), A = iqJ(IQ_ANS), out = {};
  LLM_INTERVIEW.forEach(q=>{ if(R[q.id] || A[q.id]) out[q.id] = Object.assign({}, A[q.id], R[q.id] ? {r:R[q.id].r} : {}); });
  return out;
}
export function lmiSave(id, patch){
  if(patch.r) iqSet(IQ_RATE, id, ()=> ({r:patch.r, at:Date.now()}));
  const rest = Object.assign({}, patch); delete rest.r;
  if(Object.keys(rest).length) iqSet(IQ_ANS, id, cur=> Object.assign({}, cur, rest));
}
export const lmiSee = ref =>{ const [k, id] = ref.split('/'); return k==='llm' && LM_LES[id] ? {id, t:LM_LES[id].title} : null; };
export function lmiCard(q, s){
  const open = !!lmi.open[q.id], ticks = s.ticks || [], see = (q.see || []).map(lmiSee).filter(Boolean);
  return `<article class="sqi-q${open ? ' open' : ''}" id="lmi-${q.id}">
    <button type="button" class="sqi-h" data-lmiopen="${q.id}" aria-expanded="${open}"><span class="sqp-lv ${q.level==='Junior' ? 'easy' : q.level==='Senior' ? 'hard' : 'medium'}">${esc(q.level)}</span><span class="t">${cxInline(q.q)}</span><span class="r">${s.r ? esc((LMI_RATES.find(x=> x[0]===s.r) || [])[1] || '') : ''}</span></button>
    ${open ? `<div class="sqi-b">
      ${q.code ? `<pre class="sqp-code">${esc(q.code.trim())}</pre>` : ''}
      <textarea class="sqi-ans" data-lmians="${q.id}" rows="3" placeholder="Your answer, in your own words (stays in this browser)">${esc(s.t || '')}</textarea>
      ${s.shown ? `<div class="sqi-a">${String(q.answer).trim().split(/\n\s*\n/).map(x=> `<p>${cxInline(x.trim())}</p>`).join('')}
        <p class="sqi-sub">Did you cover…</p><ul class="sqi-pts">${q.points.map((p, i)=> `<li><label><input type="checkbox" data-lmitick="${q.id}" value="${i}" ${ticks.includes(i) ? 'checked' : ''}> ${cxInline(p)}</label></li>`).join('')}</ul>
        <p class="sqi-trap"><b>Common trap</b> ${cxInline(q.trap)}</p>
        <p class="sqi-fu"><b>Likely follow-up</b> ${cxInline(q.follow)}</p>
        ${see.length ? `<p class="sqi-see">${see.map(x=> `<button type="button" class="ds-tb" data-lmisee="${x.id}">Lesson: ${esc(x.t)}</button>`).join(' ')}</p>` : ''}
        <div class="sqi-rate" role="group" aria-label="How did you do?">${LMI_RATES.map(([k, t])=> `<button type="button" class="ds-tb" data-lmirate="${q.id}" data-r="${k}" aria-pressed="${s.r===k}">${t}</button>`).join('')}</div></div>`
      : `<button type="button" class="btn sm" data-lmishow="${q.id}">Show a strong answer</button>`}
    </div>` : ''}</article>`;
}
export function lmiList(){
  const st = lmiState(), areas = [...new Set(LLM_INTERVIEW.map(q=> q.area))];
  const list = LLM_INTERVIEW.filter(q=> (lmi.lvl==='all' || q.level===lmi.lvl) && (lmi.area==='all' || q.area===lmi.area));
  const rated = LLM_INTERVIEW.filter(q=> st[q.id] && st[q.id].r).length, good = LLM_INTERVIEW.filter(q=> st[q.id] && st[q.id].r==='good').length;
  const groups = areas.map(a=>{ const qs = list.filter(q=> q.area===a); return qs.length ? `<section class="sqi-g"><h2>${esc(a)} <small>${qs.length}</small></h2>${qs.map(q=> lmiCard(q, st[q.id] || {})).join('')}</section>` : ''; }).join('');
  return `<div class="sqp-top"><p class="sqp-lede">${LLM_INTERVIEW.length} questions from junior to senior, on how models work and how to build with them. Answer out loud or in the box first, then open the strong answer, tick what you covered and rate yourself.${rated ? ` <b>${good} of ${rated} rated "I had it".</b>` : ''}</p>
    <div class="sqp-f" role="group" aria-label="Level">${[['all', 'All levels'], ...LMI_LV.map(l=> [l, l])].map(([k, t])=> `<button type="button" class="ds-tb" data-lmilv="${k}" aria-pressed="${lmi.lvl===k}">${t}</button>`).join('')}</div>
    <div class="sqp-f" role="group" aria-label="Area">${[['all', 'All areas'], ...areas.map(a=> [a, a])].map(([k, t])=> `<button type="button" class="ds-tb" data-lmiarea="${esc(k)}" aria-pressed="${lmi.area===k}">${esc(t)}</button>`).join('')}</div></div>
    ${groups || '<p class="sq-muted">No questions match these filters.</p>'}`;
}
export function lmInterviewRender(root){
  if(!root) return;
  const y = window.scrollY;
  root.innerHTML = `<div class="sqi lmi">${lmiList()}</div>`;
  const redo = ()=>{ lmInterviewRender(root); window.scrollTo(0, y); };
  root.querySelectorAll('[data-lmilv]').forEach(b=> b.onclick = ()=>{ lmi.lvl = b.dataset.lmilv; redo(); });
  root.querySelectorAll('[data-lmiarea]').forEach(b=> b.onclick = ()=>{ lmi.area = b.dataset.lmiarea; redo(); });
  root.querySelectorAll('[data-lmiopen]').forEach(b=> b.onclick = ()=>{ const id = b.dataset.lmiopen, go = ()=>{ lmi.open[id] = !lmi.open[id]; redo(); }; if(!lrPremOpen(LLM_INTERVIEW.find(q=> q.id===id), go)) go(); });
  root.querySelectorAll('[data-lmishow]').forEach(b=> b.onclick = ()=>{ lmiSave(b.dataset.lmishow, {shown:true}); redo(); });
  root.querySelectorAll('[data-lmians]').forEach(t=> t.onchange = ()=> lmiSave(t.dataset.lmians, {t:t.value}));
  root.querySelectorAll('[data-lmitick]').forEach(c=> c.onchange = ()=>{ const id = c.dataset.lmitick, cur = (iqJ(IQ_ANS)[id] || {}).ticks || [], v = +c.value;
    lmiSave(id, {ticks:c.checked ? [...new Set([...cur, v])].sort((a, b)=> a - b) : cur.filter(x=> x!==v)}); });
  root.querySelectorAll('[data-lmirate]').forEach(b=> b.onclick = ()=>{ lmiSave(b.dataset.lmirate, {r:b.dataset.r}); redo(); });
  root.querySelectorAll('[data-lmisee]').forEach(b=> b.onclick = ()=> lmOpen(b.dataset.lmisee));
}
if(LLM_INTERVIEW.length) LM_TAB_HOOK.lmInterviewRender = lmInterviewRender;
window.LR_LLM_INTERVIEW = { ids:()=> LLM_INTERVIEW.map(q=> q.id), state:lmi };
