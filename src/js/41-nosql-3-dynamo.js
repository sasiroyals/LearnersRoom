/* 41-nosql-3-dynamo.js: simulations for the DynamoDB track. Every request (PutItem, GetItem, Query, Scan, UpdateItem,
   TransactWriteItems, TTL, Streams) runs on the DynamoDB model (40-nosql-2-dynamo.js, checked against moto), so every
   count, capacity unit and error on screen is computed, not typed. Where an item lives (which partition) is the model's
   own FNV-1a hash and is labelled so; the hot-partition lesson uses AWS's documented per-partition limit.

   The picture is the MongoDB track's flow (mgFlow in 41-nosql-2-mongo.js): partitions are columns, items are chips
   keyed by their primary key, so a returned item flies out of its partition and an overwritten one changes in place. */

/* ---------- the shop's orders every lesson shares: partition key customer, sort key placed (date#orderId) ---------- */
import { nqEsc, nqFmt } from './39-db-player.js';
import { NqTable, nqDdbClone, nqDdbCmp, nqDdbSize, nqFnv } from './40-nosql-2-dynamo.js';
import { nqRand } from './40-nosql-3-dist.js';
import { NQ_SIMS } from './41-nosql-0-kit.js';
import { mgFlow } from './41-nosql-2-mongo.js';
export const DD_ORDERS = [
  {customer:'ana', placed:'2025-01-14#o101', total:40, status:'shipped'},
  {customer:'ana', placed:'2025-02-03#o107', total:125, status:'shipped'},
  {customer:'ana', placed:'2025-03-22#o115', total:18, status:'pending'},
  {customer:'ben', placed:'2025-01-20#o103', total:260, status:'shipped'},
  {customer:'ben', placed:'2025-03-02#o111', total:75, status:'paid'},
  {customer:'cy', placed:'2025-01-09#o100', total:12, status:'shipped'},
  {customer:'cy', placed:'2025-02-11#o108', total:310, status:'paid'},
  {customer:'cy', placed:'2025-02-28#o110', total:64, status:'shipped'},
  {customer:'cy', placed:'2025-03-15#o113', total:150, status:'pending'},
  {customer:'cy', placed:'2025-03-30#o116', total:9, status:'paid'},
  {customer:'sam', placed:'2025-02-17#o109', total:88, status:'shipped'},
  {customer:'sam', placed:'2025-03-05#o112', total:430, status:'paid'},
];
export function ddOrders(o={}){ const t = new NqTable({name:'Orders', pk:'customer', sk:'placed', ...o}); DD_ORDERS.forEach(x=> t.put(nqDdbClone(x))); t.used = {rcu:0, wcu:0}; return t; }
export const ddK = (t, it)=> 'i' + t.key(it);
export const ddU = n => (Math.round(n*10)/10) + (n===1 ? ' unit' : ' units');
export const ddJ = o => JSON.stringify(o).replace(/"([A-Za-z_][\w]*)":/g, '$1: ').replace(/,(?=[a-z"])/g, ', ');
export function ddTry(f){ try{ return {r:f()}; }catch(e){ return {err:e}; } }

/* a compact one-line chip: the item's values in field order, dates without the year; the legend above names the fields */
export const ddShort = v => typeof v==='string' ? v.replace(/^2025-/, '').replace(/^ORDER#2025-/, 'ORDER#') : v;
export function ddText(it, F){ return F.filter(f=> it[f]!==undefined).map((f, i)=> `<span class="dd-v${i===0 ? ' k' : ''}">${nqEsc(ddShort(it[f]))}</span>`).join(''); }
export const ddDraw = v => (v.legend ? `<p class="dd-legend">Each item shows ${nqEsc(v.legend.join(' · '))}${v.legend.some(f=> f==='placed' || f==='SK') ? ' (dates in 2025)' : ''}</p>` : '') + mgFlow(v.cols, v);
/* partitions as flow columns; o: {P, fields, cls(it), hide:Set of keys, colCls(i), out:{title, cap, gate, gateCls, docs, empty}, extra:[cols]} */
export function ddParts(t, o={}){
  const P = o.P || 3, cols = [];
  for(let i=0;i<P;i++){
    const its = [...t.items.values()].filter(it=> t.partitionOf(it[t.pk], P)===i && !(o.hide && o.hide.has(ddK(t, it))))
      .sort((a, b)=> nqDdbCmp(String(a[t.pk]), String(b[t.pk])) || (t.sk ? nqDdbCmp(a[t.sk], b[t.sk]) : 0));
    cols.push({id:'p' + i, title:`partition ${i + 1}`, cap:`${its.length} item${its.length===1 ? '' : 's'}`, cls: o.colCls ? o.colCls(i) : '', empty:its.length ? 'not shown in this step' : 'empty',
      docs: its.filter(it=> !o.only || o.only(it)).map(it=> ({d:it, k:ddK(t, it), text:ddText(it, o.fields || Object.keys(it)), cls: o.cls ? o.cls(it) : ''}))});
  }
  const F = o.fields || [];
  const out = o.out ? [{id:'out', cls:'dd-out', empty:'nothing yet', ...o.out, docs:o.out.docs.map(x=> ({...x, text:ddText(x.d, x.fields || F)}))}] : [];
  return {cols:[...(o.before || []), ...cols, ...(o.extra || []), ...out], cls:`dd-flow dd-p${P}`, nofall:o.nofall, legend:F.length ? F : null};
}
export const DD_F = ['customer', 'placed', 'total'];

/* ---------- 1. Tables, items and the primary key ---------- */
NQ_SIMS['ddb-table'] = {
  title:'Where items land, and what the key means', engine:'ddb',
  controls:[{k:'key', type:'seg', label:'Primary key', opts:[['pk', 'customer only'], ['pksk', 'customer + placed']], def:'pksk'}],
  run(p){
    const steps = [], two = p.key==='pksk';
    const t = new NqTable({name:'Orders', pk:'customer', sk: two ? 'placed' : null});
    const F = ['customer', 'placed', 'total'];
    const view = (cls, extra={})=> ddParts(t, {fields:F, cls, ...extra});
    steps.push({note: two ? 'A new table, Orders. Its primary key has two parts: customer (the partition key) and placed (the sort key, the date and order id). No other columns are declared: every other attribute is free-form.' : 'A new table, Orders, whose primary key is just customer. Every other attribute is free-form.',
      view:view(), log:[[`aws dynamodb create-table --table-name Orders --key-schema AttributeName=customer,KeyType=HASH${two ? ' AttributeName=placed,KeyType=RANGE' : ''}`, '"TableStatus": "CREATING"']],
      deep:'DynamoDB hashes the partition key to pick a partition. Its real hash function is not published, so this model uses FNV-1a over 3 partitions to show the idea.'});
    const first = nqDdbClone(DD_ORDERS[0]);
    t.put(first);
    steps.push({note:`PutItem ana's order from January. The partition key "ana" is hashed, which picks partition ${t.partitionOf('ana', 3) + 1}. That is where all of ana's items will live.`, view:view(it=> 'fresh'),
      log:[[`aws dynamodb put-item --table-name Orders --item '${ddJ(first)}'`, '{}']], metrics:[['Items', t.items.size]]});
    const second = nqDdbClone(DD_ORDERS[1]); const old = t.items.get(t.key(second));
    t.put(second);
    steps.push({note: old ? `PutItem ana's February order. Its key is still just "ana", the same as the January order, so PutItem replaced it. No error, no warning: order o101 is gone.` : `PutItem ana's February order. Same partition key, different sort key, so it is a new item. It sits next to the January one, kept in sort-key order.`,
      view:view(it=> it.placed===second.placed ? (old ? 'fail cur' : 'fresh') : ''), kind: old ? 'fail' : 'ok',
      log:[[`aws dynamodb put-item --table-name Orders --item '${ddJ(second)}'`, '{}']], metrics:[['Items', t.items.size, old ? 'bad' : '']]});
    DD_ORDERS.slice(2).forEach(x=> t.put(nqDdbClone(x)));
    steps.push({note: two ? `The other 10 orders go in. Each customer's orders gather in one partition, sorted by placed. 12 orders, 12 items.` : `The other 10 orders go in, but each customer can only ever have one item: ${t.items.size} items survive out of 12 orders. The rest were silently replaced.`,
      view:view(), kind: two ? 'ok' : 'fail', metrics:[['Orders written', 12], ['Items in the table', t.items.size, two ? 'ok' : 'bad']]});
    const g = ddTry(()=> t.get({customer:'cy'}));
    steps.push({note: g.err ? 'GetItem needs the whole primary key. Asking for { customer: "cy" } alone is rejected, because cy has five items. To get all of them you Query the partition (two lessons on).' : `GetItem { customer: "cy" } returns exactly one item, cy's last order. With a one-part key there is nothing else to fetch.`,
      view:view(it=> it.customer==='cy' ? (g.err ? 'dim' : 'cur') : ''), kind: g.err ? 'fail' : 'info',
      log:[[`aws dynamodb get-item --table-name Orders --key '{"customer": {"S": "cy"}}'`, g.err ? g.err.message : ddJ(g.r.Item), g.err ? 'bad' : '']]});
    steps.push({note: two ? 'Choose the partition key for how you will look things up, and the sort key for how items under it should be ordered and sliced.' : 'A key that is not unique per item loses data without telling you. Switch the key to customer + placed in Inputs.', view:view()});
    return {steps};
  },
  draw:ddDraw,
};

/* ---------- 2. Conditional writes ---------- */
NQ_SIMS['ddb-cond'] = {
  title:'Writes that check first', engine:'ddb',
  controls:[{k:'case', type:'seg', label:'Case', opts:[['blind', 'Sign-up, no condition'], ['guard', 'Sign-up, attribute_not_exists'], ['version', 'Two servers, version check']], def:'blind'}],
  run(p){
    const steps = [];
    if(p.case!=='version'){
      const t = new NqTable({name:'Users', pk:'username'}), guard = p.case==='guard';
      const o = guard ? {ConditionExpression:'attribute_not_exists(username)'} : {};
      const cmd = (it)=> `aws dynamodb put-item --table-name Users --item '${ddJ(it)}'${guard ? ' \\\n  --condition-expression "attribute_not_exists(username)"' : ''}`;
      const view = cls=> ddParts(t, {P:3, cls});
      steps.push({note:'Usernames must be unique, and the username is the key. Two people try to sign up as "sam" a moment apart.', view:view()});
      const a = {username:'sam', email:'sam.a@example.com', joined:'2025-03-01'}; t.put(a, o);
      steps.push({note: guard ? 'The first sign-up is written: its condition, "no item with this key exists yet", is true.' : 'The first sign-up is written.', view:view(()=> 'fresh'), log:[[cmd(a), '{}']], kind:'ok'});
      const b = {username:'sam', email:'sam.b@example.com', joined:'2025-03-01'};
      const r = ddTry(()=> t.put(b, o));
      steps.push({note: r.err ? 'The second sign-up checks the same condition, which is now false: an item with this key exists. It fails with ConditionalCheckFailedException and the first account is untouched. The app can say "name taken".' : 'The second sign-up has no condition, so PutItem simply replaces the first account. The first person\'s email is gone and nobody was told.',
        view:view(()=> r.err ? 'cur' : 'fail cur'), kind: r.err ? 'ok' : 'fail', log:[[cmd(b), r.err ? 'An error occurred (ConditionalCheckFailedException): The conditional request failed' : '{}', r.err ? 'bad' : '']],
        metrics:[['Accounts named sam', 1], ['Email on the account', t.get({username:'sam'}).Item.email, r.err ? 'ok' : 'bad']]});
      steps.push({note:'The check and the write happen together, inside DynamoDB, so nothing can sneak in between them. A failed condition still costs a write unit.', view:view()});
      return {steps};
    }
    const t = new NqTable({name:'Stock', pk:'sku'}); t.put({sku:'mint', stock:10, version:3});
    const S = ()=> t.get({sku:'mint'}, {ConsistentRead:true}).Item;
    const view = (a, b, cls)=> ({cols:[{id:'sa', title:'server A', cap:'its copy', docs: a ? [{d:a, k:'ca', cls:a.cls}] : [], empty:'nothing read'},
      {id:'tb', title:'table Stock', cap:'1 item', docs:[{d:S(), k:'mint', cls:cls || ''}]},
      {id:'sb', title:'server B', cap:'its copy', docs: b ? [{d:b, k:'cb', cls:b.cls}] : [], empty:'nothing read'}]});
    const up = (stock, ver)=> ({UpdateExpression:'SET stock = :s, version = :n', ConditionExpression:'version = :v', ExpressionAttributeValues:{':s':stock, ':n':ver + 1, ':v':ver}});
    const ucmd = (stock, ver)=> `update-item --key '{"sku":{"S":"mint"}}' --update-expression "SET stock = :s, version = :n" --condition-expression "version = :v"  (:s=${stock}, :n=${ver + 1}, :v=${ver})`;
    steps.push({note:'One item: mint, stock 10, version 3. Two app servers each sell one mint at the same moment.', view:view()});
    const a = S(), b = S();
    steps.push({note:'Both servers read the item. Both see stock 10 at version 3.', view:view({...a, cls:'new'}, {...b, cls:'new'}), log:[['get-item --key \'{"sku":{"S":"mint"}}\' --consistent-read  (A and B)', ddJ(a)]]});
    t.update({sku:'mint'}, up(9, 3));
    steps.push({note:'Server A writes stock 9 with the condition "version is still 3". It is, so the write succeeds and the version becomes 4.', view:view({...a, cls:'dim'}, b, 'fresh'), log:[[ucmd(9, 3), '{}']], kind:'ok', metrics:[['Stock', S().stock], ['Version', S().version]]});
    const r = ddTry(()=> t.update({sku:'mint'}, up(9, 3)));
    steps.push({note:'Server B also writes stock 9 with "version is still 3". It is now 4, so the write is refused. Without the check, B would have overwritten A and one sale would vanish from the stock count.', view:view(null, {...b, cls:'fail cur'}, ''), kind:'fail',
      log:[[ucmd(9, 3), r.err ? 'An error occurred (ConditionalCheckFailedException): The conditional request failed' : '{}', 'bad']], metrics:[['Stock', S().stock], ['Version', S().version]]});
    const b2 = S(); t.update({sku:'mint'}, up(b2.stock - 1, b2.version));
    steps.push({note:`Server B reads again (stock ${b2.stock}, version ${b2.version}) and retries: stock ${b2.stock - 1}, version ${b2.version + 1}. Both sales are counted. This is optimistic locking: no locks, just a check at write time and a retry when it fails.`,
      view:view(null, {...S(), cls:'new'}, 'fresh'), kind:'ok', log:[[ucmd(b2.stock - 1, b2.version), '{}']], metrics:[['Stock', S().stock, 'ok'], ['Sales counted', 2, 'ok']]});
    return {steps};
  },
  draw:ddDraw,
};

/* ---------- 3. Item size and capacity units ---------- */
NQ_SIMS['ddb-capacity'] = {
  title:'What a read and a write cost', engine:'ddb',
  controls:[
    {k:'kb', type:'range', label:'Item size (KB)', min:1, max:40, step:1, def:6},
    {k:'read', type:'seg', label:'Read', opts:[['eventual', 'Eventually consistent'], ['strong', 'Strongly consistent']], def:'eventual'},
  ],
  run(p){
    const steps = [], kb = +p.kb, strong = p.read==='strong';
    const t = new NqTable({name:'Notes', pk:'user', sk:'id'});
    const mk = i=> { const it = {user:'cy', id:'n' + String(i).padStart(2, '0'), body:''}; it.body = 'x'.repeat(Math.max(0, kb*1024 - nqDdbSize(it))); return it; };
    const size = nqDdbSize(mk(0));
    const view = (units, label, cls, extra)=> ({units, label, size, n:t.items.size, cls, ...extra});
    steps.push({note:`One note is ${(size/1024).toFixed(1)} KB: its key, plus the text. DynamoDB charges by the size of what it reads and writes, rounded up.`, view:view(0, ''), metrics:[['Item size', (size/1024).toFixed(1) + ' KB']]});
    const w = t.put(mk(0)).ConsumedCapacity.WriteCapacityUnits;
    steps.push({note:`Write it: one write unit per 1 KB, rounded up, so ${ddU(w)}.`, view:view(w, 'write units', 'w'), log:[['put-item --table-name Notes --return-consumed-capacity TOTAL', `"WriteCapacityUnits": ${w}`]], metrics:[['Write', ddU(w)]]});
    const r = t.get({user:'cy', id:'n00'}, {ConsistentRead:strong}).ConsumedCapacity.ReadCapacityUnits;
    steps.push({note:`Read it back: one read unit per 4 KB, rounded up${strong ? '. A strongly consistent read pays the full price and always sees the latest write' : ', and an eventually consistent read costs half. It may miss a write from the last second or so'}: ${ddU(r)}.`, view:view(r, 'read units', 'r'),
      log:[[`get-item --table-name Notes --key '{"user":{"S":"cy"},"id":{"S":"n00"}}'${strong ? ' --consistent-read' : ''}`, `"ReadCapacityUnits": ${r}`]], metrics:[['Read', ddU(r)]]});
    for(let i=1;i<10;i++) t.put(mk(i));
    const gets = 10*r, q = t.query({KeyConditionExpression:'#u = :u', ExpressionAttributeNames:{'#u':'user'}, ExpressionAttributeValues:{':u':'cy'}, ConsistentRead:strong}).ConsumedCapacity.ReadCapacityUnits;
    steps.push({note:`Read 10 such notes. Ten GetItems round up each item: ${ddU(gets)}. One Query adds up the bytes first and rounds once: ${ddU(q)}.${q < gets ? ' Reading related items together is cheaper.' : ''}`, view:view(q, 'read units for 10 notes', 'r', {vs:gets}),
      log:[['query --table-name Notes --key-condition-expression "#u = :u"  (#u = user, a reserved word)', `"Count": 10, "ReadCapacityUnits": ${q}`]], metrics:[['10 × GetItem', ddU(gets)], ['1 × Query', ddU(q), q < gets ? 'ok' : '']]});
    const big = {user:'cy', id:'huge', body:'x'.repeat(410*1024)}, e = ddTry(()=> t.put(big));
    steps.push({note:'One more rule: an item can be at most 400 KB. A 410 KB note is refused. Large files belong in object storage, with only their address in the item.', view:view(0, '', 'fail', {huge:true}), kind:'fail',
      log:[['put-item --table-name Notes --item \'{ ..., "body": 410 KB }\'', e.err.message, 'bad']]});
    return {steps};
  },
  draw(v){
    const shown = Math.min(v.units, 60), dots = Array.from({length:Math.ceil(shown)}, (_, i)=> `<span class="dd-u ${v.cls}${shown - i < 1 ? ' half' : ''}" data-k="u${i}"></span>`).join('');
    return `<div class="mg-model"><div class="mg-big${v.huge ? ' fail cur' : ''}" data-k="note"><header><b>Notes</b> · ${v.huge ? 'body 410 KB' : `${v.n} item${v.n===1 ? '' : 's'}`}</header>
      <div class="mg-f"><i>user</i>'cy'</div><div class="mg-f"><i>id</i>'n00'</div><div class="mg-f"><i>body</i>${v.huge ? '410 KB of text' : `${(v.size/1024).toFixed(1)} KB of text`}</div></div>
      <div class="mg-gauge dd-units"><span>${v.label ? nqEsc(v.label) : 'capacity used'}</span><b>${v.units ? ddU(v.units) : '–'}</b><div class="dd-us">${dots}</div>${v.vs ? `<small>ten GetItems: ${ddU(v.vs)}</small>` : ''}</div></div>`;
  },
};

/* ---------- 4. Query: one partition, a slice of the sort key ---------- */
export const DD_KC = {
  all:{kc:'customer = :c', vals:{':c':'cy'}, say:'every order of cy'},
  month:{kc:'customer = :c AND begins_with(placed, :m)', vals:{':c':'cy', ':m':'2025-02'}, say:'cy\'s orders in February'},
  range:{kc:'customer = :c AND placed BETWEEN :a AND :b', vals:{':c':'cy', ':a':'2025-02-15', ':b':'2025-03-20'}, say:'cy\'s orders from 15 February to 20 March'},
  latest:{kc:'customer = :c', vals:{':c':'cy'}, back:true, limit:2, say:'cy\'s 2 newest orders'},
  bad:{kc:'customer = :c AND #t > :x', vals:{':c':'cy', ':x':100}, names:{'#t':'total'}, say:'cy\'s orders over 100, as a key condition'},
};
NQ_SIMS['ddb-query'] = {
  title:'Query reads one partition, in order', engine:'ddb',
  controls:[{k:'q', type:'seg', label:'Ask for', opts:[['all', 'All of cy'], ['month', 'begins_with February'], ['range', 'BETWEEN two dates'], ['latest', 'Newest 2'], ['bad', 'total > 100']], def:'month'}],
  run(p){
    const t = ddOrders(), Q = DD_KC[p.q], steps = [], home = t.partitionOf('cy', 3);
    const o = {KeyConditionExpression:Q.kc, ExpressionAttributeValues:Q.vals, ExpressionAttributeNames:Q.names, ScanIndexForward: Q.back ? false : undefined, Limit:Q.limit};
    const cmd = `aws dynamodb query --table-name Orders --key-condition-expression "${Q.kc}"${Q.back ? ' --no-scan-index-forward' : ''}${Q.limit ? ' --limit ' + Q.limit : ''}`;
    steps.push({note:`Question: ${Q.say}. The Orders table has 12 items in 3 partitions, keyed by customer and sorted by placed.`, view:ddParts(t, {fields:DD_F})});
    const r = ddTry(()=> t.query(o));
    if(r.err){ steps.push({note:'Rejected: a key condition may only use the partition key (with =) and the sort key. total is neither, so it cannot narrow a Query. The filter lesson shows how to drop rows by other attributes, and what that costs.', view:ddParts(t, {fields:DD_F}), kind:'fail', log:[[cmd, r.err.message, 'bad']]}); return {steps}; }
    steps.push({note:`Hash "cy": partition ${home + 1}. The other partitions are never touched, however big the table grows.`, view:ddParts(t, {fields:DD_F, colCls:i=> i===home ? 'cur' : 'dim', cls:it=> it.customer==='cy' ? 'look' : ''}), metrics:[['Partitions touched', 1, 'ok']]});
    const got = new Set(r.r.Items.map(it=> ddK(t, it)));
    steps.push({note:`Inside the partition, cy's items are already sorted by placed, so DynamoDB jumps to the first match and reads forward${Q.back ? ', here backwards from the newest' : ''}, stopping ${Q.limit ? `after ${Q.limit}` : 'at the last match'}. ${r.r.Count} item${r.r.Count===1 ? '' : 's'} come back${Q.back ? ', newest first' : ''}.`,
      view:ddParts(t, {fields:DD_F, hide:got, colCls:i=> i===home ? 'cur' : 'dim', out:{title:'result', cap:`${r.r.Count} items`, gate:'Query', gateCls:'db-pass', docs:r.r.Items.map(it=> ({d:it, k:ddK(t, it), fields:DD_F, cls:'new'}))}}),
      log:[[cmd, r.r.Items.map(it=> `${it.customer}  ${it.placed}  ${it.total}`).join('\n') + (r.r.LastEvaluatedKey ? `\nLastEvaluatedKey: ${ddJ(r.r.LastEvaluatedKey)}` : '')]], kind:'ok',
      metrics:[['Items read', r.r.ScannedCount], ['Returned', r.r.Count], ['Read units', ddU(r.r.ConsumedCapacity.ReadCapacityUnits)]]});
    steps.push({note:'A Query always names one partition key value exactly. The sort key can then be =, &lt;, &lt;=, &gt;, &gt;=, BETWEEN or begins_with, and the order can be reversed. Anything else needs a different key or an index.', view:ddParts(t, {fields:DD_F, hide:got, out:{title:'result', cap:`${r.r.Count} items`, docs:r.r.Items.map(it=> ({d:it, k:ddK(t, it), fields:DD_F}))}})});
    return {steps};
  },
  draw:ddDraw,
};

/* ---------- 5. FilterExpression runs after the read ---------- */
NQ_SIMS['ddb-filter'] = {
  title:'A filter after the read', engine:'ddb',
  controls:[
    {k:'f', type:'seg', label:'Filter', opts:[['none', 'No filter'], ['big', 'total >= 100'], ['paid', 'status = paid']], def:'big'},
    {k:'limit', type:'seg', label:'Limit', opts:[['none', 'No limit'], ['3', 'Limit 3']], def:'none'},
  ],
  run(p){
    const t = ddOrders(), steps = [], home = t.partitionOf('cy', 3);
    const F = {none:null, big:{fe:'#t >= :min', names:{'#t':'total'}, vals:{':min':100}}, paid:{fe:'#s = :p', names:{'#s':'status'}, vals:{':p':'paid'}}}[p.f];
    const o = {KeyConditionExpression:'customer = :c', ExpressionAttributeValues:{':c':'cy', ...(F ? F.vals : {})}, FilterExpression: F ? F.fe : undefined, ExpressionAttributeNames: F ? F.names : undefined, Limit: p.limit==='3' ? 3 : undefined};
    const r = t.query(o), keep = new Set(r.Items.map(it=> ddK(t, it)));
    const read = t.query({KeyConditionExpression:'customer = :c', ExpressionAttributeValues:{':c':'cy'}, Limit:o.Limit}).Items, readK = new Set(read.map(it=> ddK(t, it)));
    const Fs = ['customer', 'placed', 'total', 'status'];
    const cmd = `aws dynamodb query --table-name Orders --key-condition-expression "customer = :c"${F ? ` \\\n  --filter-expression "${F.fe}" --expression-attribute-names '${JSON.stringify(F.names)}'` : ''}${o.Limit ? ' --limit 3' : ''}`;
    steps.push({note:`Question: cy's orders${F ? (p.f==='big' ? ' of 100 or more' : ' that are paid') : ''}${o.Limit ? ', at most 3' : ''}. ${F ? `${p.f==='big' ? 'total' : 'status'} is not part of the key, so it can only be a filter. And it is a reserved word, so the request calls it ${Object.keys(F.names)[0]}.` : 'No filter this time.'}`, view:ddParts(t, {fields:Fs, colCls:i=> i===home ? 'cur' : 'dim'})});
    steps.push({note:`The Query reads cy's items first: ${read.length}${o.Limit ? ', because Limit counts items read, not items returned' : ''}. This is what you pay for.`, view:ddParts(t, {fields:Fs, colCls:i=> i===home ? 'cur' : 'dim', cls:it=> readK.has(ddK(t, it)) ? 'look' : ''}),
      metrics:[['Items read', r.ScannedCount], ['Read units', ddU(r.ConsumedCapacity.ReadCapacityUnits)]]});
    const dropped = read.filter(it=> !keep.has(ddK(t, it)));
    if(F) steps.push({note:`Then the filter runs on what was read. ${dropped.length} item${dropped.length===1 ? ' fails' : 's fail'} it and ${dropped.length===1 ? 'is' : 'are'} thrown away, but ${dropped.length===1 ? 'it was' : 'they were'} already read and paid for.`,
      view:ddParts(t, {fields:Fs, colCls:i=> i===home ? 'cur' : 'dim', cls:it=> keep.has(ddK(t, it)) ? 'look' : readK.has(ddK(t, it)) ? 'fail cur' : ''}), kind: dropped.length ? 'stale' : 'info'});
    steps.push({note:`${r.Count} of ${r.ScannedCount} read item${r.ScannedCount===1 ? '' : 's'} come back for ${ddU(r.ConsumedCapacity.ReadCapacityUnits)}, the same as with no filter.${o.Limit && r.LastEvaluatedKey ? ' With Limit 3 the page stopped early: LastEvaluatedKey says there is more, and the app must ask again to find the rest.' : ''} A filter saves network, never capacity.`,
      view:ddParts(t, {fields:Fs, hide:new Set([...keep, ...dropped.map(it=> ddK(t, it))]), colCls:i=> i===home ? 'cur' : 'dim', out:{title:'result', cap:`${r.Count} of ${r.ScannedCount} read`, gate: F ? 'filter' : 'Query', gateCls:'db-pass', docs:r.Items.map(it=> ({d:it, k:ddK(t, it), fields:Fs, cls:'new'}))}}),
      log:[[cmd, `"Count": ${r.Count}, "ScannedCount": ${r.ScannedCount}${r.LastEvaluatedKey ? `, "LastEvaluatedKey": ${JSON.stringify(r.LastEvaluatedKey)}` : ''}`]], kind: r.Count < r.ScannedCount ? 'stale' : 'ok',
      metrics:[['Read', r.ScannedCount], ['Returned', r.Count], ['Read units', ddU(r.ConsumedCapacity.ReadCapacityUnits)], ['More pages', r.LastEvaluatedKey ? 'yes' : 'no', r.LastEvaluatedKey ? 'warn' : '']]});
    return {steps};
  },
  draw:ddDraw,
};

/* ---------- 6. Scan, pages and cost ---------- */
export function ddBigOrders(n){
  const t = new NqTable({name:'Orders', pk:'customer', sk:'placed'}), r = nqRand(5);
  for(let i=0;i<n;i++){ const c = 'c' + (1 + Math.floor(r()*10)); t.put({customer:c, placed:`2025-${String(1 + i % 12).padStart(2, '0')}-${String(1 + i % 28).padStart(2, '0')}#o${1000 + i}`, lines:'x'.repeat(40*1024)}); }
  t.used = {rcu:0, wcu:0}; return t;
}
NQ_SIMS['ddb-scan'] = {
  title:'Scan reads everything, a page at a time', engine:'ddb',
  controls:[
    {k:'op', type:'seg', label:'Find customer c7\'s orders with', opts:[['scan', 'Scan + filter'], ['query', 'Query on the key']], def:'scan'},
    {k:'n', type:'range', label:'Orders in the table', min:40, max:240, step:20, def:120},
  ],
  run(p){
    const n = +p.n, t = ddBigOrders(n), steps = [];
    const all = [...t.items.values()].sort((a, b)=> (nqFnv(a.customer) - nqFnv(b.customer)) || nqDdbCmp(a.placed, b.placed));
    const cell = (it, st)=> ({k:it.placed.split('#')[1], c:it.customer, st});
    const pages = []; let lek, total = 0, back = 0;
    if(p.op==='scan'){
      do{ const r = t.scan({FilterExpression:'customer = :c', ExpressionAttributeValues:{':c':'c7'}, ExclusiveStartKey:lek}); pages.push(r); lek = r.LastEvaluatedKey; total += r.ConsumedCapacity.ReadCapacityUnits; back += r.Count; }while(lek && pages.length < 50);
    } else { const r = t.query({KeyConditionExpression:'customer = :c', ExpressionAttributeValues:{':c':'c7'}}); pages.push(r); total = r.ConsumedCapacity.ReadCapacityUnits; back = r.Count; }
    const read = new Map(), hit = new Set();
    const view = cur=> ({cells:all.map(it=> cell(it, hit.has(it.placed) ? 'hit' : read.has(it.placed) ? (read.get(it.placed)===cur ? 'look' : 'done') : '')), n, pages:pages.length});
    steps.push({note:`${n} orders of about 40 KB each (they carry their order lines), from 10 customers. Question: all of customer c7's orders.`, view:view(-1), metrics:[['Table size', (n*40/1024).toFixed(1) + ' MB']]});
    const rows = p.op==='scan' ? all : all.filter(it=> it.customer==='c7');
    let at = 0, shown = -1;
    const show = new Set(pages.length <= 6 ? pages.map((_, i)=> i) : [0, 1, pages.length - 1, ...pages.map((pg, i)=> pg.Count ? i : -1).filter(i=> i >= 0)].slice(0, 6));
    pages.forEach((pg, i)=>{
      const got = rows.slice(at, at + pg.ScannedCount); at += pg.ScannedCount;
      got.forEach(it=> read.set(it.placed, i)); pg.Items.forEach(it=> hit.add(it.placed));
      if(p.op==='scan' && !show.has(i)) return;
      const gap = i - shown > 1 ? ` (page${i - shown > 2 ? 's' : ''} ${shown + 2}${i - shown > 2 ? ` to ${i}` : ''} went the same way)` : ''; shown = i;
      steps.push({note: p.op==='query' ? `Query goes straight to c7's partition and reads only c7's ${pg.ScannedCount} orders, in one request.` :
        `${i===0 ? 'Scan reads the table from the start, in storage order. ' : ''}Page ${i + 1}${gap}: ${pg.LastEvaluatedKey ? `it stops at 1 MB, ${pg.ScannedCount} orders, and hands back a LastEvaluatedKey so the app can ask for the next page` : `the last ${pg.ScannedCount} orders, with no LastEvaluatedKey: the Scan is finished`}. The filter keeps ${pg.Count}${pg.Count ? ', all c7\'s' : ''}.`,
        view:view(i), kind: p.op==='query' ? 'ok' : 'stale',
        log:[[p.op==='scan' ? `aws dynamodb scan --table-name Orders --filter-expression "customer = :c"${i ? ' --exclusive-start-key \'…\'' : ''}` : 'aws dynamodb query --table-name Orders --key-condition-expression "customer = :c"', `"Count": ${pg.Count}, "ScannedCount": ${pg.ScannedCount}${pg.LastEvaluatedKey ? ', "LastEvaluatedKey": {…}' : ''}`]],
        metrics:[['Requests so far', i + 1], ['Items read so far', [...read.values()].length], ['Read units so far', ddU(pages.slice(0, i + 1).reduce((s, x)=> s + x.ConsumedCapacity.ReadCapacityUnits, 0))]]});
    });
    steps.push({note: p.op==='scan' ? `Done: ${pages.length} requests read all ${n} orders to return ${back}. Double the table and the Scan doubles, even though c7 has the same orders.` : `Done: 1 request, ${back} orders read, ${back} returned. The table could hold a million orders and this would cost the same.`,
      view:view(-1), kind: p.op==='scan' ? 'stale' : 'ok', metrics:[['Requests', pages.length, p.op==='scan' && pages.length > 1 ? 'warn' : 'ok'], ['Items read', [...read.values()].length, p.op==='scan' ? 'bad' : 'ok'], ['Returned', back], ['Read units', ddU(total), p.op==='scan' ? 'bad' : 'ok']]});
    return {steps};
  },
  draw(v){
    return `<div class="mg-ix dd-scan"><div class="mg-grid"><header><b>Orders</b><small>${v.n} items, 40 KB each, in storage order</small></header><div>${v.cells.map(c=> `<span class="mg-cell dd-c ${c.st}" data-k="${c.k}" title="${c.c}">${c.c}</span>`).join('')}</div></div></div>`;
  },
};

/* ---------- 7. Update expressions and atomic counters ---------- */
NQ_SIMS['ddb-update'] = {
  title:'Change an item in place', engine:'ddb',
  controls:[{k:'mode', type:'seg', label:'Two likes at once', opts:[['rmw', 'Read, add 1 in the app, put back'], ['add', 'UpdateItem ADD likes 1'], ['many', 'One update, many actions']], def:'rmw'}],
  run(p){
    const steps = [], t = new NqTable({name:'Posts', pk:'id'});
    t.put({id:'p1', title:'Spring garden', likes:41, tags:['garden'], draft:true});
    const S = ()=> t.get({id:'p1'}, {ConsistentRead:true}).Item;
    const view = (a, b, cls, fresh)=> ({cols:[{id:'sa', title:'server A', docs: a ? [{d:a, k:'ca', cls:a.cls}] : [], empty:'idle'}, {id:'tb', title:'table Posts', cap:'1 item', docs:[{d:S(), k:'p1', cls:cls || '', fresh}]}, {id:'sb', title:'server B', docs: b ? [{d:b, k:'cb', cls:b.cls}] : [], empty:'idle'}]});
    if(p.mode==='many'){
      steps.push({note:'One post. A single UpdateItem can make several changes at once, all on the server.', view:view()});
      const ex = 'SET likes = likes + :one, tags = list_append(tags, :t), published = if_not_exists(published, :now) REMOVE draft';
      const r = t.update({id:'p1'}, {UpdateExpression:ex, ExpressionAttributeValues:{':one':1, ':t':['herbs'], ':now':'2025-03-30'}, ReturnValues:'ALL_NEW'});
      steps.push({note:'SET adds 1 to likes and appends "herbs" to the tags list, sets published only if it is missing, and REMOVE deletes the draft flag. Attributes not named are left exactly as they were.', view:view(null, null, 'fresh', ['likes', 'tags', 'published']), kind:'ok',
        log:[[`aws dynamodb update-item --table-name Posts --key '{"id":{"S":"p1"}}' \\\n  --update-expression "${ex}" --return-values ALL_NEW`, ddJ(r.Attributes)]], metrics:[['Requests', 1], ['Write units', ddU(r.ConsumedCapacity.WriteCapacityUnits)]]});
      const r2 = t.update({id:'p1'}, {UpdateExpression:'SET published = if_not_exists(published, :now)', ExpressionAttributeValues:{':now':'2025-04-02'}, ReturnValues:'ALL_NEW'});
      steps.push({note:`Run if_not_exists again with a later date: published stays ${r2.Attributes.published}, because it already exists. Handy for "first seen" timestamps that a retry must not move.`, view:view(null, null, 'cur'), log:[['update-item … "SET published = if_not_exists(published, :now)"  (:now = 2025-04-02)', ddJ(r2.Attributes)]]});
      return {steps};
    }
    steps.push({note:'A post with 41 likes. Two readers press Like at the same moment; their requests reach two different app servers.', view:view(), metrics:[['Likes', 41]]});
    if(p.mode==='rmw'){
      const a = S(), b = S();
      steps.push({note:'Each server reads the post: both see likes 41.', view:view({...a, cls:'new'}, {...b, cls:'new'}), log:[['get-item --key \'{"id":{"S":"p1"}}\'  (A and B)', 'likes: 41']]});
      t.put({...a, likes:a.likes + 1});
      steps.push({note:'Server A adds 1 in its own memory and puts the whole item back: likes 42.', view:view({...a, likes:42, cls:'dim'}, b, 'fresh'), log:[['put-item --item \'{ …, "likes": 42 }\'  (A)', '{}']], metrics:[['Likes', S().likes]]});
      t.put({...b, likes:b.likes + 1});
      steps.push({note:'Server B does the same from its copy, which still says 41: it also writes 42. Two likes, but the count went up by one. A lost update.', view:view(null, {...b, likes:42, cls:'fail cur'}, 'fail cur'), kind:'fail', log:[['put-item --item \'{ …, "likes": 42 }\'  (B)', '{}']], metrics:[['Likes', S().likes, 'bad'], ['Likes lost', 1, 'bad']]});
    } else {
      const cmd = 'update-item --key \'{"id":{"S":"p1"}}\' --update-expression "ADD likes :one"';
      const r1 = t.update({id:'p1'}, {UpdateExpression:'ADD likes :one', ExpressionAttributeValues:{':one':1}, ReturnValues:'ALL_NEW'});
      steps.push({note:'Server A sends "add 1 to likes" without reading first. DynamoDB applies it to the stored value: 42.', view:view({id:'p1', ADD:'likes 1', cls:'new'}, null, 'fresh', ['likes']), log:[[cmd + '  (A)', `likes: ${r1.Attributes.likes}`]], metrics:[['Likes', S().likes]]});
      const r2 = t.update({id:'p1'}, {UpdateExpression:'ADD likes :one', ExpressionAttributeValues:{':one':1}, ReturnValues:'ALL_NEW'});
      steps.push({note:'Server B sends the same. Updates to one item are applied one after the other, so it starts from 42: 43. No like is lost, and nobody had to read.', view:view(null, {id:'p1', ADD:'likes 1', cls:'new'}, 'fresh', ['likes']), kind:'ok', log:[[cmd + '  (B)', `likes: ${r2.Attributes.likes}`]], metrics:[['Likes', S().likes, 'ok'], ['Likes lost', 0, 'ok']]});
      steps.push({note:'One catch: ADD is not idempotent. If server B\'s request times out and it retries, the like is counted twice. For counts that must be exact, pair it with a condition or a request token.', view:view(), kind:'info'});
    }
    return {steps};
  },
  draw:ddDraw,
};

/* ---------- 8. Global secondary index ---------- */
NQ_SIMS['ddb-gsi'] = {
  title:'A second way in: a global secondary index', engine:'ddb',
  controls:[
    {k:'ix', type:'seg', label:'Table has', opts:[['none', 'No index'], ['gsi', 'Index on status']], def:'gsi'},
    {k:'proj', type:'seg', label:'Index copies', opts:[['all', 'All attributes'], ['keys', 'Keys only']], def:'all'},
  ],
  run(p){
    const steps = [], gsi = p.ix==='gsi';
    const t = ddOrders(gsi ? {gsi:[{name:'byStatus', pk:'status', sk:'placed', projection: p.proj==='keys' ? 'KEYS_ONLY' : 'ALL'}]} : {});
    const Fs = ['customer', 'placed', 'status', 'total'], keysF = ['customer', 'placed', 'status'];
    const ixCols = (o={})=>{ if(!gsi) return []; const ix = t.index('byStatus'), items = t.indexItems(ix);
      return ['paid', 'pending', 'shipped'].map(s=>{ const its = items.filter(it=> it.status===s && !(o.hide && o.hide.has(ddK(t, it))));
        return {id:'x' + s, title:`byStatus: ${s}`, cap:`${its.length}`, cls:(o.on===s ? 'cur' : 'dd-ix'), empty:its.length ? 'not shown in this step' : 'nothing yet', docs:its.filter(it=> !o.fold || o.on===s || (o.cls && o.cls(it))).map(it=> ({d:it, k:'x' + ddK(t, it), text:ddText(t.projectFor(ix, it), p.proj==='keys' ? keysF : Fs), cls: o.cls ? o.cls(it) : ''}))}; }); };
    /* after the first step only what the step is about is listed; the rest of the table and index show as counts, so
       the picture fits a laptop screen (LR2-VIS-001) */
    const base = (o={})=> ({...ddParts(t, {fields:Fs, colCls:o.colCls, cls:o.cls, only:o.only, out:o.out, extra:ixCols(o.ix || {})}), cls:'dd-flow dd-p3'});
    steps.push({note:`Question: "every pending order", for the packing team. The table is keyed by customer, so the key cannot answer it.${gsi ? ` The table has an index, byStatus, keyed by status and sorted by placed. DynamoDB keeps a second copy of each item there, grouped by status, ${p.proj==='keys' ? 'with only the key attributes' : 'with all attributes'}.` : ''}`, view:gsi ? base({only:()=> false}) : base()});
    if(!gsi){
      const r = t.scan({FilterExpression:'#s = :p', ExpressionAttributeNames:{'#s':'status'}, ExpressionAttributeValues:{':p':'pending'}});
      steps.push({note:`Without an index the only way is a Scan of all ${r.ScannedCount} orders with a filter. ${r.Count} come back. That cost grows with the whole table, and the packing screen refreshes every minute.`, view:base({cls:it=> it.status==='pending' ? 'new' : 'look'}), kind:'stale',
        log:[['aws dynamodb scan --table-name Orders --filter-expression "#s = :p"', `"Count": ${r.Count}, "ScannedCount": ${r.ScannedCount}`]], metrics:[['Items read', r.ScannedCount, 'bad'], ['Returned', r.Count], ['Read units', ddU(r.ConsumedCapacity.ReadCapacityUnits)]]});
      steps.push({note:'Switch "Table has" to "Index on status" in Inputs to see the same question answered by a Query.', view:base()});
      return {steps};
    }
    const r = t.query({IndexName:'byStatus', KeyConditionExpression:'#s = :p', ExpressionAttributeNames:{'#s':'status'}, ExpressionAttributeValues:{':p':'pending'}}), got = new Set(r.Items.map(it=> ddK(t, it)));
    steps.push({note:`Query the index for status = pending: one group, ${r.ScannedCount} items read, ${r.Count} returned${p.proj==='keys' ? ', each with only its keys' : ''}.`,
      view:base({only:()=> false, ix:{on:'pending', hide:got, fold:true}, out:{title:'result', cap:`${r.Count} items`, gate:'Query byStatus', gateCls:'db-pass', docs:r.Items.map(it=> ({d:it, k:'x' + ddK(t, it), fields: p.proj==='keys' ? keysF : Fs, cls:'new'}))}}), kind:'ok',
      log:[['aws dynamodb query --table-name Orders --index-name byStatus --key-condition-expression "#s = :p"', r.Items.map(it=> `${it.customer}  ${it.placed}${it.total!==undefined ? '  ' + it.total : ''}`).join('\n')]], metrics:[['Items read', r.ScannedCount, 'ok'], ['Read units', ddU(r.ConsumedCapacity.ReadCapacityUnits)]]});
    if(p.proj==='keys'){
      let extra = 0; r.Items.forEach(it=> extra += t.get({customer:it.customer, placed:it.placed}).ConsumedCapacity.ReadCapacityUnits);
      steps.push({note:`The packing screen also needs each total, which a keys-only index does not hold. That means ${r.Count} more GetItems on the table (${ddU(extra)}). Project the attributes your query needs into the index; storage is cheaper than extra reads.`, view:base({only:it=> got.has(ddK(t, it)), ix:{hide:got, fold:true}, out:{title:'result', cap:`${r.Count} items`, docs:r.Items.map(it=> ({d:t.get({customer:it.customer, placed:it.placed}).Item, k:'x' + ddK(t, it), fields:Fs, cls:'fresh'}))}}), kind:'stale',
        metrics:[['Extra GetItems', r.Count, 'warn'], ['Extra read units', ddU(extra)]]});
    }
    const w = t.update({customer:'ben', placed:'2025-03-02#o111'}, {UpdateExpression:'SET #s = :s', ExpressionAttributeNames:{'#s':'status'}, ExpressionAttributeValues:{':s':'shipped'}});
    steps.push({note:'Ben\'s order o111 ships: one UpdateItem on the table. DynamoDB moves its copy in the index from paid to shipped by itself, a moment later. You never write the index.', view:base({only:it=> it.placed.endsWith('o111'), cls:it=> it.placed.endsWith('o111') ? 'fresh' : '', ix:{fold:true, cls:it=> it.placed.endsWith('o111') ? 'fresh' : ''}}), kind:'ok',
      log:[['update-item --key \'{"customer":{"S":"ben"},"placed":{"S":"2025-03-02#o111"}}\' --update-expression "SET #s = :s"', '{}']], metrics:[['Write units', ddU(w.ConsumedCapacity.WriteCapacityUnits) + ' + the index copy']],
      deep:'Global secondary indexes are updated asynchronously, so reads from them are eventually consistent: a Query just after the write can still see o111 as paid. ConsistentRead is not allowed on a GSI. Each index write also costs write units.'});
    return {steps};
  },
  draw:ddDraw,
};

/* ---------- 9. Single-table design ---------- */
NQ_SIMS['ddb-single'] = {
  title:'One table, one request', engine:'ddb',
  controls:[
    {k:'design', type:'seg', label:'Design', opts:[['multi', 'Customers + Orders tables'], ['single', 'One table, PK and SK']], def:'single'},
    {k:'q', type:'seg', label:'Customer page needs', opts:[['all', 'Profile and orders'], ['orders', 'Orders only']], def:'all'},
  ],
  run(p){
    const steps = [], single = p.design==='single';
    const profiles = {ana:{name:'Ana Silva', city:'Pune'}, cy:{name:'Cy Okafor', city:'Lagos'}, ben:{name:'Ben Wu', city:'Oslo'}};
    const pick = DD_ORDERS.filter(o=> profiles[o.customer]);
    if(single){
      const t = new NqTable({name:'Shop', pk:'PK', sk:'SK'});
      Object.entries(profiles).forEach(([c, x])=> t.put({PK:'CUST#' + c, SK:'PROFILE', ...x}));
      pick.forEach(o=> t.put({PK:'CUST#' + o.customer, SK:'ORDER#' + o.placed, total:o.total}));
      const F = ['PK', 'SK', 'name', 'total'];
      steps.push({note:'One table, Shop, with generic key names PK and SK. A customer\'s profile and all their orders share PK = CUST#name, so they sit together, sorted: ORDER# items, then PROFILE.', view:ddParts(t, {fields:F}),
        deep:'This group of items with the same partition key is called an item collection. Naming the keys PK and SK lets many kinds of item share one table.'});
      const kc = p.q==='all' ? 'PK = :pk' : 'PK = :pk AND begins_with(SK, :o)';
      const r = t.query({KeyConditionExpression:kc, ExpressionAttributeValues:{':pk':'CUST#cy', ...(p.q==='orders' ? {':o':'ORDER#'} : {})}}), got = new Set(r.Items.map(it=> ddK(t, it)));
      steps.push({note:`The customer page for cy: one Query on PK = CUST#cy${p.q==='orders' ? ' with begins_with(SK, "ORDER#")' : ''} returns ${p.q==='all' ? 'the profile and all 5 orders' : 'just the 5 orders'} in a single round trip, already sorted by date.`,
        view:ddParts(t, {fields:F, hide:got, out:{title:'one Query', cap:`${r.Count} items`, gate:'PK = CUST#cy', gateCls:'db-pass', docs:r.Items.map(it=> ({d:it, k:ddK(t, it), fields:F, cls:'new'}))}}), kind:'ok',
        log:[[`aws dynamodb query --table-name Shop --key-condition-expression "${kc}"`, r.Items.map(it=> `${it.SK}${it.name ? '  ' + it.name : '  ' + it.total}`).join('\n')]], metrics:[['Requests', 1, 'ok'], ['Items read', r.ScannedCount], ['Read units', ddU(r.ConsumedCapacity.ReadCapacityUnits)]]});
      steps.push({note:'Design the keys from the screens you must serve. The cost: the table is harder to read by eye, and a new question may need a new index or a reshaped key.', view:ddParts(t, {fields:F})});
      return {steps};
    }
    const C = new NqTable({name:'Customers', pk:'customer'}), O = new NqTable({name:'Orders', pk:'customer', sk:'placed'});
    Object.entries(profiles).forEach(([c, x])=> C.put({customer:c, ...x})); pick.forEach(o=> O.put({customer:o.customer, placed:o.placed, total:o.total}));
    const col = (t, id, title, F, o={})=> ({id, title, cap:`${t.items.size} items`, cls:o.cls, docs:[...t.items.values()].filter(it=> !(o.hide && o.hide.has(ddK(t, it)))).sort((a, b)=> nqDdbCmp(a.customer, b.customer) || (t.sk ? nqDdbCmp(a[t.sk], b[t.sk]) : 0)).map(it=> ({d:it, k:t.name + ddK(t, it), text:ddText(it, F)}))});
    const v = (o={})=> ({cols:[col(C, 'tc', 'table Customers', ['customer', 'name'], o.c || {}), col(O, 'to', 'table Orders', ['customer', 'placed', 'total'], o.o || {}), ...(o.out ? [o.out] : [])], cls:'dd-flow'});
    steps.push({note:'Two tables, as you would in SQL: Customers keyed by customer, Orders keyed by customer and placed. DynamoDB has no joins.', view:v()});
    const out = [];
    let rq = 0, units = 0;
    if(p.q==='all'){ const g = C.get({customer:'cy'}); rq++; units += g.ConsumedCapacity.ReadCapacityUnits; out.push({d:g.Item, k:'Customers' + ddK(C, g.Item), text:ddText(g.Item, ['customer', 'name']), cls:'new'}); }
    const q = O.query({KeyConditionExpression:'customer = :c', ExpressionAttributeValues:{':c':'cy'}}); rq++; units += q.ConsumedCapacity.ReadCapacityUnits;
    q.Items.forEach(it=> out.push({d:it, k:'Orders' + ddK(O, it), text:ddText(it, ['customer', 'placed', 'total']), cls:'new'}));
    const hideC = new Set(p.q==='all' ? [ddK(C, {customer:'cy'})] : []), hideO = new Set(q.Items.map(it=> ddK(O, it)));
    steps.push({note: p.q==='all' ? 'The customer page for cy needs a GetItem on Customers and a Query on Orders: two round trips, and your code stitches them together.' : 'Orders only: one Query on Orders. With one kind of item per question, separate tables work fine.',
      view:v({c:{hide:hideC}, o:{hide:hideO}, out:{id:'out', cls:'dd-out', title:`${rq} request${rq > 1 ? 's' : ''}`, cap:`${out.length} items`, gate:'your code', gateCls:'db-pass', docs:out}}), kind: rq > 1 ? 'stale' : 'ok',
      log:[...(p.q==='all' ? [['aws dynamodb get-item --table-name Customers --key \'{"customer":{"S":"cy"}}\'', 'Cy Okafor']] : []), ['aws dynamodb query --table-name Orders --key-condition-expression "customer = :c"', `${q.Count} orders`]], metrics:[['Requests', rq, rq > 1 ? 'warn' : 'ok'], ['Read units', ddU(units)]]});
    steps.push({note: p.q==='all' ? 'Each extra round trip adds latency. Switch Design to "One table" in Inputs to fetch both in one request.' : 'Ask for "Profile and orders" in Inputs to see where separate tables cost an extra request.', view:v()});
    return {steps};
  },
  draw:ddDraw,
};

/* ---------- 10. Transactions ---------- */
NQ_SIMS['ddb-transact'] = {
  title:'All or nothing: TransactWriteItems', engine:'ddb',
  controls:[
    {k:'qty', type:'range', label:'Customer orders (stock is 5)', min:1, max:8, step:1, def:7},
    {k:'mode', type:'seg', label:'Write with', opts:[['separate', 'Two separate writes'], ['tx', 'One transaction']], def:'tx'},
  ],
  run(p){
    const steps = [], qty = +p.qty, t = new NqTable({name:'Shop', pk:'PK', sk:'SK'});
    t.put({PK:'PRODUCT#mint', SK:'STOCK', stock:5}); t.used = {rcu:0, wcu:0};
    const order = {PK:'CUST#cy', SK:'ORDER#o117', sku:'mint', qty};
    const view = (cls={})=> ({cols:[{id:'pr', title:'stock item', docs:[{d:t.get({PK:'PRODUCT#mint', SK:'STOCK'}, {ConsistentRead:true}).Item, k:'stock', fields:['SK', 'stock'], cls:cls.s || ''}]},
      {id:'or', title:'order items', docs: t.items.has(t.key(order)) ? [{d:t.items.get(t.key(order)), k:'order', fields:['SK', 'qty'], cls:cls.o || ''}] : (cls.ghost ? [{d:order, k:'order', fields:['SK', 'qty'], cls:'fail cur'}] : []), empty:'no order'}], cls:'dd-flow'});
    const dec = {Key:{PK:'PRODUCT#mint', SK:'STOCK'}, UpdateExpression:'SET stock = stock - :q', ConditionExpression:'stock >= :q', ExpressionAttributeValues:{':q':qty}};
    steps.push({note:`Placing an order means two writes: take ${qty} from mint's stock (only if at least ${qty} are left) and create the order. Both must happen, or neither.`, view:view()});
    if(p.mode==='separate'){
      const w1 = t.put(order).ConsumedCapacity.WriteCapacityUnits;
      steps.push({note:'Write 1: the order is created.', view:view({o:'fresh'}), log:[['put-item --item \'{"PK":"CUST#cy","SK":"ORDER#o117",…}\'', '{}']], metrics:[['Write units', w1]]});
      const r = ddTry(()=> t.update(dec.Key, dec));
      steps.push({note: r.err ? `Write 2: take ${qty} from stock. Only 5 are left, so the condition fails. But the order already exists: the customer was promised ${qty} mints the shop does not have. Your code must now notice and delete the order by hand.` : `Write 2: take ${qty} from stock. It works this time, but if the app had crashed between the two writes, the order would exist with the stock never taken.`,
        view:view({s: r.err ? 'fail cur' : 'fresh', o: r.err ? 'fail cur' : ''}), kind: r.err ? 'fail' : 'stale',
        log:[[`update-item --key '{"PK":"PRODUCT#mint","SK":"STOCK"}' --update-expression "SET stock = stock - :q" --condition-expression "stock >= :q"`, r.err ? 'ConditionalCheckFailedException' : '{}', r.err ? 'bad' : '']], metrics:[['Order exists', 'yes', r.err ? 'bad' : ''], ['Stock', t.get({PK:'PRODUCT#mint', SK:'STOCK'}).Item.stock]]});
      steps.push({note:'Two separate writes can leave the data half done. Switch to "One transaction" in Inputs.', view:view()});
      return {steps};
    }
    const tx = [{Update:dec}, {Put:{Item:order, ConditionExpression:'attribute_not_exists(PK)'}}];
    const r = ddTry(()=> t.transactWrite(tx));
    const cmd = 'aws dynamodb transact-write-items --transact-items \'[{"Update": {stock - :q, if stock >= :q}}, {"Put": {order o117, if new}}]\'';
    if(r.err){
      steps.push({note:`One request, two actions. DynamoDB checks every condition first. The stock check fails (5 is less than ${qty}), so the whole transaction is cancelled: no stock taken, no order created. Nothing to clean up.`, view:view({s:'fail cur', ghost:true}), kind:'fail',
        log:[[cmd, `TransactionCanceledException: cancellation reasons [${r.err.reasons.join(', ')}]`, 'bad']], metrics:[['Order exists', 'no', 'ok'], ['Stock', 5, 'ok']]});
    } else {
      steps.push({note:`One request, two actions. Both conditions hold, so both writes happen together: stock ${5 - qty}, order o117 created. Nobody can ever see one without the other.`, view:view({s:'fresh', o:'fresh'}), kind:'ok',
        log:[[cmd, '{}']], metrics:[['Stock', 5 - qty], ['Write units', ddU(r.r.ConsumedCapacity.WriteCapacityUnits) + ' (twice a normal write)', 'warn']]});
    }
    steps.push({note:'A transaction holds up to 100 actions across tables, costs two units for each unit a plain write would, and is cancelled if another request changes one of its items at the same time. Use it where half done is wrong, not for every write.', view:view()});
    return {steps};
  },
  draw:ddDraw,
};

/* ---------- 11. Time to live ---------- */
NQ_SIMS['ddb-ttl'] = {
  title:'Items that expire', engine:'ddb',
  controls:[
    {k:'now', type:'range', label:'Clock (minutes past noon)', min:0, max:60, step:5, def:30},
    {k:'filter', type:'seg', label:'Reads', opts:[['off', 'Read as stored'], ['on', 'Filter out expired']], def:'off'},
  ],
  run(p){
    const steps = [], now = +p.now, base = 1767268800; /* 12:00 on a fixed day, in Unix seconds */
    const t = new NqTable({name:'Sessions', pk:'sid', ttl:'expiresAt', stream:true});
    [['s1', 10], ['s2', 25], ['s3', 40], ['s4', 55], ['s5', 20]].forEach(([sid, m])=> t.put({sid, user:'u' + sid.slice(1), expiresAt:base + m*60, at:`12:${String(m).padStart(2, '0')}`}));
    t.used = {rcu:0, wcu:0};
    const F = ['sid', 'at'], nowS = base + now*60, clock = `${12 + Math.floor(now/60)}:${String(now % 60).padStart(2, '0')}`;
    const view = (cls, extra={})=> ({...ddParts(t, {P:2, fields:F, cls, ...extra}), clock:extra.clock});
    steps.push({note:'Login sessions. Each has expiresAt, a Unix time in seconds, and TTL is switched on for that attribute. The "at" column shows the same time as a clock.', view:view(), log:[['aws dynamodb update-time-to-live --table-name Sessions --time-to-live-specification "Enabled=true, AttributeName=expiresAt"', '"TimeToLiveStatus": "ENABLING"']]});
    const dead = it=> it.expiresAt <= nowS, n = [...t.items.values()].filter(dead).length;
    steps.push({note:`The clock reaches ${clock}. ${n} session${n===1 ? ' has' : 's have'} expired. Expired does not mean gone: they are still stored, and DynamoDB will delete them later in the background.`, view:view(it=> dead(it) ? 'dim' : ''), kind: n ? 'stale' : 'info', metrics:[['Expired, still stored', n]]});
    const o = p.filter==='on' ? {FilterExpression:'expiresAt > :now', ExpressionAttributeValues:{':now':nowS}} : {};
    const r = t.scan(o), back = new Set(r.Items.map(it=> ddK(t, it)));
    steps.push({note: p.filter==='on' ? `A read with the filter expiresAt > now returns only the ${r.Count} live session${r.Count===1 ? '' : 's'}. Always filter like this when an expired item must not be used.` : `A read before the sweep returns all ${r.Count} sessions, expired ones included. A user could still log in with an expired session.`,
      view:view(it=> back.has(ddK(t, it)) ? (dead(it) ? 'fail cur' : 'look') : 'dim'), kind: p.filter==='on' || !n ? 'ok' : 'fail',
      log:[[`aws dynamodb scan --table-name Sessions${p.filter==='on' ? ' --filter-expression "expiresAt > :now"' : ''}`, r.Items.map(it=> `${it.sid}  expires ${it.at}`).join('\n')]], metrics:[['Returned', r.Count], ['Expired among them', r.Items.filter(dead).length, r.Items.some(dead) ? 'bad' : 'ok']]});
    const gone = t.ttlSweep(nowS);
    steps.push({note:`Later, the TTL sweep deletes the expired sessions: ${gone.map(x=> x.sid).join(', ') || 'none yet'}. These deletes cost no write units. Each one appears in the table's stream as a REMOVE made by the service dynamodb.amazonaws.com, so your code can tell them apart from your own deletes.`,
      view:view(), kind:'ok', log:gone.length ? [['(stream record)', gone.map(x=> `REMOVE ${x.sid}  userIdentity: dynamodb.amazonaws.com`).join('\n')]] : undefined, metrics:[['Deleted by TTL', gone.length], ['Write units', 0, 'ok']],
      deep:'AWS documents that expired items are typically deleted within a few days of expiring, not at the exact second. This model runs the sweep as one step.'});
    return {steps};
  },
  draw:ddDraw,
};

/* ---------- 12. Streams ---------- */
NQ_SIMS['ddb-streams'] = {
  title:'Every change, as a stream of records', engine:'ddb',
  controls:[{k:'view', type:'seg', label:'Stream view', opts:[['new', 'NEW_IMAGE'], ['both', 'NEW_AND_OLD_IMAGES']], def:'new'}],
  run(p){
    const steps = [], both = p.view==='both', t = new NqTable({name:'Orders', pk:'customer', sk:'placed', stream:true});
    let revenue = 0, wrong = false;
    const recs = [];
    const consume = rec=>{
      const img = rec.NewImage, old = both ? rec.OldImage : undefined;
      if(rec.eventName==='INSERT') revenue += img.total;
      else if(rec.eventName==='MODIFY'){ if(old) revenue += img.total - old.total; else wrong = true; }
      else if(rec.eventName==='REMOVE'){ if(old) revenue -= old.total; else wrong = true; }
      recs.push({seq:rec.seq, ev:rec.eventName, key:rec.Keys.placed.split('#')[1], img: img ? img.total : null, old: old ? old.total : null});
    };
    const sp = (x, k)=> `<span class="dd-v${k ? ' k' : ''}">${nqEsc(x)}</span>`;
    const view = cls=> ({cols:[{id:'tb', title:'table Orders', cap:`${t.items.size} item${t.items.size===1 ? '' : 's'}`, docs:[...t.items.values()].map(it=> ({d:it, k:ddK(t, it), text:sp(it.placed.split('#')[1], 1) + sp('total ' + it.total), cls:cls && cls(it) || ''})), empty:'empty'},
      {id:'st', title:'stream', cap:'kept 24 hours', gate:'change', gateCls:'db-pass', docs:recs.map(r=> ({d:r, k:'r' + r.seq, text:sp('#' + r.seq, 1) + sp(r.ev) + sp(r.key) + (r.img!==null ? sp('new ' + r.img) : '') + (both && r.old!==null ? sp('old ' + r.old) : ''), cls: r.seq===recs.length ? 'fresh' : ''})), empty:'no records'},
      {id:'cs', title:'consumer', gate:'reads', docs:[{d:{}, k:'rev', text:sp('revenue', 1) + sp(revenue) + (wrong ? sp('wrong') : ''), cls: wrong ? 'fail cur' : ''}]}], cls:'dd-flow dd-row'});
    steps.push({note:`Streams are switched on for Orders with view type ${both ? 'NEW_AND_OLD_IMAGES' : 'NEW_IMAGE'}. A consumer, your own function, reads each record and keeps a running revenue total in another place.`, view:view(),
      log:[[`aws dynamodb update-table --table-name Orders --stream-specification StreamEnabled=true,StreamViewType=${both ? 'NEW_AND_OLD_IMAGES' : 'NEW_IMAGE'}`, '"StreamArn": "…/stream/…"']]});
    const run = (f, note, cmd)=>{ const before = t.stream.length; f(); t.stream.slice(before).forEach(consume); const last = recs[recs.length - 1];
      steps.push({note:note(last), view:view(it=> it.placed.split('#')[1]===last.key ? 'fresh' : ''), kind: wrong ? 'fail' : 'ok', log:[[cmd, `${last.ev}  ${last.key}${last.img!==null ? '  NewImage.total=' + last.img : ''}${both && last.old!==null ? '  OldImage.total=' + last.old : ''}`]], metrics:[['Revenue in the consumer', revenue, wrong ? 'bad' : ''], ['True revenue', [...t.items.values()].reduce((s, x)=> s + x.total, 0)]]}); };
    run(()=> t.put({customer:'cy', placed:'2025-03-30#o116', total:90}), ()=> 'An order is created: the stream gets an INSERT record holding the new item. The consumer adds 90.', 'put-item o116, total 90');
    run(()=> t.put({customer:'ana', placed:'2025-03-31#o117', total:40}), ()=> 'Another order: INSERT, add 40. Records for one item always arrive in the order the writes happened.', 'put-item o117, total 40');
    run(()=> t.update({customer:'cy', placed:'2025-03-30#o116'}, {UpdateExpression:'SET #t = :t', ExpressionAttributeNames:{'#t':'total'}, ExpressionAttributeValues:{':t':70}}),
      ()=> both ? 'A discount changes o116 from 90 to 70: a MODIFY record with both images, so the consumer adds the difference, minus 20.' : 'A discount changes o116 from 90 to 70: a MODIFY record with only the new image. The consumer sees 70 but cannot know what it was before, so its total is now wrong.', 'update-item o116 SET total = 70');
    run(()=> t.delete({customer:'ana', placed:'2025-03-31#o117'}), ()=> both ? 'o117 is cancelled: a REMOVE record with the old image, so the consumer subtracts 40. Its revenue matches the table.' : 'o117 is cancelled: a REMOVE record has no new image, and this view type sends no old one. The consumer cannot subtract what it never sees.', 'delete-item o117');
    steps.push({note: both ? 'Choose the view type for what your consumer must compute. Old and new images cost nothing extra in writes, only in record size.' : 'NEW_IMAGE is enough for copying items elsewhere, but not for anything that needs the change itself. Switch to NEW_AND_OLD_IMAGES in Inputs.', view:view()});
    return {steps};
  },
  draw:ddDraw,
};

/* ---------- 13. Hot partitions and write sharding ---------- */
NQ_SIMS['ddb-hot'] = {
  title:'One busy key, one busy partition', engine:'ddb',
  controls:[
    {k:'rate', type:'range', label:'Votes per second', min:200, max:4000, step:200, def:2400},
    {k:'key', type:'seg', label:'Partition key', opts:[['day', 'The day'], ['shard', 'The day + #0 to #9']], def:'day'},
  ],
  run(p){
    const steps = [], rate = +p.rate, P = 4, LIM = 1000, t = new NqTable({name:'Votes', pk:'pk', sk:'sk'});
    const keys = p.key==='day' ? ['2025-03-30'] : Array.from({length:10}, (_, i)=> '2025-03-30#' + i);
    const load = Array(P).fill(0), keyOf = Array(P).fill(0).map(()=> []);
    keys.forEach(k=>{ const i = t.partitionOf(k, P); load[i] += rate / keys.length; keyOf[i].push(k); });
    const thr = load.reduce((s, l)=> s + Math.max(0, l - LIM), 0);
    const view = (on)=> ({parts:load.map((l, i)=> ({i, load: on ? l : 0, keys:keyOf[i], hot: on && l > LIM})), lim:LIM});
    steps.push({note:`A live poll: ${nqFmt(rate)} votes a second, each written as an item. The table has ${P} partitions. AWS documents that one partition takes at most ${nqFmt(LIM)} write units a second.`, view:view(false),
      deep:'Which partition a key lands on is this model\'s FNV-1a hash. DynamoDB also splits busy partitions and shares spare capacity (adaptive capacity), but every write to one partition key value still lands on one partition, so one key can never take more than that limit.'});
    steps.push({note: p.key==='day' ? `Every vote has the same partition key, the day. So every write goes to partition ${t.partitionOf(keys[0], P) + 1}, and the other three sit idle.` : `Each vote adds a random suffix #0 to #9 to the day, so the writes spread over 10 keys, which hash onto all ${P} partitions.`, view:view(true), kind: thr ? 'fail' : 'ok',
      metrics:load.map((l, i)=> [`Partition ${i + 1}`, `${nqFmt(Math.round(l))}/s`, l > LIM ? 'bad' : l ? 'ok' : ''])});
    steps.push({note: thr ? `${nqFmt(Math.round(thr))} writes a second are over a partition's limit and are throttled: the app gets ProvisionedThroughputExceededException and must retry${p.key==='shard' ? '. Even 10 suffixes are not enough at this rate, because the hash puts 3 of them on one partition' : ''}.` : `No partition is over its limit, so nothing is throttled.`, view:view(true), kind: thr ? 'fail' : 'ok',
      metrics:[['Throttled per second', nqFmt(Math.round(thr)), thr ? 'bad' : 'ok'], ['Busiest partition', `${nqFmt(Math.round(Math.max(...load)))}/s`, Math.max(...load) > LIM ? 'bad' : 'ok']]});
    steps.push({note: p.key==='day' ? 'Spread the writes: switch the key to "The day + #0 to #9" in Inputs.' : 'The price of write sharding: to count today\'s votes you now Query 10 keys and add them up. Pick the number of suffixes from the write rate you need.', view:view(true),
      metrics: p.key==='shard' ? [['Queries to read the day', 10, 'warn']] : [['Queries to read the day', 1]]});
    return {steps};
  },
  draw(v){
    return `<div class="mg-shards dd-hot">${v.parts.map(x=> `<section class="mg-shard${x.hot ? ' hot' : x.load ? ' asked' : ''}" data-node="p${x.i}"><header><b>partition ${x.i + 1}</b><small>${nqFmt(Math.round(x.load))}/s</small></header>
      <div>${x.keys.map(k=> `<span class="mg-dot${x.load ? ' new' : ''}" data-k="k${k}">${nqEsc(k.includes('#') ? '#' + k.split('#')[1] : k)}</span>`).join('') || '<i class="mg-none">no keys</i>'}</div>
      <footer><span class="dd-bar"><em class="${x.hot ? 'bad' : ''}" style="width:${Math.min(100, 100*x.load/(2*v.lim)).toFixed(1)}%"></em><b style="left:50%"></b></span>limit ${nqFmt(v.lim)}/s</footer></section>`).join('')}</div>`;
  },
};
