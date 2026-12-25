import "./c.ZXCOIMIP.js";
import {
  SD_LIVE,
  kBars,
  kBusyCard,
  kCards,
  kDiff,
  kDots,
  kGrow,
  kKeep,
  kLoad,
  kMs,
  kN,
  kP99,
  kPart,
  kPct,
  kPlay,
  kRow,
  kStats
} from "./c.SGZOBP2X.js";
import {
  SD_CONCEPTS
} from "./c.FO75J3R7.js";
import "./c.7WWQHWH3.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.heavy.17.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "databases": { "learn": { "idea": ["A **relational** database (SQL) stores rows in tables with a fixed **schema**, links tables with keys, answers almost any question with **joins**, and wraps several changes in a **transaction** that is all-or-nothing (ACID). It is the right default for most data, and one large server goes a long way.", "**NoSQL** databases each drop some of that to be excellent at one thing. **Key-value** stores read and write by key in about a millisecond. **Document** stores keep flexible JSON documents. **Wide-column** stores spread huge write volumes across many machines. **Graph** databases follow relationships many steps deep. **Time-series** stores keep and roll up measurements over time.", "Choose by the data's shape and the questions you will ask, not by fashion. Then say what you give up: NoSQL stores usually have weaker joins, and many trade instant consistency for scale. Big systems often use several stores side by side, one per job (this is called polyglot persistence)."], "flow_title": "Choosing a store", "flow": [{ "t": "Money or strict rules?", "d": "relational, with transactions" }, { "t": "Only ever by key?", "d": "key-value" }, { "t": "Every item different?", "d": "document" }, { "t": "Endless writes, read by key + time?", "d": "wide-column" }, { "t": "Relationships many steps deep?", "d": "graph" }], "key": [{ "term": "Schema", "means": "The fixed shape of a table: its columns and their types." }, { "term": "Join", "means": "Combining rows from two tables that share a key, such as orders and users." }, { "term": "Transaction (ACID)", "means": "A group of changes that all happen, or none do, and are safe once committed." }, { "term": "Key-value", "means": "A store that only puts and gets values by key." }, { "term": "Document", "means": "A store of JSON-like records that can each have different fields." }, { "term": "Wide-column", "means": "A store that groups rows by a partition key and sorts them inside it, spread over many machines." }, { "term": "Partition key", "means": "The field that decides which machine a row lives on." }], "numbers": ["One large PostgreSQL server handles roughly **10,000 to 50,000** simple queries a second and **terabytes** of data.", "Redis answers in about **0.5 to 1 ms** and does **100,000+** operations a second per node.", "Cassandra clusters take **millions** of writes a second by adding nodes."], "how_intro": "The three chapters, then how to choose in practice.", "how": [{ "title": "Relational: tables, joins, transactions", "text": ["Use SQL when data has a clear shape, links to other data, and must stay correct: users, orders, payments, inventory.", "Transactions make several changes all-or-nothing, and the schema stops bad data getting in."], "sim": "live" }, { "title": "Key-value: the fastest lookup", "text": ["When you always know the key and want the value, nothing is faster or simpler. Sessions, carts, feature flags, rate-limit counters, and caches.", "The catch: you cannot ask by anything else."], "sim": "live" }, { "title": "Documents and wide columns", "text": ["Documents fit items whose fields vary and which are read whole: catalogs, profiles, CMS content.", "Wide-column stores fit huge append-heavy data read by one key in order: chat messages, activity feeds, sensor events."], "sim": "live" }, { "title": "Choose by the questions", "text": ["List the questions the app will ask (`orders for user X this month`, `session by ID`, `friends of friends`). Pick the store that answers the most important ones cheaply. Start with relational unless a question clearly needs something else."] }], "choose": [{ "q": "You are building a booking system for hotel rooms. Two people must never book the same room on the same night. Which store holds bookings?", "option": [{ "name": "A key-value store", "grade": "Weak", "text": "No transactions or constraints across keys, so two bookings can slip in at the same moment." }, { "name": "A relational database with a unique constraint on (room, night)", "grade": "Strong", "text": "The database itself refuses the second booking, inside a transaction. Correctness is built in.", "sim": "live" }, { "name": "A wide-column store", "grade": "Weak", "text": "Built for write volume, not for rules across rows." }] }, { "q": "A messaging app stores 10 billion messages a day, read back as `the latest 50 in this chat`. Which store?", "option": [{ "name": "One PostgreSQL server", "grade": "Weak", "text": "10 billion rows a day is over 100,000 writes a second, growing forever. One server will not keep up." }, { "name": "A wide-column store partitioned by chat ID, sorted by time", "grade": "Strong", "text": "Writes spread over many nodes, and `latest 50 in a chat` is a single sorted read of one partition.", "sim": "live" }, { "name": "A graph database", "grade": "Weak", "text": "There are no deep relationships to follow here, just lots of messages per chat." }] }], "tradeoffs": [{ "choice": "Default store for a new app", "pick": "relational (PostgreSQL)", "over": "a NoSQL store", "why": "Flexible queries, transactions and a schema that catches bugs. Add a specialised store when a real need appears." }, { "choice": "Huge, simple, key-based data", "pick": "key-value or wide-column", "over": "relational", "why": "Scales out by adding nodes with predictable latency, at the cost of joins and ad-hoc queries." }], "related": ["payments", "chat", "news-feed", "ticket-booking"], "interview": { "intro": "Interviewers want a reasoned choice per kind of data, with what you give up, not `NoSQL because it scales`.", "when": ["Right after you list the data and how it is read.", "When the data has very different shapes: money, sessions, messages.", "When the write volume is far beyond one server."], "say": [{ "weak": "We'll use MongoDB because NoSQL scales.", "strong": "Orders and payments go in PostgreSQL for transactions; sessions in Redis by session ID with a 30-minute TTL; messages in Cassandra partitioned by chat ID and sorted by time, since that is 100,000 writes a second read as `latest 50 in a chat`." }, { "weak": "SQL can't scale.", "strong": "One Postgres primary handles our 2,000 writes a second easily; reads go to replicas, and I'd shard by user ID only if writes grow tenfold." }], "traps": ["Picking NoSQL by fashion, or saying SQL cannot scale.", "Putting money in a store without transactions.", "Choosing a store before listing the questions the app asks."] }, "check": [{ "q": "Which store fits bank transfers best?", "options": ["Key-value", "Relational with transactions", "Time-series"], "answer": 1, "why": "Money needs all-or-nothing changes across rows." }, { "q": "What does a key-value store NOT do well?", "options": ["Get a value by key", "Answer questions by other fields", "Expire keys with a TTL"], "answer": 1, "why": "It only knows keys; anything else means scanning." }, { "q": "A catalog where every product has different attributes fits best in a...", "options": ["Document store", "Graph database", "Key-value store"], "answer": 0, "why": "Documents can each have their own fields." }, { "q": "`Friends of friends of friends who like jazz` is a natural question for a...", "options": ["Wide-column store", "Graph database", "Time-series database"], "answer": 1, "why": "Graphs follow relationships many steps deep cheaply." }, { "q": "What is a transaction?", "options": ["A fast read", "A group of changes that all happen or none do", "A copy of the database"], "answer": 1, "why": "All or nothing, and safe once committed." }] }, "sim": [{ "id": "live", "title": "SQL and NoSQL, live", "live": "databases", "intro": "An online bike shop has one relational database, and it is good at everything. Then the shop grows. You will move one job after the other to a store that is built for it, and learn which job must stay.", "outro": "Pages went to documents, positions to a wide-column store, sessions to a key-value store, and money stayed where the rules are. Now place the jobs yourself.", "step": [{ "from": "client", "to": "app", "msg": "Tables", "kind": "how it works", "t": "One database, many tables", "say": "Brands, bikes, sizes, photos, prices and reviews each have a table. For a product page the database looks up six of them and joins the rows. Every fact is stored **once**. This is a **relational** database, and you ask it in SQL.", "idea": "Each fact in one place, joined when you ask.", "panel": "page" }, { "from": "client", "to": "app", "msg": "Paying", "kind": "how it works", "t": "Both changes, or neither", "say": "One visit in ten ends with a purchase. Money is taken **and** a bike is reserved. If something breaks in between, the database undoes the first change as well. That is a **transaction**.", "idea": "All or nothing: the great strength of SQL databases.", "set": { "pay": "sql" }, "panel": "money" }, { "from": "client", "to": "app", "msg": "Three times busier", "kind": "problem", "t": "Spring comes", "say": "1,200 pages a second, and each click first asks: who is this? The database would have to be 111% busy. Most of that work is putting together the same pages again and again.", "idea": "First find out which job makes the work.", "set": { "rps": 1200, "sess": "sql" }, "panel": "work" }, { "from": "client", "to": "app", "msg": "Documents", "kind": "solution", "t": "Keep the page as it is shown", "say": "A **document** store keeps everything about a bike in one piece. One look, and the whole page is there. The relational database gets most of its time back.", "idea": "What is read together is stored together.", "set": { "page": "doc" }, "panel": "page" }, { "from": "client", "to": "app", "msg": "Copies", "kind": "trade-off", "t": "But now facts are repeated", "say": "The name of the brand is inside every document. When the brand changes its name, 5,000 documents have to change, and for a while some still show the old one. In tables it was one row.", "idea": "Quick to read, more work to change.", "panel": "copies" }, { "from": "client", "to": "app", "msg": "Bikes report", "kind": "problem", "t": "Rented bikes send where they are", "say": "3,000 positions arrive every second. For each, the relational database writes a row and changes three indexes. It is overloaded again, by data that nobody pays for.", "idea": "Endless small writes are a job of their own.", "set": { "track": "sql" }, "panel": "work" }, { "from": "client", "to": "app", "msg": "Wide-column", "kind": "solution", "t": "A store made for writing", "say": "A **wide-column** store only appends to a log and to memory, and sorts later. A position costs it almost nothing. You ask it one kind of question: where was bike 7 this morning?", "idea": "Quick writes, and questions you know in advance.", "set": { "track": "wide" }, "panel": "work" }, { "from": "client", "to": "app", "msg": "Key-value", "kind": "improvement", "t": "And who is this?", "say": "Each click asks for one small thing by one key. A **key-value** store holds these in memory and answers in a tenth of a millisecond. It cannot do much else, and need not.", "idea": "One key, one value, very fast.", "set": { "sess": "kv" }, "panel": "work" }, { "from": "client", "to": "app", "msg": "Money too?", "kind": "problem", "t": "So let us move the payments as well", "say": "Nothing ties two documents together here. When a server breaks between the two changes, the money is gone and no bike is reserved. That happens to one payment in two hundred.", "idea": "Do not give up rules that you need.", "set": { "pay": "doc" }, "panel": "money" }, { "from": "client", "to": "app", "msg": "The whole design", "kind": "complete design", "t": "Each job where it fits", "say": "Payments are back in the relational database. Pages, sessions and positions have their own stores. But each store is one more thing to run, so begin with one and add another only when a job hurts.", "idea": "Ask first what you will ask it.", "set": { "pay": "sql" }, "panel": "sum" }] }], "play": { "intro": "One shop, four kinds of database, each doing the job it is best at. Push the traffic and see which store fills up first.", "rps": 3e3, "flow": [{ "name": "Pay (relational)", "share": 0.1, "path": ["client", "app", "sql"] }, { "name": "Log in (key-value)", "share": 0.4, "path": ["client", "app", "kv"] }, { "name": "Product page (documents)", "share": 0.3, "path": ["client", "app", "doc"] }, { "name": "Activity (wide rows)", "share": 0.2, "path": ["client", "app", "wide"] }], "node": [{ "id": "app", "n": 3, "cap": 4e3 }, { "id": "sql", "cap": 2e3, "max": 6 }, { "id": "doc", "cap": 4e3 }, { "id": "wide", "cap": 2e4 }], "goal": [{ "text": "Push traffic until **PostgreSQL** goes past 100%.", "overload": "sql", "hold": 2, "win": "Transactions are the most expensive work, so the relational store fills first even with only 10% of requests." }, { "text": "Serve **30,000** requests a second with p95 under **120 ms** and under **1%** errors.", "rps": 3e4, "p95": 120, "err": 1 }, { "text": "At **12,000** a second, **kill a server** and keep errors under **1%**.", "rps": 12e3, "killed": true, "err": 1, "win": "Spare capacity means one dead server does not hurt anyone." }] } } });

// src/js/14-databases.js
{
  let run = function(c, n, seed, keep = true) {
    let S = {};
    return kPlay({
      n,
      rate: c.rps,
      seed,
      keep,
      look: 3,
      setup(s) {
        ["sql", "doc", "kv", "wide"].forEach((k) => S[k] = s.st(k, W));
        if (c.track) {
          const go = () => {
            if (!s.on()) return;
            s.side(function* () {
              yield ["go", "bikes", c.track, 20, "up"];
              yield ["in", S[c.track], COST.track[c.track], "bikes", "up"];
            });
            s.at(s.t + s.exp(1e3 / SPOTS), go);
          };
          go();
        }
      },
      *make(r, s) {
        const ask = function* (k, ms, cls) {
          yield ["go", "app", k, 0.5, cls || "ask"];
          yield ["in", S[k], ms * (0.6 + 0.8 * s.R()), "app", cls || "ask"];
          yield ["back", "app", k, 0.5];
        };
        yield ["go", "u", "app", RTT / 2];
        yield 1;
        if (c.sess) yield* ask(c.sess, COST.sess[c.sess]);
        yield* ask(c.page, COST.page[c.page]);
        if (c.pay && s.R() < PAYS) {
          r.pay = 1;
          if (c.pay === "doc" && s.R() < CRASH) {
            r.half = 1;
          }
          yield* ask(c.pay, COST.pay[c.pay], "row");
        }
        yield ["back", "u", "app", RTT / 2];
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", tight ? "Riders" : "Customers", 0, 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c);
    N.push(kPart("app", "app", tight ? "Shop" : "Bike shop", 3.4, 0));
    E.push(["u", "app"]);
    Object.keys(M.of).forEach((k) => {
      N.push(kPart(k, KIND[k], tight ? NAME[k].split("-")[0] : NAME[k], SPOT[k][0], SPOT[k][1], Object.assign({ low: k === "kv" ? 1 : 0 }, kLoad(M.of[k]), tight && M.of[k] < 1 ? { tag: "" } : {})));
      if (k !== "wide") E.push(["app", k]);
    });
    if (c.track) {
      N.push(kPart("bikes", "geo", tight ? "Bikes" : "Rented bikes", c.track === "wide" ? 6.1 : 5, c.track === "wide" ? 3.7 : 3.5, { small: 1 }));
      E.push(["bikes", c.track]);
    }
    return { nodes: N, edges: E };
  };
  const RTT = 40, W = 8, STEP = 0.5, MEM = 0.1, PAYS = 0.1, CRASH = 5e-3, SPOTS = 3e3;
  const COST = { page: { sql: 12 * STEP, doc: 2 * STEP }, sess: { sql: 2 * STEP, kv: MEM }, pay: { sql: 8 * STEP, doc: 4 * STEP }, track: { sql: 5 * STEP, wide: MEM } };
  const base = { rps: 400, page: "sql", sess: 0, pay: 0, track: 0 };
  const per = (c) => {
    const o = {};
    ["page", "sess", "pay", "track"].forEach((j) => {
      if (c[j]) o[c[j]] = (o[c[j]] || 0) + COST[j][c[j]] * (j === "pay" ? PAYS * c.rps : j === "track" ? SPOTS : c.rps);
    });
    Object.keys(o).forEach((k) => o[k] /= 1e3 * W);
    return o;
  };
  const solve = kKeep((c) => {
    const of = per(c), at = Object.keys(of).sort((a, b) => of[b] - of[a])[0], fix = c.track === "sql" ? SPOTS * COST.track.sql / 1e3 / W : 0, o = { of, at, busy: of[at], sql: of.sql || 0, half: c.pay === "doc" ? CRASH : 0, stores: Object.keys(of).length };
    o.cap = at === "sql" ? c.rps * Math.max(0, 1 - fix) / Math.max(1e-9, of.sql - fix) : c.rps / of[at];
    if (o.busy >= 1) return Object.assign(o, { stuck: true, out: Math.max(1, o.cap), bad: 0 });
    return Object.assign(kStats(run(c, 9e3, 7, false), c.rps), o);
  });
  const NAME = { sql: "Relational", doc: "Documents", kv: "Key-value", wide: "Wide-column" }, KIND = { sql: "sql", doc: "nosql", kv: "cache", wide: "nosql" }, SPOT = { kv: [2.2, 3.3], sql: [7.2, -0.7], doc: [5.4, -3.7], wide: [8.9, 1.9] };
  const like = (c, o) => solve(Object.assign({}, c, o));
  const PANELS = {
    page: (c, M) => ["One product page", kRow("From tables", "6 looks, 6 rows") + kRow("It takes", kMs(COST.page.sql)) + kRow("As a document", "1 look, 1 row") + kRow("It takes", kMs(COST.page.doc), "good") + kRow("Now", NAME[c.page])],
    work: (c, M) => {
      const J = [["Pages", "page", c.rps], ["Who are you?", "sess", c.rps], ["Paying", "pay", c.rps * PAYS], ["Bikes", "track", SPOTS]].filter((j) => c[j[1]] === "sql");
      return ["Work for the relational one", kBars(J.map(([t, j, n]) => [t, n * COST[j].sql / 1e3 / W, kPct(n * COST[j].sql / 1e3 / W), ""])) + kRow("Together", kPct(M.sql), M.sql >= 0.9 ? "bad" : "good") + (M.stuck ? kGrow(c.rps, M.out).split("</div>").slice(2).join("</div>") : "")];
    },
    copies: () => ["The brand gets a new name", kRow("Bikes of this brand", "5,000") + kRow("In tables", "1 row to change", "good") + kRow("In documents", "5,000 to change", "bad") + kRow("Until then", "old and new names")],
    money: (c) => ["Pay: take the money, reserve the bike", kRow("Two changes, in", NAME[c.pay || "sql"]) + kRow("If it breaks between", c.pay === "doc" ? "one is done" : "both are undone", c.pay === "doc" ? "bad" : "good") + kRow("Payments in a day", kN(c.rps * PAYS * 86400)) + kRow("Left half done", c.pay === "doc" ? kN(c.rps * PAYS * 86400 * CRASH) + " a day" : "none", c.pay === "doc" ? "bad" : "good")],
    who: () => ["Which store for which question?", kRow("Rules over many rows", "relational") + kRow("One thing, all of it", "documents") + kRow("One value by its key", "key-value") + kRow("Endless small writes", "wide-column")],
    sum: (c, M) => ["The whole design", Object.keys(M.of).map((k) => kRow(NAME[k], kPct(M.of[k]) + " busy")).join("") + kRow("Could serve", kN(M.cap) + " pages/s", "good")]
  };
  const W2 = { sql: "relational", doc: "documents", kv: "key-value", wide: "wide-column", 0: "not yet" };
  SD_LIVE.databases = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    legend: [["ask", "a query"], ["up", "a position"]],
    slow: 16,
    cards: (c, M) => kCards(M, [kBusyCard(M.busy, "Busiest store"), { k: "half", t: "Payments half done", v: M.half, fmt: kPct, tone: M.half ? "bad" : "good" }]),
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Pages", (v) => kN(v) + "/s"], ["page", "Product pages", (v) => W2[v]], ["sess", "Who are you?", (v) => W2[v]], ["pay", "Paying", (v) => W2[v]], ["track", "Bike positions", (v) => W2[v]]], [["Relational one busy", (M) => M.sql, kPct, true], ["Could serve", (M) => M.cap, (v) => kN(v) + "/s"], ["Payments half done", (M) => M.half, kPct, true], kP99]),
    operate: {
      start: { rps: 600, sess: "sql", pay: "sql", track: "sql", page: "doc" },
      rps: [100, 5e3],
      rate: "Pages",
      panels: [["work", "The work"], ["money", "Paying"], ["who", "Which one?"]],
      segs: [{ k: "page", t: "Product pages", o: [["sql", "Relational"], ["doc", "Documents"]] }, { k: "sess", t: "“Who are you?”", o: [["sql", "Relational"], ["kv", "Key-value"]] }, { k: "track", t: "Bike positions", o: [["sql", "Relational"], ["wide", "Wide-column"]] }, { k: "pay", t: "Paying", o: [["sql", "Relational"], ["doc", "Documents"]] }],
      why(c, M) {
        if (M.stuck) return `The ${NAME[M.at].toLowerCase()} store would have to be **${kPct(M.busy)}** busy. ${M.at === "sql" && c.track === "sql" ? "Each bike position makes it change a row and three indexes, 3,000 times a second." : M.at === "sql" && c.page === "sql" ? "Each page is put together from six tables." : "More of the same work does not fit on one machine."}`;
        if (M.half) return `Nothing here ties two documents together. When a server breaks between the two changes, the money is gone and the bike is not reserved: **${kN(c.rps * PAYS * 86400 * CRASH)}** times a day.`;
        return `${M.stores} kind${M.stores > 1 ? "s" : ""} of store. The busiest is ${NAME[M.at].toLowerCase()} with **${kPct(M.busy)}**. It could go on to about **${kN(M.cap)}** pages a second.${M.stores === 4 ? " The price: four systems to run and to back up." : ""}`;
      },
      goals: [
        { text: "Serve **2,000** pages a second.", test: (c, M) => c.rps >= 2e3 && !M.stuck, win: "You moved the jobs that hurt most." },
        { text: "Leave some payments **half done**.", test: (c, M) => M.half > 0, win: "Two changes that belong together need a transaction." },
        { text: "Make the payments whole again, still at 2,000 a second, with only **three** kinds of store.", test: (c, M) => c.rps >= 2e3 && !M.stuck && M.stores === 3 && !M.half, win: "Each store you do not need is one you do not have to run." },
        { text: "Serve **4,000** a second and lose no payment.", test: (c, M) => c.rps >= 4e3 && !M.stuck && !M.half, win: "Now the relational store keeps only what needs its rules." }
      ]
    }
  };
}
