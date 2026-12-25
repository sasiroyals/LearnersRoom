import "./c.ZXCOIMIP.js";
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
  kN,
  kPart,
  kPct,
  kPlay,
  kPopular,
  kRow,
  kStats
} from "./c.AETAAMWO.js";
import {
  SD_CONCEPTS
} from "./c.FO75J3R7.js";
import "./c.EQSB5CTC.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.heavy.22.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "distributed-transactions": { "learn": { "idea": ["A transaction in one database is atomic: all changes or none. Split the data over two databases, or two services, and a crash between the two writes leaves one done and one not. A **distributed transaction** restores all-or-nothing across them.", "**Two-phase commit** does it with a coordinator. **Prepare**: every participant makes its change durable but invisible, locks the rows, and votes yes or no. **Commit**: if all said yes, the coordinator records commit and tells everyone; otherwise it tells everyone to abort. A participant that voted yes has promised to obey, whatever happens.", "That promise is the weakness. If the coordinator dies after the votes and before the decision, prepared participants are **blocked**, holding locks, until it returns. Add the extra round trips and the fact that every participant must be up, and 2PC is used inside one system (databases with XA, the internals of distributed databases such as Spanner or CockroachDB, which make the coordinator highly available with consensus) but rarely across independent services, where **sagas** and the **outbox** are used instead."], "flow_title": "Two-phase commit", "flow": [{ "t": "Prepare", "d": "do the work, write it durably, lock, vote" }, { "t": "Decide", "d": "all yes: commit; any no: abort" }, { "t": "Record", "d": "write the decision durably first" }, { "t": "Finish", "d": "tell everyone; they commit or roll back" }], "key": [{ "term": "Atomic commit", "means": "All participants commit or all abort, never a mix." }, { "term": "Two-phase commit (2PC)", "means": "A protocol for atomic commit: a prepare-and-vote phase, then a commit-or-abort phase." }, { "term": "Prepared", "means": "A participant has done the work durably and promised to commit if told; it can no longer abort on its own." }, { "term": "Coordinator", "means": "The process that runs 2PC: collects votes, records and sends the decision." }, { "term": "Blocking", "means": "Prepared participants waiting, with locks held, for a coordinator that has failed." }, { "term": "XA", "means": "A standard interface for 2PC between a transaction manager and databases or message brokers." }], "numbers": ["2PC adds about **two round trips** and **two forced disk writes** per participant to every transaction.", "Every participant must be up: with each at **99.9%**, a transaction across 5 databases and a coordinator works **99.4%** of the time.", "Locks are held for the whole protocol, and for as long as the coordinator is down if it fails mid-way."], "how_intro": "The three chapters on the left. Press Watch it to replay one.", "how": [{ "title": "Prepare, then commit", "text": ["In phase one each participant does the change, makes it durable, locks the rows and votes. In phase two the coordinator records its decision and tells everyone.", "The decision is durable before anyone hears it, so a coordinator restart can finish the job."], "sim": "live" }, { "title": "A no vote aborts everyone", "text": ["Until the decision is recorded, aborting is safe: participants just roll back their prepared change.", "This is the easy failure."], "sim": "live" }, { "title": "Blocking", "text": ["A participant that voted yes must wait for the decision. If the coordinator dies after the votes, locks stay held until it returns.", "Real systems make the coordinator itself fault tolerant (replicated with consensus), or avoid 2PC across services entirely."], "sim": "live" }], "choose": [{ "q": "An order service and a payment service each have their own database. Placing an order must reserve stock and charge the card. How do you keep them consistent?", "option": [{ "name": "2PC across both services' databases", "grade": "Weak", "text": "Couples the services tightly, holds locks across the network, and blocks if the coordinator fails. Many managed databases and brokers do not support it.", "sim": "live" }, { "name": "A saga: local transactions with compensations, events via an outbox", "grade": "Strong", "text": "Each service stays independent; failures are handled by explicit undo steps. The cost is intermediate states other requests can see." }] }, { "q": "You need atomic updates across rows that live on different shards of one distributed SQL database. What do you rely on?", "option": [{ "name": "The database's own distributed transactions", "grade": "Strong", "text": "Systems like Spanner, CockroachDB or YugabyteDB run 2PC internally with a replicated coordinator, so it does not block on one machine.", "sim": "live" }, { "name": "Application-level retries", "grade": "Weak", "text": "Retries without atomicity can leave half-applied changes." }] }], "tradeoffs": [{ "choice": "Atomicity across services", "pick": "sagas with an outbox", "over": "2PC", "why": "Services stay independent and available; you design compensations and accept visible intermediate states." }, { "choice": "Atomicity inside one data platform", "pick": "its built-in distributed transactions", "over": "home-made coordination", "why": "The database makes the coordinator fault tolerant and handles recovery for you." }], "related": ["payments", "ticket-booking", "inventory-hold"], "interview": { "when": ["When one user action must change data in two databases or services.", 'When asked "why not use a distributed transaction?".'], "say": [{ "weak": "We wrap both writes in a distributed transaction.", "strong": "Across services I'd avoid 2PC: it holds locks across the network and blocks if the coordinator dies after the votes. I'd use a saga with an outbox and compensations, and keep 2PC for inside a database that runs it with a replicated coordinator." }, { "weak": "2PC is slow.", "strong": "2PC costs two extra round trips and forced writes per participant, needs every participant up, and blocks prepared participants on coordinator failure." }], "traps": ['Calling 2PC "exactly-once across services" without mentioning blocking.', "Forgetting the coordinator must log its decision before sending it.", "Assuming every database and broker supports XA."] }, "check": [{ "q": "What has a participant promised once it votes yes in 2PC?", "options": ["Nothing yet", "To commit if the coordinator says commit; it can no longer abort on its own", "To commit immediately"], "answer": 1, "why": "That promise is what makes 2PC atomic, and what makes it block." }, { "q": "When is the transaction actually committed?", "options": ["When the first participant commits", "When the coordinator durably records the commit decision", "When the client is told"], "answer": 1, "why": "After that point the outcome is fixed, even if the coordinator crashes." }, { "q": "Why is 2PC called a blocking protocol?", "options": ["It uses locks", "If the coordinator fails after the votes, prepared participants must wait for it", "It blocks the network"], "answer": 1, "why": "They cannot safely decide on their own." }, { "q": "What do most service-based systems use instead of 2PC?", "options": ["Nothing", "Sagas with compensations, and the outbox for reliable events", "A single shared database for all services"], "answer": 1, "why": "Sagas keep services independent and available." }] }, "sim": [{ "id": "live", "title": "Distributed transactions, live", "live": "distributed-transactions", "intro": "An order takes a lamp from the stock and money from a card. The two live in different databases. What if the order service dies right between them?", "outro": "You saw half orders, a promise that blocked a shop, and the simplest way out. Now let the order service die yourself.", "step": [{ "from": "client", "to": "coord", "msg": "One, then the other", "kind": "how it works", "t": "Two writes, one order", "say": "The order service takes one lamp from the stock, then takes the money. Two databases, two steps. When both work, the order is right.", "idea": "Two steps mean there is a moment in between.", "panel": "order" }, { "from": "client", "to": "coord", "msg": "It dies in between", "kind": "problem", "t": "A lamp is gone, nobody paid", "say": "One time in two hundred the service dies between the two steps. The lamp is gone from the stock, but no money was taken. Nobody notices, because no database did anything wrong.", "idea": "Half an order is worse than none.", "set": { "die": 1 }, "panel": "order" }, { "from": "client", "to": "coord", "msg": "Ask first", "kind": "solution", "t": "Both must promise", "say": "Now the service first asks both: can you do this? Each checks, locks what it needs, and says yes. Only when all have said yes does it tell them to do it. This is called **two-phase commit**.", "idea": "First promise, then do.", "set": { "how": "2pc", "die": 0 }, "panel": "ask" }, { "from": "client", "to": "coord", "msg": "It dies after “yes”", "kind": "impact", "t": "The lamp stays locked", "say": "The stock has promised and now waits for a word. The service is dead, and it takes 30 seconds until it is back. The stock may not undo its promise, so everybody who wants this lamp waits, and many give up.", "idea": "Who has promised has to wait.", "set": { "die": 1 }, "panel": "dies" }, { "from": "client", "to": "coord", "msg": "A second one", "kind": "improvement", "t": "Somebody else finishes it", "say": "The service writes every decision down before it says it. If it dies, a second one reads the notes and finishes the order after half a second. The lamp is free again quickly.", "idea": "The decision must outlive the one who made it.", "set": { "rec": 500 }, "panel": "dies" }, { "from": "client", "to": "coord", "msg": "Far away", "kind": "trade-off", "t": "Locked while the word travels", "say": "Now the money is kept on another continent. Every order holds its lamp locked while the messages travel. The most wanted lamp can be sold only a few times a second, and more people than that want it.", "idea": "Locks and long ways do not go together.", "set": { "far": 1 }, "panel": "hot" }, { "from": "client", "to": "coord", "msg": "One database", "kind": "solution", "t": "Back to the simple way", "say": "If stock and money live in the same database, that database can do both in one step. Nothing to ask, nobody to wait for. That is an ordinary **transaction**.", "idea": "The best distributed transaction is one you do not need.", "set": { "far": 0, "how": "one" }, "panel": "hot" }, { "from": "client", "to": "coord", "msg": "The whole design", "kind": "complete design", "t": "What to remember", "say": "Keep together what must change together. If it has to be two databases that are near each other, ask both first and write the decision down. If they are far apart, or belong to somebody else, use a **saga**: do the steps, and undo them if one fails.", "idea": "Fewer borders, fewer promises.", "panel": "sum" }] }], "play": { "intro": "Every transfer goes through the coordinator to both databases. Push the traffic and see which part fills.", "rps": 1e3, "flow": [{ "name": "Transfer", "share": 1, "path": ["client", "coord", "accA", "accB"] }], "node": [{ "id": "accA", "cap": 3e3, "max": 4 }, { "id": "accB", "cap": 3e3, "max": 4 }], "goal": [{ "text": "Push traffic until **Accounts DB (A)** goes past 100%.", "overload": "accA", "hold": 2, "win": "Every transfer holds locks in two databases at once, so each one's capacity limits the whole." }, { "text": "Serve **6,000** transfers a second with p95 under **150 ms** and under **1%** errors.", "rps": 6e3, "p95": 150, "err": 1 }] } } });

// src/js/14-distributed-transactions.js
{
  let run = function(c, n, seed, keep = true) {
    let L = [];
    return kPlay({
      n,
      rate: c.rps,
      seed,
      keep,
      look: 16,
      setup(s) {
        L = Array.from({ length: THINGS }, () => s.st("stock", 1));
      },
      *make(r, s) {
        const S = L[POP.pick(s.R())], w = way(c), dead = c.die && s.R() < DIES, none = s.R() < SOLDOUT;
        yield ["go", "u", "app", RTT / 2];
        const lock = function* () {
          let got = 0;
          s.at(s.t + PATIENCE, () => {
            if (!got) S.q.forEach((x) => {
              if (x.r === r) x.gone = 1;
            });
          });
          yield ["take", S, "app"];
          got = 1;
        };
        if (c.how === "each") {
          yield ["go", "app", "stock", NEAR, "up"];
          yield* lock();
          yield WORK;
          s.free(S);
          yield ["back", "app", "stock", NEAR];
          if (none) {
            r.no = 1;
            yield ["back", "u", "app", RTT / 2];
            return;
          }
          if (dead) {
            r.half = 1;
            r.bad = 1;
            yield ["back", "u", "app", RTT / 2, "fail"];
            return;
          }
          yield ["go", "app", "money", w, "up"];
          yield WORK;
          yield ["back", "app", "money", w];
          yield ["back", "u", "app", RTT / 2];
          return;
        }
        if (c.how === "one") {
          yield ["go", "app", "stock", NEAR, "up"];
          yield* lock();
          const t2 = s.t;
          yield 2 * WORK;
          s.free(S);
          r.held = s.t - t2;
          if (dead) r.bad = 1;
          yield ["back", "app", "stock", NEAR, dead ? "fail" : "res"];
          yield ["back", "u", "app", RTT / 2, dead ? "fail" : "res"];
          return;
        }
        let t = 0;
        yield ["all", [(function* () {
          yield ["go", "app", "stock", NEAR, "ask"];
          yield* lock();
          t = s.t;
          yield WORK;
          yield ["back", "app", "stock", NEAR, none ? "fail" : "ask"];
        })(), (function* () {
          yield ["go", "app", "money", w, "ask"];
          yield WORK;
          yield ["back", "app", "money", w, "ask"];
        })()]];
        if (dead) {
          r.bad = 1;
          s.at(s.t + c.rec, () => {
            s.free(S);
          });
          r.held = s.t + c.rec - t;
          yield ["back", "u", "app", RTT / 2, "fail"];
          return;
        }
        yield ["all", [(function* () {
          yield ["go", "app", "stock", NEAR, none ? "fail" : "up"];
          yield WORK / 2;
          s.free(S);
          r.held = s.t - t;
          yield ["back", "app", "stock", NEAR];
        })(), (function* () {
          yield ["go", "app", "money", w, none ? "fail" : "up"];
          yield WORK / 2;
          yield ["back", "app", "money", w];
        })()]];
        if (none) r.no = 1;
        yield ["back", "u", "app", RTT / 2];
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", "Buyers", 0, 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c);
    N.push(kPart("app", "app", tight ? "Orders" : "Order service", 3, 0, c.die ? { state: "warm", tag: tight ? "" : "Dies now and then" } : {}));
    E.push(["u", "app"]);
    N.push(kPart("stock", "sql", c.how === "one" ? tight ? "Both" : "Stock and money" : "Stock", ...kAt(6.4, c.how === "one" ? -2.6 : -4), M.stuck ? { state: "over", tag: "Overloaded" } : c.how === "2pc" && c.die && c.rec > 5e3 ? { state: "warm", tag: tight ? "" : "Locked" } : {}));
    E.push(["app", "stock"]);
    if (c.how !== "one") {
      N.push(kPart("money", c.far ? "geo" : "sql", c.far && !tight ? "Money, far away" : "Money", ...kAt(6.6, 0.2), { low: 1 }));
      E.push(["app", "money"]);
    }
    return { nodes: N, edges: E };
  };
  const RTT = 40, WORK = 6, NEAR = 2, FAR = 60, DIES = 1 / 200, PATIENCE = 5e3, THINGS = 20, POP = kPopular(THINGS, 1), SOLDOUT = 0.05;
  const base = { rps: 40, how: "each", die: 0, rec: 3e4, far: 0 };
  const way = (c) => c.far ? FAR : NEAR;
  const held = (c) => c.how === "2pc" ? WORK + NEAR + Math.max(0, 2 * way(c) + WORK - (2 * NEAR + WORK)) + NEAR + WORK / 2 : c.how === "one" ? 2 * WORK : WORK;
  const hot = (c) => c.rps * POP.p(0);
  const solve = kKeep((c) => {
    const busy = hot(c) * held(c) / 1e3, cap = c.rps / busy, X = { busy, cap, held: held(c), half: 0 };
    if (busy >= 1) return Object.assign(X, { stuck: true, out: cap, bad: 0 });
    const q = run(c, 2e4, 7, false).filter((r) => !r.bg);
    return Object.assign(kStats(q, c.rps), X, { half: q.filter((r) => r.half).length / q.length, gave: q.filter((r) => !isFinite(r.t3)).length / q.length });
  });
  const like = (c, o) => solve(Object.assign({}, c, o)), pc = (v) => v > 0 && v < 0.1 ? (v * 100).toFixed(v < 1e-3 ? 2 : 1) + "%" : kPct(v);
  const PANELS = {
    order: (c, M) => ["One order, two databases", kRow("Stock", "one lamp less") + kRow("Money", "$40 taken") + kRow("In between", c.die ? "it may die" : "nothing happens", c.die ? "bad" : "") + kRow("Only half done", pc(M.half), M.half ? "bad" : "good") + kRow("In a day", kN(M.half * c.rps * 86400), M.half ? "bad" : "good")],
    ask: (c, M) => ["First ask, then do", kRow("Can you?", "stock: yes, locked") + kRow("Can you?", "money: yes, locked") + kRow("All said yes", "do it") + kRow("One said no", "forget it") + kRow("Only half done", pc(M.half), M.half ? "bad" : "good") + kRow("Locked for", kMs(M.held))],
    dies: (c, M) => ["It dies after “yes”", kRow("Stock has said", "yes, and waits") + kRow("May it undo?", "no, it promised") + kRow("Lamp stays locked", kMs(c.rec), c.rec > 5e3 ? "bad" : "good") + kRow("Others give up after", kMs(PATIENCE)) + kRow("Orders that fail", pc(M.bad), M.bad > 0.01 ? "bad" : "good")],
    hot: (c) => ["The most wanted lamp", kBars([["Both near", { far: 0, how: "2pc" }], ["Money far away", { far: 1, how: "2pc" }], ["One database", { far: 0, how: "one" }]].map(([t, o]) => {
      const X = Object.assign({}, c, o), v = held(X);
      return [t, v, kMs(v) + " locked", hot(X) * v >= 1e3 ? "bad" : "good", c.how === o.how && (c.how === "one" || c.far === o.far)];
    })) + kRow("Wanted", hot(c).toFixed(0) + " times a second") + kRow("Possible", (1e3 / held(c)).toFixed(0) + " times a second", hot(c) * held(c) >= 1e3 ? "bad" : "good")],
    sum: (c, M) => ["The whole design", kRow("Stock and money", c.how === "one" ? "one database" : "two databases", "good") + kRow("Only half done", pc(M.half), "good") + kRow("Locked for", kMs(M.held), "good") + kRow("Must be two", "ask both first") + kRow("Far apart", "a saga")]
  };
  SD_LIVE["distributed-transactions"] = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    legend: [["ask", "can you?"], ["up", "do it"], ["fail", "failed, or forget it"]],
    slow: 5,
    cards: (c, M) => [{ k: "half", t: "Only half done", v: M.half, fmt: pc, tone: M.half ? "bad" : "good" }, Object.assign(kFailCard(M.bad), { fmt: pc, tone: M.bad > 0.01 ? "bad" : "good" }), { k: "p99", t: "Slowest 1% over", v: M.stuck ? NaN : M.p99, fmt: (v) => isFinite(v) ? kMs(v) : "no limit", tone: M.stuck ? "bad" : "" }, { k: "busy", t: "Top product locked", v: M.busy, fmt: kPct, tone: M.busy >= 0.9 ? "bad" : M.busy >= 0.7 ? "warm" : "good" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Orders", (v) => kN(v) + "/s"], ["how", "The order service", (v) => ({ each: "writes one after the other", "2pc": "asks both first", one: "needs only one database" })[v]], ["die", "It", (v) => v ? "dies now and then" : "never dies"], [(c) => c.how === "2pc" ? c.rec : null, "Somebody finishes it after", kMs], [(c) => c.how === "one" ? null : c.far, "The money is", (v) => v ? "far away" : "near"]], [["Only half done", (M) => M.half, pc, true], kFail, ["Locked for", (M) => M.held, kMs, true], ["Slowest 1%", (M) => M.stuck ? Infinity : M.p99, (v) => v === Infinity ? "no limit" : kMs(v), true]]),
    operate: {
      start: { die: 1 },
      rps: [5, 150],
      rate: "Orders",
      panels: [["order", "One order"], ["dies", "It dies"], ["hot", "The top product"]],
      segs: [{ k: "how", t: "The order service", o: [["each", "Writes one by one"], ["2pc", "Asks both first"], ["one", "One database"]] }, { k: "die", t: "It dies", o: [[0, "Never"], [1, "1 order in 200"]] }, { k: "rec", t: "Somebody finishes after", when: (S) => S.how === "2pc", o: [[3e4, "30 s"], [500, "0.5 s"]] }, { k: "far", t: "The money is", when: (S) => S.how !== "one", o: [[0, "Near"], [1, "Far away"]] }],
      fix(c) {
        if (c.how === "one") c.far = 0;
        return c;
      },
      why(c, M) {
        if (M.stuck) return `Each order locks its product for ${kMs(M.held)}. The most wanted one can be sold ${(1e3 / M.held).toFixed(0)} times a second, but **${hot(c).toFixed(0)}** want it.`;
        if (c.how === "each") return c.die ? `The lamp is gone from the stock, then the service dies, and nobody has paid. **${kN(M.half * c.rps * 86400)}** such orders a day.` : "One after the other works, as long as nothing happens in between.";
        if (c.how === "one") return "Both changes are in the same database, so they happen **together or not at all**. That is an ordinary transaction.";
        return c.die && M.bad > 0.01 ? `Nothing is half done. But when the service dies after “yes”, the product stays locked for ${kMs(c.rec)}, and **${pc(M.bad)}** of orders give up.` : `Both have promised before anything is done. Nothing is half done, and a product is locked for ${kMs(M.held)}.`;
      },
      goals: [
        { text: "The service dies. Leave **nothing** half done.", test: (c, M) => c.die === 1 && !M.stuck && M.half === 0, win: "Everybody promises first." },
        { text: "And keep failures **under 1%**, with two databases.", test: (c, M) => c.die === 1 && c.how === "2pc" && !M.stuck && M.half === 0 && M.bad < 0.01, win: "A promise must not depend on one machine." },
        { text: "Sell **100** orders a second.", test: (c, M) => c.rps >= 100 && !M.stuck && M.half === 0, win: "Short locks sell more lamps." }
      ]
    }
  };
}
