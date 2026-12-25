/* 52-ml-9c-interview.js: Machine Learning interview questions, the "Interview prep" tab of #/learnml/interview.

   Questions are written for this site (content/ml/interview/*.toml) in the Interview section's shape: level, area,
   question, a strong answer, the points it should cover, a common trap and a likely follow-up. Learners answer first,
   then reveal the answer, tick the points they covered and rate themselves. `see` links open the lesson whose
   simulation shows the idea (ml/<lesson>) or an exercise that practises it (mlx/<exercise>). Progress is shared with
   the ML topic of the Interview section (32-interview.js lists the same questions): lr.iq.rate and lr.iq.ans. */
import { lrPremOpen } from './00c-loader.js';
import { esc } from './00-core.js';
import { cxInline, cxRef } from './07e-refs.js';
import { IQ_ANS, IQ_RATE, iqJ, iqSet } from './20k-kit.js';
import { ML_INTERVIEW } from './gen/interview.ML_INTERVIEW.js';
export const mli = { lvl:'all', area:'all', open:{} };
export const MLI_LV = ['Junior', 'Mid-level', 'Senior'];
export const MLI_RATES = [['good', 'I had it'], ['part', 'Partly'], ['miss', 'Missed it']];
export function mliState(){
  const R = iqJ(IQ_RATE), A = iqJ(IQ_ANS), out = {};
  ML_INTERVIEW.forEach(q=>{ if(R[q.id] || A[q.id]) out[q.id] = Object.assign({}, A[q.id], R[q.id] ? {r:R[q.id].r} : {}); });
  return out;
}
export function mliSave(id, patch){
  if(patch.r) iqSet(IQ_RATE, id, ()=> ({r:patch.r, at:Date.now()}));
  const rest = Object.assign({}, patch); delete rest.r;
  if(Object.keys(rest).length) iqSet(IQ_ANS, id, cur=> Object.assign({}, cur, rest));
}
export const mliSee = ref =>{ const [k, id] = ref.split('/'); const r = (k==='ml' || k==='mlx') ? cxRef(k, id) : null; return r ? {ref, t:(k==='ml' ? 'Lesson: ' : 'Exercise: ') + r.t, go:r.go} : null; };
export function mliCard(q, s){
  const open = !!mli.open[q.id], ticks = s.ticks || [], see = (q.see || []).map(mliSee).filter(Boolean);
  return `<article class="sqi-q${open ? ' open' : ''}" id="mli-${q.id}">
    <button type="button" class="sqi-h" data-mliopen="${q.id}" aria-expanded="${open}"><span class="sqp-lv ${q.level==='Junior' ? 'easy' : q.level==='Senior' ? 'hard' : 'medium'}">${esc(q.level)}</span><span class="t">${cxInline(q.q)}</span><span class="r">${s.r ? esc((MLI_RATES.find(x=> x[0]===s.r) || [])[1] || '') : ''}</span></button>
    ${open ? `<div class="sqi-b">
      <textarea class="sqi-ans" data-mlians="${q.id}" rows="3" placeholder="Your answer, in your own words (stays in this browser)">${esc(s.t || '')}</textarea>
      ${s.shown ? `<div class="sqi-a">${String(q.answer).trim().split(/\n\s*\n/).map(x=> `<p>${cxInline(x.trim())}</p>`).join('')}
        <p class="sqi-sub">Did you cover…</p><ul class="sqi-pts">${q.points.map((p, i)=> `<li><label><input type="checkbox" data-mlitick="${q.id}" value="${i}" ${ticks.includes(i) ? 'checked' : ''}> ${cxInline(p)}</label></li>`).join('')}</ul>
        <p class="sqi-trap"><b>Common trap</b> ${cxInline(q.trap)}</p>
        <p class="sqi-fu"><b>Likely follow-up</b> ${cxInline(q.follow)}</p>
        ${see.length ? `<p class="sqi-see">${see.map(x=> `<button type="button" class="ds-tb" data-mlisee="${esc(x.ref)}">${esc(x.t)}</button>`).join(' ')}</p>` : ''}
        <div class="sqi-rate" role="group" aria-label="How did you do?">${MLI_RATES.map(([k, t])=> `<button type="button" class="ds-tb" data-mlirate="${q.id}" data-r="${k}" aria-pressed="${s.r===k}">${t}</button>`).join('')}</div></div>`
      : `<button type="button" class="btn sm" data-mlishow="${q.id}">Show a strong answer</button>`}
    </div>` : ''}</article>`;
}
export function mliList(){
  const st = mliState(), areas = [...new Set(ML_INTERVIEW.map(q=> q.area))];
  const list = ML_INTERVIEW.filter(q=> (mli.lvl==='all' || q.level===mli.lvl) && (mli.area==='all' || q.area===mli.area));
  const rated = ML_INTERVIEW.filter(q=> st[q.id] && st[q.id].r).length, good = ML_INTERVIEW.filter(q=> st[q.id] && st[q.id].r==='good').length;
  const groups = areas.map(a=>{ const qs = list.filter(q=> q.area===a); return qs.length ? `<section class="sqi-g"><h2>${esc(a)} <small>${qs.length}</small></h2>${qs.map(q=> mliCard(q, st[q.id] || {})).join('')}</section>` : ''; }).join('');
  return `<div class="sqp-top"><p class="sqp-lede">${ML_INTERVIEW.length} questions from junior to senior, from the basics to models in production. Answer out loud or in the box first, then open the strong answer, tick what you covered and rate yourself.${rated ? ` <b>${good} of ${rated} rated "I had it".</b>` : ''}</p>
    <div class="sqp-f" role="group" aria-label="Level">${[['all', 'All levels'], ...MLI_LV.map(l=> [l, l])].map(([k, t])=> `<button type="button" class="ds-tb" data-mlilv="${k}" aria-pressed="${mli.lvl===k}">${t}</button>`).join('')}</div>
    <div class="sqp-f" role="group" aria-label="Area">${[['all', 'All areas'], ...areas.map(a=> [a, a])].map(([k, t])=> `<button type="button" class="ds-tb" data-mliarea="${esc(k)}" aria-pressed="${mli.area===k}">${esc(t)}</button>`).join('')}</div></div>
    ${groups || '<p class="sq-muted">No questions match these filters.</p>'}`;
}
export function mlInterviewRender(root){
  if(!root) return;
  const y = window.scrollY;
  root.innerHTML = `<div class="sqi mli">${mliList()}</div>`;
  const redo = ()=>{ mlInterviewRender(root); window.scrollTo(0, y); };
  root.querySelectorAll('[data-mlilv]').forEach(b=> b.onclick = ()=>{ mli.lvl = b.dataset.mlilv; redo(); });
  root.querySelectorAll('[data-mliarea]').forEach(b=> b.onclick = ()=>{ mli.area = b.dataset.mliarea; redo(); });
  root.querySelectorAll('[data-mliopen]').forEach(b=> b.onclick = ()=>{ const id = b.dataset.mliopen, go = ()=>{ mli.open[id] = !mli.open[id]; redo(); }; if(!lrPremOpen(ML_INTERVIEW.find(q=> q.id===id), go)) go(); });
  root.querySelectorAll('[data-mlishow]').forEach(b=> b.onclick = ()=>{ mliSave(b.dataset.mlishow, {shown:true}); redo(); });
  root.querySelectorAll('[data-mlians]').forEach(t=> t.onchange = ()=> mliSave(t.dataset.mlians, {t:t.value}));
  root.querySelectorAll('[data-mlitick]').forEach(c=> c.onchange = ()=>{ const id = c.dataset.mlitick, cur = (iqJ(IQ_ANS)[id] || {}).ticks || [], v = +c.value;
    mliSave(id, {ticks:c.checked ? [...new Set([...cur, v])].sort((a, b)=> a - b) : cur.filter(x=> x!==v)}); });
  root.querySelectorAll('[data-mlirate]').forEach(b=> b.onclick = ()=>{ mliSave(b.dataset.mlirate, {r:b.dataset.r}); redo(); });
  root.querySelectorAll('[data-mlisee]').forEach(b=> b.onclick = ()=>{ const x = mliSee(b.dataset.mlisee); if(x) x.go(); });
}
window.LR_ML_INTERVIEW = { ids:()=> ML_INTERVIEW.map(q=> q.id), state:mli };
