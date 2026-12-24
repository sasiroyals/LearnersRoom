/* 07f-sd-path.js: the route through System Design, shown on top of every page it passes (the lists, the "one server to
   millions" track, the playground and its challenges), so a learner always sees where they are, what came before and what
   comes next. AI System Design has its own, shorter one. A step is a real address; counts and progress are passed in by
   the page that knows them. */
import { esc } from './00-core.js';
import { lrGo } from './16-router.js';
export const SD_PATHS = {
  sd:[
    {k:'concepts', t:'Learn the parts', s:'One idea at a time, in order', go:'#/system-design/concepts', cat:'concepts', unit:'concepts'},
    {k:'evo', id:'sd-evo', t:'Grow one system', s:'From one server to millions of users', go:'#/system-design/evolution', unit:'steps'},
    {k:'problems', t:'Design whole products', s:'Interview problems, worked in ten steps', go:'#/system-design/problems', cat:'problems', unit:'problems'},
    {k:'build', id:'sd-build', t:'Build and defend it', s:'Your own design, under real traffic', go:'#/build/challenges', unit:'challenges'},
  ],
  ai:[
    {k:'concepts', t:'Learn the parts', s:'From one model call to a GPU fleet', go:'#/ai-system-design/concepts', cat:'concepts', unit:'concepts'},
    {k:'problems', t:'Design AI products', s:'Interview problems, worked in ten steps', go:'#/ai-system-design/problems', cat:'problems', unit:'problems'},
    {k:'build', id:'sd-build', t:'Build and run it', s:'GPU servers, vector stores and caches', go:'#/build', unit:''},
  ]};
/* n: {step: [done, all]} for the steps whose numbers this page knows */
export function sdPath(deck, here, n = {}){
  const P = SD_PATHS[deck] || SD_PATHS.sd;
  return `<nav class="sd-path${here==="evo" || here==="build" ? " slim" : ""}" aria-label="The route through ${deck==='ai' ? 'AI System Design' : 'System Design'}"><ol style="--n:${P.length}">${P.map((x, i)=>{ const c = n[x.k], full = c && c[0] >= c[1];
    return `<li class="${x.k===here ? 'on' : ''}${full ? ' full' : ''}"><button type="button"${x.id && (here==='concepts' || here==='problems') ? ` id="${x.id}"` : ''}${x.cat ? ` data-cat="${x.cat}"` : ''} data-sdgo="${x.go}"${x.k===here ? ' aria-current="step"' : ''}><span class="sd-path-n">${full ? '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' : i + 1}</span><b>${esc(x.t)}</b><span class="sd-path-s">${esc(x.s)}</span>${c ? `<span class="sd-path-c tnum">${c[0] ? `${c[0]} of ${c[1]} done` : `${c[1]} ${x.unit}`}</span>` : ''}</button></li>`; }).join('')}</ol></nav>`;
}
document.addEventListener('click', e=>{ const b = e.target.closest && e.target.closest('[data-sdgo]'); if(!b || b.getAttribute('aria-current')) return; lrGo(b.dataset.sdgo); window.scrollTo(0, 0); });
