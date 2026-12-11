/* 00-core.js: Shared helpers: storage with an in-memory fallback, DOM shortcuts, escaping. */
export const RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
export const mem = {};
export const store = {
  get(k){ try{ const v = localStorage.getItem(k); if(v!==null) return v; }catch(e){} return k in mem ? mem[k] : null; },
  set(k,v){ mem[k] = v; try{ localStorage.setItem(k,v); }catch(e){} }
};
/* where the student last learned something, so the home page can offer to continue there: {k, id, t} */
export const lrMark = (k, id)=> store.set('lr.last', JSON.stringify({k, id, t: Date.now()}));
export const $ = s => document.querySelector(s);
/* Page events (Phase 2, B3). A file that needs to act when another file's page draws listens here instead of replacing
   that file's function (cross-file reassignment broke once the code was split into bundles, and hid the call order).
     'mode:leave' (to, from)  before setMode switches pages     'mode' (m)       after the new page is drawn
     'render:course' / 'render:practice' / 'render:design'      after that page redraws
     'sd:open' (id)          after a System Design lesson opens  'i150:problem'   after an Important 150 problem draws
     'morph' (el)            after dsMorph swaps a picture
   Listeners run in the order they were added, which is file order. tools/check_modules.cjs keeps the rule. */
export const LR_ON = {};
export function lrOn(ev, fn){ (LR_ON[ev] = LR_ON[ev] || []).push(fn); }
export function lrEmit(ev, ...a){ (LR_ON[ev] || []).forEach(f=> f(...a)); }
/* text into HTML, in element content or in an attribute quoted with " or ' (LR-SEC-006: the apostrophe too) */
export const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* A chapter's number on a ring that fills with the learner's progress, in the subject's colour (--subj): DSA, SQL,
   NoSQL, ML, LLM chapter lists and the Python/Java course cards. Owner ask (Phase 2): every module richer and easier
   to read at a glance. `cls` is the list's own class (ds-mn, co-ch-n). */
export function lrRing(cls, label, done, total){
  const p = total ? Math.min(1, done / total) : 0;
  return `<span class="${cls} lr-ring tnum${total && done >= total ? ' full' : ''}" style="--p:${p.toFixed(3)}"${total ? ` title="${done} of ${total} done"` : ''}>${esc(label)}</span>`;
}
/* LR2-EDU-007: material beyond what a first lesson needs sits behind a closed, clearly marked "Advanced" disclosure.
   title and body are HTML the caller has already escaped. */
export const lrAdv = (title, body)=> `<details class="lr-adv"><summary><span class="lr-adv-tag">Advanced</span> ${title}</summary><div class="lr-adv-b">${body}</div></details>`;
