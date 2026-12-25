import {
  SD_LIVE,
  kAt,
  kBars,
  kDiff,
  kDots,
  kFail,
  kFailCard,
  kKeep,
  kMs,
  kP99,
  kPart,
  kPlay,
  kRow,
  kStats,
  kWater
} from "./c.GKRD336J.js";
import "./c.U432LIH7.js";
import {
  SD_CONCEPTS
} from "./c.XIOUYJ5G.js";
import "./c.SYNBFMHN.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.heavy.53.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "request-journeys": { "learn": { "idea": ["Every feature you will design is made of a few kinds of trip. Learn them once, in both directions, and an interview design becomes a matter of choosing which trips each feature needs and where each could fail.", "**Read**: the request goes in, a cache (optional) or the database answers, the response comes back. **Write**: the change is committed, and if others must hear about it, the announcement is committed with it (an **outbox**). **Asynchronous**: the request records a job and returns at once; a worker does the work later. **Real-time**: the server sends a message down a connection the client keeps open. **Failed**: a part stops answering, and timeouts, retries with idempotency keys and circuit breakers decide what the user sees.", "Parts drawn as **optional**, like the CDN and the cache, make journeys faster and cheaper but are not needed for them to be correct. Everything else on a journey's path is required: if it is down, that journey fails unless you planned for it."], "flow_title": "Five journeys", "flow": [{ "t": "Read", "d": "cache first, then the database; response back the same way" }, { "t": "Write", "d": "commit the change and its event together" }, { "t": "Async", "d": "record the job, reply 202, let a worker do it" }, { "t": "Real-time", "d": "push down an open connection" }, { "t": "Failed", "d": "timeout, retry safely, fail fast" }], "key": [{ "term": "Request and response", "means": "The two directions of every trip. A response retraces the request's path back to the caller, through every part it passed." }, { "term": "Optional component", "means": "A part that improves speed or cost but is not needed for correctness, such as a cache or a CDN. The journey still works without it." }, { "term": "Transactional outbox", "means": "Writing an event to an outbox table in the same transaction as the change it describes, so a relay can publish it later. Nothing is announced that was not saved, and nothing saved goes unannounced." }, { "term": "Change data capture (CDC)", "means": "Reading the database's own change log to publish what was committed, instead of polling a table. Debezium is a well-known tool." }, { "term": "202 Accepted", "means": 'An HTTP status meaning "I have taken this on but not finished it". Used with a job ID for asynchronous work.' }, { "term": "Idempotency key", "means": "A unique key sent with a request so that repeating it has the same effect as sending it once." }, { "term": "Circuit breaker", "means": "A switch in front of a failing dependency that stops calling it for a while and fails at once, then lets a trial call through." }], "numbers": ["A response retraces the request's path: on an **80 ms** round trip, about **40 ms** each way, before any server work.", "A cache read takes well under **1 ms**; an indexed database read a few milliseconds.", "Load balancers commonly close idle requests after about **60 seconds** (the AWS Application Load Balancer default).", "An outbox relay that polls every **100 ms** to **1 s** delays events by half that on average; log-based CDC usually adds tens to hundreds of milliseconds."], "how_intro": "The five journeys on the left. Press Watch it to replay one.", "how": [{ "title": "The read journey", "text": ["Request: phone, load balancer, API, cache. On a hit the cache answers; on a miss the API reads the database and writes the answer back to the cache for the next reader.", "Response: the same path in reverse. Most of the user's wait is the network, which is why the CDN (for files) and the cache (for data) matter so much, even though both are optional."], "sim": "live" }, { "title": "The write journey, with an outbox", "text": ["The change and an outbox row commit in one transaction, then the response goes back. A relay publishes outbox rows to the queue and marks them sent.", "If anything dies in between, the row is still there and is published on the next pass. Delivery is at least once, so every consumer must handle a duplicate."], "sim": "live" }, { "title": "The asynchronous journey", "text": ["The request records a job, queues it and returns **202 Accepted** with a job ID in milliseconds. A worker does the long work and stores the result.", "The client learns the outcome by polling a status URL, or by a push, WebSocket message or webhook."], "sim": "live" }, { "title": "The real-time journey", "text": ["Clients keep a WebSocket open to a gateway. A new message is saved, published on a channel, received by the gateway that holds the recipient's connection, and pushed down it.", "The response direction is a push, not a reply. Saving first means an offline user can catch up when they reconnect."], "sim": "live" }, { "title": "The failed journey", "text": ["A dependency hangs. A timeout bounds the wait; a retry after a backoff, with the same idempotency key, recovers without doing the work twice.", "When the dependency is down, a circuit breaker stops calling it and answers at once with a clear error, keeping the user informed and our servers free."], "sim": "live" }], "choose": [{ "q": "An order must trigger a confirmation email and a stock update. How do you make sure the event is never lost?", "option": [{ "name": "Commit the order, then publish the event from the API", "grade": "Weak", "text": "Two separate writes. A crash, deploy or broker hiccup between them leaves an order nobody hears about." }, { "name": "Publish the event first, then commit the order", "grade": "Weak", "text": "Now a failed commit announces an order that does not exist." }, { "name": "Write an outbox row in the same transaction and let a relay publish it", "grade": "Strong", "text": "The event exists exactly when the order does. Delivery is at least once, so consumers must ignore duplicates.", "sim": "live" }] }, { "q": "Users ask for a report that takes about two minutes to build. How should the API respond?", "option": [{ "name": "Build it inside the request and return it", "grade": "Weak", "text": "Load balancers and phones cut long requests, and a server thread is held the whole time.", "sim": "live" }, { "name": "Accept the job, return 202 with a job ID, and notify when ready", "grade": "Strong", "text": "The request is fast, the work can retry on failure, and the user is told when it is done.", "sim": "live" }] }, { "q": "The payment provider sometimes hangs. What do you put around the call?", "option": [{ "name": "Nothing: payments are important, so always wait", "grade": "Weak", "text": "Users and server threads wait until something else gives up, and the outage spreads to us.", "sim": "live" }, { "name": "Retries, three times, as fast as possible", "grade": "Weak", "text": "Without a key, a timed-out call that went through gets charged again; fast retries also pile load on a struggling provider." }, { "name": "A short timeout, one or two retries with backoff and an idempotency key, behind a circuit breaker", "grade": "Strong", "text": "Waits are bounded, retries are safe, and a full outage fails fast with a clear message.", "sim": "live" }] }], "tradeoffs": [{ "choice": "Announcing a write", "pick": "transactional outbox (or CDC)", "over": "publishing after the commit", "why": "Never loses an event. The cost is a relay to run and at-least-once delivery that consumers must handle." }, { "choice": "Long work", "pick": "202 Accepted with a job and a worker", "over": "doing it inside the request", "why": "Fast responses and retryable work, at the cost of a status API and a way to notify the user." }, { "choice": "Server-to-client messages", "pick": "WebSockets", "over": "polling", "why": "Instant delivery without empty requests; the cost is holding a connection per online user." }], "related": ["url-shortener", "chat", "notifications", "payments"], "interview": { "when": ["When asked to walk through a design: trace one read and one write end to end, both directions.", "When a feature changes data that other services must know about: say outbox or CDC.", "When anything takes longer than a second or two: say job, 202 and notification.", "When a third party appears on the path: say timeout, retry with an idempotency key, circuit breaker."], "say": [{ "weak": "The user creates an order and we send an event to Kafka.", "strong": "The API writes the order and an outbox row in one transaction and returns 201; a relay, or Debezium reading the write-ahead log, publishes OrderPlaced to Kafka at least once, and the email and stock consumers dedupe by order ID." }, { "weak": "We call the payment API.", "strong": "We call the provider with a 1-second timeout and one retry after a 100 ms backoff, always with the order's idempotency key, behind a circuit breaker; if it is open we save the order as unpaid and tell the user to retry." }], "traps": ["Describing only the request and forgetting the response, or where the response could fail.", "Publishing an event after committing and calling it reliable.", "Holding a request open for a long job.", "Retrying payment calls without an idempotency key."] }, "check": [{ "q": "Why is a cache drawn as an optional part of the read journey?", "options": ["It is rarely used", "The journey is still correct without it, only slower and heavier on the database", "It only works for writes"], "answer": 1, "why": "A cache holds copies. Losing it costs speed and load, not correctness." }, { "q": "What does a transactional outbox guarantee?", "options": ["Every event is delivered exactly once", "An event exists if and only if the change it describes was committed", "Events are delivered in under 1 ms"], "answer": 1, "why": "The event is written in the same transaction as the change. Delivery afterwards is at least once." }, { "q": "What should an API return for a job that takes three minutes?", "options": ["200 OK after three minutes", "202 Accepted with a job ID straight away", "500 so the client retries"], "answer": 1, "why": "202 says the work was taken on; the client follows the job ID or waits to be notified." }, { "q": "In the real-time journey, how does the server reach a phone that did not ask?", "options": ["It opens a new connection to the phone", "It pushes down the WebSocket the phone keeps open", "It cannot"], "answer": 1, "why": "Phones usually cannot accept incoming connections, so they keep one open to the server." }, { "q": "What makes a payment retry after a timeout safe?", "options": ["Waiting longer before retrying", "Sending the same idempotency key, so the provider returns the first result", "Retrying from a different server"], "answer": 1, "why": "The first call may have succeeded. The key lets the provider recognise the repeat." }] }, "sim": [{ "id": "live", "title": "Request journeys, live", "live": "request-journeys", "intro": "One click on “Buy” crosses the whole shop: who you are, the prices, the stock, the payment, the order, the mail. Here you follow orders from stop to stop and write down where the time goes.", "outro": "You read the time bill, moved the mail out of the way, asked three services at once, and stopped waiting for a payment that hangs. Now plan the journey yourself.", "step": [{ "from": "client", "to": "cdn", "msg": "One click", "kind": "how it works", "t": "Seven stops in a row", "say": "The order goes from stop to stop, and at each one it waits for the answer. At the end the buyer sees “thank you”, after half a second. No single stop seems slow.", "idea": "A click is the sum of its stops.", "panel": "bill" }, { "from": "client", "to": "cdn", "msg": "Look at the bill", "kind": "insight", "t": "Which piece is worth your time?", "say": "Making the prices twice as fast is a week of work and saves 13 ms. The mail alone takes 140 ms, and the payment even more. The bill tells you where to begin.", "idea": "First measure, then begin with the biggest piece.", "panel": "steps" }, { "from": "client", "to": "cdn", "msg": "The mail can wait", "kind": "solution", "t": "Out of the way", "say": "The buyer does not need the mail before “thank you”. The order service puts a note into a queue and answers. A worker sends the mail a moment later.", "idea": "Do now what the answer needs. Do the rest later.", "set": { "mail": 1 }, "panel": "bill" }, { "from": "client", "to": "cdn", "msg": "At the same time", "kind": "solution", "t": "Three questions at once", "say": "Who you are, the prices and the stock do not need each other. Asked at the same time, they take as long as the slowest of them, not as long as all three together.", "idea": "What does not depend on each other can go side by side.", "set": { "par": 1 }, "panel": "bill" }, { "from": "client", "to": "cdn", "msg": "From memory", "kind": "improvement", "t": "What does not change", "say": "Who you are and the prices are the same as a minute ago. From a **cache** they come in 2 ms. The stock changes all the time, so it is still asked. It now decides alone, and the gain is small.", "idea": "Only the slowest of those side by side counts.", "set": { "cache": 1 }, "panel": "bill" }, { "from": "client", "to": "cdn", "msg": "Some are unlucky", "kind": "problem", "t": "The payment hangs", "say": "One payment in fifty hangs for three seconds. Half of the buyers notice nothing, the average hardly moves. But one in fifty sits there and wonders whether to click again.", "idea": "Look at the slowest, not at the average.", "set": { "hang": 1 }, "panel": "tail" }, { "from": "client", "to": "cdn", "msg": "A limit", "kind": "solution", "t": "Not longer than 0.8 seconds", "say": "The shop now gives up after 0.8 seconds and asks a second payment company. It must cancel the first try, or somebody pays twice. Each payment therefore carries its own number.", "idea": "Never wait without an end.", "set": { "limit": 1 }, "panel": "tail" }, { "from": "client", "to": "cdn", "msg": "A chain", "kind": "impact", "t": "All of them have to work", "say": "Each stop works 99.8% of the time. That sounds fine. But an order needs five of them, and if one fails the order fails. With twenty stops one order in 25 would.", "idea": "Every stop in the way is one more that can fail.", "set": { "fail": 1 }, "panel": "chain" }, { "from": "client", "to": "cdn", "msg": "Find it", "kind": "how it works", "t": "One number for the whole journey", "say": "Somebody complains about a slow order. The gateway gave it a number, and every service wrote down this number and its time. So you can see the whole journey of **this** order. That is a trace.", "idea": "A number that travels along.", "panel": "trace" }, { "from": "client", "to": "cdn", "msg": "The whole design", "kind": "complete design", "t": "A short journey", "say": "Few stops in the way, side by side where possible, a limit on each, and the rest later. The payment is still the biggest piece, and that is fine: it is the one thing the buyer is waiting for.", "idea": "Know the bill of your most important click.", "panel": "sum" }] }], "play": { "intro": "Mixed traffic for a shop: mostly product reads through the cache, some orders, some chat messages. Push the traffic and see which part fills first.", "rps": 2e3, "flow": [{ "name": "Read a product", "share": 0.7, "path": ["client", "lb", "api", "cache", "db"], "cache": "cache", "hit": 0.9 }, { "name": "Place an order", "share": 0.1, "path": ["client", "lb", "api", "db"] }, { "name": "Relay events and jobs", "share": 0.1, "path": ["api", "queue", "worker", "db"] }, { "name": "Chat messages", "share": 0.1, "path": ["client", "rt", "api", "queue"] }], "node": [{ "id": "api", "n": 2 }, { "id": "rt", "n": 2, "cap": 1e4 }, { "id": "worker", "n": 2, "cap": 1e3 }], "goal": [{ "text": "Push traffic until the **Database** goes past 100%.", "overload": "db", "hold": 2, "win": "Reads through the cache barely touch it; orders and job updates are what fill it." }, { "text": "Serve **15,000** requests a second with p95 under **150 ms** and under **1%** errors.", "rps": 15e3, "p95": 150, "err": 1 }, { "text": "At **5,000** a second, **kill a server** and keep errors under **1%**.", "rps": 5e3, "killed": true, "err": 1, "win": "Spare capacity means one dead server does not hurt anyone." }] } } });

// src/js/14-request-journeys.js
{
  let run = function(c, n, seed, keep = true) {
    return kPlay({ n, rate: c.rps, seed, keep, look: 12, *make(r, s) {
      r.part = {};
      const stop = (k, from) => function* () {
        const t2 = s.t;
        yield ["go", from, k, 1, "ask"];
        let d = ms(c, k) * (0.7 + 0.6 * s.R());
        if (k === "pay" && c.hang && s.R() < 0.02) {
          r.hung = 1;
          if (c.limit) {
            yield LIMIT;
            yield ["back", from, k, 1, "fail"];
            yield ["go", from, "pay2", 1, "up"];
            yield STOPS.pay[1] * (0.7 + 0.6 * s.R());
            yield ["back", from, "pay2", 1];
            r.part[k] = s.t - t2;
            return;
          }
          d = HANG;
        }
        yield d;
        if (c.fail && s.R() < FAILS && k !== "gate") {
          r.bad = 1;
          yield ["back", from, k, 1, "fail"];
        } else yield ["back", from, k, 1];
        r.part[k] = s.t - t2;
      };
      yield ["go", "u", "gate", RTT / 2];
      const t = s.t;
      yield ms(c, "gate") * (0.7 + 0.6 * s.R());
      r.part.gate = s.t - t;
      yield ["go", "gate", "order", 1, "req"];
      if (c.par) yield ["all", ["who", "price", "stock"].map((k) => stop(k, "order")())];
      else for (const k of ["who", "price", "stock"]) {
        yield* stop(k, "order")();
        if (r.bad) break;
      }
      if (!r.bad) yield* stop("pay", "order")();
      if (!r.bad) yield* stop("save", "order")();
      if (!r.bad) {
        if (c.mail) s.side(function* () {
          yield ["go", "order", "mail", 1, "cdc"];
        });
        else yield* stop("mail", "order")();
      }
      yield ["back", "gate", "order", 1, r.bad ? "fail" : "res"];
      yield ["back", "u", "gate", RTT / 2, r.bad ? "fail" : "res"];
    } });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", "Buyer", 0, 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c), at = (X, Y) => kAt(X, Y), nm = (k, short) => tight ? short : STOPS[k][0];
    N.push(
      kPart("gate", "gateway", tight ? "Gate" : "Gateway", ...at(2.3, -0.7), { small: 1 }),
      kPart("order", "app", tight ? "Order" : "Order service", ...at(4.7, -1.4)),
      kPart("who", c.cache ? "cache" : "auth", nm("who", "Who"), ...at(2.7, -3.9), { small: 1 }),
      kPart("price", c.cache ? "cache" : "nosql", nm("price", "Prices"), ...at(5.5, -4.4), { small: 1 }),
      kPart("stock", "sql", nm("stock", "Stock"), ...at(7.8, -3.9), { small: 1 }),
      kPart("pay", "ext", nm("pay", "Pay"), ...at(8.4, -1.6), Object.assign({ small: 1 }, c.hang ? { state: "hot", tag: tight ? "" : "1 in 50 hangs", low: 1 } : {})),
      kPart("save", "sql", tight ? "Save" : "Orders", ...at(4.9, 1.3), { small: 1 }),
      kPart("mail", c.mail ? "queue" : "ext", c.mail ? tight ? "Queue" : "Mail queue" : "Mail", ...at(2.5, 1.6), { small: 1 })
    );
    E.push(["u", "gate"], ["gate", "order"]);
    ["who", "price", "stock", "pay", "save", "mail"].forEach((k) => E.push(c.mail && k === "mail" ? ["order", k, "dash"] : ["order", k]));
    if (c.limit && c.hang) {
      N.push(kPart("pay2", "ext", tight ? "Pay 2" : "Second one", ...at(7.2, 1.3), { small: 1 }));
      E.push(["order", "pay2", "dash"]);
    }
    return { nodes: N, edges: E };
  }, water = function(c, M) {
    if (!c.par) return kWater(bill(c, M));
    const T = M.T, first = M.sum.first, end = RTT + T.gate + first + T.pay + T.save + (c.mail ? 0 : T.mail);
    let at = 0;
    const row = ([t, v, tone], hold) => {
      const h2 = `<div class="${tone || ""}"><span>${t}</span><i><u style="margin-left:${(100 * at / end).toFixed(1)}%;width:${Math.max(1.5, 100 * v / end).toFixed(1)}%"></u></i><b>${kMs(v)}</b></div>`;
      if (!hold) at += v;
      return h2;
    }, R = bill(c, M);
    let h = row(R[0]) + row(R[1]) + row(R[2], 1) + row(R[3], 1) + row(R[4], 1);
    at += first;
    return `<div class="st-water">${h}${R.slice(5).map((r) => row(r)).join("")}</div>`;
  };
  const RTT = 60, RPS = 60, FAILS = 2e-3, HANG = 3e3, LIMIT = 800;
  const STOPS = { gate: ["Gateway", 4], who: ["Who are you?", 18], price: ["Prices", 26], stock: ["Stock", 22], pay: ["Payment", 220], save: ["Save it", 12], mail: ["Mail", 140] };
  const base = { rps: RPS, mail: 0, par: 0, cache: 0, hang: 0, limit: 0, fail: 0 };
  const ms = (c, k) => c.cache && (k === "who" || k === "price") ? 2 : STOPS[k][1];
  const solve = kKeep((c) => {
    const q = run(c, 9e3, 7, false).filter((r) => !r.bg), T = {};
    Object.keys(STOPS).forEach((k) => {
      const v = q.map((r) => r.part[k]).filter((x) => x != null);
      T[k] = v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0;
    });
    const S = kStats(q, c.rps), first = c.par ? Math.max(T.who, T.price, T.stock) : T.who + T.price + T.stock, sum = { net: RTT, gate: T.gate, first, pay: T.pay, save: T.save, mail: c.mail ? 0 : T.mail };
    const top = Object.entries(sum).sort((a, b) => b[1] - a[1])[0][0];
    return Object.assign(S, { T, sum, top, stops: Object.keys(STOPS).length - 1 - (c.mail ? 1 : 0), slowest: q.filter((r) => isFinite(r.t3)).sort((a, b) => b.t3 - b.t0 - (a.t3 - a.t0))[0] });
  });
  const NAMES = { net: "Way there and back", gate: "Gateway", first: "who, prices and stock", pay: "the payment", save: "saving it", mail: "the mail" }, like = (c, o) => solve(Object.assign({}, c, o));
  const bill = (c, M) => {
    const T = M.T, R = [["The way", RTT, "wait"], ["Gateway", T.gate], ["Who", T.who], ["Prices", T.price], ["Stock", T.stock], ["Payment", T.pay], ["Save", T.save]];
    if (!c.mail) R.push(["Mail", T.mail]);
    return R;
  };
  const PANELS = {
    bill: (c, M) => ["Where the time goes", water(c, M) + kRow("Half answered in", kMs(M.p50))],
    steps: (c) => ["What would help most?", kBars([["Now", {}], ["Prices twice as fast", null], ["Mail in a queue", { mail: 1 }], ["Ask at the same time", { par: 1 }]].map(([t, o]) => {
      const X = o ? like(c, o) : null, v = X ? X.p50 : solve(c).p50 - STOPS.price[1] / 2;
      return [t, v, kMs(v), "", t === "Now"];
    })) + kRow("The longest piece", NAMES[solve(c).top])],
    tail: (c, M) => ["Most orders, and the unlucky ones", kBars([["Half", M.p50], ["Slowest 5%", M.p95], ["Slowest 1%", M.p99]].map(([t, v]) => [t + " over", v, kMs(v), v > 1500 ? "bad" : ""])) + kRow("One payment in 50", c.limit ? "gets a second try" : "hangs for 3 s", c.limit ? "good" : "bad") + kRow("The shop waits", c.limit ? kMs(LIMIT) + " at most" : "as long as it takes", c.limit ? "good" : "bad")],
    chain: (c, M) => ["All of them have to work", kRow("Each stop works", "99.8%") + kRow("Stops an order needs", M.stops) + kRow("All of them work", (100 * Math.pow(1 - FAILS, M.stops)).toFixed(1) + "%", "bad") + kRow("Orders that fail", (M.bad * 100).toFixed(1) + "%", M.bad ? "bad" : "good") + kRow("With 20 stops", (100 * Math.pow(1 - FAILS, 20)).toFixed(1) + "%", "bad")],
    trace: (c, M) => ["Order 7f3a, the slowest here", kRow("Everything", kMs(M.slowest.t3 - M.slowest.t0)) + Object.entries(M.slowest.part).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v], i) => kRow(STOPS[k][0], kMs(v), i ? "" : "bad")).join("") + kRow("Its number", "goes with every call", "good")],
    sum: (c, M) => ["The whole design", kRow("Half answered in", kMs(M.p50), "good") + kRow("Slowest 1% over", kMs(M.p99), "good") + kRow("Stops in the way", M.stops) + kRow("The longest", NAMES[M.top]) + kRow("Mail", c.mail ? "after the answer" : "before the answer")]
  };
  SD_LIVE["request-journeys"] = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    legend: [["ask", "asks a service"], ["cdc", "left for later"], ["fail", "failed, or given up"]],
    slow: 5,
    cards: (c, M) => [{ k: "p50", t: "Half answered in", v: M.p50, fmt: kMs, tone: M.p50 > 400 ? "warm" : "good" }, { k: "p99", t: "Slowest 1% over", v: M.p99, fmt: kMs, tone: M.p99 > 1500 ? "bad" : "" }, Object.assign(kFailCard(M.bad), { fmt: (v) => (v * 100).toFixed(1) + "%" }), { k: "stops", t: "Stops in the way", v: M.stops, fmt: (v) => String(Math.round(v)), tone: "" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["mail", "The mail", (v) => v ? "goes into a queue" : "before the answer"], ["par", "Who, prices, stock", (v) => v ? "at the same time" : "one by one"], ["cache", "Who and prices", (v) => v ? "from memory" : "asked each time"], ["hang", "Payments", (v) => v ? "1 in 50 hangs" : "answer"], ["limit", "The shop waits", (v) => v ? kMs(LIMIT) + " at most" : "as long as it takes"], ["fail", "Each stop", (v) => v ? "fails 2 times in 1,000" : "works"]], [["Half answered in", (M) => M.p50, kMs, true], ["Stops in the way", (M) => M.stops, String, true], kFail, kP99]),
    operate: {
      start: { hang: 1, fail: 1 },
      panels: [["bill", "Time bill"], ["tail", "The unlucky"], ["chain", "The chain"]],
      segs: [{ k: "mail", t: "The mail", o: [[0, "Before the answer"], [1, "Into a queue"]] }, { k: "par", t: "Who, prices, stock", o: [[0, "One by one"], [1, "At the same time"]] }, { k: "cache", t: "Who and prices", o: [[0, "Ask each time"], [1, "From memory"]] }, { k: "hang", t: "Payments", o: [[0, "Answer"], [1, "1 in 50 hangs"]] }, { k: "limit", t: "The shop waits", when: (S) => S.hang, o: [[0, "As long as it takes"], [1, "0.8 s, then another"]] }],
      why(c, M) {
        if (c.hang && !c.limit) return `Half of the orders take ${kMs(M.p50)}. But one payment in fifty hangs, and those buyers wait over **${kMs(M.p99)}**. The shop waits with them.`;
        return `The longest piece is **${NAMES[M.top]}**, ${kMs(M.sum[M.top])} of ${kMs(M.avg)}. ${M.top === "pay" ? "You cannot make another company faster, but you can do everything else beside it or later." : "Start there. Everything else saves less."}`;
      },
      goals: [
        { text: "Get the slowest 1% **under 1.5 seconds**.", test: (c, M) => c.hang === 1 && M.p99 < 1500, win: "A limit, and somebody else to ask." },
        { text: "Get half of the orders done in **under 400 ms**.", test: (c, M) => M.p50 < 400, win: "You took the biggest piece first." },
        { text: "Under **330 ms**, with the payment as it is.", test: (c, M) => M.p50 < 330, win: "Only the payment and the way are left." }
      ]
    }
  };
}
