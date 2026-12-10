"use strict";
/* the manifest and LR_META: the JSON block in index.html (build.py) */
const LR_DATA = JSON.parse(document.getElementById('lr-data').textContent);
const LR_BUNDLES = LR_DATA.bundles, LR_META = LR_DATA.meta;
/* 00-core.js: Shared helpers: storage with an in-memory fallback, DOM shortcuts, escaping. */
const RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const mem = {};
const store = {
  get(k){ try{ const v = localStorage.getItem(k); if(v!==null) return v; }catch(e){} return k in mem ? mem[k] : null; },
  set(k,v){ mem[k] = v; try{ localStorage.setItem(k,v); }catch(e){} }
};
/* where the student last learned something, so the home page can offer to continue there: {k, id, t} */
const lrMark = (k, id)=> store.set('lr.last', JSON.stringify({k, id, t: Date.now()}));
const $ = s => document.querySelector(s);
/* Page events (Phase 2, B3). A file that needs to act when another file's page draws listens here instead of replacing
   that file's function (cross-file reassignment broke once the code was split into bundles, and hid the call order).
     'mode:leave' (to, from)  before setMode switches pages     'mode' (m)       after the new page is drawn
     'render:course' / 'render:practice' / 'render:design'      after that page redraws
     'sd:open' (id)          after a System Design lesson opens  'i150:problem'   after an Important 150 problem draws
     'morph' (el)            after dsMorph swaps a picture
   Listeners run in the order they were added, which is file order. tools/check_modules.cjs keeps the rule. */
const LR_ON = {};
function lrOn(ev, fn){ (LR_ON[ev] = LR_ON[ev] || []).push(fn); }
function lrEmit(ev, ...a){ (LR_ON[ev] || []).forEach(f=> f(...a)); }
/* text into HTML, in element content or in an attribute quoted with " or ' (LR-SEC-006: the apostrophe too) */
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* A chapter's number on a ring that fills with the learner's progress, in the subject's colour (--subj): DSA, SQL,
   NoSQL, ML, LLM chapter lists and the Python/Java course cards. Owner ask (Phase 2): every module richer and easier
   to read at a glance. `cls` is the list's own class (ds-mn, co-ch-n). */
function lrRing(cls, label, done, total){
  const p = total ? Math.min(1, done / total) : 0;
  return `<span class="${cls} lr-ring tnum${total && done >= total ? ' full' : ''}" style="--p:${p.toFixed(3)}"${total ? ` title="${done} of ${total} done"` : ''}>${esc(label)}</span>`;
}

/* 00a-steps.js: the one step-by-step player every module uses (System Design, Python and Java lessons, DSA,
   Important 150, SQL, NoSQL and anything new).

   A bar under the stage: "Step 3 of 9 · <name>", a track cut into one segment per step (click or drag a segment to
   jump there; when there are more steps than fit, each segment stands for a few steps), then Restart, Previous
   step, Play / Pause and Next step. The module keeps its own state and timer; the bar only draws it and reports
   presses.

     const bar = lrSteps(el, {
       id: 'sd',                      // optional: buttons get ids sd-restart, sd-bk, sd-play, sd-fw
       restart(){}, back(){}, next(){}, play(){},   // play toggles: the module starts or pauses its own timer
       jump(k){},                     // k is 1..n (or 0 when the module has a "not started" state)
       name(k){ return 'plain text' } // optional: the name of step k, for the segment's tooltip
     });
     bar.sync({k, n, playing, zero, held, title, nextLabel, startLabel, total});

   k: the step on screen, 1..n. zero: the module has a step 0 before anything happens ("Press Start"), shown as
   "9 steps". held: the module is waiting (a question to answer), so Next and Play are off. title: HTML for the
   current step's name, shown after "Step 3 of 9 ·". nextLabel: replaces "Next step" (e.g. "Run line 4").
   total: replaces the "9 steps" text shown at step 0. */
const LR_STEP_ICON = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>';
function lrSteps(el, o){
  const id = s=> o.id ? ` id="${o.id}-${s}"` : '';
  el.classList.add('lr-ctl', 'lr-steps');
  el.setAttribute('role', 'group'); el.setAttribute('aria-label', 'Steps');
  el.innerHTML = `<div class="lr-prog"><span class="lr-steps-t"${id('prog-t')}></span>`
    + `<div class="lr-seg" role="slider" tabindex="0" aria-label="Jump to a step" aria-valuemin="0" aria-valuemax="0" aria-valuenow="0" aria-valuetext="Loading the steps"></div></div>`   /* a slider needs its values from the start: a lesson still building its steps had none (axe aria-required-attr) */
    + `<button type="button" class="btn lr-icon" data-s="restart"${id('restart')} title="Back to the start" aria-label="Restart">${LR_STEP_ICON}</button>`
    + `<button type="button" class="btn" data-s="back"${id('bk')} title="Previous step (Left arrow)">Previous<span class="sd-wide"> step</span></button>`
    + `<button type="button" class="btn" data-s="play"${id('play')} title="Play every step">Play</button>`
    + `<button type="button" class="btn primary" data-s="next"${id('fw')} title="Next step (Right arrow)">Next<span class="sd-wide"> step</span></button>`;
  const t = el.querySelector('.lr-steps-t'), seg = el.querySelector('.lr-seg'), B = {};
  el.querySelectorAll('[data-s]').forEach(b=>{ B[b.dataset.s] = b; b.onclick = ()=>{ const f = o[b.dataset.s]; if(f) f(); }; });
  const S = {k:0, n:0, playing:false, zero:false, held:false, title:'', nextLabel:'', startLabel:'', total:''};
  let groups = 0, drawnFor = '';
  /* how many segments fit: about 9px each, never more than one per step */
  const fit = ()=> Math.max(1, Math.min(S.n, Math.floor((seg.clientWidth || 300)/9)));
  const first = j=> Math.floor(j*S.n/groups) + 1;                 /* the first step of segment j */
  const last = j=> Math.floor((j + 1)*S.n/groups);                /* the last step of segment j */
  const segOf = k=> Math.min(groups - 1, Math.floor((k - 1)*groups/S.n));
  const draw = ()=>{
    const g = fit(), key = g + '|' + S.n;
    if(key!==drawnFor){ groups = g; drawnFor = key;
      let h = ''; for(let j = 0; j < groups; j++){ const a = first(j), b = last(j), nm = a===b && o.name ? o.name(a) : '';
        h += `<i title="${a===b ? `Step ${a}${nm ? ': ' + esc(nm) : ''}` : `Steps ${a} to ${b}`}"></i>`; }
      seg.innerHTML = h; seg.classList.toggle('many', groups > 24); }
    const c = S.k ? segOf(S.k) : -1;
    [...seg.children].forEach((x, j)=>{ x.className = j < c ? 'd' : j===c ? 'c' : ''; });
  };
  const at = e=>{ const r = seg.getBoundingClientRect(), x = Math.max(0, Math.min(r.width - 1, e.clientX - r.left)); const j = Math.floor(x/r.width*groups); return S.n ? Math.max(1, Math.min(S.n, last(j))) : 0; };
  const jump = k=>{ if(!S.n || k===S.k || (S.held && k > S.k)) return; if(o.jump) o.jump(k); };
  let drag = false;
  seg.onpointerdown = e=>{ if(!S.n) return; drag = true; seg.setPointerCapture(e.pointerId); jump(at(e)); };
  seg.onpointermove = e=>{ if(drag) jump(at(e)); };
  seg.onpointerup = seg.onpointercancel = ()=>{ drag = false; };
  seg.onkeydown = e=>{ const d = {ArrowRight:1, ArrowUp:1, ArrowLeft:-1, ArrowDown:-1}[e.key];
    if(d){ e.preventDefault(); e.stopPropagation(); jump(Math.max(S.zero ? 0 : 1, Math.min(S.n, S.k + d))); }
    else if(e.key==='Home'){ e.preventDefault(); e.stopPropagation(); jump(S.zero ? 0 : 1); }
    else if(e.key==='End'){ e.preventDefault(); e.stopPropagation(); jump(S.n); } };
  /* the track stays beside the buttons while each step still gets about 10px there; otherwise it takes its own row */
  const layout = ()=>{ const w = el.clientWidth; if(!w) return; el.classList.toggle('stack', w - 450 < Math.max(240, Math.min(S.n, 60)*10)); el.classList.toggle('narrow', w < 480); };
  /* in the next frame: layout() changes the bar's own size, and doing that inside the observer's callback makes Safari
     (WebKit) report "ResizeObserver loop completed with undelivered notifications" as a page error */
  let rof = 0;
  if(window.ResizeObserver) new ResizeObserver(()=>{ if(rof) return; rof = requestAnimationFrame(()=>{ rof = 0; layout(); if(S.n) draw(); }); }).observe(el);
  const api = { el,
    sync(p){
      Object.assign(S, {title:'', nextLabel:'', startLabel:'', total:'', held:false}, p);
      const {k, n} = S, end = n > 0 && k >= n;
      el.dataset.k = k; el.dataset.n = n;
      t.innerHTML = k ? `Step <b>${k}</b> of ${n}${S.title ? ` · <span class="lr-steps-n">${S.title}</span>` : ''}` : (S.total || `${n} step${n===1 ? '' : 's'}`);
      seg.setAttribute('aria-valuemin', S.zero ? 0 : 1); seg.setAttribute('aria-valuemax', n); seg.setAttribute('aria-valuenow', k);
      seg.setAttribute('aria-valuetext', k ? `Step ${k} of ${n}` : 'Not started');
      const start = S.zero ? k===0 : k<=1;
      B.restart.disabled = start && !S.held && !S.playing;
      B.back.disabled = start && !S.held;
      B.next.disabled = end || S.held;
      B.next.innerHTML = S.nextLabel ? esc(S.nextLabel) : S.zero && k===0 ? esc(S.startLabel || 'Start') : 'Next<span class="sd-wide"> step</span>';
      B.play.textContent = S.playing ? 'Pause' : end ? 'Replay' : 'Play';
      B.play.disabled = S.held || !n;
      B.play.setAttribute('aria-pressed', S.playing);
      layout(); draw();
    }
  };
  return api;
}

/* 00b-learner.js: whose work is in this browser.
   Several learners can share one browser, each with a profile on this device (or their Google account, when the
   site has Google sign-in). Everything a learner makes is kept under a key that starts with lr. or cs.; the few
   keys in LR_KEYS.device belong to the browser itself. The plain keys always hold the work of whoever is signed
   in now (or of the guest, when nobody is). Switching learner parks those keys in that learner's box
   (lr.acct.<id>, the guest's is lr.acct.~guest) and brings back the next learner's box, so nobody sees another
   learner's progress, notes, submissions, interviews or Tony conversations.
   A switch is written to a journal (lr.switch) before it starts and finished on the next page load if the tab
   was closed half way, so a learner's work is never lost or left showing to the next person.
   A new module needs no change here: its keys belong to the learner unless they are listed as device keys.
   tests/e2e/check_two_learners.cjs and tests/test_learner_keys.py check this. */
const LR_KEYS = {
  /* the browser's own keys: who is signed in, the boxes, the theme, Google sign-in; never parked or sent anywhere */
  device: ['lr.users', 'lr.session', 'lr.acct', 'lr.switch', 'lr.theme', 'lr.cloud', 'lr.flash', 'lr.moved', 'lr.ai', 'lr.bak', 'lr.schema'],
  /* a learner's work that also follows their Google account to other devices; the account API accepts exactly
     these (SYNC in infra/cdk/lambda/api/handler.py) */
  sync: ['cs.trophy', 'cs.last', 'cs.solved', 'cs.draft', 'lr.course', 'lr.sd', 'lr.op', 'lr.algo', 'lr.drill', 'lr.daily',
         'lr.plan', 'lr.notes', 'lr.dsa', 'lr.i150', 'lr.build', 'lr.coach', 'lr.iq', 'lr.last',
         'lr.sql', 'lr.nosql', 'lr.ml', 'lr.llm', 'lr.aisd'],
  /* a learner's own that stays in this browser: Tony's conversations never leave it, nor does an interview in progress */
  local: ['lr.tony', 'lr.cx', 'cs.lang']
};
const lrKeyRe = list => new RegExp('^(' + list.map(p=> p.replace(/\./g, '\\.')).join('|') + ')(\\.|$)');
const LR_DEVICE = lrKeyRe(LR_KEYS.device), LR_SYNC = lrKeyRe(LR_KEYS.sync);
/* true for every key that belongs to the learner signed in now */
const lrMine = k => /^(lr|cs)\./.test(k) && !LR_DEVICE.test(k);
const LR_BOX = id => 'lr.acct.' + (id || '~guest');
const LR_SESSION = 'lr.session', LR_SWITCH = 'lr.switch';

/* writes that skip the other-tab guard below, used only while this page moves learners in and out */
const lrRaw = k => { try{ const v = localStorage.getItem(k); if(v!==null) return v; }catch(e){} return k in mem ? mem[k] : null; };
const lrJSON = k => { try{ return JSON.parse(lrRaw(k) || 'null'); }catch(e){ return null; } };
const lrDrop = k => { delete mem[k]; try{ localStorage.removeItem(k); }catch(e){} };
function lrStorageErr(){
  const e = new Error('storage full'); e.friendly = 'This browser’s storage is full, so switching learner now could lose work. Nothing was moved. Use “Save progress to a file” first, then try again.'; return e;
}
/* a write that must land: if the browser refuses it (storage full), say so instead of carrying on without it */
function lrPut(k, v){
  mem[k] = v;
  let ok = false; try{ localStorage.setItem(k, v); ok = localStorage.getItem(k)===v; }catch(e){}
  if(!ok && lrHasStorage()) throw lrStorageErr();
}
function lrHasStorage(){ try{ const t = '__lr_probe'; localStorage.setItem(t, '1'); localStorage.removeItem(t); return true; }catch(e){ return false; } }
/* every key of the learner signed in now, with its value */
function lrMineKeys(){
  const out = {};
  try{ for(let i = 0; i < localStorage.length; i++){ const k = localStorage.key(i); if(k && lrMine(k)) out[k] = localStorage.getItem(k); } }catch(e){}
  Object.keys(mem).forEach(k=>{ if(lrMine(k) && !(k in out)) out[k] = mem[k]; });
  return out;
}
function lrClearMine(only){
  const keys = Object.keys(lrMineKeys()).filter(k=> !only || only(k));
  keys.forEach(lrDrop);
}
/* the plain keys go into this learner's box, then leave the plain keys; a box that is already there (a switch that
   was cut off) keeps anything the plain keys no longer have. only(k) limits what is parked. */
function lrPark(id, only){
  const box = Object.fromEntries(Object.entries(lrMineKeys()).filter(([k])=> !only || only(k)));
  const old = lrJSON(LR_BOX(id));
  if(old) Object.entries(old).forEach(([k, v])=>{ if(!(k in box) && typeof v==='string') box[k] = v; });
  if(Object.keys(box).length) lrPut(LR_BOX(id), JSON.stringify(box));
  lrClearMine(only);
}
/* the learner's box comes back into the plain keys; the box is removed only once every key is back.
   merge(boxValue, plainValue): for a key that is in the plain keys too (Google sign-in joining a box with the work
   done here as a guest); without it the box's value wins */
function lrRestore(id, merge){
  const box = lrJSON(LR_BOX(id));
  if(!box) return false;
  Object.entries(box).forEach(([k, v])=>{
    if(!lrMine(k) || typeof v!=='string') return;
    const here = lrRaw(k);
    lrPut(k, merge && here!==null && here!==v ? merge(v, here) : v);
  });
  lrDrop(LR_BOX(id));
  return true;
}
/* move from whoever is signed in to `to` (a profile id, or '' for the guest). keep: the next learner takes over the
   work now in the plain keys instead of parking it (a guest who adds a profile keeps what they did as a guest). */
function lrSwitch(to, keep){
  const from = lrRaw(LR_SESSION) || '';
  if(from===to && !lrRaw(LR_SWITCH)) return;
  lrPut(LR_SWITCH, JSON.stringify({from, to, keep: !!keep, at: Date.now()}));
  lrFinishSwitch();
}
function lrFinishSwitch(){
  const j = lrJSON(LR_SWITCH); if(!j) return false;
  if(typeof j.from!=='string' || typeof j.to!=='string'){ lrDrop(LR_SWITCH); return false; }
  if((lrRaw(LR_SESSION) || '')!==j.to){
    if(!j.keep) lrPark(j.from);
    lrPut(LR_SESSION, j.to);
  }
  if(!j.keep) lrRestore(j.to);
  lrDrop(LR_SWITCH);
  return true;
}
/* a switch cut off by a closed tab finishes before any page reads a learner's keys */
try{ if(lrFinishSwitch()) console.info('Finished switching learner after an interrupted switch'); }
catch(e){ console.warn('Could not finish an interrupted switch of learner; it will be tried again on the next load', e); }

/* Another tab may switch learner while this one is open. From then on this page's writes would land in the next
   learner's keys, so they stay in this page's memory only, and the page reloads to show who is signed in now. */
let lrWho = lrRaw(LR_SESSION) || '';
const lrStale = ()=>{ try{ return (localStorage.getItem(LR_SESSION) || '')!==lrWho || localStorage.getItem(LR_SWITCH)!==null; }catch(e){ return false; } };
{
  const plain = store.set;
  store.set = (k, v)=>{ if(lrMine(k) && lrStale()){ mem[k] = v; return; } plain.call(store, k, v); };
}
window.addEventListener('storage', e=>{
  if(e.key!==LR_SESSION && e.key!=='lr.cloud.who' && e.key!==null) return;
  if(e.key===LR_SESSION && (e.newValue || '')===lrWho) return;
  try{ sessionStorage.setItem('lr.flash', 'Learners Room was switched to another learner in a different tab, so this tab now shows that learner.'); }catch(err){}
  location.reload();
});
/* this page itself changes who is signed in without a reload (Google sign-in finishing): its own writes stay live */
function lrSetSession(id){ lrPut(LR_SESSION, id); lrWho = id; }

/* 00c-loader.js: fetches the track bundles (Phase 2, B2).
   build.py writes LR_BUNDLES at the top of this script: {name: {src, sri, deps, pages, bytes}}, one entry per file
   in b/. It is null in the single-file build (build.py --single), where every track is already on the page.
   lrNeed(name)        a Promise for that bundle and the bundles it needs, each fetched once, with its integrity checked
   lrWith(name, go)    (name may be a list) runs go() now if the bundle is here, else shows the page dimmed, fetches it and then runs go(),
                       unless the learner has gone somewhere else meanwhile; a failed fetch shows "Try again"
   lrPageNeeds(page)   the bundle a page (PAGES.<page>) lives in, if it is not loaded yet */
const lrLoaded = new Set(['shell']);
const lrLoading = {};
const lrPageOf = {};
if(LR_BUNDLES) Object.entries(LR_BUNDLES).forEach(([b, M])=> M.pages.forEach(p=>{ lrPageOf[p] = b; }));
function lrBundleDone(name){ lrLoaded.add(name); }
function lrHas(b){ return !LR_BUNDLES || !b || lrLoaded.has(b); }
function lrPageNeeds(page){ const b = LR_BUNDLES && lrPageOf[page]; return b && !lrLoaded.has(b) ? b : null; }
/* Addresses that are not simply #/<page>: the bundle that answers them (16-router.js routeApply uses this too) */
const LR_ROUTE_OF = [[/^#\/(learn|practice)(\/|$)/, 'course'], [/^#\/(ai-)?system-design(\/|$)/, 'sd'],
  [/^#\/dsa\/150(\/|$)/, 'i150'], [/^#\/interview\/[a-z]+\/mock$/, 'mock']];   /* tabs drawn by another bundle than their page's */
/* the bundle that brings a course lesson's recorded run (co-<lang>-<chapter>, build.py course_split), from LR_META */
function lrLessonBundle(id){
  if(!LR_BUNDLES) return null;
  for(const lg of Object.keys(LR_META.course)){ const k = LR_META.course[lg].findIndex(c=> c.lessons.some(l=> l[0]===id)); if(k >= 0) return LR_BUNDLES['co-' + lg + '-' + k] ? 'co-' + lg + '-' + k : null; }
  return null;
}
function lrRouteBundle(h){
  const les = String(h).match(/^#\/learn\/(?:py|java)\/([\w-]+)/), lb = les && lrLessonBundle(les[1]);
  if(lb) return lrHas(lb) ? null : lb;
  const own = LR_ROUTE_OF.find(([re])=> re.test(h)), pm = String(h).match(/^#\/([a-z]+)(?:\/(.+))?$/);
  return own ? (lrHas(own[1]) ? null : own[1]) : pm && lrPageNeeds(pm[1]);
}
/* Ask for a bundle and everything it needs at once (link preload, integrity checked), so a track that needs another
   one does not wait for it to arrive before asking for itself. lrNeed then runs them in order from the cache. */
function lrPreload(b, seen){
  seen = seen || new Set();
  if(!LR_BUNDLES || seen.has(b) || lrHas(b)) return; seen.add(b);
  const M = LR_BUNDLES[b]; if(!M) return;
  M.deps.forEach(d=> lrPreload(d, seen));
  if(lrLoading[b] || document.querySelector('link[rel="preload"][href="' + M.src + '"]')) return;
  const l = document.createElement('link');
  l.rel = 'preload'; l.as = 'script'; l.href = M.src; l.integrity = M.sri;
  document.head.appendChild(l);
}
function lrNeed(b){
  if(lrHas(b)) return Promise.resolve();
  if(lrLoading[b]) return lrLoading[b];
  lrPreload(b);
  const M = LR_BUNDLES[b];
  if(!M) return Promise.reject(new Error('Unknown part of the site: ' + b));
  return lrLoading[b] = Promise.all(M.deps.map(lrNeed)).then(()=> new Promise((ok, no)=>{
    const s = document.createElement('script');
    s.src = M.src; s.integrity = M.sri; s.async = false;
    s.onload = ()=> lrLoaded.has(b) ? ok() : no(new Error(M.src + ' loaded but did not finish'));
    s.onerror = ()=> no(new Error('Could not load ' + M.src));
    document.head.appendChild(s);
  })).catch(e=>{ delete lrLoading[b]; lrEmit('bundle:fail', b); throw e; });
}
/* the newest navigation wins: a slow bundle that arrives after the learner moved on does not pull them back */
let lrSeq = 0;
function lrWith(b, go){
  if(Array.isArray(b)){ const left = b.filter(x=> !lrHas(x)); if(!left.length) return go(); b = left.length===1 ? left[0] : left; }
  if(!Array.isArray(b) && lrHas(b)) return go();
  const seq = ++lrSeq;
  document.body.classList.add('lr-fetching');
  lrRetryHide();
  (Array.isArray(b) ? Promise.all(b.map(lrNeed)) : lrNeed(b)).then(()=>{
    if(seq!==lrSeq) return;
    document.body.classList.remove('lr-fetching');
    go();
  }, e=>{
    if(seq!==lrSeq) return;
    document.body.classList.remove('lr-fetching');
    console.warn(e);
    lrRetryShow(()=> lrWith(b, go));
  });
}
/* a page switch that needed no fetch (00d-modes.js setMode) also cancels a fetch still running for another page */
function lrNavigated(){ lrSeq++; document.body.classList.remove('lr-fetching'); lrRetryHide(); }
function lrRetryHide(){ const r = document.getElementById('lr-retry'); if(r) r.remove(); }
function lrRetryShow(again){
  lrRetryHide();
  const d = document.createElement('div');
  d.id = 'lr-retry'; d.className = 'lr-retry'; d.setAttribute('role', 'alert');
  d.innerHTML = '<b>This part of Learners Room did not load.</b><span>Check your connection, then try again. Your progress is safe.</span><button type="button" class="btn primary">Try again</button>';
  d.querySelector('button').onclick = ()=>{ lrRetryHide(); again(); };
  document.body.appendChild(d);
  d.querySelector('button').focus();
}
/* System Design's lessons, and each course chapter's lessons, arrive apart from their lists (build.py HEAVY, course_split): lrLight marks the fields still to come on each
   record and which bundle brings them, lrHeavy fills them in. Reading a field before it has arrived is a bug (the
   lesson should have been opened through sdOpen, which fetches it first): it is reported and gives undefined. */
function lrLight(T, ids, keys, bundle){
  ids.forEach(id=>{
    const r = T[id]; if(!r) return;
    Object.defineProperty(r, '_b', {value: bundle, configurable: true});
    /* keys: the same fields for every record, or {id: [fields]} where records differ (the course's lessons) */
    (Array.isArray(keys) ? keys : keys[id] || []).forEach(k=> Object.defineProperty(r, k, {configurable: true, enumerable: false,
      get(){ console.error(`lr: ${id}.${k} read before the ${bundle} bundle arrived`, new Error().stack); return undefined; }}));
  });
}
function lrHeavy(T, H){
  Object.entries(H).forEach(([id, f])=> Object.entries(f).forEach(([k, v])=> Object.defineProperty(T[id], k, {value: v, writable: true, enumerable: true, configurable: true})));
}
/* a deep link (#/learn/py/..., #/dsa/150/...) starts fetching its track now, while the rest of the shell runs */
if(LR_BUNDLES){ const b = lrRouteBundle(location.hash); if(b) lrPreload(b); }

/* 00d-modes.js: which page is on screen. setMode(m) switches pages; a page whose code is in a bundle not fetched yet
   (00c-loader.js) is fetched first. Every page registers in PAGES from its own bundle, the course and Practice
   (25z-course-start.js) and System Design (12z-sd-start.js) too. The state every page reads (mode, lang, the running
   animations) lives here. */
let mode = 'lesson';
let lang = store.get('cs.lang');
if(lang!=='py' && lang!=='java') lang = 'py';
function modeNone(){ mode = ''; }   /* no page drawn yet: a deep link waits for its track (99-start.js) */
function langSet(lg){ lang = lg; store.set('cs.lang', lg); }
let running = [], paused = false, timers = [];
function setPaused(v){ paused = v; }
function stopAnims(){ running.forEach(a=>{ try{a.cancel();}catch(e){} }); running=[]; timers.forEach(clearTimeout); timers=[]; document.querySelectorAll('.chip-fly').forEach(n=>n.remove()); }
/* PAGES[name] = {el:'#id', render(), stop(), home(), fromTab(), area(), tab, route() or hash(), open(rest), search(add)} */
const PAGES = {};
/* addresses a bundle answers itself: lrRoute(pattern, go(match)), read by the router (16-router.js routeApply) */
const LR_ROUTES = [];
function lrRoute(re, go){ LR_ROUTES.push({re, go}); }   /* set just before setMode('design') to open the AI System Design deck */
function setMode(m){
  const need = lrPageNeeds(m);
  if(need) return lrWith(need, ()=> setMode(m));
  lrNavigated();
  const was = mode;
  lrEmit('mode:leave', m, was);
  const r = modeDraw(m, was);
  lrEmit('mode', m);
  return r;
}
function modeDraw(m, was){
  mode = m;
  const tabOf = PAGES[m] && PAGES[m].tab || m;
  document.querySelectorAll('.modes .tab').forEach(t=>{ t.setAttribute('aria-selected', t.dataset.mode===tabOf); t.tabIndex = t.dataset.mode===tabOf?0:-1; });
  $('#main').hidden = true; $('#course').hidden = m!=='lesson'; $('#practice').hidden = m!=='practice'; $('#home').hidden = m!=='home'; $('#auth').hidden = m!=='auth'; $('#sd').hidden = m!=='design';
  Object.entries(PAGES).forEach(([k, P])=>{ const el = $(P.el); if(el) el.hidden = k!==m; if(k!==m && was===k && P.stop) P.stop(); });
  document.body.dataset.mode = m;
  if(m!=='auth' && /^#\/(login|signup)$/.test(location.hash)) history.replaceState(null,'',location.pathname + location.search);
  if(m!=='home' && typeof hrStop==='function') hrStop();
  if(m==='home'){ stopAnims(); renderHome(); return; }
  if(m==='auth'){ stopAnims(); return; }
  if(PAGES[m]){ stopAnims(); PAGES[m].render(); }
}
/* each key press goes to the page on screen, if it has keys */
document.addEventListener('keydown', e=>{ const P = PAGES[mode]; if(P && P.keys) P.keys(e); });
/* a header tab: a second press on the page you are on goes to that page's start (P.home); P.fromTab sets up the page
   a tab opens (Practice opens the subject list), before it is drawn */
document.querySelectorAll('.modes .tab').forEach(t=> t.onclick = ()=>{
  const m = t.dataset.mode;
  lrWith(lrPageNeeds(m), ()=>{
    const P = PAGES[m];
    if(P && mode===m && P.home){ P.home(); return; }
    if(P && P.fromTab) P.fromTab();
    setMode(m);
  });
});

/* 00e-ui.js: small helpers every page uses: the toast and the Python highlighter. */
let tt; function toast(msg, ms=3600){ const t=$('#toast'); t.textContent=msg; t.hidden=false; clearTimeout(tt); tt=setTimeout(()=>t.hidden=true, ms); }
/* Syntax colours in one pass, so a colour added for one token can never be matched again by the next rule. */
const HL_RE = /(#.*$)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|\b(import|from|public|class|static|void|new|print|return|def|for|while|in|if|elif|else|and|or|not|True|False|None|try|except|finally|with|as|lambda|yield|pass|break|continue|raise|global|nonlocal|is)\b|\b(\d+(?:\.\d+)?)\b/g;
function hl(src){
  let out = '', last = 0, m;
  HL_RE.lastIndex = 0;
  while((m = HL_RE.exec(src))){
    out += esc(src.slice(last, m.index));
    const cls = m[1] ? 'tok-com' : m[2] ? 'tok-str' : m[3] ? 'tok-kw' : 'tok-num';
    out += `<span class="${cls}">${esc(m[0])}</span>`;
    last = HL_RE.lastIndex;
  }
  return out + esc(src.slice(last));
}
/* `code` and **bold** in a short line of lesson text (SQL and NoSQL lessons) */
function sqInline(s){ return esc(s || '').replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>'); }
/* dates as local YYYY-MM-DD strings (My Plan, the daily fix, Home's plan line) */
const pd = {
  key: d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'),
  parse: s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); },
  add(s, n){ const d = pd.parse(s); d.setDate(d.getDate() + n); return pd.key(d); },
  dow: s => pd.parse(s).getDay(),
  today: ()=> pd.key(new Date()),
  diff: (a, b)=> Math.round((pd.parse(b) - pd.parse(a)) / 864e5),
  monday(s){ const w = (pd.dow(s) + 6) % 7; return pd.add(s, -w); },
  fmt(s, o={weekday:'short', day:'numeric', month:'short'}){ return pd.parse(s).toLocaleDateString(undefined, o); },
};
/* code highlighting for Python (hl), Java and pseudocode: DSA lessons, Tony's and the interviewer's code blocks */
const DS_JKW = /\b(public|private|static|class|void|int|long|boolean|char|new|return|for|while|if|else|import|true|false|null|break|continue|String|final|var)\b/;
function dsHl(t, lang){
  if(lang==='py') return hl(t);
  if(lang==='pseudo') return esc(t).replace(/\b(function|for|each|to|down|from|while|if|else|return|and|or|not|print|of|in)\b/g, '<span class="tok-kw">$1</span>').replace(/(\(nums is sorted\))/, '<span class="tok-com">$1</span>');
  const re = new RegExp('(//.*$)|("(?:[^"\\\\]|\\\\.)*"|\'(?:[^\'\\\\]|\\\\.)\')|' + DS_JKW.source + '|\\b(\\d+)\\b', 'g');
  let out = '', last = 0, m;
  while((m = re.exec(t))){ out += esc(t.slice(last, m.index)); out += `<span class="${m[1] ? 'tok-com' : m[2] ? 'tok-str' : m[3] ? 'tok-kw' : 'tok-num'}">${esc(m[0])}</span>`; last = re.lastIndex; }
  return out + esc(t.slice(last));
}

/* 00f-late.js: track functions other parts of the site call to go somewhere (open a lesson, a problem, a page).
   lrLate(bundle, names) puts a stand-in under each name until that bundle arrives: calling it fetches the bundle
   (00c-loader.js lrWith: page dimmed, "Try again" if it fails, a newer navigation wins) and then calls the real
   function, which the bundle's own declaration has put in the stand-in's place. Only for calls whose result nobody
   uses: a stand-in returns nothing. In the single-file build the real functions are already here and nothing changes.
   tools/check_modules.cjs --bundles accepts calls to these names from any bundle and checks each one is declared as
   a function in the bundle named here. */
function lrLate(b, names){
  names.forEach(n=>{
    if(typeof window[n]==='function') return;
    const stand = (...a)=> lrWith(b, ()=>{
      if(window[n]===stand) throw new Error(n + ' is not in the ' + b + ' bundle');
      return window[n](...a);
    });
    window[n] = stand;
  });
}
lrLate('course', ['coOpen', 'openProblem', 'courseMap', 'tryOpen']);
lrLate('sd', ['sdOpen', 'evOpen']);
lrLate('sdlabs', ['labStart']);
lrLate('dsa', ['dsOpen', 'alOpen', 'dsGo']);
lrLate('i150', ['ivOpen']);
lrLate('drills', ['drStart', 'interviewStart']);
lrLate('build', ['chOpen', 'chDailyOpen']);
lrLate('sql', ['sqOpen', 'sqGo', 'sqlTryCode']);
lrLate('nosql', ['nqOpen', 'nqOpenProblem', 'nqTryCode']);
lrLate('llm', ['lmOpen']);
lrLate('ml', ['mlOpen', 'mlChOpen']);
lrLate('interview', ['iqOpen', 'iqGoTopic']);
lrLate('tony', ['tnAskAbout']);

/* 00g-monitor.js: real-visitor timings and errors (Phase 2 B5, finding LR2-OPS-001). PREPARED, SWITCHED OFF.

   Off unless config/monitor.json exists in the repository (build.py copies it into LR_META.monitor); nothing writes it.
   Off means off: no observer, no listener, no request. The owner chose our own endpoint (/api/v1/rum,
   infra/cdk/lambda/rum, also off); switching on still needs a privacy notice and the owner's go
   (docs/phase2/monitoring.md).

   When on, one small report per page view is sent when the page is hidden, to the configured address:
     {v, r, d, b, m: {lcp, cls, inp, ttfb}, e: [{k, s, l, x}]}
     r  the route TEMPLATE (#/dsa/learn/:id, never the lesson or question id, never a query string)
     d  'phone' | 'tablet' | 'desktop' (from the window width only)
     b  the shell's build hash (which deploy)
     m  LCP, CLS, INP (the slowest interaction) and TTFB, rounded
     e  up to 5 errors: kind ('error' | 'rejection' | 'bundle'), source file name, line, and the error's name or the
        bundle's name. Never the message text (it can quote the learner's code), never a stack.
   No identifiers, no cookies (credentials:'omit'), no code, notes, chats or answers. A visitor is counted at the
   sampling rate in the config (default 10%). Country is not sent: the receiving end may derive a coarse country from
   the connection, which the privacy notice must say. */
const LR_MON_WORDS = new Set(['learn', 'practice', 'play', 'editor', 'py', 'java', '150', 'solve', 'visualize', 'optimal', 'mock',
  'concepts', 'problems', 'evolution', 'challenges', 'daily', 'c', 'week', 'month', 'road', 'setup', 'interview', 'try',
  'sql', 'nosql', 'ml', 'llm', 'dsa', 'sd', 'aisd']);
/* '#/dsa/learn/binary-search?x=1' -> '#/dsa/learn/:id': the first part names the section, later parts are kept only
   when they are fixed words of the site's addresses */
function lrMonRoute(h){
  const parts = String(h || '').replace(/^#\/?/, '').split(/[?&]/)[0].split('/').filter(Boolean);
  return '#/' + parts.map((p, i)=> i===0 || LR_MON_WORDS.has(p) ? p.replace(/[^\w-]/g, '').slice(0, 24) : ':id').join('/');
}
const LR_MON = (function(){
  const cfg = typeof LR_META!=='undefined' && LR_META.monitor;
  if(!cfg || !cfg.endpoint || !/^(\/api\/|https:\/\/)/.test(cfg.endpoint)) return {on:false};
  if(typeof cfg.sample==='number' && Math.random() >= cfg.sample) return {on:false, sampled:false};
  const m = {}, e = [], seen = new Set();
  const err = (k, s, l, x)=>{ const key = k + s + l + x; if(e.length >= 5 || seen.has(key)) return; seen.add(key); e.push({k, s:String(s || '').split('/').pop().slice(0, 60), l:+l || 0, x:String(x || '').slice(0, 40)}); };
  addEventListener('error', ev=> err('error', ev.filename, ev.lineno, ev.error && ev.error.name || 'Error'));
  addEventListener('unhandledrejection', ev=> err('rejection', '', 0, ev.reason && ev.reason.name || 'Rejection'));
  lrOn('bundle:fail', b=> err('bundle', '', 0, b));
  const obs = (type, fn, o)=>{ try{ new PerformanceObserver(l=> l.getEntries().forEach(fn)).observe(Object.assign({type, buffered:true}, o || {})); }catch(x){} };
  obs('largest-contentful-paint', x=>{ m.lcp = Math.round(x.startTime); });
  obs('layout-shift', x=>{ if(!x.hadRecentInput) m.cls = Math.round(((m.cls || 0) + x.value) * 1000) / 1000; });
  obs('event', x=>{ if(x.interactionId) m.inp = Math.max(m.inp || 0, Math.round(x.duration)); }, {durationThreshold:40});
  try{ const n = performance.getEntriesByType('navigation')[0]; if(n) m.ttfb = Math.round(n.responseStart); }catch(x){}
  let sent = false;
  const send = ()=>{
    if(sent) return; sent = true;
    const w = innerWidth, src = (document.querySelector('script[src*="b/shell."]') || {}).src || '';
    const body = JSON.stringify({v:1, r:lrMonRoute(location.hash), d: w < 640 ? 'phone' : w < 1024 ? 'tablet' : 'desktop',
      b:(src.match(/shell\.(\w+)\.js/) || [])[1] || '', m, e});
    try{ fetch(cfg.endpoint, {method:'POST', body, keepalive:true, credentials:'omit', headers:{'content-type':'application/json'}}); }catch(x){}
  };
  addEventListener('visibilitychange', ()=>{ if(document.visibilityState==='hidden') send(); });
  addEventListener('pagehide', send);
  return {on:true, metrics:m, errors:e, send};
})();

/* 07a-catalog.js: the learning catalog. One list of every subject area and the tracks inside it, so new modules
   (Databases, and later Machine Learning, LLMs and AI System Design) plug into the header, a hub page and the home
   page without editing each other's files.

   An area is a header destination. Areas that already had their own tab (Learn, DSA, System Design) keep it and are
   listed only so the catalog knows they exist. An area marked `hub` gets a header tab and a hub page (#/<area>),
   but only once at least one track has registered in it: nothing is ever shown as "coming soon".

   A module registers itself at load time:
     lrTrack({ id:'sql', area:'databases', page:'sql', title:'SQL and Relational Databases',
               blurb:'One plain sentence.', order:1, stats:()=>[[60,'concepts'],[100,'problems']], progress:()=>'3 of 60 done' })
   page    the PAGES key that opens the track (setMode(page)); that page should set tab:<area> so the header tab stays lit
   stats   real counts read from the module's own data, never typed in by hand
   progress optional: a short line of the learner's real progress, or ''
   visual, next, pct  optional: a live picture for the hub card, the next lesson's name, the share done (see lrTrackCard)
   open    optional: opens the track instead of setMode(page), for a track that lives on another module's page */
const LR_AREAS = [
  {id:'programming', title:'Programming', tab:'lesson'},
  {id:'dsa', title:'Data structures and algorithms', tab:'dsa'},
  {id:'databases', title:'Databases', tab:'databases', hub:true,
    lede:'How data is stored, found and kept safe. Each course runs live: push traffic through it, switch parts off, and watch every row and key move.'},
  {id:'system-design', title:'System Design', tab:'design'},
  /* the three AI subjects share one header tab and one hub, so the header (and the phone tab bar) does not grow by
     three tabs. A track may still register under 'ml', 'llm' or 'ai-sd': `under` files it in the AI hub */
  {id:'ai', title:'AI and Machine Learning', tab:'ai', hub:true,
    lede:'How machines learn, how language models work and how AI systems are built. Every course runs for real in your browser: change the data and watch the model change.'},
  {id:'ml', title:'Machine Learning', tab:'ai', under:'ai'},
  {id:'llm', title:'LLMs and AI Engineering', tab:'ai', under:'ai'},
  {id:'ai-sd', title:'AI System Design', tab:'ai', under:'ai'},
];
const LR_AREA = Object.fromEntries(LR_AREAS.map(a=>[a.id, a]));
const CATALOG = [];
function lrTrack(t){
  /* a track the shell already lists (LR_TRACKS below) gets its live parts when its bundle arrives */
  const known = CATALOG.find(x=> x.id===t.id);
  if(known && known.bundle && !known.live){ Object.assign(known, t, {live:true}); lrAreaTabs(); return known; }
  if(!LR_AREA[t.area]) throw new Error(`lrTrack ${t.id}: unknown area ${t.area}`);
  if(known) throw new Error(`lrTrack ${t.id}: registered twice`);
  if(LR_AREA[t.area].under) t.area = LR_AREA[t.area].under;
  CATALOG.push(t); CATALOG.sort((a, b)=> (a.order||0) - (b.order||0));
  lrAreaTabs();
  return t;
}
function lrTracks(area){ return CATALOG.filter(t=> t.area===area); }
/* which area a page belongs to: a hub itself, or a page whose PAGES entry names an area tab */
function lrAreaOf(m){
  if(LR_AREA[m] && LR_AREA[m].hub) return m;
  const own = PAGES[m] && PAGES[m].area && PAGES[m].area(); if(own) return own;   /* AI System Design shares the System Design page */
  const tab = PAGES[m] && PAGES[m].tab || m;
  const a = LR_AREAS.find(x=> x.tab===tab) || LR_AREA[tab];
  return a ? a.under || a.id : '';
}
/* a hub area's header tab shows only once it has a track */
function lrAreaTabs(){
  document.querySelectorAll('.modes .tab[data-area]').forEach(b=>{ b.hidden = !lrTracks(b.dataset.area).length; });
}
/* the standard back button from a track to its area's hub, for a track page's .lr-subbar */
function lrAreaBack(area){
  if(LR_AREA[area] && LR_AREA[area].under) area = LR_AREA[area].under;
  const a = LR_AREA[area];
  return `<button type="button" class="lr-back" data-lr-hub="${esc(area)}"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>${esc(a.title)}</button>`;
}
document.addEventListener('click', e=>{
  const b = e.target.closest && e.target.closest('[data-lr-hub]'); if(!b) return;
  setMode(b.dataset.lrHub); window.scrollTo(0, 0);
});
function lrTrackRow(t, i){
  const stats = (t.stats ? t.stats() : []).map(([n, w])=> `${n} ${w}`).join(' · ');
  const p = t.progress ? t.progress() : '';
  return `<li><button type="button" class="h-track" data-lr-track="${esc(t.id)}">
      <span class="h-track-n">${String(i + 1).padStart(2, '0')}</span>
      <span class="h-track-t">${esc(t.title)}</span>
      <span class="h-track-s">${esc(t.blurb)}</span>
      <span class="h-track-m">${esc(stats)}${p ? `<span class="h-track-p">${esc(p)}</span>` : ''}</span>
      <svg class="ico h-track-go" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
    </button></li>`;
}
/* a hub card: the track's live picture, then its title, real counts, the learner's progress and where to go next.
   visual(el) draws the picture; next() names the lesson to open next ('' when there is none); pct() is 0..1 done */
function lrTrackCard(t){
  const stats = t.stats ? t.stats() : [], p = t.progress ? t.progress() : '', nx = t.next ? t.next() : '', pct = t.pct ? t.pct() : 0;
  return `<article class="lr-card">${t.visual ? `<div class="lr-card-v" data-lr-vis="${esc(t.id)}"></div>` : ''}
    <button type="button" class="lr-card-b" data-lr-track="${esc(t.id)}"><b class="lr-card-t">${esc(t.title)}</b><span class="lr-card-s">${esc(t.blurb)}</span>
      <span class="lr-card-n">${stats.map(([n, w])=> `<span><b class="tnum">${esc(n)}</b> ${esc(w)}</span>`).join('')}</span>
      <span class="lr-card-bar" aria-hidden="true"><i style="width:${Math.round(100*pct)}%"></i></span>
      <span class="lr-card-f">${p ? `<span class="lr-card-p">${esc(p)}</span>` : '<span></span>'}<span class="lr-card-go">${esc(nx || 'Open')}<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span></span></button></article>`;
}
/* The catalog's tracks, listed here so Home, the header tabs and search know them before their bundles load. Each
   bundle's own lrTrack({id, stats, progress, pct, next, visual, open, kb}) adds the live parts when it arrives. Counts
   come from LR_META.tracks (build.py reads the same content the track's own stats() counts). */
const LR_TRACKS = [
  {id:'sql', bundle:'sql', area:'databases', page:'sql', order:1, title:'SQL and Relational Databases',
    blurb:'Real PostgreSQL in your browser: write queries, then watch rows join, indexes get searched and transactions keep out of each other\'s way.'},
  {id:'nosql', bundle:'nosql', area:'databases', page:'nosql', order:2, title:'NoSQL and Distributed Databases',
    blurb:'Documents, key-value, wide-column, graph and vector stores, and what happens when data lives on many machines.'},
  {id:'ml-course', bundle:'ml', area:'ml', page:'learnml', order:1, title:'Machine Learning',
    blurb:'The maths you need, then models that learn: every lesson trains or calculates for real in your browser.'},
  {id:'llm-how', bundle:'llm', area:'llm', page:'llms', order:1, title:'How LLMs Work',
    blurb:'Tokens, embeddings, attention and next-word prediction, computed live on a tiny transformer you can open up.'},
  {id:'ai-sd', bundle:'sd', area:'ai-sd', page:'design', order:1, title:'AI System Design',
    blurb:'How AI products run at scale: model calls, GPU servers, batching, retrieval, caching and cost, with live traffic you control.',
    open:()=> lrGo('#/ai-system-design')},
];
LR_TRACKS.forEach(t=>{ const S = LR_META.tracks[t.id]; if(S && S[0][0]) lrTrack(Object.assign({stats:()=> S}, t)); });
function lrOpenTrack(id){
  const t = CATALOG.find(x=> x.id===id); if(!t) return;
  if(t.open) t.open(); else setMode(t.page);
  window.scrollTo(0, 0);
}
function lrRenderHub(area){
  const a = LR_AREA[area], box = $('#hub');
  const tracks = lrTracks(area);
  /* the cards show each track's live picture and next lesson: fetch the tracks first */
  const need = tracks.filter(t=> t.bundle && !t.live).map(t=> t.bundle);
  if(need.length) return lrWith(need, ()=>{ if(mode===area) lrRenderHub(area); });
  if(!tracks.length){ setTimeout(()=> setMode('home')); return; }
  /* an area whose tracks bring a live picture (visual) shows them as cards, picture on top; otherwise as rows */
  const cards = tracks.some(t=> t.visual);
  box.innerHTML = `<div class="dr-in lr-hub${cards ? ' cards' : ''}"><header class="dr-top"><p class="al-eye">Learning catalog</p><h1>${esc(a.title)}</h1>
      ${a.lede ? `<p class="al-lede">${esc(a.lede)}</p>` : ''}</header>
    ${cards ? `<div class="lr-cards">${tracks.map(lrTrackCard).join('')}</div>` : `<ol class="h-tracks">${tracks.map(lrTrackRow).join('')}</ol>`}</div>`;
  box.querySelectorAll('[data-lr-track]').forEach(b=> b.onclick = ()=> lrOpenTrack(b.dataset.lrTrack));
  if(cards) tracks.forEach(t=>{ const v = box.querySelector(`[data-lr-vis="${t.id}"]`); if(v && t.visual) t.visual(v); });
}
/* every hub area is one PAGES entry sharing the #hub section */
LR_AREAS.filter(a=> a.hub).forEach(a=>{
  PAGES[a.id] = {
    el:'#hub', tab:a.tab,
    render(){ lrRenderHub(a.id); },
    search(add){ if(lrTracks(a.id).length) add(a.title, lrTracks(a.id).map(t=> t.title).join(', '), ()=> setMode(a.id)); },
  };
});
/* the grouped areas have no hub of their own any more: an old link such as #/llm opens the group's hub (#/ai) */
LR_AREAS.filter(a=> a.under).forEach(a=>{ PAGES[a.id] = {el:'#hub', tab:a.under, render(){ setTimeout(()=> setMode(a.under)); }}; });
/* PAGES hides every other page's element; several hubs share #hub, so keep it visible on any hub */
lrOn('mode', ()=>{ const hub = $('#hub'); if(hub) hub.hidden = !(LR_AREA[mode] && LR_AREA[mode].hub); document.body.dataset.area = lrAreaOf(mode);
  /* a page that names a grouped area ('llm') as its tab lights the group's tab ('ai') */
  const t = PAGES[mode] && PAGES[mode].tab, g = t && LR_AREA[t] && LR_AREA[t].under;
  if(g) document.querySelectorAll('.modes .tab').forEach(b=>{ b.setAttribute('aria-selected', b.dataset.mode===g); b.tabIndex = b.dataset.mode===g ? 0 : -1; });
});
/* tracks also appear on the home page's track list, after the built-in four */
function lrHomeTracks(start){
  const all = LR_AREAS.flatMap(a=> lrTracks(a.id));
  return all.map((t, i)=> lrTrackRow(t, start + i).replace('data-lr-track', 'id="home-tr-' + esc(t.id) + '" data-lr-track'));
}
lrAreaTabs();
window.LR_CATALOG = { track: lrTrack, tracks: lrTracks, all: ()=> CATALOG.slice(), back: lrAreaBack, go: m=> setMode(m) };

/* 07b-access.js: which content is free and which is premium, in one place.

   The pricing the owner chose (2026-12-05): Python and Java are free. DSA and System Design are premium (one
   purchase), with free previews: the DSA Foundations module, the first four Easy Important 150 problems, the first
   four System Design concepts and the URL shortener problem. Interview questions follow the topic they test.

   Nothing on the site is locked yet: purchases and the server-side locks are a later phase, so LR_LOCKS_ON is false
   and every learner can open everything, exactly as the rest of the site behaves today. Tony (the AI mentor) asks
   lrCanSee() before it retrieves, quotes or links anything, so the day the locks go on (and premium content stops
   being sent to browsers that have not bought it), Tony cannot leak it either. Modules added through the learning
   catalog say their tier with `tier:'free'|'premium'` on their lrTrack() entry or per knowledge item. */
const LR_LOCKS_ON = false;
/* a preview switch: turns the locks on in this tab only, so the free experience (and Tony's limits in it) can be
   checked before purchases exist. It can only hide more, never unlock anything. */
let lrPreviewLocks = false;
function lrTierOf(kind, id){
  if(kind==='lesson' || kind==='problem') return 'free';                       /* Python and Java courses */
  /* the free lists come from LR_META (build.py works them out from the content), so this answers before a track loads:
     DSA Foundations lessons, the first four Easy Important 150 problems, concepts and AI SD items marked `free = true`
     in their catalogs (by id, so reordering cannot change it) and the URL shortener */
  if(kind==='dsa' || kind==='i150' || kind==='sd') return LR_META.free[kind].includes(id) ? 'free' : 'premium';
  if(kind==='build') return id==='url-shortener' ? 'free' : 'premium';         /* the playground challenge of the same problem */
  if(kind==='iq'){ const t = String(id).split('-')[0]; return t==='pyq' || t==='jq' ? 'free' : 'premium'; }           /* pyq- Python, jq- Java, dq- DSA, sq- System Design */
  return 'free';
}
/* does this learner have Full Access? Only a real purchase record can say yes; none exists yet, so this is only asked
   while LR_LOCKS_ON is true */
function lrHasFullAccess(){ return false; }
function lrCanSee(kind, id, tier){
  if(!LR_LOCKS_ON && !lrPreviewLocks) return true;
  return (tier || lrTierOf(kind, id))==='free' || lrHasFullAccess();
}
window.LR_ACCESS = { tierOf: lrTierOf, canSee: lrCanSee, previewLocks(on){ lrPreviewLocks = !!on; } };

/* 07c-practice-hub.js: Practice (#/practice) lists every subject's exercises with the learner's progress, and each card
   opens that subject's own practice. Before this page, the Practice tab opened the Python problem list with tiles that
   sent learners off to Drills, DSA and mock interviews (owner: "everything is rerouting there, it's confusing").
   Drills and mock interviews now live under Interview; lessons keep "try it" in a side editor (10c-tryit.js).

   A subject is {id, title, blurb, kinds, hue, icon, href, ids(), and solved(id) or map}: ids() lists its problems and
   solved(id) (or `map`, a saved {id: {solved}} record) reads the learner's progress from the same keys the subject
   writes, so the counts match the subject's own page. */
const prJSON = k => { try{ return JSON.parse(store.get(k) || 'null') || {}; }catch(e){ return {}; } };
/* the problem ids come from LR_META (build.py), so every count is right before that subject's own code has loaded */
function prHubCount(S){
  const ids = S.ids();
  if(S.map){ const m = prJSON(S.map); return {n: ids.length, d: ids.filter(id=> m[id] && m[id].solved).length}; }
  return {n: ids.length, d: ids.filter(id=> S.solved(id)).length};
}
const PR_HUB = [
  { id:'py', title:'Python', blurb:'One problem for every lesson of the Python course, checked by tests in your browser.',
    kinds:'Write code · hints · step through the solution', hue:'#3D6BE0', href:'#/practice/py',
    icon:'<path d="M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"/>',
    ids:()=> LR_META.practice.py, solved:id=> store.get('cs.solved.py.' + id)==='1' },
  { id:'i150', title:'Important 150', blurb:'The interview classics, Easy to Hard, in Python or Java, with a picture of your own code running.',
    kinds:'Solve · watch the best solution · visualize my code', hue:'#7C3AED', href:'#/dsa/150',
    icon:'<rect x="3.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="14" y="13.5" width="6.5" height="6.5" rx="1.5"/><path d="M10 7.2h4.5a2.5 2.5 0 0 1 2.5 2.5v3.8"/>',
    ids:()=> LR_META.practice.i150, solved:id=> prJSON('lr.i150.' + id).solved },
  { id:'sql', title:'SQL', blurb:'Write queries against real PostgreSQL running in your browser. Checked on the data and on a changed copy of it.',
    kinds:'Queries · joins · windows · plans', hue:'#0B87C9', href:'#/sql/practice',
    icon:'<ellipse cx="12" cy="5.5" rx="7.5" ry="2.8"/><path d="M4.5 5.5v13c0 1.55 3.36 2.8 7.5 2.8s7.5-1.25 7.5-2.8v-13M4.5 12c0 1.55 3.36 2.8 7.5 2.8s7.5-1.25 7.5-2.8"/>',
    ids:()=> LR_META.practice.sql, map:'lr.sql.prob' },
  { id:'nosql', title:'NoSQL', blurb:'Commands for MongoDB, Redis and DynamoDB, run on working models of each and checked twice.',
    kinds:'Documents · keys · access patterns', hue:'#15803D', href:'#/nosql/practice',
    icon:'<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><path d="M16.5 13v7M13 16.5h7"/>',
    ids:()=> LR_META.practice.nosql, map:'lr.nosql.prob' },
  { id:'ml', title:'Machine Learning', blurb:'Tune a model in the Playground until it meets the goal on fresh data, or write one ML function in Python.',
    kinds:'Playground challenges · code exercises', hue:'#C98A0B', href:'#/learnml/practice',
    icon:'<circle cx="5" cy="7" r="2"/><circle cx="5" cy="17" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="7" r="2"/><circle cx="19" cy="17" r="2"/><path d="M7 7.8l3.2 3M7 16.2l3.2-3M13.8 11l3.4-3M13.8 13l3.4 3"/>',
    ids:()=> LR_META.practice.mlch.map(id=> 'ch.' + id).concat(LR_META.practice.mlcode.map(id=> 'code.' + id)), solved:id=> prJSON('lr.ml.' + id).solved },
  { id:'llm', title:'LLMs and AI Engineering', blurb:'Prompts, sampling, tokenizers, retrieval, tool calls and guardrails, judged by the course’s own small models.',
    kinds:'Prompts · RAG · agents · schemas', hue:'#DB2777', href:'#/llms/practice',
    icon:'<path d="M5 5.5h14a1.5 1.5 0 0 1 1.5 1.5v8a1.5 1.5 0 0 1-1.5 1.5h-7l-4.5 3.5v-3.5H5A1.5 1.5 0 0 1 3.5 15V7A1.5 1.5 0 0 1 5 5.5z"/><path d="M8 10.2h8M8 12.8h5"/>',
    ids:()=> LR_META.practice.llm, map:'lr.llm.prob' },
  { id:'sd', title:'System Design', blurb:'Build a system in the Architecture Playground and send it traffic until every check in the brief passes.',
    kinds:'Design challenges · traffic tests · cost', hue:'#C2410C', href:'#/build/challenges',
    icon:'<rect x="3" y="4" width="7" height="6" rx="1.5"/><rect x="14" y="4" width="7" height="6" rx="1.5"/><rect x="8.5" y="14" width="7" height="6" rx="1.5"/><path d="M6.5 10v2h11v-2M12 12v2"/>',
    ids:()=> LR_META.practice.sd, solved:id=> prJSON('lr.build.ch.' + id + '.p').solved },
];
function prHubCard(S){
  const {n, d} = prHubCount(S), pct = n ? d / n : 0;
  const cta = !d ? 'Start' : d===n ? 'Review' : 'Continue';
  return `<li><a class="ph-card" href="${S.href}" data-ph="${S.id}" style="--k:${S.hue}">
    <span class="ph-ico" aria-hidden="true"><svg class="ico" viewBox="0 0 24 24">${S.icon}</svg></span>
    <span class="ph-b"><b class="ph-t">${esc(S.title)}</b><span class="ph-s">${esc(S.blurb)}</span><span class="ph-k">${esc(S.kinds)}</span></span>
    <span class="ph-m"><span class="ph-n"><b class="tnum">${d}</b> of <span class="tnum">${n}</span> solved</span>
      <span class="ph-bar" aria-hidden="true"><i style="width:${(100*pct).toFixed(1)}%"></i></span>
      <span class="ph-go">${cta}<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span></span>
  </a></li>`;
}
function renderPracticeHub(){
  const box = $('#pr-list');
  const counts = PR_HUB.map(prHubCount), rows = PR_HUB.filter((S, i)=> counts[i].n > 0), all = counts.reduce((a, c)=> a + c.n, 0), done = counts.reduce((a, c)=> a + c.d, 0);
  box.innerHTML = `<div class="pset-in ph"><div class="ph-top"><div><h1>Practice</h1>
      <p class="pset-sub">Every subject’s exercises in one place. Pick a subject: its problems open in its own workspace, checked the same way as in the lessons.</p></div>
      <div class="ph-all"><span><b class="tnum">${done}</b> of <span class="tnum">${all}</span> exercises solved</span><span class="bar"><i style="width:${all ? (100*done/all).toFixed(1) : 0}%"></i></span></div></div>
    <ul class="ph-grid" role="list">${rows.map(prHubCard).join('')}</ul>
    <p class="ph-foot">Timed drills and mock interviews are under <a href="#/interview" data-ph-iv>Interview</a>.</p></div>`;
}
/* The cards and back links are real links (open in a new tab, copy the address); a plain click routes in place. */
document.addEventListener('click', e=>{
  const a = e.target.closest && e.target.closest('a[data-ph], a[data-ph-hub], a[data-ph-iv]');
  if(!a || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  const h = a.getAttribute('href');
  if(location.hash!==h) history.pushState(null, '', h);
  routeApply(h); window.scrollTo(0, 0);
});

/* 07d-meta.js: what the shell knows about the tracks before their bundles arrive (Phase 2, B2). LR_META is written
   by build.py from the same content the bundles carry: course chapters and lesson titles, System Design, DSA and
   Important 150 titles, every practice problem id and the free previews. Home, search and the Practice hub read it,
   so their counts and titles are right without fetching a track. The progress keys below are the ones the tracks
   themselves write, kept here so both sides read the same thing. */
const coLangName = lg => lg==='java' ? 'Java' : 'Python';
function coDone(id){ return store.get('lr.course.done.'+id)==='1'; }
const solvedKey = id => 'cs.solved.py.' + id;
const isSolved = id => store.get(solvedKey(id)) === '1';
/* course lessons from LR_META: [{id, title, name, c: chapter, lg}] */
function metaLessons(lg){ return [].concat(...LR_META.course[lg].map(c=> c.lessons.map(([id, title, name])=> ({id, title, name, c, lg})))); }
function metaLesson(id){ for(const lg of ['py','java']){ const l = metaLessons(lg).find(x=> x.id===id); if(l) return l; } return null; }
function metaSd(id){ return LR_META.sd.concepts[id] ? {title: LR_META.sd.concepts[id], kind:'concept'} : LR_META.sd.problems[id] ? {title: LR_META.sd.problems[id], kind:'problem'} : null; }
/* each track's own progress records, read here so My Plan, Home and search can tell what is done without the track's
   code: DSA lessons (27-dsa.js), Important 150 (29-i150.js), System Design labs (20-ops.js), Playground challenges
   and the daily fix (24d-challenges.js, 24e-challenge-modes.js) */
const dsP = id => { try{ return JSON.parse(store.get('lr.dsa.' + id) || 'null') || {}; }catch(e){ return {}; } };
const dsDone = id => !!dsP(id).watched;  /* questions are optional: watching to the end completes a lesson */
const ivP = id => { try{ return JSON.parse(store.get('lr.i150.' + id) || 'null') || {}; }catch(e){ return {}; } };
const ivSolved = id => !!ivP(id).solved;
const chKey = (id, k)=> 'lr.build.ch.' + id + '.' + k;
function chP(id){ try{ return JSON.parse(store.get(chKey(id, 'p')) || 'null') || {}; }catch(e){ return {}; } }
const CH_LEVELS = [['easy', 'Easy'], ['medium', 'Medium'], ['hard', 'Hard']];
function chLevelName(l){ return (CH_LEVELS.find(x=> x[0]===l) || [l, l])[1]; }
const opKey = id=> 'lr.op.' + id;
function opSaved(id){ try{ return JSON.parse(store.get(opKey(id)) || '{}'); }catch(e){ return {}; } }
const chJSON = (k, d)=>{ try{ const v = JSON.parse(store.get(k) || 'null'); return v==null ? d : v; }catch(e){ return d; } };
function chDailyLog(){ const L = chJSON(CH_DAILY_KEY, {}); return L && typeof L==='object' && !Array.isArray(L) ? L : {}; }
const CH_DAILY_KEY = 'lr.build.daily', CH_DAILY_D = 'lr.build.daily.d', CH_IVLOG = 'lr.build.ivlog';

/* 07e-refs.js: links to site content in text (Tony's replies, interview questions' "see" lists, the interviewer's
   notes) and the small, safe Markdown they are written in. Titles come from LR_META (07d-meta.js), so a reference
   shows before the track it opens has loaded; following it fetches that track (00f-late.js). */
const cxJ = (k, d)=>{ try{ const v = JSON.parse(store.get(k) || 'null'); return v==null ? d : v; }catch(e){ return d; } };
function cxRef(kind, id){
  const M = LR_META, T = M.titles;
  if(kind==='i150' && M.i150[id]) return {t:M.i150[id], go: ()=> ivOpen(id)};
  if(kind==='dsa' && M.dsa[id]) return {t:M.dsa[id], go: ()=> dsOpen(id)};
  if(kind==='sd' && id==='evolution') return {t:'From one server to millions of users', go: ()=> lrGo('#/system-design/evolution')};
  if(kind==='sd'){ const it = metaSd(id); if(it) return {t:it.title, go: ()=> sdOpen(id)}; }
  if(kind==='lesson'){ const f = metaLesson(id); if(f) return {t:f.name || f.title, go: ()=>{ if(lang!==f.lg) setLang(f.lg); coOpen(id); }}; }
  if(kind==='problem'){ const p = M.pyprob.find(x=> x[0]===id); if(p) return {t:p[1], go: ()=> openProblem(id)}; }
  if(kind==='build' && T.build[id]) return {t:T.build[id], go: ()=> chOpen(id)};
  if(kind==='sql' && T.sql[id]) return {t:T.sql[id], go: ()=> sqGo('learn', id)};
  if(kind==='sqlp' && T.sqlp[id]) return {t:T.sqlp[id], go: ()=> lrWith('sql', ()=>{ sqlPracticeOpen(id); sqGo('practice'); })};
  if(kind==='nosql' && T.nosql[id]) return {t:T.nosql[id], go: ()=> nqOpen(id)};
  if(kind==='nqp' && T.nqp[id]) return {t:T.nqp[id], go: ()=> nqOpenProblem(id)};
  if(kind==='llm' && T.llm[id]) return {t:T.llm[id], go: ()=> lmOpen(id)};
  if(kind==='ml' && T.ml[id]) return {t:T.ml[id], go: ()=> mlOpen(id)};
  if(kind==='mlx' && T.mlx[id]) return {t:T.mlx[id], go: ()=> mlChOpen(id)};
  /* interview questions: shown where the Interview section is loaded (its pages, the mock interview, Tony) */
  if(kind==='iq' && typeof IQ_BY!=='undefined' && IQ_BY[id]) return {t:IQ_BY[id].q.replace(/`/g, ''), go: ()=> lrWith('interview', ()=>{ iq.topic = IQ_BY[id].topic; setMode('interview'); iqOpen(id); })};
  /* catalog modules: Tony's passage title when Tony is loaded (33-tony-kb.js), else the track */
  if(kind==='track' && typeof tkOpen==='function') return tkOpen(kind + '/' + id);
  if(kind==='track'){ const t = CATALOG.find(x=> x.id===id.split(':')[0]); if(t) return {t:t.title, go: ()=> lrOpenTrack(t.id)}; }
  return null;
}
/* ---------- small, safe Markdown for replies: escape first, then a few constructs ---------- */
function cxInline(t){
  return esc(t)
    .replace(/`([^`\n]+)`/g, (m, c)=> `<code>${c}</code>`)
    .replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>')
    .replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s).,;:!?]|$)/g, '$1<i>$2</i>')
    .replace(/\[([^\]\n]+)\]\(lr:([a-z0-9]+)\/([^)\s]+)\)/g, (m, label, k, id)=>{ const r = cxRef(k, id); return r ? `<button type="button" class="cx-ref" data-ref="${esc(k)}/${esc(id)}">${label}<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>` : label; })
    .replace(/\[([^\]\n]+)\]\((https:\/\/[^)\s"]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
}
function cxMd(src){
  const lines = String(src).replace(/\r/g, '').split('\n'), out = [];
  let i = 0;
  while(i < lines.length){
    const l = lines[i];
    const fence = l.match(/^\s*```\s*([\w+#-]*)/);
    if(fence){
      const lg = /^(py|python)$/i.test(fence[1]) ? 'py' : /^java$/i.test(fence[1]) ? 'java' : '', body = [];
      i++; while(i < lines.length && !/^\s*```/.test(lines[i])) body.push(lines[i++]); i++;
      out.push(`<div class="cx-code"><div class="cx-code-h"><span>${esc(fence[1] || 'code')}</span><button type="button" class="cx-copy">Copy</button></div><pre>${body.map(t=> lg ? dsHl(t, lg) : esc(t)).join('\n')}</pre></div>`);
      continue;
    }
    if(/^\s*$/.test(l)){ i++; continue; }
    const h = l.match(/^(#{1,4})\s+(.*)$/);
    if(h){ out.push(`<h4>${cxInline(h[2])}</h4>`); i++; continue; }
    if(/^\s*([-*]|\d+[.)])\s+/.test(l)){
      const ordered = /^\s*\d/.test(l), items = [];
      while(i < lines.length && /^\s*([-*]|\d+[.)])\s+/.test(lines[i])){ let it = lines[i].replace(/^\s*([-*]|\d+[.)])\s+/, ''); i++; while(i < lines.length && /^\s{2,}\S/.test(lines[i]) && !/^\s*([-*]|\d+[.)])\s+/.test(lines[i])) it += ' ' + lines[i++].trim(); items.push(`<li>${cxInline(it)}</li>`); }
      out.push(ordered ? `<ol>${items.join('')}</ol>` : `<ul>${items.join('')}</ul>`); continue;
    }
    if(/^\s*\|.*\|\s*$/.test(l) && i + 1 < lines.length && /^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1])){
      const row = s=> s.trim().replace(/^\||\|$/g, '').split('|').map(c=> c.trim());
      const head = row(l); i += 2; const rows = [];
      while(i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) rows.push(row(lines[i++]));
      out.push(`<div class="cx-tbl"><table><thead><tr>${head.map(c=> `<th>${cxInline(c)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=> `<tr>${r.map(c=> `<td>${cxInline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`); continue;
    }
    if(/^>\s?/.test(l)){ const q = []; while(i < lines.length && /^>\s?/.test(lines[i])) q.push(lines[i++].replace(/^>\s?/, '')); out.push(`<blockquote>${cxInline(q.join(' '))}</blockquote>`); continue; }
    const para = [l]; i++;
    while(i < lines.length && !/^\s*$/.test(lines[i]) && !/^\s*(```|#{1,4}\s|[-*]\s|\d+[.)]\s|>|\|)/.test(lines[i])) para.push(lines[i++]);
    out.push(`<p>${cxInline(para.join('\n')).replace(/\n/g, '<br>')}</p>`);
  }
  return out.join('');
}
function cxWireMd(el){
  el.querySelectorAll('.cx-ref').forEach(b=> b.onclick = ()=>{ const [k, ...rest] = b.dataset.ref.split('/'), r = cxRef(k, rest.join('/')); if(r) r.go(); });
  el.querySelectorAll('.cx-copy').forEach(b=> b.onclick = ()=>{ const t = b.closest('.cx-code').querySelector('pre').textContent;
    const done = ()=>{ b.textContent = 'Copied'; setTimeout(()=>{ b.textContent = 'Copy'; }, 1500); };
    if(navigator.clipboard) navigator.clipboard.writeText(t).then(done, ()=>{ b.textContent = 'Select and copy'; }); });
}

const CX_ICON = {
  send:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
  stop:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="1.5"/></svg>',
  plus:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  gear:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  x:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  back:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>',
  clock:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 8v4l2.5 2.5"/></svg>',
};

/* 10-auth.js: Log in and sign up pages, the account menu, and progress sync.
   Accounts are Google accounts through Amazon Cognito when the site serves /config/accounts.json (written by the
   AWS deploy from the learnersroom-accounts stack, see infra/aws/README.md). Progress then lives in the learner's
   account and follows them to every device. Without that file (GitHub Pages, a copy opened from disk) accounts
   fall back to profiles on this device: a name only, no password, and progress kept in this browser only.
   Which keys are a learner's, and how switching learner keeps them apart, is in 00b-learner.js. */

const Auth = (()=>{
  let user = null, cfg = null, elsewhere = null, ready = null, sync = {state:'idle', at:0}, access = null;
  const subs = [];
  const emit = ()=> subs.forEach(f=>f(user));
  /* what follows a learner between devices (LR_KEYS.sync in 00b-learner.js) */
  const SYNC = LR_SYNC;
  const progressKeys = ()=> Object.fromEntries(Object.entries(lrMineKeys()).filter(([k])=> SYNC.test(k)));
  const drop = lrDrop;
  const localErr = m => { const e = new Error(m); e.friendly = m; return e; };

  /* ---- Google accounts through Amazon Cognito (authorization code flow with PKCE; the site holds no secret) ----
     The refresh token never reaches this page (LR-SEC-003): the site's own /api/v1/session (infra/cdk/lambda/session,
     through CloudFront) trades the one-time code for tokens and keeps the refresh token in an HttpOnly cookie.
     The page holds the 1-hour access and id tokens in memory only, and asks the session for fresh ones when they run
     out or the page loads. lr.cloud.who keeps who is signed in (name, email, picture; no token) for the header. */
  const WHO = 'lr.cloud.who', META = 'lr.cloud.sync', FLOW = 'lr.cloud.flow', ASK = 'lr.cloud.ask';
  let tok = null;   /* {access, exp}: memory only */
  /* before LR-SEC-003 the tokens, refresh token included, sat in localStorage under lr.cloud.auth: remove them
     (the learner signs in again once; their progress is in the account and in this browser) */
  try{ localStorage.removeItem('lr.cloud.auth'); }catch(e){}
  const readJSON = k => { try{ return JSON.parse(store.get(k) || 'null'); }catch(e){ return null; } };
  const b64url = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
  const randomText = n => b64url(crypto.getRandomValues(new Uint8Array(n)));
  const claimsOf = jwt => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(jwt.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')), c=>c.charCodeAt(0))));
  const userOf = idToken => { const c = claimsOf(idToken); return {uid:c.sub, name:c.name || (c.email||'').split('@')[0], email:c.email, photo:c.picture || null}; };
  const redirectUri = ()=> cfg.site + '/';
  /* meta = {sub, seen, dirty}: the newest server time pulled, and the keys changed here that the account does not have yet */
  const meta = ()=> readJSON(META) || {sub:null, seen:0, dirty:{}};
  const setMeta = m => store.set(META, JSON.stringify(m));
  let applying = false, pushT = null, pushing = null, again = false, pulledAt = 0;
  const setSync = st => { sync = {state:st, at:Date.now()}; document.dispatchEvent(new CustomEvent('lr-sync')); };

  async function loadConfig(){
    try{
      const r = await fetch('config/accounts.json', {cache:'no-cache'});
      if(!r.ok || !/json/.test(r.headers.get('content-type') || '')) return;   /* no accounts stack yet: browser-only */
      const c = await r.json();
      if(!c || !/^https:\/\//.test(c.site || '') || !c.clientId || !c.authDomain || !/^https:\/\//.test(c.api || '') || !/^\/api\//.test(c.session || '')) throw new Error('config/accounts.json is missing site, clientId, authDomain, api or session');
      if(c.site.replace(/\/$/,'') !== location.origin){ elsewhere = c.site.replace(/\/$/,''); return; }
      cfg = Object.assign({}, c, {site: c.site.replace(/\/$/,''), api: c.api.replace(/\/$/,'')});
    }catch(e){ console.warn('Google accounts are off: the account settings could not be read', e); }
  }
  /* the sign-in session on the site's own address: start (code -> tokens + cookie), refresh (cookie -> tokens), end */
  async function session(op, body){
    let r;
    try{ r = await fetch(cfg.session + '/' + op, {method:'POST', credentials:'same-origin', cache:'no-store', headers:{'content-type':'application/json'}, body:JSON.stringify(body || {})}); }
    catch(e){ const x = localErr('Could not reach the sign-in service. Check your connection.'); x.offline = true; throw x; }
    const j = await r.json().catch(()=>({}));
    if(!r.ok){ const x = localErr(j.error==='invalid_grant' ? 'Your sign-in has ended. Please continue with Google again.' : 'Signing in did not work. Please try again.'); x.code = j.error; throw x; }
    return j;
  }
  const keepTokens = j => { tok = {access:j.access_token, exp:Date.now() + (j.expires_in - 120)*1000}; user = userOf(j.id_token); store.set(WHO, JSON.stringify(user)); };
  async function accessToken(){
    if(!readJSON(WHO)) throw localErr('You are not signed in.');
    if(tok && Date.now() < tok.exp) return tok.access;
    try{ keepTokens(await session('refresh')); return tok.access; }
    catch(e){ if(e.code==='invalid_grant') ended(); throw e; }
  }
  /* the refresh token expired or was revoked: this browser's progress stays as a guest's, to join whoever signs in next */
  function ended(){
    drop(WHO); drop(META); tok = null; user = null; access = null; emit();
    toast('Your sign-in has ended, so progress is only saved in this browser for now. Log in with Google to keep saving it to your account.');
  }
  async function api(method, path, body){
    let r;
    for(let i = 0; i < 2; i++){
      const a = await accessToken();
      try{ r = await fetch(cfg.api + path, {method, headers:Object.assign({authorization:'Bearer ' + a}, body ? {'content-type':'application/json'} : {}), body: body ? JSON.stringify(body) : undefined}); }
      catch(e){ const x = localErr('offline'); x.offline = true; throw x; }
      if(r.status!==401) break;
      if(tok) tok.exp = 0;   /* refresh once and try again */
    }
    const j = await r.json().catch(()=>({}));
    if(!r.ok){ const x = localErr(`The ${/^\/v1\/java\//.test(path) ? 'Java runner' : 'progress service'} answered ${r.status}${j.error ? ': ' + j.error : ''}`); x.status = r.status; throw x; }
    return j;
  }

  /* Free Member or Full Access Member: only the server knows (the payment webhook writes it) */
  async function loadAccess(){
    try{ const r = await api('GET', '/v1/me'); access = r.access==='full' ? 'full' : 'free'; emit(); }
    catch(e){ console.warn('Could not read the account’s access level', e); }
  }
  /* every change to a synced key while signed in is marked, then saved to the account two seconds later */
  const plainSet = store.set;
  store.set = (k, v)=>{
    plainSet.call(store, k, v);
    if(cfg && user && !applying && SYNC.test(k)){ const m = meta(); m.dirty[k] = 1; setMeta(m); clearTimeout(pushT); pushT = setTimeout(push, 2000); }
  };
  async function push(){
    if(!cfg || !user) return;
    if(pushing){ again = true; return pushing; }
    clearTimeout(pushT);
    pushing = (async()=>{
      try{
        const keys = Object.keys(meta().dirty);
        if(!keys.length){ setSync('saved'); return; }
        setSync('saving');
        let skipped = [];
        for(let i = 0; i < keys.length; ){
          /* batches stay well under the service's limits: 300 items and about 3 MB a request */
          const set = {}; let n = 0, size = 0;
          for(; i < keys.length && n < 300 && size < 3e6; i++){ const v = store.get(keys[i]); if(v!==null){ set[keys[i]] = v; n++; size += v.length; } }
          const r = await api('PUT', '/v1/progress', {set});
          skipped = skipped.concat(r.skipped || []);
          const m = meta();
          Object.keys(set).forEach(k=>{ if(store.get(k)===set[k] && !(r.skipped || []).includes(k)) delete m.dirty[k]; });
          keys.slice(0, i).forEach(k=>{ if(store.get(k)===null) delete m.dirty[k]; });
          setMeta(m);
        }
        if(skipped.length){ console.warn('Too large to save to the account', skipped); toast(`${skipped.length} saved item${skipped.length===1 ? ' is' : 's are'} too large for your account, so ${skipped.length===1 ? 'it stays' : 'they stay'} in this browser only.`); }
        setSync(skipped.length ? 'partial' : 'saved');
      }catch(e){
        console.warn('Saving progress to the account failed', e);
        setSync(e.offline ? 'offline' : 'error');
        if(user){ clearTimeout(pushT); pushT = setTimeout(push, 30000); }
      }finally{
        pushing = null;
        if(again){ again = false; push(); }
      }
    })();
    return pushing;
  }
  /* brings in what other devices saved since the last pull; a key changed here and not yet saved keeps this device's value */
  async function pull(){
    const m = meta(), r = await api('GET', '/v1/progress?since=' + m.seen);
    const m2 = meta(); let seen = m2.seen, changed = 0;
    applying = true;
    try{ Object.entries(r.items || {}).forEach(([k, it])=>{ seen = Math.max(seen, it.t); if(!m2.dirty[k] && SYNC.test(k) && store.get(k)!==it.v){ store.set(k, it.v); changed++; } }); }
    finally{ applying = false; }
    m2.seen = seen; setMeta(m2); pulledAt = Date.now();
    return changed;
  }
  /* The first sign-in on a device joins this browser's progress with the account's:
     items only here go up, items only in the account come down, and an item in both is combined
     (lists joined, records merged, the larger number kept); a plain text such as a code draft keeps the account's copy. */
  function combine(remote, local){
    let a, b; try{ a = JSON.parse(remote); b = JSON.parse(local); }catch(e){ return remote; }
    const join = (x, y)=>{
      if(Array.isArray(x) && Array.isArray(y)) return x.concat(y.filter(v=> typeof v==='object' ? !x.some(w=> JSON.stringify(w)===JSON.stringify(v)) : !x.includes(v)));
      if(x && y && typeof x==='object' && typeof y==='object' && !Array.isArray(x) && !Array.isArray(y)){ const o = Object.assign({}, y, x); Object.keys(y).forEach(k=>{ if(k in x) o[k] = join(x[k], y[k]); }); return o; }
      if(typeof x==='number' && typeof y==='number') return Math.max(x, y);
      if(typeof x==='boolean' && typeof y==='boolean') return x || y;
      return x;
    };
    return JSON.stringify(join(a, b));
  }
  async function finishSignIn(q){
    let flow = null; try{ flow = JSON.parse(sessionStorage.getItem(FLOW) || 'null'); sessionStorage.removeItem(FLOW); }catch(e){}
    history.replaceState(null, '', location.pathname + (flow && /^#\//.test(flow.back || '') ? flow.back : ''));
    if(q.get('error')){
      throw localErr(q.get('error')==='access_denied' ? 'Signing in with Google was cancelled.' : `Google sign-in did not finish (${q.get('error_description') || q.get('error')}).`);
    }
    if(!flow || flow.state!==q.get('state')) throw localErr('That sign-in link is out of date. Please press Continue with Google again.');
    keepTokens(await session('start', {code:q.get('code'), verifier:flow.verifier, redirect_uri:redirectUri()}));
    setMeta({sub:user.uid, seen:0, dirty:{}});
    let remote;
    try{ remote = (await api('GET', '/v1/progress?since=0')).items || {}; }
    catch(e){ await session('end').catch(()=>{}); drop(WHO); drop(META); tok = null; user = null; throw localErr('Signed in, but your saved progress could not be read, so nothing was changed. Please try again in a minute.'); }
    /* a profile of this device being moved to Google sign-in (moveOld) is in the plain keys: its work joins the account,
       and the profile, now empty, leaves the list. Otherwise this account's own box on this browser comes back: what
       stayed here at its last sign-out (Tony's conversations). An old browser-only account made with the same email
       is NOT joined here: a matching email does not show it is this learner's, so the page asks first (askSameEmail). */
    const s = lrRaw(LR_SESSION);
    if(s){ const all = users(); delete all[s]; store.set(LS_USERS, JSON.stringify(all)); lrSetSession(''); }
    else {
      lrRestore('g.' + user.uid, (box, here)=> combine(here, box));
      if(user.email && users()[user.email]) try{ sessionStorage.setItem(ASK, user.email); }catch(e){}
    }
    const local = progressKeys(), dirty = {};
    let seen = 0;
    applying = true;
    try{
      Object.entries(remote).forEach(([k, it])=>{
        seen = Math.max(seen, it.t);
        if(!SYNC.test(k)) return;
        if(k in local && local[k]!==it.v){ const v = combine(it.v, local[k]); store.set(k, v); if(v!==it.v) dirty[k] = 1; }
        else store.set(k, it.v);
      });
      Object.keys(local).forEach(k=>{ if(!(k in remote)) dirty[k] = 1; });
    }finally{ applying = false; }
    setMeta({sub:user.uid, seen, dirty});
    await push();
    return {came: Object.keys(remote).length, went: Object.keys(dirty).length};
  }

  /* ---- profiles on this device (no Google sign-in here) ----
     lr.users = {<id>: {name, created}}; lr.session = the id signed in now ('' for the guest). A profile has no password:
     it keeps learners apart on a shared browser, it does not protect anything from someone using the same browser,
     and the page says so. Profiles made before had a password (one SHA-256 hash): migrate() drops the hash and the
     salt and keeps the profile, its id (the email it was made with) and its saved work.
     Before it changes anything it writes a versioned backup, lr.bak.profiles.1 = {v:1, at, from, users:{id:{name,
     created}}, session}, with no hash or salt in it, and marks the browser lr.schema = '2'. If lr.users is later lost
     or unreadable, the list comes back from that backup. Going back to the older release is covered by
     tools/rollback/ (its reader accepts a profile with no password); the saved work itself is never touched here. */
  const LS_USERS = 'lr.users', LS_SESSION = LR_SESSION, LS_BAK = 'lr.bak.profiles.1', LS_SCHEMA = 'lr.schema';
  const users = ()=>{ try{ const u = JSON.parse(store.get(LS_USERS) || '{}'); return u && typeof u==='object' && !Array.isArray(u) ? u : {}; }catch(e){ return {}; } };
  const nameOf = id => (users()[id] || {}).name || 'Learner';
  (function migrate(){
    const plain = u => ({name: (u && u.name) || 'Learner', created: (u && +u.created) || 0});
    let bak = null;
    try{ bak = JSON.parse(store.get(LS_BAK) || 'null'); }catch(e){}
    const okBak = bak && bak.v===1 && bak.users && typeof bak.users==='object';
    let raw = store.get(LS_USERS), broken = false;
    if(raw){ try{ const u = JSON.parse(raw); broken = !u || typeof u!=='object' || Array.isArray(u); }catch(e){ broken = true; } }
    if((!raw || broken) && okBak && Object.keys(bak.users).length){
      const back = {};
      Object.entries(bak.users).forEach(([id, u])=>{ back[id] = plain(u); });
      store.set(LS_USERS, JSON.stringify(back));
      store.set(LS_SCHEMA, '2');
      return;
    }
    const all = users();
    const old = Object.values(all).some(u=> u && typeof u==='object' && ('hash' in u || 'salt' in u));
    if(!old){ if(Object.keys(all).length && store.get(LS_SCHEMA)!=='2') store.set(LS_SCHEMA, '2'); return; }
    const clean = {};
    Object.entries(all).forEach(([id, u])=>{ clean[id] = plain(u); });
    if(!okBak) store.set(LS_BAK, JSON.stringify({v:1, at: Date.now(), from: 'password profiles (SHA-256), release d0f4f8b', users: clean, session: store.get(LS_SESSION) || ''}));
    store.set(LS_USERS, JSON.stringify(clean));
    store.set(LS_SCHEMA, '2');
    try{ if(!sessionStorage.getItem('lr.flash')) sessionStorage.setItem('lr.flash', 'Profiles on this browser no longer use passwords. Each profile’s progress stays separate, but anyone using this browser can open any profile.'); }catch(e){}
  })();
  const profileList = ()=> Object.entries(users()).map(([id, u])=> ({id, name: u.name || 'Learner', created: u.created || 0})).sort((a, b)=> a.created - b.created);
  return {
    get user(){ return user; },
    get cloud(){ return !!cfg; },
    get elsewhere(){ return elsewhere; },
    get sync(){ return sync; },
    get access(){ return cfg && user ? access : null; },
    /* the Java runner (infra/java-runner) sits behind the same API when the accounts stack switched it on */
    get java(){ return !!(cfg && cfg.java==='on'); },
    get ready(){ return ready; },
    async javaRun(op, body){ await ready; if(!cfg || cfg.java!=='on') throw localErr('The Java runner is not switched on.'); return api('POST', '/v1/java/' + op, body); },
    /* profiles kept on this browser; with Google sign-in on, these are the ones that can still be moved to it */
    get profiles(){ return profileList(); },
    get oldAccounts(){ return profileList(); },
    /* the guest's own work in the plain keys, offered to a profile the guest adds */
    get guestWork(){ return !lrRaw(LR_SESSION) ? Object.keys(lrMineKeys()).filter(k=> k!=='lr.last' && k!=='cs.lang').length : 0; },
    onChange(f){ subs.push(f); },
    init(){
      ready = (async()=>{
        await loadConfig();
        if(!cfg){
          const s = lrRaw(LS_SESSION), u = s && users()[s];
          user = u ? {uid:s, name:u.name || 'Learner', email:'', local:true} : null; emit(); return;
        }
        const q = new URLSearchParams(location.search);
        if(q.has('code') || q.has('error')){
          emit(); toast('Signing you in…');
          try{ const r = await finishSignIn(q); authReload(`Signed in as ${user.name}. ` + (r.went ? 'This browser’s progress is now saved to your account.' : r.came ? 'Your progress is back.' : 'Your progress will be saved to your account as you learn.')); }
          catch(e){ console.warn('Google sign-in failed', e); emit(); openAuth('login'); authError(e.friendly || 'Signing in did not work. Please try again.'); }
          return;
        }
        const w = readJSON(WHO);
        if(w && w.uid) user = {uid:w.uid, name:w.name, email:w.email, photo:w.photo || null};
        emit();
        if(!user) return;
        loadAccess();
        try{ if(await pull()) authReload('Brought in the progress you saved on another device.'); else push(); }
        catch(e){ console.warn('Could not read progress from the account', e); setSync(e.offline ? 'offline' : 'error'); }
      })();
      document.addEventListener('visibilitychange', ()=>{
        if(!cfg || !user) return;
        if(document.visibilityState==='hidden') push();
        else if(Date.now() - pulledAt > 60000) pull().then(n=>{ if(n) authReload('Brought in the progress you saved on another device.'); }, e=> console.warn('Could not read progress from the account', e));
      });
      return ready;
    },
    /* Continue with Google: off to Google's sign-in page, then back to /?code=... (finishSignIn) */
    async google(){
      await ready;
      if(!cfg) throw localErr('Google sign-in is not available on this address.');
      const verifier = randomText(48), state = randomText(18);
      const challenge = b64url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))));
      const back = /^#\/(login|signup)$/.test(location.hash) ? authBack : location.hash;
      sessionStorage.setItem(FLOW, JSON.stringify({state, verifier, back}));
      location.assign(`https://${cfg.authDomain}/oauth2/authorize?` + new URLSearchParams({
        response_type:'code', client_id:cfg.clientId, redirect_uri:redirectUri(), identity_provider:'Google',
        scope:'openid email profile', state, code_challenge:challenge, code_challenge_method:'S256'}));
    },
    /* a profile made on this browser before Google sign-in: its work goes into the Google account the learner picks */
    async moveOld(id){
      if(!users()[id]) throw localErr('That profile is no longer on this browser.');
      if(lrRaw(LS_SESSION)!==id) lrSwitch(id);
      return this.google();
    },
    /* an old browser-only account on this browser made with the signed-in account's email. Its work joins the account
       only when the learner says so (owner's choice, 2026-12-10: before, it joined silently at sign-in). */
    get sameEmail(){ return cfg && user && user.email && users()[user.email] ? {id:user.email, name:nameOf(user.email)} : null; },
    /* asked once, after the sign-in that found it; the Log in page keeps offering it (Move to Google) until then */
    takeAsk(){ let a = null; try{ a = sessionStorage.getItem(ASK); sessionStorage.removeItem(ASK); }catch(e){} return a && this.sameEmail && this.sameEmail.id===a ? this.sameEmail : null; },
    async joinSameEmail(){
      const p = this.sameEmail; if(!p) throw localErr('That profile is no longer on this browser.');
      const before = progressKeys();
      lrRestore(p.id, (box, here)=> combine(here, box));
      const all = users(); delete all[p.id]; store.set(LS_USERS, JSON.stringify(all));
      const after = progressKeys(), m = meta(); let n = 0;
      Object.keys(after).forEach(k=>{ if(after[k]!==before[k]){ m.dirty[k] = 1; n++; } });
      setMeta(m);
      await push();
      return n;
    },
    /* a new profile; a guest adding one keeps the work done as a guest (keep), anyone else's work is parked first */
    addProfile(name, keep){
      name = String(name || '').trim().slice(0, 40);
      if(!name) throw localErr('Please type a name for the profile.');
      const all = users();
      if(Object.values(all).some(u=> (u.name || '').toLowerCase()===name.toLowerCase())) throw localErr(`A profile named ${name} is already on this browser. Open it from the list, or pick another name.`);
      let id; do{ id = 'p.' + randomText(6); }while(all[id]);
      all[id] = {name, created: Date.now()};
      store.set(LS_USERS, JSON.stringify(all));
      lrSwitch(id, keep && !lrRaw(LS_SESSION));
      return 'reload';
    },
    /* open a profile: the work on screen is parked with whoever had it, and this profile's own work comes back */
    openProfile(id){
      if(!users()[id]) throw localErr('That profile is no longer on this browser.');
      if(lrRaw(LS_SESSION)===id) return 'same';
      lrSwitch(id);
      return 'reload';
    },
    profileName: nameOf,
    async logOut(){
      if(cfg && user){
        await push();
        if(Object.keys(meta().dirty).length) throw localErr('Your latest progress is not in your account yet (you may be offline). Log out again once you are back online, so nothing is lost.');
        await session('end').catch(e=> console.warn('Could not end the sign-in session', e));
        /* synced work is in the account; what stays in this browser only (Tony's conversations) waits here, in this
           account's own box, for its next sign-in on this browser. Then the guest's work comes back. */
        lrPark('g.' + user.uid, k=> !SYNC.test(k)); lrClearMine(); lrRestore('');
        drop(WHO); drop(META); tok = null; user = null;
        try{ sessionStorage.setItem('lr.flash', 'You are logged out. Your progress is saved in your account. Tony conversations stay on this browser, put away until you sign in here again.'); }catch(e){}
        location.assign(`https://${cfg.authDomain}/logout?` + new URLSearchParams({client_id:cfg.clientId, logout_uri:redirectUri()}));
        return 'away';
      }
      if(user) lrSwitch('');
      user = null;
      return 'reload';
    },
    save: push,
    progress: progressKeys,
    syncs: k=> SYNC.test(k)
  };
})();

/* ---------------- account pages ----------------
   With Google sign-in on (Auth.cloud): Log in / Sign up continue with Google, and the Log in page lists profiles
   made on this browser before, which can be moved into a Google account.
   Without it: #/login lists the profiles on this browser and #/signup adds one (a name only). */
let authView = 'login', prevMode = 'home';
const AUTH_TEXT = {
  login: {title:'Log in', tab:'Log in', side:'Pick up right where you stopped', sub:'Continue with Google to pick up where you left off, on any device.'},
  signup:{title:'Create your account', tab:'Sign up', side:'Learn to see what your code does', sub:'Use your Google account. Your progress, notes and plan are saved to it, so they follow you to any device.'}
};
const PROFILE_TEXT = {
  login: {title:'Choose your profile', none:'No profiles on this browser yet', tab:'Profiles', side:'One browser, several learners',
          sub:'Each learner on this browser has a profile, so their lessons, notes, practice, interviews and Tony conversations stay apart.',
          sw:'Someone new? <button type="button" data-auth="signup">Add a profile</button>'},
  signup:{title:'Add a profile', tab:'Add a profile', side:'One browser, several learners',
          sub:'Just a name. Your lessons, notes and practice are kept under it on this browser.',
          sw:'Already have a profile here? <button type="button" data-auth="login">Choose it</button>'}
};
const PROFILE_NOTE = 'A profile is not a secure account: it has no password, and anyone using this browser can open it. Progress stays in this browser only; nothing is sent to a server.';
const profIni = n => (n || '?').trim().split(/\s+/).map(w=> w[0]).slice(0, 2).join('').toUpperCase();
function profileRows(list, move){
  const cur = Auth.user && Auth.user.local ? Auth.user.uid : null;
  return list.map(p=> `<li><button type="button" class="au-prof" data-${move ? 'move' : 'prof'}="${esc(p.id)}"${p.id===cur ? ' aria-current="true"' : ''}><span class="au-ini" aria-hidden="true">${esc(profIni(p.name))}</span><span class="au-pn"><b>${esc(p.name)}</b><small>${move ? 'Move its progress into your Google account' : p.id===cur ? 'Open now' : p.created ? 'Added ' + new Date(p.created).toLocaleDateString(undefined, {day:'numeric', month:'short', year:'numeric'}) : 'Made on this browser'}</small></span></button></li>`).join('');
}
function setAuthView(v){
  authView = v; const su = v==='signup', cloud = Auth.cloud, profs = Auth.profiles;
  const T = cloud ? AUTH_TEXT[v] : PROFILE_TEXT[v];
  /* with Google sign-in, profiles made on this browser before can be moved into a Google account from the Log in page */
  const move = cloud && v==='login' && profs.length > 0, list = move || (!cloud && !su);
  $('#auth-title').textContent = !cloud && !su && !profs.length ? T.none : T.title;
  $('#auth-sub').textContent = T.sub;
  $('#auth-side-h').textContent = T.side;
  $('#seg-login').textContent = (cloud ? AUTH_TEXT : PROFILE_TEXT).login.tab; $('#seg-signup').textContent = (cloud ? AUTH_TEXT : PROFILE_TEXT).signup.tab;
  ['login','signup'].forEach(k=> $('#seg-'+k).setAttribute('aria-selected', k===v));
  $('#auth-switch').innerHTML = cloud ? '' : T.sw;
  const ul = $('#au-profiles'); ul.hidden = !list || !profs.length; ul.innerHTML = list ? profileRows(profs, move) : '';
  const adding = !cloud && su, gw = adding ? Auth.guestWork : 0;
  $('#fld-name').hidden = $('#au-submit').hidden = !adding;
  $('#au-submit').textContent = 'Add profile';
  $('#fld-keep').hidden = !gw; $('#au-keep').checked = true;
  $('#au-keep-t').textContent = `Keep what you did before adding a profile (${gw} saved item${gw===1 ? '' : 's'}: lessons, notes, practice)`;
  $('#au-err').hidden = true; $('#au-ok').hidden = true;
  const note = $('#auth-note');
  if(cloud) note.textContent = 'Google shares only your name, email address and profile picture with Learners Room. Your progress is stored with your account.';
  else note.innerHTML = esc(PROFILE_NOTE) + ` To continue on another device, <button type="button" class="link-btn inline" data-prog="export">save your progress to a file</button> and <button type="button" class="link-btn inline" data-prog="import">load it</button> there.`
    + (Auth.elsewhere ? ` Sign in with Google works on <a href="${esc(Auth.elsewhere)}/#/${v}">${esc(Auth.elsewhere.replace('https://', ''))}</a>.` : '');
  bindProg(note);
  $('#au-google').hidden = !cloud; $('#au-or').hidden = !move;
  $('#auth-form').querySelectorAll('[data-auth]').forEach(b=> b.onclick = ()=>{ setAuthView(b.dataset.auth); history.replaceState(null,'','#/'+b.dataset.auth); });
  ul.querySelectorAll('[data-prof]').forEach(b=> b.onclick = ()=> authRun(b, ()=> afterAuth(Auth.openProfile(b.dataset.prof), b.dataset.prof)));
  ul.querySelectorAll('[data-move]').forEach(b=> b.onclick = ()=> authRun(b, ()=> Auth.moveOld(b.dataset.move)));   /* the page leaves for Google */
}
/* the page the learner was on before the log in page, so Google sign-in can bring them back to it */
let authBack = '';
function openAuth(v){
  if(mode!=='auth'){ prevMode = mode; const h = typeof routeNow==='function' ? routeNow() : null; authBack = h && h!=='#/' ? h : ''; }
  setMode('auth'); setAuthView(v);
  if(location.hash !== '#/'+v) history.pushState(null,'','#/'+v);
  /* focus the first control, unless the learner (or a test) has already moved into the form: a late focus would
     send the rest of their typing into the wrong field */
  setTimeout(()=>{ if($('#auth-form').contains(document.activeElement)) return; const f = [$('#au-name'), $('#au-profiles .au-prof'), $('#au-google')].find(e=> e && e.offsetParent); if(f) f.focus({preventScroll:true}); }, 30);
}
function authError(m){ const e = $('#au-err'); e.textContent = m; e.hidden = false; }
$('#au-name').addEventListener('input', ()=>{ $('#au-err').hidden = true; });
async function authRun(btn, f){
  $('#au-err').hidden = true; btn.disabled = true; btn.classList.add('busy');
  try{ await f(); }
  catch(err){ console.warn('Account step failed', err); authError(err.friendly || 'Something went wrong. Please try again.'); }
  finally{ btn.disabled = false; btn.classList.remove('busy'); }
}
$('#auth-form').addEventListener('submit', e=>{
  e.preventDefault();
  if(Auth.cloud || authView!=='signup') return;
  const name = $('#au-name').value.trim();
  if(!name) return authError('Please type a name for the profile.');
  authRun($('#au-submit'), ()=>{ const keep = !$('#fld-keep').hidden && $('#au-keep').checked; afterAuth(Auth.addProfile(name, keep), null, keep); });
});
$('#au-google').onclick = async ()=>{
  const b = $('#au-google'); b.disabled = true; b.classList.add('busy');
  try{ await Auth.google(); }   /* the page leaves for Google's sign-in */
  catch(err){ authError(err.friendly || 'Could not start Google sign-in. Please try again.'); b.disabled = false; b.classList.remove('busy'); }
};
function afterAuth(r, id, kept){
  if(r==='same'){ setMode(prevMode==='auth' ? 'home' : prevMode); history.replaceState(null,'',location.pathname + location.search); return; }
  /* the page starts again, so nothing of the previous learner stays on screen or in memory */
  history.replaceState(null,'',location.pathname + location.search + (authBack || ''));
  const name = Auth.profileName(id || lrRaw(LR_SESSION));
  authReload(id ? `Opened ${name}’s profile. Their progress is back.` : `Added ${name}’s profile.` + (kept ? ' What you did before is kept in it.' : ''));
}

/* start the page again after the learner changes, so nothing from the previous learner stays on screen; the message waits in sessionStorage */
let authLeaving = false;   /* the page is starting again: a question asked now would vanish with it */
function authReload(msg){ authLeaving = true; try{ sessionStorage.setItem('lr.flash', msg); }catch(e){} location.reload(); }
function authFlash(){ let m = null; try{ m = sessionStorage.getItem('lr.flash'); sessionStorage.removeItem('lr.flash'); }catch(e){} if(m) toast(m); if(Auth.ready) Auth.ready.then(askSameEmail, ()=>{}); }
/* after Google sign-in: a profile on this browser was made with the same email. Ask before its work joins the account. */
function askSameEmail(){
  if(authLeaving) return;
  const p = Auth.takeAsk(); if(!p) return;
  const d = document.createElement('div');
  d.id = 'lr-ask'; d.className = 'lr-retry lr-ask'; d.setAttribute('role', 'alertdialog'); d.setAttribute('aria-labelledby', 'lr-ask-h'); d.setAttribute('aria-describedby', 'lr-ask-t');
  d.innerHTML = `<b id="lr-ask-h">Move ${esc(p.name)}’s profile into your account?</b><span id="lr-ask-t">A profile on this browser was made with ${esc(Auth.user.email)}. Move its progress into your Google account only if it is yours. Otherwise it stays here as a separate profile.</span>`
    + '<button type="button" class="btn primary" data-a="join">Move it into my account</button><button type="button" class="btn" data-a="keep">Keep it separate</button>';
  const close = ()=> d.remove();
  d.querySelector('[data-a="keep"]').onclick = ()=>{ close(); toast('The profile stays on this browser. You can move it later from the Log in page.'); };
  d.querySelector('[data-a="join"]').onclick = async e=>{
    const b = e.currentTarget; b.disabled = true;
    try{ const n = await Auth.joinSameEmail(); close(); authReload(n ? `${p.name}’s progress is now in your account.` : `${p.name}’s profile had no progress to move; it has been removed from this browser.`); }
    catch(err){ b.disabled = false; toast(err.friendly || 'Could not move the profile. Please try again.'); }
  };
  document.body.appendChild(d);
  d.querySelector('[data-a="join"]').focus({preventScroll:true});
}

/* ---------------- account menu in the header ---------------- */
function renderAcct(){
  const u = Auth.user, el = $('#acct');
  if(!u){
    el.innerHTML = Auth.cloud ? '<span class="acct-tier" title="You are learning as a guest">Guest</span><button class="link-btn" data-go="login">Log in</button><button class="btn-primary sm" data-go="signup">Sign up</button>'
      : (Auth.profiles.length ? '<button class="link-btn" data-go="login">Profiles</button>' : '') + '<button class="btn-primary sm" data-go="signup" aria-label="Add profile"><span class="acct-long">Add profile</span><span class="acct-short" aria-hidden="true">Profile</span></button>';
  } else {
    const ini = profIni(u.name || u.email);
    el.innerHTML = `<button class="avatar" id="acct-btn" aria-haspopup="menu" aria-expanded="false" title="${esc(u.name)}">${u.photo ? `<img src="${esc(u.photo)}" alt="">` : esc(ini)}</button>
      <div class="menu" id="acct-menu" role="menu" hidden><div class="menu-who"><b>${esc(u.name)}</b><span>${u.local ? 'Profile on this browser, no password' : esc(u.email||'')}</span>${Auth.access ? `<span class="tier-pill" data-tier="${Auth.access}">${Auth.access==='full' ? 'Full Access Member' : 'Free Member'}</span>` : ''}${Auth.cloud ? '<em class="menu-sync" id="acct-sync"></em>' : ''}</div><button role="menuitem" id="acct-home">Home</button>${u.local ? '<button role="menuitem" id="acct-switch">Switch profile</button>' : ''}<button role="menuitem" data-prog="export">Save progress to a file</button><button role="menuitem" data-prog="import">Load progress from a file</button><button role="menuitem" id="acct-out">${u.local ? 'Sign out' : 'Log out'}</button></div>`;
    bindProg($('#acct-menu'));
    const btn = $('#acct-btn'), menu = $('#acct-menu');
    btn.onclick = ev=>{ ev.stopPropagation(); menu.hidden = !menu.hidden; btn.setAttribute('aria-expanded', !menu.hidden); };
    $('#acct-home').onclick = ()=> goHome();
    if(u.local) $('#acct-switch').onclick = ()=>{ menu.hidden = true; openAuth('login'); };
    $('#acct-out').onclick = async ()=>{
      try{ const r = await Auth.logOut(); if(r==='reload') authReload(`Signed out of ${u.name}’s profile. Its progress is kept on this browser, apart from other learners.`); }
      catch(err){ menu.hidden = true; toast(err.friendly || 'Logging out did not work. Please try again.'); }
    };
    renderSync();
  }
  bindGo(el);
  const band = $('.cta-band'); if(band) band.hidden = !!u;
}
/* where the learner's progress stands with their account, shown under their email in the menu */
function renderSync(){
  const el = $('#acct-sync'); if(!el) return;
  const s = Auth.sync;
  el.dataset.s = s.state;
  el.textContent = {idle:'Progress saves to your account', saving:'Saving progress to your account…', saved:'All progress saved to your account',
    partial:'Saved, except items too large for your account', offline:'Offline: progress will save when you are back online', error:'Could not save to your account: will try again'}[s.state] || '';
}
document.addEventListener('lr-sync', renderSync);
document.addEventListener('click', e=>{ const m = $('#acct-menu'); if(m && !m.hidden && !e.target.closest('#acct')){ m.hidden = true; $('#acct-btn').setAttribute('aria-expanded', false); } });
document.addEventListener('keydown', e=>{ const m = $('#acct-menu'); if(e.key==='Escape' && m && !m.hidden){ m.hidden = true; $('#acct-btn').setAttribute('aria-expanded', false); $('#acct-btn').focus(); } });
function bindGo(root){ root.querySelectorAll('[data-go]').forEach(b=> b.onclick = ()=> openAuth(b.dataset.go)); }
bindGo(document);
Auth.onChange(()=>{ renderAcct(); if(mode==='home') renderHome(); if(mode==='auth') setAuthView(authView); setYouSub(); });
window.addEventListener('popstate', ()=>{
  const m = location.hash.match(/^#\/(login|signup)$/);
  /* an address that names a page is opened by the router (16-router.js); only a bare address goes back to where the learner was */
  if(m) openAuth(m[1]); else if(mode==='auth' && !/^#\/[a-z]/.test(location.hash)) setMode(prevMode==='auth' ? 'home' : prevMode);
});

/* ---------------- progress to and from a file ----------------
   Without cloud accounts, progress lives in this browser. These move it to another browser or device:
   the file holds exactly the keys that cloud sync would carry (Auth.progress), nothing else. */
function progExport(){
  const data = Auth.progress(), n = Object.keys(data).length;
  if(!n){ toast('Nothing to save yet: finish a lesson, a problem or a concept first.'); return; }
  const blob = new Blob([JSON.stringify({app:'learnersroom', version:1, saved:new Date().toISOString(), progress:data}, null, 1)], {type:'application/json'});
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `learnersroom-progress-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=> URL.revokeObjectURL(a.href), 1000);
  toast(`Saved ${n} progress item${n===1 ? '' : 's'} to ${a.download}.`);
}
function progImport(text){
  let d; try{ d = JSON.parse(text); }catch(e){ return toast('That file is not a Learners Room progress file: it is not valid JSON.'); }
  if(!d || d.app!=='learnersroom' || typeof d.progress!=='object' || !d.progress) return toast('That file is not a Learners Room progress file.');
  const ok = Object.entries(d.progress).filter(([k, v])=> Auth.syncs(k) && typeof v==='string');
  if(!ok.length) return toast('That file holds no progress to load.');
  ok.forEach(([k, v])=> store.set(k, v));
  if(Auth.user) Auth.save();
  toast(`Loaded ${ok.length} progress item${ok.length===1 ? '' : 's'}. Refreshing the page.`);
  setTimeout(()=> location.reload(), 1200);
}
function progPick(){
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'application/json,.json';
  inp.onchange = ()=>{ const f = inp.files && inp.files[0]; if(!f) return; f.text().then(progImport, ()=> toast('Could not read that file.')); };
  inp.click();
}
function bindProg(root){ if(root) root.querySelectorAll('[data-prog]').forEach(b=> b.onclick = ()=>{ const m = $('#acct-menu'); if(m) m.hidden = true; b.dataset.prog==='export' ? progExport() : progPick(); }); }
window.LR_PROG = { export: progExport, import: progImport };
/* the home page line under "Your progress": filled in once Auth knows whether Google accounts are on */
let youSubLocal = null;
function setYouSub(){
  const el = $('#h-you-sub'); if(!el) return;
  if(youSubLocal===null) youSubLocal = el.innerHTML;
  if(Auth.cloud) el.textContent = Auth.user ? 'Saved to your account as you learn, on every device you sign in on.' : 'Saved in this browser as you learn. Log in with Google to keep it on every device.';
  else { el.innerHTML = youSubLocal; bindProg(el); }
}
setYouSub();

/* after the move from GitHub Pages (see the first script in src/index.html) */
(()=>{
  let moved = null; try{ moved = sessionStorage.getItem('lr.moved'); sessionStorage.removeItem('lr.moved'); }catch(e){}
  if(moved!==null){
    const n = +moved;
    toast(n ? `Welcome to learners-room.com. Your progress came with you (${n} item${n===1 ? '' : 's'}).` : 'Welcome to learners-room.com. Your progress here was already up to date.');
  }
  if(window.LR_MOVE_TOO_BIG){
    const h = window.LR_MOVE_TOO_BIG.replace('https://', '');
    setTimeout(()=>{ toast(`Learners Room now lives at ${h}. Your progress is too large to move by link: use "Save progress to a file" here, then "Load progress from a file" on ${h}.`, 20000); }, 600);
  }
})();
/* for the browser tests (tests/e2e/check_two_learners.cjs): who is signed in, the profiles, and the switch steps */
window.LR_LEARNER = { who: ()=> Auth.user, profiles: ()=> Auth.profiles, keys: LR_KEYS, mine: lrMine, park: lrPark, set: (k, v)=> store.set(k, v) };

/* 10b-flow.js: draws a lesson's flowchart (built by tools/flow.py from the code's shape).
   Boxes are statements, diamonds are questions (if, loops), and the box for the line that
   just ran lights up yellow, the next one is outlined in blue, like the code view. */

const FL = { W: 196, H: 40, DH: 58, GAP: 26, SIDE: 34 };

function flWrap(t, max){
  const words = String(t).split(/\s+/), out = []; let cur = '';
  words.forEach(w=>{ if((cur + ' ' + w).trim().length > max && cur){ out.push(cur); cur = w; } else cur = (cur + ' ' + w).trim(); });
  if(cur) out.push(cur);
  if(out.length > 3){ out.length = 3; out[2] = out[2].replace(/.{0,2}$/, '…'); }
  return out;
}
function flText(lines, cx, cy, cls){
  const lh = 14, y0 = cy - (lines.length-1)*lh/2 + 4;
  return lines.map((l,i)=>`<text class="${cls}" x="${cx}" y="${y0 + i*lh}" text-anchor="middle">${esc(l)}</text>`).join('');
}
const flArrow = (d, cls='') => `<path class="fl-edge ${cls}" d="${d}" marker-end="url(#fl-ah)"/>`;
const flLine = (d, cls='') => `<path class="fl-edge ${cls}" d="${d}"/>`;

/* Each layout returns {w, h, cx, draw(x, y, st)}: cx is where the flow enters at the top and leaves at the bottom. */
function flSeq(nodes, words){
  const parts = nodes.map(n=>flNode(n, words));
  if(!parts.length) return {w: FL.W*0.6, h: 0, cx: FL.W*0.3, draw: ()=>''};
  const left = Math.max(...parts.map(p=>p.cx)), right = Math.max(...parts.map(p=>p.w - p.cx));
  const h = parts.reduce((s,p)=>s+p.h, 0) + FL.GAP*(parts.length-1);
  return {w: left+right, h, cx: left, draw(x, y, st){
    let out = '', yy = y;
    parts.forEach((p,i)=>{ out += p.draw(x + left - p.cx, yy, st); yy += p.h;
      if(i < parts.length-1){ out += flArrow(`M${x+left} ${yy}V${yy+FL.GAP}`); yy += FL.GAP; } });
    return out; }};
}
function flCls(n, st){ return (st.ran===n.line ? ' ran' : '') + (st.next===n.line ? ' next' : ''); }
function flNode(n, words){
  if(n.t==='if') return flIf(n, words);
  if(n.t==='loop') return flLoop(n, words);
  const lines = flWrap(n.text, 26), h = Math.max(FL.H, 16 + lines.length*14);
  return {w: FL.W, h, cx: FL.W/2, draw(x, y, st){
    return `<g class="fl-box${n.def?' def':''}${flCls(n, st)}" data-line="${n.line}"><rect x="${x}" y="${y}" width="${FL.W}" height="${h}" rx="8"/>${flText(lines, x+FL.W/2, y+h/2, 'fl-t')}</g>`; }};
}
function flDiamond(n, x, y, st){
  const w = FL.W, h = FL.DH, cx = x + w/2, lines = flWrap(n.text, 22);
  return `<g class="fl-q${flCls(n, st)}" data-line="${n.line}"><path d="M${cx} ${y}L${x+w} ${y+h/2}L${cx} ${y+h}L${x} ${y+h/2}Z"/>${flText(lines.slice(0,2), cx, y+h/2, 'fl-t')}</g>`;
}
function flIf(n, words){
  const T = flSeq(n.then, words), E = flSeq(n['else']||[], words);
  const hasE = (n['else']||[]).length > 0;
  const left = Math.max(FL.W/2, T.cx), tRight = Math.max(FL.W/2, T.w - T.cx);
  const eX = left + tRight + FL.SIDE;            /* where the else block starts */
  const w = hasE ? eX + E.w : left + tRight + FL.SIDE + 8;
  const body = Math.max(T.h, hasE ? E.h : 0);
  const h = FL.DH + FL.GAP + body + FL.GAP;
  return {w, h, cx: left, draw(x, y, st){
    const cx = x + left, dy = y + FL.DH, by = dy + FL.GAP, end = y + h;
    let out = flDiamond(n, cx - FL.W/2, y, st);
    out += `<text class="fl-yes" x="${cx+6}" y="${dy+16}">${words[0]}</text>`;
    if(T.h){ out += flArrow(`M${cx} ${dy}V${by}`) + T.draw(cx - T.cx, by, st) + flLine(`M${cx} ${by+T.h}V${end}`); }
    else out += flLine(`M${cx} ${dy}V${end}`);
    const rx = cx + FL.W/2;
    out += `<text class="fl-no" x="${rx+6}" y="${y+FL.DH/2-6}">${words[1]}</text>`;
    if(hasE){ const ecx = x + eX + E.cx;
      out += flArrow(`M${rx} ${y+FL.DH/2}H${ecx}V${by}`) + E.draw(x + eX, by, st) + flArrow(`M${ecx} ${by+E.h}V${end}H${cx+6}`); }
    else { const gx = x + left + tRight + FL.SIDE/2 + 4; out += flArrow(`M${rx} ${y+FL.DH/2}H${gx}V${end}H${cx+6}`); }
    return out; }};
}
function flLoop(n, words){
  const B = flSeq(n.body, words);
  const left = Math.max(FL.W/2, B.cx) + FL.SIDE, right = Math.max(FL.W/2, B.w - B.cx) + FL.SIDE;
  const h = FL.DH + FL.GAP + B.h + FL.GAP + 14;
  return {w: left + right, h, cx: left, draw(x, y, st){
    const cx = x + left, dy = y + FL.DH, by = dy + FL.GAP, bEnd = by + B.h, end = y + h;
    let out = flDiamond(n, cx - FL.W/2, y, st);
    out += `<text class="fl-yes" x="${cx+6}" y="${dy+16}">${words[0]}</text>`;
    if(B.h) out += flArrow(`M${cx} ${dy}V${by}`) + B.draw(cx - B.cx, by, st);
    const lx = x + 6, back = B.h ? bEnd : dy;
    out += flArrow(`M${cx} ${back}V${back+12}H${lx}V${y+FL.DH/2}H${cx-FL.W/2}`, 'back');
    const rx = cx + FL.W/2, ox = x + left + right - 8;
    out += `<text class="fl-no" x="${rx+6}" y="${y+FL.DH/2-6}">${words[1]}</text>`;
    out += flArrow(`M${rx} ${y+FL.DH/2}H${ox}V${end}H${cx+6}`);
    return out; }};
}
/* The whole chart: Start, the main program, End; then one small chart per function or method. */
function flChart(flow, lg, st){
  const words = lg==='java' ? ['true','false'] : ['True','False'];
  const charts = [{name: lg==='java' ? 'main' : 'The program', body: flow.main}].concat(flow.funcs.map(f=>({name: f.name, body: f.body, line: f.line})));
  return charts.map((c, i)=>{
    const S = flSeq(c.body, words), pad = 16, term = 30;
    const w = Math.max(S.w, FL.W) + pad*2, cx = pad + Math.max(S.cx, FL.W/2);
    const h = term + FL.GAP + S.h + (S.h ? FL.GAP : 0) + term + pad*2;
    let y = pad, out = '';
    const startLabel = i===0 ? 'Start' : (lg==='py' ? 'call ' : '') + c.name + (lg==='py' ? '()' : '');
    out += `<g class="fl-term"><rect x="${cx-70}" y="${y}" width="140" height="${term}" rx="15"/><text x="${cx}" y="${y+19}" text-anchor="middle">${esc(startLabel.length > 20 ? startLabel.slice(0,19)+'…' : startLabel)}</text></g>`;
    y += term; out += flArrow(`M${cx} ${y}V${y+FL.GAP}`); y += FL.GAP;
    if(S.h){ out += S.draw(cx - S.cx, y, st); y += S.h; out += flArrow(`M${cx} ${y}V${y+FL.GAP}`); y += FL.GAP; }
    out += `<g class="fl-term"><rect x="${cx-70}" y="${y}" width="140" height="${term}" rx="15"/><text x="${cx}" y="${y+19}" text-anchor="middle">${i===0 ? 'End' : 'return'}</text></g>`;
    return `<figure class="fl-fig"><figcaption>${esc(i===0 ? (lg==='java' ? 'The program (main)' : 'The program') : (c.name.startsWith('new ') ? 'Constructor ' + c.name.slice(4) : (lg==='java' ? 'Method ' : 'Function ') + c.name))}</figcaption>
      <svg class="fl-svg" viewBox="0 0 ${w} ${h}" width="${w}" role="img" aria-label="Flowchart"><defs><marker id="fl-ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="fl-ah"/></marker></defs>${out}</svg></figure>`;
  }).join('');
}

/* 11-boot.js: the header: the logo, the language tabs and day/dark mode. The course redraws itself on a language
   switch (25z-course-start.js listens for 'lang'). */
function goHome(){ setMode('home'); }
$('#brand-home').onclick = ()=>{ goHome(); const hm = $('#home'); if(hm) hm.scrollTop = 0; window.scrollTo(0,0); };
function setLang(lg, animate=true){
  langSet(lg);
  document.querySelectorAll('.tab[data-lang]').forEach(t=>{ t.setAttribute('aria-selected', t.dataset.lang===lg); t.tabIndex = t.dataset.lang===lg?0:-1; });
  if(mode==='home') renderHome();
  lrEmit('lang', lg, animate);
}
document.querySelectorAll('.tab[data-lang]').forEach(t=> t.onclick = ()=> setLang(t.dataset.lang));
/* Day and dark mode: day by default, the choice is remembered. */
/* setTheme(t, chosen): chosen = the learner pressed the button, so it is kept; until then the page follows the
   device's light or dark setting (src/index.html picks it before the first paint) */
const lrDark = matchMedia('(prefers-color-scheme: dark)');
function setTheme(t, chosen){ document.documentElement.dataset.theme = t; if(chosen) store.set('lr.theme', t);
  const b = $('#theme-btn'), next = t==='dark' ? 'day' : 'dark';
  b.setAttribute('aria-label', 'Switch to '+next+' mode'); b.title = 'Switch to '+next+' mode'; }
$('#theme-btn').onclick = ()=> setTheme(document.documentElement.dataset.theme==='dark' ? 'light' : 'dark', true);
lrDark.addEventListener('change', e=>{ const c = store.get('lr.theme'); if(c!=='dark' && c!=='light') setTheme(e.matches ? 'dark' : 'light'); });

/* 16-router.js: every page has its own address, so the browser's Back button works and a link can be shared.
     #/                          home
     #/learn/py                  the Python course map      #/learn/py/<lesson id>    one lesson
     #/practice                  every subject's practice   #/practice/py             the Python problem list           #/practice/py/<id>        one problem
     #/practice/py/editor        the free editor
     #/system-design/concepts    the concepts list          #/system-design/problems  the interview problems
     #/system-design/<id>        one concept or problem    #/system-design/evolution  one server to millions
     #/ai-system-design          AI concepts list          #/ai-system-design/problems, #/ai-system-design/<id>
   #/login and #/signup stay with 10-auth.js. The router listens to the page events (00-core.js), so nothing else needs to know about it. */
let routing = false;
/* run fn without rewriting the address (start-up draws the first page for the address the visitor came in with) */
function routeQuiet(fn){ routing = true; try{ fn(); } finally { routing = false; } }
function routeNow(){
  if(mode==='home') return '#/';
  const P = PAGES[mode]; if(!P) return null;
  return P.hash ? P.hash() : '#/' + mode + (P.route ? P.route() : '');
}
function routeSync(){
  if(routing || mode==='auth') return;
  const h = routeNow(); if(!h || h===location.hash || (h==='#/' && !location.hash)) return lrTitle();
  history.pushState(null, '', h); lrTitle();
}
/* Addresses that are not simply #/<page>: the bundle that answers them, so it can be fetched first, and the handlers
   that bundle registers with lrRoute(pattern, go(match)) when it loads (25z-course-start.js, 12z-sd-start.js). */
/* go to an address as a link would: a history entry, then the page (fetching its track first) */
function lrGo(h){ if(location.hash!==h) history.pushState(null, '', h); routeApply(h); }
/* the address of the page now on screen, without adding a history entry (an unknown lesson id becomes the course map) */
function routeTidy(){ const h = routeNow(); if(h && h!=='#/' && h!==location.hash) history.replaceState(null, '', h); lrTitle(); }
function routeApply(h){
  const pm = h.match(/^#\/([a-z]+)(?:\/(.+))?$/);
  const need = lrRouteBundle(h);   /* 00c-loader.js */
  if(need) return lrWith(need, ()=>{ routeApply(h); if(location.hash===h) routeTidy(); });
  routing = true;
  try{
    let m = null;
    const r = LR_ROUTES.find(x=> (m = h.match(x.re)));
    if(r) r.go(m);
    else if(pm && PAGES[pm[1]]){
      if(mode!==pm[1]) setMode(pm[1]);
      if(PAGES[pm[1]].open) PAGES[pm[1]].open(pm[2] || '');
    } else if(!/^#\/(login|signup)$/.test(h) && mode!=='home') setMode('home');
  } finally { routing = false; }
  lrTitle();
}
['mode', 'render:course', 'render:practice', 'render:design'].forEach(ev=> lrOn(ev, ()=> routeSync()));
window.addEventListener('popstate', ()=> routeApply(location.hash));
/* the old address of the Coach opens Tony; #/coach/interview still opens the mock interview */
PAGES.coach = {
  el:'#coach',
  render(){ setTimeout(()=>{ if(mode==='coach') lrWith('tony', ()=>{ tn.view = 'chat'; setMode('tony'); history.replaceState(null, '', routeNow()); }); }); },
  open(rest){ if(rest==='interview'){ setMode('interview'); history.replaceState(null, '', routeNow()); } },
};
/* ---------- titles and descriptions (LR-SEO-001): one per address, from LR_META so they are right before a track loads ---------- */
const LR_DESC = 'Learn Python, Java, algorithms, System Design, SQL, NoSQL, machine learning and LLMs by watching real code and systems run, one step at a time: live simulations, practice with real tests, and interview preparation.';
const LR_PAGE_INFO = {
  lesson:['Course', 'Watch every line of the program run: names, lists and objects drawn as they change, with a question before each step.'],
  practice:['Practice', 'Practice for every subject: problems with real tests, the Playground challenges, SQL and NoSQL queries, and your progress in each.'],
  dsa:['DSA', 'Data structures and algorithms as live simulations: watch each step, change the input, and see the cost grow.'],
  design:['System Design', 'System Design concepts and interview problems as live simulations: send traffic through the design and watch each part respond.'],
  build:['Architecture Playground', 'Build a system in the Architecture Playground and send it traffic until every check in the brief passes.'],
  interview:['Interview', 'Interview questions with model answers, timed rounds, drills and mock interviews scored by fixed rules.'],
  drills:['Drills', 'Short timed drills: predict what code prints, spot the bug, pick the complexity.'],
  plan:['My Plan', 'Your study calendar: lessons, problems and practice laid out on the days you choose, updated from what you finish.'],
  tony:['Tony', 'Ask Tony, the site\'s mentor: answers from Learners Room\'s own lessons, with links to the place each answer comes from.'],
  sql:['SQL', 'SQL and relational databases with a real PostgreSQL in your browser: watch each query move the rows.'],
  nosql:['NoSQL', 'Document, key-value, wide-column and graph databases as live machines: watch writes spread over the nodes.'],
  databases:['Databases', 'How data is stored, found and kept safe: SQL and NoSQL courses that run live in your browser.'],
  ai:['AI and Machine Learning', 'Machine learning, LLMs and AI system design, running for real in your browser.'],
  learnml:['Machine Learning', 'Machine learning from the ground up: change the data and watch the model change.'],
  llms:['LLMs and AI Engineering', 'How language models work, with a tiny model that runs in your browser.'],
  credits:['Credits', 'The open-source software and data Learners Room is built with, and their licences.'],
};
const LR_IQ_NAMES = {py:'Python', java:'Java', dsa:'DSA', sd:'System Design', sql:'SQL', nosql:'NoSQL', ml:'Machine Learning', llm:'LLMs', aisd:'AI System Design'};
/* [title parts, description] for an address */
/* titles of things that live in a track's bundle (interview questions, practice problems): known once the bundle has
   loaded, which it has by the time the page shows them; until then the section's own title stands */
const lrQTitle = s=> { s = String(s || '').replace(/[`*_]/g, '').trim(); return s.length > 72 ? s.slice(0, 70).replace(/\s+\S*$/, '') + '…' : s; };
function lrLoadedTitle(kind, id){
  if(!id) return '';
  try{
    if(kind==='iq') return typeof IQ_BY!=='undefined' && IQ_BY[id] ? lrQTitle(IQ_BY[id].q) : '';
    if(kind==='sql') return typeof SQL_PROBLEMS!=='undefined' ? ((SQL_PROBLEMS.find(x=> x.id===id) || {}).title || '') : '';
    if(kind==='nosql') return typeof NQ!=='undefined' ? (((NQ.problems || []).find(x=> x.id===id) || {}).title || '') : '';
    if(kind==='ml') return typeof MLD!=='undefined' ? (([...(MLD.challenges || []), ...(MLD.code || [])].find(x=> x.id===id) || {}).title || '') : '';
  }catch(e){}
  return '';
}
const LR_I150_MODE = {solve:'Solve', visualize:'Visualize my code', optimal:'Best solution'};
function lrTitleOf(h){
  const M = LR_META, T = M.titles, p = String(h || '').replace(/^#\/?/, '').split('/').map(decodeURIComponent), lg = p[1]==='java' ? 'Java' : 'Python';
  const info = k=> LR_PAGE_INFO[k] || [k, LR_DESC];
  switch(p[0]){
    case '': return [[], LR_DESC];
    case 'learn': { const l = p[2] && metaLesson(p[2]); return [[l && (l.name || l.title), lg + ' course'], info('lesson')[1]]; }
    case 'practice': { if(!p[1]) return [['Practice'], info('practice')[1]]; const pp = p[2] && M.pyprob.find(x=> x[0]===p[2]); return [[p[2]==='editor' ? 'Editor' : pp && pp[1], lg + ' practice'], info('practice')[1]]; }
    case 'system-design': case 'ai-system-design': {
      const it = p[1] && metaSd(p[1]), top = p[0]==='ai-system-design' ? 'AI System Design' : 'System Design';
      return [[p[1]==='evolution' ? 'From one server to millions of users' : p[1]==='concepts' ? 'Concepts' : p[1]==='problems' ? 'Interview problems' : it && it.title, top], info('design')[1]]; }
    case 'dsa': {
      if(p[1]==='150') return [[p[2] && M.i150[p[2]], p[2] && LR_I150_MODE[p[3]], 'Important 150', 'DSA'], 'The Important 150 interview problems: understand the problem, solve it, run real tests, then watch your own code run.'];
      if(p[1]==='play') return [['Algorithm Playground', 'DSA'], info('dsa')[1]];
      return [[p[1]==='learn' && p[2] && M.dsa[p[2]], 'DSA'], info('dsa')[1]]; }
    case 'build': return [[p[1]==='c' && p[2] && T.build[p[2]], p[1]==='challenges' ? 'Challenges' : p[1]==='daily' ? 'Daily fix' : '', 'Architecture Playground', 'System Design'], info('build')[1]];
    case 'interview': return [[p[2]!=='mock' && lrLoadedTitle('iq', p[2]), LR_IQ_NAMES[p[1]] || 'Questions', p[2]==='mock' ? 'Mock interview' : '', 'Interview'], info('interview')[1]];
    case 'drills': return [['Drills', 'Interview'], info('drills')[1]];
    case 'sql': return [[p[1]==='learn' && p[2] && T.sql[p[2]], p[1]==='practice' && lrLoadedTitle('sql', p[2]), p[1] && p[1]!=='learn' ? p[1][0].toUpperCase() + p[1].slice(1) : '', 'SQL', 'Databases'], info('sql')[1]];
    case 'nosql': return [[p[1]==='practice' && lrLoadedTitle('nosql', p[2]), T.nosql[p[1]] || (p[1] ? p[1][0].toUpperCase() + p[1].slice(1) : ''), 'NoSQL', 'Databases'], info('nosql')[1]];
    case 'learnml': return [[p[1]==='practice' && lrLoadedTitle('ml', p[2]), T.ml[p[1]] || (p[1] ? p[1][0].toUpperCase() + p[1].slice(1) : ''), 'Machine Learning', 'AI'], info('learnml')[1]];
    case 'llms': return [[T.llm[p[1]] || (p[1] ? p[1][0].toUpperCase() + p[1].slice(1) : ''), 'LLMs and AI Engineering', 'AI'], info('llms')[1]];
    case 'login': return [['Sign in'], LR_DESC];
    case 'signup': return [['Add a profile'], LR_DESC];
    default: { const i = info(p[0]); return [[i[0]], i[1]]; }
  }
}
function lrTitle(){
  const h = mode==='home' ? '#/' : location.hash || '#/', [parts, desc] = lrTitleOf(h);
  const t = parts.filter(Boolean).concat('Learners Room').join(' · ') + (h==='#/' ? ' · Learn to code by watching it run' : '');
  if(document.title!==t) document.title = t;
  const m = document.querySelector('meta[name="description"]'); if(m && m.content!==desc) m.content = desc;
}
['mode', 'render:course', 'render:practice', 'render:design'].forEach(ev=> lrOn(ev, ()=> setTimeout(lrTitle)));
window.addEventListener('popstate', ()=> setTimeout(lrTitle));
window.addEventListener('hashchange', ()=> setTimeout(lrTitle));

/* 17-rig.js: the Rig, a reusable infrastructure simulator drawn in SVG.
   Used by the home page hero, the System Design "Operate it" labs and the architecture playground.

   Two halves:
   - RigModel.solve(spec) is the maths. Traffic enters at the clients and flows along the edges. Each part has a
     capacity per instance (requests a second) and a service time. What a part cannot serve fails there. Waiting
     time at a part grows as 1 / (1 - utilisation), the standard single-queue result, and latency percentiles come
     from sampling 2,000 requests through those waits. These are teaching models with stated assumptions, not benchmarks.
   - Rig.mount(el, opts) is the picture: crisp vector parts, wires whose thickness follows the traffic, packets that
     travel along them, states (calm, busy, hot, overloaded, down), tooltips, zoom, pan and full screen. */

/* ---------- the parts ---------- */
/* cap: requests a second one instance can serve. ms: time one request spends inside it when idle.
   cost: assumed monthly price of one instance in US dollars, rounded from typical cloud list prices (2 vCPU class). */
const RIG_KINDS = {
  client:  {name:'Clients',        short:'Users',       cap:Infinity, ms:0,   cost:0,   tint:'#3D6BE0', help:'Browsers and phones sending requests.'},
  dns:     {name:'DNS',            short:'DNS',         cap:500000,   ms:1,   cost:20,  tint:'#4F5BD5', help:'Turns a name into an address. Answers are cached, so it is cheap per request.'},
  cdn:     {name:'CDN edge',       short:'CDN',         cap:400000,   ms:6,   cost:120, tint:'#0E8FB0', help:'Serves files and cacheable pages from a city near the user. Misses go to the origin.'},
  firewall:{name:'Firewall',       short:'Firewall',    cap:150000,   ms:0.3, cost:60,  tint:'#A4441C', help:'Drops traffic that breaks the rules before it reaches anything else.'},
  lb:      {name:'Load balancer',  short:'LB',          cap:60000,    ms:0.5, cost:25,  tint:'#2F6FEB', help:'One address in front of many servers. Picks a healthy server for every request.'},
  gateway: {name:'API gateway',    short:'Gateway',     cap:25000,    ms:2,   cost:90,  tint:'#1F8A9E', help:'Checks the key, applies rate limits, then routes each call to the right service.'},
  web:     {name:'Web server',     short:'Web',         cap:4000,     ms:3,   cost:60,  tint:'#0B87C9', help:'Serves pages and passes API calls to the application servers.'},
  app:     {name:'App server',     short:'App',         cap:1200,     ms:12,  cost:70,  tint:'#5B54E8', help:'Runs your code. Stateless, so you can add copies when traffic grows.'},
  worker:  {name:'Worker',         short:'Worker',      cap:300,      ms:40,  cost:70,  tint:'#C98A0B', help:'Takes jobs from a queue and does the slow work in the background.'},
  cache:   {name:'Redis cache',    short:'Redis',       cap:100000,   ms:0.8, cost:110, tint:'#0F9488', help:'Keeps hot data in memory. A hit costs under a millisecond; a miss falls through to the database.'},
  sql:     {name:'SQL database',   short:'Postgres',    cap:4000,     ms:6,   cost:380, tint:'#2E5BD8', help:'The source of truth. Strong consistency and joins, but one primary takes every write.'},
  nosql:   {name:'NoSQL store',    short:'NoSQL',       cap:15000,    ms:4,   cost:420, tint:'#178A55', help:'Spreads keys across many nodes. Scales writes, gives up joins.'},
  queue:   {name:'Message queue',  short:'Queue',       cap:50000,    ms:1,   cost:40,  tint:'#C97B12', help:'Holds jobs until a worker is free, so a burst waits instead of failing.'},
  kafka:   {name:'Kafka log',      short:'Kafka',       cap:200000,   ms:2,   cost:300, tint:'#4B5C9E', help:'An ordered log many consumers can read at their own pace, and replay.'},
  blob:    {name:'Object storage', short:'S3',          cap:80000,    ms:25,  cost:30,  tint:'#A65A1C', help:'Cheap, durable storage for files and images, read by URL.'},
  ratelimit:{name:'Rate limiter',  short:'Limiter',     cap:10000,    ms:0.3, cost:40,  tint:'#7F9A12', help:'Lets through up to a set number of requests a second per instance and rejects the rest at once (HTTP 429), so a surge cannot reach what is behind it.'},
  monitor: {name:'Metrics and logs', short:'Telemetry', cap:50000,    ms:1,   cost:150, tint:'#4E78C4', help:'Collects a log line and metrics for every request a part serves. It sits beside the request path: if it falls behind, telemetry is lost but users are not affected.'},
  /* search: cap is queries a second one machine (one copy of one shard) can answer; wcap is documents a second it can
     index (adding a short document to an inverted index is cheaper than answering a query). Instances are copies of every shard. */
  search:  {name:'Search index',   short:'Search',      cap:2000,     ms:10,  cost:250, tint:'#6D4FC2', wcap:10000, help:'An inverted index split into shards. Every query asks one copy of every shard and waits for the slowest, so copies add query capacity and more shards make the slow end slower. Every new document is indexed on each copy of its shard, so copies do not add indexing capacity. One machine answers about 2,000 queries or indexes about 10,000 short documents a second (assumed). New documents become searchable at the next refresh, every 1 s by default.'},
  /* ws: cap is messages a second one instance relays; conns is open connections one instance holds (memory bound). */
  ws:      {name:'WebSocket gateway', short:'WebSocket', cap:20000,   ms:1,   cost:70,  tint:'#7A3E9D', conns:100000, help:'Keeps one open connection to every online user and pushes new messages down it. The "anything new?" checks users would otherwise poll for are answered over that connection and go no further, so only real messages reach the servers behind it. Its limit is open connections: users online = check rate × poll interval.'},
  /* stream: cap is events a second one instance processes. */
  stream:  {name:'Stream processor', short:'Flink',     cap:20000,    ms:2,   cost:150, tint:'#2C7A7B', help:'Reads events from a log or queue and keeps running totals per key in memory. At the end of each time window it writes one result per key that changed, instead of one write per event, so the store behind it sees far fewer writes. Results are up to one window behind.'},
  /* ext: cap is the whole quota the provider gives you, not per instance; you cannot add servers to it. */
  ext:     {name:'External API',   short:'Provider',    cap:1000,     ms:120, cost:0,   tint:'#5D7FAE', help:'A service someone else runs: a card network, an email, SMS or push provider. It is called once for every write the part sends (a payment, an email, a push); reads do not call it. You cannot add servers to it: calls above your quota are refused, and every call crosses the internet, so a user waiting on it waits about 120 ms more. Its fees are per call and not in the cost here.'},
  /* auth: cap is session checks a second per instance. */
  auth:    {name:'Auth service',   short:'Auth',        cap:5000,     ms:3,   cost:70,  tint:'#B5476B', help:'Checks who is calling before a request reaches the services. With session lookups every request is checked here, so it carries all traffic and if it fails everything fails. With signed tokens the caller checks the signature itself, and only sign-ins and token refreshes (assumed 1 request in 100) reach it.'},
  /* --- the second batch: time, failure isolation, discovery, change capture, location and analytics --- */
  /* cron: a source of work, not a server; instances are the leader and its standbys (one fires, the rest wait). */
  cron:    {name:'Scheduler',      short:'Cron',        cap:Infinity, ms:0,   cost:40,  tint:'#8C5A2B', help:'Starts jobs on a timetable, without any user asking: reminders, reports, renewals. If every job is due at the top of the minute, they all start in the same second; spreading them over the minute (jitter) turns that spike into a steady trickle. One instance fires at a time; standbys take over when it dies, and with none left, jobs are missed.'},
  /* breaker: a small piece of logic in the caller, drawn as a part so you can see where it sits. */
  breaker: {name:'Circuit breaker', short:'Breaker',    cap:200000,   ms:0.1, cost:0,   tint:'#B8433A', help:'Watches the calls to the part behind it. When more than half of them fail, it opens: calls are answered at once (with a fallback answer, or a fast error) instead of waiting 2 s for a timeout, so the caller does not run out of connections and the failing part gets room to recover.'},
  /* registry: a side part like telemetry; services that call other services directly look instances up in it. */
  registry:{name:'Service registry', short:'Registry',  cap:20000,    ms:1,   cost:60,  tint:'#4A7C59', help:'Keeps the list of healthy instances of every service, from their heartbeats. A service wired to it calls other services only on instances that are alive, once a dead one has missed its health check. Without it, a service calling another directly uses a fixed list of addresses and keeps sending dead instances their share.'},
  /* cdc: reads a database's commit log; adds no load to the user's request. */
  cdc:     {name:'Change data capture', short:'CDC',      cap:50000,    ms:1,   cost:80,  tint:'#3F6FA0', help:'Reads the database\'s commit log and publishes every committed write as an event, to Kafka or a queue. The app writes once, to the database; search indexes, caches and warehouses are updated from the events. If something downstream is slow or down, events wait and users are not affected.'},
  /* geo: cap is units of work a second per instance: one unit per cell read, one per 100 points scanned. */
  geo:     {name:'Geo index',      short:'Geo',         cap:20000,    ms:1,   cost:200, tint:'#2E8B57', help:'Finds things near a point by splitting the map into cells (geohash). A nearby search reads every cell that overlaps the circle and scans the points in them. Small cells mean many cells per search; big cells mean many points to scan. The best cell size depends on the search radius and how crowded the map is.'},
  /* dwh: scans columns in parallel on every node; cap is not used (see the scan maths in solve). */
  dwh:     {name:'Data warehouse', short:'Warehouse',   cap:50000,    ms:0,   cost:900, tint:'#5D4A8A', help:'A columnar store for reports. A report scans data in parallel on every node, so its time is data scanned ÷ (4 GB/s × nodes) (assumed). Splitting the data by day (partitioning) lets a report of the last week read only that week. Running the same reports on the production database steals its capacity from users.'},
};
/* ---------- AI parts (AI System Design, 70-aisd-0-model.js) ----------
   A kind with prep(node) works its capacity, service time and price out from the node's own settings instead of the
   fixed numbers: prep returns {cap, ms, cost, facts}. */
Object.assign(RIG_KINDS, {
  /* gpu: one instance is one copy of the model (on `tp` GPUs). cap is requests a second it finishes, from aiServe;
     ms is the time to its first token, because the answer streams; cost is the GPUs' hourly price × 730 hours. */
  gpu:     {name:'GPU model server', short:'GPU',       cap:20,       ms:40,  cost:5022, tint:'#7B4FD6', help:'Runs one copy of a language model on one or more GPUs and generates tokens for many requests at once in a shared batch. How many requests a second it finishes is worked out from the model size, GPU memory and memory bandwidth (see AI System Design). Users see the first token after the prompt is read, and the rest streams.',
    prep(n){ if(typeof aiServe!=='function') return null;
      const S = aiServe({gpu:n.gpu, model:n.model, bits:n.bits, tp:n.tp, prompt:n.prompt, output:n.output, batching:n.batching, paged:n.paged});
      if(!S.batch) return {cap:0, ms:0, cost:S.usdHour*730, facts:[['Does not fit', S.fits ? 'no room left for even one request\'s KV cache' : `weights ${aiFmt.gb(S.weights)} > usable memory ${aiFmt.gb(S.mem)}`]]};
      return {cap:S.rps, ms:S.ttft*1000, cost:S.usdHour*730, facts:[['Model', `${S.M.name}, ${S.bits}-bit, on ${S.tp} × ${S.G.name}`], ['Batch', `${S.batch} requests (KV cache room for ${S.memBatch})`], ['Each request', `${S.P} tokens in, ${S.O} out: first token ${aiFmt.ms(S.ttft)}, then ${Math.round(S.perUser)} tokens/s`], ['Throughput', `${aiFmt.n(S.tokS)} output tokens/s per copy`]]}; }},
  /* vector: one instance is one full copy of an HNSW index (all its shards); cap is queries a second, ms the search
     time, cost every shard machine. aiVector (70-aisd-1-retrieval.js) works them out from the vectors, size and ef. */
  vector:  {name:'Vector store',   short:'Vectors',     cap:5000,     ms:1.1, cost:313, tint:'#C2417A', help:'Stores embeddings (lists of numbers that stand for the meaning of text or images) and finds the nearest ones to a query with an approximate index such as HNSW. Copies add query capacity; shards split vectors that do not fit in one machine\'s memory.',
    prep(n){ if(typeof aiVector!=='function') return null;
      const V = aiVector({n:n.vectors, dims:n.dims, bits:n.bits, ef:n.ef});
      return {cap:V.qps, ms:V.ms, cost:V.usdMonth, facts:[['Index', `${rigFmt.rps(V.n)} vectors × ${V.dims} numbers (${V.bits===8 ? 'int8' : 'float32'}): ${aiFmt.gb(V.bytes)}`], ['Shards per copy', `${V.shards} × ${AI_SHARD.name} (${rigFmt.rps(V.perShard)} vectors each)`], ['Each query', `about ${V.comps.toLocaleString('en')} distances per shard, ${V.ms.toFixed(1)} ms`]]}; }},
  /* embed: an encoder model on one L4 GPU turning text into vectors; cap is short queries a second (aiEmbed). */
  embed:   {name:'Embedding service', short:'Embed',    cap:4600,     ms:5.2, cost:588, tint:'#B5651D', help:'Runs an encoder model on a GPU that turns a piece of text into a vector, its embedding. The same model must embed the documents and the questions, or their vectors cannot be compared.',
    prep(n){ if(typeof aiEmbed!=='function') return null;
      const E = aiEmbed({model:n.model});
      return {cap:E.queryS, ms:E.queryMs, cost:E.usdHour*730, facts:[['Model', `${E.E.name}: ${E.E.dims} numbers per vector, on 1 × ${E.G.name}`], ['Throughput', `${aiFmt.n(E.tokS)} tokens/s: ${aiFmt.n(E.queryS)} questions or ${aiFmt.n(E.chunkS)} 400-token chunks a second`]]}; }},
  /* semcache: a semantic cache, one vector-store machine holding the embeddings of answered prompts (aiVector);
     the hit rate belongs to the traffic, set on the flow, not to the part */
  semcache:{name:'Semantic cache', short:'Sem cache',   cap:8560,     ms:1.7, cost:313, tint:'#13808A', help:'Keeps answers to earlier prompts with the embedding of each prompt. A new prompt whose embedding is close enough to a stored one gets the stored answer without calling the model. Set the closeness threshold too low and people get answers to a different question.',
    prep(n){ if(typeof aiVector!=='function') return null;
      const V = aiVector({n:n.entries || 1e6, dims:n.dims || 384});
      return {cap:V.qps, ms:V.ms + 1, cost:V.usdMonth, facts:[['Cached prompts', `${rigFmt.rps(V.n)} embeddings × ${V.dims} numbers: ${aiFmt.gb(V.bytes)} on ${V.shards} × ${AI_SHARD.name}`], ['Each lookup', `nearest stored prompt in ${V.ms.toFixed(1)} ms, plus 1 ms to fetch the answer`]]}; }},
  /* guard: a guardrail classifier (a small encoder on one L4) reading each request's text once (aiGuard) */
  guard:   {name:'Guardrail', short:'Guard',            cap:917,      ms:6.1, cost:588, tint:'#9E3A52', help:'Checks text going into the model, or coming out of it, with a small classifier model: prompt attacks, private data, unsafe content. It adds a few milliseconds and must decide what happens when it fails: block everything (fail closed) or let everything through (fail open).',
    prep(n){ if(typeof aiGuard!=='function') return null;
      const Gd = aiGuard({model:n.model, tokens:n.tokens});
      return {cap:Gd.qps, ms:Gd.ms, cost:Gd.usdHour*730, facts:[['Classifier', `${Gd.E.name} on 1 × ${Gd.G.name}: ${aiFmt.n(Gd.tokS)} tokens/s`], ['Each check', `${Gd.tokens.toLocaleString('en')} tokens read, ${Gd.ms.toFixed(1)} ms`]]}; }},
});
const RIG_SEM_HIT = .3;          /* default share of questions a semantic cache answers (the AI SD semantic caching lab gets 35% at a safe threshold) */
const RIG_AUTH_LOGINS = .01;   /* share of requests that are sign-ins or token refreshes when signed tokens are used (assumed) */
const RIG_POOL = 200;           /* requests one web, app or worker instance can have in flight at once (assumed) */
const RIG_ROW_SCAN = 0.5;       /* GB a second one production SQL or NoSQL instance scans for a report: row storage, no column pruning (assumed) */
const RIG_DWH_SCAN = 4;         /* GB a second one warehouse node scans (assumed) */
/* geohash precision levels and the approximate width of one cell */
const RIG_GEO_CELLS = [{p:4, km:39}, {p:5, km:4.9}, {p:6, km:1.2}, {p:7, km:0.15}, {p:8, km:0.038}];
function rigGeoCost(cellKm, radiusKm, density){
  const side = Math.ceil(2*radiusKm/cellKm) + 1, cells = side*side, points = cells*cellKm*cellKm*density;
  return {cells, points, units: cells + points/100};
}
const RIG_NET_MS = 35;    /* one trip over the internet, client to our first part */
const RIG_DC_MS = 0.5;    /* one hop between our own machines */
const RIG_TIMEOUT = 2000; /* a request slower than this counts as failed */

/* ---------- the maths ---------- */
/* A small seeded random source, so the same settings always give the same numbers on screen. */
function rigRand(seed){ let s = seed>>>0 || 1; return ()=>{ s ^= s<<13; s ^= s>>>17; s ^= s<<5; return ((s>>>0) % 1e9) / 1e9; }; }
const RigModel = {
  /* spec: {nodes:[{id, kind, n, cap, ms, down, hit, replicas, shards, weights}], edges:[[from,to]], rps, reads (0..1)}
     n: instances; down: how many of them are dead; hit: cache or CDN hit rate (0..1);
     replicas (sql): read replicas beside the primary; weights: share of traffic per instance (load balancer algorithms).
     Optional traffic shape, used by Interview Challenges (absent everywhere else, so nothing else changes):
     hot (0..1): share of the traffic to a sharded store or a cache cluster that lands on its single hottest key.
       Keys are hashed to units (shards, or nodes for NoSQL and Redis), so the unit holding that key gets
       hot + (1 - hot)/units of the load and saturates first: the usable capacity is total / (units*hot + 1 - hot).
       Copies of the same unit (read replicas) multiply it; a CDN edge is not affected (every edge holds a copy).
     fanout (>= 1): every write a web, app or worker server sends to a database or cache becomes this many writes
       (one post copied into each follower's timeline). Writes sent to a queue are not multiplied: the consumer
       that takes the job does the copying.
     scatter (true/false): the data is split by document, not by key, so every read asks every shard of a database
       and waits for the slowest. Read capacity then does not grow with shards, and each read's time at the store
       is the slowest of one wait per shard.
     Settings of the newer parts: poll (ws: seconds between the checks users would otherwise poll with, default 5);
     win, keys (stream: window in seconds, default 10, and distinct keys being counted, default 1,000);
     mode (auth: 'session', the default, or 'token').
     A challenge can fix the facts of its world that a part's settings would otherwise choose: spec.poll (how often users
     would poll), spec.keys (distinct keys a stream processor counts) and spec.quota (an outside API's quota).
     Second batch: jobs, spread (cron: jobs a minute, default 6,000; spread over the minute or all at :00 when spec.t,
     the current second, is given); fallback (breaker); ttl (registry: seconds before a dead instance is noticed;
     nodes carry downFor, seconds since their instances died); cell (geo: index into RIG_GEO_CELLS, default 2) with
     spec.radius (km, default 2) and spec.density (points per km², default 100); part (dwh: partitioned by day) with
     spec.scan (GB a report reads without partitions, default 200), spec.days (days a report needs, default 7) and
     spec.keep (days kept, default 365); spec.olap (share of reads that are reports, else the warehouse's olap setting; without a warehouse they scan the
     production store at RIG_ROW_SCAN).
     Two passes: the first finds failing dependencies; the second opens circuit breakers on them and limits callers
     of outside APIs and other services to RIG_POOL requests in flight per instance (a call to a failing part holds
     one for the 2 s timeout).
     Returns per node: offered, served, failed, util, wait, and `facts` ([label, value] rows the tooltip shows);
     per edge: rate, fail; totals: ok, failed, p50, p95, p99, cost. */
  solve(spec){
    const one = RigModel.pass(spec, {cap:{}, open:{}});
    /* second pass: what the first one showed about failing dependencies */
    const X = {cap:{}, open:{}}; let again = false;
    const N = {}; spec.nodes.forEach(n=> N[n.id] = n);
    const outs = id=> spec.edges.filter(e=> e[0]===id && N[e[1]]).map(e=> e[1]);
    const failing = id=>{ const r = one.node[id]; return r && r.offered > 0 && r.failed/r.offered > .5; };
    spec.nodes.forEach(n=>{ if(n.kind==='breaker' && outs(n.id).some(failing)){ X.open[n.id] = true; again = true; } });
    const resp = (id, seen)=>{ const n = N[id], r = one.node[id]; if(!r) return 0;
      if(n.kind==='breaker') return X.open[id] ? RIG_KINDS.breaker.ms : Math.max(0, ...outs(id).map(c=> resp(c)));
      if(r.offered > 0 && (n.n || 1) - (n.down || 0) <= 0) return RIG_TIMEOUT;   /* nobody answers: the call waits out the timeout */
      if(n.kind==='ext') return r.ms || 0;                                         /* above the quota the provider refuses at once (429) */
      if(failing(id)) return RIG_TIMEOUT;
      return Math.min(RIG_TIMEOUT, r.wait || 0); };
    spec.nodes.forEach(n=>{ if(!['web', 'app', 'worker'].includes(n.kind)) return;
      const r = one.node[n.id], deps = outs(n.id).filter(c=> ['ext', 'breaker', 'web', 'app', 'worker'].includes(N[c].kind));
      if(!deps.length || !r.served) return;
      const t = (r.ms || 0) + deps.reduce((s, c)=> s + (one.edge[n.id+'>'+c].rate/r.served)*resp(c), 0);
      const per = RIG_POOL*1000/t, base = n.cap || RIG_KINDS[n.kind].cap;
      if(per < base){ X.cap[n.id] = per; again = true; } });
    if(!again) return one;
    const two = RigModel.pass(spec, X);
    Object.keys(X.cap).forEach(id=> two.node[id].facts.push(['Held by slow calls', `${rigFmt.rps(X.cap[id])}/s per instance (${RIG_POOL} in flight)`]));
    return two;
  },
  pass(spec, X){
    const N = {}, kids = {}, R = {};
    spec.nodes.forEach(n=>{ N[n.id] = n; kids[n.id] = []; });
    spec.edges.forEach(([a,b])=>{ if(N[a] && N[b]) kids[a].push(b); });
    const reads = spec.reads==null ? .9 : spec.reads;
    const hot = Math.max(0, Math.min(.99, spec.hot || 0)), fan = Math.max(1, spec.fanout || 1);
    const hotF = units=> hot > 0 && units > 1 ? 1/(units*hot + 1 - hot) : 1;
    const info = id=>{ const n = N[id], K = RIG_KINDS[n.kind], pre = K.prep ? K.prep(n) : null;
      const inst = Math.max(0, (n.n||1) - (n.down||0));
      let per = n.kind==='ext' && spec.quota ? spec.quota : n.cap || (pre ? pre.cap : K.cap);
      if(X.cap[id]!=null) per = Math.min(per, X.cap[id]);
      let cap = n.kind==='cron' ? (inst > 0 ? Infinity : 0) : per * inst;
      return {n, K, inst, cap, pre, ms: n.ms!=null ? n.ms : pre ? pre.ms : K.ms}; };
    spec.nodes.forEach(n=>{ R[n.id] = {offered:0, served:0, failed:0, reads:0, writes:0, copies:0, util:0, wait:0, inst:[]}; });
    const E = {}; spec.edges.forEach(([a,b])=> E[a+'>'+b] = {rate:0, fail:0});
    /* traffic arrives in topological order; graphs here are small, so relax a few times */
    const order = rigTopo(spec.nodes.map(n=>n.id), kids);
    const roots = spec.nodes.filter(n=>n.kind==='client' || n.kind==='cron');
    roots.forEach(n=>{ if(n.kind==='client'){ R[n.id].reads += spec.rps*reads; R[n.id].writes += spec.rps*(1-reads); return; }
      /* a scheduler: every job of the minute in one second unless spread; the average when no clock is given */
      const jobs = spec.jobs || n.jobs || 6000;
      R[n.id].writes += n.spread || spec.t==null ? jobs/60 : (Math.floor(spec.t) % 60===0 ? jobs : 0); });
    /* parts that only receive copies through change data capture: their trouble is lag, not a failed user request */
    const userReach = new Set(), stk = roots.map(n=> n.id);
    while(stk.length){ const x = stk.pop(); if(userReach.has(x)) continue; userReach.add(x); if(N[x].kind==='cdc') continue; kids[x].forEach(c=> stk.push(c)); }
    /* registry heartbeats: one a second from every instance of the services wired to it and of the services they call */
    spec.nodes.filter(n=> n.kind==='registry').forEach(g=>{ const seen = new Set();
      spec.edges.filter(e=> e[1]===g.id).forEach(([a])=>{ seen.add(a); kids[a].forEach(c=>{ if(['web', 'app', 'worker'].includes(N[c].kind)) seen.add(c); }); });
      seen.forEach(id=>{ R[g.id].writes += N[id].n || 1; }); });
    /* does a caller find live instances through a registry? */
    const knows = (caller, callee)=>{ const regs = kids[caller].filter(c=> N[c].kind==='registry' && info(c).inst > 0);
      if(!regs.length) return false; const ttl = Math.min(...regs.map(c=> N[c].ttl || 10)); return (N[callee].downFor || 0) >= ttl; };
    for(const id of order){
      const r = R[id], I = info(id), k = I.n.kind, chAll = kids[id];
      /* telemetry collectors are taps beside the path: they get a copy of what this part served, and are not a route */
      const mons = chAll.filter(c=> N[c].kind==='monitor' || N[c].kind==='registry'), ch = mons.length ? chAll.filter(c=> !mons.includes(c)) : chAll;
      let inR = r.reads, inW = r.writes; const offered0 = inR + inW;
      r.offered = offered0;
      /* a service called straight from other services, by a fixed list of addresses: its dead instances still get
         their share until the caller learns from a registry that they are gone */
      let blindLost = 0;
      if(['web', 'app', 'worker'].includes(k) && I.n.down > 0 && offered0 > 0){
        const callers = spec.edges.filter(e=> e[1]===id && N[e[0]] && ['web', 'app', 'worker', 'breaker'].includes(N[e[0]].kind));
        const blind = callers.reduce((s, [a])=>{ const via = N[a].kind==='breaker' ? spec.edges.filter(e=> e[1]===a).map(e=> e[0]) : [a];
          return s + (via.some(c=> knows(c, id)) ? 0 : E[a+'>'+id].rate); }, 0);
        blindLost = Math.min(offered0, blind*Math.min(1, I.n.down/(I.n.n || 1)));
        if(blindLost > 0){ const f = 1 - blindLost/offered0; inR *= f; inW *= f; r.facts = [['Sent to dead instances', `${rigFmt.rps(blindLost)}/s (no registry, or not noticed yet)`]]; }
      }
      const offered = inR + inW;
      /* a report sent to a production store scans the whole table on one instance: scan ÷ RIG_ROW_SCAN seconds of
         its time, which would otherwise have answered that many seconds' worth of normal reads */
      const repCost = (spec.scan || 200)/RIG_ROW_SCAN*(I.n.cap || I.K.cap);
      const inRc = (k==='sql' || k==='nosql') && r.heavy ? inR + r.heavy*(repCost - 1) : inR;
      /* a database with read replicas: writes on the primary, reads spread over every copy */
      let capR = I.cap, capW = I.cap;
      if(k==='sql' && I.n.replicas){ capR = I.cap * (1 + I.n.replicas); }
      const sh = I.n.shards > 1 ? I.n.shards : 1;
      if((k==='sql' || k==='nosql') && sh > 1){ capR *= sh; capW *= sh; }
      if(k==='sql' || k==='nosql'){
        const hf = hotF(k==='nosql' ? Math.max(1, I.inst)*sh : sh);
        capW *= hf;
        if(spec.scatter) capR /= sh; else capR *= hf;
      }
      if(k==='cache') I.cap *= hotF(I.inst);
      let servedR, servedW;
      r.facts = r.facts && blindLost > 0 ? r.facts : (I.pre && I.pre.facts ? I.pre.facts.slice() : []);
      if(r.heavy) r.facts.push(['Reports', `${r.heavy < 10 ? r.heavy.toFixed(2) : rigFmt.rps(r.heavy)}/s, each scanning ${spec.scan || 200} GB: ${rigFmt.ms(1000*(spec.scan || 200)/RIG_ROW_SCAN)} of one instance`]);
      if(k==='cron'){
        servedR = 0; servedW = I.inst > 0 ? inW : 0; r.util = 0;
        r.facts.push(['Jobs', `${rigFmt.rps(spec.jobs || I.n.jobs || 6000)} a minute, ${I.n.spread ? 'spread over the minute' : 'all due at :00'}`]);
        if(I.inst <= 0) r.facts.push(['Missed', 'every job: no scheduler instance is alive']);
      } else if(k==='breaker'){
        const open = !!X.open[id];
        servedR = open && !I.n.fallback ? 0 : inR; servedW = open && !I.n.fallback ? 0 : inW; r.util = 0; r.open = open;
        r.facts.push(['State', open ? (I.n.fallback ? 'Open: answering with the fallback' : 'Open: failing fast') : 'Closed: calls pass through']);
      } else if(k==='geo'){
        const cell = RIG_GEO_CELLS[I.n.cell==null ? 2 : I.n.cell] || RIG_GEO_CELLS[2], rad = spec.radius || I.n.radius || 2, dens = spec.density || I.n.density || 100;
        const g = rigGeoCost(cell.km, rad, dens), capU = I.cap;
        const use = capU ? (inR*g.units + inW)/capU : (offered ? 9 : 0), f = I.inst <= 0 ? 0 : use > 1 ? 1/use : 1;
        servedR = inR*f; servedW = inW*f; r.util = use; I.ms = 1 + g.units*.05;
        r.facts.push(['Cells', `${cell.km >= 1 ? cell.km + ' km' : Math.round(cell.km*1000) + ' m'} wide (geohash ${cell.p}); a ${rad} km search reads ${g.cells}`], ['Points scanned', `${rigFmt.rps(g.points)} a search (${rigFmt.rps(dens)} per km²)`], ['Searches each instance', `${rigFmt.rps((I.n.cap || I.K.cap)/g.units)}/s`]);
      } else if(k==='dwh'){
        const scan = (spec.scan || I.n.scan || 200)*(I.n.part ? (spec.days || 7)/(spec.keep || 365) : 1), rate = RIG_DWH_SCAN*I.inst;
        const capQ = rate > 0 ? rate/scan : 0, capL = I.cap;
        /* reports and loads are counted apart: appending new rows does not wait behind a long scan */
        const useQ = capQ ? inR/capQ : (inR ? 9 : 0), useL = capL ? inW/capL : (inW ? 9 : 0), up = I.inst > 0 ? 1 : 0;
        servedR = inR*up*(useQ > 1 ? 1/useQ : 1); servedW = inW*up*(useL > 1 ? 1/useL : 1); r.util = Math.max(useQ, useL); I.ms = rate > 0 ? 1000*scan/rate : 0;
        r.facts.push(['Each report reads', `${scan >= 10 ? Math.round(scan) : scan.toFixed(1)} GB${I.n.part ? ' (only the days it needs)' : ' (everything: not partitioned)'}`], ['Report time', rigFmt.ms(I.ms)], ['Reports a second', rigFmt.rps(capQ)]);
      } else if(k==='search'){
        /* a query uses one machine of every shard: query capacity is per copy, not per shard. An indexed document
           uses one machine on every copy of its shard: indexing capacity is per shard, not per copy. */
        const per = I.n.cap || I.K.cap, qCap = per*I.inst, wCap = I.inst > 0 ? I.K.wcap*sh : 0;
        const use = (qCap ? inR/qCap : (inR ? 9 : 0)) + (wCap ? inW/wCap : (inW ? 9 : 0));
        const f = I.inst <= 0 ? 0 : use > 1 ? 1/use : 1;
        servedR = inR*f; servedW = inW*f; r.util = use;
        r.facts.push(['Query capacity', `${rigFmt.rps(qCap)}/s (one copy of each of ${sh} shard${sh > 1 ? 's' : ''} per query)`], ['Indexing capacity', `${rigFmt.rps(wCap)}/s (each document on all ${I.inst} cop${I.inst===1 ? 'y' : 'ies'})`], ['Machines', String((I.n.n || 1)*sh)]);
      } else if(k==='ws'){
        /* users online, by Little's law: they would each check every `poll` seconds, so online = check rate × poll */
        const poll = spec.poll || I.n.poll || 5, online = inR*poll, connCap = (I.K.conns)*I.inst, msgCap = I.cap;
        const okConn = online <= 0 ? 1 : I.inst <= 0 ? 0 : Math.min(1, connCap/online);
        const uM = msgCap ? inW/msgCap : (inW ? 9 : 0);
        servedR = inR*okConn; servedW = inW*(I.inst <= 0 ? 0 : uM > 1 ? 1/uM : 1);
        r.util = Math.max(connCap ? online/connCap : (online ? 9 : 0), uM);
        r.online = online; r.connCap = connCap; r.answered = servedR;
        r.facts.push(['Users online', `${rigFmt.rps(online)} (${rigFmt.rps(inR)} checks/s × ${poll} s)`], ['Open connections', `${rigFmt.rps(Math.min(online, connCap))} of ${rigFmt.rps(connCap)}`], ['New message seen', `at once, not ${(poll/2).toFixed(1).replace(/\.0$/, '')} s later on average`]);
        if(online > connCap) r.facts.push(['Cannot connect', `${rigFmt.rps(online - connCap)} users`]);
      } else if(k==='auth'){
        /* every request passes; only the share that must be checked here uses capacity */
        const tok = I.n.mode==='token', chk = offered*(tok ? RIG_AUTH_LOGINS : 1);
        const use = I.cap ? chk/I.cap : (chk ? 9 : 0), lost = I.cap <= 0 ? chk : use > 1 ? chk*(1 - 1/use) : 0;
        const f = offered ? 1 - lost/offered : 1;
        servedR = inR*f; servedW = inW*f; r.util = use; r.checked = chk;
        r.facts.push(['Checked here', `${rigFmt.rps(chk)}/s (${tok ? 'sign-ins and refreshes only: callers verify signed tokens' : 'every request: session lookup'})`]);
      } else if(k==='sql' && I.n.replicas){
        servedW = Math.min(inW, capW); servedR = inRc > capR ? inR*capR/inRc : inR;
        r.utilW = capW ? inW/capW : (inW ? 9 : 0); r.utilR = capR ? inRc/capR : (inRc ? 9 : 0);
        r.util = Math.max(r.utilW, r.utilR);
      } else {
        /* reads and writes can cost a store different amounts (hot keys, scatter reads): add up the share of
           capacity each uses */
        const st = k==='sql' || k==='nosql';
        const use = st ? (capR ? inRc/capR : (inRc ? 9 : 0)) + (capW ? inW/capW : (inW ? 9 : 0)) : (I.cap ? offered/I.cap : (offered ? 9 : 0));
        /* a part with no live instance answers nothing: the sentinel 9 above only marks it as far past its limit */
        const f = I.cap <= 0 ? 0 : use > 1 ? 1/use : 1;
        servedR = inR*f; servedW = inW*f; r.util = use;
      }
      /* per instance load, when a load balancer hands this part uneven shares */
      if(I.n.weights && I.n.weights.length){
        const capI = (I.n.cap || I.K.cap);
        r.inst = I.n.weights.map((w, i)=>{ const dead = I.n.deadSet && I.n.deadSet.includes(i); const load = offered*w;
          return {load, util: dead ? 0 : load/capI, dead, failed: dead ? load : Math.max(0, load - capI)}; });
        const failed = r.inst.reduce((s,x)=>s+x.failed, 0), servedAll = offered - failed;
        const f = offered ? servedAll/offered : 1;
        servedR = inR*f; servedW = inW*f;
        r.util = Math.max(...r.inst.map(x=>x.util));
      }
      r.served = servedR + servedW; r.failed = offered0 - r.served;
      /* fan-out copies among the writes: a lost copy is one follower missing a post, 1/fanout of a request */
      const cpS = inW ? Math.min(1, r.copies/inW) : 0;
      r.failedCopies = (inW - servedW)*cpS;
      r.reads = inR; r.writes = inW;
      const u = Math.min(r.util, .97);
      r.ms = I.ms; r.wait = k==='ext' ? I.ms : I.ms / (1 - u);   /* a provider's own latency does not grow with our use of the quota */
      /* where the served traffic goes next */
      const send = (to, rr, ww, cp, hv)=>{ R[to].reads += rr; R[to].writes += ww; R[to].copies += cp==null ? ww*cpS : cp; if(hv) R[to].heavy = (R[to].heavy || 0) + hv; E[id+'>'+to].rate += rr+ww; };
      const sendFan = (to, ww)=> send(to, 0, ww*fan, ww*(fan - 1) + ww*cpS);
      mons.forEach(c=> send(c, 0, N[c].kind==='registry' ? 0 : r.served));
      /* change data capture: a store hands every committed write to its capture process */
      if(k==='sql' || k==='nosql'){ chAll.filter(c=> N[c].kind==='cdc').forEach(c=> send(c, 0, servedW, 0)); continue; }
      if(k==='breaker' && r.open) continue;              /* an open breaker answers itself; nothing reaches the part behind it */
      if(k==='ws'){ r.hits = servedR; servedR = 0; }   /* checks are answered over the open connection: only messages go on */
      if(!ch.length) continue;
      const by = kd=> ch.filter(c=> kd.includes(N[c].kind));
      if(k==='cache' || k==='cdn' || k==='semcache'){
        const hit = I.n.hit==null ? (k==='cdn' ? .8 : k==='semcache' ? RIG_SEM_HIT : .9) : I.n.hit;
        r.hits = servedR*hit;
        ch.forEach(c=> send(c, servedR*(1-hit)/ch.length, servedW/ch.length));
      } else if(k==='stream'){
        /* windowed aggregation: one result per key that changed in the window, at most one per event */
        const win = I.n.win || 10, keys = spec.keys || I.n.keys || 1000, out = Math.min(r.served, keys/win);
        r.facts.push(['Writes out', `${rigFmt.rps(out)}/s for ${rigFmt.rps(r.served)} events/s`], ['Results behind by', `up to ${win} s (the window)`]);
        ch.forEach(c=> send(c, 0, out/ch.length, 0));
      } else if(k==='app' || k==='web' || k==='worker'){
        /* a breaker in front of an outside API is called like the API itself: once per write */
        const extLike = c=> N[c].kind==='ext' || (N[c].kind==='breaker' && kids[c].length > 0 && kids[c].every(x=> N[x].kind==='ext'));
        const exts = ch.filter(extLike), searches = by(['search', 'geo']), whs = by(['dwh']);
        /* AI parts are called once per request: a guardrail checks every request; the embedding service and the vector
           store each see every read (a question is embedded, then searched); the reads are answered by the GPU
           model servers, or by a semantic cache in front of them, split evenly when there are several pools */
        const guards = by(['guard']), embeds = by(['embed']), vecs = by(['vector']), gens = by(['gpu', 'semcache']), ais = [...guards, ...embeds, ...vecs, ...gens];
        const caches = by(['cache']), dbs = by(['sql','nosql']), qs = by(['queue','kafka']), blobs = by(['blob']), rest = ch.filter(c=>!caches.includes(c) && !dbs.includes(c) && !qs.includes(c) && !blobs.includes(c) && !exts.includes(c) && !searches.includes(c) && !whs.includes(c) && !ais.includes(c));
        guards.forEach(c=> send(c, servedR/guards.length, servedW/guards.length, 0));
        embeds.forEach(c=> send(c, servedR/embeds.length, 0));
        vecs.forEach(c=> send(c, servedR/vecs.length, 0));
        /* a worker's jobs are writes (queued work such as summaries): it hands them to the model too */
        const genW = k==='worker' ? servedW : 0;
        gens.forEach(c=> send(c, (servedR + genW)/gens.length, 0));
        /* reports: a share of the reads (spec.olap, else the warehouse's setting) go to a warehouse when there is
           one; without one they run on the production database, scanning it row by row */
        const olap = Math.max(0, Math.min(.5, spec.olap!=null ? spec.olap : whs.length ? (N[whs[0]].olap!=null ? N[whs[0]].olap : .01) : 0));
        const reports = servedR*olap;
        if(reports > 0){ servedR -= reports;
          if(whs.length) whs.forEach(c=> send(c, reports/whs.length, 0));
          else if(dbs.length) dbs.forEach(c=> send(c, reports/dbs.length, 0, 0, reports/dbs.length));
          else servedR += reports; }
        /* a loader (a part with a warehouse but no database or queue of its own) appends its writes to the warehouse */
        if(whs.length && !dbs.length && !qs.length) whs.forEach(c=> send(c, 0, servedW/whs.length));
        /* an outside provider is called once per write this part does itself (a payment, an email, a push) */
        exts.forEach(c=> send(c, 0, servedW/exts.length, 0));
        /* a search or geo index answers the reads (behind a cache when there is one); writes this part does itself
           are indexed there as well as stored, unless a queue takes them or a database's change feed (CDC) does the indexing */
        const fed = dbs.some(d=> kids[d].some(x=> N[x].kind==='cdc'));
        searches.forEach(c=> send(c, caches.length ? 0 : servedR/searches.length, (qs.length || fed ? 0 : servedW)/searches.length));
        /* reads: cache first when there is one, else the search index, else the database;
           writes: a queue when there is one, else the database */
        if(caches.length) caches.forEach(c=> send(c, servedR/caches.length, 0));
        else if(dbs.length && !searches.length) dbs.forEach(c=> send(c, servedR/dbs.length, 0));
        if(qs.length) qs.forEach(c=> send(c, 0, servedW/qs.length));
        else if(dbs.length) dbs.forEach(c=> sendFan(c, servedW/dbs.length));
        else if(caches.length && !searches.length) caches.forEach(c=> sendFan(c, servedW/caches.length));
        blobs.forEach(c=> send(c, servedR*.05/blobs.length, 0));
        rest.forEach(c=> send(c, servedR/rest.length, servedW/rest.length));
      } else if(k==='queue' || k==='kafka'){
        /* consumers pull at their own pace: they take at most what they can serve, shared by capacity, and the rest
           waits in the queue (r.held) instead of failing. `backlog` (jobs already waiting) lets a caller that steps
           through time drain an existing pile. The backlog itself is a time effect owned by that caller. */
        /* a consumer whose every database is down stops taking jobs (it would only fail them), so they wait here */
        const storeDown = c=>{ const st = kids[c].filter(x=> N[x].kind==='sql' || N[x].kind==='nosql' || N[x].kind==='search'); return st.length > 0 && st.every(x=> info(x).inst===0); };
        const capOf = c=> storeDown(c) ? 0 : info(c).cap, capC = ch.reduce((s, c)=> s + capOf(c), 0);
        const want = r.served + (I.n.backlog || 0), fwd = Math.min(want, capC);
        const fr = r.served ? servedR/r.served : 0;
        r.held = want - fwd;
        if(capC > 0) ch.forEach(c=>{ const w = capOf(c)/capC; send(c, fwd*fr*w, fwd*(1 - fr)*w); });
      } else {
        /* clients, DNS, firewalls, load balancers, gateways: pass everything on, split evenly */
        ch.forEach(c=> send(c, servedR/ch.length, servedW/ch.length));
      }
    }
    /* failures on each wire: what the receiving part could not serve, in proportion */
    spec.edges.forEach(([a,b])=>{ const e = E[a+'>'+b], rb = R[b]; e.fail = rb.offered ? e.rate * rb.failed/rb.offered : 0; });
    /* totals: a request fails if any part on its path fails it */
    const entry = roots.reduce((s,n)=> s + R[n.id].offered, 0) || 0;
    let failed = 0; spec.nodes.forEach(n=>{ if(n.kind!=='monitor' && n.kind!=='registry' && userReach.has(n.id)){ const r = R[n.id]; failed += r.failed - (r.failedCopies || 0)*(1 - 1/fan); } });   /* lost telemetry, heartbeats and change events are not failed user requests */
    spec.nodes.forEach(n=>{ if(!userReach.has(n.id)) R[n.id].async = true; });
    failed = Math.min(entry, failed);
    /* latency: sample requests through the graph; each part adds a wait drawn from an exponential distribution */
    const lat = rigSampleLatency(spec, N, kids, R, E, 2000);
    const slow = lat.slowShare * (entry - failed);
    const cost = spec.nodes.reduce((s,n)=> s + ((RIG_KINDS[n.kind].prep && RIG_KINDS[n.kind].prep(n) || RIG_KINDS[n.kind]).cost||0) * (n.n||1) * (n.kind==='sql' ? 1 + (n.replicas||0) : 1) * (n.shards||1), 0);
    return {node:R, edge:E, rps:entry, ok: Math.max(0, entry - failed - slow), failed: failed + slow, errPct: entry ? 100*(failed+slow)/entry : 0, p50:lat.p50, p95:lat.p95, p99:lat.p99, cost};
  },
};
function rigTopo(ids, kids){
  const seen = {}, out = [];
  const visit = id=>{ if(seen[id]) return; seen[id] = 1; (kids[id]||[]).forEach(visit); out.push(id); };
  ids.forEach(visit); return out.reverse();
}
function rigSampleLatency(spec, N, kids, R, E, count){
  const rnd = rigRand(7919), L = [];
  const roots = spec.nodes.filter(n=>n.kind==='client').map(n=>n.id);
  if(!roots.length) return {p50:0, p95:0, p99:0, slowShare:0};
  const expo = mean=> mean<=0 ? 0 : -Math.log(1 - rnd()*.999999) * mean;
  const pick = (list, wts)=>{ const t = wts.reduce((a,b)=>a+b,0); if(t<=0) return null; let x = rnd()*t; for(let i=0;i<list.length;i++){ x -= wts[i]; if(x<=0) return list[i]; } return list[list.length-1]; };
  const isRead = ()=> rnd() < (spec.reads==null ? .9 : spec.reads);
  for(let i=0;i<count;i++){
    let id = roots[0], t = 0, guard = 0, read = isRead(), first = true;
    while(id && guard++ < 24){
      const n = N[id], r = R[id], K = RIG_KINDS[n.kind];
      /* with signed tokens, only sign-ins and refreshes stop at the auth service; the rest go straight past */
      const skip = n.kind==='auth' && n.mode==='token' && rnd() >= RIG_AUTH_LOGINS;
      if(n.kind!=='client' && n.kind!=='cron' && !skip){ const pre = K.prep ? K.prep(n) : null, ms = r.ms!=null ? r.ms : n.ms!=null ? n.ms : pre ? pre.ms : K.ms;
        /* a scattered read waits for the slowest shard; a search index always scatters its queries */
        let w = expo(r.wait - ms); if(read && ((spec.scatter && (n.kind==='sql' || n.kind==='nosql')) || n.kind==='search')) for(let s = 1; s < (n.shards || 1); s++) w = Math.max(w, expo(r.wait - ms));
        t += ms + w; t += first ? RIG_NET_MS : RIG_DC_MS; first = false; }
      if(n.kind==='ws' && read) break;                       /* answered over the open connection */
      const ch = kids[id].filter(c=> !['monitor', 'registry', 'cdc'].includes(N[c].kind)); if(!ch.length) break;
      if(n.kind==='breaker' && r.open) break;                /* answered at once by the open breaker */
      if((n.kind==='cache' || n.kind==='cdn' || n.kind==='semcache') && read){ const hit = n.hit==null ? (n.kind==='cdn' ? .8 : n.kind==='semcache' ? RIG_SEM_HIT : .9) : n.hit; if(rnd() < hit) break; }
      if(n.kind==='queue' || n.kind==='kafka') break;       /* the caller gets "accepted" once the job is queued */
      /* follow a wire in proportion to the traffic it carries */
      const live = ch.map(c=> (E[id+'>'+c] ? E[id+'>'+c].rate : 0) + 1e-9);
      let next;
      if(n.kind==='app' || n.kind==='web' || n.kind==='worker'){
        const caches = ch.filter(c=>N[c].kind==='cache'), dbs = ch.filter(c=>N[c].kind==='sql'||N[c].kind==='nosql'), qs = ch.filter(c=>N[c].kind==='queue'||N[c].kind==='kafka');
        const srch = ch.filter(c=>N[c].kind==='search' || N[c].kind==='geo'), exts = ch.filter(c=>N[c].kind==='ext' || (N[c].kind==='breaker' && kids[c].some(x=> N[x].kind==='ext')));
        /* a write waits for the outside provider's answer before going on; a failing provider holds it for the
           whole timeout, unless an open breaker answers at once */
        if(!read && exts.length){ let x = exts[Math.floor(rnd()*exts.length)];
          if(N[x].kind==='breaker'){ if(R[x].open) x = null; else x = kids[x].find(y=> N[y].kind==='ext'); }
          if(x){ const ex = N[x], ms = ex.ms!=null ? ex.ms : RIG_KINDS.ext.ms, dead = (ex.n || 1) - (ex.down || 0) <= 0;
            t += dead ? RIG_TIMEOUT : ms + expo(R[x].wait - ms); } }
        /* AI calls happen one after another before the answer: the guardrail checks the text, the question is
           embedded and searched, then a GPU model server (or a semantic cache in front of one) answers */
        const leafT = x=>{ const nx = N[x], px = RIG_KINDS[nx.kind].prep ? RIG_KINDS[nx.kind].prep(nx) : null, ms = R[x].ms!=null ? R[x].ms : px ? px.ms : RIG_KINDS[nx.kind].ms;
          return ((nx.n || 1) - (nx.down || 0) <= 0 ? RIG_TIMEOUT : ms + expo(R[x].wait - ms)) + RIG_DC_MS; };
        const one = kd=>{ const xs = ch.filter(c=> N[c].kind===kd); return xs.length ? xs[Math.floor(rnd()*xs.length)] : null; };
        const gens = ch.filter(c=> N[c].kind==='gpu' || N[c].kind==='semcache');
        const gd = one('guard'); if(gd) t += leafT(gd);
        if(read){ ['embed', 'vector'].forEach(kd=>{ const x = one(kd); if(x) t += leafT(x); }); }
        if(read && gens.length){ id = gens[Math.floor(rnd()*gens.length)]; continue; }
        if(read) next = caches.length ? caches[Math.floor(rnd()*caches.length)] : srch.length ? srch[Math.floor(rnd()*srch.length)] : dbs.length ? dbs[Math.floor(rnd()*dbs.length)] : ch[Math.floor(rnd()*ch.length)];
        else { const oth = ch.filter(c=> !exts.includes(c)); next = qs.length ? qs[0] : dbs.length ? dbs[0] : oth.length ? oth[Math.floor(rnd()*oth.length)] : null; }
      } else next = pick(ch, live);
      id = next;
    }
    L.push(t);
  }
  L.sort((a,b)=>a-b);
  const q = p=> L[Math.min(L.length-1, Math.floor(p*L.length))];
  return {p50:q(.5), p95:q(.95), p99:q(.99), slowShare: L.filter(x=>x>RIG_TIMEOUT).length / L.length};
}

/* ---------- number formats ---------- */
const rigFmt = {
  rps: v=> v>=1e6 ? (v/1e6).toFixed(v<1e7?1:0).replace(/\.0$/,'')+'M' : v>=1e3 ? (v/1e3).toFixed(v<1e4?1:0).replace(/\.0$/,'')+'k' : String(Math.round(v)),
  ms: v=> v>=1000 ? (v/1000).toFixed(v<1e4?1:0)+' s' : v>=10 ? Math.round(v)+' ms' : v.toFixed(1)+' ms',
  pct: v=> v<1 && v>0 ? v.toFixed(1)+'%' : Math.round(v)+'%',
  usd: v=> '$'+Math.round(v).toLocaleString('en-US'),
};
function rigState(util, dead){ if(dead) return 'down'; if(util > 1) return 'over'; if(util > .85) return 'hot'; if(util > .6) return 'busy'; return 'calm'; }
const RIG_STATE_WORD = {calm:'Calm', busy:'Busy', hot:'Near its limit', over:'Overloaded: dropping requests', down:'Down'};

/* ---------- the pictures ---------- */
/* Each part is a flat vector object on a 64 x 56 frame, centred on (0,0). Classes: .b body, .k kind colour, .l light line, .d dark detail. */
/* glyphs are drawn in a 60-unit box; parts on a rig are shown 1.15 times that (owner ask: bigger parts) */
const RIG_GS = 1.15;
const RIG_GLYPH = {
  client:`<rect class="b" x="-30" y="-22" width="42" height="28" rx="3"/><rect class="sc" x="-27" y="-19" width="36" height="22" rx="1.5"/><path class="l" d="M-23 -13h14M-23 -8h22M-23 -3h10"/><path class="b" d="M-36 8h54l-4 6h-46z"/><rect class="b" x="16" y="-14" width="16" height="28" rx="3.5"/><rect class="sc" x="18.5" y="-10" width="11" height="19" rx="1"/><circle class="d" cx="24" cy="11.5" r="1"/>`,
  dns:`<rect class="b" x="-24" y="-24" width="48" height="48" rx="8"/><circle class="k" cx="0" cy="-4" r="13"/><path class="l w" d="M-13 -4h26M0 -17c-6 6-6 20 0 26M0 -17c6 6 6 20 0 26"/><path class="d" d="M-14 16h28"/>`,
  cdn:`<circle class="b" cx="0" cy="0" r="24"/><circle class="k" cx="0" cy="0" r="19"/><path class="l w" d="M-19 0h38M0 -19c-8 8-8 30 0 38M0 -19c8 8 8 30 0 38M-16 -10h32M-16 10h32"/><circle class="pin" cx="-9" cy="-6" r="3.2"/><circle class="pin" cx="10" cy="4" r="3.2"/><circle class="pin" cx="-2" cy="12" r="3.2"/>`,
  firewall:`<rect class="b" x="-28" y="-22" width="56" height="44" rx="5"/><path class="k" d="M-25 -19h24v10h-24zM2 -19h23v10H2zM-25 -6h11v10h-11zM-11 -6h24v10h-24zM16 -6h9v10h-9zM-25 7h24v12h-24zM2 7h23v12H2z"/>`,
  lb:`<path class="b" d="M0 -26l26 14v24L0 26l-26-14v-24z"/><path class="k" d="M0 -20l20 11v18L0 20l-20-11V-9z"/><path class="l w" d="M-12 0h9M-3 0l10-8M-3 0h11M-3 0l10 8"/><path class="w" d="M8 -11l4 3-5 1zM9 -2l4 2-4 2zM7 7l5 1-4 3z"/>`,
  gateway:`<path class="b" d="M-28 24v-30c0-14 12-22 28-22s28 8 28 22v30z"/><path class="sc" d="M-14 24v-22c0-8 6-12 14-12s14 4 14 12v22z"/><path class="k" d="M-28 -4h56v6h-56z"/><path class="d" d="M-6 6h12M-6 12h12M-6 18h12"/>`,
  web:`<rect class="b" x="-26" y="-24" width="52" height="48" rx="5"/><rect class="sc" x="-21" y="-19" width="42" height="26" rx="2"/><path class="k" d="M-21 -19h42v6h-42z"/><path class="l" d="M-17 -6h22M-17 0h14"/><path class="d" d="M-18 14h20"/><circle class="led" cx="17" cy="14" r="2.4"/>`,
  app:`<rect class="b" x="-28" y="-24" width="56" height="48" rx="5"/><g class="units"><rect class="u" x="-24" y="-20" width="48" height="12" rx="2"/><rect class="u" x="-24" y="-6" width="48" height="12" rx="2"/><rect class="u" x="-24" y="8" width="48" height="12" rx="2"/></g><path class="d" d="M-19 -14h16M-19 0h16M-19 14h16"/><circle class="led" cx="17" cy="-14" r="2.4"/><circle class="led l2" cx="17" cy="0" r="2.4"/><circle class="led l3" cx="17" cy="14" r="2.4"/>`,
  worker:`<circle class="b" cx="0" cy="0" r="25"/><g class="gear"><path class="k" d="${rigGear(0,0,11,17,8)}"/><circle class="b" cx="0" cy="0" r="6"/></g>`,
  cache:`<path class="b" d="M-26 6l26 13 26-13v8L0 27l-26-13z"/><path class="k" d="M-26 6L0 -7l26 13L0 19z"/><path class="b" d="M-26 -6l26 13 26-13v6L0 13l-26-13z" opacity=".9"/><path class="k2" d="M-26 -6L0 -19l26 13L0 7z"/><path class="w" d="M2 -16l-7 9h6l-4 8 10-11h-6l4-6z"/>`,
  sql:`<path class="b" d="M-22 -16v32c0 5 10 9 22 9s22-4 22-9v-32"/><ellipse class="k" cx="0" cy="-16" rx="22" ry="8"/><path class="l" d="M-22 -4c0 5 10 9 22 9s22-4 22-9M-22 8c0 5 10 9 22 9s22-4 22-9"/>`,
  nosql:`<path class="b" d="M-24 -10l12-7 12 7v14l-12 7-12-7z"/><path class="k" d="M0 -10l12-7 12 7v14l-12 7-12-7z"/><path class="b" d="M-12 10l12-7 12 7v14l-12 7-12-7z"/><path class="k2" d="M-24 -10l12-7 12 7-12 7z"/>`,
  queue:`<rect class="b" x="-30" y="-14" width="60" height="28" rx="14"/><g class="slots"></g><path class="d" d="M22 -6l6 6-6 6"/>`,
  kafka:`<rect class="b" x="-28" y="-24" width="56" height="48" rx="5"/><path class="k" d="M-22 -16h10v32h-10z"/><path class="k2" d="M-9 -16h10v32H-9z"/><path class="k" d="M4 -16h10v32H4z"/><path class="sc" d="M17 -16h5v32h-5z"/>`,
  ratelimit:`<rect class="b" x="-26" y="-24" width="52" height="48" rx="6"/><path class="k" d="M-18 -16h36l-13 15v13l-10 7v-20z"/><path class="d" d="M-14 -20h28"/>`,
  monitor:`<rect class="b" x="-28" y="-23" width="56" height="40" rx="5"/><rect class="sc" x="-23" y="-18" width="46" height="29" rx="2"/><path class="l" style="stroke:var(--k);stroke-width:2.2" d="M-19 5l8-8 6 5 8-12 8 6 7-4"/><path class="d" d="M-10 24h20"/>`,
  search:`<rect class="b" x="-27" y="-22" width="50" height="44" rx="5"/><path class="l" d="M-21 -12h14M-21 -4h10M-21 4h12M-21 12h8"/><circle class="k" cx="8" cy="-3" r="12"/><circle class="sc" cx="8" cy="-3" r="7"/><path class="k" d="M15 6l4-3 10 10-4 3z"/>`,
  ext:`<path class="b" d="M-22 16H20a11 11 0 0 0 3-21.5A15 15 0 0 0-5-12a11 11 0 0 0-17 8A10 10 0 0 0-22 16z"/><path class="k2" d="M-14 10H14a6 6 0 0 0 1-11.5A9 9 0 0 0-3-5a7 7 0 0 0-11 5A5 5 0 0 0-14 10z"/><path class="l w" d="M-6 8l10-10M-1-2h5v5"/>`,
  ws:`<rect class="b" x="-27" y="-24" width="54" height="48" rx="6"/><path class="k" d="M-21 -18h42v8h-42z"/><path class="l" d="M-12 -4v20M-17 1l5-5 5 5M12 16v-20M7 11l5 5 5-5"/><circle class="led" cx="0" cy="6" r="2.4"/>`,
  stream:`<rect class="b" x="-28" y="-22" width="56" height="44" rx="5"/><path class="k" d="M-22 -14h12v28h-12z" opacity=".35"/><path class="l" style="stroke:var(--k);stroke-width:2.2" d="M-22 -6c5-5 9 5 14 0s9-5 14 0 9 5 14 0"/><path class="l" d="M-22 6c5-5 9 5 14 0s9-5 14 0 9 5 14 0"/><path class="k" d="M18 -12l6 6-6 6z"/>`,
  auth:`<path class="b" d="M0 -26l22 8v14c0 15-9 25-22 30-13-5-22-15-22-30v-14z"/><path class="k" d="M0 -20l16 6v10c0 11-6 18-16 22-10-4-16-11-16-22v-10z"/><circle class="w" cx="0" cy="-3" r="4.5"/><path class="w" d="M-2 0h4l1.5 10h-7z"/>`,
  gpu:`<rect class="b" x="-28" y="-22" width="56" height="44" rx="5"/><rect class="k" x="-21" y="-15" width="26" height="30" rx="3"/><rect class="sc" x="-15" y="-9" width="14" height="18" rx="1.5"/><path class="d" d="M-25 -19v-5M-17 -19v-5M-9 -19v-5M-1 -19v-5M-25 19v5M-17 19v5M-9 19v5M-1 19v5"/><path class="l" style="stroke:var(--k);stroke-width:2.2" d="M10 -12h12M10 -4h12M10 4h12M10 12h12"/><circle class="led" cx="22" cy="-17" r="2.2"/>`,
  vector:`<rect class="b" x="-27" y="-23" width="54" height="46" rx="6"/><path class="l" d="M-19 15L-19 -15M-19 15L19 15"/><circle class="k" cx="-7" cy="-5" r="3.4"/><circle class="k" cx="1" cy="-11" r="3.4"/><circle class="k" cx="9" cy="2" r="3.4"/><circle class="sc" cx="-9" cy="7" r="3"/><circle class="sc" cx="14" cy="-9" r="3"/><path class="l" style="stroke:var(--k);stroke-width:1.8" d="M-7 -5L1 -11M-7 -5L9 2"/>`,
  semcache:`<path class="b" d="M-26 6l26 13 26-13v8L0 27l-26-13z"/><path class="k" d="M-26 6L0 -7l26 13L0 19z"/><path class="b" d="M-26 -6l26 13 26-13v6L0 13l-26-13z" opacity=".9"/><circle class="sc" cx="-6" cy="-14" r="3"/><circle class="sc" cx="6" cy="-18" r="3"/><circle class="k" cx="0" cy="-22" r="2.6"/><path class="l" style="stroke:var(--k);stroke-width:1.6" d="M-6 -14L6 -18L0 -22"/>`,
  guard:`<path class="b" d="M0 -25l22 8v12c0 15-10 24-22 30C-12 19-22 10-22 -5v-12z"/><path class="k" d="M0 -18l15 5.5v8.5c0 10-7 16.5-15 21C-8 12.5-15 6-15 -4v-8.5z"/><path class="l" style="stroke:#fff;stroke-width:2.6;fill:none" d="M-7 0l5 5 9-10"/>`,
  embed:`<rect class="b" x="-27" y="-22" width="54" height="44" rx="6"/><path class="l" d="M-18 -10h14M-18 -3h10M-18 4h14M-18 11h8"/><path class="d" d="M0 0h6"/><path class="d" d="M3 -4l4 4-4 4"/><rect class="k" x="10" y="-15" width="9" height="30" rx="2"/><path class="sc" d="M12 -10h5M12 -4h5M12 2h5M12 8h5"/>`,
  cron:`<circle class="b" cx="0" cy="0" r="25"/><circle class="sc" cx="0" cy="0" r="19"/><path class="d" d="M0 -16v3M0 13v3M-16 0h3M13 0h3"/><path class="l" style="stroke:var(--k);stroke-width:2.8" d="M0 0v-11M0 0l8 5"/><circle class="k" cx="0" cy="0" r="3"/><path class="k" d="M-21 -21l7 -4 3 5zM21 -21l-7 -4-3 5z"/>`,
  breaker:`<rect class="b" x="-24" y="-25" width="48" height="50" rx="6"/><rect class="sc" x="-17" y="-18" width="34" height="36" rx="3"/><path class="d" d="M-11 -12h6M-11 12h6"/><circle class="k" cx="-8" cy="-12" r="3"/><circle class="k" cx="-8" cy="12" r="3"/><path class="l" style="stroke:var(--k);stroke-width:3" d="M-8 12L8 -6"/><circle class="led" cx="11" cy="12" r="2.6"/>`,
  registry:`<rect class="b" x="-24" y="-25" width="48" height="50" rx="6"/><path class="k" d="M-24 -19a6 6 0 0 1 6 -6h36a6 6 0 0 1 6 6v5h-48z"/><circle class="led" cx="-14" cy="-4" r="2.6"/><circle class="led l2" cx="-14" cy="6" r="2.6"/><circle class="led l3" cx="-14" cy="16" r="2.6"/><path class="l" d="M-7 -4h20M-7 6h16M-7 16h18"/>`,
  cdc:`<path class="b" d="M-24 -14v28c0 5 8 8 18 8s18-3 18-8v-28"/><ellipse class="k" cx="-6" cy="-14" rx="18" ry="7"/><path class="l" d="M-24 -2c0 5 8 8 18 8s18-3 18-8"/><path class="l" style="stroke:var(--k);stroke-width:2.6" d="M14 4h14M23 -2l6 6-6 6"/><path class="k2" d="M8 18h20v6H8z"/>`,
  geo:`<rect class="b" x="-26" y="-24" width="52" height="48" rx="6"/><path class="d" d="M-26 -8h52M-26 8h52M-9 -24v48M9 -24v48"/><path class="k" d="M0 -18c-8 0-13 6-13 12 0 9 13 21 13 21s13-12 13-21c0-6-5-12-13-12z"/><circle class="w" cx="0" cy="-6" r="4.5"/>`,
  dwh:`<path class="b" d="M-28 -6L0 -24l28 18v30h-56z"/><path class="k2" d="M-28 -6L0 -24l28 18z"/><rect class="k" x="-19" y="0" width="8" height="18" rx="1.5"/><rect class="k" x="-6" y="-6" width="8" height="24" rx="1.5"/><rect class="k" x="7" y="4" width="8" height="14" rx="1.5"/><path class="d" d="M-24 22h48"/>`,
  blob:`<path class="b" d="M-24 -14h48l-5 38h-38z"/><ellipse class="k" cx="0" cy="-14" rx="24" ry="7"/><path class="l" d="M-20 2h40M-18 12h36"/>`,
};
function rigGear(cx, cy, r1, r2, n){ let d = ''; for(let i=0;i<n*4;i++){ const a = (i/(n*4))*Math.PI*2 - Math.PI/2, r = (i%4<2) ? r2 : r1; d += (i?'L':'M') + (cx+r*Math.cos(a)).toFixed(1) + ' ' + (cy+r*Math.sin(a)).toFixed(1); } return d+'Z'; }

/* ---------- the view ---------- */
const RIG_SVG = 'http://www.w3.org/2000/svg';
const Rig = {
  /* opts: {nodes:[{id, kind, x, y, label, n}], edges:[[a,b]], w, h, label, onNode(id, el), tools: true|false, compact} */
  mount(host, opts){
    const R = {host, o:opts, view:null, base:null, raf:0, last:0, pk:[], acc:{}, M:null, visible:true, drag:null, hover:null, packets: !RM};
    const W = opts.w || 1000, H = opts.h || 520;
    R.base = {x:0, y:0, w:W, h:H}; R.view = Object.assign({}, R.base);
    host.classList.add('rig'); if(opts.fx) host.classList.add('rig-fx');
    host.innerHTML = `<div class="rig-stage" tabindex="-1">
        <svg class="rig-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(opts.label||'Architecture diagram')}">
          <defs><pattern id="rig-grid-${opts.id||'x'}" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" class="rig-gridline"/></pattern></defs>
          <rect class="rig-bg" x="-2000" y="-2000" width="${W+4000}" height="${H+4000}" fill="url(#rig-grid-${opts.id||'x'})"/>
          <g class="rig-wires"></g><g class="rig-pk"></g><g class="rig-nodes"></g>
        </svg>
        <div class="rig-tip" role="tooltip" hidden></div>
      </div>
      ${opts.tools===false ? '' : `<div class="rig-tools" role="toolbar" aria-label="Diagram view">
        <button type="button" data-z="in" aria-label="Zoom in" title="Zoom in"><svg class="ico" viewBox="0 0 24 24"><path d="M12 6v12M6 12h12"/></svg></button>
        <button type="button" data-z="out" aria-label="Zoom out" title="Zoom out"><svg class="ico" viewBox="0 0 24 24"><path d="M6 12h12"/></svg></button>
        <button type="button" data-z="fit" aria-label="Fit to view" title="Fit to view"><svg class="ico" viewBox="0 0 24 24"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg></button>
        <button type="button" data-z="full" aria-label="Full screen" title="Full screen"><svg class="ico" viewBox="0 0 24 24"><path d="M8 3H3v5M16 3h5v5M21 16v5h-5M3 16v5h5"/></svg></button>
      </div>`}`;
    R.svg = host.querySelector('.rig-svg'); R.tip = host.querySelector('.rig-tip'); R.stage = host.querySelector('.rig-stage');
    R.gW = R.svg.querySelector('.rig-wires'); R.gP = R.svg.querySelector('.rig-pk'); R.gN = R.svg.querySelector('.rig-nodes');
    Rig.draw(R);
    Rig.bind(R);
    if('IntersectionObserver' in window){
      R.io = new IntersectionObserver(es=>{ R.visible = es.some(e=>e.isIntersecting); if(R.visible) Rig.kick(R); });
      R.io.observe(host);
    }
    return R;
  },
  /* redraw parts and wires after the layout changed (a part added, moved or removed) */
  draw(R){
    const o = R.o;
    R.byId = {}; o.nodes.forEach(n=> R.byId[n.id] = n);
    R.gW.innerHTML = o.edges.map(([a,b])=>{ const A = R.byId[a], B = R.byId[b]; if(!A || !B) return '';
      return `<g class="rig-w" data-e="${a}>${b}"><path class="rig-w-base" d="${Rig.path(A,B)}"/><path class="rig-w-flow" d="${Rig.path(A,B)}"/><text class="rig-w-t" text-anchor="middle"></text></g>`; }).join('');
    const had = R.seen || null;
    R.gN.innerHTML = o.nodes.map(n=> Rig.nodeSvg(n, o)).join('');
    /* fx (home hero): parts and wires that were not there before grow in, so adding Redis reads as a change, not a cut */
    R.seen = new Set(o.nodes.map(n=>n.id));
    R.gW.querySelectorAll('.rig-w').forEach(g=>{ const p = g.querySelector('.rig-w-base'), L = p.getTotalLength(), m = p.getPointAtLength(L*.6);
      const t = g.querySelector('.rig-w-t'); t.setAttribute('x', m.x); t.setAttribute('y', m.y - 7); g._p = p; g._L = L; });
    R.wires = {}; R.gW.querySelectorAll('.rig-w').forEach(g=> R.wires[g.dataset.e] = g);
    if(o.fx && had && !RM){
      R.gN.querySelectorAll('.rig-n').forEach(g=>{ if(!had.has(g.dataset.id)) g.classList.add('rig-in'); });
      Object.entries(R.wires).forEach(([k, g])=>{ const [a, b] = k.split('>'); if(!had.has(a) || !had.has(b)){ g.classList.add('rig-in'); g.style.setProperty('--len', Math.ceil(g._L)); } });
    }
    R.gN.querySelectorAll('.rig-n').forEach(g=>{
      g.addEventListener('pointerenter', ()=>{ Rig.tipShow(R, g.dataset.id); if(o.fx) Rig.trace(R, g.dataset.id); });
      g.addEventListener('pointerleave', ()=>{ Rig.tipHide(R); if(o.fx) Rig.trace(R, null); });
      g.addEventListener('focus', ()=> Rig.tipShow(R, g.dataset.id));
      g.addEventListener('blur', ()=> Rig.tipHide(R));
      g.addEventListener('click', e=>{ if(R.moved) return; if(o.onNode) o.onNode(g.dataset.id, e); });
      g.addEventListener('keydown', e=>{ if((e.key==='Enter' || e.key===' ') && o.onNode){ e.preventDefault(); o.onNode(g.dataset.id, e); } });
    });
    if(R.M) Rig.paint(R, R.M);
  },
  path(A, B){
    const dx = B.x - A.x, dy = B.y - A.y;
    const off = 40;
    if(Math.abs(dx) >= Math.abs(dy)*.6){
      const s = Math.sign(dx)||1, x1 = A.x + s*off, x2 = B.x - s*off, mx = (x1+x2)/2;
      return `M${x1} ${A.y}C${mx} ${A.y} ${mx} ${B.y} ${x2} ${B.y}`;
    }
    const s = Math.sign(dy)||1, y1 = A.y + (s>0 ? 62 : -34), y2 = B.y + (s>0 ? -34 : 62), my = (y1+y2)/2;
    return `M${A.x} ${y1}C${A.x} ${my} ${B.x} ${my} ${B.x} ${y2}`;
  },
  nodeSvg(n, o){
    const K = RIG_KINDS[n.kind], label = n.label || K.name;
    const stack = Math.min(3, (n.n||1)) - 1;
    const backs = Array.from({length:stack}, (_, i)=>`<g class="rig-back" transform="translate(${(stack-i)*6},${-(stack-i)*6}) scale(${RIG_GS})">${RIG_GLYPH[n.kind]}</g>`).join('');
    return `<g class="rig-n k-${n.kind}" data-id="${esc(n.id)}" transform="translate(${n.x},${n.y})" tabindex="0" role="button" aria-label="${esc(label)}" style="--k:${K.tint}">
      <ellipse class="rig-halo" cx="0" cy="4" rx="44" ry="36"/>
      ${o.fx ? `<ellipse class="rig-ground" cx="${stack*3}" cy="${n.kind==='client' ? 18 : 28}" rx="${30+stack*3}" ry="4"/>` : ''}${backs}<g class="rig-g"><g transform="scale(${RIG_GS})">${RIG_GLYPH[n.kind]}</g></g>
      <g class="rig-x" aria-hidden="true"><path d="M-10 -10l20 20M10 -10l-20 20"/></g>
      ${o.fx && n.kind!=='client' ? `<g class="rig-drop" aria-hidden="true" transform="translate(0,${-40-stack*8})"><rect class="rig-drop-b" x="-38" y="-10" width="76" height="18" rx="9"/><text class="rig-drop-t" y="3" text-anchor="middle"></text></g>` : ''}
      <text class="rig-lbl" y="${o.compact ? 44 : 48}" text-anchor="middle">${esc(label)}${(n.n||1)>1 ? ` <tspan class="rig-cnt">×${n.n}</tspan>` : ''}</text>
      ${n.kind==='client' ? '' : `<g class="rig-meter" transform="translate(-22,${o.compact ? 52 : 56})"><rect class="rig-m-bg" width="44" height="3" rx="1.5"/><rect class="rig-m-fg" width="0" height="3" rx="1.5"/></g>`}
    </g>`;
  },
  /* apply a solved model: states, meters, wire thickness and the numbers on the wires */
  paint(R, M){
    R.M = M;
    R.o.nodes.forEach(n=>{
      const g = R.gN.querySelector(`.rig-n[data-id="${CSS.escape(n.id)}"]`); if(!g) return;
      const r = M.node[n.id] || {}, dead = (n.n||1) - (n.down||0) <= 0;
      const st = n.kind==='client' ? 'calm' : rigState(r.util||0, dead);
      g.dataset.state = st;
      const fg = g.querySelector('.rig-m-fg'); if(fg) fg.setAttribute('width', Math.min(44, 44*Math.min(1, r.util||0)));
      const dr = g.querySelector('.rig-drop-t'); if(dr){ const lost = st==='over' && r.failed >= 1; dr.textContent = lost ? `−${rigFmt.rps(r.failed)}/s lost` : ''; g.classList.toggle('dropping', lost);
        if(lost){ const w = Math.max(64, dr.getComputedTextLength() + 18); const b = g.querySelector('.rig-drop-b'); b.setAttribute('width', w); b.setAttribute('x', -w/2); } }
      if(n.kind==='queue'){ const sl = g.querySelector('.slots'); if(sl){ const k = Math.min(7, Math.ceil((n.depth||0) > 0 ? Math.log10((n.depth||0)+1)*2 : 0));
        sl.innerHTML = Array.from({length:7}, (_, i)=>`<rect class="${i<k?'k':'sc'}" x="${-24+i*6.4}" y="-8" width="5" height="16" rx="1.2"/>`).join(''); } }
    });
    Object.entries(R.wires||{}).forEach(([k, g])=>{
      const e = M.edge[k] || {rate:0, fail:0};
      const w = e.rate > 0 ? Math.min(6, 1 + Math.log10(e.rate+1)*1.1) : 0;
      const f = g.querySelector('.rig-w-flow'); f.style.strokeWidth = w; f.classList.toggle('bad', e.fail > e.rate*.02 && e.fail > 1);
      g.querySelector('.rig-w-t').textContent = e.rate >= 1 ? rigFmt.rps(e.rate)+'/s' : '';
      g.classList.toggle('idle', e.rate < .5);
    });
    if(R.hover) Rig.tipShow(R, R.hover);
    Rig.kick(R);
  },
  /* fx: hovering a part lights the wires it talks to and quiets the rest */
  trace(R, id){
    R.svg.classList.toggle('tracing', !!id);
    Object.entries(R.wires||{}).forEach(([k, g])=>{ const [a, b] = k.split('>'); g.classList.toggle('hl', !!id && (a===id || b===id)); });
    R.gN.querySelectorAll('.rig-n').forEach(g=>{ const n = g.dataset.id; g.classList.toggle('hl', !!id && (n===id || !!(R.wires[id+'>'+n] || R.wires[n+'>'+id]))); });
  },
  bump(R, id){ if(RM) return; const g = R.gN.querySelector(`.rig-n[data-id="${CSS.escape(id)}"]`); if(!g) return; g.classList.remove('bump'); void g.getBBox(); g.classList.add('bump'); },
  /* fx: a request that arrives makes the part's outline answer; a dropped one leaves a small red mark where it died */
  hit(R, id, t){ const g = R.gN.querySelector(`.rig-n[data-id="${CSS.escape(id)}"]`); if(!g || (g._hit && t - g._hit < 1100)) return; g._hit = t;
    g.classList.remove('ack'); void g.getBBox(); g.classList.add('ack'); },
  burst(R, x, y){ const el = document.createElementNS(RIG_SVG, 'path'); el.setAttribute('d', `M${x-3.5} ${y-3.5}l7 7M${x+3.5} ${y-3.5}l-7 7`); el.setAttribute('class', 'rig-burst'); R.gP.appendChild(el); setTimeout(()=> el.remove(), 700); },
  tipShow(R, id){
    R.hover = id;
    const n = R.byId[id], K = RIG_KINDS[n.kind], r = (R.M && R.M.node[id]) || null, tip = R.tip;
    const rows = [];
    if(r && n.kind!=='client'){
      const capI = n.cap || K.cap, alive = (n.n||1) - (n.down||0);
      rows.push(['State', RIG_STATE_WORD[rigState(r.util, alive<=0)]]);
      rows.push(['Incoming', rigFmt.rps(r.offered)+'/s']);
      if(n.kind==='ext') rows.push(['Quota', alive > 0 ? `${rigFmt.rps(capI)}/s` : 'outage']);
      else if(n.kind!=='search') rows.push(['Capacity', capI===Infinity ? 'unlimited' : `${rigFmt.rps(capI*(n.kind==='sql' ? 1+(n.replicas||0) : 1)*Math.max(0,alive)*(n.shards||1))}/s (${alive} of ${n.n||1} up)`]);
      rows.push(['Busy', rigFmt.pct(Math.min(999, 100*r.util))]);
      if(r.failed > .5) rows.push(['Dropped', rigFmt.rps(r.failed)+'/s']);
      if(r.hits!=null) rows.push([n.kind==='ws' ? 'Checks answered' : 'Hits', rigFmt.rps(r.hits)+'/s']);
      (r.facts || []).forEach(f=> rows.push(f));
      rows.push(['Time inside', rigFmt.ms(r.wait||0)]);
      if(n.depth!=null) rows.push(['Waiting', Math.round(n.depth).toLocaleString('en-US')+' jobs']);
    }
    tip.innerHTML = `<b>${esc(n.label || K.name)}</b><span class="rig-tip-k">${esc(n.tools || K.name)}</span><p>${esc(n.help || K.help)}</p>` +
      (rows.length ? `<dl>${rows.map(([a,b])=>`<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl>` : '');
    tip.hidden = false;
    /* place it beside the part, inside the stage */
    const g = R.gN.querySelector(`.rig-n[data-id="${CSS.escape(id)}"]`); if(!g) return;
    const sb = R.stage.getBoundingClientRect(), gb = g.getBoundingClientRect();
    const tw = tip.offsetWidth, th = tip.offsetHeight;
    let x = gb.right - sb.left + 8, y = gb.top - sb.top;
    if(x + tw > sb.width - 8) x = gb.left - sb.left - tw - 8;
    if(x < 8) x = Math.max(8, Math.min(sb.width - tw - 8, gb.left - sb.left + gb.width/2 - tw/2));
    y = Math.max(8, Math.min(sb.height - th - 8, y));
    tip.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`;
  },
  tipHide(R){ R.hover = null; R.tip.hidden = true; },
  /* ---------- zoom, pan, full screen ---------- */
  setView(R, v){
    const B = R.base, minW = B.w/3, maxW = B.w*1.6;
    const w = Math.max(minW, Math.min(maxW, v.w)), h = w * B.h/B.w;
    const cx = v.x + v.w/2, cy = v.y + v.h/2;
    R.view = {x: cx - w/2, y: cy - h/2, w, h};
    R.svg.setAttribute('viewBox', `${R.view.x.toFixed(1)} ${R.view.y.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`);
    Rig.tipHide(R);
  },
  zoom(R, f, px, py){
    const v = R.view, x = px==null ? v.x + v.w/2 : px, y = py==null ? v.y + v.h/2 : py;
    const w = v.w*f, h = v.h*f;
    Rig.setView(R, {x: x - (x - v.x)*f, y: y - (y - v.y)*f, w, h});
  },
  toSvg(R, cx, cy){ const b = R.svg.getBoundingClientRect(); return {x: R.view.x + (cx - b.left)/b.width*R.view.w, y: R.view.y + (cy - b.top)/b.height*R.view.h}; },
  bind(R){
    const host = R.host, svg = R.svg;
    host.querySelectorAll('.rig-tools [data-z]').forEach(b=> b.onclick = ()=>{
      const z = b.dataset.z;
      if(z==='in') Rig.zoom(R, .8); else if(z==='out') Rig.zoom(R, 1.25); else if(z==='fit') Rig.setView(R, R.base); else Rig.fullscreen(R);
    });
    svg.addEventListener('wheel', e=>{
      if(!(e.ctrlKey || e.metaKey || host.classList.contains('is-full'))) return;
      e.preventDefault(); const p = Rig.toSvg(R, e.clientX, e.clientY); Rig.zoom(R, e.deltaY > 0 ? 1.12 : .89, p.x, p.y);
    }, {passive:false});
    svg.addEventListener('pointerdown', e=>{
      if(R.o.editing && e.target.closest('.rig-n, .rig-port')) return;
      if(e.button!==0) return;
      if(e.pointerType==='touch' && !host.classList.contains('is-full')) return;   /* let a finger scroll the page */
      R.drag = {x:e.clientX, y:e.clientY, v:Object.assign({}, R.view)}; R.moved = false;
    });
    window.addEventListener('pointermove', e=>{
      if(!R.drag) return;
      const b = svg.getBoundingClientRect(), dx = (e.clientX - R.drag.x)/b.width*R.view.w, dy = (e.clientY - R.drag.y)/b.height*R.view.h;
      if(Math.abs(e.clientX - R.drag.x) + Math.abs(e.clientY - R.drag.y) > 4){ R.moved = true; host.classList.add('panning'); }
      if(R.moved) Rig.setView(R, {x:R.drag.v.x - dx, y:R.drag.v.y - dy, w:R.view.w, h:R.view.h});
    });
    window.addEventListener('pointerup', ()=>{ if(R.drag){ R.drag = null; host.classList.remove('panning'); setTimeout(()=> R.moved = false, 0); } });
    svg.addEventListener('dblclick', e=>{ if(!e.target.closest('.rig-n')) Rig.setView(R, R.base); });
    host.addEventListener('keydown', e=>{
      if(e.target.closest('input, textarea')) return;
      if(e.key==='+' || e.key==='='){ Rig.zoom(R, .8); e.preventDefault(); }
      else if(e.key==='-'){ Rig.zoom(R, 1.25); e.preventDefault(); }
      else if(e.key==='0'){ Rig.setView(R, R.base); e.preventDefault(); }
      else if(e.key==='Escape' && host.classList.contains('is-full') && !document.fullscreenElement){ Rig.fullscreen(R); }
    });
    document.addEventListener('fullscreenchange', ()=>{ host.classList.toggle('is-full', document.fullscreenElement===R.fullEl); Rig.syncFullBtn(R); });
  },
  fullscreen(R){
    /* full screen covers the whole lab (picture and controls) when the host sits inside one */
    const el = R.o.fullEl || R.host; R.fullEl = el;
    if(document.fullscreenElement){ document.exitFullscreen(); return; }
    if(el.requestFullscreen && !el.classList.contains('is-full-css')){
      el.requestFullscreen().then(()=>{ R.host.classList.add('is-full'); el.classList.add('rig-fullhost'); }).catch(()=> Rig.cssFull(R, el));
    } else Rig.cssFull(R, el);
  },
  cssFull(R, el){ const on = !el.classList.contains('is-full-css'); el.classList.toggle('is-full-css', on); el.classList.toggle('rig-fullhost', on); R.host.classList.toggle('is-full', on); document.body.classList.toggle('rig-locked', on); Rig.syncFullBtn(R); },
  syncFullBtn(R){
    const on = R.host.classList.contains('is-full'), b = R.host.querySelector('[data-z="full"]'); if(!b) return;
    if(!document.fullscreenElement && R.fullEl && !R.fullEl.classList.contains('is-full-css')){ R.fullEl.classList.remove('rig-fullhost'); }
    b.setAttribute('aria-label', on ? 'Leave full screen' : 'Full screen'); b.title = on ? 'Leave full screen (Esc)' : 'Full screen';
  },
  /* ---------- packets ---------- */
  kick(R){ if(!R.raf && R.packets && R.visible && document.contains(R.host)){ R.last = 0; R.raf = requestAnimationFrame(t=> Rig.frame(R, t)); } },
  stop(R){ if(R.raf){ cancelAnimationFrame(R.raf); R.raf = 0; } R.pk.forEach(p=> p.el.remove()); R.pk = []; if(R.io) R.io.disconnect(); },
  frame(R, t){
    R.raf = 0;
    if(!document.contains(R.host)){ Rig.stop(R); return; }
    if(!R.visible || document.hidden || !R.M) return;
    const dt = R.last ? Math.min(.05, (t - R.last)/1000) : 0; R.last = t;
    /* new packets: a few a second per wire, more on busier wires (on a log scale so 10x traffic reads as busier, not as noise) */
    Object.entries(R.wires).forEach(([k, g])=>{
      const e = R.M.edge[k]; if(!e || e.rate < .5) return;
      const per = Math.min(9, .6 + Math.log10(e.rate + 1)*1.6) * (R.o.speed || 1);
      R.acc[k] = (R.acc[k]||0) + per*dt;
      while(R.acc[k] >= 1){ R.acc[k] -= 1;
        const bad = e.fail > 0 && Math.random() < e.fail/e.rate;
        const el = document.createElementNS(RIG_SVG, 'circle'); el.setAttribute('r', bad ? 3.2 : 3); el.setAttribute('class', 'rig-pkt' + (bad ? ' bad' : ''));
        R.gP.appendChild(el); R.pk.push({el, g, s:0, bad, dur: Math.max(.55, g._L/300)}); }
    });
    R.pk = R.pk.filter(p=>{
      p.s += dt/p.dur;
      const stopAt = p.bad ? .78 : 1;
      if(p.s >= stopAt){
        if(R.o.fx){ if(p.bad){ Rig.burst(R, +p.el.getAttribute('cx'), +p.el.getAttribute('cy')); } else Rig.hit(R, p.g.dataset.e.split('>')[1], t); }
        if(p.bad && !p.dying){ p.dying = 1; p.el.classList.add('die'); setTimeout(()=> p.el.remove(), 380); return false; } p.el.remove(); return false; }
      const pt = p.g._p.getPointAtLength(p.s * p.g._L); p.el.setAttribute('cx', pt.x.toFixed(1)); p.el.setAttribute('cy', pt.y.toFixed(1));
      return true;
    });
    R.raf = requestAnimationFrame(tt=> Rig.frame(R, tt));
  },
};
window.LR_RIG = {RigModel, RIG_KINDS};

/* 18-home.js: the home page.
   The hero is a working Rig (17-rig.js): a shop's product page behind a load balancer, app servers, Redis and Postgres.
   The student drags traffic and servers, turns the cache on, breaks a server, and the model answers.
   Below it: the four tracks (counted from the content), the lesson method, a binary search you can step through,
   one prediction question, and the student's own progress. Nothing here is a screenshot. */

/* ---------- the hero rig ---------- */
const HOME_RIG = {
  nodes: [
    {id:'users', kind:'client', x:52,  y:134, label:'Shoppers'},
    {id:'lb',    kind:'lb',     x:168, y:134, label:'Load balancer', tools:'AWS ALB, NGINX, HAProxy'},
    {id:'app',   kind:'app',    x:294, y:134, label:'App servers', n:3, tools:'Python, Java or Node services'},
    {id:'cache', kind:'cache',  x:420, y:54,  label:'Redis', hit:.9, tools:'Redis, Memcached'},
    {id:'db',    kind:'sql',    x:506, y:162, label:'Postgres', tools:'PostgreSQL, MySQL'},
  ],
  edges: [['users','lb'],['lb','app'],['app','cache'],['cache','db'],['app','db']],
};
/* on a phone the same parts sit in two rows, so nothing has to shrink below a readable size */
const HOME_RIG_NARROW = {users:[44,62], lb:[160,62], app:[286,62], cache:[160,196], db:[286,196]};
const hrNarrow = ()=>{ const h = $('#h-rig'); return !!h && h.clientWidth > 0 && h.clientWidth < 520; };
const hr = { rig:null, cache:false, kill:false, rps:0, n:3, shape:'' };
const hrRps = v=> Math.round(200 * Math.pow(150, v/100) / 50) * 50;   /* the slider is logarithmic: 200 to 30,000 a second */
function hrSpec(){
  const on = hr.cache;
  const nodes = HOME_RIG.nodes.filter(n=> on || n.id!=='cache').map(n=> Object.assign({}, n, n.id==='app' ? {n:hr.n, down: hr.kill ? 1 : 0} : {},
    hr.narrow ? {x:HOME_RIG_NARROW[n.id][0], y:HOME_RIG_NARROW[n.id][1]} : {}));
  const edges = HOME_RIG.edges.filter(([a,b])=> on || (a!=='cache' && b!=='cache'));
  return {nodes, edges, rps:hr.rps, reads:.95};
}
function hrMount(){
  const host = $('#h-rig'); if(!host) return;
  if(hr.rig) Rig.stop(hr.rig);
  hr.shape = ''; hr.narrow = hrNarrow();
  hr.rig = Rig.mount(host, {id:'home', w: hr.narrow ? 340 : 560, h: hr.narrow ? 268 : 236, label:'A live model of a shop: shoppers, a load balancer, app servers, an optional Redis cache and Postgres', compact:true, fx:true,
    nodes: hrSpec().nodes, edges: hrSpec().edges, fullEl: $('#h-demo'),
    onNode: id=>{ if(id==='app'){ hr.kill = !hr.kill; hrSync(); } else if(id==='cache' || id==='db'){ if(id==='cache'){ hr.cache = false; hrSync(); } } }});
  hrSync();
}
function hrSync(){
  hr.rps = hrRps(+$('#h-rps').value); hr.n = +$('#h-n').value;
  $('#h-rps-o').textContent = rigFmt.rps(hr.rps) + ' a second';
  $('#h-n-o').textContent = hr.n + (hr.kill ? ` (1 down)` : '');
  $('#h-cache').setAttribute('aria-pressed', hr.cache); $('#h-kill').setAttribute('aria-pressed', hr.kill);
  const S = hrSpec(), M = RigModel.solve(S), R = hr.rig;
  /* redraw only when the shape changes (the cache comes or goes, or the stack of servers grows); otherwise repaint */
  const shape = S.nodes.map(n=>n.id).join() + '|' + Math.min(3, hr.n);
  R.o.nodes = S.nodes; R.o.edges = S.edges;
  if(shape !== hr.shape){ hr.shape = shape; Rig.draw(R); }
  else { const c = R.gN.querySelector('[data-id="app"] .rig-cnt'); if(c && c.textContent !== '×'+hr.n){ c.textContent = '×'+hr.n; Rig.bump(R, 'app'); } }
  Rig.paint(R, M);
  const db = M.node.db, app = M.node.app;
  $('#h-nums').innerHTML = [
    ['p95 latency', rigFmt.ms(M.p95), M.p95 > 400 ? 'bad' : M.p95 > 150 ? 'warn' : ''],
    ['Failed', rigFmt.pct(M.errPct), M.errPct >= 1 ? 'bad' : ''],
    ['Postgres busy', rigFmt.pct(Math.min(999, db.util*100)), db.util > 1 ? 'bad' : db.util > .85 ? 'warn' : ''],
    ['Cost a month', rigFmt.usd(M.cost), ''],
  ].map(([t,v,c])=>`<div class="${c}"><dt>${t}</dt><dd>${v}</dd></div>`).join('');
  $('#h-say').innerHTML = hrSay(M, app, db);
  hrChal(M);
}
function hrSay(M, app, db){
  const alive = hr.n - (hr.kill ? 1 : 0), capApp = alive * RIG_KINDS.app.cap;
  if(alive <= 0) return `Every app server is down, so the load balancer has nowhere to send requests. <b>All of them fail.</b> Add a server.`;
  if(app.util > 1) return `<b>The app servers are the bottleneck.</b> ${rigFmt.rps(hr.rps)} requests a second arrive and ${alive} server${alive>1?'s':''} can take ${rigFmt.rps(capApp)}. The rest fail. Add servers until each runs under about 70%.`;
  if(db.util > 1) return `<b>Postgres is the bottleneck.</b> Every product read goes to the database: ${rigFmt.rps(db.offered)} a second against a limit of ${rigFmt.rps(RIG_KINDS.sql.cap)}. ${hr.cache ? 'Even with the cache, writes and misses are too many.' : 'Turn on the Redis cache and watch what reaches the database.'}`;
  if(app.util > .85 || db.util > .85){ const who = app.util >= db.util ? 'The app servers are' : 'Postgres is'; return `${who} near the limit, so requests wait in line and p95 climbs to ${rigFmt.ms(M.p95)}. A little more traffic and requests start to fail.`; }
  if(hr.kill) return `One server is down. The load balancer's health checks stopped sending it traffic, so the other ${alive} absorb its share. Nobody notices while there is spare room.`;
  if(hr.cache) return `Redis answers 90% of reads in under a millisecond, so Postgres only sees misses and writes: ${rigFmt.rps(db.offered)} a second instead of ${rigFmt.rps(app.served)}.`;
  return `All calm. Each app server runs at ${Math.round(app.util*100)}%. Drag the traffic up until something breaks, then fix it.`;
}
function hrBind(){
  $('#h-rps').oninput = hrSync; $('#h-n').oninput = hrSync;
  $('#h-cache').onclick = ()=>{ hr.cache = !hr.cache; hrSync(); };
  $('#h-kill').onclick = ()=>{ hr.kill = !hr.kill; hrSync(); };
}

/* ---------- the four tracks ---------- */
function homeTracks(){
  const nConcepts = Object.keys(LR_META.sd.concepts).length, nProblems = Object.keys(LR_META.sd.problems).length;
  const nProbs = LR_META.practice.py.length;
  const count = lg=> ({lessons: metaLessons(lg).length, chapters: LR_META.course[lg].length}), py = count('py'), java = count('java');
  const pct = lg=>{ const all = metaLessons(lg), d = all.filter(x=>coDone(x.id)).length; return d ? `${d} of ${all.length} done` : ''; };
  const rows = [
    {id:'home-py', n:'01', t:'Python', s:'From your first print() to closures, generators and classes. Every line runs and draws what it changed.', m:`${py.lessons} lessons · ${py.chapters} chapters`, p:pct('py'), art:'py'},
    {id:'home-java', n:'02', t:'Java', s:'Objects on the heap, references on the stack, then the habits of professional Java. Same step-by-step stage, same depth.', m:`${java.lessons} lessons · ${java.chapters} chapters`, p:pct('java'), art:'java'},
    {id:'home-practice', n:'03', t:'Practice', s:'Original problems with real tests that run in your browser, hints one at a time, and a debugger that steps backwards.', m:`${nProbs} problems`, p:'', art:'practice'},
    {id:'home-sdtrack', n:'04', t:'System Design', s:'Operate load balancers, caches, databases and queues, then design whole products for interviews.', m:`${nConcepts} concepts · ${nProblems} interview problems`, p:'', art:'sd'},
  ];
  $('#h-tracks').innerHTML = rows.map(r=>`<li><button type="button" class="h-track" id="${r.id}">
      <span class="h-track-n">${r.n}</span>
      <span class="h-track-t">${esc(r.t)}</span>
      <span class="h-track-s">${esc(r.s)}</span>
      <span class="h-track-m">${esc(r.m)}${r.p ? `<span class="h-track-p">${esc(r.p)}</span>` : ''}</span>
      <svg class="ico h-track-go" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
    </button></li>`).join('') + lrHomeTracks(rows.length).join('');
  $('#h-tracks').querySelectorAll('[data-lr-track]').forEach(b=> b.onclick = ()=> lrOpenTrack(b.dataset.lrTrack));
  const n = rows.length + CATALOG.length, words = ['Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
  $('#h-tracks-h').textContent = `${words[n - 4] || n} tracks, one way of learning`;
  $('#home-py').onclick = ()=> courseMap('py');
  $('#home-java').onclick = ()=> courseMap('java');
  $('#home-practice').onclick = ()=> setMode('practice');
  $('#home-sdtrack').onclick = ()=> setMode('design');
}

/* ---------- binary search you can step through ---------- */
const BS_CODE = ['def find(a, target):', '    lo, hi = 0, len(a) - 1', '    while lo <= hi:', '        mid = (lo + hi) // 2', '        if a[mid] == target:', '            return mid', '        if a[mid] < target:', '            lo = mid + 1', '        else:', '            hi = mid - 1', '    return -1'];
const hb = { a:[3,8,12,17,21,26,30,34,41,47,52,58,63,71,79], target:58, frames:[], k:0, play:0 };
/* run the real algorithm and record a frame after every line, with the variables at that moment */
function bsTrace(a, target){
  const F = [], push = (line, v, note)=> F.push(Object.assign({line, note}, v));
  let lo = 0, hi = a.length - 1, mid = null, checks = 0;
  push(1, {lo, hi, mid}, `lo starts at the first index, hi at the last. The answer, if it exists, is somewhere between them.`);
  while(true){
    push(2, {lo, hi, mid}, lo <= hi ? `lo (${lo}) ≤ hi (${hi}): there is still a range to search.` : `lo (${lo}) passed hi (${hi}): the range is empty.`);
    if(!(lo <= hi)) break;
    mid = Math.floor((lo + hi)/2); checks++;
    push(3, {lo, hi, mid}, `mid = (${lo} + ${hi}) // 2 = ${mid}. Look at the middle of what is left.`);
    push(4, {lo, hi, mid}, a[mid]===target ? `a[${mid}] is ${a[mid]}, the target.` : `a[${mid}] is ${a[mid]}, not ${target}.`);
    if(a[mid]===target){ push(5, {lo, hi, mid, found:mid, checks}, `Found ${target} at index ${mid} after ${checks} check${checks>1?'s':''}. A scan from the left would have needed ${mid+1}.`); return F; }
    if(a[mid] < target){ push(6, {lo, hi, mid}, `${a[mid]} < ${target}, so everything left of mid is too small.`); lo = mid + 1; push(7, {lo, hi, mid}, `Throw away the left half: lo moves to ${lo}.`); }
    else { push(8, {lo, hi, mid}, `${a[mid]} > ${target}, so everything right of mid is too big.`); hi = mid - 1; push(9, {lo, hi, mid}, `Throw away the right half: hi moves to ${hi}.`); }
  }
  push(10, {lo, hi, mid, found:-1, checks}, `${target} is not in the list. It took ${checks} checks to be sure, not ${a.length}.`);
  return F;
}
function bsRender(){
  const f = hb.frames[hb.k], a = hb.a, box = $('#h-bs'); if(!box || !f) return;
  /* the demo redraws above the shared step bar, which stays put */
  if(!box.querySelector('.bs-main')){ box.innerHTML = '<div class="bs-main"></div><div class="bs-ctl"></div>';
    hb.bar = lrSteps(box.querySelector('.bs-ctl'), {
      back(){ bsPause(); hb.k = Math.max(0, hb.k-1); bsRender(); },
      next(){ bsPause(); hb.k = Math.min(hb.frames.length-1, hb.k+1); bsRender(); },
      restart(){ bsPause(); hb.k = 0; bsRender(); },
      play(){ if(hb.play) bsPause(); else { if(hb.k >= hb.frames.length-1) hb.k = 0; hb.play = setInterval(()=>{ if(mode!=='home' || hb.k >= hb.frames.length-1){ bsPause(); bsRender(); return; } hb.k++; bsRender(); }, 900); } bsRender(); },
      jump(k){ bsPause(); hb.k = k - 1; bsRender(); }
    }); }
  const root = box.querySelector('.bs-main');
  const cells = a.map((v, i)=>{
    const out = i < f.lo || i > f.hi, cls = [out ? 'out' : '', i===f.mid ? 'mid' : '', f.found===i ? 'hit' : ''].join(' ');
    return `<button type="button" class="bs-c ${cls}" data-v="${v}" aria-label="Search for ${v}"><span class="bs-v">${v}</span><span class="bs-i">${i}</span></button>`; }).join('');
  const ptr = (name, i)=> i==null || i < 0 || i >= a.length ? '' : `<span class="bs-ptr p-${name}" style="--i:${i}">${name}</span>`;
  root.innerHTML = `<div class="bs-top"><label class="bs-target">Find <input type="number" id="bs-t" value="${hb.target}" aria-label="Number to find"></label><span class="bs-hint">or click a number</span></div>
    <div class="bs-arr" style="--n:${a.length}">${cells}<div class="bs-ptrs">${ptr('lo', f.lo)}${ptr('mid', f.mid)}${ptr('hi', f.hi)}</div></div>
    <div class="bs-body"><pre class="bs-code">${BS_CODE.map((l, i)=>`<span class="${i===f.line?'on':''}">${esc(l)}</span>`).join('')}</pre>
      <dl class="bs-vars"><div><dt>lo</dt><dd>${f.lo}</dd></div><div><dt>hi</dt><dd>${f.hi}</dd></div><div><dt>mid</dt><dd>${f.mid==null?'–':f.mid}</dd></div><div><dt>a[mid]</dt><dd>${f.mid==null?'–':a[f.mid]}</dd></div></dl></div>
    <p class="bs-note" aria-live="polite">${esc(f.note)}</p>`;
  hb.bar.sync({k:hb.k + 1, n:hb.frames.length, playing:!!hb.play});
  const t = $('#bs-t'); t.onchange = ()=>{ const v = parseInt(t.value, 10); if(!isNaN(v)) bsSet(v); };
  root.querySelectorAll('.bs-c').forEach(b=> b.onclick = ()=> bsSet(+b.dataset.v));
}
function bsPause(){ if(hb.play){ clearInterval(hb.play); hb.play = 0; } }
function bsSet(v){ bsPause(); hb.target = v; hb.frames = bsTrace(hb.a, v); hb.k = 0; bsRender(); }
function homeAlgo(){
  if(!hb.frames.length) hb.frames = bsTrace(hb.a, hb.target);
  bsRender();
  $('#h-algo-facts').innerHTML = [
    `15 numbers take at most 4 checks. A million take at most 20.`,
    `Each check halves what is left: that is what O(log n) looks like.`,
    `Try a number that is not there, like 50, and watch lo cross hi.`,
  ].map(t=>`<li>${esc(t)}</li>`).join('');
}

/* ---------- one prediction ---------- */
const HOME_PRED = {
  code: ['a = [1, 2, 3]', 'b = a', 'b.append(4)', 'print(len(a))'],
  options: ['3', '4', 'An error', '[1, 2, 3, 4]'], answer: 1,
  why: '<code>b = a</code> does not copy the list. It gives the same list a second name, so appending through <code>b</code> changes what <code>a</code> sees: four items.',
  lesson: 'py-alias',
};
const hp = { pick:null };
function homePred(){
  const P = HOME_PRED, root = $('#h-pred'); if(!root) return;
  const done = hp.pick!=null, right = hp.pick===P.answer;
  root.innerHTML = `<div class="hp-card"><div class="hp-h"><span>Predict the output</span><span class="hp-file">aliasing.py</span></div>
    <pre class="hp-code">${P.code.map((l, i)=>`<span><i>${i+1}</i>${esc(l)}</span>`).join('')}</pre>
    <div class="hp-opts" role="group" aria-label="What does it print?">${P.options.map((o, i)=>`<button type="button" class="hp-o${done && i===P.answer ? ' right' : ''}${done && i===hp.pick && !right ? ' wrong' : ''}" data-i="${i}" ${done ? 'disabled' : ''}><code>${esc(o)}</code></button>`).join('')}</div>
    ${done ? `<div class="hp-res ${right ? 'ok' : 'no'}" aria-live="polite"><b>${right ? 'Right, it prints 4' : 'It prints 4'}</b><p>${P.why}</p>
      <div class="hp-acts">${metaLesson(P.lesson) ? `<button type="button" class="link-arrow" id="hp-lesson">Watch it run in the lesson<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>` : ''}<button type="button" class="link-btn" id="hp-again">Try again</button></div></div>` : ''}</div>`;
  root.querySelectorAll('.hp-o').forEach(b=> b.onclick = ()=>{ hp.pick = +b.dataset.i; homePred(); });
  const l = $('#hp-lesson'); if(l) l.onclick = ()=> coOpen(P.lesson);
  const a = $('#hp-again'); if(a) a.onclick = ()=>{ hp.pick = null; homePred(); };
}

/* ---------- the student's own progress ---------- */
function homeYou(){
  const done = lg=> metaLessons(lg).filter(x=>coDone(x.id)).length, all = lg=> metaLessons(lg).length;
  const solved = LR_META.practice.py.filter(isSolved).length;
  const nProbs = LR_META.practice.py.length;
  const sdLast = store.get('lr.sd.last'), sdItem = sdLast && metaSd(sdLast);
  const items = [];
  ['py','java'].forEach(lg=>{ const last = store.get('lr.course.last.'+lg), f = last && metaLesson(last);
    if(f) items.push({k:`${coLangName(lg)} course`, t: f.name || f.title, s:`${f.c.title} · ${done(lg)} of ${all(lg)} lessons done`, go: ()=> coOpen(last), v: done(lg)/all(lg)}); });
  if(sdItem) items.push({k:'System Design', t: sdItem.title, s: sdItem.kind==='concept' ? 'Concept' : 'Design problem', go: ()=> sdOpen(sdLast)});
  { const it = homePlanItem(); if(it) items.push(it); }
  if(solved) items.push({k:'Practice', t:`${solved} of ${nProbs} problems solved`, s:'Open the problem list', go: ()=> setMode('practice'), v: solved/nProbs});
  if(items.length){
    $('#h-you').innerHTML = `<ul class="h-you-list">${items.map((x, i)=>`<li><button type="button" data-you="${i}"><span class="h-you-k">${esc(x.k)}</span><span class="h-you-t">${esc(x.t)}</span><span class="h-you-s">${esc(x.s)}</span>${x.v!=null ? `<span class="h-you-bar" aria-hidden="true"><i style="width:${Math.max(2, Math.round(x.v*100))}%"></i></span>` : ''}</button></li>`).join('')}</ul>`;
    $('#h-you').querySelectorAll('[data-you]').forEach(b=> b.onclick = items[+b.dataset.you].go);
  } else {
    $('#h-you').innerHTML = `<div class="h-you-empty"><p>Nothing here yet. Finish a lesson, solve a problem or open a System Design concept and it shows up here, with where to pick up next.</p><button type="button" class="btn-quiet" id="h-you-start">Start with Python lesson 1</button></div>`;
    $('#h-you-start').onclick = ()=> coOpen(metaLessons('py')[0].id);
  }
}

/* My Plan's line: the plan's own (23-plan.js plHomeItem, which also marks tasks the learner has really finished) once
   the plan is loaded, else the same numbers from the saved plan as it was last saved */
function homePlanItem(){
  if(typeof plHomeItem==='function') return plHomeItem();
  let P = null; try{ P = JSON.parse(store.get('lr.plan') || 'null'); }catch(e){}
  if(!P || !Array.isArray(P.tasks)) return null;
  const T = pd.today();
  const ts = P.tasks.filter(t=> t.date===T), open = ts.filter(t=> !t.done), left = open.reduce((s, t)=> s + t.mins, 0);
  const total = P.tasks.reduce((s, t)=> s + t.mins, 0), pct = total ? P.tasks.filter(t=> t.done).reduce((s, t)=> s + t.mins, 0) / total : 0;
  const missed = P.tasks.filter(t=> !t.done && t.date < T).length, min = m=> m >= 60 ? (Math.floor(m/60) + ' h' + (m % 60 ? ' ' + (m % 60) + ' min' : '')) : m + ' min';
  return {k:'My Plan', t: ts.length ? (open.length ? `${min(left)} left today` : 'Today is done') : 'Nothing planned today',
    s:`${Math.round(pct*100)}% of the plan done${missed ? ` · ${missed} to catch up` : ''}`, go: ()=> setMode('plan'), v:pct};
}

/* ---------- page ---------- */
function hrStop(){ bsPause(); hbgStop(); if(hr.rig && hr.rig.raf){ cancelAnimationFrame(hr.rig.raf); hr.rig.raf = 0; } }
/* the first screen (the hero's words and action) is drawn at once; the live shop, the paper and the sections further
   down follow in their own tasks after the next frame, so a phone paints the hero and answers taps sooner (Phase 2
   B12: one 450 ms task became several short ones). Leaving Home in between cancels what has not run yet. */
let hmSeq = 0;
function renderHome(){
  const tok = ++hmSeq;
  homeCta(); homeYou(); homeWire();
  const later = [
    ()=>{ if(!hr.rig || !document.contains(hr.rig.host) || !hr.rig.svg.isConnected) hrMount(); else { hrSync(); Rig.kick(hr.rig); } },
    homeTracks, homeAlgo, ()=>{ homePred(); homeRail(); }, hbgStart];
  const next = ()=>{ if(tok!==hmSeq || mode!=='home' || !later.length) return; later.shift()(); setTimeout(next, 0); };
  requestAnimationFrame(()=> setTimeout(next, 0));
}
$('#home-start').onclick = ()=>{ const r = homeResume(); if(r) r.go(); else courseMap(lang); };
document.querySelectorAll('[data-foot]').forEach(b=> b.onclick = ()=>{ const f = b.dataset.foot;
  if(f==='practice') return setMode('practice'); if(f==='design') return setMode('design'); courseMap(f); });
hrBind();
window.addEventListener('resize', ()=>{ if(mode==='home' && hr.rig && hrNarrow()!==hr.narrow) hrMount(); });

/* ---------- the one hero action ----------
   New students get "Start learning". Anyone with saved progress gets "Continue learning", which opens the place they
   last learned in: a course lesson, a System Design concept or problem, a DSA lesson or an Important 150 problem.
   Opening any of those records {k, id, t} in lr.last (00-core.js); DSA and Important 150 progress also carry their own
   times, and older saves without lr.last fall back to the last course lesson, then System Design, then Practice. */
function homePlace(k, id){
  if(k==='course'){ const f = metaLesson(id); return f && {where:`${coLangName(f.lg)} course · ${f.name || f.title}`, go: ()=> coOpen(id)}; }
  if(k==='sd'){ const it = metaSd(id); return it && {where:`System Design · ${it.title}`, go: ()=> sdOpen(id)}; }
  if(k==='dsa'){ const t = LR_META.dsa[id]; return t && {where:`DSA · ${t}`, go: ()=> dsOpen(id)}; }
  if(k==='i150'){ const t = LR_META.i150[id]; return t && {where:`Important 150 · ${t}`, go: ()=> ivOpen(id)}; }
  return null;
}
function homeResume(){
  const J = key=>{ try{ return JSON.parse(store.get(key) || 'null'); }catch(e){ return null; } };
  const found = [], add = (k, id, t)=>{ const r = homePlace(k, id); if(r) found.push(Object.assign(r, {t: t || 0})); };
  const last = J('lr.last'); if(last && last.k) add(last.k, last.id, last.t);
  Object.keys(LR_META.dsa).forEach(id=>{ const p = J('lr.dsa.'+id); if(p && p.at) add('dsa', id, p.at); });
  Object.keys(LR_META.i150).forEach(id=>{ const p = J('lr.i150.'+id); if(p && p.last) add('i150', id, p.last); });
  if(found.length) return found.sort((a, b)=> b.t - a.t)[0];
  for(const lg of [lang, lang==='py' ? 'java' : 'py']){ const id = store.get('lr.course.last.'+lg), r = id && homePlace('course', id); if(r) return r; }
  const sd = store.get('lr.sd.last'), r = sd && homePlace('sd', sd); if(r) return r;
  const solved = LR_META.practice.py.filter(isSolved).length;
  if(solved) return {where:`Practice · ${solved} of ${LR_META.practice.py.length} problems solved`, go: ()=> setMode('practice')};
  return null;
}
function homeCta(){
  const r = homeResume(), b = $('#home-start');
  $('#home-start-t').textContent = r ? 'Continue learning' : 'Start learning';
  b.dataset.state = r ? 'continue' : 'start';
  $('#home-start-where').textContent = r ? r.where : `Begins with the ${coLangName(lang)} course. Progress is saved in this browser.`;
}

/* ---------- the challenge under the live shop ----------
   Checked against the same RigModel.solve result the numbers above come from, every time the student changes something. */
const HC = {rps:10000, db:.85, fail:1};
const HC_V = (()=>{ let v = 0; while(v < 100 && hrRps(v) < HC.rps) v++; return v; })();   /* first slider stop at or above 10,000 a second */
function hrChal(M){
  const box = $('#h-chal'); if(!box) return;
  const db = M.node.db, alive = hr.n - (hr.kill ? 1 : 0);
  const c = [
    {ok: hr.rps >= HC.rps, t:'Traffic ≥ 10k', v: rigFmt.rps(hr.rps)+'/s'},
    {ok: db.util < HC.db, t:'Postgres < 85%', v: rigFmt.pct(Math.min(999, db.util*100))},
    {ok: M.errPct < HC.fail, t:'Failed < 1%', v: rigFmt.pct(M.errPct)},
  ];
  const done = c.every(x=>x.ok);
  box.classList.toggle('done', done);
  const tick = ok=> `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ok ? '<path d="M5 12.5l4.5 4.5L19 7.5"/>' : '<circle cx="12" cy="12" r="6.5"/>'}</svg>`;
  box.innerHTML = `<div class="h-chal-q">${done
      ? `<b>Challenge met.</b> ${rigFmt.rps(hr.rps)} a second on ${alive} app server${alive===1?'':'s'}, Postgres at ${rigFmt.pct(db.util*100)}, ${rigFmt.pct(M.errPct)} failed.${hr.cache ? ' Redis took the reads that would have buried the database.' : ''}${M.p95 > 400 ? ` p95 is still ${rigFmt.ms(M.p95)}, so add app servers to shorten the queue.` : ''}`
      : `<b>Challenge</b> Can you handle 10,000 requests a second without overloading Postgres?`}</div>
    <ul class="h-chal-c">${c.map(x=>`<li class="${x.ok ? 'ok' : ''}">${tick(x.ok)}<span>${x.t}</span><span class="h-chal-v">${x.v}</span></li>`).join('')}</ul>
    ${c[0].ok ? '' : `<button type="button" class="h-chal-go" id="h-chal-go">Set traffic to ${rigFmt.rps(hrRps(HC_V))}/s</button>`}`;
  const go = $('#h-chal-go'); if(go) go.onclick = ()=>{ $('#h-rps').value = HC_V; hrSync(); $('#h-rps').focus(); };
}

/* ---------- the paper under the home page ----------
   A drafting grid (CSS on #home, so it scrolls with the page) and a sparse network of hairline wires on a canvas
   that covers the window and follows the scroll, so the same paper runs from the hero to the footer. Its packets are
   the live shop's own traffic: they arrive as often as the Traffic slider says and the share that fails in the model
   turns red and stops, the same as on the diagram. Text blocks keep calm paper under them. Nothing moves when the
   student prefers reduced motion. Coordinates are page coordinates: (0,0) is the top-left of the home page. */
const hbg = { cv:null, w:0, h:0, vw:0, vh:0, dpr:1, nodes:[], edges:[], out:{}, pk:[], acc:0, raf:0, last:0, mx:-1e4, my:-1e4, ox:0, oy:0, ro:null, mo:null, col:{}, tm:0 };
function hbgColors(){
  const cs = getComputedStyle($('#home')), v = k=> cs.getPropertyValue(k).trim();
  hbg.col = {wire: v('--hb-wire'), node: v('--hb-node'), near: v('--hb-near'), cross: v('--hb-cross'), sig: v('--sig'), bad: v('--bad')};
}
/* where the page's top-left corner is in the window right now */
function hbgOrigin(){ const home = $('#home'), b = home.getBoundingClientRect(); hbg.ox = b.left; hbg.oy = b.top - home.scrollTop; }
function hbgLayout(){
  const home = $('#home'), cv = hbg.cv; if(!cv || !home || home.hidden) return;
  hbg.dpr = Math.min(2, window.devicePixelRatio || 1); hbg.vw = innerWidth; hbg.vh = innerHeight;
  cv.width = Math.round(hbg.vw*hbg.dpr); cv.height = Math.round(hbg.vh*hbg.dpr); cv.style.width = hbg.vw+'px'; cv.style.height = hbg.vh+'px';
  hbgColors(); hbgOrigin(); hbg.moved = true;
  const W = home.clientWidth, H = home.scrollHeight; hbg.w = W; hbg.h = H;
  const rel = el=>{ const r = el.getBoundingClientRect(); return {l:r.left-hbg.ox, t:r.top-hbg.oy, r:r.right-hbg.ox, b:r.bottom-hbg.oy}; };
  /* solid things (cards, diagrams) get no wires under them; text gets faint ones */
  const solid = ['#h-demo', '#h-bs', '#h-pred .hp-card', '.h-you-list', '.h-you-empty'].flatMap(q=> [...home.querySelectorAll(q)]).map(rel);
  const calm = ['.h-copy', '.h-head', '.h-tracks', '.h-beats', '.h-feature-text', '.foot-in'].flatMap(q=> [...home.querySelectorAll(q)]).map(rel);
  const inR = (R, x, y, m)=> R.some(r=> x > r.l-m && x < r.r+m && y > r.t-m && y < r.b+m);
  const card = rel($('#h-demo')), hero = rel($('#h-hero'));
  hbg.card = card;
  /* nodes on a jittered grid, the same every visit */
  const rnd = rigRand(2417), step = W < 700 ? 92 : 112, N = [];
  for(let y = step*.6; y < H; y += step) for(let x = step*.5; x < W; x += step){
    const px = x + (rnd()-.5)*step*.7, py = y + (rnd()-.5)*step*.7, skip = rnd();
    if(inR(solid, px, py, 18)) continue;
    if(skip < (py > hero.b ? .38 : .28)) continue;
    N.push({x:px, y:py, a: inR(calm, px, py, 24) ? .22 : 1, big: rnd() < .14});
  }
  /* the shop's card has ports on its left edge where wires plug in, level with the diagram */
  const ports = [];
  if(card.l > 120){ for(let i = 0; i < 4; i++) ports.push({x:card.l, y: card.t + 70 + i*((Math.min(card.b, card.t+330) - card.t - 90)/3), a:1, port:1}); }
  const all = N.concat(ports), E = [], out = {};
  all.forEach((n, i)=> out[i] = []);
  /* each node links to its nearest one or two neighbours further right, so traffic reads as flowing one way */
  N.forEach((n, i)=>{
    const near = all.map((m, j)=>({j, d: Math.hypot(m.x-n.x, (m.y-n.y)*1.25)})).filter(o=> all[o.j].x > n.x + 24 && Math.abs(all[o.j].y - n.y) < step*1.9 && o.d < step*1.9).sort((a, b)=> a.d - b.d).slice(0, rnd() < .45 ? 2 : 1);
    near.forEach(o=>{ E.push({a:i, b:o.j}); out[i].push(E.length-1); });
  });
  E.forEach(e=>{ const A = all[e.a], B = all[e.b], mx = (A.x+B.x)/2; e.p = [A.x, A.y, mx, A.y, mx, B.y, B.x, B.y]; e.L = Math.hypot(B.x-A.x, B.y-A.y)*1.08; e.al = Math.min(A.a, B.a);
    e.t = Math.min(A.y, B.y); e.b = Math.max(A.y, B.y); });
  /* drafting crosses on every other major grid line, away from text and cards */
  const C = [], major = 96;
  for(let y = major; y < H; y += major*2) for(let x = major; x < W; x += major*2){ if(!inR(solid, x, y, 12) && !inR(calm, x, y, 24)) C.push([x, y]); }
  hbg.nodes = all; hbg.edges = E; hbg.out = out; hbg.cross = C; hbg.pk = [];
  hbgDraw();
}
function hbgPt(e, s){ const [x0,y0,x1,y1,x2,y2,x3,y3] = e.p, u = 1-s;
  return [u*u*u*x0 + 3*u*u*s*x1 + 3*u*s*s*x2 + s*s*s*x3, u*u*u*y0 + 3*u*u*s*y1 + 3*u*s*s*y2 + s*s*s*y3]; }
function hbgDraw(){
  const c = hbg.cv && hbg.cv.getContext('2d'); if(!c || !hbg.edges) return;
  /* the page's corner is read again only after a scroll or a layout (hbg.moved), not every frame: reading it forces a
     layout, and the frame loop would do that 60 times a second (Phase 2 B12) */
  if(hbg.moved !== false){ hbgOrigin(); hbg.moved = false; }
  if(hbg.sox !== hbg.ox || hbg.soy !== hbg.oy){ const hs = $('#home').style; hs.setProperty('--oy', (hbg.oy - 1)+'px'); hs.setProperty('--ox', (hbg.ox - 1)+'px'); hbg.sox = hbg.ox; hbg.soy = hbg.oy; }
  const top = -hbg.oy - 20, bot = top + hbg.vh + 40;
  c.setTransform(1,0,0,1,0,0); c.clearRect(0, 0, hbg.cv.width, hbg.cv.height);
  c.setTransform(hbg.dpr, 0, 0, hbg.dpr, hbg.dpr*hbg.ox, hbg.dpr*hbg.oy);
  c.lineWidth = 1; c.strokeStyle = hbg.col.wire;
  hbg.edges.forEach(e=>{ if(e.b < top || e.t > bot) return; c.globalAlpha = e.al; c.beginPath(); c.moveTo(e.p[0], e.p[1]); c.bezierCurveTo(e.p[2], e.p[3], e.p[4], e.p[5], e.p[6], e.p[7]); c.stroke(); });
  c.globalAlpha = 1; c.strokeStyle = hbg.col.cross; c.beginPath();
  hbg.cross.forEach(([x, y])=>{ if(y < top || y > bot) return; c.moveTo(x-4, y); c.lineTo(x+4, y); c.moveTo(x, y-4); c.lineTo(x, y+4); }); c.stroke();
  const mx = hbg.mx - hbg.ox, my = hbg.my - hbg.oy;
  hbg.nodes.forEach(n=>{ if(n.port || n.y < top || n.y > bot) return;
    const near = Math.max(0, 1 - Math.hypot(n.x - mx, n.y - my)/180);
    c.fillStyle = near > 0 ? hbg.col.near : hbg.col.node; c.globalAlpha = n.a * (.7 + near*.3);
    c.beginPath(); c.arc(n.x, n.y, n.big ? 2.4 : 1.6, 0, Math.PI*2); c.fill();
    if(n.big){ c.globalAlpha = n.a*.6; c.strokeStyle = hbg.col.node; c.beginPath(); c.arc(n.x, n.y, 5.5, 0, Math.PI*2); c.stroke(); } });
  hbg.pk.forEach(p=>{ const e = hbg.edges[p.e]; if(e.b < top || e.t > bot) return;
    for(let k = 3; k >= 0; k--){ const s = Math.max(0, p.s - k*.035), [x, y] = hbgPt(e, s);
      c.globalAlpha = e.al * (k ? .16*(4-k)/3 : (p.dying ? Math.max(0, 1 - p.dying) : .95)); c.fillStyle = p.bad ? hbg.col.bad : hbg.col.sig;
      c.beginPath(); c.arc(x, y, k ? 1.6 : 2.2, 0, Math.PI*2); c.fill(); } });
  c.globalAlpha = 1;
}
function hbgFrame(t){
  hbg.raf = 0;
  if(mode!=='home' || document.hidden) return;
  const dt = hbg.last ? Math.min(.05, (t - hbg.last)/1000) : 0; hbg.last = t;
  const M = hr.rig && hr.rig.M;
  if(M && hbg.edges.length){
    /* the live shop's traffic, on the same log scale its own wires use for packets; they start in the part of the page you can see */
    const top = -hbg.oy, bot = top + hbg.vh;
    hbg.acc += Math.min(6, .35 + Math.log10(M.rps + 1)*.9 - 1.4) * dt * Math.max(1, hbg.vh/900);
    const starts = []; hbg.edges.forEach((e, i)=>{ const A = hbg.nodes[e.a]; if(A.x < hbg.w*.3 && A.y > top && A.y < bot) starts.push(i); });
    while(hbg.acc >= 1){ hbg.acc -= 1; if(starts.length) hbg.pk.push({e: starts[Math.floor(Math.random()*starts.length)], s:0, bad: Math.random()*100 < M.errPct, hops:0}); }
  }
  hbg.pk = hbg.pk.filter(p=>{
    const e = hbg.edges[p.e];
    if(p.dying){ p.dying += dt*2.5; return p.dying < 1; }
    p.s += dt*46/e.L;
    if(p.bad && p.hops >= 1 && p.s > .55){ p.dying = .01; return true; }
    if(p.s < 1) return true;
    const nx = hbg.out[e.b]; if(!nx || !nx.length || p.hops > 10) return false;
    p.e = nx[Math.floor(Math.random()*nx.length)]; p.s = 0; p.hops++; return true;
  });
  hbgDraw();
  hbg.raf = requestAnimationFrame(hbgFrame);
}
function hbgKick(){ if(!RM && !hbg.raf && mode==='home'){ hbg.last = 0; hbg.raf = requestAnimationFrame(hbgFrame); } }
function hbgStop(){ if(hbg.raf){ cancelAnimationFrame(hbg.raf); hbg.raf = 0; } }
function hbgStart(){
  const home = $('#home'); hbg.cv = $('#h-bg-net'); if(!home || !hbg.cv) return;
  if(!hbg.ro){
    const later = ()=>{ clearTimeout(hbg.tm); hbg.tm = setTimeout(()=>{ if(mode==='home') hbgLayout(); }, 150); };
    hbg.ro = new ResizeObserver(later); [...home.children].forEach(el=> hbg.ro.observe(el));
    window.addEventListener('resize', later);
    hbg.mo = new MutationObserver(later); hbg.mo.observe(document.documentElement, {attributes:true, attributeFilter:['data-theme']});
    document.addEventListener('visibilitychange', hbgKick);
    /* with reduced motion nothing animates, so the paper is redrawn as the page scrolls */
    let sq = 0; const onScroll = ()=>{ hbg.moved = true; if(RM && mode==='home' && !sq) sq = requestAnimationFrame(()=>{ sq = 0; hbgDraw(); }); };
    home.addEventListener('scroll', onScroll, {passive:true}); window.addEventListener('scroll', onScroll, {passive:true});
    /* the paper notices the pointer: the grid sharpens and nearby nodes lift, nothing more */
    if(!RM && matchMedia('(pointer: fine)').matches){
      let q = 0;
      home.addEventListener('pointermove', e=>{ hbg.mx = e.clientX; hbg.my = e.clientY;
        if(!q){ q = requestAnimationFrame(()=>{ q = 0; home.style.setProperty('--mx', hbg.mx+'px'); home.style.setProperty('--my', hbg.my+'px'); if(RM) hbgDraw(); home.classList.add('lens'); }); } });
      home.addEventListener('pointerleave', ()=>{ hbg.mx = hbg.my = -1e4; home.classList.remove('lens'); });
    }
  }
  requestAnimationFrame(()=>{ hbgLayout(); hbgKick(); });
}

/* ---------- the wire under "by running it" ----------
   The site's signature: one ember packet runs along a hairline once, then rests at the end of the line. */
let hwDone = false;
function homeWire(){
  const svg = $('.h-wire'); if(!svg) return;
  const w = Math.max(40, Math.round(svg.getBoundingClientRect().width)), d = `M2 8C${w*.2} 8 ${w*.25} 4 ${w*.42} 4S${w*.68} 11 ${w-3} 7`;
  svg.setAttribute('viewBox', `0 0 ${w} 14`); svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  const p = svg.querySelector('.h-wire-p'), k = svg.querySelector('.h-wire-k'); p.setAttribute('d', d);
  const L = p.getTotalLength(), end = p.getPointAtLength(L);
  if(RM || hwDone || !k.animate){ k.setAttribute('cx', end.x); k.setAttribute('cy', end.y); svg.classList.add('on'); return; }
  hwDone = true; svg.classList.add('on');
  k.setAttribute("cx", 2); k.setAttribute("cy", 8);
  const t0 = performance.now() + 450, dur = 1300, ease = x=> 1 - Math.pow(1 - x, 3);
  const step = now=>{ const x = Math.max(0, Math.min(1, (now - t0)/dur)), q = p.getPointAtLength(L*ease(x));
    k.setAttribute('cx', q.x.toFixed(1)); k.setAttribute('cy', q.y.toFixed(1)); if(x < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
  setTimeout(()=> $('#home').classList.add('h-entered'), 1400);
}
window.addEventListener('resize', ()=>{ if(mode==='home') homeWire(); });

/* ---------- the rail down the page ----------
   Each section has a node on one hairline; the one you are reading takes the ember packet. */
let hrailIO = null;
function homeRail(){
  if(hrailIO || !('IntersectionObserver' in window)) return;
  const secs = [...document.querySelectorAll('#home .h-sec')];
  hrailIO = new IntersectionObserver(()=>{
    const mid = window.innerHeight*.45;
    let cur = null; secs.forEach(s=>{ const b = s.getBoundingClientRect(); if(b.top < mid && b.bottom > mid) cur = s; });
    secs.forEach(s=> s.classList.toggle('here', s===cur));
  }, {threshold:[0, .25, .5, .75, 1], rootMargin:'-40% 0px -50% 0px'});
  secs.forEach(s=> hrailIO.observe(s));
}

/* 19-search.js: one search for everything on the site. Press / or Ctrl+K (Cmd+K on a Mac), or the header button.
   The index is built from the content itself: course lessons in both languages, practice problems, System Design
   concepts and interview problems, plus the main pages. Results open the page directly. */
const sx = { open:false, q:'', sel:0, items:[], index:null, ret:null };
function sxIndex(){
  if(sx.index) return sx.index;
  const I = [];
  const page = (t, s, go)=> I.push({g:'Pages', t, s, go});
  page('Home', 'Start page', ()=> setMode('home'));
  page('Python course', 'Course map', ()=> courseMap('py'));
  page('Java course', 'Course map', ()=> courseMap('java'));
  page('Practice', 'Problems with real tests', ()=> setMode('practice'));
  page('System Design', 'Concepts and interview problems', ()=> setMode('design'));
  if(typeof PAGES!=='undefined') Object.values(PAGES).forEach(p=>{ if(p.search) p.search(page); });
  /* lessons, problems and System Design come from LR_META (07d-meta.js), so they are found before their track loads */
  ['py','java'].forEach(lg=> metaLessons(lg).forEach(l=>
    I.push({g:'Lessons', t: l.name || l.title, s:`${coLangName(lg)} · ${l.c.title}`, k: lg==='py' ? '.py' : '.java', words: (l.title||'') + ' ' + l.c.title, go: ()=> coOpen(l.id)})));
  LR_META.pyprob.forEach(([id, title, level, review, story])=> I.push({g:'Practice problems', t:title, s:`${level} · ${review}`, k:level, words:story, go: ()=> openProblem(id)}));
  Object.entries(LR_META.sd.concepts).forEach(([id, t])=> I.push({g:'System Design concepts', t, s:'Concept', words:LR_META.sd.focus[id] || '', go: ()=> sdOpen(id)}));
  Object.entries(LR_META.sd.problems).forEach(([id, t])=> I.push({g:'System Design problems', t, s:'Design problem', words:LR_META.sd.focus[id] || '', go: ()=> sdOpen(id)}));
  I.forEach(x=> x.hay = (x.t + ' ' + (x.s||'') + ' ' + (x.words||'')).toLowerCase());
  return sx.index = I;
}
/* score: title prefix beats a word start beats anywhere; every typed word must appear somewhere */
function sxSearch(q){
  const I = sxIndex(), words = q.toLowerCase().split(/\s+/).filter(Boolean);
  if(!words.length) return I.filter(x=> x.g==='Pages');
  const out = [];
  I.forEach(x=>{
    if(!words.every(w=> x.hay.includes(w))) return;
    const t = x.t.toLowerCase(); let sc = 0;
    words.forEach(w=>{ if(t.startsWith(w)) sc += 6; else if(new RegExp('\\b' + w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).test(t)) sc += 4; else if(t.includes(w)) sc += 2; else sc += .5; });
    if(x.g==='Pages') sc += 1;
    out.push([sc, x]);
  });
  return out.sort((a,b)=> b[0]-a[0]).slice(0, 40).map(x=>x[1]);
}
function sxMark(t, q){
  const w = q.trim().split(/\s+/).filter(Boolean)[0]; if(!w) return esc(t);
  const i = t.toLowerCase().indexOf(w.toLowerCase()); if(i<0) return esc(t);
  return esc(t.slice(0,i)) + '<mark>' + esc(t.slice(i, i+w.length)) + '</mark>' + esc(t.slice(i+w.length));
}
function sxRender(){
  const list = $('#sx-list'); if(!list) return;
  sx.items = sxSearch(sx.q);
  if(!sx.items.length){ list.innerHTML = `<p class="sx-empty">Nothing matches "${esc(sx.q)}". Try a topic like loops, cache or binary search.</p>`; return; }
  let g = '', h = '';
  sx.items.forEach((x, i)=>{
    if(x.g!==g){ g = x.g; h += `<div class="sx-g" role="presentation">${esc(g)}</div>`; }
    h += `<button type="button" class="sx-it" role="option" id="sx-o${i}" data-i="${i}" aria-selected="${i===sx.sel}"><span><span class="sx-t">${sxMark(x.t, sx.q)}</span><span class="sx-s">${esc(x.s||'')}</span></span>${x.k ? `<span class="sx-k">${esc(x.k)}</span>` : ''}</button>`;
  });
  list.innerHTML = h;
  list.querySelectorAll('.sx-it').forEach(b=>{ b.onclick = ()=> sxGo(+b.dataset.i); b.onmousemove = ()=>{ if(sx.sel!==+b.dataset.i){ sx.sel = +b.dataset.i; sxSel(); } }; });
  $('#sx-q').setAttribute('aria-activedescendant', 'sx-o' + sx.sel);
}
function sxSel(){ document.querySelectorAll('#sx-list .sx-it').forEach(b=> b.setAttribute('aria-selected', +b.dataset.i===sx.sel)); const el = $('#sx-o'+sx.sel); if(el) el.scrollIntoView({block:'nearest'}); $('#sx-q').setAttribute('aria-activedescendant', 'sx-o' + sx.sel); }
function sxGo(i){ const x = sx.items[i]; if(!x) return; sxClose(false); x.go(); }
/* each page adds its own entries (PAGES[...].search) once its bundle is here: opening search fetches the bundles not
   loaded yet in the background, and the results grow as they arrive */
function sxMore(){
  if(!LR_BUNDLES) return;
  Object.entries(LR_BUNDLES).filter(([b, M])=> M.pages.length && !lrHas(b)).forEach(([b])=> lrNeed(b).then(()=>{ sx.index = null; if(sx.open) sxRender(); }, ()=>{}));
}
function sxOpen(){
  if(sx.open) return; sx.open = true; sx.q = ''; sx.sel = 0; sx.ret = document.activeElement;
  sxMore();
  const el = document.createElement('div'); el.className = 'sx'; el.id = 'sx';
  el.innerHTML = `<div class="sx-box" role="dialog" aria-modal="true" aria-label="Search">
    <div class="sx-in"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/></svg><input id="sx-q" type="text" placeholder="Search" aria-label="Search lessons, problems and concepts" role="combobox" aria-expanded="true" aria-controls="sx-list" autocomplete="off" spellcheck="false"><kbd class="kc">Esc</kbd></div>
    <div class="sx-list" id="sx-list" role="listbox" aria-label="Results"></div>
    <div class="sx-foot"><span><kbd class="kc">↑</kbd><kbd class="kc">↓</kbd> move</span><span><kbd class="kc">Enter</kbd> open</span></div></div>`;
  document.body.appendChild(el);
  el.addEventListener('mousedown', e=>{ if(e.target===el) sxClose(); });
  const q = $('#sx-q');
  q.oninput = ()=>{ sx.q = q.value; sx.sel = 0; sxRender(); };
  q.onkeydown = e=>{
    if(e.key==='ArrowDown'){ e.preventDefault(); sx.sel = Math.min(sx.items.length-1, sx.sel+1); sxSel(); }
    else if(e.key==='ArrowUp'){ e.preventDefault(); sx.sel = Math.max(0, sx.sel-1); sxSel(); }
    else if(e.key==='Enter'){ e.preventDefault(); sxGo(sx.sel); }
    else if(e.key==='Escape'){ e.preventDefault(); sxClose(); }
    else if(e.key==='Tab'){ e.preventDefault(); }
  };
  sxRender(); q.focus();
}
function sxClose(restore=true){ const el = $('#sx'); if(el) el.remove(); sx.open = false; if(restore && sx.ret && sx.ret.focus) sx.ret.focus(); }
$('#search-btn').onclick = sxOpen;
document.addEventListener('keydown', e=>{
  if((e.key==='k' || e.key==='K') && (e.metaKey || e.ctrlKey)){ e.preventDefault(); sx.open ? sxClose() : sxOpen(); return; }
  if(e.key==='/' && !sx.open && mode!=='auth' && !(e.target.closest && e.target.closest('input, textarea, [contenteditable]'))){ e.preventDefault(); sxOpen(); }
});

const CREDITS = [{"name":"@electric-sql/pglite","version":"0.6.2","use":"shipped","what":"PostgreSQL compiled to WebAssembly. The SQL lessons, Playground and practice problems run students' queries on it inside their own browser. Loaded only when a SQL page opens. Includes its pageinspect extension, which lets the indexing lessons draw real B-tree pages.","source":"https://github.com/electric-sql/pglite","licence":"Apache-2.0","licence_file":"assets/licenses/pglite-0.6.2-Apache-2.0.txt","copyright":"Copyright ElectricSQL contributors","modified":"No. The package's dist files (index.js, its chunk files, the WebAssembly, data files and contrib/pageinspect.js) are copied as published; source maps, CommonJS and type files are left out."},{"name":"PostgreSQL","version":"19.0","use":"shipped","what":"The PostgreSQL database server that PGlite compiles to WebAssembly (pglite.wasm, pglite.data, initdb.wasm, pageinspect.tar.gz).","source":"https://github.com/electric-sql/postgres-pglite","licence":"PostgreSQL","licence_file":"assets/licenses/postgresql-19.0-PostgreSQL.txt","copyright":"Portions Copyright (c) 1996-2021, PostgreSQL Global Development Group; Portions Copyright (c) 1994, The Regents of the University of California","parent":"@electric-sql/pglite","modified":"Not by us. Built by the PGlite project; the version string reads 'PostgreSQL 19.0 (PGlite 0.6.2)'."},{"name":"Skulpt","version":"1.2.0","use":"shipped","what":"Python in the browser. Runs and traces lesson code and Practice problems.","source":"https://github.com/skulpt/skulpt","licence":"MIT","licence_file":"assets/licenses/skulpt-1.2.0.txt","copyright":"Copyright (c) 2009-2016 Scott Graham and contributors to the Skulpt Project","modified":"No. Our own Python modules in src/shims/ are given to it at run time; Skulpt itself is unchanged."},{"name":"JSBI","version":"3.x (built into Skulpt 1.2.0, which declares ^3.1.4)","use":"shipped","what":"BigInt library compiled into skulpt.min.js.","source":"https://github.com/GoogleChromeLabs/jsbi","licence":"Apache-2.0","licence_file":"assets/licenses/jsbi-Apache-2.0.txt","copyright":"Copyright Google Chrome Labs (the JSBI licence file itself has no copyright line)","parent":"Skulpt","modified":"No."},{"name":"Pyodide","version":"0.29.5","use":"shipped","what":"CPython compiled to WebAssembly. Runs the Important 150 judge in the browser.","source":"https://github.com/pyodide/pyodide","licence":"MPL-2.0","licence_file":"assets/licenses/pyodide-0.29.5-MPL-2.0.txt","copyright":"The Pyodide contributors (the MPL-2.0 licence file has no copyright line)","modified":"No. We serve unmodified copies of the npm package's runtime files from our own site (since Phase 2; tools/sri.py checks them byte for byte against npm); our judge harness (src/judge/harness.py) is our own code run inside it."},{"name":"CPython","version":"3.13.2 (inside Pyodide 0.29.5)","use":"shipped","what":"The Python interpreter and standard library that Pyodide runs.","source":"https://github.com/python/cpython","licence":"PSF-2.0","licence_file":"assets/licenses/cpython-3.13.2-PSF.txt","copyright":"Copyright (c) 2001 Python Software Foundation; All Rights Reserved","parent":"Pyodide","modified":"Built for WebAssembly by the Pyodide project; not changed by us."},{"name":"Emscripten runtime","version":"4.0.9 (inside Pyodide 0.29.5)","use":"shipped","what":"The WebAssembly toolchain whose runtime code is compiled into Pyodide.","source":"https://github.com/emscripten-core/emscripten","licence":"MIT OR NCSA","licence_file":"assets/licenses/emscripten-4.0.9.txt","copyright":"Copyright (c) 2010-2014 Emscripten authors","parent":"Pyodide","modified":"No."},{"name":"Geist and Geist Mono","version":"5.3.1","use":"shipped","what":"The site's typefaces: the variable woff2 files of the npm packages @fontsource-variable/geist and @fontsource-variable/geist-mono 5.3.1, served from our own site since Phase 2 (they were loaded from Google Fonts before).","source":"https://github.com/vercel/geist-font (packaged by https://github.com/fontsource/font-files)","licence":"OFL-1.1","licence_file":"assets/licenses/geist-5.3.1.txt","copyright":"Copyright 2024 The Geist Project Authors","modified":"No. Unchanged copies of the npm files; not renamed, not sold on their own."},{"name":"unslop","version":"skill used 2026-12-01 to 2026-12-04","use":"guidance","what":"A Claude design-review skill used to plan the site's visual direction. None of its text or code is in the site.","source":"https://github.com/heydamir/unslop","licence":"CC-BY-4.0","licence_file":"assets/licenses/unslop-CC-BY-4.0.txt","copyright":"Damir Sokolovsky","modified":"Not redistributed."}];
/* 31-credits.js: the Open-source credits page (#/credits) and the footer's copyright line.
   CREDITS is written by build.py from third_party/inventory.toml (the same list tools/licenses.py checks in CI and
   turns into THIRD_PARTY_NOTICES.md and the SBOM), so this page can't drift from what the site really uses. */
const CR_GROUPS = [
  ['shipped', 'Served from this site', 'Copies we host and send to your browser. The licence text sits next to each one.'],
  ['loaded', 'Loaded from Google Fonts', 'Your browser downloads these from Google Fonts when a page needs them. We do not host or change them.'],
  ['guidance', 'Used as guidance', 'Material that informed our own work. None of its text or code is part of the site.'],
];
function crRow(d){
  const lic = d.licence_file ? `<a href="${esc(d.licence_file)}" target="_blank" rel="noopener">${esc(d.licence)}</a>` : esc(d.licence);
  return `<li class="oc-item">
    <div class="oc-name"><b>${esc(d.name)}</b><span>${esc(d.version)}</span></div>
    <p class="oc-what">${esc(d.what)}${d.parent ? ` <span class="oc-part">Part of ${esc(d.parent)}.</span>` : ''}</p>
    <dl class="oc-meta"><dt>Licence</dt><dd>${lic}</dd><dt>Copyright</dt><dd>${esc(d.copyright)}</dd>
      <dt>Source</dt><dd><a href="${esc(d.source)}" target="_blank" rel="noopener">${esc(d.source.replace(/^https:\/\//, ''))}</a></dd></dl>
  </li>`;
}
function renderCredits(){
  const box = $('#credits'); if(!box) return;
  box.innerHTML = `<div class="dr-in oc-page"><header class="dr-top"><p class="al-eye">About</p><h1>Open-source credits</h1>
    <p class="al-lede">Learners Room is built on work that other people share. These projects keep their own licences; nothing in our terms changes or limits them.</p></header>
    ${CR_GROUPS.map(([k, h, sub])=>{ const rows = CREDITS.filter(d=> d.use===k); return rows.length ? `<section class="oc-sec" aria-labelledby="oc-${k}"><h2 id="oc-${k}">${h}</h2><p class="oc-sub">${sub}</p><ul class="oc-list">${rows.map(crRow).join('')}</ul></section>` : ''; }).join('')}
    <p class="oc-foot">The full list, including the tools we build and test with, is in THIRD_PARTY_NOTICES.md and a CycloneDX software bill of materials in the project repository. Learners Room's own lessons, simulations and code are © ${new Date().getFullYear()} Learners Room. All rights reserved.</p>
  </div>`;
}
PAGES.credits = {
  el:'#credits', tab:'home',
  render: renderCredits,
  search(add){ add('Open-source credits', 'Software and fonts Learners Room uses, with their licences', ()=> setMode('credits')); },
};
/* the copyright year follows the calendar; the markup holds 2026 for anyone reading the page without scripts */
document.querySelectorAll('[data-year]').forEach(el=>{ const y = new Date().getFullYear(); if(y > 2026) el.textContent = '2026–' + y; });
document.querySelectorAll('[data-go="credits"]').forEach(b=> b.onclick = ()=>{ setMode('credits'); window.scrollTo(0, 0); });

/* 99-start.js: start-up. It runs last in the shell, so the shell's own code is ready before the first page is drawn.
   An address that names a track's page fetches that track first (16-router.js routeApply). Meanwhile the page shows
   "Opening the page…" (#lr-boot) and the loading bar, not Home: drawing Home first made a deep link flash Home on a
   slow phone and spent the time the lesson needed (Phase 2 B12). If the track does not arrive, Home is drawn under
   "Try again". */
const startHash = location.hash;
const startDeep = !!(startHash && !/^#\/(login|signup)?$/.test(startHash) && lrRouteBundle(startHash));
routeQuiet(()=>{      /* drawing the first page must not rewrite the address the visitor came in with */
  setLang(lang, false);
  if(startDeep){ modeNone(); lrOn('bundle:fail', ()=>{ if(!document.body.dataset.mode) modeDraw('home', ''); }); }
  else setMode('home');
});
setTheme(document.documentElement.dataset.theme==='dark' ? 'dark' : 'light');
renderAcct();
Auth.init();
authFlash();
{ const m = startHash.match(/^#\/(login|signup)$/); if(m) openAuth(m[1]); }
/* open the page the address names, then keep the address tidy */
if(startHash && !/^#\/(login|signup)?$/.test(startHash)) routeApply(startHash);
routeTidy();
/* Once Home is idle, fetch the track the learner was last in, so "Continue learning" opens at once (the owner's
   choice, 2026-12-09); its progress then shows on Home too. Not with Save-Data on or on a 2G connection. */
function lrPrefetchLast(){
  if(!LR_BUNDLES) return;
  const c = navigator.connection; if(c && (c.saveData || /2g/.test(c.effectiveType || ''))) return;
  const last = cxJ('lr.last', null);
  const b = last && ({course:'course', dsa:'dsa', i150:'i150', sd:'sd'}[last.k] || lrPageOf[last.k]);
  if(b && !lrHas(b)) lrNeed(b).then(()=>{ if(mode==='home'){ homeTracks(); homeYou(); } }, ()=>{});
}
(window.requestIdleCallback || (f=> setTimeout(f, 1500)))(lrPrefetchLast, {timeout: 4000});

