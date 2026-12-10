/* 15y-oplab.js: "Operate it" for chapters whose Run it yourself is an experiment lab (15-labs.js).
   The guide is the same eight beats as the hand-built Operate labs (20-ops.js: problem, observe, experiment, concept,
   why it works, challenge, test yourself, takeaway). What the learner operates is the chapter's own lab: its model,
   its picture, its controls and its numbers, unchanged. Each chapter brings its own scenario (OPLAB[id], in the
   15z-ops-*.js files): where the lab starts (the incident), what each beat asks, and goals checked against the
   lab's model, never against a script.

   A scenario:
     OPLAB[id] = { lab:'<LABS kind>', scene:'<one line: where we are>', start(S){ ...the starting configuration... },
       beats:{ problem:{h, body:[...]}, observe:{h, body, goalText, goal:(S,M)=>bool, won, hold?},
               experiment:{...same}, concept:{h, body, list?|table?}, why:{h, body, live?:(S,M)=>html},
               challenge:{...goal}, test:{h, quiz:[{q, o:[...], a}]}, takeaway:{h, body, say} } }
   goal(S, M) reads the lab's state S and its model's result M. tests/e2e/check_sd_modes.cjs checks for every
   scenario that each goal is unmet where its beat starts and reachable with the lab's own controls (`via`, a list
   of control settings the test clicks, never a state written behind the learner's back). */
import { sdFmt } from './12-design.js';
import { LABS } from './15-labs.js';
import { OPS, opStart } from './20-ops.js';

export const OPLAB = {};
/* number formats the scenarios share */
export const opN0 = v=> Math.round(v).toLocaleString('en');
export const opMs = v=> v >= 60000 ? (v/60000).toFixed(1)+' min' : v >= 1000 ? (v/1000).toFixed(1)+' s' : (v < 10 ? v.toFixed(1) : opN0(v))+' ms';
export const opUsd = v=> v >= 100 ? '$'+opN0(v) : v >= 0.01 ? '$'+v.toFixed(2) : '$'+v.toFixed(v >= 0.0001 ? 4 : 5);

export function opLabStart(id){
  const sc = OPLAB[id];
  if(!sc) return;
  if(!OPS[id]) OPS[id] = opFromLab(sc);
  opStart(id);
}

export function opFromLab(sc){
  const L = LABS[sc.lab];
  if(!L) throw new Error('Operate it: no lab ' + sc.lab);
  const wrap = B=>{
    const o = Object.assign({}, B);
    if(B.goal) o.goal = (S, R)=> B.goal(S, R.M);
    if(B.need) o.need = (S, R)=> B.need(S, R.M);
    if(B.live) o.live = (S, R)=> B.live(S, R.M);
    if(B.enter) o.enter = S=> B.enter(S);
    return o;
  };
  const beats = {};
  for(const k of Object.keys(sc.beats)) beats[k] = wrap(sc.beats[k]);
  const step = L.dt || 100;
  return {
    lab: sc.lab, scene: sc.scene,
    model: [L.note || 'The numbers come from the same model as this chapter\'s Run it yourself lab.'],
    init(){ const S = L.init(); if(sc.start) sc.start(S); return S; },
    solve(S){ const M = L.model(S); return {M, nums: L.nums(S, M), say: sdFmt(L.say(S, M)), series: sc.chart ? sc.chart.of(S, M) : 0}; },
    paint(S, R, el){ el.innerHTML = L.view(S, R.M); },
    ctl(el, S, redraw, update){
      el.classList.add('lab-ctl');
      el.innerHTML = L.controls(S);
      el.querySelectorAll('[data-lab]').forEach(b=> b.onclick = ()=>{ S[b.dataset.lab] = JSON.parse(b.dataset.v); if(L.changed) L.changed(S, b.dataset.lab); redraw(); });
      el.querySelectorAll('[data-lab-act]').forEach(b=> b.onclick = ()=>{ L.act[b.dataset.labAct](S); redraw(); });
      el.querySelectorAll('[data-lab-range]').forEach(r=> r.oninput = ()=>{ S[r.dataset.labRange] = +r.value; const o = el.querySelector(`[data-lab-out="${r.dataset.labRange}"]`); if(o) o.textContent = L.fmt[r.dataset.labRange](+r.value); update(); });
    },
    /* the Operate clock ticks every 250 ms; a lab that moves on its own advances in its own steps */
    tick: L.tick ? (S, dt)=>{ S._acc = (S._acc || 0) + dt*1000; while(S._acc >= step){ L.tick(S); S._acc -= step; } } : null,
    chart: sc.chart || null,
    beats,
  };
}
