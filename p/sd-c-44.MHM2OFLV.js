import {
  SD_LIVE,
  kAt,
  kBars,
  kDiff,
  kDots,
  kKeep,
  kLoad,
  kMs,
  kN,
  kPart,
  kPct,
  kPlay,
  kRow,
  kStats
} from "./c.VTTG7CTT.js";
import "./c.A2G6DJ4Z.js";
import {
  SD_CONCEPTS
} from "./c.A6JT3LUN.js";
import "./c.SYNBFMHN.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.heavy.44.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "outbox-cdc": { "learn": { "idea": ["A service changes its database and must announce it: an order placed, a price changed. Writing to the database and then to a broker is a **dual write**: a crash, deploy or broker hiccup between the two leaves them disagreeing, and no retry inside the request can fully fix it, because the process may die before the retry.", "The **transactional outbox** makes the announcement part of the change: insert an event row into an outbox table in the same transaction. Then move outbox rows to the broker. A **polling relay** queries the table, publishes and marks rows sent: simple, a little slow, and it adds queries and updates. **Change data capture** reads the database's log (PostgreSQL logical replication, MySQL binlog, MongoDB change streams) and publishes committed changes in commit order, fast and without polling, at the cost of running a connector and watching its replication slot.", "Either way delivery is **at least once**: after a crash, an event can be published again. Consumers must be idempotent. CDC can also capture ordinary tables directly, without an outbox, but then your internal schema becomes everyone's contract; an outbox keeps events deliberate."], "flow_title": "Outbox, end to end", "flow": [{ "t": "One transaction", "d": "the change and its outbox row" }, { "t": "Move it", "d": "a polling relay, or CDC from the log" }, { "t": "Publish", "d": "to the broker, keyed for ordering" }, { "t": "Consume", "d": "at least once, so idempotently" }], "key": [{ "term": "Dual write", "means": "Writing the same fact to two systems separately; a failure between the writes leaves them inconsistent." }, { "term": "Transactional outbox", "means": "An outbox table written in the same transaction as the business change, later relayed to a broker." }, { "term": "Change data capture (CDC)", "means": "Turning a database's committed changes, read from its log, into a stream of events." }, { "term": "Write-ahead log (WAL)", "means": "The database's log of every change, written before data files; replicas and CDC read it." }, { "term": "Replication slot", "means": "A PostgreSQL bookmark that keeps log for a consumer until it confirms it has read it." }, { "term": "SKIP LOCKED", "means": "A SQL clause that skips rows another transaction has locked, so several relay workers can share a table without clashing." }], "numbers": ["A polling relay adds **half its interval** of delay on average, one query per poll, and one update per event.", "CDC typically publishes within **tens to hundreds of milliseconds** of the commit.", "A busy database writes **megabytes of log a second**; a stalled slot keeps all of it."], "how_intro": "The three chapters on the left. Press Watch it to replay one.", "how": [{ "title": "Polling relay", "text": ["The relay polls for unsent rows, publishes them and marks them sent. Several relays can share the work with FOR UPDATE SKIP LOCKED, but then events of one order may leave out of order unless work is split by key.", "Good enough for moderate volumes, and needs nothing beyond the database."], "sim": "live" }, { "title": "Change data capture", "text": ["A connector reads committed changes from the log through a replication slot and publishes them in commit order. Rolled-back transactions never appear.", "No polling queries, no mark-sent updates; old outbox rows can be deleted straight away."], "sim": "live" }, { "title": "When the reader stops", "text": ["Nothing is lost: the slot remembers the position. But the database must retain all log since then, which can fill its disk.", "Monitor slot lag and alert long before the disk is at risk."], "sim": "live" }], "choose": [{ "q": 'A service must publish OrderPlaced reliably. The team proposes "commit, then publish, with three retries". Your answer?', "option": [{ "name": "Fine, three retries is plenty", "grade": "Weak", "text": "The process can crash between the commit and the first attempt; then no retry ever happens." }, { "name": "Outbox row in the same transaction, relayed by polling or CDC", "grade": "Strong", "text": "The event exists exactly when the order does. Consumers handle the occasional duplicate.", "sim": "live" }] }, { "q": "Thousands of events a second, and consumers want them within 100 ms. Polling or CDC?", "option": [{ "name": "Polling every 10 ms", "grade": "Weak", "text": "100 queries a second per relay and an update per event, all on the primary database." }, { "name": "CDC from the database log", "grade": "Strong", "text": "Fast, ordered and adds no queries. Watch the replication slot.", "sim": "live" }] }], "tradeoffs": [{ "choice": "Moving outbox rows", "pick": "polling at modest volume, CDC at high volume", "over": "one answer for all", "why": "Polling needs nothing new to run; CDC is faster and cheaper on the database but is another system to operate." }, { "choice": "What CDC captures", "pick": "an explicit outbox table", "over": "raw business tables", "why": "Events stay a deliberate contract instead of exposing internal schema." }], "related": ["payments", "email-delivery", "audit-log"], "interview": { "when": ["Whenever a write must trigger events for other services.", "When asked how a search index or cache stays in sync with the database."], "say": [{ "weak": "After saving the order we publish to Kafka.", "strong": "The order and an outbox row commit together; Debezium reads the WAL and publishes the outbox rows to Kafka keyed by order ID, at least once, and consumers dedupe on the event ID." }, { "weak": "We keep Elasticsearch in sync from the app.", "strong": "CDC streams committed changes to Kafka, and an indexer applies them to Elasticsearch in commit order, so the index never sees a rolled-back write and can be rebuilt by replaying." }], "traps": ['Treating "commit then publish, with retries" as reliable.', "Forgetting delivery is at least once.", "Running CDC without monitoring replication-slot lag."] }, "check": [{ "q": "What problem does the transactional outbox solve?", "options": ["Slow queries", "Keeping a database change and its event consistent despite crashes between two writes", "Encrypting events"], "answer": 1, "why": "The event is committed with the change, so they cannot disagree." }, { "q": "Where does CDC read changes from?", "options": ["By polling tables", "The database's commit log (WAL, binlog)", "Application logs"], "answer": 1, "why": "The log already records every committed change, in order." }, { "q": "Why must outbox consumers be idempotent?", "options": ["Kafka requires it", "A relay or connector can publish an event again after a crash", "Events are encrypted"], "answer": 1, "why": "Delivery is at least once." }, { "q": "What risk does a stalled CDC replication slot create?", "options": ["Lost events", "The database keeps all log since the slot's position and can run out of disk", "Duplicate orders"], "answer": 1, "why": "Nothing is lost, but retained log grows until the reader catches up." }] }, "sim": [{ "id": "live", "title": "Outbox and change data capture, live", "live": "outbox-cdc", "intro": "An order must be saved in the database, and others must hear of it: the mails, the stock. That is two places to write to, and the service can die between them. Here every order is followed to see where it ends.", "outro": "You lost orders between two writes, invented some, put both in one box, and read them out of the database's own log. Now choose how the others hear of it.", "step": [{ "from": "client", "to": "api", "msg": "Save, then tell", "kind": "how it works", "t": "Two writes, one after the other", "say": "The order service saves the order, then it writes “order placed” into a topic. From there the mails and the stock read it. As long as nothing breaks, all is well.", "idea": "Two places, two writes.", "panel": "steps" }, { "from": "client", "to": "api", "msg": "In between", "kind": "problem", "t": "Saved, and nobody knows", "say": "On this board, one time in a hundred the service dies, or is restarted, right between the two. The order is in the database, the buyer has paid, and nobody will ever send the lamp.", "idea": "There is always a moment between two writes.", "set": { "crash": 1 }, "panel": "day" }, { "from": "client", "to": "api", "msg": "The other way round", "kind": "impact", "t": "Told, and never saved", "say": "Then tell first, and save afterwards? Now the mail says “your lamp is on its way”, and there is no order. The gap is still there. It only does different damage.", "idea": "Changing the order does not close the gap.", "set": { "how": "first" }, "panel": "day" }, { "from": "client", "to": "api", "msg": "The outbox", "kind": "solution", "t": "Order and event in one step", "say": "The event now goes into a second table in the **same database**, the outbox. One transaction saves both, or none. A small sender reads the outbox and tells the topic.", "idea": "One write that carries both.", "set": { "how": "box" }, "panel": "box" }, { "from": "client", "to": "api", "msg": "How often?", "kind": "trade-off", "t": "The sender has to look", "say": "The sender looks into the outbox once a second, so the others hear half a second later on average. Looking more often is quicker, and more work for the database, all day long.", "idea": "Asking again and again has a price.", "panel": "every" }, { "from": "client", "to": "api", "msg": "Told twice", "kind": "problem", "t": "It dies here too", "say": "The sender tells the topic and dies before it crosses the event off. After the restart it tells it again. Lost is impossible now, but twice can happen.", "idea": "At least once is what you get.", "panel": "day" }, { "from": "client", "to": "api", "msg": "Skip known ones", "kind": "solution", "t": "The readers look at the number", "say": "Every event has the number of its order. Mails and stock remember which they have seen, and skip the second one.", "idea": "Twice on the way, once in effect.", "set": { "ids": 1 }, "panel": "day" }, { "from": "client", "to": "api", "msg": "Read the log", "kind": "improvement", "t": "The database already writes it down", "say": "A database writes every change into its own **log** first. A reader follows this log like a replica does and tells each change. No looking, no second table to clean, and the others know within milliseconds. This is **change data capture**.", "idea": "The list of changes is already there.", "set": { "how": "log" }, "panel": "log" }, { "from": "client", "to": "api", "msg": "If it stops", "kind": "trade-off", "t": "The log grows", "say": "The database keeps its log until the reader has read it. If the reader is down over a long weekend, the disk fills, and then the database stops too. And others now see your table names.", "idea": "Watch how far behind the reader is.", "panel": "full" }, { "from": "client", "to": "api", "msg": "The whole design", "kind": "complete design", "t": "One place to write", "say": "The service writes to its database and to nothing else. The log carries it on, and the readers skip doubles. With small traffic the outbox table is fine too.", "idea": "Never write to two places and hope.", "panel": "sum" }] }], "play": { "intro": "Orders are written to the database and their events flow through CDC to Kafka and the consumers. Push the traffic and see what fills.", "rps": 1e3, "flow": [{ "name": "Place an order", "share": 0.5, "path": ["client", "api", "db"] }, { "name": "Event to consumers", "share": 0.5, "path": ["db", "cdc", "broker", "cons"] }], "node": [{ "id": "api", "n": 2 }, { "id": "cdc", "cap": 5e3 }], "goal": [{ "text": "Push traffic until the **Orders database** goes past 100%.", "overload": "db", "hold": 2, "win": "The outbox adds a row per event, so the database still does the work of every order." }, { "text": "Serve **10,000** requests a second with p95 under **100 ms** and under **1%** errors.", "rps": 1e4, "p95": 100, "err": 1 }] } } });

// src/js/14-outbox-cdc.js
{
  let run = function(c, n, seed, keep = true) {
    let D;
    const wait = { box: c.every, log: 0 }[c.how];
    return kPlay({
      n,
      rate: c.rps,
      seed,
      keep,
      look: 4,
      setup(s) {
        D = s.st("db", W);
      },
      *make(r, s) {
        const dies = c.crash && s.R() < CRASH;
        r.saved = 0;
        r.told = 0;
        yield ["go", "u", "app", RTT / 2];
        const save = ["in", D, s.exp(SAVE), "app", "ask"], send = ["go", "app", "topic", SENDMS, "cdc"];
        if (c.how === "two") {
          yield ["go", "app", "db", 0.5, "ask"];
          yield save;
          r.saved = 1;
          r.at = s.t;
          if (dies) {
            yield ["back", "u", "app", RTT / 2, "fail"];
            return;
          }
          yield ["back", "app", "db", 0.5];
          yield send;
          r.told = 1;
          r.late = s.t - r.at;
        } else if (c.how === "first") {
          yield send;
          r.told = 1;
          r.late = 0;
          if (dies) {
            yield ["back", "u", "app", RTT / 2, "fail"];
            return;
          }
          yield ["go", "app", "db", 0.5, "ask"];
          yield save;
          r.saved = 1;
          yield ["back", "app", "db", 0.5];
        } else {
          yield ["go", "app", "db", 0.5, "ask"];
          yield save;
          r.saved = 1;
          const at = s.t;
          yield ["back", "app", "db", 0.5];
          s.side(function* () {
            yield c.how === "box" ? wait - at % wait : 5;
            if (c.how === "box") {
              yield ["back", "relay", "db", 1, "cdc", 40];
            } else yield ["go", "db", "relay", 1, "cdc", 40];
            yield ["go", "relay", "topic", SENDMS, "cdc"];
            r.told++;
            r.late = s.t - at;
            if (c.crash && s.R() < CRASH) {
              yield 50;
              yield ["go", "relay", "topic", SENDMS, "fail"];
              r.told++;
            }
          });
        }
        yield ["back", "u", "app", RTT / 2];
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", "Buyers", 0, 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c), via = c.how === "box" || c.how === "log";
    N.push(kPart("app", "app", tight ? "Orders" : "Order service", 3.2, 0), kPart("db", "sql", "Database", ...kAt(5.4, -2.6), kLoad(M.busy)), kPart("topic", "kafka", tight ? "Topic" : "Topic “orders”", ...kAt(via ? 8 : 6, via ? -0.3 : 0.4), { low: 1, tag: tight ? "" : "Mails, stock" }));
    E.push(["u", "app"], ["app", "db"]);
    if (!via) E.push(["app", "topic"]);
    if (via) {
      N.push(kPart("relay", c.how === "log" ? "cdc" : "worker", c.how === "log" ? tight ? "Log" : "Log reader" : "Sender", ...kAt(8.2, -3.4), { small: 1 }));
      E.push(c.how === "log" ? ["db", "relay"] : ["relay", "db"], ["relay", "topic"]);
    }
    return { nodes: N, edges: E };
  };
  const RTT = 40, W = 8, SAVE = 8, SENDMS = 3, CRASH = 0.01, ASK = 4;
  const base = { rps: 200, how: "two", crash: 0, every: 1e3, ids: 0 };
  const solve = kKeep((c) => {
    const extra = c.how === "box" ? ASK * 1e3 / c.every + c.rps * 2 : 0, busy = c.rps * SAVE / 1e3 / W + extra / 1e3 / W, o = { busy, extra, cap: c.rps / busy, bad: 0 };
    if (busy >= 1) return Object.assign(o, { stuck: true, out: o.cap, lost: NaN, ghost: NaN, twice: NaN, late: NaN });
    const q = run(c, 9e3, 7, false).filter((r) => !r.bg), n = q.length, L = q.filter((r) => r.late != null).map((r) => r.late).sort((a, b) => a - b);
    return Object.assign(kStats(q, c.rps), o, { lost: q.filter((r) => r.saved && !r.told).length / n, ghost: q.filter((r) => !r.saved && r.told).length / n, twice: c.ids ? 0 : q.filter((r) => r.told > 1).length / n, late: L[L.length >> 1] });
  });
  const like = (c, o) => solve(Object.assign({}, c, o)), day = (c, v) => v ? kN(v * c.rps * 86400) : "none", fine = (v) => v > 0 && v < 0.1 ? (v * 100).toFixed(1) + "%" : kPct(v);
  const PANELS = {
    steps: (c) => ["One order", { two: [["1.", "save the order"], ["2.", "tell the topic"]], first: [["1.", "tell the topic"], ["2.", "save the order"]], box: [["1.", "save order and event"], ["", "in one transaction"], ["2.", "the sender tells it"]], log: [["1.", "save the order"], ["2.", "the log is read"], ["3.", "and told"]] }[c.how].map(([a, b]) => kRow(a, b)).join("") + kRow("Dies in between", { two: "saved, never told", first: "told, never saved", box: "told a bit later", log: "told a bit later" }[c.how], c.how === "two" || c.how === "first" ? "bad" : "good")],
    day: (c, M) => ["In one day", kRow("Orders", kN(c.rps * 86400)) + kRow("Saved, never told", day(c, M.lost), M.lost ? "bad" : "good") + kRow("Told, never saved", day(c, M.ghost), M.ghost ? "bad" : "good") + kRow("Told twice", day(c, M.twice), M.twice ? "bad" : "good")],
    box: () => ["Saved in one step", kRow("orders", "id 512, lamp, $40") + kRow("outbox", "order 512 placed") + kRow("Both or none", "one transaction", "good") + kRow("Told", "cross it off")],
    every: (c) => ["How often to look?", kBars([5e3, 1e3, 100, 10].map((v) => {
      const X = like(c, { how: "box", every: v });
      return ["Every " + kMs(v), X.late, "late " + kMs(X.late), "", c.how === "box" && v === c.every];
    })) + kRow("Looks into the box", kN(1e3 / c.every) + "/s") + kRow("Database busy", kPct(like(c, { how: "box" }).busy))],
    log: (c, M) => ["Out of the box, or out of the log", kBars([["Box, late", like(c, { how: "box" }).late], ["Log, late", like(c, { how: "log" }).late]].map(([t, v], i) => [t, v, kMs(v), i ? "good" : ""])) + kRow("Extra work, box", kN(like(c, { how: "box" }).extra) + " queries/s") + kRow("Extra work, log", "none", "good") + kRow("The log also has", "changes by hand")],
    full: (c) => ["If the log reader is down", kRow("The database keeps", "all it has not read") + kRow("Written a day", kN(c.rps * 86400 * 0.6 / 1e6) + " GB") + kRow("A free disk of", "100 GB") + kRow("Full after", (100 / (c.rps * 86400 * 0.6 / 1e6)).toFixed(1) + " days", "bad") + kRow("So", "watch how far behind")],
    sum: (c, M) => ["The whole design", kRow("Never told", day(c, M.lost), "good") + kRow("Never saved", day(c, M.ghost), "good") + kRow("Told twice", c.ids ? "skipped" : day(c, M.twice), "good") + kRow("Told after", kMs(M.late), "good") + kRow("Order service writes", "to one place")]
  };
  SD_LIVE["outbox-cdc"] = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    legend: [["ask", "saves the order"], ["cdc", "tells the others"], ["fail", "dies, or tells twice"]],
    slow: 14,
    cards: (c, M) => [{ k: "lost", t: "Never told", v: M.lost, fmt: fine, tone: M.lost ? "bad" : "good" }, { k: "ghost", t: "Never saved", v: M.ghost, fmt: fine, tone: M.ghost ? "bad" : "good" }, { k: "twice", t: "Told twice", v: M.twice, fmt: fine, tone: M.twice ? "warm" : "good" }, { k: "late", t: "Others know after", v: M.late, fmt: kMs, tone: M.late > 400 ? "warm" : "good" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Orders", (v) => kN(v) + "/s"], ["how", "Order and event", (v) => ({ two: "save, then tell", first: "tell, then save", box: "saved together", log: "read from the log" })[v]], ["crash", "The service", (v) => v ? "dies now and then" : "never dies"], [(c) => c.how === "box" ? c.every : null, "It looks every", kMs], ["ids", "Readers", (v) => v ? "skip what they know" : "take everything"]], [["Never told", (M) => M.lost, fine, true], ["Never saved", (M) => M.ghost, fine, true], ["Told twice", (M) => M.twice, fine, true], ["Others know after", (M) => M.late, kMs, true], ["Database busy", (M) => M.busy, kPct, true]]),
    operate: {
      start: { crash: 1 },
      rps: [20, 900],
      rate: "Orders",
      panels: [["day", "In a day"], ["every", "How often"], ["log", "Box or log"]],
      segs: [{ k: "how", t: "Order and event", o: [["two", "Save, tell"], ["first", "Tell, save"], ["box", "Together"], ["log", "From the log"]] }, { k: "every", t: "The sender looks every", when: (S) => S.how === "box", o: [[5e3, "5 s"], [1e3, "1 s"], [100, "0.1 s"], [10, "10 ms"]] }, { k: "ids", t: "Readers", o: [[0, "Take everything"], [1, "Skip known ones"]] }],
      why(c, M) {
        if (M.stuck) return `The database would be **${kPct(M.busy)}** busy.${c.how === "box" ? " Every event is written, read and crossed off again." : ""}`;
        if (M.lost) return `The order is saved, then the service dies before it tells anybody. **${day(c, M.lost)}** orders a day that no mail and no stock ever hear of.`;
        if (M.ghost) return `The topic is told, then the service dies before it saves. **${day(c, M.ghost)}** mails a day for orders that do not exist.`;
        if (M.twice) return `Nothing gets lost any more. But the sender can die after telling and before crossing it off, so **${fine(M.twice)}** are told twice.`;
        return `Order and event live or die together. The others know after **${kMs(M.late)}**, and the database is ${kPct(M.busy)} busy.`;
      },
      goals: [
        { text: "Make sure every saved order is **told**, and none is invented.", test: (c, M) => !M.stuck && !M.lost && !M.ghost, win: "One write that carries both." },
        { text: "Nothing counted **twice** either.", test: (c, M) => !M.stuck && !M.lost && !M.ghost && !M.twice, win: "The readers know what they have seen." },
        { text: "Tell the others in **under 50 ms**, and keep the database below 30%.", test: (c, M) => !M.stuck && !M.lost && !M.ghost && M.late < 50 && M.busy < 0.3, win: "The log is written anyway. You only read it." }
      ]
    }
  };
}
