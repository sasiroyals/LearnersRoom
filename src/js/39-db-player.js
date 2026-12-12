/* 39-db-player.js: the step player and scene helpers that the NoSQL module and the LLMs module share (Phase 2B: they
   lived in NoSQL's files, so opening an LLM lesson downloaded the whole NoSQL track). A module hands the player its own
   simulation registry and engine labels: nqPlayer(host, id, {sims, engines, ...}). The names keep their nq prefix,
   where the player started, so the NoSQL pages and their tests read as before. */
import { esc } from './00-core.js';
import { lrFitStage, lrSteps } from './00a-steps.js';
import { DS_ICON, dsReduce } from './20k-kit.js';
import { dbBump, dbMorph } from './39-db-fx.js';
/* LR2-VIS-001: the lesson's inputs start folded away (the stage must fit the window); once opened they stay open */
let dbInputsOpen = false;
export const nqEsc = s => esc(String(s));

/* a bar per thing: [{label, v, max, tone, k}] */
export function nqBars(items, o={}){
  const max = o.max || Math.max(1, ...items.map(x=> x.v));
  return `<div class="nq-bars${o.cls ? ' ' + o.cls : ''}">${items.map(x=> `<div class="nq-bar${x.tone ? ' t-' + x.tone : ''}"${x.k ? ` data-k="${nqEsc(x.k)}"` : ''}><span class="nq-bl">${x.label}</span><span class="nq-bt"><i style="width:${Math.min(100, 100*x.v/max).toFixed(2)}%"></i>${o.limit ? `<b class="nq-lim" style="left:${Math.min(100, 100*o.limit/max).toFixed(2)}%"></b>` : ''}</span><span class="nq-bv tnum">${x.show!=null ? x.show : x.v}</span></div>`).join('')}</div>`;
}
export const nqFmt = n => typeof n==='number' ? (Math.abs(n) >= 1000 ? n.toLocaleString('en-US', {maximumFractionDigits:0}) : String(Math.round(n*100)/100)) : String(n);

/* ---------- messages: ember packets that travel between machines after a step is drawn ---------- */
export function nqPackets(el, msgs, ms){
  if(!msgs || !msgs.length || dsReduce()) return;
  const sc = el.querySelector('.nq-sc'); if(!sc) return;
  const box = sc.getBoundingClientRect(); if(!box.width) return;
  const pos = id => { const n = sc.querySelector(`[data-node="${CSS.escape(id)}"]`); if(!n) return null; const r = n.getBoundingClientRect(); return [r.left - box.left + r.width/2, r.top - box.top + r.height/2]; };
  msgs.forEach((m, i)=>{
    const a = pos(m.from), b = pos(m.to); if(!a || !b) return;
    const p = document.createElement('div'); p.className = 'nq-pk k-' + (m.kind || 'msg'); p.innerHTML = m.label ? `<span>${nqEsc(m.label)}</span>` : '';
    p.style.left = a[0] + 'px'; p.style.top = a[1] + 'px'; sc.appendChild(p);
    const lost = m.kind==='lost';
    const end = lost ? [a[0] + (b[0] - a[0])*.55, a[1] + (b[1] - a[1])*.55] : b;
    const dur = (ms || 900) * (m.slow || 1), delay = i*Math.min(140, 600/msgs.length);
    const anim = p.animate([{transform:'translate(-50%,-50%) scale(.6)', opacity:0}, {opacity:1, offset:.12}, {transform:`translate(calc(-50% + ${end[0] - a[0]}px), calc(-50% + ${end[1] - a[1]}px)) scale(1)`, opacity: lost ? 0 : 1, offset:.92}, {transform:`translate(calc(-50% + ${end[0] - a[0]}px), calc(-50% + ${end[1] - a[1]}px)) scale(${lost ? 1.6 : .4})`, opacity:0}], {duration:dur, delay, easing:'cubic-bezier(.45,0,.25,1)', fill:'both'});
    /* the machine a message reaches gives a small jolt as it arrives; a lost one never arrives */
    anim.onfinish = ()=>{ p.remove(); if(lost) return; const t = sc.querySelector(`[data-node="${CSS.escape(m.to)}"]`); if(t) t.animate([{boxShadow:'0 0 0 0 var(--ref-soft)'}, {boxShadow:'0 0 0 7px var(--ref-soft)', offset:.4}, {boxShadow:'var(--shadow-sm)'}], {duration:480, easing:'ease-out'}); };
  });
}

/* ---------- input parsing helper shared by the simulations ---------- */
export function nqTry(f, fallback){ try{ return f(); }catch(e){ return fallback===undefined ? {err:e.message} : fallback; } }

/* ---------- the simulation player ---------- */
export function nqDwell(st){ const n = String(st.note || '').replace(/<[^>]+>/g, '').length; return Math.max(1300, Math.min(3600, 900 + n*24)); }
export function nqPlayer(host, simId, o={}){
  const S = o.sims[simId];   /* each module (NoSQL, LLMs) passes its own registry and engine labels */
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
    const E = o.engines[S.engine];
    host.innerHTML = `<div class="ds-ws nq-ws${o.compact ? ' compact' : ''}">
      <section class="ds-stage nq-stage" aria-label="${esc(S.title)} simulation">
        <div class="ds-stage-top"><span class="nq-model" tabindex="0" aria-describedby="nq-model-${esc(simId)}">${esc(E.name)}<span class="nq-model-tip" role="tooltip" id="nq-model-${esc(simId)}">${esc(E.real)}</span></span><span class="ds-inp">${esc(S.title)}</span><span class="spacer"></span>
          ${S.controls.length ? `<button type="button" class="ds-tb" data-a="inputs" aria-expanded="${!o.compact && dbInputsOpen}">${DS_ICON.edit}<span>Inputs</span></button>` : ''}
          ${o.onFocus ? `<button type="button" class="ds-tb" data-a="focus" aria-pressed="${!!o.focused}" title="Hide everything but the simulation (F)">${DS_ICON.focus}<span>Focus</span></button>` : ''}
          <button type="button" class="ds-tb" data-a="full" aria-label="Full screen" title="Full screen">${DS_ICON.full}</button></div>
        ${S.controls.length ? `<div class="nq-ctls"${o.compact || !dbInputsOpen ? ' hidden' : ''}></div>` : ''}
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
    else if(a==='inputs'){ const box = q('.nq-ctls'); box.hidden = !box.hidden; b.setAttribute('aria-expanded', !box.hidden); if(!o.compact) dbInputsOpen = !box.hidden; if(P.bar) lrFitStage(P.bar.el); }
    else if(a==='focus'){ if(o.onFocus) o.onFocus(); }
    else if(a==='full'){ const st = q('.nq-stage'); if(document.fullscreenElement) document.exitFullscreen(); else if(st.requestFullscreen) st.requestFullscreen().catch(()=>{}); }
  };
  P.compute(); P.render();
  return P;
}

export const nqPara = s => String(s).split(/\n\s*\n/).map(x=> `<p>${esc(x.trim())}</p>`).join('');

/* lesson chapters that read the same in both modules (NoSQL's NQ_CHAPTER and the LLMs page use these) */
export const DB_CHAPTER = {
  story(L, el){
    const n = (i, t)=> `<span class="ds-kick"><span class="ds-sn tnum">${i}</span>${t}</span>`;
    el.innerHTML = `<div class="ds-read ds-story">
      <section class="ds-card ds-q1">${n(1, 'The problem')}<p class="ds-lead">${esc(L.problem)}</p></section>
      <section class="ds-card ds-limit">${n(2, 'Why this exists')}${nqPara(L.why)}</section>
      <section class="ds-card">${n(3, 'The idea')}${nqPara(L.idea)}</section>
      <section class="ds-card">${n(4, 'What to watch in the simulation')}<ul class="ds-goals">${L.watch.map(w=> `<li>${esc(w)}</li>`).join('')}</ul></section></div>`;
  },
  trade(L, el){
    el.innerHTML = `<div class="ds-read"><section class="ds-card ds-cheat"><span class="ds-kick">What it costs and when to use it</span><dl>
      <div><dt>Use it when</dt><dd>${esc(L.use)}</dd></div><div><dt>Avoid it when</dt><dd>${esc(L.avoid)}</dd></div>
      <div><dt>Trade-offs</dt><dd><ul>${L.costs.map(x=> `<li>${esc(x)}</li>`).join('')}</ul></dd></div>
      <div><dt>Common mistakes</dt><dd><ul>${L.mistakes.map(x=> `<li>${esc(x)}</li>`).join('')}</ul></dd></div></dl></section></div>`;
  },
};
