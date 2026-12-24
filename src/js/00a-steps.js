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
  let sw = 0;   /* the track's width, kept until the bar's size or layout changes (see layout below) */
  const fit = ()=>{ if(!sw) sw = seg.clientWidth; return Math.max(1, Math.min(S.n, Math.floor((sw || 300)/9))); };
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
  /* the width comes from the ResizeObserver below once it has reported (reading clientWidth on every step made the
     browser lay the page out in the middle of each press); before that, and without the observer, it is measured */
  let bw = 0;
  const layout = ()=>{ const w = bw || el.clientWidth; if(!w) return; const was = el.className; el.classList.toggle('stack', w - 450 < Math.max(240, Math.min(S.n, 60)*10)); el.classList.toggle('narrow', w < 480); if(el.className!==was) sw = 0; };
  /* in the next frame: layout() changes the bar's own size, and doing that inside the observer's callback makes Safari
     (WebKit) report "ResizeObserver loop completed with undelivered notifications" as a page error */
  let rof = 0;
  if(window.ResizeObserver) new ResizeObserver(()=>{ bw = sw = 0; if(rof) return; rof = requestAnimationFrame(()=>{ rof = 0; bw = sw = 0; layout(); bw = el.clientWidth; if(S.n) draw(); }); }).observe(el);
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
      layout(); draw(); lrFitStage(el);
    }
  };
  return api;
}

/* LR2-VIS-001 / VIS-002 / VIS-004: on a laptop or desktop screen a lesson's stage (DSA, SQL, NoSQL, ML, LLM,
   Important 150, and the Python and Java course) is exactly as tall as the window below it, so the picture, the
   step's words and the step bar are all on screen without scrolling and Next never moves. The picture takes what is
   left; the words sit above the step bar (CSS .lr-fit). */
const LR_FIT_SEL = '.ds-centre .ds-stage, .co-right .lr-stagecard';
const LR_FIT_MIN = {w:1024, h:600};
/* true when the stage holding `el` is fitted to the window (so it must not reserve height of its own) */
export function lrFitOn(el){ const st = el && el.closest && el.closest(LR_FIT_SEL); return !!st && innerWidth >= LR_FIT_MIN.w && innerHeight >= LR_FIT_MIN.h && document.fullscreenElement!==st; }
/* Phase 4 (LR-PERF-004): a Next press calls this several times (the bar's sync, the guess card, the picture's own
   redraw), and each call measures the stage, which makes the browser lay the page out again in the middle of the
   press. So the calls are gathered and the stage is fitted once, at the end of the current task: after every change
   the press makes and before the browser paints, so the first frame shown is already fitted. */
const lrFitPend = new Set();
const lrFitFlush = ()=>{ const all = [...lrFitPend]; lrFitPend.clear(); all.forEach(lrFitNow); };
export function lrFitStage(from){
  const st = from && from.closest && from.closest(LR_FIT_SEL);
  if(!st || lrFitPend.has(st)) return;
  lrFitPend.add(st);
  if(lrFitPend.size===1) queueMicrotask(lrFitFlush);
}
function lrFitNow(st){
  if(!st.isConnected) return;
  if(!lrFitOn(st)){ st.classList.remove('lr-fit'); st.style.removeProperty('--fit-h'); return; }
  const top = st.getBoundingClientRect().top + scrollY;
  const h = Math.max(460, Math.round(innerHeight - top - 16));
  if(st.style.getPropertyValue('--fit-h')!==h + 'px') st.style.setProperty('--fit-h', h + 'px');
  st.classList.add('lr-fit');
  lrFitZoom(st);
}
// A picture taller or wider than the fitted canvas (a 9-row table, a deep tree) is drawn smaller rather than cut:
// its zoom is the share that fits. Below LR_FIT_ZMIN the text would be too small to read, so instead the picture
// keeps its size, the canvas scrolls, and the item the step is about (.cur, .match, ...) is scrolled into view.
const LR_FIT_ZMIN = .7;
const LR_FIT_FOCUS = '.cur, .on, .match, .fresh, .new, .rejected, .hit, .now';
function lrFitShare(cv){
  const cs = getComputedStyle(cv), py = parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom), px = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
  return Math.min((cv.clientHeight - py) / Math.max(1, cv.scrollHeight - py), (cv.clientWidth - px) / Math.max(1, cv.scrollWidth - px));
}
function lrFitZoom(st){
  const cv = st.querySelector(':scope>.ds-canvas');
  if(!cv) return;
  const kids = [...cv.children];
  kids.forEach(k=>{ k.style.zoom = ''; k.style.maxWidth = ''; });
  cv.classList.remove('lr-up', 'lr-down');
  if(!st.classList.contains('lr-fit')) return;
  let z = lrFitShare(cv);
  if(z >= .998) return;
  /* while a guess card is open (a moment's question about the picture) the picture may be drawn a little smaller; so
     may a DSA drawing (.lx-wrap), whose nodes and cells are sized for a big screen and stay readable at .6 */
  const zmin = st.querySelector('.lr-guess') || cv.querySelector(':scope>.lx-wrap') ? .6 : LR_FIT_ZMIN;
  if(z >= zmin){
    // zoom does not scale every box exactly (fixed gaps, borders), so measure again and tighten a few times
    let zz = Math.floor(z * 100) / 100, was = z;
    for(let i = 0; i < 6 && zz >= zmin; i++){
      kids.forEach(k=>{ k.style.zoom = String(zz); });
      const more = lrFitShare(cv);
      if(more >= .998) return;
      if(more < was + .005) break;   // zoom changes nothing here (a picture sized by its width): narrow it instead
      was = more;
      zz = Math.min(zz - .02, Math.floor(zz * more * 100) / 100);
    }
    // a picture drawn to the canvas width (an svg with a viewBox) keeps its height under zoom; narrow it instead
    kids.forEach(k=>{ k.style.zoom = ''; });
    let w = Math.floor(z * 100);
    for(let i = 0; i < 6 && w >= zmin * 100; i++){
      kids.forEach(k=>{ k.style.maxWidth = w + '%'; });
      const more = lrFitShare(cv);
      if(more >= .998) return;
      w = Math.min(w - 3, Math.floor(w * more));
    }
    kids.forEach(k=>{ k.style.maxWidth = ''; });
  }
  /* a conversation (.ap-chat) is about the message that went wrong, or else its newest one */
  const f = cv.querySelector(LR_FIT_FOCUS) || cv.querySelector('.ap-msg.bad') || [...cv.querySelectorAll('.ap-chat>.ap-msg:last-child')].pop();
  if(f){
    const r = f.getBoundingClientRect(), c = cv.getBoundingClientRect();
    if(r.top < c.top || r.bottom > c.bottom) cv.scrollTop += r.top - c.top - Math.max(8, (c.height - r.height) / 2);
  }
  lrFitMore(cv);
}
/* a picture that still scrolls fades out at the edge that has more behind it, so it never looks cut off */
function lrFitMore(cv){
  const over = cv.scrollHeight - cv.clientHeight, on = cv.closest('.lr-fit') && over > 4;
  cv.classList.toggle('lr-up', !!on && cv.scrollTop > 4); cv.classList.toggle('lr-down', !!on && cv.scrollTop < over - 4);
  if(on && !cv._more){ cv._more = true; cv.addEventListener('scroll', ()=> lrFitMore(cv), {passive:true}); }
}
let lrFitQueued = 0;
const lrFitAll = ()=>{ if(lrFitQueued) return; lrFitQueued = requestAnimationFrame(()=>{ lrFitQueued = 0; document.querySelectorAll('.ds-centre .ds-stage .lr-steps, .co-right .lr-stagecard .lr-steps').forEach(lrFitStage); }); };
addEventListener('resize', lrFitAll);
document.addEventListener('fullscreenchange', lrFitAll);
