import "./c.INQBULG7.js";
import {
  SD_LIVE,
  kAt,
  kBars,
  kDiff,
  kDots,
  kKeep,
  kMs,
  kN,
  kPart,
  kPct,
  kPlay,
  kRow,
  kStats
} from "./c.ZRJI6443.js";
import {
  SD_CONCEPTS
} from "./c.FO75J3R7.js";
import "./c.MDPNK7B2.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.heavy.37.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "microservices": { "learn": { "idea": ["A **monolith** is one app with all the features, deployed as one unit. **Microservices** split it into small services, each owning one job and **its own data**, talking over the network. Teams can deploy, scale and pick tools for their service without waiting for each other.", "An **API gateway** sits in front as the single entry point. It handles the jobs every request needs (TLS, login checks, rate limits, logging) and routes each path to the right service. Clients see one address; the services behind it can change freely.", "The cost is real: a function call becomes a network call that can be slow or fail, data is spread over many databases with no single transaction, and you need tracing, timeouts and retries everywhere. Start with a **modular monolith**: one deploy, but modules with clear boundaries that own their own tables and talk only through defined interfaces. Split out a service when a team or a scaling need clearly asks for it; the module boundary becomes the service boundary."], "flow_title": "How a request moves through a split system", "flow": [{ "t": "Gateway", "d": "TLS, auth, rate limit, route" }, { "t": "Owning service", "d": "the one service for this path" }, { "t": "Its own DB", "d": "nobody else reads it directly" }, { "t": "Other services", "d": "asked over the network, with timeouts" }, { "t": "Reply", "d": "back through the gateway" }], "key": [{ "term": "Monolith", "means": "One app and one deploy for every feature. Simple to run; harder for many teams to change at once." }, { "term": "Modular monolith", "means": "One deployable app split inside into modules with clear boundaries and their own tables, which call each other only through defined interfaces. Easy to run, and easy to split later." }, { "term": "Microservice", "means": "A small service that owns one business job and its data, deployed on its own." }, { "term": "API gateway", "means": "The single front door that authenticates, limits and routes requests to services." }, { "term": "Database per service", "means": "Each service owns its tables; others must go through its API." }, { "term": "Service discovery", "means": "How a service finds healthy copies of another, such as through DNS or a registry." }, { "term": "Distributed tracing", "means": "Following one request across every service it touched, with a shared trace ID." }, { "term": "Backend for frontend (BFF)", "means": "A gateway shaped for one client, such as mobile, that merges several service calls into one." }], "numbers": ["A call between services in one data centre costs about **0.5 to 2 ms**; an outside provider costs **100 to 500 ms**.", "A gateway adds about **1 to 3 ms** per request.", "If each of 5 services in a chain is up **99.9%** of the time, the chain is up about **99.5%**: failures add up.", "Splitting usually pays off when there are several teams; a team of 5 rarely needs 20 services."], "how_intro": "The three chapters, plus when to split at all.", "how": [{ "title": "The gateway is the front door", "text": ["Clients call one address. The gateway checks the token, applies rate limits and routes by path to a healthy copy of the right service. Common chores live in one place."], "sim": "live" }, { "title": "Crossing services costs time", "text": ["A feature that touches several services becomes a chain of network calls. Ask the owning service for its data, never read its database. Watch the slowest hop, often an outside provider."], "sim": "live" }, { "title": "Failures stay contained, if you let them", "text": ["Separate services fail separately, but only if callers use **timeouts**, limited retries and circuit breakers. Without them, one slow service ties up the threads of everyone who calls it."], "sim": "live" }, { "title": "When to split", "text": ["Split when several teams trip over each other in one codebase, or when one part needs very different scale or tools. Split along business lines (catalog, orders, payments), not technical layers. Until then, a modular monolith is faster to build and easier to run."] }], "choose": [{ "q": "A startup of 6 engineers is building a new shop. Should they start with microservices?", "option": [{ "name": "Yes, 15 services from day one", "grade": "Weak", "text": "They will spend their time on networking, deploys and tracing instead of features, and the boundaries will probably be wrong." }, { "name": "A modular monolith with clear internal parts", "grade": "Strong", "text": "One deploy, one database, simple transactions, and clean seams to split along later when the team or load grows.", "sim": "live" }, { "name": "Two services: frontend and backend", "grade": "Good", "text": "Reasonable, but it adds a network hop without much gain at this size." }] }, { "q": "Mobile clients need product, stock and reviews on one screen, which means three service calls over a slow phone network. What helps?", "option": [{ "name": "Let the app call all three services directly", "grade": "Weak", "text": "Three trips over a slow mobile link, and the app now knows the internal layout." }, { "name": "A gateway endpoint (BFF) that calls the three inside the data centre and returns one reply", "grade": "Strong", "text": "One phone round trip; the fan-out happens over the fast internal network.", "sim": "live" }, { "name": "Merge the three services into one", "grade": "Weak", "text": "Undoes the split for a client-side problem." }] }, { "q": "The payments service sometimes hangs for 30 seconds, and then the orders service runs out of threads. Fix?", "option": [{ "name": "Add more orders servers", "grade": "Weak", "text": "They all get stuck the same way, just later." }, { "name": "Timeouts on every call to payments, plus a circuit breaker", "grade": "Strong", "text": "Orders gives up fast, keeps its threads, and stops calling while payments recovers.", "sim": "live" }] }], "tradeoffs": [{ "choice": "Architecture", "pick": "microservices", "over": "monolith", "why": "Independent deploys and scaling for many teams, paid for with network calls, many databases and harder debugging." }, { "choice": "Data access", "pick": "ask the owning service's API", "over": "read another service's database", "why": "Keeps teams free to change their own tables, at the cost of a network hop." }, { "choice": "Client calls", "pick": "one gateway", "over": "clients calling services directly", "why": "One place for auth and limits, and the services can move without breaking apps." }], "related": ["payments", "news-feed", "ride-hailing"], "interview": { "intro": "Most big designs end up as a few services behind a gateway. Name the services by business job, say what each owns, and show you know the costs.", "when": ["The design has clearly separate parts with different load, such as browsing vs checkout.", "The interviewer asks how teams would work on it, or how parts scale separately.", "A client needs data from several parts on one screen."], "say": [{ "weak": "We'll use microservices because they scale.", "strong": "Three services behind a gateway: catalog (read-heavy, 70% of traffic, cached), orders and payments. Each owns its DB, so catalog can scale to 20 copies while payments stays at 3." }, { "weak": "Services call each other.", "strong": "Orders calls payments with a 2-second timeout and a circuit breaker, and retries with an idempotency key, so a slow provider fails checkout fast without taking browsing down." }], "traps": ["Splitting into services with no reason, or by technical layer.", "Letting services share one database, which couples them again.", "Forgetting timeouts, so one slow service drags down every caller.", "Needing a transaction across services without saying how (a saga, or an outbox)."] }, "check": [{ "q": "What does an API gateway do?", "options": ["Stores every service's data", "Is the single entry point that authenticates, rate limits and routes requests", "Replaces the load balancer inside each service"], "answer": 1, "why": "It is the front door for every client request." }, { "q": "The orders service needs a product's price. What is the right way to get it?", "options": ["Read the catalog database directly", "Ask the catalog service through its API", "Copy the whole catalog table nightly"], "answer": 1, "why": "Each service owns its data; others go through its API." }, { "q": "What is the main cost of splitting a monolith into services?", "options": ["More disk space", "Function calls become network calls that can be slow or fail", "Code cannot be reused"], "answer": 1, "why": "Latency, partial failure, and no single transaction across services." }, { "q": "Payments hangs. How do you stop it from taking orders down too?", "options": ["Wait longer", "Use timeouts and a circuit breaker on calls to payments", "Put payments and orders in one database"], "answer": 1, "why": "Failing fast keeps the caller's threads free." }, { "q": "When is a monolith the better choice?", "options": ["Never", "For a small team and a new product", "Only for websites"], "answer": 1, "why": "It is faster to build and simpler to run until teams or load demand a split." }, { "q": "What makes a monolith a modular monolith?", "options": ["It runs in containers", "Its modules have clear boundaries, own their data and call each other only through defined interfaces", "It has a gateway"], "answer": 1, "why": "Those boundaries make it easy to change now and to split into services later." }] }, "sim": [{ "id": "live", "title": "Microservices, live", "live": "microservices", "intro": "A shop is one program. Then a tiny part of it breaks, and everything stops. You will take it apart, and see what that costs.", "outro": "Parts that fail alone, one front door, and few questions between them. Now the mail part is broken again. Save the shop.", "step": [{ "from": "client", "to": "gw", "msg": "One program", "kind": "how it works", "t": "Everything in one place", "say": "Products, orders, payments and mails are parts of one program. Nine in ten requests only look at a product. When one part needs another, it just calls it, and that takes no time at all.", "idea": "This is a good way to begin.", "panel": "one" }, { "from": "client", "to": "gw", "msg": "One part breaks", "kind": "problem", "t": "The mails take the shop with them", "say": "A mistake in the mail part eats all the memory, and the program crashes. Nobody can even look at a product now, though mails have nothing to do with that.", "idea": "Together they stand, together they fall.", "set": { "bug": 1 }, "panel": "crash" }, { "from": "client", "to": "gw", "msg": "Take it apart", "kind": "solution", "t": "Four small programs", "say": "Each part becomes a service of its own, with its own servers. The mail service still crashes, but the catalog does not notice. Nine in ten requests work again.", "idea": "What is apart does not fall together.", "set": { "split": 1 }, "panel": "crash" }, { "from": "client", "to": "gw", "msg": "Later is fine", "kind": "improvement", "t": "Do not wait for the mail", "say": "Orders still fail, because each one waits for its mail. Now it only puts a note in a line and is done. When the mail service is back, it works through the notes.", "idea": "Wait only for what you really need.", "set": { "later": 1 }, "panel": "crash" }, { "from": "client", "to": "gw", "msg": "The way", "kind": "trade-off", "t": "Now every question travels", "say": "The mistake is repaired. But a call to another service crosses the network, and an order asks for its 20 products one after the other. Twenty short trips make one long wait.", "idea": "Inside a program a call is free. Between services it is not.", "set": { "bug": 0, "chat": 1 }, "panel": "way" }, { "from": "client", "to": "gw", "msg": "Ask once", "kind": "solution", "t": "All 20 in one question", "say": "The order now sends one list and gets one answer. Most of the extra time is gone. And because nobody waits for the mail any more, an order is even quicker than in the one program.", "idea": "Few big questions beat many small ones.", "set": { "chat": 0 }, "panel": "way" }, { "from": "client", "to": "gw", "msg": "The chain", "kind": "trade-off", "t": "Small failures add up", "say": "Each service fails one time in a thousand. An order needs three of them, and fails if any one does. With twenty in a row, two orders in a hundred would fail.", "idea": "Every link you add can break.", "panel": "chain" }, { "from": "client", "to": "gw", "msg": "One front door", "kind": "improvement", "t": "A gateway", "say": "The phone app had to know every service, and each service checked who you are. Now there is one door in front. It checks who you are, stops who asks too often, and sends the request on. This is an **API gateway**.", "idea": "Do it once, at the door.", "set": { "gw": 1 }, "panel": "door" }, { "from": "client", "to": "gw", "msg": "Only what is needed", "kind": "insight", "t": "Five times as many lookers", "say": "On a busy evening only the catalog needs more servers. One program has to be copied as a whole, with everything in it. Services grow one by one.", "idea": "Copy the busy part, not the whole.", "panel": "grow" }, { "from": "client", "to": "gw", "msg": "The whole design", "kind": "complete design", "t": "What to remember", "say": "Give each service one job and its own data. Put one door in front, ask rarely, and let wait what can wait. And if you are a small team, one tidy program is often the better choice.", "idea": "Take it apart when it hurts, not before.", "panel": "sum" }] }], "play": { "intro": "A shop split into three services behind one gateway. 70% of traffic is browsing (catalog), 20% is orders, 10% is payments. Each service scales on its own: add servers only where they are needed.", "rps": 3e3, "flow": [{ "name": "Browse", "share": 0.7, "path": ["client", "gw", "catalog", "catdb"] }, { "name": "Orders", "share": 0.2, "path": ["client", "gw", "orders", "odb"] }, { "name": "Payments", "share": 0.1, "path": ["client", "gw", "pay", "ext"] }], "node": [{ "id": "gw", "n": 1, "cap": 6e4 }, { "id": "catalog", "n": 1, "cap": 3e3 }, { "id": "orders", "n": 1, "cap": 2e3 }, { "id": "pay", "n": 1, "cap": 1500 }, { "id": "catdb", "n": 1, "cap": 8e3 }, { "id": "odb", "n": 1, "cap": 4e3 }], "goal": [{ "text": "Push traffic until the **Catalog service** goes past 100%.", "overload": "catalog", "hold": 2, "win": "Browsing is most of the traffic, so catalog fills up first while the others are calm." }, { "text": "Serve **10,000** requests a second with p95 under **150 ms** and under **1%** errors.", "rps": 1e4, "p95": 150, "err": 1, "win": "You added servers mostly to catalog. In one big app you would have had to copy everything." }, { "text": "At **10,000** a second, **kill a server** and keep errors under **1%**.", "rps": 1e4, "killed": true, "err": 1, "win": "Each service needs its own spare: N + 1 per service, not just for the whole app." }, { "text": "Serve **50,000** a second with under **1%** errors.", "rps": 5e4, "err": 1, "win": "Services scale separately, and so must their databases. The catalog DB was next in line." }] } } });

// src/js/14-microservices.js
{
  let run = function(c, n, seed, keep = true) {
    let S = {};
    return kPlay({
      n,
      rate: c.rps,
      seed,
      keep,
      look: 9,
      setup(s) {
        if (c.split) Object.keys(WORK).forEach((k) => S[k] = s.st(k, WORKERS[k]));
        else S.app = s.st("app", 32);
      },
      *make(r, s) {
        const door = c.split && c.gw, order = r.order = s.R() < ORDERS ? 1 : 0, first = !c.split ? "app" : order ? "ord" : "cat", from = door ? "gw" : "u", way = door ? RTT / 2 - HOP : RTT / 2;
        const home = function* () {
          const k = r.bad ? "fail" : "res";
          if (door) {
            yield ["back", "gw", first, HOP, k];
            yield ["back", "u", "gw", way, k];
          } else yield ["back", "u", first, way, k];
        };
        if (door) {
          yield ["go", "u", "gw", way];
          yield CHECK;
          yield ["go", "gw", first, HOP];
        } else yield ["go", "u", first, way];
        if (!c.split) {
          if (c.bug) {
            r.bad = 1;
            yield* home();
            return;
          }
          yield ["in", S.app, order ? s.exp(WORK.ord) + ALL + s.exp(WORK.pay) + s.exp(WORK.mail) : s.exp(WORK.cat), from];
          if (s.R() < FAILS) r.bad = 1;
          yield* home();
          return;
        }
        yield ["in", S[first], s.exp(WORK[first]), from];
        if (s.R() < FAILS) r.bad = 1;
        if (order && !r.bad) {
          const ask = function* (k, ms) {
            yield ["go", "ord", k, HOP, "up"];
            yield ["in", S[k], ms, "ord", "up"];
            if (s.R() < FAILS / (k === "cat" && c.chat ? ITEMS : 1)) r.bad = 1;
            yield ["back", "ord", k, HOP, r.bad ? "fail" : "res"];
          };
          const t = s.t;
          for (let i = 0; i < (c.chat ? ITEMS : 1); i++) yield* ask("cat", c.chat ? LOOK : ALL);
          r.look = s.t - t;
          if (!r.bad) yield* ask("pay", s.exp(WORK.pay));
          if (!r.bad && c.later) s.side(function* () {
            yield ["go", "ord", "line", HOP, "ask"];
            if (c.bug) return;
            yield ["go", "line", "mail", HOP, "ask"];
            yield ["in", S.mail, s.exp(WORK.mail), "line", "ask"];
          });
          else if (!r.bad) {
            if (c.bug) {
              yield ["go", "ord", "mail", HOP, "up"];
              r.bad = 1;
              yield ["back", "ord", "mail", HOP, "fail"];
            } else yield* ask("mail", s.exp(WORK.mail));
          }
        }
        yield* home();
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", "Buyers", 0, 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    if (!c.split) {
      N.push(kPart("app", "app", tight ? "Shop" : "The whole shop", 4.2, 0, c.bug ? { state: "dead", tag: "Crashed" } : { tag: tight ? "" : "One program" }));
      E.push(["u", "app"]);
      return { nodes: N, edges: E };
    }
    const x = c.gw ? 2.4 : 0, f = c.gw ? "gw" : "u";
    if (c.gw) {
      N.push(kPart("gw", "gateway", tight ? "Door" : "Front door", 2.8, 0));
      E.push(["u", "gw"]);
    }
    N.push(kPart("cat", "app", "Catalog", ...kAt(x + 4, -2.2), { small: 1 }), kPart("ord", "app", "Orders", ...kAt(x + 3.4, 1.5), { small: 1 }), kPart("pay", "app", "Payments", ...kAt(x + 6.6, 0.3), { small: 1 }));
    E.push([f, "cat"], [f, "ord"], ["ord", "cat"], ["ord", "pay"]);
    if (c.later) {
      N.push(kPart("line", "queue", tight ? "Later" : "Mails to send", ...kAt(x + 3.6, 4.4), { small: 1 }));
      E.push(["ord", "line", "dash"], ["line", "mail", "dash"]);
    }
    N.push(kPart("mail", "worker", "Mails", ...kAt(x + 6.4, c.later ? 3.9 : 3.4), Object.assign({ small: 1, low: 1 }, c.bug ? { state: "dead", tag: "Crashed" } : {})));
    if (!c.later) E.push(["ord", "mail"]);
    return { nodes: N, edges: E };
  };
  const RTT = 40, HOP = 2, ORDERS = 0.1, WORK = { cat: 20, ord: 15, pay: 30, mail: 30 }, ITEMS = 20, LOOK = 2, ALL = 10, WORKERS = { cat: 16, ord: 8, pay: 8, mail: 4 }, FAILS = 1e-3, CHECK = 3;
  const base = { rps: 200, split: 0, bug: 0, later: 0, chat: 0, gw: 0 };
  const needs = (c) => !c.split ? 1 : c.later ? 3 : 4, stops = (c) => c.bug && !(c.split && c.later);
  const orderFails = (c) => stops(c) ? 1 : 1 - Math.pow(1 - FAILS, needs(c)), pageFails = (c) => c.bug && !c.split ? 1 : FAILS;
  const solve = kKeep((c) => {
    const q = run(c, 14e3, 7, false).filter((r) => !r.bg).slice(1400), avg = (a) => a.reduce((s, r) => s + r.t3 - r.t0, 0) / a.length, ok = q.filter((r) => !r.bad), O = ok.filter((r) => r.order), P = ok.filter((r) => !r.order), all = { pages: pageFails(c), orders: orderFails(c) };
    return Object.assign(kStats(q, c.rps), { bad: 0, order: O.length ? avg(O) : NaN, page: P.length ? avg(P) : NaN, look: O.length && c.split ? O.reduce((s, r) => s + r.look, 0) / O.length : ALL }, all);
  });
  const like = (c, o) => solve(Object.assign({}, c, o)), pc = (v) => v >= 1 ? "all" : v < 95e-4 ? (v * 100).toFixed(1) + "%" : kPct(v);
  const PANELS = {
    one: (c, M) => ["One program", kRow("Looks at a product", "9 in 10") + kRow("Orders", "1 in 10") + kRow("A page takes", kMs(M.page)) + kRow("An order takes", kMs(M.order)) + kRow("One part crashes", "all of it stops", c.bug ? "bad" : "")],
    crash: (c, M) => ["The mail part crashed", kRow("Catalog", M.pages < 1 ? "works" : "down", M.pages < 1 ? "good" : "bad") + kRow("Orders", M.orders < 1 ? "work" : "fail", M.orders < 1 ? "good" : "bad") + kRow("Mails", c.split && c.later ? "wait in line" : "fail", c.later ? "warm" : "bad") + kRow("Pages that fail", pc(M.pages), M.pages > 0.01 ? "bad" : "good") + kRow("Orders that fail", pc(M.orders), M.orders > 0.01 ? "bad" : "good")],
    way: (c) => ["One order", kBars([["One program", { split: 0, bug: 0 }], ["Split, ask 20 times", { split: 1, chat: 1, bug: 0 }], ["Split, ask once", { split: 1, chat: 0, bug: 0 }]].map(([t, o]) => {
      const v = like(c, o).order;
      return [t, v, kMs(v), o.chat ? "bad" : "good", c.split === o.split && (!c.split || c.chat === o.chat)];
    })) + kRow("There and back", kMs(2 * HOP)) + kRow("20 products, one by one", kMs(ITEMS * (2 * HOP + LOOK)), c.chat ? "bad" : "") + kRow("All in one question", kMs(2 * HOP + ALL))],
    chain: (c) => {
      const p = (k) => 1 - Math.pow(1 - FAILS, k);
      return ["Each fails 1 time in 1,000", kBars([1, 3, 4, 20].map((k) => [k === 1 ? "Needs 1" : `Needs ${k}`, p(k), pc(p(k)), k > 4 ? "bad" : "good", k === needs(c)])) + `<p class="st-sum">1 − <b>0.999</b><sup>${needs(c)}</sup> = <b>${pc(p(needs(c)))}</b></p>` + kRow("Orders that fail", kN(p(needs(c)) * c.rps * ORDERS * 86400) + " a day")];
    },
    door: (c) => ["Who does what?", kRow("Who are you?", c.gw ? "front door" : "each service", c.gw ? "good" : "bad") + kRow("Too many requests", c.gw ? "front door" : "each service", c.gw ? "good" : "bad") + kRow("Phone app knows", c.gw ? "1 address" : "4 addresses", c.gw ? "good" : "bad") + kRow("It costs", c.gw ? kMs(CHECK + HOP * 2) : "nothing") + kRow("If the door is down", c.gw ? "all is down" : "–", c.gw ? "warm" : "")],
    grow: (c) => {
      const pages = 5, one = 4, own = 1;
      return ["Five times as many lookers", kBars([["One program", one * pages, pages * one + " servers", "bad", !c.split], ["Only the catalog", pages * own + 3, pages * own + 3 + " servers", "good", !!c.split]]) + kRow("Before", one + " servers") + kRow("One program", "copy everything") + kRow("Services", "copy the catalog")];
    },
    sum: (c, M) => ["The whole design", kRow("Each service", "one job, own data") + kRow("One front door", "checks and sends on") + kRow("What can wait", "waits in a line") + kRow("An order takes", kMs(M.order)) + kRow("Small team?", "one program is fine", "good")]
  };
  const failCard = (k, t, v) => ({ k, t, v, fmt: pc, tone: v > 0.01 ? "bad" : v > 35e-4 ? "warm" : "good" });
  SD_LIVE.microservices = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    legend: [["up", "between services"], ["ask", "later"], ["fail", "failed"]],
    slow: 8,
    cards: (c, M) => [{ k: "page", t: "A page takes", v: M.page, fmt: kMs, tone: "" }, { k: "order", t: "An order takes", v: M.order, fmt: kMs, tone: M.order > 220 ? "bad" : "" }, failCard("pages", "Pages that fail", M.pages), failCard("orders", "Orders that fail", M.orders)],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Requests", (v) => kN(v) + "/s"], ["split", "The shop is", (v) => v ? "four services" : "one program"], ["bug", "The mail part", (v) => v ? "crashes" : "works"], [(c) => c.split ? c.later : null, "An order", (v) => v ? "does not wait for the mail" : "waits for the mail"], [(c) => c.split ? c.chat : null, "Products are asked for", (v) => v ? "one by one" : "all at once"], ["gw", "A front door", (v) => v ? "yes" : "no"]], [["An order takes", (M) => M.order, kMs, true], ["Pages that fail", (M) => M.pages, pc, true], ["Orders that fail", (M) => M.orders, pc, true]]),
    operate: {
      start: { bug: 1, chat: 1 },
      rps: [50, 500],
      rate: "Requests",
      panels: [["crash", "The crash"], ["way", "The way"], ["chain", "The chain"], ["door", "The door"]],
      segs: [{ k: "split", t: "The shop is", o: [[0, "One program"], [1, "Four services"]] }, { k: "later", t: "Mails", when: (S) => S.split, o: [[0, "Order waits"], [1, "Sent later"]] }, { k: "chat", t: "20 products", when: (S) => S.split, o: [[1, "One by one"], [0, "All at once"]] }, { k: "gw", t: "Front door", when: (S) => S.split, o: [[0, "No"], [1, "Yes"]] }, { k: "bug", t: "The mail part", o: [[0, "Works"], [1, "Crashes"]] }],
      why(c, M) {
        if (c.bug && !c.split) return "The mail part ate all the memory. It shares one program with everything else, so **the whole shop** is down.";
        if (c.bug && !c.later) return "Buyers can look at products again. But an order waits for its mail, and that never comes, so **every order** fails.";
        if (!c.split) return `One program does it all. An order takes **${kMs(M.order)}**, and no question crosses a wire.`;
        return `${c.bug ? "Mails wait in line until the mail part is back. Nobody notices. " : ""}An order takes **${kMs(M.order)}**${c.chat ? `, and **${kMs(M.look)}** of that is asking for 20 products one by one` : ""}. It needs ${needs(c)} services, so ${pc(M.orders)} of orders fail on a normal day.`;
      },
      goals: [
        { text: "Let buyers **look at products** while the mail part is down.", test: (c, M) => c.bug === 1 && M.pages < 0.01, win: "What is apart does not fall together." },
        { text: "Let them **order**, too.", test: (c, M) => c.bug === 1 && M.orders < 0.01, win: "A mail can come a little later. An order cannot." },
        { text: "Bring an order **under 150 ms**.", test: (c, M) => c.split === 1 && M.orders < 0.01 && M.order < 150, win: "Every question costs a trip. So ask once." }
      ]
    }
  };
}
