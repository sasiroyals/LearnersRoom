/* 12a-arch.js: the last step of every System Design interview problem, "Overall architecture and flow".
   After the scenarios, the whole design sits on one board. The learner can replay every flow end to end (or one flow),
   pause, step, click any part to inspect it, and read how the parts talk, how the design grew requirement by
   requirement, the decisions and trade-offs, where it strains, what breaks, and what to say in the interview.
   It is built from the problem's own nodes, edges, scenarios and walkthrough; only [arch] (solves, risk, takeaways)
   is written for this step. Nothing new is added to the diagram. */
const ar = { on:false, flow:-1, k:0, play:null, anim:null, tab:0, sel:null, evo:null, risk:null };
const AR_TABS = [['life','Request lifecycle'],['parts','Components'],['evo','How it evolved'],['why','Decisions and trade-offs'],['risk','Bottlenecks and failures'],['take','Interview takeaways']];

function arStop(){ if(ar.play){ clearInterval(ar.play); ar.play = null; } if(ar.anim){ cancelAnimationFrame(ar.anim); ar.anim = null; } arSyncPlay(); }
function arReset(){ arStop(); Object.assign(ar, {on:false, flow:-1, k:0, sel:null, evo:null, risk:null}); }
const arNodes = P=> Object.fromEntries(P.node.map(n=>[n.id,n]));
/* the steps being replayed, as [scenario, step] pairs: every scenario in order, or just one */
function arSeq(P){ const js = ar.flow<0 ? P.sim.map((s,j)=>j) : [ar.flow]; return js.flatMap(j=> P.sim[j].step.map((st,i)=>[j,i])); }

function arOpen(){
  if(sdIsC()) return;
  sdPause(); arStop(); sd.sel = null;
  Object.assign(ar, {on:true, k:0, flow:-1, sel:null, evo:null, risk:null});
  arShow();
  const box = $('#sd-arch'); if(box) box.scrollIntoView({block:'nearest', behavior:RM?'auto':'smooth'});
}
/* swap the scenario player for the architecture board (and back) */
function arShow(){
  const on = ar.on && !sdIsC(), wb = $('#sd-watchbody'), box = $('#sd-arch'); if(!wb || !box) return;
  wb.hidden = on; box.hidden = !on;
  if(on) document.querySelectorAll('#sd [data-scen]').forEach(b=>{ b.setAttribute('aria-pressed', false); b.setAttribute('aria-selected', false); });
  const c = $('#sd-arch-chip'); if(c){ c.setAttribute('aria-pressed', on); c.setAttribute('aria-selected', on); }
  if(on) arRender(); else box.innerHTML = '';
}

function arRender(){
  const P = sdProb(), A = P.arch || {}, box = $('#sd-arch');
  box.innerHTML = `
    <div class="ar-intro"><span class="ar-k">Final step</span><h2>Overall architecture and flow</h2><p>${sdFmt(A.solves || P.summary)}</p></div>
    <div class="lr-stagecard sd-stagecard ar-card">
      <div class="ar-flows" role="tablist" aria-label="Flow to replay"><span class="ar-flows-h">Replay</span><button role="tab" data-arflow="-1" aria-selected="${ar.flow<0}">Every flow, end to end</button>${P.sim.map((s,j)=>`<button role="tab" data-arflow="${j}" aria-selected="${ar.flow===j}">${esc(s.title)}</button>`).join('')}</div>
      <div class="sd-canvas" id="ar-canvas"></div>
      <div class="lr-ctl sd-ctl">
        <div class="lr-prog"><span class="sd-prog-t" id="ar-prog-t"></span><span class="sd-prog" aria-hidden="true"><i id="ar-prog-i"></i></span></div>
        <button type="button" class="btn lr-icon" id="ar-restart" title="Back to the start (R)" aria-label="Restart"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg></button>
        <button type="button" class="btn" id="ar-bk" title="Previous step (Left arrow)">Previous<span class="sd-wide"> step</span></button>
        <button type="button" class="btn" id="ar-play" title="Replay every step">Play</button>
        <button type="button" class="btn primary" id="ar-fw" title="Next step (Right arrow)">Start</button>
      </div>
    </div>
    <div class="sd-cap" id="ar-cap" aria-live="polite"></div>
    <div class="ar-tabs-wrap"><div class="seg-tabs ar-tabs" role="tablist" aria-label="About the whole design">${AR_TABS.map(([k,t],i)=>`<button role="tab" data-artab="${i}" aria-selected="${i===ar.tab}">${t}</button>`).join('')}</div></div>
    <div class="ar-body" id="ar-body"></div>`;
  box.querySelectorAll('[data-arflow]').forEach(b=> b.onclick = ()=>{ arStop(); ar.flow = +b.dataset.arflow; ar.k = 0; box.querySelectorAll('[data-arflow]').forEach(x=> x.setAttribute('aria-selected', x===b)); arGo(0, false); if(AR_TABS[ar.tab][0]==='life') arTab(); });
  box.querySelectorAll('[data-artab]').forEach(b=> b.onclick = ()=>{ ar.tab = +b.dataset.artab; arTab(); });
  $('#ar-fw').onclick = ()=>{ arStop(); arGo(ar.k+1, true); };
  $('#ar-bk').onclick = ()=>{ arStop(); arGo(ar.k-1, false); };
  $('#ar-restart').onclick = ()=>{ arStop(); arGo(0, false); };
  $('#ar-play').onclick = ()=> ar.play ? arStop() : arPlay();
  arGo(ar.k, false); arTab();
}
function arPlay(){
  const n = arSeq(sdProb()).length;
  ar.evo = null; ar.risk = null;
  if(ar.k >= n) arGo(0, false);
  arGo(ar.k+1, true);
  ar.play = setInterval(()=>{ if(ar.k >= arSeq(sdProb()).length) return arStop(); arGo(ar.k+1, true); }, RM ? 2600 : 2400);
  arSyncPlay();
}
function arSyncPlay(){ const b = $('#ar-play'); if(b) b.textContent = ar.play ? 'Pause' : (ar.k && ar.k >= arSeq(sdProb()).length ? 'Replay' : 'Play'); }

function arGo(k, animate){
  const P = sdProb(), seq = arSeq(P), n = seq.length;
  k = Math.max(0, Math.min(n, k)); ar.k = k;
  if(ar.anim){ cancelAnimationFrame(ar.anim); ar.anim = null; }
  if(k) { ar.evo = null; ar.risk = null; }
  const cur = k ? seq[k-1] : null;
  arDraw(cur, animate && !RM);
  arCaption(P, seq, cur);
  $('#ar-bk').disabled = k===0; $('#ar-restart').disabled = k===0; $('#ar-fw').disabled = k===n;
  $('#ar-fw').innerHTML = k===0 ? 'Start' : 'Next<span class="sd-wide"> step</span>';
  const flows = new Set(seq.map(x=>x[0])).size;
  $('#ar-prog-t').innerHTML = k ? `Step <b>${k}</b> of ${n}` : `${n} steps${flows>1 ? ` in ${flows} flows` : ''}`;
  $('#ar-prog-i').style.width = (n ? 100*k/n : 0) + '%';
  arSyncPlay();
  document.querySelectorAll('#ar-body [data-ark]').forEach(b=> b.closest('li').className = +b.dataset.ark < k ? 'done' : +b.dataset.ark===k ? 'on' : '');
}

/* how the design grew: each requirement in the walkthrough's Design tab, and the parts its scenario brought in */
function arEvolution(P){
  const N = arNodes(P), seen = new Set(), out = [];
  const partsOf = S=> [...(S.start||[]), ...S.step.flatMap(st=>[st.from, st.to, st.who, ...(st.add||[]), ...Object.keys(st.data||{}), ...(st.down||[])])].filter(id=>id && N[id]);
  P.walk.hld.forEach(h=>{
    const j = h.sim ? P.sim.findIndex(s=>s.id===h.sim) : -1, add = [];
    if(j>=0) partsOf(P.sim[j]).forEach(id=>{ if(!seen.has(id)){ seen.add(id); add.push(id); } });
    out.push({title:h.title, text:(h.text||[])[0]||'', sim:j, add});
  });
  const rest = P.node.map(n=>n.id).filter(id=>!seen.has(id));
  if(rest.length){ const j = P.sim.findIndex(S=> partsOf(S).some(id=>rest.includes(id)));
    out.push({title:'The remaining parts', text:'These parts come in with the other scenarios, once the core requirements work.', sim:j, add:rest}); }
  return out;
}
/* what crosses each connection, in both directions, from every scenario */
function arTraffic(P, a, b){
  const fw = new Set(), bw = new Set();
  P.sim.forEach(S=> S.step.forEach(st=>{ if(!st.msg) return; const m = String(st.msg).replace(/[`*]/g,'');
    if(st.from===a && st.to===b) fw.add(m); else if(st.from===b && st.to===a) bw.add(m); }));
  return {fw:[...fw], bw:[...bw]};
}
function arStyle(N, a, b){
  const k = [N[a].kind, N[b].kind];
  if(k.some(x=>x==='queue' || x==='stream')) return ['Asynchronous', 'the sender leaves a message and moves on; the reader takes it when it is ready'];
  if(k.includes('ext')) return ['Outside call', 'a call to a service we do not run, over the internet'];
  if(k.some(x=>x==='cache' || x==='db' || x==='store' || x==='search')) return ['Read or write', 'a direct read or write where the data lives'];
  return ['Request and response', 'the caller waits for the answer'];
}
const arFlowsOf = (P, id)=> P.sim.filter(S=> S.step.some(st=> st.from===id || st.to===id || st.who===id));

function arDraw(cur, animate){
  const P = sdProb(), N = arNodes(P), c = $('#ar-canvas'); if(!c) return;
  let S = null, st = null, state = {used:new Map(), data:{}, down:new Set(), cut:new Set()};
  if(cur){ S = P.sim[cur[0]]; st = S.step[cur[1]]; state = sdState(S, cur[1]+1); }
  let have = null, fresh = new Set(), evoT = '';
  if(ar.evo!==null){ const E = arEvolution(P); have = new Set(E.slice(0, ar.evo+1).flatMap(e=>e.add)); fresh = new Set(E[ar.evo].add); evoT = `Stage ${ar.evo+1} of ${E.length}: ${E[ar.evo].title}`; }
  const risk = ar.risk!==null && P.arch && P.arch.risk ? P.arch.risk[ar.risk] : null;
  const activeEdge = st && st.to && st.from!==st.to ? sdKey(st.from, st.to) : null;
  const hot = new Set(st ? [st.from, st.to].filter(Boolean) : []);
  let fly = null;
  let h = `<svg class="sd-svg" viewBox="0 0 ${SD_W} ${SD_H}" role="img" aria-label="The whole architecture of ${esc(P.title)}"><defs><marker id="ar-ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="sd-ahd"/></marker><radialGradient id="ar-orb" cx="35%" cy="32%" r="70%"><stop offset="0" class="sd-o0"/><stop offset=".45" class="sd-o1"/><stop offset="1" class="sd-o2"/></radialGradient></defs>`;
  P.edge.forEach(([a,b])=>{
    const key = sdKey(a,b), off = have && !(have.has(a) && have.has(b)), A = N[a], B = N[b], p = sdClip(A,B), q = sdClip(B,A);
    const cls = off ? 'faint' : state.cut.has(key) ? 'cut' : key===activeEdge ? 'on' : state.used.has(key) ? 'used' : '';
    h += `<line class="sd-pipe ${cls}" x1="${p.x}" y1="${p.y}" x2="${q.x}" y2="${q.y}"/><line class="sd-edge ${cls}" x1="${p.x}" y1="${p.y}" x2="${q.x}" y2="${q.y}"/>`;
    if(cls==='cut'){ const mx = (p.x+q.x)/2, my = (p.y+q.y)/2; h += `<g class="sd-break" transform="translate(${mx},${my})"><circle r="13"/><path d="M-5 -5L5 5M5 -5L-5 5"/></g>`; }
  });
  P.node.forEach(n=>{
    const off = have && !have.has(n.id), isDown = state.down.has(n.id) || (risk && risk.kind==='failure' && risk.node===n.id);
    const cls = [off?'faint':'', hot.has(n.id)?'hot':'', isDown?'down':'', ar.sel===n.id || (risk && risk.node===n.id) ?'sel':'', fresh.has(n.id)?'ar-new':'', n.kind==='ext'?'ext':''].join(' ');
    h += `<g class="sd-node k-${n.kind} ${cls}" data-node="${n.id}" tabindex="0" role="button" aria-label="${esc(n.label)}, ${esc(SD_KIND[n.kind]||n.kind)}. Inspect">${sdBlock(n)}<g class="sd-top">${sdFace(n)}</g>${isDown?`<g class="sd-downmark" transform="translate(${n.x-NW/2+SD_ART_S-4},${n.y-NH/2+2})"><circle r="11"/><path d="M-4.5 -4.5L4.5 4.5M4.5 -4.5L-4.5 4.5"/></g>`:''}</g>`;
  });
  if(cur) P.node.forEach(n=>{
    if(!state.data[n.id]) return;
    const lines = String(state.data[n.id]).split('\n').slice(0,3), w = Math.min(260, Math.max(...lines.map(l=>l.length))*7.6+16), hgt = lines.length*17+8, y = n.y+NH/2+SD_DEPTH+(n.kind==='db'?2:5);
    h += `<g class="sd-data${st && st.data && n.id in st.data ? ' fresh' : ''}"><rect x="${n.x-w/2}" y="${y}" width="${w}" height="${hgt}" rx="6"/>${lines.map((l,i)=>`<text x="${n.x}" y="${y+17+i*17}">${esc(l)}</text>`).join('')}</g>`;
  });
  if(st){
    const A = N[st.from], B = st.to ? N[st.to] : null;
    if(B && st.from!==st.to){
      const p = sdClip(A,B), q = sdClip(B,A), mx = (p.x+q.x)/2, my = (p.y+q.y)/2, vert = Math.abs(q.x-p.x) < Math.abs(q.y-p.y);
      h += `<line class="sd-flow" x1="${p.x}" y1="${p.y}" x2="${q.x}" y2="${q.y}" marker-end="url(#ar-ah)"/>`;
      h += `<g class="sd-work" id="ar-chip" transform="translate(${animate?p.x:mx},${animate?p.y:my})">${sdTag(st.msg, vert ? 0 : -1, vert)}</g>`;
      if(animate) h += `<circle class="sd-dot" id="ar-pkt" r="9" cx="${p.x}" cy="${p.y}" fill="url(#ar-orb)"/>`;
      fly = [p, q];
    } else if(st.msg) h += `<g class="sd-work${animate?' pop':''}" transform="translate(${A.x},${A.y-NH/2-22})">${sdTag(st.msg, 0)}</g>`;
  }
  h += `</svg>`;
  const flowMs = cur ? sdTotal(S, cur[1]+1) : 0;
  const badge = evoT ? `<div class="sd-whole ar-badge-evo">${esc(evoT)}</div>` : risk ? `<div class="sd-whole">${risk.kind==='failure' ? 'Failure' : 'Bottleneck'}: ${esc(sdLabel(risk.node))}</div>` : `<div class="sd-whole">The whole architecture</div>`;
  c.innerHTML = `<div class="sd-stage"><div class="sd-floor" aria-hidden="true"></div>${h}</div><div class="sd-note ar-note" id="ar-note"${ar.sel?'':' hidden'}></div><div class="sd-clock" aria-live="off">${cur ? `<b>${sdMsFmt(flowMs)}</b> into this flow` : `${P.node.length} parts, ${P.edge.length} links`}</div>${badge}<p class="sd-hint">Click any part to inspect it: what it does, who it talks to, and what happens if it fails.</p>`;
  sdFit(c);
  if(fly) arFly(fly[0], fly[1]);
  if(cur && c.scrollWidth > c.clientWidth + 4){ const a = N[st.from], z = st.to ? N[st.to] : a, mid = (a.x + z.x)/2 / SD_W * c.scrollWidth;
    c.scrollTo({left: Math.max(0, mid - c.clientWidth/2), behavior: animate ? 'smooth' : 'auto'}); }
  c.querySelectorAll('[data-node]').forEach(g=>{ const f = ()=>{ ar.sel = ar.sel===g.dataset.node ? null : g.dataset.node; arDraw(cur, false); };
    g.onclick = f; g.onkeydown = e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); f(); } }; });
  if(ar.sel && N[ar.sel]){ $('#ar-note').innerHTML = arNote(P, ar.sel); const x = $('#ar-note-x'); if(x) x.onclick = ()=>{ ar.sel = null; arDraw(cur, false); }; }
}
function arFly(p, q){
  const g = $('#ar-pkt'), chip = $('#ar-chip'); if(!g) return;
  const t0 = performance.now(), D = 1100;
  const tick = t=>{ const k = Math.min(1,(t-t0)/D), e = k<.5 ? 2*k*k : 1-Math.pow(-2*k+2,2)/2;
    g.setAttribute('cx', p.x+(q.x-p.x)*e); g.setAttribute('cy', p.y+(q.y-p.y)*e);
    if(chip){ const c = Math.min(e*2, 1)*.5; chip.setAttribute('transform', `translate(${p.x+(q.x-p.x)*c},${p.y+(q.y-p.y)*c})`); }
    if(k<1) ar.anim = requestAnimationFrame(tick); else { ar.anim = null; g.classList.add('gone'); } };
  ar.anim = requestAnimationFrame(tick);
}
/* the inspector: one part, everything about its job in this design */
function arNote(P, id){
  const N = arNodes(P), n = N[id];
  const links = P.edge.filter(e=>e.includes(id)).map(([a,b])=>{ const o = a===id ? b : a, t = arTraffic(P, id, o); return `<li><b>${esc(N[o].label)}</b>${[...t.fw.map(m=>'→ '+m), ...t.bw.map(m=>'← '+m)].slice(0,3).map(m=>` <code>${esc(m)}</code>`).join('')}</li>`; }).join('');
  const flows = arFlowsOf(P, id).map(S=>esc(S.title)).join(', ');
  const risks = ((P.arch||{}).risk||[]).filter(r=>r.node===id).map(r=>`<p class="ar-note-risk"><b>${r.kind==='failure' ? 'If it fails' : 'Under load'}:</b> ${sdFmt(r.then)}</p>`).join('');
  return `<div class="sd-note-h"><b>${esc(n.label)}</b><span>${esc(SD_KIND[n.kind]||n.kind)}</span><button type="button" class="link-btn" id="ar-note-x" aria-label="Close">Close</button></div><p>${sdFmt(n.note||'')}</p>${n.tools?`<p class="sd-note-tools"><b>Real tools:</b> ${esc(n.tools)}</p>`:''}${links ? `<p class="ar-note-h">Talks to</p><ul class="ar-note-l">${links}</ul>` : ''}${flows ? `<p class="ar-note-f"><b>Used in:</b> ${flows}</p>` : ''}${risks}`;
}

function arCaption(P, seq, cur){
  const cap = $('#ar-cap'), flows = [...new Set(seq.map(x=>x[0]))];
  if(!cur){
    cap.innerHTML = `<div class="sd-count">The finished design · ${P.node.length} parts · ${P.edge.length} connections · ${flows.length} flow${flows.length>1?'s':''}</div>`
      + `<p>Every scenario you stepped through now runs on one board, with every part in place. Press <b>${ar.flow<0 ? 'Play' : 'Start'}</b> to replay ${ar.flow<0 ? 'each flow end to end, one after another' : 'this flow'}, pause at any point, and click a part to inspect it.</p>`
      + `<div class="ar-problem"><b>The problem it solves</b><p>${sdFmt(P.summary)}</p></div>`;
    return;
  }
  const [j, i] = cur, S = P.sim[j], st = S.step[i], t = sdTime(st), last = i===S.step.length-1, end = ar.k===seq.length;
  let h = `<div class="sd-count">${flows.length>1 ? `Flow ${flows.indexOf(j)+1} of ${flows.length}: ` : ''}${esc(S.title)} · step ${i+1} of ${S.step.length} · <span class="sd-hop">${esc(sdLabel(st.from))}${st.to && st.to!==st.from ? ' → '+esc(sdLabel(st.to)) : ''}</span></div>`;
  if(st.talk) h += `<p class="sd-talk"><b>${esc(sdLabel(st.who||st.from))}:</b> ${sdFmt(st.talk)}</p>`;
  h += `<p>${sdFmt(st.say)}</p>`;
  h += `<div class="sd-facts"><div class="sd-fact"><span class="sd-fact-h">Time</span><span>${t.wait ? `<b>waits ${esc(t.wait)}</b>, not counted` : `<b>about ${sdMsFmt(t.ms)}</b>${t.why?`: ${esc(t.why)}`:''}`}</span><span class="sd-tot">This flow so far <b>${sdMsFmt(sdTotal(S, i+1))}</b></span></div></div>`;
  if(last) h += `<div class="sd-done"><p>${sdFmt(S.outro || 'That is the end of this flow.')}</p></div>`;
  if(end){ const A = P.arch || {};
    h += `<div class="ar-end"><p><b>That is the whole system, working end to end.</b> ${sdFmt(A.solves || '')}</p><div class="sd-nextrow"><button type="button" class="btn" data-artab-go="4">Where it can break</button><button type="button" class="btn primary" data-artab-go="5">Interview takeaways →</button></div></div>`; }
  cap.innerHTML = h;
  cap.querySelectorAll('[data-artab-go]').forEach(b=> b.onclick = ()=>{ ar.tab = +b.dataset.artabGo; arTab(); const t = $('.ar-tabs-wrap'); if(t) t.scrollIntoView({block:'start', behavior:RM?'auto':'smooth'}); });
}

/* the six tabs under the board */
function arTab(){
  const P = sdProb(), W = P.walk, A = P.arch || {}, N = arNodes(P), key = AR_TABS[ar.tab][0], body = $('#ar-body'); if(!body) return;
  document.querySelectorAll('#sd-arch [data-artab]').forEach(b=> b.setAttribute('aria-selected', +b.dataset.artab===ar.tab));
  let h = '';
  if(key==='life'){
    const seq = arSeq(P); let K = 0;
    h += `<p class="sd-lead">The complete request lifecycle, hop by hop. Click any step to see it on the board.</p>`;
    [...new Set(seq.map(x=>x[0]))].forEach((j, f)=>{
      const S = P.sim[j];
      h += `<h3 class="desc-h ar-life-h">${ar.flow<0 ? `<span class="sd-n">${f+1}</span>` : ''}${esc(S.title)}<span>about ${sdMsFmt(sdTotal(S, S.step.length))}</span></h3>${S.intro ? `<p class="sd-mini">${sdFmt(S.intro)}</p>` : ''}<ol class="ar-life">`
        + S.step.map((st,i)=>{ K++; return `<li class="${K<ar.k?'done':K===ar.k?'on':''}"><button type="button" data-ark="${K}"><span class="ar-life-n">${i+1}</span><span class="ar-life-hop">${esc(sdLabel(st.from))}${st.to && st.to!==st.from ? ' → '+esc(sdLabel(st.to)) : ''}${st.msg ? ` <code>${esc(String(st.msg).replace(/[`*]/g,''))}</code>` : ''}</span><span class="ar-life-say">${sdFmt(st.say)}</span></button></li>`; }).join('') + `</ol>`;
    });
  } else if(key==='parts'){
    h += `<p class="sd-lead">Every part of the design, what it is responsible for, and who it talks to. Press a part to find it on the board.</p><div class="ar-parts">`
      + P.node.map(n=>{ const nb = P.edge.filter(e=>e.includes(n.id)).map(([a,b])=> a===n.id ? b : a);
        return `<button type="button" class="ar-part${ar.sel===n.id?' on':''}" data-arsel="${n.id}"><span class="ar-part-h"><span class="sd-cico k-${esc(n.kind)}" aria-hidden="true"><svg class="sd-art" viewBox="0 0 64 64">${SD_ART[n.kind]||SD_ART.service}</svg></span><span><b>${esc(n.label)}</b><span class="ar-part-k">${esc(SD_KIND[n.kind]||n.kind)}</span></span></span><span class="ar-part-p">${sdFmt(n.note||'')}</span>${n.tools ? `<span class="ar-part-t"><b>Real tools:</b> ${esc(n.tools)}</span>` : ''}${nb.length ? `<span class="ar-part-t"><b>Talks to:</b> ${nb.map(o=>esc(N[o].label)).join(', ')}</span>` : ''}</button>`; }).join('') + `</div>`;
    h += `<h3 class="desc-h">How the parts communicate</h3><p class="sd-mini">Each connection on the board, the way it talks, and what the scenarios sent across it.</p><div class="sd-tbl-wrap"><table class="sd-tbl ar-links"><thead><tr><th>Between</th><th>How</th><th>What crosses it</th></tr></thead><tbody>`
      + P.edge.map(([a,b])=>{ const [how, why] = arStyle(N, a, b), t = arTraffic(P, a, b), msgs = [...t.fw.map(m=>'→ '+m), ...t.bw.map(m=>'← '+m)].slice(0,4);
        return `<tr><th scope="row">${esc(N[a].label)} <span class="ar-dash">and</span> ${esc(N[b].label)}</th><td><b>${how}</b><span class="ar-how">${why}</span></td><td>${msgs.length ? msgs.map(m=>`<code>${esc(m)}</code>`).join(' ') : '<span class="ar-how">set up but not used in these scenarios</span>'}</td></tr>`; }).join('') + `</tbody></table></div>`;
  } else if(key==='evo'){
    const E = arEvolution(P), have = [];
    h += `<p class="sd-lead">The design did not appear all at once. Each stage answers one requirement and adds only the parts it needs. Press a stage to see the board at that point.</p><div class="ar-problem"><b>Where it started</b><p>${sdFmt(P.summary)}</p></div><ol class="ar-evo">`
      + E.map((e,i)=>{ have.push(...e.add); return `<li class="${ar.evo===i?'on':''}"><div class="ar-evo-h"><span class="sd-n">${i+1}</span><h3>${esc(e.title)}</h3></div>${e.text ? `<p>${sdFmt(e.text)}</p>` : ''}<p class="ar-adds">${e.add.length ? `<span>Adds</span>${e.add.map(id=>`<b>${esc(N[id].label)}</b>`).join('')}` : '<span>No new parts</span>this stage changes how the parts already on the board work together.'}</p><div class="ar-evo-b"><button type="button" class="sd-watch" data-arevo="${i}">Show the board at stage ${i+1} (${have.length} part${have.length===1?'':'s'})</button>${e.sim>=0 ? `<button type="button" class="link-btn" data-arwatch="${e.sim}">Watch: ${esc(P.sim[e.sim].title)}</button>` : ''}</div></li>`; }).join('')
      + `<li class="ar-evo-end${ar.evo===null?' on':''}"><div class="ar-evo-h"><span class="sd-n">✓</span><h3>The finished design</h3></div><p>${sdFmt(A.solves || '')}</p><div class="ar-evo-b"><button type="button" class="sd-watch" data-arevo="-1">Show the whole design (${P.node.length} parts)</button></div></li></ol>`;
  } else if(key==='why'){
    h += `<p class="sd-lead">The decisions that shaped this design: for each hard question, the option a strong candidate picks.</p>`;
    h += (W.deep||[]).map((d,i)=>{ const best = d.option.reduce((b,o)=> SD_GRADE[o.grade] > SD_GRADE[b.grade] ? o : b, d.option[0]), first = (String(best.text).match(/^[\s\S]*?[.!?](?=\s|$)/)||[best.text])[0];
      return `<div class="ar-dec"><p class="ar-dec-q"><span class="sd-n">${i+1}</span>${sdFmt(d.q)}</p><p class="ar-dec-a"><span class="sd-grade ok">We pick</span><b>${esc(best.name)}</b></p><p>${sdFmt(first)}</p></div>`; }).join('');
    h += sdTrades(W.tradeoffs);
  } else if(key==='risk'){
    const R = (A.risk||[]).map((r,i)=>[r,i]);
    h += `<p class="sd-lead">Where this design strains under load, and what happens when a part fails. Press Show to see the part on the board.</p>`;
    [['bottleneck','Bottlenecks','How we handle it'],['failure','Failure scenarios','What happens']].forEach(([kind, title, then])=>{
      const L = R.filter(([r])=>r.kind===kind); if(!L.length) return;
      h += `<h3 class="desc-h">${title}</h3><div class="ar-risks">` + L.map(([r,i])=>`<div class="ar-risk ${kind}${ar.risk===i?' on':''}"><div class="ar-risk-h"><span class="ar-tag">${kind==='failure'?'Failure':'Bottleneck'}</span><b>${esc(sdLabel(r.node))}</b><button type="button" class="link-btn" data-arrisk="${i}">${ar.risk===i ? 'Shown on the board' : 'Show'}</button></div><p>${sdFmt(r.what)}</p><p class="ar-then"><b>${then}:</b> ${sdFmt(r.then)}</p></div>`).join('') + `</div>`;
    });
  } else if(key==='take'){
    h += `<p class="sd-lead">What to say about this design in the interview. Each one is a point an interviewer listens for.</p><ol class="ar-take">${(A.takeaways||[]).map(t=>`<li>${sdFmt(t)}</li>`).join('')}</ol>`;
    if(A.solves) h += `<div class="ar-problem"><b>Say it in one breath</b><p>${sdFmt(A.solves)}</p></div>`;
  }
  body.innerHTML = h;
  const toBoard = ()=>{ const c = $('#ar-canvas'); if(c) c.scrollIntoView({block:'nearest', behavior:RM?'auto':'smooth'}); };
  const cur = ()=>{ const seq = arSeq(P); return ar.k ? seq[ar.k-1] : null; };
  body.querySelectorAll('[data-ark]').forEach(b=> b.onclick = ()=>{ arStop(); arGo(+b.dataset.ark, true); toBoard(); });
  body.querySelectorAll('[data-arsel]').forEach(b=> b.onclick = ()=>{ ar.sel = b.dataset.arsel; arDraw(cur(), false); body.querySelectorAll('[data-arsel]').forEach(x=>x.classList.toggle('on', x===b)); toBoard(); });
  body.querySelectorAll('[data-arevo]').forEach(b=> b.onclick = ()=>{ arStop(); const v = +b.dataset.arevo; ar.k = 0; ar.risk = null; ar.evo = v<0 ? null : v; arGo(0, false); ar.evo = v<0 ? null : v; arDraw(null, false); arTab(); toBoard(); });
  body.querySelectorAll('[data-arrisk]').forEach(b=> b.onclick = ()=>{ arStop(); const v = +b.dataset.arrisk; ar.k = 0; ar.evo = null; arGo(0, false); ar.risk = v; ar.sel = P.arch.risk[v].node; arDraw(null, false); arTab(); toBoard(); });
  body.querySelectorAll('[data-arwatch]').forEach(b=> b.onclick = ()=> sdScenario(+b.dataset.arwatch, true));
}
