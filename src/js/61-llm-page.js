/* 61-llm-page.js: the LLMs and AI Engineering module (#/llms).

   Same lesson desk as the NoSQL module (left: the guide; centre: the live simulation on the shared step player;
   right: what ran and the step's numbers), and the same player: nqPlayer is given this module's simulations and
   engine labels. Content is data in content/llm/*.toml, built into LLM_DATA.

   Progress lives in localStorage like the rest of the site (lr.llm.<lesson id>): guide parts seen, whether the
   simulation reached its last step, quiz answers. */
import { $, esc, lrMark, lrRing, store } from './00-core.js';
import { lrHas, lrWith } from './00c-loader.js';
import { PAGES, mode, setMode } from './00d-modes.js';
import { lrAreaBack, lrTrack } from './07a-catalog.js';
import { routeSync } from './16-router.js';
import { DS_ICON, dsAfter, dsMorph, dsNarrow, dsReduce, dsTabKeys, kitGuessGate, kitQuizGuess } from './20k-kit.js';
import { dbHero, dbThumb } from './39-db-look.js';
import { DB_CHAPTER, nqPlayer, nqTry } from './39-db-player.js';
import { LM, LMM, LM_CTX, LM_V, lmBpe, lmBpeEncode, lmDraw, lmFilter, lmForward, lmMap, lmNext, lmPrompt, lmRng, lmWords } from './60-llm-0-engine.js';
import { LM_ENGINES, LM_SIMS, lmChip, lmOdds, lmSafe, lmTone } from './60-llm-1-kit.js';
import { LLM_INTERVIEW } from './gen/interview.LLM_INTERVIEW.js';
export const LM_LES = {}; LM.lessons.forEach(L=> LM_LES[L.id] = L);
export const LM_ORDER = LM.tracks.flatMap(t=> t.lessons);
export const lmTrackOf = id => LM.tracks.find(t=> t.lessons.includes(id));
export const lmS = { id:null, ch:'story', focus:false, open:{}, q:'', player:null, quiz:null, live:null, tab:'learn' };
/* sections: each tab appears only once its part of the module is built (62-llm-*.js), so there is never an empty tab */
export const LM_TABS = [['learn', 'Learn', DS_ICON.learn], ['play', 'Playground', DS_ICON.flask], ['practice', 'Practice', DS_ICON.code], ['interview', 'Interview prep', DS_ICON.check]];
export const LM_TAB_FN = {play:'lmPlayRender', practice:'lmPracticeRender', interview:'lmInterviewRender'};
export const lmTabFn = k => LM_TAB_FN[k] && LM_TAB_HOOK[LM_TAB_FN[k]];
export const LM_TAB_HOOK = {};
export function lmTabReady(k){ return k==='learn' || !!lmTabFn(k); }
export const lmP = id => { try{ return JSON.parse(store.get('lr.llm.' + id) || 'null') || {}; }catch(e){ return {}; } };
export const lmSave = (id, f)=>{ const p = lmP(id); f(p); p.at = Date.now(); store.set('lr.llm.' + id, JSON.stringify(p)); };
export const lmDone = id => !!lmP(id).watched;
export function lmCounts(){ return {all:LM_ORDER.length, done:LM_ORDER.filter(lmDone).length}; }
export function lmNextLesson(){
  const last = LM_ORDER.map(id=> [id, lmP(id).at || 0]).filter(x=> x[1]).sort((a, b)=> b[1] - a[1])[0];
  if(last && !lmDone(last[0])) return {id:last[0], why:'Continue where you left off'};
  const id = LM_ORDER.find(x=> !lmDone(x)); return id ? {id, why: last ? 'Next lesson' : 'Start here'} : null;
}

/* ---------- a live picture: the teaching model writing, word by word, with its real odds ---------- */
export const LM_STARTS = ['the dog', 'maya', 'the sky', 'one two', 'the bee', 'leo', 'the fox', 'anna ate'];
export function lmLive(el, o={}){
  if(!el) return;
  let k = 0, ids = null, seed = 1, timer = 0;
  const step = ()=>{
    if(!document.contains(el)){ clearTimeout(timer); return; }
    if(!ids || ids.length >= LM_CTX || LM_V[ids[ids.length - 1]]==='.'){ ids = lmPrompt(LM_STARTS[k++ % LM_STARTS.length]).ids; seed++; }
    const odds = lmNext(ids), pick = lmDraw(lmFilter(odds, {k:3}), lmRng(seed*97 + ids.length)());
    const html = `<div class="lm-live"${o.title ? ` aria-label="${lmSafe(o.title)}"` : ''}><p class="lm-cap">${lmSafe(o.title || 'Live: the teaching model writing')}</p>
      <div class="lm-live-t">${ids.slice(1).map((id, i)=> lmChip(LM_V[id], {k:'l' + i, tone:lmTone(id)})).join('')}${lmChip(pick.w, {k:'l' + (ids.length - 1), cls:'new', tone:lmTone(pick.id)})}</div>
      ${lmOdds(odds.slice(0, 3), {mark:[pick.w], k:'lv'})}</div>`;
    if(dsReduce() || !el.firstElementChild) el.innerHTML = html; else dsMorph(el, html, 520);
    ids = ids.concat(pick.id);
    if(!dsReduce()) timer = setTimeout(step, 1500);
  };
  step();
}

/* ---------- Learn: the curriculum ---------- */
export function lmRows(t, cur){
  const qq = lmS.q.trim().toLowerCase();
  return t.lessons.map(id=> LM_LES[id]).filter(L=> !qq || L.title.toLowerCase().includes(qq) || (L.tags || []).some(x=> x.includes(qq))).map(L=>{
    const st = lmDone(L.id) ? 'done' : lmP(L.id).ch ? 'started' : 'new';
    const ico = st==='done' ? `<span class="ds-st done" aria-label="Complete">${DS_ICON.check}</span>` : st==='started' ? '<span class="ds-st started" aria-label="Started"></span>' : '<span class="ds-st" aria-label="Not started"></span>';
    return `<li class="ds-t db-tile${cur===L.id ? ' cur' : ''}"><button type="button" data-lmles="${L.id}"><span class="db-thumb" data-lmthumb="${L.id}"></span><span class="db-tile-f">${ico}<span class="ds-tn">${esc(L.title)}</span><span class="ds-tl">${esc(L.level)}</span></span></button></li>`;
  }).join('');
}
export function lmIndex(){
  return `<div class="ds-learn db-learn">
    <label class="ds-search">${DS_ICON.search}<input type="search" id="lm-q" placeholder="Find a topic, like attention or tokens" value="${esc(lmS.q)}" autocomplete="off"></label>
    <ol class="ds-mods">${LM.tracks.map((t, i)=>{
      const rows = lmRows(t); if(lmS.q && !rows) return '';
      const open = lmS.q || lmS.open[t.id] || (lmS.open[t.id]===undefined && i===0), done = t.lessons.filter(lmDone).length;
      return `<li class="ds-mod${open ? ' open' : ''}"><button type="button" class="ds-mh" data-lmmod="${t.id}" aria-expanded="${!!open}">${lrRing('ds-mn', String(i + 1).padStart(2, '0'), done, t.lessons.length)}<span class="ds-mt"><b>${esc(t.title)}</b><span>${esc(t.blurb)}</span></span>
        <span class="ds-mc"><span class="tnum">${done}/${t.lessons.length}</span> lessons</span><svg class="ico ds-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>
        <ul class="ds-topics db-tiles" ${open ? '' : 'hidden'}>${rows}</ul></li>`; }).join('')}</ol></div>`;
}
/* each tile's picture is its own simulation, run with default inputs and frozen two thirds of the way through */
export const LM_THUMB = {};
export function lmThumbs(box){
  const els = [...box.querySelectorAll('[data-lmthumb]')];
  const one = ()=>{ const el = els.shift(); if(!el) return; if(!document.contains(el)) return;
    const id = el.dataset.lmthumb, L = LM_LES[id], S = L && LM_SIMS[L.sim];
    if(S){ if(!(id in LM_THUMB)) LM_THUMB[id] = nqTry(()=>{ const p = {}; S.controls.forEach(c=> p[c.k] = c.def); const r = S.run(p); const st = r.steps[Math.floor((r.steps.length - 1)*2/3)]; return S.draw(st.view, p); }, '');
      if(LM_THUMB[id]) dbThumb(el, LM_THUMB[id]); }
    setTimeout(one, 0); };
  setTimeout(one, 30);
}
export function lmWireIndex(box){
  box.querySelectorAll('[data-lmles]').forEach(b=> b.onclick = ()=> lmOpen(b.dataset.lmles));
  box.querySelectorAll('[data-lmmod]').forEach(b=> b.onclick = ()=>{ const li = b.parentElement, ul = li.querySelector('.ds-topics'); lmS.open[b.dataset.lmmod] = ul.hidden; ul.hidden = !lmS.open[b.dataset.lmmod]; li.classList.toggle('open', !ul.hidden); b.setAttribute('aria-expanded', !ul.hidden); if(!ul.hidden) lmThumbs(ul); });
  const qi = box.querySelector('#lm-q'); if(qi) qi.oninput = ()=>{ lmS.q = qi.value; const pos = qi.selectionStart; renderLlm(); const n = $('#lm-q'); n.focus(); n.setSelectionRange(pos, pos); };
}

/* ---------- one lesson ---------- */
export const LM_GUIDE = [['story', 'Story'], ['try', 'Try it'], ['real', 'Code'], ['trade', 'Costs'], ['test', 'Quiz']];
export function lmOpen(id, ch){
  if(!LM_LES[id]) return;
  if(typeof lrMark==='function') lrMark('llms', id);
  lmS.tab = 'learn'; lmS.id = id; lmS.ch = LM_GUIDE.some(c=> c[0]===ch) ? ch : 'story';
  if(mode!=='llms') setMode('llms'); else { renderLlm(); routeSync(); }
  scrollTo(0, 0);
}
export function lmRenderLesson(){
  const L = LM_LES[lmS.id], t = lmTrackOf(L.id), k = LM_ORDER.indexOf(L.id), box = $('#llms');
  box.innerHTML = `<div class="ds-lesson nq-lesson${lmS.focus ? ' focus' : ''}">
    <div class="lr-subbar ds-sub"><button type="button" class="lr-back" id="lm-back">${DS_ICON.back}All LLM lessons</button><span class="lr-crumb">${esc(t.title)} · ${t.lessons.indexOf(L.id) + 1} of ${t.lessons.length}</span><span class="spacer"></span>
      <div class="lr-pn"><button type="button" class="lr-pn-b" id="lm-pl" ${k > 0 ? '' : 'disabled'}>${DS_ICON.prev}<span>Previous lesson</span></button><button type="button" class="lr-pn-b" id="lm-nl" ${k < LM_ORDER.length - 1 ? '' : 'disabled'}><span>Next lesson</span>${DS_ICON.next}</button></div></div>
    <div class="ds-desk">
      <div class="ds-guide" id="lm-guide" aria-label="Understand the concept">
        <header class="ds-lh"><p class="ds-lv">${esc(L.level)} · ${esc(t.title)}${dsAfter(L)}</p><h1>${esc(L.title)}</h1></header>
        <div class="ds-basics"><section><h2>In one sentence</h2><p>${esc(L.what)}</p></section><section><h2>In everyday terms</h2><p>${esc(L.analogy)}</p></section></div>
        <section class="ds-now" id="lm-now" aria-label="Why this step" aria-live="polite"></section>
        <div class="ds-gpart"><div class="ds-gtabs" role="tablist" aria-label="Lesson guide"></div><div class="ds-chbody" id="lm-chbody" role="tabpanel"></div><div class="ds-chnav" id="lm-chnav"></div></div>
      </div>
      <main class="ds-centre" id="lm-main" aria-label="Live simulation"><div class="ds-ctop"><button type="button" class="ds-tb ds-unfocus" id="lm-unfocus" ${lmS.focus ? '' : 'hidden'}>${DS_ICON.side}<span>Show the guide</span></button></div><div id="lm-player"></div></main>
    </div></div>`;
  const on = (s, f)=>{ const b = box.querySelector(s); if(b) b.onclick = f; };
  on('#lm-back', ()=> lmGo());
  on('#lm-pl', ()=> lmOpen(LM_ORDER[k - 1]));
  on('#lm-nl', ()=> lmOpen(LM_ORDER[k + 1]));
  on('#lm-unfocus', ()=> lmFocus(false));
  lmCentre(L);
  lmGuide(L);
}
export function lmFocus(on){ lmS.focus = on; const les = $('#llms .nq-lesson'); if(!les) return; les.classList.toggle('focus', on); const u = $('#lm-unfocus'); if(u) u.hidden = !on; const b = $('#lm-player [data-a="focus"]'); if(b) b.setAttribute('aria-pressed', on); }
export function lmCentre(L){
  if(lmS.player) lmS.player.kill();
  lmS.player = nqPlayer($('#lm-player'), L.sim, {sims:LM_SIMS, engines:LM_ENGINES, focused:lmS.focus, onFocus:()=> lmFocus(!lmS.focus),
    onStep:(P, st)=>{ const el = $('#lm-now'); if(el) el.innerHTML = `<p class="ds-now-h"><span>Why this step</span><span class="tnum">${P.i + 1} of ${P.run.steps.length}</span></p><p class="ds-now-w">${st.note}</p>${st.why ? `<p class="ds-now-y">${st.why}</p>` : ''}`; },
    onEnd:()=>{ if(!lmP(L.id).watched) lmSave(L.id, p=>{ p.watched = 1; }); }});
  kitGuessGate(lmS.player, $('#lm-player'), P=> P.run.steps.length > 2 ? kitQuizGuess(L.quiz, Math.max(1, Math.floor((P.run.steps.length - 1)/2))) : null);   /* LR2-EDU-008: waits for Play */
}
export function lmGuide(L){
  const box = $('#llms'), ci = LM_GUIDE.findIndex(c=> c[0]===lmS.ch), k = LM_ORDER.indexOf(L.id);
  lmSave(L.id, p=>{ p.ch = p.ch || {}; p.ch[lmS.ch] = 1; });
  const seen = lmP(L.id).ch || {};
  const tabs = box.querySelector('.ds-gtabs');
  tabs.innerHTML = LM_GUIDE.map(([c, t])=> `<button type="button" role="tab" id="lm-gt-${c}" class="ds-gtab${seen[c] ? ' seen' : ''}" data-ch="${c}" aria-selected="${c===lmS.ch}" aria-controls="lm-chbody" tabindex="${c===lmS.ch ? 0 : -1}">${t}</button>`).join('');
  box.querySelector('#lm-chbody').setAttribute('aria-labelledby', 'lm-gt-' + lmS.ch);
  box.querySelector('#lm-chnav').innerHTML = `${ci > 0 ? `<button type="button" class="btn sm" data-ch="${LM_GUIDE[ci - 1][0]}">${DS_ICON.prev}${LM_GUIDE[ci - 1][1]}</button>` : '<span></span>'}
    ${ci < LM_GUIDE.length - 1 ? `<button type="button" class="btn sm" data-ch="${LM_GUIDE[ci + 1][0]}">${LM_GUIDE[ci + 1][1]} ${DS_ICON.next}</button>` : k < LM_ORDER.length - 1 ? `<button type="button" class="btn sm" id="lm-nl2">Next lesson ${DS_ICON.next}</button>` : ''}`;
  const go = c=>{ lmS.ch = c; lmGuide(L); routeSync(); const g = box.querySelector('#lm-guide'), part = box.querySelector('.ds-gpart'); if(g && !dsNarrow()) g.scrollTop = Math.min(g.scrollTop, part.offsetTop - 8); else { const t = box.querySelector('.ds-gtabs'); if(t && t.getBoundingClientRect().top < 48) t.scrollIntoView({block:'start'}); } };
  box.querySelectorAll('.ds-gpart [data-ch]').forEach(b=> b.onclick = ()=>{ go(b.dataset.ch); if(b.getAttribute('role')==='tab') box.querySelector('#lm-gt-' + lmS.ch).focus(); });
  const nl = box.querySelector('#lm-nl2'); if(nl) nl.onclick = ()=> lmOpen(LM_ORDER[k + 1]);
  const T = [...tabs.querySelectorAll('[role="tab"]')];
  T.forEach((t, i)=> t.onkeydown = e=>{ const d = e.key==='ArrowRight' ? 1 : e.key==='ArrowLeft' ? -1 : 0; if(!d) return; e.preventDefault(); e.stopPropagation(); go(T[(i + d + T.length) % T.length].dataset.ch); box.querySelector('#lm-gt-' + lmS.ch).focus(); });
  LM_CHAPTER[lmS.ch](L, box.querySelector('#lm-chbody'));
}
export const LM_CHAPTER = {
  story: DB_CHAPTER.story,
  try(L, el){
    el.innerHTML = `<div class="ds-read"><section class="ds-card"><span class="ds-kick">Change the inputs and watch what changes</span><p class="ds-note">Each button sets the simulation's inputs and plays it again from the start.</p>
      <ol class="nq-tries">${L.tries.map((x, i)=> `<li><p>${esc(x.say)}</p><button type="button" class="btn sm" data-try="${i}">${DS_ICON.play}Try it</button>${x.see ? `<p class="nq-see"><b>What you should see.</b> ${esc(x.see)}</p>` : ''}</li>`).join('')}</ol></section>
      <section class="ds-card"><span class="ds-kick">On your own</span><p>${esc(L.explore)}</p></section></div>`;
    el.querySelectorAll('[data-try]').forEach(b=> b.onclick = ()=>{ const x = L.tries[+b.dataset.try]; if(lmS.player && lmS.player.alive){ lmS.player.set(x.set); const c = $('#lm-main'); if(c && dsNarrow()) c.scrollIntoView({block:'start', behavior:'smooth'}); } });
  },
  real(L, el){
    el.innerHTML = `<div class="ds-read">${L.real.map(r=> `<section class="ds-card"><span class="ds-kick">${esc(r.title)}</span>${r.note ? `<p>${esc(r.note)}</p>` : ''}<pre class="nq-code"><code>${esc(r.code)}</code></pre><p class="nq-lang">${esc(r.lang)}</p></section>`).join('')}
      <p class="ds-note">This is code you would write with real libraries. The simulation runs the same idea on the teaching model or tokenizer named above the stage.</p></div>`;
  },
  trade: DB_CHAPTER.trade,
  test(L, el){
    const st = lmS.quiz && lmS.quiz.id===L.id ? lmS.quiz : (lmS.quiz = {id:L.id, ans:{}});
    el.innerHTML = `<div class="ds-read"><section class="ds-card"><span class="ds-kick">Questions (optional)</span><ol class="ds-quiz">${L.quiz.map((x, i)=>{ const a = st.ans[i];
      return `<li><p class="ds-qq">${esc(x.q)}</p><div class="ds-qo" role="group" aria-label="Answers">${x.opts.map((o, j)=> `<button type="button" class="ds-qb${a!=null && j===x.a ? ' ok' : ''}${a===j && j!==x.a ? ' no' : ''}" data-q="${i}" data-o="${j}" ${a!=null ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>
        ${a!=null ? `<p class="ds-qr"><span class="${a===x.a ? 'good' : 'bad'}">${a===x.a ? 'Right.' : 'Not quite.'}</span> ${esc(x.why)}</p>` : ''}</li>`; }).join('')}</ol></section></div>`;
    el.querySelectorAll('[data-q]').forEach(b=> b.onclick = ()=>{ st.ans[+b.dataset.q] = +b.dataset.o; if(Object.keys(st.ans).length===L.quiz.length && !lmP(L.id).quiz) lmSave(L.id, s=>{ s.quiz = {right:L.quiz.filter((x, i)=> st.ans[i]===x.a).length, of:L.quiz.length}; }); LM_CHAPTER.test(L, el); });
  },
};
document.addEventListener('keydown', e=>{
  const P = lmS.player; if(!P || !P.alive || mode!=='llms' || !document.querySelector('#llms .nq-stage')) return;
  if(e.target.closest && e.target.closest('input,textarea,select,[contenteditable="true"],.cm-editor')) return;
  if(e.key===' '){ e.preventDefault(); P.act('play'); }
  else if(e.key==='ArrowRight'){ e.preventDefault(); P.act('fwd'); }
  else if(e.key==='ArrowLeft'){ e.preventDefault(); P.act('back'); }
  else if(e.key==='Home'){ e.preventDefault(); P.act('first'); }
  else if(e.key==='End'){ e.preventDefault(); P.act('last'); }
  else if((e.key==='f' || e.key==='F') && lmS.id){ e.preventDefault(); lmFocus(!lmS.focus); }
});

/* ---------- the page ---------- */
export function lmStop(){ if(lmS.player) lmS.player.kill(); lmS.player = null; if(LM_TAB_HOOK.lmPlayStop) LM_TAB_HOOK.lmPlayStop(); }
export function lmGo(tab){ lmS.id = null; lmS.tab = tab || 'learn'; if(mode!=='llms') setMode('llms'); else { renderLlm(); routeSync(); } scrollTo(0, 0); }
export function renderLlm(){
  const box = $('#llms'); if(!box) return;
  lmStop();
  if(!lmTabReady(lmS.tab)) lmS.tab = 'learn';
  if(lmS.tab==='learn' && lmS.id && LM_LES[lmS.id]){
    /* a lesson's text arrives in its own bundle (build.py heavy_split, lm-l-<n>): fetched first */
    const b = LM_LES[lmS.id]._b, id = lmS.id;
    if(b && !lrHas(b)) return lrWith(b, ()=>{ if(mode==='llms' && lmS.tab==='learn' && lmS.id===id) renderLlm(); });
    return lmRenderLesson();
  }
  const c = lmCounts(), nx = lmNextLesson(), tabs = LM_TABS.filter(t=> lmTabReady(t[0]));
  const lede = 'How a language model turns text into numbers, pays attention, learns and writes, and how to build real applications on one. Every lesson runs real maths on a tiny model you can open up.';
  const facts = [[LM.lessons.length, 'lessons'], [LM.tracks.length, LM.tracks.length===1 ? 'track' : 'tracks'], [(LM.problems || []).length, 'exercises'], [LLM_INTERVIEW.length, 'interview questions'], [LMM.params.toLocaleString('en-US'), 'weights you can inspect']].filter(x=> x[0]);
  const head = lmS.tab==='learn' ? dbHero({id:'lm-mach', kick:'Course 2 · AI and ML', title:'How LLMs Work', lede, facts, done:c.done, all:c.all,
      next: nx ? {attr:`data-lmles="${nx.id}"`, text:`${nx.why}: ${LM_LES[nx.id].title}`} : null})
    : `<header class="ds-head"><h1>How LLMs Work</h1><p class="ds-lede">${esc(lede)}</p></header>`;
  box.innerHTML = `<div class="lr-subbar nq-hubbar">${lrAreaBack('llm')}</div><div class="ds-in db-mod">${head}
    ${tabs.length > 1 ? `<nav class="ds-tabs" role="tablist" aria-label="LLM sections">${tabs.map(([k, t, i])=> `<button type="button" role="tab" class="ds-tab" data-lmtab="${k}" aria-selected="${lmS.tab===k}">${i}<span>${t}</span></button>`).join('')}</nav>` : ''}
    <div class="ds-body">${lmS.tab==='learn' ? lmIndex() : '<div id="lm-root"></div>'}</div></div>`;
  box.querySelectorAll('[data-lmtab]').forEach(b=> b.onclick = ()=> lmGo(b.dataset.lmtab));
  if(typeof dsTabKeys==='function') dsTabKeys(box);
  if(lmS.tab==='learn'){ lmWireIndex(box); lmLive($('#lm-mach')); lmThumbs(box); }
  else lmTabFn(lmS.tab)($('#lm-root'));
}
PAGES.llms = {
  el:'#llms', tab:'llm',
  render: renderLlm,
  stop: lmStop,
  home(){ lmStop(); lmS.id = null; lmS.tab = 'learn'; renderLlm(); routeSync(); },
  route: ()=> lmS.tab!=='learn' ? '/' + lmS.tab + (LM_TAB_HOOK['route:' + lmS.tab] ? LM_TAB_HOOK['route:' + lmS.tab]() : '') : lmS.id ? '/' + lmS.id + (lmS.ch!=='story' ? '/' + lmS.ch : '') : '',
  open(rest){
    const p = (rest || '').split('/');
    if(LM_TAB_FN[p[0]] && lmTabReady(p[0])){ lmS.tab = p[0]; lmS.id = null; if(LM_TAB_HOOK['open:' + p[0]]) LM_TAB_HOOK['open:' + p[0]](p.slice(1)); renderLlm(); return; }
    lmS.tab = 'learn';
    if(LM_LES[p[0]]){ const ch = LM_GUIDE.some(c=> c[0]===p[1]) ? p[1] : 'story';
      if(lmS.id===p[0] && $('#lm-guide')){ if(lmS.ch!==ch){ lmS.ch = ch; lmGuide(LM_LES[p[0]]); } }
      else { lmS.id = p[0]; lmS.ch = ch; renderLlm(); } }
    else { lmS.id = null; renderLlm(); }
  },
  search(add){
    add('How LLMs work', 'LLMs and AI Engineering · the curriculum', ()=> lmGo());
    LM_TABS.filter(t=> t[0]!=='learn' && lmTabReady(t[0])).forEach(t=> add('LLM ' + t[1].toLowerCase(), 'LLMs and AI Engineering · ' + t[1], ()=> lmGo(t[0])));
    LM.lessons.forEach(L=> add(L.title, 'LLM lesson · ' + lmTrackOf(L.id).title, ()=> lmOpen(L.id)));
  },
};
/* the live parts of the catalog entry (07a-catalog.js LR_TRACKS has its title, words and place) */
lrTrack({id:'llm-how',
  stats:()=> [[LM.lessons.length, 'lessons'], [(LM.problems || []).length, 'exercises'], [LLM_INTERVIEW.length, 'interview questions']].filter(x=> x[0]),
  progress:()=>{ const c = lmCounts(); return c.done ? `${c.done} of ${c.all} lessons done` : ''; },
  pct:()=>{ const c = lmCounts(); return c.done / Math.max(1, c.all); },
  next:()=>{ const n = lmNextLesson(); return n ? `${n.why==='Start here' ? 'Start' : 'Continue'}: ${LM_LES[n.id].title}` : ''; },
  visual:el=> lmLive(el, {title:'Live: the teaching model writing'})});
window.LR_LLM = { data:LM, sims:LM_SIMS, state:lmS, open:lmOpen, player:()=> lmS.player, forward:lmForward, next:lmNext, bpe:lmBpe, encode:lmBpeEncode, pca:lmMap, words:lmWords };
