/* 04r-runframe.js: learners' Python runs in a sandboxed frame, never in the page (Phase 2B, the Python sandbox gate).

   The frame (assets/run/frame.<hash>.html, build.py run_files) is <iframe sandbox="allow-scripts"> without
   allow-same-origin, so it has an opaque origin: no cookies, no storage, no IndexedDB, no access to this page, its
   profile or its other learners. Its own content policy gives it no network (connect-src blob: only), no forms, no
   base URL, and only its one boot script plus what the page hands it. Without allow-popups, allow-top-navigation,
   allow-forms, allow-modals or allow-downloads it cannot open windows, move this page, submit, alert or download.

   The page fetches Skulpt, Pyodide and src/run/engine.js, checks each file's SHA-384 (the values pinned below, and
   build.py's for the engine), and posts their text (or Blobs) to the frame. Every message from the frame is checked:
   it must come from this frame's window, from an opaque origin, carry {lr:'run', v:1}, a known kind, the id of a
   job this page is waiting for, and a result of the expected shape and size. A job started by one learner is
   dropped if another learner is signed in when it ends. A job that runs too long, a cancel, or a learner change
   removes the frame; nothing it was doing can continue or answer afterwards. */
import { LR_RUN } from './gen/meta.js';
import { lrGet } from './00c-loader.js';
import { lrWho } from './00b-learner.js';
import { SHIMS } from './gen/shims.js';

/* the npm packages skulpt@1.2.0 and pyodide@0.29.5, byte for byte (tools/sri.py checks these values against our copies
   and, in CI, the copies against npm) */
export const PY_SRI = {
  'assets/vendor/skulpt-1.2.0/skulpt.min.js': 'sha384-xKdsXwmsmIOznHB5nMknv/xlle/iCeNcEabalNUx5oSJIBHdxM1Qfnb50Y/w1zRU',
  'assets/vendor/skulpt-1.2.0/skulpt-stdlib.js': 'sha384-b3ccRbwiT8uaTe6Waa6GHLF96Yp3wDxTEVKf885pMqeZUqj4hG2zY3rwMD7WmX1g',
  'assets/vendor/pyodide-0.29.5/pyodide.js': 'sha384-VR47TfKeAmT7vMej7bwOVg0tHTQLLGMSIpsXtFMCZG5OpKZSIXoSLtGY//qHcxc6',
  'assets/vendor/pyodide-0.29.5/pyodide.asm.js': 'sha384-8mBRd9rjeP9blbPmWuCum2qq484+GPVFDSaebLOh+ryUrQZz9SJ4v2dh4STKX9Jo',
  'assets/vendor/pyodide-0.29.5/pyodide.asm.wasm': 'sha384-8LoW84uYNGn2avpfQNVvzVXqylKrFwJgbBNJ87g6D5Ud+8bzAJzOV38jQkOpVBq7',
  'assets/vendor/pyodide-0.29.5/python_stdlib.zip': 'sha384-qFTVfVvRHvt1V/9yXR9tJ0uAKF7men+qhxh13+YPQPYWYMAq4dKaaL6N+/DIo4gR',
  'assets/vendor/pyodide-0.29.5/pyodide-lock.json': 'sha384-xDHcZeNLjl7+brzrlYDRbrxe3I9kROtVuWNljcqvsUtLl47M+jg2UGQ13S7KV5Xc',
};
const SK = ['assets/vendor/skulpt-1.2.0/skulpt.min.js', 'assets/vendor/skulpt-1.2.0/skulpt-stdlib.js'];
const PYO = 'assets/vendor/pyodide-0.29.5/';
const PYO_TYPE = {'pyodide.js': 'text/javascript', 'pyodide.asm.js': 'text/javascript', 'pyodide.asm.wasm': 'application/wasm',
  'python_stdlib.zip': 'application/zip', 'pyodide-lock.json': 'application/json'};
export const PY_LIMITS = { boot: 30000, judgeBoot: 120000, trace: 30000, run: 12000, reply: 32e6 };

/* the frame and what is waiting on it. gen counts frames: anything from an older frame is ignored. */
export const rf = { el: null, win: null, up: null, ready: false, gen: 0, seq: 0, jobs: new Map(), chain: Promise.resolve(), who: null,
  judge: null, judgeFiles: 0, boot: null, resets: 0 };
const files = {};
/* a checked file (fetched once; a failure is forgotten so the next try fetches it again) */
function checked(p, sri){
  return files[p] = files[p] || lrGet(p, sri).catch(e=>{ delete files[p]; throw e; });
}
const textOf = (p, sri)=> checked(p, sri).then(b=> new TextDecoder().decode(b));
export const pyReady = ()=> rf.ready;
const post = m=> rf.win && rf.win.postMessage(Object.assign({lr: 'run', v: 1}, m), '*');

/* start the frame (once); resolves when Skulpt is running inside it */
export function pyStart(){
  if(rf.up && rf.who !== lrWho) pyReset('learner');
  if(rf.up) return rf.up;
  if(!LR_RUN) return Promise.reject(new Error('The Python runner is missing from this copy of the site. Reload the page.'));
  const gen = ++rf.gen;
  rf.who = lrWho;
  rf.up = new Promise((ok, no)=>{
    const f = document.createElement('iframe');
    f.setAttribute('sandbox', 'allow-scripts');
    f.setAttribute('referrerpolicy', 'no-referrer');
    f.setAttribute('aria-hidden', 'true');
    f.tabIndex = -1;
    f.title = 'Python runner';
    f.className = 'lr-runframe';
    /* off screen but not display:none, so the browser does not slow its timers down */
    f.style.cssText = 'position:fixed;left:-20px;top:-20px;width:1px;height:1px;border:0;opacity:0;pointer-events:none';
    let loads = 0;
    /* the frame says hello while its page is read, before "load". No hello soon after load: the server or the browser
       refused to show it (for example a hosting setting that forbids framing), so say so instead of waiting */
    f.addEventListener('load', ()=>{
      if(++loads > 1){ if(rf.gen === gen) pyReset('navigated'); return; }
      setTimeout(()=>{ if(rf.gen === gen && rf.boot && !rf.boot.hello) fail(new Error('The Python runner was blocked from opening. Reload the page; if it keeps happening, tell us.')); }, 3000);
    });
    const timer = setTimeout(()=> fail(new Error('The Python runner did not start. Reload the page and try again.')), PY_LIMITS.boot);
    function fail(e){ clearTimeout(timer); if(rf.gen === gen) pyReset('boot'); no(e); }
    rf.boot = { gen, hello: false,
      async onHello(){
        try{
          const code = await Promise.all([textOf(SK[0], PY_SRI[SK[0]]), textOf(SK[1], PY_SRI[SK[1]]), textOf(LR_RUN.engine, LR_RUN.sri)]);
          if(rf.gen === gen) post({kind: 'boot', code, shims: SHIMS});
        }catch(e){ fail(e); }
      },
      onReady(){ clearTimeout(timer); rf.ready = true; ok(); },
      onFail(msg){ fail(new Error('The Python runner could not start: ' + msg)); } };
    f.src = new URL(LR_RUN.frame, document.baseURI).href;
    rf.el = f;
    document.body.appendChild(f);
    rf.win = f.contentWindow;
  });
  rf.up.catch(()=>{});
  return rf.up;
}

/* remove the frame: every job still waiting ends now (with the reason), and nothing from that frame is read again */
export function pyReset(reason){
  rf.gen++; rf.resets++;
  if(rf.el) rf.el.remove();
  rf.el = rf.win = rf.up = rf.boot = null; rf.ready = false; rf.judgeFiles = 0;
  const jobs = [...rf.jobs.values()]; rf.jobs.clear();
  jobs.forEach(J=> J.end(reason || 'reset'));
  if(rf.judge){ const j = rf.judge; rf.judge = null; j.no(new Error('Python stopped.')); }
}
/* the Stop button and leaving a page: end whatever runs now */
export const pyCancel = ()=> pyReset('cancel');

/* ---------- checking what comes back ---------- */
const isStr = (v, max)=> typeof v === 'string' && v.length <= max;
const isNum = v=> typeof v === 'number' && Number.isFinite(v);
const lineOf = v=> isNum(v) && v >= 0 && v < 1e7 ? Math.floor(v) : null;
function bad(why){ const e = new Error('The Python runner sent back something unexpected (' + why + '), so it was ignored.'); e.lrBad = true; return e; }
function cleanVal(v){
  if(v === null || v === undefined) return null;
  if(typeof v !== 'object') throw bad('value');
  if('r' in v){ if(!isNum(v.r)) throw bad('ref'); return {r: v.r}; }
  if(!isStr(v.p, 400)) throw bad('value text');
  const o = {p: v.p};
  if(v.t !== undefined){ if(!isStr(v.t, 80)) throw bad('type'); o.t = v.t; }
  if(v.fn) o.fn = 1;
  return o;
}
const cleanPairs = (a, max)=>{ if(!Array.isArray(a) || a.length > max) throw bad('entries'); return a.map(e=>{ if(!Array.isArray(e) || e.length !== 2 || !isStr(e[0], 400)) throw bad('entry'); return [e[0], cleanVal(e[1])]; }); };
const HEAP_KINDS = new Set(['class', 'obj', 'list', 'tuple', 'dict', 'set']);
function cleanStep(s){
  if(!s || typeof s !== 'object' || !Array.isArray(s.frames) || s.frames.length > 400 || !s.heap || typeof s.heap !== 'object') throw bad('step');
  const frames = s.frames.map(f=>{
    if(!f || !isStr(f.name, 400)) throw bad('frame');
    const o = {name: f.name, vars: cleanPairs(f.vars, 5000), line: lineOf(f.line)};
    if(f.fn !== undefined){ if(!isStr(f.fn, 400)) throw bad('frame name'); o.fn = f.fn; }
    return o;
  });
  const heap = {}, keys = Object.keys(s.heap);
  if(keys.length > 20000) throw bad('heap');
  keys.forEach(k=>{
    const h = s.heap[k];
    if(!/^\d{1,7}$/.test(k) || !h || h.id !== +k || !isStr(h.label, 400) || !HEAP_KINDS.has(h.kind)) throw bad('object');
    const o = {id: h.id, label: h.label, kind: h.kind};
    if(h.name !== undefined){ if(!isStr(h.name, 400)) throw bad('class name'); o.name = h.name; }
    if(h.cname !== undefined){ if(!isStr(h.cname, 400)) throw bad('class name'); o.cname = h.cname; }
    if(h.items !== undefined){ if(!Array.isArray(h.items) || h.items.length > 100000) throw bad('items'); o.items = h.items.map(cleanVal); }
    if(h.entries !== undefined) o.entries = cleanPairs(h.entries, 100000);
    if(h.cls !== undefined) o.cls = cleanVal(h.cls);
    if(h.base !== undefined) o.base = cleanVal(h.base);
    heap[k] = o;
  });
  const o = {frames, heap, out: isStr(s.out, 1e6) ? s.out : '', line: lineOf(s.line)};
  if(s.done) o.done = true;
  if(s.error !== undefined){ if(!isStr(s.error, 20000)) throw bad('error'); o.error = s.error; }
  if(s.errorType !== undefined){ if(!(s.errorType === null || isStr(s.errorType, 80))) throw bad('error type'); o.errorType = s.errorType; }
  return o;
}
export function pyCleanTrace(res, code){
  if(!res || !Array.isArray(res.steps) || res.steps.length < 1 || res.steps.length > 602) throw bad('recording');
  return {steps: res.steps.map(cleanStep), src: String(code).split('\n')};
}
export function pyCleanRun(res){
  if(!res || typeof res !== 'object' || !isStr(res.out, 200000)) throw bad('run');
  const o = {out: res.out};
  if(res.error !== undefined){
    if(!isStr(res.error, 20000) || !(res.errorType === undefined || res.errorType === null || isStr(res.errorType, 80))) throw bad('error');
    o.error = res.error; o.errorType = res.errorType || 'Error'; o.line = lineOf(res.line);
    o.lines = Array.isArray(res.lines) ? res.lines.slice(0, 1000).map(lineOf) : [];
  }
  return o;
}
/* the judge's answers are plain data from harness.py: copied through JSON, size-capped */
export function pyPlain(x){
  let t;
  try{ t = JSON.stringify(x); }catch(e){ throw bad('judge data'); }
  if(t === undefined || t.length > PY_LIMITS.reply) throw bad('judge data');
  return JSON.parse(t);
}

/* ---------- the messages from the frame ---------- */
const KINDS = new Set(['hello', 'ready', 'fail', 'result', 'judge-ready', 'judge-fail', 'judge-one', 'judge-done']);
export function pyOnMessage(e){
  if(!rf.win || e.source !== rf.win || e.origin !== 'null') return;
  const m = e.data;
  if(!m || typeof m !== 'object' || m.lr !== 'run' || m.v !== 1 || !KINDS.has(m.kind)) return;
  const B = rf.boot;
  if(m.kind === 'hello'){ if(B && !B.hello){ B.hello = true; B.onHello(); } return; }
  if(m.kind === 'ready'){ if(B && B.hello && !rf.ready) B.onReady(); return; }
  if(m.kind === 'fail'){ if(B && !rf.ready) B.onFail(isStr(m.msg, 2000) ? m.msg : 'unknown error'); return; }
  if(m.kind === 'judge-ready' || m.kind === 'judge-fail'){
    const j = rf.judge; if(!j || j.state !== 'starting') return;
    if(m.kind === 'judge-ready'){ j.state = 'ready'; j.ok(isStr(m.version, 40) ? m.version : ''); }
    else { rf.judge = null; j.no(new Error('Python could not start: ' + (isStr(m.msg, 2000) ? m.msg : 'unknown error'))); }
    return;
  }
  if(typeof m.id !== 'number') return;
  const J = rf.jobs.get(m.id);
  if(!J || (m.kind === 'result') !== (J.kind === 'trace' || J.kind === 'run')) return;
  if(J.who !== lrWho){ rf.jobs.delete(m.id); J.stale(); return; }
  try{
    if(m.kind === 'result'){
      rf.jobs.delete(m.id);
      if(m.error !== undefined) return J.no(new Error(isStr(m.error, 2000) ? m.error : 'Python failed.'));
      J.ok(J.kind === 'trace' ? pyCleanTrace(m.res, J.code) : pyCleanRun(m.res));
    } else if(m.kind === 'judge-one') J.one(pyPlain(m.data));
    else { rf.jobs.delete(m.id); J.ok(pyPlain(m.data)); }
  }catch(err){ rf.jobs.delete(m.id); pyReset('bad'); J.no(err); }
}
addEventListener('message', pyOnMessage);

/* ---------- Skulpt jobs: one at a time ---------- */
const failRun = (msg, type)=> ({out: '', error: msg, errorType: type, line: null, lines: []});
const failTrace = (code, msg, type)=> ({steps: [{frames: [], heap: {}, out: '', error: msg, errorType: type, line: null}], src: String(code).split('\n')});
const TOO_LONG = 'Took too long. A loop may never end.';
function serial(f){ const r = rf.chain.then(f, f); rf.chain = r.catch(()=>{}); return r; }
function skJob(kind, code, inputs){
  return serial(async ()=>{
    await pyStart();
    const id = ++rf.seq, who = rf.who;
    return new Promise((ok, no)=>{
      const timer = setTimeout(()=>{ if(rf.jobs.has(id)) pyReset('timeout'); }, kind === 'trace' ? PY_LIMITS.trace : PY_LIMITS.run);
      const done = f=> v=>{ clearTimeout(timer); f(v); };
      rf.jobs.set(id, {kind, who, code, ok: done(ok), no: done(no),
        stale: done(()=> no(new Error('Another learner signed in on this device while this ran, so the result was not kept.'))),
        end: done(reason=> reason === 'learner' ? no(new Error('Another learner signed in on this device while this ran, so the result was not kept.'))
          : ok(kind === 'trace' ? failTrace(code, reason === 'cancel' ? 'Stopped.' : TOO_LONG, reason === 'cancel' ? 'Cancelled' : 'TimeLimitError')
            : failRun(reason === 'cancel' ? 'Stopped.' : TOO_LONG, reason === 'cancel' ? 'Cancelled' : 'TimeLimitError')))});
      post({kind, id, code, inputs: inputs || []});
    });
  });
}
/* record a program line by line: {steps, src} (see src/run/engine.js tracePy) */
export const pyTrace = (code, inputs)=> skJob('trace', String(code), (inputs || []).map(String));
/* run a program once: {out, error?, errorType?, line?, lines?} */
export const pyRun = code=> skJob('run', String(code));

/* ---------- the Important 150 judge: Pyodide in a worker of the frame ---------- */
/* resolves Pyodide's version once the judge is ready; the files go to the frame once per frame, as checked Blobs */
export function pyJudgeStart(harness){
  if(rf.judge) return rf.judge.p;
  const j = {state: 'starting'};
  j.p = new Promise((ok, no)=>{ j.ok = ok; j.no = no; });
  rf.judge = j;
  const timer = setTimeout(()=>{ if(rf.judge === j && j.state === 'starting'){ pyJudgeStop(); j.no(new Error('Python took too long to download. Check your connection and try again.')); } }, PY_LIMITS.judgeBoot);
  j.p.then(()=> clearTimeout(timer), ()=> clearTimeout(timer));
  (async ()=>{
    await pyStart();
    if(rf.judge !== j) return;
    if(rf.judgeFiles !== rf.gen){
      const blobs = {};
      await Promise.all(Object.keys(PYO_TYPE).map(async n=>{ blobs[n] = new Blob([await checked(PYO + n, PY_SRI[PYO + n])], {type: PYO_TYPE[n]}); }));
      if(rf.judge !== j) return;
      rf.judgeFiles = rf.gen;
      post({kind: 'judge-init', files: blobs, harness: String(harness)});
    } else post({kind: 'judge-start'});
  })().catch(e=>{ if(rf.judge === j){ rf.judge = null; j.no(e); } });
  j.p.catch(()=>{});
  return j.p;
}
/* end the judge's worker (Python cannot be interrupted from outside); the next job starts a fresh one */
export function pyJudgeStop(){
  [...rf.jobs].forEach(([id, J])=>{ if(J.kind === 'judge'){ rf.jobs.delete(id); J.end('cancel'); } });
  if(rf.judge){ rf.judge = null; post({kind: 'judge-stop'}); }
}
/* one job for the judge's worker (msg as harness.py expects); onOne gets each test's result as it comes.
   Returns {id, done}: done resolves the harness's answer, or null when the job was stopped. */
export function pyJudgeSend(msg, onOne){
  const id = ++rf.seq, who = rf.who;
  const done = new Promise(ok=>{
    rf.jobs.set(id, {kind: 'judge', who, ok, no: ()=> ok(null), one: r=>{ if(onOne) onOne(r); }, stale: ()=> ok(null), end: ()=> ok(null)});
  });
  post({kind: 'judge', id, msg});
  return {id, done};
}
