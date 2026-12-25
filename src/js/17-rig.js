/* 17-rig.js: the Rig, a reusable infrastructure simulator drawn in SVG.
   Used by the home page hero, the System Design "Operate it" labs and the architecture playground.

   Two halves:
   - RigModel.solve(spec) is the maths. Traffic enters at the clients and flows along the edges. Each part has a
     capacity per instance (requests a second) and a service time. What a part cannot serve fails there. Waiting
     time at a part grows as 1 / (1 - utilisation), the standard single-queue result, and latency percentiles come
     from sampling 2,000 requests through those waits. These are teaching models with stated assumptions, not benchmarks.
   - Rig.mount(el, opts) is the picture: crisp vector parts, wires whose thickness follows the traffic, packets that
     travel along them, states (calm, busy, hot, overloaded, down), tooltips, zoom, pan and full screen. */

/* ---------- the parts ---------- */
/* cap: requests a second one instance can serve. ms: time one request spends inside it when idle.
   cost: assumed monthly price of one instance in US dollars, rounded from typical cloud list prices (2 vCPU class). */
import { RM, esc } from './00-core.js';
import { s3Fit, s3Grid, s3Image, s3Light, s3Picture, s3Plate, s3Road } from './17b-scene.js';
import { lrMaybe, lrMod } from './00c-loader.js';
export const RIG_KINDS = {
  client:  {name:'Clients',        short:'Users',       cap:Infinity, ms:0,   cost:0,   tint:'#3D6BE0', help:'Browsers and phones sending requests.'},
  dns:     {name:'DNS',            short:'DNS',         cap:500000,   ms:1,   cost:20,  tint:'#4F5BD5', help:'Turns a name into an address. Answers are cached, so it is cheap per request.'},
  cdn:     {name:'CDN edge',       short:'CDN',         cap:400000,   ms:6,   cost:120, tint:'#0E8FB0', help:'Serves files and cacheable pages from a city near the user. Misses go to the origin.'},
  firewall:{name:'Firewall',       short:'Firewall',    cap:150000,   ms:0.3, cost:60,  tint:'#A4441C', help:'Drops traffic that breaks the rules before it reaches anything else.'},
  lb:      {name:'Load balancer',  short:'LB',          cap:60000,    ms:0.5, cost:25,  tint:'#2F6FEB', help:'One address in front of many servers. Picks a healthy server for every request.'},
  gateway: {name:'API gateway',    short:'Gateway',     cap:25000,    ms:2,   cost:90,  tint:'#1F8A9E', help:'Checks the key, applies rate limits, then routes each call to the right service.'},
  web:     {name:'Web server',     short:'Web',         cap:4000,     ms:3,   cost:60,  tint:'#0B87C9', help:'Serves pages and passes API calls to the application servers.'},
  app:     {name:'App server',     short:'App',         cap:1200,     ms:12,  cost:70,  tint:'#5B54E8', help:'Runs your code. Stateless, so you can add copies when traffic grows.'},
  worker:  {name:'Worker',         short:'Worker',      cap:300,      ms:40,  cost:70,  tint:'#C98A0B', help:'Takes jobs from a queue and does the slow work in the background.'},
  cache:   {name:'Redis cache',    short:'Redis',       cap:100000,   ms:0.8, cost:110, tint:'#0F9488', help:'Keeps hot data in memory. A hit costs under a millisecond; a miss falls through to the database.'},
  sql:     {name:'SQL database',   short:'Postgres',    cap:4000,     ms:6,   cost:380, tint:'#2E5BD8', help:'The source of truth. Strong consistency and joins, but one primary takes every write.'},
  nosql:   {name:'NoSQL store',    short:'NoSQL',       cap:15000,    ms:4,   cost:420, tint:'#178A55', help:'Spreads keys across many nodes. Scales writes, gives up joins.'},
  queue:   {name:'Message queue',  short:'Queue',       cap:50000,    ms:1,   cost:40,  tint:'#C97B12', help:'Holds jobs until a worker is free, so a burst waits instead of failing.'},
  kafka:   {name:'Kafka log',      short:'Kafka',       cap:200000,   ms:2,   cost:300, tint:'#4B5C9E', help:'An ordered log many consumers can read at their own pace, and replay.'},
  blob:    {name:'Object storage', short:'S3',          cap:80000,    ms:25,  cost:30,  tint:'#A65A1C', help:'Cheap, durable storage for files and images, read by URL.'},
  ratelimit:{name:'Rate limiter',  short:'Limiter',     cap:10000,    ms:0.3, cost:40,  tint:'#7F9A12', help:'Lets through up to a set number of requests a second per instance and rejects the rest at once (HTTP 429), so a surge cannot reach what is behind it.'},
  monitor: {name:'Metrics and logs', short:'Telemetry', cap:50000,    ms:1,   cost:150, tint:'#4E78C4', help:'Collects a log line and metrics for every request a part serves. It sits beside the request path: if it falls behind, telemetry is lost but users are not affected.'},
  /* search: cap is queries a second one machine (one copy of one shard) can answer; wcap is documents a second it can
     index (adding a short document to an inverted index is cheaper than answering a query). Instances are copies of every shard. */
  search:  {name:'Search index',   short:'Search',      cap:2000,     ms:10,  cost:250, tint:'#6D4FC2', wcap:10000, help:'An inverted index split into shards. Every query asks one copy of every shard and waits for the slowest, so copies add query capacity and more shards make the slow end slower. Every new document is indexed on each copy of its shard, so copies do not add indexing capacity. One machine answers about 2,000 queries or indexes about 10,000 short documents a second (assumed). New documents become searchable at the next refresh, every 1 s by default.'},
  /* ws: cap is messages a second one instance relays; conns is open connections one instance holds (memory bound). */
  ws:      {name:'WebSocket gateway', short:'WebSocket', cap:20000,   ms:1,   cost:70,  tint:'#7A3E9D', conns:100000, help:'Keeps one open connection to every online user and pushes new messages down it. The "anything new?" checks users would otherwise poll for are answered over that connection and go no further, so only real messages reach the servers behind it. Its limit is open connections: users online = check rate × poll interval.'},
  /* stream: cap is events a second one instance processes. */
  stream:  {name:'Stream processor', short:'Flink',     cap:20000,    ms:2,   cost:150, tint:'#2C7A7B', help:'Reads events from a log or queue and keeps running totals per key in memory. At the end of each time window it writes one result per key that changed, instead of one write per event, so the store behind it sees far fewer writes. Results are up to one window behind.'},
  /* ext: cap is the whole quota the provider gives you, not per instance; you cannot add servers to it. */
  ext:     {name:'External API',   short:'Provider',    cap:1000,     ms:120, cost:0,   tint:'#5D7FAE', help:'A service someone else runs: a card network, an email, SMS or push provider. It is called once for every write the part sends (a payment, an email, a push); reads do not call it. You cannot add servers to it: calls above your quota are refused, and every call crosses the internet, so a user waiting on it waits about 120 ms more. Its fees are per call and not in the cost here.'},
  /* auth: cap is session checks a second per instance. */
  auth:    {name:'Auth service',   short:'Auth',        cap:5000,     ms:3,   cost:70,  tint:'#B5476B', help:'Checks who is calling before a request reaches the services. With session lookups every request is checked here, so it carries all traffic and if it fails everything fails. With signed tokens the caller checks the signature itself, and only sign-ins and token refreshes (assumed 1 request in 100) reach it.'},
  /* --- the second batch: time, failure isolation, discovery, change capture, location and analytics --- */
  /* cron: a source of work, not a server; instances are the leader and its standbys (one fires, the rest wait). */
  cron:    {name:'Scheduler',      short:'Cron',        cap:Infinity, ms:0,   cost:40,  tint:'#8C5A2B', help:'Starts jobs on a timetable, without any user asking: reminders, reports, renewals. If every job is due at the top of the minute, they all start in the same second; spreading them over the minute (jitter) turns that spike into a steady trickle. One instance fires at a time; standbys take over when it dies, and with none left, jobs are missed.'},
  /* breaker: a small piece of logic in the caller, drawn as a part so you can see where it sits. */
  breaker: {name:'Circuit breaker', short:'Breaker',    cap:200000,   ms:0.1, cost:0,   tint:'#B8433A', help:'Watches the calls to the part behind it. When more than half of them fail, it opens: calls are answered at once (with a fallback answer, or a fast error) instead of waiting 2 s for a timeout, so the caller does not run out of connections and the failing part gets room to recover.'},
  /* registry: a side part like telemetry; services that call other services directly look instances up in it. */
  registry:{name:'Service registry', short:'Registry',  cap:20000,    ms:1,   cost:60,  tint:'#4A7C59', help:'Keeps the list of healthy instances of every service, from their heartbeats. A service wired to it calls other services only on instances that are alive, once a dead one has missed its health check. Without it, a service calling another directly uses a fixed list of addresses and keeps sending dead instances their share.'},
  /* cdc: reads a database's commit log; adds no load to the user's request. */
  cdc:     {name:'Change data capture', short:'CDC',      cap:50000,    ms:1,   cost:80,  tint:'#3F6FA0', help:'Reads the database\'s commit log and publishes every committed write as an event, to Kafka or a queue. The app writes once, to the database; search indexes, caches and warehouses are updated from the events. If something downstream is slow or down, events wait and users are not affected.'},
  /* geo: cap is units of work a second per instance: one unit per cell read, one per 100 points scanned. */
  geo:     {name:'Geo index',      short:'Geo',         cap:20000,    ms:1,   cost:200, tint:'#2E8B57', help:'Finds things near a point by splitting the map into cells (geohash). A nearby search reads every cell that overlaps the circle and scans the points in them. Small cells mean many cells per search; big cells mean many points to scan. The best cell size depends on the search radius and how crowded the map is.'},
  /* dwh: scans columns in parallel on every node; cap is not used (see the scan maths in solve). */
  dwh:     {name:'Data warehouse', short:'Warehouse',   cap:50000,    ms:0,   cost:900, tint:'#5D4A8A', help:'A columnar store for reports. A report scans data in parallel on every node, so its time is data scanned ÷ (4 GB/s × nodes) (assumed). Splitting the data by day (partitioning) lets a report of the last week read only that week. Running the same reports on the production database steals its capacity from users.'},
};
/* ---------- AI parts (AI System Design, 70-aisd-0-model.js) ----------
   A kind with prep(node) works its capacity, service time and price out from the node's own settings instead of the
   fixed numbers: prep returns {cap, ms, cost, facts}. */
Object.assign(RIG_KINDS, {
  /* gpu: one instance is one copy of the model (on `tp` GPUs). cap is requests a second it finishes, from aiServe;
     ms is the time to its first token, because the answer streams; cost is the GPUs' hourly price × 730 hours. */
  gpu:     {name:'GPU model server', short:'GPU',       cap:20,       ms:40,  cost:5022, tint:'#7B4FD6', help:'Runs one copy of a language model on one or more GPUs and generates tokens for many requests at once in a shared batch. How many requests a second it finishes is worked out from the model size, GPU memory and memory bandwidth (see AI System Design). Users see the first token after the prompt is read, and the rest streams.',
    prep(n){ if(typeof lrMaybe('sd').aiServe!=='function') return null;
      const S = lrMod('sd').aiServe({gpu:n.gpu, model:n.model, bits:n.bits, tp:n.tp, prompt:n.prompt, output:n.output, batching:n.batching, paged:n.paged});
      if(!S.batch) return {cap:0, ms:0, cost:S.usdHour*730, facts:[['Does not fit', S.fits ? 'no room left for even one request\'s KV cache' : `weights ${lrMod('sd').aiFmt.gb(S.weights)} > usable memory ${lrMod('sd').aiFmt.gb(S.mem)}`]]};
      return {cap:S.rps, ms:S.ttft*1000, cost:S.usdHour*730, facts:[['Model', `${S.M.name}, ${S.bits}-bit, on ${S.tp} × ${S.G.name}`], ['Batch', `${S.batch} requests (KV cache room for ${S.memBatch})`], ['Each request', `${S.P} tokens in, ${S.O} out: first token ${lrMod('sd').aiFmt.ms(S.ttft)}, then ${Math.round(S.perUser)} tokens/s`], ['Throughput', `${lrMod('sd').aiFmt.n(S.tokS)} output tokens/s per copy`]]}; }},
  /* vector: one instance is one full copy of an HNSW index (all its shards); cap is queries a second, ms the search
     time, cost every shard machine. aiVector (70-aisd-1-retrieval.js) works them out from the vectors, size and ef. */
  vector:  {name:'Vector store',   short:'Vectors',     cap:5000,     ms:1.1, cost:313, tint:'#C2417A', help:'Stores embeddings (lists of numbers that stand for the meaning of text or images) and finds the nearest ones to a query with an approximate index such as HNSW. Copies add query capacity; shards split vectors that do not fit in one machine\'s memory.',
    prep(n){ if(typeof lrMaybe('sd').aiVector!=='function') return null;
      const V = lrMod('sd').aiVector({n:n.vectors, dims:n.dims, bits:n.bits, ef:n.ef});
      return {cap:V.qps, ms:V.ms, cost:V.usdMonth, facts:[['Index', `${rigFmt.rps(V.n)} vectors × ${V.dims} numbers (${V.bits===8 ? 'int8' : 'float32'}): ${lrMod('sd').aiFmt.gb(V.bytes)}`], ['Shards per copy', `${V.shards} × ${lrMod('sd').AI_SHARD.name} (${rigFmt.rps(V.perShard)} vectors each)`], ['Each query', `about ${V.comps.toLocaleString('en')} distances per shard, ${V.ms.toFixed(1)} ms`]]}; }},
  /* embed: an encoder model on one L4 GPU turning text into vectors; cap is short queries a second (aiEmbed). */
  embed:   {name:'Embedding service', short:'Embed',    cap:4600,     ms:5.2, cost:588, tint:'#B5651D', help:'Runs an encoder model on a GPU that turns a piece of text into a vector, its embedding. The same model must embed the documents and the questions, or their vectors cannot be compared.',
    prep(n){ if(typeof lrMaybe('sd').aiEmbed!=='function') return null;
      const E = lrMod('sd').aiEmbed({model:n.model});
      return {cap:E.queryS, ms:E.queryMs, cost:E.usdHour*730, facts:[['Model', `${E.E.name}: ${E.E.dims} numbers per vector, on 1 × ${E.G.name}`], ['Throughput', `${lrMod('sd').aiFmt.n(E.tokS)} tokens/s: ${lrMod('sd').aiFmt.n(E.queryS)} questions or ${lrMod('sd').aiFmt.n(E.chunkS)} 400-token chunks a second`]]}; }},
  /* semcache: a semantic cache, one vector-store machine holding the embeddings of answered prompts (aiVector);
     the hit rate belongs to the traffic, set on the flow, not to the part */
  semcache:{name:'Semantic cache', short:'Sem cache',   cap:8560,     ms:1.7, cost:313, tint:'#13808A', help:'Keeps answers to earlier prompts with the embedding of each prompt. A new prompt whose embedding is close enough to a stored one gets the stored answer without calling the model. Set the closeness threshold too low and people get answers to a different question.',
    prep(n){ if(typeof lrMaybe('sd').aiVector!=='function') return null;
      const V = lrMod('sd').aiVector({n:n.entries || 1e6, dims:n.dims || 384});
      return {cap:V.qps, ms:V.ms + 1, cost:V.usdMonth, facts:[['Cached prompts', `${rigFmt.rps(V.n)} embeddings × ${V.dims} numbers: ${lrMod('sd').aiFmt.gb(V.bytes)} on ${V.shards} × ${lrMod('sd').AI_SHARD.name}`], ['Each lookup', `nearest stored prompt in ${V.ms.toFixed(1)} ms, plus 1 ms to fetch the answer`]]}; }},
  /* guard: a guardrail classifier (a small encoder on one L4) reading each request's text once (aiGuard) */
  guard:   {name:'Guardrail', short:'Guard',            cap:917,      ms:6.1, cost:588, tint:'#9E3A52', help:'Checks text going into the model, or coming out of it, with a small classifier model: prompt attacks, private data, unsafe content. It adds a few milliseconds and must decide what happens when it fails: block everything (fail closed) or let everything through (fail open).',
    prep(n){ if(typeof lrMaybe('sd').aiGuard!=='function') return null;
      const Gd = lrMod('sd').aiGuard({model:n.model, tokens:n.tokens});
      return {cap:Gd.qps, ms:Gd.ms, cost:Gd.usdHour*730, facts:[['Classifier', `${Gd.E.name} on 1 × ${Gd.G.name}: ${lrMod('sd').aiFmt.n(Gd.tokS)} tokens/s`], ['Each check', `${Gd.tokens.toLocaleString('en')} tokens read, ${Gd.ms.toFixed(1)} ms`]]}; }},
});
export const RIG_SEM_HIT = .3;          /* default share of questions a semantic cache answers (the AI SD semantic caching lab gets 35% at a safe threshold) */
export const RIG_AUTH_LOGINS = .01;   /* share of requests that are sign-ins or token refreshes when signed tokens are used (assumed) */
export const RIG_POOL = 200;           /* requests one web, app or worker instance can have in flight at once (assumed) */
export const RIG_ROW_SCAN = 0.5;       /* GB a second one production SQL or NoSQL instance scans for a report: row storage, no column pruning (assumed) */
export const RIG_DWH_SCAN = 4;         /* GB a second one warehouse node scans (assumed) */
/* geohash precision levels and the approximate width of one cell */
export const RIG_GEO_CELLS = [{p:4, km:39}, {p:5, km:4.9}, {p:6, km:1.2}, {p:7, km:0.15}, {p:8, km:0.038}];
export function rigGeoCost(cellKm, radiusKm, density){
  const side = Math.ceil(2*radiusKm/cellKm) + 1, cells = side*side, points = cells*cellKm*cellKm*density;
  return {cells, points, units: cells + points/100};
}
export const RIG_NET_MS = 35;    /* one trip over the internet, client to our first part */
export const RIG_DC_MS = 0.5;    /* one hop between our own machines */
export const RIG_TIMEOUT = 2000; /* a request slower than this counts as failed */

/* ---------- the maths ---------- */
/* A small seeded random source, so the same settings always give the same numbers on screen. */
export function rigRand(seed){ let s = seed>>>0 || 1; return ()=>{ s ^= s<<13; s ^= s>>>17; s ^= s<<5; return ((s>>>0) % 1e9) / 1e9; }; }
export const RigModel = {
  /* spec: {nodes:[{id, kind, n, cap, ms, down, hit, replicas, shards, weights}], edges:[[from,to]], rps, reads (0..1)}
     n: instances; down: how many of them are dead; hit: cache or CDN hit rate (0..1);
     replicas (sql): read replicas beside the primary; weights: share of traffic per instance (load balancer algorithms).
     Optional traffic shape, used by Interview Challenges (absent everywhere else, so nothing else changes):
     hot (0..1): share of the traffic to a sharded store or a cache cluster that lands on its single hottest key.
       Keys are hashed to units (shards, or nodes for NoSQL and Redis), so the unit holding that key gets
       hot + (1 - hot)/units of the load and saturates first: the usable capacity is total / (units*hot + 1 - hot).
       Copies of the same unit (read replicas) multiply it; a CDN edge is not affected (every edge holds a copy).
     fanout (>= 1): every write a web, app or worker server sends to a database or cache becomes this many writes
       (one post copied into each follower's timeline). Writes sent to a queue are not multiplied: the consumer
       that takes the job does the copying.
     scatter (true/false): the data is split by document, not by key, so every read asks every shard of a database
       and waits for the slowest. Read capacity then does not grow with shards, and each read's time at the store
       is the slowest of one wait per shard.
     Settings of the newer parts: poll (ws: seconds between the checks users would otherwise poll with, default 5);
     win, keys (stream: window in seconds, default 10, and distinct keys being counted, default 1,000);
     mode (auth: 'session', the default, or 'token').
     A challenge can fix the facts of its world that a part's settings would otherwise choose: spec.poll (how often users
     would poll), spec.keys (distinct keys a stream processor counts) and spec.quota (an outside API's quota).
     Second batch: jobs, spread (cron: jobs a minute, default 6,000; spread over the minute or all at :00 when spec.t,
     the current second, is given); fallback (breaker); ttl (registry: seconds before a dead instance is noticed;
     nodes carry downFor, seconds since their instances died); cell (geo: index into RIG_GEO_CELLS, default 2) with
     spec.radius (km, default 2) and spec.density (points per km², default 100); part (dwh: partitioned by day) with
     spec.scan (GB a report reads without partitions, default 200), spec.days (days a report needs, default 7) and
     spec.keep (days kept, default 365); spec.olap (share of reads that are reports, else the warehouse's olap setting; without a warehouse they scan the
     production store at RIG_ROW_SCAN).
     Two passes: the first finds failing dependencies; the second opens circuit breakers on them and limits callers
     of outside APIs and other services to RIG_POOL requests in flight per instance (a call to a failing part holds
     one for the 2 s timeout).
     Returns per node: offered, served, failed, util, wait, and `facts` ([label, value] rows the tooltip shows);
     per edge: rate, fail; totals: ok, failed, p50, p95, p99, cost. */
  solve(spec){
    const one = RigModel.pass(spec, {cap:{}, open:{}});
    /* second pass: what the first one showed about failing dependencies */
    const X = {cap:{}, open:{}}; let again = false;
    const N = {}; spec.nodes.forEach(n=> N[n.id] = n);
    const outs = id=> spec.edges.filter(e=> e[0]===id && N[e[1]]).map(e=> e[1]);
    const failing = id=>{ const r = one.node[id]; return r && r.offered > 0 && r.failed/r.offered > .5; };
    spec.nodes.forEach(n=>{ if(n.kind==='breaker' && outs(n.id).some(failing)){ X.open[n.id] = true; again = true; } });
    const resp = (id, seen)=>{ const n = N[id], r = one.node[id]; if(!r) return 0;
      if(n.kind==='breaker') return X.open[id] ? RIG_KINDS.breaker.ms : Math.max(0, ...outs(id).map(c=> resp(c)));
      if(r.offered > 0 && (n.n || 1) - (n.down || 0) <= 0) return RIG_TIMEOUT;   /* nobody answers: the call waits out the timeout */
      if(n.kind==='ext') return r.ms || 0;                                         /* above the quota the provider refuses at once (429) */
      if(failing(id)) return RIG_TIMEOUT;
      return Math.min(RIG_TIMEOUT, r.wait || 0); };
    spec.nodes.forEach(n=>{ if(!['web', 'app', 'worker'].includes(n.kind)) return;
      const r = one.node[n.id], deps = outs(n.id).filter(c=> ['ext', 'breaker', 'web', 'app', 'worker'].includes(N[c].kind));
      if(!deps.length || !r.served) return;
      const t = (r.ms || 0) + deps.reduce((s, c)=> s + (one.edge[n.id+'>'+c].rate/r.served)*resp(c), 0);
      const per = RIG_POOL*1000/t, base = n.cap || RIG_KINDS[n.kind].cap;
      if(per < base){ X.cap[n.id] = per; again = true; } });
    if(!again) return one;
    const two = RigModel.pass(spec, X);
    Object.keys(X.cap).forEach(id=> two.node[id].facts.push(['Held by slow calls', `${rigFmt.rps(X.cap[id])}/s per instance (${RIG_POOL} in flight)`]));
    return two;
  },
  pass(spec, X){
    const N = {}, kids = {}, R = {};
    spec.nodes.forEach(n=>{ N[n.id] = n; kids[n.id] = []; });
    spec.edges.forEach(([a,b])=>{ if(N[a] && N[b]) kids[a].push(b); });
    const reads = spec.reads==null ? .9 : spec.reads;
    const hot = Math.max(0, Math.min(.99, spec.hot || 0)), fan = Math.max(1, spec.fanout || 1);
    const hotF = units=> hot > 0 && units > 1 ? 1/(units*hot + 1 - hot) : 1;
    const info = id=>{ const n = N[id], K = RIG_KINDS[n.kind], pre = K.prep ? K.prep(n) : null;
      const inst = Math.max(0, (n.n||1) - (n.down||0));
      let per = n.kind==='ext' && spec.quota ? spec.quota : n.cap || (pre ? pre.cap : K.cap);
      if(X.cap[id]!=null) per = Math.min(per, X.cap[id]);
      let cap = n.kind==='cron' ? (inst > 0 ? Infinity : 0) : per * inst;
      return {n, K, inst, cap, pre, ms: n.ms!=null ? n.ms : pre ? pre.ms : K.ms}; };
    spec.nodes.forEach(n=>{ R[n.id] = {offered:0, served:0, failed:0, reads:0, writes:0, copies:0, util:0, wait:0, inst:[]}; });
    const E = {}; spec.edges.forEach(([a,b])=> E[a+'>'+b] = {rate:0, fail:0});
    /* traffic arrives in topological order; graphs here are small, so relax a few times */
    const order = rigTopo(spec.nodes.map(n=>n.id), kids);
    const roots = spec.nodes.filter(n=>n.kind==='client' || n.kind==='cron');
    roots.forEach(n=>{ if(n.kind==='client'){ R[n.id].reads += spec.rps*reads; R[n.id].writes += spec.rps*(1-reads); return; }
      /* a scheduler: every job of the minute in one second unless spread; the average when no clock is given */
      const jobs = spec.jobs || n.jobs || 6000;
      R[n.id].writes += n.spread || spec.t==null ? jobs/60 : (Math.floor(spec.t) % 60===0 ? jobs : 0); });
    /* parts that only receive copies through change data capture: their trouble is lag, not a failed user request */
    const userReach = new Set(), stk = roots.map(n=> n.id);
    while(stk.length){ const x = stk.pop(); if(userReach.has(x)) continue; userReach.add(x); if(N[x].kind==='cdc') continue; kids[x].forEach(c=> stk.push(c)); }
    /* registry heartbeats: one a second from every instance of the services wired to it and of the services they call */
    spec.nodes.filter(n=> n.kind==='registry').forEach(g=>{ const seen = new Set();
      spec.edges.filter(e=> e[1]===g.id).forEach(([a])=>{ seen.add(a); kids[a].forEach(c=>{ if(['web', 'app', 'worker'].includes(N[c].kind)) seen.add(c); }); });
      seen.forEach(id=>{ R[g.id].writes += N[id].n || 1; }); });
    /* does a caller find live instances through a registry? */
    const knows = (caller, callee)=>{ const regs = kids[caller].filter(c=> N[c].kind==='registry' && info(c).inst > 0);
      if(!regs.length) return false; const ttl = Math.min(...regs.map(c=> N[c].ttl || 10)); return (N[callee].downFor || 0) >= ttl; };
    for(const id of order){
      const r = R[id], I = info(id), k = I.n.kind, chAll = kids[id];
      /* telemetry collectors are taps beside the path: they get a copy of what this part served, and are not a route */
      const mons = chAll.filter(c=> N[c].kind==='monitor' || N[c].kind==='registry'), ch = mons.length ? chAll.filter(c=> !mons.includes(c)) : chAll;
      let inR = r.reads, inW = r.writes; const offered0 = inR + inW;
      r.offered = offered0;
      /* a service called straight from other services, by a fixed list of addresses: its dead instances still get
         their share until the caller learns from a registry that they are gone */
      let blindLost = 0;
      if(['web', 'app', 'worker'].includes(k) && I.n.down > 0 && offered0 > 0){
        const callers = spec.edges.filter(e=> e[1]===id && N[e[0]] && ['web', 'app', 'worker', 'breaker'].includes(N[e[0]].kind));
        const blind = callers.reduce((s, [a])=>{ const via = N[a].kind==='breaker' ? spec.edges.filter(e=> e[1]===a).map(e=> e[0]) : [a];
          return s + (via.some(c=> knows(c, id)) ? 0 : E[a+'>'+id].rate); }, 0);
        blindLost = Math.min(offered0, blind*Math.min(1, I.n.down/(I.n.n || 1)));
        if(blindLost > 0){ const f = 1 - blindLost/offered0; inR *= f; inW *= f; r.facts = [['Sent to dead instances', `${rigFmt.rps(blindLost)}/s (no registry, or not noticed yet)`]]; }
      }
      const offered = inR + inW;
      /* a report sent to a production store scans the whole table on one instance: scan ÷ RIG_ROW_SCAN seconds of
         its time, which would otherwise have answered that many seconds' worth of normal reads */
      const repCost = (spec.scan || 200)/RIG_ROW_SCAN*(I.n.cap || I.K.cap);
      const inRc = (k==='sql' || k==='nosql') && r.heavy ? inR + r.heavy*(repCost - 1) : inR;
      /* a database with read replicas: writes on the primary, reads spread over every copy */
      let capR = I.cap, capW = I.cap;
      if(k==='sql' && I.n.replicas){ capR = I.cap * (1 + I.n.replicas); }
      const sh = I.n.shards > 1 ? I.n.shards : 1;
      if((k==='sql' || k==='nosql') && sh > 1){ capR *= sh; capW *= sh; }
      if(k==='sql' || k==='nosql'){
        const hf = hotF(k==='nosql' ? Math.max(1, I.inst)*sh : sh);
        capW *= hf;
        if(spec.scatter) capR /= sh; else capR *= hf;
      }
      if(k==='cache') I.cap *= hotF(I.inst);
      let servedR, servedW;
      r.facts = r.facts && blindLost > 0 ? r.facts : (I.pre && I.pre.facts ? I.pre.facts.slice() : []);
      if(r.heavy) r.facts.push(['Reports', `${r.heavy < 10 ? r.heavy.toFixed(2) : rigFmt.rps(r.heavy)}/s, each scanning ${spec.scan || 200} GB: ${rigFmt.ms(1000*(spec.scan || 200)/RIG_ROW_SCAN)} of one instance`]);
      if(k==='cron'){
        servedR = 0; servedW = I.inst > 0 ? inW : 0; r.util = 0;
        r.facts.push(['Jobs', `${rigFmt.rps(spec.jobs || I.n.jobs || 6000)} a minute, ${I.n.spread ? 'spread over the minute' : 'all due at :00'}`]);
        if(I.inst <= 0) r.facts.push(['Missed', 'every job: no scheduler instance is alive']);
      } else if(k==='breaker'){
        const open = !!X.open[id];
        servedR = open && !I.n.fallback ? 0 : inR; servedW = open && !I.n.fallback ? 0 : inW; r.util = 0; r.open = open;
        r.facts.push(['State', open ? (I.n.fallback ? 'Open: answering with the fallback' : 'Open: failing fast') : 'Closed: calls pass through']);
      } else if(k==='geo'){
        const cell = RIG_GEO_CELLS[I.n.cell==null ? 2 : I.n.cell] || RIG_GEO_CELLS[2], rad = spec.radius || I.n.radius || 2, dens = spec.density || I.n.density || 100;
        const g = rigGeoCost(cell.km, rad, dens), capU = I.cap;
        const use = capU ? (inR*g.units + inW)/capU : (offered ? 9 : 0), f = I.inst <= 0 ? 0 : use > 1 ? 1/use : 1;
        servedR = inR*f; servedW = inW*f; r.util = use; I.ms = 1 + g.units*.05;
        r.facts.push(['Cells', `${cell.km >= 1 ? cell.km + ' km' : Math.round(cell.km*1000) + ' m'} wide (geohash ${cell.p}); a ${rad} km search reads ${g.cells}`], ['Points scanned', `${rigFmt.rps(g.points)} a search (${rigFmt.rps(dens)} per km²)`], ['Searches each instance', `${rigFmt.rps((I.n.cap || I.K.cap)/g.units)}/s`]);
      } else if(k==='dwh'){
        const scan = (spec.scan || I.n.scan || 200)*(I.n.part ? (spec.days || 7)/(spec.keep || 365) : 1), rate = RIG_DWH_SCAN*I.inst;
        const capQ = rate > 0 ? rate/scan : 0, capL = I.cap;
        /* reports and loads are counted apart: appending new rows does not wait behind a long scan */
        const useQ = capQ ? inR/capQ : (inR ? 9 : 0), useL = capL ? inW/capL : (inW ? 9 : 0), up = I.inst > 0 ? 1 : 0;
        servedR = inR*up*(useQ > 1 ? 1/useQ : 1); servedW = inW*up*(useL > 1 ? 1/useL : 1); r.util = Math.max(useQ, useL); I.ms = rate > 0 ? 1000*scan/rate : 0;
        r.facts.push(['Each report reads', `${scan >= 10 ? Math.round(scan) : scan.toFixed(1)} GB${I.n.part ? ' (only the days it needs)' : ' (everything: not partitioned)'}`], ['Report time', rigFmt.ms(I.ms)], ['Reports a second', rigFmt.rps(capQ)]);
      } else if(k==='search'){
        /* a query uses one machine of every shard: query capacity is per copy, not per shard. An indexed document
           uses one machine on every copy of its shard: indexing capacity is per shard, not per copy. */
        const per = I.n.cap || I.K.cap, qCap = per*I.inst, wCap = I.inst > 0 ? I.K.wcap*sh : 0;
        const use = (qCap ? inR/qCap : (inR ? 9 : 0)) + (wCap ? inW/wCap : (inW ? 9 : 0));
        const f = I.inst <= 0 ? 0 : use > 1 ? 1/use : 1;
        servedR = inR*f; servedW = inW*f; r.util = use;
        r.facts.push(['Query capacity', `${rigFmt.rps(qCap)}/s (one copy of each of ${sh} shard${sh > 1 ? 's' : ''} per query)`], ['Indexing capacity', `${rigFmt.rps(wCap)}/s (each document on all ${I.inst} cop${I.inst===1 ? 'y' : 'ies'})`], ['Machines', String((I.n.n || 1)*sh)]);
      } else if(k==='ws'){
        /* users online, by Little's law: they would each check every `poll` seconds, so online = check rate × poll */
        const poll = spec.poll || I.n.poll || 5, online = inR*poll, connCap = (I.K.conns)*I.inst, msgCap = I.cap;
        const okConn = online <= 0 ? 1 : I.inst <= 0 ? 0 : Math.min(1, connCap/online);
        const uM = msgCap ? inW/msgCap : (inW ? 9 : 0);
        servedR = inR*okConn; servedW = inW*(I.inst <= 0 ? 0 : uM > 1 ? 1/uM : 1);
        r.util = Math.max(connCap ? online/connCap : (online ? 9 : 0), uM);
        r.online = online; r.connCap = connCap; r.answered = servedR;
        r.facts.push(['Users online', `${rigFmt.rps(online)} (${rigFmt.rps(inR)} checks/s × ${poll} s)`], ['Open connections', `${rigFmt.rps(Math.min(online, connCap))} of ${rigFmt.rps(connCap)}`], ['New message seen', `at once, not ${(poll/2).toFixed(1).replace(/\.0$/, '')} s later on average`]);
        if(online > connCap) r.facts.push(['Cannot connect', `${rigFmt.rps(online - connCap)} users`]);
      } else if(k==='auth'){
        /* every request passes; only the share that must be checked here uses capacity */
        const tok = I.n.mode==='token', chk = offered*(tok ? RIG_AUTH_LOGINS : 1);
        const use = I.cap ? chk/I.cap : (chk ? 9 : 0), lost = I.cap <= 0 ? chk : use > 1 ? chk*(1 - 1/use) : 0;
        const f = offered ? 1 - lost/offered : 1;
        servedR = inR*f; servedW = inW*f; r.util = use; r.checked = chk;
        r.facts.push(['Checked here', `${rigFmt.rps(chk)}/s (${tok ? 'sign-ins and refreshes only: callers verify signed tokens' : 'every request: session lookup'})`]);
      } else if(k==='sql' && I.n.replicas){
        servedW = Math.min(inW, capW); servedR = inRc > capR ? inR*capR/inRc : inR;
        r.utilW = capW ? inW/capW : (inW ? 9 : 0); r.utilR = capR ? inRc/capR : (inRc ? 9 : 0);
        r.util = Math.max(r.utilW, r.utilR);
      } else {
        /* reads and writes can cost a store different amounts (hot keys, scatter reads): add up the share of
           capacity each uses */
        const st = k==='sql' || k==='nosql';
        const use = st ? (capR ? inRc/capR : (inRc ? 9 : 0)) + (capW ? inW/capW : (inW ? 9 : 0)) : (I.cap ? offered/I.cap : (offered ? 9 : 0));
        /* a part with no live instance answers nothing: the sentinel 9 above only marks it as far past its limit */
        const f = I.cap <= 0 ? 0 : use > 1 ? 1/use : 1;
        servedR = inR*f; servedW = inW*f; r.util = use;
      }
      /* per instance load, when a load balancer hands this part uneven shares */
      if(I.n.weights && I.n.weights.length){
        const capI = (I.n.cap || I.K.cap);
        r.inst = I.n.weights.map((w, i)=>{ const dead = I.n.deadSet && I.n.deadSet.includes(i); const load = offered*w;
          return {load, util: dead ? 0 : load/capI, dead, failed: dead ? load : Math.max(0, load - capI)}; });
        const failed = r.inst.reduce((s,x)=>s+x.failed, 0), servedAll = offered - failed;
        const f = offered ? servedAll/offered : 1;
        servedR = inR*f; servedW = inW*f;
        r.util = Math.max(...r.inst.map(x=>x.util));
      }
      r.served = servedR + servedW; r.failed = offered0 - r.served;
      /* fan-out copies among the writes: a lost copy is one follower missing a post, 1/fanout of a request */
      const cpS = inW ? Math.min(1, r.copies/inW) : 0;
      r.failedCopies = (inW - servedW)*cpS;
      r.reads = inR; r.writes = inW;
      const u = Math.min(r.util, .97);
      r.ms = I.ms; r.wait = k==='ext' ? I.ms : I.ms / (1 - u);   /* a provider's own latency does not grow with our use of the quota */
      /* where the served traffic goes next */
      const send = (to, rr, ww, cp, hv)=>{ R[to].reads += rr; R[to].writes += ww; R[to].copies += cp==null ? ww*cpS : cp; if(hv) R[to].heavy = (R[to].heavy || 0) + hv; E[id+'>'+to].rate += rr+ww; };
      const sendFan = (to, ww)=> send(to, 0, ww*fan, ww*(fan - 1) + ww*cpS);
      mons.forEach(c=> send(c, 0, N[c].kind==='registry' ? 0 : r.served));
      /* change data capture: a store hands every committed write to its capture process */
      if(k==='sql' || k==='nosql'){ chAll.filter(c=> N[c].kind==='cdc').forEach(c=> send(c, 0, servedW, 0)); continue; }
      if(k==='breaker' && r.open) continue;              /* an open breaker answers itself; nothing reaches the part behind it */
      if(k==='ws'){ r.hits = servedR; servedR = 0; }   /* checks are answered over the open connection: only messages go on */
      if(!ch.length) continue;
      const by = kd=> ch.filter(c=> kd.includes(N[c].kind));
      if(k==='cache' || k==='cdn' || k==='semcache'){
        const hit = I.n.hit==null ? (k==='cdn' ? .8 : k==='semcache' ? RIG_SEM_HIT : .9) : I.n.hit;
        r.hits = servedR*hit;
        ch.forEach(c=> send(c, servedR*(1-hit)/ch.length, servedW/ch.length));
      } else if(k==='stream'){
        /* windowed aggregation: one result per key that changed in the window, at most one per event */
        const win = I.n.win || 10, keys = spec.keys || I.n.keys || 1000, out = Math.min(r.served, keys/win);
        r.facts.push(['Writes out', `${rigFmt.rps(out)}/s for ${rigFmt.rps(r.served)} events/s`], ['Results behind by', `up to ${win} s (the window)`]);
        ch.forEach(c=> send(c, 0, out/ch.length, 0));
      } else if(k==='app' || k==='web' || k==='worker'){
        /* a breaker in front of an outside API is called like the API itself: once per write */
        const extLike = c=> N[c].kind==='ext' || (N[c].kind==='breaker' && kids[c].length > 0 && kids[c].every(x=> N[x].kind==='ext'));
        const exts = ch.filter(extLike), searches = by(['search', 'geo']), whs = by(['dwh']);
        /* AI parts are called once per request: a guardrail checks every request; the embedding service and the vector
           store each see every read (a question is embedded, then searched); the reads are answered by the GPU
           model servers, or by a semantic cache in front of them, split evenly when there are several pools */
        const guards = by(['guard']), embeds = by(['embed']), vecs = by(['vector']), gens = by(['gpu', 'semcache']), ais = [...guards, ...embeds, ...vecs, ...gens];
        const caches = by(['cache']), dbs = by(['sql','nosql']), qs = by(['queue','kafka']), blobs = by(['blob']), rest = ch.filter(c=>!caches.includes(c) && !dbs.includes(c) && !qs.includes(c) && !blobs.includes(c) && !exts.includes(c) && !searches.includes(c) && !whs.includes(c) && !ais.includes(c));
        guards.forEach(c=> send(c, servedR/guards.length, servedW/guards.length, 0));
        embeds.forEach(c=> send(c, servedR/embeds.length, 0));
        vecs.forEach(c=> send(c, servedR/vecs.length, 0));
        /* a worker's jobs are writes (queued work such as summaries): it hands them to the model too */
        const genW = k==='worker' ? servedW : 0;
        gens.forEach(c=> send(c, (servedR + genW)/gens.length, 0));
        /* reports: a share of the reads (spec.olap, else the warehouse's setting) go to a warehouse when there is
           one; without one they run on the production database, scanning it row by row */
        const olap = Math.max(0, Math.min(.5, spec.olap!=null ? spec.olap : whs.length ? (N[whs[0]].olap!=null ? N[whs[0]].olap : .01) : 0));
        const reports = servedR*olap;
        if(reports > 0){ servedR -= reports;
          if(whs.length) whs.forEach(c=> send(c, reports/whs.length, 0));
          else if(dbs.length) dbs.forEach(c=> send(c, reports/dbs.length, 0, 0, reports/dbs.length));
          else servedR += reports; }
        /* a loader (a part with a warehouse but no database or queue of its own) appends its writes to the warehouse */
        if(whs.length && !dbs.length && !qs.length) whs.forEach(c=> send(c, 0, servedW/whs.length));
        /* an outside provider is called once per write this part does itself (a payment, an email, a push) */
        exts.forEach(c=> send(c, 0, servedW/exts.length, 0));
        /* a search or geo index answers the reads (behind a cache when there is one); writes this part does itself
           are indexed there as well as stored, unless a queue takes them or a database's change feed (CDC) does the indexing */
        const fed = dbs.some(d=> kids[d].some(x=> N[x].kind==='cdc'));
        searches.forEach(c=> send(c, caches.length ? 0 : servedR/searches.length, (qs.length || fed ? 0 : servedW)/searches.length));
        /* reads: cache first when there is one, else the search index, else the database;
           writes: a queue when there is one, else the database */
        if(caches.length) caches.forEach(c=> send(c, servedR/caches.length, 0));
        else if(dbs.length && !searches.length) dbs.forEach(c=> send(c, servedR/dbs.length, 0));
        if(qs.length) qs.forEach(c=> send(c, 0, servedW/qs.length));
        else if(dbs.length) dbs.forEach(c=> sendFan(c, servedW/dbs.length));
        else if(caches.length && !searches.length) caches.forEach(c=> sendFan(c, servedW/caches.length));
        blobs.forEach(c=> send(c, servedR*.05/blobs.length, 0));
        rest.forEach(c=> send(c, servedR/rest.length, servedW/rest.length));
      } else if(k==='queue' || k==='kafka'){
        /* consumers pull at their own pace: they take at most what they can serve, shared by capacity, and the rest
           waits in the queue (r.held) instead of failing. `backlog` (jobs already waiting) lets a caller that steps
           through time drain an existing pile. The backlog itself is a time effect owned by that caller. */
        /* a consumer whose every database is down stops taking jobs (it would only fail them), so they wait here */
        const storeDown = c=>{ const st = kids[c].filter(x=> N[x].kind==='sql' || N[x].kind==='nosql' || N[x].kind==='search'); return st.length > 0 && st.every(x=> info(x).inst===0); };
        const capOf = c=> storeDown(c) ? 0 : info(c).cap, capC = ch.reduce((s, c)=> s + capOf(c), 0);
        const want = r.served + (I.n.backlog || 0), fwd = Math.min(want, capC);
        const fr = r.served ? servedR/r.served : 0;
        r.held = want - fwd;
        if(capC > 0) ch.forEach(c=>{ const w = capOf(c)/capC; send(c, fwd*fr*w, fwd*(1 - fr)*w); });
      } else {
        /* clients, DNS, firewalls, load balancers, gateways: pass everything on, split evenly */
        ch.forEach(c=> send(c, servedR/ch.length, servedW/ch.length));
      }
    }
    /* failures on each wire: what the receiving part could not serve, in proportion */
    spec.edges.forEach(([a,b])=>{ const e = E[a+'>'+b], rb = R[b]; e.fail = rb.offered ? e.rate * rb.failed/rb.offered : 0; });
    /* totals: a request fails if any part on its path fails it */
    const entry = roots.reduce((s,n)=> s + R[n.id].offered, 0) || 0;
    let failed = 0; spec.nodes.forEach(n=>{ if(n.kind!=='monitor' && n.kind!=='registry' && userReach.has(n.id)){ const r = R[n.id]; failed += r.failed - (r.failedCopies || 0)*(1 - 1/fan); } });   /* lost telemetry, heartbeats and change events are not failed user requests */
    spec.nodes.forEach(n=>{ if(!userReach.has(n.id)) R[n.id].async = true; });
    failed = Math.min(entry, failed);
    /* latency: sample requests through the graph; each part adds a wait drawn from an exponential distribution */
    const lat = rigSampleLatency(spec, N, kids, R, E, 2000);
    const slow = lat.slowShare * (entry - failed);
    const cost = spec.nodes.reduce((s,n)=> s + ((RIG_KINDS[n.kind].prep && RIG_KINDS[n.kind].prep(n) || RIG_KINDS[n.kind]).cost||0) * (n.n||1) * (n.kind==='sql' ? 1 + (n.replicas||0) : 1) * (n.shards||1), 0);
    return {node:R, edge:E, rps:entry, ok: Math.max(0, entry - failed - slow), failed: failed + slow, errPct: entry ? 100*(failed+slow)/entry : 0, p50:lat.p50, p95:lat.p95, p99:lat.p99, cost};
  },
};
export function rigTopo(ids, kids){
  const seen = {}, out = [];
  const visit = id=>{ if(seen[id]) return; seen[id] = 1; (kids[id]||[]).forEach(visit); out.push(id); };
  ids.forEach(visit); return out.reverse();
}
export function rigSampleLatency(spec, N, kids, R, E, count){
  const rnd = rigRand(7919), L = [];
  const roots = spec.nodes.filter(n=>n.kind==='client').map(n=>n.id);
  if(!roots.length) return {p50:0, p95:0, p99:0, slowShare:0};
  const expo = mean=> mean<=0 ? 0 : -Math.log(1 - rnd()*.999999) * mean;
  const pick = (list, wts)=>{ const t = wts.reduce((a,b)=>a+b,0); if(t<=0) return null; let x = rnd()*t; for(let i=0;i<list.length;i++){ x -= wts[i]; if(x<=0) return list[i]; } return list[list.length-1]; };
  const isRead = ()=> rnd() < (spec.reads==null ? .9 : spec.reads);
  for(let i=0;i<count;i++){
    let id = roots[0], t = 0, guard = 0, read = isRead(), first = true;
    while(id && guard++ < 24){
      const n = N[id], r = R[id], K = RIG_KINDS[n.kind];
      /* with signed tokens, only sign-ins and refreshes stop at the auth service; the rest go straight past */
      const skip = n.kind==='auth' && n.mode==='token' && rnd() >= RIG_AUTH_LOGINS;
      if(n.kind!=='client' && n.kind!=='cron' && !skip){ const pre = K.prep ? K.prep(n) : null, ms = r.ms!=null ? r.ms : n.ms!=null ? n.ms : pre ? pre.ms : K.ms;
        /* a scattered read waits for the slowest shard; a search index always scatters its queries */
        let w = expo(r.wait - ms); if(read && ((spec.scatter && (n.kind==='sql' || n.kind==='nosql')) || n.kind==='search')) for(let s = 1; s < (n.shards || 1); s++) w = Math.max(w, expo(r.wait - ms));
        t += ms + w; t += first ? RIG_NET_MS : RIG_DC_MS; first = false; }
      if(n.kind==='ws' && read) break;                       /* answered over the open connection */
      const ch = kids[id].filter(c=> !['monitor', 'registry', 'cdc'].includes(N[c].kind)); if(!ch.length) break;
      if(n.kind==='breaker' && r.open) break;                /* answered at once by the open breaker */
      if((n.kind==='cache' || n.kind==='cdn' || n.kind==='semcache') && read){ const hit = n.hit==null ? (n.kind==='cdn' ? .8 : n.kind==='semcache' ? RIG_SEM_HIT : .9) : n.hit; if(rnd() < hit) break; }
      if(n.kind==='queue' || n.kind==='kafka') break;       /* the caller gets "accepted" once the job is queued */
      /* follow a wire in proportion to the traffic it carries */
      const live = ch.map(c=> (E[id+'>'+c] ? E[id+'>'+c].rate : 0) + 1e-9);
      let next;
      if(n.kind==='app' || n.kind==='web' || n.kind==='worker'){
        const caches = ch.filter(c=>N[c].kind==='cache'), dbs = ch.filter(c=>N[c].kind==='sql'||N[c].kind==='nosql'), qs = ch.filter(c=>N[c].kind==='queue'||N[c].kind==='kafka');
        const srch = ch.filter(c=>N[c].kind==='search' || N[c].kind==='geo'), exts = ch.filter(c=>N[c].kind==='ext' || (N[c].kind==='breaker' && kids[c].some(x=> N[x].kind==='ext')));
        /* a write waits for the outside provider's answer before going on; a failing provider holds it for the
           whole timeout, unless an open breaker answers at once */
        if(!read && exts.length){ let x = exts[Math.floor(rnd()*exts.length)];
          if(N[x].kind==='breaker'){ if(R[x].open) x = null; else x = kids[x].find(y=> N[y].kind==='ext'); }
          if(x){ const ex = N[x], ms = ex.ms!=null ? ex.ms : RIG_KINDS.ext.ms, dead = (ex.n || 1) - (ex.down || 0) <= 0;
            t += dead ? RIG_TIMEOUT : ms + expo(R[x].wait - ms); } }
        /* AI calls happen one after another before the answer: the guardrail checks the text, the question is
           embedded and searched, then a GPU model server (or a semantic cache in front of one) answers */
        const leafT = x=>{ const nx = N[x], px = RIG_KINDS[nx.kind].prep ? RIG_KINDS[nx.kind].prep(nx) : null, ms = R[x].ms!=null ? R[x].ms : px ? px.ms : RIG_KINDS[nx.kind].ms;
          return ((nx.n || 1) - (nx.down || 0) <= 0 ? RIG_TIMEOUT : ms + expo(R[x].wait - ms)) + RIG_DC_MS; };
        const one = kd=>{ const xs = ch.filter(c=> N[c].kind===kd); return xs.length ? xs[Math.floor(rnd()*xs.length)] : null; };
        const gens = ch.filter(c=> N[c].kind==='gpu' || N[c].kind==='semcache');
        const gd = one('guard'); if(gd) t += leafT(gd);
        if(read){ ['embed', 'vector'].forEach(kd=>{ const x = one(kd); if(x) t += leafT(x); }); }
        if(read && gens.length){ id = gens[Math.floor(rnd()*gens.length)]; continue; }
        if(read) next = caches.length ? caches[Math.floor(rnd()*caches.length)] : srch.length ? srch[Math.floor(rnd()*srch.length)] : dbs.length ? dbs[Math.floor(rnd()*dbs.length)] : ch[Math.floor(rnd()*ch.length)];
        else { const oth = ch.filter(c=> !exts.includes(c)); next = qs.length ? qs[0] : dbs.length ? dbs[0] : oth.length ? oth[Math.floor(rnd()*oth.length)] : null; }
      } else next = pick(ch, live);
      id = next;
    }
    L.push(t);
  }
  L.sort((a,b)=>a-b);
  const q = p=> L[Math.min(L.length-1, Math.floor(p*L.length))];
  return {p50:q(.5), p95:q(.95), p99:q(.99), slowShare: L.filter(x=>x>RIG_TIMEOUT).length / L.length};
}

/* ---------- number formats ---------- */
export const rigFmt = {
  rps: v=> v>=1e6 ? (v/1e6).toFixed(v<1e7?1:0).replace(/\.0$/,'')+'M' : v>=1e3 ? (v/1e3).toFixed(v<1e4?1:0).replace(/\.0$/,'')+'k' : String(Math.round(v)),
  ms: v=> v>=1000 ? (v/1000).toFixed(v<1e4?1:0)+' s' : v>=10 ? Math.round(v)+' ms' : v.toFixed(1)+' ms',
  pct: v=> v<1 && v>0 ? v.toFixed(1)+'%' : Math.round(v)+'%',
  usd: v=> '$'+Math.round(v).toLocaleString('en-US'),
};
export function rigState(util, dead){ if(dead) return 'down'; if(util > 1) return 'over'; if(util > .85) return 'hot'; if(util > .6) return 'busy'; return 'calm'; }
export const RIG_STATE_WORD = {calm:'Calm', busy:'Busy', hot:'Near its limit', over:'Overloaded: dropping requests', down:'Down'};

/* ---------- the pictures ---------- */
/* Each part is a flat vector object on a 64 x 56 frame, centred on (0,0). Classes: .b body, .k kind colour, .l light line, .d dark detail. */
/* glyphs are drawn in a 60-unit box; parts on a rig are shown 1.15 times that (owner ask: bigger parts) */
export const RIG_GS = 1.15;
export const RIG_GLYPH = {
  client:`<rect class="b" x="-30" y="-22" width="42" height="28" rx="3"/><rect class="sc" x="-27" y="-19" width="36" height="22" rx="1.5"/><path class="l" d="M-23 -13h14M-23 -8h22M-23 -3h10"/><path class="b" d="M-36 8h54l-4 6h-46z"/><rect class="b" x="16" y="-14" width="16" height="28" rx="3.5"/><rect class="sc" x="18.5" y="-10" width="11" height="19" rx="1"/><circle class="d" cx="24" cy="11.5" r="1"/>`,
  dns:`<rect class="b" x="-24" y="-24" width="48" height="48" rx="8"/><circle class="k" cx="0" cy="-4" r="13"/><path class="l w" d="M-13 -4h26M0 -17c-6 6-6 20 0 26M0 -17c6 6 6 20 0 26"/><path class="d" d="M-14 16h28"/>`,
  cdn:`<circle class="b" cx="0" cy="0" r="24"/><circle class="k" cx="0" cy="0" r="19"/><path class="l w" d="M-19 0h38M0 -19c-8 8-8 30 0 38M0 -19c8 8 8 30 0 38M-16 -10h32M-16 10h32"/><circle class="pin" cx="-9" cy="-6" r="3.2"/><circle class="pin" cx="10" cy="4" r="3.2"/><circle class="pin" cx="-2" cy="12" r="3.2"/>`,
  firewall:`<rect class="b" x="-28" y="-22" width="56" height="44" rx="5"/><path class="k" d="M-25 -19h24v10h-24zM2 -19h23v10H2zM-25 -6h11v10h-11zM-11 -6h24v10h-24zM16 -6h9v10h-9zM-25 7h24v12h-24zM2 7h23v12H2z"/>`,
  lb:`<path class="b" d="M0 -26l26 14v24L0 26l-26-14v-24z"/><path class="k" d="M0 -20l20 11v18L0 20l-20-11V-9z"/><path class="l w" d="M-12 0h9M-3 0l10-8M-3 0h11M-3 0l10 8"/><path class="w" d="M8 -11l4 3-5 1zM9 -2l4 2-4 2zM7 7l5 1-4 3z"/>`,
  gateway:`<path class="b" d="M-28 24v-30c0-14 12-22 28-22s28 8 28 22v30z"/><path class="sc" d="M-14 24v-22c0-8 6-12 14-12s14 4 14 12v22z"/><path class="k" d="M-28 -4h56v6h-56z"/><path class="d" d="M-6 6h12M-6 12h12M-6 18h12"/>`,
  web:`<rect class="b" x="-26" y="-24" width="52" height="48" rx="5"/><rect class="sc" x="-21" y="-19" width="42" height="26" rx="2"/><path class="k" d="M-21 -19h42v6h-42z"/><path class="l" d="M-17 -6h22M-17 0h14"/><path class="d" d="M-18 14h20"/><circle class="led" cx="17" cy="14" r="2.4"/>`,
  app:`<rect class="b" x="-28" y="-24" width="56" height="48" rx="5"/><g class="units"><rect class="u" x="-24" y="-20" width="48" height="12" rx="2"/><rect class="u" x="-24" y="-6" width="48" height="12" rx="2"/><rect class="u" x="-24" y="8" width="48" height="12" rx="2"/></g><path class="d" d="M-19 -14h16M-19 0h16M-19 14h16"/><circle class="led" cx="17" cy="-14" r="2.4"/><circle class="led l2" cx="17" cy="0" r="2.4"/><circle class="led l3" cx="17" cy="14" r="2.4"/>`,
  worker:`<circle class="b" cx="0" cy="0" r="25"/><g class="gear"><path class="k" d="${rigGear(0,0,11,17,8)}"/><circle class="b" cx="0" cy="0" r="6"/></g>`,
  cache:`<path class="b" d="M-26 6l26 13 26-13v8L0 27l-26-13z"/><path class="k" d="M-26 6L0 -7l26 13L0 19z"/><path class="b" d="M-26 -6l26 13 26-13v6L0 13l-26-13z" opacity=".9"/><path class="k2" d="M-26 -6L0 -19l26 13L0 7z"/><path class="w" d="M2 -16l-7 9h6l-4 8 10-11h-6l4-6z"/>`,
  sql:`<path class="b" d="M-22 -16v32c0 5 10 9 22 9s22-4 22-9v-32"/><ellipse class="k" cx="0" cy="-16" rx="22" ry="8"/><path class="l" d="M-22 -4c0 5 10 9 22 9s22-4 22-9M-22 8c0 5 10 9 22 9s22-4 22-9"/>`,
  nosql:`<path class="b" d="M-24 -10l12-7 12 7v14l-12 7-12-7z"/><path class="k" d="M0 -10l12-7 12 7v14l-12 7-12-7z"/><path class="b" d="M-12 10l12-7 12 7v14l-12 7-12-7z"/><path class="k2" d="M-24 -10l12-7 12 7-12 7z"/>`,
  queue:`<rect class="b" x="-30" y="-14" width="60" height="28" rx="14"/><g class="slots"></g><path class="d" d="M22 -6l6 6-6 6"/>`,
  kafka:`<rect class="b" x="-28" y="-24" width="56" height="48" rx="5"/><path class="k" d="M-22 -16h10v32h-10z"/><path class="k2" d="M-9 -16h10v32H-9z"/><path class="k" d="M4 -16h10v32H4z"/><path class="sc" d="M17 -16h5v32h-5z"/>`,
  ratelimit:`<rect class="b" x="-26" y="-24" width="52" height="48" rx="6"/><path class="k" d="M-18 -16h36l-13 15v13l-10 7v-20z"/><path class="d" d="M-14 -20h28"/>`,
  monitor:`<rect class="b" x="-28" y="-23" width="56" height="40" rx="5"/><rect class="sc" x="-23" y="-18" width="46" height="29" rx="2"/><path class="l" style="stroke:var(--k);stroke-width:2.2" d="M-19 5l8-8 6 5 8-12 8 6 7-4"/><path class="d" d="M-10 24h20"/>`,
  search:`<rect class="b" x="-27" y="-22" width="50" height="44" rx="5"/><path class="l" d="M-21 -12h14M-21 -4h10M-21 4h12M-21 12h8"/><circle class="k" cx="8" cy="-3" r="12"/><circle class="sc" cx="8" cy="-3" r="7"/><path class="k" d="M15 6l4-3 10 10-4 3z"/>`,
  ext:`<path class="b" d="M-22 16H20a11 11 0 0 0 3-21.5A15 15 0 0 0-5-12a11 11 0 0 0-17 8A10 10 0 0 0-22 16z"/><path class="k2" d="M-14 10H14a6 6 0 0 0 1-11.5A9 9 0 0 0-3-5a7 7 0 0 0-11 5A5 5 0 0 0-14 10z"/><path class="l w" d="M-6 8l10-10M-1-2h5v5"/>`,
  ws:`<rect class="b" x="-27" y="-24" width="54" height="48" rx="6"/><path class="k" d="M-21 -18h42v8h-42z"/><path class="l" d="M-12 -4v20M-17 1l5-5 5 5M12 16v-20M7 11l5 5 5-5"/><circle class="led" cx="0" cy="6" r="2.4"/>`,
  stream:`<rect class="b" x="-28" y="-22" width="56" height="44" rx="5"/><path class="k" d="M-22 -14h12v28h-12z" opacity=".35"/><path class="l" style="stroke:var(--k);stroke-width:2.2" d="M-22 -6c5-5 9 5 14 0s9-5 14 0 9 5 14 0"/><path class="l" d="M-22 6c5-5 9 5 14 0s9-5 14 0 9 5 14 0"/><path class="k" d="M18 -12l6 6-6 6z"/>`,
  auth:`<path class="b" d="M0 -26l22 8v14c0 15-9 25-22 30-13-5-22-15-22-30v-14z"/><path class="k" d="M0 -20l16 6v10c0 11-6 18-16 22-10-4-16-11-16-22v-10z"/><circle class="w" cx="0" cy="-3" r="4.5"/><path class="w" d="M-2 0h4l1.5 10h-7z"/>`,
  gpu:`<rect class="b" x="-28" y="-22" width="56" height="44" rx="5"/><rect class="k" x="-21" y="-15" width="26" height="30" rx="3"/><rect class="sc" x="-15" y="-9" width="14" height="18" rx="1.5"/><path class="d" d="M-25 -19v-5M-17 -19v-5M-9 -19v-5M-1 -19v-5M-25 19v5M-17 19v5M-9 19v5M-1 19v5"/><path class="l" style="stroke:var(--k);stroke-width:2.2" d="M10 -12h12M10 -4h12M10 4h12M10 12h12"/><circle class="led" cx="22" cy="-17" r="2.2"/>`,
  vector:`<rect class="b" x="-27" y="-23" width="54" height="46" rx="6"/><path class="l" d="M-19 15L-19 -15M-19 15L19 15"/><circle class="k" cx="-7" cy="-5" r="3.4"/><circle class="k" cx="1" cy="-11" r="3.4"/><circle class="k" cx="9" cy="2" r="3.4"/><circle class="sc" cx="-9" cy="7" r="3"/><circle class="sc" cx="14" cy="-9" r="3"/><path class="l" style="stroke:var(--k);stroke-width:1.8" d="M-7 -5L1 -11M-7 -5L9 2"/>`,
  semcache:`<path class="b" d="M-26 6l26 13 26-13v8L0 27l-26-13z"/><path class="k" d="M-26 6L0 -7l26 13L0 19z"/><path class="b" d="M-26 -6l26 13 26-13v6L0 13l-26-13z" opacity=".9"/><circle class="sc" cx="-6" cy="-14" r="3"/><circle class="sc" cx="6" cy="-18" r="3"/><circle class="k" cx="0" cy="-22" r="2.6"/><path class="l" style="stroke:var(--k);stroke-width:1.6" d="M-6 -14L6 -18L0 -22"/>`,
  guard:`<path class="b" d="M0 -25l22 8v12c0 15-10 24-22 30C-12 19-22 10-22 -5v-12z"/><path class="k" d="M0 -18l15 5.5v8.5c0 10-7 16.5-15 21C-8 12.5-15 6-15 -4v-8.5z"/><path class="l" style="stroke:#fff;stroke-width:2.6;fill:none" d="M-7 0l5 5 9-10"/>`,
  embed:`<rect class="b" x="-27" y="-22" width="54" height="44" rx="6"/><path class="l" d="M-18 -10h14M-18 -3h10M-18 4h14M-18 11h8"/><path class="d" d="M0 0h6"/><path class="d" d="M3 -4l4 4-4 4"/><rect class="k" x="10" y="-15" width="9" height="30" rx="2"/><path class="sc" d="M12 -10h5M12 -4h5M12 2h5M12 8h5"/>`,
  cron:`<circle class="b" cx="0" cy="0" r="25"/><circle class="sc" cx="0" cy="0" r="19"/><path class="d" d="M0 -16v3M0 13v3M-16 0h3M13 0h3"/><path class="l" style="stroke:var(--k);stroke-width:2.8" d="M0 0v-11M0 0l8 5"/><circle class="k" cx="0" cy="0" r="3"/><path class="k" d="M-21 -21l7 -4 3 5zM21 -21l-7 -4-3 5z"/>`,
  breaker:`<rect class="b" x="-24" y="-25" width="48" height="50" rx="6"/><rect class="sc" x="-17" y="-18" width="34" height="36" rx="3"/><path class="d" d="M-11 -12h6M-11 12h6"/><circle class="k" cx="-8" cy="-12" r="3"/><circle class="k" cx="-8" cy="12" r="3"/><path class="l" style="stroke:var(--k);stroke-width:3" d="M-8 12L8 -6"/><circle class="led" cx="11" cy="12" r="2.6"/>`,
  registry:`<rect class="b" x="-24" y="-25" width="48" height="50" rx="6"/><path class="k" d="M-24 -19a6 6 0 0 1 6 -6h36a6 6 0 0 1 6 6v5h-48z"/><circle class="led" cx="-14" cy="-4" r="2.6"/><circle class="led l2" cx="-14" cy="6" r="2.6"/><circle class="led l3" cx="-14" cy="16" r="2.6"/><path class="l" d="M-7 -4h20M-7 6h16M-7 16h18"/>`,
  cdc:`<path class="b" d="M-24 -14v28c0 5 8 8 18 8s18-3 18-8v-28"/><ellipse class="k" cx="-6" cy="-14" rx="18" ry="7"/><path class="l" d="M-24 -2c0 5 8 8 18 8s18-3 18-8"/><path class="l" style="stroke:var(--k);stroke-width:2.6" d="M14 4h14M23 -2l6 6-6 6"/><path class="k2" d="M8 18h20v6H8z"/>`,
  geo:`<rect class="b" x="-26" y="-24" width="52" height="48" rx="6"/><path class="d" d="M-26 -8h52M-26 8h52M-9 -24v48M9 -24v48"/><path class="k" d="M0 -18c-8 0-13 6-13 12 0 9 13 21 13 21s13-12 13-21c0-6-5-12-13-12z"/><circle class="w" cx="0" cy="-6" r="4.5"/>`,
  dwh:`<path class="b" d="M-28 -6L0 -24l28 18v30h-56z"/><path class="k2" d="M-28 -6L0 -24l28 18z"/><rect class="k" x="-19" y="0" width="8" height="18" rx="1.5"/><rect class="k" x="-6" y="-6" width="8" height="24" rx="1.5"/><rect class="k" x="7" y="4" width="8" height="14" rx="1.5"/><path class="d" d="M-24 22h48"/>`,
  blob:`<path class="b" d="M-24 -14h48l-5 38h-38z"/><ellipse class="k" cx="0" cy="-14" rx="24" ry="7"/><path class="l" d="M-20 2h40M-18 12h36"/>`,
};
export function rigGear(cx, cy, r1, r2, n){ let d = ''; for(let i=0;i<n*4;i++){ const a = (i/(n*4))*Math.PI*2 - Math.PI/2, r = (i%4<2) ? r2 : r1; d += (i?'L':'M') + (cx+r*Math.cos(a)).toFixed(1) + ' ' + (cy+r*Math.sin(a)).toFixed(1); } return d+'Z'; }

/* ---------- the view ---------- */
export const RIG_SVG = 'http://www.w3.org/2000/svg';
/* One set of page-wide listeners for every picture: the picture being panned and the one in full
   screen are remembered here, so mounting a picture again never adds window listeners (each mount
   used to add three that kept every old picture alive). */
let rigPan = null, rigFull = null;
if(typeof window!=='undefined'){
  window.addEventListener('pointermove', e=>{
    const R = rigPan; if(!R || !R.drag) return;
    const b = R.svg.getBoundingClientRect(), dx = (e.clientX - R.drag.x)/b.width*R.view.w, dy = (e.clientY - R.drag.y)/b.height*R.view.h;
    if(Math.abs(e.clientX - R.drag.x) + Math.abs(e.clientY - R.drag.y) > 4){ R.moved = true; R.host.classList.add('panning'); }
    if(R.moved) Rig.setView(R, {x:R.drag.v.x - dx, y:R.drag.v.y - dy, w:R.view.w, h:R.view.h});
  });
  window.addEventListener('pointerup', ()=>{ const R = rigPan; rigPan = null; if(R && R.drag){ R.drag = null; R.host.classList.remove('panning'); setTimeout(()=> R.moved = false, 0); } });
  document.addEventListener('fullscreenchange', ()=>{ const R = rigFull; if(!R) return; R.host.classList.toggle('is-full', document.fullscreenElement===R.fullEl); Rig.syncFullBtn(R); if(!document.fullscreenElement) rigFull = null; });
}
export const Rig = {
  /* opts: {nodes:[{id, kind, x, y, label, n}], edges:[[a,b]], w, h, label, onNode(id, el), tools: true|false, compact,
     solid: draw the parts in 3D on a floor (17b-scene.js), floor: the floor to use (without one, a floor that fits the parts)} */
  mount(host, opts){
    const R = {host, o:opts, view:null, base:null, raf:0, last:0, pk:[], acc:{}, M:null, visible:true, drag:null, hover:null, packets: !RM};
    const W = opts.w || 1000, H = opts.h || 520;
    R.base = {x:0, y:0, w:W, h:H}; R.view = Object.assign({}, R.base);
    host.classList.add('rig'); host.classList.toggle('rig-solid', !!opts.solid); if(opts.fx) host.classList.add('rig-fx');
    host.innerHTML = `<div class="rig-stage" tabindex="-1">
        <svg class="rig-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(opts.label||'Architecture diagram')}">
          <defs><pattern id="rig-grid-${opts.id||'x'}" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" class="rig-gridline"/></pattern></defs>
          <rect class="rig-bg" x="-2000" y="-2000" width="${W+4000}" height="${H+4000}" fill="url(#rig-grid-${opts.id||'x'})"/>
          <g class="rig-wires"></g><g class="rig-pk"></g><g class="rig-nodes"></g>
        </svg>
        <div class="rig-tip" role="tooltip" hidden></div>
      </div>
      ${opts.tools===false ? '' : `<div class="rig-tools" role="toolbar" aria-label="Diagram view">
        <button type="button" data-z="in" aria-label="Zoom in" title="Zoom in"><svg class="ico" viewBox="0 0 24 24"><path d="M12 6v12M6 12h12"/></svg></button>
        <button type="button" data-z="out" aria-label="Zoom out" title="Zoom out"><svg class="ico" viewBox="0 0 24 24"><path d="M6 12h12"/></svg></button>
        <button type="button" data-z="fit" aria-label="Fit to view" title="Fit to view"><svg class="ico" viewBox="0 0 24 24"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg></button>
        <button type="button" data-z="full" aria-label="Full screen" title="Full screen"><svg class="ico" viewBox="0 0 24 24"><path d="M8 3H3v5M16 3h5v5M21 16v5h-5M3 16v5h5"/></svg></button>
      </div>`}`;
    R.svg = host.querySelector('.rig-svg'); R.tip = host.querySelector('.rig-tip'); R.stage = host.querySelector('.rig-stage');
    R.gW = R.svg.querySelector('.rig-wires'); R.gP = R.svg.querySelector('.rig-pk'); R.gN = R.svg.querySelector('.rig-nodes');
    Rig.draw(R);
    Rig.bind(R);
    if('IntersectionObserver' in window){
      R.io = new IntersectionObserver(es=>{ R.visible = es.some(e=>e.isIntersecting); if(R.visible) Rig.kick(R); });
      R.io.observe(host);
    }
    return R;
  },
  /* redraw parts and wires after the layout changed (a part added, moved or removed) */
  draw(R){
    const o = R.o;
    R.byId = {}; o.nodes.forEach(n=> R.byId[n.id] = n);
    if(o.solid) Rig.floor(R);
    R.gW.innerHTML = o.edges.map(([a,b])=>{ const A = R.byId[a], B = R.byId[b]; if(!A || !B) return '';
      return `<g class="rig-w" data-e="${a}>${b}"><path class="rig-w-base" d="${Rig.path(A,B,R)}"/>${o.solid ? `<path class="rig-w-glow" d="${Rig.path(A,B,R)}"/>` : ''}<path class="rig-w-flow" d="${Rig.path(A,B,R)}"/><text class="rig-w-t" text-anchor="middle"></text></g>`; }).join('');
    const had = R.seen || null;
    /* on a floor the nearest parts are drawn last */
    const order = o.solid ? [...o.nodes].sort((a, b)=> Rig.at(R, a).y - Rig.at(R, b).y) : o.nodes;
    R.gN.innerHTML = order.map(n=> o.solid ? Rig.nodeSolid(n, R) : Rig.nodeSvg(n, o)).join('');
    /* fx (home hero): parts and wires that were not there before grow in, so adding Redis reads as a change, not a cut */
    R.seen = new Set(o.nodes.map(n=>n.id));
    const taken = o.solid ? Rig.boxes(R) : null;
    R.gW.querySelectorAll('.rig-w').forEach(g=>{ const p = g.querySelector('.rig-w-base'), L = p.getTotalLength(); g._p = p; g._L = L;
      if(o.solid){ Rig.numberAt(R, g, taken); return; }
      const m = p.getPointAtLength(L*.6), t = g.querySelector('.rig-w-t'); t.setAttribute('x', m.x); t.setAttribute('y', m.y - 7); });
    R.wires = {}; R.gW.querySelectorAll('.rig-w').forEach(g=> R.wires[g.dataset.e] = g);
    if(o.fx && had && !RM){
      R.gN.querySelectorAll('.rig-n').forEach(g=>{ if(!had.has(g.dataset.id)) g.classList.add('rig-in'); });
      Object.entries(R.wires).forEach(([k, g])=>{ const [a, b] = k.split('>'); if(!had.has(a) || !had.has(b)){ g.classList.add('rig-in'); g.style.setProperty('--len', Math.ceil(g._L)); } });
    }
    R.gN.querySelectorAll('.rig-n').forEach(g=>{
      g.addEventListener('pointerenter', ()=>{ Rig.tipShow(R, g.dataset.id); if(o.fx) Rig.trace(R, g.dataset.id); });
      g.addEventListener('pointerleave', ()=>{ Rig.tipHide(R); if(o.fx) Rig.trace(R, null); });
      g.addEventListener('focus', ()=> Rig.tipShow(R, g.dataset.id));
      g.addEventListener('blur', ()=> Rig.tipHide(R));
      g.addEventListener('click', e=>{ if(R.moved) return; if(o.onNode) o.onNode(g.dataset.id, e); });
      g.addEventListener('keydown', e=>{ if((e.key==='Enter' || e.key===' ') && o.onNode){ e.preventDefault(); o.onNode(g.dataset.id, e); } });
    });
    if(R.M) Rig.paint(R, R.M);
  },
  /* what a wire's number must not cover on a floor: every part's solid and its words, as [left, top, right, bottom] */
  boxes(R){ const F = R.F, fs = R.fs, B = []; R.o.nodes.forEach(n=>{ const p = Rig.at(R, n), w = ((n.label || RIG_KINDS[n.kind].name).length + ((n.n || 1) > 1 ? 4 : 0))*fs*.27; B.push([p.x - F.side*.8, p.y - F.top*.9, p.x + F.side*.8, p.y + F.foot], [p.x - w, p.y + F.foot, p.x + w, p.y + F.foot + fs*2.4]); }); return B; },
  /* the number of a wire stands beside its middle, or as near to it as there is room; with no room it shows on hover */
  numberAt(R, g, taken){
    const fs = R.fs, t = g.querySelector('.rig-w-t'), w = fs*1.6; let best = null; t.style.fontSize = fs*.86 + 'px';
    for(const k of [.5, .42, .58, .34, .66]) for(const dy of [-fs, fs*1.7]){ if(best) break; const m = g._p.getPointAtLength(g._L*k), y = m.y + dy, b = [m.x - w, y - fs*.8, m.x + w, y + fs*.2];
      if(!taken.some(q=> b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1])) best = {x:m.x, y, b}; }
    g.classList.toggle('rig-tight', !best);
    if(best) taken.push(best.b); else { const m = g._p.getPointAtLength(g._L*.5); best = {x:m.x, y:m.y - fs}; }
    t.setAttribute('x', best.x); t.setAttribute('y', best.y);
  },
  /* where a part stands on the board */
  at(R, n){ return R && R.F ? R.F.at(n.x, n.y) : n; },
  /* a point of the page as a place in the layout: the way back from Rig.at */
  toFlat(R, cx, cy){ const p = Rig.toSvg(R, cx, cy); return R.F ? R.F.inv(p.x, p.y) : p; },
  /* the floor under the parts. Names are set at about 13 px whatever the size of the picture */
  floor(R){
    const o = R.o, W = R.base.w, H = R.base.h, id = 'rig-grid-' + (o.id || 'x');
    R.fs = Math.max(11, Math.min(20, 13*W/(R.host.clientWidth || W)));
    const key = o.floor ? 'given' : o.nodes.map(n=> [n.x, n.y, n.label || '', Math.min(2, n.n || 1)].join()).join('|') + R.fs.toFixed(1);
    if(key!==R.floorKey || o.floor){ R.floorKey = key;
      R.F = o.floor || s3Fit(o.nodes.map(n=> ({x:n.x, y:n.y, name:((n.label || RIG_KINDS[n.kind].name).length + ((n.n || 1) > 1 ? 4 : 0))*R.fs*.56, foot:R.fs*2.3})), {x:12, y:16, w:W - 24, h:H - 30}, {max:Math.min(110, H*.24), min:Math.min(36, H*.11)});
      const g = R.svg.querySelector('#' + id); if(g) g.outerHTML = s3Grid(R.F, id); }
    R.host.classList.toggle('rig-many', o.nodes.length > 7);
  },
  path(A, B, R){
    if(R && R.F){ const p = s3Road(R.F, Rig.at(R, A), Rig.at(R, B)).map(q=> q.map(v=> v.toFixed(1)).join(' ')); return `M${p[0]}C${p[1]} ${p[2]} ${p[3]}`; }
    const dx = B.x - A.x, dy = B.y - A.y;
    const off = 40;
    if(Math.abs(dx) >= Math.abs(dy)*.6){
      const s = Math.sign(dx)||1, x1 = A.x + s*off, x2 = B.x - s*off, mx = (x1+x2)/2;
      return `M${x1} ${A.y}C${mx} ${A.y} ${mx} ${B.y} ${x2} ${B.y}`;
    }
    const s = Math.sign(dy)||1, y1 = A.y + (s>0 ? 62 : -34), y2 = B.y + (s>0 ? -34 : 62), my = (y1+y2)/2;
    return `M${A.x} ${y1}C${A.x} ${my} ${B.x} ${my} ${B.x} ${y2}`;
  },
  nodeSvg(n, o){
    const K = RIG_KINDS[n.kind], label = n.label || K.name;
    const stack = Math.min(3, (n.n||1)) - 1;
    const backs = Array.from({length:stack}, (_, i)=>`<g class="rig-back" transform="translate(${(stack-i)*6},${-(stack-i)*6}) scale(${RIG_GS})">${RIG_GLYPH[n.kind]}</g>`).join('');
    return `<g class="rig-n k-${n.kind}" data-id="${esc(n.id)}" transform="translate(${n.x},${n.y})" tabindex="0" role="button" aria-label="${esc(label)}" style="--k:${K.tint}">
      <ellipse class="rig-halo" cx="0" cy="4" rx="44" ry="36"/>
      ${o.fx ? `<ellipse class="rig-ground" cx="${stack*3}" cy="${n.kind==='client' ? 18 : 28}" rx="${30+stack*3}" ry="4"/>` : ''}${backs}<g class="rig-g"><g transform="scale(${RIG_GS})">${RIG_GLYPH[n.kind]}</g></g>
      <g class="rig-x" aria-hidden="true"><path d="M-10 -10l20 20M10 -10l-20 20"/></g>
      ${o.fx && n.kind!=='client' ? `<g class="rig-drop" aria-hidden="true" transform="translate(0,${-40-stack*8})"><rect class="rig-drop-b" x="-38" y="-10" width="76" height="18" rx="9"/><text class="rig-drop-t" y="3" text-anchor="middle"></text></g>` : ''}
      <text class="rig-lbl" y="${o.compact ? 44 : 48}" text-anchor="middle">${esc(label)}${(n.n||1)>1 ? ` <tspan class="rig-cnt">×${n.n}</tspan>` : ''}</text>
      ${n.kind==='client' ? '' : `<g class="rig-meter" transform="translate(-22,${o.compact ? 52 : 56})"><rect class="rig-m-bg" width="44" height="3" rx="1.5"/><rect class="rig-m-fg" width="0" height="3" rx="1.5"/></g>`}
    </g>`;
  },
  /* the same part standing on the floor: its light, its plate, its picture, its name and how busy it is */
  nodeSolid(n, R){
    const K = RIG_KINDS[n.kind], label = n.label || K.name, F = R.F, fs = R.fs, p = Rig.at(R, n), y = F.foot + fs, wide = Math.max(F.side, label.length*fs*.28), busy = ((R.M && R.M.node[n.id]) || {}).util || 0;
    return `<g class="rig-n k-${n.kind}" data-id="${esc(n.id)}" transform="translate(${p.x.toFixed(1)},${p.y.toFixed(1)})" tabindex="0" role="button" aria-label="${esc(label)}" style="--k:${K.tint}">
      ${s3Image(F, s3Light(K.tint), 's3-light')}<path class="rig-halo" d="${s3Plate(F)}"/>
      <rect class="rig-hit" x="${-wide}" y="${-F.top}" width="${2*wide}" height="${F.top + y + fs*1.3}"/>
      <g class="rig-g">${s3Image(F, s3Picture(n.kind, K.tint, {n:n.n, down:n.down, dead:n._dead, bad:busy > 1, yaw:F.yaw}), 's3-pic')}</g>
      <g class="rig-x" aria-hidden="true"><path d="M-10 -10l20 20M10 -10l-20 20"/></g>
      <text class="rig-lbl" y="${y}" text-anchor="middle" style="font-size:${fs}px">${esc(label)}${(n.n||1)>1 ? ` <tspan class="rig-cnt" style="font-size:${fs*.92}px">×${n.n}</tspan>` : ''}</text>
      <text class="rig-pct" y="${y + fs*1.12}" text-anchor="middle" style="font-size:${fs*.86}px"></text>
    </g>`;
  },
  /* the words and the picture that follow the model on a floor */
  paintSolid(R, g, n, r, st, dead){
    const K = RIG_KINDS[n.kind], down = n.down || 0, u = r.util || 0;
    const t = n.kind==='client' ? (r.offered ? rigFmt.rps(r.offered) + '/s' : '') : dead ? 'down' : (down ? down + ' down · ' : '') + rigFmt.pct(Math.min(999, 100*u)) + ' busy';
    const e = g.querySelector('.rig-pct'); if(e.textContent!==t) e.textContent = t;
    const pic = g.querySelector('.s3-pic'), key = [n.n || 1, down, n._dead, st==='over' ? 1 : 0].join(); if(pic._key!==key){ pic._key = key; pic.setAttribute('href', s3Picture(n.kind, K.tint, {n:n.n, down, dead:n._dead, bad:st==='over', yaw:R.F.yaw})); }
  },
  /* apply a solved model: states, meters, wire thickness and the numbers on the wires */
  paint(R, M){
    R.M = M;
    R.o.nodes.forEach(n=>{
      const g = R.gN.querySelector(`.rig-n[data-id="${CSS.escape(n.id)}"]`); if(!g) return;
      const r = M.node[n.id] || {}, dead = (n.n||1) - (n.down||0) <= 0;
      const st = n.kind==='client' ? 'calm' : rigState(r.util||0, dead);
      g.dataset.state = st;
      if(R.o.solid){ Rig.paintSolid(R, g, n, r, st, dead); return; }
      const fg = g.querySelector('.rig-m-fg'); if(fg) fg.setAttribute('width', Math.min(44, 44*Math.min(1, r.util||0)));
      const dr = g.querySelector('.rig-drop-t'); if(dr){ const lost = st==='over' && r.failed >= 1; dr.textContent = lost ? `−${rigFmt.rps(r.failed)}/s lost` : ''; g.classList.toggle('dropping', lost);
        if(lost){ const w = Math.max(64, dr.getComputedTextLength() + 18); const b = g.querySelector('.rig-drop-b'); b.setAttribute('width', w); b.setAttribute('x', -w/2); } }
      if(n.kind==='queue'){ const sl = g.querySelector('.slots'); if(sl){ const k = Math.min(7, Math.ceil((n.depth||0) > 0 ? Math.log10((n.depth||0)+1)*2 : 0));
        sl.innerHTML = Array.from({length:7}, (_, i)=>`<rect class="${i<k?'k':'sc'}" x="${-24+i*6.4}" y="-8" width="5" height="16" rx="1.2"/>`).join(''); } }
    });
    Object.entries(R.wires||{}).forEach(([k, g])=>{
      const e = M.edge[k] || {rate:0, fail:0};
      const w = e.rate > 0 ? Math.min(6, 1 + Math.log10(e.rate+1)*1.1) : 0;
      const f = g.querySelector('.rig-w-flow'); f.style.strokeWidth = w; f.classList.toggle('bad', e.fail > e.rate*.02 && e.fail > 1);
      if(R.o.solid){ f.style.strokeWidth = w*.8; const gl = g.querySelector('.rig-w-glow'); gl.style.strokeWidth = w*3.2; gl.classList.toggle('bad', f.classList.contains('bad')); }
      g.querySelector('.rig-w-t').textContent = e.rate >= 1 ? rigFmt.rps(e.rate)+'/s' : '';
      g.classList.toggle('idle', e.rate < .5);
    });
    if(R.hover) Rig.tipShow(R, R.hover);
    Rig.kick(R);
  },
  /* fx: hovering a part lights the wires it talks to and quiets the rest */
  trace(R, id){
    R.svg.classList.toggle('tracing', !!id);
    Object.entries(R.wires||{}).forEach(([k, g])=>{ const [a, b] = k.split('>'); g.classList.toggle('hl', !!id && (a===id || b===id)); });
    R.gN.querySelectorAll('.rig-n').forEach(g=>{ const n = g.dataset.id; g.classList.toggle('hl', !!id && (n===id || !!(R.wires[id+'>'+n] || R.wires[n+'>'+id]))); });
  },
  bump(R, id){ if(RM) return; const g = R.gN.querySelector(`.rig-n[data-id="${CSS.escape(id)}"]`); if(!g) return; g.classList.remove('bump'); void g.getBBox(); g.classList.add('bump'); },
  /* fx: a request that arrives makes the part's outline answer; a dropped one leaves a small red mark where it died */
  hit(R, id, t){ const g = R.gN.querySelector(`.rig-n[data-id="${CSS.escape(id)}"]`); if(!g || (g._hit && t - g._hit < 1100)) return; g._hit = t;
    g.classList.remove('ack'); void g.getBBox(); g.classList.add('ack'); },
  burst(R, x, y){ const el = document.createElementNS(RIG_SVG, 'path'); el.setAttribute('d', `M${x-3.5} ${y-3.5}l7 7M${x+3.5} ${y-3.5}l-7 7`); el.setAttribute('class', 'rig-burst'); R.gP.appendChild(el); setTimeout(()=> el.remove(), 700); },
  tipShow(R, id){
    R.hover = id;
    const n = R.byId[id], K = RIG_KINDS[n.kind], r = (R.M && R.M.node[id]) || null, tip = R.tip;
    const rows = [];
    if(r && n.kind!=='client'){
      const capI = n.cap || K.cap, alive = (n.n||1) - (n.down||0);
      rows.push(['State', RIG_STATE_WORD[rigState(r.util, alive<=0)]]);
      rows.push(['Incoming', rigFmt.rps(r.offered)+'/s']);
      if(n.kind==='ext') rows.push(['Quota', alive > 0 ? `${rigFmt.rps(capI)}/s` : 'outage']);
      else if(n.kind!=='search') rows.push(['Capacity', capI===Infinity ? 'unlimited' : `${rigFmt.rps(capI*(n.kind==='sql' ? 1+(n.replicas||0) : 1)*Math.max(0,alive)*(n.shards||1))}/s (${alive} of ${n.n||1} up)`]);
      rows.push(['Busy', rigFmt.pct(Math.min(999, 100*r.util))]);
      if(r.failed > .5) rows.push(['Dropped', rigFmt.rps(r.failed)+'/s']);
      if(r.hits!=null) rows.push([n.kind==='ws' ? 'Checks answered' : 'Hits', rigFmt.rps(r.hits)+'/s']);
      (r.facts || []).forEach(f=> rows.push(f));
      rows.push(['Time inside', rigFmt.ms(r.wait||0)]);
      if(n.depth!=null) rows.push(['Waiting', Math.round(n.depth).toLocaleString('en-US')+' jobs']);
    }
    tip.innerHTML = `<b>${esc(n.label || K.name)}</b><span class="rig-tip-k">${esc(n.tools || K.name)}</span><p>${esc(n.help || K.help)}</p>` +
      (rows.length ? `<dl>${rows.map(([a,b])=>`<dt>${esc(a)}</dt><dd>${esc(b)}</dd>`).join('')}</dl>` : '');
    tip.hidden = false;
    /* place it beside the part, inside the stage */
    const g = R.gN.querySelector(`.rig-n[data-id="${CSS.escape(id)}"]`); if(!g) return;
    const sb = R.stage.getBoundingClientRect(), gb = (g.querySelector('.rig-hit') || g).getBoundingClientRect();
    const tw = tip.offsetWidth, th = tip.offsetHeight;
    let x = gb.right - sb.left + 8, y = gb.top - sb.top;
    if(x + tw > sb.width - 8) x = gb.left - sb.left - tw - 8;
    if(x < 8) x = Math.max(8, Math.min(sb.width - tw - 8, gb.left - sb.left + gb.width/2 - tw/2));
    y = Math.max(8, Math.min(sb.height - th - 8, y));
    tip.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`;
  },
  tipHide(R){ R.hover = null; R.tip.hidden = true; },
  /* ---------- zoom, pan, full screen ---------- */
  setView(R, v){
    const B = R.base, minW = B.w/3, maxW = B.w*1.6;
    const w = Math.max(minW, Math.min(maxW, v.w)), h = w * B.h/B.w;
    const cx = v.x + v.w/2, cy = v.y + v.h/2;
    R.view = {x: cx - w/2, y: cy - h/2, w, h};
    R.svg.setAttribute('viewBox', `${R.view.x.toFixed(1)} ${R.view.y.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}`);
    Rig.tipHide(R);
  },
  zoom(R, f, px, py){
    const v = R.view, x = px==null ? v.x + v.w/2 : px, y = py==null ? v.y + v.h/2 : py;
    const w = v.w*f, h = v.h*f;
    Rig.setView(R, {x: x - (x - v.x)*f, y: y - (y - v.y)*f, w, h});
  },
  toSvg(R, cx, cy){ const b = R.svg.getBoundingClientRect(); return {x: R.view.x + (cx - b.left)/b.width*R.view.w, y: R.view.y + (cy - b.top)/b.height*R.view.h}; },
  bind(R){
    const host = R.host, svg = R.svg;
    host.querySelectorAll('.rig-tools [data-z]').forEach(b=> b.onclick = ()=>{
      const z = b.dataset.z;
      if(z==='in') Rig.zoom(R, .8); else if(z==='out') Rig.zoom(R, 1.25); else if(z==='fit') Rig.setView(R, R.base); else Rig.fullscreen(R);
    });
    svg.addEventListener('wheel', e=>{
      if(!(e.ctrlKey || e.metaKey || host.classList.contains('is-full'))) return;
      e.preventDefault(); const p = Rig.toSvg(R, e.clientX, e.clientY); Rig.zoom(R, e.deltaY > 0 ? 1.12 : .89, p.x, p.y);
    }, {passive:false});
    svg.addEventListener('pointerdown', e=>{
      if(R.o.editing && e.target.closest('.rig-n, .rig-port')) return;
      if(e.button!==0) return;
      if(e.pointerType==='touch' && !host.classList.contains('is-full')) return;   /* let a finger scroll the page */
      R.drag = {x:e.clientX, y:e.clientY, v:Object.assign({}, R.view)}; R.moved = false; rigPan = R;
    });
    svg.addEventListener('dblclick', e=>{ if(!e.target.closest('.rig-n')) Rig.setView(R, R.base); });
    host.addEventListener('keydown', e=>{
      if(e.target.closest('input, textarea')) return;
      if(e.key==='+' || e.key==='='){ Rig.zoom(R, .8); e.preventDefault(); }
      else if(e.key==='-'){ Rig.zoom(R, 1.25); e.preventDefault(); }
      else if(e.key==='0'){ Rig.setView(R, R.base); e.preventDefault(); }
      else if(e.key==='Escape' && host.classList.contains('is-full') && !document.fullscreenElement){ Rig.fullscreen(R); }
    });
  },
  fullscreen(R){
    /* full screen covers the whole lab (picture and controls) when the host sits inside one */
    const el = R.o.fullEl || R.host; R.fullEl = el; rigFull = R;
    if(document.fullscreenElement){ document.exitFullscreen(); return; }
    if(el.requestFullscreen && !el.classList.contains('is-full-css')){
      el.requestFullscreen().then(()=>{ R.host.classList.add('is-full'); el.classList.add('rig-fullhost'); }).catch(()=> Rig.cssFull(R, el));
    } else Rig.cssFull(R, el);
  },
  cssFull(R, el){ const on = !el.classList.contains('is-full-css'); el.classList.toggle('is-full-css', on); el.classList.toggle('rig-fullhost', on); R.host.classList.toggle('is-full', on); document.body.classList.toggle('rig-locked', on); Rig.syncFullBtn(R); },
  syncFullBtn(R){
    const on = R.host.classList.contains('is-full'), b = R.host.querySelector('[data-z="full"]'); if(!b) return;
    if(!document.fullscreenElement && R.fullEl && !R.fullEl.classList.contains('is-full-css')){ R.fullEl.classList.remove('rig-fullhost'); }
    b.setAttribute('aria-label', on ? 'Leave full screen' : 'Full screen'); b.title = on ? 'Leave full screen (Esc)' : 'Full screen';
  },
  /* ---------- packets ---------- */
  kick(R){ if(!R.raf && R.packets && R.visible && document.contains(R.host)){ R.last = 0; R.raf = requestAnimationFrame(t=> Rig.frame(R, t)); } },
  stop(R){ if(R.raf){ cancelAnimationFrame(R.raf); R.raf = 0; } R.pk.forEach(p=> p.el.remove()); R.pk = []; if(R.io) R.io.disconnect(); },
  frame(R, t){
    R.raf = 0;
    if(!document.contains(R.host)){ Rig.stop(R); return; }
    if(!R.visible || document.hidden || !R.M) return;
    const dt = R.last ? Math.min(.05, (t - R.last)/1000) : 0; R.last = t;
    /* new packets: a few a second per wire, more on busier wires (on a log scale so 10x traffic reads as busier, not as noise) */
    Object.entries(R.wires).forEach(([k, g])=>{
      const e = R.M.edge[k]; if(!e || e.rate < .5) return;
      const per = Math.min(9, .6 + Math.log10(e.rate + 1)*1.6) * (R.o.speed || 1);
      R.acc[k] = (R.acc[k]||0) + per*dt;
      while(R.acc[k] >= 1){ R.acc[k] -= 1;
        const bad = e.fail > 0 && Math.random() < e.fail/e.rate;
        const el = document.createElementNS(RIG_SVG, 'circle'); el.setAttribute('r', bad ? 3.2 : 3); el.setAttribute('class', 'rig-pkt' + (bad ? ' bad' : ''));
        R.gP.appendChild(el); R.pk.push({el, g, s:0, bad, dur: Math.max(.55, g._L/300)}); }
    });
    R.pk = R.pk.filter(p=>{
      p.s += dt/p.dur;
      const stopAt = p.bad ? .78 : 1;
      if(p.s >= stopAt){
        if(R.o.fx){ if(p.bad){ Rig.burst(R, +p.el.getAttribute('cx'), +p.el.getAttribute('cy')); } else Rig.hit(R, p.g.dataset.e.split('>')[1], t); }
        if(p.bad && !p.dying){ p.dying = 1; p.el.classList.add('die'); setTimeout(()=> p.el.remove(), 380); return false; } p.el.remove(); return false; }
      const pt = p.g._p.getPointAtLength(p.s * p.g._L); p.el.setAttribute('cx', pt.x.toFixed(1)); p.el.setAttribute('cy', pt.y.toFixed(1));
      return true;
    });
    R.raf = requestAnimationFrame(tt=> Rig.frame(R, tt));
  },
};
window.LR_RIG = {RigModel, RIG_KINDS};
