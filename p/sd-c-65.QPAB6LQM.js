import "./c.IP2AQQSF.js";
import {
  SD_LIVE,
  kBars,
  kDiff,
  kDots,
  kKeep,
  kMs,
  kN,
  kP99,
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

// src/js/gen/design.SD_CONCEPTS.heavy.65.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "transactions": { "learn": { "idea": ["A **transaction** wraps several operations so they are **ACID**: **Atomic** (all or nothing), **Consistent** (rules such as unique constraints hold), **Isolated** (concurrent transactions do not see each other's half-done work), **Durable** (once committed, it survives a crash).", "Isolation is where races live. Many databases by default allow a gap between reading a value and writing based on it, so two requests can both see `free` and both book. This **lost update** is the classic double-booking bug, and it only shows up under real concurrency.", "Close the gap in one of four ways: **lock the row** (`SELECT … FOR UPDATE`), **check a version** on write (optimistic locking), make the **write conditional** (`UPDATE … WHERE owner IS NULL`), or let a **unique constraint** reject the second insert. Prefer short, atomic statements; long-held locks make crowds queue."], "flow_title": "Picking a fix", "flow": [{ "t": "One row, simple rule?", "d": "conditional update or unique constraint" }, { "t": "Edit of a record, conflicts rare?", "d": "optimistic version check" }, { "t": "Several rows must change together?", "d": "transaction with row locks, kept short" }, { "t": "Huge crowd on one item?", "d": "queue or pre-split stock (see flash sale)" }], "key": [{ "term": "Transaction", "means": "A group of operations that commit or roll back together." }, { "term": "ACID", "means": "Atomic, Consistent, Isolated, Durable." }, { "term": "Race condition", "means": "A bug that appears only when operations interleave in an unlucky order." }, { "term": "Lost update", "means": "Two read-then-write operations where the second silently overwrites the first." }, { "term": "Pessimistic locking", "means": "Lock first, then read and write (SELECT … FOR UPDATE)." }, { "term": "Optimistic locking", "means": "Write only if the version is unchanged; retry or fail if it changed." }, { "term": "Isolation level", "means": "How much concurrent transactions can see of each other: read committed, repeatable read, serializable." }], "numbers": ["A short transaction holding a row lock takes about **2 to 10 ms**; 100 buyers queued on one row wait up to **a second**.", "A conditional update is one round trip, about **1 to 2 ms**.", "Serializable isolation is the safest and can cost **10 to 50%** throughput under contention."], "how_intro": "The three chapters, plus the rules of thumb.", "how": [{ "title": "Read, then write, is a race", "text": ["If code reads a value, decides, and then writes, another request can slip in between. It passes every test with one user and fails on launch day."], "sim": "live" }, { "title": "Row locks make others wait", "text": ["`SELECT … FOR UPDATE` inside a transaction locks the row, so a second buyer waits and then sees the new value. Keep the locked section tiny: no network calls to other services while holding it."], "sim": "live" }, { "title": "Atomic conditional writes", "text": ["Put the check in the write: `UPDATE … WHERE owner IS NULL` or `WHERE version = 7`, then look at how many rows changed. A unique constraint on (seat, show) does the same for inserts."], "sim": "live" }, { "title": "Beyond one database", "text": ["Transactions across services or shards are much harder (two-phase commit, or sagas that undo steps). Design so the rule you care about is enforced inside one database whenever you can."] }], "choose": [{ "q": "Users can edit a wiki page. Two people sometimes save at the same time and one loses their changes. Fix?", "option": [{ "name": "Lock the page while someone has it open", "grade": "Weak", "text": "People leave tabs open for hours; everyone else is locked out." }, { "name": "Save only if the page version is unchanged; otherwise show a merge screen", "grade": "Strong", "text": "Optimistic locking: no waiting, and a conflict is detected instead of silently lost.", "sim": "live" }, { "name": "Last save wins", "grade": "Weak", "text": "That is exactly the lost update you are trying to stop." }] }, { "q": "A transfer moves money between two accounts in the same database. How do you make it safe?", "option": [{ "name": "Two separate UPDATE statements", "grade": "Weak", "text": "A crash between them loses or creates money." }, { "name": "One transaction that locks both rows (in a fixed order) and updates both", "grade": "Strong", "text": "All or nothing, and locking in a fixed order (lower account ID first) avoids deadlocks.", "sim": "live" }] }], "tradeoffs": [{ "choice": "Pessimistic vs optimistic", "pick": "optimistic for rare conflicts", "over": "locks", "why": "No waiting in the common case; only the loser of a real conflict retries." }, { "choice": "Hot single row", "pick": "conditional update", "over": "long transaction with a lock", "why": "One quick statement per buyer instead of a queue of held locks." }], "related": ["ticket-booking", "payments", "inventory-hold", "api-metering"], "interview": { "intro": "Whenever two users can go for the same thing (a seat, a username, the last item), say exactly which statement stops the double sale.", "when": ["Booking, inventory, auctions, usernames: anything scarce.", "Moving money or points between records.", "When the interviewer asks `what if two requests arrive at once?`"], "say": [{ "weak": "We'll use transactions so it's safe.", "strong": "Booking is `UPDATE seats SET held_by = ?, hold_until = now() + 10 min WHERE id = ? AND (held_by IS NULL OR hold_until < now())`; one row updated means the hold is ours, zero means someone else got it." }, { "weak": "We lock the table.", "strong": "A unique index on (show_id, seat_id) in the bookings table makes a second insert fail, so even a bug in the app cannot double-book." }], "traps": ["Read-then-write without a lock or condition.", "Holding a lock while calling a payment provider.", "Assuming the default isolation level prevents lost updates."] }, "check": [{ "q": "Two buyers both read `seat free`, then both write. What is this bug called?", "options": ["Deadlock", "Lost update / race condition", "Replication lag"], "answer": 1, "why": "The second write silently replaces the first." }, { "q": "What does `SELECT … FOR UPDATE` do?", "options": ["Reads faster", "Locks the row until the transaction ends", "Updates every row"], "answer": 1, "why": "Other writers wait for the lock." }, { "q": "How does a conditional update tell you that you lost the race?", "options": ["It throws an error", "It reports 0 rows updated", "It never tells you"], "answer": 1, "why": "Check the row count." }, { "q": "What does the A in ACID mean?", "options": ["Available", "Atomic: all or nothing", "Asynchronous"], "answer": 1, "why": "Either every change commits or none does." }] }, "sim": [{ "id": "live", "title": "Transactions and locks, live", "live": "transactions", "intro": "A theatre sells seats online. A purchase is two small changes in a database: take the money, mark the seat. You will see how it goes wrong when a server stops in the middle, and when two people want the same seat at the same moment.", "outro": "You tied two changes together, watched a seat being sold twice, locked it, made the lock hurt, and let one statement decide. Now sell some seats yourself.", "step": [{ "from": "alice", "to": "app", "msg": "Two changes", "kind": "how it works", "t": "Buying a seat", "say": "The server reads whether the seat is free, takes the money from the card, and marks the seat as sold. Each change is correct by itself.", "idea": "One purchase, more than one change.", "panel": "both" }, { "from": "alice", "to": "app", "msg": "A server stops", "kind": "problem", "t": "Paid, but no seat", "say": "Now a server sometimes stops at the worst moment: after the money, before the seat. Two purchases in a hundred end like this. The customer paid for nothing.", "idea": "What can happen between two changes will happen.", "set": { "crash": 1 }, "panel": "both" }, { "from": "alice", "to": "app", "msg": "One transaction", "kind": "solution", "t": "Both, or neither", "say": "The two changes are put into one **transaction**. If the server stops half-way, the database takes the first change back, as if nothing had happened.", "idea": "All or nothing.", "set": { "tx": 1 }, "panel": "both" }, { "from": "alice", "to": "app", "msg": "The front row", "kind": "problem", "t": "Two people, one seat", "say": "A famous actor comes, and most people want one of six seats. Anna asks: is seat 5 free? Yes. Ben asks a moment later: yes. Both buy. Both changes were allowed, and one seat has two owners.", "idea": "Between reading and writing, the world can change.", "set": { "crash": 0, "hot": 1 }, "panel": "race" }, { "from": "alice", "to": "app", "msg": "A lock", "kind": "solution", "t": "Hold the seat while you decide", "say": "Now Anna's purchase **locks** the row when it reads it. Ben's purchase has to wait. When it is his turn, he reads that the seat is gone. No seat is sold twice any more.", "idea": "A lock lets one through at a time.", "set": { "how": "lock" }, "panel": "race" }, { "from": "alice", "to": "app", "msg": "Slow decision", "kind": "problem", "t": "And if deciding takes longer?", "say": "The server now asks the bank while it holds the lock, and that takes 400 ms. If the bank says no, the next in line starts the same wait. The slowest now need more than a second.", "idea": "Never do slow things while holding a lock.", "set": { "think": 400 }, "panel": "hold" }, { "from": "alice", "to": "app", "msg": "One statement", "kind": "solution", "t": "Let the database decide", "say": "No reading first. The server says: “mark seat 5 as sold **if it is free**”. The database does this in one go, and answers how many rows changed. One: yours, and now there is time for the bank. None: too late.", "idea": "No gap between looking and taking.", "set": { "how": "once" }, "panel": "hold" }, { "from": "alice", "to": "app", "msg": "Two seats", "kind": "problem", "t": "People come in pairs", "say": "Some rules need real locks, so we lock again, now two seats for each buyer. Anna holds 5 and wants 6. Ben holds 6 and wants 5. They would wait for ever. This is a **deadlock**, and the database has to stop one of them.", "idea": "Two locks in different order can close a circle.", "set": { "how": "lock", "think": 20, "two": 1 }, "panel": "circle" }, { "from": "alice", "to": "app", "msg": "The same order", "kind": "solution", "t": "Always the lower seat first", "say": "Everybody now locks the lower number first. Ben cannot hold 6 while he waits for 5, so the circle never closes. The waiting stays, the deadlocks are gone.", "idea": "Same order for everybody, no circles.", "set": { "sort": 1 }, "panel": "circle" }, { "from": "alice", "to": "app", "msg": "The whole design", "kind": "complete design", "t": "What to use, and when", "say": "Changes that belong together go into one transaction. When one statement can decide, let it. When it cannot, lock for a short time, in the same order, and do nothing slow meanwhile.", "idea": "Short transactions, no gaps, one order.", "set": { "how": "once", "crash": 1 }, "panel": "sum" }] }], "play": { "intro": "Two buyers book seats through one booking service and one seats table. Push the traffic and watch the table.", "rps": 2e3, "flow": [{ "name": "Alice books", "share": 0.5, "path": ["alice", "app", "db"] }, { "name": "Bob books", "share": 0.5, "path": ["bob", "app", "db"] }], "node": [{ "id": "app", "n": 2, "cap": 3e3 }, { "id": "db", "cap": 3e3 }], "goal": [{ "text": "Push traffic until the **seats table** goes past 100%.", "overload": "db", "hold": 2, "win": "Every booking is a write that must be checked, so the database is where it queues." }, { "text": "Serve **15,000** requests a second with p95 under **120 ms** and under **1%** errors.", "rps": 15e3, "p95": 120, "err": 1 }, { "text": "At **5,000** a second, **kill a server** and keep errors under **1%**.", "rps": 5e3, "killed": true, "err": 1, "win": "Spare capacity means one dead server does not hurt anyone." }] } } });

// src/js/14-transactions.js
{
  let run = function(c, n, seed, keep = true) {
    let D = {}, seat = [], show = 0, turn = 0;
    return kPlay({
      n,
      rate: c.rps,
      seed,
      keep,
      look: 5,
      setup(s) {
        D = s.st("db", 64);
        seat = Array.from({ length: SEATS }, () => ({ st: s.st("seats", 1), by: null, sold: 0, v: 0 }));
        const next = () => {
          if (!s.on()) return;
          show++;
          seat.forEach((x) => {
            x.sold = 0;
            x.v++;
          });
          s.at(s.t + SHOW, next);
        };
        next();
      },
      /* the next evening's seats go on sale */
      *make(r, s) {
        const any = () => c.hot && s.R() < 0.8 ? Math.floor(s.R() * FRONT) : FRONT + turn++ * 2 % (SEATS - FRONT - 1), a = any();
        let b = -1;
        if (c.two) {
          b = a < FRONT ? (a + 1) % FRONT : a + 1;
        }
        let want = b < 0 ? [a] : s.R() < 0.5 ? [a, b] : [b, a];
        if (c.sort) want = want.slice().sort((x, y) => x - y);
        r.held = [];
        const q = function* (cls) {
          yield ["go", "app", "db", 0.5, cls || "ask"];
          yield ["in", D, Q, "app", cls || "ask"];
          yield ["back", "app", "db", 0.5];
        };
        const free = () => {
          r.held.forEach((i) => {
            seat[i].by = null;
            s.free(seat[i].st);
          });
          r.held = [];
        };
        const end = function* (cls) {
          yield ["back", "u", "app", RTT / 2, cls || "res"];
        };
        yield ["go", "u", "app", RTT / 2];
        const mine = [];
        const dies = c.crash && s.R() < CRASH;
        for (const i of want) {
          const x = seat[i];
          if (c.how === "lock") {
            let y = x.by, k = 0;
            while (y && y !== r && k++ < 20) y = y.waits != null ? seat[y.waits].by : null;
            if (y === r) {
              r.dead = 1;
              free();
              yield* end("fail");
              return;
            }
            if (x.by) {
              r.waits = i;
            }
            yield ["take", x.st, "app"];
            r.waits = null;
            x.by = r;
            r.held.push(i);
          }
          if (c.how !== "once") {
            yield* q();
            mine.push([x, x.v, x.sold, show]);
          }
        }
        const no = s.R() < NO;
        if (c.how !== "once") {
          if (mine.some((m) => m[2])) {
            r.gone = 1;
            free();
            yield* end();
            return;
          }
          yield c.think;
          if (no) {
            r.no = 1;
            free();
            yield* end();
            return;
          }
        }
        r.tried = 1;
        if (c.tx) {
          if (dies) {
            r.undone = 1;
            free();
            yield* end("fail");
            return;
          }
        } else {
          yield* q("row");
          if (dies) {
            r.half = 1;
            free();
            yield* end("fail");
            return;
          }
        }
        yield ["go", "app", "db", 0.5, "up"];
        yield ["in", D, Q, "app", "up"];
        if (c.how === "once") {
          if (want.some((i) => seat[i].sold)) r.gone = 1;
          else {
            const at = show;
            want.forEach((i) => {
              seat[i].sold = 1;
            });
            yield c.think;
            if (no) {
              r.no = 1;
              if (at === show) want.forEach((i) => {
                seat[i].sold = 0;
              });
              yield ["in", D, Q, "app", "up"];
            } else r.sold = 1;
          }
        } else if (c.how === "ver" && mine.some((m) => m[0].v !== m[1])) r.again = 1;
        else {
          const same = mine.every((m) => m[3] === show);
          if (same && mine.some((m) => m[0].sold)) r.twice = 1;
          if (same) mine.forEach((m) => {
            m[0].sold = 1;
            m[0].v++;
          });
          r.sold = 1;
        }
        free();
        yield ["back", "app", "db", 0.5];
        yield* end(r.again ? "fail" : "res");
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", tight ? "Buyers" : "Theatre goers", 0, 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c);
    N.push(kPart("app", "app", tight ? "Tickets" : "Ticket server", 3.4, 0), kPart("db", "sql", "Database", 6.8, -0.8, M.twice > 1e-3 ? { state: "over", tag: kPct(M.twice) + " sold twice" } : M.half > 1e-3 ? { state: "over", tag: kPct(M.half) + " half done" } : { tag: tight ? "" : HOW[c.how] }));
    E.push(["u", "app"], ["app", "db"]);
    if (c.how === "lock") {
      N.push(kPart("seats", "auth", tight ? "Locks" : "Locks on seats", 4.6, 2.9, { small: 1, low: 1, tag: M.dead > 1e-3 ? kPct(M.dead) + " stuck" : "", state: M.dead > 1e-3 ? "hot" : "ok" }));
      E.push(["app", "seats"]);
    }
    return { nodes: N, edges: E };
  };
  const RTT = 40, Q = 3, SEATS = 407, FRONT = 6, SHOW = 1500, CRASH = 0.02, NO = 0.4;
  const base = { rps: 40, tx: 0, crash: 0, hot: 0, how: "none", think: 20, two: 0, sort: 0 };
  const solve = kKeep((c) => {
    const q = run(c, 16e3, 7, false), n = q.length, sum = (f) => q.reduce((s, r) => s + (r[f] ? 1 : 0), 0), sold = sum("sold") || 1;
    return Object.assign(kStats(q, c.rps), { twice: sum("twice") / sold, half: sum("half") / (sum("tried") || 1), dead: sum("dead") / n, again: sum("again") / n, gone: sum("gone") / n, sold: c.rps * sold / n });
  });
  const HOW = { none: "read, write", lock: "lock the seat", once: "one statement", ver: "check the version" };
  const like = (c, o) => solve(Object.assign({}, c, o));
  const PANELS = {
    both: (c, M) => ["One purchase, two changes", kRow("1", "take 60 from the card") + kRow("2", "mark the seat as sold") + kRow("In one transaction", c.tx ? "yes" : "no", c.tx ? "good" : c.crash ? "bad" : "") + kRow("Servers that stop between", c.crash ? kPct(CRASH) : "none") + kRow("Paid, but no seat", kPct(M.half), M.half > 1e-3 ? "bad" : "good")],
    race: (c) => ["Two people, one seat", kRow("Anna reads", "seat 5 is free") + kRow("Ben reads", c.how === "none" ? "seat 5 is free" : c.how === "lock" ? "waits for Anna" : "seat 5 is free") + kRow("Anna writes", "sold to Anna", "good") + kRow("Ben writes", c.how === "none" ? "sold to Ben" : c.how === "lock" ? "reads: it is gone" : c.how === "once" ? "0 rows changed" : "version is not mine", c.how === "none" ? "bad" : "good")],
    ways: (c) => ["Sold twice", kBars(["none", "lock", "ver", "once"].map((h) => {
      const X = like(c, { how: h, two: 0, crash: 0 });
      return [HOW[h].replace("the ", ""), X.twice, X.twice > 0 ? kPct(X.twice) : "never", X.twice ? "bad" : "good", h === c.how];
    }))],
    hold: (c, M) => ["Slowest 1% of buyers", kBars(["lock", "ver", "once"].map((h) => {
      const X = like(c, { how: h });
      return [HOW[h].replace("the ", ""), X.p99, kMs(X.p99), X.p99 > 600 ? "bad" : "", h === c.how];
    })) + kRow("Read to write", kMs(c.think), c.think > 100 ? "bad" : "good") + kRow("A lock is kept for", c.how === "lock" ? "all of it" : "not needed", c.how === "lock" ? "bad" : "good")],
    circle: (c, M) => ["Two seats each", kRow("Anna holds 5", c.sort ? "and takes 6" : "and wants 6") + kRow("Ben", c.sort ? "waits for 5 first" : "holds 6, wants 5", c.sort ? "good" : "bad") + kRow("Locked in", c.sort ? "the same order" : "any order") + kRow("Stopped by the database", kPct(M.dead), M.dead > 1e-3 ? "bad" : "good")],
    sum: (c, M) => ["The whole design", kRow("Money and seat", "one transaction") + kRow("Who gets it", HOW[c.how]) + kRow("Sold twice", M.twice ? kPct(M.twice) : "never", M.twice ? "bad" : "good") + kRow("Paid, but no seat", M.half ? kPct(M.half) : "never", M.half ? "bad" : "good") + kRow("Slowest 1%", kMs(M.p99))]
  };
  SD_LIVE.transactions = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    legend: [["ask", "reads"], ["up", "writes"], ["fail", "stopped"]],
    warm: () => 1600,
    slow: 16,
    cards: (c, M) => [{ k: "p50", t: "Half answered in", v: M.p50, fmt: kMs }, { k: "p99", t: "Slowest 1% over", v: M.p99, fmt: kMs, tone: M.p99 > 600 ? "bad" : "" }, { k: "twice", t: "Seats sold twice", v: M.twice, fmt: kPct, tone: M.twice > 0 ? "bad" : "good" }, c.two && c.how === "lock" ? { k: "half", t: "Stuck in a circle", v: M.dead, fmt: kPct, tone: M.dead > 0 ? "bad" : "good" } : { k: "half", t: "Paid, no seat", v: M.half, fmt: kPct, tone: M.half > 0 ? "bad" : "good" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Buyers", (v) => kN(v) + "/s"], ["tx", "Money and seat", (v) => v ? "one transaction" : "two changes"], ["crash", "Servers", (v) => v ? "sometimes stop" : "never stop"], ["hot", "People want", (v) => v ? "the front row" : "any seat"], ["how", "The seat", (v) => HOW[v]], ["think", "Read to write", kMs], ["two", "Seats each", (v) => v ? "two" : "one"], [(c) => c.two ? c.sort : null, "Locked in", (v) => v ? "the same order" : "any order"]], [["Sold twice", (M) => M.twice, kPct, true], ["Paid, no seat", (M) => M.half, kPct, true], ["Stuck in a circle", (M) => M.dead, kPct, true], kP99]),
    operate: {
      start: { tx: 1, hot: 1, think: 50 },
      rps: [10, 200],
      rate: "Buyers",
      panels: [["ways", "Sold twice"], ["hold", "Waiting"], ["circle", "Two seats"]],
      segs: [{ k: "how", t: "To take a seat", o: [["none", "Read, write"], ["lock", "Lock it"], ["ver", "Check version"], ["once", "One statement"]] }, { k: "think", t: "Between reading and writing", o: [[20, "20 ms"], [50, "50 ms"], [400, "400 ms"]] }, { k: "two", t: "Seats each", o: [[0, "One"], [1, "Two"]] }, { k: "sort", t: "Locked in", when: (S) => S.two && S.how === "lock", o: [[0, "Any order"], [1, "The same order"]] }, { k: "tx", t: "Money and seat", o: [[0, "Two changes"], [1, "One transaction"]] }, { k: "crash", t: "Servers", o: [[0, "Never stop"], [1, "Sometimes stop"]] }],
      why(c, M) {
        if (M.twice > 0) return `**${kPct(M.twice)}** of seats are sold twice. ${kMs(c.think)} pass between “is it free?” and “it is mine”, and somebody else asks in that time. A transaction alone does not stop this.`;
        if (M.half > 0) return `**${kPct(M.half)}** of buyers paid and got nothing: the server stopped after the first change. In one transaction the database would take the money back.`;
        if (M.dead > 1e-3) return `Anna holds one seat and wants Ben’s, Ben holds his and wants Anna’s. Neither can move, so the database stops one of them: **${kPct(M.dead)}** of buyers.`;
        if (c.how === "lock") return `Nobody else can touch a seat while somebody decides. Correct, but the others wait: the slowest 1% over **${kMs(M.p99)}**.`;
        if (c.how === "ver") return `Everybody may try. When writing, the database checks that the seat did not change since. If it did, that buyer has to choose again: **${kPct(M.again)}** of them.`;
        return `“Mark seat 5 as sold **if it is free**.” The database does that in one go, so there is no gap for anybody else. Slowest 1%: ${kMs(M.p99)}.`;
      },
      goals: [
        { text: "Sell no seat twice by **locking** it.", test: (c, M) => c.how === "lock" && !M.twice && c.hot === 1, win: "One at a time for each seat." },
        { text: "Make those locks **hurt**: slowest 1% over a second.", test: (c, M) => c.how === "lock" && M.p99 > 1e3, win: "A lock is as slow as what you do while you hold it." },
        { text: "Same slow decision, slowest 1% under **500 ms**, still nothing sold twice.", test: (c, M) => c.think === 400 && M.p99 < 500 && !M.twice, win: "Nothing is held while somebody thinks." },
        { text: "Get buyers stuck in a **circle**.", test: (c, M) => M.dead > 1e-3, win: "It is called a deadlock. The same order for everybody ends it." }
      ]
    }
  };
}
