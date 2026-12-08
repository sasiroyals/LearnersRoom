/* 40-nosql-3-dist.js: distributed-storage models for the NoSQL module: hash rings, replication, quorums, elections,
   LSM trees (memtable, SSTables, Bloom filters, compaction) and hot partitions.

   These are deterministic educational models written for Learners Room. Each simulator takes a configuration and a
   script of client operations and returns frames: what every node holds, which messages are in flight, and what the
   client was told. The same input always gives the same frames (a seeded random source drives network jitter), so a
   lesson can be replayed and a student's change can be compared with the original.

   Faithful parts: Cassandra's Murmur3 token for a partition key (checked against the DataStax driver in
   tests/nosql/check_dist.py), the quorum rule (R + W > N), timestamp "last write wins" reconciliation, read repair and
   hinted handoff in the leaderless model, majority elections and rollback of unreplicated writes in the leader model,
   and the LSM read and write paths. Network delays, disk speeds and timeouts are stated assumptions, shown on screen. */

/* in Node (the tests) the FNV-1a hash comes from the DynamoDB model's file; in the page all files share one scope */
if(typeof module!=='undefined' && typeof nqFnv==='undefined') global.nqFnv = require('./40-nosql-2-dynamo.js').nqFnv;

/* ---------- Cassandra's Murmur3 token (Murmur3Partitioner): x64 128-bit MurmurHash3, first 64 bits, signed tail bytes ---------- */
function nqMurmur3(str){
  const M = 0xFFFFFFFFFFFFFFFFn, I = x => BigInt.asIntN(64, x), U = x => x & M;
  const rotl = (x, r)=> U((x << BigInt(r)) | (U(x) >> BigInt(64 - r)));
  const fmix = k=>{ k = U(k); k ^= k >> 33n; k = U(k*0xff51afd7ed558ccdn); k ^= k >> 33n; k = U(k*0xc4ceb9fe1a85ec53n); k ^= k >> 33n; return k; };
  const b = typeof TextEncoder!=='undefined' ? new TextEncoder().encode(str) : Buffer.from(str);
  const c1 = 0x87c37b91114253d5n, c2 = 0x4cf5ad432745937fn;
  let h1 = 0n, h2 = 0n; const nb = Math.floor(b.length / 16);
  const le = o =>{ let x = 0n; for(let i=7;i>=0;i--) x = (x << 8n) | BigInt(b[o + i]); return x; };
  for(let i=0;i<nb;i++){
    let k1 = le(i*16), k2 = le(i*16 + 8);
    k1 = U(k1*c1); k1 = rotl(k1, 31); k1 = U(k1*c2); h1 ^= k1;
    h1 = rotl(h1, 27); h1 = U(h1 + h2); h1 = U(h1*5n + 0x52dce729n);
    k2 = U(k2*c2); k2 = rotl(k2, 33); k2 = U(k2*c1); h2 ^= k2;
    h2 = rotl(h2, 31); h2 = U(h2 + h1); h2 = U(h2*5n + 0x38495ab5n);
  }
  const t = [...b.slice(nb*16)].map(x=> x > 127 ? x - 256 : x);   /* Cassandra reads the tail as signed bytes */
  let k1 = 0n, k2 = 0n;
  if(t.length > 8){ for(let i=t.length - 1;i>=8;i--) k2 ^= U(BigInt(t[i]) << BigInt((i - 8)*8)); k2 = U(k2*c2); k2 = rotl(k2, 33); k2 = U(k2*c1); h2 ^= k2; }
  if(t.length){ for(let i=Math.min(7, t.length - 1);i>=0;i--) k1 ^= U(BigInt(t[i]) << BigInt(i*8)); k1 = U(k1*c1); k1 = rotl(k1, 31); k1 = U(k1*c2); h1 ^= k1; }
  h1 ^= BigInt(b.length); h2 ^= BigInt(b.length);
  h1 = U(h1 + h2); h2 = U(h2 + h1);
  h1 = fmix(h1); h2 = fmix(h2);
  h1 = U(h1 + h2);
  return I(h1);
}
/* the ring as a fraction of a turn (0 at the top), so a scene can place tokens */
const nqTokenFrac = tok => Number((BigInt.asUintN(64, tok + (1n << 63n))) >> 11n) / 2**53;

/* ---------- a hash ring with virtual nodes ----------
   Each node takes `vnodes` tokens; a key belongs to the first token at or after its own, walking clockwise, and its
   replicas are the next distinct nodes on the way round. */
function nqRing(nodeIds, o={}){
  const v = o.vnodes || 1, toks = [];
  nodeIds.forEach(n=>{ for(let i=0;i<v;i++){ const tok = nqMurmur3(`${n}#${i}`); toks.push({tok, node:n, f:nqTokenFrac(tok), i}); } });
  toks.sort((a, b)=> a.tok < b.tok ? -1 : a.tok > b.tok ? 1 : 0);
  const R = {toks, nodes:nodeIds.slice(), vnodes:v};
  R.find = key=>{ const tok = nqMurmur3(String(key)); let i = toks.findIndex(t=> t.tok >= tok); if(i < 0) i = 0; return {tok, f:nqTokenFrac(tok), i}; };
  R.owners = (key, n)=>{ const s = R.find(key); const out = []; for(let k=0;k<toks.length && out.length < (n || 1);k++){ const t = toks[(s.i + k) % toks.length]; if(!out.includes(t.node)) out.push(t.node); } return out; };
  /* the share of the ring each node owns (the length of the arcs that end at its tokens) */
  R.shares = ()=>{ const sh = {}; nodeIds.forEach(n=> sh[n] = 0); toks.forEach((t, i)=>{ const prev = toks[(i - 1 + toks.length) % toks.length]; let d = t.f - prev.f; if(d <= 0) d += 1; if(toks.length===1) d = 1; sh[t.node] += d; }); return sh; };
  return R;
}
/* moving from N to N+1 nodes: which keys change owner under a hash ring, and under plain "hash mod N" */
function nqRebalance(keys, before, after, o={}){
  const r0 = nqRing(before, o), r1 = nqRing(after, o);
  const ringMoved = keys.filter(k=> r0.owners(k)[0]!==r1.owners(k)[0]);
  const modOf = (k, n)=> Number(BigInt.asUintN(64, nqMurmur3(String(k))) % BigInt(n));
  const modMoved = keys.filter(k=> modOf(k, before.length)!==modOf(k, after.length));
  return {ringMoved, modMoved, total:keys.length};
}

/* ---------- a seeded random source ---------- */
function nqRand(seed){ let s = (seed >>> 0) || 1; return ()=>{ s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 1e9) / 1e9; }; }

/* ---------- leaderless replication with quorums (Dynamo-style, as in Cassandra) ----------
   cfg: {nodes:['n1',…], N, W, R, lat:{n1:ms,…} (one-way delay coordinator to node), seed, readRepair:true, hinted:true}
   script: [{at, op:'write', key, val, W?} | {at, op:'read', key, R?} | {at, op:'down', node} | {at, op:'up', node}]
   Every write carries a timestamp; a read returns the newest version among the replies it waited for. */
function nqQuorumSim(cfg, script){
  const rnd = nqRand(cfg.seed || 1), N = cfg.N || 3, W0 = cfg.W || 2, R0 = cfg.R || 2, W = W0, R = R0;
  /* every node keeps the versions it has received, each with the time it arrived, so "what node X holds at time t"
     is the newest version that had arrived by t: a write is on its way to slow replicas for a while */
  const nodes = {}; cfg.nodes.forEach(n=> nodes[n] = {id:n, up:true, vers:{}, hints:[]});
  const ring = nqRing(cfg.nodes, {vnodes:cfg.vnodes || 1});
  const frames = []; let mid = 0;
  /* op.lat, when given, overrides the delays for that one operation: a client in another region reaches the replicas with other delays */
  const lat = (n, o)=> (o && o[n] != null ? o[n] : cfg.lat && cfg.lat[n] != null ? cfg.lat[n] : 5) + Math.round(rnd()*(cfg.jitter ?? 2));
  const store = (n, key, v, ts, at)=>{ (nodes[n].vers[key] = nodes[n].vers[key] || []).push({v, ts, at}); };
  const seen = (n, key, t)=>{ const vs = (nodes[n].vers[key] || []).filter(x=> x.at <= t); return vs.reduce((m, x)=> !m || x.ts > m.ts ? x : m, null); };
  const view = t => cfg.nodes.map(n=>{ const data = {}; Object.keys(nodes[n].vers).forEach(k=>{ const x = seen(n, k, t); if(x) data[k] = {v:x.v, ts:x.ts}; }); return {id:n, up:nodes[n].up, data, hints:nodes[n].hints.length}; });
  const snap = (t, note, extra={})=> frames.push({t, note, nodes:view(t), msgs:extra.msgs || [], client:extra.client || null, kind:extra.kind || 'info', via:extra.via || null});
  const results = [];
  snap(0, `${cfg.nodes.length} nodes. Every key is stored on N = ${N} of them; a write waits for W = ${W} replies and a read for R = ${R}.`, {kind:'start'});
  let ts = 1000, lastAck = null;
  /* a read with afterAck starts that many ms after the latest write was acknowledged (another client reading at once) */
  for(const op of script.slice().sort((a, b)=> a.at - b.at)){
    const t0 = op.afterAck != null && lastAck != null ? lastAck + op.afterAck : op.at;
    if(op.op==='down' || op.op==='up'){
      nodes[op.node].up = op.op==='up';
      if(op.op==='up' && cfg.hinted!==false){
        const msgs = [];
        for(const h of Object.values(nodes)){ const mine = h.hints.filter(x=> x.for===op.node); if(!mine.length) continue; h.hints = h.hints.filter(x=> x.for!==op.node);
          mine.forEach(x=>{ store(op.node, x.key, x.v, x.ts, t0 + 1); msgs.push({id:++mid, from:h.id, to:op.node, kind:'hint', label:`${x.key}=${x.v}`}); }); }
        snap(t0 + 1, `${op.node} is back.${msgs.length ? ` ${msgs.length} stored hint${msgs.length > 1 ? 's' : ''} replayed to it (hinted handoff), so it catches up on writes it missed.` : ' It missed nothing.'}`, {msgs, kind:'up'});
      } else snap(t0, op.op==='down' ? `${op.node} goes down. Its replicas stop answering.` : `${op.node} is back.`, {kind:op.op});
      continue;
    }
    const reps = ring.owners(op.key, N);
    if(op.op==='write'){
      const W = op.W || W0;
      ts += 1; const stamp = op.ts || ts;
      const sends = reps.map(n=> ({n, d:lat(n, op.lat), up:nodes[n].up}));
      snap(t0, `Write ${op.key} = ${op.val} (timestamp ${stamp}). The coordinator sends it to the ${N} replicas: ${reps.join(', ')}.`, {msgs:sends.map(s=> ({id:++mid, from:'client', to:s.n, kind:s.up ? 'write' : 'lost', label:`${op.key}=${op.val}`})), client:{op:'write', key:op.key, val:op.val, state:'sending'}, kind:'send', via:op.via});
      const acks = sends.filter(s=> s.up).sort((a, b)=> a.d - b.d);
      acks.forEach(s=> store(s.n, op.key, op.val, stamp, t0 + s.d));
      const downs = sends.filter(s=> !s.up);
      if(downs.length && cfg.hinted!==false){
        const keeper = cfg.nodes.find(n=> nodes[n].up && !reps.includes(n)) || (acks[0] && acks[0].n);
        if(keeper) downs.forEach(s=> nodes[keeper].hints.push({for:s.n, key:op.key, v:op.val, ts:stamp}));
      }
      const ok = acks.length >= W, took = ok ? acks[W - 1].d * 2 : null;
      results.push({op:'write', key:op.key, ok, took, at:t0, stamp}); if(ok) lastAck = t0 + took;
      const tEnd = ok ? t0 + took : t0 + Math.max(...sends.map(s=> s.d))*2;
      const slow = acks.slice(W).filter(s=> s.d*1 > took/2);
      snap(tEnd, ok ? `The client got its ${W}${W===1 ? 'st' : W===2 ? 'nd' : W===3 ? 'rd' : 'th'} acknowledgement after ${took} ms, so the write succeeded.${slow.length ? ` ${slow.map(s=> s.n).join(', ')} ${slow.length > 1 ? 'are' : 'is'} still receiving it.` : ''}${downs.length ? ` ${downs.map(s=> s.n).join(', ')} missed it${cfg.hinted!==false ? '; a hint was kept for later' : ''}.` : ''}`
        : `Only ${acks.length} replica${acks.length===1 ? '' : 's'} answered but W = ${W}. The write fails with an "unavailable" error (the replicas that did store it keep the value).`,
        {msgs: acks.slice(0, Math.max(W, 1)).map(s=> ({id:++mid, from:s.n, to:'client', kind:'ack', label:'ok'})), client:{op:'write', key:op.key, val:op.val, state: ok ? 'ok' : 'fail', took}, kind: ok ? 'ok' : 'fail', via:op.via});
    } else {
      const R = op.R || R0;
      const sends = reps.map(n=> ({n, d:lat(n, op.lat), up:nodes[n].up}));
      const asked = sends.filter(s=> s.up).sort((a, b)=> a.d - b.d);
      snap(t0, `Read ${op.key}. The coordinator asks the replicas and waits for the first R = ${R} answers.`, {msgs: sends.map(s=> ({id:++mid, from:'client', to:s.n, kind:s.up ? 'read' : 'lost', label:op.key})), client:{op:'read', key:op.key, state:'sending'}, kind:'send', via:op.via});
      if(asked.length < R){ results.push({op:'read', key:op.key, ok:false, at:t0}); snap(t0 + Math.max(...sends.map(s=> s.d))*2, `Only ${asked.length} replica${asked.length===1 ? '' : 's'} can answer but R = ${R}. The read fails.`, {client:{op:'read', key:op.key, state:'fail'}, kind:'fail', via:op.via}); continue; }
      const got = asked.slice(0, R).map(s=> ({n:s.n, d:s.d, v:seen(s.n, op.key, t0 + s.d)}));
      const best = got.reduce((m, g)=> g.v && (!m || g.v.ts > m.ts) ? g.v : m, null);
      const stale = got.filter(g=> !g.v || (best && g.v.ts < best.ts));
      const took = got[R - 1].d * 2, tEnd = t0 + took;
      /* fresh means: no write that had already succeeded (been acknowledged) before this read began is newer */
      const wantTs = (()=>{ let m = 0; Object.values(nodes).forEach(nd=> (nd.vers[op.key] || []).forEach(v=>{ const w = results.find(x=> x.op==='write' && x.key===op.key && x.ok && x.stamp===v.ts); if(w && w.at + w.took <= t0) m = Math.max(m, v.ts); })); return m; })();
      const fresh = !wantTs || (best && best.ts >= wantTs);
      results.push({op:'read', key:op.key, ok:true, v: best ? best.v : null, fresh, took, at:t0});
      snap(tEnd, `Answers from ${got.map(g=> `${g.n} (${g.v ? g.v.v : 'nothing'})`).join(' and ')}. The newest timestamp wins: the client reads ${best ? best.v : 'nothing'} after ${took} ms.${fresh ? '' : ' That is stale: a newer write had already succeeded, but none of the replicas this read waited for had it yet.'}`,
        {msgs: got.map(g=> ({id:++mid, from:g.n, to:'client', kind:'reply', label: g.v ? g.v.v : '∅'})), client:{op:'read', key:op.key, state: fresh ? 'ok' : 'stale', v: best ? best.v : null, took}, kind: fresh ? 'ok' : 'stale', via:op.via});
      if(cfg.readRepair!==false && best && stale.length){
        stale.forEach(g=> store(g.n, op.key, best.v, best.ts, tEnd + 1));
        snap(tEnd + 1, `Read repair: the coordinator writes ${best.v} back to ${stale.map(g=> g.n).join(', ')}, which answered with an older value.`, {msgs: stale.map(g=> ({id:++mid, from:'client', to:g.n, kind:'repair', label:best.v})), kind:'repair', via:op.via});
      }
    }
  }
  return {frames, results, ring};
}

/* ---------- leader-based replication (a MongoDB replica set, a Redis primary with replicas) ----------
   cfg: {nodes:['p','s1','s2'], lag:{s1:ms,s2:ms}, electionMs, w:1|'majority', readFrom:'primary'|'secondary', seed}
   script: [{at, op:'write', key, val} | {at, op:'read', key, from?} | {at, op:'kill', node} | {at, op:'revive', node}]
   Secondaries copy the primary's oplog after their lag. When the primary dies, the most up-to-date reachable secondary
   is elected after electionMs if a majority of members can vote. Writes that only the old primary had are rolled back
   when it returns. */
function nqLeaderSim(cfg, script){
  const ids = cfg.nodes, maj = Math.floor(ids.length / 2) + 1;
  const st = {}; ids.forEach((n, i)=> st[n] = {id:n, up:true, role: i===0 ? 'primary' : 'secondary', log:[], data:{}, term:1, rolled:[]});
  let primary = ids[0], term = 1, clock = 0, mid = 0, opn = 0; const frames = [], results = [];
  const lagOf = n => (cfg.lag && cfg.lag[n] != null) ? cfg.lag[n] : 40;
  const pending = []; /* {at, to, entry} oplog entries in flight */
  const apply = (n, e)=>{ const s = st[n]; if(s.log.some(x=> x.op===e.op)) return; s.log.push(e); s.data[e.key] = e.val; };
  const deliver = upto=>{ pending.sort((a, b)=> a.at - b.at); const done = []; while(pending.length && pending[0].at <= upto){ const p = pending.shift(); if(st[p.to].up && st[p.to].role==='secondary' && st[p.from].up){ apply(p.to, p.entry); done.push(p); } } return done; };
  const snap = (note, extra={})=> frames.push({t:clock, note, primary, term, nodes:ids.map(n=> ({id:n, up:st[n].up, role:st[n].role, data:{...st[n].data}, opTime: st[n].log.length ? st[n].log[st[n].log.length - 1].op : 0, rolled:st[n].rolled.slice()})), msgs:extra.msgs || [], client:extra.client || null, kind:extra.kind || 'info'});
  snap(`A replica set: ${primary} is the primary and takes every write; ${ids.slice(1).join(' and ')} copy its log.`, {kind:'start'});
  for(const op of script.slice().sort((a, b)=> a.at - b.at)){
    const moved = deliver(op.at); clock = Math.max(clock, op.at);
    if(moved.length) snap(`Replication catches up: ${[...new Set(moved.map(m=> m.to))].join(', ')} applied ${moved.length} entr${moved.length===1 ? 'y' : 'ies'} from the primary's log.`, {msgs:moved.map(m=> ({id:++mid, from:m.from, to:m.to, kind:'repl', label:`${m.entry.key}=${m.entry.val}`})), kind:'repl'});
    if(op.op==='write'){
      if(!primary){ results.push({op:'write', ok:false}); snap(`No primary right now, so the write ${op.key} = ${op.val} is refused. The driver retries once an election finishes.`, {client:{op:'write', state:'fail', key:op.key, val:op.val}, kind:'fail'}); continue; }
      const e = {op:++opn, key:op.key, val:op.val, term}; apply(primary, e);
      const sends = ids.filter(n=> n!==primary).map(n=> ({from:primary, to:n, at:clock + lagOf(n), entry:e}));
      sends.forEach(s=> pending.push(s));
      const w = cfg.w==='majority' ? maj : (cfg.w || 1);
      if(w===1){ results.push({op:'write', ok:true, took:2, key:op.key}); snap(`Write ${op.key} = ${op.val}. The primary stores it and answers at once (write concern w: 1). The secondaries get it later, ${ids.filter(n=> n!==primary && st[n].up).map(n=> `${n} after ${lagOf(n)} ms`).join(', ')}.`, {msgs:[{id:++mid, from:'client', to:primary, kind:'write', label:`${op.key}=${op.val}`}], client:{op:'write', state:'ok', key:op.key, val:op.val, took:2}, kind:'ok'}); }
      else {
        const ups = sends.filter(s=> st[s.to].up).sort((a, b)=> a.at - b.at);
        if(ups.length + 1 < w){ results.push({op:'write', ok:false, key:op.key}); snap(`Write ${op.key} = ${op.val} with w: "majority". Only ${ups.length + 1} of ${ids.length} members are up, so the majority acknowledgement never comes: the write times out (it may still be applied on the primary).`, {msgs:[{id:++mid, from:'client', to:primary, kind:'write', label:`${op.key}=${op.val}`}], client:{op:'write', state:'fail', key:op.key, val:op.val}, kind:'fail'}); continue; }
        const at = ups[w - 2].at; const took = at - clock + 2;
        snap(`Write ${op.key} = ${op.val} with w: "majority". The primary stores it, then waits until ${w - 1} secondar${w - 1===1 ? 'y has' : 'ies have'} copied it.`, {msgs:[{id:++mid, from:'client', to:primary, kind:'write', label:`${op.key}=${op.val}`}], client:{op:'write', state:'sending', key:op.key, val:op.val}, kind:'send'});
        const moved2 = deliver(at); clock = at;
        results.push({op:'write', ok:true, took, key:op.key});
        snap(`A majority (${w} of ${ids.length}) has it, so the client hears "ok" after ${took} ms. This write survives any single failure now.`, {msgs:moved2.map(m=> ({id:++mid, from:m.from, to:m.to, kind:'repl', label:`${m.entry.key}=${m.entry.val}`})), client:{op:'write', state:'ok', key:op.key, val:op.val, took}, kind:'ok'});
      }
    } else if(op.op==='read'){
      const from = op.from || (cfg.readFrom==='secondary' ? ids.find(n=> n!==primary && st[n].up) : primary);
      if(!from || !st[from].up){ results.push({op:'read', ok:false}); snap(`Nobody to read from.`, {kind:'fail'}); continue; }
      const v = st[from].data[op.key], latest = primary ? st[primary].data[op.key] : v;
      const fresh = v===latest;
      results.push({op:'read', ok:true, v, fresh, from});
      snap(`Read ${op.key} from ${from}: ${v===undefined ? 'nothing yet' : v}.${fresh ? '' : ` Stale: the primary already has ${latest}, but ${from} has not copied it yet (replication lag).`}`, {msgs:[{id:++mid, from:'client', to:from, kind:'read', label:op.key}, {id:++mid, from, to:'client', kind:'reply', label:v===undefined ? '∅' : String(v)}], client:{op:'read', key:op.key, v, state: fresh ? 'ok' : 'stale', from}, kind: fresh ? 'ok' : 'stale'});
    } else if(op.op==='kill'){
      st[op.node].up = false; const wasP = op.node===primary;
      if(wasP){ st[op.node].role = 'down'; primary = null; snap(`${op.node}, the primary, crashes. Writes have nowhere to go. The others notice missing heartbeats.`, {kind:'down'});
        const alive = ids.filter(n=> st[n].up);
        if(alive.length >= maj){
          clock += cfg.electionMs || 1200; deliver(clock - 1e9); /* entries still in flight from the dead primary are lost */
          for(let i=pending.length - 1;i>=0;i--) if(pending[i].from===op.node) pending.splice(i, 1);
          const best = alive.sort((a, b)=> (st[b].log.length ? st[b].log[st[b].log.length - 1].op : 0) - (st[a].log.length ? st[a].log[st[a].log.length - 1].op : 0))[0];
          term++; primary = best; st[best].role = 'primary'; ids.forEach(n=> st[n].term = term);
          const lost = st[op.node].log.filter(e=> !st[best].log.some(x=> x.op===e.op));
          snap(`Election (term ${term}): ${alive.length} of ${ids.length} members can vote, a majority. ${best} has the newest log and becomes primary after ${cfg.electionMs || 1200} ms.${lost.length ? ` ${lost.length} write${lost.length > 1 ? 's' : ''} that only the old primary had (${lost.map(e=> `${e.key}=${e.val}`).join(', ')}) ${lost.length > 1 ? 'are' : 'is'} not on the new primary.` : ''}`, {kind:'elect', msgs:alive.filter(n=> n!==best).map(n=> ({id:++mid, from:n, to:best, kind:'vote', label:'vote'}))});
        } else snap(`Only ${alive.length} of ${ids.length} members are up: no majority, so nobody can be elected. The set stays read-only.`, {kind:'fail'});
      } else { st[op.node].role = 'down'; snap(`${op.node} goes down.`, {kind:'down'}); }
    } else if(op.op==='revive'){
      const s = st[op.node]; s.up = true;
      if(primary && primary!==op.node){
        const lost = s.log.filter(e=> !st[primary].log.some(x=> x.op===e.op));
        if(lost.length){ s.rolled = lost.map(e=> `${e.key}=${e.val}`); s.log = s.log.filter(e=> !lost.includes(e)); s.data = {}; s.log.forEach(e=> s.data[e.key] = e.val); }
        st[primary].log.forEach(e=> apply(op.node, e)); s.role = 'secondary'; s.term = term;
        snap(`${op.node} comes back as a secondary and syncs from ${primary}.${lost.length ? ` Its writes that never reached a majority are rolled back: ${s.rolled.join(', ')}.` : ''}`, {kind:lost.length ? 'rollback' : 'up'});
      } else { s.role = primary ? 'secondary' : 'primary'; if(!primary) primary = op.node; snap(`${op.node} is back.`, {kind:'up'}); }
    }
  }
  const moved = deliver(clock + 1e6);
  if(moved.length){ clock = Math.max(clock, ...moved.map(m=> m.at)); snap(`Replication finishes: every live member applied the remaining entries.`, {msgs:moved.map(m=> ({id:++mid, from:m.from, to:m.to, kind:'repl', label:`${m.entry.key}=${m.entry.val}`})), kind:'repl'}); }
  return {frames, results};
}

/* ---------- Bloom filter: m bits, k hash functions (double hashing on two FNV variants) ---------- */
function nqBloom(m, k){
  const bits = new Array(m).fill(0);
  const h = s=>{ const a = nqFnv(s), b = nqFnv('#' + s) | 1; const out = []; for(let i=0;i<k;i++) out.push(((a + Math.imul(i, b)) >>> 0) % m); return out; };
  return {bits, m, k, add(s){ h(s).forEach(i=> bits[i] = 1); }, has(s){ return h(s).every(i=> bits[i]); }, pos:h};
}

/* ---------- an LSM tree (Cassandra, ScyllaDB, RocksDB): writes go to a memtable and a commit log; a full memtable
   is flushed as an immutable sorted SSTable with a Bloom filter; reads check the memtable, then SSTables newest first,
   skipping any whose filter says "definitely not here"; compaction merges SSTables and drops overwritten values and
   expired tombstones. ---------- */
class NqLsm{
  constructor(o={}){ this.limit = o.memtable || 4; this.bloomBits = o.bloomBits || 32; this.bloomK = o.bloomK || 3; this.mem = new Map(); this.log = []; this.tables = []; this.n = 0; this.ts = 0; this.gcGrace = o.gcGrace ?? 0; this.strategy = o.strategy || 'size'; }
  put(k, v){ this.ts++; const e = {k, v, ts:this.ts, tomb: v===null}; this.log.push(e); this.mem.set(k, e); const out = {wrote:'memtable', flushed:null}; if(this.mem.size >= this.limit) out.flushed = this.flush(); return out; }
  del(k){ return this.put(k, null); }
  flush(){
    if(!this.mem.size) return null;
    const rows = [...this.mem.values()].sort((a, b)=> a.k < b.k ? -1 : a.k > b.k ? 1 : 0);
    const bf = nqBloom(this.bloomBits, this.bloomK); rows.forEach(r=> bf.add(r.k));
    const t = {id:'sst-' + (++this.n), rows, bloom:bf, level:0, min:rows[0].k, max:rows[rows.length - 1].k};
    this.tables.unshift(t); this.mem = new Map(); this.log = [];
    return t;
  }
  /* returns what the read touched, in order, so the lesson can animate it */
  get(k){
    const path = [];
    if(this.mem.has(k)){ const e = this.mem.get(k); path.push({where:'memtable', hit:true}); return {v: e.tomb ? null : e.v, path, found:!e.tomb}; }
    path.push({where:'memtable', hit:false});
    for(const t of this.tables){
      if(k < t.min || k > t.max){ path.push({where:t.id, skip:'range'}); continue; }
      if(!t.bloom.has(k)){ path.push({where:t.id, skip:'bloom'}); continue; }
      const r = t.rows.find(x=> x.k===k);
      if(!r){ path.push({where:t.id, falsePositive:true}); continue; }
      path.push({where:t.id, hit:true}); return {v: r.tomb ? null : r.v, path, found:!r.tomb};
    }
    return {v:null, path, found:false};
  }
  /* size-tiered: merge every SSTable into one; newest version of each key wins; tombstones older than gcGrace go */
  compact(ids){
    const pick = ids ? this.tables.filter(t=> ids.includes(t.id)) : this.tables.slice();
    if(pick.length < 2) return null;
    const best = new Map(); let read = 0;
    for(const t of pick) for(const r of t.rows){ read++; const cur = best.get(r.k); if(!cur || r.ts > cur.ts) best.set(r.k, r); }
    const rows = [...best.values()].filter(r=> !(r.tomb && this.ts - r.ts >= this.gcGrace)).sort((a, b)=> a.k < b.k ? -1 : a.k > b.k ? 1 : 0);
    const bf = nqBloom(this.bloomBits, this.bloomK); rows.forEach(r=> bf.add(r.k));
    const t = {id:'sst-' + (++this.n), rows, bloom:bf, level:1, min: rows.length ? rows[0].k : '', max: rows.length ? rows[rows.length - 1].k : ''};
    const at = this.tables.indexOf(pick[pick.length - 1]);
    this.tables = this.tables.filter(x=> !pick.includes(x));
    this.tables.splice(Math.min(at, this.tables.length), 0, t);
    return {table:t, read, wrote:rows.length, dropped: read - rows.length, from:pick.map(p=> p.id)};
  }
}

/* ---------- hot partitions: requests per partition against a per-partition limit ----------
   reqs: [{key, n}] requests a second per partition key; parts: number of partitions; cap: units a second one
   partition can serve (DynamoDB documents 1,000 write units and 3,000 read units per partition). */
function nqHotLoad(reqs, parts, cap, place){
  const load = new Array(parts).fill(0), keys = Array.from({length:parts}, ()=> []);
  reqs.forEach(r=>{ const p = place ? place(r.key, parts) : nqFnv(r.key) % parts; load[p] += r.n; keys[p].push(r.key); });
  const served = load.map(l=> Math.min(l, cap)), throttled = load.map((l, i)=> l - served[i]);
  const total = load.reduce((s, x)=> s + x, 0);
  return {load, served, throttled, keys, total, throttledTotal: throttled.reduce((s, x)=> s + x, 0), capacity: parts*cap};
}

if(typeof module!=='undefined') module.exports = Object.assign(module.exports || {}, {nqMurmur3, nqTokenFrac, nqRing, nqRebalance, nqRand, nqQuorumSim, nqLeaderSim, nqBloom, NqLsm, nqHotLoad});
