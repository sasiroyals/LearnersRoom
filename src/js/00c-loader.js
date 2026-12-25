/* 00c-loader.js: fetches the track bundles (Phase 2, B2; ES modules since Phase 2B).
   build.py writes LR_BUNDLES {name: {src, files, deps, pages, bytes}} and LR_CHUNKS {path: {sri, imports}} into the
   page (gen/meta.js reads them). Both are null in the single-file build (build.py --single), where every track is
   already on the page and registers itself with lrRegister.
   A bundle is an ES module (b/<name>.<hash>.js) that imports shared chunks (b/c.<hash>.js) and the shell. Every file is
   fetched here and its SHA-384 compared with LR_CHUNKS before any of it runs; a file's imports are then pointed at the
   checked copies of the files it imports (blob: URLs, made from the bottom up) and at the shell already on the page, and
   the bundle is run with import(). A file that does not match is refused: the bundle does not run and "Try again"
   shows. A browser that cannot compute the hash (no crypto.subtle) is refused the same way, never run unchecked.
   (Why not <link rel=modulepreload integrity>: browsers do not check the integrity of a module's static imports, and
   WebKit ignores it on modulepreload; docs/phase2b/integrity.md.) Bundles never call import() themselves.
   lrNeed(name)        a Promise for that bundle and the bundles it needs, each fetched once, with its integrity checked
   lrWith(name, go)    (name may be a list) runs go() now if the bundle is here, else shows the page dimmed, fetches it and then runs go(),
                       unless the learner has gone somewhere else meanwhile; a failed fetch shows "Try again"
   lrMod(name)         that bundle's module namespace (it must have arrived: inside lrWith(name, ...) or after lrHas(name))
   lrMaybe(name)       the same, or an empty object while it has not arrived (for typeof checks)
   lrPageNeeds(page)   the bundle a page (PAGES.<page>) lives in, if it is not loaded yet */
import { LR_ASSETS, LR_BUNDLES, LR_CHUNKS, LR_META, LR_MORE, LR_SHELL } from './gen/meta.js';
import { lrEmit } from './00-core.js';
export const lrLoaded = new Set(['shell']);
export const lrLoading = {};
export const lrPageOf = {};
if(LR_BUNDLES) Object.entries(LR_BUNDLES).forEach(([b, M])=> M.pages.forEach(p=>{ lrPageOf[p] = b; }));
/* each bundle's module namespace once it has run */
const lrNS = {};
const LR_NONE = Object.freeze({});
export function lrMod(b){ const ns = lrNS[b]; if(!ns) throw new Error('The ' + b + ' part of the site has not arrived'); return ns; }
export function lrMaybe(b){ return lrNS[b] || LR_NONE; }
/* the single-file build: every bundle is on the page, each registers its namespace */
export function lrRegister(map){ Object.entries(map).forEach(([b, ns])=>{ lrNS[b] = ns; lrLoaded.add(b); lrExpose(ns); }); }
/* Tests (Playwright sets navigator.webdriver) read and call the site's functions by name, as they could when every
   file shared one scope: each exported name is a read-only window property that follows the module's live binding.
   Nothing is exposed for a visitor. */
export function lrExpose(ns){
  if(!navigator.webdriver) return;
  Object.keys(ns).forEach(k=>{ try{ Object.defineProperty(window, k, {get: ()=> ns[k], configurable: true, enumerable: false}); }catch(e){} });
}
export function lrHas(b){ return !LR_BUNDLES || !b || lrLoaded.has(b); }
export function lrPageNeeds(page){ const b = LR_BUNDLES && lrPageOf[page]; return b && !lrLoaded.has(b) ? b : null; }
/* Addresses that are not simply #/<page>: the bundle that answers them (16-router.js routeApply uses this too) */
export const LR_ROUTE_OF = [[/^#\/(learn|practice)(\/|$)/, 'course'], [/^#\/(ai-)?system-design(\/|$)/, 'sd'],
  [/^#\/dsa\/150(\/|$)/, 'i150'], [/^#\/interview\/[a-z]+\/mock$/, 'mock']];   /* tabs drawn by another bundle than their page's */
/* the bundle that brings a course lesson's recorded run (co-<lang>-<chapter>, build.py course_split), from LR_META */
export function lrLessonBundle(id){
  if(!LR_BUNDLES) return null;
  for(const lg of Object.keys(LR_META.course)){ const k = LR_META.course[lg].findIndex(c=> c.lessons.some(l=> l[0]===id)); if(k >= 0) return LR_BUNDLES['co-' + lg + '-' + k] ? 'co-' + lg + '-' + k : null; }
  return null;
}
/* The second manifests (build.py: b/more-<family>.<hash>.js, their hashes in the page): one bundle per lesson of
   System Design, DSA and Important 150 and each deck's umbrella. A family's is read, checked, the first time one of its
   bundles is asked for; then they are bundles like the rest. lrMore() with no family reads them all (tests). */
const lrItemOf = {}, lrMoreP = {};
const lrFamOf = b=> LR_MORE && (LR_MORE.decks[b] || LR_MORE.decks[String(b).replace(/-\d+$/, '')]);
export function lrMore(fam){
  if(!LR_MORE) return Promise.resolve();
  if(!fam) return Promise.all(Object.keys(LR_MORE.files).map(lrMore));
  const p = LR_MORE.files[fam]; if(!p) return Promise.resolve();
  return lrMoreP[fam] = lrMoreP[fam] || lrBlob(p).then(u=> import(u)).then(ns=>{
    Object.assign(LR_CHUNKS, ns.default.chunks); Object.assign(LR_BUNDLES, ns.default.bundles);
    Object.entries(ns.default.bundles).forEach(([b, M])=>{ if(M.item) lrItemOf[M.item] = b; });
  }).catch(e=>{ delete lrMoreP[fam]; throw e; });
}
/* a lesson's address: fetch its own bundle with the track's (the bundle needs the track, so one wave) */
const LR_ITEM_ROUTES = [[/^#\/(?:ai-)?system-design\/([\w-]+)/, 'sd'], [/^#\/dsa\/learn\/([\w-]+)/, 'dsa'], [/^#\/dsa\/150\/([\w-]+)/, 'i150'], [/^#\/build\/c\/([\w-]+)/, 'build'],
  [/^#\/nosql\/([\w-]+)/, 'nosql'], [/^#\/sql\/learn\/([\w-]+)/, 'sql'], [/^#\/learnml\/([\w-]+)/, 'ml'], [/^#\/llms\/([\w-]+)/, 'llm']];
export function lrPreloadItem(h){
  if(!LR_MORE) return;
  for(const [re, fam] of LR_ITEM_ROUTES){
    const m = String(h).match(re);
    if(m){ lrMore(fam).then(()=>{ const b = lrItemOf[fam + ':' + m[1]]; if(b) lrPreload(b); }, ()=>{}); return; }
  }
}
export function lrRouteBundle(h){
  const les = String(h).match(/^#\/learn\/(?:py|java)\/([\w-]+)/), lb = les && lrLessonBundle(les[1]);
  if(lb) return lrHas(lb) ? null : lb;
  const own = LR_ROUTE_OF.find(([re])=> re.test(h)), pm = String(h).match(/^#\/([a-z]+)(?:\/(.+))?$/);
  return own ? (lrHas(own[1]) ? null : own[1]) : pm && lrPageNeeds(pm[1]);
}
/* Fetch (and check) a bundle's files and those of the bundles it needs at once, so a track that needs another one does
   not wait for it to arrive before asking for itself. Nothing runs until lrNeed. */
export function lrPreload(b, seen){
  seen = seen || new Set();
  if(!LR_BUNDLES || seen.has(b) || lrHas(b)) return; seen.add(b);
  const M = LR_BUNDLES[b]; if(!M){ if(lrFamOf(b)) lrMore(lrFamOf(b)).then(()=>{ if(LR_BUNDLES[b]) lrPreload(b); }, ()=>{}); return; }
  if(M.premium && !lrGate()) return;
  M.deps.forEach(d=> lrPreload(d, seen));
  M.files.forEach(f=> lrFetch(f).catch(()=>{}));
}
const lrText = {}, lrUrl = {};
const lrB64 = buf=> btoa(String.fromCharCode(...new Uint8Array(buf)));
/* a file's bytes once their SHA-384 is the one build.py recorded. A .gz file has two: its own bytes and its unpacked
   bytes, because the deploy stores every *.gz with Content-Encoding: gzip (deploy-aws.yml), so the browser unpacks it
   on the way in; both hashes are build.py's, so either is ours. */
export async function lrGet(p, sri){
  if(!(window.crypto && crypto.subtle)) throw new Error('This browser cannot check ' + p + ' before using it (no crypto.subtle: the page must be served over https)');
  let r = await fetch(p, {credentials: 'same-origin'});
  /* a premium file refused: the pass (cookie) ran out while the page was open; renew it once and try again */
  if(r.status===403 && /^p\//.test(p) && lrRenew && await lrRenew().catch(()=> false)) r = await fetch(p, {credentials: 'same-origin'});
  if(!r.ok) throw Object.assign(new Error('Could not load ' + p + ' (' + r.status + ')'), {locked: r.status===403 && /^p\//.test(p)});
  const buf = await r.arrayBuffer();
  if(![].concat(sri).includes('sha384-' + lrB64(await crypto.subtle.digest('SHA-384', buf)))) throw new Error(p + ' does not match its integrity hash: refused');
  return buf;
}
/* a code file's text once checked (fetched once; a failure is forgotten, so "Try again" fetches it again) */
export function lrFetch(p){
  return lrText[p] = lrText[p] || (async ()=>{
    const C = LR_CHUNKS[p];
    if(!C) throw new Error('Unknown file ' + p);
    return new TextDecoder().decode(await lrGet(p, C.sri));
  })().catch(e=>{ delete lrText[p]; throw e; });
}
/* a checked file as a blob: URL whose imports point at the checked copies of the files it imports and at the shell.
   A third-party module (PGlite) finds its own files through import.meta.url: that is its real address. */
function lrBlob(p){
  return lrUrl[p] = lrUrl[p] || (async ()=>{
    const C = LR_CHUNKS[p];
    const [text, urls] = await Promise.all([lrFetch(p), Promise.all(C.imports.map(lrBlob))]);
    const at = new URL(p, document.baseURI).href;
    let t = text.split('"lr-shell"').join(JSON.stringify(new URL(LR_SHELL, document.baseURI).href)).split('import.meta.url').join(JSON.stringify(at));
    (C.specs || C.imports.map(d=> './' + d.split('/').pop())).forEach((sp, i)=>{ t = t.split(JSON.stringify(sp)).join(JSON.stringify(urls[i])); });
    return URL.createObjectURL(new Blob([t + '\n//# sourceURL=' + at + '\n'], {type: 'text/javascript'}));
  })().catch(e=>{ delete lrUrl[p]; throw e; });
}
/* A third-party ES module (assets/vendor, build.py VENDOR_MODULES) and a runtime file it needs (WebAssembly, data:
   VENDOR_ASSETS), checked like the site's own code. The single-file build (tests only, never deployed) has no
   manifest and loads them as they are. */
export function lrImport(p){ return LR_CHUNKS ? lrBlob(p).then(u=> import(u)) : import(new URL(p, document.baseURI).href); }
export function lrBytes(p){
  if(!LR_ASSETS) return fetch(p).then(r=> r.ok ? r.arrayBuffer() : Promise.reject(new Error('Could not load ' + p + ' (' + r.status + ')')));
  return LR_ASSETS[p] ? lrGet(p, LR_ASSETS[p]) : Promise.reject(new Error('Unknown file ' + p));
}
export function lrNeed(b){
  if(lrHas(b)) return Promise.resolve();
  if(lrLoading[b]) return lrLoading[b];
  const M = LR_BUNDLES[b];
  if(!M) return lrMore(lrFamOf(b) || '-').then(()=> LR_BUNDLES[b] ? lrNeed(b) : Promise.reject(new Error('Unknown part of the site: ' + b)));
  if(M.premium && !lrGate()) return Promise.reject(Object.assign(new Error('Full Access is needed for ' + b), {locked: true}));
  lrPreload(b);
  /* an umbrella (build.py: sd-p, sd-c, ...) has no code of its own: it has arrived once every bundle it names has
     (its premium lessons only when the learner may have them) */
  const deps = M.deps.filter(d=> !lrIsPremium(d) || lrGate());
  return lrLoading[b] = Promise.all(deps.map(lrNeed)).then(()=> M.src ? lrBlob(M.src).then(u=> import(u)) : LR_NONE).then(ns=>{
    lrNS[b] = ns; lrLoaded.add(b); lrExpose(ns);
    /* "after" bundles need this one, so they come once it has run (they find it loaded, never waiting on it) */
    /* (one already being fetched is waiting for this bundle: it finishes by itself, so it is not waited for here) */
    if(M.after && lrGate()) return Promise.all(M.after.filter(a=> !lrLoading[a]).map(a=> lrNeed(a).catch(e=> console.warn(e))));
  }).catch(e=>{ delete lrLoading[b]; if(!lrLoaded.has(b)) lrEmit('bundle:fail', b); throw e; });
}
/* Premium bundles (build.py PREMIUM_DIR: "premium": true in the manifest, files in p/) are fetched only while the
   learner may have them: the access module sets the gate (07b-access.js; nothing locked, or the account has Full
   Access). A premium bundle a free bundle names as a dependency or as "after" is skipped when the gate is shut, so
   the free bundle still works and its premium items show locked. */
let lrGate = ()=> true, lrRenew = null;
export function lrSetPremiumGate(fn){ lrGate = fn; }
export function lrSetPremiumRenew(fn){ lrRenew = fn; }
export const lrIsPremium = b=> !!(LR_BUNDLES && LR_BUNDLES[b] && LR_BUNDLES[b].premium);
export const lrPremiumOK = ()=> lrGate();
/* the gate opened (a purchase, a sign-in): bring the premium bundles that loaded bundles want after them */
export function lrPremiumOpened(){
  if(!LR_BUNDLES || !lrGate()) return Promise.resolve();
  return Promise.all([...lrLoaded].flatMap(b=> (LR_BUNDLES[b] && LR_BUNDLES[b].after) || []).map(a=> lrNeed(a).catch(()=>{})));
}
/* the newest navigation wins: a slow bundle that arrives after the learner moved on does not pull them back */
export let lrSeq = 0;
export function lrWith(b, go){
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
    /* a Full Access item the learner does not have: say so (07b-access.js), never "check your connection" */
    if(e && e.locked && lrLockedView) return lrLockedView(()=> lrWith(b, go));
    lrRetryShow(()=> lrWith(b, go));
  });
}
let lrLockedView = null;
export function lrSetLockedView(fn){ lrLockedView = fn; }
/* a page switch that needed no fetch (00d-modes.js setMode) also cancels a fetch still running for another page */
export function lrNavigated(){ lrSeq++; document.body.classList.remove('lr-fetching'); lrRetryHide(); }
export function lrRetryHide(){ const r = document.getElementById('lr-retry'); if(r) r.remove(); }
export function lrRetryShow(again){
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
export function lrLight(T, ids, keys, bundle){
  ids.forEach(id=>{
    const r = T[id]; if(!r) return;
    Object.defineProperty(r, '_b', {value: bundle, configurable: true});
    /* keys: the same fields for every record, or {id: [fields]} where records differ (the course's lessons) */
    (Array.isArray(keys) ? keys : keys[id] || []).forEach(k=> Object.defineProperty(r, k, {configurable: true, enumerable: false,
      get(){ console.error(`lr: ${id}.${k} read before the ${bundle} bundle arrived`, new Error().stack); return undefined; }}));
  });
}
/* a list whose records after the free preview arrive without their premium fields (build.py prem_split): r.prem names the
   fields still to come and r.pb the premium bundle that brings them; lrPrem runs in that bundle and fills them in.
   lrPremOpen(r, again): true when the record is not complete, and then it is fetched (or the Full Access note shown)
   and again() runs once it is here. Ask it before showing one of these records. */
export function lrPrem(list, H){
  const by = Object.fromEntries(list.map(r=> [r.id, r]));
  lrHeavy(by, H);
  Object.keys(H).forEach(id=>{ delete by[id].prem; delete by[id].pb; });
  return true;
}
export function lrPremOpen(r, again){
  if(!r || !r.prem) return false;
  setTimeout(()=> lrWith(r.pb, again));   /* after the page switch that asked, so that switch does not cancel it */
  return true;
}
/* a track's own stylesheet (build.py TRACK_CSS): its bundle fills the empty <style> the page keeps in its place, so
   the cascade order is the one the page always had. The one-file page has every sheet inline already. */
export function lrStyle(name, css){ const el = document.getElementById('lr-css-' + name); if(el && !el.textContent) el.textContent = css; }
export function lrHeavy(T, H){
  Object.entries(H).forEach(([id, f])=> Object.entries(f).forEach(([k, v])=> Object.defineProperty(T[id], k, {value: v, writable: true, enumerable: true, configurable: true})));
}
/* a deep link (#/learn/py/..., #/dsa/150/...) starts fetching its track now, while the rest of the shell runs */
if(LR_BUNDLES){ const b = lrRouteBundle(location.hash); if(b) lrPreload(b); lrPreloadItem(location.hash); }
