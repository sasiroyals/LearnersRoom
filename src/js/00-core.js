/* 00-core.js: Shared helpers: storage with an in-memory fallback, DOM shortcuts, escaping. */
"use strict";
const RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
const mem = {};
const store = {
  get(k){ try{ const v = localStorage.getItem(k); if(v!==null) return v; }catch(e){} return k in mem ? mem[k] : null; },
  set(k,v){ mem[k] = v; try{ localStorage.setItem(k,v); }catch(e){} }
};
/* where the student last learned something, so the home page can offer to continue there: {k, id, t} */
const lrMark = (k, id)=> store.set('lr.last', JSON.stringify({k, id, t: Date.now()}));
const $ = s => document.querySelector(s);
/* Page events (Phase 2, B3). A file that needs to act when another file's page draws listens here instead of replacing
   that file's function (cross-file reassignment broke once the code was split into bundles, and hid the call order).
     'mode:leave' (to, from)  before setMode switches pages     'mode' (m)       after the new page is drawn
     'render:course' / 'render:practice' / 'render:design'      after that page redraws
     'sd:open' (id)          after a System Design lesson opens  'i150:problem'   after an Important 150 problem draws
     'morph' (el)            after dsMorph swaps a picture
   Listeners run in the order they were added, which is file order. tools/check_modules.cjs keeps the rule. */
const LR_ON = {};
function lrOn(ev, fn){ (LR_ON[ev] = LR_ON[ev] || []).push(fn); }
function lrEmit(ev, ...a){ (LR_ON[ev] || []).forEach(f=> f(...a)); }
/* text into HTML, in element content or in an attribute quoted with " or ' (LR-SEC-006: the apostrophe too) */
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
