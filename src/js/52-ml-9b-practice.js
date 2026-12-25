/* 52-ml-9b-practice.js: ML exercises (#/learnml/practice). Playground challenges from content/ml/challenges.toml:
   each opens the Playground with the data and some settings locked and a starting setup that misses the goal. The
   finished run is judged on the sample shown and then, trained again from scratch, on a second sample of the same data
   (seed 101): a challenge is solved only when every goal holds on both. Progress is stored as lr.ml.ch.<id>.
   Code exercises from content/ml/code.toml: write one ML function in plain Python. It runs in the browser (Skulpt, the
   runner of the Python course) against every test; the first two are shown as examples. Solved = all tests pass, stored as
   lr.ml.code.<id> with the draft in lr.ml.code.<id>.draft. */
import { lrPremOpen } from './00c-loader.js';
import { esc, store } from './00-core.js';
import { mode, setMode } from './00d-modes.js';
import { toast } from './00e-ui.js';
import { explainError, pyIsReady, runPy } from './04-tracer.js';
import { Auth } from './10-auth.js';
import { routeSync } from './16-router.js';
import { DS_ICON } from './20k-kit.js';
import { mlNum, mlPctS } from './52-ml-1-kit.js';
import { ML_LES, ml, mlOpen, renderMl } from './52-ml-9-page.js';
import { MLPL_MODELS, MLPL_SAMPLE2, MLPL_SETS, mlPlayRender, mlpl, mlplChStart, mlplGoalText, mlplMeets, mlplMetrics, mlplSecond } from './52-ml-9a-play.js';
import { ML_DATA as MLD } from './gen/ml.ML_DATA.js';
export const ML_CH = (MLD.challenges || []), ML_CH_BY = Object.fromEntries(ML_CH.map(c=> [c.id, c]));
export const ML_CH_LEVELS = ['Easy', 'Medium', 'Hard'];
export const mlChDone = id => { try{ return !!(JSON.parse(store.get('lr.ml.ch.' + id) || 'null') || {}).solved; }catch(e){ return false; } };
export const mlChModels = c => (c.models || [c.model]).map(m=> MLPL_MODELS[m].name).join(', ');

export const ML_CX = (MLD.code || []), ML_CX_BY = Object.fromEntries(ML_CX.map(c=> [c.id, c]));
export const mlCxSt = id => { try{ return JSON.parse(store.get('lr.ml.code.' + id) || 'null') || {}; }catch(e){ return {}; } };
export const mlCxDone = id => !!mlCxSt(id).solved;
export const mlCxFn = c => (c.starter.match(/def\s+(\w+)/) || [])[1] || '';

export function mlPracticeRender(host){
  /* an exercise after the free preview whose text is not here yet: the list shows, and it opens once it arrives */
  if(ml.chId && lrPremOpen(ML_CH_BY[ml.chId] || ML_CX_BY[ml.chId], (id=> ()=> mlChOpen(id))(ml.chId))) ml.chId = null;
  if(ml.chId && ML_CH_BY[ml.chId]) return mlChOpenView(host, ML_CH_BY[ml.chId]);
  if(typeof mlChLeave==='function') mlChLeave();
  if(ml.chId && ML_CX_BY[ml.chId]) return mlCxOpenView(host, ML_CX_BY[ml.chId]);
  const done = ML_CH.filter(c=> mlChDone(c.id)).length, cdone = ML_CX.filter(c=> mlCxDone(c.id)).length;
  const jump = ML_CX.length ? `<nav class="mlch-jump" aria-label="Kinds of exercise"><a href="#mlch-sec-play">Playground challenges <span class="tnum">${done}/${ML_CH.length}</span></a><a href="#mlch-sec-code">Code exercises <span class="tnum">${cdone}/${ML_CX.length}</span></a></nav>` : '';
  host.innerHTML = `<div class="mlch-list">${jump}<h2 class="mlch-sec" id="mlch-sec-play">Playground challenges</h2><p class="mlch-intro">Each one opens the Playground with a goal, some settings locked and a starting setup that misses it. Change what you are allowed to change and train. To pass, the goal must hold on the sample you see <b>and</b> on a second sample the model has never met. <span class="tnum">${done} of ${ML_CH.length}</span> solved.</p>
    ${ML_CH_LEVELS.map(lv=>{ const cs = ML_CH.filter(c=> c.level===lv); if(!cs.length) return '';
      return `<section class="mlch-lv"><h2>${lv} <span class="tnum">${cs.filter(c=> mlChDone(c.id)).length}/${cs.length}</span></h2><ul class="mlch-grid">${cs.map(c=> `<li><button type="button" class="mlch-card${mlChDone(c.id) ? ' done' : ''}" data-ch="${c.id}">
        <span class="mlch-t">${mlChDone(c.id) ? `<span class="ds-st done" aria-label="Solved">${DS_ICON.check}</span>` : '<span class="ds-st" aria-label="Not solved"></span>'}${esc(c.title)}</span>
        <span class="mlch-m">${esc(mlChModels(c))} · ${esc(MLPL_SETS[c.data.set].name)}</span>
        <span class="mlch-goals">${c.goal.map(g=> `<span class="mlch-chip">${esc(mlplGoalText(g))}</span>`).join('')}</span></button></li>`).join('')}</ul></section>`; }).join('')}
    ${ML_CX.length ? `<h2 class="mlch-sec" id="mlch-sec-code">Code exercises</h2><p class="mlch-intro">Write the maths behind a model as one Python function, with no libraries. Your code runs in the browser against every test; the first two are shown as examples. <span class="tnum">${cdone} of ${ML_CX.length}</span> solved.</p>
    ${ML_CH_LEVELS.map(lv=>{ const cs = ML_CX.filter(c=> c.level===lv); if(!cs.length) return '';
      return `<section class="mlch-lv"><h2>${lv} <span class="tnum">${cs.filter(c=> mlCxDone(c.id)).length}/${cs.length}</span></h2><ul class="mlch-grid">${cs.map(c=> `<li><button type="button" class="mlch-card${mlCxDone(c.id) ? ' done' : ''}" data-cx="${c.id}">
        <span class="mlch-t">${mlCxDone(c.id) ? `<span class="ds-st done" aria-label="Solved">${DS_ICON.check}</span>` : '<span class="ds-st" aria-label="Not solved"></span>'}${esc(c.title)}</span>
        <span class="mlch-m"><code>${esc(mlCxFn(c))}()</code> · ${esc((ML_LES[c.lesson] || {}).title || '')}</span></button></li>`).join('')}</ul></section>`; }).join('')}` : ''}</div>`;
  host.querySelectorAll('[data-ch]').forEach(b=> b.onclick = ()=> mlChOpen(b.dataset.ch));
  host.querySelectorAll('[data-cx]').forEach(b=> b.onclick = ()=> mlChOpen(b.dataset.cx));
  host.querySelectorAll('.mlch-jump a').forEach(a=> a.onclick = e=>{ e.preventDefault(); const t = host.querySelector(a.getAttribute('href')); if(t) t.scrollIntoView({behavior:'smooth', block:'start'}); });
}
export function mlChOpen(id){ if(!ML_CH_BY[id] && !ML_CX_BY[id]) return; ml.tab = 'practice'; ml.id = null; ml.chId = id; if(mode!=='learnml') setMode('learnml'); else { renderMl(); routeSync(); } scrollTo(0, 0); }
export function mlChOpenView(host, c){
  if(!mlpl.free) mlpl.free = {set:mlpl.set, noise:mlpl.noise, n:mlpl.n, seed:mlpl.seed, model:mlpl.model, s:JSON.parse(JSON.stringify(mlpl.s))};
  const st = mlplChStart(c);
  Object.assign(mlpl, {ch:c, chState:null, set:c.data.set, noise:c.data.noise, n:st.n, seed:1, model:st.model}); mlpl.s[st.model] = st.s;
  const lesson = ML_LES[c.lesson], i = ML_CH.indexOf(c), nx = ML_CH[i + 1];
  host.innerHTML = `<div class="mlch-head"><button type="button" class="link-btn mlch-back" data-back>← All exercises</button>
      <h2>${esc(c.title)} <span class="mlch-lvl">${esc(c.level)}</span>${mlChDone(c.id) ? ' <span class="mlch-solved">Solved</span>' : ''}</h2>
      <p class="mlch-story">${esc(c.story)}</p>
      <div class="mlch-goals">${c.goal.map(g=> `<span class="mlch-chip">${esc(mlplGoalText(g))}</span>`).join('')}<span class="mlch-chip soft">on both samples</span></div>
      <div class="mlch-tools"><button type="button" class="btn sm" data-hint>Show a hint</button>${lesson ? `<button type="button" class="btn sm" data-les="${lesson.id}">Review: ${esc(lesson.title)}</button>` : ''}${nx ? `<button type="button" class="btn sm" data-next="${nx.id}">Next exercise</button>` : ''}</div>
      <ol class="mlch-hints" hidden></ol></div><div id="mlch-play"></div>`;
  host.querySelector('[data-back]').onclick = ()=>{ ml.chId = null; renderMl(); routeSync(); };
  let shown = 0; const hb = host.querySelector('[data-hint]'), ol = host.querySelector('.mlch-hints');
  hb.onclick = ()=>{ if(shown < c.hint.length){ ol.insertAdjacentHTML('beforeend', `<li>${esc(c.hint[shown++])}</li>`); ol.hidden = false; } if(shown >= c.hint.length){ hb.disabled = true; hb.textContent = 'No more hints'; } };
  const lb = host.querySelector('[data-les]'); if(lb) lb.onclick = ()=> mlOpen(lb.dataset.les);
  const nb = host.querySelector('[data-next]'); if(nb) nb.onclick = ()=> mlChOpen(nb.dataset.next);
  mlPlayRender(host.querySelector('#mlch-play'));
}
/* leaving a challenge gives the free Playground back exactly as it was */
export function mlChLeave(){ if(!mlpl.ch) return; mlpl.ch = null; mlpl.chState = null; if(mlpl.free){ const f = mlpl.free; Object.assign(mlpl, {set:f.set, noise:f.noise, n:f.n, seed:f.seed, model:f.model, s:f.s}); mlpl.free = null; } }

/* the goal panel: each goal on the sample shown (at the current checkpoint), then the second sample's verdict */
export function mlChGoal(r, cp){
  const box = mlpl.host && mlpl.host.querySelector('.mlpl-goal'); if(!box || !mlpl.ch) return;
  const c = mlpl.ch, m = mlplMetrics(cp), ok = mlplMeets(m, c.goal), S = mlpl.chState && mlpl.chState.run===r ? mlpl.chState : null, last = cp===r.cps[r.cps.length - 1];
  const val = (g, mm)=> g[0]==='gap' ? `${mlNum(mm.gap, 1)} points` : mlPctS(mm[g[0]], 1);
  let s2 = '';
  if(!last) s2 = '<p class="mlch-s2">Train to the last step to be judged.</p>';
  else if(!ok.every(Boolean)) s2 = '<p class="mlch-s2 bad">Not yet on this sample. Change a setting and train again.</p>';
  else if(!S || S.pending) s2 = `<p class="mlch-s2">This sample passes. Now training from scratch on a second sample (#${MLPL_SAMPLE2})…</p>`;
  else { const ok2 = mlplMeets(S.m2, c.goal);
    s2 = `<p class="mlch-s2 ${S.pass ? 'ok' : 'bad'}">Second sample (#${MLPL_SAMPLE2}): ${c.goal.map((g, i)=> `${esc(mlplGoalText(g))}: ${val(g, S.m2)} ${ok2[i] ? '✓' : '✗'}`).join('; ')}.</p>` +
      (S.pass ? `<p class="mlch-win"><b>Solved.</b> ${esc(c.why)}</p>` : '<p class="mlch-s2">It passed here by luck of the sample, not on new data. Find settings that hold up on both.</p>'); }
  box.innerHTML = `<div class="al-ph"><span>Goal</span></div><ul class="mlch-gl">${c.goal.map((g, i)=> `<li class="${ok[i] ? 'ok' : 'no'}"><span>${esc(mlplGoalText(g))}</span><b class="tnum">${val(g, m)} ${ok[i] ? '✓' : '✗'}</b></li>`).join('')}</ul>${s2}`;
}
export function mlChJudge(r){
  const c = mlpl.ch, m1 = mlplMetrics(r.cps[r.cps.length - 1]);
  if(!mlplMeets(m1, c.goal).every(Boolean)){ mlpl.chState = {run:r, m1, pending:false, pass:false, m2:null}; return; }
  const S = mlpl.chState = {run:r, m1, pending:true};
  mlChGoal(r, r.cps[mlpl.k]);
  mlplSecond(r.cfg, m2=>{
    if(mlpl.chState!==S) return;
    S.m2 = m2; S.pending = false; S.pass = mlplMeets(m2, c.goal).every(Boolean);
    if(S.pass && !mlChDone(c.id)){ store.set('lr.ml.ch.' + c.id, JSON.stringify({solved:true, at:Date.now(), s:r.cfg.s, model:r.cfg.model, n:r.cfg.n}));
      if(typeof toast==='function') toast('Solved: ' + c.title); if(typeof Auth!=='undefined' && Auth.save) Auth.save(); }
    if(mlpl.run===r) mlChGoal(r, r.cps[mlpl.k]);
  });
}

/* ---------- code exercises ---------- */
export const mlcx = {id:null, busy:false, res:null, hints:0};
export function mlCxOpenView(host, c){
  if(mlcx.id!==c.id){ mlcx.id = c.id; mlcx.res = null; mlcx.hints = 0; }
  const st = mlCxSt(c.id), draft = store.get('lr.ml.code.' + c.id + '.draft');
  const lesson = ML_LES[c.lesson], i = ML_CX.indexOf(c), nx = ML_CX[i + 1];
  host.innerHTML = `<div class="mlcx">
    <div class="mlch-head"><button type="button" class="link-btn mlch-back" data-back>← All exercises</button>
      <h2>${esc(c.title)} <span class="mlch-lvl">${esc(c.level)}</span>${st.solved ? ' <span class="mlch-solved">Solved</span>' : ''}</h2></div>
    <div class="mlcx-cols">
      <section class="mlcx-l" aria-label="Exercise">
        <p class="mlch-story">${esc(c.story)}</p>
        <div class="al-ph"><span>Examples</span></div>
        <ul class="mlcx-ex">${c.tests.slice(0, 2).map(t=> `<li><code>${esc(t.call)}</code><span>→</span><code>${esc(t.expect)}</code></li>`).join('')}</ul>
        <p class="mlcx-note">Submit also runs ${c.tests.length - 2} more test${c.tests.length - 2===1 ? '' : 's'} with other inputs.</p>
        <div class="mlch-tools"><button type="button" class="btn sm" data-hint>Show a hint</button>${lesson ? `<button type="button" class="btn sm" data-les="${lesson.id}">Review: ${esc(lesson.title)}</button>` : ''}${nx ? `<button type="button" class="btn sm" data-next="${nx.id}">Next exercise</button>` : ''}</div>
        <ol class="mlch-hints"${mlcx.hints ? '' : ' hidden'}>${c.hints.slice(0, mlcx.hints).map(h=> `<li>${esc(h)}</li>`).join('')}</ol>
        ${st.solved ? `<p class="mlch-win"><b>Solved.</b> ${esc(c.why)}</p>` : ''}
        ${st.solved || st.shown ? `<div class="al-ph"><span>${st.solved ? 'A reference solution' : 'Solution'}</span></div><pre class="mlcx-sol">${esc(c.solution.trim())}</pre>` : `<button type="button" class="link-btn mlcx-show" data-show>Show the solution</button>`}
      </section>
      <section class="mlcx-r" aria-label="Your code">
        <textarea class="sq-ed mlcx-ed" id="mlcx-ed" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Your Python code">${esc(draft!=null ? draft : c.starter)}</textarea>
        <div class="mlcx-btns"><button type="button" class="btn" data-run>Run examples</button><button type="button" class="btn primary" data-submit>Submit</button><span class="spacer"></span><button type="button" class="link-btn" data-reset>Start over</button></div>
        <div class="mlcx-out" aria-live="polite">${mlCxOutHtml(c)}</div>
      </section>
    </div></div>`;
  const q = s=> host.querySelector(s), ed = q('#mlcx-ed');
  q('[data-back]').onclick = ()=>{ ml.chId = null; renderMl(); routeSync(); };
  const hb = q('[data-hint]'), ol = q('.mlch-hints'); const hs = ()=>{ if(mlcx.hints >= c.hints.length){ hb.disabled = true; hb.textContent = 'No more hints'; } }; hs();
  hb.onclick = ()=>{ if(mlcx.hints < c.hints.length){ ol.insertAdjacentHTML('beforeend', `<li>${esc(c.hints[mlcx.hints++])}</li>`); ol.hidden = false; } hs(); };
  const lb = q('[data-les]'); if(lb) lb.onclick = ()=> mlOpen(lb.dataset.les);
  const nb = q('[data-next]'); if(nb) nb.onclick = ()=> mlChOpen(nb.dataset.next);
  const sb = q('[data-show]'); if(sb) sb.onclick = ()=>{ store.set('lr.ml.code.' + c.id, JSON.stringify(Object.assign(mlCxSt(c.id), {shown:true}))); mlCxOpenView(host, c); };
  ed.oninput = ()=> store.set('lr.ml.code.' + c.id + '.draft', ed.value);
  ed.onkeydown = e=>{ if(e.key==='Tab' && !e.shiftKey){ e.preventDefault(); const a = ed.selectionStart; ed.setRangeText('    ', a, ed.selectionEnd, 'end'); ed.oninput(); }
    else if(e.key==='Enter' && (e.ctrlKey || e.metaKey)){ e.preventDefault(); mlCxRun(host, c, 'submit'); } };
  q('[data-run]').onclick = ()=> mlCxRun(host, c, 'run');
  q('[data-submit]').onclick = ()=> mlCxRun(host, c, 'submit');
  q('[data-reset]').onclick = ()=>{ ed.value = c.starter; store.set('lr.ml.code.' + c.id + '.draft', c.starter); mlcx.res = null; q('.mlcx-out').innerHTML = mlCxOutHtml(c); ed.focus(); };
}
export function mlCxOutHtml(c){
  const R = mlcx.res;
  if(mlcx.busy) return `<p class="mlcx-wait">${pyIsReady() ? 'Running your code…' : 'Loading the Python runner…'}</p>`;
  if(!R || R.id!==c.id) return '<p class="mlcx-wait">Run examples tries the two examples. Submit runs every test and marks the exercise solved when all pass.</p>';
  if(R.fail) return `<div class="sqp-v bad" role="status"><b>Could not run.</b> ${esc(R.fail)}</div>`;
  const pass = R.items.filter(x=> x.ok).length, all = R.items.length;
  let h = R.kind==='submit' ? (pass===all ? `<div class="sqp-v ok" role="status"><b>All ${all} tests pass.</b> Solved.</div>` : `<div class="sqp-v bad" role="status"><b>${pass} of ${all} tests pass.</b> Check the first one that fails.</div>`)
    : `<div class="sqp-v ${pass===all ? 'ok' : 'bad'}" role="status"><b>${pass} of ${all} examples pass.</b>${pass===all ? ' Submit to run every test.' : ''}</div>`;
  h += `<ol class="mlcx-tests">${R.items.map((x, k)=> `<li class="${x.ok ? 'ok' : 'no'}"><span class="mlcx-mk" aria-label="${x.ok ? 'passed' : 'failed'}">${x.ok ? '✓' : '✗'}</span><div><code>${esc(c.tests[R.idx[k]].call)}</code>
    ${x.ok ? `<span class="mlcx-got">→ <code>${esc(x.got)}</code></span>` : x.error ? `<p class="mlcx-err"><b>${esc(x.error)}</b>${x.line ? ` (line ${x.line})` : ''}${x.help ? `<br>${esc(x.help)}` : ''}</p>` : `<p class="mlcx-err">Expected <code>${esc(c.tests[R.idx[k]].expect)}</code>, got <code>${esc(x.got)}</code>.${x.out ? ` It also printed: <code>${esc(x.out.slice(0, 200))}</code>` : ''}</p>`}</div></li>`).join('')}</ol>`;
  return h;
}
/* numbers match when they agree to 1e-6 (relative for big ones): the browser's float rounding can differ from CPython's in
   the last digit (round(0.07, 4) prints 0.07000000000000001 in Skulpt). Lists and tuples must match in type and length. */
export const ML_CX_JUDGE = `
def __lr_close(a, b):
    if isinstance(a, bool) or isinstance(b, bool):
        return a is b
    if isinstance(a, (int, float)) and isinstance(b, (int, float)):
        return abs(a - b) <= 1e-6 * max(1, abs(b))
    if isinstance(b, (list, tuple)):
        return type(a) == type(b) and len(a) == len(b) and all(__lr_close(x, y) for x, y in zip(a, b))
    return a == b
`;
/* runs the code once per test, each in a fresh interpreter run: the result comes back as repr() after a marker line */
export async function mlCxRun(host, c, kind){
  if(mlcx.busy) return;
  const ed = host.querySelector('#mlcx-ed'), out = host.querySelector('.mlcx-out'), code = ed.value.replace(/\s*$/, '\n');
  const btns = [...host.querySelectorAll('[data-run],[data-submit]')];
  mlcx.busy = true; btns.forEach(b=> b.disabled = true); out.innerHTML = mlCxOutHtml(c);
  const idx = c.tests.map((_, i)=> i).filter(i=> kind==='submit' || i < 2), items = [];
  let fail = null;
  try{
    for(const i of idx){
      const t = c.tests[i], r = await runPy(code + ML_CX_JUDGE + '__lr_r = ' + t.call + '\nprint("@@R" + repr(__lr_r))\nprint("@@OK" + str(__lr_close(__lr_r, ' + t.expect + ')))\n');
      const m = (r.out || '').match(/@@R(.*)\n@@OK(True|False)\n?$/), extra = (r.out || '').replace(/@@R.*\n@@OK.*\n?$/, '').trim();
      if(r.error){ const lines = code.split('\n').length; items.push({ok:false, error:(r.errorType || 'Error') + ': ' + String(r.error).replace(/^\w+:\s*/, ''), line: (r.lines || []).find(x=> x <= lines) || (r.line && r.line <= lines ? r.line : null), help: explainError(r.errorType, r.error, code)}); }
      else if(!m) items.push({ok:false, error:'No result came back.'});
      else items.push({ok: m[2]==='True', got: m[1], out: extra});
    }
  }catch(e){ fail = e && e.message || String(e); }
  mlcx.busy = false; btns.forEach(b=> b.disabled = false);
  mlcx.res = {id:c.id, kind, idx, items, fail};
  if(!fail && kind==='submit' && items.length===c.tests.length && items.every(x=> x.ok)){
    const was = mlCxDone(c.id);
    store.set('lr.ml.code.' + c.id, JSON.stringify(Object.assign(mlCxSt(c.id), {solved:true, at:Date.now()})));
    if(!was){ if(typeof toast==='function') toast('Solved: ' + c.title); if(typeof Auth!=='undefined' && Auth.save) Auth.save(); }
    if(ml.chId===c.id && host.isConnected) return mlCxOpenView(host, c);
  }
  if(host.isConnected) host.querySelector('.mlcx-out').innerHTML = mlCxOutHtml(c);
}
window.LR_ML_PRACTICE = { list:ML_CH, code:ML_CX, open:mlChOpen, done:mlChDone, codeDone:mlCxDone, get res(){ return mlcx.res; }, get busy(){ return mlcx.busy; } };
