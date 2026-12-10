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
export const ivToks = s => { const t = new Set(tkTokens(String(s || ''))); tkExpand(s).forEach(x=> tkTokens(x).forEach(w=> t.add(w))); return t; };
export const ivKey = s => [...new Set(tkTokens(String(s || '')).filter(w=> w.length > 3 && !/^\d+$/.test(w)))];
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
export const ivWords = s => (String(s || '').match(/[A-Za-z0-9']+/g) || []).length;
