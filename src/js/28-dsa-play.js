/* 28-dsa-play.js: the Algorithm Playground tab of the DSA section.
   Experiment: any simulation, any input, full player (the same one the lessons use).
   Algorithm race: two algorithms that solve the same problem run on identical input. Small inputs are watched side
   by side, step by step; big inputs are counted with count(), the counters-only run, and shown as bars. The learner
   may guess the winner first (optional). Every number shown is counted from a real run, never estimated. */
import { esc } from './00-core.js';
import { routeSync } from './16-router.js';
import { DS_ICON, dsReduce } from './20k-kit.js';
import { ALGOS, AL_OPS, alFind, alParse } from './21-algo.js';
import { DS_SIM_LESSON, ds, dsOpen, dsPlayer, dsStop } from './27-dsa.js';
import { srRender } from './28a-dsa-sortrace.js';
export const DSP_RACES = [
  {a:'linear-search', b:'binary-search', title:'Linear search vs binary search', sizes:[10, 100, 1000, 100000],
   why:'Linear search may have to look at every value: up to n comparisons. Binary search halves the sorted range each time, so it needs about log₂ n. At n = 100,000 that is 100,000 against 17.'},
  {a:'bubble-sort', b:'merge-sort', title:'Bubble sort vs merge sort', sizes:[10, 100, 1000, 5000],
   why:'Bubble sort compares neighbours pass after pass: about n² / 2 comparisons on shuffled data. Merge sort does about n comparisons on each of log₂ n levels. The gap grows with n: at 1,000 values it is about 500,000 against about 9,000.'},
  {a:'insertion-sort', b:'quick-sort', title:'Insertion sort vs quick sort', sizes:[10, 100, 1000, 5000],
   why:'On shuffled data insertion sort shifts each value past about half of the sorted part (about n² / 4 comparisons), while quick sort partitions in about n log n. Try best case: on sorted input insertion sort needs only n − 1 comparisons, and this quick sort (last value as pivot) hits its own worst case of n² / 2.'},
  {a:'recursion', b:'fib-memo', title:'Plain recursion vs memoization', sizes:[5, 10, 20, 25],
   why:'The plain fib(n) recomputes the same values again and again, so its calls grow about 1.6 times with every step of n. With a memo each value is computed once: about 2n calls.'},
  {a:'pair-brute', b:'two-sum', title:'Every pair vs a hash map', sizes:[10, 100, 1000, 10000],
   why:'Checking every pair costs up to n(n − 1)/2 comparisons. The hash map does one lookup per number, about n in total, by remembering what it has seen. It pays for that speed with O(n) memory.'},
];
export const dsp = { mode:'one', sim:'binary-search', race:0, n:1, kind:'random', guess:null, res:null, small:null, route(){ return dsp.mode==='race' ? '/race' : dsp.mode==='sorts' ? '/sorts' : dsp.sim ? '/' + dsp.sim : ''; } };
export function dspOpen(p){ if(p[0]==='race'){ dsp.mode = 'race'; } else if(p[0]==='sorts'){ dsp.mode = 'sorts'; } else if(p[0] && alFind(p[0])){ dsp.mode = 'one'; dsp.sim = p[0]; } else dsp.mode = 'one'; }
export function dspRender(root){
  if(!root) return;
  root.innerHTML = `<div class="dsp"><div class="seg dsp-modes" role="radiogroup" aria-label="Playground mode">${[['one', 'Experiment'], ['race', 'Algorithm race'], ['sorts', 'Sorting race']].map(([k, t])=> `<button type="button" role="radio" data-m="${k}" aria-checked="${dsp.mode===k}">${t}</button>`).join('')}</div><div id="dsp-body"></div></div>`;
  root.querySelectorAll('[data-m]').forEach(b=> b.onclick = ()=>{ dsp.mode = b.dataset.m; dsStop(); dspRender(root); routeSync(); });
  const body = root.querySelector('#dsp-body');
  if(dsp.mode==='race') return dspRace(body);
  if(dsp.mode==='sorts') return srRender(body);
  const groups = [...new Set(ALGOS.map(a=> a.group))];
  body.innerHTML = `<div class="dsp-one"><nav class="dsp-list" aria-label="Simulations">${groups.map(g=> `<p class="dsp-g">${esc(g)}</p>` + ALGOS.filter(a=> a.group===g).map(a=> `<button type="button" class="dsp-it${a.id===dsp.sim ? ' on' : ''}" data-sim="${a.id}" ${a.id===dsp.sim ? 'aria-current="true"' : ''}><span>${esc(a.title)}</span><code>${esc(a.time)}</code></button>`).join('')).join('')}</nav>
    <div class="dsp-main"><header class="dsp-h"><h2>${esc(alFind(dsp.sim).title)}</h2><p>${esc(alFind(dsp.sim).blurb)}</p></header><div id="dsp-player"></div>
      <p class="ds-note">${esc(alFind(dsp.sim).cost)}${DS_SIM_LESSON[dsp.sim] ? ` <button type="button" class="link-btn inline" id="dsp-les">Open the lesson</button>` : ''}</p></div></div>`;
  body.querySelectorAll('[data-sim]').forEach(b=> b.onclick = ()=>{ dsp.sim = b.dataset.sim; dsStop(); dspRender(root); routeSync(); });
  const lb = body.querySelector('#dsp-les'); if(lb) lb.onclick = ()=> dsOpen(DS_SIM_LESSON[dsp.sim], 'watch');
  ds.player = dsPlayer(body.querySelector('#dsp-player'), {sim:dsp.sim});
}
export function dspRace(el){
  const R = DSP_RACES[dsp.race], A = alFind(R.a), B = alFind(R.b), n = R.sizes[dsp.n];
  el.innerHTML = `<div class="dsp-race">
    <div class="dsp-pick" role="radiogroup" aria-label="Race">${DSP_RACES.map((x, i)=> `<button type="button" role="radio" class="dsp-rc" data-r="${i}" aria-checked="${dsp.race===i}"><b>${esc(x.title)}</b></button>`).join('')}</div>
    <section class="ds-card dsp-set"><div class="dsp-row"><span class="ds-kick">Input size</span><div class="seg" role="radiogroup" aria-label="n">${R.sizes.map((s, i)=> `<button type="button" role="radio" data-n="${i}" aria-checked="${dsp.n===i}">n = ${s.toLocaleString('en-US')}</button>`).join('')}</div></div>
      <div class="dsp-row"><span class="ds-kick">Input</span><div class="seg" role="radiogroup" aria-label="Input kind">${['random', 'best', 'worst'].map(k=> `<button type="button" role="radio" data-kind="${k}" aria-checked="${dsp.kind===k}">${k==='random' ? 'Random' : k==='best' ? 'Best case' : 'Worst case'}</button>`).join('')}</div></div>
      <p class="dsp-q"><b>Your guess, if you want one.</b> On identical input with n = ${n.toLocaleString('en-US')}, which does less work?</p>
      <div class="ds-ask-o">${[[R.a, A.title], [R.b, B.title], ['same', 'About the same']].map(([k, t])=> `<button type="button" class="btn${dsp.guess===k ? ' sel' : ''}" data-g="${k}" aria-pressed="${dsp.guess===k}">${esc(t)}</button>`).join('')}</div>
      <div class="dsp-go"><button type="button" class="btn-ink" id="dsp-run">Run the race</button><button type="button" class="btn" id="dsp-watch">Watch both step by step on a small input</button></div></section>
    <div id="dsp-res"></div><div id="dsp-small"></div></div>`;
  el.querySelectorAll('[data-r]').forEach(b=> b.onclick = ()=>{ dsp.race = +b.dataset.r; dsp.n = 1; dsp.guess = null; dsp.res = null; dsStop(); dspRace(el); });
  el.querySelectorAll('[data-n]').forEach(b=> b.onclick = ()=>{ dsp.n = +b.dataset.n; dsp.res = null; dspRace(el); });
  el.querySelectorAll('[data-kind]').forEach(b=> b.onclick = ()=>{ dsp.kind = b.dataset.kind; dsp.res = null; dspRace(el); });
  el.querySelectorAll('[data-g]').forEach(b=> b.onclick = ()=>{ dsp.guess = b.dataset.g; dsp.res = null; dspRace(el); });
  el.querySelector('#dsp-run').onclick = ()=> dspRun(el, R, n);
  el.querySelector('#dsp-watch').onclick = ()=> dspSmall(el.querySelector('#dsp-small'), R);
  if(dsp.res) dspShow(el, R, n, false);
}
/* both algorithms get the same generated input: the second one's gen is not used */
export function dspInput(R, n){
  const A = alFind(R.a), m = A.maxN ? Math.min(n, A.maxN) : n;
  let I = A.gen(m, dsp.kind);
  if(R.a==='linear-search' || R.a==='pair-brute') I = Object.assign({}, I);
  return I;
}
export function dspRun(el, R, n){
  const I = dspInput(R, n), A = alFind(R.a), B = alFind(R.b);
  const t0 = performance.now(), ca = A.count(I), t1 = performance.now(), cb = B.count(I), t2 = performance.now();
  dsp.res = {I, a:ca[A.opk] || 0, b:cb[B.opk] || 0, ca, cb, ta:t1 - t0, tb:t2 - t1};
  dspShow(el, R, n, true);
}
export function dspShow(el, R, n, anim){
  const A = alFind(R.a), B = alFind(R.b), r = dsp.res, max = Math.max(1, r.a, r.b);
  const win = r.a===r.b ? 'same' : r.a < r.b ? R.a : R.b, ratio = Math.max(r.a, r.b)/Math.max(1, Math.min(r.a, r.b));
  const right = dsp.guess===win || (dsp.guess==='same' && ratio < 1.2);
  const bar = (X, v, c, k)=> `<div class="dsp-lane ${k}"><div class="dsp-ln"><b>${esc(X.title)}</b><span>${esc(AL_OPS[X.opk])} · ${esc(X.time)}</span></div><div class="dsp-track"><i style="--w:${Math.max(.5, 100*Math.log10(1 + v)/Math.log10(1 + max))}%"></i></div><b class="tnum dsp-v" data-to="${v}">${anim ? 0 : v.toLocaleString('en-US')}</b>
    <p class="dsp-also">${Object.entries(c).filter(([k2])=> k2!==X.opk && AL_OPS[k2]).map(([k2, x])=> `${esc(AL_OPS[k2])}: <span class="tnum">${x.toLocaleString('en-US')}</span>`).join(' · ')}</p></div>`;
  el.querySelector('#dsp-res').innerHTML = `<section class="ds-card dsp-out${anim ? ' run' : ''}"><span class="ds-kick">Result at n = ${n.toLocaleString('en-US')}, ${dsp.kind==='random' ? 'random' : dsp.kind==='best' ? 'best-case' : 'worst-case'} input</span>
    ${bar(A, r.a, r.ca, 'a')}${bar(B, r.b, r.cb, 'b')}
    <p class="dsp-verdict">${dsp.guess ? `<span class="${right ? 'good' : 'bad'}">${right ? 'Your guess was right.' : 'Not what you guessed.'}</span> ` : ''}${win==='same' ? 'They did the same amount of work.' : `${esc(alFind(win).title)} did ${ratio >= 10 ? Math.round(ratio).toLocaleString('en-US') : ratio.toFixed(1)} times less work.`}</p>
    <p>${esc(R.why)}</p>
    <p class="ds-note">Counts come from running both algorithms on the same input with counters on. Bars use a log scale. Counting took ${r.ta.toFixed(1)} ms and ${r.tb.toFixed(1)} ms in your browser; those times include the counting itself and vary from run to run, so compare the counts.</p></section>`;
  if(anim && !dsReduce()){ el.querySelectorAll('.dsp-v').forEach(b=>{ const to = +b.dataset.to, t0 = performance.now();
    const f = t=>{ const k = Math.min(1, (t - t0)/1100), e = 1 - Math.pow(1 - k, 3); b.textContent = Math.round(to*e).toLocaleString('en-US'); if(k < 1 && b.isConnected) requestAnimationFrame(f); }; requestAnimationFrame(f); }); }
  else el.querySelectorAll('.dsp-v').forEach(b=> b.textContent = (+b.dataset.to).toLocaleString('en-US'));
}
/* side by side on a small input: one Play steps both, so the shorter trace finishes first */
export function dspSmall(el, R){
  ds.race.forEach(P=> P.kill()); ds.race = [];
  const A = alFind(R.a), B = alFind(R.b);
  let raw = A.rand(); if(alParse(B, raw).err) raw = B.rand();
  el.innerHTML = `<section class="ds-card dsp-sbs"><div class="dsp-sbs-h"><span class="ds-kick">Same input, step by step</span><span class="spacer"></span><button type="button" class="btn-ink sm" id="dsp-both">${DS_ICON.play} Play both</button><button type="button" class="btn sm" id="dsp-new">${DS_ICON.dice} New input</button></div><div class="dsp-two"><div id="dsp-a"></div><div id="dsp-b"></div></div></section>`;
  const raw2 = Object.assign({}, raw);
  ds.race = [dsPlayer(el.querySelector('#dsp-a'), {sim:R.a, compact:true, raw, speed:2}), dsPlayer(el.querySelector('#dsp-b'), {sim:R.b, compact:true, raw:raw2, speed:2})];
  el.querySelectorAll('.ds-stage').forEach((s, i)=> s.insertAdjacentHTML('afterbegin', `<p class="dsp-tt">${esc(alFind(i ? R.b : R.a).title)}</p>`));
  el.querySelector('#dsp-both').onclick = ()=> ds.race.forEach(P=>{ P.go(0, true); P.start(); });
  el.querySelector('#dsp-new').onclick = ()=> dspSmall(el, R);
  el.scrollIntoView({block:'nearest'});
}
