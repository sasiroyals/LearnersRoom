/* 40-nosql-0-doc.js: the document engine behind the NoSQL module's MongoDB lessons, playground and problems.

   It is an educational model written for Learners Room, not a MongoDB server. It follows MongoDB's documented
   semantics for the operators it supports, and tests/nosql/doc.test.cjs checks its answers against mingo (an
   independent open-source implementation of the MongoDB query language) on hundreds of queries. BSON sizes and bytes
   follow the BSON 1.1 specification and are checked against the bson package that ships with PyMongo.

   Supported:
     find filters  $eq $ne $gt $gte $lt $lte $in $nin $exists $and $or $nor $not $elemMatch $size $regex $all $type, dot paths
     updates       $set $unset $inc $mul $push (with $each) $pull $addToSet (with $each) $min $max $rename, upsert
     aggregation   $match $project $addFields/$set $unset $group $sort $limit $skip $unwind $lookup $count $sortByCount
     expressions   $field paths, $add $subtract $multiply $divide $round $concat $toUpper $toLower $size $cond $ifNull
                   $eq $ne $gt $gte $lt $lte $and $or $not $in $arrayElemAt $year $month $dayOfMonth
     accumulators  $sum $avg $min $max $push $addToSet $first $last $count
     indexes       single field and compound (ascending or descending), unique, multikey on arrays
     explain       the plan chosen (COLLSCAN or IXSCAN on an index), keys examined, documents examined, returned

   The planner is simpler than MongoDB's: MongoDB races candidate plans and caches the winner; this model scores
   each index by how many of its leading fields the filter pins with equality, then whether the next field has a range
   or matches the sort. The explain output says so. */

/* ---------- values and ordering (BSON comparison order) ---------- */
export const NQ_TYPE_ORDER = {null:1, number:2, string:3, object:4, array:5, oid:6, bool:7, date:8, regex:9};
export function nqType(v){
  if(v===null || v===undefined) return 'null';
  if(typeof v==='number') return 'number';
  if(typeof v==='string') return 'string';
  if(typeof v==='boolean') return 'bool';
  if(Array.isArray(v)) return 'array';
  if(v instanceof Date) return 'date';
  if(v instanceof RegExp) return 'regex';
  if(v && v.$oid) return 'oid';
  return 'object';
}
export function nqCmp(a, b){
  const ta = nqType(a), tb = nqType(b);
  if(ta!==tb) return NQ_TYPE_ORDER[ta] - NQ_TYPE_ORDER[tb];
  switch(ta){
    case 'null': return 0;
    case 'number': return a < b ? -1 : a > b ? 1 : 0;
    case 'string': return a < b ? -1 : a > b ? 1 : 0;
    case 'bool': return (a?1:0) - (b?1:0);
    case 'date': return a.getTime() - b.getTime();
    case 'oid': return a.$oid < b.$oid ? -1 : a.$oid > b.$oid ? 1 : 0;
    case 'array': { for(let i=0;i<Math.min(a.length,b.length);i++){ const c = nqCmp(a[i], b[i]); if(c) return c; } return a.length - b.length; }
    case 'object': {
      const ka = Object.keys(a), kb = Object.keys(b);
      for(let i=0;i<Math.min(ka.length,kb.length);i++){ if(ka[i]!==kb[i]) return ka[i] < kb[i] ? -1 : 1; const c = nqCmp(a[ka[i]], b[kb[i]]); if(c) return c; }
      return ka.length - kb.length;
    }
    default: return String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0;
  }
}
export const nqEq = (a, b)=> nqType(a)===nqType(b) && nqCmp(a, b)===0;
export function nqClone(v){
  if(v===null || typeof v!=='object') return v;
  if(v instanceof Date) return new Date(v.getTime());
  if(v instanceof RegExp) return new RegExp(v.source, v.flags);
  if(Array.isArray(v)) return v.map(nqClone);
  const o = {}; for(const k of Object.keys(v)) o[k] = nqClone(v[k]); return o;
}

/* ---------- paths: "address.city" or "items.0.price"; arrays along the way fan out ---------- */
export function nqGet(doc, path){
  const parts = path.split('.');
  let cur = doc;
  for(const p of parts){
    if(cur===null || cur===undefined) return undefined;
    if(Array.isArray(cur) && !/^\d+$/.test(p)){
      const out = []; for(const x of cur){ if(x && typeof x==='object' && !Array.isArray(x) && p in x) out.push(x[p]); }
      cur = out.length ? out : undefined; continue;
    }
    cur = typeof cur==='object' ? cur[p] : undefined;
  }
  return cur;
}
/* every value a query on `path` can match: arrays met on the way are walked element by element (MongoDB's
   implicit array traversal), and an array at the end also matches as a whole */
export function nqCandidates(doc, path){
  const parts = path.split('.'), out = [];
  const walk = (cur, i, viaArray)=>{
    if(i===parts.length){ out.push({v:cur, present:cur!==undefined}); if(Array.isArray(cur)) cur.forEach(x=> out.push({v:x, present:true, el:true})); return; }
    if(cur===null || cur===undefined || typeof cur!=='object'){ out.push({v:undefined, present:false}); return; }
    const p = parts[i];
    if(Array.isArray(cur)){
      if(/^\d+$/.test(p)) walk(cur[+p], i + 1, false);
      let any = false;
      for(const x of cur){ if(x && typeof x==='object' && !Array.isArray(x)){ any = true; walk(x[p], i + 1, true); } }
      if(!any && !/^\d+$/.test(p)) out.push({v:undefined, present:false});
      return;
    }
    walk(cur[p], i + 1, viaArray);
  };
  walk(doc, 0, false);
  return out;
}
export function nqSet(doc, path, val){
  const parts = path.split('.'); let cur = doc;
  for(let i=0;i<parts.length - 1;i++){
    const p = parts[i];
    if(cur[p]===undefined || cur[p]===null || typeof cur[p]!=='object') cur[p] = /^\d+$/.test(parts[i+1]) && Array.isArray(cur[p]) ? cur[p] : {};
    cur = cur[p];
  }
  cur[parts[parts.length - 1]] = val;
}
export function nqUnset(doc, path){
  const parts = path.split('.'); let cur = doc;
  for(let i=0;i<parts.length - 1;i++){ cur = cur && cur[parts[i]]; if(!cur || typeof cur!=='object') return; }
  if(Array.isArray(cur)) cur[+parts[parts.length - 1]] = null; else delete cur[parts[parts.length - 1]];
}

/* ---------- query matching ---------- */
export const NQ_TYPE_NAMES = {double:'number', int:'number', long:'number', number:'number', string:'string', object:'object', array:'array', bool:'bool', null:'null', date:'date', objectId:'oid', regex:'regex'};
export function nqOpMatch(op, arg, doc, path){
  const cands = nqCandidates(doc, path);
  const any = f => cands.some(c=> f(c));
  switch(op){
    case '$eq': return arg===null ? cands.some(c=> !c.present || c.v===null) : any(c=> c.present && nqEq(c.v, arg) || (arg instanceof RegExp && typeof c.v==='string' && arg.test(c.v)));
    case '$ne': return !nqOpMatch('$eq', arg, doc, path);
    case '$gt': return any(c=> c.present && nqComparable(c.v, arg) && nqCmp(c.v, arg) > 0);
    case '$gte': return any(c=> c.present && nqComparable(c.v, arg) && nqCmp(c.v, arg) >= 0);
    case '$lt': return any(c=> c.present && nqComparable(c.v, arg) && nqCmp(c.v, arg) < 0);
    case '$lte': return any(c=> c.present && nqComparable(c.v, arg) && nqCmp(c.v, arg) <= 0);
    case '$in': return arg.some(a=> nqOpMatch('$eq', a, doc, path));
    case '$nin': return !arg.some(a=> nqOpMatch('$eq', a, doc, path));
    case '$exists': return arg ? cands.some(c=> c.present && !c.el) : !cands.some(c=> c.present && !c.el);
    case '$size': return cands.some(c=> !c.el && Array.isArray(c.v) && c.v.length===arg);
    case '$all': return cands.some(c=> !c.el && Array.isArray(c.v) && arg.every(a=> c.v.some(x=> nqEq(x, a))));
    case '$regex': { const re = arg instanceof RegExp ? arg : new RegExp(arg); return any(c=> typeof c.v==='string' && re.test(c.v)); }
    case '$type': { const want = NQ_TYPE_NAMES[arg] || arg; return cands.some(c=> c.present && nqType(c.v)===want); }
    case '$elemMatch': {
      const arrs = cands.filter(c=> !c.el && Array.isArray(c.v)).map(c=> c.v);
      const opsOnly = arg && typeof arg==='object' && Object.keys(arg).every(k=> k[0]==='$');
      return arrs.some(a=> a.some(x=> opsOnly ? Object.entries(arg).every(([o, v])=> nqOpMatch(o, v, {x}, 'x')) : (x && typeof x==='object' && !Array.isArray(x) && nqMatch(x, arg))));
    }
    case '$not': return !nqFieldMatch(doc, path, arg);
    default: throw new Error('Unsupported query operator ' + op);
  }
}
/* range operators only compare values of the same kind (MongoDB's type bracketing) */
export function nqComparable(a, b){ return nqType(a)===nqType(b) || (a===null && b===null); }
export function nqFieldMatch(doc, path, cond){
  if(cond instanceof RegExp) return nqOpMatch('$regex', cond, doc, path);
  if(cond && typeof cond==='object' && !Array.isArray(cond) && !(cond instanceof Date) && !cond.$oid && Object.keys(cond).length && Object.keys(cond).every(k=> k[0]==='$')){
    return Object.entries(cond).every(([op, arg])=>{ if(op==='$options') return true; if(op==='$regex') return nqOpMatch('$regex', new RegExp(arg, cond.$options || ''), doc, path); return nqOpMatch(op, arg, doc, path); });
  }
  return nqOpMatch('$eq', cond, doc, path);
}
export function nqMatch(doc, filter){
  if(!filter) return true;
  for(const [k, v] of Object.entries(filter)){
    if(k==='$and'){ if(!v.every(f=> nqMatch(doc, f))) return false; continue; }
    if(k==='$or'){ if(!v.some(f=> nqMatch(doc, f))) return false; continue; }
    if(k==='$nor'){ if(v.some(f=> nqMatch(doc, f))) return false; continue; }
    if(k==='$expr'){ if(!nqTruthy(nqExpr(v, doc))) return false; continue; }
    if(k[0]==='$') throw new Error('Unsupported top-level operator ' + k);
    if(!nqFieldMatch(doc, k, v)) return false;
  }
  return true;
}

/* ---------- projection ----------
   Paths are gathered into a tree first, so "items.sku" keeps the shape of the items array (one {sku} per element). */
export function nqPathTree(paths){ const t = {}; for(const p of paths){ let cur = t; const ps = p.split('.'); ps.forEach((k, i)=>{ if(i===ps.length - 1) cur[k] = true; else { if(cur[k]===true) return; cur = cur[k] = cur[k] || {}; } }); } return t; }
export function nqPick(src, tree){
  const out = {};
  for(const k of Object.keys(src)){
    const t = tree[k]; if(!t) continue;
    if(t===true){ out[k] = nqClone(src[k]); continue; }
    const v = src[k];
    if(Array.isArray(v)) out[k] = v.filter(x=> x && typeof x==='object' && !Array.isArray(x)).map(x=> nqPick(x, t));
    else if(v && typeof v==='object' && !(v instanceof Date)) out[k] = nqPick(v, t);
  }
  return out;
}
export function nqDrop(src, tree){
  const out = {};
  for(const k of Object.keys(src)){
    const t = tree[k], v = src[k];
    if(t===true) continue;
    if(!t){ out[k] = nqClone(v); continue; }
    if(Array.isArray(v)) out[k] = v.map(x=> x && typeof x==='object' && !Array.isArray(x) ? nqDrop(x, t) : nqClone(x));
    else if(v && typeof v==='object' && !(v instanceof Date)) out[k] = nqDrop(v, t);
    else out[k] = nqClone(v);
  }
  return out;
}
export function nqProject(doc, proj){
  if(!proj || !Object.keys(proj).length) return nqClone(doc);
  const keys = Object.keys(proj).filter(k=> k!=='_id');
  const isExpr = v => typeof v==='string' || (v && typeof v==='object');
  const incl = keys.some(k=> proj[k] && !isExpr(proj[k])) || keys.some(k=> isExpr(proj[k]));
  const idOn = proj._id===undefined ? true : !!proj._id;
  if(incl){
    const plain = keys.filter(k=> proj[k] && !isExpr(proj[k]));
    if(idOn && !isExpr(proj._id)) plain.unshift('_id');
    const out = nqPick(doc, nqPathTree(plain));
    if(isExpr(proj._id)) out._id = nqExpr(proj._id, doc);
    for(const k of keys){ if(isExpr(proj[k])){ const v = nqExpr(proj[k], doc); if(v!==undefined) nqSet(out, k, v); } }
    return out;
  }
  return nqDrop(doc, nqPathTree([...keys, ...(idOn ? [] : ['_id'])]));
}

/* ---------- expressions (aggregation) ---------- */
export function nqTruthy(v){ return !(v===false || v===null || v===undefined || v===0); }
export function nqExpr(e, doc, vars){
  if(typeof e==='string'){
    if(e.startsWith('$$')){ const [name, ...rest] = e.slice(2).split('.'); const base = vars && vars[name]; return rest.length ? nqGet(base, rest.join('.')) : base; }
    if(e[0]==='$') return nqGet(doc, e.slice(1));
    return e;
  }
  if(e===null || typeof e!=='object' || e instanceof Date) return e;
  if(Array.isArray(e)) return e.map(x=> nqExpr(x, doc, vars));
  const ks = Object.keys(e);
  if(ks.length===1 && ks[0][0]==='$'){
    const op = ks[0], raw = e[op], args = Array.isArray(raw) ? raw.map(x=> nqExpr(x, doc, vars)) : [nqExpr(raw, doc, vars)];
    const num = x => typeof x==='number' ? x : null;
    switch(op){
      case '$literal': return raw;
      case '$add': { if(args.some(x=> x===null || x===undefined)) return null; return args.reduce((s, x)=> s + x, 0); }
      case '$subtract': return args[0]==null || args[1]==null ? null : args[0] - args[1];
      case '$multiply': return args.some(x=> x==null) ? null : args.reduce((s, x)=> s*x, 1);
      case '$divide': return args[0]==null || args[1]==null ? null : args[0] / args[1];
      case '$mod': return args[0]==null || args[1]==null ? null : args[0] % args[1];
      case '$round': { const [v, p] = args; if(v==null) return null; const f = Math.pow(10, p || 0); const x = v*f, r = Math.round(x); return (Math.abs(x % 1)===0.5 ? (r % 2===0 ? r : r - 1) : r) / f; }
      case '$abs': return args[0]==null ? null : Math.abs(args[0]);
      case '$concat': return args.some(x=> x==null) ? null : args.join('');
      case '$toUpper': return args[0]==null ? '' : String(args[0]).toUpperCase();
      case '$toLower': return args[0]==null ? '' : String(args[0]).toLowerCase();
      case '$size': if(!Array.isArray(args[0])) throw new Error('$size needs an array'); return args[0].length;
      case '$ifNull': return args[0]==null ? args[1] : args[0];
      case '$cond': { if(Array.isArray(raw)) return nqTruthy(args[0]) ? args[1] : args[2]; return nqTruthy(nqExpr(raw.if, doc, vars)) ? nqExpr(raw.then, doc, vars) : nqExpr(raw.else, doc, vars); }
      case '$eq': return nqCmp(args[0], args[1])===0;
      case '$ne': return nqCmp(args[0], args[1])!==0;
      case '$gt': return nqCmp(args[0], args[1]) > 0;
      case '$gte': return nqCmp(args[0], args[1]) >= 0;
      case '$lt': return nqCmp(args[0], args[1]) < 0;
      case '$lte': return nqCmp(args[0], args[1]) <= 0;
      case '$and': return args.every(nqTruthy);
      case '$or': return args.some(nqTruthy);
      case '$not': return !nqTruthy(args[0]);
      case '$in': return Array.isArray(args[1]) && args[1].some(x=> nqEq(x, args[0]));
      case '$arrayElemAt': { const [a, i] = args; if(!Array.isArray(a)) return null; const k = i < 0 ? a.length + i : i; return a[k]; }
      case '$year': return args[0] instanceof Date ? args[0].getUTCFullYear() : null;
      case '$month': return args[0] instanceof Date ? args[0].getUTCMonth() + 1 : null;
      case '$dayOfMonth': return args[0] instanceof Date ? args[0].getUTCDate() : null;
      case '$sum': { const a = Array.isArray(args[0]) && args.length===1 ? args[0] : args; return a.reduce((s, x)=> s + (num(x) || 0), 0); }
      case '$avg': { const a = (Array.isArray(args[0]) && args.length===1 ? args[0] : args).filter(x=> typeof x==='number'); return a.length ? a.reduce((s, x)=> s + x, 0) / a.length : null; }
      case '$max': { const a = (Array.isArray(args[0]) && args.length===1 ? args[0] : args).filter(x=> x!=null); return a.length ? a.reduce((m, x)=> nqCmp(x, m) > 0 ? x : m) : null; }
      case '$min': { const a = (Array.isArray(args[0]) && args.length===1 ? args[0] : args).filter(x=> x!=null); return a.length ? a.reduce((m, x)=> nqCmp(x, m) < 0 ? x : m) : null; }
      case '$filter': { const a = nqExpr(raw.input, doc, vars); if(!Array.isArray(a)) return null; const as = raw.as || 'this'; return a.filter(x=> nqTruthy(nqExpr(raw.cond, doc, {...(vars || {}), [as]:x}))); }
      case '$map': { const a = nqExpr(raw.input, doc, vars); if(!Array.isArray(a)) return null; const as = raw.as || 'this'; return a.map(x=> nqExpr(raw.in, doc, {...(vars || {}), [as]:x})); }
      default: throw new Error('Unsupported expression ' + op);
    }
  }
  const o = {}; for(const k of ks){ o[k] = nqExpr(e[k], doc, vars); } return o;
}

/* ---------- updates ---------- */
/* "items.$[].qty" and "items.$[x].qty" (with arrayFilters) name every element, or every matching element */
export function nqExpandPath(doc, path, filters){
  const parts = path.split('.'); const out = [];
  const walk = (cur, i, acc)=>{
    if(i===parts.length){ out.push(acc.join('.')); return; }
    const p = parts[i], m = p.match(/^\$\[(\w*)\]$/);
    if(!m){ walk(cur && typeof cur==='object' ? cur[p] : undefined, i + 1, [...acc, p]); return; }
    if(!Array.isArray(cur)) throw new NqError('BadValue', `The path '${acc.join('.')}' must exist in the document in order to apply array updates.`);
    cur.forEach((el, j)=>{
      if(m[1]){ const f = filters && filters.find(x=> Object.keys(x).some(k=> k===m[1] || k.startsWith(m[1] + '.')));
        if(!f) throw new NqError('BadValue', `No array filter found for identifier '${m[1]}' in path '${path}'`);
        const ok = Object.entries(f).every(([k, c])=> k===m[1] ? nqFieldMatch({x:el}, 'x', c) : (el && typeof el==='object' && nqFieldMatch(el, k.slice(m[1].length + 1), c)));
        if(!ok) return; }
      walk(el, i + 1, [...acc, String(j)]);
    });
  };
  walk(doc, 0, []);
  return out;
}
export function nqApplyUpdate(doc, upd, inserting, arrayFilters){
  const ops = Object.keys(upd);
  if(!ops.length || ops.some(k=> k[0]!=='$')){
    if(ops.some(k=> k[0]==='$')) throw new Error('An update mixes operators and plain fields');
    const out = nqClone(upd); out._id = doc._id; return out;
  }
  const d = nqClone(doc);
  for(const [op, spec] of Object.entries(upd)){
    for(const [rawPath, arg] of Object.entries(spec)) for(const path of (rawPath.includes('$[') ? nqExpandPath(d, rawPath, arrayFilters) : [rawPath])){
      const cur = nqGet(d, path);
      switch(op){
        case '$set': nqSet(d, path, nqClone(arg)); break;
        case '$setOnInsert': if(inserting) nqSet(d, path, nqClone(arg)); break;
        case '$unset': nqUnset(d, path); break;
        case '$inc': if(cur!==undefined && typeof cur!=='number') throw new Error(`Cannot apply $inc to a non-number at ${path}`); nqSet(d, path, (cur || 0) + arg); break;
        case '$mul': if(cur!==undefined && typeof cur!=='number') throw new Error(`Cannot apply $mul to a non-number at ${path}`); nqSet(d, path, (cur || 0) * arg); break;
        case '$min': if(cur===undefined || nqCmp(arg, cur) < 0) nqSet(d, path, arg); break;
        case '$max': if(cur===undefined || nqCmp(arg, cur) > 0) nqSet(d, path, arg); break;
        case '$rename': if(cur!==undefined){ nqUnset(d, path); nqSet(d, arg, cur); } break;
        case '$push': {
          if(cur!==undefined && !Array.isArray(cur)) throw new Error(`$push needs an array at ${path}`);
          const a = cur ? cur.slice() : [], add = arg && typeof arg==='object' && '$each' in arg ? arg.$each : [arg];
          a.push(...add.map(nqClone));
          let res = a;
          if(arg && typeof arg==='object' && '$slice' in arg){ const s = arg.$slice; res = s < 0 ? a.slice(s) : a.slice(0, s); }
          nqSet(d, path, res); break;
        }
        case '$addToSet': {
          if(cur!==undefined && !Array.isArray(cur)) throw new Error(`$addToSet needs an array at ${path}`);
          const a = cur ? cur.slice() : [], add = arg && typeof arg==='object' && '$each' in arg ? arg.$each : [arg];
          for(const x of add) if(!a.some(y=> nqEq(x, y))) a.push(nqClone(x));
          nqSet(d, path, a); break;
        }
        case '$pull': {
          if(!Array.isArray(cur)) break;
          const isCond = arg && typeof arg==='object' && !Array.isArray(arg);
          nqSet(d, path, cur.filter(x=> isCond ? !(Object.keys(arg).every(k=> k[0]==='$') ? nqFieldMatch({x}, 'x', arg) : (x && typeof x==='object' && nqMatch(x, arg))) : !nqEq(x, arg)));
          break;
        }
        case '$pop': { if(Array.isArray(cur)) nqSet(d, path, arg===-1 ? cur.slice(1) : cur.slice(0, -1)); break; }
        default: throw new Error('Unsupported update operator ' + op);
      }
    }
  }
  return d;
}

/* ---------- ObjectIds: 12 bytes = 4-byte seconds + 5-byte process id + 3-byte counter, as in the spec.
   Deterministic here (a fixed clock and process id per collection), so every run of a lesson shows the same ids. ---------- */
export function nqOid(sec, n){
  const h = (x, w)=> (x>>>0).toString(16).padStart(w, '0').slice(-w);
  return {$oid: h(sec, 8) + '6c726f6f6d' + h(n, 6)};
}

/* ---------- the collection ---------- */
export class NqCollection{
  constructor(name, o={}){
    this.name = name; this.docs = []; this.validator = o.validator || null; this.indexes = [{name:'_id_', key:[['_id', 1]], unique:true}];
    this.sec = o.clock || 1765065600; /* 2025-12-07 00:00:00 UTC, so ids read sensibly */ this.n = 0; this.log = [];
  }
  _newId(){ this.n += 1; return nqOid(this.sec + this.n, this.n); }
  _checkUnique(doc, skip){
    for(const ix of this.indexes){
      if(!ix.unique) continue;
      const k = JSON.stringify(ix.key.map(([f])=> nqGet(doc, f) ?? null));
      for(const d of this.docs){ if(d===skip) continue; if(JSON.stringify(ix.key.map(([f])=> nqGet(d, f) ?? null))===k) throw new NqError('E11000 duplicate key error', `index ${ix.name} already has ${ix.key.map(([f])=> f + ': ' + JSON.stringify(nqGet(doc, f) ?? null)).join(', ')}`); }
    }
  }
  _validate(doc){ if(!this.validator) return; const why = nqValidate(doc, this.validator.$jsonSchema || this.validator); if(why.length) throw new NqError('DocumentValidationFailure', 'Document failed validation: ' + why.join('; ')); }
  insertOne(doc){
    const d = nqClone(doc); this._validate(d); if(d._id===undefined){ const id = this._newId(); const o = {_id:id}; Object.assign(o, d); this._checkUnique(o); this.docs.push(o); return {acknowledged:true, insertedId:id}; }
    this._checkUnique(d); this.docs.push(d); return {acknowledged:true, insertedId:d._id};
  }
  insertMany(docs){ const ids = []; for(const d of docs) ids.push(this.insertOne(d).insertedId); return {acknowledged:true, insertedIds:ids}; }
  find(filter, o={}){
    const plan = this.plan(filter || {}, o.sort);
    let rows = plan.rows.filter(d=> nqMatch(d, filter || {}));
    if(o.sort) rows = nqSort(rows, o.sort);
    if(o.skip) rows = rows.slice(o.skip);
    if(o.limit) rows = rows.slice(0, o.limit);
    return rows.map(d=> nqProject(d, o.projection));
  }
  findOne(filter, o={}){ return this.find(filter, {...o, limit:1})[0] || null; }
  countDocuments(filter){ return this.docs.filter(d=> nqMatch(d, filter || {})).length; }
  updateOne(filter, upd, o={}){ return this._update(filter, upd, o, true); }
  updateMany(filter, upd, o={}){ return this._update(filter, upd, o, false); }
  replaceOne(filter, doc, o={}){ if(Object.keys(doc).some(k=> k[0]==='$')) throw new Error('replaceOne takes a whole document, not operators'); return this._update(filter, doc, o, true); }
  _update(filter, upd, o, one){
    let matched = 0, modified = 0, upsertedId = null;
    for(let i=0;i<this.docs.length;i++){
      const d = this.docs[i]; if(!nqMatch(d, filter)) continue;
      matched++;
      const nd = nqApplyUpdate(d, upd, false, o.arrayFilters); this._validate(nd);
      if(!nqEq(nd, d)){ this._checkUnique(nd, d); this.docs[i] = nd; modified++; }
      if(one) break;
    }
    if(!matched && o.upsert){
      const base = {}; for(const [k, v] of Object.entries(filter || {})) if(k[0]!=='$' && !(v && typeof v==='object' && Object.keys(v).some(x=> x[0]==='$'))) nqSet(base, k, nqClone(v));
      const nd = nqApplyUpdate(base, upd, true); if(nd._id===undefined){ const id = this._newId(); const z = {_id:id}; Object.assign(z, nd); this._checkUnique(z); this.docs.push(z); upsertedId = id; } else { this._checkUnique(nd); this.docs.push(nd); upsertedId = nd._id; }
    }
    return {acknowledged:true, matchedCount:matched, modifiedCount:modified, upsertedId};
  }
  deleteOne(filter){ const i = this.docs.findIndex(d=> nqMatch(d, filter)); if(i < 0) return {acknowledged:true, deletedCount:0}; this.docs.splice(i, 1); return {acknowledged:true, deletedCount:1}; }
  deleteMany(filter){ const n = this.docs.length; this.docs = this.docs.filter(d=> !nqMatch(d, filter)); return {acknowledged:true, deletedCount:n - this.docs.length}; }
  createIndex(key, o={}){
    const k = Object.entries(key); const name = o.name || k.map(([f, d])=> f + '_' + d).join('_');
    if(this.indexes.some(x=> x.name===name)) return name;
    const ix = {name, key:k, unique:!!o.unique};
    if(ix.unique){ const seen = new Set(); for(const d of this.docs){ const s = JSON.stringify(k.map(([f])=> nqGet(d, f) ?? null)); if(seen.has(s)) throw new NqError('E11000 duplicate key error', `cannot build unique index ${name}: two documents share ${s}`); seen.add(s); } }
    this.indexes.push(ix); return name;
  }
  dropIndex(name){ if(name==='_id_') throw new Error('cannot drop the _id index'); this.indexes = this.indexes.filter(x=> x.name!==name); }
  /* index entries: one per (document, key tuple). An array value makes the index multikey: one entry per element. */
  entries(ix){
    const out = [];
    this.docs.forEach((d, pos)=>{
      let tuples = [[]];
      for(const [f] of ix.key){
        const v = nqGet(d, f), vals = Array.isArray(v) ? (v.length ? v : [undefined]) : [v];
        const nt = []; for(const t of tuples) for(const x of vals) nt.push([...t, x===undefined ? null : x]); tuples = nt;
      }
      const seen = new Set(); for(const t of tuples){ const s = JSON.stringify(t); if(seen.has(s)) continue; seen.add(s); out.push({k:t, pos}); }
    });
    out.sort((a, b)=>{ for(let i=0;i<ix.key.length;i++){ const c = nqCmp(a.k[i], b.k[i]) * ix.key[i][1]; if(c) return c; } return a.pos - b.pos; });
    return out;
  }
  /* choose how to read: which index (if any), and count what that costs */
  plan(filter, sort){
    const preds = nqPreds(filter);
    let best = null;
    for(const ix of this.indexes){
      let eq = 0, range = false, sortOk = false;
      for(const [f] of ix.key){ const p = preds[f]; if(p && p.eq!==undefined){ eq++; continue; } if(p && (p.lo || p.hi || p.in)) range = true; break; }
      if(sort){ const sk = Object.entries(sort); const rest = ix.key.slice(eq); sortOk = sk.every(([f, d], i)=> rest[i] && rest[i][0]===f && Math.abs(rest[i][1])===1); }
      const score = eq*4 + (range ? 2 : 0) + (sortOk ? 1 : 0);
      if(score > 0 && (!best || score > best.score)) best = {ix, eq, range, score};
    }
    if(!best){ return {stage:'COLLSCAN', index:null, keysExamined:0, docsExamined:this.docs.length, rows:this.docs.slice(), why: filter && Object.keys(filter).length ? 'No index starts with a field this filter pins, so every document is read.' : 'No filter: every document is read.'}; }
    /* walk the index entries that fall inside the bounds on the leading fields */
    const ix = best.ix, ents = this.entries(ix), lead = ix.key.slice(0, best.eq + (best.range ? 1 : 0)).map(([f])=> f);
    const inB = e => lead.every((f, i)=> nqBound(preds[f], e.k[i]));
    let keys = 0, first = -1, last = -1;
    for(let i=0;i<ents.length;i++){ if(inB(ents[i])){ if(first < 0) first = i; last = i; } }
    const pos = [], seen = new Set();
    if(first >= 0){ for(let i=first;i<=last;i++){ keys++; if(inB(ents[i]) && !seen.has(ents[i].pos)){ seen.add(ents[i].pos); pos.push(ents[i].pos); } } keys++; /* the key that ends the scan */ }
    else keys = 1;
    return {stage:'IXSCAN', index:ix.name, keysExamined:keys, docsExamined:pos.length, rows:pos.sort((a, b)=> a - b).map(p=> this.docs[p]), bounds:lead,
      why:`Index ${ix.name} pins ${lead.join(', ')} so only the matching part of the index is walked.`};
  }
  explain(filter, o={}){
    const p = this.plan(filter || {}, o.sort), n = this.find(filter, o).length;
    const sorted = !!o.sort && !(p.stage==='IXSCAN' && (()=>{ const ix = this.indexes.find(x=> x.name===p.index), preds = nqPreds(filter || {}); let eq = 0; for(const [f] of ix.key){ if(preds[f] && preds[f].eq!==undefined) eq++; else break; } return Object.entries(o.sort).every(([f], i)=> ix.key[eq + i] && ix.key[eq + i][0]===f); })());
    return {winningPlan: p.stage==='IXSCAN' ? {stage:'FETCH', inputStage:{stage:'IXSCAN', indexName:p.index}} : {stage:'COLLSCAN'}, inMemorySort:sorted,
      executionStats:{nReturned:n, totalKeysExamined:p.keysExamined, totalDocsExamined:p.docsExamined}, why:p.why};
  }
  aggregate(pipeline, db){ return nqAggregate(this.docs.map(nqClone), pipeline, db).out; }
}
/* a $jsonSchema subset: required, properties with bsonType, minimum, maximum, enum, minLength, and additionalProperties */
export const NQ_BSONTYPE = {string:'string', int:'number', long:'number', double:'number', number:'number', decimal:'number', object:'object', array:'array', bool:'bool', date:'date', objectId:'oid', null:'null'};
export function nqValidate(doc, sc, at){
  const out = []; at = at || '';
  (sc.required || []).forEach(f=>{ if(doc[f]===undefined) out.push(`${at}${f} is required`); });
  for(const [f, rule] of Object.entries(sc.properties || {})){
    const v = doc[f]; if(v===undefined) continue;
    const types = rule.bsonType ? [].concat(rule.bsonType) : null;
    if(types && !types.some(t=> NQ_BSONTYPE[t]===nqType(v) && !(t==='int' && !Number.isInteger(v)))) { out.push(`${at}${f} must be ${types.join(' or ')}`); continue; }
    if(rule.minimum!==undefined && v < rule.minimum) out.push(`${at}${f} must be at least ${rule.minimum}`);
    if(rule.maximum!==undefined && v > rule.maximum) out.push(`${at}${f} must be at most ${rule.maximum}`);
    if(rule.minLength!==undefined && typeof v==='string' && v.length < rule.minLength) out.push(`${at}${f} must have at least ${rule.minLength} characters`);
    if(rule.enum && !rule.enum.some(x=> nqEq(x, v))) out.push(`${at}${f} must be one of ${rule.enum.join(', ')}`);
    if(nqType(v)==='object' && (rule.properties || rule.required)) out.push(...nqValidate(v, rule, at + f + '.'));
  }
  if(sc.additionalProperties===false){ const ok = new Set(['_id', ...Object.keys(sc.properties || {})]); Object.keys(doc).forEach(f=>{ if(!ok.has(f)) out.push(`${at}${f} is not an allowed field`); }); }
  return out;
}
export class NqError extends Error{ constructor(code, msg){ super(code + ': ' + msg); this.code = code; } }

/* per-field bounds a filter implies, for the planner: {eq}, {lo,hi}, or {in:[…]} */
export function nqPreds(filter){
  const out = {};
  for(const [k, v] of Object.entries(filter || {})){
    if(k==='$and'){ v.forEach(f=> Object.assign(out, nqPreds(f))); continue; }
    if(k[0]==='$') continue;
    if(v && typeof v==='object' && !Array.isArray(v) && !(v instanceof Date) && !(v instanceof RegExp) && !v.$oid && Object.keys(v).some(x=> x[0]==='$')){
      const p = {};
      if('$eq' in v) p.eq = v.$eq;
      if('$in' in v) p.in = v.$in;
      if('$gt' in v) p.lo = [v.$gt, false]; if('$gte' in v) p.lo = [v.$gte, true];
      if('$lt' in v) p.hi = [v.$lt, false]; if('$lte' in v) p.hi = [v.$lte, true];
      if(Object.keys(p).length) out[k] = p;
    } else if(!(v instanceof RegExp)) out[k] = {eq:v};
  }
  return out;
}
export function nqBound(p, x){
  if(!p) return true;
  if(p.eq!==undefined) return nqEq(x, p.eq);
  if(p.in) return p.in.some(y=> nqEq(x, y));
  if(p.lo){ if(!nqComparable(x, p.lo[0])) return false; const c = nqCmp(x, p.lo[0]); if(c < 0 || (c===0 && !p.lo[1])) return false; }
  if(p.hi){ if(!nqComparable(x, p.hi[0])) return false; const c = nqCmp(x, p.hi[0]); if(c > 0 || (c===0 && !p.hi[1])) return false; }
  return true;
}
export function nqSort(rows, sort){
  const ks = Object.entries(sort);
  return rows.map((d, i)=> [d, i]).sort((a, b)=>{
    for(const [f, dir] of ks){
      const va = nqSortKey(nqGet(a[0], f), dir), vb = nqSortKey(nqGet(b[0], f), dir);
      const c = nqCmp(va, vb); if(c) return c*dir;
    }
    return a[1] - b[1];
  }).map(x=> x[0]);
}
/* an array sorts by its smallest element ascending, largest descending (as MongoDB does) */
export function nqSortKey(v, dir){ if(v===undefined) return null; if(!Array.isArray(v)) return v; if(!v.length) return undefined; return v.reduce((m, x)=> (nqCmp(x, m)*dir < 0 ? x : m)); }

/* ---------- aggregation: returns the output and what each stage passed on (the lesson animates this) ---------- */
export function nqAggregate(docs, pipeline, db){
  let cur = docs; const stages = [];
  for(const st of pipeline){
    const [op] = Object.keys(st), arg = st[op], before = cur.length;
    switch(op){
      case '$match': cur = cur.filter(d=> nqMatch(d, arg)); break;
      case '$project': cur = cur.map(d=> nqProject(d, arg)); break;
      case '$addFields': case '$set': cur = cur.map(d=>{ const o = nqClone(d); for(const [k, e] of Object.entries(arg)) nqSet(o, k, nqExpr(e, d)); return o; }); break;
      case '$unset': cur = cur.map(d=>{ const o = nqClone(d); (Array.isArray(arg) ? arg : [arg]).forEach(k=> nqUnset(o, k)); return o; }); break;
      case '$sort': cur = nqSort(cur, arg); break;
      case '$limit': cur = cur.slice(0, arg); break;
      case '$skip': cur = cur.slice(arg); break;
      case '$count': cur = cur.length ? [{[arg]:cur.length}] : []; break;
      case '$unwind': {
        const o = typeof arg==='string' ? {path:arg} : arg, f = o.path.slice(1), out = [];
        for(const d of cur){ const v = nqGet(d, f);
          if(Array.isArray(v) && v.length){ v.forEach((x, i)=>{ const c = nqClone(d); nqSet(c, f, nqClone(x)); if(o.includeArrayIndex) c[o.includeArrayIndex] = i; out.push(c); }); }
          else if(v!==undefined && v!==null && !Array.isArray(v)){ out.push(nqClone(d)); }
          else if(o.preserveNullAndEmptyArrays){ const c = nqClone(d); if(Array.isArray(v)) nqUnset(c, f); out.push(c); } }
        cur = out; break;
      }
      case '$group': {
        const groups = new Map(), order = [];
        for(const d of cur){
          const id = nqExpr(arg._id, d); const key = JSON.stringify(nqCanon(id ?? null));
          if(!groups.has(key)){ groups.set(key, {id: id===undefined ? null : id, docs:[]}); order.push(key); }
          groups.get(key).docs.push(d);
        }
        cur = order.map(key=>{ const g = groups.get(key), o = {_id:g.id};
          for(const [f, acc] of Object.entries(arg)){ if(f==='_id') continue; o[f] = nqAcc(acc, g.docs); }
          return o; });
        break;
      }
      case '$sortByCount': {
        const r = nqAggregate(cur, [{$group:{_id:arg, count:{$sum:1}}}, {$sort:{count:-1}}]).out; cur = r; break;
      }
      case '$lookup': {
        if(!db || !db[arg.from]) throw new Error(`$lookup: no collection named ${arg.from}`);
        const other = db[arg.from].docs || db[arg.from];
        cur = cur.map(d=>{ const o = nqClone(d), v = nqGet(d, arg.localField); const vals = Array.isArray(v) ? v : [v ?? null];
          o[arg.as] = other.filter(x=>{ const w = nqGet(x, arg.foreignField); const ws = Array.isArray(w) ? w : [w ?? null]; return vals.some(a=> ws.some(b=> nqEq(a, b))); }).map(nqClone); return o; });
        break;
      }
      default: throw new Error('Unsupported pipeline stage ' + op);
    }
    stages.push({op, arg, in:before, out:cur.length, docs:cur.map(nqClone)});
  }
  return {out:cur, stages};
}
/* group keys compare by value with object fields in order, as MongoDB does */
export function nqCanon(v){ if(v instanceof Date) return {$date:v.toISOString()}; if(Array.isArray(v)) return v.map(nqCanon); if(v && typeof v==='object'){ const o = {}; for(const k of Object.keys(v)) o[k] = nqCanon(v[k]); return o; } return v; }
export function nqAcc(acc, docs){
  const [op] = Object.keys(acc), e = acc[op];
  const vals = docs.map(d=> nqExpr(e, d));
  switch(op){
    case '$sum': return vals.reduce((s, x)=> s + (typeof x==='number' ? x : 0), 0);
    case '$count': return docs.length;
    case '$avg': { const n = vals.filter(x=> typeof x==='number'); return n.length ? n.reduce((s, x)=> s + x, 0) / n.length : null; }
    case '$min': { const n = vals.filter(x=> x!=null); return n.length ? n.reduce((m, x)=> nqCmp(x, m) < 0 ? x : m) : null; }
    case '$max': { const n = vals.filter(x=> x!=null); return n.length ? n.reduce((m, x)=> nqCmp(x, m) > 0 ? x : m) : null; }
    case '$push': return vals.filter(x=> x!==undefined);
    case '$addToSet': { const out = []; for(const x of vals) if(x!==undefined && !out.some(y=> nqEq(x, y))) out.push(x); return out; }
    case '$first': return vals[0] ?? null;
    case '$last': return vals[vals.length - 1] ?? null;
    default: throw new Error('Unsupported accumulator ' + op);
  }
}

/* ---------- BSON (spec 1.1): exact bytes for the BSON lesson ---------- */
export function nqUtf8(s){ return typeof TextEncoder!=='undefined' ? [...new TextEncoder().encode(s)] : [...Buffer.from(s, 'utf8')]; }
export function nqBson(doc){
  const out = [];
  const i32 = n => [n & 255, (n>>8) & 255, (n>>16) & 255, (n>>>24) & 255];
  const i64 = n => { const lo = Number(BigInt.asUintN(32, BigInt(n))), hi = Number(BigInt.asUintN(32, BigInt(n) >> 32n)); return [...i32(lo), ...i32(hi)]; };
  const f64 = x => { const b = new DataView(new ArrayBuffer(8)); b.setFloat64(0, x, true); return [...new Uint8Array(b.buffer)]; };
  const cstr = s => [...nqUtf8(s), 0];
  /* parts: [{field, type, bytes:[…]}] so the lesson can colour each element */
  const enc = (d, parts)=>{
    const body = [];
    for(const [k, v] of Object.entries(d)){
      if(v===undefined) continue;
      let t, b;
      if(v===null){ t = 0x0A; b = []; }
      else if(typeof v==='boolean'){ t = 0x08; b = [v ? 1 : 0]; }
      else if(typeof v==='number'){ if(Number.isInteger(v) && v >= -2147483648 && v <= 2147483647){ t = 0x10; b = i32(v); } else if(Number.isInteger(v) && Math.abs(v) <= Number.MAX_SAFE_INTEGER){ t = 0x12; b = i64(v); } else { t = 0x01; b = f64(v); } }
      else if(typeof v==='string'){ const s = nqUtf8(v); t = 0x02; b = [...i32(s.length + 1), ...s, 0]; }
      else if(v instanceof Date){ t = 0x09; b = i64(v.getTime()); }
      else if(v && v.$oid){ t = 0x07; b = v.$oid.match(/../g).map(h=> parseInt(h, 16)); }
      else if(Array.isArray(v)){ t = 0x04; const o = {}; v.forEach((x, i)=> o[i] = x); b = enc(o, null); }
      else { t = 0x03; b = enc(v, null); }
      const el = [t, ...cstr(k), ...b];
      if(parts) parts.push({field:k, type:t, bytes:el});
      body.push(...el);
    }
    const total = 4 + body.length + 1;
    return [...i32(total), ...body, 0];
  };
  const parts = [];
  const bytes = enc(doc, parts);
  return {bytes, parts, size:bytes.length};
}
export const NQ_BSON_TYPE = {1:'double', 2:'string', 3:'embedded document', 4:'array', 7:'ObjectId', 8:'boolean', 9:'UTC datetime', 10:'null', 16:'int32', 18:'int64'};

/* ---------- reading what a learner types: mongosh-style JavaScript object syntax, without eval ----------
   Accepts {a: 1, "b.c": {$gt: 2}, tags: ["x"], d: ISODate("2025-01-02"), _id: ObjectId("…"), re: /ab/i}. */
export function nqParse(src){
  let i = 0; const s = String(src);
  const ws = ()=>{ while(i < s.length){ if(/\s/.test(s[i])) i++; else if(s[i]==='/' && s[i+1]==='/'){ while(i < s.length && s[i]!=='\n') i++; } else break; } };
  const err = m => { throw new NqError('Syntax', m + ' at character ' + (i + 1)); };
  const val = ()=>{
    ws(); const c = s[i];
    if(c==='{'){ i++; const o = {}; ws(); if(s[i]==='}'){ i++; return o; }
      for(;;){ ws(); let k;
        if(s[i]==='"' || s[i]==="'") k = str(); else { const m = s.slice(i).match(/^[$A-Za-z_][\w$.]*/); if(!m) err('Expected a field name'); k = m[0]; i += k.length; }
        ws(); if(s[i]!==':') err(`Expected ":" after ${k}`); i++; o[k] = val(); ws();
        if(s[i]===','){ i++; ws(); if(s[i]==='}'){ i++; return o; } continue; } if(s[i]==='}'){ i++; return o; } err('Expected "," or "}"'); } }
    if(c==='['){ i++; const a = []; ws(); if(s[i]===']'){ i++; return a; }
      for(;;){ a.push(val()); ws(); if(s[i]===','){ i++; ws(); if(s[i]===']'){ i++; return a; } continue; } if(s[i]===']'){ i++; return a; } err('Expected "," or "]"'); } }
    if(c==='"' || c==="'") return str();
    if(c==='/'){ const m = s.slice(i).match(/^\/((?:\\.|[^\/\\])+)\/([gimsuy]*)/); if(!m) err('Bad regular expression'); i += m[0].length; return new RegExp(m[1], m[2]); }
    let m;
    if((m = s.slice(i).match(/^-?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?/))){ i += m[0].length; return +m[0]; }
    if((m = s.slice(i).match(/^(true|false|null)\b/))){ i += m[0].length; return m[1]==='null' ? null : m[1]==='true'; }
    if((m = s.slice(i).match(/^(?:new\s+)?(ISODate|Date)\(\s*(["'])([^"']*)\2\s*\)/))){ i += m[0].length; const d = new Date(m[3]); if(isNaN(d)) err('Bad date'); return d; }
    if((m = s.slice(i).match(/^ObjectId\(\s*(["'])([0-9a-fA-F]{24})\1\s*\)/))){ i += m[0].length; return {$oid:m[2].toLowerCase()}; }
    if((m = s.slice(i).match(/^(NumberInt|NumberLong|NumberDecimal|Int32|Long)\(\s*["']?(-?[\d.]+)["']?\s*\)/))){ i += m[0].length; return +m[2]; }
    err('Unexpected ' + (c ? `"${c}"` : 'end of input'));
  };
  const str = ()=>{ const q = s[i++]; let o = ''; while(i < s.length && s[i]!==q){ if(s[i]==='\\'){ const n = s[i+1]; o += n==='n' ? '\n' : n==='t' ? '\t' : n; i += 2; } else o += s[i++]; } if(s[i]!==q) err('Unclosed string'); i++; return o; };
  const v = val(); ws(); if(i < s.length) err('Unexpected text after the value');
  return v;
}
/* show values the way mongosh prints them */
export function nqShow(v, ind, d){
  ind = ind==null ? 2 : ind; d = d || 0;
  const pad = n => ' '.repeat(n*ind);
  if(v===undefined) return 'undefined';
  if(v===null) return 'null';
  if(v instanceof Date) return `ISODate("${v.toISOString()}")`;
  if(v instanceof RegExp) return String(v);
  if(v && v.$oid) return `ObjectId("${v.$oid}")`;
  if(typeof v==='string') return `'${v.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
  if(typeof v!=='object') return String(v);
  if(Array.isArray(v)){ if(!v.length) return '[]'; const flat = v.every(x=> x===null || typeof x!=='object'); if(flat && ind) { const one = '[ ' + v.map(x=> nqShow(x, ind, d + 1)).join(', ') + ' ]'; if(one.length < 60) return one; } return ind ? '[\n' + v.map(x=> pad(d + 1) + nqShow(x, ind, d + 1)).join(',\n') + '\n' + pad(d) + ']' : '[' + v.map(x=> nqShow(x, 0)).join(', ') + ']'; }
  const ks = Object.keys(v); if(!ks.length) return '{}';
  const key = k => /^[A-Za-z_$][\w$]*$/.test(k) ? k : `'${k}'`;
  if(!ind) return '{ ' + ks.map(k=> key(k) + ': ' + nqShow(v[k], 0)).join(', ') + ' }';
  const one = '{ ' + ks.map(k=> key(k) + ': ' + nqShow(v[k], 0)).join(', ') + ' }';
  if(one.length <= 64) return one;
  return '{\n' + ks.map(k=> pad(d + 1) + key(k) + ': ' + nqShow(v[k], ind, d + 1)).join(',\n') + '\n' + pad(d) + '}';
}
