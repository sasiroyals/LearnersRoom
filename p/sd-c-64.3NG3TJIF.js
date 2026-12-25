import "./c.INQBULG7.js";
import {
  SD_LIVE,
  kBars,
  kDiff,
  kDots,
  kFail,
  kGrow,
  kKeep,
  kMs,
  kN,
  kPart,
  kPct,
  kPlay,
  kRow,
  kStats,
  kWater
} from "./c.ZRJI6443.js";
import {
  SD_CONCEPTS
} from "./c.FO75J3R7.js";
import "./c.MDPNK7B2.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.heavy.64.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "sync-async": { "learn": { "idea": ["In a **synchronous** call the caller waits for the reply before continuing: HTTP request and response, a gRPC call, a database query. It is easy to write and reason about, and errors come straight back. But the caller's response time is the sum (or, in parallel, the maximum) of every call it waits for, and its availability is the product of theirs: four dependencies each up 99.9% leave you at most 99.6%.", "In an **asynchronous** call the caller hands the work to something that will do it later, usually by writing a message to a **queue** or publishing an **event**, and moves on. The caller is fast and keeps working when the other side is slow or down; the work is retried until it succeeds. The costs: the result is not available right away, delivery is usually at-least-once so handlers must be idempotent, and debugging needs tracing across the gap.", "The rule of thumb: wait for what the user needs to know now (payment authorised, seat held), and hand off everything else (emails, analytics, thumbnails, search indexing). When the user does need a slow result, return **202 Accepted** with a job ID and report progress by polling or push."], "flow_title": "Which to use", "flow": [{ "t": "User needs it now", "d": "synchronous, with a timeout" }, { "t": "Can happen later", "d": "asynchronous via a queue" }, { "t": "Slow but wanted", "d": "202 + job ID + status" }, { "t": "Many listeners", "d": "publish an event" }], "key": [{ "term": "Synchronous call", "means": "The caller waits for the reply before continuing." }, { "term": "Asynchronous call", "means": "The caller hands work off (usually via a queue or event) and continues without waiting." }, { "term": "Temporal coupling", "means": "Both sides must be up at the same time. Synchronous calls have it; queues remove it." }, { "term": "202 Accepted", "means": 'HTTP status for "received, will be processed later".' }, { "term": "Fire and forget", "means": "Sending without waiting for any result. Safe only when losing the message is acceptable or a queue makes it durable." }, { "term": "Eventual consistency", "means": "Other parts of the system catch up a little later, not in the same instant." }], "numbers": ["Availability of a chain of synchronous dependencies multiplies: **99.9%⁴ ≈ 99.6%**, about 3 hours of downtime a month instead of 43 minutes.", "Writing to a managed queue takes about **5 to 20 ms**.", "Load balancers and API gateways often cut requests at **30 to 60 seconds**; never hold a request open for long work.", "Users notice delays above about **100 ms** and abandon after a few seconds."], "how_intro": "The three chapters on the left. Press Watch it to replay one.", "how": [{ "title": "Synchronous adds up", "text": ["Each call the request waits for adds its time and its failure rate. Calls that do not depend on each other can run in parallel, which helps time but not availability.", "Always set a timeout on synchronous calls; without one, a slow dependency holds your threads."], "sim": "live" }, { "title": "Asynchronous decouples", "text": ["Writing to a queue takes milliseconds and survives the consumer being down. Workers retry with backoff, so a temporary failure delays work instead of losing it.", 'Keep the user honest: only say "done" for what is actually done.'], "sim": "live" }, { "title": "Slow results the user wants", "text": ["Return 202 with a job ID, do the work in the background, and let the client check status or receive a push.", "This also lets you control how much heavy work runs at once, by sizing the workers."], "sim": "live" }], "choose": [{ "q": "Sign-up should send a welcome email and create a profile picture placeholder. The email provider is slow and sometimes down. How?", "option": [{ "name": "Create the account synchronously; queue the welcome email", "grade": "Strong", "text": "Sign-up is fast and never fails because of email. The email is retried until it goes.", "sim": "live" }, { "name": "Send the email synchronously, then create the account", "grade": "Weak", "text": "Every email outage blocks every new user." }, { "name": 'Make sign-up itself asynchronous and tell the user "done" immediately', "grade": "Weak", "text": "If the account cannot be created (email taken), you have already said yes." }] }, { "q": "A report takes 4 minutes to build. Users click Download. What do you do?", "option": [{ "name": "Hold the HTTP request open for 4 minutes", "grade": "Weak", "text": "Proxies and phones will cut it off, and a server thread is stuck the whole time." }, { "name": "Return 202 with a job ID; build it in a worker; notify or let the client poll; then serve a download link", "grade": "Strong", "text": "Fast reply, controlled background work, and the user gets the file when it exists.", "sim": "live" }] }], "tradeoffs": [{ "choice": "Non-essential side effects", "pick": "asynchronous via a queue", "over": "inline in the request", "why": "Faster replies and no outage coupling. The cost is a queue to run, retries and idempotent handlers." }, { "choice": "Steps the user's answer depends on", "pick": "synchronous with timeouts", "over": 'asynchronous with an optimistic "done"', "why": "You must not tell users something happened before it did. The cost is the dependency's latency and availability." }], "related": ["notifications", "email-delivery", "payments"], "interview": { "intro": "Almost every design has a moment where you decide what the request waits for. Saying it explicitly, with the reason, is a strong signal.", "when": ["When walking through the write path: list which steps are synchronous and which are queued.", "When availability targets are high: show how async removes dependencies from the critical path.", "When a task is slow: 202 plus a job ID, and how the client learns the result."], "say": [{ "weak": "We'll make it async for scale.", "strong": "Checkout waits only for payment authorisation and the stock reservation, about 350 ms; the receipt, analytics and search update go out as an OrderPlaced event, so an email outage never blocks a sale." }, { "weak": "The client waits until the export is done.", "strong": "The API returns 202 with a job ID in milliseconds, a worker builds the export, and the client gets a push or polls /jobs/{id}; that keeps requests short and lets us cap concurrent exports." }], "traps": ["Making everything synchronous and multiplying failure rates.", "Making the user-visible result asynchronous and claiming success too early.", "Forgetting that queued work is retried, so handlers must be idempotent."] }, "check": [{ "q": "Four synchronous dependencies are each up 99.9% of the time. At best, your service is up about…", "options": ["99.9%", "99.6%", "96%"], "answer": 1, "why": "0.999 × 0.999 × 0.999 × 0.999 ≈ 0.996." }, { "q": "Which step should stay synchronous in checkout?", "options": ["Sending the receipt email", "Charging the card", "Recording analytics"], "answer": 1, "why": "The shopper needs to know the payment worked before being told the order is placed." }, { "q": "What does HTTP 202 Accepted mean?", "options": ["Done", "Received; it will be processed later", "Rejected"], "answer": 1, "why": "It is the honest reply for work that continues in the background." }, { "q": "Why must asynchronous handlers usually be idempotent?", "options": ["Queues usually deliver at least once, so a message can arrive twice", "Because they are slow", "To save memory"], "answer": 0, "why": "Retries after a crash or timeout can repeat a message." }] }, "sim": [{ "id": "live", "title": "Waiting or handing off, live", "live": "sync-async", "intro": "A bakery takes orders for bread online. For each order a card is charged and some messages have to go out. The order server has 24 places, and an order keeps one until it has its answer. You will decide what the customer has to wait for.", "outro": "You waited for everything, watched one slow email stop the bread, and left the rest in a queue. Now run the bakery yourself.", "step": [{ "from": "client", "to": "checkout", "msg": "One order", "kind": "how it works", "t": "Ask, wait, answer", "say": "The server charges the card and waits. Then it asks the mail service to send an email, and waits again. Then the customer gets an answer. Calling and waiting is called **synchronous**.", "idea": "Simple: when the answer comes, everything is done.", "panel": "time" }, { "from": "client", "to": "checkout", "msg": "More to do", "kind": "problem", "t": "Every new job adds its time", "say": "The bakery adds points for regular customers, and a message to the oven. The server asks them one after another, so the customer now waits for four services.", "idea": "Waiting times in a row add up.", "set": { "also": 3 }, "panel": "time" }, { "from": "client", "to": "checkout", "msg": "Together", "kind": "improvement", "t": "Ask all three at once", "say": "They do not need each other's answers, so the server asks them at the same time and waits only for the slowest. Quicker. But it still waits for **all** of them.", "idea": "In a row the times add up. Side by side only the longest counts.", "set": { "way": "par" }, "panel": "time" }, { "from": "client", "to": "checkout", "msg": "All must work", "kind": "insight", "t": "Four services have to be there", "say": "Each works 99.9% of the time. But an order needs all of them at once. For each service you wait for, orders fail about 43 minutes more every month.", "idea": "You are only as reliable as everything you wait for.", "panel": "up" }, { "from": "client", "to": "checkout", "msg": "Slow mail", "kind": "problem", "t": "Now the email takes two seconds", "say": "Each order keeps its place until the mail service answers. At 15 orders a second all 24 places are soon waiting. The bread, the card and the oven are fine, and still nobody can order.", "idea": "One slow helper stops everything that waits for it.", "set": { "mail": "slow" }, "panel": "hold" }, { "from": "client", "to": "checkout", "msg": "A queue", "kind": "solution", "t": "Write it down, and answer", "say": "The server charges the card, puts the other jobs into a **queue**, and answers at once. Workers do them afterwards. This is called **asynchronous**. Mail is healthy again here, and everything is done in moments.", "idea": "Hand off what the customer need not wait for.", "set": { "way": "queue", "mail": "ok" }, "panel": "time" }, { "from": "client", "to": "checkout", "msg": "Slow again", "kind": "improvement", "t": "And the slow mail service?", "say": "Mail takes two seconds again. Customers notice nothing. But eight workers cannot keep up, and the queue grows. So now there are 48 of them. They only wait, and waiting is cheap.", "idea": "The slowness has moved to where it hurts nobody.", "set": { "mail": "slow", "crew": 48 }, "panel": "lag" }, { "from": "client", "to": "checkout", "msg": "Mail is down", "kind": "problem", "t": "Now it is gone completely", "say": "Before, every order would have failed. Now the mails stay in the queue until the service is back, and then they go out. Late, but none is lost.", "idea": "A queue keeps work safe while the other side is away.", "set": { "mail": "down" }, "panel": "lag" }, { "from": "client", "to": "checkout", "msg": "Too much", "kind": "trade-off", "t": "So why not do everything later?", "say": "Here even the card is charged later. The customer hears yes in no time. But three cards in a hundred are refused, and those people hear yes as well.", "idea": "What the answer depends on must come before the answer.", "set": { "mail": "ok", "crew": 12, "later": 1 }, "panel": "what" }, { "from": "client", "to": "checkout", "msg": "The whole design", "kind": "complete design", "t": "The card now, the rest later", "say": "The customer waits for one thing: is the card good? Email, points and oven come from the queue. If one of them breaks, the bakery goes on selling.", "idea": "Ask of every step: does the customer need to know this now?", "set": { "later": 0 }, "panel": "sum" }] }], "play": { "intro": "Checkout waits for payment and stock, and queues the rest for workers. Push the traffic.", "rps": 500, "flow": [{ "name": "Payment", "share": 0.4, "path": ["client", "checkout", "pay"] }, { "name": "Stock", "share": 0.4, "path": ["client", "checkout", "stock"] }, { "name": "Receipts", "share": 0.2, "path": ["client", "checkout", "queue", "email"] }], "node": [{ "id": "checkout", "cap": 2e3 }, { "id": "stock", "cap": 4e3 }, { "id": "queue", "cap": 2e4 }, { "id": "email", "cap": 400 }], "goal": [{ "text": "Push traffic until the **Checkout service** passes 100%.", "overload": "checkout", "hold": 2 }, { "text": "Serve **5,000** requests a second with p95 under **250 ms** and under **1%** errors.", "rps": 5e3, "p95": 250, "err": 1 }, { "text": "At **1,500** a second, **kill a server** and keep errors under **1%**.", "rps": 1500, "killed": true, "err": 1 }] } } });

// src/js/14-sync-async.js
{
  let run = function(c, n, seed, keep = true) {
    let A = {}, P = {}, K = {};
    return kPlay({
      n,
      rate: c.rps,
      seed,
      keep,
      look: 4,
      setup(s) {
        A = s.st("app", PLACES);
        P = s.st("pay", 200);
        K = s.st("crew", c.crew);
      },
      *make(r, s) {
        yield ["go", "u", "app", RTT / 2];
        yield ["take", A, "u"];
        yield WORK;
        const J = jobs(c), no = s.R() < REFUSED;
        const pay = function* (from) {
          yield ["go", from, "pay", 1, "ask"];
          yield ["in", P, PAY - 2, from, "ask"];
          yield ["back", from, "pay", 1, no ? "fail" : "res"];
        };
        const job = function* (j, from) {
          const ms = need(c, j);
          yield ["go", from, j[0], 1, "up", 14];
          yield Math.max(0, ms - 2);
          if (j[0] === "mail" && c.mail === "down") {
            r.miss = 1;
            yield ["back", from, j[0], 1, "fail", 14];
          } else yield ["back", from, j[0], 1, "res", 14];
        };
        if (!c.later) {
          yield* pay("app");
          if (no) {
            r.no = 1;
            s.free(A);
            yield ["back", "u", "app", RTT / 2];
            return;
          }
        }
        if (c.way === "seq") {
          for (const j of J) {
            yield* job(j, "app");
            if (r.miss) break;
          }
        } else if (c.way === "par") yield ["all", J.map((j) => job(j, "app"))];
        else {
          yield ["go", "app", "q", PUT, "up"];
          const all = J.filter((j) => !(j[0] === "mail" && c.mail === "down")).map((j) => [j[0]]);
          if (c.later) all.push(["pay"]);
          r.told = no && c.later ? 1 : 0;
          const at = s.t;
          all.forEach(([id]) => s.side(function* (b) {
            yield ["take", K, "q"];
            b.at = s.t;
            yield ["go", "q", "crew", 1, "up", 14];
            if (id === "pay") yield* pay("crew");
            else yield* job(J.find((j) => j[0] === id), "crew");
            s.free(K);
            b.lag = s.t - at;
            b.mail = id === "mail";
          }));
        }
        s.free(A);
        if (r.miss) r.bad = 1;
        yield ["back", "u", "app", RTT / 2, r.miss ? "fail" : "res"];
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", tight ? "Buyers" : "Customers", 0, 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c), q = c.way === "queue", b = M.busy;
    N.push(kPart("app", "app", tight ? "Orders" : "Order server", 3, 0, { state: b >= 1 ? "over" : b >= 0.9 ? "hot" : b >= 0.7 ? "warm" : "ok", tag: b >= 1 ? "All waiting" : kPct(b) + " taken" }));
    E.push(["u", "app"]);
    const x = q ? 9.8 : 6.6, from = q ? "crew" : "app";
    if (q) {
      N.push(kPart("q", "queue", "Queue", 4.8, 2.1, { tag: M.pile ? "growing" : c.mail === "down" && !tight ? "keeps mails" : "", state: M.pile ? "hot" : "ok" }), kPart("crew", "worker", tight ? "Workers" : "Workers ×" + c.crew, 7.4, 0.5, { small: 1 }));
      E.push(["app", "q"], ["q", "crew"]);
    }
    N.push(kPart("pay", "ext", tight ? "Card" : "Card payments", c.later ? 6.6 : 1.7, c.later ? 3.6 : 2.7, { small: 1 }));
    E.push([c.later ? "crew" : "app", "pay"]);
    jobs(c).forEach((j, i) => {
      const bad = j[0] === "mail" && c.mail !== "ok", y = (i - (c.also - 1) / 2) * 2.1;
      N.push(kPart(j[0], j[0] === "mail" ? "ext" : "app", j[1], x + y * 0.35, y - (q ? 0.3 : 0), Object.assign({ small: 1 }, bad ? { state: c.mail === "down" ? "dead" : "hot", tag: c.mail === "down" ? "Down" : "Slow" } : {})));
      E.push([from, j[0]]);
    });
    return { nodes: N, edges: E };
  };
  const RTT = 40, PLACES = 24, WORK = 10, PAY = 60, PUT = 3, UP = 0.999, REFUSED = 0.03, SLOW = 2e3, GIVE_UP = 3e3;
  const JOBS = [["mail", "Email", 100], ["points", "Points", 80], ["oven", "Bakery", 120]];
  const base = { rps: 15, also: 1, way: "seq", mail: "ok", crew: 8, later: 0 };
  const need = (c, j) => j[0] === "mail" ? c.mail === "slow" ? SLOW : c.mail === "down" ? GIVE_UP : j[2] : j[2];
  const jobs = (c) => JOBS.slice(0, c.also);
  const holds = (c) => {
    const J = jobs(c).map((j) => need(c, j));
    return WORK + (c.later ? 0 : PAY) + (c.way === "seq" ? J.reduce((a, b) => a + b, 0) : c.way === "par" ? Math.max(0, ...J) : PUT);
  };
  const left = (c) => jobs(c).filter((j) => !(j[0] === "mail" && c.mail === "down")).reduce((a, j) => a + need(c, j), 0) + (c.later ? PAY : 0);
  const solve = kKeep((c) => {
    const h = holds(c), cap = PLACES * 1e3 / h, q = c.way === "queue", w = left(c), crewCap = w ? c.crew * 1e3 / w : Infinity, o = { hold: h, cap, busy: c.rps / cap, crewCap, crewBusy: q ? c.rps / crewCap : 0, up: Math.pow(UP, (c.later ? 0 : 1) + 1 + (q ? 0 : c.also)) };
    o.told = c.later ? REFUSED : 0;
    o.pile = q && o.crewBusy >= 1;
    if (o.busy >= 1) return Object.assign(o, { stuck: true, out: cap, bad: c.mail === "down" && !q ? 1 : 0, lag: NaN });
    const r = run(c, o.pile ? 3e3 : 14e3, 7, false), L = r.filter((b) => b.bg && b.mail && b.lag).map((b) => b.lag).slice(500).sort((a, b) => a - b);
    return Object.assign(kStats(r, c.rps), o, { lag: !q || o.pile || c.mail === "down" ? NaN : L[L.length * 0.99 | 0] });
  });
  const like = (c, o) => solve(Object.assign({}, c, o)), WAY = { seq: "one after another", par: "at the same time", queue: "leaves it in a queue" };
  const PANELS = {
    time: (c, M) => {
      const W = [["The card", c.later ? 0 : PAY, "way"]], J = jobs(c);
      if (c.way === "queue") W.push(["Into the queue", PUT, ""]);
      else J.forEach((j) => W.push([j[1], need(c, j), c.mail !== "ok" && j[0] === "mail" ? "slow" : ""]));
      const top = c.way === "par" ? Math.max(...J.map((j) => need(c, j))) : 0;
      return ["What the customer waits for", c.way === "par" ? kWater(W.slice(0, 1), PAY + top) + kBars(J.map((j) => [j[1], need(c, j), kMs(need(c, j)), ""])) : kWater(W)].map((v, i) => i ? v + kRow("Together", kMs(M.hold + RTT)) + kRow("Places taken", kPct(M.busy), M.busy >= 0.9 ? "bad" : "") : v);
    },
    up: (c, M) => ["If each works 99.9% of the time", kBars([0, 1, 2, 3].map((k) => {
      const h = (1 - Math.pow(UP, k + 2)) * 30 * 24 * 60;
      return [k ? `+ ${k} job${k > 1 ? "s" : ""}` : "Order, card", h, Math.round(h) + " min a month", "", c.way !== "queue" && k === c.also || c.way === "queue" && !k];
    })) + kRow("An order works", (M.up * 100).toFixed(1) + "%") + kRow("It needs", c.way === "queue" ? "only the card" : "all of them")],
    hold: (c, M) => ["The order server", kRow("Places", PLACES) + kRow("One order holds one for", kMs(M.hold), M.hold > 1e3 ? "bad" : "good") + (M.stuck ? kGrow(c.rps, M.out) : kRow("So it can take", kN(M.cap) + "/s", "good") + kRow("Places taken", kPct(M.busy)))],
    lag: (c, M) => ["Two different clocks", kRow("The order is answered in", M.stuck ? "no limit" : kMs(M.p50), M.stuck ? "bad" : "good") + kRow("Its email leaves", c.mail === "down" ? "when mail is back" : M.pile ? "later and later" : "within " + kMs(M.lag), c.mail === "down" || M.pile ? "bad" : "") + kRow("Workers", c.crew) + kRow("They are busy", kPct(Math.min(1, M.crewBusy)), M.pile ? "bad" : "") + (c.mail === "down" ? kRow("Mails kept after 10 min", kN(c.rps * 600)) : M.pile ? kRow("Jobs left after 10 min", kN((c.rps - M.crewCap) * 600 * (c.also + c.later)), "bad") : "")],
    what: (c, M) => ["What may wait?", kRow("Is the card good?", c.later ? "asked later" : "asked now", c.later ? "bad" : "good") + jobs(c).map((j) => kRow(j[1], c.way === "queue" ? "later" : "now", c.way === "queue" ? "good" : "")).join("") + kRow("Told yes, card refused", kPct(M.told), M.told ? "bad" : "good")],
    sum: (c, M) => ["The whole design", kRow("Now", "the card") + kRow("Later", "email, points, bakery") + kRow("Answered in", kMs(M.p50), "good") + kRow("All done within", kMs(M.lag)) + kRow("An order works", (M.up * 100).toFixed(1) + "%")]
  };
  SD_LIVE["sync-async"] = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    legend: [["ask", "the card"], ["up", "a job"], ["fail", "failed"]],
    slow: 16,
    cards: (c, M) => [{ k: "p50", t: "Customer waits", v: M.stuck || M.bad > 0.5 ? NaN : M.p50, fmt: (v) => isFinite(v) ? kMs(v) : M.bad > 0.5 ? "–" : "no limit", tone: M.stuck || M.p50 > 1e3 ? "bad" : M.p50 < 150 ? "good" : "" }, { k: "bad", t: "Orders that fail", v: M.bad, fmt: kPct, tone: M.bad > 1e-3 ? "bad" : "good" }, { k: "busy", t: "Places taken", v: M.busy, fmt: kPct, tone: M.busy >= 0.9 ? "bad" : M.busy >= 0.7 ? "warm" : "good" }, { k: "lag", t: "Email leaves within", v: c.way === "queue" ? M.lag : M.stuck || M.bad > 0.5 ? NaN : M.hold, fmt: (v) => isFinite(v) ? kMs(v) : c.way === "queue" ? "later" : "–", tone: c.way === "queue" && !isFinite(M.lag) ? "warm" : "" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Orders", (v) => kN(v) + "/s"], ["also", "Jobs for each order", kN], ["way", "The rest", (v) => WAY[v]], ["mail", "The mail service", (v) => v === "ok" ? "works" : v === "slow" ? "takes 2 s" : "is down"], [(c) => c.way === "queue" ? c.crew : null, "Workers"], [(c) => c.way === "queue" ? c.later : null, "The card is charged", (v) => v ? "later" : "first"]], [["The customer waits", (M) => M.stuck ? Infinity : M.bad > 0.5 ? null : M.p50, (v) => v === Infinity ? "no limit" : kMs(v), true], ["Places taken", (M) => M.busy, kPct, true], ["Told yes, card refused", (M) => M.told, kPct, true], kFail]),
    operate: {
      start: { also: 3, mail: "slow" },
      rps: [5, 200],
      rate: "Orders",
      panels: [["time", "The wait"], ["lag", "Two clocks"], ["what", "What may wait"]],
      segs: [{ k: "way", t: "The other jobs", o: [["seq", "One by one"], ["par", "At the same time"], ["queue", "In a queue"]] }, { k: "crew", t: "Workers", when: (S) => S.way === "queue", o: [[8, "8"], [16, "16"], [48, "48"]] }, { k: "mail", t: "The mail service", o: [["ok", "Works"], ["slow", "Takes 2 s"], ["down", "Is down"]] }, { k: "later", t: "Charge the card", when: (S) => S.way === "queue", o: [[0, "First"], [1, "Later"]] }],
      why(c, M) {
        if (c.way !== "queue" && c.mail === "down") return "The order server waits three seconds for the mail service, gets nothing, and gives up. The bread is there, the card is good, and **every order fails** because of an email.";
        if (M.stuck) return `One order holds a place for **${kMs(M.hold)}**. ${PLACES} places can take ${kN(M.cap)} orders a second, and ${kN(c.rps)} arrive. ${c.mail === "slow" ? "Only the email is slow, but everything waits with it." : ""}`;
        if (c.later) return `The answer is quick, but it says yes before anybody asked the bank. **${kPct(M.told)}** of customers hear yes and have no bread on Friday.`;
        if (c.way !== "queue") return `The customer waits for ${c.way === "seq" ? "each job in turn" : "the slowest job"}: **${kMs(M.p50)}**. If one of them fails, the order fails.`;
        return `The customer waits only for the card: **${kMs(M.p50)}**. ${c.mail === "down" ? `The mails stay in the queue until the service is back. None is lost.` : M.pile ? `But ${c.crew} workers cannot keep up with the jobs, so the queue grows. More workers would help.` : `The rest is done within ${kMs(M.lag)}, and nobody waits for it.`}`;
      },
      goals: [
        { text: "Take **every** order while the mail service is **slow**.", test: (c, M) => c.mail === "slow" && !M.stuck && M.bad < 1e-3 && c.way === "queue", win: "The mail is late. The bread is not." },
        { text: "Turn mail **off** and lose no order.", test: (c, M) => c.mail === "down" && !M.stuck && M.bad < 1e-3, win: "A queue does not mind waiting." },
        { text: "With slow mail, keep the queue from **growing**.", test: (c, M) => c.way === "queue" && c.mail === "slow" && !M.pile, win: "Each mail holds a worker for 2 seconds, so you need many of them." },
        { text: "Say **yes** to people whose card is refused.", test: (c, M) => c.way === "queue" && c.later === 1, win: "What the answer depends on has to come before the answer." }
      ]
    }
  };
}
