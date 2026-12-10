/* 09-home.js: Keyboard shortcuts and shared helpers for opening courses. The page's own keys (00d-modes.js sends
   each key press to PAGES[mode].keys): */
function practiceKeys(e){
  if(e.target.closest && e.target.closest('textarea, input')) return;
  if(!pr.trace || e.altKey||e.ctrlKey||e.metaKey) return;
  if(e.key==='ArrowRight'){ e.preventDefault(); prGo(pr.i+1); } else if(e.key==='ArrowLeft'){ e.preventDefault(); prGo(pr.i-1); }
}
function lessonKeys(e){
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
}

/* ---------------- shared course helpers (the home page itself lives in 18-home.js) ---------------- */
/* the first lesson of a chapter you have not finished, else its first lesson */
function coChapterNext(c){ return (c.lessons.find(l=>!coDone(l.id)) || c.lessons[0]).id; }
/* Open a lesson by id: a course lesson, or "dsa:<id>" for a DSA lesson (Practice's "Review the lesson"). An id that names
   no lesson opens the course map; build.py makes sure Practice never sends one. */
const OLD_LESSON = {alias:'py-alias'};
function goLesson(id){
  id = OLD_LESSON[id] || id;
  if(/^dsa:/.test(id) && LR_META.dsa[id.slice(4)]) return dsOpen(id.slice(4), 'story');
  if(coFind(id)) return coOpen(id);
  co.view = 'map'; setMode('lesson');
}
function courseMap(lg){ window.LR_COURSE.map(lg); }
