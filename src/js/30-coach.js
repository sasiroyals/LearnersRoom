/* 30-coach.js: shared pieces of what used to be the AI Coach: the mock interview setup and scorecard (the room itself
   is 31-interviewer.js, drawn on the Interview page), small Markdown for Tony and the interviewer, references to site
   content, and adding tasks to My Plan. No language model is used anywhere on the site. */
import { LR_META } from './gen/meta.js';
import { $, esc, store } from './00-core.js';
import { lrMaybe, lrMod, lrWith } from './00c-loader.js';
import { mode, setMode } from './00d-modes.js';
import { pd, toast } from './00e-ui.js';
import { CX_ICON, cxJ, cxMd, cxRef, cxWireMd } from './07e-refs.js';
import { ivCovers, ivToks } from './20k-text.js';
import { cxIvStart, cxRenderRoom, cxVerdictClass, cxVerdictText, ivBigO, ivJudgeAns, ivProbe, ivRule, ivScore, ivSdConcepts } from './31-interviewer.js';
import { CX_IVS, CX_LIVE, IQ_BY, cx, cxIvLive, renderInterview } from './32-interview.js';
import { IQ_DATA } from './gen/interview.IQ_DATA.js';


export const cxLogs = k => cxJ(k, []);
/* ---------- the page ---------- */
/* the mock interview is drawn on the Interview page; redraw it there */
export function cxIvRedraw(){ if(mode==='interview') renderInterview(); }


/* ---------- Mock interview ---------- */
export const CX_IV_KINDS = [
  ['coding', 'Coding', 'A problem from the Important 150. Talk it through, write the code, run the real tests.'],
  ['system', 'System design', 'Design one of the site\'s system design problems, from requirements to deep dives.'],
  ['python', 'Python deep dive', 'Questions on the Python language and its internals, at your level.'],
  ['java', 'Java and OOP deep dive', 'Questions on Java, objects, interfaces, collections and the JVM.'],
];
export const CX_DIMS = {
  coding: ['Problem understanding', 'Approach and algorithm', 'Code correctness', 'Complexity analysis', 'Testing and edge cases', 'Communication'],
  system: ['Requirements and scope', 'Estimates and constraints', 'High-level design', 'Data model and APIs', 'Deep dives and trade-offs', 'Communication'],
  python: ['Language knowledge', 'Depth of understanding', 'Code reading and writing', 'Communication'],
  java: ['Language knowledge', 'Object-oriented design', 'Depth of understanding', 'Communication'],
};
/* the setup choices, as buttons (the site uses tabs and chips, not dropdowns) */
export function cxOpts(S){
  const grp = (label, key, items, cls='seg')=> `<div class="cx-og"><span class="cx-ol" id="cx-ol-${key}">${label}</span><div class="${cls==='seg' ? 'seg-tabs cx-seg' : 'cx-chips2'}" role="radiogroup" aria-labelledby="cx-ol-${key}">${items.map(([v, t])=> `<button type="button" role="radio" data-opt="${key}" data-val="${esc(v)}" aria-checked="${String(S[key])===String(v)}">${esc(t)}</button>`).join('')}</div></div>`;
  const lv = [['Easy', 'Easy'], ['Medium', 'Medium'], ['Hard', 'Hard']], mins = grp('Length', 'mins', [20, 30, 45, 60].map(m=> [m, m + ' min']));
  if(S.kind==='coding') return grp('Level', 'level', [['any', 'Any'], ...lv]) + grp('Language', 'lang', [['py', 'Python, tests run here'], ['java', 'Java, read not run']]) + mins
    + grp('Topic', 'topic', [['all', 'Any topic'], ...LR_META.i150topics], 'chips');
  if(S.kind==='system') return grp('Level', 'level', [['any', 'Any'], ...lv]) + mins
    + grp('Problem', 'sd', [['', 'Pick one for me'], ...Object.entries(LR_META.sd.problems).filter(([id])=> S.level==='any' || LR_META.sdlevel[id]===S.level)], 'chips');
  const lg = S.kind==='python' ? 'py' : 'java';
  return grp('Level', 'level', [['Easy', 'Junior'], ['Medium', 'Mid-level'], ['Hard', 'Senior']]) + mins
    + grp('Topic', 'track', [['', 'Any topic'], ...[...new Set(((IQ_DATA.find(T=> T.key===lg) || {}).q || []).map(q=> q.area))].map(a=> [a, a])], 'chips');
}
export function cxIvSave(L){ store.set(CX_LIVE, JSON.stringify(L)); }
export const cxClock = s => Math.floor(s/60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
export const cxIvElapsed = L => Math.floor((Date.now() - L.t0)/1000);

export function cxRenderInterview(v){
  const L = cxIvLive();
  if(cx.report) return cxRenderReport(v, cx.report);
  if(L) return cxRenderRoom(v, L);
  /* the kind (coding, system, python, java) is chosen by the Interview page's topic tabs */
  const S = cx.ivSetup, all = cxLogs(CX_IVS), past = all.map((x, i)=> [x, i]).filter(([x])=> x.kind===S.kind).reverse();
  const K = CX_IV_KINDS.find(k=> k[0]===S.kind);
  v.innerHTML = `<div class="cx-ivset">
    <p class="cx-ivlead">${esc(K[2])} The interviewer asks one thing at a time, on the clock, and reacts to what you say${S.kind==='coding' ? ', your real test runs and any hints you ask for' : ''}. When you finish, you get a scorecard with the evidence behind every score.</p>
    <div class="cx-opts">${cxOpts(S)}</div>
    <div class="cx-go"><button type="button" class="btn-ink big" id="cx-start">Start the interview<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button><span class="cx-mini">The clock starts when you press Start.</span></div>
    ${past.length ? `<section class="cx-past"><h2>Your ${esc(K[1].toLowerCase().replace(/^java and oop/, 'Java'))} interviews</h2><ol>${past.map(([x, i])=> `<li><button type="button" class="cx-pi" data-rep="${i}"><b>${esc(x.title)}</b><span>${esc(pd.fmt(pd.key(new Date(x.at)), {day:'numeric', month:'short', year:'numeric'}))} · ${Math.round(x.secs/60)} min</span><em class="cx-vd ${cxVerdictClass(x.verdict)}">${esc(cxVerdictText(x.verdict))}</em></button></li>`).join('')}</ol></section>` : ''}
  </div>`;
  v.querySelectorAll('[data-opt]').forEach(b=> b.onclick = ()=>{ const k = b.dataset.opt, val = b.dataset.val; S[k] = k==='mins' ? +val : val; if(k==='level' && S.kind==='system') S.sd = ''; cxIvRedraw(); });
  v.querySelectorAll('[data-rep]').forEach(b=> b.onclick = ()=>{ cx.report = cxLogs(CX_IVS)[+b.dataset.rep]; cxIvRedraw(); });
  $('#cx-start').onclick = ()=> cxIvStart();
}
export function cxRenderReport(v, R){
  const sc = ['Not enough evidence', 'Weak', 'Mixed', 'Good', 'Strong'];
  v.innerHTML = `<div class="cx-pad"><article class="cx-rep">
    <div class="lr-subbar cx-repbar"><button type="button" class="lr-back" id="cx-rback">${CX_ICON.back}Interviews</button><span class="lr-crumb">${esc(pd.fmt(pd.key(new Date(R.at)), {weekday:'short', day:'numeric', month:'short', year:'numeric'}))} · ${cxClock(R.secs)} of ${R.mins}:00</span></div>
    <header class="cx-reph"><p class="al-eye">${esc(CX_IV_KINDS.find(k=> k[0]===R.kind)[1])}${R.kind==='coding' ? ' · ' + esc(R.level) + ' · ' + (R.lang==='java' ? 'Java' : 'Python') : ''}</p><h1>${esc(R.title)}</h1>
      <p class="cx-verdict"><em class="cx-vd ${cxVerdictClass(R.verdict)}">${esc(cxVerdictText(R.verdict))}</em><span>Practice readiness, not a hiring decision</span>${R.runs ? `<span>Last test run: ${R.runs.passed} of ${R.runs.total} ${R.runs.all ? 'tests' : 'examples'} passed</span>` : R.kind==='coding' && R.lang==='py' ? '<span>No test runs</span>' : ''}${R.help ? `<span>${R.help.hints ? `Assisted: ${R.help.hints} hint${R.help.hints > 1 ? 's' : ''}` : 'Solved without hints'}${R.help.sawSolution ? '; you had opened the solution before' : R.help.solvedBefore ? '; you had solved it before' : ''}</span>` : ''}</p>
      <p class="cx-sum">${esc(R.summary)}</p></header>
    <section class="cx-dims" aria-label="Scores">${R.dims.map(d=> `<div class="cx-dim"><div class="cx-dimh"><b>${esc(d.name)}</b><span class="cx-score s${d.score}" aria-label="${d.score ? d.score + ' of 4, ' + sc[d.score] : 'not enough evidence'}">${d.score ? [1, 2, 3, 4].map(n=> `<i class="${n <= d.score ? 'on' : ''}"></i>`).join('') : ''}<em>${sc[d.score]}</em></span></div><p>${esc(d.evidence)}</p></div>`).join('')}</section>
    <div class="cx-two"><section class="ds-card"><span class="ds-kick">What went well</span>${R.strengths.length ? `<ul class="ds-goals">${R.strengths.map(s=> `<li>${esc(s)}</li>`).join('')}</ul>` : '<p class="cx-none">Nothing in this interview matched the key points yet. Start with the first item under What to work on.</p>'}</section>
      <section class="ds-card"><span class="ds-kick">What to work on</span>${R.improve.length ? `<ul class="ds-goals">${R.improve.map(s=> `<li>${esc(s)}</li>`).join('')}</ul>` : '<p class="cx-none">Every key point was covered. Try a harder level or another topic next.</p>'}</section></div>
    ${R.next.length ? `<section class="ds-card cx-next"><span class="ds-kick">Practise next, on this site</span><ol>${R.next.map((n, i)=>{ const r = cxRef(n.kind, n.ref); return `<li><button type="button" class="cx-ref" data-ref="${esc(n.kind)}/${esc(n.ref)}">${esc(r.t)}<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button><span>${esc(n.why)}</span></li>`; }).join('')}</ol>
      <div class="cx-acts"><button type="button" class="btn sm" id="cx-toplan">${store.get('lr.plan') && store.get('lr.plan')!=='null' ? 'Add these to My Plan' : 'Set up My Plan to schedule these'}</button></div></section>` : ''}
    <details class="cx-tr"><summary>Read the transcript</summary>${R.transcript.map(m=> `<p class="${m.r==='c' ? 'me' : ''}"><b>${m.r==='c' ? 'You' : 'Interviewer'}</b>${esc(m.t)}</p>`).join('')}</details>
    <p class="cx-mini">${R.method==='rules' ? `Scored by fixed rules from your answers${R.kind==='coding' && R.lang==='py' ? ', your real test runs' : ''}${R.kind==='system' ? ', your notes' : ''} and the site's own reference material. Key ideas are matched by their terms, so an idea you put in very different words can be missed: read the evidence line under each score.` : 'Written by Claude in an earlier version of this page.'} It is practice feedback, not a hiring decision.</p>
    <div class="cx-acts"><button type="button" class="btn-ink" id="cx-another">Another interview</button></div>
  </article></div>`;
  cxWireMd(v);
  $('#cx-rback').onclick = ()=>{ cx.report = null; cxIvRedraw(); };
  $('#cx-another').onclick = ()=>{ cx.report = null; cxIvRedraw(); };
  const tp = $('#cx-toplan'); if(tp) tp.onclick = ()=> lrWith('plan', ()=>{ if(!lrMod('plan').PL){ lrMod('plan').plS.draft = lrMod('plan').plDraft(); lrMod('plan').plS.step = 0; lrMod('plan').plS.view = 'setup'; setMode('plan'); return; } const n = lrMod('plan').cxAddToPlan(R.next.map(x=> ({kind:x.kind, ref:x.ref, why:x.why})), 'Coach: after your ' + R.title + ' interview'); toast(n ? `Added ${n} task${n > 1 ? 's' : ''} to the start of My Plan.` : 'Those are already in My Plan, now at the front.'); tp.disabled = true; tp.textContent = 'In My Plan'; });
}

window.LR_COACH = { get state(){ return cx; }, md: cxMd, ref: cxRef, conceptsOf: pid=> ivSdConcepts(pid), probe: (id, text)=>{ const q = IQ_BY[id], T = ivToks(text); return ivProbe(q, q.points.map(pt=> ivCovers(T, pt, text)), T); }, addToPlan: (...a)=> typeof lrMaybe('plan').cxAddToPlan==='function' ? lrMod('plan').cxAddToPlan(...a) : 0, planCounts: t=> typeof lrMaybe('plan').plReallyDone==='function' ? lrMod('plan').plReallyDone(t) : null, score: L=> ivScore(L), bigO: ivBigO, sdReq: id=> typeof lrMaybe('sd').SD_PROBLEMS!=='undefined' && ((lrMod('sd').SD_PROBLEMS[id] || {}).walk || {}).req || null, covers: (text, point)=> ivCovers(ivToks(text), point, text), judge: (id, text, asked)=> ivJudgeAns(IQ_BY[id], text, asked), rule: (text, rules)=> ivRule(text, rules) };
