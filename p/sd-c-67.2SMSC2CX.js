import {
  SD_LIVE,
  kAt,
  kBars,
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
  kRand,
  kRow,
  kStats
} from "./c.YVSSJZ5F.js";
import "./c.ZXCOIMIP.js";
import {
  SD_CONCEPTS
} from "./c.FO75J3R7.js";
import "./c.SYNBFMHN.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.heavy.67.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "unique-ids": { "learn": { "idea": ["IDs must be **unique** forever. In one database, **auto-increment** is perfect. Across many servers and shards, a single counter becomes a **bottleneck** and **single point of failure**, while separate counters collide.", "**UUIDs** (128 bits, mostly random) need no coordination at all and practically never collide. The costs: 16 bytes per ID and per index entry, and **random order**, which spreads inserts across the index and gives you no time ordering. (UUIDv7 puts a timestamp first to fix the ordering.)", "**Snowflake-style IDs** pack a millisecond timestamp, a **machine number** and a **sequence** into 64 bits. Servers only need a unique machine number (handed out once); after that they generate IDs locally at millions a second. IDs are compact and roughly time-sorted. The care point is clocks: never let them go backwards."], "flow_title": "Choosing an ID scheme", "flow": [{ "t": "One database?", "d": "auto-increment" }, { "t": "Many writers, no coordination?", "d": "UUID (v7 if order matters)" }, { "t": "Compact and time-sorted at scale?", "d": "Snowflake-style 64-bit" }, { "t": "Short public codes?", "d": "a counter or random, encoded in base62" }], "key": [{ "term": "Auto-increment", "means": "A database counter that adds one for each new row." }, { "term": "UUID", "means": "A 128-bit identifier; version 4 is random, version 7 starts with a timestamp." }, { "term": "Snowflake ID", "means": "A 64-bit ID made of timestamp, machine number and sequence." }, { "term": "Machine ID", "means": "A number unique to each ID-generating server." }, { "term": "k-sortable", "means": "Roughly in time order, good enough to sort by." }, { "term": "Base62", "means": "Writing a number with 0-9, a-z, A-Z to make it short, as in short links." }], "numbers": ["A Snowflake generator makes up to **4,096** IDs per millisecond per machine (about **4 million a second**).", "41 bits of milliseconds last about **69 years** from the chosen epoch.", "UUID: **16 bytes**; Snowflake: **8 bytes**. Across billions of rows and several indexes, that adds up."], "how_intro": "The three chapters, plus exposing IDs publicly.", "how": [{ "title": "Counters", "text": ["Simple and ordered on one database. With shards, either give each shard a different offset (shard 1 counts 1, 5, 9…) or move to a scheme that does not need a central counter."], "sim": "live" }, { "title": "UUIDs", "text": ["No coordination, unique for all practical purposes. Choose UUIDv7 when you want them in time order; plain v4 inserts land randomly in indexes."], "sim": "live" }, { "title": "Snowflake", "text": ["Timestamp first makes IDs sort by time; the machine number makes them unique across servers; the sequence handles many IDs in one millisecond."], "sim": "live" }, { "title": "Public IDs", "text": ["Sequential IDs in URLs reveal how many orders you have and invite guessing. Expose a random or encoded ID publicly, even if you use a counter inside."] }], "choose": [{ "q": "A chat app shards messages across 64 databases and needs message IDs that sort by time within a chat. What do you use?", "option": [{ "name": "Auto-increment on each shard", "grade": "Weak", "text": "IDs repeat across shards and do not sort across them." }, { "name": "Snowflake-style 64-bit IDs", "grade": "Strong", "text": "Unique without coordination, 8 bytes, and sorted by time, so `latest messages` is a range scan.", "sim": "live" }, { "name": "UUIDv4", "grade": "Good", "text": "Unique, but 16 bytes and random order, so you need a separate time column to sort." }] }, { "q": "A small internal tool with one PostgreSQL database needs IDs for tickets. What do you use?", "option": [{ "name": "A custom Snowflake service", "grade": "Weak", "text": "Complexity with no benefit at this size." }, { "name": "Auto-increment (or Postgres identity columns)", "grade": "Strong", "text": "Simple, ordered, built in. Revisit only if you shard.", "sim": "live" }] }], "tradeoffs": [{ "choice": "Many writers, ordered IDs", "pick": "Snowflake-style", "over": "a central counter", "why": "No bottleneck or single point of failure; needs machine IDs and sane clocks." }, { "choice": "No coordination at all", "pick": "UUID", "over": "Snowflake", "why": "Nothing to configure; costs 16 bytes and (for v4) random order." }], "related": ["url-shortener", "chat", "news-feed", "payments"], "interview": { "intro": "When data is sharded or written from many servers, say how IDs are made and what properties they have.", "when": ["Sharded tables.", "Short links and public codes.", "Messages or posts that must sort by time."], "say": [{ "weak": "We use auto-increment IDs.", "strong": "Post IDs are 64-bit Snowflake IDs (41-bit ms timestamp, 10-bit worker ID from ZooKeeper, 12-bit sequence), so each app server makes them locally, they are unique across shards, and sorting by ID sorts by time." }, { "weak": "UUIDs are always best.", "strong": "UUIDv4 would work, but at 16 bytes and random order it bloats indexes and slows inserts; time-ordered 64-bit IDs fit our feed queries better." }], "traps": ["Per-shard auto-increment with no offsets.", "A central ID service on every write path without thinking about its failure.", "Ignoring clock drift with time-based IDs."] }, "check": [{ "q": "Why do per-shard auto-increment counters cause problems?", "options": ["They are slow", "Every shard hands out the same numbers", "They use too much disk"], "answer": 1, "why": "Each counts from the same start." }, { "q": "What is the main downside of random UUIDv4 as a primary key?", "options": ["Collisions are common", "16 bytes and random order, so inserts scatter across the index", "They need a central server"], "answer": 1, "why": "Uniqueness is fine; size and order are the costs." }, { "q": "What makes Snowflake IDs sort by time?", "options": ["The timestamp is in the highest bits", "They are random", "A database sorts them"], "answer": 0, "why": "Time first, then machine, then sequence." }, { "q": "What must each Snowflake generator have that no other has?", "options": ["Its own clock", "A unique machine number", "Its own database"], "answer": 1, "why": "That is what keeps IDs from different servers apart." }] }, "sim": [{ "id": "live", "title": "Unique IDs, live", "live": "unique-ids", "intro": "Every order in a shop needs a number that no other order has. With one server that is easy: count. With many servers it becomes a real question. The numbers on this board are really made, and mistakes in them are counted.", "outro": "You counted, handed out blocks, rolled dice, and built a number from the time. You also saw a clock run backwards. Now choose how the numbers are made.", "step": [{ "from": "client", "to": "app1", "msg": "Count", "kind": "how it works", "t": "One counter", "say": "A counter gives each order the next number: 1, 2, 3. Never twice, and always in order. 400 orders a second are nothing to it.", "idea": "The simplest way, and for most shops enough.", "panel": "next" }, { "from": "client", "to": "app1", "msg": "A big sale", "kind": "problem", "t": "Everybody waits for a number", "say": "Now there are four shop servers and 3,000 orders a second. The counter gives one number at a time, 2,000 a second at most. The servers are idle, and all stand in line at one small part.", "idea": "What everybody needs one by one sets the limit.", "set": { "rps": 3e3, "n": 4 }, "panel": "cnt" }, { "from": "client", "to": "app1", "msg": "It is down", "kind": "impact", "t": "No number, no order", "say": "The sale is over, and the counter breaks. The shop servers and the database are fine. But without a number nobody can order anything.", "idea": "One small part, and everything stands still.", "set": { "rps": 1500, "dead": 1 }, "panel": "dead" }, { "from": "client", "to": "app1", "msg": "Blocks", "kind": "solution", "t": "Take a hundred thousand at once", "say": "Each server now fetches a whole **block** of 100,000 numbers and counts on by itself. The counter is asked every few minutes, and if it is down for a while nobody notices.", "idea": "Ask rarely, and take a lot.", "set": { "how": "block" }, "panel": "dead" }, { "from": "client", "to": "app1", "msg": "Out of order", "kind": "trade-off", "t": "A newer order, a smaller number", "say": "But the servers count in different blocks. An order from now may get 104,211, and one from a minute ago 385,007. So “newest first” cannot simply sort by the number any more.", "idea": "Unique, but the numbers say nothing about time.", "set": { "dead": 0 }, "panel": "order" }, { "from": "client", "to": "app1", "msg": "Roll the dice", "kind": "how it works", "t": "Random, and nobody is asked", "say": "Each server simply rolls a very long random number, a **UUID**. With 122 random bits, two equal ones will practically never come. No counter, no blocks, nothing to set up.", "idea": "So many numbers that chance is safe.", "set": { "how": "random" }, "panel": "next" }, { "from": "client", "to": "app1", "msg": "All over the place", "kind": "problem", "t": "The database pays for it", "say": "A table is sorted by its number. New orders in order go to the end, on a page that is in memory. Random ones go **anywhere**, and the page has to be fetched from disk first. At 3,000 orders a second that is too much.", "idea": "What is easy to make can be hard to store.", "set": { "rps": 3e3 }, "panel": "write" }, { "from": "client", "to": "app1", "msg": "Time first", "kind": "solution", "t": "Time, machine, and which one", "say": "Now the number is put together: first the **millisecond**, then the number of the machine, then a small counter for this millisecond. Every server makes its own, and they still sort by time.", "idea": "The front of the number is the clock.", "set": { "how": "time" }, "panel": "bits" }, { "from": "client", "to": "app1", "msg": "The clock", "kind": "problem", "t": "A clock jumps back", "say": "Clocks are corrected now and then. One machine's clock jumps back 20 ms, it lives through them again, and makes the **same numbers** again.", "idea": "If the number comes from the clock, the clock must not go back.", "set": { "clock": 1, "guard": 0 }, "panel": "clock" }, { "from": "client", "to": "app1", "msg": "Wait", "kind": "improvement", "t": "Better late than twice", "say": "The machine remembers the last time it used. If the clock shows less, it waits until the time is new again. That is 20 ms, once in a long while.", "idea": "Never go back before the last number.", "set": { "guard": 1 }, "panel": "clock" }, { "from": "client", "to": "app1", "msg": "The whole design", "kind": "complete design", "t": "Which one to take", "say": "One small shop: count. No order needed: a UUID. Many machines and newest first: time, machine, counter. Newer UUIDs (version 7) also start with the time.", "idea": "Ask what the number must tell you.", "set": { "clock": 0 }, "panel": "sum" }] }], "play": { "intro": "Two app servers create posts with IDs they make themselves, and save them to the posts database. Push the traffic and see what fills.", "rps": 3e3, "flow": [{ "name": "Posts on server A", "share": 0.5, "path": ["client", "app1", "db"] }, { "name": "Posts on server B", "share": 0.5, "path": ["client", "app2", "db"] }], "node": [{ "id": "app1", "n": 1, "cap": 3e3 }, { "id": "app2", "n": 1, "cap": 3e3 }, { "id": "db", "cap": 4e3 }], "goal": [{ "text": "Push traffic until the **Posts database** goes past 100%.", "overload": "db", "hold": 2, "win": "Making IDs on each server costs nothing; storing the posts is the real work." }, { "text": "Serve **20,000** requests a second with p95 under **120 ms** and under **1%** errors.", "rps": 2e4, "p95": 120, "err": 1 }, { "text": "At **5,000** a second, **kill a server** and keep errors under **1%**.", "rps": 5e3, "killed": true, "err": 1, "win": "Spare capacity means one dead server does not hurt anyone." }] } } });

// src/js/14-unique-ids.js
{
  let run = function(c, n, seed, keep = true) {
    let C, D;
    return kPlay({
      n,
      rate: c.rps,
      seed,
      keep,
      look: 3.5,
      setup(s) {
        C = s.st("cnt", 1);
        D = s.st("db", DW);
      },
      *make(r, s) {
        yield ["go", "u", "app", RTT / 2];
        if (c.how === "counter") {
          yield ["go", "app", "cnt", 0.5, "up"];
          if (c.dead) {
            r.bad = 1;
            yield ["back", "app", "cnt", 0.5, "fail"];
            yield ["back", "u", "app", RTT / 2, "fail"];
            return;
          }
          yield ["in", C, CMS, "app", "up"];
          yield ["back", "app", "cnt", 0.5];
        }
        yield ["go", "app", "db", 0.5, "ask"];
        yield ["in", D, s.exp(DMS) + (c.how === "random" && s.R() < COLDS ? COLD : 0), "app", "ask"];
        yield ["back", "app", "db", 0.5];
        yield ["back", "u", "app", RTT / 2];
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", "Buyers", 0, 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c), cnt = c.how === "counter" || c.how === "block";
    N.push(kPart("app", "app", c.n > 1 ? `${tight ? "Shops" : "Shop servers"} ×${c.n}` : tight ? "Shop" : "Shop server", 3.4, 0, Object.assign({ n: Math.min(6, c.n) }, c.how === "time" && c.clock ? { state: c.guard ? "ok" : "hot", tag: tight ? "" : "Clock jumped back" } : c.how === "time" ? { tag: "Makes its own" } : c.how === "random" ? { tag: "Rolls the dice" } : {})), kPart("db", "sql", "Orders", 7.2, 0.8, kLoad(M.db)));
    E.push(["u", "app"], ["app", "db"]);
    if (cnt) {
      N.push(kPart("cnt", "registry", "Counter", ...kAt(4.1, -3.3), Object.assign({ small: 1 }, c.dead ? { state: "dead", tag: "Down" } : kLoad(M.cnt), c.how === "block" && !c.dead ? { tag: "Hardly asked" } : {})));
      E.push(c.how === "block" ? ["app", "cnt", "dash"] : ["app", "cnt"]);
    }
    return { nodes: N, edges: E };
  };
  const RTT = 40, CMS = 0.5, DW = 8, DMS = 1, COLD = 4, COLDS = 0.6, BLOCK = 1e5, BACK = 20;
  const base = { rps: 400, n: 1, how: "counter", dead: 0, clock: 0, guard: 1 };
  const make = kKeep((c) => {
    const R = kRand(11), T = [], last = {}, next = {};
    let t = 0, k = 0, waits = 0;
    const free = {};
    let blocks = 0;
    const span = Math.max(800, 2e4 / c.rps * 20);
    while (t < span && T.length < 9e3) {
      t += -Math.log(1 - R()) * 1e3 / c.rps;
      const m = Math.floor(R() * c.n);
      let id;
      if (c.how === "counter") id = ++k;
      else if (c.how === "block") {
        if (free[m] == null) free[m] = blocks++ * BLOCK + Math.floor(R() * BLOCK * 0.9);
        id = free[m]++;
      } else if (c.how === "random") id = R();
      else {
        let w = Math.floor(t) - (c.clock && m === 0 && t > span / 2 ? BACK : 0);
        if (c.guard && last[m] != null && w < last[m]) {
          waits = Math.max(waits, last[m] - w);
          w = last[m];
        }
        if (w !== last[m]) next[m] = 0;
        last[m] = w;
        id = (w * 1024 + m) * 4096 + next[m]++;
      }
      T.push([t, id]);
    }
    const seen = /* @__PURE__ */ new Set();
    let twice = 0;
    T.forEach(([, id]) => {
      if (seen.has(id)) twice++;
      seen.add(id);
    });
    let bad = 0, pairs = 0;
    for (let i = 0; i < 2e4; i++) {
      const a = T[Math.floor(R() * T.length)], b = T[Math.floor(R() * T.length)];
      if (b[0] - a[0] < 10) continue;
      pairs++;
      if (b[1] < a[1]) bad++;
    }
    return { T, twice, wrong: pairs ? bad / pairs : 0, waits };
  });
  const insert = (c) => DMS + (c.how === "random" ? COLDS * COLD : 0), asks = (c) => c.how === "counter" ? c.rps : c.how === "block" ? c.rps / BLOCK : 0;
  const solve = kKeep((c) => {
    const I = make({ rps: c.rps, n: c.n, how: c.how, clock: c.how === "time" ? c.clock : 0, guard: c.guard }), cnt = asks(c) * CMS / 1e3, ok = c.how === "counter" && c.dead ? 0 : 1, db = ok * c.rps * insert(c) / 1e3 / DW, o = { cnt, db, twice: I.twice, wrong: I.wrong, waits: I.waits, busy: Math.max(cnt, db), at: cnt > db ? "the counter" : "the database", cap: Math.min(c.how === "counter" ? 1e3 / CMS : Infinity, DW * 1e3 / insert(c)) };
    if (o.busy >= 1 && ok) return Object.assign(o, { stuck: true, out: o.cap, bad: 0 });
    return Object.assign(kStats(run(c, 14e3, 7, false), c.rps), o);
  });
  const NAME = { counter: "One counter", block: "Blocks", random: "Random", time: "Time and machine" }, like = (c, o) => solve(Object.assign({}, c, { dead: 0, clock: 0, guard: 1 }, o));
  const few = (c) => make({ rps: c.rps, n: c.n, how: c.how, clock: 0, guard: 1 }).T.slice(0, 5);
  const word = (c, id) => c.how === "random" ? Math.floor(id * 4294967295).toString(16).padStart(8, "0") + "…" : c.how === "time" ? `${Math.floor(id / 4096 / 1024)} · ${Math.floor(id / 4096) % 1024 + 1} · ${id % 4096}` : kN(id).length > 8 ? Math.round(id).toLocaleString("en") : String(id);
  const PANELS = {
    next: (c, M) => ["The next five orders", few(c).map(([, id], i) => kRow(`Order ${i + 1}`, c.how === "counter" || c.how === "block" ? Math.round(id).toLocaleString("en") : word(c, id))).join("") + kRow(c.how === "time" ? "That is" : "In order", c.how === "time" ? "ms · machine · which" : M.wrong > 0.01 ? "no" : "yes", c.how === "time" ? "" : M.wrong > 0.01 ? "bad" : "good")],
    cnt: (c, M) => ["Everybody asks the counter", kRow("Orders", kN(c.rps) + "/s") + kRow("One number takes", kMs(CMS)) + kRow("It can give", kN(1e3 / CMS) + "/s", M.cnt >= 1 ? "bad" : "good") + kRow("It is busy", kPct(M.cnt), M.cnt >= 1 ? "bad" : "") + (M.stuck ? kRow("Wait after 1 minute", kMs(6e4 * (c.rps - M.out) / M.out), "bad") : "")],
    dead: (c, M) => ["The counter is down", kRow("Orders taken", kPct(1 - M.bad), M.bad ? "bad" : "good") + kRow("Orders that fail", kN(c.rps * M.bad) + "/s", M.bad ? "bad" : "good") + (c.how === "block" ? kRow("A block lasts", kMs(BLOCK / (c.rps / c.n) * 1e3), "good") : "") + kRow("Everything else", "works")],
    order: (c) => ["Newer order, smaller number", kBars(["counter", "block", "random", "time"].map((h) => {
      const X = like(c, { how: h, rps: Math.min(c.rps, 1500) });
      return [NAME[h], X.wrong, kPct(X.wrong), X.wrong > 0.01 ? "bad" : "good", h === c.how];
    })) + kRow("“Newest first” works", like(c, { rps: 1500 }).wrong > 0.01 ? "no" : "yes")],
    write: (c) => ["One order into the table", kBars(["block", "random", "time"].map((h) => [NAME[h], insert({ how: h }), kMs(insert({ how: h })), h === "random" ? "bad" : "good", h === c.how])) + kRow("Random ones go", "all over the index") + kRow("The database can", kN(DW * 1e3 / insert(c)) + "/s")],
    bits: () => ["One number, 64 bits", kBars([["Milliseconds", 41, "41 bits"], ["Machine", 10, "10 bits"], ["Which one", 12, "12 bits"]].map((r) => [...r, ""])) + kRow("Lasts", "69 years") + kRow("Machines", "1,024") + kRow("Each can make", "4,096 a ms")],
    clock: (c, M) => ["A clock jumps back 20 ms", kRow("Lives through again", "20 ms") + kRow("Numbers used twice", M.twice || "none", M.twice ? "bad" : "good") + kRow("The machine", c.guard ? "waits 20 ms" : "goes on", c.guard ? "good" : "bad")],
    sum: (c, M) => ["The whole design", kRow("Made by", "each machine") + kRow("Asks anybody", "no", "good") + kRow("In order", "to the millisecond") + kRow("Length", "64 bits") + kRow("Could take", kN(M.cap) + " orders/s", "good")]
  };
  SD_LIVE["unique-ids"] = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    legend: [["up", "asks for a number"], ["ask", "saves the order"], ["fail", "failed"]],
    slow: 14,
    cards: (c, M) => [{ k: "p99", t: "Slowest 1% over", v: M.stuck ? NaN : M.p99, fmt: (v) => isFinite(v) ? kMs(v) : M.bad === 1 ? "–" : "no limit", tone: M.stuck ? "bad" : "" }, { k: "busy", t: "Busiest part", v: M.busy, fmt: kPct, tone: M.busy >= 0.9 ? "bad" : M.busy >= 0.7 ? "warm" : "good" }, { k: "wrong", t: "In the wrong order", v: M.wrong, fmt: kPct, tone: M.wrong > 0.01 ? "warm" : "good" }, M.twice ? { k: "twice", t: "Numbers used twice", v: M.twice, fmt: (v) => kN(v), tone: "bad" } : kFailCard(M.bad)],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Orders", (v) => kN(v) + "/s"], ["n", "Shop servers"], ["how", "Numbers come from", (v) => ({ counter: "one counter", block: "blocks", random: "dice", time: "time and machine" })[v]], ["dead", "The counter", (v) => v ? "is down" : "works"], [(c) => c.how === "time" ? c.clock : null, "Clock of one machine", (v) => v ? "jumped back" : "fine"], [(c) => c.how === "time" && c.clock ? c.guard : null, "The machine then", (v) => v ? "waits" : "goes on"]], [["Could take", (M) => M.cap, (v) => kN(v) + "/s"], ["In the wrong order", (M) => M.wrong, kPct, true], ["Numbers used twice", (M) => M.twice, (v) => kN(v), true], kFail, kP99]),
    operate: {
      start: { rps: 1500, n: 4 },
      rps: [100, 8e3],
      rate: "Orders",
      panels: [["next", "Five numbers"], ["order", "Order"], ["write", "Writing"]],
      segs: [{ k: "how", t: "Numbers come from", o: [["counter", "Counter"], ["block", "Blocks"], ["random", "Dice"], ["time", "Time"]] }, { k: "dead", t: "The counter", when: (S) => S.how === "counter" || S.how === "block", o: [[0, "Works"], [1, "Is down"]] }, { k: "clock", t: "Clock of one machine", when: (S) => S.how === "time", o: [[0, "Fine"], [1, "Jumps back"]] }, { k: "guard", t: "The machine then", when: (S) => S.how === "time" && S.clock, o: [[0, "Goes on"], [1, "Waits"]] }],
      why(c, M) {
        if (M.bad === 1) return "Every order needs a number, and the only part that can give one is down. **No number, no order.**";
        if (M.twice) return `The machine lived through 20 ms twice and made the same numbers again. **${M.twice}** orders now share a number with another one.`;
        if (M.stuck) return M.cnt >= 1 ? `The counter gives one number at a time, ${kN(1e3 / CMS)} a second at most. More shop servers only make its queue longer.` : `The database can take **${kN(M.cap)}** orders a second. ${c.how === "random" ? "Random numbers land all over the index, and most of those pages have to be fetched from disk first." : "It is time for shards."}`;
        return { counter: `One counter, perfect order, and it is **${kPct(M.cnt)}** busy.`, block: `Each machine has ${kN(BLOCK)} numbers of its own and asks for new ones every ${kMs(BLOCK / (c.rps / c.n) * 1e3)}. But a newer order often has a **smaller** number: ${kPct(M.wrong)} of pairs.`, random: `Nobody asks anybody. But the numbers say nothing about time, and each order costs the database **${kMs(insert(c))}** instead of ${kMs(DMS)}.`, time: `Each number starts with the time, so they are in order to the millisecond, and nobody has to be asked.${c.clock ? " The machine whose clock jumped **waited** until its time was new again." : ""}` }[c.how];
      },
      goals: [
        { text: "Overload the **counter**.", test: (c, M) => c.how === "counter" && M.cnt >= 1, win: "One part that everybody needs is always the limit." },
        { text: "Take **5,000** orders a second, in any order.", test: (c, M) => c.rps >= 5e3 && !M.stuck && M.bad < 0.01, win: "Nobody waits for a number any more." },
        { text: "Now with numbers **in the order of time**.", test: (c, M) => c.rps >= 5e3 && !M.stuck && M.wrong < 0.01 && M.bad < 0.01, win: "The time is the front part of the number." },
        { text: "Let a clock **jump back**, and use no number twice.", test: (c, M) => c.how === "time" && c.clock === 1 && !M.twice, win: "Better 20 ms late than twice." }
      ]
    }
  };
}
