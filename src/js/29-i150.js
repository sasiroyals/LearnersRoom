/* 29-i150.js: Important 150, the interview problem set inside DSA (#/dsa/150).
   The problems are data (content/dsa/i150/*.toml, as I150) checked by tools/i150.py: every Python and Java reference
   solution passes every test before the site is built. They are grouped by their main idea, Easy to Hard.

   Python answers are judged for real, in the browser: Pyodide (CPython compiled to WebAssembly) runs in a Web Worker
   with the same harness (src/judge/harness.py, as I150_HARNESS) that checks the reference solutions. Each test gets a
   time limit; an answer that runs past it, or that the learner stops, ends the worker, and the result says so. The
   tests check answers, not speed, and they ship with the page, so they are not hidden. Java answers run on our Java
   runner (infra/java-runner) for logged-in learners, once the accounts stack switches it on ("java": "on" in
   config/accounts.json); until then the page says Java is not run.

   A problem page has four modes (see "one problem" below). Progress lives in localStorage (lr.i150.<id>, drafts in
   lr.i150.code.<id>.<lang>). */
import { $, esc, lrEmit, lrMark, lrOn, store } from './00-core.js';
import { PAGES, mode, setMode } from './00d-modes.js';
import { dsHl } from './00e-ui.js';
import { tnAskAbout } from './00f-late.js';
import { dsDone, ivP, ivSolved } from './07d-meta.js';
import { Auth, openAuth } from './10-auth.js';
import { routeSync } from './16-router.js';
import { DS_ICON, dsNarrow } from './20k-kit.js';
import { DS_EXT, DS_LES, ds, dsGo, dsModOf, dsOpen, renderDsa } from './27-dsa.js';
import { iw, iwCost, iwPanel } from './29a-i150-watch.js';
import { ih, ihCompare, ihKill } from './29b-i150-help.js';
import { I150, I150_HARNESS, I150_TAGS, I150_TOPICS } from './gen/i150.js';
export const I150_BY = {}; I150.forEach((p, i)=>{ p.n = i + 1; I150_BY[p.id] = p; });
export const IV_TOPIC = {}; I150_TOPICS.forEach(t=> IV_TOPIC[t.id] = t);
/* Problems retired on 2026-12-07 (twice: when the set moved to the problems interviews ask most, then when 15 were
   swapped for other well-known ones so the set is our own selection), each with the problem that took its place. Saved study plans and an unfinished interview test are moved to the new problem once; progress
   on a retired problem stays stored but is no longer shown, because the new problem is a different question.
   Never reuse a retired id for another problem. */
export const I150_RETIRED = {'running-total':'last-word-length', 'squeeze-runs':'one-of-each', 'smallest-missing':'all-selections', 'triangle-row':'cheapest-way-down', 'next-arrangement':'find-in-text', 'squares-sorted':'many-trades', 'swap-vowels':'zeros-to-back', 'closest-three':'best-ring-stretch', 'best-k-days':'flip-k-zeros', 'repaint-k':'fewest-pins', 'scrambled-inside':'digit-square-chain', 'stretches-summing-to':'keep-the-loners', 'fewest-cancellations':'sort-the-chain', 'rooms-needed':'most-frequent-k', 'queue-of-two-stacks':'copy-with-random', 'biggest-poster':'bracket-sums', 'expand-repeats':'loop-in-chain', 'middle-link':'keep-the-loners', 'dedupe-sorted-chain':'sort-the-chain', 'weave-ends':'link-each-level', 'widest-path':'level-averages', 'shared-ancestor':'closest-common-ancestor', 'unbeaten-nodes':'flatten-to-a-chain', 'paint-bucket':'copy-the-graph', 'shortest-clear-path':'spreading-mould', 'extra-cable':'closest-pair-in-bst', 'cheap-flights':'evenly-balanced', 'mirror-pieces':'longest-mirror-stretch', 'mountain-top':'find-a-peak', 'slowest-reading-speed':'search-sorted-grid', 'letter-blocks':'weave-two-strings', 'coin-mixes':'k-trades', 'number-messages':'largest-solid-square', 'even-split':'the-one-not-in-three', 'grow-the-capital':'most-frequent-k', 'smallest-pair-sums':'smash-stones', 'even-lines':'zeros-to-back', 'quad-tree-grid':'evenly-balanced', 'ladders-and-slides':'spreading-mould', 'gene-edits':'signal-delay', 'exchange-rates':'friend-groups', 'all-words-in-a-row':'flip-k-zeros', 'most-on-one-line':'missing-ticket', 'and-of-a-range':'count-the-ones', 'zeros-at-the-end':'three-colour-sort', 'impact-score':'warmer-day', 'zigzag-rows':'flip-the-chain', 'pick-a-member':'all-selections', 'fair-stickers':'shared-thread'};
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
/* Pyodide is served from our own site (owner's choice, Phase 2 B4): the npm package pyodide@0.29.5's runtime files, byte
   for byte (tools/sri.py checks every copy against npm). The worker is a blob, so it needs the full address. */
export const IV_PYO = new URL('assets/vendor/pyodide-0.29.5/', location.href).href;
/* pyodide.js runs only if it matches the npm package pyodide@0.29.5 (LR-SEC-003, tools/sri.py). A worker cannot give
   importScripts an integrity value, so the worker fetches the file, checks its SHA-384 itself, and only then runs it.
   Pyodide then loads its own WebAssembly and standard library from the same versioned folder on our site. */
export const IV_PYO_SRI = 'sha384-VR47TfKeAmT7vMej7bwOVg0tHTQLLGMSIpsXtFMCZG5OpKZSIXoSLtGY//qHcxc6';
export const IV_LIMIT = 5000;           // milliseconds one test may run before it is stopped
export const IV_EXAMPLES = 3;           // "Run" checks the first tests; "Submit" checks them all
export const iv = { id:null, topic:'all', level:'all', q:'', guide:'problem', lang: store.get('lr.i150.lang')==='java' ? 'java' : 'py', res:{}, busy:false, testOpen:false };

export function ivSave(id, f){ const p = ivP(id); f(p); p.last = Date.now(); store.set('lr.i150.' + id, JSON.stringify(p)); }
export const ivDraftKey = (id, lg)=> 'lr.i150.code.' + id + '.' + lg;
export const ivCode = (p, lg)=>{ const d = store.get(ivDraftKey(p.id, lg)); return d!=null ? d : lg==='java' ? p.start_java : p.start_py; };

/* ---------- the judge: Pyodide in a worker ---------- */
export function ivWorkerMain(){
  let py = null, H = null;
  self.onmessage = async e=>{
    const m = e.data;
    if(m.type==='init'){
      try{
        const body = await (await fetch(m.base + 'pyodide.js', {mode:'cors', credentials:'omit'})).arrayBuffer();
        const got = 'sha384-' + btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.digest('SHA-384', body))));
        if(got !== m.sri) throw new Error('the downloaded Python runner is not the expected file, so it was not run');
        importScripts(URL.createObjectURL(new Blob([body], {type:'text/javascript'})));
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
export const ivJ = { w:null, ready:null, seq:0, version:'' };
export function ivWorker(){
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
    w.postMessage({type:'init', base:IV_PYO, sri:IV_PYO_SRI, harness:I150_HARNESS});
  });
  return ivJ.ready;
}
export function ivKill(){ if(ivJ.w) ivJ.w.terminate(); ivJ.w = null; ivJ.ready = null; }
/* the Stop button: end the running job at once. The worker is thrown away (Python cannot be interrupted from outside),
   so the next run starts a fresh one; the download is cached by the browser. */
export function ivStop(){ if(ivJ.cancel) ivJ.cancel(); }
/* run code against tests; onOne(result) after each test. Resolves {results, load?, line?, limit?} */
/* one job at a time: a run, a recording and a count never share the worker, so one time limit cannot stop another's job */
export let ivChain = Promise.resolve();
export function ivSerial(f){ const r = ivChain.then(f, f); ivChain = r.catch(()=>{}); return r; }
export function ivJudge(p, code, tests, onOne){ return ivSerial(()=> ivJudge1(p, code, tests, onOne)); }
export async function ivJudge1(p, code, tests, onOne){
  const w = await ivWorker(), id = ++ivJ.seq;
  return new Promise(ok=>{
    const got = [];
    let timer = 0;
    const arm = ()=>{ clearTimeout(timer); timer = setTimeout(()=>{ w.onmessage = null; ivJ.cancel = null; ivKill(); ok({results:got, limit:got.length}); }, IV_LIMIT); };
    ivJ.cancel = ()=>{ clearTimeout(timer); w.onmessage = null; ivJ.cancel = null; ivKill(); ok({results:got, cancelled:true}); };
    w.onmessage = e=>{ const m = e.data; if(m.id!==id) return;
      if(m.type==='one'){ got.push(m.r); if(onOne) onOne(m.r); arm(); }
      else if(m.type==='done'){ clearTimeout(timer); w.onmessage = null; ivJ.cancel = null; ok(m.out); } };
    arm();
    w.postMessage({type:'run', id, code, spec: JSON.stringify(p.spec), tests: JSON.stringify(tests)});
  });
}

/* record a run line by line (trace) or count the work on every test (measure); see harness.py. Resolves the
   harness's answer, or {limit:true} when the code ran past the time limit and the worker had to be stopped. */
export function ivAsk(msg, ms){ return ivSerial(()=> ivAsk1(msg, ms)); }
export async function ivAsk1(msg, ms){
  const w = await ivWorker(), id = ++ivJ.seq;
  return new Promise(ok=>{
    const timer = setTimeout(()=>{ w.onmessage = null; ivJ.cancel = null; ivKill(); ok({limit:true}); }, ms);
    ivJ.cancel = ()=>{ clearTimeout(timer); w.onmessage = null; ivJ.cancel = null; ivKill(); ok({cancelled:true}); };
    w.onmessage = e=>{ const m = e.data; if(m.id!==id || m.type!=='done') return; clearTimeout(timer); w.onmessage = null; ivJ.cancel = null; ok(m.out); };
    w.postMessage(Object.assign({id}, msg));
  });
}

/* ---------- formatting ---------- */
export function ivSplit(t){ const i = t.lastIndexOf(' -> '); return i < 0 ? [JSON.parse(t), undefined] : [JSON.parse(t.slice(0, i)), JSON.parse(t.slice(i + 4))]; }
/* {"any":[3,7]} in an expected answer (a call that may return any of them) reads "3 or 7" */
export const ivJson = v => JSON.stringify(v).replace(/\{"any":\[([^[\]{}]*)\]\}/g, (m, a)=> a.split(',').join(' or ')).replace(/,(?=\S)/g, ', ');
export function ivInputs(p, args){
  if(p.kind==='design') return `<div class="ix-io-r"><span>calls</span><code>${esc(args[0].map((m, i)=> m + '(' + args[1][i].map(ivJson).join(', ') + ')').join(', '))}</code></div>`;
  return args.map((a, i)=> `<div class="ix-io-r"><span>${esc(p.params[i] || 'arg' + i)}</span><code>${esc(ivJson(a))}</code></div>`).join('');
}
export function ivLevel(l){ return `<span class="ix-lv ${l.toLowerCase()}">${l}</span>`; }
export function ivStatus(id){ const p = ivP(id); return p.solved ? 'done' : p.tries || p.code ? 'started' : 'new'; }
export function ivDot(id){ const s = ivStatus(id); return s==='done' ? `<span class="ds-st done" aria-label="Solved">${DS_ICON.check}</span>` : s==='started' ? '<span class="ds-st started" aria-label="Attempted"></span>' : '<span class="ds-st" aria-label="Not started"></span>'; }
export function ivPre(code, lg){ return `<pre class="al-code ix-sol">${code.replace(/\n$/, '').split('\n').map((t, j)=> `<div class="ln"><span class="n">${j + 1}</span><span>${dsHl(t, lg) || ' '}</span></div>`).join('')}</pre>`; }

/* ---------- the list ---------- */
export function ivCount(){ return {solved: I150.filter(p=> ivSolved(p.id)).length, all: I150.length}; }
export function ivNext(){
  const last = I150.map(p=> [p, ivP(p.id).last || 0]).filter(x=> x[1] && !ivSolved(x[0].id)).sort((a, b)=> b[1] - a[1])[0];
  if(last) return {p:last[0], why:'Continue'};
  const p = I150.find(x=> !ivSolved(x.id)); return p ? {p, why: ivCount().solved ? 'Next problem' : 'Start with'} : null;
}
export function ivRows(){
  const q = iv.q.trim().toLowerCase();
  return I150.filter(p=> (iv.topic==='all' || p.topic===iv.topic) && (iv.level==='all' || p.level===iv.level) && (!q || p.title.toLowerCase().includes(q) || (p.former || '').toLowerCase().includes(q) || p.story.toLowerCase().includes(q)));
}
export function ivRender(){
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
export function ivWire(box){
  box.querySelectorAll('[data-iv]').forEach(b=> b.onclick = ()=> ivOpen(b.dataset.iv, ivTest() ? 'solve' : undefined));
  box.querySelectorAll('[data-top]').forEach(b=> b.onclick = ()=>{ iv.topic = b.dataset.top; renderDsa(); });
  box.querySelectorAll('[data-lev]').forEach(b=> b.onclick = ()=>{ iv.level = b.dataset.lev; renderDsa(); });
  const qi = box.querySelector('#ix-q'); if(qi) qi.oninput = ()=>{ iv.q = qi.value; const pos = qi.selectionStart; renderDsa(); const n = $('#ix-q'); n.focus(); n.setSelectionRange(pos, pos); };
  const t = box.querySelector('#ix-test'); if(t) t.onclick = ()=>{ iv.testOpen = true; renderDsa(); };
  ivWireTest(box);
}
/* ---------- one problem: four modes ----------
   Problem   the statement, examples, rules, ideas and the lessons to watch first. Nothing about the answer.
   Solve     the editor (Python 3 judged in the browser; Java on the server runner when it is switched on), your own
             input, Run, Submit, results, and debugging help when a test fails.
   Visualize My Code   the learner's own code, run for real and traced line by line (29a-i150-watch.js). Never ours.
   Understand Optimal  our solution: the idea first, then the steps, one large live run, the code and the cost.
             The brute force is a closed section to read, not a second simulation. Comparing your code with ours
             only happens when you ask for it.
   The left panel (statement, examples, hints) folds away; the right panel of the player (code, variables, counts)
   folds away too, and the player goes full screen. */
export const IV_MODES = [['problem', 'Problem', 'learn', 'Problem'], ['solve', 'Solve', 'code', 'Solve'], ['mine', 'Visualize My Code', 'play', 'Visualize'], ['optimal', 'Understand Optimal', 'check', 'Optimal']];
export const IV_ROUTE = {problem:'', solve:'solve', mine:'visualize', optimal:'optimal'};
export const IV_OPT = [['idea', 'Intuition'], ['algo', 'Algorithm'], ['watch', 'Watch it run'], ['code', 'Code'], ['cost', 'Complexity']];
iv.mode = 'problem'; iv.opt = 'idea';
iv.left = store.get('lr.i150.left') ? store.get('lr.i150.left')!=='hide' : !dsNarrow();   // on a phone the problem panel starts folded
export const ivTagT = t => I150_TAGS[t] || t;
export const ivCanSee = p => !ivTest() && (ivP(p.id).solved || ivP(p.id).saw || (ivP(p.id).stuck || 0) >= ivLadder(p).length);
export const ivInTest = p => { const T = ivTest(); return !!(T && T.ids.includes(p.id)); };
/* the learner's code in the editor if it is on screen, else the saved draft */
export const ivMine = (p, lg='py')=> $('#ix-code') && iv.lang===lg ? $('#ix-code').value : ivCode(p, lg);
export const ivUntouched = (p, lg='py')=> ivMine(p, lg).trim()===(lg==='java' ? p.start_java : p.start_py).trim();

export function ivOpen(id, m){
  if(!I150_BY[id]) return;
  lrMark('i150', id);
  ds.tab = '150'; iv.id = id;
  iv.mode = IV_ROUTE.hasOwnProperty(m) ? m : ivStatus(id)==='new' ? 'problem' : 'solve';
  iv.opt = 'idea'; iv.compare = false;
  if(mode!=='dsa') setMode('dsa'); else { renderDsa(); routeSync(); }
  scrollTo(0, 0);
}
export function ivSetMode(m){
  if(!IV_ROUTE.hasOwnProperty(m) || iv.mode===m) return;
  const p = I150_BY[iv.id]; if(!p) return;
  if(m==='optimal' && ivInTest(p)) return;
  iv.mode = m;
  if(iv.P){ iv.P.kill(); iv.P = null; }
  ivRenderProblem(); routeSync();
  const t = $('#ix-mt-' + m); if(t) t.focus({preventScroll:true});
}

export function ivRenderProblem(){ const r = ivDrawProblem(); lrEmit('i150:problem'); return r; }
export function ivDrawProblem(){
  const p = I150_BY[iv.id], box = $('#dsa'), list = I150, k = list.indexOf(p), inTest = ivInTest(p);
  if(inTest && iv.mode==='optimal') iv.mode = 'solve';
  if(iw.P){ iw.P.kill(); iw.P = null; }
  ihKill(); ih.tok++;
  const m = iv.mode, read = m==='problem';
  box.innerHTML = `<div class="ds-lesson ix-page ix-m-${m}${!read && iv.left ? '' : ' ix-noleft'}">
    <div class="lr-subbar ds-sub"><button type="button" class="lr-back" id="ix-back">${DS_ICON.back}${inTest ? 'Test overview' : 'Important 150'}</button><span class="lr-crumb">${esc(IV_TOPIC[p.topic].title)} · ${p.n} of ${list.length}</span><span class="spacer"></span>
      ${inTest ? `<span class="ix-clock tnum" id="ix-clock" aria-live="off"></span><button type="button" class="btn-ink sm" id="ix-finish">Finish test</button>`
        : `<div class="lr-pn"><button type="button" class="lr-pn-b" id="ix-pp" ${k > 0 ? '' : 'disabled'}>${DS_ICON.prev}<span>Previous</span></button><button type="button" class="lr-pn-b" id="ix-np" ${k < list.length - 1 ? '' : 'disabled'}><span>Next</span>${DS_ICON.next}</button></div>`}</div>
    <div class="ix-bar">
      <button type="button" class="ds-tb ix-lefttog" id="ix-lefttog" aria-pressed="${iv.left}" aria-controls="ds-guide" title="Show or hide the problem panel" ${read ? 'hidden' : ''}>${DS_ICON.side}<span>Problem panel</span></button>
      <div class="ix-modes" role="tablist" aria-label="Learning mode">${IV_MODES.map(([c, t, ic, sh], i)=> `<button type="button" role="tab" id="ix-mt-${c}" data-mode="${c}" aria-selected="${c===m}" aria-controls="ds-main" tabindex="${c===m ? 0 : -1}" ${inTest && c==='optimal' ? 'disabled title="Locked during the test"' : ''}><span class="ix-mn tnum" aria-hidden="true">${i + 1}</span>${DS_ICON[ic]}<span class="ix-ml">${t}</span><span class="ix-ms" aria-hidden="true">${sh}</span></button>`).join('')}</div>
    </div>
    <div class="ds-desk ix-desk">
      <aside class="ds-guide ix-left" id="ds-guide" aria-label="The problem and hints" ${read || !iv.left ? 'hidden' : ''}></aside>
      <main class="ds-centre ix-centre" id="ds-main" role="tabpanel" aria-labelledby="ix-mt-${m}"></main>
    </div></div>`;
  const on = (s, f)=>{ const b = box.querySelector(s); if(b) b.onclick = f; };
  on('#ix-back', ()=>{ iv.id = null; renderDsa(); routeSync(); scrollTo(0, 0); });
  on('#ix-pp', ()=> ivOpen(list[k - 1].id)); on('#ix-np', ()=> ivOpen(list[k + 1].id));
  on('#ix-finish', ()=> ivFinishTest());
  on('#ix-lefttog', ()=> ivToggleLeft());
  const tabs = [...box.querySelectorAll('[data-mode]:not([disabled])')];
  tabs.forEach((t, i)=>{ t.onclick = ()=> ivSetMode(t.dataset.mode);
    t.onkeydown = e=>{ const d = e.key==='ArrowRight' ? 1 : e.key==='ArrowLeft' ? -1 : 0; if(!d) return; e.preventDefault(); ivSetMode(tabs[(i + d + tabs.length) % tabs.length].dataset.mode); }; });
  if(!read) ivLeft(p);
  const main = box.querySelector('#ds-main');
  ({problem: ivMProblem, solve: ivMSolve, mine: ivMMine, optimal: ivMOptimal})[m](p, main);
  if(inTest) ivTick();
}
export function ivToggleLeft(force){
  iv.left = force==null ? !iv.left : !!force; store.set('lr.i150.left', iv.left ? 'show' : 'hide');
  const page = $('#dsa .ix-page'), g = $('#ds-guide'), b = $('#ix-lefttog');
  if(!page || !g) return;
  page.classList.toggle('ix-noleft', !iv.left); g.hidden = !iv.left; if(b) b.setAttribute('aria-pressed', iv.left);
  if(iv.left && !g.innerHTML) ivLeft(I150_BY[iv.id]);
}

/* ---------- the left panel: the problem in short, and hints one at a time ---------- */
export function ivLeft(p){
  const el = $('#ds-guide'); if(!el) return;
  const ex = p.tests.slice(0, 2).map(ivSplit), inTest = ivInTest(p);
  el.innerHTML = `<header class="ds-lh"><p class="ds-lv">${ivLevel(p.level)}${ivSolved(p.id) ? `<span class="ix-ok">${DS_ICON.check}Solved</span>` : ''}</p><h1>${esc(p.title)}</h1></header>
    <div class="ds-read ix-lread">
      <p class="ix-story">${esc(p.story)}</p>${p.kind==='design' ? `<p class="ix-methods">${p.methods.map(x=> `<code>${esc(x)}</code>`).join(' ')}</p>` : ''}
      ${ex.map(([a, w], i)=> `<div class="ix-ex ix-exs"><span class="ds-kick">Example ${i + 1}</span>${ivInputs(p, a)}<div class="ix-io-r out"><span>${p.kind==='design' ? 'returns' : 'answer'}</span><code>${esc(ivJson(w))}</code></div></div>`).join('')}
      <details class="ix-rules"><summary>Rules</summary><ul class="ds-goals">${p.rules.map(r=> `<li>${esc(r)}</li>`).join('')}</ul></details>
      <section class="ix-hints" aria-label="Hints"><h2 class="ds-kick">Hints</h2><div id="ix-ladder"></div></section>
      <button type="button" class="link-btn inline ix-more-p" id="ix-full">Read the whole problem ${DS_ICON.next}</button>
    </div>`;
  el.querySelector('#ix-full').onclick = ()=> ivSetMode('problem');
  if(inTest) el.querySelector('#ix-ladder').innerHTML = '<p class="ds-note">Hints are locked during the test.</p>';
  else ivHints(p, el.querySelector('#ix-ladder'));
}
/* the "I'm stuck" ladder: one more step of help at a time; the solution is the last step, in Understand Optimal.
   ivRungs is the one ladder: the problem page shows it as HTML (ivLadder) and Tony reads the same rungs as text, and
   both move the same counter (ivP(id).stuck), so "Hint 2 of 6" means the same thing in both places (LR2-FUNC-004). */
export function ivRungs(p){
  const L = p.lesson && DS_LES[p.lesson];
  return [
    {k:'Hint 1', t:p.hints[0]}, {k:'Hint 2', t:p.hints[1]}, {k:'Hint 3', t:p.hints[2]},
    {k:'The pattern', t:p.pattern, les:L || null},
    {k:'The approach most people try first', t:p.natural},
    {k:'The idea', t:p.idea, steps:p.steps},
  ].filter(r=> r.t);
}
export function ivLadder(p){
  return ivRungs(p).map(r=> ({k:r.k, h: r.les ? `<b>${esc(r.t)}</b><button type="button" class="link-btn inline ds-watch" data-les="${r.les.id}">${DS_ICON.play}Watch it in the lesson “${esc(r.les.title)}”</button>`
    : r.steps ? `${esc(r.t)}<ol class="ds-derive">${r.steps.map(s=> `<li>${esc(s)}</li>`).join('')}</ol>` : esc(r.t)}));
}
export function ivHints(p, el){
  const steps = ivLadder(p), n = Math.min(ivP(p.id).stuck || 0, steps.length);
  el.innerHTML = `${n ? `<ol class="ix-ladder">${steps.slice(0, n).map((s, i)=> `<li class="on"><span class="ds-kick">${i + 1}. ${s.k}</span><p>${s.h}</p></li>`).join('')}</ol>` : `<p class="ds-note">${steps.length} hints, from a small nudge to the whole idea. Take one at a time and go back to your code after each.</p>`}
    ${n < steps.length ? `<button type="button" class="btn sm" id="ix-more">Show hint ${n + 1} of ${steps.length}</button>` : `<button type="button" class="btn sm" id="ix-toopt">See the full solution ${DS_ICON.next}</button>`}`;
  const mb = el.querySelector('#ix-more'); if(mb) mb.onclick = ()=>{ ivSave(p.id, s=>{ s.stuck = Math.min(steps.length, (s.stuck || 0) + 1); }); ivHints(p, el); const on = el.querySelectorAll('.on'); if(on.length) on[on.length - 1].scrollIntoView({block:'nearest'}); const b = el.querySelector('#ix-more, #ix-toopt'); if(b) b.focus({preventScroll:true}); };
  const ob = el.querySelector('#ix-toopt'); if(ob) ob.onclick = ()=>{ iv.opt = 'idea'; ivSetMode('optimal'); };
  el.querySelectorAll('[data-les]').forEach(b=> b.onclick = ()=> ivLesson(p, b.dataset.les));
}
export function ivLesson(p, id){ const sim = id===p.lesson ? p.sim : null; dsOpen(id, 'problem'); if(sim){ ds.sim = sim; renderDsa(); } }

/* ---------- 1. Problem ---------- */
export function ivMProblem(p, el){
  const ex = p.tests.slice(0, 2).map(ivSplit), st = ivP(p.id), learn = (p.learn || []).filter(id=> DS_LES[id]), inTest = ivInTest(p);
  el.innerHTML = `<article class="ix-doc">
    <header class="ix-doch"><p class="ds-lv">${ivLevel(p.level)}<span class="ix-con">${esc(IV_TOPIC[p.topic].title)}</span>${ivSolved(p.id) ? `<span class="ix-ok">${DS_ICON.check}Solved</span>` : ''}</p><h1>${esc(p.title)}</h1></header>
    <p class="ds-lead ix-story">${esc(p.story)}</p>${p.kind==='design' ? `<p class="ix-methods">${p.methods.map(x=> `<code>${esc(x)}</code>`).join(' ')}</p>` : ''}
    <div class="ix-exg">${ex.map(([a, w], i)=> `<section class="ds-card ix-ex"><span class="ds-kick">Example ${i + 1}</span>${ivInputs(p, a)}<div class="ix-io-r out"><span>${p.kind==='design' ? 'returns' : 'answer'}</span><code>${esc(ivJson(w))}</code></div>${i===0 ? `<p class="ix-why">${esc(p.why)}</p>` : ''}</section>`).join('')}</div>
    <div class="ix-meta">
      <section><h2 class="ds-kick">Rules</h2><ul class="ds-goals">${p.rules.map(r=> `<li>${esc(r)}</li>`).join('')}</ul>${p.cmp && p.cmp!=='exact' ? `<p class="ds-note">${({sorted:'Any order of the answer is accepted.', nested:'Any order is accepted, inside the groups too.', outer:'The groups may come in any order.', float:'Numbers are accepted within 0.00001.', pick:'Where a call may return any one of several values, each of them is accepted.'})[p.cmp]}</p>` : ''}</section>
      <section><h2 class="ds-kick">Ideas it uses</h2><p class="ix-tags"><span class="ix-tag ix-tagm">${esc(IV_TOPIC[p.topic].title)}</span>${(p.tags || []).map(t=> `<span class="ix-tag">${esc(ivTagT(t))}</span>`).join('')}</p></section>
    </div>
    ${learn.length && !inTest ? `<section class="ix-learn"><h2 class="ds-kick">Watch these lessons first</h2><div class="ix-lgrid">${learn.map(id=>{ const L = DS_LES[id], md = dsModOf(id);
      return `<button type="button" class="ds-card ix-lcard" data-les="${id}">${dsDone(id) ? `<span class="ds-st done" aria-label="Watched">${DS_ICON.check}</span>` : `<span class="ix-lplay" aria-hidden="true">${DS_ICON.play}</span>`}<span><b>${esc(L.title)}</b><small>${md ? esc(md.title) : 'DSA lesson'}${dsDone(id) ? ' · watched' : ''}</small></span></button>`; }).join('')}</div></section>` : ''}
    <section class="ix-start"><p>${st.solved ? `Solved${st.slang==='py' ? ' in Python' : st.slang==='java' ? ' in Java' : ''} after ${st.tries || 1} submission${(st.tries || 1)===1 ? '' : 's'}${st.stuck ? `, with ${st.stuck} hint${st.stuck===1 ? '' : 's'}` : ' without hints'}${st.saw ? ' (you had seen the solution)' : ''}.` : st.tries ? `${st.tries} submission${st.tries===1 ? '' : 's'} so far, best ${st.best || 0} of ${p.tests.length} tests.` : 'Try it yourself first. Then watch your own code run, and only after that look at our solution.'}</p>
      <button type="button" class="btn-ink" id="ix-go">${st.tries || st.code ? 'Back to my code' : 'Start solving'} ${DS_ICON.next}</button></section>
    ${p.leetcode && !inTest ? `<p class="ix-also">Also on LeetCode as <a href="https://leetcode.com/problems/${encodeURIComponent(p.leetcode)}/" target="_blank" rel="noopener noreferrer">${esc(p.title)}<span class="sr-only"> (opens in a new tab)</span></a>. Learners Room is independent and not affiliated with LeetCode; the wording, examples, tests and solutions here are our own.</p>` : ''}
  </article>`;
  el.querySelector('#ix-go').onclick = ()=> ivSetMode('solve');
  el.querySelectorAll('[data-les]').forEach(b=> b.onclick = ()=> ivLesson(p, b.dataset.les));
}

/* ---------- 2. Solve ---------- */
export let ivSavedT = 0;
export function ivMSolve(p, el){
  const fields = p.kind==='design' ? [['calls', 'Calls'], ['args', 'Arguments']] : p.params.map(n=> [n, n]);
  const [a0] = ivSplit(p.tests[0]), v0 = p.kind==='design' ? [a0[0], a0[1]] : a0, own = iv.own && iv.own.id===p.id ? iv.own : null;
  el.innerHTML = `<section class="ix-ed" aria-label="Code editor">
      <div class="ds-ltabs ix-ltabs" role="tablist" aria-label="Language">${[['py', 'Python 3'], ['java', 'Java']].map(([l, t])=> `<button type="button" role="tab" data-lg="${l}" aria-selected="${iv.lang===l}">${t}</button>`).join('')}<span class="spacer"></span><span class="ed-saved" id="ix-saved" aria-live="polite"></span><button type="button" class="link-btn inline ix-reset" id="ix-reset" title="Put the starting code back">Reset</button></div>
      <div class="ed-body ix-body"><div class="ed-gutter" id="ix-gutter" aria-hidden="true">1</div><textarea id="ix-code" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Your ${iv.lang==='java' ? 'Java' : 'Python'} code"></textarea></div>
      <form class="iw-form ix-own" id="ix-own" ${iv.ownOpen ? '' : 'hidden'}><p class="ds-note">Run your code on your own input. Each value is JSON, like <code>[2, 7, 11]</code>, <code>"text"</code> or <code>[[1, 0], [0, 1]]</code>. The expected answer comes from our solution.</p>${fields.map(([k, t], i)=> `<label class="al-f"><span>${esc(t)}</span><input name="${esc(k)}" value="${esc(JSON.stringify(own ? (p.kind==='design' ? own.args[i] : own.args[i]) : v0[i]))}" autocomplete="off" spellcheck="false"></label>`).join('')}
        <div class="al-fbtn"><button type="submit" class="btn sm">Run on this input</button></div><p class="al-err" role="alert" hidden></p></form>
      <div class="ed-foot ix-foot" id="ix-foot"></div>
    </section>
    <section class="ix-res" id="ix-res" aria-live="polite"></section>`;
  el.querySelectorAll('[data-lg]').forEach(b=> b.onclick = ()=>{ iv.lang = b.dataset.lg; store.set('lr.i150.lang', iv.lang); ivMSolve(p, el); });
  ivEditor(p); ivShowRes(p);
  const f = el.querySelector('#ix-own');
  f.onsubmit = e=>{ e.preventDefault(); const args = ivReadForm(p, f); if(args) ivRunOwn(p, args); };
}
/* parse the "your input" form; shows the problem and returns null when a value is not valid */
export function ivReadForm(p, f){
  const err = f.querySelector('.al-err'), got = [];
  err.hidden = true;
  for(const inp of f.querySelectorAll('input')){ try{ got.push(JSON.parse(inp.value)); }catch(x){ err.textContent = `${inp.name} is not valid JSON. Check the brackets, commas and quotes.`; err.hidden = false; inp.focus(); return null; } }
  if(p.kind==='design' && !(Array.isArray(got[0]) && Array.isArray(got[1]) && got[0].length===got[1].length && got[1].every(Array.isArray) && got[0][0]===p.cls)){ err.textContent = `Calls is a list of method names starting with "${p.cls}", and Arguments one list of arguments per call, the same length.`; err.hidden = false; return null; }
  return got;
}
export function ivEditor(p){
  const ta = $('#ix-code'), gut = $('#ix-gutter'), lg = iv.lang;
  ta.value = ivCode(p, lg);
  const gutter = ()=>{ gut.textContent = Array.from({length: ta.value.split('\n').length}, (_, i)=> i + 1).join('\n'); };
  gutter();
  ta.oninput = ()=>{ gutter(); store.set(ivDraftKey(p.id, lg), ta.value); if(!ivP(p.id).code) ivSave(p.id, s=>{ s.code = 1; });
    const el = $('#ix-saved'); clearTimeout(ivSavedT); el.textContent = 'Saving…'; ivSavedT = setTimeout(()=>{ el.textContent = 'Saved'; ivSavedT = setTimeout(()=>{ el.textContent = ''; }, 1500); }, 300); };
  ta.onscroll = ()=>{ gut.scrollTop = ta.scrollTop; };
  ta.onkeydown = e=>{
    if(e.key==='Tab' && !e.shiftKey){ e.preventDefault(); ta.setRangeText('    ', ta.selectionStart, ta.selectionEnd, 'end'); ta.oninput(); }
    else if(e.key==='Enter' && (e.ctrlKey || e.metaKey)){ e.preventDefault(); ivRun(p, e.shiftKey); }
    else if(e.key==='Enter'){ /* keep the indent of the line */ const s = ta.selectionStart, line = ta.value.slice(ta.value.lastIndexOf('\n', s - 1) + 1, s), ind = (line.match(/^\s*/) || [''])[0] + (/[:{]\s*$/.test(line) ? '    ' : '');
      e.preventDefault(); ta.setRangeText('\n' + ind, s, ta.selectionEnd, 'end'); ta.oninput(); }
  };
  $('#ix-reset').onclick = ()=>{ ta.value = lg==='java' ? p.start_java : p.start_py; store.set(ivDraftKey(p.id, lg), ta.value); gutter(); ta.focus(); };
  ivFoot(p);
}
export function ivFoot(p){
  const foot = $('#ix-foot'); if(!foot) return;
  const busy = iv.busy;
  if(iv.lang==='java' && !ivJavaOn()){
    foot.innerHTML = `<p class="ix-java">${esc(ivJavaWhy())}</p>${ivJavaReady() ? '<button type="button" class="btn-ink sm" id="ix-login">Log in to run Java</button>' : ''}<button type="button" class="btn sm" id="ix-copy">Copy code</button>`;
    const c = foot.querySelector('#ix-copy'), ta = $('#ix-code'), li = foot.querySelector('#ix-login');
    c.onclick = ()=>{ const done = ()=>{ c.textContent = 'Copied'; setTimeout(()=>{ c.textContent = 'Copy code'; }, 1500); }; if(navigator.clipboard) navigator.clipboard.writeText(ta.value).then(done, ()=> ta.select()); else ta.select(); };
    if(li) li.onclick = ()=> openAuth('login');
    if(Auth.ready && !ivJavaSeen){ ivJavaSeen = true; Auth.ready.then(()=>{ if(iv.lang==='java' && $('#ix-foot')) ivFoot(p); }); }
    return;
  }
  foot.innerHTML = `${busy ? `<button type="button" class="btn" id="ix-stop" title="Stop the code that is running">${DS_ICON.close}Stop</button>` : `<button type="button" class="btn" id="ix-run" title="Run the examples (Ctrl+Enter)">Run examples</button><button type="button" class="btn-ink" id="ix-sub" title="Run every test (Ctrl+Shift+Enter)">Submit</button>`}
    <button type="button" class="ds-tb" id="ix-owntog" aria-expanded="${!!iv.ownOpen}" aria-controls="ix-own" ${busy ? 'disabled' : ''}>${DS_ICON.edit}<span>Your input</span></button><span class="spacer"></span><span class="ed-note">${p.tests.length} tests · checks answers, not speed</span>`;
  const on = (s, f)=>{ const b = foot.querySelector(s); if(b) b.onclick = f; };
  on('#ix-run', ()=> ivRun(p, false)); on('#ix-sub', ()=> ivRun(p, true)); on('#ix-stop', ()=> ivStop());
  on('#ix-owntog', ()=>{ iv.ownOpen = !iv.ownOpen; const f = $('#ix-own'); f.hidden = !iv.ownOpen; foot.querySelector('#ix-owntog').setAttribute('aria-expanded', iv.ownOpen); if(iv.ownOpen) f.querySelector('input').focus(); });
}
/* Java runs on our Java runner (infra/java-runner), behind the accounts API, for signed-in learners, once the
   accounts stack switches it on ("java": "on" in config/accounts.json). Until then the page says so. */
export let ivJavaSeen = false;
export const ivJavaReady = ()=> typeof Auth!=='undefined' && Auth.java;
export const ivJavaOn = ()=> ivJavaReady() && !!Auth.user;
export const ivJavaWhy = ()=> !ivJavaReady() ? 'Java answers run on our Java runner, which is not switched on for this site yet. Your Java code is saved as you type. Switch to Python 3 to run your answer now; our Java solution is in Understand the solution.'
  : 'Java answers are compiled and run on our Java runner, which needs you to be logged in. Your Java code is saved as you type; Python 3 runs in your browser without logging in.';
export async function ivJudgeLang(p, lg, code, tests, onOne){
  if(lg==='py') return ivJudge(p, code, tests, onOne);
  if(!ivJavaOn()) return {fail: ivJavaWhy(), results:[]};
  return ivJavaJudge(p, code, tests, onOne);
}
/* one request to the runner; Stop (ivStop) resolves {cancelled:true} at once and the answer is ignored */
export function ivJavaCall(op, body){
  return new Promise(ok=>{
    let done = false;
    const end = v=>{ if(done) return; done = true; if(ivJ.cancel===cancel) ivJ.cancel = null; ok(v); };
    const cancel = ()=> end({cancelled:true});
    ivJ.cancel = cancel;
    Auth.javaRun(op, body).then(end, e=> end({fail: e.status===429 || e.status===503 ? 'The Java runner is busy right now. Try again in a moment.' : e.friendly || e.message || 'The Java runner could not be reached.'}));
  });
}
export async function ivJavaJudge(p, code, tests, onOne){
  const T = tests.map(t=> typeof t==='string' ? (([args, expect])=> ({args, expect}))(ivSplit(t)) : t);
  const out = await ivJavaCall('judge', {code, spec: p.spec, tests: T});
  if(out.cancelled || out.fail) return Object.assign({results:[]}, out);
  (out.results || []).forEach(r=>{ if(onOne) onOne(r); });
  return out;
}
export async function ivJavaTrace(p, code, args, expect){
  const R = await ivJavaCall('trace', {code, spec: p.spec, args, expect: expect===undefined ? null : expect});
  return R;
}
export async function ivRun(p, all){
  if(iv.busy) return;
  const lg = iv.lang, code = $('#ix-code').value, tests = all ? p.tests : p.tests.slice(0, IV_EXAMPLES);
  iv.busy = true; iv.res[p.id] = {all, lg, tests: tests.length, results:[], loading: lg==='py' && !ivJ.w, running:true};
  ivShowRes(p); ivFoot(p);
  let out;
  try{ out = await ivJudgeLang(p, lg, code, tests, r=>{ const R = iv.res[p.id]; if(R){ R.loading = false; R.results.push(r); ivShowRes(p); } }); }
  catch(e){ out = {fail: e.message, results:[]}; }
  iv.busy = false; ivFoot(p);
  const R = iv.res[p.id] = {all, lg, code, tests: tests.length, results: out.results || [], load: out.load, line: out.line, limit: out.limit, fail: out.fail, cancelled: out.cancelled};
  const passed = R.results.filter(x=> x.ok).length, ok = !R.load && !R.fail && !R.cancelled && R.limit==null && passed===tests.length;
  if(all && !R.fail && !R.cancelled){
    ivSave(p.id, s=>{ s.tries = (s.tries || 0) + 1; s.best = Math.max(s.best || 0, passed); if(ok && !s.solved){ s.solved = Date.now(); s.slang = lg; } });
    ivTestRecord(p, passed, ok);
  }
  R.solved = all && ok;
  ivShowRes(p);
  if(R.solved && lg==='py' && !ivInTest(p)) ivWaste(p, code);
  else if(R.solved && lg==='java' && !ivInTest(p)){ const el = $('#ix-waste'); if(el) el.innerHTML = '<p class="ds-note">Counting the work on every test is done for Python answers, in your browser. Java answers are checked for the right answer only.</p>'; }
}
/* run the learner's code (and our solution, for the expected answer) on their own input */
export async function ivRunOwn(p, args){
  if(iv.busy) return;
  if(JSON.stringify(args).length > 200000){ iv.res[p.id] = {fail:'That input is too big to run here. Keep it under about 200,000 characters.', results:[], tests:1}; ivShowRes(p); return; }
  iv.own = {id:p.id, args};
  const lg = iv.lang, code = $('#ix-code').value;
  iv.busy = true; iv.res[p.id] = {own:true, lg, tests:1, results:[], loading: !ivJ.w, running:true}; ivShowRes(p); ivFoot(p);
  let want = null, out;
  try{
    const ref = await ivJudge(p, p.py, [{args}]);
    const r0 = ref.results && ref.results[0];
    if(ref.cancelled){ out = {cancelled:true, results:[]}; }
    else if(!r0 || r0.err){ out = {fail: 'This input breaks the problem\'s rules' + (r0 && r0.err ? ` (our solution stops with ${r0.err.replace(/ \(line \d+\)$/, '')})` : '') + '. Check the rules in the problem panel.', results:[]}; }
    else { want = JSON.parse(r0.got); out = await ivJudgeLang(p, lg, code, [{args, expect: want}]); }
  }catch(e){ out = {fail: e.message, results:[]}; }
  iv.busy = false; ivFoot(p);
  iv.res[p.id] = {own:true, args, lg, code, tests:1, results: out.results || [], load: out.load, line: out.line, limit: out.limit, fail: out.fail, cancelled: out.cancelled};
  ivShowRes(p);
}
export function ivShowRes(p){
  const el = $('#ix-res'); if(!el) return;
  const R = iv.res[p.id];
  if(!R){ el.innerHTML = `<p class="ix-idle">${iv.lang==='py' || ivJavaOn() ? `Results appear here. <b>Run examples</b> checks the first ${Math.min(IV_EXAMPLES, p.tests.length)} tests; <b>Submit</b> checks all ${p.tests.length}.` : 'Java answers run on our Java runner, which is not switched on for this site yet. Your Java code is saved as you type; switch to Python 3 to run your answer now.'}${iv.lang==='java' && ivJavaOn() ? ' Java runs on our server, so each run takes a second or two.' : ''}</p>`; return; }
  const passed = R.results.filter(x=> x.ok).length, what = R.own ? 'your input' : R.all ? 'tests' : 'examples';
  let head;
  if(R.running) head = R.loading ? `<span class="ix-spin" aria-hidden="true"></span>Starting Python in your browser. The first run downloads about 12 MB, then it stays ready.` : `<span class="ix-spin" aria-hidden="true"></span>${R.own ? 'Running on your input…' : `Running test ${R.results.length + 1} of ${R.tests}…`}`;
  else if(R.cancelled) head = `<span class="bad">Stopped.</span> You stopped the run${R.results.length ? ` after ${R.results.length} test${R.results.length===1 ? '' : 's'}` : ''}.`;
  else if(R.fail) head = `<span class="bad">Could not run.</span> ${esc(R.fail)}`;
  else if(R.load) head = `<span class="bad">Your code did not load.</span> ${esc(R.load)}`;
  else if(R.limit!=null) head = `<span class="bad">Stopped.</span> ${R.own ? 'Your input' : `Test ${R.limit + 1}`} ran for more than ${IV_LIMIT/1000} seconds, so it was stopped. Is there a loop that never ends?`;
  else if(R.own) head = passed ? `<span class="good">Your code gives the expected answer.</span>` : `<span class="bad">Your code gives a different answer from ours.</span>`;
  else head = R.solved ? `<span class="good">Accepted.</span> All ${R.tests} tests pass.` : passed===R.tests ? `<span class="good">All ${R.tests} examples pass.</span> Submit to run every test.` : `<span class="bad">${passed} of ${R.tests} ${what} pass.</span>`;
  const first = R.results.find(x=> !x.ok);
  const rows = R.results.map(r=>{ const a = R.own ? R.args : ivSplit(p.tests[r.i])[0], isFirst = r===first;
    return `<details class="ix-t ${r.ok ? 'ok' : 'no'}" ${isFirst ? 'open' : ''}><summary><span class="ix-mark" aria-hidden="true">${r.ok ? '✓' : '✗'}</span>${R.own ? 'Your input' : 'Test ' + (r.i + 1)}<span class="sr-only">${r.ok ? ' passed' : ' failed'}</span><span class="spacer"></span><span class="tnum">${r.ms} ms</span></summary>
      <div class="ix-io">${ivInputs(p, a)}<div class="ix-io-r"><span>expected</span><code>${esc(r.expect)}</code></div>${r.err ? `<div class="ix-io-r bad"><span>error</span><code>${esc(r.err)}</code></div>` : `<div class="ix-io-r ${r.ok ? '' : 'bad'}"><span>yours</span><code>${esc(r.got)}</code></div>`}${!r.ok && !r.err ? ivFirstDiff(r) : ''}${r.out ? `<div class="ix-io-r"><span>printed</span><pre>${esc(r.out)}</pre></div>` : ''}</div>
      ${R.lg==='py' || ivJavaOn() ? `<button type="button" class="link-btn inline ix-wt" data-wt="${R.own ? 'own' : r.i}">${DS_ICON.play}Visualize my code on this ${R.own ? 'input' : 'test'}</button>` : ''}</details>`; }).join('');
  const fail = !R.running && !R.solved && !R.cancelled && !(R.own && passed) && (first || R.load || R.limit!=null);
  el.innerHTML = `<div class="ix-rh${R.solved ? ' win' : ''}"><p>${head}</p></div>${rows}${R.load && R.line ? `<p class="ds-note">The error is on line ${R.line} of your code.</p>` : ''}
    ${fail && !ivInTest(p) ? ivDebugBox(p, R, first) : ''}<div id="ix-waste"></div>`;
  el.querySelectorAll('[data-wt]').forEach(x=> x.onclick = ()=> x.dataset.wt==='own' ? ivWatchOn(p, 0, {args:R.args, expect: JSON.parse(R.results[0].expect)}) : ivWatchOn(p, +x.dataset.wt));
  if(fail && !ivInTest(p)) ivWireDebug(p, R, first);
  if(R.load && R.line){ const ta = $('#ix-code'); if(ta){ const lines = ta.value.split('\n'), at = lines.slice(0, R.line - 1).join('\n').length + (R.line > 1 ? 1 : 0); ta.setSelectionRange(at, at + (lines[R.line - 1] || '').length); } }
}
/* where two answers first differ: the first index of a list, or the first letter of a text */
export function ivFirstDiff(r){
  let want, got; try{ want = JSON.parse(r.expect); got = JSON.parse(r.got); }catch(e){ return ''; }
  if(Array.isArray(want) && Array.isArray(got)){
    const n = Math.min(want.length, got.length);
    for(let i = 0; i < n; i++) if(JSON.stringify(want[i])!==JSON.stringify(got[i]) && !(want[i] && want[i].any)) return `<p class="ix-diff">First difference at index ${i}: yours has <code>${esc(ivJson(got[i]))}</code>, expected <code>${esc(ivJson(want[i]))}</code>.</p>`;
    if(want.length!==got.length) return `<p class="ix-diff">Yours has ${got.length} item${got.length===1 ? '' : 's'}; the expected answer has ${want.length}.</p>`;
  }
  if(typeof want==='string' && typeof got==='string'){ let i = 0; while(i < want.length && want[i]===got[i]) i++; return `<p class="ix-diff">The texts first differ at position ${i}.</p>`; }
  return '';
}

/* ---------- when a test fails: debugging hints, one at a time, worked out from the failing input ---------- */
export function ivFacts(p, args){
  const out = [], seen = new Set();
  const look = (v, name)=>{
    if(Array.isArray(v)){
      if(!v.length) out.push(`<code>${esc(name)}</code> is empty.`);
      else if(v.length===1) out.push(`<code>${esc(name)}</code> has just one item.`);
      const flat = v.filter(x=> typeof x==='number' || typeof x==='string');
      if(flat.length===v.length && v.length > 1){
        if(new Set(flat.map(x=> JSON.stringify(x))).size < flat.length) out.push(`<code>${esc(name)}</code> has repeated values.`);
        if(flat.every(x=> x===flat[0])) out.push(`Every value in <code>${esc(name)}</code> is the same.`);
        if(flat.some(x=> typeof x==='number' && x < 0)) out.push(`<code>${esc(name)}</code> has negative numbers.`);
        if(flat.some(x=> x===0)) out.push(`<code>${esc(name)}</code> has a 0 in it.`);
        if(flat.every((x, i)=> !i || flat[i - 1] <= x)) out.push(`<code>${esc(name)}</code> is already sorted.`);
        else if(flat.every((x, i)=> !i || flat[i - 1] >= x)) out.push(`<code>${esc(name)}</code> is sorted from largest to smallest.`);
      }
    } else if(typeof v==='string'){ if(!v.length) out.push(`<code>${esc(name)}</code> is an empty text.`); else if(v.length===1) out.push(`<code>${esc(name)}</code> is a single letter.`); }
    else if(typeof v==='number'){ if(v===0) out.push(`<code>${esc(name)}</code> is 0.`); else if(v < 0) out.push(`<code>${esc(name)}</code> is negative.`); }
    else if(v===null) out.push(`<code>${esc(name)}</code> is empty (None).`);
  };
  if(p.kind!=='design') args.forEach((v, i)=>{ const n = p.params[i] || 'arg' + i; if(!seen.has(n)){ seen.add(n); look(v, n); } });
  return out;
}
export function ivDebugSteps(p, R, r){
  const steps = [];
  if(R.limit!=null) steps.push({k:'Look for a loop that never ends', h:'Find each <code>while</code> loop and ask: what changes on every pass, and does it always move toward the end condition? Visualize My Code shows the first steps, so you can see which variables stop changing.'});
  if(R.load) steps.push({k:'Read the error', h:`${esc(R.load)}. The line number points at where Python gave up; the mistake is often on that line or the one above it.`});
  if(r && r.err) steps.push({k:'Read the error', h:`Your code stopped with <code>${esc(r.err)}</code>. ${/IndexError/.test(r.err) ? 'An index went past the end (or before the start) of a list. Check the first and last values your index takes.' : /KeyError/.test(r.err) ? 'A key was read from a dict before it was put in. Check what happens the first time you see a value.' : /TypeError|AttributeError/.test(r.err) ? 'A value was not the type you expected, often None. Check what your variables hold when the input is small or empty.' : /Recursion/.test(r.err) ? 'The recursion never reaches its base case for this input.' : 'Visualize My Code stops on the line that failed and shows the variables at that moment.'}`});
  if(r){ const args = R.own ? R.args : ivSplit(p.tests[r.i])[0], f = ivFacts(p, args);
    steps.push({k:'What is special about this input?', h: f.length ? `${f.join(' ')} Does your code handle that case? Try it by hand with the smallest input like this one.` : 'Work through this input by hand, writing down each variable after every line, and compare with what your code prints.'}); }
  p.mistakes.forEach((m, i)=> steps.push({k:`A common mistake${p.mistakes.length > 1 ? ` (${i + 1} of ${p.mistakes.length})` : ''}`, h: esc(m) + '. Does your code do this?'}));
  return steps;
}
export function ivDebugBox(p, R, r){
  const steps = ivDebugSteps(p, R, r), n = Math.min(iv.dbg && iv.dbg.id===p.id ? iv.dbg.n : 0, steps.length), ask = ivAskName();
  return `<section class="ds-card ix-dbg" aria-label="Debugging help"><span class="ds-kick">Find the bug</span>
    ${n ? `<ol class="ix-ladder">${steps.slice(0, n).map((s, i)=> `<li class="on"><span class="ds-kick">${i + 1}. ${s.k}</span><p>${s.h}</p></li>`).join('')}</ol>` : '<p>Read the failing test above first. Then take one debugging hint at a time.</p>'}
    <div class="ds-links">${n < steps.length ? `<button type="button" class="btn sm" id="ix-dbg-more">${n ? 'Another debugging hint' : 'Give me a debugging hint'}</button>` : ''}
      ${(R.lg==='py' || ivJavaOn()) && (r || R.limit!=null) ? `<button type="button" class="btn sm" id="ix-dbg-watch">${DS_ICON.play}Visualize my code on this ${R.own ? 'input' : 'test'}</button>` : ''}
      ${ask ? `<button type="button" class="btn sm" id="ix-dbg-ask">${esc(ask)}</button>` : ''}</div></section>`;
}
export function ivWireDebug(p, R, r){
  const el = $('#ix-res'); if(!el) return;
  const mb = el.querySelector('#ix-dbg-more'); if(mb) mb.onclick = ()=>{ iv.dbg = {id:p.id, n: (iv.dbg && iv.dbg.id===p.id ? iv.dbg.n : 0) + 1}; ivShowRes(p); const on = $('#ix-res .ix-dbg .on:last-child'); if(on) on.scrollIntoView({block:'nearest'}); const b = $('#ix-dbg-more') || $('#ix-dbg-watch'); if(b) b.focus({preventScroll:true}); };
  const wb = el.querySelector('#ix-dbg-watch'); if(wb) wb.onclick = ()=> R.own ? ivWatchOn(p, 0, {args:R.args, expect: r ? JSON.parse(r.expect) : null}) : ivWatchOn(p, r ? r.i : (R.limit || 0));
  const ab = el.querySelector('#ix-dbg-ask'); if(ab) ab.onclick = ()=> ivAskAbout(p, R, r);
}
/* Ask Tony, the site's mentor (36-tony.js; the first ask fetches Tony) */
export function ivAskName(){ return 'Ask Tony'; }
export function ivAskAbout(p, R, r, step){
  const ctx = {code: R.code || ivMine(p, R.lg || 'py'), lang: R.lg || 'py', input: r ? (R.own ? JSON.stringify(R.args) : r.args || JSON.stringify(ivSplit(p.tests[r.i])[0])) : '', expected: r ? r.expect || '' : '', actual: r ? (r.got || '') : '', error: (r && r.err) || R.load || (R.limit!=null ? `ran for more than ${IV_LIMIT/1000} seconds and was stopped` : ''), step: step || ''};
  tnAskAbout('i150', p.id, ctx);
}

/* ---------- accepted, but doing extra work: counted, not guessed ---------- */
export async function ivWaste(p, code){
  const el = $('#ix-waste'); if(!el) return;
  el.innerHTML = `<p class="ds-note"><span class="ix-spin" aria-hidden="true"></span>Counting the work your code does on every test…</p>`;
  let A, B;
  try{ A = await LR_I150.help.measure(p, code); B = A.limit || A.load || A.cancelled ? null : await LR_I150.help.measure(p, p.py); }
  catch(e){ el.innerHTML = ''; return; }
  if(!el.isConnected) return;
  if(!A || !B || A.limit || A.load || B.limit || B.load || A.cancelled || B.cancelled){ el.innerHTML = ''; return; }
  const rows = A.rows.map((r, i)=> ({i, n:r.n, a:r.lines, b:B.rows[i].lines})).filter(r=> r.n > 0);
  if(!rows.length){ el.innerHTML = ''; return; }
  const big = rows.reduce((x, y)=> y.n > x.n || (y.n===x.n && y.a > x.a) ? y : x);
  /* how fast each count grows with n across the tests: the slope of log(lines) against log(n), least squares */
  const slope = k=>{ const pts = rows.filter(r=> r.n >= 2 && r[k] > 0); if(new Set(pts.map(r=> r.n)).size < 3) return null;
    const X = pts.map(r=> Math.log(r.n)), Y = pts.map(r=> Math.log(r[k])), mx = X.reduce((a, b)=> a + b)/X.length, my = Y.reduce((a, b)=> a + b)/Y.length;
    const d = X.reduce((a, x)=> a + (x - mx)**2, 0); return d ? X.reduce((a, x, i)=> a + (x - mx)*(Y[i] - my), 0)/d : null; };
  const sa = slope('a'), sb = slope('b'), ratio = big.a/Math.max(1, big.b), grows = sa!=null && sb!=null && sa - sb >= .4;
  if(ratio < 2.5 && !(grows && ratio > 1.3)){ el.innerHTML = `<p class="ds-note ix-eff">Counted on every test: your code ran ${big.a.toLocaleString('en-US')} lines on the largest test and our solution ${big.b.toLocaleString('en-US')}${sa!=null && sb!=null ? `, and both grow at about the same rate as n grows` : ''}.</p>`; return; }
  el.innerHTML = `<section class="ds-card ix-eff"><span class="ds-kick">It passes, but it does extra work</span>
    <p>On test ${big.i + 1} (n = ${big.n.toLocaleString('en-US')}), your code ran <b class="tnum">${big.a.toLocaleString('en-US')}</b> lines and our solution <b class="tnum">${big.b.toLocaleString('en-US')}</b>: about ${ratio >= 10 ? Math.round(ratio) : ratio.toFixed(1)} times as many.${grows ? ` The gap widens as n grows: across the tests your count grew about like n<sup>${sa.toFixed(1)}</sup> and ours like n<sup>${sb.toFixed(1)}</sup>, so on the largest inputs the rules allow, yours would be far slower.` : ''} Both were counted in your browser while the code ran.</p>
    <p class="ds-note" id="ix-busy"></p>
    <div class="ds-links"><button type="button" class="btn sm" id="ix-cmp">Compare my code with the optimal solution</button></div></section>`;
  el.querySelector('#ix-cmp').onclick = ()=> ivCompare(p);
  /* which line of theirs does the work: count it on that test */
  const [args, want] = ivSplit(p.tests[big.i]);
  const R = await LR_I150.watch.trace(p, code, args, want);
  const b = $('#ix-busy'); if(!b || !R || !R.perLine) return;
  const top = Object.entries(R.perLine).sort((x, y)=> y[1] - x[1])[0], line = (code.split('\n')[top[0] - 1] || '').trim();
  b.innerHTML = `The busiest line was line ${top[0]}, <code>${esc(line)}</code>, which ran ${top[1].toLocaleString('en-US')} times on that test. Where is it being repeated, and could you remember something instead?`;
}
/* the side-by-side comparison, only ever opened by the learner */
export function ivWatchOn(p, test, custom){ iw.pid = p.id; iw.test = test || 0; iw.custom = custom || null; iw.form = false; iw.run = null; if(iv.mode==='mine') ivMMine(p, $('#ds-main')); else ivSetMode('mine'); }
export function ivCompare(p){ iv.compare = true; if(iv.mode==='mine') ivMMine(p, $('#ds-main')); else ivSetMode('mine'); }

/* ---------- 3. Visualize My Code ---------- */
export function ivMMine(p, el){
  if(iv.compare){ iv.compare = false;
    el.innerHTML = `<div class="ix-cmph"><button type="button" class="link-btn inline" id="ix-cmpback">${DS_ICON.back}Back to my code only</button><p>Your code and our solution on the same input, each traced line by line. You asked for this comparison; it is never shown on its own.</p></div><section class="ih-host" id="ih-host"></section>`;
    el.querySelector('#ix-cmpback').onclick = ()=> ivMMine(p, el);
    ihCompare(p, el.querySelector('#ih-host'), ivMine(p, 'py'));
    return;
  }
  if(iv.lang==='java' && !ivJavaOn()){
    el.innerHTML = `<section class="ds-card ix-gate"><span class="ds-kick">Visualize My Code · Java</span><p>${ivJavaReady() ? 'Java code is traced on our Java runner, which needs you to be logged in.' : 'Java code is traced on our Java runner, which is not switched on for this site yet, so there is no Java trace to show. Nothing is made up in its place.'}</p><p class="ds-note">Python 3 code is traced right here in your browser.</p><div class="ds-links">${ivJavaReady() ? '<button type="button" class="btn-ink sm" id="ix-login">Log in to run Java</button>' : ''}<button type="button" class="btn sm" id="ix-topy">Switch to Python 3</button></div></section>`;
    el.querySelector('#ix-topy').onclick = ()=>{ iv.lang = 'py'; store.set('lr.i150.lang', 'py'); ivMMine(p, el); };
    const li = el.querySelector('#ix-login'); if(li) li.onclick = ()=> openAuth('login');
    return;
  }
  if(ivUntouched(p, iv.lang)){
    el.innerHTML = `<section class="ds-card ix-gate"><span class="ds-kick">Visualize My Code</span><p>Write your answer in Solve first. Then come back here to watch your own code run, line by line, with every variable, pointer and call it makes.</p><div class="ds-links"><button type="button" class="btn-ink sm" id="ix-tosolve">Go to Solve ${DS_ICON.next}</button></div></section>`;
    el.querySelector('#ix-tosolve').onclick = ()=> ivSetMode('solve');
    return;
  }
  el.innerHTML = `<section class="iw-host" id="iw-host" aria-label="Your code, running"></section>`;
  iwPanel(p, el.querySelector('#iw-host'), 'mine');
}

/* ---------- 4. Understand Optimal ---------- */
export function ivMOptimal(p, el){
  if(!ivCanSee(p)){
    el.innerHTML = `<section class="ds-card ix-gate"><span class="ds-kick">Understand Optimal</span><p>This shows our solution: the idea behind it, a live run, the code and what it costs. It opens by itself once you solve the problem or use every hint.</p><p class="ds-note">Not ready? The hints in the problem panel give one step at a time. Looking now is fine too; your progress will note it.</p>
      <div class="ds-links"><button type="button" class="btn sm" id="ix-hint">Get a hint instead</button><button type="button" class="btn-ink sm" id="ix-saw">Show me the solution</button></div></section>`;
    el.querySelector('#ix-saw').onclick = ()=>{ ivSave(p.id, s=>{ s.saw = 1; }); ivMOptimal(p, el); };
    el.querySelector('#ix-hint').onclick = ()=>{ ivSetMode('solve'); ivToggleLeft(true); const h = $('#ix-ladder'); if(h) h.scrollIntoView({block:'nearest'}); const b = $('#ix-more'); if(b) b.focus(); };
    return;
  }
  const k = IV_OPT.findIndex(x=> x[0]===iv.opt), nx = IV_OPT[k + 1];
  el.innerHTML = `<nav class="ix-steps" aria-label="Understand the optimal solution">${IV_OPT.map(([c, t], i)=> `<button type="button" data-o="${c}" aria-current="${c===iv.opt ? 'step' : 'false'}" class="${i < k ? 'done' : ''}"><span class="tnum">${i + 1}</span>${t}</button>`).join('')}</nav>
    <div class="ix-opt" id="ix-opt"></div>
    ${nx ? `<div class="ix-optnext"><button type="button" class="btn-ink" id="ix-onext">Next: ${nx[1]} ${DS_ICON.next}</button></div>` : ''}`;
  el.querySelectorAll('[data-o]').forEach(b=> b.onclick = ()=>{ iv.opt = b.dataset.o; ivMOptimal(p, el); const t = el.querySelector(`[data-o="${iv.opt}"]`); if(t) t.focus({preventScroll:true}); });
  const nb = el.querySelector('#ix-onext'); if(nb) nb.onclick = ()=>{ iv.opt = nx[0]; ivMOptimal(p, el); el.scrollIntoView({block:'start'}); };
  const box = el.querySelector('#ix-opt'), H = p.help || {}, li = xs => `<ol class="ds-derive">${xs.map(x=> `<li>${esc(x)}</li>`).join('')}</ol>`;
  if(iv.opt==='idea') box.innerHTML = `<section class="ix-idea"><span class="ds-kick">The idea · ${esc(p.pattern)}</span><p class="ix-big">${esc(p.idea)}</p>
      <p class="ds-note">Why not the first thing most people try? ${esc(p.natural)}</p></section>`;
  else if(iv.opt==='algo') box.innerHTML = `<section class="ds-card"><span class="ds-kick">The algorithm, step by step</span><ol class="ix-algo">${p.steps.map(s=> `<li>${esc(s)}</li>`).join('')}</ol></section>
      <section class="ds-card"><span class="ds-kick">Common mistakes</span><ul class="ds-goals">${p.mistakes.map(m=> `<li>${esc(m)}</li>`).join('')}</ul>${p.lesson && DS_LES[p.lesson] ? `<button type="button" class="link-btn inline ds-watch" data-les="${p.lesson}">${DS_ICON.play}Watch the pattern in “${esc(DS_LES[p.lesson].title)}”</button>` : ''}</section>`;
  else if(iv.opt==='watch'){ box.innerHTML = `<section class="iw-host" id="iw-host" aria-label="Our solution, running"></section>`; iwPanel(p, box.querySelector('#iw-host'), 'ref'); }
  else if(iv.opt==='code'){ const lg = iv.solLang || 'py';
    box.innerHTML = `<section class="ds-card ix-solc"><div class="ds-ltabs" role="tablist" aria-label="Solution language">${[['py', 'Python 3'], ['java', 'Java']].map(([l, t])=> `<button type="button" role="tab" data-sl="${l}" aria-selected="${lg===l}">${t}</button>`).join('')}</div>${ivPre(lg==='py' ? p.py : p.java, lg)}</section>
      <p class="ds-note">Both versions pass every test, checked on every change to the site. The live run in Watch it run is the Python version.</p>`;
    box.querySelectorAll('[data-sl]').forEach(b=> b.onclick = ()=>{ iv.solLang = b.dataset.sl; ivMOptimal(p, el); }); }
  else if(iv.opt==='cost'){
    box.innerHTML = `<section class="ds-card"><span class="ds-kick">Time: <code>${esc(p.time)}</code></span>${H.time_why ? li(H.time_why) : ''}<span class="ds-kick ih-k2">Space: <code>${esc(p.space)}</code></span>${H.space_why ? li(H.space_why) : ''}</section>
      <section class="ds-card iw-cost" id="iw-cost" aria-label="How the work grows"></section>
      ${H.brute ? `<details class="ds-card ix-brute"><summary><span class="ds-kick">The slower first idea (brute force) · <code>${esc(H.brute_time)}</code></span></summary><p>${esc(p.natural)}</p><p>${esc(H.limit)}</p>${ivPre(H.brute, 'py')}</details>` : ''}`;
    iwCost(p, box.querySelector('#iw-cost'), p.py, null, 'ref');
  }
  box.querySelectorAll('[data-les]').forEach(b=> b.onclick = ()=> ivLesson(p, b.dataset.les));
}

/* ---------- interview test mode ---------- */
export const ivTest = ()=>{ try{ const t = JSON.parse(store.get('lr.i150.test') || 'null'); return t && !t.over ? t : null; }catch(e){ return null; } };
export function ivTestSave(t){ store.set('lr.i150.test', JSON.stringify(t)); }
export function ivTestHome(){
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
export function ivWireTest(box){
  const b = box.querySelector('#ix-tback'); if(b) b.onclick = ()=>{ iv.testOpen = false; renderDsa(); };
  box.querySelectorAll('[data-tn]').forEach(x=> x.onclick = ()=> ivStartTest(+x.dataset.tn, +x.dataset.tm));
  const f = box.querySelector('#ix-finish2'); if(f) f.onclick = ()=> ivFinishTest();
  if(ivTest()) ivTick();
}
export function ivPick(levels, not){
  const pool = I150.filter(p=> levels.includes(p.level) && !not.includes(p.id) && p.kind!=='design');
  const fresh = pool.filter(p=> !ivSolved(p.id)), from = fresh.length ? fresh : pool;
  return from[Math.floor(Math.random()*from.length)].id;
}
export function ivStartTest(n, mins){
  const ids = [];
  const plan = n===2 ? [['Easy', 'Medium'], ['Medium']] : [['Easy'], ['Medium'], ['Medium', 'Hard']];
  plan.forEach(l=> ids.push(ivPick(l, ids)));
  const t = {at: Date.now(), end: Date.now() + mins*60000, mins, ids, res:{}};
  ivTestSave(t); iv.testOpen = true; ivOpen(ids[0], 'solve');
}
export function ivTestRecord(p, passed, ok){
  const t = ivTest(); if(!t || !t.ids.includes(p.id)) return;
  const r = t.res[p.id] = t.res[p.id] || {best:0, tries:0};
  r.tries++; r.best = Math.max(r.best, passed); r.of = p.tests.length; if(ok && !r.ok){ r.ok = 1; r.ms = Date.now() - t.at; }
  ivTestSave(t);
}
export let ivClockT = 0;
export function ivTick(){
  clearTimeout(ivClockT);
  const t = ivTest(), el = $('#ix-clock'); if(!t || !el) return;
  const left = t.end - Date.now();
  if(left <= 0){ ivFinishTest(true); return; }
  const m = Math.floor(left/60000), s = Math.floor(left/1000) % 60;
  el.textContent = `${m}:${String(s).padStart(2, '0')} left`; el.classList.toggle('low', left < 5*60000);
  ivClockT = setTimeout(ivTick, 1000);
}
export function ivFinishTest(timeUp){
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

/* ---------- "Ask Tony" on Important 150 problem pages (not during a timed test) ---------- */
lrOn('i150:problem', ()=>{
    const p = I150_BY[iv.id], bar = document.querySelector('#dsa .ix-page .lr-subbar');
    if(!p || !bar || (ivTest() && ivTest().ids.includes(p.id))) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'lr-pn-b cx-askbtn'; b.id = 'cx-ask-p';
    b.innerHTML = '<span class="sig" aria-hidden="true"></span><span>Ask Tony</span>'; b.title = 'Ask Tony about this problem, with your code and its test runs';
    b.onclick = ()=> tnAskAbout('i150', p.id);
    const pn = bar.querySelector('.lr-pn'); if(pn) bar.insertBefore(b, pn); else bar.appendChild(b);
});

/* the Important 150 tab of the DSA page (27-dsa.js renderDsa, PAGES.dsa) */
DS_EXT.i150 = {
  problem(){ if(!(iv.id && I150_BY[iv.id])) return false; ivRenderProblem(); return true; },
  render: ()=> ivRender(),
  wire: box=> ivWire(box),
  route: ()=> iv.id ? '/' + iv.id + (IV_ROUTE[iv.mode] ? '/' + IV_ROUTE[iv.mode] : '') : '',
  /* false when that problem in that mode is already on screen */
  open(pid, pm){
    const id = pid && I150_BY[pid] ? pid : null, m = Object.keys(IV_ROUTE).find(k=> IV_ROUTE[k]===(pm || '')) || 'problem';
    if(id && iv.id===id && iv.mode===m && $('#dsa .ix-page')) return false;
    iv.mode = m; iv.id = id; return true;
  },
};
/* search, and the public handle used by the tests */
{ const s = PAGES.dsa.search; PAGES.dsa.search = add=>{ s(add); add('Important 150', 'DSA · interview problems', ()=> dsGo('150')); I150.forEach(p=> add(p.title, 'Important 150 · ' + IV_TOPIC[p.topic].title + ' · ' + p.level, ()=> ivOpen(p.id))); }; }
window.LR_I150 = Object.assign(window.LR_I150 || {}, { problems: I150, topics: I150_TOPICS, state: iv, open: ivOpen, judge: ivJudge, solved: ivSolved, rungs: ivRungs });
