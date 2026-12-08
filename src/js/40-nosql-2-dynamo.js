/* 40-nosql-2-dynamo.js: a model of a DynamoDB table for the NoSQL module's DynamoDB lessons, playground and problems.

   It is an educational model written for Learners Room, not DynamoDB. What it follows from AWS's documentation:
   key schema, Query (key conditions on the partition key and the sort key), Scan, FilterExpression applied after
   the read, condition, update and projection expressions, global and local secondary indexes, TransactWriteItems
   (all or nothing), item size rules, and read and write capacity units (a strongly consistent read is one unit per
   4 KB, an eventually consistent read half that, a write one unit per 1 KB, a transaction twice). Query and Scan
   results and counts are checked against moto, an open-source AWS emulator, in tests/nosql/check_dynamo.py.

   What is a model, and labelled so wherever it is shown: how items land on partitions. DynamoDB's internal hash
   function is not public; this model hashes the partition key with FNV-1a. The per-partition limits used for hot
   partitions (3,000 read units and 1,000 write units a second) are AWS's documented limits. */

class NqDdbError extends Error{ constructor(code, msg){ super(code + ': ' + msg); this.code = code; } }

/* ---------- item size (AWS's published rules) ---------- */
const nqBytes = s => typeof TextEncoder!=='undefined' ? new TextEncoder().encode(String(s)).length : Buffer.byteLength(String(s));
function nqDdbNumSize(n){ const d = String(Math.abs(n)).replace('.', '').replace(/^0+/, '').replace(/e.*$/, ''); return Math.ceil((d.length || 1) / 2) + 1; }
function nqDdbValSize(v){
  if(v===null || typeof v==='boolean') return 1;
  if(typeof v==='number') return nqDdbNumSize(v);
  if(typeof v==='string') return nqBytes(v);
  if(v instanceof Set){ let n = 0; v.forEach(x=> n += typeof x==='number' ? nqDdbNumSize(x) : nqBytes(x)); return n; }
  if(Array.isArray(v)) return 3 + v.reduce((s, x)=> s + 1 + nqDdbValSize(x), 0);
  if(typeof v==='object') return 3 + Object.entries(v).reduce((s, [k, x])=> s + 1 + nqBytes(k) + nqDdbValSize(x), 0);
  return 0;
}
function nqDdbSize(item){ return Object.entries(item).reduce((s, [k, v])=> s + nqBytes(k) + nqDdbValSize(v), 0); }

/* ---------- the FNV-1a hash this model uses to place partition keys ---------- */
function nqFnv(s){ let h = 0x811c9dc5; for(const b of (typeof TextEncoder!=='undefined' ? new TextEncoder().encode(String(s)) : Buffer.from(String(s)))){ h ^= b; h = Math.imul(h, 0x01000193) >>> 0; } return h >>> 0; }

/* DynamoDB's reserved words (from AWS's "Reserved words in DynamoDB" documentation page): an attribute with one of these
   names must be written through an expression attribute name such as #s. */
const NQ_DDB_RESERVED = new Set('ABORT ABSOLUTE ACTION ADD AFTER AGENT AGGREGATE ALL ALLOCATE ALTER ANALYZE AND ANY ARCHIVE ARE ARRAY AS ASC ASCII ASENSITIVE ASSERTION ASYMMETRIC AT ATOMIC ATTACH ATTRIBUTE AUTH AUTHORIZATION AUTHORIZE AUTO AVG BACK BACKUP BASE BATCH BEFORE BEGIN BETWEEN BIGINT BINARY BIT BLOB BLOCK BOOLEAN BOTH BREADTH BUCKET BULK BY BYTE CALL CALLED CALLING CAPACITY CASCADE CASCADED CASE CAST CATALOG CHAR CHARACTER CHECK CLASS CLOB CLOSE CLUSTER CLUSTERED CLUSTERING CLUSTERS COALESCE COLLATE COLLATION COLLECTION COLUMN COLUMNS COMBINE COMMENT COMMIT COMPACT COMPILE COMPRESS CONDITION CONFLICT CONNECT CONNECTION CONSISTENCY CONSISTENT CONSTRAINT CONSTRAINTS CONSTRUCTOR CONSUMED CONTINUE CONVERT COPY CORRESPONDING COUNT COUNTER CREATE CROSS CUBE CURRENT CURSOR CYCLE DATA DATABASE DATE DATETIME DAY DEALLOCATE DEC DECIMAL DECLARE DEFAULT DEFERRABLE DEFERRED DEFINE DEFINED DEFINITION DELETE DELIMITED DEPTH DEREF DESC DESCRIBE DESCRIPTOR DETACH DETERMINISTIC DIAGNOSTICS DIRECTORIES DISABLE DISCONNECT DISTINCT DISTRIBUTE DO DOMAIN DOUBLE DROP DUMP DURATION DYNAMIC EACH ELEMENT ELSE ELSEIF EMPTY ENABLE END EQUAL EQUALS ERROR ESCAPE ESCAPED EVAL EVALUATE EXCEEDED EXCEPT EXCEPTION EXCEPTIONS EXCLUSIVE EXEC EXECUTE EXISTS EXIT EXPLAIN EXPLODE EXPORT EXPRESSION EXTENDED EXTERNAL EXTRACT FAIL FALSE FAMILY FETCH FIELDS FILE FILTER FILTERING FINAL FINISH FIRST FIXED FLATTERN FLOAT FOR FORCE FOREIGN FORMAT FORWARD FOUND FREE FROM FULL FUNCTION FUNCTIONS GENERAL GENERATE GET GLOB GLOBAL GO GOTO GRANT GREATER GROUP GROUPING HANDLER HASH HAVE HAVING HEAP HIDDEN HOLD HOUR IDENTIFIED IDENTITY IF IGNORE IMMEDIATE IMPORT IN INCLUDING INCLUSIVE INCREMENT INCREMENTAL INDEX INDEXED INDEXES INDICATOR INFINITE INITIALLY INLINE INNER INNTER INOUT INPUT INSENSITIVE INSERT INSTEAD INT INTEGER INTERSECT INTERVAL INTO INVALIDATE IS ISOLATION ITEM ITEMS ITERATE JOIN KEY KEYS LAG LANGUAGE LARGE LAST LATERAL LEAD LEADING LEAVE LEFT LENGTH LESS LEVEL LIKE LIMIT LIMITED LINES LIST LOAD LOCAL LOCALTIME LOCALTIMESTAMP LOCATION LOCATOR LOCK LOCKS LOG LOGED LONG LOOP LOWER MAP MATCH MATERIALIZED MAX MAXLEN MEMBER MERGE METHOD METRICS MIN MINUS MINUTE MISSING MOD MODE MODIFIES MODIFY MODULE MONTH MULTI MULTISET NAME NAMES NATIONAL NATURAL NCHAR NCLOB NEW NEXT NO NONE NOT NULL NULLIF NUMBER NUMERIC OBJECT OF OFFLINE OFFSET OLD ON ONLINE ONLY OPAQUE OPEN OPERATOR OPTION OR ORDER ORDINALITY OTHER OTHERS OUT OUTER OUTPUT OVER OVERLAPS OVERRIDE OWNER PAD PARALLEL PARAMETER PARAMETERS PARTIAL PARTITION PARTITIONED PARTITIONS PATH PERCENT PERCENTILE PERMISSION PERMISSIONS PIPE PIPELINED PLAN POOL POSITION PRECISION PREPARE PRESERVE PRIMARY PRIOR PRIVATE PRIVILEGES PROCEDURE PROCESSED PROJECT PROJECTION PROPERTY PROVISIONING PUBLIC PUT QUERY QUIT QUORUM RAISE RANDOM RANGE RANK RAW READ READS REAL REBUILD RECORD RECURSIVE REDUCE REF REFERENCE REFERENCES REFERENCING REGEXP REGION REINDEX RELATIVE RELEASE REMAINDER RENAME REPEAT REPLACE REQUEST RESET RESIGNAL RESOURCE RESPONSE RESTORE RESTRICT RESULT RETURN RETURNING RETURNS REVERSE REVOKE RIGHT ROLE ROLES ROLLBACK ROLLUP ROUTINE ROW ROWS RULE RULES SAMPLE SATISFIES SAVE SAVEPOINT SCAN SCHEMA SCOPE SCROLL SEARCH SECOND SECTION SEGMENT SEGMENTS SELECT SELF SEMI SENSITIVE SEPARATE SEQUENCE SERIALIZABLE SESSION SET SETS SHARD SHARE SHARED SHORT SHOW SIGNAL SIMILAR SIZE SKEWED SMALLINT SNAPSHOT SOME SOURCE SPACE SPACES SPARSE SPECIFIC SPECIFICTYPE SPLIT SQL SQLCODE SQLERROR SQLEXCEPTION SQLSTATE SQLWARNING START STATE STATIC STATUS STORAGE STORE STORED STREAM STRING STRUCT STYLE SUB SUBMULTISET SUBPARTITION SUBSTRING SUBTYPE SUM SUPER SYMMETRIC SYNONYM SYSTEM TABLE TABLESAMPLE TEMP TEMPORARY TERMINATED TEXT THAN THEN THROUGHPUT TIME TIMESTAMP TIMEZONE TINYINT TO TOKEN TOTAL TOUCH TRAILING TRANSACTION TRANSFORM TRANSLATE TRANSLATION TREAT TRIGGER TRIM TRUE TRUNCATE TTL TUPLE TYPE UNDER UNDO UNION UNIQUE UNIT UNKNOWN UNLOGGED UNNEST UNPROCESSED UNSIGNED UNTIL UPDATE UPPER URL USAGE USE USER USERS USING UUID VACUUM VALUE VALUED VALUES VARCHAR VARIABLE VARIANCE VARINT VARYING VIEW VIEWS VIRTUAL VOID WAIT WHEN WHENEVER WHERE WHILE WINDOW WITH WITHIN WITHOUT WORK WRAPPED WRITE YEAR ZONE'.split(' '));

/* ---------- expressions: condition, filter, key condition, update, projection ---------- */
function nqDdbLex(src){
  const t = []; let i = 0; const s = String(src);
  while(i < s.length){
    const c = s[i];
    if(/\s/.test(c)){ i++; continue; }
    let m = s.slice(i).match(/^(<>|<=|>=|=|<|>|\(|\)|,|\.|\[|\]|\+|-)/);
    if(m){ t.push({k:'op', v:m[1]}); i += m[1].length; continue; }
    m = s.slice(i).match(/^[#:]?[A-Za-z_][\w]*/);
    if(m){ const w = m[0]; i += w.length; const up = w.toUpperCase();
      if(w[0]===':') t.push({k:'val', v:w}); else if(w[0]==='#') t.push({k:'name', v:w});
      else if(['AND', 'OR', 'NOT', 'BETWEEN', 'IN', 'SET', 'REMOVE', 'ADD', 'DELETE'].includes(up)) t.push({k:'kw', v:up});
      else t.push({k:'id', v:w}); continue; }
    m = s.slice(i).match(/^\d+/);
    if(m){ t.push({k:'num', v:+m[0]}); i += m[0].length; continue; }
    throw new NqDdbError('ValidationException', `Invalid expression: unexpected "${c}"`);
  }
  return t;
}
function nqDdbReserved(w, src){ if(NQ_DDB_RESERVED.has(String(w).toUpperCase())) throw new NqDdbError('ValidationException', `Invalid expression "${src}": Attribute name is a reserved keyword; reserved keyword: ${w}`); }
function nqDdbParser(src, names, values){
  const T = nqDdbLex(src); let p = 0;
  const peek = (k, v)=> T[p] && T[p].k===k && (v===undefined || T[p].v===v);
  const eat = (k, v)=>{ if(!peek(k, v)) throw new NqDdbError('ValidationException', `Invalid expression "${src}": expected ${v || k} near token ${p + 1}`); return T[p++]; };
  const usedNames = new Set(), usedVals = new Set();
  const path = ()=>{
    const parts = [];
    const one = ()=>{ if(peek('name')){ const n = eat('name').v; if(!names || !(n in names)) throw new NqDdbError('ValidationException', `An expression attribute name used in the document path is not defined; attribute name: ${n}`); usedNames.add(n); return names[n]; } const w = eat('id').v; nqDdbReserved(w, src); return w; };
    parts.push(one());
    for(;;){ if(peek('op', '.')){ p++; parts.push(one()); } else if(peek('op', '[')){ p++; parts.push(eat('num').v); eat('op', ']'); } else break; }
    return {path:parts};
  };
  const operand = ()=>{
    if(peek('val')){ const v = eat('val').v; if(!values || !(v in values)) throw new NqDdbError('ValidationException', `An expression attribute value used in expression is not defined; attribute value: ${v}`); usedVals.add(v); return {val:values[v], ref:v}; }
    if(peek('id') && T[p + 1] && T[p + 1].k==='op' && T[p + 1].v==='('){ const f = eat('id').v; eat('op', '('); const args = [operand()]; while(peek('op', ',')){ p++; args.push(operand()); } eat('op', ')'); return {fn:f, args}; }
    return path();
  };
  const cond = ()=> or();
  const or = ()=>{ let a = and(); while(peek('kw', 'OR')){ p++; a = {or:[a, and()]}; } return a; };
  const and = ()=>{ let a = not(); while(peek('kw', 'AND')){ p++; a = {and:[a, not()]}; } return a; };
  const not = ()=>{ if(peek('kw', 'NOT')){ p++; return {not:not()}; } return cmp(); };
  const cmp = ()=>{
    if(peek('op', '(')){ p++; const c = cond(); eat('op', ')'); return c; }
    const a = operand();
    if(a.fn) return {call:a};
    if(peek('kw', 'BETWEEN')){ p++; const lo = operand(); eat('kw', 'AND'); const hi = operand(); return {between:[a, lo, hi]}; }
    if(peek('kw', 'IN')){ p++; eat('op', '('); const list = [operand()]; while(peek('op', ',')){ p++; list.push(operand()); } eat('op', ')'); return {in:[a, list]}; }
    const op = eat('op').v; if(!['=', '<>', '<', '<=', '>', '>='].includes(op)) throw new NqDdbError('ValidationException', `Invalid comparison operator ${op}`);
    return {cmp:op, a, b:operand()};
  };
  return {T, get p(){ return p; }, set p(x){ p = x; }, peek, eat, path, operand, cond, usedNames, usedVals, done:()=> p >= T.length};
}
function nqDdbGetPath(item, parts){ let cur = item; for(const k of parts){ if(cur===undefined || cur===null) return undefined; cur = cur instanceof Set ? undefined : cur[k]; } return cur; }
function nqDdbVal(item, o){ if('val' in o) return o.val; if(o.path) return nqDdbGetPath(item, o.path); if(o.fn==='size'){ const v = nqDdbVal(item, o.args[0]); if(typeof v==='string') return nqBytes(v); if(Array.isArray(v)) return v.length; if(v instanceof Set) return v.size; if(v && typeof v==='object') return Object.keys(v).length; return undefined; } return undefined; }
const nqDdbType = v => v===null ? 'NULL' : typeof v==='number' ? 'N' : typeof v==='string' ? 'S' : typeof v==='boolean' ? 'BOOL' : Array.isArray(v) ? 'L' : v instanceof Set ? 'SS' : 'M';
/* strings compare by UTF-8 bytes, numbers by value; different types never compare */
function nqDdbCmp(a, b){
  if(a===undefined || b===undefined) return null;
  const ta = nqDdbType(a), tb = nqDdbType(b); if(ta!==tb) return null;
  if(ta==='N') return a < b ? -1 : a > b ? 1 : 0;
  if(ta==='S'){ const x = new TextEncoder().encode(a), y = new TextEncoder().encode(b); for(let i=0;i<Math.min(x.length, y.length);i++){ if(x[i]!==y[i]) return x[i] - y[i]; } return x.length - y.length; }
  return JSON.stringify(a)===JSON.stringify(b) ? 0 : null;
}
const nqDdbEq = (a, b)=>{ if(a===undefined || b===undefined) return false; if(a instanceof Set && b instanceof Set) return a.size===b.size && [...a].every(x=> b.has(x)); return nqDdbType(a)===nqDdbType(b) && JSON.stringify(a)===JSON.stringify(b); };
function nqDdbEval(item, c){
  if(c.or) return nqDdbEval(item, c.or[0]) || nqDdbEval(item, c.or[1]);
  if(c.and) return nqDdbEval(item, c.and[0]) && nqDdbEval(item, c.and[1]);
  if(c.not) return !nqDdbEval(item, c.not);
  if(c.between){ const [a, lo, hi] = c.between.map(o=> nqDdbVal(item, o)); const x = nqDdbCmp(a, lo), y = nqDdbCmp(a, hi); return x!==null && y!==null && x >= 0 && y <= 0; }
  if(c.in){ const a = nqDdbVal(item, c.in[0]); return c.in[1].some(o=> nqDdbEq(a, nqDdbVal(item, o))); }
  if(c.call){ const f = c.call.fn, A = c.call.args;
    if(f==='attribute_exists') return nqDdbGetPath(item, A[0].path)!==undefined;
    if(f==='attribute_not_exists') return nqDdbGetPath(item, A[0].path)===undefined;
    if(f==='begins_with'){ const a = nqDdbVal(item, A[0]), b = nqDdbVal(item, A[1]); return typeof a==='string' && typeof b==='string' && a.startsWith(b); }
    if(f==='contains'){ const a = nqDdbVal(item, A[0]), b = nqDdbVal(item, A[1]); if(typeof a==='string') return typeof b==='string' && a.includes(b); if(a instanceof Set) return a.has(b); if(Array.isArray(a)) return a.some(x=> nqDdbEq(x, b)); return false; }
    if(f==='attribute_type'){ const a = nqDdbGetPath(item, A[0].path), t = nqDdbVal(item, A[1]); return a!==undefined && nqDdbType(a)===t; }
    throw new NqDdbError('ValidationException', `Invalid function name; function: ${f}`); }
  if(c.cmp){ const a = nqDdbVal(item, c.a), b = nqDdbVal(item, c.b);
    if(c.cmp==='=') return nqDdbEq(a, b);
    if(c.cmp==='<>') return a!==undefined && b!==undefined && !nqDdbEq(a, b);
    const r = nqDdbCmp(a, b); if(r===null) return false;
    return c.cmp==='<' ? r < 0 : c.cmp==='<=' ? r <= 0 : c.cmp==='>' ? r > 0 : r >= 0; }
  throw new Error('bad condition');
}
function nqDdbCond(src, names, values){ const P = nqDdbParser(src, names, values); const c = P.cond(); if(!P.done()) throw new NqDdbError('ValidationException', `Invalid expression "${src}": unexpected text after the condition`); return c; }

/* ---------- the table ---------- */
class NqTable{
  /* o: {name, pk, sk, gsi:[{name, pk, sk, projection:'ALL'|'KEYS_ONLY'|[attrs]}], lsi:[{name, sk, projection}], mode:'provisioned'|'on-demand', rcu, wcu} */
  constructor(o){
    this.name = o.name || 'Table'; this.pk = o.pk; this.sk = o.sk || null;
    this.gsi = (o.gsi || []).map(g=> ({projection:'ALL', ...g}));
    this.lsi = (o.lsi || []).map(g=> ({projection:'ALL', ...g, pk:o.pk}));
    this.items = new Map();
    this.mode = o.mode || 'on-demand'; this.rcu = o.rcu || 0; this.wcu = o.wcu || 0;
    this.stream = []; this.streamOn = !!o.stream; this.seq = 0;
    this.ttlAttr = o.ttl || null;
    this.used = {rcu:0, wcu:0};
  }
  key(item){ return JSON.stringify([item[this.pk], this.sk ? item[this.sk] : null]); }
  checkKey(item, what){
    for(const k of [this.pk, this.sk].filter(Boolean)){
      const v = item[k];
      if(v===undefined) throw new NqDdbError('ValidationException', `One of the required keys was not given a value: ${k}`);
      if(typeof v!=='string' && typeof v!=='number') throw new NqDdbError('ValidationException', `The key ${k} must be a string or a number`);
      if(v==='') throw new NqDdbError('ValidationException', `One or more parameter values are not valid. The AttributeValue for a key attribute cannot contain an empty string value. Key: ${k}`);
    }
    if(what!=='key' && nqDdbSize(item) > 400*1024) throw new NqDdbError('ValidationException', 'Item size has exceeded the maximum allowed size of 400 KB');
  }
  /* ---------- writes ---------- */
  put(item, o={}){
    this.checkKey(item);
    const k = this.key(item), old = this.items.get(k);
    if(o.ConditionExpression && !nqDdbEval(old || {}, nqDdbCond(o.ConditionExpression, o.ExpressionAttributeNames, o.ExpressionAttributeValues)))
      throw new NqDdbError('ConditionalCheckFailedException', 'The conditional request failed');
    const it = nqDdbClone(item); this.items.set(k, it);
    const w = Math.max(Math.ceil(nqDdbSize(it) / 1024), old ? Math.ceil(nqDdbSize(old) / 1024) : 0);
    this.used.wcu += w; this.record(old ? 'MODIFY' : 'INSERT', old, it);
    return {Attributes: o.ReturnValues==='ALL_OLD' && old ? nqDdbClone(old) : undefined, ConsumedCapacity:{WriteCapacityUnits:w}};
  }
  get(key, o={}){
    this.checkKey(key, 'key');
    const it = this.items.get(this.key(key));
    const r = (it ? Math.max(1, Math.ceil(nqDdbSize(it) / 4096)) : 1) * (o.ConsistentRead ? 1 : .5);
    this.used.rcu += r;
    return {Item: it ? nqDdbProject(it, o.ProjectionExpression, o.ExpressionAttributeNames) : undefined, ConsumedCapacity:{ReadCapacityUnits:r}};
  }
  delete(key, o={}){
    this.checkKey(key, 'key');
    const k = this.key(key), old = this.items.get(k);
    if(o.ConditionExpression && !nqDdbEval(old || {}, nqDdbCond(o.ConditionExpression, o.ExpressionAttributeNames, o.ExpressionAttributeValues)))
      throw new NqDdbError('ConditionalCheckFailedException', 'The conditional request failed');
    if(old){ this.items.delete(k); this.record('REMOVE', old, null, o.ttl); }
    const w = old ? Math.ceil(nqDdbSize(old) / 1024) : 1; this.used.wcu += w;
    return {Attributes: o.ReturnValues==='ALL_OLD' ? old : undefined, ConsumedCapacity:{WriteCapacityUnits:w}};
  }
  update(key, o){
    this.checkKey(key, 'key');
    const k = this.key(key), old = this.items.get(k);
    if(o.ConditionExpression && !nqDdbEval(old || {}, nqDdbCond(o.ConditionExpression, o.ExpressionAttributeNames, o.ExpressionAttributeValues)))
      throw new NqDdbError('ConditionalCheckFailedException', 'The conditional request failed');
    const it = old ? nqDdbClone(old) : nqDdbClone(key);
    nqDdbApplyUpdate(it, o.UpdateExpression, o.ExpressionAttributeNames, o.ExpressionAttributeValues, [this.pk, this.sk].filter(Boolean));
    this.checkKey(it);
    this.items.set(k, it);
    const w = Math.max(Math.ceil(nqDdbSize(it) / 1024), old ? Math.ceil(nqDdbSize(old) / 1024) : 0); this.used.wcu += w;
    this.record(old ? 'MODIFY' : 'INSERT', old, it);
    const rv = o.ReturnValues;
    return {Attributes: rv==='ALL_NEW' ? nqDdbClone(it) : rv==='ALL_OLD' ? (old && nqDdbClone(old)) : undefined, ConsumedCapacity:{WriteCapacityUnits:w}};
  }
  record(ev, old, neu, ttl){
    if(!this.streamOn) return;
    this.seq++;
    const keys = {}; const src = neu || old; keys[this.pk] = src[this.pk]; if(this.sk) keys[this.sk] = src[this.sk];
    this.stream.push({seq:this.seq, eventName:ev, Keys:keys, OldImage: old ? nqDdbClone(old) : undefined, NewImage: neu ? nqDdbClone(neu) : undefined, userIdentity: ttl ? {type:'Service', principalId:'dynamodb.amazonaws.com'} : undefined});
  }
  /* ---------- reads ---------- */
  index(name){
    if(!name) return {name:null, pk:this.pk, sk:this.sk, projection:'ALL', base:true};
    const g = this.gsi.find(x=> x.name===name) || this.lsi.find(x=> x.name===name);
    if(!g) throw new NqDdbError('ValidationException', `The table does not have the specified index: ${name}`);
    return {...g, gsi: this.gsi.includes(g)};
  }
  /* the items an index holds: a GSI only holds items that have its key attributes (a "sparse" index) */
  indexItems(ix){
    const out = [];
    this.items.forEach(it=>{ if(it[ix.pk]===undefined || (ix.sk && it[ix.sk]===undefined)) return; out.push(it); });
    const cmpS = (a, b)=> ix.sk ? nqDdbCmp(a[ix.sk], b[ix.sk]) : 0;
    out.sort((a, b)=> cmpS(a, b) || nqDdbCmp(String(a[this.pk]), String(b[this.pk])) || (this.sk ? nqDdbCmp(a[this.sk], b[this.sk]) : 0));
    return out;
  }
  projectFor(ix, it){
    if(ix.projection==='ALL') return it;
    const keep = new Set([this.pk, this.sk, ix.pk, ix.sk].filter(Boolean)); if(Array.isArray(ix.projection)) ix.projection.forEach(a=> keep.add(a));
    const o = {}; for(const [k, v] of Object.entries(it)) if(keep.has(k)) o[k] = v; return o;
  }
  query(o){
    const ix = this.index(o.IndexName);
    if(!o.KeyConditionExpression) throw new NqDdbError('ValidationException', 'Query needs a KeyConditionExpression');
    const kc = nqDdbCond(o.KeyConditionExpression, o.ExpressionAttributeNames, o.ExpressionAttributeValues);
    /* a key condition is: pk = :v, optionally AND one condition on the sort key */
    const parts = kc.and ? [kc.and[0], kc.and[1]] : [kc];
    const pkPart = parts.find(c=> c.cmp==='=' && c.a.path && c.a.path[0]===ix.pk && c.a.path.length===1);
    if(!pkPart) throw new NqDdbError('ValidationException', `Query condition missed key schema element: ${ix.pk}`);
    const skPart = parts.find(c=> c!==pkPart);
    if(skPart){
      const name = skPart.between ? skPart.between[0].path : skPart.call ? skPart.call.args[0].path : skPart.a && skPart.a.path;
      if(!name || name[0]!==ix.sk) throw new NqDdbError('ValidationException', `Query key condition not supported${ix.sk ? `: only ${ix.pk} and ${ix.sk} may appear` : ''}`);
      if(skPart.call && skPart.call.fn!=='begins_with') throw new NqDdbError('ValidationException', `Invalid operator used in KeyConditionExpression: ${skPart.call.fn}`);
      if(skPart.cmp==='<>' || skPart.in || skPart.or || skPart.not) throw new NqDdbError('ValidationException', 'Unsupported operator in the key condition');
    }
    if(kc.or || (kc.and && (kc.and[0].and || kc.and[1].and))) throw new NqDdbError('ValidationException', 'A key condition can only combine two conditions with AND');
    if(o.ConsistentRead && ix.gsi) throw new NqDdbError('ValidationException', 'Consistent reads are not supported on global secondary indexes');
    const pv = nqDdbVal({}, pkPart.b);
    let rows = this.indexItems(ix).filter(it=> nqDdbEq(it[ix.pk], pv) && (!skPart || nqDdbEval(it, skPart)));
    if(o.ScanIndexForward===false) rows.reverse();
    return this.page(rows, o, ix, 'Query');
  }
  scan(o={}){
    const ix = this.index(o.IndexName);
    if(o.ConsistentRead && ix.gsi) throw new NqDdbError('ValidationException', 'Consistent reads are not supported on global secondary indexes');
    let rows = this.indexItems(ix);
    /* a Scan reads in partition order; this model's order is its FNV-1a placement, then the sort key */
    rows.sort((a, b)=> (nqFnv(a[ix.pk]) - nqFnv(b[ix.pk])) || (ix.sk ? nqDdbCmp(a[ix.sk], b[ix.sk]) : 0));
    return this.page(rows, o, ix, 'Scan');
  }
  /* reads stop at Limit items or 1 MB, whichever comes first; the filter runs after the read, so it saves no capacity */
  page(rows, o, ix, op){
    let start = 0;
    if(o.ExclusiveStartKey){ const k = JSON.stringify([o.ExclusiveStartKey[this.pk], this.sk ? o.ExclusiveStartKey[this.sk] : null]); const i = rows.findIndex(it=> this.key(it)===k); start = i + 1; }
    const read = []; let bytes = 0, i = start;
    for(; i<rows.length; i++){ const sz = nqDdbSize(this.projectFor(ix, rows[i])); if(read.length && (bytes + sz > 1024*1024 || (o.Limit && read.length >= o.Limit))) break; if(o.Limit && read.length >= o.Limit) break; read.push(rows[i]); bytes += sz; }
    const more = i < rows.length || (!!o.Limit && read.length >= o.Limit); /* stopping at Limit always returns a LastEvaluatedKey, as DynamoDB does */
    const flt = o.FilterExpression ? nqDdbCond(o.FilterExpression, o.ExpressionAttributeNames, o.ExpressionAttributeValues) : null;
    const items = read.map(it=> this.projectFor(ix, it)).filter(it=> !flt || nqDdbEval(it, flt));
    const units = Math.max(1, Math.ceil(bytes / 4096)) * (o.ConsistentRead ? 1 : .5);
    this.used.rcu += units;
    const last = more && read.length ? read[read.length - 1] : null, lek = last ? (()=>{ const k = {[this.pk]:last[this.pk]}; if(this.sk) k[this.sk] = last[this.sk]; if(ix.pk!==this.pk) k[ix.pk] = last[ix.pk]; if(ix.sk && ix.sk!==this.sk) k[ix.sk] = last[ix.sk]; return k; })() : undefined;
    return {Items: items.map(it=> nqDdbProject(it, o.ProjectionExpression, o.ExpressionAttributeNames)), Count:items.length, ScannedCount:read.length, LastEvaluatedKey:lek, ConsumedCapacity:{ReadCapacityUnits:units}, bytesRead:bytes, op};
  }
  /* ---------- transactions: every condition is checked first; any failure cancels them all ---------- */
  transactWrite(actions){
    if(actions.length > 100) throw new NqDdbError('ValidationException', 'A transaction can hold at most 100 actions');
    const seen = new Set();
    const reasons = actions.map(a=>{
      const [kind] = Object.keys(a), x = a[kind];
      const key = kind==='Put' ? x.Item : x.Key; const k = this.key(key);
      if(seen.has(k)) throw new NqDdbError('ValidationException', 'Transaction request cannot include multiple operations on one item');
      seen.add(k);
      const cur = this.items.get(k);
      if(x.ConditionExpression && !nqDdbEval(cur || {}, nqDdbCond(x.ConditionExpression, x.ExpressionAttributeNames, x.ExpressionAttributeValues))) return 'ConditionalCheckFailed';
      return 'None';
    });
    if(reasons.some(r=> r!=='None')){ const e = new NqDdbError('TransactionCanceledException', `Transaction cancelled, please refer cancellation reasons for specific reasons [${reasons.join(', ')}]`); e.reasons = reasons; throw e; }
    let w = 0;
    for(const a of actions){
      const [kind] = Object.keys(a), x = a[kind];
      if(kind==='Put') w += this.put(x.Item).ConsumedCapacity.WriteCapacityUnits;
      else if(kind==='Update') w += this.update(x.Key, {UpdateExpression:x.UpdateExpression, ExpressionAttributeNames:x.ExpressionAttributeNames, ExpressionAttributeValues:x.ExpressionAttributeValues}).ConsumedCapacity.WriteCapacityUnits;
      else if(kind==='Delete') w += this.delete(x.Key).ConsumedCapacity.WriteCapacityUnits;
    }
    this.used.wcu += w; /* a transactional write costs twice: the extra unit for every unit above */
    return {ConsumedCapacity:{WriteCapacityUnits:2*w}};
  }
  /* ---------- TTL: a background process deletes expired items some time after they expire ---------- */
  ttlSweep(nowSec, max){
    if(!this.ttlAttr) return [];
    const gone = [];
    for(const [k, it] of [...this.items]){ if(max && gone.length >= max) break; const t = it[this.ttlAttr]; if(typeof t==='number' && t <= nowSec){ this.items.delete(k); this.record('REMOVE', it, null, true); gone.push(it); } }
    return gone;
  }
  /* ---------- partitions (the model's placement) ---------- */
  partitionCount(){
    const gb = [...this.items.values()].reduce((s, it)=> s + nqDdbSize(it), 0) / 1e9;
    return Math.max(1, Math.ceil(gb / 10), this.mode==='provisioned' ? Math.ceil(this.rcu / 3000 + this.wcu / 1000) : 1);
  }
  partitionOf(pkValue, n){ return nqFnv(pkValue) % (n || this.partitionCount()); }
}
function nqDdbClone(v){ if(v instanceof Set) return new Set(v); if(Array.isArray(v)) return v.map(nqDdbClone); if(v && typeof v==='object'){ const o = {}; for(const k of Object.keys(v)) o[k] = nqDdbClone(v[k]); return o; } return v; }
function nqDdbProject(it, expr, names){
  if(!expr) return nqDdbClone(it);
  const out = {};
  for(const raw of expr.split(',')){ const parts = raw.trim().split('.').map(p=>{ if(p[0]==='#'){ if(!names || !(p in names)) throw new NqDdbError('ValidationException', `An expression attribute name used in the document path is not defined; attribute name: ${p}`); return names[p]; } nqDdbReserved(p, expr); return p; }); const v = nqDdbGetPath(it, parts); if(v===undefined) continue;
    let cur = out; parts.forEach((p, i)=>{ if(i===parts.length - 1) cur[p] = nqDdbClone(v); else cur = cur[p] = cur[p] || {}; }); }
  return out;
}
/* UpdateExpression: SET a = :v, b = b + :n, c = if_not_exists(c, :z), d = list_append(d, :l)  REMOVE x  ADD n :v  DELETE s :v */
function nqDdbApplyUpdate(it, src, names, values, keys){
  const P = nqDdbParser(src, names, values);
  const setPath = (parts, v)=>{ let cur = it; parts.forEach((p, i)=>{ if(i===parts.length - 1) cur[p] = v; else { if(cur[p]===undefined) throw new NqDdbError('ValidationException', 'The document path provided in the update expression is invalid for update'); cur = cur[p]; } }); };
  const delPath = parts=>{ let cur = it; for(let i=0;i<parts.length - 1;i++){ cur = cur && cur[parts[i]]; } if(cur){ if(Array.isArray(cur)) cur.splice(parts[parts.length - 1], 1); else delete cur[parts[parts.length - 1]]; } };
  const keyGuard = parts=>{ if(parts.length===1 && keys.includes(parts[0])) throw new NqDdbError('ValidationException', `One or more parameter values were invalid: Cannot update attribute ${parts[0]}. This attribute is part of the key`); };
  const ev = a=>{
    if(a.fn==='if_not_exists'){ const cur = nqDdbGetPath(it, a.args[0].path); return cur!==undefined ? cur : ev(a.args[1]); }
    if(a.fn==='list_append'){ const x = ev(a.args[0]), y = ev(a.args[1]); if(!Array.isArray(x) || !Array.isArray(y)) throw new NqDdbError('ValidationException', 'list_append needs two lists'); return [...x, ...y]; }
    if(a.fn) throw new NqDdbError('ValidationException', `Invalid function name; function: ${a.fn}`);
    const v = nqDdbVal(it, a); if(v===undefined) throw new NqDdbError('ValidationException', 'The provided expression refers to an attribute that does not exist in the item'); return v;
  };
  const value = ()=> nqDdbClone(ev(P.operand()));
  const seen = new Set();
  while(!P.done()){
    const kw = P.eat('kw').v; if(seen.has(kw)) throw new NqDdbError('ValidationException', `The "${kw}" section can only be used once in an update expression`); seen.add(kw);
    for(;;){
      if(kw==='SET'){
        const path = P.path().path; keyGuard(path); P.eat('op', '=');
        let v = value();
        while(P.peek('op', '+') || P.peek('op', '-')){ const op = P.eat('op').v, w = value(); if(typeof v!=='number' || typeof w!=='number') throw new NqDdbError('ValidationException', 'An operand in the update expression has an incorrect data type'); v = op==='+' ? v + w : v - w; }
        setPath(path, v);
      } else if(kw==='REMOVE'){ const path = P.path().path; keyGuard(path); delPath(path); }
      else if(kw==='ADD'){ const path = P.path().path; keyGuard(path); const v = nqDdbVal(it, P.operand()); const cur = nqDdbGetPath(it, path);
        if(typeof v==='number'){ if(cur!==undefined && typeof cur!=='number') throw new NqDdbError('ValidationException', 'An operand in the update expression has an incorrect data type'); setPath(path, (cur || 0) + v); }
        else if(v instanceof Set){ const s = cur instanceof Set ? new Set(cur) : new Set(); v.forEach(x=> s.add(x)); setPath(path, s); }
        else throw new NqDdbError('ValidationException', 'ADD only works on numbers and sets'); }
      else if(kw==='DELETE'){ const path = P.path().path; const v = nqDdbVal(it, P.operand()); const cur = nqDdbGetPath(it, path); if(cur instanceof Set){ const s = new Set(cur); v.forEach(x=> s.delete(x)); if(s.size) setPath(path, s); else delPath(path); } }
      if(P.peek('op', ',')){ P.p++; continue; } break;
    }
  }
  const unused = Object.keys(values || {}).filter(k=> !P.usedVals.has(k));
  return unused;
}

if(typeof module!=='undefined') module.exports = Object.assign(module.exports || {}, {NqTable, NqDdbError, nqDdbSize, nqFnv, nqDdbCond, nqDdbEval});
