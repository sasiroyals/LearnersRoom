/* 32-interview.js: the Interview page, #/interview. Learners pick a topic with the tabs (Python, Java, DSA, System
   Design, SQL) and get that topic's interview questions, written for this site (content/interview/*.toml):
     - Questions: answer one in your own words, then compare with a strong answer, tick the points you covered,
       and rate yourself. Every question links to the lessons, simulations and problems on this site that show the
       idea running. With the Coach connected, Claude can read your written answer and say what it covered and missed.
     - Mock interview: the live interview room from the AI Coach (30-coach.js), with the interview kind set by the
       topic tab: Python deep dive, Java deep dive, a DSA coding round, or a system design round.
   SQL has no mock round (its topic sets mock:false). Routes: #/interview/<py|java|dsa|sd|sql>, #/interview/<topic>/mock, #/interview/<topic>/<question id>.
   Storage: lr.iq.rate {id: {r, at}} and lr.iq.ans {id: {t, ticks, fb}}; both sync with the account. */

const IQ_TOPICS = [
  {key:'py', kind:'python', label:'Python'},
  {key:'java', kind:'java', label:'Java'},
  {key:'dsa', kind:'coding', label:'DSA'},
  {key:'sd', kind:'system', label:'System Design', short:'Design'},
  {key:'sql', kind:'sql', label:'SQL', mock:false},
];
/* SQL questions come from the SQL module (content/sql/interview/); its own Interview tab shares this progress */
IQ_DATA.push({topic:'sql', title:'SQL', q:SQL_INTERVIEW});
IQ_DATA.forEach((T, i)=>{ T.key = IQ_TOPICS[i].key; });
const IQ_BY = {}; IQ_DATA.forEach(T=> T.q.forEach(Q=>{ Q.topic = T.key; IQ_BY[Q.id] = Q; }));
const IQ_LEVELS = ['Junior', 'Mid-level', 'Senior'];
const IQ_RATES = [['good', 'I had it'], ['part', 'Partly'], ['miss', 'Missed it']];
const IQ_RATE = 'lr.iq.rate', IQ_ANS = 'lr.iq.ans';
const iq = {topic:'py', view:'list', id:null, lvl:'all', round:null, open:{}, fbBusy:null};
const iqJ = (k)=>{ try{ return JSON.parse(store.get(k) || '{}') || {}; }catch(e){ return {}; } };
const iqRate = id=> iqJ(IQ_RATE)[id] || null;
const iqAns = id=> iqJ(IQ_ANS)[id] || {};
function iqSet(k, id, fn){ const all = iqJ(k), cur = all[id] || {}; all[id] = fn(cur) || cur; store.set(k, JSON.stringify(all)); if(typeof Auth!=='undefined' && Auth.save) Auth.save(); }
const iqTopic = ()=> IQ_DATA.find(T=> T.key===iq.topic);
const iqMeta = key=> IQ_TOPICS.find(t=> t.key===key);
const iqList = ()=> iqTopic().q.filter(Q=> iq.lvl==='all' || Q.level===iq.lvl);
const IQ_ICON = {
  back:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>',
  next:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
  tick:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5L20 7"/></svg>',
  play:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg>',
  gear:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/></svg>',
};
/* what a `see` reference opens, in the learner's words */
const IQ_KIND = {lesson:'Lesson', dsa:'Simulation', i150:'Problem', problem:'Problem', build:'Build challenge', sql:'SQL lesson', sqlp:'SQL problem'};
/* question text may mark code with backticks */
const iqT = t=> esc(t).replace(/`([^`]+)`/g, '<code>$1</code>');
const iqKindName = (kind, id)=> kind==='sd' ? (SD_PROBLEMS[id] ? 'Design problem' : 'Concept lab') : IQ_KIND[kind] || '';

function renderInterview(){
  const box = $('#interview'); if(!box) return;
  cxStopTimer();
  const live = cxJ(CX_LIVE, null);
  const liveKey = live ? (IQ_TOPICS.find(t=> t.kind===live.kind) || {}).key : null;
  const via = cxVia();
  box.innerHTML = `<div class="cx iq">
    <div class="cx-bar"><div class="seg-tabs cx-tabs iq-tabs" role="tablist" aria-label="Interview topic">${IQ_TOPICS.map(t=> `<button type="button" role="tab" data-iqt="${t.key}" aria-selected="${iq.topic===t.key}"><span class="cx-tl">${esc(t.label)}</span><span class="cx-ts">${esc(t.short || t.label)}</span>${t.key===liveKey ? '<span class="sig" aria-label="(interview in progress)"></span>' : ''}</button>`).join('')}</div>
      <span class="spacer"></span>
      <button type="button" class="tn-st" id="iq-conn" title="Tony's model and settings">${tnStatusLine()}</button></div>
    <div class="cx-view" id="cx-view"></div></div>`;
  box.querySelectorAll('[data-iqt]').forEach(b=> b.onclick = ()=>{ iqGoTopic(b.dataset.iqt, iq.view==='mock' ? 'mock' : 'list'); });
  $('#iq-conn').onclick = ()=> cxOpenSettings();
  const v = $('#cx-view');
  if(iq.view==='mock' && iqMeta(iq.topic).mock!==false) return iqRenderMock(v);
  if(iq.view==='q' && IQ_BY[iq.id] && IQ_BY[iq.id].topic===iq.topic) return iqRenderQ(v, IQ_BY[iq.id]);
  iq.view = 'list'; iqRenderList(v);
}
function iqGoTopic(key, view){
  if(!iqMeta(key)) key = 'py';
  if(iq.topic!==key){ iq.topic = key; iq.lvl = 'all'; iq.round = null; cx.report = null; }
  iq.view = view==='mock' && iqMeta(key).mock===false ? 'list' : view || 'list'; iq.id = null;
  if(mode!=='interview') setMode('interview'); else { renderInterview(); routeSync(); }
  window.scrollTo(0, 0);
}
/* the page header with the Questions / Mock interview switch */
function iqHead(){
  const T = iqTopic(), n = T.q.length;
  return `<header class="cx-h iq-h"><p class="al-eye">Interview</p><h1>${esc(T.title)} interview questions</h1>
    <p>${n} questions from junior to senior level. Answer each one in your own words first, then compare. Every answer links to the part of this site that shows the idea running.</p></header>
    ${iqMeta(iq.topic).mock===false ? '' : `<div class="seg-tabs sm iq-sw" role="tablist" aria-label="How to practise"><button type="button" role="tab" data-iqv="list" aria-selected="${iq.view!=='mock'}">Questions</button><button type="button" role="tab" data-iqv="mock" aria-selected="${iq.view==='mock'}">Mock interview</button></div>`}`;
}
function iqWireHead(v){ v.querySelectorAll('[data-iqv]').forEach(b=> b.onclick = ()=> iqGoTopic(iq.topic, b.dataset.iqv)); }

/* ---------- the list of questions ---------- */
function iqStats(qs){
  const R = iqJ(IQ_RATE), done = qs.filter(Q=> R[Q.id]);
  return {done:done.length, good:done.filter(Q=> R[Q.id].r==='good').length, again:done.filter(Q=> R[Q.id].r!=='good').length};
}
function iqRenderList(v){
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
function iqStartRound(){
  const R = iqJ(IQ_RATE), rank = Q=>{ const r = R[Q.id]; return !r ? 1 : r.r==='miss' ? 0 : r.r==='part' ? 2 : 3; };
  const qs = iqList().map((Q, i)=> ({Q, i, k:rank(Q), at:(R[Q.id] || {}).at || 0})).sort((a, b)=> a.k - b.k || a.at - b.at || a.i - b.i).slice(0, 5).map(x=> x.Q.id);
  if(!qs.length) return;
  iq.round = {ids:qs, at:0};
  iqOpen(qs[0]);
}
function iqOpen(id){
  const Q = IQ_BY[id]; if(!Q) return;
  iq.topic = Q.topic; iq.id = id; iq.view = 'q';
  if(mode!=='interview') setMode('interview'); else { renderInterview(); routeSync(); }
  window.scrollTo(0, 0);
}

/* ---------- one question ---------- */
function iqSee(Q){
  return (Q.see || []).map(s=>{ const [kind, id] = s.split('/'), r = cxRef(kind, id); return r ? {kind, id, t:r.t, go:r.go} : null; }).filter(Boolean);
}
function iqRenderQ(v, Q){
  const T = iqTopic(), list = iq.round ? iq.round.ids : iqList().map(x=> x.id), at = list.indexOf(Q.id);
  const prev = at > 0 ? list[at - 1] : null, next = at >= 0 && at < list.length - 1 ? list[at + 1] : null;
  const A = iqAns(Q.id), R = iqRate(Q.id), open = !!iq.open[Q.id], see = iqSee(Q), via = cxVia();
  const ticks = A.ticks || [];
  const fb = A.fb, busy = iq.fbBusy===Q.id;
  v.innerHTML = `<div class="lr-subbar"><button type="button" class="lr-back" id="iq-back">${IQ_ICON.back}${iq.round ? 'End the round' : 'Questions'}</button>
      <span class="lr-crumb">${iq.round ? `Question ${at + 1} of ${list.length}` : `${esc(T.title)} · ${esc(Q.area)}`}</span><span class="spacer"></span>
      <div class="lr-pn"><button type="button" class="lr-pn-b" id="iq-prev" ${prev ? '' : 'disabled'} aria-label="Previous question">${IQ_ICON.back}</button><button type="button" class="lr-pn-b" id="iq-next" ${next || iq.round ? '' : 'disabled'} aria-label="${next || !iq.round ? 'Next question' : 'Finish the round'}"><span>${next || !iq.round ? 'Next' : 'Finish'}</span>${IQ_ICON.next}</button></div></div>
    <div class="cx-pad"><article class="iq-q">
      <p class="al-eye">${esc(Q.area)} · ${esc(Q.level)}</p>
      <h1 class="iq-ask">${iqT(Q.q)}</h1>
      ${Q.code ? `<pre class="iq-code"><code>${esc(Q.code.replace(/^\n+|\n+$/g, ''))}</code></pre>${Q.topic==='py' ? '<button type="button" class="btn sm iq-run" id="iq-run">Run it in the editor</button>' : Q.ds ? '<button type="button" class="btn sm iq-run" id="iq-run">Run it in the SQL Playground</button>' : ''}` : ''}
      <section class="iq-mine"><label class="iq-lab" for="iq-text">Your answer</label>
        <textarea id="iq-text" rows="5" placeholder="Answer as you would out loud: what it is, why, and an example. Then compare." spellcheck="true"></textarea>
        <div class="cx-acts iq-acts">${open ? '' : '<button type="button" class="btn-ink" id="iq-show">Compare with a strong answer</button>'}
          <button type="button" class="btn" id="iq-fb" ${busy ? 'disabled' : ''}>${busy ? 'Claude is reading your answer…' : via ? 'Get feedback from Claude' : 'Feedback from Claude (your own key)'}</button>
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
  const run = $('#iq-run'); if(run) run.onclick = Q.ds ? ()=> sqlTryCode(Q.ds, Q.code) : ()=>{ if(lang!=='py') setLang('py'); prOpenCode(Q.code.replace(/^\n+/, ''), 'Interview: ' + Q.area); };
  $('#iq-fb').onclick = ()=>{ if(!cxVia()) return cxOpenSettings(); iqFeedback(Q); };
  v.querySelectorAll('[data-pt]').forEach(b=> b.onclick = ()=>{ const i = +b.dataset.pt; const on = b.getAttribute('aria-pressed')!=='true'; b.setAttribute('aria-pressed', on);
    iqSet(IQ_ANS, Q.id, a=>{ const t = new Set(a.ticks || []); on ? t.add(i) : t.delete(i); a.ticks = [...t].sort((x, y)=> x - y); return a; }); });
  v.querySelectorAll('[data-rate]').forEach(b=> b.onclick = ()=>{ iqSet(IQ_RATE, Q.id, r=> Object.assign(r, {r:b.dataset.rate, at:Date.now()})); renderInterview(); });
  v.querySelectorAll('[data-see]').forEach(b=> b.onclick = ()=> see[+b.dataset.see].go());
}
function iqEndRound(){
  const ids = iq.round.ids, R = iqJ(IQ_RATE), c = k=> ids.filter(id=> R[id] && R[id].r===k).length;
  iq.round = null; iq.view = 'list'; iq.id = null; renderInterview(); routeSync();
  toast(`Round done: ${c('good')} had, ${c('part')} partly, ${c('miss')} missed${ids.some(id=> !R[id]) ? ', the rest not rated' : ''}.`);
}

/* ---------- Claude reads one written answer ---------- */
const IQ_VERDICTS = ['Interview ready', 'Good, with gaps', 'Needs work', 'Off track'];
function iqFbHtml(Q, fb, stale){
  const cls = {'Interview ready':'good', 'Good, with gaps':'mid', 'Needs work':'bad', 'Off track':'bad'}[fb.verdict] || 'none';
  return `<div class="ds-card iq-fbc" role="status"><div class="iq-fbh"><span class="ds-kick">Claude's feedback on your answer</span><em class="cx-vd ${cls}">${esc(fb.verdict)}</em></div>
    ${fb.covered.length ? `<p><b>You covered:</b> ${fb.covered.map(esc).join('; ')}.</p>` : ''}
    ${fb.missing.length ? `<p><b>Missing:</b> ${fb.missing.map(esc).join('; ')}.</p>` : ''}
    ${fb.wrong.length ? `<p><b>Not right:</b> ${fb.wrong.map(esc).join(' ')}</p>` : ''}
    <p><b>To make it stronger:</b> ${esc(fb.tip)}</p>
    <p class="cx-mini">Written by ${esc(cxModelName(fb.model || '') || 'Claude')} from the answer you typed${stale ? '. You have changed your answer since; ask again to check the new one' : ''}. It can be wrong; compare with the strong answer.</p></div>`;
}
async function iqFeedback(Q){
  const ta = $('#iq-text'), text = (ta ? ta.value : '').trim();
  if(text.length < 15){ toast('Write your answer first: a couple of sentences is enough.'); if(ta) ta.focus(); return; }
  if(iq.fbBusy) return;
  iqSet(IQ_ANS, Q.id, a=> Object.assign(a, {t:ta.value}));
  iq.fbBusy = Q.id; renderInterview();
  const schema = {type:'object', additionalProperties:false, required:['verdict', 'covered', 'missing', 'wrong', 'tip'], properties:{
    verdict:{type:'string', enum:IQ_VERDICTS},
    covered:{type:'array', items:{type:'string', enum:Q.points}},
    missing:{type:'array', items:{type:'string', enum:Q.points}},
    wrong:{type:'array', items:{type:'string'}},
    tip:{type:'string'},
  }};
  const sys = [{type:'text', text:`You are a fair senior interviewer at a software company, giving quick written feedback on one candidate answer from a practice question in Learners Room. Judge only what the candidate wrote. "covered" lists the listed points the answer really makes (paraphrase counts); "missing" lists the rest that matter for this question. "wrong" lists any statements in the answer that are incorrect, each as one short sentence that says what is wrong; leave it empty when nothing is wrong. "tip" is one or two sentences on the single change that would most improve the answer. Verdict: "Interview ready" when the answer is correct and makes the important points clearly, "Good, with gaps" when correct but missing something an interviewer would want, "Needs work" when thin or partly wrong, "Off track" when it misses the question or is mostly wrong.`},
    {type:'text', text:`Question (${Q.level}, ${Q.area}): ${Q.q}${Q.code ? '\nCode shown with the question:\n```\n' + Q.code.trim() + '\n```' : ''}\nReference answer (not shown to the candidate before they answered): ${Q.answer}\nPoints an interviewer listens for: ${Q.points.map(p=> '- ' + p).join('\n')}\nA weak answer that loses marks: ${Q.trap}`}];
  let fb = null, err = null;
  try{
    const msg = await cxCall({system:sys, messages:[{role:'user', content:'Candidate answer:\n' + text}], effort:'low', maxTokens:4000, format:{type:'json_schema', schema}});
    const note = cxStopNote(msg); if(note) throw new Error(note);
    const o = JSON.parse(cxText(msg));
    const ok = a=> Array.isArray(a) ? a.filter(p=> typeof p==='string') : [];
    fb = {verdict:IQ_VERDICTS.includes(o.verdict) ? o.verdict : 'Needs work', covered:ok(o.covered).filter(p=> Q.points.includes(p)), missing:ok(o.missing).filter(p=> Q.points.includes(p)), wrong:ok(o.wrong), tip:String(o.tip || ''), model:msg.model, at:Date.now(), of:text};
    iqSet(IQ_ANS, Q.id, a=> Object.assign(a, {fb}));
  }catch(e){ err = await cxErr(e); }
  iq.fbBusy = null;
  if(mode==='interview' && iq.view==='q' && iq.id===Q.id){
    renderInterview();
    const out = $('#iq-fbout');
    if(err && out) out.innerHTML = `<div class="cx-err" role="alert"><p>No feedback was written: ${esc(err.msg)}</p>${err.settings ? '<div><button type="button" class="btn sm" data-cxset="1">Open settings</button></div>' : ''}</div>`;
    if(out) out.querySelectorAll('[data-cxset]').forEach(b=> b.onclick = ()=> cxOpenSettings());
    if(out && fb) out.scrollIntoView({behavior: RM ? 'auto' : 'smooth', block:'nearest'});
  }
}

/* ---------- the mock interview: the Coach's interview room, kind set by the topic ---------- */
function iqRenderMock(v){
  const t = iqMeta(iq.topic), S = cx.ivSetup, L = cxIvLive();
  if(S.kind!==t.kind){ S.kind = t.kind; S.track = ''; S.sd = ''; if((S.kind==='python' || S.kind==='java') && S.level==='any') S.level = 'Medium'; }
  if(cx.report && cx.report.kind!==t.kind) cx.report = null;
  if(cx.report) return cxRenderReport(v, cx.report);
  if(L && L.kind===t.kind) return cxRenderRoom(v, L);
  v.innerHTML = `<div class="cx-pad"><div class="iq-in">${iqHead()}<div id="iq-mock"></div></div></div>`;
  iqWireHead(v);
  const box = $('#iq-mock');
  if(L){
    const lt = IQ_TOPICS.find(x=> x.kind===L.kind);
    box.innerHTML = `<section class="ds-card iq-busy"><span class="ds-kick">An interview is already running</span><p>Your ${esc(lt.label)} interview, <b>${esc(L.title)}</b>, is still open. Finish it or leave it before starting another.</p><div class="cx-acts"><button type="button" class="btn-ink sm" id="iq-golive">Back to that interview</button></div></section>`;
    $('#iq-golive').onclick = ()=> iqGoTopic(lt.key, 'mock');
    return;
  }
  cxRenderInterview(box);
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
    add('Interview', 'Interview questions for Python, Java, DSA and System Design', ()=> iqGoTopic(iq.topic, 'list'));
    IQ_TOPICS.filter(t=> t.mock!==false).forEach(t=> add(t.label + ' mock interview', 'Interview · a live interview with a scorecard', ()=> iqGoTopic(t.key, 'mock')));
    IQ_DATA.forEach(T=> T.q.forEach(Q=> add(Q.q, 'Interview · ' + T.title + ' · ' + Q.level, ()=>{ iq.round = null; iqOpen(Q.id); })));
  },
};
window.LR_IQ = { data: IQ_DATA, state: iq, open: iqOpen, topic: iqGoTopic, rate: id=> iqRate(id), answer: id=> iqAns(id) };
