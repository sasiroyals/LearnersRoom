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
