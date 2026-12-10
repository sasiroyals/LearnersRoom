/* 28a-dsa-sortrace.js: the sorting race. Four sorts get the same list and run side by side on one clock.
   The clock counts work, not trace steps: one tick is one comparison, swap or shift that the algorithm really made
   (the counters its trace records, the same ones the lessons show). Each lane moves to the last step whose work fits
   under the clock, so a sort that does less work visibly finishes first. Nothing here is timed or estimated. */
import { esc } from './00-core.js';
import { DS_ICON, dsMorph, dsReduce } from './20k-kit.js';
import { alFind, alTrace, pyList } from './21-algo.js';
export const SR_SORTS = ['bubble-sort', 'selection-sort', 'insertion-sort', 'quick-sort'];
export const SR_KINDS = [['random', 'Shuffled'], ['nearly', 'Nearly sorted'], ['reversed', 'Reversed'], ['sorted', 'Already sorted']];
export const SR_WORK = ['cmp', 'swap', 'shift', 'write'];
export const srWork = c => SR_WORK.reduce((s, k)=> s + (c[k] || 0), 0);
export const sr = { kind:'random', n:10, nums:null, speed:1, timer:null, clock:0, lanes:[] };
export function srInput(kind, n){
  const a = Array.from({length:n}, (_, i)=> (i + 1)*7 % 97 + 3).sort((x, y)=> x - y);
  if(kind==='reversed') return a.reverse();
  if(kind==='sorted') return a;
  if(kind==='nearly'){ const b = [...a]; for(let k = 0; k < 2; k++){ const i = Math.floor(Math.random()*(n - 1)); [b[i], b[i + 1]] = [b[i + 1], b[i]]; } return b; }
  const b = [...a]; for(let i = b.length - 1; i > 0; i--){ const j = Math.floor(Math.random()*(i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b;
}
/* time between clock ticks: long enough at 1× for every glide to land before the next one starts */
export const srGap = ()=> (dsReduce() ? 120 : 700)/sr.speed;
export function srStop(){ clearTimeout(sr.timer); sr.timer = null; }
export function srRender(el){
  srStop();
  if(!sr.nums) sr.nums = srInput(sr.kind, sr.n);
  sr.clock = 0;
  sr.lanes = SR_SORTS.map(id=>{ const A = alFind(id), run = alTrace(A, {nums:[...sr.nums]});
    return {id, A, run, i:0, total:srWork(run.steps[run.steps.length - 1].c), place:0}; });
  el.innerHTML = `<div class="sr">
    <header class="sr-h"><div><h2>Sorting race</h2><p>The same ${sr.nums.length} numbers go to four sorts. The clock counts real work: every comparison, swap or shift each one makes. Less work, earlier finish.</p></div>
      <div class="sr-ctl">
        <div class="seg" role="radiogroup" aria-label="Starting order">${SR_KINDS.map(([k, t])=> `<button type="button" role="radio" data-kind="${k}" aria-checked="${sr.kind===k}">${t}</button>`).join('')}</div>
        <button type="button" class="btn sm" id="sr-new">${DS_ICON.dice}New numbers</button>
        <button type="button" class="btn-primary sm" id="sr-go">Start the race</button>
        <div class="seg sr-sp" role="radiogroup" aria-label="Speed">${[1, 2, 4].map(x=> `<button type="button" role="radio" data-sp="${x}" aria-checked="${sr.speed===x}">${x}×</button>`).join('')}</div>
      </div></header>
    <p class="sr-in">Input <code>${esc(pyList(sr.nums))}</code></p>
    <div class="sr-lanes">${sr.lanes.map((L, k)=> `<section class="sr-lane" data-lane="${k}" aria-label="${esc(L.A.title)}">
      <header><h3>${esc(L.A.title)}</h3><span class="sr-place" aria-live="polite"></span></header>
      <div class="ds-canvas sr-canvas"></div>
      <div class="sr-meter"><span class="sr-bar"><i></i></span><span class="sr-num tnum"></span></div>
      <p class="sr-note"></p></section>`).join('')}</div>
    <p class="sr-sum" aria-live="polite"></p></div>`;
  el.querySelectorAll('[data-kind]').forEach(b=> b.onclick = ()=>{ sr.kind = b.dataset.kind; sr.nums = null; srRender(el); });
  el.querySelectorAll('[data-sp]').forEach(b=> b.onclick = ()=>{ sr.speed = +b.dataset.sp; el.querySelectorAll('[data-sp]').forEach(x=> x.setAttribute('aria-checked', x===b)); });
  el.querySelector('#sr-new').onclick = ()=>{ sr.nums = null; srRender(el); };
  el.querySelector('#sr-go').onclick = ()=>{ if(sr.timer){ srStop(); srSync(el); return; } if(sr.lanes.every(L=> L.place)) srRender(el); srTick(el); };
  srDraw(el, true);
}
/* move every lane to the last step whose counted work fits under the clock */
export function srDraw(el, first){
  const most = Math.max(...sr.lanes.map(L=> L.total), 1);
  let finished = sr.lanes.filter(L=> L.place).length;
  sr.lanes.forEach((L, k)=>{
    const S = L.run.steps; let i = L.i;
    while(i < S.length - 1 && srWork(S[i + 1].c) <= sr.clock) i++;
    const moved = i!==L.i || first; L.i = i;
    if(!L.place && i===S.length - 1 && L.total <= sr.clock) L.place = ++finished;
    const lane = el.querySelector(`[data-lane="${k}"]`); if(!lane) return;
    if(moved) dsMorph(lane.querySelector('.sr-canvas'), L.A.view(S[i].view), Math.min(620, srGap()*.85));
    const w = srWork(S[i].c), c = S[i].c;
    lane.querySelector('.sr-bar i').style.width = `${Math.round(100*w/most)}%`;
    lane.querySelector('.sr-num').textContent = `${w} work · ${c.cmp || 0} comparisons · ${(c.swap || 0) + (c.shift || 0) + (c.write || 0)} moves`;
    lane.querySelector('.sr-note').innerHTML = S[i].note;
    lane.classList.toggle('done', !!L.place);
    lane.querySelector('.sr-place').textContent = L.place ? ['', '1st', '2nd', '3rd', '4th'][L.place] + ', finished' : '';
  });
  const done = sr.lanes.every(L=> L.place);
  if(done){ const by = [...sr.lanes].sort((a, b)=> a.total - b.total);
    el.querySelector('.sr-sum').innerHTML = `${esc(by[0].A.title)} needed the least work: <b>${by[0].total}</b>. ${esc(by[by.length - 1].A.title)} needed the most: <b>${by[by.length - 1].total}</b>. Try another starting order: the winner can change.`; }
  else el.querySelector('.sr-sum').textContent = `Clock: ${sr.clock} units of work.`;
  srSync(el);
}
export function srSync(el){ const b = el.querySelector('#sr-go'); if(!b) return; b.textContent = sr.timer ? 'Pause' : sr.lanes.every(L=> L.place) ? 'Race again' : sr.clock ? 'Resume' : 'Start the race'; }
export function srTick(el){
  if(!el.isConnected){ srStop(); return; }
  sr.clock++; srDraw(el);
  if(sr.lanes.every(L=> L.place)){ srStop(); srSync(el); return; }
  sr.timer = setTimeout(()=> srTick(el), srGap()); srSync(el);
}
window.LR_SORTRACE = { state:sr, work:srWork, sorts:SR_SORTS };
