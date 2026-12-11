/* 15z-ops-cloud.js: Operate it scenarios for the Cloud chapters (autoscaling, containers, cost, deployments,
   Kubernetes, multi-region, regions and zones, serverless). Each runs on the chapter's own lab through 15y-oplab.js. */
import { OPLAB, opN0 as n0, opMs as ms } from './15y-oplab.js';

/* ---------- Autoscaling ---------- */
OPLAB.autoscaling = {
  lab: 'autoscale', scene: 'Concert tickets go on sale at 10:00 sharp',
  start(S){ S.p = 'spike'; S.policy = 'peak'; },
  beats: {
    problem: {h: 'Fifteen minutes of madness', body: [
      'Every Friday at **10:00** a ticket release multiplies demand five-fold for about 15 minutes (from 4 servers\' worth of work to 20). Today the service runs enough servers for the peak all day, which finance has noticed.',
      'Cut the server bill to about half while dropping under **1%** of requests at 10:00.']},
    observe: {h: 'Size for the average', body: ['Switch to a fixed fleet **sized for the average**.'],
      goalText: 'Size for the average and see more than 5% of requests dropped.',
      goal: (S, M)=> S.policy==='avg' && M.drop > .05, won: 'Cheap, but the spike finds far too few servers: over a third of requests are dropped.'},
    experiment: {h: 'Scale on CPU', body: ['Use **target tracking** (add servers when busy) with servers that take **3 minutes** to boot.'],
      goalText: 'With target tracking on the spike, see over 5% still dropped.',
      goal: (S, M)=> S.p==='spike' && S.policy==='target' && M.drop > .05, won: 'It reacts, but new servers arrive minutes after the spike began.'},
    concept: {h: 'Reactive, warm and scheduled', body: ['Autoscaling adds capacity before or after demand arrives. Boot time decides whether reacting is enough.'],
      list: ['Target tracking: keep average CPU near a target; reacts after load rises.', 'Warm pools: pre-booted servers join in seconds.', 'Scheduled scaling: add capacity before a known event.', 'Scale in slowly, scale out fast.', 'Faster boots (containers, smaller images) make reacting work for more spikes.']},
    why: {h: 'Why the schedule wins here', body: ['The spike starts at a known minute. Adding servers at 09:55 means they are ready at 10:00; reacting means they arrive after the damage.'],
      live: (S, M)=> `<p>Now: <b>${S.p==='spike' ? 'flash spike' : 'daily curve'}</b> with <b>${{peak: 'fixed for the peak', avg: 'fixed for the average', target: 'target tracking', warm: 'target tracking + warm pool', sched: 'scheduled + target tracking'}[S.policy]}</b>, ${S.boot}-minute boots: dropped <b>${(M.drop*100).toFixed(1)}%</b>, <b>${n0(M.used)}</b> server-minutes (peak sizing: 2,040).</p>`},
    challenge: {h: 'Friday at 10:00, half the bill', body: ['On the spike, drop under **1%** of requests using under **1,100** server-minutes (about half of peak sizing).'],
      goalText: 'Spike: under 1% dropped, under 1,100 server-minutes.',
      goal: (S, M)=> S.p==='spike' && M.drop < .01 && M.used < 1100, won: 'Scheduled scaling for the known spike, target tracking for the rest.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'Why does target tracking drop requests at the start of a sudden spike?', o: ['It scales the wrong way', 'New servers take minutes to boot', 'It ignores CPU'], a: 1},
      {q: 'A spike always starts at 10:00. Best tool?', o: ['Scheduled scaling', 'A bigger timeout', 'Manual scaling'], a: 0},
      {q: 'Why scale in more slowly than out?', o: ['To avoid removing capacity right before the next burst', 'It is cheaper', 'Clouds require it'], a: 0}]},
    takeaway: {h: 'Takeaway', body: ['React to unknown load, schedule for known events, and keep boots fast or warm so reacting is quick enough.'],
      say: 'For the ticket release I schedule capacity for 09:55 and keep target tracking for the rest, with warm pools so reactive scale-out takes seconds instead of minutes.'},
  },
  via: {observe: [['seg', 'policy', 'avg']], experiment: [['seg', 'policy', 'target']], challenge: [['seg', 'policy', 'sched']]},
};

/* ---------- Containers ---------- */
OPLAB.containers = {
  lab: 'pack', scene: 'Finance asks why the servers are 75% idle',
  start(){},
  beats: {
    problem: {h: 'One VM per service', body: [
      'The company runs **50** small services, each on its own virtual machine. Each service needs about half a CPU, but the smallest VM has two. The bill shows 100 vCPUs paid and 25% used.',
      'Next year there will be **200** services. Find a layout that stops paying for idle machines.']},
    observe: {h: 'Grow to 200 services', body: ['Run **200** services, one VM each.'],
      goalText: 'Run 200 services on VMs and count the machines.',
      goal: (S, M)=> S.apps===200 && S.how==='vm' && M.machines >= 200, won: 'Two hundred machines, three quarters idle, each taking a minute to start.'},
    experiment: {h: 'Containers for today\'s services', body: ['Back to **50** services, packed as **containers** onto shared machines. Compare the start-up time too.'],
      goalText: 'Run today\'s 50 services as containers and start them in seconds.',
      goal: (S, M)=> S.how==='ctr' && S.apps===50 && M.start < 10, won: 'Containers share a machine\'s kernel: they start in seconds and pack tightly.'},
    concept: {h: 'VMs and containers', body: ['A VM virtualises a whole machine with its own OS. A container is an isolated process on a shared OS, packaged with its dependencies.'],
      list: ['Containers start in seconds and pack many per machine.', 'Each needs CPU and memory requests so the scheduler can place it.', 'VMs give stronger isolation (separate kernels).', 'An orchestrator (Kubernetes, ECS) places containers and restarts them.']},
    why: {h: 'Why the idle share disappears', body: ['The scheduler fills each machine with containers until it reaches its target utilisation, instead of rounding every service up to a whole VM.'],
      live: (S, M)=> `<p>Now: ${S.apps} services as <b>${S.how==='ctr' ? 'containers' : 'one VM each'}</b>: ${n0(M.machines)} machine${M.machines===1 ? '' : 's'}, ${n0(M.vcpu)} vCPUs paid, <b>${Math.round(M.util*100)}%</b> used, start-up ${ms(M.start*1000)}.</p>`},
    challenge: {h: 'Next year, tightly packed', body: ['Run **200** services on fewer than **20** machines, with at least **75%** of paid CPU used.'],
      goalText: '200 services, under 20 machines, at least 75% used.',
      goal: (S, M)=> S.apps===200 && M.machines < 20 && M.util >= .75, won: 'Sixteen shared machines instead of two hundred VMs.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'Why do containers start faster than VMs?', o: ['They skip booting an operating system', 'They use less disk', 'They run on GPUs'], a: 0},
      {q: 'What does a scheduler need from each container to pack well?', o: ['Its name', 'CPU and memory requests', 'Its log level'], a: 1},
      {q: 'When might you still choose a VM?', o: ['For stronger isolation between untrusted workloads', 'To start faster', 'To save money'], a: 0}]},
    takeaway: {h: 'Takeaway', body: ['Package services as containers, declare their resource needs, and let an orchestrator pack them onto shared machines.'],
      say: 'Services ship as containers with CPU and memory requests; ECS or Kubernetes bin-packs them onto a shared node pool, so we pay for used capacity and start new copies in seconds.'},
  },
  via: {observe: [['seg', 'apps', 200]], experiment: [['seg', 'apps', 50], ['seg', 'how', 'ctr']], challenge: [['seg', 'apps', 200]]},
};

/* ---------- Cost ---------- */
OPLAB.cost = {
  lab: 'bill', scene: 'The CFO wants the cloud bill cut by 40% this quarter',
  start(){},
  beats: {
    problem: {h: '100 units a month', body: [
      'This month\'s bill is **100 units**: compute 55, managed database 20, data sent to the internet 15, storage 10. The CFO wants it **under 60** this quarter.',
      'Every lever has a price in engineering time or risk, so pull as few as you need, and know which line each one touches.']},
    observe: {h: 'Right-size first', body: ['Servers average 15% CPU. **Right-size** them to half the size.'],
      goalText: 'Right-size and get the bill under 75.',
      goal: (S, M)=> S.right && M.total < 75, won: 'Half the compute line, for a change of instance size.'},
    experiment: {h: 'A CDN for downloads', body: ['Put a **CDN** in front of the downloads and watch the transfer line.'],
      goalText: 'Turn on the CDN and see data transfer fall.',
      goal: (S, M)=> S.cdn && M.xfer < 15, won: 'Cached files leave from the CDN at a lower rate and fewer bytes leave the origin.'},
    concept: {h: 'Where cloud money goes', body: ['Look at the bill by line, then apply the lever that fits each line.'],
      list: ['Right-sizing: match instance size to real use.', 'Savings plans or reserved capacity: about 30% off committed compute.', 'Spot: large discounts for work that can be interrupted.', 'CDN: cheaper, smaller data transfer out.', 'Lifecycle rules: move old objects to cheaper storage classes.', 'Some lines (the managed database) need their own work.']},
    why: {h: 'Why order matters', body: ['Right-size before committing: a savings plan bought for oversized servers locks in waste for a year.'],
      live: (S, M)=> `<p>Now: compute <b>${M.c.toFixed(1)}</b>, database <b>${M.db.toFixed(1)}</b>, transfer <b>${M.xfer.toFixed(1)}</b>, storage <b>${M.store.toFixed(1)}</b>: total <b>${M.total.toFixed(1)}</b> units with ${[S.right, S.plan, S.spot, S.cdn, S.life].filter(Boolean).length} lever${[S.right, S.plan, S.spot, S.cdn, S.life].filter(Boolean).length===1 ? '' : 's'}.</p>`},
    challenge: {h: 'Under 60 with three levers', body: ['Get the bill under **60** units pulling at most **three** levers.'],
      goalText: 'Bill under 60 with at most 3 levers.',
      goal: (S, M)=> M.total < 60 && [S.right, S.plan, S.spot, S.cdn, S.life].filter(Boolean).length <= 3, won: 'Right-size, then commit, plus the CDN: the biggest lines first.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'Why right-size before buying a savings plan?', o: ['Plans are cheaper later', 'Otherwise you commit to paying for oversized servers', 'It is required'], a: 1},
      {q: 'Which work suits spot instances?', o: ['A primary database', 'Batch jobs that can be interrupted and retried', 'Login'], a: 1},
      {q: 'What does a CDN cut on the bill?', o: ['Database cost', 'Data transfer out', 'Storage'], a: 1}]},
    takeaway: {h: 'Takeaway', body: ['Read the bill by line, right-size before committing, and use the lever made for each line.'],
      say: 'I would right-size from utilisation data, then buy a savings plan for the steady base, move interruptible jobs to spot, and front downloads with a CDN; the database needs its own review.'},
  },
  via: {observe: [['seg', 'right', true]], experiment: [['seg', 'cdn', true]], challenge: [['seg', 'plan', true]]},
};

/* ---------- Deployments ---------- */
OPLAB.deployments = {
  lab: 'deploy', scene: 'A bad release failed 75,000 requests before anyone could stop it',
  start(S){ S.how = 'rolling'; },
  beats: {
    problem: {h: 'Rolling into trouble', body: [
      'The service handles 10,000 requests a minute and deploys with a **rolling** update. Last Tuesday\'s release had a bug that failed every request it served. Alerts fired after 5 minutes, but rolling back took another 10.',
      'Pick a release strategy that limits the damage of a bad release without doubling the fleet.']},
    observe: {h: 'Replay Tuesday', body: ['Ship the **buggy** release with the rolling update.'],
      goalText: 'Ship the buggy release with a rolling update and see over 10,000 failed requests.',
      goal: (S, M)=> S.how==='rolling' && S.bad && M.hit > 10000, won: 'By the time the bug is noticed, many servers run it, and the rollback is another full rollout.'},
    experiment: {h: 'Blue-green', body: ['Try **blue-green**: start a full second fleet, switch all traffic at once, switch back if needed.'],
      goalText: 'With blue-green, see an instant switch back and the extra capacity it needs.',
      goal: (S, M)=> S.how==='bluegreen' && S.bad && M.back <= 1 && M.extra >= 1, won: 'Rolling back is one switch, but everyone met the bug, and you run two fleets during the release.'},
    concept: {h: 'Release strategies', body: ['A strategy decides how many users meet a new version before you know it is good, and how fast you can go back.'],
      list: ['All at once: simple, downtime, everyone hit.', 'Rolling: no downtime, but slow to roll back.', 'Blue-green: instant switch and switch back; double capacity.', 'Canary: a small share first, watch errors, then widen; small extra capacity.', 'Automate the rollback on error-rate alerts.']},
    why: {h: 'Why the canary limits damage', body: ['Only a few percent of traffic reaches the new version while alerts decide. A bug hits those few, and rolling back removes one small group.'],
      live: (S, M)=> `<p>Now: <b>${{all: 'all at once', rolling: 'rolling', bluegreen: 'blue-green', canary: 'canary'}[S.how]}</b>${S.bad ? ' with the buggy release' : ''}: downtime ${M.down} min, <b>${n0(M.hit)}</b> failed requests, roll back in ${M.back} min, extra capacity <b>${Math.round(M.extra*100)}%</b>.</p>`},
    challenge: {h: 'Safe and lean', body: ['Ship the **buggy** release with fewer than **5,000** failed requests and at most **10%** extra capacity.'],
      goalText: 'Buggy release: under 5,000 failed requests, at most 10% extra capacity.',
      goal: (S, M)=> S.bad && M.hit < 5000 && M.extra <= .1, won: 'A canary: a small share meets the bug, and it is pulled in a minute.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'Main cost of blue-green deployments?', o: ['Downtime', 'Running a second full fleet during the release', 'Slow rollback'], a: 1},
      {q: 'What makes canaries safe?', o: ['Fewer servers', 'Only a small share of traffic meets the new version until metrics say it is good', 'Faster builds'], a: 1},
      {q: 'Why is rolling back a rolling update slow?', o: ['It is another full rollout', 'It needs approval', 'It deletes data'], a: 0}]},
    takeaway: {h: 'Takeaway', body: ['Release to a small canary first, watch error rates, and roll back automatically; keep blue-green for when instant switch-back is worth double capacity.'],
      say: 'Releases go to a 5% canary with automated analysis of error rate and latency; a bad signal rolls back in a minute, and the rollout widens in stages only when metrics stay healthy.'},
  },
  via: {observe: [['seg', 'bad', true]], experiment: [['seg', 'how', 'bluegreen']], challenge: [['seg', 'how', 'canary']]},
};

/* ---------- Kubernetes ---------- */
OPLAB.kubernetes = {
  lab: 'kube', scene: 'A node failure and a routine update both caused outages',
  start(){},
  beats: {
    problem: {h: 'Two outages in a week', body: [
      'The checkout service needs **2 pods\' worth** of capacity and runs on Kubernetes. On Monday a node died and checkout was down for about six minutes. On Thursday a routine rolling update sent users errors.',
      'Configure the deployment so neither happens again.']},
    observe: {h: 'Lose a node', body: ['With **1** replica, kill a **node**.'],
      goalText: 'Kill a node and see checkout stop serving fully.',
      goal: (S, M)=> S.ev==='node' && M.served < 1, won: 'Its pods are gone until Kubernetes notices and reschedules them, about 5.7 minutes with the defaults.'},
    experiment: {h: 'Three replicas, same node', body: ['Run **3** replicas but leave them **unspread**, and kill the node again.'],
      goalText: 'With 3 unspread replicas, see a node failure still take checkout down.',
      goal: (S, M)=> S.rep===3 && !S.spread && S.ev==='node' && M.served < 1, won: 'The scheduler put all three on one node. More replicas, same single point of failure.'},
    concept: {h: 'Replicas, spreading and probes', body: ['Kubernetes keeps the number of pods you ask for, but where they run and when they get traffic is up to you.'],
      list: ['Replicas: enough that losing one node still leaves the capacity needed.', 'Topology spread constraints or anti-affinity: put replicas on different nodes and zones.', 'Readiness probe: send traffic only when the pod can serve.', 'PodDisruptionBudget: limit how many pods go down at once in maintenance.']},
    why: {h: 'Why the update failed requests', body: ['Without a readiness probe, a new pod gets traffic the moment its process starts, before it has loaded its config and warmed up.'],
      live: (S, M)=> `<p>Now: ${S.rep} replica${S.rep===1 ? '' : 's'}, spread <b>${S.spread ? 'on' : 'off'}</b>, readiness probe <b>${S.probe ? 'on' : 'off'}</b>, event <b>${S.ev}</b>: serving <b>${Math.round(M.served*100)}%</b>, ${M.left} pod${M.left===1 ? '' : 's'} left, ${M.failed ? `<b>${n0(M.failed)}</b> failed requests` : 'no failed requests'}.</p>`},
    challenge: {h: 'Survive both', body: ['Spread **3** replicas across nodes with a **readiness probe**, then run a **rolling update** with no failed traffic.'],
      goalText: '3 spread replicas with a readiness probe; rolling update with full service and no failures.',
      goal: (S, M)=> S.rep===3 && S.spread && S.probe && S.ev==='update' && M.served===1 && M.failed===0, won: 'Spread for node failures, probes for updates: both outages are now non-events.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'Three replicas on one node: what does a node failure do?', o: ['Nothing', 'Takes all three down', 'Takes one down'], a: 1},
      {q: 'What does a readiness probe control?', o: ['When the pod is restarted', 'When the pod receives traffic', 'How much CPU it gets'], a: 1},
      {q: 'How do you keep replicas on different nodes?', o: ['Topology spread constraints or pod anti-affinity', 'More CPU', 'A bigger node'], a: 0}]},
    takeaway: {h: 'Takeaway', body: ['Run enough replicas spread across nodes and zones, add readiness probes, and limit disruptions with a PodDisruptionBudget.'],
      say: 'Checkout runs three replicas with topology spread across nodes and zones, readiness probes gating traffic, and a PodDisruptionBudget so updates and node drains never take capacity below two pods.'},
  },
  via: {observe: [['seg', 'ev', 'node']], experiment: [['seg', 'rep', 3]], challenge: [['seg', 'spread', true], ['seg', 'probe', true], ['seg', 'ev', 'update']]},
};

/* ---------- Multi-region ---------- */
OPLAB['multi-region'] = {
  lab: 'regions', scene: 'Launching in Asia with all servers in North America',
  start(S){ S.user = 'na'; },
  beats: {
    problem: {h: 'Fast at home', body: [
      'The app runs in one region in North America; users there wait about **20 ms**. The company is launching in **Asia**, and leadership also wants the app to survive losing a whole region.',
      'Users edit their own documents. Find a layout that is fast for Asian users, never creates conflicting edits, and recovers from a region loss in minutes.']},
    observe: {h: 'An Asian user', body: ['Switch the user to **Asia**.'],
      goalText: 'With one region in North America, see an Asian user wait over 100 ms per request.',
      goal: (S, M)=> S.mode==='one' && S.user==='asia' && M.read > 100, won: 'Every request crosses the Pacific: 150 ms of distance before any work.'},
    experiment: {h: 'Write anywhere', body: ['Let **every region accept writes** for anyone.'],
      goalText: 'With writes in any region, see conflicting edits appear.',
      goal: (S, M)=> S.mode==='any' && M.conflicts > 0, won: 'Fast everywhere, but the same document edited in two regions at once must be merged.'},
    concept: {h: 'Multi-region patterns', body: ['Regions put servers near users and survive regional failures; the hard part is where writes go.'],
      list: ['Active-passive: one region serves, another waits; recovery in minutes.', 'Home region per user: each user\'s writes go to one region; no conflicts.', 'Active-active writes anywhere: lowest latency, needs conflict resolution.', 'Data residency laws may decide the home region for you.']},
    why: {h: 'Why a home region avoids conflicts', body: ['Each document has exactly one region that accepts its writes, so two regions never change it at the same time. Its users are usually near that region.'],
      live: (S, M)=> `<p>Now: <b>${{one: 'one region', passive: 'active-passive', home: 'a home region per user', any: 'writes in any region'}[S.mode]}</b>, user in <b>${{na: 'North America', eu: 'Europe', asia: 'Asia'}[S.user]}</b>: read ${ms(M.read)}, write ${ms(M.write)}, conflicts <b>${M.conflicts ? (M.conflicts*100).toFixed(1)+'%' : 'none'}</b>, region loss <b>${M.rto==null ? 'an outage' : M.rto+' min'}</b>, cost ${M.cost}×.</p>`},
    challenge: {h: 'Asia launch, done right', body: ['Give **Asian** users local writes (20 ms), **no** conflicts, and recovery from a region loss in under **2 minutes**.'],
      goalText: 'Asian user: writes at most 20 ms, no conflicts, region loss under 2 minutes.',
      goal: (S, M)=> S.user==='asia' && M.write <= 20 && !M.conflicts && M.rto!=null && M.rto < 2, won: 'Each user\'s data lives in their home region; other regions take over if it fails.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'What is the main risk of accepting writes in every region?', o: ['Higher latency', 'Conflicting concurrent edits', 'Lower cost'], a: 1},
      {q: 'How does a home region avoid conflicts?', o: ['Each user\'s data is written in one region only', 'It blocks writes', 'It uses DNS'], a: 0},
      {q: 'Active-passive mainly buys?', o: ['Lower latency in Asia', 'Survival of a region loss', 'No cost'], a: 1}]},
    takeaway: {h: 'Takeaway', body: ['Serve users from nearby regions, give each user\'s data one home region for writes, and fail over when a region is lost.'],
      say: 'Users are pinned to a home region for writes, data replicates to others for reads and failover, so writes are local and conflict-free, and a region loss fails over in about a minute.'},
  },
  via: {observe: [['seg', 'user', 'asia']], experiment: [['seg', 'mode', 'any']], challenge: [['seg', 'mode', 'home']]},
};

/* ---------- Regions and zones ---------- */
OPLAB['regions-zones'] = {
  lab: 'zones', scene: 'A data-centre power failure took the whole service down',
  start(){},
  beats: {
    problem: {h: 'All eggs in one zone', body: [
      'The service needs **12 servers\' worth** of capacity and runs 18 servers at 67% busy, all in **one availability zone**. When that zone lost power for an hour, everything stopped.',
      'Spread it so losing a zone serves everyone, without buying far more servers.']},
    observe: {h: 'Fail the zone', body: ['**Fail a zone** with everything in one.'],
      goalText: 'Fail a zone with everything in one zone.',
      goal: (S, M)=> S.z===1 && S.fail && M.served===0, won: 'One zone, one failure domain: nothing left.'},
    experiment: {h: 'Two zones', body: ['Spread across **2** zones at the same 67% busy, with the zone still failed.'],
      goalText: 'With 2 zones at 67% busy, lose a zone and see users turned away.',
      goal: (S, M)=> S.z===2 && S.fail && M.served < 1, won: 'Half the capacity is left, but 67% busy servers cannot absorb the other half\'s load.'},
    concept: {h: 'Zones and headroom', body: ['Zones are separate data centres in a region, close enough for fast round trips. Losing one removes its share of capacity; the rest must carry everything.'],
      list: ['With N zones, losing one leaves (N−1)/N of the capacity.', 'Run each server at most (N−1)/N busy to survive a zone loss.', 'Two zones need 50% headroom; three zones need 33%.', 'Cross-zone round trips are about a millisecond.']},
    why: {h: 'Why three zones are cheaper than two', body: ['With three zones a failure removes a third, so 67% busy still fits. With two, it removes half, so you must run at 50% busy: more servers for the same load.'],
      live: (S, M)=> `<p>Now: ${S.z} zone${S.z===1 ? '' : 's'} at <b>${Math.round(S.util*100)}%</b> busy${S.fail ? ', one zone failed' : ''}: ${M.total} servers, serving <b>${Math.round(M.served*100)}%</b> of users, spare capacity ${Math.round(M.idle*100)}%.</p>`},
    challenge: {h: 'Survive a zone, little spare', body: ['With a zone failed, serve **everyone** while keeping spare capacity at most **34%**.'],
      goalText: 'Zone failed: everyone served, spare capacity at most 34%.',
      goal: (S, M)=> S.fail && M.served===1 && M.idle <= .34, won: 'Three zones at 67%: a zone loss fits in the headroom you already pay for.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'Three zones: how busy can servers run and still survive losing one?', o: ['About 67%', '90%', '33%'], a: 0},
      {q: 'Two zones: required headroom to survive a zone loss?', o: ['10%', '50%', '0%'], a: 1},
      {q: 'What is an availability zone?', o: ['A country', 'A separate data centre within a region', 'A server rack'], a: 1}]},
    takeaway: {h: 'Takeaway', body: ['Spread across at least three zones and size headroom so the survivors can carry the full load.'],
      say: 'I run across three availability zones at no more than about 65% utilisation, so losing a zone leaves enough capacity, and autoscaling then restores headroom.'},
  },
  via: {observe: [['seg', 'fail', true]], experiment: [['seg', 'z', 2]], challenge: [['seg', 'z', 3]]},
};

/* ---------- Serverless ---------- */
OPLAB.serverless = {
  lab: 'fn', scene: 'A webhook API that is about to get a hundred times busier',
  start(){},
  beats: {
    problem: {h: 'Pennies today', body: [
      'An internal webhook API runs as **functions** (pay per request). At **1 million** requests a month it costs about a dollar. A new partner integration will bring **100 million** a month, and a quiet staging copy gets only 100,000.',
      'Decide where each should run, using the real list prices in the model.']},
    observe: {h: 'The quiet staging copy', body: ['Set traffic to **100,000** a month on functions.'],
      goalText: 'At 100,000 a month on functions, see most requests start cold.',
      goal: (S, M)=> S.n===1e5 && S.how==='fn' && M.cold > .5, won: 'Almost free, but with so few requests most find no warm instance and pay a cold start.'},
    experiment: {h: 'The partner traffic', body: ['Raise traffic to **100 million** a month and compare the two costs.'],
      goalText: 'At 100 million a month, see functions cost more than containers.',
      goal: (S, M)=> S.n===1e8 && M.fnCost > M.ctrCost, won: 'Per-request billing grows with traffic; always-on containers cost the same whatever arrives.'},
    concept: {h: 'Functions or containers', body: ['Functions charge per request and per GB-second; containers charge per hour whether busy or not.'],
      list: ['Low or spiky traffic: functions, nothing to pay when idle.', 'Steady high traffic: containers, cheaper per request.', 'Cold starts: the first request on a new instance waits while it starts.', 'Provisioned concurrency or minimum instances remove cold starts, at a price.']},
    why: {h: 'Where the lines cross', body: ['Two small always-on containers cost about $36 a month. Functions cost about $1 per million requests here, so they cross somewhere in the tens of millions a month.'],
      live: (S, M)=> `<p>Now: ${n0(S.n)} requests a month on <b>${S.how==='fn' ? 'functions' : 'containers'}</b>: functions $${M.fnCost.toFixed(2)}, containers $${M.ctrCost.toFixed(2)}, cold starts <b>${(M.cold*100).toFixed(1)}%</b>.</p>`},
    challenge: {h: 'Run the partner traffic cheaply', body: ['At **100 million** requests a month, run the API for under **$40** a month.'],
      goalText: '100 million a month, under $40 a month.',
      goal: (S, M)=> S.n===1e8 && M.cost < 40, won: 'Containers for the steady partner traffic; functions stay right for the quiet copy.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'Which suits a job that runs a few hundred times a day?', o: ['Functions', 'Always-on containers', 'A dedicated server'], a: 0},
      {q: 'What is a cold start?', o: ['A server rebooting', 'Extra latency when a request lands on a new function instance', 'A failed deploy'], a: 1},
      {q: 'Why do functions get expensive at very high steady traffic?', o: ['You pay per request and per GB-second for every call', 'They need more memory', 'They are slower'], a: 0}]},
    takeaway: {h: 'Takeaway', body: ['Use functions for low or spiky traffic and containers for steady high traffic; compute both with real prices.'],
      say: 'Below tens of millions of requests a month I use Lambda; for a steady 100 million I move the handler to Fargate tasks, which cost a fixed amount and avoid cold starts.'},
  },
  via: {observe: [['seg', 'n', 1e5]], experiment: [['seg', 'n', 1e8]], challenge: [['seg', 'how', 'ctr']]},
};
