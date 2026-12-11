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
import { store } from './00-core.js';
import { lrMaybe, lrMod } from './00c-loader.js';
import { lrCanSee } from './07b-access.js';
import { cxJ } from './07e-refs.js';
import { tkTokens } from './20k-text.js';
import { tkCode, tkCovered, tkMaybe, tkNeedB, tkNotStudy, tkOf, tkOpen, tkSearch, tkText } from './33-tony-kb.js';

export const TB_QUIZ = 'lr.tony.quiz';
/* ---------- 1. intent ---------- */
export const TB_RULES = [
  ['solution', /\b((give|show|tell) me|just give|what('s| is)) (me )?(the )?(full |whole |optimal |complete )?(solution|answer|approach)\b|\bsolve it for me\b/i],
  ['hint', /\b(hint|clue|nudge|i'?m stuck|stuck on)\b/i],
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
/* With a problem attached, a message that names nothing else is about the learner's code; one that asks for a hint,
   the solution or the complexity gets that, not the code review (LR2-FUNC-004). */
export function tbIntent(text, ctx={}){
  if(ctx.attach && ctx.attach.kind==='build') return 'review-design';
  for(const [k, re] of TB_RULES) if(re.test(text)) return k;
  if(ctx.attach && ctx.attach.kind==='i150') return 'review-code';
  return /```|\bdef |\bclass |public static|\bfor \(|=>/.test(text) ? 'review-code' : 'explain';
}
/* short definitional questions the library answers on its own, with no generation */
export const tbShort = t=> t.trim().split(/\s+/).length <= 9;

/* ---------- 2/5. answers from the library ---------- */
export function tbExcerpt(d, max=420){
  const x = tkText(d), t = x.length > max ? x.slice(0, max).replace(/\s+\S*$/, '') + '…' : x;   /* tkText: the text may still be on its way (33-tony-kb.js) */
  return t;
}
/* a library answer: the best passages, verbatim, each with its source. Spoilers stay out. */
/* Under the library's floor (tkCovered) there is no answer: {kind:'none', near} lists the closest things the site
   has, to open, and nothing is quoted as if it answered the question (LR2-FUNC-003). */
export function tbLibrary(q, opts={}){
  if(tkNotStudy(q)) return {kind:'none', near:[], off:true};
  const hits = tkSearch(q, Object.assign({k:3, spoilers:false, secBoost:{idea:1.5, term:1.3, how:1.1, cost:0.7, check:0.7, mistakes:0.8}}, opts));
  const nearOf = hs=> hs.filter(h=> tkOpen(h.doc.ref)).map(h=> ({ref:h.doc.ref, title:tkOpen(h.doc.ref).t, module:h.doc.module}));
  if(!tkCovered(hits[0])){
    /* unsure (Phase 3): the best match leads the list, then the other close items */
    if(tkMaybe(hits[0])){ const seen = new Set(); return {kind:'unsure', near:nearOf([hits[0], ...tkSearch(q, {k:6}).filter(h=> h.cover >= 0.34)]).filter(x=> !seen.has(x.ref) && seen.add(x.ref)).slice(0, 3)}; }
    return {kind:'none', near:nearOf(tkSearch(q, {k:6}).filter(h=> h.cover >= 0.34)).slice(0, 3)};
  }
  const top = hits[0].score, keep = hits.filter(h=> h.score >= top * 0.55 && tkCovered(h)).slice(0, 3);
  return {kind:'library', parts:keep.map(h=> ({ref:h.doc.ref, title:h.doc.title, module:h.doc.module, sec:h.doc.sec, text:tbExcerpt(h.doc), code:h.doc.sec==='idea' && h.doc.kind==='lesson' ? tkCode(h.doc) : '', term:h.doc.kind==='term'})), conf:top};
}
/* complexity: the lessons and problems carry derived costs; quote one only when its title names what was asked
   ("merge sort" -> "Divide and conquer: merge sort"), a lesson before a problem. Otherwise there is no figure to
   quote, and the question goes to the library like any other (LR2-FUNC-003). */
export const TB_COST_WORDS = /\b(time|space|complexity|complexities|big[- ]?o|how fast( is)?|runtime|running time|of|the|a|an|what('s| is)|for|in|on|does|do|is|it|its)\b/gi;
export function tbNames(title, want){
  const tt = tkTokens(title), hit = w=> tt.some(t=> t===w || t.length >= 4 && w.length >= 4 && (t.startsWith(w) || w.startsWith(t)));
  return want.every(hit) ? tt.filter(t=> !want.some(w=> t===w || t.startsWith(w) || w.startsWith(t))).length : -1;
}
export function tbComplexity(q){
  const subj = q.replace(TB_COST_WORDS, ' '), want = [...new Set(tkTokens(subj))];
  if(!want.length) return null;
  const named = tkSearch(subj, {k:40, perRef:4}).filter(h=> h.doc.sec==='cost' || (h.doc.kind==='i150' && h.doc.sec==='approach'))
    .map(h=>{ const t = h.doc.title, short = t.includes(':') ? t.slice(t.indexOf(':') + 1) : t, a = tbNames(short, want), b = tbNames(t, want);
      return {h, extra:a >= 0 ? a : b}; })
    .filter(x=> x.extra >= 0)
    .sort((x, y)=> x.extra - y.extra || (x.h.doc.kind==='dsa' ? 0 : 1) - (y.h.doc.kind==='dsa' ? 0 : 1) || y.h.score - x.h.score);
  if(!named.length) return null;
  const h = named[0].h, d = h.doc;
  if(d.kind==='i150'){ if(!tkNeedB('i150')) return null; const p = lrMod('i150').I150_BY[d.id]; return {kind:'library', parts:[{ref:d.ref, title:p.title, module:d.module, sec:'cost', text:`The site's best approach runs in ${p.time} time and ${p.space} space.` + (p.help && p.help.time_why ? ' ' + p.help.time_why : '') + (p.help && p.help.brute_time ? ` The first idea most people try is ${p.help.brute_time}.` : '')}], conf:h.score}; }
  return {kind:'library', parts:[{ref:d.ref, title:d.title, module:d.module, sec:'cost', text:tbExcerpt(d, 600)}], conf:h.score};
}
/* open: find the one thing the learner named */
export function tbOpen(q){
  const s = q.replace(/^\s*(open|show me|take me to|go to|where is|find)\s+(the\s+)?/i, '').replace(/\b(lesson|simulation|problem|page|concept|chapter)\b/gi, ' ');
  const hits = tkSearch(s, {k:4}).filter(h=> tkOpen(h.doc.ref));
  return hits.length ? {kind:'open', items:hits.map(h=> ({ref:h.doc.ref, title:tkOpen(h.doc.ref).t, module:h.doc.module}))} : null;
}

/* ---------- 4. generation ---------- */
/* every multiple-choice question the site already grades: DSA lesson checks and course "check yourself" items */
export function tbQuizPool(){
  if(tbQuizPool.v) return tbQuizPool.v;
  const out = [];
  lrMod('dsa').DSA_LESSONS.forEach(L=> (L.quiz || []).forEach((x, i)=>{ if(x.opts && x.opts.length > 1) out.push({id:`dsa/${L.id}#${i}`, ref:'dsa/' + L.id, title:L.title, area:'dsa', q:x.q, opts:x.opts, a:x.a, why:x.why}); }));
  /* the other tracks' own graded questions (LR2-FUNC-004): System Design concept checks, SQL concepts, Machine Learning lessons */
  Object.values(lrMod('sd').SD_CONCEPTS).forEach(C=> ((C.learn || {}).check || []).forEach((x, i)=>{ if(x.options && x.options.length > 1) out.push({id:`sd/${C.id}#${i}`, ref:'sd/' + C.id, title:C.title, area:'system-design', q:x.q, opts:x.options, a:x.answer, why:x.why}); }));
  if(typeof lrMaybe('sql').SQL_CONCEPTS!=='undefined') Object.values(lrMod('sql').SQL_CONCEPTS).forEach(C=> (C.quiz || []).forEach((x, i)=>{ if(x.opts && x.opts.length > 1) out.push({id:`track/sql:${C.id}:idea#${i}`, ref:`track/sql:${C.id}:idea`, title:C.title, area:'databases', q:x.q, opts:x.opts, a:x.a, why:x.why}); }));
  if(typeof lrMaybe('ml').ML_DATA!=='undefined') (lrMod('ml').ML_DATA.lessons || []).forEach(L=> (L.quiz || []).forEach((x, i)=>{ if(x.opts && x.opts.length > 1) out.push({id:`track/ml-course:${L.id}:idea#${i}`, ref:`track/ml-course:${L.id}:idea`, title:L.title, area:'ml', q:x.q, opts:x.opts, a:x.a, why:x.why}); }));
  ['py', 'java'].forEach(lg=> lrMod('course').coAll(lg).forEach(({l})=>{ const c = l.check; if(c && c.options && c.options.length > 1) out.push({id:`lesson/${l.id}#check`, ref:'lesson/' + l.id, title:l.name || l.title, area:'programming', lang:lg, q:c.q, code:c.code || '', opts:c.options, a:c.answer, why:c.why}); }));
  return tbQuizPool.v = out;
}
/* pick n questions on a topic (by searching their lessons), skipping ones answered right recently */
export function tbQuizPick(topic, n=5){
  const pool = tbQuizPool().filter(x=>{ const [k, id] = x.ref.split('/'); return k==='track' ? tkOf(x.ref).length > 0 : lrCanSee(k, id); }), log = cxJ(TB_QUIZ, {});
  let cands = pool;
  if(topic && topic.trim()){
    const refs = new Map(tkSearch(topic, {k:12, kinds:['dsa', 'lesson', 'sd', 'track']}).map((h, i)=> [h.doc.ref, i]));
    cands = pool.filter(x=> refs.has(x.ref)).sort((a, b)=> refs.get(a.ref) - refs.get(b.ref));
  }
  const fresh = cands.filter(x=> !(log[x.id] && log[x.id].ok && Date.now() - log[x.id].at < 7*864e5));
  return (fresh.length >= n ? fresh : cands).slice(0, n);
}
/* the answer index: DSA quiz items keep `a` as an index or as the option text; course checks keep the text */
export function tbQuizRight(x){ return typeof x.a==='number' ? x.a : Math.max(0, x.opts.indexOf(x.a)); }
export function tbQuizLog(x, ok){ const L = cxJ(TB_QUIZ, {}); const o = L[x.id] || {n:0, w:0}; o.n++; if(!ok) o.w++; o.ok = ok; o.at = Date.now(); o.ref = x.ref; L[x.id] = o; store.set(TB_QUIZ, JSON.stringify(L)); }
/* weak spots: lessons whose questions were missed more than answered */
export function tbWeak(){
  const L = cxJ(TB_QUIZ, {}), by = {};
  Object.values(L).forEach(o=>{ const b = by[o.ref] = by[o.ref] || {n:0, w:0}; b.n += o.n; b.w += o.w; });
  return Object.entries(by).filter(([, b])=> b.w > 0 && b.w / b.n >= 0.4).sort((a, b)=> b[1].w - a[1].w).map(([ref, b])=> ({ref, n:b.n, w:b.w}));
}
