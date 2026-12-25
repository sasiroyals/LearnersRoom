/* 12d-evolution.js: "From one server to millions of users", a 17-stage track at #/system-design/evolution.

   One live picture (the Rig, 17-rig.js) that grows one change at a time. Every stage is a real design solved by
   RigModel: the traffic slider sends that many requests a second through it, and the numbers, colours and wire
   labels are the model's answer. Nothing here is written by hand except the stage's story:
   - the ceiling (the most traffic the stage holds with under 1% errors and p95 under 800 ms) is found by bisection
     on the model, and the part that runs out first is read from the model at just past that ceiling;
   - the traffic starts at the previous stage's ceiling, so each stage opens on the load that broke the one before;
   - the "break it" switches change the design (a dead server, a lost zone, an empty cache) and solve it again.
   Stages are written in JS like the concept labs, so the model, the pictures and the text stay in one place. */
import { $, RM, esc, store } from './00-core.js';
import { lrSteps } from './00a-steps.js';
import { renderDesign, sd, sdFmt, sdStop } from './12-design.js';
import { routeSync } from './16-router.js';
import { RIG_KINDS, Rig, RigModel, rigFmt } from './17-rig.js';
import { SD_CONCEPTS } from './gen/design.SD_CONCEPTS.js';

export const EVO_W = 960, EVO_H = 600;
export const EVO_USERS = 144;          /* daily users per request a second at peak: 200 requests a user a day, busiest hour at 3× the average */
export const EVO_OK = M=> M.errPct < 1 && M.p95 < 800;
export const evN = (id, kind, x, y, label, o)=> Object.assign({id, kind, x, y, label}, o || {});
export const evU = (y)=> evN('u', 'client', 60, y || 230, 'Users');
export const evDB = (x, y, o)=> evN('db', 'sql', x, y, 'Postgres', o);
/* the zone-era picture, reused (with changes) by the stages after it */
export function evZoned(o){
  const sh = o.shards ? {replicas:2, shards:o.shards} : {replicas:2};
  const gw = o.gw ? [evN('gw', 'gateway', 262, 140, 'API gateway', {n:6})] : [];
  const x0 = o.gw ? 110 : 0;
  const nodes = [evU(), evN('cdn', 'cdn', o.gw ? 150 : 170, 230, 'CDN'), ...gw,
    evN('lb', 'lb', 290 + x0*.73, o.gw ? 250 : 230, 'Load balancer', o.lbN ? {n:o.lbN} : {}),
    evN('appa', 'app', 440 + x0*.55, 130, 'Zone A apps', {n:o.apps}), evN('appb', 'app', 440 + x0*.55, 330, 'Zone B apps', {n:o.apps}),
    evN('cache', 'cache', 620 + x0*.36, o.blob ? 60 : 80, 'Redis'),
    evN('q', 'queue', 610 + x0*.36, o.blob ? 400 : 380, 'Queue'), evN('wk', 'worker', 750 + x0*.27, o.blob ? 400 : 380, 'Workers', {n:o.workers}),
    evDB(870, 230, sh)];
  const edges = [['u','cdn'], ...(o.gw ? [['cdn','gw'], ['gw','lb']] : [['cdn','lb']]), ['lb','appa'], ['lb','appb'],
    ['appa','cache'], ['appb','cache'], ['cache','db'], ['appa','db'], ['appb','db'], ['appa','q'], ['appb','q'], ['q','wk'], ['wk','db']];
  if(o.blob){ nodes.push(evN('s3', 'blob', 700, 230, 'Object storage')); edges.push(['appa','s3'], ['appb','s3']); }
  if(o.mon){ nodes.push(evN('mon', 'monitor', 880, 60, 'Metrics and logs', {n:4})); edges.push(['appa','mon'], ['appb','mon']); }
  return {nodes, edges};
}
export function evServices(log){
  const nodes = [evU(), evN('cdn', 'cdn', 150, 230, 'CDN'), evN('gw', 'gateway', 280, 230, 'API gateway', {n:6}),
    evN('acct', 'app', 440, 90, 'Accounts service', {n:20}), evN('ord', 'app', 440, 230, 'Orders service', {n:20}), evN('feed', 'app', 440, 370, 'Feed service', {n:20}),
    evN('cache', 'cache', 640, 60, 'Redis'), evN('s3', 'blob', 660, 230, 'Object storage'),
    log ? evN('q', 'kafka', 640, 400, 'Event log') : evN('q', 'queue', 640, 400, 'Queue'),
    evN('wk', 'worker', 780, 400, log ? 'Consumers' : 'Workers', {n:90}), evDB(880, 230, {replicas:2, shards:8}),
    evN('mon', 'monitor', 880, 60, 'Metrics and logs', {n:4})];
  const S = ['acct', 'ord', 'feed'], edges = [['u','cdn'], ['cdn','gw'], ['cache','db'], ['q','wk'], ['wk','db']];
  S.forEach(s=> edges.push(['gw', s], [s, 'cache'], [s, 'db'], [s, 'q'], [s, 'mon']));
  edges.push(['ord','s3'], ['feed','s3']);
  return {nodes, edges};
}
export function evRegions(){
  const side = (r, y, cy)=>{ const R = r.toUpperCase(); return [
    evN('gw'+r, 'gateway', 270, y, 'Gateway ' + R, {n:6}), evN('s'+r, 'app', 400, y, 'Services ' + R, {n:60}),
    evN('c'+r, 'cache', 540, cy, 'Redis ' + R), evN('q'+r, 'kafka', 540, y, 'Event log ' + R),
    evN('w'+r, 'worker', 680, y, 'Consumers ' + R, {n:90}), evN('db'+r, 'sql', 840, y, 'Postgres ' + R, {replicas:2, shards:8})]; };
  const nodes = [evU(320), evN('cdn', 'cdn', 150, 220, 'CDN + geo routing', {n:2}), ...side('a', 130, 40), ...side('b', 350, 480),
    evN('s3', 'blob', 470, 240, 'Object storage'), evN('mon', 'monitor', 760, 240, 'Metrics and logs', {n:8})];
  const edges = [['u','cdn']];
  ['a','b'].forEach(r=> edges.push(['cdn','gw'+r], ['gw'+r,'s'+r], ['s'+r,'c'+r], ['c'+r,'db'+r], ['s'+r,'db'+r], ['s'+r,'q'+r], ['q'+r,'w'+r], ['w'+r,'db'+r], ['s'+r,'s3'], ['s'+r,'mon']));
  return {nodes, edges};
}

/* the stages. buys: what the change is for. fail: an optional switch that breaks something, applied to a copy */
export const EVO_STAGES = [
  {id:'one', title:'One server', buys:'A start',
   design:()=>({nodes:[evU(), evN('box', 'app', 480, 230, 'One server', {cap:300, ms:20, price:70, help:'Your code, the web server and the database, all on one machine.'})], edges:[['u','box']]}),
   change:'Everything runs on one machine: the code, the web server and the database. Users reach it through its domain name.',
   why:'It is the cheapest and simplest thing that works. One machine to deploy, one place to look when something breaks.',
   next:'The code and the database fight over the same CPU and memory, and the machine is a single point of failure: if it dies, the site is gone.',
   fail:{label:'The server dies', apply:d=>{ d.nodes.find(n=>n.id==='box').down = 1; }},
   concepts:['client-server', 'dns', 'request-lifecycle']},
  {id:'split', title:'The database gets its own server', buys:'Capacity',
   design:()=>({nodes:[evU(), evN('app', 'app', 400, 230, 'App server'), evDB(740, 230)], edges:[['u','app'], ['app','db']]}),
   change:'The database moves to a machine of its own. The app server keeps the code; Postgres keeps the data.',
   why:'Each tier can now be sized and tuned on its own, and the database no longer loses CPU to page rendering.',
   next:'The app server is now the narrow part. You can buy a bigger one, or add more of them.',
   concepts:['databases', 'inside-a-server']},
  {id:'vertical', title:'A bigger machine', buys:'Capacity',
   design:()=>({nodes:[evU(), evN('app', 'app', 400, 230, 'Bigger app server', {cap:3000, ms:8, price:175}), evDB(740, 230)], edges:[['u','app'], ['app','db']]}),
   change:'Scale up: the app server becomes a machine with 2.5 times the CPU, at 2.5 times the price.',
   why:'No code changes. For a while this is the fastest fix there is.',
   next:'There is a biggest machine you can rent, and it is still one machine: a reboot or a crash takes everything down. The next step is more machines, not a bigger one.',
   concepts:['scaling', 'capacity']},
  {id:'lb', title:'A load balancer and more app servers', buys:'Capacity and resilience',
   design:()=>({nodes:[evU(), evN('lb', 'lb', 250, 230, 'Load balancer'), evN('app', 'app', 470, 230, 'App servers', {n:4}), evDB(740, 230)], edges:[['u','lb'], ['lb','app'], ['app','db']]}),
   change:'Scale out: four ordinary app servers behind a load balancer, which gives users one address and sends each request to a healthy server.',
   why:'Capacity now grows by adding servers, and losing one server only removes its share. Try the switch below.',
   next:'Every server still reads and writes the one database. With enough app servers, Postgres becomes the bottleneck.',
   fail:{label:'One app server dies', apply:d=>{ d.nodes.find(n=>n.id==='app').down = 1; }},
   concepts:['load-balancing', 'scaling', 'fault-tolerance']},
  {id:'replicas', title:'Read replicas', buys:'Capacity',
   design:()=>({nodes:[evU(), evN('lb', 'lb', 250, 230, 'Load balancer'), evN('app', 'app', 470, 230, 'App servers', {n:10}), evDB(740, 230, {replicas:2, label:'Postgres + 2 replicas'})], edges:[['u','lb'], ['lb','app'], ['app','db']]}),
   change:'Postgres gets two read replicas, copies kept up to date from the primary. Reads spread over all three; every write still goes to the primary. App servers grow to ten.',
   why:'Nine in ten requests here are reads, so tripling read capacity goes a long way.',
   next:'Most reads ask for the same popular rows again and again, and each one still costs a trip to the database.',
   concepts:['replication', 'consistency-models']},
  {id:'cache', title:'A cache in front of the database', buys:'Capacity and speed',
   design:()=>({nodes:[evU(), evN('lb', 'lb', 250, 230, 'Load balancer'), evN('app', 'app', 450, 230, 'App servers', {n:24}), evN('cache', 'cache', 640, 110, 'Redis'), evDB(800, 260, {replicas:2, label:'Postgres + 2 replicas'})],
     edges:[['u','lb'], ['lb','app'], ['app','cache'], ['cache','db'], ['app','db']]}),
   change:'Redis keeps hot rows in memory. Reads try Redis first (9 in 10 are hits in this model) and only misses reach Postgres. App servers grow to 24.',
   why:'A hit costs under a millisecond and no database work, so the database now sees a tenth of the reads.',
   next:'Every image, script and page still crosses the internet to your servers, even though most of it is the same for everyone.',
   fail:{label:'Empty the cache (a restart)', apply:d=>{ d.nodes.find(n=>n.id==='cache').hit = 0; }},
   concepts:['caching']},
  {id:'cdn', title:'A CDN at the edge', buys:'Speed and capacity',
   design:()=>({nodes:[evU(), evN('cdn', 'cdn', 190, 230, 'CDN'), evN('lb', 'lb', 320, 230, 'Load balancer'), evN('app', 'app', 480, 230, 'App servers', {n:24}), evN('cache', 'cache', 660, 110, 'Redis'), evDB(800, 260, {replicas:2, label:'Postgres + 2 replicas'})],
     edges:[['u','cdn'], ['cdn','lb'], ['lb','app'], ['app','cache'], ['cache','db'], ['app','db']]}),
   change:'A CDN serves files and cacheable pages from a city near each user. In this model 8 in 10 reads are answered at the edge; only misses and writes reach your servers.',
   why:'Your servers stop doing the same work for everyone, and users get answers from nearby.',
   next:'Reads are well covered now. Writes are not: every write still lands on the one Postgres primary, and the whole app tier sits in one data centre.',
   concepts:['cdn', 'latency']},
  {id:'zones', title:'Stateless apps in two zones', buys:'Resilience',
   design:()=>({nodes:[evU(), evN('cdn', 'cdn', 190, 230, 'CDN'), evN('lb', 'lb', 320, 230, 'Load balancer'), evN('appa', 'app', 490, 130, 'Zone A apps', {n:12}), evN('appb', 'app', 490, 330, 'Zone B apps', {n:12}),
     evN('cache', 'cache', 680, 110, 'Redis (sessions too)'), evDB(820, 280, {replicas:2, label:'Postgres + 2 replicas'})],
     edges:[['u','cdn'], ['cdn','lb'], ['lb','appa'], ['lb','appb'], ['appa','cache'], ['appb','cache'], ['cache','db'], ['appa','db'], ['appb','db']]}),
   change:'Sessions move out of the app servers into Redis, so any server can answer any user. The servers are split across two availability zones (separate buildings with their own power).',
   why:'This stage buys no capacity: the ceiling is the same as before. It buys survival. Lose a zone with the switch below and watch what is left.',
   next:'Slow work (emails, thumbnails, recounting totals) still happens inside the request, and every write waits for the primary.',
   fail:{label:'Zone A goes dark', apply:d=>{ const a = d.nodes.find(n=>n.id==='appa'); a.down = a.n; }},
   concepts:['regions-zones', 'auth-sessions', 'fault-tolerance']},
  {id:'queue', title:'A queue and background workers', buys:'Fast writes, bursts absorbed',
   design:()=> evZoned({apps:12, workers:13}),
   change:'Writes go into a queue and the app answers at once. Workers take jobs from the queue and write to Postgres at the pace it can take.',
   why:'A burst of writes now waits in the queue instead of failing, and users stop waiting for slow work.',
   next:'The workers can only write as fast as the one primary allows. Above that rate the queue grows without end: fine for a ten-minute spike, not for a busy day.',
   concepts:['queues', 'sync-async', 'backpressure']},
  {id:'shard', title:'Shard the database', buys:'Write capacity',
   design:()=> evZoned({apps:12, workers:50, shards:4}),
   change:'The data is split by key across four Postgres shards, each a primary with two replicas. Four primaries take writes in parallel, so the workers grow to 50.',
   why:'Writes were the one thing replicas and caches could not spread. Now they spread too.',
   next:'The design holds far more than the app servers can serve. They are the limit again, and a fixed count is either too many at night or too few at the peak.',
   concepts:['sharding', 'consistent-hashing', 'resharding']},
  {id:'autoscale', title:'Every tier scales with the load', buys:'Capacity',
   design:()=> evZoned({apps:30, workers:90, shards:8, lbN:2}),
   change:'An autoscaler adds app servers and workers as the load rises and removes them as it falls. Shown here at the peak: 30 app servers per zone, 90 workers, 8 shards.',
   why:'You pay for peak capacity only at the peak. Every tier is sized together, so no one part is left far behind.',
   next:'All that capacity is open to anyone: one broken client or one scraper can take a share meant for everyone.',
   concepts:['autoscaling', 'cost']},
  {id:'gateway', title:'An API gateway with rate limits', buys:'Protection',
   design:()=> evZoned({apps:30, workers:90, shards:8, lbN:2, gw:true}),
   change:'Every API call now passes an API gateway that checks the caller, applies a rate limit per client and routes the call.',
   why:'One misbehaving client hits its own limit (HTTP 429) instead of everyone\'s capacity. The checks live in one place, not in every service.',
   next:'Uploads and images are still stored on, and served from, your own machines.',
   concepts:['rate-limiting', 'proxies', 'network-security']},
  {id:'blob', title:'Files in object storage', buys:'Cheaper, durable files',
   design:()=> evZoned({apps:30, workers:90, shards:8, lbN:2, gw:true, blob:true}),
   change:'Images and uploads move to object storage, read by URL and cached by the CDN. The database keeps only each file\'s address.',
   why:'Object storage is cheap per gigabyte, keeps several copies for you and never fills a disk.',
   next:'The system is now large enough that nobody can tell where a slow request spent its time.',
   concepts:['object-storage', 'cdn']},
  {id:'observe', title:'Metrics, logs and traces', buys:'Operations',
   design:()=> evZoned({apps:30, workers:90, shards:8, lbN:2, gw:true, blob:true, mon:true}),
   change:'Every request the app servers serve sends a log line and metrics to a telemetry pipeline, beside the request path.',
   why:'You see a slowdown before users report it, and you can follow one request through every part. If telemetry falls behind, you lose data, not users.',
   next:'One codebase with many teams in it: every change is a release of everything, and one slow feature can tie up the whole app tier.',
   concepts:['observability', 'slos']},
  {id:'services', title:'Split into services', buys:'Teams move independently',
   design:()=> evServices(false),
   change:'The app splits into three services (accounts, orders, feed), each deployed and scaled by its own team. The gateway sends each call to the service that owns it.',
   why:'Teams release on their own schedule, and a bad release of the feed does not take down sign-in.',
   next:'Services start calling each other for every change, so one slow service slows all of them.',
   concepts:['microservices', 'service-discovery', 'deployments']},
  {id:'events', title:'An event log between services', buys:'Loose coupling',
   design:()=> evServices(true),
   change:'The queue becomes an event log (Kafka style): a service records what happened, and any number of consumers read it at their own pace and can replay it.',
   why:'A new feature (search, analytics, notifications) subscribes to events without changing the service that produced them. The picture shows one consumer group, the database writers; other groups read the same log at their own pace and are left out of the numbers.',
   next:'Everything still lives in one region. A regional outage takes the whole product down, and users far away wait on every round trip.',
   concepts:['pubsub', 'stream-processing', 'outbox-cdc']},
  {id:'regions', title:'A second region', buys:'Survives a region, closer to users',
   design:()=> evRegions(),
   change:'The whole stack runs in two regions. The CDN routes each user to the nearest healthy region; each user\'s data has a home region and is replicated to the other.',
   why:'A whole region can fail and the product stays up. Switch region A off below: traffic moves to region B, which now carries everything.',
   next:'This is where most products stop. Beyond it are the trade-offs the concept lessons cover one by one: consistency across regions, cost per region and how fast to fail over.',
   fail:{label:'Region A goes dark', apply:d=>{ d.edges = d.edges.filter(([a,b])=> !(a==='cdn' && b==='gwa')); d.nodes.forEach(n=>{ if(/^(gw|s|c|q|w|db)a$/.test(n.id)) n.down = n.n || 1; }); }},
   concepts:['multi-region', 'disaster-recovery', 'cap']},
];

/* ---------- the model around the stages ---------- */
export const evo = {k:0, rps:0, broken:false, R:null, M:null, cache:{}, play:0, bar:null};
export function evDesign(i, broken){
  const S = EVO_STAGES[i], d = S.design();
  d.nodes = d.nodes.map(n=> Object.assign({}, n)); d.edges = d.edges.slice();
  if(broken && S.fail) S.fail.apply(d);
  return d;
}
export function evSolve(d, rps){ return RigModel.solve({nodes:d.nodes, edges:d.edges, rps, reads:.9}); }
/* monthly cost: RigModel's per-kind prices, except where a stage sets its own (the one big server) */
export function evCost(d){ return d.nodes.reduce((s, n)=>{ const k = RIG_KINDS[n.kind], each = n.price!=null ? n.price : (k.cost || 0);
  return s + each * (n.n || 1) * (n.kind==='sql' ? 1 + (n.replicas || 0) : 1) * (n.shards || 1); }, 0); }
export const evHeld = M=> Object.values(M.node).reduce((s, r)=> s + (r.held || 0), 0);
/* the most a stage holds: bisection on a log scale between 10 and 5 million requests a second */
export function evCeiling(i, broken){
  const key = i + (broken ? 'x' : '');
  if(evo.cache[key]) return evo.cache[key];
  const d = evDesign(i, broken);
  let lo = 10, hi = 5e6;
  if(!EVO_OK(evSolve(d, lo))) lo = 0;
  else for(let j = 0; j < 40; j++){ const m = Math.sqrt(lo*hi); if(EVO_OK(evSolve(d, m))) lo = m; else hi = m; }
  /* what runs out first, read just past the ceiling */
  const M = evSolve(d, Math.max(10, lo)*1.05);
  const busy = d.nodes.filter(n=> n.kind!=='client' && n.kind!=='monitor' && !(n.down >= (n.n || 1)))
    .map(n=> ({n, r:M.node[n.id]})).sort((a, b)=> b.r.util - a.r.util);
  /* where writes start to pile up in a queue (only if below the ceiling) */
  let pile = 0;
  if(d.nodes.some(n=> n.kind==='queue' || n.kind==='kafka') && lo > 0 && evHeld(evSolve(d, lo)) > lo*.001){
    let a = 10, b = lo; for(let j = 0; j < 40; j++){ const m = Math.sqrt(a*b); if(evHeld(evSolve(d, m)) > m*.001) b = m; else a = m; }
    pile = a;
  }
  return evo.cache[key] = {rps:lo, top:busy[0], pile};
}
export function evWhy(top){
  if(!top) return 'nothing is left to serve it';
  const n = top.n, r = top.r, L = `<b>${esc(n.label)}</b>`;
  if(n.kind==='sql'){
    if(n.replicas && (r.utilW || 0) >= (r.utilR || 0)) return `${L} runs out first: every write goes to ${n.shards > 1 ? 'a primary, and the primaries are' : 'the one primary, and it is'} full`;
    if(n.replicas) return `${L} runs out first: all its copies are busy serving reads`;
    return `${L} runs out first: one machine serves every read and every write`;
  }
  if(n.kind==='app') return (n.n || 1) > 1 ? `${L} run out first: every server is busy, so requests queue and time out` : `${L} runs out first: it is busy every moment, so requests queue and time out`;
  if(n.kind==='worker') return `${L} run out first`;
  if(n.kind==='cdn') return `${L} runs out first (this model gives one CDN instance a fixed capacity; real CDNs add edges for you)`;
  return `${L} runs out first`;
}
export const evUsers = rps=> { const u = rps*EVO_USERS; return u >= 1e6 ? (u/1e6).toFixed(u < 1e7 ? 1 : 0).replace(/\.0$/, '') + ' million' : Math.round(u/1000).toLocaleString('en') + ',000'; };
export const evUsersS = rps=> rigFmt.rps(rps*EVO_USERS);
export const evStart = i=> i ? Math.round(evCeiling(i - 1, false).rps / 10) * 10 : 200;
export const EVO_MIN = 50, EVO_MAX = 1000000;

export function evStop(){ if(evo.play){ clearInterval(evo.play); evo.play = 0; } if(evo.R){ Rig.stop(evo.R); evo.R = null; } }
export function evOpen(){
  if(typeof sdStop==='function') sdStop();
  evStop();
  sd.view = 'evo';
  const root = $('#sd');
  root.className = 'sd view-list view-evo';
  const k = Math.max(0, Math.min(EVO_STAGES.length - 1, +(store.get('lr.sd.evo') || 0) || 0));
  root.innerHTML = `<div class="pset-in evo-page" id="evo">
    <div class="pset-top"><div><h1>From one server to millions of users</h1>
      <p class="pset-sub">One design, grown in ${EVO_STAGES.length} steps. Each step fixes what broke the one before it. Every number is the live model's answer: push the traffic and see where this stage gives out.</p></div></div>
    <div class="evo-steps" id="evo-steps"></div>
    <div class="oplab evo-lab">
      <div class="op-main">
        <div class="op-card" id="evo-card">
          <div class="op-card-h"><span class="op-card-t"><span class="live" aria-hidden="true"></span><span id="evo-t"></span></span><span class="evo-buys" id="evo-buys"></span></div>
          <div class="op-rig" id="evo-rig"></div>
          <div class="op-ctl" id="evo-ctl"></div>
          <dl class="op-nums" id="evo-nums"></dl>
          <p class="op-say" id="evo-say" aria-live="polite"></p>
        </div>
        <details class="op-model"><summary>How this model works</summary>
          <p>Traffic enters at the users and flows along the wires. Each part serves up to a fixed number of requests a second per instance (an app server 1,200, Postgres 4,000, a worker 300, Redis 100,000, a CDN instance 400,000), and what it cannot serve fails there. Waiting time at a part grows as 1 / (1 − utilisation), and the latency percentiles come from sampling 2,000 requests through those waits. It is the same model as the architecture playground.</p>
          <p>Nine in ten requests are reads. A cache hit rate of 90% and a CDN hit rate of 80% are assumed. Read replicas share reads; writes go to the primary. App servers send writes to a queue when there is one, else to the database. A queue holds what its workers cannot take yet: that wait is shown as a backlog, not as errors.</p>
          <p>The ceiling is the most traffic a stage holds with under 1% errors and a p95 under 800 ms, found by bisection on the model. Daily users are requests a second × ${EVO_USERS}: each user makes 200 requests a day and the busiest hour runs at 3 times the daily average. Monthly cost adds assumed list prices per instance (2 vCPU class).</p>
          <p class="op-model-note">An educational simulation: it shows how these systems behave and why, with assumed numbers. Real systems differ, so never quote these figures as benchmarks.</p>
        </details>
      </div>
      <aside class="op-guide evo-guide" aria-label="This step" id="evo-guide"></aside>
    </div>
  </div>`;
  evo.bar = lrSteps($('#evo-steps'), {id:'evo',
    restart(){ evHalt(); evGo(0); }, back(){ evHalt(); evGo(evo.k - 1); }, next(){ evHalt(); evGo(evo.k + 1); },
    play(){ if(evo.play){ evHalt(); return evSync(); }
      if(evo.k >= EVO_STAGES.length - 1) evGo(0);
      evo.play = setInterval(()=>{ if(evo.k >= EVO_STAGES.length - 1){ evHalt(); return evSync(); } evGo(evo.k + 1); }, 4500); evSync(); },
    jump(t){ evHalt(); evGo(t - 1); },
    name(t){ return EVO_STAGES[t - 1].title; }});
  evGo(k);
  if(typeof routeSync==='function') routeSync();
}
export function evHalt(){ if(evo.play){ clearInterval(evo.play); evo.play = 0; } }
export function evSync(){ evo.bar.sync({k:evo.k + 1, n:EVO_STAGES.length, playing:!!evo.play, title:esc(EVO_STAGES[evo.k].title)}); }
export function evGo(i){
  i = Math.max(0, Math.min(EVO_STAGES.length - 1, i));
  evo.k = i; evo.broken = false; evo.rps = evStart(i);
  store.set('lr.sd.evo', String(i));
  const S = EVO_STAGES[i];
  $('#evo-t').textContent = `${i + 1}. ${S.title}`;
  $('#evo-buys').textContent = S.buys;
  evMount();
  evControls();
  evUpdate();
  evGuide();
  evSync();
}
export function evMount(){
  if(evo.R) Rig.stop(evo.R);
  const d = evDesign(evo.k, evo.broken), last = evo.at === evo.k - 1 && !RM ? evDesign(evo.k - 1) : null; evo.at = evo.k;
  evo.R = Rig.mount($('#evo-rig'), {id:'evo', solid:true, w:EVO_W, h:EVO_H, label:'Step ' + (evo.k + 1) + ': ' + EVO_STAGES[evo.k].title, nodes:d.nodes, edges:d.edges, fullEl:$('#evo-card'), compact:true});
  /* what this step brought: a new part drops onto the floor, a part that got more servers sends out a ring */
  if(last){ let i = 0; const was = Object.fromEntries(last.nodes.map(n=> [n.id, n]));
    d.nodes.forEach(n=>{ const o = was[n.id], g = evo.R.gN.querySelector(`[data-id="${CSS.escape(n.id)}"]`); if(!g || o && (o.n || 1) === (n.n || 1) && o.kind === n.kind) return;
      g.style.setProperty('--at', (i++)*160 + 'ms'); g.classList.add(o ? 'rig-more' : 'rig-new');
      g.querySelector('.rig-halo').insertAdjacentHTML('afterend', `<path class="sd-ring" d="${g.querySelector('.rig-halo').getAttribute('d')}"/>`); }); }
}
export function evControls(){
  const S = EVO_STAGES[evo.k], el = $('#evo-ctl');
  const pos = v=> Math.round(1000*Math.log(v/EVO_MIN)/Math.log(EVO_MAX/EVO_MIN));
  el.innerHTML = `<label class="op-c op-range"><span class="op-c-h">Traffic at the peak <output id="evo-out"></output></span><input type="range" id="evo-rps" min="0" max="1000" step="1" value="${pos(evo.rps)}" aria-label="Traffic at the peak, requests a second"></label>`
    + `<div class="op-c op-act"><button type="button" class="btn" id="evo-edge">Just past this ceiling</button></div>`
    + (S.fail ? `<div class="op-c op-tog"><button type="button" class="tog" id="evo-fail" aria-pressed="${evo.broken}"><span class="tog-k" aria-hidden="true"></span>${esc(S.fail.label)}</button></div>` : '');
  $('#evo-rps').oninput = e=>{ const v = EVO_MIN*Math.pow(EVO_MAX/EVO_MIN, +e.target.value/1000); evo.rps = v < 1000 ? Math.round(v/10)*10 : Math.round(v/100)*100; evUpdate(); };
  $('#evo-edge').onclick = ()=>{ evo.rps = Math.round(evCeiling(evo.k, evo.broken).rps*1.15/10)*10; evControls(); evUpdate(); };
  if(S.fail) $('#evo-fail').onclick = ()=>{ evo.broken = !evo.broken; evMount(); evControls(); evUpdate(); evGuide(); };
}
export function evUpdate(){
  const d = evDesign(evo.k, evo.broken), M = evSolve(d, evo.rps);
  evo.M = M;
  Rig.paint(evo.R, M);
  const out = $('#evo-out'); if(out) out.textContent = rigFmt.rps(evo.rps) + '/s';
  const held = evHeld(M), err = M.errPct, p95 = M.p95;
  const nums = [['Daily users', '≈ ' + evUsersS(evo.rps)], ['Requests', rigFmt.rps(evo.rps) + '/s'],
    ['Errors', rigFmt.pct(err), err >= 5 ? 'bad' : err >= 1 ? 'warn' : ''], ['p95', rigFmt.ms(p95), p95 >= 800 ? 'bad' : p95 >= 300 ? 'warn' : ''],
    ['Monthly cost', rigFmt.usd(evCost(d))]];
  if(held >= 1) nums.push(['Queue backlog', '+' + rigFmt.rps(held) + ' jobs/s', 'warn']);
  $('#evo-nums').innerHTML = nums.map(([t, v, c])=> `<div class="${c || ''}"><dt>${esc(t)}</dt><dd>${esc(v)}</dd></div>`).join('');
  const C = evCeiling(evo.k, evo.broken);
  let say;
  if(EVO_OK(M) && held < 1) say = `Holding: ${rigFmt.rps(evo.rps)} requests a second with ${rigFmt.pct(err)} errors and a p95 of ${rigFmt.ms(p95)}.`;
  else if(EVO_OK(M)) say = `Users are fine, but writes arrive faster than the workers can save them: the queue grows by ${rigFmt.rps(held)} jobs every second.`;
  else say = `Past the ceiling: ${rigFmt.pct(err)} of requests fail${p95 >= 800 ? ` and the p95 is ${rigFmt.ms(p95)}` : ''}. Look for the red part.`;
  $('#evo-say').innerHTML = esc(say);
  $('#evo').dataset.ok = EVO_OK(M) ? '1' : '0';
  $('#evo').dataset.ceiling = Math.round(C.rps);
}
export function evGuide(){
  const i = evo.k, S = EVO_STAGES[i], C = evCeiling(i, evo.broken), P = i ? evCeiling(i - 1, false) : null;
  const ceilTxt = C.rps > 0
    ? `This ${evo.broken ? 'damaged design' : 'stage'} holds about <b>${rigFmt.rps(C.rps)} requests a second</b> (≈ ${evUsers(C.rps)} daily users). Past that, ${evWhy(C.top)}.`
    : `Nothing gets through: every request fails.`;
  const gain = !P || evo.broken ? '' : C.rps > P.rps*1.05 ? ` That is ${C.rps/P.rps >= 2 ? (C.rps/P.rps).toFixed(1).replace(/\.0$/, '') + ' times' : Math.round(100*(C.rps/P.rps - 1)) + '% more than'} the last step's ceiling.` : ` About the same ceiling as the last step: this change is not about capacity.`;
  const pile = C.pile ? ` Writes start to pile up in the queue above about ${rigFmt.rps(C.pile)} requests a second.` : '';
  const links = S.concepts.filter(id=> SD_CONCEPTS[id]).map(id=> `<a class="evo-link" href="#/system-design/${id}">${esc(SD_CONCEPTS[id].title)}</a>`).join('');
  $('#evo-guide').innerHTML = `<div class="evo-sec"><h2>What changed</h2><p>${sdFmt(S.change)}</p></div>
    <div class="evo-sec"><h2>Why</h2><p>${sdFmt(S.why)}</p></div>
    <div class="evo-sec evo-ceil" id="evo-ceil"><h2>How far it goes</h2><p>${ceilTxt}${gain}${pile}</p></div>
    <div class="evo-sec"><h2>What breaks next</h2><p>${sdFmt(S.next)}</p></div>
    ${links ? `<div class="evo-sec"><h2>Learn the idea</h2><div class="evo-links">${links}</div></div>` : ''}
    ${i===EVO_STAGES.length - 1 ? `<div class="evo-sec"><button type="button" class="btn primary" id="evo-on" data-abgo="#/system-design/problems">Next step: Design products →</button></div>` : ''}`;
}
window.LR_EVO = {go: i=>{ evHalt(); evGo(i); }, concepts: ()=> Object.keys(SD_CONCEPTS), stages: EVO_STAGES, ceiling: evCeiling, design: evDesign, solve: evSolve, cost: evCost};
