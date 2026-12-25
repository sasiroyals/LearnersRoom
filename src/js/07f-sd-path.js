/* 07f-sd-path.js: the bar under the header (#area-bar). In System Design, AI System Design and AI and ML it shows the
   steps of the subject in order, marks the one on screen, says how far the learner is, and carries the Playground button
   at its right end. A step is a real address. Inside a lesson, a course or a challenge the bar steps aside: those have a
   bar of their own. The shell draws it, from what it knows before any track loads (LR_META). */
import { LR_META } from './gen/meta.js';
import { $, esc, lrOn, store } from './00-core.js';
import { chP } from './07d-meta.js';
import { lrGo, routeNow } from './16-router.js';
/* a lesson is done once every chapter was watched to its end (12-design.js sdWatched writes the record) */
export function sdSeen(id){ try{ const p = JSON.parse(store.get('lr.sd.p.' + id) || 'null'); return !!p && p.n > 0 && p.c.length >= p.n; }catch(e){ return false; } }
export const sdTally = ids=> [ids.filter(sdSeen).length, ids.length];
const D = LR_META.sd.deck, course = id=> (LR_META.tracks[id] || [[0, 'lessons']])[0];
/* n(): [done, all] of the step, counted when the bar is drawn */
export const SD_PATHS = {
  sd:{name:'System Design', play:'#/build', steps:[
    {k:'concepts', t:'Learn the parts', go:'#/system-design/concepts', unit:'concepts', n:()=> sdTally(D.sd[0])},
    {k:'evo', id:'sd-evo', t:'Grow one system', go:'#/system-design/evolution', unit:'steps', n:()=>{ const k = +(store.get('lr.sd.evo') || 0); return [k ? k + 1 : 0, LR_META.sd.evo]; }},
    {k:'problems', t:'Design products', go:'#/system-design/problems', unit:'problems', n:()=> sdTally(D.sd[1])},
    {k:'build', id:'sd-build', t:'Build and defend', go:'#/build/challenges', unit:'challenges', n:()=>{ const L = Object.keys(LR_META.titles.build); return [L.filter(id=> chP(id).solved).length, L.length]; }},
  ]},
  ai:{name:'AI System Design', play:'#/build/ai', back:['#/ai', 'AI and ML'], steps:[
    {k:'concepts', t:'Learn the parts', go:'#/ai-system-design/concepts', unit:'concepts', n:()=> sdTally(D.ai[0])},
    {k:'problems', t:'Design AI products', go:'#/ai-system-design/problems', unit:'problems', n:()=> sdTally(D.ai[1])},
  ]},
  hub:{name:'AI and ML', steps:[
    {k:'ml', t:'Machine Learning', go:'#/learnml', unit:'lessons', n:()=> [0, course('ml-course')[0]]},
    {k:'llm', t:'How LLMs Work', go:'#/llms', unit:'lessons', n:()=> [0, course('llm-how')[0]]},
    {k:'aisd', t:'AI System Design', go:'#/ai-system-design', unit:'concepts', n:()=> [0, D.ai[0].length]},
  ]},
};
/* the three playgrounds of AI and ML: [address, title, words, colour, drawing] */
export const AI_PLAYS = [
  ['#/learnml/play', 'Train a model', 'Pick a dataset and a model, then watch it learn', '#FF8A4C', '<path d="M10 33V11M10 33h24M12 29L32 14"/><circle cx="17" cy="21" r="1.6"/><circle cx="24" cy="24" r="1.6"/><circle cx="28" cy="13" r="1.6"/>'],
  ['#/llms/play', 'Look inside a language model', 'Type words and see how it picks the next one', '#A97BF5', '<rect x="9" y="17" width="8" height="10" rx="2"/><rect x="19" y="17" width="8" height="10" rx="2"/><path d="M31 18v8M35 20v4"/>'],
  ['#/build/ai', 'Build an AI system', 'GPU servers, vector stores and caches under real traffic', '#2FA8A4', '<rect x="8" y="17" width="10" height="10" rx="2"/><rect x="27" y="9" width="9" height="9" rx="2"/><rect x="27" y="26" width="9" height="9" rx="2"/><path d="M18 22h4l5-8M22 22l5 8"/>'],
];
/* which bar an address wears, and the step it is on: [path, step] ('play' is the playground), or null for no bar */
export function sdPathAt(h){
  const m = /^#\/(system-design|ai-system-design|build|ai)(?:\/([^/]+))?/.exec(h || ''); if(!m) return null;
  const [, page, sub] = m;
  if(page==='ai') return ['hub', ''];
  if(page==='build') return sub==='challenges' ? ['sd', 'build'] : sub==='ai' ? ['ai', 'play'] : sub ? null : ['sd', 'play'];
  const deck = page==='system-design' ? 'sd' : 'ai';
  return !sub || sub==='concepts' ? [deck, 'concepts'] : sub==='problems' ? [deck, 'problems'] : deck==='sd' && sub==='evolution' ? ['sd', 'evo'] : null;
}
const TICK = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
const NODES = '<svg viewBox="0 0 26 26" aria-hidden="true"><path d="M8 13L18 6.5M8 13l10 6.5"/><circle cx="6.5" cy="13" r="3"/><circle cx="19.5" cy="6" r="3"/><circle cx="19.5" cy="20" r="3"/></svg>';
export function abDraw(){
  const nav = $('#area-bar'), at = sdPathAt(routeNow()), P = at && SD_PATHS[at[0]]; if(!nav) return;
  nav.hidden = !P; document.body.classList.toggle('has-ab', !!P); sdPlaysClose();
  if(!P){ nav.innerHTML = ''; return; }
  nav.setAttribute('aria-label', `The route through ${P.name}`);
  nav.innerHTML = `${P.back ? `<button type="button" class="ab-back" data-abgo="${P.back[0]}" aria-label="Back to ${esc(P.back[1])}"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg><span>${esc(P.back[1])}</span></button>` : ''}<ol>${P.steps.map((x, i)=>{
    const [d, all] = x.n(), on = x.k===at[1], full = d > 0 && d >= all;
    return `<li><button type="button" class="ab-t${on ? ' on' : ''}${full ? ' full' : ''}"${x.id ? ` id="${x.id}"` : ''} data-abgo="${x.go}" data-step="${x.k}"${x.k==='concepts' || x.k==='problems' ? ` data-cat="${x.k}"` : ''}${on ? ' aria-current="step"' : ''}><i>${full && !on ? TICK : i + 1}</i><span><b>${esc(x.t)}</b><span class="ab-n">${d ? `${d} of ${all}` : all} ${x.unit}</span></span></button></li>`; }).join('')}</ol>
    <button type="button" class="ab-p${at[1]==='play' ? ' on' : ''}" id="ab-play" ${P.play ? `data-abgo="${P.play}"${at[1]==='play' ? ' aria-current="page"' : ''}` : 'aria-haspopup="true" aria-expanded="false" aria-controls="ab-plays"'}>${NODES}<span>Playground</span></button>`;
  const on = nav.querySelector('.ab-t.on'), ol = nav.querySelector('ol'); if(on && ol.scrollWidth > ol.clientWidth) ol.scrollLeft = on.offsetLeft - ol.offsetLeft - 12;
}
export function sdPlaysClose(back){ const m = $('#ab-plays'), b = $('#ab-play'); if(m) m.remove(); if(b && b.hasAttribute('aria-expanded')){ b.setAttribute('aria-expanded', 'false'); if(m && back) b.focus(); } }
export function sdPlaysOpen(){
  if($('#ab-plays')) return sdPlaysClose(true);
  $('#area-bar').insertAdjacentHTML('beforeend', `<div class="ab-m" id="ab-plays" role="group" aria-label="Playgrounds"><p>Pick a playground. Each one runs live in your browser.</p>${AI_PLAYS.map(([go, t, s, c, d])=>
    `<button type="button" data-abgo="${go}"><svg viewBox="0 0 44 44" aria-hidden="true" style="--k:${c}"><rect x="1" y="1" width="42" height="42" rx="10"/><g>${d}</g></svg><span><b>${esc(t)}</b><small>${esc(s)}</small></span><em>Open</em></button>`).join('')}</div>`);
  $('#ab-play').setAttribute('aria-expanded', 'true'); $('#ab-plays button').focus();
}
document.addEventListener('click', e=>{
  const b = e.target.closest && e.target.closest('[data-abgo]');
  if(b){ if(b.getAttribute('aria-current')) return; lrGo(b.dataset.abgo); window.scrollTo(0, 0); return; }
  if(e.target.closest && e.target.closest('#ab-play')) return sdPlaysOpen();
  if(!(e.target.closest && e.target.closest('#ab-plays'))) sdPlaysClose();
});
document.addEventListener('keydown', e=>{ if(e.key==='Escape' && $('#ab-plays')){ e.stopPropagation(); sdPlaysClose(true); } }, true);
lrOn('route', abDraw);
