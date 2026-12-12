/* 27-dsa.js: the DSA section (#/dsa). Three tabs: All Algorithms (the curriculum and its lessons), Important 150
   (interview practice) and Algorithm Playground (28-dsa-play.js).
   A lesson is data (content/dsa/lessons/*.toml, as DSA_LESSONS). Its page keeps the live simulation in the centre,
   stepping on its own from the moment the lesson opens (code in three languages, state, counters and predictions
   beside it), while a guide column on the left follows the brief's teaching journey: Problem (the task, the natural
   approach, its limit) · Idea · Cost (counted operations as n grows, and the derivation) · Check (quiz) · Summary
   (cheat sheet). The simulation player below is shared with the playground.

   Progress lives in localStorage (lr.dsa.<lesson id>) like the rest of the site: chapters seen, whether the simulation
   was watched to the end, predictions and quiz answers. Watching is recorded apart from answering correctly: a lesson
   counts as complete only when both happened. */
import { LR_META } from './gen/meta.js';
import { $, esc, lrAdv, lrMark, lrOn, lrRing, store } from './00-core.js';
import { lrSteps } from './00a-steps.js';
import { lrHas, lrWith } from './00c-loader.js';
import { PAGES, lang, mode, setMode } from './00d-modes.js';
import { dsHl } from './00e-ui.js';
import { ivOpen, tryOpen } from './00f-late.js';
import { dsDone, dsP } from './07d-meta.js';
import { lrGo, routeSync } from './16-router.js';
import { sx } from './19-search.js';
import { DS_EASE, DS_ICON, dsCodeHidden, dsMorph, dsNarrow, dsReduce, dsTabKeys, kitGuessGate, kitQuizGuess } from './20k-kit.js';
import { AL_EV, AL_OPS, alFind, alJava, alParse, alProgram, alTrace } from './21-algo.js';
import { DS_LABS } from './26b-dsa-bigo.js';
import { dsp, dspOpen, dspRender } from './28-dsa-play.js';
import { SR_SORTS, srStop } from './28a-dsa-sortrace.js';
import { DSA_CURRICULUM } from './gen/dsa.DSA_CURRICULUM.js';
import { DSA_LESSONS } from './gen/dsa.DSA_LESSONS.js';
export const DS_LES = {}; DSA_LESSONS.forEach(L=> DS_LES[L.id] = L);
export const DS_ORDER = []; DSA_CURRICULUM.forEach(m=> m.topic.forEach(t=>{ if(t.lesson && !DS_ORDER.includes(t.lesson)) DS_ORDER.push(t.lesson); }));
export const dsModOf = id => DSA_CURRICULUM.find(m=> m.topic.some(t=> t.lesson===id));
export const DS_LANGS = [['py', 'Python'], ['java', 'Java'], ['pseudo', 'Pseudocode']];
export const ds = { tab:'learn', id:null, ch:'story', focus:false, lang: store.get('lr.dsa.lang') || 'py', nav:false, q:'', open:{}, sim:null, player:null, mini:null, quizAt:0, race:[] };   /* race: the two players of the Playground's algorithm race (28-dsa-play.js) */

export const dsSave = (id, f)=>{ const p = dsP(id); f(p); p.at = Date.now(); store.set('lr.dsa.' + id, JSON.stringify(p)); };
export const dsStarted = id => { const p = dsP(id); return !!(p.ch && Object.keys(p.ch).length); };
export function dsStatus(id){ return !id ? 'later' : dsDone(id) ? 'done' : dsStarted(id) ? 'started' : 'new'; }

/* ---------- code: Python, Java and pseudocode with the running line marked (dsHl is in 00e-ui.js) ---------- */
export function dsCodeLines(A, I, lang){
  if(lang==='java') return alJava(A, I).replace(/\n$/, '').split('\n');
  if(lang==='pseudo') return A.P.lines;
  return alProgram(A, I).replace(/\n$/, '').split('\n');
}
export const dsTagLine = (A, lang, tag)=> (lang==='java' ? A.J : lang==='pseudo' ? A.P : A).L[tag];

/* Motion between two pictures, so every step visibly moves:
   - values with an identity (data-k) glide to their new place (FLIP), so a swap reads as a swap;
   - pointer labels (i, lo, hi, best, …) glide from the cell they left to the cell they point at now;
   - a cell whose value changed in place pops, and pieces that were not there before arrive;
   - graph and tree edges in use carry a moving dash (CSS), and node colours fade (CSS transitions).
   With reduced motion the picture simply changes. */

/* ---------- the simulation player (lessons and the playground) ----------
   Playback never stops by itself: once Play is pressed the run goes to the end. Questions live in the lesson's
   "Test your understanding" part and are only asked when the learner opens one (see dsTryPredict).
   Each step stays on screen long enough to read its caption. The bar under the stage is the shared step player
   (lrSteps in 00a-steps.js), the same one every module uses. */
/* how long a step stays on screen while playing: long enough to read its sentence and watch its motion. A step
   where nothing in the picture changes (only the code line moves on) passes quickly, so the scene keeps moving. */
export function dsDwell(st, prev){
  const n = String(st.note || '').replace(/<[^>]+>/g, '').length;
  if(prev && st.view && JSON.stringify(st.view)===JSON.stringify(prev.view)) return Math.max(520, Math.min(1200, 300 + n*12));
  return Math.max(1100, Math.min(2600, 800 + n*20));
}
export function dsPlayer(host, o){
  const A = alFind(o.sim), L = o.lesson || null;
  const P = { A, L, raw:{}, I:null, run:null, i:0, play:false, speed:o.speed || 1, timer:0, err:'', host, o, lang:ds.lang, alive:true };
  const saved = (()=>{ try{ return JSON.parse(store.get('lr.algo.' + A.id) || 'null'); }catch(e){ return null; } })();
  P.load = raw=>{ const R = alParse(A, raw || {}); if(R.err) return R.err; P.raw = raw || {}; P.I = R.I; P.run = alTrace(A, R.I); P.i = 0; return ''; };
  if(P.load(o.raw || (saved && saved.raw))) P.load({});
  P.stop = ()=>{ clearTimeout(P.timer); P.play = false; };
  P.kill = ()=>{ P.stop(); P.alive = false; };
  const q = s => host.querySelector(s);
  const keys = ()=> { const all = Object.keys(P.run.c), ord = [A.opk, ...all.filter(k=> k!==A.opk)]; return ord.filter(k=> AL_OPS[k]); };
  P.render = ()=>{
    const compact = !!o.compact, fields = A.inputs.map(f=> `<label class="al-f al-f-${f.type}"><span>${esc(f.label)}</span><input name="${f.k}" value="${esc(P.raw[f.k]!=null ? P.raw[f.k] : f.def)}" autocomplete="off" spellcheck="false"></label>`).join('');
    const hideCode = !compact && dsCodeHidden();
    host.innerHTML = `<div class="ds-ws${compact ? ' compact' : ''}${hideCode ? ' noside' : ''}">
      <section class="ds-stage" aria-label="${esc(A.title)} simulation">
        <div class="ds-stage-top"><span class="ds-inp">${esc(dsInputSay(A, P.I))}</span><span class="spacer"></span>${compact ? '' : `<span class="ds-chip" title="Counted by a step-by-step simulation of this code"><span>${esc(AL_OPS[A.opk])}</span><b class="tnum" data-c="${A.opk}">0</b></span>`}
          ${compact ? '' : `<button type="button" class="ds-tb" data-a="edit" aria-expanded="false">${DS_ICON.edit}<span>Your input</span></button><button type="button" class="ds-tb" data-a="rand" title="Random input">${DS_ICON.dice}<span>Random</span></button>${o.onFocus ? `<button type="button" class="ds-tb" data-a="focus" aria-pressed="${!!o.focused}" title="Hide everything but the simulation (F)">${DS_ICON.focus}<span>Focus</span></button>` : ''}<button type="button" class="ds-tb" data-a="code" aria-pressed="${!hideCode}" title="Show or hide the code panel (C)">${DS_ICON.code}<span>Code</span></button><button type="button" class="ds-tb" data-a="full" aria-label="Full screen" title="Full screen">${DS_ICON.full}</button>`}</div>
        ${compact ? '' : `<form class="al-form ds-form" hidden>${fields}<div class="al-fbtn"><button type="submit" class="btn-ink sm">Run</button><button type="button" class="btn sm" data-a="example">Example</button></div></form><p class="al-err ds-err" role="alert" hidden></p>`}
        <div class="al-canvas ds-canvas"></div>
        <div class="ds-say"><div aria-live="polite" class="ds-said"><p class="ds-what"></p><p class="ds-why" hidden></p><p class="ds-ev" aria-label="Operations in this step"></p></div></div>
        <div class="ds-ctl"></div>
      </section>
      ${compact ? `<p class="ds-mini-c"><span>${esc(AL_OPS[A.opk])}</span> <b class="tnum" data-c="${A.opk}">0</b></p>` : `<aside class="ds-side" aria-label="Code and execution">
        <section class="al-panel ds-codep" aria-label="Code"><div class="ds-ltabs" role="tablist" aria-label="Language">${DS_LANGS.map(([k, t])=> `<button type="button" role="tab" data-lang="${k}" aria-selected="${P.lang===k}">${t}</button>`).join('')}<span class="spacer"></span>${P.lang==='py' && !o.noEditor ? `<button type="button" class="link-btn inline ds-run" data-a="editor">Run it</button>` : ''}<button type="button" class="ds-x" data-a="code" aria-label="Hide the code panel" title="Hide the code panel (C)">${DS_ICON.close}</button></div><pre class="al-code ds-code"></pre></section>
        <section class="al-panel" aria-label="State"><div class="al-ph"><span>Variables</span></div><dl class="al-vars ds-vars"></dl>
          <div class="al-ph ds-cph"><span>Operations counted</span></div><dl class="ds-ctr">${keys().map(k=> `<div data-ck="${k}"><dt>${esc(AL_OPS[k])}</dt><dd class="tnum" data-c="${k}">0</dd></div>`).join('')}</dl>
          <div class="al-ph ds-cph"><span>Complexity</span></div><dl class="ds-cxl"><div><dt>Time</dt><dd>${esc(A.time)}</dd></div><div><dt>Extra space</dt><dd>${esc(A.space || '')}</dd></div></dl>
          <p class="ds-cxn">The counts above are measured on this input. Time and space are the theory: how the count grows with n. The Cost part of the lesson shows both side by side.</p></section>
      </aside>`}
    </div>`;
    host.querySelectorAll('[data-a]').forEach(b=> b.onclick = ()=> P.act(b.dataset.a));
    host.querySelectorAll('[data-lang]').forEach(b=> b.onclick = ()=>{ P.lang = ds.lang = b.dataset.lang; store.set('lr.dsa.lang', ds.lang); const was = P.play; P.stop(); P.render(); if(was) P.start(); });
    P.bar = lrSteps(q('.ds-ctl'), { restart:()=> P.act('first'), back:()=> P.act('back'), next:()=> P.act('fwd'), play:()=> P.act('play'), jump:k=>{ P.stop(); P.go(k - 1, true); } });
    const f = q('.ds-form'); if(f) f.onsubmit = e=>{ e.preventDefault(); P.apply(); };
    P.code(); P.go(P.i, true);
  };
  P.code = ()=>{ const pre = q('.ds-code'); if(!pre) return;
    pre.innerHTML = dsCodeLines(A, P.I, P.lang).map((t, j)=> `<div class="ln" data-ln="${j + 1}"><span class="n">${j + 1}</span><span>${dsHl(t, P.lang) || ' '}</span></div>`).join(''); };
  P.apply = ()=>{ const raw = {}; host.querySelectorAll('.ds-form input').forEach(x=> raw[x.name] = x.value);
    const e = P.load(raw), box = q('.ds-err');
    if(e){ box.textContent = e; box.hidden = false; return; }
    box.hidden = true; store.set('lr.algo.' + A.id, JSON.stringify({raw})); P.stop(); P.render(); if(o.onLoad) o.onLoad(P); };
  P.act = a=>{
    if(a==='first'){ P.stop(); P.go(0, true); }
    else if(a==='back'){ P.stop(); P.go(P.i - 1, true); }
    else if(a==='fwd'){ P.stop(); P.go(P.i + 1); }
    else if(a==='next'){ P.stop(); if(P.i >= P.run.steps.length - 1) P.go(0, true); else P.go(P.i + 1); }
    else if(a==='last'){ P.stop(); P.go(P.run.steps.length - 1, true); }
    else if(a==='restart'){ P.stop(); P.go(0, true); P.start(); }
    else if(a==='play'){ P.play ? (P.stop(), P.sync()) : P.start(); }
    else if(a==='rand'){ const r = A.rand(); P.load(r); store.set('lr.algo.' + A.id, JSON.stringify({raw:r})); P.stop(); P.render(); if(o.onLoad) o.onLoad(P); }
    else if(a==='example'){ P.load({}); P.stop(); P.render(); if(o.onLoad) o.onLoad(P); }
    else if(a.startsWith('try:')){ const t = (L && L.tries || [])[+a.slice(4)]; if(!t) return; P.load(t.set); store.set('lr.algo.' + A.id, JSON.stringify({raw:t.set})); P.stop(); P.render(); if(o.onLoad) o.onLoad(P); }
    else if(a==='edit'){ const f = q('.ds-form'), b = q('[data-a="edit"]'); f.hidden = !f.hidden; b.setAttribute('aria-expanded', !f.hidden); if(!f.hidden) f.querySelector('input').focus(); }
    else if(a==='full'){ const el = q('.ds-stage'); if(document.fullscreenElement) document.exitFullscreen(); else if(el.requestFullscreen) el.requestFullscreen().catch(e=> console.warn('Full screen was refused:', e && e.message)); }
    else if(a==='code'){ if(o.compact) return; const hide = !dsCodeHidden(); store.set('lr.dsa.code', hide ? 'hide' : 'show'); const ws = q('.ds-ws'); ws.classList.toggle('noside', hide); const b = q('.ds-stage-top [data-a="code"]'); if(b) b.setAttribute('aria-pressed', !hide); if(!hide) P.code(), P.go(P.i, true); }
    else if(a==='focus'){ if(o.onFocus) o.onFocus(P); }
    else if(a==='editor'){ P.stop(); tryOpen({py:true, code:alProgram(A, P.I), title:'Simulation: ' + A.title, sel:{kind:'example', id:'algo-' + A.id}}); }
  };
  /* the prediction a lesson can ask at step j, worked out from the real run (the answer is what step j + 1 does) */
  P.predictAt = (j, only)=>{
    if(!L || !L.predict) return null;
    const S = P.run.steps, cur = S[j], nx = S[j + 1]; if(!cur || !nx) return null;
    for(let k = 0; k < L.predict.length; k++){
      if(only!=null && k!==only) continue;
      const p = L.predict[k]; if(!p.at || p.at!==cur.tag || !A.L[p.at]) continue;
      if(p.var){ if(p.only && !p.only.includes(nx.tag)) continue; const v = nx.vars[p.var]; if(typeof v!=='number') continue;
        const opts = [v]; [cur.vars[p.var], v + 1, v - 1, v * 2, v + 2].forEach(x=>{ if(typeof x==='number' && !opts.includes(x) && opts.length < 3) opts.push(x); });
        const sh = opts.map((x, i)=> [x, (x*7 + j*13 + i) % 5]).sort((a, b)=> a[1] - b[1]).map(x=> x[0]);
        return {k, j, p, opts: sh.map(x=> ({label:String(x), ok:x===v}))}; }
      if(p.opts && p.opts.some(x=> x.tags.includes(nx.tag))) return {k, j, p, opts: p.opts.map(x=> ({label:x.label, ok:x.tags.includes(nx.tag)}))};
    }
    return null;
  };
  P.go = (i, jump)=>{
    if(!P.alive) return;
    const S = P.run.steps; if(!S.length) return;
    P.i = Math.max(0, Math.min(S.length - 1, i));
    const st = S[P.i], prev = S[P.i - 1], last = P.i===S.length - 1;
    dsMorph(q('.ds-canvas'), A.view(st.view));
    q('.ds-what').innerHTML = st.note + (last ? ` <span class="al-out">Prints <code>${esc(P.run.out)}</code></span>` : '') + (last && !o.compact ? dsTryNext(P) : '');
    if(last && !o.compact) host.querySelectorAll('.ds-what [data-try]').forEach(b=> b.onclick = ()=> P.act('try:' + b.dataset.try));
    const why = dsWhyFor(L, S, P.i), pit = L && L.pitfall && L.pitfall[st.tag], wy = q('.ds-why');
    if(wy){ wy.hidden = !(why || pit); wy.innerHTML = (why ? `<span><b>Why</b> ${esc(why)}</span>` : '') + (pit ? `<span class="ds-pit"><b>Common mistake</b> ${esc(pit)}</span>` : ''); }
    q('.ds-ev').innerHTML = st.ev.length ? [...new Set(st.ev)].map(e=> `<code>${esc(AL_EV[e] || e)}${st.ev.filter(x=> x===e).length > 1 ? ' ×' + st.ev.filter(x=> x===e).length : ''}</code>`).join('') : '';
    const pre = q('.ds-code');
    if(pre && !q('.ds-ws').classList.contains('noside')){ const ln = dsTagLine(A, P.lang, st.tag);
      pre.querySelectorAll('.ln').forEach(l=>{ const on = +l.dataset.ln===ln; l.classList.toggle('active', on); if(on) l.setAttribute('aria-current', 'true'); else l.removeAttribute('aria-current'); });
      const a = pre.querySelector('.ln.active'); if(a){ const t = a.offsetTop - pre.offsetTop; if(t < pre.scrollTop || t > pre.scrollTop + pre.clientHeight - 24) pre.scrollTop = t - 40; } }
    const vv = q('.ds-vars');
    if(vv){ const pv = prev ? prev.vars : {}, ks = Object.keys(st.vars);
      vv.innerHTML = ks.length ? ks.map(k=> `<div class="${prev && JSON.stringify(pv[k])!==JSON.stringify(st.vars[k]) ? 'chg' : ''}"><dt>${esc(k)}</dt><dd>${esc(String(st.vars[k]))}</dd></div>`).join('') : '<p class="al-none-v">No variables yet.</p>'; }
    host.querySelectorAll('[data-c]').forEach(d=>{ const k = d.dataset.c, v = st.c[k] || 0, was = prev ? prev.c[k] || 0 : 0, before = d.textContent; d.textContent = v.toLocaleString('en-US'); const row = d.closest('[data-ck]'); if(row) row.classList.toggle('chg', v!==was);
      if(d.closest('.ds-chip') && before!==d.textContent && before!=='' && !dsReduce()) d.animate([{transform:'translateY(-6px)', color:'var(--ref)'}, {transform:'none'}], {duration:360, easing:DS_EASE}); });
    if(o.onStep) o.onStep(P, st);
    if(last && o.onEnd) o.onEnd(P);
    P.sync();
  };
  P.sync = ()=>{ if(P.bar && P.run) P.bar.sync({k:P.i + 1, n:P.run.steps.length, playing:P.play}); };
  P.start = ()=>{
    if(P.i >= P.run.steps.length - 1) P.go(0, true);
    P.play = true; P.sync();
    const tick = ()=>{ if(!P.play || !P.alive || !host.isConnected) return; if(P.i >= P.run.steps.length - 1){ P.stop(); P.sync(); return; }
      P.go(P.i + 1); P.timer = setTimeout(tick, dsDwell(P.run.steps[P.i], P.run.steps[P.i + 1])/P.speed); };
    P.timer = setTimeout(tick, dsDwell(P.run.steps[P.i], P.run.steps[P.i + 1])/P.speed);
  };
  P.render();
  return P;
}
export function dsInputSay(A, I){
  return A.inputs.map(f=>{ const v = I[f.k]; const s = f.type==='ints' ? v.join(', ') : f.type==='edges' ? v.map(e=> e.join('–')).join(', ') : f.type==='pairs' ? v.map(e=> e.join('–')).join(', ') : String(v); return `${f.label}: ${s}`; }).join('   ·   ');
}
/* arrow keys and space drive whichever player is on screen */
document.addEventListener('keydown', e=>{
  if(mode!=='dsa' || e.metaKey || e.ctrlKey || e.altKey || (typeof sx!=='undefined' && sx.open)) return;
  const P = ds.player && ds.player.alive && ds.player.host.isConnected ? ds.player : null; if(!P) return;
  if(e.target.closest && e.target.closest('input, textarea, select, button[role="radio"], [role="tab"]')) return;
  if(e.key==='ArrowRight'){ e.preventDefault(); P.act('fwd'); }
  else if(e.key==='ArrowLeft'){ e.preventDefault(); P.act('back'); }
  else if(e.key===' ' && !(e.target.closest && e.target.closest('button'))){ e.preventDefault(); P.act('play'); }
  else if(e.key==='Home'){ e.preventDefault(); P.act('first'); }
  else if(e.key==='End'){ e.preventDefault(); P.act('last'); }
  else if(e.key==='f' || e.key==='F'){ if(P.o && P.o.onFocus){ e.preventDefault(); P.act('focus'); } }
  else if(e.key==='c' || e.key==='C'){ if(P.o && !P.o.compact){ e.preventDefault(); P.act('code'); } }
});

/* ---------- the page ---------- */
/* ---------- the live hero on the DSA page (owner: every module richer; DSA had no live picture at the top) ----------
   Binary search really runs on sixteen sorted numbers: each check compares the middle with the target and the half
   that cannot hold it fades. A new target every round; pauses off screen, when the tab is hidden, on the Pause button,
   and starts paused when the learner prefers reduced motion. Clicking "Watch the lesson" opens the binary search lesson. */
export const DS_HERO_A = [3, 7, 9, 12, 15, 18, 21, 24, 28, 31, 34, 37, 41, 45, 48, 52];
export const DS_HERO_T = [37, 9, 45, 21, 52, 28, 3];
export const dsHero = {timer:null, round:0, steps:[], i:0, paused:false, seen:true, io:null};
export function dsHeroSteps(a, t){
  const out = []; let lo = 0, hi = a.length - 1;
  while(lo <= hi){
    const mid = (lo + hi) >> 1, v = a[mid];
    if(v===t){ out.push({lo, hi, mid, found:true, say:`a[${mid}] = ${v}: found ${t}`}); return out; }
    out.push({lo, hi, mid, say: v < t ? `a[${mid}] = ${v} < ${t}: drop the left half` : `a[${mid}] = ${v} > ${t}: drop the right half`});
    if(v < t) lo = mid + 1; else hi = mid - 1;
  }
  out.push({lo, hi, mid:-1, say:`${t} is not in the list`}); return out;
}
export function dsHeroHtml(){
  return `<figure class="ds-hero" aria-label="Live: binary search">
    <figcaption class="ds-hero-top"><span class="ds-hero-live"><i aria-hidden="true"></i>Live: binary search</span><button type="button" class="ds-hero-pp" aria-pressed="false">Pause</button></figcaption>
    <p class="ds-hero-goal">Find <b class="tnum">37</b> in 16 sorted numbers</p>
    <ol class="ds-hero-row" aria-hidden="true">${DS_HERO_A.map((v, i)=> `<li data-i="${i}"><b class="tnum">${v}</b><small class="tnum">${i}</small></li>`).join('')}</ol>
    <p class="ds-hero-say" aria-live="off"></p>
    <div class="ds-hero-foot"><span class="ds-hero-n"><b class="tnum">0</b> <span>checks</span> · at most <b class="tnum">${Math.ceil(Math.log2(DS_HERO_A.length + 1))}</b> for 16 numbers</span><button type="button" class="ds-hero-go" data-les="binary-search">Watch the lesson ${DS_ICON.next}</button></div></figure>`;
}
export function dsHeroDraw(el){
  const st = dsHero.steps[dsHero.i], t = DS_HERO_T[dsHero.round % DS_HERO_T.length]; if(!st) return;
  el.querySelector('.ds-hero-goal b').textContent = t;
  el.querySelectorAll('.ds-hero-row li').forEach(li=>{
    const i = +li.dataset.i;
    li.className = (i < st.lo || i > st.hi ? 'out' : '') + (i===st.mid ? (st.found ? ' hit' : ' mid') : '') + (i===st.lo ? ' lo' : '') + (i===st.hi ? ' hi' : '');
  });
  el.querySelector('.ds-hero-say').textContent = st.say;
  el.querySelector('.ds-hero-n b').textContent = dsHero.i + 1;
  el.querySelector('.ds-hero-n span').textContent = dsHero.i ? 'checks' : 'check';
}
export function dsHeroTick(el){
  if(!el.isConnected){ dsHeroStop(); return; }
  if(dsHero.paused || !dsHero.seen || document.hidden) return;
  if(dsHero.i < dsHero.steps.length - 1) dsHero.i++;
  else { dsHero.round++; dsHero.steps = dsHeroSteps(DS_HERO_A, DS_HERO_T[dsHero.round % DS_HERO_T.length]); dsHero.i = 0; }
  dsHeroDraw(el);
}
export function dsHeroStop(){ clearInterval(dsHero.timer); dsHero.timer = null; if(dsHero.io){ dsHero.io.disconnect(); dsHero.io = null; } }
export function dsHeroStart(el){
  dsHeroStop(); if(!el) return;
  dsHero.steps = dsHeroSteps(DS_HERO_A, DS_HERO_T[dsHero.round % DS_HERO_T.length]); dsHero.i = 0;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches && !dsHero.chose) dsHero.paused = true;
  const pp = el.querySelector('.ds-hero-pp');
  const label = ()=>{ pp.textContent = dsHero.paused ? 'Play' : 'Pause'; pp.setAttribute('aria-pressed', dsHero.paused); el.classList.toggle('paused', dsHero.paused); };
  pp.onclick = ()=>{ dsHero.paused = !dsHero.paused; dsHero.chose = true; label(); };
  el.querySelector('.ds-hero-go').onclick = ()=> dsOpen('binary-search');
  label(); dsHeroDraw(el);
  if('IntersectionObserver' in window){ dsHero.io = new IntersectionObserver(es=>{ dsHero.seen = es[0].isIntersecting; }); dsHero.io.observe(el); }
  dsHero.timer = setInterval(()=> dsHeroTick(el), 1300);
}
lrOn('mode:leave', (to, was)=>{ if(was==='dsa') dsHeroStop(); });
export function dsStop(){ dsHeroStop(); if(typeof srStop==='function') srStop(); [ds.player, ds.mini, ...(ds.race || [])].forEach(P=>{ if(P && P.kill) P.kill(); }); ds.player = ds.mini = null; }
export function dsTabs(){
  return `<nav class="ds-tabs" role="tablist" aria-label="DSA sections">${[['learn', 'All Algorithms', DS_ICON.learn], ['150', 'Important 150', DS_ICON.code], ['play', 'Algorithm Playground', DS_ICON.flask]].map(([k, t, i])=>
    `<button type="button" role="tab" class="ds-tab" data-tab="${k}" aria-selected="${ds.tab===k}">${i}<span>${t}</span></button>`).join('')}</nav>`;
}
/* the Important 150 tab is drawn by 29-i150.js, which registers DS_EXT.i150 = {open, problem, render, wire, route} when
   its bundle arrives; opening the tab fetches it first */
export const DS_EXT = {};
export function renderDsa(){
  const box = $('#dsa'); if(!box) return;
  if(ds.tab==='150' && !DS_EXT.i150) return lrWith('i150', renderDsa);
  dsStop();
  if(ds.tab==='learn' && ds.id && DS_LES[ds.id]){
    /* a lesson's page text arrives in its own bundle (build.py heavy_split, dsa-l-<n>): fetched first */
    const b = DS_LES[ds.id]._b, id = ds.id;
    if(b && !lrHas(b)) return lrWith(b, ()=>{ if(mode==='dsa' && ds.tab==='learn' && ds.id===id) renderDsa(); });
    return dsRenderLesson();
  }
  if(ds.tab==='150' && DS_EXT.i150.problem()) return;
  let body = '';
  if(ds.tab==='learn') body = dsIndex();
  else if(ds.tab==='150') body = DS_EXT.i150.render();
  else body = '<div id="dsp-root"></div>';
  const hero = ds.tab==='learn' && DS_LES['binary-search'];
  box.innerHTML = `<div class="ds-in"><header class="ds-head${hero ? ' has-hero' : ''}"><div><h1>Data structures and algorithms</h1>
    <p class="ds-lede">Watch each algorithm work on your own input, step by step, before you read a line of code. Then change the input, count the work, and practise.</p></div>${hero ? dsHeroHtml() : ''}</header>${dsTabs()}<div class="ds-body">${body}</div></div>`;
  if(hero) dsHeroStart(box.querySelector('.ds-hero'));
  box.querySelectorAll('[data-tab]').forEach(b=> b.onclick = ()=> dsGo(b.dataset.tab));
  dsTabKeys(box);
  if(ds.tab==='learn') dsWireIndex(box);
  else if(ds.tab==='150') DS_EXT.i150.wire(box);
  else if(ds.tab==='play' && typeof dspRender==='function') dspRender($('#dsp-root'));
}
export function dsGo(tab, id){
  ds.tab = tab; if(tab==='learn') ds.id = id || null;
  if(mode!=='dsa') setMode('dsa'); else { renderDsa(); routeSync(); }
  scrollTo(0, 0); const m = $('#dsa'); if(m) m.scrollTop = 0;
}
export function dsOpen(id, ch){
  if(!DS_LES[id]) return;
  lrMark('dsa', id);
  ds.tab = 'learn'; ds.id = id; ds.ch = dsCh(ch || dsP(id).last); ds.sim = null; ds.quizAt = 0;
  if(mode!=='dsa') setMode('dsa'); else { renderDsa(); routeSync(); }
  scrollTo(0, 0);
}

/* ---------- All Algorithms: the curriculum ---------- */
export function dsLessonCount(){ const ids = DS_ORDER; return {all:ids.length, done:ids.filter(dsDone).length, topics:DSA_CURRICULUM.reduce((n, m)=> n + m.topic.length, 0), live:DSA_CURRICULUM.reduce((n, m)=> n + m.topic.filter(t=> t.lesson).length, 0)}; }
export function dsNextLesson(){
  const last = Object.keys(DS_LES).map(id=> [id, dsP(id).at || 0]).filter(x=> x[1]).sort((a, b)=> b[1] - a[1])[0];
  if(last && !dsDone(last[0])) return {id:last[0], why:'Continue where you left off'};
  const id = DS_ORDER.find(x=> !dsDone(x));
  return id ? {id, why: last ? 'Next lesson' : 'Start here'} : null;
}
export function dsTopicRows(m, cur){
  const qq = ds.q.trim().toLowerCase();
  return m.topic.filter(t=> !qq || t.name.toLowerCase().includes(qq) || (t.lesson && DS_LES[t.lesson].title.toLowerCase().includes(qq))).map(t=>{
    const st = dsStatus(t.lesson), L = t.lesson && DS_LES[t.lesson];
    const ico = st==='done' ? `<span class="ds-st done" aria-label="Complete">${DS_ICON.check}</span>` : st==='started' ? '<span class="ds-st started" aria-label="Started"></span>' : st==='later' ? '<span class="ds-st later" aria-label="In a later update"></span>' : '<span class="ds-st" aria-label="Not started"></span>';
    if(!L) return `<li class="ds-t later">${ico}<span class="ds-tn">${esc(t.name)}</span><span class="ds-tl">later update</span></li>`;
    const shared = L.title.toLowerCase()!==t.name.toLowerCase();
    return `<li class="ds-t${cur===t.lesson ? ' cur' : ''}"><button type="button" data-les="${t.lesson}" ${cur===t.lesson ? 'aria-current="page"' : ''}>${ico}<span class="ds-tn">${esc(t.name)}${shared ? `<small>in “${esc(L.title)}”</small>` : ''}</span><span class="ds-tl">${esc(L.level)}</span></button></li>`;
  }).join('');
}
export function dsIndex(){
  const c = dsLessonCount(), nx = dsNextLesson();
  return `<div class="ds-learn">
    <div class="ds-prog"><div class="ds-prog-t"><b class="tnum">${c.done}</b> of ${c.all} lessons watched to the end<span>· ${c.live} of ${c.topics} topics have a lesson so far; the rest arrive in later updates</span></div><div class="ds-bar"><i style="width:${Math.round(100*c.done/Math.max(1, c.all))}%"></i></div>
      ${nx ? `<button type="button" class="btn-ink ds-cont" data-les="${nx.id}">${esc(nx.why)}: ${esc(DS_LES[nx.id].title)} ${DS_ICON.next}</button>` : ''}</div>
    <label class="ds-search">${DS_ICON.search}<input type="search" id="ds-q" placeholder="Find a topic, like binary search" value="${esc(ds.q)}" autocomplete="off"></label>
    <ol class="ds-mods">${DSA_CURRICULUM.map(m=>{
      const rows = dsTopicRows(m), les = [...new Set(m.topic.map(t=> t.lesson).filter(Boolean))], done = les.filter(dsDone).length;
      if(ds.q && !rows) return '';
      const open = ds.q || ds.open[m.id];
      return `<li class="ds-mod${open ? ' open' : ''}"><button type="button" class="ds-mh" data-mod="${m.id}" aria-expanded="${!!open}">${lrRing('ds-mn', String(m.n).padStart(2, '0'), done, les.length)}<span class="ds-mt"><b>${esc(m.title)}</b><span>${esc(m.blurb)}</span>${m.needs.length ? `<small>Builds on ${m.needs.map(x=> esc(DSA_CURRICULUM.find(y=> y.id===x).title)).join(', ')}</small>` : ''}</span>
        <span class="ds-mc">${les.length ? `<span class="tnum">${done}/${les.length}</span> lessons` : 'later update'}</span><svg class="ico ds-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>
        <ul class="ds-topics" ${open ? '' : 'hidden'}>${rows}</ul></li>`; }).join('')}</ol></div>`;
}
export function dsWireIndex(box){
  box.querySelectorAll('[data-les]').forEach(b=> b.onclick = ()=> dsOpen(b.dataset.les));
  box.querySelectorAll('[data-mod]').forEach(b=> b.onclick = ()=>{ ds.open[b.dataset.mod] = !ds.open[b.dataset.mod]; const li = b.parentElement, ul = li.querySelector('.ds-topics'); ul.hidden = !ds.open[b.dataset.mod]; li.classList.toggle('open', !ul.hidden); b.setAttribute('aria-expanded', !ul.hidden); });
  const qi = box.querySelector('#ds-q'); if(qi) qi.oninput = ()=>{ ds.q = qi.value; const pos = qi.selectionStart; renderDsa(); const n = $('#ds-q'); n.focus(); n.setSelectionRange(pos, pos); };
  box.querySelectorAll('[data-go="practice"]').forEach(b=> b.onclick = ()=> lrGo('#/practice/' + lang));
}

/* ---------- one lesson ----------
   Three columns. Left, "Understand": the concept, an analogy, a card that follows the simulation step by step, and
   the guide (the story of the lesson, its cost, optional questions, key takeaways). Centre: the live simulation, as
   big as the screen allows. Right: code and execution details, which the learner can hide. Focus mode hides both
   sides. Nothing in the guide stops the simulation unless the learner asks for a question. */
export const DS_GUIDE = [['story', 'Story'], ['cost', 'Cost'], ['test', 'Test yourself'], ['takeaways', 'Takeaways']];
/* older chapter names still open the right part */
export const DS_CH_OLD = {problem:'story', idea:'story', watch:'story', check:'test', summary:'takeaways'};
export const dsCh = ch => DS_GUIDE.some(c=> c[0]===ch) ? ch : DS_CH_OLD[ch] || 'story';
export function dsNav(cur){
  const c = dsLessonCount();
  return `<aside class="ds-nav" id="ds-nav" ${ds.nav ? '' : 'hidden'} aria-label="Curriculum"><div class="ds-nav-h"><div class="ds-nav-t"><span><span class="tnum">${c.done}/${c.all}</span> watched to the end</span><button type="button" class="ds-x" id="ds-navx" aria-label="Close the curriculum">${DS_ICON.close}</button></div><div class="ds-bar"><i style="width:${Math.round(100*c.done/Math.max(1, c.all))}%"></i></div></div>
    <label class="ds-search sm">${DS_ICON.search}<input type="search" id="ds-nq" placeholder="Find a topic" value="${esc(ds.q)}" autocomplete="off"></label>
    <ol class="ds-nmods">${DSA_CURRICULUM.map(m=>{ const rows = dsTopicRows(m, cur); if(!rows) return ''; const here = m.topic.some(t=> t.lesson===cur), open = ds.q || here || ds.open[m.id];
      return `<li class="${here ? 'here' : ''}"><button type="button" class="ds-nm" data-mod="${m.id}" aria-expanded="${!!open}"><span class="tnum">${m.n}</span>${esc(m.title)}<svg class="ico ds-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button><ul class="ds-topics" ${open ? '' : 'hidden'}>${rows}</ul></li>`; }).join('')}</ol></aside>`;
}
/* the simulations a lesson can show in the centre: its own, then the natural approach it improves on */
export function dsSimList(L){ return [...L.sims, ...(L.naive && !L.sims.includes(L.naive) ? [L.naive] : [])]; }
export function dsRenderLesson(){
  const L = DS_LES[ds.id], m = dsModOf(L.id), k = DS_ORDER.indexOf(L.id), box = $('#dsa');
  ds.ch = dsCh(ds.ch);
  box.innerHTML = `<div class="ds-lesson${ds.focus ? ' focus' : ''}">
    <div class="lr-subbar ds-sub"><button type="button" class="lr-back" id="ds-back">${DS_ICON.back}All algorithms</button>
      <button type="button" class="ds-tb ds-navbtn" id="ds-navt" aria-expanded="${ds.nav}" aria-controls="ds-nav" title="Show the curriculum">${DS_ICON.side}<span>Curriculum</span></button><span class="lr-crumb">Module ${m.n} · ${esc(m.title)}</span><span class="spacer"></span>
      <div class="lr-pn"><button type="button" class="lr-pn-b" id="ds-pl" ${k > 0 ? '' : 'disabled'}>${DS_ICON.prev}<span>Previous lesson</span></button><button type="button" class="lr-pn-b" id="ds-nl" ${k < DS_ORDER.length - 1 ? '' : 'disabled'}><span>Next lesson</span>${DS_ICON.next}</button></div></div>
    ${dsNav(L.id)}<div class="ds-scrim" id="ds-scrim" ${ds.nav ? '' : 'hidden'}></div>
    <div class="ds-desk">
      <div class="ds-guide" id="ds-guide" aria-label="Understand the concept">
        <header class="ds-lh"><p class="ds-lv">${esc(L.level)}${L.needs.length ? ` · after ${L.needs.map(x=> `<button type="button" class="link-btn inline" data-les="${x}">${esc(DS_LES[x].title)}</button>`).join(', ')}` : ''}</p><h1>${esc(L.title)}</h1>
        </header>
        <div class="ds-basics">
          <section><h2>What is it?</h2><p>${esc(L.what)}</p></section>
          <section><h2>Why do we need it?</h2><p>${esc(L.need)}</p></section>
          <section><h2>A real-world example</h2><p>${esc(L.analogy[0].toUpperCase() + L.analogy.slice(1))}</p></section>
          <section><h2>How it works</h2><ol class="ds-how">${L.how.map(h=> `<li>${esc(h)}</li>`).join('')}</ol></section>
        </div>
        <section class="ds-now" id="ds-now" aria-label="Why this step" aria-live="polite"></section>
        <div class="ds-gpart">
          <div class="ds-gtabs" role="tablist" aria-label="Lesson guide"></div>
          <div class="ds-chbody" id="ds-chbody" role="tabpanel"></div>
          <div class="ds-chnav" id="ds-chnav"></div>
        </div>
      </div>
      <main class="ds-centre" id="ds-main" aria-label="Live simulation"><div class="ds-ctop"><div id="ds-sw"></div><button type="button" class="ds-tb ds-unfocus" id="ds-unfocus" ${ds.focus ? '' : 'hidden'}>${DS_ICON.side}<span>Show the guide</span></button></div><div id="ds-player"></div><div class="ds-labq" id="ds-labq"></div></main>
    </div></div>`;
  const on = (s, f)=>{ const b = box.querySelector(s); if(b) b.onclick = f; };
  on('#ds-back', ()=> dsGo('learn'));
  on('#ds-pl', ()=> dsOpen(DS_ORDER[k - 1], 'story'));
  on('#ds-nl', ()=> dsOpen(DS_ORDER[k + 1], 'story'));
  on('#ds-unfocus', ()=> dsFocus(false));
  const nav = open=>{ ds.nav = open; const n = box.querySelector('#ds-nav'); n.hidden = !open; box.querySelector('#ds-scrim').hidden = !open; box.querySelector('#ds-navt').setAttribute('aria-expanded', open);
    if(open){ const c = n.querySelector('[aria-current="page"]') || n.querySelector('input'); if(c) c.focus({preventScroll:true}); if(c && c.scrollIntoView) c.scrollIntoView({block:'center'}); } else box.querySelector('#ds-navt').focus(); };
  on('#ds-navt', ()=> nav(!ds.nav)); on('#ds-navx', ()=> nav(false)); on('#ds-scrim', ()=> nav(false));
  box.querySelector('#ds-nav').onkeydown = e=>{ if(e.key==='Escape'){ e.stopPropagation(); nav(false); } };
  const wireNav = ()=>{
    box.querySelectorAll('.ds-nav [data-les]').forEach(b=> b.onclick = ()=>{ ds.nav = false; dsOpen(b.dataset.les, 'story'); });
    box.querySelectorAll('.ds-nav [data-mod]').forEach(b=> b.onclick = ()=>{ ds.open[b.dataset.mod] = !ds.open[b.dataset.mod]; const ul = b.parentElement.querySelector('.ds-topics'); ul.hidden = !ul.hidden; b.setAttribute('aria-expanded', !ul.hidden); });
    const nq = box.querySelector('#ds-nq'); if(nq) nq.oninput = ()=>{ ds.q = nq.value; const list = box.querySelector('.ds-nmods'), tmp = document.createElement('div'); tmp.innerHTML = dsNav(L.id); list.replaceWith(tmp.querySelector('.ds-nmods')); wireNav(); };
    on('#ds-navx', ()=> nav(false));
  };
  wireNav();
  box.querySelectorAll('.ds-lh [data-les]').forEach(b=> b.onclick = ()=> dsOpen(b.dataset.les, 'story'));
  dsCentre(L, false);   /* LR2-EDU-008: a lesson waits for Play on open */
  dsGuide(L);
}
/* focus mode: only the simulation (and its controls) stays on screen */
export function dsFocus(on){
  ds.focus = on; const les = $('#dsa .ds-lesson'); if(!les) return;
  les.classList.toggle('focus', on);
  const u = $('#ds-unfocus'); if(u) u.hidden = !on;
  const b = $('#ds-player [data-a="focus"]'); if(b) b.setAttribute('aria-pressed', on);
  if(ds.player && ds.player.alive) ds.player.go(ds.player.i, true);
}
/* the card at the top of the guide that follows the simulation */
export function dsNow(P, st){
  const el = $('#ds-now'); if(!el || !P || !P.L) return;
  /* the step in plain words: what the picture shows now, and why it matters. The code stays in the code panel. */
  const L = P.L, S = P.run.steps, why = dsWhyFor(L, S, P.i);
  el.innerHTML = `<p class="ds-now-h"><span>Why this step</span><span class="tnum">${P.i + 1} of ${S.length}</span></p>
    <p class="ds-now-w">${st.note}</p>${why ? `<p class="ds-now-y">${esc(why)}</p>` : ''}`;
}
/* the left column: one part of the guide at a time, so the simulation never moves */
export function dsGuide(L){
  const box = $('#dsa'), k = DS_ORDER.indexOf(L.id), ci = DS_GUIDE.findIndex(c=> c[0]===ds.ch);
  dsSave(L.id, p=>{ p.ch = p.ch || {}; p.ch[ds.ch] = 1; p.last = ds.ch; });
  const seen = dsP(L.id).ch || {};
  const tabs = box.querySelector('.ds-gtabs');
  tabs.innerHTML = DS_GUIDE.map(([c, t], i)=> `<button type="button" role="tab" id="ds-gt-${c}" class="ds-gtab${seen[c] ? ' seen' : ''}" data-ch="${c}" aria-selected="${c===ds.ch}" aria-controls="ds-chbody" tabindex="${c===ds.ch ? 0 : -1}">${t}</button>`).join('');
  box.querySelector('#ds-chbody').setAttribute('aria-labelledby', 'ds-gt-' + ds.ch);
  box.querySelector('#ds-chnav').innerHTML = `${ci > 0 ? `<button type="button" class="btn sm" data-ch="${DS_GUIDE[ci - 1][0]}">${DS_ICON.prev}${DS_GUIDE[ci - 1][1]}</button>` : '<span></span>'}
    ${ci < DS_GUIDE.length - 1 ? `<button type="button" class="btn sm" data-ch="${DS_GUIDE[ci + 1][0]}">${DS_GUIDE[ci + 1][1]} ${DS_ICON.next}</button>` : k < DS_ORDER.length - 1 ? `<button type="button" class="btn sm" id="ds-nl2">Next lesson ${DS_ICON.next}</button>` : ''}`;
  const go = c=>{ ds.ch = c; dsGuide(L); routeSync(); const g = box.querySelector('#ds-guide'); if(g && !dsNarrow()) { const t = box.querySelector('.ds-gpart'); g.scrollTop = Math.min(g.scrollTop, t.offsetTop - 8); } else { const t = box.querySelector('.ds-gtabs'); if(t && t.getBoundingClientRect().top < 48) t.scrollIntoView({block:'start'}); } };
  box.querySelectorAll('.ds-gpart [data-ch]').forEach(b=> b.onclick = ()=>{ go(b.dataset.ch); if(b.getAttribute('role')==='tab') box.querySelector('#ds-gt-' + ds.ch).focus(); });
  const nl = box.querySelector('#ds-nl2'); if(nl) nl.onclick = ()=> dsOpen(DS_ORDER[k + 1], 'story');
  const T = [...tabs.querySelectorAll('[role="tab"]')];
  T.forEach((t, i)=> t.onkeydown = e=>{ const d = e.key==='ArrowRight' || e.key==='ArrowDown' ? 1 : e.key==='ArrowLeft' || e.key==='ArrowUp' ? -1 : 0; if(!d) return; e.preventDefault(); e.stopPropagation(); go(T[(i + d + T.length) % T.length].dataset.ch); box.querySelector('#ds-gt-' + ds.ch).focus(); });
  DS_CHAPTER[ds.ch](L, box.querySelector('#ds-chbody'));
}
/* the centre: the live simulation, started straight away unless the reader asked for less motion */
export function dsCentre(L, autoplay){
  const box = $('#dsa'), sims = dsSimList(L), lab = DS_LABS[L.sims[0]];
  const sw = box.querySelector('#ds-sw'), host = box.querySelector('#ds-player'), q = box.querySelector('#ds-labq');
  if(ds.player){ ds.player.kill(); ds.player = null; }
  const now = box.querySelector('#ds-now');
  if(lab){ sw.innerHTML = ''; now.hidden = true; lab.mount(host, {}); dsSave(L.id, p=>{ p.watched = 1; }); q.innerHTML = ''; return; }
  now.hidden = false; q.innerHTML = '';
  const cur = sims.includes(ds.sim) ? ds.sim : sims[0];
  sw.innerHTML = sims.length > 1 ? `<div class="seg ds-simsw" role="radiogroup" aria-label="Which algorithm to watch">${sims.map(s=> `<button type="button" role="radio" data-si="${s}" aria-checked="${cur===s}">${s===L.naive && !L.sims.includes(s) ? 'Natural approach: ' : ''}${esc(alFind(s).title)}</button>`).join('')}</div>` : '';
  sw.querySelectorAll('[data-si]').forEach(b=> b.onclick = ()=>{ ds.sim = b.dataset.si; dsCentre(L, true); if(ds.ch==='test') dsGuide(L); });
  const main = cur!==L.naive || L.sims.includes(cur);
  ds.player = dsPlayer(host, {sim:cur, lesson: main ? L : null, focused:!!ds.focus, onFocus:()=> dsFocus(!ds.focus),
    onStep:(P, st)=>{ if(P.L) dsNow(P, st); else dsNowNaive(P, st); },
    onLoad:()=>{ if(ds.ch==='test') dsGuide(L); },
    onEnd:()=>{ if(main && !dsP(L.id).watched){ dsSave(L.id, p=>{ p.watched = 1; }); } }});
  if(main) kitGuessGate(ds.player, host, P=> dsGuessPick(L, P));
  const calm = typeof matchMedia==='function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(autoplay && !calm) ds.player.start();
}
/* the guess in a DSA lesson's normal path: its first live prediction on the real run (what the next step does), else
   a fixed prediction or the first question, half way through */
export function dsGuessPick(L, P){
  const S = P.run.steps, n = S.length, mid = Math.max(1, Math.floor((n - 1)/2));
  for(let j = 1; j < n - 1; j++){ const d = P.predictAt(j); if(d) return {j, q:d.p.q, why:d.p.why, opts:d.opts, kick:'Guess what happens next'}; }
  const f = (L.predict || []).find(p=> p.choice);
  if(f && n > 2) return {j:mid, q:f.q, why:f.why, kick:'Guess before you go on', opts:f.choice.map((c, i)=> ({label:c, ok:i===f.answer}))};
  return n > 2 ? kitQuizGuess(L.quiz, mid) : null;
}
/* while the natural approach plays, the step card says so */
export function dsNowNaive(P, st){
  const el = $('#ds-now'); if(!el) return;
  el.innerHTML = `<p class="ds-now-h"><span>The natural approach</span><span class="tnum">${P.i + 1} of ${P.run.steps.length}</span></p><p class="ds-now-w">${st.note}</p><p class="ds-now-y">Watch how much work it does, then switch back to the lesson's algorithm above the simulation.</p>`;
}
/* "watch it" buttons in the guide switch what the centre shows */
export function dsShow(L, sim){ ds.sim = sim; dsCentre(L, true); const c = $('#ds-main'); if(c && (c.getBoundingClientRect().top < 0 || dsNarrow())) c.scrollIntoView({block:'start', behavior:'smooth'}); }
export const dsP2 = s => `<p>${esc(s)}</p>`;
export const DS_CHAPTER = {
  story(L, el){
    const lab = DS_LABS[L.sims[0]], n = (i, t)=> `<span class="ds-kick"><span class="ds-sn tnum">${i}</span>${t}</span>`;
    el.innerHTML = `<div class="ds-read ds-story">
      <section class="ds-card ds-q1">${n(1, 'The problem')}<p class="ds-lead">${esc(L.problem)}</p></section>
      <section class="ds-card">${n(2, 'What most people try first')}${dsP2(L.natural)}${L.naive && !lab ? `<button type="button" class="link-btn inline ds-watch" data-show="${L.naive}">${DS_ICON.play}Watch it in the simulation</button>` : ''}</section>
      <section class="ds-card ds-limit">${n(3, 'Where it breaks')}${dsP2(L.limit)}${L.naive ? '<div id="ds-grow"></div>' : ''}</section>
      <section class="ds-card">${n(4, 'The better idea')}${dsP2(L.idea)}${L.advanced ? lrAdv(esc(L.advanced.title), dsP2(L.advanced.text)) : ''}${!lab ? `<button type="button" class="link-btn inline ds-watch" data-show="${L.sims[0]}">${DS_ICON.play}Watch ${esc(alFind(L.sims[0]).title)}</button>` : ''}${typeof SR_SORTS!=='undefined' && L.sims.some(x=> SR_SORTS.includes(x)) ? `<button type="button" class="link-btn inline ds-watch" data-race="1">${DS_ICON.play}Race it against the other sorts</button>` : ''}</section>
      ${L.why ? `<section class="ds-card">${n(5, 'What to watch for')}<p class="ds-note">The card above explains each of these the moment it happens.</p><dl class="ds-moves">${Object.entries(L.why).map(([t, w])=> `<div><dt><code>${esc(dsMoveName(L, t))}</code></dt><dd>${typeof w === 'string' ? esc(w) : Object.entries(w).map(([nx, r])=> `<span class="ds-move-if">${nx === '*' || nx === 'end' ? '' : `Then <code>${esc(dsMoveName(L, nx))}</code>: `}${esc(r)}</span>`).join('')}</dd></div>`).join('')}</dl></section>` : ''}
      <section class="ds-card">${n(L.why ? 6 : 5, 'You will be able to')}<ul class="ds-goals">${L.goals.map(g=> `<li>${esc(g)}</li>`).join('')}</ul></section></div>`;
    if(L.naive) dsGrowth(el.querySelector('#ds-grow'), [L.naive, L.sims[0]]);
    el.querySelectorAll('[data-show]').forEach(b=> b.onclick = ()=> dsShow(L, b.dataset.show));
    el.querySelectorAll('[data-race]').forEach(b=> b.onclick = ()=>{ location.hash = '#/dsa/play/sorts'; });
  },
  cost(L, el){
    const lab = DS_LABS[L.sims[0]];
    el.innerHTML = `<div class="ds-read"><section class="ds-card"><span class="ds-kick">Where the complexity comes from</span><ol class="ds-derive">${L.cost.derive.map(d=> `<li>${esc(d)}</li>`).join('')}</ol>
      <p class="ds-space"><b>Space.</b> ${esc(L.cost.space)}</p></section>${lab ? '' : `<section class="ds-card"><span class="ds-kick">Counted, as n grows</span><div id="ds-grow"></div></section>`}</div>`;
    if(!lab) dsGrowth(el.querySelector('#ds-grow'), L.naive ? [L.naive, L.sims[0]] : L.sims.slice(0, 1), true);
  },
  test(L, el){ dsTest(L, el); },
  takeaways(L, el){
    const C = L.cheat, rel = (L.needs || []).filter(x=> DS_LES[x]);
    const after = DS_ORDER.filter(x=> (DS_LES[x].needs || []).includes(L.id));
    /* from LR_META (build.py), so the list is there before Important 150 and Practice have loaded */
    const probs = (LR_META.dsaprac.i150[L.id] || []).map(([id, n, title, level])=> ({id, n, title, level})), pprobs = (LR_META.dsaprac.py[L.id] || []).map(([id, title, level])=> ({id, title, level}));
    el.innerHTML = `<div class="ds-read"><section class="ds-card ds-cheat"><span class="ds-kick">Key takeaways</span><dl>
      <div><dt>Use it when</dt><dd>${esc(C.use)}</dd></div><div><dt>Spot the pattern</dt><dd>${esc(C.spot)}</dd></div>
      <div><dt>Time</dt><dd><code>${esc(C.time)}</code></dd></div><div><dt>Space</dt><dd><code>${esc(C.space)}</code></dd></div>
      <div><dt>Common mistakes</dt><dd><ul>${C.mistakes.map(x=> `<li>${esc(x)}</li>`).join('')}</ul></dd></div></dl></section>
      <section class="ds-card"><span class="ds-kick">Practise it</span>${probs.length ? `<ul class="ds-probs">${probs.map(p=> `<li><button type="button" class="ds-prob" data-prob="${p.id}"><span class="tnum">${p.n}</span><b>${esc(p.title)}</b><small>${esc(p.level)}</small></button></li>`).join('')}</ul>` : `<p>None of the Important 150 is built on this lesson directly. Problems like these use it:</p><ul class="ds-goals">${C.related.map(x=> `<li>${esc(x)}</li>`).join('')}</ul>`}${pprobs.length ? `<p class="ds-pprob-h">Warm up in Python practice:</p><ul class="ds-probs">${pprobs.map(p=> `<li><button type="button" class="ds-prob" data-pprob="${esc(p.id)}"><b>${esc(p.title)}</b><small>${esc(p.level)}</small></button></li>`).join('')}</ul>` : ''}</section>
      <section class="ds-card"><span class="ds-kick">Your progress on this lesson</span>${dsProgressSay(L)}
        <div class="ds-links">${!DS_LABS[L.sims[0]] ? `<button type="button" class="btn sm" id="ds-toplay">${DS_ICON.flask}Experiment in the playground</button>` : ''}${rel.map(x=> `<button type="button" class="btn sm" data-les="${x}">Review: ${esc(DS_LES[x].title)}</button>`).join('')}${after.slice(0, 2).map(x=> `<button type="button" class="btn sm" data-les="${x}">Builds on this: ${esc(DS_LES[x].title)}</button>`).join('')}</div></section></div>`;
    el.querySelectorAll('[data-les]').forEach(b=> b.onclick = ()=> dsOpen(b.dataset.les, 'story'));
    el.querySelectorAll('[data-pprob]').forEach(b=> b.onclick = ()=> tryOpen({prob:b.dataset.pprob}));
    el.querySelectorAll('[data-prob]').forEach(b=> b.onclick = ()=>{ ds.id = null; ivOpen(b.dataset.prob); });
    const tp = el.querySelector('#ds-toplay'); if(tp) tp.onclick = ()=>{ ds.tab = 'play'; if(typeof dsp!=='undefined'){ dsp.sim = L.sims[0]; dsp.mode = 'one'; } ds.id = null; renderDsa(); routeSync(); scrollTo(0, 0); };
  },
};
/* At the end of a run, offer the lesson's other worked inputs (for example a target that is not in the list), so the
   default path shows every ending the lesson needs (LR2-EDU-010). */
export function dsTryNext(P){
  const T = (P.L && P.L.tries) || [], cur = JSON.stringify(P.I), j = T.findIndex(t=>{ const R = alParse(P.A, t.set); return !R.err && JSON.stringify(R.I)!==cur; });
  return j < 0 ? '' : ` <button type="button" class="link-btn inline ds-try" data-try="${j}">${esc(T[j].label)}</button>`;
}
/* The reason shown at step i. A lesson's why for a tag is either one sentence that is true whichever way the step
   goes, or a table keyed by the tag of the step that follows ({right: "...", left: "..."}), so a decision step explains
   the branch that was actually taken (LR2-EDU-001). "*" covers any outcome not listed. */
export function dsWhyFor(L, S, i){
  const w = L && L.why && S[i] && L.why[S[i].tag]; if(!w) return '';
  if(typeof w === 'string') return w;
  const nx = S[i + 1] ? S[i + 1].tag : 'end';
  return w[nx] || w['*'] || '';
}
export function dsMoveName(L, tag){ const A = alFind(L.sims[0]); const n = A && A.L[tag]; return n ? A.lines[n - 1].trim() : tag; }
export function dsProgressSay(L){
  const p = dsP(L.id), bits = [];
  bits.push(p.watched ? 'You watched the simulation to the end.' : 'You have not watched the simulation to the end yet.');
  if(p.pred && p.pred.of) bits.push(`Predictions: ${p.pred.right} of ${p.pred.of} right.`);
  if(p.quiz && p.quiz.done) bits.push(`Questions: ${p.quiz.right} of ${p.quiz.of} right on your first try.`);
  bits.push(dsDone(L.id) ? 'Solving the problems above is what turns watching into skill.' : 'The lesson is marked as watched once the simulation reaches its last step. The questions are optional.');
  return `<p class="ds-ps">${bits.join(' ')}</p>`;
}
/* Test yourself: optional predictions on the live run, then the questions. A prediction is the one thing that
   pauses the simulation, and only because the learner pressed "Try it now". */
export function dsTest(L, el){
  const P = ds.player && ds.player.alive && ds.player.L===L ? ds.player : null, lab = DS_LABS[L.sims[0]];
  const live = (L.predict || []).map((p, k)=> [p, k]).filter(([p])=> p.at);
  const fixed = (L.predict || []).filter(p=> p.choice);
  el.innerHTML = `<div class="ds-read">
    ${live.length ? `<section class="ds-card"><span class="ds-kick">Predict the next step</span><p class="ds-note">Pick one and the simulation jumps to the moment just before it happens on your current input. Nothing is asked unless you choose to.</p>
      <ul class="ds-plist">${live.map(([p, k])=> `<li><button type="button" class="ds-pbtn" data-pk="${k}" ${P ? '' : 'disabled'}><span>${esc(p.q)}</span><small>${esc(dsMoveName(L, p.at))}</small></button></li>`).join('')}</ul>
      ${P ? '' : '<p class="ds-note">Switch the simulation back to the lesson\'s algorithm to try these.</p>'}<div id="ds-pask"></div></section>` : ''}
    ${fixed.map((p, j)=> `<section class="ds-card"><span class="ds-kick">Predict</span><p class="ds-qq">${esc(p.q)}</p><div class="ds-qo" role="group" aria-label="Answers">${p.choice.map((c, i)=> `<button type="button" class="ds-qb" data-fx="${j}" data-o="${i}">${esc(c)}</button>`).join('')}</div><p class="ds-qr" hidden></p></section>`).join('')}
    <section class="ds-card"><span class="ds-kick">Questions</span><div id="ds-quiz"></div></section></div>`;
  el.querySelectorAll('[data-pk]').forEach(b=> b.onclick = ()=> dsTryPredict(L, +b.dataset.pk, el.querySelector('#ds-pask')));
  el.querySelectorAll('[data-fx]').forEach(b=> b.onclick = ()=>{ const p = fixed[+b.dataset.fx], card = b.closest('.ds-card'), ok = +b.dataset.o===p.answer;
    card.querySelectorAll('[data-o]').forEach(y=>{ y.disabled = true; if(+y.dataset.o===p.answer) y.classList.add('ok'); }); if(!ok) b.classList.add('no');
    const r = card.querySelector('.ds-qr'); r.hidden = false; r.innerHTML = `<span class="${ok ? 'good' : 'bad'}">${ok ? 'Right.' : 'Not quite.'}</span> ${esc(p.why)}${lab ? ' Move the n slider in the centre to see it.' : ''}`;
    dsSave(L.id, s=>{ s.pred = s.pred || {right:0, of:0}; s.pred.of++; if(ok) s.pred.right++; }); });
  dsQuiz(L, el.querySelector('#ds-quiz'));
}
export function dsTryPredict(L, k, box){
  const P = ds.player; if(!P || !P.alive || P.L!==L) return;
  const S = P.run.steps; let d = null;
  for(let t = 0; t < S.length && !d; t++){ const j = (P.i + t) % S.length; d = P.predictAt(j, k); }
  if(!d){ box.innerHTML = `<p class="ds-note">This input never reaches that moment. Press Random or type your own input in the centre, then try again.</p>`; return; }
  P.stop(); P.go(d.j, true);
  box.innerHTML = `<div class="ds-ask"><p class="ds-ask-q"><b>Step ${d.j + 1}.</b> ${esc(d.p.q)}</p><div class="ds-ask-o">${d.opts.map((x, i)=> `<button type="button" class="btn" data-o="${i}">${esc(x.label)}</button>`).join('')}</div><p class="ds-ask-r" hidden></p></div>`;
  box.querySelectorAll('[data-o]').forEach(b=> b.onclick = ()=>{
    const x = d.opts[+b.dataset.o];
    box.querySelectorAll('[data-o]').forEach(y=>{ y.disabled = true; if(d.opts[+y.dataset.o].ok) y.classList.add('ok'); });
    if(!x.ok) b.classList.add('no');
    const r = box.querySelector('.ds-ask-r'); r.hidden = false;
    r.innerHTML = `<span class="${x.ok ? 'good' : 'bad'}">${x.ok ? 'Right.' : 'Not this time.'}</span> ${esc(d.p.why)} <button type="button" class="btn-ink sm" data-a2="go">See it happen</button>`;
    dsSave(L.id, p=>{ p.pred = p.pred || {right:0, of:0}; p.pred.of++; if(x.ok) p.pred.right++; });
    r.querySelector('[data-a2="go"]').onclick = ()=>{ if(P.alive) (P.goRaw || P.go)(d.j + 1); };
    r.querySelector('[data-a2="go"]').focus();
  });
  box.querySelector('[data-o]').focus();
}
export function dsQuiz(L, el){
  const Q = L.quiz, p = dsP(L.id), st = ds.quizState && ds.quizState.id===L.id ? ds.quizState : (ds.quizState = {id:L.id, ans:{}});
  el.innerHTML = `<ol class="ds-quiz">${Q.map((x, i)=>{ const a = st.ans[i];
    return `<li><p class="ds-qq">${esc(x.q)}</p><div class="ds-qo" role="group" aria-label="Answers">${x.opts.map((o, j)=> `<button type="button" class="ds-qb${a!=null && j===x.a ? ' ok' : ''}${a===j && j!==x.a ? ' no' : ''}" data-q="${i}" data-o="${j}" ${a!=null ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>
      ${a!=null ? `<p class="ds-qr"><span class="${a===x.a ? 'good' : 'bad'}">${a===x.a ? 'Right.' : 'Not quite.'}</span> ${esc(x.why)}</p>` : ''}</li>`; }).join('')}</ol>
    ${Object.keys(st.ans).length===Q.length ? `<p class="ds-qsum">${Q.filter((x, i)=> st.ans[i]===x.a).length} of ${Q.length} right. <button type="button" class="link-btn inline" id="ds-qagain">Try again</button></p>` : ''}
    ${p.quiz && p.quiz.done ? `<p class="ds-note">First try on record: ${p.quiz.right} of ${p.quiz.of}.</p>` : ''}`;
  el.querySelectorAll('[data-q]').forEach(b=> b.onclick = ()=>{ st.ans[+b.dataset.q] = +b.dataset.o;
    if(Object.keys(st.ans).length===Q.length && !(dsP(L.id).quiz && dsP(L.id).quiz.done)) dsSave(L.id, s=>{ s.quiz = {done:1, right:Q.filter((x, i)=> st.ans[i]===x.a).length, of:Q.length}; });
    dsQuiz(L, el); });
  const ag = el.querySelector('#ds-qagain'); if(ag) ag.onclick = ()=>{ st.ans = {}; dsQuiz(L, el); };
}

/* ---------- counted operations as n grows ---------- */
export const DS_SIZES = [10, 100, 1000, 10000];
export function dsGrowth(el, ids, full){
  const sims = ids.map(alFind).filter(A=> A && A.count && A.gen);
  if(!el || !sims.length) return;
  const kinds = ['random', 'best', 'worst'];
  const S = ds.grow || (ds.grow = {kind:'worst'});
  const draw = ()=>{
    const rows = DS_SIZES.map(n=>{ const cells = sims.map(A=>{ const m = dsCap(A, n); const c = A.count(A.gen(m, S.kind)); return {m, v:c[A.opk] || 0, A}; }); return {n, cells}; });
    const max = Math.max(1, ...rows.flatMap(r=> r.cells.map(c=> c.v)));
    el.innerHTML = `<div class="ds-grow">${full ? `<div class="seg" role="radiogroup" aria-label="Input">${kinds.map(k=> `<button type="button" role="radio" data-k2="${k}" aria-checked="${S.kind===k}">${k==='random' ? 'Random input' : k==='best' ? 'Best case' : 'Worst case'}</button>`).join('')}</div>` : ''}
      <table class="bo-tab ds-gt"><thead><tr><th>n</th>${sims.map(A=> `<th>${esc(A.title)}<small>${esc(AL_OPS[A.opk])} · ${esc(A.time)}</small></th>`).join('')}</tr></thead><tbody>${rows.map(r=> `<tr><th scope="row" class="tnum">${r.n.toLocaleString('en-US')}</th>${r.cells.map((c, j)=> `<td><span class="ds-gbar ${j ? 'b' : 'a'}"><i style="width:${Math.max(1, Math.round(100*Math.log10(1 + c.v)/Math.log10(1 + max)))}%"></i></span><span class="tnum">${c.v.toLocaleString('en-US')}</span>${c.m < r.n ? `<small>at n = ${c.m}</small>` : ''}</td>`).join('')}</tr>`).join('')}</tbody></table>
      <p class="ds-note">Counted by running ${sims.length > 1 ? 'both algorithms' : 'the algorithm'} on generated ${S.kind==='random' ? 'random' : S.kind==='best' ? 'best-case' : 'worst-case'} input of each size (where an algorithm has no separate best or worst input, the same input is used). Bars use a log scale. These are operation counts, not times, and they illustrate the complexity rather than prove it.</p></div>`;
    el.querySelectorAll('[data-k2]').forEach(b=> b.onclick = ()=>{ S.kind = b.dataset.k2; draw(); });
  };
  draw();
}
/* inputs that would take too long to count are capped, and the table says so */
export function dsCap(A, n){ return A.maxN ? Math.min(n, A.maxN) : A.time==='O(n²)' || A.id==='pair-brute' ? Math.min(n, 10000) : n; }

/* ---------- the page registration ---------- */
PAGES.dsa = {
  el:'#dsa',
  render: renderDsa,
  stop: dsStop,
  home(){ dsStop(); ds.id = null; ds.tab = 'learn'; renderDsa(); routeSync(); },
  route: ()=> ds.tab==='learn' ? (ds.id ? '/learn/' + ds.id + (ds.ch!=='story' ? '/' + ds.ch : '') : '') : ds.tab==='150' ? '/150' + (DS_EXT.i150 ? DS_EXT.i150.route() : '') : '/play' + (typeof dsp!=='undefined' && dsp.route ? dsp.route() : ''),
  open(rest){
    const p = (rest || '').split('/');
    if(p[0]==='learn' && DS_LES[p[1]]){ const ch = dsCh(p[2]);
      if(ds.tab==='learn' && ds.id===p[1] && $('#ds-guide')){ if(ds.ch!==ch){ ds.ch = ch; dsGuide(DS_LES[p[1]]); } }
      else { ds.tab = 'learn'; ds.id = p[1]; ds.ch = ch; ds.sim = null; renderDsa(); } }
    else if(p[0]==='150'){ if(!DS_EXT.i150) return lrWith('i150', ()=> PAGES.dsa.open(rest)); ds.tab = '150'; if(DS_EXT.i150.open(p[1], p[2])) renderDsa(); }
    else if(p[0]==='play'){ ds.tab = 'play'; if(typeof dspOpen==='function') dspOpen(p.slice(1)); renderDsa(); }
    else { ds.tab = 'learn'; ds.id = null; renderDsa(); }
  },
  search(add){
    add('Data structures and algorithms', 'DSA · the curriculum', ()=> dsGo('learn'));
    add('Algorithm Playground', 'DSA · experiment and race', ()=> dsGo('play'));
    DSA_LESSONS.forEach(L=> add(L.title, 'DSA lesson · ' + dsModOf(L.id).title, ()=> dsOpen(L.id, 'story')));
  },
};
/* older addresses and buttons that opened the visualizers now open the matching DSA lesson */
export const DS_SIM_LESSON = {}; DSA_LESSONS.forEach(L=> L.sims.forEach(s=>{ if(!DS_SIM_LESSON[s]) DS_SIM_LESSON[s] = L.id; }));
export function alOpen(id){ if(DS_SIM_LESSON[id]) dsOpen(DS_SIM_LESSON[id], 'watch'); else dsGo('play'); }
PAGES.algorithms = { el:'#algo', tab:'dsa', render(){ const id = location.hash.split('/')[2]; setTimeout(()=>{ if(id && alFind(id)) alOpen(id); else dsGo('learn'); }); }, open(){}, };
window.LR_DSA = { whyFor: dsWhyFor, lessons: DSA_LESSONS, curriculum: DSA_CURRICULUM, labs: DS_LABS, state: ds, open: dsOpen, done: dsDone };
