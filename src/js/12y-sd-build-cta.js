/* 12y-sd-build-cta.js: "Now build it yourself" under a System Design lesson: the Architecture Playground challenge
   that lesson leads to (LR_META.chl, worked out by build.py like 24d-challenges.js chForLesson), with the learner's own
   result. The button opens the challenge (24-build.js), fetching the playground first. */
import { LR_META } from './gen/meta.js';
import { esc, store } from './00-core.js';
import { chOpen } from './00f-late.js';
export function chSaved(id){ try{ return JSON.parse(store.get('lr.build.ch.' + id + '.p') || 'null') || {}; }catch(e){ return {}; } }
export function chLessonCta(kind, id){
  const c = LR_META.chl[kind + ':' + id]; if(!c) return '';
  const C = {id:c[0], title:c[1]}, p = chSaved(C.id);
  return `<div class="ch-cta"><div><b>${p.solved ? 'You built this one' : 'Now build it yourself'}</b><span>${esc(C.title)}: ${kind==='problem' && c[2] ? 'the same system' : kind==='problem' ? 'a system that needs the same ideas' : 'a system that needs this idea'}, from an empty canvas, with real numbers. Your design is run under traffic and failures; the answer stays hidden unless you ask for it.</span></div><button type="button" class="btn-ink" data-chgo="${C.id}">${p.solved ? 'Open it again' : 'Now build it yourself'} <svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></div>`;
}
export function chCtaBind(root){ (root || document).querySelectorAll('[data-chgo]').forEach(b=> b.onclick = ()=> chOpen(b.dataset.chgo)); }
/* LR2-UX-001: one click from the top of a design problem to its challenge, without stepping to the end first */
export function chTopBtn(kind, id){
  const c = LR_META.chl[kind + ':' + id]; if(!c) return '';
  return `<button type="button" class="ghost ws-btn" data-chgo="${esc(c[0])}" title="${esc(c[1])}: build it in the Architecture Playground from an empty canvas"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h16M6 16l4-4 3 3 5-6"/></svg><span>Build it yourself</span></button>`;
}
