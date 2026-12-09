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
/* text into HTML, in element content or in an attribute quoted with " or ' (LR-SEC-006: the apostrophe too) */
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
