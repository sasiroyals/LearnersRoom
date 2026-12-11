/* 52-ml-1-kit.js: the Machine Learning module's simulation registry, its plot kit and the tween that makes every
   change on a stage move instead of jump.

   A simulation is data plus two functions, like the NoSQL ones:
     ML_SIMS[id] = {
       title, engine:'maths'|'stats'|'train',   what computes it, said plainly on the stage (ML_ENGINES)
       controls:[{k, type:'seg'|'range'|'select', label, opts|min|max|step, def, fmt}],
       run(p) -> {steps:[{note, why?, view, calc?:[lines of real arithmetic], metrics?:[[label, value, tone]], deep?}]}
       draw(view, p) -> the stage's HTML for one step (usually SVG built with mlPlot)
     }
   run() does the work with ML (52-ml-0-engine.js) and records one step for every moment worth seeing; draw() turns a
   step into a picture. Shapes carry data-k: when the next step draws a shape with the same key, mlTween slides its
   position, size and path there, so a line visibly tilts, a centroid glides and a bar grows. */
import { esc } from './00-core.js';
import { dsReduce } from './20k-kit.js';
export const ML_SIMS = {};
export const ML_ENGINES = {
  maths:{name:'Live maths', real:'Every number is calculated in your browser from the inputs above, the same way NumPy would (Learners Room tests these calculations against NumPy).'},
  stats:{name:'Seeded data', real:'The data is drawn by a seeded random generator, so the same seed always gives the same data. Every statistic is calculated from those exact values and tested against NumPy.'},
  train:{name:'Real training', real:'The model really trains in your browser: each step is one real update of its numbers, calculated from the data shown. Results are tested against NumPy and scikit-learn.'},
};

/* ---------- number formatting ---------- */
export function mlNum(x, d=2){ if(x==null || Number.isNaN(x)) return '—'; if(!isFinite(x)) return x > 0 ? '∞' : '−∞'; const a = Math.abs(x);
  if(a >= 1e6 || (a > 0 && a < 1e-3)) return x.toExponential(2).replace('-', '−');
  return (+x.toFixed(d)).toLocaleString('en-US', {maximumFractionDigits:d}).replace('-', '−'); }
/* "y = 1.6x − 0.42": a line written with its sign, not "+ −0.42" */
export const mlLineTxt = (w, b, d=2)=> `y = ${mlNum(w, d)}x ${b < 0 ? '−' : '+'} ${mlNum(Math.abs(b), d)}`;
export const mlPctS = (x, d=1)=> mlNum(100*x, d) + '%';
export const mlE = s => esc(String(s));

/* ---------- a plot: data units to stage units ----------
   mlPlot({W, H, x:[lo, hi], y:[lo, hi], pad:[top, right, bottom, left], xl, yl}) */
export function mlPlot(o){
  const W = o.W || 640, H = o.H || 400, [pt, pr, pb, pl] = o.pad || [18, 18, 34, 44];
  const [x0, x1] = o.x, [y0, y1] = o.y;
  const P = {W, H, x0, x1, y0, y1, l:pl, r:W - pr, t:pt, b:H - pb};
  P.X = v => pl + (v - x0)/(x1 - x0)*(W - pl - pr);
  P.Y = v => H - pb - (v - y0)/(y1 - y0)*(H - pt - pb);
  P.ix = px => x0 + (px - pl)/(W - pl - pr)*(x1 - x0);
  P.iy = py => y0 + (H - pb - py)/(H - pt - pb)*(y1 - y0);
  const f = v => +v.toFixed(2);
  P.clampY = v => Math.max(P.t - 40, Math.min(P.b + 40, v));
  /* grid lines and labelled ticks at "nice" steps */
  P.axes = (opt={})=>{
    const tick = (lo, hi, n)=>{ const raw = (hi - lo)/n, m = 10**Math.floor(Math.log10(raw)), s = [1, 2, 2.5, 5, 10].map(k=> k*m).find(k=> k >= raw); const out = []; for(let v = Math.ceil(lo/s)*s; v <= hi + 1e-9; v += s) out.push(+v.toFixed(10)); return out; };
    const xs = tick(x0, x1, opt.nx || 6), ys = tick(y0, y1, opt.ny || 5);
    let g = `<g class="ml-axes" aria-hidden="true">`;
    if(opt.nox) xs.length = 0;
    if(opt.noy) ys.length = 0;
    xs.forEach(v=>{ g += `<line class="ml-grid${v===0 ? ' zero' : ''}" x1="${f(P.X(v))}" y1="${P.t}" x2="${f(P.X(v))}" y2="${P.b}"/><text class="ml-tick" x="${f(P.X(v))}" y="${P.b + 16}" text-anchor="middle">${mlNum(v, 2)}</text>`; });
    ys.forEach(v=>{ g += `<line class="ml-grid${v===0 ? ' zero' : ''}" x1="${P.l}" y1="${f(P.Y(v))}" x2="${P.r}" y2="${f(P.Y(v))}"/><text class="ml-tick" x="${P.l - 7}" y="${f(P.Y(v)) + 4}" text-anchor="end">${mlNum(v, 2)}</text>`; });
    if(opt.xl) g += `<text class="ml-axl" x="${P.r}" y="${H - 4}" text-anchor="end">${mlE(opt.xl)}</text>`;
    if(opt.yl) g += `<text class="ml-axl" x="${P.l}" y="${P.t - 6}" text-anchor="start">${mlE(opt.yl)}</text>`;
    return g + '</g>';
  };
  /* a smooth curve as one path with a fixed number of points, so two curves can morph into each other */
  P.curve = (fn, k, cls, n=80, lo=x0, hi=x1)=>{ let d = ''; for(let i = 0; i <= n; i++){ const x = lo + (hi - lo)*i/n, y = fn(x); d += (i ? 'L' : 'M') + f(P.X(x)) + ' ' + f(P.clampY(P.Y(isFinite(y) ? y : 0))); } return `<path data-k="${k}" class="${cls || 'ml-curve'}" d="${d}"/>`; };
  /* a line that leaves the plot is cut where it crosses the band above/below, so its slope stays true */
  P.line = (k, ax, ay, bx, by, cls)=>{ let x1 = P.X(ax), y1 = P.Y(ay), x2 = P.X(bx), y2 = P.Y(by); const lo = P.t - 40, hi = P.b + 40;
    const cut = (xa, ya, xb, yb)=>{ const lim = ya < lo ? lo : ya > hi ? hi : null; if(lim===null || yb===ya || (yb - lim)*(ya - lim) > 0 && (yb < lo || yb > hi)) return [xa, P.clampY(ya)]; const t = (lim - ya)/(yb - ya); return [xa + t*(xb - xa), lim]; };
    [x1, y1] = cut(x1, y1, x2, y2); [x2, y2] = cut(x2, y2, x1, y1);
    return `<line data-k="${k}" class="${cls || ''}" x1="${f(x1)}" y1="${f(y1)}" x2="${f(x2)}" y2="${f(y2)}"/>`; };
  P.dot = (k, x, y, cls, r=6)=> `<circle data-k="${k}" class="${cls || 'ml-pt'}" cx="${f(P.X(x))}" cy="${f(P.Y(y))}" r="${r}"/>`;
  P.text = (k, x, y, s, cls, anchor='middle')=> `<text data-k="${k}" class="${cls || 'ml-lab'}" x="${f(P.X(x))}" y="${f(P.Y(y))}" text-anchor="${anchor}">${s}</text>`;
  /* an arrow from (ax, ay) to (bx, by) in data units */
  P.arrow = (k, ax, ay, bx, by, cls)=>{ const X1 = P.X(ax), Y1 = P.Y(ay), X2 = P.X(bx), Y2 = P.Y(by), L = Math.hypot(X2 - X1, Y2 - Y1) || 1, ux = (X2 - X1)/L, uy = (Y2 - Y1)/L, h = Math.min(12, L*.45);
    const hx = X2 - ux*h, hy = Y2 - uy*h; return `<path data-k="${k}" class="ml-arrow ${cls || ''}" d="M${f(X1)} ${f(Y1)}L${f(hx)} ${f(hy)}M${f(X2)} ${f(Y2)}L${f(hx - uy*h*.5)} ${f(hy + ux*h*.5)}L${f(hx + uy*h*.5)} ${f(hy - ux*h*.5)}Z"/>`; };
  /* o.clip: keep lines that run past the plot (a bent grid, a long tangent) inside its frame */
  const cid = 'mlc' + (++mlPlot.n);
  /* the axes (ticks and labels sit outside the frame) are lifted out of the clipped group so they stay visible */
  P.svg = (inner, label, cls)=>{ let ax = ''; if(o.clip) inner = inner.replace(/<g class="ml-axes"[^]*?<\/g>/g, m=>{ ax += m; return ''; });
    return `<svg class="ml-svg ${cls || ''}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${mlE(label || '')}">${o.clip ? `<defs><clipPath id="${cid}"><rect x="${pl}" y="${pt}" width="${W - pl - pr}" height="${H - pt - pb}"/></clipPath></defs>${ax}<g clip-path="url(#${cid})">${inner}</g>` : inner}</svg>`; };
  return P;
}
mlPlot.n = 0;
/* a stage of one or more panels side by side; each panel is [html, flex] */
export const mlStage = (panels, cls)=> `<div class="ml-sc ${cls || ''}">${panels.map(([h, fl, c])=> `<div class="ml-pane ${c || ''}" style="flex:${fl || 1}">${h}</div>`).join('')}</div>`;
/* a small labelled readout drawn over a plot: [[label, value, tone]] */
export const mlChips = (rows, k)=> `<div class="ml-chips">${rows.map(([a, b, t], i)=> `<span class="ml-chip${t ? ' t-' + t : ''}"><span>${mlE(a)}</span><b class="tnum" data-k="${k || 'c'}-${i}">${b}</b></span>`).join('')}</div>`;
/* a matrix as a grid of cells; hi marks cells: {r:[rows], c:[cols], cell:[[r,c]], cls} */
export function mlMatrix(M, k, o={}){
  const cell = (r, c)=> (o.cell || []).some(([a, b])=> a===r && b===c), row = r => (o.r || []).includes(r), col = c => (o.c || []).includes(c);
  return `<div class="ml-mat${o.cls ? ' ' + o.cls : ''}" style="--cols:${M[0].length}" data-k="${k}">${o.name ? `<span class="ml-mat-n">${o.name}</span>` : ''}<div class="ml-mat-g">${M.map((rw, r)=> rw.map((v, c)=>
    `<span class="ml-cell${cell(r, c) ? ' on' : row(r) ? ' row' : col(c) ? ' col' : ''}${v==null ? ' empty' : ''}" data-k="${k}-${r}-${c}">${v==null ? '' : mlNum(v, o.d==null ? 2 : o.d)}</span>`).join('')).join('')}</div></div>`;
}

/* ---------- motion: glide shapes that share a data-k from the last step to this one ---------- */
export const ML_SIZE = new Set(['r', 'width', 'height', 'stroke-width']);   // never below zero, even mid-glide
export const ML_TWEEN = ['cx', 'cy', 'r', 'x', 'y', 'x1', 'y1', 'x2', 'y2', 'width', 'height', 'd', 'points', 'opacity', 'stroke-width'];
export const mlNums = s => (String(s).match(/-?\d*\.?\d+(?:e[-+]?\d+)?/gi) || []).map(Number);
export function mlTween(el, html, ms){
  ms = ms || 650;
  if(el._mlRaf){ cancelAnimationFrame(el._mlRaf); el._mlRaf = 0; }
  if(dsReduce() || !el.firstElementChild){ el.innerHTML = html; return; }
  const old = {};
  el.querySelectorAll('svg [data-k]').forEach(n=>{ const a = {}; ML_TWEEN.forEach(t=>{ const v = n.getAttribute(t); if(v!=null) a[t] = v; }); old[n.dataset.k] = {tag:n.tagName, a, txt:n.tagName==='text' ? n.textContent : null}; });
  const oldCells = {}; el.querySelectorAll('.ml-cell[data-k], .ml-chip b[data-k], [data-num][data-k]').forEach(n=>{ oldCells[n.dataset.k] = n.textContent; });
  el.innerHTML = html;
  const jobs = [];
  el.querySelectorAll('svg [data-k]').forEach(n=>{
    const o = old[n.dataset.k];
    if(!o || o.tag!==n.tagName){ n.animate([{opacity:0}, {opacity:getComputedStyle(n).opacity || 1}], {duration:Math.min(420, ms), easing:'ease-out'}); return; }
    ML_TWEEN.forEach(t=>{ const to = n.getAttribute(t), from = o.a[t]; if(to==null || from==null || to===from) return;
      if(t==='d' || t==='points'){ const A = mlNums(from), B = mlNums(to); if(A.length!==B.length || !A.length) return;
        const parts = to.split(/-?\d*\.?\d+(?:e[-+]?\d+)?/i); jobs.push({n, t, set:k=> parts.map((s, i)=> i < B.length ? s + +(A[i] + (B[i] - A[i])*k).toFixed(2) : s).join('')}); }
      else { const a = +from, b = +to; if(!isFinite(a) || !isFinite(b)) return; const lo = ML_SIZE.has(t) ? 0 : -Infinity;
        jobs.push({n, t, set:k=> Math.max(lo, +(a + (b - a)*k).toFixed(2))}); } });
  });
  /* numbers that changed count up or down to their new value and flash once */
  el.querySelectorAll('.ml-cell[data-k], .ml-chip b[data-k], [data-num][data-k]').forEach(n=>{ const was = oldCells[n.dataset.k]; if(was==null || was===n.textContent) return;
    n.animate([{color:'var(--ref)', transform:'scale(1.18)'}, {transform:'none'}], {duration:520, easing:'ease-out'}); });
  if(!jobs.length) return;
  const t0 = performance.now(), ease = k => 1 - Math.pow(1 - k, 3);
  jobs.forEach(j=> j.n.setAttribute(j.t, j.set(0)));
  /* a frame's timestamp can be a little earlier than t0; k below 0 would make the ease overshoot backwards (a bar
     growing from 0 got a negative height: LR2-FUNC-005) */
  const tick = now=>{ const k = Math.max(0, Math.min(1, (now - t0)/ms)), e = ease(k); jobs.forEach(j=> j.n.setAttribute(j.t, j.set(e))); el._mlRaf = k < 1 ? requestAnimationFrame(tick) : 0; };
  el._mlRaf = requestAnimationFrame(tick);
}
