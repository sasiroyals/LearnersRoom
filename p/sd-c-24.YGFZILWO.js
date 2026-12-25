import "./c.ZXCOIMIP.js";
import {
  SD_LIVE,
  kAt,
  kBars,
  kBusyCard,
  kBusyOut,
  kDiff,
  kDots,
  kKeep,
  kLoad,
  kMs,
  kN,
  kP99,
  kPart,
  kPlay,
  kRow,
  kStats
} from "./c.WQ2WXTDF.js";
import {
  SD_CONCEPTS
} from "./c.FO75J3R7.js";
import "./c.GN3GMLVU.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.heavy.24.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "event-sourcing": { "learn": { "idea": ["Event sourcing stores **what happened**, not just where things ended up. Each change is an immutable **event** appended to a stream per entity (an account, an order). Current state is a **fold** over the events: start empty, apply each in order.", "Benefits: a complete **audit trail**, answers about any past moment, and **new read models** built by replaying history. It pairs naturally with CQRS: events feed projections. Appends use **optimistic concurrency** on the stream version, so two commands can't both decide from the same old state.", "Costs: loads slow down as streams grow, fixed with **snapshots**; events are permanent, so their format is **versioned** forever; full rebuilds can take hours or days; and deleting personal data needs planning (for example, encrypting it with a per-person key you can discard). Use it where history is the product, such as ledgers, orders and audit, not everywhere."], "flow_title": "Handling a command", "flow": [{ "t": "Load", "d": "latest snapshot plus events after it" }, { "t": "Decide", "d": "check the rules against current state" }, { "t": "Append", "d": "new events, expecting the version you read" }, { "t": "Project", "d": "read models update from the new events" }], "key": [{ "term": "Event", "means": "An immutable fact in the past tense: Deposited £100." }, { "term": "Stream", "means": "The ordered events of one entity, with a version number." }, { "term": "Projection", "means": "A read model built by applying events." }, { "term": "Snapshot", "means": "Saved state at some version, so loads replay only later events." }, { "term": "Upcasting", "means": "Translating an old event version into the current shape when reading." }, { "term": "Expected version", "means": "An append succeeds only if the stream is still at the version the writer read." }], "numbers": ["1,000,000 events at 10 µs each: **10 s** to load without snapshots; **2.5 ms** with one every 100.", "At about 200 bytes an event, a million-event stream is about **200 MB**.", "Replaying a billion events at 10 µs takes about **2.8 hours** on one thread."], "how_intro": "The three chapters on the left. Press Watch it to replay one.", "how": [{ "title": "Events, not state", "text": ["The balance is computed by replaying deposits and withdrawals.", "Appends check the expected version, so concurrent commands are safe."], "sim": "live" }, { "title": "Snapshots", "text": ["Long streams make loads slow.", "Save state every N events and replay only what follows."], "sim": "live" }, { "title": "Replaying history", "text": ["A new read model can be built from all past events.", "Rebuilds take time, and old events must be versioned, never edited."], "sim": "live" }], "choose": [{ "q": 'A bank ledger must show every change and answer "what was the balance at 17:00 on 3 March?". How do you store accounts?', "option": [{ "name": "A balance column, updated in place", "grade": "Weak", "text": "The history is lost unless you build a separate audit log.", "sim": "live" }, { "name": "Event-sourced streams per account, with snapshots and projections", "grade": "Strong", "text": "History is the data, and any past balance can be replayed.", "sim": "live" }] }, { "q": "Accounts have up to a million events and loading is slow. What helps?", "option": [{ "name": "Delete old events", "grade": "Weak", "text": "Destroys the audit trail that was the point.", "sim": "live" }, { "name": "Snapshots every N events", "grade": "Strong", "text": "Loads replay only the tail; history is kept.", "sim": "live" }] }], "tradeoffs": [{ "choice": "Storage model", "pick": "event sourcing", "over": "current state only", "why": "Full history and replayable read models, at the cost of snapshots, versioning and longer rebuilds." }, { "choice": "For most CRUD data", "pick": "current state, plus an audit table if needed", "over": "event sourcing", "why": "Much simpler when history is not central." }], "related": ["payments", "audit-log", "collab-editor"], "interview": { "when": ["Ledgers, payments, orders: anywhere the history is the product or regulators need it.", "When asked how a system can answer questions about the past or rebuild a read model."], "say": [{ "weak": "We'll event-source everything.", "strong": "Only the ledger is event-sourced: an append-only stream per account with expected-version appends, snapshots every 100 events, and projections for balances and statements. The rest is plain CRUD." }, { "weak": "We can always replay events.", "strong": "Replays are possible but not free: a billion events at 10 µs is about three hours, so rebuilds run in parallel by stream and events are versioned with upcasters." }], "traps": ["Event-sourcing simple CRUD data.", "Editing or deleting stored events.", "Forgetting snapshots for long streams."] }, "check": [{ "q": "How is the current state found in an event-sourced system?", "options": ["Read the state column", "Replay the entity's events", "Ask a cache"], "answer": 1, "why": "State is derived from the events." }, { "q": "What do snapshots do?", "options": ["Replace events", "Let loads replay only the events after a saved state", "Back up the database"], "answer": 1, "why": "They are a cache of the replay." }, { "q": "How are concurrent commands on one stream kept safe?", "options": ["A global lock", "Appending with the expected version", "They can't be"], "answer": 1, "why": "Optimistic concurrency on the stream version." }, { "q": "How do you change an event's format?", "options": ["Rewrite old events", "Version the event and upcast old versions when reading", "Start a new database"], "answer": 1, "why": "Stored events are immutable." }] }, "sim": [{ "id": "live", "title": "Event sourcing, live", "live": "event-sourcing", "intro": "Ada has $70 in her account and asks why. The bank only knows the number. You will change what the bank writes down, and pay for it with a very long list.", "outro": "Keep every change, start from a snapshot, and never cross anything out. Now a bank with long lists is stuck. Get it going.", "step": [{ "from": "client", "to": "api", "msg": "Only the number", "kind": "how it works", "t": "The balance is one row", "say": "For each account the bank keeps one number. When money comes or goes, it writes a new number over the old one. It is quick and small.", "idea": "Most systems work like this, and that is fine.", "panel": "bal" }, { "from": "client", "to": "api", "msg": "“Why $70?”", "kind": "problem", "t": "Nobody can say", "say": "Ada thinks she should have more. But the old numbers are gone, and with them the reason. Even if there was a mistake, nobody could find it.", "idea": "What you write over is lost.", "panel": "bal" }, { "from": "client", "to": "api", "msg": "Every change", "kind": "solution", "t": "The list is the truth", "say": "Now the bank writes down each change and never touches it again. The balance is not stored at all: it is the list, added up. That is **event sourcing**.", "idea": "Keep what happened, not only how it ended.", "set": { "log": 1 }, "panel": "list" }, { "from": "client", "to": "api", "msg": "Ten years later", "kind": "problem", "t": "10,000 lines for one number", "say": "Some accounts now have ten thousand changes. Every balance has to add up all of them. The database works far too long for each and falls behind.", "idea": "The list gets longer every day. The question stays the same.", "set": { "len": 1e4 }, "panel": "adds" }, { "from": "client", "to": "api", "msg": "A snapshot", "kind": "solution", "t": "Start from the middle", "say": "After every hundred changes the bank notes the balance. To know today’s balance it takes the last note and adds the few changes since. Lose the notes, and you can make them again from the list.", "idea": "Never count from the beginning twice.", "set": { "snap": 100 }, "panel": "adds" }, { "from": "client", "to": "api", "msg": "Any day", "kind": "insight", "t": "What was it on Wednesday?", "say": "The list knows every day there ever was. Add up to Wednesday and stop, and you have Wednesday’s balance. No other way of storing can do that without having planned it.", "idea": "The past is free if you kept it.", "panel": "past" }, { "from": "client", "to": "api", "msg": "A new question", "kind": "improvement", "t": "Spent on what?", "say": "Somebody wants to see what the money went on. Nobody had thought of that. Now a second list is built by reading all the changes once, and it is right for the past years, too.", "idea": "You can answer questions you did not have yet.", "set": { "view": 1 }, "panel": "view" }, { "from": "client", "to": "api", "msg": "A mistake", "kind": "trade-off", "t": "Do not rub it out", "say": "The shoes were booked $8 too high. The line stays as it is, and a new one puts it right. Everybody can see what was wrong and when it was mended.", "idea": "Correct with a new line, never in an old one.", "set": { "wrong": 1 }, "panel": "list" }, { "from": "client", "to": "api", "msg": "The price", "kind": "trade-off", "t": "It only grows", "say": "The list becomes longer for ever. When a person has to be deleted, you need a trick: names are kept somewhere else, and only those go. And a kind of change from ten years ago must still be readable today.", "idea": "Use it where the history matters: money, stock, contracts.", "panel": "cost" }, { "from": "client", "to": "api", "msg": "The whole design", "kind": "complete design", "t": "What to remember", "say": "Write down every change and leave it alone. Take a snapshot now and then. Build every other list from the changes.", "idea": "The number is only the last page. The list is the book.", "panel": "sum" }] }], "play": { "intro": "Commands append to the event store; the projector feeds read models. Push the command rate and see what fills.", "rps": 500, "flow": [{ "name": "Commands", "share": 0.3, "path": ["client", "api", "es"] }, { "name": "Balance reads", "share": 0.7, "path": ["client", "rm"] }], "goal": [{ "text": "Push requests until the **event store** goes past 100%.", "overload": "es", "hold": 2, "win": "Appends are cheap but not free; partition streams across nodes when one store is not enough." }, { "text": "Handle **3,000** requests a second with p95 under **200 ms** and under **1%** errors.", "rps": 3e3, "p95": 200, "err": 1 }] } } });

// src/js/14-event-sourcing.js
{
  let run = function(c, n, seed, keep = true) {
    let D;
    return kPlay({
      n,
      rate: c.rps,
      seed,
      keep,
      look: 10,
      setup(s) {
        D = s.st("db", CORES);
      },
      *make(r, s) {
        const w = r.w = s.R() < CHANGES, k = !c.log ? 0 : c.snap ? Math.floor(s.R() * Math.min(c.snap, c.len)) : c.len;
        yield ["go", "u", "api", RTT / 2];
        if (c.log && c.snap) {
          yield ["go", "api", "snap", 1, "ask"];
          yield ["back", "api", "snap", 1, "res"];
        }
        yield ["go", "api", "db", 1, w ? "up" : "req"];
        yield ["in", D, ROW + k * EACH, "api", w ? "up" : "req"];
        yield ["back", "api", "db", 1, "res"];
        if (w && c.view) s.side(function* () {
          yield ["go", "db", "view", 2, "cdc"];
        });
        yield ["back", "u", "api", RTT / 2, "res"];
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", tight ? "People" : "Customers", 0, 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c), L = kLoad(M.busy);
    N.push(kPart("api", "app", "Bank", 3, 0), kPart("db", "sql", c.log ? "All changes" : "Balances", ...c.view || c.snap ? kAt(6, -0.4) : [6.4, 0], tight && M.busy < 1 ? {} : L));
    E.push(["u", "api"], ["api", "db"]);
    if (c.log && c.snap) {
      N.push(kPart("snap", "blob", "Snapshots", ...kAt(4.4, 3.4), { small: 1, low: 1, tag: tight ? "" : `Every ${c.snap} changes` }));
      E.push(["api", "snap"], ["db", "snap", "dash"]);
    }
    if (c.view) {
      N.push(kPart("view", "cache", tight ? "Spent" : "Spent on what?", ...kAt(8.6, 0.4), { small: 1 }));
      E.push(["db", "view", "dash"]);
    }
    return { nodes: N, edges: E };
  };
  const RTT = 40, CORES = 8, ROW = 2, EACH = 0.02, ACCOUNTS = 1e5, BYTES = 200, CHANGES = 0.5;
  const base = { rps: 100, log: 0, len: 100, snap: 0, view: 0, wrong: 0 };
  const adds = (c) => !c.log ? 0 : c.snap ? Math.min(c.len, (c.snap - 1) / 2) : c.len, work = (c) => ROW + adds(c) * EACH;
  const solve = kKeep((c) => {
    const busy = c.rps * work(c) / 1e3 / CORES, X = { busy, adds: adds(c), day: c.log ? c.rps * CHANGES * 86400 * BYTES : 0, work: work(c) };
    return busy >= 1 ? Object.assign(X, { stuck: true, out: CORES * 1e3 / work(c), bad: 0 }) : Object.assign(kStats(run(c, 12e3, 7, false), c.rps), X);
  });
  const LIST = [["Mon", "Opened", 100], ["Tue", "Coffee", -4], ["Wed", "Wages", 60], ["Thu", "Shoes", -80], ["Fri", "Coffee", -6]], FIX = [["Sat", "Shoes, put right", 8]], cash = (v) => (v < 0 ? "−" : "+") + "$" + Math.abs(v), sum = (a) => a.reduce((s, x) => s + x[2], 0), list = (c) => c.wrong ? LIST.concat(FIX) : LIST;
  const like = (c, o) => solve(Object.assign({}, c, o)), gb = (v) => v >= 1e12 ? (v / 1e12).toFixed(1) + " TB" : v >= 1e9 ? (v / 1e9).toFixed(v < 1e10 ? 1 : 0) + " GB" : kN(v / 1e6) + " MB";
  const PANELS = {
    bal: () => ["Ada’s account", kRow("Balance", "$" + sum(LIST)) + kRow("Why $" + sum(LIST) + "?", "nobody knows", "bad") + kRow("And on Wednesday?", "nobody knows", "bad") + kRow("Was it always right?", "nobody knows", "bad") + kRow("The old number", "is written over", "bad")],
    list: (c) => ["Ada’s account", list(c).map(([d, t, v]) => kRow(`${d} · ${t}`, cash(v), v < 0 ? "" : "good")).join("") + kRow("Added up", "$" + sum(list(c)), "good")],
    adds: (c, M) => ["One balance", kBars([["Read it all", { snap: 0 }], ["Snapshot, 1,000", { snap: 1e3 }], ["Snapshot, 100", { snap: 100 }]].map(([t, o]) => {
      const v = work(Object.assign({}, c, o));
      return [t, v, kMs(v), v > 50 ? "bad" : "good", c.snap === o.snap];
    })) + kRow("Changes on it", kN(c.len)) + kRow("Added up now", c.snap ? `${kN(M.adds)} on average` : kN(M.adds), M.adds > 1e3 ? "bad" : "good") + kRow("One change", "0.02 ms") + kRow("Balances a second", kN(CORES * 1e3 / M.work))],
    past: (c) => ["Any day you like", LIST.map(([d], i) => kRow(`At the end of ${d}`, "$" + sum(LIST.slice(0, i + 1)), i === 2 ? "good" : "")).join("") + kRow("How?", "stop adding there")],
    view: (c) => {
      const all = ACCOUNTS * c.len, s = all * EACH / 1e3 / CORES;
      return ["A question nobody had", kRow("Coffee", "$" + -sum(LIST.filter((x) => x[1] === "Coffee"))) + kRow("Shoes", "$" + -sum(LIST.filter((x) => x[1] === "Shoes"))) + kRow("Accounts", kN(ACCOUNTS)) + kRow("Changes to read", all >= 1e9 ? (all / 1e9).toFixed(0) + " billion" : kN(all)) + kRow("Reading them all", s >= 3600 ? (s / 3600).toFixed(1) + " hours" : s >= 60 ? Math.round(s / 60) + " min" : Math.round(s) + " s") + kRow("Works for", "the past, too", "good")];
    },
    cost: (c, M) => ["It only grows", kRow("Changes a day", kN(c.rps * CHANGES * 86400)) + kRow("One change", BYTES + " bytes") + kRow("In a day", gb(M.day)) + kRow("In a year", gb(M.day * 365), "warm") + kRow("Names", "kept elsewhere", "warm") + kRow("Old changes", "read for ever", "warm")],
    sum: (c, M) => ["The whole design", kRow("Kept", "every change") + kRow("Never", "changed or deleted") + kRow("Balance", "snapshot + the rest") + kRow("New questions", "read it all again") + kRow("Added up", kN(M.adds) + " on average", "good")]
  };
  SD_LIVE["event-sourcing"] = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    legend: [["up", "a change"], ["ask", "the snapshot"], ["cdc", "a copy"]],
    slow: 8,
    cards: (c, M) => [{ k: "p99", t: "Slowest 1% over", v: M.stuck ? NaN : M.p99, fmt: (v) => isFinite(v) ? kMs(v) : "no limit", tone: M.stuck ? "bad" : "" }, kBusyCard(M.busy, "Database busy"), { k: "adds", t: "Changes added up", v: M.adds, fmt: kN, tone: M.adds > 1e3 ? "bad" : "" }, { k: "why", t: "You can explain it", v: c.log, fmt: (v) => v > 0.5 ? "yes" : "no", tone: c.log ? "good" : "bad" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Requests", (v) => kN(v) + "/s"], ["log", "Kept is", (v) => v ? "every change" : "only the balance"], [(c) => c.log ? c.len : null, "Changes on an account", kN], [(c) => c.log ? c.snap : null, "A snapshot", (v) => v ? `every ${kN(v)} changes` : "never"], ["view", "What was it spent on?", (v) => v ? "a list knows" : "nobody knows"], ["wrong", "The wrong booking", (v) => v ? "has a second one against it" : "stands"]], [["Changes added up", (M) => M.adds, kN, true], ["Database busy", kBusyOut[1], kBusyOut[2], true], kP99]),
    operate: {
      start: { log: 1, len: 1e4 },
      rps: [20, 1e3],
      rate: "Requests",
      panels: [["adds", "One balance"], ["list", "The list"], ["past", "The past"], ["cost", "The price"]],
      segs: [{ k: "log", t: "The bank keeps", o: [[0, "The balance"], [1, "Every change"]] }, { k: "len", t: "Changes on an account", when: (S) => S.log, o: [[100, "100"], [1e3, "1,000"], [1e4, "10,000"]] }, { k: "snap", t: "A snapshot", when: (S) => S.log, o: [[0, "Never"], [1e3, "Every 1,000"], [100, "Every 100"]] }],
      fix(c) {
        if (!c.log) {
          c.snap = 0;
          c.view = 0;
        }
        return c;
      },
      why(c, M) {
        if (!c.log) return `One row is read or written over, and the database is **${kN(M.busy * 100)}%** busy. But if somebody asks **why** the balance is what it is, there is no answer.`;
        if (M.stuck) return `Every balance adds up **${kN(M.adds)}** changes. That takes ${kMs(M.work)}, so the database can do ${kN(M.out)} a second, and ${kN(c.rps)} are wanted.`;
        return `${c.snap ? `The balance starts at the last snapshot and adds up **${kN(M.adds)}** changes on average.` : `Every balance adds up all **${kN(M.adds)}** changes.`} The database works ${kMs(M.work)} for it.`;
      },
      goals: [
        { text: "Get the bank **working** and still keep every change of the 10,000.", test: (c, M) => c.log === 1 && c.len === 1e4 && !M.stuck && c.rps >= 100, win: "You start from the last snapshot, not from the first day." },
        { text: "Serve **900** a second.", test: (c, M) => c.log === 1 && c.len === 1e4 && !M.stuck && c.rps >= 900 && M.busy < 0.9, win: "The closer the snapshot, the less is left to add up." },
        { text: "Look at an account with **100** changes. Does it need snapshots? Work without them.", test: (c, M) => c.log === 1 && c.len === 100 && !c.snap && !M.stuck, win: "Short lists add up in no time. Begin without snapshots." }
      ]
    }
  };
}
