/* 99-start.js: start-up (lrStart). The shell's bundle entry calls it after every module of the shell has run (and in the
   single-file build after every track has registered), so the code is ready before the first page is drawn.
   An address that names a track's page fetches that track first (16-router.js routeApply). Meanwhile the page shows
   "Opening the page…" (#lr-boot) and the loading bar, not Home: drawing Home first made a deep link flash Home on a
   slow phone and spent the time the lesson needed (Phase 2 B12). If the track does not arrive, Home is drawn under
   "Try again". */
import { LR_BUNDLES } from './gen/meta.js';
import { lrOn } from './00-core.js';
import { lrHas, lrNeed, lrPageOf, lrRouteBundle } from './00c-loader.js';
import { lang, mode, modeDraw, modeNone, setMode } from './00d-modes.js';
import { cxJ } from './07e-refs.js';
import { Auth, authFlash, openAuth, renderAcct } from './10-auth.js';
import { setLang, setTheme } from './11-boot.js';
import { routeApply, routeQuiet, routeTidy } from './16-router.js';
import { homeTracks, homeYou } from './18-home.js';
export const startHash = location.hash;
export const startDeep = !!(startHash && !/^#\/(login|signup)?$/.test(startHash) && lrRouteBundle(startHash));
/* the bundle entry calls this once every module of the shell (and, in the single-file build, every track) has run */
export function lrStart(){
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
  (window.requestIdleCallback || (f=> setTimeout(f, 1500)))(lrPrefetchLast, {timeout: 4000});
}
/* Once Home is idle, fetch the track the learner was last in, so "Continue learning" opens at once (the owner's
   choice, 2026-12-09); its progress then shows on Home too. Not with Save-Data on or on a 2G connection. */
export function lrPrefetchLast(){
  if(!LR_BUNDLES) return;
  const c = navigator.connection; if(c && (c.saveData || /2g/.test(c.effectiveType || ''))) return;
  const last = cxJ('lr.last', null);
  const b = last && ({course:'course', dsa:'dsa', i150:'i150', sd:'sd'}[last.k] || lrPageOf[last.k]);
  if(b && !lrHas(b)) lrNeed(b).then(()=>{ if(mode==='home'){ homeTracks(); homeYou(); } }, ()=>{});
}
