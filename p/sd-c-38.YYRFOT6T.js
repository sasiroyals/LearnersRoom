import "./c.ZXCOIMIP.js";
import {
  SD_LIVE,
  kAt,
  kBars,
  kDiff,
  kDots,
  kKeep,
  kMs,
  kN,
  kPart,
  kPct,
  kPlay,
  kRow,
  kStats
} from "./c.SMPM27C7.js";
import {
  SD_CONCEPTS
} from "./c.FO75J3R7.js";
import "./c.T7L5YTII.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.heavy.38.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "multi-region": { "learn": { "idea": ["Two reasons to go multi-region: **latency** (users far from your one region wait 100-200 ms per round trip) and **surviving a region failure**. They lead to different designs, and both cost a lot, so be clear which you need.", "**Active-passive**: one region serves; another holds asynchronously replicated data and a standby stack. Failover takes minutes and loses seconds of writes. It's disaster recovery. **Active-active**: every region serves its nearby users, and losing one shifts traffic in about a minute.", "Active-active's hard problem is **writes**. Give each record a **home region** that alone writes it (partition by user or tenant), merge conflicts with **CRDTs** where the data allows, or use a globally consistent database (Spanner, CockroachDB) and pay cross-region latency on those writes. Last-writer-wins silently loses data."], "flow_title": "Choosing a multi-region design", "flow": [{ "t": "Why?", "d": "latency, or region failure" }, { "t": "Active-passive", "d": "DR: minutes, seconds lost" }, { "t": "Active-active", "d": "local serving, fast failover" }, { "t": "Writes", "d": "home region, CRDTs, or global consensus" }], "key": [{ "term": "Active-passive", "means": "One region serves; a standby region takes over after a failover." }, { "term": "Active-active", "means": "Several regions serve traffic at the same time." }, { "term": "Home region", "means": "The single region allowed to write a given record, usually chosen per user or tenant." }, { "term": "Write conflict", "means": "Two regions changing the same record before seeing each other's change." }, { "term": "Last-writer-wins", "means": "Resolving conflicts by keeping the change with the later timestamp, discarding the other." }, { "term": "CRDT", "means": "A data type whose concurrent changes always merge without conflict, such as counters and sets." }], "numbers": ["Round trips between continents: **80-200 ms**; within a continent: about **20 ms**.", "Cross-region replication is typically **seconds** behind.", "Active-active in three regions costs roughly **three** times one region's infrastructure."], "how_intro": "The three chapters on the left. Press Watch it to replay one.", "how": [{ "title": "Active-passive", "text": ["A standby region takes over after a failover.", "Protects availability, not distant users' latency."], "sim": "live" }, { "title": "Active-active with home regions", "text": ["Users are served nearby; each record has one writer region.", "No conflicts; cross-region data is copied asynchronously."], "sim": "live" }, { "title": "Conflicts when anyone can write", "text": ["Two regions can change the same record at once.", "Last-writer-wins loses data; use CRDTs, home regions or global consensus."], "sim": "live" }], "choose": [{ "q": "A B2B app has customers in the US and Europe, and European customers need their data in the EU. Design?", "option": [{ "name": "One US region for everyone", "grade": "Weak", "text": "Slow for Europeans and breaks the residency requirement.", "sim": "live" }, { "name": "Active-active with each tenant homed in its region", "grade": "Strong", "text": "Local latency, residency by design, no write conflicts.", "sim": "live" }] }, { "q": "A global e-commerce site wants writes anywhere to cut latency. Which data can use last-writer-wins?", "option": [{ "name": "Stock levels and payments", "grade": "Weak", "text": "Lost updates mean overselling or wrong balances.", "sim": "live" }, { "name": "Profile settings and preferences; keep stock and payments on a home region or a consensus database", "grade": "Strong", "text": "Accept merges where harmless, avoid them where money is involved.", "sim": "live" }] }], "tradeoffs": [{ "choice": "Goal: survive region loss", "pick": "active-passive", "over": "active-active", "why": "Much simpler and cheaper if latency for distant users is acceptable." }, { "choice": "Writes in active-active", "pick": "a home region per record", "over": "write anywhere with last-writer-wins", "why": "No silent data loss, at the cost of routing some writes further." }], "related": ["chat", "collab-editor", "news-feed"], "interview": { "when": ["When users are global, or the interviewer asks about a region failing.", "When data residency (GDPR, local laws) comes up."], "say": [{ "weak": "We'll deploy to multiple regions for availability.", "strong": "Active-active in us-east and eu-west, each tenant homed in one region so only that region writes its data; geo DNS routes users; cross-region copies are async for reads and DR. Losing a region moves its tenants' traffic to the other with their data a few seconds stale." }, { "weak": "Conflicts are resolved automatically.", "strong": "Profiles use last-writer-wins, carts are CRDT sets, and inventory and payments stay single-homed, because silently losing a stock decrement means overselling." }], "traps": ["Thinking active-passive makes distant users faster.", "Write-anywhere without a conflict strategy.", "Ignoring the cost: roughly one full stack per region."] }, "check": [{ "q": "What does active-passive multi-region mainly provide?", "options": ["Lower latency for distant users", "Recovery from a region failure", "No data loss ever"], "answer": 1, "why": "Only one region serves; the other is a standby." }, { "q": "How do home regions avoid write conflicts?", "options": ["Locks across regions", "Only one region ever writes a given record", "They don't"], "answer": 1, "why": "One writer per record, so nothing to merge." }, { "q": "What's the risk of last-writer-wins?", "options": ["Slow writes", "One of two concurrent edits is silently lost", "It needs consensus"], "answer": 1, "why": "It resolves a conflict by discarding a change." }, { "q": "Which data most needs a single home region or a consensus database?", "options": ["User display names", "Account balances", "Theme preferences"], "answer": 1, "why": "Lost or merged updates to money are unacceptable." }] }, "sim": [{ "id": "live", "title": "Multi-region systems, live", "live": "multi-region", "intro": "Half of your people live in Europe, and your servers are in America. Light itself needs time to cross the sea. You will bring the data closer and run into two people changing one thing at once.", "outro": "Read nearby, give each thing one home, and be ready to lose a region. Now Europe is waiting. Bring them closer.", "step": [{ "from": "na", "to": "geo", "msg": "One region", "kind": "how it works", "t": "All data in America", "say": "Americans get their answer quickly. A European request has to cross the sea, say hello, come back, and go again with the question. No faster server can change that.", "idea": "Distance is time.", "panel": "far" }, { "from": "na", "to": "geo", "msg": "A second region", "kind": "solution", "t": "A copy in Europe", "say": "Europe gets servers and a copy of the data. Eight in ten requests only read, and those are answered next door now. The copy is a moment behind, which hardly anybody notices.", "idea": "Bring the data to the people.", "set": { "two": 1 }, "panel": "lag" }, { "from": "na", "to": "geo", "msg": "Writing", "kind": "problem", "t": "It still crosses the sea", "say": "A change must go to America, because the real data is there. Whoever writes in Europe still waits about three times as long as an American, and one in five requests is a change.", "idea": "A copy helps you read. It does not help you write.", "panel": "far" }, { "from": "na", "to": "geo", "msg": "Write anywhere", "kind": "improvement", "t": "Both sides may change it", "say": "Now each region takes changes and tells the other one a moment later. Writing is quick everywhere. That is called **active-active**.", "idea": "Quick for all. But is it right?", "set": { "wr": "any" }, "panel": "far" }, { "from": "na", "to": "geo", "msg": "Two at once", "kind": "problem", "t": "The bread wins, the milk is gone", "say": "Ada in Boston and Ben in Berlin share a shopping list. Both add something within the same moment. The two regions do not know of each other yet, and the later change wipes out the other one.", "idea": "Two truths cannot both win.", "panel": "both" }, { "from": "na", "to": "geo", "msg": "A home for each", "kind": "solution", "t": "One place for each thing", "say": "Everybody’s own data has its home where they live, and is changed only there. A shared list has one home as well. Now most changes stay near, and nothing is lost.", "idea": "Many regions, but one home for each thing.", "set": { "wr": "home" }, "panel": "home" }, { "from": "na", "to": "geo", "msg": "America is gone", "kind": "impact", "t": "Europe carries on", "say": "One day the whole region is gone. Americans are sent to Europe. They wait longer, but it works. Only what was written in the last moment had not been copied yet.", "idea": "This is the other reason for a second region.", "set": { "dead": 1 }, "panel": "dead" }, { "from": "na", "to": "geo", "msg": "The last ticket", "kind": "trade-off", "t": "Here you have to wait", "say": "There is one ticket left, and both sides want to sell it. If each decides alone, it is sold twice. For such things one place decides, and people far away wait a little.", "idea": "What exists only once is decided in one place.", "set": { "dead": 0 }, "panel": "tick" }, { "from": "na", "to": "geo", "msg": "The price", "kind": "trade-off", "t": "More than twice", "say": "You pay for everything twice and for the copying as well. And every new part has to work in both regions. If your people live in one country, zones are enough.", "idea": "Do it for the distance, or for the worst day.", "panel": "cost" }, { "from": "na", "to": "geo", "msg": "The whole design", "kind": "complete design", "t": "What to remember", "say": "Let people read nearby. Give each piece of data one home, close to its owner. Let one place decide about money and tickets, and practise losing a region.", "idea": "The sea stays wide. Cross it as rarely as you can.", "panel": "sum" }] }], "play": { "intro": "Geo routing sends users to their nearest region. Push the traffic and see which region fills first.", "rps": 3e3, "flow": [{ "name": "N. America", "share": 0.4, "path": ["na", "geo", "rna"] }, { "name": "Europe", "share": 0.35, "path": ["eu", "geo", "reu"] }, { "name": "Asia", "share": 0.25, "path": ["as", "geo", "ras"] }], "goal": [{ "text": "Push traffic until **us-east** goes past 100%.", "overload": "rna", "hold": 2, "win": "Each region is sized for its own users, plus what it must absorb if a neighbour fails." }, { "text": "Handle **8,000** requests a second with p95 under **200 ms** and under **1%** errors.", "rps": 8e3, "p95": 200, "err": 1 }] } } });

// src/js/14-multi-region.js
{
  let run = function(c, n, seed, keep = true) {
    let A, B;
    return kPlay({
      n,
      rate: c.rps,
      seed,
      keep,
      look: 14,
      setup(s) {
        A = s.st("us", W);
        B = s.st("eu", W);
      },
      *make(r, s) {
        const eu = r.eu = s.R() < 0.5 ? 1 : 0, w = r.wr = s.R() < WRITES ? 1 : 0, who = eu ? "ue" : "ua", mine = eu ? "eu" : "us", cls = w ? "up" : "req", share = w && s.R() < SHARED;
        let at = eu && c.two ? "eu" : "us";
        if (c.dead) at = c.two ? "eu" : "us";
        const far = at !== mine, one = far ? SEA / 2 : NEAR / 2;
        if (c.dead && !c.two) {
          yield ["go", who, at, one, cls];
          r.bad = 1;
          yield ["back", who, at, one, "fail"];
          return;
        }
        yield ["go", who, at, one, "ask"];
        yield ["back", who, at, one, "ask"];
        yield ["go", who, at, one, cls];
        yield ["in", at === "us" ? A : B, s.exp(WORK), who, cls];
        const own = c.wr === "home" ? share ? s.R() < 0.5 ? "us" : "eu" : mine : "us";
        if (w && c.two && !c.dead) {
          if (c.wr !== "any" && own !== at) {
            const back = at === "us";
            r.sea = 1;
            yield [back ? "go" : "back", "us", "eu", SEA / 2, "up"];
            yield WORK;
            yield [back ? "back" : "go", "us", "eu", SEA / 2, "res"];
          } else {
            if (share && s.R() < clash(c)) r.lost = 1;
            s.side(function* () {
              yield [at === "us" ? "go" : "back", "us", "eu", LAG, r.lost ? "fail" : "cdc"];
            });
          }
        }
        yield ["back", who, at, one, "res"];
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("ua", "client", tight ? "US" : "Americans", ...kAt(0, -2.4), { small: 1 }), kPart("ue", "client", tight ? "EU" : "Europeans", ...kAt(0, 2.6), { small: 1 })], E = [];
    if (c.off) return { nodes: N, edges: E };
    N.push(kPart("us", "sql", "America", ...kAt(5, -2.4), c.dead ? { state: "dead", tag: "Gone" } : { tag: tight ? "" : c.two ? c.wr === "us" ? "Writes here" : c.wr === "home" ? "Americans’ data" : "Reads and writes" : "All data" }));
    if (!(c.dead && c.two)) E.push(["ua", "us"]);
    if (!c.two) E.push(["ue", "us"]);
    if (c.two) {
      N.push(kPart("eu", "sql", "Europe", ...kAt(5, 2.6), { low: 1, tag: tight ? "" : c.dead ? "Carries it all" : c.wr === "us" ? "Reads only" : c.wr === "home" ? "Europeans’ data" : "Reads and writes" }));
      E.push(["ue", "eu"]);
      if (c.dead) E.push(["ua", "eu"]);
      else E.push(["us", "eu"]);
    }
    return { nodes: N, edges: E };
  };
  const NEAR = 20, SEA = 90, WORK = 15, WRITES = 0.2, LAG = 150, W = 16, SHARED = 0.1, EDIT = 1e3, TRIPS = 2, PRICE = 2e3;
  const base = { rps: 200, two: 0, wr: "us", dead: 0 };
  const clash = (c) => c.two && c.wr === "any" && !c.dead ? 1 - Math.exp(-LAG / EDIT * 0.5) : 0;
  const solve = kKeep((c) => {
    const q = run(c, 14e3, 7, false).filter((r) => !r.bg), mean = (a) => a.length ? a.reduce((s, r) => s + r.t3 - r.t0, 0) / a.length : NaN, of = (eu, w) => mean(q.filter((r) => !r.bad && r.eu === eu && r.wr === w));
    return Object.assign(kStats(q, c.rps), { bad: c.dead && !c.two ? 1 : 0, er: of(1, 0), ew: of(1, 1), ar: of(0, 0), aw: of(0, 1), clash: clash(c), day: c.rps * WRITES * SHARED * clash(c) * 86400, price: PRICE * (c.two ? 2.2 : 1), gone: c.dead && c.two ? c.rps * 0.5 * WRITES * LAG / 1e3 : 0 });
  });
  const like = (c, o) => solve(Object.assign({}, c, o)), usd = (v) => "$" + kN(v);
  const PANELS = {
    far: (c, M) => ["The sea is wide", kBars([["American reads", M.ar, kMs(M.ar), ""], ["European reads", M.er, kMs(M.er), M.er > 150 ? "bad" : "good"], ["European writes", M.ew, kMs(M.ew), M.ew > 150 ? "bad" : "good"]]) + kRow("Across the sea", kMs(SEA) + " both ways") + kRow("Trips for a request", TRIPS) + kRow("Faster servers", "do not help", "bad")],
    lag: (c) => ["The copy is behind", kRow("Written in America", "at once") + kRow("Seen in Europe", `${kMs(LAG)} later`, "warm") + kRow("Reads", "8 in 10 requests", "good") + kRow("Reads cross the sea", c.two ? "no longer" : "yes", c.two ? "good" : "bad") + kRow("Writes cross the sea", c.wr === "us" ? "yes" : "no", c.wr === "us" ? "warm" : "good")],
    both: (c, M) => ["One list, two people", `<div class="st-rows">${kRow("Ada in Boston", "adds milk")}${kRow("Ben in Berlin", "adds bread")}</div>` + kRow("Second one", "wins") + kRow("On the list", c.wr === "any" ? "only bread" : "milk and bread", c.wr === "any" ? "bad" : "good") + kRow("Lists that clash", kPct(M.clash), M.clash ? "bad" : "good") + kRow("In a day", kN(M.day), M.day ? "bad" : "good")],
    home: (c, M) => ["Everybody has a home", kRow("Ada’s own data", "lives in America") + kRow("Ben’s own data", "lives in Europe") + kRow("A shared list", "has one home, too") + kRow("Writes that cross", kPct(c.wr === "home" ? SHARED / 2 : 0.5), "good") + kRow("A European write", kMs(M.ew), M.ew > 150 ? "bad" : "good") + kRow("Clashes", M.day ? kN(M.day) + " a day" : "none", M.day ? "bad" : "good")],
    dead: (c, M) => ["America is gone", kRow("Requests that fail", kPct(M.bad), M.bad ? "bad" : "good") + kRow("Americans now wait", kMs(M.ar), "warm") + kRow("Europe’s work", "×2", "warm") + kRow("Not yet copied", `the last ${kMs(LAG)}`, "warm") + kRow("That is about", `${kN(M.gone)} changes`, "warm")],
    tick: () => ["One ticket is left", kRow("Both sides may sell", "sold twice", "bad") + kRow("One place decides", "sold once", "good") + kRow("Buyers far away wait", kMs(SEA) + " more", "warm") + kRow("Names, lists, photos", "near you") + kRow("Money, tickets, rooms", "in one place")],
    cost: (c) => ["What it costs", kBars([["One region", PRICE, usd(PRICE), "good", !c.two], ["Two regions", PRICE * 2.2, usd(PRICE * 2.2), "bad", !!c.two]]) + kRow("All servers", "twice") + kRow("Copying", "a tenth more") + kRow("Every new part", "must work in both") + kRow("One country", "you do not need it")],
    sum: (c, M) => ["The whole design", kRow("Reads", "near you") + kRow("Your own data", "has a home region") + kRow("Tickets and money", "one place decides") + kRow("A region is lost", "the other carries on") + kRow("A European read", kMs(M.er), "good")]
  };
  SD_LIVE["multi-region"] = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    legend: [["up", "a change"], ["ask", "hello"], ["cdc", "a copy"]],
    slow: 8,
    cards: (c, M) => [{ k: "er", t: "A European read", v: M.er, fmt: (v) => isFinite(v) ? kMs(v) : "fails", tone: !isFinite(M.er) || M.er > 150 ? "bad" : "good" }, { k: "ew", t: "A European write", v: M.ew, fmt: (v) => isFinite(v) ? kMs(v) : "fails", tone: !isFinite(M.ew) || M.ew > 150 ? "bad" : "good" }, { k: "day", t: "Changes lost a day", v: M.day, fmt: (v) => v < 1 ? "none" : kN(v), tone: M.day >= 1 ? "bad" : "good" }, { k: "price", t: "A month", v: M.price, fmt: usd, tone: "" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Requests", (v) => kN(v) + "/s"], ["two", "Regions", (v) => v ? "America and Europe" : "America"], ["wr", "Changes are written", (v) => ({ us: "in America", any: "in the nearest region", home: "where the data has its home" })[v]], ["dead", "America", (v) => v ? "is gone" : "works"]], [["A European read", (M) => M.er, kMs, true], ["A European write", (M) => M.ew, kMs, true], ["Changes lost a day", (M) => M.day, kN, true], ["Fail", (M) => M.bad, kPct, true], ["A month", (M) => M.price, usd, true]]),
    operate: {
      start: {},
      rps: [20, 600],
      rate: "Requests",
      panels: [["far", "The way"], ["both", "Clashes"], ["home", "Homes"], ["dead", "If one is gone"]],
      segs: [{ k: "two", t: "Regions", o: [[0, "America"], [1, "America and Europe"]] }, { k: "wr", t: "Changes are written", when: (S) => S.two, o: [["us", "In America"], ["any", "In the nearest"], ["home", "In their home"]] }, { k: "dead", t: "America", o: [[0, "Works"], [1, "Is gone"]] }],
      fix(c) {
        if (!c.two) c.wr = "us";
        return c;
      },
      why(c, M) {
        if (M.bad) return "All data was in America. Now **nobody** gets an answer, in Europe either.";
        if (c.dead) return `Europe carries everybody. Americans wait **${kMs(M.ar)}** now, but they get their answer. About ${kN(M.gone)} changes had not been copied yet.`;
        if (!c.two) return `Every request from Europe crosses the sea twice and back. A read takes **${kMs(M.er)}**, and an American one ${kMs(M.ar)}.`;
        if (c.wr === "us") return `Europeans read next door, in **${kMs(M.er)}**. But a change still goes to America, and takes **${kMs(M.ew)}**.`;
        if (c.wr === "any") return `Everything is quick on both sides. But when two people change one list at the same time, one change is **lost**: ${kN(M.day)} a day.`;
        return `Everybody’s data has a home nearby, so a European write takes **${kMs(M.ew)}**. Each thing is changed in one place only, so nothing is lost.`;
      },
      goals: [
        { text: "Let Europeans **read** in under 100 ms.", test: (c, M) => M.er < 100, win: "A copy next door is worth more than any fast server." },
        { text: "Let them **write** in under 100 ms and lose **nothing**.", test: (c, M) => M.ew < 100 && M.day < 1 && !c.dead, win: "One home for each thing, and near its owner." },
        { text: "Now switch **America off**. Nobody may get an error.", test: (c, M) => c.dead === 1 && M.bad < 1e-3, win: "Slower for some, but still there." }
      ]
    }
  };
}
