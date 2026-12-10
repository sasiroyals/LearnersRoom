/* 15y-oplab.js: "Operate it" for chapters whose Run it yourself is an experiment lab (15-labs.js).
   The guide is the same eight beats as the hand-built Operate labs (20-ops.js: problem, observe, experiment, concept,
   why it works, challenge, test yourself, takeaway). What the learner operates is the chapter's own lab: its model,
   its picture, its controls and its numbers, unchanged. Each chapter brings its own scenario (OPLAB[id], in the
   15z-ops-*.js files): where the lab starts (the incident), what each beat asks, and goals checked against the
   lab's model, never against a script.

   Chapters whose Run it yourself is live traffic (13-play.js: the chapter's own architecture, its flows, servers per
   box, cache and failures) bring a scenario with live:true instead of lab. The learner operates that same picture
   and model: the traffic slider, servers per box (click a part), the cache and "Kill a server". Their goals read the
   traffic state S (rps, cache, n = servers per box, killed) and the live model's result M (p95, err, cost, util,
   load, served).

   A scenario:
     OPLAB[id] = { lab:'<LABS kind>', scene:'<one line: where we are>', start(S){ ...the starting configuration... },
       beats:{ problem:{h, body:[...]}, observe:{h, body, goalText, goal:(S,M)=>bool, won, hold?},
               experiment:{...same}, concept:{h, body, list?|table?}, why:{h, body, live?:(S,M)=>html},
               challenge:{...goal}, test:{h, quiz:[{q, o:[...], a}]}, takeaway:{h, body, say} } }
   goal(S, M) reads the lab's state S and its model's result M. tests/e2e/check_sd_modes.cjs checks for every
   scenario that each goal is unmet where its beat starts and reachable with the lab's own controls (`via`, a list
   of control settings the test clicks, never a state written behind the learner's back). */
import { esc } from './00-core.js';
import { sdFit, sdFmt, sdProb } from './12-design.js';
import { plBoxes, plCacheLabel, plCfg, plDiagram, plDots, plFmt, plInvolved, plModel, plNodes, plSet, plSlider, plUnslider, plVictim } from './13-play.js';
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
  if(!OPS[id]) OPS[id] = sc.live ? opFromLive(sc) : opFromLab(sc);
  opStart(id);
}

/* a beat's goal, need and live text read (S, M); the guide calls them with (S, R) where R.M is the model's result */
function opBeats(sc){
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
  return beats;
}

export function opFromLab(sc){
  const L = LABS[sc.lab];
  if(!L) throw new Error('Operate it: no lab ' + sc.lab);
  const beats = opBeats(sc);
  const step = L.dt || 100;
  return {
    lab: sc.lab, scene: sc.scene,
    model: [L.note || 'The numbers come from the same model as this chapter\'s Run it yourself lab.'],
    init(){ const S = L.init(); if(sc.start) sc.start(S); return S; },
    solve(S){ const M = L.model(S); return {M, nums: L.nums(S, M), say: sdFmt(L.say(S, M)), series: sc.chart ? sc.chart.of(S, M) : 0}; },
    /* the lab's stated model is already under "How this model works", so the copy at the end of the picture goes */
    paint(S, R, el){ el.innerHTML = L.note ? L.view(S, R.M).replace(`<p class="lx-note">${sdFmt(L.note)}</p>`, '') : L.view(S, R.M); },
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

/* ---------- live traffic: the chapter's own architecture under the learner's traffic ---------- */
export const opLiveMs = v=> v >= 10000 ? plFmt(v/1000)+' s' : plFmt(v)+' ms';
/* "at least this much traffic": the slider moves in steps of under 1%, so a goal accepts 2% below the round number */
export const opAt = (S, rps)=> S.rps >= rps*0.98;
export function opFromLive(sc){
  const beats = opBeats(sc);
  const fresh = ()=>{
    const c = plCfg(), S = {rps: c.rps || 1000, cache: true, killed: false, sel: null, n: {}, on: true, anim: null, last: null, msg: ''};
    plInvolved().forEach(id=> S.n[id] = plSet(id).n0);
    if(sc.start) sc.start(S);
    return S;
  };
  const cached = ()=> (plCfg().flow || []).some(f=> f.cache);
  return {
    lab: 'live', scene: sc.scene,
    model: [sc.note || 'The same live model as Run it yourself: each part has servers, each server handles a set number of requests a second and adds a set wait when idle. Traffic follows the flows through the parts; a part past 100% busy drops what it cannot take, and its wait grows sharply as it nears 100%. The p95 adds the waits along the slowest path, and the cost is the servers you run.'],
    init: fresh,
    solve(S){
      const M = plModel(S); S.last = M;
      M.n = S.n;
      const bad = M.err > .01, slow = M.p95 > (sc.p95 || 300);
      const nums = [['Traffic', plFmt(S.rps) + ' a second'], ['Slowest 5% (p95)', opLiveMs(M.p95), slow ? 'bad' : ''], ['Failed requests', (M.err*100).toFixed(M.err < .01 ? 1 : 0) + '%', bad ? 'bad' : M.err > .001 ? 'warn' : 'good'], ['Servers cost', '$' + plFmt(M.cost) + ' a month']];
      const b = M.busiest, N = plNodes(), u = b ? M.util[b] : 0;
      const state = !b ? '' : !isFinite(u) ? `**${N[b].label}** has no servers left: everything that needs it fails.` : u > 1 ? `**${N[b].label}** is overloaded at ${Math.round(u*100)}% and drops what it cannot take.` : u > .8 ? `**${N[b].label}** is the busiest part at ${Math.round(u*100)}%: waits grow fast near 100%.` : `Every part has room: the busiest is **${N[b].label}** at ${Math.round(u*100)}%.`;
      return {M, nums, say: sdFmt([S.msg, state].filter(Boolean).join(' ')), series: sc.chart ? sc.chart.of(S, M) : M.p95};
    },
    paint(S, R, el){
      const pid = sdProb().id;
      if(el.dataset.live !== pid || !el.querySelector('#pl-dots')){
        el.dataset.live = pid;
        el.innerHTML = `<div class="sd-canvas pl-canvas" id="pl-canvas">${plDiagram('Click a part to add or remove its servers.')}</div>`;
        sdFit(el);
        const inv = new Set(plInvolved());
        el.querySelectorAll('[data-pn]').forEach(g=>{ const f = ()=>{ const id = g.dataset.pn; if(!inv.has(id) || plSet(id).fixed) return; S.sel = S.sel===id ? null : id; if(S.redraw) S.redraw(); };
          g.onclick = f; g.onkeydown = e=>{ if(e.key==='Enter' || e.key===' '){ e.preventDefault(); f(); } }; });
        plDots(S);
      }
      plBoxes(R.M, S);
    },
    ctl(el, S, redraw, update){
      S.redraw = redraw;
      const m = S.last || plModel(S), N = plNodes();
      let box = '<p class="sd-mini">Click a part on the diagram to add or remove its servers.</p>';
      if(S.sel){
        const n = N[S.sel], P = plSet(S.sel), c = S.n[S.sel], u = m.util[S.sel];
        box = `<div class="pl-sel"><div><b>${esc(n.label)}</b> <span class="sd-mini">${esc(n.tools || '')}</span></div>
          <div class="pl-sel-row"><button type="button" class="btn" data-live="minus" ${c ? '' : 'disabled'}>Remove a server</button><span class="pl-count" data-live-count="${esc(S.sel)}"><b>${c}</b> server${c===1 ? '' : 's'}</span><button type="button" class="btn" data-live="plus" ${c >= P.max ? 'disabled' : ''}>Add a server</button></div>${P.max < 40 && c >= P.max ? `<p class="sd-mini">There can only be ${P.max===1 ? 'one' : P.max} of these. Adding servers cannot fix it.</p>` : ''}
          <p class="sd-mini">Each server handles about <b>${plFmt(P.cap)}</b> requests a second and adds about <b>${Math.round(P.ms)} ms</b> when not busy, for about $${plFmt(P.cost)} a month. It gets <b>${plFmt(m.load[S.sel] || 0)}</b> a second now${isFinite(u) && u > 0 ? `, so it is <b>${Math.round(u*100)}%</b> busy` : ''}.</p></div>`;
      }
      el.innerHTML = `<div class="pl-ctl">
          <label class="pl-rps"><span>Traffic</span><input type="range" id="pl-rps" min="0" max="1000" value="${plUnslider(S.rps)}" aria-label="Requests per second"><b id="pl-rps-v">${plFmt(S.rps)} requests a second</b></label>
          <div class="pl-btns">${cached() ? `<button type="button" class="btn${S.cache ? '' : ' off'}" data-live="cache" aria-pressed="${S.cache}">${esc(plCacheLabel())}: ${S.cache ? 'on' : 'off'}</button>` : ''}<button type="button" class="btn" data-live="kill" title="Kill one server on the busiest path">Kill a server</button><button type="button" class="btn" data-live="reset">Start again</button></div>
        </div><div class="pl-box">${box}</div>`;
      el.querySelector('#pl-rps').oninput = e=>{ S.rps = plSlider(+e.target.value); el.querySelector('#pl-rps-v').textContent = plFmt(S.rps) + ' requests a second'; S.msg = ''; update(); };
      el.querySelectorAll('[data-live]').forEach(b=> b.onclick = ()=>{
        const k = b.dataset.live;
        if(k==='cache'){ S.cache = !S.cache; S.msg = S.cache ? `${plCacheLabel()} back on: most requests stop there again.` : `${plCacheLabel()} off: every request goes past it to the parts behind.`; }
        else if(k==='kill'){ const id = plVictim(plModel(S), S); if(id){ S.n[id]--; S.killed = true; S.sel = id; S.msg = S.n[id] ? `A ${N[id].label} server crashed. The ${S.n[id]} left take its share.` : `The only ${N[id].label} server crashed.`; } }
        else if(k==='reset'){ const f = fresh(); for(const key of ['rps', 'cache', 'killed', 'sel', 'n', 'msg']) S[key] = f[key]; }
        else if(k==='plus'){ S.n[S.sel]++; S.msg = ''; }
        else if(k==='minus'){ S.n[S.sel]--; S.msg = S.n[S.sel] ? '' : `${N[S.sel].label}: every server is gone.`; }
        redraw();
      });
    },
    tick: null,
    chart: sc.chart || {label: 'Slowest 5% of requests (p95)', fmt: opLiveMs},
    beats,
  };
}
