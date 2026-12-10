/* 15l-labs-cloud.js: labs for zones and regions, multi-region, autoscaling, deployments, containers,
   Kubernetes, serverless and cost. Every model is written out in its `note`; assumptions are stated,
   typical figures, never random. Prices are AWS us-east-1 list prices, checked 2026-12-08. */

/* minute-by-minute autoscaling: demand in "servers' worth" of work for 60 minutes */
import { LABS, labMs, labSeg } from './15-labs.js';
import { labBars, labBig, labTiles } from './15a-labs-web.js';
import { labNote, labPct } from './15f-labs-found.js';
import { labMin } from './15k-labs-rel.js';
export function asDemand(p){
  return Array.from({length:60}, (_, t)=> p==='spike' ? (t >= 20 && t < 35 ? 20 : 4) : Math.round(4 + 8*Math.sin(Math.PI*t/59)));
}
export function asRun(p, policy, boot){
  const d = asDemand(p), peak = Math.max(...d), cap = [], target = .6;
  let have = policy==='peak' ? Math.ceil(peak/target) : policy==='avg' ? Math.ceil(d.reduce((a, b)=>a + b, 0)/60) : Math.ceil(d[0]/target);
  const pending = [];            /* [minute ready, count] */
  let lastUp = -99;
  for(let t = 0; t < 60; t++){
    for(let i = pending.length - 1; i >= 0; i--) if(pending[i][0] <= t){ have += pending[i][1]; pending.splice(i, 1); }
    if(policy==='sched' && t >= 18 && t < 36){ have = Math.max(have, Math.ceil(20/target)); lastUp = t; }
    else if(policy==='target' || policy==='warm' || policy==='sched'){
      const seen = d[Math.max(0, t - 1)];                       /* the metric is a minute old */
      const want = Math.ceil(seen/target), coming = pending.reduce((a, x)=>a + x[1], 0);
      const delay = policy==='warm' ? .5 : boot;
      if(want > have + coming){ pending.push([t + Math.ceil(delay), want - have - coming]); lastUp = t; }
      else if(want < have && t - lastUp >= 5) have = Math.max(want, 1);   /* scale in after a 5-minute cooldown */
    }
    cap.push(have);
  }
  let need = 0, lost = 0, used = 0;
  d.forEach((x, t)=>{ need += x; lost += Math.max(0, x - cap[t]); used += cap[t]; });
  return {d, cap, drop: lost/need, used, peak};
}

Object.assign(LABS, {
/* ---------- Availability zones and regions ---------- */
zones: {
  intro: 'Your service needs 12 servers\' worth of capacity. Choose how many availability zones the servers are spread over and how busy each server runs, then fail a zone.',
  note: 'Model: total capacity is split evenly across the zones. Each server runs at the chosen utilisation, so total capacity = load ÷ utilisation. When a zone fails, its share of capacity is gone; the rest must carry the whole load, so users served = min(1, remaining capacity ÷ load). Typical round trips, stated: about 1 ms between zones in one region, 60 to 150 ms between regions on different continents.',
  init: ()=>({z:1, util:2/3, fail:false}),
  controls: S=> labSeg('z','Spread across',[[1,'1 zone'],[2,'2 zones'],[3,'3 zones']],S.z)
    + labSeg('util','Servers run at',[[.5,'50% busy'],[2/3,'67% busy'],[.9,'90% busy']],S.util)
    + labSeg('fail','Event',[[false,'Normal day'],[true,'One zone fails']],S.fail),
  model(S){
    const total = 12/S.util, per = total/S.z, left = S.fail ? total - per : total;
    const served = Math.min(1, left/12), idle = 1 - S.util;
    return {total, per, left, served, idle};
  },
  view(S, M){
    const tiles = Array.from({length:S.z}, (_, i)=>[`Zone ${'abc'[i]}`, S.fail && i===0 ? 'down' : `${labBig(M.per)} servers' capacity`, S.fail && i===0 ? 0 : Math.min(1, 12/M.left), S.fail && i===0 ? 'hot' : M.served < 1 ? 'hot' : 'good', S.fail && i===0 ? 'lost' : labPct(Math.min(1, 12/M.left)*100) + ' busy']);
    return labTiles(tiles, S.z)
      + labBars([['Users served', M.served, 1, M.served < 1 ? 'bad' : 'good', labPct(M.served*100)], ['Capacity paid for but idle (normal day)', M.idle, 1, 'ref', labPct(M.idle*100)]], S.fail ? 'With one zone down' : 'A normal day')
      + labNote(this.note);
  },
  nums: (S, M)=>[['Users served', labPct(M.served*100), M.served < 1 ? 'bad' : 'good'], ['Spare capacity', labPct(M.idle*100)], ['Zone-to-zone round trip', S.z > 1 ? 'about 1 ms' : 'none']],
  say(S, M){
    if(S.fail && S.z===1) return 'Everything was in one zone, so one power or network failure in that building took the whole service down.';
    if(S.fail && M.served < 1) return `The surviving zones run at ${labPct(Math.min(9.99, 12/M.left)*100)} of their capacity: overloaded, so only **${labPct(M.served*100)}** of users are served. Spreading only helps if the rest can carry the load.`;
    if(S.fail) return `One zone is gone and the others absorb its share: everyone is still served. The price is ${labPct(M.idle*100)} of capacity idle on a normal day.`;
    return `${labBig(M.total)} servers' worth of capacity for 12 servers of work, across ${S.z} zone${S.z > 1 ? 's' : ''}. Fail a zone to see whether that's enough.`;
  },
  goals: [
    {text:'Fail a zone with everything in **one** zone.', test:(S,M)=> S.z===1 && S.fail, win:'A zone is a building (or a few); buildings fail.'},
    {text:'Lose a zone and still serve **everyone**, with servers running at **67%** busy.', test:(S,M)=> S.fail && M.served===1 && S.util===2/3, win:'Three zones at two-thirds busy: losing one leaves exactly enough.'},
    {text:'Lose a zone and still serve everyone with **two** zones.', test:(S,M)=> S.fail && M.served===1 && S.z===2, win:'Two zones need 50% spare: each must be able to carry everything.'},
  ],
},

/* ---------- Multi-region ---------- */
regions: {
  intro: 'Users are in North America, Europe and Asia. Choose how many regions serve them and how writes are handled, and see latency, conflicts and what happens when a region is lost.',
  note: 'Model with stated round trips: about 20 ms from users to a region on their own continent; 80 ms between North America and Europe, 150 ms between North America and Asia, 200 ms between Europe and Asia. One region (North America) serves all. Active-passive: Europe holds a standby; all traffic still goes to North America. Active-active with a home region: each user\'s data lives in the region nearest them, so reads and writes stay local. Active-active, write anywhere: any region accepts any write and replicates asynchronously, so two regions can change the same record at once; assumed 0.1% of writes conflict. Losing a region: active-passive needs a failover (taken as 10 minutes); active-active moves users in about a minute.',
  init: ()=>({mode:'one', user:'asia'}),
  controls: S=> labSeg('mode','Regions',[['one','One region'],['passive','Active-passive (standby in Europe)'],['home','Active-active, home region per user'],['any','Active-active, write anywhere']],S.mode)
    + labSeg('user','Look at a user in',[['na','North America'],['eu','Europe'],['asia','Asia']],S.user),
  model(S){
    const rt = {na:{na:20, eu:80, asia:150}, eu:{na:80, eu:20, asia:200}, asia:{na:150, eu:200, asia:20}};
    const multi = S.mode==='home' || S.mode==='any';
    const read = multi ? 20 : rt[S.user].na + (S.user==='na' ? 0 : 20);
    const write = read;
    const conflicts = S.mode==='any' ? .001 : 0;
    const rto = {one: Infinity, passive: 10, home: 1, any: 1}[S.mode];
    const cost = {one:1, passive:1.3, home:3, any:3}[S.mode];
    return {read, write, conflicts, rto, cost};
  },
  view(S, M){
    return labBars([['Read round trip', M.read, 220, M.read > 100 ? 'bad' : 'good', labMs(M.read)], ['Write round trip', M.write, 220, M.write > 100 ? 'bad' : 'good', labMs(M.write)], ['Writes that conflict', M.conflicts, .002, M.conflicts ? 'bad' : 'good', M.conflicts ? '0.1% (must be merged)' : 'none'], ['Down if a region is lost', Math.min(M.rto, 60), 60, M.rto > 30 ? 'bad' : 'good', M.rto===Infinity ? 'until it returns' : labMin(M.rto)]], `A user in ${{na:'North America', eu:'Europe', asia:'Asia'}[S.user]}`)
      + labNote(this.note);
  },
  nums: (S, M)=>[['Read latency', labMs(M.read), M.read > 100 ? 'bad' : 'good'], ['Conflicts', M.conflicts ? '0.1% of writes' : 'none', M.conflicts ? 'bad' : 'good'], ['Region lost', M.rto===Infinity ? 'outage' : labMin(M.rto)], ['Relative cost', M.cost + '×']],
  say(S, M){
    if(S.mode==='one') return `Every request crosses the world to North America: **${labMs(M.read)}** for a user in ${S.user==='asia' ? 'Asia' : S.user==='eu' ? 'Europe' : 'North America'}, and losing the region means an outage.`;
    if(S.mode==='passive') return 'The standby protects against losing the region, after a failover of about 10 minutes, but users far away are no faster.';
    if(S.mode==='any') return 'Every user reads and writes locally, but two regions can change the same record at once. Those conflicts need a rule (last writer wins, or a merge such as a CRDT), and some data, like a bank balance, can\'t accept that.';
    return 'Each user\'s data lives in their home region, so reads and writes are local and no two regions write the same record. Cross-region features (a European user messaging an Asian one) need extra design.';
  },
  goals: [
    {text:'See what an Asian user waits with **one** region in North America.', test:(S,M)=> S.mode==='one' && S.user==='asia', win:'Distance is latency, and no code change fixes the speed of light.'},
    {text:'Give Asian users local writes with **no** conflicts.', test:(S,M)=> S.user==='asia' && M.write <= 20 && !M.conflicts, win:'Home regions: each record has one writer region.'},
    {text:'Survive losing a region in under **2 minutes**.', test:(S,M)=> M.rto < 2, win:'Only active-active moves users that fast, at about three times the cost.'},
  ],
},

/* ---------- Autoscaling ---------- */
autoscale: {
  intro: 'Traffic changes over an hour. Choose a scaling policy and how fast a new server starts, and see what is dropped and what you pay for.',
  note: 'Model, minute by minute for 60 minutes. Demand is in servers\' worth of work: "daily curve" rises from 4 to 12 and back; "flash spike" jumps from 4 to 20 for 15 minutes. A server does one unit; anything above capacity is dropped. Fixed at peak runs enough for the peak at 60% busy; fixed at average, enough for the average. Target tracking aims for 60% busy using a metric one minute old, adds servers that arrive after the start-up time, and removes servers only after 5 minutes without scaling out. A warm pool keeps pre-initialised servers ready in 30 seconds. A scheduled action raises the fleet to the sale\'s expected peak (20 units at 60% busy) from minute 18 to 35, because the flash sale is announced in advance. Cost = server-minutes paid for.',
  init: ()=>({p:'daily', policy:'avg', boot:3}),
  controls: S=> labSeg('p','Traffic',[['daily','Daily curve'],['spike','Flash spike (5×)']],S.p)
    + labSeg('policy','Policy',[['peak','Fixed, sized for the peak'],['avg','Fixed, sized for the average'],['target','Target tracking (60% CPU)'],['warm','Target tracking + warm pool'],['sched','Target tracking + scheduled scale-up before the sale']],S.policy)
    + labSeg('boot','New server ready after',[[3,'3 minutes (VM)'],[1,'1 minute (container)']],S.boot),
  model(S){ return asRun(S.p, S.policy, S.boot); },
  view(S, M){
    const W = 600, H = 120, mx = Math.max(M.peak, ...M.cap)*1.1, x = t=> t/59*W, y = v=> H - v/mx*H;
    const line = a=> a.map((v, t)=>`${t ? 'L' : 'M'}${x(t).toFixed(1)},${y(v).toFixed(1)}`).join('');
    const svg = `<svg class="lx-curve" viewBox="-10 -10 ${W+20} ${H+30}" role="img" aria-label="Demand and capacity over 60 minutes"><path d="${line(M.d)}" fill="none" stroke="var(--bad)" stroke-width="2"/><path d="${line(M.cap)}" fill="none" stroke="var(--good)" stroke-width="2" stroke-dasharray="5 3"/><text x="0" y="${H+18}" font-size="11" fill="currentColor">0 min</text><text x="${W-40}" y="${H+18}" font-size="11" fill="currentColor">60 min</text></svg>`;
    return `<div class="lx-h">Demand (solid) and servers running (dashed)</div>` + svg
      + labBars([['Requests dropped', M.drop, .5, M.drop > .01 ? 'bad' : 'good', labPct(M.drop*100)], ['Server-minutes paid', M.used, 2100, 'ref', labBig(M.used)]], 'Over the hour')
      + labNote(this.note);
  },
  nums: (S, M)=>[['Dropped', labPct(M.drop*100), M.drop > .01 ? 'bad' : 'good'], ['Server-minutes', labBig(M.used)], ['Peak demand', labBig(M.peak) + ' servers']],
  say(S, M){
    if(S.policy==='peak') return `Never drops anything, but pays for the peak all hour: **${labBig(M.used)}** server-minutes.`;
    if(S.policy==='sched') return `Known events can be scaled for in advance: the fleet was ready two minutes before the sale, **${labPct(M.drop*100)}** dropped, ${labBig(M.used)} server-minutes.`;
    if(S.policy==='avg') return `Cheap, but during busy minutes demand exceeds the fixed fleet: **${labPct(M.drop*100)}** of requests dropped.`;
    if(M.drop > .01) return `Scaling follows demand, but new servers take ${S.policy==='warm' ? '30 seconds' : S.boot + ' minutes'} to arrive and the metric is a minute old: **${labPct(M.drop*100)}** dropped while it catches up. Faster start-up, a warm pool or scheduled scaling before known peaks close the gap.`;
    return `Capacity tracks demand closely: ${labPct(M.drop*100)} dropped for ${labBig(M.used)} server-minutes.`;
  },
  goals: [
    {text:'Size for the average and see what the busy minutes cost you.', test:(S,M)=> S.policy==='avg' && M.drop > .05, win:'A fixed fleet is wrong twice a day: too big at night, too small at the peak.'},
    {text:'Survive the **flash spike** dropping under **1%**, paying for about **half** of what sizing for the peak costs.', test:(S,M)=> S.p==='spike' && M.drop < .01 && M.used < 1100, win:'Reactive scaling always lags a sudden spike; for a known event, scale ahead of it.'},
    {text:'Follow the **daily curve** with under **1%** dropped and fewer server-minutes than sizing for the peak.', test:(S,M)=> S.p==='daily' && M.drop < .01 && M.used < 1140 && S.policy!=='peak', win:'Target tracking pays for what you use.'},
  ],
},

/* ---------- Deployments ---------- */
deploy: {
  intro: 'A new version goes out to a service handling 10,000 requests a minute. Choose the deployment strategy, and whether this release has a bug that fails every request it serves.',
  note: 'Model with stated times: the bug is noticed 5 minutes after the first users hit it (alerts on errors). All at once: every server restarts together (2 minutes of downtime), then rolling back means another 10-minute redeploy. Rolling: servers are replaced in batches over 10 minutes; when the bug is noticed half the traffic is on the new version, and rolling back takes 10 minutes. Blue-green: a full second copy runs the new version; switching traffic, and switching it back, takes about 1 minute. Canary: 5% of traffic goes to the new version first; rolling back means sending that 5% back, about 1 minute.',
  init: ()=>({how:'all', bad:false}),
  controls: S=> labSeg('how','Strategy',[['all','All at once'],['rolling','Rolling'],['bluegreen','Blue-green'],['canary','Canary (5% first)']],S.how)
    + labSeg('bad','This release',[[false,'Works'],[true,'Has a bug']],S.bad),
  model(S){
    const share = {all:1, rolling:.5, bluegreen:1, canary:.05}[S.how];
    const back = {all:10, rolling:10, bluegreen:1, canary:1}[S.how];
    const down = S.how==='all' ? 2 : 0;
    const hit = S.bad ? Math.round(10000*share*(5 + back)) : 0;
    const extra = {all:0, rolling:.25, bluegreen:1, canary:.05}[S.how];
    return {share, back, down, hit, extra};
  },
  view(S, M){
    return labBars([['Downtime during the deploy', M.down, 10, M.down ? 'bad' : 'good', M.down ? labMin(M.down) : 'none'], ['Requests that failed because of the bug', M.hit, 150000, M.hit > 5000 ? 'bad' : 'good', labBig(M.hit)], ['Traffic on the bad version when noticed', S.bad ? M.share : 0, 1, S.bad && M.share > .1 ? 'bad' : 'good', S.bad ? labPct(M.share*100) : '-'], ['Extra capacity needed during the deploy', M.extra, 1, 'ref', labPct(M.extra*100)]], 'This deployment')
      + labNote(this.note);
  },
  nums: (S, M)=>[['Downtime', M.down ? labMin(M.down) : 'none', M.down ? 'bad' : 'good'], ['Failed requests', labBig(M.hit), M.hit > 5000 ? 'bad' : 'good'], ['Roll back in', labMin(M.back)], ['Extra capacity', labPct(M.extra*100)]],
  say(S, M){
    if(S.how==='all') return S.bad ? `Everyone got the bug at once, after 2 minutes of downtime, and rolling back took another redeploy: **${labBig(M.hit)}** failed requests.` : 'It worked, but every server restarted together: 2 minutes of downtime for every deploy.';
    if(!S.bad) return S.how==='bluegreen' ? 'No downtime, and the old version is still running for an instant switch back. The price is a full second copy during the deploy.' : 'No downtime and little extra capacity.';
    if(S.how==='canary') return `Only 5% of traffic saw the bug before it was caught and sent back: **${labBig(M.hit)}** failed requests. Canaries turn bad releases into small incidents.`;
    return `${S.how==='bluegreen' ? 'Switching back was instant, but every user was on the new version' : 'Half the servers had the bug by the time anyone noticed'}: **${labBig(M.hit)}** failed requests.`;
  },
  goals: [
    {text:'Deploy a working release **all at once** and see the downtime.', test:(S,M)=> S.how==='all' && !S.bad, win:'Restarting everything together means nobody is serving for a moment.'},
    {text:'Ship a **buggy** release with fewer than **5,000** failed requests.', test:(S,M)=> S.bad && M.hit < 5000, win:'Canary: expose few users, watch, then widen.'},
    {text:'Deploy with zero downtime, an instant switch back, and accept the price.', test:(S,M)=> S.how==='bluegreen', win:'Blue-green: two full copies for a moment, one switch to undo.'},
  ],
},

/* ---------- Containers ---------- */
pack: {
  intro: 'A company runs many small services. Choose whether each gets its own virtual machine or they are packed as containers onto shared machines, and see machines, waste and start-up time.',
  note: 'Model, stated assumptions: each service needs 0.5 vCPU and 1 GB of memory. A virtual machine per service uses the smallest VM that fits, 2 vCPU and 4 GB (taken as typical), so most of it is idle; a new VM boots in about 60 seconds. Containers share an 8 vCPU, 32 GB machine, packed to 80% of its CPU to leave headroom; a container starts in about 2 seconds because there is no operating system to boot. Each container image includes the app and its libraries, so it runs the same on a laptop and in production.',
  init: ()=>({how:'vm', apps:50}),
  controls: S=> labSeg('how','Run each service',[['vm','On its own VM'],['ctr','As containers on shared machines']],S.how)
    + labSeg('apps','Services',[[10,'10'],[50,'50'],[200,'200']],S.apps),
  model(S){
    if(S.how==='vm') return {machines:S.apps, vcpu:S.apps*2, util:.5/2, start:60};
    const machines = Math.ceil(S.apps*.5/(8*.8));
    return {machines, vcpu:machines*8, util:S.apps*.5/(machines*8), start:2};
  },
  view(S, M){
    const show = Math.min(M.machines, 24);
    return labTiles(Array.from({length:show}, (_, i)=>[S.how==='vm' ? `VM ${i+1}` : `Machine ${i+1}`, S.how==='vm' ? '1 service' : `${Math.min(12, S.apps - i*12)} containers`, M.util, M.util < .4 ? 'hot' : 'good']), Math.min(show, 8))
      + (M.machines > show ? `<p class="lx-note">…and ${M.machines - show} more</p>` : '')
      + labBars([['Machines to run', M.machines, 200, 'ref', labBig(M.machines)], ['vCPUs paid for', M.vcpu, 400, 'ref', labBig(M.vcpu)], ['CPU actually used', M.util, 1, M.util < .4 ? 'bad' : 'good', labPct(M.util*100)], ['Start a new copy', M.start, 60, M.start > 10 ? 'bad' : 'good', M.start + ' s']], `${S.apps} services`)
      + labNote(this.note);
  },
  nums: (S, M)=>[['Machines', labBig(M.machines)], ['vCPUs paid', labBig(M.vcpu)], ['Used', labPct(M.util*100), M.util < .4 ? 'bad' : 'good'], ['Start-up', M.start + ' s', M.start > 10 ? 'bad' : 'good']],
  say(S, M){
    if(S.how==='vm') return `One VM per service: **${labBig(M.machines)}** machines, each three-quarters idle, and a minute to start another copy.`;
    return `Containers share machines, so ${S.apps} services fit on **${M.machines}**, ${labPct(M.util*100)} busy, and a new copy starts in seconds. Something now has to decide where each container runs and restart it when it dies: an orchestrator.`;
  },
  goals: [
    {text:'Run **200** services and count the VMs.', test:(S,M)=> S.apps===200 && S.how==='vm', win:'Isolation by VM is simple and wasteful.'},
    {text:'Run **200** services on fewer than **20** machines.', test:(S,M)=> S.apps===200 && M.machines < 20, win:'Packing containers uses the machines you pay for.'},
  ],
},

/* ---------- Kubernetes ---------- */
kube: {
  intro: 'A service needs 2 pods\' worth of capacity. Choose the replicas, how pods are spread across nodes and whether pods have a readiness probe, then break something.',
  note: 'Model with Kubernetes defaults stated: a node that stops responding is marked NotReady after about 40 seconds, and its pods are evicted and rescheduled after the default 5-minute toleration, so its pods\' capacity is missing for about 5.7 minutes. A topology spread constraint puts replicas on different nodes; without it, in this example, all land on one node. In a rolling update each new pod takes 20 seconds to start; without a readiness probe, traffic is sent to it immediately and fails until it is ready (taken as 3 replacements × 20 s of a third of traffic).',
  init: ()=>({rep:1, spread:false, probe:false, ev:'none'}),
  controls: S=> labSeg('rep','Replicas',[[1,'1'],[3,'3']],S.rep)
    + labSeg('spread','Placement',[[false,'Wherever (all on one node)'],[true,'Spread across nodes']],S.spread)
    + labSeg('probe','Readiness probe',[[false,'None'],[true,'GET /ready']],S.probe)
    + labSeg('ev','Event',[['none','Normal'],['node','A node dies'],['update','Rolling update']],S.ev),
  model(S){
    let left = S.rep, gap = 0, failed = 0;
    if(S.ev==='node'){ left = S.spread ? S.rep - 1 : 0; gap = 5.7; }
    const served = S.ev==='node' ? Math.min(1, left/2) : Math.min(1, S.rep/2);
    if(S.ev==='update' && !S.probe) failed = 20;         /* 3 replacements × 20 s × a third of traffic: 20 s' worth */
    return {left, served, gap, failed};
  },
  view(S, M){
    const nodes = [0, 1, 2].map(i=>{ const pods = S.spread ? (i < S.rep ? 1 : 0) : (i===0 ? S.rep : 0); const dead = S.ev==='node' && i===0; return [`Node ${i+1}`, dead ? 'NotReady' : `${pods} pod${pods===1 ? '' : 's'}`, dead ? 0 : pods/3, dead ? 'hot' : 'good']; });
    return labTiles(nodes, 3)
      + labBars([['Capacity serving', M.served, 1, M.served < 1 ? 'bad' : 'good', labPct(M.served*100)], ['Until replaced pods serve', S.ev==='node' && M.served < 1 ? M.gap : 0, 6, 'bad', S.ev==='node' && M.served < 1 ? labMin(M.gap) : '-'], ['Failed traffic during the update', M.failed, 30, M.failed ? 'bad' : 'good', M.failed ? `${M.failed} s' worth` : 'none']], 'What users get')
      + labNote(this.note);
  },
  nums: (S, M)=>[['Serving', labPct(M.served*100), M.served < 1 ? 'bad' : 'good'], ['Pods left', String(M.left)], ['Update errors', M.failed ? 'yes' : 'none', M.failed ? 'bad' : 'good']],
  say(S, M){
    if(S.ev==='node' && M.served < 1) return `${S.rep===1 ? 'One replica' : 'All replicas on one node'}: the node died and took ${M.left ? 'too much' : 'everything'} with it. Kubernetes will reschedule, but only after about ${labMin(M.gap)} with the defaults.`;
    if(S.ev==='update' && M.failed) return 'Without a readiness probe, Kubernetes sends traffic to each new pod the moment it starts, before the app is ready: errors at every step of the rollout.';
    if(S.rep < 2) return 'One replica can\'t even carry the load (it needs two), and any restart is an outage.';
    return 'Kubernetes keeps the declared number of replicas running, spread so that no single node holds them all, and sends traffic only to pods that report ready.';
  },
  goals: [
    {text:'Kill a node and keep serving **100%**.', test:(S,M)=> S.ev==='node' && M.served===1, win:'Enough replicas, spread across nodes.'},
    {text:'Run a rolling update with **no** failed traffic.', test:(S,M)=> S.ev==='update' && !M.failed && M.served===1, win:'Readiness probes gate traffic until each pod can serve.'},
  ],
},

/* ---------- Serverless ---------- */
fn: {
  intro: 'An API handler takes 100 ms with 512 MB of memory. Choose the monthly traffic and whether it runs as functions (pay per request) or on always-on containers, and compare cost and cold starts.',
  note: 'Prices: AWS us-east-1 list prices, checked 2026-12-08, before free tiers. Lambda (x86): $0.20 per million requests + $0.0000166667 per GB-second. Fargate (Linux x86): $0.04048 per vCPU-hour + $0.004445 per GB-hour. Containers: two always-on tasks of 0.5 vCPU and 1 GB each (two for availability), each handling up to about 100 requests a second, added as traffic needs. A month is 730 hours. Cold starts, stated as a typical assumption: a function instance idle for about 10 minutes is recycled, so at low traffic most requests start cold (taken as 300 ms extra); provisioned concurrency keeps instances warm at extra cost, not modelled here.',
  init: ()=>({how:'fn', n:1e6}),
  controls: S=> labSeg('how','Run it as',[['fn','Functions (Lambda)'],['ctr','Always-on containers (Fargate)']],S.how)
    + labSeg('n','Requests a month',[[1e5,'100,000'],[1e6,'1 million'],[1e8,'100 million'],[1e9,'1 billion']],S.n),
  model(S){
    const fnCost = S.n/1e6*.2 + S.n*.1*.5*.0000166667;
    const rps = S.n/(730*3600), tasks = Math.max(2, Math.ceil(rps/100));
    const ctrCost = tasks*730*(.5*.04048 + 1*.004445);
    const cold = S.how==='fn' ? (S.n <= 1e5 ? .8 : S.n <= 1e6 ? .2 : S.n <= 1e8 ? .005 : .001) : 0;
    return {fnCost, ctrCost, cost: S.how==='fn' ? fnCost : ctrCost, tasks, rps, cold};
  },
  view(S, M){
    const mx = Math.max(M.fnCost, M.ctrCost);
    return labBars([['Functions', M.fnCost, mx, S.how==='fn' ? 'good' : 'mute', '$' + labBig(Math.round(M.fnCost*100)/100) + ' a month'], ['Always-on containers', M.ctrCost, mx, S.how==='ctr' ? 'good' : 'mute', '$' + labBig(Math.round(M.ctrCost*100)/100) + ` a month (${M.tasks} tasks)`]], `${labBig(S.n)} requests a month (${M.rps < 1 ? M.rps.toFixed(2) : labBig(M.rps)} a second on average)`)
      + labBars([['Requests that start cold', M.cold, 1, M.cold > .05 ? 'bad' : 'good', labPct(M.cold*100)]], 'Latency')
      + labNote(this.note);
  },
  nums: (S, M)=>[['Monthly cost', '$' + labBig(Math.round(M.cost*100)/100)], ['Cheaper option', M.fnCost < M.ctrCost ? 'functions' : 'containers', 'good'], ['Cold starts', labPct(M.cold*100), M.cold > .05 ? 'bad' : 'good']],
  say(S, M){
    if(M.fnCost < M.ctrCost && S.how==='ctr') return `At this traffic the containers sit mostly idle: $${labBig(Math.round(M.ctrCost))} a month against $${labBig(Math.round(M.fnCost*100)/100)} for functions that cost nothing when unused.`;
    if(M.fnCost > M.ctrCost && S.how==='fn') return `At a steady ${labBig(M.rps)} requests a second, paying per request costs more than keeping containers busy: $${labBig(Math.round(M.fnCost))} against $${labBig(Math.round(M.ctrCost))} a month.`;
    if(S.how==='fn' && M.cold > .05) return `Cheap, but at low traffic instances are recycled between requests, so about ${labPct(M.cold*100)} of requests pay a cold start.`;
    return `The cheaper choice at this traffic. The crossover between pay-per-request and always-on is a matter of steady volume.`;
  },
  goals: [
    {text:'Find a traffic level where functions cost **less** than containers.', test:(S,M)=> M.fnCost < M.ctrCost, win:'Low or spiky traffic: pay only for what runs.'},
    {text:'Find a traffic level where containers cost **less** than functions.', test:(S,M)=> M.ctrCost < M.fnCost, win:'Steady high traffic: always-on capacity is cheaper per request.'},
    {text:'See how many requests start cold at **100,000** a month on functions.', test:(S,M)=> S.n===1e5 && S.how==='fn', win:'Rare traffic means cold instances.'},
  ],
},

/* ---------- Cost ---------- */
bill: {
  intro: 'A team\'s monthly cloud bill is 100 units. Apply the usual cost fixes one by one and see which matter.',
  note: 'Model of an example bill, stated as an assumption: compute 55, managed database 20, data transfer out 15, storage 10 (total 100). Rightsizing: servers average 15% CPU, so moving to instances half the size halves compute. A 1-year compute savings plan, taken as 30% off committed compute (AWS advertises up to 72% for the longest terms). Spot capacity for the batch jobs, which are a third of compute, taken as 70% off that part. Serving static files through a CDN, taken as halving data transfer out. Storage lifecycle rules move old objects to an infrequent-access class, taken as 40% off storage.',
  init: ()=>({right:false, plan:false, spot:false, cdn:false, life:false}),
  controls: S=> labSeg('right','Rightsize servers',[[false,'No'],[true,'Yes']],S.right) + labSeg('plan','Savings plan',[[false,'No'],[true,'1-year']],S.plan) + labSeg('spot','Batch on spot',[[false,'No'],[true,'Yes']],S.spot) + labSeg('cdn','CDN for static files',[[false,'No'],[true,'Yes']],S.cdn) + labSeg('life','Storage lifecycle',[[false,'No'],[true,'Yes']],S.life),
  model(S){
    let compute = 55;
    if(S.right) compute *= .5;
    const batch = compute/3, steady = compute - batch;
    const c = steady*(S.plan ? .7 : 1) + batch*(S.spot ? .3 : S.plan ? .7 : 1);
    const db = 20, xfer = 15*(S.cdn ? .5 : 1), store = 10*(S.life ? .6 : 1);
    return {c, db, xfer, store, total: c + db + xfer + store};
  },
  view(S, M){
    return labBars([['Compute', M.c, 55, 'wf-dc', M.c.toFixed(1)], ['Database', M.db, 55, 'wf-disk', M.db.toFixed(1)], ['Data transfer out', M.xfer, 55, 'wf-net', M.xfer.toFixed(1)], ['Storage', M.store, 55, 'wf-mem', M.store.toFixed(1)], ['Total', M.total, 100, M.total < 60 ? 'good' : 'ref', M.total.toFixed(1) + ' of 100']], 'Monthly bill, in units')
      + labNote(this.note);
  },
  nums: (S, M)=>[['Bill', M.total.toFixed(1) + ' units', M.total < 60 ? 'good' : ''], ['Saved', (100 - M.total).toFixed(1) + ' units', 'good']],
  say(S, M){
    if(!S.right && (S.plan || S.spot)) return 'Discounts on oversized servers lock in the waste. Rightsize first, then commit to what is left.';
    if(M.total < 60) return `From 100 to **${M.total.toFixed(1)}**: most of it from compute, where most of the bill was.`;
    return `Bill: **${M.total.toFixed(1)}** units. Start where the money is: compute is over half of it.`;
  },
  goals: [
    {text:'Cut the bill below **60** units.', test:(S,M)=> M.total < 60, win:'Rightsizing plus commitments on what remains does most of the work.'},
    {text:'Pull **every** lever and see what none of them touched.', test:(S,M)=> S.right && S.plan && S.spot && S.cdn && S.life, win:'Every lever pulled, and the database is still 20: it needs its own review (instance size, reserved instances, read replicas you no longer need).'},
  ],
},
});
