/* 29-i150.js: Important 150, the interview problem set inside DSA (#/dsa/150).
   The problems are data (content/dsa/i150/*.toml, as I150) checked by tools/i150.py: every Python and Java reference
   solution passes every test before the site is built.

   Python answers are judged for real, in the browser: Pyodide (CPython compiled to WebAssembly) runs in a Web Worker
   with the same harness (src/judge/harness.py, as I150_HARNESS) that checks the reference solutions. Each test gets a
   time limit; an answer that runs past it is stopped by ending the worker, and the result says so. The tests check
   answers, not speed, and they ship with the page, so they are not hidden. Java cannot run in the browser yet: the Java
   editor keeps your code and shows the reference solution, and docs/java-judging.md lists the ways to add it.

   The problem page follows the lesson desk: the statement, the "I'm stuck" ladder and the solution sit in the guide on
   the left, and the live part, your code and its test results, sits in the centre. Progress lives in localStorage
   (lr.i150.<id>, drafts in lr.i150.code.<id>.<lang>). */
const I150_BY = {}; I150.forEach((p, i)=>{ p.n = i + 1; I150_BY[p.id] = p; });
const IV_TOPIC = {}; I150_TOPICS.forEach(t=> IV_TOPIC[t.id] = t);
/* Problems retired on 2026-12-07 (twice: when the set moved to the problems interviews ask most, then when 15 were
   swapped for other well-known ones so the set is our own selection), each with the problem that took its place. Saved study plans and an unfinished interview test are moved to the new problem once; progress
   on a retired problem stays stored but is no longer shown, because the new problem is a different question.
   Never reuse a retired id for another problem. */
const I150_RETIRED = {'running-total':'last-word-length', 'squeeze-runs':'one-of-each', 'smallest-missing':'all-selections', 'triangle-row':'cheapest-way-down', 'next-arrangement':'find-in-text', 'squares-sorted':'many-trades', 'swap-vowels':'zeros-to-back', 'closest-three':'best-ring-stretch', 'best-k-days':'flip-k-zeros', 'repaint-k':'fewest-pins', 'scrambled-inside':'digit-square-chain', 'stretches-summing-to':'keep-the-loners', 'fewest-cancellations':'sort-the-chain', 'rooms-needed':'most-frequent-k', 'queue-of-two-stacks':'copy-with-random', 'biggest-poster':'bracket-sums', 'expand-repeats':'loop-in-chain', 'middle-link':'keep-the-loners', 'dedupe-sorted-chain':'sort-the-chain', 'weave-ends':'link-each-level', 'widest-path':'level-averages', 'shared-ancestor':'closest-common-ancestor', 'unbeaten-nodes':'flatten-to-a-chain', 'paint-bucket':'copy-the-graph', 'shortest-clear-path':'spreading-mould', 'extra-cable':'closest-pair-in-bst', 'cheap-flights':'evenly-balanced', 'mirror-pieces':'longest-mirror-stretch', 'mountain-top':'find-a-peak', 'slowest-reading-speed':'search-sorted-grid', 'letter-blocks':'weave-two-strings', 'coin-mixes':'k-trades', 'number-messages':'largest-solid-square', 'even-split':'the-one-not-in-three', 'grow-the-capital':'most-frequent-k', 'smallest-pair-sums':'smash-stones', 'even-lines':'zeros-to-back', 'quad-tree-grid':'evenly-balanced', 'ladders-and-slides':'spreading-mould', 'gene-edits':'signal-delay', 'exchange-rates':'friend-groups', 'all-words-in-a-row':'flip-k-zeros', 'most-on-one-line':'missing-ticket', 'and-of-a-range':'count-the-ones', 'zeros-at-the-end':'three-colour-sort', 'impact-score':'warmer-day', 'zigzag-rows':'flip-the-chain', 'pick-a-member':'all-selections', 'fair-stickers':'shared-thread'};
(function ivMigrate(){
  try{
    const re = id => I150_RETIRED[id] && I150_BY[I150_RETIRED[id]] ? I150_RETIRED[id] : null;
    const P = JSON.parse(store.get('lr.plan') || 'null'); let ch = false;
    if(P && Array.isArray(P.tasks)) P.tasks.forEach(t=>{ const to = t && t.kind==='i150' && !t.done && re(t.ref); if(to){ const q = I150_BY[to]; t.ref = to; t.title = q.title; t.sub = 'Important 150 · ' + q.level; ch = true; }   // finished tasks keep their record
      else if(t && t.kind==='i150' && I150_BY[t.ref] && t.title!==I150_BY[t.ref].title){ t.title = I150_BY[t.ref].title; ch = true; } });   // problems now go by their familiar names
    if(ch) store.set('lr.plan', JSON.stringify(P));
    const T = JSON.parse(store.get('lr.i150.test') || 'null');
    if(T && Array.isArray(T.ids) && T.ids.some(re)){ T.ids = T.ids.map(id=> re(id) || id).filter((id, i, a)=> I150_BY[id] && a.indexOf(id)===i); T.res = Object.fromEntries(Object.entries(T.res || {}).filter(([id])=> I150_BY[id])); store.set('lr.i150.test', JSON.stringify(T)); }
    const L = JSON.parse(store.get('lr.last') || 'null'); if(L && L.k==='i150' && !I150_BY[L.id]) store.set('lr.last', 'null');
    const live = JSON.parse(store.get('lr.cx.live') || 'null'); if(live && live.kind==='coding' && !I150_BY[live.ref]) store.set('lr.cx.live', 'null');
  }catch(e){}
})();
const IV_PYO = 'https://cdn.jsdelivr.net/npm/pyodide@0.29.5/';
const IV_LIMIT = 5000;           // milliseconds one test may run before it is stopped
const IV_EXAMPLES = 3;           // "Run" checks the first tests; "Submit" checks them all
const iv = { id:null, topic:'all', level:'all', q:'', guide:'problem', lang: store.get('lr.i150.lang')==='java' ? 'java' : 'py', res:{}, busy:false, testOpen:false };

const ivP = id => { try{ return JSON.parse(store.get('lr.i150.' + id) || 'null') || {}; }catch(e){ return {}; } };
function ivSave(id, f){ const p = ivP(id); f(p); p.last = Date.now(); store.set('lr.i150.' + id, JSON.stringify(p)); }
const ivSolved = id => !!ivP(id).solved;
const ivDraftKey = (id, lg)=> 'lr.i150.code.' + id + '.' + lg;
const ivCode = (p, lg)=>{ const d = store.get(ivDraftKey(p.id, lg)); return d!=null ? d : lg==='java' ? p.start_java : p.start_py; };

/* ---------- the judge: Pyodide in a worker ---------- */
function ivWorkerMain(){
  let py = null, H = null;
  self.onmessage = async e=>{
    const m = e.data;
    if(m.type==='init'){
      try{
        importScripts(m.base + 'pyodide.js');
        py = await loadPyodide({indexURL: m.base});
        py.FS.mkdirTree('/judge'); py.FS.writeFile('/judge/harness.py', m.harness);
        py.runPython('import sys\nsys.path.insert(0, "/judge")\nimport harness');
        H = py.pyimport('harness');
        postMessage({type:'ready', version: py.version});
      }catch(err){ postMessage({type:'fail', msg: String(err && err.message || err)}); }
    } else if(m.type==='run'){
      try{
        const out = H.run_json(m.code, m.spec, m.tests, r=> postMessage({type:'one', id:m.id, r: JSON.parse(r)}));
        postMessage({type:'done', id:m.id, out: JSON.parse(out)});
      }catch(err){ postMessage({type:'done', id:m.id, out:{load: String(err && err.message || err), results:[]}}); }
    } else if(m.type==='trace' || m.type==='measure'){
      try{
        const out = m.type==='trace' ? H.trace_json(m.code, m.spec, m.args, m.expect) : H.measure_json(m.code, m.spec, m.tests);
        postMessage({type:'done', id:m.id, out: JSON.parse(out)});
      }catch(err){ postMessage({type:'done', id:m.id, out:{load: String(err && err.message || err)}}); }
    }
  };
}
const ivJ = { w:null, ready:null, seq:0, version:'' };
function ivWorker(){
  if(ivJ.ready) return ivJ.ready;
  ivJ.ready = new Promise((ok, no)=>{
    let w;
    try{ w = new Worker(URL.createObjectURL(new Blob(['(' + ivWorkerMain.toString() + ')()'], {type:'text/javascript'}))); }
    catch(e){ ivJ.ready = null; no(new Error('This browser cannot start a background worker.')); return; }
    const t = setTimeout(()=>{ w.terminate(); ivJ.ready = null; no(new Error('Python took too long to download. Check your connection and try again.')); }, 120000);
    w.onmessage = e=>{ const m = e.data;
      if(m.type==='ready'){ clearTimeout(t); ivJ.w = w; ivJ.version = m.version; ok(w); }
      else if(m.type==='fail'){ clearTimeout(t); w.terminate(); ivJ.ready = null; no(new Error('Python could not start: ' + m.msg)); } };
    w.onerror = e=>{ clearTimeout(t); w.terminate(); ivJ.ready = null; no(new Error('Python could not start' + (e && e.message ? ': ' + e.message : '.'))); };
    w.postMessage({type:'init', base:IV_PYO, harness:I150_HARNESS});
  });
  return ivJ.ready;
}
function ivKill(){ if(ivJ.w) ivJ.w.terminate(); ivJ.w = null; ivJ.ready = null; }
/* run code against tests; onOne(result) after each test. Resolves {results, load?, line?, limit?} */
/* one job at a time: a run, a recording and a count never share the worker, so one time limit cannot stop another's job */
let ivChain = Promise.resolve();
function ivSerial(f){ const r = ivChain.then(f, f); ivChain = r.catch(()=>{}); return r; }
function ivJudge(p, code, tests, onOne){ return ivSerial(()=> ivJudge1(p, code, tests, onOne)); }
async function ivJudge1(p, code, tests, onOne){
  const w = await ivWorker(), id = ++ivJ.seq;
  return new Promise(ok=>{
    const got = [];
    let timer = 0;
    const arm = ()=>{ clearTimeout(timer); timer = setTimeout(()=>{ w.onmessage = null; ivKill(); ok({results:got, limit:got.length}); }, IV_LIMIT); };
    w.onmessage = e=>{ const m = e.data; if(m.id!==id) return;
      if(m.type==='one'){ got.push(m.r); if(onOne) onOne(m.r); arm(); }
      else if(m.type==='done'){ clearTimeout(timer); w.onmessage = null; ok(m.out); } };
    arm();
    w.postMessage({type:'run', id, code, spec: JSON.stringify(p.spec), tests: JSON.stringify(tests)});
  });
}

/* record a run line by line (trace) or count the work on every test (measure); see harness.py. Resolves the
   harness's answer, or {limit:true} when the code ran past the time limit and the worker had to be stopped. */
function ivAsk(msg, ms){ return ivSerial(()=> ivAsk1(msg, ms)); }
async function ivAsk1(msg, ms){
  const w = await ivWorker(), id = ++ivJ.seq;
  return new Promise(ok=>{
    const timer = setTimeout(()=>{ w.onmessage = null; ivKill(); ok({limit:true}); }, ms);
    w.onmessage = e=>{ const m = e.data; if(m.id!==id || m.type!=='done') return; clearTimeout(timer); w.onmessage = null; ok(m.out); };
    w.postMessage(Object.assign({id}, msg));
  });
}

/* ---------- formatting ---------- */
function ivSplit(t){ const i = t.lastIndexOf(' -> '); return i < 0 ? [JSON.parse(t), undefined] : [JSON.parse(t.slice(0, i)), JSON.parse(t.slice(i + 4))]; }
/* {"any":[3,7]} in an expected answer (a call that may return any of them) reads "3 or 7" */
const ivJson = v => JSON.stringify(v).replace(/\{"any":\[([^[\]{}]*)\]\}/g, (m, a)=> a.split(',').join(' or ')).replace(/,(?=\S)/g, ', ');
function ivInputs(p, args){
  if(p.kind==='design') return `<div class="ix-io-r"><span>calls</span><code>${esc(args[0].map((m, i)=> m + '(' + args[1][i].map(ivJson).join(', ') + ')').join(', '))}</code></div>`;
  return args.map((a, i)=> `<div class="ix-io-r"><span>${esc(p.params[i] || 'arg' + i)}</span><code>${esc(ivJson(a))}</code></div>`).join('');
}
function ivLevel(l){ return `<span class="ix-lv ${l.toLowerCase()}">${l}</span>`; }
function ivStatus(id){ const p = ivP(id); return p.solved ? 'done' : p.tries || p.code ? 'started' : 'new'; }
function ivDot(id){ const s = ivStatus(id); return s==='done' ? `<span class="ds-st done" aria-label="Solved">${DS_ICON.check}</span>` : s==='started' ? '<span class="ds-st started" aria-label="Attempted"></span>' : '<span class="ds-st" aria-label="Not started"></span>'; }
function ivPre(code, lg){ return `<pre class="al-code ix-sol">${code.replace(/\n$/, '').split('\n').map((t, j)=> `<div class="ln"><span class="n">${j + 1}</span><span>${dsHl(t, lg) || ' '}</span></div>`).join('')}</pre>`; }

/* ---------- the list ---------- */
function ivCount(){ return {solved: I150.filter(p=> ivSolved(p.id)).length, all: I150.length}; }
function ivNext(){
  const last = I150.map(p=> [p, ivP(p.id).last || 0]).filter(x=> x[1] && !ivSolved(x[0].id)).sort((a, b)=> b[1] - a[1])[0];
  if(last) return {p:last[0], why:'Continue'};
  const p = I150.find(x=> !ivSolved(x.id)); return p ? {p, why: ivCount().solved ? 'Next problem' : 'Start with'} : null;
}
function ivRows(){
  const q = iv.q.trim().toLowerCase();
  return I150.filter(p=> (iv.topic==='all' || p.topic===iv.topic) && (iv.level==='all' || p.level===iv.level) && (!q || p.title.toLowerCase().includes(q) || p.story.toLowerCase().includes(q)));
}
function ivRender(){
  if(iv.testOpen || ivTest()) return ivTestHome();
  const c = ivCount(), nx = ivNext(), rows = ivRows();
  const byTopic = I150_TOPICS.map(t=> ({t, ps: rows.filter(p=> p.topic===t.id)})).filter(g=> g.ps.length);
  return `<div class="ix-list">
    <div class="ds-prog"><div class="ds-prog-t"><b class="tnum">${c.solved}</b> of ${c.all} solved<span>· Python answers run for real in your browser</span></div><div class="ds-bar"><i style="width:${Math.round(100*c.solved/c.all)}%"></i></div>
      ${nx ? `<button type="button" class="btn-ink ds-cont" data-iv="${nx.p.id}">${esc(nx.why)}: ${esc(nx.p.title)} ${DS_ICON.next}</button>` : ''}</div>
    <section class="ix-test-cta"><div><b>Interview test</b><span>Two or three problems against the clock, with hints and solutions locked. You get a report at the end.</span></div><button type="button" class="btn" id="ix-test">${DS_ICON.code}Start a test</button></section>
    <div class="ix-filters">
      <div class="ix-topics" role="radiogroup" aria-label="Topic"><button type="button" role="radio" data-top="all" aria-checked="${iv.topic==='all'}">All <span class="tnum">${I150.length}</span></button>${I150_TOPICS.map(t=>{ const s = I150.filter(p=> p.topic===t.id && ivSolved(p.id)).length;
        return `<button type="button" role="radio" data-top="${t.id}" aria-checked="${iv.topic===t.id}">${esc(t.title)} <span class="tnum">${s ? s + '/' : ''}${t.count}</span></button>`; }).join('')}</div>
      <div class="ix-frow"><label class="ds-search">${DS_ICON.search}<input type="search" id="ix-q" placeholder="Find a problem" value="${esc(iv.q)}" autocomplete="off"></label>
        <div class="seg" role="radiogroup" aria-label="Level">${['all', 'Easy', 'Medium', 'Hard'].map(l=> `<button type="button" role="radio" data-lev="${l}" aria-checked="${iv.level===l}">${l==='all' ? 'All levels' : l}</button>`).join('')}</div></div>
    </div>
    ${rows.length ? byTopic.map(g=> `<section class="ix-group"><h2>${esc(g.t.title)}<span class="tnum">${g.ps.filter(p=> ivSolved(p.id)).length}/${g.ps.length}</span></h2><ol class="ix-rows">${g.ps.map(p=>
      `<li><button type="button" data-iv="${p.id}">${ivDot(p.id)}<span class="ix-n tnum">${p.n}</span><span class="ix-t">${esc(p.title)}</span>${p.kind==='design' ? '<span class="ix-tag">design</span>' : ''}${ivLevel(p.level)}</button></li>`).join('')}</ol></section>`).join('')
      : '<p class="ds-note">No problem matches. Try another word or level.</p>'}</div>`;
}
function ivWire(box){
  box.querySelectorAll('[data-iv]').forEach(b=> b.onclick = ()=> ivOpen(b.dataset.iv));
  box.querySelectorAll('[data-top]').forEach(b=> b.onclick = ()=>{ iv.topic = b.dataset.top; renderDsa(); });
  box.querySelectorAll('[data-lev]').forEach(b=> b.onclick = ()=>{ iv.level = b.dataset.lev; renderDsa(); });
  const qi = box.querySelector('#ix-q'); if(qi) qi.oninput = ()=>{ iv.q = qi.value; const pos = qi.selectionStart; renderDsa(); const n = $('#ix-q'); n.focus(); n.setSelectionRange(pos, pos); };
  const t = box.querySelector('#ix-test'); if(t) t.onclick = ()=>{ iv.testOpen = true; renderDsa(); };
  ivWireTest(box);
}
function ivOpen(id){
  if(!I150_BY[id]) return;
  lrMark('i150', id);
  ds.tab = '150'; iv.id = id; iv.guide = 'problem';
  if(mode!=='dsa') setMode('dsa'); else { renderDsa(); routeSync(); }
  scrollTo(0, 0);
}

/* ---------- one problem ---------- */
const IV_GUIDE = [['problem', 'Problem'], ['stuck', "I'm stuck"], ['solution', 'Solution']];
function ivRenderProblem(){
  const p = I150_BY[iv.id], box = $('#dsa'), list = I150, k = list.indexOf(p), T = ivTest();
  const inTest = T && T.ids.includes(p.id);
  if(inTest) iv.guide = 'problem';
  box.innerHTML = `<div class="ds-lesson ix-page">
    <div class="lr-subbar ds-sub"><button type="button" class="lr-back" id="ix-back">${DS_ICON.back}${inTest ? 'Test overview' : 'Important 150'}</button><span class="lr-crumb">${esc(IV_TOPIC[p.topic].title)} · problem ${p.n} of ${list.length}</span><span class="spacer"></span>
      ${inTest ? `<span class="ix-clock tnum" id="ix-clock" aria-live="off"></span><button type="button" class="btn-ink sm" id="ix-finish">Finish test</button>`
        : `<div class="lr-pn"><button type="button" class="lr-pn-b" id="ix-pp" ${k > 0 ? '' : 'disabled'}>${DS_ICON.prev}<span>Previous</span></button><button type="button" class="lr-pn-b" id="ix-np" ${k < list.length - 1 ? '' : 'disabled'}><span>Next</span>${DS_ICON.next}</button></div>`}</div>
    <div class="ds-desk">
      <div class="ds-guide" id="ds-guide">
        <header class="ds-lh"><p class="ds-lv">${ivLevel(p.level)} ${p.kind==='design' ? '<span class="ix-tag">design</span>' : ''}${ivSolved(p.id) ? `<span class="ix-ok">${DS_ICON.check}Solved</span>` : ''}</p><h1>${esc(p.title)}</h1></header>
        <div class="ds-gpart">
          <div class="ds-gtabs ix-gtabs" role="tablist" aria-label="Problem guide">${IV_GUIDE.map(([c, t])=> `<button type="button" role="tab" id="ix-gt-${c}" class="ds-gtab" data-g="${c}" aria-selected="${c===iv.guide}" aria-controls="ix-gbody" tabindex="${c===iv.guide ? 0 : -1}" ${inTest && c!=='problem' ? 'disabled title="Locked during the test"' : ''}>${t}</button>`).join('')}</div>
          <div class="ds-chbody" id="ix-gbody" role="tabpanel" aria-labelledby="ix-gt-${iv.guide}"></div>
        </div>
      </div>
      <main class="ds-centre ix-centre" id="ds-main" aria-label="Your code, its tests and the live simulation">
        ${iwModes(p)}
        <section class="ix-ed" aria-label="Code editor">
          <div class="ds-ltabs ix-ltabs" role="tablist" aria-label="Language">${[['py', 'Python'], ['java', 'Java']].map(([l, t])=> `<button type="button" role="tab" data-lg="${l}" aria-selected="${iv.lang===l}">${t}</button>`).join('')}<span class="spacer"></span><span class="ed-saved" id="ix-saved" aria-live="polite"></span><button type="button" class="link-btn inline ix-reset" id="ix-reset" title="Put the starting code back">Reset</button></div>
          <div class="ed-body ix-body"><div class="ed-gutter" id="ix-gutter" aria-hidden="true">1</div><textarea id="ix-code" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Your ${iv.lang==='java' ? 'Java' : 'Python'} code"></textarea></div>
          <div class="ed-foot ix-foot" id="ix-foot"></div>
        </section>
        <section class="ix-res" id="ix-res" aria-live="polite"></section>
        <section class="iw-host" id="iw-host" aria-label="Watch the code run" hidden></section>
        <section class="ih-host" id="ih-host" aria-label="Help me understand" hidden></section>
      </main>
    </div></div>`;
  const on = (s, f)=>{ const b = box.querySelector(s); if(b) b.onclick = f; };
  on('#ix-back', ()=>{ iv.id = null; renderDsa(); routeSync(); scrollTo(0, 0); });
  on('#ix-pp', ()=> ivOpen(list[k - 1].id)); on('#ix-np', ()=> ivOpen(list[k + 1].id));
  on('#ix-finish', ()=> ivFinishTest());
  box.querySelectorAll('[data-g]').forEach(b=> b.onclick = ()=>{ iv.guide = b.dataset.g; ivGuide(p); });
  const tabs = [...box.querySelectorAll('[data-g]:not([disabled])')];
  tabs.forEach((t, i)=> t.onkeydown = e=>{ const d = e.key==='ArrowRight' ? 1 : e.key==='ArrowLeft' ? -1 : 0; if(!d) return; e.preventDefault(); const n = tabs[(i + d + tabs.length) % tabs.length]; iv.guide = n.dataset.g; ivGuide(p); box.querySelector('#ix-gt-' + iv.guide).focus(); });
  box.querySelectorAll('[data-lg]').forEach(b=> b.onclick = ()=>{ iv.lang = b.dataset.lg; store.set('lr.i150.lang', iv.lang); ivRenderProblem(); });
  ivGuide(p); ivEditor(p); ivShowRes(p); iwMount(p);
  if(inTest) ivTick();
}
function ivGuide(p){
  const box = $('#dsa'), el = box.querySelector('#ix-gbody');
  box.querySelectorAll('[data-g]').forEach(b=>{ const on = b.dataset.g===iv.guide; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
  el.setAttribute('aria-labelledby', 'ix-gt-' + iv.guide);
  ({problem: ivGProblem, stuck: ivGStuck, solution: ivGSolution})[iv.guide](p, el);
  const g = box.querySelector('#ds-guide'); if(g && !dsNarrow()) g.scrollTop = 0;
}
function ivGProblem(p, el){
  const ex = p.tests.slice(0, 2).map(ivSplit), st = ivP(p.id);
  el.innerHTML = `<div class="ds-read">
    <section class="ds-card ds-q1"><p class="ds-lead">${esc(p.story)}</p>${p.kind==='design' ? `<p class="ix-methods">${p.methods.map(m=> `<code>${esc(m)}</code>`).join(' ')}</p>` : ''}</section>
    ${ex.map(([a, w], i)=> `<section class="ds-card ix-ex"><span class="ds-kick">Example ${i + 1}</span>${ivInputs(p, a)}<div class="ix-io-r out"><span>${p.kind==='design' ? 'returns' : 'answer'}</span><code>${esc(ivJson(w))}</code></div>${i===0 ? `<p class="ix-why">${esc(p.why)}</p>` : ''}</section>`).join('')}
    <section class="ds-card"><span class="ds-kick">Rules</span><ul class="ds-goals">${p.rules.map(r=> `<li>${esc(r)}</li>`).join('')}</ul>${p.cmp && p.cmp!=='exact' ? `<p class="ds-note">${({sorted:'Any order of the answer is accepted.', nested:'Any order is accepted, inside the groups too.', outer:'The groups may come in any order.', float:'Numbers are accepted within 0.00001.', pick:'Where a call may return any one of several values, each of them is accepted.'})[p.cmp]}</p>` : ''}</section>
    ${p.leetcode && !ivTest() ? `<p class="ix-also">The same question is <a href="https://leetcode.com/problems/${encodeURIComponent(p.leetcode)}/" target="_blank" rel="noopener noreferrer">also on LeetCode<span class="sr-only"> (opens in a new tab)</span></a>, in their own words and examples.</p>` : ''}
    <section class="ds-card ix-mine"><span class="ds-kick">Your progress</span><p>${st.solved ? `Solved${st.slang==='py' ? ' in Python' : ''} after ${st.tries || 1} submission${(st.tries || 1)===1 ? '' : 's'}${st.stuck ? `, with ${st.stuck} step${st.stuck===1 ? '' : 's'} of help` : ' without help'}${st.saw ? ' (you had seen the solution)' : ''}.` : st.tries ? `${st.tries} submission${st.tries===1 ? '' : 's'} so far, best ${st.best || 0} of ${p.tests.length} tests.` : 'Not tried yet. Run the examples as often as you like; Submit runs every test.'}</p></section></div>`;
}
/* the "I'm stuck" ladder: one more step of help at a time, solution last */
function ivLadder(p){
  const L = p.lesson && DS_LES[p.lesson];
  return [
    {k:'Hint 1', h: esc(p.hints[0])}, {k:'Hint 2', h: esc(p.hints[1])}, {k:'Hint 3', h: esc(p.hints[2])},
    {k:'The pattern', h: `<b>${esc(p.pattern)}</b>${L ? `<button type="button" class="link-btn inline ds-watch" data-les="${L.id}">${DS_ICON.play}Watch it in the lesson “${esc(L.title)}”</button>` : ''}`},
    {k:'The approach most people try first', h: esc(p.natural)},
    {k:'The idea', h: `${esc(p.idea)}<ol class="ds-derive">${p.steps.map(s=> `<li>${esc(s)}</li>`).join('')}</ol>`},
  ];
}
function ivGStuck(p, el){
  const steps = ivLadder(p), n = Math.min(ivP(p.id).stuck || 0, steps.length);
  el.innerHTML = `<div class="ds-read">
    <p class="ds-note">Take one step of help at a time and go back to your code after each. Your progress notes how many steps you used.</p>
    <ol class="ix-ladder">${steps.map((s, i)=> i < n ? `<li class="ds-card on"><span class="ds-kick">${i + 1}. ${s.k}</span><p>${s.h}</p></li>` : `<li class="ix-lock"><span class="tnum">${i + 1}</span>${s.k}</li>`).join('')}</ol>
    ${n < steps.length ? `<button type="button" class="btn-ink sm" id="ix-more">Show ${n ? 'the next step' : 'the first hint'}</button>` : `<button type="button" class="btn sm" data-g2="solution">See the full solution ${DS_ICON.next}</button>`}</div>`;
  const m = el.querySelector('#ix-more'); if(m) m.onclick = ()=>{ ivSave(p.id, s=>{ s.stuck = Math.min(steps.length, (s.stuck || 0) + 1); }); ivGStuck(p, el); const last = el.querySelectorAll('.ix-ladder .on'); if(last.length) last[last.length - 1].scrollIntoView({block:'nearest'}); const b = el.querySelector('#ix-more, [data-g2]'); if(b) b.focus({preventScroll:true}); };
  el.querySelectorAll('[data-les]').forEach(b=> b.onclick = ()=>{ if(p.sim) ds.sim = p.sim; const sim = p.sim; dsOpen(b.dataset.les, 'problem'); if(sim) ds.sim = sim; });
  el.querySelectorAll('[data-g2]').forEach(b=> b.onclick = ()=>{ iv.guide = b.dataset.g2; ivGuide(p); });
}
function ivGSolution(p, el){
  const st = ivP(p.id), open = st.solved || st.saw || (st.stuck || 0) >= ivLadder(p).length;
  if(!open){
    el.innerHTML = `<div class="ds-read"><section class="ds-card"><span class="ds-kick">Solution</span><p>The solution opens once you solve the problem or climb the whole “I'm stuck” ladder. Seeing it now is fine too; your progress will say you did.</p>
      <div class="ds-links"><button type="button" class="btn sm" data-g2="stuck">Get a hint instead</button><button type="button" class="btn sm" id="ix-saw">Show the solution anyway</button></div></section></div>`;
    el.querySelector('#ix-saw').onclick = ()=>{ ivSave(p.id, s=>{ s.saw = 1; }); ivGSolution(p, el); };
    el.querySelector('[data-g2]').onclick = ()=>{ iv.guide = 'stuck'; ivGuide(p); };
    return;
  }
  const lg = iv.solLang || 'py';
  el.innerHTML = `<div class="ds-read">
    <section class="ds-card"><span class="ds-kick">The approach most people try first</span><p>${esc(p.natural)}</p></section>
    <section class="ds-card ds-q1"><span class="ds-kick">The idea · ${esc(p.pattern)}</span><p>${esc(p.idea)}</p><ol class="ds-derive">${p.steps.map(s=> `<li>${esc(s)}</li>`).join('')}</ol>
      <p class="ds-space"><b>Time</b> <code>${esc(p.time)}</code> · <b>Space</b> <code>${esc(p.space)}</code></p></section>
    <section class="ds-card ix-solc"><div class="ds-ltabs" role="tablist" aria-label="Solution language">${[['py', 'Python'], ['java', 'Java']].map(([l, t])=> `<button type="button" role="tab" data-sl="${l}" aria-selected="${lg===l}">${t}</button>`).join('')}</div>${ivPre(lg==='py' ? p.py : p.java, lg)}</section>
    <section class="ds-card"><span class="ds-kick">Common mistakes</span><ul class="ds-goals">${p.mistakes.map(m=> `<li>${esc(m)}</li>`).join('')}</ul>
      ${p.lesson && DS_LES[p.lesson] ? `<button type="button" class="link-btn inline ds-watch" data-les="${p.lesson}">${DS_ICON.play}Watch the pattern in “${esc(DS_LES[p.lesson].title)}”</button>` : ''}</section></div>`;
  el.querySelectorAll('[data-sl]').forEach(b=> b.onclick = ()=>{ iv.solLang = b.dataset.sl; ivGSolution(p, el); });
  el.querySelectorAll('[data-les]').forEach(b=> b.onclick = ()=>{ const sim = p.sim; dsOpen(b.dataset.les, 'problem'); if(sim){ ds.sim = sim; renderDsa(); } });
}

/* ---------- the editor and the results ---------- */
let ivSavedT = 0;
function ivEditor(p){
  const ta = $('#ix-code'), gut = $('#ix-gutter'), lg = iv.lang;
  ta.value = ivCode(p, lg);
  const gutter = ()=>{ gut.textContent = Array.from({length: ta.value.split('\n').length}, (_, i)=> i + 1).join('\n'); };
  gutter();
  ta.oninput = ()=>{ gutter(); store.set(ivDraftKey(p.id, lg), ta.value); if(!ivP(p.id).code) ivSave(p.id, s=>{ s.code = 1; });
    const el = $('#ix-saved'); clearTimeout(ivSavedT); el.textContent = 'Saving…'; ivSavedT = setTimeout(()=>{ el.textContent = 'Saved'; ivSavedT = setTimeout(()=>{ el.textContent = ''; }, 1500); }, 300); };
  ta.onscroll = ()=>{ gut.scrollTop = ta.scrollTop; };
  ta.onkeydown = e=>{
    if(e.key==='Tab' && !e.shiftKey){ e.preventDefault(); ta.setRangeText('    ', ta.selectionStart, ta.selectionEnd, 'end'); ta.oninput(); }
    else if(e.key==='Enter' && (e.ctrlKey || e.metaKey)){ e.preventDefault(); if(lg==='py') ivRun(p, e.shiftKey); }
    else if(e.key==='Enter'){ /* keep the indent of the line */ const s = ta.selectionStart, line = ta.value.slice(ta.value.lastIndexOf('\n', s - 1) + 1, s), ind = (line.match(/^\s*/) || [''])[0] + (/[:{]\s*$/.test(line) ? '    ' : '');
      e.preventDefault(); ta.setRangeText('\n' + ind, s, ta.selectionEnd, 'end'); ta.oninput(); }
  };
  $('#ix-reset').onclick = ()=>{ ta.value = lg==='java' ? p.start_java : p.start_py; store.set(ivDraftKey(p.id, lg), ta.value); gutter(); ta.focus(); };
  const foot = $('#ix-foot');
  if(lg==='py') foot.innerHTML = `<button type="button" class="btn" id="ix-run" title="Run the examples (Ctrl+Enter)">Run examples</button><button type="button" class="btn-ink" id="ix-sub" title="Run every test (Ctrl+Shift+Enter)">Submit</button><span class="spacer"></span><span class="ed-note">${p.tests.length} tests · checks answers, not speed</span>`;
  else foot.innerHTML = `<p class="ix-java">Java answers cannot run in the browser yet, so this editor keeps your Java code without judging it. Run it with <code>javac</code> on your computer, or check the same idea in Python here. The reference solution is under Solution.</p><button type="button" class="btn sm" id="ix-copy">Copy code</button>`;
  const r = $('#ix-run'), s = $('#ix-sub'), c = $('#ix-copy');
  if(r) r.onclick = ()=> ivRun(p, false);
  if(s) s.onclick = ()=> ivRun(p, true);
  if(c) c.onclick = ()=>{ const done = ()=>{ c.textContent = 'Copied'; setTimeout(()=>{ c.textContent = 'Copy code'; }, 1500); };
    if(navigator.clipboard) navigator.clipboard.writeText(ta.value).then(done, ()=>{ ta.select(); }); else ta.select(); };
}
async function ivRun(p, all){
  if(iv.busy) return;
  const code = $('#ix-code').value, tests = all ? p.tests : p.tests.slice(0, IV_EXAMPLES);
  iv.busy = true; iv.res[p.id] = {all, tests: tests.length, results:[], loading: !ivJ.w, running:true};
  ivShowRes(p); ivButtons(true);
  let out;
  try{ out = await ivJudge(p, code, tests, r=>{ const R = iv.res[p.id]; if(R){ R.loading = false; R.results.push(r); ivShowRes(p); } }); }
  catch(e){ out = {fail: e.message, results:[]}; }
  iv.busy = false; ivButtons(false);
  const R = iv.res[p.id] = {all, tests: tests.length, results: out.results || [], load: out.load, line: out.line, limit: out.limit, fail: out.fail};
  const passed = R.results.filter(x=> x.ok).length, ok = !R.load && !R.fail && R.limit==null && passed===tests.length;
  if(all && !R.fail){
    ivSave(p.id, s=>{ s.tries = (s.tries || 0) + 1; s.best = Math.max(s.best || 0, passed); if(ok && !s.solved){ s.solved = Date.now(); s.slang = 'py'; } });
    ivTestRecord(p, passed, ok);
  }
  R.solved = all && ok;
  ivShowRes(p);
  if(R.solved){ const h = $('#ds-guide .ds-lv'); if(h && !h.querySelector('.ix-ok')) h.insertAdjacentHTML('beforeend', `<span class="ix-ok">${DS_ICON.check}Solved</span>`); }
}
function ivButtons(busy){ ['#ix-run', '#ix-sub'].forEach(s=>{ const b = $(s); if(b) b.disabled = busy; }); }
function ivShowRes(p){
  const el = $('#ix-res'); if(!el) return;
  const R = iv.res[p.id];
  if(!R){ el.innerHTML = `<p class="ix-idle">${iv.lang==='py' ? 'Results appear here. <b>Run examples</b> checks the first ' + Math.min(IV_EXAMPLES, p.tests.length) + ' tests; <b>Submit</b> checks all ' + p.tests.length + '.' : 'Switch to Python to run your answer against the tests.'}</p>`; return; }
  const passed = R.results.filter(x=> x.ok).length;
  let head;
  if(R.running) head = R.loading ? `<span class="ix-spin" aria-hidden="true"></span>Starting Python in your browser. The first run downloads about 12 MB, then it stays ready.` : `<span class="ix-spin" aria-hidden="true"></span>Running test ${R.results.length + 1} of ${R.tests}…`;
  else if(R.fail) head = `<span class="bad">Could not run.</span> ${esc(R.fail)}`;
  else if(R.load) head = `<span class="bad">Your code did not load.</span> ${esc(R.load)}`;
  else if(R.limit!=null) head = `<span class="bad">Stopped.</span> Test ${R.limit + 1} ran for more than ${IV_LIMIT/1000} seconds, so it was stopped. Is there a loop that never ends?`;
  else head = R.solved ? `<span class="good">Accepted.</span> All ${R.tests} tests pass.` : passed===R.tests ? `<span class="good">All ${R.tests} examples pass.</span> Submit to run every test.` : `<span class="bad">${passed} of ${R.tests} ${R.all ? 'tests' : 'examples'} pass.</span>`;
  const rows = R.results.map(r=>{ const [a] = ivSplit(p.tests[r.i]);
    return `<details class="ix-t ${r.ok ? 'ok' : 'no'}" ${!r.ok && R.results.findIndex(x=> !x.ok)===R.results.indexOf(r) ? 'open' : ''}><summary><span class="ix-mark" aria-hidden="true">${r.ok ? '✓' : '✗'}</span>Test ${r.i + 1}<span class="sr-only">${r.ok ? ' passed' : ' failed'}</span><span class="spacer"></span><span class="tnum">${r.ms} ms</span></summary>
      <div class="ix-io">${ivInputs(p, a)}<div class="ix-io-r"><span>expected</span><code>${esc(r.expect)}</code></div>${r.err ? `<div class="ix-io-r bad"><span>error</span><code>${esc(r.err)}${r.line ? ` (line ${r.line})` : ''}</code></div>` : `<div class="ix-io-r ${r.ok ? '' : 'bad'}"><span>yours</span><code>${esc(r.got)}</code></div>`}${r.out ? `<div class="ix-io-r"><span>printed</span><pre>${esc(r.out)}</pre></div>` : ''}</div><button type="button" class="link-btn inline ix-wt" data-wt="${r.i}">${DS_ICON.play}Watch your code run this test</button></details>`; }).join('');
  el.innerHTML = `<div class="ix-rh${R.solved ? ' win' : ''}"><p>${head}</p>${R.solved && !ivTest() ? `<button type="button" class="btn sm" data-g3="solution">Compare with the solution</button>` : ''}</div>${rows}${R.load && R.line ? `<p class="ds-note">The error is on line ${R.line} of your code.</p>` : ''}`;
  const b = el.querySelector('[data-g3]'); if(b) b.onclick = ()=>{ iv.guide = 'solution'; ivGuide(p); };
  el.querySelectorAll('[data-wt]').forEach(x=> x.onclick = ()=> iwWatchTest(p, +x.dataset.wt));
  if(R.load && R.line){ const ta = $('#ix-code'); if(ta){ const lines = ta.value.split('\n'), at = lines.slice(0, R.line - 1).join('\n').length + (R.line > 1 ? 1 : 0); ta.setSelectionRange(at, at + (lines[R.line - 1] || '').length); } }
}

/* ---------- interview test mode ---------- */
const ivTest = ()=>{ try{ const t = JSON.parse(store.get('lr.i150.test') || 'null'); return t && !t.over ? t : null; }catch(e){ return null; } };
function ivTestSave(t){ store.set('lr.i150.test', JSON.stringify(t)); }
function ivTestHome(){
  const T = ivTest();
  if(T) return `<section class="ix-test"><h2>Interview test in progress</h2><p class="ix-clock-big tnum" id="ix-clock"></p><ol class="ix-rows">${T.ids.map((id, i)=>{ const r = T.res[id] || {};
    return `<li><button type="button" data-iv="${id}">${r.ok ? `<span class="ds-st done">${DS_ICON.check}</span>` : r.best ? '<span class="ds-st started"></span>' : '<span class="ds-st"></span>'}<span class="ix-n tnum">${i + 1}</span><span class="ix-t">${esc(I150_BY[id].title)}</span>${ivLevel(I150_BY[id].level)}</button></li>`; }).join('')}</ol>
    <div class="ds-links"><button type="button" class="btn-ink" id="ix-finish2">Finish and see the report</button></div></section>`;
  const hist = (()=>{ try{ return JSON.parse(store.get('lr.i150.tests') || '[]'); }catch(e){ return []; } })();
  return `<section class="ix-test"><button type="button" class="link-btn inline" id="ix-tback">${DS_ICON.back}All problems</button><h2>Interview test</h2>
    <p>You get problems you have not solved yet, a clock, and Python tests. Hints and solutions are locked until the end, like in an interview. When time is up, the report shows what you solved and how long each took.</p>
    <div class="ix-plans">${[[2, 45, 'Two problems, 45 minutes', 'One Easy or Medium, one Medium'], [3, 60, 'Three problems, 60 minutes', 'Easy, Medium and Medium or Hard']].map(([n, m, t, s])=> `<button type="button" class="ds-card ix-plan" data-tn="${n}" data-tm="${m}"><b>${t}</b><span>${s}</span></button>`).join('')}</div>
    ${hist.length ? `<h3>Your past tests</h3><ol class="ix-hist">${hist.slice(-8).reverse().map(h=> `<li><span>${new Date(h.at).toLocaleDateString()}</span><span>${h.solved} of ${h.n} solved</span><span class="tnum">${Math.round(h.used/60000)} of ${h.mins} min</span></li>`).join('')}</ol>` : ''}</section>`;
}
function ivWireTest(box){
  const b = box.querySelector('#ix-tback'); if(b) b.onclick = ()=>{ iv.testOpen = false; renderDsa(); };
  box.querySelectorAll('[data-tn]').forEach(x=> x.onclick = ()=> ivStartTest(+x.dataset.tn, +x.dataset.tm));
  const f = box.querySelector('#ix-finish2'); if(f) f.onclick = ()=> ivFinishTest();
  if(ivTest()) ivTick();
}
function ivPick(levels, not){
  const pool = I150.filter(p=> levels.includes(p.level) && !not.includes(p.id) && p.kind!=='design');
  const fresh = pool.filter(p=> !ivSolved(p.id)), from = fresh.length ? fresh : pool;
  return from[Math.floor(Math.random()*from.length)].id;
}
function ivStartTest(n, mins){
  const ids = [];
  const plan = n===2 ? [['Easy', 'Medium'], ['Medium']] : [['Easy'], ['Medium'], ['Medium', 'Hard']];
  plan.forEach(l=> ids.push(ivPick(l, ids)));
  const t = {at: Date.now(), end: Date.now() + mins*60000, mins, ids, res:{}};
  ivTestSave(t); iv.testOpen = true; ivOpen(ids[0]);
}
function ivTestRecord(p, passed, ok){
  const t = ivTest(); if(!t || !t.ids.includes(p.id)) return;
  const r = t.res[p.id] = t.res[p.id] || {best:0, tries:0};
  r.tries++; r.best = Math.max(r.best, passed); r.of = p.tests.length; if(ok && !r.ok){ r.ok = 1; r.ms = Date.now() - t.at; }
  ivTestSave(t);
}
let ivClockT = 0;
function ivTick(){
  clearTimeout(ivClockT);
  const t = ivTest(), el = $('#ix-clock'); if(!t || !el) return;
  const left = t.end - Date.now();
  if(left <= 0){ ivFinishTest(true); return; }
  const m = Math.floor(left/60000), s = Math.floor(left/1000) % 60;
  el.textContent = `${m}:${String(s).padStart(2, '0')} left`; el.classList.toggle('low', left < 5*60000);
  ivClockT = setTimeout(ivTick, 1000);
}
function ivFinishTest(timeUp){
  const t = ivTest(); if(!t) return;
  clearTimeout(ivClockT);
  t.over = Date.now(); ivTestSave(t);
  const solved = t.ids.filter(id=> t.res[id] && t.res[id].ok).length;
  let hist = []; try{ hist = JSON.parse(store.get('lr.i150.tests') || '[]'); }catch(e){}
  hist.push({at:t.at, n:t.ids.length, solved, used: Math.min(t.end, t.over) - t.at, mins:t.mins, ids:t.ids}); store.set('lr.i150.tests', JSON.stringify(hist.slice(-50)));
  ds.tab = '150'; iv.id = null; iv.testOpen = true; renderDsa(); routeSync(); scrollTo(0, 0);
  const box = $('.ds-body'); if(!box) return;
  box.innerHTML = `<section class="ix-test ix-report"><h2>${timeUp ? 'Time is up' : 'Test finished'}: ${solved} of ${t.ids.length} solved</h2>
    <p>Used ${Math.round((Math.min(t.end, t.over) - t.at)/60000)} of ${t.mins} minutes. Hints and solutions are open again.</p>
    <ol class="ix-rows">${t.ids.map((id, i)=>{ const r = t.res[id] || {}, p = I150_BY[id];
      return `<li><button type="button" data-iv="${id}">${r.ok ? `<span class="ds-st done">${DS_ICON.check}</span>` : '<span class="ds-st"></span>'}<span class="ix-n tnum">${i + 1}</span><span class="ix-t">${esc(p.title)}<small>${r.ok ? `Solved at ${Math.round(r.ms/60000)} min, ${r.tries} submission${r.tries===1 ? '' : 's'}` : r.tries ? `Best ${r.best} of ${r.of} tests, ${r.tries} submission${r.tries===1 ? '' : 's'}` : 'Not submitted'}</small></span>${ivLevel(p.level)}</button></li>`; }).join('')}</ol>
    <p class="ds-note">Open a problem to read its solution and compare. Practising the ones you missed, then taking another test in a few days, is the fastest way to improve.</p>
    <div class="ds-links"><button type="button" class="btn" id="ix-tback">${DS_ICON.back}All problems</button><button type="button" class="btn-ink" id="ix-again">Take another test</button></div></section>`;
  box.querySelectorAll('[data-iv]').forEach(b=> b.onclick = ()=>{ iv.testOpen = false; ivOpen(b.dataset.iv); });
  box.querySelector('#ix-tback').onclick = ()=>{ iv.testOpen = false; renderDsa(); };
  box.querySelector('#ix-again').onclick = ()=>{ iv.testOpen = true; renderDsa(); };
}

/* search, and the public handle used by the tests */
{ const s = PAGES.dsa.search; PAGES.dsa.search = add=>{ s(add); add('Important 150', 'DSA · interview problems', ()=> dsGo('150')); I150.forEach(p=> add(p.title, 'Important 150 · ' + IV_TOPIC[p.topic].title + ' · ' + p.level, ()=> ivOpen(p.id))); }; }
window.LR_I150 = { problems: I150, topics: I150_TOPICS, state: iv, open: ivOpen, judge: ivJudge, solved: ivSolved };
