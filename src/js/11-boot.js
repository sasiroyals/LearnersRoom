/* 11-boot.js: the header: the logo, the language tabs and day/dark mode. The course redraws itself on a language
   switch (25z-course-start.js listens for 'lang'). */
function goHome(){ setMode('home'); }
$('#brand-home').onclick = ()=>{ goHome(); const hm = $('#home'); if(hm) hm.scrollTop = 0; window.scrollTo(0,0); };
function setLang(lg, animate=true){
  lang = lg; store.set('cs.lang', lg);
  document.querySelectorAll('.tab[data-lang]').forEach(t=>{ t.setAttribute('aria-selected', t.dataset.lang===lg); t.tabIndex = t.dataset.lang===lg?0:-1; });
  if(mode==='home') renderHome();
  lrEmit('lang', lg, animate);
}
document.querySelectorAll('.tab[data-lang]').forEach(t=> t.onclick = ()=> setLang(t.dataset.lang));
/* Day and dark mode: day by default, the choice is remembered. */
function setTheme(t){ document.documentElement.dataset.theme = t; store.set('lr.theme', t);
  const b = $('#theme-btn'), next = t==='dark' ? 'day' : 'dark';
  b.setAttribute('aria-label', 'Switch to '+next+' mode'); b.title = 'Switch to '+next+' mode'; }
$('#theme-btn').onclick = ()=> setTheme(document.documentElement.dataset.theme==='dark' ? 'light' : 'dark');
