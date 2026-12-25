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
  kStats,
  kWater
} from "./c.SMPM27C7.js";
import {
  SD_CONCEPTS
} from "./c.FO75J3R7.js";
import "./c.T7L5YTII.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.heavy.43.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "observability": { "learn": { "idea": ["**Metrics** are numbers over time: requests a second, error rate, latency percentiles. They are cheap, kept for months, and drive dashboards and alerts. For every service, watch **RED**: rate, errors, duration.", "A **trace** follows one request through every service. Each step is a **span** with a start and a duration; the trace id passed in a header ties them together. Traces show where the time went. **Logs** are the detailed record of events, best as structured fields that include the trace id, so you can jump from a slow trace to its log lines.", "Alert on what users feel, against a **service level objective** (SLO) such as '99.9% of checkouts succeed'. The 0.1% allowed to fail is the **error budget**. Page a person when the budget is burning fast; open a ticket when it burns slowly; ignore blips that barely touch it."], "flow_title": "From a problem to its cause", "flow": [{ "t": "Metric", "d": "errors or latency move past the SLO" }, { "t": "Alert", "d": "the budget is burning: page someone" }, { "t": "Trace", "d": "open a slow request: which span is long?" }, { "t": "Logs", "d": "read that request's lines by trace id" }, { "t": "Fix", "d": "and watch the metric come back" }], "key": [{ "term": "RED metrics", "means": "Rate, Errors, Duration: the three numbers to watch for every service." }, { "term": "p99", "means": "The time 99% of requests are faster than. It shows the slow tail that averages hide." }, { "term": "Span", "means": "One timed step inside a trace, such as a database query or a call to another service." }, { "term": "SLO", "means": "A target for users, such as 99.9% of requests succeed within 1 s over 30 days." }, { "term": "Error budget", "means": "The failures the SLO allows: 0.1% of 30 days is about 43 minutes of total outage." }, { "term": "Cardinality", "means": "How many different values a metric label has. Too many, like user ids, overloads the metrics store." }], "numbers": ["A 99.9% SLO allows about **43 minutes** of full outage in 30 days; 99.99% allows about **4 minutes**.", "Metrics are usually collected every **10 to 60 seconds**; traces are often sampled at **1 to 10%**, plus every error.", "A common fast-burn page: the error budget burning **14.4 times** too fast over both the last hour and the last 5 minutes."], "how_intro": "The three chapters, and how to set alerts people trust.", "how": [{ "title": "Metrics say that something is wrong", "text": ["Counters and histograms in each service, collected every 15 seconds. Watch rate, errors and the p99 duration, and alert on symptoms users feel."], "sim": "live" }, { "title": "Traces say where", "text": ["Every service records spans with the shared trace id. The waterfall of one slow request shows the long step at a glance. Keep every slow and failed trace, sample the rest."], "sim": "live" }, { "title": "Logs say exactly what", "text": ["Structured log lines with the trace id give the precise error and inputs. Details like order ids go here, never into metric labels."], "sim": "live" }, { "title": "Alerts that people trust", "text": ["Alert on the SLO's error budget. A fast burn pages someone now; a slow burn opens a ticket for working hours; a tiny blip is ignored. Every page should need a person to act, or it teaches people to ignore pages."] }], "choose": [{ "q": "On-call engineers are paged 20 times a week, mostly for high CPU and short blips that fix themselves. What do you change?", "option": [{ "name": "Raise every threshold a bit", "grade": "Weak", "text": "Fewer pages, but real problems can now slip under the new thresholds." }, { "name": "Page only on fast burn of the SLO error budget; send slow burns to a ticket", "grade": "Strong", "text": "Pages now mean users are being hurt right now. Slow problems still get fixed, in working hours." }, { "name": "Add more dashboards", "grade": "Weak", "text": "Dashboards help during an incident, but do not fix noisy alerts." }] }, { "q": "Checkout p99 doubled, but every service's own dashboard looks normal. What finds the cause fastest?", "option": [{ "name": "Read through all the logs", "grade": "Weak", "text": "Millions of lines with no starting point." }, { "name": "Open a slow trace and look for the long span", "grade": "Strong", "text": "The waterfall shows which call is slow, even when it is between services or outside them.", "sim": "live" }, { "name": "Add CPU to every service", "grade": "Weak", "text": "Expensive guessing; the slow step may not be ours at all." }] }], "tradeoffs": [{ "choice": "What to alert on", "pick": "user-facing symptoms against an SLO", "over": "every resource metric", "why": "Pages that always need action keep people trusting them." }, { "choice": "Trace volume", "pick": "sample normal traces, keep all slow and failed ones", "over": "keep every trace", "why": "Full detail where it matters, at a fraction of the storage." }], "related": ["metrics", "payments", "job-scheduler"], "interview": { "intro": "Spend a minute on monitoring near the end of any design: what you measure, what pages someone, and how you would find a slow request.", "when": ["The interviewer asks how you would know the system is healthy.", "A design with an SLA or latency target.", "Anything with money or many services, where failures must be found fast."], "say": [{ "weak": "We add monitoring and alerts.", "strong": "Each service exports RED metrics to Prometheus; we page when checkout's 99.9% success SLO burns its budget 14 times too fast over both 1 hour and 5 minutes, and open a ticket for slow burns." }, { "weak": "We log everything.", "strong": "OpenTelemetry passes a trace id through every hop; we keep all failed and slow traces and 1% of the rest, and every structured log line carries the trace id." }], "traps": ["Alerting on CPU and memory instead of what users feel.", "Watching averages instead of p95 or p99.", "Putting user ids or order ids into metric labels."] }, "check": [{ "q": "What are the RED metrics?", "options": ["Read, Edit, Delete", "Rate, Errors, Duration", "Redis, Elasticsearch, DynamoDB"], "answer": 1, "why": "The three numbers to watch for every service." }, { "q": "What does a trace show that metrics do not?", "options": ["Where one request spent its time, step by step", "The total number of requests", "The CPU of each server"], "answer": 0, "why": "Spans show each step of one request." }, { "q": "A 99.9% monthly SLO allows how much full outage in 30 days?", "options": ["About 43 minutes", "About 4 hours", "About 4 minutes"], "answer": 0, "why": "0.1% of 43,200 minutes is 43.2 minutes." }, { "q": "Why not put order ids in a metric label?", "options": ["Order ids are secret", "Each value makes a new time series; millions of them overload the metrics store", "Metrics cannot hold numbers"], "answer": 1, "why": "High cardinality belongs in logs and traces." }] }, "sim": [{ "id": "live", "title": "Monitoring and alerts, live", "live": "observability", "intro": "A shop with seven parts. Some people write that it is slow, but all the screens are green. Somewhere in there is a mistake. You will find it by looking at the same requests in better and better ways.", "outro": "Numbers said that, a trace said where, a log said why, and the alarm learned to be quiet. Now find it yourself.", "step": [{ "from": "users", "to": "gw", "msg": "Everything is fine", "kind": "how it works", "t": "Seven parts, one page", "say": "For each page the shop asks for the cart and the prices, and a price server asks the database. It all takes about an eighth of a second. You look at nothing, because there is nothing to see.", "idea": "Good days need no screens.", "panel": "times" }, { "from": "users", "to": "gw", "msg": "Something is wrong", "kind": "problem", "t": "And you do not know it", "say": "Since this afternoon a few people wait more than a second. You hear about it from an angry mail. How many are there? Since when? Nobody can say.", "idea": "What you do not measure, your users will tell you.", "set": { "bad": 1 }, "panel": "green" }, { "from": "users", "to": "gw", "msg": "All green", "kind": "impact", "t": "The machines are fine", "say": "So you put up screens: processors, memory, errors. All is green. The slow requests do not work hard, they wait. And the average looks almost normal, because most requests are quick.", "idea": "Machines can feel well while people do not.", "set": { "see": "cpu" }, "panel": "green" }, { "from": "users", "to": "gw", "msg": "The slowest", "kind": "solution", "t": "Look at the unlucky ones", "say": "Now sort all requests by time and look at the end of the line. Half are quick. But the slowest one in a hundred takes over a second and a half. This number is called **p99**, and it cannot hide them.", "idea": "An average hides exactly those who suffer.", "set": { "see": "p99" }, "panel": "times" }, { "from": "users", "to": "gw", "msg": "One request", "kind": "solution", "t": "Where did the time go?", "say": "Every request gets a number and takes it along to every service. So you can put one slow request back together, piece by piece. This is a **trace**. Nearly all of its time went to the database, and it came from Prices 3.", "idea": "The numbers say that. The trace says where.", "set": { "see": "trace" }, "panel": "trace" }, { "from": "users", "to": "gw", "msg": "One line", "kind": "insight", "t": "And why?", "say": "The same number is in the log of Prices 3. There it says: new version, a cart with 150 things, and each row asked for one by one. That is the mistake.", "idea": "The log says why.", "panel": "log" }, { "from": "users", "to": "gw", "msg": "Take it out", "kind": "solution", "t": "First stop the pain", "say": "You take Prices 3 out. Two others are enough. The slow requests are gone at once, and the new version can be repaired in peace.", "idea": "Repair later. Help now.", "set": { "out": 1 }, "panel": "times" }, { "from": "users", "to": "gw", "msg": "It rings at night", "kind": "problem", "t": "For nothing", "say": "You set an alarm: ring when the slowest 1% are over a second for one minute. At night there are few requests, and two unlucky ones are enough. It wakes you again and again, and soon you turn it off.", "idea": "A false alarm costs more than sleep.", "panel": "alert" }, { "from": "users", "to": "gw", "msg": "Wait a little", "kind": "trade-off", "t": "Five minutes instead of one", "say": "Now it must be bad for five minutes. Chance rarely lasts that long, so nearly every alarm is real. In return you hear of a real problem four minutes later.", "idea": "Quiet and late, or quick and noisy.", "set": { "win": 5 }, "panel": "alert" }, { "from": "users", "to": "gw", "msg": "What to keep?", "kind": "trade-off", "t": "Not every trace", "say": "Keeping every trace fills disks. Keep one in a hundred, and the slow ones are mostly lost. So keep one in a hundred **and** all the slow ones.", "idea": "Keep what you will look for.", "set": { "keep": "slow" }, "panel": "keep" }, { "from": "users", "to": "gw", "msg": "The whole design", "kind": "complete design", "t": "What to remember", "say": "Numbers tell you that something is wrong, a trace tells you where, a log line tells you why. Ring when people wait too long, not when a machine is busy.", "idea": "Measure what people feel.", "panel": "sum" }] }], "play": { "intro": "The charts under the diagram are the **RED** metrics of this system: rate (answered per second), errors and duration (p95). Push the traffic and watch them the way an on-call engineer would.", "rps": 3e3, "flow": [{ "name": "Checkouts", "share": 0.3, "path": ["users", "gw", "svc", "pay"] }, { "name": "Order pages", "share": 0.7, "path": ["users", "gw", "svc", "db"] }], "node": [{ "id": "gw", "n": 1 }, { "id": "svc", "n": 2 }, { "id": "db", "n": 1, "cap": 6e3 }], "goal": [{ "text": "Push until the **checkout service** is overloaded and watch errors and p95 jump together.", "overload": "svc", "hold": 2, "win": "Rate stopped growing, errors went up and p95 shot up: the RED signature of a saturated service." }, { "text": "Serve **60,000** a second with p95 under **200 ms** and under **1%** errors.", "rps": 6e4, "p95": 200, "err": 1, "win": "That is a service level objective: a target users would notice if you missed it." }, { "text": "At **20,000** a second, **kill a server** and keep errors under **1%**.", "rps": 2e4, "killed": true, "err": 1, "win": "With spare capacity, a crash shows as a blip in the metrics, not an outage." }] } } });

// src/js/14-observability.js
{
  let run = function(c, n, seed, keep = true) {
    let S = {};
    const n3 = c.out ? 2 : 3;
    return kPlay({
      n,
      rate: c.rps,
      seed,
      keep,
      look: 10,
      setup(s) {
        S = { shop: s.st("shop", 40), cart: s.st("cart", 20), db: s.st("db", 40) };
        for (let i = 0; i < PRICES; i++) S["p" + i] = s.st("p" + i, 20);
      },
      *make(r, s) {
        const T = r.trace = {}, piece = function* (k, st, from, ms) {
          const t2 = s.t;
          yield ["in", S[st], ms, from, "up"];
          T[k] = (T[k] || 0) + s.t - t2;
        };
        yield ["go", "u", "shop", RTT / 2];
        yield* piece("Shop", "shop", "u", s.exp(SHOP));
        if (s.R() < HICCUP) {
          yield HICMS;
          T.Network = HICMS;
          r.hic = 1;
        }
        yield ["go", "shop", "cart", 2, "up"];
        yield* piece("Cart", "cart", "shop", s.exp(CART));
        yield ["back", "shop", "cart", 2];
        const i = Math.floor(s.R() * n3), p = "p" + i, slow = c.bad && i === 2 && s.R() < HIT;
        r.at = i;
        r.slow = slow ? 1 : 0;
        yield ["go", "shop", p, 2, "up"];
        yield* piece("Prices", p, "shop", s.exp(PRICE));
        yield ["go", p, "db", 1, slow ? "fail" : "up"];
        const t = s.t;
        if (slow) yield EXTRA;
        yield* piece("Database", "db", p, s.exp(DB));
        T.Database = s.t - t;
        r.calls = slow ? 151 : 1;
        yield ["back", p, "db", 1, slow ? "fail" : "res"];
        yield ["back", "shop", p, 2, slow ? "fail" : "res"];
        yield ["back", "u", "shop", RTT / 2, slow ? "fail" : "res"];
      }
    });
  }, nights = function(win) {
    const n = NIGHTRPS * 60 * win, m = n * HICCUP, over = Math.floor(n * 0.01) + 1;
    let p = Math.exp(-m), s = 0;
    for (let k = 0; k < over; k++) {
      s += p;
      p *= m / (k + 1);
    }
    return Math.max(0, 1 - s) * NIGHT / win;
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", "Buyers", 0, 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    const known = c.see === "trace" && c.bad && !c.out;
    N.push(kPart("shop", "app", "Shop", 2.6, 0), kPart("cart", "app", "Cart", ...kAt(4, -4.2), { small: 1 }));
    E.push(["u", "shop"], ["shop", "cart"]);
    for (let i = 0; i < PRICES; i++) {
      const off = c.out && i === 2;
      N.push(kPart("p" + i, "app", (tight ? "P" : "Prices ") + (i + 1), ...kAt(5.4, -2 + i * 2.6), Object.assign({ small: 1, low: i === 2 ? 1 : 0 }, off ? { state: "dead", tag: "Taken out" } : known && i === 2 ? { state: "over", tag: tight ? "Here" : "It is here" } : c.see === "cpu" && !tight && i === 2 ? { tag: "40% busy" } : {})));
      if (!off) E.push(["shop", "p" + i]);
    }
    N.push(kPart("db", "sql", "Database", ...kAt(9, -0.6)));
    for (let i = 0; i < PRICES; i++) if (!(c.out && i === 2)) E.push(["p" + i, "db"]);
    if (c.see !== "none") {
      N.push(kPart("eye", "monitor", "Monitoring", ...kAt(-0.2, 3.6), { small: 1, low: 1, tag: tight ? "" : c.see === "cpu" ? "All green" : "Watches the slowest" }));
      E.push(["shop", "eye", "dash"]);
    }
    return { nodes: N, edges: E };
  };
  const RTT = 40, SHOP = 15, CART = 20, PRICE = 15, DB = 10, PRICES = 3, HIT = 0.1, EXTRA = 1500, HICCUP = 1 / 500, HICMS = 2e3, NIGHT = 480, NIGHTRPS = 2, LIMIT = 1e3;
  const base = { rps: 60, bad: 0, see: "none", win: 1, keep: "all", out: 0 };
  const solve = kKeep((c) => {
    const q = run(c, 12e3, 7, false).filter((r) => !r.bg), T = kStats(q, c.rps), slow = c.bad && !c.out;
    let W = null;
    q.forEach((r) => {
      if (r.slow && (!W || r.t3 - r.t0 > W.t3 - W.t0)) W = r;
    });
    return Object.assign(T, { bad: 0, hurt: q.filter((r) => r.t3 - r.t0 > LIMIT).length / q.length, worst: W || q.reduce((a, b) => b.t3 - b.t0 > a.t3 - a.t0 ? b : a), told: !slow ? NaN : c.see === "p99" || c.see === "trace" ? c.win * 60 : Infinity, night: c.see === "cpu" || c.see === "none" ? 0 : nights(c.win) });
  });
  const like = (c, o) => solve(Object.assign({}, c, o)), nf = (v) => v < 0.05 ? "none" : v < 9.95 ? v.toFixed(1) : kN(v), T1 = (r, k) => r.trace && r.trace[k] || 0;
  const PANELS = {
    green: (c, M) => ["What the screens show", kRow("Processors", "40% busy", "good") + kRow("Memory", "55% full", "good") + kRow("Errors", "none", "good") + kRow("Average", kMs(M.avg), "good") + kRow("Wait over 1 second", kPct(M.hurt), M.hurt > 5e-3 ? "bad" : "good")],
    times: (c, M) => ["The same requests, three ways", kBars([["Average", M.avg], ["Half", M.p50], ["Slowest 5%", M.p95], ["Slowest 1%", M.p99]].map(([t, v]) => [t, v, kMs(v), v > LIMIT ? "bad" : ""])) + kRow("Wait over 1 second", kPct(M.hurt), M.hurt > 5e-3 ? "bad" : "good") + kRow("That is, in an hour", kN(M.hurt * c.rps * 3600) + " people")],
    trace: (c, M) => {
      const r = M.worst;
      return ["One slow request, piece by piece", kWater([["The way", RTT, "wait"], ["Shop", T1(r, "Shop")], ["Cart", T1(r, "Cart")], ["Prices", T1(r, "Prices")], ["Database", T1(r, "Database")]]) + kRow("It went to", r.at === 2 ? "Prices 3" : "Prices " + (r.at + 1), r.at === 2 ? "bad" : "") + kRow("Asked the database", r.calls + " times", r.calls > 1 ? "bad" : "good")];
    },
    log: (c, M) => {
      const r = M.worst;
      return ["What it wrote down", kRow("Request", "7f3a") + kRow("Server", "Prices " + (r.at + 1)) + kRow("Version", r.at === 2 ? "4.2, since 14:05" : "4.1", r.at === 2 ? "bad" : "") + kRow("Cart", "150 things") + kRow("Rows asked for", "one by one", "bad")];
    },
    alert: (c) => ["When should it ring?", kBars([1, 5, 15].map((w) => [`${w} min over`, nights(w), nf(nights(w)) + " a night", nights(w) > 1 ? "bad" : "good", c.win === w])) + kRow("False alarms in", "one quiet night") + kRow("Told about a real one", `after ${c.win} min`) + kRow("Rings when", "slowest 1% over 1 s")],
    keep: (c, M) => {
      const day = c.rps * 86400, one = 2;
      return ["Traces for one day", kBars([["Keep all", 1, "all"], ["1 in 100", 0.01, "some"], ["1 in 100, all slow", 0.01 + M.hurt, "slow"]].map(([t, f, k]) => [t, f, day * f * one >= 1e6 ? kN(day * f * one / 1e6) + " GB" : kN(day * f * one / 1e3) + " MB", f === 1 ? "bad" : "good", c.keep === k])) + kRow("One trace", one + " KB") + kRow("Slow ones kept", c.keep === "some" ? "1 in 100" : "all", c.keep === "some" ? "bad" : "good")];
    },
    sum: (c, M) => ["The whole design", kRow("Numbers", "something is wrong") + kRow("A trace", "where") + kRow("A log line", "why") + kRow("Rings when", "people wait too long") + kRow("Slowest 1%", kMs(M.p99), M.p99 < LIMIT ? "good" : "bad")]
  };
  SD_LIVE.observability = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    legend: [["up", "asks a service"], ["fail", "a slow one"]],
    slow: 8,
    cards: (c, M) => [{ k: "avg", t: "Average", v: M.avg, fmt: kMs, tone: "good" }, { k: "p99", t: "Slowest 1% over", v: c.see === "none" || c.see === "cpu" ? NaN : M.p99, fmt: (v) => isFinite(v) ? kMs(v) : "not looked at", tone: c.see === "none" || c.see === "cpu" ? "" : M.p99 > LIMIT ? "bad" : "good" }, { k: "told", t: "You are told", v: M.told, fmt: (v) => isFinite(v) ? `after ${Math.round(v / 60)} min` : c.bad && !c.out ? "by angry buyers" : "–", tone: c.bad && !c.out && !isFinite(M.told) ? "bad" : "" }, { k: "night", t: "False alarms a night", v: M.night, fmt: nf, tone: M.night > 1 ? "bad" : "good" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Requests", (v) => kN(v) + "/s"], ["bad", "Prices 3", (v) => v ? "is slow for big carts" : "works"], ["see", "You look at", (v) => ({ none: "nothing", cpu: "processors and memory", p99: "the slowest 1%", trace: "single requests" })[v]], [(c) => c.see === "p99" || c.see === "trace" ? c.win : null, "It rings after", (v) => v + " min"], ["keep", "Traces kept", (v) => ({ all: "all", some: "1 in 100", slow: "1 in 100, and all slow ones" })[v]], ["out", "Prices 3", (v) => v ? "is taken out" : "is in use"]], [["Slowest 1%", (M) => M.p99, kMs, true], ["False alarms a night", (M) => M.night, nf, true]]),
    operate: {
      start: { bad: 1, see: "cpu" },
      rps: [20, 200],
      rate: "Requests",
      panels: [["green", "The screens"], ["times", "Percentiles"], ["trace", "One trace"], ["alert", "The alarm"]],
      segs: [{ k: "see", t: "You look at", o: [["cpu", "Processors"], ["p99", "The slowest 1%"], ["trace", "Single requests"]] }, { k: "win", t: "It rings after", when: (S) => S.see !== "cpu", o: [[1, "1 min"], [5, "5 min"], [15, "15 min"]] }, { k: "out", t: "Prices 3", o: [[0, "In use"], [1, "Taken out"]] }, { k: "bad", t: "The mistake", o: [[0, "None"], [1, "Prices 3 is slow"]] }],
      why(c, M) {
        if (!c.bad || c.out) return `Everything is quick: the slowest 1% take ${kMs(M.p99)}.${c.see !== "cpu" && M.night > 1 ? ` But your alarm still rings **${nf(M.night)}** times a night for nothing.` : ""}`;
        if (c.see === "cpu") return `**${kPct(M.hurt)}** of people wait more than a second, and every screen is green. The processors are not busy. They are waiting.`;
        if (c.see === "p99") return `The slowest 1% take ${kMs(M.p99)}, so something is wrong. But **where**? The number does not say.`;
        return `This request spent ${kMs(T1(M.worst, "Database"))} on the database, and it came from **Prices 3**. Take that server out.`;
      },
      goals: [
        { text: "Be **told** that something is wrong.", test: (c, M) => c.bad === 1 && isFinite(M.told), win: "Watch what people feel, not what machines do." },
        { text: "Bring false alarms **under one** a night.", test: (c, M) => c.see !== "cpu" && M.night < 1, win: "Who is woken for nothing stops listening." },
        { text: "Find it and **stop** it.", test: (c, M) => c.bad === 1 && c.out === 1 && M.p99 < 1e3, win: "First stop the pain, then repair." }
      ]
    }
  };
}
