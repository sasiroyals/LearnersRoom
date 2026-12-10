/* 42-nosql-page.js: the NoSQL and Distributed Databases module (#/nosql).

   Four parts: Learn (the curriculum and its lessons), Playground (42a-nosql-play.js), Practice (42b-nosql-practice.js)
   and Interview prep (42c-nosql-interview.js). Content is data: content/nosql/*.toml, built into NOSQL_DATA.

   A lesson uses the site's three-column desk. Left: the guide, in the order the module teaches (the problem, why the
   idea exists, the idea, what to watch, then experiments, the real syntax, trade-offs and optional questions).
   Centre: the live simulation, stepping on its own from the moment the lesson opens. Right: the commands that ran,
   what they returned, the step's numbers and the deeper explanation. Nothing interrupts the simulation.

   Progress lives in localStorage like the rest of the site (lr.nosql.<lesson id>): parts seen, whether the
   simulation reached its last step, quiz answers. */
import { $, esc, lrMark, lrRing, store } from './00-core.js';
import { lrSteps } from './00a-steps.js';
import { PAGES, mode, setMode } from './00d-modes.js';
import { sqInline } from './00e-ui.js';
import { lrAreaBack, lrTrack } from './07a-catalog.js';
import { routeSync } from './16-router.js';
import { DS_ICON, dsNarrow, dsReduce, dsTabKeys } from './20k-kit.js';
import { dbBump, dbMorph } from './39-db-fx.js';
import { dbHero, dbMachine, dbThumb } from './39-db-look.js';
import { NQ_ENGINES, NQ_SIMS, nqPackets, nqTry } from './41-nosql-0-kit.js';
import { nqPlayRender } from './42a-nosql-play.js';
import { nqOpenProblem, nqPracticeRender, nqRenderProblem } from './42b-nosql-practice.js';
import { nqInterviewRender, nqOpenQuestion } from './42c-nosql-interview.js';
import { NOSQL_DATA } from './gen/nosql.js';
export const NQ = NOSQL_DATA;
export const NQ_LES = {}; NQ.lessons.forEach(L=> NQ_LES[L.id] = L);
export const NQ_ORDER = NQ.tracks.flatMap(t=> t.lessons);
export const nqTrackOf = id => NQ.tracks.find(t=> t.lessons.includes(id));
export const nq = { tab:'learn', id:null, ch:'story', focus:false, open:{}, q:'', player:null, p:{} };
export const nqP = id => { try{ return JSON.parse(store.get('lr.nosql.' + id) || 'null') || {}; }catch(e){ return {}; } };
export const nqSave = (id, f)=>{ const p = nqP(id); f(p); p.at = Date.now(); store.set('lr.nosql.' + id, JSON.stringify(p)); };
export const nqDone = id => !!nqP(id).watched;
export const NQ_TABS = [['learn', 'Learn', DS_ICON.learn], ['play', 'Playground', DS_ICON.flask], ['practice', 'Practice', DS_ICON.code], ['interview', 'Interview prep', DS_ICON.check]];

/* ---------- the simulation player ---------- */
export function nqDwell(st){ const n = String(st.note || '').replace(/<[^>]+>/g, '').length; return Math.max(1300, Math.min(3600, 900 + n*24)); }
export function nqPlayer(host, simId, o={}){
  const S = (o.sims || NQ_SIMS)[simId];   /* another module (LLMs) passes its own registry and engine labels */
  const P = {S, id:simId, p:{}, run:null, i:0, play:false, timer:0, alive:true, err:''};
  S.controls.forEach(c=> P.p[c.k] = c.def);
  Object.assign(P.p, o.p || {});
  const q = s => host.querySelector(s);
  P.compute = ()=>{ try{ P.run = S.run(P.p); P.err = ''; }catch(e){ P.err = e.message; P.run = {steps:[{note:'This input could not run: ' + esc(e.message), view:null}]}; }   /* show why, never the previous run's picture */ P.i = Math.min(P.i, P.run.steps.length - 1); };
  P.stop = ()=>{ clearTimeout(P.timer); P.play = false; P.syncPlay(); };
  P.kill = ()=>{ P.stop(); P.alive = false; };
  P.start = ()=>{ if(!P.alive) return; if(P.i >= P.run.steps.length - 1) P.go(0, true); P.play = true; P.syncPlay(); P.tick(); };
  P.tick = ()=>{ clearTimeout(P.timer); if(!P.play) return; P.timer = setTimeout(()=>{ if(!P.play || !P.alive) return; if(P.i < P.run.steps.length - 1){ P.go(P.i + 1); P.tick(); } else P.stop(); }, nqDwell(P.run.steps[P.i])); };
  P.syncPlay = ()=>{ if(P.bar && P.run) P.bar.sync({k:P.i + 1, n:P.run.steps.length, playing:P.play}); };
  /* change inputs and run again: the run restarts from the first step so the learner sees the whole story */
  P.set = (patch, keepStep)=>{ Object.assign(P.p, patch); const was = P.i; P.compute(); P.drawControls(); if(keepStep) P.go(Math.min(was, P.run.steps.length - 1), true); else { P.go(0, true); if(!dsReduce()) P.start(); } if(o.onSet) o.onSet(P); };
  P.go = (i, still)=>{
    if(!P.alive) return;
    const steps = P.run.steps; P.i = Math.max(0, Math.min(steps.length - 1, i)); const st = steps[P.i];
    const cv = q('.nq-canvas');
    let html = ''; try{ html = st.view==null ? `<p class="nq-err">${esc(P.err || 'Nothing to show.')}</p>` : S.draw(st.view, P.p); }catch(e){ html = `<p class="nq-err">${esc(e.message)}</p>`; }
    if(still || dsReduce()){ cv.innerHTML = html; } else dbMorph(cv, html, 560);
    if(!still) nqPackets(cv, st.view && st.view.msgs, 900);
    q('.nq-what').innerHTML = st.note;
    const why = q('.nq-why'); why.hidden = !st.why; why.innerHTML = st.why ? `<b>Why</b>${st.why}` : '';
    P.syncPlay();
    P.side(st);
    if(o.onStep) o.onStep(P, st);
    if(P.i===steps.length - 1 && o.onEnd) o.onEnd(P);
  };
  P.side = st=>{
    const L = q('.nq-log'), M = q('.nq-met'), D = q('.nq-deep');
    /* a simulation that sends no commands (a capacity model, a picture of the maths) shows no command panel */
    const lp = L.closest('.al-panel'); if(lp) lp.hidden = !P.run.steps.some(x=> x.log && x.log.length);
    const log = []; for(let j=0;j<=P.i;j++){ (P.run.steps[j].log || []).forEach(x=> log.push([x, j===P.i])); }
    L.innerHTML = log.length ? log.slice(-14).map(([[cmd, out, tone], now])=> `<div class="nq-ll${now ? ' now' : ''}"><code class="nq-cmd">${esc(cmd)}</code>${out!=null && out!=='' ? `<pre class="nq-out${tone ? ' t-' + tone : ''}">${esc(out)}</pre>` : ''}</div>`).join('') : '<p class="nq-none">No commands yet.</p>';
    L.scrollTop = L.scrollHeight;
    const mp = M.closest('.al-panel'); if(mp) mp.hidden = !P.run.steps.some(x=> (x.metrics && x.metrics.length) || x.deep);
    const mets = st.metrics || [];
    M.innerHTML = mets.length ? mets.map(([k, v, tone])=> `<div class="${tone ? 't-' + tone : ''}"><dt>${esc(k)}</dt><dd class="tnum">${esc(v)}</dd></div>`).join('') : '<p class="nq-none">No numbers for this step.</p>';
    dbBump(M);
    D.hidden = !st.deep; D.innerHTML = st.deep ? `<div class="al-ph"><span>Under the hood</span></div><p>${st.deep}</p>` : '';
  };
  P.drawControls = ()=>{
    const box = q('.nq-ctls'); if(!box) return;
    box.innerHTML = S.controls.map(c=>{
      const v = P.p[c.k];
      if(c.type==='seg') return `<div class="nq-c"><span class="nq-cl">${esc(c.label)}</span><div class="seg nq-seg" role="radiogroup" aria-label="${esc(c.label)}">${c.opts.map(([x, t])=> `<button type="button" role="radio" data-c="${c.k}" data-v="${esc(x)}" aria-checked="${String(v)===String(x)}">${esc(t)}</button>`).join('')}</div></div>`;
      if(c.type==='range') return `<label class="nq-c nq-cr"><span class="nq-cl">${esc(c.label)} <b class="tnum">${esc(c.fmt ? c.fmt(v) : v)}</b></span><input type="range" data-c="${c.k}" min="${c.min}" max="${c.max}" step="${c.step || 1}" value="${v}"></label>`;
      if(c.type==='select') return `<label class="nq-c"><span class="nq-cl">${esc(c.label)}</span><select data-c="${c.k}">${c.opts.map(([x, t])=> `<option value="${esc(x)}"${String(v)===String(x) ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;
      return `<label class="nq-c nq-ct"><span class="nq-cl">${esc(c.label)}</span><span class="nq-ti"><input type="text" data-c="${c.k}" value="${esc(v)}" spellcheck="false" autocomplete="off"><button type="button" class="btn sm" data-run="${c.k}">Run</button></span></label>`;
    }).join('') + `<button type="button" class="btn sm nq-reset" data-reset>Reset the inputs</button>`;
    box.querySelector('[data-reset]').onclick = ()=> P.act('reset');
    box.querySelectorAll('button[data-c]').forEach(b=> b.onclick = ()=>{ const c = S.controls.find(x=> x.k===b.dataset.c); const raw = b.dataset.v; P.set({[c.k]: typeof c.def==='number' ? +raw : raw}); });
    box.querySelectorAll('input[type="range"]').forEach(r=>{ r.oninput = ()=>{ const c = S.controls.find(x=> x.k===r.dataset.c); r.previousElementSibling.querySelector('b').textContent = c.fmt ? c.fmt(+r.value) : r.value; }; r.onchange = ()=> P.set({[r.dataset.c]: +r.value}); });
    box.querySelectorAll('select').forEach(s=> s.onchange = ()=> P.set({[s.dataset.c]: s.value}));
    box.querySelectorAll('input[type="text"]').forEach(t=> t.onkeydown = e=>{ if(e.key==='Enter'){ e.preventDefault(); P.set({[t.dataset.c]: t.value}); } });
    box.querySelectorAll('[data-run]').forEach(b=> b.onclick = ()=>{ const t = box.querySelector(`input[data-c="${b.dataset.run}"]`); P.set({[t.dataset.c]: t.value}); });
  };
  P.render = ()=>{
    const E = (o.engines || NQ_ENGINES)[S.engine];
    host.innerHTML = `<div class="ds-ws nq-ws${o.compact ? ' compact' : ''}">
      <section class="ds-stage nq-stage" aria-label="${esc(S.title)} simulation">
        <div class="ds-stage-top"><span class="nq-model" tabindex="0" aria-describedby="nq-model-${esc(simId)}">${esc(E.name)}<span class="nq-model-tip" role="tooltip" id="nq-model-${esc(simId)}">${esc(E.real)}</span></span><span class="ds-inp">${esc(S.title)}</span><span class="spacer"></span>
          ${S.controls.length ? `<button type="button" class="ds-tb" data-a="inputs" aria-expanded="${!o.compact}">${DS_ICON.edit}<span>Inputs</span></button>` : ''}
          ${o.onFocus ? `<button type="button" class="ds-tb" data-a="focus" aria-pressed="${!!o.focused}" title="Hide everything but the simulation (F)">${DS_ICON.focus}<span>Focus</span></button>` : ''}
          <button type="button" class="ds-tb" data-a="full" aria-label="Full screen" title="Full screen">${DS_ICON.full}</button></div>
        ${S.controls.length ? `<div class="nq-ctls"${o.compact ? ' hidden' : ''}></div>` : ''}
        <div class="nq-canvas ds-canvas"></div>
        <div class="ds-say"><div aria-live="polite"><p class="ds-what nq-what"></p><p class="ds-why nq-why" hidden></p></div></div>
        <div class="ds-ctl"></div>
      </section>
      ${o.compact ? '' : `<aside class="ds-side nq-side" aria-label="Commands and execution">
        <section class="al-panel"><div class="al-ph"><span>Commands and replies</span></div><div class="nq-log" tabindex="0" aria-label="Commands so far"></div></section>
        <section class="al-panel"><div class="al-ph"><span>This step in numbers</span></div><dl class="ds-ctr nq-met"></dl><div class="nq-deep" hidden></div></section>
      </aside>`}</div>`;
    if(o.compact){ const side = document.createElement('div'); side.hidden = true; side.innerHTML = '<div class="nq-log"></div><dl class="nq-met"></dl><div class="nq-deep"></div>'; host.appendChild(side); }
    host.querySelectorAll('[data-a]').forEach(b=> b.onclick = ()=> P.act(b.dataset.a, b));
    P.bar = lrSteps(q('.ds-ctl'), { restart:()=> P.act('first'), back:()=> P.act('back'), next:()=> P.act('fwd'), play:()=> P.act('play'), jump:k=>{ P.stop(); P.go(k - 1, true); } });
    P.drawControls(); P.syncPlay(); P.go(P.i, true);
  };
  P.act = (a, b)=>{
    if(a==='play'){ if(P.play) P.stop(); else P.start(); }
    else if(a==='fwd'){ P.stop(); P.go(P.i + 1); }
    else if(a==='back'){ P.stop(); P.go(P.i - 1); }
    else if(a==='first'){ P.stop(); P.go(0, true); }
    else if(a==='last'){ P.stop(); P.go(P.run.steps.length - 1, true); }
    else if(a==='reset'){ P.stop(); S.controls.forEach(c=> P.p[c.k] = c.def); Object.assign(P.p, o.p || {}); P.compute(); P.drawControls(); P.go(0, true); if(!dsReduce()) P.start(); }
    else if(a==='inputs'){ const box = q('.nq-ctls'); box.hidden = !box.hidden; b.setAttribute('aria-expanded', !box.hidden); }
    else if(a==='focus'){ if(o.onFocus) o.onFocus(); }
    else if(a==='full'){ const st = q('.nq-stage'); if(document.fullscreenElement) document.exitFullscreen(); else if(st.requestFullscreen) st.requestFullscreen().catch(()=>{}); }
  };
  P.compute(); P.render();
  return P;
}
document.addEventListener('keydown', e=>{
  const P = nq.player; if(!P || !P.alive || mode!=='nosql' || !document.querySelector('#nosql .nq-stage')) return;
  if(e.target.closest && e.target.closest('input,textarea,select,[contenteditable="true"],.cm-editor')) return;
  if(e.key===' '){ e.preventDefault(); P.act('play'); }
  else if(e.key==='ArrowRight'){ e.preventDefault(); P.act('fwd'); }
  else if(e.key==='ArrowLeft'){ e.preventDefault(); P.act('back'); }
  else if(e.key==='Home'){ e.preventDefault(); P.act('first'); }
  else if(e.key==='End'){ e.preventDefault(); P.act('last'); }
  else if((e.key==='f' || e.key==='F') && nq.id){ e.preventDefault(); nqFocus(!nq.focus); }
});

/* ---------- Learn: the curriculum ---------- */
export function nqCounts(){ return {all:NQ_ORDER.length, done:NQ_ORDER.filter(nqDone).length}; }
export function nqNext(){
  const last = NQ_ORDER.map(id=> [id, nqP(id).at || 0]).filter(x=> x[1]).sort((a, b)=> b[1] - a[1])[0];
  if(last && !nqDone(last[0])) return {id:last[0], why:'Continue where you left off'};
  const id = NQ_ORDER.find(x=> !nqDone(x)); return id ? {id, why: last ? 'Next lesson' : 'Start here'} : null;
}
export function nqRows(t, cur){
  const qq = nq.q.trim().toLowerCase();
  return t.lessons.map(id=> NQ_LES[id]).filter(L=> !qq || L.title.toLowerCase().includes(qq) || (L.tags || []).some(x=> x.includes(qq))).map(L=>{
    const st = nqDone(L.id) ? 'done' : nqP(L.id).ch ? 'started' : 'new';
    const ico = st==='done' ? `<span class="ds-st done" aria-label="Complete">${DS_ICON.check}</span>` : st==='started' ? '<span class="ds-st started" aria-label="Started"></span>' : '<span class="ds-st" aria-label="Not started"></span>';
    return `<li class="ds-t db-tile${cur===L.id ? ' cur' : ''}"><button type="button" data-les="${L.id}" ${cur===L.id ? 'aria-current="page"' : ''}><span class="db-thumb" data-thumb="${L.id}"></span><span class="db-tile-f">${ico}<span class="ds-tn">${esc(L.title)}</span><span class="ds-tl">${esc(L.level)}</span></span></button></li>`;
  }).join('');
}
/* The track a learner is working in starts open: the one holding the lesson they touched last, else the next lesson. */
export function nqHotTrack(){
  const last = NQ_ORDER.map(id=> [id, nqP(id).at || 0]).filter(x=> x[1]).sort((a, b)=> b[1] - a[1])[0];
  const id = last ? last[0] : (nqNext() || {}).id;
  const t = NQ.tracks.find(t=> t.lessons.includes(id)) || NQ.tracks[0];
  return t && t.id;
}
export function nqIndex(){
  const hot = nqHotTrack();
  return `<div class="ds-learn db-learn">
    <label class="ds-search">${DS_ICON.search}<input type="search" id="nq-q" placeholder="Find a topic, like quorum or sort key" value="${esc(nq.q)}" autocomplete="off"></label>
    <ol class="ds-mods">${NQ.tracks.map((t, i)=>{
      const rows = nqRows(t); if(nq.q && !rows) return '';
      const open = nq.q || nq.open[t.id] || (nq.open[t.id]===undefined && t.id===hot), done = t.lessons.filter(nqDone).length;
      return `<li class="ds-mod${open ? ' open' : ''}"><button type="button" class="ds-mh" data-mod="${t.id}" aria-expanded="${!!open}">${lrRing('ds-mn', String(i + 1).padStart(2, '0'), done, t.lessons.length)}<span class="ds-mt"><b>${esc(t.title)}</b><span>${esc(t.blurb)}</span></span>
        <span class="ds-mc"><span class="tnum">${done}/${t.lessons.length}</span> lessons</span><svg class="ico ds-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>
        <ul class="ds-topics db-tiles" ${open ? '' : 'hidden'}>${rows}</ul></li>`; }).join('')}</ol></div>`;
}
/* each lesson tile's picture is that lesson's own simulation, run with its default inputs and frozen two thirds of
   the way through, drawn a little at a time so the page appears at once */
export const NQ_THUMB = {};
export function nqThumbs(box){
  const els = [...box.querySelectorAll('[data-thumb]')];
  const one = ()=>{ const el = els.shift(); if(!el) return; if(!document.contains(el)) return;
    const id = el.dataset.thumb, L = NQ_LES[id], S = L && NQ_SIMS[L.sim];
    if(S){ if(!(id in NQ_THUMB)) NQ_THUMB[id] = nqTry(()=>{ const p = {}; S.controls.forEach(c=> p[c.k] = c.def); const r = S.run(p); const st = r.steps[Math.floor((r.steps.length - 1)*2/3)]; return S.draw(st.view, p); }, '');
      if(NQ_THUMB[id]) dbThumb(el, NQ_THUMB[id]); }
    setTimeout(one, 0); };
  setTimeout(one, 30);
}
export function nqWireIndex(box){
  box.querySelectorAll('[data-les]').forEach(b=> b.onclick = ()=> nqOpen(b.dataset.les));
  box.querySelectorAll('[data-mod]').forEach(b=> b.onclick = ()=>{ const li = b.parentElement, ul = li.querySelector('.ds-topics'); nq.open[b.dataset.mod] = ul.hidden; ul.hidden = !nq.open[b.dataset.mod]; li.classList.toggle('open', !ul.hidden); b.setAttribute('aria-expanded', !ul.hidden); });
  const qi = box.querySelector('#nq-q'); if(qi) qi.oninput = ()=>{ nq.q = qi.value; const pos = qi.selectionStart; renderNosql(); const n = $('#nq-q'); n.focus(); n.setSelectionRange(pos, pos); };
}

/* ---------- one lesson ---------- */
export const NQ_GUIDE = [['story', 'Story'], ['try', 'Try it'], ['real', 'Code'], ['trade', 'Costs'], ['test', 'Quiz']];
export function nqOpen(id, ch){
  if(!NQ_LES[id]) return;
  if(typeof lrMark==='function') lrMark('nosql', id);
  nq.tab = 'learn'; nq.id = id; nq.ch = NQ_GUIDE.some(c=> c[0]===ch) ? ch : 'story';
  if(mode!=='nosql') setMode('nosql'); else { renderNosql(); routeSync(); }
  scrollTo(0, 0);
}
export function nqRenderLesson(){
  const L = NQ_LES[nq.id], t = nqTrackOf(L.id), k = NQ_ORDER.indexOf(L.id), box = $('#nosql');
  box.innerHTML = `<div class="ds-lesson nq-lesson${nq.focus ? ' focus' : ''}">
    <div class="lr-subbar ds-sub"><button type="button" class="lr-back" id="nq-back">${DS_ICON.back}All NoSQL lessons</button><span class="lr-crumb">${esc(t.title)} · ${t.lessons.indexOf(L.id) + 1} of ${t.lessons.length}</span><span class="spacer"></span>
      <div class="lr-pn"><button type="button" class="lr-pn-b" id="nq-pl" ${k > 0 ? '' : 'disabled'}>${DS_ICON.prev}<span>Previous lesson</span></button><button type="button" class="lr-pn-b" id="nq-nl" ${k < NQ_ORDER.length - 1 ? '' : 'disabled'}><span>Next lesson</span>${DS_ICON.next}</button></div></div>
    <div class="ds-desk">
      <div class="ds-guide" id="nq-guide" aria-label="Understand the concept">
        <header class="ds-lh"><p class="ds-lv">${esc(L.level)} · ${esc(t.title)}</p><h1>${esc(L.title)}</h1></header>
        <div class="ds-basics"><section><h2>In one sentence</h2><p>${esc(L.what)}</p></section><section><h2>In everyday terms</h2><p>${esc(L.analogy)}</p></section></div>
        <section class="ds-now" id="nq-now" aria-label="Right now" aria-live="polite"></section>
        <div class="ds-gpart"><div class="ds-gtabs" role="tablist" aria-label="Lesson guide"></div><div class="ds-chbody" id="nq-chbody" role="tabpanel"></div><div class="ds-chnav" id="nq-chnav"></div></div>
      </div>
      <main class="ds-centre" id="nq-main" aria-label="Live simulation"><div class="ds-ctop"><button type="button" class="ds-tb ds-unfocus" id="nq-unfocus" ${nq.focus ? '' : 'hidden'}>${DS_ICON.side}<span>Show the guide</span></button></div><div id="nq-player"></div></main>
    </div></div>`;
  const on = (s, f)=>{ const b = box.querySelector(s); if(b) b.onclick = f; };
  on('#nq-back', ()=> nqGo('learn'));
  on('#nq-pl', ()=> nqOpen(NQ_ORDER[k - 1]));
  on('#nq-nl', ()=> nqOpen(NQ_ORDER[k + 1]));
  on('#nq-unfocus', ()=> nqFocus(false));
  nqCentre(L);
  nqGuide(L);
}
export function nqFocus(on){ nq.focus = on; const les = $('#nosql .nq-lesson'); if(!les) return; les.classList.toggle('focus', on); const u = $('#nq-unfocus'); if(u) u.hidden = !on; const b = $('#nq-player [data-a="focus"]'); if(b) b.setAttribute('aria-pressed', on); }
export function nqCentre(L){
  if(nq.player) nq.player.kill();
  const host = $('#nq-player');
  nq.player = nqPlayer(host, L.sim, {focused:nq.focus, onFocus:()=> nqFocus(!nq.focus),
    onStep:(P, st)=>{ const el = $('#nq-now'); if(el) el.innerHTML = `<p class="ds-now-h"><span>Right now</span><span class="tnum">${P.i + 1} of ${P.run.steps.length}</span></p><p class="ds-now-w">${st.note}</p>${st.why ? `<p class="ds-now-y">${st.why}</p>` : ''}`; },
    onEnd:()=>{ if(!nqP(L.id).watched) nqSave(L.id, p=>{ p.watched = 1; }); }});
  if(!dsReduce()) nq.player.start();
}
export function nqGuide(L){
  const box = $('#nosql'), ci = NQ_GUIDE.findIndex(c=> c[0]===nq.ch), k = NQ_ORDER.indexOf(L.id);
  nqSave(L.id, p=>{ p.ch = p.ch || {}; p.ch[nq.ch] = 1; });
  const seen = nqP(L.id).ch || {};
  const tabs = box.querySelector('.ds-gtabs');
  tabs.innerHTML = NQ_GUIDE.map(([c, t])=> `<button type="button" role="tab" id="nq-gt-${c}" class="ds-gtab${seen[c] ? ' seen' : ''}" data-ch="${c}" aria-selected="${c===nq.ch}" aria-controls="nq-chbody" tabindex="${c===nq.ch ? 0 : -1}">${t}</button>`).join('');
  box.querySelector('#nq-chbody').setAttribute('aria-labelledby', 'nq-gt-' + nq.ch);
  box.querySelector('#nq-chnav').innerHTML = `${ci > 0 ? `<button type="button" class="btn sm" data-ch="${NQ_GUIDE[ci - 1][0]}">${DS_ICON.prev}${NQ_GUIDE[ci - 1][1]}</button>` : '<span></span>'}
    ${ci < NQ_GUIDE.length - 1 ? `<button type="button" class="btn sm" data-ch="${NQ_GUIDE[ci + 1][0]}">${NQ_GUIDE[ci + 1][1]} ${DS_ICON.next}</button>` : k < NQ_ORDER.length - 1 ? `<button type="button" class="btn sm" id="nq-nl2">Next lesson ${DS_ICON.next}</button>` : ''}`;
  const go = c=>{ nq.ch = c; nqGuide(L); routeSync(); const g = box.querySelector('#nq-guide'), part = box.querySelector('.ds-gpart'); if(g && !dsNarrow()) g.scrollTop = Math.min(g.scrollTop, part.offsetTop - 8); else { const t = box.querySelector('.ds-gtabs'); if(t && t.getBoundingClientRect().top < 48) t.scrollIntoView({block:'start'}); } };
  box.querySelectorAll('.ds-gpart [data-ch]').forEach(b=> b.onclick = ()=>{ go(b.dataset.ch); if(b.getAttribute('role')==='tab') box.querySelector('#nq-gt-' + nq.ch).focus(); });
  const nl = box.querySelector('#nq-nl2'); if(nl) nl.onclick = ()=> nqOpen(NQ_ORDER[k + 1]);
  const T = [...tabs.querySelectorAll('[role="tab"]')];
  T.forEach((t, i)=> t.onkeydown = e=>{ const d = e.key==='ArrowRight' ? 1 : e.key==='ArrowLeft' ? -1 : 0; if(!d) return; e.preventDefault(); e.stopPropagation(); go(T[(i + d + T.length) % T.length].dataset.ch); box.querySelector('#nq-gt-' + nq.ch).focus(); });
  NQ_CHAPTER[nq.ch](L, box.querySelector('#nq-chbody'));
}
export const nqPara = s => String(s).split(/\n\s*\n/).map(x=> `<p>${esc(x.trim())}</p>`).join('');
export const NQ_CHAPTER = {
  story(L, el){
    const n = (i, t)=> `<span class="ds-kick"><span class="ds-sn tnum">${i}</span>${t}</span>`;
    el.innerHTML = `<div class="ds-read ds-story">
      <section class="ds-card ds-q1">${n(1, 'The problem')}<p class="ds-lead">${esc(L.problem)}</p></section>
      <section class="ds-card ds-limit">${n(2, 'Why this exists')}${nqPara(L.why)}</section>
      <section class="ds-card">${n(3, 'The idea')}${nqPara(L.idea)}</section>
      <section class="ds-card">${n(4, 'What to watch in the simulation')}<ul class="ds-goals">${L.watch.map(w=> `<li>${esc(w)}</li>`).join('')}</ul></section></div>`;
  },
  try(L, el){
    el.innerHTML = `<div class="ds-read"><section class="ds-card"><span class="ds-kick">Change the inputs and watch what changes</span><p class="ds-note">Each button sets the simulation's inputs and plays it again from the start.</p>
      <ol class="nq-tries">${L.tries.map((x, i)=> `<li><p>${esc(x.say)}</p><button type="button" class="btn sm" data-try="${i}">${DS_ICON.play}Try it</button>${x.see ? `<p class="nq-see"><b>What you should see.</b> ${esc(x.see)}</p>` : ''}</li>`).join('')}</ol></section>
      <section class="ds-card"><span class="ds-kick">On your own</span><p>${esc(L.explore)}</p></section></div>`;
    el.querySelectorAll('[data-try]').forEach(b=> b.onclick = ()=>{ const x = L.tries[+b.dataset.try]; if(nq.player && nq.player.alive){ nq.player.set(x.set); const c = $('#nq-main'); if(c && dsNarrow()) c.scrollIntoView({block:'start', behavior:'smooth'}); } });
  },
  real(L, el){
    el.innerHTML = `<div class="ds-read">${L.real.map(r=> `<section class="ds-card"><span class="ds-kick">${esc(r.title)}</span>${r.note ? `<p>${esc(r.note)}</p>` : ''}<pre class="nq-code"><code>${esc(r.code)}</code></pre><p class="nq-lang">${esc(r.lang)}</p></section>`).join('')}
      <p class="ds-note">This is the syntax you would type against the real product. The simulation runs the same operations on its model, labelled above the stage.</p></div>`;
  },
  trade(L, el){
    el.innerHTML = `<div class="ds-read"><section class="ds-card ds-cheat"><span class="ds-kick">What it costs and when to use it</span><dl>
      <div><dt>Use it when</dt><dd>${esc(L.use)}</dd></div><div><dt>Avoid it when</dt><dd>${esc(L.avoid)}</dd></div>
      <div><dt>Trade-offs</dt><dd><ul>${L.costs.map(x=> `<li>${esc(x)}</li>`).join('')}</ul></dd></div>
      <div><dt>Common mistakes</dt><dd><ul>${L.mistakes.map(x=> `<li>${esc(x)}</li>`).join('')}</ul></dd></div></dl></section></div>`;
  },
  test(L, el){
    const st = nq.quiz && nq.quiz.id===L.id ? nq.quiz : (nq.quiz = {id:L.id, ans:{}});
    const probs = (NQ.problems || []).filter(p=> (p.lessons || []).includes(L.id));
    const ivq = (NQ.interview || []).filter(q=> (q.lessons || []).includes(L.id));
    el.innerHTML = `<div class="ds-read"><section class="ds-card"><span class="ds-kick">Questions (optional)</span><ol class="ds-quiz">${L.quiz.map((x, i)=>{ const a = st.ans[i];
      return `<li><p class="ds-qq">${esc(x.q)}</p><div class="ds-qo" role="group" aria-label="Answers">${x.opts.map((o, j)=> `<button type="button" class="ds-qb${a!=null && j===x.a ? ' ok' : ''}${a===j && j!==x.a ? ' no' : ''}" data-q="${i}" data-o="${j}" ${a!=null ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>
        ${a!=null ? `<p class="ds-qr"><span class="${a===x.a ? 'good' : 'bad'}">${a===x.a ? 'Right.' : 'Not quite.'}</span> ${esc(x.why)}</p>` : ''}</li>`; }).join('')}</ol></section>
      ${probs.length ? `<section class="ds-card"><span class="ds-kick">Practise it</span><ul class="ds-probs">${probs.map(p=> `<li><button type="button" class="ds-prob" data-prob="${p.id}"><span class="tnum">${p.n}</span><b>${esc(p.title)}</b><small>${esc(p.level)}</small></button></li>`).join('')}</ul></section>` : ''}
      ${ivq.length ? `<section class="ds-card"><span class="ds-kick">In interviews</span><ul class="nq-ivl">${ivq.map(q=> `<li><button type="button" class="link-btn inline" data-iq="${q.id}">${sqInline(q.q)}</button></li>`).join('')}</ul></section>` : ''}</div>`;
    el.querySelectorAll('[data-q]').forEach(b=> b.onclick = ()=>{ st.ans[+b.dataset.q] = +b.dataset.o; if(Object.keys(st.ans).length===L.quiz.length && !nqP(L.id).quiz) nqSave(L.id, s=>{ s.quiz = {right:L.quiz.filter((x, i)=> st.ans[i]===x.a).length, of:L.quiz.length}; }); NQ_CHAPTER.test(L, el); });
    el.querySelectorAll('[data-prob]').forEach(b=> b.onclick = ()=>{ if(typeof nqOpenProblem==='function') nqOpenProblem(b.dataset.prob); });
    el.querySelectorAll('[data-iq]').forEach(b=> b.onclick = ()=>{ if(typeof nqOpenQuestion==='function') nqOpenQuestion(b.dataset.iq); });
  },
};

/* ---------- the page ---------- */
export function nqStop(){ if(nq.player) nq.player.kill(); nq.player = null; if(typeof nqPlayStop==='function') nqPlayStop(); }
export function nqGo(tab){ nq.tab = tab; if(tab==='learn') nq.id = null; if(mode!=='nosql') setMode('nosql'); else { renderNosql(); routeSync(); } scrollTo(0, 0); }
/* a section appears only once its part of the module is built: no empty tabs */
export function nqTabReady(k){ return k==='learn' || (k==='play' && typeof nqPlayRender==='function') || (k==='practice' && typeof nqPracticeRender==='function') || (k==='interview' && typeof nqInterviewRender==='function'); }
export function renderNosql(){
  const box = $('#nosql'); if(!box) return;
  nqStop();
  if(!nqTabReady(nq.tab)) nq.tab = 'learn';
  if(nq.tab==='learn' && nq.id && NQ_LES[nq.id]) return nqRenderLesson();
  if(nq.tab==='practice' && nq.prob && typeof nqRenderProblem==='function') return nqRenderProblem();
  let body = '';
  if(nq.tab==='learn') body = nqIndex();
  else body = '<div id="nq-root"></div>';
  const c = nqCounts(), tabs = NQ_TABS.filter(t=> nqTabReady(t[0])), nx = nqNext();
  const lede = 'Documents, keys, columns, graphs and vectors, and what happens when your data lives on many machines. Every lesson runs a live model you can change and break.';
  const facts = [[NQ.lessons.length, 'lessons'], [NQ.tracks.length, NQ.tracks.length===1 ? 'track' : 'tracks'], [(NQ.problems || []).length, 'problems'], [(NQ.interview || []).length, 'interview questions']].filter(x=> x[0]);
  const head = nq.tab==='learn' ? dbHero({id:'nq-mach', kick:'Course 2 · Databases', title:'NoSQL and Distributed Databases', lede, facts, done:c.done, all:c.all,
      next: nx ? {attr:`data-les="${nx.id}"`, text:`${nx.why}: ${NQ_LES[nx.id].title}`} : null})
    : `<header class="ds-head"><h1>NoSQL and Distributed Databases</h1><p class="ds-lede">${esc(lede)}</p></header>`;
  box.innerHTML = `<div class="lr-subbar nq-hubbar">${typeof lrAreaBack==='function' ? lrAreaBack('databases') : ''}</div><div class="ds-in db-mod">${head}
    ${tabs.length > 1 ? `<nav class="ds-tabs" role="tablist" aria-label="NoSQL sections">${tabs.map(([k, t, i])=> `<button type="button" role="tab" class="ds-tab" data-tab="${k}" aria-selected="${nq.tab===k}">${i}<span>${t}</span></button>`).join('')}</nav>` : ''}<div class="ds-body">${body}</div></div>`;
  box.querySelectorAll('[data-tab]').forEach(b=> b.onclick = ()=> nqGo(b.dataset.tab));
  dsTabKeys(box);
  if(nq.tab==='learn'){ nqWireIndex(box); dbMachine($('#nq-mach'), 'nosql', {live:true, title:'Live: a cluster of nodes'}); nqThumbs(box); }
  else if(nq.tab==='play' && typeof nqPlayRender==='function') nqPlayRender($('#nq-root'));
  else if(nq.tab==='practice' && typeof nqPracticeRender==='function') nqPracticeRender($('#nq-root'));
  else if(nq.tab==='interview' && typeof nqInterviewRender==='function') nqInterviewRender($('#nq-root'));
}
PAGES.nosql = {
  el:'#nosql', tab:'databases',
  render: renderNosql,
  stop: nqStop,
  home(){ nqStop(); nq.id = null; nq.tab = 'learn'; renderNosql(); routeSync(); },
  route: ()=> nq.tab==='learn' ? (nq.id ? '/' + nq.id + (nq.ch!=='story' ? '/' + nq.ch : '') : '') : '/' + nq.tab + (nq.tab==='practice' && nq.prob ? '/' + nq.prob : nq.tab==='interview' && nq.iq ? '/' + nq.iq : ''),
  open(rest){
    const p = (rest || '').split('/');
    if(NQ_LES[p[0]]){ const ch = NQ_GUIDE.some(c=> c[0]===p[1]) ? p[1] : 'story';
      if(nq.tab==='learn' && nq.id===p[0] && $('#nq-guide')){ if(nq.ch!==ch){ nq.ch = ch; nqGuide(NQ_LES[p[0]]); } }
      else { nq.tab = 'learn'; nq.id = p[0]; nq.ch = ch; renderNosql(); } }
    else if(['play', 'practice', 'interview'].includes(p[0])){ nq.tab = p[0]; nq.id = null; if(p[0]==='practice') nq.prob = p[1] || null; if(p[0]==='interview') nq.iq = p[1] || null; renderNosql(); }
    else { nq.tab = 'learn'; nq.id = null; renderNosql(); }
  },
  search(add){
    add('NoSQL and distributed databases', 'Databases · the curriculum', ()=> nqGo('learn'));
    NQ.lessons.forEach(L=> add(L.title, 'NoSQL lesson · ' + nqTrackOf(L.id).title, ()=> nqOpen(L.id)));
  },
};
/* the live parts of the catalog entry (07a-catalog.js LR_TRACKS has its title, words and place) */
lrTrack({id:'nosql',
  stats:()=> [[NQ.lessons.length, 'lessons'], [(NQ.problems || []).length, 'problems'], [(NQ.interview || []).length, 'interview questions']].filter(x=> x[0]),
  progress:()=>{ const c = nqCounts(); return c.done ? `${c.done} of ${c.all} lessons done` : ''; },
  pct:()=>{ const c = nqCounts(); return c.done / Math.max(1, c.all); },
  next:()=>{ const n = nqNext(); return n ? `${n.why==='Start here' ? 'Start' : 'Continue'}: ${NQ_LES[n.id].title}` : ''; },
  visual:el=> dbMachine(el, 'nosql', {title:'Live: writes spreading over the nodes'})});
window.LR_NOSQL = { data:NQ, sims:NQ_SIMS, state:nq, open:nqOpen, player:()=> nq.player };
