/* 07b-access.js: which content is free and which is premium, in one place.

   The pricing the owner chose (2026-12-05): Python and Java are free. DSA and System Design are premium (one
   purchase, $19.99), with free previews: the DSA Foundations module, the first four Easy Important 150 problems, the
   first four System Design concepts and the URL shortener problem. Interview questions follow the topic they test.

   Locks are real only on the server: a premium lesson's text, solutions and simulations are in p/ (build.py
   PREMIUM_DIR), which CloudFront sends only with the Full Access cookie the API gives a paying account. What this file
   decides is what the page offers: lists show premium items with a lock, and Tony and search never quote them
   (lrCanSee). Modules added through the learning catalog say their tier with `tier:'free'|'premium'` on their
   lrTrack() entry or per knowledge item. */
import { LR_META } from './gen/meta.js';
import { lrPremiumOpened, lrSetPremiumGate, lrSetLockedView } from './00c-loader.js';
/* Locks are ON only where the account settings say so: /config/accounts.json with "premium": "on", which the AWS
   deploy publishes once the hosting stack serves p/ (premium bundles) only with the Full Access cookie
   (production readiness, LR-SEC-004). Until then every learner can open everything, as before. lrSetAccess is called
   by 10-auth.js with what the server says: locks on or off, and whether this account has Full Access and holds a
   fresh premium pass (the signed cookie for p/). */
let lrLocks = false, lrFull = false, lrCloud = false, lrBuy = null;
export const lrLocksOn = ()=> lrLocks || lrPreviewLocks;
/* cloud: a Google account is signed in (a profile on this device cannot buy); buy: starts the checkout, or null while
   there is none (then no button offers it: no dead buttons) */
export function lrSetAccess({locks, full, cloud, buy}){
  const was = lrGateOpen();
  if(locks!==undefined) lrLocks = !!locks;
  if(full!==undefined) lrFull = !!full;
  if(cloud!==undefined) lrCloud = !!cloud;
  if(buy!==undefined) lrBuy = typeof buy==='function' ? buy : null;
  if(!was && lrGateOpen()) lrPremiumOpened();
  lrMarkLocks();
  document.dispatchEvent(new CustomEvent('lr-access'));
}
/* premium bundles may be fetched: nothing is locked, or this account has Full Access (and its pass) */
const lrGateOpen = ()=> !lrLocksOn() || lrFull;
lrSetPremiumGate(lrGateOpen);
/* a preview switch: turns the locks on in this tab only, so the free experience (and Tony's limits in it) can be
   checked before purchases exist. It can only hide more, never unlock anything. */
export let lrPreviewLocks = false;
export function lrTierOf(kind, id){
  if(kind==='lesson' || kind==='problem') return 'free';                       /* Python and Java courses */
  /* the free lists come from LR_META (build.py works them out from the content), so this answers before a track loads:
     DSA Foundations lessons (and dyn-array and merge-sort, which Phase 3 moved out of it), the first four Easy Important 150 problems, concepts and AI SD items marked `free = true`
     in their catalogs (by id, so reordering cannot change it) and the URL shortener. build.py premium_item() applies
     the same rules to decide which lesson bundles go to p/. */
  if(kind==='dsa' || kind==='i150' || kind==='sd') return LR_META.free[kind].includes(id) ? 'free' : 'premium';
  if(kind==='build') return id==='url-shortener' ? 'free' : 'premium';         /* the playground challenge of the same problem */
  /* interview questions follow their topic: dq- DSA, sq- System Design and aiq- AI System Design are premium (their
     answers are in the iq-prem bundle, build.py iq_split); Python, Java, SQL, NoSQL, ML and LLM questions are free */
  if(kind==='iq'){ const t = String(id).split('-')[0]; return t==='dq' || t==='sq' || t==='aiq' ? 'premium' : 'free'; }
  return 'free';
}
/* does this learner have Full Access? Only the server can say yes (GET /v1/me, from the purchase record) */
export function lrHasFullAccess(){ return lrFull; }
export function lrCanSee(kind, id, tier){
  if(!lrLocksOn()) return true;
  return (tier || lrTierOf(kind, id))==='free' || lrHasFullAccess();
}
window.LR_ACCESS = { tierOf: lrTierOf, canSee: lrCanSee, previewLocks(on){ lrPreviewLocks = !!on; lrMarkLocks(); document.dispatchEvent(new CustomEvent('lr-access')); }, get locks(){ return lrLocksOn(); }, get full(){ return lrFull; } };

/* ---------- what a learner without Full Access sees ----------
   Lists keep every item (premium ones with a small lock after the title), so the whole course stays visible. Opening
   one gives this note in place of the "did not load" one (00c-loader.js lrWith): the server refused the lesson, so
   saying so is the truth. It uses the .lr-retry box the page already has. */
const LOCK_ICON = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
export const lrLockIcon = ()=> LOCK_ICON;
export function lrLockedShow(again){
  const old = document.getElementById('lr-retry'); if(old) old.remove();
  const d = document.createElement('div');
  d.id = 'lr-retry'; d.className = 'lr-retry lr-locked'; d.setAttribute('role', 'alert');
  const act = !lrCloud ? '<a class="btn primary" href="#/login" data-a="in">Sign in with Google</a>'
    : lrBuy ? '<button type="button" class="btn primary" data-a="buy">Get Full Access</button>' : '';
  d.innerHTML = `<b>${LOCK_ICON} This lesson is part of Full Access.</b><span>${lrCloud
      ? 'Full Access opens every DSA lesson, Important 150 problem and System Design chapter: one payment of $19.99, no subscription. Your free lessons stay free.'
      : 'Full Access is bought with a Google account. Sign in, and the lessons you have bought open on every device.'}</span>${act}<button type="button" class="btn" data-a="close">Close</button>`;
  const close = ()=> d.remove();
  d.querySelector('[data-a="close"]').onclick = close;
  const inb = d.querySelector('[data-a="in"]'); if(inb) inb.onclick = close;
  const buy = d.querySelector('[data-a="buy"]'); if(buy) buy.onclick = ()=>{ close(); Promise.resolve(lrBuy()).then(ok=>{ if(ok && again) again(); }, e=> console.warn(e)); };
  document.body.appendChild(d);
  d.querySelector('.btn').focus();
}
lrSetLockedView(lrLockedShow);
/* the lock after a premium item's title, in every list that offers one (by the attribute the list already uses to
   open it) */
const LOCK_ROWS = [['data-iv', 'i150'], ['data-les', 'dsa'], ['data-sd', 'sd'], ['data-ch', 'build'], ['data-iqq', 'iq']];
const LOCK_SEL = LOCK_ROWS.map(([a])=> `[${a}]`).join(',');
let lrLockObs = null, lrLockQ = 0;
function lrMarkIn(root){
  root.querySelectorAll(LOCK_SEL).forEach(el=>{
    const [a, kind] = LOCK_ROWS.find(([x])=> el.hasAttribute(x)), shut = !lrCanSee(kind, el.getAttribute(a));
    const has = el.querySelector(':scope > .lr-lock');
    if(shut && !has){ el.classList.add('lr-shut'); el.insertAdjacentHTML('beforeend', `<span class="lr-lock" title="Full Access">${LOCK_ICON}<span class="sr-only">(Full Access)</span></span>`); }
    else if(!shut && has){ el.classList.remove('lr-shut'); has.remove(); }
  });
}
function lrMarkLocks(){
  if(typeof document==='undefined' || !document.body) return;
  if(lrLocksOn() && !lrFull){
    if(!lrLockObs){ lrLockObs = new MutationObserver(()=>{ if(!lrLockQ) lrLockQ = requestAnimationFrame(()=>{ lrLockQ = 0; lrMarkIn(document.body); }); }); lrLockObs.observe(document.body, {childList:true, subtree:true}); }
  } else if(lrLockObs){ lrLockObs.disconnect(); lrLockObs = null; }
  lrMarkIn(document.body);
}
