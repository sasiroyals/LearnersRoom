import "./c.ZXCOIMIP.js";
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
} from "./c.P3HHSLS5.js";
import {
  SD_CONCEPTS
} from "./c.FO75J3R7.js";
import "./c.PNW5TQZU.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.heavy.16.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "cqrs": { "learn": { "idea": ["Writes want **normalised** data: each fact once, enforced by constraints. Reads want **denormalised** data: everything one page needs in one place. When the two conflict at scale, CQRS splits them: **commands** go to a write model, **queries** go to read models built for them.", "The simplest read model lives in the **same database**, updated in the **same transaction** (a summary table, a materialised view): cheaper reads, no staleness, no new systems. A **separate read store** (a search engine, a cache, a document store) fed by **events** scales further and supports other query types, but is **eventually consistent** and is more to operate.", "CQRS is a tool for a specific pressure: reads and writes with very different shapes or volumes. For most CRUD screens one model is simpler and better. Anything that must be exact, such as the price actually charged, is read from the write model."], "flow_title": "Commands and queries", "flow": [{ "t": "Command", "d": "validated against the write model" }, { "t": "Update read models", "d": "same transaction, or via events" }, { "t": "Query", "d": "a read model shaped for that screen" }], "key": [{ "term": "Command", "means": 'A request that changes state, such as "change price". Validated against the write model.' }, { "term": "Query", "means": "A request that only reads. Served from a read model." }, { "term": "Read model (projection)", "means": "Data reshaped for a particular query, derived from the write model." }, { "term": "Denormalise", "means": "Store data already joined or aggregated, at the cost of updating several places on write." }, { "term": "Eventual consistency", "means": "A read model fed asynchronously catches up shortly after a write, not at once." }], "numbers": ["20,000 views a second × 3 ms of CPU = **60 cores** of joins; × 0.2 ms = **4 cores** with a read model.", "A separate read store fed by events is typically **tens to hundreds of milliseconds** behind.", "Read-heavy products often see **100 or more reads per write**."], "how_intro": "The three chapters on the left. Press Watch it to replay one.", "how": [{ "title": "When one model hurts", "text": ["The write model is normalised: right for writes, expensive to read at scale.", "Every page view recomputes the same join."], "sim": "live" }, { "title": "A read model in the same transaction", "text": ["Update a denormalised row whenever the data changes; reads fetch one row.", "No staleness, no new system: often all that is needed."], "sim": "live" }, { "title": "A separate read store", "text": ["Feed a search engine or cache with events from the write side.", "Scales independently, supports new query types, and lags slightly."], "sim": "live" }], "choose": [{ "q": "A product page joins four tables and the database is saturated by reads. Writes are rare. What do you do first?", "option": [{ "name": "Split into microservices with separate databases", "grade": "Weak", "text": "Much more complexity, and the join still has to happen somewhere.", "sim": "live" }, { "name": "Add a read model table updated in the write's transaction", "grade": "Strong", "text": "Reads become one-row lookups, with no staleness and no new systems.", "sim": "live" }] }, { "q": "Shoppers need full-text search with filters over 10 million products. Where do queries go?", "option": [{ "name": "SQL LIKE queries on the write database", "grade": "Weak", "text": "Slow, no relevance ranking, and heavy load on the write side.", "sim": "live" }, { "name": "A search engine read model fed by change events", "grade": "Strong", "text": "The right engine for the query, with a short, stated lag.", "sim": "live" }] }], "tradeoffs": [{ "choice": "Read model", "pick": "same database, same transaction", "over": "a separate store", "why": "No staleness or new infrastructure, while it keeps up." }, { "choice": "At larger scale or for new query types", "pick": "a separate read store fed by events", "over": "one database", "why": "Independent scaling and the right engine, accepting eventual consistency." }], "related": ["product-search", "news-feed", "leaderboard"], "interview": { "when": ["When reads vastly outnumber writes and the read shape needs joins or aggregates.", "When a design needs search, feeds or analytics alongside a transactional database."], "say": [{ "weak": "We'll use CQRS and event sourcing.", "strong": "Writes go to normalised Postgres tables; product pages read one precomputed row updated in the same transaction, so no staleness. Search is a separate Elasticsearch read model fed by CDC, a few hundred milliseconds behind, and checkout re-reads prices from Postgres." }, { "weak": "Reads and writes use different databases.", "strong": "The read store is eventually consistent, so anything exact, like the price charged, comes from the write model." }], "traps": ["Using CQRS for a simple CRUD screen.", "Forgetting that event-fed read models lag.", "Charging customers from a stale read model."] }, "check": [{ "q": "What does CQRS separate?", "options": ["Services from databases", "The model used for writes from the models used for reads", "Caches from databases"], "answer": 1, "why": "Command Query Responsibility Segregation." }, { "q": "A read model updated in the same transaction as the write is…", "options": ["Eventually consistent", "Always consistent with the write", "Never consistent"], "answer": 1, "why": "Same database, same transaction." }, { "q": "What is the main cost of a separate read store fed by events?", "options": ["It can't scale", "It lags writes and is more to operate", "It needs joins"], "answer": 1, "why": "Eventual consistency and another system to run." }, { "q": "Where should the price actually charged at checkout be read from?", "options": ["The search index", "The write model", "The browser"], "answer": 1, "why": "Anything that must be exact comes from the source of truth." }] }, "sim": [{ "id": "live", "title": "CQRS, live", "live": "cqrs", "intro": "Most people only look, and a few buy. But looking is so much work for the database that buying gets stuck. You will give each of them a place of its own.", "outro": "Tidy tables for orders, ready pages for looking, and a copier between them. Now the evening rush is here. Separate them yourself.", "step": [{ "from": "client", "to": "api", "msg": "One set of tables", "kind": "how it works", "t": "Tidy, and enough for now", "say": "Prices, stock and stars each have their own table, so every fact is written down once. An order changes a few rows. A page is put together from all four tables, each time anew.", "idea": "Good for writing. Work for reading.", "panel": "join" }, { "from": "client", "to": "api", "msg": "The evening", "kind": "problem", "t": "Six times as many", "say": "Now 600 requests come each second. Putting pages together needs more than the database has. It falls behind, and nobody gets an answer.", "idea": "A page is asked for much more often than it changes.", "set": { "rps": 600 }, "panel": "join" }, { "from": "client", "to": "api", "msg": "Orders wait, too", "kind": "impact", "t": "In the same line", "say": "An order itself is hardly any work. But it stands in one line with all the pages. The few who want to pay wait for the many who only look.", "idea": "Reading can stop the selling.", "panel": "who" }, { "from": "client", "to": "api", "msg": "A ready page", "kind": "solution", "t": "Put together once", "say": "The database now keeps a second table with finished pages. An order changes it in the same step. A page is then a single row, and most of the work is gone.", "idea": "Do the work when something changes, not when somebody looks.", "set": { "way": "table" }, "panel": "write" }, { "from": "client", "to": "api", "msg": "More kinds of pages", "kind": "problem", "t": "Each order pays for all", "say": "Now there are six: search, bestsellers, the seller’s list and so on. Every order has to change all six before it is done, and takes much longer.", "idea": "Each ready page makes writing slower.", "set": { "views": 6 }, "panel": "write" }, { "from": "client", "to": "api", "msg": "A store of its own", "kind": "solution", "t": "The order does not wait", "say": "Ready pages move to a store that is made for reading. An order writes only itself. A copier carries the changes over, twice a second. Separate ways for writing and reading are called **CQRS**.", "idea": "Two jobs, two places.", "set": { "way": "store" }, "panel": "most" }, { "from": "client", "to": "api", "msg": "A little behind", "kind": "trade-off", "t": "“Where is my order?”", "say": "A buyer orders and looks at the list a moment later. The copier has not been there yet, so for most of them the order is missing. Some will order again.", "idea": "What is copied is always a little old.", "panel": "old" }, { "from": "client", "to": "api", "msg": "See your own", "kind": "solution", "t": "Read it at the source", "say": "Who has just ordered gets their list from the orders themselves. That is a short list, so it costs little. Everybody else can live with half a second.", "idea": "Be exact for the one who notices.", "set": { "own": 1 }, "panel": "old" }, { "from": "client", "to": "api", "msg": "Grow one side", "kind": "improvement", "t": "5,000 a second", "say": "Many more people look. We add a second read store and leave the orders alone. Each side now grows by itself.", "idea": "Buy more only of what is short.", "set": { "rps": 5e3, "copies": 2 }, "panel": "most" }, { "from": "client", "to": "api", "msg": "The price", "kind": "trade-off", "t": "Not for every site", "say": "There are two stores to run, and a copier that must never stop. In return, a new kind of page can be built from the orders at any time. A small site does not need any of this.", "idea": "Use it where reading hurts, and only there.", "set": { "rps": 600, "copies": 1 }, "panel": "cost" }, { "from": "client", "to": "api", "msg": "The whole design", "kind": "complete design", "t": "What to remember", "say": "Write to tidy tables. Read from pages that are ready. Carry changes over a moment later, and show people their own changes at once.", "idea": "Shape each side for its job.", "panel": "sum" }] }], "play": { "intro": "Reads go to the read model, writes go to the write model. Push page views up and see where the load lands.", "rps": 2e3, "flow": [{ "name": "Page views", "share": 0.95, "path": ["client", "api", "view"] }, { "name": "Writes", "share": 0.05, "path": ["client", "api", "db"] }], "goal": [{ "text": "Push page views until the **read model** goes past 100%.", "overload": "view", "hold": 2, "win": "Even a read model has a limit; that is when you add replicas or a separate read store." }, { "text": "Handle **8,000** requests a second with p95 under **200 ms** and under **1%** errors.", "rps": 8e3, "p95": 200, "err": 1 }] } } });

// src/js/14-cqrs.js
{
  let run = function(c, n, seed, keep = true) {
    let D, V = [], wait = [];
    return kPlay({
      n,
      rate: c.rps,
      seed,
      keep,
      look: 10,
      setup(s) {
        D = s.st("db", DBW);
        for (let i = 0; i < c.copies; i++) V.push(s.st("v" + i, VIEWW));
        if (c.way === "store") {
          const tick = () => {
            const w = wait;
            wait = [];
            if (w.length) s.side(function* () {
              yield ["go", "db", "relay", 2, "cdc"];
              yield ["all", V.map((v) => (function* () {
                yield ["go", "relay", v.id, 2, "cdc"];
                yield APPLY;
              })())];
              w.forEach((o) => {
                o.seen = s.t;
              });
            });
            if (s.on()) s.at(s.t + EVERY, tick);
          };
          s.at(EVERY * 0.5, tick);
        }
      },
      *make(r, s) {
        const u = s.R(), kind = r.kind = u < WRITES ? "w" : u < 2 * WRITES ? "own" : "r";
        yield ["go", "u", "api", RTT / 2];
        let at = "db", S = D, ms2 = JOIN;
        if (kind === "w") ms2 = writeMs(c);
        else if (kind === "own") ms2 = MINE;
        else if (c.way === "table") ms2 = READ;
        if (c.way === "store" && kind !== "w" && !(kind === "own" && c.own)) {
          S = V[Math.floor(s.R() * V.length)];
          at = S.id;
          ms2 = READ;
        }
        yield ["go", "api", at, 2, kind === "w" ? "up" : "req"];
        yield ["in", S, s.exp(ms2), "api", kind === "w" ? "up" : "req"];
        if (kind === "w" && c.way === "store") {
          wait.push(r);
          r.seen = Infinity;
          r.done = s.t;
        }
        yield ["back", "api", at, 2, "res"];
        yield ["back", "u", "api", RTT / 2, "res"];
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", "Buyers", 0, 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c), b = M.busy, st = b >= 1 ? "over" : b >= 0.7 ? "warm" : "ok";
    N.push(kPart("api", "app", "Shop", 3, 0));
    E.push(["u", "api"], ["api", "db"]);
    if (c.way !== "store") {
      N.push(kPart("db", "sql", c.way === "table" ? tight ? "Database" : "Database, with ready pages" : "Database", 6.6, 0, { state: st, tag: b >= 1 ? "Overloaded" : kPct(b) + " busy" }));
      return { nodes: N, edges: E };
    }
    N.push(kPart("db", "sql", "Orders", ...kAt(5.4, -1.9), { tag: tight ? "" : kPct(b) + " busy", state: st }), kPart("relay", "worker", "Copier", ...kAt(8.4, tight ? 0.2 : -0.4), { small: 1 }));
    E.push(["db", "relay", "dash"]);
    for (let i = 0; i < c.copies; i++) {
      N.push(kPart("v" + i, "cache", c.copies > 1 ? (tight ? "" : "Pages ") + (i + 1) : tight ? "Pages" : "Ready pages", ...c.copies > 1 ? kAt(3.6 + i * 3.4, 2.6 + (i ? 0.5 : 0)) : kAt(5.6, 2.2), { small: c.copies > 1 ? 1 : 0, low: 1, tag: tight || c.copies > 1 ? "" : "Half a second behind" }));
      E.push(["api", "v" + i], ["relay", "v" + i, "dash"]);
    }
    return { nodes: N, edges: E };
  };
  const RTT = 40, WRITES = 0.1, DBW = 16, VIEWW = 8, JOIN = 40, READ = 2, MINE = 5, ONE = 10, UP = 8, EVERY = 500, AFTER = 200, APPLY = 5;
  const base = { rps: 100, way: "one", views: 1, own: 0, copies: 1 };
  const readMs = (c) => c.way === "one" ? JOIN : READ, writeMs = (c) => ONE + (c.way === "table" ? c.views * UP : 0);
  const dbBusy = (c) => c.rps * (WRITES * writeMs(c) + (c.way === "store" ? c.own ? WRITES * MINE : 0 : WRITES * MINE + (1 - 2 * WRITES) * readMs(c))) / 1e3 / DBW;
  const viewBusy = (c) => c.way === "store" ? c.rps * (1 - WRITES * (c.own ? 2 : 1)) * READ / 1e3 / VIEWW / c.copies : 0;
  const solve = kKeep((c) => {
    const busy = dbBusy(c), X = { busy, view: viewBusy(c), lag: c.way === "store" ? EVERY / 2 : 0 };
    X.old = c.way === "store" && !c.own ? Math.max(0, 1 - (AFTER - 4 - APPLY) / EVERY) : 0;
    if (busy >= 1 || X.view >= 1) return Object.assign(X, { stuck: true, out: c.rps / Math.max(busy, X.view), bad: 0, r: NaN, w: busy >= 1 ? NaN : ONE + 44 });
    const q = run(c, 12e3, 7, false).filter((r) => !r.bg).slice(1200), mean = (a) => a.reduce((s, r) => s + r.t3 - r.t0, 0) / a.length;
    return Object.assign(kStats(q, c.rps), X, { r: mean(q.filter((r) => r.kind === "r")), w: mean(q.filter((r) => r.kind === "w")) });
  });
  const cap = (c) => c.rps / Math.max(dbBusy(c), viewBusy(c)), of = (c, o) => Object.assign({}, c, o);
  const PANELS = {
    join: (c, M) => ["One page", kRow("Product", "table 1") + kRow("Price", "table 2") + kRow("Stock", "table 3") + kRow("Stars", "table 4") + kRow(c.way === "one" ? "Put together in" : "Ready, read in", kMs(readMs(c)), c.way === "one" ? "bad" : "good") + kRow("Database is", kPct(M.busy) + " busy", M.busy >= 1 ? "bad" : "")],
    who: (c) => {
      const w = WRITES * writeMs(c), r = (1 - 2 * WRITES) * readMs(c), a = c.rps / 1e3;
      return ["Who keeps it busy?", kBars([["Pages", r * a, (r * a).toFixed(1) + " cores", r * a > 8 ? "bad" : ""], ["Orders", w * a, (w * a).toFixed(1) + " cores", ""]]) + kRow("Cores there", DBW) + kRow("Pages", "wait in line", "bad") + kRow("Orders", "in the same line", "bad")];
    },
    write: (c, M) => ["One order", kRow("Write the order", kMs(ONE)) + kRow("Change ready pages", c.way === "table" ? `${c.views} × ${kMs(UP)}` : "later, by the copier", c.way === "table" && c.views > 2 ? "bad" : "") + kRow("Database works", kMs(writeMs(c)), c.way === "table" && c.views > 2 ? "bad" : "good") + kRow("Database busy", kPct(M.busy)) + kRow("An order takes", kMs(M.w))],
    most: (c) => ["How many a second?", kBars([["One set of tables", { way: "one" }], ["Ready table", { way: "table" }], ["Own store", { way: "store", copies: 1 }], ["Two stores", { way: "store", copies: 2 }]].map(([t, o]) => {
      const x = of(c, o), v = cap(x);
      return [t, v, kN(v), v < c.rps ? "bad" : "good", c.way === o.way && (c.way !== "store" || c.copies === o.copies)];
    })) + kRow("Asked for", kN(c.rps) + "/s")],
    old: (c, M) => ["“Where is my order?”", kRow("Copied every", kMs(EVERY)) + kRow("The buyer looks after", kMs(AFTER)) + kRow("Reads from", c.own ? "the orders" : "the ready page") + kRow("Order is missing", kPct(M.old), M.old > 0.01 ? "bad" : "good") + kRow("Others see it", "half a second later")],
    cost: () => ["What it costs you", kRow("Two stores", "to run and to pay") + kRow("The copier", "must not stop") + kRow("Pages", "a little behind", "warm") + kRow("A new page", "built from orders", "good") + kRow("Small site", "do not do it")],
    sum: (c, M) => ["The whole design", kRow("Orders go to", "tidy tables") + kRow("Pages come from", "ready pages") + kRow("Your own order", "from the orders") + kRow("A page takes", kMs(M.r), "good") + kRow("An order takes", kMs(M.w), "good")]
  };
  const ms = (v) => isFinite(v) ? kMs(v) : "no limit";
  SD_LIVE.cqrs = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    legend: [["up", "an order"], ["cdc", "a copy"]],
    slow: 8,
    cards: (c, M) => [{ k: "r", t: "A page takes", v: M.r, fmt: ms, tone: isFinite(M.r) ? "" : "bad" }, { k: "w", t: "An order takes", v: M.w, fmt: ms, tone: isFinite(M.w) ? M.w > 90 ? "warm" : "" : "bad" }, { k: "busy", t: "Database busy", v: M.busy, fmt: kPct, tone: M.busy >= 1 ? "bad" : M.busy >= 0.7 ? "warm" : "good" }, { k: "old", t: "Miss their new order", v: M.old, fmt: kPct, tone: M.old > 0.01 ? "bad" : "good" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Requests", (v) => kN(v) + "/s"], ["way", "Pages come from", (v) => ({ one: "four tables", table: "a ready table", store: "a store of their own" })[v]], [(c) => c.way === "one" ? null : c.views, "Kinds of ready pages"], [(c) => c.way === "store" ? c.own : null, "Your own order comes from", (v) => v ? "the orders" : "the ready page"], [(c) => c.way === "store" ? c.copies : null, "Read stores"]], [["Database busy", (M) => M.busy, kPct, true], ["A page takes", (M) => isFinite(M.r) ? M.r : Infinity, ms, true], ["An order takes", (M) => isFinite(M.w) ? M.w : Infinity, ms, true], ["Miss their order", (M) => M.old, kPct, true]]),
    operate: {
      start: { rps: 600 },
      rps: [50, 6e3],
      rate: "Requests",
      panels: [["who", "Who works"], ["write", "One order"], ["most", "How many"], ["old", "My order"]],
      segs: [{ k: "way", t: "Pages come from", o: [["one", "Four tables"], ["table", "A ready table"], ["store", "Own store"]] }, { k: "views", t: "Kinds of pages", when: (S) => S.way !== "one", o: [[1, "1"], [6, "6"]] }, { k: "own", t: "Your own order", when: (S) => S.way === "store", o: [[0, "From the page"], [1, "From the orders"]] }, { k: "copies", t: "Read stores", when: (S) => S.way === "store", o: [[1, "1"], [2, "2"]] }],
      fix(c) {
        if (c.way !== "store") {
          c.own = 0;
          c.copies = 1;
        }
        return c;
      },
      why(c, M) {
        if (M.stuck) return M.busy >= 1 ? `The database needs **${(M.busy * DBW).toFixed(0)} cores** and has ${DBW}. ${c.way === "one" ? "Nearly all of it is putting pages together, and orders stand in the same line." : c.way === "table" ? `Every order also changes ${c.views} ready pages.` : "It is the orders alone now."}` : `The ready pages are asked **${kN(c.rps)}** times a second. One store cannot do that.`;
        if (c.way === "one") return `Every page is put together from four tables. The database is **${kPct(M.busy)}** busy.`;
        if (c.way === "table") return `Pages lie ready, so they need ${kMs(READ)} of work. But an order changes them too, and keeps the database busy for **${kMs(writeMs(c))}** instead of ${kMs(ONE)}.`;
        return `Orders and pages no longer meet. The database is **${kPct(M.busy)}** busy. ${c.own ? "Who just ordered reads from the orders, and sees it." : `But **${kPct(M.old)}** of buyers do not find what they just ordered.`}`;
      },
      goals: [
        { text: "Serve **600** a second or more.", test: (c, M) => c.rps >= 600 && !M.stuck, win: "The work is done once per order, not once per page." },
        { text: "Have **6 kinds** of pages and an order under **70 ms**.", test: (c, M) => c.rps >= 600 && c.views === 6 && !M.stuck && M.w < 70, win: "The order no longer waits for the pages." },
        { text: "Now let every buyer **find** their new order.", test: (c, M) => c.way === "store" && !M.stuck && M.old < 0.01, win: "Others can wait half a second. The buyer cannot." }
      ]
    }
  };
}
