/* 18-home.js: the home page.
   The hero is a working Rig (17-rig.js): a shop's product page behind a load balancer, app servers, Redis and Postgres.
   The student drags traffic and servers, turns the cache on, breaks a server, and the model answers.
   Below it: the four tracks (counted from the content), the lesson method, a binary search you can step through,
   one prediction question, and the student's own progress. Nothing here is a screenshot. */

/* ---------- the hero rig ---------- */
const HOME_RIG = {
  nodes: [
    {id:'users', kind:'client', x:52,  y:134, label:'Shoppers'},
    {id:'lb',    kind:'lb',     x:168, y:134, label:'Load balancer', tools:'AWS ALB, NGINX, HAProxy'},
    {id:'app',   kind:'app',    x:294, y:134, label:'App servers', n:3, tools:'Python, Java or Node services'},
    {id:'cache', kind:'cache',  x:420, y:54,  label:'Redis', hit:.9, tools:'Redis, Memcached'},
    {id:'db',    kind:'sql',    x:506, y:162, label:'Postgres', tools:'PostgreSQL, MySQL'},
  ],
  edges: [['users','lb'],['lb','app'],['app','cache'],['cache','db'],['app','db']],
};
/* on a phone the same parts sit in two rows, so nothing has to shrink below a readable size */
const HOME_RIG_NARROW = {users:[44,62], lb:[160,62], app:[286,62], cache:[160,196], db:[286,196]};
const hrNarrow = ()=>{ const h = $('#h-rig'); return !!h && h.clientWidth > 0 && h.clientWidth < 520; };
const hr = { rig:null, cache:false, kill:false, rps:0, n:3, shape:'' };
const hrRps = v=> Math.round(200 * Math.pow(150, v/100) / 50) * 50;   /* the slider is logarithmic: 200 to 30,000 a second */
function hrSpec(){
  const on = hr.cache;
  const nodes = HOME_RIG.nodes.filter(n=> on || n.id!=='cache').map(n=> Object.assign({}, n, n.id==='app' ? {n:hr.n, down: hr.kill ? 1 : 0} : {},
    hr.narrow ? {x:HOME_RIG_NARROW[n.id][0], y:HOME_RIG_NARROW[n.id][1]} : {}));
  const edges = HOME_RIG.edges.filter(([a,b])=> on || (a!=='cache' && b!=='cache'));
  return {nodes, edges, rps:hr.rps, reads:.95};
}
function hrMount(){
  const host = $('#h-rig'); if(!host) return;
  if(hr.rig) Rig.stop(hr.rig);
  hr.shape = ''; hr.narrow = hrNarrow();
  hr.rig = Rig.mount(host, {id:'home', w: hr.narrow ? 340 : 560, h: hr.narrow ? 268 : 236, label:'A live model of a shop: shoppers, a load balancer, app servers, an optional Redis cache and Postgres', compact:true,
    nodes: hrSpec().nodes, edges: hrSpec().edges, fullEl: $('#h-demo'),
    onNode: id=>{ if(id==='app'){ hr.kill = !hr.kill; hrSync(); } else if(id==='cache' || id==='db'){ if(id==='cache'){ hr.cache = false; hrSync(); } } }});
  hrSync();
}
function hrSync(){
  hr.rps = hrRps(+$('#h-rps').value); hr.n = +$('#h-n').value;
  $('#h-rps-o').textContent = rigFmt.rps(hr.rps) + ' a second';
  $('#h-n-o').textContent = hr.n + (hr.kill ? ` (1 down)` : '');
  $('#h-cache').setAttribute('aria-pressed', hr.cache); $('#h-kill').setAttribute('aria-pressed', hr.kill);
  const S = hrSpec(), M = RigModel.solve(S), R = hr.rig;
  /* redraw only when the shape changes (the cache comes or goes, or the stack of servers grows); otherwise repaint */
  const shape = S.nodes.map(n=>n.id).join() + '|' + Math.min(3, hr.n);
  R.o.nodes = S.nodes; R.o.edges = S.edges;
  if(shape !== hr.shape){ hr.shape = shape; Rig.draw(R); }
  else { const c = R.gN.querySelector('[data-id="app"] .rig-cnt'); if(c) c.textContent = '×'+hr.n; }
  Rig.paint(R, M);
  const db = M.node.db, app = M.node.app;
  $('#h-nums').innerHTML = [
    ['p95 latency', rigFmt.ms(M.p95), M.p95 > 400 ? 'bad' : M.p95 > 150 ? 'warn' : ''],
    ['Failed', rigFmt.pct(M.errPct), M.errPct >= 1 ? 'bad' : ''],
    ['Postgres busy', rigFmt.pct(Math.min(999, db.util*100)), db.util > 1 ? 'bad' : db.util > .85 ? 'warn' : ''],
    ['Cost a month', rigFmt.usd(M.cost), ''],
  ].map(([t,v,c])=>`<div class="${c}"><dt>${t}</dt><dd>${v}</dd></div>`).join('');
  $('#h-say').innerHTML = hrSay(M, app, db);
}
function hrSay(M, app, db){
  const alive = hr.n - (hr.kill ? 1 : 0), capApp = alive * RIG_KINDS.app.cap;
  if(alive <= 0) return `Every app server is down, so the load balancer has nowhere to send requests. <b>All of them fail.</b> Add a server.`;
  if(app.util > 1) return `<b>The app servers are the bottleneck.</b> ${rigFmt.rps(hr.rps)} requests a second arrive and ${alive} server${alive>1?'s':''} can take ${rigFmt.rps(capApp)}. The rest fail. Add servers until each runs under about 70%.`;
  if(db.util > 1) return `<b>Postgres is the bottleneck.</b> Every product read goes to the database: ${rigFmt.rps(db.offered)} a second against a limit of ${rigFmt.rps(RIG_KINDS.sql.cap)}. ${hr.cache ? 'Even with the cache, writes and misses are too many.' : 'Turn on the Redis cache and watch what reaches the database.'}`;
  if(app.util > .85 || db.util > .85){ const who = app.util >= db.util ? 'The app servers are' : 'Postgres is'; return `${who} near the limit, so requests wait in line and p95 climbs to ${rigFmt.ms(M.p95)}. A little more traffic and requests start to fail.`; }
  if(hr.kill) return `One server is down. The load balancer's health checks stopped sending it traffic, so the other ${alive} absorb its share. Nobody notices while there is spare room.`;
  if(hr.cache) return `Redis answers 90% of reads in under a millisecond, so Postgres only sees misses and writes: ${rigFmt.rps(db.offered)} a second instead of ${rigFmt.rps(app.served)}.`;
  return `All calm. Each app server runs at ${Math.round(app.util*100)}%. Drag the traffic up until something breaks, then fix it.`;
}
function hrBind(){
  $('#h-rps').oninput = hrSync; $('#h-n').oninput = hrSync;
  $('#h-cache').onclick = ()=>{ hr.cache = !hr.cache; hrSync(); };
  $('#h-kill').onclick = ()=>{ hr.kill = !hr.kill; hrSync(); };
}

/* ---------- the four tracks ---------- */
function homeTracks(){
  const nConcepts = Object.keys(SD_CONCEPTS).length, nProblems = Object.keys(SD_PROBLEMS).length;
  const nProbs = Object.values(PROBLEMS).reduce((s,l)=>s+l.length, 0);
  const py = coCount('py'), java = coCount('java');
  const pct = lg=>{ const all = coAll(lg), d = all.filter(x=>coDone(x.l.id)).length; return d ? `${d} of ${all.length} done` : ''; };
  const rows = [
    {id:'home-py', n:'01', t:'Python', s:'From your first print() to closures, generators and classes. Every line runs and draws what it changed.', m:`${py.lessons} lessons · ${py.chapters} chapters`, p:pct('py'), art:'py'},
    {id:'home-java', n:'02', t:'Java', s:'Objects on the heap, references on the stack, then Effective Java habits. Same live stage, same depth.', m:`${java.lessons} lessons · ${java.chapters} chapters`, p:pct('java'), art:'java'},
    {id:'home-practice', n:'03', t:'Practice', s:'Original problems with real tests that run in your browser, hints one at a time, and a debugger that steps backwards.', m:`${nProbs} problems`, p:'', art:'practice'},
    {id:'home-sdtrack', n:'04', t:'System Design', s:'Operate load balancers, caches, databases and queues, then design whole products for interviews.', m:`${nConcepts} concepts · ${nProblems} interview problems`, p:'', art:'sd'},
  ];
  $('#h-tracks').innerHTML = rows.map(r=>`<li><button type="button" class="h-track" id="${r.id}">
      <span class="h-track-n">${r.n}</span>
      <span class="h-track-t">${esc(r.t)}</span>
      <span class="h-track-s">${esc(r.s)}</span>
      <span class="h-track-m">${esc(r.m)}${r.p ? `<span class="h-track-p">${esc(r.p)}</span>` : ''}</span>
      <svg class="ico h-track-go" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
    </button></li>`).join('');
  $('#home-py').onclick = ()=> courseMap('py');
  $('#home-java').onclick = ()=> courseMap('java');
  $('#home-practice').onclick = ()=> setMode('practice');
  $('#home-sdtrack').onclick = ()=> setMode('design');
}

/* ---------- binary search you can step through ---------- */
const BS_CODE = ['def find(a, target):', '    lo, hi = 0, len(a) - 1', '    while lo <= hi:', '        mid = (lo + hi) // 2', '        if a[mid] == target:', '            return mid', '        if a[mid] < target:', '            lo = mid + 1', '        else:', '            hi = mid - 1', '    return -1'];
const hb = { a:[3,8,12,17,21,26,30,34,41,47,52,58,63,71,79], target:58, frames:[], k:0, play:0 };
/* run the real algorithm and record a frame after every line, with the variables at that moment */
function bsTrace(a, target){
  const F = [], push = (line, v, note)=> F.push(Object.assign({line, note}, v));
  let lo = 0, hi = a.length - 1, mid = null, checks = 0;
  push(1, {lo, hi, mid}, `lo starts at the first index, hi at the last. The answer, if it exists, is somewhere between them.`);
  while(true){
    push(2, {lo, hi, mid}, lo <= hi ? `lo (${lo}) ≤ hi (${hi}): there is still a range to search.` : `lo (${lo}) passed hi (${hi}): the range is empty.`);
    if(!(lo <= hi)) break;
    mid = Math.floor((lo + hi)/2); checks++;
    push(3, {lo, hi, mid}, `mid = (${lo} + ${hi}) // 2 = ${mid}. Look at the middle of what is left.`);
    push(4, {lo, hi, mid}, a[mid]===target ? `a[${mid}] is ${a[mid]}, the target.` : `a[${mid}] is ${a[mid]}, not ${target}.`);
    if(a[mid]===target){ push(5, {lo, hi, mid, found:mid, checks}, `Found ${target} at index ${mid} after ${checks} check${checks>1?'s':''}. A scan from the left would have needed ${mid+1}.`); return F; }
    if(a[mid] < target){ push(6, {lo, hi, mid}, `${a[mid]} < ${target}, so everything left of mid is too small.`); lo = mid + 1; push(7, {lo, hi, mid}, `Throw away the left half: lo moves to ${lo}.`); }
    else { push(8, {lo, hi, mid}, `${a[mid]} > ${target}, so everything right of mid is too big.`); hi = mid - 1; push(9, {lo, hi, mid}, `Throw away the right half: hi moves to ${hi}.`); }
  }
  push(10, {lo, hi, mid, found:-1, checks}, `${target} is not in the list. It took ${checks} checks to be sure, not ${a.length}.`);
  return F;
}
function bsRender(){
  const f = hb.frames[hb.k], a = hb.a, root = $('#h-bs'); if(!root || !f) return;
  const cells = a.map((v, i)=>{
    const out = i < f.lo || i > f.hi, cls = [out ? 'out' : '', i===f.mid ? 'mid' : '', f.found===i ? 'hit' : ''].join(' ');
    return `<button type="button" class="bs-c ${cls}" data-v="${v}" aria-label="Search for ${v}"><span class="bs-v">${v}</span><span class="bs-i">${i}</span></button>`; }).join('');
  const ptr = (name, i)=> i==null || i < 0 || i >= a.length ? '' : `<span class="bs-ptr p-${name}" style="--i:${i}">${name}</span>`;
  root.innerHTML = `<div class="bs-top"><label class="bs-target">Find <input type="number" id="bs-t" value="${hb.target}" aria-label="Number to find"></label><span class="bs-hint">or click a number</span><span class="bs-step">Step ${hb.k+1} of ${hb.frames.length}</span></div>
    <div class="bs-arr" style="--n:${a.length}">${cells}<div class="bs-ptrs">${ptr('lo', f.lo)}${ptr('mid', f.mid)}${ptr('hi', f.hi)}</div></div>
    <div class="bs-body"><pre class="bs-code">${BS_CODE.map((l, i)=>`<span class="${i===f.line?'on':''}">${esc(l)}</span>`).join('')}</pre>
      <dl class="bs-vars"><div><dt>lo</dt><dd>${f.lo}</dd></div><div><dt>hi</dt><dd>${f.hi}</dd></div><div><dt>mid</dt><dd>${f.mid==null?'–':f.mid}</dd></div><div><dt>a[mid]</dt><dd>${f.mid==null?'–':a[f.mid]}</dd></div></dl></div>
    <p class="bs-note" aria-live="polite">${esc(f.note)}</p>
    <div class="bs-ctl"><button type="button" class="btn" id="bs-back" ${hb.k?'':'disabled'}>Back</button><button type="button" class="btn" id="bs-play">${hb.play ? 'Pause' : 'Play'}</button><button type="button" class="btn-ink" id="bs-next" ${hb.k < hb.frames.length-1 ? '' : 'disabled'}>Step</button></div>`;
  $('#bs-back').onclick = ()=>{ bsPause(); hb.k = Math.max(0, hb.k-1); bsRender(); };
  $('#bs-next').onclick = ()=>{ bsPause(); hb.k = Math.min(hb.frames.length-1, hb.k+1); bsRender(); };
  $('#bs-play').onclick = ()=>{ if(hb.play) bsPause(); else { if(hb.k >= hb.frames.length-1) hb.k = 0; hb.play = setInterval(()=>{ if(mode!=='home' || hb.k >= hb.frames.length-1){ bsPause(); return; } hb.k++; bsRender(); }, 900); } bsRender(); };
  const t = $('#bs-t'); t.onchange = ()=>{ const v = parseInt(t.value, 10); if(!isNaN(v)) bsSet(v); };
  root.querySelectorAll('.bs-c').forEach(b=> b.onclick = ()=> bsSet(+b.dataset.v));
}
function bsPause(){ if(hb.play){ clearInterval(hb.play); hb.play = 0; } }
function bsSet(v){ bsPause(); hb.target = v; hb.frames = bsTrace(hb.a, v); hb.k = 0; bsRender(); }
function homeAlgo(){
  if(!hb.frames.length) hb.frames = bsTrace(hb.a, hb.target);
  bsRender();
  $('#h-algo-facts').innerHTML = [
    `15 numbers take at most 4 checks. A million take at most 20.`,
    `Each check halves what is left: that is what O(log n) looks like.`,
    `Try a number that is not there, like 50, and watch lo cross hi.`,
  ].map(t=>`<li>${esc(t)}</li>`).join('');
}

/* ---------- one prediction ---------- */
const HOME_PRED = {
  code: ['a = [1, 2, 3]', 'b = a', 'b.append(4)', 'print(len(a))'],
  options: ['3', '4', 'An error', '[1, 2, 3, 4]'], answer: 1,
  why: '<code>b = a</code> does not copy the list. It gives the same list a second name, so appending through <code>b</code> changes what <code>a</code> sees: four items.',
  lesson: 'py-alias',
};
const hp = { pick:null };
function homePred(){
  const P = HOME_PRED, root = $('#h-pred'); if(!root) return;
  const done = hp.pick!=null, right = hp.pick===P.answer;
  root.innerHTML = `<div class="hp-card"><div class="hp-h"><span>Predict the output</span><span class="hp-file">aliasing.py</span></div>
    <pre class="hp-code">${P.code.map((l, i)=>`<span><i>${i+1}</i>${esc(l)}</span>`).join('')}</pre>
    <div class="hp-opts" role="group" aria-label="What does it print?">${P.options.map((o, i)=>`<button type="button" class="hp-o${done && i===P.answer ? ' right' : ''}${done && i===hp.pick && !right ? ' wrong' : ''}" data-i="${i}" ${done ? 'disabled' : ''}><code>${esc(o)}</code></button>`).join('')}</div>
    ${done ? `<div class="hp-res ${right ? 'ok' : 'no'}" aria-live="polite"><b>${right ? 'Right, it prints 4' : 'It prints 4'}</b><p>${P.why}</p>
      <div class="hp-acts">${coFind(P.lesson) ? `<button type="button" class="link-arrow" id="hp-lesson">Watch it run in the lesson<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>` : ''}<button type="button" class="link-btn" id="hp-again">Try again</button></div></div>` : ''}</div>`;
  root.querySelectorAll('.hp-o').forEach(b=> b.onclick = ()=>{ hp.pick = +b.dataset.i; homePred(); });
  const l = $('#hp-lesson'); if(l) l.onclick = ()=> coOpen(P.lesson);
  const a = $('#hp-again'); if(a) a.onclick = ()=>{ hp.pick = null; homePred(); };
}

/* ---------- the student's own progress ---------- */
function homeYou(){
  const done = lg=> coAll(lg).filter(x=>coDone(x.l.id)).length;
  const solved = Object.values(PROBLEMS).flat().filter(p=>isSolved(p.id)).length;
  const nProbs = Object.values(PROBLEMS).reduce((s,l)=>s+l.length, 0);
  const sdLast = store.get('lr.sd.last'), sdItem = sdLast && (SD_CONCEPTS[sdLast] || SD_PROBLEMS[sdLast]);
  const items = [];
  ['py','java'].forEach(lg=>{ const last = store.get('lr.course.last.'+lg), f = last && coFind(last);
    if(f) items.push({k:`${coLangName(lg)} course`, t: f.l.name || f.l.title, s:`${f.c.title} · ${done(lg)} of ${coAll(lg).length} lessons done`, go: ()=> coOpen(last), v: done(lg)/coAll(lg).length}); });
  if(sdItem) items.push({k:'System Design', t: sdItem.title, s: SD_CONCEPTS[sdLast] ? 'Concept' : 'Interview problem', go: ()=>{ setMode('design'); sdOpen(sdLast); }});
  if(typeof plHomeItem==='function'){ const it = plHomeItem(); if(it) items.push(it); }
  if(solved) items.push({k:'Practice', t:`${solved} of ${nProbs} problems solved`, s:'Open the problem list', go: ()=> setMode('practice'), v: solved/nProbs});
  const cont = $('#home-continue');
  if(items.length){
    const f = items[0];
    cont.hidden = false;
    cont.innerHTML = `<button type="button" class="h-resume-b" id="home-resume"><span class="h-resume-k">Continue · ${esc(f.k)}</span><span class="h-resume-t">${esc(f.t)}</span><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>`;
    $('#home-resume').onclick = f.go;
    $('#h-you').innerHTML = `<ul class="h-you-list">${items.map((x, i)=>`<li><button type="button" data-you="${i}"><span class="h-you-k">${esc(x.k)}</span><span class="h-you-t">${esc(x.t)}</span><span class="h-you-s">${esc(x.s)}</span>${x.v!=null ? `<span class="h-you-bar" aria-hidden="true"><i style="width:${Math.max(2, Math.round(x.v*100))}%"></i></span>` : ''}</button></li>`).join('')}</ul>`;
    $('#h-you').querySelectorAll('[data-you]').forEach(b=> b.onclick = items[+b.dataset.you].go);
  } else {
    cont.hidden = true;
    $('#h-you').innerHTML = `<div class="h-you-empty"><p>Nothing here yet. Finish a lesson, solve a problem or open a System Design concept and it shows up here, with where to pick up next.</p><button type="button" class="btn-quiet" id="h-you-start">Start with Python lesson 1</button></div>`;
    $('#h-you-start').onclick = ()=> courseStart('py');
  }
}

/* ---------- page ---------- */
function hrStop(){ bsPause(); if(hr.rig && hr.rig.raf){ cancelAnimationFrame(hr.rig.raf); hr.rig.raf = 0; } }
function renderHome(){
  homeTracks(); homeAlgo(); homePred(); homeYou();
  if(!hr.rig || !document.contains(hr.rig.host) || !hr.rig.svg.isConnected) hrMount(); else { hrSync(); Rig.kick(hr.rig); }
}
$('#home-start').onclick = ()=>{ const last = store.get('lr.course.last.'+lang); if(last && coFind(last)) coOpen(last); else courseMap(lang); };
$('#home-sd').onclick = ()=> setMode('design');
document.querySelectorAll('[data-foot]').forEach(b=> b.onclick = ()=>{ const f = b.dataset.foot;
  if(f==='practice') return setMode('practice'); if(f==='design') return setMode('design'); courseMap(f); });
hrBind();
window.addEventListener('resize', ()=>{ if(mode==='home' && hr.rig && hrNarrow()!==hr.narrow) hrMount(); });
