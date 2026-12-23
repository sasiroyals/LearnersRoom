/* 18-home.js: the home page.
   The hero is a working Rig (17-rig.js): a shop's product page behind a load balancer, app servers, Redis and Postgres.
   The student drags traffic and servers, turns the cache on, breaks a server, and the model answers.
   Below it: the four tracks (counted from the content), the lesson method, a binary search you can step through,
   one prediction question, and the student's own progress. Nothing here is a screenshot. */

/* ---------- the hero rig ---------- */
import { LR_META } from './gen/meta.js';
import { $, RM, esc, store } from './00-core.js';
import { lrSteps } from './00a-steps.js';
import { lrMaybe, lrMod } from './00c-loader.js';
import { PAGES, lang, mode, setMode } from './00d-modes.js';
import { pd } from './00e-ui.js';
import { coOpen, courseMap, dsOpen, ivOpen, sdOpen } from './00f-late.js';
import { CATALOG, lrHomeTracks, lrOpenTrack } from './07a-catalog.js';
import { coDone, coLangName, isSolved, metaLesson, metaLessons, metaSd } from './07d-meta.js';
import { RIG_KINDS, Rig, RigModel, rigFmt, rigRand } from './17-rig.js';
import { upStart, upStop } from './18a-under.js';
export const HOME_RIG = {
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
export const HOME_RIG_NARROW = {users:[44,62], lb:[160,62], app:[286,62], cache:[160,196], db:[286,196]};
export const hrNarrow = ()=>{ const h = $('#h-rig'); return !!h && h.clientWidth > 0 && h.clientWidth < 520; };
export const hr = { rig:null, cache:false, kill:false, rps:0, n:3, shape:'' };
export const hrRps = v=> Math.round(200 * Math.pow(150, v/100) / 50) * 50;   /* the slider is logarithmic: 200 to 30,000 a second */
export function hrSpec(){
  const on = hr.cache;
  const nodes = HOME_RIG.nodes.filter(n=> on || n.id!=='cache').map(n=> Object.assign({}, n, n.id==='app' ? {n:hr.n, down: hr.kill ? 1 : 0} : {},
    hr.narrow ? {x:HOME_RIG_NARROW[n.id][0], y:HOME_RIG_NARROW[n.id][1]} : {}));
  const edges = HOME_RIG.edges.filter(([a,b])=> on || (a!=='cache' && b!=='cache'));
  return {nodes, edges, rps:hr.rps, reads:.95};
}
export function hrMount(){
  const host = $('#h-rig'); if(!host) return;
  if(hr.rig) Rig.stop(hr.rig);
  hr.shape = ''; hr.narrow = hrNarrow();
  hr.rig = Rig.mount(host, {id:'home', w: hr.narrow ? 340 : 560, h: hr.narrow ? 268 : 236, label:'A live model of a shop: shoppers, a load balancer, app servers, an optional Redis cache and Postgres', compact:true, fx:true,
    nodes: hrSpec().nodes, edges: hrSpec().edges, fullEl: $('#h-demo'),
    onNode: id=>{ if(id==='app'){ hr.kill = !hr.kill; hrSync(); } else if(id==='cache' || id==='db'){ if(id==='cache'){ hr.cache = false; hrSync(); } } }});
  hrSync();
}
export function hrSync(){
  hr.rps = hrRps(+$('#h-rps').value); hr.n = +$('#h-n').value;
  $('#h-rps-o').textContent = rigFmt.rps(hr.rps) + ' a second';
  $('#h-n-o').textContent = hr.n + (hr.kill ? ` (1 down)` : '');
  $('#h-cache').setAttribute('aria-pressed', hr.cache); $('#h-kill').setAttribute('aria-pressed', hr.kill);
  const S = hrSpec(), M = RigModel.solve(S), R = hr.rig;
  /* redraw only when the shape changes (the cache comes or goes, or the stack of servers grows); otherwise repaint */
  const shape = S.nodes.map(n=>n.id).join() + '|' + Math.min(3, hr.n);
  R.o.nodes = S.nodes; R.o.edges = S.edges;
  if(shape !== hr.shape){ hr.shape = shape; Rig.draw(R); }
  else { const c = R.gN.querySelector('[data-id="app"] .rig-cnt'); if(c && c.textContent !== '×'+hr.n){ c.textContent = '×'+hr.n; Rig.bump(R, 'app'); } }
  Rig.paint(R, M);
  const db = M.node.db, app = M.node.app;
  $('#h-nums').innerHTML = [
    ['p95 latency', rigFmt.ms(M.p95), M.p95 > 400 ? 'bad' : M.p95 > 150 ? 'warn' : ''],
    ['Failed', rigFmt.pct(M.errPct), M.errPct >= 1 ? 'bad' : ''],
    ['Postgres busy', rigFmt.pct(Math.min(999, db.util*100)), db.util > 1 ? 'bad' : db.util > .85 ? 'warn' : ''],
    ['Cost a month', rigFmt.usd(M.cost), ''],
  ].map(([t,v,c])=>`<div class="${c}"><dt>${t}</dt><dd>${v}</dd></div>`).join('');
  $('#h-say').innerHTML = hrSay(M, app, db);
  hrChal(M);
}
export function hrSay(M, app, db){
  const alive = hr.n - (hr.kill ? 1 : 0), capApp = alive * RIG_KINDS.app.cap;
  if(alive <= 0) return `Every app server is down, so the load balancer has nowhere to send requests. <b>All of them fail.</b> Add a server.`;
  if(app.util > 1) return `<b>The app servers are the bottleneck.</b> ${rigFmt.rps(hr.rps)} requests a second arrive and ${alive} server${alive>1?'s':''} can take ${rigFmt.rps(capApp)}. The rest fail. Add servers until each runs under about 70%.`;
  if(db.util > 1) return `<b>Postgres is the bottleneck.</b> Every product read goes to the database: ${rigFmt.rps(db.offered)} a second against a limit of ${rigFmt.rps(RIG_KINDS.sql.cap)}. ${hr.cache ? 'Even with the cache, writes and misses are too many.' : 'Turn on the Redis cache and watch what reaches the database.'}`;
  if(app.util > .85 || db.util > .85){ const who = app.util >= db.util ? 'The app servers are' : 'Postgres is'; return `${who} near the limit, so requests wait in line and p95 climbs to ${rigFmt.ms(M.p95)}. A little more traffic and requests start to fail.`; }
  if(hr.kill) return `One server is down. The load balancer's health checks stopped sending it traffic, so the other ${alive} absorb its share. Nobody notices while there is spare room.`;
  if(hr.cache) return `Redis answers 90% of reads in under a millisecond, so Postgres only sees misses and writes: ${rigFmt.rps(db.offered)} a second instead of ${rigFmt.rps(app.served)}.`;
  return `All calm. Each app server runs at ${Math.round(app.util*100)}%. Drag the traffic up until something breaks, then fix it.`;
}
export function hrBind(){
  $('#h-rps').oninput = hrSync; $('#h-n').oninput = hrSync;
  $('#h-cache').onclick = ()=>{ hr.cache = !hr.cache; hrSync(); };
  $('#h-kill').onclick = ()=>{ hr.kill = !hr.kill; hrSync(); };
}

/* ---------- the four tracks ---------- */
export function homeTracks(){
  const nConcepts = Object.keys(LR_META.sd.concepts).length, nProblems = Object.keys(LR_META.sd.problems).length;
  const nProbs = LR_META.practice.py.length;
  const count = lg=> ({lessons: metaLessons(lg).length, chapters: LR_META.course[lg].length}), py = count('py'), java = count('java');
  const pct = lg=>{ const all = metaLessons(lg), d = all.filter(x=>coDone(x.id)).length; return d ? `${d} of ${all.length} done` : ''; };
  const rows = [
    {id:'home-py', n:'01', t:'Python', s:'From your first print() to closures, generators and classes. Every line runs and draws what it changed.', m:`${py.lessons} lessons · ${py.chapters} chapters`, p:pct('py'), art:'py'},
    {id:'home-java', n:'02', t:'Java', s:'Objects on the heap, references on the stack, then the habits of professional Java. Same step-by-step stage, same depth.', m:`${java.lessons} lessons · ${java.chapters} chapters`, p:pct('java'), art:'java'},
    {id:'home-practice', n:'03', t:'Practice', s:'Original problems with real tests that run in your browser, hints one at a time, and a debugger that steps backwards.', m:`${nProbs} problems`, p:'', art:'practice'},
    {id:'home-sdtrack', n:'04', t:'System Design', s:'Operate load balancers, caches, databases and queues, then design whole products for interviews.', m:`${nConcepts} concepts · ${nProblems} interview problems`, p:'', art:'sd'},
  ];
  $('#h-tracks').innerHTML = rows.map(r=>`<li><button type="button" class="h-track" id="${r.id}">
      <span class="h-track-n">${r.n}</span>
      <span class="h-track-t">${esc(r.t)}</span>
      <span class="h-track-s">${esc(r.s)}</span>
      <span class="h-track-m">${esc(r.m)}${r.p ? `<span class="h-track-p">${esc(r.p)}</span>` : ''}</span>
      <svg class="ico h-track-go" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
    </button></li>`).join('') + lrHomeTracks(rows.length).join('');
  $('#h-tracks').querySelectorAll('[data-lr-track]').forEach(b=> b.onclick = ()=> lrOpenTrack(b.dataset.lrTrack));
  const n = rows.length + CATALOG.length, words = ['Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
  $('#h-tracks-h').textContent = `${words[n - 4] || n} tracks, one way of learning`;
  $('#home-py').onclick = ()=> courseMap('py');
  $('#home-java').onclick = ()=> courseMap('java');
  $('#home-practice').onclick = ()=> setMode('practice');
  $('#home-sdtrack').onclick = ()=> setMode('design');
}

/* ---------- binary search you can step through ---------- */
export const BS_CODE = ['def find(a, target):', '    lo, hi = 0, len(a) - 1', '    while lo <= hi:', '        mid = (lo + hi) // 2', '        if a[mid] == target:', '            return mid', '        if a[mid] < target:', '            lo = mid + 1', '        else:', '            hi = mid - 1', '    return -1'];
export const hb = { a:[3,8,12,17,21,26,30,34,41,47,52,58,63,71,79], target:58, frames:[], k:0, play:0 };
/* run the real algorithm and record a frame after every line, with the variables at that moment */
export function bsTrace(a, target){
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
export function bsRender(){
  const f = hb.frames[hb.k], a = hb.a, box = $('#h-bs'); if(!box || !f) return;
  /* the demo redraws above the shared step bar, which stays put */
  if(!box.querySelector('.bs-main')){ box.innerHTML = '<div class="bs-main"></div><div class="bs-ctl"></div>';
    hb.bar = lrSteps(box.querySelector('.bs-ctl'), {
      back(){ bsPause(); hb.k = Math.max(0, hb.k-1); bsRender(); },
      next(){ bsPause(); hb.k = Math.min(hb.frames.length-1, hb.k+1); bsRender(); },
      restart(){ bsPause(); hb.k = 0; bsRender(); },
      play(){ if(hb.play) bsPause(); else { if(hb.k >= hb.frames.length-1) hb.k = 0; hb.play = setInterval(()=>{ if(mode!=='home' || hb.k >= hb.frames.length-1){ bsPause(); bsRender(); return; } hb.k++; bsRender(); }, 900); } bsRender(); },
      jump(k){ bsPause(); hb.k = k - 1; bsRender(); }
    }); }
  const root = box.querySelector('.bs-main');
  const cells = a.map((v, i)=>{
    const out = i < f.lo || i > f.hi, cls = [out ? 'out' : '', i===f.mid ? 'mid' : '', f.found===i ? 'hit' : ''].join(' ');
    return `<button type="button" class="bs-c ${cls}" data-v="${v}" aria-label="Search for ${v}"><span class="bs-v">${v}</span><span class="bs-i">${i}</span></button>`; }).join('');
  const ptr = (name, i)=> i==null || i < 0 || i >= a.length ? '' : `<span class="bs-ptr p-${name}" style="--i:${i}">${name}</span>`;
  root.innerHTML = `<div class="bs-top"><label class="bs-target">Find <input type="number" id="bs-t" value="${hb.target}" aria-label="Number to find"></label><span class="bs-hint">or click a number</span></div>
    <div class="bs-arr" style="--n:${a.length}">${cells}<div class="bs-ptrs">${ptr('lo', f.lo)}${ptr('mid', f.mid)}${ptr('hi', f.hi)}</div></div>
    <div class="bs-body"><pre class="bs-code">${BS_CODE.map((l, i)=>`<span class="${i===f.line?'on':''}">${esc(l)}</span>`).join('')}</pre>
      <dl class="bs-vars"><div><dt>lo</dt><dd>${f.lo}</dd></div><div><dt>hi</dt><dd>${f.hi}</dd></div><div><dt>mid</dt><dd>${f.mid==null?'–':f.mid}</dd></div><div><dt>a[mid]</dt><dd>${f.mid==null?'–':a[f.mid]}</dd></div></dl></div>
    <p class="bs-note" aria-live="polite">${esc(f.note)}</p>`;
  hb.bar.sync({k:hb.k + 1, n:hb.frames.length, playing:!!hb.play});
  const t = $('#bs-t'); t.onchange = ()=>{ const v = parseInt(t.value, 10); if(!isNaN(v)) bsSet(v); };
  root.querySelectorAll('.bs-c').forEach(b=> b.onclick = ()=> bsSet(+b.dataset.v));
}
export function bsPause(){ if(hb.play){ clearInterval(hb.play); hb.play = 0; } }
export function bsSet(v){ bsPause(); hb.target = v; hb.frames = bsTrace(hb.a, v); hb.k = 0; bsRender(); }
export function homeAlgo(){
  if(!hb.frames.length) hb.frames = bsTrace(hb.a, hb.target);
  bsRender();
  $('#h-algo-facts').innerHTML = [
    `15 numbers take at most 4 checks. A million take at most 20.`,
    `Each check halves what is left: that is what O(log n) looks like.`,
    `Try a number that is not there, like 50, and watch lo cross hi.`,
  ].map(t=>`<li>${esc(t)}</li>`).join('');
}

/* ---------- one prediction ---------- */
export const HOME_PRED = {
  code: ['a = [1, 2, 3]', 'b = a', 'b.append(4)', 'print(len(a))'],
  options: ['3', '4', 'An error', '[1, 2, 3, 4]'], answer: 1,
  why: '<code>b = a</code> does not copy the list. It gives the same list a second name, so appending through <code>b</code> changes what <code>a</code> sees: four items.',
  lesson: 'py-alias',
};
export const hp = { pick:null };
export function homePred(){
  const P = HOME_PRED, root = $('#h-pred'); if(!root) return;
  const done = hp.pick!=null, right = hp.pick===P.answer;
  root.innerHTML = `<div class="hp-card"><div class="hp-h"><span>Predict the output</span><span class="hp-file">aliasing.py</span></div>
    <pre class="hp-code">${P.code.map((l, i)=>`<span><i>${i+1}</i>${esc(l)}</span>`).join('')}</pre>
    <div class="hp-opts" role="group" aria-label="What does it print?">${P.options.map((o, i)=>`<button type="button" class="hp-o${done && i===P.answer ? ' right' : ''}${done && i===hp.pick && !right ? ' wrong' : ''}" data-i="${i}" ${done ? 'disabled' : ''}><code>${esc(o)}</code></button>`).join('')}</div>
    ${done ? `<div class="hp-res ${right ? 'ok' : 'no'}" aria-live="polite"><b>${right ? 'Right, it prints 4' : 'It prints 4'}</b><p>${P.why}</p>
      <div class="hp-acts">${metaLesson(P.lesson) ? `<button type="button" class="link-arrow" id="hp-lesson">Watch it run in the lesson<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button>` : ''}<button type="button" class="link-btn" id="hp-again">Try again</button></div></div>` : ''}</div>`;
  root.querySelectorAll('.hp-o').forEach(b=> b.onclick = ()=>{ hp.pick = +b.dataset.i; homePred(); });
  const l = $('#hp-lesson'); if(l) l.onclick = ()=> coOpen(P.lesson);
  const a = $('#hp-again'); if(a) a.onclick = ()=>{ hp.pick = null; homePred(); };
}

/* ---------- the student's own progress ---------- */
export function homeYou(){
  const done = lg=> metaLessons(lg).filter(x=>coDone(x.id)).length, all = lg=> metaLessons(lg).length;
  const solved = LR_META.practice.py.filter(isSolved).length;
  const nProbs = LR_META.practice.py.length;
  const sdLast = store.get('lr.sd.last'), sdItem = sdLast && metaSd(sdLast);
  const items = [];
  ['py','java'].forEach(lg=>{ const last = store.get('lr.course.last.'+lg), f = last && metaLesson(last);
    if(f) items.push({k:`${coLangName(lg)} course`, t: f.name || f.title, s:`${f.c.title} · ${done(lg)} of ${all(lg)} lessons done`, go: ()=> coOpen(last), v: done(lg)/all(lg)}); });
  if(sdItem) items.push({k:'System Design', t: sdItem.title, s: sdItem.kind==='concept' ? 'Concept' : 'Design problem', go: ()=> sdOpen(sdLast)});
  { const it = homePlanItem(); if(it) items.push(it); }
  if(solved) items.push({k:'Practice', t:`${solved} of ${nProbs} problems solved`, s:'Open the problem list', go: ()=> setMode('practice'), v: solved/nProbs});
  if(items.length){
    $('#h-you').innerHTML = `<ul class="h-you-list">${items.map((x, i)=>`<li><button type="button" data-you="${i}"><span class="h-you-k">${esc(x.k)}</span><span class="h-you-t">${esc(x.t)}</span><span class="h-you-s">${esc(x.s)}</span>${x.v!=null ? `<span class="h-you-bar" aria-hidden="true"><i style="width:${Math.max(2, Math.round(x.v*100))}%"></i></span>` : ''}</button></li>`).join('')}</ul>`;
    $('#h-you').querySelectorAll('[data-you]').forEach(b=> b.onclick = items[+b.dataset.you].go);
  } else {
    $('#h-you').innerHTML = `<div class="h-you-empty"><p>Nothing here yet. Finish a lesson, solve a problem or open a System Design concept and it shows up here, with where to pick up next.</p><button type="button" class="btn-quiet" id="h-you-start">Start with Python lesson 1</button></div>`;
    $('#h-you-start').onclick = ()=> coOpen(metaLessons('py')[0].id);
  }
}

/* My Plan's line: the plan's own (23-plan.js plHomeItem, which also marks tasks the learner has really finished) once
   the plan is loaded, else the same numbers from the saved plan as it was last saved */
export function homePlanItem(){
  if(typeof lrMaybe('plan').plHomeItem==='function') return lrMod('plan').plHomeItem();
  let P = null; try{ P = JSON.parse(store.get('lr.plan') || 'null'); }catch(e){}
  if(!P || !Array.isArray(P.tasks)) return null;
  const T = pd.today();
  const ts = P.tasks.filter(t=> t.date===T), open = ts.filter(t=> !t.done), left = open.reduce((s, t)=> s + t.mins, 0);
  const total = P.tasks.reduce((s, t)=> s + t.mins, 0), pct = total ? P.tasks.filter(t=> t.done).reduce((s, t)=> s + t.mins, 0) / total : 0;
  const missed = P.tasks.filter(t=> !t.done && t.date < T).length, min = m=> m >= 60 ? (Math.floor(m/60) + ' h' + (m % 60 ? ' ' + (m % 60) + ' min' : '')) : m + ' min';
  return {k:'My Plan', t: ts.length ? (open.length ? `${min(left)} left today` : 'Today is done') : 'Nothing planned today',
    s:`${Math.round(pct*100)}% of the plan done${missed ? ` · ${missed} to catch up` : ''}`, go: ()=> setMode('plan'), v:pct};
}

/* ---------- page ---------- */
export function hrStop(){ bsPause(); hbgStop(); upStop(); if(hr.rig && hr.rig.raf){ cancelAnimationFrame(hr.rig.raf); hr.rig.raf = 0; } }
/* the first screen (the hero's words and action) is drawn at once; the live shop, the paper and the sections further
   down follow in their own tasks after the next frame, so a phone paints the hero and answers taps sooner (Phase 2
   B12: one 450 ms task became several short ones). Leaving Home in between cancels what has not run yet. */
export let hmSeq = 0;
export function renderHome(){
  const tok = ++hmSeq;
  homeCta(); homeYou(); homeWire();
  const later = [
    ()=>{ if(!hr.rig || !document.contains(hr.rig.host) || !hr.rig.svg.isConnected) hrMount(); else { hrSync(); Rig.kick(hr.rig); } },
    upStart, homeTracks, homeAlgo, ()=>{ homePred(); homeRail(); }, hbgStart];
  const next = ()=>{ if(tok!==hmSeq || mode!=='home' || !later.length) return; later.shift()(); setTimeout(next, 0); };
  requestAnimationFrame(()=> setTimeout(next, 0));
}
$('#home-start').onclick = ()=>{ const r = homeResume(); if(r) r.go(); else courseMap(lang); };
document.querySelectorAll('[data-foot]').forEach(b=> b.onclick = ()=>{ const f = b.dataset.foot;
  if(f==='practice') return setMode('practice'); if(f==='design') return setMode('design'); courseMap(f); });
hrBind();
window.addEventListener('resize', ()=>{ if(mode==='home' && hr.rig && hrNarrow()!==hr.narrow) hrMount(); });

/* ---------- the one hero action ----------
   New students get "Start learning". Anyone with saved progress gets "Continue learning", which opens the place they
   last learned in: a course lesson, a System Design concept or problem, a DSA lesson or an Important 150 problem.
   Opening any of those records {k, id, t} in lr.last (00-core.js); DSA and Important 150 progress also carry their own
   times, and older saves without lr.last fall back to the last course lesson, then System Design, then Practice. */
export function homePlace(k, id){
  if(k==='course'){ const f = metaLesson(id); return f && {where:`${coLangName(f.lg)} course · ${f.name || f.title}`, go: ()=> coOpen(id)}; }
  if(k==='sd'){ const it = metaSd(id); return it && {where:`System Design · ${it.title}`, go: ()=> sdOpen(id)}; }
  if(k==='dsa'){ const t = LR_META.dsa[id]; return t && {where:`DSA · ${t}`, go: ()=> dsOpen(id)}; }
  if(k==='i150'){ const t = LR_META.i150[id]; return t && {where:`Important 150 · ${t}`, go: ()=> ivOpen(id)}; }
  return null;
}
export function homeResume(){
  const J = key=>{ try{ return JSON.parse(store.get(key) || 'null'); }catch(e){ return null; } };
  const found = [], add = (k, id, t)=>{ const r = homePlace(k, id); if(r) found.push(Object.assign(r, {t: t || 0})); };
  const last = J('lr.last'); if(last && last.k) add(last.k, last.id, last.t);
  Object.keys(LR_META.dsa).forEach(id=>{ const p = J('lr.dsa.'+id); if(p && p.at) add('dsa', id, p.at); });
  Object.keys(LR_META.i150).forEach(id=>{ const p = J('lr.i150.'+id); if(p && p.last) add('i150', id, p.last); });
  if(found.length) return found.sort((a, b)=> b.t - a.t)[0];
  for(const lg of [lang, lang==='py' ? 'java' : 'py']){ const id = store.get('lr.course.last.'+lg), r = id && homePlace('course', id); if(r) return r; }
  const sd = store.get('lr.sd.last'), r = sd && homePlace('sd', sd); if(r) return r;
  const solved = LR_META.practice.py.filter(isSolved).length;
  if(solved) return {where:`Practice · ${solved} of ${LR_META.practice.py.length} problems solved`, go: ()=> setMode('practice')};
  return null;
}
export function homeCta(){
  const r = homeResume(), b = $('#home-start');
  $('#home-start-t').textContent = r ? 'Continue learning' : 'Start learning';
  b.dataset.state = r ? 'continue' : 'start';
  $('#home-start-where').textContent = r ? r.where : `Begins with the ${coLangName(lang)} course. Progress is saved in this browser.`;
}

/* ---------- the challenge under the live shop ----------
   Checked against the same RigModel.solve result the numbers above come from, every time the student changes something. */
export const HC = {rps:10000, db:.85, fail:1};
export const HC_V = (()=>{ let v = 0; while(v < 100 && hrRps(v) < HC.rps) v++; return v; })();   /* first slider stop at or above 10,000 a second */
export function hrChal(M){
  const box = $('#h-chal'); if(!box) return;
  const db = M.node.db, alive = hr.n - (hr.kill ? 1 : 0);
  const c = [
    {ok: hr.rps >= HC.rps, t:'Traffic ≥ 10k', v: rigFmt.rps(hr.rps)+'/s'},
    {ok: db.util < HC.db, t:'Postgres < 85%', v: rigFmt.pct(Math.min(999, db.util*100))},
    {ok: M.errPct < HC.fail, t:'Failed < 1%', v: rigFmt.pct(M.errPct)},
  ];
  const done = c.every(x=>x.ok);
  box.classList.toggle('done', done);
  const tick = ok=> `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ok ? '<path d="M5 12.5l4.5 4.5L19 7.5"/>' : '<circle cx="12" cy="12" r="6.5"/>'}</svg>`;
  box.innerHTML = `<div class="h-chal-q">${done
      ? `<b>Challenge met.</b> ${rigFmt.rps(hr.rps)} a second on ${alive} app server${alive===1?'':'s'}, Postgres at ${rigFmt.pct(db.util*100)}, ${rigFmt.pct(M.errPct)} failed.${hr.cache ? ' Redis took the reads that would have buried the database.' : ''}${M.p95 > 400 ? ` p95 is still ${rigFmt.ms(M.p95)}, so add app servers to shorten the queue.` : ''}`
      : `<b>Challenge</b> Can you handle 10,000 requests a second without overloading Postgres?`}</div>
    <ul class="h-chal-c">${c.map(x=>`<li class="${x.ok ? 'ok' : ''}">${tick(x.ok)}<span>${x.t}</span><span class="h-chal-v">${x.v}</span></li>`).join('')}</ul>
    ${c[0].ok ? '' : `<button type="button" class="h-chal-go" id="h-chal-go">Set traffic to ${rigFmt.rps(hrRps(HC_V))}/s</button>`}`;
  const go = $('#h-chal-go'); if(go) go.onclick = ()=>{ $('#h-rps').value = HC_V; hrSync(); $('#h-rps').focus(); };
}

/* ---------- the paper under the home page ----------
   A drafting grid (CSS on #home, so it scrolls with the page) and a sparse network of hairline wires on a canvas
   that covers the window and follows the scroll, so the same paper runs from the hero to the footer. Its packets are
   the live shop's own traffic: they arrive as often as the Traffic slider says and the share that fails in the model
   turns red and stops, the same as on the diagram. Text blocks keep calm paper under them. Nothing moves when the
   student prefers reduced motion. Coordinates are page coordinates: (0,0) is the top-left of the home page. */
export const hbg = { cv:null, w:0, h:0, vw:0, vh:0, dpr:1, nodes:[], edges:[], out:{}, pk:[], acc:0, raf:0, last:0, mx:-1e4, my:-1e4, ox:0, oy:0, ro:null, mo:null, col:{}, tm:0 };
export function hbgColors(){
  const cs = getComputedStyle($('#home')), v = k=> cs.getPropertyValue(k).trim();
  hbg.col = {wire: v('--hb-wire'), node: v('--hb-node'), near: v('--hb-near'), cross: v('--hb-cross'), sig: v('--sig'), bad: v('--bad')};
}
/* where the page's top-left corner is in the window right now */
export function hbgOrigin(){ const home = $('#home'), b = home.getBoundingClientRect(); hbg.ox = b.left; hbg.oy = b.top - home.scrollTop; }
export function hbgLayout(){
  const home = $('#home'), cv = hbg.cv; if(!cv || !home || home.hidden) return;
  hbg.dpr = Math.min(2, window.devicePixelRatio || 1); hbg.vw = innerWidth; hbg.vh = innerHeight;
  cv.width = Math.round(hbg.vw*hbg.dpr); cv.height = Math.round(hbg.vh*hbg.dpr); cv.style.width = hbg.vw+'px'; cv.style.height = hbg.vh+'px';
  hbgColors(); hbgOrigin(); hbg.moved = true;
  const W = home.clientWidth, H = home.scrollHeight; hbg.w = W; hbg.h = H;
  const rel = el=>{ const r = el.getBoundingClientRect(); return {l:r.left-hbg.ox, t:r.top-hbg.oy, r:r.right-hbg.ox, b:r.bottom-hbg.oy}; };
  /* solid things (cards, diagrams) get no wires under them; text gets faint ones */
  const solid = ['#h-demo', '#up-stage', '#h-bs', '#h-pred .hp-card', '.h-you-list', '.h-you-empty'].flatMap(q=> [...home.querySelectorAll(q)]).map(rel);
  const calm = ['.h-copy', '.up-t', '.h-head', '.h-tracks', '.h-beats', '.h-feature-text', '.foot-in'].flatMap(q=> [...home.querySelectorAll(q)]).map(rel);
  const inR = (R, x, y, m)=> R.some(r=> x > r.l-m && x < r.r+m && y > r.t-m && y < r.b+m);
  const card = rel($('#h-demo')), hero = rel($('#h-hero'));
  hbg.card = card;
  /* nodes on a jittered grid, the same every visit */
  const rnd = rigRand(2417), step = W < 700 ? 92 : 112, N = [];
  for(let y = step*.6; y < H; y += step) for(let x = step*.5; x < W; x += step){
    const px = x + (rnd()-.5)*step*.7, py = y + (rnd()-.5)*step*.7, skip = rnd();
    if(inR(solid, px, py, 18)) continue;
    if(skip < (py > hero.b ? .38 : .28)) continue;
    N.push({x:px, y:py, a: inR(calm, px, py, 24) ? .22 : 1, big: rnd() < .14});
  }
  /* the shop's card has ports on its left edge where wires plug in, level with the diagram */
  const ports = [];
  if(card.l > 120){ for(let i = 0; i < 4; i++) ports.push({x:card.l, y: card.t + 70 + i*((Math.min(card.b, card.t+330) - card.t - 90)/3), a:1, port:1}); }
  const all = N.concat(ports), E = [], out = {};
  all.forEach((n, i)=> out[i] = []);
  /* each node links to its nearest one or two neighbours further right, so traffic reads as flowing one way */
  N.forEach((n, i)=>{
    const near = all.map((m, j)=>({j, d: Math.hypot(m.x-n.x, (m.y-n.y)*1.25)})).filter(o=> all[o.j].x > n.x + 24 && Math.abs(all[o.j].y - n.y) < step*1.9 && o.d < step*1.9).sort((a, b)=> a.d - b.d).slice(0, rnd() < .45 ? 2 : 1);
    near.forEach(o=>{ E.push({a:i, b:o.j}); out[i].push(E.length-1); });
  });
  E.forEach(e=>{ const A = all[e.a], B = all[e.b], mx = (A.x+B.x)/2; e.p = [A.x, A.y, mx, A.y, mx, B.y, B.x, B.y]; e.L = Math.hypot(B.x-A.x, B.y-A.y)*1.08; e.al = Math.min(A.a, B.a);
    e.t = Math.min(A.y, B.y); e.b = Math.max(A.y, B.y); });
  /* drafting crosses on every other major grid line, away from text and cards */
  const C = [], major = 96;
  for(let y = major; y < H; y += major*2) for(let x = major; x < W; x += major*2){ if(!inR(solid, x, y, 12) && !inR(calm, x, y, 24)) C.push([x, y]); }
  hbg.nodes = all; hbg.edges = E; hbg.out = out; hbg.cross = C; hbg.pk = [];
  hbgDraw();
}
export function hbgPt(e, s){ const [x0,y0,x1,y1,x2,y2,x3,y3] = e.p, u = 1-s;
  return [u*u*u*x0 + 3*u*u*s*x1 + 3*u*s*s*x2 + s*s*s*x3, u*u*u*y0 + 3*u*u*s*y1 + 3*u*s*s*y2 + s*s*s*y3]; }
export function hbgDraw(){
  const c = hbg.cv && hbg.cv.getContext('2d'); if(!c || !hbg.edges) return;
  /* the page's corner is read again only after a scroll or a layout (hbg.moved), not every frame: reading it forces a
     layout, and the frame loop would do that 60 times a second (Phase 2 B12) */
  if(hbg.moved !== false){ hbgOrigin(); hbg.moved = false; }
  if(hbg.sox !== hbg.ox || hbg.soy !== hbg.oy){ const hs = $('#home').style; hs.setProperty('--oy', (hbg.oy - 1)+'px'); hs.setProperty('--ox', (hbg.ox - 1)+'px'); hbg.sox = hbg.ox; hbg.soy = hbg.oy; }
  const top = -hbg.oy - 20, bot = top + hbg.vh + 40;
  c.setTransform(1,0,0,1,0,0); c.clearRect(0, 0, hbg.cv.width, hbg.cv.height);
  c.setTransform(hbg.dpr, 0, 0, hbg.dpr, hbg.dpr*hbg.ox, hbg.dpr*hbg.oy);
  c.lineWidth = 1; c.strokeStyle = hbg.col.wire;
  hbg.edges.forEach(e=>{ if(e.b < top || e.t > bot) return; c.globalAlpha = e.al; c.beginPath(); c.moveTo(e.p[0], e.p[1]); c.bezierCurveTo(e.p[2], e.p[3], e.p[4], e.p[5], e.p[6], e.p[7]); c.stroke(); });
  c.globalAlpha = 1; c.strokeStyle = hbg.col.cross; c.beginPath();
  hbg.cross.forEach(([x, y])=>{ if(y < top || y > bot) return; c.moveTo(x-4, y); c.lineTo(x+4, y); c.moveTo(x, y-4); c.lineTo(x, y+4); }); c.stroke();
  const mx = hbg.mx - hbg.ox, my = hbg.my - hbg.oy;
  hbg.nodes.forEach(n=>{ if(n.port || n.y < top || n.y > bot) return;
    const near = Math.max(0, 1 - Math.hypot(n.x - mx, n.y - my)/180);
    c.fillStyle = near > 0 ? hbg.col.near : hbg.col.node; c.globalAlpha = n.a * (.7 + near*.3);
    c.beginPath(); c.arc(n.x, n.y, n.big ? 2.4 : 1.6, 0, Math.PI*2); c.fill();
    if(n.big){ c.globalAlpha = n.a*.6; c.strokeStyle = hbg.col.node; c.beginPath(); c.arc(n.x, n.y, 5.5, 0, Math.PI*2); c.stroke(); } });
  hbg.pk.forEach(p=>{ const e = hbg.edges[p.e]; if(e.b < top || e.t > bot) return;
    for(let k = 3; k >= 0; k--){ const s = Math.max(0, p.s - k*.035), [x, y] = hbgPt(e, s);
      c.globalAlpha = e.al * (k ? .16*(4-k)/3 : (p.dying ? Math.max(0, 1 - p.dying) : .95)); c.fillStyle = p.bad ? hbg.col.bad : hbg.col.sig;
      c.beginPath(); c.arc(x, y, k ? 1.6 : 2.2, 0, Math.PI*2); c.fill(); } });
  c.globalAlpha = 1;
}
export function hbgFrame(t){
  hbg.raf = 0;
  if(mode!=='home' || document.hidden) return;
  const dt = hbg.last ? Math.min(.05, (t - hbg.last)/1000) : 0; hbg.last = t;
  const M = hr.rig && hr.rig.M;
  if(M && hbg.edges.length){
    /* the live shop's traffic, on the same log scale its own wires use for packets; they start in the part of the page you can see */
    const top = -hbg.oy, bot = top + hbg.vh;
    hbg.acc += Math.min(6, .35 + Math.log10(M.rps + 1)*.9 - 1.4) * dt * Math.max(1, hbg.vh/900);
    const starts = []; hbg.edges.forEach((e, i)=>{ const A = hbg.nodes[e.a]; if(A.x < hbg.w*.3 && A.y > top && A.y < bot) starts.push(i); });
    while(hbg.acc >= 1){ hbg.acc -= 1; if(starts.length) hbg.pk.push({e: starts[Math.floor(Math.random()*starts.length)], s:0, bad: Math.random()*100 < M.errPct, hops:0}); }
  }
  hbg.pk = hbg.pk.filter(p=>{
    const e = hbg.edges[p.e];
    if(p.dying){ p.dying += dt*2.5; return p.dying < 1; }
    p.s += dt*46/e.L;
    if(p.bad && p.hops >= 1 && p.s > .55){ p.dying = .01; return true; }
    if(p.s < 1) return true;
    const nx = hbg.out[e.b]; if(!nx || !nx.length || p.hops > 10) return false;
    p.e = nx[Math.floor(Math.random()*nx.length)]; p.s = 0; p.hops++; return true;
  });
  hbgDraw();
  hbg.raf = requestAnimationFrame(hbgFrame);
}
export function hbgKick(){ if(!RM && !hbg.raf && mode==='home'){ hbg.last = 0; hbg.raf = requestAnimationFrame(hbgFrame); } }
export function hbgStop(){ if(hbg.raf){ cancelAnimationFrame(hbg.raf); hbg.raf = 0; } }
export function hbgStart(){
  const home = $('#home'); hbg.cv = $('#h-bg-net'); if(!home || !hbg.cv) return;
  if(!hbg.ro){
    const later = ()=>{ clearTimeout(hbg.tm); hbg.tm = setTimeout(()=>{ if(mode==='home') hbgLayout(); }, 150); };
    hbg.ro = new ResizeObserver(later); [...home.children].forEach(el=> hbg.ro.observe(el));
    window.addEventListener('resize', later);
    hbg.mo = new MutationObserver(later); hbg.mo.observe(document.documentElement, {attributes:true, attributeFilter:['data-theme']});
    document.addEventListener('visibilitychange', hbgKick);
    /* with reduced motion nothing animates, so the paper is redrawn as the page scrolls */
    let sq = 0; const onScroll = ()=>{ hbg.moved = true; if(RM && mode==='home' && !sq) sq = requestAnimationFrame(()=>{ sq = 0; hbgDraw(); }); };
    home.addEventListener('scroll', onScroll, {passive:true}); window.addEventListener('scroll', onScroll, {passive:true});
    /* the paper notices the pointer: the grid sharpens and nearby nodes lift, nothing more */
    if(!RM && matchMedia('(pointer: fine)').matches){
      let q = 0;
      home.addEventListener('pointermove', e=>{ hbg.mx = e.clientX; hbg.my = e.clientY;
        if(!q){ q = requestAnimationFrame(()=>{ q = 0; home.style.setProperty('--mx', hbg.mx+'px'); home.style.setProperty('--my', hbg.my+'px'); if(RM) hbgDraw(); home.classList.add('lens'); }); } });
      home.addEventListener('pointerleave', ()=>{ hbg.mx = hbg.my = -1e4; home.classList.remove('lens'); });
    }
  }
  requestAnimationFrame(()=>{ hbgLayout(); hbgKick(); });
}

/* ---------- the wire under "by running it" ----------
   The site's signature: one ember packet runs along a hairline once, then rests at the end of the line. */
export let hwDone = false;
export function homeWire(){
  const svg = $('.h-wire'); if(!svg) return;
  const w = Math.max(40, Math.round(svg.getBoundingClientRect().width)), d = `M2 8C${w*.2} 8 ${w*.25} 4 ${w*.42} 4S${w*.68} 11 ${w-3} 7`;
  svg.setAttribute('viewBox', `0 0 ${w} 14`); svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  const p = svg.querySelector('.h-wire-p'), k = svg.querySelector('.h-wire-k'); p.setAttribute('d', d);
  const L = p.getTotalLength(), end = p.getPointAtLength(L);
  if(RM || hwDone || !k.animate){ k.setAttribute('cx', end.x); k.setAttribute('cy', end.y); svg.classList.add('on'); return; }
  hwDone = true; svg.classList.add('on');
  k.setAttribute("cx", 2); k.setAttribute("cy", 8);
  const t0 = performance.now() + 450, dur = 1300, ease = x=> 1 - Math.pow(1 - x, 3);
  const step = now=>{ const x = Math.max(0, Math.min(1, (now - t0)/dur)), q = p.getPointAtLength(L*ease(x));
    k.setAttribute('cx', q.x.toFixed(1)); k.setAttribute('cy', q.y.toFixed(1)); if(x < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
  setTimeout(()=> $('#home').classList.add('h-entered'), 1400);
}
window.addEventListener('resize', ()=>{ if(mode==='home') homeWire(); });

/* ---------- the rail down the page ----------
   Each section has a node on one hairline; the one you are reading takes the ember packet. */
export let hrailIO = null;
export function homeRail(){
  if(hrailIO || !('IntersectionObserver' in window)) return;
  const secs = [...document.querySelectorAll('#home .h-sec')];
  hrailIO = new IntersectionObserver(()=>{
    const mid = window.innerHeight*.45;
    let cur = null; secs.forEach(s=>{ const b = s.getBoundingClientRect(); if(b.top < mid && b.bottom > mid) cur = s; });
    secs.forEach(s=> s.classList.toggle('here', s===cur));
  }, {threshold:[0, .25, .5, .75, 1], rootMargin:'-40% 0px -50% 0px'});
  secs.forEach(s=> hrailIO.observe(s));
}
/* Home is a page like the others (00d-modes.js modeDraw): its hero pauses when another page is drawn */
PAGES.home = {el:'#home', render: renderHome, stop: hrStop};
