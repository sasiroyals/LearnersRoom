/* 00a-steps.js: the one step-by-step player every module uses (System Design, Python and Java lessons, DSA,
   Important 150, SQL, NoSQL and anything new).

   A bar under the stage: "Step 3 of 9 · <name>", a track cut into one segment per step (click or drag a segment to
   jump there; when there are more steps than fit, each segment stands for a few steps), then Restart, Previous
   step, Play / Pause and Next step. The module keeps its own state and timer; the bar only draws it and reports
   presses.

     const bar = lrSteps(el, {
       id: 'sd',                      // optional: buttons get ids sd-restart, sd-bk, sd-play, sd-fw
       restart(){}, back(){}, next(){}, play(){},   // play toggles: the module starts or pauses its own timer
       jump(k){},                     // k is 1..n (or 0 when the module has a "not started" state)
       name(k){ return 'plain text' } // optional: the name of step k, for the segment's tooltip
     });
     bar.sync({k, n, playing, zero, held, title, nextLabel, startLabel, total});

   k: the step on screen, 1..n. zero: the module has a step 0 before anything happens ("Press Start"), shown as
   "9 steps". held: the module is waiting (a question to answer), so Next and Play are off. title: HTML for the
   current step's name, shown after "Step 3 of 9 ·". nextLabel: replaces "Next step" (e.g. "Run line 4").
   total: replaces the "9 steps" text shown at step 0. */
import { esc } from './00-core.js';
export const LR_STEP_ICON = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>';
export function lrSteps(el, o){
  const id = s=> o.id ? ` id="${o.id}-${s}"` : '';
  el.classList.add('lr-ctl', 'lr-steps');
  el.setAttribute('role', 'group'); el.setAttribute('aria-label', 'Steps');
  el.innerHTML = `<div class="lr-prog"><span class="lr-steps-t"${id('prog-t')}></span>`
    + `<div class="lr-seg" role="slider" tabindex="0" aria-label="Jump to a step" aria-valuemin="0" aria-valuemax="0" aria-valuenow="0" aria-valuetext="Loading the steps"></div></div>`   /* a slider needs its values from the start: a lesson still building its steps had none (axe aria-required-attr) */
    + `<button type="button" class="btn lr-icon" data-s="restart"${id('restart')} title="Back to the start" aria-label="Restart">${LR_STEP_ICON}</button>`
    + `<button type="button" class="btn" data-s="back"${id('bk')} title="Previous step (Left arrow)">Previous<span class="sd-wide"> step</span></button>`
    + `<button type="button" class="btn" data-s="play"${id('play')} title="Play every step">Play</button>`
    + `<button type="button" class="btn primary" data-s="next"${id('fw')} title="Next step (Right arrow)">Next<span class="sd-wide"> step</span></button>`;
  const t = el.querySelector('.lr-steps-t'), seg = el.querySelector('.lr-seg'), B = {};
  el.querySelectorAll('[data-s]').forEach(b=>{ B[b.dataset.s] = b; b.onclick = ()=>{ const f = o[b.dataset.s]; if(f) f(); }; });
  const S = {k:0, n:0, playing:false, zero:false, held:false, title:'', nextLabel:'', startLabel:'', total:''};
  let groups = 0, drawnFor = '';
  /* how many segments fit: about 9px each, never more than one per step */
  const fit = ()=> Math.max(1, Math.min(S.n, Math.floor((seg.clientWidth || 300)/9)));
  const first = j=> Math.floor(j*S.n/groups) + 1;                 /* the first step of segment j */
  const last = j=> Math.floor((j + 1)*S.n/groups);                /* the last step of segment j */
  const segOf = k=> Math.min(groups - 1, Math.floor((k - 1)*groups/S.n));
  const draw = ()=>{
    const g = fit(), key = g + '|' + S.n;
    if(key!==drawnFor){ groups = g; drawnFor = key;
      let h = ''; for(let j = 0; j < groups; j++){ const a = first(j), b = last(j), nm = a===b && o.name ? o.name(a) : '';
        h += `<i title="${a===b ? `Step ${a}${nm ? ': ' + esc(nm) : ''}` : `Steps ${a} to ${b}`}"></i>`; }
      seg.innerHTML = h; seg.classList.toggle('many', groups > 24); }
    const c = S.k ? segOf(S.k) : -1;
    [...seg.children].forEach((x, j)=>{ x.className = j < c ? 'd' : j===c ? 'c' : ''; });
  };
  const at = e=>{ const r = seg.getBoundingClientRect(), x = Math.max(0, Math.min(r.width - 1, e.clientX - r.left)); const j = Math.floor(x/r.width*groups); return S.n ? Math.max(1, Math.min(S.n, last(j))) : 0; };
  const jump = k=>{ if(!S.n || k===S.k || (S.held && k > S.k)) return; if(o.jump) o.jump(k); };
  let drag = false;
  seg.onpointerdown = e=>{ if(!S.n) return; drag = true; seg.setPointerCapture(e.pointerId); jump(at(e)); };
  seg.onpointermove = e=>{ if(drag) jump(at(e)); };
  seg.onpointerup = seg.onpointercancel = ()=>{ drag = false; };
  seg.onkeydown = e=>{ const d = {ArrowRight:1, ArrowUp:1, ArrowLeft:-1, ArrowDown:-1}[e.key];
    if(d){ e.preventDefault(); e.stopPropagation(); jump(Math.max(S.zero ? 0 : 1, Math.min(S.n, S.k + d))); }
    else if(e.key==='Home'){ e.preventDefault(); e.stopPropagation(); jump(S.zero ? 0 : 1); }
    else if(e.key==='End'){ e.preventDefault(); e.stopPropagation(); jump(S.n); } };
  /* the track stays beside the buttons while each step still gets about 10px there; otherwise it takes its own row */
  const layout = ()=>{ const w = el.clientWidth; if(!w) return; el.classList.toggle('stack', w - 450 < Math.max(240, Math.min(S.n, 60)*10)); el.classList.toggle('narrow', w < 480); };
  /* in the next frame: layout() changes the bar's own size, and doing that inside the observer's callback makes Safari
     (WebKit) report "ResizeObserver loop completed with undelivered notifications" as a page error */
  let rof = 0;
  if(window.ResizeObserver) new ResizeObserver(()=>{ if(rof) return; rof = requestAnimationFrame(()=>{ rof = 0; layout(); if(S.n) draw(); }); }).observe(el);
  const api = { el,
    sync(p){
      Object.assign(S, {title:'', nextLabel:'', startLabel:'', total:'', held:false}, p);
      const {k, n} = S, end = n > 0 && k >= n;
      el.dataset.k = k; el.dataset.n = n;
      t.innerHTML = k ? `Step <b>${k}</b> of ${n}${S.title ? ` · <span class="lr-steps-n">${S.title}</span>` : ''}` : (S.total || `${n} step${n===1 ? '' : 's'}`);
      seg.setAttribute('aria-valuemin', S.zero ? 0 : 1); seg.setAttribute('aria-valuemax', n); seg.setAttribute('aria-valuenow', k);
      seg.setAttribute('aria-valuetext', k ? `Step ${k} of ${n}` : 'Not started');
      const start = S.zero ? k===0 : k<=1;
      B.restart.disabled = start && !S.held && !S.playing;
      B.back.disabled = start && !S.held;
      B.next.disabled = end || S.held;
      B.next.innerHTML = S.nextLabel ? esc(S.nextLabel) : S.zero && k===0 ? esc(S.startLabel || 'Start') : 'Next<span class="sd-wide"> step</span>';
      B.play.textContent = S.playing ? 'Pause' : end ? 'Replay' : 'Play';
      B.play.disabled = S.held || !n;
      B.play.setAttribute('aria-pressed', S.playing);
      layout(); draw();
    }
  };
  return api;
}
