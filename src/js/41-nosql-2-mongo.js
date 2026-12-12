/* 41-nosql-2-mongo.js: simulations for the MongoDB track. Every query, update, index walk and pipeline stage runs on
   the document engine (40-nosql-0-doc.js, checked against mingo and PyMongo's bson); replica sets run on the leader
   model and sharding on the cluster model (40-nosql-3-dist.js). Nothing on screen is typed in by hand.

   Most stages share one picture, the flow: columns of documents (the collection, then what each step keeps), with a
   gate between them. A document carries its _id as its key, so it flies from column to column as the step moves it,
   a rejected one shakes, and one that leaves falls away (dbMorph in 39-db-fx.js). */

/* ---------- the shop data every lesson shares ---------- */
import { esc } from './00-core.js';
import { nqEsc, nqFmt, nqTry } from './39-db-player.js';
import { NqCollection, nqAggregate, nqBound, nqBson, nqCanon, nqClone, nqEq, nqExpr, nqGet, nqMatch, nqParse, nqPreds, nqProject, nqShow, nqSort, nqValidate } from './40-nosql-0-doc.js';
import { nqLeaderSim, nqMurmur3, nqRand, nqTokenFrac } from './40-nosql-3-dist.js';
import { NQ_SIMS, nqDocCard, nqStage } from './41-nosql-0-kit.js';
export const MG_PRODUCTS = [
  {_id:1, name:'Basil', cat:'herb', price:4, stock:25, tags:['kitchen', 'pet-safe'], ratings:[{user:'ana', stars:5}, {user:'ben', stars:3}]},
  {_id:2, name:'Fern', cat:'plant', price:18, stock:0, tags:['indoor', 'pet-safe'], ratings:[{user:'ben', stars:4}]},
  {_id:3, name:'Mint', cat:'herb', price:3, stock:40, tags:['kitchen'], ratings:[{user:'ana', stars:2}, {user:'cy', stars:5}]},
  {_id:4, name:'Monstera', cat:'plant', price:45, stock:6, tags:['indoor'], ratings:[{user:'cy', stars:5}, {user:'ana', stars:4}]},
  {_id:5, name:'Rosemary', cat:'herb', price:6, stock:0, tags:['kitchen', 'outdoor'], ratings:[]},
  {_id:6, name:'Cactus', cat:'plant', price:12, stock:14, tags:['indoor', 'pet-safe'], ratings:[{user:'ana', stars:5}]},
  {_id:7, name:'Olive tree', cat:'tree', price:89, stock:2, tags:['outdoor'], ratings:[{user:'ben', stars:5}, {user:'ana', stars:3}]},
  {_id:8, name:'Thyme', cat:'herb', price:5, stock:9, tags:['kitchen', 'outdoor'], ratings:[{user:'cy', stars:4}]},
];
export function mgShop(o={}){ const c = new NqCollection('products', o); c.insertMany(MG_PRODUCTS.map(nqClone)); return c; }
/* a bigger, generated catalogue for the index lessons: the same every time */
export function mgCatalogue(n){
  const r = nqRand(11), cats = ['herb', 'plant', 'tree', 'seed', 'pot'], c = new NqCollection('products');
  for(let i=1;i<=n;i++) c.insertOne({_id:i, cat:cats[Math.floor(r()*cats.length)], price:Math.round(2 + r()*98), stock:Math.floor(r()*30)});
  return c;
}
export const mgParse = (src, what)=>{ const v = nqTry(()=> nqParse(src)); if(v && v.err!==undefined) return {err:`Your ${what} could not be read: ${v.err}`}; return {v}; };
export const mgDoc = v => v && typeof v==='object' && !Array.isArray(v) && !(v instanceof Date) && !(v instanceof RegExp) && !v.$oid;
export const mgKey = d => 'd' + JSON.stringify(d._id);
export const mgOne = (d, keep)=> nqShow(keep ? nqProject(d, keep) : d, 0);

/* ---------- the flow picture ---------- */
/* cols: [{id, title, cap, gate, gateCls, docs:[{d, cls, hi, full}]}]; a doc shows as a one-line chip unless full */
export function mgChip(d, o={}){
  if(o.text!==undefined) return `<div class="mg-chip mg-t${o.cls ? ' ' + o.cls : ''}" data-k="${nqEsc(o.k || mgKey(d))}">${o.text}</div>`;   /* compact one-line chip (DynamoDB track) */
  const show = o.fields ? nqProject(d, Object.fromEntries(o.fields.map(f=> [f, 1]))) : d;
  return `<div class="mg-chip${o.cls ? ' ' + o.cls : ''}" data-k="${nqEsc(o.k || mgKey(d))}">${Object.entries(show).map(([k, v])=> `<span class="mg-f${(o.hi || []).some(h=> h===k || h.startsWith(k + '.')) ? ' hi' : ''}${(o.fresh || []).includes(k) ? ' new' : ''}"><i>${nqEsc(k)}</i>${nqEsc(nqShow(v, 0))}</span>`).join('')}</div>`;
}
export function mgFlow(cols, o={}){
  return `<div class="mg-flow${o.cls ? ' ' + o.cls : ''}"${o.nofall ? ' data-nofall' : ''}>${cols.map(c=>
    `${c.gate ? `<div class="sq-arw mg-gate${c.gateCls ? ' ' + c.gateCls : ''}" aria-hidden="true"><svg viewBox="0 0 40 16"><path d="M2 8h34M30 3l6 5-6 5"/></svg><span>${nqEsc(c.gate)}</span></div>` : ''}
    <section class="mg-col${c.cls ? ' ' + c.cls : ''}" data-home="${nqEsc(c.id)}"><header><b>${nqEsc(c.title)}</b>${c.cap!=null ? `<small>${nqEsc(c.cap)}</small>` : ''}</header>
      <div class="mg-col-b">${c.docs.length ? c.docs.map(x=> x.full ? nqDocCard(x.d, {k:x.k || mgKey(x.d), cls:x.cls, hi:x.hi, newPaths:x.fresh}) : mgChip(x.d, x)).join('') : `<p class="mg-none">${nqEsc(c.empty || 'nothing yet')}</p>`}</div></section>`).join('')}</div>`;
}
export const mgFlowDraw = v => mgFlow(v.cols, v);

/* ---------- 1. Documents, collections and _id ---------- */
NQ_SIMS['mongo-insert'] = {
  title:'Inserting documents', engine:'doc',
  controls:[
    {k:'doc', type:'text', label:'Your document', def:'{ name: "Fern", price: 18, tags: ["indoor"] }'},
    {k:'id', type:'seg', label:'Its _id', opts:[['auto', 'Leave it out'], ['own', 'My own: "fern-01"'], ['dup', 'Reuse _id 2']], def:'auto'},
  ],
  run(p){
    const c = new NqCollection('products'), steps = [];
    const col = (fresh, bad)=> ({cols:[{id:'c', title:'products', cap:`${c.docs.length} document${c.docs.length===1 ? '' : 's'}`, docs:[...c.docs.map(d=> ({d, k:mgKey(d), cls: fresh && JSON.stringify(d._id)===fresh ? 'fresh' : ''})), ...(bad ? [{d:bad, k:'bad', cls:'fail cur'}] : [])], empty:'no documents yet'}]});
    steps.push({note:'A collection is a named group of documents, like a table with no columns. It appears the first time you insert into it.', view:col(), log:[['use shop', 'switched to db shop']]});
    const seed = [{name:'Basil', price:4}, {_id:2, name:'Mint', price:3, tags:['kitchen']}];
    seed.forEach((d, i)=>{ const r = c.insertOne(d);
      steps.push({note: i===0 ? `Insert Basil without an _id. Every document needs one, so the driver makes an ObjectId: <code>${r.insertedId.$oid}</code>. Its first 8 hex digits are the creation time in seconds.` : 'Insert Mint with _id: 2. Any value can be an _id (a number, a string, a whole document) as long as it is unique in the collection. And this document has tags; Basil does not. Both are fine.',
        view:col(JSON.stringify(r.insertedId)), log:[[`db.products.insertOne(${nqShow(d, 0)})`, `{ acknowledged: true, insertedId: ${nqShow(r.insertedId)} }`]], metrics:[['Documents', c.docs.length], ['BSON size', nqBson(c.docs[c.docs.length - 1]).size + ' bytes']]}); });
    const t = mgParse(p.doc, 'document');
    if(t.err || !mgDoc(t.v)){ steps.push({note:esc(t.err || 'Your document must be a { … } document.'), view:col(), kind:'fail'}); return {steps}; }
    const mine = nqClone(t.v); delete mine._id; if(p.id==='own') mine._id = 'fern-01'; if(p.id==='dup') mine._id = 2;
    const ord = p.id==='auto' ? mine : Object.assign({_id:mine._id}, mine);
    const r = nqTry(()=> c.insertOne(ord));
    if(r.err!==undefined){ steps.push({note:`Rejected: ${esc(r.err)}. The _id index is unique, so a second document with _id 2 bounces off. Nothing was written.`, view:col(null, ord), log:[[`db.products.insertOne(${nqShow(ord, 0)})`, 'MongoServerError: ' + r.err, 'bad']], metrics:[['Documents', c.docs.length]], kind:'fail'}); }
    else steps.push({note: p.id==='auto' ? `Yours goes in and gets the next ObjectId, ${esc(r.insertedId.$oid)}. Its shape did not have to match the others.` : 'Yours goes in with your own string _id. Choosing a natural, unique key saves an extra index.', view:col(JSON.stringify(r.insertedId)), log:[[`db.products.insertOne(${nqShow(ord, 0)})`, `{ acknowledged: true, insertedId: ${nqShow(r.insertedId)} }`]], metrics:[['Documents', c.docs.length], ['BSON size of yours', nqBson(c.docs[c.docs.length - 1]).size + ' bytes']]});
    const all = c.find({});
    steps.push({note:`find() with no filter returns all ${all.length} documents, each in the shape it was inserted.`, view:col(), log:[['db.products.find()', all.map(d=> nqShow(d, 0)).join('\n')]], metrics:[['Documents', c.docs.length]],
      deep:'A real ObjectId is 12 bytes: a 4-byte timestamp, 5 random bytes chosen once per process, and a 3-byte counter. This model keeps the timestamp and counter and uses a fixed middle part, so ids read the same on every run.'});
    return {steps};
  },
  draw: mgFlowDraw,
};

/* ---------- 2. Finding documents ---------- */
/* each top-level condition of a filter, checked on its own, so a step can say which one failed */
export function mgWhy(d, f){
  return Object.entries(f).map(([k, v])=>{ const ok = nqMatch(d, {[k]:v}); const val = k[0]==='$' ? '' : nqGet(d, k);
    return {k, ok, say: k[0]==='$' ? `${k} ${ok ? 'holds' : 'fails'}` : `${k} is ${val===undefined ? 'missing' : nqShow(val, 0)}, so ${nqShow({[k]:v}, 0)} is ${ok ? 'true' : 'false'}`}; });
}
NQ_SIMS['mongo-find'] = {
  title:'find() checks every document', engine:'doc',
  controls:[{k:'filter', type:'text', label:'Filter', def:'{ price: { $lt: 20 }, stock: { $gt: 0 } }'}],
  run(p){
    const c = mgShop(), steps = [], t = mgParse(p.filter, 'filter');
    /* each chip shows the name and the fields the filter reads, on one line, so all eight fit a laptop screen
       (LR2-VIS-001); any field can be filtered on, so the list follows the filter */
    let F = ['name', 'cat', 'price', 'stock'];
    const slim = d=> Object.fromEntries(F.filter(k=> k in d).map(k=> [k, d[k]]));
    const view = (left, res, cur, ok, gate)=> ({cols:[
      {id:'c', title:'products', cap:`${c.docs.length} documents`, docs:left.map(d=> ({d:slim(d), k:mgKey(d), cls: d===cur ? (ok ? 'cur' : 'fail cur') : left.indexOf(d) < left.indexOf(cur) || cur==='done' ? 'dim' : ''}))},
      {id:'r', title:'result', cap:`${res.length} matched`, gate, gateCls:'', docs:res.map(d=> ({d:slim(d), k:mgKey(d), cls: d===cur ? 'new' : ''}))}]});
    if(t.err || !mgDoc(t.v)){ steps.push({note:esc(t.err || 'A filter is a { … } document.'), view:view(c.docs, []), kind:'fail'}); return {steps}; }
    const f = t.v, gate = nqShow(f, 0).slice(0, 44), res = [];
    { const read = Object.keys(f).filter(k=> k[0]!=='$').map(k=> k.split('.')[0]); if(read.length) F = ['name', ...new Set(read.filter(k=> k!=='name'))]; }
    const bad = nqTry(()=> c.find(f)); if(bad && bad.err!==undefined){ steps.push({note:'The query failed: ' + esc(bad.err), view:view(c.docs, []), log:[[`db.products.find(${nqShow(f, 0)})`, bad.err, 'bad']], kind:'fail'}); return {steps}; }
    steps.push({note:`find(${esc(nqShow(f, 0))}): with no index to help, MongoDB checks every document against the filter, one by one. All the conditions must be true.`, view:view(c.docs, [], null, false, gate), log:[[`db.products.find(${nqShow(f, 0)})`, '…']]});
    let left = c.docs.slice();
    c.docs.forEach((d, i)=>{
      const ok = nqMatch(d, f), w = mgWhy(d, f), fail = w.find(x=> !x.ok);
      if(ok){ res.push(d); left = left.filter(x=> x!==d); }
      steps.push({note:`${esc(d.name)}: ${ok ? w.map(x=> esc(x.say)).join('; ') + '. It matches and goes into the result.' : esc(fail ? fail.say : 'the filter is false') + '. It stays behind.'}`,
        view:view(left, res, d, ok, gate), metrics:[['Examined', i + 1], ['Matched', res.length]], kind: ok ? 'ok' : 'info'});
    });
    const e = c.explain(f);
    steps.push({note:`Done: ${res.length} of ${c.docs.length} matched. Every document was examined to find them; on a big collection an index on the filtered field avoids that.`, view:view(left, res, 'done', false, gate),
      log:[[`db.products.find(${nqShow(f, 0)})`, res.length ? res.map(d=> mgOne(d)).join('\n') : '(no documents)']], metrics:[['Examined', e.executionStats.totalDocsExamined], ['Matched', res.length], ['Plan', e.winningPlan.stage]]});
    return {steps};
  },
  draw: mgFlowDraw,
};

/* ---------- 3. Arrays and nested documents ---------- */
export const MG_ARRAY_Q = {
  plain:{f:{'ratings.user':'ana', 'ratings.stars':5}, say:'Two conditions on fields inside the ratings list'},
  elem:{f:{ratings:{$elemMatch:{user:'ana', stars:5}}}, say:'$elemMatch: one rating must pass both'},
  all:{f:{tags:{$all:['indoor', 'pet-safe']}}, say:'$all: the list must contain every value'},
  size:{f:{tags:{$size:1}}, say:'$size: lists with exactly one tag'},
  one:{f:{tags:'outdoor'}, say:'A plain value matches any element'},
};
NQ_SIMS['mongo-arrays'] = {
  title:'Queries that reach into lists', engine:'doc',
  controls:[{k:'q', type:'seg', label:'Query', opts:[['plain', '"ratings.user" and "ratings.stars"'], ['elem', '$elemMatch'], ['all', '$all'], ['size', '$size'], ['one', 'tags: "outdoor"']], def:'plain'}],
  run(p){
    const c = mgShop(), Q = MG_ARRAY_Q[p.q], f = Q.f, steps = [], res = [];
    const lists = p.q==='plain' || p.q==='elem' ? 'ratings' : 'tags', show = d=> ({_id:d._id, name:d.name, [lists]:d[lists]});
    /* only the document being checked is opened up; the others are one-line chips, so eight documents with their
       lists still fit a laptop screen (LR2-VIS-001) */
    const F = lists==='tags' ? ['_id', 'name', 'tags'] : ['name'];
    const view = (cur, hi, ok)=> ({cols:[{id:'c', title:'products', cap:'8 documents', cls:lists==='tags' ? '' : 'mg-inline', docs:c.docs.filter(d=> !res.includes(d)).map(d=> ({d:d===cur || lists==='tags' ? show(d) : {name:d.name}, full:d===cur, fields:F, k:mgKey(d), hi: d===cur ? hi : [], cls: d===cur ? (ok ? 'cur' : 'fail cur') : ''}))},
      {id:'r', title:'result', cap:`${res.length} matched`, gate:Q.say.split(':')[0], docs:res.map(d=> ({d:d===cur || lists==='tags' ? show(d) : {name:d.name}, full:d===cur, fields:F, k:mgKey(d), cls: d===cur ? 'new' : ''}))}]});
    steps.push({note:`${esc(Q.say)}: <code>${esc(nqShow(f, 0))}</code>. Watch which list elements make each document match.`, view:view(), log:[[`db.products.find(${nqShow(f, 0)})`, '…']]});
    for(const d of c.docs){
      const ok = nqMatch(d, f); let say = '', hi = [];
      if(p.q==='plain' || p.q==='elem'){
        const u = d.ratings.map((r, i)=> r.user==='ana' ? i : -1).filter(i=> i >= 0), s = d.ratings.map((r, i)=> r.stars===5 ? i : -1).filter(i=> i >= 0);
        const both = u.filter(i=> s.includes(i));
        hi = [...new Set([...u, ...s])].map(i=> 'ratings.' + i);
        if(!d.ratings.length) say = 'no ratings at all, so nothing can match.';
        else if(p.q==='plain') say = u.length && s.length ? `user "ana" is in rating ${u.join(', ')} and 5 stars is in rating ${s.join(', ')}. ${both.length ? 'The same rating has both.' : 'Different ratings, but each condition only needs some element, so it still matches.'}` : `${u.length ? '' : 'no rating is by ana'}${!u.length && !s.length ? ' and ' : ''}${s.length ? '' : 'no rating has 5 stars'}.`;
        else say = both.length ? `rating ${both[0]} is by ana with 5 stars: one element passes both.` : u.length && s.length ? `ana's rating has ${d.ratings[u[0]].stars} stars and the 5-star rating is someone else's. No single element passes both, so no match.` : 'no single rating is ana\'s 5-star one.';
      } else if(p.q==='all'){ const have = ['indoor', 'pet-safe'].filter(x=> d.tags.includes(x)); hi = d.tags.map((t, i)=> have.includes(t) ? 'tags.' + i : null).filter(Boolean); say = `tags ${nqShow(d.tags, 0)} ${have.length===2 ? 'contain both values.' : `are missing ${['indoor', 'pet-safe'].filter(x=> !have.includes(x)).join(' and ')}.`}`; }
      else if(p.q==='size'){ hi = d.tags.length===1 ? ['tags'] : []; say = `tags has ${d.tags.length} element${d.tags.length===1 ? '' : 's'}.`; }
      else { const i = d.tags.indexOf('outdoor'); hi = i >= 0 ? ['tags.' + i] : []; say = i >= 0 ? `element ${i} of tags is "outdoor".` : `no element of ${nqShow(d.tags, 0)} is "outdoor".`; }
      if(ok) res.push(d);
      steps.push({note:`${esc(d.name)}: ${esc(say)}${ok ? ' Match.' : ''}`, view:view(d, hi, ok), metrics:[['Matched', res.length]], kind: ok ? 'ok' : 'info'});
    }
    const real = c.find(f).map(d=> d.name);
    steps.push({note:`${res.length} match: ${esc(real.join(', ') || 'none')}.${p.q==='plain' || p.q==='elem' ? (()=>{ const a = c.find(MG_ARRAY_Q.plain.f).map(d=> d.name), b = c.find(MG_ARRAY_Q.elem.f).map(d=> d.name), extra = a.filter(x=> !b.includes(x));
      return p.q==='plain' ? ` $elemMatch would match only ${esc(b.join(' and '))}: it needs one rating that is both by ana and 5 stars.` : ` The two separate conditions would also match ${esc(extra.join(', '))}, where ana's rating and the 5-star rating are different elements.`; })() : ''}`, view:view(), log:[[`db.products.find(${nqShow(f, 0)}, { name: 1, _id: 0 })`, c.find(f, {projection:{name:1, _id:0}}).map(d=> nqShow(d, 0)).join('\n') || '(no documents)']], metrics:[['Matched', res.length]]});
    return {steps};
  },
  draw: mgFlowDraw,
};

/* ---------- 4. Projection, sort, skip and limit ---------- */
NQ_SIMS['mongo-shape'] = {
  title:'Sort, then skip, then limit, then project', engine:'doc',
  controls:[
    {k:'sort', type:'seg', label:'Sort by', opts:[['price', 'price, cheapest first'], ['-price', 'price, dearest first'], ['name', 'name, A to Z']], def:'price'},
    {k:'page', type:'range', label:'Page (3 per page)', min:1, max:3, def:2},
    {k:'proj', type:'seg', label:'Fields', opts:[['some', '{ name: 1, price: 1, _id: 0 }'], ['all', 'every field']], def:'some'},
  ],
  run(p){
    const c = mgShop(), steps = [], F = ['_id', 'name', 'price', 'stock'];
    const sort = p.sort==='name' ? {name:1} : {price:p.sort==='price' ? 1 : -1}, skip = (p.page - 1)*3, proj = p.proj==='some' ? {name:1, price:1, _id:0} : null;
    const one = (docs, note, extra={})=> steps.push({note, view:{cols:[{id:'c', title:extra.title || 'products', cap:`${docs.length} document${docs.length===1 ? '' : 's'}`, docs:docs.map(d=> ({d, k:mgKey(d), fields:extra.fields || F, hi:extra.hi || [], cls:extra.cls ? extra.cls(d) : ''}))}]}, ...extra.meta});
    const cmd = `db.products.find({}${proj ? ', ' + nqShow(proj, 0) : ''}).sort(${nqShow(sort, 0)}).skip(${skip}).limit(3)`;
    one(c.docs, `The cursor <code>${esc(cmd)}</code>. Whatever order you chain them in, MongoDB sorts first, then skips, then limits, then shapes each document.`, {meta:{log:[[cmd, '…']]}});
    const sorted = nqSort(c.docs.slice(), sort);
    one(sorted, `Sort by ${esc(Object.keys(sort)[0])} ${Object.values(sort)[0]===1 ? 'ascending' : 'descending'}: the documents slide into order.`, {hi:[Object.keys(sort)[0]], title:'sorted'});
    const kept = sorted.slice(skip, skip + 3);
    if(skip) one(sorted, `skip(${skip}) passes over the first ${skip} for page ${p.page}. The server still had to sort them to know which ones to skip.`, {title:'sorted', cls:d=> sorted.indexOf(d) < skip ? 'fail cur' : kept.includes(d) ? 'cur' : 'dim'});
    one(kept, `limit(3) keeps ${kept.length}. The other ${sorted.length - kept.length}, skipped or past the limit, are not sent.`, {title:'page ' + p.page, hi:[Object.keys(sort)[0]]});
    const out = c.find({}, {sort, skip, limit:3, projection:proj || undefined});
    if(proj) steps.push({note:'The projection keeps only name and price, and drops _id, which is included unless you say _id: 0. Less data travels to the app.', view:{cols:[{id:'c', title:'page ' + p.page, cap:`${out.length} documents`, docs:kept.map((d, i)=> ({d:out[i], k:mgKey(d)}))}]}, log:[[cmd, out.map(d=> nqShow(d, 0)).join('\n')]], metrics:[['Sorted', c.docs.length], ['Returned', out.length]]});
    else steps.push({note:'No projection: every field of each document is sent to the app.', view:{cols:[{id:'c', title:'page ' + p.page, cap:`${out.length} documents`, docs:kept.map(d=> ({d, k:mgKey(d)}))}]}, log:[[cmd, out.map(d=> nqShow(d, 0)).join('\n')]], metrics:[['Sorted', c.docs.length], ['Returned', out.length]],
      deep:'skip(n) still walks past n documents. For deep pages, remember the last value you showed and ask for the next ones: find({ price: { $gt: lastPrice } }).sort({ price: 1 }).limit(3).'});
    return {steps};
  },
  draw: mgFlowDraw,
};

/* ---------- 5. Update operators ---------- */
export function mgChanged(a, b){ return [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(k=> !nqEq(a[k], b[k])); }
NQ_SIMS['mongo-update'] = {
  title:'Changing fields in place', engine:'doc',
  controls:[
    {k:'filter', type:'text', label:'Filter', def:'{ cat: "herb" }'},
    {k:'upd', type:'text', label:'Update', def:'{ $inc: { stock: -1 }, $addToSet: { tags: "sale" } }'},
    {k:'many', type:'seg', label:'Method', opts:[['one', 'updateOne'], ['many', 'updateMany']], def:'many'},
  ],
  run(p){
    const c = mgShop(), steps = [], F = ['_id', 'name', 'cat', 'price', 'stock', 'tags'];
    const tf = mgParse(p.filter, 'filter'), tu = mgParse(p.upd, 'update');
    const view = (hl, fresh)=> ({cols:[{id:'c', title:'products', cap:'8 documents', docs:c.docs.map(d=> ({d, k:mgKey(d), fields:F, cls: hl && hl.has(JSON.stringify(d._id)) ? (fresh ? 'new' : 'cur') : '', fresh: fresh && fresh[JSON.stringify(d._id)] || []}))}]});
    if(tf.err || tu.err || !mgDoc(tf.v) || !mgDoc(tu.v)){ steps.push({note:esc(tf.err || tu.err || 'The filter and the update must both be { … } documents.'), view:view(), kind:'fail'}); return {steps}; }
    const f = tf.v, u = tu.v, m = p.many==='many' ? 'updateMany' : 'updateOne', cmd = `db.products.${m}(${nqShow(f, 0)}, ${nqShow(u, 0)})`;
    const hits = c.docs.filter(d=> nqMatch(d, f)), target = p.many==='many' ? hits : hits.slice(0, 1);
    steps.push({note:`${m} first finds ${p.many==='many' ? 'every document' : 'the first document'} matching <code>${esc(nqShow(f, 0))}</code>: ${target.length ? target.map(d=> esc(d.name)).join(', ') : 'none'}.${p.many==='one' && hits.length > 1 ? ` ${hits.length - 1} more match but updateOne stops at one.` : ''}`, view:view(new Set(target.map(d=> JSON.stringify(d._id)))), log:[[cmd, '…']]});
    const before = c.docs.map(nqClone);
    const r = nqTry(()=> p.many==='many' ? c.updateMany(f, u) : c.updateOne(f, u));
    if(r.err!==undefined){ steps.push({note:'The update was refused: ' + esc(r.err) + '. Update operators start with $, like $set or $inc; a plain document would replace the whole thing.', view:view(), log:[[cmd, 'MongoServerError: ' + r.err, 'bad']], kind:'fail'}); return {steps}; }
    const fresh = {}; c.docs.forEach((d, i)=>{ const ch = mgChanged(before[i], d); if(ch.length) fresh[JSON.stringify(d._id)] = ch; });
    steps.push({note:`Each operator changes only the fields it names, on the server, without reading the document into your app first. ${r.modifiedCount} document${r.modifiedCount===1 ? '' : 's'} changed${r.matchedCount > r.modifiedCount ? `; ${r.matchedCount - r.modifiedCount} matched but already had those values, so nothing was written` : ''}.`,
      view:view(new Set(Object.keys(fresh)), fresh), log:[[cmd, `{ acknowledged: true, matchedCount: ${r.matchedCount}, modifiedCount: ${r.modifiedCount} }`]], metrics:[['Matched', r.matchedCount], ['Modified', r.modifiedCount]], kind:'ok'});
    if(Object.keys(fresh).length){ const again = nqTry(()=> p.many==='many' ? c.updateMany(f, u) : c.updateOne(f, u));
      if(again.err===undefined) steps.push({note:`Run the same update again: ${again.modifiedCount} modified. ${Object.keys(u).some(k=> k==='$inc' || k==='$push' || k==='$mul') ? '$inc and $push change the document every time they run, so a retried request applies twice.' : '$set and $addToSet leave a document that already has the values unchanged, so retrying is safe.'}`, view:view(), log:[[cmd, `{ acknowledged: true, matchedCount: ${again.matchedCount}, modifiedCount: ${again.modifiedCount} }`]], metrics:[['Matched', again.matchedCount], ['Modified', again.modifiedCount]]}); }
    return {steps};
  },
  draw: mgFlowDraw,
};

/* ---------- 6. Upserts and deletes ---------- */
NQ_SIMS['mongo-upsert-delete'] = {
  title:'Upsert, deleteOne and deleteMany', engine:'doc',
  controls:[{k:'op', type:'seg', label:'Operation', opts:[['new', 'Upsert a new product'], ['old', 'Upsert one that exists'], ['one', 'deleteOne herbs'], ['many', 'deleteMany out of stock']], def:'new'}],
  run(p){
    const c = mgShop(), steps = [], F = ['_id', 'name', 'cat', 'price', 'stock'];
    const view = (cls={})=> ({cols:[{id:'c', title:'products', cap:`${c.docs.length} documents`, docs:c.docs.map(d=> ({d, k:mgKey(d), fields:F, cls:cls[JSON.stringify(d._id)] || ''}))}]});
    steps.push({note:'Eight products.', view:view(), metrics:[['Documents', c.docs.length]]});
    if(p.op==='new' || p.op==='old'){
      const f = p.op==='new' ? {name:'Sage'} : {name:'Mint'}, u = {$set:{cat:'herb', price:7}}, cmd = `db.products.updateOne(${nqShow(f, 0)}, ${nqShow(u, 0)}, { upsert: true })`;
      const hit = c.docs.find(d=> nqMatch(d, f));
      steps.push({note: hit ? `Look for ${esc(f.name)}: found, _id ${hit._id}.` : `Look for ${esc(f.name)}: nothing matches.`, view:view(hit ? {[JSON.stringify(hit._id)]:'cur'} : {}), log:[[cmd, '…']]});
      const r = c.updateOne(f, u, {upsert:true});
      const nd = r.upsertedId ? c.docs[c.docs.length - 1] : hit;
      steps.push({note: r.upsertedId ? `Because of upsert: true, a new document is built from the filter (name: "Sage") plus the $set fields, and inserted with a new _id. One call means "update it, or create it if it is missing".` : `It exists, so upsert acts like a normal update: price becomes 7. No second Mint appears.`,
        view:view({[JSON.stringify(nd._id)]: r.upsertedId ? 'fresh' : 'new'}), log:[[cmd, `{ acknowledged: true, matchedCount: ${r.matchedCount}, modifiedCount: ${r.modifiedCount}, upsertedId: ${r.upsertedId ? nqShow(r.upsertedId) : 'null'} }`]], metrics:[['Documents', c.docs.length], ['Matched', r.matchedCount], ['Upserted', r.upsertedId ? 1 : 0]], kind:'ok',
        deep:'Two upserts racing on a field with no unique index can both insert. Put a unique index on the field you upsert by, so the second one fails and can be retried as an update.'});
    } else {
      const f = p.op==='one' ? {cat:'herb'} : {stock:0}, m = p.op==='one' ? 'deleteOne' : 'deleteMany', cmd = `db.products.${m}(${nqShow(f, 0)})`;
      const hits = c.docs.filter(d=> nqMatch(d, f)), gone = p.op==='one' ? hits.slice(0, 1) : hits;
      steps.push({note:`${m}(${esc(nqShow(f, 0))}) matches ${hits.length}: ${hits.map(d=> esc(d.name)).join(', ')}.${p.op==='one' ? ' deleteOne removes only the first, in the order the server meets them.' : ''}`, view:view(Object.fromEntries(gone.map(d=> [JSON.stringify(d._id), 'fail cur']))), log:[[cmd, '…']]});
      const r = p.op==='one' ? c.deleteOne(f) : c.deleteMany(f);
      steps.push({note:`${r.deletedCount} deleted. There is no undo and no recycle bin: deleteMany({}) with an empty filter would remove every document.`, view:view(), log:[[cmd, `{ acknowledged: true, deletedCount: ${r.deletedCount} }`]], metrics:[['Documents', c.docs.length], ['Deleted', r.deletedCount]], kind:'ok'});
    }
    return {steps};
  },
  draw: mgFlowDraw,
};

/* ---------- 7. Embed or reference ---------- */
/* BSON size of a post holding n comments, worked out from the BSON spec and checked against nqBson for small n */
export const MG_COMMENT = i=> ({by:'user' + String(i % 1000).padStart(3, '0'), text:'Lovely photo of the garden!', at:i});
export function mgPostSize(n){
  const base = nqBson({_id:1, title:'Our spring garden', author:'ana'}).size;
  const c = nqBson(MG_COMMENT(0)).size;   /* every comment has the same size: fixed-width fields */
  let arr = 5; for(let i=0;i<n;i++) arr += 1 + String(i).length + 1 + c;
  return base + 1 + 'comments'.length + 1 + arr;
}
export const MG_16MB = 16*1024*1024;
NQ_SIMS['mongo-model'] = {
  title:'Comments inside the post, or beside it', engine:'doc',
  controls:[
    {k:'design', type:'seg', label:'Design', opts:[['embed', 'Embed comments in the post'], ['ref', 'Comments in their own collection']], def:'embed'},
    {k:'n', type:'range', label:'Comments on the post', min:10, max:300000, step:10, def:50, fmt:nqFmt},
  ],
  run(p){
    const steps = [], n = +p.n, c1 = nqBson(MG_COMMENT(0)).size, post = nqBson({_id:1, title:'Our spring garden', author:'ana'}).size;
    const show = Math.min(3, n), cm = Array.from({length:show}, (_, i)=> MG_COMMENT(n - show + i));
    const size = mgPostSize(n), over = size > MG_16MB;
    const fmtB = b=> b >= 1048576 ? (b/1048576).toFixed(2) + ' MB' : b >= 1024 ? (b/1024).toFixed(1) + ' KB' : b + ' bytes';
    const v = extra=> ({design:p.design, n, size, c1, post, cm, ...extra});
    if(p.design==='embed'){
      steps.push({note:`One posts document holds the post and all ${nqFmt(n)} comments in a list. Its size is ${fmtB(size)} (exact BSON arithmetic).`, view:v({}), metrics:[['Post document', fmtB(size)], ['Limit', '16 MB']], log:[['db.posts.findOne({ _id: 1 })', `{ _id: 1, title: 'Our spring garden', author: 'ana', comments: [ … ${n} … ] }`]]});
      steps.push({note:`Show the post with its comments: one read, one document. ${n <= 500 ? 'Great while the list is small.' : `But to show 10 comments the server reads all ${fmtB(size)}.`}`, view:v({read:'all'}), metrics:[['Documents read', 1], ['Bytes read', fmtB(size)]], kind: n > 500 ? 'stale' : 'ok'});
      steps.push({note: over ? `Add comment ${nqFmt(n + 1)}: the document would be ${fmtB(mgPostSize(n + 1))}, over MongoDB's 16 MB limit per document. The update is refused. An unbounded list inside a document always hits this wall.` : `Add a comment with $push: the whole ${fmtB(size)} document is rewritten on disk, and grows by ${1 + String(n).length + 1 + c1} bytes.`,
        view: over ? v({add:true, over}) : v({add:true, n:n + 1, size:mgPostSize(n + 1), cm:Array.from({length:Math.min(3, n + 1)}, (_, i)=> MG_COMMENT(n + 1 - Math.min(3, n + 1) + i))}), log:[['db.posts.updateOne({ _id: 1 }, { $push: { comments: { by: "ben", text: "…" } } })', over ? 'MongoServerError: BSONObjectTooLarge: document is larger than the maximum size 16777216' : '{ acknowledged: true, matchedCount: 1, modifiedCount: 1 }', over ? 'bad' : '']], metrics:[['Post document', fmtB(over ? size : mgPostSize(n + 1))], ['16 MB used', Math.min(999, Math.round(100*(over ? size : mgPostSize(n + 1))/MG_16MB)) + '%', over ? 'bad' : size > MG_16MB*.5 ? 'warn' : '']], kind: over ? 'fail' : 'info'});
    } else {
      const ten = Math.min(10, n);
      steps.push({note:`The post is a small document (${post} bytes). Each comment is its own document in comments, with postId pointing back (${c1 + 12} bytes each).`, view:v({}), metrics:[['Post document', post + ' bytes'], ['Comment documents', nqFmt(n)]], log:[['db.comments.createIndex({ postId: 1, at: -1 })', "'postId_1_at_-1'"]]});
      steps.push({note:`Show the post with its latest ${ten} comments: two queries. The index on (postId, at) finds the newest ${ten} directly, however many there are.`, view:v({read:'ten'}), metrics:[['Queries', 2], ['Documents read', 1 + ten], ['Bytes read', fmtB(post + ten*(c1 + 12))]], kind:'ok',
        log:[['db.posts.findOne({ _id: 1 })', '1 document'], ['db.comments.find({ postId: 1 }).sort({ at: -1 }).limit(10)', ten + ' documents']]});
      steps.push({note:'Add a comment: insert one small document. The post never grows, so there is no size limit to hit.', view:v({add:true, n:n + 1, cm:Array.from({length:Math.min(3, n + 1)}, (_, i)=> MG_COMMENT(n + 1 - Math.min(3, n + 1) + i))}), log:[['db.comments.insertOne({ postId: 1, by: "ben", text: "…", at: … })', '{ acknowledged: true }']], metrics:[['Written', (c1 + 12) + ' bytes']], kind:'ok'});
    }
    steps.push({note: p.design==='embed' ? 'Embed what is read together and stays small (a few addresses, an order\'s lines). Reference what grows without bound.' : 'Reference costs a second query, or a $lookup, every time you need both. Choose it when the "many" side can grow large.', view:v({})});
    return {steps};
  },
  draw(v){
    const gauge = Math.min(100, 100*v.size/MG_16MB);
    const cm = v.cm.map((c, i)=> `<div class="mg-chip${v.read==='ten' ? ' cur' : ''}${v.add && i===v.cm.length - 1 ? ' fresh' : ''}" data-k="cm${c.at}"><span class="mg-f"><i>by</i>'${nqEsc(c.by)}'</span><span class="mg-f"><i>at</i>${c.at}</span></div>`).join('');
    if(v.design==='embed') return `<div class="mg-model"><div class="mg-big${v.read ? ' cur' : ''}${v.over ? ' fail cur' : ''}" data-k="post"><header><b>posts</b> · _id 1</header><div class="mg-f"><i>title</i>'Our spring garden'</div><div class="mg-f"><i>comments</i>[ ${nqFmt(v.n)} comments ]</div><div class="mg-nest">${v.n > 3 ? `<p class="mg-none">… ${nqFmt(v.n - 3)} earlier comments …</p>` : ''}${cm}</div></div>
      <div class="mg-gauge"><span>Document size</span><b>${v.size >= 1048576 ? (v.size/1048576).toFixed(2) + ' MB' : (v.size/1024).toFixed(1) + ' KB'}</b><i class="${v.over ? 'bad' : gauge > 50 ? 'warn' : ''}"><em style="width:${gauge.toFixed(2)}%"></em></i><small>16 MB limit</small></div></div>`;
    return `<div class="mg-model ref"><div class="mg-big${v.read ? ' cur' : ''}" data-k="post"><header><b>posts</b> · _id 1</header><div class="mg-f"><i>title</i>'Our spring garden'</div><div class="mg-f"><i>author</i>'ana'</div></div>
      <div class="sq-arw mg-gate" aria-hidden="true"><svg viewBox="0 0 40 16"><path d="M2 8h34M30 3l6 5-6 5"/></svg><span>postId: 1</span></div>
      <section class="mg-col" data-home="cm"><header><b>comments</b><small>${nqFmt(v.n)} documents</small></header><div class="mg-col-b">${v.n > 3 ? `<p class="mg-none">… ${nqFmt(v.n - 3)} more …</p>` : ''}${cm}</div></section></div>`;
  },
};

/* ---------- 8. Schema validation ---------- */
export const MG_SCHEMA = {$jsonSchema:{bsonType:'object', required:['name', 'price'], properties:{name:{bsonType:'string', minLength:2}, price:{bsonType:'number', minimum:0}, tags:{bsonType:'array'}}}};
NQ_SIMS['mongo-validate'] = {
  title:'A validator guards the door', engine:'doc',
  controls:[
    {k:'doc', type:'text', label:'Insert', def:'{ name: "Sage", price: -3 }'},
    {k:'guard', type:'seg', label:'Collection', opts:[['none', 'No validator'], ['schema', 'With a $jsonSchema validator']], def:'schema'},
  ],
  run(p){
    const c = mgShop(p.guard==='schema' ? {validator:MG_SCHEMA} : {}), steps = [], F = ['_id', 'name', 'price', 'tags'];
    const view = (extra, cls)=> ({cols:[{id:'c', title:'products', cap:`${c.docs.length} documents`, docs:[...c.docs.slice(-4).map(d=> ({d, k:mgKey(d), fields:F, cls: cls && cls===JSON.stringify(d._id) ? 'fresh' : ''})), ...(extra ? [{d:extra, k:'bad', fields:Object.keys(extra), cls:'fail cur'}] : [])]}]});
    steps.push({note: p.guard==='schema' ? 'This collection was created with a validator: name must be text of 2 or more characters, price a number of at least 0, tags a list. Every insert and update is checked against it.' : 'This collection has no validator. Any document goes in, whatever its shape.', view:view(),
      log:[[p.guard==='schema' ? `db.createCollection("products", { validator: ${nqShow(MG_SCHEMA, 0)} })` : 'db.createCollection("products")', '{ ok: 1 }']]});
    const t = mgParse(p.doc, 'document');
    if(t.err || !mgDoc(t.v)){ steps.push({note:esc(t.err || 'Your document must be a { … } document.'), view:view(), kind:'fail'}); return {steps}; }
    const d = Object.assign({_id:9}, t.v), cmd = `db.products.insertOne(${nqShow(d, 0)})`;
    const why = nqValidate(d, MG_SCHEMA.$jsonSchema), r = nqTry(()=> c.insertOne(d));
    if(r.err!==undefined) steps.push({note:`Rejected: ${esc(why.join('; ') || r.err)}. The bad document never reaches the collection.`, view:view(d), log:[[cmd, 'MongoServerError: ' + r.err, 'bad']], metrics:[['Rules broken', why.length, 'bad']], kind:'fail'});
    else steps.push({note: why.length ? `Accepted, even though it breaks the rules a validator would check (${esc(why.join('; '))}). Nothing stops it.` : 'Accepted: it passes every rule.', view:view(null, '9'), log:[[cmd, '{ acknowledged: true, insertedId: 9 }']], metrics:[['Rules broken', why.length, why.length ? 'bad' : '']], kind: why.length ? 'stale' : 'ok'});
    const avg = c.aggregate([{$group:{_id:null, avg:{$avg:'$price'}, n:{$sum:1}}}])[0];
    steps.push({note:`Average price over ${avg.n} products: ${avg.avg==null ? 'none' : Math.round(avg.avg*100)/100}.${why.length && r.err===undefined ? ' Bad data quietly flows into every report that reads it.' : ''}`, view:view(), log:[['db.products.aggregate([{ $group: { _id: null, avg: { $avg: "$price" } } }])', nqShow([{_id:null, avg:avg.avg==null ? null : Math.round(avg.avg*1000)/1000}], 0)]], metrics:[['Average price', avg.avg==null ? '–' : String(Math.round(avg.avg*100)/100)]],
      deep:'A validator can also run with validationAction: "warn" (log, do not reject) while you clean up old data, and validationLevel: "moderate" to check only documents that already pass.'});
    return {steps};
  },
  draw: mgFlowDraw,
};

/* ---------- index pictures: the sorted entries and the documents they point at ---------- */
export function mgIndexView(c, ixName, o={}){
  const ix = c.indexes.find(x=> x.name===ixName), ents = ix ? c.entries(ix) : [];
  return {ix: ix ? {name:ix.name, key:ix.key, ents:ents.map((e, i)=> ({k:e.k, pos:e.pos, id:c.docs[e.pos]._id, on:o.walk && i >= o.walk[0] && i <= o.walk[1]}))} : null,
    docs:c.docs.map((d, i)=> ({id:d._id, label:o.label ? o.label(d) : '', st: o.fetched && o.fetched.has(i) ? (o.match && o.match.has(i) ? 'hit' : 'look') : o.scanAll ? (o.match && o.match.has(i) ? 'hit' : 'look') : ''})), ...o.extra};
}
export function mgIndexDraw(v){
  const ents = v.ix ? v.ix.ents : [];
  const show = ents.length > 48 ? ents.filter((e, i)=> e.on || i % Math.ceil(ents.length/40)===0) : ents;
  return `<div class="mg-ix">${v.ix ? `<section class="mg-ixl"><header><b>index ${nqEsc(v.ix.name)}</b><small>${ents.length} entries, sorted</small></header><ol>${show.map(e=> `<li class="${e.on ? 'on' : ''}"><span>${nqEsc(e.k.map(x=> nqShow(x, 0)).join(' · '))}</span><i>→ ${nqEsc(String(e.id))}</i></li>`).join('')}</ol>${ents.length > show.length ? `<p class="mg-none">${ents.length - show.length} entries not drawn</p>` : ''}</section>` : `<section class="mg-ixl none"><header><b>no index on this field</b></header><p class="mg-none">Only the _id index exists, which does not help this filter.</p></section>`}
    <section class="mg-grid"><header><b>products</b><small>${v.docs.length} documents in storage order</small></header><div>${v.docs.map(d=> `<span class="mg-cell ${d.st}" title="_id ${nqEsc(String(d.id))}">${nqEsc(d.label)}</span>`).join('')}</div></section></div>`;
}

/* ---------- 9. Indexes: COLLSCAN and IXSCAN ---------- */
NQ_SIMS['mongo-index'] = {
  title:'Reading everything, or walking an index', engine:'doc',
  controls:[
    {k:'ix', type:'seg', label:'Index', opts:[['none', 'Only _id'], ['price', '{ price: 1 }'], ['cat', '{ cat: 1 }']], def:'none'},
    {k:'q', type:'seg', label:'Query', opts:[['price', '{ price: { $gte: 90 } }'], ['cat', '{ cat: "tree" }']], def:'price'},
    {k:'n', type:'range', label:'Documents', min:40, max:400, step:20, def:120},
  ],
  run(p){
    const c = mgCatalogue(+p.n), steps = [], f = p.q==='price' ? {price:{$gte:90}} : {cat:'tree'};
    if(p.ix!=='none') c.createIndex({[p.ix]:1});
    const ixName = p.ix==='none' ? null : p.ix + '_1', label = d=> p.q==='price' ? String(d.price) : d.cat.slice(0, 2);
    const match = new Set(c.docs.map((d, i)=> nqMatch(d, f) ? i : -1).filter(i=> i >= 0));
    const e = c.explain(f), plan = c.plan(f), cmd = `db.products.find(${nqShow(f, 0)}).explain("executionStats")`;
    steps.push({note:`${nqFmt(c.docs.length)} products. ${ixName ? `There is an index on ${p.ix}: a sorted list of (${p.ix}, pointer to the document).` : 'The only index is on _id.'} Query: <code>${esc(nqShow(f, 0))}</code>.`, view:mgIndexView(c, ixName, {label}), log:ixName ? [[`db.products.createIndex({ ${p.ix}: 1 })`, `'${ixName}'`]] : []});
    if(plan.stage==='COLLSCAN'){
      steps.push({note:`${ixName ? `The index is on ${p.ix}, but the filter is on ${Object.keys(f)[0]}, so it cannot help. ` : ''}COLLSCAN: read every document and test it. ${match.size} of ${c.docs.length} match.`, view:mgIndexView(c, ixName, {label, scanAll:true, match}), metrics:[['Plan', 'COLLSCAN', 'warn'], ['Keys examined', e.executionStats.totalKeysExamined], ['Docs examined', e.executionStats.totalDocsExamined, 'warn'], ['Returned', e.executionStats.nReturned]], log:[[cmd, `{ stage: 'COLLSCAN', totalDocsExamined: ${e.executionStats.totalDocsExamined}, nReturned: ${e.executionStats.nReturned} }`]], kind:'stale'});
    } else {
      const ix = c.indexes.find(x=> x.name===ixName), ents = c.entries(ix), lead = plan.bounds;
      const inB = en => lead.every((fld, i)=> nqBound(nqPreds(f)[fld], en.k[i]));
      const first = ents.findIndex(inB), last = ents.length - 1 - [...ents].reverse().findIndex(inB);
      steps.push({note:`IXSCAN: jump straight to the first entry with ${esc(nqShow(f, 0))} in the sorted index (a B-tree search, a few steps), then walk forward while entries still match.`, view:mgIndexView(c, ixName, {label, walk: first >= 0 ? [first, last] : null}), metrics:[['Plan', 'IXSCAN', 'ok'], ['Keys examined', e.executionStats.totalKeysExamined]]});
      steps.push({note:`FETCH: follow the ${plan.docsExamined} pointers to their documents. ${c.docs.length - plan.docsExamined} documents are never touched.`, view:mgIndexView(c, ixName, {label, walk: first >= 0 ? [first, last] : null, fetched:new Set(plan.rows.map(d=> c.docs.indexOf(d))), match}),
        metrics:[['Plan', 'IXSCAN', 'ok'], ['Keys examined', e.executionStats.totalKeysExamined], ['Docs examined', e.executionStats.totalDocsExamined, 'ok'], ['Returned', e.executionStats.nReturned]], log:[[cmd, `{ stage: 'FETCH', inputStage: { stage: 'IXSCAN', indexName: '${ixName}' }, totalKeysExamined: ${e.executionStats.totalKeysExamined}, totalDocsExamined: ${e.executionStats.totalDocsExamined}, nReturned: ${e.executionStats.nReturned} }`]], kind:'ok'});
    }
    steps.push({note:`Docs examined for ${e.executionStats.nReturned} results: ${e.executionStats.totalDocsExamined}. ${plan.stage==='COLLSCAN' ? 'That grows with the whole collection.' : 'That grows only with the size of the answer.'} An index costs memory and a little time on every insert, because each insert also adds an index entry.`, view:mgIndexView(c, ixName, {label, match, scanAll:plan.stage==='COLLSCAN', fetched:plan.stage==='COLLSCAN' ? null : new Set(plan.rows.map(d=> c.docs.indexOf(d)))}), metrics:[['Docs examined', e.executionStats.totalDocsExamined], ['Returned', e.executionStats.nReturned], ['Ratio', (e.executionStats.totalDocsExamined/Math.max(1, e.executionStats.nReturned)).toFixed(1) + ' : 1']],
      deep:'This planner scores each index by how much of the filter it pins. MongoDB instead tries candidate plans for a short while and caches the winner; on a single-field query like this both choose the same plan.'});
    return {steps};
  },
  draw: mgIndexDraw,
};

/* ---------- 10. Compound indexes and the ESR rule ---------- */
export const MG_ESR = {esr:{cat:1, price:1, stock:1}, ers:{cat:1, stock:1, price:1}, rse:{stock:1, cat:1, price:1}};
NQ_SIMS['mongo-esr'] = {
  title:'Equality, Sort, Range', engine:'doc',
  controls:[{k:'ix', type:'seg', label:'Compound index', opts:[['esr', '{ cat: 1, price: 1, stock: 1 }'], ['ers', '{ cat: 1, stock: 1, price: 1 }'], ['rse', '{ stock: 1, cat: 1, price: 1 }']], def:'esr'}],
  run(p){
    const c = mgCatalogue(120), steps = [], key = MG_ESR[p.ix], f = {cat:'herb', stock:{$gte:20}}, sort = {price:1};
    const name = c.createIndex(key), e = c.explain(f, {sort}), plan = c.plan(f, sort), ix = c.indexes.find(x=> x.name===name), ents = c.entries(ix);
    const lead = plan.stage==='IXSCAN' ? plan.bounds : [], preds = nqPreds(f), inB = en => lead.every((fld, i)=> nqBound(preds[fld], en.k[i]));
    const first = ents.findIndex(inB), last = ents.length - 1 - [...ents].reverse().findIndex(inB);
    const label = d=> d.cat==='herb' ? String(d.stock) : '';
    const cmd = `db.products.find({ cat: "herb", stock: { $gte: 20 } }).sort({ price: 1 })`;
    const v = o=> mgIndexView(c, name, {label, ...o});
    steps.push({note:`The query has an Equality (cat is "herb"), a Sort (by price) and a Range (stock at least 20). The index ${esc(nqShow(key, 0))} keeps entries sorted by ${Object.keys(key).join(', then ')}.`, view:v({}), log:[[`db.products.createIndex(${nqShow(key, 0)})`, `'${name}'`]]});
    if(plan.stage==='COLLSCAN'){
      steps.push({note:`The index starts with stock, a range. With cat second, this planner cannot pin a narrow slice, so it reads every document and sorts the matches in memory.`, view:v({scanAll:true, match:new Set(c.docs.map((d, i)=> nqMatch(d, f) ? i : -1).filter(i=> i >= 0))}), metrics:[['Keys examined', e.executionStats.totalKeysExamined], ['Docs examined', e.executionStats.totalDocsExamined, 'bad'], ['Sort in memory', e.inMemorySort ? 'yes' : 'no', e.inMemorySort ? 'bad' : 'ok']], kind:'stale'});
    } else {
      steps.push({note:`Walk the slice of the index where ${lead.join(' and ')} ${lead.length > 1 ? 'are' : 'is'} pinned: ${e.executionStats.totalKeysExamined} keys.${p.ix==='esr' ? ' Inside the herb slice the entries are already in price order, but stock is checked on each one, so some keys are read and thrown away.' : p.ix==='ers' ? ' The slice is tight: cat, then stock from 20 up, so only matching keys are read.' : ' The index starts with a range, so the walk covers every category with stock from 20 up, and cat is checked afterwards on each one.'}`, view:v({walk: first >= 0 ? [first, last] : null}), metrics:[['Keys examined', e.executionStats.totalKeysExamined], ['Docs examined', e.executionStats.totalDocsExamined]]});
      steps.push({note: e.inMemorySort ? `But the matches come out in stock order, not price order. MongoDB must collect all ${e.executionStats.nReturned} and sort them in memory before returning the first one. On a big result that sort uses a lot of memory, and past 100 MB it has to spill to disk.` : `The matches come out already in price order, straight from the index, so nothing is sorted in memory and the first result can be returned at once.`,
        view:v({walk: first >= 0 ? [first, last] : null, fetched:new Set(plan.rows.map(d=> c.docs.indexOf(d))), match:new Set(c.docs.map((d, i)=> nqMatch(d, f) ? i : -1).filter(i=> i >= 0))}),
        metrics:[['Keys examined', e.executionStats.totalKeysExamined], ['Docs examined', e.executionStats.totalDocsExamined], ['Returned', e.executionStats.nReturned], ['Sort in memory', e.inMemorySort ? 'yes' : 'no', e.inMemorySort ? 'bad' : 'ok']], kind: e.inMemorySort ? 'stale' : 'ok'});
    }
    steps.push({note:'The ESR rule: put Equality fields first, then Sort fields, then Range fields. It trades a few extra keys examined for never sorting in memory, which is usually the better deal.', view:v({}), log:[[cmd + '.explain("executionStats")', `{ totalKeysExamined: ${e.executionStats.totalKeysExamined}, totalDocsExamined: ${e.executionStats.totalDocsExamined}, nReturned: ${e.executionStats.nReturned}, sort in memory: ${e.inMemorySort} }`]],
      metrics:[['Keys examined', e.executionStats.totalKeysExamined], ['Docs examined', e.executionStats.totalDocsExamined], ['Sort in memory', e.inMemorySort ? 'yes' : 'no', e.inMemorySort ? 'bad' : 'ok']]});
    return {steps};
  },
  draw: mgIndexDraw,
};

/* ---------- 11. Multikey and unique indexes ---------- */
NQ_SIMS['mongo-multikey'] = {
  title:'Indexes on lists, and unique indexes', engine:'doc',
  controls:[{k:'case', type:'seg', label:'Index', opts:[['multi', '{ tags: 1 } on a list'], ['unique', 'unique { name: 1 }'], ['late', 'unique index on duplicates']], def:'multi'}],
  run(p){
    const c = mgShop(), steps = [], label = d=> d.name.slice(0, 5);
    if(p.case==='multi'){
      const name = c.createIndex({tags:1}), ix = c.indexes.find(x=> x.name===name), ents = c.entries(ix);
      steps.push({note:`An index on tags, a list. MongoDB makes it multikey: one entry for every element of every list. 8 documents, ${ents.length} entries.`, view:mgIndexView(c, name, {label}), log:[['db.products.createIndex({ tags: 1 })', `'${name}'`]], metrics:[['Documents', 8], ['Index entries', ents.length]]});
      const f = {tags:'pet-safe'}, plan = c.plan(f), e = c.explain(f), first = ents.findIndex(x=> x.k[0]==='pet-safe'), last = ents.length - 1 - [...ents].reverse().findIndex(x=> x.k[0]==='pet-safe');
      steps.push({note:`find({ tags: "pet-safe" }) walks the "pet-safe" entries only: ${plan.docsExamined} documents, each list read once.`, view:mgIndexView(c, name, {label, walk:[first, last], fetched:new Set(plan.rows.map(d=> c.docs.indexOf(d))), match:new Set(plan.rows.map(d=> c.docs.indexOf(d)))}), metrics:[['Keys examined', e.executionStats.totalKeysExamined], ['Docs examined', e.executionStats.totalDocsExamined], ['Returned', e.executionStats.nReturned]], log:[['db.products.find({ tags: "pet-safe" })', c.find(f, {projection:{name:1, _id:0}}).map(d=> nqShow(d, 0)).join('\n')]], kind:'ok'});
      steps.push({note:'A document with a 50-tag list adds 50 entries, so long lists make the index large. And a compound index may contain at most one list field per document.', view:mgIndexView(c, name, {label}), metrics:[['Index entries', ents.length], ['Entries per document', (ents.length/8).toFixed(2)]]});
    } else if(p.case==='unique'){
      const name = c.createIndex({name:1}, {unique:true});
      steps.push({note:'A unique index on name: the index refuses a second entry with the same key.', view:mgIndexView(c, name, {label}), log:[['db.products.createIndex({ name: 1 }, { unique: true })', `'${name}'`]]});
      const d = {_id:9, name:'Mint', cat:'herb', price:2}, r = nqTry(()=> c.insertOne(d));
      steps.push({note:`Insert another Mint: ${esc(r.err)}. The insert is rejected, so two products can never share a name, even when two requests arrive at the same moment.`, view:mgIndexView(c, name, {label, walk:(()=>{ const i = c.entries(c.indexes.find(x=> x.name===name)).findIndex(x=> x.k[0]==='Mint'); return [i, i]; })()}), log:[[`db.products.insertOne(${nqShow(d, 0)})`, 'MongoServerError: ' + r.err, 'bad']], metrics:[['Documents', c.docs.length]], kind:'fail'});
      const ok = c.insertOne({_id:10, name:'Sage', cat:'herb', price:7});
      steps.push({note:'Sage is new, so it goes in and its entry lands in sorted position in the index.', view:mgIndexView(c, name, {label}), log:[['db.products.insertOne({ _id: 10, name: "Sage", cat: "herb", price: 7 })', `{ acknowledged: true, insertedId: ${ok.insertedId} }`]], metrics:[['Documents', c.docs.length]], kind:'ok'});
    } else {
      c.insertOne({_id:9, name:'Basil', cat:'herb', price:5});
      steps.push({note:'A second Basil sneaks in while there is no unique index.', view:mgIndexView(c, null, {label}), log:[['db.products.insertOne({ _id: 9, name: "Basil", … })', '{ acknowledged: true, insertedId: 9 }']], metrics:[['Documents', c.docs.length]]});
      const r = nqTry(()=> c.createIndex({name:1}, {unique:true}));
      steps.push({note:`Now try to add the unique index: ${esc(r.err)}. MongoDB will not build it until the duplicates are fixed. Add unique indexes before the data, not after.`, view:mgIndexView(c, null, {label}), log:[['db.products.createIndex({ name: 1 }, { unique: true })', 'MongoServerError: ' + r.err, 'bad']], kind:'fail'});
      const dup = c.aggregate([{$group:{_id:'$name', n:{$sum:1}}}, {$match:{n:{$gt:1}}}]);
      steps.push({note:'Find the duplicates with a pipeline, fix them, then build the index.', view:mgIndexView(c, null, {label}), log:[['db.products.aggregate([{ $group: { _id: "$name", n: { $sum: 1 } } }, { $match: { n: { $gt: 1 } } }])', nqShow(dup, 0)]]});
    }
    return {steps};
  },
  draw: mgIndexDraw,
};

/* ---------- 12. The aggregation pipeline ---------- */
export const MG_ORDERS = [
  {_id:101, city:'Pune', status:'paid', amount:40}, {_id:102, city:'Lagos', status:'paid', amount:25}, {_id:103, city:'Pune', status:'refunded', amount:60},
  {_id:104, city:'Oslo', status:'paid', amount:90}, {_id:105, city:'Lagos', status:'paid', amount:35}, {_id:106, city:'Pune', status:'paid', amount:15},
  {_id:107, city:'Oslo', status:'pending', amount:20}, {_id:108, city:'Lagos', status:'paid', amount:10},
];
NQ_SIMS['mongo-agg'] = {
  title:'Documents flowing through stages', engine:'doc',
  controls:[{k:'pipe', type:'text', label:'Pipeline', def:'[ { $match: { status: "paid" } }, { $group: { _id: "$city", total: { $sum: "$amount" }, orders: { $sum: 1 } } }, { $sort: { total: -1 } } ]'}],
  run(p){
    const c = new NqCollection('orders'); c.insertMany(MG_ORDERS.map(nqClone));
    const steps = [], t = mgParse(p.pipe, 'pipeline');
    const col = (id, title, docs, o={})=> ({id, title, cap:`${docs.length} document${docs.length===1 ? '' : 's'}`, gate:o.gate, docs:docs.map(d=> ({d, k:o.key ? o.key(d) : mgKey(d), cls:o.cls ? o.cls(d) : ''}))});
    if(t.err || !Array.isArray(t.v) || !t.v.every(mgDoc)){ steps.push({note:esc(t.err || 'A pipeline is a list of stages: [ { $match: … }, { $group: … } ].'), view:{cols:[col('in', 'orders', c.docs)]}, kind:'fail'}); return {steps}; }
    const r = nqTry(()=> nqAggregate(c.docs.map(nqClone), t.v, {}));
    const cmd = `db.orders.aggregate(${nqShow(t.v, 0)})`;
    if(r.err!==undefined){ steps.push({note:'The pipeline failed: ' + esc(r.err), view:{cols:[col('in', 'orders', c.docs)]}, log:[[cmd, 'MongoServerError: ' + r.err, 'bad']], kind:'fail'}); return {steps}; }
    steps.push({note:`${c.docs.length} orders enter the pipeline. Each stage takes the documents the stage before it produced, changes them, and passes them on, like a conveyor belt.`, view:{cols:[col('run', 'orders', c.docs)]}, log:[[cmd, '…']]});
    let prev = c.docs.map(nqClone), prevKey = mgKey;
    r.stages.forEach((s, i)=>{
      const op = s.op, label = `${op} ${nqShow(s.arg, 0)}`.slice(0, 40), id = 's' + i;
      if(op==='$group'){
        const gkey = d=> 'g' + JSON.stringify(nqCanon(nqExpr(s.arg._id, d) ?? null));
        const groups = s.docs.map(g=> g._id);
        steps.push({note:`${op}: every document goes to the pile for its _id expression ${esc(nqShow(s.arg._id, 0))}. ${groups.length} pile${groups.length===1 ? '' : 's'}: ${esc(groups.map(g=> nqShow(g, 0)).join(', '))}.`,
          view:{cols:groups.map((g, j)=> ({id:'p' + j, title:'_id: ' + nqShow(g, 0), gate: j===0 ? op : '', cap:'', docs:prev.filter(d=> nqEq(nqExpr(s.arg._id, d) ?? null, g ?? null)).map(d=> ({d, k:prevKey(d)}))})), cls:'piles'}, metrics:[['In', s.in], ['Groups', groups.length]]});
        steps.push({note:`Each pile becomes one new document: the accumulators (${esc(Object.keys(s.arg).filter(k=> k!=='_id').join(', '))}) are worked out over the pile. ${s.in} documents in, ${s.out} out.`,
          view:{cols:[col('run', 'after ' + op, s.docs, {gate:label, key:d=> 'g' + JSON.stringify(nqCanon(d._id ?? null)), cls:()=> 'new'})], nofall:true}, metrics:[['In', s.in], ['Out', s.out]], kind:'ok'});
        prevKey = d=> 'g' + JSON.stringify(nqCanon(d._id ?? null)); prev = s.docs; void gkey; return;
      }
      const keep = new Set(s.docs.map(d=> JSON.stringify(nqCanon(d._id ?? null))));
      if(op==='$match') steps.push({note:`${op} ${esc(nqShow(s.arg, 0))}: test each document like find() does. ${s.in - s.out} fail${s.in - s.out===1 ? 's' : ''} and drop${s.in - s.out===1 ? 's' : ''} out of the pipeline.`, view:{cols:[col('run', 'testing', prev, {key:prevKey, cls:d=> keep.has(JSON.stringify(nqCanon(d._id ?? null))) ? 'cur' : 'fail cur'})]}, metrics:[['In', s.in], ['Out', s.out]]});
      const same = ['$match', '$sort', '$limit', '$skip'].includes(op);
      steps.push({note:`${op === '$match' ? 'The survivors move on.' : op==='$sort' ? `${op} ${esc(nqShow(s.arg, 0))}: the documents slide into order.` : op==='$limit' || op==='$skip' ? `${op} ${s.arg}: ${s.out} remain.` : `${op}: every document is reshaped.`} ${s.out} document${s.out===1 ? '' : 's'} leave this stage.`,
        view:{cols:[col('run', 'after ' + op, s.docs, {gate:label, key: same ? prevKey : (d=> 'x' + i + JSON.stringify(nqCanon(d._id ?? null))) })]}, metrics:[['In', s.in], ['Out', s.out]], kind:'ok'});
      if(!same) prevKey = d=> 'x' + i + JSON.stringify(nqCanon(d._id ?? null));
      prev = s.docs;
    });
    steps.push({note:`The result: ${r.out.length} document${r.out.length===1 ? '' : 's'}. Put $match first, so the later stages handle fewer documents and $match can use an index.`, view:{cols:[col('run', 'result', r.out, {key:prevKey})]}, log:[[cmd, r.out.map(d=> nqShow(d, 0)).join('\n') || '(no documents)']], metrics:[['Stages', r.stages.length], ['Out', r.out.length]]});
    return {steps};
  },
  draw: mgFlowDraw,
};

/* ---------- 13. $lookup and $unwind ---------- */
NQ_SIMS['mongo-lookup'] = {
  title:'Joining with $lookup', engine:'doc',
  controls:[
    {k:'data', type:'seg', label:'Data', opts:[['ok', 'Every order has its customer'], ['gone', 'Customer c3 was deleted']], def:'ok'},
    {k:'unwind', type:'seg', label:'Then', opts:[['plain', '$unwind'], ['keep', '$unwind, keep orders with no match']], def:'plain'},
  ],
  run(p){
    const cust = [{_id:'c1', name:'Ana', city:'Pune'}, {_id:'c2', name:'Ben', city:'Lagos'}, {_id:'c3', name:'Cy', city:'Oslo'}].filter(x=> p.data==='ok' || x._id!=='c3');
    const orders = [{_id:201, customerId:'c1', amount:40}, {_id:202, customerId:'c2', amount:25}, {_id:203, customerId:'c1', amount:15}, {_id:204, customerId:'c3', amount:90}];
    const db = {customers:cust}, steps = [];
    const lk = {$lookup:{from:'customers', localField:'customerId', foreignField:'_id', as:'customer'}}, uw = p.unwind==='plain' ? {$unwind:'$customer'} : {$unwind:{path:'$customer', preserveNullAndEmptyArrays:true}};
    /* only the order being joined (and the first result) is opened up; the others are one-line chips, so the
       picture fits a laptop screen (LR2-VIS-001) */
    const cols = (left, mid, o={})=> ({cols:[{id:'o', title:o.lt || 'orders', cap:`${left.length} documents`, docs:left.map(d=> ({d, k:o.lk ? o.lk(d) : mgKey(d), full:o.full ? o.full(d) : false, cls:o.cls ? o.cls(d) : ''}))}, {id:'c', title:'customers', cap:`${cust.length} documents`, gate:o.gate || '', docs:cust.map(d=> ({d, k:'c' + d._id, cls:(o.hiC || []).includes(d._id) ? 'cur' : ''}))}]});
    steps.push({note:'Orders point at customers by customerId, like a foreign key. $lookup fetches the matching customers into each order.', view:cols(orders), log:[['db.orders.find()', orders.map(d=> nqShow(d, 0)).join('\n')]]});
    const looked = nqAggregate(orders.map(nqClone), [lk], db).out;
    looked.forEach((d, i)=>{ const so = looked.slice(0, i + 1).concat(orders.slice(i + 1));
      steps.push({note:`Order ${d._id}: find customers whose _id is "${esc(d.customerId)}" → ${d.customer.length ? esc(d.customer.map(x=> x.name).join(', ')) : 'none'}. The match is copied into a new list field, customer.${d.customer.length ? '' : ' An empty list, because nobody matched.'}`,
        view:cols(so, null, {full:x=> x._id===d._id, cls:x=> x._id===d._id ? (d.customer.length ? 'new' : 'fail cur') : '', hiC:d.customer.map(x=> x._id), gate:'$lookup'}), metrics:[['Lookups', i + 1]], kind: d.customer.length ? 'ok' : 'stale'}); });
    const out = nqAggregate(orders.map(nqClone), [lk, uw], db).out;
    steps.push({note:`${p.unwind==='plain' ? '$unwind' : '$unwind with preserveNullAndEmptyArrays'} turns each one-element list into a plain sub-document. ${out.length < orders.length ? `Order ${orders.find(o=> !out.some(x=> x._id===o._id))._id} had an empty list, so plain $unwind drops it, like an inner join.` : p.data==='gone' ? 'The order with no customer is kept, with no customer field, like a left join.' : 'Every order kept its customer.'}`,
      view:{cols:[{id:'o', title:'result', cap:`${out.length} documents`, gate:'$unwind', docs:out.map((d, i)=> ({d, k:mgKey(d), full:i===0, cls:'new'}))}]}, log:[[`db.orders.aggregate([${nqShow(lk, 0)}, ${nqShow(uw, 0)}])`, out.map(d=> nqShow(d, 0)).join('\n')]], metrics:[['Orders in', orders.length], ['Out', out.length, out.length < orders.length ? 'warn' : '']], kind: out.length < orders.length ? 'stale' : 'ok'});
    steps.push({note:'$lookup runs one search per order. Index customers on the field you join (here _id, which always is), or each lookup reads the whole customers collection.', view:{cols:[{id:'o', title:'result', cap:`${out.length} documents`, docs:out.map((d, i)=> ({d, k:mgKey(d), full:i===0}))}]}});
    return {steps};
  },
  draw: mgFlowDraw,
};

/* ---------- 14. Replica sets: elections and write concern ---------- */
NQ_SIMS['mongo-replica'] = {
  title:'A primary fails mid-write', engine:'dist',
  controls:[
    {k:'w', type:'seg', label:'Write concern', opts:[['1', 'w: 1'], ['majority', 'w: "majority"']], def:'1'},
    {k:'lag', type:'range', label:'Replication lag (ms)', min:20, max:400, step:20, def:120},
  ],
  run(p){
    const nodes = ['mongo-1', 'mongo-2', 'mongo-3'], lag = +p.lag;
    const sim = nqLeaderSim({nodes, lag:{'mongo-2':lag, 'mongo-3':lag + 60}, w:p.w==='1' ? 1 : 'majority', electionMs:1200},
      [{at:0, op:'write', key:'stock', val:'25'}, {at:1000, op:'write', key:'stock', val:'24'}, {at:1010, op:'kill', node:'mongo-1'}, {at:3000, op:'write', key:'stock', val:'23'}, {at:4000, op:'revive', node:'mongo-1'}, {at:4500, op:'read', key:'stock'}]);
    const acked = sim.results.filter(x=> x.op==='write' && x.ok).map(x=> x.key);
    const steps = sim.frames.map(f=> ({note:f.note, view:{nodes:f.nodes, primary:f.primary, term:f.term, client:f.client, msgs:f.msgs.map(m=> ({...m, from:m.from==='client' ? 'app' : m.from, to:m.to==='client' ? 'app' : m.to}))}, kind:f.kind,
      metrics:[['Term', f.term], ['Primary', f.primary || 'none', f.primary ? '' : 'bad'], ['Writes acknowledged', sim.results.filter(x=> x.op==='write' && x.ok).length]]}));
    const last = sim.frames[sim.frames.length - 1], rolled = last.nodes.flatMap(n=> n.rolled);
    steps.push({note: rolled.length ? `The app was told "ok" for stock = 24 (w: 1), yet it was rolled back: only the crashed primary had it. With w: 1 an acknowledged write can be lost when the primary fails.` : `Every write the app was told succeeded is still there. With w: "majority", "ok" means a majority holds the write, and any new primary is elected from that majority.`,
      view:{nodes:last.nodes, primary:last.primary, term:last.term, msgs:[]}, kind: rolled.length ? 'fail' : 'ok', metrics:[['Acknowledged writes lost', rolled.length, rolled.length ? 'bad' : 'ok'], ['Final stock', String(last.nodes.find(n=> n.role==='primary').data.stock)]],
      deep:`Assumptions: secondaries copy the log ${lag} and ${lag + 60} ms behind, an election takes 1.2 s. In MongoDB the rolled-back write is saved to a rollback file for a person to inspect. ${acked.length} writes were acknowledged in this run.`});
    return {steps};
  },
  draw(v){
    const W = 1000, H = 420, pos = {'mongo-1':[470, 110], 'mongo-2':[800, 300], 'mongo-3':[470, 330]};
    const ms = [{id:'app', kind:'app', x:120, y:220, title:'Your app', tag: v.client ? (v.client.state==='fail' ? 'write refused' : v.client.op==='write' ? `wrote ${v.client.key} = ${v.client.val}` : `read ${v.client.v}`) : ''}];
    v.nodes.forEach(n=> ms.push({id:n.id, kind:'db', x:pos[n.id][0], y:pos[n.id][1], title:n.id, tag: !n.up ? 'down' : n.role, st: !n.up ? 'down' : n.role==='primary' ? 'cur' : '', body:`<span class="nq-big">stock = ${n.data.stock ?? '–'}</span>${n.rolled.length ? `<span class="nq-chip t-bad">rolled back ${nqEsc(n.rolled.join(', '))}</span>` : ''}`, sub:`oplog at #${n.opTime}`}));
    const p = v.primary;
    return nqStage(W, H, ms, [['app', p || 'mongo-1', p ? 'on' : 'cut'], ...['mongo-1', 'mongo-2', 'mongo-3'].filter(n=> n!==p).map(n=> [p || 'mongo-1', n, p ? 'on' : 'dim'])]);
  },
};

/* ---------- 15. Sharding: the shard key decides everything ---------- */
NQ_SIMS['mongo-shard'] = {
  title:'Where new orders land', engine:'dist',
  controls:[
    {k:'key', type:'seg', label:'Shard key', opts:[['date', 'orderDate (ranged)'], ['hash', 'orderDate (hashed)'], ['cust', 'customerId (ranged)']], def:'date'},
    {k:'q', type:'seg', label:'Then query by', opts:[['key', 'the shard key'], ['other', 'another field']], def:'key'},
  ],
  run(p){
    const r = nqRand(21), shards = ['shard A', 'shard B', 'shard C'], steps = [];
    const old = Array.from({length:30}, (_, i)=> ({_id:1000 + i, day:i, cust:'c' + String(Math.floor(r()*90) + 10).padStart(2, '0')}));
    const fresh = Array.from({length:6}, (_, i)=> ({_id:2000 + i, day:30 + i, cust:'c' + String(Math.floor(r()*90) + 10).padStart(2, '0')}));
    const hashOf = d=> nqTokenFrac(nqMurmur3('day' + d.day));
    const val = d=> p.key==='date' ? d.day : p.key==='hash' ? hashOf(d) : d.cust;
    /* three chunks: the key space split where the first 30 orders put an equal third in each */
    const sorted = old.map(val).sort((a, b)=> a < b ? -1 : a > b ? 1 : 0), cut = [sorted[10], sorted[20]];
    const shardOf = d=>{ const x = val(d); return x < cut[0] ? 0 : x < cut[1] ? 1 : 2; };
    const where = docs => shards.map((s, i)=> docs.filter(d=> shardOf(d)===i));
    const fmtK = x=> p.key==='date' ? 'day ' + x : p.key==='hash' ? x.toFixed(3) : x;
    const ranges = [`MinKey to ${fmtK(cut[0])}`, `${fmtK(cut[0])} to ${fmtK(cut[1])}`, `${fmtK(cut[1])} to MaxKey`];
    const view = (have, router, hl={})=> ({shards:shards.map((s, i)=> ({id:s, range:ranges[i], docs:where(have)[i].map(d=> ({id:d._id, k:'o' + d._id, label: p.key==='cust' ? d.cust : 'd' + d.day, cls: hl.new && hl.new===d._id ? 'new' : ''})), hot: hl.hot===i, asked: (hl.asked || []).includes(i)})), router:(router || []).map(d=> ({id:d._id, k:'o' + d._id, label: p.key==='cust' ? d.cust : 'd' + d.day})), key:p.key});
    const keyName = p.key==='cust' ? 'customerId' : 'orderDate';
    steps.push({note:`Orders are split over three shards by ${p.key==='hash' ? 'a hash of orderDate' : keyName}. Each shard owns a range of ${p.key==='hash' ? 'hash values' : 'key values'} (a chunk); the router, mongos, sends each request to the shard that owns it.`, view:view(old), log:[[`sh.shardCollection("shop.orders", { ${keyName}: ${p.key==='hash' ? '"hashed"' : 1} })`, '{ ok: 1 }']], metrics:shards.map((s, i)=> [s, where(old)[i].length + ' orders'])});
    const have = old.slice(); const count = [0, 0, 0];
    fresh.forEach((d, i)=>{ const s = shardOf(d); count[s]++;
      steps.push({note:`New order on day ${d.day} for ${d.cust}: ${p.key==='hash' ? `its hash is ${hashOf(d).toFixed(3)}` : `its ${keyName} is ${p.key==='date' ? 'day ' + d.day : d.cust}`}, so it goes to ${shards[s]}.${p.key==='date' && i===2 ? ' Every new date is bigger than all the old ones, so every insert lands in the last chunk.' : ''}`,
        view:{...view(have, [d]), router:[{id:d._id, k:'o' + d._id, label: p.key==='cust' ? d.cust : 'd' + d.day}]}, metrics:shards.map((x, j)=> [x + ' new', count[j], count[j] >= 4 ? 'bad' : ''])});
      have.push(d);
      steps.push({note:`Stored on ${shards[s]}.`, view:view(have, [], {new:d._id, hot: count[s] >= 4 ? s : -1}), metrics:shards.map((x, j)=> [x + ' new', count[j], count[j] >= 4 ? 'bad' : ''])});
    });
    const busiest = Math.max(...count);
    steps.push({note: busiest===fresh.length ? `All ${fresh.length} new orders went to one shard. A key that only grows (a date, a counter) sends every insert to the same chunk: one hot shard does all the work while the others idle.` : busiest > fresh.length/2 ? `The new orders landed ${count.join(', ')} across the shards: uneven in this small sample, because these customers happen to fall in one range, but each new order can go anywhere, so over time the load is shared.` : `The new orders spread over the shards (${count.join(', ')}), so the insert load is shared.`, view:view(have, [], {hot: busiest===fresh.length ? count.indexOf(busiest) : -1}), kind: busiest===fresh.length ? 'fail' : 'ok', metrics:shards.map((x, j)=> [x + ' new', count[j], count[j]===busiest && busiest===fresh.length ? 'bad' : ''])});
    if(p.q==='key'){
      const t = fresh[4], s = shardOf(t);
      steps.push({note: `Find the order with ${keyName} = ${p.key==='cust' ? t.cust : 'day ' + t.day}: the router knows which chunk holds it and asks only ${shards[s]}. A targeted query.${p.key==='hash' ? ' Hashed keys still allow this for exact matches, but a range of dates would have to ask every shard.' : ''}`, view:view(have, [], {asked:[s]}), metrics:[['Shards asked', 1, 'ok']], kind:'ok',
        log:[[`db.orders.find({ ${keyName}: ${p.key==='cust' ? `"${t.cust}"` : 'ISODate(…day ' + t.day + ')'} })`, `targeted: ${shards[s]}`]]});
    } else {
      const other = p.key==='cust' ? 'orderDate' : 'customerId';
      steps.push({note:`Find orders by ${other}, which is not the shard key: the router cannot know where they are, so it asks all three shards and merges the answers. A scatter-gather query costs every shard some work.`, view:view(have, [], {asked:[0, 1, 2]}), metrics:[['Shards asked', 3, 'warn']], kind:'stale', log:[[`db.orders.find({ ${other}: … })`, 'scatter-gather: shard A, shard B, shard C']]});
    }
    steps[steps.length - 1].deep = 'A good shard key has many distinct values, spreads writes evenly, and appears in your most common queries. Real MongoDB hashes with its own function; this model uses Murmur3, which spreads the same way. Chunk boundaries here split the first 30 orders into thirds.';
    return {steps};
  },
  draw(v){
    return `<div class="mg-shards"><section class="mg-router" data-home="router"><header><b>mongos</b><small>router</small></header><div>${v.router.map(d=> `<span class="mg-dot new" data-k="${d.k}">${nqEsc(d.label)}</span>`).join('') || '<p class="mg-none">idle</p>'}</div></section>
      ${v.shards.map(s=> `<section class="mg-shard${s.hot ? ' hot' : ''}${s.asked ? ' asked' : ''}" data-home="${nqEsc(s.id)}" data-node="${nqEsc(s.id)}"><header><b>${nqEsc(s.id)}</b><small>${nqEsc(s.range)}</small></header><div>${s.docs.map(d=> `<span class="mg-dot ${d.cls}" data-k="${d.k}">${nqEsc(d.label)}</span>`).join('')}</div><footer>${s.docs.length} orders</footer></section>`).join('')}</div>`;
  },
};
