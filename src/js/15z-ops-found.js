/* 15z-ops-found.js: Operate it scenarios for the foundation chapters (servers, networks, protocols).
   Each runs on the chapter's own lab (15f-labs-found.js) through 15y-oplab.js. Goals read the lab's model. */
import { OPLAB } from './15y-oplab.js';

/* ---------- DNS ---------- */
OPLAB.dns = {
  lab: 'dns', scene: 'Saturday: moving shop.example.com to a new data centre',
  start(S){ S.ttl = 86400; },
  beats: {
    problem: {h: 'The lease ends at 18:00', body: [
      'The shop\'s old data centre closes on Saturday at 18:00. The plan on the wall says: point **shop.example.com** at the new server at 09:00, switch the old one off at 10:00.',
      'Nobody has looked at the DNS record in years. Its TTL is **1 day**. Before anyone flips a switch, find out what that TTL does to the plan.']},
    observe: {h: 'Change the record and watch', body: [
      'Press **Change the record now** with the TTL as it is. Watch the dots: each one is a group of users, and the clock shows time since the change.'],
      goalText: 'Start the move with the 1-day TTL and see most users still sent to the old server.',
      goal: (S, M)=> S.phase==='moving' && S.ttl===86400 && M.old > 0.5, won: 'Resolvers cached the old address for a day, so the change reaches them only as their copies expire.'},
    experiment: {h: 'Try a shorter TTL', body: [
      'Pick a **5 minute** TTL and run the move again. Compare how long it takes until every user is on the new server.',
      'Notice the cost on the numbers: with a short TTL more lookups miss the cache, so the average lookup and the queries to our DNS go up.'],
      goalText: 'Finish a whole move with a TTL of 5 minutes or less.',
      goal: S=> S.phase==='done' && S.ttl <= 300, won: 'Everyone followed within one TTL.'},
    concept: {h: 'TTL: how long others may trust the answer', body: [
      'A TTL tells every resolver how long it may reuse the answer without asking again. A change only reaches a user once their cached copy expires.'],
      list: ['A change takes up to **one TTL** to reach everyone.', 'Lowering the TTL only helps once the **old** TTL has run out, so lower it a day ahead.', 'Keep the old server answering for **one full TTL** after the change.', 'Raise the TTL again afterwards: long TTLs make lookups fast and cheap.']},
    why: {h: 'Why the old server must stay up', body: [
      'Until a resolver\'s copy expires it keeps sending users to the old address. Switching that server off early turns those users\' requests into errors, not into visits to the new server.'],
      live: (S, M)=> `<p>Right now: TTL <b>${S.ttl>=3600 ? Math.round(S.ttl/3600)+' h' : Math.round(S.ttl/60)+' min'}</b>, <b>${Math.round(M.old*100)}%</b> of users still on the old address, average lookup <b>${M.avg.toFixed(1)} ms</b>.</p>`},
    challenge: {h: 'Run Saturday safely', body: [
      'Do the real move: a TTL of **10 minutes or less**, change the record, wait until everyone has followed, then switch the old server off. Not one request may fail.'],
      goalText: 'Finish the move, switch the old server off, zero failed requests, TTL at most 10 minutes.',
      goal: S=> S.phase==='done' && !S.oldOn && S.failed===0 && S.ttl <= 600, won: 'Moved with no errors.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'The record\'s TTL is 1 day. You lower it to 5 minutes at 09:00 and change the address at 09:05. When can you be sure everyone follows?', o: ['By 09:10', 'Only after the old 1-day copies expire, around 09:00 the next day', 'Immediately'], a: 1},
      {q: 'Why not keep a 30 second TTL forever?', o: ['Browsers ignore short TTLs', 'Most lookups miss the cache: slower for users and more load on our DNS', 'It breaks HTTPS'], a: 1},
      {q: 'When is it safe to switch the old server off?', o: ['Right after changing the record', 'One full TTL after the change', 'When the new server is warm'], a: 1}]},
    takeaway: {h: 'Takeaway', body: ['Plan DNS moves around the TTL: lower it a full TTL ahead, change, wait a TTL, then switch off and raise it again.'],
      say: 'Before a planned move I lower the TTL at least one old TTL ahead, change the record, keep the old server up for one TTL, and raise the TTL again afterwards.'},
  },
  via: {observe: [['act', 'move']], experiment: [['seg', 'ttl', 300], ['act', 'move'], ['wait', 8000]], challenge: [['seg', 'ttl', 300], ['act', 'move'], ['wait', 8000], ['act', 'off']]},
};

/* ---------- Clients, servers and tiers ---------- */
OPLAB['client-server'] = {
  lab: 'tiers', scene: 'A flash sale on a shop that runs on one machine',
  start(S){ S.rps = 600; },
  beats: {
    problem: {h: 'The sale starts at noon', body: [
      'The whole shop (web server, application code and database) runs on **one 4-core machine**. It handles 600 requests a second today.',
      'Marketing expects twice that during tomorrow\'s flash sale. Your job: find where it breaks, and lay it out so the sale survives within a budget.']},
    observe: {h: 'Push the sale traffic', body: ['Raise the traffic to the expected **1,200 requests a second** and watch the bars: every role shares the same four cores.'],
      goalText: 'On one machine at 1,200 requests a second or more, see requests fail.',
      goal: (S, M)=> S.layout==='one' && S.rps >= 1200 && M.err > 0, won: 'One box tops out near 800 a second; the rest fail.'},
    experiment: {h: 'Stop the app sending files', body: ['60% of requests are static files (images, scripts). Right now the application code sends them at 1.5 ms of CPU each. Let the **web server** send them instead and compare what one machine can serve.'],
      goalText: 'With the web server sending static files, lift one machine past 950 requests a second.',
      goal: (S, M)=> S.layout==='one' && S.files==='web' && M.cap > 950, won: 'Cheap work moved to the part built for it: about 20% more from the same box.'},
    concept: {h: 'Tiers', body: ['Splitting a system into **tiers** (web, application, database) lets each one get the machines it needs and scale on its own.'],
      list: ['The **web tier** is cheap per request: files, TLS, routing.', 'The **app tier** does the expensive work and scales out by adding servers.', 'The **database** is usually the last tier to scale, so keep needless work off it.', 'Capacity of a tier = its cores × 1,000 ms ÷ the CPU each request needs there.']},
    why: {h: 'Why the split helps', body: ['On one box, a spike in any role starves the others. Separate tiers fail one at a time and you can add servers only where the bar is red.'],
      live: (S, M)=> `<p>Busiest now: <b>${M.worst.k}</b> at <b>${Math.round(M.worst.util*100)}%</b>. Most it can serve: <b>${Math.round(M.cap).toLocaleString('en')}</b> a second.</p>`},
    challenge: {h: 'Sale day, on budget', body: ['Plan for **3,500 requests a second** with no errors and every tier under **80%**, for at most **$800 a month**. Use separate tiers.'],
      goalText: 'Separate tiers, 3,500 requests a second or more, no errors, every tier under 80%, at most $800 a month.',
      goal: (S, M)=> S.layout==='split' && S.rps >= 3500 && M.err===0 && M.T.every(t=> t.util < .8) && M.cost <= 800, won: 'Sale-ready, and it costs less than buying more app servers.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'One machine fails at 800 requests a second. What is the cheapest first fix here?', o: ['A bigger database', 'Let the web server send static files', 'Add a second identical machine with no load balancer'], a: 1},
      {q: 'Four app servers at 90% busy. Which tier do you scale?', o: ['The web tier', 'The app tier', 'All of them equally'], a: 1},
      {q: 'Why does adding app servers stop helping at some point?', o: ['The database becomes the busiest tier', 'Browsers limit connections', 'Static files get slower'], a: 0}]},
    takeaway: {h: 'Takeaway', body: ['Find the busiest tier, move cheap work to the tier built for it, and scale only the tier that is red.'],
      say: 'I would split web, app and database tiers, keep static files off the app servers, size each tier from its CPU per request, and watch for the database becoming the next bottleneck.'},
  },
  via: {observe: [['range', 'rps', 1200]], experiment: [['seg', 'files', 'web']], challenge: [['seg', 'layout', 'split'], ['seg', 'apps', 4], ['range', 'rps', 3500]]},
};

/* ---------- Inside a server ---------- */
OPLAB['inside-a-server'] = {
  lab: 'threads', scene: 'Checkout waits 300 ms on a payment provider',
  start(S){ S.io = 300; },
  beats: {
    problem: {h: 'Checkout is stuck at 33 a second', body: [
      'Each checkout uses only **2 ms of CPU** but waits **300 ms** for the payment provider. The server runs a pool of **10 threads**.',
      'It serves about 33 checkouts a second while the CPU is almost idle. The sale needs **2,000 a second** from this one 4-core server.']},
    observe: {h: 'More threads', body: ['Give the pool **50 threads**. Watch requests in progress and CPU busy.'],
      goalText: 'Run 50 threads and see throughput rise while the CPU stays mostly idle.',
      goal: (S, M)=> S.model==='pool' && S.T===50 && M.cpuUse < .2, won: 'Each thread spends almost all its time waiting, so more threads mean more checkouts.'},
    experiment: {h: 'Then lots of threads', body: ['Try **8,000** threads. Every thread reserves memory for its stack.'],
      goalText: 'Run 8,000 threads and run out of memory.',
      goal: (S, M)=> S.T===8000 && !M.memOk, won: 'Threads are not free: each one holds about 1 MB of stack.'},
    concept: {h: 'Threads or an event loop', body: ['A server does two kinds of work: **CPU** (computing) and **waiting** (network, disk). Threads hide waiting by having many in flight; an **event loop** never waits at all.'],
      list: ['Thread pool: capacity ≈ threads ÷ (CPU + waiting time).', 'Cores cap everything: capacity ≤ cores ÷ CPU per request.', 'Event loop: one core per process handles thousands of waits, as long as nothing blocks it.', 'CPU-heavy work is capped by cores whatever the model.']},
    why: {h: 'Why waiting dominates', body: ['With 2 ms of CPU and 300 ms of waiting, a thread is busy 0.7% of the time. The limit is how many requests you can keep waiting at once, not the CPU.'],
      live: (S, M)=> `<p>Now: <b>${Math.round(M.cap).toLocaleString('en')}</b> a second, held back by <b>${M.by || (S.model==='loop' ? 'the event loop' : 'threads')}</b>, CPU <b>${Math.round(M.cpuUse*100)}%</b> busy, memory <b>${M.memOk ? 'fits' : 'exhausted'}</b>.</p>`},
    challenge: {h: '2,000 a second, light on memory', body: ['Reach **2,000 checkouts a second** with the 300 ms wait, using no more than **300 MB** for stacks and processes. Threads alone would need 1,000 of them.'],
      goalText: '2,000 a second with 300 ms waits, memory for threads or processes at most 300 MB.',
      goal: (S, M)=> S.io===300 && M.cap >= 1990 && M.memOk && M.mem <= 300, won: 'Event loops on every core: the waiting costs almost nothing.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'A request uses 2 ms CPU and waits 300 ms. With 10 threads, roughly how many a second?', o: ['About 33', 'About 500', 'About 2,000'], a: 0},
      {q: 'What limits a server whose requests need 20 ms of CPU each on 4 cores?', o: ['Threads', 'Cores: at most 200 a second', 'Memory'], a: 1},
      {q: 'What breaks an event loop?', o: ['Many open connections', 'Blocking code, such as a synchronous database call', 'Fast requests'], a: 1}]},
    takeaway: {h: 'Takeaway', body: ['Measure CPU time and waiting time per request; waiting-heavy work wants many cheap waits (an event loop per core), CPU-heavy work wants more cores.'],
      say: 'For I/O-bound endpoints I use an async event loop per core so waiting costs no thread; for CPU-bound work I size by cores, because no threading model gets past cores divided by CPU per request.'},
  },
  via: {observe: [['seg', 'T', 50]], experiment: [['seg', 'T', 8000]], challenge: [['seg', 'model', 'loop'], ['seg', 'procs', 4]]},
};

/* ---------- Networking ---------- */
OPLAB.networking = {
  lab: 'packets', scene: 'A photo app on mobile, and a proxy in front of the database',
  start(){},
  beats: {
    problem: {h: 'Two complaints in one week', body: [
      'Users on trains say photo uploads crawl. Separately, the database proxy logs **"cannot assign requested address"** at peak, when it holds 40,000 connections to one database.',
      'Both come from how the network moves data: packets, headers, loss and ports.']},
    observe: {h: 'An upload on a poor link', body: ['Send a **5 MB** photo over a **poor mobile** link (5% loss). Count the packets and how many are sent again.'],
      goalText: 'Send a 5 MB message over a 5% lossy link and see more than 100 packets resent.',
      goal: (S, M)=> S.size===5000000 && S.loss===.05 && M.resent > 100, won: 'Thousands of packets; every lost one is sent again and holds the stream up.'},
    experiment: {h: 'Tiny messages', body: ['Now send small **200-byte** messages, like chat pings. Look at what share of the bytes are headers.'],
      goalText: 'Find a message size where headers are more than 20% of what is sent.',
      goal: (S, M)=> M.over > .2, won: 'Every packet pays the same header cost, so tiny messages waste a lot of it.'},
    concept: {h: 'Packets, headers and ports', body: ['Data travels in packets of at most about 1,460 bytes, each with its own headers. A connection is identified by source IP and port, destination IP and port.'],
      list: ['Headers cost a fixed ~58 bytes a packet on the wire.', 'A lost packet is resent: sends per packet = 1 ÷ (1 − loss).', 'One source IP to one destination IP and port has about 28,000 ephemeral ports by default.', 'Reusing connections (pooling, keep-alive) avoids running out of ports.']},
    why: {h: 'Why the proxy fails at 40,000', body: ['Each connection from the proxy to the same database address needs its own source port. Linux hands out ports 32,768 to 60,999 by default, so one IP runs out near 28,000 connections.'],
      live: (S, M)=> `<p>Now: <b>${S.conns.toLocaleString('en')}</b> connections need ports; <b>${M.ports.toLocaleString('en')}</b> available${M.out ? ', so new connections fail' : ''}.</p>`},
    challenge: {h: 'Fix the proxy without another IP', body: ['Open **40,000** connections from the proxy to the database. The network team will not give the proxy a second IP. Make it work.'],
      goalText: '40,000 connections from one IP, with no port exhaustion.',
      goal: (S, M)=> S.conns===40000 && S.ips===1 && !M.out, won: 'Reusing connections instead of opening new ones keeps the port count down.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'On a 5% lossy link, about how many sends does each packet take?', o: ['1.05', '1.5', '5'], a: 0},
      {q: 'Why are many tiny messages wasteful?', o: ['They are encrypted twice', 'Each packet carries the same headers, so headers are a big share', 'Routers drop them'], a: 1},
      {q: 'A proxy fails near 28,000 connections to one database. Most likely cause?', o: ['Database CPU', 'Out of ephemeral ports for that destination', 'DNS'], a: 1}]},
    takeaway: {h: 'Takeaway', body: ['Batch small messages, expect resends on mobile, and reuse connections so one machine never runs out of ports.'],
      say: 'Behind a proxy I pool and reuse connections to the database; one source IP has only about 28,000 ephemeral ports per destination, so opening a connection per request will hit that limit.'},
  },
  via: {observe: [['seg', 'size', 5000000], ['seg', 'loss', .05]], experiment: [['seg', 'size', 200]], challenge: [['seg', 'conns', 40000], ['seg', 'reuse', true]]},
};

/* ---------- The life of a request ---------- */
OPLAB['request-lifecycle'] = {
  lab: 'lifecycle', scene: 'Sydney users wait over a second for the home page',
  start(S){ S.where = 'world'; },
  beats: {
    problem: {h: 'Fast at home, slow in Sydney', body: [
      'The site runs in one region in North America. The team in the same city sees the page in under 200 ms. Users in **Sydney** report well over a second on their first visit.',
      'Find where the time goes before anyone buys bigger servers.']},
    observe: {h: 'The same page next door', body: ['Switch the visitor to the **same city** as the servers and compare the bars. Then come back to Sydney.'],
      goalText: 'Load the page as a visitor in the same city.',
      goal: S=> S.where==='city', won: 'Same servers, same work: the difference is distance times round trips.'},
    experiment: {h: 'Cut round trips', body: ['Back on the other side of the world, turn on **TLS 1.3**, a **reused connection** and a **cached DNS** answer. Count the round trips.'],
      goalText: 'From the other side of the world, get down to 2 round trips.',
      goal: (S, M)=> S.where==='world' && M.trips <= 2, won: 'A returning visitor skips DNS, TCP and most of TLS.'},
    concept: {h: 'Latency is round trips × distance', body: ['A page load is a chain: find the address (DNS), open the line (TCP, TLS), ask, work, fetch files, paint. Far away, every round trip costs a long round-trip time.'],
      list: ['DNS: one trip to the resolver unless cached.', 'TCP: one round trip; TLS 1.2 two more, TLS 1.3 one.', 'Reused connections skip TCP and TLS.', 'Serving near the user (a region or CDN close by) shrinks every round trip.']},
    why: {h: 'Why bigger servers would not help', body: ['Most of the time is on the network, not in the server. Halving server time saves milliseconds; moving closer saves hundreds.'],
      live: (S, M)=> `<p>Now: <b>${M.total} ms</b>, <b>${M.trips}</b> round trips of <b>${M.rtt} ms</b>, server work <b>${M.srv} ms</b>.</p>`},
    challenge: {h: 'A first visit from Sydney', body: ['A **first visit** (DNS not cached, new connection, cache miss) from the other side of the world, on screen in under **200 ms**.'],
      goalText: 'First visit from the other side of the world under 200 ms (DNS miss, new connection, cache miss).',
      goal: (S, M)=> S.where==='world' && S.dns==='miss' && S.conn==='new' && S.cache==='miss' && M.total < 200, won: 'Serving close to the user beats every protocol trick for a first visit.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'Round-trip time is 250 ms. How long do TCP and TLS 1.3 take before the request can be sent?', o: ['250 ms', '500 ms', '750 ms'], a: 1},
      {q: 'Which helps a first visit from far away most?', o: ['A faster database', 'Serving from a region or edge near the user', 'Bigger app servers'], a: 1},
      {q: 'What does a reused connection save?', o: ['The DNS lookup only', 'The TCP and TLS handshakes', 'The server\'s work'], a: 1}]},
    takeaway: {h: 'Takeaway', body: ['Count round trips and multiply by distance: cut trips (TLS 1.3, reuse, caching) and cut distance (serve near users).'],
      say: 'I break page load into DNS, connect, TLS, request, server time and assets; far-away users are dominated by round trips, so I reduce trips and serve from close to the user.'},
  },
  via: {observe: [['seg', 'where', 'city']], experiment: [['seg', 'where', 'world'], ['seg', 'tls', '1.3'], ['seg', 'conn', 'reused'], ['seg', 'dns', 'hit']], challenge: [['seg', 'dns', 'miss'], ['seg', 'conn', 'new'], ['seg', 'region', 'near']]},
};

/* ---------- TCP, UDP, QUIC and TLS ---------- */
OPLAB.transport = {
  lab: 'transport', scene: 'Calls glitch and the app is slow on a far, lossy mobile link',
  start(S){ S.rtt = 250; S.loss = .03; },
  beats: {
    problem: {h: 'A support line on bad mobile', body: [
      'Field engineers use the app 250 ms from the servers over a link that loses **3%** of packets. They complain about two things: the app\'s first screen is slow, and the voice line to support breaks up.',
      'Everything runs over **TCP with TLS 1.2** today.']},
    observe: {h: 'Upgrade TLS', body: ['Switch to **TCP + TLS 1.3**. Watch the first byte and the voice glitches.'],
      goalText: 'On TCP + TLS 1.3, see voice glitches stay above 10%.',
      goal: (S, M)=> S.proto==='tcp13' && M.glitch > .1, won: 'The first byte got faster, but voice did not: TCP still makes every packet wait for a lost one.'},
    experiment: {h: 'Plain UDP for voice', body: ['Try **UDP**. A late voice packet is useless, so dropping it is better than waiting for it.'],
      goalText: 'Get voice glitches under 5% with UDP.',
      goal: (S, M)=> S.proto==='udp' && M.glitch < .05, won: 'No waiting in line: lost packets are just gaps. But plain UDP here is not encrypted; real voice adds its own encryption (SRTP).'},
    concept: {h: 'Choosing a transport', body: ['TCP gives an ordered, reliable stream; one lost packet holds up everything behind it. UDP just sends. QUIC builds reliable streams on UDP with TLS 1.3 built in.'],
      list: ['Set-up round trips: TCP + TLS 1.2 = 3, TCP + TLS 1.3 = 2, QUIC = 1, QUIC resuming = 0.', 'Live voice and video prefer loss over delay: UDP-based media with its own encryption.', 'Request/response data wants reliability: TCP or QUIC.', 'QUIC 0-RTT resumption is fast but its early data can be replayed: only for safe requests.']},
    why: {h: 'Why waiting hurts voice', body: ['A resent packet arrives about one round trip late. At 250 ms that misses the 150 ms play-out buffer, and on TCP every packet behind it waits too.'],
      live: (S, M)=> `<p>Now: first byte <b>${M.ttfb} ms</b>, <b>${M.setup}</b> set-up round trips, voice glitches <b>${Math.round(M.glitch*100)}%</b>, ${M.encrypted ? 'encrypted' : 'not encrypted'}.</p>`},
    challenge: {h: 'A fast, encrypted first screen', body: ['For the app\'s API, get the **first byte under 300 ms** at 250 ms away, **encrypted**. (Voice stays on its own UDP media path.)'],
      goalText: 'Encrypted, first byte under 300 ms at 250 ms round-trip time.',
      goal: (S, M)=> S.rtt===250 && M.encrypted && M.ttfb < 300, won: 'QUIC resuming a recent session sends the request in its first flight.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'How many round trips before the first request on TCP + TLS 1.2?', o: ['1', '2', '3'], a: 2},
      {q: 'Why is TCP a poor fit for live voice on a lossy link?', o: ['It is not encrypted', 'A lost packet holds up the ones behind it until it is resent', 'It uses too much bandwidth'], a: 1},
      {q: 'Which requests may use 0-RTT early data?', o: ['Any request', 'Only safe, idempotent ones, because early data can be replayed', 'Only uploads'], a: 1}]},
    takeaway: {h: 'Takeaway', body: ['Match the transport to the job: reliable streams for data, loss-tolerant UDP media for live voice, and the fewest set-up round trips you can safely use.'],
      say: 'For APIs far from users I prefer TLS 1.3 or QUIC to cut set-up round trips, with 0-RTT only for idempotent requests; real-time voice goes over UDP-based media with its own encryption, because late packets are worse than lost ones.'},
  },
  via: {observe: [['seg', 'proto', 'tcp13']], experiment: [['seg', 'proto', 'udp']], challenge: [['seg', 'proto', 'quic0']]},
};
