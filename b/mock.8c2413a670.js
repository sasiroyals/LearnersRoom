"use strict";
/* 30-coach.js: shared pieces of what used to be the AI Coach: the mock interview setup and scorecard (the room itself
   is 31-interviewer.js, drawn on the Interview page), small Markdown for Tony and the interviewer, references to site
   content, and adding tasks to My Plan. No language model is used anywhere on the site. */


const cxLogs = k => cxJ(k, []);
/* ---------- the page ---------- */
/* the mock interview is drawn on the Interview page; redraw it there */
function cxIvRedraw(){ if(mode==='interview') renderInterview(); }


/* ---------- Mock interview ---------- */
const CX_IV_KINDS = [
  ['coding', 'Coding', 'A problem from the Important 150. Talk it through, write the code, run the real tests.'],
  ['system', 'System design', 'Design one of the site\'s system design problems, from requirements to deep dives.'],
  ['python', 'Python deep dive', 'Questions on the Python language and its internals, at your level.'],
  ['java', 'Java and OOP deep dive', 'Questions on Java, objects, interfaces, collections and the JVM.'],
];
const CX_DIMS = {
  coding: ['Problem understanding', 'Approach and algorithm', 'Code correctness', 'Complexity analysis', 'Testing and edge cases', 'Communication'],
  system: ['Requirements and scope', 'Estimates and constraints', 'High-level design', 'Data model and APIs', 'Deep dives and trade-offs', 'Communication'],
  python: ['Language knowledge', 'Depth of understanding', 'Code reading and writing', 'Communication'],
  java: ['Language knowledge', 'Object-oriented design', 'Depth of understanding', 'Communication'],
};
/* the setup choices, as buttons (the site uses tabs and chips, not dropdowns) */
function cxOpts(S){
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
function cxIvSave(L){ store.set(CX_LIVE, JSON.stringify(L)); }
const cxClock = s => Math.floor(s/60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
const cxIvElapsed = L => Math.floor((Date.now() - L.t0)/1000);

function cxRenderInterview(v){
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
function cxRenderReport(v, R){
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
  const tp = $('#cx-toplan'); if(tp) tp.onclick = ()=> lrWith('plan', ()=>{ if(!PL){ plS.draft = plDraft(); plS.step = 0; plS.view = 'setup'; setMode('plan'); return; } const n = cxAddToPlan(R.next.map(x=> ({kind:x.kind, ref:x.ref, why:x.why})), 'Coach: after your ' + R.title + ' interview'); toast(n ? `Added ${n} task${n > 1 ? 's' : ''} to the start of My Plan.` : 'Those are already in My Plan, now at the front.'); tp.disabled = true; tp.textContent = 'In My Plan'; });
}

window.LR_COACH = { get state(){ return cx; }, md: cxMd, ref: cxRef, conceptsOf: pid=> ivSdConcepts(pid), probe: (id, text)=>{ const q = IQ_BY[id], T = ivToks(text); return ivProbe(q, q.points.map(pt=> ivCovers(T, pt, text)), T); }, addToPlan: (...a)=> typeof cxAddToPlan==='function' ? cxAddToPlan(...a) : 0, planCounts: t=> typeof plReallyDone==='function' ? plReallyDone(t) : null, score: L=> ivScore(L), bigO: ivBigO, sdReq: id=> typeof SD_PROBLEMS!=='undefined' && ((SD_PROBLEMS[id] || {}).walk || {}).req || null, covers: (text, point)=> ivCovers(ivToks(text), point, text), judge: (id, text, asked)=> ivJudgeAns(IQ_BY[id], text, asked), rule: (text, rules)=> ivRule(text, rules) };

/* 31-interviewer.js: the mock interview room on #/interview, with no language model.
   The interviewer is a script built from the site's own content. It asks one thing at a time and reacts to what
   the candidate actually did:
     coding         an Important 150 problem. Clarifying questions are answered from the problem's rules, the stated
                    complexity is checked against the problem's own, a better approach is asked for when it is not
                    optimal, hints come from the problem's hint ladder (and are counted as help), every test run is
                    real (Pyodide), and edge cases come from the problem's known mistakes.
     system         a System Design problem. Clarifying questions are answered from the problem's own Q&A, then
                    requirements, numbers, data model, high-level design, two deep dives, a trade-off, then one
                    concept question from the bank on a concept the design leans on. When that answer misses key
                    points, the follow-up is chosen from the missed points (the question's own follow-up when it is
                    about one of them, else a pointer to the missed idea's own words).
     python, java   questions from the interview bank, one at a time, with the question's own follow-up when key
                    points are missing.
   The scorecard is computed by rules from that evidence: key points are matched by their terms (so an idea put in
   very different words can be missed, and the report says so), test results and hints are counted, and every score
   carries the evidence it came from. Nothing is generated and nothing leaves the browser. */

const IV_STEP_NAMES = {
  coding: {clarify:'Understand the problem', approach:'Approach', code:'Code and test', edge:'Edge cases', edge2:'Edge cases', complexity:'Complexity', done:'Wrap-up'},
  system: {req:'Requirements', est:'Numbers', data:'Data model and API', hld:'High-level design', deep:'Deep dives', trade:'Trade-off', concept:'Concept check', done:'Wrap-up'},
  python: {q:'Questions', follow:'Questions', done:'Wrap-up'},
  java: {q:'Questions', follow:'Questions', done:'Wrap-up'},
};

/* One answer to one bank question, judged on what it says (audit LR-FUNC-003). Words the candidate only read back
   from the question (or the follow-up) earn nothing: a point needs at least one term of its own that the question did
   not supply. An answer that
   covers no key point is not about the question, however long it is. An answer that repeats the question's known
   wrong idea (its `trap`) and is not mostly right is marked as a misconception. Length is never scored. */
/* each key point, paired with the sentence of the bank's model answer that says it, so an answer that makes the point
   the way the model answer does is credited even when it does not use the point's own words */
const IV_ALIGN = {};
function ivAlign(q){
  if(IV_ALIGN[q.id]) return IV_ALIGN[q.id];
  const S = String(q.answer || '').replace(/`[^`]*`/g, ' ').split(/(?<=[.!?:])\s+/).map(x=> ivKey(x)).filter(k=> k.length);
  return IV_ALIGN[q.id] = q.points.map(pt=>{ const pk = ivKey(pt); let best = null, b = 0; S.forEach(k=>{ const o = k.filter(w=> pk.includes(w)).length; if(o > b){ b = o; best = k; } }); return best || []; });
}
/* Keyword stuffing (Phase 2 A2): the right terms with nothing said about them ("hash map, O(1), collision, load factor").
   A list of terms is three or more short fragments (three words at most, split at commas, semicolons, full stops and
   line breaks) with no linking word anywhere: no "is", "can", "because", "when", "it", "for", "uses" and the like. A terse statement
   such as "== compares references. equals compares content." is not a list. A list of terms earns no key point. */
const IV_LINK = new Set(('is are was were be been being am isnt arent wasnt werent means because since so when whenever if unless until ' +
  'while whereas then than which that who whose where whether it its they them their this these those you your we our he she ' +
  'can cannot cant could will wont would should must may might does do did doesnt dont didnt has have had hasnt havent ' +
  'no not never only each every for to by instead use uses show shows give gives return returns call calls compare compares follow follows').split(' '));
const ivWordList = s => (String(s || '').toLowerCase().replace(/[’']/g, '').match(/[a-z0-9_]+/g) || []);
const ivStuffed = raw => {
  if(ivWordList(raw).some(x=> IV_LINK.has(x))) return false;
  const fr = String(raw || '').split(/[,;\n]+|\.(?=\s|$)/).map(ivWordList).filter(f=> f.length);
  return fr.length >= 3 && fr.every(f=> f.length <= 3);
};
/* Contradiction (A2): the right term with the opposite stated ("binary search is not O(log n), it is O(n)"). A point is
   contradicted when every place the answer uses one of its terms comes just after a negation in the same clause, and the
   point itself does not negate that term. A negation covers the three words after it. One positive use anywhere
   ("tuples are not mutable, lists are mutable") keeps the point. */
const IV_NEG = new Set(['not', 'no', 'never', 'isnt', 'arent', 'wasnt', 'werent', 'doesnt', 'dont', 'didnt', 'cant', 'cannot', 'wont', 'wouldnt', 'shouldnt', 'neither', 'nor']);
function ivUses(raw, match){
  /* every use of a term: [negated?] per occurrence, clause by clause */
  const out = [];
  String(raw || '').toLowerCase().replace(/[’']/g, '').replace(/o\(\s*([^)]{1,12})\s*\)/g, (m, x)=> ' bigo_' + x.replace(/\s+/g, '') + ' ')
    .split(/[,;.:!?\n—–]+|\bbut\b|\bhowever\b|\binstead\b|\bwhile\b/).forEach(cl=>{
    /* a negation reaches the next three words: "is not O(log n)", "does not need sorted input" */
    let neg = -9; const ws = cl.split(/\s+/).filter(Boolean);
    ws.forEach((w, i)=>{ const b = w.replace(/^[^a-z0-9_=]+|[^a-z0-9_=)]+$/g, '');
      if(IV_NEG.has(b) && ws[i + 1]!=='only' && ws[i + 1]!=='just') { neg = i; return; }
      if(match(b)) out.push(i - neg <= 3); });
  });
  return out;
}
function ivContradicts(raw, point){
  /* the point's terms: its key words, else its Big-O ("O(log n)" is one term), else its code pieces */
  const keys = ivKey(point), big = keys.length ? [] : tkTokens(point).filter(x=> x.startsWith('bigo_'));
  const bits = keys.length || big.length ? [] : String(point).toLowerCase().split(/\s+/).filter(w=> w.length > 1 && /[^a-z]/.test(w));
  const terms = keys.length ? keys.map(k=> w=> tkTokens(w).includes(k)) : big.length ? big.map(k=> w=> w===k) : bits.map(bt=> w=> w.includes(bt.replace(/[^a-z0-9_=()]/g, '')) && w.length > 0);
  return terms.some(m=>{ const inPoint = ivUses(point, m); if(inPoint.some(Boolean)) return false;
    const u = ivUses(raw, m); return u.length > 0 && u.every(Boolean); });
}
const IV_TRAP_SKIP = new Set(['say', 'saying', 'claim', 'claiming', 'think', 'thinking', 'answer', 'answering', 'believ', 'believe', 'assum', 'assume', 'assuming']);
function ivJudgeAns(q, text, asked){
  const raw = String(text || ''), T = ivToks(raw), Q = ivToks(q.q + ' ' + (q.code || '') + ' ' + (asked || ''));
  const qraw = (q.q + ' ' + (q.code || '') + ' ' + (asked || '')).toLowerCase();
  const own = [...new Set(tkTokens(raw))].filter(w=> w.length > 2 && !Q.has(w));
  const al = ivAlign(q), cov = q.points.map((pt, i)=>{
    const k = ivKey(pt).filter(w=> !Q.has(w));
    if(!k.length){
      /* the point's terms are all in the question (or it is code): it counts only beside real content of the answer's own */
      if(own.length < 4) return false;
      if(!ivKey(pt).length){
        const bits = String(pt).toLowerCase().split(/\s+/).filter(w=> w.length > 1 && /[^a-z]/.test(w));
        if(bits.length && bits.every(b=> qraw.includes(b))) return ivCovers(T, pt, raw) && own.length >= 6;
      }
      return ivCovers(T, pt, raw);
    }
    /* 40% of the point's terms (two for a short point), and at least one of the terms the question did not supply */
    const all = ivKey(pt), need = Math.min(3, Math.max(Math.min(2, all.length), Math.ceil(all.length * 0.4)));
    if(all.filter(w=> T.has(w)).length >= need && k.some(w=> T.has(w))) return true;
    const sk = (al[i] || []).filter(w=> !Q.has(w)), sh = sk.filter(w=> T.has(w)).length;
    return sk.length >= 3 && sh >= Math.max(3, Math.ceil(sk.length * 0.6));
  });
  /* a list of terms earns nothing; a point whose terms are only ever negated is not earned */
  const list = ivStuffed(raw), contra = [];
  cov.forEach((c, i)=>{ if(!c) return; if(list){ cov[i] = false; return; } if(ivContradicts(raw, q.points[i])){ cov[i] = false; contra.push(i); } });
  const hit = cov.filter(Boolean).length, good = new Set(ivKey(q.points.join(' ') + ' ' + (q.answer || '')));
  const tr = q.trap ? ivKey(q.trap).filter(w=> !IV_TRAP_SKIP.has(w) && !Q.has(w) && !good.has(w)) : [];
  const th = tr.filter(w=> T.has(w)).length;
  /* a known mistake costs the whole question (ivAnsFrac), so it is only called one when the answer is not at least half right */
  const trap = tr.length >= 2 && th >= Math.max(2, Math.ceil(tr.length * 0.5)) && hit < q.points.length * .5;
  return {cov, rel:hit > 0, trap, list, contra, own:own.length, words:ivWords(raw)};
}
/* the share of a question's key points an answer showed. An answer that repeats the question's known mistake earns
   nothing for that question (Phase 2 A2): the points it got right sit next to a wrong statement an interviewer would
   stop at, and the old half credit let a confident wrong answer outscore an honest partial one. */
const ivAnsFrac = (q, a)=> !a || a.trap ? 0 : (a.cov2 || a.cov).filter(Boolean).length / Math.max(1, q.points.length);
/* Big-O, normalised, from symbols or words */
function ivBigO(s){
  let t = ' ' + String(s || '').toLowerCase() + ' ';
  t = t.replace(/\bn\s*log\s*n\b|\bn\s*log\(n\)|linearithmic/g, ' o(nlogn) ').replace(/\bquadratic\b/g, ' o(n^2) ').replace(/\bcubic\b/g, ' o(n^3) ')
    .replace(/\blinear\b/g, ' o(n) ').replace(/\bconstant\b/g, ' o(1) ').replace(/\blogarithmic\b/g, ' o(logn) ').replace(/\bexponential\b/g, ' o(2^n) ');
  t = t.replace(/big\s*o\s*of\s*/g, 'o(').replace(/\s+/g, '').replace(/·|\*|×/g, '').replace(/log₂|log2/g, 'log').replace(/²/g, '^2').replace(/³/g, '^3').replace(/lg/g, 'log');
  return (t.match(/o\([^)]*\)/g) || []).map(x=> x.replace(/\(n\)log/, 'nlog').replace(/log\(n\)/g, 'logn'));
}
const ivSame = (a, b)=> !!a && !!b && a===b;

/* ---------- picking the interview ---------- */
function ivChoose(S){
  const can = (k, id)=> typeof lrCanSee!=='function' || lrCanSee(k, id);
  if(S.kind==='coding'){
    let pool = I150.filter(p=> can('i150', p.id) && (S.level==='any' || p.level===S.level) && (S.topic==='all' || p.topic===S.topic));
    const fresh = pool.filter(p=> !ivSolved(p.id) && !ivP(p.id).saw); if(fresh.length) pool = fresh;
    const done = new Set(cxLogs(CX_IVS).map(x=> x.ref)), unseen = pool.filter(p=> !done.has(p.id)); if(unseen.length) pool = unseen;
    return pool.length ? pool[Math.floor(Math.random()*pool.length)] : null;
  }
  if(S.kind==='system'){
    if(S.sd && SD_PROBLEMS[S.sd] && can('sd', S.sd)) return SD_PROBLEMS[S.sd];
    const ps = Object.values(SD_PROBLEMS).filter(p=> can('sd', p.id) && (S.level==='any' || p.level===S.level) && p.walk && p.walk.req);
    return ps.length ? ps[Math.floor(Math.random()*ps.length)] : null;
  }
  const T = IQ_DATA.find(x=> x.key===(S.kind==='python' ? 'py' : 'java')); if(!T) return null;
  const lv = {Easy:'Junior', Medium:'Mid-level', Hard:'Senior'}[S.level] || 'Mid-level', order = ['Junior', 'Mid-level', 'Senior'];
  let qs = T.q.filter(q=> can('iq', q.id) && (!S.track || q.area===S.track));
  const near = qs.filter(q=> Math.abs(order.indexOf(q.level) - order.indexOf(lv)) <= (lv==='Mid-level' ? 1 : 0)); if(near.length >= 3) qs = near;
  const n = Math.max(3, Math.min(8, Math.round(S.mins / 6)));
  const pool = qs.slice().sort(()=> Math.random() - .5).slice(0, n);
  return pool.length ? {title:(S.kind==='python' ? 'Python' : 'Java') + ' deep dive' + (S.track ? ': ' + S.track : ''), qs:pool.map(q=> q.id)} : null;
}

/* ---------- the interviewer's lines ---------- */
const ivQ = L => IQ_BY[L.qs[L.qi]];
function ivAskQ(L){ const q = ivQ(L); return `**Question ${L.qi + 1} of ${L.qs.length}.** ${q.q}` + (q.code ? `\n\n\`\`\`${L.kind==='python' ? 'python' : 'java'}\n${q.code.replace(/^\n+|\n+$/g, '')}\n\`\`\`` : ''); }
function ivHello(L){
  if(L.kind==='coding'){ const p = I150_BY[L.ref]; return `Hi, thanks for joining. Today's problem is **${p.title}**; it is on the left. Before any code, tell me in your own words what it asks, and ask me anything you need to know about the input.`; }
  if(L.kind==='system'){ const p = SD_PROBLEMS[L.ref]; return `Hi, thanks for joining. Let's design **${p.title}**. ${p.summary}\n\nWhere would you like to start? Ask me anything you need to know, and tell me the requirements you would write down.`; }
  return `Hi, thanks for joining. I have ${L.qs.length} questions on ${L.kind==='python' ? 'Python' : 'Java'}. Answer as you would out loud: what it is, why, and an example.\n\n` + ivAskQ(L);
}
/* the best matching answer from a list of {q, a} or strings, or null */
function ivBest(text, items, get){
  const T = ivToks(text); let best = null, top = 0;
  items.forEach(it=>{ const k = ivKey(get(it)), h = k.filter(w=> T.has(w)).length, s = k.length ? h / Math.sqrt(k.length) : 0; if(h >= 1 && s > top){ top = s; best = it; } });
  return best;
}
/* a question: it ends with a question mark, or it is short and has one (a long statement may quote a question) */
/* answer a clarifying question from a problem's rules. Most rules are constraints such as "1 ≤ len(nums) ≤ 10⁵", which
   share few words with a question, so: the rule whose words best match; else the rule whose names and numbers appear in
   the question; else the rules on the topic asked about (size, value range); else, for "what are the constraints", all. */
function ivRule(text, rules){
  const q = ' ' + String(text).toLowerCase() + ' ', atoms = ru=> [...new Set(String(ru).toLowerCase().match(/[a-z_][a-z0-9_]*|[0-9⁰¹²³⁴⁵⁶⁷⁸⁹]+/g) || [])];
  const has = a=> new RegExp('(^|[^a-z0-9_])' + a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '($|[^a-z0-9_])').test(q);
  const top = (items, score, min)=>{ let m = 0, out = []; items.forEach(it=>{ const v = score(it); if(v < min) return; if(v > m + 1e-9){ m = v; out = [it]; } else if(Math.abs(v - m) < 1e-9) out.push(it); }); return out; };
  /* 1. the question quotes a rule: most of its names and numbers are there */
  const quoted = top(rules, ru=>{ const A = atoms(ru), h = A.filter(has).length; return h >= 3 ? h / A.length : 0; }, 0.5);
  if(quoted.length===1) return quoted[0];
  const flat = x=> String(x).toLowerCase().replace(/[\s.]+/g, ''), verbatim = rules.filter(ru=> flat(q).includes(flat(ru)));
  if(verbatim.length===1) return verbatim[0];
  /* 2. the topic asked about */
  const pick = re=> rules.filter(ru=> re.test(ru));
  let on = [];
  if(/\b(size|length|long|big|large|many|empty|how much|number of)\b/i.test(text)) on = on.concat(pick(/len\(|length|\bn\b|\bm\b|nodes/));
  if(/\b(negative|range|values?|min(imum)?|max(imum)?|bounds?|overflow|zero)\b/i.test(text)) on = on.concat(pick(/\[i\]|\bval\b|[−-]\s*\d|[−-]2/));
  on = [...new Set(on)];
  /* 3. the best word match; ties are narrowed by the topic, or all given */
  const T = ivToks(text), words = top(rules, ru=>{ const k = ivKey(ru), h = k.filter(w=> T.has(w)).length; return h ? h / Math.sqrt(k.length) : 0; }, 1e-9);
  if(words.length){ const both = words.filter(x=> on.includes(x)); return (both.length ? both : words).join('; '); }
  if(on.length) return on.join('; ');
  return /\b(constraints?|limits?|inputs?|assum)/i.test(text) ? rules.join('; ') : null;
}
const ivAsks = t => /\?\s*$/.test(t) || (/\?/.test(t) && ivWords(t) < 25);
const ivMoveOn = t => /^\s*(next|move on|let'?s move on|no( more)? questions?|nothing else|that'?s all|no|nope|ok(ay)?|done|ready)\b/i.test(t);

/* one candidate message in, the interviewer's reply out */
function ivRespond(L, text){
  const E = L.ev, say = [];
  const over = cxIvElapsed(L) > L.mins * 60;
  if(L.kind==='coding'){
    const p = I150_BY[L.ref];
    if(L.step==='clarify'){
      if(ivAsks(text)){
        E.asked = (E.asked || 0) + 1;
        const r = ivRule(text, p.rules);
        say.push(r ? `Good question. ${r}` : 'That is not specified beyond the rules on the left. State your assumption and carry on.');
        if(ivWords(text.replace(/[^?]*\?/g, '')) >= 8) E.restated = true;
        say.push('Anything else, or shall we talk about your approach?');
      } else {
        if(!ivMoveOn(text) && ivWords(text) >= 8) E.restated = true;
        L.step = 'approach'; say.push('Thanks. What approach would you take, and what are its time and space complexity? No code yet.');
      }
    } else if(L.step==='approach'){
      E.approachText = (E.approachText || '') + ' ' + text;
      const O = ivBigO(text)[0], want = ivBigO(p.time)[0];
      if(!O){
        if(!E.pushedC){ E.pushedC = 1; say.push('What would the time complexity of that be?'); }
        else { E.approach = 'unstated'; L.step = 'code'; say.push(`Let's see it in code, then. Write it in ${L.lang==='java' ? 'Java' : 'Python'} on the left${L.lang==='py' ? ' and run the tests whenever you like' : ''}. Tell me when you are done.`); }
      } else if(ivSame(O, want)){
        E.approach = E.pushedOpt ? 'after' : 'first'; E.statedT = O;
        L.step = 'code'; say.push(`That sounds right. Go ahead and code it in ${L.lang==='java' ? 'Java' : 'Python'}${L.lang==='py' ? '; run the examples or all the tests whenever you like' : ''}. Tell me when you are done.`);
      } else if(!E.pushedOpt){
        E.pushedOpt = 1; E.firstT = O; say.push(`That works, at ${O.replace(/^o/, 'O')}. Can you do better? Think about which work is being repeated.`);
      } else {
        E.approach = 'suboptimal'; E.statedT = O; L.step = 'code';
        say.push('Fine, let\'s go with that. Code it, and we will come back to complexity at the end.');
      }
    } else if(L.step==='code'){
      if(/\b(hint|stuck|help|clue|nudge)\b/i.test(text)){
        const k = E.hints || 0;
        if(k < p.hints.length){ E.hints = k + 1; say.push(`Here is a nudge: ${p.hints[k]}`); }
        else say.push('That is every hint I will give. Try tracing the first example by hand, line by line.');
      } else if(/\b(done|finished|complete|ready|that'?s it|i think it works)\b/i.test(text)){
        const last = L.runs[L.runs.length - 1];
        if(L.lang==='py' && (!last || L.code!==last.code)) say.push('Before we move on, run it on all the tests.');
        else if(L.lang==='py' && !(last.all && last.passed===last.total)) say.push(last.all ? `${cxRunLine(last)}. Let's get the failing case working first.` : 'Run it on all the tests, not only the examples.');
        else { E.doneOk = 1; L.step = 'edge'; say.push('Good. What edge cases did you think about, and how does your code handle them?'); }
      } else {
        E.codeTalk = (E.codeTalk || '') + ' ' + text;
        say.push(ivAsks(text) ? (ivRule(text, p.rules) || 'Make an assumption, say it, and carry on.') : 'Okay. Keep going, and tell me when you are done.');
      }
    } else if(L.step==='edge'){
      E.edgeText = text;
      const T = ivToks(text + ' ' + L.code), miss = p.mistakes.filter(m=> !ivCovers(T, m, text + ' ' + L.code));
      E.edgeCov = [p.mistakes.length - miss.length, p.mistakes.length];
      const m = miss[0];
      if(m){ L.step = 'edge2'; E.edgeAsked = m; say.push(`One I would add. A common slip on this problem: "${m}" Does your code avoid that? How?`); }
      else { L.step = 'complexity'; say.push('That covers the ones I had in mind. Last one: what are the time and space complexity of the code you wrote?'); }
    } else if(L.step==='edge2'){
      E.edge2 = text; L.step = 'complexity'; say.push('Thanks. Last one: what are the time and space complexity of the code you wrote?');
    } else if(L.step==='complexity'){
      const os = ivBigO(text); E.finalT = os[0] || ''; E.finalS = os[1] || '';
      if(!os.length && !E.pushedF){ E.pushedF = 1; say.push('In Big-O terms, please: time first, then extra space.'); }
      else { L.step = 'done'; say.push('Thanks, that is everything I wanted to cover. Press **Finish** for your scorecard.'); }
    } else say.push('We are done. Press **Finish** for your scorecard.');
  } else if(L.kind==='system'){
    const p = SD_PROBLEMS[L.ref], w = p.walk || {}, rq = w.req || {};
    const next = ()=>{
      const order = ['req', 'est', 'data', 'hld', 'deep', 'trade', 'concept', 'done'];
      L.step = order[order.indexOf(L.step) + 1];
      if(L.step==='est') return 'Good. Before the design, give me some rough numbers: requests a second, how much data, and anything else that drives the design.';
      if(L.step==='data') return 'Thanks. What are the main entities you would store, and what API would you expose?';
      if(L.step==='hld') return 'Now walk me through the high-level design: the components, and how a request flows through them. Use the notes on the left as your whiteboard.';
      if(L.step==='deep'){ L.di = 0; return (w.deep || []).length ? `Let's go deeper. ${w.deep[0].q}` : (L.step = 'trade', ivTradeQ(L)); }
      if(L.step==='trade') return ivTradeQ(L);
      if(L.step==='concept') return ivConceptQ(L);
      return 'Thanks, that is everything I wanted to cover. Press **Finish** for your scorecard.';
    };
    if(L.step==='req'){
      if(ivAsks(text)){
        E.asked = (E.asked || 0) + 1;
        const a = ivBest(text, rq.questions || [], x=> x.q);
        say.push(a ? a.a : 'That one is your call. State the assumption you would make.');
        E.reqText = (E.reqText || '') + ' ' + text.replace(/[^.?!]*\?/g, '');
        say.push('What else? When you have the requirements, write them down and say so.');
      } else { E.reqText = (E.reqText || '') + ' ' + text; say.push(next()); }
    } else if(L.step==='est'){ E.estText = text; say.push(next()); }
    else if(L.step==='data'){ E.dataText = text; say.push(next()); }
    else if(L.step==='hld'){ E.hldText = text; say.push(next()); }
    else if(L.step==='deep'){
      const d = w.deep[L.di]; E.deep = E.deep || [];
      const best = ivBest(text + ' ' + L.code, d.option || [], o=> o.name + ' ' + o.text);
      E.deep.push({q:d.q, grade:best ? best.grade : '', option:best ? best.name : '', words:ivWords(text)});
      L.di++;
      if(L.di < Math.min(2, w.deep.length)) say.push(`Okay. Another one: ${w.deep[L.di].q}`);
      else say.push(next());
    } else if(L.step==='trade'){
      const t = L.trade, T = ivToks(text), a = ivKey(t.pick).filter(x=> T.has(x)).length, b = ivKey(t.over).filter(x=> T.has(x)).length;
      E.trade = {choice:t.choice, pick:t.pick, over:t.over, chose:a > b ? 'pick' : b > a ? 'over' : '', why:ivWords(text) >= 15 && /\b(because|since|so|cost|trade|but)\b/i.test(text)};
      say.push(next());
    } else if(L.step==='concept'){
      const q = IQ_BY[L.cq], C = E.concept;
      const asked = (L.msgs.filter(m=> m.r==='i').slice(-1)[0] || {}).t || '';
      if(!C){
        const J = ivJudgeAns(q, text, asked), T = ivToks(text), cov = J.cov;
        E.concept = {id:q.id, t:text, cov, words:J.words, trap:J.trap, list:J.list, asked};
        const probe = cov.some(c=> !c) ? ivProbe(q, cov, T) : '';
        if(probe){ E.concept.probe = probe; say.push('Okay. ' + probe); }
        else say.push(next());
      } else {
        const J = ivJudgeAns(q, C.t + ' ' + text, (C.asked || '') + ' ' + asked);
        C.f = text; C.cov2 = C.cov.map((c, i)=> c || J.cov[i]); C.trap = C.trap || J.trap && !C.cov2.some(Boolean);
        say.push(next());
      }
    } else say.push('We are done. Press **Finish** for your scorecard.');
  } else {
    const q = ivQ(L); E.ans = E.ans || {};
    const asked = (L.msgs.filter(m=> m.r==='i').slice(-1)[0] || {}).t || '';
    if(L.step==='q'){
      const J = ivJudgeAns(q, text, asked), cov = J.cov;
      E.ans[q.id] = {t:text, cov, words:J.words, rel:J.rel, trap:J.trap, list:J.list, contra:J.contra.map(i=> q.points[i]), asked};
      if(cov.some(c=> !c) && q.follow){ L.step = 'follow'; say.push(`Okay. ${q.follow}`); }
      else ivNextQ(L, say);
    } else if(L.step==='follow'){
      const a = E.ans[q.id], J = ivJudgeAns(q, a.t + ' ' + text, (a.asked || '') + ' ' + asked); a.f = text;
      a.cov2 = a.cov.map((c, i)=> c || J.cov[i]); a.rel2 = J.rel; a.trap = a.trap || J.trap && !a.cov2.some(Boolean); a.list = a.list && J.list;
      a.fw = J.words; ivNextQ(L, say);
    } else say.push('We are done. Press **Finish** for your scorecard.');
  }
  if(over && L.step!=='done'){ say.push('We are over time, so let\'s stop here. Press **Finish** for your scorecard.'); L.step = 'done'; }
  return say.join('\n\n');
}
function ivNextQ(L, say){
  L.qi++; L.step = 'q';
  if(L.qi < L.qs.length) say.push('Thanks. ' + ivAskQ(L));
  else { L.step = 'done'; say.push('Thanks, that was the last question. Press **Finish** for your scorecard.'); }
}
function ivTradeQ(L){
  const w = SD_PROBLEMS[L.ref].walk || {}, ts = w.tradeoffs || [];
  if(!ts.length){ L.step = 'concept'; return ivConceptQ(L); }
  const t = ts[Math.floor(Math.random() * ts.length)]; L.trade = t;
  const [a, b] = Math.random() < .5 ? [t.pick, t.over] : [t.over, t.pick];
  return `Now a trade-off. For ${t.choice.toLowerCase()}: would you pick ${a} or ${b} here, and why?`;
}
/* the concepts a design problem leans on: the concept lessons that list it as related */
/* the concepts whose lesson lists this problem as related (build.py LR_META.sdrel: needs no concept lesson fetched) */
function ivSdConcepts(pid){ return (LR_META.sdrel[pid] || []).slice(); }
/* the concept round: one bank question about a concept this design uses, near the problem's level, not asked in a
   recent interview when another is left. Falls back to questions that point at the problem itself, then to any. */
function ivConceptQ(L){
  const p = SD_PROBLEMS[L.ref], cs = ivSdConcepts(p.id).map(c=> 'sd/' + c);
  const can = id=> typeof lrCanSee!=='function' || lrCanSee('iq', id);
  const T = IQ_DATA.find(x=> x.key==='sd'), bank = T ? T.q.filter(q=> can(q.id)) : [];
  let pool = bank.filter(q=> (q.see || []).some(s=> cs.includes(s)));
  if(!pool.length) pool = bank.filter(q=> (q.see || []).includes('sd/' + p.id));
  if(!pool.length) pool = bank;
  if(!pool.length){ L.step = 'done'; return 'Thanks, that is everything I wanted to cover. Press **Finish** for your scorecard.'; }
  const lv = {Easy:'Junior', Medium:'Mid-level', Hard:'Senior'}[p.level], near = pool.filter(q=> q.level===lv); if(near.length) pool = near;
  const seen = new Set(cxLogs(CX_IVS).map(x=> x.concept && x.concept.id).filter(Boolean)), fresh = pool.filter(q=> !seen.has(q.id)); if(fresh.length) pool = fresh;
  const q = pool[Math.floor(Math.random() * pool.length)]; L.cq = q.id;
  return `Before we finish, one concept question. ${q.q}`;
}
const IV_PROBE_SKIP = /^(before|after|then|than|with|without|that|this|these|those|when|where|which|while|from|into|onto|each|every|only|more|most|less|also|them|they|their|there|your|have|does|will|would|should|could|must|just|over|under|about|other|same|still|even|much|many|some|very|keeps?|makes?|gets?|uses?|needs?)$/i;
/* the follow-up, chosen from what the answer missed: the missed point with the most key terms the candidate did not
   say. If the question's own follow-up is about that point (they share a key term), ask it; otherwise point at the
   missed idea by its own words, without reading the point out. */
function ivProbe(q, cov, T){
  const miss = q.points.filter((pt, i)=> !cov[i]); if(!miss.length) return '';
  const left = pt=> ivKey(pt).filter(w=> !T.has(w));
  const pt = miss.slice().sort((a, b)=> left(b).length - left(a).length)[0];
  if(q.follow && ivKey(q.follow).some(w=> ivKey(pt).includes(w))) return q.follow;
  const words = String(pt).split(/[^A-Za-z0-9'-]+/).filter(w=> w.length > 3 && !IV_PROBE_SKIP.test(w) && tkTokens(w).length && !T.has(tkTokens(w)[0])).slice(0, 3).map(w=> w.toLowerCase());
  return words.length ? `One part I was listening for is missing. What would you add about ${words.length > 1 ? words.slice(0, -1).join(', ') + ' and ' + words[words.length - 1] : words[0]}?` : (q.follow || '');
}

/* ---------- the room ---------- */
function cxIvStart(){ lrWith(['mock', ...(IV_NEEDS[cx.ivSetup.kind] || [])], cxIvStartNow); }
function cxIvStartNow(){
  const S = cx.ivSetup, pick = ivChoose(S);
  if(!pick){ toast('Nothing matches those choices. Try another level or topic.'); return; }
  const L = {id:'iv' + Date.now().toString(36), v:2, kind:S.kind, mins:S.mins, level:S.kind==='coding' || S.kind==='system' ? pick.level : S.level, lang:S.lang, t0:Date.now(), msgs:[], code:'', runs:[], ev:{}};
  if(S.kind==='coding'){ L.ref = pick.id; L.title = pick.title; L.code = L.lang==='java' ? pick.start_java : pick.start_py; L.step = 'clarify'; L.ev.sawBefore = !!ivP(pick.id).saw; L.ev.solvedBefore = !!ivSolved(pick.id); }
  else if(S.kind==='system'){ L.ref = pick.id; L.title = 'Design ' + pick.title; L.step = 'req'; }
  else { L.ref = ''; L.qs = pick.qs; L.qi = 0; L.title = pick.title; L.step = 'q'; }
  L.msgs.push({r:'i', t:ivHello(L), at:Date.now()});
  cxIvSave(L); cx.ivChat = L;
  cxIvRedraw();
}
function cxIvSay(L, text){
  L.msgs.push({r:'c', t:text, at:Date.now(), s:cxIvElapsed(L), step:L.step});
  const reply = ivRespond(L, text);
  if(reply) L.msgs.push({r:'i', t:reply, at:Date.now()});
  cxIvSave(L); ivLogPaint(L); ivStepLabel(L);
}
function ivLogPaint(L){
  const log = $('#cx-log'); if(!log) return;
  log.innerHTML = L.msgs.map(m=> m.r==='c' ? `<div class="cx-m me"><div class="cx-b">${esc(m.t).replace(/\n/g, '<br>')}</div></div>`
    : `<div class="cx-m ai"><span class="cx-av" aria-hidden="true"><span class="sig"></span></span><div class="cx-b md">${cxMd(m.t)}</div></div>`).join('');
  cxWireMd(log); log.scrollTop = log.scrollHeight;
}
function ivStepLabel(L){ const el = $('#iv-step'); if(el) el.textContent = (IV_STEP_NAMES[L.kind] || {})[L.step] || ''; }
function cxRenderRoom(v, L){
  cx.ivChat = L;
  if(L.v!==2){ store.set(CX_LIVE, 'null'); cx.ivChat = null; return cxRenderInterview(v); }  /* an interview started by the old model-based room */
  const coding = L.kind==='coding', p = coding ? I150_BY[L.ref] : null, sdp = L.kind==='system' ? SD_PROBLEMS[L.ref] : null;
  const brief = coding ? `<p class="cx-lead">${esc(p.story)}</p><p class="cx-sig"><code>${esc(p.sig)}</code></p>${p.tests.slice(0, 2).map((t, i)=>{ const [a, w] = ivSplit(t); return `<div class="cx-ex"><span>Example ${i + 1}</span>${ivInputs(p, a)}<div class="ix-io-r out"><span>answer</span><code>${esc(ivJson(w))}</code></div></div>`; }).join('')}<ul class="cx-rules">${p.rules.map(r=> `<li>${esc(r)}</li>`).join('')}</ul>`
    : sdp ? `<p class="cx-lead">${esc(sdp.summary)}</p><p class="cx-mini">Ask clarifying questions before you design. Use the notes below as your whiteboard: what you write there counts too.</p>`
    : `<p class="cx-lead">${L.qs.length} questions, one at a time.</p><p class="cx-mini">Answer in your own words. Use the notes area for code you want to show.</p>`;
  v.innerHTML = `<div class="cx-iv">
    <div class="cx-ivbar"><b>${esc(L.title)}</b><span class="cx-ivk">${esc(CX_IV_KINDS.find(k=> k[0]===L.kind)[1])}${coding ? ' · ' + p.level + ' · ' + (L.lang==='java' ? 'Java' : 'Python') : ''} · <span id="iv-step"></span></span><span class="spacer"></span>
      <span class="cx-timer tnum" id="cx-timer" role="timer" aria-label="Time used"></span>
      <button type="button" class="btn sm" id="cx-quit">Leave without a scorecard</button><button type="button" class="btn-ink sm" id="cx-finish">Finish and get my scorecard</button></div>
    <div class="cx-ivgrid">
      <section class="cx-ivl" aria-label="${coding ? 'Problem and your code' : 'Brief and your notes'}">
        <div class="cx-brief">${brief}</div>
        <div class="cx-ed"><div class="cx-ed-h"><span>${coding ? (L.lang==='java' ? 'Your Java' : 'Your Python') : 'Your notes'}</span></div>
          <textarea id="cx-code" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="${coding ? 'Your code' : 'Your notes'}" placeholder="${coding ? '' : sdp ? 'Requirements, numbers, entities, APIs, components…' : 'Code or notes'}"></textarea>
          ${coding && L.lang==='py' ? `<div class="cx-ed-f"><button type="button" class="btn sm" id="cx-run">Run examples</button><button type="button" class="btn sm" id="cx-runall">Run all ${p.tests.length} tests</button><span class="cx-mini" id="cx-runout" aria-live="polite">${L.runs.length ? esc(cxRunLine(L.runs[L.runs.length - 1])) : 'Runs use the real tests, in your browser.'}</span></div>` : coding ? '<p class="cx-mini cx-ed-f">Java is not run in the browser here; the interviewer asks you to trace it instead.</p>' : ''}</div>
      </section>
      <section class="cx-room" aria-label="Interview conversation"><div class="cx-log" id="cx-log" aria-live="polite"></div>
        <form class="cx-comp" id="cx-comp"><div class="cx-in"><textarea id="cx-text" rows="1" placeholder="Answer the interviewer" aria-label="Your answer"></textarea><button type="submit" class="cx-send" id="cx-send" aria-label="Send">${CX_ICON.send}</button></div>
          <p class="cx-foot">${coding ? 'Say "hint" if you are stuck (it is counted), and "done" when your code is ready.' : 'One answer at a time. Your notes count as part of your answers.'}</p></form></section>
    </div></div>`;
  const ta = $('#cx-code'); ta.value = L.code || '';
  ta.oninput = ()=>{ L.code = ta.value; cxIvSave(L); };
  ta.onkeydown = e=>{ if(e.key==='Tab' && !e.shiftKey){ e.preventDefault(); ta.setRangeText('    ', ta.selectionStart, ta.selectionEnd, 'end'); ta.oninput(); } };
  const r1 = $('#cx-run'), r2 = $('#cx-runall'); if(r1) r1.onclick = ()=> cxIvRun(L, false); if(r2) r2.onclick = ()=> cxIvRun(L, true);
  $('#cx-quit').onclick = ()=>{ store.set(CX_LIVE, 'null'); cx.ivChat = null; toast('Interview closed. No scorecard was written.'); cxIvRedraw(); };
  $('#cx-finish').onclick = ()=> cxIvFinish(L);
  const form = $('#cx-comp'), box = $('#cx-text');
  const grow = ()=>{ box.style.height = 'auto'; box.style.height = Math.min(220, box.scrollHeight) + 'px'; };
  box.value = cx.draft || ''; grow();
  box.oninput = ()=>{ cx.draft = box.value; grow(); };
  box.onkeydown = e=>{ if(e.key==='Enter' && !e.shiftKey && !e.isComposing){ e.preventDefault(); form.requestSubmit(); } };
  form.onsubmit = e=>{ e.preventDefault(); const t = box.value.trim(); if(!t) return; cx.draft = ''; box.value = ''; grow(); cxIvSay(L, t); };
  ivLogPaint(L); ivStepLabel(L);
  const tick = ()=>{ const el = $('#cx-timer'); if(!el){ cxStopTimer(); return; } const s = cxIvElapsed(L); el.textContent = cxClock(s) + ' / ' + L.mins + ':00'; el.classList.toggle('over', s > L.mins*60); };
  tick(); cxTimerT = setInterval(tick, 1000);
}
const cxRunLine = r => r.fail ? 'Could not run: ' + r.fail : r.load ? 'Did not load: ' + r.load : r.limit!=null ? `Test ${r.limit + 1} was stopped after ${IV_LIMIT/1000} s` : `${r.passed} of ${r.total} ${r.all ? 'tests' : 'examples'} pass`;
async function cxIvRun(L, all){
  if(cx.running) return; const p = I150_BY[L.ref], tests = all ? p.tests : p.tests.slice(0, IV_EXAMPLES), out = $('#cx-runout');
  cx.running = true; ['#cx-run', '#cx-runall'].forEach(s=>{ const b = $(s); if(b) b.disabled = true; });
  if(out) out.textContent = ivJ.w ? 'Running…' : 'Starting Python in your browser (about 12 MB the first time)…';
  let r;
  try{ r = await ivJudge(p, L.code, tests); }catch(e){ r = {fail:e.message, results:[]}; }
  cx.running = false; ['#cx-run', '#cx-runall'].forEach(s=>{ const b = $(s); if(b) b.disabled = false; });
  const res = r.results || [], rec = {at:Date.now(), s:cxIvElapsed(L), all, code:L.code, total:tests.length, passed:res.filter(x=> x.ok).length, fail:r.fail, load:r.load, limit:r.limit,
    bad: res.filter(x=> !x.ok).slice(0, 2).map(x=> ({i:x.i, input:ivJson(ivSplit(p.tests[x.i])[0]), expect:x.expect, got:x.got, err:x.err}))};
  L.runs.push(rec);
  const o2 = $('#cx-runout'); if(o2) o2.textContent = cxRunLine(rec) + (rec.bad.length ? `. First failure: test ${rec.bad[0].i + 1}, expected ${rec.bad[0].expect}, ${rec.bad[0].err ? 'error ' + rec.bad[0].err : 'got ' + rec.bad[0].got}` : '');
  /* the interviewer reacts to real results, during the coding part */
  if(L.step==='code' || L.step==='approach'){
    const b = rec.bad[0];
    if(b && b.i!==L.ev.lastFlag){ L.ev.lastFlag = b.i; L.msgs.push({r:'i', t:`I see test ${b.i + 1} fails: input \`${b.input}\`, expected \`${b.expect}\`, ${b.err ? 'error `' + b.err + '`' : 'got `' + b.got + '`'}. Walk me through what your code does on that input.`, at:Date.now()}); }
    else if(all && rec.passed===rec.total && !rec.fail && !rec.load){ L.ev.doneOk = 1; L.step = 'edge'; L.msgs.push({r:'i', t:`All ${rec.total} tests pass. What edge cases did you think about, and how does your code handle them?`, at:Date.now()}); }
  }
  cxIvSave(L); ivLogPaint(L); ivStepLabel(L);
}

/* ---------- the scorecard, by rules, from the evidence ---------- */
const ivFrac = f => f >= .75 ? 4 : f >= .5 ? 3 : f >= .25 ? 2 : 1;
/* Readiness labels (owner decision for LR-FUNC-003): practice feedback, never a hiring decision. Reports saved before
   this change carry the old hire/no-hire words; they are shown with the label they correspond to. */
const CX_VERDICTS = ['Interview ready', 'Almost ready', 'Needs practice', 'Not ready yet', 'Not enough evidence'];
const CX_OLD_VERDICT = {'Strong hire':'Interview ready', 'Hire':'Interview ready', 'Lean hire':'Almost ready', 'Lean no hire':'Needs practice', 'No hire':'Not ready yet'};
const cxVerdictText = v => CX_OLD_VERDICT[v] || v;
const cxVerdictClass = v => { v = cxVerdictText(v); return v==='Interview ready' ? 'good' : v==='Almost ready' ? 'mid' : /evidence/i.test(v) ? 'none' : 'bad'; };
/* the label: the average of the scored dimensions, held down by how much of the technical content was right (K, 0..1).
   Clear explanations or many words cannot lift a wrong or empty interview. */
function ivReady(m, K){
  const byM = m >= 3.25 ? 0 : m >= 2.5 ? 1 : m >= 1.75 ? 2 : 3, byK = K >= .7 ? 0 : K >= .5 ? 1 : K >= .25 ? 2 : 3;
  return CX_VERDICTS[Math.max(byM, byK)];
}
/* coding and system interviews: a message is on topic when it uses at least three terms of the problem's own reference
   material that the interviewer did not just say */
function ivOnTopic(L, vocab){
  let prev = '', n = 0, on = 0;
  L.msgs.forEach(m=>{ if(m.r==='i'){ prev = m.t; return; } n++; const P = ivToks(prev); if(new Set(tkTokens(m.t).filter(w=> vocab.has(w) && !P.has(w))).size >= 3) on++; });
  return [on, n];
}
function ivScore(L){
  const E = L.ev, said = L.msgs.filter(m=> m.r==='c'), D = [], S = [], I = [], next = [];
  const dim = (name, score, evidence)=> D.push({name, score, evidence});
  let K = 0;
  /* Relevance and clarity: how many answers were about what was asked. Length is not scored. */
  const comm = (on, n, extra)=> dim('Relevance and clarity', !n ? 0 : ivFrac(on / n) - (extra && extra.ramble ? 1 : 0) || 1,
    !n ? 'You did not answer.' : `${on} of ${n} answers ${n === 1 ? 'was' : 'were'} about what was asked${extra && extra.ramble ? '; your relevant answers used many words for each key point, so the point got lost' : ''}. Length is not scored: a short answer that makes the key points scores as well as a long one.`);
  if(L.kind==='coding'){
    const p = I150_BY[L.ref], last = L.runs.filter(r=> r.all).slice(-1)[0] || L.runs.slice(-1)[0], want = ivBigO(p.time)[0], wantS = ivBigO(p.space)[0];
    dim('Problem understanding', !said.length ? 0 : E.asked && E.restated ? 4 : E.asked ? 3 : E.restated ? 2 : 1,
      `${E.restated ? 'You restated the problem in your own words' : 'You did not restate the problem'}${E.asked ? ` and asked ${E.asked} clarifying question${E.asked > 1 ? 's' : ''}` : ' and asked no clarifying questions'}.`);
    const ap = {first:[4, `You proposed an approach at ${(E.statedT || '').replace(/^o/, 'O')}, the optimal complexity for this problem, first time.`], after:[3, `Your first idea was ${(E.firstT || '').replace(/^o/, 'O')}; after a nudge you reached ${(E.statedT || '').replace(/^o/, 'O')}, the optimal one.`],
      suboptimal:[2, `You went with ${(E.statedT || '').replace(/^o/, 'O')}; this problem can be solved in ${p.time}.`], unstated:[1, 'You described an approach but did not give its complexity.']}[E.approach] || [0, 'The interview ended before an approach was discussed.'];
    if(E.hints && ap[0] > 1){ ap[0] = Math.max(1, ap[0] - Math.min(2, E.hints)); ap[1] += ` You used ${E.hints} hint${E.hints > 1 ? 's' : ''}.`; }
    dim('Approach and algorithm', ap[0], ap[1]);
    if(L.lang==='java') dim('Code correctness', 0, 'Java is not run in the browser here, so correctness could not be checked.');
    else dim('Code correctness', !last ? 0 : last.passed===last.total && last.all ? 4 : ivFrac(last.passed / last.total) - (last.all ? 0 : 1) || 1,
      last ? `Your last run: ${cxRunLine(last)}${last.all ? '' : ' (examples only)'}. ${L.runs.length} run${L.runs.length > 1 ? 's' : ''} in total.` : 'You did not run your code.');
    const tOk = ivSame(E.finalT, want), sOk = ivSame(E.finalS, wantS);
    dim('Complexity analysis', !E.finalT && !E.statedT ? 0 : tOk && sOk ? 4 : tOk ? 3 : E.finalT ? 1 : 2,
      E.finalT ? `You said ${E.finalT.replace(/^o/, 'O')} time${E.finalS ? ' and ' + E.finalS.replace(/^o/, 'O') + ' space' : ''}; for this problem it is ${p.time} time and ${p.space} space.` : `You did not state the final complexity. For this problem it is ${p.time} time and ${p.space} space.`);
    const ec = E.edgeCov ? E.edgeCov[0] / Math.max(1, E.edgeCov[1]) : 0;
    dim('Testing and edge cases', !E.edgeText && !L.runs.length ? 0 : Math.min(4, (L.runs.some(r=> r.all) ? 1 : 0) + (E.doneOk ? 1 : 0) + (ec >= .5 ? 2 : ec > 0 ? 1 : 0)) || 1,
      `${L.runs.some(r=> r.all) ? 'You ran the full test set' : 'You never ran the full test set'}${E.edgeCov ? `; your edge-case answer and code touched ${E.edgeCov[0]} of the ${E.edgeCov[1]} known pitfalls` : ''}.`);
    comm(...ivOnTopic(L, new Set(tkTokens(JSON.stringify(p)))));
    const sc = n => (D.find(d=> d.name===n) || {}).score || 0;
    K = (sc('Approach and algorithm') + (L.lang==='java' ? sc('Complexity analysis') : sc('Code correctness'))) / 8;
    if(E.approach==='first') S.push('You found the optimal approach before coding.');
    if(last && last.all && last.passed===last.total) S.push('Your code passed every test.');
    if(E.asked) S.push('You asked clarifying questions before solving.');
    if(E.approach!=='first') I.push(`Practise spotting the ${p.pattern} pattern: say the brute force, then name the repeated work to remove.`);
    if(!tOk) I.push('State time and space complexity of your final code in Big-O, and say where each comes from.');
    if(!(last && last.all && last.passed===last.total)) I.push('Run the full tests and fix the failing case before you say you are done.');
    if(!E.asked) I.push('Ask one or two questions about input size and edge cases before you start.');
    if(p.lesson) next.push({kind:'dsa', ref:p.lesson, why:`The ${p.pattern} idea behind this problem, step by step.`});
    I150.filter(x=> x.pattern===p.pattern && x.id!==p.id && !ivSolved(x.id) && (typeof lrCanSee!=='function' || lrCanSee('i150', x.id))).slice(0, 2).forEach(x=> next.push({kind:'i150', ref:x.id, why:`Same pattern, ${x.level.toLowerCase()}.`}));
  } else if(L.kind==='system'){
    const p = SD_PROBLEMS[L.ref], w = p.walk || {}, rq = w.req || {}, notes = L.code || '';
    const cov = (text, pts)=>{ const all = text + ' ' + notes, T = ivToks(all); const hit = pts.filter(x=> ivCovers(T, x, all)); return [hit.length, pts.length, pts.filter(x=> !ivCovers(T, x, all))]; };
    const reqPts = (rq.functional || []).concat(rq.nonfunctional || []), [rh, rn, rmiss] = cov(E.reqText || '', reqPts);
    dim('Requirements and scope', !E.reqText && !notes ? 0 : Math.min(4, ivFrac(rn ? rh / rn : 0) + (E.asked ? 0 : -1)) || 1, `Your requirements covered ${rh} of ${rn} that this design needs${E.asked ? `, and you asked ${E.asked} clarifying question${E.asked > 1 ? 's' : ''}` : '; you asked no clarifying questions'}.${rmiss[0] ? ' Missing, for example: ' + rmiss[0] : ''}`);
    const nums = ((E.estText || '') + ' ' + notes).match(/\d[\d,.]*\s*(k|m|b|million|billion|thousand|gb|tb|mb|kb|ms|qps|rps|\/s|a second|per second|%)/gi) || [];
    dim('Estimates and constraints', !E.estText ? 0 : nums.length >= 4 ? 4 : nums.length >= 2 ? 3 : nums.length ? 2 : 1, `You gave ${nums.length} number${nums.length === 1 ? '' : 's'} with units${nums.length ? ' (' + nums.slice(0, 3).join(', ') + ')' : ''}. Strong answers size requests a second, storage and the read/write ratio.`);
    const nodes = (p.node || []).filter(n=> n.kind!=='client').map(n=> n.label + ' ' + (n.kind || '')), [hh, hn, hmiss] = cov(E.hldText || '', nodes);
    dim('High-level design', !E.hldText && !notes ? 0 : ivFrac(hn ? hh / hn : 0), `Your design named ${hh} of the ${hn} main components of a strong design.${hmiss[0] ? ' Not mentioned: ' + hmiss.slice(0, 2).map(x=> x.replace(/\s\S+$/, '')).join(', ') + '.' : ''}`);
    const ents = (w.entities || []).map(e=> e.name + ' ' + (e.field || []).map(f=> f.name.replace(/_/g, ' ')).join(' ')), [eh, en] = cov(E.dataText || '', ents);
    const api = /\b(get|post|put|delete|patch)\b|\/[a-z{]/i.test((E.dataText || '') + notes);
    dim('Data model and APIs', !E.dataText ? 0 : Math.min(4, ivFrac(en ? eh / en : 0) + (api ? 1 : 0)), `You described ${eh} of ${en} core entities${api ? ' and sketched API endpoints' : ' but no API endpoints'}.`);
    const G = {Strong:4, Good:3, Weak:1}, dd = E.deep || [], dg = dd.map(d=> G[d.grade] || (d.words >= 20 ? 2 : 1));
    let ds = dg.length ? dg.reduce((a, b)=> a + b, 0) / dg.length : 0; const tr = E.trade;
    if(tr) ds = (ds * dg.length + (tr.chose==='pick' ? (tr.why ? 4 : 3) : tr.chose==='over' ? 2 : 1)) / (dg.length + 1);
    dim('Deep dives and trade-offs', !dd.length && !tr ? 0 : Math.max(1, Math.round(ds)), dd.map(d=> `"${d.q}": ${d.option ? `your answer matched "${d.option}" (${d.grade.toLowerCase()})` : 'your answer did not match a known approach'}.`).join(' ') + (tr ? ` On ${tr.choice.toLowerCase()} you ${tr.chose==='pick' ? 'chose ' + tr.pick + ', the usual pick' : tr.chose==='over' ? 'chose ' + tr.over + '; most designs pick ' + tr.pick : 'did not name a clear choice'}${tr.why ? ', with a reason' : ''}.` : ''));
    const C = E.concept, cq = C && IQ_BY[C.id];
    if(cq){ const n0 = C.cov.filter(Boolean).length, n1 = C.cov2 ? C.cov2.filter(Boolean).length : n0, np = cq.points.length, miss = cq.points.filter((x, i)=> !(C.cov2 || C.cov)[i]);
      dim('Concept knowledge', ivFrac(C.trap ? 0 : n1 / Math.max(1, np)), `On "${cq.q}" you covered ${n0} of ${np} key points${C.cov2 ? `, and ${n1} after the follow-up` : ''}.${C.trap ? ' Your answer repeated a common mistake, so this question earns no credit.' : C.list ? ' Your answer listed terms without saying anything about them, so it earns no credit.' : ''}${miss[0] ? ' Missing, for example: ' + miss[0] : ''}`);
      if(n1 / np >= .6) S.push('Your concept answer covered most of its key points.'); else I.push('Review the concept question\'s key points: answer what it is, why it matters and its cost.');
      next.push({kind:'iq', ref:cq.id, why:'The concept question from this interview, with a strong answer.'}); }
    else if(L.step==='concept') dim('Concept knowledge', 0, 'You did not answer the concept question.');
    comm(...ivOnTopic(L, new Set(tkTokens(JSON.stringify(p)))));
    const sc = n => (D.find(d=> d.name===n) || {}).score || 0;
    K = (sc('Requirements and scope') + sc('High-level design') + sc('Deep dives and trade-offs')) / 12;
    if(rh / Math.max(1, rn) >= .5) S.push('Your requirements covered most of what the design needs.');
    if(nums.length >= 2) S.push('You put numbers on the load.');
    if(dg.some(g=> g >= 3)) S.push('Your deep-dive answer matched a good approach.');
    if(!E.asked) I.push('Open with two or three clarifying questions before writing requirements.');
    if(nums.length < 2) I.push('Estimate requests a second, storage and the read/write ratio, with units.');
    if(hh / Math.max(1, hn) < .5) I.push('Name each component and trace one request through it.');
    if(dg.some(g=> g < 3)) I.push('In deep dives, name the option you pick and the trade-off it costs.');
    next.push({kind:'sd', ref:p.id, why:'The full walkthrough of this design, with the simulator.'});
    ivSdConcepts(p.id).slice(0, 2).forEach(c=> next.push({kind:'sd', ref:c, why:'A concept this design leans on.'}));
  } else {
    const qs = L.qs.map(id=> IQ_BY[id]), A = E.ans || {}, done = qs.filter(q=> A[q.id]);
    const frac = qs2 => { const xs = qs2.filter(q=> A[q.id]); return xs.length ? xs.reduce((a, q)=> a + ivAnsFrac(q, A[q.id]), 0) / xs.length : null; };
    const all = frac(qs), code = frac(qs.filter(q=> q.code)), oop = frac(qs.filter(q=> /oop|object|class|interface|inherit|polymorph|design/i.test(q.area + ' ' + q.q)));
    const fol = done.filter(q=> A[q.id].f), gain = fol.length ? fol.reduce((a, q)=> a + (A[q.id].cov2.filter(Boolean).length - A[q.id].cov.filter(Boolean).length), 0) / fol.length : null;
    const pts = done.reduce((a, q)=> a + (A[q.id].cov2 || A[q.id].cov).filter(Boolean).length, 0), ptn = done.reduce((a, q)=> a + q.points.length, 0);
    const rel = done.filter(q=> A[q.id].rel || A[q.id].rel2), traps = done.filter(q=> A[q.id].trap);
    const wpp = rel.length ? rel.reduce((a, q)=> a + (A[q.id].words + (A[q.id].fw || 0)) / Math.max(1, (A[q.id].cov2 || A[q.id].cov).filter(Boolean).length), 0) / rel.length : 0;
    K = all || 0;
    dim('Language knowledge', all==null ? 0 : ivFrac(all), `You answered ${done.length} of ${qs.length} questions and covered ${pts} of their ${ptn} key points.${traps.length ? ` ${traps.length} answer${traps.length > 1 ? 's' : ''} repeated a common mistake, so ${traps.length > 1 ? 'they earn' : 'it earns'} no credit.` : ''}`);
    if(L.kind==='java') dim('Object-oriented design', oop==null ? 0 : ivFrac(oop), oop==null ? 'No object-oriented question came up in this interview.' : `On the object-oriented questions you covered ${Math.round(oop * 100)}% of the key points.`);
    dim('Depth of understanding', gain==null ? (all==null ? 0 : all >= .75 ? 4 : all >= .5 ? 2 : 1) : gain >= 1.5 ? 4 : gain >= 1 ? 3 : gain > 0 ? 2 : 1, gain==null ? (all==null ? 'No answers to judge.' : all >= .75 ? 'Your answers covered the points without needing follow-ups.' : 'Your answers missed key points and there was no follow-up to add them.') : `${fol.length} follow-up question${fol.length > 1 ? 's' : ''}; your follow-up answers added about ${Math.max(0, Math.round(gain * 10) / 10)} key point${Math.round(gain)===1 ? '' : 's'} each.`);
    if(L.kind==='python') dim('Code reading and writing', code==null ? 0 : ivFrac(code), code==null ? 'No code question came up in this interview.' : `On the questions with code you covered ${Math.round(code * 100)}% of the key points.`);
    comm(rel.length, done.length, {ramble: wpp > 60});
    const trapLine = q => A[q.id].trap ? ` Your answer sounded like a common mistake: ${q.trap.charAt(0).toLowerCase() + q.trap.slice(1)}` : A[q.id].list ? ' You listed terms without saying anything about them; say what each one does and why.' : (A[q.id].contra || []).length ? ` You said the opposite of: ${A[q.id].contra[0].toLowerCase()}.` : '';
    done.slice().sort((x, y)=> !!A[y.id].trap - !!A[x.id].trap).forEach(q=>{ const a = A[q.id], miss = q.points.filter((_, i)=> !(a.cov2 || a.cov)[i]); if(!miss.length && !a.trap) S.push(`"${q.q}": every key point covered.`); else I.push(`"${q.q}":${trapLine(q)}${miss.length ? `${a.trap ? ' Say instead' : ' Also say'}: ${miss.slice(0, 2).map(x=> x.toLowerCase()).join('; ')}.` : ''}`); });
    if(!S.length && rel.length) S.push(`${rel.length} of your answers were about what was asked.`);
    done.filter(q=> (A[q.id].cov2 || A[q.id].cov).some(c=> !c)).forEach(q=> (q.see || []).slice(0, 1).forEach(s=>{ const i = s.indexOf('/'); next.push({kind:s.slice(0, i), ref:s.slice(i + 1), why:'For: ' + q.q}); }));
  }
  const ev = D.filter(d=> d.score > 0), m = ev.length ? ev.reduce((a, d)=> a + d.score, 0) / ev.length : 0;
  const thin = L.kind==='python' || L.kind==='java' ? Object.keys(E.ans || {}).length < Math.ceil(L.qs.length / 2) : ev.length < Math.ceil(D.length / 2);
  const verdict = thin ? 'Not enough evidence' : ivReady(m, K);
  const seen = new Set(), N = next.filter(n=>{ const k = n.kind + '/' + n.ref; if(seen.has(k) || !cxRef(n.kind, n.ref)) return false; seen.add(k); return true; }).slice(0, 5);
  const lc = n => n.replace(/\b([A-Z])([a-z])/g, (m, a, b)=> a.toLowerCase() + b);
  const summary = `${D.filter(d=> d.score >= 3).map(d=> lc(d.name)).join(', ') || 'No area'} ${D.filter(d=> d.score >= 3).length > 1 ? 'were' : 'was'} at a good level; ${D.filter(d=> d.score && d.score < 3).map(d=> lc(d.name)).join(', ') || 'nothing'} need${D.filter(d=> d.score && d.score < 3).length > 1 ? '' : 's'} work.`;
  return {verdict, dims:D, strengths:S.slice(0, 4), improve:I.slice(0, 4), next:N, summary: summary.charAt(0).toUpperCase() + summary.slice(1)};
}
function cxIvFinish(L){
  const said = L.msgs.filter(m=> m.r==='c').length;
  if(!said){ store.set(CX_LIVE, 'null'); cx.ivChat = null; toast('You had not answered yet, so there is nothing to score.'); cxIvRedraw(); return; }
  cxStopTimer();
  const secs = Math.min(cxIvElapsed(L), L.mins*60*2), R = ivScore(L), last = L.runs.filter(r=> r.all).slice(-1)[0] || L.runs.slice(-1)[0];
  const rec = Object.assign({id:L.id, at:Date.now(), kind:L.kind, ref:L.ref, title:L.title, level:L.level, lang:L.lang, mins:L.mins, secs, method:'rules',
    concept:L.ev && L.ev.concept ? {id:L.ev.concept.id} : null,
    help:L.kind==='coding' ? {hints:L.ev.hints || 0, sawSolution:!!L.ev.sawBefore, solvedBefore:!!L.ev.solvedBefore} : null,
    runs:last ? {passed:last.passed, total:last.total, all:last.all} : null, transcript:L.msgs.map(m=> ({r:m.r, t:m.t}))}, R);
  const log = cxLogs(CX_IVS); log.push(rec); store.set(CX_IVS, JSON.stringify(log.slice(-30)));
  if(typeof Auth!=='undefined' && Auth.save) Auth.save();
  store.set(CX_LIVE, 'null'); cx.ivChat = null; cx.report = rec;
  cxIvRedraw();
}

lrBundleDone("mock");
