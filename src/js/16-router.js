/* 16-router.js: every page has its own address, so the browser's Back button works and a link can be shared.
     #/                          home
     #/learn/py                  the Python course map      #/learn/py/<lesson id>    one lesson
     #/practice                  every subject's practice   #/practice/py             the Python problem list           #/practice/py/<id>        one problem
     #/practice/py/editor        the free editor
     #/system-design/concepts    the concepts list          #/system-design/problems  the interview problems
     #/system-design/<id>        one concept or problem    #/system-design/evolution  one server to millions
     #/ai-system-design          AI concepts list          #/ai-system-design/problems, #/ai-system-design/<id>
   #/login and #/signup stay with 10-auth.js. The router listens to the page events (00-core.js), so nothing else needs to know about it. */
import { LR_META } from './gen/meta.js';
import { lrEmit, lrOn } from './00-core.js';
import { lrMaybe, lrMod, lrPreloadItem, lrRouteBundle, lrWith } from './00c-loader.js';
import { LR_ROUTES, PAGES, mode, setMode } from './00d-modes.js';
import { metaLesson, metaSd } from './07d-meta.js';
export let routing = false;
/* run fn without rewriting the address (start-up draws the first page for the address the visitor came in with) */
export function routeQuiet(fn){ routing = true; try{ fn(); } finally { routing = false; } }
export function routeNow(){
  if(mode==='home') return '#/';
  const P = PAGES[mode]; if(!P) return null;
  return P.hash ? P.hash() : '#/' + mode + (P.route ? P.route() : '');
}
export function routeSync(){
  if(routing || mode==='auth') return;
  const h = routeNow(); if(!h || h===location.hash || (h==='#/' && !location.hash)) return lrTitle();
  history.pushState(null, '', h); lrTitle();
}
/* Addresses that are not simply #/<page>: the bundle that answers them, so it can be fetched first, and the handlers
   that bundle registers with lrRoute(pattern, go(match)) when it loads (25z-course-start.js, 12z-sd-start.js). */
/* go to an address as a link would: a history entry, then the page (fetching its track first) */
export function lrGo(h){ if(location.hash!==h) history.pushState(null, '', h); routeApply(h); }
/* the address of the page now on screen, without adding a history entry (an unknown lesson id becomes the course map) */
export function routeTidy(){ const h = routeNow(); if(h && h!=='#/' && h!==location.hash) history.replaceState(null, '', h); lrTitle(); }
export function routeApply(h){
  const pm = h.match(/^#\/([a-z]+)(?:\/(.+))?$/);
  const need = lrRouteBundle(h);   /* 00c-loader.js */
  if(need){ lrPreloadItem(h); return lrWith(need, ()=>{ routeApply(h); if(location.hash===h) routeTidy(); }); }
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
  render(){ setTimeout(()=>{ if(mode==='coach') lrWith('tony', ()=>{ lrMod('tony').tn.view = 'chat'; setMode('tony'); history.replaceState(null, '', routeNow()); }); }); },
  open(rest){ if(rest==='interview'){ setMode('interview'); history.replaceState(null, '', routeNow()); } },
};
/* ---------- titles and descriptions (LR-SEO-001): one per address, from LR_META so they are right before a track loads ---------- */
export const LR_DESC = 'Learn Python, Java, algorithms, System Design, SQL, NoSQL, machine learning and LLMs by watching real code and systems run, one step at a time: live simulations, practice with real tests, and interview preparation.';
export const LR_PAGE_INFO = {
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
export const LR_IQ_NAMES = {py:'Python', java:'Java', dsa:'DSA', sd:'System Design', sql:'SQL', nosql:'NoSQL', ml:'Machine Learning', llm:'LLMs', aisd:'AI System Design'};
/* [title parts, description] for an address */
/* titles of things that live in a track's bundle (interview questions, practice problems): known once the bundle has
   loaded, which it has by the time the page shows them; until then the section's own title stands */
export const lrQTitle = s=> { s = String(s || '').replace(/[`*_]/g, '').trim(); return s.length > 72 ? s.slice(0, 70).replace(/\s+\S*$/, '') + '…' : s; };
export function lrLoadedTitle(kind, id){
  if(!id) return '';
  try{
    if(kind==='iq') return typeof lrMaybe('interview').IQ_BY!=='undefined' && lrMod('interview').IQ_BY[id] ? lrQTitle(lrMod('interview').IQ_BY[id].q) : '';
    if(kind==='sql') return typeof lrMaybe('sql').SQL_PROBLEMS!=='undefined' ? ((lrMod('sql').SQL_PROBLEMS.find(x=> x.id===id) || {}).title || '') : '';
    if(kind==='nosql') return typeof lrMaybe('nosql').NQ!=='undefined' ? (((lrMod('nosql').NQ.problems || []).find(x=> x.id===id) || {}).title || '') : '';
    if(kind==='ml') return typeof lrMaybe('ml').MLD!=='undefined' ? (([...(lrMod('ml').MLD.challenges || []), ...(lrMod('ml').MLD.code || [])].find(x=> x.id===id) || {}).title || '') : '';
  }catch(e){}
  return '';
}
export const LR_I150_MODE = {solve:'Solve', visualize:'Visualize my code', optimal:'Best solution'};
export function lrTitleOf(h){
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
    case 'legal': return [[(M.legal.find(x=> x[0]===p[1]) || [])[1]], LR_DESC];
    case 'login': return [['Sign in'], LR_DESC];
    case 'signup': return [['Add a profile'], LR_DESC];
    default: { const i = info(p[0]); return [[i[0]], i[1]]; }
  }
}
export function lrTitle(){
  const h = mode==='home' ? '#/' : location.hash || '#/', [parts, desc] = lrTitleOf(h);
  const t = parts.filter(Boolean).concat('Learners Room').join(' · ') + (h==='#/' ? ' · Learn to code by watching it run' : '');
  if(document.title!==t) document.title = t;
  const m = document.querySelector('meta[name="description"]'); if(m && m.content!==desc) m.content = desc;
  lrEmit('route', h);   /* the bar under the header follows (07f-sd-path.js) */
}
['mode', 'render:course', 'render:practice', 'render:design'].forEach(ev=> lrOn(ev, ()=> setTimeout(lrTitle)));
window.addEventListener('popstate', ()=> setTimeout(lrTitle));
window.addEventListener('hashchange', ()=> setTimeout(lrTitle));
