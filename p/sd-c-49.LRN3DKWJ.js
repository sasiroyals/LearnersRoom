import "./c.IP2AQQSF.js";
import {
  SD_LIVE,
  kBars,
  kBusyCard,
  kBusyOut,
  kCards,
  kDiff,
  kDots,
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

// src/js/gen/design.SD_CONCEPTS.heavy.49.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "rate-limiting": { "learn": { "idea": ["A **rate limiter** decides, for each request, whether this client has made too many recently. If so, it rejects with **429 Too Many Requests** (and a `Retry-After` header) before the request uses any real resources. It protects against abuse, bugs and accidental floods, and it shares capacity fairly.", "The **token bucket** is the usual algorithm: each client has a bucket of size B that refills at R tokens a second; a request takes a token. It allows bursts up to B and an average of R. **Fixed windows** (100 per minute, reset on the minute) are simpler but allow double bursts at window edges; **sliding windows** fix that.", "In a fleet, counters must be **shared** (usually Redis, with atomic operations) or each server's limit multiplies. Limit by API key, user, or IP; set tiers per plan; and put the limiter at the edge (gateway or CDN) so rejected requests cost almost nothing."], "flow_title": "One request through a token bucket", "flow": [{ "t": "Identify", "d": "API key, user, or IP" }, { "t": "Refill", "d": "add tokens for the time since last request" }, { "t": "Take", "d": "one token, atomically" }, { "t": "Pass or 429", "d": "with Retry-After" }], "key": [{ "term": "429 Too Many Requests", "means": "The HTTP status for `you are over your limit`." }, { "term": "Token bucket", "means": "Tokens refill at a steady rate up to a maximum; each request spends one." }, { "term": "Burst", "means": "Several requests at once, allowed up to the bucket size." }, { "term": "Fixed window", "means": "Count requests per clock window, such as per minute; resets at the boundary." }, { "term": "Sliding window", "means": "Counts requests in the last N seconds at any moment, with no boundary jump." }, { "term": "Sliding log", "means": "Stores the timestamp of every request and counts those in the last N seconds: exact, but uses memory per request." }, { "term": "Leaky bucket", "means": "A queue drained at a fixed rate: bursts are smoothed into a steady flow, and overflow is rejected." }, { "term": "Retry-After", "means": "A header telling the client how long to wait before trying again." }], "numbers": ["A Redis-based limiter check costs about **0.5 to 1 ms**; Redis handles **100,000+** checks a second per node.", "Typical API limits: **100 to 1,000** requests a minute per key, much less for login (about **5 per 15 minutes** per account).", "Rejecting a request at the gateway costs **far less** than serving it."], "how_intro": "The three chapters, plus rate limiting your own calls.", "how": [{ "title": "Why limit", "text": ["Shared capacity means one heavy client can hurt everyone. A limit turns `everyone is slow` into `that one client gets 429s`."], "sim": "live" }, { "title": "Token bucket", "text": ["Bucket size sets the burst; refill rate sets the long-run average. Check and take tokens atomically, for example in one Redis Lua script."], "sim": "live" }, { "title": "Choosing an algorithm", "text": ["Fixed windows allow double the limit across a boundary. Sliding windows (a log, or two weighted counters) fix that.", "A token bucket allows bursts; a leaky bucket smooths them into a steady rate."], "sim": "live" }, { "title": "Where and by what", "text": ["Shared counters for a global limit. Keys by API key, user or IP. Tiers per plan. Stricter limits on expensive or sensitive endpoints."], "sim": "live" }, { "title": "Being a good client", "text": ["When you call other APIs, respect their limits: queue your calls, back off on 429, and honour Retry-After. A client-side limiter avoids being blocked."] }], "choose": [{ "q": "A public API has 20 gateway servers. Where should rate-limit counters live?", "option": [{ "name": "In each gateway's memory", "grade": "Weak", "text": "A client spreading requests across servers gets up to 20 times the limit." }, { "name": "In a shared Redis, updated atomically", "grade": "Strong", "text": "One global count per key; about 1 ms per check.", "sim": "live" }, { "name": "In the main database", "grade": "Weak", "text": "A write per request on the busiest table in the system: the limiter becomes the bottleneck." }] }, { "q": "A mobile app legitimately sends 30 requests at once when it opens, then almost nothing. Its limit is `10 per second, fixed window`. Users complain. What do you change?", "option": [{ "name": "Raise the limit to 30 per second", "grade": "Good", "text": "Works, but now a bot can also send 30 every second, three times the old average." }, { "name": "Use a token bucket: burst 30, refill 10 a second", "grade": "Strong", "text": "The app's burst goes through, and the average stays capped at 10.", "sim": "live" }] }], "tradeoffs": [{ "choice": "Algorithm", "pick": "token bucket", "over": "fixed window", "why": "Allows honest bursts and caps the average smoothly; a little more state per client." }, { "choice": "Where", "pick": "at the edge with shared counters", "over": "inside each service", "why": "Rejects floods before they cost anything and gives one consistent limit." }], "related": ["rate-limiter", "url-shortener", "web-crawler"], "interview": { "intro": "Mention rate limits on any public API, and be ready to design the limiter itself: algorithm, key, where counters live, what the client sees.", "when": ["Any public or partner-facing API.", "Login, sign-up, search and other expensive or abusable endpoints.", "When asked how the system survives abuse or a buggy client."], "say": [{ "weak": "We'll add rate limiting.", "strong": "The gateway applies a token bucket per API key (burst 50, 10 a second; paid tier 100 a second) using an atomic Lua script in a shared Redis cluster, returning 429 with Retry-After; login has a separate 5-per-15-minutes limit per account and per IP." }, { "weak": "We limit by IP.", "strong": "Logged-in traffic is limited by user ID, since many users share an IP behind mobile carriers; anonymous traffic falls back to IP with a looser limit." }], "traps": ["Per-server counters in a fleet.", "Non-atomic read-then-write on the counter.", "Limiting only by IP when many users share one."] }, "check": [{ "q": "What HTTP status means `rate limited`?", "options": ["404", "429", "503"], "answer": 1, "why": "429 Too Many Requests, ideally with Retry-After." }, { "q": "In a token bucket, what sets the long-run average rate?", "options": ["The bucket size", "The refill rate", "The number of servers"], "answer": 1, "why": "Size is the burst; refill is the average." }, { "q": "Why share counters across gateway servers?", "options": ["So the limit is global, not per server", "To save memory"], "answer": 0, "why": "Otherwise the limit multiplies by the number of servers." }, { "q": "What is the weakness of a fixed one-minute window?", "options": ["It cannot count", "A client can send a full limit at the end of one minute and again at the start of the next", "It needs a database"], "answer": 1, "why": "Up to double the limit around the boundary." }, { "q": "With a fixed window of 100 a minute, how can a client send 200 requests in two seconds?", "options": ["It can't", "100 at the end of one window and 100 at the start of the next", "By using two IP addresses only"], "answer": 1, "why": "The counter resets at the boundary; sliding windows prevent this." }] }, "sim": [{ "id": "live", "title": "Rate limiting, live", "live": "rate-limiting", "intro": "Skylane answers one question for travel apps: is this flight on time? Twenty apps ask it politely. Then one robot does not. Everything on the board is a running model: every client has its own counter.", "outro": "You kept one client from hurting twenty, forgave honest bursts, and made several limiters count as one. Now operate the same system yourself.", "step": [{ "from": "client", "to": "gw", "msg": "Twenty apps", "kind": "how it works", "t": "Twenty polite apps", "say": "Twenty travel apps ask about three times a second each. The flight service can answer 200 a second, so it is less than a third busy and everyone is served quickly.", "idea": "A service is sized for how clients behave today.", "set": { "rps": 60 } }, { "from": "client", "to": "gw", "msg": "A robot", "kind": "problem", "t": "One client, everyone's problem", "say": "Someone's script has a bug and asks 300 times a second, without a pause. All requests stand in one line, so the twenty polite apps now wait behind the robot.", "idea": "Without limits, the greediest client decides how fast everyone is.", "set": { "bot": 300 }, "panel": "who" }, { "from": "client", "to": "gw", "msg": "A limiter", "kind": "solution", "t": "Ten a second each, and no more", "say": 'A **rate limiter** at the door counts each client by itself. The first ten a second go in. The rest get an instant "too many requests", called **429**, which costs almost nothing. The apps never notice the robot again.', "idea": "Say no early and cheaply, to the client that causes it.", "set": { "lim": 1 }, "panel": "who" }, { "from": "client", "to": "gw", "msg": "A bucket", "kind": "insight", "t": "A bucket of tokens", "say": "Each client has a bucket. A token drips in ten times a second, and every request takes one out. A quiet client saves up tokens, so it may ask **eight times at once** and still be served.", "idea": "The bucket caps the average and forgives the burst.", "panel": "bucket" }, { "from": "client", "to": "gw", "msg": "No bursts", "kind": "problem", "t": "Too strict hurts the honest", "say": "Someone shrinks the bucket to a single token. The apps still ask only three times a second, but not evenly spaced. When two requests come close together, the second is refused.", "idea": "Real clients are bursty. A limit without room for that refuses good users.", "set": { "burst": 1 }, "panel": "bucket" }, { "from": "client", "to": "gw", "msg": "Room again", "kind": "solution", "t": "Room for a burst", "say": "With twenty tokens, no honest app is refused, and the robot still gets only its ten a second. The size of the bucket and the speed it fills are two different decisions.", "idea": "Rate protects the service. Burst protects the user.", "set": { "burst": 20 }, "panel": "who" }, { "from": "client", "to": "gw", "msg": "A fixed window", "kind": "trade-off", "t": "The simple counter has an edge", "say": "A simpler limiter counts per second on the clock: ten, then reset. A clever client sends ten just **before** the second ends and ten just after. That is twice the limit in one moment, and nobody chose it. A bucket allows a burst too, but there **you** pick its size.", "idea": "A fixed window is the easiest to build, and its edges decide the burst for you.", "set": { "algo": "win" }, "panel": "edge" }, { "from": "client", "to": "gw", "msg": "Three limiters", "kind": "problem", "t": "Three doors, three counts", "say": "Traffic grows, so there are now three limiters, back with buckets. But each one counts **alone**. The robot spreads its requests over all three and gets three times its share.", "idea": "Every limiter you add raises the limit, unless they share the count.", "set": { "algo": "bucket", "n": 3, "share": 0 }, "panel": "many" }, { "from": "client", "to": "gw", "msg": "Count together", "kind": "solution", "t": "One count for all doors", "say": "The buckets move into a small, fast **shared store** that all limiters ask. It costs under a millisecond per request, and the robot is back to ten a second whichever door it tries.", "idea": "The limit belongs to the client, not to the limiter.", "set": { "share": 1 }, "panel": "many" }, { "from": "client", "to": "gw", "msg": "One address", "kind": "problem", "t": "Who is one client?", "say": "Someone decides to count by network address. Ten of the apps run in the same office and share one address, so ten honest apps now live on one allowance.", "idea": "Limit by who they are, such as a key or an account, not by where they sit.", "set": { "by": "ip" }, "panel": "who" }, { "from": "client", "to": "gw", "msg": "The whole design", "kind": "complete design", "t": "The design that keeps it fair", "say": "The robot is ten times worse now, 3,000 a second, and nobody notices. Limiters at the door, a bucket per app key, one shared count, and a clear answer: too many requests, try later.", "idea": "Count each client, forgive bursts, share the count, and refuse early.", "set": { "by": "key", "bot": 3e3 }, "panel": "sum" }] }], "play": { "intro": "Normal users and a scraper bot share one API. The gateway checks a counter for each caller. Push the traffic and see how the bot eats capacity.", "rps": 3e3, "flow": [{ "name": "Normal users", "share": 0.5, "path": ["client", "gw", "api"] }, { "name": "Scraper bot", "share": 0.4, "path": ["bot", "gw", "api"] }, { "name": "Limit checks", "share": 0.1, "path": ["client", "gw", "redis"] }], "node": [{ "id": "gw", "cap": 2e4 }, { "id": "api", "n": 2, "cap": 3e3 }, { "id": "redis", "cap": 8e4 }], "goal": [{ "text": "Push traffic until the **API servers** go past 100%.", "overload": "api", "hold": 2, "win": "Almost half that load was the bot. A limit would have turned it away at the gateway." }, { "text": "Serve **20,000** requests a second with p95 under **120 ms** and under **1%** errors.", "rps": 2e4, "p95": 120, "err": 1 }, { "text": "At **8,000** a second, **kill a server** and keep errors under **1%**.", "rps": 8e3, "killed": true, "err": 1, "win": "Spare capacity means one dead server does not hurt anyone." }] } } });

// src/js/14-rate-limiting.js
{
  let limiter = function(c) {
    const T = /* @__PURE__ */ new Map();
    return (who, i, t) => {
      const k = who + (c.share ? "" : "|" + i);
      let b = T.get(k);
      if (!b) T.set(k, b = { n: c.burst, at: t, w: -1, used: 0 });
      if (c.algo === "win") {
        const w = Math.floor(t / 1e3);
        if (b.w !== w) {
          b.w = w;
          b.used = 0;
        }
        return b.used < c.rate ? (b.used++, true) : false;
      }
      b.n = Math.min(c.burst, b.n + (t - b.at) / 1e3 * c.rate);
      b.at = t;
      return b.n >= 1 ? (b.n--, true) : false;
    };
  }, run = function(c, n, seed, keep = true, open = false) {
    let S, mem, ok;
    const all = c.rps + c.bot;
    return kPlay({
      n,
      rate: all,
      seed,
      keep,
      look: 3,
      setup(s) {
        S = s.st("app", open ? 1e6 : W);
        mem = s.st("mem", 64);
        ok = limiter(c);
      },
      *make(r, s) {
        const robot = s.R() < c.bot / all, a = robot ? -1 : Math.floor(s.R() * APPS), u = robot ? "bot" : "u", i = Math.floor(s.R() * c.n), g = "g" + i, who = robot ? "bot" : c.by === "ip" && a < 10 ? "office" : a, cls = robot ? "up" : "req";
        r.robot = robot;
        r.arr = s.t;
        if (!c.lim) {
          yield ["go", u, "app", RTT / 2, cls];
          yield ["in", S, s.exp(MS), u, cls];
          yield ["back", u, "app", RTT / 2];
          return;
        }
        yield ["go", u, g, RTT / 2, cls];
        if (c.n > 1 && c.share) {
          yield ["go", g, "mem", 0.4, "ask"];
          yield ["back", g, "mem", 0.4, "ask"];
        }
        if (!ok(who, i, s.t)) {
          r.bad = 1;
          yield ["back", u, g, RTT / 2, "fail"];
          return;
        }
        r.in = s.t;
        yield ["go", g, "app", 0.5, cls];
        yield ["in", S, s.exp(MS), g, cls];
        yield ["back", g, "app", 0.5];
        yield ["back", u, g, RTT / 2];
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", `${tight ? "Apps" : "Travel apps"} ×${APPS}`, 0, c.bot ? -1.5 : 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c), x = c.lim ? 6.8 : 4.6;
    if (c.bot) N.push(kPart("bot", "ext", tight ? "Robot" : "A runaway robot", 0, 1.7));
    if (!c.lim) (c.bot ? ["u", "bot"] : ["u"]).forEach((a) => E.push([a, "app"]));
    else for (let i = 0; i < c.n; i++) {
      const y = (i - (c.n - 1) / 2) * 2.4;
      N.push(kPart("g" + i, "ratelimit", c.n === 1 ? "Rate limiter" : "Limiter " + (i + 1), 3.5 + y * 0.2, y, i ? {} : { tag: `${c.rate}/s each` }));
      (c.bot ? ["u", "bot"] : ["u"]).forEach((a) => E.push([a, "g" + i]));
      E.push(["g" + i, "app"]);
      if (c.n > 1 && c.share) E.push(["g" + i, "mem"]);
    }
    if (c.lim && c.n > 1 && c.share) N.push(kPart("mem", "cache", tight ? "Counters" : "Shared counters", 6.9, 2.6));
    N.push(kPart("app", "app", "Flight service", x, c.lim && c.n > 1 && c.share ? -0.9 : 0, Object.assign({ pips: 1 }, kLoad(M.busy))));
    return { nodes: N, edges: E };
  };
  const RTT = 40, W = 4, MS = 20, APPS = 20, CAP = W * 1e3 / MS;
  const base = { rps: 60, bot: 0, lim: 0, algo: "bucket", rate: 10, burst: 20, n: 1, share: 1, by: "key" };
  const part = (q, robot) => q.filter((r) => !!r.robot === robot);
  const solve = kKeep((c) => {
    const all = c.rps + c.bot, free = run(c, 24e3, 7, false, true).slice(2400), good = part(free, false), bot = part(free, true), lost = (a) => a.length ? a.filter((r) => r.bad).length / a.length : 0;
    const o = { goodLost: lost(good), botIn: c.bot * (1 - lost(bot)), botLost: lost(bot) };
    o.load = c.rps * (1 - o.goodLost) + o.botIn;
    o.busy = o.load / CAP;
    o.cap = CAP;
    if (o.busy >= 1) return Object.assign(o, { stuck: true, out: CAP, bad: o.goodLost, all });
    const q = run(c, 24e3, 7, false);
    return Object.assign(kStats(part(q, false), c.rps), o, { bad: o.goodLost, all });
  });
  const worst = kKeep((c) => {
    const ok = limiter(Object.assign({}, c, { share: 1 })), T = [];
    for (let i = 0; i < 2e3; i++) {
      const t = 3500 + i * 5;
      if (ok("x", 0, t)) T.push(t);
    }
    let m = 0;
    for (let i = 0, j = 0; i < T.length; i++) {
      while (T[i] - T[j] >= 1e3) j++;
      m = Math.max(m, i - j + 1);
    }
    return m;
  });
  const PANELS = {
    who: (c, M) => ["Who gets answers", kRow("Apps ask for", kN(c.rps) + "/s") + kRow("and are refused", kPct(M.goodLost), M.goodLost > 1e-3 ? "bad" : "good") + kRow("The robot asks for", kN(c.bot) + "/s") + kRow("and gets", kN(M.botIn) + "/s", M.botIn > c.bot * 0.5 ? "bad" : "good")],
    grow: (c, M) => ["If it stays like this", kGrow(M.load, CAP)],
    bucket: (c) => {
      const L = [], W2 = 210, H = 60;
      let b = c.burst, no = 0;
      for (let i = 0; i <= 60; i++) {
        b = Math.min(c.burst, b + c.rate * 0.05);
        const ask = i === 12 ? 8 : i > 24 && i % 3 === 0 ? 1 : 0;
        for (let k = 0; k < ask; k++) if (b >= 1) b--;
        else no++;
        L.push(b);
      }
      return ["One app’s bucket over 3 seconds", `<svg viewBox="0 0 ${W2} ${H + 14}" class="st-plot"><path class="ax" d="M4 4V${H - 4}H${W2 - 4}"/><path class="ln" d="M${L.map((v, i) => (4 + i / 60 * (W2 - 8)).toFixed(1) + " " + (H - 4 - v / Math.max(c.burst, 1) * (H - 12)).toFixed(1)).join("L")}"/><text x="${4 + 0.2 * (W2 - 8)}" y="${H + 11}" text-anchor="middle">8 at once</text></svg>` + kRow("Holds", c.burst + (c.burst > 1 ? " tokens" : " token")) + kRow("Fills by", c.rate + " a second") + kRow("Refused here", no, no ? "bad" : "good")];
    },
    edge: (c) => [`Most let through in any one second`, kBars([["bucket", "Bucket of 1", 1], ["bucket", `Bucket of ${Math.max(c.burst, 2)}`, Math.max(c.burst, 2)], ["win", "Fixed window", c.burst]].map(([algo, t, burst]) => {
      const v = worst({ algo, rate: c.rate, burst });
      return [t, v, String(v), "", algo === c.algo && (algo === "win" || burst === c.burst)];
    })) + kRow("The rule says", c.rate + " a second")],
    many: (c, M) => ["Limiters that count alone", kRow("Limiters", c.n) + kRow("Each allows", c.rate + "/s") + kRow("So one client can get", (c.share ? c.rate : c.n * c.rate) + "/s", c.share ? "good" : "bad") + kRow("The robot gets", kN(M.botIn) + "/s", c.share ? "good" : "bad")],
    sum: (c, M) => ["The whole design", kRow("Apps refused", kPct(M.goodLost), "good") + kRow("Robot refused", kPct(M.botLost), "good") + kRow("Service busy", kPct(M.busy)) + kRow("99% of apps answered in", kMs(M.p99))]
  };
  SD_LIVE["rate-limiting"] = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    legend: [["up", "from the robot"], ["fail", "refused: 429"]],
    cards: (c, M) => kCards(M, [{ k: "bad", t: "Apps refused", v: M.goodLost, fmt: kPct, tone: M.goodLost > 1e-3 ? "bad" : "good" }, kBusyCard(M.busy, "Service busy")]),
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "The apps ask", (v) => kN(v) + "/s"], ["bot", "The robot asks", (v) => kN(v) + "/s"], [(c) => c.lim ? c.n : 0, "Limiters"], [(c) => c.lim ? c.algo : null, "Counts with", (v) => v === "win" ? "a fixed window" : "a bucket"], [(c) => c.lim && c.algo !== "win" ? c.burst : null, "Bucket holds"], ["share", "Counters", (v) => v ? "shared" : "each its own"], ["by", "One client is", (v) => v === "ip" ? "an address" : "an app key"]], [kBusyOut, ["Apps refused", (M) => M.goodLost, kPct, true], ["The robot gets", (M) => M.botIn, (v) => kN(v) + "/s", true], kP99]),
    operate: {
      start: { rps: 60, bot: 300, lim: 0, burst: 1 },
      rps: [10, 180],
      rate: "The apps ask",
      counts: [{ k: "n", t: "Limiters", unit: "limiter", most: 3, when: (S) => S.lim }],
      segs: [
        { k: "bot", t: "The robot asks", o: [[0, "Nothing"], [300, "300/s"], [3e3, "3,000/s"]] },
        { k: "lim", t: "Rate limiter", o: [[0, "Off"], [1, "On"]] },
        { k: "rate", t: "Each client may ask", when: (S) => S.lim, o: [[5, "5/s"], [10, "10/s"], [50, "50/s"]] },
        { k: "burst", t: "Burst allowed", when: (S) => S.lim && S.algo !== "win", o: [[1, "None"], [5, "5"], [20, "20"]] },
        { k: "algo", t: "Count with", when: (S) => S.lim, o: [["bucket", "Token bucket"], ["win", "Fixed window"]] },
        { k: "share", t: "The limiters count", when: (S) => S.lim && S.n > 1, o: [[1, "Together"], [0, "Alone"]] },
        { k: "by", t: "One client is", when: (S) => S.lim, o: [["key", "An app key"], ["ip", "An address"]] }
      ],
      panels: [["who", "Who gets in"], ["bucket", "Bucket"], ["edge", "Edges"]],
      why(c, M) {
        if (M.stuck) return `The service can answer **${CAP}** a second and **${kN(M.load)}** reach it, ${kN(M.botIn)} of them from the robot. The polite apps wait in the same line.${c.lim ? " The limit is too generous." : ""}`;
        if (!c.lim) return c.bot ? "The robot gets everything it asks for. Nothing stops it from asking for more." : "Everyone is polite, so nothing needs a limit. Until someone writes a loop with a bug.";
        if (c.by === "ip" && M.goodLost > 1e-3) return `Ten apps work behind one office address, so they share one allowance of ${c.rate} a second. **${kPct(M.goodLost)}** of polite requests are refused.`;
        if (M.goodLost > 0.01) return `**${kPct(M.goodLost)}** of polite requests are refused. Apps ask in small bursts, and ${c.algo === "win" ? "the window is full" : c.burst > 1 ? "the bucket runs dry" : "a bucket of one token allows none"}.`;
        return `Each client gets ${c.n > 1 && !c.share ? `${c.n} × ${c.rate}` : c.rate} a second. The robot asks for ${kN(c.bot)} and gets **${kN(M.botIn)}**; refusing the rest costs almost nothing. The service is ${kPct(M.busy)} busy.`;
      },
      goals: [
        { text: "Get the service under **70%** busy while the robot runs.", test: (c, M) => c.bot > 0 && !M.stuck && M.busy < 0.7, win: "A cheap “no” at the door protects the expensive work inside." },
        { text: "Now refuse **no polite app** while the robot still gets 12 a second or less.", test: (c, M) => c.bot > 0 && !M.stuck && M.goodLost < 2e-3 && M.botIn <= 12, win: "A bucket forgives a burst and still holds the average." },
        { text: "Use **three limiters** and keep the robot at 12 a second or less.", test: (c, M) => c.n === 3 && c.lim === 1 && c.bot > 0 && M.botIn <= 12 && M.goodLost < 2e-3, win: "They must count together, or every limiter you add raises the limit." },
        { text: "Refuse polite apps **by mistake**, without touching the limit or the burst.", test: (c, M) => c.lim === 1 && c.burst === 20 && c.rate === 10 && c.algo === "bucket" && M.goodLost > 0.02, win: "Many people can share one address. Limit what identifies a client." }
      ]
    }
  };
}
