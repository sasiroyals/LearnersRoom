/* 25z-course-start.js: the Python and Java courses and Practice as pages of the site (00d-modes.js PAGES), their
   addresses (16-router.js lrRoute) and what a language switch redraws. Runs when the course bundle arrives. */
import { $, lrOn, store } from './00-core.js';
import { PAGES, lang, lrRoute, mode, setMode } from './00d-modes.js';
import { setView, viewIdx } from './02-alias-lesson.js';
import { ALL_LESSONS, lessonOpened, openLesson, render, renderOutline } from './03-outline-nav.js';
import { loadSkulpt, pr } from './04-tracer.js';
import { PROB_BY_ID, curSel, draftKey, openProblem, prOpenCode, renderPractice } from './07-practice.js';
import { BUILT, lessonId, renderTL } from './08-trace-lessons.js';
import { lessonKeys, practiceKeys } from './09-home.js';
import { co, coFind, coOpen, renderCourse } from './10a-course.js';
import { setLang } from './11-boot.js';
import { CURRICULUM } from './gen/data.js';
PAGES.lesson = {
  el:'#course',
  keys: lessonKeys,
  render(){ renderCourse(); },
  home(){ co.view = 'map'; renderCourse(); },
  hash(){ return '#/learn/' + lang + (co.view==='lesson' && co.id ? '/' + co.id : ''); },
};
PAGES.practice = {
  el:'#practice',
  keys: practiceKeys,
  /* Python's engine warms up where Python code is about to run (the list, a problem, the editor), not on the hub */
  render(){ renderPractice(); if(pr.view!=='hub' && lang==='py') loadSkulpt().catch(()=>{}); },
  home(){ pr.view = 'hub'; renderPractice(); },
  fromTab(){ pr.view = 'hub'; },
  hash(){
    if(pr.view==='hub') return '#/practice';
    if(pr.view==='list') return '#/practice/' + lang;
    if(pr.view==='play') return '#/practice/' + lang + '/editor';
    const s = curSel(); return '#/practice/' + lang + (s && s.kind==='problem' ? '/' + s.id : '');
  },
};
lrRoute(/^#\/learn\/(py|java)(?:\/(.+))?$/, m=>{
  if(lang!==m[1]) setLang(m[1]);
  if(m[2] && coFind(m[2])) coOpen(m[2]); else { co.view = 'map'; setMode('lesson'); }
});
lrRoute(/^#\/practice\/?$/, ()=>{ pr.view = 'hub'; if(mode!=='practice') setMode('practice'); else renderPractice(); });
lrRoute(/^#\/practice\/(py|java)(?:\/(.+))?$/, m=>{
  if(lang!==m[1]) setLang(m[1]);
  if(m[2] && PROB_BY_ID[m[2]]) openProblem(m[2]);
  else if(m[2]==='editor' && !pr.sel[lang]){ prOpenCode(store.get(draftKey('blank')) || '', 'Blank editor', {kind:'blank', id:null}); }
  else { pr.view = m[2]==='editor' ? 'play' : 'list'; setMode('practice'); }
});
/* The lesson to open when none is chosen: the last one used, else the first. */
export function pickLesson(lg){ const last = store.get('cs.last.'+lg); return last && ALL_LESSONS[lg].includes(last) ? last : firstLesson(lg); }
export function firstLesson(lg){ const B = BUILT[lg]; const t = CURRICULUM[lg].find(t=>B[t.n] && B[t.n].length); return t ? B[t.n][0] : 'alias'; }
/* a language switch (11-boot.js setLang) redraws whichever course page is open */
export function courseLang(lg, animate){
  renderOutline();
  if(mode==='home' || mode==='auth' || mode==='design') return;
  if(mode==='lesson'){ renderCourse(); return; }
  if(mode==='practice') renderPractice();
  else if(lessonOpened && lessonId!=='alias' && ALL_LESSONS[lg].includes(lessonId)) renderTL();
  else if(lessonOpened){ const pk = pickLesson(lg); if(pk==='alias' && lessonId==='alias') render(animate); else openLesson(pk); }
  else render(animate);
}
lrOn('lang', courseLang);
export let wasNarrow = matchMedia('(max-width:760px)').matches;
window.addEventListener('resize', ()=>{ const v=$('#views'); v.scrollLeft = viewIdx*v.clientWidth; const n = matchMedia('(max-width:760px)').matches; if(n!==wasNarrow){ wasNarrow=n; render(false); } });
renderOutline();
setView(0,false);
