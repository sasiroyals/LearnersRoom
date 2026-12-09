/* 30-coach.js: shared pieces of what used to be the AI Coach: the mock interview setup and scorecard (the room itself
   is 31-interviewer.js, drawn on the Interview page), small Markdown for Tony and the interviewer, references to site
   content, and adding tasks to My Plan. No language model is used anywhere on the site. */

const CX_IVS = 'lr.coach.iv', CX_LIVE = 'lr.cx.live';
const cxJ = (k, d)=>{ try{ const v = JSON.parse(store.get(k) || 'null'); return v==null ? d : v; }catch(e){ return d; } };
const cx = { busy:false, ctl:null, draft:'', ivSetup:{kind:'coding', level:'Medium', topic:'all', lang:'py', mins:30, sd:'', track:''}, report:null };

/* ---------- what the coach knows: the site's content and the learner's real progress ---------- */
function cxRef(kind, id){
  if(kind==='i150' && I150_BY[id]) return {t:I150_BY[id].title, go: ()=> ivOpen(id)};
  if(kind==='dsa' && DS_LES[id]) return {t:DS_LES[id].title, go: ()=> dsOpen(id)};
  if(kind==='sd' && id==='evolution') return {t:'From one server to millions of users', go: ()=>{ setMode('design'); sd.view = 'evo'; renderDesign(); }};
  if(kind==='sd' && (SD_CONCEPTS[id] || SD_PROBLEMS[id])) return {t:(SD_CONCEPTS[id] || SD_PROBLEMS[id]).title, go: ()=>{ setMode('design'); sdOpen(id); }};
  if(kind==='lesson'){ const f = coFind(id); if(f) return {t:f.l.name || f.l.title, go: ()=>{ if(lang!==f.lg) setLang(f.lg); coOpen(id); }}; }
  if(kind==='problem' && PROB_BY_ID[id]) return {t:PROB_BY_ID[id].title, go: ()=> openProblem(id)};
  if(kind==='build' && CH_BY[id]) return {t:CH_BY[id].title, go: ()=> chOpen(id)};
  if(kind==='sql' && typeof SQL_CONCEPTS!=='undefined' && SQL_CONCEPTS[id]) return {t:SQL_CONCEPTS[id].title, go: ()=> sqGo('learn', id)};
  if(kind==='sqlp' && typeof SQL_PROBLEMS!=='undefined'){ const p = SQL_PROBLEMS.find(x=> x.id===id); if(p) return {t:p.title, go: ()=>{ sqlPracticeOpen(id); sqGo('practice'); }}; }
  if(kind==='nosql' && typeof NQ_LES!=='undefined' && NQ_LES[id]) return {t:NQ_LES[id].title, go: ()=> nqOpen(id)};
  if(kind==='nqp' && typeof nqpById==='function' && nqpById(id)) return {t:nqpById(id).title, go: ()=> nqOpenProblem(id)};
  if(kind==='llm' && typeof LM_LES!=='undefined' && LM_LES[id]) return {t:LM_LES[id].title, go: ()=> lmOpen(id)};
  if(kind==='ml' && typeof ML_LES!=='undefined' && ML_LES[id]) return {t:ML_LES[id].title, go: ()=> mlOpen(id)};
  if(kind==='mlx' && typeof MLD!=='undefined'){ const c = [...(MLD.challenges || []), ...(MLD.code || [])].find(x=> x.id===id); if(c) return {t:c.title, go: ()=> mlChOpen(id)}; }
  if(kind==='iq' || kind==='track') return tkOpen(kind + '/' + id);  /* interview questions and catalog modules (33-tony-kb.js) */
  return null;
}
const cxLogs = k => cxJ(k, []);
/* ---------- small, safe Markdown for replies: escape first, then a few constructs ---------- */
function cxInline(t){
  return esc(t)
    .replace(/`([^`\n]+)`/g, (m, c)=> `<code>${c}</code>`)
    .replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>')
    .replace(/(^|[\s(])\*([^*\n]+)\*(?=[\s).,;:!?]|$)/g, '$1<i>$2</i>')
    .replace(/\[([^\]\n]+)\]\(lr:([a-z0-9]+)\/([^)\s]+)\)/g, (m, label, k, id)=>{ const r = cxRef(k, id); return r ? `<button type="button" class="cx-ref" data-ref="${esc(k)}/${esc(id)}">${label}<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>` : label; })
    .replace(/\[([^\]\n]+)\]\((https:\/\/[^)\s"]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
}
function cxMd(src){
  const lines = String(src).replace(/\r/g, '').split('\n'), out = [];
  let i = 0;
  while(i < lines.length){
    const l = lines[i];
    const fence = l.match(/^\s*```\s*([\w+#-]*)/);
    if(fence){
      const lg = /^(py|python)$/i.test(fence[1]) ? 'py' : /^java$/i.test(fence[1]) ? 'java' : '', body = [];
      i++; while(i < lines.length && !/^\s*```/.test(lines[i])) body.push(lines[i++]); i++;
      out.push(`<div class="cx-code"><div class="cx-code-h"><span>${esc(fence[1] || 'code')}</span><button type="button" class="cx-copy">Copy</button></div><pre>${body.map(t=> lg ? dsHl(t, lg) : esc(t)).join('\n')}</pre></div>`);
      continue;
    }
    if(/^\s*$/.test(l)){ i++; continue; }
    const h = l.match(/^(#{1,4})\s+(.*)$/);
    if(h){ out.push(`<h4>${cxInline(h[2])}</h4>`); i++; continue; }
    if(/^\s*([-*]|\d+[.)])\s+/.test(l)){
      const ordered = /^\s*\d/.test(l), items = [];
      while(i < lines.length && /^\s*([-*]|\d+[.)])\s+/.test(lines[i])){ let it = lines[i].replace(/^\s*([-*]|\d+[.)])\s+/, ''); i++; while(i < lines.length && /^\s{2,}\S/.test(lines[i]) && !/^\s*([-*]|\d+[.)])\s+/.test(lines[i])) it += ' ' + lines[i++].trim(); items.push(`<li>${cxInline(it)}</li>`); }
      out.push(ordered ? `<ol>${items.join('')}</ol>` : `<ul>${items.join('')}</ul>`); continue;
    }
    if(/^\s*\|.*\|\s*$/.test(l) && i + 1 < lines.length && /^\s*\|[\s:|-]+\|\s*$/.test(lines[i + 1])){
      const row = s=> s.trim().replace(/^\||\|$/g, '').split('|').map(c=> c.trim());
      const head = row(l); i += 2; const rows = [];
      while(i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) rows.push(row(lines[i++]));
      out.push(`<div class="cx-tbl"><table><thead><tr>${head.map(c=> `<th>${cxInline(c)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=> `<tr>${r.map(c=> `<td>${cxInline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`); continue;
    }
    if(/^>\s?/.test(l)){ const q = []; while(i < lines.length && /^>\s?/.test(lines[i])) q.push(lines[i++].replace(/^>\s?/, '')); out.push(`<blockquote>${cxInline(q.join(' '))}</blockquote>`); continue; }
    const para = [l]; i++;
    while(i < lines.length && !/^\s*$/.test(lines[i]) && !/^\s*(```|#{1,4}\s|[-*]\s|\d+[.)]\s|>|\|)/.test(lines[i])) para.push(lines[i++]);
    out.push(`<p>${cxInline(para.join('\n')).replace(/\n/g, '<br>')}</p>`);
  }
  return out.join('');
}
function cxWireMd(el){
  el.querySelectorAll('.cx-ref').forEach(b=> b.onclick = ()=>{ const [k, ...rest] = b.dataset.ref.split('/'), r = cxRef(k, rest.join('/')); if(r) r.go(); });
  el.querySelectorAll('.cx-copy').forEach(b=> b.onclick = ()=>{ const t = b.closest('.cx-code').querySelector('pre').textContent;
    const done = ()=>{ b.textContent = 'Copied'; setTimeout(()=>{ b.textContent = 'Copy'; }, 1500); };
    if(navigator.clipboard) navigator.clipboard.writeText(t).then(done, ()=>{ b.textContent = 'Select and copy'; }); });
}

/* ---------- the page ---------- */
const CX_ICON = {
  send:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
  stop:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="1.5"/></svg>',
  plus:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  gear:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  x:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  back:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>',
  clock:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 8v4l2.5 2.5"/></svg>',
};
/* the mock interview is drawn on the Interview page; redraw it there */
function cxIvRedraw(){ if(mode==='interview') renderInterview(); }
function cxAskAbout(id){ tnAskAbout('i150', id); }

/* ---------- the learner's architecture from the playground, for the coach ---------- */
/* the design on the canvas when that challenge is open (not during a timed interview), else the saved guided design;
   its results are the last run when the design has not changed since, else a fresh run of the same tests */
function cxDesignEval(id){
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
function cxDesignText(id){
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
function cxAskDesign(id){ tnAskAbout('build', id); }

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
    + grp('Topic', 'topic', [['all', 'Any topic'], ...I150_TOPICS.map(t=> [t.id, t.title])], 'chips');
  if(S.kind==='system') return grp('Level', 'level', [['any', 'Any'], ...lv]) + mins
    + grp('Problem', 'sd', [['', 'Pick one for me'], ...Object.values(SD_PROBLEMS).filter(p=> S.level==='any' || p.level===S.level).map(p=> [p.id, p.title])], 'chips');
  const lg = S.kind==='python' ? 'py' : 'java';
  return grp('Level', 'level', [['Easy', 'Junior'], ['Medium', 'Mid-level'], ['Hard', 'Senior']]) + mins
    + grp('Topic', 'track', [['', 'Any topic'], ...[...new Set(((IQ_DATA.find(T=> T.key===lg) || {}).q || []).map(q=> q.area))].map(a=> [a, a])], 'chips');
}
const cxIvLive = ()=>{ const s = cxJ(CX_LIVE, null); if(!s) return null; return cx.ivChat && cx.ivChat.id===s.id ? cx.ivChat : s; };
function cxIvSave(L){ store.set(CX_LIVE, JSON.stringify(L)); }
const cxClock = s => Math.floor(s/60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
const cxIvElapsed = L => Math.floor((Date.now() - L.t0)/1000);
let cxTimerT = 0;
function cxStopTimer(){ clearInterval(cxTimerT); cxTimerT = 0; }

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
      <div class="cx-acts"><button type="button" class="btn sm" id="cx-toplan">${PL ? 'Add these to My Plan' : 'Set up My Plan to schedule these'}</button></div></section>` : ''}
    <details class="cx-tr"><summary>Read the transcript</summary>${R.transcript.map(m=> `<p class="${m.r==='c' ? 'me' : ''}"><b>${m.r==='c' ? 'You' : 'Interviewer'}</b>${esc(m.t)}</p>`).join('')}</details>
    <p class="cx-mini">${R.method==='rules' ? `Scored by fixed rules from your answers${R.kind==='coding' && R.lang==='py' ? ', your real test runs' : ''}${R.kind==='system' ? ', your notes' : ''} and the site's own reference material. Key ideas are matched by their terms, so an idea you put in very different words can be missed: read the evidence line under each score.` : 'Written by Claude in an earlier version of this page.'} It is practice feedback, not a hiring decision.</p>
    <div class="cx-acts"><button type="button" class="btn-ink" id="cx-another">Another interview</button></div>
  </article></div>`;
  cxWireMd(v);
  $('#cx-rback').onclick = ()=>{ cx.report = null; cxIvRedraw(); };
  $('#cx-another').onclick = ()=>{ cx.report = null; cxIvRedraw(); };
  const tp = $('#cx-toplan'); if(tp) tp.onclick = ()=>{ if(!PL){ plS.draft = plDraft(); plS.step = 0; plS.view = 'setup'; setMode('plan'); return; } const n = cxAddToPlan(R.next.map(x=> ({kind:x.kind, ref:x.ref, why:x.why})), 'Coach: after your ' + R.title + ' interview'); toast(n ? `Added ${n} task${n > 1 ? 's' : ''} to the start of My Plan.` : 'Those are already in My Plan, now at the front.'); tp.disabled = true; tp.textContent = 'In My Plan'; };
}

/* ---------- Study plan ---------- */
const CX_TMIN = {lesson:15, dsa:20, i150:30, sd:35, problem:25};
function cxTaskOf(x){
  const r = cxRef(x.kind, x.ref); if(!r) return null;
  if(x.kind==='build') return {kind:'build', ref:x.ref, title:r.t, sub:'Build challenge · ' + chLevelName(CH_BY[x.ref].level), mins:CH_BY[x.ref].minutes};
  const mins = x.kind==='i150' ? ({Easy:20, Medium:30, Hard:45})[I150_BY[x.ref].level] : x.kind==='problem' ? ({Easy:20, Medium:30, Hard:45})[PROB_BY_ID[x.ref].level] || 25 : x.kind==='sd' && SD_PROBLEMS[x.ref] ? 45 : CX_TMIN[x.kind];
  const sub = x.kind==='i150' ? 'Important 150 · ' + I150_BY[x.ref].level : x.kind==='dsa' ? 'DSA lesson' : x.kind==='sd' ? (SD_PROBLEMS[x.ref] ? 'System design problem' : 'System design concept') : x.kind==='problem' ? 'Problem · ' + PROB_BY_ID[x.ref].level : (coFind(x.ref).lg==='py' ? 'Python' : 'Java') + ' · ' + coFind(x.ref).c.title;
  return {kind:x.kind, ref:x.ref, title:r.t, sub, mins};
}
/* put the tasks at the front of My Plan, in order, and lay the plan out again from today */
function cxAddToPlan(items, why){
  if(!PL) return 0;
  let first = Math.min(0, ...PL.tasks.map(t=> t.ord)) - items.length - 1, added = 0;
  items.forEach(x=>{
    const t = cxTaskOf(x); if(!t) return;
    const have = PL.tasks.find(o=> !o.done && o.kind===t.kind && o.ref===t.ref);
    if(have){ have.ord = first++; have.pin = false; return; }
    if(PL.tasks.some(o=> o.done && o.kind===t.kind && o.ref===t.ref) && t.kind!=='i150') return;
    PL.tasks.push(Object.assign(t, {id:plId(), ord:first++, done:0, coach:why || 1})); added++;
  });
  plLayout(PL, pd.today()); plSave();
  return added;
}
/* ---------- "Ask the Coach" on Important 150 problem pages (not during a timed test) ---------- */
{
  const draw = ivRenderProblem;
  ivRenderProblem = function(){
    draw.apply(this, arguments);
    const p = I150_BY[iv.id], bar = document.querySelector('#dsa .ix-page .lr-subbar');
    if(!p || !bar || (ivTest() && ivTest().ids.includes(p.id))) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'lr-pn-b cx-askbtn'; b.id = 'cx-ask-p';
    b.innerHTML = '<span class="sig" aria-hidden="true"></span><span>Ask Tony</span>'; b.title = 'Ask Tony about this problem, with your code and its test runs';
    b.onclick = ()=> cxAskAbout(p.id);
    const pn = bar.querySelector('.lr-pn'); if(pn) bar.insertBefore(b, pn); else bar.appendChild(b);
  };
}

/* the old address of the Coach opens Tony; #/coach/interview still opens the mock interview */
PAGES.coach = {
  el:'#coach',
  render(){ setTimeout(()=>{ if(mode==='coach'){ tn.view = 'chat'; setMode('tony'); history.replaceState(null, '', routeNow()); } }); },
  open(rest){ if(rest==='interview'){ setMode('interview'); history.replaceState(null, '', routeNow()); } },
};
window.LR_COACH = { state: cx, md: cxMd, ref: cxRef, conceptsOf: pid=> ivSdConcepts(pid), probe: (id, text)=>{ const q = IQ_BY[id], T = ivToks(text); return ivProbe(q, q.points.map(pt=> ivCovers(T, pt, text)), T); }, addToPlan: cxAddToPlan, planCounts: t=> plReallyDone(t), score: L=> ivScore(L), bigO: ivBigO, sdReq: id=> ((SD_PROBLEMS[id] || {}).walk || {}).req || null, covers: (text, point)=> ivCovers(ivToks(text), point, text), judge: (id, text, asked)=> ivJudgeAns(IQ_BY[id], text, asked), rule: (text, rules)=> ivRule(text, rules) };
