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
function routeNow(){
  if(mode==='home') return '#/';
  const P = PAGES[mode]; if(!P) return null;
  return P.hash ? P.hash() : '#/' + mode + (P.route ? P.route() : '');
}
function routeSync(){
  if(routing || mode==='auth') return;
  const h = routeNow(); if(!h || h===location.hash || (h==='#/' && !location.hash)) return;
  history.pushState(null, '', h);
}
/* Addresses that are not simply #/<page>: the bundle that answers them, so it can be fetched first, and the handlers
   that bundle registers with lrRoute(pattern, go(match)) when it loads (25z-course-start.js, 12z-sd-start.js). */
/* go to an address as a link would: a history entry, then the page (fetching its track first) */
function lrGo(h){ if(location.hash!==h) history.pushState(null, '', h); routeApply(h); }
/* the address of the page now on screen, without adding a history entry (an unknown lesson id becomes the course map) */
function routeTidy(){ const h = routeNow(); if(h && h!=='#/' && h!==location.hash) history.replaceState(null, '', h); }
const LR_ROUTE_OF = [[/^#\/(learn|practice)(\/|$)/, 'course'], [/^#\/(ai-)?system-design(\/|$)/, 'sd'],
  [/^#\/dsa\/150(\/|$)/, 'i150'], [/^#\/interview\/[a-z]+\/mock$/, 'mock']];   /* tabs drawn by another bundle than their page's */
function routeApply(h){
  const own = LR_ROUTE_OF.find(([re])=> re.test(h)), pm = h.match(/^#\/([a-z]+)(?:\/(.+))?$/);
  const need = own ? (lrHas(own[1]) ? null : own[1]) : pm && lrPageNeeds(pm[1]);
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
}
['mode', 'render:course', 'render:practice', 'render:design'].forEach(ev=> lrOn(ev, ()=> routeSync()));
window.addEventListener('popstate', ()=> routeApply(location.hash));
/* the old address of the Coach opens Tony; #/coach/interview still opens the mock interview */
PAGES.coach = {
  el:'#coach',
  render(){ setTimeout(()=>{ if(mode==='coach') lrWith('tony', ()=>{ tn.view = 'chat'; setMode('tony'); history.replaceState(null, '', routeNow()); }); }); },
  open(rest){ if(rest==='interview'){ setMode('interview'); history.replaceState(null, '', routeNow()); } },
};
