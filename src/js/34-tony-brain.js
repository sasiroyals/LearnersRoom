/* 34-tony-brain.js: how Tony decides what to do with a message.

   1. Intent: a small, readable rule set (below) sorts a message into: open something, define a term, ask about
      complexity, explain or compare, get help with code, get a design reviewed, be quizzed, plan, or be
      interviewed. Rules, not a model, so it is instant and predictable.
   2. Retrieval: the knowledge base (33-tony-kb.js) finds the passages that bear on it.
   3. Tools: deterministic site tools do what a model must not guess: run the learner's Python against the real
      tests (the Important 150 judge), run their architecture through the playground simulator, read their real
      progress, look up complexity the lessons derived.
   4. Every answer says what it is: "From the Learners Room library" (the site's own text, word for word) or a tool
      result. No language model is used anywhere. */

const TB_QUIZ = 'lr.tony.quiz';
/* ---------- 1. intent ---------- */
const TB_RULES = [
  ['interview', /\b(interview me|mock interview|practi[cs]e (an |a )?interview|be my interviewer)\b/i],
  ['quiz', /\b(quiz me|test me|test my knowledge|ask me (some )?questions|check my understanding)\b/i],
  ['plan', /\b(study plan|plan my|learning plan|what should i (study|learn|do) next|make (me )?a plan|schedule)\b/i],
  ['open', /^\s*(open|show me|take me to|go to|where is|find)\b(?!.*\b(why|how|explain)\b)/i],
  ['review-code', /\b(review my code|my code|why does (my|this) code|fails? (the )?tests?|wrong answer|bug|debug|error in my)\b/i],
  ['review-design', /\b(review my (design|architecture)|my (design|architecture)|bottleneck in my)\b/i],
  ['complexity', /\b(time complexity|space complexity|big[- ]?o|how fast is|runtime of|complexity of)\b/i],
  ['compare', /\b(vs\.?|versus|difference between|compare|better than|when (should|would) i use)\b/i],
  ['define', /^\s*(what('s| is| are)|define|meaning of|what does .{1,40} mean)\b/i],
];
function tbIntent(text, ctx={}){
  if(ctx.attach && ctx.attach.kind==='i150' && !/\b(what is|define)\b/i.test(text)) return 'review-code';
  if(ctx.attach && ctx.attach.kind==='build') return 'review-design';
  for(const [k, re] of TB_RULES) if(re.test(text)) return k;
  return /```|\bdef |\bclass |public static|\bfor \(|=>/.test(text) ? 'review-code' : 'explain';
}
/* short definitional questions the library answers on its own, with no generation */
const tbShort = t=> t.trim().split(/\s+/).length <= 9;

/* ---------- 2/5. answers from the library ---------- */
function tbExcerpt(d, max=420){
  const t = d.text.length > max ? d.text.slice(0, max).replace(/\s+\S*$/, '') + '…' : d.text;
  return t;
}
/* a library answer: the best passages, verbatim, each with its source. Spoilers stay out. */
function tbLibrary(q, opts={}){
  const hits = tkSearch(q, Object.assign({k:3, spoilers:false, secBoost:{idea:1.5, term:1.3, how:1.1, cost:0.7, check:0.7, mistakes:0.8}}, opts));
  if(!hits.length) return null;
  const top = hits[0].score, keep = hits.filter(h=> h.score >= top * 0.55).slice(0, 3);
  return {kind:'library', parts:keep.map(h=> ({ref:h.doc.ref, title:h.doc.title, module:h.doc.module, sec:h.doc.sec, text:tbExcerpt(h.doc), code:h.doc.sec==='idea' && h.doc.kind==='lesson' ? h.doc.code : '', term:h.doc.kind==='term'})), conf:top};
}
/* complexity: the lessons and problems carry derived costs; quote them */
function tbComplexity(q){
  const hits = tkSearch(q, {k:5}).filter(h=> h.doc.sec==='cost' || (h.doc.kind==='i150' && h.doc.sec==='approach'));
  if(!hits.length) return null;
  const h = hits[0], d = h.doc;
  if(d.kind==='i150'){ const p = I150_BY[d.id]; return {kind:'library', parts:[{ref:d.ref, title:p.title, module:d.module, sec:'cost', text:`The site's best approach runs in ${p.time} time and ${p.space} space.` + (p.help && p.help.time_why ? ' ' + p.help.time_why : '') + (p.help && p.help.brute_time ? ` The first idea most people try is ${p.help.brute_time}.` : '')}], conf:h.score}; }
  return {kind:'library', parts:[{ref:d.ref, title:d.title, module:d.module, sec:'cost', text:tbExcerpt(d, 600)}], conf:h.score};
}
/* open: find the one thing the learner named */
function tbOpen(q){
  const s = q.replace(/^\s*(open|show me|take me to|go to|where is|find)\s+(the\s+)?/i, '').replace(/\b(lesson|simulation|problem|page|concept|chapter)\b/gi, ' ');
  const hits = tkSearch(s, {k:4}).filter(h=> tkOpen(h.doc.ref));
  return hits.length ? {kind:'open', items:hits.map(h=> ({ref:h.doc.ref, title:tkOpen(h.doc.ref).t, module:h.doc.module}))} : null;
}

/* ---------- 4. generation ---------- */
/* every multiple-choice question the site already grades: DSA lesson checks and course "check yourself" items */
function tbQuizPool(){
  if(tbQuizPool.v) return tbQuizPool.v;
  const out = [];
  DSA_LESSONS.forEach(L=> (L.quiz || []).forEach((x, i)=>{ if(x.opts && x.opts.length > 1) out.push({id:`dsa/${L.id}#${i}`, ref:'dsa/' + L.id, title:L.title, area:'dsa', q:x.q, opts:x.opts, a:x.a, why:x.why}); }));
  ['py', 'java'].forEach(lg=> coAll(lg).forEach(({l})=>{ const c = l.check; if(c && c.options && c.options.length > 1) out.push({id:`lesson/${l.id}#check`, ref:'lesson/' + l.id, title:l.name || l.title, area:'programming', lang:lg, q:c.q, code:c.code || '', opts:c.options, a:c.answer, why:c.why}); }));
  return tbQuizPool.v = out;
}
/* pick n questions on a topic (by searching their lessons), skipping ones answered right recently */
function tbQuizPick(topic, n=5){
  const pool = tbQuizPool().filter(x=>{ const [k, id] = x.ref.split('/'); return lrCanSee(k, id); }), log = cxJ(TB_QUIZ, {});
  let cands = pool;
  if(topic && topic.trim()){
    const refs = new Map(tkSearch(topic, {k:12, kinds:['dsa', 'lesson']}).map((h, i)=> [h.doc.ref, i]));
    cands = pool.filter(x=> refs.has(x.ref)).sort((a, b)=> refs.get(a.ref) - refs.get(b.ref));
  }
  const fresh = cands.filter(x=> !(log[x.id] && log[x.id].ok && Date.now() - log[x.id].at < 7*864e5));
  return (fresh.length >= n ? fresh : cands).slice(0, n);
}
/* the answer index: DSA quiz items keep `a` as an index or as the option text; course checks keep the text */
function tbQuizRight(x){ return typeof x.a==='number' ? x.a : Math.max(0, x.opts.indexOf(x.a)); }
function tbQuizLog(x, ok){ const L = cxJ(TB_QUIZ, {}); const o = L[x.id] || {n:0, w:0}; o.n++; if(!ok) o.w++; o.ok = ok; o.at = Date.now(); o.ref = x.ref; L[x.id] = o; store.set(TB_QUIZ, JSON.stringify(L)); }
/* weak spots: lessons whose questions were missed more than answered */
function tbWeak(){
  const L = cxJ(TB_QUIZ, {}), by = {};
  Object.values(L).forEach(o=>{ const b = by[o.ref] = by[o.ref] || {n:0, w:0}; b.n += o.n; b.w += o.w; });
  return Object.entries(by).filter(([, b])=> b.w > 0 && b.w / b.n >= 0.4).sort((a, b)=> b[1].w - a[1].w).map(([ref, b])=> ({ref, n:b.n, w:b.w}));
}
