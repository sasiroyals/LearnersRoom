/* 07a-catalog.js: the learning catalog. One list of every subject area and the tracks inside it, so new modules
   (Databases, and later Machine Learning, LLMs and AI System Design) plug into the header, a hub page and the home
   page without editing each other's files.

   An area is a header destination. Areas that already had their own tab (Learn, DSA, System Design) keep it and are
   listed only so the catalog knows they exist. An area marked `hub` gets a header tab and a hub page (#/<area>),
   but only once at least one track has registered in it: nothing is ever shown as "coming soon".

   A module registers itself at load time:
     lrTrack({ id:'sql', area:'databases', page:'sql', title:'SQL and Relational Databases',
               blurb:'One plain sentence.', order:1, stats:()=>[[60,'concepts'],[100,'problems']], progress:()=>'3 of 60 done' })
   page    the PAGES key that opens the track (setMode(page)); that page should set tab:<area> so the header tab stays lit
   stats   real counts read from the module's own data, never typed in by hand
   progress optional: a short line of the learner's real progress, or ''
   visual, next, pct  optional: a live picture for the hub card, the next lesson's name, the share done (see lrTrackCard)
   open    optional: opens the track instead of setMode(page), for a track that lives on another module's page */
import { LR_META } from './gen/meta.js';
import { $, esc, lrOn } from './00-core.js';
import { lrNeed } from './00c-loader.js';
import { PAGES, mode, setMode } from './00d-modes.js';
import { lrGo } from './16-router.js';
export const LR_AREAS = [
  {id:'programming', title:'Programming', tab:'lesson'},
  {id:'dsa', title:'Data structures and algorithms', tab:'dsa'},
  {id:'databases', title:'Databases', tab:'databases', hub:true,
    lede:'How data is stored, found and kept safe. Each course runs live: push traffic through it, switch parts off, and watch every row and key move.'},
  {id:'system-design', title:'System Design', tab:'design'},
  /* the three AI subjects share one header tab and one hub, so the header (and the phone tab bar) does not grow by
     three tabs. A track may still register under 'ml', 'llm' or 'ai-sd': `under` files it in the AI hub */
  {id:'ai', title:'AI and Machine Learning', tab:'ai', hub:true,
    lede:'How machines learn, how language models work and how AI systems are built. Every course runs for real in your browser: change the data and watch the model change.'},
  {id:'ml', title:'Machine Learning', tab:'ai', under:'ai'},
  {id:'llm', title:'LLMs and AI Engineering', tab:'ai', under:'ai'},
  {id:'ai-sd', title:'AI System Design', tab:'ai', under:'ai'},
];
export const LR_AREA = Object.fromEntries(LR_AREAS.map(a=>[a.id, a]));
export const CATALOG = [];
export function lrTrack(t){
  /* a track the shell already lists (LR_TRACKS below) gets its live parts when its bundle arrives */
  const known = CATALOG.find(x=> x.id===t.id);
  if(known && known.bundle && !known.live){ Object.assign(known, t, {live:true}); lrAreaTabs(); return known; }
  if(!LR_AREA[t.area]) throw new Error(`lrTrack ${t.id}: unknown area ${t.area}`);
  if(known) throw new Error(`lrTrack ${t.id}: registered twice`);
  if(LR_AREA[t.area].under) t.area = LR_AREA[t.area].under;
  CATALOG.push(t); CATALOG.sort((a, b)=> (a.order||0) - (b.order||0));
  lrAreaTabs();
  return t;
}
export function lrTracks(area){ return CATALOG.filter(t=> t.area===area); }
/* which area a page belongs to: a hub itself, or a page whose PAGES entry names an area tab */
export function lrAreaOf(m){
  if(LR_AREA[m] && LR_AREA[m].hub) return m;
  const own = PAGES[m] && PAGES[m].area && PAGES[m].area(); if(own) return own;   /* AI System Design shares the System Design page */
  const tab = PAGES[m] && PAGES[m].tab || m;
  const a = LR_AREAS.find(x=> x.tab===tab) || LR_AREA[tab];
  return a ? a.under || a.id : '';
}
/* a hub area's header tab shows only once it has a track */
export function lrAreaTabs(){
  document.querySelectorAll('.modes .tab[data-area]').forEach(b=>{ b.hidden = !lrTracks(b.dataset.area).length; });
}
/* the standard back button from a track to its area's hub, for a track page's .lr-subbar */
export function lrAreaBack(area){
  if(LR_AREA[area] && LR_AREA[area].under) area = LR_AREA[area].under;
  const a = LR_AREA[area];
  return `<button type="button" class="lr-back" data-lr-hub="${esc(area)}"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>${esc(a.title)}</button>`;
}
document.addEventListener('click', e=>{
  const b = e.target.closest && e.target.closest('[data-lr-hub]'); if(!b) return;
  setMode(b.dataset.lrHub); window.scrollTo(0, 0);
});
export function lrTrackRow(t, i){
  const stats = (t.stats ? t.stats() : []).map(([n, w])=> `${n} ${w}`).join(' · ');
  const p = t.progress ? t.progress() : '';
  return `<li><button type="button" class="h-track" data-lr-track="${esc(t.id)}">
      <span class="h-track-n">${String(i + 1).padStart(2, '0')}</span>
      <span class="h-track-t">${esc(t.title)}</span>
      <span class="h-track-s">${esc(t.blurb)}</span>
      <span class="h-track-m">${esc(stats)}${p ? `<span class="h-track-p">${esc(p)}</span>` : ''}</span>
      <svg class="ico h-track-go" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
    </button></li>`;
}
/* a hub card: the track's live picture, then its title, real counts, the learner's progress and where to go next.
   visual(el) draws the picture; next() names the lesson to open next ('' when there is none); pct() is 0..1 done */
export function lrTrackCard(t){
  const stats = t.stats ? t.stats() : [], p = t.progress ? t.progress() : '', nx = t.next ? t.next() : '', pct = t.pct ? t.pct() : 0;
  const wait = t.bundle && !t.live;   /* its live picture is still on the way */
  return `<article class="lr-card" data-lr-card="${esc(t.id)}">${t.visual || wait ? `<div class="lr-card-v${wait ? ' wait' : ''}" data-lr-vis="${esc(t.id)}"></div>` : ''}
    <button type="button" class="lr-card-b" data-lr-track="${esc(t.id)}"><b class="lr-card-t">${esc(t.title)}</b><span class="lr-card-s">${esc(t.blurb)}</span>
      <span class="lr-card-n">${stats.map(([n, w])=> `<span><b class="tnum">${esc(n)}</b> ${esc(w)}</span>`).join('')}</span>
      <span class="lr-card-bar" aria-hidden="true"><i style="width:${Math.round(100*pct)}%"></i></span>
      <span class="lr-card-f">${p ? `<span class="lr-card-p">${esc(p)}</span>` : '<span></span>'}<span class="lr-card-go">${esc(nx || 'Open')}<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span></span></button></article>`;
}
/* The catalog's tracks, listed here so Home, the header tabs and search know them before their bundles load. Each
   bundle's own lrTrack({id, stats, progress, pct, next, visual, open, kb}) adds the live parts when it arrives. Counts
   come from LR_META.tracks (build.py reads the same content the track's own stats() counts). */
export const LR_TRACKS = [
  {id:'sql', bundle:'sql', area:'databases', page:'sql', order:1, title:'SQL and Relational Databases',
    blurb:'Real PostgreSQL in your browser: write queries, then watch rows join, indexes get searched and transactions keep out of each other\'s way.'},
  {id:'nosql', bundle:'nosql', area:'databases', page:'nosql', order:2, title:'NoSQL and Distributed Databases',
    blurb:'Documents, key-value, wide-column, graph and vector stores, and what happens when data lives on many machines.'},
  {id:'ml-course', bundle:'ml', area:'ml', page:'learnml', order:1, title:'Machine Learning',
    blurb:'The maths you need, then models that learn: every lesson trains or calculates for real in your browser.'},
  {id:'llm-how', bundle:'llm', area:'llm', page:'llms', order:1, title:'How LLMs Work',
    blurb:'Tokens, embeddings, attention and next-word prediction, computed live on a tiny transformer you can open up.'},
  {id:'ai-sd', bundle:'sd', area:'ai-sd', page:'design', order:1, title:'AI System Design',
    blurb:'How AI products run at scale: model calls, GPU servers, batching, retrieval, caching and cost, with live traffic you control.',
    open:()=> lrGo('#/ai-system-design')},
];
LR_TRACKS.forEach(t=>{ const S = LR_META.tracks[t.id]; if(S && S[0][0]) lrTrack(Object.assign({stats:()=> S}, t)); });
export function lrOpenTrack(id){
  const t = CATALOG.find(x=> x.id===id); if(!t) return;
  if(t.open) t.open(); else setMode(t.page);
  window.scrollTo(0, 0);
}
export function lrRenderHub(area){
  const a = LR_AREA[area], box = $('#hub');
  const tracks = lrTracks(area);
  if(!tracks.length){ setTimeout(()=> setMode('home')); return; }
  /* The page is drawn at once from what the shell knows (title, words, counts), so every course can be opened straight
     away. Each course's own file then brings its live picture, progress and next lesson into its card, one after
     another in the order shown: a slow or failed file never holds back the page or the other cards. */
  const cards = tracks.some(t=> t.visual || (t.bundle && !t.live));
  box.innerHTML = `<div class="dr-in lr-hub${cards ? ' cards' : ''}"><header class="dr-top"><p class="al-eye">Learning catalog</p><h1>${esc(a.title)}</h1>
      ${a.lede ? `<p class="al-lede">${esc(a.lede)}</p>` : ''}</header>
    ${cards ? `<div class="lr-cards">${tracks.map(lrTrackCard).join('')}</div>` : `<ol class="h-tracks">${tracks.map(lrTrackRow).join('')}</ol>`}</div>`;
  const bind = el=> el.querySelectorAll('[data-lr-track]').forEach(b=> b.onclick = ()=> lrOpenTrack(b.dataset.lrTrack));
  const look = t=>{ const v = box.querySelector(`[data-lr-vis="${t.id}"]`); if(v && t.visual) t.visual(v); };
  bind(box); if(cards) tracks.filter(t=> !t.bundle || t.live).forEach(look);
  const hub = box.firstElementChild;
  tracks.filter(t=> t.bundle && !t.live).reduce((before, t)=> before.then(()=> document.contains(hub) && mode===area ? lrNeed(t.bundle) : null).then(()=>{
    const old = document.contains(hub) && t.live && box.querySelector(`[data-lr-card="${t.id}"]`); if(!old) return;
    const held = old.contains(document.activeElement);
    old.outerHTML = lrTrackCard(t); const now = box.querySelector(`[data-lr-card="${t.id}"]`);
    bind(now); look(t); if(held) now.querySelector('.lr-card-b').focus({preventScroll:true});
  }).catch(e=>{ console.warn(e); const v = box.querySelector(`[data-lr-vis="${t.id}"]`); if(v){ v.classList.add('off'); v.textContent = 'The live picture did not load. The course still opens.'; } }), Promise.resolve());
}
/* every hub area is one PAGES entry sharing the #hub section */
LR_AREAS.filter(a=> a.hub).forEach(a=>{
  PAGES[a.id] = {
    el:'#hub', tab:a.tab,
    render(){ lrRenderHub(a.id); },
    search(add){ if(lrTracks(a.id).length) add(a.title, lrTracks(a.id).map(t=> t.title).join(', '), ()=> setMode(a.id)); },
  };
});
/* the grouped areas have no hub of their own any more: an old link such as #/llm opens the group's hub (#/ai) */
LR_AREAS.filter(a=> a.under).forEach(a=>{ PAGES[a.id] = {el:'#hub', tab:a.under, render(){ setTimeout(()=> setMode(a.under)); }}; });
/* PAGES hides every other page's element; several hubs share #hub, so keep it visible on any hub */
lrOn('mode', ()=>{ const hub = $('#hub'); if(hub) hub.hidden = !(LR_AREA[mode] && LR_AREA[mode].hub); document.body.dataset.area = lrAreaOf(mode);
  /* a page that names a grouped area ('llm') as its tab lights the group's tab ('ai') */
  const t = PAGES[mode] && PAGES[mode].tab, g = t && LR_AREA[t] && LR_AREA[t].under;
  if(g) document.querySelectorAll('.modes .tab').forEach(b=>{ b.setAttribute('aria-selected', b.dataset.mode===g); b.tabIndex = b.dataset.mode===g ? 0 : -1; });
});
/* tracks also appear on the home page's track list, after the built-in four */
export function lrHomeTracks(start){
  const all = LR_AREAS.flatMap(a=> lrTracks(a.id));
  return all.map((t, i)=> lrTrackRow(t, start + i).replace('data-lr-track', 'id="home-tr-' + esc(t.id) + '" data-lr-track'));
}
lrAreaTabs();
window.LR_CATALOG = { track: lrTrack, tracks: lrTracks, all: ()=> CATALOG.slice(), back: lrAreaBack, go: m=> setMode(m) };
