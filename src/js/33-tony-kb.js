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

/* ---------- tokens, synonyms and the index ---------- */
const TK_STOP = new Set('a an the and or of to in on for is are was were be been it its this that these those with as at by from how what why when which who do does did i you we they my your our me us can could should would will just about into than then so if not no yes there their them over under more most less very also only use used using get make like'.split(' '));
function tkStem(w){
  let r = w;
  if(r.length > 5 && r.endsWith('ies')) return r.slice(0, -3) + 'y';
  if(r.length > 5 && /(ing|ers)$/.test(r)) r = r.slice(0, -3);
  else if(r.length > 4 && /(ed|es)$/.test(r) && !/(ss|us)es$/.test(r)) r = r.slice(0, -2);
  else if(r.length > 3 && r.endsWith('s') && !/(ss|us|is)$/.test(r)) r = r.slice(0, -1);
  if(r.length > 4 && r.endsWith('e')) r = r.slice(0, -1);   /* reverse / reversing, cache / caching meet */
  return r;
}
function tkTokens(s){
  const t = String(s).toLowerCase()
    .replace(/o\(\s*([^)]{1,12})\s*\)/g, (m, x)=> ' bigo_' + x.replace(/\s+/g, '') + ' ')
    .replace(/\bbig[\s-]?o\b/g, ' bigo ')
    .replace(/[’']/g, '').split(/[^a-z0-9_+#]+/);
  const out = [];
  for(const w of t){ if(!w || w.length < 2 && !/\d/.test(w) || TK_STOP.has(w)) continue; out.push(tkStem(w)); }
  return out;
}
/* our own synonym table: each row is one idea; any phrase in a row also searches for the row's other phrases */
const TK_SYN = [
  ['hash map', 'hashmap', 'hash table', 'dictionary', 'dict', 'hashing'], ['big o', 'complexity', 'time complexity', 'running time', 'asymptotic'],
  ['binary search', 'bisect', 'halving'], ['linked list', 'node pointer'], ['stack', 'lifo'], ['queue', 'fifo'], ['heap', 'priority queue'],
  ['tree', 'binary tree'], ['bst', 'binary search tree'], ['graph', 'vertex', 'edge'], ['bfs', 'breadth first'], ['dfs', 'depth first'],
  ['dp', 'dynamic programming', 'memoization', 'tabulation'], ['recursion', 'recursive', 'call stack'], ['sorting', 'sort'],
  ['two pointer', 'two pointers'], ['sliding window', 'window'], ['prefix sum', 'running total', 'cumulative'],
  ['oop', 'object oriented', 'class', 'object'], ['inheritance', 'subclass', 'extends', 'super'], ['interface', 'abstract class', 'implements'],
  ['polymorphism', 'override', 'overriding'], ['encapsulation', 'private', 'getter', 'setter'], ['exception', 'error', 'try', 'catch', 'raise', 'throw'],
  ['list comprehension', 'comprehension'], ['generator', 'yield', 'iterator'], ['decorator', 'wrapper'], ['closure', 'nonlocal', 'enclosing scope'],
  ['string', 'str', 'text'], ['tuple', 'immutable'], ['set', 'unique'], ['loop', 'for', 'while', 'iteration'],
  ['cache', 'caching', 'redis', 'memcached'], ['cdn', 'content delivery network', 'edge'], ['load balancer', 'load balancing', 'lb'],
  ['database', 'db', 'sql', 'postgres', 'mysql'], ['nosql', 'key value', 'document store', 'dynamodb', 'cassandra', 'mongodb'],
  ['shard', 'sharding', 'partition', 'partitioning'], ['replica', 'replication', 'read replica', 'follower', 'leader'],
  ['index', 'indexing', 'b tree'], ['queue', 'message queue', 'kafka', 'sqs', 'rabbitmq', 'backlog'], ['pub sub', 'pubsub', 'fan out', 'fanout'],
  ['rate limit', 'rate limiter', 'throttle', 'throttling', 'token bucket'], ['consistent hashing', 'hash ring'], ['cap', 'consistency', 'availability', 'partition tolerance'],
  ['dns', 'domain name'], ['http', 'rest', 'api'], ['latency', 'p95', 'p99', 'response time'], ['throughput', 'rps', 'qps', 'requests per second'],
  ['microservice', 'microservices', 'service'], ['idempotency', 'idempotent', 'retry', 'retries', 'exactly once'], ['failover', 'fault tolerance', 'outage', 'redundancy'],
  ['websocket', 'realtime', 'real time', 'push'], ['object storage', 's3', 'blob'], ['search', 'inverted index', 'elasticsearch'],
  /* machine learning: British and American spellings meet, and common short names */
  ['optimiser', 'optimizer', 'optimisers', 'optimizers'], ['regularisation', 'regularization', 'regularise', 'regularize'], ['normalisation', 'normalization', 'batch norm'],
  ['initialisation', 'initialization'], ['standardise', 'standardize', 'standardisation', 'standardization'], ['neighbours', 'neighbors', 'knn'],
  ['svm', 'support vector machine'], ['pca', 'principal component'], ['cnn', 'convolutional', 'convolution'], ['rnn', 'recurrent'],
  ['url shortener', 'bitly', 'tinyurl', 'short link'], ['request lifecycle', 'type a url', 'press enter', 'what happens when'], ['jwt', 'token', 'session', 'cookie', 'authentication', 'login'],
];
const TK_SYN_BY = (()=>{ const m = new Map(); TK_SYN.forEach(row=> row.forEach(p=> m.set(p, row))); return m; })();
function tkExpand(q){
  const low = ' ' + String(q).toLowerCase().replace(/[^a-z0-9+#]+/g, ' ') + ' ', extra = [];
  TK_SYN_BY.forEach((row, p)=>{ if(low.includes(' ' + p + ' ')) row.forEach(o=>{ if(o!==p) extra.push(o); }); });
  if(typeof SD_GLOSSARY!=='undefined') SD_GLOSSARY.forEach(g=> (g.match || []).forEach(m=>{ if(low.includes(' ' + m.toLowerCase() + ' ')) extra.push(g.term); }));
  return extra;
}
function tkBuild(){
  const docs = tkCollect();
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
  TK.docs = docs; TK.idx = {tf, df, lens, avg, N:docs.length};
  TK.ver = tkHash(docs.map(d=> d.ver).join(''));
  TK.cat = CATALOG.length;
}
/* rebuild when a catalog module registers after the first search */
function tkReady(){ if(!TK.docs || TK.cat!==CATALOG.length) tkBuild(); return TK; }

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
  if(kind==='iq' && IQ_BY[id]) return {t:IQ_BY[id].q.replace(/`/g, ''), go:()=>{ iq.topic = IQ_BY[id].topic; setMode('interview'); iqOpen(id); }};
  if(kind==='term') return null;
  if(kind==='track'){ const tid = id.split(':')[0], d = TK.docs && TK.docs.find(x=> x.ref===ref), t = CATALOG.find(x=> x.id===tid); if(!t) return null;
    return {t:d ? d.title : t.title, go:()=>{ if(d && typeof d.open==='function') d.open(); else lrOpenTrack(tid); }}; }
  return cxRef(kind, id);
}
const TK_KIND_PRIOR = {iq:0.8, problem:0.8, i150:0.85, build:0.95};
const TK_KIND_NAME = {lesson:'Lesson', problem:'Practice problem', dsa:'DSA lesson with simulation', i150:'Important 150', sd:'System Design', build:'Playground challenge', iq:'Interview question', term:'Glossary', track:'Lesson'};

window.LR_TONY_KB = { search: tkSearch, covered: tkCovered, floor: TK_FLOOR, ready: tkReady, of: tkOf, open: tkOpen, tokens: tkTokens, get version(){ return tkReady().ver; }, get size(){ return tkReady().docs.length; } };
