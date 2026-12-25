import "./c.ZXCOIMIP.js";
import {
  SD_LIVE,
  kAt,
  kBars,
  kDiff,
  kDots,
  kFail,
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
} from "./c.CYF6AAP6.js";
import {
  SD_CONCEPTS
} from "./c.FO75J3R7.js";
import "./c.IAK4DNZ4.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.heavy.13.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "consistent-hashing": { "learn": { "idea": ["Spreading keys over servers with `hash(key) mod N` is perfectly even, but when N changes nearly every key gets a new server. For a cache, that means almost every lookup misses at once; for a database it means moving almost all the data.", "**Consistent hashing** puts both servers and keys on a **ring** of hash values. Each key belongs to the first server clockwise. Adding a server takes over just one arc; removing one hands its arc to the next. On average only **1/N** of keys move.", "With one point per server, arcs are uneven. **Virtual nodes** give each server many points (100 to 200), which evens out the load, lets bigger machines take more points, and spreads a failed server's keys over all the others. Cassandra, DynamoDB, Memcached clients and many load balancers use this."], "flow_title": "Finding a key's server", "flow": [{ "t": "Hash the key", "d": "a number on the ring" }, { "t": "Walk clockwise", "d": "to the first server point" }, { "t": "Virtual node", "d": "maps back to a real server" }, { "t": "Change", "d": "only the neighbouring arc moves" }], "key": [{ "term": "mod N hashing", "means": "server = hash(key) mod N. Even, but most keys move when N changes." }, { "term": "Hash ring", "means": "The range of hash values bent into a circle." }, { "term": "Consistent hashing", "means": "Assigning each key to the next server clockwise on the ring." }, { "term": "Virtual nodes", "means": "Many ring points per server, for even load and smooth rebalancing." }, { "term": "Rebalancing", "means": "Moving keys when servers join or leave." }], "numbers": ["mod N: going from **N to N + 1** servers moves about **N/(N+1)** of keys (75% for 3 → 4).", "Ring: about **1/(N+1)** of keys move (25% for 3 → 4).", "With **100+** virtual nodes per server, load is usually within about **10%** of even."], "how_intro": "The three chapters, plus where you meet this.", "how": [{ "title": "Why mod N breaks", "text": ["The remainder depends on N, so changing N changes most remainders. For a cache cluster that means a sudden flood of misses onto the database."], "sim": "live" }, { "title": "The ring", "text": ["Keys and servers share one circle; each key belongs to the next server clockwise. A new server only takes the arc just before it."], "sim": "live" }, { "title": "Virtual nodes", "text": ["Each server gets many points around the ring. Load evens out, and a failed server's keys spread over everyone instead of doubling one neighbour's load."], "sim": "live" }, { "title": "Where it is used", "text": ["Distributed caches (Memcached, Redis clients), wide-column and key-value databases (Cassandra, DynamoDB), sticky load balancing, and sharded systems that must grow without moving everything."] }], "choose": [{ "q": "Your Memcached cluster has 10 nodes and uses `hash mod 10`. You need to add 2 nodes during peak traffic. What happens, and what should you use?", "option": [{ "name": "It is fine: only 20% of keys move", "grade": "Weak", "text": "With mod N, going from 10 to 12 nodes moves most keys. The database takes a flood of misses." }, { "name": "Switch to consistent hashing with virtual nodes", "grade": "Strong", "text": "Adding 2 nodes moves only about 2/12 of keys, spread evenly. The database barely notices.", "sim": "live" }, { "name": "Add nodes only at night", "grade": "Good", "text": "Lowers the pain, but every change still empties most of the cache." }] }, { "q": "Your servers have different sizes: some have twice the memory. How do you give them twice the keys?", "option": [{ "name": "Give bigger servers twice as many virtual nodes", "grade": "Strong", "text": "Load is proportional to the number of points, so weights are easy.", "sim": "live" }, { "name": "Nothing: consistent hashing cannot do weights", "grade": "Weak", "text": "Virtual nodes make weighting simple." }] }], "tradeoffs": [{ "choice": "Spreading keys", "pick": "consistent hashing with virtual nodes", "over": "hash mod N", "why": "Only about 1/N of keys move on a change, at the cost of a slightly more complex lookup." }, { "choice": "Number of virtual nodes", "pick": "around 100 to 200 per server", "over": "1 per server", "why": "Even load and smooth failure handling; more points use a little more memory for the ring." }], "related": ["distributed-cache", "url-shortener", "chat"], "interview": { "intro": "Mention consistent hashing whenever keys are spread over a changing set of servers, especially caches. Say how many keys move.", "when": ["Designing a distributed cache or key-value store.", "Sharding that must grow by adding nodes.", "Sticky routing of users or chats to servers."], "say": [{ "weak": "We hash keys to servers.", "strong": "Keys go to cache nodes by consistent hashing with 150 virtual nodes each, so adding a node moves about 1/N of keys and the database sees only a short bump of misses." }, { "weak": "We'll use mod N on the shard count.", "strong": "We use 1,024 logical shards mapped to machines; moving a logical shard is a copy, and the key-to-shard mapping never changes." }], "traps": ["Using `mod N` for something that will scale up or down.", "Forgetting virtual nodes, so the load is uneven.", "Forgetting that a node's keys must be copied or re-warmed when it joins."] }, "check": [{ "q": "With `hash mod N`, roughly how many keys move when going from 4 to 5 servers?", "options": ["About 20%", "About 80%", "None"], "answer": 1, "why": "Most remainders change when N changes." }, { "q": "On a consistent hash ring, which server owns a key?", "options": ["The closest server in either direction", "The first server clockwise from the key", "A random server"], "answer": 1, "why": "Walk clockwise to the first server point." }, { "q": "What do virtual nodes improve?", "options": ["Hash speed", "Evenness of load and how a failed server's keys are spread", "Security"], "answer": 1, "why": "Many small arcs average out." }, { "q": "On a ring with 4 servers, about how many keys move when you add a fifth?", "options": ["About 20%", "About 80%", "All"], "answer": 0, "why": "About 1/(N+1)." }] }, "sim": [{ "id": "live", "title": "Consistent hashing, live", "live": "consistent-hashing", "intro": "A game keeps the profiles of its players in several cache servers. For each profile every app server must know which cache has it, without asking anybody. The board places 20,000 real keys, and counts how many have to move when a cache is added or dies.", "outro": "You found keys by their remainder, moved nearly all of them by mistake, put them on a ring, and lost a cache without anybody noticing. Now change the caches yourself.", "step": [{ "from": "client", "to": "ring", "msg": "Four caches", "kind": "how it works", "t": "Work out where it is", "say": "The app scrambles the key into a number, divides by four, and looks at what is left over: 0, 1, 2 or 3. That is the cache. Every app server gets the same answer, and the keys are spread evenly.", "idea": "No list to look things up in. Just a sum.", "panel": "where" }, { "from": "client", "to": "ring", "msg": "A fifth cache", "kind": "problem", "t": "Add one, and nearly everything moves", "say": "The game grows and gets a fifth cache. Now the app divides by five, and what is left over is different for four keys in five. The caches are full, but of the wrong keys. All those requests reach the database at once.", "idea": "Dividing by the number of servers ties every key to that number.", "set": { "n": 5 }, "panel": "moved" }, { "from": "client", "to": "ring", "msg": "A ring", "kind": "solution", "t": "Put the caches on a circle", "say": "Think of all possible numbers as a circle. Each cache gets a point on it, and a key belongs to the **next cache clockwise**. A new cache takes over one arc, from one neighbour. All other keys stay where they are.", "idea": "Only what the new one takes over has to move.", "set": { "how": "ring" }, "panel": "ring" }, { "from": "client", "to": "ring", "msg": "Fewer move", "kind": "impact", "t": "Compare", "say": "The same fifth cache, two ways. By remainder four keys in five move. On the ring it is only the arc in front of the new point, and the database stays calm. This is **consistent hashing**.", "idea": "Change a little, move a little.", "panel": "moved" }, { "from": "client", "to": "ring", "msg": "Not even", "kind": "problem", "t": "But the arcs are not equal", "say": "Each cache has one point, and chance decides where. One got a long arc and holds far more keys than another. The busiest works hard while the least busy rests.", "idea": "Few points, big luck.", "panel": "ring" }, { "from": "client", "to": "ring", "msg": "Many points", "kind": "solution", "t": "A hundred points for each cache", "say": "Each cache is now on the ring a hundred times. Many short arcs even each other out. These extra points are called **virtual nodes**. A stronger machine can simply get more of them.", "idea": "Many small pieces are spread better than a few big ones.", "set": { "v": 100 }, "panel": "even" }, { "from": "client", "to": "ring", "msg": "One dies", "kind": "problem", "t": "A cache is gone", "say": "Cache 2 dies. Its keys go to the next point on the ring, and those points belong to all the others. So each takes a few, and none takes them all. With one point each, a single neighbour would have got everything.", "idea": "The load of the lost one is shared.", "set": { "was": 5, "gone": 1 }, "panel": "dead" }, { "from": "client", "to": "ring", "msg": "One hot key", "kind": "trade-off", "t": "What the ring cannot do", "say": "A new season starts, and one profile is 40% of all requests. The ring spreads **keys**. But this is one key, and it lives on one cache, which is now overloaded.", "idea": "Spreading keys does not help with one hot key.", "set": { "gone": 0, "hot": 1 }, "panel": "hot" }, { "from": "client", "to": "ring", "msg": "Three copies", "kind": "solution", "t": "Keep the hot one in three places", "say": "The hot key now also lives on the next two caches along the ring, and each request picks one of the three. The same trick keeps data safe: many databases store each key on the next three nodes.", "idea": "Next along the ring is also the place for copies.", "set": { "copies": 3 }, "panel": "hot" }, { "from": "client", "to": "ring", "msg": "The whole design", "kind": "complete design", "t": "A ring with many points", "say": "Five caches, a hundred points each, copies on the next ones along. Add a cache, and about a fifth of the keys move, its fair share. Databases, caches and CDNs all use this.", "idea": "Servers come and go. Most keys stay.", "panel": "sum" }] }], "play": { "intro": "Four cache servers behind a hash ring. The ring sends each key to one server, so the load is shared. Push the traffic, add servers to the busy one, and try losing one.", "rps": 8e3, "flow": [{ "name": "Keys on A", "share": 0.25, "path": ["client", "ring", "a"] }, { "name": "Keys on B", "share": 0.25, "path": ["client", "ring", "b"] }, { "name": "Keys on C", "share": 0.25, "path": ["client", "ring", "c"] }, { "name": "Keys on D", "share": 0.25, "path": ["client", "ring", "d"] }], "node": [{ "id": "ring", "n": 1, "cap": 2e5, "ms": 0 }, { "id": "a", "cap": 2e4 }, { "id": "b", "cap": 2e4 }, { "id": "c", "cap": 2e4 }, { "id": "d", "cap": 2e4 }], "goal": [{ "text": "Push traffic until **Cache A** goes past 100%.", "overload": "a", "hold": 2, "win": "Each server only takes its quarter of the keys, so all four fill up together." }, { "text": "Serve **100,000** requests a second with p95 under **100 ms** and under **1%** errors.", "rps": 1e5, "p95": 100, "err": 1 }, { "text": "At **40,000** a second, **kill a server** and keep errors under **1%**.", "rps": 4e4, "killed": true, "err": 1, "win": "Spare capacity means one dead server does not hurt anyone." }] } } });

// src/js/14-consistent-hashing.js
{
  let place = function(list, c) {
    const T = new Uint8Array(KEYS);
    if (c.how === "mod") {
      for (let i = 0; i < KEYS; i++) T[i] = list[KEY[i] % list.length];
      return T;
    }
    const P = ring({ list, v: c.v });
    for (let i = 0; i < KEYS; i++) {
      let lo = 0, hi = P.length;
      while (lo < hi) {
        const m = lo + hi >> 1;
        if (P[m][0] < KEY[i]) lo = m + 1;
        else hi = m;
      }
      T[i] = P[lo % P.length][1];
    }
    return T;
  }, loads = function(c) {
    const p = plan(key(c)), H = hotOn(c), rest = 1 - (c.hot ? HOT : 0);
    return p.share.map((v, i) => c.rps * (v * rest + (c.hot && H.includes(i) ? HOT / H.length : 0)) * CMS / 1e3 / CW);
  }, run = function(c, n, seed, keep = true) {
    let S = [], D = {};
    const p = plan(key(c)), H = hotOn(c);
    return kPlay({
      n,
      rate: c.rps,
      seed,
      keep,
      look: 3,
      setup(s) {
        S = upTo(c.n).map((i) => s.st("s" + i, CW));
        D = s.st("db", DW);
      },
      *make(r, s) {
        const hot = c.hot && s.R() < HOT, k = Math.floor(s.R() * KEYS), i = hot ? H[Math.floor(s.R() * H.length)] : p.now[k], miss = hot ? 0 : p.now[k] !== p.was[k] || s.R() < OLD;
        yield ["go", "u", "app", RTT / 2];
        yield ["go", "app", "s" + i, 0.5, "ask"];
        yield ["in", S[i], s.exp(CMS), "app", "ask"];
        yield ["back", "app", "s" + i, 0.5, miss ? "fail" : "res"];
        if (miss) {
          r.miss = 1;
          yield ["go", "app", "db", 0.5, "up"];
          yield ["in", D, s.exp(DMS), "app", "up"];
          yield ["back", "app", "db", 0.5];
        }
        yield ["back", "u", "app", RTT / 2];
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", "Players", 0, 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c);
    N.push(kPart("app", "app", tight ? "Game" : "Game app", 3.3, 0), kPart("db", "sql", tight ? "Data" : "Database", 1.6, 3.8, Object.assign({ low: 1 }, kLoad(M.db))));
    E.push(["u", "app"], ["app", "db"]);
    for (let i = 0; i < c.n; i++) {
      const a = i / c.n * 2 * Math.PI - Math.PI / 2, dead = c.gone && i === 1;
      N.push(kPart("s" + i, "cache", tight ? "C" + (i + 1) : "Cache " + (i + 1), ...kAt(8.7 + 3.7 * Math.cos(a), -2.2 + 2.3 * Math.sin(a)), Object.assign({ small: 1, low: Math.sin(a) > 0.2 ? 1 : 0 }, dead ? { state: "dead", tag: "Down" } : kLoad(M.L[i]), !dead && M.L[i] < (tight ? 1 : 0.7) ? { tag: "" } : {})));
      E.push(["app", "s" + i]);
    }
    return { nodes: N, edges: E };
  }, circle = function(c) {
    const P = ring({ list: plan(key(c)).list, v: c.v }), at = (h2) => h2 / 4294967296 * 2 * Math.PI - Math.PI / 2, xy = (a, r) => (105 + r * Math.cos(a)).toFixed(1) + " " + (54 + r * Math.sin(a)).toFixed(1);
    let h = "";
    P.forEach((p, i) => {
      const a = at(P[(i || P.length) - 1][0]) - (i ? 0 : 2 * Math.PI), b = at(p[0]);
      if (b - a < 4e-3) return;
      h += `<path d="M${xy(a, 44)}A44 44 0 ${b - a > Math.PI ? 1 : 0} 1 ${xy(b, 44)}" fill="none" stroke="${TONE[p[1]]}" stroke-width="9"/>`;
    });
    if (c.v < 8) P.forEach((p) => {
      const a = at(p[0]);
      h += `<text x="${(105 + 62 * Math.cos(a)).toFixed(1)}" y="${(58 + 50 * Math.sin(a)).toFixed(1)}" text-anchor="middle">${p[1] + 1}</text>`;
    });
    return `<svg viewBox="0 0 210 112" class="st-plot">${h}<text x="105" y="57" text-anchor="middle">${c.v === 1 ? "1 point each" : c.v + " points each"}</text></svg>`;
  };
  const RTT = 40, KEYS = 2e4, CW = 4, CMS = 4, DW = 8, DMS = 10, OLD = 0.05, HOT = 0.4;
  const base = { rps: 2e3, n: 4, was: 4, how: "mod", v: 1, hot: 0, copies: 1, gone: 0 };
  const mix = (x) => {
    x = Math.imul(x ^ x >>> 16, 73244475);
    x = Math.imul(x ^ x >>> 16, 73244475);
    return (x ^ x >>> 16) >>> 0;
  };
  const KEY = Uint32Array.from({ length: KEYS }, (_, i) => mix(i + 1));
  const point = (sv, j) => mix(mix(sv * 7919 + 31) + j * 104729 + 17);
  const ring = kKeep((o) => {
    const P = [];
    o.list.forEach((sv) => {
      for (let j = 0; j < o.v; j++) P.push([point(sv, j), sv]);
    });
    return P.sort((a, b) => a[0] - b[0]);
  });
  const upTo = (n) => Array.from({ length: n }, (_, i) => i);
  const plan = kKeep((c) => {
    const list = c.gone ? upTo(c.n).filter((i) => i !== 1) : upTo(c.n), now = place(list, c), was = place(upTo(c.gone ? c.n : c.was), c), got = new Float64Array(c.n), extra = new Float64Array(c.n);
    let moved = 0;
    for (let i = 0; i < KEYS; i++) {
      got[now[i]]++;
      if (now[i] !== was[i]) {
        moved++;
        extra[now[i]]++;
      }
    }
    return { list, now, was, moved: moved / KEYS, share: Array.from(got, (v) => v / KEYS), extra: Array.from(extra, (v) => v / KEYS) };
  });
  const key = (c) => ({ n: c.n, was: c.was, how: c.how, v: c.v, gone: c.gone });
  const hotOn = (c) => {
    const L = plan(key(c)).list;
    return L.slice(0, Math.min(c.copies, L.length));
  };
  const solve = kKeep((c) => {
    const p = plan(key(c)), L = loads(c), rest = 1 - (c.hot ? HOT : 0), miss = rest * (p.moved + (1 - p.moved) * OLD), db = c.rps * miss * DMS / 1e3 / DW, o = { L, busy: Math.max(...L), least: Math.min(...p.list.map((i) => L[i])), moved: p.moved, miss, db, dbRps: c.rps * miss, extra: Math.max(...p.extra) };
    o.at = db > o.busy ? "db" : "cache";
    o.cap = c.rps / Math.max(db, o.busy);
    if (db >= 1 || o.busy >= 1) return Object.assign(o, { stuck: true, out: o.cap, bad: 0 });
    return Object.assign(kStats(run(c, 14e3, 7, false), c.rps), o);
  });
  const TONE = ["#ff7a3d", "#5b8cff", "#36c28b", "#c47bff", "#e0b03a", "#3fc1d6", "#ff6f91", "#9aa4b8"];
  const like = (c, o) => solve(Object.assign({}, c, o));
  const PANELS = {
    where: (c) => ["Where does key “anna” live?", kRow("Scrambled", kN(KEY[7] % 1e3)) + kRow(`Divided by ${c.n}, what is left`, KEY[7] % 1e3 % c.n) + kRow("So it lives on", "cache " + (KEY[7] % 1e3 % c.n + 1), "good") + kRow("To find that out", "one sum")],
    moved: (c, M) => [c.gone ? "A cache died" : `From ${c.was} to ${c.n} caches`, kBars([["Remainder", "mod", 1], ["Ring", "ring", c.v]].map(([t, how, v]) => {
      const X = like(c, { how, v, hot: 0 });
      return [t, X.moved, kPct(X.moved) + " move", X.moved > 0.5 ? "bad" : "good", how === c.how];
    })) + kRow("Not found, so asked", kN(M.dbRps) + "/s", M.db >= 1 ? "bad" : "") + kRow("The database can", kN(DW * 1e3 / DMS) + "/s")],
    ring: (c, M) => ["The ring", circle(c) + kRow("Smallest, biggest", kPct(Math.min(...plan(key(c)).list.map((i) => plan(key(c)).share[i]))) + " · " + kPct(Math.max(...plan(key(c)).share)))],
    even: (c) => ["Biggest share of the keys", kBars([1, 10, 100].map((v) => {
      const P = plan(Object.assign(key(c), { how: "ring", v })), m = Math.max(...P.share);
      return [`${v} point${v > 1 ? "s" : ""}`, m, kPct(m), m > 0.3 ? "bad" : "good", c.how === "ring" && v === c.v];
    })) + kRow("If all were equal", kPct(1 / plan(key(c)).list.length))],
    dead: (c, M) => ["Who takes the lost keys?", kBars(plan(key(c)).extra.map((v, i) => [`Cache ${i + 1}`, v, i === 1 ? "down" : "+" + kPct(v), v > 0.12 ? "bad" : ""]).filter((r) => r[2] !== "down")) + kRow("Keys that moved", kPct(M.moved))],
    hot: (c, M) => ["One key, 40% of requests", kBars(M.L.map((v, i) => [`Cache ${i + 1}`, v, kPct(v), v >= 1 ? "bad" : ""])) + kRow("The hot key is on", hotOn(c).length + (hotOn(c).length > 1 ? " caches" : " cache"))],
    sum: (c, M) => ["The whole design", kRow("Caches on the ring", c.n) + kRow("Points each", c.v) + kRow("One more cache moves", kPct(like(c, { was: c.n - 1, hot: 0 }).moved), "good") + kRow("Biggest share", kPct(Math.max(...plan(key(c)).share))) + kRow("The hot key is on", hotOn(c).length + " caches")]
  };
  SD_LIVE["consistent-hashing"] = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    legend: [["ask", "looks"], ["up", "asks the data"], ["fail", "not found"]],
    slow: 14,
    fix(c) {
      if (c.was < 1) c.was = c.n;
      return c;
    },
    cards: (c, M) => [{ k: "p99", t: "Slowest 1% over", v: M.stuck ? NaN : M.p99, fmt: (v) => isFinite(v) ? kMs(v) : "no limit", tone: M.stuck ? "bad" : "" }, { k: "moved", t: "Keys that moved", v: M.moved, fmt: kPct, tone: M.moved > 0.4 ? "bad" : M.moved ? "warm" : "good" }, { k: "busy", t: "Busiest cache", v: M.busy, fmt: kPct, tone: M.busy >= 0.9 ? "bad" : M.busy >= 0.7 ? "warm" : "good" }, { k: "db", t: "Database busy", v: M.db, fmt: kPct, tone: M.db >= 0.9 ? "bad" : M.db >= 0.7 ? "warm" : "good" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["n", "Caches"], ["how", "A key is found by", (v) => v === "mod" ? "remainder" : "ring"], [(c) => c.how === "ring" ? c.v : null, "Points on the ring"], ["gone", "Cache 2", (v) => v ? "is dead" : "works"], ["hot", "One very popular key", (v) => v ? "yes" : "no"], [(c) => c.hot ? c.copies : null, "The hot key is on"]], [["Keys that moved", (M) => M.moved, kPct, true], ["Database asked", (M) => M.dbRps, (v) => kN(v) + "/s", true], ["Busiest cache", (M) => M.busy, kPct, true], kFail, kP99]),
    operate: {
      start: { n: 5, was: 4 },
      rps: [200, 6e3],
      rate: "Requests",
      panels: [["moved", "Who moves"], ["ring", "The ring"], ["even", "How even"]],
      segs: [{ k: "how", t: "A key is found by", o: [["mod", "Remainder"], ["ring", "Ring"]] }, { k: "v", t: "Points of each cache", when: (S) => S.how === "ring", o: [[1, "1"], [10, "10"], [100, "100"]] }, { k: "n", t: "Caches now (there were 4)", o: [[4, "4"], [5, "5"], [6, "6"], [8, "8"]] }, { k: "gone", t: "Cache 2", o: [[0, "Works"], [1, "Has just died"]] }, { k: "hot", t: "One very popular key", o: [[0, "No"], [1, "Yes"]] }, { k: "copies", t: "The popular key is on", when: (S) => S.hot, o: [[1, "1 cache"], [3, "3 caches"]] }],
      why(c, M) {
        const why = c.gone ? "A cache died" : c.n !== c.was ? `There were ${c.was} caches and now there are ${c.n}` : "Nothing changed";
        if (M.db >= 1) return `${why}, so **${kPct(M.moved)}** of the keys now belong somewhere else. They are not there yet, so ${kN(M.dbRps)} requests a second reach the database. It can take ${kN(DW * 1e3 / DMS)}.`;
        if (M.busy >= 1) return c.hot && c.copies === 1 ? "One key is 40% of all requests, and a key lives in one place, on the ring too. **Copies of that one key** help." : `One cache holds far more keys than the others and would be **${kPct(M.busy)}** busy. ${c.how === "ring" && c.v < 100 ? "More points on the ring would even it out." : "More caches would help."}`;
        return `${why}: **${kPct(M.moved)}** of the keys moved, and the database gets ${kN(M.dbRps)} requests a second. The busiest cache is at ${kPct(M.busy)}, the least busy at ${kPct(M.least)}.`;
      },
      goals: [
        { text: "Go from 4 to 5 caches and move fewer than **30%** of the keys.", test: (c, M) => c.n === 5 && !c.gone && M.moved < 0.3, win: "Only the keys that the new cache takes over have to move." },
        { text: "Make the caches **equally** busy, within fifteen points.", test: (c, M) => c.how === "ring" && !c.hot && !c.gone && M.busy - M.least < 0.15, win: "Many small arcs even each other out." },
        { text: "Let a cache **die** and keep the database calm.", test: (c, M) => c.gone === 1 && M.db < 0.9 && !M.stuck, win: "Its keys are spread over all the others." },
        { text: "Serve a key that is **40%** of all requests.", test: (c, M) => c.hot === 1 && !M.stuck && c.rps >= 2e3, win: "The ring spreads keys. It cannot spread one key, so you copied it." }
      ]
    }
  };
}
