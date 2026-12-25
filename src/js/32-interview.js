/* 32-interview.js: the Interview page, #/interview. Learners pick a topic with the tabs (Python, Java, DSA, System
   Design, SQL, NoSQL) and get that topic's interview questions, written for this site (content/interview/*.toml):
     - Questions: answer one in your own words, then compare with a strong answer, tick the points you covered,
       and rate yourself. Every question links to the lessons, simulations and problems on this site that show the
       idea running. "Check my key points" matches the answer's terms against the question's key points (rules, no model).
     - Mock interview: the scripted interview room (31-interviewer.js), with the interview kind set by the topic tab:
       Python deep dive, Java deep dive, a DSA coding round, or a system design round.
   SQL, NoSQL, LLMs, ML and AI Design have no mock round (their topics set mock:false). Routes: #/interview/<py|java|dsa|sd|sql|nosql|llm|ml|aisd>, #/interview/<topic>/mock, #/interview/<topic>/<question id>.
   Storage: lr.iq.rate {id: {r, at}} and lr.iq.ans {id: {t, ticks, fb:{cov, of, at}}}; both sync with the account. */
import { $, RM, esc } from './00-core.js';
import { lrHeavy, lrLight, lrMod, lrWith } from './00c-loader.js';
import { PAGES, mode, setMode } from './00d-modes.js';
import { pd, toast } from './00e-ui.js';
import { nqTryCode, sqlTryCode, tryOpen } from './00f-late.js';
import { metaSd } from './07d-meta.js';
import { cxJ, cxRef } from './07e-refs.js';
import { lrCanSee, lrLockedShow } from './07b-access.js';
import { routeSync } from './16-router.js';
import { IQ_ANS, IQ_RATE, IQ_RATES, iqJ, iqSet } from './20k-kit.js';
import { ivCovers, ivPartial, ivToks, ivWords } from './20k-text.js';
import { IQ_DATA } from './gen/interview.IQ_DATA.js';
import { SQL_INTERVIEW } from './gen/interview.SQL_INTERVIEW.js';
import { NOSQL_INTERVIEW } from './gen/interview.NOSQL_INTERVIEW.js';
import { LLM_INTERVIEW } from './gen/interview.LLM_INTERVIEW.js';
import { ML_INTERVIEW } from './gen/interview.ML_INTERVIEW.js';
import { AISD_INTERVIEW } from './gen/interview.AISD_INTERVIEW.js';

export const IQ_TOPICS = [
  {key:'py', kind:'python', label:'Python'},
  {key:'java', kind:'java', label:'Java'},
  {key:'dsa', kind:'coding', label:'DSA'},
  {key:'sd', kind:'system', label:'System Design', short:'Design'},
  {key:'sql', kind:'sql', label:'SQL', mock:false},
  {key:'nosql', kind:'nosql', label:'NoSQL', mock:false},
  {key:'llm', kind:'llm', label:'LLMs', mock:false},
  {key:'ml', kind:'ml', label:'ML', mock:false},
  {key:'aisd', kind:'aisd', label:'AI Design', mock:false},
];
/* SQL questions come from the SQL module (content/sql/interview/); its own Interview tab shares this progress */
IQ_DATA.push({topic:'sql', title:'SQL', q:SQL_INTERVIEW});
/* NoSQL questions come from the NoSQL module (content/nosql/interview/); its Interview prep tab shares this progress */
IQ_DATA.push({topic:'nosql', title:'NoSQL', q:NOSQL_INTERVIEW});
/* LLM questions come from the LLM module (content/llm/interview/); its own Interview tab shares this progress */
IQ_DATA.push({topic:'llm', title:'LLMs and AI Engineering', q:LLM_INTERVIEW});
/* ML questions come from the ML module (content/ml/interview/); its own Interview tab shares this progress */
IQ_DATA.push({topic:'ml', title:'Machine Learning', q:ML_INTERVIEW});
/* AI System Design questions come from content/ai-sd/interview/; they link to AI lessons, problems and playground challenges */
IQ_DATA.push({topic:'aisd', title:'AI System Design', q:AISD_INTERVIEW});
IQ_DATA.forEach((T, i)=>{ T.key = IQ_TOPICS[i].key; });
export const IQ_BY = {}; IQ_DATA.forEach(T=> T.q.forEach(Q=>{ Q.topic = T.key; IQ_BY[Q.id] = Q; }));
/* LR-SEC-004: a premium question (DSA, System Design, AI System Design: build.py iq_split) arrives without its answer,
   key points, trap and follow-up ("prem" names them); they come in the iq-prem bundle (p/, Full Access only; SQL's, NoSQL's, LLMs' and ML's in their own, Q.pb), which
   the loader fetches after this one when the learner may have it. Reading one before it has arrived is a bug: the
   page shows a locked question instead (lrCanSee). */
Object.values(IQ_BY).forEach(Q=>{ if(Array.isArray(Q.prem)) lrLight(IQ_BY, [Q.id], Q.prem, Q.pb || 'iq-prem'); });
export function lrIqPrem(H){ lrHeavy(IQ_BY, H); Object.keys(H).forEach(id=>{ if(IQ_BY[id]) delete IQ_BY[id].prem; }); return H; }
export const IQ_LEVELS = ['Junior', 'Mid-level', 'Senior'];
export const iq = {topic:'py', view:'list', id:null, lvl:'all', round:null, open:{}, fbBusy:null};
export const iqRate = id=> iqJ(IQ_RATE)[id] || null;
export const iqAns = id=> iqJ(IQ_ANS)[id] || {};
export const iqTopic = ()=> IQ_DATA.find(T=> T.key===iq.topic);
export const iqMeta = key=> IQ_TOPICS.find(t=> t.key===key);
export const iqList = ()=> iqTopic().q.filter(Q=> iq.lvl==='all' || Q.level===iq.lvl);
export const IQ_ICON = {
  back:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>',
  next:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
  tick:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5L20 7"/></svg>',
  play:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg>',
  gear:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/></svg>',
};
/* the mock interview's state: the room itself (30-coach.js, 31-interviewer.js) loads when the Mock tab opens */
export const CX_IVS = 'lr.coach.iv', CX_LIVE = 'lr.cx.live';
export const cx = { busy:false, ctl:null, draft:'', ivSetup:{kind:'coding', level:'Medium', topic:'all', lang:'py', mins:30, sd:'', track:''}, report:null };
export const cxIvLive = ()=>{ const s = cxJ(CX_LIVE, null); if(!s) return null; return cx.ivChat && cx.ivChat.id===s.id ? cx.ivChat : s; };
export let cxTimerT = 0;
export function cxStopTimer(){ clearInterval(cxTimerT); cxTimerT = 0; }
export function cxStartTimer(tick){ cxStopTimer(); cxTimerT = setInterval(tick, 1000); }   /* one clock at a time: a second start stops the first */
/* what a `see` reference opens, in the learner's words */
export const IQ_KIND = {lesson:'Lesson', dsa:'Simulation', i150:'Problem', problem:'Problem', build:'Build challenge', sql:'SQL lesson', sqlp:'SQL problem', nosql:'NoSQL lesson', nqp:'NoSQL problem'};
/* question text may mark code with backticks */
export const iqT = t=> esc(t).replace(/`([^`]+)`/g, '<code>$1</code>');
export const iqKindName = (kind, id)=> kind==='sd' ? ((metaSd(id) || {}).kind==='problem' ? 'Design problem' : 'Concept lab') : IQ_KIND[kind] || '';

export function renderInterview(){
  const box = $('#interview'); if(!box) return;
  cxStopTimer();
  const live = cxJ(CX_LIVE, null);
  const liveKey = live ? (IQ_TOPICS.find(t=> t.kind===live.kind) || {}).key : null;
  box.innerHTML = `<div class="cx iq">
    <div class="cx-bar"><div class="seg-tabs cx-tabs iq-tabs" role="tablist" aria-label="Interview topic">${IQ_TOPICS.map(t=> `<button type="button" role="tab" data-iqt="${t.key}" aria-selected="${iq.topic===t.key}"><span class="cx-tl">${esc(t.label)}</span><span class="cx-ts">${esc(t.short || t.label)}</span>${t.key===liveKey ? '<span class="sig" aria-label="(interview in progress)"></span>' : ''}</button>`).join('')}</div>
</div>
    <div class="cx-view" id="cx-view"></div></div>`;
  box.querySelectorAll('[data-iqt]').forEach(b=> b.onclick = ()=>{ iqGoTopic(b.dataset.iqt, iq.view==='mock' ? 'mock' : 'list'); });
  const v = $('#cx-view');
  if(iq.view==='mock' && iqMeta(iq.topic).mock!==false) return iqRenderMock(v);
  if(iq.view==='q' && IQ_BY[iq.id] && IQ_BY[iq.id].topic===iq.topic){
    const Q = IQ_BY[iq.id];
    /* a deep link to a premium question: its answer first (iqOpen), the list meanwhile */
    if(!Q.prem) return iqRenderQ(v, Q);
    iq.view = 'list'; iq.id = null; setTimeout(()=> iqOpen(Q.id));
  }
  iq.view = 'list'; iqRenderList(v);
}
export function iqGoTopic(key, view){
  if(!iqMeta(key)) key = 'py';
  if(iq.topic!==key){ iq.topic = key; iq.lvl = 'all'; iq.round = null; cx.report = null; }
  iq.view = view==='mock' && iqMeta(key).mock===false ? 'list' : view || 'list'; iq.id = null;
  if(mode!=='interview') setMode('interview'); else { renderInterview(); routeSync(); }
  window.scrollTo(0, 0);
}
/* the page header with the Questions / Mock interview switch */
export function iqHead(){
  const T = iqTopic(), n = T.q.length;
  return `<header class="cx-h iq-h"><p class="al-eye">Interview</p><h1>${esc(T.title)} interview questions</h1>
    <p>${n} questions from junior to senior level. Answer each one in your own words first, then compare. Every answer links to the part of this site that shows the idea running.</p></header>
    ${iqMeta(iq.topic).mock===false ? '' : `<div class="seg-tabs sm iq-sw" role="tablist" aria-label="How to practise"><button type="button" role="tab" data-iqv="list" aria-selected="${iq.view!=='mock'}">Questions</button><button type="button" role="tab" data-iqv="mock" aria-selected="${iq.view==='mock'}">Mock interview</button></div>`}
    <a class="iq-drills" href="#/drills" data-ph-hub><b>Drills</b><span>Predict, debug, arrange, estimate. A minute each, and a timed problem when you want the clock.</span><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a>`;
}
export function iqWireHead(v){ v.querySelectorAll('[data-iqv]').forEach(b=> b.onclick = ()=> iqGoTopic(iq.topic, b.dataset.iqv)); }

/* ---------- the list of questions ---------- */
export function iqStats(qs){
  const R = iqJ(IQ_RATE), done = qs.filter(Q=> R[Q.id]);
  return {done:done.length, good:done.filter(Q=> R[Q.id].r==='good').length, again:done.filter(Q=> R[Q.id].r!=='good').length};
}
export function iqRenderList(v){
  const T = iqTopic(), qs = iqList(), R = iqJ(IQ_RATE), S = iqStats(T.q);
  const lv = ['all', ...IQ_LEVELS].map(l=> [l, l==='all' ? 'All levels' : l, l==='all' ? T.q.length : T.q.filter(Q=> Q.level===l).length]);
  v.innerHTML = `<div class="cx-pad"><div class="iq-in">${iqHead()}
    <div class="iq-tools">
      <div class="cx-chips2" role="radiogroup" aria-label="Level">${lv.map(([k, t, n])=> `<button type="button" role="radio" data-iql="${k}" aria-checked="${iq.lvl===k}">${esc(t)} <span class="iq-n">${n}</span></button>`).join('')}</div>
      <span class="spacer"></span>
      <p class="iq-stat" aria-live="polite">${S.done ? `<b>${S.done}</b> of ${T.q.length} practised${S.good ? ` · <b>${S.good}</b> answered well` : ''}${S.again ? ` · <b>${S.again}</b> to go over again` : ''}` : 'None practised yet'}</p>
      <button type="button" class="btn-ink sm" id="iq-round">${IQ_ICON.play}Practise 5 in a row</button></div>
    <ol class="iq-list">${qs.map((Q, i)=>{ const r = R[Q.id];
      return `<li><button type="button" class="iq-row" data-iqq="${esc(Q.id)}"><span class="iq-dot ${r ? r.r : ''}" aria-label="${r ? IQ_RATES.find(x=> x[0]===r.r)[1] : 'Not practised'}"></span><span class="iq-qt"><b>${iqT(Q.q)}</b><span>${esc(Q.area)}</span></span><code>${esc(Q.level)}</code>${IQ_ICON.next}</button></li>`; }).join('')}</ol>
  </div></div>`;
  iqWireHead(v);
  v.querySelectorAll('[data-iql]').forEach(b=> b.onclick = ()=>{ iq.lvl = b.dataset.iql; renderInterview(); });
  v.querySelectorAll('[data-iqq]').forEach(b=> b.onclick = ()=>{ iq.round = null; iqOpen(b.dataset.iqq); });
  $('#iq-round').onclick = ()=> iqStartRound();
}
/* five questions from the current level: missed first, then ones never tried, then partly, then the oldest */
export function iqStartRound(){
  const R = iqJ(IQ_RATE), rank = Q=>{ const r = R[Q.id]; return !r ? 1 : r.r==='miss' ? 0 : r.r==='part' ? 2 : 3; };
  const qs = iqList().map((Q, i)=> ({Q, i, k:rank(Q), at:(R[Q.id] || {}).at || 0})).sort((a, b)=> a.k - b.k || a.at - b.at || a.i - b.i).slice(0, 5).map(x=> x.Q.id);
  if(!qs.length) return;
  iq.round = {ids:qs, at:0};
  iqOpen(qs[0]);
}
export function iqOpen(id){
  const Q = IQ_BY[id]; if(!Q) return;
  /* a premium question whose answer has not arrived: fetch it (p/, refused without Full Access: the loader then shows
     the Full Access note), or say so at once when the page already knows the learner has no Full Access */
  if(Q.prem){ if(!lrCanSee('iq', id)) return lrLockedShow(); return lrWith(Q.pb || 'iq-prem', ()=> iqOpen(id)); }
  iq.topic = Q.topic; iq.id = id; iq.view = 'q';
  if(mode!=='interview') setMode('interview'); else { renderInterview(); routeSync(); }
  window.scrollTo(0, 0);
}

/* ---------- one question ---------- */
export function iqSee(Q){
  return (Q.see || []).map(s=>{ const [kind, id] = s.split('/'), r = cxRef(kind, id); return r ? {kind, id, t:r.t, go:r.go} : null; }).filter(Boolean);
}
export function iqRenderQ(v, Q){
  const T = iqTopic(), list = iq.round ? iq.round.ids : iqList().map(x=> x.id), at = list.indexOf(Q.id);
  const prev = at > 0 ? list[at - 1] : null, next = at >= 0 && at < list.length - 1 ? list[at + 1] : null;
  const A = iqAns(Q.id), R = iqRate(Q.id), open = !!iq.open[Q.id], see = iqSee(Q);
  const ticks = A.ticks || [];
  const fb = A.fb && A.fb.cov ? A.fb : null;
  v.innerHTML = `<div class="lr-subbar"><button type="button" class="lr-back" id="iq-back">${IQ_ICON.back}${iq.round ? 'End the round' : 'Questions'}</button>
      <span class="lr-crumb">${iq.round ? `Question ${at + 1} of ${list.length}` : `${esc(T.title)} · ${esc(Q.area)}`}</span><span class="spacer"></span>
      <div class="lr-pn"><button type="button" class="lr-pn-b" id="iq-prev" ${prev ? '' : 'disabled'} aria-label="Previous question">${IQ_ICON.back}</button><button type="button" class="lr-pn-b" id="iq-next" ${next || iq.round ? '' : 'disabled'} aria-label="${next || !iq.round ? 'Next question' : 'Finish the round'}"><span>${next || !iq.round ? 'Next' : 'Finish'}</span>${IQ_ICON.next}</button></div></div>
    <div class="cx-pad"><article class="iq-q">
      <p class="al-eye">${esc(Q.area)} · ${esc(Q.level)}</p>
      <h1 class="iq-ask">${iqT(Q.q)}</h1>
      ${Q.code ? `<pre class="iq-code"><code>${esc(Q.code.replace(/^\n+|\n+$/g, ''))}</code></pre>${Q.topic==='py' ? '<button type="button" class="btn sm iq-run" id="iq-run">Run it in the editor</button>' : Q.ds ? '<button type="button" class="btn sm iq-run" id="iq-run">Run it in the SQL Playground</button>' : Q.engine ? '<button type="button" class="btn sm iq-run" id="iq-run">Run it in the NoSQL Playground</button>' : ''}` : ''}
      <section class="iq-mine"><label class="iq-lab" for="iq-text">Your answer</label>
        <textarea id="iq-text" rows="5" placeholder="Answer as you would out loud: what it is, why, and an example. Then compare." spellcheck="true"></textarea>
        <div class="cx-acts iq-acts">${open ? '' : '<button type="button" class="btn-ink" id="iq-show">Compare with a strong answer</button>'}
          <button type="button" class="btn" id="iq-fb">Check my key points</button>
          <span class="cx-mini" id="iq-saved"></span></div>
        <div id="iq-fbout">${fb ? iqFbHtml(Q, fb, (A.t || '').trim()!==fb.of) : ''}</div></section>
      ${open ? `<section class="iq-reveal" aria-label="A strong answer">
        <div class="ds-card"><span class="ds-kick">A strong answer</span>${String(Q.answer).trim().split(/\n\s*\n/).map(p=> `<p>${iqT(p.trim())}</p>`).join('')}</div>
        <div class="ds-card"><span class="ds-kick">What the interviewer listens for</span><p class="cx-mini">Tick the ones you covered.</p>
          <ul class="iq-pts">${Q.points.map((p, i)=> `<li><button type="button" class="iq-pt" data-pt="${i}" aria-pressed="${ticks.includes(i)}"><span class="iq-box" aria-hidden="true">${IQ_ICON.tick}</span>${iqT(p)}</button></li>`).join('')}</ul></div>
        <div class="cx-two"><div class="ds-card iq-trap"><span class="ds-kick">An answer that loses marks</span><p>${iqT(Q.trap)}</p></div>
          <div class="ds-card"><span class="ds-kick">Likely follow-up</span><p>${iqT(Q.follow)}</p></div></div>
        ${see.length ? `<div class="ds-card iq-see"><span class="ds-kick">See it run on this site</span><ul>${see.map((s, i)=> `<li><button type="button" class="cx-ref" data-see="${i}"><em>${esc(iqKindName(s.kind, s.id))}</em>${esc(s.t)}${IQ_ICON.next}</button></li>`).join('')}</ul></div>` : ''}
        <div class="iq-rate"><span class="ds-kick">How did you do?</span><div class="seg-tabs" role="radiogroup" aria-label="How did you do?">${IQ_RATES.map(([k, t])=> `<button type="button" role="radio" data-rate="${k}" aria-checked="${!!R && R.r===k}">${t}</button>`).join('')}</div>
          ${R ? `<span class="cx-mini">Saved on ${esc(pd.fmt(pd.key(new Date(R.at)), {day:'numeric', month:'short'}))}. It shows in your list of questions.</span>` : ''}</div>
      </section>` : ''}
    </article></div>`;
  const ta = $('#iq-text'); ta.value = A.t || '';
  let saveT = 0;
  ta.oninput = ()=>{ clearTimeout(saveT); saveT = setTimeout(()=>{ iqSet(IQ_ANS, Q.id, a=> Object.assign(a, {t:ta.value})); const s = $('#iq-saved'); if(s) s.textContent = 'Kept in this browser'; }, 400); };
  $('#iq-back').onclick = ()=>{ iq.round = null; iq.view = 'list'; iq.id = null; renderInterview(); routeSync(); };
  $('#iq-prev').onclick = ()=>{ if(prev) iqOpen(prev); };
  $('#iq-next').onclick = ()=>{ if(next){ if(iq.round) iq.round.at = at + 1; iqOpen(next); } else if(iq.round) iqEndRound(); };
  const sh = $('#iq-show'); if(sh) sh.onclick = ()=>{ iq.open[Q.id] = true; renderInterview(); const r = $('.iq-reveal'); if(r) r.scrollIntoView({behavior: RM ? 'auto' : 'smooth', block:'start'}); };
  const run = $('#iq-run'); if(run) run.onclick = Q.ds ? ()=> sqlTryCode(Q.ds, Q.code) : Q.engine ? ()=> nqTryCode(Q.engine, Q.code) : ()=> tryOpen({py:true, code:Q.code.replace(/^\n+/, ''), title:'Interview: ' + Q.area});
  $('#iq-fb').onclick = ()=> iqCheck(Q);
  v.querySelectorAll('[data-pt]').forEach(b=> b.onclick = ()=>{ const i = +b.dataset.pt; const on = b.getAttribute('aria-pressed')!=='true'; b.setAttribute('aria-pressed', on);
    iqSet(IQ_ANS, Q.id, a=>{ const t = new Set(a.ticks || []); on ? t.add(i) : t.delete(i); a.ticks = [...t].sort((x, y)=> x - y); return a; }); });
  v.querySelectorAll('[data-rate]').forEach(b=> b.onclick = ()=>{ iqSet(IQ_RATE, Q.id, r=> Object.assign(r, {r:b.dataset.rate, at:Date.now()})); renderInterview(); });
  v.querySelectorAll('[data-see]').forEach(b=> b.onclick = ()=> see[+b.dataset.see].go());
}
export function iqEndRound(){
  const ids = iq.round.ids, R = iqJ(IQ_RATE), c = k=> ids.filter(id=> R[id] && R[id].r===k).length;
  iq.round = null; iq.view = 'list'; iq.id = null; renderInterview(); routeSync();
  toast(`Round done: ${c('good')} had, ${c('part')} partly, ${c('miss')} missed${ids.some(id=> !R[id]) ? ', the rest not rated' : ''}.`);
}

/* ---------- which key points a written answer mentions, by rule ---------- */
export function iqFbHtml(Q, fb, stale){
  const un = fb.un || [], got = Q.points.filter((_, i)=> fb.cov[i]), unsure = Q.points.filter((_, i)=> !fb.cov[i] && un.includes(i)), miss = Q.points.filter((_, i)=> !fb.cov[i] && !un.includes(i));
  const cls = !miss.length ? 'good' : got.length * 2 >= Q.points.length ? 'mid' : 'bad';
  return `<div class="ds-card iq-fbc" role="status"><div class="iq-fbh"><span class="ds-kick">Key points in your answer</span><em class="cx-vd ${cls}">${got.length} of ${Q.points.length}</em></div>
    ${got.length ? `<p><b>Mentioned:</b> ${got.map(iqT).join('; ')}.</p>` : ''}
    ${unsure.length ? `<p><b>Could not judge:</b> ${unsure.map(iqT).join('; ')}. Your answer uses some of the words, but not enough for me to tell whether you made the point.</p>` : ''}
    ${miss.length ? `<p><b>Not found:</b> ${miss.map(iqT).join('; ')}.</p>` : ''}
    <p class="cx-mini">Checked by matching each point's key terms in what you typed${stale ? '. You have changed your answer since; check again' : ''}. A point made in very different words can be missed, so compare with the strong answer and tick what you really covered.</p></div>`;
}
export function iqCheck(Q){
  const ta = $('#iq-text'), text = (ta ? ta.value : '').trim();
  if(ivWords(text) < 4){ toast('Write your answer first: a couple of sentences is enough.'); if(ta) ta.focus(); return; }
  const T = ivToks(text), cov = Q.points.map(p=> ivCovers(T, p, text)), QT = ivToks(Q.q), un = Q.points.map((p, i)=> i).filter(i=> !cov[i] && ivPartial(T, Q.points[i], QT));
  iqSet(IQ_ANS, Q.id, a=>{ const t = new Set(a.ticks || []); cov.forEach((c, i)=>{ if(c) t.add(i); }); return Object.assign(a, {t:ta.value, ticks:[...t].sort((x, y)=> x - y), fb:{cov, un, of:text, at:Date.now()}}); });
  iq.open[Q.id] = true; renderInterview();
  const out = $('#iq-fbout'); if(out) out.scrollIntoView({behavior: RM ? 'auto' : 'smooth', block:'nearest'});
}

/* ---------- the mock interview: the Coach's interview room, kind set by the topic ---------- */
/* the room and its scorecard are in the mock bundle (30-coach.js, 31-interviewer.js) and the tracks it asks about */
/* what a mock interview of each kind fetches when it starts (or when a running one is drawn again): the coding round
   judges an Important 150 problem, the design round reads the problem's requirements and trade-offs */
export const IV_NEEDS = {coding:['i150', 'i150-p'], system:['sd-p', 'ai-p']};   /* i150-p, sd-p, ai-p: every problem's text (build.py heavy_split umbrellas) */
export function iqRenderMock(v){
  const live = cxIvLive();
  lrWith(['mock', ...(live && IV_NEEDS[live.kind] || [])], ()=>{
    const t = iqMeta(iq.topic), S = cx.ivSetup, L = cxIvLive();
    if(S.kind!==t.kind){ S.kind = t.kind; S.track = ''; S.sd = ''; if((S.kind==='python' || S.kind==='java') && S.level==='any') S.level = 'Medium'; }
    if(cx.report && cx.report.kind!==t.kind) cx.report = null;
    if(cx.report) return lrMod('mock').cxRenderReport(v, cx.report);
    if(L && L.kind===t.kind) return lrMod('mock').cxRenderRoom(v, L);
    v.innerHTML = `<div class="cx-pad"><div class="iq-in">${iqHead()}<div id="iq-mock"></div></div></div>`;
    iqWireHead(v);
    const box = $('#iq-mock');
    if(L){
      const lt = IQ_TOPICS.find(x=> x.kind===L.kind);
      box.innerHTML = `<section class="ds-card iq-busy"><span class="ds-kick">An interview is already running</span><p>Your ${esc(lt.label)} interview, <b>${esc(L.title)}</b>, is still open. Finish it or leave it before starting another.</p><div class="cx-acts"><button type="button" class="btn-ink sm" id="iq-golive">Back to that interview</button></div></section>`;
      $('#iq-golive').onclick = ()=> iqGoTopic(lt.key, 'mock');
      return;
    }
    lrMod('mock').cxRenderInterview(box);
  });
}

PAGES.interview = {
  el:'#interview',
  render: renderInterview,
  stop(){ cxStopTimer(); const b = $('#interview'); if(b) b.innerHTML = ''; },  /* the Coach page reuses the same element ids */
  home(){ iq.view = 'list'; iq.id = null; iq.round = null; cx.report = null; renderInterview(); routeSync(); },
  route: ()=> '/' + iq.topic + (iq.view==='mock' ? '/mock' : iq.view==='q' && iq.id ? '/' + iq.id : ''),
  open(rest){
    const [k, x] = (rest || '').split('/'), key = iqMeta(k) ? k : iq.topic;
    const view = x==='mock' ? 'mock' : x && IQ_BY[x] && IQ_BY[x].topic===key ? 'q' : 'list';
    if(iq.topic===key && iq.view===view && (view!=='q' || iq.id===x)) return;
    if(iq.topic!==key){ iq.topic = key; iq.lvl = 'all'; cx.report = null; }
    iq.view = view; iq.id = view==='q' ? x : null; if(view!=='q') iq.round = null;
    renderInterview();
  },
  search(add){
    add('Interview', 'Interview questions for Python, Java, DSA, System Design, SQL and NoSQL', ()=> iqGoTopic(iq.topic, 'list'));
    IQ_TOPICS.filter(t=> t.mock!==false).forEach(t=> add(t.label + ' mock interview', 'Interview · a live interview with a scorecard', ()=> iqGoTopic(t.key, 'mock')));
    IQ_DATA.forEach(T=> T.q.forEach(Q=> add(Q.q, 'Interview · ' + T.title + ' · ' + Q.level, ()=>{ iq.round = null; iqOpen(Q.id); })));
  },
};
window.LR_IQ = { data: IQ_DATA, state: iq, open: iqOpen, topic: iqGoTopic, rate: id=> iqRate(id), answer: id=> iqAns(id) };
