/* 41-nosql-4-redis.js: simulations for the Redis track. Every command runs on the Redis model (40-nosql-1-redis.js),
   whose replies are tested against a real redis-server in CI, so each reply, TTL, eviction and error on screen is
   computed. Memory sizes are the model's stated approximation (a fixed overhead per key). "sleep N" in a script is not
   a Redis command: it moves the model's clock forward N seconds, and the stage says so.

   The picture is the keyspace: one card per key, drawn by type (a string's value, a list's cells, a set's members, a
   hash's fields, a sorted set's ranking) with its time to live. Elements carry data-k, so a pushed item slides in,
   a popped one falls away and a sorted set re-ranks itself as scores change. */
import { nqEsc, nqTry } from './39-db-player.js';
import { NQ_R_CMDS, NQ_R_OVERHEAD, NqRedis, nqKeySlot, nqRScore, nqRShow, nqRSplit, nqZsorted } from './40-nosql-1-redis.js';
import { NQ_SIMS } from './41-nosql-0-kit.js';
import { mgChip } from './41-nosql-2-mongo.js';

export const rdSp = (x, k)=> `<span class="dd-v${k ? ' k' : ''}">${nqEsc(x)}</span>`;
export const rdQ = v => `"${String(v)}"`;
/* the keyspace as cards; o: {hot:Set of keys, fresh:Set, bad:Set, client, cap} */
export function rdKeys(r, o={}){
  const keys = [...r.db.keys()].filter(k=> !r.expired(r.db.get(k))).sort();
  const card = k=>{
    const e = r.db.get(k), cls = (o.bad && o.bad.has(k)) ? ' fail cur' : (o.fresh && o.fresh.has(k)) ? ' fresh' : (o.hot && o.hot.has(k)) ? ' cur' : '';
    const ttl = e.exp ? `<span class="rd-ttl${e.exp - r.now <= 5000 ? ' low' : ''}">expires in ${Math.max(0, Math.ceil((e.exp - r.now)/1000))} s</span>` : '';
    let body = '';
    if(e.type==='string') body = `<span class="rd-str">${nqEsc(String(e.v).length > 28 ? String(e.v).slice(0, 27) + '…' : e.v)}</span>`;
    else if(e.type==='list'){ const seen = {}; body = `<div class="rd-list">${e.v.slice(0, 12).map(x=>{ seen[x] = (seen[x] || 0) + 1; return `<span class="rd-cell" data-k="${nqEsc(k + '|l|' + x + '|' + seen[x])}">${nqEsc(x)}</span>`; }).join('')}${e.v.length > 12 ? `<span class="rd-more">+${e.v.length - 12}</span>` : ''}</div>`; }
    else if(e.type==='set') body = `<div class="rd-set">${[...e.v].sort().map(x=> `<span class="rd-mem" data-k="${nqEsc(k + '|s|' + x)}">${nqEsc(x)}</span>`).join('')}</div>`;
    else if(e.type==='hash') body = `<div class="rd-hash">${[...e.v].map(([f, v])=> `<span class="rd-f" data-k="${nqEsc(k + '|h|' + f)}"><i>${nqEsc(f)}</i>${nqEsc(v)}</span>`).join('')}</div>`;
    else if(e.type==='zset'){ const z = nqZsorted(e.v).reverse(), top = z.length ? Math.max(...z.map(x=> Math.abs(x[1])), 1) : 1;
      body = `<ol class="rd-z">${z.slice(0, 10).map(([m, s], i)=> `<li data-k="${nqEsc(k + '|z|' + m)}"><b>${i + 1}</b><span>${nqEsc(m)}</span><i style="width:${Math.max(4, 60*Math.abs(s)/top).toFixed(0)}px"></i><em>${nqEsc(nqRScore(s))}</em></li>`).join('')}</ol>`; }
    return `<section class="rd-key${cls}" data-k="${nqEsc('key|' + k)}"><header><b>${nqEsc(k)}</b><span class="rd-type t-${e.type}">${e.type}</span>${ttl}</header>${body}</section>`;
  };
  return `<div class="rd-space">${o.client ? `<div class="rd-client" data-k="client">${nqEsc(o.client)}</div>` : ''}<div class="rd-keys">${keys.map(card).join('') || '<p class="mg-none">no keys yet</p>'}</div>${o.cap ? `<p class="rd-cap">${o.cap}</p>` : ''}</div>`;
}

/* plain-English meaning of one command and its reply */
export function rdSay(argv, out, r, ev){
  const C = (argv[0] || '').toUpperCase(), k = argv[1], v = out.v, n = typeof v==='number' ? v : null;
  if(!out.ok) return `Redis refuses it: ${nqEsc(out.err)}.`;
  const lazy = ev.some(e=> e.t==='expire' && e.lazy && e.key===k) ? ` It expired earlier, and Redis deleted it at the moment it was asked for.` : '';
  const up = argv.slice(2).map(x=> String(x).toUpperCase());
  switch(C){
    case 'SET': { const ex = up.indexOf('EX'); const nx = up.includes('NX'), xx = up.includes('XX');
      if(v===null) return `${nx ? `NX means "only if ${nqEsc(k)} does not exist yet". It exists, so nothing is written` : `XX means "only if ${nqEsc(k)} already exists". It does not, so nothing is written`}; the reply is nil.`;
      return `Store ${nqEsc(rdQ(argv[2]))} under ${nqEsc(k)}${ex >= 0 ? `, set to expire in ${nqEsc(argv[2 + ex + 1])} seconds` : ''}${nx ? ' (it did not exist, so NX lets it through)' : ''}.`; }
    case 'GET': return v===null ? `${nqEsc(k)} does not exist, so the reply is nil.${lazy}` : `Read ${nqEsc(k)}: ${nqEsc(rdQ(v))}.`;
    case 'MSET': return `Store ${(argv.length - 1)/2} keys in one round trip.`;
    case 'MGET': return `Read ${argv.length - 1} keys in one round trip.`;
    case 'INCR': case 'INCRBY': case 'DECR': case 'DECRBY': return `${C.startsWith('DECR') ? 'Subtract' : 'Add'} ${C.endsWith('BY') ? nqEsc(argv[2]) : '1'} ${C.startsWith('DECR') ? 'from' : 'to'} ${nqEsc(k)} inside Redis: it is now ${n}. Two clients doing this at once can never lose an update.`;
    case 'EXPIRE': return n ? `${nqEsc(k)} will be deleted in ${nqEsc(argv[2])} seconds.` : `${nqEsc(k)} does not exist, so there is nothing to expire (reply 0).`;
    case 'TTL': return n===-2 ? `${nqEsc(k)} does not exist (TTL -2).${lazy}` : n===-1 ? `${nqEsc(k)} exists and never expires (TTL -1).` : `${nqEsc(k)} has ${n} seconds left.`;
    case 'PERSIST': return n ? `Remove ${nqEsc(k)}'s expiry: it now lives until deleted.` : `${nqEsc(k)} had no expiry to remove.`;
    case 'DEL': return `Delete ${argv.slice(1).map(nqEsc).join(', ')}: ${n} key${n===1 ? '' : 's'} removed.`;
    case 'EXISTS': return `${n} of the named keys exist.`;
    case 'LPUSH': case 'RPUSH': return `Push ${argv.slice(2).map(x=> nqEsc(rdQ(x))).join(', ')} onto the ${C==='LPUSH' ? 'left (head)' : 'right (tail)'} of ${nqEsc(k)}: the list now has ${n} item${n===1 ? '' : 's'}.`;
    case 'LPOP': case 'RPOP': return v===null ? `${nqEsc(k)} is empty, so there is nothing to take (nil).` : `Take the item at the ${C==='LPOP' ? 'left' : 'right'} of ${nqEsc(k)}: ${nqEsc(rdQ(v))}. It is removed from the list.`;
    case 'LRANGE': return `Read items ${nqEsc(argv[2])} to ${nqEsc(argv[3])} of ${nqEsc(k)}${argv[3]==='-1' ? ' (-1 means the last one)' : ''}: ${v.length} item${v.length===1 ? '' : 's'}.`;
    case 'LTRIM': return `Keep only items ${nqEsc(argv[2])} to ${nqEsc(argv[3])} of ${nqEsc(k)}; the rest are dropped. The list can never grow past that.`;
    case 'LLEN': return `${nqEsc(k)} has ${n} item${n===1 ? '' : 's'}.`;
    case 'SADD': return `Add ${argv.length - 2} member${argv.length===3 ? '' : 's'} to the set ${nqEsc(k)}: ${n} new${argv.length - 2 > n ? `, ${argv.length - 2 - n} already there and ignored` : ''}.`;
    case 'SREM': return `Remove from ${nqEsc(k)}: ${n} member${n===1 ? '' : 's'} removed.`;
    case 'SISMEMBER': return `Is ${nqEsc(rdQ(argv[2]))} in ${nqEsc(k)}? ${n ? 'Yes (1)' : 'No (0)'}, answered without reading the whole set.`;
    case 'SCARD': return `${nqEsc(k)} has ${n} member${n===1 ? '' : 's'}.`;
    case 'SMEMBERS': return `All members of ${nqEsc(k)}: ${v.length}, in no particular order.`;
    case 'SINTER': return `Members in every one of ${argv.slice(1).map(nqEsc).join(' and ')}: ${v.length ? v.slice().sort().map(nqEsc).join(', ') : 'none'}.`;
    case 'SUNION': return `Members in any of ${argv.slice(1).map(nqEsc).join(' or ')}: ${v.length}.`;
    case 'SDIFF': return `Members of ${nqEsc(k)} that are not in ${argv.slice(2).map(nqEsc).join(', ')}: ${v.length ? v.slice().sort().map(nqEsc).join(', ') : 'none'}.`;
    case 'HSET': { const f = (argv.length - 2)/2; return `Set ${f} field${f===1 ? '' : 's'} of the hash ${nqEsc(k)}${n < f ? (f===1 ? ' (it already existed, so its value is replaced)' : ` (${n} new, ${f - n} replaced)`) : ''}. Other fields are untouched.`; }
    case 'HGET': return v===null ? `${nqEsc(k)} has no field ${nqEsc(argv[2])} (nil).` : `Read one field, ${nqEsc(argv[2])}, of ${nqEsc(k)}: ${nqEsc(rdQ(v))}. No need to load the whole object.`;
    case 'HGETALL': return `Read every field of ${nqEsc(k)}: ${v.length/2} field${v.length===2 ? '' : 's'}.`;
    case 'HINCRBY': return `Add ${nqEsc(argv[3])} to the field ${nqEsc(argv[2])} of ${nqEsc(k)}, in place: now ${n}.`;
    case 'HDEL': return `Delete ${n} field${n===1 ? '' : 's'} from ${nqEsc(k)}.`;
    case 'ZADD': return `Add ${(argv.length - 2)/2} member${argv.length===4 ? '' : 's'} with scores to ${nqEsc(k)}; Redis keeps them sorted by score at all times.`;
    case 'ZINCRBY': return `${nqEsc(argv[3])}'s score in ${nqEsc(k)} goes up by ${nqEsc(argv[2])} to ${nqEsc(v)}, and the ranking reorders itself.`;
    case 'ZSCORE': return v===null ? `${nqEsc(argv[2])} is not in ${nqEsc(k)}.` : `${nqEsc(argv[2])}'s score: ${nqEsc(v)}.`;
    case 'ZRANK': case 'ZREVRANK': return v===null ? `${nqEsc(argv[2])} is not in ${nqEsc(k)}.` : `${nqEsc(argv[2])} is in place ${n + 1} ${C==='ZREVRANK' ? 'from the top' : 'from the bottom'} (rank ${n}, counting from 0).`;
    case 'ZRANGE': case 'ZREVRANGE': { const ws = up.includes('WITHSCORES'); const names = ws ? v.filter((_, i)=> i % 2===0) : v;
      return `${C==='ZREVRANGE' || up.includes('REV') ? 'Highest' : 'Lowest'} scores first, places ${+argv[2] + 1} to ${argv[3]==='-1' ? 'the end' : +argv[3] + 1}: ${names.map(nqEsc).join(', ') || 'none'}. Already sorted, so no sorting happens now.`; }
    case 'ZCARD': return `${nqEsc(k)} has ${n} member${n===1 ? '' : 's'}.`;
    case 'ZREMRANGEBYSCORE': return `Remove members of ${nqEsc(k)} with scores from ${nqEsc(argv[2])} to ${nqEsc(argv[3])}: ${n} removed.`;
    case 'ZCOUNT': return `${n} member${n===1 ? '' : 's'} of ${nqEsc(k)} have scores from ${nqEsc(argv[2])} to ${nqEsc(argv[3])}.`;
    case 'KEYS': return `KEYS walks every key in the database to match the pattern: ${v.length} found. Fine here; on a big production server it blocks everyone while it runs. Use SCAN there.`;
    case 'DBSIZE': return `${n} keys in the database.`;
    case 'TYPE': return `${nqEsc(k)} holds a ${nqEsc(v.status || v)}.`;
    default: return `${nqEsc(C)} ran.`;
  }
}
/* run a script: one step per line; "A> cmd" marks which client sends it; "sleep N" moves the clock */
export function rdRun(r, script, o={}){
  const steps = [], lines = String(script).split(/;|\n/).map(s=> s.trim()).filter(Boolean).slice(0, o.max || 16);
  for(const raw of lines){
    const m = /^([A-Z])>\s*(.*)$/.exec(raw), who = m ? m[1] : null, line = m ? m[2] : raw;
    const sl = /^sleep\s+(\d+(?:\.\d+)?)\s*s?$/i.exec(line);
    if(sl){
      const before = new Set(r.db.keys()); r.events = []; r.tick(Math.round(+sl[1]*1000));
      const gone = [...before].filter(k=> !r.db.has(k)), waiting = [...r.db.entries()].filter(([, e])=> r.expired(e)).map(([k])=> k);
      steps.push({note:`${sl[1]} seconds pass (the model's clock moves; this is not a Redis command).${gone.length ? ` Redis's background sweep has already deleted ${gone.map(nqEsc).join(', ')}.` : ''}${waiting.length ? ` ${waiting.map(nqEsc).join(', ')} ${waiting.length===1 ? 'has' : 'have'} expired but ${waiting.length===1 ? 'is' : 'are'} still in memory until someone touches ${waiting.length===1 ? 'it' : 'them'} or the sweep finds ${waiting.length===1 ? 'it' : 'them'}.` : ''}`,
        view:{html:rdKeys(r, {cap:`clock: ${(r.now/1000).toFixed(0)} s`})}, log:[[`(${sl[1]} seconds pass)`, '']], metrics:[['Clock', (r.now/1000).toFixed(0) + ' s'], ['Keys', r.db.size]]});
      continue;
    }
    const argv = nqTry(()=> nqRSplit(line), null);
    r.events = [];
    const out = argv ? r.run(argv) : {ok:false, err:'ERR unbalanced quotes in request'};
    const ev = r.events, keys = new Set(argv ? (['MSET'].includes((argv[0] || '').toUpperCase()) ? argv.slice(1).filter((_, i)=> i % 2===0) : ['SINTER', 'SUNION', 'SDIFF', 'DEL', 'EXISTS', 'MGET'].includes((argv[0] || '').toUpperCase()) ? argv.slice(1) : [argv[1]]) : []);
    const writes = new Set(ev.filter(e=> e.t==='write').map(e=> e.key)), wr = argv && NQ_R_CMDS[(argv[0] || '').toUpperCase()] && NQ_R_CMDS[(argv[0] || '').toUpperCase()].write;
    const reply = out.ok ? nqRShow(out.v) : '(error) ' + out.err;
    steps.push({note:(who ? `Client ${who}: ` : '') + (argv ? rdSay(argv, out, r, ev) : 'That line could not be read.'), view:{html:rdKeys(r, {hot:keys, fresh: out.ok && wr ? keys : null, bad: out.ok ? null : keys, client: who ? 'client ' + who : null})},
      log:[[(who ? who + '> ' : '') + line, reply, out.ok ? '' : 'bad']], kind: out.ok ? (o.kind ? o.kind(argv, out) : 'info') : 'fail', metrics: o.metrics ? o.metrics(r, argv, out) : [['Keys', r.db.size]]});
  }
  return steps;
}
export const rdDraw = v => v.html;
export function rdScript(p, intro, outro, o={}){
  const r = new NqRedis(o.redis || {}); r.events = [];
  return {steps:[{note:intro, view:{html:rdKeys(r)}}, ...rdRun(r, p.script, o), {note:outro, view:{html:rdKeys(r)}}]};
}
export const RD_LABEL = 'Commands (one per line or separated by ;)';

/* ---------- 1. Strings and counters ---------- */
NQ_SIMS['redis-strings'] = {
  title:'Strings, SET options and counters', engine:'redis',
  controls:[{k:'script', type:'text', label:RD_LABEL, def:'SET user:1:name "Ana"; GET user:1:name; SET user:1:name "Bo" NX; SET views 10; INCR views; INCRBY views 5; GET user:2:name'}],
  run(p){ return rdScript(p,
    'An empty Redis database. Every key holds one value; the simplest kind is a string, which can also be a number.',
    'Keys are just strings; names like user:1:name are a convention that keeps them readable and easy to group.', {}); },
  draw:rdDraw,
};

/* ---------- 2. Expiry ---------- */
NQ_SIMS['redis-expire'] = {
  title:'Keys that expire', engine:'redis',
  controls:[{k:'script', type:'text', label:RD_LABEL, def:'SET otp:ana 4821 EX 30; TTL otp:ana; SET session:ana token7; EXPIRE session:ana 10; sleep 12; TTL session:ana; sleep 20; GET otp:ana; TTL otp:ana'}],
  run(p){ return rdScript(p,
    'A login code and a session. Redis can delete a key by itself after a time to live, the way a one-time code should vanish.',
    'Redis deletes expired keys two ways: when someone touches one (lazily), and with a background sweep that samples keys with a TTL. Either way, an expired key is never returned.', {}); },
  draw:rdDraw,
};

/* ---------- 3. Lists ---------- */
NQ_SIMS['redis-lists'] = {
  title:'Lists: queues and recent items', engine:'redis',
  controls:[{k:'script', type:'text', label:RD_LABEL, def:'RPUSH jobs email:1 email:2 email:3; LPOP jobs; LPOP jobs; LPUSH recent:ana p9 p4 p7; LPUSH recent:ana p2; LTRIM recent:ana 0 2; LRANGE recent:ana 0 -1'}],
  run(p){ return rdScript(p,
    'A list is an ordered sequence you can push to and pop from at either end, fast. Here: a job queue and a "recently viewed" list.',
    'Push and pop at the ends are instant however long the list is. Reading or changing the middle of a long list is slow, so lists suit queues and latest-N, not lookups by position.', {}); },
  draw:rdDraw,
};

/* ---------- 4. Sets ---------- */
NQ_SIMS['redis-sets'] = {
  title:'Sets: membership and overlap', engine:'redis',
  controls:[{k:'script', type:'text', label:RD_LABEL, def:'SADD likes:ana basil mint fern; SADD likes:bo mint cactus fern; SADD likes:ana mint; SISMEMBER likes:ana fern; SINTER likes:ana likes:bo; SDIFF likes:bo likes:ana; SCARD likes:ana'}],
  run(p){ return rdScript(p,
    'A set holds unique members with no order. Two people\'s liked plants, kept as two sets.',
    'Sets answer "is it there?" in one step and do overlap maths on the server. Use them for tags, followers, unique visitors and "who liked this".', {}); },
  draw:rdDraw,
};

/* ---------- 5. Hashes ---------- */
NQ_SIMS['redis-hashes'] = {
  title:'Hashes: one object, many fields', engine:'redis',
  controls:[{k:'script', type:'text', label:RD_LABEL, def:'HSET product:7 name Basil price 4 stock 25; HGET product:7 price; HINCRBY product:7 stock -3; HSET product:7 price 5; HGETALL product:7; SET product:8 \'{"name":"Mint","price":3,"stock":40}\''}],
  run(p){ return rdScript(p,
    'A hash stores one object as fields and values under one key, like a small row.',
    'A hash can read or change one field. The JSON string in product:8 can only be read and rewritten whole, so two apps changing different fields at once can overwrite each other.', {}); },
  draw:rdDraw,
};

/* ---------- 6. Sorted sets ---------- */
NQ_SIMS['redis-zsets'] = {
  title:'Sorted sets: a live leaderboard', engine:'redis',
  controls:[{k:'script', type:'text', label:RD_LABEL, def:'ZADD board 120 ana 95 bo 140 cy 80 dee; ZREVRANGE board 0 2 WITHSCORES; ZINCRBY board 50 bo; ZREVRANK board bo; ZREVRANGE board 0 2 WITHSCORES; ZSCORE board dee'}],
  run(p){ return rdScript(p,
    'A sorted set is a set where every member has a score, and Redis keeps it sorted by score as you change it. A game leaderboard.',
    'Every update keeps the order, so "top 3" and "my rank" are instant even with millions of players. The same structure powers rate limiters and time-ordered feeds.', {}); },
  draw:rdDraw,
};

/* ---------- 7. Distributed lock ---------- */
NQ_SIMS['redis-lock'] = {
  title:'A lock with SET NX and a timeout', engine:'redis',
  controls:[{k:'script', type:'text', label:RD_LABEL, def:'A> SET lock:report A NX EX 10; B> SET lock:report B NX EX 10; A> GET lock:report; A> DEL lock:report; B> SET lock:report B NX EX 10'}],
  run(p){ return rdScript(p,
    'Two workers, A and B, must never build the nightly report at the same time. They agree: whoever creates the key lock:report first holds the lock.',
    'SET NX EX makes taking the lock one atomic step, and the expiry frees it if the holder crashes. Releasing safely needs "delete only if it is still mine", which real code does in one step with a small Lua script.', {kind:(argv, out)=> (argv[0] || '').toUpperCase()==='SET' ? (out.v===null ? 'fail' : 'ok') : 'info'}); },
  draw:rdDraw,
};

/* ---------- 8. Cache-aside ---------- */
NQ_SIMS['redis-cache'] = {
  title:'Cache-aside: Redis in front of a database', engine:'redis',
  controls:[
    {k:'ttl', type:'seg', label:'Cache TTL', opts:[['10', '10 seconds'], ['60', '60 seconds']], def:'60'},
    {k:'inval', type:'seg', label:'When the price changes', opts:[['none', 'Leave the cache'], ['del', 'Delete the cached copy']], def:'none'},
  ],
  run(p){
    const r = new NqRedis(), ttl = +p.ttl, db = {p1:{name:'Basil', price:4}, p2:{name:'Mint', price:3}};
    let hits = 0, misses = 0, dbq = 0, stale = 0; const steps = [], done = [], dropped = new Set();
    const view = (req, cls, extra='')=> ({html:`<div class="rd-cache"><section class="rd-box"><header><b>app</b></header><div>${done.slice(-6).map((d, i)=> `<span class="mg-chip mg-t ${d.cls}" data-k="q${d.i}">${rdSp(d.t, 1)}${rdSp(d.id)}${rdSp(d.res)}</span>`).join('') || '<p class="mg-none">no requests yet</p>'}</div></section>
      <div class="sq-arw mg-gate${cls==='hit' ? ' db-pass' : ''}" aria-hidden="true"><svg viewBox="0 0 40 16"><path d="M2 8h34M30 3l6 5-6 5"/></svg><span>GET</span></div>
      <section class="rd-box"><header><b>Redis</b><small>cache</small></header>${rdKeys(r, {hot:req ? new Set(['product:' + req]) : null, fresh: cls==='fill' ? new Set(['product:' + req]) : null})}</section>
      <div class="sq-arw mg-gate${cls==='miss' || cls==='fill' ? ' db-stop' : ''}" aria-hidden="true"><svg viewBox="0 0 40 16"><path d="M2 8h34M30 3l6 5-6 5"/></svg><span>on a miss</span></div>
      <section class="rd-box"><header><b>database</b><small>${dbq} queries</small></header><div>${Object.entries(db).map(([id, x])=> `<span class="mg-chip mg-t${extra===id ? ' fresh' : ''}" data-k="db${id}">${rdSp(id, 1)}${rdSp(x.name)}${rdSp('price ' + x.price)}</span>`).join('')}</div></section></div>`});
    const met = ()=> [['Cache hits', hits, 'ok'], ['Misses (database reads)', misses], ['Stale answers', stale, stale ? 'bad' : '']];
    steps.push({note:`Product pages read prices through the cache. On a miss the app reads the database and stores the answer in Redis for ${ttl} seconds.`, view:view()});
    const at = s=> r.tick(s*1000 - r.now);
    const get = (t, id)=>{
      at(t); const key = 'product:' + id, got = r.run(['GET', key]);
      if(got.v!==null){ hits++; const v = JSON.parse(got.v), old = v.price!==db[id].price; if(old) stale++;
        done.push({i:done.length, t:t + 's', id, res: old ? `price ${v.price} (old)` : `price ${v.price} hit`, cls: old ? 'fail cur' : 'new'});
        steps.push({note:`At ${t} s a page asks for ${id}. Redis has it: a hit, no database work.${old ? ` But the database now says ${db[id].price}: the cache answers with the old price ${v.price} until the copy expires.` : ''}`, view:view(id, 'hit'), kind: old ? 'stale' : 'ok', log:[[`GET ${key}`, nqRShow(got.v)]], metrics:met()});
      } else { misses++; dbq++; const val = JSON.stringify(db[id]); r.run(['SET', key, val, 'EX', String(ttl)]);
        done.push({i:done.length, t:t + 's', id, res:`price ${db[id].price} miss`, cls:''});
        const why = dropped.has(id) ? 'Its cached copy was deleted when the price changed, so it is a miss' : done.filter(d=> d.id===id).length > 1 ? 'Its cached copy has expired, so it is a miss' : 'Not in Redis: a miss'; dropped.delete(id);
        steps.push({note:`At ${t} s a page asks for ${id}. ${why}. The app reads the database, then stores the answer with a ${ttl}-second TTL.`, view:view(id, 'fill'), log:[[`GET ${key}`, '(nil)'], [`SET ${key} '${val}' EX ${ttl}`, 'OK']], metrics:met()}); }
    };
    get(0, 'p1'); get(2, 'p1'); get(3, 'p2'); get(4, 'p1');
    at(5); db.p1 = {...db.p1, price:5};
    const del = p.inval==='del' ? r.run(['DEL', 'product:p1']) : null; if(del) dropped.add('p1');
    steps.push({note:`At 5 s the price of p1 changes in the database, from 4 to 5. ${del ? 'The code that changes it also deletes product:p1 from Redis, so the next read must fetch the new price.' : 'Nothing tells Redis.'}`, view:view(null, '', 'p1'), kind: del ? 'ok' : 'stale', log: del ? [['DEL product:p1', nqRShow(del.v)]] : undefined, metrics:met()});
    get(6, 'p1'); get(15, 'p1'); get(30, 'p2');
    steps.push({note: stale ? `${stale} answer${stale===1 ? ' was' : 's were'} stale. A long TTL saves database reads but serves old data for longer; deleting the cached copy on every change fixes it.` : `No stale answers, ${dbq} database reads for ${hits + misses} requests. Short TTLs or deleting on change keep the cache honest; the price is more misses.`, view:view(), kind: stale ? 'stale' : 'ok', metrics:met()});
    return {steps};
  },
  draw:rdDraw,
};

/* ---------- 9. Rate limiting ---------- */
NQ_SIMS['redis-ratelimit'] = {
  title:'Rate limiting at the window edge', engine:'redis',
  controls:[
    {k:'algo', type:'seg', label:'Algorithm', opts:[['fixed', 'Fixed window (INCR)'], ['sliding', 'Sliding window (sorted set)']], def:'fixed'},
    {k:'limit', type:'range', label:'Limit per 10 seconds', min:3, max:8, step:1, def:5},
  ],
  run(p){
    const r = new NqRedis(), lim = +p.limit, fixed = p.algo==='fixed', steps = [];
    const times = [8.0, 8.5, 9.0, 9.2, 9.5, 9.8, 10.1, 10.3, 10.6, 11.0, 11.4];   /* a burst around the 10-second mark */
    const ok = [], no = [];
    const view = (cur, extra)=> ({html:`<div class="mg-flow dd-flow dd-row">${[
      {id:'in', title:'incoming', cap:`${times.length - ok.length - no.length} waiting`, docs:times.filter(t=> !ok.includes(t) && !no.includes(t)).map(t=> ({d:{}, k:'r' + t, text:rdSp(t.toFixed(1) + ' s', 1), cls: t===cur ? 'cur' : ''}))},
      {id:'ok', title:'allowed', cap:`${ok.length}`, gate:'check', gateCls: extra==='ok' ? 'db-pass' : extra==='no' ? 'db-stop' : '', docs:ok.map(t=> ({d:{}, k:'r' + t, text:rdSp(t.toFixed(1) + ' s', 1), cls: t===cur ? 'new' : ''}))},
      {id:'no', title:'rejected (429)', cap:`${no.length}`, docs:no.map(t=> ({d:{}, k:'r' + t, text:rdSp(t.toFixed(1) + ' s', 1), cls: t===cur ? 'fail cur' : ''}))}].map(c=> `${c.gate ? `<div class="sq-arw mg-gate ${c.gateCls}" aria-hidden="true"><svg viewBox="0 0 40 16"><path d="M2 8h34M30 3l6 5-6 5"/></svg><span>${c.gate}</span></div>` : ''}<section class="mg-col" data-home="${c.id}"><header><b>${c.title}</b><small>${c.cap}</small></header><div class="mg-col-b">${c.docs.map(x=> mgChip(x.d, x)).join('') || '<p class="mg-none">none</p>'}</div></section>`).join('')}</div>${rdKeys(r)}`});
    steps.push({note:`One user may make ${lim} requests per 10 seconds. A burst of ${times.length} requests arrives between 8 and 11.4 seconds, right across the 10-second mark.`, view:view(),
      deep: fixed ? 'Fixed window: one counter per user per 10-second window, named after the window\'s start. INCR it; on the first request also EXPIRE it.' : 'Sliding window: a sorted set per user holding the time of each allowed request. Remove entries older than 10 seconds, count the rest, and add the new one if there is room.'});
    times.forEach(t=>{
      r.tick(Math.round(t*1000) - r.now); const log = []; let allowed;
      if(fixed){ const w = Math.floor(t/10)*10, key = `rl:ana:${w}`, n = r.exec(['INCR', key]); log.push([`INCR ${key}`, nqRShow(n)]); if(n===1){ r.exec(['EXPIRE', key, '10']); log.push([`EXPIRE ${key} 10`, '(integer) 1']); } allowed = n <= lim;
        (allowed ? ok : no).push(t);
        steps.push({note:`${t.toFixed(1)} s: window ${w} to ${w + 10} s, counter ${n}. ${allowed ? 'Within the limit: allowed.' : `Over ${lim}: rejected.`}${n===1 && w===10 ? ' A new window has started, so the count is back to 1, even though the previous burst was a moment ago.' : ''}`, view:view(t, allowed ? 'ok' : 'no'), kind: allowed ? (n===1 && w===10 ? 'stale' : 'ok') : 'fail', log, metrics:[['Allowed in the last 10 s', ok.filter(x=> x > t - 10).length, ok.filter(x=> x > t - 10).length > lim ? 'bad' : ''], ['Allowed', ok.length], ['Rejected', no.length]]});
      } else { const key = 'rl:ana', now = Math.round(t*1000);
        const rm = r.exec(['ZREMRANGEBYSCORE', key, '-inf', String(now - 10000)]), c = r.exec(['ZCARD', key]); allowed = c < lim;
        log.push([`ZREMRANGEBYSCORE ${key} -inf ${now - 10000}`, nqRShow(rm)], [`ZCARD ${key}`, nqRShow(c)]);
        if(allowed){ r.exec(['ZADD', key, String(now), 'req' + now]); r.exec(['EXPIRE', key, '10']); log.push([`ZADD ${key} ${now} req${now}`, '(integer) 1']); }
        (allowed ? ok : no).push(t);
        steps.push({note:`${t.toFixed(1)} s: drop requests older than 10 s, then count what is left: ${c}. ${allowed ? `Below ${lim}: allowed, and its time is added.` : `Already ${lim} in the last 10 seconds: rejected.`}`, view:view(t, allowed ? 'ok' : 'no'), kind: allowed ? 'ok' : 'fail', log, metrics:[['Allowed in the last 10 s', ok.filter(x=> x > t - 10).length], ['Allowed', ok.length], ['Rejected', no.length]]});
      }
    });
    const worst = Math.max(...ok.map(t=> ok.filter(x=> x > t - 10 && x <= t).length));
    steps.push({note: fixed ? `${ok.length} requests were allowed, and ${worst} of them within 10 seconds: ${worst > lim ? `${worst - lim} more than the limit, because the counter resets at the window edge` : 'within the limit'}. Cheap (one counter), but bursty at the edges.` : `${ok.length} allowed, never more than ${lim} in any 10 seconds. More exact, at the cost of storing one entry per request.`,
      view:view(), kind: worst > lim ? 'stale' : 'ok', metrics:[['Most allowed in any 10 s', worst, worst > lim ? 'bad' : 'ok'], ['Limit', lim]]});
    return {steps};
  },
  draw:rdDraw,
};

/* ---------- 10. Eviction ---------- */
NQ_SIMS['redis-evict'] = {
  title:'When memory is full: eviction policies', engine:'redis',
  controls:[{k:'policy', type:'seg', label:'maxmemory-policy', opts:[['noeviction', 'noeviction'], ['allkeys-lru', 'allkeys-lru'], ['allkeys-lfu', 'allkeys-lfu'], ['volatile-ttl', 'volatile-ttl']], def:'allkeys-lru'}],
  run(p){
    const one = NQ_R_OVERHEAD + 'page:a'.length + 100, r = new NqRedis({maxmemory: one*5 + 10, policy:p.policy, sampled:false}), steps = [], val = 'x'.repeat(100);
    const meta = ()=> [...r.db.entries()].map(([k, e])=> `${k}: idle ${Math.round((r.now - e.lru)/60000)} min, used ${e.lfu}`).join('\n');
    const view = (o={})=> ({html:rdKeys(r, o) + `<div class="rd-membar"><span>memory</span><i><em style="width:${Math.min(100, 100*r.used()/r.maxmemory).toFixed(1)}%"></em></i><small>${r.used()} of ${r.maxmemory} bytes (model)</small></div>`});
    steps.push({note:`Redis keeps everything in memory, and this server may use ${r.maxmemory} bytes: room for 5 cached pages. The policy decides what happens when a write needs more.`, view:view(), log:[[`CONFIG SET maxmemory-policy ${p.policy}`, 'OK']],
      deep:'Memory here is the model\'s approximation (key and value bytes plus 50 bytes a key). Real Redis also picks victims by sampling 5 keys (maxmemory-samples), not by checking every key; this lesson checks every key so the choice is easy to follow.'});
    ['a', 'b', 'c', 'd', 'e'].forEach((x, i)=>{ r.tick(60000); r.exec(['SET', 'page:' + x, val, ...(x==='b' || x==='d' ? ['EX', String(x==='b' ? 3600 : 600)] : [])]); });
    steps.push({note:'Five pages are cached, one a minute. page:b and page:d were stored with a time to live (1 hour and 10 minutes); the others never expire.', view:view(), metrics:[['Keys', r.db.size], ['Memory used', Math.round(100*r.used()/r.maxmemory) + '%']]});
    r.tick(60000); for(let i=0;i<30;i++) r.exec(['GET', 'page:a']); r.tick(60000); ['b', 'c', 'd', 'e'].forEach(x=> r.exec(['GET', 'page:' + x]));
    steps.push({note:'Traffic: page:a, the home page, is read 30 times. A minute later the other four pages are read once each, so page:a is now the one idle the longest.', view:view({hot:new Set(['page:a', 'page:b', 'page:c', 'page:d', 'page:e'])}), log:[['GET page:a  (×30), then GET page:b, c, d, e', meta()]],
      metrics:[...r.db.entries()].map(([k, e])=> [k, `idle ${Math.round((r.now - e.lru)/60000)} min, count ${e.lfu}`])});
    r.tick(60000); r.events = [];
    let out = r.run(['SET', 'page:f', val]); const ev = r.events.filter(e=> e.t==='evict');
    if(p.policy==='noeviction'){ steps.push({note:`page:f is written: Redis only checks memory before a command, and it was not full yet. Now it is over the limit, and with noeviction nothing is removed.`, view:view({fresh:new Set(['page:f'])}), kind:'stale', log:[['SET page:f …', 'OK']], metrics:[['Memory used', Math.round(100*r.used()/r.maxmemory) + '%', 'bad']]});
      r.tick(60000); out = r.run(['SET', 'page:g', val]); }
    const why = {'allkeys-lru':'the key idle the longest', 'allkeys-lfu':'the key used least often', 'volatile-ttl':'among keys with a TTL, the one closest to expiring', noeviction:''}[p.policy];
    steps.push({note: out.ok ? `A new page, page:f, needs room. ${p.policy} removes ${why}: ${ev.map(e=> nqEsc(e.key)).join(', ')}.${ev.some(e=> e.key==='page:a') ? ' That was the busiest page: LRU only looks at how recently a key was used.' : ev.some(e=> e.key==='page:f') ? ' That is the new page itself: a new key starts with a low use count (5), lower than pages that were read, so pure LFU can drop it first.' : ''}` : 'Another page, page:g. Memory is over the limit, so with noeviction Redis refuses the write with an OOM error. Reads still work; writes fail until memory is freed.',
      view:view({fresh: out.ok ? new Set(['page:f']) : null}), kind: out.ok ? (ev.some(e=> e.key==='page:a' || e.key==='page:f') ? 'stale' : 'ok') : 'fail', log:[[out.ok ? 'SET page:f …' : 'SET page:g …', out.ok ? 'OK' : '(error) ' + out.err, out.ok ? '' : 'bad']], metrics:[['Evicted', ev.length ? ev.map(e=> e.key).join(', ') : 'none'], ['Keys', r.db.size]]});
    steps.push({note:'For a cache, allkeys-lru or allkeys-lfu are the usual choice: LRU protects what was used lately, LFU what is used often. volatile-ttl only touches keys with a TTL. noeviction suits data you must never lose silently; then plan memory so it is never hit.', view:view()});
    return {steps};
  },
  draw:rdDraw,
};

/* ---------- 11. Cluster hash slots ---------- */
NQ_SIMS['redis-cluster'] = {
  title:'Redis Cluster: 16,384 hash slots', engine:'redis',
  controls:[{k:'keys', type:'seg', label:'Key names', opts:[['plain', 'user:1:name, user:1:cart'], ['tags', '{user:1}:name, {user:1}:cart']], def:'plain'}],
  run(p){
    const steps = [], tag = p.keys==='tags', K = tag ? ['{user:1}:name', '{user:1}:cart', '{user:1}:seen'] : ['user:1:name', 'user:1:cart', 'user:1:seen'];
    const N = [{id:'A', lo:0, hi:5460}, {id:'B', lo:5461, hi:10922}, {id:'C', lo:10923, hi:16383}];
    const own = s=> N.find(n=> s >= n.lo && s <= n.hi).id, slot = Object.fromEntries(K.map(k=> [k, nqKeySlot(k)]));
    const view = (shown, cls={})=> ({html:`<div class="mg-shards rd-cl"><section class="mg-router"><header><b>client</b></header><div>${K.filter(k=> !shown.includes(k)).map(k=> `<span class="mg-dot" data-k="${nqEsc(k)}">${nqEsc(k)}</span>`).join('') || '<i class="mg-none">all placed</i>'}</div></section>${N.map(n=> `<section class="mg-shard${cls[n.id] ? ' ' + cls[n.id] : ''}" data-node="${n.id}"><header><b>node ${n.id}</b><small>slots ${n.lo}–${n.hi}</small></header><div>${shown.filter(k=> own(slot[k])===n.id).map(k=> `<span class="mg-dot new" data-k="${nqEsc(k)}">${nqEsc(k)} · ${slot[k]}</span>`).join('') || '<i class="mg-none">none of these keys</i>'}</div></section>`).join('')}</div>`});
    steps.push({note:'A cluster of three primaries splits 16,384 hash slots between them. A key\'s slot is the CRC16 of its name, modulo 16,384; the node owning that slot stores the key.', view:view([]),
      deep:`The slots shown are what CLUSTER KEYSLOT returns on a real cluster (checked in CI). ${tag ? 'Only the part inside { } is hashed, so all three keys share a slot.' : 'With no { } in the name, the whole name is hashed.'}`});
    K.forEach((k, i)=> steps.push({note:`${nqEsc(k)}: CRC16 gives slot ${slot[k]}, owned by node ${own(slot[k])}.${tag && i ? ' Same hash tag, same slot, same node.' : ''}`, view:view(K.slice(0, i + 1), {[own(slot[k])]:'asked'}), log:[[`CLUSTER KEYSLOT ${k}`, `(integer) ${slot[k]}`]], metrics:[['Slot', slot[k]], ['Node', own(slot[k])]]}));
    const same = new Set(K.map(k=> slot[k])).size===1, cmd = `MSET ${K[0]} Ana ${K[1]} 3 ${K[2]} p7`;
    steps.push({note: same ? 'One MSET writes all three keys at once: they live in one slot on one node, so a multi-key command (or a transaction) works.' : 'Now write all three in one MSET. They are in different slots, so the cluster refuses: a multi-key command must touch one slot only.',
      view:view(K, same ? {[own(slot[K[0]])]:'asked'} : Object.fromEntries(N.map(n=> [n.id, K.some(k=> own(slot[k])===n.id) ? 'hot' : '']))), kind: same ? 'ok' : 'fail',
      log:[[cmd, same ? 'OK' : "(error) CROSSSLOT Keys in request don't hash to the same slot", same ? '' : 'bad']]});
    steps.push({note: same ? 'The price: everything with one hash tag lives on one node. Tag by something small, like one user, never by something huge, like a country.' : 'Put the shared part in braces, like {user:1}:name, to keep related keys together. Switch the key names in Inputs.', view:view(K)});
    return {steps};
  },
  draw:rdDraw,
};
