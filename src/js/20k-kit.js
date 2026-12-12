/* 20k-kit.js: what several tracks share: the DSA lesson icons, the motion helper that morphs one picture into the next,
   tab keys, and the interview rating store each track's Interview tab writes. Bundle "kit" (build.py). */
/* On phones and small tablets the lesson stacks: the simulation first, then the guide. */
import { esc, lrEmit, store } from './00-core.js';
import { lrFitStage } from './00a-steps.js';
import { Auth } from './10-auth.js';
import { scFlyAll, scWatch } from './20k-scenes.js';
/* LR2-EDU-011: "after X, Y" under a lesson's title: what to learn first, as links (build.py turns `needs` into `after`) */
export function dsAfter(L){ const a = L && L.after || []; return a.length ? ` · after ${a.map(x=> `<a class="ds-after" href="${esc(x.h)}">${esc(x.t)}</a>`).join(', ')}` : ''; }
export function dsNarrow(){ return typeof matchMedia==='function' && matchMedia('(max-width:980px)').matches; }
export const DS_ICON = {
  back:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
  prev:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>',
  next:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
  first:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5v14M18 6l-8 6 8 6z"/></svg>',
  last:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 5v14M6 6l8 6-8 6z"/></svg>',
  close:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  play:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5v14l11-7z"/></svg>',
  pause:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>',
  full:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
  side:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M9 4.5v15"/></svg>',
  dice:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r=".8" fill="currentColor"/><circle cx="15" cy="15" r=".8" fill="currentColor"/><circle cx="15" cy="9" r=".8" fill="currentColor"/><circle cx="9" cy="15" r=".8" fill="currentColor"/></svg>',
  edit:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4"/></svg>',
  check:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  search:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/></svg>',
  learn:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="14" y="13.5" width="6.5" height="6.5" rx="1.5"/><path d="M10 7.2h4.5a2.5 2.5 0 0 1 2.5 2.5v3.8"/></svg>',
  code:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"/></svg>',
  restart:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4.5v4h4"/></svg>',
  focus:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="1.5"/><path d="M3.5 8V3.5H8M16 3.5h4.5V8M3.5 16v4.5H8M16 20.5h4.5V16"/></svg>',
  flask:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 3.5h5M10 3.5v6L4.8 18.2A1.5 1.5 0 0 0 6.1 20.5h11.8a1.5 1.5 0 0 0 1.3-2.3L14 9.5v-6M7.5 14.5h9"/></svg>',
};
export const dsReduce = ()=> window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
export const DS_EASE = 'cubic-bezier(.22,1,.36,1)';
export function dsMorph(el, html, ms){ const r = dsMorphNow(el, html, ms); lrEmit('morph', el); return r; }
export function dsMorphNow(el, html, ms){
  /* ms: how long items glide (default 620); a fast caller such as the sorting race passes a shorter time */
  ms = ms || 620;
  if(dsReduce()){ el.innerHTML = html; scWatch(el); return; }
  const old = {}, ptr = {}, val = [], first = !el.firstElementChild;
  el.querySelectorAll('[data-k]').forEach(n=>{ old[n.dataset.k] = n.getBoundingClientRect(); });
  el.querySelectorAll('.al-p i').forEach(n=>{ const k = n.textContent; if(!ptr[k]) ptr[k] = n.getBoundingClientRect(); });
  el.querySelectorAll('.al-cells').forEach((row, r)=>{ val[r] = [...row.querySelectorAll('.al-v')].map(v=> v.textContent); });
  el.innerHTML = html;
  scWatch(el);
  if(first) return;
  /* an item that moves sideways hops over its neighbours (up when it moves right, down when it moves left), so two
     values that swap visibly pass each other instead of sliding through one another */
  const glide = (n, r0, ms, hop)=>{ const r1 = n.getBoundingClientRect(), dx = r0.left - r1.left, dy = r0.top - r1.top;
    if(Math.abs(dx) < 1 && Math.abs(dy) < 1) return false;
    const h = hop && Math.abs(dx) > r1.width*.6 && Math.abs(dy) < r1.height*.5 ? Math.min(46, r1.height*.7) * (dx < 0 ? -1 : 1) : 0;
    n.animate(h ? [{transform:`translate(${dx}px, ${dy}px)`}, {transform:`translate(${dx/2}px, ${dy/2 + h}px)`, offset:.5}, {transform:'none'}]
      : [{transform:`translate(${dx}px, ${dy}px)`}, {transform:'none'}], {duration:ms, easing:h ? 'cubic-bezier(.45,0,.25,1)' : DS_EASE}); return true; };
  el.querySelectorAll('[data-k]').forEach(n=>{
    const r0 = old[n.dataset.k];
    if(r0) glide(n, r0, ms, true);
    else n.animate([{opacity:0, transform:'translateY(10px) scale(.92)'}, {opacity:1, transform:'none'}], {duration:300, easing:DS_EASE});
  });
  const seen = {};
  el.querySelectorAll('.al-p i').forEach(n=>{ const k = n.textContent; if(seen[k]) return; seen[k] = 1;
    if(ptr[k]) glide(n, ptr[k], 320); else n.animate([{opacity:0, transform:'translateY(6px)'}, {opacity:1, transform:'none'}], {duration:260, easing:DS_EASE}); });
  scFlyAll(el, old);
  el.querySelectorAll('.al-cells').forEach((row, r)=>{ const was = val[r]; if(!was) return;
    row.querySelectorAll('.al-v').forEach((v, i)=>{ if(was[i]!==undefined && was[i]!==v.textContent) v.animate([{transform:'scale(1.35)', color:'var(--ref)'}, {transform:'none'}], {duration:420, easing:DS_EASE}); }); });
}
export const dsCodeHidden = ()=> store.get('lr.dsa.code')==='hide';
export function dsTabKeys(box){
  const tabs = [...box.querySelectorAll('.ds-tab')];
  tabs.forEach((t, i)=>{ t.tabIndex = t.getAttribute('aria-selected')==='true' ? 0 : -1;
    t.onkeydown = e=>{ const d = e.key==='ArrowRight' ? 1 : e.key==='ArrowLeft' ? -1 : 0; if(!d) return; e.preventDefault(); const n = tabs[(i + d + tabs.length) % tabs.length]; n.focus(); n.click(); }; });
}
export const IQ_RATES = [['good', 'I had it'], ['part', 'Partly'], ['miss', 'Missed it']];
export const IQ_RATE = 'lr.iq.rate', IQ_ANS = 'lr.iq.ans';
export const iqJ = (k)=>{ try{ return JSON.parse(store.get(k) || '{}') || {}; }catch(e){ return {}; } };
export function iqSet(k, id, fn){ const all = iqJ(k), cur = all[id] || {}; all[id] = fn(cur) || cur; store.set(k, JSON.stringify(all)); if(typeof Auth!=='undefined' && Auth.save) Auth.save(); }
/* keyword ranking (BM25) and reciprocal rank fusion: the NoSQL vector lessons and the AI System Design retrieval lab */
export const nqWords = s => String(s).toLowerCase().match(/[a-z0-9]+/g) || [];
export function nqBm25(docs, query, k1, b){
  k1 = k1 ?? 1.2; b = b ?? .75;
  const toks = docs.map(d=> nqWords(d)), avg = toks.reduce((s, t)=> s + t.length, 0) / Math.max(1, toks.length), N = docs.length;
  const q = [...new Set(nqWords(query))];
  const df = w => toks.filter(t=> t.includes(w)).length;
  return toks.map((t, i)=>{ let s = 0; const parts = {};
    q.forEach(w=>{ const f = t.filter(x=> x===w).length; if(!f) return; const n = df(w), idf = Math.log(1 + (N - n + .5) / (n + .5)); const v = idf * f*(k1 + 1) / (f + k1*(1 - b + b*t.length/avg)); parts[w] = v; s += v; });
    return {i, s, parts}; });
}
export function nqRrf(lists, k){ k = k || 60; const sc = new Map(); lists.forEach(L=> L.forEach((id, r)=> sc.set(id, (sc.get(id) || 0) + 1/(k + r + 1)))); return [...sc.entries()].map(([id, s])=> ({id, s})).sort((a, b)=> b.s - a.s || (a.id < b.id ? -1 : 1)); }
/* LR2-EDU-008 (owner chose "Both"): lessons no longer play on open, and one guess sits in the normal path. When the
   learner moves forward from step G.j (Next or Play), the player holds and asks G.q under the picture. Skip and
   "Turn off guesses" never block; the choice is kept per learner (lr.dsa.guess, synced with lr.dsa). pick(P) gives
   {j, q, opts:[{label, ok}], why} for the player's current run, or null for none. */
export const KIT_GUESS = 'lr.dsa.guess.off';
export const kitGuessOn = ()=> store.get(KIT_GUESS)!=='1';
const kitFmt = s=> esc(String(s || '')).replace(/`([^`]+)`/g, '<code>$1</code>');
export function kitQuizGuess(Q, at){
  const x = (Q || [])[0]; if(!x || !x.opts) return null;
  return {j:at, q:x.q, why:x.why, kick:'Check yourself before you go on', opts:x.opts.map((o, i)=> ({label:o, ok:i===x.a}))};
}
export function kitGuessGate(P, host, pick){
  const go = P.go; let G = null, run = null, done = false;
  const say = ()=> host.querySelector('.ds-say');
  /* the card takes room from the picture: fit the stage again so the picture is drawn smaller, not cut (LR2-VIS-001) */
  const fit = ()=>{ const b = host.querySelector('.lr-steps'); if(b) lrFitStage(b); };
  const clear = ()=>{ const c = host.querySelector('.lr-guess'); if(c){ c.remove(); fit(); } };
  const ask = ()=>{
    clear(); const box = say(); if(!box) return false;
    const el = document.createElement('div'); el.className = 'lr-guess'; el.setAttribute('role', 'group'); el.setAttribute('aria-label', 'Guess before you look');
    el.innerHTML = `<p class="lr-guess-k"><span>${esc(G.kick || 'Guess before you look')}</span><span class="lr-guess-x"><button type="button" class="link-btn inline" data-gx="skip">Skip this one</button> · <button type="button" class="link-btn inline" data-gx="off">Turn off guesses</button></span></p><p class="lr-guess-q">${kitFmt(G.q)}</p>
      <div class="lr-guess-o">${G.opts.map((x, i)=> `<button type="button" class="btn sm" data-g="${i}">${kitFmt(x.label)}</button>`).join('')}</div>
      <p class="lr-guess-r" hidden></p>`;
    box.prepend(el); box.scrollTop = 0; fit();
    const on = ()=>{ clear(); done = true; go(P.i + 1); };
    el.querySelectorAll('[data-g]').forEach(b=> b.onclick = ()=>{
      const x = G.opts[+b.dataset.g];
      el.querySelectorAll('[data-g]').forEach(y=>{ y.disabled = true; if(G.opts[+y.dataset.g].ok) y.classList.add('ok'); });
      if(!x.ok) b.classList.add('no');
      const r = el.querySelector('.lr-guess-r'); r.hidden = false;
      r.innerHTML = `<span class="${x.ok ? 'good' : 'bad'}">${x.ok ? 'Right.' : 'Not quite.'}</span> ${kitFmt(G.why)} <button type="button" class="btn-ink sm" data-gx="go">See it happen</button>`;
      r.querySelector('[data-gx="go"]').onclick = on; r.querySelector('[data-gx="go"]').focus();
      el.querySelector('.lr-guess-x').hidden = true;
    });
    el.querySelector('[data-gx="skip"]').onclick = on;
    el.querySelector('[data-gx="off"]').onclick = ()=>{ store.set(KIT_GUESS, '1'); if(Auth && Auth.save) Auth.save(); on(); };
    return true;
  };
  P.go = (i, ...rest)=>{
    if(!done && P.run && i===P.i + 1 && kitGuessOn()){
      if(run!==P.run){ run = P.run; G = pick(P) || null; }
      if(G && P.i===G.j && P.i < P.run.steps.length - 1){ if(P.stop) P.stop(); if(P.sync) P.sync(); if(ask()) return; }
    }
    if(i!==P.i + 1 || done) clear();
    return go(i, ...rest);
  };
  P.guess = ()=> G; P.goRaw = go;   /* "See it happen" in Test yourself steps past without the guess */
  return P;
}
