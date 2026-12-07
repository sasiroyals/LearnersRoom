/* 40-nosql-1-redis.js: a model of a Redis server for the NoSQL module's Redis lessons, playground and problems.

   It is an educational model written for Learners Room, not Redis. Commands follow the Redis 7 documentation, and
   tests/nosql/redis.test.py replays thousands of random command sequences against a real redis-server 7.0 and
   compares every reply.

   What is modelled faithfully: command replies and errors for the commands below, key expiry (lazy on access plus an
   active sweep that samples keys with a TTL, as Redis does), maxmemory eviction with the documented policies, Redis's
   sampled LRU (maxmemory-samples) and its logarithmic LFU counter with decay.
   What is simplified: memory use. Redis's real per-key overhead depends on the encoding and the allocator; this model
   counts the bytes of keys and values plus a fixed 50-byte overhead per key, and says so wherever memory is shown.
   Time is a logical clock in milliseconds that the lessons move forward, so a run can be replayed exactly. */

const NQ_R_OVERHEAD = 50;
class NqRedisError extends Error{}
const nqRInt = s => { if(!/^-?\d+$/.test(String(s))) throw new NqRedisError('ERR value is not an integer or out of range'); const n = Number(s); if(!Number.isSafeInteger(n)) throw new NqRedisError('ERR value is not an integer or out of range'); return n; };
const nqRFloat = s => { const t = String(s).toLowerCase(); if(t==='+inf' || t==='inf') return Infinity; if(t==='-inf') return -Infinity; if(!/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(String(s))) throw new NqRedisError('ERR value is not a valid float'); return Number(s); };
/* scores print the way Redis prints them: integers without a decimal point, other values with up to 17 significant digits */
function nqRScore(x){ if(x===Infinity) return 'inf'; if(x===-Infinity) return '-inf'; if(Number.isInteger(x) && Math.abs(x) < 1e17) return String(x); let s = String(+x.toPrecision(17)); if(/e/.test(s)) s = x.toPrecision(17).replace(/\.?0+e/, 'e'); return s; }
function nqGlob(p){ return new RegExp('^' + String(p).replace(/[.+^${}()|\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$'); }

class NqRedis{
  constructor(o={}){
    this.db = new Map();      /* key -> {type, v, exp (ms or 0), lru (ms), lfu (counter), ldt (minutes)} */
    this.now = o.now || 0;
    this.maxmemory = o.maxmemory || 0;
    this.policy = o.policy || 'noeviction';
    this.samples = o.samples || 5;
    this.sampled = o.sampled!==false;           /* true: Redis's sampled approximation; false: exact */
    this.lfuLogFactor = o.lfuLogFactor ?? 10; this.lfuDecay = o.lfuDecay ?? 1;
    let s = o.seed || 12345; this.rand = ()=>{ s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 1e9) / 1e9; };
    this.stats = {hits:0, misses:0, evicted:0, expired:0, cmds:0};
    this.events = [];          /* what happened, for the scene: {t:'evict'|'expire'|'hit'|'miss'|'write', key} */
    this.pool = [];
  }
  tick(ms){ this.now += ms; this.activeExpire(); }
  /* ---------- memory (a stated approximation) ---------- */
  sizeOf(key, e){
    const b = x => typeof TextEncoder!=='undefined' ? new TextEncoder().encode(String(x)).length : Buffer.byteLength(String(x));
    let n = NQ_R_OVERHEAD + b(key);
    if(e.type==='string') n += b(e.v);
    else if(e.type==='list') e.v.forEach(x=> n += b(x) + 8);
    else if(e.type==='set') e.v.forEach(x=> n += b(x) + 8);
    else if(e.type==='hash') e.v.forEach((x, k)=> n += b(k) + b(x) + 16);
    else if(e.type==='zset') e.v.forEach((x, k)=> n += b(k) + 24);
    return n;
  }
  used(){ let n = 0; this.db.forEach((e, k)=> n += this.sizeOf(k, e)); return n; }
  /* ---------- expiry ---------- */
  expired(e){ return e.exp && e.exp <= this.now; }
  look(key, touch){
    const e = this.db.get(key);
    if(!e) return null;
    if(this.expired(e)){ this.db.delete(key); this.stats.expired++; this.events.push({t:'expire', key, lazy:true}); return null; }
    if(touch!==false) this.touch(e);
    return e;
  }
  touch(e){
    e.lru = this.now;
    /* LFU: decay by elapsed minutes, then a logarithmic increment (Redis's LFUDecrAndReturn and LFULogIncr) */
    const mins = Math.floor(this.now / 60000), el = mins - (e.ldt || 0);
    if(this.lfuDecay && el > 0){ const periods = Math.floor(el / this.lfuDecay); e.lfu = Math.max(0, e.lfu - periods); }
    if(e.lfu < 255){ const base = Math.max(0, e.lfu - 5), p = 1 / (base*this.lfuLogFactor + 1); if(this.rand() < p) e.lfu++; }
    e.ldt = mins;
  }
  activeExpire(){
    /* Redis samples 20 keys that have a TTL, deletes the expired ones, and repeats while more than 25% were expired */
    for(let round=0; round<16; round++){
      const vol = [...this.db.entries()].filter(([, e])=> e.exp);
      if(!vol.length) return;
      const pick = []; for(let i=0;i<Math.min(20, vol.length);i++) pick.push(vol[Math.floor(this.rand()*vol.length)]);
      let gone = 0; const seen = new Set();
      for(const [k, e] of pick){ if(seen.has(k)) continue; seen.add(k); if(this.expired(e) && this.db.get(k)===e){ this.db.delete(k); this.stats.expired++; gone++; this.events.push({t:'expire', key:k}); } }
      if(gone <= seen.size/4) return;
    }
  }
  setEntry(key, type, v, keepExp){
    const old = this.db.get(key);
    const e = {type, v, exp: keepExp && old ? old.exp : 0, lru:this.now, lfu: old ? old.lfu : 5, ldt: Math.floor(this.now / 60000)};
    this.db.set(key, e); return e;
  }
  need(key, type){
    const e = this.look(key);
    if(e && e.type!==type) throw new NqRedisError('WRONGTYPE Operation against a key holding the wrong kind of value');
    return e;
  }
  /* ---------- eviction ---------- */
  evictIfNeeded(){
    if(!this.maxmemory) return true;
    while(this.used() > this.maxmemory){
      if(this.policy==='noeviction') return false;
      const victim = this.chooseVictim();
      if(victim==null) return false;
      this.db.delete(victim); this.stats.evicted++; this.events.push({t:'evict', key:victim, policy:this.policy});
    }
    return true;
  }
  chooseVictim(){
    const vol = this.policy.startsWith('volatile');
    let keys = [...this.db.keys()].filter(k=> !vol || this.db.get(k).exp);
    if(!keys.length) return null;
    if(this.policy.endsWith('random')) return keys[Math.floor(this.rand()*keys.length)];
    const score = k => { const e = this.db.get(k);
      if(this.policy.endsWith('lru')) return this.now - e.lru;            /* idle time: higher is a better victim */
      if(this.policy.endsWith('lfu')) return 255 - e.lfu;
      if(this.policy==='volatile-ttl') return -(e.exp);                    /* soonest to expire first */
      return 0; };
    if(!this.sampled){ let best = keys[0]; for(const k of keys) if(score(k) > score(best)) best = k; return best; }
    /* Redis samples maxmemory-samples keys and keeps the best candidates in a small pool across rounds */
    const sample = []; for(let i=0;i<Math.min(this.samples, keys.length);i++) sample.push(keys[Math.floor(this.rand()*keys.length)]);
    this.pool = [...new Set([...this.pool.filter(k=> this.db.has(k) && (!vol || this.db.get(k).exp)), ...sample])].sort((a, b)=> score(b) - score(a)).slice(0, 16);
    this.lastSample = sample;
    return this.pool.shift();
  }
  /* ---------- commands ---------- */
  exec(argv){
    if(typeof argv==='string') argv = nqRSplit(argv);
    if(!argv.length) throw new NqRedisError('ERR empty command');
    this.stats.cmds++;
    const cmd = argv[0].toUpperCase(), a = argv.slice(1), f = NQ_R_CMDS[cmd];
    if(!f) throw new NqRedisError(`ERR unknown command '${argv[0]}', with args beginning with: ${a.slice(0, 3).map(x=> `'${x}'`).join(' ')}${a.length ? ' ' : ''}`);
    if(f.arity && (f.arity > 0 ? a.length!==f.arity - 1 : a.length < -f.arity - 1)) throw new NqRedisError(`ERR wrong number of arguments for '${cmd.toLowerCase()}' command`);
    if(f.write && this.maxmemory && !this.evictIfNeeded() && f.grows) throw new NqRedisError("OOM command not allowed when used memory > 'maxmemory'.");
    const r = f.run.call(this, a, cmd);
    if(f.write) this.evictIfNeeded();
    return r;
  }
  run(line){ try{ return {ok:true, v:this.exec(line)}; }catch(e){ if(e instanceof NqRedisError) return {ok:false, err:e.message}; throw e; } }
}
/* split a command line the way redis-cli does: spaces separate words, quotes group them */
function nqRSplit(line){
  const out = []; let i = 0; const s = String(line);
  while(i < s.length){
    while(i < s.length && /\s/.test(s[i])) i++;
    if(i >= s.length) break;
    if(s[i]==='"' || s[i]==="'"){ const q = s[i++]; let w = ''; while(i < s.length && s[i]!==q){ if(s[i]==='\\' && q==='"'){ const n = s[i+1]; w += n==='n' ? '\n' : n==='t' ? '\t' : n; i += 2; } else w += s[i++]; } if(s[i]!==q) throw new NqRedisError('ERR unbalanced quotes in request'); i++; out.push(w); }
    else { let w = ''; while(i < s.length && !/\s/.test(s[i])) w += s[i++]; out.push(w); }
  }
  return out;
}
/* reply in redis-cli's text form */
function nqRShow(r, ind){
  ind = ind || '';
  if(r===null || r===undefined) return '(nil)';
  if(typeof r==='number') return '(integer) ' + r;
  if(r && r.status) return r.status;
  if(Array.isArray(r)){ if(!r.length) return '(empty array)'; const w = String(r.length).length; return r.map((x, i)=> (i ? ind : '') + String(i + 1).padStart(w) + ') ' + nqRShow(x, ind + ' '.repeat(w + 2))).join('\n'); }
  return JSON.stringify(String(r));
}
const NQ_OK = {status:'OK'};
const nqRange = (len, s, e)=>{ let a = nqRInt(s), b = nqRInt(e); if(a < 0) a += len; if(b < 0) b += len; a = Math.max(0, a); b = Math.min(len - 1, b); return [a, b]; };
const nqZsorted = z => [...z.entries()].sort((x, y)=> x[1] - y[1] || (x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : 0));
function nqZBound(s){ s = String(s); if(s[0]==='(') return {v:nqRFloat(s.slice(1)), open:true}; return {v:nqRFloat(s), open:false}; }
const nqInB = (x, lo, hi)=> (lo.open ? x > lo.v : x >= lo.v) && (hi.open ? x < hi.v : x <= hi.v);
const NQ_R_CMDS = {
  PING:{arity:-1, run(a){ return a.length ? a[0] : {status:'PONG'}; }},
  GET:{arity:2, run([k]){ const e = this.need(k, 'string'); if(e){ this.stats.hits++; this.events.push({t:'hit', key:k}); return e.v; } this.stats.misses++; this.events.push({t:'miss', key:k}); return null; }},
  SET:{arity:-3, write:true, grows:true, run([k, v, ...o]){
    let ex = 0, nx = false, xx = false, keep = false, get = false;
    for(let i=0;i<o.length;i++){ const w = o[i].toUpperCase();
      if(w==='EX' || w==='PX' || w==='EXAT' || w==='PXAT'){ if(ex || keep || i + 1 >= o.length) throw new NqRedisError('ERR syntax error'); const n = nqRInt(o[++i]); if(n <= 0) throw new NqRedisError("ERR invalid expire time in 'set' command"); ex = w==='EX' ? this.now + n*1000 : w==='PX' ? this.now + n : w==='EXAT' ? n*1000 : n; }
      else if(w==='NX'){ if(xx) throw new NqRedisError('ERR syntax error'); nx = true; } else if(w==='XX'){ if(nx) throw new NqRedisError('ERR syntax error'); xx = true; }
      else if(w==='KEEPTTL'){ if(ex) throw new NqRedisError('ERR syntax error'); keep = true; } else if(w==='GET') get = true; else throw new NqRedisError('ERR syntax error'); }
    const old = this.look(k, false);
    if(get && old && old.type!=='string') throw new NqRedisError('WRONGTYPE Operation against a key holding the wrong kind of value');
    const prev = get ? (old ? old.v : null) : undefined;
    if((nx && old) || (xx && !old)) return get ? prev : null;
    const e = this.setEntry(k, 'string', String(v), keep); if(ex) e.exp = ex;
    this.events.push({t:'write', key:k});
    return get ? prev : NQ_OK; }},
  SETNX:{arity:3, write:true, grows:true, run([k, v]){ if(this.look(k, false)) return 0; this.setEntry(k, 'string', String(v)); this.events.push({t:'write', key:k}); return 1; }},
  SETEX:{arity:4, write:true, grows:true, run([k, s, v]){ const n = nqRInt(s); if(n <= 0) throw new NqRedisError("ERR invalid expire time in 'setex' command"); const e = this.setEntry(k, 'string', String(v)); e.exp = this.now + n*1000; this.events.push({t:'write', key:k}); return NQ_OK; }},
  MSET:{arity:-3, write:true, grows:true, run(a){ if(a.length % 2) throw new NqRedisError("ERR wrong number of arguments for 'mset' command"); for(let i=0;i<a.length;i+=2){ this.setEntry(a[i], 'string', String(a[i+1])); this.events.push({t:'write', key:a[i]}); } return NQ_OK; }},
  MGET:{arity:-2, run(a){ return a.map(k=>{ const e = this.look(k); if(e && e.type==='string'){ this.stats.hits++; return e.v; } this.stats.misses++; return null; }); }},
  GETDEL:{arity:2, write:true, run([k]){ const e = this.need(k, 'string'); if(!e) return null; this.db.delete(k); return e.v; }},
  APPEND:{arity:3, write:true, grows:true, run([k, v]){ const e = this.need(k, 'string'); if(e){ e.v += v; return e.v.length; } this.setEntry(k, 'string', String(v)); return String(v).length; }},
  STRLEN:{arity:2, run([k]){ const e = this.need(k, 'string'); return e ? new TextEncoder().encode(e.v).length : 0; }},
  INCR:{arity:2, write:true, grows:true, run([k]){ return NQ_R_CMDS.INCRBY.run.call(this, [k, '1']); }},
  DECR:{arity:2, write:true, grows:true, run([k]){ return NQ_R_CMDS.INCRBY.run.call(this, [k, '-1']); }},
  DECRBY:{arity:3, write:true, grows:true, run([k, n]){ return NQ_R_CMDS.INCRBY.run.call(this, [k, String(-nqRInt(n))]); }},
  INCRBY:{arity:3, write:true, grows:true, run([k, n]){ const d = nqRInt(n), e = this.need(k, 'string'); const cur = e ? nqRInt(e.v) : 0; const v = cur + d; if(!Number.isSafeInteger(v)) throw new NqRedisError('ERR increment or decrement would overflow');
    if(e){ e.v = String(v); } else this.setEntry(k, 'string', String(v)); this.events.push({t:'write', key:k}); return v; }},
  DEL:{arity:-2, write:true, run(a){ let n = 0; for(const k of a){ if(this.look(k, false)){ this.db.delete(k); n++; this.events.push({t:'del', key:k}); } } return n; }},
  UNLINK:{arity:-2, write:true, run(a){ return NQ_R_CMDS.DEL.run.call(this, a); }},
  EXISTS:{arity:-2, run(a){ return a.filter(k=> this.look(k, false)).length; }},
  TYPE:{arity:2, run([k]){ const e = this.look(k, false); return {status: e ? e.type : 'none'}; }},
  KEYS:{arity:2, run([p]){ const re = nqGlob(p); return [...this.db.keys()].filter(k=> this.look(k, false) && re.test(k)); }},
  DBSIZE:{arity:1, run(){ return [...this.db.keys()].filter(k=> this.look(k, false)).length; }},
  FLUSHALL:{arity:-1, write:true, run(){ this.db.clear(); return NQ_OK; }},
  EXPIRE:{arity:-3, write:true, run([k, s, ...o]){ return nqRSetExp.call(this, k, this.now + nqRInt(s)*1000, o); }},
  PEXPIRE:{arity:-3, write:true, run([k, s, ...o]){ return nqRSetExp.call(this, k, this.now + nqRInt(s), o); }},
  EXPIREAT:{arity:-3, write:true, run([k, s, ...o]){ return nqRSetExp.call(this, k, nqRInt(s)*1000, o); }},
  TTL:{arity:2, run([k]){ const e = this.look(k, false); if(!e) return -2; if(!e.exp) return -1; return Math.round((e.exp - this.now) / 1000); }},
  PTTL:{arity:2, run([k]){ const e = this.look(k, false); if(!e) return -2; if(!e.exp) return -1; return e.exp - this.now; }},
  PERSIST:{arity:2, write:true, run([k]){ const e = this.look(k, false); if(!e || !e.exp) return 0; e.exp = 0; return 1; }},
  /* lists */
  LPUSH:{arity:-3, write:true, grows:true, run([k, ...v]){ let e = this.need(k, 'list'); if(!e) e = this.setEntry(k, 'list', []); v.forEach(x=> e.v.unshift(String(x))); this.events.push({t:'write', key:k}); return e.v.length; }},
  RPUSH:{arity:-3, write:true, grows:true, run([k, ...v]){ let e = this.need(k, 'list'); if(!e) e = this.setEntry(k, 'list', []); v.forEach(x=> e.v.push(String(x))); this.events.push({t:'write', key:k}); return e.v.length; }},
  LPOP:{arity:-2, write:true, run([k, c]){ return nqRPop.call(this, k, c, true); }},
  RPOP:{arity:-2, write:true, run([k, c]){ return nqRPop.call(this, k, c, false); }},
  LLEN:{arity:2, run([k]){ const e = this.need(k, 'list'); return e ? e.v.length : 0; }},
  LRANGE:{arity:4, run([k, s, t]){ const e = this.need(k, 'list'); if(!e) return []; const [a, b] = nqRange(e.v.length, s, t); return a > b ? [] : e.v.slice(a, b + 1); }},
  LINDEX:{arity:3, run([k, i]){ const e = this.need(k, 'list'); if(!e) return null; let n = nqRInt(i); if(n < 0) n += e.v.length; return e.v[n] ?? null; }},
  LTRIM:{arity:4, write:true, run([k, s, t]){ const e = this.need(k, 'list'); if(!e) return NQ_OK; const [a, b] = nqRange(e.v.length, s, t); e.v = a > b ? [] : e.v.slice(a, b + 1); if(!e.v.length) this.db.delete(k); return NQ_OK; }},
  /* sets */
  SADD:{arity:-3, write:true, grows:true, run([k, ...m]){ let e = this.need(k, 'set'); if(!e) e = this.setEntry(k, 'set', new Set()); let n = 0; m.forEach(x=>{ if(!e.v.has(x)){ e.v.add(String(x)); n++; } }); this.events.push({t:'write', key:k}); return n; }},
  SREM:{arity:-3, write:true, run([k, ...m]){ const e = this.need(k, 'set'); if(!e) return 0; let n = 0; m.forEach(x=>{ if(e.v.delete(x)) n++; }); if(!e.v.size) this.db.delete(k); return n; }},
  SMEMBERS:{arity:2, run([k]){ const e = this.need(k, 'set'); return e ? [...e.v] : []; }},
  SISMEMBER:{arity:3, run([k, m]){ const e = this.need(k, 'set'); return e && e.v.has(m) ? 1 : 0; }},
  SCARD:{arity:2, run([k]){ const e = this.need(k, 'set'); return e ? e.v.size : 0; }},
  SINTER:{arity:-2, run(ks){ const sets = ks.map(k=>{ const e = this.need(k, 'set'); return e ? e.v : new Set(); }); return [...sets[0]].filter(x=> sets.every(s=> s.has(x))); }},
  SUNION:{arity:-2, run(ks){ const o = new Set(); ks.forEach(k=>{ const e = this.need(k, 'set'); if(e) e.v.forEach(x=> o.add(x)); }); return [...o]; }},
  SDIFF:{arity:-2, run(ks){ const sets = ks.map(k=>{ const e = this.need(k, 'set'); return e ? e.v : new Set(); }); return [...sets[0]].filter(x=> sets.slice(1).every(s=> !s.has(x))); }},
  /* hashes */
  HSET:{arity:-4, write:true, grows:true, run([k, ...fv]){ if(fv.length % 2) throw new NqRedisError("ERR wrong number of arguments for 'hset' command"); let e = this.need(k, 'hash'); if(!e) e = this.setEntry(k, 'hash', new Map()); let n = 0; for(let i=0;i<fv.length;i+=2){ if(!e.v.has(fv[i])) n++; e.v.set(fv[i], String(fv[i+1])); } this.events.push({t:'write', key:k}); return n; }},
  HGET:{arity:3, run([k, f]){ const e = this.need(k, 'hash'); const v = e ? e.v.get(f) : undefined; if(v!==undefined){ this.stats.hits++; return v; } this.stats.misses++; return null; }},
  HMGET:{arity:-3, run([k, ...fs]){ const e = this.need(k, 'hash'); return fs.map(f=> e && e.v.has(f) ? e.v.get(f) : null); }},
  HGETALL:{arity:2, run([k]){ const e = this.need(k, 'hash'); if(!e) return []; const o = []; e.v.forEach((v, f)=> o.push(f, v)); return o; }},
  HDEL:{arity:-3, write:true, run([k, ...fs]){ const e = this.need(k, 'hash'); if(!e) return 0; let n = 0; fs.forEach(f=>{ if(e.v.delete(f)) n++; }); if(!e.v.size) this.db.delete(k); return n; }},
  HEXISTS:{arity:3, run([k, f]){ const e = this.need(k, 'hash'); return e && e.v.has(f) ? 1 : 0; }},
  HLEN:{arity:2, run([k]){ const e = this.need(k, 'hash'); return e ? e.v.size : 0; }},
  HKEYS:{arity:2, run([k]){ const e = this.need(k, 'hash'); return e ? [...e.v.keys()] : []; }},
  HVALS:{arity:2, run([k]){ const e = this.need(k, 'hash'); return e ? [...e.v.values()] : []; }},
  HINCRBY:{arity:4, write:true, grows:true, run([k, f, n]){ const d = nqRInt(n); let e = this.need(k, 'hash'); if(!e) e = this.setEntry(k, 'hash', new Map()); const cur = e.v.has(f) ? e.v.get(f) : '0'; if(!/^-?\d+$/.test(cur)) throw new NqRedisError('ERR hash value is not an integer'); const v = Number(cur) + d; e.v.set(f, String(v)); return v; }},
  /* sorted sets */
  ZADD:{arity:-4, write:true, grows:true, run([k, ...a]){
    let nx = false, xx = false, gt = false, lt = false, ch = false, incr = false; let i = 0;
    for(; i<a.length; i++){ const w = a[i].toUpperCase(); if(w==='NX') nx = true; else if(w==='XX') xx = true; else if(w==='GT') gt = true; else if(w==='LT') lt = true; else if(w==='CH') ch = true; else if(w==='INCR') incr = true; else break; }
    const sm = a.slice(i);
    if(!sm.length || sm.length % 2) throw new NqRedisError('ERR syntax error');
    if(nx && xx) throw new NqRedisError('ERR XX and NX options at the same time are not compatible');
    if((gt && lt) || (nx && (gt || lt))) throw new NqRedisError('ERR GT, LT, and/or NX options at the same time are not compatible');
    if(incr && sm.length > 2) throw new NqRedisError('ERR INCR option supports a single increment-element pair');
    const pairs = []; for(let j=0;j<sm.length;j+=2) pairs.push([nqRFloat(sm[j]), String(sm[j+1])]);
    let e = this.need(k, 'zset');
    let added = 0, changed = 0, last = null;
    for(const [s, m] of pairs){
      const has = e && e.v.has(m);
      if((nx && has) || (xx && !has)){ last = null; continue; }
      const nv = incr ? (has ? e.v.get(m) : 0) + s : s;
      if(has && ((gt && !(nv > e.v.get(m))) || (lt && !(nv < e.v.get(m))))){ last = null; continue; }
      if(!e) e = this.setEntry(k, 'zset', new Map());
      if(!has){ added++; changed++; } else if(e.v.get(m)!==nv) changed++;
      e.v.set(m, nv); last = nv;
    }
    this.events.push({t:'write', key:k});
    if(incr) return last===null ? null : nqRScore(last);
    return ch ? changed : added; }},
  ZINCRBY:{arity:4, write:true, grows:true, run([k, d, m]){ let e = this.need(k, 'zset'); if(!e) e = this.setEntry(k, 'zset', new Map()); const v = (e.v.get(m) || 0) + nqRFloat(d); e.v.set(m, v); this.events.push({t:'write', key:k}); return nqRScore(v); }},
  ZSCORE:{arity:3, run([k, m]){ const e = this.need(k, 'zset'); return e && e.v.has(m) ? nqRScore(e.v.get(m)) : null; }},
  ZCARD:{arity:2, run([k]){ const e = this.need(k, 'zset'); return e ? e.v.size : 0; }},
  ZREM:{arity:-3, write:true, run([k, ...ms]){ const e = this.need(k, 'zset'); if(!e) return 0; let n = 0; ms.forEach(m=>{ if(e.v.delete(m)) n++; }); if(!e.v.size) this.db.delete(k); return n; }},
  ZRANK:{arity:3, run([k, m]){ const e = this.need(k, 'zset'); if(!e || !e.v.has(m)) return null; return nqZsorted(e.v).findIndex(x=> x[0]===m); }},
  ZREVRANK:{arity:3, run([k, m]){ const e = this.need(k, 'zset'); if(!e || !e.v.has(m)) return null; const s = nqZsorted(e.v); return s.length - 1 - s.findIndex(x=> x[0]===m); }},
  ZRANGE:{arity:-4, run([k, s, t, ...o]){
    const flags = o.map(x=> x.toUpperCase()); const ws = flags.includes('WITHSCORES'), rev = flags.includes('REV'), byscore = flags.includes('BYSCORE');
    if(flags.some(x=> !['WITHSCORES', 'REV', 'BYSCORE'].includes(x))) throw new NqRedisError('ERR syntax error');
    const e = this.need(k, 'zset'); if(!e) return [];
    let z = nqZsorted(e.v); if(rev) z = z.reverse();
    let out;
    if(byscore){ const lo = nqZBound(rev ? t : s), hi = nqZBound(rev ? s : t); out = z.filter(([, x])=> nqInB(x, lo, hi)); }
    else { const [a, b] = nqRange(z.length, s, t); out = a > b ? [] : z.slice(a, b + 1); }
    return ws ? out.flatMap(([m, x])=> [m, nqRScore(x)]) : out.map(x=> x[0]); }},
  ZREVRANGE:{arity:-4, run([k, s, t, ...o]){ return NQ_R_CMDS.ZRANGE.run.call(this, [k, s, t, 'REV', ...o]); }},
  ZRANGEBYSCORE:{arity:-4, run([k, s, t, ...o]){ const ws = o.some(x=> x.toUpperCase()==='WITHSCORES'); const e = this.need(k, 'zset'); if(!e) return []; const lo = nqZBound(s), hi = nqZBound(t); const out = nqZsorted(e.v).filter(([, x])=> nqInB(x, lo, hi)); return ws ? out.flatMap(([m, x])=> [m, nqRScore(x)]) : out.map(x=> x[0]); }},
  ZCOUNT:{arity:4, run([k, s, t]){ const e = this.need(k, 'zset'); if(!e) return 0; const lo = nqZBound(s), hi = nqZBound(t); let n = 0; e.v.forEach(x=>{ if(nqInB(x, lo, hi)) n++; }); return n; }},
  ZREMRANGEBYSCORE:{arity:4, write:true, run([k, s, t]){ const e = this.need(k, 'zset'); if(!e) return 0; const lo = nqZBound(s), hi = nqZBound(t); let n = 0; [...e.v.entries()].forEach(([m, x])=>{ if(nqInB(x, lo, hi)){ e.v.delete(m); n++; } }); if(!e.v.size) this.db.delete(k); return n; }},
};
function nqRSetExp(k, at, o){
  const e = this.look(k, false); if(!e) return 0;
  const f = (o || []).map(x=> x.toUpperCase());
  if(f.includes('NX') && e.exp) return 0;
  if(f.includes('XX') && !e.exp) return 0;
  if(f.includes('GT') && (!e.exp || at <= e.exp)) return 0;
  if(f.includes('LT') && e.exp && at >= e.exp) return 0;
  if(at <= this.now){ this.db.delete(k); this.events.push({t:'expire', key:k}); return 1; }
  e.exp = at; return 1;
}
function nqRPop(k, c, left){
  const e = this.need(k, 'list'); if(!e) return null;
  if(c===undefined){ const v = left ? e.v.shift() : e.v.pop(); if(!e.v.length) this.db.delete(k); return v; }
  const n = nqRInt(c); if(n < 0) throw new NqRedisError('ERR value is out of range, must be positive');
  const out = []; for(let i=0;i<n && e.v.length;i++) out.push(left ? e.v.shift() : e.v.pop());
  if(!e.v.length) this.db.delete(k); return out;
}

/* ---------- Redis Cluster key slots: CRC16 (XMODEM) of the key, or of its {hash tag}, mod 16384 ---------- */
const NQ_CRC16 = (()=>{ const t = new Array(256); for(let i=0;i<256;i++){ let c = i << 8; for(let j=0;j<8;j++) c = c & 0x8000 ? ((c << 1) ^ 0x1021) & 0xFFFF : (c << 1) & 0xFFFF; t[i] = c; } return t; })();
function nqCrc16(s){ const b = typeof TextEncoder!=='undefined' ? new TextEncoder().encode(s) : Buffer.from(s); let c = 0; for(const x of b) c = ((c << 8) & 0xFFFF) ^ NQ_CRC16[((c >> 8) ^ x) & 0xFF]; return c; }
function nqKeySlot(key){ const s = key.indexOf('{'); if(s >= 0){ const e = key.indexOf('}', s + 1); if(e > s + 1) key = key.slice(s + 1, e); } return nqCrc16(key) % 16384; }

if(typeof module!=='undefined') module.exports = Object.assign(module.exports || {}, {NqRedis, NqRedisError, nqRSplit, nqRShow, nqKeySlot, nqCrc16, nqRScore});
