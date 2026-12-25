import "./c.ZXCOIMIP.js";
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
} from "./c.SGZOBP2X.js";
import {
  SD_CONCEPTS
} from "./c.FO75J3R7.js";
import "./c.7WWQHWH3.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.heavy.12.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "consistency-models": { "learn": { "idea": ["As soon as data is copied, for replicas, caches or other regions, a read can reach a copy that has not heard about the latest write. A **consistency model** is the contract that says which answers a read may give.", "**Strong consistency** (linearizability) behaves as if there were one copy: once a write is confirmed, every later read sees it. It needs reads and writes to coordinate (the leader, synchronous copying or a quorum), which costs latency and availability during network problems. **Eventual consistency** only promises copies converge when writes stop; reads are fast and always answered, but may be stale.", "Between the two sit **session guarantees**, which match what users notice: **read your writes** (I see my own changes), **monotonic reads** (a refresh never goes back in time), and **consistent prefix** (I never see a reply before the message it answers). Most products need these for the user's own data, and can accept eventual consistency for everything else."], "flow_title": "From strongest to weakest", "flow": [{ "t": "Linearizable", "d": "one copy, as far as anyone can tell" }, { "t": "Causal", "d": "effects never appear before their causes" }, { "t": "Session guarantees", "d": "read your writes, monotonic reads" }, { "t": "Eventual", "d": "copies agree once writes stop" }], "key": [{ "term": "Linearizable (strong)", "means": "Every read returns the most recent confirmed write, as if there were a single copy." }, { "term": "Eventual consistency", "means": "If no new writes arrive, all copies eventually return the same value. Until then, reads may be stale." }, { "term": "Read your writes", "means": "A user always sees their own earlier writes, even if other users might not yet." }, { "term": "Monotonic reads", "means": "Once a user has seen a value, later reads never return an older one." }, { "term": "Replication lag", "means": "How far behind the leader a follower is, in time or log position." }, { "term": "Log position", "means": "A point in the leader's write-ahead log (an LSN in PostgreSQL, a GTID in MySQL). Comparing positions tells you whether a copy has a given write." }], "numbers": ["Asynchronous replica lag is usually **milliseconds**, and can reach **seconds or minutes** when a replica is busy or a large transaction is replaying.", "Synchronous copying adds a round trip per write: about **1 to 2 ms** between zones, **50 to 150 ms** between regions.", "A quorum read with N = 3, R = 2 waits for the second-fastest of three copies."], "how_intro": "The three chapters on the left. Press Watch it to replay one.", "how": [{ "title": "Eventual consistency, seen by a user", "text": ["The leader confirms the write, copying to followers happens a little later, and a read that lands on a follower in between returns the old value.", "Nothing is lost and the copies converge. But a user who reloads to check their change concludes it failed."], "sim": "live" }, { "title": "Read your writes", "text": ["Remember the log position of the user's last write and send it with their reads. A copy that has not reached that position passes the read to the leader, or waits a moment.", "Simpler versions: read from the leader for a few seconds after a user writes, or always read a user's own profile from the leader."], "sim": "live" }, { "title": "Monotonic reads", "text": ["Two reads on copies with different lags can make time run backwards. Pin each user to one copy (hash the user ID), or track the last position each user has seen.", "Each session guarantee is separate: pinning gives monotonic reads, not read-your-writes."], "sim": "live" }], "choose": [{ "q": "Users edit their profile and often reload to check it. Reads go to replicas. What do you do?", "option": [{ "name": "Send all reads to the leader", "grade": "Weak", "text": "Correct, but the replicas no longer take reads and the leader becomes the bottleneck." }, { "name": "Read-your-writes: route a user's reads to the leader only until replicas pass their last write", "grade": "Strong", "text": "Users see their changes, and almost all reads still go to replicas.", "sim": "live" }, { "name": "Accept it: it is eventually consistent", "grade": "Weak", "text": "Users think saves fail and try again, or contact support.", "sim": "live" }] }, { "q": "A bank balance, shown after a transfer, must never be stale. A product's review count can be. How do you handle both?", "option": [{ "name": "Make everything strongly consistent", "grade": "Good", "text": "Safe, but every review count read pays the coordination cost for no benefit." }, { "name": "Choose per data: balances strongly consistent, review counts eventual", "grade": "Strong", "text": "Pay for strong consistency only where being wrong costs money or trust." }] }], "tradeoffs": [{ "choice": "Reads after writes", "pick": "read-your-writes for the user's own data", "over": "strong consistency everywhere", "why": "Users get the promise they notice; replicas keep serving almost all reads." }, { "choice": "Copying across regions", "pick": "asynchronous, with session guarantees", "over": "synchronous", "why": "A cross-region round trip on every write is too slow for most products; reserve it for data that must never be stale." }], "related": ["news-feed", "chat", "payments"], "interview": { "when": ["When you add read replicas, a cache or a second region: say what reads may now return.", 'When asked "is your design strongly or eventually consistent?": answer per piece of data.'], "say": [{ "weak": "It's eventually consistent.", "strong": "Feed and like counts are eventually consistent, read from replicas and caches. A user's own posts and settings are read-your-writes: we send the last write's LSN and fall back to the primary if a replica hasn't reached it." }, { "weak": "We use strong consistency.", "strong": "Balances are linearizable: reads and writes go to the leader, and in multi-region we accept the extra latency for that table only." }], "traps": ['Saying "eventually consistent" without saying what the user sees meanwhile.', "Assuming one session guarantee gives the others.", "Making everything strongly consistent and paying for it on every read."] }, "check": [{ "q": "What does read-your-writes promise?", "options": ["Everyone sees every write at once", "A user always sees their own earlier writes", "Writes never fail"], "answer": 1, "why": "It is a promise to the writer only. Other users may still see the old value for a moment." }, { "q": "Two reloads show a comment count of 12 and then 11. Which guarantee is missing?", "options": ["Read your writes", "Monotonic reads", "Durability"], "answer": 1, "why": "The second read came from a copy further behind than the first." }, { "q": "Why not make everything linearizable?", "options": ["It loses data", "Every read and write must coordinate, which adds latency and fails during network splits", "It is not possible with databases"], "answer": 1, "why": "Strong consistency has a real cost. Most systems pay it only for the data that needs it." }, { "q": "How can a service tell whether a follower already has a user's last write?", "options": ["Ask the user", "Compare the follower's applied log position with the position of that write", "Wait one second"], "answer": 1, "why": 'Log positions (an LSN, a GTID) order every change, so they answer "has this copy got it yet?" exactly.' }] }, "sim": [{ "id": "live", "title": "Consistency models, live", "live": "consistency-models", "intro": "A football score is kept in three places: a main copy far away and two copies near the fans. Each visit looks three times. What may the fans see? That depends on what you promise.", "outro": "Four promises, from nothing at all to always the newest. Now choose one yourself, with a copy that is far behind.", "step": [{ "from": "client", "to": "lb", "msg": "Near copies", "kind": "how it works", "t": "Quick, and nearly the newest", "say": "Goals are written to the main copy. It tells the two others a moment later. The fans read from the copies, because those are near.", "idea": "Reading near is quick.", "panel": "copies" }, { "from": "client", "to": "lb", "msg": "One is behind", "kind": "problem", "t": "It was 2 to 1, was it not?", "say": "Copy 2 falls three seconds behind. A fan looks and sees 2 : 1. They look again, land on the other copy, and see 1 : 1. For them, time runs backwards.", "idea": "Each answer was true once. Together they make no sense.", "set": { "lag": 3e3 }, "panel": "back" }, { "from": "client", "to": "lb", "msg": "My comment", "kind": "impact", "t": "Where is what I wrote?", "say": "One in ten also writes a comment. It goes to the main copy and is safe. But if the next look goes to the copy that is behind, the comment is not there. So people write it again.", "idea": "Safe is not the same as visible.", "panel": "own" }, { "from": "client", "to": "lb", "msg": "Own changes", "kind": "solution", "t": "You see what you wrote", "say": "Whoever has written something reads from the main copy for a while. Now everybody finds their own comment. This promise is called **read your writes**.", "idea": "A promise to one person, not to all.", "set": { "how": "own" }, "panel": "own" }, { "from": "client", "to": "lb", "msg": "Never backwards", "kind": "solution", "t": "Remember what was seen", "say": "Every phone remembers how new its last answer was and says so when it asks again. A copy that is further behind is left out. This promise is called **monotonic reads**.", "idea": "Old is fine. Older than before is not.", "set": { "how": "fwd" }, "panel": "back" }, { "from": "client", "to": "lb", "msg": "Always the newest", "kind": "trade-off", "t": "Everything from one place", "say": "The strongest promise: every look sees the last goal. So every look goes to the main copy, the long way. It is always right, and more than ten times slower. This is called **strong consistency**.", "idea": "Certainty lives in one place, and that is far away.", "set": { "how": "new" }, "panel": "ways" }, { "from": "client", "to": "lb", "msg": "The final", "kind": "impact", "t": "One place is not enough", "say": "Twice as many fans come. All of them ask the main copy, and it cannot answer them all. The two copies stand beside it with nothing to do.", "idea": "The strongest promise grows the worst.", "set": { "rps": 200 }, "panel": "load" }, { "from": "client", "to": "lb", "msg": "Where it matters", "kind": "solution", "t": "Newest, but not for everything", "say": "Who buys the last ticket needs the newest answer. Who looks at the score does not. One look in ten goes to the main copy, and the rest stay near.", "idea": "Promise as much as the question needs.", "set": { "how": "mix" }, "panel": "load" }, { "from": "client", "to": "lb", "msg": "The whole design", "kind": "complete design", "t": "Which promise for what?", "say": "Paying: always the newest. My own changes: I see them at once. Scores and comments: never backwards. The number of views: anything will do, it only has to be right some time. That last one is called **eventual consistency**.", "idea": "Choose for each question, not for the whole system.", "panel": "sum" }] }], "play": { "intro": "Profile reads spread over the followers; writes go to the leader. Push the traffic and see which copy fills first.", "rps": 3e3, "flow": [{ "name": "Read from Follower 1", "share": 0.45, "path": ["client", "lb", "api", "f1"] }, { "name": "Read from Follower 2", "share": 0.45, "path": ["client", "lb", "api", "f2"] }, { "name": "Update a profile", "share": 0.1, "path": ["client", "lb", "api", "leader"] }], "node": [{ "id": "api", "n": 2 }], "goal": [{ "text": "Push traffic until **Follower 1** goes past 100%.", "overload": "f1", "hold": 2, "win": "Followers carry the reads. Adding followers adds read capacity, not write capacity." }, { "text": "Serve **12,000** requests a second with p95 under **150 ms** and under **1%** errors.", "rps": 12e3, "p95": 150, "err": 1 }, { "text": "At **5,000** a second, **kill a server** and keep errors under **1%**.", "rps": 5e3, "killed": true, "err": 1, "win": "Spare capacity means one dead server does not hurt anyone." }] } } });

// src/js/14-consistency-models.js
{
  let run = function(c, n, seed, keep = true) {
    let L, C;
    const lag = [20, c.lag];
    return kPlay({
      n,
      rate: c.rps,
      seed,
      keep,
      look: 10,
      setup(s) {
        L = s.st("lead", WL);
        C = [s.st("c0", WC), s.st("c1", WC)];
      },
      *make(r, s) {
        const wrote = s.R() < WROTE;
        let seen = -1, own = -1;
        r.wrote = wrote ? 1 : 0;
        r.T = [];
        if (wrote) {
          yield ["go", "u", "lead", FAR, "up"];
          own = s.t;
          yield ["back", "u", "lead", FAR];
          yield PAUSE / 4;
        }
        for (let k = 0; k < LOOKS; k++) {
          if (k) yield PAUSE;
          const t0 = s.t, sees = (i2) => s.t + NEAR - lag[i2] * (0.9 + 0.2 * s.R());
          let i = s.R() < 0.5 ? 0 : 1;
          const need = c.how === "new" || c.how === "own" && wrote || c.how === "mix" && s.R() < SURE;
          if (!need && (c.how === "fwd" || c.how === "mix")) {
            const ok = (j) => Math.floor((s.t + NEAR - lag[j] * 1.1) / NEWS) >= seen && s.t + NEAR - lag[j] * 1.1 >= own;
            if (!ok(i)) i = 1 - i;
            if (!ok(i)) i = 2;
          }
          const main = need || i === 2, S = main ? L : C[i], id = S.id, d = main ? FAR : NEAR, till = main ? Infinity : sees(i);
          yield ["go", "u", id, d, "ask"];
          const v = Math.floor((main ? s.t : till) / NEWS), now = Math.floor(s.t / NEWS);
          yield ["in", S, READ, "u", "ask"];
          const old = v < now, back = v < seen, gone = wrote && !main && till < own;
          if (old) r.old = (r.old || 0) + 1;
          if (back) r.back = 1;
          if (gone) r.gone = 1;
          seen = Math.max(seen, v);
          yield ["back", "u", id, d, back || gone ? "fail" : old ? "wait" : "res"];
          r.T.push(s.t - t0);
        }
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", "Phones", 0, 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c);
    N.push(kPart("c0", "sql", "Copy 1", ...kAt(3.2, -2.2), { small: 1 }), kPart("c1", "sql", "Copy 2", ...kAt(3.6, 1.6), Object.assign({ small: 1, low: 1 }, c.lag > 100 ? { state: "warm", tag: tight ? "Behind" : kMs(c.lag) + " behind" } : {})), kPart("lead", "sql", tight ? "Main" : "Main copy", ...kAt(7, -0.9), M.lead > 0.02 ? Object.assign(kLoad(M.lead), tight && M.lead < 1 ? { tag: "" } : {}) : {}));
    E.push(["u", "c0"], ["u", "c1"], ["u", "lead"], ["lead", "c0", "dash"], ["lead", "c1", "dash"]);
    return { nodes: N, edges: E };
  };
  const LOOKS = 3, PAUSE = 400, NEAR = 5, FAR = 60, READ = 4, WL = 2, WC = 4, NEWS = 1500, WROTE = 0.1, SURE = 0.1;
  const base = { rps: 100, lag: 20, how: "any" };
  const share = (c) => c.how === "new" ? 1 : c.how === "mix" ? SURE : c.how === "own" ? WROTE : 0;
  const solve = kKeep((c) => {
    const load = c.rps * LOOKS, lead = (load * share(c) + c.rps * WROTE) * READ / 1e3 / WL, cap = c.rps / lead, X = { lead, copy: load * (1 - share(c)) * READ / 1e3 / WC / 2, cap };
    if (lead >= 1) return Object.assign(X, { stuck: true, old: 0, back: 0, gone: 0, bad: 0, out: cap, p50: Infinity });
    const q = run(c, 6e3, 7, false).filter((r) => !r.bg && r.t0 > 6e3), T = q.flatMap((r) => r.T).sort((a, b) => a - b), w = q.filter((r) => r.wrote), S = (a, f) => a.reduce((s, r) => s + (f(r) || 0), 0) / (a.length || 1);
    return Object.assign(kStats(q, c.rps), X, { avg: T.reduce((s, v) => s + v, 0) / T.length, p50: T[T.length >> 1], p99: T[Math.floor(T.length * 0.99)], old: S(q, (r) => r.old) / LOOKS, back: S(q, (r) => r.back), gone: S(w, (r) => r.gone) });
  });
  const like = (c, o) => solve(Object.assign({}, c, o)), WAYS = [["Anything", "any"], ["Own changes", "own"], ["Never backwards", "fwd"], ["Always newest", "new"]];
  const PANELS = {
    copies: (c) => ["Who knows what?", kRow("Main copy", "everything") + kRow("Copy 1", "20 ms ago") + kRow("Copy 2", kMs(c.lag) + " ago", c.lag > 100 ? "bad" : "") + kRow("To a copy", kMs(2 * NEAR)) + kRow("To the main copy", kMs(2 * FAR))],
    back: (c, M) => ["Three looks in a row", kRow("Copy 1 says", "2 : 1") + kRow("Copy 2 says", c.lag > 100 ? "1 : 1" : "2 : 1", c.lag > 100 ? "bad" : "good") + kRow("Then the phone", c.how === "any" || c.how === "own" ? "shows it" : "asks another", c.how === "any" || c.how === "own" ? c.lag > 100 ? "bad" : "" : "good") + kRow("Visits that go backwards", kPct(M.back), M.back > 0.01 ? "bad" : "good") + kRow("Looks that are old", kPct(M.old), M.old > 0.1 ? "bad" : "")],
    own: (c, M) => ["I wrote something", kRow("One visit in ten", "writes first") + kRow("They look again at", c.how === "any" ? "any copy" : c.how === "fwd" || c.how === "mix" ? "a copy that has it" : "the main copy") + kRow("Do not see it", kPct(M.gone), M.gone > 0.01 ? "bad" : "good") + kRow("Others go backwards", kPct(M.back), M.back > 0.01 ? "bad" : "good")],
    ways: (c) => ["The same visits, four promises", kBars(WAYS.map(([t, how]) => {
      const X = like(c, { how });
      return [t, X.stuck ? 400 : X.avg, X.stuck ? "overload" : kMs(X.avg), X.stuck ? "bad" : "", c.how === how];
    })) + kRow("Now: old answers", kPct(solve(c).old))],
    load: (c, M) => ["The main copy", kBars([["Anything", "any"], ["Newest, if needed", "mix"], ["Always newest", "new"]].map(([t, how]) => {
      const v = like(c, { how }).lead;
      return [t, v, kPct(v), v >= 1 ? "bad" : "", c.how === how];
    })) + kRow("Looks", kN(c.rps * LOOKS) + "/s") + kRow("It can answer", kN(1e3 * WL / READ) + "/s")],
    sum: (c, M) => ["The whole design", kRow("Paying, last seat", "newest") + kRow("My own changes", "I see them") + kRow("Scores, comments", "never backwards") + kRow("Number of views", "anything") + kRow("A look takes", kMs(M.avg), "good")]
  };
  SD_LIVE["consistency-models"] = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    legend: [["ask", "looks"], ["up", "writes"], ["fail", "older than before"]],
    slow: 7,
    cards: (c, M) => [{ k: "avg", t: "A look takes", v: M.stuck ? NaN : M.avg, fmt: (v) => isFinite(v) ? kMs(v) : "no limit", tone: M.stuck ? "bad" : M.avg > 100 ? "warm" : "good" }, { k: "old", t: "Old answers", v: M.old, fmt: kPct, tone: M.old > 0.1 ? "warm" : "good" }, { k: "back", t: "Go backwards", v: M.back, fmt: kPct, tone: M.back > 0.01 ? "bad" : "good" }, { k: "gone", t: "Own change missing", v: M.gone, fmt: kPct, tone: M.gone > 0.01 ? "bad" : "good" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Visits", (v) => kN(v) + "/s"], ["lag", "Copy 2 is behind", kMs], ["how", "The promise", (v) => ({ any: "none", own: "you see your own changes", fwd: "never backwards", new: "always the newest", mix: "newest where it matters" })[v]]], [["A look takes", (M) => M.stuck ? Infinity : M.avg, (v) => isFinite(v) ? kMs(v) : "no limit", true], ["Go backwards", (M) => M.stuck ? null : M.back, kPct, true], ["Own change missing", (M) => M.stuck ? null : M.gone, kPct, true], ["Old answers", (M) => M.stuck ? null : M.old, kPct, true], ["Main copy busy", (M) => M.lead, kPct, true]]),
    operate: {
      start: { lag: 3e3 },
      rps: [20, 400],
      rate: "Visits",
      panels: [["ways", "Compare"], ["back", "Backwards"], ["load", "Main copy"]],
      segs: [{ k: "lag", t: "Copy 2 is behind", o: [[20, "20 ms"], [3e3, "3 s"]] }, { k: "how", t: "The promise", o: [["any", "None"], ["own", "Own changes"], ["fwd", "Never backwards"], ["new", "Always newest"], ["mix", "Newest if needed"]] }],
      why(c, M) {
        if (M.stuck) return `All ${kN(c.rps * LOOKS)} looks a second go to the main copy. It can answer ${kN(1e3 * WL / READ)}. The two copies beside it **have nothing to do**.`;
        if (c.how === "any") return c.lag > 100 ? `Every look goes to any copy. **${kPct(M.back)}** of the visits see the score go backwards, and ${kPct(M.gone)} of those who wrote do not find it.` : "Both copies are nearly up to date, so hardly anybody notices that nothing is promised.";
        if (c.how === "own") return `Who wrote something sees it. All others still get any copy, and **${kPct(M.back)}** of visits go backwards.`;
        if (c.how === "fwd") return `The phone says what it has seen, and a copy that is further behind is left out. **${kPct(M.old)}** of answers are still old, but never older than the last one.`;
        if (c.how === "new") return `Every answer is the newest. Each look goes the long way and takes **${kMs(M.avg)}**.`;
        return `One look in ten really needs the newest and goes to the main copy. The others stay near: **${kMs(M.avg)}** on average.`;
      },
      goals: [
        { text: "Copy 2 is behind. Let nobody go **backwards**.", test: (c, M) => c.lag > 100 && !M.stuck && M.back < 1e-3, win: "A promise about one phone is enough for that." },
        { text: "The same, and a look takes **under 15 ms**.", test: (c, M) => c.lag > 100 && M.back < 1e-3 && M.gone < 1e-3 && M.avg < 15, win: "Old answers are fine when they never contradict each other." },
        { text: "Overload the main copy with **always newest**.", test: (c, M) => c.how === "new" && !!M.stuck, win: "The strongest promise is the most expensive one." }
      ]
    }
  };
}
