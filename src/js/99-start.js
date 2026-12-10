/* 99-start.js: start-up. It runs last in the shell, so the shell's own code is ready before the first page is drawn.
   An address that names a track's page fetches that track first (16-router.js routeApply). Meanwhile the page shows
   "Opening the page…" (#lr-boot) and the loading bar, not Home: drawing Home first made a deep link flash Home on a
   slow phone and spent the time the lesson needed (Phase 2 B12). If the track does not arrive, Home is drawn under
   "Try again". */
const startHash = location.hash;
const startDeep = !!(startHash && !/^#\/(login|signup)?$/.test(startHash) && lrRouteBundle(startHash));
routing = true;      /* drawing the first page must not rewrite the address the visitor came in with */
setLang(lang, false);
if(startDeep){ mode = ''; lrOn('bundle:fail', ()=>{ if(!document.body.dataset.mode) modeDraw('home', ''); }); }
else setMode('home');
routing = false;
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
