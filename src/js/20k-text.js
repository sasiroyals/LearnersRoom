/* 20k-text.js (bundle "kit"): words, stems and synonyms, shared by Tony's search, the interviewer and the Interview
   section's answer checks, so the same answer is judged the same way on every page. */
import { SD_GLOSSARY } from './gen/design.SD_GLOSSARY.js';
export const TK_STOP = new Set('a an the and or of to in on for is are was were be been it its this that these those with as at by from how what why when which who do does did i you we they my your our me us can could should would will just about into than then so if not no yes there their them over under more most less very also only use used using get make like'.split(' '));
export function tkStem(w){
  let r = w;
  if(r.length > 5 && r.endsWith('ies')) return r.slice(0, -3) + 'y';
  if(r.length > 5 && /(ing|ers)$/.test(r)) r = r.slice(0, -3);
  else if(r.length > 4 && /(ed|es)$/.test(r) && !/(ss|us)es$/.test(r)) r = r.slice(0, -2);
  else if(r.length > 3 && r.endsWith('s') && !/(ss|us|is)$/.test(r)) r = r.slice(0, -1);
  if(r.length > 4 && r.endsWith('e')) r = r.slice(0, -1);   /* reverse / reversing, cache / caching meet */
  return r;
}
export function tkTokens(s){
  const t = String(s).toLowerCase()
    .replace(/o\(\s*([^)]{1,12})\s*\)/g, (m, x)=> ' bigo_' + x.replace(/\s+/g, '') + ' ')
    .replace(/\bbig[\s-]?o\b/g, ' bigo ')
    .replace(/[’']/g, '').split(/[^a-z0-9_+#]+/);
  const out = [];
  for(const w of t){ if(!w || w.length < 2 && !/\d/.test(w) || TK_STOP.has(w)) continue; out.push(tkStem(w)); }
  return out;
}
/* our own synonym table: each row is one idea; any phrase in a row also searches for the row's other phrases */
export const TK_SYN = [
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
export const TK_SYN_BY = (()=>{ const m = new Map(); TK_SYN.forEach(row=> row.forEach(p=> m.set(p, row))); return m; })();
export function tkExpand(q){
  const low = ' ' + String(q).toLowerCase().replace(/[^a-z0-9+#]+/g, ' ') + ' ', extra = [];
  TK_SYN_BY.forEach((row, p)=>{ if(low.includes(' ' + p + ' ')) row.forEach(o=>{ if(o!==p) extra.push(o); }); });
  if(typeof SD_GLOSSARY!=='undefined') SD_GLOSSARY.forEach(g=> (g.match || []).forEach(m=>{ if(low.includes(' ' + m.toLowerCase() + ' ')) extra.push(g.term); }));
  return extra;
}
/* ---------- matching what the candidate said ---------- */
/* Interview answers are judged on ideas, not on the bank's wording (Phase 2B step 8). Both the key point and the
   answer pass through the same three steps, so neither side is favoured:
     ivPhrase  plain phrasings of a technical idea become its term ("can't be changed" -> immutable, "least recently
               used" -> lru); the negative phrasings are rewritten before the positive ones so "cannot be changed" is
               never read as "changed"
     ivRoot    word forms meet (immutability / immutable, staleness / stale, written / write, amortised / amortized)
     IV_EQ     a small table of words that name the same idea in these banks (expiry / ttl, ratio / rate)
   Words that only label a point ("versus", "benefits", "such as") are not key terms (IV_LABEL). */
export const IV_PHRASE = [
  [/\b(cannot|can ?not|cant|can't|unable to|never) (be )?(changed|modified|edited|mutated|altered)\b/g, ' immutable '],
  [/\b(cannot|can ?not|cant|can't) (change|modify|mutate)\b/g, ' immutable '],
  [/\b(can|could) (be )?(changed|modified|edited|mutated|altered)( in place)?\b/g, ' mutable '],
  [/\bleast[\s-]+recently[\s-]+used\b/g, ' lru '], [/\bleast[\s-]+frequently[\s-]+used\b/g, ' lfu '],
  [/\btime[\s-]+to[\s-]+live\b/g, ' ttl '], [/\bround brackets\b/g, ' parentheses '], [/\bsquare brackets\b/g, ' square_brackets '],
  [/\bon demand\b|\bwhen (it is |it's )?needed\b|\buntil (it is |it's )?needed\b|\bonly when asked\b/g, ' lazily '],
  [/\bsingle point of failure\b/g, ' spof '], [/\bpoints? (at|to) the same object\b|\bsame object in memory\b/g, ' same_object reference '],
  [/\bin memory\b/g, ' memory '], [/\bback[\s-]?off\b/g, ' backoff '], [/\bround[\s-]?trip\b/g, ' roundtrip '],
];
export const IV_EQ = {written:'writ', wrote:'writ', expiry:'ttl', expir:'ttl', expiration:'ttl', expires:'ttl', ratio:'rate', brace:'bracket',
  growabl:'grow', resizabl:'grow', amortis:'amortiz', amortiz:'amortiz', optimis:'optimiz', normalis:'normaliz', initialis:'initializ', serialis:'serializ',
  quick:'fast', faster:'fast', quicker:'fast', slower:'slow', larger:'big', bigger:'big', smaller:'small', cheaper:'cheap', copi:'copy'};
export const IV_LABEL = new Set(['versu', 'versus', 'benefit', 'such']);
export function ivRoot(w){
  let r = w;
  if(r.length > 7) r = r.replace(/(iveness|fulness|ousness|ization|isation|ational|ness|ities|ity|ments|ment)$/, '');
  if(r.length > 5) r = r.replace(/(abil|ibil)$/, m=> m.slice(0, 2) + 'l').replace(/e$/, '');
  return IV_EQ[r] || IV_EQ[w] || r;
}
export const ivPhrase = s => { let t = ' ' + String(s || '').toLowerCase().replace(/[’']/g, "'") + ' '; IV_PHRASE.forEach(([re, to])=> t = t.replace(re, to)); return t; };
export const ivTerms = s => tkTokens(ivPhrase(s)).map(ivRoot);
export const ivToks = s => { const t = new Set(ivTerms(s)); tkExpand(s).forEach(x=> ivTerms(x).forEach(w=> t.add(w))); return t; };
export const ivKey = s => [...new Set(ivTerms(s).filter(w=> w.length > 3 && !/^\d+$/.test(w) && !IV_LABEL.has(w)))];
/* a point counts as covered when enough of its key terms appear */
export function ivCovers(T, point, raw){
  const k = ivKey(point);
  if(!k.length){
    /* a point that is mostly code, like "@d is f = d(f)": its code pieces must all appear in what was said */
    const bits = String(point).toLowerCase().split(/\s+/).filter(w=> w.length > 1 && /[^a-z]/.test(w));
    const r = String(raw || '').toLowerCase();
    if(!r) return false;
    return bits.length ? bits.every(b=> r.includes(b)) : r.replace(/\s+/g, '').includes(String(point).toLowerCase().replace(/\s+/g, ''));
  }
  const need = Math.min(3, Math.max(1, Math.ceil(k.length * 0.4)));
  return k.filter(w=> T.has(w)).length >= need;
}
/* "I could not judge this point" (Phase 2B step 8): the answer uses some of the point's own terms (not ones the question
   supplied) but not enough to say the point was made. It earns nothing, and the learner is told it could not be
   judged rather than that it was missed. */
export function ivPartial(T, point, Q){
  const k = ivKey(point).filter(w=> !(Q && Q.has(w)));
  return k.length >= 2 && k.some(w=> T.has(w));
}
export const ivWords = s => (String(s || '').match(/[A-Za-z0-9']+/g) || []).length;
