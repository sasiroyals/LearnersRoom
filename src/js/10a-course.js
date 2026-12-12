/* 10a-course.js: the Python and Java courses.
   A lesson is data (content/course/<lang>/NN-chapter.toml): a program, what to say on each line, and
   questions to guess. tools/trace.py ran the program for real (CPython, or Java under the debugger)
   and recorded every step, so what the stage draws is exactly what the language did.
   The stage: frames with their names on the left (the stack), objects on the right (the heap),
   arrows for references, a speech bubble from whatever just changed, and the output below. */
import { $, RM, esc, lrEmit, lrMark, lrRing, store } from './00-core.js';
import { lrSteps } from './00a-steps.js';
import { lrHas, lrPreload, lrWith } from './00c-loader.js';
import { lang, mode, setMode } from './00d-modes.js';
import { PROB_BY_REVIEW } from './07-practice.js';
import { coDone, coLangName } from './07d-meta.js';
import { flChart } from './10b-flow.js';
import { tryOpen } from './10c-tryit.js';
import { setLang } from './11-boot.js';
import { COURSE, COURSE_WORDS } from './gen/course.js';

export const co = { view:'map', id:null, k:0, pending:0, answers:{}, play:null, tryIdx:-1, check:null, born:new Set() };
export const CO_LEVELS = [['beginner','Beginner','Start from zero: values, lists, decisions, loops and functions.'],
  ['oop','Objects and classes','Build your own types: classes, objects, inheritance and errors.'],
  ['pro','Professional','How the language really works, and how experts write it.']];
/* Recommended reading. Learners Room's lessons, programs, pictures and simulations are its own; these books are
   suggested for reading alongside and are referenced by title only. */
export const CO_BOOKS = {
  py: [
    {t:'Python Crash Course', ed:'3rd edition, 2023', by:'Eric Matthes', role:'Read alongside the Beginner and Objects levels',
     why:'A popular beginner book that introduces one idea at a time with short programs.'},
    {t:'Fluent Python', ed:'2nd edition, 2022', by:'Luciano Ramalho', role:'Read alongside the Professional level',
     why:'For going from "it works" to "I know why": references, the data model and generators in depth.'},
    {t:'Grokking Algorithms', ed:'2nd edition, 2024', by:'Aditya Y. Bhargava', role:'Read alongside the algorithms chapter',
     why:'An illustrated introduction to searching, sorting and recursion.'}],
  java: [
    {t:'Head First Java', ed:'3rd edition, 2022', by:'Kathy Sierra, Bert Bates and Trisha Gee', role:'Read alongside the Beginner and Objects levels',
     why:'A visual introduction to Java that also pictures objects on the heap and variables on the stack.'},
    {t:'Effective Java', ed:'3rd edition, 2018', by:'Joshua Bloch', role:'Read alongside the Professional level',
     why:'A widely used guide to writing Java well.'},
    {t:'Core Java, Volume I', ed:'12th edition, 2022', by:'Cay S. Horstmann', role:'A reference for any level',
     why:'A thorough reference for the language and its standard library.'}]
};
export const CO_BOOKS_NOTE = 'Learners Room is an independent educational platform and is not affiliated with the authors or publishers of the recommended books. Our lessons, explanations, programs, pictures and simulations are written for Learners Room; book titles are mentioned only as suggestions for further reading.';
export function coFmt(s){ return esc(s||'').replace(/`([^`]+)`/g,'<code>$1</code>').replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>'); }
export function coAll(lg){ return [].concat(...COURSE[lg].map(c=>c.lessons.map(l=>({l, c})))); }
export function coFind(id){ for(const lg of ['py','java']) for(const c of COURSE[lg]){ const l = c.lessons.find(l=>l.id===id); if(l) return {l, c, lg}; } return null; }
export function coStop(){ if(co.play){ clearInterval(co.play); co.play = null; } }

/* ---------------- the course map ---------------- */
export function renderCourse(){ const r = courseDraw(); lrEmit('render:course'); return r; }
export function courseDraw(){
  coStop();
  const root = $('#course'); if(!root) return;
  if(co.view==='lesson' && co.id && coFind(co.id) && coFind(co.id).lg===lang) return coRenderLesson();
  co.view = 'map';
  const lg = lang, books = CO_BOOKS[lg], all = coAll(lg), done = all.filter(x=>coDone(x.l.id)).length;
  const last = store.get('lr.course.last.'+lg), lastL = all.find(x=>x.l.id===last);
  const next = lastL && !coDone(lastL.l.id) ? lastL : (all.find(x=>!coDone(x.l.id)) || all[0]);
  root.innerHTML = `<div class="co-map co-lang-${lg==='java' ? 'java' : 'py'}">
    <header class="co-map-head">
      <p class="co-kicker">${coLangName(lg)} course</p>
      <h1 class="co-h1">${lg==='py' ? 'Python, from your first line to professional code' : 'Java, from your first class to professional code'}</h1>
      <p class="co-lede">Pick any topic below. Every lesson is recorded from a real run of the program and replayed step by step: you watch each variable and object appear on the stage, follow the same steps in plain English and on a flowchart, and guess what happens next.</p>
      <div class="co-map-cta">${next ? `<button class="btn-primary big" id="co-continue">${done ? 'Continue' : 'Start here'}: ${esc(next.l.name || next.l.title)}<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>` : ''}
        <span class="co-progress"><b>${done}</b> of ${all.length} lessons done · ${COURSE[lg].length} chapters</span></div>
      <label class="co-find"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg><input id="co-find" type="search" placeholder="Find a topic, like while loop or inheritance" autocomplete="off"></label>
    </header>
    <div class="co-levels">${CO_LEVELS.map(([lv, name, blurb])=>{
      const chs = COURSE[lg].filter(c=>c.level===lv); if(!chs.length) return '';
      return `<section class="co-level" data-level="${lv}"><div class="co-level-head"><h2>${esc(name)}</h2><p>${esc(blurb)}</p></div><div class="co-chapters">${chs.map(c=>coChapterCard(c)).join('')}</div></section>`;
    }).join('')}</div>
    <p class="co-none" id="co-none" hidden>No topic matches that. Try a shorter word.</p>
    <section class="co-books" aria-label="Recommended reading">
      <h2 class="co-books-h">Recommended reading</h2>
      ${books.map(b=>`<article class="co-book"><div class="co-spine" aria-hidden="true"><span>${esc(b.t)}</span></div><div><h3>${esc(b.t)}</h3><p class="co-book-by">${esc(b.by)} · ${esc(b.ed)}</p><p class="co-book-role">${esc(b.role)}</p><p>${esc(b.why)}</p></div></article>`).join('')}
      <p class="co-books-note">${esc(CO_BOOKS_NOTE)}</p>
    </section>
  </div>`;
  const cb = $('#co-continue'); if(cb && next) cb.onclick = ()=> coOpen(next.l.id);
  root.querySelectorAll('[data-lesson]').forEach(b=> b.onclick = ()=> coOpen(b.dataset.lesson));
  const f = $('#co-find');
  f.oninput = ()=>{
    const q = f.value.trim().toLowerCase(); let any = false;
    root.querySelectorAll('.co-ch').forEach(card=>{
      const chips = [...card.querySelectorAll('.co-topic')], cardHit = !q || card.dataset.search.includes(q);
      const chipHits = chips.filter(ch=>q && ch.dataset.search.includes(q));
      chips.forEach(ch=> ch.classList.toggle('dim', !!q && !cardHit && !chipHits.includes(ch)));
      card.hidden = !(cardHit || chipHits.length); any = any || !card.hidden;
    });
    root.querySelectorAll('.co-level').forEach(sec=> sec.hidden = ![...sec.querySelectorAll('.co-ch')].some(c=>!c.hidden));
    $('#co-none').hidden = any;
  };
}
export function coChapterCard(c){
  const byName = Object.create(null); c.lessons.forEach(l=>{ byName[l.name || l.title] = l; });
  const names = c.planned.slice(); c.lessons.forEach(l=>{ if(!names.includes(l.name || l.title)) names.push(l.name || l.title); });
  const built = c.lessons.length, doneN = c.lessons.filter(l=>coDone(l.id)).length;
  return `<article class="co-ch" data-search="${esc((c.title+' '+c.about).toLowerCase())}"><div class="co-ch-head">${lrRing('co-ch-n', c.chapter, doneN, built)}<div><h3>${esc(c.title)}</h3><p class="co-ch-book">Further reading: ${esc(c.book)}</p></div>${built ? `<span class="co-ch-prog" title="Lessons done">${doneN}/${built}</span>` : ''}</div>
    <p class="co-ch-about">${esc(c.about)}</p>
    <div class="co-topics">${names.map(nm=>{ const l = byName[nm];
      return l ? `<button type="button" class="co-topic${coDone(l.id)?' done':''}" data-lesson="${esc(l.id)}" data-search="${esc((nm+' '+l.title).toLowerCase())}" title="${esc(l.title)}">${coDone(l.id)?'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5L20 7"/></svg>':''}${esc(nm)}</button>`
        : `<span class="co-topic soon" data-search="${esc(nm.toLowerCase())}" title="Coming soon">${esc(nm)}</span>`; }).join('')}</div></article>`;
}
export function coOpen(id){
  const f = coFind(id); if(!f) return;
  if(f.lg!==lang && typeof setLang==='function') setLang(f.lg);
  co.view = 'lesson'; co.id = id; co.k = 0; co.pending = 0; co.tryIdx = -1; co.check = null; co.born = new Set();
  Object.keys(co.answers).forEach(k=>{ if(k.startsWith(id+'|')) delete co.answers[k]; });
  store.set('lr.course.last.'+f.lg, id); lrMark('course', id);
  if(typeof mode!=='undefined' && mode!=='lesson') setMode('lesson'); else renderCourse();
  const r = $('#course'); if(r) r.scrollTop = 0; window.scrollTo(0,0);
}

/* ---------------- one lesson ---------------- */
export function coLesson(){ return coFind(co.id); }
export function coTrace(){ const {l} = coLesson(); return co.tryIdx>=0 ? l.try[co.tryIdx].trace : l.trace; }
export function coCode(){ const {l} = coLesson(); return co.tryIdx>=0 ? l.try[co.tryIdx].code : l.code; }

export function coRenderLesson(){
  /* the lesson's recorded run, code and questions come with its chapter's bundle (build.py course_split) */
  const f0 = coLesson();
  if(f0.l._b && !lrHas(f0.l._b)){ const id = co.id; return lrWith(f0.l._b, ()=>{ if(mode==='lesson' && co.view==='lesson' && co.id===id) renderCourse(); }); }
  const {l, c, lg} = f0, all = coAll(lg), i = all.findIndex(x=>x.l.id===l.id);
  const prev = all[i-1], next = all[i+1];
  /* the next chapter's lessons are fetched (not run) while this one is read, so Next stays instant */
  if(next && next.l._b && !lrHas(next.l._b) && !(navigator.connection && navigator.connection.saveData)) lrPreload(next.l._b);
  const root = $('#course');
  root.innerHTML = `<div class="co-lesson">
    <div class="lr-subbar">
      <button type="button" class="lr-back" id="co-back"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>All chapters</button>
      <span class="lr-crumb">Chapter ${esc(c.chapter)} · ${esc(c.title)} <span class="co-crumb-book">· Further reading: ${esc(c.book)}</span></span>
      <span class="spacer"></span>
      <div class="lr-pn">
        ${prev ? `<button type="button" class="lr-pn-b" id="co-prev" title="${esc(prev.l.title)}"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg><span>Previous</span></button>` : ''}
        ${next ? `<button type="button" class="lr-pn-b" id="co-next-lesson" title="${esc(next.l.title)}"><span>Next lesson</span><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>` : ''}
      </div>
    </div>
    <nav class="co-strip lr-strip" aria-label="Topics in this chapter">${c.lessons.map(x=>`<button type="button" class="co-topic${x.id===l.id?' on':''}${coDone(x.id)?' done':''}" data-lesson="${esc(x.id)}"${x.id===l.id?' aria-current="page"':''}>${coDone(x.id)?'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12l5 5L20 7"/></svg>':''}${esc(x.name || x.title)}</button>`).join('')}${c.planned.filter(nm=>!c.lessons.some(x=>(x.name||x.title)===nm)).map(nm=>`<span class="co-topic soon">${esc(nm)}</span>`).join('')}</nav>
    <div class="co-grid">
      <div class="co-left">
        <header class="co-lhead">
          ${l.name ? `<p class="co-topicname">${esc(l.name)}</p>` : ''}
          <h1 class="co-title">${esc(l.title)}</h1>
          <p class="co-idea"><span class="co-idea-h">The big idea</span>${coFmt(l.idea)}</p>
        </header>
        <div class="co-codecard">
          <div class="co-views" role="tablist" aria-label="How to read the program">
            <button type="button" role="tab" data-view="code">Code</button>
            <button type="button" role="tab" data-view="both">Code + plain English</button>
            <button type="button" role="tab" data-view="flow">Flowchart</button>
          </div>
          <div class="co-code" id="co-code"></div>
          ${l.try && l.try.length ? `<div class="co-tries" role="tablist" aria-label="Versions of the program"><span class="co-tries-h">Change the program</span><button type="button" role="tab" data-try="-1">Original</button>${l.try.map((t,j)=>`<button type="button" role="tab" data-try="${j}">${esc(t.label)}</button>`).join('')}</div>` : ''}
        </div>
        <section class="co-endcard" id="co-endcard" aria-label="End of the lesson" hidden></section>
      </div>
      <div class="co-right">
        <div class="lr-stagecard">
          <div class="co-nowline" id="co-nowline" aria-hidden="true"></div>
          <div class="co-stage" id="co-stage">
            <div class="sd-floor" aria-hidden="true"></div>
            <svg class="co-svg" id="co-svg" role="img" aria-label="What the program has in memory"></svg>
            <div class="sd-bubble co-bubble" id="co-bubble" hidden></div>
          </div>
          <div class="co-out"><span class="co-out-h">Output</span><pre id="co-out"></pre><span class="co-rec" title="Made by running this program once with the real ${lg==='java'?'JDK':'Python'} when the site was built; you watch that run step by step">Recorded from a real run</span></div>
          <div class="co-cap" id="co-cap" aria-live="polite"></div>
          <div class="co-ctl" id="co-ctl"></div>
        </div>
      </div>
    </div>
  </div>`;
  $('#co-back').onclick = ()=>{ co.view = 'map'; renderCourse(); };
  root.querySelectorAll('.co-strip [data-lesson]').forEach(b=> b.onclick = ()=> coOpen(b.dataset.lesson));
  root.querySelectorAll('[data-view]').forEach(b=> b.onclick = ()=>{ co.codeView = b.dataset.view; store.set('lr.course.view', co.codeView); coRenderCode(co.k); });
  if(prev) $('#co-prev').onclick = ()=> coOpen(prev.l.id);
  if(next) $('#co-next-lesson').onclick = ()=> coOpen(next.l.id);
  co.bar = lrSteps($('#co-ctl'), { id:'co',
    restart(){ coStop(); Object.keys(co.answers).forEach(k=>{ if(k.startsWith(co.id+'|'+co.tryIdx+'|')) delete co.answers[k]; }); co.check = null; co.born = new Set(); coGo(0, false); },
    back(){ coStop(); if(co.pending){ co.pending = 0; coGo(co.k, false); } else coGo(co.k-1, false); },
    next(){ coStop(); coGo(co.k+1, true); },
    play(){ if(co.play){ coStop(); return coSyncPlay(); }
      if(co.k >= coTrace().length) coGo(0, false);
      co.play = setInterval(()=>{ const n = coTrace().length; if(co.pending || co.k>=n){ coStop(); coSyncPlay(); return; } coGo(co.k+1, true); }, 1800); coGo(co.k+1, true); coSyncPlay(); },
    jump(t){ coStop(); if(t>co.k+1){ const A = coAskAt(); for(let j=co.k+1;j<=t;j++) if(A[j] && !((co.id+'|'+co.tryIdx+'|'+j) in co.answers) && co.tryIdx<0){ coGo(j-1,false); return coGo(j,true); } } coGo(t, t===co.k+1); },
    name(k){ const st = coTrace()[k-1]; return !st ? '' : st.ev==='call' ? 'enter ' + st.frames[st.frames.length-1].name : st.ev==='return' ? 'return' : 'line ' + st.line; }
  });
  root.querySelectorAll('[data-try]').forEach(b=> b.onclick = ()=>{ coStop(); co.tryIdx = +b.dataset.try; co.check = null; co.born = new Set(); coLayout = null; coGo(0, false); });
  coLayout = null;
  coGo(0, false);
}
export function coSyncPlay(){ coButtons(coTrace().length); }

/* Where each ask sits: before the first step that runs its line (the visit-th time). */
export function coAskAt(){
  const {l} = coLesson(), T = coTrace(), at = {};
  (l.ask||[]).forEach(a=>{
    let seen = 0;
    for(let i=0;i<T.length;i++){
      if(T[i].line===a.line && (i===0 || T[i-1].line!==a.line)){ seen++; if(seen===(a.visit||1)){ at[i+1] = a; break; } }
    }
  });
  return at;
}
/* What to say for step k: keyed by line ("3", "3.2" for the second time) or by call ("call.learn"). */
export function coNote(k){
  const {l} = coLesson(), T = coTrace(), st = T[k-1], S = l.step || {};
  const key = st.ev==='call' ? 'call.' + st.frames[st.frames.length-1].name : String(st.line);
  let visit = 0;
  for(let i=0;i<k;i++){ const s = T[i]; const kk = s.ev==='call' ? 'call.' + s.frames[s.frames.length-1].name : String(s.line); if(kk===key) visit++; }
  if(co.tryIdx>=0) return S[key+'.'+visit] && S[key+'.'+visit].keep ? S[key+'.'+visit] : (S[key] && S[key].keep ? S[key] : null);
  return S[key+'.'+visit] || (visit===1 ? S[key] : null) || null;
}

export function coGo(k, animate){
  const T = coTrace(), n = T.length;
  k = Math.max(0, Math.min(n, k));
  const asks = coAskAt(), akey = co.id+'|'+co.tryIdx+'|'+k;
  if(k===co.k+1 && asks[k] && !(akey in co.answers) && co.tryIdx<0){ co.pending = k; coStop(); coSyncPlay(); coDraw(co.k, false); return coAsk(asks[k]); }
  co.pending = 0; co.k = k;
  coDraw(k, animate && !RM);
  coNowLine(k);
  coCaption(k, asks);
  coButtons(n);
  if(coBubbleAt){ coBubbleAt(); coBubbleAt = null; }
  if(k===n && co.tryIdx<0){ store.set('lr.course.done.'+co.id, '1'); }
}
/* LR2-VIS-003 (phone, light): the line that just ran, pinned above the picture, so the code and the memory are seen
   together on a small screen where the full code sits further down. Hidden on wider screens by CSS. */
export function coNowLine(k){
  const el = $('#co-nowline'); if(!el) return;
  const T = coTrace(), st = k ? T[k-1] : null, nx = T[k], lines = coCode().replace(/^\n/, '').split('\n');
  const at = st ? st.line : nx ? nx.line : 0, src = at ? (lines[at-1] || '').trim() : '';
  el.innerHTML = at ? `<span class="co-nl-h">${st ? 'Ran' : 'Next'} line ${at}</span><code>${coHl(src, coLesson().lg)}</code>` : '';
}
export function coButtons(n){
  if(!co.bar || !co.bar.el.isConnected) return;
  const T = coTrace(), nx = T[co.k], st = co.k ? T[co.k-1] : null;
  const nextLabel = co.k===0 ? 'Run line ' + (T[0] ? T[0].line : 1) : co.k>=n ? '' : nx && nx.ev==='call' ? 'Step into the call' : nx ? 'Run line ' + nx.line : '';
  co.bar.sync({k:co.k, n, zero:true, playing:!!co.play, held:!!co.pending, nextLabel, title: st ? coStepTitle(st) : ''});
}

/* ---------------- caption: what happened, in words ---------------- */
export function coStepTitle(st){
  const f = st.frames[st.frames.length-1];
  if(st.ev==='call') return `Calling <code>${esc(f.name)}</code>`;
  if(st.ev==='return') return `<code>${esc(f.name)}</code> returns${f.ret ? ' <code>'+esc(coText(f.ret, st))+'</code>' : ''}`;
  if(st.ev==='error') return `Line ${st.line} stops with an error`;
  if(st.ev==='end') return `Line ${st.line} ran. The program is finished`;
  return `Line ${st.line} ran`;
}
export function coCaption(k, asks){
  const {l, lg} = coLesson(), T = coTrace(), cap = $('#co-cap'), n = T.length;
  if(k===0){
    cap.innerHTML = `<div class="co-analogy"><b>In everyday terms</b><p>${coFmt(l.analogy)}</p></div>`
      + `<p class="co-say">Press <b>Run line ${T[0] ? T[0].line : 1}</b> to start. Each press runs one line; the stage on the right draws what ${coLangName(lg)} now has in memory.${Object.keys(asks).length && co.tryIdx<0 ? ` You will be asked ${Object.keys(asks).length} questions along the way: guess before you look.` : ''}</p>`
      + coLegend(lg);
    return;
  }
  const st = T[k-1], note = coNote(k) || {}, akey = co.id+'|'+co.tryIdx+'|'+k;
  const auto = coAuto(k);
  let h = `<div class="co-step-h">${coStepTitle(st)}</div>`;
  if(asks[k] && akey in co.answers) h += coAskResult(asks[k], co.answers[akey]);
  const talk = note.talk || auto.talk, bub = $('#co-bubble');
  if(!bub || bub.hidden || getComputedStyle(bub).display==='none') h += `<p class="co-talk"><b>${esc(note.who ? coWhoLabel(note.who) : auto.label)}:</b> ${coFmt(talk)}</p>`;
  h += `<p class="co-say">${note.say ? coFmt(note.say) : auto.say}</p>`;  /* automatic text is already HTML */
  if(st.ev==='error') h += `<div class="co-err"><b>${esc(st.error||'Error')}</b><p>${lg==='py' ? 'Python' : 'Java'} stops at the first error. Read the last line of the message first: it names the kind of error and why.</p></div>`;
  const words = coWords(k);
  if(words.length) h += `<dl class="sd-words"><span class="sd-words-h">Words to know</span>${words.map(w=>`<div><dt>${esc(w.term)}</dt><dd>${coFmt(w.means)}</dd></div>`).join('')}</dl>`;
  /* LR2-VIS-002: the end of the lesson (what just happened, the check, what to try next) sits under the code, not in
     the caption: the caption keeps only the step's own words, so the stage still fits a laptop screen */
  const end = $('#co-endcard');
  if(k===n && end){
    h += `<p class="co-endnote">The program is finished. What just happened, a check question and what to try next are under the code.</p>`;
    /* not scrolled into view: scrolling the page would move the stage and its Next button (LR2-VIS-004) */
    end.innerHTML = coEnd(); end.hidden = false;
  } else if(end){ end.hidden = true; end.innerHTML = ''; }
  cap.innerHTML = h;
  coBindEnd();
}
export function coLegend(lg){
  return `<div class="co-legend"><span><i class="lg-frame"></i>${lg==='java' ? 'Stack: one frame per method call, with its variables' : 'Names: one frame per function call'}</span><span><i class="lg-obj"></i>${lg==='java' ? 'Heap: objects made with new' : 'Objects: lists, dicts and your own objects'}</span><span><i class="lg-ref"></i>Arrow: a reference to an object</span><span><i class="lg-val"></i>Yellow: just changed</span></div>`;
}
export function coWhoLabel(w){ return w==='out' ? 'Output' : w; }
export function coWords(k){
  const {l, lg} = coLesson(), T = coTrace(), want = new Set(l.words||[]);
  const list = COURSE_WORDS.filter(w=>want.has(w.term) && (!w.lang || w.lang===lg));
  const text = i => { const nt = coNoteAt(i); return ((nt && (nt.say||'')+' '+(nt.talk||'')) || '').toLowerCase(); };
  const has = (t, w) => new RegExp('(^|[^a-z_])' + w.term.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g,'\\$&') + 's?(?![a-z_])').test(t);
  const seen = new Set();
  for(let i=1;i<k;i++){ const t = text(i); list.forEach(w=>{ if(has(t, w)) seen.add(w.term); }); }
  return list.filter(w=>!seen.has(w.term) && has(text(k), w)).slice(0,3);
}
export function coNoteAt(k){ return coNote(k); }

/* When a lesson does not say what to say, describe what changed. */
export function coAuto(k){
  const T = coTrace(), st = T[k-1], pv = k>1 ? T[k-2] : {frames:[], heap:{}, out:''};
  const top = st.frames[st.frames.length-1];
  if(st.ev==='call') return {label: top.name, talk: `A new frame for ${top.name}${top.vars.length ? ', with ' + top.vars.map(([n,v])=>n+' = '+coText(v, st)).join(', ') : ''}.`, say: `The call jumps into <code>${esc(top.name)}</code>. It gets a fresh frame for its own variables, on top of the caller's.`};
  if(st.ev==='return') return {label: top.name, talk: top.ret ? `Done. I hand back ${coText(top.ret, st)}.` : 'Done. Back to the caller.', say: `The ${coKind(top)} is finished. Its frame is removed and the program continues where the call was made.`};
  if(st.ev==='error') return {label:'Error', talk:`${st.error}. Nobody caught it.`, say:`Nothing caught <b>${esc(String(st.error).split(':')[0])}</b>, so it left every waiting frame and the program stopped on this line. The lines after it never run.`};
  const ch = coChanges(pv, st);
  if(st.raised) return {label:'Exception', talk:`${st.raised}. Leaving ${esc(top.name)}.`, say:`<b>${esc(st.raised.split(':')[0])}</b> was raised and nothing in <code>${esc(top.name)}</code> catches it, so this frame is abandoned and the error travels back to the caller.`};
  if(st.caught) return {label:'Exception', talk:`Caught: ${st.caught}.`, say:`This line raised <b>${esc(st.caught.split(':')[0])}</b>. Instead of crashing, ${coLesson().lg==='java' ? 'Java jumped to the <code>catch</code>' : 'Python jumped to the <code>except</code>'} block that matches it, on line ${st.next}.`};
  const q = coQuestion(st);
  if(q) return q(ch);
  const flow = !ch.length && st.out.length===(pv.out||'').length ? coQuiet(st, pv, T, k) : null;
  if(flow) return flow;
  if(st.out.length > (pv.out||'').length && !ch.length){ const printed = st.out.slice((pv.out||'').length).replace(/\n$/,''); return {label:'Output', talk:`Printed: ${printed}`, say:'The line printed its result in the output box.'}; }
  if(ch.length){ const c = ch[0]; return {label: c.label, talk: c.talk, say: c.say + coPointsAt(st, c.who)}; }
  if(st.ev==='end') return {label: top ? top.name : 'Program', talk: 'That was the last line. The program is finished.', say: 'Nothing is left to run. Look over the stage: it shows everything the program made.'};
  return {label: top ? top.name : 'Program', talk: 'Nothing in memory changed on this line.', say: 'This line ran, but it did not make or change any variable or object.'};
}
/* "function" in Python (a "method" when it belongs to a class), "method" or "constructor" in Java (LR2-EDU-002) */
export function coKind(fr){
  const java = coLesson().lg==='java', n = fr && fr.name || '';
  if(java) return /^new /.test(n) ? 'constructor' : 'method';
  return fr && (fr.vars || []).some(([v])=> v==='self') ? 'method' : 'function';
}
/* LR2-EDU-002: lines that change nothing in memory still do something: say what (control flow, a finished call, an
   import, a file write). Returns null when none of these fits; the plain "nothing changed" sentence is the last resort. */
export function coQuiet(st, pv, T, k){
  const {lg} = coLesson(), java = lg==='java', P = java ? 'Java' : 'Python';
  const src = coCode().split('\n'), raw = src[st.line-1] || '', s = raw.trim();
  const ind = t => (t||'').length - (t||'').trimStart().length;
  const nx = st.next ? (src[st.next-1] || '') : '', inside = st.next > st.line && ind(nx) > ind(raw);
  const c = t => `<code>${esc(t)}</code>`;
  /* the most recent error in this run, for except / catch lines */
  const lastErr = ()=>{ for(let i = k - 1; i >= 0; i--){ const e = T[i].caught || T[i].raised; if(e) return String(e).split(':')[0]; } return ''; };
  /* back on the line that made a call, which has now finished */
  if(pv.ev==='return' && pv.next===st.line){
    const fr = pv.frames[pv.frames.length-1], nm = fr.name.replace(/^new /, ''), kind = coKind(fr);
    if(nx.trim().startsWith('.')) return {label: nm, talk:`${nm} handed something back; the chain carries on with it.`, say:`The ${kind} ${c(nm)} has finished and handed back its result. Nothing stores it yet: the next call in the chain, on line ${st.next}, works on it straight away.`};
    const kept = fr.ret && !(fr.ret.p==='None' || fr.ret.p==='null') ? `It handed back ${esc(coText(fr.ret, pv))}, and this line does not keep it, so that value is dropped.` : java ? (kind==='constructor' ? '' : `It is a ${c('void')} method, so there is no value to keep.`) : `It handed back ${c('None')}, which nothing keeps.`;
    return {label: nm, talk:`Back from ${nm}.`, say:`The call to ${c(nm)} is complete and its frame is gone, so the program is back on line ${st.line}. ${kept} Whatever the ${kind} changed inside objects stays changed; the stage already shows it.`.replace(/\s+/g, ' ').trim()};
  }
  if(/^try\s*(:|\{)/.test(s)) return {label:'try', talk:'Trying the lines below.', say:`${P} starts the ${c('try')} block. If any line inside it raises an error, ${P} leaves the block at once and looks for a matching ${c(java ? 'catch' : 'except')}; if nothing goes wrong, those blocks are skipped.`};
  let m;
  if((m = s.match(/^except\s+\(?([\w., ]+?)\)?(\s+as\s+\w+)?\s*:$/)) || (m = s.match(/^(?:\}\s*)?catch\s*\(\s*([\w.| ]+?)\s+\w+\s*\)/))){
    const want = m[1].trim(), err = lastErr();
    return inside ? {label:'Exception', talk:`It is ${want}: handled here.`, say:`The error ${err ? 'is <b>' + esc(err) + '</b>, which' : ''} matches ${c(want)}, so this block runs and the program carries on instead of crashing.`.replace(/error\s+matches/, 'error matches')}
      : {label:'Exception', talk:`Not ${want}. Try the next one.`, say:`The error ${err ? 'is <b>' + esc(err) + '</b>, not' : 'is not'} ${c(want)}, so ${P} skips this block and checks the next ${c(java ? 'catch' : 'except')}.`};
  }
  if((m = s.match(/^match\s+(.+?)\s*:$/))){ const v = coVarText(st, m[1]);
    return {label:'match', talk:`What is ${m[1]}?${v ? ' ' + v + '.' : ''}`, say:`${c('match')} takes ${c(m[1])}${v ? ' (' + esc(v) + ')' : ''} and compares it with each ${c('case')} below, top to bottom, until one fits.`}; }
  if((m = s.match(/^case\s+(.+?)\s*:$/))) return inside ? {label:'case', talk:`It fits ${m[1]}.`, say:`The value fits ${c(m[1])}, so this case's block runs; the cases below it are skipped.`}
      : {label:'case', talk:`Not ${m[1]}.`, say:`The value does not fit ${c(m[1])}, so ${P} moves on to the next ${c('case')}.`};
  if((m = s.match(/^from\s+([\w.]+)\s+import\s+(.+)$/))) return {label:'import', talk:`Now I can use ${m[2]}.`, say:`${P} loads the ${c(m[1])} module and makes ${m[2].split(/\s*,\s*/).map(c).join(', ')} usable by name in this program. Modules are not drawn on the stage, so the picture stays the same.`};
  if((m = s.match(/^import\s+([\w.]+)/))) return {label:'import', talk:`Now I can use ${m[1]}.`, say:`${P} loads the ${c(m[1])} module, so this program can use what is inside it as ${c(m[1] + '.name')}. Modules are not drawn on the stage, so the picture stays the same.`};
  if(/^continue\s*;?$/.test(s)) return {label:'continue', talk:'Skip the rest of this round.', say:`${c('continue')} skips the rest of the loop body. The loop goes straight back to line ${st.next} for its next round.`};
  if(/^break\s*;?$/.test(s)) return {label:'break', talk:'Leave the loop now.', say:`${c('break')} ends the loop at once, even though it could have gone round again. The program carries on at line ${st.next}.`};
  if(/^pass$/.test(s)) return {label:'pass', talk:'Nothing to do here.', say:`${c('pass')} does nothing: it only holds the place where a block must be.`};
  if((m = s.match(/^(\w+)\.write\(/))) return {label:'File', talk:'Written to the file.', say:`${c(m[1] + '.write()')} adds the text to the file. The file lives on the disk, not in the program's memory, so the stage does not change.`};
  /* the middle of a value written over several lines: it is stored once the last line of it is read */
  const before = (src[st.line-2] || '').trim();
  if(/^[\[\{('"\d]/.test(s) || /[,(\[{]$/.test(before)) return {label:'Reading', talk:'Still reading the value.', say:`This line is part of a value that starts higher up and spans several lines. ${P} stores it once the whole value has been read.`};
  /* an assignment that wrote back what was already there */
  if(/^[\w\[\]., ]+\s=[^=]/.test(s) && !/[{(]\s*$/.test(s) && !/\bswitch\b|\bnew\b/.test(s)) return {label:'Same value', talk:'Same values as before.', say:'This assignment ran, but it put back the values that were already there (here both sides name the same thing), so nothing on the stage changes.'};
  return null;
}
export function coVarText(st, name){ const fr = st.frames[st.frames.length-1]; const v = fr && fr.vars.find(([n])=> n===name); return v ? coText(v[1], st) : ''; }

/* Lines that ask a question (if, elif, while, for): say which way the program went, from where it went next. */
export function coQuestion(st){
  if(st.ev!=='line' || !st.next) return null;
  const {lg} = coLesson(), src = coCode().split('\n'), raw = src[st.line-1] || '', s = raw.trim().replace(/^\}\s*/,'');
  const ind = t => (t||'').length - (t||'').trimStart().length;
  const inside = st.next > st.line && ind(src[st.next-1]) > ind(raw);
  const T = lg==='java' ? 'true' : 'True', F = lg==='java' ? 'false' : 'False';
  let m;
  const cond = t => t.replace(/^(else\s+)?(if|elif|while)\s*/,'').replace(/\s*[:{]\s*$/,'').replace(/^\((.*)\)$/,'$1');
  if(/^(if|elif|else if)\b/.test(s)){ const c = cond(s);
    return ch=>({label: lg==='java' ? 'Condition' : 'Question', talk: `Is ${c}? ${inside ? T : F}.`, say: inside ? `<code>${esc(c)}</code> is <b>${T}</b>, so the indented block under it runs next.` : `<code>${esc(c)}</code> is <b>${F}</b>, so the block under it is skipped and line ${st.next} runs next.`}); }
  if(/^while\b/.test(s)){ const c = cond(s);
    return ch=>({label:'Loop', talk: `Is ${c}? ${inside ? T + '. Go round again.' : F + '. The loop ends.'}`, say: inside ? `The loop checks <code>${esc(c)}</code> before every round. It is <b>${T}</b>, so the loop body runs.` : `<code>${esc(c)}</code> is now <b>${F}</b>, so the loop stops and the program moves on to line ${st.next}.`}); }
  if((m = s.match(/^for\s+(.+?)\s+in\s+(.+?):$/))){ const v = m[1], src2 = m[2];
    return ch=>{ const c = ch.find(x=>x.who && v.split(/\s*,\s*/).includes(x.who));
      const val = c ? c.talk.replace(/^I (am new, and I point at|am new\. I hold|hold|point at) /,'').replace(/ now\.$|\.$/,'') : '';
      return inside ? {label:'Loop', talk: c ? `Next item: ${v} = ${val}.` : `Next round.`, say: `<code>for</code> takes the next item from <code>${esc(src2)}</code> and ties <code>${esc(v)}</code> to it, then runs the loop body.`}
        : {label:'Loop', talk:'No items left. The loop ends.', say:`Every item of <code>${esc(src2)}</code> has had its turn, so the loop is finished and line ${st.next} runs next.`}; }; }
  if((m = s.match(/^for\s*\((.*)\)\s*\{?$/))){ const parts = m[1].split(';'), c = (parts[1]||'').trim(), each = m[1].includes(':') && parts.length===1;
    if(each){ const v = m[1].split(':')[0].trim().split(/\s+/).pop(), coll = m[1].split(':')[1].trim();
      return ch=> inside ? {label:'Loop', talk:`Next item from ${coll}.`, say:`The enhanced for loop gives <code>${esc(v)}</code> the next item of <code>${esc(coll)}</code>, then runs the body.`} : {label:'Loop', talk:'No items left. The loop ends.', say:`Every item has had its turn, so the loop is finished.`}; }
    return ch=>{ const nv = ch.map(x=>x.who+' = '+x.talk.replace(/^I (am new\. I hold|hold) /,'').replace(/ now\.$|\.$/,'')).join(', ');
      return {label:'Loop', talk: `${nv ? nv + '. ' : ''}Is ${c}? ${inside ? T + '.' : F + '. The loop ends.'}`, say: inside ? `${nv ? 'The update part ran (' + esc(nv) + '). ' : ''}Then the loop checks <code>${esc(c)}</code>. It is <b>${T}</b>, so the body runs.` : `<code>${esc(c)}</code> is <b>${F}</b> now, so the loop stops and line ${st.next} runs next.`}; }; }
  return null;
}
export function coText(v, st){ if(!v) return ''; if('p' in v) return v.p; const o = st.heap[v.r]; return o ? coObjName(o) : 'an object'; }
export function coObjName(o){
  if(!o) return 'an object';
  if(o.t==='obj') return o.cls==='iterator' ? 'an iterator' : `a ${o.cls} object`; if(o.t==='class') return `the class ${o.name}`; if(o.t==='func') return `the function ${o.name}`;
  if(o.t==='array') return `an ${o.cls} array`; if(o.t==='list') return o.cls ? `an ${o.cls}` : 'a list';
  if(o.t==='dict') return o.cls ? `a ${o.cls}` : 'a dict'; if(o.t==='tuple') return 'a tuple'; if(o.t==='set') return o.cls ? `a ${o.cls}` : 'a set';
  return o.text || 'an object';
}
export function coChanges(pv, st){
  const out = [], fi = st.frames.length-1, f = st.frames[fi], pf = pv.frames[fi];
  if(f){
    const old = new Map((pf && pf.name===f.name ? pf.vars : []).map(([n,v])=>[n, v]));
    f.vars.forEach(([n,v])=>{
      const o = old.get(n);
      if(!o) out.push({who:n, label:n, talk: 'r' in v ? `I am new, and I point at ${coText(v, st)}.` : `I am new. I hold ${v.p}.`, say:`The name <code>${esc(n)}</code> is made and tied to ${'r' in v ? esc(coText(v, st)) : '<code>'+esc(v.p)+'</code>'}.`});
      else if(JSON.stringify(o)!==JSON.stringify(v)) out.push({who:n, label:n, talk: 'r' in v ? `I point at ${coText(v, st)} now.` : `I hold ${v.p} now.`, say:`<code>${esc(n)}</code> changed: it was ${'p' in o ? '<code>'+esc(o.p)+'</code>' : esc(coText(o, pv))}.`});
    });
  }
  Object.keys(st.heap).forEach(r=>{ const a = st.heap[r], b = pv.heap[r]; if(b && JSON.stringify(a)!==JSON.stringify(b)) out.push({obj:r, label: coObjName(a).replace(/^(a|an|the) /,''), talk:'My contents changed.', say:`${esc(coObjName(a))} was changed in place.`}); });
  return out;
}

/* ---------------- guess first ---------------- */
export function coAsk(A){
  const cap = $('#co-cap');
  cap.innerHTML = `<div class="sd-ask"><div class="sd-ask-h">Guess before you look</div><p class="sd-ask-q">${coFmt(A.q)}</p><div class="sd-ask-opts">${A.options.map((o,i)=>`<button type="button" class="sd-opt-btn" data-a="${i}">${coFmt(o)}</button>`).join('')}</div></div>`;
  cap.querySelectorAll('[data-a]').forEach(b=> b.onclick = ()=>{ const k = co.pending; co.answers[co.id+'|'+co.tryIdx+'|'+k] = +b.dataset.a; co.pending = 0; coGo(k, true); });
  coButtons(coTrace().length);
  const f = cap.querySelector('[data-a]'); if(f) f.focus({preventScroll:true});
  $('#co-bubble').hidden = true;
}
export function coAskResult(A, pick){
  const ok = pick===A.answer;
  return `<div class="sd-ask-res ${ok?'ok':'no'}"><b>${ok?'Right.':'Not quite.'}</b> ${ok?'':`You picked “${coFmt(A.options[pick])}”. The answer is “${coFmt(A.options[A.answer])}”. `}${coFmt(A.why||'')}</div>`;
}

/* ---------------- the end: recap and a final check ---------------- */
export function coEnd(){
  const {l, lg} = coLesson(), all = coAll(lg), i = all.findIndex(x=>x.l.id===l.id), next = all[i+1];
  if(co.tryIdx>=0) return `<div class="co-done"><p>That was the changed program. Compare its last step with the original's, or pick another version above the code.</p></div>`;
  const asks = l.ask||[], A = coAskAt(), keys = Object.keys(A);
  const right = keys.filter(k=>co.answers[co.id+'|-1|'+k]===A[k].answer).length;
  const C = l.check;
  let h = `<div class="co-done"><h3>What just happened</h3><p>${coFmt(l.recap)}</p>${keys.length ? `<p class="co-score">You guessed <b>${right} of ${keys.length}</b> right${right===keys.length ? '. Nicely done.' : '. Press Restart to try them again.'}</p>` : ''}</div>`;
  if(C){
    h += `<div class="co-check"><div class="sd-ask-h">Check yourself: new code, same idea</div><pre class="co-check-code">${coHl(C.code.replace(/^\n/,''), lg)}</pre><p class="sd-ask-q">${coFmt(C.q)}</p><div class="sd-ask-opts">${C.options.map((o,j)=>`<button type="button" class="sd-opt-btn${co.check===j ? (j===C.answer?' ok':' no') : ''}" data-check="${j}">${coFmt(o)}</button>`).join('')}</div>${co.check!==null ? `<div class="sd-ask-res ${co.check===C.answer?'ok':'no'}">${coFmt(C.why[co.check])}</div>` : ''}</div>`;
  }
  /* LR2-UX-001: every Python lesson ends with "Now try it": its practice problem, or else its own program in the side
     editor to change and run. Java waits for the Java runner (code cannot run yet), so Java keeps the check above. */
  const probs = typeof PROB_BY_REVIEW!=='undefined' && PROB_BY_REVIEW[l.id] || [];
  probs.forEach(p=>{ h += `<div class="tl-prac co-prac"><span>Now try it: <b>${esc(p.title)}</b></span><button type="button" class="btn primary" data-pprob="${esc(p.id)}">Solve it here</button></div>`; });
  if(!probs.length && lg==='py') h += `<div class="tl-prac co-prac"><span>Now try it: <b>change this program and run it</b></span><button type="button" class="btn primary" id="co-tryown">Open it in the editor</button></div>`;
  if(l.try && l.try.length) h += `<p class="co-trynote">Now change the program: pick a <b>Try</b> version above the code and run it again.</p>`;
  if(next) h += `<button type="button" class="btn-primary co-next-btn" id="co-next-end">Next lesson: ${esc(next.l.title)}<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>`;
  return h;
}
export function coBindEnd(){
  document.querySelectorAll('#co-endcard [data-check]').forEach(b=> b.onclick = ()=>{ co.check = +b.dataset.check; coCaption(co.k, coAskAt()); });
  document.querySelectorAll('#co-endcard [data-pprob]').forEach(b=> b.onclick = ()=> tryOpen({prob:b.dataset.pprob}));
  const ow = $('#co-tryown'); if(ow){ const {l} = coLesson(); ow.onclick = ()=> tryOpen({code:l.code.replace(/^\n/, ''), title:'Lesson: ' + l.title, py:true}); }
  const nb = $('#co-next-end'); if(nb){ const {l, lg} = coLesson(), all = coAll(lg), i = all.findIndex(x=>x.l.id===l.id); nb.onclick = ()=> coOpen(all[i+1].l.id); }
}

/* ---------------- code ---------------- */
export const CO_KW = {
  py: 'False|None|True|and|as|assert|break|class|continue|def|del|elif|else|except|finally|for|from|global|if|import|in|is|lambda|nonlocal|not|or|pass|raise|return|try|while|with|yield|self|print',
  java: 'abstract|boolean|break|byte|case|catch|char|class|continue|default|do|double|else|enum|extends|final|finally|float|for|if|implements|import|instanceof|int|interface|long|new|null|package|private|protected|public|record|return|short|static|super|switch|this|throw|throws|try|void|while|var|true|false'
};
export function coHl(src, lg){
  const re = new RegExp(`(${lg==='java' ? '\\/\\/.*$' : '#.*$'})|("(?:[^"\\\\]|\\\\.)*"|'(?:[^'\\\\]|\\\\.)*')|\\b(${CO_KW[lg]})\\b|\\b(\\d+(?:\\.\\d+)?)\\b|\\b([A-Z][A-Za-z0-9_]*)\\b`, 'gm');
  let out = '', last = 0, m;
  while((m = re.exec(src))){
    out += esc(src.slice(last, m.index));
    const cls = m[1] ? 'tok-com' : m[2] ? 'tok-str' : m[3] ? 'tok-kw' : m[4] ? 'tok-num' : 'tok-type';
    out += `<span class="${cls}">${esc(m[0])}</span>`;
    last = re.lastIndex;
  }
  return out + esc(src.slice(last));
}
export function coFlow(){ const {l} = coLesson(); return co.tryIdx>=0 ? l.try[co.tryIdx].flow : l.flow; }
export function coRenderCode(k){
  const {l, lg} = coLesson(), T = coTrace(), st = k ? T[k-1] : null;
  const lines = coCode().replace(/\n$/,'').split('\n'), pseudo = l.pseudo || [];
  const ran = st ? st.line : 0, nxt = st ? st.next : (T[0] ? T[0].line : 1), live = co.k < T.length;
  const calling = st && st.ev==='call';
  const view = co.codeView || store.get('lr.course.view') || 'code';
  document.querySelectorAll('.co-views [data-view]').forEach(b=> b.setAttribute('aria-selected', b.dataset.view===view));
  const box = $('#co-code');
  box.dataset.view = view;
  if(view==='flow'){
    box.innerHTML = `<div class="fl-wrap">${flChart(coFlow(), lg, {ran, next: live ? nxt : -1})}</div><p class="fl-key"><span class="k-ran"></span>just ran <span class="k-next"></span>runs next. Diamonds are questions: follow <b>${lg==='java'?'true':'True'}</b> or <b>${lg==='java'?'false':'False'}</b>.</p>`;
    const r = box.querySelector('.fl-box.ran, .fl-q.ran'); if(r && innerWidth>760){ const bb = box.getBoundingClientRect(), rb = r.getBoundingClientRect(); if(rb.top < bb.top || rb.bottom > bb.bottom) box.scrollTop += rb.top - bb.top - bb.height/3; }
  } else {
    box.innerHTML = `<pre class="co-pre${view==='both'?' both':''}" style="--cw:${Math.max(...lines.map(t=>t.length))}" aria-label="${coLangName(lg)} program">${lines.map((t,i)=>{
      const n = i+1, cls = (n===ran ? (calling ? ' is-call' : st.ev==='error' ? ' is-err' : ' is-ran') : '') + (n===nxt && live ? ' is-next' : '');
      const tag = n===ran ? `<span class="co-tag">${calling ? 'calling' : st.ev==='error' ? 'error' : 'just ran'}</span>` : n===nxt && live ? '<span class="co-tag nx">next</span>' : '<span></span>';
      const en = view==='both' ? `<span class="co-en">${t.trim() && pseudo[i] ? coFmt(pseudo[i]) : ''}</span>` : '';
      return `<div class="co-ln${cls}"><span class="n">${n}</span><span class="t">${coHl(t, lg) || ' '}</span>${en}${tag}</div>`;
    }).join('')}</pre>`;
    const r = box.querySelector('.is-ran, .is-call, .is-err'); if(r && innerWidth>760){ const bb = box.getBoundingClientRect(), rb = r.getBoundingClientRect(); if(rb.top < bb.top || rb.bottom > bb.bottom) box.scrollTop += rb.top - bb.top - bb.height/3; }
  }
  document.querySelectorAll('.co-tries [data-try]').forEach(b=> b.setAttribute('aria-selected', +b.dataset.try===co.tryIdx));
}

/* ---------------- where the line is looking: loop position and indexed reads ----------------
   Worked out from the real trace and the source line, and only drawn when it checks out:
   the loop variable must equal the item the count points at, an index must be in range. */
export function coBlockEnd(src, h){
  const ind = t => t.length - t.trimStart().length, base = ind(src[h-1]||'');
  let e = h;
  for(let i=h; i<src.length; i++){ const t = src[i]; if(!t.trim()){ continue; } if(ind(t) > base) e = i+1; else { if(/^\s*\}/.test(t) && ind(t)===base) e = i+1; break; } }
  return e;
}
export function coLookup(st, name){
  const top = st.frames[st.frames.length-1], g = st.frames[0];
  const v = (top && top.vars.find(([n])=>n===name)) || (g && g!==top && g.vars.find(([n])=>n===name));
  return v ? v[1] : null;
}
export const CO_FOR = [/^for\s+([A-Za-z_]\w*)\s+in\s+([A-Za-z_][\w.]*)\s*:$/, /^for\s*\(\s*(?:final\s+)?[\w<>\[\], ?]+?\s+([A-Za-z_]\w*)\s*:\s*([A-Za-z_]\w*)\s*\)\s*\{?$/];
export function coForAt(src, line){ const s = (src[line-1]||'').trim().replace(/^\}\s*/,''); for(const re of CO_FOR){ const m = s.match(re); if(m) return m; } return null; }
/* A for-each header step: which item the loop is on, counted from the real run since the loop was entered. */
export function coLoopAt(k){
  const T = coTrace(), st = T[k-1]; if(!st || (st.ev!=='line' && st.ev!=='end')) return null;
  const src = coCode().split('\n'), m = coForAt(src, st.line); if(!m) return null;
  const ref = coLookup(st, m[2]), r = ref && 'r' in ref && st.heap[ref.r] && st.heap[ref.r].items && st.heap[ref.r].t!=='set' ? String(ref.r) : null;
  if(!r) return null;
  const depth = st.frames.length, end = coBlockEnd(src, st.line); let n = 0;
  for(let j=k-1;j>=0;j--){ const t = T[j];
    if(t.frames.length > depth || (t.ev!=='line' && t.ev!=='end')) continue;
    if(t.frames.length < depth) break;
    if(t.line===st.line) n++;
    else if(t.line < st.line || t.line > end) break; }
  const items = st.heap[r].items, ind = x => (x||'').length - (x||'').trimStart().length;
  const inside = st.ev==='line' && st.next > st.line && st.next <= end && ind(src[st.next-1]) > ind(src[st.line-1]);
  const v = coLookup(st, m[1]);
  if(inside && n>=1 && n<=items.length && v && JSON.stringify(items[n-1])===JSON.stringify(v)) return {r, idx:n-1, len:items.length, v:m[1], coll:m[2], line:st.line};
  if(!inside && n===items.length+1) return {r, idx:items.length, len:items.length, v:m[1], coll:m[2], line:st.line, end:true};
  return null;
}
/* Index variables: names the program uses inside [ ], plus the usual names for the ends of a range. */
export const CO_RANGE_NAMES = ['lo','hi','low','high','left','right','start','end'];
export function coPtrNames(){
  const code = coCode().replace(/#.*$|\/\/.*$/gm,''), set = new Set(), re = /[A-Za-z_]\w*\s*\[\s*([A-Za-z_]\w*)\s*\]/g; let m;
  while((m = re.exec(code))) set.add(m[1]);
  if(set.size) CO_RANGE_NAMES.forEach(n=>{ if(new RegExp('\\b'+n+'\\b').test(code)) set.add(n); });
  return set;
}
/* An index variable just changed: say which slot it now picks out. */
export function coPointsAt(st, who){
  if(!who || !coLayout || !coLayout.ptr.has(who)) return '';
  const top = st.frames[st.frames.length-1], v = top && top.vars.find(([n])=>n===who); if(!v || !('p' in v[1]) || !/^-?\d+$/.test(v[1].p)) return '';
  const i = +v[1].p, seq = top.vars.find(([,x])=>'r' in x && st.heap[x.r] && st.heap[x.r].items && st.heap[x.r].t!=='set');
  if(!seq) return ''; const items = st.heap[seq[1].r].items;
  if(i>=0 && i<items.length) return ` On the stage, <code>${esc(who)}</code> now points at slot ${i} of <code>${esc(seq[0])}</code>, which holds <code>${esc(coText(items[i], st))}</code>.`;
  if(i===items.length || i===-1) return ` That is just past the edge of <code>${esc(seq[0])}</code>, so it no longer picks out a slot.`;
  return '';
}
/* Which slots of sequence r the index variables of the running frame point at (only whole numbers in range). */
export function coPointers(st, r, len){
  const top = st.frames[st.frames.length-1]; if(!top || !coLayout || !coLayout.ptr.size) return [];
  if(!top.vars.some(([,v])=>'r' in v && String(v.r)===r)) return [];
  const at = {};
  top.vars.forEach(([n,v])=>{ if(!coLayout.ptr.has(n) || !('p' in v) || !/^-?\d+$/.test(v.p)) return; const i = +v.p; if(i<0 || i>len) return; (at[i] = at[i] || []).push(n); });
  return Object.keys(at).map(i=>({i:+i, names:at[i]}));
}
/* The loop variable still holds the item, and the sequence was not changed under it. */
export function coSameItem(a, b, lp){ const v = coLookup(b, lp.v), o = b.heap[lp.r]; return v && o && o.items && JSON.stringify(o.items[lp.idx])===JSON.stringify(v); }
export function coFocus(k){
  const T = coTrace(), st = k ? T[k-1] : null, out = {loop:null, reads:[]};
  if(!st || (st.ev!=='line' && st.ev!=='end')) return out;
  const src = coCode().split('\n'), raw = src[st.line-1] || '';
  out.loop = coLoopAt(k);
  if(!out.loop){  /* inside a loop body: keep showing the item this round is on */
    let h = 0; for(let i=1;i<st.line;i++) if(coForAt(src, i) && coBlockEnd(src, i) >= st.line) h = i;
    if(h){ const depth = st.frames.length, end = coBlockEnd(src, h);
      for(let j=k-2;j>=0;j--){ const t = T[j];
        if(t.frames.length > depth || t.ev!=='line') continue;
        if(t.frames.length < depth || t.line < h || t.line > end) break;
        if(t.line===h){ const lp = coLoopAt(j+1); if(lp && !lp.end && coSameItem(T[j], st, lp)) out.loop = lp; break; } } }
  }
  const re = /(^|[^\w.\]])([A-Za-z_]\w*)\s*\[\s*([A-Za-z_]\w*|-?\d+|'[^']*'|"[^"]*")\s*\]/g;
  const code = raw.replace(/#.*$|\/\/.*$/,'');
  let x;
  while((x = re.exec(code))){
    const ref = coLookup(st, x[2]); if(!ref || !('r' in ref)) continue;
    const o = st.heap[ref.r], key = x[3]; if(!o) continue;
    let val = null;
    if(/^-?\d+$/.test(key)) val = +key;
    else if(/^['"]/.test(key)) val = key.slice(1,-1);
    else { const kv = coLookup(st, key); if(!kv || !('p' in kv)) continue; val = /^-?\d+$/.test(kv.p) ? +kv.p : kv.p.replace(/^['"]|['"]$/g,''); }
    if(o.items && o.t!=='set' && typeof val==='number'){ const i = val<0 && coLesson().lg==='py' ? o.items.length+val : val; if(i>=0 && i<o.items.length) out.reads.push({r:String(ref.r), idx:i, text:x[2]+'['+key+']', lit:/^-?\d+$/.test(key), val:coText(o.items[i], st)}); }
    else if(o.entries){ const i = o.entries.findIndex(([kk])=>'p' in kk && kk.p.replace(/^['"]|['"]$/g,'')===String(val)); if(i>=0) out.reads.push({r:String(ref.r), entry:i, text:x[2]+'['+key+']', val:coText(o.entries[i][1], st)}); }
  }
  return out;
}

/* ---------------- the stage ---------------- */
export let coLayout = null;
export const CO_CW = 46, CO_ROW = 32, CO_FW = 232, GAP = 44;
export function coObjSize(o){
  if(!o) return {w:120, h:40};
  if(o.t==='list'||o.t==='tuple'||o.t==='array'||o.t==='set') return {w: Math.max(1,o.items.length)*CO_CW + 16, h: 84};
  if(o.t==='dict') return {w: 196, h: 34 + Math.max(1,o.entries.length)*CO_ROW};
  if(o.t==='obj' || (o.t==='func' && o.fields)) return {w: 210, h: 34 + Math.max(1,o.fields.length)*CO_ROW};
  if(o.t==='class') return {w: 200, h: Math.max(66, 34 + o.methods.length*26 + o.fields.length*CO_ROW + 6)};
  return {w: 140, h: 40};
}
/* One layout for the whole run, so nothing jumps around between steps. */
export function coBuildLayout(){
  const T = coTrace(), size = {}, level = {}, parent = {}, order = [], ptr = coPtrNames();
  T.forEach((st, si)=>{
    const seen = new Set();
    const visit = (v, lv, par)=>{ if(!v || !('r' in v)) return; const r = String(v.r), o = st.heap[r]; if(!o) return;
      if(seen.has(r)) return; seen.add(r);  /* objects can point back at themselves */
      if(!(r in level)){ level[r] = lv; parent[r] = par; order.push(r); } else if(lv < level[r]){ level[r] = lv; parent[r] = par; }
      const s = coObjSize(o); if(ptr.size && o.items && o.t!=='set') s.h += 22; size[r] = {w: Math.max(size[r]?size[r].w:0, s.w), h: Math.max(size[r]?size[r].h:0, s.h)};
      coKids(o).forEach(c=>visit(c, lv+1, r)); };
    if(coLesson().lg==='java') Object.keys(st.heap).forEach(r=>{ if(st.heap[r].t==='class') visit({r}, 0, null); });  /* classes with static fields, placed first */
    st.frames.forEach(f=>{ f.vars.forEach(([,v])=>visit(v, 0, null)); if(f.ret) visit(f.ret, 0, null); });
  });
  const cols = {}; order.forEach(r=>{ (cols[level[r]] = cols[level[r]] || []).push(r); });
  const pos = {}; let x = CO_FW + 72, maxY = 0;
  Object.keys(cols).sort((a,b)=>a-b).forEach(lv=>{
    let y = 40, w = 0;
    cols[lv].forEach(r=>{
      const p = parent[r]; if(p && pos[p]) y = Math.max(y, pos[p].y);
      pos[r] = {x, y}; y += size[r].h + 34; w = Math.max(w, size[r].w);
    });
    maxY = Math.max(maxY, y); x += w + 70;
  });
  let fh = 40; T.forEach(st=>{ let y = 40; st.frames.forEach(f=>{ y += 40 + Math.max(1,f.vars.length)*CO_ROW + 16 + 18; }); fh = Math.max(fh, y); });
  return {pos, size, ptr, W: Math.max(760, x - 40), H: Math.max(320, maxY + 10, fh + 10)};
}
export function coKids(o){
  if(!o) return [];
  if(o.items) return o.items; if(o.entries) return [].concat(...o.entries); if(o.fields) return o.fields.map(f=>f[1]);
  return [];
}
export function coDraw(k, animate){
  const T = coTrace(), st = k ? T[k-1] : {frames:[], heap:{}, out:''}, pv = k>1 ? T[k-2] : {frames:[], heap:{}, out:''};
  const {lg} = coLesson();
  if(!coLayout) coLayout = coBuildLayout();
  const L = coLayout, svg = $('#co-svg');
  svg.setAttribute('viewBox', `0 0 ${L.W} ${L.H}`);
  coRenderCode(k);
  const anchors = {}, wires = [], F = coFocus(k);
  let h = `<defs><marker id="co-ah" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="co-ah"/></marker></defs>`;
  h += `<text class="co-area" x="16" y="22">${lg==='java' ? 'Stack' : 'Names'}</text><text class="co-area" x="${CO_FW+72}" y="22">${lg==='java' ? 'Heap' : 'Objects'}</text>`;
  h += `<line class="co-divider" x1="${CO_FW+40}" y1="10" x2="${CO_FW+40}" y2="${L.H-10}"/>`;
  /* frames */
  let y = 40;
  const pvTop = pv.frames.length;
  st.frames.forEach((f, i)=>{
    const rows = Math.max(1, f.vars.length), fhh = 40 + rows*CO_ROW + 10, x = 16 + i*6;
    const active = i===st.frames.length-1, fresh = animate && i>=pvTop;
    const pf = pv.frames[i] && pv.frames[i].name===f.name ? pv.frames[i] : null;
    const prevVars = new Map((pf ? pf.vars : []).map(([n,v])=>[n, JSON.stringify(v)]));
    h += `<g class="co-frame${active?' on':''}${fresh?' born':''}" data-key="f${i}">`;
    h += `<rect class="co-side" x="${x+5}" y="${y+6}" width="${CO_FW-6*i}" height="${fhh}" rx="10"/><rect class="co-face" x="${x}" y="${y}" width="${CO_FW-6*i}" height="${fhh}" rx="10"/>`;
    h += `<text class="co-fname" x="${x+14}" y="${y+24}">${esc(coFrameTitle(f, lg))}</text>`;
    if(!f.vars.length) h += `<text class="co-empty" x="${x+14}" y="${y+56}">no variables yet</text>`;
    f.vars.forEach(([n,v], j)=>{
      const ry = y + 36 + j*CO_ROW, sx = x + CO_FW - 6*i - 96, changed = animate && prevVars.has(n) && prevVars.get(n)!==JSON.stringify(v), isNew = animate && !prevVars.has(n) && !fresh;
      h += `<g class="co-var${changed?' chg':''}${isNew?' born':''}"><text class="co-vname" x="${x+14}" y="${ry+20}">${esc(n)}</text>`;
      h += coSlot(sx, ry+3, 84, 26, v, st, changed || isNew);
      h += `</g>`;
      anchors['v:'+i+':'+n] = {x: sx+42, y: ry+3, h: 26, right: sx+84};
      if('r' in v) wires.push({x1: sx+42, y1: ry+16, r: String(v.r), key:'v'+i+n, fresh: changed || isNew || fresh});
    });
    if(f.ret){ h += `<g class="co-ret born"><rect x="${x+CO_FW-6*i-112}" y="${y+fhh-4}" width="104" height="24" rx="12"/><text x="${x+CO_FW-6*i-60}" y="${y+fhh+12}" text-anchor="middle">returns ${esc(f.ret.p || coText(f.ret, st))}</text></g>`; }
    anchors['f:'+i] = {x: x+60, y, h: fhh, w: CO_FW-6*i};
    h += `</g>`;
    y += fhh + 18;
  });
  if(!st.frames.length) h += `<text class="co-empty" x="20" y="70">Nothing has run yet.</text>`;
  /* a for loop: a dotted line from the item it is on to the loop variable that now holds it */
  if(F.loop && !F.loop.end && L.pos[F.loop.r]){
    const fi = st.frames.length-1, a = anchors['v:'+fi+':'+F.loop.v] || anchors['v:0:'+F.loop.v], v = coLookup(st, F.loop.v);
    if(a && v && 'p' in v){ const p = L.pos[F.loop.r], sx = p.x + 8 + F.loop.idx*CO_CW + (CO_CW-6)/2, sy = p.y + 62, ex = a.right + 2, ey = a.y + 13;
      h += `<path class="co-take${animate ? ' draw' : ''}" d="M${sx} ${sy}C${sx} ${sy+40} ${ex+60} ${ey} ${ex} ${ey}" pathLength="1"/>`; }
  }
  /* objects */
  Object.keys(st.heap).forEach(r=>{
    const o = st.heap[r], p = L.pos[r]; if(!o || !p) return;
    const s = L.size[r], before = pv.heap[r], isNew = animate && !before;
    h += coObj(r, o, before, p.x, p.y, s, st, isNew, animate, wires, F);
    anchors['o:'+r] = {x: p.x + 50, y: p.y, h: s.h};
  });
  /* arrows */
  const wireSvg = wires.map(w=>{ const p = L.pos[w.r]; if(!p) return ''; const x2 = p.x - 2, y2 = p.y + 17; const dx = Math.max(40, (x2 - w.x1)/2);
    const d = x2 > w.x1 ? `M${w.x1} ${w.y1}C${w.x1+dx} ${w.y1} ${x2-dx} ${y2} ${x2} ${y2}` : `M${w.x1} ${w.y1}C${w.x1+60} ${w.y1+50} ${x2-60} ${y2-40} ${x2} ${y2}`;
    return `<path class="co-wire${w.fresh && animate ? ' draw' : ''}" d="${d}" pathLength="1" marker-end="url(#co-ah)"/><circle class="co-wdot" cx="${w.x1}" cy="${w.y1}" r="4"/>`; }).join('');
  svg.innerHTML = h + `<g class="co-wires">${wireSvg}</g>`;
  /* output */
  const out = $('#co-out'), old = pv.out || '', now = st.out || '';
  out.innerHTML = now.startsWith(old) && animate ? esc(old) + (now.length>old.length ? `<mark>${esc(now.slice(old.length))}</mark>` : '') : esc(now);
  if(!now) out.innerHTML = '<span class="co-out-empty">Nothing printed yet</span>';
  coBubble(k, anchors, st);
}
export function coFrameTitle(f, lg){
  if(f.name==='global') return 'Global names';
  if(lg==='java' && f.name==='main') return 'main';
  return f.name + '(' + ')';
}
export function coSlot(x, y, w, h, v, st, flash){
  if('r' in v) return `<rect class="co-slot ref${flash?' flash':''}" x="${x}" y="${y}" width="${w}" height="${h}" rx="6"/>`;
  const t = v.p.length > 11 ? v.p.slice(0,10)+'…' : v.p;
  return `<rect class="co-slot${flash?' flash':''}" x="${x}" y="${y}" width="${w}" height="${h}" rx="6"/><text class="co-val${/^['"]/.test(v.p)?' s':''}" x="${x+w/2}" y="${y+h/2+5}" text-anchor="middle">${esc(t)}</text>`;
}
export function coObj(r, o, before, x, y, s, st, isNew, animate, wires, F){
  const kind = o.t==='obj' || (o.t==='func' && o.fields) ? 'obj' : o.t==='class' ? 'cls' : (o.t==='dict' ? 'dict' : o.t==='func' || o.t==='other' || o.t==='gen' || o.t==='enum' ? 'misc' : 'seq');
  let h = `<g class="co-o k-${kind}${isNew?' born':''}" data-key="o${r}">`;
  const w = s.w, hh = s.h;
  const title = o.cls==='iterator' ? 'iterator' : o.t==='obj' ? `${o.cls} object` : o.t==='class' ? `class ${o.name}${o.base ? '('+o.base+')' : ''}` : o.t==='func' ? `function ${o.name}` : o.t==='gen' ? `generator ${o.name}` : o.t==='array' ? o.cls : o.cls ? o.cls : o.t;
  h += `<rect class="co-oside" x="${x+6}" y="${y+7}" width="${w}" height="${hh}" rx="10"/><rect class="co-oface" x="${x}" y="${y}" width="${w}" height="${hh}" rx="10"/>`;
  h += `<text class="co-otitle" x="${x+12}" y="${y+21}">${esc(title)}</text>`;
  const changedAt = (i, v)=> animate && before && JSON.stringify(coKids(before)[i])!==JSON.stringify(v);
  if(kind==='seq'){
    const items = o.items, PT = coPointers(st, r, items.length), at = n => { const p = PT.find(q=>q.names.includes(n)); return p ? p.i : null; };
    let lo = null, hi = null; [['lo','hi'],['low','high'],['left','right']].forEach(([a,b])=>{ if(lo===null && at(a)!==null && at(b)!==null){ lo = at(a); hi = at(b); } });
    if(!items.length) h += `<text class="co-empty" x="${x+12}" y="${y+56}">empty</text>`;
    items.forEach((v,i)=>{ const cx = x + 8 + i*CO_CW;
      const fl = animate && (!before || !before.items || i>=before.items.length || JSON.stringify(before.items[i])!==JSON.stringify(v));
      const out = lo!==null && (i < lo || i > hi);
      if(out) h += `<g class="co-gone">`;
      h += coSlot(cx, y+32, CO_CW-6, 30, v, st, fl && !isNew);
      if(out) h += `</g>`;
      if(o.t!=='set') h += `<text class="co-idx" x="${cx+(CO_CW-6)/2}" y="${y+77}" text-anchor="middle">${i}</text>`;
      if('r' in v) wires.push({x1: cx+(CO_CW-6)/2, y1: y+47, r: String(v.r), key:'o'+r+'i'+i, fresh: fl});
      const lp = F && F.loop && F.loop.r===r && F.loop.idx===i, rd = F && F.reads.find(q=>q.r===r && q.idx===i);
      if(lp || rd) h += `<rect class="co-cur${lp?' loop':''}" x="${cx-3}" y="${y+29}" width="${CO_CW}" height="36" rx="8"/>`; });
    PT.forEach(pt=>{ const px = x + 8 + pt.i*CO_CW + (CO_CW-6)/2;
      h += `<g class="co-ptr"><path d="M${px-5} ${y+87}L${px} ${y+81}L${px+5} ${y+87}z"/><text x="${px}" y="${y+100}" text-anchor="middle">${esc(pt.names.join(' '))}</text></g>`; });
    const L0 = F && F.loop && F.loop.r===r ? F.loop : null, RD = F ? F.reads.filter(q=>q.r===r && 'idx' in q) : [];
    if(L0 && L0.end){ const gx = x + w + 12;
      h += `<rect class="co-cur end" x="${gx}" y="${y+32}" width="${CO_CW-6}" height="30" rx="6"/><text class="co-idx" x="${gx+(CO_CW-6)/2}" y="${y+51}" text-anchor="middle">end</text>`; }
    let tag = L0 ? (L0.end ? `${L0.coll}: no items left, so the loop ends` : `${L0.v} = item ${L0.idx} · round ${L0.idx+1} of ${L0.len}`) : RD.length ? 'this line reads ' + RD.map(q=> q.lit ? `${q.text} = ${q.val}` : `${q.text}, slot ${q.idx} = ${q.val}`).join('; ') : '';
    if(lo!==null && !tag && (lo > 0 || hi < items.length-1)) tag = lo > hi ? 'lo passed hi: nothing left to search' : `still in play: slots ${lo} to ${hi}`;
    if(tag) h += `<text class="co-tag${L0 ? ' loop' : ''}" x="${x+4}" y="${y+hh+19}">${esc(tag)}</text>`;
  } else if(kind==='dict'){
    o.entries.forEach(([kk,v],i)=>{ const ry = y + 30 + i*CO_ROW;
      const bi = before && before.entries ? before.entries.findIndex(e=>JSON.stringify(e[0])===JSON.stringify(kk)) : -1;
      const fl = animate && !isNew && (bi<0 || JSON.stringify(before.entries[bi][1])!==JSON.stringify(v));
      h += coSlot(x+8, ry, 86, 26, kk, st, false) + coSlot(x+100, ry, 86, 26, v, st, fl);
      if('r' in v) wires.push({x1: x+143, y1: ry+13, r: String(v.r), key:'o'+r+'e'+i, fresh: fl});
      if(F && F.reads.some(q=>q.r===r && q.entry===i)) h += `<rect class="co-cur" x="${x+5}" y="${ry-3}" width="${w-10}" height="32" rx="8"/>`; });
    const RE = F ? F.reads.filter(q=>q.r===r && 'entry' in q) : [];
    if(RE.length) h += `<text class="co-tag" x="${x+4}" y="${y+hh+19}">${esc('this line reads ' + RE.map(q=>q.text + ' = ' + q.val).join('; '))}</text>`;
    if(!o.entries.length) h += `<text class="co-empty" x="${x+12}" y="${y+52}">empty</text>`;
  } else if(kind==='obj'){
    o.fields.forEach(([n,v],i)=>{ const ry = y + 30 + i*CO_ROW;
      const bi = before && before.fields ? before.fields.findIndex(e=>e[0]===n) : -1;
      const fl = animate && !isNew && (bi<0 || JSON.stringify(before.fields[bi][1])!==JSON.stringify(v));
      h += `<text class="co-fld" x="${x+12}" y="${ry+18}">${esc(n)}</text>` + coSlot(x+w-100, ry, 90, 26, v, st, fl);
      if('r' in v) wires.push({x1: x+w-55, y1: ry+13, r: String(v.r), key:'o'+r+'f'+n, fresh: fl}); });
    if(!o.fields.length) h += `<text class="co-empty" x="${x+12}" y="${y+54}">no fields yet</text>`;
  } else if(kind==='cls'){
    let ry = y + 30;
    o.fields.forEach(([n,v])=>{ const bf = before && before.fields ? before.fields.find(e=>e[0]===n) : null;
      const fl = animate && !isNew && (!bf || JSON.stringify(bf[1])!==JSON.stringify(v));
      h += `<text class="co-fld" x="${x+12}" y="${ry+18}">${esc(n)}</text>` + coSlot(x+w-100, ry, 90, 26, v, st, fl); ry += CO_ROW; });
    o.methods.forEach(m=>{ h += `<g class="co-meth"><rect x="${x+10}" y="${ry+2}" width="${w-20}" height="22" rx="11"/><text x="${x+22}" y="${ry+17}">${esc(m)}()</text></g>`; ry += 26; });
  }
  return h + '</g>';
}
/* The speech bubble: from the name or object that the step is about. */
export function coBubble(k, anchors, st){
  const b = $('#co-bubble'); if(!b) return;
  if(!k || co.pending){ b.hidden = true; return; }
  const note = coNote(k) || {}, auto = coAuto(k), talk = note.talk || auto.talk;
  const fi = st.frames.length-1, top = st.frames[fi];
  let a = null, label = note.who ? coWhoLabel(note.who) : auto.label;
  const who = note.who || (st.ev==='call' || st.ev==='return' ? null : (coChanges(k>1 ? coTrace()[k-2] : {frames:[],heap:{}}, st)[0]||{}).who);
  const autoObj = !note.who && (coChanges(k>1 ? coTrace()[k-2] : {frames:[],heap:{}}, st)[0]||{}).obj;
  if(who==='out' || (!who && !autoObj && st.ev==='line' && st.out !== (k>1 ? coTrace()[k-2].out : ''))){ a = 'out'; label = 'Output'; }
  else if(who){
    for(let i=fi;i>=0 && !a;i--){ const v = st.frames[i].vars.find(([n])=>n===who); if(v){ a = note.who && 'r' in v[1] && anchors['o:'+v[1].r] ? anchors['o:'+v[1].r] : anchors['v:'+i+':'+who]; } }
  } else if(autoObj){ a = anchors['o:'+autoObj]; }
  if(!a && top) a = anchors['f:'+fi];
  if(!a){ b.hidden = true; return; }
  b.innerHTML = `<b>${esc(label)}</b>${coFmt(talk)}`;
  coBubbleAt = null;
  b.hidden = false; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
  coPlaceBubble(b, a, st, anchors);
  coBubbleAt = ()=> { if(!b.hidden) coPlaceBubble(b, a, st, anchors); };
}
/* the step's words and notes are written after the drawing, which can change the fitted stage's height
   (LR2-VIS-002): coGo places the bubble again once the whole step is laid out */
let coBubbleAt = null;
function coPlaceBubble(b, a, st, anchors){
  const stage = $('#co-stage'), svg = $('#co-svg');
  if(!stage || !svg) return;
  if(a==='out'){ b.dataset.side = 'above'; b.style.left = '16px'; b.style.top = ''; b.style.bottom = '12px'; b.style.setProperty('--tail', '40px'); b.style.maxWidth = '340px'; return; }
  /* the drawing keeps its shape inside the svg box (centred, xMidYMid meet): on a fitted stage the box can be wider or
     taller than the drawing, so measure the drawn scale and offset rather than assume it fills the width */
  const box = svg.getBoundingClientRect(), sb = stage.getBoundingClientRect(), vb = svg.viewBox.baseVal, sc = Math.min(box.width / vb.width, box.height / vb.height);
  const ox = box.left - sb.left + (box.width - vb.width*sc)/2, oy = box.top - sb.top + (box.height - vb.height*sc)/2, px = ox + a.x*sc, py = oy + a.y*sc;
  b.style.bottom = ''; b.style.maxWidth = Math.min(300, sb.width - 24) + 'px';
  const bw = b.offsetWidth, bh = b.offsetHeight;
  /* Never cover the objects: try right of the name, then above, then below, and take the spot that hides the least. */
  const L = coLayout, boxes = Object.keys(st.heap).filter(r=>L.pos[r]).map(r=>({x: ox + L.pos[r].x*sc, y: oy + L.pos[r].y*sc, w: (L.size[r].w+8)*sc, h: (L.size[r].h+30)*sc}))
    .concat(st.frames.map((f, i)=> anchors['f:'+i]).filter(Boolean).map(f=>({x: ox + (f.x-60)*sc, y: oy + f.y*sc, w: f.w*sc, h: f.h*sc})));
  /* keep a small gap (G) from every object: the bubble pops in from a few pixels away and must not touch on the way */
  const G = 8, hides = (x, y)=> boxes.reduce((t, o)=> t + Math.max(0, Math.min(x+bw, o.x+o.w+G) - Math.max(x, o.x-G)) * Math.max(0, Math.min(y+bh, o.y+o.h+G) - Math.max(y, o.y-G)), 0)
    + (x < 4 || x + bw > sb.width - 4 || y < 4 || y + bh > sb.height - 4 ? 1e7 : 0);
  const cands = [];
  if(a.right){ const rx = ox + a.right*sc + 16, cy = py + (a.h*sc)/2, tt = Math.max(6, cy - bh/2); cands.push({side:'right', x: rx, y: tt, tailY: cy - tt}); }
  const left = Math.max(8, Math.min(sb.width - bw - 8, px - 30));
  cands.push({side:'above', x: left, y: py - bh - 14});
  cands.push({side:'below', x: left, y: py + (a.h||30)*sc + 14});
  let best = cands[0], bs = Infinity;
  cands.forEach(c=>{ const v = hides(c.x, c.y); if(v < bs){ bs = v; best = c; } });
  if(bs > 0){  /* every spot next to it hides something: use the nearest clear spot on the stage, without a tail */
    let near = Infinity;
    for(let y=8; y + bh < sb.height - 4; y += 16) for(let x=8; x + bw < sb.width - 4; x += 16){
      if(hides(x, y)) continue; const d = Math.hypot(x + bw/2 - px, y + bh/2 - py); if(d < near){ near = d; best = {side:'none', x, y}; } }
  }
  b.dataset.side = best.side; b.style.left = best.x + 'px'; b.style.top = best.y + 'px';
  if(best.side==='right') b.style.setProperty('--tail-y', best.tailY + 'px');
  else b.style.setProperty('--tail', Math.max(14, Math.min(bw-14, px - best.x)) + 'px');
}
document.addEventListener('keydown', e=>{
  if(typeof mode==='undefined' || mode!=='lesson' || co.view!=='lesson' || /INPUT|TEXTAREA|SELECT/.test((e.target.tagName||''))) return;
  if(e.key==='ArrowRight'){ e.preventDefault(); coStop(); coSyncPlay(); if(!co.pending) coGo(co.k+1, true); }
  else if(e.key==='ArrowLeft'){ e.preventDefault(); coStop(); coSyncPlay(); if(co.pending){ co.pending = 0; coGo(co.k,false); } else coGo(co.k-1, false); }
});
export let coResizeT = 0;
window.addEventListener('resize', ()=>{ clearTimeout(coResizeT); coResizeT = setTimeout(()=>{ if(typeof mode!=='undefined' && mode==='lesson' && co.view==='lesson' && co.id && !co.pending) coDraw(co.k, false); }, 120); });
window.LR_COURSE = { map: lg=>{ if(mode!=='lesson') setMode('lesson'); if(lang!==lg) setLang(lg); co.view = 'map'; renderCourse(); }, open: coOpen, go: k=>coGo(k, false), state: ()=>({...co}), trace: ()=>coTrace(), focus: k=>coFocus(k), code: ()=>coCode(), lessons: lg=> coAll(lg).map(x=> x.l) };
