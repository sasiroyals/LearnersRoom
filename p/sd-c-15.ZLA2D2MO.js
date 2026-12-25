import "./c.ZXCOIMIP.js";
import {
  SD_LIVE,
  kAt,
  kBars,
  kDiff,
  kDots,
  kKeep,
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

// src/js/gen/design.SD_CONCEPTS.heavy.15.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "cost": { "learn": { "idea": ["You can't cut what you can't see: **tag** every resource with its service and team, and look at cost per service and per unit of work (per order, per thousand requests). Most bills are dominated by compute, then databases, data transfer and storage.", "The usual order: **delete waste** (idle servers, unattached disks, forgotten environments), **rightsize** oversized instances, **autoscale** so capacity follows demand, then **commit** (savings plans, reserved instances, committed-use discounts) to the steady baseline that remains. Run interruptible work on **spot** capacity.", "Architecture matters as much: a CDN for static content, storage lifecycle rules, fewer cross-zone and cross-region bytes, caching that saves database size, and choosing serverless or always-on to match the traffic shape. Cost is a trade-off against reliability: don't remove the spare capacity that survives a zone failure."], "flow_title": "Cutting a cloud bill", "flow": [{ "t": "Measure", "d": "tags, cost per service" }, { "t": "Remove waste", "d": "idle, unattached, forgotten" }, { "t": "Rightsize", "d": "then autoscale" }, { "t": "Commit", "d": "discounts on the baseline; spot for batch" }], "key": [{ "term": "Rightsizing", "means": "Matching instance size to actual use." }, { "term": "Savings plan / reserved instance", "means": "A discount for committing to a level of usage for one or three years." }, { "term": "Spot instance", "means": "Spare capacity at a large discount that can be reclaimed at short notice." }, { "term": "Data transfer out", "means": "Bytes leaving the cloud (or crossing zones and regions), billed per GB." }, { "term": "Storage class", "means": "Price tiers for object storage by how often data is read (Standard, Infrequent Access, Archive)." }, { "term": "Unit cost", "means": "Cost per unit of business work, such as per order or per active user." }], "numbers": ["AWS advertises savings plans at **up to 72%** off and spot at **up to 90%** off on-demand prices.", "Spot instances on AWS get a **2-minute** interruption notice.", "Servers averaging **15%** CPU are usually at least twice the size they need to be."], "how_intro": "The three chapters on the left. Press Watch it to replay one.", "how": [{ "title": "Rightsize, then commit", "text": ["Shrink oversized servers first; commit only to what remains."], "sim": "live" }, { "title": "Transfer and storage", "text": ["A CDN and lifecycle rules cut the quieter lines of the bill."], "sim": "live" }, { "title": "Spot for interruptible work", "text": ["Batch jobs that checkpoint and retry run for a fraction of the price."], "sim": "live" }], "choose": [{ "q": "The bill doubled in a year. Where do you start?", "option": [{ "name": "Buy three-year reservations for everything", "grade": "Weak", "text": "Locks in today's waste for three years.", "sim": "live" }, { "name": "Tag and break the bill down by service, remove idle resources, rightsize, then commit", "grade": "Strong", "text": "Cut waste first, then discount what remains.", "sim": "live" }] }, { "q": "Where should nightly ML training jobs that checkpoint every 10 minutes run?", "option": [{ "name": "On-demand GPU instances", "grade": "Good", "text": "Reliable, but full price.", "sim": "live" }, { "name": "Spot instances with automatic retry from checkpoints", "grade": "Strong", "text": "Same results at a fraction of the cost; interruptions just delay a little.", "sim": "live" }] }], "tradeoffs": [{ "choice": "Commitments", "pick": "on the steady baseline after rightsizing", "over": "on everything now", "why": "Discounts on waste are still waste." }, { "choice": "Spot", "pick": "for interruptible, retryable work", "over": "for stateful or latency-critical services", "why": "It can be reclaimed at two minutes' notice." }], "related": ["video-streaming", "photo-sharing", "metrics"], "interview": { "when": ["When the interviewer asks what the design costs, or how to make it cheaper.", "When choosing between serverless, containers and servers."], "say": [{ "weak": "We'll use reserved instances to save money.", "strong": "First tag by service and look at unit cost per order; rightsize the API fleet that averages 15% CPU, autoscale it, then cover the steady baseline with a one-year savings plan; batch jobs go to spot; images are served via CloudFront and old objects move to Infrequent Access." }], "traps": ["Committing to discounts before rightsizing.", "Ignoring data transfer and cross-zone traffic.", "Cutting the spare capacity that keeps you up during a zone failure."] }, "check": [{ "q": "What comes first when cutting a bill?", "options": ["Buy reservations", "Measure and remove waste, then rightsize", "Move clouds"], "answer": 1, "why": "Commit only to what you actually need." }, { "q": "Which work suits spot instances?", "options": ["The primary database", "Batch jobs that checkpoint and retry", "A single stateful server"], "answer": 1, "why": "Spot can be reclaimed at short notice." }, { "q": "How does a CDN reduce cost?", "options": ["It compresses databases", "Fewer bytes served from origin, and less load on servers", "It's free"], "answer": 1, "why": "Edge caching offloads origin transfer and compute." }, { "q": "What does rightsizing mean?", "options": ["Adding servers", "Matching instance sizes to real use", "Deleting backups"], "answer": 1, "why": "Most fleets are oversized." }] }, "sim": [{ "id": "live", "title": "Cloud cost, live", "live": "cost", "intro": "Your photo site is doing well, and so is the bill. You will read it line by line and find that the most expensive thing is not what you would guess.", "outro": "The largest line first, then look again. Now the old bill is back on your desk. Bring it down without hurting anybody.", "step": [{ "from": "users", "to": "cdn", "msg": "The first bill", "kind": "how it works", "t": "Read it line by line", "say": "People look at pictures, and a few send new ones. Each part of the site is a line on the bill. Servers come to mind first. But look which line is the longest.", "idea": "You cannot save on what you have not read.", "panel": "bill" }, { "from": "users", "to": "cdn", "msg": "It grows with you", "kind": "problem", "t": "Ten times the people", "say": "Last year there were a tenth as many people. The bill has grown nearly as fast. Every page sends data out, writes logs and needs servers, and all three are paid by how much you use.", "idea": "Success is billed, too.", "panel": "grow" }, { "from": "users", "to": "cdn", "msg": "The largest line", "kind": "solution", "t": "Smaller pictures", "say": "Two thirds of the bill is data going out. The pictures weigh 400 KB, though the page shows them quite small. Sent in the right size, they weigh 80. Nobody sees a difference, except on the bill.", "idea": "Send only what is seen.", "set": { "kb": 80 }, "panel": "pic" }, { "from": "users", "to": "cdn", "msg": "Read it again", "kind": "improvement", "t": "Logs come next", "say": "Now another line stands out. For every request the site writes down 20 KB, and hardly anybody ever reads it. You keep all errors and one short line for the rest.", "idea": "Writing things down costs more than keeping pictures.", "set": { "log": 1 }, "panel": "log" }, { "from": "users", "to": "cdn", "msg": "Servers at night", "kind": "improvement", "t": "They sit and wait", "say": "Twelve servers run day and night. In the evening they have work, at night hardly any. Now they follow the traffic: as many as needed, and never fewer than two.", "idea": "Turn off the light when you leave.", "set": { "auto": 1 }, "panel": "idle" }, { "from": "users", "to": "cdn", "msg": "The far shelf", "kind": "improvement", "t": "Old pictures are rarely seen", "say": "Nine in ten pictures are never looked at again. They move to a cheaper shelf. Fetching one from there costs a small fee, so only the old ones go.", "idea": "Keep near you what you use.", "set": { "cold": 1 }, "panel": "shelf" }, { "from": "users", "to": "cdn", "msg": "Promise or gamble", "kind": "improvement", "t": "Two ways to pay less", "say": "What always runs, like the database, you promise for a year and pay less. Making small pictures can stop at any time and go on later. It runs on spare machines that may be taken away, for much less.", "idea": "Pay for certainty only where you need it.", "set": { "plan": 1, "spot": 1 }, "panel": "plan" }, { "from": "users", "to": "cdn", "msg": "Too much of it", "kind": "trade-off", "t": "Saving that costs", "say": "You try three servers, all day. That saves next to nothing, and in the evening the site stands still. A week of work to save ten dollars is not a saving either.", "idea": "Stop when saving costs more than it brings.", "set": { "auto": 0, "n": 3 }, "panel": "bill" }, { "from": "users", "to": "cdn", "msg": "The whole design", "kind": "complete design", "t": "What to remember", "say": "Read the bill, take the largest line, change it and read again. Watch the price of a million requests: it should fall while you grow.", "idea": "Cost is a number like speed. Measure it.", "set": { "auto": 1 }, "panel": "sum" }] }], "play": { "intro": "Traffic reaches the app servers and database; static files can come from the CDN. Push the traffic and see what fills.", "rps": 2e3, "flow": [{ "name": "Pages", "share": 0.6, "path": ["users", "lb", "app", "db"] }, { "name": "Static files", "share": 0.4, "path": ["users", "cdn", "s3"] }], "goal": [{ "text": "Push traffic until the **app servers** go past 100%.", "overload": "app", "hold": 2, "win": "Rightsizing has a floor: the peak, plus headroom." }, { "text": "Handle **6,000** requests a second with p95 under **200 ms** and under **1%** errors.", "rps": 6e3, "p95": 200, "err": 1 }] } } });

// src/js/14-cost.js
{
  let run = function(c, n, seed, keep = true) {
    let S;
    return kPlay({
      n,
      rate: c.rps,
      seed,
      keep,
      look: 9,
      setup(s) {
        S = s.st("app", up(c) * W);
      },
      *make(r, s) {
        yield ["go", "u", "app", RTT / 2];
        yield ["in", S, s.exp(WORK), "u"];
        s.side(function* () {
          yield ["go", "app", "log", 2, "ask"];
        });
        yield ["go", "app", s.R() < 0.3 ? "db" : "pics", 2, "up"];
        yield 5;
        yield 2 + c.kb / 50;
        yield ["back", "u", "app", RTT / 2, "cdc"];
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", "People", 0, 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c), B = M.B, st = (k) => B[k] > M.price * 0.4 ? { state: "over" } : B[k] > M.price * 0.25 ? { state: "warm" } : {}, tag = (k) => tight ? "" : B[k] > M.price * 0.2 ? usd(B[k]) : "";
    N.push(kPart("app", "app", `Servers ×${up(c)}`, ...kAt(4, 0), Object.assign({ n: Math.min(6, up(c)), tag: tag("srv") }, M.stuck ? { state: "over" } : st("srv"))), kPart("pics", "blob", "Pictures", ...kAt(8.4, -2), Object.assign({ small: 1, tag: tag("store") }, st("store"))), kPart("db", "sql", "Database", ...kAt(9, 1.4), { small: 1, tag: tag("db") }), kPart("log", "monitor", "Logs", ...kAt(5.6, 3.6), Object.assign({ small: 1, low: 1, tag: tag("log") }, st("log"))), kPart("th", "worker", tight ? "Small" : "Small pictures", ...kAt(1.6, 3.6), { small: 1, low: 1, tag: "" }));
    E.push(["u", "app"], ["app", "pics"], ["app", "db"], ["app", "log", "dash"], ["th", "app", "dash"]);
    return { nodes: N, edges: E };
  };
  const RTT = 40, WORK = 40, W = 4, ONE = 100, SERVER = 70, OUT = 0.09, CDN = 0.085, STORE = 0.023, COLD = 4e-3, LOG = 0.5, DB = 300, MONTH = 30 * 86400, NIGHT = 0.1, AVG = 0.4, UP = 0.01, KEPT = 12, PLAN = 0.7, SPOT = 0.3, THUMBS = 6;
  const base = { rps: 400, n: 12, auto: 0, kb: 400, log: 20, cold: 0, plan: 0, spot: 0 };
  const peak = (c) => Math.ceil(c.rps / ONE / 0.7 - 1e-9), mean = (c) => c.rps * AVG;
  const hours = (c) => c.auto ? Math.max(2, peak(c) * AVG / 0.85) : c.n;
  const bill = kKeep((c) => {
    const req = mean(c) * MONTH, gone = req * c.kb / 1e6, run2 = hours(c), kept = req * UP * 2e3 / 1e6 * KEPT;
    const steady = c.plan ? Math.min(run2, c.auto ? 2 : run2) : 0;
    return { srv: (steady * PLAN + (run2 - steady)) * SERVER, thumbs: THUMBS * SERVER * (c.spot ? SPOT : 1), out: gone * OUT, store: kept * (c.cold ? 0.1 * STORE + 0.9 * COLD : STORE), log: req * c.log / 1e6 * LOG, db: DB * (c.plan ? PLAN : 1), gone, kept, run: run2, req };
  });
  const LINES = [["srv", "Servers"], ["thumbs", "Small pictures"], ["out", "Data out"], ["store", "Storage"], ["log", "Logs"], ["db", "Database"]];
  const total = (B) => LINES.reduce((s, [k]) => s + B[k], 0), up = (c) => c.auto ? Math.max(2, peak(c)) : c.n;
  const solve = kKeep((c) => {
    const B = bill(c), T = total(B), busy = c.rps / (up(c) * ONE), X = { busy, B, price: T, per: T / (B.req / 1e6), most: LINES.reduce((a, l) => B[l[0]] > B[a[0]] ? l : a) };
    return busy >= 1 ? Object.assign(X, { stuck: true, out: up(c) * ONE, bad: 0 }) : Object.assign(kStats(run(c, 9e3, 7, false), c.rps), X);
  });
  const usd = (v) => "$" + (v < 9.95 && v % 1 ? v.toFixed(2) : kN(v)), gb = (v) => v >= 1e3 ? (v / 1e3).toFixed(v >= 1e4 ? 0 : 1) + " TB" : kN(v) + " GB";
  const like = (c, o) => solve(Object.assign({}, c, o));
  const PANELS = {
    bill: (c, M) => ["The bill of one month", kBars(LINES.slice().sort((a, b) => M.B[b[0]] - M.B[a[0]]).map(([k, t], i) => [t, M.B[k], usd(M.B[k]), i === 0 ? "bad" : "", i === 0])) + kRow("All of it", usd(M.price)) + kRow("For 1 million requests", usd(M.per))],
    grow: (c, M) => ["Ten times the people", kBars([[kN(c.rps / 10) + "/s", like(c, { rps: c.rps / 10, n: 2 }).price, usd(like(c, { rps: c.rps / 10, n: 2 }).price), "good"], [kN(c.rps) + "/s", M.price, usd(M.price), "bad", true]]) + kRow("Data going out", gb(M.B.gone)) + kRow("It grows", "data, logs, servers", "bad") + kRow("Stays the same", "the database")],
    pic: (c, M) => ["One picture", kBars([[400, "As it was"], [80, "The right size"]].map(([kb, t]) => {
      const v = like(c, { kb }).B.out;
      return [t, v, usd(v), kb > 100 ? "bad" : "good", c.kb === kb];
    })) + kRow("It weighs", c.kb + " KB", c.kb > 100 ? "bad" : "good") + kRow("Sent in a month", kN(M.B.req / 1e6) + " million") + kRow("One GB going out", OUT * 100 + " ¢") + kRow("One GB coming in", "nothing")],
    idle: (c, M) => ["Servers over a day", kBars([["Evening", c.rps, kN(c.rps / ONE) + " at work"], ["Average", mean(c), (mean(c) / ONE).toFixed(1) + " at work"], ["Night", c.rps * NIGHT, (c.rps * NIGHT / ONE).toFixed(1) + " at work"]].map((r) => r.concat([""]))) + kRow("Paid for", c.auto ? M.B.run.toFixed(1) + " on average" : c.n + ", all day", c.auto ? "good" : "bad") + kRow("Really busy", kPct(mean(c) / ONE / M.B.run), mean(c) / ONE / M.B.run < 0.3 ? "bad" : "good") + kRow("Servers cost", usd(M.B.srv))],
    log: (c, M) => ["What is written down", kRow("For each request", c.log + " KB", c.log > 5 ? "bad" : "good") + kRow("In a month", gb(M.B.req * c.log / 1e6), c.log > 5 ? "bad" : "good") + kRow("One GB of logs", LOG * 100 + " ¢") + kRow("One GB of pictures", (STORE * 100).toFixed(1) + " ¢ a month") + kRow("Logs cost", usd(M.B.log), c.log > 5 ? "bad" : "good") + kRow("Who reads them?", c.log > 5 ? "hardly anybody" : "errors, all of them")],
    shelf: (c, M) => ["Pictures on the shelf", kBars([["All at hand", like(c, { cold: 0 }).B.store, usd(like(c, { cold: 0 }).B.store), "bad", !c.cold], ["Old ones apart", like(c, { cold: 1 }).B.store, usd(like(c, { cold: 1 }).B.store), "good", !!c.cold]]) + kRow("Kept", gb(M.B.kept)) + kRow("Looked at again", "1 in 10") + kRow("To hand", "2.3 ¢ a GB") + kRow("Far shelf", "0.4 ¢ a GB, plus a fee", "warm")],
    plan: (c, M) => ["How to pay", kRow("By the hour", "full price") + kRow("Promised for a year", "30% less", c.plan ? "good" : "") + kRow("May be taken away", "70% less", c.spot ? "good" : "") + kRow("Database", usd(M.B.db)) + kRow("Small pictures", usd(M.B.thumbs)) + kRow("Never promise", "what comes and goes", "warm")],
    sum: (c, M) => ["The whole design", kRow("First", "the largest line") + kRow("Send", "no more than is seen") + kRow("Run", "only what is needed") + kRow("Promise", "what always runs") + kRow("A month", usd(M.price), "good") + kRow("For 1 million requests", usd(M.per), "good")]
  };
  SD_LIVE.cost = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    legend: [["up", "fetches data"], ["cdc", "the page, going out"], ["ask", "a log line"]],
    slow: 8,
    cards: (c, M) => [{ k: "price", t: "A month", v: M.price, fmt: usd, tone: "" }, { k: "per", t: "Per million", v: M.per, fmt: usd, tone: "" }, { k: "most", t: "Largest line", v: M.B[M.most[0]] / M.price, fmt: (v) => `${M.most[1]}, ${kPct(v)}`, tone: M.B[M.most[0]] > M.price * 0.5 ? "bad" : "" }, { k: "busy", t: "Evening", v: M.busy, fmt: (v) => kPct(v) + " busy", tone: M.busy >= 1 ? "bad" : M.busy > 0.85 ? "warm" : "good" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Evening requests", (v) => kN(v) + "/s"], [(c) => c.auto ? null : c.n, "Servers all day"], ["auto", "Servers", (v) => v ? "follow the traffic" : "stay the same"], ["kb", "A picture weighs", (v) => v + " KB"], ["log", "Logs for a request", (v) => v + " KB"], ["cold", "Old pictures", (v) => v ? "on the far shelf" : "to hand"], ["plan", "What always runs", (v) => v ? "is promised for a year" : "is paid by the hour"], ["spot", "Small pictures are made on", (v) => v ? "machines that may be taken away" : "normal machines"]], [["A month", (M) => M.price, usd, true], ["For 1 million", (M) => M.per, usd, true]]),
    operate: {
      start: {},
      rps: [50, 1e3],
      rate: "Evening requests",
      counts: [{ k: "n", t: "Servers all day", most: 16, when: (S) => !S.auto }],
      panels: [["bill", "The bill"], ["pic", "Pictures"], ["idle", "Servers"], ["shelf", "Storage"]],
      segs: [{ k: "kb", t: "A picture weighs", o: [[400, "400 KB"], [80, "80 KB"]] }, { k: "auto", t: "Servers", o: [[0, "The same all day"], [1, "Follow the traffic"]] }, { k: "log", t: "Logs for a request", o: [[20, "20 KB"], [1, "1 KB"]] }, { k: "cold", t: "Old pictures", o: [[0, "To hand"], [1, "Far shelf"]] }, { k: "plan", t: "What always runs", o: [[0, "By the hour"], [1, "For a year"]] }, { k: "spot", t: "Small pictures", o: [[0, "Normal machines"], [1, "May be taken away"]] }],
      why(c, M) {
        if (M.stuck) return `${up(c)} servers can do ${kN(up(c) * ONE)} a second, and in the evening **${kN(c.rps)}** come. That is saving at the wrong end.`;
        return `The month costs **${usd(M.price)}**. The largest line is **${M.most[1].toLowerCase()}** with ${usd(M.B[M.most[0]])}, that is ${kPct(M.B[M.most[0]] / M.price)} of it. Change something there first.`;
      },
      goals: [
        { text: "Bring the month **under $12,000** with one change, at 400 a second or more.", test: (c, M) => c.rps >= 400 && !M.stuck && M.price < 12e3, win: "The largest line first. The others hardly mattered." },
        { text: "Now **under $5,000**.", test: (c, M) => c.rps >= 400 && !M.stuck && M.price < 5e3, win: "Each time you look again, another line is the largest." },
        { text: "And **under $4,300**, with evenings still fine.", test: (c, M) => c.rps >= 400 && M.busy < 0.85 && M.price < 4300, win: "The same site for less than a fifth, and nobody noticed." }
      ]
    }
  };
}
