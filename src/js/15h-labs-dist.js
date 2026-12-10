/* 15h-labs-dist.js: labs for the distributed-systems concepts. Each model is written out in its `note`;
   the numbers are stated, typical assumptions (never random), so a learner can check every figure by hand. */
import { LABS, labMs, labSeg } from './15-labs.js';
import { labBars, labBig, labMsF, labSheet, labTiles } from './15a-labs-web.js';
import { labNote, labPct } from './15f-labs-found.js';

Object.assign(LABS, {
/* ---------- Consistency models: what a read is allowed to return ---------- */
consist: {
  intro: 'One leader takes writes and copies them to two followers. Asha changes her display name, then reloads. Choose where reads go and how writes are copied, and see which promises hold and what they cost.',
  note: 'Model: three copies, one leader and two followers. Asynchronous copying reaches the followers after the chosen lag. "Any copy" picks one of the three at random. "Sticky" pins each user to one copy (a follower two times in three). "Read your writes" sends the copy position of the user\'s last write with each read; a copy that has not reached it passes the read to the leader. Assumption, stated: 1 read in 20 comes within the shown gap after the same user\'s own write. Synchronous copying makes the leader wait for both followers before confirming (the slower round trip). A commit on the leader takes 3 ms.',
  init: ()=>({read:'any', lag:100, gap:10, where:'zone'}),
  controls: S=> labSeg('read','Where reads go',[['any','Any copy'],['leader','Always the leader'],['sticky','Same copy for each user'],['session','Read your writes (session)'],['sync','Any copy, synchronous copying']],S.read)
    + labSeg('lag','Copying lag',[[10,'10 ms'],[100,'100 ms'],[1000,'1 s (a busy follower)']],S.lag)
    + labSeg('gap','Asha reloads after',[[10,'10 ms'],[100,'100 ms'],[2000,'2 s']],S.gap)
    + labSeg('where','Where the copies are',[['zone','One zone (0.5 ms apart)'],['zones','Three zones (1.5 ms)'],['regions','Three regions (70 ms)']],S.where),
  model(S){
    const rtt = {zone:.5, zones:1.5, regions:70}[S.where], behind = S.read!=='sync' && S.gap < S.lag;
    const stale = !behind ? 0 : S.read==='any' || S.read==='sticky' ? 2/3 : 0;
    const back = S.read==='any' && S.read!=='sync' && S.lag > 0;          /* a refresh can land on a copy further behind */
    const leader = S.read==='leader' ? 1 : S.read==='session' ? 1/3 + 2/3*(S.gap < S.lag ? 1/20 : 0) : 1/3;
    const write = 3 + (S.read==='sync' ? rtt : 0);
    return {stale, back, leader, write, rtt, ryw: stale===0, behind};
  },
  view(S, M){
    const copies = [['Leader', 'always up to date', 1, 'good'], ['Follower 1', M.behind ? `${labMs(S.lag)} behind` : 'caught up', M.behind ? .4 : 1, M.behind ? 'hot' : 'good'], ['Follower 2', M.behind ? `${labMs(S.lag)} behind` : 'caught up', M.behind ? .4 : 1, M.behind ? 'hot' : 'good']];
    return labTiles(copies.map(([t, sub, f, c])=>[t, sub, f, c]), 3)
      + labBars([['Asha sees her old name', M.stale, 1, M.stale ? 'bad' : 'good', labPct(M.stale*100), 'chance on this reload'], ['Reads handled by the leader', M.leader, 1, M.leader > .6 ? 'bad' : 'ref', labPct(M.leader*100)], ['Time to confirm a write', M.write, 80, M.write > 20 ? 'bad' : 'good', labMsF(M.write)]], 'What this choice promises and costs')
      + labNote(this.note);
  },
  nums: (S, M)=>[['Read your own writes', M.ryw ? 'always' : 'not always', M.ryw ? 'good' : 'bad'], ['Refresh can go back in time', M.back ? 'yes' : 'no', M.back ? 'bad' : 'good'], ['Leader read share', labPct(M.leader*100), M.leader > .6 ? 'bad' : ''], ['Write confirmed in', labMsF(M.write)]],
  say(S, M){
    if(S.read==='leader') return 'Every read goes to the leader: always fresh, but the followers sit idle for reads and the leader carries **all** of them. Reads stop scaling.';
    if(S.read==='sync') return `Followers confirm every write before Asha gets her answer, so any copy is fresh. The price is ${labMsF(M.write)} per write${S.where==='regions' ? ', mostly the trip to another region' : ''}, and a write stalls if a follower is unreachable.`;
    if(M.stale) return `Asha reloads ${labMs(S.gap)} after her change, but a follower is ${labMs(S.lag)} behind. **${labPct(M.stale*100)}** of the time she sees her old name and thinks the save failed.`;
    if(S.read==='session') return `Each read carries the position of Asha's last write. Copies that have not reached it hand the read to the leader, so she always sees her change, and the leader only takes **${labPct(M.leader*100)}** of reads.`;
    return 'The followers have caught up before Asha reloads, so every copy shows her change. With a longer lag or a quicker reload, it would not.';
  },
  goals: [
    {text:'Make Asha see her **old** name after saving.', test:(S,M)=> M.stale > 0, win:'Asynchronous copies trail the leader. Reading one too soon shows the past.'},
    {text:'Guarantee she sees her own change with the leader taking under **50%** of reads, at a **1 s** lag.', test:(S,M)=> S.lag===1000 && M.ryw && M.leader < .5, win:'Read-your-writes only needs the leader when the user\'s own write has not reached the copy yet.'},
    {text:'Make every copy fresh, and see what it costs to confirm a write across **regions**.', test:(S,M)=> S.read==='sync' && S.where==='regions', win:'Strong consistency across regions costs a long round trip on every write.'},
  ],
},

/* ---------- Raft: a majority decides ---------- */
raft: {
  intro: 'A Raft cluster keeps one log on several servers. A leader is elected by a majority and a write is committed once a majority has stored it. Change the cluster size, break servers or the network, and see when it can still elect and commit.',
  note: 'Model: Raft as described by Ongaro and Ousterhout (2014). A majority is ⌊n/2⌋ + 1 servers. A leader needs votes from a majority; a write is committed when a majority (the leader included) has it on disk. Followers that hear nothing for 150 to 300 ms (randomised) start an election, which takes about one more round trip. Commit time = 1 ms to write the log + the round trip to the slowest follower needed to make a majority. Round trips: 0.5 ms within a zone, 1.5 ms between zones, 60 ms between regions; servers are spread evenly over the zones or regions.',
  init: ()=>({n:5, down:0, part:'none', where:'zones'}),
  controls: S=> labSeg('n','Servers',[[3,'3'],[4,'4'],[5,'5'],[7,'7']],S.n)
    + labSeg('down','Crashed servers',[[0,'0'],[1,'1'],[2,'2'],[3,'3']],S.down)
    + labSeg('part','Network',[['none','Healthy'],['leader','The leader is cut off alone'],['split','Split in two, leader on the smaller side']],S.part)
    + labSeg('where','Spread over',[['zone','One zone'],['zones','Three zones'],['regions','Three regions']],S.where),
  model(S){
    const n = S.n, maj = Math.floor(n/2) + 1, tol = n - maj, alive = Math.max(0, n - S.down);
    /* the sides of the network: the old leader's side and the rest (crashed servers count on the rest's side) */
    let leaderSide = alive, otherSide = 0;
    if(S.part==='leader'){ leaderSide = 1; otherSide = alive - 1; }
    if(S.part==='split'){ leaderSide = Math.min(alive, n - maj); otherSide = alive - leaderSide; }
    const oldCommits = leaderSide >= maj, newLeader = !oldCommits && otherSide >= maj;
    const can = oldCommits || newLeader;
    /* commit round trip: sort followers' round trips, take the (maj-1)th */
    const per = {zone:[.5,.5,.5], zones:[.5,1.5,1.5], regions:[.5,60,60]}[S.where];
    const rtts = []; for(let i = 1; i < n; i++) rtts.push(per[i % 3]);
    rtts.sort((a,b)=>a-b);
    const commit = 1 + (rtts[maj - 2] ?? 0);
    const election = newLeader ? 300 + per[1] : 0;              /* worst case: the longest timeout, then one round of votes */
    return {maj, tol, alive, leaderSide, otherSide, oldCommits, newLeader, can, commit, election};
  },
  view(S, M){
    const tiles = Array.from({length:S.n}, (_, i)=>{
      const dead = i >= S.n - S.down, lead = i===0;
      const side = S.part==='none' ? '' : (i < M.leaderSide && !dead) || (lead && !dead) ? 'side A' : 'side B';
      const role = dead ? 'crashed' : lead ? (M.oldCommits ? 'leader' : 'old leader: cannot commit') : (M.newLeader && i===S.n - S.down - 1 ? 'new leader' : 'follower');
      return [`S${i+1}`, role + (side ? ' · ' + side : ''), dead ? 0 : 1, dead ? 'hot' : lead && !M.oldCommits ? 'hot' : 'good'];
    });
    return labTiles(tiles, Math.min(S.n, 7))
      + labSheet([['Majority of ' + S.n, `⌊${S.n}/2⌋ + 1`, String(M.maj)], ['Failures it survives', `${S.n} − ${M.maj}`, String(M.tol)], ['Servers that can talk to a majority', M.oldCommits ? 'old leader\'s side' : 'the other side', String(M.oldCommits ? M.leaderSide : M.otherSide), M.can ? '' : 'bad']], 'Counting votes')
      + labNote(this.note);
  },
  nums: (S, M)=>[['Can accept writes', M.can ? 'yes' : 'no: no majority', M.can ? 'good' : 'bad'], ['Survives', `${M.tol} failure${M.tol===1?'':'s'}`], ['Commit time', M.can ? labMsF(M.commit) : '-'], ['Election pause', M.newLeader ? `up to ${labMs(M.election)}` : 'none']],
  say(S, M){
    if(!M.can) return `Only ${Math.max(M.leaderSide, M.otherSide)} of ${S.n} servers can reach each other, short of the **${M.maj}** a majority needs. Raft refuses writes rather than risk two leaders: it chooses consistency over availability.`;
    if(S.part!=='none' && M.newLeader) return `The side with **${M.otherSide}** servers has a majority and elects a new leader within about ${labMs(M.election)}. The old leader can still talk, but cannot get a majority to store anything, so it commits nothing: no split brain.`;
    if(S.n % 2 === 0) return `${S.n} servers need ${M.maj} for a majority, so they survive only ${M.tol} failure${M.tol===1?'':'s'}, the same as ${S.n-1}. Even sizes add cost, not safety.`;
    return `A write commits once ${M.maj} of ${S.n} servers have it: ${labMsF(M.commit)}. Up to ${M.tol} can fail without stopping the cluster.`;
  },
  goals: [
    {text:'With **5** servers, crash **2** and keep accepting writes.', test:(S,M)=> S.n===5 && S.down===2 && M.can, win:'Five servers need three for a majority, so two can fail.'},
    {text:'Find a cluster size that survives no more failures than the size below it.', test:(S,M)=> S.n===4, win:'Four needs three to agree, so it survives one failure, like three. Use odd sizes.'},
    {text:'Cut the old leader off on the **smaller** side and see that only the larger side commits.', test:(S,M)=> S.part==='split' && M.newLeader && !M.oldCommits, win:'Two leaders may exist briefly, but only one can reach a majority, so only one can commit.'},
    {text:'Spread the servers over **three regions** and see the cost of every commit.', test:(S,M)=> S.where==='regions' && M.can && M.commit > 50, win:'A majority across regions means a cross-region round trip on every write.'},
  ],
},

/* ---------- Service discovery: finding a healthy instance ---------- */
discovery: {
  intro: 'Ten instances of the orders service serve 2,000 requests a second. One crashes. Choose how callers find instances, and see for how long they keep calling the dead one, and how many requests fail.',
  note: 'Model: 2,000 requests a second spread evenly over 10 instances, so 200 a second go to the one that crashes. A static list is fixed until someone edits it (assumed 10 minutes). DNS with health checks removes the instance after 3 missed checks, then callers keep their cached answer for on average half the TTL. A registry (Consul, etcd, Eureka) drops it after 3 missed heartbeats and pushes the change to watchers in about 1 s. A service mesh sidecar ejects an instance after 5 failed requests in a row. A retry on another instance turns a failure into a slower success.',
  init: ()=>({how:'dns', ttl:60, hb:10, retry:false}),
  controls: S=> labSeg('how','How callers find instances',[['static','A static list in config'],['dns','DNS with health checks'],['registry','A registry with watches'],['mesh','A service mesh sidecar']],S.how)
    + (S.how==='dns' ? labSeg('ttl','DNS TTL',[[5,'5 s'],[60,'60 s'],[300,'5 min']],S.ttl) : '')
    + (S.how==='dns' || S.how==='registry' ? labSeg('hb','Health check or heartbeat every',[[1,'1 s'],[10,'10 s']],S.hb) : '')
    + labSeg('retry','Retry a failed call on another instance',[[false,'No'],[true,'Yes']],S.retry),
  model(S){
    const perInst = 2000/10;
    let detect = 0, spread = 0;
    if(S.how==='static'){ detect = 600; }
    if(S.how==='dns'){ detect = 3*S.hb; spread = S.ttl/2; }
    if(S.how==='registry'){ detect = 3*S.hb; spread = 1; }
    if(S.how==='mesh'){ detect = 5/perInst; }
    const window = detect + spread;
    const hits = perInst*window, failed = S.retry ? 0 : hits;
    return {detect, spread, window, hits, failed};
  },
  view(S, M){
    return labBars([['Noticing the crash', M.detect, Math.max(M.window, 1), 'wf-dc', labMsF(M.detect*1000)], ['Telling every caller', M.spread, Math.max(M.window, 1), 'wf-net', labMsF(M.spread*1000)]], 'How long callers keep using the dead instance')
      + labBars([['Calls sent to the dead instance', M.hits, Math.max(M.hits, 1), 'ref', labBig(M.hits)], ['Calls that fail for users', M.failed, Math.max(M.hits, 1), M.failed ? 'bad' : 'good', labBig(M.failed), S.retry ? 'each retried on a healthy instance' : '']], 'Per crash')
      + labNote(this.note);
  },
  nums: (S, M)=>[['Stale for', labMsF(M.window*1000), M.window > 10 ? 'bad' : M.window < 1 ? 'good' : ''], ['Failed calls per crash', labBig(M.failed), M.failed ? 'bad' : 'good'], ['Extra calls (retries)', S.retry ? labBig(M.hits) : '0'], ['Instances', '10']],
  say(S, M){
    if(S.how==='static') return 'A list in config only changes when someone edits and redeploys it. Until then, a tenth of all calls go to a dead instance.';
    if(S.how==='dns' && S.ttl >= 60) return `Health checks notice in ${labMs(M.detect*1000)}, but callers keep the old DNS answer for about ${labMs(M.spread*1000)} more. Low TTLs help, though many clients and libraries cache DNS longer than asked.`;
    if(S.how==='mesh') return `The sidecar sees five failures in a row and ejects the instance within **${labMsF(M.window*1000)}**, without waiting for any central system.`;
    if(M.failed===0) return `Calls still reach the dead instance for ${labMsF(M.window*1000)}, but each failure is retried on a healthy one. Users see a slightly slower request, not an error. Retries need idempotent calls and a limit.`;
    return `The dead instance is avoided after ${labMsF(M.window*1000)}; about ${labBig(M.failed)} calls fail meanwhile.`;
  },
  goals: [
    {text:'With a **static list**, see how long a dead instance keeps getting traffic.', test:(S,M)=> S.how==='static', win:'Hard-coded addresses cannot keep up with instances that come and go.'},
    {text:'Make **no** call fail for users when an instance crashes.', test:(S,M)=> M.failed===0, win:'Retrying on another instance hides the crash, if the call is safe to repeat.'},
    {text:'Without retries, stop using the dead instance within **1 second**.', test:(S,M)=> !S.retry && M.window < 1, win:'Ejecting on observed failures is faster than any central health check.'},
  ],
},
});
