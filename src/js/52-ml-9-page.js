/* 52-ml-9-page.js: the Machine Learning module (#/learnml).

   Content is data: content/ml/curriculum.toml (tracks in teaching order) and content/ml/lessons/*.toml, built into
   ML_DATA. A lesson uses the site's three-column desk. Left: the guide (the problem, why it matters, the idea, what to
   watch, then experiments, the Python, where ML uses it and optional questions). Centre: the live simulation, which
   starts stepping on its own. Right: the real arithmetic behind the step on screen, its numbers and a deeper note.

   Progress lives in localStorage like the rest of the site (lr.ml.<lesson id>): parts seen, whether the simulation
   reached its last step, quiz answers. */
import { $, esc, lrMark, lrRing, store } from './00-core.js';
import { lrFitStage, lrSteps } from './00a-steps.js';
import { lrHas, lrWith } from './00c-loader.js';
import { PAGES, mode, setMode } from './00d-modes.js';
import { lrAreaBack, lrTrack } from './07a-catalog.js';
import { routeSync } from './16-router.js';
import { DS_ICON, dsAfter, dsNarrow, dsReduce, dsTabKeys, kitGuessGate, kitQuizGuess } from './20k-kit.js';
import { dbBump } from './39-db-fx.js';
import { dbHero } from './39-db-look.js';
import { ML } from './52-ml-0-engine.js';
import { ML_ENGINES, ML_SIMS, mlNum, mlTween } from './52-ml-1-kit.js';
import { mlPlayRender, mlPlayStop, mlplGoalText } from './52-ml-9a-play.js';
import { mlChLeave, mlChOpen, mlPracticeRender } from './52-ml-9b-practice.js';
import { mlInterviewRender } from './52-ml-9c-interview.js';
import { ML_INTERVIEW } from './gen/interview.ML_INTERVIEW.js';
import { ML_DATA } from './gen/ml.ML_DATA.js';
/* LR2-VIS-001: the lesson's inputs start folded away (the stage must fit the window); once opened they stay open */
let mlInputsOpen = false;
export const MLD = ML_DATA;
export const ML_LES = {}; MLD.lessons.forEach(L=> ML_LES[L.id] = L);
/* LR2-EDU-006: the maths path is a reference track (ref): its lessons are taught inside the other tracks */
export const ML_TRACKS = MLD.tracks.filter(t=> !t.ref);
export const ML_ORDER = ML_TRACKS.flatMap(t=> t.lessons);
export const mlTrackOf = id => ML_TRACKS.find(t=> t.lessons.includes(id));
export const ml = { tab:'learn', chId:null, id:null, ch:'story', focus:false, open:{}, q:'', player:null, quiz:null };
export const mlP = id => { try{ return JSON.parse(store.get('lr.ml.' + id) || 'null') || {}; }catch(e){ return {}; } };
export const mlSave = (id, f)=>{ const p = mlP(id); f(p); p.at = Date.now(); store.set('lr.ml.' + id, JSON.stringify(p)); };
export const mlDone = id => !!mlP(id).watched;

/* ---------- the simulation player ---------- */
export function mlDwell(st){ const n = String(st.note || '').replace(/<[^>]+>/g, '').length; return Math.max(1500, Math.min(4200, 1000 + n*26)); }
export function mlPlayer(host, simId, o={}){
  const S = ML_SIMS[simId];
  const P = {S, id:simId, p:{}, run:null, i:0, play:false, timer:0, alive:true, err:''};
  S.controls.forEach(c=> P.p[c.k] = c.def);
  Object.assign(P.p, o.p || {});
  const q = s => host.querySelector(s);
  P.compute = ()=>{ try{ P.run = S.run(P.p); P.err = ''; }catch(e){ P.err = e.message; P.run = {steps:[{note:'These inputs could not run: ' + esc(e.message), view:null}]}; } P.i = Math.min(P.i, P.run.steps.length - 1); };
  P.stop = ()=>{ clearTimeout(P.timer); P.play = false; P.syncPlay(); };
  P.kill = ()=>{ P.stop(); P.alive = false; };
  P.start = ()=>{ if(!P.alive) return; if(P.i >= P.run.steps.length - 1) P.go(0, true); P.play = true; P.syncPlay(); P.tick(); };
  P.tick = ()=>{ clearTimeout(P.timer); if(!P.play) return; P.timer = setTimeout(()=>{ if(!P.play || !P.alive) return; if(P.i < P.run.steps.length - 1){ P.go(P.i + 1); P.tick(); } else P.stop(); }, mlDwell(P.run.steps[P.i])); };
  P.syncPlay = ()=>{ if(P.bar && P.run) P.bar.sync({k:P.i + 1, n:P.run.steps.length, playing:P.play}); };
  /* new inputs: run again from the first step so the learner sees the whole story with them */
  P.set = patch=>{ Object.assign(P.p, patch); P.compute(); P.drawControls(); P.go(0, true); if(!dsReduce()) P.start(); if(o.onSet) o.onSet(P); };
  P.go = (i, still)=>{
    if(!P.alive) return;
    const steps = P.run.steps; P.i = Math.max(0, Math.min(steps.length - 1, i)); const st = steps[P.i];
    const cv = q('.ml-canvas');
    let html = ''; try{ html = st.view==null ? `<p class="nq-err">${esc(P.err || 'Nothing to show.')}</p>` : S.draw(st.view, P.p); }catch(e){ html = `<p class="nq-err">${esc(e.message)}</p>`; }
    if(still){ if(cv._mlRaf) cancelAnimationFrame(cv._mlRaf); cv._mlRaf = 0; cv.innerHTML = html; } else mlTween(cv, html, 700);
    q('.ml-what').innerHTML = st.note;
    const why = q('.ml-why'); why.hidden = !st.why; why.innerHTML = st.why ? `<b>Why</b>${st.why}` : '';
    P.syncPlay(); P.side(st);
    if(o.onStep) o.onStep(P, st);
    if(P.i===steps.length - 1 && o.onEnd) o.onEnd(P);
  };
  P.side = st=>{
    const C = q('.ml-calc'), M = q('.ml-met'), D = q('.ml-deep');
    if(!C) return;
    C.innerHTML = (st.calc || []).length ? st.calc.map(x=> `<code>${esc(x)}</code>`).join('') : '<p class="nq-none">Nothing to calculate in this step.</p>';
    const mets = st.metrics || [];
    M.innerHTML = mets.length ? mets.map(([k, v, tone])=> `<div class="${tone ? 't-' + tone : ''}"><dt>${esc(k)}</dt><dd class="tnum">${esc(v)}</dd></div>`).join('') : '<p class="nq-none">No numbers for this step.</p>';
    if(typeof dbBump==='function') dbBump(M);
    D.hidden = !st.deep; D.innerHTML = st.deep ? `<div class="al-ph"><span>Under the hood</span></div><p>${st.deep}</p>` : '';
  };
  P.drawControls = ()=>{
    const box = q('.nq-ctls'); if(!box) return;
    box.innerHTML = S.controls.map(c=>{
      const v = P.p[c.k];
      if(c.type==='seg') return `<div class="nq-c"><span class="nq-cl">${esc(c.label)}</span><div class="seg nq-seg" role="radiogroup" aria-label="${esc(c.label)}">${c.opts.map(([x, t])=> `<button type="button" role="radio" data-c="${c.k}" data-v="${esc(x)}" aria-checked="${String(v)===String(x)}">${esc(t)}</button>`).join('')}</div></div>`;
      if(c.type==='range') return `<label class="nq-c nq-cr"><span class="nq-cl">${esc(c.label)} <b class="tnum">${esc(c.fmt ? c.fmt(v) : v)}</b></span><input type="range" data-c="${c.k}" min="${c.min}" max="${c.max}" step="${c.step || 1}" value="${v}"></label>`;
      return `<label class="nq-c"><span class="nq-cl">${esc(c.label)}</span><select data-c="${c.k}">${c.opts.map(([x, t])=> `<option value="${esc(x)}"${String(v)===String(x) ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
    }).join('') + `<button type="button" class="btn sm nq-reset" data-reset>Reset the inputs</button>`;
    box.querySelector('[data-reset]').onclick = ()=> P.act('reset');
    box.querySelectorAll('button[data-c]').forEach(b=> b.onclick = ()=>{ const c = S.controls.find(x=> x.k===b.dataset.c); P.set({[c.k]: typeof c.def==='number' ? +b.dataset.v : b.dataset.v}); });
    box.querySelectorAll('input[type="range"]').forEach(r=>{ r.oninput = ()=>{ const c = S.controls.find(x=> x.k===r.dataset.c); r.previousElementSibling.querySelector('b').textContent = c.fmt ? c.fmt(+r.value) : r.value; }; r.onchange = ()=> P.set({[r.dataset.c]: +r.value}); });
    box.querySelectorAll('select').forEach(s=> s.onchange = ()=>{ const c = S.controls.find(x=> x.k===s.dataset.c); P.set({[c.k]: typeof c.def==='number' ? +s.value : s.value}); });
  };
  P.render = ()=>{
    const E = ML_ENGINES[S.engine];
    host.innerHTML = `<div class="ds-ws nq-ws ml-ws${o.compact ? ' compact' : ''}">
      <section class="ds-stage nq-stage ml-stage" aria-label="${esc(S.title)} simulation">
        <div class="ds-stage-top"><span class="nq-model" tabindex="0" aria-describedby="ml-model-${esc(simId)}">${esc(E.name)}<span class="nq-model-tip" role="tooltip" id="ml-model-${esc(simId)}">${esc(E.real)}</span></span><span class="ds-inp">${esc(S.title)}</span><span class="spacer"></span>
          ${S.controls.length ? `<button type="button" class="ds-tb" data-a="inputs" aria-expanded="${!o.compact && mlInputsOpen}">${DS_ICON.edit}<span>Inputs</span></button>` : ''}
          ${o.onFocus ? `<button type="button" class="ds-tb" data-a="focus" aria-pressed="${!!o.focused}" title="Hide everything but the simulation (F)">${DS_ICON.focus}<span>Focus</span></button>` : ''}
          <button type="button" class="ds-tb" data-a="full" aria-label="Full screen" title="Full screen">${DS_ICON.full}</button></div>
        ${S.controls.length ? `<div class="nq-ctls"${o.compact || !mlInputsOpen ? ' hidden' : ''}></div>` : ''}
        <div class="ml-canvas ds-canvas"></div>
        <div class="ds-say"><div aria-live="polite"><p class="ds-what ml-what"></p><p class="ds-why ml-why" hidden></p></div></div>
        <div class="ds-ctl"></div>
      </section>
      ${o.compact ? '' : `<aside class="ds-side ml-side" aria-label="The maths of this step">
        <section class="al-panel"><div class="al-ph"><span>The calculation</span></div><div class="ml-calc" tabindex="0" aria-label="The arithmetic of this step"></div></section>
        <section class="al-panel"><div class="al-ph"><span>This step in numbers</span></div><dl class="ds-ctr nq-met ml-met"></dl><div class="nq-deep ml-deep" hidden></div></section>
      </aside>`}</div>`;
    host.querySelectorAll('[data-a]').forEach(b=> b.onclick = ()=> P.act(b.dataset.a, b));
    P.bar = lrSteps(q('.ds-ctl'), { restart:()=> P.act('first'), back:()=> P.act('back'), next:()=> P.act('fwd'), play:()=> P.act('play'), jump:k=>{ P.stop(); P.go(k - 1); },
      name:k=> P.run && P.run.steps[k - 1] ? String(P.run.steps[k - 1].note || '').replace(/<[^>]+>/g, '').slice(0, 60) : '' });
    P.drawControls(); P.go(P.i, true);
  };
  P.act = (a, b)=>{
    if(a==='play'){ if(P.play) P.stop(); else P.start(); }
    else if(a==='fwd'){ P.stop(); P.go(P.i + 1); }
    else if(a==='back'){ P.stop(); P.go(P.i - 1); }
    else if(a==='first'){ P.stop(); P.go(0); }
    else if(a==='last'){ P.stop(); P.go(P.run.steps.length - 1); }
    else if(a==='reset'){ P.stop(); S.controls.forEach(c=> P.p[c.k] = c.def); Object.assign(P.p, o.p || {}); P.compute(); P.drawControls(); P.go(0, true); if(!dsReduce()) P.start(); }
    else if(a==='inputs'){ const box = q('.nq-ctls'); box.hidden = !box.hidden; b.setAttribute('aria-expanded', !box.hidden); if(!o.compact) mlInputsOpen = !box.hidden; if(P.bar) lrFitStage(P.bar.el); }
    else if(a==='focus'){ if(o.onFocus) o.onFocus(); }
    else if(a==='full'){ const st = q('.ml-stage'); if(document.fullscreenElement) document.exitFullscreen(); else if(st.requestFullscreen) st.requestFullscreen().catch(()=>{}); }
  };
  P.compute(); P.render();
  return P;
}
document.addEventListener('keydown', e=>{
  const P = ml.player; if(!P || !P.alive || mode!=='learnml' || !document.querySelector('#learnml .ml-stage')) return;
  if(e.target.closest && e.target.closest('input,textarea,select,[contenteditable="true"],.cm-editor,.lr-seg')) return;
  if(e.key===' '){ e.preventDefault(); P.act('play'); }
  else if(e.key==='ArrowRight'){ e.preventDefault(); P.act('fwd'); }
  else if(e.key==='ArrowLeft'){ e.preventDefault(); P.act('back'); }
  else if(e.key==='Home'){ e.preventDefault(); P.act('first'); }
  else if(e.key==='End'){ e.preventDefault(); P.act('last'); }
  else if((e.key==='f' || e.key==='F') && ml.id){ e.preventDefault(); mlFocus(!ml.focus); }
});

/* ---------- a live picture for the module's header and its catalog card: a line really learning ---------- */
export function mlLive(el, o={}){
  if(!el) return;
  const S = ML_SIMS['gradient-descent'];
  let seed = 3, run = null, i = 0;
  const fresh = ()=>{ const p = {}; S.controls.forEach(c=> p[c.k] = c.def); p.seed = seed; p.w0 = [-1, 4, -2, 0][seed % 4]; p.b0 = [10, -4, 12, 6][seed % 4]; run = S.run(p); i = 0; seed = seed % 12 + 1; return p; };
  let p = fresh();
  const paint = still=>{ const st = run.steps[i]; const h = `${o.title ? `<p class="ml-live-t">${esc(o.title)}</p>` : ''}${S.draw(Object.assign({}, st.view, {mini:!o.full}), p)}<p class="ml-live-n tnum">step ${st.view.i} · loss ${mlNum(st.view.losses[st.view.losses.length - 1], 2)}</p>`; if(still) el.innerHTML = h; else mlTween(el, h, 700); };
  el.classList.add('ml-live'); paint(true);
  if(dsReduce()) return;
  const tick = ()=>{ if(!document.contains(el)) return; i++; if(i >= run.steps.length){ p = fresh(); paint(true); } else paint(false); setTimeout(tick, i >= run.steps.length - 1 ? 2400 : 1100); };
  setTimeout(tick, 1100);
}

/* ---------- the curriculum ---------- */
export function mlCounts(){ return {all:ML_ORDER.length, done:ML_ORDER.filter(mlDone).length}; }
export function mlNext(){
  const last = ML_ORDER.map(id=> [id, mlP(id).at || 0]).filter(x=> x[1]).sort((a, b)=> b[1] - a[1])[0];
  if(last && !mlDone(last[0])) return {id:last[0], why:'Continue where you left off'};
  const id = ML_ORDER.find(x=> !mlDone(x)); return id ? {id, why: last ? 'Next lesson' : 'Start here'} : null;
}
export function mlRows(t){
  const qq = ml.q.trim().toLowerCase();
  return t.lessons.map(id=> ML_LES[id]).filter(L=> !qq || L.title.toLowerCase().includes(qq) || (L.tags || []).some(x=> x.includes(qq))).map(L=>{
    const st = mlDone(L.id) ? 'done' : mlP(L.id).ch ? 'started' : 'new';
    const ico = st==='done' ? `<span class="ds-st done" aria-label="Complete">${DS_ICON.check}</span>` : st==='started' ? '<span class="ds-st started" aria-label="Started"></span>' : '<span class="ds-st" aria-label="Not started"></span>';
    return `<li class="ds-t db-tile"><button type="button" data-les="${L.id}"><span class="db-thumb" data-thumb="${L.id}"></span><span class="db-tile-f">${ico}<span class="ds-tn">${esc(L.title)}</span><span class="ds-tl">${esc(L.level)}</span></span></button></li>`;
  }).join('');
}
export function mlIndex(){
  return `<div class="ds-learn db-learn">
    <label class="ds-search">${DS_ICON.search}<input type="search" id="ml-q" placeholder="Find a topic, like gradient or Bayes" value="${esc(ml.q)}" autocomplete="off"></label>
    <ol class="ds-mods">${MLD.tracks.map((t, i)=>{
      const rows = mlRows(t); if(ml.q && !rows) return '';
      const open = ml.q || ml.open[t.id] || (ml.open[t.id]===undefined && i===0), done = t.lessons.filter(mlDone).length;
      return `<li class="ds-mod${open ? ' open' : ''}${t.ref ? ' ds-ref' : ''}"><button type="button" class="ds-mh" data-mod="${t.id}" aria-expanded="${!!open}">${lrRing('ds-mn', t.ref ? 'ref' : String(i + 1).padStart(2, '0'), done, t.lessons.length)}<span class="ds-mt"><b>${esc(t.title)}</b><span>${esc(t.blurb)}</span></span>
        <span class="ds-mc"><span class="tnum">${done}/${t.lessons.length}</span> lessons</span><svg class="ico ds-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>
        <ul class="ds-topics db-tiles" ${open ? '' : 'hidden'}>${rows}</ul></li>`; }).join('')}</ol></div>`;
}
/* each tile's picture is that lesson's own simulation, run with its default inputs and frozen two thirds through */
export const ML_THUMB = {};
export function mlThumbs(box){
  const els = [...box.querySelectorAll('[data-thumb]')];
  const one = ()=>{ const el = els.shift(); if(!el) return; if(!document.contains(el)) return;
    const id = el.dataset.thumb, L = ML_LES[id], S = L && ML_SIMS[L.sim];
    if(S){ if(!(id in ML_THUMB)){ try{ const p = {}; S.controls.forEach(c=> p[c.k] = c.def); const r = S.run(p); const st = r.steps[Math.floor((r.steps.length - 1)*2/3)]; ML_THUMB[id] = S.draw(st.view, p); }catch(e){ ML_THUMB[id] = ''; } }
      if(ML_THUMB[id]) el.innerHTML = `<div class="db-thumb-in ml-thumb" aria-hidden="true" inert>${ML_THUMB[id]}</div>`; }
    setTimeout(one, 0); };
  setTimeout(one, 30);
}
export function mlWireIndex(box){
  box.querySelectorAll('[data-les]').forEach(b=> b.onclick = ()=> mlOpen(b.dataset.les));
  box.querySelectorAll('[data-mod]').forEach(b=> b.onclick = ()=>{ const li = b.parentElement, ul = li.querySelector('.ds-topics'); ml.open[b.dataset.mod] = ul.hidden; ul.hidden = !ml.open[b.dataset.mod]; li.classList.toggle('open', !ul.hidden); b.setAttribute('aria-expanded', !ul.hidden); if(!ul.hidden) mlThumbs(li); });
  const qi = box.querySelector('#ml-q'); if(qi) qi.oninput = ()=>{ ml.q = qi.value; const pos = qi.selectionStart; renderMl(); const n = $('#ml-q'); n.focus(); n.setSelectionRange(pos, pos); };
}

/* ---------- one lesson ---------- */
export const ML_GUIDE = [['story', 'Story'], ['try', 'Try it'], ['real', 'Code'], ['uses', 'In ML'], ['test', 'Quiz']];
export function mlOpen(id, ch){
  if(!ML_LES[id]) return;
  if(typeof lrMark==='function') lrMark('learnml', id);
  ml.tab = 'learn'; ml.id = id; ml.ch = ML_GUIDE.some(c=> c[0]===ch) ? ch : 'story';
  if(mode!=='learnml') setMode('learnml'); else { renderMl(); routeSync(); }
  scrollTo(0, 0);
}
export function mlRenderLesson(){
  const L = ML_LES[ml.id], t = mlTrackOf(L.id), k = ML_ORDER.indexOf(L.id), box = $('#learnml');
  box.innerHTML = `<div class="ds-lesson nq-lesson ml-lesson${ml.focus ? ' focus' : ''}">
    <div class="lr-subbar ds-sub"><button type="button" class="lr-back" id="ml-back">${DS_ICON.back}All Machine Learning lessons</button><span class="lr-crumb">${esc(t.title)} · ${t.lessons.indexOf(L.id) + 1} of ${t.lessons.length}</span><span class="spacer"></span>
      <div class="lr-pn"><button type="button" class="lr-pn-b" id="ml-pl" ${k > 0 ? '' : 'disabled'}>${DS_ICON.prev}<span>Previous lesson</span></button><button type="button" class="lr-pn-b" id="ml-nl" ${k < ML_ORDER.length - 1 ? '' : 'disabled'}><span>Next lesson</span>${DS_ICON.next}</button></div></div>
    <div class="ds-desk">
      <div class="ds-guide" id="ml-guide" aria-label="Understand the concept">
        <header class="ds-lh"><p class="ds-lv">${esc(L.level)} · ${esc(t.title)}${dsAfter(L)}</p><h1>${esc(L.title)}</h1></header>
        <div class="ds-basics"><section><h2>In one sentence</h2><p>${esc(L.what)}</p></section><section><h2>In everyday terms</h2><p>${esc(L.analogy)}</p></section></div>
        <section class="ds-now" id="ml-now" aria-label="Why this step" aria-live="polite"></section>
        <div class="ds-gpart"><div class="ds-gtabs" role="tablist" aria-label="Lesson guide"></div><div class="ds-chbody" id="ml-chbody" role="tabpanel"></div><div class="ds-chnav" id="ml-chnav"></div></div>
      </div>
      <main class="ds-centre" id="ml-main" aria-label="Live simulation"><div class="ds-ctop"><button type="button" class="ds-tb ds-unfocus" id="ml-unfocus" ${ml.focus ? '' : 'hidden'}>${DS_ICON.side}<span>Show the guide</span></button></div><div id="ml-player"></div></main>
    </div></div>`;
  const on = (s, f)=>{ const b = box.querySelector(s); if(b) b.onclick = f; };
  on('#ml-back', ()=> mlGo());
  on('#ml-pl', ()=> mlOpen(ML_ORDER[k - 1]));
  on('#ml-nl', ()=> mlOpen(ML_ORDER[k + 1]));
  on('#ml-unfocus', ()=> mlFocus(false));
  mlCentre(L);
  mlGuide(L);
}
export function mlFocus(on){ ml.focus = on; const les = $('#learnml .ml-lesson'); if(!les) return; les.classList.toggle('focus', on); const u = $('#ml-unfocus'); if(u) u.hidden = !on; const b = $('#ml-player [data-a="focus"]'); if(b) b.setAttribute('aria-pressed', on); }
export function mlCentre(L){
  if(ml.player) ml.player.kill();
  ml.player = mlPlayer($('#ml-player'), L.sim, {focused:ml.focus, onFocus:()=> mlFocus(!ml.focus),
    onStep:(P, st)=>{ const el = $('#ml-now'); if(el) el.innerHTML = `<p class="ds-now-h"><span>Why this step</span><span class="tnum">${P.i + 1} of ${P.run.steps.length}</span></p><p class="ds-now-w">${st.note}</p>${st.why ? `<p class="ds-now-y">${st.why}</p>` : ''}`; },
    onEnd:()=>{ if(!mlP(L.id).watched) mlSave(L.id, p=>{ p.watched = 1; }); }});
  kitGuessGate(ml.player, $('#ml-player'), P=> P.run.steps.length > 2 ? kitQuizGuess(L.quiz, Math.max(1, Math.floor((P.run.steps.length - 1)/2))) : null);   /* LR2-EDU-008: waits for Play */
}
export function mlGuide(L){
  const box = $('#learnml'), ci = ML_GUIDE.findIndex(c=> c[0]===ml.ch), k = ML_ORDER.indexOf(L.id);
  mlSave(L.id, p=>{ p.ch = p.ch || {}; p.ch[ml.ch] = 1; });
  const seen = mlP(L.id).ch || {};
  const tabs = box.querySelector('.ds-gtabs');
  tabs.innerHTML = ML_GUIDE.map(([c, t])=> `<button type="button" role="tab" id="ml-gt-${c}" class="ds-gtab${seen[c] ? ' seen' : ''}" data-ch="${c}" aria-selected="${c===ml.ch}" aria-controls="ml-chbody" tabindex="${c===ml.ch ? 0 : -1}">${t}</button>`).join('');
  box.querySelector('#ml-chbody').setAttribute('aria-labelledby', 'ml-gt-' + ml.ch);
  box.querySelector('#ml-chnav').innerHTML = `${ci > 0 ? `<button type="button" class="btn sm" data-ch="${ML_GUIDE[ci - 1][0]}">${DS_ICON.prev}${ML_GUIDE[ci - 1][1]}</button>` : '<span></span>'}
    ${ci < ML_GUIDE.length - 1 ? `<button type="button" class="btn sm" data-ch="${ML_GUIDE[ci + 1][0]}">${ML_GUIDE[ci + 1][1]} ${DS_ICON.next}</button>` : k < ML_ORDER.length - 1 ? `<button type="button" class="btn sm" id="ml-nl2">Next lesson ${DS_ICON.next}</button>` : ''}`;
  const go = c=>{ ml.ch = c; mlGuide(L); routeSync(); const g = box.querySelector('#ml-guide'), part = box.querySelector('.ds-gpart'); if(g && !dsNarrow()) g.scrollTop = Math.min(g.scrollTop, part.offsetTop - 8); else { const t = box.querySelector('.ds-gtabs'); if(t && t.getBoundingClientRect().top < 48) t.scrollIntoView({block:'start'}); } };
  box.querySelectorAll('.ds-gpart [data-ch]').forEach(b=> b.onclick = ()=>{ go(b.dataset.ch); if(b.getAttribute('role')==='tab') box.querySelector('#ml-gt-' + ml.ch).focus(); });
  const nl = box.querySelector('#ml-nl2'); if(nl) nl.onclick = ()=> mlOpen(ML_ORDER[k + 1]);
  const T = [...tabs.querySelectorAll('[role="tab"]')];
  T.forEach((t, i)=> t.onkeydown = e=>{ const d = e.key==='ArrowRight' ? 1 : e.key==='ArrowLeft' ? -1 : 0; if(!d) return; e.preventDefault(); e.stopPropagation(); go(T[(i + d + T.length) % T.length].dataset.ch); box.querySelector('#ml-gt-' + ml.ch).focus(); });
  ML_CHAPTER[ml.ch](L, box.querySelector('#ml-chbody'));
}
export const mlPara = s => String(s).split(/\n\s*\n/).map(x=> `<p>${esc(x.trim())}</p>`).join('');
export const ML_CHAPTER = {
  story(L, el){
    const n = (i, t)=> `<span class="ds-kick"><span class="ds-sn tnum">${i}</span>${t}</span>`;
    el.innerHTML = `<div class="ds-read ds-story">
      <section class="ds-card ds-q1">${n(1, 'The problem')}<p class="ds-lead">${esc(L.problem)}</p></section>
      <section class="ds-card ds-limit">${n(2, 'Why it matters')}${mlPara(L.why)}</section>
      <section class="ds-card">${n(3, 'The idea')}${mlPara(L.idea)}</section>
      <section class="ds-card">${n(4, 'What to watch in the simulation')}<ul class="ds-goals">${L.watch.map(w=> `<li>${esc(w)}</li>`).join('')}</ul></section></div>`;
  },
  try(L, el){
    el.innerHTML = `<div class="ds-read"><section class="ds-card"><span class="ds-kick">Change the inputs and watch what changes</span><p class="ds-note">Each button sets the simulation's inputs and plays it again from the start.</p>
      <ol class="nq-tries">${L.tries.map((x, i)=> `<li><p>${esc(x.say)}</p><button type="button" class="btn sm" data-try="${i}">${DS_ICON.play}Try it</button>${x.see ? `<p class="nq-see"><b>What you should see.</b> ${esc(x.see)}</p>` : ''}</li>`).join('')}</ol></section>
      <section class="ds-card"><span class="ds-kick">On your own</span><p>${esc(L.explore)}</p></section></div>`;
    el.querySelectorAll('[data-try]').forEach(b=> b.onclick = ()=>{ const x = L.tries[+b.dataset.try]; if(ml.player && ml.player.alive){ ml.player.set(x.set); const c = $('#ml-main'); if(c && dsNarrow()) c.scrollIntoView({block:'start', behavior:'smooth'}); } });
  },
  real(L, el){
    el.innerHTML = `<div class="ds-read">${L.real.map(r=> `<section class="ds-card"><span class="ds-kick">${esc(r.title)}</span>${r.note ? `<p>${esc(r.note)}</p>` : ''}<pre class="nq-code"><code>${esc(r.code)}</code></pre>${r.out ? `<p class="nq-lang">Prints</p><pre class="nq-code ml-out"><code>${esc(r.out)}</code></pre>` : ''}<p class="nq-lang">${esc(r.lang)}</p></section>`).join('')}
      <p class="ds-note">This is how you would write it with Python's numerical libraries. The simulation calculates the same thing in your browser, and the tests check that both give the same numbers.</p></div>`;
  },
  uses(L, el){
    el.innerHTML = `<div class="ds-read"><section class="ds-card ds-cheat"><span class="ds-kick">Where machine learning uses this</span><dl>
      <div><dt>You will meet it in</dt><dd><ul>${L.uses.map(x=> `<li>${esc(x)}</li>`).join('')}</ul></dd></div>
      <div><dt>Common mistakes</dt><dd><ul>${L.mistakes.map(x=> `<li>${esc(x)}</li>`).join('')}</ul></dd></div></dl></section></div>`;
  },
  test(L, el){
    const st = ml.quiz && ml.quiz.id===L.id ? ml.quiz : (ml.quiz = {id:L.id, ans:{}});
    el.innerHTML = `<div class="ds-read"><section class="ds-card"><span class="ds-kick">Questions (optional)</span><ol class="ds-quiz">${L.quiz.map((x, i)=>{ const a = st.ans[i];
      return `<li><p class="ds-qq">${esc(x.q)}</p><div class="ds-qo" role="group" aria-label="Answers">${x.opts.map((o, j)=> `<button type="button" class="ds-qb${a!=null && j===x.a ? ' ok' : ''}${a===j && j!==x.a ? ' no' : ''}" data-q="${i}" data-o="${j}" ${a!=null ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>
        ${a!=null ? `<p class="ds-qr"><span class="${a===x.a ? 'good' : 'bad'}">${a===x.a ? 'Right.' : 'Not quite.'}</span> ${esc(x.why)}</p>` : ''}</li>`; }).join('')}</ol></section></div>`;
    el.querySelectorAll('[data-q]').forEach(b=> b.onclick = ()=>{ st.ans[+b.dataset.q] = +b.dataset.o; if(Object.keys(st.ans).length===L.quiz.length && !mlP(L.id).quiz) mlSave(L.id, s=>{ s.quiz = {right:L.quiz.filter((x, i)=> st.ans[i]===x.a).length, of:L.quiz.length}; }); ML_CHAPTER.test(L, el); });
  },
};

/* ---------- the page ---------- */
export function mlStop(){ if(ml.player) ml.player.kill(); ml.player = null; if(typeof mlPlayStop==='function') mlPlayStop(); }
export const ML_TABS = [['learn', 'Learn', DS_ICON.learn], ['play', 'Playground', DS_ICON.flask], ['practice', 'Exercises', DS_ICON.code], ['interview', 'Interview prep', DS_ICON.check]];
export function mlTabReady(k){ return k==='learn' || (k==='play' && typeof mlPlayRender==='function') || (k==='practice' && typeof mlPracticeRender==='function' && (MLD.challenges || []).length > 0) || (k==='interview' && typeof mlInterviewRender==='function' && ML_INTERVIEW.length > 0); }
export function mlTab(tab){ ml.tab = tab; ml.id = null; ml.chId = null; if(mode!=='learnml') setMode('learnml'); else { renderMl(); routeSync(); } scrollTo(0, 0); }
export function mlGo(){ ml.tab = 'learn'; ml.id = null; if(mode!=='learnml') setMode('learnml'); else { renderMl(); routeSync(); } scrollTo(0, 0); }
export function renderMl(){
  const box = $('#learnml'); if(!box) return;
  mlStop();
  if(!mlTabReady(ml.tab)) ml.tab = 'learn';
  if(ml.tab==='learn' && ml.id && ML_LES[ml.id]){
    /* a lesson's text arrives in its own bundle (build.py heavy_split, ml-l-<n>): fetched first */
    const b = ML_LES[ml.id]._b, id = ml.id;
    if(b && !lrHas(b)) return lrWith(b, ()=>{ if(mode==='learnml' && ml.tab==='learn' && ml.id===id) renderMl(); });
    return mlRenderLesson();
  }
  const c = mlCounts(), nx = mlNext();
  const lede = 'From the maths you need to models that learn. Every lesson trains or calculates for real in your browser: change the data, the settings or the starting point and watch what happens.';
  const facts = [[MLD.lessons.length, 'lessons'], [ML_TRACKS.length, ML_TRACKS.length===1 ? 'track' : 'tracks']];
  const tabs = ML_TABS.filter(t=> mlTabReady(t[0])), learn = ml.tab==='learn';
  const head = learn ? dbHero({id:'ml-hero-v', kick:'Course 1 · Machine Learning', title:'Machine Learning, from the maths up', lede, facts, done:c.done, all:c.all,
      next: nx ? {attr:`data-les="${nx.id}"`, text:`${nx.why}: ${ML_LES[nx.id].title}`} : null})
    : `<header class="ds-head"><h1>Machine Learning</h1><p class="ds-lede">${ml.tab==='interview' ? 'Interview prep: questions from junior to senior. Answer first, then compare with a strong answer, tick what you covered and rate yourself.' : ml.tab==='practice' ? 'Exercises: Playground challenges where a goal must hold on a second sample, and code exercises where you write the maths in Python and real tests check it.' : 'Pick the data and the model, change the settings and watch it train. Every run is real, seeded and repeatable.'}</p></header>`;
  box.innerHTML = `<div class="lr-subbar nq-hubbar">${lrAreaBack('ai')}</div><div class="ds-in db-mod ml-mod">${head}
    ${tabs.length > 1 ? `<nav class="ds-tabs" role="tablist" aria-label="Machine Learning sections">${tabs.map(([k, t, i])=> `<button type="button" role="tab" class="ds-tab" data-tab="${k}" aria-selected="${ml.tab===k}">${i}<span>${t}</span></button>`).join('')}</nav>` : ''}
    <div class="ds-body">${learn ? mlIndex() : '<div id="ml-root"></div>'}</div></div>`;
  box.querySelectorAll('[data-tab]').forEach(b=> b.onclick = ()=> mlTab(b.dataset.tab));
  if(typeof dsTabKeys==='function') dsTabKeys(box);
  if(ml.tab==='play'){ if(typeof mlChLeave==='function') mlChLeave(); mlPlayRender($('#ml-root')); return; }
  if(ml.tab==='interview'){ if(typeof mlChLeave==='function') mlChLeave(); mlInterviewRender($('#ml-root')); return; }
  if(ml.tab==='practice'){ if(!ml.chId && typeof mlChLeave==='function') mlChLeave(); mlPracticeRender($('#ml-root')); return; }
  mlWireIndex(box);
  const hb = box.querySelector('.db-hero [data-les]'); if(hb) hb.onclick = ()=> mlOpen(hb.dataset.les);
  mlLive($('#ml-hero-v'), {title:'Live: a line learning from twelve points'});
  mlThumbs(box);
}
PAGES.learnml = {
  el:'#learnml', tab:'ai',
  render: renderMl,
  stop: mlStop,
  home(){ mlStop(); ml.tab = 'learn'; ml.id = null; ml.chId = null; renderMl(); routeSync(); },
  route: ()=> ml.tab!=='learn' ? '/' + ml.tab + (ml.tab==='practice' && ml.chId ? '/' + ml.chId : '') : ml.id ? '/' + ml.id + (ml.ch!=='story' ? '/' + ml.ch : '') : '',
  open(rest){
    const p = (rest || '').split('/');
    if(ML_LES[p[0]]){ const ch = ML_GUIDE.some(c=> c[0]===p[1]) ? p[1] : 'story';
      ml.tab = 'learn';
      if(ml.id===p[0] && $('#ml-guide')){ if(ml.ch!==ch){ ml.ch = ch; mlGuide(ML_LES[p[0]]); } }
      else { ml.id = p[0]; ml.ch = ch; renderMl(); } }
    else if(p[0]==='play'){ ml.tab = 'play'; ml.id = null; ml.chId = null; renderMl(); }
    else if(p[0]==='interview'){ ml.tab = 'interview'; ml.id = null; ml.chId = null; renderMl(); }
    else if(p[0]==='practice'){ ml.tab = 'practice'; ml.id = null; ml.chId = p[1] || null; renderMl(); }
    else { ml.tab = 'learn'; ml.id = null; renderMl(); }
  },
  search(add){
    add('Machine Learning', 'The curriculum, from the maths to deep learning', ()=> mlGo());
    if(mlTabReady('play')) add('ML Playground', 'Machine Learning · train any model on any dataset', ()=> mlTab('play'));
    if(mlTabReady('practice')){ add('ML exercises', 'Machine Learning · Playground challenges', ()=> mlTab('practice')); MLD.challenges.forEach(c=> add(c.title, 'Machine Learning exercise · ' + c.level, ()=> mlChOpen(c.id))); (MLD.code || []).forEach(c=> add(c.title, 'Machine Learning code exercise · ' + c.level, ()=> mlChOpen(c.id))); }
    if(mlTabReady('interview')) add('ML interview questions', 'Machine Learning · ' + ML_INTERVIEW.length + ' questions from junior to senior', ()=> mlTab('interview'));
    MLD.lessons.forEach(L=> add(L.title, 'Machine Learning lesson · ' + mlTrackOf(L.id).title, ()=> mlOpen(L.id)));
  },
};
/* Tony's passages for this module (33-tony-kb.js indexes every catalog track with a kb()): each lesson's idea, what
   its simulation shows and its recap, each exercise's task and (as a spoiler) its solution. Interview questions are
   indexed with the Interview section's bank. */
export function mlKb(){
  const out = [], tr = id=> (mlTrackOf(id) || {}).title || '';
  MLD.lessons.forEach(L=>{
    const base = {title:L.title, level:tr(L.id), open:()=> mlOpen(L.id)};
    out.push(Object.assign({id:L.id + ':idea', sec:'idea', text:[L.what, 'Analogy: ' + L.analogy, 'The problem: ' + L.problem, 'Why it matters: ' + L.why, 'The idea: ' + L.idea].join(' ')}, base));
    out.push(Object.assign({id:L.id + ':steps', sec:'steps', text:['What the simulation shows: ' + (L.watch || []).join(' '), ...(L.tries || []).map(t=> 'Try: ' + t.say + ' ' + t.see), 'Explore: ' + L.explore].join(' ')}, base));
    out.push(Object.assign({id:L.id + ':recap', sec:'recap', text:['Where it is used: ' + (L.uses || []).join(' '), 'Common mistakes: ' + (L.mistakes || []).join(' '), ...(L.quiz || []).map(q=> 'Check yourself: ' + q.q + ' ' + (q.why || ''))].join(' '),
      code:((L.real || [])[0] || {}).code || ''}, base));
  });
  (MLD.challenges || []).forEach(c=>{
    const base = {title:c.title, level:c.level, open:()=> mlChOpen(c.id)};
    out.push(Object.assign({id:'ch:' + c.id, sec:'problem', text:'ML Playground challenge: ' + c.story + ' Goal: ' + c.goal.map(g=> mlplGoalText(g)).join(', ') + ', on the sample shown and on a second sample.'}, base));
    out.push(Object.assign({id:'ch:' + c.id + ':solution', sec:'approach', spoiler:true, text:'Hints: ' + c.hint.join(' ') + ' A setting that works: ' + Object.entries(c.solution).map(([k, v])=> k + ' = ' + v).join(', ') + '. ' + c.why}, base));
  });
  (MLD.code || []).forEach(c=>{
    const base = {title:c.title, level:c.level, open:()=> mlChOpen(c.id)};
    out.push(Object.assign({id:'code:' + c.id, sec:'problem', text:'ML code exercise in Python: ' + c.story, code:c.starter}, base));
    out.push(Object.assign({id:'code:' + c.id + ':solution', sec:'approach', spoiler:true, text:'Hints: ' + c.hints.join(' ') + ' ' + c.why, code:c.solution}, base));
  });
  return out;
}
/* where a passage of mlKb opens, from its id alone ("<lesson>:idea", "ch:<id>", "code:<id>:solution") */
export function mlKbOpen(x){
  const [a, b] = String(x).split(':');
  if(a==='ch' || a==='code'){ if(!b) return false; mlChOpen(b); return true; }
  if(!ML_LES[a]) return false; mlOpen(a); return true;
}
/* the live parts of the catalog entry (07a-catalog.js LR_TRACKS has its title, words and place) */
lrTrack({id:'ml-course',
  stats:()=> [[MLD.lessons.length, 'lessons'], [(MLD.challenges||[]).length + (MLD.code||[]).length, 'exercises'], [ML_INTERVIEW.length, 'interview questions'], [ML_TRACKS.length, ML_TRACKS.length===1 ? 'track' : 'tracks']],
  progress:()=>{ const c = mlCounts(); return c.done ? `${c.done} of ${c.all} lessons done` : ''; },
  pct:()=>{ const c = mlCounts(); return c.done / Math.max(1, c.all); },
  next:()=>{ const n = mlNext(); return n ? `${n.why==='Start here' ? 'Start' : 'Continue'}: ${ML_LES[n.id].title}` : ''; },
  visual:el=> mlLive(el), kb:mlKb, kbOpen:mlKbOpen});
window.LR_ML = { data:MLD, sims:ML_SIMS, engine:ML, state:ml, open:mlOpen, tab:mlTab, player:()=> ml.player, tween:mlTween };
