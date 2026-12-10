/* 26b-dsa-bigo.js: the Big-O lab, an interactive lesson stage (DS_LABS['bigo-lab']).
   Units of work are drawn as isometric blocks, one tower per growth class, so the learner sees n² outgrow n log n.
   Every number on the lab is one of two kinds, and they are labelled apart:
   - "formula": the growth function itself, f(n), worked out exactly (or as a power of ten when it is astronomical);
   - "counted": the operations the simulations in this course actually performed on an input of size n (count()).
   Times are estimates under one stated assumption (10⁸ simple steps a second), never measurements. */
import { esc } from './00-core.js';
import { dsReduce } from './20k-kit.js';
import { alFind } from './21-algo.js';
export const DS_LABS = {};
export const BO_CLASSES = [
  {k:'1',     name:'O(1)',       say:'constant',     lg:n=> 0},
  {k:'logn',  name:'O(log n)',   say:'logarithmic',  lg:n=> n < 2 ? 0 : Math.log10(Math.log2(n))},
  {k:'n',     name:'O(n)',       say:'linear',       lg:n=> Math.log10(n)},
  {k:'nlogn', name:'O(n log n)', say:'linearithmic', lg:n=> n < 2 ? 0 : Math.log10(n*Math.log2(n))},
  {k:'n2',    name:'O(n²)',      say:'quadratic',    lg:n=> 2*Math.log10(n)},
  {k:'2n',    name:'O(2ⁿ)',      say:'exponential',  lg:n=> n*Math.log10(2)},
  {k:'nf',    name:'O(n!)',      say:'factorial',    lg:n=>{ if(n < 2) return 0; if(n <= 170){ let s = 0; for(let i = 2; i <= n; i++) s += Math.log10(i); return s; }
                                                               return (n*Math.log(n) - n + 0.5*Math.log(2*Math.PI*n))/Math.LN10; }},
];
export const BO_NS = [1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 25, 32, 50, 64, 100, 1000, 10000, 1000000];
export const BO_RATE = 8; /* assumed: 10^8 simple steps a second */
/* exact value when it fits comfortably, otherwise a power of ten */
export function boVal(c, n){ const L = c.lg(n); if(L < 15){ const v = Math.round(Math.pow(10, L)); return {L, txt: v.toLocaleString('en-US')}; }
  const e = Math.floor(L), m = Math.pow(10, L - e); return {L, txt: `${m.toFixed(1)} × 10${boSup(e)}`}; }
export function boSup(e){ return String(e).replace(/\d/g, d=> '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]).replace('-', '⁻'); }
export function boTime(L){
  const s = Math.pow(10, L - BO_RATE);
  if(L - BO_RATE > 17.2) return {txt:'longer than the universe has existed', bad:1};
  if(s < 1e-6) return {txt:'under a microsecond'};
  if(s < 1e-3) return {txt:`${(s*1e6).toFixed(0)} microseconds`};
  if(s < 1) return {txt:`${(s*1e3).toFixed(0)} milliseconds`};
  if(s < 120) return {txt:`${s.toFixed(1)} seconds`};
  if(s < 7200) return {txt:`${(s/60).toFixed(0)} minutes`};
  if(s < 172800) return {txt:`${(s/3600).toFixed(0)} hours`};
  if(s < 3.15e7*2) return {txt:`${(s/86400).toFixed(0)} days`, bad:1};
  const y = s/3.15e7; return {txt: y < 1e6 ? `${Math.round(y).toLocaleString('en-US')} years` : `${(y/1e6).toFixed(0)} million years`, bad:1};
}

/* one isometric tower: units of work as cubes, 3 × 3 per layer, at most 12 layers; full layers are drawn as one
   block with seams, the top layer cube by cube */
export const BO_FOOT = 3, BO_MAXL = 12, BO_W = 11, BO_H = 6.4, BO_Z = 7.5;
export function boTower(units, x0, y0, on, prev){
  /* prev: how many cubes this tower showed last time; cubes beyond it drop in, and a taller solid part rises */
  const per = BO_FOOT*BO_FOOT, cap = per*BO_MAXL, shown = Math.min(units, cap), full = Math.floor(shown/per), rest = shown - full*per;
  const was = prev==null ? Infinity : Math.min(prev, BO_FOOT*BO_FOOT*BO_MAXL);
  const P = (i, j, k)=> [x0 + (i - j)*BO_W, y0 + (i + j)*BO_H - k*BO_Z];
  const pts = a => a.map(p=> p.map(v=> v.toFixed(1)).join(',')).join(' ');
  let s = `<g class="bo-tower${on ? ' on' : ''}">`;
  /* footprint shadow */
  s += `<polygon class="bo-shadow" points="${pts([P(0, 0, 0), P(BO_FOOT, 0, 0), P(BO_FOOT, BO_FOOT, 0), P(0, BO_FOOT, 0)])}"/>`;
  if(full){
    const F = BO_FOOT, top = full;
    if(full > Math.floor(was/per)) s += `<g class="bo-rise">`;
    s += `<polygon class="bo-l" points="${pts([P(0, F, 0), P(F, F, 0), P(F, F, top), P(0, F, top)])}"/>`;
    s += `<polygon class="bo-r" points="${pts([P(F, 0, 0), P(F, F, 0), P(F, F, top), P(F, 0, top)])}"/>`;
    s += `<polygon class="bo-t" points="${pts([P(0, 0, top), P(F, 0, top), P(F, F, top), P(0, F, top)])}"/>`;
    let seams = '';
    for(let k = 1; k < top; k++) seams += `M${P(0, F, k).join(' ')}L${P(F, F, k).join(' ')}L${P(F, 0, k).join(' ')}`;
    for(let i = 1; i < F; i++) seams += `M${P(i, F, 0).join(' ')}L${P(i, F, top).join(' ')}M${P(F, i, 0).join(' ')}L${P(F, i, top).join(' ')}M${P(i, 0, top).join(' ')}L${P(i, F, top).join(' ')}M${P(0, i, top).join(' ')}L${P(F, i, top).join(' ')}`;
    s += `<path class="bo-seam" d="${seams}"/>`;
    if(full > Math.floor(was/per)) s += `</g>`;
  }
  for(let c = 0; c < rest; c++){
    const i = c % BO_FOOT, j = Math.floor(c/BO_FOOT), k = full, drop = full*per + c >= was;
    s += (drop ? `<g class="bo-drop" style="animation-delay:${c*45}ms">` : '<g>') + `<polygon class="bo-l" points="${pts([P(i, j + 1, k), P(i + 1, j + 1, k), P(i + 1, j + 1, k + 1), P(i, j + 1, k + 1)])}"/>` +
      `<polygon class="bo-r" points="${pts([P(i + 1, j, k), P(i + 1, j + 1, k), P(i + 1, j + 1, k + 1), P(i + 1, j, k + 1)])}"/>` +
      `<polygon class="bo-t" points="${pts([P(i, j, k + 1), P(i + 1, j, k + 1), P(i + 1, j + 1, k + 1), P(i, j + 1, k + 1)])}"/></g>`;
  }
  if(units > cap){ const a = P(0, 0, BO_MAXL + .6), b = P(BO_FOOT, BO_FOOT, BO_MAXL + .6);
    s += `<path class="bo-break" d="M${a[0] - 8} ${a[1] + 6}l6 -5l6 5l6 -5l6 5l6 -5l6 5l6 -5"/>`; void b; }
  return s + `</g>`;
}

/* counted, not formula: the real operation counts of algorithms in this course on an input of size n */
export const BO_COUNTED = [
  {sim:'linear-search', kind:'worst', k:'cmp', note:'linear search, target missing', max:1e6},
  {sim:'binary-search', kind:'worst', k:'cmp', note:'binary search, target missing', max:1e6},
  {sim:'merge-sort', kind:'random', k:'cmp', note:'merge sort, shuffled', max:1e5},
  {sim:'insertion-sort', kind:'worst', k:'cmp', note:'insertion sort, reversed', max:1e4},
  {sim:'recursion', kind:'random', k:'call', note:'plain recursive fib(n)', max:25},
];

DS_LABS['bigo-lab'] = {
  title:'Big-O lab',
  state:{ni:7, sel:'n2', scale:'log', prev:null},
  mount(el, ctx){
    const S = this.state;
    let timer = null;
    const stop = ()=>{ clearTimeout(timer); timer = null; S.until = null; };
    /* Watch n grow: step n up the list one size at a time, so the towers visibly race each other */
    const tick = ()=>{ if(!el.isConnected){ stop(); return; } if(S.ni >= (S.until!=null ? S.until : BO_NS.length - 1)){ S.until = null; stop(); draw(); return; } S.ni++; draw(); timer = setTimeout(tick, 1100); };
    const draw = ()=>{
      const n = BO_NS[S.ni];
      const vals = BO_CLASSES.map(c=> Object.assign({c}, boVal(c, n)));
      /* towers */
      const tw = 120, W = tw*BO_CLASSES.length, H = 228;
      let svg = `<svg class="al-svg bo-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Units of work at n = ${n.toLocaleString('en-US')}, one tower per growth class">`;
      const prev = S.prev || {}; S.prev = {};
      vals.forEach((v, i)=>{ const units = v.L > 6 ? Infinity : Math.round(Math.pow(10, v.L)); S.prev[v.c.k] = units;
        svg += `<g class="bo-col" data-k="${v.c.k}" tabindex="0" role="button" aria-label="${v.c.name}: ${v.txt} units">` + boTower(units, i*tw + tw/2, 104, S.sel===v.c.k, prev[v.c.k]) +
          `<text class="bo-name" x="${i*tw + tw/2}" y="${H - 22}">${v.c.name}</text><text class="bo-num" x="${i*tw + tw/2}" y="${H - 6}">${v.txt.length > 14 ? v.txt.replace(/ × /, '×') : v.txt}</text></g>`; });
      svg += `</svg>`;
      /* growth chart up to the current n (log scale for the work) */
      const cw = 560, ch = 240, pad = 44, nmax = Math.max(2, n), lgmax = Math.min(60, Math.max(...vals.map(v=> v.L)) + .5);
      const xs = k => pad + (cw - pad - 12)*(S.scale==='log' ? Math.log10(k)/Math.log10(nmax) : (k - 1)/(nmax - 1));
      const ys = L => ch - 28 - (ch - 48)*Math.min(1, L/lgmax);
      let chart = `<svg class="al-svg bo-chart" viewBox="0 0 ${cw} ${ch}" role="img" aria-label="Growth curves from n = 1 to ${nmax}">`;
      for(let e = 0; e <= lgmax; e += Math.max(1, Math.ceil(lgmax/6))) chart += `<line class="bo-grid" x1="${pad}" x2="${cw - 12}" y1="${ys(e)}" y2="${ys(e)}"/><text class="bo-ax" x="${pad - 6}" y="${ys(e) + 4}" text-anchor="end">10${boSup(e)}</text>`;
      chart += `<text class="bo-ax" x="${pad}" y="${ch - 8}">n = 1</text><text class="bo-ax" x="${cw - 12}" y="${ch - 8}" text-anchor="end">n = ${nmax.toLocaleString('en-US')}${S.scale==='log' ? ' (log scale)' : ''}</text>`;
      BO_CLASSES.forEach(c=>{ let d = ''; const steps = 60;
        for(let t = 0; t <= steps; t++){ const k = S.scale==='log' ? Math.pow(nmax, t/steps) : 1 + (nmax - 1)*t/steps; const L = c.lg(Math.max(1, k)); d += (t ? 'L' : 'M') + xs(Math.max(1, k)).toFixed(1) + ' ' + ys(L).toFixed(1); if(L > lgmax) break; }
        chart += `<path class="bo-curve${S.sel===c.k ? ' on' : ''}" d="${d}"/><text class="bo-cl${S.sel===c.k ? ' on' : ''}" x="${Math.min(cw - 14, xs(nmax) + 2)}" y="${Math.max(12, ys(Math.min(lgmax, c.lg(nmax))) - 4)}" text-anchor="end">${c.name}</text>`; });
      chart += `</svg>`;
      /* table */
      const rows = vals.map(v=>{ const t = boTime(v.L); return `<tr class="${S.sel===v.c.k ? 'on' : ''}" data-k="${v.c.k}"><th scope="row">${v.c.name}<small>${v.c.say}</small></th><td class="tnum">${v.txt}</td><td class="${t.bad ? 'bad' : ''}">${t.txt}</td></tr>`; }).join('');
      /* counted */
      const counted = BO_COUNTED.map(x=>{ const A = alFind(x.sim); const m = Math.min(n, x.max); const c = A.count(A.gen(m, x.kind))[x.k] || 0;
        return `<tr><th scope="row">${esc(x.note)}${m < n ? `<small>capped at n = ${m.toLocaleString('en-US')}</small>` : ''}</th><td class="tnum">${c.toLocaleString('en-US')}</td><td>${esc(A.time)}</td></tr>`; }).join('');
      el.innerHTML = `<div class="bo">
        <div class="bo-ctl"><label class="bo-n"><span>Input size n</span><input type="range" min="0" max="${BO_NS.length - 1}" value="${S.ni}" id="bo-n" aria-valuetext="n = ${n}"><b class="tnum">${n.toLocaleString('en-US')}</b></label>
          <button type="button" class="btn-primary sm" id="bo-play" aria-pressed="${!!timer}">${timer ? 'Pause' : S.ni >= BO_NS.length - 1 ? 'Watch n grow again' : 'Watch n grow'}</button>
          <div class="bo-pre" role="group" aria-label="Jump to">${[[7, '10'], [15, '100'], [16, '1,000'], [18, '1,000,000']].map(([i, t])=> `<button type="button" class="btn sm" data-ni="${i}">n = ${t}</button>`).join('')}</div></div>
        <figure class="bo-fig">${svg}<figcaption>One block is one unit of work, from the formula f(n). Towers stop at ${BO_FOOT*BO_FOOT*BO_MAXL} blocks; a zigzag means it keeps going. Click a tower to follow it.</figcaption></figure>
        <div class="bo-two">
          <section class="bo-card"><header><h3>Growth curves</h3><div class="seg" role="radiogroup" aria-label="n axis">${['log', 'linear'].map(x=> `<button type="button" role="radio" data-sc="${x}" aria-checked="${S.scale===x}">${x==='log' ? 'Log n axis' : 'Linear n axis'}</button>`).join('')}</div></header>${chart}<p class="bo-foot">The work axis is logarithmic: each grid line is 10 times the one below.</p></section>
          <section class="bo-card"><header><h3>Formula at n = ${n.toLocaleString('en-US')}</h3></header><table class="bo-tab"><thead><tr><th>Class</th><th>f(n)</th><th>At 10⁸ steps a second</th></tr></thead><tbody>${rows}</tbody></table>
            <p class="bo-foot">The time column assumes one simple step takes 10 nanoseconds. Real machines, languages and inputs differ; only the growth carries over.</p></section>
        </div>
        <section class="bo-card bo-counted"><header><h3>Counted by running algorithms from this course</h3></header>
          <table class="bo-tab"><thead><tr><th>Algorithm and input</th><th>Operations counted at n = ${n.toLocaleString('en-US')}</th><th>Grows like</th></tr></thead><tbody>${counted}</tbody></table>
          <p class="bo-foot">These numbers come from actually running each algorithm with counters on (comparisons, or calls for fib). They are not timings, and one run never proves a complexity: it shows the count on this input. The formula above is the model; these are the evidence.</p></section>
      </div>`;
      el.querySelector('#bo-n').oninput = e=>{ stop(); S.ni = +e.target.value; draw(); el.querySelector('#bo-n').focus(); };
      el.querySelector('#bo-play').onclick = ()=>{ if(timer){ stop(); draw(); return; } if(S.ni >= BO_NS.length - 1){ S.ni = 0; S.prev = null; } timer = setTimeout(tick, 350); draw(); el.querySelector('#bo-play').focus(); };
      el.querySelectorAll('[data-ni]').forEach(b=> b.onclick = ()=>{ stop(); S.ni = +b.dataset.ni; draw(); });
      el.querySelectorAll('[data-sc]').forEach(b=> b.onclick = ()=>{ S.scale = b.dataset.sc; draw(); });
      el.querySelectorAll('.bo-col, .bo-tab tr[data-k]').forEach(g=>{ g.onclick = ()=>{ S.sel = g.dataset.k; draw(); }; g.onkeydown = e=>{ if(e.key==='Enter' || e.key===' '){ e.preventDefault(); S.sel = g.dataset.k; draw(); } }; });
      if(ctx && ctx.onChange) ctx.onChange(n);
    };
    /* like every lesson, the lab starts moving on its own: n grows from 1 and the towers rise (not under reduced motion) */
    if(!S.played && !dsReduce()){ S.played = 1; S.ni = 0; S.prev = null; S.until = BO_NS.indexOf(100); timer = setTimeout(tick, 600); draw(); }
    else draw();
  },
};
