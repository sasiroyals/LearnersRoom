/* 09-home.js: Keyboard shortcuts and shared helpers for opening courses. */
document.addEventListener('keydown', e=>{
  if(mode==='home' || mode==='auth') return;
  if(mode==='design') return sdKeys(e);
  if(mode==='practice'){
    if(e.target.closest && e.target.closest('textarea, input')) return;
    if(!pr.trace || e.altKey||e.ctrlKey||e.metaKey) return;
    if(e.key==='ArrowRight'){ e.preventDefault(); prGo(pr.i+1); } else if(e.key==='ArrowLeft'){ e.preventDefault(); prGo(pr.i-1); }
    return;
  }
  if(e.target.closest && e.target.closest('#views, #vtabs, input, textarea, select')) return;
  if(e.altKey||e.ctrlKey||e.metaKey) return;
  if(lessonId!=='alias'){
    if(!tl.trace) return;
    if(e.key==='ArrowRight'){ e.preventDefault(); tlNext(); } else if(e.key==='ArrowLeft'){ e.preventDefault(); tlGo(tl.k-1); } else if(e.key==='r'||e.key==='R') renderTL();
    return;
  }
  if(e.key==='ArrowRight'){ e.preventDefault(); next(); }
  else if(e.key==='ArrowLeft'){ e.preventDefault(); back(); }
  else if(e.key==='r'||e.key==='R'){ replay(); }
  else if(e.key==='p'||e.key==='P'){ togglePause(); }
});

/* ---------------- shared course helpers (the home page itself lives in 18-home.js) ---------------- */
function coCount(lg){ return {lessons: coAll(lg).length, chapters: COURSE[lg].length}; }
/* the first lesson of a chapter you have not finished, else its first lesson */
function coChapterNext(c){ return (c.lessons.find(l=>!coDone(l.id)) || c.lessons[0]).id; }
/* Open a lesson by id: a course lesson, or "dsa:<id>" for a DSA lesson (Practice's "Review the lesson"). An id that names
   no lesson opens the course map; build.py makes sure Practice never sends one. */
const OLD_LESSON = {alias:'py-alias'};
function goLesson(id){
  id = OLD_LESSON[id] || id;
  if(/^dsa:/.test(id) && typeof dsOpen==='function' && DS_LES[id.slice(4)]) return dsOpen(id.slice(4), 'story');
  if(typeof coFind==='function' && coFind(id)) return coOpen(id);
  co.view = 'map'; setMode('lesson');
}
function goHome(){ setMode('home'); }
function courseMap(lg){ window.LR_COURSE.map(lg); }
function courseStart(lg){ coOpen(COURSE[lg][0].lessons[0].id); }
