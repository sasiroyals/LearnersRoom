import "./c.ZXCOIMIP.js";
import {
  SD_LIVE,
  kBars,
  kBusyCard,
  kDiff,
  kDots,
  kFail,
  kFailCard,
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
} from "./c.ZRJI6443.js";
import {
  SD_CONCEPTS
} from "./c.FO75J3R7.js";
import "./c.MDPNK7B2.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.heavy.52.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "replication": { "learn": { "idea": ["**Replication** keeps the same data on several machines. In the usual **leader-follower** setup, one leader accepts all writes and records them in a log; followers (**replicas**) replay that log in the same order, so they end up with the same data.", "That gives you two things. **Read scaling**: most apps read far more than they write, and every replica adds read capacity. **Availability**: if the leader dies, a replica is promoted (**failover**) and the data survives.", "The cost is **replication lag**. With **asynchronous** replication the leader confirms a write before replicas have it, so a read from a replica can be a little stale, and a crash can lose the last few writes. **Synchronous** replication waits for a replica: safer, but every write is slower. Replication does nothing for write capacity: every write still lands on the one leader."], "flow_title": "The life of one write", "flow": [{ "t": "Leader", "d": "accepts the write, appends it to its log" }, { "t": "Confirm", "d": "async: right away; sync: after a replica has it" }, { "t": "Stream", "d": "log entries flow to each follower" }, { "t": "Apply", "d": "followers replay them in order" }, { "t": "Read", "d": "replicas serve the new data" }], "key": [{ "term": "Leader (primary)", "means": "The copy that accepts writes." }, { "term": "Follower (replica)", "means": "A copy that applies the leader's changes and serves reads." }, { "term": "Replication lag", "means": "How far a replica is behind the leader, from milliseconds to seconds." }, { "term": "Asynchronous replication", "means": "The leader confirms before replicas have the change. Fast, can lose the last writes." }, { "term": "Synchronous replication", "means": "The leader waits for at least one replica before confirming. Safer, slower." }, { "term": "Failover", "means": "Promoting a replica to leader when the leader fails." }, { "term": "Read-your-writes", "means": "A guarantee that a user always sees their own recent changes." }], "numbers": ["Replication lag is usually **under 100 ms**, but can grow to **seconds** when a replica is busy.", "Automatic failover typically takes **30 seconds to 2 minutes** on managed databases (detect, promote, repoint clients); writes fail during that gap.", "Many setups run **1 leader + 2 replicas** across three availability zones."], "how_intro": "The three chapters, plus the other ways to replicate.", "how": [{ "title": "Leader for writes, replicas for reads", "text": ["All writes go through one leader, so there is one order of events. Replicas copy that order and serve reads. Read capacity grows with each replica."], "sim": "live" }, { "title": "Lag and stale reads", "text": ["Replicas trail the leader. For most reads a second of delay is fine. For a user's own fresh changes it is not, so route their reads to the leader for a short while, or wait until the replica has caught up."], "sim": "live" }, { "title": "Failover", "text": ["When the leader dies, promote the most up-to-date replica and point writes at it. Expect tens of seconds of failed writes, and plan for the last unreplicated writes if replication is asynchronous."], "sim": "live" }, { "title": "Other setups", "text": ["**Multi-leader**: a leader in each region takes local writes, and conflicts must be merged. **Leaderless** (Cassandra, DynamoDB): writes and reads go to several copies and the client needs a majority (quorum) to agree."] }], "choose": [{ "q": "A news site's database is at 90% CPU, almost all from reads of articles. Writes are rare. What do you add?", "option": [{ "name": "Read replicas, with reads spread across them", "grade": "Strong", "text": "Reads are the load; each replica takes a share. A cache in front helps too.", "sim": "live" }, { "name": "Shard the database", "grade": "Weak", "text": "Sharding is for when writes or data size outgrow one machine. Here a few replicas fix it far more simply." }, { "name": "A second leader", "grade": "Weak", "text": "Two leaders bring write conflicts and do not help a read problem more than replicas would." }] }, { "q": "Users complain that after editing their profile, the page still shows the old name for a second. Reads go to replicas. Fix?", "option": [{ "name": "Make every read go to the leader", "grade": "Weak", "text": "Fixes it, but throws away the read scaling you added replicas for." }, { "name": "Read the user's own profile from the leader for a short time after they change it", "grade": "Strong", "text": "Read-your-writes: the writer sees the change instantly; everyone else can read a replica.", "sim": "live" }, { "name": "Switch to synchronous replication to every replica", "grade": "Good", "text": "Removes the lag, but every write now waits for the slowest replica, and one slow replica stalls all writes." }] }], "tradeoffs": [{ "choice": "Asynchronous vs synchronous", "pick": "async, or sync to one replica", "over": "sync to all", "why": "Fast writes; sync to one replica (semi-sync) gives no data loss on failover without waiting for every copy." }, { "choice": "Reading from replicas", "pick": "replicas for most reads", "over": "leader for everything", "why": "Spreads the load; accept a little staleness, except for a user's own fresh writes." }], "related": ["news-feed", "url-shortener", "payments"], "interview": { "intro": "Say how the database survives a machine failure and how reads scale. Mention lag and how you handle it.", "when": ["When the design is read-heavy.", "When asked `what happens if the database dies?`", "When a user must see their own update immediately."], "say": [{ "weak": "We'll replicate the database.", "strong": "One Postgres leader and two replicas in other zones; reads go to replicas, writes and a user's own recent reads go to the leader; failover promotes a replica in about 30 seconds." }, { "weak": "Replicas will handle the extra writes.", "strong": "Replicas only scale reads. At 8,000 writes a second the leader is the limit, so I'd shard by user ID." }], "traps": ["Thinking replicas add write capacity.", "Ignoring replication lag and stale reads.", "Forgetting that async replication can lose the last writes on failover."] }, "check": [{ "q": "In leader-follower replication, where do writes go?", "options": ["Any replica", "Only the leader", "All copies at once from the client"], "answer": 1, "why": "One leader gives one order of changes." }, { "q": "What does adding a read replica increase?", "options": ["Write capacity", "Read capacity and availability", "Disk speed"], "answer": 1, "why": "Replicas serve reads and can take over if the leader dies." }, { "q": "A user saves a change and doesn't see it on reload. Most likely cause?", "options": ["Replication lag: the read went to a replica that is behind", "The write failed", "The CDN"], "answer": 0, "why": "Stale reads from a lagging replica are the classic symptom." }, { "q": "What is failover?", "options": ["Adding a replica", "Promoting a replica when the leader fails", "Deleting old data"], "answer": 1, "why": "A follower becomes the new leader." }, { "q": "What does asynchronous replication risk?", "options": ["Slower writes", "Losing the last few writes if the leader dies", "Replicas refusing reads"], "answer": 1, "why": "The leader confirmed them before any replica had them." }] }, "sim": [{ "id": "live", "title": "Replication, live", "live": "replication", "intro": "A forum has one database. Nine requests in ten read, one writes a comment. You will add copies of the database, find a comment that seems to be lost, and then lose the most important machine of all.", "outro": "Followers shared the reading, one fell behind, the leader died, and a write learned to wait for a second copy. Now run the forum yourself.", "step": [{ "from": "client", "to": "app", "msg": "One database", "kind": "how it works", "t": "Everything in one place", "say": "All reads and all writes go to one database. Each keeps it busy for 10 ms. It is more than half full, and there is no second one.", "idea": "Simple, and always right.", "panel": "copy" }, { "from": "client", "to": "app", "msg": "More readers", "kind": "problem", "t": "One is not enough", "say": "Now 1,100 requests a second. The database can answer 800. A bigger machine would help for a while. But nearly all of these requests only want to read.", "idea": "Look at what the requests do: most of them read.", "set": { "rps": 1100 }, "panel": "copy" }, { "from": "client", "to": "app", "msg": "Two followers", "kind": "solution", "t": "Copies that help with reading", "say": "Two more databases hold the same data. The first is now the **leader**: only it takes writes, and it sends each one to the **followers**. Reading is shared by all three.", "idea": "One writes, all can read.", "set": { "n": 2 }, "panel": "copy" }, { "from": "client", "to": "app", "msg": "Behind", "kind": "problem", "t": "Where is my comment?", "say": "The followers are busy and now two seconds behind. Somebody writes a comment, looks at the page again, and it is not there. It is safe at the leader. The follower just does not know it yet.", "idea": "A copy is always a little late.", "set": { "lag": 2e3 }, "panel": "late" }, { "from": "client", "to": "app", "msg": "Your own", "kind": "solution", "t": "Read your own from the leader", "say": "Whoever has just written something reads from the leader for a moment. All others still read from the followers and do not notice two seconds.", "idea": "Only the writer needs the newest version.", "set": { "own": 1 }, "panel": "late" }, { "from": "client", "to": "app", "msg": "The leader dies", "kind": "problem", "t": "Nobody can write", "say": "The leader stops. The followers still answer, so reading works. But no follower may take a comment, so every write fails.", "idea": "One leader is one weak point.", "set": { "lag": 50, "dead": 1 }, "panel": "dies" }, { "from": "client", "to": "app", "msg": "A new leader", "kind": "solution", "t": "A follower takes over", "say": "Follower 1 becomes the leader, and writing works again. This is called **failover**. But the old leader had not yet sent its last 50 ms, so a few comments are gone for good.", "idea": "Quick again, and not quite complete.", "set": { "up": 1 }, "panel": "dies" }, { "from": "client", "to": "app", "msg": "Wait for one", "kind": "trade-off", "t": "Saved in two places", "say": "From now on a write waits until one follower has it too. That adds about 15 ms to every comment. If the leader dies now, nothing is lost.", "idea": "Safer and slower, or quicker with a risk.", "set": { "dead": 0, "up": 0, "sync": 1 }, "panel": "sync" }, { "from": "client", "to": "app", "msg": "Half are writes", "kind": "insight", "t": "What copies cannot do", "say": "On the evening of a big match, half of all requests are comments. Every one goes to the one leader, and each follower has to write it too. The leader is overloaded, and a third follower would not change that.", "idea": "Copies multiply reading, not writing.", "set": { "w": 0.5, "rps": 2e3 }, "panel": "half" }, { "from": "client", "to": "app", "msg": "The whole design", "kind": "complete design", "t": "What to remember", "say": "One leader for writes, two followers for reads. Your own comments come from the leader, and a write waits for one follower. When writes become too many, the data must be split. That is **sharding**.", "idea": "More copies for reading, more parts for writing.", "set": { "w": 0.1, "rps": 1100 }, "panel": "sum" }] }], "play": { "intro": "A comment site with a leader and two read replicas. 90% of requests are reads, split across the replicas; 10% are writes, which all go to the leader. Add replica servers, push the traffic, and find what still cannot scale this way.", "rps": 6e3, "flow": [{ "name": "Reads (replica 1)", "share": 0.45, "path": ["client", "app", "r1"] }, { "name": "Reads (replica 2)", "share": 0.45, "path": ["client", "app", "r2"] }, { "name": "Writes", "share": 0.1, "path": ["client", "app", "leader"] }], "node": [{ "id": "app", "n": 3, "cap": 3e3 }, { "id": "leader", "n": 1, "cap": 6e3, "max": 1 }, { "id": "r1", "n": 1, "cap": 4e3 }, { "id": "r2", "n": 1, "cap": 4e3 }], "goal": [{ "text": "Push traffic until **Replica 1** goes past 100%.", "overload": "r1", "hold": 2, "win": "Reads are most of the work, so the replicas fill up first." }, { "text": "Serve **20,000** a second with p95 under **100 ms** and under **1%** errors.", "rps": 2e4, "p95": 100, "err": 1, "win": "More replicas, more read capacity." }, { "text": "At **10,000** a second, **kill a server** and keep errors under **1%**.", "rps": 1e4, "killed": true, "err": 1, "win": "With a spare copy, losing one server does not hurt." }, { "text": "Add all the replicas you like, then push traffic until the **leader** goes past 100%.", "overload": "leader", "hold": 2, "win": "Every write lands on the one leader. Replicas scale reads, not writes. For that, you shard." }] } } });

// src/js/14-replication.js
{
  let loads = function(c) {
    const f = follow(c), a = alive(c), w = c.rps * c.w, own = c.own && f ? OWN * w : 0, reads = c.rps * (1 - c.w) + 0, spread = f + (a ? f ? 0.5 : 1 : 0);
    const each = spread ? reads / spread : 0, lead = a ? (each * (f ? 0.5 : 1) * READ + w * WRITE + own * READ) / 1e3 / W : 0, fol = f ? (each * READ + (a ? w * APPLY : 0)) / 1e3 / W : 0;
    return { lead, fol, busy: Math.max(lead, fol) };
  }, run = function(c, n, seed, keep = true) {
    let L = {}, F = [], f = follow(c), a = alive(c), off = c.dead && c.up ? 1 : 0;
    const lid = off ? "f0" : "lead";
    return kPlay({
      n,
      rate: c.rps,
      seed,
      keep,
      look: 4,
      setup(s) {
        L = s.st(lid, W);
        F = Array.from({ length: f }, (_, i) => s.st("f" + (i + off), W));
      },
      *make(r, s) {
        const pick = (me) => {
          if (!F.length || me && c.own) return a ? L : null;
          const k = F.length + (a ? 0.5 : 0), x = Math.floor(s.R() * k * 2);
          if (a && x >= F.length * 2) return L;
          let y = F[x >> 1], z = F[Math.floor(s.R() * F.length)];
          return z.busy + z.q.length < y.busy + y.q.length ? z : y;
        };
        const read = function* () {
          const S = pick(0);
          if (!S) {
            r.bad = 1;
            return;
          }
          yield ["go", "app", S.id, 0.5, "ask"];
          yield ["in", S, s.exp(READ), "app", "ask"];
          yield ["back", "app", S.id, 0.5];
          return S;
        };
        yield ["go", "u", "app", RTT / 2];
        if (s.R() < c.w) {
          r.w = 1;
          if (!a) {
            r.bad = 1;
            yield ["go", "app", "lead", 0.5, "fail"];
            yield ["back", "u", "app", RTT / 2, "fail"];
            return;
          }
          yield ["go", "app", lid, 0.5, "up"];
          yield ["in", L, s.exp(WRITE), "app", "up"];
          const at = s.t, seen = F.map(() => c.lag * (0.4 + 1.2 * s.R()));
          const send = function* (S, i) {
            yield ["go", lid, S.id, c.sync && !i ? NET : seen[i], "up", c.sync && !i ? 12 : Math.min(60, Math.max(12, seen[i]))];
            yield ["in", S, APPLY, lid, "up"];
          };
          F.forEach((S, i) => {
            if (!(c.sync && !i)) s.side(() => send(S, i));
          });
          if (c.sync && F.length) {
            yield* send(F[0], 0);
            yield ["back", lid, F[0].id, NET, "res", 12];
          }
          yield ["back", "app", lid, 0.5];
          r.wt = s.t - r.t0 + RTT / 2;
          if (s.R() < OWN && F.length) s.side(function* (b) {
            yield 300;
            b.look = 1;
            yield ["go", "u", "app", RTT / 2, "ask"];
            const S = pick(1);
            yield ["go", "app", S.id, 0.5, "ask"];
            yield ["in", S, s.exp(READ), "app", "ask"];
            yield ["back", "app", S.id, 0.5];
            b.miss = S && S !== L && (c.sync && S === F[0] ? 0 : s.t - at < seen[F.indexOf(S)]) ? 1 : 0;
            yield ["back", "u", "app", RTT / 2, b.miss ? "fail" : "res"];
          });
          yield ["back", "u", "app", RTT / 2];
          return;
        }
        yield* read();
        yield ["back", "u", "app", RTT / 2, r.bad ? "fail" : "res"];
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", tight ? "Readers" : "Readers", 0, 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c), a = alive(c), up = c.dead && c.up;
    N.push(kPart("app", "app", "Forum", 2.9, 0));
    E.push(["u", "app"]);
    N.push(kPart("lead", "sql", up ? tight ? "Old" : "Old leader" : c.n ? "Leader" : "Database", c.n ? 3.7 : 6.4, c.n ? 3.7 : 0, Object.assign({ low: c.n ? 1 : 0 }, c.dead ? { state: "dead", tag: "Down" } : kLoad(M.lead))));
    E.push(["app", "lead"]);
    for (let i = 0; i < c.n; i++) {
      const lead = up && !i, y = (i - (c.n - 1) / 2) * 2.5;
      N.push(kPart("f" + i, "sql", lead ? "New leader" : tight ? "Copy " + (i + 1) : "Follower " + (i + 1), 7 + y * 0.35, y - 1.2, Object.assign({ small: 1 }, kLoad(lead ? M.lead : M.fol), tight && M.busy < 1 ? { tag: "" } : {})));
      E.push(["app", "f" + i]);
      if (!c.dead) E.push(["lead", "f" + i]);
      else if (up && i) E.push(["f0", "f" + i]);
    }
    return { nodes: N, edges: E };
  };
  const RTT = 40, W = 8, READ = 10, WRITE = 10, APPLY = 5, NET = 5, OWN = 0.1;
  const base = { rps: 500, n: 0, w: 0.1, lag: 50, own: 0, dead: 0, up: 0, sync: 0 };
  const alive = (c) => c.dead ? c.up ? 1 : 0 : 1;
  const follow = (c) => c.dead && c.up ? c.n - 1 : c.n;
  const solve = kKeep((c) => {
    const o = loads(c), one = 1e3 * W;
    o.wr = c.rps * c.w;
    o.cap = c.rps / Math.max(o.busy, 1e-9);
    o.lost = c.dead ? c.sync ? 0 : Math.round(o.wr * c.lag / 1e3) : 0;
    o.most = one / WRITE;
    o.at = o.lead >= o.fol ? "leader" : "followers";
    if (o.busy >= 1) return Object.assign(o, { stuck: true, out: o.cap, bad: alive(c) ? 0 : c.w, miss: 0 });
    const q = run(c, 24e3, 7, false), b = q.filter((r) => !r.bg), L = q.filter((r) => r.look), wt = b.filter((r) => r.w && r.wt);
    return Object.assign(kStats(q, c.rps), o, { miss: L.length ? L.reduce((s, r) => s + r.miss, 0) / L.length : 0, wt: wt.reduce((s, r) => s + r.wt, 0) / (wt.length || 1) });
  });
  const PANELS = {
    copy: (c, M) => ["Who does what?", kRow("Writes", "only the leader") + kRow("Reads", c.n ? `leader and ${c.n} followers` : "one database") + kRow("Leader busy", kPct(M.lead), M.lead >= 0.9 ? "bad" : "") + (c.n ? kRow("Each follower busy", kPct(M.fol)) : "") + (M.stuck ? kGrow(c.rps, M.out).split("</div>").slice(2).join("</div>") : kRow("Could serve", kN(M.cap) + "/s", "good"))],
    late: (c, M) => ["Where is my comment?", kRow("A follower is behind", kMs(c.lag), c.lag > 500 ? "bad" : "") + kRow("Look at once", "1 writer in 10") + kRow("Own comments from", c.own ? "the leader" : "anybody", c.own ? "good" : "") + kRow("Do not see it", kPct(M.miss), M.miss > 0.01 ? "bad" : "good")],
    dies: (c, M) => ["The leader is gone", kRow("Reading", "works", "good") + kRow("Writing", c.up ? "works again" : "fails", c.up ? "good" : "bad") + kRow("Requests that fail", kPct(M.bad), M.bad > 1e-3 ? "bad" : "good") + kRow("It did not send", `the last ${kMs(c.lag)}`) + kRow("Comments lost", c.up ? kN(M.lost) : "not known yet", M.lost ? "bad" : "good")],
    sync: (c, M) => ["When is a comment saved?", kRow("At the leader", c.sync ? "not enough" : "yes") + kRow("And at one follower", c.sync ? "yes" : "not waited for", c.sync ? "good" : "") + kRow("A write takes", kMs(M.wt)) + kRow("If it dies now", c.sync ? "nothing is lost" : `${kN(M.wr * c.lag / 1e3)} are lost`, c.sync ? "good" : "bad")],
    half: (c, M) => ["Copies help reading only", kBars([0.1, 0.3, 0.5].map((w) => {
      const v = c.rps / loads(Object.assign({}, c, { w })).busy;
      return [kPct(w) + " writes", v, kN(v) + "/s", "", w === c.w];
    })) + kRow("All writes go to", "1 leader") + kRow("It can write at most", kN(M.most) + "/s")],
    sum: (c, M) => ["The whole design", kRow("Leader, followers", `1, ${c.n}`) + kRow("Could serve", kN(M.cap) + "/s", "good") + kRow("Own comments", "from the leader") + kRow("Lost if it dies", c.sync ? "nothing" : kN(M.wr * c.lag / 1e3), c.sync ? "good" : "bad") + kRow("A write takes", kMs(M.wt))]
  };
  SD_LIVE.replication = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    legend: [["ask", "reads"], ["up", "a write, copied"], ["fail", "failed"]],
    slow: 16,
    cards: (c, M) => [{ k: "p99", t: "Slowest 1% over", v: M.stuck ? NaN : M.p99, fmt: (v) => isFinite(v) ? kMs(v) : "no limit", tone: M.stuck ? "bad" : "" }, kBusyCard(M.busy, "Busiest database"), { k: "miss", t: "Own comment missing", v: M.miss, fmt: kPct, tone: M.miss > 0.01 ? "bad" : "good" }, kFailCard(M.bad)],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Requests", (v) => kN(v) + "/s"], ["n", "Followers"], ["w", "Share of writes", kPct], ["lag", "Followers are behind", kMs], ["own", "Own comments are read from", (v) => v ? "the leader" : "anybody"], ["dead", "The leader", (v) => v ? "is gone" : "works"], [(c) => c.dead ? c.up : null, "A follower took over", (v) => v ? "yes" : "no"], ["sync", "A write waits for", (v) => v ? "one follower" : "nobody"]], [["Could serve", (M) => M.cap, (v) => kN(v) + "/s"], ["Own comment missing", (M) => M.miss, kPct, true], ["Comments lost", (M) => M.lost, kN, true], kFail, kP99]),
    operate: {
      start: { rps: 1100, n: 2, lag: 2e3 },
      rps: [100, 4e3],
      rate: "Requests",
      counts: [{ k: "n", t: "Followers", unit: "follower", most: 4, least: 0 }],
      panels: [["copy", "Who does what"], ["late", "Behind"], ["half", "Writes"]],
      segs: [{ k: "lag", t: "Followers are behind by", o: [[50, "50 ms"], [2e3, "2 s"]] }, { k: "own", t: "Own comments come from", o: [[0, "Anybody"], [1, "The leader"]] }, { k: "w", t: "Share of writes", o: [[0.1, "10%"], [0.3, "30%"], [0.5, "50%"]] }, { k: "dead", t: "The leader", o: [[0, "Works"], [1, "Is gone"]] }, { k: "up", t: "A follower takes over", when: (S) => S.dead && S.n, o: [[0, "No"], [1, "Yes"]] }, { k: "sync", t: "A write waits for", when: (S) => S.n, o: [[0, "Nobody"], [1, "One follower"]] }],
      why(c, M) {
        if (c.dead && !c.up) return `The followers still answer, but nobody may take a comment: **${kPct(M.bad)}** of requests fail. One of them has to become the leader.`;
        if (M.stuck) return M.at === "leader" && c.w > 0.2 ? `Every write goes to the one leader, and ${kN(M.wr)} arrive each second. **More followers do not help here.** Their only job is reading.` : `There is more to read than ${c.n + alive(c)} database${c.n + alive(c) > 1 ? "s" : ""} can answer. ${c.n < 4 ? "Another follower would take a share." : ""}`;
        if (M.miss > 0.01) return `**${kPct(M.miss)}** of people who look at once do not find their own comment. It is safe at the leader, but the follower they asked is ${kMs(c.lag)} behind.`;
        if (c.dead) return M.lost ? `A follower took over. The last ${kMs(c.lag)} had not reached it: **${kN(M.lost)}** comments are gone for good.` : "A follower took over. It had every comment, because each write had waited for it.";
        return `${c.n ? `The leader takes ${kN(M.wr)} writes a second, and ${c.n} follower${c.n > 1 ? "s" : ""} share the reading.` : "One database does everything."} Together they could serve **${kN(M.cap)}** a second.`;
      },
      goals: [
        { text: "Let everybody find their **own** comment at once.", test: (c, M) => c.n > 0 && !M.stuck && M.miss < 1e-3 && c.lag > 500, win: "Only the writer needs the newest version. All others can be a little behind." },
        { text: "Serve **3,000** requests a second.", test: (c, M) => c.rps >= 3e3 && !M.stuck && M.bad < 1e-3, win: "Reading grows with every copy." },
        { text: "Lose the leader and **no** comment.", test: (c, M) => c.dead && c.up && !M.lost && !M.stuck, win: "What is in two places survives the loss of one." },
        { text: "Find what followers **cannot** fix.", test: (c, M) => !!M.stuck && c.n >= 3 && c.w >= 0.3 && M.at === "leader", win: "Writes. For those you have to split the data: that is sharding." }
      ]
    }
  };
}
