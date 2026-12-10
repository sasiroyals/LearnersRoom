/* helper for check_dynamo.py: runs an operation list through the DynamoDB model and prints the results as JSON */
const {NqTable, NqDdbError} = require('../lib/esm.cjs').load(['40-nosql-2-dynamo.js']);
const {schema, ops} = JSON.parse(require('fs').readFileSync(0, 'utf8'));
const t = new NqTable(schema);
const out = ops.map(o=>{
  try{
    if(o.op==='put') return {ok: !!t.put(o.item, o.args || {})};
    if(o.op==='update') return {ok:true, attrs: t.update(o.key, o.args).Attributes};
    if(o.op==='delete') return {ok: !!t.delete(o.key, o.args || {})};
    if(o.op==='get') return {item: t.get(o.key, o.args || {}).Item || null};
    if(o.op==='query' || o.op==='scan'){ const r = t[o.op](o.args); return {items: r.Items, count: r.Count, scanned: r.ScannedCount, lek: r.LastEvaluatedKey || null}; }
    if(o.op==='tx'){ t.transactWrite(o.actions); return {ok:true}; }
  }catch(e){ if(e instanceof NqDdbError) return {err: e.code}; throw e; }
});
process.stdout.write(JSON.stringify(out));
