/* 30-coach.js: the AI Engineering Coach at #/coach.
   Three rooms, one coach:
     Ask              a tutor for DSA, Python, Java and System Design that knows the learner's real progress and
                      the site's own lessons and problems, and can open them. "Ask the Coach" on an Important 150
                      problem brings the problem, the learner's code and their last real test results along.
     Mock interview   a live interviewer (coding from the Important 150, system design from the site's problems, or a
                      Python or Java deep dive). Coding answers in Python run against the problem's real tests in the
                      browser. At the end the coach writes a scorecard from the transcript, kept in lr.coach.iv.
     Study plan       the coach reads progress and My Plan and proposes the next week of real site content; the
                      learner can add it to My Plan, where it persists like any other task.
   Every reply comes from a real call to Claude through the official Anthropic SDK (assets/vendor, loaded only when the
   Coach is used). The learner brings their own API key, stored only in this browser (lr.ai.key, never synced), or the
   site owner can switch on a proxy (src/config/coach.json, tools/coach-proxy). Without either, the Coach says so and
   offers the settings: it never invents an answer. */

const COACH_PROXY = /*@COACH@*/null;
const CX_SDK = 'assets/vendor/anthropic-sdk-1.17.0.mjs';
const CX_MODELS = [
  ['claude-opus-5-5', 'Claude Opus 5.5', 'The strongest teacher and interviewer. The default.'],
  ['claude-sonnet-5-5', 'Claude Sonnet 5.5', 'Quicker replies at about half the price.'],
  ['claude-haiku-5-5', 'Claude Haiku 5.5', 'Fastest and cheapest, for quick questions.'],
];
const CX_KEY = 'lr.ai.key', CX_MODEL = 'lr.ai.model', CX_CHATS = 'lr.cx.chats', CX_IVS = 'lr.coach.iv', CX_PLANS = 'lr.coach.plan', CX_LIVE = 'lr.cx.live';
const cxJ = (k, d)=>{ try{ const v = JSON.parse(store.get(k) || 'null'); return v==null ? d : v; }catch(e){ return d; } };
const cx = { view:'ask', chat:null, busy:false, ctl:null, share:true, attach:null, draft:'', ivSetup:{kind:'coding', level:'Medium', topic:'all', lang:'py', mins:30, sd:'', track:''}, planOut:null, planNote:'', report:null, settingsFrom:null };

/* ---------- the connection ---------- */
const cxKey = ()=> (store.get(CX_KEY) || '').trim();
const cxModel = ()=>{ const m = store.get(CX_MODEL); return CX_MODELS.some(x=> x[0]===m) ? m : CX_MODELS[0][0]; };
const cxModelName = id => (CX_MODELS.find(x=> x[0]===id) || [id, id])[1];
const cxVia = ()=> cxKey() ? 'key' : COACH_PROXY && COACH_PROXY.url ? 'proxy' : null;
let cxMod = null;
async function cxSdk(){
  if(!cxMod) cxMod = import(new URL(CX_SDK, location.href).href).catch(e=>{ cxMod = null; throw new Error('The Coach could not load its connection library (' + (e && e.message || e) + '). Check your connection and reload the page.'); });
  return cxMod;
}
async function cxClient(){
  const via = cxVia(); if(!via) throw Object.assign(new Error('Add your API key in Coach settings to start.'), {cxNoKey:true});
  const A = (await cxSdk()).default;
  return via==='key' ? new A({apiKey:cxKey(), dangerouslyAllowBrowser:true, maxRetries:2})
    : new A({apiKey:'sent-by-proxy', baseURL:COACH_PROXY.url, dangerouslyAllowBrowser:true, maxRetries:1});
}
/* one streamed reply. onText(delta) as it arrives; resolves with the final Message */
async function cxCall({system, messages, effort='medium', format, maxTokens=16000, onText, signal}){
  const client = await cxClient(), model = cxModel();
  const params = {model, max_tokens:maxTokens, system, messages, output_config:{effort}};
  if(format) params.output_config.format = format;
  /* on a safety decline, the API re-runs the request on a fallback model (Opus and Sonnet only) */
  if(model!=='claude-haiku-5-5'){ params.betas = ['server-side-fallback-2026-07-01']; params.fallbacks = 'default'; }
  const stream = client.beta.messages.stream(params, {signal});
  if(onText) stream.on('text', onText);
  return stream.finalMessage();
}
/* turn an SDK error into one honest sentence for the learner */
async function cxErr(e){
  if(e && e.cxNoKey) return {msg:e.message, settings:true};
  let M = {}; try{ M = await cxSdk(); }catch(x){ return {msg:e.message}; }
  if(M.APIUserAbortError && e instanceof M.APIUserAbortError) return {msg:'Stopped.', stopped:true};
  const detail = e && e.error && e.error.error && e.error.error.message || e && e.message || String(e);
  if(M.AuthenticationError && e instanceof M.AuthenticationError) return {msg:'Anthropic did not accept this API key. Check it in Coach settings.', settings:true};
  if(M.PermissionDeniedError && e instanceof M.PermissionDeniedError) return {msg:'This API key is not allowed to use ' + cxModelName(cxModel()) + '. ' + detail, settings:true};
  if(M.NotFoundError && e instanceof M.NotFoundError) return {msg:'The model ' + cxModel() + ' was not found for this key. Pick another model in Coach settings.', settings:true};
  if(M.RateLimitError && e instanceof M.RateLimitError) return {msg:(cxVia()==='proxy' ? '' : 'Your key is over its rate or spend limit right now. ') + detail};
  if(M.APIConnectionError && e instanceof M.APIConnectionError) return {msg:'Could not reach ' + (cxVia()==='proxy' ? 'the Coach proxy' : 'Anthropic') + '. Check your connection and try again.'};
  if(M.APIError && e instanceof M.APIError) return {msg:'The request failed' + (e.status ? ' (' + e.status + ')' : '') + ': ' + detail};
  return {msg:detail};
}
const cxText = msg => (msg.content || []).filter(b=> b.type==='text').map(b=> b.text).join('');
/* what to tell the learner when a reply ended early */
function cxStopNote(msg){
  if(msg.stop_reason==='refusal') return 'The model declined to answer this' + (msg.stop_details && msg.stop_details.explanation ? ': ' + msg.stop_details.explanation : '.');
  if(msg.stop_reason==='max_tokens') return 'This answer reached the length limit and was cut off. Ask the coach to continue.';
  return '';
}

/* ---------- what the coach knows: the site's content and the learner's real progress ---------- */
let cxCatMemo = '';
function cxCatalog(){
  if(cxCatMemo) return cxCatMemo;
  const L = [];
  L.push('## Site catalog\nLink to site content only with these references, written as Markdown links: [Title](lr:KIND/ID). Use only IDs listed here; never invent one.');
  L.push('\n### Important 150 problems (lr:i150/ID): id | title | level | pattern | topic');
  I150.forEach(p=> L.push(`${p.id} | ${p.title} | ${p.level} | ${p.pattern} | ${IV_TOPIC[p.topic].title}`));
  L.push('\n### DSA lessons, each with a live step-by-step simulation (lr:dsa/ID): id | title | module');
  DS_ORDER.forEach(id=> L.push(`${id} | ${DS_LES[id].title} | ${(dsModOf(id) || {}).title || ''}`));
  L.push('\n### System design concepts with labs (lr:sd/ID): id | title | focus');
  Object.values(SD_CONCEPTS).forEach(c=> L.push(`${c.id} | ${c.title} | ${c.focus || ''}`));
  L.push('\n### System design interview problems (lr:sd/ID): id | title | level | focus');
  Object.values(SD_PROBLEMS).forEach(p=> L.push(`${p.id} | ${p.title} | ${p.level} | ${p.focus || ''}`));
  ['py', 'java'].forEach(lg=>{ L.push(`\n### ${lg==='py' ? 'Python' : 'Java'} course lessons (lr:lesson/ID): id | title | chapter`); coAll(lg).forEach(x=> L.push(`${x.l.id} | ${x.l.name || x.l.title} | ${x.c.title}`)); });
  L.push('\n### Architecture playground challenges: build a system on a canvas and run it under traffic and failures (lr:build/ID): id | title | level | concepts');
  CH_DATA.forEach(C=> L.push(`${C.id} | ${C.title} | ${C.level} | ${(C.concepts || []).join(', ')}`));
  L.push('\n### Python practice problems (lr:problem/ID): id | title | level');
  ALL_PROBLEMS.forEach(p=> L.push(`${p.id} | ${p.title} | ${p.level}`));
  return cxCatMemo = L.join('\n');
}
function cxRef(kind, id){
  if(kind==='i150' && I150_BY[id]) return {t:I150_BY[id].title, go: ()=> ivOpen(id)};
  if(kind==='dsa' && DS_LES[id]) return {t:DS_LES[id].title, go: ()=> dsOpen(id)};
  if(kind==='sd' && (SD_CONCEPTS[id] || SD_PROBLEMS[id])) return {t:(SD_CONCEPTS[id] || SD_PROBLEMS[id]).title, go: ()=>{ setMode('design'); sdOpen(id); }};
  if(kind==='lesson'){ const f = coFind(id); if(f) return {t:f.l.name || f.l.title, go: ()=>{ if(lang!==f.lg) setLang(f.lg); coOpen(id); }}; }
  if(kind==='problem' && PROB_BY_ID[id]) return {t:PROB_BY_ID[id].title, go: ()=> openProblem(id)};
  if(kind==='build' && CH_BY[id]) return {t:CH_BY[id].title, go: ()=> chOpen(id)};
  return null;
}
const cxLogs = k => cxJ(k, []);
/* a plain summary of what the learner has really done, from the same stores the rest of the site uses */
function cxSnapshot(){
  const out = [], day = 864e5, now = Date.now();
  const crs = lg=>{ const all = coAll(lg), done = all.filter(x=> coDone(x.l.id)); return `${done.length} of ${all.length} lessons done` + (done.length ? `; latest finished: ${done.slice(-3).map(x=> x.l.name || x.l.title).join(', ')}` : '') + (done.length < all.length ? `; next: ${(all.find(x=> !coDone(x.l.id)).l.name || '')}` : ''); };
  out.push('Python course: ' + crs('py'));
  out.push('Java course: ' + crs('java'));
  const dsd = DS_ORDER.filter(dsDone);
  out.push(`DSA lessons: ${dsd.length} of ${DS_ORDER.length} finished${dsd.length ? ' (' + dsd.map(id=> DS_LES[id].title).join(', ') + ')' : ''}.`);
  const tried = I150.map(p=> ({p, s:ivP(p.id)})).filter(x=> x.s.tries || x.s.code || x.s.solved || x.s.stuck);
  const solved = tried.filter(x=> x.s.solved);
  out.push(`Important 150: ${solved.length} of ${I150.length} solved.`);
  const byTopic = {}; tried.forEach(x=>{ const t = IV_TOPIC[x.p.topic].title; byTopic[t] = byTopic[t] || {s:0, n:0, help:0}; byTopic[t].n++; if(x.s.solved) byTopic[t].s++; byTopic[t].help += x.s.stuck || 0; });
  if(Object.keys(byTopic).length) out.push('By topic (solved / attempted, hint steps used): ' + Object.entries(byTopic).map(([t, v])=> `${t} ${v.s}/${v.n}${v.help ? ', ' + v.help + ' hints' : ''}`).join('; ') + '.');
  const recent = tried.sort((a, b)=> (b.s.last || 0) - (a.s.last || 0)).slice(0, 6);
  if(recent.length) out.push('Most recent problems: ' + recent.map(x=> `${x.p.title} (${x.p.level}, ${x.s.solved ? 'solved' : 'not solved'}${x.s.tries ? ', ' + x.s.tries + ' submissions, best ' + (x.s.best || 0) + '/' + x.p.tests.length + ' tests' : ''}${x.s.stuck ? ', ' + x.s.stuck + ' hint steps' : ''}${x.s.saw ? ', saw the solution' : ''})`).join('; ') + '.');
  const ps = ALL_PROBLEMS.filter(p=> isSolved(p.id)); out.push(`Python practice problems: ${ps.length} of ${ALL_PROBLEMS.length} solved.`);
  const sdc = Object.keys(SD_CONCEPTS).filter(id=> OPS[id] && opSaved(id).done); out.push(`System design concept labs finished: ${sdc.length}${sdc.length ? ' (' + sdc.map(id=> SD_CONCEPTS[id].title).join(', ') + ')' : ''}.`);
  const chs = CH_DATA.map(C=> ({C, p:chP(C.id)})), chd = chs.filter(x=> x.p.solved), cht = chs.filter(x=> !x.p.solved && x.p.runs);
  out.push(`Architecture challenges (build and run under traffic): ${chd.length} of ${CH_DATA.length} passed${chd.length ? ' (' + chd.map(x=> x.C.title + (x.p.solvedRef ? ', after seeing the reference' : x.p.hints ? ', ' + x.p.hints + ' hints' : '')).join('; ') + ')' : ''}${cht.length ? '; started, not passed: ' + cht.map(x=> `${x.C.title} (best ${x.p.best}/${x.p.total} tests)`).join('; ') : ''}.`);
  const chi = cxLogs('lr.build.ivlog').slice(0, 5);
  if(chi.length) out.push('Timed system design build interviews: ' + chi.map(x=> `${(CH_BY[x.id] || {}).title || x.id} ${x.passed}/${x.total} tests${x.ok ? ', passed' : ''}`).join('; ') + '.');
  if(chDailyStreak()) out.push(`Daily broken-architecture fixes: ${chDailyStreak()} days in a row.`);
  const dl = cxLogs('lr.drill.log').filter(x=> now - pd.parse(x[0]) < 30*day);
  if(dl.length) out.push(`Drills in the last 30 days: ${dl.filter(x=> x[2]).length} of ${dl.length} right.`);
  const ti = cxLogs('lr.drill.interviews').slice(-5);
  if(ti.length) out.push('Timed practice interviews: ' + ti.map(x=> `${(PROB_BY_ID[x.id] || {}).title || x.id} ${x.solved ? 'solved' : 'not solved'} in ${Math.round(x.secs/60)} min`).join('; ') + '.');
  const ci = cxLogs(CX_IVS).slice(-5);
  if(ci.length) out.push('Coach mock interviews: ' + ci.map(x=> `${pd.fmt(pd.key(new Date(x.at)), {day:'numeric', month:'short'})} ${x.title}: ${x.verdict}${x.improve && x.improve[0] ? ' (work on: ' + x.improve[0] + ')' : ''}`).join('; ') + '.');
  if(typeof PL!=='undefined' && PL){
    plSyncReal(); const N = plNumbers(PL), T = pd.today(), today = PL.tasks.filter(t=> t.date===T);
    out.push(`My Plan: ${Math.round(N.pct*100)}% done, ${PL.mins} min a study day, target ${PL.target}, topics ${PL.topics.join(', ')}, level ${PL.level}. Today: ${today.length ? today.map(t=> t.title + (t.done ? ' (done)' : '')).join(', ') : 'nothing planned'}.${N.missed.length ? ' ' + N.missed.length + ' tasks overdue.' : ''}`);
  } else out.push('My Plan: not set up yet.');
  out.push(`Today is ${pd.fmt(pd.today(), {weekday:'long', day:'numeric', month:'long', year:'numeric'})}.`);
  return out.join('\n');
}
/* an Important 150 problem, with the learner's own code and their last real run, for the coach to see */
function cxProblemText(id, withSolution){
  const p = I150_BY[id]; if(!p) return '';
  const s = ivP(p.id), lg = iv.id===p.id ? iv.lang : (store.get('lr.i150.lang')==='java' ? 'java' : 'py'), code = ivCode(p, lg), R = iv.res[p.id];
  const ex = p.tests.slice(0, 3).map(t=>{ const [a, w] = ivSplit(t); return `args ${ivJson(a)} -> ${ivJson(w)}`; });
  let run = 'The learner has not run this code in this session.';
  if(R && !R.running){
    if(R.fail) run = 'Last run could not start: ' + R.fail;
    else if(R.load) run = `Last run: the code did not load: ${R.load}${R.line ? ' (line ' + R.line + ')' : ''}`;
    else if(R.limit!=null) run = `Last run: test ${R.limit + 1} ran over ${IV_LIMIT/1000} s and was stopped.`;
    else { const bad = R.results.filter(r=> !r.ok).slice(0, 3); run = `Last run (${R.all ? 'all tests' : 'examples'}): ${R.results.filter(r=> r.ok).length} of ${R.tests} passed.` + bad.map(r=> `\n  test ${r.i + 1}: input ${ivJson(ivSplit(p.tests[r.i])[0])}, expected ${r.expect}, ${r.err ? 'error ' + r.err : 'got ' + r.got}`).join(''); }
  }
  return `## The problem the learner is working on (Important 150 #${p.n}, lr:i150/${p.id})
Title: ${p.title} (${p.level}, pattern: ${p.pattern})
Statement: ${p.story}
Signature: ${p.sig}
Rules: ${p.rules.join('; ')}
Examples: ${ex.join('; ')}
The site's hint ladder: ${p.hints.join(' / ')}
Learner's progress on it: ${s.solved ? 'solved' : 'not solved'}, ${s.tries || 0} submissions, ${s.stuck || 0} hint steps used${s.saw ? ', has seen the solution' : ''}.
Learner's current ${lg==='java' ? 'Java' : 'Python'} code:
\`\`\`${lg==='java' ? 'java' : 'python'}
${code}
\`\`\`
${run}${lg==='java' ? '\n(Java is not run in the browser on this site; only Python answers are judged here.)' : ''}
${withSolution ? `Reference approach (for you, the coach; reveal it only if the learner asks for the solution): ${p.idea} Time ${p.time}, space ${p.space}.
Reference Python solution:
\`\`\`python
${p.py}\`\`\`` : ''}`;
}

const CX_BASE = `You are the AI Engineering Coach inside Learners Room, a learning site where students learn Python, Java, data structures and algorithms (DSA) and system design through live simulations and real code that runs in the browser.

How to coach:
- Teach, do not just answer. Find out what the learner already thinks, explain the idea in plain words, then make it concrete with a small example, a trace of the variables, or a diagram in text.
- Be technically exact. Give time and space complexity with the reason (what grows, and how many times it is touched). If you are not sure about something, say so.
- Code: Python unless the learner asks for Java, or both when it helps. Keep examples short and runnable. Use fenced code blocks with the language name.
- When the learner is working on a problem, guide with questions and one hint at a time. Do not write the full solution unless they clearly ask for it.
- Use the learner's real progress (given below when they share it) to personalise: point at gaps, build on what they finished, and recommend the site's own lessons, simulations and problems by linking them as [Title](lr:KIND/ID). Only link IDs from the catalog.
- Keep replies focused and skimmable: short paragraphs, small lists, no filler, no exclamation marks. Most replies fit in under 250 words unless the learner asks for depth.
- Never claim to have run code or seen results you were not given. Test results you see come from the site's real judge.`;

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

/* ---------- conversations (kept in this browser) ---------- */
const cxChats = ()=> cxJ(CX_CHATS, []);
function cxSaveChat(c){
  const all = cxChats().filter(x=> x.id!==c.id); c.at = Date.now(); all.unshift(c);
  store.set(CX_CHATS, JSON.stringify(all.slice(0, 40)));
}
function cxNewChat(attach){ return {id:'c' + Date.now().toString(36), title:'', at:Date.now(), msgs:[], attach: attach || null}; }
const cxShown = m => m.hide ? '' : m.role==='user' ? m.view || (typeof m.content==='string' ? m.content : (m.content.find(b=> b.type==='text' && !b.ctx) || {}).text || '') : cxText(m);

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
const CX_VIEWS = [['ask', 'Ask', 'Ask'], ['interview', 'Mock interview', 'Interview'], ['plan', 'Study plan', 'Plan']];
function renderCoach(){
  const box = $('#coach'); if(!box) return;
  cxStopTimer();
  if(cx.view==='settings') return cxRenderSettings(box);
  const via = cxVia();
  const live = cxJ(CX_LIVE, null);
  box.innerHTML = `<div class="cx">
    <div class="cx-bar"><div class="seg-tabs cx-tabs" role="tablist" aria-label="Coach">${CX_VIEWS.map(([k, t, sh])=> `<button type="button" role="tab" data-cv="${k}" aria-selected="${cx.view===k}"><span class="cx-tl">${t}</span><span class="cx-ts">${sh}</span>${k==='interview' && live ? '<span class="sig" aria-label="(in progress)"></span>' : ''}</button>`).join('')}</div>
      <span class="spacer"></span>
      <button type="button" class="cx-conn ${via ? 'on' : ''}" id="cx-conn" title="Coach settings">${via ? `<span class="cx-dot" aria-hidden="true"></span>${esc(cxModelName(cxModel()))}<span class="cx-via">${via==='key' ? 'your key' : 'free'}</span>` : 'Connect the Coach'}${CX_ICON.gear}</button></div>
    <div class="cx-view" id="cx-view"></div></div>`;
  box.querySelectorAll('[data-cv]').forEach(b=> b.onclick = ()=>{ cx.view = b.dataset.cv; renderCoach(); routeSync(); });
  $('#cx-conn').onclick = ()=> cxOpenSettings();
  const v = $('#cx-view');
  if(cx.view==='interview') cxRenderInterview(v); else if(cx.view==='plan') cxRenderPlan(v); else cxRenderAsk(v);
}
function cxOpenSettings(){ cx.settingsFrom = cx.view==='settings' ? cx.settingsFrom : cx.view; cx.view = 'settings'; if(mode!=='coach') setMode('coach'); else { renderCoach(); routeSync(); } }
/* shown in place of a conversation when there is no way to reach the model */
function cxConnectCard(){
  return `<section class="cx-connect"><h2>Connect the Coach to Claude</h2>
    <p>The Coach is Claude, answering live. To use it, add an Anthropic API key. It is kept only in this browser and sent only to Anthropic, and usage is billed to that key.</p>
    <button type="button" class="btn-ink" data-cxset="1">Add an API key</button></section>`;
}

/* ---------- Ask ---------- */
function cxCurChat(){
  if(!cx.chat){ const all = cxChats(); cx.chat = all[0] && !all[0].iv ? all[0] : cxNewChat(); }
  return cx.chat;
}
function cxStarters(c){
  const s = [];
  if(c.attach && c.attach.kind==='i150' && I150_BY[c.attach.id]){
    const p = I150_BY[c.attach.id], R = iv.res[p.id];
    if(R && !R.running && (R.load || R.results.some(r=> !r.ok) || R.limit!=null)) s.push('Why does my code fail the tests?');
    s.push('Give me one hint, not the answer.', 'Review my code: is it correct, and what is its complexity?', `Explain the ${p.pattern.toLowerCase()} pattern with a small trace.`);
    return s;
  }
  if(c.attach && c.attach.kind==='build' && CH_BY[c.attach.id]){
    const E = cxDesignEval(c.attach.id).E, f = E && E.checks.find(x=> !x.pass);
    if(f) s.push(`Why does my design fail “${f.label}”?`);
    s.push('Give me one hint for my design, not the answer.', 'Review my architecture: single points of failure, bottlenecks and cost.', 'Ask me the follow-up questions an interviewer would ask about my design.');
    return s;
  }
  const dsd = DS_ORDER.filter(dsDone), solved = I150.filter(p=> ivSolved(p.id)).length;
  s.push(dsd.length || solved ? 'Look at my progress. What are my weak spots, and what should I do next?' : 'I am just starting. Where should I begin, and why?');
  s.push('Explain how a hash map works and why lookups are O(1) on average.');
  s.push('Quiz me with three Big-O questions, one at a time.');
  s.push('Walk me through designing a URL shortener, asking me questions as we go.');
  s.push('In Java, when should I use an interface instead of an abstract class?');
  return s;
}
function cxRenderAsk(v){
  const c = cxCurChat(), chats = cxChats().filter(x=> !x.iv), via = cxVia();
  const at = cxAtt(c.attach);
  v.innerHTML = `<div class="cx-ask">
    <aside class="cx-side" aria-label="Conversations"><button type="button" class="btn sm cx-new" id="cx-new">${CX_ICON.plus}New conversation</button>
      ${chats.length ? `<ol class="cx-list">${chats.map(x=> `<li><button type="button" class="cx-li${x.id===c.id ? ' on' : ''}" data-chat="${x.id}"><b>${esc(x.title || 'New conversation')}</b><span>${esc(pd.fmt(pd.key(new Date(x.at)), {day:'numeric', month:'short'}))}${cxAtt(x.attach) ? ' · ' + esc(cxAtt(x.attach).title) : ''}</span></button><button type="button" class="cx-del" data-del="${x.id}" aria-label="Delete this conversation">${CX_ICON.x}</button></li>`).join('')}</ol>` : '<p class="cx-mini">Your conversations stay in this browser.</p>'}</aside>
    <section class="cx-room" aria-label="Conversation">
      <div class="cx-log" id="cx-log" aria-live="polite"></div>
      <form class="cx-comp" id="cx-comp">
        <div class="cx-chips">${at ? `<span class="cx-chip on">${DS_ICON.code}<span>Working on <b>${esc(at.title)}</b>: ${at.what}</span><button type="button" class="cx-chip-x" id="cx-unattach" aria-label="Stop sharing this">${CX_ICON.x}</button></span>` : ''}
          <button type="button" class="cx-chip tog-chip" id="cx-share" aria-pressed="${cx.share}" title="Send a summary of your progress with each message"><span class="tog-k" aria-hidden="true"></span>Share my progress</button></div>
        <div class="cx-in"><textarea id="cx-text" rows="1" placeholder="${via ? 'Ask about DSA, Python, Java or system design' : 'Add an API key in settings to ask the Coach'}" aria-label="Message the Coach"></textarea>
          <button type="submit" class="cx-send" id="cx-send" aria-label="Send">${CX_ICON.send}</button></div>
        <p class="cx-foot">Enter sends, Shift+Enter adds a line. Replies are written by Claude and can be wrong; check them against the simulations.</p>
      </form></section></div>`;
  $('#cx-new').onclick = ()=>{ cx.chat = cxNewChat(); renderCoach(); $('#cx-text').focus(); };
  v.querySelectorAll('[data-chat]').forEach(b=> b.onclick = ()=>{ cx.chat = cxChats().find(x=> x.id===b.dataset.chat) || cxNewChat(); renderCoach(); });
  v.querySelectorAll('[data-del]').forEach(b=> b.onclick = ()=>{ store.set(CX_CHATS, JSON.stringify(cxChats().filter(x=> x.id!==b.dataset.del))); if(cx.chat && cx.chat.id===b.dataset.del) cx.chat = null; renderCoach(); });
  const un = $('#cx-unattach'); if(un) un.onclick = ()=>{ c.attach = null; if(c.msgs.length) cxSaveChat(c); renderCoach(); };
  $('#cx-share').onclick = e=>{ cx.share = !cx.share; e.currentTarget.setAttribute('aria-pressed', cx.share); };
  cxWireComposer(text=> cxAsk(text));
  cxPaintLog();
}
function cxWireComposer(send){
  const ta = $('#cx-text'), form = $('#cx-comp');
  const grow = ()=>{ ta.style.height = 'auto'; ta.style.height = Math.min(220, ta.scrollHeight) + 'px'; };
  ta.value = cx.draft; grow();
  ta.oninput = ()=>{ cx.draft = ta.value; grow(); };
  ta.onkeydown = e=>{ if(e.key==='Enter' && !e.shiftKey && !e.isComposing){ e.preventDefault(); form.requestSubmit(); } };
  form.onsubmit = e=>{ e.preventDefault(); if(cx.busy){ if(cx.ctl) cx.ctl.abort(); return; } const t = ta.value.trim(); if(!t) return; if(!cxVia()){ cxOpenSettings(); return; } cx.draft = ''; ta.value = ''; grow(); send(t); };
  cxBusyUi();
}
function cxBusyUi(){
  const b = $('#cx-send'); if(!b) return;
  b.innerHTML = cx.busy ? CX_ICON.stop : CX_ICON.send; b.setAttribute('aria-label', cx.busy ? 'Stop' : 'Send'); b.classList.toggle('busy', cx.busy);
}
/* draw a conversation; `pending` is the reply still streaming in */
function cxMsgHtml(m){
  const t = cxShown(m); if(!t && !m.note) return '';
  if(m.role==='user') return `<div class="cx-m me"><div class="cx-b">${esc(t).replace(/\n/g, '<br>')}</div></div>`;
  return `<div class="cx-m ai"><span class="cx-av" aria-hidden="true"><span class="sig"></span></span><div class="cx-b md">${cxMd(t)}${m.note ? `<p class="cx-note">${esc(m.note)}</p>` : ''}</div></div>`;
}
function cxPaintLog(pending, err){
  const log = $('#cx-log'); if(!log) return;
  const c = cx.view==='interview' ? cx.ivChat : cx.chat;
  const msgs = c ? c.msgs : [];
  let html = msgs.map(cxMsgHtml).join('');
  if(!msgs.filter(m=> !m.hide).length && cx.view==='ask'){
    html = cxVia() ? `<div class="cx-hello"><h1>What are we working on?</h1><p>${c && cxAtt(c.attach) ? `I can see <b>${esc(cxAtt(c.attach).title)}</b>: ${cxAtt(c.attach).what}.` : 'Ask about any topic in DSA, Python, Java or system design. I can see your progress on this site when you share it, and I can open the lessons and problems I recommend.'}</p>
      <div class="cx-starts">${cxStarters(c).map(s=> `<button type="button" class="cx-start" data-start="${esc(s)}">${esc(s)}</button>`).join('')}</div></div>` : cxConnectCard();
  }
  if(pending!=null) html += `<div class="cx-m ai live"><span class="cx-av" aria-hidden="true"><span class="sig"></span></span><div class="cx-b md">${pending ? cxMd(pending) : '<span class="cx-think" aria-label="Thinking"><i></i><i></i><i></i></span>'}</div></div>`;
  if(err) html += `<div class="cx-err" role="alert"><p>${esc(err.msg)}</p><div>${err.settings ? '<button type="button" class="btn sm" data-cxset="1">Open settings</button>' : ''}${err.retry ? '<button type="button" class="btn sm" id="cx-retry">Try again</button>' : ''}</div></div>`;
  const stick = log.scrollHeight - log.scrollTop - log.clientHeight < 80;
  log.innerHTML = html;
  cxWireMd(log);
  log.querySelectorAll('[data-start]').forEach(b=> b.onclick = ()=>{ if(cx.busy) return; cx.view==='ask' ? cxAsk(b.dataset.start) : null; });
  log.querySelectorAll('[data-cxset]').forEach(b=> b.onclick = ()=> cxOpenSettings());
  if(stick || pending==='' ) log.scrollTop = log.scrollHeight;
}
/* run one turn: the conversation so far plus the new user message, streamed into the log */
const cxVisible = c => mode==='coach' && (cx.view==='interview' ? cx.ivChat : cx.view==='ask' ? cx.chat : null)===c;
async function cxTurn(c, sys, {effort='medium', onDone}={}){
  cx.busy = true; cxBusyUi();
  const ctl = cx.ctl = new AbortController();
  let acc = '', raf = 0;
  if(cxVisible(c)) cxPaintLog('');
  try{
    const msg = await cxCall({system:sys, messages:c.msgs.map(m=> ({role:m.role, content:m.content})), effort, signal:ctl.signal,
      onText: d=>{ acc += d; if(!raf) raf = requestAnimationFrame(()=>{ raf = 0; if(cx.ctl===ctl && cxVisible(c)) cxPaintLog(acc); }); }});
    cancelAnimationFrame(raf);
    c.msgs.push({role:'assistant', content:msg.content, note:cxStopNote(msg)});
    cx.busy = false; cx.ctl = null; cxBusyUi();
    if(cxVisible(c)) cxPaintLog();
    if(onDone) onDone(msg);
    return msg;
  }catch(e){
    cancelAnimationFrame(raf);
    const E = await cxErr(e);
    const lost = c.msgs.pop();  /* the user's message was not answered: take it back so it can be sent again */
    cx.busy = false; cx.ctl = null; cxBusyUi();
    E.retry = !!(lost && lost.hide) && !E.settings && !E.stopped;
    if(!lost || !lost.hide){ const ta = $('#cx-text'), t = lost ? (lost.view || (typeof lost.content==='string' ? lost.content : '')) : ''; if(ta && t && !ta.value){ ta.value = t; cx.draft = t; ta.dispatchEvent(new Event('input')); } }
    if(cxVisible(c)) cxPaintLog(null, E.stopped ? null : E);
    const r = $('#cx-retry'); if(r) r.onclick = ()=> c.retry && c.retry();
    return null;
  }
}
function cxAskSystem(c){
  const sys = [{type:'text', text:CX_BASE + '\n\n' + cxCatalog(), cache_control:{type:'ephemeral'}}];
  const extra = [];
  if(cx.share) extra.push('## The learner\'s real progress on this site (shared by them)\n' + cxSnapshot());
  if(c.attach && c.attach.kind==='i150') extra.push(cxProblemText(c.attach.id, true));
  if(c.attach && c.attach.kind==='build') extra.push(cxDesignText(c.attach.id));
  if(extra.length) sys.push({type:'text', text:extra.join('\n\n')});
  return sys;
}
async function cxAsk(text){
  const c = cxCurChat();
  if(!c.title) c.title = text.length > 60 ? text.slice(0, 57).replace(/\s+\S*$/, '') + '…' : text;
  c.msgs.push({role:'user', content:text});
  const m = await cxTurn(c, cxAskSystem(c));
  if(m){ cxSaveChat(c); if(cxVisible(c) && !document.querySelector(`.cx-list [data-chat="${c.id}"]`)) cxRefreshSide(); }
}
function cxRefreshSide(){ const ta = $('#cx-text'), d = ta ? ta.value : ''; const log = $('#cx-log'), y = log ? log.scrollTop : 0; renderCoach(); const t2 = $('#cx-text'); if(t2){ t2.value = d; } const l2 = $('#cx-log'); if(l2) l2.scrollTop = y || l2.scrollHeight; }
/* open the Coach about one Important 150 problem */
function cxAskAbout(id){
  const old = cxChats().find(x=> !x.iv && x.attach && x.attach.id===id);
  cx.chat = old || cxNewChat({kind:'i150', id});
  cx.view = 'ask'; setMode('coach'); routeSync();
  const ta = $('#cx-text'); if(ta) ta.focus();
}

/* ---------- the learner's architecture from the playground, for the coach ---------- */
function cxAtt(a){
  if(!a) return null;
  if(a.kind==='i150' && I150_BY[a.id]) return {title:I150_BY[a.id].title, what:'your code and last run'};
  if(a.kind==='build' && CH_BY[a.id]) return {title:CH_BY[a.id].title, what:'your design and its test results'};
  return null;
}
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
function cxAskDesign(id){
  const old = cxChats().find(x=> !x.iv && x.attach && x.attach.kind==='build' && x.attach.id===id);
  cx.chat = old || cxNewChat({kind:'build', id});
  cx.view = 'ask'; setMode('coach'); routeSync();
  const ta = $('#cx-text'); if(ta) ta.focus();
}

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
function cxIvPick(S){
  if(S.kind==='coding'){
    let pool = I150.filter(p=> (S.level==='any' || p.level===S.level) && (S.topic==='all' || p.topic===S.topic));
    const fresh = pool.filter(p=> !ivSolved(p.id) && !ivP(p.id).saw); if(fresh.length) pool = fresh;
    const done = new Set(cxLogs(CX_IVS).map(x=> x.ref)), unseen = pool.filter(p=> !done.has(p.id)); if(unseen.length) pool = unseen;
    return pool.length ? pool[Math.floor(Math.random()*pool.length)] : null;
  }
  if(S.kind==='system'){ if(S.sd && SD_PROBLEMS[S.sd]) return SD_PROBLEMS[S.sd]; const ps = Object.values(SD_PROBLEMS).filter(p=> S.level==='any' || p.level===S.level); return ps.length ? ps[Math.floor(Math.random()*ps.length)] : null; }
  const lg = S.kind==='python' ? 'py' : 'java', chs = COURSE[lg].filter(c=> !S.track || c.title===S.track);
  return chs.length ? {title: S.track || (lg==='py' ? 'Python' : 'Java'), chapters: chs} : null;
}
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
    + grp('Topic', 'track', [['', 'Across the course'], ...COURSE[lg].map(c=> [c.title, c.title])], 'chips');
}
/* the interviewer's private brief: real site content only */
function cxIvBrief(L){
  const lv = {Easy:'junior', Medium:'mid-level', Hard:'senior'};
  if(L.kind==='coding'){
    const p = I150_BY[L.ref];
    return `## Interview: coding, ${L.mins} minutes, candidate writes ${L.lang==='java' ? 'Java' : 'Python'}
Problem (Important 150 #${p.n}): ${p.title} (${p.level}, pattern ${p.pattern})
Statement shown to the candidate: ${p.story}
Signature: ${p.sig}
Rules: ${p.rules.join('; ')}
Examples shown to the candidate: ${p.tests.slice(0, 2).map(t=>{ const [a, w] = ivSplit(t); return ivJson(a) + ' -> ' + ivJson(w); }).join('; ')}
For your eyes only. Approach most candidates try first: ${p.natural}
Optimal idea: ${p.idea} Steps: ${p.steps.join(' / ')}. Time ${p.time}, space ${p.space}.
Common mistakes: ${p.mistakes.join('; ')}
Hint ladder you may use, one rung at a time and only when the candidate is stuck: ${p.hints.join(' / ')}
Reference Python solution:
\`\`\`python
${p.py}\`\`\`
${L.lang==='py' ? `The candidate's Python runs against ${p.tests.length} hidden tests in the browser; you will see each real run result in their messages.` : 'Java does not run in the browser on this site, so judge their Java by reading it and asking them to trace it.'}
Flow: brief greeting, confirm the problem and clarify (the candidate may ask about input sizes and edge cases; answer from the rules), ask for an approach and its complexity before coding, let them code, then ask them to test by hand or run the tests, then a follow-up (complexity, an edge case or a variation).`;
  }
  if(L.kind==='system'){
    const p = SD_PROBLEMS[L.ref], w = p.walk || {}, rq = w.req || {};
    return `## Interview: system design, ${L.mins} minutes
Problem: Design ${p.title}${p.like ? ' (like ' + p.like + ')' : ''}. Level ${p.level}. Focus: ${p.focus}.
What to say to start: "${p.summary}"
For your eyes only. Answers to the clarifying questions a good candidate asks (give them only when asked):
${(rq.questions || []).map(q=> '- Q: ' + q.q + ' A: ' + q.a).join('\n')}
Functional requirements you expect them to land on: ${(rq.functional || []).join(' ')}
Non-functional requirements: ${(rq.nonfunctional || []).join(' ')}
A strong high-level design: ${(p.arch && p.arch.solves) || ''}
Deep dives to push on (with what a strong answer looks like): ${(w.deep || []).map(d=> d.q + ' ' + ((d.option || []).filter(o=> /strong|best|good/i.test(o.grade)).map(o=> o.name).join(' / '))).join('; ')}
Trade-offs worth discussing: ${(w.tradeoffs || []).map(t=> `${t.choice}: ${t.pick} over ${t.over}`).join('; ')}
Traps candidates fall into: ${((w.say || {}).traps || []).join(' ')}
Flow: requirements (about 5 min), rough estimates, entities and API, high-level design, then two deep dives, keeping to time.`;
  }
  const C = L.chapters.map(id=> COURSE[L.kind==='python' ? 'py' : 'java'].find(c=> c.title===id)).filter(Boolean);
  return `## Interview: ${L.kind==='python' ? 'Python' : 'Java and OOP'} deep dive, ${L.mins} minutes, ${lv[L.level] || 'mid-level'} candidate
Draw questions from these topics of the site's course (use concrete code snippets the candidate must read, predict or fix, then go deeper with "why"):
${C.map(c=> '- ' + c.title + ': ' + c.lessons.map(l=> l.name || l.title).join(', ')).join('\n')}`;
}
const CX_IV_RULES = `You are a realistic, fair technical interviewer at a strong software company, running a live mock interview inside Learners Room. Rules:
- Ask one thing at a time and wait. Keep each turn short (two to five sentences), like a real interviewer speaking.
- Do not give away the solution. If the candidate is stuck for a while or asks, offer the next small hint only.
- React to what the candidate actually said or wrote. Ask them to explain their reasoning, complexity and edge cases.
- Each candidate message starts with the elapsed time in brackets, like [12:30 of 30:00]. Keep to the time: move on politely when a phase runs long, and start wrapping up near the end.
- You will see the candidate's current code and real test results when they change. Never invent results.
- Stay in character as the interviewer. Do not score or summarise during the interview; feedback comes after it ends.`;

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
  const S = cx.ivSetup, past = cxLogs(CX_IVS).slice().reverse();
  const lv = ['Easy', 'Medium', 'Hard'];
  v.innerHTML = `<div class="cx-pad"><div class="cx-ivset">
    <header class="cx-h"><h1>Mock interview</h1><p>A live interviewer, played by Claude, with real content from this site. Coding answers in Python run against the problem's tests. When you finish, you get a written scorecard with evidence from what you said and wrote.</p></header>
    ${cxVia() ? '' : cxConnectCard()}
    <div class="cx-kinds" role="radiogroup" aria-label="Interview type">${CX_IV_KINDS.map(([k, t, d])=> `<button type="button" role="radio" class="cx-kind" data-kind="${k}" aria-checked="${S.kind===k}"><b>${t}</b><span>${d}</span></button>`).join('')}</div>
    <div class="cx-opts">${cxOpts(S)}</div>
    <div class="cx-go"><button type="button" class="btn-ink big" id="cx-start" ${cxVia() ? '' : 'disabled'}>Start the interview<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button><span class="cx-mini">The clock starts when you press Start.</span></div>
    ${past.length ? `<section class="cx-past"><h2>Your interviews</h2><ol>${past.map((x, i)=> `<li><button type="button" class="cx-pi" data-rep="${past.length - 1 - i}"><b>${esc(x.title)}</b><span>${esc(CX_IV_KINDS.find(k=> k[0]===x.kind)[1])} · ${esc(pd.fmt(pd.key(new Date(x.at)), {day:'numeric', month:'short', year:'numeric'}))} · ${Math.round(x.secs/60)} min</span><em class="cx-vd ${cxVerdictClass(x.verdict)}">${esc(x.verdict)}</em></button></li>`).join('')}</ol></section>` : ''}
  </div></div>`;
  v.querySelectorAll('[data-kind]').forEach(b=> b.onclick = ()=>{ S.kind = b.dataset.kind; if((S.kind==='python' || S.kind==='java') && S.level==='any') S.level = 'Medium'; S.track = ''; S.sd = ''; renderCoach(); });
  v.querySelectorAll('[data-opt]').forEach(b=> b.onclick = ()=>{ const k = b.dataset.opt, val = b.dataset.val; S[k] = k==='mins' ? +val : val; if(k==='level' && S.kind==='system') S.sd = ''; renderCoach(); });
  v.querySelectorAll('[data-rep]').forEach(b=> b.onclick = ()=>{ cx.report = cxLogs(CX_IVS)[+b.dataset.rep]; renderCoach(); });
  v.querySelectorAll('[data-cxset]').forEach(b=> b.onclick = ()=> cxOpenSettings());
  $('#cx-start').onclick = ()=> cxIvStart();
}
function cxIvStart(){
  const S = cx.ivSetup, pick = cxIvPick(S);
  if(!pick){ toast('No problem matches those choices. Try another level or topic.'); return; }
  const L = {id:'iv' + Date.now().toString(36), kind:S.kind, mins:S.mins, level:S.kind==='coding' ? pick.level : S.kind==='system' ? pick.level : S.level, lang:S.lang, t0:Date.now(), msgs:[], code:'', sent:'', runs:[]};
  if(S.kind==='coding'){ L.ref = pick.id; L.title = pick.title; L.code = L.sent = L.lang==='java' ? pick.start_java : pick.start_py; }
  else if(S.kind==='system'){ L.ref = pick.id; L.title = 'Design ' + pick.title; }
  else { L.ref = ''; L.chapters = pick.chapters.map(c=> c.title); L.title = (S.kind==='python' ? 'Python' : 'Java') + ' deep dive' + (S.track ? ': ' + S.track : ''); }
  L.msgs.push({role:'user', hide:1, content:`[0:00 of ${L.mins}:00] (The candidate has joined the call. Greet them briefly and begin.)`});
  cxIvSave(L); cx.ivChat = L;
  renderCoach();
  cxIvTurn(L, 'low');
}
function cxIvSystem(L){ return [{type:'text', text:CX_IV_RULES, cache_control:{type:'ephemeral'}}, {type:'text', text:cxIvBrief(L)}]; }
async function cxIvTurn(L, effort){
  cx.ivChat = L;
  L.retry = ()=>{ L.msgs.push(L.pendingUser); cxIvSave(L); cxIvTurn(L, effort); };
  L.pendingUser = L.msgs[L.msgs.length - 1];
  const m = await cxTurn(L, cxIvSystem(L), {effort});
  if(m) L.pendingUser = null;
  cxIvSave(L);
}
function cxRenderRoom(v, L){
  cx.ivChat = L;
  const coding = L.kind==='coding', p = coding ? I150_BY[L.ref] : null, sdp = L.kind==='system' ? SD_PROBLEMS[L.ref] : null;
  const brief = coding ? `<p class="cx-lead">${esc(p.story)}</p><p class="cx-sig"><code>${esc(p.sig)}</code></p>${p.tests.slice(0, 2).map((t, i)=>{ const [a, w] = ivSplit(t); return `<div class="cx-ex"><span>Example ${i + 1}</span>${ivInputs(p, a)}<div class="ix-io-r out"><span>answer</span><code>${esc(ivJson(w))}</code></div></div>`; }).join('')}<ul class="cx-rules">${p.rules.map(r=> `<li>${esc(r)}</li>`).join('')}</ul>`
    : sdp ? `<p class="cx-lead">${esc(sdp.summary)}</p><p class="cx-mini">Ask clarifying questions before you design. Use the notes below as your whiteboard; the interviewer sees them with each message.</p>`
    : `<p class="cx-lead">Topics: ${esc(L.chapters.join(', '))}.</p><p class="cx-mini">Answer in your own words. Use the notes area for code you want the interviewer to read.</p>`;
  v.innerHTML = `<div class="cx-iv">
    <div class="cx-ivbar"><b>${esc(L.title)}</b><span class="cx-ivk">${esc(CX_IV_KINDS.find(k=> k[0]===L.kind)[1])}${coding ? ' · ' + p.level + ' · ' + (L.lang==='java' ? 'Java' : 'Python') : ''}</span><span class="spacer"></span>
      <span class="cx-timer tnum" id="cx-timer" role="timer" aria-label="Time used"></span>
      <button type="button" class="btn sm" id="cx-quit">Leave without feedback</button><button type="button" class="btn-ink sm" id="cx-finish">Finish and get feedback</button></div>
    <div class="cx-ivgrid">
      <section class="cx-ivl" aria-label="${coding ? 'Problem and your code' : 'Brief and your notes'}">
        <div class="cx-brief">${brief}</div>
        <div class="cx-ed"><div class="cx-ed-h"><span>${coding ? (L.lang==='java' ? 'Your Java' : 'Your Python') : 'Your notes'}</span><span class="spacer"></span><span class="cx-mini" id="cx-edstate"></span></div>
          <textarea id="cx-code" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="${coding ? 'Your code' : 'Your notes'}" placeholder="${coding ? '' : sdp ? 'Requirements, estimates, APIs, components…' : 'Code or notes for the interviewer'}"></textarea>
          ${coding && L.lang==='py' ? `<div class="cx-ed-f"><button type="button" class="btn sm" id="cx-run">Run examples</button><button type="button" class="btn sm" id="cx-runall">Run all ${p.tests.length} tests</button><span class="cx-mini" id="cx-runout" aria-live="polite">${L.runs.length ? esc(cxRunLine(L.runs[L.runs.length - 1])) : 'Runs use the real tests, in your browser.'}</span></div>` : coding ? '<p class="cx-mini cx-ed-f">Java is not run in the browser here; the interviewer reads it and asks you to trace it.</p>' : ''}</div>
      </section>
      <section class="cx-room" aria-label="Interview conversation"><div class="cx-log" id="cx-log" aria-live="polite"></div>
        <form class="cx-comp" id="cx-comp"><div class="cx-in"><textarea id="cx-text" rows="1" placeholder="Talk to the interviewer" aria-label="Your answer"></textarea><button type="submit" class="cx-send" id="cx-send" aria-label="Send">${CX_ICON.send}</button></div>
          <p class="cx-foot">${coding || L.kind!=='system' ? 'Your current code goes with each message when it has changed.' : 'Your notes go with each message when they have changed.'}</p></form></section>
    </div></div>`;
  const ta = $('#cx-code'); ta.value = L.code || '';
  ta.oninput = ()=>{ L.code = ta.value; cxIvSave(L); $('#cx-edstate').textContent = L.code!==L.sent ? 'Changed since your last message' : ''; };
  ta.onkeydown = e=>{ if(e.key==='Tab' && !e.shiftKey){ e.preventDefault(); ta.setRangeText('    ', ta.selectionStart, ta.selectionEnd, 'end'); ta.oninput(); } };
  $('#cx-edstate').textContent = L.code && L.code!==L.sent ? 'Changed since your last message' : '';
  const run = (all)=> cxIvRun(L, all);
  const r1 = $('#cx-run'), r2 = $('#cx-runall'); if(r1) r1.onclick = ()=> run(false); if(r2) r2.onclick = ()=> run(true);
  $('#cx-quit').onclick = ()=>{ if(cx.ctl) cx.ctl.abort(); store.set(CX_LIVE, 'null'); cx.ivChat = null; toast('Interview closed. No feedback was written.'); renderCoach(); };
  $('#cx-finish').onclick = ()=> cxIvFinish(L);
  cxWireComposer(text=> cxIvSay(L, text));
  cxPaintLog();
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
  const res = r.results || [], rec = {at:Date.now(), all, total:tests.length, passed:res.filter(x=> x.ok).length, fail:r.fail, load:r.load, line:r.line, limit:r.limit,
    bad: res.filter(x=> !x.ok).slice(0, 2).map(x=> ({i:x.i, input:ivJson(ivSplit(p.tests[x.i])[0]), expect:x.expect, got:x.got, err:x.err}))};
  L.runs.push(rec); L.unsentRun = true; cxIvSave(L);
  const o2 = $('#cx-runout'); if(o2) o2.textContent = cxRunLine(rec) + (rec.bad.length ? `. First failure: test ${rec.bad[0].i + 1}, expected ${rec.bad[0].expect}, ${rec.bad[0].err ? 'error ' + rec.bad[0].err : 'got ' + rec.bad[0].got}` : '');
}
function cxIvSay(L, text){
  const s = cxIvElapsed(L), parts = [{type:'text', text:`[${cxClock(s)} of ${L.mins}:00] ${text}`}];
  if(L.code && L.code!==L.sent){ parts.push({type:'text', ctx:1, text:`(Candidate's current ${L.kind==='coding' ? (L.lang==='java' ? 'Java code' : 'Python code') : 'notes'}:)\n\`\`\`${L.kind==='coding' ? (L.lang==='java' ? 'java' : 'python') : ''}\n${L.code}\n\`\`\``}); L.sent = L.code; }
  if(L.unsentRun){ const r = L.runs[L.runs.length - 1]; parts.push({type:'text', ctx:1, text:`(The candidate ran the code on the site's judge: ${cxRunLine(r)}${r.bad.map(b=> `; test ${b.i + 1} input ${b.input}, expected ${b.expect}, ${b.err ? 'error ' + b.err : 'got ' + b.got}`).join('')}.)`}); L.unsentRun = false; }
  L.msgs.push({role:'user', content:parts.map(({type, text})=> ({type, text})), view:text});
  const st = $('#cx-edstate'); if(st) st.textContent = '';
  cxIvSave(L); cxIvTurn(L, 'low');
}
const cxVerdictClass = v => /^(Strong hire|Hire)$/.test(v) ? 'good' : /^Lean hire$/.test(v) ? 'mid' : /evidence/i.test(v) ? 'none' : 'bad';
const CX_VERDICTS = ['Strong hire', 'Hire', 'Lean hire', 'Lean no hire', 'No hire', 'Not enough evidence'];
async function cxIvFinish(L){
  if(cx.busy && cx.ctl) cx.ctl.abort();
  const said = L.msgs.filter(m=> m.role==='user' && !m.hide).length;
  if(!said){ store.set(CX_LIVE, 'null'); cx.ivChat = null; toast('You had not answered yet, so there is nothing to give feedback on.'); renderCoach(); return; }
  const secs = Math.min(cxIvElapsed(L), L.mins*60*2), dims = CX_DIMS[L.kind];
  const v = $('#cx-view');
  v.innerHTML = `<div class="cx-pad"><div class="cx-writing" role="status"><span class="cx-think" aria-hidden="true"><i></i><i></i><i></i></span><h2>Writing your feedback</h2><p>Claude is reading the whole interview, your code and your test runs.</p></div></div>`;
  cxStopTimer();
  const transcript = L.msgs.filter(m=> !m.hide).map(m=> m.role==='user' ? 'CANDIDATE: ' + m.content.map(b=> b.text).join('\n') : 'INTERVIEWER: ' + cxText(m)).join('\n\n');
  const runs = L.runs.length ? L.runs.map(r=> `${new Date(r.at).toISOString().slice(11, 16)} ${cxRunLine(r)}`).join('; ') : 'none';
  const schema = {type:'object', additionalProperties:false, required:['verdict', 'summary', 'dimensions', 'strengths', 'improvements', 'next'], properties:{
    verdict:{type:'string', enum:CX_VERDICTS},
    summary:{type:'string'},
    dimensions:{type:'array', items:{type:'object', additionalProperties:false, required:['name', 'score', 'evidence'], properties:{name:{type:'string', enum:dims}, score:{type:'integer', enum:[0, 1, 2, 3, 4]}, evidence:{type:'string'}}}},
    strengths:{type:'array', items:{type:'string'}},
    improvements:{type:'array', items:{type:'string'}},
    next:{type:'array', items:{type:'object', additionalProperties:false, required:['kind', 'ref', 'why'], properties:{kind:{type:'string', enum:['i150', 'dsa', 'sd', 'lesson', 'problem', 'build']}, ref:{type:'string'}, why:{type:'string'}}}},
  }};
  const sys = [{type:'text', text:`You are a senior interviewer writing calibrated feedback on a mock technical interview from Learners Room. Judge only from the transcript, the final code and the real test runs given. Be specific and kind, and quote or paraphrase the candidate as evidence.
Scores per dimension: 4 strong, 3 good, 2 mixed, 1 weak, 0 not enough evidence in this interview (use 0 rather than guessing). Score every one of these dimensions once: ${dims.join(', ')}.
The verdict is for the level asked about. Use "Not enough evidence" when the interview was too short or too little was said to judge.
"summary" is three or four sentences. "strengths" and "improvements" have two to four items each, concrete and actionable. "next" lists two to five items of the site's own content that target the improvements, using only IDs from the catalog.\n\n` + cxCatalog(), cache_control:{type:'ephemeral'}},
    {type:'text', text:cxIvBrief(L)}];
  const user = `Interview length: ${cxClock(secs)} of ${L.mins}:00 planned.\nTest runs on the site's judge: ${runs}.\nFinal ${L.kind==='coding' ? 'code' : 'notes'}:\n\`\`\`\n${L.code || '(empty)'}\n\`\`\`\n\nTranscript:\n${transcript}`;
  try{
    const msg = await cxCall({system:sys, messages:[{role:'user', content:user}], effort:'high', maxTokens:32000, format:{type:'json_schema', schema}});
    const note = cxStopNote(msg); if(note) throw new Error(note);
    const out = JSON.parse(cxText(msg));
    const seen = new Set(), D = (out.dimensions || []).filter(d=> dims.includes(d.name) && !seen.has(d.name) && seen.add(d.name) && [0, 1, 2, 3, 4].includes(d.score));
    const rec = {id:L.id, at:Date.now(), kind:L.kind, ref:L.ref, title:L.title, level:L.level, lang:L.lang, mins:L.mins, secs, model:msg.model,
      verdict:CX_VERDICTS.includes(out.verdict) ? out.verdict : 'Not enough evidence', summary:out.summary, dims:D, strengths:out.strengths || [], improve:out.improvements || [],
      next:(out.next || []).filter(n=> cxRef(n.kind, n.ref)), runs:L.runs.length ? {passed:L.runs[L.runs.length - 1].passed, total:L.runs[L.runs.length - 1].total, all:L.runs[L.runs.length - 1].all} : null,
      transcript:L.msgs.filter(m=> !m.hide).map(m=> ({r:m.role==='user' ? 'c' : 'i', t:m.role==='user' ? (m.view || m.content.map(b=> b.text).join('\n')) : cxText(m)}))};
    const log = cxLogs(CX_IVS); log.push(rec); store.set(CX_IVS, JSON.stringify(log.slice(-30)));
    if(typeof Auth!=='undefined' && Auth.save) Auth.save();
    store.set(CX_LIVE, 'null'); cx.ivChat = null; cx.report = rec;
    renderCoach();
  }catch(e){
    const E = await cxErr(e);
    v.innerHTML = `<div class="cx-pad"><div class="cx-err" role="alert"><p>The feedback could not be written: ${esc(E.msg)}</p><p class="cx-mini">Your interview is still saved here. Nothing was scored.</p><div><button type="button" class="btn-ink sm" id="cx-again">Try again</button><button type="button" class="btn sm" id="cx-back">Back to the interview</button>${E.settings ? '<button type="button" class="btn sm" data-cxset="1">Open settings</button>' : ''}</div></div></div>`;
    $('#cx-again').onclick = ()=> cxIvFinish(L);
    $('#cx-back').onclick = ()=> renderCoach();
    v.querySelectorAll('[data-cxset]').forEach(b=> b.onclick = ()=> cxOpenSettings());
  }
}
function cxRenderReport(v, R){
  const sc = ['Not enough evidence', 'Weak', 'Mixed', 'Good', 'Strong'];
  v.innerHTML = `<div class="cx-pad"><article class="cx-rep">
    <div class="lr-subbar cx-repbar"><button type="button" class="lr-back" id="cx-rback">${CX_ICON.back}Interviews</button><span class="lr-crumb">${esc(pd.fmt(pd.key(new Date(R.at)), {weekday:'short', day:'numeric', month:'short', year:'numeric'}))} · ${cxClock(R.secs)} of ${R.mins}:00</span></div>
    <header class="cx-reph"><p class="al-eye">${esc(CX_IV_KINDS.find(k=> k[0]===R.kind)[1])}${R.kind==='coding' ? ' · ' + esc(R.level) + ' · ' + (R.lang==='java' ? 'Java' : 'Python') : ''}</p><h1>${esc(R.title)}</h1>
      <p class="cx-verdict"><em class="cx-vd ${cxVerdictClass(R.verdict)}">${esc(R.verdict)}</em>${R.runs ? `<span>Last test run: ${R.runs.passed} of ${R.runs.total} ${R.runs.all ? 'tests' : 'examples'} passed</span>` : R.kind==='coding' && R.lang==='py' ? '<span>No test runs</span>' : ''}</p>
      <p class="cx-sum">${esc(R.summary)}</p></header>
    <section class="cx-dims" aria-label="Scores">${R.dims.map(d=> `<div class="cx-dim"><div class="cx-dimh"><b>${esc(d.name)}</b><span class="cx-score s${d.score}" aria-label="${d.score ? d.score + ' of 4, ' + sc[d.score] : 'not enough evidence'}">${d.score ? [1, 2, 3, 4].map(n=> `<i class="${n <= d.score ? 'on' : ''}"></i>`).join('') : ''}<em>${sc[d.score]}</em></span></div><p>${esc(d.evidence)}</p></div>`).join('')}</section>
    <div class="cx-two"><section class="ds-card"><span class="ds-kick">What went well</span><ul class="ds-goals">${R.strengths.map(s=> `<li>${esc(s)}</li>`).join('')}</ul></section>
      <section class="ds-card"><span class="ds-kick">What to work on</span><ul class="ds-goals">${R.improve.map(s=> `<li>${esc(s)}</li>`).join('')}</ul></section></div>
    ${R.next.length ? `<section class="ds-card cx-next"><span class="ds-kick">Practise next, on this site</span><ol>${R.next.map((n, i)=>{ const r = cxRef(n.kind, n.ref); return `<li><button type="button" class="cx-ref" data-ref="${esc(n.kind)}/${esc(n.ref)}">${esc(r.t)}<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button><span>${esc(n.why)}</span></li>`; }).join('')}</ol>
      <div class="cx-acts"><button type="button" class="btn sm" id="cx-toplan">${PL ? 'Add these to My Plan' : 'Set up My Plan to schedule these'}</button></div></section>` : ''}
    <details class="cx-tr"><summary>Read the transcript</summary>${R.transcript.map(m=> `<p class="${m.r==='c' ? 'me' : ''}"><b>${m.r==='c' ? 'You' : 'Interviewer'}</b>${esc(m.t)}</p>`).join('')}</details>
    <p class="cx-mini">Written by ${esc(cxModelName(R.model || '') || 'Claude')} from this transcript${R.kind==='coding' && R.lang==='py' ? ' and your real test runs' : ''}. It is an assessment by an AI, not a hiring decision.</p>
    <div class="cx-acts"><button type="button" class="btn-ink" id="cx-another">Another interview</button></div>
  </article></div>`;
  cxWireMd(v);
  $('#cx-rback').onclick = ()=>{ cx.report = null; renderCoach(); };
  $('#cx-another').onclick = ()=>{ cx.report = null; renderCoach(); };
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
function cxRenderPlan(v){
  const saved = cx.planOut || cxJ(CX_PLANS, null);
  const mins = PL ? PL.mins : 45;
  v.innerHTML = `<div class="cx-pad"><div class="cx-plan">
    <header class="cx-h"><h1>Study plan</h1><p>The coach reads your real progress${PL ? ' and My Plan' : ''}, finds the gaps, and proposes the next week using this site's lessons, simulations and problems. You choose what goes into My Plan.</p></header>
    ${cxVia() ? '' : cxConnectCard()}
    <section class="ds-card cx-pform"><label class="cx-f wide"><span>Anything the coach should know? (optional)</span><textarea id="cx-pnote" rows="2" placeholder="For example: interview at a fintech in three weeks; graphs feel hard; only 30 minutes on weekdays">${esc(cx.planNote)}</textarea></label>
      <div class="cx-acts"><button type="button" class="btn-ink" id="cx-pgo" ${cxVia() ? '' : 'disabled'}>Plan my next 7 days</button><span class="cx-mini">${PL ? `Uses your plan's ${mins} minutes a study day.` : 'No My Plan yet: the coach assumes about 45 minutes a day.'}</span></div></section>
    <div id="cx-pout">${saved ? cxPlanHtml(saved) : ''}</div>
  </div></div>`;
  $('#cx-pnote').oninput = e=>{ cx.planNote = e.target.value; };
  v.querySelectorAll('[data-cxset]').forEach(b=> b.onclick = ()=> cxOpenSettings());
  $('#cx-pgo').onclick = ()=> cxPlanGo();
  if(saved) cxPlanWire(saved);
}
function cxPlanHtml(P){
  const inPlan = t=> PL && PL.tasks.some(o=> o.kind===t.kind && o.ref===t.ref);
  return `<section class="cx-pres"><header><p class="al-eye">${esc(pd.fmt(pd.key(new Date(P.at)), {day:'numeric', month:'short'}))} · by ${esc(cxModelName(P.model || ''))}</p><h2>${esc(P.headline)}</h2><div class="md">${cxMd(P.summary)}</div></header>
    <ol class="cx-ptasks">${P.tasks.map((x, i)=>{ const t = cxTaskOf(x); if(!t) return ''; return `<li><span class="cx-pday">${esc(x.day)}</span><div><button type="button" class="cx-ref" data-ref="${esc(x.kind)}/${esc(x.ref)}">${esc(t.title)}<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button><span class="cx-psub">${esc(t.sub)} · ${t.mins} min${inPlan(x) ? ' · in My Plan' : ''}</span><p>${esc(x.why)}</p></div></li>`; }).join('')}</ol>
    <div class="cx-acts">${PL ? '<button type="button" class="btn-ink" id="cx-padd">Put these at the front of My Plan</button><button type="button" class="btn" id="cx-popen">Open My Plan</button>' : '<button type="button" class="btn-ink" id="cx-psetup">Set up My Plan first</button><span class="cx-mini">Then come back here to add these days to it.</span>'}</div></section>`;
}
function cxPlanWire(P){
  const box = $('#cx-pout'); cxWireMd(box);
  const on = (id, f)=>{ const b = $(id); if(b) b.onclick = f; };
  on('#cx-padd', ()=>{ const n = cxAddToPlan(P.tasks, 'Coach plan, ' + pd.fmt(pd.key(new Date(P.at)), {day:'numeric', month:'short'})); toast(n ? `Added ${n} task${n > 1 ? 's' : ''} to the front of My Plan; the rest moved back to make room.` : 'They were already in My Plan; they are at the front now.'); box.innerHTML = cxPlanHtml(P); cxPlanWire(P); });
  on('#cx-popen', ()=>{ plS.view = 'week'; plS.week = null; setMode('plan'); });
  on('#cx-psetup', ()=>{ plS.draft = plDraft(); plS.step = 0; plS.view = 'setup'; setMode('plan'); });
}
async function cxPlanGo(){
  const btn = $('#cx-pgo'), out = $('#cx-pout'); if(cx.busy) return;
  cx.busy = true; btn.disabled = true; btn.textContent = 'Planning…';
  out.innerHTML = '<div class="cx-writing" role="status"><span class="cx-think" aria-hidden="true"><i></i><i></i><i></i></span><p>Reading your progress and the catalog.</p></div>';
  const days = Array.from({length:7}, (_, i)=> pd.add(pd.today(), i)), studyDays = PL ? days.filter(d=> plIsStudy(PL, d)) : days;
  const schema = {type:'object', additionalProperties:false, required:['headline', 'summary', 'tasks'], properties:{
    headline:{type:'string'}, summary:{type:'string'},
    tasks:{type:'array', items:{type:'object', additionalProperties:false, required:['day', 'kind', 'ref', 'why'], properties:{day:{type:'string', enum:studyDays.map(d=> pd.fmt(d))}, kind:{type:'string', enum:['lesson', 'dsa', 'i150', 'sd', 'problem', 'build']}, ref:{type:'string'}, why:{type:'string'}}}}}};
  const sys = [{type:'text', text:CX_BASE + '\n\n' + cxCatalog(), cache_control:{type:'ephemeral'}},
    {type:'text', text:`## Task: plan the learner's next 7 days on this site\nRead their progress below. Find their two or three most important gaps for their goals, then choose real site content (catalog IDs only) for the study days ${studyDays.map(d=> pd.fmt(d)).join(', ')}, about ${PL ? PL.mins : 45} minutes a day (lessons ~15-20 min, problems 20-45 min, system design 35-45 min). Prefer things not yet done; revisit a weak area with a related easier problem before a harder one; mix watching (DSA lessons, concept labs) with doing (problems). Each task's "why" is one sentence tied to their real progress. "headline" is a short sentence naming the focus. "summary" is two or three sentences on the gaps you found and the order you chose.\n\n## Their real progress\n` + cxSnapshot()}];
  try{
    const msg = await cxCall({system:sys, messages:[{role:'user', content:cx.planNote.trim() ? 'My notes: ' + cx.planNote.trim() : 'Plan my next week.'}], effort:'medium', maxTokens:16000, format:{type:'json_schema', schema}});
    const note = cxStopNote(msg); if(note) throw new Error(note);
    const o = JSON.parse(cxText(msg)), tasks = (o.tasks || []).filter(t=> cxRef(t.kind, t.ref));
    if(!tasks.length) throw new Error('The reply named no content that exists on this site, so there is nothing to schedule. Try again.');
    const P = cx.planOut = {at:Date.now(), model:msg.model, headline:o.headline, summary:o.summary, tasks, dropped:(o.tasks || []).length - tasks.length};
    store.set(CX_PLANS, JSON.stringify(P));
    out.innerHTML = cxPlanHtml(P); cxPlanWire(P);
  }catch(e){
    const E = await cxErr(e);
    out.innerHTML = `<div class="cx-err" role="alert"><p>${esc(E.msg)}</p>${E.settings ? '<div><button type="button" class="btn sm" data-cxset="1">Open settings</button></div>' : ''}</div>`;
    out.querySelectorAll('[data-cxset]').forEach(b=> b.onclick = ()=> cxOpenSettings());
  }finally{ cx.busy = false; const b = $('#cx-pgo'); if(b){ b.disabled = !cxVia(); b.textContent = 'Plan my next 7 days'; } }
}

/* ---------- settings ---------- */
function cxRenderSettings(box){
  const via = cxVia(), key = cxKey(), m = cxModel();
  box.innerHTML = `<div class="cx"><div class="lr-subbar"><button type="button" class="lr-back" id="cx-sback">${CX_ICON.back}Coach</button><span class="lr-crumb">Settings</span></div>
    <div class="cx-pad"><div class="cx-set">
      <header class="cx-h"><h1>Coach settings</h1><p>The Coach is Claude, called live from your browser through Anthropic's API.</p></header>
      <section class="ds-card"><span class="ds-kick">Your Anthropic API key</span>
        <p>${key ? `Saved in this browser, ending in <code>${esc(key.slice(-4))}</code>.` : COACH_PROXY && COACH_PROXY.url ? 'Optional here: this site offers a free Coach with a daily limit. Add your own key to go past it.' : 'Needed to use the Coach. Create one in the <a href="https://platform.claude.com/settings/keys" target="_blank" rel="noopener noreferrer">Claude Console</a>; usage is billed to it.'}</p>
        <form class="cx-keyf" id="cx-keyf" autocomplete="off"><label class="fld"><span>API key</span><span class="pw"><input id="cx-key" type="password" autocomplete="off" spellcheck="false" placeholder="${key ? 'Paste a new key to replace it' : 'sk-ant-…'}"><button type="button" class="pw-eye" id="cx-eye" aria-label="Show key">Show</button></span></label>
          <div class="cx-acts"><button type="submit" class="btn-ink sm" id="cx-ksave">Save and check</button>${key ? '<button type="button" class="btn sm" id="cx-kdel">Remove the key</button>' : ''}</div>
          <p class="cx-kres" id="cx-kres" role="status"></p></form>
        <p class="cx-mini">The key is stored only in this browser's local storage. It is never synced to your Learners Room account and is sent only to api.anthropic.com. Anyone who can use this browser profile can use it, so remove it on a shared computer.</p></section>
      <section class="ds-card"><span class="ds-kick">Model</span><div class="cx-models" role="radiogroup" aria-label="Model">${CX_MODELS.map(([id, n, d])=> `<button type="button" role="radio" class="cx-model" data-model="${id}" aria-checked="${m===id}"><b>${n}</b><span>${d}</span></button>`).join('')}</div></section>
      <section class="ds-card"><span class="ds-kick">What the Coach sends</span><ul class="ds-goals"><li>Your messages, and the conversation so far.</li><li>When "Share my progress" is on: a summary of what you finished on this site (lesson and problem names, counts, your plan). Never your email or password.</li><li>When you ask about a problem: its statement, your code and your last test run.</li><li>In interviews: your answers, code or notes, and your real test runs.</li></ul>
        <p class="cx-mini">Conversations are kept in this browser. Interview scorecards also sync with your account when you are logged in.</p>
        <div class="cx-acts"><button type="button" class="btn sm" id="cx-wipe">Delete all Coach conversations</button></div></section>
    </div></div></div>`;
  const back = ()=>{ cx.view = cx.settingsFrom && cx.settingsFrom!=='settings' ? cx.settingsFrom : 'ask'; renderCoach(); routeSync(); };
  $('#cx-sback').onclick = back;
  $('#cx-eye').onclick = ()=>{ const i = $('#cx-key'), show = i.type==='password'; i.type = show ? 'text' : 'password'; $('#cx-eye').textContent = show ? 'Hide' : 'Show'; };
  box.querySelectorAll('[data-model]').forEach(b=> b.onclick = ()=>{ store.set(CX_MODEL, b.dataset.model); box.querySelectorAll('[data-model]').forEach(x=> x.setAttribute('aria-checked', x===b)); });
  const del = $('#cx-kdel'); if(del) del.onclick = ()=>{ try{ localStorage.removeItem(CX_KEY); }catch(e){} delete mem[CX_KEY]; cxRenderSettings(box); toast('Key removed from this browser.'); };
  $('#cx-wipe').onclick = ()=>{ store.set(CX_CHATS, '[]'); cx.chat = null; toast('All Coach conversations were deleted from this browser.'); };
  $('#cx-keyf').onsubmit = async e=>{
    e.preventDefault();
    const k = $('#cx-key').value.trim(), out = $('#cx-kres');
    if(!k){ out.className = 'cx-kres bad'; out.textContent = 'Paste a key first.'; return; }
    if(!/^sk-ant-/.test(k)){ out.className = 'cx-kres bad'; out.textContent = 'Anthropic API keys start with sk-ant-. Check that you copied the whole key.'; return; }
    out.className = 'cx-kres'; out.textContent = 'Checking the key with Anthropic…'; $('#cx-ksave').disabled = true;
    try{
      const A = (await cxSdk()).default, client = new A({apiKey:k, dangerouslyAllowBrowser:true, maxRetries:1});
      const info = await client.models.retrieve(cxModel());
      store.set(CX_KEY, k);
      out.className = 'cx-kres good'; out.textContent = `Saved. The key works and can use ${info.display_name || cxModelName(cxModel())}.`;
      setTimeout(()=>{ if(cx.view==='settings') back(); }, 900);
    }catch(err){
      const E = await cxErr(err);
      out.className = 'cx-kres bad'; out.textContent = (E.msg || 'The key could not be checked.') + ' The key was not saved.';
    }finally{ const b = $('#cx-ksave'); if(b) b.disabled = false; }
  };
}

/* ---------- "Ask the Coach" on Important 150 problem pages (not during a timed test) ---------- */
{
  const draw = ivRenderProblem;
  ivRenderProblem = function(){
    draw.apply(this, arguments);
    const p = I150_BY[iv.id], bar = document.querySelector('#dsa .ix-page .lr-subbar');
    if(!p || !bar || (ivTest() && ivTest().ids.includes(p.id))) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'lr-pn-b cx-askbtn'; b.id = 'cx-ask-p';
    b.innerHTML = '<span class="sig" aria-hidden="true"></span><span>Ask the Coach</span>'; b.title = 'Ask the AI Coach about this problem, with your code and your last run';
    b.onclick = ()=> cxAskAbout(p.id);
    const pn = bar.querySelector('.lr-pn'); if(pn) bar.insertBefore(b, pn); else bar.appendChild(b);
  };
}

PAGES.coach = {
  el:'#coach',
  render: renderCoach,
  stop(){ cxStopTimer(); },
  home(){ cx.report = null; if(cx.view==='settings') cx.view = 'ask'; renderCoach(); routeSync(); },
  route: ()=> cx.view==='ask' ? '' : '/' + cx.view,
  open(rest){ const v = ['ask', 'interview', 'plan', 'settings'].includes(rest) ? rest : 'ask'; if(cx.view!==v){ if(v==='settings') cx.settingsFrom = cx.view; cx.view = v; renderCoach(); } },
  search(add){ add('AI Coach', 'Ask about DSA, Python, Java or system design', ()=>{ cx.view = 'ask'; setMode('coach'); });
    add('Mock interview', 'Coach · a live interview with feedback', ()=>{ cx.view = 'interview'; setMode('coach'); });
    add('Study plan from the Coach', 'Coach · plan the next week from your progress', ()=>{ cx.view = 'plan'; setMode('coach'); }); },
};
window.LR_COACH = { state: cx, md: cxMd, snapshot: cxSnapshot, catalog: cxCatalog, ref: cxRef, addToPlan: cxAddToPlan, problemText: cxProblemText, settings: cxOpenSettings, planCounts: t=> plReallyDone(t) };
