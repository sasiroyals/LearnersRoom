/* 39-db-fx.js: the motion layer for the SQL and NoSQL simulations.

   dbMorph(el, html, ms) draws the next step the way dsMorph (27-dsa.js) does, gliding every piece that carries a
   data-k, then adds what makes the data feel like it is travelling:
   - a piece that moves to a different table or machine lifts off (an ember glow and a small swell) and leaves a
     short streak behind it, so the eye follows the row from where it was to where it landed,
   - a piece that leaves the picture does not vanish: a copy of it falls away and fades where it was,
   - a row a test rejects (.fail.cur) shakes; a row that lands in a result (.new) flashes on arrival,
   - the arrow between two tables acts as a gate: it lights green with a tick when a row passed through it this
     step, red with a cross when the row being tested was turned away,
   - a piece that appears for the first time drops in from above, glowing, with a small bounce,
   - the table or machine that received something pulses once.
   Nothing here decides what happens: every piece that moves is one the step's real result put there. Under
   reduced motion the step is drawn without any of this.

   dbBump(box) makes each number inside box that changed since the last call swell once (the counters beside the
   stage), so a changing count catches the eye. */
import { dsMorph, dsReduce } from './20k-kit.js';
export function dbHome(n){
  const m = n.closest('[data-node]'); if(m && m!==n) return 'm:' + m.dataset.node;
  const t = n.closest('.sq-t'); if(t){ const h = t.querySelector('.sq-t-h span'); return 't:' + (h ? h.textContent : ''); }
  const g = n.closest('[data-home]'); return g ? 'g:' + g.dataset.home : '';
}
export function dbMorph(el, html, ms){
  if(dsReduce() || !el.firstElementChild){ dsMorph(el, html, ms); return; }
  const base = el.getBoundingClientRect();
  const before = {};
  el.querySelectorAll('[data-k]').forEach(n=>{ const r = n.getBoundingClientRect(); if(!r.width) return;
    before[n.dataset.k] = {r, home:dbHome(n), html:n.outerHTML, cls:n.className, w:r.width, h:r.height}; });
  if(getComputedStyle(el).position==='static') el.style.position = 'relative';
  dsMorph(el, html, ms);
  ms = ms || 620;
  const now = el.getBoundingClientRect(), sx = el.scrollLeft, sy = el.scrollTop;
  const seen = new Set(), landed = new Set();
  let moved = 0;
  el.querySelectorAll('[data-k]').forEach(n=>{
    const k = n.dataset.k, was = before[k]; seen.add(k);
    /* a new piece of data drops in from above with a little bounce and a glow, and its table or machine pulses */
    if(!was){ if(/^m-/.test(k) || n.closest('.db-ghost')) return;
      n.animate([{transform:'translateY(-28px) scale(.85)'}, {transform:'translateY(4px) scale(1.04)', offset:.6}, {transform:'none'}], {duration:ms, easing:'ease-out', composite:'add'});
      n.animate([{boxShadow:'0 0 0 2px var(--ref)'}, {boxShadow:'0 0 0 2px var(--ref)', offset:.6}, {boxShadow:'0 0 0 0 transparent'}], {duration:ms + 500, easing:'ease-out'});
      landed.add(n.parentElement && n.parentElement.closest('[data-node], .sq-t, [data-k]'));
      return; }
    const home = dbHome(n);
    if(was.home && home && was.home!==home){
      moved++; landed.add(n.closest('[data-node], .sq-t'));
      n.animate([{boxShadow:'0 0 0 0 transparent', zIndex:5}, {boxShadow:'0 10px 26px -6px rgba(0,0,0,.45), 0 0 0 2px var(--ref)', zIndex:5, offset:.35}, {boxShadow:'0 0 0 0 transparent', zIndex:5}], {duration:ms + 200, easing:'ease-out'});
      n.animate([{transform:'scale(1)'}, {transform:'scale(1.07)', offset:.4}, {transform:'scale(1)'}], {duration:ms, easing:'ease-out', composite:'add'});
      /* where it lands: its layout box, not its rectangle on screen, which the glide has just moved back to the start */
      let x = n.offsetWidth/2, y = n.offsetHeight/2, e = n;
      while(e && e!==el){ x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; }
      if(e===el) dbStreak(el, [was.r.left + was.r.width/2 - now.left + sx, was.r.top + was.r.height/2 - now.top + sy], [x, y], ms);
    }
    if(/\bfail\b/.test(n.className) && /\bcur\b/.test(n.className)) n.animate([{transform:'translateX(0)'}, {transform:'translateX(-7px)'}, {transform:'translateX(6px)'}, {transform:'translateX(-4px)'}, {transform:'translateX(2px)'}, {transform:'translateX(0)'}], {duration:460, delay:120, composite:'add'});
    if(/\bnew\b/.test(n.className) && !/\bnew\b/.test(was.cls)) n.animate([{filter:'brightness(1.6)'}, {filter:'none'}], {duration:700, delay:ms*.7, easing:'ease-out'});
  });
  /* pieces that left the picture fall away where they were, unless the step merged them into something new
     (the picture marks that with data-nofall, as when $group turns piles into one document each) */
  const merged = !!el.querySelector('[data-nofall]');
  Object.entries(before).forEach(([k, was])=>{
    if(merged || seen.has(k) || /^m-/.test(k)) return;
    const g = document.createElement('div'); g.className = 'db-ghost'; g.setAttribute('aria-hidden', 'true');
    g.innerHTML = was.html; const inner = g.firstElementChild; if(!inner) return;
    inner.removeAttribute('data-k');
    Object.assign(g.style, {left:(was.r.left - now.left + sx) + 'px', top:(was.r.top - now.top + sy) + 'px', width:was.w + 'px', height:was.h + 'px'});
    if(/sq-t-r/.test(was.cls)){ inner.style.gridTemplateColumns = getComputedStyle(el.querySelector('.sq-t-g') || el).gridTemplateColumns; }
    el.appendChild(g);
    const a = g.animate([{transform:'none', opacity:1}, {transform:'translateY(34px) rotate(-3deg)', opacity:0}], {duration:700, easing:'cubic-bezier(.5,0,.75,0)', fill:'forwards'});
    a.onfinish = ()=> g.remove();
  });
  /* gates: the arrow next to a result lights up when a row went through it, or was turned away */
  const failing = el.querySelector('.fail.cur, .st-bad.cur');
  const passed = moved > 0 || el.querySelector('.res .new');
  if(passed || failing) el.querySelectorAll('.sq-arw').forEach(a=>{
    const ok = !failing; a.classList.remove('db-pass', 'db-stop'); void a.offsetWidth; a.classList.add(ok ? 'db-pass' : 'db-stop');
    const s = document.createElement('i'); s.className = 'db-stamp ' + (ok ? 'ok' : 'no'); s.setAttribute('aria-hidden', 'true');
    s.innerHTML = ok ? '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    a.appendChild(s); s.animate([{transform:'translate(-50%,-50%) scale(.3)', opacity:0}, {transform:'translate(-50%,-50%) scale(1.15)', opacity:1, offset:.35}, {transform:'translate(-50%,-90%) scale(1)', opacity:0}], {duration:900, delay:ms*.35, easing:'ease-out', fill:'both'}).onfinish = ()=> s.remove();
  });
  landed.forEach(box=>{ if(box) box.animate([{boxShadow:'0 0 0 0 var(--ref-soft)'}, {boxShadow:'0 0 0 8px var(--ref-soft)', offset:.5}, {boxShadow:'0 0 0 0 transparent'}], {duration:620, delay:ms*.75, easing:'ease-out'}); });
}
/* a short ember streak along the way a piece travelled */
export function dbStreak(el, a, b, ms){
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy); if(len < 60) return;
  const s = document.createElement('i'); s.className = 'db-streak'; s.setAttribute('aria-hidden', 'true');
  Object.assign(s.style, {left:a[0] + 'px', top:a[1] + 'px', width:len + 'px', transform:`rotate(${Math.atan2(dy, dx)}rad)`});
  el.appendChild(s);
  s.animate([{clipPath:'inset(0 100% 0 0)', opacity:.9}, {clipPath:'inset(0 0 0 0)', opacity:.9, offset:.55}, {clipPath:'inset(0 0 0 100%)', opacity:0}], {duration:ms + 260, easing:'ease-out', fill:'forwards'}).onfinish = ()=> s.remove();
}
export function dbBump(box){
  if(!box || dsReduce()) return;
  box.querySelectorAll('dd').forEach((d, i)=>{
    const key = d.dataset.c || d.previousElementSibling && d.previousElementSibling.textContent || String(i);
    const v = d.textContent; box._db = box._db || {};
    if(box._db[key]!==undefined && box._db[key]!==v) d.animate([{transform:'scale(1)', color:'inherit'}, {transform:'scale(1.3)', color:'var(--ref)', offset:.3}, {transform:'scale(1)'}], {duration:520, easing:'ease-out'});
    box._db[key] = v;
  });
}
