/* ---------- System Design playground: the student drives the traffic ----------
   A problem's [play] section lists request flows (paths through the diagram), optional per-box settings and goals.
   Every tick the model works out each box's load, how busy it is, the latency it adds and the requests it drops,
   then the diagram, the live charts and the goals update. */
import { $, esc } from './00-core.js';
import { SD_LBL, SD_VH, SD_WORK, SD_Y0, sdBlock, sdFace, sdFit, sdFloor, sdFmt, sdProb, sdUseScale, sdViewBox, sdWire } from './12-design.js';
import { PL_CAP, PL_COST, PL_MS } from './12-parts.js';
import { aiServe } from './70-aisd-0-model.js';
import { AI_ENC_WAIT, aiEmbed, aiRerank, aiVector } from './70-aisd-1-retrieval.js';
import { aiGuard } from './70-aisd-2-traffic.js';
export const PL_TICK = 250, PL_KEEP = 80;
export const pl = { on:false, timer:null, anim:null, rps:0, cache:true, n:{}, killed:false, hist:[], goals:{}, hold:{}, last:null, log:[], sel:null, warned:{} };

export function plCfg(){ return sdProb().play; }
export function plNodes(){ return Object.fromEntries(sdProb().node.map(n=>[n.id,n])); }
export function plSet(id){ const c = plCfg(), o = (c.node||[]).find(x=>x.id===id) || {}, k = plNodes()[id].kind;
  /* serve = {gpu, model, prompt, output, ...}: a GPU model server whose capacity, first-token time and price come from
     the serving maths in 70-aisd-0-model.js, not from a typed-in number */
  const S = o.serve && typeof aiServe==='function' ? aiServe(o.serve) : null;
  if(S) return {cap: S.rps, ms: S.ttft*1000, cost: S.usdHour*730, n0: o.n ?? 1, max: o.max ?? 40, fixed:false, serve:S};
  /* vec = {n, dims, bits, ef}: one copy of a vector index (all its shards), from aiVector; embed = {model}: an
     embedding service answering short questions, from aiEmbed (70-aisd-1-retrieval.js) */
  const V = o.vec && typeof aiVector==='function' ? aiVector(o.vec) : null;
  if(V) return {cap: V.qps, ms: V.ms, cost: V.usdMonth, n0: o.n ?? 1, max: o.max ?? 40, fixed:false, vec:V};
  /* rerank = {top, chunk}: a cross-encoder scoring top candidates per question (aiRerank) */
  const RR = o.rerank && typeof aiRerank==='function' ? aiRerank(o.rerank) : null;
  if(RR) return {cap: RR.qps, ms: RR.ms, cost: RR.usdHour*730, n0: o.n ?? 1, max: o.max ?? 40, fixed:false, rerank:RR};
  /* guard = {model, tokens}: a guardrail classifier reading each request's text (aiGuard, 70-aisd-2-traffic.js) */
  const GD = o.guard && typeof aiGuard==='function' ? aiGuard(o.guard) : null;
  if(GD) return {cap: GD.qps, ms: GD.ms, cost: GD.usdHour*730, n0: o.n ?? 1, max: o.max ?? 40, fixed:false, guard:GD};
  const E = o.embed && typeof aiEmbed==='function' ? aiEmbed(o.embed) : null;
  /* with a chunk size it is embedding documents (chunks a second), else short questions */
  if(E) return {cap: o.embed.chunk ? E.chunkS : E.queryS, ms: o.embed.chunk ? 1000*(AI_ENC_WAIT + E.chunk/E.tokS) : E.queryMs, cost: E.usdHour*730, n0: o.n ?? 1, max: o.max ?? 40, fixed:false, embed:E};
  return {cap: o.cap ?? PL_CAP[k], ms: o.ms ?? PL_MS[k], cost: o.cost ?? PL_COST[k], n0: o.n ?? 1, max: o.max ?? 40, fixed: k==='client' || k==='ext'}; }
export function plReset(){
  const c = plCfg(); pl.rps = c.rps || 1000; pl.cache = true; pl.killed = false; pl.hist = []; pl.hold = {}; pl.log = []; pl.warned = {}; pl.sel = null;
  pl.n = {}; plInvolved().forEach(id=> pl.n[id] = plSet(id).n0);
  if(!pl.goals[sdProb().id]) pl.goals[sdProb().id] = {};
}
export function plCacheLabel(){ const f = (plCfg().flow||[]).find(f=>f.cache); return f ? plNodes()[f.cache].label : 'Cache'; }
export function plInvolved(){ const s = new Set(); (plCfg().flow||[]).forEach(f=> f.path.forEach(id=>s.add(id))); return [...s]; }

/* The model: one pass over every flow. */
/* st: the traffic state (rps, cache, n = servers per box); the Run it yourself page passes its own (pl), Operate it
   (15x-oplive.js) passes the scenario's. */
export function plModel(st = pl){
  const c = plCfg(), N = plNodes(), load = {}, util = {}, lat = {}, drop = {};
  const flows = (c.flow||[]).map(f=>{
    const hit = st.cache && f.cache && st.n[f.cache] > 0 ? (f.hit ?? .9) : 0;
    const hops = []; let share = 1;
    for(const id of f.path){
      if(f.cache===id && (!st.cache || st.n[id]===0)) continue;          /* cache off or dead: skip it */
      hops.push([id, share]);
      if(f.cache===id) share *= (1-hit);                                   /* hits stop here */
    }
    return {f, hops, hit};
  });
  flows.forEach(({f, hops})=> hops.forEach(([id, s])=>{ load[id] = (load[id]||0) + st.rps * f.share * s; }));
  Object.keys(load).forEach(id=>{
    const S = plSet(id), n = S.fixed ? 1 : st.n[id];
    if(!n){ util[id] = Infinity; drop[id] = 1; lat[id] = 0; return; }
    const u = load[id] / (S.cap * n); util[id] = u;
    drop[id] = u > 1 ? 1 - 1/u : 0;
    lat[id] = u >= 1 ? S.ms * 25 : S.ms / Math.max(.06, 1 - u);
  });
  let served = 0, total = 0, latSum = 0, worst = 0;
  flows.forEach(({f, hops, hit})=>{
    let ok = 1, l = c.internet ?? 40, missL = 0, hitL = 0;
    hops.forEach(([id, s])=>{ ok *= 1 - s*drop[id]; });
    /* average latency: hits pay the hops up to the cache, misses pay them all */
    let before = true;
    hops.forEach(([id])=>{ const v = lat[id]; if(before) hitL += v; missL += v; if(id===f.cache) before = false; });
    const avg = l + (f.cache && hit ? hit*hitL + (1-hit)*missL : missL);
    const tail = l + missL;
    served += st.rps * f.share * ok; total += st.rps * f.share; latSum += avg * f.share; worst = Math.max(worst, tail);
  });
  const err = total ? Math.max(0, 1 - served/total) : 0;
  const busiest = Object.keys(util).filter(id=>!plSet(id).fixed).sort((a,b)=> util[b]-util[a])[0];
  const p95 = Math.round(Math.max(latSum * 1.3, worst * (err > .001 ? 1.6 : 1.15)));
  const cost = plInvolved().reduce((a,id)=> a + (plSet(id).fixed ? 0 : plSet(id).cost * st.n[id]), 0);
  return {load, util, lat, drop, served:Math.round(served), err, p95, cost, busiest, flows};
}

export function plFmt(n){ return n >= 1e6 ? (n/1e6).toFixed(1).replace(/\.0$/,'')+'M' : n >= 1e3 ? (n/1e3).toFixed(n>=1e4?0:1).replace(/\.0$/,'')+'k' : String(Math.round(n)); }
export function plSlider(v){ return Math.round(Math.pow(10, 2 + v/1000*3.3)); }          /* 100 .. ~200,000 requests a second */
export function plUnslider(r){ return Math.round((Math.log10(Math.max(100,r)) - 2)/3.3*1000); }

export function plRender(){
  const P = sdProb(), c = plCfg(), root = $('#sd-playground'); if(!root) return;
  root.innerHTML = `
    <p class="pl-intro">${sdFmt(c.intro || 'Set the traffic and see what breaks.')}</p>
    <div class="pl-goals" id="pl-goals"></div>
    <div class="sd-canvas pl-canvas" id="pl-canvas"></div>
    <div class="pl-ctl">
      <label class="pl-rps"><span>Traffic</span><input type="range" id="pl-rps" min="0" max="1000" value="${plUnslider(pl.rps)}" aria-label="Requests per second"><b id="pl-rps-v"></b></label>
      <div class="pl-btns">
        ${(c.flow||[]).some(f=>f.cache) ? `<button type="button" class="btn" id="pl-cache" aria-pressed="${pl.cache}"></button>` : ''}
        <button type="button" class="btn" id="pl-chaos" title="Kill one server on the busiest path">Kill a server</button>
        <button type="button" class="btn" id="pl-reset">Reset</button>
      </div>
    </div>
    <div class="pl-box" id="pl-box"></div>
    <div class="pl-charts" id="pl-charts"></div>
    <div class="pl-log" id="pl-log" aria-live="polite"></div>`;
  $('#pl-rps').oninput = e=>{ pl.rps = plSlider(+e.target.value); plTick(true); };
  const cb = $('#pl-cache'); if(cb) cb.onclick = ()=>{ pl.cache = !pl.cache; const L = plCacheLabel(); plSay(pl.cache ? `${L} back on. Most requests stop there again.` : `${L} off. Every request now goes past it to the boxes behind.`); plTick(true); };
  $('#pl-chaos').onclick = plChaos;
  $('#pl-reset').onclick = ()=>{ plReset(); plRender(); };
  plDrawDiagram(); plTick(true);
}

/* Badge under the box, or above it when the box sits at the bottom edge of the canvas. */
export function plBadgeY(n){ const below = n.y+SD_LBL+24; return below > SD_Y0+SD_VH-14 ? n.y-SD_WORK : below; }

/* The diagram: the whole architecture, boxes coloured by how busy they are. */
export function plDrawDiagram(){
  $('#pl-canvas').innerHTML = plDiagram('Click a part to add or remove servers.');
  sdFit($('#pl-canvas'));
  const inv = new Set(plInvolved());
  $('#pl-canvas').querySelectorAll('[data-pn]').forEach(g=>{ const f = ()=>{ if(!inv.has(g.dataset.pn) || plSet(g.dataset.pn).fixed) return; pl.sel = pl.sel===g.dataset.pn ? null : g.dataset.pn; plTick(true); };
    g.onclick = f; g.onkeydown = e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); f(); } }; });
  plDots();
}
/* the live diagram's markup (the Run it yourself page and Operate it draw the same picture) */
export function plDiagram(hint){
  sdUseScale(sdProb());
  const P = sdProb(), N = plNodes(), inv = new Set(plInvolved());
  let h = `<svg class="sd-svg" viewBox="${sdViewBox()}" role="img" aria-label="Live architecture of ${esc(P.title)}"><defs><radialGradient id="pl-orb" cx="35%" cy="32%" r="70%"><stop offset="0" class="sd-o0"/><stop offset=".45" class="sd-o1"/><stop offset="1" class="sd-o2"/></radialGradient></defs>${sdFloor('pl-fl')}`;
  P.edge.forEach(([a,b])=>{ const w = sdWire(N[a], N[b]), on = inv.has(a) && inv.has(b);
    h += `<path class="sd-pipe ${on?'used':''}" d="${w.d}"/><path class="sd-edge ${on?'used':''}" d="${w.d}"/>`; });
  h += `<g id="pl-dots"></g>`;
  P.node.forEach(n=>{
    h += `<g class="sd-node k-${n.kind} ${inv.has(n.id)?'':'pl-idle'}" data-pn="${n.id}" tabindex="0" role="button" aria-label="${esc(n.label)}">${sdBlock(n)}<g class="sd-top">${sdFace(n)}</g>`
      + (inv.has(n.id) && !plSet(n.id).fixed ? `<g class="pl-badge" transform="translate(${n.x},${plBadgeY(n)})"><rect x="-56" y="-12" width="112" height="22" rx="11"/><text y="4" id="pl-b-${n.id}"></text></g>` : '') + `</g>`;
  });
  h += `</svg>`;
  return `<div class="sd-stage">${h}</div><p class="sd-hint">${esc(hint)}</p>`;
}

/* Moving dots: more dots for more traffic, red ones when that hop is dropping requests. */
export function plDots(st = pl){
  if(st.anim) cancelAnimationFrame(st.anim);
  const N = plNodes(), g = $('#pl-dots'); if(!g) return;
  const t0 = performance.now();
  const frame = t=>{
    if(!st.on || !g.isConnected) return;
    const m = st.last; if(!m){ st.anim = requestAnimationFrame(frame); return; }
    let h = '';
    m.flows.forEach(({f, hops}, fi)=>{
      const per = Math.max(1, Math.min(6, Math.round(Math.log10(Math.max(10, st.rps*f.share))) - 1));
      for(let i=0;i<hops.length-1;i++){
        const src = hops[i][0]===f.cache && i && !f.through ? hops[i-1][0] : hops[i][0];   /* a cache-aside miss goes on from the service; a CDN (through = true) passes it on itself */
        const a = N[src], b = N[hops[i+1][0]], load = st.rps*f.share*hops[i+1][1]; if(load < 1) continue;
        const w = sdWire(a,b), bad = (m.drop[hops[i+1][0]]||0) > .02, speed = 900 + 200*i;
        const nd = Math.max(1, Math.round(per*Math.min(1, hops[i+1][1]*1.5)));
        for(let d=0; d<nd; d++){ const k = (((t - t0)/speed) + d/nd + fi*.37) % 1, at = w.at(k);
          h += `<circle class="pl-dot rig-pkt${bad?' bad':''}" r="${bad?4.5:4}" cx="${at.x.toFixed(1)}" cy="${at.y.toFixed(1)}"/>`; }
      }
    });
    g.innerHTML = h;
    st.anim = requestAnimationFrame(frame);
  };
  st.anim = requestAnimationFrame(frame);
}

export function plTick(now){
  const m = plModel(); pl.last = m;
  if(!now || !pl.hist.length) { pl.hist.push({p95:m.p95, served:m.served, err:m.err}); if(pl.hist.length > PL_KEEP) pl.hist.shift(); }
  else pl.hist[pl.hist.length-1] = {p95:m.p95, served:m.served, err:m.err};
  const v = $('#pl-rps-v'); if(v) v.textContent = plFmt(pl.rps) + ' requests a second';
  const cb = $('#pl-cache'); if(cb){ cb.textContent = `${plCacheLabel()}: ${pl.cache ? 'on' : 'off'}`; cb.setAttribute('aria-pressed', pl.cache); cb.classList.toggle('off', !pl.cache); }
  plBoxes(m);
  plBox(m); plCharts(m); plGoals(m); plNarrate(m);
}

/* boxes: how many servers and how busy */
export function plBoxes(m, st = pl){
  plInvolved().forEach(id=>{
    const g = document.querySelector(`[data-pn="${id}"]`), u = m.util[id], b = $('#pl-b-'+id); if(!g) return;
    const lvl = !isFinite(u) ? 'dead' : u > 1 ? 'over' : u > .75 ? 'warm' : u > 0 ? 'ok' : 'idle';
    g.classList.remove('pl-ok','pl-warm','pl-over','pl-dead','pl-sel'); g.classList.add('pl-'+lvl); if(st.sel===id) g.classList.add('pl-sel');
    if(b) b.textContent = !isFinite(u) ? 'all servers down' : `${st.n[id]} × · ${u===undefined ? 'idle' : Math.round(u*100)+'% busy'}`;
  });
}

/* The selected box: servers, capacity and buttons. */
export function plBox(m){
  const box = $('#pl-box'); if(!box) return;
  if(!pl.sel){ box.innerHTML = `<p class="sd-mini">Tip: click a box on the diagram to add or remove its servers.</p>`; return; }
  const n = plNodes()[pl.sel], S = plSet(pl.sel), u = m.util[pl.sel];
  box.innerHTML = `<div class="pl-sel"><div><b>${esc(n.label)}</b> <span class="sd-mini">${esc(n.tools||'')}</span></div>
    <div class="pl-sel-row"><button type="button" class="btn" id="pl-minus" ${pl.n[pl.sel]? '':'disabled'}>Remove a server</button><span class="pl-count"><b>${pl.n[pl.sel]}</b> server${pl.n[pl.sel]===1?'':'s'}</span><button type="button" class="btn" id="pl-plus" ${pl.n[pl.sel]>=S.max?'disabled':''}>Add a server</button></div>${S.max<40 && pl.n[pl.sel]>=S.max ? `<p class="sd-mini">There can only be ${S.max===1 ? 'one' : S.max} of these. Adding servers cannot fix it.</p>` : ''}
    <p class="sd-mini">${S.serve ? `Each server runs one copy of the ${esc(S.serve.M.name)} (${S.serve.bits}-bit) on ${S.serve.tp} × ${esc(S.serve.G.name)} and finishes about <b>${plFmt(S.cap)}</b> requests a second (batches of ${S.serve.batch}, ${S.serve.P} tokens in and ${S.serve.O} out each). The first token arrives after about <b>${Math.round(S.ms)} ms</b> when not busy. It costs about $${Math.round(S.cost).toLocaleString('en-US')} a month.` : `Each server handles about <b>${plFmt(S.cap)}</b> requests a second and adds about <b>${S.ms} ms</b> when not busy. It costs about $${S.cost} a month.`} Right now it gets <b>${plFmt(m.load[pl.sel]||0)}</b> a second${isFinite(u) && u>0 ? `, so it is <b>${Math.round(u*100)}%</b> busy` : ''}.</p></div>`;
  $('#pl-minus').onclick = ()=>{ pl.n[pl.sel]--; if(!pl.n[pl.sel]) plSay(`${n.label}: every server is gone.`); plTick(true); };
  $('#pl-plus').onclick = ()=>{ pl.n[pl.sel]++; plTick(true); };
}

/* Kill one server on the busiest box that has more than nothing. */
export function plVictim(m, st = pl){
  const ids = plInvolved().filter(id=> !plSet(id).fixed && st.n[id] > 0 && (m.load[id]||0) > 0).sort((a,b)=> (m.util[b]||0) - (m.util[a]||0));
  return ids.find(i=> plNodes()[i].kind==='service') || ids[0];
}
export function plChaos(){
  const id = plVictim(pl.last || plModel()); if(!id) return;
  pl.n[id]--; pl.killed = true;
  const n = plNodes()[id];
  plSay(pl.n[id] ? `A ${n.label} server crashed. ${pl.n[id]} left: the others take its share.` : `The only ${n.label} server crashed. Nothing is left to answer those requests!`, 'bad');
  pl.sel = id; plTick(true);
}

export function plSpark(vals, cls, max){
  const W = 200, H = 46, mx = max || Math.max(1, ...vals);
  const pts = vals.map((v,i)=> `${(i/(PL_KEEP-1)*W).toFixed(1)},${(H - Math.min(1, v/mx)*(H-4) - 2).toFixed(1)}`).join(' ');
  return `<svg viewBox="0 0 ${W} ${H}" class="pl-spark ${cls}" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}"/></svg>`;
}
export function plCharts(m){
  const el = $('#pl-charts'); if(!el) return;
  const H = pl.hist, p = H.map(x=>x.p95), s = H.map(x=>x.served), e = H.map(x=>x.err*100);
  const pc = m.p95 > 300 ? 'bad' : m.p95 > 120 ? 'warn' : 'good', ec = m.err > .05 ? 'bad' : m.err > .005 ? 'warn' : 'good';
  el.innerHTML = `
    <div class="pl-chart"><span>Slowest 5% of requests (p95)</span><b class="${pc}">${m.p95 >= 10000 ? plFmt(m.p95/1000)+' s' : plFmt(m.p95)+' ms'}</b>${plSpark(p, pc)}</div>
    <div class="pl-chart"><span>Answered per second</span><b>${plFmt(m.served)}</b>${plSpark(s, 'good')}</div>
    <div class="pl-chart"><span>Failed requests</span><b class="${ec}">${(m.err*100).toFixed(m.err<.01?1:0)}%</b>${plSpark(e, ec, 100)}</div>
    <div class="pl-chart"><span>Servers cost</span><b>$${plFmt(m.cost)}/mo</b><p class="sd-mini">${m.busiest ? `Busiest: ${esc(plNodes()[m.busiest].label)} at ${isFinite(m.util[m.busiest]) ? Math.round(m.util[m.busiest]*100)+'%' : 'down'}` : ''}</p></div>`;
}

/* Goals: each must hold for a few seconds to count. */
export function plGoalMet(g, m){
  if(g.rps && pl.rps < g.rps) return false;
  if(g.p95 && m.p95 > g.p95) return false;
  if(g.err !== undefined && m.err*100 > g.err) return false;
  if(g.cost && m.cost > g.cost) return false;
  if(g.cache !== undefined && pl.cache !== g.cache) return false;
  if(g.killed && !pl.killed) return false;
  if(g.overload && !((m.util[g.overload]||0) > 1)) return false;
  return true;
}
export function plGoals(m){
  const el = $('#pl-goals'), done = pl.goals[sdProb().id], G = plCfg().goal || []; if(!el) return;
  G.forEach((g,i)=>{ if(done[i]) return;
    if(plGoalMet(g, m)){ pl.hold[i] = (pl.hold[i]||0) + 1; if(pl.hold[i]*PL_TICK >= (g.hold ?? 3)*1000){ done[i] = true; plSay(`Goal reached: ${g.text}${g.win ? ' '+g.win : ''}`, 'good'); } }
    else pl.hold[i] = 0; });
  const n = G.filter((g,i)=>done[i]).length;
  el.innerHTML = `<div class="pl-goals-h">Goals <b>${n} of ${G.length}</b></div><ol>${G.map((g,i)=>{ const prog = done[i] ? 1 : Math.min(1, (pl.hold[i]||0)*PL_TICK/((g.hold ?? 3)*1000));
    return `<li class="${done[i]?'done':prog?'going':''}"><span class="pl-tick" aria-hidden="true">${done[i]?'✓':i+1}</span><span>${sdFmt(g.text)}</span>${!done[i] && prog ? `<span class="pl-prog" style="--p:${prog}"></span>` : ''}</li>`; }).join('')}</ol>`;
}

/* A running commentary on what is happening. */
export function plSay(t, cls){ pl.log.unshift({t, cls:cls||''}); pl.log = pl.log.slice(0, 4); const el = $('#pl-log'); if(el) el.innerHTML = pl.log.map((x,i)=>`<p class="${x.cls}${i?' old':''}">${sdFmt(x.t)}</p>`).join(''); }
export function plNarrate(m){
  plInvolved().forEach(id=>{
    const u = m.util[id], n = plNodes()[id], st = !isFinite(u) ? 'dead' : u > 1 ? 'over' : u > .8 ? 'warm' : 'ok', was = pl.warned[id] || 'ok';
    if(st===was || plSet(id).fixed) return; pl.warned[id] = st;
    if(st==='over') plSay(`${n.label} is overloaded (${Math.round(u*100)}% of what it can take). Requests are queuing and timing out. ${pl.n[id] >= plSet(id).max ? 'It cannot be scaled by adding servers: send it less work, or split its data.' : `Add servers${n.kind==='db' ? ', add read replicas, or put a cache in front' : ''}.`}`, 'bad');
    else if(st==='warm') plSay(`${n.label} is getting busy (${Math.round(u*100)}%). Latency climbs fast near 100%.`, 'warn');
    else if(st==='ok' && was!=='ok') plSay(`${n.label} is comfortable again.`, 'good');
  });
}

export function plStart(){ plStop(); pl.on = true; if(!pl.n || !Object.keys(pl.n).length || pl.pid !== sdProb().id){ pl.pid = sdProb().id; plReset(); } plRender(); pl.timer = setInterval(()=>plTick(false), PL_TICK); }
export function plStop(){ pl.on = false; if(pl.timer){ clearInterval(pl.timer); pl.timer = null; } if(pl.anim){ cancelAnimationFrame(pl.anim); pl.anim = null; } }

/* Hook for the end-to-end tests. */
window.LR_PLAY = { state: ()=>pl, model: ()=>plModel(), cfg: ()=>plCfg(), fixed: id=>plSet(id).fixed, set: r=>{ pl.rps = r; plTick(true); } };
