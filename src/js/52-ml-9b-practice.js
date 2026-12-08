/* 52-ml-9b-practice.js: ML exercises (#/learnml/practice). Playground challenges from content/ml/challenges.toml:
   each opens the Playground with the data and some settings locked and a starting setup that misses the goal. The
   finished run is judged on the sample shown and then, trained again from scratch, on a second sample of the same data
   (seed 101): a challenge is solved only when every goal holds on both. Progress is stored as lr.ml.ch.<id>. */
const ML_CH = (MLD.challenges || []), ML_CH_BY = Object.fromEntries(ML_CH.map(c=> [c.id, c]));
const ML_CH_LEVELS = ['Easy', 'Medium', 'Hard'];
const mlChDone = id => { try{ return !!(JSON.parse(store.get('lr.ml.ch.' + id) || 'null') || {}).solved; }catch(e){ return false; } };
const mlChModels = c => (c.models || [c.model]).map(m=> MLPL_MODELS[m].name).join(', ');

function mlPracticeRender(host){
  if(ml.chId && ML_CH_BY[ml.chId]) return mlChOpenView(host, ML_CH_BY[ml.chId]);
  const done = ML_CH.filter(c=> mlChDone(c.id)).length;
  host.innerHTML = `<div class="mlch-list"><p class="mlch-intro">Each exercise opens the Playground with a goal, some settings locked and a starting setup that misses it. Change what you are allowed to change and train. To pass, the goal must hold on the sample you see <b>and</b> on a second sample the model has never met. <span class="tnum">${done} of ${ML_CH.length}</span> solved.</p>
    ${ML_CH_LEVELS.map(lv=>{ const cs = ML_CH.filter(c=> c.level===lv); if(!cs.length) return '';
      return `<section class="mlch-lv"><h2>${lv} <span class="tnum">${cs.filter(c=> mlChDone(c.id)).length}/${cs.length}</span></h2><ul class="mlch-grid">${cs.map(c=> `<li><button type="button" class="mlch-card${mlChDone(c.id) ? ' done' : ''}" data-ch="${c.id}">
        <span class="mlch-t">${mlChDone(c.id) ? `<span class="ds-st done" aria-label="Solved">${DS_ICON.check}</span>` : '<span class="ds-st" aria-label="Not solved"></span>'}${esc(c.title)}</span>
        <span class="mlch-m">${esc(mlChModels(c))} · ${esc(MLPL_SETS[c.data.set].name)}</span>
        <span class="mlch-goals">${c.goal.map(g=> `<span class="mlch-chip">${esc(mlplGoalText(g))}</span>`).join('')}</span></button></li>`).join('')}</ul></section>`; }).join('')}</div>`;
  host.querySelectorAll('[data-ch]').forEach(b=> b.onclick = ()=> mlChOpen(b.dataset.ch));
}
function mlChOpen(id){ if(!ML_CH_BY[id]) return; ml.tab = 'practice'; ml.id = null; ml.chId = id; if(mode!=='learnml') setMode('learnml'); else { renderMl(); routeSync(); } scrollTo(0, 0); }
function mlChOpenView(host, c){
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
function mlChLeave(){ if(!mlpl.ch) return; mlpl.ch = null; mlpl.chState = null; if(mlpl.free){ const f = mlpl.free; Object.assign(mlpl, {set:f.set, noise:f.noise, n:f.n, seed:f.seed, model:f.model, s:f.s}); mlpl.free = null; } }

/* the goal panel: each goal on the sample shown (at the current checkpoint), then the second sample's verdict */
function mlChGoal(r, cp){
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
function mlChJudge(r){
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
window.LR_ML_PRACTICE = { list:ML_CH, open:mlChOpen, done:mlChDone };
