/* 11-boot.js: the header: the logo, the language tabs and day/dark mode. The course redraws itself on a language
   switch (25z-course-start.js listens for 'lang'). */
import { $, lrEmit, store } from './00-core.js';
import { langSet, mode, setMode } from './00d-modes.js';
import { renderHome } from './18-home.js';
export function goHome(){ setMode('home'); }
$('#brand-home').onclick = ()=>{ goHome(); const hm = $('#home'); if(hm) hm.scrollTop = 0; window.scrollTo(0,0); };
export function setLang(lg, animate=true){
  langSet(lg);
  document.querySelectorAll('.tab[data-lang]').forEach(t=>{ t.setAttribute('aria-selected', t.dataset.lang===lg); t.tabIndex = t.dataset.lang===lg?0:-1; });
  if(mode==='home') renderHome();
  lrEmit('lang', lg, animate);
}
document.querySelectorAll('.tab[data-lang]').forEach(t=> t.onclick = ()=> setLang(t.dataset.lang));
/* Day and dark mode: day by default, the choice is remembered. */
/* setTheme(t, chosen): chosen = the learner pressed the button, so it is kept; until then the page follows the
   device's light or dark setting (src/index.html picks it before the first paint) */
export const lrDark = matchMedia('(prefers-color-scheme: dark)');
export function setTheme(t, chosen){ document.documentElement.dataset.theme = t; if(chosen) store.set('lr.theme', t);
  const b = $('#theme-btn'), next = t==='dark' ? 'day' : 'dark';
  b.setAttribute('aria-label', 'Switch to '+next+' mode'); b.title = 'Switch to '+next+' mode'; }
$('#theme-btn').onclick = ()=> setTheme(document.documentElement.dataset.theme==='dark' ? 'light' : 'dark', true);
lrDark.addEventListener('change', e=>{ const c = store.get('lr.theme'); if(c!=='dark' && c!=='light') setTheme(e.matches ? 'dark' : 'light'); });
