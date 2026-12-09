/* 24e-challenge-modes.js: how a challenge is practised, and the daily fix.
   Guided (the default)  hints one at a time, the reference on request, and a path through the test scenarios: after
                         each run it names the first scenario that still fails, the failing test's own fix, and the run
                         to watch on the canvas.
   Interview             the challenge's own time on a clock, on a separate canvas; no hints, no reference, and
                         CH_IV_RUNS test runs (like checking an idea with the interviewer). Finishing, or running out of
                         time, runs every test on the final design and keeps a report.
   Daily fix             #/build/daily: one broken design a day, taken from a challenge's own broken designs (the ones
                         its tests are checked to fail). Fixed means every test of that challenge passes.
   Storage (synced): lr.build.ch.<id>.iv = the interview canvas; progress .p gains iv (the running interview) and ivs
   (finished ones); lr.build.ivlog = finished interviews for My Plan; lr.build.daily = {date: record};
   lr.build.daily.d = today's fix canvas. */

const CH_IV_RUNS = 3;
const CH_DAILY_KEY = 'lr.build.daily', CH_DAILY_D = 'lr.build.daily.d', CH_IVLOG = 'lr.build.ivlog';
const chJSON = (k, d)=>{ try{ const v = JSON.parse(store.get(k) || 'null'); return v==null ? d : v; }catch(e){ return d; } };

/* where the canvas being edited is kept */
function chDKey(){
  if(bd.daily) return CH_DAILY_D;
  return chKey(bd.ch.id, bd.chMode==='interview' ? 'iv' : 'd');
}
function chLoadB(C){
  let B = chJSON(chDKey(), null);
  if(bd.daily && (!B || B.date!==bd.daily.date || B.id!==C.id)){ const bad = C.bad[bd.daily.bad]; B = {nodes:bad.nodes.map(n=> Object.assign({}, n)), edges:bad.edges.map(e=> [...e]), date:bd.daily.date, id:C.id}; }
  if(!B || !B.nodes || !B.nodes.some(n=> n.kind==='client')) B = chStart(C);
  B.reads = C.traffic.reads; B.rpsBase = B.rps = B.rps || C.traffic.rps;
  return B;
}
function chSaveB(B){
  const D = {nodes:B.nodes.map(bdClean), edges:B.edges, rps:B.rpsBase || B.rps, reads:B.reads};
  if(bd.daily){ D.date = bd.daily.date; D.id = bd.ch.id; }
  store.set(chDKey(), JSON.stringify(D));
}

/* ---------- interview mode ---------- */
function chIvLeft(C, iv){ return Math.max(0, C.minutes*60 - Math.floor((Date.now() - iv.start)/1000)); }
const chClock = s=> Math.floor(s/60) + ':' + String(s % 60).padStart(2, '0');
function chSetMode(m){
  const C = bd.ch; if(!C || bd.daily || m===bd.chMode || bd.chBusy) return;
  bdStop(); chReset(); bd.chMode = m; bd.chIvRep = null;
  bd.B = chLoadB(C); if(m==='interview') bd.chTab = 'problem';
  renderBuild();
}
function chIvStart(){
  const C = bd.ch;
  chSetP(C.id, p=>{ p.iv = {start:Date.now(), runs:0}; });
  store.set(chKey(C.id, 'iv'), 'null');
  bdStop(); chReset(); bd.chIvRep = null; bd.B = chLoadB(C); bd.chTab = 'problem';
  renderBuild();
}
function chIvTick(){
  const C = bd.ch, iv = C && chP(C.id).iv, el = $('#ch-clock');
  if(!iv || bd.chMode!=='interview'){ clearInterval(bd.chIvT); bd.chIvT = 0; return; }
  const left = chIvLeft(C, iv);
  if(el){ el.textContent = chClock(left); el.parentElement.classList.toggle('low', left <= 300); }
  if(left <= 0){ clearInterval(bd.chIvT); bd.chIvT = 0; chIvFinish(true); }
}
/* the final run: every test on the design as it stands, recorded with the time and runs used */
async function chIvFinish(timeUp){
  const C = bd.ch; if(!C || bd.chBusy) return;
  const iv = chP(C.id).iv; if(!iv) return;
  chPlayStop(true);
  const D = chDesign(), sig = chSig(D), scens = chScens(C), runs = {};
  for(let i = 0; i < scens.length; i++){
    bd.chBusy = {i, n:scens.length, name:CH_SCEN[scens[i]].name}; chPaintRes();
    await new Promise(r=> setTimeout(r, 30));
    if(bd.ch!==C) return;
    runs[scens[i]] = chRun(D, C.traffic, scens[i]);
  }
  const E = chEvaluate(C, D, runs), base = E.runs.normal || E.runs[scens[0]];
  const rep = {at:Date.now(), secs:Math.min(C.minutes*60, Math.round((Date.now() - iv.start)/1000)), limit:C.minutes*60, runs:iv.runs, passed:E.passed, total:E.total, ok:E.ok, cost:base.cost, timeUp:!!timeUp};
  chSetP(C.id, p=>{ delete p.iv; p.ivs = [rep, ...(p.ivs || [])].slice(0, 10); p.total = E.total; if(!(p.best >= E.passed)) p.best = E.passed; if(E.ok && !p.solved){ p.solved = Date.now(); p.solvedIv = 1; } });
  const log = chJSON(CH_IVLOG, []); log.unshift({at:rep.at, id:C.id, passed:rep.passed, total:rep.total, ok:rep.ok}); store.set(CH_IVLOG, JSON.stringify(log.slice(0, 100)));
  bd.chBusy = null; bd.chRes = {E, sig, D}; bd.chIvRep = rep;
  renderBuild();
  const tt = $('#ch-tests'); if(tt) tt.scrollIntoView({behavior: RM ? 'auto' : 'smooth', block:'start'});
}
function chIvAbandon(){
  const C = bd.ch; chSetP(C.id, p=>{ delete p.iv; }); bd.chRes = null; bd.chIvRep = null; renderBuild();
}
/* the bar under the title: mode switch, and in interview mode the clock or the start card */
function chModeBar(){
  const C = bd.ch, p = chP(C.id), iv = p.iv;
  if(bd.daily) return '';
  const sw = `<div class="seg-tabs sm ch-mode" role="tablist" aria-label="How to practise"><button type="button" role="tab" data-chm="guided" aria-selected="${bd.chMode!=='interview'}">Guided</button><button type="button" role="tab" data-chm="interview" aria-selected="${bd.chMode==='interview'}">Interview${iv ? ' <span class="ch-live" aria-label="running"></span>' : ''}</button></div>`;
  if(bd.chMode!=='interview') return `<div class="ch-modebar">${sw}<p>Hints one at a time, a path through the tests, and the reference when you ask for it.</p></div>`;
  if(iv){
    const left = chIvLeft(C, iv), rl = CH_IV_RUNS - (iv.runs || 0);
    return `<div class="ch-modebar on">${sw}<div class="ch-ivbar"><span class="ch-clockw${left <= 300 ? ' low' : ''}"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13" r="7.5"/><path d="M12 9v4l2.5 2M10 3h4"/></svg><b class="tnum" id="ch-clock" role="timer" aria-label="Time left">${chClock(left)}</b> left</span>
      <span class="tnum">${rl} of ${CH_IV_RUNS} test runs left</span><span class="ch-ivx">Hints and the reference are closed.</span>
      <button type="button" class="btn-ink sm" id="ch-ivdone">Finish and see my result</button><button type="button" class="ch-l" id="ch-ivquit">Abandon</button></div></div>`;
  }
  const past = (p.ivs || []).slice(0, 3);
  return `<div class="ch-modebar on">${sw}<div class="ch-ivstart"><p><b>Practise it like the real thing.</b> ${C.minutes} minutes on the clock, on a fresh canvas (your guided design is kept). No hints and no reference. You can run the tests ${CH_IV_RUNS} times, the way you would check an idea with the interviewer. When you finish, or time runs out, every test is run on your final design.</p>
    <button type="button" class="btn-ink" id="ch-ivgo">Start the ${C.minutes}-minute clock</button>
    ${past.length ? `<p class="ch-ivpast">Earlier: ${past.map(r=> `<span class="tnum">${r.passed}/${r.total} in ${chClock(r.secs)}${r.ok ? ' · passed' : ''}</span>`).join(' · ')}</p>` : ''}</div></div>`;
}
function chModeBind(){
  document.querySelectorAll('#build [data-chm]').forEach(b=> b.onclick = ()=> chSetMode(b.dataset.chm));
  const g = $('#ch-ivgo'); if(g) g.onclick = chIvStart;
  const d = $('#ch-ivdone'); if(d) d.onclick = ()=> chIvFinish(false);
  const q = $('#ch-ivquit'); if(q) q.onclick = ()=>{ if(!q.dataset.sure){ q.dataset.sure = '1'; q.textContent = 'Abandon without a result?'; return; } chIvAbandon(); };
  clearInterval(bd.chIvT); bd.chIvT = 0;
  if(bd.chMode==='interview' && bd.ch && chP(bd.ch.id).iv){ bd.chIvT = setInterval(chIvTick, 1000); chIvTick(); }
}
function chIvReport(){
  const r = bd.chIvRep; if(!r) return '';
  return `<div class="ch-ivrep ${r.ok ? 'ok' : 'no'}"><h4>Interview result</h4><dl class="ch-nums">
    <div><dt>Tests passed</dt><dd class="tnum">${r.passed} of ${r.total}</dd></div><div><dt>Time used</dt><dd class="tnum">${chClock(r.secs)} of ${chClock(r.limit)}${r.timeUp ? ' (time ran out)' : ''}</dd></div>
    <div><dt>Test runs before the end</dt><dd class="tnum">${r.runs} of ${CH_IV_RUNS}</dd></div><div><dt>Monthly cost</dt><dd class="tnum">${rigFmt.usd(r.cost)}</dd></div></dl>
    <p>${r.ok ? 'Your final design meets every requirement the simulator checks, without hints or the reference.' : 'The tests below show what your final design missed. Switch to Guided to keep working on it with hints, or start another interview.'}</p>
    <button type="button" class="btn sm" id="ch-ivkeep">Continue this design in Guided</button></div>`;
}
function chIvKeep(){
  const C = bd.ch, D = chJSON(chKey(C.id, 'iv'), null); if(!D) return;
  store.set(chKey(C.id, 'd'), JSON.stringify(D)); bd.chMode = 'interview'; chSetMode('guided');
  toast('Your interview design is now your guided design.');
}

/* ---------- guided mode: a path through the scenarios ---------- */
const chSent = name => name.charAt(0).toLowerCase() + name.slice(1) + (/[?.!]$/.test(name) ? '' : '.');
function chPath(C, E){
  const scens = chScens(C), st = scens.map(s=>{ const cs = E ? E.checks.filter(c=> c.scen===s) : []; return {s, n:chChecks(C).filter(c=> c.scen===s).length, ok:cs.filter(c=> c.pass).length, run:!!E}; });
  const cur = E ? st.findIndex(x=> x.ok < x.n) : 0;
  const steps = `<ol class="ch-path">${st.map((x, i)=> `<li class="${x.run ? (x.ok===x.n ? 'p-ok' : 'p-no') : ''}${i===cur ? ' p-cur' : ''}"><span class="ch-pi">${x.run && x.ok===x.n ? CH_TICK : i + 1}</span><span>${esc(CH_SCEN[x.s].name)}<em class="tnum">${x.run ? `${x.ok}/${x.n}` : `${x.n} test${x.n > 1 ? 's' : ''}`}</em></span></li>`).join('')}</ol>`;
  if(!E) return `<div class="ch-guide">${steps}<p><b>Start with “${esc(CH_SCEN[scens[0]].name)}”</b> ${esc(CH_SCEN[scens[0]].line(C.traffic))} Build until you think it holds, then run the tests.</p></div>`;
  if(cur < 0) return `<div class="ch-guide">${steps}<p><b>Every scenario passes.</b> Compare with the reference to see another way, or try it in Interview mode.</p></div>`;
  const c = E.checks.find(x=> x.scen===st[cur].s && !x.pass), k = chP(C.id).hints || 0;
  return `<div class="ch-guide">${steps}<p><b>Next: ${esc(chSent(CH_SCEN[c.scen].name))}</b> “${esc(c.label)}” measured <span class="tnum">${esc(chFmt(c.metric, c.measured))}</span> and needs ${esc(chFmtTarget(c))}. ${esc(c.fix)}</p>
    <span class="ch-tlb"><button type="button" class="ch-tl-b" data-play="${c.scen}">Watch this run on your canvas</button>${k < C.hints.length ? `<button type="button" class="ch-tl-b" id="ch-ghint">Still stuck? Hint ${k + 1} of ${C.hints.length}</button>` : ''}</span></div>`;
}
function chGuideBind(){
  const h = $('#ch-ghint'); if(!h) return;
  h.onclick = ()=>{ const C = bd.ch; chSetP(C.id, p=>{ p.hints = Math.min(C.hints.length, (p.hints || 0) + 1); }); bd.chTab = 'hints';
    document.querySelectorAll('#build [data-bt]').forEach(x=> x.setAttribute('aria-selected', x.dataset.bt==='hints'));
    $('#ch-bp').innerHTML = chBrief('hints'); const t = document.querySelector('#build [data-bt="hints"] .tnum'); if(t) t.textContent = `${chP(C.id).hints}/${C.hints.length}`; chBriefBind();
    chPaintRes(); const b = document.querySelector('.ch-brief'); if(b) b.scrollIntoView({behavior: RM ? 'auto' : 'smooth', block:'start'}); };
}

/* ---------- the daily fix ---------- */
/* every broken design of every challenge, in a fixed order; the date picks one, so everyone gets the same one */
const CH_DAILY_POOL = CH_DATA.flatMap(C=> (C.bad || []).map((b, i)=> [C.id, i]));
function chDailyPick(date){
  let h = 2166136261; for(const ch of 'lr-daily:' + date){ h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
  const [id, bad] = CH_DAILY_POOL[h % CH_DAILY_POOL.length]; return {date, id, bad};
}
function chDailyLog(){ const L = chJSON(CH_DAILY_KEY, {}); return L && typeof L==='object' && !Array.isArray(L) ? L : {}; }
function chDailySet(date, f){
  const L = chDailyLog(), r = L[date] || (L[date] = Object.assign({runs:0}, chDailyPick(date))); f(r);
  const keep = Object.keys(L).sort().slice(-90), out = {}; keep.forEach(k=> out[k] = L[k]);
  store.set(CH_DAILY_KEY, JSON.stringify(out));
}
/* days in a row with a fix, ending today, or yesterday when today is not done yet */
function chDailyStreak(){
  const L = chDailyLog(); let d = pd.today(), n = 0;
  if(!(L[d] && L[d].solved)) d = pd.add(d, -1);
  while(L[d] && L[d].solved){ n++; d = pd.add(d, -1); }
  return n;
}
function chDailyOpen(){
  const T = pd.today(), pick = chDailyPick(T), C = CH_BY[pick.id]; if(!C) return;
  if(bd.ch && bd.daily && bd.daily.date===T && mode==='build') return;
  bdStop(); chReset(); bd.chIvRep = null;
  bd.ch = C; bd.daily = pick; bd.chMode = 'guided'; bd.view = 'ch'; bd.chTab = 'problem'; bd.B = chLoadB(C);
  chDailySet(T, r=>{ if(!r.opened) r.opened = Date.now(); });
  if(mode!=='build') setMode('build'); else { renderBuild(); routeSync(); }
  scrollTo(0, 0);
}
function chDailyBanner(){
  const D = bd.daily; if(!D) return '';
  const C = bd.ch, r = chDailyLog()[D.date] || {}, bad = C.bad[D.bad];
  return `<div class="ch-daily-b${r.solved ? ' ok' : ''}"><p><b>${r.solved ? 'Fixed.' : 'Someone built this, and it breaks.'}</b> ${r.solved ? `Every test passes after ${r.runs} run${r.runs===1 ? '' : 's'}. A new broken design arrives tomorrow.` : `The design on the canvas is “${esc(bad.name)}”. Run the tests to see what fails, watch the failing run on your canvas, then change the design until every test passes.`}</p>
    ${chDailyStreak() ? `<span class="tnum">${chDailyStreak()} day${chDailyStreak()===1 ? '' : 's'} in a row</span>` : ''}</div>`;
}
function chDailyRecord(E){
  if(!bd.daily) return;
  chDailySet(bd.daily.date, r=>{ r.runs = (r.runs || 0) + 1; r.total = E.total; if(!(r.best >= E.passed)) r.best = E.passed; if(r.first==null) r.first = E.passed; if(E.ok && !r.solved){ r.solved = Date.now(); r.hints = chP(bd.ch.id).hints || 0; } });
}
/* the card at the top of the library */
function chDailyCard(){
  const T = pd.today(), P = chDailyPick(T), C = CH_BY[P.id], r = chDailyLog()[T] || {}, s = chDailyStreak();
  if(!C) return '';
  return `<section class="ch-daily" aria-label="Daily fix"><div><p class="al-eye">Daily fix · ${esc(pd.fmt(T))}</p><h2>${esc(C.title)}</h2>
    <p>${r.solved ? `Fixed in ${r.runs} run${r.runs===1 ? '' : 's'}. Come back tomorrow for another broken design.` : `A broken design is waiting: “${esc(C.bad[P.bad].name)}”. Find what fails under the challenge's tests and fix it.`}</p></div>
    <div class="ch-daily-r"><span class="tnum">${s ? `${s} day${s===1 ? '' : 's'} in a row` : 'No streak yet'}</span><button type="button" class="${r.solved ? 'btn' : 'btn-ink'}" id="ch-dgo">${r.solved ? 'Open it again' : r.runs ? 'Keep fixing' : 'Fix it'}</button></div></section>`;
}

/* ---------- My Plan: the daily fix is a task on study days when the plan includes system design ---------- */
function chPlanDaily(P){
  if(!P || !P.tasks) return false;
  const T = pd.today(), L = chDailyLog(); let ch = false;
  /* a daily fix only belongs to its own day: unfinished ones from earlier days are dropped, not carried over */
  const before = P.tasks.length; P.tasks = P.tasks.filter(t=> t.kind!=='daily' || t.done || t.ref >= T); ch = P.tasks.length!==before;
  const has = d=> P.tasks.some(t=> t.kind==='daily' && t.ref===d);
  const mk = (d, o)=> Object.assign({kind:'daily', ref:d, title:'Daily fix: ' + ((CH_BY[chDailyPick(d).id] || {}).title || 'a broken design'), sub:'System design · fix a broken architecture', mins:15, id:plId(), ord:-1, date:d, pin:true, done:0}, o);
  /* it takes 15 minutes of today, so the rest of the plan is laid out again around it */
  if((P.topics || []).includes('sd') && plIsStudy(P, T) && !has(T)){ P.tasks.push(mk(T)); plLayout(P, T); ch = true; }
  /* fixes done on days without a task still show on the calendar */
  Object.keys(L).forEach(d=>{ if(L[d].solved && !has(d)){ P.tasks.push(mk(d, {done:L[d].solved, auto:1})); ch = true; } });
  return ch;
}
function chPlanDailyDone(t){ const r = chDailyLog()[t.ref]; return !!(r && r.solved); }

Object.assign(window.LR_CH, {daily:chDailyOpen, dailyPick:chDailyPick, dailyLog:chDailyLog, dailyStreak:chDailyStreak, dailyPool:CH_DAILY_POOL, setMode:chSetMode, ivStart:chIvStart, ivFinish:chIvFinish, ivRuns:CH_IV_RUNS});
