/* 24c-challenge-engine.js: the evaluation engine for Interview Challenges.
   It runs the learner's own architecture through a challenge's test scenarios with RigModel (17-rig.js) and
   measures the outcome. Nothing here looks for particular parts: a check passes when the numbers the model
   produces for this design meet the target, so different valid architectures pass.

   The model, in one paragraph (shown to learners under "How tests are run"):
   - Time moves in 1-second steps. Each step sets the traffic and any failure for that second, solves the
     network with RigModel (capacity per instance, waiting time 1/(1 - utilisation), latency percentiles from
     2,000 sampled requests, a 2-second timeout), and carries queue backlogs over to the next second.
   - Availability = requests answered ÷ requests sent, over the whole scenario. Latency checks use the worst
     second of the scenario. Cost is the monthly list price the model assumes for every instance.
   - Failure scenarios follow stated rules (see CH_SCEN). Everything is deterministic: the same design always
     gets the same result. These are teaching estimates, not production guarantees.

   A check: {id, label, scen, metric, op ('<=' | '>='), value, fix}. Metrics:
     avail (%), p95, p99 (ms, worst second), err (% failed, worst second), cost ($/month),
     util:<kind> (peak utilisation of the busiest part of that kind, 1 = 100%), depth_max, drain_s
     (seconds the backlog left at the end would take to clear), writes_stored (share of user writes that reach
     a database or object storage), writes_queued (share of user writes that pass through a queue or log),
     reads_cached (share of user reads answered by a cache, CDN or semantic cache), guarded (share of traffic reaching app or
     web servers that passed a rate limiter), telemetry (share of busy compute parts that report to a metrics
     collector), reach:<kind> (requests a second arriving at parts of that kind), stream_lag (seconds the slowest
     stream processor's results can be behind: its window). */
import { RIG_KINDS, RIG_TIMEOUT, RigModel, rigFmt, rigTopo } from './17-rig.js';
import { CH_DATA } from './gen/challenges.CH_DATA.js';

export const CH_COMPUTE = ['web', 'app', 'worker'];
export const CH_STORE = ['sql', 'nosql', 'blob'];
export const CH_MANAGED = ['dns', 'cdn', 'blob', 'ext'];   /* run by the provider across zones (or by someone else entirely): a zone loss does not take them down */
export const CH_SLOW = ['sql', 'nosql', 'blob', 'search', 'ext'];   /* what the slow-dependency scenario slows down */

/* scenarios: name, the story in one line, length in seconds, and what each second does to the design */
export const CH_SCEN = {
  normal:{name:'Normal traffic', secs:10, line:T=> `${rigFmt.rps(T.rps)} requests a second, steady.`, at(t, D, T){ D.rps = T.rps; }},
  peak:{name:'Peak traffic', secs:10, line:T=> `The daily peak: ${rigFmt.rps(T.peak)} requests a second, steady.`, at(t, D, T){ D.rps = T.peak; }},
  spike:{name:'Sudden spike', secs:60, line:T=> `Traffic jumps from ${rigFmt.rps(T.rps)} to ${rigFmt.rps(T.spike)} a second in 5 seconds, holds for 30, then falls back.`,
    at(t, D, T){ D.rps = t < 5 ? T.rps : t < 10 ? T.rps + (T.spike - T.rps)*(t - 5)/5 : t < 40 ? T.spike : T.rps; }},
  cold:{name:'Cold cache', secs:40, line:T=> `Every cache and CDN restarts empty at ${rigFmt.rps(T.rps)} a second; hit rates climb back as keys return.`,
    at(t, D, T){ D.rps = T.rps; D.nodes.forEach(n=>{ if(n.kind==='cache' || n.kind==='cdn'){ const h = n._h==null ? (n._h = n.hit==null ? (n.kind==='cdn' ? .8 : .9) : n.hit) : n._h; n.hit = h*(1 - Math.exp(-t/8)); } }); }},
  appfail:{name:'App server failure', secs:20, line:T=> `One instance of every web, app and worker group dies at ${rigFmt.rps(T.rps)} a second. A group of one is gone entirely.`,
    at(t, D, T){ D.rps = T.rps; D.nodes.forEach(n=>{ if(CH_COMPUTE.includes(n.kind)) n.down = 1; }); }},
  dbfail:{name:'Database primary failure', secs:40, line:T=> `Every SQL primary dies at 5 s. With a read replica one is promoted 15 s later; without, it stays down. NoSQL clusters of three or more nodes lose one node; smaller ones go down.`,
    at(t, D, T){ D.rps = T.rps; D.nodes.forEach(n=>{
      if(n.kind==='sql'){ if(n._r0==null) n._r0 = n.replicas || 0; const back = n._r0 ? 20 : Infinity; n.down = t >= 5 && t < back ? (n.n || 1) : 0; if(t >= back && n.replicas && !n._p){ n._p = 1; n.replicas -= 1; } }
      if(n.kind==='nosql' && t >= 5) n.down = (n.n || 1) >= 3 ? 1 : (n.n || 1); }); }},
  zone:{name:'Availability zone failure', secs:40, line:T=> `One of three zones fails at 5 s. Instances are spread round-robin, so a group of n loses ⌈n÷3⌉; a part with one instance is lost. DNS, CDN, object storage and outside APIs are managed across zones. A SQL primary in that zone fails over to a replica after 15 s.`,
    at(t, D, T){ D.rps = T.rps; if(t < 5) return; D.nodes.forEach(n=>{
      if(n.kind==='client' || n.kind==='monitor' || CH_MANAGED.includes(n.kind)) return;
      const k = n.n || 1;
      if(n.kind==='sql' && n._r0==null) n._r0 = n.replicas || 0;
      if(n.kind==='sql' && n._r0){ if(t < 20) n.down = k; else { n.down = 0; if(!n._p){ n._p = 1; n.replicas -= 1; } } return; }
      n.down = Math.ceil(k/3); }); }},
  backlog:{name:'Queue backlog', secs:90, line:T=> `For 30 seconds every queue consumer runs at half speed (a slow downstream API), at ${rigFmt.rps(T.rps)} a second. Then it recovers.`,
    at(t, D, T){ D.rps = T.rps; if(t < 5 || t >= 35) return;
      const cons = new Set(D.edges.filter(([a])=> D.nodes.some(n=> n.id===a && (n.kind==='queue' || n.kind==='kafka'))).map(e=> e[1]));
      D.nodes.forEach(n=>{ if(cons.has(n.id)) n.cap = (n._cap0 || RIG_KINDS[n.kind].cap)*.5; }); }},
  viral:{name:'Viral moment', secs:40, line:T=> `At 5 s one item goes viral: for 30 seconds ${Math.round((T.viral || 0)*100)}% of all traffic to sharded stores and cache clusters is for that one key (normally ${Math.round((T.hot || 0)*100)}%), at ${rigFmt.rps(T.rps)} a second.`,
    at(t, D, T){ D.rps = T.rps; D.hot = t >= 5 && t < 35 ? (T.viral || 0) : (T.hot || 0); }},
  authfail:{name:'Auth service outage', secs:40, line:T=> `Every auth service is down from 5 s to 25 s, at ${rigFmt.rps(T.rps)} a second. Requests that must be checked there fail; requests carrying a signed token do not need it.`,
    at(t, D, T){ D.rps = T.rps; D.nodes.forEach(n=>{ if(n.kind==='auth' && t >= 5 && t < 25) n.down = n.n || 1; }); }},
  extfail:{name:'Outside API outage', secs:40, line:T=> `Every outside API stops answering from 5 s to 25 s, at ${rigFmt.rps(T.rps)} a second: calls to it hang until the 2 s timeout unless a circuit breaker answers first.`,
    at(t, D, T){ D.rps = T.rps; D.nodes.forEach(n=>{ if(n.kind==='ext' && t >= 5 && t < 25) n.down = n.n || 1; }); }},
  indexfail:{name:'Search index outage', secs:60, line:T=> `Every search index is down from 5 s to 25 s, at ${rigFmt.rps(T.rps)} a second. Then it comes back and must catch up.`,
    at(t, D, T){ D.rps = T.rps; D.nodes.forEach(n=>{ if(n.kind==='search' && t >= 5 && t < 25) n.down = n.n || 1; }); }},
  slowdep:{name:'Slow downstream dependency', secs:20, line:T=> `Every database, search index, object store and outside API takes five times longer per request, at ${rigFmt.rps(T.rps)} a second.`,
    at(t, D, T){ D.rps = T.rps; D.nodes.forEach(n=>{ if(CH_SLOW.includes(n.kind)) n.ms = RIG_KINDS[n.kind].ms*5; }); }},
};
/* the first scenario of every challenge (audit LR-FUNC-002): does the design work at all, before any number is judged */
CH_SCEN.flow = {name:'Does it work?', secs:3, line:T=> `A light load first, ${rigFmt.rps(chLight(T))} requests a second: every request must reach your design, get an answer, and do the jobs this challenge needs, before speed, availability, busy-ness or cost are judged.`,
  at(t, D, T){ D.rps = chLight(T); }};
export function chLight(T){ return Math.max(1, Math.round(T.rps*.01)); }
/* scenarios the simulator cannot run yet, said plainly wherever a challenge would want them */
export const CH_UNSUPPORTED = {region:'Regional outages are not simulated: the model has no notion of regions or cross-region replication yet. Challenges that need it explain the multi-region design in the reference and the interview questions instead.'};

/* parts that only pass requests on: a request that stops at one of them (nothing wired behind it, or only a
   metrics collector) never gets an answer. RigModel treats the end of a path as answered, which suits the free
   playground's picture; a test must not, or an unconnected design would pass. Those requests count as failed and,
   having no answer, as timed out for the latency percentiles. */
export const CH_PASS = ['client', 'cron', 'dns', 'lb', 'gateway', 'firewall', 'ratelimit', 'auth', 'breaker', 'cdc'];
export function chDeadEnds(D, M){
  const kind = {}; D.nodes.forEach(n=> kind[n.id] = n.kind);
  let lost = 0;
  D.nodes.forEach(n=>{ if(!CH_PASS.includes(n.kind) && n.kind!=='ws') return;
    if(D.edges.some(([a, b])=> a===n.id && kind[b] && kind[b]!=='monitor')) return;
    /* a WebSocket gateway answers the checks itself; only the messages it accepted need somewhere to go */
    if(M.node[n.id].async) return;   /* change events with nowhere to go are lag, not failed user requests */
    const r = M.node[n.id], l = n.kind==='ws' ? Math.max(0, r.served - (r.answered || 0)) : Math.max(0, r.offered - r.failed); if(l <= 0) return;
    r.lost = l; lost += l; });
  if(!lost || !M.rps) return M;
  lost = Math.min(lost, M.ok);
  M.ok -= lost; M.failed += lost; M.errPct = 100*M.failed/M.rps; M.lost = lost;
  const share = M.failed/M.rps;
  if(share > .01) M.p99 = Math.max(M.p99, RIG_TIMEOUT);
  if(share > .05) M.p95 = Math.max(M.p95, RIG_TIMEOUT);
  if(share > .5) M.p50 = Math.max(M.p50, RIG_TIMEOUT);
  return M;
}

/* on a canvas: a part where requests stop unanswered is drawn as dropping them */
export function chMarkLost(R, M){ if(!R || !M) return; Object.entries(M.node).forEach(([id, r])=>{ if(r.lost > .5){ const g = R.gN.querySelector(`.rig-n[data-id="${CSS.escape(id)}"]`); if(g) g.dataset.state = 'over'; } }); }

/* the RigModel input for one second of a challenge: the design, the traffic and the challenge's traffic shape
   (hot key share, write fan-out, scatter reads; see RigModel.solve) */
/* the facts a challenge fixes for AI parts: tokens in each prompt and answer, vectors stored, text a guardrail reads */
export function chAiFacts(n, T){
  if(n.kind==='gpu' && (T.prompt || T.output || T.model)) return Object.assign({}, n, T.prompt ? {prompt:T.prompt} : {}, T.output ? {output:T.output} : {}, T.model ? {model:T.model} : {});
  if(n.kind==='vector' && T.vectors) return Object.assign({}, n, {vectors:T.vectors});
  if(n.kind==='guard' && T.tokens) return Object.assign({}, n, {tokens:T.tokens});
  /* repeat: the share of prompts close enough to an earlier one for a semantic cache to answer (a fact of the traffic) */
  if(n.kind==='semcache' && T.repeat!=null) return Object.assign({}, n, {hit:T.repeat});
  return n; }
export function chSpec(D, T){ return {nodes:T.prompt || T.output || T.model || T.vectors || T.tokens || T.repeat!=null ? D.nodes.map(n=> chAiFacts(n, T)) : D.nodes, edges:D.edges, rps:D.rps, reads:D.reads, hot:D.hot!=null ? D.hot : T.hot || 0, fanout:T.fanout || 1, scatter:!!T.scatter, poll:T.poll, keys:T.keys, quota:T.quota,
  t:D.t, jobs:T.jobs, radius:T.radius, density:T.density, scan:T.scan, days:T.days, keep:T.keep, olap:T.olap}; }

/* a consumer whose every database is down takes no jobs (RigModel.solve, queue branch), so it drains nothing */
export function chPaused(D, c){
  const st = D.edges.filter(([a])=> a===c.id).map(([, b])=> D.nodes.find(n=> n.id===b)).filter(n=> n && (n.kind==='sql' || n.kind==='nosql' || n.kind==='search'));
  return st.length > 0 && st.every(n=> (n.down || 0) >= (n.n || 1));
}

export function chClone(design){ return {nodes:design.nodes.map(n=> Object.assign({}, n)), edges:design.edges.map(e=> [...e])}; }

/* run one scenario; returns the per-second timeline and the aggregates the checks read */
export function chRun(design, T, scen){
  const S = CH_SCEN[scen]; if(!S) throw new Error('Unknown scenario ' + scen);
  const D = chClone(design); D.reads = T.reads;
  const line = [], q = {}, since = {};
  let sent = 0, ok = 0, worstP95 = 0, worstP99 = 0, worstErr = 0, depthMax = 0, last = null; const peakU = {};
  D.nodes.forEach(n=>{ n._cap0 = n.cap; });
  for(let t = 0; t < S.secs; t++){
    D.nodes.forEach(n=>{ n.down = 0; n.cap = n._cap0; }); D.hot = null;
    S.at(t, D, T); D.t = t;
    /* how long each part's instances have been dead: a registry notices only after its health-check interval */
    D.nodes.forEach(n=>{ if((n.down || 0) > 0){ if(since[n.id]==null) since[n.id] = t; n.downFor = t - since[n.id]; } else { delete since[n.id]; n.downFor = 0; } });
    /* queues carry their backlog into this second; RigModel forwards at most what the consumers can take */
    D.nodes.forEach(n=>{ if(n.kind==='queue' || n.kind==='kafka') n.backlog = q[n.id] || 0; });
    const M = chDeadEnds(D, RigModel.solve(chSpec(D, T)));
    let depth = 0, drain = 0;
    D.nodes.filter(n=> n.kind==='queue' || n.kind==='kafka').forEach(qn=>{
      const r = M.node[qn.id];
      const cap = D.edges.filter(e=> e[0]===qn.id).map(e=> D.nodes.find(n=> n.id===e[1])).filter(Boolean)
        .reduce((s, c)=> s + (chPaused(D, c) ? 0 : (c.cap || RIG_KINDS[c.kind].cap)*Math.max(0, (c.n || 1) - (c.down || 0))), 0);
      q[qn.id] = r.held || 0;
      depth += q[qn.id]; drain += Math.max(0, cap - r.served);
      r.depth = q[qn.id]; r.drain = cap;
    });
    sent += M.rps; ok += M.ok;
    worstP95 = Math.max(worstP95, M.p95); worstP99 = Math.max(worstP99, M.p99); worstErr = Math.max(worstErr, M.errPct); depthMax = Math.max(depthMax, depth);
    D.nodes.forEach(n=>{ if(n.kind==='client') return; const u = (n.down || 0) >= (n.n || 1) && M.node[n.id].offered > .5 ? 9 : M.node[n.id].util || 0; if(!(peakU[n.id] >= u)) peakU[n.id] = u; });
    line.push({t, rps:M.rps, err:M.errPct, p95:M.p95, p99:M.p99, depth});
    last = {M, depth, drain};
  }
  const kindU = {}; D.nodes.forEach(n=>{ if(peakU[n.id]!=null) kindU[n.kind] = Math.max(kindU[n.kind] || 0, peakU[n.id]); });
  return {scen, line, avail: sent ? 100*ok/sent : 100, p95:worstP95, p99:worstP99, err:worstErr, depth_max:depthMax,
    drain_s: last.depth > 1 ? (last.drain > 0 ? last.depth/last.drain : Infinity) : 0, cost:last.M.cost, peakU, kindU, M:last.M, D};
}

/* flow measures, read from one solved model of the design at steady traffic */
export function chFlows(design, T, M){
  const N = {}; design.nodes.forEach(n=> N[n.id] = n);
  const userW = M.rps*(1 - T.reads), userR = M.rps*T.reads;
  const sumAt = (kinds, f)=> design.nodes.filter(n=> kinds.includes(n.kind)).reduce((s, n)=> s + f(M.node[n.id], n), 0);
  /* writes stored: write traffic served by storage that came straight from compute or through queues and workers */
  /* with fan-out, each user write arrives at storage as T.fanout copies: count user writes, not copies */
  const stored = sumAt(CH_STORE, (r)=> r.writes*(r.offered ? r.served/r.offered : 0))/(T.fanout || 1);
  const queued = sumAt(['queue', 'kafka'], (r)=> r.writes);
  const hits = sumAt(['cache', 'cdn', 'semcache'], (r)=> r.hits || 0);
  /* guarded: follow the share of traffic that has passed a rate limiter along every wire, in topological order */
  const kids = {}; design.nodes.forEach(n=> kids[n.id] = []); design.edges.forEach(([a, b])=>{ if(kids[a]) kids[a].push(b); });
  const order = rigTopo(design.nodes.map(n=> n.id), kids), gIn = {}, inR = {};
  order.forEach(id=>{ const n = N[id], frac = n.kind==='ratelimit' ? 1 : (inR[id] ? gIn[id]/inR[id] : 0);
    kids[id].forEach(c=>{ const e = M.edge[id + '>' + c]; if(!e) return; inR[c] = (inR[c] || 0) + e.rate; gIn[c] = (gIn[c] || 0) + e.rate*frac; }); });
  const front = design.nodes.filter(n=> n.kind==='app' || n.kind==='web');
  const fIn = front.reduce((s, n)=> s + (inR[n.id] || 0), 0), fG = front.reduce((s, n)=> s + (gIn[n.id] || 0), 0);
  const busy = design.nodes.filter(n=> CH_COMPUTE.includes(n.kind) && M.node[n.id].offered > .5);
  const reporting = busy.filter(n=> design.edges.some(([a, b])=> a===n.id && N[b] && N[b].kind==='monitor'));
  const reach = {}; design.nodes.forEach(n=>{ if(n.kind!=='client') reach[n.kind] = (reach[n.kind] || 0) + M.node[n.id].offered; });
  return {writes_stored: userW ? Math.min(1, stored/userW) : 1, writes_queued: userW ? Math.min(1, queued/userW) : 1, reads_cached: userR ? Math.min(1, hits/userR) : 0,
    guarded: fIn ? fG/fIn : 0, telemetry: busy.length ? reporting.length/busy.length : 0, reach};
}

/* read one metric for a check */
export function chMetric(res, flows, metric){
  if(metric==='flow_in') return Object.values(flows.reach).reduce((a, b)=> a + b, 0) > 0 ? res.M.rps : 0;
  /* requests a second, at the light load, that got no answer anywhere in the design (dead ends included); counted
     in requests, not as a share, so a busy background source (a scheduler) cannot hide users' lost requests */
  if(metric==='flow_unanswered') return Math.max(0, ...res.line.map((l, i)=> i < 1 ? 0 : l.rps*l.err/100), res.M.failed || 0);
  if(metric==='reach_keep') return CH_KEEP.reduce((a, k)=> a + (flows.reach[k] || 0), 0);
  if(metric.startsWith('util:')) return res.kindU[metric.slice(5)] || 0;
  if(metric.startsWith('reach:')) return flows.reach[metric.slice(6)] || 0;
  if(metric==='stream_lag') return Math.max(0, ...res.D.nodes.filter(n=> n.kind==='stream').map(n=> n.win || 10));   /* results are up to one window behind */
  if(metric in flows) return flows[metric];
  return res[metric];
}
export const CH_UNITS = {flow_in:v=> rigFmt.rps(v) + '/s', flow_unanswered:v=> v < .01 ? 'none' : rigFmt.rps(v) + '/s unanswered', reach_keep:v=> rigFmt.rps(v) + '/s', avail:v=> v >= 99.995 ? '100%' : (Math.floor(v*100)/100) + '%', p95:v=> rigFmt.ms(v), p99:v=> rigFmt.ms(v), err:v=> rigFmt.pct(v), cost:v=> rigFmt.usd(v) + '/mo', depth_max:v=> Math.round(v).toLocaleString('en-US') + ' jobs', drain_s:v=> v===Infinity ? 'never' : Math.round(v) + ' s', stream_lag:v=> Math.round(v) + ' s'};
export function chFmt(metric, v){
  if(CH_UNITS[metric]) return CH_UNITS[metric](v);
  if(metric.startsWith('util:')) return v >= 9 ? 'down' : Math.round(v*100) + '%';
  if(metric.startsWith('reach:')) return rigFmt.rps(v) + '/s';
  return Math.round(v*1000)/10 + '%';
}
export function chFmtTarget(c){
  if(c.scen==='flow' && c.op==='>=' && c.value <= .5) return 'some';   /* "does it work" reach checks: any traffic at all */
  if(c.metric==='flow_unanswered') return 'none';
  return `${c.op==='<=' ? '≤' : '≥'} ${chFmt(c.metric, c.value)}`; }

/* Functional checks, judged first (audit LR-FUNC-002). An empty canvas used to pass 46 of 66 challenges because
   nothing ran, so nothing was slow, busy or expensive. Now every challenge starts with a light load through the
   design, which must work: requests reach it, every request gets an answer, what the challenge stores is stored,
   and each job the challenge needs done reaches a part that can do it. The jobs are read from the challenge's
   reference design and the alternatives it accepts, as kinds of work (generate with a model, search vectors, keep
   files...), never as a layout: a job is required only when all of them do it, and any wiring that does it passes.
   A log (Kafka) alone does not count as keeping data. Until these pass, the other tests are shown as not judged. */
export const CH_KEEP = ['sql', 'nosql', 'blob', 'search', 'vector', 'geo', 'dwh', 'kafka'];
export const CH_JOBS = {
  gpu:['Requests reach a model server that writes the answer', 'Nothing in your design runs the model. Wire the app servers to a GPU model server.'],
  embed:['Text is turned into vectors by an embedding service', 'Questions and documents must be embedded before a vector search. Add an embedding service on the request path.'],
  vector:['Similar passages are found in a vector store', 'Nothing searches by meaning. Wire the app servers to a vector store.'],
  guard:['Text is checked by a guardrail', 'Nothing checks the text. Put a guardrail on the path the challenge describes.'],
  search:['Searches reach a search index', 'Nothing answers text searches. Wire a search index in.'],
  geo:['Nearby searches reach a geo index', 'Nothing answers "what is near me". Wire a geo index in.'],
  dwh:['Reports are built in a data warehouse', 'Nothing holds the history the reports read. Feed a data warehouse.'],
  blob:['Files are kept in object storage', 'The files have nowhere to live. Store them in object storage.'],
  ext:['Requests reach the outside service', 'This challenge needs an outside provider (for example email or payments). Wire your servers to it.'],
  ws:['Messages are pushed through a WebSocket gateway', 'Live messages need a connection that stays open. Add a WebSocket gateway.'],
};
export const CH_FLOW = {};
export function chFlowChecks(C){
  if(CH_FLOW[C.id]) return CH_FLOW[C.id];
  /* a job is required only when the reference and every alternative the challenge accepts do it */
  const T = C.traffic, F = [C.reference, ...(C.alt || [])].map(d=>{ const r = chRun(d, T, 'flow'); return chFlows(r.D, T, r.M); });
  const on = k=> F.every(fl=> (fl.reach[k] || 0) > 0), keeps = F.every(fl=> CH_KEEP.some(k=> k!=='kafka' && (fl.reach[k] || 0) > 0));
  const L = [{id:'flow-in', label:'Requests reach your design', scen:'flow', metric:'flow_in', op:'>=', value:.5, fix:'Users are not connected to anything. Wire Users to the first part of your design.'},
    {id:'flow-answer', label:'Every request gets an answer', scen:'flow', metric:'flow_unanswered', op:'<=', value:.01, fix:'Follow one request from Users: every path must end at a part that answers it (a server, a cache or a store), not at a load balancer or gateway with nothing behind it.'}];
  if(F.every(fl=> fl.writes_stored >= .99) && T.reads < 1) L.push({id:'flow-keep', label:'Every write is saved', scen:'flow', metric:'writes_stored', op:'>=', value:.99, fix:'Writes must reach a database or object storage, directly or through a queue and a worker. Servers forget everything when they restart.'});
  else if(keeps) L.push({id:'flow-keep', label:'Data is kept somewhere durable', scen:'flow', metric:'reach_keep', op:'>=', value:.01, fix:'Nothing in your design keeps data. Add a database, object storage or a log the data can live in.'});
  Object.keys(CH_JOBS).filter(on).forEach(k=> L.push({id:'flow-' + k, label:CH_JOBS[k][0], scen:'flow', metric:'reach:' + k, op:'>=', value:.01, fix:CH_JOBS[k][1]}));
  return CH_FLOW[C.id] = L;
}
/* every test of a challenge: the functional ones first, then the challenge's own */
export function chChecks(C){ return chFlowChecks(C).concat(C.check); }

/* evaluate a design against a challenge: every check, the scenarios it ran, and the facts the assessment uses */
export function chScens(C){ return [...new Set(chChecks(C).map(c=> c.scen))]; }
export function chEvaluate(C, design, pre){
  const T = C.traffic, runs = Object.assign({}, pre), out = [];
  chScens(C).forEach(s=>{ if(!runs[s]) runs[s] = chRun(design, T, s); });
  const flowsBy = {};
  chChecks(C).forEach(c=>{
    const r = runs[c.scen];
    const fl = flowsBy[c.scen] || (flowsBy[c.scen] = chFlows(r.D, T, r.M));
    const v = chMetric(r, fl, c.metric);
    const pass = c.op==='<=' ? v <= c.value + 1e-9 : v >= c.value - 1e-9;
    out.push(Object.assign({}, c, {measured:v, pass}));
  });
  /* a design that does not work is not judged on speed, availability, busy-ness or cost */
  const broken = out.some(c=> c.scen==='flow' && !c.pass);
  if(broken) out.forEach(c=>{ if(c.scen!=='flow'){ c.pass = false; c.blocked = true; } });
  return {checks:out, runs, passed:out.filter(c=> c.pass).length, total:out.length, ok:out.every(c=> c.pass), broken};
}

/* which parts caused trouble in a run: the busiest ones, and where requests were dropped */
export function chBlame(run){
  const D = run.D, M = run.M;
  return D.nodes.filter(n=> n.kind!=='monitor').map(n=> ({n, u:n.kind==='client' ? 0 : run.peakU[n.id] || 0, failed:M.node[n.id].failed || 0, lost:M.node[n.id].lost || 0}))
    .filter(x=> x.u >= .85 || x.failed > .5 || x.lost > .5).sort((a, b)=> b.u - a.u).slice(0, 3);
}
window.LR_CH_ENGINE = {deadEnds:chDeadEnds, data:CH_DATA, checks:chChecks, run:chRun, scens:chScens, evaluate:chEvaluate, flows:chFlows, scen:CH_SCEN, fmt:chFmt, target:chFmtTarget};
