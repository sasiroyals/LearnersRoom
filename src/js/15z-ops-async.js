/* 15z-ops-async.js: Operate it scenarios for the Async chapters (backpressure, delivery guarantees, job scheduling,
   outbox and CDC, pub/sub streams, real-time delivery, request journeys, stream windows). Each runs on the chapter's
   own lab through 15y-oplab.js; goals read the lab's state and model. */
import { OPLAB, opN0 as n0, opMs as ms } from './15y-oplab.js';

/* ---------- Backpressure and load shedding ---------- */
OPLAB.backpressure = {
  lab: 'shed', scene: 'A one-minute traffic spike turned into twelve minutes of errors',
  start(){},
  beats: {
    problem: {h: 'Busy, but nothing gets done', body: [
      'The order service finishes **1,000 requests a second**. A TV advert brought 1.5 times that for one minute. The service queued everything; every request waited longer than the **1 s** clients wait, so almost nothing succeeded, and it kept failing long after the spike ended.',
      'The next campaign may bring **3×**. Decide what the service does with work it cannot finish in time.']},
    observe: {h: 'Replay the advert', body: ['Set the spike to **1.5×** with an unbounded queue.'],
      goalText: 'At 1.5× overload, queue everything and see goodput fall below 10%.',
      goal: (S, M)=> S.over===1.5 && S.how==='none' && M.good < .1, won: 'The server works flat out on requests whose clients already gave up.'},
    experiment: {h: 'A bounded queue', body: ['Give the service a **bounded queue** that rejects work it cannot start soon.'],
      goalText: 'At 1.5×, keep every wait under 1 s and the queue under 1,000.',
      goal: (S, M)=> S.over===1.5 && M.maxWait < 1 && M.queued < 1000, won: 'Rejecting the excess fast keeps the rest inside their deadline: goodput jumps.'},
    concept: {h: 'Shed early, shed the right work', body: ['When arrivals exceed capacity, something must be dropped. Dropping early and on purpose beats timing out everything.'],
      list: ['Bounded queues: reject when full, with 429 or 503 and Retry-After.', 'Deadlines: skip work whose client has already given up.', 'Priorities: keep checkout, shed browsing and recommendations first.', 'Backpressure: tell callers to slow down instead of buffering forever.']},
    why: {h: 'Why an unbounded queue is worse than errors', body: ['Every queued request makes the next one wait longer. Past the client timeout, everything served is wasted work, and the backlog takes minutes to drain after the spike.'],
      live: (S, M)=> `<p>Now: ${S.over}× load with <b>${{none: 'an unbounded queue', bounded: 'a bounded queue', deadline: 'deadlines', prio: 'priorities'}[S.how]}</b>: goodput <b>${Math.round(M.good*100)}%</b>, longest wait <b>${ms(M.maxWait*1000)}</b>, queue ${n0(M.queued)}${M.critOk!=null ? `, checkout served <b>${Math.round(M.critOk*100)}%</b>` : ''}.</p>`},
    challenge: {h: 'The 3× campaign', body: ['At **3×** overload, still serve **every** checkout request with no wait over **1 s**.'],
      goalText: 'At 3×: every checkout served, longest wait under 1 s.',
      goal: (S, M)=> S.over===3 && M.critOk===1 && M.maxWait < 1, won: 'Priorities: checkout goes first, browsing is shed. Revenue survives the spike.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'Clients time out after 1 s and the queue makes requests wait 5 s. What is the goodput?', o: ['High', 'Close to zero', 'Exactly 50%'], a: 1},
      {q: 'What should an overloaded service return for shed requests?', o: ['200 with empty data', '429 or 503 with Retry-After', 'Nothing, just hang'], a: 1},
      {q: 'At 3× overload, what keeps checkout working?', o: ['A bigger queue', 'Shedding lower-priority traffic first', 'Longer timeouts'], a: 1}]},
    takeaway: {h: 'Takeaway', body: ['Bound queues, drop work past its deadline and shed low-priority traffic first, so overload costs some requests instead of all of them.'],
      say: 'Under overload I keep queues bounded, reject early with 429/503, drop requests past their deadline, and prioritise checkout over browsing so the critical path survives.'},
  },
  via: {observe: [['seg', 'over', 1.5]], experiment: [['seg', 'how', 'bounded']], challenge: [['seg', 'over', 3], ['seg', 'how', 'prio']]},
};

/* ---------- Delivery guarantees ---------- */
OPLAB['delivery-guarantees'] = {
  lab: 'delivery', scene: 'Lost orders on Monday, double charges on Tuesday',
  start(S){ S.ack = 'before'; },
  beats: {
    problem: {h: 'Two bugs, one cause', body: [
      'A consumer reads order events and charges cards. It acknowledges each event **as soon as it reads it**. On Monday a crash lost about 50 orders a day. On Tuesday a developer moved the acknowledgement and customers started getting **charged twice**.',
      'A third team also wants to spread events across consumers at random for speed. Get to: nothing lost, nothing applied twice, never in the wrong order.']},
    observe: {h: 'Acknowledge after processing', body: ['Move the acknowledgement to **after** processing, as Tuesday\'s fix did.'],
      goalText: 'Acknowledge after processing: lose nothing, but see duplicates.',
      goal: (S, M)=> S.ack==='after' && M.lost===0 && M.dup > 0, won: 'A crash after processing but before the ack makes the log deliver the event again: at-least-once.'},
    experiment: {h: 'Random partitions', body: ['Spread events across consumers **at random** instead of by order ID.'],
      goalText: 'With random partitioning, see events for one order applied out of order.',
      goal: (S, M)=> S.part==='random' && M.swapped > 0, won: '"cancelled" can now be processed before "paid" for the same order.'},
    concept: {h: 'At most, at least, effectively once', body: ['Networks and crashes mean a consumer cannot both never lose and never repeat an event on its own. It picks at-least-once and makes repeats harmless.'],
      list: ['Ack before processing: at most once (may lose).', 'Ack after processing: at least once (may repeat).', 'Deduplicate by event ID, or make the effect idempotent: effectively once.', 'Order per key: partition by order ID, or check a version number and ignore older events.']},
    why: {h: 'Why "exactly once" is built, not given', body: ['The crash can come between the charge and the acknowledgement, and no protocol can tell which. Storing processed event IDs in the same transaction as the effect makes a repeat a no-op.'],
      live: (S, M)=> `<p>Now: <b>${M.name}</b>; per day: lost <b>${n0(M.lost)}</b>, applied twice <b>${n0(M.dup)}</b>, out of order <b>${n0(M.swapped)}</b>, wrong final state <b>${n0(M.wrong)}</b>.</p>`},
    challenge: {h: 'Correct, with random spreading', body: ['Keep events spread at **random** and still: lose **nothing**, apply **nothing twice**, and end every order in the **right state**.'],
      goalText: 'Random partitions: no lost events, no duplicates, no wrong final state.',
      goal: (S, M)=> S.part==='random' && M.lost===0 && M.dup===0 && M.wrong===0, won: 'Deduplication by event ID plus a version check: order does not matter any more.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'A consumer acks before processing and then crashes. What happens to the event?', o: ['Redelivered', 'Lost', 'Duplicated'], a: 1},
      {q: 'How do you make at-least-once delivery safe for charges?', o: ['Ack earlier', 'Deduplicate by event ID or idempotency key', 'Use more partitions'], a: 1},
      {q: 'How do you keep one order\'s events in order on Kafka?', o: ['Partition by order ID', 'Random partitions', 'One consumer per event'], a: 0}]},
    takeaway: {h: 'Takeaway', body: ['Acknowledge after processing, make processing idempotent (dedupe or versions), and partition by the key whose order matters.'],
      say: 'Consumers are at-least-once: they ack after committing, store processed event IDs in the same transaction to skip repeats, and events are keyed by order ID so each order stays in sequence.'},
  },
  via: {observe: [['seg', 'ack', 'after']], experiment: [['seg', 'part', 'random']], challenge: [['seg', 'dedupe', true], ['seg', 'version', true]]},
};

/* ---------- Job scheduling ---------- */
OPLAB['job-scheduling'] = {
  lab: 'sched', scene: 'Missed invoices and a midnight stampede',
  start(){},
  beats: {
    problem: {h: 'Cron on one machine', body: [
      'The hourly **billing** job runs from cron on one machine. When that machine is down (patching, crashes, about 4 hours a month), invoices are not sent. At midnight the same machine also starts **10,000** users\' nightly reports at once and the database falls over.',
      'Three machines are available. Billing must run exactly once every hour, and reports must start gently.']},
    observe: {h: 'Cron everywhere', body: ['Run cron on **every** machine so a dead one does not matter.'],
      goalText: 'Run the job on every machine and count duplicate runs.',
      goal: (S, M)=> S.how==='every' && M.dup > 0, won: 'Nothing missed, but customers are billed two or three times an hour.'},
    experiment: {h: 'Take a lock first', body: ['Let every machine try, but run only if it takes a **lock** (a lease) for that hour.'],
      goalText: 'Never miss and never double-run the billing job.',
      goal: (S, M)=> !M.missed && !M.dup, won: 'One machine wins the lock each hour; if it is down another wins.'},
    concept: {h: 'Schedulers that survive machines', body: ['A scheduled job needs three things: someone to trigger it, exactly one runner, and a spread so many jobs do not start at once.'],
      list: ['Leader election or a lock per run gives exactly one trigger.', 'A job queue hands each job to one worker and retries failures.', 'Make jobs idempotent anyway: the run id should make a repeat harmless.', 'Jitter spreads per-user jobs over a window instead of one second.']},
    why: {h: 'Why midnight hurts', body: ['10,000 reports scheduled "at 00:00" all start in the same second. Spreading them over an hour is under 3 a second, which the database barely notices.'],
      live: (S, M)=> `<p>Now: <b>${{one: 'cron on one machine', every: 'cron on every machine', lock: 'cron + a lock', queue: 'a job queue'}[S.how]}</b>, jitter <b>${S.jitter ? 'on' : 'off'}</b>: missed ${M.missed}, duplicates ${n0(M.dup)} a month, reports start at <b>${n0(M.peak)}</b> a second at peak.</p>`},
    challenge: {h: 'Billing and reports, both calm', body: ['Billing never missed and never doubled, **and** the nightly reports starting at under **10** a second.'],
      goalText: 'No missed or duplicate billing runs, reports start under 10 a second.',
      goal: (S, M)=> !M.missed && !M.dup && M.peak < 10, won: 'Exactly one runner per job, and jitter spreads the reports out.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'Cron on three machines with no coordination: what goes wrong?', o: ['Jobs run up to three times', 'Jobs never run', 'Nothing'], a: 0},
      {q: 'What does jitter do for 10,000 nightly jobs?', o: ['Runs them faster', 'Spreads their start times', 'Deduplicates them'], a: 1},
      {q: 'Why make the billing job idempotent even with a lock?', o: ['Locks can expire mid-run, so a repeat must be harmless', 'It is faster', 'Cron requires it'], a: 0}]},
    takeaway: {h: 'Takeaway', body: ['Trigger with a lock or a job queue so each run happens once, make jobs idempotent, and add jitter to anything scheduled per user.'],
      say: 'A scheduler with leader election enqueues each run once with a run ID; workers pull from a queue, jobs are idempotent by run ID, and per-user jobs get random jitter across the window.'},
  },
  via: {observe: [['seg', 'how', 'every']], experiment: [['seg', 'how', 'lock']], challenge: [['seg', 'jitter', true]]},
};

/* ---------- Outbox and CDC ---------- */
OPLAB['outbox-cdc'] = {
  lab: 'outbox', scene: 'The warehouse hears about orders late, and the poller loads the database',
  start(){},
  beats: {
    problem: {h: 'Half a second late, a query every second', body: [
      'Orders write an **outbox** row in the same transaction, and a relay polls the outbox table every second and publishes to the broker. The warehouse wants events within **100 ms**, and the database team wants the polling and "mark as sent" writes gone.',
      'Black Friday will bring **4,000** orders a second. Pick how outbox rows reach the broker.']},
    observe: {h: 'Poll faster', body: ['Poll every **100 ms**.'],
      goalText: 'Poll every 100 ms: lag within 100 ms, but 10 queries a second even when idle.',
      goal: (S, M)=> S.how==='poll' && S.every===100 && M.lag <= 100 && M.queries >= 10, won: 'Faster, but the database now answers ten polling queries a second forever.'},
    experiment: {h: 'More relays for Black Friday', body: ['Raise to **4,000** orders a second and run **3** relays.'],
      goalText: 'With several relays, see events for one order published out of order.',
      goal: (S, M)=> S.relays===3 && M.reorder, won: 'Two relays pick up "paid" and "cancelled" for the same order and race to the broker.'},
    concept: {h: 'Outbox plus a reader', body: ['The outbox makes the event part of the same transaction as the data, so it is never lost. Something must still move it to the broker.'],
      list: ['Polling relay: simple; adds queries, mark-as-sent writes, and half an interval of lag.', 'CDC (Debezium, DMS): reads the database\'s write-ahead log in commit order, no polling.', 'CDC keeps per-row order and needs log retention while the reader is down.', 'Never publish directly after commit (a dual write): a crash in between loses the event.']},
    why: {h: 'Why CDC keeps order', body: ['The write-ahead log is already in commit order. One reader streams it, so events for one order leave in the order the database committed them.'],
      live: (S, M)=> `<p>Now: <b>${S.how==='cdc' ? 'CDC' : `polling every ${ms(S.every)}`}</b>, ${S.relays} relay${S.relays===1 ? '' : 's'}, ${n0(S.rate)} orders a second: lag <b>${ms(M.lag)}</b>, ${n0(M.queries)} polling queries a second, order per order <b>${M.reorder ? 'broken' : 'kept'}</b>.</p>`},
    challenge: {h: 'Fast, quiet and ordered', body: ['At 4,000 orders a second: events within **100 ms**, **no** polling queries, and every order\'s events in order.'],
      goalText: 'Lag at most 100 ms, no polling queries, order kept.',
      goal: (S, M)=> S.rate >= 4000 && M.lag <= 100 && M.queries===0 && !M.reorder, won: 'CDC on the outbox: the database only writes; the log reader publishes in commit order.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'Why write the event to an outbox table in the same transaction?', o: ['Faster commits', 'The event is saved if and only if the order is', 'Brokers need it'], a: 1},
      {q: 'What does CDC read?', o: ['The outbox by polling', 'The database\'s write-ahead log', 'Application logs'], a: 1},
      {q: 'The CDC reader is down for 6 hours. What must the database do?', o: ['Nothing', 'Keep the log since the reader\'s position, which takes disk', 'Stop writes'], a: 1}]},
    takeaway: {h: 'Takeaway', body: ['Use a transactional outbox; read it with CDC for low lag, no polling and per-key order, and monitor how much log the reader holds back.'],
      say: 'Orders write an outbox row in the same transaction; Debezium tails the WAL and publishes to Kafka keyed by order ID, so events are never lost, arrive in commit order, and the database is not polled.'},
  },
  via: {observe: [['seg', 'every', 100]], experiment: [['seg', 'rate', 4000], ['seg', 'relays', 3]], challenge: [['seg', 'how', 'cdc']]},
};

/* ---------- Pub/sub and streams ---------- */
OPLAB.pubsub = {
  lab: 'stream', scene: 'The analytics dashboard is twenty minutes behind on a sale day',
  start(){},
  beats: {
    problem: {h: 'Every service reads every order', body: [
      'An **orders** topic with **4 partitions** gets **3,000** events a second. Email, analytics and stock each read every event as their own consumer group. Analytics handles 300 a second per consumer and is falling further behind every second.',
      'A fraud check is about to join, and the next sale brings **4,500** a second. Make every group keep up.']},
    observe: {h: 'More consumers', body: ['Give analytics **8** consumers.'],
      goalText: 'Give a group more consumers than partitions and see some sit idle.',
      goal: (S, M)=> S.c.analytics > S.parts && M.idle > 0, won: 'Only one consumer per partition reads in a group: the extra four have nothing to do.'},
    experiment: {h: 'More partitions', body: ['Raise the topic to **12** partitions and give analytics **12** consumers.'],
      goalText: 'Give analytics enough partitions and consumers to read at least as fast as events arrive.',
      goal: (S, M)=> S.rate >= 3000 && M.G.some(g=> g.k==='analytics' && g.ok && g.idle===0), won: 'Twelve partitions, twelve readers: 3,600 a second, more than arrives, so the backlog shrinks.'},
    concept: {h: 'Partitions, groups and lag', body: ['A topic is split into partitions. Each consumer group reads every event; inside a group each partition goes to one consumer.'],
      list: ['A group\'s speed = min(consumers, partitions) × speed per consumer.', 'Partitions cap parallelism, so plan them for future peaks.', 'Lag = events written but not yet read by a group: the number to alert on.', 'A new group reads the same events without changing the producer; groups can replay from older offsets.']},
    why: {h: 'Why one group lags and others do not', body: ['Each group reads at its own pace with its own offsets. Email can be current while analytics is minutes behind; neither slows the producer.'],
      live: (S, M)=> `<p>Now: ${S.parts} partitions, <b>${n0(S.rate)}</b> events a second. ${M.G.map(g=> `${g.name}: ${g.active} reading${g.idle ? ` (${g.idle} idle)` : ''}, ${n0(g.cap)}/s, lag ${n0(g.lag)}`).join('; ')}.</p>`},
    challenge: {h: 'Sale day with fraud checks', body: ['Add the **fraud check** service, raise traffic to **4,500** a second, and give every group enough partitions and consumers to read faster than events arrive.'],
      goalText: 'Fraud check added, 4,500 a second or more, every group reading at least as fast as events arrive.',
      goal: (S, M)=> S.fraud && S.rate >= 4500 && M.G.length >= 4 && M.G.every(g=> g.ok), won: 'Sixteen partitions give every group room to scale; the producer never changed.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'A topic has 4 partitions and a group has 8 consumers. How many read?', o: ['8', '4', '1'], a: 1},
      {q: 'How does a new service start reading the orders topic?', o: ['Change the producer', 'Join as a new consumer group', 'Copy the topic'], a: 1},
      {q: 'What metric tells you a group is falling behind?', o: ['Consumer lag', 'Partition count', 'Broker CPU'], a: 0}]},
    takeaway: {h: 'Takeaway', body: ['Size partitions for the peak parallelism any group will need, scale each group up to that, and alert on lag per group.'],
      say: 'Each downstream service is its own consumer group on the orders topic; partitions are sized for the slowest group at peak, consumers scale up to the partition count, and we alert on consumer lag.'},
  },
  via: {observe: [['seg', 'c_analytics', 8]], experiment: [['seg', 'parts', 12], ['seg', 'c_analytics', 12]],
    challenge: [['act', 'fraud'], ['seg', 'parts', 16], ['seg', 'c_analytics', 16], ['seg', 'c_email', 8], ['seg', 'c_stock', 8], ['seg', 'c_fraud', 8], ['range', 'rate', 4500]]},
};

/* ---------- Real-time ---------- */
OPLAB.realtime = {
  lab: 'realtime', scene: 'Live scores for a million fans, and chat on the same app',
  start(S){ S.users = 1e6; },
  beats: {
    problem: {h: 'Two and a half seconds behind', body: [
      'During a final, **1 million** fans watch live scores. The app polls every **5 s**, so a goal shows up about 2.5 s late on average, and the API takes 200,000 polling requests a second.',
      'Product wants goals on screen within **100 ms**, and next season adds **fan chat**. Choose how updates reach the browser.']},
    observe: {h: 'Poll faster', body: ['Poll every **1 s**.'],
      goalText: 'Poll every second with 1 million users and see over 500,000 requests a second.',
      goal: (S, M)=> S.how==='poll' && S.every===1 && S.users===1e6 && M.req > 500000, won: 'Five times the load, still half a second late, and most replies say "nothing new".'},
    experiment: {h: 'Let the server push', body: ['Use **server-sent events**: one long HTTP response the server writes to when the score changes.'],
      goalText: 'Get live scores to 1 million users within 100 ms over plain HTTP.',
      goal: (S, M)=> S.app==='scores' && S.users===1e6 && (S.how==='sse' || S.how==='long') && M.delay <= 100, won: 'Updates arrive as they happen; the cost is a million open connections.'},
    concept: {h: 'Poll, long poll, SSE, WebSocket', body: ['The question is who starts each message, and what is held open.'],
      list: ['Polling: simple; delay is about half the interval; most requests are empty.', 'Long polling: the server holds a request until there is news.', 'SSE: one HTTP response streams server-to-client updates; reconnects built in.', 'WebSocket: one connection, messages both ways.', 'Open connections need servers sized for connections, not requests.']},
    why: {h: 'Why chat wants a WebSocket', body: ['Scores only flow from server to fan, which SSE does well. Chat sends both ways; a WebSocket carries both directions on one connection instead of a stream plus a POST per message.'],
      live: (S, M)=> `<p>Now: <b>${S.app}</b> for ${n0(S.users)} users with <b>${{poll: `polling every ${S.every} s`, long: 'long polling', sse: 'server-sent events', ws: 'WebSockets'}[S.how]}</b>: delay <b>${ms(M.delay)}</b>, ${n0(M.req)} requests a second, ${n0(M.conns)} connections held open, ${M.servers} servers.</p>`},
    challenge: {h: 'Fan chat', body: ['Switch the app to **chat** for **1 million** users and deliver messages **both ways** within **100 ms** on one connection.'],
      goalText: 'Chat, 1 million users, WebSocket, delay at most 100 ms.',
      goal: (S, M)=> S.app==='chat' && S.users===1e6 && S.how==='ws' && M.delay <= 100, won: 'One connection per fan carries messages in both directions as they happen.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'Polling every 5 s: average delay before a user sees a change?', o: ['About 2.5 s', 'About 5 ms', 'About 10 s'], a: 0},
      {q: 'Which suits server-to-client updates only, over plain HTTP?', o: ['Server-sent events', 'UDP', 'Cron'], a: 0},
      {q: 'What do a million WebSocket users cost most?', o: ['CPU per request', 'Open connections and memory per connection', 'DNS lookups'], a: 1}]},
    takeaway: {h: 'Takeaway', body: ['Push instead of poll when delay matters: SSE for one-way updates, WebSockets for two-way, and size servers by open connections.'],
      say: 'Scores go out over SSE behind a fan-out service; chat uses WebSockets through a gateway tier sized for concurrent connections, with pub/sub between gateway nodes.'},
  },
  via: {observe: [['seg', 'every', 1]], experiment: [['seg', 'how', 'sse']], challenge: [['seg', 'app', 'chat'], ['seg', 'how', 'ws']]},
};

/* ---------- Request journeys ---------- */
OPLAB['request-journeys'] = {
  lab: 'journey', scene: 'The payment provider slows down on the busiest evening',
  start(S){ S.j = 'failed'; S.prov = 'ok'; },
  beats: {
    problem: {h: 'Checkout waits on someone else', body: [
      'Every checkout calls an external **payment provider**. Normally it answers in a few hundred milliseconds. On busy evenings about **20%** of its calls hang, and our checkout has no timeout, no retries and no idempotency key.',
      'Follow one payment through the journey and make checkout behave when the provider struggles: almost everyone paid, nobody waiting forever, nobody charged twice.']},
    observe: {h: 'The provider slows down', body: ['Set the provider to **slow**.'],
      goalText: 'With a slow provider and no timeout, see the worst payment wait over 10 s.',
      goal: (S, M)=> S.j==='failed' && S.prov==='slow' && S.to===0 && M.worst > 10000, won: 'Without a timeout a hung call holds the customer, and a worker, until the provider gives up.'},
    experiment: {h: 'Timeouts and retries', body: ['Add a **1 s** timeout and **2** retries.'],
      goalText: 'With retries but no idempotency key, see customers charged twice.',
      goal: (S, M)=> S.j==='failed' && S.retry > 0 && !S.key && M.dupes > 0, won: 'A timed-out call may still have charged the card; the retry charges it again.'},
    concept: {h: 'Calling something that can fail', body: ['Every remote call needs a time limit, a retry policy and a way to make retries safe.'],
      list: ['Timeout: shorter than the user will wait; leaves room for a retry.', 'Retries with backoff: only for timeouts and 5xx.', 'Idempotency key: the provider returns the first result for a repeated key.', 'Circuit breaker: when the provider is down, fail fast instead of piling up waits.']},
    why: {h: 'Why a timeout is not a "no"', body: ['A timeout means "I do not know". The charge may have gone through. Only an idempotency key lets the retry ask "do this once" rather than "do this again".'],
      live: (S, M)=> `<p>Now: provider <b>${S.prov}</b>, timeout <b>${S.to ? ms(S.to) : 'none'}</b>, ${S.retry} retr${S.retry===1 ? 'y' : 'ies'}, key <b>${S.key ? 'on' : 'off'}</b>, breaker <b>${S.breaker ? 'on' : 'off'}</b>: <b>${(M.ok*100).toFixed(1)}%</b> paid, worst wait ${ms(M.worst)}, ${n0(M.dupes)} double charges.</p>`},
    challenge: {h: 'A bad evening, handled', body: ['With the provider **slow**: get **99%** of payments through, keep the worst wait under **5 s**, and charge **nobody** twice.'],
      goalText: 'Slow provider: over 99% paid, worst wait under 5 s, no double charges.',
      goal: (S, M)=> S.j==='failed' && S.prov==='slow' && M.ok > .99 && M.worst < 5000 && M.dupes===0, won: 'Timeout, retries with backoff and an idempotency key: the retry is safe.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'A payment call times out. What do you know?', o: ['It failed', 'Nothing: it may or may not have charged', 'It succeeded'], a: 1},
      {q: 'What makes retrying a payment safe?', o: ['A longer timeout', 'An idempotency key', 'More servers'], a: 1},
      {q: 'The provider is fully down. What stops checkout piling up?', o: ['More retries', 'A circuit breaker that fails fast', 'No timeout'], a: 1}]},
    takeaway: {h: 'Takeaway', body: ['Every external call gets a timeout, bounded retries with backoff, an idempotency key and a circuit breaker.'],
      say: 'Calls to the payment provider have a 1 s timeout, two retries with jittered backoff and an idempotency key per checkout, behind a circuit breaker that fails fast when the provider is down.'},
  },
  via: {observe: [['seg', 'prov', 'slow']], experiment: [['seg', 'to', 1000], ['seg', 'retry', 2]], challenge: [['seg', 'key', true]]},
};

/* ---------- Stream processing windows ---------- */
OPLAB['stream-processing'] = {
  lab: 'window', scene: 'Advertisers dispute the per-minute click counts on their bills',
  start(){},
  beats: {
    problem: {h: 'The bill does not match the phones', body: [
      'Ad clicks are counted in 10-second windows and billed. The counter groups clicks by when they **arrive**. Clicks from phones on trains arrive 5 to 25 s late, and offline phones up to 100 s late, so advertisers\' own logs disagree with our bills.',
      'Finance needs every window right in the end. The live dashboard needs first numbers within **10 seconds**.']},
    observe: {h: 'Count by when it happened', body: ['Group clicks by the time they **happened**, with a **0 s** watermark, and drop late clicks.'],
      goalText: 'Group by event time with a 0 s watermark and see late clicks dropped.',
      goal: (S, M)=> S.basis==='event' && S.wm===0 && S.late==='drop' && M.dropped > 0, won: 'Event time puts clicks in the right window, but closing it at once throws late ones away.'},
    experiment: {h: 'Wait for stragglers', body: ['Set the watermark to **2 minutes**.'],
      goalText: 'Get every window right in the first result, and see the delay it costs.',
      goal: (S, M)=> S.basis==='event' && M.rightFirst===M.N && M.delay > 60, won: 'Right first time, but the dashboard is two minutes behind.'},
    concept: {h: 'Event time, watermarks and late data', body: ['Count by when things happened. A watermark says "I believe all events up to time t have arrived"; a window closes when the watermark passes its end.'],
      list: ['Arrival time is easy but wrong when events are delayed.', 'A short watermark gives fast results that miss stragglers.', 'A long watermark gives right results late.', 'Allowed lateness: emit early, then send corrections when late events arrive.']},
    why: {h: 'Why you cannot have both for free', body: ['Some clicks arrive 100 s late. Any result sooner than that either misses them or must be corrected later. Corrections let the dashboard be fast and the bill be right.'],
      live: (S, M)=> `<p>Now: by <b>${S.basis==='event' ? 'event time' : 'arrival time'}</b>${S.basis==='event' ? `, watermark ${S.wm} s, late clicks ${S.late==='drop' ? 'dropped' : 'corrected'}` : ''}: right at first <b>${M.rightFirst} of ${M.N}</b>, right after corrections <b>${M.rightFinal} of ${M.N}</b>, first result after <b>${ms(M.delay*1000)}</b>, ${M.dropped} dropped.</p>`},
    challenge: {h: 'Fast dashboard, correct bill', body: ['Get **every** window right in the end, with first results within **10 seconds**.'],
      goalText: 'Every window right after corrections, first results within 10 s.',
      goal: (S, M)=> S.basis==='event' && M.rightFinal===M.N && M.delay <= 10, won: 'A short watermark for the dashboard and corrections for late clicks keep the bill exact.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'Why is counting by arrival time wrong for mobile clicks?', o: ['Phones send fake times', 'Late clicks land in the wrong window', 'It is slower'], a: 1},
      {q: 'What does a longer watermark trade?', o: ['Accuracy for speed', 'Speed of first results for accuracy', 'Nothing'], a: 1},
      {q: 'How do you get fast and correct?', o: ['Drop late events', 'Emit early, then send corrections for late events', 'Count twice'], a: 1}]},
    takeaway: {h: 'Takeaway', body: ['Window by event time, pick a watermark for the latency you need, and allow late updates so the final numbers are right.'],
      say: 'In Flink I window clicks by event time with a short bounded-out-of-orderness watermark for the live view and allowed lateness that emits corrections, so billing totals are exact.'},
  },
  via: {observe: [['seg', 'basis', 'event']], experiment: [['seg', 'wm', 120]], challenge: [['seg', 'wm', 5], ['seg', 'late', 'update']]},
};
