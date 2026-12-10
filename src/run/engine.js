/* src/run/engine.js: the Python runner inside the sandboxed frame (assets/run/frame.*.html, build.py).
   The page checks this file, Skulpt and Pyodide against build.py's SHA-384 values and hands their text to the frame,
   which has no network, no storage, no cookies and no way into the page. Here Skulpt records a learner's program
   line by line (trace) or runs it once (run), and Pyodide judges Important 150 code in a worker of the frame.
   Everything sent back is plain data, and the page checks its shape before using it. */
(()=>{
'use strict';
const OUT_RUN = 100000, OUT_TRACE = 20000;      /* characters a program may print before it is stopped */
const REPLY_MAX = 32e6;                         /* a recording bigger than this (as JSON) is not sent */
const CELLS_MAX = 1e6;                          /* values a recording may hold over all its steps before it stops */
/* modules that would reach outside Python (the page, the network, new windows): not offered in the frame */
const NO_MODULES = /^src\/lib\/(document|webbrowser|urllib|processing|webgl|image|turtle|signal)(\/|\.)/;
let SHIMS = {}, say = ()=>{}, MEM = {reset(){}};
const flood = ()=> new Error('OUTPUT_FLOOD');
function readFile(f){
  if(NO_MODULES.test(f)) throw new Error('Module not available in this runner: ' + f.replace(/^src\/lib\//, '').replace(/(\/__init__)?\.(js|py)$/, ''));
  if(SHIMS[f]) return SHIMS[f];
  if(Sk.builtinFiles && Sk.builtinFiles.files[f]!==undefined) return Sk.builtinFiles.files[f];
  throw new Error('Module not found: '+f);
}

const PRIM = new Set(['int','float','str','bool','NoneType','complex','lng']);
function reprOf(v){ try{ const r = Sk.misceval.objectRepr(v); return typeof r==='string' ? r : (r && r.v) || String(r); }catch(e){ return '?'; } }
function short(s, n=22){ return s.length>n ? s.slice(0,n-1)+'…' : s; }

/* rewrite class-body annotations (x: int = 0) into plain attributes the dataclass shim can read; keeps line numbers */
function prepCode(code){
  let n = 0; const stack = []; // [indent, isClass]
  return code.split('\n').map(l=>{
    if(!l.trim() || /^\s*#/.test(l)) return l;
    const ind = l.match(/^\s*/)[0].length;
    while(stack.length && stack[stack.length-1][0] >= ind) stack.pop();
    const inClass = stack.length && stack[stack.length-1][1];
    if(/:\s*(#.*)?$/.test(l)) stack.push([ind, /^\s*class\s/.test(l)]);
    if(!inClass) return l;
    const m = l.match(/^(\s+)([A-Za-z_]\w*)\s*:\s*([A-Za-z_][\w\[\], .|]*?)\s*(?:=\s*(.+))?$/);
    if(!m || /^(else|try|finally|except|elif|if|for|while|with|def|class|return|lambda)$/.test(m[2])) return l;
    n++; return `${m[1]}_dc_${String(n).padStart(3,'0')}_${m[2]} = ${m[4]!==undefined ? m[4] : "'__DC_MISSING__'"}`;
  }).join('\n');
}
async function tracePy(code, inputs){
  MEM.reset();
  const src = code.split('\n');
  const sigs = {}, imported = new Set();
  src.forEach(l=>{ const m = l.match(/^\s*from\s+\S+\s+import\s+(.+)$/); if(m) m[1].split(',').forEach(x=>imported.add(x.trim().split(/\s+as\s+/).pop())); const m2 = l.match(/^\s*import\s+(.+)$/); if(m2) m2[1].split(',').forEach(x=>imported.add(x.trim().split(/\s+as\s+/).pop())); });
  src.forEach(l=>{ const m = l.match(/^\s*def\s+(\w+)\s*\(([^)]*)\)/); if(m) sigs[m[1]] = m[1]+'('+m[2].replace(/\bself\b,?\s*/,'')+')'; });
  const ids = new Map(), kindN = {};
  const idOf = (v, fixed) => { if(!ids.has(v)){ const k = v.tp$name; kindN[k]=(kindN[k]||0)+1; ids.set(v,{id:ids.size+1, label: fixed || (k+' #'+kindN[k])}); } return ids.get(v); };
  const isUserClass = v => v instanceof Sk.builtin.type && v.prototype && Object.prototype.hasOwnProperty.call(v.prototype,'__module__') && v.prototype.__module__ && v.prototype.__module__.v === '__main__';
  const SHOW_DUNDER = new Set(['__init__','__str__','__repr__','__eq__','__add__','__len__','__lt__','__hash__','__iter__','__next__','__call__','__getitem__','__new__']);
  const steps = []; let out = '', cells = 0, tooBig = false; const inq = inputs.slice();
  const isInstance = v => v && v.$d instanceof Sk.builtin.dict && !(v instanceof Sk.builtin.module) && !(v instanceof Sk.builtin.type) && !(v instanceof Sk.builtin.func);
  function val(v, heap){
    if(v === undefined || v === null) return null;
    if(++cells > CELLS_MAX){ tooBig = true; throw new Error('TRACE_BIG'); }
    const tn = v.tp$name;
    if(PRIM.has(tn)) return {p:short(reprOf(v),28), t:tn};
    if(v instanceof Sk.builtin.func) return {p:'function '+(sigs[v.$name]||((v.$name||'?')+'()')), fn:1};
    if(isUserClass(v)){
      const nm = v.prototype.tp$name, info = idOf(v, 'class '+nm);
      if(!heap[info.id]){
        const o = heap[info.id] = {id:info.id, label:info.label, kind:'class', name:nm, entries:[]};
        Object.keys(v.prototype).forEach(k=>{
          if(k.startsWith('tp$') || k.startsWith('sk$') || k[0]==='$' || k==='__module__' || k==='__doc__' || k==='__dict__' || k==='__weakref__' || k==='__abstractmethods__') return;
          if(k.startsWith('__') && !SHOW_DUNDER.has(k)) return;
          const x = v.prototype[k];
          if(x instanceof Sk.builtin.func) o.entries.push([k+'()', {p:x.__isabstractmethod__ || (x.$d && x.$d.mp$lookup && x.$d.mp$lookup(new Sk.builtin.str('__isabstractmethod__'))) ? 'abstract' : 'method', fn:1}]);
          else if(x && x.tp$name==='property') o.entries.push([k, {p:'property', fn:1}]);
          else if(x && (x.tp$name==='classmethod' || x.tp$name==='staticmethod')) o.entries.push([k+'()', {p:x.tp$name, fn:1}]);
          else { const vv = val(x, heap); if(vv) o.entries.push([k, vv]); }
        });
        const baseT = v.prototype.tp$base;
        if(baseT && isUserClass(baseT)) o.base = val(baseT, heap);
      }
      return {r:info.id};
    }
    if(v instanceof Sk.builtin.type) return {p:'class '+(v.prototype && v.prototype.tp$name || reprOf(v)), fn:1};
    if(v instanceof Sk.builtin.module) return null;
    if(tn==='list'||tn==='tuple'||tn==='dict'||tn==='set'||isInstance(v)){
      const info = idOf(v);
      if(!heap[info.id]){
        const o = heap[info.id] = {id:info.id, label:info.label, kind: isInstance(v) && !(tn in {list:1,tuple:1,dict:1,set:1}) ? 'obj' : tn};
        if(tn==='list'||tn==='tuple') o.items = v.v.map(x=>val(x,heap));
        else if(tn==='set') o.items = Sk.misceval.arrayFromIterable(v).map(x=>val(x,heap));
        else if(tn==='dict') o.entries = v.$items().map(([k,x])=>[short(reprOf(k),14), val(x,heap)]);
        else { o.cname = tn; o.entries = v.$d.$items().map(([k,x])=>[String(k.v), val(x,heap)]).filter(e=>e[1]); const ct = v.ob$type; if(ct && isUserClass(ct)) o.cls = val(ct, heap); }
      }
      return {r:info.id};
    }
    if(tn==='builtin_function_or_method' || tn==='method') return null;
    return {p:short(reprOf(v),28), t:tn};
  }
  function frameName(line){
    for(let l=line-1; l>=0; l--){ const m = src[l] && src[l].match(/^(\s*)def\s+(\w+)/); if(m && (src[line-1]||'').search(/\S/) > m[1].length){
      for(let c=l-1; c>=0; c--){ const cm = src[c] && src[c].match(/^(\s*)class\s+(\w+)/); if(cm && cm[1].length < m[1].length) return cm[2]+'.'+m[2]; if(src[c] && src[c].trim() && src[c].search(/\S/) < m[1].length && !cm) break; }
      return m[2]; } }
    return 'function';
  }
  function snap(chain, extra){
    const heap = {}, frames = [];
    chain.forEach((x, k)=>{
      if(k===0){
        const vars = [];
        Object.keys(x.$gbl||{}).forEach(n=>{ if(n.startsWith('__') || imported.has(n)) return; const vv = val(x.$gbl[n], heap); if(vv) vars.push([n.replace(/_\$rw\$$/,''), vv]); });
        frames.push({name:'Main program', vars, line:x.$lineno});
      } else {
        const vars = [];
        Object.keys(x.$tmps||{}).forEach(n=>{ if(n[0]==='$') return; const raw = x.$tmps[n]; if(raw===undefined) return; const vv = val(raw, heap); if(vv) vars.push([n.replace(/_\$rw\$$/,''), vv]); });
        const nm = frameName(x.$lineno);
        frames.push({name:nm+'()', fn:nm, vars, line:x.$lineno});
      }
    });
    return Object.assign({frames, heap, out, line: chain.length ? chain[chain.length-1].$lineno : null}, extra||{});
  }
  Sk.configure({
    output: t=>{ out += t; if(out.length > OUT_TRACE){ out = out.slice(0, OUT_TRACE); flooded = true; throw flood(); } },
    read: readFile,
    __future__: Sk.python3, debugging: true, breakpoints: ()=>true,
    inputfun: p=>{ const v = inq.length ? inq.shift() : ''; out += (p||'') + v + '\n'; return v; },
    inputfunTakesPrompt: true
  });
  if(!Sk.__origOpen) Sk.__origOpen = Sk.builtins.open;
  Sk.builtins.open = Sk.__origOpen;
  if(/\bopen\(/.test(code)){
    try{
      try{ Sk.sysmodules.mp$del_subscript(new Sk.builtin.str('memfs')); }catch(e){}
      await Sk.misceval.asyncToPromise(()=>Sk.importModule('memfs', false, true), {'Sk.debug': s=>new Promise(r=>r(s.resume()))});
      const mf = Sk.sysmodules.mp$subscript(new Sk.builtin.str('memfs'));
      Sk.builtins.open = mf.$d.open;
    }catch(e){ console.warn('memfs', e); }
  }
  let lastChain = [], limitHit = false, flooded = false;
  try{
    await Sk.misceval.asyncToPromise(()=>Sk.importMainWithBody('<stdin>', false, prepCode(code), true), {
      'Sk.debug': s=>{
        const chain = []; let c = s; let foreign = false;
        while(c){ if(c.$lineno!==undefined){ if(c.$filename && !/^<stdin>/.test(c.$filename)) foreign = true; else chain.push(c); } c = c.child; }
        if(foreign || !chain.length) return new Promise(res=>res(s.resume()));
        lastChain = chain;
        steps.push(snap(chain));
        if(steps.length >= 600){ limitHit = true; return Promise.reject(new Error('STEP_LIMIT')); }
        return new Promise(res=>res(s.resume()));
      }
    });
    const main = Sk.sysmodules.mp$subscript(new Sk.builtin.str('__main__'));
    steps.push(snap([{ $gbl: main.$d, $lineno: null }], {done:true, line:null}));
  }catch(e){
    if(tooBig){ const base = steps.length ? steps[steps.length-1] : {frames:[], heap:{}, out:''}; steps.push(Object.assign({}, base, {out, error:'Stopped: the recording got too large to show. Try smaller input.', line: base.line, errorType:'TraceLimit'})); }
    else if(flooded){ const base = steps.length ? steps[steps.length-1] : {frames:[], heap:{}, out:''}; steps.push(Object.assign({}, base, {out, error:'Stopped: the program printed more than ' + OUT_TRACE.toLocaleString('en') + ' characters.', line: base.line, errorType:'OutputLimit'})); }
    else if(limitHit){ steps.push(Object.assign(snap(lastChain), {error:'Stopped after 600 steps. A loop may never end, or the program is long. Try smaller input.', line: steps[steps.length-1].line})); }
    else {
      let msg = e && e.toString ? e.toString() : String(e), line = null;
      if(e && e.traceback && e.traceback.length){ const tb = e.traceback.filter(t=>!t.filename || /^<stdin>/.test(t.filename)); line = (tb.length ? tb[tb.length-1] : e.traceback[e.traceback.length-1]).lineno; }
      msg = msg.replace(/ on line \d+$/, '');
      const base = steps.length ? steps[steps.length-1] : {frames:[], heap:{}, out:''};
      steps.push(Object.assign({}, base, {out, error: msg, line: line || base.line, errorType: e && e.tp$name}));
    }
  }
  return {steps, src};
}

/* Run code once at full speed (no tracing), for checking practice problems.
   Returns {out, error, errorType, line}. A time limit stops endless loops. */
async function runPy(code){
  MEM.reset();
  let out = '', flooded = false;
  Sk.configure({
    output: t=>{ out += t; if(out.length > OUT_RUN){ out = out.slice(0, OUT_RUN); flooded = true; throw flood(); } },
    read: readFile,
    __future__: Sk.python3, debugging: false, execLimit: 4000, yieldLimit: 50,   /* yields often, so the page stays responsive (the frame may share its thread) */
    inputfun: ()=>'', inputfunTakesPrompt: true
  });
  if(!Sk.__origOpen) Sk.__origOpen = Sk.builtins.open;
  Sk.builtins.open = Sk.__origOpen;
  if(/\bopen\(/.test(code)){
    try{
      try{ Sk.sysmodules.mp$del_subscript(new Sk.builtin.str('memfs')); }catch(e){}
      await Sk.misceval.asyncToPromise(()=>Sk.importModule('memfs', false, true));
      Sk.builtins.open = Sk.sysmodules.mp$subscript(new Sk.builtin.str('memfs')).$d.open;
    }catch(e){ console.warn('memfs', e); }
  }
  try{
    await Sk.misceval.asyncToPromise(()=>Sk.importMainWithBody('<stdin>', false, prepCode(code), true));
    return {out};
  }catch(e){
    let line = null, lines = [];
    if(e && e.traceback && e.traceback.length){ const tb = e.traceback.filter(t=>!t.filename || /^<stdin>/.test(t.filename)); if(tb.length) line = tb[tb.length-1].lineno; lines = tb.map(t=> t.lineno); }
    if(flooded) return {out, error:'Stopped: the program printed more than ' + OUT_RUN.toLocaleString('en') + ' characters.', errorType:'OutputLimit', line:null, lines:[]};
    const tp = e && e.tp$name;
    const msg = tp==='TimeLimitError' ? 'Took too long. A loop may never end.' : String(e && e.toString ? e.toString() : e).replace(/ on line \d+$/, '');
    return {out, error: msg, errorType: tp || 'Error', line, lines};  /* lines: the traceback, innermost first */
  }
}

/* ---------- the memory guard ----------
   The frame shares the page's process in some browsers, so a program that fills the memory would close the whole tab
   (Chromium and WebKit do, even from a worker). The operations that can make millions of values in one step are
   checked before they run: list, tuple and text repetition and joining (+), and range(), which in Skulpt makes every
   number at once. A program that goes past a limit stops with a MemoryError that says which. Loops that grow memory
   slowly still end at the time limit. */
function memGuard(){
  const CELLS = 2e7, SEQ = 1e7, STR = 2e7, RANGE = 2e6;
  let cells = 0, Err = null;
  const errClass = ()=>{
    if(Err) return Err;
    Err = Sk.misceval.buildClass({__name__: new Sk.builtin.str('builtins')}, ()=>{}, 'MemoryError', [Sk.builtin.Exception]);
    return Err;
  };
  const stop = why=>{ throw Sk.misceval.callsimArray(errClass(), [new Sk.builtin.str(why)]); };
  const lenOf = o=> o == null ? 0 : typeof o.v === 'string' ? o.v.length : Array.isArray(o.v) ? o.v.length : 0;
  const count = n=>{ cells += n; if(cells > CELLS) stop('This program made more than 20 million values. A loop may never end, or a list is too big. Try smaller numbers.'); };
  const cap = (o, n)=>{ if(n > (typeof o.v === 'string' ? STR : SEQ)) stop(typeof o.v === 'string' ? 'This text would be longer than 20 million characters. Try smaller numbers.' : 'This list would hold more than 10 million items. Try smaller numbers.'); };
  const times = k=>{ try{ const n = Number(Sk.misceval.asIndex(k)); return Number.isFinite(n) ? Math.max(0, n) : Infinity; }catch(e){ return 0; } };
  [Sk.builtin.list, Sk.builtin.tuple, Sk.builtin.str].forEach(T=>{
    const P = T.prototype;
    ['sq$repeat', 'nb$multiply', 'nb$reflected_multiply', 'nb$inplace_multiply', 'sq$inplace_repeat'].forEach(k=>{
      const f = P[k]; if(typeof f !== 'function') return;
      P[k] = function(n){ const size = lenOf(this) * times(n); cap(this, size); count(typeof this.v === 'string' ? size / 8 : size); return f.apply(this, arguments); };
    });
    ['sq$concat', 'nb$add', 'nb$inplace_add', 'sq$inplace_concat'].forEach(k=>{
      const f = P[k]; if(typeof f !== 'function') return;
      P[k] = function(o){ cap(this, lenOf(this) + lenOf(o)); return f.apply(this, arguments); };
    });
  });
  /* Skulpt's range() makes every number at once (CPython's is lazy): a huge one would fill the memory */
  const R = Sk.builtin.range_.prototype, make = R.tp$new;
  R.tp$new = function(args){
    const raw = (args || []).map(x=>{ try{ return Number(Sk.misceval.asIndex(x)); }catch(e){ return NaN; } });
    const [ra, rb, rs] = raw.length === 1 ? [0, raw[0], 1] : [raw[0], raw[1], raw.length > 2 ? raw[2] : 1];
    const len = rs > 0 ? Math.ceil((rb - ra) / rs) : rs < 0 ? Math.ceil((ra - rb) / -rs) : 0;
    if(len > RANGE) stop('range() with more than 2 million numbers is too big for the Python in your browser. Try a smaller number.');
    return make.apply(this, arguments);
  };
  return { reset(){ cells = 0; } };
}

/* ---------- Pyodide: the Important 150 judge, in a worker of this frame ---------- */
/* The page sends Pyodide's files as checked Blobs. The worker gets a blob: address for each and answers Pyodide's own
   fetch and importScripts calls from those addresses only, so nothing is downloaded from anywhere. */
function judgeMain(){
  let py = null, H = null;
  self.onmessage = async e=>{
    const m = e.data;
    if(m.type==='init'){
      try{
        const map = m.urls, own = u=> map[String(u).split('?')[0].split('/').pop()];
        const realFetch = self.fetch.bind(self), realImport = self.importScripts.bind(self);
        self.fetch = (u)=>{ const b = own(u && u.url || u); return b ? realFetch(b) : Promise.reject(new TypeError('The Python runner has no network.')); };
        self.importScripts = (...us)=> realImport(...us.map(u=>{ const b = own(u); if(!b) throw new TypeError('The Python runner loads no outside scripts.'); return b; }));
        self.importScripts('pyodide.js');
        py = await loadPyodide({indexURL: 'https://run.invalid/pyodide/'});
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
const J = {w:null, urls:null, harness:'', ready:false};
function judgeStart(){
  if(J.w) return;
  let w;
  try{ w = new Worker(URL.createObjectURL(new Blob(['(' + judgeMain.toString() + ')()'], {type:'text/javascript'}))); }
  catch(e){ say({kind:'judge-fail', msg:'This browser cannot start a background worker.'}); return; }
  J.w = w; J.ready = false;
  w.onmessage = e=>{ const m = e.data;
    if(m.type==='ready'){ J.ready = true; say({kind:'judge-ready', version:String(m.version)}); }
    else if(m.type==='fail'){ judgeStop(); say({kind:'judge-fail', msg:String(m.msg)}); }
    else if(m.type==='one' || m.type==='done') send({kind:'judge-' + m.type, id:m.id, data: m.type==='one' ? m.r : m.out}); };
  w.onerror = e=>{ judgeStop(); say({kind:'judge-fail', msg:'Python could not start' + (e && e.message ? ': ' + e.message : '.')}); };
  w.postMessage({type:'init', urls:J.urls, harness:J.harness});
}
function judgeStop(){ if(J.w){ J.w.terminate(); J.w = null; J.ready = false; } }

/* ---------- the page's messages ---------- */
const isStr = (v, max)=> typeof v === 'string' && v.length <= max;
let queue = Promise.resolve();
function send(m){
  /* a reply too big to show is not sent: the page gets a short error instead */
  let n = 0; try{ n = JSON.stringify(m.res || m.data || '').length; }catch(e){ n = Infinity; }
  if(n > REPLY_MAX){
    const msg = 'The result is too large to show. Try smaller input.';
    m = m.kind === 'result' ? {kind: m.kind, id: m.id, error: msg} : {kind: m.kind, id: m.id, data: {load: msg, results: []}};
  }
  say(m);
}
self.lrRunFrame = {
  start(reply, boot){
    say = reply;
    /* Skulpt's jseval() would run JavaScript from Python: not Python, and not offered here */
    delete Sk.builtins.jseval; Sk.builtin.jseval = undefined;
    MEM = memGuard();
    SHIMS = boot.shims && typeof boot.shims === 'object' ? boot.shims : {};
    say({kind:'ready'});
  },
  async job(m){
    if(m.kind === 'judge-init'){
      if(J.urls || !m.files || typeof m.files !== 'object' || !isStr(m.harness, 1e6)) return;
      J.urls = {}; J.harness = m.harness;
      for(const [name, blob] of Object.entries(m.files)) if(/^[\w.-]+$/.test(name) && blob instanceof Blob) J.urls[name] = URL.createObjectURL(blob);
      judgeStart(); return;
    }
    if(m.kind === 'judge-start'){ if(J.urls && !J.w) judgeStart(); return; }
    if(m.kind === 'judge'){
      if(!J.w || typeof m.id !== 'number' || !m.msg || typeof m.msg !== 'object' || !/^(run|trace|measure)$/.test(m.msg.type)) return;
      J.w.postMessage(Object.assign({}, m.msg, {id:m.id})); return;
    }
    if(m.kind === 'judge-stop'){ judgeStop(); return; }
    if(m.kind !== 'trace' && m.kind !== 'run') return;
    if(typeof m.id !== 'number' || !isStr(m.code, 200000)) return;
    const inputs = Array.isArray(m.inputs) ? m.inputs.filter(x=> isStr(x, 10000)).slice(0, 1000) : [];
    /* one program at a time (Skulpt has one state): a job that comes while another runs waits for it */
    queue = queue.then(async ()=>{
      try{ send({kind:'result', id:m.id, res: m.kind === 'trace' ? await tracePy(m.code, inputs) : await runPy(m.code)}); }
      catch(err){ send({kind:'result', id:m.id, error: String(err && err.message || err)}); }
    });
  },
};
})();
