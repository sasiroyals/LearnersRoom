/* 33-tony-kb.js: Tony's knowledge base and search.

   Tony answers from Learners Room's own content first. This file turns everything the site teaches into small,
   labelled passages and searches them:
     - sources: Python and Java course lessons, Python practice problems, DSA lessons, the Important 150, System
       Design concepts and problems, Architecture Playground challenges, interview questions and both glossaries,
       plus any module registered in the learning catalog with a `kb()` function (07a-catalog.js), so new modules
       (SQL, NoSQL, Machine Learning and the rest) are indexed the moment they register, with no edit here.
     - every passage keeps where it came from: ref (the site address it opens, e.g. dsa/binary-search), kind, area,
       module, title, section, level, tier (free or premium, from 07b-access.js), and a content hash as its version.
     - passages that give an answer away (reference solutions, model interview answers, challenge reference designs)
       are marked `spoiler`: Ask Tony may use them, the coding mentor only when the learner asks for the solution,
       and Interview Mode never.
   Search is BM25 keyword ranking over title and text with a small synonym table plus the site's own glossary terms,
   so "hashmap", "dict" and "hash table" meet the same lessons. On top of BM25: words of the question that appear in
   a passage's title lift it, teaching passages lead problems and interview answers, and each hit carries `cover`
   (how much of the question it speaks to) so tkCovered can say "the library has nothing on this". It runs in the page in a few milliseconds and needs
   no download. Nothing here is generated: every passage is text the site already shows. */
import { LR_BUNDLES } from './gen/meta.js';
import { lrHas, lrMaybe, lrMod, lrNeed, lrWith } from './00c-loader.js';
import { setMode } from './00d-modes.js';
import { iqOpen } from './00f-late.js';
import { CATALOG, lrOpenTrack } from './07a-catalog.js';
import { lrCanSee, lrTierOf } from './07b-access.js';
import { cxRef } from './07e-refs.js';
import { tkExpand, tkStem, tkTokens } from './20k-text.js';
import { SD_GLOSSARY } from './gen/design.SD_GLOSSARY.js';
import { LR_TONY_IDX } from './gen/tony.index.js';

export const TK = {docs:null, idx:null, ver:'', extra:0};
/* FNV-1a, for short content versions */
export function tkHash(s){ let h = 0x811c9dc5; for(let i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(36); }
export const tkJoin = (...a)=> a.flat(Infinity).filter(x=> x!=null && x!=='').map(x=> typeof x==='string' ? x : typeof x==='number' ? String(x) : '').filter(Boolean).join('\n');
export const tkStrip = s=> String(s || '').replace(/<[^>]+>/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/[ \t]+/g, ' ').trim();

/* the areas Tony knows, in the catalog's words; module is the finer label shown on a source chip */
export function tkAdd(out, d){
  const text = tkStrip(d.text); if(!text) return;
  const kind = d.kind, id = d.id;
  const tier = d.tier || lrTierOf(kind, id);
  out.push({key:`${kind}/${id}#${d.sec}`, ref:`${kind}/${id}`, kind, id, sec:d.sec, title:d.title, area:d.area, module:d.module || '', level:d.level || '', tier,
    spoiler:!!d.spoiler, text, code:d.code || '', ver:tkHash(d.title + '|' + text + '|' + (d.code || ''))});
}
export function tkCollect(){
  const out = [];
  /* Python and Java courses */
  ['py', 'java'].forEach(lg=> lrMod('course').coAll(lg).forEach(({l, c})=>{
    const t = l.name || l.title, area = 'programming', module = (lg==='py' ? 'Python' : 'Java') + ' · ' + c.title;
    tkAdd(out, {kind:'lesson', id:l.id, sec:'idea', title:t, area, module, level:c.level, text:tkJoin(l.title, l.idea, l.analogy ? 'Analogy: ' + l.analogy : '', l.recap), code:l.code});
    if(l.check && l.check.q) tkAdd(out, {kind:'lesson', id:l.id, sec:'check', title:t, area, module, level:c.level, text:tkJoin('Check yourself: ' + l.check.q, l.check.why), code:l.check.code || ''});
  }));
  lrMod('course').ALL_PROBLEMS.forEach(p=>{
    tkAdd(out, {kind:'problem', id:p.id, sec:'problem', title:p.title, area:'programming', module:'Python practice', level:p.level, text:tkJoin(p.story, p.keywords)});
    tkAdd(out, {kind:'problem', id:p.id, sec:'approach', title:p.title, area:'programming', module:'Python practice', level:p.level, text:tkJoin('Approach: ' + p.approach, p.hints), code:p.solution, spoiler:true});
  });
  /* DSA lessons */
  lrMod('dsa').DSA_LESSONS.forEach(L=>{
    const m = (lrMod('dsa').dsModOf(L.id) || {}).title || 'DSA', base = {kind:'dsa', id:L.id, title:L.title, area:'dsa', module:'DSA · ' + m, level:L.level};
    tkAdd(out, Object.assign({sec:'idea', text:tkJoin(L.what, L.need, L.analogy ? 'Analogy: ' + L.analogy : '', L.idea)}, base));
    tkAdd(out, Object.assign({sec:'how', text:tkJoin('How it works:', L.how, L.problem ? 'Problem it solves: ' + L.problem : '', L.natural ? 'The first idea: ' + L.natural : '', L.limit ? 'Where that breaks: ' + L.limit : '')}, base));
    if(L.cost || L.cheat) tkAdd(out, Object.assign({sec:'cost', text:tkJoin(L.cheat && L.cheat.time ? 'Time: ' + L.cheat.time : '', L.cheat && L.cheat.space ? 'Space: ' + L.cheat.space : '', L.cost && L.cost.derive, L.cost && L.cost.space)}, base));
    if(L.cheat) tkAdd(out, Object.assign({sec:'use', text:tkJoin(L.cheat.use ? 'Use it when: ' + L.cheat.use : '', L.cheat.spot ? 'How to spot it: ' + L.cheat.spot : '', L.cheat.mistakes ? ['Common mistakes:', L.cheat.mistakes] : '')}, base));
  });
  /* Important 150 */
  lrMod('i150').I150.forEach(p=>{
    const base = {kind:'i150', id:p.id, title:p.title, area:'dsa', module:'Important 150 · ' + lrMod('i150').IV_TOPIC[p.topic].title, level:p.level};
    tkAdd(out, Object.assign({sec:'problem', text:tkJoin(p.story, 'Pattern: ' + p.pattern, 'Rules: ' + p.rules.join('; '), 'Signature: ' + p.sig)}, base));
    tkAdd(out, Object.assign({sec:'approach', spoiler:true, text:tkJoin(p.natural ? 'First idea: ' + p.natural : '', 'Approach: ' + p.idea, p.steps, `Time ${p.time}, space ${p.space}.`, p.help && p.help.time_why, p.help && p.help.space_why), code:p.py}, base));
    if(p.mistakes && p.mistakes.length) tkAdd(out, Object.assign({sec:'mistakes', text:tkJoin('Common mistakes:', p.mistakes)}, base));
  });
  /* System Design concepts and problems */
  Object.values(lrMod('sd').SD_CONCEPTS).forEach(C=>{
    const base = {kind:'sd', id:C.id, title:C.title, area:'system-design', module:'System Design · concept', level:''}, L = C.learn || {};
    tkAdd(out, Object.assign({sec:'idea', text:tkJoin(C.focus, C.summary, C.analogy ? 'Analogy: ' + C.analogy : '', L.idea)}, base));
    if(L.how || L.key) tkAdd(out, Object.assign({sec:'how', text:tkJoin(L.how_intro, L.how, L.key, L.numbers)}, base));
    if(L.choose || L.tradeoffs) tkAdd(out, Object.assign({sec:'tradeoffs', text:tkJoin(L.choose, L.tradeoffs)}, base));
    if(L.interview) tkAdd(out, Object.assign({sec:'interview', text:tkJoin('In an interview:', L.interview)}, base));
  });
  /* From one server to millions of users: one passage per stage (12d-evolution.js) */
  if(typeof lrMaybe('sd').EVO_STAGES!=='undefined') lrMod('sd').EVO_STAGES.forEach((S, i)=> tkAdd(out, {kind:'sd', id:'evolution', sec:'stage-' + S.id, title:`From one server to millions of users, step ${i + 1}: ${S.title}`,
    area:'system-design', module:'System Design · evolution track', level:'', text:tkJoin(`What changed: ${S.change}`, `Why: ${S.why}`, `What it buys: ${S.buys}.`, `What breaks next: ${S.next}`)}));
  Object.values(lrMod('sd').SD_PROBLEMS).forEach(P=>{
    const base = {kind:'sd', id:P.id, title:P.title, area:'system-design', module:'System Design · problem', level:P.level}, W = P.walk || {}, A = P.arch || {};
    tkAdd(out, Object.assign({sec:'idea', text:tkJoin(P.focus, P.summary, P.analogy ? 'Analogy: ' + P.analogy : '', W.req)}, base));
    if(W.hld || W.store || W.api) tkAdd(out, Object.assign({sec:'design', spoiler:true, text:tkJoin(W.entities, W.api, W.store, W.hld)}, base));
    if(W.deep || W.tradeoffs) tkAdd(out, Object.assign({sec:'deep', spoiler:true, text:tkJoin(W.deep, W.tradeoffs, A.takeaways, A.risk)}, base));
  });
  lrMod('build').CH_DATA.forEach(C=>{
    const base = {kind:'build', id:C.id, title:C.title, area:'system-design', module:'Architecture Playground', level:C.level};
    tkAdd(out, Object.assign({sec:'brief', text:tkJoin(C.brief, 'Must do: ' + C.functional.join(' '), 'Must hold: ' + C.nonfunctional.join(' '), 'Concepts: ' + (C.concepts || []).join(', '))}, base));
    tkAdd(out, Object.assign({sec:'reference', spoiler:true, text:tkJoin('Reference design: ' + C.reference.summary, C.reference.decisions, 'Trade-offs:', C.reference.tradeoffs)}, base));
  });
  /* interview questions */
  lrMod('interview').IQ_DATA.forEach(T=> T.q.forEach(Q=>{
    const base = {kind:'iq', id:Q.id, title:Q.q.replace(/`/g, ''), area:{py:'programming', java:'programming', dsa:'dsa', sd:'system-design', sql:'databases', nosql:'databases', ml:'ml', aisd:'system-design'}[T.key] || 'interview', module:'Interview · ' + T.title, level:Q.level};
    tkAdd(out, Object.assign({sec:'answer', spoiler:true, text:tkJoin(Q.answer, 'Key points: ' + Q.points.join('; '), Q.trap ? 'Common trap: ' + Q.trap : '', Q.follow ? 'Likely follow-up: ' + Q.follow : ''), code:Q.code || ''}, base));
  }));
  /* glossaries: one passage per term, opened through the lesson area that uses it */
  SD_GLOSSARY.forEach(g=> tkAdd(out, {kind:'term', id:'sd:' + g.term.toLowerCase(), sec:'term', title:g.term, area:'system-design', module:'System Design glossary', text:g.term + ': ' + g.means, tier:'free'}));
  lrMod('course').COURSE_WORDS.forEach(g=> tkAdd(out, {kind:'term', id:'co:' + g.term.toLowerCase(), sec:'term', title:g.term, area:'programming', module:'Course glossary', text:g.term + ': ' + g.means, tier:'free'}));
  /* modules from the learning catalog: each passage is {id, sec, title, text, code?, level?, tier?, spoiler?, ref?} */
  let extra = 0;
  CATALOG.forEach(t=>{
    if(typeof t.kb!=='function') return;
    let items = []; try{ items = t.kb() || []; }catch(e){ console.warn('Tony could not index ' + t.id + ': ' + e.message); return; }
    items.forEach(x=>{ const n = out.length; tkAdd(out, {kind:'track', id:t.id + ':' + x.id, sec:x.sec || 'idea', title:x.title, area:t.area, module:t.title, level:x.level || '', text:x.text, code:x.code, spoiler:x.spoiler, tier:x.tier || t.tier || 'free'});   /* no access decision locks SQL or ML yet (owner, 2026-12-09): free unless the track says otherwise */
      if(out.length > n){ out[n].open = x.open || null; extra++; } });
  });
  TK.extra = extra;
  return out;
}

/* word weights for search: title words x3, text x1, module x0.5, the first 80 code words x0.3 (BM25 below) */
export function tkIndex(docs){
  const df = new Map(), lens = [];
  const tf = docs.map(d=>{
    const m = new Map();
    d.tt = [...new Set(tkTokens(d.title))];
    const bump = (w, n)=> m.set(w, (m.get(w) || 0) + n);
    tkTokens(d.title).forEach(w=> bump(w, 3));
    tkTokens(d.text).forEach(w=> bump(w, 1));
    tkTokens(d.module).forEach(w=> bump(w, 0.5));
    if(d.code) tkTokens(d.code).slice(0, 80).forEach(w=> bump(w, 0.3));
    let len = 0; m.forEach(v=> len += v); lens.push(len);
    m.forEach((v, w)=> df.set(w, (df.get(w) || 0) + 1));
    return m;
  });
  const avg = lens.reduce((a, b)=> a + b, 0) / Math.max(1, lens.length);
  return {tf, df, lens, avg, N:docs.length};
}
export function tkBuild(){
  const docs = tkCollect();
  TK.docs = docs; TK.idx = tkIndex(docs);
  TK.ver = tkHash(docs.map(d=> d.ver).join(''));
  TK.cat = CATALOG.length;
}

/* ---------- the library built ahead of time (Phase 2) ----------
   Collecting the passages needs every track's data, so Tony used to bring every track (2.1 MB). Now
   tools/tony_index.cjs runs tkExport() once on the built site and writes content/tony/index.json; build.py ships the
   search part as the small "tony-idx" bundle (LR_TONY_IDX) and the passage text as "tony-t<n>" bundles, fetched only
   when an answer quotes a passage from them (tkWithText). Weights are stored x10 (exact: they are sums of 3, 1, 0.5
   and 0.3). ver covers everything, so check_tony can tell when the file no longer matches the lessons. */
export function tkExport(){
  const docs = tkCollect(), I = tkIndex(docs);
  const terms = [...I.df.keys()].sort((a, b)=> I.df.get(b) - I.df.get(a) || (a < b ? -1 : 1)), at = new Map(terms.map((w, i)=> [w, i]));
  const tf = I.tf.map(m=>{ let last = 0; return [...m].map(([w, v])=> [at.get(w), Math.round(v * 10)]).sort((a, b)=> a[0] - b[0])
    .map(([t, v])=>{ const s = (t - last).toString(36) + (v===10 ? '' : '*' + v.toString(36)); last = t; return s; }).join(' '); });
  const out = {terms, docs:docs.map(d=> [d.kind, d.id, d.sec, d.title, d.area, d.module, d.level, d.tier, d.spoiler ? 1 : 0, d.open ? 1 : 0]), tf, text:docs.map(d=> d.code ? [d.text, d.code] : [d.text]), extra:TK.extra};
  out.ver = tkHash(JSON.stringify(out));
  return out;
}
export const TK_TEXT = [];   /* passage text by doc number, filled by the tony-t<n> bundles (lrTonyText) */
/* ids: the passages' numbers (build.py tony_parts; a number is the first of consecutive passages, as before) */
export function lrTonyText(ids, rows){ rows.forEach((r, j)=>{ const n = Array.isArray(ids) ? ids[j] : ids + j; TK_TEXT[n] = r; const d = TK.docs && TK.docs[n]; if(d && TK.fromIdx){ d.text = r[0]; d.code = r[1] || ''; } }); }
export function tkFromIdx(X){
  const docs = X.docs.map(([kind, id, sec, title, area, module, level, tier, spoiler, open], i)=>{
    const d = {key:`${kind}/${id}#${sec}`, ref:`${kind}/${id}`, kind, id, sec, title, area, module, level, tier, spoiler:!!spoiler, open:open ? true : null, n:i};
    if(TK_TEXT[i]){ d.text = TK_TEXT[i][0]; d.code = TK_TEXT[i][1] || ''; }
    return d;
  });
  const df = new Map(), lens = [];
  const tf = X.tf.map((row, i)=>{
    const m = new Map(); let t = 0, len = 0;
    if(row) row.split(' ').forEach(x=>{ const [a, b] = x.split('*'); t += parseInt(a, 36); const v = (b ? parseInt(b, 36) : 10) / 10; m.set(X.terms[t], v); len += v; });
    m.forEach((v, w)=> df.set(w, (df.get(w) || 0) + 1));
    docs[i].tt = [...new Set(tkTokens(docs[i].title))];
    lens.push(len);
    return m;
  });
  TK.docs = docs; TK.idx = {tf, df, lens, avg:lens.reduce((a, b)=> a + b, 0) / Math.max(1, lens.length), N:docs.length};
  TK.ver = X.ver; TK.extra = X.extra; TK.fromIdx = true; TK.cat = -1;
}
/* the text bundle that holds passage n: tony-t<k> for free passages, tony-q<k> (p/, Full Access only) for premium ones */
export const tkShardOf = n=> { const c = LR_TONY_IDX.shard[n]; return c >= 'a' ? 'tony-q' + (c.charCodeAt(0) - 97) : 'tony-t' + c; };
/* A passage's text and code. Not here yet: the passage's text bundle is noted in TK.want and '' is returned, so
   tkWithText can fetch what was missing and ask again. Same for a track's own data (tkNeedB). */
export function tkText(d){ if(d.text===undefined){ (TK.want = TK.want || new Set()).add(tkShardOf(d.n)); return ''; } return d.text; }
export function tkCode(d){ return d.text===undefined ? (tkText(d), '') : d.code || ''; }
export function tkNeedB(b){ if(lrHas(b)) return true; (TK.want = TK.want || new Set()).add(b); return false; }
/* run an answer, fetch what it found missing, run it again (at most twice): answers stay plain functions */
export async function tkWithText(fn, onWait){
  for(let i = 0; i < 3; i++){
    TK.want = new Set();
    const r = fn();
    if(!TK.want.size) return r;
    if(onWait) onWait();
    await Promise.all([...TK.want].map(lrNeed));
  }
  TK.want = new Set();
  return fn();
}
/* rebuild when a catalog module registers after the first search (no index built ahead: the one-file page in tests) */
export function tkReady(){
  if(typeof LR_TONY_IDX!=='undefined' && LR_TONY_IDX){ if(!TK.docs) tkFromIdx(LR_TONY_IDX); return TK; }
  if(!TK.docs || TK.cat!==CATALOG.length) tkBuild();
  return TK;
}
/* search: [{doc, score}] best first. opts: {k, kinds, areas, ref, spoilers (default true), refs: one passage per ref} */
export function tkSearch(q, opts={}){
  tkReady();
  const {k = 6, kinds, areas, spoilers = true, perRef = 1, near, secBoost} = opts;
  q = tkFrame(q);
  const words = tkTokens(q), extra = tkTokens(tkExpand(q).join(' ')), split = new Map();
  /* a word the library never uses may be two words run together: "quicksort" -> "quick" + "sort" */
  words.slice().forEach(w=>{ if(TK.idx.df.has(w) || w.length < 7) return;
    for(let i = 3; i <= w.length - 3; i++){ const a = w.slice(0, i), b = tkStem(w.slice(i)); if(TK.idx.df.has(a) && TK.idx.df.has(b)){ split.set(w, [a, b]); break; } } });
  if(!words.length && !extra.length) return [];
  const I = TK.idx, k1 = 1.2, b = 0.75, W = new Map();
  words.forEach(w=> W.set(w, (W.get(w) || 0) + 1));
  /* the two halves of a split word count for less than a word the question really used: "blockchain" is not "block" + "chain" */
  split.forEach(([a, b2])=> [a, b2].forEach(x=> W.set(x, (W.get(x) || 0) + 0.6)));
  /* the question's own words with their weight; a word the library never uses weighs the most */
  const QF = tkFlat(q);
  const QW = [...new Set(tkTokens(q))].map(w=>{ const n = I.df.get(w) || 0; return [w, Math.log(1 + (I.N - n + 0.5) / (n + 0.5)), split.get(w)]; }), QT = QW.reduce((a, x)=> a + x[1], 0);
  /* the share of the question in words the library never uses at all ("quantum", "sourdough") */
  const QU = QT ? QW.reduce((a, x)=> a + (I.df.has(x[0]) ? 0 : x[2] ? x[1] / 2 : x[1]), 0) / QT : 0;
  extra.forEach(w=>{ if(!W.has(w)) W.set(w, 0.45); });
  const scored = [];
  TK.docs.forEach((d, i)=>{
    if(kinds && !kinds.includes(d.kind)) return;
    if(areas && !areas.includes(d.area)) return;
    if(!spoilers && d.spoiler) return;
    if(!lrCanSee(d.kind, d.id, d.tier)) return;
    const tf = I.tf[i]; let s = 0;
    W.forEach((qw, w)=>{
      const f = tf.get(w); if(!f) return;
      const n = I.df.get(w), idf = Math.log(1 + (I.N - n + 0.5) / (n + 0.5));
      s += qw * idf * (f * (k1 + 1)) / (f + k1 * (1 - b + b * I.lens[i] / I.avg));
    });
    if(!s) return;
    /* a whole-phrase match in the title is a strong signal for "what is X" questions */
    const tl = d.title.toLowerCase(), ql = String(q).toLowerCase(), tn = tkFlat(tl);
    if(tn.length > 3 && (' ' + QF + ' ').includes(' ' + tn + ' ')) s *= 1.6;
    /* title words the question uses (LR-FUNC-006): "level order traversal of a binary tree" names the lesson
       "Level-order traversal" word for word, while a problem that only teaches it in its text does not */
    if(d.tt.length){ let m = 0; d.tt.forEach(w=>{ m += W.has(w) ? (W.get(w) >= 1 ? 1 : 0.5) : 0; }); s *= 1 + 0.9 * m / d.tt.length; }
    /* teaching passages lead; a practice problem, an Important 150 problem or an interview answer follows the lesson
       that teaches its idea, unless the question names that problem (the title boost above) */
    s *= TK_KIND_PRIOR[d.kind] || 1;
    if(near && d.ref===near) s *= 1.5;
    /* glossary entries are one line, which BM25 favours; they lead only when the question names the term itself */
    if(d.kind==='term' && !tkTermAsked(ql, tl)) s *= 0.55;
    /* interview answers are summaries of what the lessons teach, and every new module adds a bank of them; the
       teaching passage should lead and the answer follow (within interview-only searches the order is unchanged) */
    if(secBoost && secBoost[d.sec]) s *= secBoost[d.sec];
    /* how much of the question this passage speaks to: the share of the question's own words (weighted by how rare
       they are in the library) that it contains. Under TK_COVER the library has no passage on the question. */
    let have = 0; QW.forEach(([w, idf, parts])=>{ if(tf.has(w)) have += idf; else if(parts && tf.has(parts[0]) && tf.has(parts[1])) have += d.tt.join(' ').includes(parts.join(' ')) ? idf : idf / 2; });
    const cover = QT ? have / QT : 0;
    s *= 0.4 + 0.6 * cover;
    scored.push({doc:d, score:s, cover, unknown:QU});
  });
  scored.sort((a, c)=> c.score - a.score);
  const seen = new Map(), out = [];
  for(const r of scored){
    const n = seen.get(r.doc.ref) || 0; if(n >= perRef) continue;
    seen.set(r.doc.ref, n + 1); out.push(r); if(out.length >= k) break;
  }
  return out;
}
/* the words that frame a question are not what it is about: "explain big o notation", "what does static mean in java" */
export const tkFrame = q=> String(q).replace(/\bwhat does (.{1,60}?) mean\b/i, '$1').replace(/\b(explain|describe|tell me (more )?about|can you|could you|please|i want to know|help me understand)\b/gi, ' ');
export const tkFlat = s=> String(s).toLowerCase().replace(/[^a-z0-9+#]+/g, ' ').trim();
/* Does the library hold an answer to this question? (LR2-FUNC-003) Ranking alone is relative: the best of 3,800
   passages is always "the best", even for "tell me about quantum computing". A hit counts only when it scores
   well in absolute terms AND contains most of the question's own words (cover, weighted by rarity), and the question
   is not mostly words the library never uses. Measured on tests/tony/retrieval.json: every labelled question passes,
   every out-of-library question there fails. */
export const TK_FLOOR = {score:11, cover:0.5, strong:16, strongCover:0.35, unknown:0.25};
export function tkCovered(h){
  if(!h || h.unknown >= TK_FLOOR.unknown) return false;
  return h.score >= TK_FLOOR.score && h.cover >= TK_FLOOR.cover || h.score >= TK_FLOOR.strong && h.cover >= TK_FLOOR.strongCover;
}
/* Phase 3 tried a third reply between an answer and "not covered" ("unsure": score >= 11, cover >= 0.4, the closest
   items offered without a quote). It helped on the developer's questions and not on the sealed set 3 (0 of the 84
   refused supported questions moved, 3 outside questions moved out of "not covered"), so it was taken out again
   (final-audit/phase3/tony-eval/). */
/* Not a study question at all: a request to do something in the world ("book me a flight", "send an email to my
   boss", "write me a poem") or small talk about the learner or Tony. Words of the lessons can match these ("book",
   "email", "order"), so they are refused before the library is searched. */
export const TK_NOT_STUDY = [
  /^\s*(please\s+)?(book|order|buy|call|text|remind|get)\s+(me|us|my)\b|^\s*(please\s+)?book\s+(an?\s+)?(flight|hotel|room|ticket|taxi|cab|appointment|seat|table for)\b/i,
  /^\s*(please\s+)?translate\s+(this|that|it|the following)\b|^\s*(please\s+)?translate\b.*\binto\s+(english|spanish|french|german|hindi|telugu|tamil|chinese|japanese|italian|portuguese|arabic|russian|korean)\b/i,
  /^\s*(please\s+)?send\s+(an?\s+|my\s+)?(email|message|text|sms)\s+to\b/i,
  /^\s*(please\s+)?(write|draft|compose|make|create|plan)\s+(me\s+)?(an?\s+|my\s+)?(poem|story|song|essay|joke|letter|cover letter|resume|cv|email|speech|workout|meal|diet|recipe|tweet)\b/i,
  /^\s*(please\s+)?summari[sz]e\s+(this|that|my|the attached)\s+(pdf|article|email|document|paragraph|text|news|book|video|page|file)\b/i,
  /\btell me a joke\b|\b(can|will|would) you be my\b|\bare you (an? )?(human|real|alive|robot|person|better than)\b|\bwhat'?s my name\b|\bdo you (like|love|enjoy)\b|\bwhat is your (favourite|favorite)\b/i,
  /\bi\s*('m|\s+am|\s+feel|\s+am feeling|'m feeling)\s+(so\s+|really\s+|very\s+)?(bored|tired|sleepy|hungry|nervous|stressed)\b/i,
];
export const tkNotStudy = q=> TK_NOT_STUDY.some(re=> re.test(String(q)));
export function tkTermAsked(ql, tl){ const core = ql.replace(/^\s*(what('s| is| are)|define|meaning of|explain)\s+(an?\s+|the\s+)?/, '').replace(/[?.!]+\s*$/, '').trim(); return core===tl || core===tl + 's' || core + 's'===tl; }
/* every passage of one item, e.g. tkOf('dsa/binary-search') */
export function tkOf(ref){ tkReady(); return TK.docs.filter(d=> d.ref===ref && lrCanSee(d.kind, d.id, d.tier)); }

/* what a source opens, its label, and whether it still exists (Tony never links an address that is not real) */
export function tkOpen(ref){
  const [kind, ...rest] = ref.split('/'), id = rest.join('/');
  if(kind==='iq'){
    if(typeof lrMaybe('interview').IQ_BY!=='undefined' && lrMod('interview').IQ_BY[id]) return {t:lrMod('interview').IQ_BY[id].q.replace(/`/g, ''), go:()=>{ lrMod('interview').iq.topic = lrMod('interview').IQ_BY[id].topic; setMode('interview'); iqOpen(id); }};
    /* the interview bank is not loaded: the passage's title, and the question opens once its bundle is here */
    const d = TK.docs && TK.docs.find(x=> x.ref===ref);
    return d ? {t:d.title, go:()=> lrWith('interview', ()=>{ if(lrMod('interview').IQ_BY[id]){ lrMod('interview').iq.topic = lrMod('interview').IQ_BY[id].topic; setMode('interview'); iqOpen(id); } })} : null;
  }
  if(kind==='term') return null;
  if(kind==='track'){ const tid = id.split(':')[0], d = TK.docs && TK.docs.find(x=> x.ref===ref), t = CATALOG.find(x=> x.id===tid); if(!t) return null;
    return {t:d ? d.title : t.title, go:()=>{ if(d && typeof d.open==='function') return d.open(); if(d && d.open) return tkOpenTrackItem(t, id); lrOpenTrack(tid); }}; }
  return cxRef(kind, id);
}
/* a catalog passage that opens a place inside its track: load the track, then ask it (kb()) where that is */
export function tkOpenTrackItem(t, id){
  /* kbOpen(item id) opens a passage's place from its id alone: kb() reads every lesson's text, which a track split
     into per-lesson bundles (build.py heavy_split) has not downloaded */
  const go = ()=>{ if(typeof t.kbOpen==='function' && t.kbOpen(id.slice(t.id.length + 1))) return;
    let items = []; try{ items = t.kb() || []; }catch(e){}
    const x = items.find(x=> t.id + ':' + x.id===id); if(x && typeof x.open==='function') x.open(); else lrOpenTrack(t.id); };
  const b = LR_BUNDLES && t.bundle; return b ? lrWith(b, go) : (typeof t.kb==='function' ? go() : lrOpenTrack(t.id));
}
export const TK_KIND_PRIOR = {iq:0.8, problem:0.8, i150:0.85, build:0.95};
export const TK_KIND_NAME = {lesson:'Lesson', problem:'Practice problem', dsa:'DSA lesson with simulation', i150:'Important 150', sd:'System Design', build:'Playground challenge', iq:'Interview question', term:'Glossary', track:'Lesson'};

window.LR_TONY_KB = { export: tkExport, withText: tkWithText, search: tkSearch, covered: tkCovered, notStudy: tkNotStudy, floor: TK_FLOOR, ready: tkReady, of: tkOf, open: tkOpen, tokens: tkTokens, get version(){ return tkReady().ver; }, get size(){ return tkReady().docs.length; } };
