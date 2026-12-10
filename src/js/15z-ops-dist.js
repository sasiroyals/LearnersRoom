/* 15z-ops-dist.js: Operate it scenarios for the Distributed systems chapters (CAP, consistency models, locks and
   leases, two-phase commit, Raft, sagas, service discovery). Each runs on the chapter's own lab through 15y-oplab.js;
   goals read the lab's state and model. */
import { OPLAB, opN0 as n0, opMs as ms } from './15y-oplab.js';

/* ---------- CAP ---------- */
OPLAB.cap = {
  lab: 'cap', scene: 'The transatlantic link fails during a festival ticket sale',
  start(S){ S.mode = 'cp'; },
  beats: {
    problem: {h: 'London and New York disagree', body: [
      'Festival tickets are sold from two data centres, **London** and **New York**, that copy every sale to each other. During the sale the link between them drops for twenty minutes.',
      'The business must decide, before it happens again: refuse sales in one city (stay consistent), or keep selling in both (stay available) and fix the count afterwards. Try both.']},
    observe: {h: 'Cut the link in CP', body: ['The system is **CP**. Press **Cut the link**, then try to **sell one in New York**.'],
      goalText: 'In CP, cut the link and see New York refuse a request.',
      goal: S=> S.mode==='cp' && S.part && S.refused > 0, won: 'New York cannot confirm with London, so it refuses rather than risk a wrong count.'},
    experiment: {h: 'Now stay available', body: ['Switch to **AP**. Sell one in **London**, then **read in New York**.'],
      goalText: 'In AP during the cut, read an out-of-date count in New York.',
      goal: S=> S.mode==='ap' && S.part && S.stale > 0, won: 'New York answers, but with a count that misses London\'s sale.'},
    concept: {h: 'CAP: during a partition, pick one', body: ['When the network splits, a replicated system either refuses some requests (consistent) or answers them with possibly stale data (available). Without a partition you can have both; the cost then is latency.'],
      list: ['CP: correct or nothing (bank balances, seat inventory with no overbooking).', 'AP: always answers, repairs later (likes, carts, view counts).', 'PACELC: even without partitions, consistency costs latency (waiting for the other side).', 'Most systems choose per operation, not per database.']},
    why: {h: 'Why AP needs a repair plan', body: ['If both cities keep selling while cut off, both may sell the same last ticket. When the link returns, the copies conflict, and the system needs a rule: merge, last write wins, or apologise to someone.'],
      live: S=> `<p>Now: <b>${S.mode.toUpperCase()}</b>, link <b>${S.part ? 'cut' : 'up'}</b>. London shows <b>${S.a}</b>, New York <b>${S.b}</b>; ${S.stale} stale read${S.stale===1 ? '' : 's'}, ${S.refused} refused.</p>`},
    challenge: {h: 'Sell in both, then repair', body: ['Stay in **AP**: sell in **New York** too while the link is cut, then **repair the link** and see what must be reconciled.'],
      goalText: 'In AP, sell in both cities while cut, then repair and see the conflict.',
      goal: S=> S.mode==='ap' && S.conflict && !S.part, won: 'Both cities sold from the same count. AP kept sales flowing; the business must now decide who gets the ticket.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'During a partition, a CP system will?', o: ['Answer with stale data', 'Refuse some requests', 'Lose data'], a: 1},
      {q: 'Which suits AP best?', o: ['Account balances', 'Counting likes on a post', 'Selling the last seat'], a: 1},
      {q: 'Without any partition, what does strong consistency across regions still cost?', o: ['Nothing', 'Latency: waiting for the other copy', 'Storage'], a: 1}]},
    takeaway: {h: 'Takeaway', body: ['Decide per operation what happens during a partition: refuse (CP) where a wrong answer costs money, answer and reconcile (AP) where availability matters more.'],
      say: 'For ticket inventory I would be CP: a region that cannot reach the leader refuses to sell. For browsing and carts I would be AP and reconcile after the partition heals.'},
  },
  via: {observe: [['act', 'cut'], ['act', 'sellB']], experiment: [['seg', 'mode', 'ap'], ['act', 'sellA'], ['act', 'readB']], challenge: [['act', 'sellB'], ['act', 'heal']]},
};

/* ---------- Consistency models ---------- */
OPLAB['consistency-models'] = {
  lab: 'consist', scene: '"I changed my name and it changed back": profile support tickets',
  start(){},
  beats: {
    problem: {h: 'The name that comes back', body: [
      'Asha saves a new display name, the page reloads, and her **old name** shows. Reload again and the new one is there. Support gets these tickets every day.',
      'Profile reads go to any of three copies: one leader and two followers that copy it about **100 ms** later. Fixing it by sending every read to the leader would triple the leader\'s load. Find a cheaper promise that is enough.']},
    observe: {h: 'Read from the leader', body: ['Send **every read to the leader** and look at the promises and the leader\'s share of reads.'],
      goalText: 'Read everything from the leader: Asha always sees her change, and the leader takes every read.',
      goal: (S, M)=> S.read==='leader' && M.ryw && M.leader >= .99, won: 'Correct, but the followers now do nothing for reads.'},
    experiment: {h: 'Sticky reads, slow followers', body: ['Copying sometimes lags **1 s**. Pin each user to one copy (**sticky**) and look at both promises.'],
      goalText: 'At a 1 s lag with sticky reads: refresh never goes back in time, but read-your-writes still fails.',
      goal: (S, M)=> S.read==='sticky' && S.lag===1000 && !M.back && !M.ryw, won: 'Sticky stops time going backwards between refreshes; it does not make your own change visible sooner.'},
    concept: {h: 'Promises weaker than "always fresh"', body: ['Consistency models are promises about what a read may return. Weaker promises are cheaper and often enough for one user\'s experience.'],
      list: ['Eventual: copies agree some time later.', 'Monotonic reads: you never see older data than you already saw (sticky copies).', 'Read your writes: you always see your own changes (route by your last write position).', 'Strong (linearizable): every read sees the latest write; costs synchronous copying.']},
    why: {h: 'Why "read your writes" can be cheap', body: ['Only the writer needs the leader, and only until followers catch up. Remember the log position of the user\'s last write; any copy at least that far along can answer.'],
      live: (S, M)=> `<p>Now: reads go <b>${S.read}</b>, lag ${ms(S.lag)}: read-your-writes <b>${M.ryw ? 'holds' : 'fails'}</b>, going back in time <b>${M.back ? 'possible' : 'never'}</b>, leader takes <b>${Math.round(M.leader*100)}%</b> of reads, writes confirmed in ${ms(M.write)}.</p>`},
    challenge: {h: 'Fix the tickets cheaply', body: ['At a **1 s** lag, guarantee Asha always sees her own change, never goes back in time, and the leader handles under **half** the reads.'],
      goalText: '1 s lag: read-your-writes holds, no going back, leader under 50% of reads.',
      goal: (S, M)=> S.lag===1000 && M.ryw && !M.back && M.leader < .5, won: 'Session reads: each user carries the position of their last write; most reads still hit followers.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'A user saves and then sees the old value. Which promise is missing?', o: ['Read your writes', 'Durability', 'Partition tolerance'], a: 0},
      {q: 'What do sticky sessions to one replica give you?', o: ['Monotonic reads', 'Strong consistency', 'Faster writes'], a: 0},
      {q: 'What does synchronous copying across regions cost?', o: ['Nothing', 'Every write waits for a cross-region round trip', 'Reads become stale'], a: 1}]},
    takeaway: {h: 'Takeaway', body: ['Pick the weakest promise the experience needs: usually read-your-writes plus monotonic reads, not strong consistency everywhere.'],
      say: 'I give users read-your-writes by tracking their last write\'s log position (or reading from the leader for a short window after a write), and keep other reads on followers.'},
  },
  via: {observe: [['seg', 'read', 'leader']], experiment: [['seg', 'lag', 1000], ['seg', 'read', 'sticky']], challenge: [['seg', 'read', 'session']]},
};

/* ---------- Distributed locks ---------- */
OPLAB['distributed-locks'] = {
  lab: 'lease', scene: 'A garbage-collection pause sold the last seat twice',
  start(S){ S.what = 'ok'; },
  beats: {
    problem: {h: 'Seat F12', body: [
      'Two booking servers compete for the last seat on a flight. They take a lock with a **10 s lease** in a lock service before writing the sale. It has worked for months.',
      'Then server A froze for 20 s in a garbage-collection pause while holding the lock. Two passengers got seat F12. Find out how, and make it safe.']},
    observe: {h: 'Freeze A for 20 s', body: ['Make A **pause 20 s** while it holds the lock, with no fencing.'],
      goalText: 'Freeze A longer than its lease and sell F12 twice.',
      goal: (S, M)=> S.what==='pause20' && M.sold > 1, won: 'A\'s lease expired, B took the lock and sold, then A woke up still believing it held the lock.'},
    experiment: {h: 'Just make the lease longer?', body: ['Try a **30 s** lease, and this time let A **crash** instead of pausing.'],
      goalText: 'With a 30 s lease, crash A and see B wait over 25 s.',
      goal: (S, M)=> S.ttl===30 && S.what==='crash' && M.bWait > 25, won: 'A long lease only moves the problem: after a crash nobody can sell until it runs out.'},
    concept: {h: 'Leases and fencing tokens', body: ['A lease is a lock that expires, so a crashed holder cannot block forever. Because a paused holder may not know it expired, the resource itself must reject stale holders.'],
      list: ['Each lock grant carries a fencing token that always increases.', 'The database stores the highest token seen and refuses writes with a lower one.', 'Short leases recover fast after crashes; fencing keeps them safe after pauses.', 'Clocks and pauses mean a client can never be sure it still holds a lease.']},
    why: {h: 'Why the database must check', body: ['Only the database sees both writes in order. If B wrote with token 34, A\'s late write with token 33 is clearly stale and can be refused, whatever A believes.'],
      live: (S, M)=> `<p>Now: ${S.ttl} s lease, A <b>${{ok: 'works normally', pause8: 'pauses 8 s', pause20: 'pauses 20 s', crash: 'crashes'}[S.what]}</b>, fencing <b>${S.fence}</b>: sold <b>${M.sold}</b> time${M.sold===1 ? '' : 's'}, ${M.refused} stale write${M.refused===1 ? '' : 's'} refused, B waited ${M.bWait.toFixed(1)} s.</p>`},
    challenge: {h: 'Safe and quick', body: ['A may still pause **20 s**. Sell F12 **exactly once** and keep B\'s wait under **5 s**.'],
      goalText: 'A pauses 20 s: sold once, B waits under 5 s.',
      goal: (S, M)=> S.what==='pause20' && M.sold===1 && M.bWait < 5, won: 'A short lease for fast recovery, fencing tokens for safety.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'Why can a lease holder not trust that it still holds the lock?', o: ['Leases are random', 'It may have paused past the expiry without noticing', 'The lock service lies'], a: 1},
      {q: 'Who checks a fencing token?', o: ['The client', 'The resource being written (database or storage)', 'DNS'], a: 1},
      {q: 'What does a very long lease cost?', o: ['Nothing', 'Long waits after the holder crashes', 'More double sales'], a: 1}]},
    takeaway: {h: 'Takeaway', body: ['Use leases so crashes recover, and fencing tokens checked by the resource so pauses cannot cause double writes.'],
      say: 'I take a lease from etcd or ZooKeeper, pass its increasing revision as a fencing token on every write, and the database rejects writes with a token older than the last one it saw.'},
  },
  via: {observe: [['seg', 'what', 'pause20']], experiment: [['seg', 'ttl', 30], ['seg', 'what', 'crash']], challenge: [['seg', 'what', 'pause20'], ['seg', 'ttl', 5], ['seg', 'fence', 'on']]},
};

/* ---------- Two-phase commit ---------- */
OPLAB['distributed-transactions'] = {
  lab: 'twopc', scene: 'A coordinator crash froze customer accounts for five minutes',
  start(S){ S.recover = 300; },
  beats: {
    problem: {h: 'Locked accounts', body: [
      'A transfer updates three databases (accounts, ledger and fees) with **two-phase commit**. Last night the coordinator crashed right after all three voted "yes". For five minutes the affected accounts could not be read or changed.',
      'Find out why, and decide how to keep 2PC from freezing accounts, or whether to use it at all.']},
    observe: {h: 'Crash the coordinator', body: ['Make the **coordinator** die after everyone voted yes.'],
      goalText: 'Crash the coordinator after the votes and see locks held for minutes.',
      goal: (S, M)=> S.crash==='coord' && M.locks >= 300, won: 'Prepared participants may neither commit nor abort alone: they hold their locks until the coordinator returns.'},
    experiment: {h: 'A participant fails first', body: ['Now make a **participant** fail **before** it prepares.'],
      goalText: 'Make a participant fail before preparing and see a clean abort.',
      goal: (S, M)=> S.crash==='participant' && M.outcome==='aborted', won: 'Nobody had promised anything yet, so the coordinator aborts and locks are released at once.'},
    concept: {h: 'Two-phase commit', body: ['Phase one: every participant prepares (writes everything durably, holds locks) and votes. Phase two: the coordinator decides and tells all of them.'],
      list: ['All or nothing across databases.', 'Blocking: after voting yes, a participant must wait for the decision.', 'Every participant and the coordinator must be up: availability multiplies.', 'Costs extra round trips and disk writes per transaction.', 'Run the coordinator\'s decision log on a replicated store so it recovers in seconds.']},
    why: {h: 'Why more databases hurt', body: ['A transaction needs every participant up at the same time. Three at 99.9% give about 99.6%; five give about 99.4%.'],
      live: (S, M)=> `<p>Now: ${S.parts} databases, failure <b>${S.crash}</b>: outcome <b>${M.outcome}</b>, locks held <b>${ms(M.locks*1000)}</b>, availability <b>${(M.up*100).toFixed(1)}%</b>.</p>`},
    challenge: {h: 'Survive a coordinator crash', body: ['With the coordinator crashing after the votes, keep locks held for at most **1 minute**, and transfers at least **99.6%** available.'],
      goalText: 'Coordinator crash: locks at most 60 s, availability at least 99.6%.',
      goal: (S, M)=> S.crash==='coord' && M.locks <= 60 && M.up >= .996, won: 'A coordinator that recovers in seconds (a replicated decision log) and no more participants than needed.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'Why does 2PC block when the coordinator dies after the votes?', o: ['Participants are slow', 'Prepared participants promised to follow the decision and cannot guess it', 'The network is down'], a: 1},
      {q: 'What happens to availability as more databases join a 2PC?', o: ['It goes up', 'It goes down, because all must be up', 'No change'], a: 1},
      {q: 'A common alternative across services?', o: ['A saga with compensations', 'A bigger coordinator', 'Retries'], a: 0}]},
    takeaway: {h: 'Takeaway', body: ['Use 2PC only inside a system you control with few participants and a highly available coordinator; across services prefer sagas.'],
      say: 'Two-phase commit gives atomicity across databases but blocks on coordinator failure and multiplies availability, so between services I would use a saga, and keep 2PC for a few databases with a replicated coordinator.'},
  },
  via: {observe: [['seg', 'crash', 'coord']], experiment: [['seg', 'crash', 'participant']], challenge: [['seg', 'crash', 'coord'], ['seg', 'recover', 30]]},
};

/* ---------- Raft ---------- */
OPLAB.raft = {
  lab: 'raft', scene: 'Sizing the configuration store the whole platform depends on',
  start(){},
  beats: {
    problem: {h: 'If etcd stops, deploys stop', body: [
      'Every service reads its configuration and feature flags from a Raft cluster (like etcd). If it cannot accept writes, deploys and failovers stop.',
      'It runs **5** servers across zones. A proposal says 4 servers would be "safer and cheaper", another wants to survive **3** failures. Test each with the real majority rules.']},
    observe: {h: 'Two servers down', body: ['With **5** servers, take **2** down.'],
      goalText: 'With 5 servers and 2 down, keep accepting writes.',
      goal: (S, M)=> S.n===5 && S.down===2 && M.can, won: 'Three of five is still a majority: elections and commits continue.'},
    experiment: {h: 'Four servers?', body: ['Try **4** servers with the same **2** down.'],
      goalText: 'With 4 servers and 2 down, see the cluster stop accepting writes.',
      goal: (S, M)=> S.n===4 && S.down===2 && !M.can, won: 'A majority of 4 is 3. Four servers survive only one failure, the same as three.'},
    concept: {h: 'Majorities', body: ['Raft elects a leader and commits a write only with a majority, ⌊n/2⌋ + 1. Two majorities always overlap, so two leaders can never both commit.'],
      list: ['Failures tolerated = n − majority: 3→1, 4→1, 5→2, 7→3.', 'Odd sizes: an even size adds a server without adding tolerance.', 'A minority side of a partition cannot commit, even with the old leader.', 'Commit time = time to reach the nearest majority, so spreading far adds latency.']},
    why: {h: 'Why the old leader cannot commit alone', body: ['If the network splits, the old leader on the smaller side cannot reach a majority. The larger side elects a new leader and continues; the old leader\'s writes never commit.'],
      live: (S, M)=> `<p>Now: <b>${S.n}</b> servers, ${S.down} down, majority <b>${M.maj}</b>, survives <b>${M.tol}</b> failure${M.tol===1 ? '' : 's'}: writes <b>${M.can ? 'accepted' : 'stopped'}</b>${M.can ? `, commit in ${ms(M.commit)}` : ''}.</p>`},
    challenge: {h: 'Survive three failures', body: ['Keep accepting writes with **3** servers down, and commits under **10 ms**.'],
      goalText: '3 servers down, writes accepted, commit under 10 ms.',
      goal: (S, M)=> S.down >= 3 && M.can && M.commit < 10, won: 'Seven servers in nearby zones: majority 4, three may fail.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'How many failures does a 5-server Raft cluster survive?', o: ['1', '2', '4'], a: 1},
      {q: 'Why is a 4-server cluster no better than 3 at failures?', o: ['Majority of 4 is 3, so it still survives only 1', 'Raft needs prime numbers', 'It is better'], a: 0},
      {q: 'Spreading the 5 servers across far regions mainly costs?', o: ['Safety', 'Commit latency', 'Disk space'], a: 1}]},
    takeaway: {h: 'Takeaway', body: ['Run 3, 5 or 7 servers: tolerance is n − majority. Spread them across zones, and expect commit latency to follow the distance to the majority.'],
      say: 'A five-node etcd across three zones survives two failures; I keep sizes odd because the majority grows with every second server, and I keep members close enough that a majority round trip is a few milliseconds.'},
  },
  via: {observe: [['seg', 'down', 2]], experiment: [['seg', 'n', 4]], challenge: [['seg', 'n', 7], ['seg', 'down', 3]]},
};

/* ---------- Sagas ---------- */
OPLAB.saga = {
  lab: 'saga', scene: 'Courier failures leave food orders half-made and customers confused',
  start(){},
  beats: {
    problem: {h: 'A paid order with no courier', body: [
      'A food order goes through four services: **stock** reserves the dishes, **payment** charges the card, **courier** books a rider, and **email** confirms. Each has its own database, so there is no single transaction.',
      'When no courier is free, customers have been charged with no delivery, or received "confirmed" followed by "sorry, cancelled". Make failures clean.']},
    observe: {h: 'No compensations', body: ['Turn compensations **off** and make the **card** step fail.'],
      goalText: 'Fail at the card step with no compensations and see what stays half-done.',
      goal: (S, M)=> S.fail==='pay' && !S.comp && M.stuck.length > 0, won: 'The order and the reserved stock stay behind: nobody undoes the steps that succeeded.'},
    experiment: {h: 'Compensate, in the old order', body: ['Turn compensations **on** and make the **courier** step fail.'],
      goalText: 'With compensations, fail at the courier step and see the customer get two contradicting emails.',
      goal: (S, M)=> S.fail==='courier' && S.comp && M.apology, won: 'Stock is released and the card refunded, but the confirmation email already went out and cannot be unsent.'},
    concept: {h: 'Sagas', body: ['A saga is a sequence of local transactions. If a step fails, it runs compensating actions for the earlier steps in reverse order.'],
      list: ['Compensations are new actions (refund, release), not rollbacks.', 'Some steps cannot be undone (an email, a shipped parcel): put them last.', 'The pivot is the step after which the saga only goes forward.', 'Orchestration: one coordinator sends commands. Choreography: services react to events.']},
    why: {h: 'Why order matters', body: ['Anything the customer sees cannot be taken back cleanly. If the risky, retryable steps (stock, payment, courier) all succeed before the email, a failure never reaches the customer as a contradiction.'],
      live: (S, M)=> `<p>Now: steps in <b>${S.seq==='pivot' ? 'pivot order' : 'the original order'}</b>, failing at <b>${S.fail}</b>, compensations <b>${S.comp ? 'on' : 'off'}</b>: ${M.stuck.length ? `left half-done: <b>${M.stuck.join(', ')}</b>` : 'nothing left half-done'}, ${M.apology ? '<b>an apology email was needed</b>' : 'no confusing email'}.</p>`},
    challenge: {h: 'Clean failures', body: ['With the **courier** step failing, end with everything undone and **no** email the customer has to be sorry about.'],
      goalText: 'Courier fails: nothing left half-done, no apology email.',
      goal: (S, M)=> S.fail==='courier' && S.comp && !M.apology && !M.stuck.length, won: 'Book the courier before confirming: the email is sent only once nothing can fail any more.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'What undoes a card charge in a saga?', o: ['A database rollback', 'A refund as a new action', 'Nothing'], a: 1},
      {q: 'Where should steps that cannot be undone go?', o: ['First', 'After the pivot, at the end', 'In parallel'], a: 1},
      {q: 'Orchestration vs choreography: which has one place that knows the whole flow?', o: ['Orchestration', 'Choreography', 'Neither'], a: 0}]},
    takeaway: {h: 'Takeaway', body: ['Model cross-service work as a saga: compensations for every step that can be undone, and steps that cannot be undone placed after the pivot.'],
      say: 'Checkout is an orchestrated saga: reserve stock, charge, book courier, then confirm; each step has a compensation, and the email comes after the pivot so the customer never sees a contradiction.'},
  },
  via: {observe: [['seg', 'comp', false], ['seg', 'fail', 'pay']], experiment: [['seg', 'comp', true], ['seg', 'fail', 'courier']], challenge: [['seg', 'seq', 'pivot']]},
};

/* ---------- Service discovery ---------- */
OPLAB['service-discovery'] = {
  lab: 'discovery', scene: 'Each crashed instance costs thousands of failed orders',
  start(){},
  beats: {
    problem: {h: '12,000 errors per crash', body: [
      'The orders service runs **10 instances** behind DNS with health checks and a **60 s** TTL. When one crashes, callers keep sending it traffic for about a minute: **12,000** failed requests each time.',
      'Instances now crash or get replaced several times a day during deploys. Get the number of user-visible failures to zero.']},
    observe: {h: 'A shorter TTL', body: ['Lower the DNS TTL to **5 s**.'],
      goalText: 'With a 5 s TTL, see the stale window shrink but failures remain.',
      goal: (S, M)=> S.how==='dns' && S.ttl===5 && M.failed > 0 && M.window < 60, won: 'Shorter, but health checks still take time to notice, and some clients ignore short TTLs.'},
    experiment: {h: 'A registry with heartbeats', body: ['Use a **service registry** that instances heartbeat into every **1 s**.'],
      goalText: 'With a registry and 1 s heartbeats, stop using the dead instance within 5 s.',
      goal: (S, M)=> S.how==='registry' && S.hb===1 && M.window < 5, won: 'Missing heartbeats remove the instance in seconds, and callers watch the registry for changes.'},
    concept: {h: 'How callers find instances', body: ['Discovery is how a caller turns "orders service" into a healthy instance address, and how fast it learns that one died.'],
      list: ['Static list: someone edits it; minutes to hours.', 'DNS: simple, but caches and TTLs delay changes.', 'Registry (Consul, Eureka, Kubernetes endpoints): heartbeats and watches.', 'Service mesh: a sidecar proxy sees failures on the first error and retries elsewhere.', 'Retries on another instance hide the remaining window, if the request is safe to retry.']},
    why: {h: 'Why failures need two fixes', body: ['Detection is never instant, so some calls reach the dead instance. Shrinking the window lowers how many; retrying those calls on a healthy instance makes users never see them.'],
      live: (S, M)=> `<p>Now: <b>${S.how}</b>${S.how==='dns' ? `, TTL ${S.ttl} s` : ''}${S.how==='registry' ? `, heartbeat ${S.hb} s` : ''}, retries <b>${S.retry ? 'on' : 'off'}</b>: dead instance used for <b>${ms(M.window*1000)}</b>, <b>${n0(M.failed)}</b> failed calls per crash.</p>`},
    challenge: {h: 'Zero failures, under a second', body: ['When an instance crashes, **no** user request may fail, and the dead instance must stop getting traffic within **1 second**.'],
      goalText: 'No failed calls, dead instance dropped within 1 s.',
      goal: (S, M)=> M.failed===0 && M.window < 1, won: 'The mesh drops the instance on its first error, and a retry sends that one request elsewhere.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'Why is DNS slow to drop a dead instance?', o: ['DNS is slow to query', 'Clients cache answers for the TTL, after health checks notice', 'DNS cannot hold IPs'], a: 1},
      {q: 'What does a service mesh sidecar add?', o: ['A database', 'Per-request load balancing, outlier ejection and retries', 'DNS records'], a: 1},
      {q: 'When is it safe to retry a failed call on another instance?', o: ['Always', 'When the request is idempotent or carries an idempotency key', 'Never'], a: 1}]},
    takeaway: {h: 'Takeaway', body: ['Detect dead instances fast (heartbeats or a mesh) and retry safe requests elsewhere, so users never see an instance dying.'],
      say: 'Callers resolve instances from the registry or a mesh sidecar, which ejects an instance on consecutive errors and retries idempotent calls on another, so a crash costs no user-facing errors.'},
  },
  via: {observe: [['seg', 'ttl', 5]], experiment: [['seg', 'how', 'registry'], ['seg', 'hb', 1]], challenge: [['seg', 'how', 'mesh'], ['seg', 'retry', true]]},
};
