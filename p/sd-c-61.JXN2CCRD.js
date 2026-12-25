import "./c.ZXCOIMIP.js";
import {
  SD_LIVE,
  kAt,
  kBars,
  kBusyCard,
  kDiff,
  kDots,
  kFail,
  kFailCard,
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

// src/js/gen/design.SD_CONCEPTS.heavy.61.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "sharding": { "learn": { "idea": ["Replication copies the same data to more machines, which helps reads. **Sharding** (also called partitioning) splits the data so each machine holds only part of it, which helps **writes and data size**: four shards can take about four times the writes and hold four times the data.", "A **shard key** decides where each row lives. **Hash sharding** (hash the key, pick a shard) spreads data evenly. **Range sharding** (A to F on shard 1, G to M on shard 2) keeps neighbours together for range scans, but new or popular ranges get hot. Pick a key that appears in most queries and keeps related data together, such as user_id for a user's posts.", "The costs are real. Queries without the key must **scatter** to all shards. Joins and transactions across shards are hard. **Hot keys** still overload one shard. And adding shards means moving data, which is what consistent hashing makes cheaper. Shard only when one machine (scaled up, with replicas and a cache) is truly not enough."], "flow_title": "Before you shard", "flow": [{ "t": "Scale up", "d": "a bigger database server" }, { "t": "Cache", "d": "take reads off the database" }, { "t": "Replicas", "d": "spread the remaining reads" }, { "t": "Shard", "d": "split data when writes or size outgrow one machine" }], "key": [{ "term": "Shard (partition)", "means": "One piece of the data, on its own machine." }, { "term": "Shard key", "means": "The field used to decide which shard a row goes to." }, { "term": "Hash sharding", "means": "hash(key) picks the shard. Even spread, no range scans." }, { "term": "Resharding", "means": "Adding or splitting shards and moving data to match. How much moves depends on how keys map to shards: see Resharding and data migration." }, { "term": "Range sharding", "means": "Key ranges per shard. Good for scans, prone to hot ranges." }, { "term": "Scatter-gather", "means": "Sending a query to every shard and merging the results." }, { "term": "Hot key / hot shard", "means": "One key or shard getting far more traffic than the rest." }, { "term": "Resharding", "means": "Moving data when shards are added or split." }], "numbers": ["A single relational database is usually fine up to about **10,000 writes a second** and a few **TB**.", "A scatter query costs **N** times the work and is as slow as the **slowest** shard.", "Large systems run **hundreds to thousands** of shards, often many small ones per machine so they can be moved."], "how_intro": "The three chapters, then how to pick a shard key.", "how": [{ "title": "Route by the shard key", "text": ["The router computes the shard from the key and talks only to that shard. Keep everything a request needs (a user and their posts) under the same key, so it stays on one shard."], "sim": "live" }, { "title": "Queries without the key scatter", "text": ["If the query does not include the shard key, every shard must be asked. Fine for rare reports; for frequent queries, add a second copy of the data keyed the other way, or a search index."], "sim": "live" }, { "title": "Hot keys", "text": ["A celebrity, a viral post or a flash sale item can overload one shard no matter how many there are. Split the hot key into pieces, cache it, or batch its writes."], "sim": "live" }, { "title": "Choosing a shard key", "text": ["Good keys have many distinct values, spread traffic evenly, and appear in most queries: user_id, tenant_id, chat_id.", "Bad keys: country (few values, very uneven), created date (all new writes hit one shard), status (three values)."] }], "choose": [{ "q": "A chat app shards messages. The main query is `latest 50 messages in a chat`. Which shard key?", "option": [{ "name": "message_id", "grade": "Weak", "text": "One chat's messages would be spread over every shard, so every chat page becomes a scatter query." }, { "name": "chat_id", "grade": "Strong", "text": "All of a chat's messages live together, so the main query hits one shard; chats are many and spread evenly.", "sim": "live" }, { "name": "sent date", "grade": "Weak", "text": "All new messages land on the newest shard, which melts, while old shards sit idle." }] }, { "q": "One tenant in your multi-tenant SaaS is 40% of all traffic and is overloading its shard. What do you do?", "option": [{ "name": "Add more shards", "grade": "Weak", "text": "The tenant's data is still under one key, on one shard." }, { "name": "Give the big tenant its own shards, split by a second key such as user_id within the tenant", "grade": "Strong", "text": "Treat the hot key specially: split it further so its load spreads.", "sim": "live" }, { "name": "Rate-limit the tenant", "grade": "Good", "text": "Protects the others, but the paying customer now has a worse product." }] }], "tradeoffs": [{ "choice": "Hash vs range sharding", "pick": "hash for even spread", "over": "range", "why": "Ranges keep scans cheap but new or popular ranges get hot; hashing avoids hot spots at the cost of range queries." }, { "choice": "When to shard", "pick": "as late as you can", "over": "from day one", "why": "Sharding makes joins, transactions and operations much harder. Scale up, cache and replicate first." }], "related": ["url-shortener", "chat", "news-feed", "metrics"], "interview": { "intro": "When writes or data outgrow one machine, name the shard key and justify it with the main query. Then mention hot keys.", "when": ["Estimates show more than about 10,000 writes a second, or many TB of data.", "The interviewer asks `what if this grows 100 times?`", "A design has a celebrity, viral item or big tenant."], "say": [{ "weak": "We'll shard the database.", "strong": "Messages are sharded by chat_id with hash sharding over 64 logical shards, so `latest 50 in a chat` is one shard; queries by user go through a small user-to-chats table sharded by user_id." }, { "weak": "Sharding solves hot spots.", "strong": "Celebrity posts are a hot key, so their like counters are split into 16 sub-keys and summed from cache." }], "traps": ["Sharding by a field the main queries do not use.", "Sharding by time or by a field with few values.", "Forgetting that cross-shard joins and transactions become hard."] }, "check": [{ "q": "What does sharding help with that replication does not?", "options": ["Read capacity", "Write capacity and total data size", "Backups"], "answer": 1, "why": "Each shard takes only its part of the writes and data." }, { "q": "Why is `created_at` a poor shard key?", "options": ["Dates are too big", "All new writes land on the newest shard", "Dates cannot be hashed"], "answer": 1, "why": "Range by time sends all current traffic to one shard." }, { "q": "A query does not include the shard key. What happens?", "options": ["It fails", "It goes to every shard and the results are merged", "It goes to a random shard"], "answer": 1, "why": "Scatter-gather: N times the work, as slow as the slowest shard." }, { "q": "One user gets far more traffic than the rest. Adding shards...", "options": ["Fixes it", "Does not help: one key still lives on one shard"], "answer": 1, "why": "Split the hot key or cache it." }] }, "sim": [{ "id": "live", "title": "Sharding, live", "live": "sharding", "intro": "A diary app keeps every entry in one database with a 2,000 GB disk. People write as much as they read, so copies for reading will not save it. The data itself has to be split, and one question decides everything: split by what?", "outro": "You split by country, by day and by user, spread a famous diary over several shards, and saw what a question for all of them costs. Now split the diaries yourself.", "step": [{ "from": "client", "to": "router", "msg": "One database", "kind": "how it works", "t": "Everything on one disk", "say": "500 requests a second, half of them new entries. The database can answer 800, and its disk is less than half full. There is no reason to split anything yet.", "idea": "As long as one is enough, one is best.", "panel": "full" }, { "from": "client", "to": "router", "msg": "It is full", "kind": "problem", "t": "Two limits at once", "say": "A year later there are 2,000 requests a second and 3,000 GB. The requests do not fit, and the data does not even fit on the disk. A bigger machine would only buy a few months.", "idea": "Too much to do, and too much to keep.", "set": { "rps": 2e3, "gb": 3e3 }, "panel": "full" }, { "from": "client", "to": "router", "msg": "Four shards", "kind": "how it works", "t": "Split the data", "say": "Now four databases each hold a **part** of the entries. Such a part is called a **shard**. A router looks at the key of each request and knows which one to ask. This first try splits by country.", "idea": "Each entry lives in exactly one shard.", "set": { "n": 4, "key": "land" }, "panel": "each" }, { "from": "client", "to": "router", "msg": "Not equal", "kind": "impact", "t": "Countries are not the same size", "say": "Shard A holds the biggest country and is overloaded, while shard D is half asleep. The disks fill just as unevenly. Four machines, and the app is as slow as its fullest one.", "idea": "A split is only as good as its biggest part.", "panel": "each" }, { "from": "client", "to": "router", "msg": "By day", "kind": "problem", "t": "And if we split by day?", "say": "Equal amounts of data for each shard, that sounds fair. But everybody writes and reads **today**. So one shard gets nearly everything, and the others only keep memories.", "idea": "Equal data does not mean equal work.", "set": { "key": "day" }, "panel": "each" }, { "from": "client", "to": "router", "msg": "By user", "kind": "solution", "t": "A scrambled user number", "say": "The router now scrambles the user's number (it takes a **hash**) and picks the shard from that. Big countries and busy days are spread over all four. And all entries of one person are still together.", "idea": "Many different values, evenly spread, and known in every request.", "set": { "key": "user" }, "panel": "keys" }, { "from": "client", "to": "router", "msg": "A star", "kind": "problem", "t": "One diary that everybody reads", "say": "An actor starts a diary, and a quarter of all requests are for it. One user is one key, and one key lives on one shard. More shards would not change that.", "idea": "A key can be hot, however good the split is.", "set": { "star": 1 }, "panel": "star" }, { "from": "client", "to": "router", "msg": "Spread the star", "kind": "solution", "t": "A special case, treated specially", "say": "The famous diary now lives on all four shards, and each read picks one of them. The app has to know who is famous. For everybody else nothing changes.", "idea": "Split the few hot keys once more.", "set": { "cut": 1 }, "panel": "star" }, { "from": "client", "to": "router", "msg": "Ask them all", "kind": "trade-off", "t": "“Who wrote about rain?”", "say": "This question names no user, so the router must ask **every** shard and wait for the slowest. One question in ten is like this, and each is four times the work. Joins and transactions across shards are just as hard.", "idea": "Choose the key so that most questions need one shard.", "set": { "all": 0.1 }, "panel": "all" }, { "from": "client", "to": "router", "msg": "The whole design", "kind": "complete design", "t": "What a split needs", "say": "Four shards by scrambled user number, famous diaries spread, few questions for all. Each shard also needs a copy, because a lost shard is a lost quarter. And how do you get from four to eight? That is **resharding**.", "idea": "Split late, and choose the key with care.", "set": { "all": 0.02 }, "panel": "sum" }] }], "play": { "intro": "A router sends each request to the shard that holds its key. Push the traffic, add servers to the busy shard, and lose one.", "rps": 4e3, "flow": [{ "name": "Keys on shard 1", "share": 0.34, "path": ["client", "router", "s1"] }, { "name": "Keys on shard 2", "share": 0.33, "path": ["client", "router", "s2"] }, { "name": "Keys on shard 3", "share": 0.33, "path": ["client", "router", "s3"] }], "node": [{ "id": "router", "cap": 5e4 }, { "id": "s1", "cap": 4e3 }, { "id": "s2", "cap": 4e3 }, { "id": "s3", "cap": 4e3 }], "goal": [{ "text": "Push traffic until **Shard 1** goes past 100%.", "overload": "s1", "hold": 2, "win": "A good key spreads load evenly, so the shards fill together." }, { "text": "Serve **30,000** requests a second with p95 under **120 ms** and under **1%** errors.", "rps": 3e4, "p95": 120, "err": 1 }, { "text": "At **10,000** a second, **kill a server** and keep errors under **1%**.", "rps": 1e4, "killed": true, "err": 1, "win": "Spare capacity means one dead server does not hurt anyone." }] } } });

// src/js/14-sharding.js
{
  let shares = function(c) {
    const n = c.n, S = new Array(n).fill(0), D = new Array(n).fill(0), rest = 1 - (c.star ? FAME : 0);
    if (n === 1) return { S: [1], D: [1] };
    if (c.key === "land") LAND.forEach((v, i) => {
      S[i % n] += v * rest;
      D[i % n] += v;
    });
    else if (c.key === "day") {
      for (let i = 0; i < n; i++) {
        S[i] = rest * (i === n - 1 ? 0.8 : 0.2 / (n - 1));
        D[i] = 1 / n;
      }
    } else for (let i = 0; i < n; i++) {
      const v = 1 + (i % 2 ? 0.04 : -0.04);
      S[i] = rest * v / n;
      D[i] = v / n;
    }
    if (c.star) {
      const m = c.cut ? Math.min(SPREAD, n) : 1;
      for (let i = 0; i < m; i++) S[c.key === "day" ? n - 1 : (1 + i) % n] += FAME / m;
    }
    const t = S.reduce((a, b) => a + b, 0), d = D.reduce((a, b) => a + b, 0);
    return { S: S.map((v) => v / t), D: D.map((v) => v / d) };
  }, run = function(c, n, seed, keep = true) {
    let D = [];
    const { S } = shares(c), up = c.n - c.down;
    return kPlay({
      n,
      rate: c.rps,
      seed,
      keep,
      look: 3.5,
      setup(s) {
        D = S.map((_, i) => s.st("d" + i, W));
      },
      *make(r, s) {
        const last = c.n > 1 ? "router" : "d0";
        yield ["go", "u", last, RTT / 2];
        const ask = function* (i) {
          if (last === "router") yield ["go", last, "d" + i, 0.5, "ask"];
          if (i >= up) {
            r.bad = 1;
            if (last === "router") yield ["back", last, "d" + i, 0.5, "fail"];
            return;
          }
          yield ["in", D[i], s.exp(MS), last, "ask"];
          if (last === "router") yield ["back", last, "d" + i, 0.5];
        };
        if (c.all && s.R() < c.all) {
          r.all = 1;
          const t = s.t;
          yield ["all", D.map((_, i) => ask(i))];
          r.took = s.t - t;
        } else {
          let u = s.R(), i = 0;
          while (i < S.length - 1 && u >= S[i]) u -= S[i++];
          const t = s.t;
          yield* ask(i);
          r.took = s.t - t;
        }
        yield ["back", "u", last, RTT / 2, r.bad ? "fail" : "res"];
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", tight ? "Writers" : "Diary writers", 0, 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c), n = c.n;
    if (n === 1) {
      N.push(kPart("d0", "sql", "Database", 4, 0, kLoad(M.busy)));
      E.push(["u", "d0"]);
      return { nodes: N, edges: E };
    }
    N.push(kPart("router", "gateway", tight ? "Router" : "Shard router", 2.9, 0));
    E.push(["u", "router"]);
    for (let i = 0; i < n; i++) {
      const wide = Math.ceil(n / 2), at = kAt(5.6 + i % wide * 2.7, -1.7 + (Math.floor(i / wide) - 0.5) * 2.9), dead = i >= n - c.down;
      N.push(kPart("d" + i, "sql", tight ? LETTER[i] : "Shard " + LETTER[i], ...at, Object.assign({ small: 1, low: i >= wide ? 1 : 0 }, dead ? { state: "dead", tag: "Down" } : kLoad(M.L[i]), tight && !dead && M.L[i] < 1 ? { tag: "" } : {})));
      E.push(["router", "d" + i]);
    }
    return { nodes: N, edges: E };
  };
  const RTT = 40, W = 8, MS = 10, DISK = 2e3, LAND = [0.42, 0.21, 0.13, 0.09, 0.06, 0.04, 0.03, 0.02], FAME = 0.25, SPREAD = 4;
  const base = { rps: 500, n: 1, key: "user", gb: 900, star: 0, cut: 0, all: 0, down: 0 };
  const loads = (c) => {
    const { S } = shares(c);
    return S.map((v) => c.rps * ((1 - c.all) * v + c.all) * MS / 1e3 / W);
  };
  const solve = kKeep((c) => {
    const L = loads(c), D = shares(c).D, o = { L, busy: Math.max(...L), least: Math.min(...L), disk: Math.max(...D) * c.gb / DISK, D };
    o.cap = c.rps / o.busy;
    o.at = L.indexOf(o.busy);
    const dead = c.down ? shares(c).S.slice(c.n - c.down).reduce((a, b) => a + b, 0) : 0;
    if (o.busy >= 1) return Object.assign(o, { stuck: true, out: o.cap, bad: dead });
    const q = run(c, 14e3, 7, false), avg = (f) => {
      const b = q.filter(f);
      return b.length ? b.reduce((s, r) => s + r.took, 0) / b.length : NaN;
    };
    return Object.assign(kStats(q, c.rps), o, { one: avg((r) => !r.all && !r.bad), every: avg((r) => r.all && !r.bad) });
  });
  const LETTER = ["A", "B", "C", "D", "E", "F", "G", "H"];
  const KEY = { land: "country", day: "day", user: "user" }, like = (c, o) => solve(Object.assign({}, c, o));
  const each = (c, M) => kBars(M.L.map((v, i) => ["Shard " + LETTER[i], v, kPct(v), v >= 1 ? "bad" : "", i === M.at && v >= 1]));
  const PANELS = {
    full: (c, M) => ["Will it hold?", kRow("Requests", kN(c.rps) + "/s") + kRow("It can answer", kN(M.cap) + "/s", M.stuck ? "bad" : "good") + kRow("Data", kN(c.gb) + " GB") + kRow("Its disk", kN(DISK) + " GB") + kRow("Disk full", kPct(M.disk), M.disk > 0.9 ? "bad" : "good") + (M.stuck ? kRow("Wait after 1 minute", kMs(6e4 * (c.rps - M.out) / M.out), "bad") : "")],
    each: (c, M) => [`Split by ${KEY[c.key]}`, each(c, M) + kRow("Together they can", kN(M.cap) + "/s", M.stuck ? "bad" : "good")],
    keys: (c) => ["Which key?", kBars(["land", "day", "user"].map((k) => {
      const X = like(c, { key: k, star: 0, all: 0, down: 0 });
      return ["By " + KEY[k], X.cap, kN(X.cap) + "/s", X.cap < c.rps ? "bad" : "good", k === c.key];
    })) + kRow("If all were equal", kN(c.n * W * 1e3 / MS) + "/s")],
    star: (c, M) => ["One famous writer", kRow("Readers of this diary", kPct(FAME) + " of all") + kRow("It is on", c.cut ? Math.min(SPREAD, c.n) + " shards" : "1 shard", c.cut ? "good" : "bad") + kRow("Busiest shard", kPct(M.busy), M.stuck ? "bad" : "good") + kRow("Least busy", kPct(M.least)) + kRow("Together they can", kN(M.cap) + "/s")],
    all: (c, M) => ["One shard, or every shard", kBars([["My diary", M.one], [`Search all ${c.n}`, M.every]].filter((r) => isFinite(r[1])).map(([t, v]) => [t, v, kMs(v), ""])) + kRow("A search waits for", "the slowest") + kRow("Work for one search", `${c.n} queries`, "bad") + kRow("Busiest shard", kPct(M.busy))],
    broke: (c, M) => ["One shard is gone", kRow("Shards that work", `${c.n - c.down} of ${c.n}`) + kRow("Requests that fail", kPct(M.bad), M.bad ? "bad" : "good") + kRow("The others", "notice nothing", "good") + kRow("What helps", "a copy of each")],
    sum: (c, M) => ["The whole design", kRow("Shards", c.n) + kRow("Key", "user, scrambled") + kRow("Could serve", kN(M.cap) + "/s", "good") + kRow("Fullest disk", kPct(M.disk)) + kRow("Famous ones", "on several shards")]
  };
  SD_LIVE.sharding = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    legend: [["ask", "a query"], ["fail", "failed"]],
    slow: 16,
    cards: (c, M) => [{ k: "p99", t: "Slowest 1% over", v: M.stuck ? NaN : M.p99, fmt: (v) => isFinite(v) ? kMs(v) : "no limit", tone: M.stuck ? "bad" : "" }, kBusyCard(M.busy, c.n > 1 ? "Busiest shard" : "Database busy"), { k: "disk", t: "Fullest disk", v: M.disk, fmt: kPct, tone: M.disk > 0.9 ? "bad" : M.disk > 0.7 ? "warm" : "good" }, kFailCard(M.bad)],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Requests", (v) => kN(v) + "/s"], ["gb", "Data", (v) => kN(v) + " GB"], ["n", "Shards"], [(c) => c.n > 1 ? c.key : null, "Split by", (v) => KEY[v]], ["star", "A famous writer", (v) => v ? "yes" : "no"], [(c) => c.star ? c.cut : null, "The famous diary is on", (v) => v ? "several shards" : "one shard"], ["all", "Questions for all shards", kPct], ["down", "Shards down"]], [["Could serve", (M) => M.cap, (v) => kN(v) + "/s"], ["Busiest shard", (M) => M.busy, kPct, true], ["Fullest disk", (M) => M.disk, kPct, true], kFail, kP99]),
    operate: {
      start: { rps: 1400, gb: 3e3, n: 4, key: "land" },
      rps: [100, 5e3],
      rate: "Requests",
      counts: [{ k: "n", t: "Shards", unit: "shard", most: 8, down: "down" }],
      panels: [["each", "Each shard"], ["keys", "Which key"], ["all", "One or all"]],
      segs: [{ k: "key", t: "Split by", o: [["land", "Country"], ["day", "Day"], ["user", "User"]] }, { k: "star", t: "A famous writer", o: [[0, "No"], [1, "Yes"]] }, { k: "cut", t: "The famous diary is on", when: (S) => S.star, o: [[0, "One shard"], [1, "Several"]] }, { k: "all", t: "Questions for all shards", o: [[0, "None"], [0.1, "10%"], [0.3, "30%"]] }],
      why(c, M) {
        const b = "Shard " + LETTER[M.at];
        if (M.bad > 1e-3) return `The data of a broken shard is nowhere else, so **${kPct(M.bad)}** of requests fail. The others go on. Each shard needs a copy of its own.`;
        if (M.stuck && c.star && !c.cut) return `One diary is a quarter of all requests, and it lives on ${b}. More shards do not help: **one key always stays on one shard**.`;
        if (M.stuck && c.key === "land" && c.n > 1) return `Countries are not equal. ${b} holds the biggest one and would be **${kPct(M.busy)}** busy, while another is at ${kPct(M.least)}.`;
        if (M.stuck && c.key === "day" && c.n > 1) return `Everybody writes and reads **today**, and today is on ${b}. The others hold old days and rest.`;
        if (M.stuck) return `${c.n} shard${c.n > 1 ? "s" : ""} can answer ${kN(M.cap)} a second. ${c.all ? "Each question for all shards is work for every one of them, so more shards help less and less." : "More shards would help."}`;
        return `The busiest shard is at **${kPct(M.busy)}**, the least busy at ${kPct(M.least)}. Together they could answer **${kN(M.cap)}** a second.${c.all ? ` A question for all shards waits for the slowest: ${kMs(M.every)} instead of ${kMs(M.one)}.` : ""}`;
      },
      goals: [
        { text: "Spread **1,400** a second evenly over four shards.", test: (c, M) => c.rps >= 1400 && c.n === 4 && !M.stuck && M.busy - M.least < 0.1, win: "A scrambled user number knows no big countries and no busy days." },
        { text: "Serve **4,000** a second.", test: (c, M) => c.rps >= 4e3 && !M.stuck && M.bad < 1e-3, win: "Reading and writing both grow with the number of shards." },
        { text: "Let one **famous writer** overload a shard.", test: (c, M) => c.star === 1 && !!M.stuck, win: "Even the best key cannot split one key." },
        { text: "Serve 4,000 **with** the famous writer.", test: (c, M) => c.star === 1 && c.rps >= 4e3 && !M.stuck, win: "You treated the one special case specially." }
      ]
    }
  };
}
