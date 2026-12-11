/* 36-tony.js: Tony, the Learners Room engineering mentor, at #/tony (the old #/coach address opens it too).

   One conversation surface with six ways in, matching how students arrive:
     Teach me            a concept from the library: the plain idea, how it works, the live simulation, one check question
     Coding mentor       an Important 150 problem with the student's real code; runs it on the real judge, gives the
                         site's own hint ladder one step at a time, and the problem's known mistakes
     Interview me        the Interview page (#/interview), where Tony runs the mock interview
     Review my design    a playground challenge: the simulator's real test results, then a review of the design
     Test my knowledge   the site's own checked multiple-choice questions on a topic; misses become weak spots
     My learning plan    a week built from real progress and weak spots, added to My Plan only after "Add"
   Typing a question goes through 34-tony-brain.js: intent rules, then the library (33-tony-kb.js) and the site's own
   tools. No language model is used: every answer is the site's own text or a real tool result, and says which. */
import { LR_META } from './gen/meta.js';
import { $, esc, store } from './00-core.js';
import { lrHas, lrMaybe, lrMod, lrNeed, lrRetryShow, lrWith } from './00c-loader.js';
import { PAGES, mode, setMode } from './00d-modes.js';
import { pd, toast } from './00e-ui.js';
import { iqGoTopic, ivOpen } from './00f-late.js';
import { lrCanSee } from './07b-access.js';
import { chJSON, chKey, chP, coDone, dsDone, ivP, ivSolved, opSaved } from './07d-meta.js';
import { CX_ICON, cxInline, cxJ, cxMd, cxWireMd } from './07e-refs.js';
import { routeSync } from './16-router.js';
import { DS_ICON } from './20k-kit.js';
import { TK_KIND_NAME, tkCode, tkOf, tkOpen, tkSearch, tkWithText } from './33-tony-kb.js';
import { TB_RULES, tbComplexity, tbExcerpt, tbIntent, tbLibrary, tbOpen, tbQuizLog, tbQuizPick, tbQuizPool, tbQuizRight, tbWeak } from './34-tony-brain.js';

export const TN_CHATS = 'lr.tony.chats';
/* left over from the Coach and the on-device model, which are gone: an API key must not stay in the browser */
try{ ['lr.ai.key', 'lr.ai.model', 'lr.tony.cache', 'lr.tony.model', 'lr.tony.engine', 'lr.tony.eval', 'lr.tony.stats'].forEach(k=> localStorage.removeItem(k)); }catch(e){}
export const tn = {view:'chat', chat:null, busy:false, ctl:null, draft:'', from:null, runBusy:false};
export const TN_ICON = {
  book:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v15H5.5A1.5 1.5 0 0 0 4 20.5z"/><path d="M20 5.5A1.5 1.5 0 0 0 18.5 4H13v15h5.5a1.5 1.5 0 0 1 1.5 1.5z"/></svg>',
  code:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 8l-4 4 4 4M15 8l4 4-4 4M13.5 6l-3 12"/></svg>',
  mic:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3.5" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/></svg>',
  graph:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5.5" r="2"/><circle cx="5.5" cy="18" r="2"/><circle cx="18.5" cy="18" r="2"/><path d="M11 7.3l-4.5 8.9M13 7.3l4.5 8.9"/></svg>',
  brain:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4.5a3 3 0 0 0-3 3v.3A3 3 0 0 0 4.5 13 3 3 0 0 0 7 17.5a2.5 2.5 0 0 0 5 .5V6a1.5 1.5 0 0 0-3-1.5zM15 4.5a3 3 0 0 1 3 3v.3a3 3 0 0 1 1.5 5.2 3 3 0 0 1-2.5 4.5 2.5 2.5 0 0 1-5 .5"/></svg>',
  cal:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5.5" width="16" height="14" rx="2"/><path d="M4 10h16M9 3.5v4M15 3.5v4"/></svg>',
  hist:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3L4.5 9"/><path d="M4.5 4.5V9H9M12 8v4.5l3 2"/></svg>',
  play:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg>',
  go:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
};
export const TN_STARTS = [
  ['learn', 'book', 'Teach me', 'Understand a new concept'],
  ['code', 'code', 'Coding mentor', 'Let\'s solve a problem'],
  ['interview', 'mic', 'Interview me', 'Practise a real interview'],
  ['design', 'graph', 'Review my design', 'Build better architectures'],
  ['quiz', 'brain', 'Test my knowledge', 'Find my weak areas'],
  ['plan', 'cal', 'My learning plan', 'Prepare for my next role'],
];
export const tnFace = '<span class="tn-badge" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="5" y="7" width="14" height="11" rx="3.5"/><circle cx="9.5" cy="12.5" r="1.1"/><circle cx="14.5" cy="12.5" r="1.1"/><path d="M12 7V4.5"/></svg></span>';

/* ---------- conversations ---------- */
export const tnChats = ()=> cxJ(TN_CHATS, []);
export function tnSave(c){ const all = tnChats().filter(x=> x.id!==c.id); c.at = Date.now(); all.unshift(c); store.set(TN_CHATS, JSON.stringify(all.slice(0, 40))); }
export const tnNew = attach=> ({id:'t' + Date.now().toString(36), title:'', at:Date.now(), msgs:[], attach:attach || null, mode:''});
export function tnCur(){ if(!tn.chat) tn.chat = tnNew(); return tn.chat; }
export function tnSay(c, m){ c.msgs.push(Object.assign({role:'tony', at:Date.now()}, m)); if(c.msgs.some(x=> x.role==='user') || c.attach) tnSave(c); tnPaint(); }

/* ---------- the page ---------- */
/* Tony no longer brings every track with it (33-tony-kb.js builds its library ahead of time). The actions that read
   a track's own data (quiz questions, the plan, your Important 150 code, your designs) fetch those tracks first. */
export const TN_QUIZ_B = ['course', 'dsa', 'dsa-l', 'sd-c', 'ai-c', 'sql', 'ml', 'ml-l', 'interview'];   /* every question the site already grades (tbQuizPool), shown with iqT */
export const TN_NEEDS = {quiz:TN_QUIZ_B, learn:['course', 'dsa'], suggest:['course', 'dsa'], code:['i150', 'i150-p'], design:['build', 'ch'],
  attach:['i150', 'i150-p', 'build', 'ch'], plan:['course', 'dsa', 'i150', 'sd', 'plan'], interview:['interview']};
export const tnMissing = k=> (TN_NEEDS[k] || []).some(b=> !lrHas(b));
export const tnNeed = k=> Promise.all((TN_NEEDS[k] || []).filter(b=> !lrHas(b)).map(lrNeed));
export const tnLooking = ()=> tnPaint({status:'Looking it up in the library'});
export function tnWith(k, go){
  tnPaint({status:'Opening the lessons'});
  return tnNeed(k).then(go, e=>{ console.warn(e); tnPaint(); lrRetryShow(()=> tnWith(k, go)); });
}
export function renderTony(){
  const box = $('#coach'); if(!box) return;
  if(tn.view==='settings') return tnRenderSettings(box);
  const c = tnCur(), chats = tnChats();
  box.innerHTML = `<div class="cx tn">
    <div class="tn-head">${tnFace}<div class="tn-name"><b>Tony</b><span>Your engineering mentor</span></div><span class="spacer"></span>
      <button type="button" class="tn-ib" id="tn-hist" aria-label="Past conversations" aria-expanded="false" title="Past conversations"${chats.length ? '' : ' hidden'}>${TN_ICON.hist}</button>
      <button type="button" class="tn-ib" id="tn-new" aria-label="New conversation" title="New conversation"${c.msgs.length ? '' : ' hidden'}>${CX_ICON.plus}</button>
      <button type="button" class="tn-ib" id="tn-set" aria-label="Tony's data and privacy" title="Your data">${CX_ICON.gear}</button></div>
    <div class="tn-histp" id="tn-histp" hidden></div>
    <section class="tn-room" aria-label="Conversation with Tony">
      <div class="cx-log tn-log" id="cx-log" aria-live="polite"></div>
      <form class="cx-comp tn-comp" id="cx-comp">
        ${tnAttachChip(c)}
        <div class="cx-in tn-in"><textarea id="cx-text" rows="1" placeholder="Ask Tony anything about engineering…" aria-label="Message Tony"></textarea>
          <button type="submit" class="cx-send" id="cx-send" aria-label="Send">${CX_ICON.send}</button></div>
      </form></section></div>`;
  $('#tn-set').onclick = ()=> tnOpenSettings();
  $('#tn-new').onclick = ()=>{ tn.chat = tnNew(); renderTony(); $('#cx-text').focus(); };
  $('#tn-hist').onclick = ()=> tnHistory($('#tn-hist'));
  const un = $('#tn-unattach'); if(un) un.onclick = ()=>{ c.attach = null; renderTony(); };
  tnComposer();
  tnPaint();
}
export function tnAttachChip(c){
  const a = tnAtt(c.attach); if(!a) return '';
  return `<div class="cx-chips"><span class="cx-chip on">${DS_ICON.code}<span>Looking at <b>${esc(a.title)}</b>: ${esc(a.what)}</span><button type="button" class="cx-chip-x" id="tn-unattach" aria-label="Stop sharing this">${CX_ICON.x}</button></span></div>`;
}
export function tnAtt(a){
  if(!a) return null;
  /* titles from LR_META until the problem's or design's own bundle is here */
  if(a.kind==='i150'){ const t = typeof lrMaybe('i150').I150_BY!=='undefined' && lrMod('i150').I150_BY[a.id] ? lrMod('i150').I150_BY[a.id].title : LR_META.i150[a.id]; if(t) return {title:t, what:'your code and its test runs'}; }
  if(a.kind==='build'){ const t = typeof lrMaybe('build').CH_BY!=='undefined' && lrMod('build').CH_BY[a.id] ? lrMod('build').CH_BY[a.id].title : LR_META.titles.build[a.id]; if(t) return {title:t, what:'your design and the simulator\'s results'}; }
  const o = a.ref ? tkOpen(a.ref) : null; if(o) return {title:o.t, what:'this lesson'};
  return null;
}
export function tnHistory(btn){
  const p = $('#tn-histp'), open = p.hidden;
  p.hidden = !open; btn.setAttribute('aria-expanded', open);
  if(!open) return;
  p.innerHTML = `<ol class="cx-list">${tnChats().map(x=> `<li><button type="button" class="cx-li${tn.chat && x.id===tn.chat.id ? ' on' : ''}" data-chat="${esc(x.id)}"><b>${esc(x.title || 'Conversation')}</b><span>${esc(pd.fmt(pd.key(new Date(x.at)), {day:'numeric', month:'short'}))}</span></button><button type="button" class="cx-del" data-del="${esc(x.id)}" aria-label="Delete this conversation">${CX_ICON.x}</button></li>`).join('')}</ol>`;
  p.querySelectorAll('[data-chat]').forEach(b=> b.onclick = ()=>{ tn.chat = tnChats().find(x=> x.id===b.dataset.chat) || tnNew(); renderTony(); });
  p.querySelectorAll('[data-del]').forEach(b=> b.onclick = ()=>{ store.set(TN_CHATS, JSON.stringify(tnChats().filter(x=> x.id!==b.dataset.del))); if(tn.chat && tn.chat.id===b.dataset.del) tn.chat = null; renderTony(); });
}
export function tnComposer(){
  const ta = $('#cx-text'), form = $('#cx-comp');
  const grow = ()=>{ ta.style.height = 'auto'; ta.style.height = Math.min(200, ta.scrollHeight) + 'px'; };
  ta.value = tn.draft; grow();
  ta.oninput = ()=>{ tn.draft = ta.value; grow(); };
  ta.onkeydown = e=>{ if(e.key==='Enter' && !e.shiftKey && !e.isComposing){ e.preventDefault(); form.requestSubmit(); } };
  form.onsubmit = e=>{ e.preventDefault(); if(tn.busy){ if(tn.ctl) tn.ctl.abort(); return; } const t = ta.value.trim(); if(!t) return; tn.draft = ''; ta.value = ''; grow(); tnSend(t); };
  tnBusy();
}
export function tnBusy(){ const b = $('#cx-send'); if(!b) return; b.innerHTML = tn.busy ? CX_ICON.stop : CX_ICON.send; b.setAttribute('aria-label', tn.busy ? 'Stop' : 'Send'); b.classList.toggle('busy', tn.busy); }

/* ---------- drawing messages ---------- */
export const tnSrcChip = ref=>{ const o = tkOpen(ref); if(!o) return ''; const k = ref.split('/')[0]; return `<button type="button" class="tn-src" data-ref="${esc(ref)}"><span>${esc(TK_KIND_NAME[k] || 'Lesson')}</span>${esc(o.t)}${TN_ICON.go}</button>`; };
export function tnProv(m){
  if(m.prov==='library') return '<p class="tn-prov">From the Learners Room library</p>';
  if(m.prov==='tool') return `<p class="tn-prov tool">${esc(m.tool || 'Result')}</p>`;
  return '';
}
export function tnCard(m, i){
  const C = m.card; if(!C) return '';
  if(C.type==='library') return `<div class="tn-lib">${C.parts.map(p=> `<div class="tn-pass">${p.term ? `<b>${esc(p.title)}</b>` : ''}<p>${cxInline(p.text)}</p>${p.code ? `<div class="cx-code"><div class="cx-code-h"><span>${/java/.test(p.module.toLowerCase()) ? 'java' : 'python'}</span></div><pre>${esc(p.code.replace(/\n$/, ''))}</pre></div>` : ''}${p.term ? '' : tnSrcChip(p.ref)}</div>`).join('')}</div>`;
  if(C.type==='open') return `<div class="tn-srcs col">${C.items.map(x=> tnSrcChip(x.ref)).join('')}</div>`;
  if(C.type==='actions') return `<div class="tn-acts">${C.items.map((a, j)=> `<button type="button" class="${j===0 && !C.quiet ? 'btn-ink sm' : 'btn sm'}" data-act="${i}:${j}">${esc(a.label)}</button>`).join('')}</div>`;
  if(C.type==='quiz') return tnQuizHtml(m, i);
  if(C.type==='run') return `<div class="tn-run ${C.ok ? 'good' : 'bad'}"><b>${esc(C.line)}</b>${C.bad && C.bad.length ? `<ul>${C.bad.map(b=> `<li>Test ${b.i + 1}: input <code>${esc(b.input)}</code>, expected <code>${esc(b.expect)}</code>, ${b.err ? 'error <code>' + esc(b.err) + '</code>' : 'got <code>' + esc(b.got) + '</code>'}</li>`).join('')}</ul>` : ''}</div>`;
  if(C.type==='design') return `<ul class="tn-checks">${C.checks.map(x=> `<li class="${x.pass ? 'good' : 'bad'}"><b>${x.pass ? 'Pass' : 'Fail'}</b> ${esc(x.label)} <span>${esc(x.measured)} · needs ${esc(x.target)}</span></li>`).join('')}</ul>`;
  if(C.type==='plan') return tnPlanHtml(m, i);
  if(C.type==='pick') return `<div class="tn-pick">${C.items.map((x, j)=> `<button type="button" class="tn-pk" data-pick="${i}:${j}"><b>${esc(x.title)}</b><span>${esc(x.sub)}</span></button>`).join('')}</div>`;
  return '';
}
export function tnMsgHtml(m, i){
  if(m.role==='user') return `<div class="cx-m me"><div class="cx-b">${esc(m.text).replace(/\n/g, '<br>')}</div></div>`;
  const srcs = m.used && m.used.length ? `<div class="tn-srcs">${[...new Set(m.used)].map(tnSrcChip).join('')}</div>` : '';
  return `<div class="cx-m ai">${tnFace}<div class="cx-b md">${tnProv(m)}${m.text ? cxMd(m.text).replace(/<button type="button" class="cx-ref"( data-ref="[^"]+">)(\d{1,2})</g, '<button type="button" class="cx-ref tn-cite" title="Open the source"$1$2<') : ''}${tnCard(m, i)}${srcs}${m.note ? `<p class="cx-note">${esc(m.note)}</p>` : ''}</div></div>`;
}
export function tnWelcome(){
  return `<div class="tn-hello"><div class="tn-orb" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
    <h1>Hey, I'm Tony.</h1><p>Your personal engineering mentor. Let's learn, build and prepare for your next interview.</p>
    <div class="tn-grid">${TN_STARTS.map(([k, ic, t, s])=> `<button type="button" class="tn-card" data-start="${k}">${TN_ICON[ic]}<b>${t}</b><span>${s}</span></button>`).join('')}</div></div>`;
}
export function tnPaint(pending){
  const log = $('#cx-log'); if(!log || mode!=='tony') return;
  const c = tnCur();
  if(c.msgs.some(m=> m.card && m.card.type==='quiz') && tnMissing('quiz') && !tnPaint.wait){ tnPaint.wait = 1; return tnNeed('quiz').then(()=>{ tnPaint.wait = 0; tnPaint(pending); }, ()=>{ tnPaint.wait = 0; }); }
  const nb = $('#tn-new'), hb = $('#tn-hist'); if(nb) nb.hidden = !c.msgs.length; if(hb) hb.hidden = !tnChats().length;
  let html = c.msgs.length ? c.msgs.map(tnMsgHtml).join('') : tnWelcome();
  if(pending!=null) html += `<div class="cx-m ai live">${tnFace}<div class="cx-b md">${pending.prov ? tnProv(pending) : ''}${pending.text ? cxMd(pending.text) : `<span class="cx-think" aria-label="Thinking"><i></i><i></i><i></i></span>${pending.status ? `<span class="tn-load">${esc(pending.status)}</span>` : ''}`}</div></div>`;
  const stick = log.scrollHeight - log.scrollTop - log.clientHeight < 80;
  log.innerHTML = html;
  cxWireMd(log);
  log.querySelectorAll('.tn-src').forEach(b=> b.onclick = ()=>{ const o = tkOpen(b.dataset.ref); if(o) o.go(); });
  log.querySelectorAll('[data-start]').forEach(b=> b.onclick = ()=> tnStart(b.dataset.start));
  log.querySelectorAll('[data-act]').forEach(b=> b.onclick = ()=>{ const [i, j] = b.dataset.act.split(':').map(Number), a = c.msgs[i].card.items[j]; tnAct(a); });
  log.querySelectorAll('[data-pick]').forEach(b=> b.onclick = ()=>{ const [i, j] = b.dataset.pick.split(':').map(Number), x = c.msgs[i].card.items[j]; tnAct(x.act); });
  tnWireQuiz(log, c); tnWirePlan(log, c);
  if(stick || pending) log.scrollTop = log.scrollHeight;
}
/* actions are plain data so conversations can be saved and redrawn: {do, ...} */
export function tnAct(a){
  if(!a) return;
  if(a.do==='ref'){ const o = tkOpen(a.ref); if(o) o.go(); }
  else if(a.do==='send') tnSend(a.text);
  else if(a.do==='settings') tnOpenSettings();
  else if(a.do==='interview') lrWith('interview', ()=>{ if(a.topic) lrMod('interview').iq.topic = a.topic; setMode('interview'); iqGoTopic(lrMod('interview').iq.topic, 'mock'); });
  else if(a.do==='attach'){ const c = tnCur(); c.attach = {kind:a.kind, id:a.id}; c.mode = a.kind==='i150' ? 'code' : 'design'; renderTony(); tnAfterAttach(c); }
  else if(a.do==='run') tnRun();
  else if(a.do==='hint') tnHint();
  else if(a.do==='optimal') lrWith('i150', ()=>{ if(lrMod('i150').I150_BY[a.id]) ivOpen(a.id, 'optimal'); });
  else if(a.do==='quiz') tnQuiz(a.topic || '');
  else if(a.do==='teach') tnTeach(a.topic);
  else if(a.do==='plan') tnPlan();
  else if(a.do==='mistakes') tnMistakes();
  else if(a.do==='aim') tnAim();
}

/* ---------- the six ways in ---------- */
export function tnStart(k){
  const c = tnCur(); c.mode = k;
  if(k==='learn') return tnLearnStart(c);
  if(k==='code') return tnCodeStart(c);
  if(k==='design') return tnDesignStart(c);
  if(k==='quiz' && tnMissing('suggest')) return tnWith('suggest', ()=> tnStart(k));
  if(k==='quiz') return tnSay(c, {text:'Which topic should I test you on? Pick one, or type any topic.', card:{type:'actions', quiet:1, items:tnTopicSuggest().map(t=> ({label:t, do:'quiz', topic:t})).concat([{label:'Anything I have studied', do:'quiz', topic:''}])}});
  if(k==='plan') return tnPlan();
  if(k==='interview' && tnMissing('interview')) return tnWith('interview', ()=> tnStart(k));
  if(k==='interview') return tnSay(c, {text:'Interviews run on the Interview page: pick a topic, then **Mock interview**. I play the interviewer there, one question at a time, and keep the feedback for the end.', card:{type:'actions', items:lrMod('interview').IQ_TOPICS.map(t=> ({label:t.label + ' interview', do:'interview', topic:t.key}))}});
}
/* topics this learner has touched, for suggestions; falls back to the first lessons */
export function tnTopicSuggest(){
  const out = [], seen = new Set(), add = t=>{ if(t && !seen.has(t) && out.length < 4){ seen.add(t); out.push(t); } };
  tbWeak().forEach(w=>{ const o = tkOpen(w.ref); if(o) add(o.t); });
  lrMod('dsa').DS_ORDER.filter(dsDone).slice(-3).reverse().forEach(id=> add(lrMod('dsa').DS_LES[id].title));
  ['py', 'java'].forEach(lg=>{ const d = lrMod('course').coAll(lg).filter(x=> coDone(x.l.id)).slice(-1)[0]; if(d) add(d.l.name || d.l.title); });
  ['Big-O', 'Hash tables', 'Recursion', 'Python lists'].forEach(add);
  return out;
}
export function tnLearnStart(c){
  if(tnMissing('learn')) return tnWith('learn', ()=> tnLearnStart(c));
  const next = [];
  const dn = lrMod('dsa').DS_ORDER.find(id=> !dsDone(id) && lrCanSee('dsa', id)); if(dn) next.push(lrMod('dsa').DS_LES[dn].title);
  ['py', 'java'].forEach(lg=>{ const n = lrMod('course').coAll(lg).find(x=> !coDone(x.l.id)); if(n) next.push(n.l.name || n.l.title); });
  tnSay(c, {text:'What would you like to understand? Name any concept, or start where you left off.', card:{type:'actions', quiet:1, items:next.concat(['Hash tables', 'Load balancing']).slice(0, 5).map(t=> ({label:t, do:'teach', topic:t}))}});
}
/* teach: the library's own explanation, the simulation, a check question */
export async function tnTeach(topic){
  if(tnMissing('quiz')) return tnWith('quiz', ()=> tnTeach(topic));
  const c = tnCur();
  c.msgs.push({role:'user', text:'Teach me: ' + topic}); if(!c.title) c.title = 'Learn ' + topic;
  const hits = tkSearch(topic, {k:6, spoilers:false, kinds:['dsa', 'lesson', 'sd', 'track']});
  if(!hits.length){ tnSay(c, {prov:'library', text:'I could not find **' + topic + '** in the Learners Room library. Try another name for it, or ask me a question about it.'}); return; }
  const main = hits[0].doc, passes = tkOf(main.ref).filter(d=> !d.spoiler);
  const idea = passes.find(d=> d.sec==='idea') || main, how = passes.find(d=> d.sec==='how');
  const acts = [{label: main.kind==='dsa' ? 'Watch the simulation' : main.kind==='sd' ? 'Open the lab' : 'Open the lesson', do:'ref', ref:main.ref}];
  if(tbQuizPick(main.title, 1).length) acts.push({label:'Check my understanding', do:'quiz', topic:main.title});
  /* the passages' text may still be on its way (33-tony-kb.js tkWithText) */
  const parts = await tkWithText(()=> [{ref:main.ref, title:main.title, module:main.module, text:tbExcerpt(idea, 700), code:main.kind==='lesson' ? tkCode(main) : ''}].concat(how ? [{ref:main.ref, title:main.title, module:main.module, text:tbExcerpt(how, 700), term:false}] : []), tnLooking);
  tnSay(c, {prov:'library', card:{type:'library', parts}});
  tnSay(c, {card:{type:'actions', items:acts}});
}
/* coding mentor */
export function tnCodeStart(c){
  if(tnMissing('code')) return tnWith('code', ()=> tnCodeStart(c));
  const recent = lrMod('i150').I150.map(p=> ({p, s:ivP(p.id)})).filter(x=> (x.s.tries || x.s.code) && lrCanSee('i150', x.p.id)).sort((a, b)=> (b.s.last || 0) - (a.s.last || 0)).slice(0, 4);
  if(!recent.length) return tnSay(c, {text:'Open a problem in the **Important 150** and press **Ask Tony** on it, and I will see your code and your test runs. Or pick one to start with:', card:{type:'pick', items:lrMod('i150').I150.filter(p=> p.level==='Easy' && lrCanSee('i150', p.id)).slice(0, 4).map(p=> ({title:p.title, sub:'Easy · ' + p.pattern, act:{do:'attach', kind:'i150', id:p.id}}))}});
  tnSay(c, {text:'Which problem are we working on?', card:{type:'pick', items:recent.map(x=> ({title:x.p.title, sub:`${x.p.level} · ${x.s.solved ? 'solved' : x.s.tries ? x.s.tries + ' submissions' : 'started'}`, act:{do:'attach', kind:'i150', id:x.p.id}}))}});
}
export function tnDesignStart(c){
  if(tnMissing('design')) return tnWith('design', ()=> tnDesignStart(c));
  const mine = lrMod('build').CH_DATA.map(C=> ({C, p:chP(C.id), d:chJSON(chKey(C.id, 'd'), null)})).filter(x=> x.d && x.d.nodes && x.d.nodes.length > 1 && lrCanSee('build', x.C.id)).sort((a, b)=> (b.p.runs || 0) - (a.p.runs || 0)).slice(0, 4);
  if(!mine.length) return tnSay(c, {text:'I review designs you build in the **Architecture Playground**: the simulator runs them under real traffic and failures, and I read its results. You have no saved design yet. Start a challenge, then press **Ask Tony** on it.', card:{type:'actions', items:lrMod('build').CH_DATA.filter(C=> lrCanSee('build', C.id)).slice(0, 2).map(C=> ({label:C.title, do:'ref', ref:'build/' + C.id}))}});
  tnSay(c, {text:'Which design should I review?', card:{type:'pick', items:mine.map(x=> ({title:x.C.title, sub:`${x.d.nodes.length} parts · ${x.p.solved ? 'passed' : x.p.runs ? 'best ' + (x.p.best || 0) + '/' + (x.p.total || '?') + ' tests' : 'not run yet'}`, act:{do:'attach', kind:'build', id:x.C.id}}))}});
}
export const tnClip = (v, n)=> String(v==null ? '' : v).slice(0, n);
export function tnFailOf(r){ return {code:tnClip(r.code, 8000), lang:r.lang==='java' ? 'java' : 'py', input:tnClip(r.input, 400), expected:tnClip(r.expected, 400), actual:tnClip(r.actual, 400), error:tnClip(r.error, 300), step:tnClip(r.step, 200)}; }
export function tnAfterAttach(c){
  if(tnMissing('attach')) return tnWith('attach', ()=> tnAfterAttach(c));
  if(c.attach.kind==='i150'){
    const p = lrMod('i150').I150_BY[c.attach.id];
    tnSay(c, {text:`I can see **${p.title}**, your current code and your test runs. What do you need?`, card:{type:'actions', quiet:1, items:[{label:'Run my code on the tests', do:'run'}, {label:'Give me one hint', do:'hint'}, {label:'Common mistakes here', do:'mistakes'}, {label:'What complexity to aim for', do:'aim'}, {label:'Open the problem', do:'ref', ref:'i150/' + p.id}]}});
  } else if(c.attach.kind==='build') tnDesignReview(c);
}
/* the real judge, on the learner's saved code */
export async function tnRun(){
  if(tnMissing('code')) return tnWith('code', ()=> tnRun());
  const c = tnCur(); if(!c.attach || c.attach.kind!=='i150' || tn.runBusy) return;
  const p = lrMod('i150').I150_BY[c.attach.id], lg = store.get('lr.i150.lang')==='java' ? 'java' : 'py';
  if(lg==='java') return tnSay(c, {text:'Your current answer is in Java. Java does not run in the browser on this site, so only Python answers can be checked against the tests. I can still review the code.'});
  tn.runBusy = true; c.msgs.push({role:'user', text:'Run my code on the tests.'}); tnPaint({status: lrMod('i150').ivJ.w ? 'Running your code…' : 'Starting Python in your browser (about 12 MB the first time)…'});
  let r; try{ r = await lrMod('i150').ivJudge(p, lrMod('i150').ivCode(p, 'py'), p.tests); }catch(e){ r = {fail:e.message, results:[]}; }
  tn.runBusy = false;
  const res = r.results || [], passed = res.filter(x=> x.ok).length;
  const line = r.fail ? 'Could not run: ' + r.fail : r.load ? 'Your code did not load: ' + r.load : r.limit!=null ? `Test ${r.limit + 1} ran past the time limit and was stopped` : `${passed} of ${p.tests.length} tests pass`;
  const bad = res.filter(x=> !x.ok).slice(0, 2).map(x=> ({i:x.i, input:lrMod('i150').ivJson(lrMod('i150').ivSplit(p.tests[x.i])[0]), expect:x.expect, got:x.got, err:x.err}));
  c.lastRun = {at:Date.now(), line, bad};
  tnSay(c, {prov:'tool', tool:'Run on the site\'s judge, in your browser', card:{type:'run', ok:!r.fail && !r.load && r.limit==null && passed===p.tests.length, line, bad}});
  if(bad.length || r.load) tnSay(c, {card:{type:'actions', quiet:1, items:[{label:'Common mistakes here', do:'mistakes'}, {label:'Give me one hint', do:'hint'}]}});
}
/* the problem's own list of known mistakes: the usual reasons a submission fails */
export function tnMistakes(typed){
  if(tnMissing('code')) return tnWith('code', ()=> tnMistakes(typed));
  const c = tnCur(); if(!c.attach || c.attach.kind!=='i150') return;
  const p = lrMod('i150').I150_BY[c.attach.id]; if(!typed) c.msgs.push({role:'user', text:'What are the common mistakes here?'});
  tnSay(c, {prov:'library', text:`The usual reasons an answer to **${p.title}** fails:\n\n${p.mistakes.map(m=> '- ' + m).join('\n')}\n\nCheck your code against each one, starting with the failing input.`, card:{type:'actions', quiet:1, items:[{label:'Give me one hint', do:'hint'}, {label:'Run my code', do:'run'}]}});
}
export function tnAim(typed){
  if(tnMissing('code')) return tnWith('code', ()=> tnAim(typed));
  const c = tnCur(); if(!c.attach || c.attach.kind!=='i150') return;
  const p = lrMod('i150').I150_BY[c.attach.id]; if(!typed) c.msgs.push({role:'user', text:'What complexity should I aim for?'});
  tnSay(c, {prov:'library', text:`Aim for **${p.time}** time and **${p.space}** extra space. A first attempt usually looks like this: ${p.natural}`, card:{type:'actions', quiet:1, items:[{label:'Give me one hint', do:'hint'}, {label:'Watch the idea run', do:'ref', ref:'dsa/' + p.lesson}].filter(x=> x.do!=='ref' || (p.lesson && tkOpen('dsa/' + p.lesson)))}});
}
/* the problem page's own hint ladder (ivRungs), one rung at a time, on the same counter as the page: a hint taken
   here is shown there too, and the other way round (LR2-FUNC-004) */
export function tnHint(typed){
  if(tnMissing('code')) return tnWith('code', ()=> tnHint(typed));
  const c = tnCur(); if(!c.attach || c.attach.kind!=='i150') return;
  const p = lrMod('i150').I150_BY[c.attach.id], R = lrMod('i150').ivRungs(p), n = Math.min(ivP(p.id).stuck || 0, R.length);
  if(!typed) c.msgs.push({role:'user', text:'Give me one hint.'});
  const sol = {label:'See the full solution', do:'optimal', id:p.id};
  if(n >= R.length) return tnSay(c, {text:`You have seen all ${R.length} hints. The full solution is in **Understand Optimal** on the problem page: the idea, a live run, the code and what it costs.`, card:{type:'actions', quiet:1, items:[sol, {label:'Common mistakes here', do:'mistakes'}]}});
  const r = R[n]; lrMod('i150').ivSave(p.id, s=>{ s.stuck = n + 1; });
  const text = `Hint ${n + 1} of ${R.length}${/^Hint \d/.test(r.k) ? '' : ' (' + r.k.toLowerCase() + ')'}: ${r.t}` + (r.steps ? '\n\n' + r.steps.map((x, i)=> `${i + 1}. ${x}`).join('\n') : '');
  const more = n + 1 < R.length ? [{label:'Next hint', do:'hint'}, {label:'Run my code', do:'run'}] : [sol, {label:'Run my code', do:'run'}];
  if(r.les && tkOpen('dsa/' + r.les.id)) more.push({label:'Watch it in the lesson', do:'ref', ref:'dsa/' + r.les.id});
  tnSay(c, {prov:'library', text, card:{type:'actions', quiet:1, items:more}});
}
/* "just give me the solution": the site keeps it in one place, Understand Optimal, which opens once the problem is
   solved or every hint has been taken; Tony points there instead of repeating the mistakes list */
export function tnSolution(){
  if(tnMissing('code')) return tnWith('code', ()=> tnSolution());
  const c = tnCur(); if(!c.attach || c.attach.kind!=='i150') return;
  const p = lrMod('i150').I150_BY[c.attach.id], R = lrMod('i150').ivRungs(p), n = Math.min(ivP(p.id).stuck || 0, R.length), open = lrMod('i150').ivCanSee(p);
  tnSay(c, {text:open ? `The full solution to **${p.title}** is in **Understand Optimal**: the idea, a live run, the code and what it costs.`
    : `The full solution to **${p.title}** is in **Understand Optimal** on the problem page. It opens once you solve the problem or take every hint (${n} of ${R.length} so far). The next hint is one step closer.`,
    card:{type:'actions', quiet:1, items:[{label:open ? 'Open Understand Optimal' : 'Open the problem at Understand Optimal', do:'optimal', id:p.id}].concat(n < R.length ? [{label:'Give me the next hint', do:'hint'}] : [])}});
}
export function tnDesignReview(c){
  if(tnMissing('design')) return tnWith('design', ()=> tnDesignReview(c));
  const {C, D, E} = lrMod('build').cxDesignEval(c.attach.id); if(!C) return;
  if(!E) return tnSay(c, {text:`Your design for **${C.title}** has nothing beyond Users yet. Build it in the playground, then ask me again.`, card:{type:'actions', items:[{label:'Open the challenge', do:'ref', ref:'build/' + C.id}]}});
  tnSay(c, {prov:'tool', tool:`The simulator ran your design: ${E.passed} of ${E.total} tests pass`, card:{type:'design', checks:E.checks.map(x=> ({pass:x.pass, label:x.label, measured:lrMod('build').chFmt(x.metric, x.measured), target:lrMod('build').chFmtTarget(x)}))}});
  const cs = (C.concepts || []).map(id=> 'sd/' + id).filter(r=> tkOpen(r)).slice(0, 3);
  tnSay(c, {text:E.passed < E.total ? `Start with the first failing test, **${E.checks.find(x=> !x.pass).label}**: change one part, run it again in the playground, and watch the number move.${cs.length ? ' These lessons explain what it tests:' : ''}` : `Every test passes. Try the failure scenarios in the playground next, and compare with the reference design there.${cs.length ? ' The ideas it tests:' : ''}`,
    card:{type:'actions', quiet:1, items:[{label:'Open the challenge', do:'ref', ref:'build/' + C.id}].concat(cs.map(r=> ({label:tkOpen(r).t, do:'ref', ref:r})))}});
}

/* ---------- typed messages ---------- */
export async function tnSend(text){
  const c = tnCur();
  if(!c.title) c.title = text.length > 60 ? text.slice(0, 57).replace(/\s+\S*$/, '') + '…' : text;
  c.msgs.push({role:'user', text}); tnSave(c); tnPaint();
  const intent = tbIntent(text, {attach:c.attach});
  if(intent==='quiz') return tnQuiz(text.replace(TB_RULES.find(r=> r[0]==='quiz')[1], '').replace(/\b(on|about|in)\b/gi, ' ').trim(), true);
  if(intent==='plan') return tnPlan(true);
  if(intent==='interview') return tnStart('interview');
  if(intent==='open'){ const o = tbOpen(text); return tnSay(c, o ? {prov:'library', text:'Here is what I found:', card:{type:'open', items:o.items}} : {text:'I could not find that on the site. Try another name for it.'}); }
  if(c.attach && c.attach.kind==='i150' && intent==='solution') return tnSolution();
  if(c.attach && c.attach.kind==='i150' && intent==='hint') return tnHint(true);
  if(c.attach && c.attach.kind==='i150' && intent==='complexity') return tnAim(true);
  if(c.attach && c.attach.kind==='i150' && (intent==='review-code' || /\b(fail|fails|failing|wrong|bug|error|broken|why)\b/i.test(text))) return tnMistakes(true);
  if(c.attach && c.attach.kind==='build' && (intent==='review-design' || /\b(fail|wrong|review|bottleneck|why)\b/i.test(text))) return tnDesignReview(c);
  if(intent==='complexity' && !c.attach){ const a = await tkWithText(()=> tbComplexity(text), tnLooking); if(a) return tnLibraryAnswer(c, text, a); }
  if(intent==='review-code' && !c.attach) return tnCodeStart(c);
  if(intent==='review-design' && !c.attach) return tnDesignStart(c);
  const a = await tkWithText(()=> tbLibrary(text), tnLooking);
  if(a.kind==='library') return tnLibraryAnswer(c, text, a);
  if(a.kind==='unsure' && a.near.length) return tnSay(c, {text:'I am not sure the Learners Room library answers exactly that, so I will not quote an answer. These look closest:', card:{type:'open', items:a.near}});
  if(!a.near.length && tnMissing('suggest')) await tnNeed('suggest');
  if(a.off) return tnSay(c, {text:'That is outside what I can help with: I answer questions about what Learners Room teaches. Pick a topic, or ask me about one:', card:{type:'actions', quiet:1, items:tnTopicSuggest().map(t=> ({label:t, do:'teach', topic:t}))}});
  /* not covered (LR2-FUNC-003): say so, quote nothing, and offer the nearest things the site does have */
  if(a.near.length) return tnSay(c, {text:'I did not find that in the Learners Room library, so I will not guess at an answer. The nearest things the site has:', card:{type:'open', items:a.near}});
  return tnSay(c, {text:'I did not find that in the Learners Room library. Try other words for it, or pick a topic:', card:{type:'actions', quiet:1, items:tnTopicSuggest().map(t=> ({label:t, do:'teach', topic:t}))}});
}
export function tnLibraryAnswer(c, q, a){
  tnSay(c, {prov:'library', card:{type:'library', parts:a.parts}});
}
export function tnQuiz(topic, typed){
  if(tnMissing('quiz')) return tnWith('quiz', ()=> tnQuiz(topic, typed));
  const c = tnCur(); c.mode = 'quiz';
  if(!typed) c.msgs.push({role:'user', text:'Test my knowledge' + (topic ? ': ' + topic : '')});
  const qs = tbQuizPick(topic, 5);
  if(!qs.length) return tnSay(c, {text:`I have no checked questions on **${topic}** yet. Try a nearby topic, like one of these:`, card:{type:'actions', quiet:1, items:tnTopicSuggest().map(t=> ({label:t, do:'quiz', topic:t}))}});
  tnSay(c, {prov:'library', text:`${qs.length} questions${topic ? ' on ' + topic : ''}, from the lessons' own checks. Answer each one; I keep score.`, card:{type:'quiz', qs:qs.map(x=> x.id), at:0, picks:{}}});
}
export const tnQ = id=> tbQuizPool().find(x=> x.id===id);
export function tnQuizHtml(m, i){
  const C = m.card, done = Object.keys(C.picks).length===C.qs.length;
  const body = C.qs.map((id, j)=>{
    const x = tnQ(id); if(!x) return '';
    const pick = C.picks[j], right = tbQuizRight(x), why = Array.isArray(x.why) ? x.why[pick!=null ? pick : right] : x.why;
    return `<li class="tn-q"><p>${lrMod('interview').iqT(x.q)}</p>${x.code ? `<pre class="tn-qc">${esc(x.code)}</pre>` : ''}<div class="tn-opts">${x.opts.map((o, k)=> `<button type="button" class="tn-opt${pick!=null ? (k===right ? ' right' : k===pick ? ' wrong' : '') : ''}" data-q="${i}:${j}:${k}" ${pick!=null ? 'disabled' : ''}>${lrMod('interview').iqT(String(o))}</button>`).join('')}</div>
      ${pick!=null ? `<p class="tn-why ${pick===right ? 'good' : 'bad'}">${pick===right ? 'Right.' : 'Not quite.'} ${lrMod('interview').iqT(String(why || '').replace(/^(Right|Not quite)\.\s*/, ''))} ${tnSrcChip(x.ref)}</p>` : ''}</li>`;
  }).join('');
  const score = C.qs.filter((id, j)=> C.picks[j]===tbQuizRight(tnQ(id))).length;
  return `<ol class="tn-quiz">${body}</ol>${done ? `<p class="tn-score"><b>${score} of ${C.qs.length}</b> right.${score < C.qs.length ? ' The lessons behind the misses are now your weak spots; your learning plan will bring them back.' : ''}</p>` : ''}`;
}
export function tnWireQuiz(log, c){
  log.querySelectorAll('[data-q]').forEach(b=> b.onclick = ()=>{
    const [i, j, k] = b.dataset.q.split(':').map(Number), C = c.msgs[i].card; if(C.picks[j]!=null) return;
    C.picks[j] = k; const x = tnQ(C.qs[j]); tbQuizLog(x, k===tbQuizRight(x)); tnSave(c); tnPaint();
  });
}

/* ---------- My learning plan ---------- */
/* a week of real content: weak spots first, then the next unfinished lessons in the learner's plan topics, then
   practice that matches; minutes per day from My Plan. Nothing changes until the learner presses Add. */
export function tnPlanBuild(){
  const mins = lrMod('plan').PL ? lrMod('plan').PL.mins : 45, days = Array.from({length:14}, (_, i)=> pd.add(pd.today(), i)).filter(d=> !lrMod('plan').PL || lrMod('plan').plIsStudy(lrMod('plan').PL, d)).slice(0, 7);
  const topics = lrMod('plan').PL ? lrMod('plan').PL.topics : ['py', 'dsa'], items = [], have = new Set(), why = {};
  const push = (kind, ref, reason)=>{ const k = kind + '/' + ref; if(have.has(k) || !lrMod('plan').cxTaskOf({kind, ref}) || !lrCanSee(kind, ref)) return; have.add(k); items.push({kind, ref}); why[k] = reason; };
  tbWeak().slice(0, 3).forEach(w=>{ const [k, id] = w.ref.split('/'); push(k, id, `You missed ${w.w} of ${w.n} questions on it in Test my knowledge.`); });
  if(topics.includes('dsa')){
    lrMod('dsa').DS_ORDER.filter(id=> !dsDone(id)).slice(0, 3).forEach(id=> push('dsa', id, 'Next in the DSA course.'));
    const tried = lrMod('i150').I150.filter(p=> !ivSolved(p.id) && ivP(p.id).tries).slice(0, 2); tried.forEach(p=> push('i150', p.id, `You tried it ${ivP(p.id).tries} times; finish it.`));
    const easy = lrMod('i150').I150.find(p=> !ivSolved(p.id) && !ivP(p.id).tries && lrMod('dsa').DS_LES[p.lesson] && dsDone(p.lesson)); if(easy) push('i150', easy.id, `Practises ${lrMod('dsa').DS_LES[easy.lesson].title}, which you finished.`);
  }
  ['py', 'java'].filter(lg=> topics.includes(lg)).forEach(lg=> lrMod('course').coAll(lg).filter(x=> !coDone(x.l.id)).slice(0, 3).forEach(x=> push('lesson', x.l.id, `Next in the ${lg==='py' ? 'Python' : 'Java'} course.`)));
  if(topics.includes('sd')) Object.keys(lrMod('sd').SD_CONCEPTS).filter(id=> !(lrMod('sd').OPS[id] && opSaved(id).done)).slice(0, 2).forEach(id=> push('sd', id, 'Next System Design concept lab.'));
  /* lay them on days by minutes */
  const plan = []; let d = 0, left = mins;
  items.forEach(x=>{ const t = lrMod('plan').cxTaskOf(x); if(!t || d >= days.length) return; if(t.mins > left && left < mins){ d++; left = mins; } if(d >= days.length) return; plan.push({day:pd.fmt(days[d]), kind:x.kind, ref:x.ref, why:why[x.kind + '/' + x.ref], mins:t.mins}); left -= t.mins; });
  return {at:Date.now(), mins, tasks:plan};
}
export function tnPlan(typed){
  if(tnMissing('plan')) return tnWith('plan', ()=> tnPlan(typed));
  const c = tnCur(); c.mode = 'plan'; if(!typed) c.msgs.push({role:'user', text:'Make my learning plan.'});
  const P = tnPlanBuild();
  if(!P.tasks.length) return tnSay(c, {text:'I could not find unfinished content in your plan topics. Set your topics in My Plan, then ask again.', card:{type:'actions', items:[{label:'Open My Plan', do:'send', text:'open my plan'}]}});
  tnSay(c, {prov:'tool', tool:'Built from your real progress' + (lrMod('plan').PL ? ` and My Plan (${lrMod('plan').PL.mins} min a study day)` : ' (about 45 minutes a day; you have no My Plan yet)'), card:{type:'plan', plan:P, added:false}});
}
export function tnPlanHtml(m, i){
  const P = m.card.plan;
  return `<ol class="cx-ptasks">${P.tasks.map(x=>{ const t = lrMod('plan').cxTaskOf(x); if(!t) return ''; return `<li><span class="cx-pday">${esc(x.day)}</span><div>${tnSrcChip(x.kind + '/' + x.ref)}<span class="cx-psub">${esc(t.sub)} · ${t.mins} min</span><p>${esc(x.why)}</p></div></li>`; }).join('')}</ol>
    <div class="tn-acts">${m.card.added ? '<span class="cx-mini">Added to the front of My Plan.</span>' : lrMod('plan').PL ? `<button type="button" class="btn-ink sm" data-padd="${i}">Add to My Plan</button><span class="cx-mini">Nothing changes in your plan until you press this.</span>` : `<button type="button" class="btn-ink sm" data-psetup="1">Set up My Plan first</button>`}</div>`;
}
export function tnWirePlan(log, c){
  log.querySelectorAll('[data-padd]').forEach(b=> b.onclick = ()=> lrWith('plan', ()=>{ const m = c.msgs[+b.dataset.padd]; const n = lrMod('plan').cxAddToPlan(m.card.plan.tasks, 'Tony, ' + pd.fmt(pd.today(), {day:'numeric', month:'short'})); m.card.added = true; tnSave(c); tnPaint(); toast(n ? `Added ${n} task${n > 1 ? 's' : ''} to the front of My Plan.` : 'They were already in My Plan; they are at the front now.'); }));
  log.querySelectorAll('[data-psetup]').forEach(b=> b.onclick = ()=> lrWith('plan', ()=>{ lrMod('plan').plS.draft = lrMod('plan').plDraft(); lrMod('plan').plS.step = 0; lrMod('plan').plS.view = 'setup'; setMode('plan'); }));
}

/* ---------- settings ---------- */
export function tnOpenSettings(){ tn.from = mode; tn.view = 'settings'; if(mode!=='tony') setMode('tony'); else { renderTony(); routeSync(); } }
export function tnRenderSettings(box){
  box.innerHTML = `<div class="cx"><div class="lr-subbar"><button type="button" class="lr-back" id="tn-sback">${CX_ICON.back}Tony</button><span class="lr-crumb">Your data</span></div>
    <div class="cx-pad"><div class="cx-set">
      <header class="cx-h"><h1>How Tony works</h1><p>Tony answers from the Learners Room library and the site's own tools: lessons, simulations, problems, the code judge and the architecture simulator. It does not use an AI model, so there is nothing to download, no key to add, and nothing you type leaves this browser.</p></header>
      <section class="ds-card"><span class="ds-kick">Privacy</span><ul class="ds-goals"><li>Conversations and quiz results stay in this browser.</li><li>Your code runs in this browser, on the same judge as the problem pages.</li><li>Nothing is sent to any server or AI service.</li></ul>
        <div class="cx-acts"><button type="button" class="btn sm" id="tn-wipe">Delete all Tony conversations</button></div></section>
    </div></div></div>`;
  $('#tn-sback').onclick = ()=>{ tn.view = 'chat'; if(tn.from && tn.from!=='tony' && PAGES[tn.from]){ setMode(tn.from); tn.from = null; return; } renderTony(); routeSync(); };
  $('#tn-wipe').onclick = ()=>{ store.set(TN_CHATS, '[]'); tn.chat = null; toast('All Tony conversations were deleted from this browser.'); };
}

/* ---------- Ask Tony from anywhere ---------- */
/* open Tony on a problem or design. run (optional, I150 only): a failed run from the problem page,
   {code, lang:'py'|'java', input, expected, actual, error, step} — all strings; step is the trace step where they differ */
export function tnAskAbout(kind, id, run){
  const old = tnChats().find(x=> x.attach && x.attach.kind===kind && x.attach.id===id);
  tn.chat = old || tnNew({kind, id}); tn.chat.mode = kind==='i150' ? 'code' : 'design'; tn.view = 'chat';
  const f = kind==='i150' && run && typeof run==='object' ? tnFailOf(run) : null;
  if(f) tn.chat.failed = f;
  setMode('tony'); routeSync();
  if(f){ const c = tn.chat; tnSay(c, {text:`I can see your failed run on **${typeof lrMaybe('i150').I150_BY!=='undefined' && lrMod('i150').I150_BY[id] ? lrMod('i150').I150_BY[id].title : LR_META.i150[id] || id}**: input \`${f.input}\`, expected \`${f.expected}\`, ${f.error ? 'error \`' + f.error + '\`' : 'got \`' + f.actual + '\`'}${f.step ? `, first different at ${f.step}` : ''}. What do you think happens on that input?`, card:{type:'actions', quiet:1, items:[{label:'Common mistakes here', do:'mistakes'}, {label:'Give me one hint', do:'hint'}, {label:'Open the problem', do:'ref', ref:'i150/' + id}]}}); }
  else if(!old) tnAfterAttach(tn.chat);
  const ta = $('#cx-text'); if(ta) ta.focus();
}

PAGES.tony = {
  el:'#coach',
  render: renderTony,
  stop(){ const b = $('#coach'); if(b) b.innerHTML = ''; },
  home(){ tn.view = 'chat'; renderTony(); routeSync(); },
  route: ()=> tn.view==='settings' ? '/settings' : '',
  open(rest){ const v = rest==='settings' ? rest : 'chat'; if(tn.view!==v){ tn.view = v; renderTony(); } },
  search(add){ add('Tony', 'Your engineering mentor: ask, learn, code, design, quiz, plan', ()=>{ tn.view = 'chat'; setMode('tony'); });
    add('Test my knowledge', 'Tony · questions from the lessons, scored', ()=>{ setMode('tony'); tnStart('quiz'); });
    add('My learning plan', 'Tony · a week from your progress', ()=>{ setMode('tony'); tnStart('plan'); }); },
};
window.LR_TONY = { state: tn, send: tnSend, start: tnStart, askAbout: tnAskAbout, settings: tnOpenSettings, library: tbLibrary, complexity: tbComplexity, intent: tbIntent };
