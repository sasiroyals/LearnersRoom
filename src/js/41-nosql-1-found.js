/* 41-nosql-1-found.js: simulations for the NoSQL foundations track. Each one computes its steps with the engines in
   40-nosql-*.js; nothing on screen is typed in by hand except the stated assumptions of the capacity model. */

/* ---------- 1. Why NoSQL exists: one server against many ---------- */
import { esc } from './00-core.js';
import { nqEsc, nqFmt, nqTry } from './39-db-player.js';
import { NqCollection, nqBson, nqClone, nqGet, nqParse, nqShow } from './40-nosql-0-doc.js';
import { NqRedis, nqRShow, nqRSplit } from './40-nosql-1-redis.js';
import { NqTable, nqFnv } from './40-nosql-2-dynamo.js';
import { nqLeaderSim, nqMurmur3, nqQuorumSim, nqRand, nqRing } from './40-nosql-3-dist.js';
import { NQ_METRIC, NqGraph, nqBucket, nqDeltaOfDelta, nqKnn, nqSeries } from './40-nosql-4-vector.js';
import { NQ_SIMS, nqDocCard, nqStage, nqTable } from './41-nosql-0-kit.js';
export const NQ_CAP = 10000;  /* assumption: writes a second one database server can take */
export function nqQueueMs(load, cap){ const r = load / cap; return r >= 1 ? null : 1 / (1 - r); }   /* 1 ms of work, waiting grows as 1/(1-utilisation) */
NQ_SIMS['why-nosql'] = {
  title:'One database server, then many', engine:'calc',
  controls:[
    {k:'act', type:'seg', label:'Set-up', opts:[['one', 'One big server'], ['many', 'Spread over nodes']], def:'one'},
    {k:'traffic', type:'range', label:'Writes a second at peak', min:2000, max:80000, step:2000, def:40000, fmt:nqFmt},
    {k:'nodes', type:'range', label:'Nodes (spread set-up)', min:2, max:12, def:5},
  ],
  run(p){
    const steps = [], ramp = [.1, .25, .5, .75, 1].map(f=> Math.round(p.traffic*f/100)*100);
    const users = Array.from({length:600}, (_, i)=> 'user' + i);
    const share = n => { const c = new Array(n).fill(0); users.forEach(u=> c[nqFnv(u) % n]++); return c.map(x=> x / users.length); };
    const assume = `Assumption: one server takes ${nqFmt(NQ_CAP)} writes a second; one write needs 1 ms of work, and waiting grows as 1 ÷ (1 − busy share).`;
    if(p.act==='one'){
      ramp.forEach((load, i)=>{
        const ms = nqQueueMs(load, NQ_CAP), drop = Math.max(0, load - NQ_CAP), util = Math.min(1, load/NQ_CAP);
        steps.push({note: ms ? `${nqFmt(load)} writes a second. The one server is ${Math.round(util*100)}% busy and each write waits about ${ms.toFixed(1)} ms.` : !drop ? `${nqFmt(load)} writes a second: exactly what the server can take. It is 100% busy, so any small burst makes the queue grow without end.` : `${nqFmt(load)} writes a second, but the server can take only ${nqFmt(NQ_CAP)}. ${nqFmt(drop)} writes a second have nowhere to go: they queue, time out and fail.`,
          why: i===0 ? 'Every write goes to the same machine, because one machine holds all the data.' : ms && util > .7 ? 'Waiting grows fast near the limit: at 90% busy a write waits ten times as long as when idle.' : !ms ? 'A bigger machine only moves the wall. At some size there is no bigger machine to buy.' : '',
          view:{act:'one', load, util, ms, drop, nodes:[{id:'db', load, cap:NQ_CAP}], msgs: Array.from({length:Math.min(6, 2 + i)}, (_, j)=> ({from:'app', to:'db', kind: !ms && j > 2 ? 'lost' : 'write'}))},
          metrics:[['Writes a second', nqFmt(load)], ['Server busy', Math.round(util*100) + '%', util > .85 ? 'bad' : ''], ['Wait per write', ms ? ms.toFixed(1) + ' ms' : 'unbounded', ms ? '' : 'bad'], ['Failing writes a second', nqFmt(drop), drop ? 'bad' : '']],
          deep: assume, kind: ms ? 'info' : 'fail'});
      });
    } else {
      const sh = share(p.nodes);
      ramp.forEach((load, i)=>{
        const per = sh.map(s=> s*load), worst = Math.max(...per), ms = nqQueueMs(worst, NQ_CAP), drop = per.reduce((s, x)=> s + Math.max(0, x - NQ_CAP), 0);
        steps.push({note: i===0 ? `${p.nodes} nodes. Each user's data lives on one node, picked by hashing the user's id, so each node gets about 1/${p.nodes} of the writes.` : drop ? `${nqFmt(load)} writes a second. The busiest node gets ${nqFmt(Math.round(worst))}, past its ${nqFmt(NQ_CAP)}: add nodes.` : `${nqFmt(load)} writes a second spread over ${p.nodes} nodes. The busiest node takes ${nqFmt(Math.round(worst))} and a write waits about ${ms.toFixed(1)} ms.`,
          why: i===0 ? 'Hashing spreads users evenly without anyone choosing where each user goes.' : 'No node holds everything, so no node takes every write. Adding a node adds capacity.',
          view:{act:'many', load, nodes: per.map((l, j)=> ({id:'n' + (j + 1), load:l, cap:NQ_CAP})), msgs: Array.from({length:Math.min(p.nodes, 6)}, (_, j)=> ({from:'app', to:'n' + (j + 1), kind:'write'}))},
          metrics:[['Writes a second', nqFmt(load)], ['Busiest node', nqFmt(Math.round(worst))], ['Its wait per write', ms ? ms.toFixed(1) + ' ms' : 'unbounded', ms ? '' : 'bad'], ['Failing writes a second', nqFmt(Math.round(drop)), drop ? 'bad' : ''], ['Users on the busiest node', Math.round(Math.max(...sh)*600) + ' of 600']],
          deep: assume + ' Users are 600 ids hashed with FNV-1a; real systems hash too (MongoDB, Cassandra and DynamoDB each have their own function).', kind: drop ? 'fail' : 'ok'});
      });
      steps.push({note:`The cost of spreading: a question about many users at once (say, "the 10 newest sign-ups") now has to ask all ${p.nodes} nodes and merge the answers. NoSQL designs avoid such questions or plan for them.`, view:{act:'many', load:p.traffic, nodes: sh.map((s, j)=> ({id:'n' + (j + 1), load:s*p.traffic, cap:NQ_CAP})), fan:true, msgs: sh.map((_, j)=> ({from:'app', to:'n' + (j + 1), kind:'read'}))}, metrics:[['Nodes one cross-user query asks', p.nodes + ' of ' + p.nodes]], deep:'This is why the rest of the module keeps asking: which questions will the application ask, and can each be answered by one partition?'});
    }
    return {steps};
  },
  draw(v){
    const W = 1000, H = 460, n = v.nodes.length;
    const ms = [{id:'app', kind:'app', x:500, y:70, title:'Your app', body:`<span class="nq-big tnum">${nqFmt(v.load)}</span><span class="nq-unit">writes a second</span>`}];
    v.nodes.forEach((d, j)=>{
      const x = n===1 ? 500 : 80 + j*(840/(n - 1)), u = d.load/d.cap;
      ms.push({id:d.id, kind:'db', x, y:330, w: n===1 ? 1.4 : n > 8 ? .8 : 1, title: n===1 ? 'Database server' : d.id, st: u > 1 ? 'bad' : u > .85 ? 'hot' : v.fan ? 'cur' : 'ok',
        body:`<div class="nq-gauge${u > 1 ? ' over' : u > .85 ? ' hot' : ''}"><i style="width:${Math.min(100, u*100).toFixed(1)}%"></i></div><span class="nq-unit tnum">${nqFmt(Math.round(d.load))}/s · ${Math.round(u*100)}%</span>`});
    });
    return nqStage(W, H, ms, v.nodes.map(d=> ['app', d.id, d.load > d.cap ? 'bad' : 'on'])) + (v.act==='one' && v.drop ? `<p class="nq-cap t-bad">${nqFmt(v.drop)} writes a second fail</p>` : '');
  },
};

/* ---------- 2. SQL and NoSQL: the same blog, stored two ways ---------- */
export const NQ_BLOG = {
  users:[{id:'u1', name:'Ada'}, {id:'u2', name:'Bo'}, {id:'u3', name:'Cy'}],
  posts:[{id:'p1', author:'u1', title:'Hello'}, {id:'p2', author:'u2', title:'Caching'}, {id:'p3', author:'u1', title:'Indexes'}, {id:'p4', author:'u3', title:'Queues'}],
  comments:[{id:'c1', post:'p1', by:'u2', text:'Nice'}, {id:'c2', post:'p2', by:'u1', text:'+1'}, {id:'c3', post:'p2', by:'u3', text:'TTL?'}, {id:'c4', post:'p2', by:'u2', text:'Yes'}, {id:'c5', post:'p3', by:'u2', text:'B-tree?'}, {id:'c6', post:'p4', by:'u1', text:'Retry'}, {id:'c7', post:'p4', by:'u2', text:'DLQ'}, {id:'c8', post:'p1', by:'u3', text:'Hi'}],
};
export function nqBlogDocs(){
  const nm = id => NQ_BLOG.users.find(u=> u.id===id).name;
  return NQ_BLOG.posts.map(p=> ({_id:p.id, title:p.title, author:{id:p.author, name:nm(p.author)}, comments:NQ_BLOG.comments.filter(c=> c.post===p.id).map(c=> ({by:{id:c.by, name:nm(c.by)}, text:c.text}))}));
}
NQ_SIMS['sql-vs-nosql'] = {
  title:'The same blog in tables and in documents', engine:'doc',
  controls:[
    {k:'q', type:'seg', label:'The question', opts:[['page', 'Show post p2'], ['user', "All of Bo's comments"], ['rename', 'Bo renames to Bea']], def:'page'},
    {k:'store', type:'seg', label:'Stored as', opts:[['sql', 'Tables (SQL)'], ['doc', 'Documents']], def:'sql'},
  ],
  run(p){
    const steps = [];
    const T = {users:NQ_BLOG.users.map(x=> ({...x})), posts:NQ_BLOG.posts.map(x=> ({...x})), comments:NQ_BLOG.comments.map(x=> ({...x}))};
    const coll = new NqCollection('posts'); coll.insertMany(nqBlogDocs());
    const docs = ()=> coll.docs.map(d=> nqClone(d));
    if(p.store==='sql'){
      const hl = {users:[], posts:[], comments:[]}, push = (note, extra)=> steps.push({note, view:{store:'sql', T:JSON.parse(JSON.stringify(T)), hl:JSON.parse(JSON.stringify(hl)), ...extra}, ...extra && extra.meta});
      let rows = 0, seeks = 0;
      push('Three tables. Each fact is written once: a user\'s name lives only in users, and other rows point to it by id.', {meta:{log:[['-- users(id, name), posts(id, author, title), comments(id, post, by, text)', '']]}});
      if(p.q==='page'){
        seeks++; rows++; hl.posts.push('p2'); push('Look up post p2 by its primary key: one index seek, one row.', {meta:{metrics:[['Index seeks', seeks], ['Rows read', rows]], log:[['SELECT * FROM posts WHERE id = \'p2\';', '1 row']]}});
        seeks++; rows++; hl.users.push('u2'); push('Its author is u2: a second seek, into users.', {meta:{metrics:[['Index seeks', seeks], ['Rows read', rows]], log:[['… JOIN users ON users.id = posts.author', 'Bo']]}});
        const cs = T.comments.filter(c=> c.post==='p2'); seeks++; rows += cs.length; cs.forEach(c=> hl.comments.push(c.id));
        push(`Its comments: a seek on the comments(post) index, then ${cs.length} rows.`, {meta:{metrics:[['Index seeks', seeks], ['Rows read', rows]], log:[['… JOIN comments ON comments.post = posts.id', cs.length + ' rows']]}});
        const who = [...new Set(cs.map(c=> c.by))]; seeks += who.length; rows += who.length; who.forEach(u=> hl.users.push(u));
        push(`Each comment shows its writer's name, so ${who.length} more seeks into users. The page needed ${seeks} seeks across 3 tables, joined into one answer.`, {meta:{metrics:[['Index seeks', seeks], ['Rows read', rows], ['Tables touched', 3]], log:[['… JOIN users AS w ON w.id = comments.by', who.length + ' rows']]}});
      } else if(p.q==='user'){
        const cs = T.comments.filter(c=> c.by==='u2'); seeks++; rows += cs.length; cs.forEach(c=> hl.comments.push(c.id));
        push(`With an index on comments(by), Bo's comments are one seek away: ${cs.length} rows, wherever the posts are.`, {meta:{metrics:[['Index seeks', seeks], ['Rows read', rows]], log:[['SELECT * FROM comments WHERE by = \'u2\';', cs.length + ' rows']]}});
        push('Tables answer questions nobody planned for: any column can get an index, and joins combine anything with anything.', {meta:{metrics:[['Index seeks', seeks], ['Rows read', rows]]}});
      } else {
        T.users.find(u=> u.id==='u2').name = 'Bea'; hl.users.push('u2'); rows++; seeks++;
        push('Bo becomes Bea: one row in users changes. Every page that joins to users shows the new name at once.', {meta:{metrics:[['Rows changed', 1]], log:[['UPDATE users SET name = \'Bea\' WHERE id = \'u2\';', 'UPDATE 1']]}});
      }
    } else {
      const push = (note, hi, extra)=> steps.push({note, view:{store:'doc', docs:docs(), hi:hi || {}}, ...extra});
      push('One document per post. The author\'s name and every comment (with its writer\'s name) are copied inside it, shaped like the page that shows it.', {}, {log:[['db.posts.findOne()', nqShow(coll.docs[0])]]});
      if(p.q==='page'){
        const e = coll.explain({_id:'p2'});
        push('Show post p2: one read by _id returns the whole page. No joins.', {p2:['title', 'author', 'comments']}, {log:[['db.posts.findOne({ _id: "p2" })', '1 document']], metrics:[['Documents read', e.executionStats.totalDocsExamined], ['Index keys read', e.executionStats.totalKeysExamined], ['Plan', e.winningPlan.inputStage ? 'IXSCAN _id_' : 'COLLSCAN']]});
      } else if(p.q==='user'){
        const e = coll.explain({'comments.by.id':'u2'}), found = coll.find({'comments.by.id':'u2'});
        const hi = {}; found.forEach(d=> hi[d._id] = d.comments.map((c, i)=> c.by.id==='u2' ? 'comments.' + i : null).filter(Boolean));
        push(`Bo's comments are spread through ${found.length} posts. With no index on comments.by.id, every post document has to be read.`, hi, {log:[['db.posts.find({ "comments.by.id": "u2" })', found.length + ' documents']], metrics:[['Documents read', e.executionStats.totalDocsExamined, 'bad'], ['Documents returned', e.executionStats.nReturned], ['Plan', 'COLLSCAN', 'bad']]});
        coll.createIndex({'comments.by.id':1});
        const e2 = coll.explain({'comments.by.id':'u2'});
        push(`Add a multikey index on comments.by.id and it drops to ${e2.executionStats.totalDocsExamined} documents read. Documents can be indexed too, but each new question needs its own plan.`, hi, {log:[['db.posts.createIndex({ "comments.by.id": 1 })', 'comments.by.id_1']], metrics:[['Documents read', e2.executionStats.totalDocsExamined], ['Index keys read', e2.executionStats.totalKeysExamined], ['Plan', 'IXSCAN comments.by.id_1']]});
      } else {
        const a = coll.updateMany({'author.id':'u2'}, {$set:{'author.name':'Bea'}});
        const b = coll.updateMany({'comments.by.id':'u2'}, {$set:{'comments.$[c].by.name':'Bea'}}, {arrayFilters:[{'c.by.id':'u2'}]});
        const hi = {}; coll.docs.forEach(d=>{ const h = []; if(d.author.id==='u2') h.push('author.name'); d.comments.forEach((c, i)=>{ if(c.by.id==='u2') h.push('comments.' + i + '.by.name'); }); if(h.length) hi[d._id] = h; });
        const copies = Object.values(hi).reduce((s, h)=> s + h.length, 0);
        push(`Bo becomes Bea. The name was copied into ${copies} places across ${Object.keys(hi).length} documents, and every copy has to be found and changed.`, hi, {log:[['db.posts.updateMany({ "author.id": "u2" }, { $set: { "author.name": "Bea" } })', `matched ${a.matchedCount}, modified ${a.modifiedCount}`], ['db.posts.updateMany({ "comments.by.id": "u2" },\n  { $set: { "comments.$[c].by.name": "Bea" } },\n  { arrayFilters: [{ "c.by.id": "u2" }] })', `matched ${b.matchedCount}, modified ${b.modifiedCount}`]], metrics:[['Copies of the name', copies, 'warn'], ['Documents changed', a.modifiedCount + b.modifiedCount]]});
        push('That is the price of copying data to make reads fast. Many apps accept it for names that rarely change, or keep only the id and look the name up.', hi, {});
      }
    }
    return {steps};
  },
  draw(v){
    if(v.store==='sql'){
      const t = (name, cols, rows)=> `<div class="nq-tbox"><div class="nq-tname">${name}</div>${nqTable(cols, rows.map(r=> ({...r, _k:name + r.id, _c: v.hl[name].includes(r.id) ? 'hi' : ''})))}</div>`;
      return `<div class="nq-tables">${t('users', [['id', 'id'], ['name', 'name']], v.T.users)}${t('posts', [['id', 'id'], ['author', 'author'], ['title', 'title']], v.T.posts)}${t('comments', [['id', 'id'], ['post', 'post'], ['by', 'by'], ['text', 'text']], v.T.comments)}</div>`;
    }
    return `<div class="nq-docs">${v.docs.map(d=> nqDocCard(d, {k:'d' + d._id, hi:v.hi[d._id] || [], dim: Object.keys(v.hi).length && !v.hi[d._id]})).join('')}</div>`;
  },
};

/* ---------- 3. Document databases: documents of different shapes in one collection ---------- */
NQ_SIMS['document-db'] = {
  title:'A collection of documents', engine:'doc',
  controls:[
    {k:'doc', type:'text', label:'Insert a document', def:'{ name: "Lin", address: { city: "Pune", zip: "411001" }, langs: ["Go", "SQL"] }'},
    {k:'filter', type:'text', label:'Then find', def:'{ "address.city": "Pune" }'},
  ],
  run(p){
    const c = new NqCollection('people'), steps = [];
    const seed = [{name:'Ana', age:31, address:{city:'Lagos'}}, {name:'Ben', address:{city:'Pune', zip:'411002'}, langs:['Java']}, {name:'Cy', age:24, pets:[{kind:'cat', name:'Mo'}]}];
    steps.push({note:'An empty collection called people. Unlike a table, it has no columns to declare first.', view:{docs:[]}, log:[['db.createCollection("people")', '{ ok: 1 }']]});
    seed.forEach(d=>{ const r = c.insertOne(d); steps.push({note:`Insert ${d.name}. ${d.address && d.pets ? '' : d.pets ? 'This one has a list of pets, each a small document of its own.' : d.langs ? 'This one has a zip code and a list of languages; the others do not, and that is fine.' : 'A document is a set of fields; a field can hold a value, a list, or another document.'} MongoDB gives it a unique _id.`, view:{docs:c.docs.map(nqClone), fresh:String(r.insertedId.$oid)}, log:[[`db.people.insertOne(${nqShow(d, 0)})`, `{ acknowledged: true, insertedId: ObjectId("${r.insertedId.$oid}") }`]], metrics:[['Documents', c.docs.length]]}); });
    const mine = nqTry(()=> nqParse(p.doc));
    if(mine.err!==undefined || typeof mine!=='object' || Array.isArray(mine)) steps.push({note:`Your document could not be read: ${esc(mine.err || 'it must be a { … } document')}. Fix it in Inputs and press Run.`, view:{docs:c.docs.map(nqClone)}, log:[['db.people.insertOne(…)', 'SyntaxError: ' + (mine.err || 'not a document'), 'bad']], kind:'fail'});
    else { const r = nqTry(()=> c.insertOne(mine)); steps.push(r.err ? {note:'The insert failed: ' + esc(r.err), view:{docs:c.docs.map(nqClone)}, log:[[`db.people.insertOne(${nqShow(mine, 0)})`, r.err, 'bad']], kind:'fail'} : {note:'Your document goes in as it is. Its shape did not need to match the others.', view:{docs:c.docs.map(nqClone), fresh:r.insertedId.$oid || String(r.insertedId)}, log:[[`db.people.insertOne(${nqShow(mine, 0)})`, `{ acknowledged: true, insertedId: ${nqShow(r.insertedId)} }`]], metrics:[['Documents', c.docs.length], ['BSON size of yours', nqBson(c.docs[c.docs.length - 1]).size + ' bytes']]}); }
    const f = nqTry(()=> nqParse(p.filter));
    if(f.err!==undefined || typeof f!=='object') steps.push({note:'Your filter could not be read: ' + esc(f.err || 'it must be a { … } document'), view:{docs:c.docs.map(nqClone)}, kind:'fail'});
    else {
      const res = nqTry(()=> c.find(f));
      if(res.err) steps.push({note:'The query failed: ' + esc(res.err), view:{docs:c.docs.map(nqClone)}, log:[[`db.people.find(${nqShow(f, 0)})`, res.err, 'bad']], kind:'fail'});
      else {
        const ids = new Set(res.map(d=> JSON.stringify(d._id))), paths = Object.keys(f).filter(k=> k[0]!=='$');
        const e = c.explain(f);
        steps.push({note:`find(${esc(nqShow(f, 0))}) checks every document${paths.some(x=> x.includes('.')) ? ' and reaches inside nested documents with the dotted path' : ''}. ${res.length} match${res.length===1 ? 'es' : ''}.${c.docs.some(d=> paths.some(k=> nqGet(d, k)===undefined)) ? ' Documents without the field simply do not match.' : ''}`,
          view:{docs:c.docs.map(nqClone), match:[...ids], paths}, log:[[`db.people.find(${nqShow(f, 0)})`, res.length ? res.map(d=> nqShow(d, 0)).join('\n') : '(no documents)']], metrics:[['Matched', res.length], ['Documents examined', e.executionStats.totalDocsExamined], ['Plan', e.winningPlan.stage==='COLLSCAN' ? 'COLLSCAN (no index yet)' : 'IXSCAN']]});
      }
    }
    return {steps};
  },
  draw(v){
    if(!v.docs.length) return `<div class="nq-empty-c">people · 0 documents</div>`;
    const m = v.match ? new Set(v.match) : null;
    return `<div class="nq-docs">${v.docs.map(d=>{ const k = JSON.stringify(d._id); return nqDocCard(d, {k:'d' + k, hi: m && m.has(k) ? v.paths : [], dim: m && !m.has(k), cls: v.fresh && d._id && (d._id.$oid===v.fresh || String(d._id)===v.fresh) ? 'fresh' : m && m.has(k) ? 'match' : ''}); }).join('')}</div>`;
  },
};

/* ---------- 4. Key-value stores: a hash table you reach by key only ---------- */
NQ_SIMS['key-value-db'] = {
  title:'Keys, values and hash buckets', engine:'redis',
  controls:[{k:'cmds', type:'text', label:'Commands (separate with ;)', def:'SET user:7 Ada; SET user:9 Bo; SET cart:7 "3 items"; GET user:7; GET user:4; KEYS user:*'}],
  run(p){
    const r = new NqRedis(), B = 8, steps = [];
    const view = (hot, ok, scan)=> ({buckets:Array.from({length:B}, (_, b)=> [...r.db.keys()].filter(k=> nqFnv(k) % B===b).map(k=> ({k, v:r.db.get(k).type==='string' ? r.db.get(k).v : r.db.get(k).type}))), hot, ok, scan});
    steps.push({note:`A key-value store is a giant dictionary. This one has ${B} buckets; a key's hash picks its bucket, so finding a key never needs a search.`, view:view()});
    const cmds = String(p.cmds).split(';').map(s=> s.trim()).filter(Boolean).slice(0, 14);
    let gets = 0;
    for(const line of cmds){
      const out = r.run(line), argv = nqTry(()=> nqRSplit(line), []), cmd = (argv[0] || '').toUpperCase(), key = argv[1];
      const reply = out.ok ? nqRShow(out.v) : '(error) ' + out.err;
      if(cmd==='KEYS'){ steps.push({note:`${esc(line)} has no bucket to go to: it has to look at every key in every bucket. Fine for 4 keys; a production store with millions blocks while it does this.`, view:{...view(null, null, true)}, log:[[line, reply, out.ok ? '' : 'bad']], metrics:[['Keys looked at', r.db.size, 'warn'], ['Buckets visited', B + ' of ' + B]]}); continue; }
      if(!key || !out.ok){ steps.push({note: out.ok ? esc(line) : `That command failed: ${esc(out.err)}`, view:view(), log:[[line, reply, out.ok ? '' : 'bad']], kind: out.ok ? 'info' : 'fail'}); continue; }
      const b = nqFnv(key) % B; if(cmd==='GET') gets++;
      steps.push({note: cmd==='GET' ? (out.v===null ? `GET ${esc(key)}: hash it, go to bucket ${b}, and it is not there. The answer is nil, found just as fast.` : `GET ${esc(key)}: hash it, go straight to bucket ${b}, and the value is ${esc(out.v)}. One step, however many keys there are.`) : `${cmd} ${esc(key)}: the hash of "${esc(key)}" picks bucket ${b}.`,
        view:view(b, out.ok && out.v!==null), log:[[line, reply]], metrics:[['Bucket', b], ['FNV-1a hash', nqFnv(key)], ['Keys stored', r.db.size]]});
    }
    steps.push({note:'The value is opaque to the store: it cannot answer "which users are named Ada?" without reading everything. You choose keys that match the questions you will ask.', view:view()});
    return {steps};
  },
  draw(v){
    return `<div class="nq-buckets">${v.buckets.map((b, i)=> `<div class="nq-bk${v.hot===i ? (v.ok ? ' hit' : ' miss') : ''}${v.scan ? ' scan' : ''}" data-node="b${i}"><span class="nq-bkn">bucket ${i}</span>${b.map(x=> `<span class="nq-kv" data-k="kv-${nqEsc(x.k)}"><b>${nqEsc(x.k)}</b><span>${nqEsc(x.v)}</span></span>`).join('') || '<span class="nq-null">empty</span>'}</div>`).join('')}</div>`;
  },
};

/* ---------- 5. Wide-column stores: partitions of sorted rows on a ring ---------- */
NQ_SIMS['wide-column-db'] = {
  title:'Partitions and clustering columns', engine:'dist',
  controls:[{k:'q', type:'seg', label:'Query', opts:[['range', 'Sensor s2, 10:00 to 10:20'], ['latest', 'Latest reading of s4'], ['temp', 'Any reading above 24°']], def:'range'}],
  run(p){
    const nodes = ['A', 'B', 'C', 'D'], ring = nqRing(nodes, {vnodes:4}), r = nqRand(4);
    const rows = []; ['s1', 's2', 's3', 's4', 's5', 's6'].forEach(s=>{ for(let m=0;m<30;m+=5) rows.push({sensor:s, ts:`10:${String(m).padStart(2, '0')}`, temp:Math.round((19 + r()*7)*10)/10}); });
    const parts = {}; rows.forEach(x=> (parts[x.sensor] = parts[x.sensor] || []).push(x));
    Object.values(parts).forEach(a=> a.sort((x, y)=> x.ts < y.ts ? -1 : 1));
    const place = {}; Object.keys(parts).forEach(s=> place[s] = ring.owners(s, 1)[0]);
    const base = hl=> ({nodes:nodes.map(n=> ({id:n, parts:Object.keys(parts).filter(s=> place[s]===n).map(s=> ({s, rows:parts[s], tok:nqMurmur3(s).toString()}))})), hl:hl || {}});
    const steps = [{note:'CREATE TABLE readings (sensor text, ts text, temp float, PRIMARY KEY ((sensor), ts)). The partition key, sensor, decides which node stores the rows; the clustering column, ts, keeps them sorted inside the partition.', view:base(), log:[['CREATE TABLE readings (sensor text, ts text, temp float,\n  PRIMARY KEY ((sensor), ts));', '']]}];
    steps.push({note:'Each sensor name is hashed with Murmur3 to a token on the ring; the node owning that part of the ring holds the whole partition.', view:base(), metrics:Object.keys(parts).map(s=> [s + ' token', nqMurmur3(s).toString().slice(0, 9) + '…']), deep:'These tokens are what Cassandra\'s Murmur3Partitioner computes for these keys (checked against the DataStax driver).'});
    if(p.q==='range' || p.q==='latest'){
      const s = p.q==='range' ? 's2' : 's4', n = place[s];
      const hit = p.q==='range' ? parts[s].filter(x=> x.ts >= '10:00' && x.ts <= '10:20') : [parts[s][parts[s].length - 1]];
      const cql = p.q==='range' ? `SELECT * FROM readings WHERE sensor = 's2' AND ts >= '10:00' AND ts <= '10:20';` : `SELECT * FROM readings WHERE sensor = 's4' ORDER BY ts DESC LIMIT 1;`;
      steps.push({note:`The query names the partition key, so the coordinator hashes ${s} and asks only node ${n}.`, view:{...base({node:n, part:s}), msgs:[{from:'client', to:'node' + n, kind:'read', label:s}]}, log:[[cql, '']]});
      steps.push({note:`Inside the partition the rows are already sorted by ts, so the answer is one contiguous slice: ${hit.length} row${hit.length > 1 ? 's' : ''}, read in order.`, view:base({node:n, part:s, rows:hit.map(x=> s + x.ts)}), log:[[cql, hit.map(x=> `${x.sensor} | ${x.ts} | ${x.temp}`).join('\n')]], metrics:[['Nodes asked', '1 of 4'], ['Partitions read', 1], ['Rows read', hit.length]]});
    } else {
      const hit = rows.filter(x=> x.temp > 24);
      steps.push({note:'temp is not part of the key. Cassandra refuses the query unless you add ALLOW FILTERING, because it would have to read every partition on every node.', view:base(), log:[[`SELECT * FROM readings WHERE temp > 24;`, 'InvalidRequest: Cannot execute this query as it might involve data filtering … use ALLOW FILTERING', 'bad']], kind:'fail'});
      steps.push({note:`With ALLOW FILTERING it runs: all 4 nodes, all ${Object.keys(parts).length} partitions, all ${rows.length} rows read to keep ${hit.length}.`, view:{...base({all:true, rows:hit.map(x=> x.sensor + x.ts)}), msgs:nodes.map(n=> ({from:'client', to:'node' + n, kind:'read'}))}, log:[[`SELECT * FROM readings WHERE temp > 24 ALLOW FILTERING;`, hit.length + ' rows']], metrics:[['Nodes asked', '4 of 4', 'bad'], ['Rows read', rows.length, 'bad'], ['Rows returned', hit.length]]});
      steps.push({note:'The fix in a wide-column store is another table keyed for this question (for example partitioned by day, clustered by temp), written alongside the first. One table per query is normal here.', view:base()});
    }
    return {steps};
  },
  draw(v){
    const W = 1000, H = 520;
    const ms = [{id:'client', kind:'client', x:500, y:46, title:'Client'}, ...v.nodes.map((n, i)=> ({id:'node' + n.id, kind:'node', x:130 + i*247, y:290, w:1.05, title:'Node ' + n.id, st: v.hl.all || v.hl.node===n.id ? 'cur' : '',
      body: n.parts.map(pt=> `<div class="nq-part${v.hl.part===pt.s || v.hl.all ? ' on' : ''}" data-k="pt-${pt.s}"><div class="nq-ph">${pt.s}</div>${pt.rows.map(x=> `<span class="nq-cell${v.hl.rows && v.hl.rows.includes(pt.s + x.ts) ? ' hi' : ''}">${x.ts}<em>${x.temp}</em></span>`).join('')}</div>`).join('') || '<span class="nq-null">no partitions</span>'}))];
    return nqStage(W, H, ms, v.nodes.map(n=> ['client', 'node' + n.id, v.hl.all || v.hl.node===n.id ? 'on' : '']));
  },
};

/* ---------- 6. Graph databases: follow edges instead of joining tables ---------- */
export const NQ_PEOPLE = {ana:[120, 220], ben:[300, 110], cy:[310, 330], dee:[500, 60], eli:[520, 220], fay:[500, 400], gus:[700, 120], hal:[720, 320], ivy:[880, 220], jo:[880, 420]};
export const NQ_FRIENDS = [['ana', 'ben'], ['ana', 'cy'], ['ben', 'dee'], ['ben', 'eli'], ['cy', 'eli'], ['cy', 'fay'], ['dee', 'gus'], ['eli', 'gus'], ['eli', 'hal'], ['fay', 'hal'], ['gus', 'ivy'], ['hal', 'ivy'], ['hal', 'jo']];
NQ_SIMS['graph-db'] = {
  title:'Friends of friends', engine:'graph',
  controls:[{k:'start', type:'select', label:'Start from', opts:Object.keys(NQ_PEOPLE).map(x=> [x, x]), def:'ana'}, {k:'hops', type:'range', label:'Hops', min:1, max:4, def:2}],
  run(p){
    const g = new NqGraph(); Object.keys(NQ_PEOPLE).forEach(x=> g.addNode(x, 'Person')); NQ_FRIENDS.forEach(([a, b])=> g.addEdge(a, 'FRIEND', b));
    const r = g.bfs(p.start, 'FRIEND', p.hops, 'both'), steps = [], E = NQ_FRIENDS.length*2;
    const seen = [p.start]; let followed = 0;
    steps.push({note:`${Object.keys(NQ_PEOPLE).length} people and ${NQ_FRIENDS.length} friendships. Start at ${p.start}.`, view:{layers:[[p.start]], edges:[]}, log:[[`MATCH (me:Person {name: '${p.start}'})-[:FRIEND*1..${p.hops}]-(other)\nRETURN DISTINCT other.name;`, '']]});
    const used = [];
    for(let h=1; h<r.layers.length; h++){
      const front = r.layers[h - 1];
      front.forEach(n=> g.nbrs(n, 'FRIEND', 'both').forEach(m=>{ followed++; if(r.layers[h].includes(m) && r.parent.get(m)===n) used.push([n, m]); }));
      seen.push(...r.layers[h]);
      const probes = front.length * Math.ceil(Math.log2(E));
      steps.push({note:`Hop ${h}: from ${front.join(', ')}, follow each person's own friend list. New: ${r.layers[h].join(', ')}.`, why:'A graph database stores each node\'s edges with the node, so one hop reads only those edges: the cost follows the edges you touch, not the size of the whole graph.',
        view:{layers:r.layers.slice(0, h + 1), edges:used.slice()}, metrics:[['Hop', h], ['People reached', seen.length - 1], ['Edges followed so far', followed], ['Same hop in SQL: index probes', probes]],
        deep:`In SQL, each hop is a self-join on friendships(a, b): for each of the ${front.length} people in the frontier, an index lookup costs about log₂(${E}) ≈ ${Math.ceil(Math.log2(E))} page steps. At four or five hops, and millions of rows, those joins dominate; the graph keeps following pointers.`});
    }
    steps.push({note:`Within ${p.hops} hop${p.hops > 1 ? 's' : ''} of ${p.start}: ${seen.length - 1} people. Suggestions (friends of friends you do not know yet, by mutual friends): ${g.suggest(p.start, 'FRIEND').slice(0, 3).map(x=> `${x.n} (${x.mutual})`).join(', ') || 'none'}.`, view:{layers:r.layers, edges:used}, metrics:[['Reached', seen.length - 1], ['Edges followed', followed]]});
    return {steps};
  },
  draw(v){
    const at = {}; v.layers.forEach((L, i)=> L.forEach(n=> at[n] = i));
    const used = new Set(v.edges.map(([a, b])=> [a, b].sort().join('-')));
    return `<div class="nq-graph"><svg viewBox="0 0 1000 470" aria-hidden="true">${NQ_FRIENDS.map(([a, b])=>{ const A = NQ_PEOPLE[a], B = NQ_PEOPLE[b]; return `<line class="${used.has([a, b].sort().join('-')) ? 'on' : ''}" x1="${A[0]}" y1="${A[1] + 20}" x2="${B[0]}" y2="${B[1] + 20}"/>`; }).join('')}</svg>
      ${Object.entries(NQ_PEOPLE).map(([n, [x, y]])=> `<span class="nq-gn${at[n]===0 ? ' me' : at[n]!=null ? ' h' + Math.min(at[n], 4) : ''}" data-k="g-${n}" style="left:${x/10}%;top:${(y + 20)/4.7}%">${n}${at[n] ? `<em>${at[n]}</em>` : ''}</span>`).join('')}</div>`;
  },
};

/* ---------- 7. Time-series databases: chunks, downsampling, retention, compression ---------- */
NQ_SIMS['time-series-db'] = {
  title:'Readings in time chunks', engine:'ts',
  controls:[{k:'bucket', type:'seg', label:'Downsample to', opts:[['600', '10 minutes'], ['1800', '30 minutes']], def:'600'}, {k:'keep', type:'range', label:'Keep raw data for (hours)', min:1, max:5, def:3}],
  run(p){
    const raw = nqSeries(360, 9, 60), steps = [], bs = +p.bucket;
    const chunk = t => Math.floor(t / 3600);
    const view = (upto, extra)=> ({pts:raw.slice(0, upto), down:extra && extra.down, gone:extra && extra.gone || 0, n:upto, mark:extra && extra.mark});
    steps.push({note:'A temperature sensor reports once a minute. New readings always arrive at the end of time, never in the middle: that is what time-series stores are built around.', view:view(30), metrics:[['Readings', 30]]});
    for(let h=1; h<=6; h++) steps.push({note:`Hour ${h} closes. Its ${60} readings are sealed into one chunk; recent chunks stay in memory, older ones are compressed on disk.`, view:view(h*60, {mark:h}), metrics:[['Readings', h*60], ['Chunks', h]]});
    const ts = raw.map(x=> x.t), dod = nqDeltaOfDelta(ts);
    const bits = dod.reduce((s, d, i)=> s + (i < 2 ? 64 : d===0 ? 1 : Math.abs(d) <= 63 ? 9 : Math.abs(d) <= 255 ? 12 : Math.abs(d) <= 2047 ? 16 : 36), 0);
    steps.push({note:`Compression: store the difference between differences of timestamps. Readings exactly 60 s apart become 0, 0, 0… Here ${dod.slice(2).filter(x=> x===0).length} of ${dod.length - 2} timestamps encode as a single 0 bit.`, view:view(360, {mark:6}), metrics:[['Timestamps as raw 64-bit', nqFmt(ts.length*8) + ' bytes'], ['With delta of delta', nqFmt(Math.ceil(bits/8)) + ' bytes'], ['Saved', Math.round(100 - 100*bits/(ts.length*64)) + '%']], deep:'The bit sizes follow the Gorilla scheme (Facebook, 2015): 0 → 1 bit; small differences → a short prefix plus 7, 9 or 12 bits; anything else → 36 bits.', log:[['first deltas of delta', dod.slice(0, 8).join(', ') + ' …']]});
    const down = nqBucket(raw, bs);
    steps.push({note:`Downsample: average every ${bs/60} minutes. ${raw.length} readings become ${down.length} points: enough for a month-long chart, at ${Math.round(100*down.length/raw.length)}% of the size.`, view:view(360, {down, mark:6}), metrics:[['Raw points', raw.length], ['Downsampled points', down.length]], log:[[`SELECT time_bucket('${bs/60} minutes', t) AS bucket, avg(temp) FROM readings GROUP BY bucket;`, down.slice(0, 3).map(x=> `${x.t/60} min | ${x.v}`).join('\n') + '\n…']]});
    const drop = Math.max(0, 6 - p.keep);
    steps.push({note:`Retention: keep raw data for ${p.keep} hour${p.keep > 1 ? 's' : ''}. ${drop ? `The ${drop} oldest chunk${drop > 1 ? 's are' : ' is'} dropped whole, which is a cheap file delete, not ${drop*60} row deletes.` : 'Nothing is old enough to drop yet.'} The downsampled series stays.`, view:view(360, {down, gone:drop*60, mark:6}), metrics:[['Chunks dropped', drop], ['Raw readings kept', 360 - drop*60]], log:[[`SELECT drop_chunks('readings', older_than => INTERVAL '${p.keep} hours');`, drop + ' chunks dropped']]});
    return {steps};
  },
  draw(v){
    const W = 1000, H = 300, lo = 17, hi = 27, x = t => 20 + t/21600*960, y = val => H - 20 - (val - lo)/(hi - lo)*(H - 40);
    const raw = v.pts.filter(p=> p.t >= v.gone*60);
    const path = pts => pts.map((p, i)=> `${i ? 'L' : 'M'}${x(p.t).toFixed(1)} ${y(p.v).toFixed(1)}`).join('');
    return `<div class="nq-ts"><svg viewBox="0 0 ${W} ${H}" aria-label="Temperature readings">
      ${[0, 1, 2, 3, 4, 5].map(h=> `<rect class="nq-chunk${h < v.gone/60 ? ' gone' : h < (v.mark || 0) ? ' sealed' : ''}" x="${x(h*3600)}" y="8" width="${x(3600) - x(0) - 2}" height="${H - 24}" rx="6"/><text class="nq-chl" x="${x(h*3600) + 8}" y="24">hour ${h + 1}</text>`).join('')}
      <path class="nq-raw" d="${path(raw)}"/>${v.down ? `<path class="nq-down" d="${path(v.down.map(d=> ({t:d.t + 300, v:d.v})))}"/>${v.down.map(d=> `<circle class="nq-dp" cx="${x(d.t + 300)}" cy="${y(d.v)}" r="4"/>`).join('')}` : ''}</svg>
      <p class="lx-key"><span><i></i>raw readings (${raw.length})</span>${v.down ? `<span><i class="on"></i>downsampled (${v.down.length})</span>` : ''}</p></div>`;
  },
};

/* ---------- 8. Vector databases: nearest by meaning ---------- */
/* hand-built two-number vectors: [sweet (0) … savoury (1), light (0) … filling (1)] */
export const NQ_FOODS = {'mango sorbet':[.05, .1], 'fruit salad':[.1, .2], 'tiramisu':[.15, .6], 'cheesecake':[.2, .75], 'pancakes':[.3, .7], 'miso soup':[.85, .2], 'green salad':[.7, .1], 'ramen':[.9, .7], 'lasagne':[.85, .9], 'burrito':[.8, .85], 'sushi':[.75, .4], 'honey toast':[.25, .45]};
NQ_SIMS['vector-db'] = {
  title:'Find dishes like this one', engine:'vector',
  controls:[{k:'q', type:'select', label:'I feel like', opts:Object.keys(NQ_FOODS).map(x=> [x, x]), def:'tiramisu'}, {k:'k', type:'range', label:'How many results', min:1, max:5, def:3}, {k:'metric', type:'seg', label:'Distance', opts:[['euclidean', 'Euclidean'], ['cosine', 'Cosine']], def:'euclidean'}],
  run(p){
    const pts = Object.entries(NQ_FOODS).map(([n, v], i)=> ({id:i, n, v})).filter(x=> x.n!==p.q), q = NQ_FOODS[p.q], f = NQ_METRIC[p.metric].f;
    const steps = [{note:`Each dish is stored as a vector: two numbers, sweet to savoury and light to filling (built by hand for this lesson). "${p.q}" is at (${q.join(', ')}).`, view:{q, pts, d:{}, top:[]}, log:[['keyword search: dishes whose name contains "' + p.q.split(' ')[0] + '"', pts.filter(x=> x.n.includes(p.q.split(' ')[0])).map(x=> x.n).join(', ') || '(none)']]}];
    const d = {}; pts.forEach(x=> d[x.n] = f(x.v, q));
    steps.push({note:`Measure the ${NQ_METRIC[p.metric].name} from "${p.q}" to every dish. A keyword search would find nothing, because no other dish shares its words.`, view:{q, pts, d, top:[]}, metrics:pts.slice().sort((a, b)=> d[a.n] - d[b.n]).slice(0, 6).map(x=> [x.n, d[x.n].toFixed(3)])});
    const top = nqKnn(pts, q, p.k, p.metric).hits.map(h=> pts.find(x=> x.id===pts[h.i].id).n);
    steps.push({note:`The ${p.k} nearest: ${top.join(', ')}. Near in this space means similar in the qualities the vectors describe.`, view:{q, pts, d, top}, metrics:[['Distances computed', pts.length], ...top.map(n=> [n, d[n].toFixed(3)])], log:[[`db.dishes.aggregate([{ $vectorSearch: { queryVector: [${q.join(', ')}], path: "taste", limit: ${p.k} } }])`, top.join('\n')]],
      deep: p.metric==='cosine' ? 'Cosine compares directions from the origin and ignores length. With only two numbers, dishes in the same direction (say, both mostly savoury) count as alike even if one is much heavier.' : 'Euclidean distance is the straight line between the two points.'});
    steps.push({note:`Comparing with every vector is fine for ${pts.length} dishes. For millions, vector databases build an index (HNSW, IVF) that checks a small fraction and returns almost the same answer. The vector lessons show how.`, view:{q, pts, d, top}});
    return {steps};
  },
  draw(v){
    const X = a => 60 + a*880, Y = b => 420 - b*380;
    return `<div class="nq-plane"><svg viewBox="0 0 1000 460" aria-hidden="true"><line class="nq-ax" x1="60" y1="420" x2="960" y2="420"/><line class="nq-ax" x1="60" y1="420" x2="60" y2="30"/>
      <text class="nq-axl" x="60" y="448">sweet</text><text class="nq-axl" x="960" y="448" text-anchor="end">savoury</text><text class="nq-axl" x="70" y="40">filling</text>
      ${v.top.map(n=>{ const p = v.pts.find(x=> x.n===n); return `<line class="nq-near" x1="${X(v.q[0])}" y1="${Y(v.q[1])}" x2="${X(p.v[0])}" y2="${Y(p.v[1])}"/>`; }).join('')}</svg>
      ${v.pts.map(p=> `<span class="nq-pt${v.top.includes(p.n) ? ' top' : ''}" data-k="f-${nqEsc(p.n)}" style="left:${X(p.v[0])/10}%;top:${Y(p.v[1])/4.6}%"><i></i>${nqEsc(p.n)}${v.d[p.n]!=null ? `<em>${v.d[p.n].toFixed(2)}</em>` : ''}</span>`).join('')}
      <span class="nq-pt q" style="left:${X(v.q[0])/10}%;top:${Y(v.q[1])/4.6}%"><i></i>query</span></div>`;
  },
};

/* ---------- 9. Flexible schemas, and why you still validate ---------- */
NQ_SIMS['flexible-schema'] = {
  title:'Shapes change; typos too', engine:'doc',
  controls:[{k:'val', type:'seg', label:'Schema validation', opts:[['off', 'Off'], ['on', 'On']], def:'off'}],
  run(p){
    const validator = {$jsonSchema:{required:['name', 'price'], properties:{name:{bsonType:'string'}, price:{bsonType:['int', 'double'], minimum:0}}}};
    const c = new NqCollection('products', p.val==='on' ? {validator} : {}), steps = [];
    steps.push({note: p.val==='on' ? 'A products collection with a validator: every document needs a name (text) and a price (a number, zero or more). Anything else is free.' : 'A products collection with no rules at all.', view:{docs:[]}, log:[[p.val==='on' ? `db.createCollection("products", { validator: ${nqShow(validator, 0)} })` : 'db.createCollection("products")', '{ ok: 1 }']]});
    const ins = [
      [{name:'Notebook', price:4, pages:120}, 'A book has pages.'],
      [{name:'T-shirt', price:12, size:'M', colour:'blue'}, 'A shirt has a size and colour instead. Same collection, different fields: no migration needed.'],
      [{name:'Gift card', price:25, delivery:{email:true}}, 'Next year the shop adds gift cards with a delivery option. The old documents do not change.'],
      [{name:'Mug', prcie:8}, 'A typo: prcie instead of price.'],
    ];
    for(const [d, say] of ins){
      const r = nqTry(()=> c.insertOne(d));
      steps.push(r.err ? {note:`${say} The validator rejects it: ${esc(r.err.replace(/^DocumentValidationFailure: /, ''))}.`, view:{docs:c.docs.map(nqClone), bad:d}, log:[[`db.products.insertOne(${nqShow(d, 0)})`, 'MongoServerError: ' + r.err, 'bad']], kind:'fail'}
        : {note:`${say}${d.prcie ? ' With no validator it is stored without complaint.' : ''}`, view:{docs:c.docs.map(nqClone), fresh:c.docs.length - 1}, log:[[`db.products.insertOne(${nqShow(d, 0)})`, '{ acknowledged: true }']], metrics:[['Documents', c.docs.length], ['Distinct field names', new Set(c.docs.flatMap(x=> Object.keys(x))).size]]});
    }
    const cheap = c.find({price:{$lt:10}});
    steps.push({note:`find({ price: { $lt: 10 } }) returns ${cheap.map(d=> d.name).join(', ')}. ${p.val==='off' ? 'The mug costs 8 but is missing: its price is stored under the wrong name, and nothing warned anyone.' : 'The mug never got in, so the data stayed honest.'}`, view:{docs:c.docs.map(nqClone), match:cheap.map(d=> d.name)}, log:[['db.products.find({ price: { $lt: 10 } })', cheap.map(d=> nqShow(d, 0)).join('\n')]], kind: p.val==='off' ? 'stale' : 'ok'});
    return {steps};
  },
  draw(v){
    return `<div class="nq-docs">${v.docs.map((d, i)=> nqDocCard(d, {k:'p' + d.name, hideId:true, cls: v.fresh===i ? 'fresh' : v.match && v.match.includes(d.name) ? 'match' : d.prcie ? 'warn' : '', dim: v.match && !v.match.includes(d.name)})).join('')}${v.bad ? nqDocCard(v.bad, {k:'bad', cls:'rejected', title:'rejected'}) : ''}</div>`;
  },
};

/* ---------- 10. Access-pattern-driven design: the same orders, keyed two ways ---------- */
export function nqOrders(){
  const r = nqRand(21), out = [];
  for(let i=0;i<36;i++){ const c = 'c' + (1 + Math.floor(r()*6)), d = `2025-${String(1 + Math.floor(r()*11)).padStart(2, '0')}-${String(1 + Math.floor(r()*27)).padStart(2, '0')}`;
    out.push({orderId:'o' + (1001 + i), customer:c, date:d, total:Math.round(r()*300), lines:'x'.repeat(900 + Math.floor(r()*900))}); }
  return out;
}
NQ_SIMS['access-patterns'] = {
  title:'Design the key for the questions', engine:'ddb',
  controls:[{k:'design', type:'seg', label:'Key design', opts:[['id', 'Key: orderId'], ['cust', 'Key: customer + date'], ['both', 'Customer + date, and an index on orderId']], def:'id'}],
  run(p){
    const O = nqOrders(), steps = [];
    const t = p.design==='id' ? new NqTable({name:'Orders', pk:'orderId'}) : new NqTable({name:'Orders', pk:'customer', sk:'sk', gsi: p.design==='both' ? [{name:'byOrderId', pk:'orderId', projection:'ALL'}] : []});
    O.forEach(o=> t.put(p.design==='id' ? o : {...o, sk:o.date + '#' + o.orderId}));
    const base = hl=> ({items:[...t.items.values()].map(x=> ({k:x.orderId, c:x.customer, d:x.date, part:t.partitionOf(x[t.pk], 4)})), hl:hl || [], pk:t.pk});
    steps.push({note: p.design==='id' ? 'Orders keyed by orderId: each order is spread wherever its id hashes.' : 'Orders keyed by customer, sorted by date then orderId: one customer\'s orders sit together, in date order.', view:base(), log:[[`aws dynamodb create-table --table-name Orders --key-schema ${p.design==='id' ? 'AttributeName=orderId,KeyType=HASH' : 'AttributeName=customer,KeyType=HASH AttributeName=sk,KeyType=RANGE'}${p.design==='both' ? ' \\\n  --global-secondary-indexes IndexName=byOrderId,KeySchema=[{AttributeName=orderId,KeyType=HASH}]' : ''}`, '']], deep:'Items are about 1 to 2 KB each (they carry the order lines). Which partition an item lands on is this model\'s FNV-1a hash.'});
    /* pattern 1: the three latest orders of customer c3 */
    let r1, how1;
    if(p.design==='id'){ r1 = t.scan({FilterExpression:'customer = :c', ExpressionAttributeValues:{':c':'c3'}}); how1 = 'Scan + filter'; }
    else { r1 = t.query({KeyConditionExpression:'customer = :c', ExpressionAttributeValues:{':c':'c3'}, ScanIndexForward:false, Limit:3}); how1 = 'Query, newest first, Limit 3'; }
    const got1 = p.design==='id' ? r1.Items.sort((a, b)=> a.date < b.date ? 1 : -1).slice(0, 3) : r1.Items;
    steps.push({note:`Question 1: "the 3 latest orders of customer c3". ${p.design==='id' ? `The key does not help, so DynamoDB must Scan every item (${r1.ScannedCount}) and filter. Sorting by date happens in your code afterwards.` : `One Query on c3's partition reads its newest items in order and stops after 3.`}`,
      view:base(p.design==='id' ? [...t.items.values()].map(x=> x.orderId) : got1.map(x=> x.orderId)), log:[[p.design==='id' ? 'aws dynamodb scan --table-name Orders --filter-expression "customer = :c"' : 'aws dynamodb query --table-name Orders --key-condition-expression "customer = :c" --no-scan-index-forward --limit 3', got1.map(x=> `${x.orderId} ${x.date}`).join('\n')]],
      metrics:[['How', how1], ['Items read', r1.ScannedCount, p.design==='id' ? 'bad' : ''], ['Items returned', got1.length], ['Read capacity used', r1.ConsumedCapacity.ReadCapacityUnits + ' RCU', p.design==='id' ? 'bad' : '']]});
    /* pattern 2: one order by id */
    let r2, how2, n2;
    if(p.design==='id'){ r2 = t.get({orderId:'o1017'}); how2 = 'GetItem'; n2 = 1; }
    else if(p.design==='both'){ r2 = t.query({IndexName:'byOrderId', KeyConditionExpression:'orderId = :o', ExpressionAttributeValues:{':o':'o1017'}}); how2 = 'Query on the index'; n2 = r2.ScannedCount; }
    else { r2 = t.scan({FilterExpression:'orderId = :o', ExpressionAttributeValues:{':o':'o1017'}}); how2 = 'Scan + filter'; n2 = r2.ScannedCount; }
    steps.push({note:`Question 2: "order o1017". ${p.design==='id' ? 'Its key is the orderId, so it is one GetItem.' : p.design==='both' ? 'The global secondary index keyed by orderId answers it with one Query; DynamoDB keeps the index up to date on every write.' : 'The key is the customer, which we do not know, so this design must Scan everything.'}`,
      view:base(p.design==='cust' ? [...t.items.values()].map(x=> x.orderId) : ['o1017']), log:[[p.design==='id' ? 'aws dynamodb get-item --table-name Orders --key \'{"orderId":{"S":"o1017"}}\'' : p.design==='both' ? 'aws dynamodb query --table-name Orders --index-name byOrderId --key-condition-expression "orderId = :o"' : 'aws dynamodb scan --table-name Orders --filter-expression "orderId = :o"', 'o1017']],
      metrics:[['How', how2], ['Items read', n2, n2 > 1 ? 'bad' : ''], ['Read capacity used', r2.ConsumedCapacity.ReadCapacityUnits + ' RCU', n2 > 1 ? 'bad' : '']]});
    steps.push({note: p.design==='both' ? 'Both questions are now cheap reads. That is access-pattern design: list the questions first, then choose keys and indexes so each one is a Get or a Query.' : 'One of the two questions needs a full Scan. Try another key design in Inputs.', view:base()});
    return {steps};
  },
  draw(v){
    const parts = [0, 1, 2, 3].map(i=> v.items.filter(x=> x.part===i));
    return `<div class="nq-parts">${parts.map((ps, i)=> `<div class="nq-pcol"><div class="nq-ph">partition ${i + 1}</div>${ps.sort((a, b)=> v.pk==='customer' ? (a.c + a.d < b.c + b.d ? -1 : 1) : 0).map(x=> `<span class="nq-item${v.hl.includes(x.k) ? ' hi' : ''}" data-k="it-${x.k}"><b>${v.pk==='customer' ? x.c : x.k}</b><em>${v.pk==='customer' ? x.d.slice(5) + ' ' + x.k : x.c}</em></span>`).join('')}</div>`).join('')}</div>`;
  },
};

/* ---------- 11. CAP: what a partitioned cluster does with a write ---------- */
NQ_SIMS['cap'] = {
  title:'A network split, two choices', engine:'dist',
  controls:[{k:'mode', type:'seg', label:'When the network splits', opts:[['cp', 'Stay consistent (CP)'], ['ap', 'Stay available (AP)']], def:'cp'}],
  run(p){
    const steps = [], N = ['A', 'B', 'C'], val = {A:'v1', B:'v1', C:'v1'}, ts = {A:1, B:1, C:1};
    const view = (cut, extra={})=> ({val:{...val}, cut, ...extra});
    steps.push({note:'Three replicas of the same data, all holding x = v1. Normally every write reaches all three.', view:view(false), log:[['GET x (any replica)', 'v1']]});
    steps.push({note:'The network splits: C can no longer talk to A and B. Each side can still talk to its own clients.', view:view(true, {msgs:[{from:'A', to:'C', kind:'lost'}, {from:'B', to:'C', kind:'lost'}]}), kind:'fail'});
    if(p.mode==='cp'){
      steps.push({note:'A client on C\'s side writes x = v2. C can reach only itself, 1 of 3, not a majority, so it refuses. The client gets an error: unavailable, but never wrong.', view:view(true, {msgs:[{from:'c2', to:'C', kind:'write', label:'x=v2'}], refuse:'C'}), log:[['SET x v2  (via C)', 'error: not enough replicas (1 of 3, need 2)', 'bad']], kind:'fail', metrics:[['Writes accepted on C\'s side', 0], ['Replicas that disagree', 0]]});
      val.A = val.B = 'v3'; ts.A = ts.B = 3;
      steps.push({note:'A client on the majority side writes x = v3. A and B are 2 of 3, a majority, so it succeeds there.', view:view(true, {msgs:[{from:'c1', to:'A', kind:'write', label:'x=v3'}, {from:'A', to:'B', kind:'repl', label:'v3'}]}), log:[['SET x v3  (via A)', 'OK']], metrics:[['Writes accepted', 1]]});
      steps.push({note:'C\'s side cannot read either, or it might return the old v1 as if it were current. CP systems give up availability on the minority side.', view:view(true, {refuse:'C'}), log:[['GET x  (via C)', 'error: cannot reach a majority', 'bad']], kind:'fail'});
      val.C = 'v3'; ts.C = 3;
      steps.push({note:'The network heals. C catches up from the majority and everyone holds v3. Nothing has to be reconciled.', view:view(false, {msgs:[{from:'A', to:'C', kind:'repl', label:'v3'}]}), kind:'ok', metrics:[['Conflicts to resolve', 0]]});
    } else {
      val.C = 'v2'; ts.C = 5;
      steps.push({note:'A client on C\'s side writes x = v2 at 10:00:05. C accepts it on its own and answers OK. Available, but now the replicas disagree.', view:view(true, {msgs:[{from:'c2', to:'C', kind:'write', label:'x=v2'}]}), log:[['SET x v2  (via C, 10:00:05)', 'OK']], metrics:[['Replicas that disagree', 1, 'warn']]});
      val.A = val.B = 'v3'; ts.A = ts.B = 4;
      steps.push({note:'Meanwhile a client on A\'s side writes x = v3 at 10:00:04 and also gets OK. Two different "latest" values exist.', view:view(true, {msgs:[{from:'c1', to:'A', kind:'write', label:'x=v3'}, {from:'A', to:'B', kind:'repl', label:'v3'}]}), log:[['SET x v3  (via A, 10:00:04)', 'OK']], metrics:[['Different values in the cluster', 2, 'warn']]});
      steps.push({note:'Reads on each side answer at once, with different values. That is the AP promise: always an answer, maybe not the latest.', view:view(true, {msgs:[{from:'C', to:'c2', kind:'reply', label:'v2'}, {from:'A', to:'c1', kind:'reply', label:'v3'}]}), log:[['GET x  (via A)', 'v3'], ['GET x  (via C)', 'v2']], kind:'stale'});
      val.A = val.B = 'v2'; ts.A = ts.B = 5;
      steps.push({note:'The network heals and the replicas compare. With last-write-wins, the later timestamp (v2 at 10:00:05) wins everywhere and v3 is silently lost. Systems that cannot lose writes keep both versions and let the app merge them.', view:view(false, {msgs:[{from:'C', to:'A', kind:'repair', label:'v2'}, {from:'C', to:'B', kind:'repair', label:'v2'}], lost:'v3'}), kind:'stale', metrics:[['Writes lost to last-write-wins', 1, 'bad']]});
    }
    return {steps};
  },
  draw(v){
    const W = 1000, H = 440;
    const ms = [{id:'A', kind:'node', x:220, y:150, title:'Replica A', st: v.refuse==='A' ? 'bad' : '', body:`<span class="nq-big">x = ${v.val.A}</span>`},
      {id:'B', kind:'node', x:220, y:340, title:'Replica B', body:`<span class="nq-big">x = ${v.val.B}</span>`},
      {id:'C', kind:'node', x:760, y:245, title:'Replica C', st: v.refuse==='C' ? 'bad' : '', body:`<span class="nq-big">x = ${v.val.C}</span>`},
      {id:'c1', kind:'client', x:60, y:245, title:'Client 1'}, {id:'c2', kind:'client', x:940, y:245, title:'Client 2'}];
    return nqStage(W, H, ms, [['A', 'B', 'on'], ['A', 'C', v.cut ? 'cut' : 'on'], ['B', 'C', v.cut ? 'cut' : 'on'], ['c1', 'A'], ['c2', 'C']]) + (v.cut ? '<span class="nq-split" aria-hidden="true"></span>' : '') + (v.lost ? `<p class="nq-cap t-bad">${v.lost} was overwritten and lost</p>` : '');
  },
};

/* ---------- 12. PACELC: even without a split, consistency costs latency ---------- */
NQ_SIMS['pacelc'] = {
  title:'Latency or consistency, every day', engine:'dist',
  controls:[{k:'cl', type:'seg', label:'Reads and writes wait for', opts:[['1', 'ONE replica'], ['2', 'QUORUM (2 of 3)'], ['3', 'ALL 3']], def:'1'}, {k:'far', type:'range', label:'Delay between the regions (ms)', min:20, max:150, step:10, def:80}],
  run(p){
    /* two apps in two regions share one table; each is next to one replica. Delays are one-way, in ms, with no jitter. */
    const F = +p.far, W = +p.cl, R = +p.cl;
    const home = {local:1, near:4, far:F}, away = {far:1, near:F, local:F + 1};
    const tookAway = 2*[1, F, F + 1][W - 1], readAt = 400 + tookAway + 5;
    const script = [{at:0, op:'write', key:'x', val:'v1', via:'home', lat:home}, {at:400, op:'write', key:'x', val:'v2', via:'away', lat:away}, {at:readAt, op:'read', key:'x', via:'home', lat:home}];
    const sim = nqQuorumSim({nodes:['local', 'near', 'far'], N:3, W, R, lat:home, jitter:0, readRepair:false, hinted:false, seed:3}, script);
    const who = f => f.via==='away' ? 'app2' : 'app';
    const lab = {home:'the app in your region', away:'the app in the far region'};
    const steps = sim.frames.map((f, i)=> ({note: (f.via && f.kind==='send' ? `From ${lab[f.via]}: ` : '') + f.note,
      why: f.via==='away' && f.kind==='send' ? `This app sits next to the far replica, ${F} ms from the other two.` : f.kind==='stale' ? 'Waiting for one replica was fast, but the one replica it heard from had not received the newest write yet.' : '',
      view:{nodes:f.nodes, msgs:f.msgs.map(m=> ({...m, from: m.from==='client' ? who(f) : m.from, to: m.to==='client' ? who(f) : m.to})), F}, kind:f.kind}));
    const w = sim.results.filter(x=> x.op==='write' && x.ok), r = sim.results.filter(x=> x.op==='read' && x.ok), st = r.filter(x=> !x.fresh).length;
    const w2 = w.find(x=> x.stamp===1002);
    steps.push({note: st ? `The far app's write was confirmed after ${w2.took} ms, and ${readAt - 400 - w2.took} ms later your read returned the old value. Without any failure, waiting for ONE bought speed and gave up consistency: the "else latency" half of PACELC.`
      : `Your read saw the far app's write, because ${W===3 ? 'every replica had to confirm it' : 'the write and the read each waited for 2 of 3 replicas, so they overlap in at least one'}. The price: that write took ${w2.took} ms instead of 2 ms. No failure happened, and you still chose between latency and consistency.`,
      view:{nodes:sim.frames[sim.frames.length - 1].nodes, msgs:[], F}, kind: st ? 'stale' : 'ok',
      metrics:[["Far app's write took", w2.took + ' ms', W > 1 ? 'warn' : ''], ['Your read took', r[0].took + ' ms'], ['Stale reads', `${st} of ${r.length}`, st ? 'bad' : 'ok']]});
    steps.forEach(s=>{ if(!s.metrics) s.metrics = [['Waits for', p.cl + ' of 3 replicas'], ['Delay between regions', F + ' ms one way']]; s.deep = s.deep || 'Modelled: one-way delays exactly as set, no jitter, no failures. Cassandra calls these levels ONE, QUORUM and ALL; DynamoDB and MongoDB make the same choice with other names (eventually consistent reads, read concern, write concern).'; });
    return {steps};
  },
  draw(v){
    const W = 1000, H = 420, ms = [{id:'app', kind:'app', x:90, y:210, title:'Your app'}, {id:'app2', kind:'app', x:930, y:210, title:'Far app'}];
    const tag = {local:'1 ms from you', near:'4 ms from you', far: v.F + ' ms from you'};
    v.nodes.forEach((n, i)=> ms.push({id:n.id, kind:'node', x:[320, 520, 730][i], y:[120, 320, 120][i], title:n.id + ' replica', tag:tag[n.id], body:`<span class="nq-big">x = ${n.data.x ? n.data.x.v : '–'}</span>`}));
    return nqStage(W, H, ms, [['app', 'local', 'on'], ['app', 'near', 'on'], ['app', 'far', 'long'], ['app2', 'far', 'on'], ['app2', 'near', 'long'], ['app2', 'local', 'long']]);
  },
};

/* ---------- 13. Strong and eventual consistency: read your own write ---------- */
NQ_SIMS['consistency'] = {
  title:'Read your own write', engine:'dist',
  controls:[{k:'from', type:'seg', label:'Read from', opts:[['primary', 'The primary'], ['secondary', 'A secondary']], def:'secondary'}, {k:'lag', type:'range', label:'Replication lag (ms)', min:0, max:800, step:50, def:300}, {k:'wait', type:'range', label:'Read this long after the write (ms)', min:0, max:1000, step:50, def:100}],
  run(p){
    const sim = nqLeaderSim({nodes:['primary', 'second-1', 'second-2'], lag:{'second-1':+p.lag, 'second-2':+p.lag + 150}, w:1, readFrom:p.from}, [{at:0, op:'write', key:'bio', val:'old'}, {at:2000, op:'write', key:'bio', val:'new'}, {at:2000 + +p.wait, op:'read', key:'bio', from:p.from==='primary' ? 'primary' : 'second-1'}, {at:2000 + +p.wait + 1200, op:'read', key:'bio', from:p.from==='primary' ? 'primary' : 'second-1'}]);
    const steps = sim.frames.map(f=> ({note:f.note, view:{nodes:f.nodes, msgs:f.msgs.map(m=> ({...m, from: m.from==='client' ? 'you' : m.from, to: m.to==='client' ? 'you' : m.to}))}, kind:f.kind}));
    const reads = sim.results.filter(x=> x.op==='read');
    steps.push({note: reads[0].fresh ? `Your read ${p.wait} ms after saving showed "new". ${p.from==='primary' ? 'Reading from the primary is strongly consistent: it always has the latest write.' : `The secondary had caught up within ${p.lag} ms. Lucky timing, not a promise.`}` : `You saved "new", but the read ${p.wait} ms later showed "${reads[0].v}". The secondary was ${p.lag} ms behind. A little later the same read shows "new": the data is eventually consistent.`,
      view:{nodes:sim.frames[sim.frames.length - 1].nodes, msgs:[]}, kind: reads[0].fresh ? 'ok' : 'stale', metrics:[['First read', reads[0].v + (reads[0].fresh ? ' (latest)' : ' (stale)'), reads[0].fresh ? 'ok' : 'bad'], ['Second read', reads[1].v], ['Lag', p.lag + ' ms']], deep:'Fixes in real systems: read from the primary for things the user just changed, use a "read your own writes" session (MongoDB causal consistency), or wait for majority acknowledgement.'});
    return {steps};
  },
  draw(v){
    const W = 1000, H = 400, ms = [{id:'you', kind:'client', x:110, y:200, title:'You'}];
    v.nodes.forEach((n, i)=> ms.push({id:n.id, kind:'db', x:[460, 820, 820][i], y:[200, 100, 300][i], title:n.id, tag: !n.up ? 'down' : n.role==='primary' && n.id!=='primary' ? 'now the primary' : '', st: n.up ? (n.role==='primary' ? 'cur' : '') : 'down', body:`<span class="nq-big">bio = ${n.data.bio || '–'}</span>`}));
    return nqStage(W, H, ms, [['you', 'primary'], ['you', 'second-1', 'dim'], ['primary', 'second-1', 'on'], ['primary', 'second-2', 'on']]);
  },
};

/* ---------- 14. Quorums: R + W > N ---------- */
NQ_SIMS['quorum'] = {
  title:'Quorum reads and writes', engine:'dist',
  controls:[{k:'N', type:'range', label:'N, copies of each key', min:3, max:5, def:3}, {k:'W', type:'range', label:'W, replies a write waits for', min:1, max:5, def:2}, {k:'R', type:'range', label:'R, replies a read waits for', min:1, max:5, def:2}, {k:'down', type:'seg', label:'Failure', opts:[['none', 'None'], ['one', 'One replica down'], ['two', 'Two down']], def:'none'}],
  run(p){
    const N = p.N, W = Math.min(p.W, N), R = Math.min(p.R, N), nodes = ['n1', 'n2', 'n3', 'n4', 'n5', 'n6'];
    const lat = {n1:3, n2:9, n3:22, n4:14, n5:30, n6:6};
    const reps = nqRing(nodes).owners('cart:7', N);
    const script = [{at:0, op:'write', key:'cart:7', val:'2 items'}, {at:300, op:'write', key:'cart:7', val:'3 items'}, {at:301, afterAck:1, op:'read', key:'cart:7'}, {at:600, op:'read', key:'cart:7'}];
    if(p.down!=='none') script.push({at:250, op:'down', node:reps[N - 1]});
    if(p.down==='two') script.push({at:250, op:'down', node:reps[N - 2]});
    /* measure over many runs with random delays: how often is a read stale, how often does an operation fail */
    let stale = 0, reads = 0, fails = 0, ops = 0, shown = 0;
    for(let s=1; s<=200; s++){
      const r = nqQuorumSim({nodes, N, W, R, lat, jitter:25, seed:s, hinted:false, readRepair:false}, script).results;
      r.forEach(x=>{ ops++; if(!x.ok) fails++; if(x.op==='read' && x.ok){ reads++; if(!x.fresh){ stale++; if(!shown) shown = s; } } });
    }
    /* the run drawn on stage is run 1, or the first run that had a stale read, so the problem is visible when it exists */
    const seed = shown || 1;
    const sim = nqQuorumSim({nodes, N, W, R, lat, jitter:25, seed, hinted:false, readRepair:false}, script);
    const base = [['N, W, R', `${N}, ${W}, ${R}`], ['Replicas of cart:7', reps.join(', ')]];
    if(shown) sim.frames[0].note += ` On stage: run ${shown} of 200, the first one with a stale read.`;
    const steps = sim.frames.map(f=> ({note:f.note, view:{nodes:f.nodes, reps, msgs:f.msgs.map(m=> ({...m, from: m.from==='client' ? 'coord' : m.from, to: m.to==='client' ? 'coord' : m.to}))}, kind:f.kind, metrics:base}));
    const overlap = R + W > N;
    steps.push({note: overlap ? `R + W = ${R + W} > N = ${N}: any ${R} replicas a read hears from must include at least one of the ${W} that confirmed the last write, so reads see it. Over 200 runs with random delays: ${stale} stale reads.` : `R + W = ${R + W} ≤ N = ${N}: a read can hear only from replicas the last write has not reached yet. Over 200 runs with random delays, ${stale} of ${reads} reads were stale (${Math.round(100*stale/Math.max(1, reads))}%).`,
      view:{nodes:sim.frames[sim.frames.length - 1].nodes, reps, msgs:[], overlap:{N, W, R}}, kind: overlap ? 'ok' : 'stale',
      metrics:[['R + W', `${R} + ${W} = ${R + W}`], ['Overlap guaranteed', overlap ? 'yes' : 'no', overlap ? 'ok' : 'bad'], ['Stale reads in 200 runs', `${stale} of ${reads}`, stale ? 'bad' : 'ok'], ['Failed operations', `${fails} of ${ops}`, fails ? 'bad' : '']],
      deep:`Failures: with ${p.down==='none' ? 'no replica' : p.down==='one' ? 'one replica' : 'two replicas'} down, an operation needs ${W} live replicas to write and ${R} to read. Higher W or R means more consistency but less tolerance of failures, and the wait is set by the ${Math.max(W, R)}${Math.max(W, R)===1 ? 'st' : Math.max(W, R)===2 ? 'nd' : Math.max(W, R)===3 ? 'rd' : 'th'}-fastest replica.`});
    return {steps};
  },
  draw(v){
    const W = 1000, H = 470, cx = 560, cy = 240, R = 175;
    const ms = [{id:'coord', kind:'coord', x:110, y:240, title:'Coordinator'}];
    v.nodes.forEach((n, i)=>{ const a = -Math.PI/2 + 2*Math.PI*i/v.nodes.length; const rep = v.reps.includes(n.id);
      ms.push({id:n.id, kind:'node', x:cx + R*Math.cos(a)*1.35, y:cy + R*Math.sin(a), title:n.id, tag: rep ? 'replica' : '', st: !n.up ? 'down' : rep ? '' : 'dim', w:.85, body: rep ? `<span class="nq-v">${n.data['cart:7'] ? n.data['cart:7'].v : '–'}</span>` : ''}); });
    const over = v.overlap ? `<div class="nq-overlap"><span>N = ${v.overlap.N}</span><span class="w">W = ${v.overlap.W}</span><span class="r">R = ${v.overlap.R}</span><b class="${v.overlap.R + v.overlap.W > v.overlap.N ? 'ok' : 'bad'}">${v.overlap.R + v.overlap.W > v.overlap.N ? 'they overlap' : 'they can miss each other'}</b></div>` : '';
    return nqStage(W, H, ms, v.nodes.filter(n=> v.reps.includes(n.id)).map(n=> ['coord', n.id, n.up ? 'on' : 'cut'])) + over;
  },
};
