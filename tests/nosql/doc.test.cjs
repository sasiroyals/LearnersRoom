/* The document engine (src/js/40-nosql-0-doc.js) against mingo, an independent implementation of the MongoDB
   query language: the same filters, projections, sorts and pipelines must give the same documents.
   Run: node tests/nosql/doc.test.cjs */
const assert = require('assert');
const mingo = require('mingo');
const E = require('../lib/esm.cjs').load(['40-nosql-0-doc.js']);

let seed = 7; const rnd = ()=>{ seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return ((seed >>> 0) % 1e6) / 1e6; };
const pick = a => a[Math.floor(rnd()*a.length)];
const cities = ['Lagos', 'Pune', 'Leeds', 'Osaka', 'Quito'], tags = ['new', 'sale', 'gift', 'eco', 'kids'];
const docs = [];
for(let i=0;i<60;i++){
  const d = {_id:i + 1, name:'item' + i, price: Math.round(rnd()*200), qty: Math.floor(rnd()*12), city: pick(cities)};
  if(rnd() < .8) d.tags = [...new Set([pick(tags), pick(tags)])];
  if(rnd() < .7) d.address = {city: pick(cities), zip: String(10000 + Math.floor(rnd()*900))};
  if(rnd() < .5) d.items = [{sku:'A' + Math.floor(rnd()*5), n: Math.floor(rnd()*4)}, {sku:'B' + Math.floor(rnd()*5), n: Math.floor(rnd()*4)}];
  if(rnd() < .15) d.price = null;
  if(rnd() < .1) delete d.qty;
  docs.push(d);
}
const fields = ['price', 'qty', 'city', 'tags', 'address.city', 'items.sku', 'items.n', 'address.zip'];
const valFor = f => f==='price' ? Math.round(rnd()*200) : f==='qty' || f==='items.n' ? Math.floor(rnd()*12) : f.includes('city') ? pick(cities) : f==='tags' ? pick(tags) : f==='items.sku' ? 'A' + Math.floor(rnd()*5) : String(10000 + Math.floor(rnd()*900));
function genCond(depth){
  const f = pick(fields), r = rnd();
  if(depth < 2 && r < .12) return {[pick(['$and', '$or', '$nor'])]: [genCond(depth + 1), genCond(depth + 1)]};
  const ops = ['eq', '$eq', '$ne', '$gt', '$gte', '$lt', '$lte', '$in', '$nin', '$exists', '$size', '$all', '$not', '$elemMatch', 'null'];
  const op = pick(ops);
  if(op==='eq') return {[f]: valFor(f)};
  if(op==='null') return {[f]: null};
  if(op==='$in' || op==='$nin') return {[f]: {[op]: [valFor(f), valFor(f)]}};
  if(op==='$exists') return {[f]: {$exists: rnd() < .5}};
  if(op==='$size') return {tags: {$size: Math.floor(rnd()*3)}};
  if(op==='$all') return {tags: {$all: [pick(tags), pick(tags)]}};
  if(op==='$not') return {[f]: {$not: {$gt: valFor(f)}}};
  if(op==='$elemMatch') return {items: {$elemMatch: {sku: 'A' + Math.floor(rnd()*5), n: {$gte: Math.floor(rnd()*4)}}}};
  if(op==='$gt' || op==='$lt'){ const a = valFor(f); return rnd() < .3 ? {[f]: {$gt: a, $lt: valFor(f)}} : {[f]: {[op]: a}}; }
  return {[f]: {[op]: valFor(f)}};
}
const ids = a => a.map(d=> d._id).sort((x, y)=> x - y);
let n = 0;
for(let t=0;t<600;t++){
  const filter = rnd() < .3 ? Object.assign(genCond(0), genCond(1)) : genCond(0);
  const want = ids(new mingo.Query(filter).find(docs).all());
  const c = new E.NqCollection('t'); c.insertMany(docs);
  const got = ids(c.find(filter));
  assert.deepStrictEqual(got, want, 'filter ' + JSON.stringify(filter)); n++;
  /* indexes never change the answer, only the cost */
  c.createIndex({[pick(fields)]: 1}); c.createIndex({city:1, price:-1});
  assert.deepStrictEqual(ids(c.find(filter)), want, 'with indexes ' + JSON.stringify(filter));
}
/* sorts, including nulls, missing fields and arrays */
for(const sort of [{price:1}, {price:-1}, {qty:1, price:-1}, {'address.city':1, _id:-1}]){
  const want = new mingo.Query({}).find(docs).sort(sort).all().map(d=> d._id);
  const c = new E.NqCollection('t'); c.insertMany(docs);
  assert.deepStrictEqual(c.find({}, {sort}).map(d=> d._id), want, 'sort ' + JSON.stringify(sort)); n++;
}
/* arrays sort by their smallest element ascending and their largest descending (MongoDB's documented rule; mingo
   compares arrays element by element instead, so this case is checked by hand) */
{
  const c = new E.NqCollection('t'); c.insertMany([{_id:1, t:['m', 'z']}, {_id:2, t:['b', 'y']}, {_id:3}, {_id:4, t:'k'}, {_id:5, t:['a', 'c']}]);
  assert.deepStrictEqual(c.find({}, {sort:{t:1}}).map(d=> d._id), [3, 5, 2, 4, 1]);
  assert.deepStrictEqual(c.find({}, {sort:{t:-1}}).map(d=> d._id), [1, 2, 4, 5, 3]); n++;
}
/* projections */
for(const projection of [{name:1}, {name:1, _id:0}, {price:0, tags:0}, {'address.city':1}, {'items.sku':1}]){
  const want = new mingo.Query({}).find(docs, projection).all();
  const c = new E.NqCollection('t'); c.insertMany(docs);
  assert.deepStrictEqual(c.find({}, {projection}), want, 'projection ' + JSON.stringify(projection)); n++;
}
/* pipelines */
const pipes = [
  [{$match:{price:{$gte:50}}}, {$group:{_id:'$city', total:{$sum:'$price'}, n:{$sum:1}, avg:{$avg:'$qty'}}}, {$sort:{_id:1}}],
  [{$unwind:'$tags'}, {$group:{_id:'$tags', n:{$sum:1}}}, {$sort:{n:-1, _id:1}}],
  [{$unwind:'$items'}, {$group:{_id:'$items.sku', qty:{$sum:'$items.n'}, cities:{$addToSet:'$city'}}}, {$sort:{_id:1}}, {$project:{qty:1, k:{$size:'$cities'}}}],
  [{$match:{qty:{$exists:true}}}, {$addFields:{value:{$multiply:['$price', '$qty']}}}, {$sort:{value:-1, _id:1}}, {$limit:5}, {$project:{_id:1, value:1}}],
  [{$group:{_id:{c:'$city', a:'$address.city'}, mx:{$max:'$price'}, mn:{$min:'$price'}, first:{$first:'$_id'}, last:{$last:'$_id'}}}, {$sort:{'_id.c':1, '_id.a':1}}],
  [{$match:{tags:'sale'}}, {$count:'onSale'}],
  [{$sortByCount:'$city'}, {$sort:{count:-1, _id:1}}],
  [{$project:{name:1, big:{$cond:[{$gte:['$price', 100]}, 'big', 'small']}, half:{$divide:['$price', 2]}}}, {$sort:{_id:1}}],
  [{$unwind:{path:'$tags', preserveNullAndEmptyArrays:true}}, {$group:{_id:'$tags', n:{$sum:1}}}, {$sort:{_id:1}}],
  [{$skip:10}, {$limit:7}, {$project:{label:{$concat:['$name', '-', '$city']}, up:{$toUpper:'$city'}}}],
];
for(const p of pipes){
  const want = mingo.aggregate(docs, p);
  const got = E.nqAggregate(docs.map(E.nqClone), p).out;
  assert.deepStrictEqual(got, want, 'pipeline ' + JSON.stringify(p)); n++;
}
/* $lookup */
{
  const orders = [{_id:1, user:2, total:30}, {_id:2, user:2, total:12}, {_id:3, user:9, total:5}];
  const users = [{_id:2, name:'Ada'}, {_id:3, name:'Bo'}];
  const p = [{$lookup:{from:'orders', localField:'_id', foreignField:'user', as:'orders'}}];
  const want = mingo.aggregate(users, p, {collectionResolver: n => n==='orders' ? orders : []});
  assert.deepStrictEqual(E.nqAggregate(users.map(E.nqClone), p, {orders:{docs:orders}}).out, want); n++;
}
/* updates */
const ups = [
  [{city:'Pune'}, {$inc:{qty:2}, $set:{'address.zip':'00000'}}],
  [{tags:'sale'}, {$push:{tags:'hot'}, $unset:{price:''}}],
  [{price:{$gt:100}}, {$addToSet:{tags:{$each:['gift', 'x']}}}],
  [{}, {$pull:{tags:'new'}}],
  [{qty:{$lt:3}, price:{$type:'number'}}, {$mul:{price:2}, $max:{qty:5}}],
  [{}, {$rename:{city:'town'}}],
];
for(const [f, u] of ups){
  const want = docs.map(E.nqClone); mingo.updateMany(want, f, u);
  const c = new E.NqCollection('t'); c.insertMany(docs); c.updateMany(f, u);
  assert.deepStrictEqual(c.docs, want, 'update ' + JSON.stringify(u)); n++;
}
/* array filters and all-elements updates */
for(const [f, u, af] of [[{}, {$set:{'items.$[x].n':9}}, [{'x.sku':'A1'}]], [{}, {$inc:{'items.$[].n':1}}, undefined], [{tags:'sale'}, {$set:{'tags.$[t]':'SALE'}}, [{t:'sale'}]]]){
  const want = docs.map(E.nqClone).filter(d=> f.tags ? (d.tags || []).includes('sale') : d.items); const w2 = docs.map(E.nqClone);
  mingo.updateMany(w2, {...f, ...(f.tags ? {} : {items:{$exists:true}})}, u, {arrayFilters:af});
  const c = new E.NqCollection('t'); c.insertMany(docs); c.updateMany({...f, ...(f.tags ? {} : {items:{$exists:true}})}, u, {arrayFilters:af});
  assert.deepStrictEqual(c.docs, w2, 'arrayFilters ' + JSON.stringify(u)); n++;
}
/* schema validation */
{ const c = new E.NqCollection('p', {validator:{$jsonSchema:{required:['name', 'price'], properties:{price:{bsonType:'number', minimum:0}, name:{bsonType:'string'}}}}});
  c.insertOne({name:'pen', price:2});
  assert.throws(()=> c.insertOne({name:'cup', prcie:3}), /price is required/);
  assert.throws(()=> c.insertOne({name:'cup', price:-1}), /at least 0/);
  assert.throws(()=> c.updateOne({name:'pen'}, {$set:{price:'free'}}), /must be number/); n++; }
/* index cost: the IXSCAN reads only the matching documents */
{
  const c = new E.NqCollection('t'); c.insertMany(docs);
  const before = c.explain({city:'Pune'}).executionStats;
  assert.strictEqual(before.totalDocsExamined, docs.length);
  c.createIndex({city:1});
  const after = c.explain({city:'Pune'}).executionStats;
  assert.strictEqual(after.totalDocsExamined, after.nReturned);
  assert.ok(after.totalKeysExamined <= after.nReturned + 1);
  assert.throws(()=>{ c.createIndex({city:1, name:1}, {unique:true}); c.insertOne({city:'Pune', name:'item1'}); c.insertOne({city:'Pune', name:'item1'}); }, /E11000/);
  n++;
}
/* the parser reads mongosh syntax */
assert.deepStrictEqual(E.nqParse(`{ price: { $gte: 10 }, "a.b": [1, 'x', true, null], d: ISODate("2025-01-02T00:00:00Z") }`), {price:{$gte:10}, 'a.b':[1, 'x', true, null], d:new Date('2025-01-02T00:00:00Z')});
assert.throws(()=> E.nqParse('{a: }'), /Syntax/);
/* The MongoDB track's "Comments inside the post" sim sizes a post with n embedded comments by arithmetic
   (300,000 comments is too many to encode on every step). It must equal encoding the whole document. */
{
  const src = require('fs').readFileSync(require('path').join(__dirname, '../../src/js/41-nosql-2-mongo.js'), 'utf8');
  const grab = re => { const m = src.match(re); assert(m, 'missing ' + re); return m[0]; };
  const code = grab(/const MG_COMMENT = [^\n]+/) + '\n' + grab(/function mgPostSize\(n\)\{[\s\S]*?\n\}/) + '\nreturn {MG_COMMENT, mgPostSize};';
  const {MG_COMMENT, mgPostSize} = new Function('nqBson', code)(E.nqBson);
  for(const k of [0, 1, 9, 10, 99, 100, 1234]){
    const doc = {_id:1, title:'Our spring garden', author:'ana', comments:Array.from({length:k}, (_, i)=> MG_COMMENT(i))};
    assert.strictEqual(mgPostSize(k), E.nqBson(doc).size, 'mgPostSize(' + k + ')');
  }
}
console.log(`doc engine: ${n} checks match mingo`);
