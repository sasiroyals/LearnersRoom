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
  kP99,
  kPart,
  kPlay,
  kRand,
  kRow,
  kStats
} from "./c.3Y4KLDJP.js";
import {
  SD_CONCEPTS
} from "./c.FO75J3R7.js";
import "./c.IAK4DNZ4.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.heavy.48.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "raft": { "learn": { "idea": ["Many systems need one answer that every server agrees on: which database is the primary, which scheduler instance is active, what the configuration is, which broker leads a partition. If two servers both believe they decide, you get **split brain**: two primaries accepting different writes.", "**Consensus** protocols such as Raft and Paxos solve this with majorities. A group of n servers (usually 3 or 5) elects a leader with votes from a majority, and the leader commits an entry once a majority has stored it. Any two majorities share at least one server, so no two leaders can both commit, and every new leader already has every committed entry.", "Consensus costs a round trip to a majority on every write and stops accepting writes when a majority cannot talk. So systems use it for small, critical metadata (etcd for Kubernetes, ZooKeeper or KRaft for Kafka, the control plane of CockroachDB), not for their bulk data path."], "flow_title": "Raft in four rules", "flow": [{ "t": "Terms", "d": "a counter that only goes up; newer always wins" }, { "t": "Elections", "d": "random timeouts, one vote per term, majority wins" }, { "t": "Log copying", "d": "the leader appends; a majority stored = committed" }, { "t": "Safety", "d": "only up-to-date servers can be elected" }], "key": [{ "term": "Consensus", "means": "A group of servers agreeing on a value or a sequence of values, despite crashes and message delays." }, { "term": "Majority (quorum)", "means": "More than half the servers: 2 of 3, 3 of 5. Any two majorities overlap." }, { "term": "Term", "means": "Raft's election counter. Each term has at most one leader; a server that sees a higher term steps down." }, { "term": "Election timeout", "means": "How long a follower waits without hearing from a leader before standing for election, randomised (often 150 to 300 ms) to avoid ties." }, { "term": "Committed entry", "means": "A log entry stored on a majority. It will survive any future leader change." }, { "term": "Split brain", "means": "Two servers acting as leader at once and accepting conflicting writes. Majorities prevent it." }], "numbers": ["3 servers survive **1** failure; 5 survive **2**; 7 survive **3**. 4 survive only **1**, like 3.", "A commit costs one round trip to the slowest member of the fastest majority: about **1 ms** within a region, **tens of ms** across regions.", "Elections usually finish within a few hundred milliseconds (Raft's paper suggests 150 to 300 ms timeouts).", "etcd recommends keeping its database small (a default quota of **2 GB**, configurable up to 8 GB): consensus stores are for metadata."], "how_intro": "The three chapters on the left. Press Watch it to replay one.", "how": [{ "title": "Committing by majority", "text": ["The leader appends an entry, sends it to all followers, and calls it committed once a majority (itself included) has it on disk.", "The slowest servers do not hold anyone up; they catch up later."], "sim": "live" }, { "title": "Elections", "text": ["A follower that stops hearing heartbeats waits a random timeout, increments the term, votes for itself and asks for votes. It wins with a majority.", "Servers refuse candidates whose logs are behind theirs, so the winner has every committed entry."], "sim": "live" }, { "title": "No split brain", "text": ["After a partition, an old leader on the minority side cannot get a majority to store anything, so it commits nothing, while the majority side elects a new leader and continues.", "When the network heals, the old leader sees the higher term and steps down."], "sim": "live" }], "choose": [{ "q": "How many servers should a consensus cluster have?", "option": [{ "name": "2, for redundancy", "grade": "Weak", "text": "A majority of 2 is 2, so losing either one stops all writes. Worse than one server." }, { "name": "3 or 5, spread over zones", "grade": "Strong", "text": "3 survives one failure, 5 survives two, and each zone failure takes at most one or two servers.", "sim": "live" }, { "name": "As many as possible", "grade": "Weak", "text": "Every write must reach a majority, so more servers mean slower writes and more traffic, for little extra safety beyond 5 or 7." }] }, { "q": "Two app instances must never both run the nightly billing job. How do you pick one?", "option": [{ "name": "Each checks a flag in a cache", "grade": "Weak", "text": "Two can read the flag before either sets it, and a cache failover can lose it." }, { "name": "A lease (leader election) in etcd, ZooKeeper or Consul, with a fencing token on writes", "grade": "Strong", "text": "The consensus store guarantees one holder at a time; the fencing token stops a paused old holder from doing damage." }] }], "tradeoffs": [{ "choice": "Where to use consensus", "pick": "small, critical metadata (leaders, locks, config)", "over": "every write of the application", "why": "Each write costs a round trip to a majority and stops without one; keep the bulk data path out of it." }, { "choice": "Cluster size", "pick": "3 or 5 across zones", "over": "even numbers or very large clusters", "why": "Odd sizes give the most failure tolerance per server; larger clusters slow every write." }], "related": ["job-scheduler", "distributed-cache", "feature-flags"], "interview": { "when": ["When your design has a single leader of anything (database primary, scheduler, partition owner): say how it is elected and how split brain is prevented.", "When asked how a system survives a network partition."], "say": [{ "weak": "We use a leader to avoid conflicts.", "strong": "The scheduler's leader holds a lease in etcd, which runs Raft on three nodes across zones; if it dies, another instance takes the lease within seconds, and jobs carry the lease's fencing token so a paused old leader cannot double-run them." }, { "weak": "If the network splits, both sides keep working.", "strong": "On a split, only the side with a majority of the etcd members can elect a leader or commit; the minority side refuses writes. We trade availability on the minority side for never having two leaders." }], "traps": ["Running consensus on two servers, or on four.", "Putting high-volume application data through a consensus log.", "Forgetting that a deposed leader may not know it yet: use terms or fencing tokens."] }, "check": [{ "q": "A 5-server Raft cluster loses 2 servers. Can it still commit writes?", "options": ["No", "Yes: 3 of 5 is still a majority", "Only reads"], "answer": 1, "why": "Five servers tolerate two failures." }, { "q": "Why are odd cluster sizes preferred?", "options": ["Odd numbers are faster", "Adding a server to an odd size does not increase the failures tolerated", "Raft only supports odd sizes"], "answer": 1, "why": "4 needs 3 for a majority, so it survives 1 failure, the same as 3." }, { "q": "A leader is cut off with one other server out of five. What happens to writes it receives?", "options": ["They are committed", "They are not committed, because it cannot reach a majority", "They are sent to the other side"], "answer": 1, "why": "Without a majority nothing commits; the other side elects a new leader." }, { "q": "What are election timeouts randomised for?", "options": ["Security", "So one follower usually stands first and elections rarely tie", "To save power"], "answer": 1, "why": "If all timed out together, they would split the votes again and again." }] }, "sim": [{ "id": "live", "title": "Consensus and leader election, live", "live": "raft", "intro": "Five servers keep one list that must never be wrong: who is the main database, which version is live. Any of them may die at any moment. How do they still agree?", "outro": "More than half: that one rule saved every entry, chose a leader and stopped the second one. Now kill servers yourself.", "step": [{ "from": "client", "to": "s1", "msg": "More than half", "kind": "how it works", "t": "Three of five are enough", "say": "One server is the **leader**. It takes every change and sends it to the four others. As soon as two have written it down, three of five have it, and it counts.", "idea": "More than half is enough.", "panel": "half" }, { "from": "client", "to": "s1", "msg": "Two are dead", "kind": "insight", "t": "Nobody notices", "say": "Two followers die. The leader still finds two others, so everything goes on as before. It never waited for the slowest ones anyway.", "idea": "Do not wait for everybody. Wait for enough.", "set": { "down": 2 }, "panel": "half" }, { "from": "client", "to": "s1", "msg": "The leader dies", "kind": "problem", "t": "Nobody may write", "say": "Now it is the leader. Four servers are fine, and each has the list. But only a leader may add to it, so nothing can be saved.", "idea": "Who leads must be decided again.", "set": { "down": 0, "dead": 1 }, "panel": "half" }, { "from": "client", "to": "s1", "msg": "A vote", "kind": "solution", "t": "Who has heard nothing for a while asks", "say": "The leader said “I am still here” ten times a second. After 300 ms of silence a follower asks the others: may I lead? Who gets more than half of all votes is the new leader.", "idea": "Silence starts the vote.", "set": { "vote": 1 }, "panel": "vote" }, { "from": "client", "to": "s1", "msg": "All at once", "kind": "problem", "t": "Everybody votes for themselves", "say": "All wait for 300 ms, so all ask at nearly the same moment, and each has already voted for itself. Nobody gets three votes. They wait again, equally long, and the same thing happens again.", "idea": "Being fair to all helps nobody.", "panel": "vote" }, { "from": "client", "to": "s1", "msg": "Different patience", "kind": "solution", "t": "One is first", "say": "Now each server waits for a random time between 300 and 600 ms. One of them is nearly always first, asks before the others wake up, and gets their votes.", "idea": "A little chance ends a tie.", "set": { "rand": 1 }, "panel": "vote" }, { "from": "client", "to": "s1", "msg": "Cut in two", "kind": "problem", "t": "Two leaders?", "say": "The network splits. Servers 1 and 2 are cut off, and server 1 does not know that the others have chosen a new leader. Both take changes. But the old one reaches only two servers, so it can save nothing.", "idea": "There can be two leaders. There cannot be two halves that are both bigger.", "set": { "dead": 0, "cut": 1 }, "panel": "cut" }, { "from": "client", "to": "s1", "msg": "Three are dead", "kind": "trade-off", "t": "Better nothing than something wrong", "say": "Now three of five are dead. The two others could easily go on, but perhaps the three are only cut off and go on too. So they stop, and nothing can be saved.", "idea": "It stops rather than guess.", "set": { "cut": 0, "down": 3 }, "panel": "half" }, { "from": "client", "to": "s1", "msg": "How many?", "kind": "trade-off", "t": "Three, five or seven", "say": "More servers survive more deaths, but each entry waits for more of them. Four are no better than three, because half of four is not more than half. Most people take three or five.", "idea": "An odd number, and not too many.", "set": { "down": 0 }, "panel": "size" }, { "from": "client", "to": "s1", "msg": "The whole design", "kind": "complete design", "t": "What to remember", "say": "An entry counts when more than half have it. If the leader is silent, the others vote after a random wait. A leader without a majority can do no harm. This way of agreeing is called **Raft**.", "idea": "Any two majorities share at least one server, and that one remembers.", "panel": "sum" }] }], "play": { "intro": "Writes go to the leader and are copied to the followers. There is exactly one leader, so it cannot be scaled out: push the traffic and see it fill.", "rps": 2e3, "flow": [{ "name": "Write to the log", "share": 1, "path": ["client", "s1", "s2"] }], "node": [{ "id": "s1", "cap": 1e4, "max": 1 }, { "id": "s2", "cap": 2e4, "max": 1 }], "goal": [{ "text": "Push traffic until the **leader** (Server 1) goes past 100%.", "overload": "s1", "hold": 2, "win": "Every write goes through one leader. Consensus systems are for small, important data, not bulk traffic." }, { "text": "Serve **8,000** writes a second with p95 under **100 ms** and under **1%** errors.", "rps": 8e3, "p95": 100, "err": 1 }] } } });

// src/js/14-raft.js
{
  let elect = function(c, R) {
    const ids = Array.from({ length: c.n }, (_, i) => i).filter((i) => i < c.n - c.down && !(c.dead && !i) && !(c.cut && i < 2));
    let t = 0, rounds = 0, first = null;
    if (ids.length < need(c)) return { ms: Infinity, rounds: 0, win: -1, votes: 0, wait: ids.map((i) => [i, LEAST]) };
    for (; ; ) {
      rounds++;
      const T = ids.map((i) => [i, LEAST + (c.rand ? R() * LEAST : R() * 8)]).sort((a, b) => a[1] - b[1]);
      if (!first) first = T;
      const asks = T.filter((x) => x[1] < T[0][1] + HOP), votes = 1 + ids.length - asks.length;
      t += T[0][1];
      if (votes >= need(c)) return { ms: t + 2 * HOP, rounds, win: T[0][0], votes, wait: T, first };
      if (rounds > 40) return { ms: t, rounds, win: -1, votes, wait: T, first };
    }
  }, run = function(c, n, seed, keep = true) {
    const L = lead(c), far = (a, b) => Math.abs(WAYS[a] - WAYS[b]) || 2, on = Array.from({ length: c.n - c.down }, (_, i) => i).filter((i) => !(c.dead && !i)), with_ = (l) => on.filter((i) => i !== l && !(c.cut && i < 2 !== l < 2));
    let lines = {};
    return kPlay({
      n,
      rate: c.rps,
      seed,
      keep,
      look: 12,
      setup(s) {
        on.forEach((i) => {
          lines[i] = s.st("s" + i, 4);
        });
        if (keep && (L >= 0 || L === -2 || c.cut)) {
          for (const l of /* @__PURE__ */ new Set([L === -2 ? 0 : L, c.cut ? 0 : L])) if (l >= 0) for (let t = 0; t < n * 1e3 / c.rps; t += BEAT) s.at(t, () => with_(l).forEach((i) => s.side(function* () {
            yield l < i ? ["go", "s" + l, "s" + i, far(l, i), "ask", 40] : ["back", "s" + i, "s" + l, far(l, i), "ask", 40];
          })));
        }
      },
      *make(r, s) {
        const old = c.cut && s.R() < 0.4, l = old ? 0 : L === -2 ? 0 : L;
        yield ["go", "u", "s" + Math.max(0, l), RTT / 2, l < 0 ? "fail" : "req"];
        if (l < 0) {
          r.bad = 1;
          yield ["back", "u", "s0", RTT / 2, "fail"];
          return;
        }
        const F = with_(l), G = need(c) - 1;
        yield ["in", lines[l], SAVE, "u"];
        const t0 = s.t, D = F.map((i) => ({ i, d: far(l, i) * (0.8 + 0.4 * s.R()) }));
        D.forEach(({ i, d }) => s.side(function* () {
          yield l < i ? ["go", "s" + l, "s" + i, d, "up"] : ["back", "s" + i, "s" + l, d, "up"];
          yield ["in", lines[i], SAVE, "s" + l, "up"];
          yield l < i ? ["back", "s" + l, "s" + i, d, "res"] : ["go", "s" + i, "s" + l, d, "res"];
        }));
        if (F.length < G) {
          r.bad = 1;
          yield 100;
          yield ["back", "u", "s" + l, RTT / 2, "fail"];
          return;
        }
        const T = D.map((x) => 2 * x.d + SAVE).sort((a, b) => a - b);
        yield T[G - 1];
        yield ["back", "u", "s" + l, RTT / 2];
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", tight ? "Shops" : "Services", 0, 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c), L = M.L, seen = /* @__PURE__ */ new Set();
    const P = c.n === 3 ? [[3.2, -0.6], [6, -2.6], [6, 1.6]] : c.n === 5 ? [[2.9, -0.7], [5.3, -3.4], [5.3, 2.3], [8.2, -2.3], [8.2, 1.2]] : [[2.9, -0.7], [4.4, -4.3], [4.4, 3.2], [7.4, -4.6], [7.4, 3.6], [9.6, -2], [9.6, 1.4]];
    P.forEach(([x, y], i) => {
      const dead = i >= c.n - c.down || c.dead && !i, me = i === L || L === -2 && !i, old = c.cut && !i && L !== 0;
      N.push(kPart("s" + i, "sql", (tight ? "S" : "Server ") + (i + 1), ...kAt(x, y), Object.assign({ small: 1, low: y > -1 ? 1 : 0 }, dead ? { state: "dead", tag: tight ? "" : "Dead" } : old ? { state: "over", tag: tight ? "Old" : "Old leader" } : me ? { state: L === -2 ? "over" : "ok", tag: "Leader" } : {})));
    });
    const link = (a, b, k) => {
      const [x, y] = a < b ? [a, b] : [b, a], id = x + "-" + y;
      if (!seen.has(id)) {
        seen.add(id);
        E.push(k ? ["s" + x, "s" + y, k] : ["s" + x, "s" + y]);
      }
    };
    const to = L >= 0 ? L : 0;
    E.push(["u", "s" + to]);
    if (c.cut && to) E.push(["u", "s0"]);
    for (const l of /* @__PURE__ */ new Set([to, c.cut ? 0 : to])) for (let i = 0; i < c.n; i++) if (i !== l && !(c.cut && i < 2 !== l < 2)) link(l, i, i >= c.n - c.down || c.dead && !i || c.dead && !l ? "dash" : "");
    return { nodes: N, edges: E };
  };
  const RTT = 20, SAVE = 1, BEAT = 100, LEAST = 300, HOP = 5, WAYS = [0, 2, 3, 6, 10, 12, 14];
  const base = { rps: 100, n: 5, down: 0, dead: 0, vote: 0, rand: 0, cut: 0 };
  const need = (c) => Math.floor(c.n / 2) + 1, alive = (c) => c.n - c.down - (c.dead ? 1 : 0), side = (c) => c.cut ? alive(c) - (c.dead ? 1 : 2) : alive(c);
  const lead = (c) => c.dead || c.cut ? c.vote ? elect(c, kRand(11)).win : -1 : side(c) >= need(c) ? 0 : -2;
  const stats = kKeep((c) => {
    const R = kRand(11), A = Array.from({ length: 1500 }, () => elect(c, R));
    return { gone: A.reduce((s, e) => s + e.ms, 0) / A.length, rounds: A.reduce((s, e) => s + e.rounds, 0) / A.length, split: A.filter((e) => e.rounds > 1).length / A.length };
  });
  const solve = kKeep((c) => {
    const q = run(c, 4e3, 7, false), L = lead(c), E = stats({ n: c.n, down: c.down, dead: 1, cut: 0, rand: c.rand, vote: 1, rps: 0 }), spare = Math.max(0, side(c) - need(c));
    return Object.assign(kStats(q, c.rps), { L, need: need(c), alive: alive(c), spare: L < 0 ? 0 : spare, gone: L === -1 && !c.vote ? Infinity : E.gone, rounds: E.rounds, split: E.split, one: elect(Object.assign({}, c), kRand(11)) });
  });
  const like = (c, o) => solve(Object.assign({}, c, o));
  const PANELS = {
    half: (c, M) => ["When does it count?", kRow("Servers", c.n) + kRow("More than half", M.need) + kRow("Alive", M.alive, M.alive < M.need ? "bad" : "good") + kRow("It waits for", `the fastest ${M.need - 1}`) + kRow("Saved after", isFinite(M.p50) ? kMs(M.p50) : "never", isFinite(M.p50) ? "" : "bad")],
    vote: (c, M) => {
      const e = M.one, W = (e.first || e.wait).slice().sort((a, b) => a[0] - b[0]);
      return ["Who loses patience first?", kBars(W.map(([i, t]) => ["Server " + (i + 1), t, kMs(t), i === e.win && e.rounds === 1 ? "good" : "", i === e.win && e.rounds === 1])) + kRow("First vote", e.rounds > 1 ? "nobody has enough" : `${e.votes} of ${c.n} votes`, e.rounds > 1 ? "bad" : "good") + kRow("Rounds, on average", M.rounds.toFixed(1)) + kRow("Without a leader", kMs(M.gone), M.gone > 1e3 ? "bad" : "good")];
    },
    cut: (c, M) => ["Two leaders?", kRow("Old one can reach", "2 servers") + kRow("It may save", "nothing", "good") + kRow("New one can reach", `${side(c)} servers`) + kRow("It may save", M.L > 0 ? "everything" : "nothing", M.L > 0 ? "good" : "bad") + kRow("More than half", `there is only one`)],
    size: (c) => ["How many servers?", kBars([3, 5, 7].map((n) => {
      const X = like({ rps: c.rps, dead: 0, vote: 0, rand: 1, cut: 0, down: 0 }, { n });
      return [`${n} servers`, X.spare, X.spare + " may die", "good", n === c.n];
    })) + [3, 5, 7].map((n) => kRow(`Saved after, with ${n}`, kMs(like({ rps: c.rps, dead: 0, vote: 0, rand: 1, cut: 0, down: 0 }, { n }).p50))).join("") + kRow("4 servers", "only 1, like 3")],
    sum: (c, M) => ["The whole design", kRow("It counts", `when ${M.need} of ${c.n} have it`) + kRow("Saved after", kMs(M.p50), "good") + kRow("Leader dies", `new one in ${kMs(M.gone)}`, "good") + kRow("Two leaders", "one can save nothing") + kRow("May die", Math.floor((c.n - 1) / 2) + " servers")]
  };
  SD_LIVE.raft = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    legend: [["up", "copy of an entry"], ["ask", "“I am still here”"], ["fail", "not saved"]],
    slow: 8,
    cards: (c, M) => [{ k: "p50", t: "Saved after", v: M.p50, fmt: kMs, tone: "" }, Object.assign(kFailCard(M.bad), { t: "Cannot save" }), { k: "gone", t: "Leader dies: new one in", v: M.gone, fmt: (v) => isFinite(v) ? kMs(v) : "never", tone: !isFinite(M.gone) ? "bad" : M.gone > 1e3 ? "warm" : "good" }, { k: "spare", t: "More may die", v: M.spare, fmt: (v) => String(Math.round(v)), tone: M.spare ? "good" : "bad" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Changes", (v) => kN(v) + "/s"], ["n", "Servers"], ["down", "Dead followers"], ["dead", "The leader", (v) => v ? "is dead" : "works"], ["vote", "The others", (v) => v ? "vote" : "wait for it"], ["rand", "They wait", (v) => v ? "differently long" : "equally long"], ["cut", "Servers 1 and 2", (v) => v ? "are cut off" : "are connected"]], [kFail, ["Leader dies: new one in", (M) => M.gone, (v) => isFinite(v) ? kMs(v) : "never", true], ["More may die", (M) => M.spare, (v) => v], kP99]),
    operate: {
      start: { vote: 1 },
      rps: [20, 400],
      rate: "Changes",
      panels: [["half", "More than half"], ["vote", "The vote"], ["size", "How many"]],
      segs: [{ k: "n", t: "Servers", o: [[3, "3"], [5, "5"], [7, "7"]] }, { k: "down", t: "Dead followers", o: [[0, "0"], [1, "1"], [2, "2"], [3, "3"]] }, { k: "dead", t: "The leader", o: [[0, "Works"], [1, "Is dead"]] }, { k: "rand", t: "Followers wait", o: [[0, "Equally long"], [1, "Differently long"]] }, { k: "cut", t: "Servers 1 and 2", o: [[0, "Connected"], [1, "Cut off"]] }],
      fix(c) {
        c.vote = 1;
        if (c.n === 3) {
          c.cut = 0;
          c.down = Math.min(c.down, 2);
        }
        if (c.cut) c.dead = 0;
        return c;
      },
      why(c, M) {
        if (M.L < 0) return `Only ${side(c)} of ${c.n} servers can talk to each other, and it takes ${M.need}. **Nothing is saved**, and nothing wrong is saved either. That is on purpose.`;
        if (c.cut) return `Server 1 still thinks it leads, but it reaches only two servers and can save nothing. The other side has ${side(c)} and elected **server ${M.L + 1}**.`;
        if (c.dead) return `Server ${M.L + 1} got the votes. ${c.rand ? `Because all wait differently long, one is nearly always first: a new leader after **${kMs(M.gone)}**.` : `All lose patience at the same moment and vote for themselves. It takes **${M.rounds.toFixed(1)}** votes on average, ${kMs(M.gone)}.`}`;
        return `An entry counts once ${M.need} of ${c.n} have it. The leader waits for the ${M.need - 1} fastest, so slow and dead ones **do not hold it up**. ${M.spare} more may die.`;
      },
      goals: [
        { text: "Let the leader die, and have a new one in **under half a second**.", test: (c, M) => c.dead === 1 && M.L > 0 && M.gone < 500, win: "Different patience, and one is always first." },
        { text: "Lose **three** servers and still save.", test: (c, M) => c.down + (c.dead ? 1 : 0) >= 3 && M.bad < 1e-3, win: "Four of seven are still more than half." },
        { text: "Cut servers 1 and 2 off. Only **one** side may save.", test: (c, M) => c.cut === 1 && M.L > 1 && M.bad > 0.01, win: "Two leaders, and only one has more than half." }
      ]
    }
  };
}
