import "./c.INQBULG7.js";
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
  kRow,
  kStats
} from "./c.ZRJI6443.js";
import {
  SD_CONCEPTS
} from "./c.FO75J3R7.js";
import "./c.MDPNK7B2.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.heavy.21.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "distributed-locks": { "learn": { "idea": ["A **distributed lock** is a key in a strongly consistent store, such as etcd or ZooKeeper, that says who may do something right now. Creating the key only if it does not exist is atomic, so only one machine wins.", "Machines crash, so a lock must not last forever: it is a **lease** that disappears unless the holder renews it. But a holder can **pause** without knowing it, for a garbage collection or a frozen VM, and wake up after its lease has gone to someone else. The lease alone cannot stop that late holder.", "The fix is a **fencing token**: a number that grows with every grant. The holder sends it with every write, and the resource refuses any write with a lower token than one it has seen. **Leader election** is the same idea: a long-held lease, renewed by heartbeats, with a term number as the token."], "flow_title": "Using a lock safely", "flow": [{ "t": "Acquire", "d": "create the key if absent, with a lease" }, { "t": "Token", "d": "get a number that only goes up" }, { "t": "Renew", "d": "heartbeat well inside the lease" }, { "t": "Write", "d": "send the token; the resource checks it" }, { "t": "Release", "d": "delete the key, or let the lease run out" }], "key": [{ "term": "Lease", "means": "A lock that expires after a set time unless renewed, so a crashed holder cannot block others forever." }, { "term": "Fencing token", "means": "A number that increases with every grant. Resources refuse writes with an older token." }, { "term": "Leader election", "means": "Choosing one machine to do a job; the others watch and take over if it stops renewing." }, { "term": "Term (epoch)", "means": "The number of a leader's reign. A new leader has a higher term; it works as a fencing token." }, { "term": "Raft", "means": "The agreement method etcd and Consul use, so 3 or 5 machines act as one consistent store." }, { "term": "Split brain", "means": "Two machines both believe they hold the lock or lead. Fencing stops them both writing." }], "numbers": ["An etcd or ZooKeeper cluster handles about **10,000** writes a second; adding members does not raise that.", "Typical leases are **5 to 30 seconds**, renewed every third of the lease.", "Garbage collection pauses of **several seconds** happen in real systems; VM migrations can freeze a machine for longer."], "how_intro": "The four chapters, and when not to use a lock at all.", "how": [{ "title": "A lock makes check-then-write one step", "text": ["Two servers that check then write can both pass the check. Taking a lock first means only one is between the check and the write at a time."], "sim": "live" }, { "title": "Leases and the pause problem", "text": ["A lease frees a lock whose holder died. The same rule hands the lock to someone else while a paused holder still thinks it has it."], "sim": "live" }, { "title": "Fencing tokens", "text": ["Each grant gets a bigger token. The resource remembers the biggest it has seen and refuses smaller ones, so a late holder cannot overwrite a newer one."], "sim": "live" }, { "title": "Leader election", "text": ["A leader is a long-held lease kept alive by heartbeats. Followers watch the key and take over when it expires. The term number fences off the old leader."], "sim": "live" }, { "title": "Often you do not need a lock", "text": ["If the data is in one database, use its atomic operations: a conditional UPDATE, a unique constraint, or SELECT … FOR UPDATE in a transaction. Reach for a lock service when the work spans several systems, or for leader election."] }], "choose": [{ "q": "Only one copy of the nightly billing job may run, across 10 servers. How do you make sure?", "option": [{ "name": "Run it on server 1 only", "grade": "Weak", "text": "When server 1 is down, billing does not run at all." }, { "name": "Leader election on etcd with a lease, and the term stamped on every billing write", "grade": "Strong", "text": "One runner at a time, automatic failover within one lease, and a deposed leader cannot double bill.", "sim": "live" }, { "name": "A Redis SET NX key with a timeout", "grade": "Good", "text": "Works most of the time and is easy, but Redis failover can lose the key, so two runners are possible. Fine when a rare double run is harmless." }] }, { "q": "Your lock has a 30-second lease. A server sometimes pauses for 40 seconds during garbage collection. What protects the data?", "option": [{ "name": "Make the lease 60 seconds", "grade": "Weak", "text": "A longer pause still breaks it, and a crashed holder now blocks everyone for a minute.", "sim": "live" }, { "name": "Check the lock again just before writing", "grade": "Weak", "text": "The pause can happen between the check and the write.", "sim": "live" }, { "name": "Fencing tokens checked by the database on every write", "grade": "Strong", "text": "The resource refuses writes from older holders, whatever the timing.", "sim": "live" }] }], "tradeoffs": [{ "choice": "Lease length", "pick": "short leases renewed often", "over": "long leases", "why": "Failover is quick after a crash; renewals every third of the lease keep small delays from causing failovers." }, { "choice": "Safety", "pick": "fencing tokens checked by the resource", "over": "trusting the lock holder", "why": "Holders can pause without knowing it; only the resource can reliably refuse a late write." }], "related": ["ticket-booking", "job-scheduler", "inventory-hold", "payments"], "interview": { "intro": "Mention a lock when two workers could step on each other, and always say what happens when the holder pauses or dies.", "when": ["Exactly one worker must run a job: a scheduler, a billing run, a leader.", "A resource outside your database must be used by one writer at a time.", "Interviewers ask 'what if two requests do this at once?'"], "say": [{ "weak": "We use a distributed lock so only one server books the seat.", "strong": "For a single seat the database does it: UPDATE seats SET owner = :user WHERE id = 'F12' AND owner IS NULL, and we check one row changed; we only use etcd locks for work across systems, with fencing tokens." }, { "weak": "We elect a leader with ZooKeeper.", "strong": "Schedulers campaign on an etcd key with a 10-second lease renewed every 3 seconds; the winner stamps its term on every job record, so a paused old leader's writes are refused, and failover takes about 10 seconds." }], "traps": ["A lock with no lease, so a crashed holder blocks everyone forever.", "Trusting a lease to stop a paused holder, with no fencing token.", "Using a lock service where one atomic database statement would do."] }, "check": [{ "q": "Why does a distributed lock have a lease?", "options": ["To make it faster", "So a holder that crashes cannot block others forever", "To save memory"], "answer": 1, "why": "The lock frees itself when the holder stops renewing." }, { "q": "A holder pauses longer than its lease, then writes. What stops the damage?", "options": ["Checking the lock again", "A fencing token the resource checks", "A longer lease"], "answer": 1, "why": "Only the resource can refuse a write from the past." }, { "q": "What does a fencing token do?", "options": ["Encrypts the write", "Increases with each grant, so older holders' writes can be refused", "Counts how many locks exist"], "answer": 1, "why": "Bigger means newer." }, { "q": "Two servers both try to sell the last seat in one PostgreSQL database. Simplest correct fix?", "options": ["An etcd lock", "A conditional UPDATE that only sets the owner if it is still empty", "Ask buyers to retry"], "answer": 1, "why": "The database can do the check and the write atomically." }] }, "sim": [{ "id": "live", "title": "Distributed locks, live", "live": "distributed-locks", "intro": "Three servers sell from one stock. Each reads how many lamps are left, thinks for a moment, and writes the new number. It looks harmless until two of them do it at the same time.", "outro": "You lost sales, locked everybody out, let a sleeper write too late, and found the number that stops it. Now break the lock yourself.", "step": [{ "from": "buyers", "to": "a", "msg": "Read, think, write", "kind": "how it works", "t": "One of them at a time", "say": "A server reads “10 lamps”, sells one, and writes “9”. With one order at a time that is right. But here four orders come each second, to three servers that know nothing of each other.", "idea": "Between reading and writing, the world goes on.", "panel": "over" }, { "from": "buyers", "to": "a", "msg": "A lock", "kind": "solution", "t": "Only one may change it", "say": "Before a change, a server takes a **lock**. Whoever has it may read and write. The others wait until it is given back. Now nothing is written over.", "idea": "One after the other.", "set": { "lock": 1 }, "panel": "lock" }, { "from": "buyers", "to": "a", "msg": "It dies with the lock", "kind": "problem", "t": "Nobody gets in any more", "say": "A server dies in the middle, and the lock is still in its hand. Nobody will ever give it back. Everybody behind it waits, and the shop stands still because of one dead server.", "idea": "A lock must be able to open without its owner.", "set": { "die": 1 }, "panel": "lock" }, { "from": "buyers", "to": "a", "msg": "On time", "kind": "solution", "t": "It opens by itself", "say": "The lock is now lent for one second only. If the server has not given it back by then, it opens. This is called a **lease**. A dead server costs one second, and then things go on.", "idea": "Lend it, do not give it away.", "set": { "ttl": 1e3 }, "panel": "lock" }, { "from": "buyers", "to": "a", "msg": "It was only asleep", "kind": "problem", "t": "Two at the same time again", "say": "One server in fifty stands still for a few seconds, perhaps to clean its memory, and does not notice. Its lock has long gone to somebody else. Then it wakes up and writes its old number.", "idea": "It thinks it still has the lock.", "set": { "stop": 1 }, "panel": "late" }, { "from": "buyers", "to": "a", "msg": "Wait longer?", "kind": "trade-off", "t": "More time helps, a little", "say": "With ten seconds instead of one, fewer sleepers are too late. But then everybody waits up to ten seconds when a server dies, and it still goes wrong sometimes.", "idea": "No time is long enough for certain.", "set": { "ttl": 1e4 }, "panel": "ttl" }, { "from": "buyers", "to": "a", "msg": "A number", "kind": "solution", "t": "The storage can say no", "say": "Every lock comes with a number that only goes up. The writer shows it, and the storage remembers the highest it has seen. A sleeper comes with 33, but 34 was already here, so it is refused. This is a **fencing token**.", "idea": "The last word belongs to the storage, not to the lock.", "set": { "ttl": 1e3, "token": 1 }, "panel": "late" }, { "from": "buyers", "to": "a", "msg": "More orders", "kind": "problem", "t": "One lock for everything", "say": "Now 30 orders come each second. Every one needs the same lock, even if one is about lamps and the other about chairs.", "idea": "A lock makes a line out of everybody.", "set": { "rps": 30 }, "panel": "many" }, { "from": "buyers", "to": "a", "msg": "One lock each", "kind": "solution", "t": "Lamps do not wait for chairs", "say": "Every product gets its own lock. Two orders wait for each other only if they want the same thing.", "idea": "Lock as little as you can.", "set": { "keys": 50 }, "panel": "many" }, { "from": "buyers", "to": "a", "msg": "The whole design", "kind": "complete design", "t": "What to remember", "say": "A small lock for each product, lent for a second, with a number that the storage checks. If your database can check the version itself while it writes, you may not need a lock at all.", "idea": "A lock saves work. The number saves the data.", "panel": "sum" }] }], "play": { "intro": "Every booking takes a lock and then writes the seat. The lock service agrees on every write with Raft, so adding machines to it does **not** add write capacity. Find where it stops.", "rps": 4e3, "flow": [{ "name": "Seat writes via A", "share": 0.35, "path": ["buyers", "a", "seats"] }, { "name": "Seat writes via B", "share": 0.35, "path": ["buyers", "b", "seats"] }, { "name": "Lock calls via A", "share": 0.15, "path": ["buyers", "a", "lock"] }, { "name": "Lock calls via B", "share": 0.15, "path": ["buyers", "b", "lock"] }], "node": [{ "id": "a", "n": 1 }, { "id": "b", "n": 1 }, { "id": "lock", "n": 1, "cap": 1e4, "max": 1 }, { "id": "seats", "n": 1, "cap": 5e3 }], "goal": [{ "text": "Push past about **34,000** a second and overload the **lock service**.", "overload": "lock", "hold": 2, "win": "Raft sends every write through one leader, so a lock service tops out at about 10,000 writes a second. Lock only what must be locked, or let the database do it." }, { "text": "Serve **30,000** a second with under **1%** errors.", "rps": 3e4, "err": 1, "win": "Enough booking servers and seat database shards, and the lock service just under its limit." }, { "text": "At **20,000** a second, **kill a server** and keep errors under **1%**.", "rps": 2e4, "killed": true, "err": 1, "win": "A crashed holder's leases run out, so its locks free themselves." }] } } });

// src/js/14-distributed-locks.js
{
  let run = function(c, n, seed, keep = true) {
    const L = {};
    let num = 0;
    return kPlay({
      n,
      rate: c.rps,
      seed,
      keep,
      look: 30,
      setup() {
      },
      *make(r, s) {
        const me = "a" + Math.floor(s.R() * SERVERS), k = Math.floor(s.R() * c.keys), P = L[k] || (L[k] = { S: s.st("lock", 1), ver: 0, top: 0, hold: 0 });
        yield ["go", "u", me, 10];
        for (let go = 0; go < 12; go++) {
          let mine = 0;
          const ticket = () => {
            mine = ++num;
            P.hold = mine;
          };
          if (c.lock) {
            yield ["go", me, "lock", HOP, "ask"];
            yield ["take", P.S, me];
            ticket();
            if (c.ttl) {
              const m = mine;
              s.at(s.t + c.ttl, () => {
                if (P.hold === m) {
                  P.hold = 0;
                  s.free(P.S);
                }
              });
            }
            yield ["back", me, "lock", HOP, "res"];
          }
          yield ["go", me, "db", HOP, "ask"];
          if (c.token) P.top = Math.max(P.top, mine);
          const v = P.ver;
          yield READ;
          yield ["back", me, "db", HOP, "res"];
          const dies = c.die && (s.R() < DIES || !c.ttl && r.i === 3), stands = c.stop && s.R() < STOPS;
          yield THINK;
          if (dies) {
            r.bad = 1;
            r.dead = 1;
            yield ["back", "u", me, 10, "fail"];
            return;
          }
          if (stands) {
            r.stood = 1;
            yield s.exp(STOP);
          }
          yield ["go", me, "db", HOP, "up"];
          yield SAVE;
          const no = c.token && mine < P.top;
          if (no) {
            r.no = 1;
            yield ["back", me, "db", HOP, "fail"];
          } else {
            if (P.ver !== v) r.lost = 1;
            P.ver++;
            yield ["back", me, "db", HOP, r.lost ? "fail" : "res"];
          }
          if (c.lock && P.hold === mine) {
            P.hold = 0;
            s.free(P.S);
          }
          if (!no) break;
        }
        yield ["back", "u", me, 10, r.lost ? "fail" : "res"];
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", "Orders", 0, 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c), jam = M.jam > 0.5;
    for (let i = 0; i < SERVERS; i++) {
      N.push(kPart("a" + i, "app", (tight ? "S" : "Server ") + (i + 1), ...kAt(3 + (i === 1 ? 0.5 : 0), -0.7 + (i - 1) * 2.6), { small: 1 }));
      E.push(["u", "a" + i]);
    }
    N.push(kPart("db", "sql", "Stock", ...kAt(7, 1), Object.assign({ low: 1 }, c.token ? { tag: tight ? "" : "Checks numbers" } : {})));
    for (let i = 0; i < SERVERS; i++) E.push(["a" + i, "db"]);
    if (c.lock) {
      N.push(kPart("lock", "guard", c.keys > 1 ? `${c.keys} locks` : "Lock", ...kAt(6.4, -3), jam ? { state: "over", tag: "Never opened" } : M.stuck ? { state: "over", tag: "Overloaded" } : { tag: c.ttl ? tight ? "" : "Opens after " + kMs(c.ttl) : "" }));
      for (let i = 0; i < SERVERS; i++) E.push(["a" + i, "lock"]);
    }
    return { nodes: N, edges: E };
  };
  const READ = 5, THINK = 60, SAVE = 5, HOP = 2, HOLD = READ + THINK + SAVE + 4 * HOP, DIES = 1 / 400, STOPS = 1 / 50, STOP = 3e3, SERVERS = 3;
  const base = { rps: 4, lock: 0, ttl: 0, die: 0, stop: 0, token: 0, keys: 1 };
  const solve = kKeep((c) => {
    const each = c.rps / c.keys, slow = c.stop ? STOPS * (c.ttl ? Math.min(c.ttl, STOP) : STOP) : 0, busy = c.lock ? each * (HOLD + slow) / 1e3 : 0, cap = c.keys * 1e3 / (HOLD + slow);
    if (c.lock && busy >= 1) return { stuck: true, busy, cap, out: cap, lost: 0, no: 0, bad: 0 };
    const q = run(c, 9e3, 7, false).filter((r) => !r.bg), ok = q.filter((r) => isFinite(r.t3) && !r.dead), jam = q.filter((r) => !isFinite(r.t3)).length / q.length;
    return Object.assign(kStats(q, c.rps), { busy, cap, jam, lost: ok.length ? ok.filter((r) => r.lost).length / ok.length : 0, no: q.filter((r) => r.no).length / q.length });
  });
  const like = (c, o) => solve(Object.assign({}, c, o)), pc = (v) => v > 0 && v < 0.1 ? (v * 100).toFixed(v < 1e-3 ? 2 : 1) + "%" : kPct(v);
  const PANELS = {
    over: (c, M) => ["Two at the same time", kRow("Server 1 reads", "10 lamps") + kRow("Server 2 reads", "10 lamps") + kRow("Server 1 writes", "9") + kRow("Server 2 writes", "9", "bad") + kRow("It should be", "8") + kRow("Written over", pc(M.lost), M.lost ? "bad" : "good")],
    lock: (c, M) => ["One after the other", kRow("A change takes", kMs(HOLD)) + kRow("Written over", pc(M.lost), M.lost > 1e-4 ? "bad" : "good") + kRow("Changes that fail", pc(M.bad || 0), M.bad > 0.01 ? "bad" : "good") + kRow("A dead holder", c.ttl ? `loses it after ${kMs(c.ttl)}` : "keeps it for ever", c.ttl ? "good" : c.die ? "bad" : "") + kRow("Slowest 1% over", isFinite(M.p99) ? kMs(M.p99) : "–")],
    late: (c, M) => ["It slept with the lock", kRow("Server 1 has", "lock number 33") + kRow("It stands still", "about 3 s") + kRow(`After ${kMs(c.ttl || 1e3)}`, "server 2 has 34") + kRow("Server 1 wakes up", "and writes", c.token ? "" : "bad") + kRow("The storage says", c.token ? "33 is too old" : "fine", c.token ? "good" : "bad") + kRow("Written over", pc(M.lost), M.lost ? "bad" : "good")],
    ttl: (c) => ["When does it open by itself?", kBars([300, 1e3, 1e4].map((v) => {
      const X = like(c, { lock: 1, ttl: v, token: 0, stop: 1, die: 1 });
      return [kMs(v), X.stuck ? 0 : X.lost, X.stuck ? "overload" : pc(X.lost) + " lost", X.lost > 1e-3 ? "bad" : "good", v === c.ttl];
    })) + [300, 1e3, 1e4].map((v) => {
      const X = like(c, { lock: 1, ttl: v, token: 0, stop: 1, die: 1 });
      return kRow(`${kMs(v)}: slowest 1%`, X.stuck ? "no limit" : kMs(X.p99));
    }).join("")],
    many: (c, M) => ["One lock, or many?", kBars([[1, "One for all"], [50, "One for each product"]].map(([k, t]) => {
      const X = like(c, { keys: k });
      return [t, X.cap, kN(X.cap) + "/s", X.stuck ? "bad" : "good", c.keys === k];
    })) + kRow("Changes", kN(c.rps) + "/s", M.stuck ? "bad" : "") + kRow("Lock in use", kPct(M.busy), M.busy >= 1 ? "bad" : "good")],
    sum: (c, M) => ["The whole design", kRow("Each product", "its own lock") + kRow("Dead holder", `opens after ${kMs(c.ttl)}`) + kRow("Late holder", "refused by number") + kRow("Written over", pc(M.lost), "good") + kRow("Could do", kN(M.cap) + "/s", "good")]
  };
  SD_LIVE["distributed-locks"] = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    legend: [["ask", "lock, or reads"], ["up", "writes"], ["fail", "written over, or refused"]],
    slow: (c) => c.keys > 1 ? 4 : 2,
    cards: (c, M) => [{ k: "lost", t: "Written over", v: M.stuck ? 0 : M.lost, fmt: pc, tone: M.lost > 1e-4 ? "bad" : "good" }, Object.assign(kFailCard(M.bad), { fmt: pc, tone: M.bad > 0.01 ? "bad" : "good" }), { k: "p99", t: "Slowest 1% over", v: M.stuck || M.jam > 0.5 ? NaN : M.p99, fmt: (v) => isFinite(v) ? kMs(v) : M.stuck ? "no limit" : "for ever", tone: M.stuck || M.jam > 0.5 ? "bad" : "" }, { k: "busy", t: "Lock in use", v: M.busy, fmt: kPct, tone: M.busy >= 0.9 ? "bad" : M.busy >= 0.7 ? "warm" : "good" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Changes", (v) => kN(v) + "/s"], ["lock", "A lock", (v) => v ? "is taken first" : "nobody has one"], [(c) => c.lock ? c.ttl : null, "It opens by itself", (v) => v ? "after " + kMs(v) : "never"], ["die", "Servers", (v) => v ? "die now and then" : "never die"], ["stop", "Servers", (v) => v ? "stand still now and then" : "never stand still"], ["token", "The storage", (v) => v ? "refuses older numbers" : "takes everything"], ["keys", "Locks"]], [["Written over", (M) => M.stuck ? null : M.lost, pc, true], kFail, ["Slowest 1%", (M) => M.stuck || M.jam > 0.5 ? Infinity : M.p99, (v) => v === Infinity ? "no limit" : kMs(v), true]]),
    operate: {
      start: { die: 1, stop: 1 },
      rps: [1, 40],
      rate: "Changes",
      panels: [["lock", "The lock"], ["late", "A late writer"], ["ttl", "How long"], ["many", "How many"]],
      segs: [{ k: "lock", t: "Before a change", o: [[0, "Just do it"], [1, "Take the lock"]] }, { k: "ttl", t: "The lock opens by itself", when: (S) => S.lock, o: [[0, "Never"], [1e3, "After 1 s"], [1e4, "After 10 s"]] }, { k: "token", t: "Older numbers", when: (S) => S.lock, o: [[0, "May write"], [1, "Are refused"]] }, { k: "keys", t: "Locks", when: (S) => S.lock, o: [[1, "One for all"], [50, "One each"]] }, { k: "die", t: "Servers die", o: [[0, "Never"], [1, "Now and then"]] }, { k: "stop", t: "Servers stand still", o: [[0, "Never"], [1, "Now and then"]] }],
      fix(c) {
        if (!c.lock) {
          c.token = 0;
          c.keys = 1;
        }
        return c;
      },
      why(c, M) {
        if (M.stuck) return `Every change waits for the same lock, and it can be used **${kN(M.cap)}** times a second. ${kN(c.rps)} want it.`;
        if (M.jam > 0.5) return "A server died and never gave the lock back. Everybody else **waits for ever**.";
        if (!c.lock) return `Two servers read the same number, and the second writes over the first. **${pc(M.lost)}** of the changes are lost.`;
        if (M.lost > 1e-4) return `A server stood still for longer than ${kMs(c.ttl)}. The lock went to somebody else, then the first one woke up and wrote. **${pc(M.lost)}** are lost, though everybody had a lock.`;
        return c.token ? `Each lock comes with a higher number. The storage has seen a newer one, so it **refuses** a late writer, and that server tries again.` : "One after the other. Nothing is written over.";
      },
      goals: [
        { text: "Servers die. Keep the shop **running**, with a lock.", test: (c, M) => c.lock === 1 && c.die === 1 && !M.stuck && M.bad < 0.01, win: "A lock on time opens again by itself." },
        { text: "Servers die **and** stand still. Write over **nothing**.", test: (c, M) => c.lock === 1 && c.die === 1 && c.stop === 1 && !M.stuck && M.bad < 0.01 && M.lost === 0, win: "The lock is a hint. The number is the rule." },
        { text: "Do that at **30** changes a second.", test: (c, M) => c.rps >= 30 && c.die === 1 && c.stop === 1 && !M.stuck && M.bad < 0.01 && M.lost === 0, win: "Who wants different things need not wait for each other." }
      ]
    }
  };
}
