/* 12-design.js: System Design mode. A list of interview problems, and for each one a live step-through
   simulation of requests moving through the architecture, next to an interview walkthrough.
   Problems are data (content/design/*.toml, injected by build.py as SD_CATALOG and SD_PROBLEMS). */
const sd = { view:'list', id:null, sim:0, k:0, sec:0, play:null, anim:null, sel:null, pending:0, answers:{}, deepPick:{}, keepScroll:false, full:false, mode:'watch' };
const SD_GRADE = {Weak:0, Good:1, Strong:2};
const SD_SECTIONS = [['req','Requirements'],['api','Entities and API'],['hld','Design'],['deep','Deep dives'],['say','Interview plan']];
const SD_KIND = {client:'client', lb:'load balancer', gateway:'API gateway', service:'service', cache:'cache', db:'database', queue:'queue', store:'object storage', cdn:'CDN', worker:'worker', search:'search index', ext:'external', stream:'stream'};
const SD_W = 1000, SD_H = 520, NW = 150, NH = 62, SD_DEPTH = 9;
/* glossary terms become word-boundary patterns, longest first so `API gateway` wins over `API` */
const sdRx = (ms, fl)=> ms.length ? new RegExp('(^|[^A-Za-z0-9])(' + ms.map(m=>m.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|') + ')(?![A-Za-z0-9])', fl) : null;
/* glossary spellings: ALL-CAPS ones (GET, TTL, CDN) must match exactly, so the verb `get` is not mistaken for GET */
SD_GLOSSARY.forEach(g=>{ const ms = g.match||[g.term], up = ms.filter(m=>m===m.toUpperCase() && /[A-Z]/.test(m)), lo = ms.filter(m=>!up.includes(m));
  const a = sdRx(up, ''), b = sdRx(lo, 'i'); g.re = { test: t => !!((a && a.test(t)) || (b && b.test(t))) }; });
let sdResizeT = 0;
window.addEventListener('resize', ()=>{ clearTimeout(sdResizeT); sdResizeT = setTimeout(()=>{ if(mode==='design' && sd.view==='prob' && !sd.pending) sdGo(sd.k, false); }, 150); });

/* `code` and **bold** inside content strings */
function sdFmt(s){ return esc(s||'').replace(/`([^`]+)`/g,'<code>$1</code>').replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>'); }
function sdProb(){ return SD_PROBLEMS[sd.id]; }
function sdStop(){ if(typeof plStop==='function') plStop(); if(sd.play){ clearInterval(sd.play); sd.play = null; } if(sd.anim){ cancelAnimationFrame(sd.anim); sd.anim = null; } }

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
  sd.view = 'prob'; sd.id = id; sd.sim = sim; sd.k = 0; sd.sec = 0; sd.sel = null; sd.pending = 0; sd.answers = {};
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
    ${P.play ? `<div class="sd-mode" role="tablist" aria-label="Mode"><button role="tab" data-mode="watch" aria-selected="${sd.mode!=='play'}">Watch a request, step by step</button><button role="tab" data-mode="play" aria-selected="${sd.mode==='play'}">Run it yourself</button></div>` : ''}
    <div id="sd-playground" class="sd-playground" ${sd.mode==='play' && P.play ? '' : 'hidden'}></div>
    <div class="sd-watch-wrap" ${sd.mode==='play' && P.play ? 'hidden' : ''}>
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
    </div>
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
  $('#sd-bk').onclick = ()=>{ sdPause(); if(sd.pending){ sd.pending = 0; return sdGo(sd.k, false); } sdGo(sd.k-1, false); };
  $('#sd-restart').onclick = sdRestart;
  $('#sd-play').onclick = ()=> sd.play ? sdPause() : sdPlay();
  root.querySelectorAll('[data-mode]').forEach(b=> b.onclick = ()=>{ sd.mode = b.dataset.mode; sdStop(); sdRenderProb(); });
  sdGo(sd.k, false);
  if(sd.mode==='play' && P.play) plStart();
  sdRenderWalk();
}

function sdScenario(j, play){
  sdStop(); sd.sim = j; sd.k = 0; sd.pending = 0;
  document.querySelectorAll('#sd [data-scen]').forEach(b=>{ const on = +b.dataset.scen===j; b.setAttribute('aria-pressed', on); b.setAttribute('aria-selected', on); });
  sdGo(0, false); sdSyncPlay();
  if(play) sdPlay();
}
function sdPlay(){
  const S = sdProb().sim[sd.sim];
  if(sd.k >= S.step.length) sdGo(0, false);
  sdGo(sd.k+1, true);
  sd.play = setInterval(()=>{ if(sd.k >= S.step.length || sd.pending) return sdPause(); sdGo(sd.k+1, true); }, RM ? 3200 : 3600);
  sdSyncPlay();
}
function sdPause(){ if(sd.play){ clearInterval(sd.play); sd.play = null; } sdSyncPlay(); }
function sdSyncPlay(){ const b = $('#sd-play'); if(b) b.textContent = sd.play ? 'Pause' : 'Play'; }

/* The state of the diagram after k steps: which boxes exist, which edges have carried traffic, what each box holds. */
function sdState(S, k){
  const P = sdProb();
  /* the diagram builds up: it starts with the first sender, and each step adds the boxes it touches */
  const shown = new Set(sd.full ? P.node.map(n=>n.id) : S.start || (S.step.length ? [S.step[0].from] : []));
  const used = new Map(), data = Object.assign({}, S.data || {});
  for(let i=0;i<k;i++){ const st = S.step[i]; [st.from, st.to, st.who, ...(st.add||[]), ...Object.keys(st.data||{})].filter(Boolean).forEach(a=>shown.add(a)); if(st.to && st.from!==st.to) used.set(sdKey(st.from,st.to), st);
    Object.entries(st.data||{}).forEach(([id,v])=>{ if(v==='') delete data[id]; else data[id] = v; }); }
  const end = k > 0 && k === S.step.length;
  if(end) P.node.forEach(n=>shown.add(n.id));
  return {shown, used, data, end};
}
const sdKey = (a,b)=> a<b ? a+'|'+b : b+'|'+a;

/* Rough time for one step, from the kinds of box at each end. A step can set its own `ms` and `took`, or `wait` for time spent waiting. */
function sdTime(st){
  if(st.wait) return {wait: st.wait};
  if(st.ms !== undefined) return {ms: st.ms, why: st.took || ''};
  const N = Object.fromEntries(sdProb().node.map(n=>[n.id,n])), a = (N[st.from]||{}).kind, b = st.to ? (N[st.to]||{}).kind : a;
  if(!st.to || st.from===st.to) return a==='client' ? {ms:1, why:'work on the device'} : {ms:1, why:'a little work on the same machine'};
  if((a==='client' && b==='cdn') || (a==='cdn' && b==='client')) return {ms:15, why:'a short trip to a nearby CDN server'};
  if(a==='client' || b==='client') return {ms:40, why:'one trip over the internet'};
  if(b==='ext') return {ms:120, why:'a call to an outside service over the internet'};
  if(a==='ext') return {ms:40, why:'a message arriving from outside, over the internet'};
  const T = {cache:[1,'an in-memory lookup or write (like Redis)'], db:[5,'an indexed database read or write'], queue:[3,'adding a message to a queue'], stream:[3,'appending an event to a stream'],
    store:[30,'reading or writing object storage'], search:[20,'a search index query'], cdn:[30,'the CDN fetching a copy from our servers']};
  if(T[b]) return {ms:T[b][0], why:T[b][1]};
  return {ms:1, why:'a hop between servers in the same data centre'};
}
function sdMsFmt(ms){ return ms >= 1000 ? (Math.round(ms/100)/10)+' s' : ms+' ms'; }
function sdTotal(S, k){ let t = 0; for(let i=0;i<k;i++){ const x = sdTime(S.step[i]); if(!x.wait) t += x.ms; } return t; }
function sdToolsFor(id){ const n = sdProb().node.find(n=>n.id===id); return n && n.tools ? n.tools : ''; }

const sdAkey = (k)=> sd.id+'|'+sd.sim+'|'+k;
function sdGo(k, animate){
  const P = sdProb(), S = P.sim[sd.sim], n = S.step.length;
  k = Math.max(0, Math.min(n, k));
  if(sd.anim){ cancelAnimationFrame(sd.anim); sd.anim = null; }
  /* a question before this step: ask it first, and only move on once it is answered */
  const nx = S.step[k-1];
  if(k === sd.k+1 && nx && nx.ask && !(sdAkey(k) in sd.answers)){ sd.pending = k; sdPause(); return sdAsk(S, nx); }
  sd.pending = 0; sd.k = k;
  const st = sd.k ? S.step[sd.k-1] : null;
  sdDraw(S, st, animate && !RM);
  const cap = $('#sd-cap');
  if(st){
    const words = sdWords(S, sd.k);
    cap.innerHTML = `<div class="sd-count">Step <b>${sd.k}</b> of ${n}${st.to && st.from!==st.to ? ` · <span class="sd-hop">${esc(sdLabel(st.from))} → ${esc(sdLabel(st.to))}</span>` : ` · <span class="sd-hop">${esc(sdLabel(st.from))}</span>`}</div>`
      + (st.ask && sdAkey(sd.k) in sd.answers ? sdAskResult(st, sd.answers[sdAkey(sd.k)]) : '')
      + (st.talk ? `<p class="sd-talk"><b>${esc(sdLabel(st.who||st.from))}:</b> ${sdFmt(st.talk)}</p>` : '')
      + `<p>${sdFmt(st.say)}</p>${st.code?`<pre class="sd-code">${esc(st.code)}</pre>`:''}`
      + sdFacts(S, st)
      + (words.length ? `<dl class="sd-words"><span class="sd-words-h">Words to know</span>${words.map(([t,d])=>`<div><dt>${esc(t)}</dt><dd>${sdFmt(d)}</dd></div>`).join('')}</dl>` : '');
  } else {
    cap.innerHTML = `<div class="sd-count">${esc(S.title)} · ${n} steps${sdAsks(S) ? ` · ${sdAsks(S)} guesses along the way` : ''}</div><p>${sdFmt(S.intro || 'Press Start to send the first request.')}</p>`
      + (P.analogy && sd.sim===0 ? `<div class="sd-analogy"><b>In everyday terms</b><p>${sdFmt(P.analogy)}</p></div>` : '');
  }
  if(sd.k===n && n){
    const asks = S.step.map((s,i)=>s.ask ? sd.answers[sdAkey(i+1)] : undefined).filter(v=>v!==undefined);
    const right = S.step.filter((s,i)=>s.ask && sd.answers[sdAkey(i+1)]===s.ask.answer).length;
    cap.innerHTML += `<p class="sd-whole-note">The diagram now shows the <b>whole architecture</b>: the lit links are the path you just followed, the faint ones are used by the other scenarios.</p><div class="sd-done"><p>${sdFmt(S.outro || 'That is the whole path. Try another scenario above, or open the walkthrough on the right.')}</p>${asks.length ? `<p class="sd-score">You guessed <b>${right} of ${asks.length}</b> right${right===asks.length ? '. Nicely done.' : '. Press Restart to try the questions again.'}</p>` : ''}</div>` + sdBudget(S);
  }
  sdButtons(n);
  $('#sd-steps').innerHTML = S.step.map((s,i)=>`<li class="${i<sd.k-1?'done':i===sd.k-1?'on':''}"><button type="button" data-k="${i+1}"><span class="sd-n">${i+1}</span><span>${sdFmt(s.msg || sdLabel(s.from))}</span>${s.ask?'<span class="sd-q" title="A question to guess">?</span>':''}</button></li>`).join('');
  $('#sd-steps').querySelectorAll('[data-k]').forEach(b=> b.onclick = ()=>{ sdPause(); sdGo(+b.dataset.k, +b.dataset.k===sd.k+1); });
  sdReveal();
}
/* Two facts under every step: how long it takes, and which real products do this job. */
function sdFacts(S, st){
  const t = sdTime(st), tot = sdTotal(S, sd.k), box = st.to && st.from!==st.to ? st.to : st.from, tools = sdToolsFor(box);
  const time = t.wait ? `<div class="sd-fact"><span class="sd-fact-h">Time</span><span><b>waits ${esc(t.wait)}</b>, not counted in the total</span><span class="sd-tot">Total so far <b>${sdMsFmt(tot)}</b></span></div>`
    : `<div class="sd-fact"><span class="sd-fact-h">Time</span><span><b>about ${sdMsFmt(t.ms)}</b>${t.why?`: ${esc(t.why)}`:''}</span><span class="sd-tot">Total so far <b>${sdMsFmt(tot)}</b></span></div>`;
  const real = tools ? `<div class="sd-fact"><span class="sd-fact-h">Real tools</span><span><b>${esc(sdLabel(box))}</b>: ${esc(tools)}</span></div>` : '';
  return `<div class="sd-facts">${time}${real}</div>`;
}
/* At the end: every step's time in one list, and the total. */
function sdBudget(S){
  const rows = S.step.map((st,i)=>{ const t = sdTime(st); return `<tr><td>${i+1}</td><td>${esc(sdLabel(st.from))}${st.to && st.to!==st.from ? ' → '+esc(sdLabel(st.to)) : ''}</td><td>${t.wait ? 'waits '+esc(t.wait) : sdMsFmt(t.ms)}</td></tr>`; }).join('');
  return `<details class="sd-budget"><summary>Time budget: about <b>${sdMsFmt(sdTotal(S, S.step.length))}</b> in total. Show every step</summary><table><thead><tr><th>#</th><th>Step</th><th>Time</th></tr></thead><tbody>${rows}</tbody></table><p class="sd-mini">Rough numbers for a quick estimate: about 40 ms for a trip over the internet, 1 ms between servers in one data centre, 1 ms for an in-memory cache, about 5 ms for an indexed database query. Waiting time is not counted.</p></details>`;
}
/* keep the diagram and the words about it on screen together */
function sdReveal(){
  const cap = $('#sd-cap'), cv = $('#sd-canvas'), pane = $('.sd-sim'); if(!cap || !cv || !pane || innerWidth<=980) return;
  const pr = pane.getBoundingClientRect(), ctl = $('.sd-ctl').getBoundingClientRect().height;
  const top = cv.getBoundingClientRect().top - pr.top, bottom = cap.getBoundingClientRect().bottom - pr.top;
  if(bottom > pane.clientHeight - ctl) pane.scrollTop += Math.min(top - 8, bottom - (pane.clientHeight - ctl) + 8);
}
function sdButtons(n){
  $('#sd-bk').disabled = sd.k===0 && !sd.pending; $('#sd-restart').disabled = sd.k===0 && !sd.pending;
  $('#sd-fw').disabled = sd.k===n || !!sd.pending;
  $('#sd-fw').textContent = sd.k===0 ? 'Start' : 'Next';
}
function sdAsks(S){ return S.step.filter(s=>s.ask).length; }
/* Guess first: the question replaces the caption, with the diagram frozen just before the step. */
function sdAsk(S, st){
  const A = st.ask, cap = $('#sd-cap');
  cap.innerHTML = `<div class="sd-ask"><div class="sd-ask-h">Guess before you look</div><p class="sd-ask-q">${sdFmt(A.q)}</p><div class="sd-ask-opts">${A.options.map((o,i)=>`<button type="button" class="sd-opt-btn" data-a="${i}">${sdFmt(o)}</button>`).join('')}</div></div>`;
  cap.querySelectorAll('[data-a]').forEach(b=> b.onclick = ()=>{ sd.answers[sdAkey(sd.pending)] = +b.dataset.a; const k = sd.pending; sd.pending = 0; sdGo(k, true); });
  sdButtons(S.step.length);
  const f = cap.querySelector('[data-a]'); if(f) f.focus({preventScroll:true});
  sdReveal();
}
function sdAskResult(st, pick){
  const A = st.ask, ok = pick===A.answer;
  return `<div class="sd-ask-res ${ok?'ok':'no'}"><b>${ok?'Right.':'Not quite.'}</b> ${ok?'':`You picked “${sdFmt(A.options[pick])}”. The answer is “${sdFmt(A.options[A.answer])}”. `}${sdFmt(A.why||'')}</div>`;
}
/* Glossary terms that appear in this step's text and were not already explained earlier in the scenario. */
function sdWords(S, k){
  if(typeof SD_GLOSSARY==='undefined') return [];
  const seen = new Set(), text = st => (st.say||'')+' '+(st.talk||'')+' '+(st.msg||'');
  const find = t => SD_GLOSSARY.filter(g=> g.re.test(t));
  for(let i=0;i<k-1;i++) find(text(S.step[i])).forEach(g=>seen.add(g.term));
  return find(text(S.step[k-1])).filter(g=>!seen.has(g.term)).slice(0,3).map(g=>[g.term, g.means]);
}
function sdLabel(id){ const n = sdProb().node.find(n=>n.id===id); return n ? n.label : id; }

/* Where the line between two box centres leaves box a. */
function sdClip(a, b){
  const dx = b.x-a.x, dy = b.y-a.y; if(!dx && !dy) return {x:a.x, y:a.y};
  const sx = dx ? (NW/2+4)/Math.abs(dx) : Infinity, sy = dy ? (NH/2+(dy>0?SD_DEPTH+4:4))/Math.abs(dy) : Infinity, s = Math.min(sx, sy);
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

/* A box drawn as a raised block: a soft shadow on the floor, a coloured side face, then the top face. */
function sdBlock(n){
  const face = sdShape(n), solid = cls => face.replace(/<(line|path)[^>]*class="sd-rim"[^>]*\/>/g,'').replace(/class="sd-box( ext)?"/g, `class="${cls}"`);
  return `<g class="sd-sh" transform="translate(4,${SD_DEPTH+8})">${solid('sd-shp')}</g><g transform="translate(0,${SD_DEPTH})">${solid('sd-side')}</g>`;
}
function sdDraw(S, st, animate){
  const P = sdProb(), {shown, used, data, end} = sdState(S, sd.k), prev = sd.k ? sdState(S, sd.k-1).shown : shown;
  const changed = new Set(st ? Object.keys(st.data||{}) : []);
  const N = Object.fromEntries(P.node.map(n=>[n.id,n]));
  const activeEdge = st && st.to && st.from!==st.to ? sdKey(st.from, st.to) : null;
  const hot = new Set(st ? [st.from, st.to].filter(Boolean) : []);
  let fly = null;
  let h = `<svg class="sd-svg" viewBox="0 0 ${SD_W} ${SD_H}" role="img" aria-label="Architecture of ${esc(P.title)}"><defs><marker id="sd-ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="sd-ahd"/></marker><radialGradient id="sd-orb" cx="35%" cy="32%" r="70%"><stop offset="0" class="sd-o0"/><stop offset=".45" class="sd-o1"/><stop offset="1" class="sd-o2"/></radialGradient></defs>`;
  P.edge.forEach(([a,b])=>{
    if(!shown.has(a) || !shown.has(b)) return;
    if(!sd.full && !end && !used.has(sdKey(a,b)) && sdKey(a,b)!==activeEdge) return;
    const A = N[a], B = N[b], p = sdClip(A,B), q = sdClip(B,A), key = sdKey(a,b);
    const cls = key===activeEdge ? 'on' : used.has(key) ? 'used' : '';
    h += `<line class="sd-pipe ${cls}" x1="${p.x}" y1="${p.y}" x2="${q.x}" y2="${q.y}"/><line class="sd-edge ${cls}" x1="${p.x}" y1="${p.y}" x2="${q.x}" y2="${q.y}"/>`;
  });
  P.node.forEach(n=>{
    if(!shown.has(n.id)) return;
    const isNew = !sd.full && st && !prev.has(n.id);
    const cls = [hot.has(n.id)?'hot':'', sd.sel===n.id?'sel':'', isNew && animate?'new':'', n.kind==='ext'?'ext':''].join(' ');
    h += `<g class="sd-node k-${n.kind} ${cls}" data-node="${n.id}" tabindex="0" role="button" aria-label="${esc(n.label)}, ${esc(SD_KIND[n.kind]||n.kind)}">${sdBlock(n)}<g class="sd-top">${sdShape(n)}<text class="sd-lbl" x="${n.x-(n.kind==='queue'||n.kind==='stream'?12:0)}" y="${n.y+(n.kind==='db'?7:4)}">${esc(n.label)}</text><text class="sd-kind" x="${n.x-(n.kind==='queue'||n.kind==='stream'?12:0)}" y="${n.y+(n.kind==='db'?24:21)}">${esc(SD_KIND[n.kind]||n.kind)}</text></g></g>`;
  });
  /* what each box is holding right now: a counter value, a row, a cache entry */
  P.node.forEach(n=>{
    if(!shown.has(n.id) || !data[n.id]) return;
    const lines = String(data[n.id]).split('\n').slice(0,3), w = Math.min(260, Math.max(...lines.map(l=>l.length))*7.6+16), hgt = lines.length*17+8;
    const y = n.y+NH/2+SD_DEPTH+(n.kind==='db'?2:5);
    h += `<g class="sd-data${changed.has(n.id)?' fresh':''}"><rect x="${n.x-w/2}" y="${y}" width="${w}" height="${hgt}" rx="6"/>${lines.map((l,i)=>`<text x="${n.x}" y="${y+17+i*17}">${esc(l)}</text>`).join('')}</g>`;
  });
  /* the message of the current step: a packet on the edge, or a note under a box that is working */
  if(st){
    const A = N[st.from], B = st.to ? N[st.to] : null;
    if(B && st.from!==st.to){
      const p = sdClip(A,B), q = sdClip(B,A);
      h += `<line class="sd-flow" x1="${p.x}" y1="${p.y}" x2="${q.x}" y2="${q.y}" marker-end="url(#sd-ah)"/>`;
      const mx = (p.x+q.x)/2, my = (p.y+q.y)/2, vert = Math.abs(q.x-p.x) < Math.abs(q.y-p.y);
      h += `<g class="sd-work" id="sd-chip" transform="translate(${animate?p.x:mx},${animate?p.y:my})">${sdTag(st.msg, vert ? 0 : -1, vert)}</g>`;
      if(animate) h += `<circle class="sd-dot" id="sd-pkt" r="9" cx="${p.x}" cy="${p.y}" fill="url(#sd-orb)"/>`;
      fly = [p, q];
    } else if(st.msg){
      h += `<g class="sd-work${animate?' pop':''}" transform="translate(${A.x},${A.y-NH/2-22})">${sdTag(st.msg, 0)}</g>`;
    }
  }
  h += `</svg>`;
  const c = $('#sd-canvas');
  c.innerHTML = `<div class="sd-stage"><div class="sd-floor" aria-hidden="true"></div>${h}<div class="sd-bubble" id="sd-bubble" hidden></div></div><div class="sd-note" id="sd-note"${sd.sel?'':' hidden'}></div><div class="sd-clock" aria-live="off">${st ? `<b>${sdMsFmt(sdTotal(S, sd.k))}</b> ${end ? 'in total' : 'so far'}` : 'Press Start'}</div>${end && !sd.full ? '<div class="sd-whole">The whole architecture</div>' : ''}<p class="sd-hint">Boxes appear as the request reaches them. Click any box to see what it does. <button type="button" class="link-btn" id="sd-full">${sd.full ? 'Build it step by step' : 'Show the whole design'}</button></p>`;
  $('#sd-full').onclick = ()=>{ sd.full = !sd.full; sdDraw(S, st, false); };
  if(fly) sdFly(fly[0], fly[1]);
  sdBubble(st, N, animate);
  /* on narrow screens the diagram scrolls sideways: keep the action in view */
  if(st && c.scrollWidth > c.clientWidth + 4){ const a = N[st.from], z = st.to ? N[st.to] : a, mid = (a.x + z.x)/2 / SD_W * c.scrollWidth;
    c.scrollTo({left: Math.max(0, mid - c.clientWidth/2), behavior: animate ? 'smooth' : 'auto'}); }
  c.querySelectorAll('[data-node]').forEach(g=>{ const f = ()=>{ sd.sel = sd.sel===g.dataset.node ? null : g.dataset.node; sdDraw(S, st, false); };
    g.onclick = f; g.onkeydown = e=>{ if(e.key==='Enter'||e.key===' '){ e.preventDefault(); f(); } }; });
  if(sd.sel){ const n = N[sd.sel]; if(n) $('#sd-note').innerHTML = `<div class="sd-note-h"><b>${esc(n.label)}</b><span>${esc(SD_KIND[n.kind]||n.kind)}</span><button type="button" class="link-btn" id="sd-note-x" aria-label="Close">Close</button></div><p>${sdFmt(n.note||'')}</p>${n.tools?`<p class="sd-note-tools"><b>Real tools:</b> ${esc(n.tools)}</p>`:''}`; const x = $('#sd-note-x'); if(x) x.onclick = ()=>{ sd.sel = null; sdDraw(S, st, false); }; }
}
/* A text label in a rounded box, sized by its length (mono font). */
function sdTag(msg, dir, side){
  const t = String(msg||'').replace(/[`*]/g,''); if(!t) return '';
  const w = Math.min(380, t.length*8.4+20), y = dir>0 ? 14 : dir<0 ? -36 : -13, x = side ? 12 : -w/2;
  return `<rect x="${x}" y="${y}" width="${w}" height="26" rx="6"/><text x="${x+w/2}" y="${y+18}">${esc(t)}</text>`;
}
/* The box doing the work says what it is doing, in a speech bubble placed above or below it. */
function sdBubble(st, N, animate){
  const b = $('#sd-bubble'); if(!b || !st || !st.talk) return;
  const who = st.who || st.from, n = N[who], stage = b.parentElement, svg = stage.querySelector('svg'), g = stage.querySelector(`[data-node="${who}"]`);
  if(!n || !svg || !g) return;
  b.innerHTML = `<b>${esc(n.label)}</b>${sdFmt(st.talk)}`; b.hidden = false;
  const sr = stage.getBoundingClientRect(), r = g.getBoundingClientRect();
  const bw = Math.min(250, sr.width - 16); b.style.width = bw + 'px';
  const bh = b.offsetHeight, cx = r.left - sr.left + r.width/2;
  const clampX = x=> Math.max(8, Math.min(sr.width - bw - 8, x)), cy = r.top - sr.top + r.height/2;
  /* try above, below, right and left of the box; pick the spot that covers the least of the other boxes, labels and (above all) fresh data */
  const others = [...stage.querySelectorAll('.sd-node, .sd-data, .sd-work')].filter(e=>e!==g).map(e=>({r:e.getBoundingClientRect(), w:e.classList.contains('fresh')||e.classList.contains('sd-work') ? 6 : e.classList.contains('hot') ? 4 : 1}));
  const cover = (x,y)=> others.reduce((a,o)=>{ const ox = Math.max(0, Math.min(x+bw, o.r.right-sr.left) - Math.max(x, o.r.left-sr.left)), oy = Math.max(0, Math.min(y+bh, o.r.bottom-sr.top) - Math.max(y, o.r.top-sr.top)); return a + ox*oy*o.w; }, 0);
  const cands = [
    ['above', clampX(cx - bw/2), r.top - sr.top - bh - 10],
    ['below', clampX(cx - bw/2), r.bottom - sr.top + 10],
    ['right', r.right - sr.left + 12, cy - bh/2],
    ['left', r.left - sr.left - bw - 12, cy - bh/2],
  ].filter(([,x,y])=> x >= 0 && x + bw <= sr.width && y >= 0 && y + bh <= sr.height);
  const [side, left, top] = (cands.length ? cands : [['below', clampX(cx - bw/2), r.bottom - sr.top + 10]]).map(c=>[...c, cover(c[1],c[2])]).sort((a,c)=> a[3]-c[3])[0];
  b.style.left = left + 'px'; b.style.top = top + 'px';
  b.style.setProperty('--tail', Math.max(14, Math.min(bw-14, cx - left)) + 'px');
  b.style.setProperty('--tail-y', Math.max(14, Math.min(bh-14, cy - top)) + 'px');
  b.dataset.side = side;
  if(animate) b.classList.add('pop');
}
/* A dot travels the edge from sender to receiver, then fades out at the arrowhead. */
function sdFly(p, q){
  const g = $('#sd-pkt'), chip = $('#sd-chip'); if(!g) return;
  const t0 = performance.now(), D = 1100;
  const tick = t=>{ const k = Math.min(1,(t-t0)/D), e = k<.5 ? 2*k*k : 1-Math.pow(-2*k+2,2)/2;
    g.setAttribute('cx', p.x+(q.x-p.x)*e); g.setAttribute('cy', p.y+(q.y-p.y)*e);
    if(chip){ const c = Math.min(e*2, 1)*.5; chip.setAttribute('transform', `translate(${p.x+(q.x-p.x)*c},${p.y+(q.y-p.y)*c})`); }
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
    if(W.req.questions) h += `<h3 class="desc-h">Questions to ask first</h3><p class="sd-mini">Guess what the interviewer will say, then open each one.</p><div class="sd-qs">` +
      W.req.questions.map(x=>`<details><summary><span class="sd-who">You</span>${sdFmt(x.q)}</summary><p><span class="sd-who them">Interviewer</span>${sdFmt(x.a)}</p></details>`).join('') + `</div>`;
    h += `<h3 class="desc-h">Functional requirements</h3><p class="sd-mini">What users can do. Keep it to the core three or four.</p>${sdList(W.req.functional)}`;
    h += `<h3 class="desc-h">Non-functional requirements</h3><p class="sd-mini">The qualities that shape the design. Put a number on each one, and say what it forces in the design.</p>` + (W.req.nfr
      ? `<div class="sd-tbl-wrap"><table class="sd-tbl sd-nfr"><thead><tr><th>Quality</th><th>Target</th><th>What it forces in the design</th></tr></thead><tbody>${W.req.nfr.map(r=>`<tr><th scope="row">${esc(r.need)}</th><td class="sd-num">${sdFmt(r.target)}</td><td>${sdFmt(r.drives)}</td></tr>`).join('')}</tbody></table></div>`
      : sdList(W.req.nonfunctional));
    if(W.req.out) h += `<h3 class="desc-h">Out of scope</h3><p class="sd-mini">Say these out loud so the interviewer knows you thought of them.</p>${sdList(W.req.out,'muted')}`;
    if(W.req.capacity) h += `<h3 class="desc-h">Work out the numbers</h3><p class="sd-mini">Try each one on paper first, then open it to check your maths.</p><div class="sd-calcs">` +
      W.req.capacity.map((c,i)=>`<details class="sd-calc"><summary><span class="sd-n">${i+1}</span>${sdFmt(c.q)}</summary><pre class="sd-code">${esc(c.calc)}</pre><p class="sd-calc-r"><b>So:</b> ${sdFmt(c.result)}</p></details>`).join('') + `</div>`;
    if(W.req.numbers) h += `<h3 class="desc-h">${W.req.capacity ? 'What the numbers tell us' : 'Back of the envelope'}</h3>${sdList(W.req.numbers,'nums')}`;
  } else if(key==='api'){
    h += `<h3 class="desc-h">Core entities</h3><p class="sd-mini">The nouns of the system. Name them first; add fields as the design needs them.</p><div class="sd-ents">` +
      W.entities.map(e=>`<div class="sd-ent"><b>${esc(e.name)}</b>${e.field && e.why?`<p>${sdFmt(e.why)}</p>`:''}${e.field
        ? `<div class="sd-tbl-wrap"><table class="sd-tbl sd-fields"><tbody>${e.field.map(f=>`<tr><td><code>${esc(f.name)}</code></td><td class="sd-type">${esc(f.type)}</td><td>${sdFmt(f.note||'')}</td></tr>`).join('')}</tbody></table></div>`
        : `<code>${esc(e.fields)}</code>`}${e.why && !e.field?`<p>${sdFmt(e.why)}</p>`:''}</div>`).join('') + `</div>`;
    if(W.store) h += `<h3 class="desc-h">Where the data lives</h3><div class="sd-store"><p><b>${sdFmt(W.store.pick)}</b></p><p>${sdFmt(W.store.why)}</p>${W.store.code?`<pre class="sd-code">${esc(W.store.code)}</pre>`:''}</div>`;
    h += `<h3 class="desc-h">API</h3><p class="sd-mini">One endpoint per functional requirement is a good default.</p>` +
      W.api.map(a=>`<div class="sd-api"><div class="sd-ep"><span class="sd-verb v-${a.method.toLowerCase()}">${esc(a.method)}</span><code>${esc(a.path)}</code></div>${a.note?`<p>${sdFmt(a.note)}</p>`:''}${a.auth?`<div class="sd-ret"><b>Who can call it:</b> ${sdFmt(a.auth)}</div>`:''}${a.body?`${a.response?'<div class="sd-io">Request</div>':''}<pre class="sd-code">${esc(a.body)}</pre>`:''}${a.returns?`<div class="sd-ret">Returns <code>${esc(a.returns)}</code></div>`:''}${a.response?`<pre class="sd-code sd-resp">${esc(a.response)}</pre>`:''}${a.errors?`<div class="sd-io">Errors</div><table class="sd-tbl sd-errs"><tbody>${a.errors.map(x=>`<tr><td><code>${esc(x.code)}</code></td><td>${sdFmt(x.when)}</td></tr>`).join('')}</tbody></table>`:''}</div>`).join('');
  } else if(key==='hld'){
    h += `<p class="sd-lead">Build the design one requirement at a time. Each step below adds only what that requirement needs, and you can watch the request path in the simulation.</p>`;
    h += W.hld.map((s,i)=>`<div class="sd-hld"><div class="sd-hld-h"><span class="sd-n">${i+1}</span><h3>${esc(s.title)}</h3></div>${(s.text||[]).map(p=>`<p>${sdFmt(p)}</p>`).join('')}${s.sim?sdWatch(s.sim):''}</div>`).join('');
  } else if(key==='deep'){
    h += `<p class="sd-lead">The interviewer will push on the hardest parts. For each question, pick the approach you would choose before you read the answers.</p>`;
    h += W.deep.map((d,i)=>{
      const pk = sd.id+'|'+i, pick = sd.deepPick[pk], multi = d.option.length > 1;
      const head = `<div class="sd-deep"><h3>${i+1}. ${esc(d.q)}</h3>${d.why?`<p class="sd-mini">${sdFmt(d.why)}</p>`:''}`;
      if(multi && pick===undefined){
        const order = d.option.map((o,j)=>j).sort((a,b)=> ((a*7+i*3)%5) - ((b*7+i*3)%5));
        return head + `<div class="sd-pick"><span class="sd-pick-h">Which would you choose?</span>${order.map(j=>`<button type="button" class="sd-opt-btn" data-deep="${i}" data-o="${j}">${esc(d.option[j].name)}</button>`).join('')}<button type="button" class="link-btn sd-pick-skip" data-deep="${i}" data-o="-1">Just show me</button></div></div>`;
      }
      const best = d.option.reduce((b,o,j)=> SD_GRADE[o.grade] > SD_GRADE[d.option[b].grade] ? j : b, 0);
      const verdict = !multi || pick<0 ? '' : pick===best ? `<p class="sd-ask-res ok"><b>Good call.</b> That is the strongest answer here.</p>` : `<p class="sd-ask-res no"><b>Close, but there is a stronger option.</b> Read why below.</p>`;
      return head + verdict + `<div class="sd-opts">` + d.option.map((o,j)=>`<div class="sd-opt g-${o.grade.toLowerCase()}${multi && j===pick?' picked':''}"><div class="sd-opt-h"><span class="sd-grade">${esc(o.grade)}</span><b>${esc(o.name)}</b>${multi && j===pick?'<span class="sd-yours">your pick</span>':''}</div><p>${sdFmt(o.text)}</p>${o.sim?sdWatch(o.sim):''}</div>`).join('') + `</div></div>`;
    }).join('');
    if(W.tradeoffs) h += `<h3 class="desc-h">Trade-offs to say out loud</h3><p class="sd-mini">Every choice gives something up. Naming what you gave up is what makes an answer sound senior.</p><div class="sd-trades">` +
      W.tradeoffs.map(t=>`<div class="sd-trade"><div class="sd-trade-h">${esc(t.choice)}</div><div class="sd-trade-pick"><span class="sd-grade ok">We pick</span><b>${sdFmt(t.pick)}</b><span class="sd-over">over ${sdFmt(t.over)}</span></div><p>${sdFmt(t.why)}</p></div>`).join('') + `</div>`;
  } else if(key==='say'){
    h += `<p class="sd-lead">A typical round is 45 minutes. Here is how to spend it on this problem, and what to say at each step.</p><ol class="sd-plan">` +
      W.say.plan.map(s=>`<li><div class="sd-plan-h"><b>${esc(s.title)}</b><span>${esc(s.time)}</span></div><p>${sdFmt(s.text)}</p>${s.line?`<blockquote>${sdFmt(s.line)}</blockquote>`:''}</li>`).join('') + `</ol>`;
    if(W.say.follow) h += `<h3 class="desc-h">Follow-up questions to expect</h3><div class="sd-qa">` + W.say.follow.map(f=>`<details><summary>${sdFmt(f.q)}</summary><p>${sdFmt(f.a)}</p></details>`).join('') + `</div>`;
    if(W.say.strong) h += `<h3 class="desc-h">Say it like a strong candidate</h3><p class="sd-mini">Same idea, two ways to say it. The strong one has a number or a reason.</p><div class="sd-strong">` +
      W.say.strong.map(x=>`<div class="sd-pair"><p class="weak"><span>Weak</span>${sdFmt(x.weak)}</p><p class="strong"><span>Strong</span>${sdFmt(x.strong)}</p></div>`).join('') + `</div>`;
    if(W.say.levels) h += `<h3 class="desc-h">What each level is expected to show</h3><div class="sd-levels">` + W.say.levels.map(l=>`<div class="sd-level"><b>${esc(l.level)}</b><p>${sdFmt(l.expect)}</p></div>`).join('') + `</div>`;
    if(W.say.traps) h += `<h3 class="desc-h">Common mistakes</h3>${sdList(W.say.traps,'traps')}`;
  }
  const body = $('#sd-body'), keep = sd.keepScroll; body.innerHTML = h; if(!keep) body.scrollTop = 0;
  body.querySelectorAll('[data-deep]').forEach(b=> b.onclick = ()=>{ const y = body.scrollTop; sd.deepPick[sd.id+'|'+b.dataset.deep] = +b.dataset.o; sd.keepScroll = true; sdRenderWalk(); sd.keepScroll = false; body.scrollTop = y; });
  body.querySelectorAll('[data-watch]').forEach(b=> b.onclick = ()=>{ sdScenario(+b.dataset.watch, true); const c = $('#sd-canvas'); if(c && innerWidth<=980) c.scrollIntoView({behavior:RM?'auto':'smooth', block:'center'}); });
}

/* Restart also clears this scenario's guesses, so the questions come back. */
function sdRestart(){ sdPause(); Object.keys(sd.answers).forEach(k=>{ if(k.startsWith(sd.id+'|'+sd.sim+'|')) delete sd.answers[k]; }); sd.pending = 0; sdGo(0, false); }
/* keyboard: arrows step, R restarts */
function sdKeys(e){
  if(sd.view!=='prob' || e.altKey||e.ctrlKey||e.metaKey) return;
  if(sd.mode==='play' && sdProb().play) return;
  if(e.target.closest && e.target.closest('input, textarea, summary')) return;
  if(e.key==='ArrowRight'){ e.preventDefault(); sdPause(); sdGo(sd.k+1, true); }
  else if(e.key==='ArrowLeft'){ e.preventDefault(); $('#sd-bk').click(); }
  else if(e.key==='r'||e.key==='R'){ sdRestart(); }
}
