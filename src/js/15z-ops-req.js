/* 15z-ops-req.js: Operate it scenarios for the Requests and Capacity chapters (API styles, HTTP, HTTP versions,
   proxies, sync vs async, queueing, connection pools, estimates). Each runs on the chapter's own lab through
   15y-oplab.js; goals read the lab's model. */
import { OPLAB, opN0 as n0 } from './15y-oplab.js';


/* ---------- API styles ---------- */
OPLAB['api-styles'] = {
  lab: 'apistyle', scene: 'The My orders screen takes a second on rural mobile networks',
  start(S){ S.rtt = 300; },
  beats: {
    problem: {h: 'Support tickets from the countryside', body: [
      'The phone app\'s **My orders** screen shows your name and photo plus your last 10 orders. It calls the REST API: one call for you, one for your orders, then one per product.',
      'Customers on slow rural networks (about **300 ms** per round trip) say it takes over a second to appear. The web team is happy with the same API. Find out why the phone suffers and fix it without breaking the web.']},
    observe: {h: 'One endpoint for the screen', body: [
      'Count the round trips REST needs now. Then try a **screen endpoint** (a backend for the frontend, BFF) that returns exactly what this screen shows in one reply.'],
      goalText: 'On the 300 ms network, load the screen with the BFF in a single round trip.',
      goal: (S, M)=> S.way==='bff' && S.rtt===300 && M.trips===1, won: 'One round trip instead of three: on a slow network that is most of the wait.'},
    experiment: {h: 'GraphQL, the naive way', body: [
      'The web team prefers one flexible API over a BFF per app. Switch to **GraphQL** without a batching loader and look at the database queries.'],
      goalText: 'Make one GraphQL screen fire more than 10 database queries.',
      goal: (S, M)=> S.way==='gql' && M.queries > 10, won: 'Each order\'s product is resolved on its own: the N+1 query problem, now hidden behind one request.'},
    concept: {h: 'Round trips, fields and queries', body: [
      'An API style decides three costs: how many **round trips** the client makes, how many **bytes** it downloads that it never shows, and how many **queries** the server runs.'],
      list: ['REST resources: simple and cacheable, but a screen often needs several calls in a row.', 'A BFF endpoint: one call shaped for one screen; one more service to own per client.', 'GraphQL: the client asks for exactly its fields in one call; needs a batching loader (DataLoader) or it runs one query per item.', 'gRPC: compact binary messages between services; browsers need a proxy to speak it.']},
    why: {h: 'Why the phone, not the web, suffered', body: [
      'Each dependent call waits a full round trip. Three trips cost 90 ms on office Wi‑Fi but 900 ms at 300 ms per trip. The server work and download are small next to that.'],
      live: (S, M)=> `<p>Now: <b>${M.trips}</b> round trip${M.trips===1 ? '' : 's'}, <b>${M.queries}</b> database queries, <b>${Math.round(M.waste*100)}%</b> of downloaded bytes unused, screen ready in <b>${n0(M.total)} ms</b>.</p>`},
    challenge: {h: 'One API for web and phone', body: [
      'Product decides on **GraphQL** for every client. On the 300 ms network the screen must be ready in under **400 ms**, run at most **3** database queries and waste under **5%** of its bytes.'],
      goalText: 'GraphQL on the 300 ms network: under 400 ms, at most 3 queries, under 5% unused bytes.',
      goal: (S, M)=> S.way==='gql' && S.rtt===300 && M.total < 400 && M.queries <= 3 && M.waste < .05, won: 'A batching loader turns 12 queries into 3 and keeps GraphQL\'s single round trip.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'A screen needs 3 dependent REST calls on a 300 ms network. Roughly how long before the data is all there?', o: ['About 300 ms', 'About 900 ms', 'About 30 ms'], a: 1},
      {q: 'A GraphQL query for 10 orders runs 12 database queries. What fixes it?', o: ['A bigger database', 'A batching loader that fetches all products in one query', 'Switching to HTTP/1.1'], a: 1},
      {q: 'What is the main cost of a BFF per client?', o: ['More round trips', 'Another service to build and run for each app', 'It cannot use JSON'], a: 1}]},
    takeaway: {h: 'Takeaway', body: ['On slow networks count round trips first; shape replies to the screen (BFF or GraphQL), and batch the server\'s queries so one request does not become N+1.'],
      say: 'For mobile I avoid chains of REST calls: either a BFF endpoint per screen or GraphQL with a DataLoader, so the client makes one round trip and the server batches its queries.'},
  },
  via: {observe: [['seg', 'way', 'bff']], experiment: [['seg', 'way', 'gql']], challenge: [['seg', 'loader', true]]},
};

/* ---------- HTTP APIs ---------- */
OPLAB['http-apis'] = {
  lab: 'http', scene: 'A partner\'s retry script created duplicate products',
  start(S){ S.method = 'POST'; S.path = '/products'; S.auth = 'admin'; },
  beats: {
    problem: {h: 'Two lamps where there should be one', body: [
      'A supplier syncs its catalogue into our shop with a script. When our API was slow last night, the script timed out and **sent the same create again**. The shop now lists duplicate products.',
      'They also complain the API is "random": sometimes 401, sometimes 403, sometimes 404, and their script retries all of them. Work out what each request means so the contract can say what to retry.']},
    observe: {h: 'Replay the retry', body: [
      'The request is set up as the script sends it: **POST /products** with the admin token. Press **Send** twice, as the timed-out script did.'],
      goalText: 'Send the same create twice and get two new products.',
      goal: S=> S.posts >= 2, won: 'POST creates a new thing every time: a blind retry makes a copy.'},
    experiment: {h: 'A request that is safe to repeat', body: [
      'Now update product 42 with **PUT** and send it twice. Read the replies and the "Safe to send twice" number.'],
      goalText: 'Send the same PUT /products/42 twice, both 200 OK.',
      goal: S=> S.sent.length >= 2 && S.sent.slice(0, 2).every(x=> x.line==='PUT /products/42' && x.code===200), won: 'PUT sets the product to exactly this body; doing it twice leaves the same result. That is idempotent.'},
    concept: {h: 'Methods and status codes are a contract', body: [
      'Clients decide whether to retry from the **method** and the **status code**. Get them right and every client can handle failure the same way.'],
      list: ['GET, PUT and DELETE are idempotent: repeating them leaves the same state. POST is not.', 'For POST, accept an **Idempotency-Key** header and return the first result for a repeated key.', '4xx means the caller must change the request: never retry it unchanged.', '5xx and timeouts may be retried, with backoff, but only when the request is idempotent or carries a key.']},
    why: {h: 'Why 401, 403 and 404 differ', body: [
      '**401**: we do not know who you are (fix the token). **403**: we know you, and you may not do this (fix permissions). **404**: the request is fine, the thing is not there. **400**: the body is wrong. None of these succeed if repeated unchanged.'],
      live: (S, M)=> `<p>This request now: <b>${M.code} ${M.text}</b>. Safe to send twice: <b>${M.idem ? 'yes' : 'no'}</b>. Codes seen so far: <b>${Object.keys(S.seen).sort().join(', ') || 'none'}</b>.</p>`},
    challenge: {h: 'Write the partner\'s error table', body: [
      'Produce each client error the partner\'s script must stop retrying: **400** (bad body), **401** (no token), **403** (not allowed) and **404** (no such product).'],
      goalText: 'See 400, 401, 403 and 404 from the API.',
      goal: S=> S.seen[400] && S.seen[401] && S.seen[403] && S.seen[404], won: 'Each 4xx names who must fix what. The contract can now say: retry only 5xx and timeouts, with an Idempotency-Key on POST.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'A POST to create an order times out. What makes a retry safe?', o: ['Sending it as GET', 'An Idempotency-Key header the server remembers', 'Waiting one second'], a: 1},
      {q: 'The token is valid but the user is a shopper, not an admin. Which code?', o: ['401', '403', '404'], a: 1},
      {q: 'Which reply should a client retry with backoff?', o: ['400 Bad Request', '503 Service Unavailable', '404 Not Found'], a: 1}]},
    takeaway: {h: 'Takeaway', body: ['Use methods and status codes as the retry contract: idempotent methods and 5xx may be retried, 4xx never unchanged, and POST needs an idempotency key.'],
      say: 'I make creates retry-safe with an Idempotency-Key, return 401 vs 403 vs 404 precisely, and tell clients to retry only timeouts and 5xx with backoff.'},
  },
  via: {observe: [['act', 'send'], ['act', 'send']], experiment: [['seg', 'method', 'PUT'], ['seg', 'path', '/products/42'], ['act', 'send'], ['act', 'send']],
    challenge: [['seg', 'body', 'bad'], ['act', 'send'], ['seg', 'body', 'valid'], ['seg', 'auth', 'none'], ['act', 'send'], ['seg', 'auth', 'user'], ['act', 'send'], ['seg', 'method', 'GET'], ['seg', 'path', '/products/999'], ['act', 'send']]},
};

/* ---------- HTTP/1.1, HTTP/2 and HTTP/3 ---------- */
OPLAB['http-versions'] = {
  lab: 'httpver', scene: 'Launching the shop in a market where most users are on lossy phones',
  start(S){ S.files = 10; S.rtt = 10; },
  beats: {
    problem: {h: 'Fine in the office', body: [
      'The product page loads in about 0.1 s from the office: 10 files, 10 ms away, no loss. Next month the shop launches in a market where most customers are **150 ms** away on phones that lose **2%** of packets, and the page will show **150** small product images.',
      'The CDN can serve HTTP/1.1, HTTP/2 and HTTP/3. Decide what to turn on, with numbers.']},
    observe: {h: 'Many files, far away', body: ['Set **150 files** and **150 ms**. Compare HTTP/1.1 with HTTP/2.'],
      goalText: 'With 150 files at 150 ms, see HTTP/2 beat HTTP/1.1 by more than a second.',
      goal: (S, M)=> S.files===150 && S.rtt===150 && M.v1 - M.v2 > 1000, won: 'HTTP/1.1 sends one request at a time per connection; HTTP/2 sends them all at once on one.'},
    experiment: {h: 'Now lose some packets', body: ['Keep 150 files at 150 ms and turn on **2% loss**. Look at HTTP/2 again.'],
      goalText: 'Find a lossy setting where HTTP/2 is slower than HTTP/1.1.',
      goal: (S, M)=> S.loss > 0 && M.v2 > M.v1, won: 'One lost TCP packet stalls every stream on the single HTTP/2 connection: head-of-line blocking.'},
    concept: {h: 'What each version fixes', body: ['Each HTTP version removes a waiting problem the previous one had.'],
      list: ['HTTP/1.1: one request at a time per connection; browsers open about 6.', 'HTTP/2: many streams on one TCP connection; a lost packet stalls them all.', 'HTTP/3: streams on QUIC over UDP; a loss stalls only its own stream, and setup takes one round trip.', 'Fewer, smaller files help every version.']},
    why: {h: 'Why loss hurts HTTP/2 most', body: ['TCP delivers bytes in order. When one packet is lost, everything after it waits for the resend, and on HTTP/2 that is every file. QUIC orders each stream on its own.'],
      live: (S, M)=> `<p>Now: HTTP/1.1 <b>${n0(M.v1)} ms</b>, HTTP/2 <b>${n0(M.v2)} ms</b>, HTTP/3 <b>${n0(M.v3)} ms</b>, ${M.losses} packets lost.</p>`},
    challenge: {h: 'Under a second for the launch market', body: [
      'At **150 ms** and **2% loss** on the users\' **20 Mbit/s** phones, get the product page under **1 second** with the fastest protocol, still showing at least **60** product images.'],
      goalText: '150 ms, 2% loss, 20 Mbit/s or less, at least 60 files, fastest version under 1 s.',
      goal: (S, M)=> S.rtt===150 && S.loss===.02 && S.bw <= 20 && S.files >= 60 && Math.min(M.v1, M.v2, M.v3) < 1000, won: 'HTTP/3 plus fewer files: protocol and page weight both matter.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'Why can HTTP/2 be slower than HTTP/1.1 on a lossy link?', o: ['It uses more bytes', 'A lost packet stalls all streams on its one TCP connection', 'It has no compression'], a: 1},
      {q: 'What does HTTP/3 run on?', o: ['TCP', 'QUIC over UDP', 'WebSocket'], a: 1},
      {q: 'At 150 ms per round trip, which helps every HTTP version?', o: ['Fewer, bundled files', 'More connections', 'Longer cookies'], a: 0}]},
    takeaway: {h: 'Takeaway', body: ['Turn on HTTP/2 and HTTP/3 at the edge; HTTP/3 matters most on lossy mobile links. Still cut the number of files: round trips cost most when far away.'],
      say: 'I serve HTTP/2 and HTTP/3 from the CDN; HTTP/3 avoids TCP head-of-line blocking on lossy mobile networks, and I keep the critical path to few files.'},
  },
  via: {observe: [['seg', 'files', 150], ['seg', 'rtt', 150]], experiment: [['seg', 'loss', .02]], challenge: [['seg', 'files', 60]]},
};

/* ---------- Proxies ---------- */
OPLAB.proxies = {
  lab: 'proxy', scene: 'A store app that tops out at 25 requests a second on phones',
  start(){},
  beats: {
    problem: {h: 'Idle CPU, full workers', body: [
      'The app server has **50 worker threads** and each request needs only **20 ms** of work. Yet at about **25 requests a second** from phones, new requests queue and time out, and the CPU graph is nearly flat.',
      'Black Friday will bring **10,000 requests a second**, and security requires TLS everywhere. Find what holds the workers and fix it without buying 400 servers.']},
    observe: {h: 'Same app, fast clients', body: ['Switch the clients to **10 ms** (office Wi‑Fi) and look at how long each request holds a worker.'],
      goalText: 'With 10 ms clients, see the same app serve over 1,000 requests a second.',
      goal: (S, M)=> S.slow===10 && M.cap > 1000, won: 'The app was never slow: slow phones kept each worker busy while they downloaded the reply.'},
    experiment: {h: 'Let a proxy wait for the phone', body: ['Back to **2 s** phones. Turn on **buffering** in a reverse proxy in front of the app.'],
      goalText: 'With 2 s clients, buffering lifts the app past 2,000 requests a second.',
      goal: (S, M)=> S.slow===2000 && S.buffer && M.cap > 2000, won: 'The proxy takes the reply in 1 ms and spoon-feeds the phone from its event loop; the worker is free again.'},
    concept: {h: 'Reverse and forward proxies', body: ['A **reverse proxy** stands in front of your servers and works for them; a **forward proxy** stands in front of clients and works for them.'],
      list: ['Reverse proxy: buffering, TLS termination, caching, compression, load balancing.', 'Buffering frees app workers from slow clients.', 'TLS termination moves handshakes and encryption off the app.', 'A cache answers repeated requests without the app.', 'Forward proxy: a company\'s outbound gateway for filtering and auditing.']},
    why: {h: 'Why workers were stuck', body: ['A worker that writes straight to the client stays busy until the client has received every byte. For a phone that takes about 2 s, so 50 workers manage about 25 requests a second whatever the CPU.'],
      live: (S, M)=> `<p>Now each request holds a worker for <b>${n0(M.hold)} ms</b>; the setup serves up to <b>${n0(M.cap)}</b> requests a second.</p>`},
    challenge: {h: 'Black Friday with TLS', body: ['Serve **10,000 requests a second** from **2 s** phones with **TLS on**, on the same 50 workers.'],
      goalText: '2 s clients, TLS on, at least 10,000 requests a second.',
      goal: (S, M)=> S.slow===2000 && S.tls && M.cap >= 10000, won: 'Buffering, TLS at the proxy and a 90% cache hit rate: the app sees only the misses.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'Fifty workers, 20 ms of work, 2 s client downloads, no proxy. About how many requests a second?', o: ['About 25', 'About 2,500', 'About 50,000'], a: 0},
      {q: 'Which proxy feature frees workers from slow clients?', o: ['Compression', 'Response buffering', 'A forward proxy'], a: 1},
      {q: 'Who does a forward proxy work for?', o: ['The servers', 'The clients behind it', 'The DNS'], a: 1}]},
    takeaway: {h: 'Takeaway', body: ['Put a buffering reverse proxy in front of app servers; terminate TLS and cache there. Measure how long a request holds a worker, not only its CPU time.'],
      say: 'I put a reverse proxy such as nginx or Envoy in front: it buffers slow clients, terminates TLS and caches, so app workers spend only their real work time on each request.'},
  },
  via: {observe: [['seg', 'slow', 10]], experiment: [['seg', 'slow', 2000], ['seg', 'buffer', true]], challenge: [['seg', 'tls', true], ['seg', 'cache', .9]]},
};

/* ---------- Sync vs async ---------- */
OPLAB['sync-async'] = {
  lab: 'syncasync', scene: 'An email provider outage took checkout down',
  start(){},
  beats: {
    problem: {h: 'Friday, 14:00: no orders', body: [
      'Checkout calls four services and waits for each: **payment**, **stock**, **email** (the receipt) and **stats**. On Friday the email provider was down for an hour, and checkout failed for everyone.',
      'Redesign which calls checkout waits for, so a receipt service can never stop people buying, and nobody is told they paid when they did not.']},
    observe: {h: 'Replay the outage', body: ['Mark **email as down** with checkout still waiting for it.'],
      goalText: 'Break email while checkout waits for it and see checkout fail.',
      goal: (S, M)=> S.emailDown && S.m.email==='sync' && M.up < .5, won: 'A synchronous call makes its availability part of yours: email down, checkout down.'},
    experiment: {h: 'Queue the wrong thing', body: ['Someone suggests queueing **payment** too, "to make checkout fast". Try it.'],
      goalText: 'Queue the payment call and see checkout stop being honest.',
      goal: (S, M)=> S.m.pay==='async' && !M.correct, won: 'Checkout would say "paid" before payment is known. Some calls must be waited for.'},
    concept: {h: 'Wait for what the answer needs', body: ['A call belongs in the request only if the reply to the user depends on its result. Everything else can go on a queue and happen after the reply.'],
      list: ['Synchronous: adds its time and multiplies its availability into yours.', 'Asynchronous: costs a fast queue write; the work happens later and retries on failure.', 'Wait for payment and stock (the answer depends on them).', 'Queue the receipt email and the stats.', 'Calls you do wait for can run in parallel.']},
    why: {h: 'Why availabilities multiply', body: ['If checkout needs four services, all four must be up at once: 99.9% × 99.9% × 99.5% × 99.9% is lower than any one of them. A queued call only needs the queue to be up.'],
      live: (S, M)=> `<p>Checkout now replies in <b>${n0(M.reply)} ms</b>, works <b>${(M.up*100).toFixed(1)}%</b> of the time, honest about payment: <b>${M.correct ? 'yes' : 'no'}</b>${M.queued ? ', with work waiting in the queue' : ''}.</p>`},
    challenge: {h: 'Checkout that survives Friday', body: ['With **email still down**, make checkout work over **99%** of the time, reply in under **400 ms**, and stay **honest** about payment.'],
      goalText: 'Email down: checkout up over 99%, under 400 ms, honest about payment.',
      goal: (S, M)=> S.emailDown && M.up > .99 && M.reply < 400 && M.correct, won: 'Payment and stock waited for, email and stats queued: receipts go out when the provider is back.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'Which call should checkout queue rather than wait for?', o: ['Charging the card', 'Sending the receipt email', 'Reserving stock'], a: 1},
      {q: 'Checkout waits for 3 services each up 99.9%. Roughly how available is checkout?', o: ['99.9%', 'About 99.7%', '100%'], a: 1},
      {q: 'What happens to queued emails while the provider is down?', o: ['They are lost', 'They wait and are sent when it recovers', 'Checkout fails'], a: 1}]},
    takeaway: {h: 'Takeaway', body: ['Wait only for calls whose result the user\'s answer depends on; queue the rest so their outages and slowness stay out of the request.'],
      say: 'In checkout I call payment and inventory synchronously, in parallel, and publish an OrderPlaced event; email and analytics consume it, so their outages never block a purchase.'},
  },
  via: {observe: [['seg', 'emailDown', true]], experiment: [['seg', 'm_pay', 'async']], challenge: [['seg', 'm_pay', 'sync'], ['seg', 'm_email', 'async'], ['seg', 'm_stats', 'async']]},
};

/* ---------- Capacity and queueing ---------- */
OPLAB.capacity = {
  lab: 'little', scene: 'The search service is already slow, and traffic is about to grow',
  start(S){ S.rate = 150; S.c = 8; },
  beats: {
    problem: {h: 'Slow at 94% busy', body: [
      'The search service runs **8 workers**; each search takes **50 ms**. At **150 searches a second** its p95 is about 350 ms, far over the **200 ms** target. The CPU is not even full.',
      'Next week a campaign adds 10 to 20% more traffic, and the busy season later brings **250 a second**. Work out how many workers you need, using the queueing maths rather than a guess.']},
    observe: {h: 'Add the campaign traffic', body: ['Raise the rate to **170 a second** and watch the queue.'],
      goalText: 'Push arrivals to 170 a second or more and see utilisation reach 100%.',
      goal: (S, M)=> S.rate >= 170 && M.rho >= 1, won: 'More work arrives than the workers can finish: the queue grows without limit.'},
    experiment: {h: 'Find the knee', body: ['Back at **150 a second**, add workers until the p95 falls under **200 ms**. Note how little utilisation you have to give up.'],
      goalText: 'At 150 a second or more, get p95 under 200 ms.',
      goal: (S, M)=> S.rate >= 150 && M.rho < 1 && M.p95 < .2, won: 'From 94% busy to about 63% and the p95 drops from about 350 ms to about 150 ms, barely more than the work itself.'},
    concept: {h: 'Utilisation and the queue', body: ['Waiting time explodes as utilisation nears 100%, long before the workers are "full".'],
      list: ['Utilisation ρ = arrival rate × work time ÷ workers.', 'Little\'s law: requests in the system L = arrival rate × time in the system.', 'Near ρ = 1 small traffic increases cause huge queues.', 'Plan for ρ around 70 to 80% to keep the tail short.']},
    why: {h: 'Why 94% busy was already too much', body: ['Arrivals are random. At high utilisation, bursts find every worker busy and wait for one to free up; the time a search spends queueing becomes most of its p95.'],
      live: (S, M)=> `<p>Now: <b>${S.c}</b> workers, utilisation <b>${Math.round(M.rho*100)}%</b>, p95 <b>${M.p95 < Infinity ? n0(M.p95*1000)+' ms' : 'unbounded'}</b>, about <b>${M.L==null || !isFinite(M.L) ? 'ever more' : M.L.toFixed(1)}</b> searches in the system.</p>`},
    challenge: {h: 'Busy season, on a budget', body: ['Serve **250 searches a second** with p95 under **160 ms**, using no more than **16** workers.'],
      goalText: '250 a second, p95 under 160 ms, at most 16 workers.',
      goal: (S, M)=> S.rate >= 250 && S.c <= 16 && M.rho < 1 && M.p95 < .16, won: 'Sized from the formula: 16 workers at 78% keeps the tail tight.'},
    test: {h: 'Test yourself', quiz: [
      {q: '200 requests a second of 50 ms work on 10 workers. Utilisation?', o: ['50%', '100%', '20%'], a: 1},
      {q: 'Little\'s law: 100 requests a second, each in the system 0.2 s. How many are inside at once?', o: ['20', '500', '0.002'], a: 0},
      {q: 'Why plan for about 75% busy instead of 95%?', o: ['Licences cost less', 'Near 100% the queue and p95 grow sharply with small bursts', 'CPUs overheat'], a: 1}]},
    takeaway: {h: 'Takeaway', body: ['Size from arrival rate × work time, keep utilisation around 75%, and use Little\'s law to check how many requests are in flight.'],
      say: 'I size workers from rate times service time, aim for about 70 to 80% utilisation so p95 stays near the work time, and treat anything near 100% as overload.'},
  },
  via: {observe: [['range', 'rate', 170]], experiment: [['range', 'rate', 150], ['seg', 'c', 12]], challenge: [['range', 'rate', 250], ['seg', 'c', 16]]},
};

/* ---------- Connection pooling ---------- */
OPLAB['connection-pooling'] = {
  lab: 'pool', scene: 'A campaign will scale the app from 4 to 20 servers; PostgreSQL allows 100 connections',
  start(){},
  beats: {
    problem: {h: 'The database is the bouncer', body: [
      'Four app servers open a new PostgreSQL connection for every request. Today\'s **1,500 requests a second** work. The campaign plan: **20 app servers** and **6,000 requests a second**.',
      'PostgreSQL allows **100** connections, and each costs about 10 MB of memory and 10 ms to open. Plan the connections before the campaign, not during it.']},
    observe: {h: 'Push without a pool', body: ['Raise traffic to **8,000 a second** with every request opening its own connection.'],
      goalText: 'Without a pool, push traffic until PostgreSQL refuses connections.',
      goal: (S, M)=> S.mode==='none' && M.err > 0, won: '"too many clients": short connections still overlap, and at this rate more than 100 are open at once.'},
    experiment: {h: 'Pool on each app server', body: ['Turn on a **pool** of 10 connections per app server and bring traffic to **5,000 a second**.'],
      goalText: 'With pools on 4 app servers, 5,000 a second or more with no errors and at most 40 connections.',
      goal: (S, M)=> S.mode==='pool' && S.apps===4 && S.rate >= 5000 && M.err===0 && M.conns <= 40, won: 'Forty long-lived connections serve thousands of requests: no 10 ms connect per request.'},
    concept: {h: 'Pools and poolers', body: ['A pool keeps connections open and lends them to requests. A **pooler** such as PgBouncer sits between many apps and the database and shares a small number of real connections.'],
      list: ['Connections in use ≈ rate × time each is held (Little\'s law).', 'Per-app pools add up: apps × pool size must stay under the database limit.', 'PgBouncer in transaction mode lends a real connection only for one transaction.', 'More connections than cores rarely makes a database faster.']},
    why: {h: 'Why scaling the app can break the database', body: ['Each app server brings its own pool. Twenty servers with pools of 10 ask for 200 connections from a database that allows 100, even when the traffic would fit.'],
      live: (S, M)=> `<p>Now: <b>${S.apps}</b> app servers, <b>${n0(M.conns)}</b> database connections wanted of 100, query p95 <b>${Math.round(M.p95)} ms</b>, <b>${(M.err*100).toFixed(1)}%</b> failing${M.why ? ` (${M.why})` : ''}.</p>`},
    challenge: {h: 'Campaign day', body: ['Run **20 app servers** at **6,000 requests a second** with no errors and query p95 under **20 ms**.'],
      goalText: '20 app servers, 6,000 a second or more, no errors, p95 under 20 ms.',
      goal: (S, M)=> S.apps===20 && S.rate >= 6000 && M.err===0 && M.p95 < 20, won: 'A pooler shares a few real connections among all twenty servers.'},
    test: {h: 'Test yourself', quiz: [
      {q: '5,000 requests a second, each holding a connection for 15 ms. How many connections are in use?', o: ['About 75', 'About 5,000', 'About 15'], a: 0},
      {q: '20 app servers each with a pool of 10, database limit 100. What happens?', o: ['Fine, pools are lazy', 'The pools together ask for 200 and the database refuses', 'The database adds memory'], a: 1},
      {q: 'What does PgBouncer in transaction mode change?', o: ['It caches query results', 'Many clients share a few real connections, each lent for one transaction', 'It shards the database'], a: 1}]},
    takeaway: {h: 'Takeaway', body: ['Pool connections in every app, check that all pools together fit the database limit, and put a pooler in front when the app tier scales out.'],
      say: 'Each service uses a small pool, the sum stays under max_connections, and when the app tier autoscales I put PgBouncer in transaction mode in front so the database sees a fixed number of connections.'},
  },
  via: {observe: [['range', 'rate', 8000]], experiment: [['seg', 'mode', 'pool'], ['range', 'rate', 5000]], challenge: [['seg', 'apps', 20], ['range', 'rate', 6000], ['seg', 'mode', 'bouncer']]},
};

/* ---------- Latency and estimates ---------- */
OPLAB.latency = {
  lab: 'estimate', scene: 'A photo-sharing app\'s plan says "a million requests a second"',
  start(S){ S.size = 200000; },
  beats: {
    problem: {h: 'Check the plan', body: [
      'A photo-sharing startup has **10 million** daily users and plans for **100 million**. Each person makes about **10 writes a day** (photos, likes, comments) and reads ten times as much. A photo is **200 KB**.',
      'The plan claims 1 million requests a second and a server budget for 150 machines. Redo the sums out loud before anyone signs.']},
    observe: {h: 'Grow to 100 million', body: ['Set **100 million** people a day and read the peak requests a second and app servers.'],
      goalText: 'With 100 million people a day, see the peak pass 300,000 requests a second.',
      goal: (S, M)=> S.dau===1e8 && M.peak > 300000, won: 'Around 380,000 a second at the busiest hour: big, but not a million.'},
    experiment: {h: 'Photos become videos', body: ['Product wants short **videos** instead of photos. Change the size of one write and watch storage a year.'],
      goalText: 'With 5 MB writes, see storage pass 1 exabyte (1,000 PB) a year.',
      goal: (S, M)=> S.size===5e6 && M.kept > 1e18, won: 'Storage, not requests, becomes the expensive part. Videos go to object storage, not the database.'},
    concept: {h: 'The sums interviewers expect', body: ['Turn people into requests a second, servers and bytes, rounding hard and saying each step.'],
      list: ['A day has about 100,000 seconds (86,400).', 'Writes a second = people × writes each ÷ 86,400.', 'Reads = writes × read ratio; peak = average × busiest-hour factor.', 'Storage a year = writes a day × size × 365 × copies.']},
    why: {h: 'Why the plan was off', body: ['The plan multiplied users by actions and forgot to divide by the seconds in a day, then added a safety factor on top. Order-of-magnitude errors like that buy the wrong hardware.'],
      live: (S, M)=> `<p>Now: <b>${n0(M.peak)}</b> requests a second at peak, <b>${n0(M.servers)}</b> app servers, <b>${(M.kept/1e15).toLocaleString('en', {maximumFractionDigits: 1})} PB</b> stored a year with 3 copies.</p>`},
    challenge: {h: 'Fit the server budget', body: ['At **100 million** people a day, keep the read ratio at 10 or more and fit the peak into at most **100** app servers. You may change how many writes each person makes (for example batching likes into one write) or how spiky the busiest hour is.'],
      goalText: '100 million people a day, read ratio at least 10, at most 100 app servers.',
      goal: (S, M)=> S.dau===1e8 && S.ratio >= 10 && M.servers <= 100, won: 'Fewer, batched writes shrink every number downstream.'},
    test: {h: 'Test yourself', quiz: [
      {q: '1 million people make 10 writes a day each. About how many writes a second?', o: ['About 115', 'About 10,000', 'About 1 million'], a: 0},
      {q: 'Average 10,000 requests a second, busiest hour 3× average. Plan for?', o: ['10,000', '30,000', '3,000'], a: 1},
      {q: '1 million 200 KB photos a day, 3 copies. Storage a year?', o: ['About 220 TB', 'About 2 TB', 'About 22 PB'], a: 0}]},
    takeaway: {h: 'Takeaway', body: ['Do the sums aloud: per-second rates from per-day numbers, peak from average, storage from size × copies × days. Then look for the assumption that moves the result most.'],
      say: 'With 100 million daily users at 10 writes each that is about 11,600 writes a second, 116,000 reads at a 10× ratio, roughly 380,000 at a 3× peak; I would then check storage, which videos make dominant.'},
  },
  via: {observe: [['seg', 'dau', 1e8]], experiment: [['seg', 'size', 5e6]], challenge: [['range', 'acts', 3]]},
};

/* ---------- Handshakes and connection management ---------- */
OPLAB.handshakes = {
  lab: 'handshake', scene: 'Checkout is slow for shoppers in a far region',
  start(S){ Object.assign(S, {rtt: 150, loss: .01, proto: 'tls12', ka: 'off', tix: 'off', zr: 'off', term: 'origin', pool: 0, hops: 4, who: 'cold'}); },
  beats: {
    problem: {h: 'Slow checkout, far away', body: [
      'The shop opened in a new region. Phones there are **150 ms** (one round trip) from the servers, and the mobile network loses about **1%** of packets.',
      'Their checkout page takes about **800 ms** to show its first byte, while the app spends only 120 ms building it. Everything runs on **TCP + TLS 1.2**, ends TLS at the origin, and opens a new connection for every request. Product wants returning shoppers under **300 ms** and first visits under **500 ms**, with no risk to payments.']},
    observe: {h: 'Stop shaking hands for every request', body: [
      'Turn **keep-alive** on and look at the **next request** of the visit (POST /pay).'],
      goalText: 'Make the next request reuse the open connection, with no setup at all.',
      goal: (S, M)=> S.who==='next' && M.reused, won: 'One handshake per visit instead of one per request. But the first request of every visit still pays for all of it.'},
    experiment: {h: 'Shake hands near the shopper', body: [
      'Some office networks block UDP, so those shoppers stay on **TCP + TLS 1.3**. Move where TLS ends to an **edge near users** and give the edge enough **pooled connections** to the origin.'],
      goalText: 'On TCP + TLS 1.3, get a first visit under 500 ms.',
      goal: (S, M)=> S.proto==='tls13' && M.cold < 500, won: 'The handshakes now cross 10 ms, not 150 ms, and the long link only carries requests on connections that are already open.'},
    concept: {h: 'Where the round trips go', body: [
      'Every connection setup costs round trips, and far from the servers a round trip costs more than the work.'],
      list: ['TCP: 1 round trip. TLS 1.2: 2 more, TLS 1.3: 1 more, QUIC: transport and TLS together in 1.',
        'A session ticket resumes a session; with 0-RTT the first request rides in the first flight.',
        'Keep-alive and pools reuse connections, so most requests pay no setup at all.',
        'Ending TLS at an edge makes the handshakes short; pooled connections carry requests across the long link.',
        '0-RTT early data can be replayed: only safe, idempotent requests may use it.']},
    why: {h: 'Why a returning shopper is still slow', body: [
      'A ticket lets a returning shopper skip the certificate exchange, but over TCP it still waits for the TCP handshake, and without early data the request waits for the TLS round trip too.'],
      live: (S, M)=> `<p>Now: first visit <b>${n0(M.cold)} ms</b>, returning visitor <b>${n0(M.back)} ms</b>, next request <b>${n0(M.next)} ms</b>; the origin does <b>${n0(M.originHs)}</b> handshakes a second; replay test: <b>${M.replay ? 'charged twice' : 'charged once'}</b>.</p>`},
    challenge: {h: 'Fast for returning shoppers, safe for payments', body: [
      'Get a **returning visitor under 300 ms** and a **first visit under 500 ms**, at 150 ms away. Try **HTTP/3**, **session tickets** and **0-RTT**.',
      'Careful: the replay test copies a shopper\'s first flight and sends it again. It must still charge the card **once**.'],
      goalText: 'Returning visitor under 300 ms, first visit under 500 ms, replay test charges once.',
      goal: (S, M)=> S.rtt===150 && M.back < 300 && M.cold < 500 && !M.replay,
      won: 'QUIC resumes with the request in its first packet, and 0-RTT is limited to GET, so a replayed POST /pay gets 425 Too Early.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'How many round trips before the first byte on a cold TCP + TLS 1.2 connection?', o: ['2', '3', '4'], a: 2},
      {q: 'Why must POST /pay not be sent as 0-RTT early data?', o: ['It is too large', 'Early data can be replayed, so the payment could be charged twice', 'QUIC cannot carry POST requests'], a: 1},
      {q: 'TLS ends at the edge, but first visits are still slow and the origin does hundreds of handshakes a second. What is missing?', o: ['A bigger certificate', 'Enough pooled connections from the edge to the origin', 'A faster database'], a: 1},
      {q: 'What does keep-alive save?', o: ['The handshakes for every later request on the same connection', 'The server\'s work', 'DNS lookups'], a: 0}]},
    takeaway: {h: 'Takeaway', body: ['Count round trips, then remove them: reuse connections, resume sessions, shake hands near the user, pool the long haul, and allow 0-RTT only where a replay is harmless.'],
      say: 'For a far region I end TLS 1.3 or QUIC at an edge near users, keep connections alive and pool the edge-to-origin connections, so most requests pay one short round trip. Returning visitors resume with 0-RTT, but only for idempotent GETs; anything that changes state gets 425 Too Early and waits for the full handshake.'},
  },
  via: {observe: [['seg', 'ka', 'on'], ['seg', 'who', 'next']], experiment: [['seg', 'proto', 'tls13'], ['seg', 'term', 'edge'], ['seg', 'pool', 200]], challenge: [['seg', 'proto', 'h3'], ['seg', 'tix', 'on'], ['seg', 'zr', 'get']]},
};
