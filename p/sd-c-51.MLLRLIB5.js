import "./c.ZXCOIMIP.js";
import {
  SD_LIVE,
  kAt,
  kBars,
  kDiff,
  kDots,
  kFail,
  kKeep,
  kMs,
  kN,
  kP99,
  kPart,
  kPct,
  kPlay,
  kRow,
  kStats,
  kWater
} from "./c.ZRJI6443.js";
import {
  SD_CONCEPTS
} from "./c.FO75J3R7.js";
import "./c.MDPNK7B2.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.heavy.51.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "regions-zones": { "learn": { "idea": ["A **region** is a geographic area (us-east-1, europe-west1) with several **availability zones**: separate data centres with independent power, cooling and networking, close enough for about a millisecond between them. Zones fail independently, so a fire or power cut takes out one, not the region.", "Run in **at least two, usually three zones**: servers in each, load balancers across them, and databases with a synchronous standby in another zone (RDS Multi-AZ, Cloud SQL HA). Each zone must have spare capacity to absorb a lost zone's share: 50% with two zones, a third with three.", "Regions are far apart, so copies between them are asynchronous and failing over between regions is a bigger, deliberate step (see Multi-region). Also mind data residency (which country data lives in) and that traffic between zones and regions is billed."], "flow_title": "Surviving a zone failure", "flow": [{ "t": "Spread", "d": "servers in 2-3 zones" }, { "t": "Spare", "d": "each zone can absorb a lost one" }, { "t": "Sync standby", "d": "database copy in another zone" }, { "t": "Health checks", "d": "traffic leaves the failed zone" }], "key": [{ "term": "Region", "means": "A geographic area containing several availability zones." }, { "term": "Availability zone", "means": "One or more data centres with independent power and networking, about a millisecond from the others in its region." }, { "term": "Multi-AZ", "means": "Running copies in more than one zone so one can fail." }, { "term": "N+1 capacity", "means": "Enough capacity to lose one unit (server, zone) and still carry the load." }, { "term": "Data residency", "means": "A rule that data must stay in a given country or region." }], "numbers": ["Between zones in a region: about **1 ms** or less. Between continents: **60-200 ms**.", "Two zones need **50%** spare to survive one failing; three zones need **33%**.", "A managed Multi-AZ database usually fails over in **one to two minutes**."], "how_intro": "The three chapters on the left. Press Watch it to replay one.", "how": [{ "title": "A zone fails", "text": ["Health checks move traffic; the standby database takes over with every committed write.", "The remaining zones must have room for the load."], "sim": "live" }, { "title": "How much spare", "text": ["With N zones, run at most (N − 1) ÷ N busy.", "Three zones: less spare than two, and a majority survives."], "sim": "live" }, { "title": "Zones are close, regions far", "text": ["Synchronous copies between zones are cheap; between regions they're slow.", "So regions are a separate decision."], "sim": "live" }], "choose": [{ "q": "A new production service on AWS. Where do you run it?", "option": [{ "name": "One zone, to keep it simple", "grade": "Weak", "text": "Any zone outage is a full outage.", "sim": "live" }, { "name": "Three zones in one region, with capacity to lose one, and a Multi-AZ database", "grade": "Strong", "text": "Survives the common big failure for modest cost.", "sim": "live" }, { "name": "Three regions, active-active", "grade": "Good", "text": "Survives more, but far more cost and complexity than most services need on day one.", "sim": "live" }] }, { "q": "An etcd cluster for leader election: two zones or three?", "option": [{ "name": "Two zones, two and one nodes", "grade": "Weak", "text": "Losing the zone with two nodes loses the majority.", "sim": "live" }, { "name": "Three zones, one node each", "grade": "Strong", "text": "Any one zone can fail and a majority remains.", "sim": "live" }] }], "tradeoffs": [{ "choice": "Zones", "pick": "three zones with a third spare", "over": "one zone", "why": "Survives a building failing for about a millisecond of write latency and some idle capacity." }, { "choice": "Synchronous copies", "pick": "between zones", "over": "between regions", "why": "A millisecond is affordable on every write; a hundred is not." }], "related": ["url-shortener", "payments", "chat"], "interview": { "when": ["When describing deployment and high availability in any design.", 'When asked "what if a data centre fails?"'], "say": [{ "weak": "We deploy to AWS so it's highly available.", "strong": "Servers in three AZs behind an ALB, each zone with room for a third more load, and RDS Multi-AZ with a synchronous standby, so losing a zone loses no committed data and fails over in a minute or two." }, { "weak": "We use two zones.", "strong": "Two zones means each must run at 50% so either can carry everything; three zones cuts the spare to a third and keeps a majority for anything quorum-based." }], "traps": ["Spreading over zones without spare capacity.", "Synchronous replication across continents.", "Forgetting that the single primary database is still a bottleneck."] }, "check": [{ "q": "What is an availability zone?", "options": ["A country", "One or more data centres with independent power, close to the others in its region", "A CDN edge"], "answer": 1, "why": "Zones fail independently but are close together." }, { "q": "With three zones, how busy can each run and still survive losing one?", "options": ["90%", "About 67%", "33%"], "answer": 1, "why": "The other two must carry everything: 2/3 each." }, { "q": "Why is cross-region replication usually asynchronous?", "options": ["It's cheaper to configure", "Waiting 60-150 ms on every write is too slow", "Regions don't support sync"], "answer": 1, "why": "Distance means latency." }, { "q": "What does a Multi-AZ database's synchronous standby protect against?", "options": ["Bad deploys deleting data", "Losing a zone without losing committed writes", "Region failure"], "answer": 1, "why": "It's a live copy in another building; it copies mistakes too." }] }, "sim": [{ "id": "live", "title": "Regions and zones, live", "live": "regions-zones", "intro": "Your shop runs in one building. One night the power fails there. You will spread the shop over several buildings and find out how many servers that really takes.", "outro": "Several zones, enough left if one goes dark, and the data in two of them. Now zone A has just gone dark. Get the shop back.", "step": [{ "from": "users", "to": "lb", "msg": "One building", "kind": "how it works", "t": "Everything in zone A", "say": "Six servers and the database stand in the same place. A cloud **region** has several such places, called **zones**. Each has its own power and cooling. You use just one of them.", "idea": "It works, as long as the lights are on.", "panel": "where" }, { "from": "users", "to": "lb", "msg": "The lights go out", "kind": "problem", "t": "And all is gone", "say": "The power fails in zone A. Servers and database are off at the same moment. Six servers were no help, because they all stood in one place.", "idea": "Many in one place are still one.", "set": { "dead": 1 }, "panel": "where" }, { "from": "users", "to": "lb", "msg": "Two zones", "kind": "solution", "t": "Two servers in each", "say": "The shop now stands in two zones, a millisecond or two apart. Requests go to both. The database has a copy in zone B that always holds the same.", "idea": "Do not put everything in one house.", "set": { "dead": 0, "z": 2, "n": 2, "copy": 1 }, "panel": "load" }, { "from": "users", "to": "lb", "msg": "One goes dark", "kind": "problem", "t": "The other cannot carry it", "say": "Zone A is dark, and zone B gets everything. The copy has taken over, so the data is there. But two servers are left, and they would have to do the work of three.", "idea": "Two halves are not enough if one half must do it all.", "set": { "dead": 1, "up": 1 }, "panel": "load" }, { "from": "users", "to": "lb", "msg": "Enough on each side", "kind": "solution", "t": "Each can do it alone", "say": "Now each zone has enough servers for all the work. If one goes dark, the other is busy but holds. On normal days more than half of them have nothing to do.", "idea": "Buy for the bad day, not for the good one.", "set": { "n": 4 }, "panel": "spare" }, { "from": "users", "to": "lb", "msg": "Three zones", "kind": "improvement", "t": "Less to spare", "say": "With three zones, two are left when one goes dark. So each needs only half of the work, and not all of it. Six servers do what took eight before.", "idea": "The more parts, the smaller the part you lose.", "set": { "z": 3, "n": 2 }, "panel": "spare" }, { "from": "users", "to": "lb", "msg": "The database", "kind": "insight", "t": "It must stand in two zones, too", "say": "Servers are quickly replaced. Data is not. The copy in zone B got every order before the buyer heard “done”, so nothing is lost. After about 30 seconds it is the main one.", "idea": "Servers can be many. Data must be safe.", "panel": "db" }, { "from": "users", "to": "lb", "msg": "Back and forth", "kind": "trade-off", "t": "Ten questions for a page", "say": "All is well again. But a page now asks ten small questions, and two in three pages ask in another zone. It takes a little longer, and you pay for every gigabyte that crosses, on both sides.", "idea": "Near is not the same as here.", "set": { "dead": 0, "up": 0, "chat": 1 }, "panel": "way" }, { "from": "users", "to": "lb", "msg": "Stay in the zone", "kind": "solution", "t": "Ask the copy next door", "say": "Each zone gets a copy to read from, and servers ask the one in their own zone. Hardly anything crosses now. Only orders still go to the main one.", "idea": "Read at home.", "set": { "home": 1 }, "panel": "way" }, { "from": "users", "to": "lb", "msg": "And the whole region?", "kind": "trade-off", "t": "Zones do not help there", "say": "Zones protect you from a broken building, not from a broken region. For that you need a second region, much further away. That is slower, costs more and is a chapter of its own.", "idea": "Decide which bad day you want to survive.", "panel": "region" }, { "from": "users", "to": "lb", "msg": "The whole design", "kind": "complete design", "t": "What to remember", "say": "Use three zones. Have enough left if one goes dark. Keep the data in two of them at least, and let servers ask in their own zone.", "idea": "Then a power cut is only a bad day for the power company.", "panel": "sum" }] }], "play": { "intro": "The load balancer spreads traffic over three zones' servers and the primary database. Push the traffic and see what fills.", "rps": 2e3, "flow": [{ "name": "Zone a", "share": 0.34, "path": ["users", "lb", "a1", "dba"] }, { "name": "Zone b", "share": 0.33, "path": ["users", "lb", "b1", "dba"] }, { "name": "Zone c", "share": 0.33, "path": ["users", "lb", "c1", "dba"] }], "goal": [{ "text": "Push traffic until the **primary database** goes past 100%.", "overload": "dba", "hold": 2, "win": "Zones multiply app servers easily; the single primary is still one machine." }, { "text": "Handle **6,000** requests a second with p95 under **200 ms** and under **1%** errors.", "rps": 6e3, "p95": 200, "err": 1 }] } } });

// src/js/14-regions-zones.js
{
  let run = function(c, n, seed, keep = true) {
    const L = [];
    for (let i = c.dead ? 1 : 0; i < c.z; i++) L.push(i);
    const at = dbZone(c);
    let S = [], D;
    return kPlay({
      n,
      rate: c.rps,
      seed,
      keep,
      look: 9,
      setup(s) {
        S = L.map((i) => s.st("z" + i, c.n * W));
        D = s.st("db", DBW);
      },
      *make(r, s) {
        const k = Math.floor(s.R() * L.length), id = "z" + L[k];
        if (!L.length) {
          yield ["go", "u", "z0", RTT / 2];
          r.bad = 1;
          yield ["back", "u", "z0", RTT / 2, "fail"];
          return;
        }
        yield ["go", "u", id, RTT / 2];
        yield ["in", S[k], s.exp(WORK), "u"];
        if (at < 0) {
          r.bad = 1;
          yield ["back", "u", id, RTT / 2, "fail"];
          return;
        }
        const db = c.home ? "d" + L[k] : "d" + at, t = c.home ? NEAR : trip(L[k], at);
        yield ["go", id, db, t / 2, "up", 40];
        yield asks(c) * DBMS + (asks(c) - 1) * t;
        yield ["back", id, db, t / 2, "res", 40];
        yield ["back", "u", id, RTT / 2, "res"];
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", "Buyers", 0, 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c), hot = M.busy, at = dbZone(c), ys = c.z === 1 ? [0] : c.z === 2 ? [-2.4, 2.2] : [-3.4, 0, 3.4];
    for (let i = 0; i < c.z; i++) {
      const dead = c.dead && i === 0, main = i === at || at < 0 && i === 0, has = main || i === 0 || c.copy && i === 1 || c.home;
      N.push(kPart("z" + i, "app", `Zone ${"ABC"[i]} ×${c.n}`, ...kAt(4.4, ys[i]), Object.assign({ n: Math.min(6, c.n), low: i ? 1 : 0, small: c.z > 2 ? 1 : 0, tag: tight ? "" : dead ? "Dark" : hot >= 1 ? "Overloaded" : kPct(hot) + " busy" }, dead ? { state: "dead" } : { state: hot >= 1 ? "over" : hot >= 0.8 ? "warm" : "ok" })));
      E.push(["u", "z" + i]);
      if (has) N.push(kPart("d" + i, "sql", main ? "Database" : "Copy", ...kAt(9, ys[i]), Object.assign({ small: 1 }, dead ? { state: "dead" } : {})));
    }
    for (let i = 0; i < c.z; i++) if (c.home) E.push(["z" + i, "d" + i]);
    else if (at >= 0) E.push(["z" + i, "d" + at]);
    else E.push(["z" + i, "d0"]);
    if (c.copy && c.z > 1) E.push(["d0", "d1", "dash"]);
    if (c.home && c.z > 2) E.push(["d1", "d2", "dash"]);
    return { nodes: N, edges: E };
  };
  const RTT = 40, WORK = 40, W = 4, ONE = 100, DBW = 32, DBMS = 5, NEAR = 0.5, FAR = 1.5, ASKS = 10, PRICE = 70, KB = 20, GB = 0.01 * 2, MONTH = 30 * 86400, TAKEOVER = 30;
  const base = { rps: 300, z: 1, n: 6, dead: 0, copy: 0, up: 0, chat: 0, home: 0 };
  const live = (c) => c.z - (c.dead ? 1 : 0), cap = (c) => live(c) * c.n * ONE;
  const dbZone = (c) => !c.dead ? 0 : c.copy && c.up && c.z > 1 ? 1 : -1;
  const trip = (a, b) => a === b ? NEAR : FAR, asks = (c) => c.chat ? ASKS : 1;
  const cross = (c) => {
    if (c.z < 2 || c.home) return 0;
    const l = live(c);
    return (l - 1) / l;
  };
  const moved = (c) => c.rps * asks(c) * KB * cross(c) * MONTH / 1e6;
  const solve = kKeep((c) => {
    const k = cap(c), X = { busy: k ? c.rps / k : Infinity, left: live(c), servers: c.z * c.n, gb: moved(c), price: c.z * c.n * PRICE + moved(c) * GB }, down = !k || dbZone(c) < 0;
    if (down) return Object.assign(X, { p50: NaN, p99: NaN, avg: NaN, bad: 1, out: 0 });
    return X.busy >= 1 ? Object.assign(X, { stuck: true, out: k, bad: 0 }) : Object.assign(kStats(run(c, 12e3, 7, false), c.rps), X);
  });
  const like = (c, o) => solve(Object.assign({}, c, o)), usd = (v) => "$" + kN(v);
  const must = (c, z) => {
    const need = Math.ceil(c.rps / ONE / 0.8 - 1e-9), each = z > 1 ? Math.ceil(need / (z - 1)) : need;
    return { each, all: each * z, need };
  };
  const PANELS = {
    where: (c) => ["Where is it?", kRow("Region", "one part of a country") + kRow("Zone", "one or more buildings") + kRow("Its own", "power, cooling, net") + kRow("Zones here", c.z) + kRow("One building fails", c.z > 1 ? "the shop goes on" : "the shop is gone", c.z > 1 ? "good" : "bad")],
    load: (c, M) => ["Can the rest carry it?", kBars([["Asked for", c.rps, kN(c.rps) + "/s", ""], ["All zones can do", c.z * c.n * ONE, kN(c.z * c.n * ONE) + "/s", "good"], [c.dead ? "What is left" : "With one dark", (c.z - 1) * c.n * ONE, kN((c.z - 1) * c.n * ONE) + "/s", (c.z - 1) * c.n * ONE <= c.rps ? "bad" : "good", true]]) + kRow("Servers now", `${live(c) * c.n} of ${c.z * c.n}`) + kRow("They are busy", isFinite(M.busy) ? kPct(M.busy) : "–", M.busy >= 1 ? "bad" : "good") + kRow("Requests that fail", M.stuck ? "more and more" : kPct(M.bad), M.stuck || M.bad > 1e-3 ? "bad" : "good")],
    spare: (c) => ["To survive one dark zone", kBars([2, 3, 4].map((z) => {
      const m = must(c, z);
      return [`${z} zones`, m.all, m.all + " servers", z === 2 ? "bad" : "good", c.z === z];
    })) + kRow("Needed for the work", must(c, 1).need) + kRow("Spare with 2", must(c, 2).all - must(c, 2).need, "bad") + kRow("Spare with 3", must(c, 3).all - must(c, 3).need, "good")],
    db: (c, M) => ["The database", kRow("It was in", "zone A") + kRow("Zone A", c.dead ? "is dark" : "works", c.dead ? "bad" : "good") + kRow("A copy in zone B", c.copy ? "always the same" : "no", c.copy ? "good" : "bad") + kRow("Takes over after", c.copy ? "about " + TAKEOVER + " s" : "never", c.copy ? "good" : "bad") + kRow("Orders lost", c.copy ? "none" : c.dead ? "nobody knows" : "none", c.copy || !c.dead ? "good" : "bad") + kRow("Requests that fail", kPct(M.bad), M.bad > 1e-3 ? "bad" : "good")],
    way: (c, M) => ["The way to the data", kWater([["Same zone", NEAR], ["Next zone", FAR], ["Another region", 70, "wait"]]) + kRow("Questions for a page", asks(c)) + kRow("On the way", kMs(asks(c) * (c.home || c.z < 2 ? NEAR : cross(c) * FAR + (1 - cross(c)) * NEAR))) + kRow("Crosses zones", kPct(cross(c)), cross(c) ? "warm" : "good") + kRow("Paid for that", usd(M.gb * GB) + " a month", M.gb * GB > 500 ? "bad" : "good")],
    region: () => ["What if all of it fails?", kRow("A zone fails", "others carry it", "good") + kRow("A region fails", "all of it stops", "bad") + kRow("Another region is", "70 ms away") + kRow("A copy there", "is a little behind", "warm") + kRow("Most shops", "zones and backups")],
    sum: (c, M) => ["The whole design", kRow("Zones", c.z) + kRow("If one goes dark", `${(c.z - 1) * c.n} servers left`, "good") + kRow("Database", "copy next door") + kRow("Many questions", "stay in the zone") + kRow("A month", usd(M.price))]
  };
  SD_LIVE["regions-zones"] = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    legend: [["up", "asks the database"]],
    slow: 8,
    cards: (c, M) => [{ k: "p50", t: "Half answered in", v: M.stuck ? NaN : M.p50, fmt: (v) => isFinite(v) ? kMs(v) : M.stuck ? "no limit" : "–", tone: M.stuck ? "bad" : "" }, { k: "bad", t: "Requests that fail", v: M.bad, fmt: kPct, tone: M.bad > 1e-3 ? "bad" : "good" }, { k: "busy", t: "Servers busy", v: M.busy, fmt: (v) => isFinite(v) ? kPct(v) : "none left", tone: M.busy >= 1 ? "bad" : M.busy >= 0.85 ? "warm" : "good" }, { k: "price", t: "Servers and traffic", v: M.price, fmt: usd, tone: "" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Requests", (v) => kN(v) + "/s"], ["z", "Zones"], ["n", "Servers in each"], ["dead", "Zone A", (v) => v ? "is dark" : "works"], ["copy", "A second database", (v) => v ? "in zone B" : "none"], ["up", "It has", (v) => v ? "taken over" : "waited"], ["chat", "A page asks", (v) => v ? `${ASKS} questions` : "1 question"], ["home", "The data", (v) => v ? "is read in the same zone" : "is read where the main one is"]], [kFail, ["Servers busy", (M) => M.busy, (v) => isFinite(v) ? kPct(v) : "none left", true], kP99, ["A month", (M) => M.price, usd, true]]),
    operate: {
      start: { z: 2, n: 2, dead: 1 },
      rps: [50, 800],
      rate: "Requests",
      counts: [{ k: "n", t: "Servers in each zone", most: 12 }],
      panels: [["load", "The rest"], ["spare", "Spare"], ["db", "Database"], ["way", "The way"]],
      segs: [{ k: "z", t: "Zones", o: [[1, "1"], [2, "2"], [3, "3"]] }, { k: "dead", t: "Zone A", o: [[0, "Works"], [1, "Goes dark"]] }, { k: "copy", t: "A second database", when: (S) => S.z > 1, o: [[0, "None"], [1, "In zone B"]] }, { k: "chat", t: "A page asks", o: [[0, "1 question"], [1, "10 questions"]] }, { k: "home", t: "Data is read", when: (S) => S.z > 1 && S.copy, o: [[0, "From the main one"], [1, "In the same zone"]] }],
      fix(c) {
        if (c.z < 2) c.copy = 0;
        if (!c.copy) c.home = 0;
        c.up = c.dead && c.copy ? 1 : 0;
        return c;
      },
      why(c, M) {
        if (!live(c)) return "There was only this one zone. **Everything** is dark.";
        if (dbZone(c) < 0) return `The servers in the other zone${c.z > 2 ? "s" : ""} are fine, but the only database was in zone A. **Every request** fails.`;
        if (M.stuck) return `**${live(c) * c.n}** servers are left. They can do ${kN(cap(c))} a second, and ${kN(c.rps)} are asked for.`;
        return `${c.dead ? `Zone A is dark, and the other ${live(c) * c.n} servers carry it all.` : `${c.z * c.n} servers in ${c.z} zone${c.z > 1 ? "s" : ""} share the work.`} They are **${kPct(M.busy)}** busy. A month costs **${usd(M.price)}**${M.gb * GB > 300 ? `, and **${usd(M.gb * GB)}** of that is for data going from zone to zone` : ""}.`;
      },
      goals: [
        { text: "Zone A is dark. Make requests **work** again, even if they are slow.", test: (c, M) => c.dead === 1 && M.bad < 1e-3, win: "The data was in two places. That is the first step." },
        { text: "Carry **300 a second** or more without zone A.", test: (c, M) => c.dead === 1 && c.rps >= 300 && M.bad < 1e-3 && M.busy < 0.9, win: "The rest must be able to do all of it." },
        { text: "Do that with **6 servers** in all.", test: (c, M) => c.dead === 1 && c.rps >= 300 && M.bad < 1e-3 && M.busy < 0.9 && c.z * c.n <= 6, win: "With three zones you need less spare than with two." }
      ]
    }
  };
}
