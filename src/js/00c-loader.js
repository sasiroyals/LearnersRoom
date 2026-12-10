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
