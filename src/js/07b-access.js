/* 07b-access.js: which content is free and which is premium, in one place.

   The pricing the owner chose (2026-12-05): Python and Java are free. DSA and System Design are premium (one
   purchase), with free previews: the DSA Foundations module, the first four Easy Important 150 problems, the first
   four System Design concepts and the URL shortener problem. Interview questions follow the topic they test.

   Nothing on the site is locked yet: purchases and the server-side locks are a later phase, so LR_LOCKS_ON is false
   and every learner can open everything, exactly as the rest of the site behaves today. Tony (the AI mentor) asks
   lrCanSee() before it retrieves, quotes or links anything, so the day the locks go on (and premium content stops
   being sent to browsers that have not bought it), Tony cannot leak it either. Modules added through the learning
   catalog say their tier with `tier:'free'|'premium'` on their lrTrack() entry or per knowledge item. */
const LR_LOCKS_ON = false;
/* a preview switch: turns the locks on in this tab only, so the free experience (and Tony's limits in it) can be
   checked before purchases exist. It can only hide more, never unlock anything. */
let lrPreviewLocks = false;
function lrTierOf(kind, id){
  if(kind==='lesson' || kind==='problem') return 'free';                       /* Python and Java courses */
  if(kind==='dsa'){ const L = typeof DS_LES!=='undefined' && DS_LES[id]; return L && L.module==='foundations' ? 'free' : 'premium'; }
  if(kind==='i150'){
    const easy = I150.filter(p=> p.level==='Easy').slice(0, 4).map(p=> p.id);
    return easy.includes(id) ? 'free' : 'premium';
  }
  if(kind==='sd'){
    if(SD_CONCEPTS[id]) return SD_CONCEPT_CATALOG.concat(AI_CONCEPT_CATALOG).some(c=> c.id===id && c.free) ? 'free' : 'premium';   /* `free = true` in concepts/catalog.toml, by id, so reordering cannot change it */
    /* AI System Design follows the System Design rule until the owner prices it: `free = true` on its catalogs */
    return id==='url-shortener' || AI_CATALOG.some(c=> c.id===id && c.free) ? 'free' : 'premium';
  }
  if(kind==='build') return id==='url-shortener' ? 'free' : 'premium';         /* the playground challenge of the same problem */
  if(kind==='iq'){ const t = String(id).split('-')[0]; return t==='pyq' || t==='jq' ? 'free' : 'premium'; }           /* pyq- Python, jq- Java, dq- DSA, sq- System Design */
  return 'free';
}
/* does this learner have Full Access? Only a real purchase record can say yes; none exists yet, so this is only asked
   while LR_LOCKS_ON is true */
function lrHasFullAccess(){ return false; }
function lrCanSee(kind, id, tier){
  if(!LR_LOCKS_ON && !lrPreviewLocks) return true;
  return (tier || lrTierOf(kind, id))==='free' || lrHasFullAccess();
}
window.LR_ACCESS = { tierOf: lrTierOf, canSee: lrCanSee, previewLocks(on){ lrPreviewLocks = !!on; } };
