/* 24d-challenges.js: Interview Challenges inside the architecture playground.
   #/build               the free playground (24-build.js)
   #/build/challenges    the challenge library: progress, filters, one row per challenge, grouped by difficulty or by company
   #/build/c/<id>        one challenge: the brief, an empty canvas with only Users on it, the tests and, on request,
                         the reference design with its own measured results and a step-through of its request flow.
   The learner builds with the same editor as the free playground. "Run the tests" sends their design through the
   challenge's scenarios with the engine in 24c-challenge-engine.js; nothing here looks for particular parts.
   Storage (synced, in the progress file): lr.build.ch.<id>.d = the learner's design, lr.build.ch.<id>.p = progress. */
import { sdPath } from './07f-sd-path.js';
import { $, RM, esc, store } from './00-core.js';
import { lrSteps } from './00a-steps.js';
import { lrHas, lrWith } from './00c-loader.js';
import { mode, setMode } from './00d-modes.js';
import { pd, toast } from './00e-ui.js';
import { tnAskAbout } from './00f-late.js';
import { CH_LEVELS, chJSON, chKey, chLevelName, chP } from './07d-meta.js';
import { sdOpen } from './12-design.js';
import { routeSync } from './16-router.js';
import { RIG_KINDS, Rig, RigModel, rigFmt } from './17-rig.js';
import { bd, bdChart, bdClean, bdControls, bdLoad, bdNodeBars, bdNums, bdPreset, bdStop, renderBuild } from './24-build.js';
import { CH_SCEN, CH_UNSUPPORTED, chBlame, chChecks, chClone, chDeadEnds, chEvaluate, chFlows, chFmt, chFmtTarget, chMarkLost, chRun, chScens, chSpec } from './24c-challenge-engine.js';
import { CH_IV_RUNS, chDailyBanner, chDailyCard, chDailyOpen, chDailyRecord, chGuideBind, chIvKeep, chIvReport, chLoadB, chModeBar, chModeBind, chPath } from './24e-challenge-modes.js';
import { SD_PROBLEMS } from './gen/design.SD_PROBLEMS.js';
import { SD_CONCEPTS } from './gen/design.SD_CONCEPTS.js';
import { CH_DATA } from './gen/challenges.CH_DATA.js';

export const CH_BY = {}; CH_DATA.forEach(C=> CH_BY[C.id] = C);
/* library filters (CH_DATA is already in difficulty order). view: 'all' (grouped by difficulty) or 'co' (grouped by the company candidates reported it at).
   co: company name or 'general' (no report); time: 'short' <= 35 min, 'mid' 40-45, 'long' >= 50; exp: experience level;
   cc: concepts, a challenge matches if it uses any of them; more: the extra filters are shown. */
export const chf = { lvl:'all', st:'all', src:'all', q:'', view:'all', co:'all', time:'all', exp:'all', cc:[], more:false };
export const CH_TIMES = [['short', 'Up to 35 min', m=> m <= 35], ['mid', '40 to 45 min', m=> m > 35 && m < 50], ['long', '50 min or more', m=> m >= 50]];
export const CH_EXP = [['entry', 'Entry'], ['mid', 'Mid'], ['senior', 'Senior'], ['staff', 'Staff']];
export function chSetP(id, f){ const p = chP(id); f(p); p.last = Date.now(); store.set(chKey(id, 'p'), JSON.stringify(p)); }
export function chStatus(id){ const p = chP(id); return p.solved ? 'done' : (p.runs || p.hints || store.get(chKey(id, 'd'))) ? 'started' : 'new'; }
export function chCompanies(C){ return [...new Set((C.reported || []).map(r=> r.company))]; }
export function chListWords(a){ return a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1]; }
/* where a challenge comes from: candidate reports with their source, or general practice */
export function chOrigin(C){
  const R = C.reported || [];
  if(!R.length) return `<p class="ch-orig"><b>General interview practice.</b> Written for Learners Room and not linked to any company.</p>`;
  const conf = {high:'High confidence', medium:'Medium confidence', low:'Low confidence: a related question, not this exact one'};
  return `<div class="ch-orig"><b>Reported in interviews by candidates</b><ul>${R.map(r=> `<li><span class="ch-co">${esc(r.company)}</span> ${esc(r.asked)} <span class="ch-own">(in our words)</span> · <a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(r.source)}</a>${r.date ? `, ${esc(r.date)}` : ''} · ${esc(conf[r.confidence] || r.confidence)}</li>`).join('')}</ul>
    <p>These are candidates' own accounts, collected by the source named and checked by us on ${esc(R[0].verified || '')}. They are not questions confirmed or published by the company, and the company did not write, review or endorse this challenge. The brief, numbers, tests and reference here are written independently for Learners Room.</p>
    <p class="ch-tm">${CH_TM}</p></div>`;
}
export function chLessons(C){ return (C.lessons || []).map(s=>{ const [k, id] = s.split(':'); const L = k==='problem' ? SD_PROBLEMS[id] : SD_CONCEPTS[id]; return L ? {id, kind:k, title:L.title} : null; }).filter(Boolean); }
export const CH_TICK = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
export const CH_CROSS = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17"/></svg>';
export function chDot(id){ const s = chStatus(id); return s==='done' ? `<span class="ds-st done" aria-label="Passed">${CH_TICK}</span>` : s==='started' ? '<span class="ds-st started" aria-label="Started"></span>' : '<span class="ds-st" aria-label="Not started"></span>'; }

/* ---------- from a lesson: "Now build it yourself" ----------
   A problem lesson offers the challenge whose first lesson it is, else (like a concept lesson) a challenge that lists it.
   The challenge opens on an empty canvas: the lesson's architecture is not copied in. */
export function chForLesson(kind, id){
  const key = kind + ':' + id, all = CH_DATA.filter(C=> (C.lessons || []).includes(key));
  const pick = L=> L.find(C=> C.source==='lesson') || L[0];
  return pick(all.filter(C=> C.lessons[0]===key)) || pick(all);
}

/* ---------- switching between the free playground, the library and a challenge ---------- */
export function chTabs(active){
  const done = CH_DATA.filter(C=> chP(C.id).solved).length;
  return `${sdPath('sd', 'build', {build:[done, CH_DATA.length]})}<div class="seg-tabs ch-tabs" role="tablist" aria-label="Playground mode"><button type="button" role="tab" data-chv="free" aria-selected="${active==='free'}">Free playground</button><button type="button" role="tab" data-chv="lib" aria-selected="${active==='lib'}">Interview challenges <span class="tnum">${done ? done + '/' : ''}${CH_DATA.length}</span></button></div>`;
}
export function chTabsBind(){ document.querySelectorAll('#build [data-chv]').forEach(b=> b.onclick = ()=>{ if(b.getAttribute('aria-selected')==='true' && !bd.ch) return; chLeave(b.dataset.chv); }); }
export function chReset(){ bd.undo = []; bd.redo = []; bd.sel = null; bd.esel = null; bd.multi = []; bd.link = null; bd.scen = null; bd.hist = []; bd.t = 0; bd.M = null; bd.chRes = null; bd.chRef = false; bd.chRefE = null; bd.chStep = 0; bd.chBusy = null; clearInterval(bd.chIvT); bd.chIvT = 0; }
export function chStart(C){ return {nodes:[{id:'users', kind:'client', x:90, y:280, label:'Users'}], edges:[], rps:C.traffic.rps, reads:C.traffic.reads}; }
export function chOpen(id){
  const C = CH_BY[id]; if(!C) return;
  /* its brief, traffic, tests and reference arrive in its own bundle (build.py heavy_split, ch-<n>): fetched first */
  if(C._b && !lrHas(C._b)) return lrWith(C._b, ()=> chOpen(id));
  if(bd.ch && bd.ch.id===id && !bd.daily && mode==='build'){ return; }
  bdStop(); chReset(); bd.chIvRep = null; bd.daily = null;
  /* an interview that is still running reopens in interview mode, with its clock */
  bd.ch = C; bd.chMode = chP(id).iv ? 'interview' : 'guided'; bd.view = 'ch'; bd.B = chLoadB(C); bd.chTab = 'problem';
  if(mode!=='build') setMode('build'); else { renderBuild(); routeSync(); }
  scrollTo(0, 0);
}
export function chLeave(view){
  bdStop();
  if(bd.ch){ chReset(); bd.ch = null; bd.daily = null; bd.B = bdLoad() || bdPreset('starter'); bd.B.rpsBase = bd.B.rps; }
  bd.view = view==='lib' ? 'lib' : 'free';
  renderBuild(); routeSync(); scrollTo(0, 0);
}
export function chRoute(sub){
  const m = /^c\/(.+)$/.exec(sub || '');
  if(m && CH_BY[m[1]]){ chOpen(m[1]); return; }
  if(sub==='daily'){ chDailyOpen(); return; }
  const v = sub==='challenges' ? 'lib' : 'free';
  if(bd.ch || bd.view!==v){ bdStop(); if(bd.ch){ chReset(); bd.ch = null; bd.daily = null; bd.B = bdLoad() || bdPreset('starter'); bd.B.rpsBase = bd.B.rps; } bd.view = v; renderBuild(); }
}

/* ---------- the library ---------- */
export function chRows(){
  const q = chf.q.trim().toLowerCase(), tm = CH_TIMES.find(t=> t[0]===chf.time);
  return CH_DATA.filter(C=> (chf.lvl==='all' || C.level===chf.lvl) && (chf.src==='all' || (C.source || 'interview')===chf.src) && (chf.st==='all' || chStatus(C.id)===chf.st) &&
    (chf.co==='all' || (chf.co==='general' ? !chCompanies(C).length : chCompanies(C).includes(chf.co))) &&
    (!tm || tm[2](C.minutes)) && (chf.exp==='all' || (C.experience || []).includes(chf.exp)) &&
    (!chf.cc.length || (C.concepts || []).some(c=> chf.cc.includes(c))) &&
    (!q || [C.title, C.brief, ...(C.topics || []), ...(C.concepts || [])].some(t=> t.toLowerCase().includes(q))));
}
/* companies with at least one sourced report, most reported first */
export function chCoList(){
  const n = {}; CH_DATA.forEach(C=> chCompanies(C).forEach(c=> n[c] = (n[c] || 0) + 1));
  return Object.keys(n).sort((a, b)=> n[b] - n[a] || a.localeCompare(b)).map(c=> [c, n[c]]);
}
export function chConceptList(){
  const n = {}; CH_DATA.forEach(C=> (C.concepts || []).forEach(c=> n[c] = (n[c] || 0) + 1));
  return Object.keys(n).sort((a, b)=> n[b] - n[a] || a.localeCompare(b)).map(c=> [c, n[c]]);
}
export function chMoreCount(){ return ['co', 'src', 'time', 'exp'].filter(k=> chf[k]!=='all').length + chf.cc.length; }
export function chRow(C, meta){
  const p = chP(C.id), ln = chLevelName(C.level);
  return `<li><button type="button" data-ch="${C.id}">${chDot(C.id)}<span class="ch-rt"><span class="ix-t">${esc(C.title)}${C.source==='lesson' ? '<span class="ix-tag">after a lesson</span>' : ''}</span><span class="ch-rm">${meta}</span></span>${p.best ? `<span class="ch-best tnum">${p.best}/${p.total} tests</span>` : ''}<span class="ch-min tnum">${C.minutes} min</span><span class="ix-lv ${C.level}">${ln}</span></button></li>`;
}
export function chProgLine(ps){
  const d = ps.filter(C=> chStatus(C.id)==='done').length, st = ps.filter(C=> chStatus(C.id)==='started').length;
  return {d, st, html:`<span class="tnum">${d}/${ps.length} passed${st ? ` · ${st} started` : ''}</span>`};
}
export const CH_CONF = {high:'high confidence', medium:'medium confidence', low:'a related question'};
/* shown wherever a company name appears next to a challenge */
export const CH_TM = 'Company names and trademarks belong to their respective owners. Learners Room is an independent educational platform and is not affiliated with, sponsored by or endorsed by these companies.';
export function chLibByLevel(rows){
  return CH_LEVELS.map(([lv, ln])=>{ const ps = rows.filter(C=> C.level===lv); if(!ps.length) return '';
    return `<section class="ix-group"><h2>${ln}<span class="tnum">${ps.filter(C=> chP(C.id).solved).length}/${ps.length}</span></h2><ol class="ix-rows ch-rows">${ps.map(C=>
      chRow(C, `${chCompanies(C).length ? `<span class="ch-rep">Reported: ${esc(chCompanies(C).join(', '))}</span> · ` : ''}${esc((C.topics || []).join(' · '))}`)).join('')}</ol></section>`; }).join('');
}
export function chLibByCompany(rows){
  const cos = chCoList().filter(([c])=> chf.co==='all' || chf.co===c);
  const part = (key, name, ps, sub, meta)=>{ if(!ps.length) return ''; const P = chProgLine(ps);
    return `<section class="ix-group ch-co-g" data-co="${esc(key)}"><h2>${esc(name)}${P.html}</h2><p class="ch-co-sub">${sub}</p>
      <div class="ds-bar ch-co-bar" role="img" aria-label="${P.d} of ${ps.length} passed"><i style="width:${Math.round(100*P.d/ps.length)}%"></i></div>
      <ol class="ix-rows ch-rows">${ps.map(C=> chRow(C, meta(C))).join('')}</ol></section>`; };
  const out = cos.map(([co])=>{ const ps = rows.filter(C=> chCompanies(C).includes(co));
    return part(co, co, ps, `${ps.length} ${ps.length===1 ? 'question' : 'questions'} that candidates say they were asked at ${esc(co)}, in our words. Each one names its source; none is confirmed by ${esc(co)}.`, C=>{
      const r = (C.reported || []).filter(x=> x.company===co);
      return r.map(x=> `<span class="ch-asked">${esc(x.asked)}</span> <span class="ch-conf c-${esc(x.confidence)}">${esc(CH_CONF[x.confidence] || x.confidence)}</span>`).join(' · ');
    }); }).join('');
  const gen = chf.co==='all' || chf.co==='general' ? part('general', 'General practice', rows.filter(C=> !chCompanies(C).length),
    'Written for Learners Room. No report links these to a particular company.', C=> esc((C.topics || []).join(' · '))) : '';
  return out + gen;
}
export function chRenderLib(box){
  const done = CH_DATA.filter(C=> chP(C.id).solved).length, rows = chRows();
  const seg = (key, opts, label)=> `<div class="seg" role="radiogroup" aria-label="${label}" style="grid-template-columns:repeat(${opts.length},auto)">${opts.map(([v, l])=> `<button type="button" role="radio" data-f="${key}" data-v="${v}" aria-checked="${chf[key]===v}">${l}</button>`).join('')}</div>`;
  const chips = (key, opts, label)=> `<div class="ch-fg" role="group" aria-label="${label}"><span class="ch-fl">${label}</span><span class="ch-fo">${opts.map(([v, l, n])=>
    `<button type="button" class="chip" data-fc="${key}" data-v="${esc(v)}" aria-pressed="${key==='cc' ? chf.cc.includes(v) : chf[key]===v}">${esc(l)}${n!=null ? ` <span class="tnum">${n}</span>` : ''}</button>`).join('')}</span></div>`;
  const cos = chCoList(), more = chMoreCount(), cnt = rows.length;
  const levels = CH_LEVELS.filter(([l])=> CH_DATA.some(C=> C.level===l));
  box.innerHTML = `<div class="bd-in ch-lib">${chTabs('lib')}
    <header class="bd-head"><div><p class="al-eye">System design</p><h1>Interview challenges</h1>
      <p class="bd-lede">Each challenge gives you a brief, real numbers and an empty canvas. Build the system, then run the tests: your design is sent through normal traffic, peaks, spikes and failures, and every requirement is measured. Any architecture that meets the numbers passes.</p></div></header>
    <div class="ds-prog"><div class="ds-prog-t"><b class="tnum">${done}</b> of ${CH_DATA.length} passed<span>· results come from running your own design, step by step</span></div><div class="ds-bar"><i style="width:${Math.round(100*done/CH_DATA.length)}%"></i></div></div>
    ${chDailyCard()}
    <div class="ch-view">${seg('view', [['all', 'By difficulty'], ['co', 'By company']], 'Group challenges')}</div>
    <div class="ix-filters ch-filters"><div class="ix-frow"><label class="ds-search"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><input type="search" id="ch-q" placeholder="Find a challenge or topic" value="${esc(chf.q)}" autocomplete="off" aria-label="Find a challenge"></label>
      ${levels.length > 1 ? seg('lvl', [['all', 'All levels'], ...levels], 'Difficulty') : ''}${seg('st', [['all', 'Any status'], ['new', 'Not started'], ['started', 'Started'], ['done', 'Passed']], 'Status')}
      <button type="button" class="chip ch-more" id="ch-more" aria-expanded="${chf.more}" aria-controls="ch-morep">More filters${more ? ` <span class="tnum">${more}</span>` : ''}</button></div>
      ${chf.more ? `<div class="ch-morep" id="ch-morep">
        ${chips('co', [['all', 'Any'], ...cos.map(([c, n])=> [c, c, n]), ['general', 'General practice', CH_DATA.filter(C=> !chCompanies(C).length).length]], 'Company')}
        ${chips('src', [['all', 'All'], ['interview', 'Interview practice'], ['lesson', 'After a lesson']], 'Kind')}
        ${chips('time', [['all', 'Any'], ...CH_TIMES.map(([v, l])=> [v, l])], 'Time')}
        ${chips('exp', [['all', 'Any'], ...CH_EXP], 'Experience')}
        ${chips('cc', chConceptList().map(([c, n])=> [c, c, n]), 'Concepts')}
      </div>` : ''}
      <p class="ch-count" aria-live="polite"><span class="tnum">${cnt}</span> of ${CH_DATA.length} challenges${more || chf.lvl!=='all' || chf.st!=='all' || chf.q.trim() ? ' <button type="button" class="ch-clear" id="ch-clear">Clear filters</button>' : ''}</p></div>
    ${rows.length ? (chf.view==='co' ? chLibByCompany(rows) : chLibByLevel(rows))
      : '<p class="ds-note">No challenge matches. Try another word, or clear a filter.</p>'}
    <p class="ch-note">${chf.view==='co' ? 'A company name means candidates reported being asked a similar question there, in the source named on the challenge; confidence says how closely their account matches this brief. It does not mean the company wrote, confirmed or endorses it. ' : 'Company names mark questions candidates reported being asked there; each challenge names its source. '}Briefs, numbers and tests are written for Learners Room. The tests are educational estimates from a simple traffic model, not benchmarks of real systems. ${CH_TM}</p></div>`;
  chTabsBind();
  box.querySelectorAll('[data-ch]').forEach(b=> b.onclick = ()=> chOpen(b.dataset.ch));
  const dg = $('#ch-dgo'); if(dg) dg.onclick = chDailyOpen;
  box.querySelectorAll('[data-f]').forEach(b=> b.onclick = ()=>{ chf[b.dataset.f] = b.dataset.v; chRenderLib(box); });
  box.querySelectorAll('[data-fc]').forEach(b=> b.onclick = ()=>{ const k = b.dataset.fc, v = b.dataset.v;
    if(k==='cc') chf.cc = chf.cc.includes(v) ? chf.cc.filter(x=> x!==v) : [...chf.cc, v];
    else chf[k] = chf[k]===v && v!=='all' ? 'all' : v;
    chRenderLib(box); const f = box.querySelector(`[data-fc="${k}"][data-v="${CSS.escape(v)}"]`); if(f) f.focus(); });
  $('#ch-more').onclick = ()=>{ chf.more = !chf.more; chRenderLib(box); $('#ch-more').focus(); };
  const cl = $('#ch-clear'); if(cl) cl.onclick = ()=>{ Object.assign(chf, {lvl:'all', st:'all', src:'all', q:'', co:'all', time:'all', exp:'all', cc:[]}); chRenderLib(box); };
  const qi = $('#ch-q'); qi.oninput = ()=>{ chf.q = qi.value; const pos = qi.selectionStart; chRenderLib(box); const n = $('#ch-q'); n.focus(); n.setSelectionRange(pos, pos); };
}

/* ---------- one challenge: the brief ---------- */
export const CH_BTABS = [['problem', 'Problem'], ['req', 'Requirements'], ['nums', 'Numbers'], ['tests', 'How it is tested'], ['hints', 'Hints']];
export function chHead(){
  const C = bd.ch, ls = chLessons(C);
  const iv = bd.chMode==='interview', ivOn = iv && !!chP(C.id).iv, runs = ivOn ? CH_IV_RUNS - (chP(C.id).iv.runs || 0) : 1;
  return `<div class="ch-top"><button type="button" class="ch-back" id="ch-back"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>All challenges</button>${chTabs('lib')}</div>
    <header class="bd-head ch-head"><div><p class="al-eye">${bd.daily ? `Daily fix · ${esc(pd.fmt(bd.daily.date))}` : 'Interview challenge'} · ${chLevelName(C.level)} · about ${C.minutes} min${chCompanies(C).length ? ` · reported at ${esc(chListWords(chCompanies(C)))}` : ''}</p><h1>${esc(C.title)}</h1>
      ${ls.length ? `<p class="ch-ls">Background: ${ls.map(L=> `<button type="button" class="ch-l" data-lesson="${esc(L.id)}">${esc(L.title)}</button>`).join(', ')}</p>` : ''}</div>
      <div class="ch-hact">${iv ? '' : '<button type="button" class="lr-pn-b cx-askbtn" id="ch-coach" aria-label="Ask Tony" title="Ask Tony about this design: Tony reads its parts and the simulator&#39;s test results"><span class="sig" aria-hidden="true"></span><span>Ask Tony</span></button>'}<button type="button" class="btn-ink" id="ch-run"${iv && !ivOn ? ' hidden' : ''}>Run the tests</button></div></header>
    ${chModeBar()}${chDailyBanner()}
    <section class="ch-brief" aria-label="The brief"><div class="seg-tabs sm" role="tablist" aria-label="Brief">${CH_BTABS.map(([k, l])=> `<button type="button" role="tab" data-bt="${k}" aria-selected="${bd.chTab===k}">${l}${k==='hints' ? (iv ? ' <span class="tnum">closed</span>' : ` <span class="tnum">${chP(C.id).hints || 0}/${C.hints.length}</span>`) : ''}</button>`).join('')}</div>
      <div class="ch-bp" id="ch-bp" role="tabpanel">${chBrief(bd.chTab)}</div></section>`;
}
/* the traffic shape a hard challenge adds (RigModel.solve: hot, fanout, scatter), in words */
export function chShape(T){
  const o = [];
  if(T.hot) o.push(`<b>Hottest key.</b> ${Math.round(T.hot*100)}% of the traffic reaching a sharded store or a cache cluster is for one key${T.viral ? `, and ${Math.round(T.viral*100)}% when something goes viral` : ''}. That key lives on one shard or node.`);
  if(T.fanout > 1) o.push(`<b>Fan-out.</b> Each write a server sends to a database or cache becomes ${T.fanout.toLocaleString('en-US')} writes (one per follower or member).`);
  if(T.scatter) o.push('<b>Scatter reads.</b> The data is split by document, so every read asks every shard of the database and waits for the slowest.');
  return o.map(x=> `<p class="ch-store">${x}</p>`).join('');
}
export function chBrief(tab){
  const C = bd.ch, T = C.traffic;
  if(tab==='req') return `<div class="ch-cols"><div><h3>Functional</h3><ul>${C.functional.map(t=> `<li>${esc(t)}</li>`).join('')}</ul></div><div><h3>Non-functional</h3><ul>${C.nonfunctional.map(t=> `<li>${esc(t)}</li>`).join('')}</ul></div></div>`;
  if(tab==='nums'){
    const row = (k, v)=> `<div><dt>${esc(k)}</dt><dd>${v}</dd></div>`;
    return `<dl class="ch-nums">${row('Normal traffic', rigFmt.rps(T.rps) + ' requests/s')}${row('Daily peak', rigFmt.rps(T.peak) + ' requests/s')}${row('Spike', rigFmt.rps(T.spike) + ' requests/s')}
      ${row('Reads : writes', `${Math.round(T.reads*100)} : ${Math.round((1 - T.reads)*100)}`)}${row('Latency target', `p95 ≤ ${rigFmt.ms(T.p95)}, p99 ≤ ${rigFmt.ms(T.p99)}`)}${row('Availability', esc(T.availability))}${row('Budget', rigFmt.usd(T.budget) + ' a month')}</dl>
      <p class="ch-store"><b>Storage.</b> ${esc(T.storage)}</p>${chShape(T)}`;
  }
  if(tab==='tests'){
    const by = chScens(C).map(s=> ({s, S:CH_SCEN[s], cs:chChecks(C).filter(c=> c.scen===s)}));
    return `<p class="bd-muted">Your design is run through ${by.length} scenario${by.length > 1 ? 's' : ''}, one second at a time. Each test reads a number from that run and compares it with the target.</p>
      <ol class="ch-scl">${by.map(g=> `<li><b>${esc(g.S.name)}</b><span>${esc(g.S.line(T))}</span><ul>${g.cs.map(c=> `<li>${esc(c.label)} <em class="tnum">${esc(chFmtTarget(c))}</em></li>`).join('')}</ul></li>`).join('')}</ol>
      <p class="ch-lim"><b>What the simulator leaves out.</b> ${esc(C.limits)} ${esc(CH_UNSUPPORTED.region)}</p>`;
  }
  if(tab==='hints' && bd.chMode==='interview') return '<p class="bd-muted">Hints are closed in Interview mode, as they would be in the room. Switch to Guided to use them; your interview canvas is kept.</p>';
  if(tab==='hints'){
    const k = Math.min(chP(C.id).hints || 0, C.hints.length);
    return `<p class="bd-muted">Each hint goes one step further. Interviewers notice how much help you needed, so try the next step on the canvas before opening another.</p>
      ${k ? `<ol class="ch-hl">${C.hints.slice(0, k).map(h=> `<li>${esc(h)}</li>`).join('')}</ol>` : ''}
      ${k < C.hints.length ? `<button type="button" class="btn sm" id="ch-hint">Show hint ${k + 1} of ${C.hints.length}</button>` : '<p class="bd-muted">That was the last hint. The reference design, under the tests, shows a full answer.</p>'}`;
  }
  return `<p class="ch-bt">${esc(C.brief)}</p>${chOrigin(C)}<p class="bd-muted">${bd.daily ? 'The canvas starts with the broken design. Change, resize, add or remove parts and wires, and run the tests as often as you like.' : bd.chMode==='interview' ? `Start from Users: drag parts in from the left, connect them and size them. You can run the tests ${CH_IV_RUNS} times before you finish, so say to yourself what you expect before each run.` : 'Start from Users: drag parts in from the left, connect them, size them, and press Run the tests when you think the design meets the brief. You can run as often as you like.'}</p>`;
}
export function chBriefBind(){
  const C = bd.ch;
  document.querySelectorAll('#build [data-bt]').forEach(b=> b.onclick = ()=>{ bd.chTab = b.dataset.bt; document.querySelectorAll('#build [data-bt]').forEach(x=> x.setAttribute('aria-selected', x===b)); $('#ch-bp').innerHTML = chBrief(bd.chTab); chBriefBind(); });
  const h = $('#ch-hint'); if(h) h.onclick = ()=>{ chSetP(C.id, p=>{ p.hints = Math.min(C.hints.length, (p.hints || 0) + 1); }); $('#ch-bp').innerHTML = chBrief('hints'); const t = document.querySelector('#build [data-bt="hints"] .tnum'); if(t) t.textContent = `${chP(C.id).hints}/${C.hints.length}`; chBriefBind(); const n = $('#ch-hint') || $('#ch-bp'); n.focus && n.focus(); };
}

/* ---------- running the tests ---------- */
export function chDesign(){ return {nodes:bd.B.nodes.map(bdClean), edges:bd.B.edges.map(e=> [...e])}; }
/* what the tests depend on: parts, sizes and wires, not where things sit on the canvas */
export function chSig(D){ return JSON.stringify([D.nodes.map(n=> [n.id, n.kind, n.n || 1, n.hit, n.replicas || 0, n.shards || 1, n.cap]).sort(), D.edges.map(e=> e.join('>')).sort()]); }
export async function chRunTests(){
  const C = bd.ch; if(!C || bd.chBusy) return;
  if(bd.chMode==='interview'){ const iv = chP(C.id).iv; if(!iv || (iv.runs || 0) >= CH_IV_RUNS) return; }
  const D = chDesign(), sig = chSig(D), scens = chScens(C), runs = {};
  for(let i = 0; i < scens.length; i++){
    bd.chBusy = {i, n:scens.length, name:CH_SCEN[scens[i]].name}; chPaintRes();
    await new Promise(r=> setTimeout(r, 30));
    if(bd.ch!==C) return;
    runs[scens[i]] = chRun(D, C.traffic, scens[i]);
  }
  const E = chEvaluate(C, D, runs);
  bd.chBusy = null; bd.chRes = {E, sig, D}; bd.chIvRep = null;
  if(bd.daily){ chDailyRecord(E); renderBuild(); const t = $('#ch-tests'); if(t) t.scrollIntoView({behavior: RM ? 'auto' : 'smooth', block:'start'}); return; }
  if(bd.chMode==='interview'){ chSetP(C.id, p=>{ if(p.iv) p.iv.runs = (p.iv.runs || 0) + 1; }); renderBuild(); const t = $('#ch-tests'); if(t) t.scrollIntoView({behavior: RM ? 'auto' : 'smooth', block:'start'}); return; }
  chSetP(C.id, p=>{ p.runs = (p.runs || 0) + 1; p.total = E.total; if(!(p.best >= E.passed)) p.best = E.passed; if(E.ok && !p.solved){ p.solved = Date.now(); p.solvedRef = !!p.ref; } });
  chPaintRes();
  const tt = $('#ch-tests'); if(tt) tt.scrollIntoView({behavior: RM ? 'auto' : 'smooth', block:'start'});
}
export function chStale(){ const el = $('#ch-stale'); if(el && bd.chRes) el.hidden = chSig(chDesign())===bd.chRes.sig; }
export function chTestsPanel(){ return `<div class="bd-panel ch-tests" id="ch-tests"><div class="bd-rh"><h3>Tests</h3><button type="button" class="btn sm" id="ch-run2">Run the tests</button></div><div id="ch-res" aria-live="polite">${chResHtml()}</div></div><div class="bd-panel ch-refp" id="ch-ref">${chRefHtml()}</div>`; }
export function chResHtml(){
  const C = bd.ch, p = chP(C.id), R = bd.chRes;
  if(bd.chBusy){ const b = bd.chBusy; return `<div class="ch-busy"><b>Running ${esc(b.name)}</b><span class="tnum">scenario ${b.i + 1} of ${b.n}</span><i style="--w:${Math.round(100*b.i/b.n)}%"></i></div>`; }
  const guide = bd.chMode!=='interview' ? chPath(C, R && R.E) : '';
  if(bd.chMode==='interview' && !chP(C.id).iv && !bd.chIvRep) return `<p class="bd-muted">Start the clock above to begin. ${chChecks(C).length} tests in ${chScens(C).length} scenarios will run on your final design.</p>`;
  if(!R) return `${guide}<p class="bd-muted">${chChecks(C).length} tests in ${chScens(C).length} scenarios. Open “How it is tested” in the brief to see each one.${p.runs ? ` Your best so far: ${p.best} of ${p.total} tests${p.solved ? ', all passing' : ''}.` : ''}</p>
    <ul class="ch-cl">${chChecks(C).map(c=> `<li class="c-wait"><span class="ch-ci" aria-hidden="true"></span><span class="ch-cb"><b>${esc(c.label)}</b><em>${esc(CH_SCEN[c.scen].name)} · needs ${esc(chFmtTarget(c))}</em></span></li>`).join('')}</ul>${chHow()}`;
  const E = R.E;
  return `${chIvReport()}${guide}<p class="ch-sum ${E.ok ? 'ok' : 'no'}"><b class="tnum">${E.passed} of ${E.total}</b> tests pass${E.ok ? '. Your design meets every requirement the simulator checks.' : E.broken ? '. Your design does not work yet at light traffic, so speed, availability and cost are not judged. Fix the first failing test.' : '.'}</p>
    <p class="ch-stale" id="ch-stale" hidden>Your design has changed since this run. Run the tests again to check it.</p>
    <ul class="ch-cl">${E.checks.map((c, i)=> `<li class="${c.pass ? 'c-ok' : c.blocked ? 'c-wait' : 'c-no'}"><span class="ch-ci"${c.blocked ? ' aria-hidden="true"' : ''}>${c.pass ? CH_TICK : c.blocked ? '' : CH_CROSS}</span><span class="ch-cb"><b>${esc(c.label)}</b><em>${esc(CH_SCEN[c.scen].name)} · ${c.blocked ? `not judged yet: your design must work first (needs ${esc(chFmtTarget(c))})` : `measured <span class="tnum">${esc(chFmt(c.metric, c.measured))}</span>, needs ${esc(chFmtTarget(c))}`}</em>${c.pass || c.blocked ? '' : `<span class="ch-fix">${esc(c.fix)}</span>`}
      <span class="ch-tlb"><button type="button" class="ch-tl-b" data-play="${c.scen}">Watch it on your canvas</button><button type="button" class="ch-tl-b" data-tl="${i}" aria-expanded="false">Show the chart</button></span><span class="ch-tl" id="ch-tl-${i}" hidden></span></span></li>`).join('')}</ul>
    <div class="ch-assess"><h4>Assessment</h4><ul>${chAssess(C, E, R.D).map(t=> `<li>${t}</li>`).join('')}</ul></div>${chHow()}`;
}
export function chHow(){
  return `<p class="ch-disc">These are educational estimates from a simple, stated model, meant for comparing designs. They are not measurements of real systems.</p>
    <details class="op-model"><summary>How tests are run</summary><p>Time moves in one-second steps. Each step sets the traffic and any failure for that second, sends the requests along your wires with the same model as the playground (capacity per instance, waiting time that grows as 1 ÷ (1 − utilisation), latency percentiles from 2,000 sampled requests, a 2-second timeout), and carries queue backlogs into the next second. A request that stops at a part which only passes traffic on (Users, DNS, a load balancer, a gateway, a firewall or a rate limiter with nothing behind it) never gets an answer, so it counts as failed and timed out. Availability is requests answered ÷ requests sent over the whole scenario; latency and failure checks use the worst second. Cost is the monthly list price the model assumes for every instance. The same design always gets the same result.</p><p>Some hard challenges add a traffic shape, listed under Numbers. <b>Hottest key</b>: keys are hashed to shards (or to nodes of a NoSQL or Redis cluster), so the one holding the hot key gets that share plus its even part of the rest, and fills first; usable capacity is total ÷ (units × hot share + 1 − hot share). Read replicas multiply it and a CDN is not affected. <b>Fan-out</b>: every write a server sends to a database or cache becomes that many writes; writes put on a queue are copied by the worker that takes them. <b>Scatter reads</b>: every read asks every shard, so read capacity does not grow with shards and a read waits for the slowest one.</p><p>${esc(CH_UNSUPPORTED.region)}</p></details>`;
}
/* the assessment: written from this run's numbers, so it names the parts and figures of this design */
export function chAssess(C, E, D){
  const out = [], T = C.traffic, nm = n=> esc(n.label || RIG_KINDS[n.kind].name) + ((n.n || 1) > 1 ? ` ×${n.n}` : '');
  const failS = [...new Set(E.checks.filter(c=> !c.pass).map(c=> c.scen))];
  failS.forEach(s=>{ const run = E.runs[s], bl = chBlame(run), S = CH_SCEN[s];
    if(!bl.length){ out.push(`<b>${esc(S.name)}:</b> no part was overloaded or down at the end, so the failing test is about the shape of the design. Read its hint above.`); return; }
    out.push(`<b>${esc(S.name)}:</b> ` + bl.map(x=> x.lost ? `${x.n.kind==='client' ? 'Users are not connected to anything, so' : nm(x.n) + ' has nothing behind it, so'} about ${rigFmt.rps(x.lost)} requests a second get no answer` : x.u >= 9 ? `${nm(x.n)} was down` : `${nm(x.n)} reached ${Math.round(x.u*100)}% busy${x.failed > .5 ? ` and dropped about ${rigFmt.rps(x.failed)} requests a second` : ''}`).join('; ') + '.'); });
  const base = E.runs.normal || E.runs[Object.keys(E.runs)[0]], fl = chFlows(base.D, T, base.M);
  const has = k=> D.nodes.some(n=> n.kind===k);
  if(has('cache') || has('cdn')) out.push(`Caches and CDNs answer ${Math.round(fl.reads_cached*100)}% of reads, so ${rigFmt.rps(base.M.rps*T.reads*(1 - fl.reads_cached))} reads a second go further in.`);
  else if(T.reads >= .9) out.push(`Nothing caches reads, and ${Math.round(T.reads*100)}% of traffic is reads: every one reaches a database or store.`);
  out.push(`${Math.round(fl.writes_stored*100)}% of writes reach durable storage${fl.writes_queued > .01 ? `, ${Math.round(fl.writes_queued*100)}% through a queue or log` : ''}.`);
  if(has('ratelimit')) out.push(`${Math.round(fl.guarded*100)}% of the traffic reaching web and app servers has passed a rate limiter.`);
  const pk = E.runs.peak; if(pk){ const top = D.nodes.filter(n=> n.kind!=='client' && n.kind!=='monitor').map(n=> [n, pk.peakU[n.id] || 0]).sort((a, b)=> b[1] - a[1])[0];
    if(top && top[1] >= .01) out.push(`Busiest part at the peak: ${nm(top[0])} at ${top[1] >= 9 ? 'down' : Math.round(top[1]*100) + '%'}.`); }
  out.push(`Cost: ${rigFmt.usd(base.cost)} a month, ${Math.round(100*base.cost/T.budget)}% of the ${rigFmt.usd(T.budget)} budget.`);
  return out;
}
/* a small chart of one scenario: traffic, failures and p95, second by second */
export function chTimeline(run, c){
  const L = run.line, W = 520, H = 120, n = L.length, x = i=> 26 + i*(W - 36)/Math.max(1, n - 1);
  const maxR = Math.max(...L.map(l=> l.rps), 1), maxP = Math.max(300, ...L.map(l=> Math.min(3000, l.p95)));
  const path = (f, max)=> L.map((l, i)=> (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + (H - 16 - Math.min(1, f(l)/max)*(H - 26)).toFixed(1)).join('');
  const lim = c.metric==='p95' || c.metric==='p99' ? `<line class="ch-lim-l" x1="26" x2="${W - 10}" y1="${(H - 16 - Math.min(1, c.value/maxP)*(H - 26)).toFixed(1)}" y2="${(H - 16 - Math.min(1, c.value/maxP)*(H - 26)).toFixed(1)}"/>` : '';
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(CH_SCEN[run.scen].name)}, second by second"><path class="bd-c-rps" d="${path(l=> l.rps, maxR)}"/><path class="bd-c-p95" d="${path(l=> Math.min(3000, l.p95), maxP)}"/><path class="bd-c-err" d="${path(l=> l.err, 100)}"/>${lim}<line class="bd-c-ax" x1="26" x2="${W - 10}" y1="${H - 16}" y2="${H - 16}"/></svg>
    <span class="bd-leg"><span class="rps"></span>traffic (up to ${rigFmt.rps(maxR)}/s) <span class="p95"></span>p95 (up to ${rigFmt.ms(maxP)}) <span class="err"></span>failed (0–100%) · ${n} s</span>`;
}
export function chPaintRes(){
  const el = $('#ch-res'); if(!el) return;
  el.innerHTML = chResHtml();
  const iv = bd.chMode==='interview' ? chP(bd.ch.id).iv : null, left = iv ? CH_IV_RUNS - (iv.runs || 0) : 1, ivOff = bd.chMode==='interview' && !iv;
  ['#ch-run', '#ch-run2'].forEach(s=>{ const b = $(s); if(b){ b.hidden = ivOff; b.disabled = !!bd.chBusy || left <= 0; b.textContent = bd.chBusy ? 'Running…' : left <= 0 ? 'No test runs left' : iv ? `Run the tests (${left} left)` : 'Run the tests'; } });
  el.querySelectorAll('[data-tl]').forEach(b=> b.onclick = ()=>{
    const i = +b.dataset.tl, box = $('#ch-tl-' + i), c = bd.chRes.E.checks[i], open = box.hidden;
    if(open && !box.innerHTML) box.innerHTML = chTimeline(bd.chRes.E.runs[c.scen], c);
    box.hidden = !open; b.setAttribute('aria-expanded', open); b.textContent = open ? 'Hide the chart' : 'Show the chart'; });
  el.querySelectorAll('[data-play]').forEach(b=> b.onclick = ()=> chPlay(b.dataset.play));
  const k = $('#ch-ivkeep'); if(k) k.onclick = chIvKeep;
  chGuideBind(); chStale();
  if(bd.chRef) chPaintRef();
}

/* ---------- the reference design ---------- */
export function chRefHtml(){
  const C = bd.ch;
  if(bd.chMode==='interview' && chP(C.id).iv) return `<div class="bd-rh"><h3>Reference design</h3></div><p class="bd-muted">Closed until the interview ends.</p>`;
  if(!bd.chRef) return `<div class="bd-rh"><h3>Reference design</h3><button type="button" class="btn sm" id="ch-ref-show">Show the reference</button></div>
    <p class="bd-muted">A worked answer with its reasoning, its own test results next to yours, and a step-by-step request flow. It stays hidden until you ask, so try the hints first.</p>`;
  const R = C.reference;
  return `<div class="bd-rh"><h3>Reference design</h3><button type="button" class="btn sm" id="ch-ref-hide">Hide the reference</button></div>
    <p>${esc(R.summary)}</p>
    <div class="ch-ref-rig" id="ch-ref-rig"></div>
    <div class="ch-flow" id="ch-flow"></div>
    <div id="ch-cmp"></div>
    <div class="ch-cols"><div><h3>Why it is built this way</h3><ul>${R.decisions.map(t=> `<li>${esc(t)}</li>`).join('')}</ul></div><div><h3>Trade-offs to discuss</h3><ul>${R.tradeoffs.map(t=> `<li>${esc(t)}</li>`).join('')}</ul></div></div>
    <p class="bd-muted">This is one good answer, not the only one. Your design passes on its own numbers, whatever shape it takes.</p>`;
}
export function chRefBind(){
  const s = $('#ch-ref-show');
  if(s) s.onclick = ()=>{
    if(!s.dataset.sure){ s.dataset.sure = '1'; s.textContent = 'Show the full answer?'; s.classList.add('ch-sure'); return; }
    chSetP(bd.ch.id, p=>{ if(!p.ref) p.ref = Date.now(); }); bd.chRef = true; bd.chStep = 0;
    $('#ch-ref').innerHTML = chRefHtml(); chRefBind(); chMountRef(); chPaintRef(); };
  const h = $('#ch-ref-hide');
  if(h) h.onclick = ()=>{ chStopRef(); bd.chRef = false; $('#ch-ref').innerHTML = chRefHtml(); chRefBind(); };
}
export function chStopRef(){ chFlowStop(); if(bd.chR){ Rig.stop(bd.chR); bd.chR = null; } }
export function chMountRef(){
  const C = bd.ch, R = C.reference, host = $('#ch-ref-rig'); if(!host) return;
  chStopRef();
  const nodes = R.nodes.map(n=> Object.assign({}, n)), edges = R.edges.map(e=> [...e]);
  /* frame the picture tightly around the parts */
  const x0 = Math.min(...nodes.map(n=> n.x)), y0 = Math.min(...nodes.map(n=> n.y));
  nodes.forEach(n=>{ n.x = n.x - x0 + 80; n.y = n.y - y0 + 70; });
  const w = Math.max(600, Math.max(...nodes.map(n=> n.x)) + 80), h = Math.max(260, Math.max(...nodes.map(n=> n.y)) + 90);
  bd.chR = Rig.mount(host, {id:'chref', solid:true, w, h, label:'Reference design for ' + C.title, nodes, edges, onNode:id=>{ const i = R.flow.findIndex(f=> f.node===id); if(i >= 0){ bd.chStep = i; chPaintFlow(); } }});
  Rig.paint(bd.chR, RigModel.solve(chSpec({nodes, edges, rps:C.traffic.rps, reads:C.traffic.reads}, C.traffic)));
  if(!bd.chRefE) bd.chRefE = chEvaluate(C, {nodes, edges});
}
export function chPaintRef(){ chPaintFlow(); chPaintCmp(); }
export function chFlowStop(){ if(bd.chPlay){ clearInterval(bd.chPlay); bd.chPlay = 0; } }
export function chPaintFlow(){
  const el = $('#ch-flow'), C = bd.ch; if(!el || !bd.chR){ chFlowStop(); return; }
  const F = C.reference.flow, i = Math.max(0, Math.min(F.length - 1, bd.chStep || 0)), f = F[i], N = C.reference.nodes.find(n=> n.id===f.node);
  bd.chStep = i;
  bd.chR.gN.querySelectorAll('.rig-n').forEach(g=> g.classList.toggle('bd-sel', g.dataset.id===f.node));
  /* the caption, then the shared step bar (built once per reference view) */
  if(!el.querySelector('.ch-flow-bar')){ el.innerHTML = '<p aria-live="polite"></p><div class="ch-flow-bar"></div>';
    bd.chBar = lrSteps(el.querySelector('.ch-flow-bar'), { id:'chf',
      back(){ chFlowStop(); bd.chStep--; chPaintFlow(); },
      next(){ chFlowStop(); bd.chStep++; chPaintFlow(); },
      restart(){ chFlowStop(); bd.chStep = 0; chPaintFlow(); },
      play(){ if(bd.chPlay){ chFlowStop(); return chPaintFlow(); }
        if(bd.chStep >= bd.ch.reference.flow.length - 1) bd.chStep = -1;
        const tick = ()=>{ if(!$('#ch-flow') || bd.chStep >= bd.ch.reference.flow.length - 1){ chFlowStop(); if($('#ch-flow')) chPaintFlow(); return; } bd.chStep++; chPaintFlow(); };
        bd.chPlay = setInterval(tick, 2600); tick(); },
      jump(k){ chFlowStop(); bd.chStep = k - 1; chPaintFlow(); },
      name(k){ const g = bd.ch.reference.flow[k - 1], M = g && bd.ch.reference.nodes.find(n=> n.id===g.node); return M ? M.label || RIG_KINDS[M.kind].name : ''; }
    }); }
  el.querySelector('p').innerHTML = `<b>${esc(N ? N.label || RIG_KINDS[N.kind].name : f.node)}</b>${esc(f.say)}`;
  bd.chBar.sync({k:i + 1, n:F.length, playing:!!bd.chPlay, title: esc(N ? N.label || RIG_KINDS[N.kind].name : f.node)});
}
export function chPaintCmp(){
  const el = $('#ch-cmp'), C = bd.ch, RE = bd.chRefE; if(!el || !RE) return;
  const Y = bd.chRes && bd.chRes.E, cost = E=> (E.runs.normal || E.runs[Object.keys(E.runs)[0]]).cost;
  const cell = c=> c ? `<span class="${c.pass ? 'ok' : 'no'}">${c.pass ? CH_TICK : CH_CROSS}<span class="tnum">${esc(chFmt(c.metric, c.measured))}</span></span>` : '<span class="bd-muted">not run</span>';
  el.innerHTML = `<table class="ch-cmp"><caption>Your last run next to the reference, on the same tests</caption><thead><tr><th scope="col">Test</th><th scope="col">Yours</th><th scope="col">Reference</th></tr></thead><tbody>
    ${RE.checks.map((c, i)=> `<tr><th scope="row">${esc(c.label)}</th><td>${cell(Y && Y.checks[i])}</td><td>${cell(c)}</td></tr>`).join('')}
    <tr class="ch-cmp-t"><th scope="row">Tests passed · monthly cost</th><td class="tnum">${Y ? `${Y.passed}/${Y.total} · ${rigFmt.usd(cost(Y))}` : '–'}</td><td class="tnum">${RE.passed}/${RE.total} · ${rigFmt.usd(cost(RE))}</td></tr></tbody></table>`;
}

/* ---------- watching a test scenario live on the learner's own canvas ----------
   The same second-by-second run the test used, played on the canvas at four seconds a tick: packets, meters,
   parts going down and queues filling, so the learner sees why a test failed instead of only reading a number. */
export function chPlay(scen){
  const C = bd.ch, S = CH_SCEN[scen]; if(!C || !S || !bd.R) return;
  chPlayStop(true);
  const D = chClone(chDesign()); D.reads = C.traffic.reads; D.nodes.forEach(n=>{ n._cap0 = n.cap; });
  bd.scen = null; bd.hist = []; bd.chPlay = {scen, S, D, t:0, q:{}};
  bd.R.o.nodes = D.nodes; bd.R.o.edges = D.edges;
  bdControls(); chPlayTick();
  const st = $('#bd-rig'); if(st) st.scrollIntoView({behavior: RM ? 'auto' : 'smooth', block:'center'});
}
export function chPlayTick(){
  const P = bd.chPlay, C = bd.ch; if(!P || !C) return;
  const D = P.D, T = C.traffic;
  D.nodes.forEach(n=>{ n.down = 0; n.cap = n._cap0; }); D.hot = null;
  P.S.at(P.t, D, T);
  D.nodes.forEach(n=>{ if(n.kind==='queue' || n.kind==='kafka') n.backlog = P.q[n.id] || 0; });
  const M = chDeadEnds(D, RigModel.solve(chSpec(D, T)));
  D.nodes.forEach(n=>{ if(n.kind==='queue' || n.kind==='kafka'){ P.q[n.id] = M.node[n.id].held || 0; n.depth = P.q[n.id]; } });
  bd.M = M; Rig.paint(bd.R, M); chMarkLost(bd.R, M);
  bd.hist.push({t:P.t, rps:M.rps, err:M.errPct, p95:M.p95});
  D.nodes.filter(n=> n.kind==='sql' || n.kind==='nosql').forEach(d=>{ const r = M.node[d.id]; r.conns = (r.offered - r.failed)*(r.wait || 0)/1000; r.pool = 100*Math.max(1, (d.n || 1))*(1 + (d.replicas || 0))*(d.shards || 1); });
  /* the panels below the canvas read the design; show them this second of the test instead */
  const keep = [bd.B.nodes, bd.B.rps]; bd.B.nodes = D.nodes; bd.B.rps = D.rps; try{ bdNums(M); bdNodeBars(M); } finally { [bd.B.nodes, bd.B.rps] = keep; }
  bdChart();
  const el = $('#bd-scenbar'); if(el){ el.hidden = false; el.innerHTML = `<b>Test: ${esc(P.S.name)}</b><span>${esc(P.S.line(T))}</span><i style="--w:${Math.min(100, (P.t + 1)/P.S.secs*100).toFixed(1)}%"></i><em>${P.t + 1} s of ${P.S.secs} s · ${rigFmt.rps(M.rps)}/s · ${rigFmt.pct(M.errPct)} failed</em>`; }
  P.t++;
  if(P.t >= P.S.secs){ chPlayStop(); toast(`${P.S.name} finished: this is the run the test measured.`); }
}
export function chPlayStop(quiet){
  if(!bd.chPlay) return; bd.chPlay = null;
  if(bd.R){ bd.R.o.nodes = bd.B.nodes; bd.R.o.edges = bd.B.edges; }
  bd.hist = []; if(!quiet){ bdControls(); }
}

/* ---------- wiring the workspace ---------- */
export function chBind(){
  const C = bd.ch;
  chTabsBind(); chBriefBind(); chRefBind(); chModeBind();
  $('#ch-back').onclick = ()=> chLeave('lib');
  document.querySelectorAll('#build [data-lesson]').forEach(b=> b.onclick = ()=>{ setMode('design'); sdOpen(b.dataset.lesson); });
  $('#ch-run').onclick = ()=> chRunTests(); $('#ch-run2').onclick = ()=> chRunTests();
  const ask = $('#ch-coach'); if(ask) ask.onclick = ()=> tnAskAbout('build', C.id);
  chPaintRes();
  if(bd.chRef){ chMountRef(); chPaintRef(); }
}
/* ---------- the learner's architecture from the playground, for Tony and the mock interview ---------- */
/* the design on the canvas when that challenge is open (not during a timed interview), else the saved guided design;
   its results are the last run when the design has not changed since, else a fresh run of the same tests */
export function cxDesignEval(id){
  const C = CH_BY[id]; if(!C) return {};
  let D, live = false;
  if(bd.ch && bd.ch.id===id && bd.chMode!=='interview'){ D = chDesign(); live = true; }
  else { const B = chJSON(chKey(id, 'd'), null); D = B && B.nodes ? {nodes:B.nodes, edges:B.edges} : null; }
  if(!D || D.nodes.length < 2) return {C, D, E:null, live};
  const sig = chSig(D);
  if(live && bd.chRes && bd.chRes.sig===sig) return {C, D, E:bd.chRes.E, live};
  const k = id + '|' + sig; if(cxDesignEval.k===k) return cxDesignEval.v;
  const v = {C, D, E:chEvaluate(C, D), live}; cxDesignEval.k = k; cxDesignEval.v = v; return v;
}
export function cxDesignText(id){
  const {C, D, E, live} = cxDesignEval(id); if(!C) return '';
  const T = C.traffic, p = chP(id);
  const part = n=>{ const a = [];
    if((n.n || 1) > 1) a.push(n.n + ' instances'); if(n.hit!=null && (n.kind==='cache' || n.kind==='cdn')) a.push(`hit rate ${Math.round(n.hit*100)}%`);
    if(n.replicas) a.push(n.replicas + ' read replicas'); if((n.shards || 1) > 1) a.push(n.shards + ' shards'); if(n.cap) a.push('allows ' + n.cap + ' requests/s');
    return `- ${n.id}: ${RIG_KINDS[n.kind].name}${n.label ? ' "' + n.label + '"' : ''}${a.length ? ' (' + a.join(', ') + ')' : ''}`; };
  const strip = h=> h.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
  const res = !E ? 'The learner has not built anything yet beyond Users.' :
    `Test results (${E.passed} of ${E.total} pass), from the site's simulator:\n` + E.checks.map(c=> `- ${c.pass ? 'PASS' : 'FAIL'} ${c.label} [${CH_SCEN[c.scen].name}]: measured ${chFmt(c.metric, c.measured)}, needs ${chFmtTarget(c)}${c.pass ? '' : '. Site hint for this test: ' + c.fix}`).join('\n') +
    '\nThe site\'s assessment of this run:\n' + chAssess(C, E, D).map(t=> '- ' + strip(t)).join('\n');
  return `## The architecture the learner is building (challenge lr:build/${C.id})
Title: ${C.title} (${C.level}, about ${C.minutes} min)
Brief: ${C.brief}
Functional requirements: ${C.functional.join(' ')}
Non-functional requirements: ${C.nonfunctional.join(' ')}
Numbers: normal ${T.rps}/s, daily peak ${T.peak}/s, spike ${T.spike}/s, ${Math.round(T.reads*100)}% reads; p95 <= ${T.p95} ms, p99 <= ${T.p99} ms; availability ${T.availability}; budget $${T.budget}/month. Storage: ${T.storage}${T.hot ? `; hottest key ${Math.round(T.hot*100)}% of traffic${T.viral ? ' (' + Math.round(T.viral*100) + '% when viral)' : ''}` : ''}${T.fanout > 1 ? `; each write fans out ${T.fanout}x` : ''}${T.scatter ? '; reads scatter to every shard' : ''}.
What the simulator leaves out: ${C.limits}
${D ? `The learner's ${live ? 'current' : 'saved'} design. Parts:\n${D.nodes.map(part).join('\n')}\nWires (requests flow along them): ${D.edges.map(e=> e[0] + ' -> ' + e[1]).join(', ') || 'none'}` : 'The learner has no design saved for this challenge.'}
${res}
Learner's progress on it: ${p.solved ? 'passed' : 'not passed yet'}, ${p.runs || 0} test runs, ${p.hints || 0} of ${C.hints.length} hints opened${p.ref ? ', has seen the reference' : ''}.
The site's hint ladder: ${C.hints.join(' / ')}
How to help with a design: talk about the learner's own parts by name and the measured numbers above; explain why a number comes out as it does (capacity, utilisation, waiting time, failures); suggest one change at a time and say which test it should move; tell them they can check it with Run the tests and watch the failing scenario on the canvas. Never claim a design passes unless the results above say so.
Reference design (for you, the coach; reveal it only if the learner asks for the answer): ${C.reference.summary} Why: ${C.reference.decisions.join(' ')} Trade-offs: ${C.reference.tradeoffs.join(' ')}`;
}
window.LR_CH = Object.assign(window.LR_CH || {}, { forLesson:chForLesson, play:chPlay, playStop:chPlayStop, data:CH_DATA, by:CH_BY, open:chOpen, leave:chLeave, run:chRunTests, progress:chP, status:chStatus, filters:chf, sig:chSig, design:chDesign });
Object.defineProperty(window.LR_CH, 'state', {get: ()=> bd, configurable: true});   /* read when asked: 24-build.js may run after this file */
