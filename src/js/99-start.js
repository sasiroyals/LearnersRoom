/* 99-start.js: start-up. It runs last, so every page's code (including the files after the router) is ready
   before the first page is drawn. */
const startHash = location.hash;
if(lang!=='py' && lang!=='java') lang = 'py';
routing = true;      /* drawing the first page must not rewrite the address the visitor came in with */
setLang(lang, false);
setMode('home');
routing = false;
setTheme(document.documentElement.dataset.theme==='dark' ? 'dark' : 'light');
renderAcct();
Auth.init();
authFlash();
{ const m = startHash.match(/^#\/(login|signup)$/); if(m) openAuth(m[1]); }
setView(0,false);
/* open the page the address names, then keep the address tidy */
if(startHash && !/^#\/(login|signup)?$/.test(startHash)) routeApply(startHash);
{ const h = routeNow(); if(h && h!=='#/' && h!==location.hash) history.replaceState(null, '', h); }
