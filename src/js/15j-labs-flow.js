/* 15j-labs-flow.js: labs for backpressure, job scheduling, resharding, CQRS and event sourcing.
   Every model is written out in its `note`; assumptions are stated, typical figures, never random. */

/* the share of keys whose shard changes when `hash mod a` becomes `hash mod b` (exact, over one full cycle) */
import { LABS, labMs, labSeg } from './15-labs.js';
import { labBars, labBig, labBytes, labMsF, labTiles } from './15a-labs-web.js';
import { labNote, labPct } from './15f-labs-found.js';
export function rsModMoved(a, b){
  const g = (x, y)=> y ? g(y, x % y) : x, l = a*b/g(a, b);
  let same = 0; for(let h = 0; h < l; h++) if(h % a === h % b) same++;
  return 1 - same/l;
}

Object.assign(LABS, {
/* ---------- Backpressure and load shedding ---------- */
shed: {
  intro: 'A service can finish **1,000** requests a second. For one minute, more arrive. Clients give up after **1 second**. Choose what the service does with the excess, and see how much useful work it gets done.',
  note: 'Model: capacity 1,000 requests a second, a 60-second burst at the chosen multiple of that, clients time out after 1 s. An unbounded first-in-first-out queue grows by (arrivals − capacity) every second, so a request arriving t seconds in waits about (multiple − 1) × t seconds. A bounded queue holds at most 0.5 s of work and rejects the rest at once with 429. Dropping expired requests skips anything already older than 1 s. With priorities, 20% of traffic is checkout and is shed last. Assumption, stated: each queued request holds 50 KB of memory. "Goodput" is the share of all arrivals answered within 1 s.',
  init: ()=>({how:'none', over:1.2}),
  controls: S=> labSeg('how','When more arrives than it can handle',[['none','Queue everything (unbounded)'],['bounded','Bounded queue, reject the rest (429)'],['deadline','Queue, but drop expired requests'],['prio','Bounded queue, shed browsing before checkout']],S.how)
    + labSeg('over','Arrivals during the burst',[[1.2,'1.2× capacity'],[1.5,'1.5×'],[3,'3×']],S.over),
  model(S){
    const C = 1000, lam = C*S.over, T = 60, arrivals = lam*T;
    let good, maxWait, queued, failFast, critOk = null;
    if(S.how==='none'){
      const grow = S.over - 1;                 /* wait for a request arriving at t: grow × t seconds */
      const okUntil = Math.min(T, 1/grow);     /* arrivals before this moment wait under 1 s */
      good = lam*okUntil/arrivals; maxWait = grow*T; queued = (lam - C)*T; failFast = 0;
    } else if(S.how==='bounded'){ good = C/lam; maxWait = .5; queued = C*.5; failFast = 1 - C/lam; }
    else if(S.how==='deadline'){ good = C/lam; maxWait = 1; queued = C*1; failFast = 0; }
    else { const crit = .2*lam; good = C/lam; maxWait = .5; queued = C*.5; failFast = 1 - C/lam; critOk = Math.min(1, C/crit); }
    const mem = queued*50e3, drain = S.how==='none' ? queued/C : 0;
    return {good, maxWait, queued, failFast, critOk, mem, drain, arrivals};
  },
  view(S, M){
    return labBars([['Answered within 1 s (goodput)', M.good, 1, M.good < .5 ? 'bad' : 'good', labPct(M.good*100)], ['Rejected at once (can retry later)', M.failFast, 1, 'ref', labPct(M.failFast*100)], ['Longest wait in the queue', M.maxWait, 30, M.maxWait > 1 ? 'bad' : 'good', labMs(M.maxWait*1000)], ['Queued at the end of the burst', M.queued, 30000, M.queued > 5000 ? 'bad' : 'ref', labBig(M.queued), labBytes(M.mem) + ' of memory']], `A 60-second burst: ${labBig(M.arrivals)} requests`)
      + labNote(this.note);
  },
  nums: (S, M)=>[['Goodput', labPct(M.good*100), M.good < .5 ? 'bad' : 'good'], ['Longest wait', labMs(M.maxWait*1000), M.maxWait > 1 ? 'bad' : 'good'], ['Checkout served', M.critOk===null ? '-' : labPct(M.critOk*100), M.critOk===1 ? 'good' : ''], ['Still draining after', M.drain ? labMs(M.drain*1000) : 'nothing left', M.drain ? 'bad' : 'good']],
  say(S, M){
    if(S.how==='none') return `The queue never stops growing, so almost everyone waits longer than their 1-second timeout: the server works flat out on requests nobody is waiting for any more. Goodput collapses to **${labPct(M.good*100)}**, and ${labMs(M.drain*1000)} of stale work is left after the burst.`;
    if(S.how==='deadline') return 'Dropping requests that have already expired stops wasted work, so every answer is still useful. But the rejected ones only fail after waiting a full second.';
    if(S.how==='prio') return `The service still does 1,000 a second, but chooses which: checkout (${labPct(.2*S.over*100)} of capacity) is always served${M.critOk < 1 ? ', as far as it fits' : ''}, browsing is shed first with a quick 429.`;
    return `A short queue keeps waits under half a second; the excess gets an immediate 429 with Retry-After. The service does exactly as much useful work as it can: **${labPct(M.good*100)}** of arrivals.`;
  },
  goals: [
    {text:'At **1.5×** overload, queue everything and watch goodput fall below **10%**.', test:(S,M)=> S.over===1.5 && S.how==='none' && M.good < .1, win:'An unbounded queue turns overload into timeouts for everyone.'},
    {text:'At **1.5×** overload, keep every wait under **1 s** and the queue under **1,000**.', test:(S,M)=> S.over===1.5 && M.maxWait < 1 && M.queued < 1000, win:'Bound the queue and say no early: the work you do accept stays useful.'},
    {text:'At **3×** overload, still serve **every** checkout request.', test:(S,M)=> S.over===3 && M.critOk===1, win:'Shed by priority: lose some browsing, keep the revenue.'},
  ],
},

/* ---------- Distributed job scheduling ---------- */
sched: {
  intro: 'An hourly billing job must run exactly once per hour, and 10,000 users each have a nightly report. Choose how jobs are scheduled across three machines.',
  note: 'Model: an hourly job, 720 runs a month, three machines. Assumption, stated: any one machine is down about 4 hours a month (crashes, patching), at different times. Cron on one machine misses the runs while it is down. Cron on every machine runs each job on every machine that is up. A lock or lease (a database row lock, or etcd) lets one of the machines that are up take each run. A scheduler with a queue enqueues each run once; workers take it at least once, so jobs must be idempotent. 10,000 nightly reports: workers start 200 a second; with jitter, start times are spread evenly over one hour.',
  init: ()=>({how:'one', jitter:false}),
  controls: S=> labSeg('how','How jobs are scheduled',[['one','Cron on one machine'],['every','Cron on every machine'],['lock','Cron everywhere + a lock or lease'],['queue','A scheduler that enqueues runs for workers']],S.how)
    + labSeg('jitter','Nightly reports start',[[false,'All at 00:00'],[true,'Spread over an hour (jitter)']],S.jitter),
  model(S){
    const runs = 720, downH = 4;
    const missed = S.how==='one' ? downH : 0;
    const dup = S.how==='every' ? runs*2 - 2*downH : 0;            /* the other two machines run it too, unless down */
    const peak = S.jitter ? 10000/3600 : 10000;
    const finish = S.jitter ? 3600 : 10000/200;
    return {missed, dup, peak, finish, idem: S.how==='queue'};
  },
  view(S, M){
    return labBars([['Runs missed a month', M.missed, 10, M.missed ? 'bad' : 'good', labBig(M.missed)], ['Extra (duplicate) runs a month', M.dup, 1440, M.dup ? 'bad' : 'good', labBig(M.dup)]], 'The hourly billing job')
      + labBars([['Reports asked to start at once', M.peak, 10000, M.peak > 1000 ? 'bad' : 'good', labBig(M.peak) + (S.jitter ? ' a second' : ' at 00:00')], ['Last report finishes after', M.finish, 3600, 'ref', labMs(M.finish*1000)]], 'The 10,000 nightly reports')
      + labNote(this.note);
  },
  nums: (S, M)=>[['Missed runs', labBig(M.missed), M.missed ? 'bad' : 'good'], ['Duplicate runs', labBig(M.dup), M.dup ? 'bad' : 'good'], ['Peak report starts', S.jitter ? labBig(M.peak) + ' /s' : '10,000 at once', M.peak > 1000 ? 'bad' : 'good'], ['Jobs must be idempotent', M.idem ? 'yes' : S.how==='lock' ? 'yes, for lease expiry' : 'advisable']],
  say(S, M){
    if(S.how==='one') return 'Cron on one machine is simple, but the job silently does not run while that machine is down: about 4 missed bills a month, and nobody notices.';
    if(S.how==='every') return `Every machine runs every job: **${labBig(M.dup)}** duplicate billing runs a month. Customers billed twice.`;
    if(!S.jitter) return 'Billing now runs once, on whichever machine is up. But all 10,000 reports start at the stroke of midnight, hammering the database together: a self-inflicted thundering herd.';
    return S.how==='queue' ? 'One scheduler (elected, so a spare takes over) enqueues each run once; workers pull and retry. Reports trickle in at under 3 a second across the hour.' : 'A lock lets exactly one machine take each run. A paused machine whose lease expires could still run late, so jobs carry a fencing token or are idempotent.';
  },
  goals: [
    {text:'Run cron on **every** machine and count the duplicate runs.', test:(S,M)=> M.dup > 0, win:'Cron has no idea other machines exist.'},
    {text:'Never miss **and** never double-run the billing job.', test:(S,M)=> !M.missed && !M.dup, win:'One decision per run, made by a lock, a lease or a single elected scheduler.'},
    {text:'Start the nightly reports at under **10** a second.', test:(S,M)=> M.peak < 10, win:'Jitter turns a midnight spike into a gentle stream.'},
  ],
},

/* ---------- Resharding and data migration ---------- */
reshard: {
  intro: 'Data is spread over shards by hashing the key. It has outgrown its shards. Choose the hashing scheme and the move, and see how much data must travel, how long it takes, and how long users are affected.',
  note: 'Model: "hash mod N" sends key k to shard hash(k) mod N; the share that moves is counted exactly over a full cycle of hash values. Consistent hashing with many virtual nodes, or a fixed number of slots (Redis Cluster uses 16,384) moved between shards, only moves the share the new shards take over: 1 − old ÷ new. Copy time = data moved ÷ copy rate. Stopping writes during the copy means that much downtime; an online migration (copy, then double-write, then verify, then switch reads and writes) needs only a brief cut-over, taken as 5 seconds.',
  init: ()=>({scheme:'mod', from:4, to:6, size:2000, rate:100, online:false}),
  controls: S=> labSeg('scheme','How keys map to shards',[['mod','hash mod N'],['ring','Consistent hashing (virtual nodes)'],['slots','Fixed slots moved between shards']],S.scheme)
    + labSeg('to','Grow from 4 shards to',[[5,'5'],[6,'6'],[8,'8']],S.to)
    + labSeg('size','Total data',[[500,'500 GB'],[2000,'2 TB'],[10000,'10 TB']],S.size)
    + labSeg('rate','Copy rate (throttled to protect live traffic)',[[50,'50 MB/s'],[200,'200 MB/s']],S.rate)
    + labSeg('online','Migration',[[false,'Stop writes, copy, restart'],[true,'Online: copy, double-write, verify, switch']],S.online),
  model(S){
    const moved = S.scheme==='mod' ? rsModMoved(S.from, S.to) : 1 - S.from/S.to;
    const gb = S.size*moved, secs = gb*1000/S.rate;
    const down = S.online ? 5 : secs;
    return {moved, gb, secs, down};
  },
  view(S, M){
    const per = 1/S.to;    /* after the move every shard holds an equal share */
    const tiles = Array.from({length:S.to}, (_, i)=>[`Shard ${i+1}`, i < S.from ? 'existing' : 'new', per*S.from, i < S.from ? 'good' : 'new', labPct(per*100) + ' of keys']);
    return labTiles(tiles, Math.min(S.to, 8))
      + labBars([['Keys that change shard', M.moved, 1, M.moved > .5 ? 'bad' : 'good', labPct(M.moved*100)], ['Data to copy', M.gb, S.size, 'ref', labBytes(M.gb*1e9)], ['Copy time', M.secs, 200000, 'ref', labMs(M.secs*1000)], ['Writes stopped for', M.down, 200000, M.down > 60 ? 'bad' : 'good', labMs(M.down*1000)]], `Growing from ${S.from} to ${S.to} shards`)
      + labNote(this.note);
  },
  nums: (S, M)=>[['Keys moved', labPct(M.moved*100), M.moved > .5 ? 'bad' : 'good'], ['Data copied', labBytes(M.gb*1e9)], ['Copy takes', labMs(M.secs*1000)], ['Downtime', labMs(M.down*1000), M.down > 60 ? 'bad' : 'good']],
  say(S, M){
    if(S.scheme==='mod' && M.moved > .5) return `With hash mod N, changing N re-maps almost everything: **${labPct(M.moved*100)}** of keys move from ${S.from} to ${S.to} shards, so most of the data is copied for a small gain in capacity.`;
    if(!S.online) return `Copying ${labBytes(M.gb*1e9)} at ${S.rate} MB/s takes ${labMs(M.secs*1000)}. With writes stopped for all of it, that is the outage.`;
    return `Online migration: copy in the background, then write to both old and new shards, verify they match, and switch. Users notice only a ${labMs(M.down*1000)} cut-over, though the copy still takes ${labMs(M.secs*1000)}.`;
  },
  goals: [
    {text:'Go from 4 to 5 shards with **hash mod N** and see how much moves.', test:(S,M)=> S.scheme==='mod' && S.to===5, win:'Modulo hashing ties every key to N; change N and most keys move.'},
    {text:'Go from 4 to 5 shards moving only about **20%** of keys.', test:(S,M)=> S.to===5 && M.moved < .25, win:'Consistent hashing or slots move only what the new shard takes over.'},
    {text:'Migrate **10 TB** with under **1 minute** of downtime.', test:(S,M)=> S.size===10000 && M.down < 60, win:'Copy online, double-write, verify, then switch: hours of copying, seconds of disruption.'},
  ],
},

/* ---------- CQRS ---------- */
cqrs: {
  intro: 'A product page needs data from four tables. Writes are rare, reads are many. Choose whether reads and writes share one model or are separated, and see the cost on the database.',
  note: 'Model: 200 writes a second. One normalised model: a read joins four tables, 12 ms and 3 ms of database CPU; a write costs 2 ms of CPU. A read model in the same database, updated in the write\'s transaction: a read is a 1 ms lookup (0.2 ms CPU), a write costs 4 ms of CPU (it updates the view too). A separate read store (Elasticsearch, Redis, a document database) fed by events: reads cost the main database nothing; a write costs 2.5 ms (with its outbox row) and the store is, as stated, about 200 ms behind. The database has 8 cores.',
  init: ()=>({mode:'one', reads:5000}),
  controls: S=> labSeg('mode','How reads are served',[['one','One normalised model (joins)'],['views','A read model in the same database'],['separate','A separate read store, fed by events']],S.mode)
    + labSeg('reads','Product page views a second',[[1000,'1,000'],[5000,'5,000'],[20000,'20,000']],S.reads),
  model(S){
    const W = 200, cores = 8000;
    const r = {one:[12, 3], views:[1, .2], separate:[1, 0]}[S.mode], w = {one:2, views:4, separate:2.5}[S.mode];
    const cpu = (S.reads*r[1] + W*w)/cores;
    const lag = S.mode==='separate' ? 200 : 0;
    return {readMs: r[0], writeMs: w, cpu, lag};
  },
  view(S, M){
    return labBars([['Database CPU', Math.min(M.cpu, 1.3), 1.3, M.cpu > 1 ? 'bad' : M.cpu > .7 ? 'wf-dc' : 'good', labPct(M.cpu*100), M.cpu > 1 ? 'saturated: requests queue and fail' : ''], ['A product page read', M.readMs, 15, M.readMs > 5 ? 'bad' : 'good', labMsF(M.readMs)], ['A write (CPU)', M.writeMs, 5, 'ref', labMsF(M.writeMs)], ['Read model behind writes', M.lag, 300, M.lag ? 'bad' : 'good', M.lag ? labMs(M.lag) : 'never']], 'Cost of this design')
      + labNote(this.note);
  },
  nums: (S, M)=>[['Database CPU', labPct(M.cpu*100), M.cpu > 1 ? 'bad' : M.cpu > .7 ? '' : 'good'], ['Read takes', labMsF(M.readMs)], ['Write costs', labMsF(M.writeMs)], ['Stale reads', M.lag ? `up to about ${labMs(M.lag)}` : 'none', M.lag ? 'bad' : 'good']],
  say(S, M){
    if(M.cpu > 1) return `${labBig(S.reads)} reads a second, each joining four tables, need ${labPct(M.cpu*100)} of the database's CPU. The writes are not the problem; the shape of the reads is.`;
    if(S.mode==='views') return 'Writes do a little more work, keeping a read-shaped table up to date in the same transaction, and every read becomes a cheap lookup. No staleness, because the view commits with the write.';
    if(S.mode==='separate') return `The main database only handles writes; reads go to a store shaped and scaled just for them. The price is a second system and about ${labMs(M.lag)} of staleness while events flow.`;
    return `At this volume one model is fine: ${labPct(M.cpu*100)} CPU. CQRS is worth its complexity only when reads and writes need very different shapes or scale.`;
  },
  goals: [
    {text:'Push **20,000** reads a second through one normalised model and saturate the database.', test:(S,M)=> S.mode==='one' && S.reads===20000 && M.cpu > 1, win:'Expensive read shapes, repeated thousands of times, are what CQRS addresses.'},
    {text:'Serve **20,000** reads a second with the database under **70%** and **no** stale reads.', test:(S,M)=> S.reads===20000 && M.cpu < .7 && !M.lag, win:'A read model updated in the same transaction: cheaper reads, consistent data.'},
    {text:'Take every read off the main database, and see the price.', test:(S,M)=> S.mode==='separate', win:'Separate stores scale independently but are eventually consistent.'},
  ],
},

/* ---------- Event sourcing ---------- */
events: {
  intro: 'An account is stored not as a balance but as the list of every event that changed it. To show the balance, the events are replayed. Change how long the history is and whether snapshots are kept.',
  note: 'Model: reading and applying one event takes 10 µs; loading starts with a 2 ms database round trip (which also fetches the snapshot, if there is one). With snapshots every S events, on average S ÷ 2 events follow the latest snapshot. Each event is stored as about 200 bytes. Rebuilding a new read model replays every event of 100,000 accounts.',
  init: ()=>({n:10000, snap:0}),
  controls: S=> labSeg('n','Events per account',[[100,'100'],[10000,'10,000'],[1000000,'1,000,000 (a busy trading account)']],S.n)
    + labSeg('snap','Snapshot every',[[0,'Never'],[100,'100 events'],[10000,'10,000 events']],S.snap),
  model(S){
    const tail = S.snap ? Math.min(S.n, S.snap/2) : S.n;
    const load = 2 + tail*.01, store = S.n*200, rebuild = 1e5*S.n*1e-5;
    return {tail, load, store, rebuild};
  },
  view(S, M){
    return labBars([['Events replayed to load one account', M.tail, Math.max(S.n, 1), M.tail > 10000 ? 'bad' : 'good', labBig(M.tail)], ['Time to load one account', M.load, 1000, M.load > 100 ? 'bad' : 'good', labMsF(M.load)], ['Storage for one account', M.store, 2e8, 'ref', labBytes(M.store)], ['Rebuild all read models', M.rebuild, 86400*2, M.rebuild > 86400 ? 'bad' : 'ref', labMs(M.rebuild*1000)]], 'Replaying history')
      + labNote(this.note);
  },
  nums: (S, M)=>[['Load an account', labMsF(M.load), M.load > 100 ? 'bad' : 'good'], ['Events replayed', labBig(M.tail)], ['History kept', 'Every change', 'good'], ['Rebuild everything', labMs(M.rebuild*1000), M.rebuild > 86400 ? 'bad' : '']],
  say(S, M){
    if(M.load > 1000) return `Loading the account replays all ${labBig(S.n)} events: **${labMs(M.load)}** for one balance. Snapshots store the state every so often, so only the events after the latest one are replayed.`;
    if(M.rebuild > 86400) return `Each account loads fast, but rebuilding a new read model from all history means replaying ${labBig(1e5*S.n)} events: ${labMs(M.rebuild*1000)}. Plan rebuilds, parallelise them by account, or keep history shorter.`;
    return `Loading replays ${labBig(M.tail)} event${M.tail===1?'':'s'} in ${labMsF(M.load)}, and the full history of every change is kept: you can answer "what was the balance on 3 March?" exactly.`;
  },
  goals: [
    {text:'Load an account with **1,000,000** events and no snapshots.', test:(S,M)=> S.n===1e6 && !S.snap, win:'Replaying everything gets slow as history grows.'},
    {text:'Load that account in under **10 ms**.', test:(S,M)=> S.n===1e6 && M.load < 10, win:'Frequent snapshots bound the replay.'},
    {text:'Find a history size where rebuilding a read model takes **more than a day**.', test:(S,M)=> M.rebuild > 86400, win:'Snapshots speed up loads, not full replays; rebuilds need planning.'},
  ],
},
});
