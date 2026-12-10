/* 15z-live-a.js: Operate it scenarios for design problems whose Run it yourself is live traffic (13-play.js), first
   group: the classic web-scale problems. Each scenario operates that chapter's own architecture and live model
   (15y-oplab.js opFromLive); goals read the traffic state S and the live model's result M. `via` is the test's clicks:
   ['rps', n] traffic slider, ['servers', part, n] servers of a part, ['cache', on], ['kill']. */
import { OPLAB, opAt, opLiveMs as ms, opN0 as n0 } from './15y-oplab.js';

OPLAB['url-shortener'] = {
  live: true, scene: 'lr.example on the day a link goes viral',
  start(S){ S.rps = 2000; },
  beats: {
    problem: {h: 'One link, forty million followers', body: [
      'A creator with forty million followers posts an **lr.example** short link. Within minutes redirects climb from **2,000** to about **15,000** a second.',
      'Ninety-nine of every hundred requests are redirects: read a short code, look up the long URL, answer with a 301. One in a hundred creates a new link. The redirect service has two servers; the URL cache sits in front of the database and answers about nine lookups in ten.',
      'Your job tonight: keep every redirect fast while the link spreads, and know what happens if the cache goes away.']},
    observe: {h: 'Find the first part to break', body: ['Drag the traffic to about **15,000** a second and watch which part turns red first. It is not the database.'],
      goalText: 'Traffic at 15,000 a second and the redirect service past 100%.',
      goal: (S, M)=> opAt(S, 15000) && M.util.read > 1, won: 'Two redirect servers take about 10,000 a second. The cache and database barely notice, because the cache answers 9 in 10 lookups.'},
    experiment: {h: 'Scale the busy box', body: ['Click the **Redirect service** and add servers until the redirects at 15,000 a second have under **1%** errors and a p95 under **80 ms**. Watch the cost too.'],
      goalText: '15,000 a second, under 1% errors, p95 under 80 ms.',
      goal: (S, M)=> opAt(S, 15000) && M.err < .01 && M.p95 < 80, won: 'Four redirect servers at about 75% busy: the stateless tier scales by adding copies.'},
    concept: {h: 'Read path and write path', body: [
      'A shortener is a **read-heavy** system: about 100 redirects for every link created. So the two paths are built separately and scaled separately.'],
      list: ['**Redirect path:** stateless servers, a cache-aside lookup (cache first, database on a miss), then a 301 or 302.',
        '**Write path:** a small service that takes the next ID from a counter, turns it into a short code and stores it once.',
        '**Hit rate decides the database size:** at 90% hits, the database sees only one lookup in ten. At 0% it sees them all.'] },
    why: {h: 'Why the cache carries the database', body: ['Each redirect that hits the cache never reaches the database. The database load is the traffic times the miss rate, so a cache with a high hit rate turns a huge read load into a small one.'],
      live: (S, M)=> `<p>Now: ${n0(S.rps)} requests a second, cache <b>${S.cache ? 'on' : 'off'}</b>. The database gets <b>${n0(M.load.db || 0)}</b> lookups a second on ${S.n.db} server${S.n.db===1 ? '' : 's'} (${Math.round((M.util.db || 0)*100)}% busy). p95 ${ms(M.p95)}.</p>`},
    challenge: {h: 'The cache cluster restarts', body: ['A bad deploy restarts the URL cache and it comes back empty. Turn the **cache off** to see it, then keep 15,000 redirects a second under **1%** errors **without** the cache, by adding database read replicas.'],
      goalText: 'Cache off, 15,000 a second, under 1% errors.',
      goal: (S, M)=> !S.cache && opAt(S, 15000) && M.err < .01, won: 'Four database servers do what one did behind the cache: a cold or missing cache multiplies the database load.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'Redirects grow 10 times. Which part needs the most new servers?', o: ['The write service', 'The redirect service', 'The ID counter'], a: 1, why: 'Redirects are 99% of the traffic and the redirect service is stateless, so it grows with them. The write path barely changes.'},
      {q: 'The cache answers 90% of lookups. Roughly what share of redirects reach the database?', o: ['90%', '10%', '1%'], a: 1, why: 'Only the misses reach the database: one in ten.'},
      {q: 'Why does an empty cache after a restart hurt even if the cache servers are healthy?', o: ['Every lookup misses until it fills, so the database suddenly sees all the traffic', 'Cache servers are slower right after a restart', 'Redirects need the cache to create IDs'], a: 0, why: 'A cold cache has a 0% hit rate, so the database gets every lookup until popular codes are loaded again.'},
    ]},
    takeaway: {h: 'Takeaway', body: ['Split the read path from the write path, scale the stateless redirect tier by adding servers, and size the database for the cache\'s miss rate, plus a plan for when the cache is cold.'],
      say: 'Redirects outnumber writes about a hundred to one, so I scale the stateless redirect tier horizontally and put a cache-aside lookup in front of the database. At a 90% hit rate the database sees a tenth of the reads, but I size for a cold cache too, with read replicas or by warming the cache before traffic hits it.'},
  },
  via: {observe: [['rps', 15000]], experiment: [['servers', 'read', 4]], challenge: [['cache', false], ['servers', 'db', 4]]},
};

OPLAB['ad-clicks'] = {
  live: true, scene: 'Ad clicks during the big game',
  start(S){ S.rps = 3000; },
  beats: {
    problem: {h: 'Every click is money', body: [
      'Advertisers pay per click, so every click must be counted once and the user must still land on the advertiser\'s page at once. The click service redirects first and drops an event into the click stream; an aggregator counts clicks per ad per minute into the analytics database that advertisers watch.',
      'Tonight a big game is on. Clicks go from **3,000** to **12,000** a second at kick-off and to about **40,000** when the ads air.']},
    observe: {h: 'Kick-off', body: ['Drag the traffic to **12,000** a second. Two parts go red at once.'],
      goalText: '12,000 a second with the click service and the aggregator past 100%.',
      goal: (S, M)=> opAt(S, 12000) && M.util.click > 1 && M.util.agg > 1, won: 'The click service and the aggregator are both over: dropped clicks are uncounted money, and late counts are a stale dashboard.'},
    experiment: {h: 'Count every click', body: ['Add servers until 12,000 a second has under **1%** errors and a p95 under **100 ms**. One part that only advertisers use also matters for the p95.'],
      goalText: '12,000 a second, under 1% errors, p95 under 100 ms.',
      goal: (S, M)=> opAt(S, 12000) && M.err < .01 && M.p95 < 100, won: 'Three click servers, two aggregators and a second analytics node: the dashboard database was quietly slowing every count.'},
    concept: {h: 'Redirect now, count later', body: ['The click path and the counting path are separate on purpose.'],
      list: ['**Redirect at once:** the user never waits for counting.',
        '**Click stream, partitioned by ad ID:** all clicks of one ad land in one partition, so one aggregator counts it without locks.',
        '**Per-minute windows:** the aggregator writes a count per ad per minute, not one row per click.',
        '**Raw archive and reconcile job:** the raw clicks are kept so a nightly job can recount and fix any drift.'] },
    why: {h: 'Why the stream protects the money', body: ['If the aggregator is slow, clicks wait in the stream instead of being lost, and the dashboard is a little late. If the click service is slow, users notice and clicks are lost.'],
      live: (S, M)=> `<p>Now: ${n0(S.rps)} requests a second. The click stream carries <b>${n0(M.load.stream || 0)}</b> events a second (${Math.round((M.util.stream || 0)*100)}% of its brokers), the aggregator is <b>${Math.round((M.util.agg || 0)*100)}%</b> busy on ${S.n.agg} worker${S.n.agg===1 ? '' : 's'}.</p>`},
    challenge: {h: 'The ads air', body: ['The first ad break brings **40,000** clicks a second. Keep errors under **1%**. This time the click stream itself needs more brokers.'],
      goalText: '40,000 a second with under 1% errors.',
      goal: (S, M)=> opAt(S, 40000) && M.err < .01, won: 'More click servers, a second set of stream brokers, five aggregators and four analytics nodes: every part on the money path needed headroom.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'Why is the click stream partitioned by ad ID?', o: ['So one aggregator owns each ad\'s count without locking', 'So clicks are redirected faster', 'So advertisers can read the stream'], a: 0, why: 'Keying by ad sends every click of an ad to one partition and one counter.'},
      {q: 'The aggregator falls behind for a minute. What do advertisers see?', o: ['Lost clicks', 'A dashboard a minute late, then caught up', 'Double-counted clicks'], a: 1, why: 'Events wait in the stream and are counted when the aggregator catches up.'},
      {q: 'Why keep the raw clicks in an archive?', o: ['To redirect users again', 'So a reconcile job can recount and correct the totals', 'Because the dashboard reads them'], a: 1, why: 'Raw events let you recompute counts exactly when billing needs it.'},
    ]},
    takeaway: {h: 'Takeaway', body: ['Redirect first and count asynchronously through a partitioned stream, aggregate in time windows, keep raw events for reconciliation, and give every part on the money path headroom for the peak.'],
      say: 'The click service redirects immediately and publishes an event to a stream partitioned by ad ID. Stream aggregators count per ad per minute into an OLAP store for dashboards, and raw clicks go to cheap storage so a batch job can reconcile exact billing counts. If counting falls behind, events wait in the stream, so we lose freshness, not money.'},
  },
  via: {observe: [['rps', 12000]], experiment: [['servers', 'click', 3], ['servers', 'agg', 2], ['servers', 'olap', 2]], challenge: [['rps', 40000], ['servers', 'click', 9], ['servers', 'stream', 2], ['servers', 'agg', 5], ['servers', 'olap', 4]]},
};

OPLAB['api-metering'] = {
  live: true, scene: 'A public API the week its free tier opens',
  start(S){ S.rps = 8000; },
  beats: {
    problem: {h: 'Metering must never slow the API', body: [
      'Every call to your public API is served by the backend and also counted for quotas and billing. The gateways keep quota counters and sync them every second; usage events flow through a stream to aggregators that roll them up into the usage ledger.',
      'The free tier opens on Monday. Calls will grow from **8,000** to **40,000** a second.']},
    observe: {h: 'Open the doors', body: ['Drag the traffic to **40,000** a second. Watch the gateways, where every call is counted.'],
      goalText: '40,000 a second, gateways and backend past 100%.',
      goal: (S, M)=> opAt(S, 40000) && M.util.gw > 1 && M.util.backend > 1, won: 'The backend is at 400% and the gateways at about 200%: metering lives on the hot path, so the gateways must scale with every call.'},
    experiment: {h: 'Serve and count', body: ['Scale until 40,000 a second has under **1%** errors and a p95 under **120 ms**. The aggregators need a little help too.'],
      goalText: '40,000 a second, under 1% errors, p95 under 120 ms.',
      goal: (S, M)=> opAt(S, 40000) && M.err < .01 && M.p95 < 120, won: 'Most new servers went to the backend doing the real work; metering added a couple of gateways and one aggregator.'},
    concept: {h: 'Count at the edge, bill later', body: ['Metering has two jobs with different deadlines.'],
      list: ['**Quotas (now):** the gateway counts locally and syncs with the shared counters every second, so it never waits on a database to allow a call.',
        '**Usage and billing (later):** events go into a stream; aggregators roll them up per customer per hour into the ledger. Billing reads the ledger.',
        '**Idempotent events:** each event has an ID, so a retried event is not billed twice.'] },
    why: {h: 'Why the ledger stays small', body: ['Aggregators turn millions of call events into a few thousand hourly rows, so the ledger grows with customers, not with calls.'],
      live: (S, M)=> `<p>Now: ${n0(S.rps)} calls a second. Usage events: <b>${n0(M.load.stream || 0)}</b> a second into the stream; aggregators ${Math.round((M.util.agg || 0)*100)}% busy; ledger ${Math.round((M.util.usage || 0)*100)}% busy. Monthly cost <b>$${n0(M.cost)}</b>.</p>`},
    challenge: {h: 'Year two, on a budget', body: ['A year later the API takes **80,000** calls a second. Keep errors under **1%** and the p95 under **120 ms** for under **$6,000** a month.'],
      goalText: '80,000 a second, under 1% errors, p95 under 120 ms, under $6,000 a month.',
      goal: (S, M)=> opAt(S, 80000) && M.err < .01 && M.p95 < 120 && M.cost < 6000, won: 'Sized to the load and no more: the backend is most of the bill and metering stays a small slice.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'Why do gateways sync quota counts every second instead of checking a database per call?', o: ['To avoid a database round trip on every API call', 'Because quotas change every second', 'Databases cannot count'], a: 0, why: 'Local counting keeps the hot path fast; a short sync interval keeps the counts close enough.'},
      {q: 'The usage aggregators fall behind. What does the customer notice?', o: ['Their API calls fail', 'Their usage page is a few minutes late', 'They are billed twice'], a: 1, why: 'Events wait in the stream; only the reporting is late.'},
      {q: 'A usage event is delivered twice after a retry. What prevents double billing?', o: ['A bigger ledger', 'Event IDs, so the aggregator ignores a duplicate', 'Syncing quotas more often'], a: 1, why: 'Idempotent processing by event ID makes redelivery harmless.'},
    ]},
    takeaway: {h: 'Takeaway', body: ['Enforce quotas locally on the hot path, meter usage asynchronously through a stream and aggregators, and make events idempotent so billing is exact.'],
      say: 'Gateways enforce quotas with local counters synced to a shared store every second, so a call never waits on billing. Each call emits a usage event with an ID into a stream; aggregators roll events up per customer per hour into a ledger that billing reads. Duplicates are dropped by ID, and if aggregation lags, only the usage page is late.'},
  },
  via: {observe: [['rps', 40000]], experiment: [['servers', 'gw', 3], ['servers', 'backend', 9], ['servers', 'agg', 2]], challenge: [['rps', 80000], ['servers', 'gw', 5], ['servers', 'backend', 17], ['servers', 'agg', 4], ['servers', 'usage', 2]]},
};

OPLAB['audit-log'] = {
  live: true, scene: 'A hospital group at the 8 a.m. shift change',
  start(S){ S.rps = 5000; },
  beats: {
    problem: {h: 'Every look at a record is recorded', body: [
      'Regulators require a record of every view and change of patient data, kept for years and provably untouched. Our services send each action to the audit intake; it goes through a stream to chain writers, which link each record to the previous one with a hash and store it in the recent-records database. Hourly files go to a write-once archive.',
      'At the 8 a.m. shift change thousands of staff open their patient lists. Actions jump from **5,000** to **20,000** a second, and none may be lost.']},
    observe: {h: 'Shift change', body: ['Drag the traffic to **20,000** a second. Find the part that turns away records first.'],
      goalText: '20,000 a second and the audit intake past 100%.',
      goal: (S, M)=> opAt(S, 20000) && M.util.ingest > 1, won: 'The intake is at 300%: a record it turns away is a gap in the audit trail, which is a compliance failure.'},
    experiment: {h: 'Record everything', body: ['Scale until 20,000 a second has under **1%** errors and a p95 under **80 ms**. The writers and the recent-records database have to keep up as well.'],
      goalText: '20,000 a second, under 1% errors, p95 under 80 ms.',
      goal: (S, M)=> opAt(S, 20000) && M.err < .01 && M.p95 < 80, won: 'Intake, writers and database nodes all grew together: append-only writes scale by adding partitions.'},
    concept: {h: 'Tamper-evident, append-only', body: ['An audit log must show that nothing was changed or removed.'],
      list: ['**Append only:** records are never updated or deleted.',
        '**Hash chain:** each record includes the hash of the one before, so changing any record breaks every hash after it.',
        '**Outside witness:** the latest chain hash is published to a party we do not control, so we cannot quietly rewrite history.',
        '**Hot and cold:** recent records stay searchable; older ones move to cheap write-once storage.'] },
    why: {h: 'Why the stream comes first', body: ['The stream accepts a record quickly and keeps it safely even if a writer or the database is slow, so the intake answers fast and nothing is lost while the chain catches up.'],
      live: (S, M)=> `<p>Now: ${n0(S.rps)} actions a second. Intake ${Math.round((M.util.ingest || 0)*100)}% busy on ${S.n.ingest} servers, chain writers ${Math.round((M.util.writer || 0)*100)}%, recent records ${Math.round((M.util.hot || 0)*100)}% on ${S.n.hot} nodes. Cost <b>$${n0(M.cost)}</b> a month.</p>`},
    challenge: {h: 'The merger', body: ['The group merges with another hospital chain: **40,000** actions a second. Keep errors under **1%** and the p95 under **150 ms** for under **$12,000** a month.'],
      goalText: '40,000 a second, under 1% errors, p95 under 150 ms, under $12,000 a month.',
      goal: (S, M)=> opAt(S, 40000) && M.err < .01 && M.p95 < 150 && M.cost < 12000, won: 'Recent-record nodes are most of the bill: keeping only recent months there and the rest in the archive is what keeps it affordable.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'Someone edits one old audit record in the database. How is it caught?', o: ['The record turns red', 'Its hash no longer matches, and every later link in the chain breaks', 'The stream rejects it'], a: 1, why: 'Each record carries the previous hash, so a change breaks the chain from that point on.'},
      {q: 'Why publish the latest chain hash to an outside witness?', o: ['To make searches faster', 'So we could not rewrite the whole chain without it being noticed', 'Because the archive needs it'], a: 1, why: 'A hash held by someone else proves what the chain looked like at that time.'},
      {q: 'The chain writers fall behind for two minutes. What happens to records?', o: ['They are lost', 'They wait in the stream and are written when the writers catch up', 'They are written without hashes'], a: 1, why: 'The stream buffers records durably, so slowness delays the chain but loses nothing.'},
    ]},
    takeaway: {h: 'Takeaway', body: ['Accept records fast into a durable stream, write them append-only with a hash chain anchored outside, keep recent records searchable and old ones in cheap write-once storage.'],
      say: 'Services send audit events to an intake that appends them to a durable stream. Chain writers, one per partition, link each record to the previous by hash and write it to an append-only store; the chain head is periodically published to an outside witness so tampering is detectable. Recent months stay queryable, older data goes to write-once object storage.'},
  },
  via: {observe: [['rps', 20000]], experiment: [['servers', 'ingest', 8], ['servers', 'writer', 5], ['servers', 'hot', 5]], challenge: [['rps', 40000], ['servers', 'ingest', 14], ['servers', 'writer', 9], ['servers', 'hot', 9]]},
};

OPLAB['chat'] = {
  live: true, scene: 'A chat app on New Year\'s Eve',
  start(S){ S.rps = 5000; },
  beats: {
    problem: {h: 'Everyone says Happy New Year at once', body: [
      'Phones keep an open connection to a chat server. When Alice writes to Bob and Bob is connected to a different server, the message crosses through pub/sub. Phones catching up read the message store; offline phones get a push notification.',
      'At 11:50 p.m. traffic climbs from **5,000** to **30,000** messages a second. At midnight it reaches **100,000**.']},
    observe: {h: 'The countdown starts', body: ['Drag the traffic to **30,000** a second and watch the chat servers Alice\'s side uses.'],
      goalText: '30,000 a second and chat server pool 1 past 100%.',
      goal: (S, M)=> opAt(S, 30000) && M.util.chat1 > 1, won: 'Pool 1 holds the senders\' connections and handles every message, catch-up and push: it fills first, and the message store is not far behind.'},
    experiment: {h: 'Hold the countdown', body: ['Add servers until 30,000 a second has under **1%** errors and a p95 under **200 ms**.'],
      goalText: '30,000 a second, under 1% errors, p95 under 200 ms.',
      goal: (S, M)=> opAt(S, 30000) && M.err < .01 && M.p95 < 200, won: 'Both chat pools and the message store grew; pub/sub still has room.'},
    concept: {h: 'Connections, fan-out and history', body: ['A chat system has three different jobs.'],
      list: ['**Hold connections:** each chat server keeps many open WebSocket connections; a registry says which server each user is on.',
        '**Route messages:** a message for a user on another server crosses through pub/sub, partitioned by chat ID.',
        '**Keep history:** every message is stored so a phone that was offline can catch up, and a push wakes phones that are asleep.'] },
    why: {h: 'Why pub/sub sits in the middle', body: ['Without it, every chat server would need a link to every other. With it, a server publishes to the chat\'s topic and whichever servers hold its members receive the message.'],
      live: (S, M)=> `<p>Now: ${n0(S.rps)} messages a second. Pool 1: <b>${S.n.chat1}</b> servers (${Math.round((M.util.chat1 || 0)*100)}%), pool 2: <b>${S.n.chat2}</b> (${Math.round((M.util.chat2 || 0)*100)}%), pub/sub ${Math.round((M.util.pubsub || 0)*100)}%, message store ${Math.round((M.util.db || 0)*100)}% on ${S.n.db} nodes.</p>`},
    challenge: {h: 'Midnight', body: ['The clock strikes twelve: **100,000** messages a second. Keep errors under **1%**. Pub/sub reaches its limit too.'],
      goalText: '100,000 a second with under 1% errors.',
      goal: (S, M)=> opAt(S, 100000) && M.err < .01, won: 'Fifteen and nine chat servers, two pub/sub nodes and five message-store nodes: midnight is a planned peak, so this capacity is added before 11 p.m.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'Alice and Bob are on different chat servers. How does Alice\'s message reach Bob?', o: ['Alice\'s phone connects to Bob\'s server', 'Alice\'s server publishes it to pub/sub and Bob\'s server receives it', 'Bob\'s phone polls the database'], a: 1, why: 'Pub/sub routes messages between the servers holding the conversation\'s members.'},
      {q: 'A chat server crashes. What happens to its phones?', o: ['Their messages are lost forever', 'They reconnect to another server and fetch what they missed from the message store', 'They wait for the server to restart'], a: 1, why: 'Connections are cheap to re-create; history in the store fills the gap.'},
      {q: 'Why store every message before or while delivering it?', o: ['So offline or reconnecting phones can catch up', 'To make pub/sub faster', 'Because WebSockets require it'], a: 0, why: 'Delivery over a live connection is best effort; the store is the source of truth.'},
    ]},
    takeaway: {h: 'Takeaway', body: ['Chat servers hold connections, pub/sub routes messages between them, the message store is the source of truth for catch-up, and known peaks are planned for in advance.'],
      say: 'Clients hold WebSocket connections to stateless-ish chat servers, with a registry of who is connected where. Messages are persisted to a message store partitioned by conversation and fanned out through pub/sub to the servers holding the recipients; offline users get a push and catch up from the store. I scale connection servers, pub/sub partitions and store nodes separately, and pre-scale for known peaks like New Year.'},
  },
  via: {observe: [['rps', 30000]], experiment: [['servers', 'chat1', 5], ['servers', 'chat2', 3], ['servers', 'db', 2]], challenge: [['rps', 100000], ['servers', 'chat1', 15], ['servers', 'pubsub', 2], ['servers', 'chat2', 9], ['servers', 'db', 5]]},
};

OPLAB['collab-editor'] = {
  live: true, scene: 'Monday 9 a.m., a whole company in one document',
  start(S){ S.rps = 5000; },
  beats: {
    problem: {h: 'Two thousand people, one quarterly plan', body: [
      'Every keystroke is an operation that the document server puts in order and appends to the operation log. Cursor moves go to the presence store; now and then a snapshot of the document is saved so it can be reloaded quickly.',
      'At 9 a.m. the whole company opens the quarterly plan. Operations jump from **5,000** to **20,000** a second.']},
    observe: {h: 'Everyone starts typing', body: ['Drag the traffic to **20,000** a second and find what saturates.'],
      goalText: '20,000 a second and the operation log past 100%.',
      goal: (S, M)=> opAt(S, 20000) && M.util.log > 1, won: 'The log is at about 175%, and the document servers are over too: every keystroke must be ordered and stored.'},
    experiment: {h: 'Keep typing smooth', body: ['Add servers until 20,000 a second has under **1%** errors and a p95 under **100 ms**, so typing feels instant.'],
      goalText: '20,000 a second, under 1% errors, p95 under 100 ms.',
      goal: (S, M)=> opAt(S, 20000) && M.err < .01 && M.p95 < 100, won: 'Five document servers and three log partitions: documents are spread across servers, the log across partitions by document.'},
    concept: {h: 'One owner per document', body: ['Concurrent edits must end up the same for everyone.'],
      list: ['**One document server owns each document:** it receives every edit, gives it an order, and transforms edits that crossed (operational transformation), or the clients merge with CRDTs.',
        '**Operation log:** the ordered edits, appended per document. Batching a few keystrokes per write keeps it cheap.',
        '**Snapshots:** a periodic full copy, so loading a document is snapshot plus recent operations.',
        '**Presence:** cursors and selections are short-lived, kept in memory, never in the log.'] },
    why: {h: 'Why owners make recovery simple', body: ['Because one server owns a document, there is one order of edits. When that server dies, another takes ownership, loads the last snapshot and replays the log after it.'],
      live: (S, M)=> `<p>Now: ${n0(S.rps)} operations a second on <b>${S.n.doc}</b> document servers (${Math.round((M.util.doc || 0)*100)}%) and <b>${S.n.log}</b> log partitions (${Math.round((M.util.log || 0)*100)}%). Presence store ${Math.round((M.util.presence || 0)*100)}%.</p>`},
    challenge: {h: 'All-hands, and a server crashes', body: ['During the all-hands, operations reach **40,000** a second, and then a document server crashes. Set the traffic, prepare, **kill a server**, and keep errors under **1%**.'],
      goalText: '40,000 a second, a server killed, under 1% errors.',
      goal: (S, M)=> opAt(S, 40000) && S.killed && M.err < .01, won: 'With a spare document server, the crashed server\'s documents move to the others, which reload snapshot plus log, and editors reconnect.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'Why does one server own each document?', o: ['To give every edit to that document a single order', 'Because documents are large', 'To save memory'], a: 0, why: 'A single owner orders concurrent edits, so everyone converges on the same text.'},
      {q: 'How is a document loaded quickly after its server dies?', o: ['Replay every edit since it was created', 'Load the last snapshot and replay only the operations after it', 'Ask each editor for their copy'], a: 1, why: 'Snapshots bound how much of the log must be replayed.'},
      {q: 'Why are cursor moves not written to the operation log?', o: ['They are short-lived and do not change the document', 'The log cannot store them', 'They are encrypted'], a: 0, why: 'Presence is ephemeral; logging it would waste the log\'s capacity.'},
    ]},
    takeaway: {h: 'Takeaway', body: ['Give each document one owner that orders edits, append them to a partitioned log, snapshot periodically, keep presence in memory, and keep a spare server so ownership can move.'],
      say: 'Each document is owned by one server, chosen by consistent hashing, that orders incoming operations and transforms concurrent ones with OT, or I use CRDTs. Operations are appended to a log partitioned by document, with periodic snapshots so loads are snapshot plus tail. Presence lives in an in-memory store. If an owner dies, another server takes the document, reloads and clients reconnect.'},
  },
  via: {observe: [['rps', 20000]], experiment: [['servers', 'doc', 5], ['servers', 'log', 3]], challenge: [['rps', 40000], ['servers', 'doc', 8], ['servers', 'log', 5], ['kill']]},
};

OPLAB['distributed-cache'] = {
  live: true, scene: 'A cache cluster when a celebrity posts',
  start(S){ S.rps = 50000; },
  beats: {
    problem: {h: 'One key everybody wants', body: [
      'App servers hash each key to one of three cache nodes. Node B happens to hold a celebrity\'s profile, so it already gets more than its share; a replica of B takes some of its reads. Misses fall through to the database.',
      'The celebrity just posted. Cache traffic climbs from **50,000** toward **180,000** operations a second.']},
    observe: {h: 'Find the hot node', body: ['Drag the traffic to **180,000** a second. Three nodes share the keys, but not the load.'],
      goalText: '180,000 a second and node B past 100%.',
      goal: (S, M)=> opAt(S, 180000) && M.util.n2 > 1, won: 'Node B is over while A and C sit at 75%: hashing spreads keys evenly, not popularity.'},
    experiment: {h: 'Cool the hot shard', body: ['Give node B more capacity, then keep 180,000 a second under **1%** errors with a p95 under **70 ms**. Watch where the misses go.'],
      goalText: '180,000 a second, under 1% errors, p95 under 70 ms.',
      goal: (S, M)=> opAt(S, 180000) && M.err < .01 && M.p95 < 70, won: 'Node B needed help, and so did the database behind the 5% of misses: at this rate even a small miss rate is thousands of queries a second.'},
    concept: {h: 'Hashing keys across nodes', body: ['A distributed cache spreads keys with a hash, usually on a ring.'],
      list: ['**Consistent hashing:** each node owns a range of the ring; adding or losing a node moves only about 1/N of keys.',
        '**Hot keys:** one very popular key lands on one node. Fixes: replicas for that shard\'s reads, a tiny local cache in each app server, or splitting the key into copies.',
        '**Misses:** whatever the cache does not answer goes to the database, so the database is sized for the miss rate.'] },
    why: {h: 'Why one key can beat many nodes', body: ['Adding nodes spreads keys, but a single key still lives on one node. Its traffic only spreads if you copy it: replicas or local caches.'],
      live: (S, M)=> `<p>Now: ${n0(S.rps)} operations a second. Node A ${Math.round((M.util.n1 || 0)*100)}%, node B <b>${Math.round((M.util.n2 || 0)*100)}%</b> on ${S.n.n2} server${S.n.n2===1 ? '' : 's'}, node C ${Math.round((M.util.n3 || 0)*100)}%. The database gets <b>${n0(M.load.db || 0)}</b> misses a second (${Math.round((M.util.db || 0)*100)}%).</p>`},
    challenge: {h: 'A node fails mid-surge', body: ['At 180,000 a second, **kill a server** and keep errors under **1%**. A cache node with no copy takes its keys with it, so give the busy parts a spare first.'],
      goalText: '180,000 a second, a server killed, under 1% errors.',
      goal: (S, M)=> opAt(S, 180000) && S.killed && M.err < .01, won: 'With a spare for each busy part, the loss costs a little capacity, not a slice of the keys.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'You add a fourth cache node. Why does node B stay overloaded?', o: ['The hot key still hashes to one node', 'New nodes take time to warm up', 'Consistent hashing ignores new nodes'], a: 0, why: 'Hashing moves some keys, but the hot key still lives in one place.'},
      {q: 'With consistent hashing, a node dies. Roughly what share of keys miss?', o: ['All of them', 'About 1/N, the dead node\'s range', 'None'], a: 1, why: 'Only the keys in the dead node\'s range move to the next node.'},
      {q: 'A good quick fix for one extremely hot key is…', o: ['A small local cache in each app server for that key', 'Turning the cache off', 'A bigger database'], a: 0, why: 'A local copy for a second or two removes most requests for that key from the cluster.'},
    ]},
    takeaway: {h: 'Takeaway', body: ['Consistent hashing spreads keys and limits movement on change, but popularity is not spread: handle hot keys with replicas or local caches, and size the database for the misses.'],
      say: 'I shard keys across cache nodes with consistent hashing and virtual nodes, so adding or losing a node remaps about 1/N of keys. Hot keys are the main risk: I detect them and serve them from read replicas or a short-lived local cache in the app servers. The database behind it is sized for the miss rate plus a cold-start plan.'},
  },
  via: {observe: [['rps', 180000]], experiment: [['servers', 'n2', 2], ['servers', 'db', 3]], challenge: [['servers', 'n1', 2], ['servers', 'n3', 2], ['kill']]},
};
