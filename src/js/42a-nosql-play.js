/* 42a-nosql-play.js: the NoSQL Playground (#/nosql/play). Three consoles, one per engine the module teaches with:

   MongoDB    mongosh-style commands (db.products.find(...).sort(...), insertOne, updateMany, aggregate, createIndex,
              explain) on the document engine in 40-nosql-0-doc.js, checked against mingo and PyMongo's bson.
   Redis      redis-cli commands on the Redis model in 40-nosql-1-redis.js, checked against a real redis-server.
              "sleep N" moves the model's clock so expiry can be watched.
   DynamoDB   DocumentClient-style calls (put, get, query, scan, update, delete) on the table model in
              40-nosql-2-dynamo.js, checked against moto. Capacity units are computed by DynamoDB's documented rules.

   Every result is computed by those models in the learner's browser; nothing is sent anywhere and nothing claims to be
   a real MongoDB, Redis or DynamoDB server. The right-hand side draws what is stored after each run: documents, keys or
   items that a command read light up, new ones drop in, deleted ones fall away. The data lives until the learner
   presses Reset or reloads the page; what they type is kept per engine. */
import { $, esc, store } from './00-core.js';
import { DS_ICON, dsTabKeys } from './20k-kit.js';
import { dbMorph } from './39-db-fx.js';
import { nqEsc } from './39-db-player.js';
import { NqCollection, NqError, nqClone, nqCmp, nqEq, nqGet, nqParse, nqProject, nqShow } from './40-nosql-0-doc.js';
import { NQ_R_CMDS, NqRedis, nqRShow, nqRSplit } from './40-nosql-1-redis.js';
import { NqDdbError, nqDdbClone } from './40-nosql-2-dynamo.js';
import { NQ_ENGINES } from './41-nosql-0-kit.js';
import { MG_PRODUCTS, mgDoc, mgFlow } from './41-nosql-2-mongo.js';
import { ddDraw, ddK, ddOrders, ddParts } from './41-nosql-3-dynamo.js';
import { rdKeys, rdSay } from './41-nosql-4-redis.js';
export const np = { eng:'mongo', db:{}, out:[], hl:null };
export const NP_ENG = [['mongo', 'MongoDB', 'doc'], ['redis', 'Redis', 'redis'], ['ddb', 'DynamoDB', 'ddb']];
export const NP_MAX_SHOW = 20;   /* mongosh prints 20 documents per batch */

/* ---------- starting data: the shop the lessons use ---------- */
export const NP_ORDERS = [
  [101, 'ana', [[1, 2], [3, 1]], 'shipped', '2025-01-14'], [102, 'ben', [[4, 1]], 'shipped', '2025-01-20'], [103, 'cy', [[6, 2], [2, 1]], 'paid', '2025-02-11'],
  [104, 'ana', [[7, 1]], 'pending', '2025-02-28'], [105, 'sam', [[8, 3], [1, 1]], 'shipped', '2025-03-02'], [106, 'cy', [[3, 4]], 'paid', '2025-03-15'],
  [107, 'ben', [[6, 1], [8, 1]], 'pending', '2025-03-22'], [108, 'sam', [[4, 2]], 'paid', '2025-03-30'],
];
/* tw: the changed copy practice answers are also judged on (other prices, stock and statuses, one more product,
   customer and order), so an answer that copies values from the data it saw can't pass */
export function npMongo(tw){
  const P = MG_PRODUCTS.map(nqClone), O = NP_ORDERS.map(o=> o.slice());
  if(tw){ P[0].price = 7; P[2].stock = 0; P[3].price = 39; P[5].cat = 'herb'; P[6].stock = 11; P[7].tags = ['kitchen'];
    P.push({_id:9, name:'Lavender', cat:'herb', price:8, stock:15, tags:['outdoor', 'pet-safe'], ratings:[{user:'dee', stars:4}, {user:'ben', stars:5}]});
    O[1][3] = 'paid'; O[3][3] = 'shipped'; O[5][2] = [[3, 1], [9, 2]]; O.push([109, 'dee', [[9, 1], [5, 2]], 'pending', '2025-04-02']); }
  const products = new NqCollection('products'); products.insertMany(P);
  const orders = new NqCollection('orders'), price = Object.fromEntries(P.map(p=> [p._id, p.price]));
  O.forEach(([id, user, items, status, day])=> orders.insertOne({_id:id, user, items:items.map(([product, qty])=> ({product, qty})), total:items.reduce((s, [p, q])=> s + price[p]*q, 0), status, placed:new Date(day + 'T10:00:00Z')}));
  return {colls:new Map([['products', products], ['orders', orders]])};
}
export const NP_REDIS_SEED = ['SET page:home:views 120', 'HSET user:ana name Ana plan pro city Leeds logins 4', 'RPUSH cart:ana basil mint', 'ZADD leaderboard 320 ana 280 ben 410 cy 150 sam', 'SADD tags:basil kitchen pet-safe', 'SADD tags:mint kitchen', 'SET session:ana t-93f2 EX 600'];
export const NP_REDIS_TWEAK = ['SET page:home:views 77', 'HSET user:ana plan free logins 11', 'HSET user:ben name Ben plan pro city York', 'RPUSH cart:ana fern', 'ZADD leaderboard 500 dee 90 ana', 'SADD tags:basil outdoor', 'SADD tags:mint pet-safe outdoor'];
export function npRedis(tw){ const r = new NqRedis(); [...NP_REDIS_SEED, ...(tw ? NP_REDIS_TWEAK : [])].forEach(l=> r.run(nqRSplit(l))); r.stats = {hits:0, misses:0, evicted:0, expired:0, cmds:0}; r.events = []; return {r}; }
export const NP_DDB_TWEAK = [{customer:'dee', placed:'2025-01-30#o105', total:55, status:'shipped'}, {customer:'dee', placed:'2025-03-11#o112b', total:240, status:'pending'}, {customer:'ana', placed:'2025-03-28#o118', total:66, status:'paid'}];
export function npDdb(tw){ const t = ddOrders({gsi:[{name:'by-status', pk:'status', sk:'placed'}]});
  if(tw){ NP_DDB_TWEAK.forEach(x=> t.put(nqDdbClone(x))); const it = t.items.get(t.key({customer:'cy', placed:'2025-02-11#o108'})); it.total = 95; it.status = 'shipped'; t.used = {rcu:0, wcu:0}; }
  return {t}; }
export const NP_FRESH = {mongo:npMongo, redis:npRedis, ddb:npDdb};
export function npDb(e){ if(!np.db[e]) np.db[e] = NP_FRESH[e](); return np.db[e]; }

/* ---------- examples to load into the editor ---------- */
export const NP_EX = {
  mongo:[
    ['Find and sort', `// herbs under 6, cheapest first\ndb.products.find({ cat: "herb", price: { $lt: 6 } }, { name: 1, price: 1 }).sort({ price: 1 })`],
    ['Update', `db.products.updateOne({ name: "Fern" }, { $set: { stock: 12 }, $push: { tags: "restocked" } })\ndb.products.find({ name: "Fern" })`],
    ['Index and explain', `db.products.find({ cat: "plant" }).explain("executionStats")\ndb.products.createIndex({ cat: 1, price: 1 })\ndb.products.find({ cat: "plant" }).explain("executionStats")`],
    ['Aggregate', `// revenue per customer, biggest first\ndb.orders.aggregate([\n  { $group: { _id: "$user", orders: { $sum: 1 }, spent: { $sum: "$total" } } },\n  { $sort: { spent: -1 } }\n])`],
    ['$lookup', `db.orders.aggregate([\n  { $match: { _id: 103 } },\n  { $unwind: "$items" },\n  { $lookup: { from: "products", localField: "items.product", foreignField: "_id", as: "product" } },\n  { $project: { qty: "$items.qty", name: { $arrayElemAt: ["$product.name", 0] } } }\n])`],
  ],
  redis:[
    ['Counters', 'INCR page:home:views\nINCRBY page:home:views 10\nGET page:home:views'],
    ['Leaderboard', 'ZINCRBY leaderboard 200 sam\nZREVRANGE leaderboard 0 2 WITHSCORES\nZREVRANK leaderboard sam'],
    ['Expiry', 'SET otp:ana 482913 EX 30\nTTL otp:ana\nsleep 31\nGET otp:ana'],
    ['Hash', 'HGET user:ana plan\nHINCRBY user:ana logins 1\nHGETALL user:ana'],
    ['Sets', 'SADD tags:thyme kitchen outdoor\nSINTER tags:basil tags:mint tags:thyme\nSMEMBERS tags:basil'],
  ],
  ddb:[
    ['Query a partition', `query({ KeyConditionExpression: "customer = :c", ExpressionAttributeValues: { ":c": "cy" } })`],
    ['Key range', `query({\n  KeyConditionExpression: "customer = :c AND begins_with(placed, :m)",\n  ExpressionAttributeValues: { ":c": "cy", ":m": "2025-03" }\n})`],
    ['Scan vs query', `scan({ FilterExpression: "#s = :p", ExpressionAttributeNames: { "#s": "status" }, ExpressionAttributeValues: { ":p": "pending" } })\nquery({ IndexName: "by-status", KeyConditionExpression: "#s = :p", ExpressionAttributeNames: { "#s": "status" }, ExpressionAttributeValues: { ":p": "pending" } })`],
    ['Conditional write', `put({ Item: { customer: "ana", placed: "2025-04-01#o120", total: 22, status: "paid" }, ConditionExpression: "attribute_not_exists(placed)" })\nput({ Item: { customer: "ana", placed: "2025-04-01#o120", total: 99, status: "paid" }, ConditionExpression: "attribute_not_exists(placed)" })`],
    ['Update', `update({\n  Key: { customer: "ben", placed: "2025-03-02#o111" },\n  UpdateExpression: "SET #s = :s ADD #t :x",\n  ExpressionAttributeNames: { "#s": "status", "#t": "total" },\n  ExpressionAttributeValues: { ":s": "shipped", ":x": 5 },\n  ReturnValues: "ALL_NEW"\n})`],
  ],
};
export const NP_START = {mongo:NP_EX.mongo[0][1], redis:'GET page:home:views\nHGETALL user:ana\nZREVRANGE leaderboard 0 -1 WITHSCORES', ddb:NP_EX.ddb[0][1]};
export const NP_HELP = {
  mongo:'mongosh syntax: db.<collection>.find / findOne / insertOne / insertMany / updateOne / updateMany / replaceOne / deleteOne / deleteMany / countDocuments / distinct / aggregate / createIndex / getIndexes / dropIndex / drop, with .sort() .limit() .skip() .count() .explain() after find. Also show collections.',
  redis:'One command per line, as in redis-cli. Strings, lists, sets, hashes, sorted sets, expiry and KEYS/DBSIZE/TYPE. "sleep 30" moves the clock 30 seconds (not a Redis command).',
  ddb:'One table, Orders: partition key customer, sort key placed, and a global secondary index by-status (status, placed). Calls take the AWS SDK DocumentClient input: put({Item}), get({Key}), query({...}), scan({...}), update({Key, UpdateExpression}), delete({Key}), plus describe(). As in DynamoDB, reserved words such as status and total must be written through names like #s.',
};

/* ---------- splitting a script into statements: newlines and ; end a statement unless inside brackets or quotes ---------- */
export function npSplit(src, lines){
  const out = []; let cur = '', depth = 0, q = '';
  const s = String(src);
  for(let i=0; i<s.length; i++){
    const c = s[i];
    if(q){ cur += c; if(c==='\\' && i + 1 < s.length){ cur += s[++i]; continue; } if(c===q) q = ''; continue; }
    if(c==='"' || c==="'" || c==='`'){ q = c; cur += c; continue; }
    if(!lines && c==='/' && s[i + 1]==='/'){ while(i < s.length && s[i]!=='\n') i++; i--; continue; }
    if(!lines && '([{'.includes(c)) depth++;
    if(!lines && ')]}'.includes(c)) depth = Math.max(0, depth - 1);
    if((c==='\n' || c===';') && depth===0){
      if(c==='\n' && !lines && /^\s*\./.test(s.slice(i + 1))){ cur += c; continue; }   /* a chain continued on the next line */
      if(cur.trim()) out.push(cur.trim()); cur = ''; continue; }
    cur += c;
  }
  if(cur.trim()) out.push(cur.trim());
  return out.filter(x=> !/^(\/\/|#)/.test(x));
}
/* the text between a "(" at i and its matching ")", respecting quotes */
export function npParen(s, i){
  let depth = 0, q = '';
  for(let j=i; j<s.length; j++){ const c = s[j];
    if(q){ if(c==='\\'){ j++; continue; } if(c===q) q = ''; continue; }
    if(c==='"' || c==="'") { q = c; continue; }
    if(c==='(') depth++; else if(c===')'){ depth--; if(!depth) return {inner:s.slice(i + 1, j), end:j + 1}; } }
  throw new NqError('Syntax', 'missing ")"');
}
export function npArgs(inner){ return inner.trim() ? nqParse('[' + inner + ']') : []; }
/* a call chain after a name: .sort({...}).limit(3) -> [{m:'sort', a:[...]}, …] */
export function npChain(s, i){
  const out = [];
  for(;;){ const m = /^\s*\.\s*([A-Za-z]\w*)\s*\(/.exec(s.slice(i)); if(!m) break;
    const p = npParen(s, i + m[0].length - 1); out.push({m:m[1], a:npArgs(p.inner)}); i = p.end; }
  if(s.slice(i).trim()) throw new NqError('Syntax', `unexpected "${s.slice(i).trim().slice(0, 20)}"`);
  return out;
}

/* ---------- MongoDB ---------- */
export const npIds = docs => new Set(docs.map(d=> JSON.stringify(d._id)));
export function npShowDocs(rows){ const more = rows.length - NP_MAX_SHOW; return (rows.length ? rows.slice(0, NP_MAX_SHOW).map(d=> nqShow(d)).join('\n') : '(no documents)') + (more > 0 ? `\n… ${more} more (mongosh shows ${NP_MAX_SHOW} at a time; type "it" there for the next batch)` : ''); }
export function npMongoRun(db, st){
  if(/^show\s+(collections|tables)$/i.test(st) || /^db\.getCollectionNames\(\s*\)$/.test(st)) return {reply:[...db.colls.keys()].join('\n') || '(none)', say:`${db.colls.size} collection${db.colls.size===1 ? '' : 's'}.`};
  if(/^show\s+dbs$/i.test(st)) return {reply:'shop', say:'One database here, shop.'};
  if(/^(use|it)\b/i.test(st)) return {reply:'', say:'This playground has one database, shop, and shows results whole, so there is nothing to switch to.'};
  const m = /^db\.([A-Za-z_]\w*)\.([A-Za-z]+)\s*\(/.exec(st);
  if(!m) throw new NqError('Syntax', 'start with db.<collection>.<method>(…), for example db.products.find()');
  const [name, meth] = [m[1], m[2]];
  const p = npParen(st, m[0].length - 1), args = npArgs(p.inner), chain = npChain(st, p.end);
  const writes = ['insertOne', 'insertMany', 'updateOne', 'updateMany', 'replaceOne', 'createIndex'];
  let c = db.colls.get(name);
  if(!c){ if(!writes.includes(meth) && meth!=='find' && meth!=='findOne' && meth!=='countDocuments' && meth!=='aggregate' && meth!=='getIndexes' && meth!=='drop') throw new NqError('NamespaceNotFound', `no collection ${name}`);
    if(writes.includes(meth)){ c = new NqCollection(name); db.colls.set(name, c); } else c = new NqCollection(name); }
  const H = {coll:name};
  const doc = v => { if(!mgDoc(v)) throw new NqError('BadValue', 'expected a document { … }'); return v; };
  const filt = v => v===undefined ? {} : doc(v);
  switch(meth){
    case 'find': {
      const o = {projection:args[1]}; let count = false, ex = null;
      for(const x of chain){
        if(x.m==='sort') o.sort = doc(x.a[0]); else if(x.m==='limit') o.limit = +x.a[0] || 0; else if(x.m==='skip') o.skip = +x.a[0] || 0;
        else if(x.m==='count') count = true; else if(x.m==='explain') ex = x.a[0] || 'queryPlanner'; else if(['toArray', 'pretty'].includes(x.m)){} else throw new NqError('Syntax', `.${x.m}() is not supported after find here`); }
      const f = filt(args[0]), full = c.find(f, {sort:o.sort, skip:o.skip, limit:o.limit}), plan = c.plan(f, o.sort);
      H.read = npIds(plan.rows); H.hit = npIds(full);
      const met = [['Plan', plan.stage==='IXSCAN' ? `IXSCAN ${plan.index}` : 'COLLSCAN', plan.stage==='IXSCAN' ? 'ok' : ''], ['Docs examined', plan.docsExamined], ['Keys examined', plan.keysExamined], ['Returned', full.length]];
      if(ex){ const e = c.explain(f, o);
        const out = {queryPlanner:{namespace:'shop.' + name, winningPlan:e.winningPlan}}; if(ex!=='queryPlanner') out.executionStats = e.executionStats;
        return {reply:nqShow(out), say:`${esc(e.why)} ${e.inMemorySort ? 'The results are sorted in memory afterwards.' : ''}`, met, H, stats:{stage:plan.stage, docs:plan.docsExamined, keys:plan.keysExamined, sort:e.inMemorySort}, val:out}; }
      const stats = {stage:plan.stage, docs:plan.docsExamined, keys:plan.keysExamined, read:true, ordered:!!o.sort, sort:!!o.sort && c.explain(f, o).inMemorySort};
      if(count) return {reply:String(full.length), say:`${full.length} document${full.length===1 ? '' : 's'} match.`, met, H, stats, val:full.length};
      return {stats, val:full.map(d=> nqProject(d, o.projection)), reply:npShowDocs(full.map(d=> nqProject(d, o.projection))), say:`${full.length} of ${c.docs.length} document${c.docs.length===1 ? '' : 's'} match${plan.stage==='COLLSCAN' ? ', found by reading every document' : `, found through the index ${esc(plan.index)}`}.`, met, H}; }
    case 'findOne': { const f = filt(args[0]), d = c.findOne(f); H.hit = d ? npIds([d]) : new Set();
      return {val:d ? nqProject(d, args[1]) : null, stats:{read:true, ordered:true}, reply:d ? nqShow(nqProject(d, args[1])) : 'null', say: d ? 'The first matching document.' : 'Nothing matches, so findOne returns null.', H}; }
    case 'countDocuments': { const n = c.countDocuments(filt(args[0])); return {val:n, stats:{read:true, ordered:true}, reply:String(n), say:`${n} matching document${n===1 ? '' : 's'}.`, H}; }
    case 'distinct': { if(typeof args[0]!=='string') throw new NqError('BadValue', 'distinct takes a field name, like distinct("cat")');
      const vals = []; c.find(filt(args[1])).forEach(d=>{ const v = nqGet(d, args[0]); (Array.isArray(v) ? v : v===undefined ? [] : [v]).forEach(x=>{ if(!vals.some(y=> nqEq(x, y))) vals.push(x); }); });
      vals.sort(nqCmp); return {val:vals, stats:{read:true, ordered:false}, reply:nqShow(vals), say:`${vals.length} different value${vals.length===1 ? '' : 's'} of ${esc(args[0])}.`, H}; }
    case 'insertOne': { const r = c.insertOne(doc(args[0])); H.fresh = npIds([{_id:r.insertedId}]);
      return {reply:nqShow(r), say:`Inserted into ${esc(name)}${args[0]._id===undefined ? ' with a new ObjectId' : ''}. Its shape did not have to match the others.`, H}; }
    case 'insertMany': { if(!Array.isArray(args[0])) throw new NqError('BadValue', 'insertMany takes an array of documents'); const r = c.insertMany(args[0].map(doc)); H.fresh = npIds(r.insertedIds.map(_id=> ({_id})));
      return {reply:nqShow(r), say:`${r.insertedIds.length} documents inserted.`, H}; }
    case 'updateOne': case 'updateMany': case 'replaceOne': {
      const f = filt(args[0]), before = c.find(f), one = meth!=='updateMany', touched = one ? before.slice(0, 1) : before;
      const r = c[meth](f, doc(args[1]), args[2] || {});
      H.fresh = npIds(touched); if(r.upsertedId!==null) H.fresh.add(JSON.stringify(r.upsertedId));
      const out = {acknowledged:true, insertedId:r.upsertedId, matchedCount:r.matchedCount, modifiedCount:r.modifiedCount, upsertedCount:r.upsertedId===null ? 0 : 1};
      return {reply:nqShow(out), say: r.upsertedId!==null ? 'Nothing matched, so upsert inserted a new document built from the filter and the update.' : `${r.matchedCount} matched, ${r.modifiedCount} changed${r.matchedCount > r.modifiedCount ? ' (a document that already had those values is not rewritten)' : ''}.`, H}; }
    case 'deleteOne': case 'deleteMany': { const f = filt(args[0]); const r = c[meth](f); return {reply:nqShow(r), say:`${r.deletedCount} document${r.deletedCount===1 ? '' : 's'} deleted.`, H}; }
    case 'aggregate': { if(!Array.isArray(args[0])) throw new NqError('BadValue', 'aggregate takes an array of stages');
      const all = Object.fromEntries([...db.colls.entries()]), rows = c.aggregate(args[0], all);
      return {val:rows, stats:{read:true, ordered:args[0].some(x=> x && (x.$sort || x.$sortByCount))}, reply:npShowDocs(rows), say:`${args[0].length} stage${args[0].length===1 ? '' : 's'}, ${rows.length} result${rows.length===1 ? '' : 's'}. Aggregation builds new documents; the collection itself is unchanged.`, met:[['Stages', args[0].length], ['Results', rows.length]], H}; }
    case 'createIndex': { const n = c.createIndex(doc(args[0]), args[1] || {}); return {reply:`'${n}'`, say:`Index ${esc(n)} built on ${esc(name)}. Run the same find with .explain() to see it chosen.`, H}; }
    case 'getIndexes': return {reply:nqShow(c.indexes.map(ix=> ({v:2, key:Object.fromEntries(ix.key), name:ix.name, ...(ix.unique && ix.name!=='_id_' ? {unique:true} : {})}))), say:`${c.indexes.length} index${c.indexes.length===1 ? '' : 'es'} on ${esc(name)}.`, H};
    case 'dropIndex': { c.dropIndex(String(args[0])); return {reply:'{ nIndexesWas: ' + (c.indexes.length + 1) + ', ok: 1 }', say:`Index ${esc(args[0])} dropped.`, H}; }
    case 'drop': { const had = db.colls.delete(name); return {reply:String(had), say: had ? `Collection ${esc(name)} and its indexes are gone.` : 'There was no such collection.'}; }
    default: throw new NqError('Syntax', `${meth}() is not supported in this playground`);
  }
}
export function npMongoView(db, hl){
  const H = hl || {}, cols = [...db.colls.entries()].map(([name, c])=>{ const F = Object.entries(c.docs[0] || {_id:1}).filter(([, v])=> v===null || typeof v!=='object' || v instanceof Date).map(([k])=> k).slice(0, 4), mine = H.coll===name;
    const cls = d =>{ const k = JSON.stringify(d._id); if(!mine) return ''; if(H.fresh && H.fresh.has(k)) return 'fresh'; if(H.hit && H.hit.has(k)) return 'cur'; if(H.read && H.read.has(k)) return 'look'; return H.hit || H.read ? 'dim' : ''; };
    return {id:'c-' + name, title:name, cap:`${c.docs.length} doc${c.docs.length===1 ? '' : 's'} · ${c.indexes.length} index${c.indexes.length===1 ? '' : 'es'}`, empty:'empty', docs:c.docs.map(d=> ({d, k:'np-' + name + JSON.stringify(d._id), fields:F, cls:cls(d)}))}; });
  return mgFlow(cols, {cls:'np-flow'}) + (H.hit || H.read ? `<p class="np-key"><span class="cur">returned</span><span class="look">read, not returned</span><span class="fresh">written</span></p>` : '');
}

/* ---------- Redis ---------- */
export function npRedisRun(db, st){
  const r = db.r, sl = /^sleep\s+(\d+(?:\.\d+)?)\s*s?$/i.exec(st);
  if(sl){ const before = [...r.db.keys()]; r.events = []; r.tick(Math.round(+sl[1]*1000)); const gone = before.filter(k=> !r.db.has(k));
    return {reply:'', say:`${sl[1]} seconds pass on the model's clock (not a Redis command).${gone.length ? ` The background sweep deleted ${gone.map(nqEsc).join(', ')}.` : ''}`, met:[['Clock', (r.now/1000).toFixed(0) + ' s']], H:{}}; }
  const argv = nqRSplit(st); r.events = []; const out = r.run(argv), C = (argv[0] || '').toUpperCase();
  const keys = new Set(['MSET'].includes(C) ? argv.slice(1).filter((_, i)=> i % 2===0) : ['SINTER', 'SUNION', 'SDIFF', 'DEL', 'EXISTS', 'MGET'].includes(C) ? argv.slice(1) : argv[1]!==undefined ? [argv[1]] : []);
  const wr = NQ_R_CMDS[C] && NQ_R_CMDS[C].write;
  return {val:out.ok ? out.v : undefined, stats:{read:true, ordered:!['SMEMBERS', 'SINTER', 'SUNION', 'SDIFF', 'KEYS', 'HGETALL'].includes(C)}, reply: out.ok ? nqRShow(out.v) : '(error) ' + out.err, err:!out.ok, say:rdSay(argv, out, r, r.events), met:[['Keys', r.db.size]], H: out.ok ? (wr ? {fresh:keys, hot:keys} : {hot:keys}) : {bad:keys}};
}
export const npRedisView = (db, hl)=> rdKeys(db.r, Object.assign({cap:`model clock: ${(db.r.now/1000).toFixed(0)} s`}, hl || {}));

/* ---------- DynamoDB ---------- */
export function npPlain(v){ if(v instanceof Set) return [...v]; if(Array.isArray(v)) return v.map(npPlain); if(v && typeof v==='object'){ const o = {}; for(const [k, x] of Object.entries(v)) if(x!==undefined) o[k] = npPlain(x); return o; } return v; }
export function npDdbRun(db, st){
  const t = db.t, m = /^(?:client\.|ddb\.)?(put|get|query|scan|update|delete|describe)\s*\(/.exec(st);
  if(!m) throw new NqDdbError('ValidationException', 'start with put(…), get(…), query(…), scan(…), update(…), delete(…) or describe()');
  const p = npParen(st, m[0].length - 1), a = npArgs(p.inner)[0] || {}; npChain(st, p.end);
  if(a.TableName && a.TableName!==t.name) throw new NqDdbError('ResourceNotFoundException', `Requested resource not found: Table: ${a.TableName} not found`);
  const keyOf = it => ddK(t, it), H = {};
  const cu = r => r.ConsumedCapacity ? (r.ConsumedCapacity.ReadCapacityUnits!=null ? ['Read units', r.ConsumedCapacity.ReadCapacityUnits] : ['Write units', r.ConsumedCapacity.WriteCapacityUnits]) : null;
  const out = (r, say, extra)=> ({val:npPlain(r.Items || r.Item || r.Attributes || null), stats:{read:true, ordered:m[1]==='query', op:m[1], scanned:r.ScannedCount}, reply:nqShow(npPlain(Object.fromEntries(Object.entries(r).filter(([k])=> !['bytesRead', 'op'].includes(k))))), say, met:[cu(r), ...(extra || [])].filter(Boolean), H});
  switch(m[1]){
    case 'describe': return {reply:nqShow({TableName:t.name, KeySchema:[{AttributeName:t.pk, KeyType:'HASH'}, {AttributeName:t.sk, KeyType:'RANGE'}], GlobalSecondaryIndexes:t.gsi.map(g=> ({IndexName:g.name, KeySchema:[{AttributeName:g.pk, KeyType:'HASH'}, {AttributeName:g.sk, KeyType:'RANGE'}], Projection:{ProjectionType:g.projection}})), ItemCount:t.items.size, BillingMode:'PAY_PER_REQUEST'}),
      say:`Partition key ${t.pk}, sort key ${t.sk}, ${t.items.size} items. Only the key attributes are declared; every other attribute is free-form.`, H};
    case 'put': { if(!a.Item) throw new NqDdbError('ValidationException', 'put needs Item'); const existed = t.items.has(t.key(a.Item)); const r = t.put(a.Item, a); H.fresh = new Set([keyOf(a.Item)]);
      return out(r, existed ? 'An item with the same key already existed, so put replaced it whole: put never merges.' : `New item stored in partition ${t.partitionOf(a.Item[t.pk], 3) + 1} of 3 (chosen by a hash of ${esc(t.pk)}).`); }
    case 'get': { if(!a.Key) throw new NqDdbError('ValidationException', 'get needs Key'); const r = t.get(a.Key, a); H.hot = new Set(r.Item ? [keyOf(a.Key)] : []);
      return out(r, r.Item ? `Read one item by its full key: ${a.ConsistentRead ? 'a strongly consistent read costs 1 unit per 4 KB' : 'an eventually consistent read costs half a unit per 4 KB'}.` : 'No item has that key. A miss still costs a read.'); }
    case 'delete': { if(!a.Key) throw new NqDdbError('ValidationException', 'delete needs Key'); const had = t.items.has(t.key(a.Key)); const r = t.delete(a.Key, a); return out(r, had ? 'Item deleted.' : 'No item had that key; delete succeeds anyway (it is idempotent).'); }
    case 'update': { if(!a.Key) throw new NqDdbError('ValidationException', 'update needs Key'); const had = t.items.has(t.key(a.Key)); const r = t.update(a.Key, a); H.fresh = new Set([keyOf(a.Key)]);
      return out(r, had ? 'Only the named attributes changed; the rest of the item is untouched.' : 'No item had that key, so update created one: update is an upsert.'); }
    case 'query': case 'scan': { const r = t[m[1]](a); H.hot = new Set(r.Items.map(it=> keyOf(it)));
      const say = m[1]==='scan' ? `Scan reads the whole table (${r.ScannedCount} items) and pays for all of it; the filter then keeps ${r.Count}.` : `Query went straight to ${a.IndexName ? `the index ${esc(a.IndexName)}` : 'one partition'} and read ${r.ScannedCount} item${r.ScannedCount===1 ? '' : 's'}${r.ScannedCount > r.Count ? `; the filter kept ${r.Count}, but you pay for all ${r.ScannedCount}` : ''}.`;
      return out(r, say + (r.LastEvaluatedKey ? ' There are more: pass LastEvaluatedKey as ExclusiveStartKey for the next page.' : ''), [['Scanned', r.ScannedCount], ['Returned', r.Count]]); }
  }
}
export function npDdbView(db, hl){
  const t = db.t, H = hl || {}, any = H.hot && H.hot.size;
  const v = ddParts(t, {P:3, fields:['customer', 'placed', 'total', 'status'], cls:it=>{ const k = ddK(t, it); return H.fresh && H.fresh.has(k) ? 'fresh' : H.hot && H.hot.has(k) ? 'cur' : any ? 'dim' : ''; }});
  return ddDraw(v);
}

/* ---------- running a script ---------- */
export const NP_RUN = {mongo:npMongoRun, redis:npRedisRun, ddb:npDdbRun}, NP_VIEW = {mongo:npMongoView, redis:npRedisView, ddb:npDdbView};
/* run a script on a database: one result per statement, stopping at the first error */
export function npExec(e, db, src){
  const outs = [];
  for(const st of npSplit(src, e==='redis').slice(0, 40)){
    const t0 = performance.now(); let r;
    try{ r = NP_RUN[e](db, st); }
    catch(x){ const msg = x instanceof NqError || x instanceof NqDdbError ? x.message : 'Error: ' + x.message;
      const why = x.code==='ConditionalCheckFailedException' ? 'The condition was false, so DynamoDB refused the write. ' : x.code==='Syntax' ? 'The line could not be read. ' : '';
      r = {reply:e==='mongo' ? (x instanceof NqError && x.code==='Syntax' ? 'SyntaxError: ' + x.message.replace(/^Syntax: /, '') : 'MongoServerError: ' + msg) : msg, err:true, say:why + 'Nothing was changed by this line.', H:{}}; }
    r.ms = performance.now() - t0; r.st = st; outs.push(r);
    if(r.err) break;
  }
  return outs;
}
export function npOutHtml(outs, e){
  return outs.length ? outs.map(r=> `<article class="np-res${r.err ? ' bad' : ''}">
      ${r.st ? `<pre class="np-cmd"><span>${e==='mongo' ? 'shop&gt;' : '&gt;'}</span> ${esc(r.st)}</pre>` : ''}
      ${r.reply ? `<pre class="np-reply">${esc(r.reply)}</pre>` : ''}
      ${r.say ? `<p class="np-say">${r.say}</p>` : ''}
      ${r.met && r.met.length ? `<p class="np-met">${r.met.map(([k, v, tone])=> `<span class="${tone || ''}"><i>${esc(k)}</i>${esc(String(v))}</span>`).join('')}</p>` : ''}
    </article>`).join('') + (outs.some(r=> r.err) && outs.length > 1 ? '<p class="np-stop">Stopped at the first error; the lines before it ran.</p>' : '')
    : `<p class="np-empty">Press Run (Ctrl+Enter) to run every line, or select some lines to run only those.</p>`;
}
export function npRun(){
  const ed = $('#np-ed'); if(!ed) return;
  const src = ed.selectionEnd > ed.selectionStart ? ed.value.slice(ed.selectionStart, ed.selectionEnd) : ed.value;
  np.out = npExec(np.eng, npDb(np.eng), src); np.hl = null; np.out.forEach(r=>{ if(r.H) np.hl = r.H; });
  if(!np.out.length) np.out.push({st:'', reply:'', say:'Nothing to run: type a command, or pick an example above.', err:true});
  npDrawOut(); npDrawState(true);
}
export function npDrawOut(){ const box = $('#np-out'); if(box) box.innerHTML = npOutHtml(np.out, np.eng); }
export function npDrawState(anim){
  const el = $('#np-state'); if(!el) return;
  const html = NP_VIEW[np.eng](npDb(np.eng), np.hl);
  if(anim && typeof dbMorph==='function') dbMorph(el, html); else el.innerHTML = html;
}
export function nqPlayRender(host){
  const e = np.eng, [, title, engine] = NP_ENG.find(x=> x[0]===e);
  host.innerHTML = `<div class="np">
    <div class="seg np-eng" role="tablist" aria-label="Database">${NP_ENG.map(([k, t])=> `<button type="button" role="tab" data-npe="${k}" aria-selected="${k===e}">${t}</button>`).join('')}</div>
    <div class="np-grid">
      <section class="np-main" aria-label="${title} console">
        <div class="np-bar">
          <button type="button" class="btn-ink sm" id="np-run" title="Run (Ctrl+Enter). With text selected, only the selection runs.">${DS_ICON.play}<span>Run</span></button>
          <span class="np-ex">${NP_EX[e].map(([t], i)=> `<button type="button" class="ds-tb" data-npx="${i}">${esc(t)}</button>`).join('')}</span>
          <span class="spacer"></span>
          <button type="button" class="btn sm" id="np-reset" title="Put the starting data back">Reset data</button>
        </div>
        <p class="np-help"><span class="nq-model" tabindex="0" aria-describedby="np-model-tip">${esc(NQ_ENGINES[engine].name)}<span class="nq-model-tip" role="tooltip" id="np-model-tip">${esc(NQ_ENGINES[engine].real)}</span></span> ${esc(NP_HELP[e])}</p>
        <textarea class="sq-ed np-ed" id="np-ed" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="${title} commands">${esc(store.get('lr.nosql.play.' + e) || NP_START[e])}</textarea>
        <div class="np-out" id="np-out" aria-live="polite"></div>
      </section>
      <section class="np-side" aria-label="What is stored now">
        <header><b>What's stored now</b><small>${e==='mongo' ? 'database shop' : e==='redis' ? 'one Redis database' : 'table Orders, drawn over 3 partitions'}</small></header>
        <div class="np-state" id="np-state"></div>
      </section>
    </div></div>`;
  const ed = $('#np-ed');
  ed.oninput = ()=> store.set('lr.nosql.play.' + e, ed.value);
  ed.onkeydown = ev=>{
    if((ev.ctrlKey || ev.metaKey) && ev.key==='Enter'){ ev.preventDefault(); npRun(); }
    else if(ev.key==='Tab' && !ev.shiftKey){ ev.preventDefault(); const s = ed.selectionStart; ed.setRangeText('  ', s, ed.selectionEnd, 'end'); ed.dispatchEvent(new Event('input')); }
  };
  $('#np-run').onclick = npRun;
  $('#np-reset').onclick = ()=>{ delete np.db[e]; np.hl = null; np.out = [{st:'', reply:'', say:'The starting data is back. Your commands are still in the editor.'}]; npDrawOut(); npDrawState(true); };
  host.querySelectorAll('[data-npx]').forEach(b=> b.onclick = ()=>{ ed.value = NP_EX[e][+b.dataset.npx][1]; ed.dispatchEvent(new Event('input')); ed.focus(); });
  host.querySelectorAll('[data-npe]').forEach(b=> b.onclick = ()=>{ if(np.eng===b.dataset.npe) return; np.eng = b.dataset.npe; np.out = []; np.hl = null; nqPlayRender(host); $('#np-ed').focus(); });
  if(typeof dsTabKeys==='function') dsTabKeys(host);
  npDrawOut(); npDrawState(false);
}
window.LR_NOSQL_PLAY = { state:np, split:npSplit, run(e, src){ np.eng = e; const db = npDb(e); return npSplit(src, e==='redis').map(st=>{ try{ return NP_RUN[e](db, st); }catch(x){ return {err:true, reply:x.message}; } }); }, reset(e){ delete np.db[e]; } };
