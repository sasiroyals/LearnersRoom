/* 10c-tryit.js: the side editor. "Try it" and "Solve the problem" in a lesson open here, beside the lesson, instead of
   sending the learner to Practice (owner: "everything is rerouting there"). It runs Python in the browser with the same
   runner and the same judge as Practice (runPy, prJudge), keeps the same draft and solved keys, and offers
   "Step through in Practice" for the line-by-line debugger, which needs the full workspace.

   tryOpen({title, code})        free code: Run shows the output
   tryOpen({prob:id})            a practice problem: Run checks the examples, Submit every test
   tryClose()                    closes it; it also closes when the learner leaves the page */
import { $, esc, lrOn, store } from './00-core.js';
import { lang } from './00d-modes.js';
import { toast } from './00e-ui.js';
import { explainError, loadSkulpt, pyIsReady, runPy } from './04-tracer.js';
import { PROB_BY_ID, draftKey, exIn, exOut, isOutProb, openProblem, prJudge, prOpenCode, testItem } from './07-practice.js';
import { isSolved, solvedKey } from './07d-meta.js';
import { Auth } from './10-auth.js';
import { setLang } from './11-boot.js';
export const ty = { open:false, prob:null, title:'', code:'', from:null, busy:false, res:null, out:null };
export function tyEl(){
  let el = document.getElementById('tryit');
  if(el) return el;
  el = document.createElement('aside');
  el.id = 'tryit'; el.className = 'tryit'; el.hidden = true;
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-labelledby', 'ty-t');
  document.body.appendChild(el);
  return el;
}
export function tryOpen(o){
  const p = o.prob ? PROB_BY_ID[o.prob] : null;
  if(o.prob && !p) return;
  if(lang==='java' && !p && !o.py){ prOpenCode(o.code || '', o.title || 'Lesson code', o.sel); return; }   /* Java runs in Practice until the Java runner is on */
  ty.from = document.activeElement;
  ty.prob = p; ty.title = p ? p.title : (o.title || 'Try it'); ty.res = null; ty.out = null;
  ty.code = p ? (store.get(draftKey(p.id)) || p.starter) : (o.code || '');
  ty.sel = o.sel || null;
  ty.open = true;
  const el = tyEl(); el.hidden = false; document.body.classList.add('tryit-open');
  tyRender();
  loadSkulpt().catch(()=>{});
  requestAnimationFrame(()=>{ el.classList.add('in'); const c = $('#ty-code'); if(c) c.focus({preventScroll:true}); });
}
export function tryClose(){
  if(!ty.open) return;
  ty.open = false;
  const el = tyEl(); el.classList.remove('in'); el.hidden = true; el.innerHTML = '';
  document.body.classList.remove('tryit-open');
  if(ty.from && document.contains(ty.from)) ty.from.focus({preventScroll:true});
}
export const TY_ICON = {
  x:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  play:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg>',
  step:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
};
export function tyRender(){
  const el = tyEl(), p = ty.prob;
  const story = p ? p.story.split(/\n\n+/).map(x=> `<p>${esc(x)}</p>`).join('') : '';
  const ex = p ? p.tests.slice(0, 2).map((x, k)=> `<div class="ty-ex"><span class="ty-exh">Example ${k + 1}</span><pre>${esc(exIn(p, x))}</pre><span class="ty-exh">${isOutProb(p) ? 'Prints' : 'Returns'}</span><pre>${esc(exOut(p, x))}</pre></div>`).join('') : '';
  el.innerHTML = `<div class="ty-in">
    <header class="ty-h"><div class="ty-ht"><span class="ty-kick">${p ? `Practice it · <span class="lvl lvl-${p.level.toLowerCase()}">${p.level}</span>${isSolved(p.id) ? ' · <span class="ty-done">Solved</span>' : ''}` : 'Try it'}</span><h2 id="ty-t">${esc(ty.title)}</h2></div>
      <button type="button" class="ty-x" id="ty-close" aria-label="Close the side editor" title="Close (Esc)">${TY_ICON.x}</button></header>
    <div class="ty-body">
      ${p ? `<div class="ty-story">${story}</div><div class="ty-exs">${ex}</div>` : `<p class="ty-note">Change anything and press Run. This copy is yours: the lesson stays as it is.</p>`}
      <div class="ty-ed"><pre class="ty-gut" id="ty-gut" aria-hidden="true"></pre><textarea id="ty-code" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Your Python code">${esc(ty.code)}</textarea></div>
      <div class="ty-acts">
        ${p ? `<button type="button" class="btn" id="ty-run">${TY_ICON.play}Run examples</button><button type="button" class="btn primary" id="ty-submit">Submit</button>`
            : `<button type="button" class="btn primary" id="ty-run">${TY_ICON.play}Run</button>`}
        <span class="ty-st" id="ty-st" role="status" aria-live="polite"></span>
        <span class="spacer"></span>
        <button type="button" class="link-btn" id="ty-full">Step through in Practice ${TY_ICON.step}</button>
      </div>
      <div class="ty-res" id="ty-res"></div>
    </div></div>`;
  const ta = $('#ty-code');
  const gut = ()=>{ $('#ty-gut').textContent = Array.from({length: ta.value.split('\n').length}, (_, i)=> i + 1).join('\n'); };
  gut();
  ta.addEventListener('input', ()=>{ ty.code = ta.value; gut(); if(p) store.set(draftKey(p.id), ta.value); });
  ta.addEventListener('scroll', ()=>{ $('#ty-gut').scrollTop = ta.scrollTop; });
  ta.addEventListener('keydown', e=>{
    if(e.key==='Tab' && !e.shiftKey){ e.preventDefault(); ta.setRangeText('    ', ta.selectionStart, ta.selectionEnd, 'end'); ta.dispatchEvent(new Event('input')); }
    if(e.key==='Enter' && (e.ctrlKey || e.metaKey)){ e.preventDefault(); p ? tyJudge('run') : tyRun(); }
  });
  $('#ty-close').onclick = tryClose;
  $('#ty-run').onclick = ()=> p ? tyJudge('run') : tyRun();
  const sb = $('#ty-submit'); if(sb) sb.onclick = ()=> tyJudge('submit');
  $('#ty-full').onclick = ()=>{ const code = ty.code, sel = ty.sel, title = ty.title; tryClose(); if(p){ openProblem(p.id); } else { if(lang!=='py') setLang('py'); prOpenCode(code, title, sel); } };
  tyPaintRes();
}
export async function tyRun(){
  if(ty.busy) return; ty.busy = true;
  const st = $('#ty-st'); st.textContent = pyIsReady() ? 'Running…' : 'Loading the Python runner…';
  try{ const r = await runPy(ty.code); ty.out = r; }
  catch(e){ ty.out = {out:'', error: e.message || String(e), errorType:'Error'}; }
  ty.busy = false; if(!ty.open) return;
  st.textContent = ''; tyPaintRes();
}
export async function tyJudge(kind){
  const p = ty.prob; if(!p || ty.busy) return; ty.busy = true;
  const st = $('#ty-st'), btns = ['#ty-run', '#ty-submit'].map(s=> $(s));
  btns.forEach(b=> b.disabled = true);
  st.textContent = pyIsReady() ? (kind==='run' ? 'Running the examples…' : 'Checking every test…') : 'Loading the Python runner…';
  let J = null;
  try{ J = await prJudge(p, ty.code, kind); }catch(e){ st.textContent = e.message || String(e); }
  ty.busy = false; if(!ty.open) return;
  btns.forEach(b=> b.disabled = false);
  if(!J) return;
  const pass = J.items.filter(x=> x.ok).length;
  ty.res = {kind, idx:J.idx, items:J.items, pass, total:J.idx.length};
  st.textContent = '';
  if(kind==='submit' && pass===p.tests.length && J.items.length===p.tests.length && !isSolved(p.id)){
    store.set(solvedKey(p.id), '1'); toast('Solved: ' + p.title);
    if(typeof Auth!=='undefined' && Auth.save) Auth.save();
    document.dispatchEvent(new CustomEvent('lr:solved', {detail:{kind:'py', id:p.id}}));
    const k = $('.ty-kick'); if(k && !k.querySelector('.ty-done')) k.insertAdjacentHTML('beforeend', ' · <span class="ty-done">Solved</span>');
  }
  tyPaintRes();
}
export function tyPaintRes(){
  const box = $('#ty-res'); if(!box) return;
  const p = ty.prob;
  if(!p){
    const r = ty.out;
    if(!r){ box.innerHTML = ''; return; }
    const err = r.error ? `<div class="t-got">${esc(r.errorType + ': ' + r.error.replace(/^\w+:\s*/, ''))}${r.line ? ` (line ${r.line})` : ''}</div><div class="t-help">${esc(explainError(r.errorType, r.error, ty.code) || '')}</div>` : '';
    box.innerHTML = `<div class="ty-outh">Output</div><pre class="ty-out">${esc(r.out || (r.error ? '' : '(nothing printed)'))}</pre>${err}`;
    return;
  }
  const R = ty.res;
  if(!R){ box.innerHTML = ''; return; }
  const all = R.pass===R.total;
  box.innerHTML = `<div class="con-head ${all ? 'ok' : 'bad'}"><b>${R.kind==='submit' ? (all ? 'Accepted' : 'Not accepted yet') : (all ? 'The examples pass' : 'Not right yet')}</b><span>${R.pass} of ${R.total} ${R.kind==='submit' ? 'tests' : 'examples'} passed</span></div>
    ${all && R.kind==='submit' ? `<div class="win-box"><b>Solved.</b> Carry on with the lesson, or step through your code in Practice to watch it work.</div>` : ''}
    <ul class="tests">${R.items.map((r, j)=> testItem(p, p.tests[R.idx[j]], r, R.idx[j])).join('')}</ul>
    ${all && R.kind==='run' ? `<p class="dbg-tip">Now press <b>Submit</b> to check the tests that are not shown too.</p>` : ''}`;
}
/* Escape closes it wherever focus is; leaving the page closes it */
lrOn('mode:leave', ()=> tryClose());
document.addEventListener('keydown', e=>{ if(e.key==='Escape' && ty.open && !e.defaultPrevented){ e.preventDefault(); tryClose(); } });
window.addEventListener('popstate', ()=> tryClose());
