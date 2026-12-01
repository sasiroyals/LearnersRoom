/* 12-design.js: System Design mode. A list of interview problems, and for each one a live step-through
   simulation of requests moving through the architecture, next to an interview walkthrough.
   Problems are data (content/design/*.toml, injected by build.py as SD_CATALOG and SD_PROBLEMS). */
const sd = { view:'list', id:null, sim:0, k:0, sec:0, play:null, anim:null, sel:null };
const SD_SECTIONS = [['req','Requirements'],['api','Entities and API'],['hld','Design'],['deep','Deep dives'],['say','Interview plan']];
const SD_KIND = {client:'client', lb:'load balancer', gateway:'API gateway', service:'service', cache:'cache', db:'database', queue:'queue', store:'object storage', cdn:'CDN', worker:'worker', search:'search index', ext:'external', stream:'stream'};
const SD_W = 1000, SD_H = 520, NW = 150, NH = 62;

/* `code` and **bold** inside content strings */
function sdFmt(s){ return esc(s||'').replace(/`([^`]+)`/g,'<code>$1</code>').replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>'); }
function sdProb(){ return SD_PROBLEMS[sd.id]; }
function sdStop(){ if(sd.play){ clearInterval(sd.play); sd.play = null; } if(sd.anim){ cancelAnimationFrame(sd.anim); sd.anim = null; } }

function renderDesign(){
  sdStop();
  const root = $('#sd');
  if(sd.view==='prob' && SD_PROBLEMS[sd.id]) return sdRenderProb();
  sd.view = 'list';
  const built = SD_CATALOG.filter(c=>SD_PROBLEMS[c.id]).length;
  const levels = ['Easy','Medium','Hard'];
  root.className = 'sd view-list';
  root.innerHTML = `<div class="pset-in"><div class="pset-top"><div><h1>System design</h1>
    <p class="pset-sub">Interview problems, each with a live simulation of requests moving through the system, and a walkthrough of how to answer: requirements, entities and API, the high-level design, deep dives, and what to say at each step.</p></div>
    <div class="pset-prog"><span><b>${built}</b> of ${SD_CATALOG.length} problems ready</span><span class="bar"><i style="width:${Math.round(100*built/SD_CATALOG.length)}%"></i></span></div></div>
    <div class="sd-how"><b>How to use it.</b> Open a problem and press <b>Next</b> to send a request through the design one hop at a time. Click any box to read what it does. Then read the walkthrough tabs in order: they follow the same order you should use in a real interview.</div>`
    + levels.map(lv=>{
      const cs = SD_CATALOG.filter(c=>c.level===lv); if(!cs.length) return '';
      return `<h2 class="pset-level">${lv}</h2><div class="pset-topic"><ul class="pset-rows">` + cs.map(c=>{
        const ready = !!SD_PROBLEMS[c.id], num = SD_CATALOG.indexOf(c)+1;
        return `<li><button class="pset-row sd-row" data-sd="${c.id}" ${ready?'':'disabled'}><span class="sd-i" aria-hidden="true">${num}</span><span class="pt">${esc(c.title)}${c.like?` <span class="sd-like">like ${esc(c.like)}</span>`:''}</span><span class="ps">${esc(c.focus)}</span><span class="lvl ${ready?'':'soon'}">${ready?'Open':'Soon'}</span></button></li>`;
      }).join('') + `</ul></div>`;
    }).join('') + `</div>`;
  root.querySelectorAll('[data-sd]:not([disabled])').forEach(b=> b.onclick = ()=> sdOpen(b.dataset.sd));
}

function sdOpen(id, sim=0){
  sd.view = 'prob'; sd.id = id; sd.sim = sim; sd.k = 0; sd.sec = 0; sd.sel = null;
  store.set('lr.sd.last', id);
  renderDesign();
  const s = $('#sd'); if(s) s.scrollTop = 0;
}

function sdRenderProb(){
  const P = sdProb(), root = $('#sd');
  root.className = 'sd view-prob';
  const i = SD_CATALOG.findIndex(c=>c.id===sd.id);
  const ready = SD_CATALOG.filter(c=>SD_PROBLEMS[c.id]);
  const ri = ready.findIndex(c=>c.id===sd.id);
  root.innerHTML = `
  <section class="panel sd-sim" aria-label="Simulation">
    <div class="desc-nav"><button type="button" class="link-btn" id="sd-back">← All problems</button><span class="spacer"></span>
      <button type="button" class="ghost sm" id="sd-prev" ${ri>0?'':'disabled'} aria-label="Previous problem">‹</button><button type="button" class="ghost sm" id="sd-next" ${ri<ready.length-1?'':'disabled'} aria-label="Next problem">›</button></div>
    <div class="sd-head"><h1 class="desc-title">${esc(P.title)}</h1><span class="sd-meta">${P.like?'like '+esc(P.like)+' · ':''}${esc(P.level)} · ${esc(P.focus)}</span><p class="sd-sum">${sdFmt(P.summary)}</p></div>
    <div class="sd-scen" role="tablist" aria-label="Scenario">${P.sim.map((s,j)=>`<button role="tab" class="chip" data-scen="${j}" aria-pressed="${j===sd.sim}" aria-selected="${j===sd.sim}">${esc(s.title)}</button>`).join('')}</div>
    <div class="sd-canvas" id="sd-canvas"></div>
    <div class="sd-cap" id="sd-cap" aria-live="polite"></div>
    <div class="sd-ctl">
      <button type="button" class="btn" id="sd-restart" title="Back to the start (R)">Restart</button>
      <button type="button" class="btn" id="sd-bk" title="Back one step (Left arrow)">Back</button>
      <button type="button" class="btn" id="sd-play" title="Play every step">Play</button>
      <button type="button" class="btn primary" id="sd-fw" title="Next step (Right arrow)">Next</button>
    </div>
    <ol class="sd-steps" id="sd-steps"></ol>
  </section>
  <section class="panel sd-walk" aria-label="Interview walkthrough">
    <div class="desc-tabs" role="tablist" aria-label="Walkthrough">${SD_SECTIONS.map(([k,t],j)=>`<button role="tab" data-sec="${j}" aria-selected="${j===sd.sec}">${esc(t)}</button>`).join('')}</div>
    <div class="desc-body sd-body" id="sd-body"></div>
  </section>`;
  $('#sd-back').onclick = ()=>{ sd.view = 'list'; renderDesign(); };
  $('#sd-prev').onclick = ()=> ri>0 && sdOpen(ready[ri-1].id);
  $('#sd-next').onclick = ()=> ri<ready.length-1 && sdOpen(ready[ri+1].id);
  root.querySelectorAll('[data-scen]').forEach(b=> b.onclick = ()=> sdScenario(+b.dataset.scen));
  root.querySelectorAll('[data-sec]').forEach(b=> b.onclick = ()=>{ sd.sec = +b.dataset.sec; sdRenderWalk(); });
  $('#sd-fw').onclick = ()=>{ sdPause(); sdGo(sd.k+1, true); };
  $('#sd-bk').onclick = ()=>{ sdPause(); sdGo(sd.k-1, false); };
  $('#sd-restart').onclick = ()=>{ sdPause(); sdGo(0, false); };
  $('#sd-play').onclick = ()=> sd.play ? sdPause() : sdPlay();
  sdGo(sd.k, false);
  sdRenderWalk();
}

function sdScenario(j, play){
  sdStop(); sd.sim = j; sd.k = 0;
  document.querySelectorAll('#sd [data-scen]').forEach(b=>{ const on = +b.dataset.scen===j; b.setAttribute('aria-pressed', on); b.setAttribute('aria-selected', on); });
  sdGo(0, false); sdSyncPlay();
  if(play) sdPlay();
}
function sdPlay(){
  const S = sdProb().sim[sd.sim];
  if(sd.k >= S.step.length) sdGo(0, false);
  sdGo(sd.k+1, true);
  sd.play = setInterval(()=>{ if(sd.k >= S.step.length) return sdPause(); sdGo(sd.k+1, true); }, RM ? 2600 : 2900);
  sdSyncPlay();
}
function sdPause(){ if(sd.play){ clearInterval(sd.play); sd.play = null; } sdSyncPlay(); }
function sdSyncPlay(){ const b = $('#sd-play'); if(b) b.textContent = sd.play ? 'Pause' : 'Play'; }

/* The state of the diagram after k steps: which boxes exist, which edges have carried traffic, what each box holds. */
function sdState(S, k){
  const P = sdProb();
  const shown = new Set(S.start || P.node.map(n=>n.id));
  const used = new Map();
  for(let i=0;i<k;i++){ const st = S.step[i]; (st.add||[]).forEach(a=>shown.add(a)); if(st.to && st.from!==st.to) used.set(sdKey(st.from,st.to), st); }
  return {shown, used};
}
const sdKey = (a,b)=> a<b ? a+'|'+b : b+'|'+a;

function sdGo(k, animate){
  const P = sdProb(), S = P.sim[sd.sim], n = S.step.length;
  sd.k = Math.max(0, Math.min(n, k));
  if(sd.anim){ cancelAnimationFrame(sd.anim); sd.anim = null; }
  const st = sd.k ? S.step[sd.k-1] : null;
  sdDraw(S, st, animate && !RM);
  const cap = $('#sd-cap');
  cap.innerHTML = st
    ? `<div class="sd-count">Step <b>${sd.k}</b> of ${n}${st.to && st.from!==st.to ? ` · <span class="sd-hop">${esc(sdLabel(st.from))} → ${esc(sdLabel(st.to))}</span>` : ` · <span class="sd-hop">${esc(sdLabel(st.from))}</span>`}</div><p>${sdFmt(st.say)}</p>${st.code?`<pre class="sd-code">${esc(st.code)}</pre>`:''}`
    : `<div class="sd-count">${esc(S.title)} · ${n} steps</div><p>${sdFmt(S.intro || 'Press Next to send the first request.')}</p>`;
  if(sd.k===n && n){ cap.innerHTML += `<p class="sd-done">${sdFmt(S.outro || 'That is the whole path. Try another scenario above, or open the walkthrough on the right.')}</p>`; }
  $('#sd-bk').disabled = sd.k===0; $('#sd-restart').disabled = sd.k===0;
  $('#sd-fw').disabled = sd.k===n;
  $('#sd-fw').textContent = sd.k===0 ? 'Start' : 'Next';
  $('#sd-steps').innerHTML = S.step.map((s,i)=>`<li class="${i<sd.k-1?'done':i===sd.k-1?'on':''}"><button type="button" data-k="${i+1}"><span class="sd-n">${i+1}</span><span>${sdFmt(s.msg || sdLabel(s.from))}</span></button></li>`).join('');
  $('#sd-steps').querySelectorAll('[data-k]').forEach(b=> b.onclick = ()=>{ sdPause(); sdGo(+b.dataset.k, +b.dataset.k===sd.k+1); });
  const on = $('#sd-steps li.on'); if(on && on.scrollIntoView && !animate) on.scrollIntoView({block:'nearest'});
}
function sdLabel(id){ const n = sdProb().node.find(n=>n.id===id); return n ? n.label : id; }

/* Where the line between two box centres leaves box a. */
function sdClip(a, b){
  const dx = b.x-a.x, dy = b.y-a.y; if(!dx && !dy) return {x:a.x, y:a.y};
  const sx = dx ? (NW/2+4)/Math.abs(dx) : Infinity, sy = dy ? (NH/2+4)/Math.abs(dy) : Infinity, s = Math.min(sx, sy);
  return {x:a.x+dx*s, y:a.y+dy*s};
}

function sdShape(n){
  const x = n.x-NW/2, y = n.y-NH/2;
  if(n.kind==='db') return `<path class="sd-box" d="M${x},${y+8} a${NW/2},8 0 0 1 ${NW},0 v${NH-16} a${NW/2},8 0 0 1 ${-NW},0 z"/><path class="sd-rim" d="M${x},${y+8} a${NW/2},8 0 0 0 ${NW},0"/>`;
  if(n.kind==='queue' || n.kind==='stream') return `<rect class="sd-box" x="${x}" y="${y}" width="${NW}" height="${NH}" rx="10"/>`+[0,1,2].map(i=>`<line class="sd-rim" x1="${x+NW-30+i*8}" y1="${y+10}" x2="${x+NW-30+i*8}" y2="${y+NH-10}"/>`).join('');
  if(n.kind==='store') return `<path class="sd-box" d="M${x+10},${y} h${NW-30} l20,20 v${NH-30} a10,10 0 0 1 -10,10 h${-NW+20} a10,10 0 0 1 -10,-10 v${-NH+20} a10,10 0 0 1 10,-10 z"/><path class="sd-rim" d="M${x+NW-20},${y} v20 h20"/>`;
  if(n.kind==='client') return `<rect class="sd-box" x="${x}" y="${y}" width="${NW}" height="${NH}" rx="10"/><line class="sd-rim" x1="${x}" y1="${y+12}" x2="${x+NW}" y2="${y+12}"/>`;
  if(n.kind==='ext') return `<rect class="sd-box ext" x="${x}" y="${y}" width="${NW}" height="${NH}" rx="10"/>`;
  return `<rect class="sd-box" x="${x}" y="${y}" width="${NW}" height="${NH}" rx="${n.kind==='lb'||n.kind==='gateway'?28:10}"/>`;
}

function sdDraw(S, st, animate){
  const P = sdProb(), {shown, used} = sdState(S, sd.k);
  const N = Object.fromEntries(P.node.map(n=>[n.id,n]));
  const activeEdge = st && st.to && st.from!==st.to ? sdKey(st.from, st.to) : null;
  const hot = new Set(st ? [st.from, st.to].filter(Boolean) : []);
  let fly = null;
  let h = `<svg class="sd-svg" viewBox="0 0 ${SD_W} ${SD_H}" role="img" aria-label="Architecture of ${esc(P.title)}"><defs><marker id="sd-ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="sd-ahd"/></marker></defs>`;
  P.edge.forEach(([a,b])=>{
    if(!shown.has(a) || !shown.has(b)) return;
    const A = N[a], B = N[b], p = sdClip(A,B), q = sdClip(B,A), key = sdKey(a,b);
    const cls = key===activeEdge ? 'on' : used.has(key) ? 'used' : '';
    h += `<line class="sd-edge ${cls}" x1="${p.x}" y1="${p.y}" x2="${q.x}" y2="${q.y}"/>`;
  });
  P.node.forEach(n=>{
    if(!shown.has(n.id)) return;
    const isNew = st && (st.add||[]).includes(n.id);
    const cls = [hot.has(n.id)?'hot':'', sd.sel===n.id?'sel':'', isNew && animate?'new':'', n.kind==='ext'?'ext':''].join(' ');
    h += `<g class="sd-node ${cls}" data-node="${n.id}" tabindex="0" role="button" aria-label="${esc(n.label)}, ${esc(SD_KIND[n.kind]||n.kind)}">${sdShape(n)}<text class="sd-lbl" x="${n.x-(n.kind==='queue'||n.kind==='stream'?12:0)}" y="${n.y+(n.kind==='db'?7:4)}">${esc(n.label)}</text><text class="sd-kind" x="${n.x-(n.kind==='queue'||n.kind==='stream'?12:0)}" y="${n.y+(n.kind==='db'?24:21)}">${esc(SD_KIND[n.kind]||n.kind)}</text></g>`;
  });
  /* the message of the current step: a packet on the edge, or a note under a box that is working */
  if(st){
    const A = N[st.from], B = st.to ? N[st.to] : null;
    if(B && st.from!==st.to){
      const p = sdClip(A,B), q = sdClip(B,A);
      h += `<line class="sd-flow" x1="${p.x}" y1="${p.y}" x2="${q.x}" y2="${q.y}" marker-end="url(#sd-ah)"/>`;
      const mx = (p.x+q.x)/2, my = (p.y+q.y)/2, vert = Math.abs(q.x-p.x) < Math.abs(q.y-p.y);
      h += `<g class="sd-work" transform="translate(${mx},${my})">${sdTag(st.msg, vert ? 0 : -1, vert)}</g>`;
      if(animate) h += `<circle class="sd-dot" id="sd-pkt" r="7" cx="${p.x}" cy="${p.y}"/>`;
      fly = [p, q];
    } else if(st.msg){
      h += `<g class="sd-work" transform="translate(${A.x},${A.y+NH/2+18})">${sdTag(st.msg, 0)}</g>`;
    }
  }
  h += `</svg>`;
  const c = $('#sd-canvas');
  c.innerHTML = h + `<div class="sd-note" id="sd-note"${sd.sel?'':' hidden'}></div><p class="sd-hint">Click any box to see what it does.</p>`;
  if(fly) sdFly(fly[0], fly[1]);
  c.querySelectorAll('[data-node]').forEach(g=>{ const f = ()=>{ sd.sel = sd.sel===g.dataset.node ? null : g.dataset.node; sdDraw(S, st, false); };
    g.onclick = f; g.onkeydown = e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); f(); } }; });
  if(sd.sel){ const n = N[sd.sel]; if(n) $('#sd-note').innerHTML = `<div class="sd-note-h"><b>${esc(n.label)}</b><span>${esc(SD_KIND[n.kind]||n.kind)}</span><button type="button" class="link-btn" id="sd-note-x" aria-label="Close">Close</button></div><p>${sdFmt(n.note||'')}</p>`; const x = $('#sd-note-x'); if(x) x.onclick = ()=>{ sd.sel = null; sdDraw(S, st, false); }; }
}
/* A text label in a rounded box, sized by its length (mono font). */
function sdTag(msg, dir, side){
  const t = String(msg||'').replace(/[`*]/g,''); if(!t) return '';
  const w = Math.min(380, t.length*8.4+20), y = dir>0 ? 14 : dir<0 ? -36 : -13, x = side ? 12 : -w/2;
  return `<rect x="${x}" y="${y}" width="${w}" height="26" rx="6"/><text x="${x+w/2}" y="${y+18}">${esc(t)}</text>`;
}
/* A dot travels the edge from sender to receiver, then fades out at the arrowhead. */
function sdFly(p, q){
  const g = $('#sd-pkt'); if(!g) return;
  const t0 = performance.now(), D = 800;
  const tick = t=>{ const k = Math.min(1,(t-t0)/D), e = k<.5 ? 2*k*k : 1-Math.pow(-2*k+2,2)/2;
    g.setAttribute('cx', p.x+(q.x-p.x)*e); g.setAttribute('cy', p.y+(q.y-p.y)*e);
    if(k<1) sd.anim = requestAnimationFrame(tick); else { sd.anim = null; g.classList.add('gone'); } };
  sd.anim = requestAnimationFrame(tick);
}

/* ---------- the interview walkthrough ---------- */
function sdList(items, cls){ return items && items.length ? `<ul class="sd-ul ${cls||''}">${items.map(t=>`<li>${sdFmt(t)}</li>`).join('')}</ul>` : ''; }
function sdWatch(simId, label){
  const P = sdProb(), j = P.sim.findIndex(s=>s.id===simId); if(j<0) return '';
  return `<button type="button" class="sd-watch" data-watch="${j}">${esc(label || 'Watch it: '+P.sim[j].title)}</button>`;
}
function sdRenderWalk(){
  const P = sdProb(), W = P.walk, key = SD_SECTIONS[sd.sec][0];
  document.querySelectorAll('#sd [data-sec]').forEach(b=> b.setAttribute('aria-selected', +b.dataset.sec===sd.sec));
  let h = '';
  if(key==='req'){
    h += `<p class="sd-lead">${sdFmt(W.req.intro)}</p>`;
    h += `<h3 class="desc-h">Functional requirements</h3><p class="sd-mini">What users can do. Keep it to the core three or four.</p>${sdList(W.req.functional)}`;
    h += `<h3 class="desc-h">Non-functional requirements</h3><p class="sd-mini">The qualities that shape the design. Put a number on each one you can.</p>${sdList(W.req.nonfunctional)}`;
    if(W.req.out) h += `<h3 class="desc-h">Out of scope</h3><p class="sd-mini">Say these out loud so the interviewer knows you thought of them.</p>${sdList(W.req.out,'muted')}`;
    if(W.req.numbers) h += `<h3 class="desc-h">Back of the envelope</h3>${sdList(W.req.numbers,'nums')}`;
  } else if(key==='api'){
    h += `<h3 class="desc-h">Core entities</h3><p class="sd-mini">The nouns of the system. Name them first; add fields as the design needs them.</p><div class="sd-ents">` +
      W.entities.map(e=>`<div class="sd-ent"><b>${esc(e.name)}</b><code>${esc(e.fields)}</code>${e.why?`<p>${sdFmt(e.why)}</p>`:''}</div>`).join('') + `</div>`;
    h += `<h3 class="desc-h">API</h3><p class="sd-mini">One endpoint per functional requirement is a good default.</p>` +
      W.api.map(a=>`<div class="sd-api"><div class="sd-ep"><span class="sd-verb v-${a.method.toLowerCase()}">${esc(a.method)}</span><code>${esc(a.path)}</code></div>${a.body?`<pre class="sd-code">${esc(a.body)}</pre>`:''}${a.returns?`<div class="sd-ret">Returns <code>${esc(a.returns)}</code></div>`:''}${a.note?`<p>${sdFmt(a.note)}</p>`:''}</div>`).join('');
  } else if(key==='hld'){
    h += `<p class="sd-lead">Build the design one requirement at a time. Each step below adds only what that requirement needs, and you can watch the request path in the simulation.</p>`;
    h += W.hld.map((s,i)=>`<div class="sd-hld"><div class="sd-hld-h"><span class="sd-n">${i+1}</span><h3>${esc(s.title)}</h3></div>${(s.text||[]).map(p=>`<p>${sdFmt(p)}</p>`).join('')}${s.sim?sdWatch(s.sim):''}</div>`).join('');
  } else if(key==='deep'){
    h += `<p class="sd-lead">The interviewer will push on the hardest parts. For each one, show that you know the weaker options and why the stronger one wins.</p>`;
    h += W.deep.map((d,i)=>`<div class="sd-deep"><h3>${i+1}. ${esc(d.q)}</h3>${d.why?`<p class="sd-mini">${sdFmt(d.why)}</p>`:''}<div class="sd-opts">` +
      d.option.map(o=>`<div class="sd-opt g-${o.grade.toLowerCase()}"><div class="sd-opt-h"><span class="sd-grade">${esc(o.grade)}</span><b>${esc(o.name)}</b></div><p>${sdFmt(o.text)}</p>${o.sim?sdWatch(o.sim):''}</div>`).join('') + `</div></div>`).join('');
  } else if(key==='say'){
    h += `<p class="sd-lead">A typical round is 45 minutes. Here is how to spend it on this problem, and what to say at each step.</p><ol class="sd-plan">` +
      W.say.plan.map(s=>`<li><div class="sd-plan-h"><b>${esc(s.title)}</b><span>${esc(s.time)}</span></div><p>${sdFmt(s.text)}</p>${s.line?`<blockquote>${sdFmt(s.line)}</blockquote>`:''}</li>`).join('') + `</ol>`;
    if(W.say.follow) h += `<h3 class="desc-h">Follow-up questions to expect</h3><div class="sd-qa">` + W.say.follow.map(f=>`<details><summary>${sdFmt(f.q)}</summary><p>${sdFmt(f.a)}</p></details>`).join('') + `</div>`;
    if(W.say.traps) h += `<h3 class="desc-h">Common mistakes</h3>${sdList(W.say.traps,'traps')}`;
  }
  const body = $('#sd-body'); body.innerHTML = h; body.scrollTop = 0;
  body.querySelectorAll('[data-watch]').forEach(b=> b.onclick = ()=>{ sdScenario(+b.dataset.watch, true); const c = $('#sd-canvas'); if(c && innerWidth<=980) c.scrollIntoView({behavior:RM?'auto':'smooth', block:'center'}); });
}

/* keyboard: arrows step, R restarts */
function sdKeys(e){
  if(sd.view!=='prob' || e.altKey||e.ctrlKey||e.metaKey) return;
  if(e.target.closest && e.target.closest('input, textarea, summary')) return;
  if(e.key==='ArrowRight'){ e.preventDefault(); sdPause(); sdGo(sd.k+1, true); }
  else if(e.key==='ArrowLeft'){ e.preventDefault(); sdPause(); sdGo(sd.k-1, false); }
  else if(e.key==='r'||e.key==='R'){ sdPause(); sdGo(0, false); }
}
