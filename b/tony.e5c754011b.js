"use strict";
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

const TK = {docs:null, idx:null, ver:'', extra:0};
/* FNV-1a, for short content versions */
function tkHash(s){ let h = 0x811c9dc5; for(let i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(36); }
const tkJoin = (...a)=> a.flat(Infinity).filter(x=> x!=null && x!=='').map(x=> typeof x==='string' ? x : typeof x==='number' ? String(x) : '').filter(Boolean).join('\n');
const tkStrip = s=> String(s || '').replace(/<[^>]+>/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/[ \t]+/g, ' ').trim();

/* the areas Tony knows, in the catalog's words; module is the finer label shown on a source chip */
function tkAdd(out, d){
  const text = tkStrip(d.text); if(!text) return;
  const kind = d.kind, id = d.id;
  const tier = d.tier || lrTierOf(kind, id);
  out.push({key:`${kind}/${id}#${d.sec}`, ref:`${kind}/${id}`, kind, id, sec:d.sec, title:d.title, area:d.area, module:d.module || '', level:d.level || '', tier,
    spoiler:!!d.spoiler, text, code:d.code || '', ver:tkHash(d.title + '|' + text + '|' + (d.code || ''))});
}
function tkCollect(){
  const out = [];
  /* Python and Java courses */
  ['py', 'java'].forEach(lg=> coAll(lg).forEach(({l, c})=>{
    const t = l.name || l.title, area = 'programming', module = (lg==='py' ? 'Python' : 'Java') + ' · ' + c.title;
    tkAdd(out, {kind:'lesson', id:l.id, sec:'idea', title:t, area, module, level:c.level, text:tkJoin(l.title, l.idea, l.analogy ? 'Analogy: ' + l.analogy : '', l.recap), code:l.code});
    if(l.check && l.check.q) tkAdd(out, {kind:'lesson', id:l.id, sec:'check', title:t, area, module, level:c.level, text:tkJoin('Check yourself: ' + l.check.q, l.check.why), code:l.check.code || ''});
  }));
  ALL_PROBLEMS.forEach(p=>{
    tkAdd(out, {kind:'problem', id:p.id, sec:'problem', title:p.title, area:'programming', module:'Python practice', level:p.level, text:tkJoin(p.story, p.keywords)});
    tkAdd(out, {kind:'problem', id:p.id, sec:'approach', title:p.title, area:'programming', module:'Python practice', level:p.level, text:tkJoin('Approach: ' + p.approach, p.hints), code:p.solution, spoiler:true});
  });
  /* DSA lessons */
  DSA_LESSONS.forEach(L=>{
    const m = (dsModOf(L.id) || {}).title || 'DSA', base = {kind:'dsa', id:L.id, title:L.title, area:'dsa', module:'DSA · ' + m, level:L.level};
    tkAdd(out, Object.assign({sec:'idea', text:tkJoin(L.what, L.need, L.analogy ? 'Analogy: ' + L.analogy : '', L.idea)}, base));
    tkAdd(out, Object.assign({sec:'how', text:tkJoin('How it works:', L.how, L.problem ? 'Problem it solves: ' + L.problem : '', L.natural ? 'The first idea: ' + L.natural : '', L.limit ? 'Where that breaks: ' + L.limit : '')}, base));
    if(L.cost || L.cheat) tkAdd(out, Object.assign({sec:'cost', text:tkJoin(L.cheat && L.cheat.time ? 'Time: ' + L.cheat.time : '', L.cheat && L.cheat.space ? 'Space: ' + L.cheat.space : '', L.cost && L.cost.derive, L.cost && L.cost.space)}, base));
    if(L.cheat) tkAdd(out, Object.assign({sec:'use', text:tkJoin(L.cheat.use ? 'Use it when: ' + L.cheat.use : '', L.cheat.spot ? 'How to spot it: ' + L.cheat.spot : '', L.cheat.mistakes ? ['Common mistakes:', L.cheat.mistakes] : '')}, base));
  });
  /* Important 150 */
  I150.forEach(p=>{
    const base = {kind:'i150', id:p.id, title:p.title, area:'dsa', module:'Important 150 · ' + IV_TOPIC[p.topic].title, level:p.level};
    tkAdd(out, Object.assign({sec:'problem', text:tkJoin(p.story, 'Pattern: ' + p.pattern, 'Rules: ' + p.rules.join('; '), 'Signature: ' + p.sig)}, base));
    tkAdd(out, Object.assign({sec:'approach', spoiler:true, text:tkJoin(p.natural ? 'First idea: ' + p.natural : '', 'Approach: ' + p.idea, p.steps, `Time ${p.time}, space ${p.space}.`, p.help && p.help.time_why, p.help && p.help.space_why), code:p.py}, base));
    if(p.mistakes && p.mistakes.length) tkAdd(out, Object.assign({sec:'mistakes', text:tkJoin('Common mistakes:', p.mistakes)}, base));
  });
  /* System Design concepts and problems */
  Object.values(SD_CONCEPTS).forEach(C=>{
    const base = {kind:'sd', id:C.id, title:C.title, area:'system-design', module:'System Design · concept', level:''}, L = C.learn || {};
    tkAdd(out, Object.assign({sec:'idea', text:tkJoin(C.focus, C.summary, C.analogy ? 'Analogy: ' + C.analogy : '', L.idea)}, base));
    if(L.how || L.key) tkAdd(out, Object.assign({sec:'how', text:tkJoin(L.how_intro, L.how, L.key, L.numbers)}, base));
    if(L.choose || L.tradeoffs) tkAdd(out, Object.assign({sec:'tradeoffs', text:tkJoin(L.choose, L.tradeoffs)}, base));
    if(L.interview) tkAdd(out, Object.assign({sec:'interview', text:tkJoin('In an interview:', L.interview)}, base));
  });
  /* From one server to millions of users: one passage per stage (12d-evolution.js) */
  if(typeof EVO_STAGES!=='undefined') EVO_STAGES.forEach((S, i)=> tkAdd(out, {kind:'sd', id:'evolution', sec:'stage-' + S.id, title:`From one server to millions of users, step ${i + 1}: ${S.title}`,
    area:'system-design', module:'System Design · evolution track', level:'', text:tkJoin(`What changed: ${S.change}`, `Why: ${S.why}`, `What it buys: ${S.buys}.`, `What breaks next: ${S.next}`)}));
  Object.values(SD_PROBLEMS).forEach(P=>{
    const base = {kind:'sd', id:P.id, title:P.title, area:'system-design', module:'System Design · problem', level:P.level}, W = P.walk || {}, A = P.arch || {};
    tkAdd(out, Object.assign({sec:'idea', text:tkJoin(P.focus, P.summary, P.analogy ? 'Analogy: ' + P.analogy : '', W.req)}, base));
    if(W.hld || W.store || W.api) tkAdd(out, Object.assign({sec:'design', spoiler:true, text:tkJoin(W.entities, W.api, W.store, W.hld)}, base));
    if(W.deep || W.tradeoffs) tkAdd(out, Object.assign({sec:'deep', spoiler:true, text:tkJoin(W.deep, W.tradeoffs, A.takeaways, A.risk)}, base));
  });
  CH_DATA.forEach(C=>{
    const base = {kind:'build', id:C.id, title:C.title, area:'system-design', module:'Architecture Playground', level:C.level};
    tkAdd(out, Object.assign({sec:'brief', text:tkJoin(C.brief, 'Must do: ' + C.functional.join(' '), 'Must hold: ' + C.nonfunctional.join(' '), 'Concepts: ' + (C.concepts || []).join(', '))}, base));
    tkAdd(out, Object.assign({sec:'reference', spoiler:true, text:tkJoin('Reference design: ' + C.reference.summary, C.reference.decisions, 'Trade-offs:', C.reference.tradeoffs)}, base));
  });
  /* interview questions */
  IQ_DATA.forEach(T=> T.q.forEach(Q=>{
    const base = {kind:'iq', id:Q.id, title:Q.q.replace(/`/g, ''), area:{py:'programming', java:'programming', dsa:'dsa', sd:'system-design', sql:'databases', nosql:'databases', ml:'ml', aisd:'system-design'}[T.key] || 'interview', module:'Interview · ' + T.title, level:Q.level};
    tkAdd(out, Object.assign({sec:'answer', spoiler:true, text:tkJoin(Q.answer, 'Key points: ' + Q.points.join('; '), Q.trap ? 'Common trap: ' + Q.trap : '', Q.follow ? 'Likely follow-up: ' + Q.follow : ''), code:Q.code || ''}, base));
  }));
  /* glossaries: one passage per term, opened through the lesson area that uses it */
  SD_GLOSSARY.forEach(g=> tkAdd(out, {kind:'term', id:'sd:' + g.term.toLowerCase(), sec:'term', title:g.term, area:'system-design', module:'System Design glossary', text:g.term + ': ' + g.means, tier:'free'}));
  COURSE_WORDS.forEach(g=> tkAdd(out, {kind:'term', id:'co:' + g.term.toLowerCase(), sec:'term', title:g.term, area:'programming', module:'Course glossary', text:g.term + ': ' + g.means, tier:'free'}));
  /* modules from the learning catalog: each passage is {id, sec, title, text, code?, level?, tier?, spoiler?, ref?} */
  let extra = 0;
  CATALOG.forEach(t=>{
    if(typeof t.kb!=='function') return;
    let items = []; try{ items = t.kb() || []; }catch(e){ console.warn('Tony could not index ' + t.id + ': ' + e.message); return; }
    items.forEach(x=>{ const n = out.length; tkAdd(out, {kind:'track', id:t.id + ':' + x.id, sec:x.sec || 'idea', title:x.title, area:t.area, module:t.title, level:x.level || '', text:x.text, code:x.code, spoiler:x.spoiler, tier:x.tier || t.tier || 'premium'});
      if(out.length > n){ out[n].open = x.open || null; extra++; } });
  });
  TK.extra = extra;
  return out;
}

/* word weights for search: title words x3, text x1, module x0.5, the first 80 code words x0.3 (BM25 below) */
function tkIndex(docs){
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
function tkBuild(){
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
function tkExport(){
  const docs = tkCollect(), I = tkIndex(docs);
  const terms = [...I.df.keys()].sort((a, b)=> I.df.get(b) - I.df.get(a) || (a < b ? -1 : 1)), at = new Map(terms.map((w, i)=> [w, i]));
  const tf = I.tf.map(m=>{ let last = 0; return [...m].map(([w, v])=> [at.get(w), Math.round(v * 10)]).sort((a, b)=> a[0] - b[0])
    .map(([t, v])=>{ const s = (t - last).toString(36) + (v===10 ? '' : '*' + v.toString(36)); last = t; return s; }).join(' '); });
  const out = {terms, docs:docs.map(d=> [d.kind, d.id, d.sec, d.title, d.area, d.module, d.level, d.tier, d.spoiler ? 1 : 0, d.open ? 1 : 0]), tf, text:docs.map(d=> d.code ? [d.text, d.code] : [d.text]), extra:TK.extra};
  out.ver = tkHash(JSON.stringify(out));
  return out;
}
const TK_TEXT = [];   /* passage text by doc number, filled by the tony-t<n> bundles (lrTonyText) */
function lrTonyText(start, rows){ rows.forEach((r, j)=>{ TK_TEXT[start + j] = r; const d = TK.docs && TK.docs[start + j]; if(d && TK.fromIdx){ d.text = r[0]; d.code = r[1] || ''; } }); }
function tkFromIdx(X){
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
/* the text bundle that holds passage n */
const tkShardOf = n=> { const S = LR_TONY_IDX.shards; let k = 0; while(k + 1 < S.length && S[k + 1] <= n) k++; return 'tony-t' + k; };
/* A passage's text and code. Not here yet: the passage's text bundle is noted in TK.want and '' is returned, so
   tkWithText can fetch what was missing and ask again. Same for a track's own data (tkNeedB). */
function tkText(d){ if(d.text===undefined){ (TK.want = TK.want || new Set()).add(tkShardOf(d.n)); return ''; } return d.text; }
function tkCode(d){ return d.text===undefined ? (tkText(d), '') : d.code || ''; }
function tkNeedB(b){ if(lrHas(b)) return true; (TK.want = TK.want || new Set()).add(b); return false; }
/* run an answer, fetch what it found missing, run it again (at most twice): answers stay plain functions */
async function tkWithText(fn, onWait){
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
function tkReady(){
  if(typeof LR_TONY_IDX!=='undefined' && LR_TONY_IDX){ if(!TK.docs) tkFromIdx(LR_TONY_IDX); return TK; }
  if(!TK.docs || TK.cat!==CATALOG.length) tkBuild();
  return TK;
}
/* search: [{doc, score}] best first. opts: {k, kinds, areas, ref, spoilers (default true), refs: one passage per ref} */
function tkSearch(q, opts={}){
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
const tkFrame = q=> String(q).replace(/\bwhat does (.{1,60}?) mean\b/i, '$1').replace(/\b(explain|describe|tell me (more )?about|can you|could you|please|i want to know|help me understand)\b/gi, ' ');
const tkFlat = s=> String(s).toLowerCase().replace(/[^a-z0-9+#]+/g, ' ').trim();
/* Does the library hold an answer to this question? (LR2-FUNC-003) Ranking alone is relative: the best of 3,800
   passages is always "the best", even for "tell me about quantum computing". A hit counts only when it scores
   well in absolute terms AND contains most of the question's own words (cover, weighted by rarity), and the question
   is not mostly words the library never uses. Measured on tests/tony/retrieval.json: every labelled question passes,
   every out-of-library question there fails. */
const TK_FLOOR = {score:11, cover:0.5, strong:16, strongCover:0.35, unknown:0.25};
function tkCovered(h){
  if(!h || h.unknown >= TK_FLOOR.unknown) return false;
  return h.score >= TK_FLOOR.score && h.cover >= TK_FLOOR.cover || h.score >= TK_FLOOR.strong && h.cover >= TK_FLOOR.strongCover;
}
function tkTermAsked(ql, tl){ const core = ql.replace(/^\s*(what('s| is| are)|define|meaning of|explain)\s+(an?\s+|the\s+)?/, '').replace(/[?.!]+\s*$/, '').trim(); return core===tl || core===tl + 's' || core + 's'===tl; }
/* every passage of one item, e.g. tkOf('dsa/binary-search') */
function tkOf(ref){ tkReady(); return TK.docs.filter(d=> d.ref===ref && lrCanSee(d.kind, d.id, d.tier)); }

/* what a source opens, its label, and whether it still exists (Tony never links an address that is not real) */
function tkOpen(ref){
  const [kind, ...rest] = ref.split('/'), id = rest.join('/');
  if(kind==='iq'){
    if(typeof IQ_BY!=='undefined' && IQ_BY[id]) return {t:IQ_BY[id].q.replace(/`/g, ''), go:()=>{ iq.topic = IQ_BY[id].topic; setMode('interview'); iqOpen(id); }};
    /* the interview bank is not loaded: the passage's title, and the question opens once its bundle is here */
    const d = TK.docs && TK.docs.find(x=> x.ref===ref);
    return d ? {t:d.title, go:()=> lrWith('interview', ()=>{ if(IQ_BY[id]){ iq.topic = IQ_BY[id].topic; setMode('interview'); iqOpen(id); } })} : null;
  }
  if(kind==='term') return null;
  if(kind==='track'){ const tid = id.split(':')[0], d = TK.docs && TK.docs.find(x=> x.ref===ref), t = CATALOG.find(x=> x.id===tid); if(!t) return null;
    return {t:d ? d.title : t.title, go:()=>{ if(d && typeof d.open==='function') return d.open(); if(d && d.open) return tkOpenTrackItem(t, id); lrOpenTrack(tid); }}; }
  return cxRef(kind, id);
}
/* a catalog passage that opens a place inside its track: load the track, then ask it (kb()) where that is */
function tkOpenTrackItem(t, id){
  const go = ()=>{ let items = []; try{ items = t.kb() || []; }catch(e){}
    const x = items.find(x=> t.id + ':' + x.id===id); if(x && typeof x.open==='function') x.open(); else lrOpenTrack(t.id); };
  const b = LR_BUNDLES && t.bundle; return b ? lrWith(b, go) : (typeof t.kb==='function' ? go() : lrOpenTrack(t.id));
}
const TK_KIND_PRIOR = {iq:0.8, problem:0.8, i150:0.85, build:0.95};
const TK_KIND_NAME = {lesson:'Lesson', problem:'Practice problem', dsa:'DSA lesson with simulation', i150:'Important 150', sd:'System Design', build:'Playground challenge', iq:'Interview question', term:'Glossary', track:'Lesson'};

window.LR_TONY_KB = { export: tkExport, withText: tkWithText, search: tkSearch, covered: tkCovered, floor: TK_FLOOR, ready: tkReady, of: tkOf, open: tkOpen, tokens: tkTokens, get version(){ return tkReady().ver; }, get size(){ return tkReady().docs.length; } };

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
function tbIntent(text, ctx={}){
  if(ctx.attach && ctx.attach.kind==='build') return 'review-design';
  for(const [k, re] of TB_RULES) if(re.test(text)) return k;
  if(ctx.attach && ctx.attach.kind==='i150') return 'review-code';
  return /```|\bdef |\bclass |public static|\bfor \(|=>/.test(text) ? 'review-code' : 'explain';
}
/* short definitional questions the library answers on its own, with no generation */
const tbShort = t=> t.trim().split(/\s+/).length <= 9;

/* ---------- 2/5. answers from the library ---------- */
function tbExcerpt(d, max=420){
  const x = tkText(d), t = x.length > max ? x.slice(0, max).replace(/\s+\S*$/, '') + '…' : x;   /* tkText: the text may still be on its way (33-tony-kb.js) */
  return t;
}
/* a library answer: the best passages, verbatim, each with its source. Spoilers stay out. */
/* Under the library's floor (tkCovered) there is no answer: {kind:'none', near} lists the closest things the site
   has, to open, and nothing is quoted as if it answered the question (LR2-FUNC-003). */
function tbLibrary(q, opts={}){
  const hits = tkSearch(q, Object.assign({k:3, spoilers:false, secBoost:{idea:1.5, term:1.3, how:1.1, cost:0.7, check:0.7, mistakes:0.8}}, opts));
  if(!tkCovered(hits[0])) return {kind:'none', near:tkSearch(q, {k:6}).filter(h=> h.cover >= 0.34 && tkOpen(h.doc.ref)).slice(0, 3).map(h=> ({ref:h.doc.ref, title:tkOpen(h.doc.ref).t, module:h.doc.module}))};
  const top = hits[0].score, keep = hits.filter(h=> h.score >= top * 0.55 && tkCovered(h)).slice(0, 3);
  return {kind:'library', parts:keep.map(h=> ({ref:h.doc.ref, title:h.doc.title, module:h.doc.module, sec:h.doc.sec, text:tbExcerpt(h.doc), code:h.doc.sec==='idea' && h.doc.kind==='lesson' ? tkCode(h.doc) : '', term:h.doc.kind==='term'})), conf:top};
}
/* complexity: the lessons and problems carry derived costs; quote one only when its title names what was asked
   ("merge sort" -> "Divide and conquer: merge sort"), a lesson before a problem. Otherwise there is no figure to
   quote, and the question goes to the library like any other (LR2-FUNC-003). */
const TB_COST_WORDS = /\b(time|space|complexity|complexities|big[- ]?o|how fast( is)?|runtime|running time|of|the|a|an|what('s| is)|for|in|on|does|do|is|it|its)\b/gi;
function tbNames(title, want){
  const tt = tkTokens(title), hit = w=> tt.some(t=> t===w || t.length >= 4 && w.length >= 4 && (t.startsWith(w) || w.startsWith(t)));
  return want.every(hit) ? tt.filter(t=> !want.some(w=> t===w || t.startsWith(w) || w.startsWith(t))).length : -1;
}
function tbComplexity(q){
  const subj = q.replace(TB_COST_WORDS, ' '), want = [...new Set(tkTokens(subj))];
  if(!want.length) return null;
  const named = tkSearch(subj, {k:40, perRef:4}).filter(h=> h.doc.sec==='cost' || (h.doc.kind==='i150' && h.doc.sec==='approach'))
    .map(h=>{ const t = h.doc.title, short = t.includes(':') ? t.slice(t.indexOf(':') + 1) : t, a = tbNames(short, want), b = tbNames(t, want);
      return {h, extra:a >= 0 ? a : b}; })
    .filter(x=> x.extra >= 0)
    .sort((x, y)=> x.extra - y.extra || (x.h.doc.kind==='dsa' ? 0 : 1) - (y.h.doc.kind==='dsa' ? 0 : 1) || y.h.score - x.h.score);
  if(!named.length) return null;
  const h = named[0].h, d = h.doc;
  if(d.kind==='i150'){ if(!tkNeedB('i150')) return null; const p = I150_BY[d.id]; return {kind:'library', parts:[{ref:d.ref, title:p.title, module:d.module, sec:'cost', text:`The site's best approach runs in ${p.time} time and ${p.space} space.` + (p.help && p.help.time_why ? ' ' + p.help.time_why : '') + (p.help && p.help.brute_time ? ` The first idea most people try is ${p.help.brute_time}.` : '')}], conf:h.score}; }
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
  /* the other tracks' own graded questions (LR2-FUNC-004): System Design concept checks, SQL concepts, Machine Learning lessons */
  Object.values(SD_CONCEPTS).forEach(C=> ((C.learn || {}).check || []).forEach((x, i)=>{ if(x.options && x.options.length > 1) out.push({id:`sd/${C.id}#${i}`, ref:'sd/' + C.id, title:C.title, area:'system-design', q:x.q, opts:x.options, a:x.answer, why:x.why}); }));
  if(typeof SQL_CONCEPTS!=='undefined') Object.values(SQL_CONCEPTS).forEach(C=> (C.quiz || []).forEach((x, i)=>{ if(x.opts && x.opts.length > 1) out.push({id:`track/sql:${C.id}:idea#${i}`, ref:`track/sql:${C.id}:idea`, title:C.title, area:'databases', q:x.q, opts:x.opts, a:x.a, why:x.why}); }));
  if(typeof ML_DATA!=='undefined') (ML_DATA.lessons || []).forEach(L=> (L.quiz || []).forEach((x, i)=>{ if(x.opts && x.opts.length > 1) out.push({id:`track/ml-course:${L.id}:idea#${i}`, ref:`track/ml-course:${L.id}:idea`, title:L.title, area:'ml', q:x.q, opts:x.opts, a:x.a, why:x.why}); }));
  ['py', 'java'].forEach(lg=> coAll(lg).forEach(({l})=>{ const c = l.check; if(c && c.options && c.options.length > 1) out.push({id:`lesson/${l.id}#check`, ref:'lesson/' + l.id, title:l.name || l.title, area:'programming', lang:lg, q:c.q, code:c.code || '', opts:c.options, a:c.answer, why:c.why}); }));
  return tbQuizPool.v = out;
}
/* pick n questions on a topic (by searching their lessons), skipping ones answered right recently */
function tbQuizPick(topic, n=5){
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
function tbQuizRight(x){ return typeof x.a==='number' ? x.a : Math.max(0, x.opts.indexOf(x.a)); }
function tbQuizLog(x, ok){ const L = cxJ(TB_QUIZ, {}); const o = L[x.id] || {n:0, w:0}; o.n++; if(!ok) o.w++; o.ok = ok; o.at = Date.now(); o.ref = x.ref; L[x.id] = o; store.set(TB_QUIZ, JSON.stringify(L)); }
/* weak spots: lessons whose questions were missed more than answered */
function tbWeak(){
  const L = cxJ(TB_QUIZ, {}), by = {};
  Object.values(L).forEach(o=>{ const b = by[o.ref] = by[o.ref] || {n:0, w:0}; b.n += o.n; b.w += o.w; });
  return Object.entries(by).filter(([, b])=> b.w > 0 && b.w / b.n >= 0.4).sort((a, b)=> b[1].w - a[1].w).map(([ref, b])=> ({ref, n:b.n, w:b.w}));
}

/* 36-tony.js: Tony, the Learners Room engineering mentor, at #/tony (the old #/coach address opens it too).

   One conversation surface with six ways in, matching how students arrive:
     Teach me            a concept from the library: the plain idea, how it works, the live simulation, one check question
     Coding mentor       an Important 150 problem with the student's real code; runs it on the real judge, gives the
                         site's own hint ladder one step at a time, and the problem's known mistakes
     Interview me        the Interview page (#/interview), where Tony runs the mock interview
     Review my design    a playground challenge: the simulator's real test results, then a review of the design
     Test my knowledge   the site's own checked multiple-choice questions on a topic; misses become weak spots
     My learning plan    a week built from real progress and weak spots, added to My Plan only after "Add"
   Typing a question goes through 34-tony-brain.js: intent rules, then the library (33-tony-kb.js) and the site's own
   tools. No language model is used: every answer is the site's own text or a real tool result, and says which. */

const TN_CHATS = 'lr.tony.chats';
/* left over from the Coach and the on-device model, which are gone: an API key must not stay in the browser */
try{ ['lr.ai.key', 'lr.ai.model', 'lr.tony.cache', 'lr.tony.model', 'lr.tony.engine', 'lr.tony.eval', 'lr.tony.stats'].forEach(k=> localStorage.removeItem(k)); }catch(e){}
const tn = {view:'chat', chat:null, busy:false, ctl:null, draft:'', from:null, runBusy:false};
const TN_ICON = {
  book:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H11v15H5.5A1.5 1.5 0 0 0 4 20.5z"/><path d="M20 5.5A1.5 1.5 0 0 0 18.5 4H13v15h5.5a1.5 1.5 0 0 1 1.5 1.5z"/></svg>',
  code:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 8l-4 4 4 4M15 8l4 4-4 4M13.5 6l-3 12"/></svg>',
  mic:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3.5" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/></svg>',
  graph:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5.5" r="2"/><circle cx="5.5" cy="18" r="2"/><circle cx="18.5" cy="18" r="2"/><path d="M11 7.3l-4.5 8.9M13 7.3l4.5 8.9"/></svg>',
  brain:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4.5a3 3 0 0 0-3 3v.3A3 3 0 0 0 4.5 13 3 3 0 0 0 7 17.5a2.5 2.5 0 0 0 5 .5V6a1.5 1.5 0 0 0-3-1.5zM15 4.5a3 3 0 0 1 3 3v.3a3 3 0 0 1 1.5 5.2 3 3 0 0 1-2.5 4.5 2.5 2.5 0 0 1-5 .5"/></svg>',
  cal:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5.5" width="16" height="14" rx="2"/><path d="M4 10h16M9 3.5v4M15 3.5v4"/></svg>',
  hist:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3L4.5 9"/><path d="M4.5 4.5V9H9M12 8v4.5l3 2"/></svg>',
  play:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg>',
  go:'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
};
const TN_STARTS = [
  ['learn', 'book', 'Teach me', 'Understand a new concept'],
  ['code', 'code', 'Coding mentor', 'Let\'s solve a problem'],
  ['interview', 'mic', 'Interview me', 'Practise a real interview'],
  ['design', 'graph', 'Review my design', 'Build better architectures'],
  ['quiz', 'brain', 'Test my knowledge', 'Find my weak areas'],
  ['plan', 'cal', 'My learning plan', 'Prepare for my next role'],
];
const tnFace = '<span class="tn-badge" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="5" y="7" width="14" height="11" rx="3.5"/><circle cx="9.5" cy="12.5" r="1.1"/><circle cx="14.5" cy="12.5" r="1.1"/><path d="M12 7V4.5"/></svg></span>';

/* ---------- conversations ---------- */
const tnChats = ()=> cxJ(TN_CHATS, []);
function tnSave(c){ const all = tnChats().filter(x=> x.id!==c.id); c.at = Date.now(); all.unshift(c); store.set(TN_CHATS, JSON.stringify(all.slice(0, 40))); }
const tnNew = attach=> ({id:'t' + Date.now().toString(36), title:'', at:Date.now(), msgs:[], attach:attach || null, mode:''});
function tnCur(){ if(!tn.chat) tn.chat = tnNew(); return tn.chat; }
function tnSay(c, m){ c.msgs.push(Object.assign({role:'tony', at:Date.now()}, m)); if(c.msgs.some(x=> x.role==='user') || c.attach) tnSave(c); tnPaint(); }

/* ---------- the page ---------- */
/* Tony no longer brings every track with it (33-tony-kb.js builds its library ahead of time). The actions that read
   a track's own data (quiz questions, the plan, your Important 150 code, your designs) fetch those tracks first. */
const TN_QUIZ_B = ['course', 'dsa', 'sd-c', 'ai-c', 'sql', 'ml', 'interview'];   /* every question the site already grades (tbQuizPool), shown with iqT */
const TN_NEEDS = {quiz:TN_QUIZ_B, learn:['course', 'dsa'], suggest:['course', 'dsa'], code:['i150'], design:['build'],
  attach:['i150', 'build'], plan:['course', 'dsa', 'i150', 'sd', 'plan'], interview:['interview']};
const tnMissing = k=> (TN_NEEDS[k] || []).some(b=> !lrHas(b));
const tnNeed = k=> Promise.all((TN_NEEDS[k] || []).filter(b=> !lrHas(b)).map(lrNeed));
const tnLooking = ()=> tnPaint({status:'Looking it up in the library'});
function tnWith(k, go){
  tnPaint({status:'Opening the lessons'});
  return tnNeed(k).then(go, e=>{ console.warn(e); tnPaint(); lrRetryShow(()=> tnWith(k, go)); });
}
function renderTony(){
  const box = $('#coach'); if(!box) return;
  if(tn.view==='settings') return tnRenderSettings(box);
  const c = tnCur(), chats = tnChats();
  box.innerHTML = `<div class="cx tn">
    <div class="tn-head">${tnFace}<div class="tn-name"><b>Tony</b><span>Your engineering mentor</span></div><span class="spacer"></span>
      <button type="button" class="tn-ib" id="tn-hist" aria-label="Past conversations" aria-expanded="false" title="Past conversations"${chats.length ? '' : ' hidden'}>${TN_ICON.hist}</button>
      <button type="button" class="tn-ib" id="tn-new" aria-label="New conversation" title="New conversation"${c.msgs.length ? '' : ' hidden'}>${CX_ICON.plus}</button>
      <button type="button" class="tn-ib" id="tn-set" aria-label="Tony's data and privacy" title="Your data">${CX_ICON.gear}</button></div>
    <div class="tn-histp" id="tn-histp" hidden></div>
    <section class="tn-room" aria-label="Conversation with Tony">
      <div class="cx-log tn-log" id="cx-log" aria-live="polite"></div>
      <form class="cx-comp tn-comp" id="cx-comp">
        ${tnAttachChip(c)}
        <div class="cx-in tn-in"><textarea id="cx-text" rows="1" placeholder="Ask Tony anything about engineering…" aria-label="Message Tony"></textarea>
          <button type="submit" class="cx-send" id="cx-send" aria-label="Send">${CX_ICON.send}</button></div>
      </form></section></div>`;
  $('#tn-set').onclick = ()=> tnOpenSettings();
  $('#tn-new').onclick = ()=>{ tn.chat = tnNew(); renderTony(); $('#cx-text').focus(); };
  $('#tn-hist').onclick = ()=> tnHistory($('#tn-hist'));
  const un = $('#tn-unattach'); if(un) un.onclick = ()=>{ c.attach = null; renderTony(); };
  tnComposer();
  tnPaint();
}
function tnAttachChip(c){
  const a = tnAtt(c.attach); if(!a) return '';
  return `<div class="cx-chips"><span class="cx-chip on">${DS_ICON.code}<span>Looking at <b>${esc(a.title)}</b>: ${esc(a.what)}</span><button type="button" class="cx-chip-x" id="tn-unattach" aria-label="Stop sharing this">${CX_ICON.x}</button></span></div>`;
}
function tnAtt(a){
  if(!a) return null;
  /* titles from LR_META until the problem's or design's own bundle is here */
  if(a.kind==='i150'){ const t = typeof I150_BY!=='undefined' && I150_BY[a.id] ? I150_BY[a.id].title : LR_META.i150[a.id]; if(t) return {title:t, what:'your code and its test runs'}; }
  if(a.kind==='build'){ const t = typeof CH_BY!=='undefined' && CH_BY[a.id] ? CH_BY[a.id].title : LR_META.titles.build[a.id]; if(t) return {title:t, what:'your design and the simulator\'s results'}; }
  const o = a.ref ? tkOpen(a.ref) : null; if(o) return {title:o.t, what:'this lesson'};
  return null;
}
function tnHistory(btn){
  const p = $('#tn-histp'), open = p.hidden;
  p.hidden = !open; btn.setAttribute('aria-expanded', open);
  if(!open) return;
  p.innerHTML = `<ol class="cx-list">${tnChats().map(x=> `<li><button type="button" class="cx-li${tn.chat && x.id===tn.chat.id ? ' on' : ''}" data-chat="${esc(x.id)}"><b>${esc(x.title || 'Conversation')}</b><span>${esc(pd.fmt(pd.key(new Date(x.at)), {day:'numeric', month:'short'}))}</span></button><button type="button" class="cx-del" data-del="${esc(x.id)}" aria-label="Delete this conversation">${CX_ICON.x}</button></li>`).join('')}</ol>`;
  p.querySelectorAll('[data-chat]').forEach(b=> b.onclick = ()=>{ tn.chat = tnChats().find(x=> x.id===b.dataset.chat) || tnNew(); renderTony(); });
  p.querySelectorAll('[data-del]').forEach(b=> b.onclick = ()=>{ store.set(TN_CHATS, JSON.stringify(tnChats().filter(x=> x.id!==b.dataset.del))); if(tn.chat && tn.chat.id===b.dataset.del) tn.chat = null; renderTony(); });
}
function tnComposer(){
  const ta = $('#cx-text'), form = $('#cx-comp');
  const grow = ()=>{ ta.style.height = 'auto'; ta.style.height = Math.min(200, ta.scrollHeight) + 'px'; };
  ta.value = tn.draft; grow();
  ta.oninput = ()=>{ tn.draft = ta.value; grow(); };
  ta.onkeydown = e=>{ if(e.key==='Enter' && !e.shiftKey && !e.isComposing){ e.preventDefault(); form.requestSubmit(); } };
  form.onsubmit = e=>{ e.preventDefault(); if(tn.busy){ if(tn.ctl) tn.ctl.abort(); return; } const t = ta.value.trim(); if(!t) return; tn.draft = ''; ta.value = ''; grow(); tnSend(t); };
  tnBusy();
}
function tnBusy(){ const b = $('#cx-send'); if(!b) return; b.innerHTML = tn.busy ? CX_ICON.stop : CX_ICON.send; b.setAttribute('aria-label', tn.busy ? 'Stop' : 'Send'); b.classList.toggle('busy', tn.busy); }

/* ---------- drawing messages ---------- */
const tnSrcChip = ref=>{ const o = tkOpen(ref); if(!o) return ''; const k = ref.split('/')[0]; return `<button type="button" class="tn-src" data-ref="${esc(ref)}"><span>${esc(TK_KIND_NAME[k] || 'Lesson')}</span>${esc(o.t)}${TN_ICON.go}</button>`; };
function tnProv(m){
  if(m.prov==='library') return '<p class="tn-prov">From the Learners Room library</p>';
  if(m.prov==='tool') return `<p class="tn-prov tool">${esc(m.tool || 'Result')}</p>`;
  return '';
}
function tnCard(m, i){
  const C = m.card; if(!C) return '';
  if(C.type==='library') return `<div class="tn-lib">${C.parts.map(p=> `<div class="tn-pass">${p.term ? `<b>${esc(p.title)}</b>` : ''}<p>${cxInline(p.text)}</p>${p.code ? `<div class="cx-code"><div class="cx-code-h"><span>${/java/.test(p.module.toLowerCase()) ? 'java' : 'python'}</span></div><pre>${esc(p.code.replace(/\n$/, ''))}</pre></div>` : ''}${p.term ? '' : tnSrcChip(p.ref)}</div>`).join('')}</div>`;
  if(C.type==='open') return `<div class="tn-srcs col">${C.items.map(x=> tnSrcChip(x.ref)).join('')}</div>`;
  if(C.type==='actions') return `<div class="tn-acts">${C.items.map((a, j)=> `<button type="button" class="${j===0 && !C.quiet ? 'btn-ink sm' : 'btn sm'}" data-act="${i}:${j}">${esc(a.label)}</button>`).join('')}</div>`;
  if(C.type==='quiz') return tnQuizHtml(m, i);
  if(C.type==='run') return `<div class="tn-run ${C.ok ? 'good' : 'bad'}"><b>${esc(C.line)}</b>${C.bad && C.bad.length ? `<ul>${C.bad.map(b=> `<li>Test ${b.i + 1}: input <code>${esc(b.input)}</code>, expected <code>${esc(b.expect)}</code>, ${b.err ? 'error <code>' + esc(b.err) + '</code>' : 'got <code>' + esc(b.got) + '</code>'}</li>`).join('')}</ul>` : ''}</div>`;
  if(C.type==='design') return `<ul class="tn-checks">${C.checks.map(x=> `<li class="${x.pass ? 'good' : 'bad'}"><b>${x.pass ? 'Pass' : 'Fail'}</b> ${esc(x.label)} <span>${esc(x.measured)} · needs ${esc(x.target)}</span></li>`).join('')}</ul>`;
  if(C.type==='plan') return tnPlanHtml(m, i);
  if(C.type==='pick') return `<div class="tn-pick">${C.items.map((x, j)=> `<button type="button" class="tn-pk" data-pick="${i}:${j}"><b>${esc(x.title)}</b><span>${esc(x.sub)}</span></button>`).join('')}</div>`;
  return '';
}
function tnMsgHtml(m, i){
  if(m.role==='user') return `<div class="cx-m me"><div class="cx-b">${esc(m.text).replace(/\n/g, '<br>')}</div></div>`;
  const srcs = m.used && m.used.length ? `<div class="tn-srcs">${[...new Set(m.used)].map(tnSrcChip).join('')}</div>` : '';
  return `<div class="cx-m ai">${tnFace}<div class="cx-b md">${tnProv(m)}${m.text ? cxMd(m.text).replace(/<button type="button" class="cx-ref"( data-ref="[^"]+">)(\d{1,2})</g, '<button type="button" class="cx-ref tn-cite" title="Open the source"$1$2<') : ''}${tnCard(m, i)}${srcs}${m.note ? `<p class="cx-note">${esc(m.note)}</p>` : ''}</div></div>`;
}
function tnWelcome(){
  return `<div class="tn-hello"><div class="tn-orb" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
    <h1>Hey, I'm Tony.</h1><p>Your personal engineering mentor. Let's learn, build and prepare for your next interview.</p>
    <div class="tn-grid">${TN_STARTS.map(([k, ic, t, s])=> `<button type="button" class="tn-card" data-start="${k}">${TN_ICON[ic]}<b>${t}</b><span>${s}</span></button>`).join('')}</div></div>`;
}
function tnPaint(pending){
  const log = $('#cx-log'); if(!log || mode!=='tony') return;
  const c = tnCur();
  if(c.msgs.some(m=> m.card && m.card.type==='quiz') && tnMissing('quiz') && !tnPaint.wait){ tnPaint.wait = 1; return tnNeed('quiz').then(()=>{ tnPaint.wait = 0; tnPaint(pending); }, ()=>{ tnPaint.wait = 0; }); }
  const nb = $('#tn-new'), hb = $('#tn-hist'); if(nb) nb.hidden = !c.msgs.length; if(hb) hb.hidden = !tnChats().length;
  let html = c.msgs.length ? c.msgs.map(tnMsgHtml).join('') : tnWelcome();
  if(pending!=null) html += `<div class="cx-m ai live">${tnFace}<div class="cx-b md">${pending.prov ? tnProv(pending) : ''}${pending.text ? cxMd(pending.text) : `<span class="cx-think" aria-label="Thinking"><i></i><i></i><i></i></span>${pending.status ? `<span class="tn-load">${esc(pending.status)}</span>` : ''}`}</div></div>`;
  const stick = log.scrollHeight - log.scrollTop - log.clientHeight < 80;
  log.innerHTML = html;
  cxWireMd(log);
  log.querySelectorAll('.tn-src').forEach(b=> b.onclick = ()=>{ const o = tkOpen(b.dataset.ref); if(o) o.go(); });
  log.querySelectorAll('[data-start]').forEach(b=> b.onclick = ()=> tnStart(b.dataset.start));
  log.querySelectorAll('[data-act]').forEach(b=> b.onclick = ()=>{ const [i, j] = b.dataset.act.split(':').map(Number), a = c.msgs[i].card.items[j]; tnAct(a); });
  log.querySelectorAll('[data-pick]').forEach(b=> b.onclick = ()=>{ const [i, j] = b.dataset.pick.split(':').map(Number), x = c.msgs[i].card.items[j]; tnAct(x.act); });
  tnWireQuiz(log, c); tnWirePlan(log, c);
  if(stick || pending) log.scrollTop = log.scrollHeight;
}
/* actions are plain data so conversations can be saved and redrawn: {do, ...} */
function tnAct(a){
  if(!a) return;
  if(a.do==='ref'){ const o = tkOpen(a.ref); if(o) o.go(); }
  else if(a.do==='send') tnSend(a.text);
  else if(a.do==='settings') tnOpenSettings();
  else if(a.do==='interview') lrWith('interview', ()=>{ if(a.topic) iq.topic = a.topic; setMode('interview'); iqGoTopic(iq.topic, 'mock'); });
  else if(a.do==='attach'){ const c = tnCur(); c.attach = {kind:a.kind, id:a.id}; c.mode = a.kind==='i150' ? 'code' : 'design'; renderTony(); tnAfterAttach(c); }
  else if(a.do==='run') tnRun();
  else if(a.do==='hint') tnHint();
  else if(a.do==='optimal') lrWith('i150', ()=>{ if(I150_BY[a.id]) ivOpen(a.id, 'optimal'); });
  else if(a.do==='quiz') tnQuiz(a.topic || '');
  else if(a.do==='teach') tnTeach(a.topic);
  else if(a.do==='plan') tnPlan();
  else if(a.do==='mistakes') tnMistakes();
  else if(a.do==='aim') tnAim();
}

/* ---------- the six ways in ---------- */
function tnStart(k){
  const c = tnCur(); c.mode = k;
  if(k==='learn') return tnLearnStart(c);
  if(k==='code') return tnCodeStart(c);
  if(k==='design') return tnDesignStart(c);
  if(k==='quiz' && tnMissing('suggest')) return tnWith('suggest', ()=> tnStart(k));
  if(k==='quiz') return tnSay(c, {text:'Which topic should I test you on? Pick one, or type any topic.', card:{type:'actions', quiet:1, items:tnTopicSuggest().map(t=> ({label:t, do:'quiz', topic:t})).concat([{label:'Anything I have studied', do:'quiz', topic:''}])}});
  if(k==='plan') return tnPlan();
  if(k==='interview' && tnMissing('interview')) return tnWith('interview', ()=> tnStart(k));
  if(k==='interview') return tnSay(c, {text:'Interviews run on the Interview page: pick a topic, then **Mock interview**. I play the interviewer there, one question at a time, and keep the feedback for the end.', card:{type:'actions', items:IQ_TOPICS.map(t=> ({label:t.label + ' interview', do:'interview', topic:t.key}))}});
}
/* topics this learner has touched, for suggestions; falls back to the first lessons */
function tnTopicSuggest(){
  const out = [], seen = new Set(), add = t=>{ if(t && !seen.has(t) && out.length < 4){ seen.add(t); out.push(t); } };
  tbWeak().forEach(w=>{ const o = tkOpen(w.ref); if(o) add(o.t); });
  DS_ORDER.filter(dsDone).slice(-3).reverse().forEach(id=> add(DS_LES[id].title));
  ['py', 'java'].forEach(lg=>{ const d = coAll(lg).filter(x=> coDone(x.l.id)).slice(-1)[0]; if(d) add(d.l.name || d.l.title); });
  ['Big-O', 'Hash tables', 'Recursion', 'Python lists'].forEach(add);
  return out;
}
function tnLearnStart(c){
  if(tnMissing('learn')) return tnWith('learn', ()=> tnLearnStart(c));
  const next = [];
  const dn = DS_ORDER.find(id=> !dsDone(id) && lrCanSee('dsa', id)); if(dn) next.push(DS_LES[dn].title);
  ['py', 'java'].forEach(lg=>{ const n = coAll(lg).find(x=> !coDone(x.l.id)); if(n) next.push(n.l.name || n.l.title); });
  tnSay(c, {text:'What would you like to understand? Name any concept, or start where you left off.', card:{type:'actions', quiet:1, items:next.concat(['Hash tables', 'Load balancing']).slice(0, 5).map(t=> ({label:t, do:'teach', topic:t}))}});
}
/* teach: the library's own explanation, the simulation, a check question */
async function tnTeach(topic){
  if(tnMissing('quiz')) return tnWith('quiz', ()=> tnTeach(topic));
  const c = tnCur();
  c.msgs.push({role:'user', text:'Teach me: ' + topic}); if(!c.title) c.title = 'Learn ' + topic;
  const hits = tkSearch(topic, {k:6, spoilers:false, kinds:['dsa', 'lesson', 'sd', 'track']});
  if(!hits.length){ tnSay(c, {prov:'library', text:'I could not find **' + topic + '** in the Learners Room library. Try another name for it, or ask me a question about it.'}); return; }
  const main = hits[0].doc, passes = tkOf(main.ref).filter(d=> !d.spoiler);
  const idea = passes.find(d=> d.sec==='idea') || main, how = passes.find(d=> d.sec==='how');
  const acts = [{label: main.kind==='dsa' ? 'Watch the simulation' : main.kind==='sd' ? 'Open the lab' : 'Open the lesson', do:'ref', ref:main.ref}];
  if(tbQuizPick(main.title, 1).length) acts.push({label:'Check my understanding', do:'quiz', topic:main.title});
  /* the passages' text may still be on its way (33-tony-kb.js tkWithText) */
  const parts = await tkWithText(()=> [{ref:main.ref, title:main.title, module:main.module, text:tbExcerpt(idea, 700), code:main.kind==='lesson' ? tkCode(main) : ''}].concat(how ? [{ref:main.ref, title:main.title, module:main.module, text:tbExcerpt(how, 700), term:false}] : []), tnLooking);
  tnSay(c, {prov:'library', card:{type:'library', parts}});
  tnSay(c, {card:{type:'actions', items:acts}});
}
/* coding mentor */
function tnCodeStart(c){
  if(tnMissing('code')) return tnWith('code', ()=> tnCodeStart(c));
  const recent = I150.map(p=> ({p, s:ivP(p.id)})).filter(x=> (x.s.tries || x.s.code) && lrCanSee('i150', x.p.id)).sort((a, b)=> (b.s.last || 0) - (a.s.last || 0)).slice(0, 4);
  if(!recent.length) return tnSay(c, {text:'Open a problem in the **Important 150** and press **Ask Tony** on it, and I will see your code and your test runs. Or pick one to start with:', card:{type:'pick', items:I150.filter(p=> p.level==='Easy' && lrCanSee('i150', p.id)).slice(0, 4).map(p=> ({title:p.title, sub:'Easy · ' + p.pattern, act:{do:'attach', kind:'i150', id:p.id}}))}});
  tnSay(c, {text:'Which problem are we working on?', card:{type:'pick', items:recent.map(x=> ({title:x.p.title, sub:`${x.p.level} · ${x.s.solved ? 'solved' : x.s.tries ? x.s.tries + ' submissions' : 'started'}`, act:{do:'attach', kind:'i150', id:x.p.id}}))}});
}
function tnDesignStart(c){
  if(tnMissing('design')) return tnWith('design', ()=> tnDesignStart(c));
  const mine = CH_DATA.map(C=> ({C, p:chP(C.id), d:chJSON(chKey(C.id, 'd'), null)})).filter(x=> x.d && x.d.nodes && x.d.nodes.length > 1 && lrCanSee('build', x.C.id)).sort((a, b)=> (b.p.runs || 0) - (a.p.runs || 0)).slice(0, 4);
  if(!mine.length) return tnSay(c, {text:'I review designs you build in the **Architecture Playground**: the simulator runs them under real traffic and failures, and I read its results. You have no saved design yet. Start a challenge, then press **Ask Tony** on it.', card:{type:'actions', items:CH_DATA.filter(C=> lrCanSee('build', C.id)).slice(0, 2).map(C=> ({label:C.title, do:'ref', ref:'build/' + C.id}))}});
  tnSay(c, {text:'Which design should I review?', card:{type:'pick', items:mine.map(x=> ({title:x.C.title, sub:`${x.d.nodes.length} parts · ${x.p.solved ? 'passed' : x.p.runs ? 'best ' + (x.p.best || 0) + '/' + (x.p.total || '?') + ' tests' : 'not run yet'}`, act:{do:'attach', kind:'build', id:x.C.id}}))}});
}
const tnClip = (v, n)=> String(v==null ? '' : v).slice(0, n);
function tnFailOf(r){ return {code:tnClip(r.code, 8000), lang:r.lang==='java' ? 'java' : 'py', input:tnClip(r.input, 400), expected:tnClip(r.expected, 400), actual:tnClip(r.actual, 400), error:tnClip(r.error, 300), step:tnClip(r.step, 200)}; }
function tnAfterAttach(c){
  if(tnMissing('attach')) return tnWith('attach', ()=> tnAfterAttach(c));
  if(c.attach.kind==='i150'){
    const p = I150_BY[c.attach.id];
    tnSay(c, {text:`I can see **${p.title}**, your current code and your test runs. What do you need?`, card:{type:'actions', quiet:1, items:[{label:'Run my code on the tests', do:'run'}, {label:'Give me one hint', do:'hint'}, {label:'Common mistakes here', do:'mistakes'}, {label:'What complexity to aim for', do:'aim'}, {label:'Open the problem', do:'ref', ref:'i150/' + p.id}]}});
  } else if(c.attach.kind==='build') tnDesignReview(c);
}
/* the real judge, on the learner's saved code */
async function tnRun(){
  if(tnMissing('code')) return tnWith('code', ()=> tnRun());
  const c = tnCur(); if(!c.attach || c.attach.kind!=='i150' || tn.runBusy) return;
  const p = I150_BY[c.attach.id], lg = store.get('lr.i150.lang')==='java' ? 'java' : 'py';
  if(lg==='java') return tnSay(c, {text:'Your current answer is in Java. Java does not run in the browser on this site, so only Python answers can be checked against the tests. I can still review the code.'});
  tn.runBusy = true; c.msgs.push({role:'user', text:'Run my code on the tests.'}); tnPaint({status: ivJ.w ? 'Running your code…' : 'Starting Python in your browser (about 12 MB the first time)…'});
  let r; try{ r = await ivJudge(p, ivCode(p, 'py'), p.tests); }catch(e){ r = {fail:e.message, results:[]}; }
  tn.runBusy = false;
  const res = r.results || [], passed = res.filter(x=> x.ok).length;
  const line = r.fail ? 'Could not run: ' + r.fail : r.load ? 'Your code did not load: ' + r.load : r.limit!=null ? `Test ${r.limit + 1} ran past the time limit and was stopped` : `${passed} of ${p.tests.length} tests pass`;
  const bad = res.filter(x=> !x.ok).slice(0, 2).map(x=> ({i:x.i, input:ivJson(ivSplit(p.tests[x.i])[0]), expect:x.expect, got:x.got, err:x.err}));
  c.lastRun = {at:Date.now(), line, bad};
  tnSay(c, {prov:'tool', tool:'Run on the site\'s judge, in your browser', card:{type:'run', ok:!r.fail && !r.load && r.limit==null && passed===p.tests.length, line, bad}});
  if(bad.length || r.load) tnSay(c, {card:{type:'actions', quiet:1, items:[{label:'Common mistakes here', do:'mistakes'}, {label:'Give me one hint', do:'hint'}]}});
}
/* the problem's own list of known mistakes: the usual reasons a submission fails */
function tnMistakes(typed){
  if(tnMissing('code')) return tnWith('code', ()=> tnMistakes(typed));
  const c = tnCur(); if(!c.attach || c.attach.kind!=='i150') return;
  const p = I150_BY[c.attach.id]; if(!typed) c.msgs.push({role:'user', text:'What are the common mistakes here?'});
  tnSay(c, {prov:'library', text:`The usual reasons an answer to **${p.title}** fails:\n\n${p.mistakes.map(m=> '- ' + m).join('\n')}\n\nCheck your code against each one, starting with the failing input.`, card:{type:'actions', quiet:1, items:[{label:'Give me one hint', do:'hint'}, {label:'Run my code', do:'run'}]}});
}
function tnAim(typed){
  if(tnMissing('code')) return tnWith('code', ()=> tnAim(typed));
  const c = tnCur(); if(!c.attach || c.attach.kind!=='i150') return;
  const p = I150_BY[c.attach.id]; if(!typed) c.msgs.push({role:'user', text:'What complexity should I aim for?'});
  tnSay(c, {prov:'library', text:`Aim for **${p.time}** time and **${p.space}** extra space. A first attempt usually looks like this: ${p.natural}`, card:{type:'actions', quiet:1, items:[{label:'Give me one hint', do:'hint'}, {label:'Watch the idea run', do:'ref', ref:'dsa/' + p.lesson}].filter(x=> x.do!=='ref' || (p.lesson && tkOpen('dsa/' + p.lesson)))}});
}
/* the problem page's own hint ladder (ivRungs), one rung at a time, on the same counter as the page: a hint taken
   here is shown there too, and the other way round (LR2-FUNC-004) */
function tnHint(typed){
  if(tnMissing('code')) return tnWith('code', ()=> tnHint(typed));
  const c = tnCur(); if(!c.attach || c.attach.kind!=='i150') return;
  const p = I150_BY[c.attach.id], R = ivRungs(p), n = Math.min(ivP(p.id).stuck || 0, R.length);
  if(!typed) c.msgs.push({role:'user', text:'Give me one hint.'});
  const sol = {label:'See the full solution', do:'optimal', id:p.id};
  if(n >= R.length) return tnSay(c, {text:`You have seen all ${R.length} hints. The full solution is in **Understand Optimal** on the problem page: the idea, a live run, the code and what it costs.`, card:{type:'actions', quiet:1, items:[sol, {label:'Common mistakes here', do:'mistakes'}]}});
  const r = R[n]; ivSave(p.id, s=>{ s.stuck = n + 1; });
  const text = `Hint ${n + 1} of ${R.length}${/^Hint \d/.test(r.k) ? '' : ' (' + r.k.toLowerCase() + ')'}: ${r.t}` + (r.steps ? '\n\n' + r.steps.map((x, i)=> `${i + 1}. ${x}`).join('\n') : '');
  const more = n + 1 < R.length ? [{label:'Next hint', do:'hint'}, {label:'Run my code', do:'run'}] : [sol, {label:'Run my code', do:'run'}];
  if(r.les && tkOpen('dsa/' + r.les.id)) more.push({label:'Watch it in the lesson', do:'ref', ref:'dsa/' + r.les.id});
  tnSay(c, {prov:'library', text, card:{type:'actions', quiet:1, items:more}});
}
/* "just give me the solution": the site keeps it in one place, Understand Optimal, which opens once the problem is
   solved or every hint has been taken; Tony points there instead of repeating the mistakes list */
function tnSolution(){
  if(tnMissing('code')) return tnWith('code', ()=> tnSolution());
  const c = tnCur(); if(!c.attach || c.attach.kind!=='i150') return;
  const p = I150_BY[c.attach.id], R = ivRungs(p), n = Math.min(ivP(p.id).stuck || 0, R.length), open = ivCanSee(p);
  tnSay(c, {text:open ? `The full solution to **${p.title}** is in **Understand Optimal**: the idea, a live run, the code and what it costs.`
    : `The full solution to **${p.title}** is in **Understand Optimal** on the problem page. It opens once you solve the problem or take every hint (${n} of ${R.length} so far). The next hint is one step closer.`,
    card:{type:'actions', quiet:1, items:[{label:open ? 'Open Understand Optimal' : 'Open the problem at Understand Optimal', do:'optimal', id:p.id}].concat(n < R.length ? [{label:'Give me the next hint', do:'hint'}] : [])}});
}
function tnDesignReview(c){
  if(tnMissing('design')) return tnWith('design', ()=> tnDesignReview(c));
  const {C, D, E} = cxDesignEval(c.attach.id); if(!C) return;
  if(!E) return tnSay(c, {text:`Your design for **${C.title}** has nothing beyond Users yet. Build it in the playground, then ask me again.`, card:{type:'actions', items:[{label:'Open the challenge', do:'ref', ref:'build/' + C.id}]}});
  tnSay(c, {prov:'tool', tool:`The simulator ran your design: ${E.passed} of ${E.total} tests pass`, card:{type:'design', checks:E.checks.map(x=> ({pass:x.pass, label:x.label, measured:chFmt(x.metric, x.measured), target:chFmtTarget(x)}))}});
  const cs = (C.concepts || []).map(id=> 'sd/' + id).filter(r=> tkOpen(r)).slice(0, 3);
  tnSay(c, {text:E.passed < E.total ? `Start with the first failing test, **${E.checks.find(x=> !x.pass).label}**: change one part, run it again in the playground, and watch the number move.${cs.length ? ' These lessons explain what it tests:' : ''}` : `Every test passes. Try the failure scenarios in the playground next, and compare with the reference design there.${cs.length ? ' The ideas it tests:' : ''}`,
    card:{type:'actions', quiet:1, items:[{label:'Open the challenge', do:'ref', ref:'build/' + C.id}].concat(cs.map(r=> ({label:tkOpen(r).t, do:'ref', ref:r})))}});
}

/* ---------- typed messages ---------- */
async function tnSend(text){
  const c = tnCur();
  if(!c.title) c.title = text.length > 60 ? text.slice(0, 57).replace(/\s+\S*$/, '') + '…' : text;
  c.msgs.push({role:'user', text}); tnSave(c); tnPaint();
  const intent = tbIntent(text, {attach:c.attach});
  if(intent==='quiz') return tnQuiz(text.replace(TB_RULES.find(r=> r[0]==='quiz')[1], '').replace(/\b(on|about|in)\b/gi, ' ').trim(), true);
  if(intent==='plan') return tnPlan(true);
  if(intent==='interview') return tnStart('interview');
  if(intent==='open'){ const o = tbOpen(text); return tnSay(c, o ? {prov:'library', text:'Here is what I found:', card:{type:'open', items:o.items}} : {text:'I could not find that on the site. Try another name for it.'}); }
  if(c.attach && c.attach.kind==='i150' && intent==='solution') return tnSolution();
  if(c.attach && c.attach.kind==='i150' && intent==='hint') return tnHint(true);
  if(c.attach && c.attach.kind==='i150' && intent==='complexity') return tnAim(true);
  if(c.attach && c.attach.kind==='i150' && (intent==='review-code' || /\b(fail|fails|failing|wrong|bug|error|broken|why)\b/i.test(text))) return tnMistakes(true);
  if(c.attach && c.attach.kind==='build' && (intent==='review-design' || /\b(fail|wrong|review|bottleneck|why)\b/i.test(text))) return tnDesignReview(c);
  if(intent==='complexity' && !c.attach){ const a = await tkWithText(()=> tbComplexity(text), tnLooking); if(a) return tnLibraryAnswer(c, text, a); }
  if(intent==='review-code' && !c.attach) return tnCodeStart(c);
  if(intent==='review-design' && !c.attach) return tnDesignStart(c);
  const a = await tkWithText(()=> tbLibrary(text), tnLooking);
  if(a.kind==='library') return tnLibraryAnswer(c, text, a);
  if(!a.near.length && tnMissing('suggest')) await tnNeed('suggest');
  /* not covered (LR2-FUNC-003): say so, quote nothing, and offer the nearest things the site does have */
  if(a.near.length) return tnSay(c, {text:'I did not find that in the Learners Room library, so I will not guess at an answer. The nearest things the site has:', card:{type:'open', items:a.near}});
  return tnSay(c, {text:'I did not find that in the Learners Room library. Try other words for it, or pick a topic:', card:{type:'actions', quiet:1, items:tnTopicSuggest().map(t=> ({label:t, do:'teach', topic:t}))}});
}
function tnLibraryAnswer(c, q, a){
  tnSay(c, {prov:'library', card:{type:'library', parts:a.parts}});
}
function tnQuiz(topic, typed){
  if(tnMissing('quiz')) return tnWith('quiz', ()=> tnQuiz(topic, typed));
  const c = tnCur(); c.mode = 'quiz';
  if(!typed) c.msgs.push({role:'user', text:'Test my knowledge' + (topic ? ': ' + topic : '')});
  const qs = tbQuizPick(topic, 5);
  if(!qs.length) return tnSay(c, {text:`I have no checked questions on **${topic}** yet. Try a nearby topic, like one of these:`, card:{type:'actions', quiet:1, items:tnTopicSuggest().map(t=> ({label:t, do:'quiz', topic:t}))}});
  tnSay(c, {prov:'library', text:`${qs.length} questions${topic ? ' on ' + topic : ''}, from the lessons' own checks. Answer each one; I keep score.`, card:{type:'quiz', qs:qs.map(x=> x.id), at:0, picks:{}}});
}
const tnQ = id=> tbQuizPool().find(x=> x.id===id);
function tnQuizHtml(m, i){
  const C = m.card, done = Object.keys(C.picks).length===C.qs.length;
  const body = C.qs.map((id, j)=>{
    const x = tnQ(id); if(!x) return '';
    const pick = C.picks[j], right = tbQuizRight(x), why = Array.isArray(x.why) ? x.why[pick!=null ? pick : right] : x.why;
    return `<li class="tn-q"><p>${iqT(x.q)}</p>${x.code ? `<pre class="tn-qc">${esc(x.code)}</pre>` : ''}<div class="tn-opts">${x.opts.map((o, k)=> `<button type="button" class="tn-opt${pick!=null ? (k===right ? ' right' : k===pick ? ' wrong' : '') : ''}" data-q="${i}:${j}:${k}" ${pick!=null ? 'disabled' : ''}>${iqT(String(o))}</button>`).join('')}</div>
      ${pick!=null ? `<p class="tn-why ${pick===right ? 'good' : 'bad'}">${pick===right ? 'Right.' : 'Not quite.'} ${iqT(String(why || '').replace(/^(Right|Not quite)\.\s*/, ''))} ${tnSrcChip(x.ref)}</p>` : ''}</li>`;
  }).join('');
  const score = C.qs.filter((id, j)=> C.picks[j]===tbQuizRight(tnQ(id))).length;
  return `<ol class="tn-quiz">${body}</ol>${done ? `<p class="tn-score"><b>${score} of ${C.qs.length}</b> right.${score < C.qs.length ? ' The lessons behind the misses are now your weak spots; your learning plan will bring them back.' : ''}</p>` : ''}`;
}
function tnWireQuiz(log, c){
  log.querySelectorAll('[data-q]').forEach(b=> b.onclick = ()=>{
    const [i, j, k] = b.dataset.q.split(':').map(Number), C = c.msgs[i].card; if(C.picks[j]!=null) return;
    C.picks[j] = k; const x = tnQ(C.qs[j]); tbQuizLog(x, k===tbQuizRight(x)); tnSave(c); tnPaint();
  });
}

/* ---------- My learning plan ---------- */
/* a week of real content: weak spots first, then the next unfinished lessons in the learner's plan topics, then
   practice that matches; minutes per day from My Plan. Nothing changes until the learner presses Add. */
function tnPlanBuild(){
  const mins = PL ? PL.mins : 45, days = Array.from({length:14}, (_, i)=> pd.add(pd.today(), i)).filter(d=> !PL || plIsStudy(PL, d)).slice(0, 7);
  const topics = PL ? PL.topics : ['py', 'dsa'], items = [], have = new Set(), why = {};
  const push = (kind, ref, reason)=>{ const k = kind + '/' + ref; if(have.has(k) || !cxTaskOf({kind, ref}) || !lrCanSee(kind, ref)) return; have.add(k); items.push({kind, ref}); why[k] = reason; };
  tbWeak().slice(0, 3).forEach(w=>{ const [k, id] = w.ref.split('/'); push(k, id, `You missed ${w.w} of ${w.n} questions on it in Test my knowledge.`); });
  if(topics.includes('dsa')){
    DS_ORDER.filter(id=> !dsDone(id)).slice(0, 3).forEach(id=> push('dsa', id, 'Next in the DSA course.'));
    const tried = I150.filter(p=> !ivSolved(p.id) && ivP(p.id).tries).slice(0, 2); tried.forEach(p=> push('i150', p.id, `You tried it ${ivP(p.id).tries} times; finish it.`));
    const easy = I150.find(p=> !ivSolved(p.id) && !ivP(p.id).tries && DS_LES[p.lesson] && dsDone(p.lesson)); if(easy) push('i150', easy.id, `Practises ${DS_LES[easy.lesson].title}, which you finished.`);
  }
  ['py', 'java'].filter(lg=> topics.includes(lg)).forEach(lg=> coAll(lg).filter(x=> !coDone(x.l.id)).slice(0, 3).forEach(x=> push('lesson', x.l.id, `Next in the ${lg==='py' ? 'Python' : 'Java'} course.`)));
  if(topics.includes('sd')) Object.keys(SD_CONCEPTS).filter(id=> !(OPS[id] && opSaved(id).done)).slice(0, 2).forEach(id=> push('sd', id, 'Next System Design concept lab.'));
  /* lay them on days by minutes */
  const plan = []; let d = 0, left = mins;
  items.forEach(x=>{ const t = cxTaskOf(x); if(!t || d >= days.length) return; if(t.mins > left && left < mins){ d++; left = mins; } if(d >= days.length) return; plan.push({day:pd.fmt(days[d]), kind:x.kind, ref:x.ref, why:why[x.kind + '/' + x.ref], mins:t.mins}); left -= t.mins; });
  return {at:Date.now(), mins, tasks:plan};
}
function tnPlan(typed){
  if(tnMissing('plan')) return tnWith('plan', ()=> tnPlan(typed));
  const c = tnCur(); c.mode = 'plan'; if(!typed) c.msgs.push({role:'user', text:'Make my learning plan.'});
  const P = tnPlanBuild();
  if(!P.tasks.length) return tnSay(c, {text:'I could not find unfinished content in your plan topics. Set your topics in My Plan, then ask again.', card:{type:'actions', items:[{label:'Open My Plan', do:'send', text:'open my plan'}]}});
  tnSay(c, {prov:'tool', tool:'Built from your real progress' + (PL ? ` and My Plan (${PL.mins} min a study day)` : ' (about 45 minutes a day; you have no My Plan yet)'), card:{type:'plan', plan:P, added:false}});
}
function tnPlanHtml(m, i){
  const P = m.card.plan;
  return `<ol class="cx-ptasks">${P.tasks.map(x=>{ const t = cxTaskOf(x); if(!t) return ''; return `<li><span class="cx-pday">${esc(x.day)}</span><div>${tnSrcChip(x.kind + '/' + x.ref)}<span class="cx-psub">${esc(t.sub)} · ${t.mins} min</span><p>${esc(x.why)}</p></div></li>`; }).join('')}</ol>
    <div class="tn-acts">${m.card.added ? '<span class="cx-mini">Added to the front of My Plan.</span>' : PL ? `<button type="button" class="btn-ink sm" data-padd="${i}">Add to My Plan</button><span class="cx-mini">Nothing changes in your plan until you press this.</span>` : `<button type="button" class="btn-ink sm" data-psetup="1">Set up My Plan first</button>`}</div>`;
}
function tnWirePlan(log, c){
  log.querySelectorAll('[data-padd]').forEach(b=> b.onclick = ()=> lrWith('plan', ()=>{ const m = c.msgs[+b.dataset.padd]; const n = cxAddToPlan(m.card.plan.tasks, 'Tony, ' + pd.fmt(pd.today(), {day:'numeric', month:'short'})); m.card.added = true; tnSave(c); tnPaint(); toast(n ? `Added ${n} task${n > 1 ? 's' : ''} to the front of My Plan.` : 'They were already in My Plan; they are at the front now.'); }));
  log.querySelectorAll('[data-psetup]').forEach(b=> b.onclick = ()=> lrWith('plan', ()=>{ plS.draft = plDraft(); plS.step = 0; plS.view = 'setup'; setMode('plan'); }));
}

/* ---------- settings ---------- */
function tnOpenSettings(){ tn.from = mode; tn.view = 'settings'; if(mode!=='tony') setMode('tony'); else { renderTony(); routeSync(); } }
function tnRenderSettings(box){
  box.innerHTML = `<div class="cx"><div class="lr-subbar"><button type="button" class="lr-back" id="tn-sback">${CX_ICON.back}Tony</button><span class="lr-crumb">Your data</span></div>
    <div class="cx-pad"><div class="cx-set">
      <header class="cx-h"><h1>How Tony works</h1><p>Tony answers from the Learners Room library and the site's own tools: lessons, simulations, problems, the code judge and the architecture simulator. It does not use an AI model, so there is nothing to download, no key to add, and nothing you type leaves this browser.</p></header>
      <section class="ds-card"><span class="ds-kick">Privacy</span><ul class="ds-goals"><li>Conversations and quiz results stay in this browser.</li><li>Your code runs in this browser, on the same judge as the problem pages.</li><li>Nothing is sent to any server or AI service.</li></ul>
        <div class="cx-acts"><button type="button" class="btn sm" id="tn-wipe">Delete all Tony conversations</button></div></section>
    </div></div></div>`;
  $('#tn-sback').onclick = ()=>{ tn.view = 'chat'; if(tn.from && tn.from!=='tony' && PAGES[tn.from]){ setMode(tn.from); tn.from = null; return; } renderTony(); routeSync(); };
  $('#tn-wipe').onclick = ()=>{ store.set(TN_CHATS, '[]'); tn.chat = null; toast('All Tony conversations were deleted from this browser.'); };
}

/* ---------- Ask Tony from anywhere ---------- */
/* open Tony on a problem or design. run (optional, I150 only): a failed run from the problem page,
   {code, lang:'py'|'java', input, expected, actual, error, step} — all strings; step is the trace step where they differ */
function tnAskAbout(kind, id, run){
  const old = tnChats().find(x=> x.attach && x.attach.kind===kind && x.attach.id===id);
  tn.chat = old || tnNew({kind, id}); tn.chat.mode = kind==='i150' ? 'code' : 'design'; tn.view = 'chat';
  const f = kind==='i150' && run && typeof run==='object' ? tnFailOf(run) : null;
  if(f) tn.chat.failed = f;
  setMode('tony'); routeSync();
  if(f){ const c = tn.chat; tnSay(c, {text:`I can see your failed run on **${typeof I150_BY!=='undefined' && I150_BY[id] ? I150_BY[id].title : LR_META.i150[id] || id}**: input \`${f.input}\`, expected \`${f.expected}\`, ${f.error ? 'error \`' + f.error + '\`' : 'got \`' + f.actual + '\`'}${f.step ? `, first different at ${f.step}` : ''}. What do you think happens on that input?`, card:{type:'actions', quiet:1, items:[{label:'Common mistakes here', do:'mistakes'}, {label:'Give me one hint', do:'hint'}, {label:'Open the problem', do:'ref', ref:'i150/' + id}]}}); }
  else if(!old) tnAfterAttach(tn.chat);
  const ta = $('#cx-text'); if(ta) ta.focus();
}

PAGES.tony = {
  el:'#coach',
  render: renderTony,
  stop(){ const b = $('#coach'); if(b) b.innerHTML = ''; },
  home(){ tn.view = 'chat'; renderTony(); routeSync(); },
  route: ()=> tn.view==='settings' ? '/settings' : '',
  open(rest){ const v = rest==='settings' ? rest : 'chat'; if(tn.view!==v){ tn.view = v; renderTony(); } },
  search(add){ add('Tony', 'Your engineering mentor: ask, learn, code, design, quiz, plan', ()=>{ tn.view = 'chat'; setMode('tony'); });
    add('Test my knowledge', 'Tony · questions from the lessons, scored', ()=>{ setMode('tony'); tnStart('quiz'); });
    add('My learning plan', 'Tony · a week from your progress', ()=>{ setMode('tony'); tnStart('plan'); }); },
};
window.LR_TONY = { state: tn, send: tnSend, start: tnStart, askAbout: tnAskAbout, settings: tnOpenSettings, library: tbLibrary, complexity: tbComplexity, intent: tbIntent };

lrBundleDone("tony");
