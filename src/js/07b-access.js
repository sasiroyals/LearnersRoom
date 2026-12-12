/* 07b-access.js: which content is free and which is premium, in one place.

   The pricing the owner chose (2026-12-05): Python and Java are free. DSA and System Design are premium (one
   purchase), with free previews: the DSA Foundations module, the first four Easy Important 150 problems, the first
   four System Design concepts and the URL shortener problem. Interview questions follow the topic they test.

   Nothing on the site is locked yet: purchases and the server-side locks are a later phase, so LR_LOCKS_ON is false
   and every learner can open everything, exactly as the rest of the site behaves today. Tony (the AI mentor) asks
   lrCanSee() before it retrieves, quotes or links anything, so the day the locks go on (and premium content stops
   being sent to browsers that have not bought it), Tony cannot leak it either. Modules added through the learning
   catalog say their tier with `tier:'free'|'premium'` on their lrTrack() entry or per knowledge item. */
import { LR_META } from './gen/meta.js';
export const LR_LOCKS_ON = false;
/* a preview switch: turns the locks on in this tab only, so the free experience (and Tony's limits in it) can be
   checked before purchases exist. It can only hide more, never unlock anything. */
export let lrPreviewLocks = false;
export function lrTierOf(kind, id){
  if(kind==='lesson' || kind==='problem') return 'free';                       /* Python and Java courses */
  /* the free lists come from LR_META (build.py works them out from the content), so this answers before a track loads:
     DSA Foundations lessons (and dyn-array and merge-sort, which Phase 3 moved out of it), the first four Easy Important 150 problems, concepts and AI SD items marked `free = true`
     in their catalogs (by id, so reordering cannot change it) and the URL shortener */
  if(kind==='dsa' || kind==='i150' || kind==='sd') return LR_META.free[kind].includes(id) ? 'free' : 'premium';
  if(kind==='build') return id==='url-shortener' ? 'free' : 'premium';         /* the playground challenge of the same problem */
  if(kind==='iq'){ const t = String(id).split('-')[0]; return t==='pyq' || t==='jq' ? 'free' : 'premium'; }           /* pyq- Python, jq- Java, dq- DSA, sq- System Design */
  return 'free';
}
/* does this learner have Full Access? Only a real purchase record can say yes; none exists yet, so this is only asked
   while LR_LOCKS_ON is true */
export function lrHasFullAccess(){ return false; }
export function lrCanSee(kind, id, tier){
  if(!LR_LOCKS_ON && !lrPreviewLocks) return true;
  return (tier || lrTierOf(kind, id))==='free' || lrHasFullAccess();
}
window.LR_ACCESS = { tierOf: lrTierOf, canSee: lrCanSee, previewLocks(on){ lrPreviewLocks = !!on; } };
