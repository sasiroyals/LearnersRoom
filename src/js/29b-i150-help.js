/* 29b-i150-help.js: "Compare my code with the optimal solution", opened only when the learner asks for it (from an
   accepted answer that does extra work, or from the end of a run in Visualize My Code). Never shown by default.

   Both programs, the learner's code and our solution, run on the same input and are traced line by line by the same
   Python tracer (harness.py), so every step, variable and count comes from a real run. "Every test, counted" then
   runs both on all the tests with the line counter. Seeing our solution is noted in progress, like opening
   Understand Optimal. */
import { esc } from './00-core.js';
import { ds } from './27-dsa.js';
import { ivAsk, ivJ, ivSave, ivSplit, ivTest } from './29-i150.js';
import { IW_MEASURE_MS, IW_STEPS_MS, iwPlay } from './29a-i150-watch.js';
export const ih = { test:0, custom:null, P:[], tok:0, pid:null };
export const ihKill = ()=>{ ih.P.forEach(P=> P && P.kill()); ih.P = []; };
export function ihArgs(p){
  if(ih.custom) return ih.custom;
  const [a, w] = ivSplit(p.tests[Math.min(ih.test, p.tests.length - 1)]);
  return {args:a, expect:w};
}
export function ihCompare(p, host, code){
  ihKill();
  if(ih.pid!==p.id){ ih.pid = p.id; ih.test = 0; ih.custom = null; }
  if(ivTest()){ host.innerHTML = `<section class="ds-card ix-gate"><p>Comparing with our solution is locked while a test is running.</p></section>`; return; }
  ivSave(p.id, s=>{ s.saw = 1; });
  host.innerHTML = `<div class="ih">
    <section class="ih-sec ih-run"><div class="ih-runh"><span class="ds-kick">Both on the same input</span>
      <div class="iw-tests" role="radiogroup" aria-label="Input">${p.tests.map((t, i)=> `<button type="button" role="radio" data-t="${i}" aria-checked="${ih.test===i}">Test ${i + 1}</button>`).join('')}</div></div>
      <p class="ih-vs" id="ih-vs" aria-live="polite"></p>
      <div class="ih-two"><div class="ih-col"><p class="ih-colh"><b>Your code</b></p><div id="ih-a"></div></div><div class="ih-col"><p class="ih-colh"><b>Our solution</b><code>${esc(p.time)}</code></p><div id="ih-b"></div></div></div></section>
    <section class="ds-card ih-sec" id="ih-grow"><span class="ds-kick">Every test, counted</span></section>
  </div>`;
  host.querySelectorAll('[data-t]').forEach(b=> b.onclick = ()=>{ ih.test = +b.dataset.t; ihCompare(p, host, code); });
  ihRun(p, host, code);
}
export async function ihRun(p, host, code){
  const {args, expect} = ihArgs(p), tok = ++ih.tok, A = host.querySelector('#ih-a'), B = host.querySelector('#ih-b');
  const wait = `<p class="iw-wait"><span class="ix-spin" aria-hidden="true"></span>${ivJ.w ? 'Running the code line by line…' : 'Starting Python in your browser. The first time downloads about 12 MB, then it stays ready.'}</p>`;
  A.innerHTML = B.innerHTML = wait;
  const ask = c=> ivAsk({type:'trace', code:c, spec: JSON.stringify(p.spec), args: JSON.stringify(args), expect: JSON.stringify(expect===undefined ? null : expect)}, IW_STEPS_MS);
  let Ra, Rb;
  try{ Ra = await ask(code); if(!host.isConnected || tok!==ih.tok) return; Rb = await ask(p.py); }
  catch(e){ A.innerHTML = B.innerHTML = `<p class="iw-wait bad">${esc(e.message)}</p>`; return; }
  if(!host.isConnected || tok!==ih.tok) return;
  if(Ra.cancelled || Rb.cancelled){ A.innerHTML = B.innerHTML = '<p class="iw-wait">Stopped.</p>'; return; }
  Ra.args = Rb.args = args; Ra.expect = Rb.expect = expect; Ra.src = 'mine'; Rb.src = 'ref';
  ihKill();
  ih.P = [iwPlay(p, A, Ra, code, {compact:1, own:1, name:'Your code'}), iwPlay(p, B, Rb, p.py, {compact:1, own:1, name:'Our solution'})];
  if(ih.P[1]) ds.player = ih.P[1];
  const vs = host.querySelector('#ih-vs'), la = Ra.counts && Ra.counts.lines, lb = Rb.counts && Rb.counts.lines;
  if(vs && la && lb) vs.innerHTML = `On test ${ih.test + 1}, your code runs <b class="tnum">${la.toLocaleString('en-US')}</b> lines and our solution <b class="tnum">${lb.toLocaleString('en-US')}</b>. Both are counted from the runs, not estimated.`;
  ihGrow(p, host.querySelector('#ih-grow'), code);
}
export async function ihGrow(p, el, code){
  const head = '<span class="ds-kick">Every test, counted</span>';
  el.innerHTML = head + `<p class="iw-wait"><span class="ix-spin" aria-hidden="true"></span>Running both programs on all ${p.tests.length} tests with a line counter…</p>`;
  const ask = c=> ivAsk({type:'measure', code:c, spec: JSON.stringify(p.spec), tests: JSON.stringify(p.tests)}, IW_MEASURE_MS);
  let Ma, Mb;
  try{ Ma = await ask(code); Mb = await ask(p.py); }
  catch(e){ el.innerHTML = head + `<p class="bad">${esc(e.message)}</p>`; return; }
  if(!el.isConnected) return;
  if(Ma.limit || Mb.limit || Ma.load || Mb.load || Ma.cancelled || Mb.cancelled){ el.innerHTML = head + '<p class="bad">Counting took too long, was stopped, or the code did not load, so there is nothing to compare.</p>'; return; }
  const rows = Ma.rows.map((r, i)=> ({i, n:r.n, a:r.lines, b:Mb.rows[i].lines, stopA:r.err==='did not finish', okA:r.ok!==false && !r.err, okB:Mb.rows[i].ok!==false && !Mb.rows[i].err})).sort((x, y)=> x.n - y.n || x.a - y.a);
  rows.forEach(r=>{ if(r.stopA) r.a -= 1; });  // the counter stops one line past its limit
  const max = Math.max(1, ...rows.map(r=> Math.max(r.stopA ? 0 : r.a, r.b)));
  const bar = (v, k)=> `<span class="ih-bar ${k}"><i style="width:${Math.min(100, Math.max(.6, 100*v/max)).toFixed(1)}%"></i></span>`;
  el.innerHTML = head + `<p>Lines of code run on each test, smallest input first.</p>
    <table class="iw-tab ih-tab"><thead><tr><th>Test</th><th>n${p.spec.size ? ' = ' + esc(p.spec.size.replace(/\*/g, '×')) : ''}</th><th>Your code</th><th>Our solution</th></tr></thead><tbody>${rows.map(r=> `<tr><td>${r.i + 1}</td><td class="tnum">${r.n.toLocaleString('en-US')}</td><td>${bar(r.a, 'a')}<span class="tnum">${r.a.toLocaleString('en-US')}${r.stopA ? '+' : ''}</span>${r.stopA ? ' <span class="bad">stopped</span>' : r.okA ? '' : ' <span class="bad">wrong</span>'}</td><td>${bar(r.b, 'b')}<span class="tnum">${r.b.toLocaleString('en-US')}</span>${r.okB ? '' : ' <span class="bad">wrong</span>'}</td></tr>`).join('')}</tbody></table>
    <p class="ds-note">Counted in your browser while each program ran. These are lines run, not seconds: they show how the work grows with n. The tests are small, so the gap here is the start of the curve, not its end.</p>`;
}
(window.LR_I150 = window.LR_I150 || {}).help = { state: ih, measure:(p, code)=> ivAsk({type:'measure', code, spec: JSON.stringify(p.spec), tests: JSON.stringify(p.tests)}, IW_MEASURE_MS) };
