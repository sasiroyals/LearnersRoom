/* 16-router.js: every page has its own address, so the browser's Back button works and a link can be shared.
     #/                          home
     #/learn/py                  the Python course map      #/learn/py/<lesson id>    one lesson
     #/practice                  every subject's practice   #/practice/py             the Python problem list           #/practice/py/<id>        one problem
     #/practice/py/editor        the free editor
     #/system-design/concepts    the concepts list          #/system-design/problems  the interview problems
     #/system-design/<id>        one concept or problem    #/system-design/evolution  one server to millions
     #/ai-system-design          AI concepts list          #/ai-system-design/problems, #/ai-system-design/<id>
   #/login and #/signup stay with 10-auth.js. The router wraps the render functions, so nothing else needs to know about it. */
let routing = false;
function routeNow(){
  if(mode==='home') return '#/';
  if(PAGES[mode]) return '#/' + mode + (PAGES[mode].route ? PAGES[mode].route() : '');
  if(mode==='lesson') return '#/learn/' + lang + (co.view==='lesson' && co.id ? '/' + co.id : '');
  if(mode==='practice'){
    if(pr.view==='hub') return '#/practice';
    if(pr.view==='list') return '#/practice/' + lang;
    if(pr.view==='play') return '#/practice/' + lang + '/editor';
    const s = curSel(); return '#/practice/' + lang + (s && s.kind==='problem' ? '/' + s.id : '');
  }
  if(mode==='design' && sd.deck==='ai') return '#/ai-system-design' + (sd.view==='prob' && sd.id ? '/' + sd.id : sd.cat==='problems' ? '/problems' : '');
  if(mode==='design' && sd.view==='evo') return '#/system-design/evolution';
  if(mode==='design') return sd.view==='prob' && sd.id ? '#/system-design/' + sd.id : '#/system-design/' + (sd.cat==='problems' ? 'problems' : 'concepts');
  return null;
}
function routeSync(){
  if(routing || mode==='auth') return;
  const h = routeNow(); if(!h || h===location.hash || (h==='#/' && !location.hash)) return;
  history.pushState(null, '', h);
}
function routeApply(h){
  routing = true;
  try{
    let m;
    if((m = h.match(/^#\/learn\/(py|java)(?:\/(.+))?$/))){
      if(lang!==m[1]) setLang(m[1]);
      if(m[2] && coFind(m[2])) coOpen(m[2]); else { co.view = 'map'; setMode('lesson'); }
    } else if(/^#\/practice\/?$/.test(h)){
      pr.view = 'hub'; if(mode!=='practice') setMode('practice'); else renderPractice();
    } else if((m = h.match(/^#\/practice\/(py|java)(?:\/(.+))?$/))){
      if(lang!==m[1]) setLang(m[1]);
      if(m[2] && PROB_BY_ID[m[2]]) openProblem(m[2]);
      else if(m[2]==='editor' && !pr.sel[lang]){ prOpenCode(store.get(draftKey('blank')) || '', 'Blank editor', {kind:'blank', id:null}); }
      else { pr.view = m[2]==='editor' ? 'play' : 'list'; setMode('practice'); }
    } else if((m = h.match(/^#\/(ai-)?system-design(?:\/(.+))?$/))){
      const x = sdId(m[2] || ''), deck = m[1] ? 'ai' : 'sd';
      sdDeckNext = deck;
      if(mode!=='design') setMode('design');
      sd.deck = deck; sdDeckNext = null;
      if(x==='evolution' && deck==='sd'){ if(sd.view!=='evo' || !$('#evo')) evOpen(); }
      else if(SD_CONCEPTS[x] || SD_PROBLEMS[x]){ if(!(sd.view==='prob' && sd.id===x)) sdOpen(x); }
      else { sd.cat = x==='problems' ? 'problems' : 'concepts'; sd.view = 'list'; renderDesign(); }
    } else if((m = h.match(/^#\/([a-z]+)(?:\/(.+))?$/)) && PAGES[m[1]]){
      if(mode!==m[1]) setMode(m[1]);
      if(PAGES[m[1]].open) PAGES[m[1]].open(m[2] || '');
    } else if(!/^#\/(login|signup)$/.test(h) && mode!=='home') setMode('home');
  } finally { routing = false; }
}
[['setMode', setMode], ['renderCourse', renderCourse], ['renderPractice', renderPractice], ['renderDesign', renderDesign]].forEach(([name, fn])=>{
  const wrapped = function(){ const r = fn.apply(this, arguments); routeSync(); return r; };
  if(name==='setMode') setMode = wrapped; else if(name==='renderCourse') renderCourse = wrapped; else if(name==='renderPractice') renderPractice = wrapped; else renderDesign = wrapped;
});
window.addEventListener('popstate', ()=> routeApply(location.hash));
