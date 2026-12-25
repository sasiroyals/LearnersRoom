/* 07b-access.js: which content is free and which is premium, in one place.

   The pricing the owner chose (2026-12-24): Python and Java are free. Everything else (DSA, Important 150, System
   Design, AI System Design, SQL, NoSQL, Machine Learning, LLMs) is in Full Access, one purchase at the price in
   content/plan.json, with the first lessons, problems and interview questions of every module free (`preview` in the
   same file). build.py free_lists() works the free ids out and gives them here as LR_META.free.

   Locks are real only on the server: a premium lesson's text, solutions and simulations are in p/ (build.py
   PREMIUM_DIR), which CloudFront sends only with the Full Access cookie the API gives a paying account. What this file
   decides is what the page offers: lists show premium items with a lock, and Tony and search never quote them
   (lrCanSee). Modules added through the learning catalog say their tier with `tier:'free'|'premium'` on their
   lrTrack() entry or per knowledge item. */
import { LR_META } from './gen/meta.js';
import { PAGES, mode } from './00d-modes.js';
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
  /* the free lists come from LR_META (build.py free_lists), so this answers before a track loads; build.py
     premium_item() and prem_split() use the same lists to decide what goes to p/ */
  if(kind==='iq' && /^(pyq|jq)-/.test(id)) return 'free';                       /* Python and Java interview questions */
  if(kind==='track') return lrTrackTier(String(id).split(':'));
  if(LR_META.free[kind]) return LR_META.free[kind].includes(id) ? 'free' : 'premium';
  return 'free';
}
/* a passage of a learning-catalog module, by the ids its kb() gives: "sql:<lesson>:idea", "sql:p:<problem>",
   "ml-course:<lesson>:recap", "ml-course:ch:<challenge>:solution", "ml-course:code:<exercise>" */
function lrTrackTier([track, a, b]){
  if(track==='sql') return a==='p' ? lrTierOf('sqlp', b) : lrTierOf('sql', a);
  if(track==='ml-course') return a==='ch' || a==='code' ? lrTierOf('mlx', b) : lrTierOf('ml', a);
  return 'free';
}
/* does this learner have Full Access? Only the server can say yes (GET /v1/me, from the purchase record) */
export function lrHasFullAccess(){ return lrFull; }
/* for the pricing page: Full Access held, and whether it can be bought at all (a checkout is set up) */
export const lrAccessState = ()=> ({full:lrFull, onSale:!!lrBuy});
export function lrCanSee(kind, id, tier){
  if(!lrLocksOn()) return true;
  return (tier || lrTierOf(kind, id))==='free' || lrHasFullAccess();
}
window.LR_ACCESS = { tierOf: lrTierOf, canSee: lrCanSee, previewLocks(on){ lrPreviewLocks = !!on; lrMarkLocks(); document.dispatchEvent(new CustomEvent('lr-access')); }, get locks(){ return lrLocksOn(); }, get full(){ return lrFull; } };

/* ---------- what a learner without Full Access sees ----------
   Lists keep every item (premium ones with a small lock after the title), so the whole course stays visible. Opening
   one gives this note in place of the "did not load" one (00c-loader.js lrWith): the server refused the lesson, so
   saying so is the truth. It uses the .lr-retry box the page already has. */
/* the price as the page writes it, from content/plan.json ($29.99) */
export const lrPrice = ()=> new Intl.NumberFormat('en-US', {style:'currency', currency:LR_META.plan.currency}).format(LR_META.plan.price);
const LOCK_ICON = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
export const lrLockIcon = ()=> LOCK_ICON;
export function lrLockedShow(again){
  const old = document.getElementById('lr-retry'); if(old) old.remove();
  const d = document.createElement('div');
  d.id = 'lr-retry'; d.className = 'lr-retry lr-locked'; d.setAttribute('role', 'alert');
  const act = !lrCloud ? '<a class="btn primary" href="#/login" data-a="in">Sign in with Google</a>'
    : lrBuy ? '<button type="button" class="btn primary" data-a="buy">Get Full Access</button>' : '';
  d.innerHTML = `<b>${LOCK_ICON} This is part of Full Access.</b><span>${lrCloud
      ? `Full Access opens every lesson, problem and interview question on the site: one payment of ${lrPrice()}, no subscription. Python, Java and the first ${LR_META.plan.preview} lessons of every module stay free.`
      : 'Full Access is bought with a Google account. Sign in, and what you have bought opens on every device.'}${LR_META.legal.length ? ' <a href="#/legal/pricing" data-a="see">See what is included</a>' : ''}</span>${act}<button type="button" class="btn" data-a="close">Close</button>`;
  const close = ()=> d.remove();
  d.querySelector('[data-a="close"]').onclick = close;
  d.querySelectorAll('a').forEach(a=> a.onclick = close);
  const buy = d.querySelector('[data-a="buy"]'); if(buy) buy.onclick = ()=>{ close(); Promise.resolve(lrBuy()).then(ok=>{ if(ok && again) again(); }, e=> console.warn(e)); };
  document.body.appendChild(d);
  /* a link straight to a premium lesson has drawn nothing yet: show its module's list, not an empty page */
  const P = PAGES[mode], el = P && P.home && P.el && document.querySelector(P.el);
  if(el && !el.textContent.trim()) P.home();
  d.querySelector('.btn').focus({preventScroll:true});
}
lrSetLockedView(lrLockedShow);
/* the lock after a premium item's title, in every list that offers one (by the attribute the list already uses to
   open it) */
const LOCK_ROWS = [['data-iv', 'i150'], ['data-sd', 'sd'], ['data-iqq', 'iq'],
  ['data-les', 'dsa', {nosql:'nosql', learnml:'ml'}], ['data-ch', 'build', {learnml:'mlx'}], ['data-cx', 'mlx'],   /* the same attribute means another list on that page */
  ['data-sqles', 'sql'], ['data-sqlearn', 'sql'], ['data-sqp', 'sqlp'], ['data-sqiopen', 'iq'],
  ['data-nqilearn', 'nosql'], ['data-nqp', 'nqp'], ['data-nqiprob', 'nqp'], ['data-nqiopen', 'iq'], ['data-mliopen', 'iq'],
  ['data-lmles', 'llm'], ['data-lmples', 'llm'], ['data-lmp', 'lmp'], ['data-lmiopen', 'iq']];
const LOCK_SEL = LOCK_ROWS.map(([a])=> `[${a}]`).join(',');
/* rows laid out as a grid hold the lock inside their title, so it does not start a row of its own */
const LOCK_AT = ':scope > .t, :scope > .mlch-t, :scope > .db-tile-f';
let lrLockObs = null, lrLockQ = 0;
function lrMarkIn(root){
  root.querySelectorAll(LOCK_SEL).forEach(el=>{
    const [a, kind, on] = LOCK_ROWS.find(([x])=> el.hasAttribute(x)), page = on && Object.keys(on).find(id=> el.closest('#' + id));
    const shut = !lrCanSee(page ? on[page] : kind, el.getAttribute(a));
    const has = el.querySelector('.lr-lock');
    if(shut && !has){ el.classList.add('lr-shut'); (el.querySelector(LOCK_AT) || el).insertAdjacentHTML('beforeend', `<span class="lr-lock" title="Full Access">${LOCK_ICON}<span class="sr-only">(Full Access)</span></span>`); }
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
