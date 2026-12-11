/* 19-search.js: one search for everything on the site. Press / or Ctrl+K (Cmd+K on a Mac), or the header button.
   The index is built from the content itself: course lessons in both languages, practice problems, System Design
   concepts and interview problems, plus the main pages. Results open the page directly. */
import { LR_BUNDLES, LR_META } from './gen/meta.js';
import { $, esc } from './00-core.js';
import { lrHas, lrNeed } from './00c-loader.js';
import { PAGES, mode, setMode } from './00d-modes.js';
import { coOpen, courseMap, openProblem, sdOpen } from './00f-late.js';
import { coLangName, metaLessons } from './07d-meta.js';
export const sx = { open:false, q:'', sel:0, items:[], index:null, ret:null };
export function sxIndex(){
  if(sx.index) return sx.index;
  const I = [];
  const page = (t, s, go)=> I.push({g:'Pages', t, s, go});
  page('Home', 'Start page', ()=> setMode('home'));
  page('Python course', 'Course map', ()=> courseMap('py'));
  page('Java course', 'Course map', ()=> courseMap('java'));
  page('Practice', 'Problems with real tests', ()=> setMode('practice'));
  page('System Design', 'Concepts and interview problems', ()=> setMode('design'));
  if(typeof PAGES!=='undefined') Object.values(PAGES).forEach(p=>{ if(p.search) p.search(page); });
  /* lessons, problems and System Design come from LR_META (07d-meta.js), so they are found before their track loads */
  ['py','java'].forEach(lg=> metaLessons(lg).forEach(l=>
    I.push({g:'Lessons', t: l.name || l.title, s:`${coLangName(lg)} · ${l.c.title}`, k: lg==='py' ? '.py' : '.java', words: (l.title||'') + ' ' + l.c.title, go: ()=> coOpen(l.id)})));
  LR_META.pyprob.forEach(([id, title, level, review, story])=> I.push({g:'Practice problems', t:title, s:`${level} · ${review}`, k:level, words:story, go: ()=> openProblem(id)}));
  Object.entries(LR_META.sd.concepts).forEach(([id, t])=> I.push({g:'System Design concepts', t, s:'Concept', words:LR_META.sd.focus[id] || '', go: ()=> sdOpen(id)}));
  Object.entries(LR_META.sd.problems).forEach(([id, t])=> I.push({g:'System Design problems', t, s:'Design problem', words:LR_META.sd.focus[id] || '', go: ()=> sdOpen(id)}));
  I.forEach(x=> x.hay = (x.t + ' ' + (x.s||'') + ' ' + (x.words||'')).toLowerCase());
  return sx.index = I;
}
/* score: title prefix beats a word start beats anywhere; every typed word must appear somewhere */
export function sxSearch(q){
  const I = sxIndex(), words = q.toLowerCase().split(/\s+/).filter(Boolean);
  if(!words.length) return I.filter(x=> x.g==='Pages');
  const out = [];
  I.forEach(x=>{
    if(!words.every(w=> x.hay.includes(w))) return;
    const t = x.t.toLowerCase(); let sc = 0;
    words.forEach(w=>{ if(t.startsWith(w)) sc += 6; else if(new RegExp('\\b' + w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).test(t)) sc += 4; else if(t.includes(w)) sc += 2; else sc += .5; });
    if(x.g==='Pages') sc += 1;
    out.push([sc, x]);
  });
  return out.sort((a,b)=> b[0]-a[0]).slice(0, 40).map(x=>x[1]);
}
export function sxMark(t, q){
  const w = q.trim().split(/\s+/).filter(Boolean)[0]; if(!w) return esc(t);
  const i = t.toLowerCase().indexOf(w.toLowerCase()); if(i<0) return esc(t);
  return esc(t.slice(0,i)) + '<mark>' + esc(t.slice(i, i+w.length)) + '</mark>' + esc(t.slice(i+w.length));
}
export function sxRender(){
  const list = $('#sx-list'); if(!list) return;
  sx.items = sxSearch(sx.q);
  if(!sx.items.length){ list.innerHTML = `<p class="sx-empty">Nothing matches "${esc(sx.q)}". Try a topic like loops, cache or binary search.</p>`; return; }
  let g = '', h = '';
  sx.items.forEach((x, i)=>{
    if(x.g!==g){ g = x.g; h += `<div class="sx-g" role="presentation">${esc(g)}</div>`; }
    h += `<button type="button" class="sx-it" role="option" id="sx-o${i}" data-i="${i}" aria-selected="${i===sx.sel}"><span><span class="sx-t">${sxMark(x.t, sx.q)}</span><span class="sx-s">${esc(x.s||'')}</span></span>${x.k ? `<span class="sx-k">${esc(x.k)}</span>` : ''}</button>`;
  });
  list.innerHTML = h;
  list.querySelectorAll('.sx-it').forEach(b=>{ b.onclick = ()=> sxGo(+b.dataset.i); b.onmousemove = ()=>{ if(sx.sel!==+b.dataset.i){ sx.sel = +b.dataset.i; sxSel(); } }; });
  $('#sx-q').setAttribute('aria-activedescendant', 'sx-o' + sx.sel);
}
export function sxSel(){ document.querySelectorAll('#sx-list .sx-it').forEach(b=> b.setAttribute('aria-selected', +b.dataset.i===sx.sel)); const el = $('#sx-o'+sx.sel); if(el) el.scrollIntoView({block:'nearest'}); $('#sx-q').setAttribute('aria-activedescendant', 'sx-o' + sx.sel); }
export function sxGo(i){ const x = sx.items[i]; if(!x) return; sxClose(false); x.go(); }
/* each page adds its own entries (PAGES[...].search) once its bundle is here: opening search fetches the bundles not
   loaded yet in the background, and the results grow as they arrive */
export function sxMore(){
  if(!LR_BUNDLES) return;
  Object.entries(LR_BUNDLES).filter(([b, M])=> M.pages.length && !lrHas(b)).forEach(([b])=> lrNeed(b).then(()=>{ sx.index = null; if(sx.open) sxRender(); }, ()=>{}));
}
export function sxOpen(){
  if(sx.open) return; sx.open = true; sx.q = ''; sx.sel = 0; sx.ret = document.activeElement;
  sxMore();
  const el = document.createElement('div'); el.className = 'sx'; el.id = 'sx';
  el.innerHTML = `<div class="sx-box" role="dialog" aria-modal="true" aria-label="Search">
    <div class="sx-in"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/></svg><input id="sx-q" type="text" placeholder="Search" aria-label="Search lessons, problems and concepts" role="combobox" aria-expanded="true" aria-controls="sx-list" autocomplete="off" spellcheck="false"><kbd class="kc">Esc</kbd></div>
    <div class="sx-list" id="sx-list" role="listbox" aria-label="Results"></div>
    <div class="sx-foot"><span><kbd class="kc">↑</kbd><kbd class="kc">↓</kbd> move</span><span><kbd class="kc">Enter</kbd> open</span></div></div>`;
  document.body.appendChild(el);
  el.addEventListener('mousedown', e=>{ if(e.target===el) sxClose(); });
  const q = $('#sx-q');
  q.oninput = ()=>{ sx.q = q.value; sx.sel = 0; sxRender(); };
  q.onkeydown = e=>{
    if(e.key==='ArrowDown'){ e.preventDefault(); sx.sel = Math.min(sx.items.length-1, sx.sel+1); sxSel(); }
    else if(e.key==='ArrowUp'){ e.preventDefault(); sx.sel = Math.max(0, sx.sel-1); sxSel(); }
    else if(e.key==='Enter'){ e.preventDefault(); sxGo(sx.sel); }
    else if(e.key==='Escape'){ e.preventDefault(); sxClose(); }
    else if(e.key==='Tab'){ e.preventDefault(); }
  };
  sxRender(); q.focus();
}
export function sxClose(restore=true){ const el = $('#sx'); if(el) el.remove(); sx.open = false; if(restore && sx.ret && sx.ret.focus) sx.ret.focus(); }
$('#search-btn').onclick = sxOpen;
document.addEventListener('keydown', e=>{
  if((e.key==='k' || e.key==='K') && (e.metaKey || e.ctrlKey)){ e.preventDefault(); sx.open ? sxClose() : sxOpen(); return; }
  if(e.key==='/' && !sx.open && mode!=='auth' && !(e.target.closest && e.target.closest('input, textarea, [contenteditable]'))){ e.preventDefault(); sxOpen(); }
});
