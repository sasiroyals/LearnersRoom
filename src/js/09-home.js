/* 09-home.js: Keyboard shortcuts and the home page. */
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

/* ---------------- home page ---------------- */
/* The course map, books, numbers and the Continue link all come from COURSE (content/course), so Python and Java are shown the same way. */
const BOOK_SPINE = {'Python Crash Course':'#B5502F', 'Fluent Python':'#5B4A9A', 'Head First Java':'#B9752E', 'Effective Java':'#9C2F55'};
function countUp(el, to){
  if(RM || !('IntersectionObserver' in window)){ el.textContent = to; return; }
  el.textContent = '0';
  const io = new IntersectionObserver(es=>{ if(!es.some(e=>e.isIntersecting)) return; io.disconnect();
    const t0 = performance.now(), D = 1100;
    const tick = t=>{ const k = Math.min(1,(t-t0)/D), e = 1-Math.pow(1-k,3); el.textContent = Math.round(to*e); if(k<1) requestAnimationFrame(tick); };
    requestAnimationFrame(tick); });
  io.observe(el);
}
function coCount(lg){ return {lessons: coAll(lg).length, chapters: COURSE[lg].length}; }
/* the first lesson of a chapter you have not finished, else its first lesson */
function coChapterNext(c){ return (c.lessons.find(l=>!coDone(l.id)) || c.lessons[0]).id; }
function renderHome(){
  const lg = lang, n = coCount(lg), books = CO_BOOKS[lg];
  $('#home-lang').textContent = `${n.lessons} ${coLangName(lg)} lessons in ${n.chapters} chapters, following ${books.map(b=>b.t).join(' and ')}. Pick any chapter to start.`;
  document.querySelectorAll('#map-lang [data-lang]').forEach(b=>{ b.setAttribute('aria-selected', b.dataset.lang===lg); b.textContent = coLangName(b.dataset.lang) + ' · ' + coCount(b.dataset.lang).lessons; });
  document.querySelectorAll('[data-door-n]').forEach(e=>{ const c = coCount(e.dataset.doorN); e.textContent = `${c.lessons} lessons · ${c.chapters} chapters`; });
  $('#home-levels').innerHTML = CO_LEVELS.map(([lv, name, blurb], i)=>{
    const chs = COURSE[lg].filter(c=>c.level===lv); if(!chs.length) return '';
    const ids = chs.flatMap(c=>c.lessons.map(l=>l.id)), done = ids.filter(coDone).length, pct = Math.round(100*done/ids.length);
    return `<div class="level-card"><div class="lv-top"><div><div class="lv-step">Level ${i+1}</div><h3>${esc(name)}</h3><p class="lv-sub">${esc(blurb)}</p></div><div class="lv-prog" title="${done} of ${ids.length} lessons done"><span>${pct}%</span><span class="bar"><i style="width:${pct}%"></i></span></div></div><div class="lv-list">` + chs.map(c=>{
      const d = c.lessons.filter(l=>coDone(l.id)).length;
      return `<div class="ht-row"><button class="ht" data-chapter="${esc(c.chapter)}"><span class="htn">${esc(c.chapter)}</span><span class="ht-t">${esc(c.title)}<span class="ht-subs">${esc(c.lessons.map(l=>l.name||l.title).join(' · '))}</span></span><span class="htc${d===c.lessons.length?' full':''}">${d}/${c.lessons.length}</span></button></div>`;
    }).join('') + `</div></div>`;
  }).join('');
  $('#home-levels').querySelectorAll('[data-chapter]').forEach(b=> b.onclick = ()=>{ const c = COURSE[lang].find(c=>c.chapter===b.dataset.chapter); if(c) coOpen(coChapterNext(c)); });
  $('#home-books').innerHTML = ['py','java'].map(g=>`<div class="book-card"><h3><span class="lang-badge">${g==='py'?'.py':'.java'}</span>${esc(coLangName(g))}</h3>` + CO_BOOKS[g].map(b=>`<div class="book-row"><div class="spine" style="background:${BOOK_SPINE[b.t]||'#666'}">${esc(b.t[0])}</div><div><b>${esc(b.t)}</b><span class="by">${esc(b.by)}, ${esc(b.ed)}</span><p>${esc(b.role)}.</p></div></div>`).join('') + `</div>`).join('');
  const last = store.get('lr.course.last.'+lg), f = last && coFind(last), cont = $('#home-continue');
  if(f){ cont.hidden = false; cont.textContent = `Continue ${coLangName(f.lg)}: ${f.l.name || f.l.title}`; cont.onclick = ()=> coOpen(last); }
  else cont.hidden = true;
  homeRefresh();
}
/* Old lesson ids (from Practice and the home page) open the matching course lesson, or the course map. */
const OLD_LESSON = {alias:'py-alias'};
function goLesson(id){ id = OLD_LESSON[id] || id; if(typeof coFind==='function' && coFind(id)) return coOpen(id); co.view = 'map'; setMode('lesson'); }
function goHome(){ setMode('home'); }
function courseMap(lg){ window.LR_COURSE.map(lg); }
function courseStart(lg){ coOpen(COURSE[lg][0].lessons[0].id); }
$('#home-py').onclick = ()=> courseMap('py');
$('#home-java').onclick = ()=> courseMap('java');
$('#home-sd').onclick = ()=> setMode('design');
$('#home-try').onclick = ()=> courseStart('py');
$('#home-try-java').onclick = ()=> courseStart('java');
document.querySelectorAll('[data-foot]').forEach(b=> b.onclick = ()=>{ const f = b.dataset.foot;
  if(f==='practice'){ setMode('practice'); return; } if(f==='design'){ setMode('design'); return; }
  if(f==='blank'){ $('#pr-blank').click(); return; } if(f==='map'){ homeScrollTo('#map'); return; }
  courseMap(f); });
