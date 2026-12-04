/* 29b-i150-help.js: "Help me understand", the third centre mode on an Important 150 problem page.

   For a learner who cannot solve the problem yet (the statement stays in the left column). It runs two real
   programs on the same input, side by side: the brute-force solution most people write first (content: help.brute)
   and the reference solution. Both are traced line by line by the same Python tracer as "Watch it run" (harness.py),
   so every step, variable and count comes from a real run. "Every test, counted" runs both on all the tests with the
   line counter. Then the idea, the Python and Java code, how the time and space are derived, and the usual mistakes.
   It shows the answer, so like "watch the solution" it asks first and is noted in progress. */
const ih = { test:0, custom:null, form:false, lang:'py', P:[], tok:0, pid:null };
const ihKill = ()=>{ ih.P.forEach(P=> P && P.kill()); ih.P = []; };
function ihArgs(p){
  if(ih.custom) return ih.custom;
  const [a, w] = ivSplit(p.tests[Math.min(ih.test, p.tests.length - 1)]);
  return {args:a, expect:w};
}
function ihPanel(p, host){
  ihKill();
  if(ih.pid!==p.id){ ih.pid = p.id; ih.test = 0; ih.custom = null; ih.form = false; }
  const H = p.help;
  if(ivTest()){ host.innerHTML = `<section class="ds-card ih-gate"><p>Help is locked while a test is running.</p></section>`; return; }
  if(!H){ host.innerHTML = `<section class="ds-card ih-gate"><p>This problem does not have a "Help me understand" walkthrough yet. The Stuck tab on the left gives hints one at a time, and "Watch it run" can step through your code.</p></section>`; return; }
  if(!iwCanSeeSolution(p)){
    host.innerHTML = `<section class="ds-card ih-gate"><span class="ds-kick">Help me understand</span><p>This walks through a brute-force answer and the real solution, side by side on the same input, so it shows how to solve the problem. Your progress will note that you saw the solution.</p><p class="ds-note">Not ready for that? The Stuck tab gives one hint at a time.</p><button type="button" class="btn-ink sm" id="ih-yes">Show me</button></section>`;
    host.querySelector('#ih-yes').onclick = ()=>{ ivSave(p.id, s=>{ s.saw = 1; }); ihPanel(p, host); };
    return;
  }
  const cur = ihArgs(p);
  const fields = p.kind==='design' ? [['calls', 'Calls'], ['args', 'Arguments']] : p.params.map(n=> [n, n]);
  const vals = p.kind==='design' ? [cur.args[0], cur.args[1]] : cur.args;
  const li = xs => `<ol class="ds-derive">${xs.map(x=> `<li>${esc(x)}</li>`).join('')}</ol>`;
  host.innerHTML = `<div class="ih">
    <section class="ds-card ih-sec ds-limit"><span class="ds-kick"><span class="ds-sn tnum">1</span>The first idea: brute force</span><p>${esc(p.natural)}</p><p>${esc(H.limit)}</p><p class="ds-note">The problem and its examples stay in the Problem panel. Below, both programs run on the same input so you can see where the extra work goes.</p></section>
    <section class="ih-sec ih-run"><div class="ih-runh"><span class="ds-kick"><span class="ds-sn tnum">2</span>Watch both on the same input</span>
      <div class="iw-tests" role="radiogroup" aria-label="Input">${p.tests.map((t, i)=> `<button type="button" role="radio" data-t="${i}" aria-checked="${!ih.custom && ih.test===i}">Test ${i + 1}</button>`).join('')}<button type="button" role="radio" data-t="own" aria-checked="${!!ih.custom}" aria-expanded="${ih.form}">${DS_ICON.edit}Your input</button></div></div>
      <form class="iw-form" ${ih.form ? '' : 'hidden'}><p class="ds-note">Each value is written as JSON, like <code>[2, 7, 11]</code>, <code>"text"</code> or <code>[[1, 0], [0, 1]]</code>. Both programs run on it.</p>${fields.map(([k, t], i)=> `<label class="al-f"><span>${esc(t)}</span><input name="${esc(k)}" value="${esc(JSON.stringify(vals[i]))}" autocomplete="off" spellcheck="false"></label>`).join('')}
        <div class="al-fbtn"><button type="submit" class="btn-ink sm">Run both</button></div><p class="al-err" role="alert" hidden></p></form>
      <p class="ih-vs" id="ih-vs" aria-live="polite"></p>
      <div class="ih-two"><div class="ih-col"><p class="ih-colh"><b>Brute force</b><code>${esc(H.brute_time)}</code></p><div id="ih-a"></div></div><div class="ih-col"><p class="ih-colh"><b>The solution</b><code>${esc(p.time)}</code></p><div id="ih-b"></div></div></div></section>
    <section class="ds-card ih-sec" id="ih-grow"><span class="ds-kick"><span class="ds-sn tnum">3</span>Every test, counted</span></section>
    <section class="ds-card ih-sec"><span class="ds-kick"><span class="ds-sn tnum">4</span>The better idea</span><p class="ds-lead">${esc(p.idea)}</p><ol class="ds-goals">${p.steps.map(x=> `<li>${esc(x)}</li>`).join('')}</ol></section>
    <section class="ds-card ih-sec"><span class="ds-kick"><span class="ds-sn tnum">5</span>The code</span><div class="ds-ltabs" role="tablist" aria-label="Language">${[['py', 'Python 3'], ['java', 'Java']].map(([l, t])=> `<button type="button" role="tab" data-hl="${l}" aria-selected="${ih.lang===l}">${t}</button>`).join('')}</div>
      <pre class="al-code ih-code">${(ih.lang==='java' ? p.java : p.py).replace(/\n$/, '').split('\n').map((t, j)=> `<div class="ln"><span class="n">${j + 1}</span><span>${dsHl(t, ih.lang) || ' '}</span></div>`).join('')}</pre></section>
    <section class="ds-card ih-sec"><span class="ds-kick"><span class="ds-sn tnum">6</span>Time, worked out: <code>${esc(p.time)}</code></span>${li(H.time_why)}
      <span class="ds-kick ih-k2">Space, worked out: <code>${esc(p.space)}</code></span>${li(H.space_why)}</section>
    <section class="ds-card ih-sec"><span class="ds-kick"><span class="ds-sn tnum">7</span>Common mistakes</span><ul class="ds-goals">${p.mistakes.map(x=> `<li>${esc(x)}</li>`).join('')}</ul>
      <button type="button" class="btn sm" id="ih-code">${DS_ICON.code}Now write it yourself</button></section>
  </div>`;
  host.querySelectorAll('[data-t]').forEach(b=> b.onclick = ()=>{
    if(b.dataset.t==='own'){ ih.form = !ih.form; ihPanel(p, host); if(ih.form) host.querySelector('.iw-form input').focus(); return; }
    ih.test = +b.dataset.t; ih.custom = null; ih.form = false; ihPanel(p, host); });
  host.querySelectorAll('[data-hl]').forEach(b=> b.onclick = ()=>{ ih.lang = b.dataset.hl; const y = scrollY; ihPanel(p, host); scrollTo(0, y); });
  const cb = host.querySelector('#ih-code'); if(cb) cb.onclick = ()=>{ const b = $('#ds-main [data-m="code"]'); if(b) b.click(); };
  const f = host.querySelector('.iw-form');
  f.onsubmit = e=>{ e.preventDefault();
    const err = f.querySelector('.al-err'), got = [];
    for(const inp of f.querySelectorAll('input')){ try{ got.push(JSON.parse(inp.value)); }catch(x){ err.textContent = `${inp.name} is not valid JSON. Check the brackets, commas and quotes.`; err.hidden = false; inp.focus(); return; } }
    if(p.kind==='design' && !(Array.isArray(got[0]) && Array.isArray(got[1]) && got[0].length===got[1].length && got[0][0]===p.cls)){ err.textContent = `Calls is a list of method names starting with "${p.cls}", and Arguments one list per call.`; err.hidden = false; return; }
    if(JSON.stringify(got).length > 4000){ err.textContent = 'That input is too big to watch step by step. Keep it under about 4,000 characters.'; err.hidden = false; return; }
    ih.custom = {args:got, expect:null}; ih.form = false; ihPanel(p, host); };
  ihRun(p, host);
}
async function ihRun(p, host){
  const {args, expect} = ihArgs(p), tok = ++ih.tok, A = host.querySelector('#ih-a'), B = host.querySelector('#ih-b');
  const wait = `<p class="iw-wait"><span class="ix-spin" aria-hidden="true"></span>${ivJ.w ? 'Running the code line by line…' : 'Starting Python in your browser. The first time downloads about 12 MB, then it stays ready.'}</p>`;
  A.innerHTML = B.innerHTML = wait;
  const ask = code=> ivAsk({type:'trace', code, spec: JSON.stringify(p.spec), args: JSON.stringify(args), expect: JSON.stringify(expect===undefined ? null : expect)}, IW_STEPS_MS);
  let Ra, Rb;
  try{ Ra = await ask(p.help.brute); if(!host.isConnected || tok!==ih.tok) return; Rb = await ask(p.py); }
  catch(e){ A.innerHTML = B.innerHTML = `<p class="iw-wait bad">${esc(e.message)}</p>`; return; }
  if(!host.isConnected || tok!==ih.tok) return;
  const stop = /^Stopped after/;
  if(Ra.err && stop.test(Ra.err)) Ra.err = Ra.err.replace(/:.*$/, '. On this input the brute force needs far more work than that, which is the problem described above, so it was stopped.');
  Ra.args = Rb.args = args; Ra.expect = Rb.expect = expect; Ra.src = Rb.src = 'ref';
  ihKill();
  ih.P = [iwPlay(p, A, Ra, p.help.brute, {compact:1, own:1, name:'Brute force'}), iwPlay(p, B, Rb, p.py, {compact:1, own:1, name:'The solution'})];
  if(ih.P[1]) ds.player = ih.P[1];
  const vs = host.querySelector('#ih-vs'), la = Ra.counts && Ra.counts.lines, lb = Rb.counts && Rb.counts.lines;
  if(vs && la && lb) vs.innerHTML = `On ${ih.custom ? 'your input' : 'test ' + (ih.test + 1)}, the brute force runs <b class="tnum">${la.toLocaleString('en-US')}</b> lines and the solution <b class="tnum">${lb.toLocaleString('en-US')}</b>${la > lb ? `: ${(la/lb).toFixed(la/lb >= 10 ? 0 : 1)} times fewer` : '. Fewer lines here does not make the first idea the better answer: the note above says what it costs'}. Both are counted from the runs, not estimated.`;
  ihGrow(p, host.querySelector('#ih-grow'));
}
async function ihGrow(p, el){
  const head = '<span class="ds-kick"><span class="ds-sn tnum">3</span>Every test, counted</span>';
  el.innerHTML = head + `<p class="iw-wait"><span class="ix-spin" aria-hidden="true"></span>Running both programs on all ${p.tests.length} tests with a line counter…</p>`;
  const ask = code=> ivAsk({type:'measure', code, spec: JSON.stringify(p.spec), tests: JSON.stringify(p.tests)}, IW_MEASURE_MS);
  let Ma, Mb;
  try{ Ma = await ask(p.help.brute); Mb = await ask(p.py); }
  catch(e){ el.innerHTML = head + `<p class="bad">${esc(e.message)}</p>`; return; }
  if(!el.isConnected) return;
  if(Ma.limit || Mb.limit || Ma.load || Mb.load){ el.innerHTML = head + '<p class="bad">Counting took too long or the code did not load, so there is nothing to compare.</p>'; return; }
  const rows = Ma.rows.map((r, i)=> ({i, n:r.n, a:r.lines, b:Mb.rows[i].lines, stopA:r.err==='did not finish', okA:r.ok!==false && !r.err, okB:Mb.rows[i].ok!==false && !Mb.rows[i].err})).sort((x, y)=> x.n - y.n || x.a - y.a);
  const stopped = rows.filter(r=> r.stopA);
  rows.forEach(r=>{ if(r.stopA) r.a -= 1; });  // the counter stops one line past its limit
  const max = Math.max(1, ...rows.map(r=> Math.max(r.stopA ? 0 : r.a, r.b)));  // a stopped run's bar is drawn full, not used as the scale
  const bar = (v, k)=> `<span class="ih-bar ${k}"><i style="width:${Math.min(100, Math.max(.6, 100*v/max)).toFixed(1)}%"></i></span>`;
  el.innerHTML = head + `<p>Lines of code run on each test, smallest input first. ${stopped.length ? `On test${stopped.length > 1 ? 's' : ''} ${stopped.map(r=> r.i + 1).join(' and ')} the brute force was stopped after ${stopped[0].a.toLocaleString('en-US')} lines: it would need far more. ` : ''}${rows.every(r=> r.okB) && rows.every(r=> r.okA || r.stopA) ? `Every answer that finished is right` : 'Wrong answers are marked'}; what changes is how much work they do.</p>
    <table class="iw-tab ih-tab"><thead><tr><th>Test</th><th>n${p.spec.size ? ' = ' + esc(p.spec.size.replace(/\*/g, '×')) : ''}</th><th>Brute force</th><th>Solution</th></tr></thead><tbody>${rows.map(r=> `<tr><td>${r.i + 1}</td><td class="tnum">${r.n.toLocaleString('en-US')}</td><td>${bar(r.a, 'a')}<span class="tnum">${r.a.toLocaleString('en-US')}${r.stopA ? '+' : ''}</span>${r.stopA ? ' <span class="bad">stopped</span>' : r.okA ? '' : ' <span class="bad">wrong</span>'}</td><td>${bar(r.b, 'b')}<span class="tnum">${r.b.toLocaleString('en-US')}</span>${r.okB ? '' : ' <span class="bad">wrong</span>'}</td></tr>`).join('')}</tbody></table>
    <p class="ds-note">Counted in your browser while each program ran. These are lines run, not seconds: they show how the work grows with n, which is what ${esc(p.help.brute_time)} and ${esc(p.time)} describe. The tests are small, so the gap here is the start of the curve, not its end.</p>`;
}
window.LR_I150.help = { state: ih, measure:(p, code)=> ivAsk({type:'measure', code, spec: JSON.stringify(p.spec), tests: JSON.stringify(p.tests)}, IW_MEASURE_MS) };
