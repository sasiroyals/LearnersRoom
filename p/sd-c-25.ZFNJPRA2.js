import "./c.INQBULG7.js";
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

// src/js/gen/design.SD_CONCEPTS.heavy.25.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "fault-tolerance": { "learn": { "idea": ["Failures spread. A slow dependency holds your threads and connections; you slow down; your callers time out and retry; soon a non-essential feature has taken down the whole site. This is a **cascading failure**, and the cure is to contain each failure where it starts.", "Four tools. **Timeouts** on every network call, set from real latency, so no call can hold resources for long. **Fallbacks** (cached data, defaults, hiding a section) so a page works when a nice-to-have part fails: **graceful degradation**. **Circuit breakers** that stop calling a dependency after repeated failures, fail fast while open, and probe for recovery. And careful **retries** with backoff and a budget, never an unlimited loop.", "To survive machine and zone failures, run **redundant** copies (N + 1, or across availability zones) behind health checks, and **fail over** automatically. Then test it: kill things on purpose (chaos testing) to make sure the fallbacks really work."], "flow_title": "A circuit breaker's states", "flow": [{ "t": "Closed", "d": "calls flow; failures are counted" }, { "t": "Open", "d": "after N failures: fail fast, no calls" }, { "t": "Half-open", "d": "after a wait: one trial call" }, { "t": "Closed again", "d": "if the trial works; else back to open" }], "key": [{ "term": "Cascading failure", "means": "One part's failure overloading the parts that depend on it, and so on." }, { "term": "Timeout", "means": "The longest you will wait for a call before treating it as failed." }, { "term": "Fallback", "means": "What to return when a dependency fails: cached, default or reduced data." }, { "term": "Graceful degradation", "means": "Losing features instead of the whole service." }, { "term": "Circuit breaker", "means": "A switch that stops calls to a failing dependency for a while." }, { "term": "Bulkhead", "means": "Separate pools of threads or connections per dependency, so one cannot use them all." }, { "term": "Failover", "means": "Moving traffic to a standby copy when the primary fails." }], "numbers": ["Threads busy ≈ **requests a second × seconds each waits**: 100 a second × 30 s = 3,000.", "Set timeouts a little above the dependency's **p99**: for a 50 ms service, about **200 ms**, not 30 s.", "Breakers commonly open after about **5** failures or **50%** errors, and probe after **5 to 30 s**."], "how_intro": "The three chapters, plus bulkheads.", "how": [{ "title": "How one slow service sinks everything", "text": ["A call with no timeout holds a thread for as long as the dependency takes. When it is slow, threads run out and the whole service stops, even for requests that do not need that dependency."], "sim": "live" }, { "title": "Timeouts and fallbacks", "text": ["Every network call gets a timeout based on real latency. For each dependency, decide what the page does without it: cached data, a default, or hiding the section."], "sim": "live" }, { "title": "Circuit breakers and failover", "text": ["After repeated failures, stop calling for a while and fail fast; probe with one call to see if it has recovered. Health checks and standby copies replace broken instances."], "sim": "live" }, { "title": "Bulkheads", "text": ["Give each dependency its own small pool of threads or connections. If recommendations jam its pool, the pool for the product database is untouched."] }], "choose": [{ "q": "Your checkout calls a fraud-scoring service that sometimes takes 20 seconds. Checkout pages time out at peak. What do you do?", "option": [{ "name": "Raise the web servers' thread count to 10,000", "grade": "Weak", "text": "Delays the crash and uses far more memory; the threads are still stuck waiting." }, { "name": "Timeout of about 300 ms, a breaker, and a fallback rule (allow small orders, hold large ones for review)", "grade": "Strong", "text": "Checkout stays fast and up; risk is managed by a clear business rule while fraud scoring is down.", "sim": "live" }, { "name": "Retry the fraud call 5 times", "grade": "Weak", "text": "Five times the load on a struggling service, and five times the wait." }] }, { "q": "A dependency is failing 100% of calls. What does a circuit breaker add on top of a timeout?", "option": [{ "name": "Nothing", "grade": "Weak", "text": "Each call still waits for the full timeout and adds load to the failing service." }, { "name": "Calls fail instantly while it is open, and the dependency gets room to recover", "grade": "Strong", "text": "No waiting, no extra load, and automatic recovery when trial calls succeed.", "sim": "live" }] }], "tradeoffs": [{ "choice": "When a non-essential dependency fails", "pick": "degrade (fallback)", "over": "fail the whole request", "why": "Users get most of the value; the error stays contained." }, { "choice": "Timeout length", "pick": "short, from measured p99", "over": "library defaults", "why": "Long timeouts tie up resources exactly when things go wrong." }], "related": ["payments", "news-feed", "ride-hailing", "notifications"], "interview": { "intro": "After the happy path, walk through what happens when each dependency is slow or down, and how you contain it.", "when": ["Any call to another service or an outside API.", "When asked `what happens if X goes down?`", "Designs with strict availability targets (99.9% and up)."], "say": [{ "weak": "We'll make it highly available.", "strong": "Every inter-service call has a timeout near its p99 and a circuit breaker; the feed degrades to cached trending posts if ranking is down, and services run in three zones behind health-checked load balancers." }, { "weak": "We retry on failure.", "strong": "We retry idempotent calls at most twice with jittered backoff, inside a retry budget of 10% of traffic, so a failing dependency never gets a retry storm." }], "traps": ["No timeouts, or default 30-second timeouts.", "Unlimited immediate retries.", "No plan for what the user sees when a dependency is down."] }, "check": [{ "q": "100 requests a second each wait 10 s on a slow call. About how many threads are busy?", "options": ["10", "100", "1,000"], "answer": 2, "why": "100 × 10 = 1,000." }, { "q": "What does an open circuit breaker do?", "options": ["Sends extra traffic", "Fails calls immediately without calling the dependency", "Restarts the dependency"], "answer": 1, "why": "It fails fast until a trial call succeeds." }, { "q": "What is graceful degradation?", "options": ["Slowly shutting down", "Losing a feature instead of the whole service", "Lowering image quality"], "answer": 1, "why": "Show a simpler page rather than an error." }, { "q": "How should a timeout be chosen?", "options": ["Use the library default", "A little above the dependency's normal p99", "As long as possible"], "answer": 1, "why": "Long enough for healthy calls, short enough to contain failures." }] }, "sim": [{ "id": "live", "title": "Fault tolerance, live", "live": "fault-tolerance", "intro": "A shop page asks a small service for its reviews. Nobody needs reviews to buy something. Still, that small service is about to take the whole shop down, and you will stop it.", "outro": "A limit, another try, a breaker and a page without reviews. Now make the service slow yourself and save the shop.", "step": [{ "from": "client", "to": "web", "msg": "One small helper", "kind": "how it works", "t": "The shop asks for reviews", "say": "Each page does its own work, then asks the review service. That one needs 50 ms and is half busy. Everything is fine, so nobody has thought about what happens if it is not.", "idea": "Every call can go wrong.", "panel": "call" }, { "from": "client", "to": "web", "msg": "One in ten fails", "kind": "problem", "t": "So one page in ten fails", "say": "Now one call in ten comes back with an error. The page cannot be shown without reviews, so one page in ten fails too.", "idea": "Their errors become your errors.", "set": { "rev": "flaky" }, "panel": "call" }, { "from": "client", "to": "web", "msg": "Ask again", "kind": "solution", "t": "Up to three times", "say": "If a call fails, the shop asks again. Three failures in a row are rare: one in a thousand. It costs only a few more calls.", "idea": "Small, random errors go away when you ask again.", "set": { "tries": 3 }, "panel": "tries" }, { "from": "client", "to": "web", "msg": "It gets slow", "kind": "problem", "t": "The shop stands still", "say": "One evening the service is ten times slower. It never says no, it just takes long. The shop has 60 places for pages, and soon all of them only wait. Now nobody can buy anything.", "idea": "Slow is worse than broken.", "set": { "rev": "slow", "tries": 1 }, "panel": "wait" }, { "from": "client", "to": "web", "msg": "A limit", "kind": "solution", "t": "300 ms and no longer", "say": "The shop gives up after 300 ms. Its places become free again, and pages that need no reviews work. But pages with reviews still fail, nearly all of them.", "idea": "Never wait without a limit.", "set": { "tmo": 1 }, "panel": "wait" }, { "from": "client", "to": "web", "msg": "Ask again?", "kind": "problem", "t": "Three times as many calls", "say": "What helped before does harm now. Each page asks three times, so three times as many calls hit a service that is already on its knees. Each page also stays up to three times as long, so the shop is full again.", "idea": "Asking again helps against bad luck, not against too much work.", "set": { "tries": 3 }, "panel": "storm" }, { "from": "client", "to": "web", "msg": "A breaker", "kind": "solution", "t": "Stop asking", "say": "When most of the last twenty calls have failed, the shop stops asking. Once a second it lets one call through to see if things are better. This is a **circuit breaker**. The pages still fail, but at once.", "idea": "Leave it alone, so it can get up again.", "set": { "brk": 1 }, "panel": "storm" }, { "from": "client", "to": "web", "msg": "Without reviews", "kind": "solution", "t": "The page comes anyway", "say": "A page without reviews is still a page. When there is no answer, the shop shows everything else. No page fails, and nobody waits.", "idea": "Better a little less than nothing at all.", "set": { "fall": 1 }, "panel": "wait" }, { "from": "client", "to": "web", "msg": "Afterwards", "kind": "insight", "t": "Who recovers, and who does not?", "say": "The slow minute is over. With a breaker there is no line, and everything is fine a second later. With three tries and no breaker there are more calls than the service can ever do, so it stays down though nothing is wrong any more.", "idea": "Some outages keep themselves alive.", "panel": "after" }, { "from": "client", "to": "web", "msg": "The whole design", "kind": "complete design", "t": "What to remember", "say": "Every call has a limit. After a failure ask again, a few times at most. When most calls fail, stop asking. And decide beforehand what the page looks like without the answer.", "idea": "Plan for the day your helper is slow.", "set": { "rev": "ok" }, "panel": "sum" }] }], "play": { "intro": "Product pages call the database and a recommendations service. Push the traffic, find the weak part, and see what losing a server does.", "rps": 3e3, "flow": [{ "name": "Product page", "share": 0.6, "path": ["client", "web", "db"] }, { "name": "With recommendations", "share": 0.4, "path": ["client", "web", "recs"] }], "node": [{ "id": "web", "n": 2, "cap": 3e3 }, { "id": "recs", "n": 1, "cap": 1500 }, { "id": "db", "cap": 4e3 }], "goal": [{ "text": "Push traffic until **Recommendations** goes past 100%.", "overload": "recs", "hold": 2, "win": "The smallest dependency breaks first. Without a timeout, its slowness would spread to every page." }, { "text": "Serve **20,000** requests a second with p95 under **150 ms** and under **1%** errors.", "rps": 2e4, "p95": 150, "err": 1 }, { "text": "At **8,000** a second, **kill a server** and keep errors under **1%**.", "rps": 8e3, "killed": true, "err": 1, "win": "Spare capacity means one dead server does not hurt anyone." }] } } });

// src/js/14-fault-tolerance.js
{
  let run = function(c, n, seed, keep = true) {
    let A, V, open = 0, trial = 0, last = [], on = 1;
    const told = (s, ok) => {
      if (!c.brk) return;
      trial = 0;
      if (!on) {
        if (ok) {
          on = 1;
          last = [];
        } else open = s.t + OPEN;
        return;
      }
      last.push(ok ? 1 : 0);
      if (last.length > LOOKBACK) last.shift();
      if (last.length === LOOKBACK && last.reduce((a, b) => a + b, 0) < LOOKBACK / 2) {
        on = 0;
        open = s.t + OPEN;
      }
    };
    return kPlay({
      n,
      rate: c.rps,
      seed,
      keep,
      look: 8,
      setup(s) {
        A = s.st("app", SHOP);
        V = s.st("rev", REV);
        if (c.brk && c.rev === "slow") {
          on = 0;
          open = OPEN / 4;
        }
      },
      *make(r, s) {
        yield ["go", "u", "app", RTT / 2];
        yield ["take", A, "u"];
        const in0 = s.t;
        yield OWN;
        let got = 0;
        r.asks = 0;
        for (let k = 0; k < c.tries && !got; k++) {
          if (c.brk && !on && (s.t < open || trial)) {
            r.skip = 1;
            break;
          }
          if (!on) trial = 1;
          r.asks++;
          let done = 0;
          const fails = c.rev === "flaky" && s.R() < FLAKY, end = c.tmo ? s.t + LIMIT : Infinity;
          s.side(function* () {
            yield ["go", "app", "rev", 2, "up"];
            yield ["in", V, s.exp(work(c)), "app", "up"];
            const late = s.t + 2 > end;
            yield ["back", "app", "rev", 2, fails || late ? "fail" : "res"];
            done = fails ? -1 : 1;
          });
          while (!done && s.t < end) yield 5;
          got = done > 0 ? 1 : 0;
          told(s, got);
        }
        r.hold = s.t - in0;
        s.free(A);
        if (!got) {
          if (c.fall) r.less = 1;
          else r.bad = 1;
        }
        yield ["back", "u", "app", RTT / 2, r.bad ? "fail" : "res"];
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", "Buyers", 0, 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c), L = kLoad(M.load);
    N.push(kPart("app", "app", tight ? "Shop" : "Shop pages", 3, 0, M.full >= 1 ? { state: "over", tag: tight ? "Stuck" : "All busy waiting" } : {}));
    E.push(["u", "app"]);
    if (c.brk) {
      N.push(kPart("brk", "breaker", "Breaker", 5.6, 0, { small: 1, tag: tight ? "" : c.rev === "slow" ? "Open: do not ask" : "Closed" }));
    }
    N.push(kPart("rev", "app", "Reviews", c.brk ? tight ? 9 : 8.4 : 6.6, 0, c.rev === "slow" ? { state: "over", tag: tight ? "Slow" : "Ten times slower" } : c.rev === "flaky" ? { state: "warm", tag: tight ? "1 in 10" : "1 in 10 fails" } : Object.assign(L, tight ? { tag: "" } : {})));
    if (!c.brk) E.push(["app", "rev"]);
    else E.push(["app", "rev"]);
    if (c.fall) {
      N.push(kPart("plain", "web", tight ? "Without" : "Page without reviews", ...kAt(4.2, 3.4), { small: 1 }));
      E.push(["app", "plain", "dash"]);
    }
    return { nodes: N, edges: E };
  };
  const RTT = 40, SHOP = 60, OWN = 10, REV = 10, WORK = 50, SLOW = 500, FLAKY = 0.1, LIMIT = 300, OPEN = 1e3, LOOKBACK = 20;
  const base = { rps: 100, rev: "ok", tmo: 0, tries: 1, brk: 0, fall: 0 };
  const work = (c) => c.rev === "slow" ? SLOW : WORK, cap = (c) => REV * 1e3 / work(c);
  const solve = kKeep((c) => {
    const busy = c.rps * (c.rev === "flaky" ? (1 - Math.pow(FLAKY, c.tries)) / (1 - FLAKY) : 1) / cap(c), X = { busy, cap: cap(c) };
    if (!c.tmo && busy >= 1) return Object.assign(X, { stuck: true, out: cap(c), bad: 0, less: 0, full: 9, asks: 1, load: busy });
    const q = run(c, 7e3, 7, false).filter((r) => !r.bg), b = q.slice(700), asks = b.reduce((s, r) => s + r.asks, 0) / b.length;
    return Object.assign(kStats(q, c.rps), X, { full: c.rps * b.reduce((s, r) => s + (r.hold || 0), 0) / b.length / 1e3 / SHOP, asks, load: asks * c.rps / cap(c), less: b.filter((r) => r.less).length / b.length });
  });
  const like = (c, o) => solve(Object.assign({}, c, o)), pc = (v) => v > 0 && v < 0.1 ? (v * 100).toFixed(v < 0.01 ? 2 : 1) + "%" : kPct(v);
  const after = (c, tries, brk) => {
    const inn = c.rps * tries, slow = REV * 1e3 / SLOW, back = Math.max(0, (brk ? 1e3 / OPEN : inn) - slow) * 60, out = REV * 1e3 / WORK - inn;
    return back ? out > 0 ? back / out : Infinity : OPEN / 1e3;
  };
  const PANELS = {
    call: (c, M) => ["One page", kRow("Its own work", kMs(OWN)) + kRow("Asks for the reviews", kMs(work(c)), c.rev === "slow" ? "bad" : "") + kRow("Reviews can do", kN(M.cap) + "/s", M.load >= 1 ? "bad" : "") + kRow("They are asked", kN(c.rps * M.asks) + "/s", M.load >= 1 ? "bad" : "") + kRow("Pages that fail", pc(M.bad), M.bad > 0.01 ? "bad" : "good")],
    tries: (c) => ["Ask again?", kBars([1, 2, 3].map((k) => {
      const X = like(c, { tries: k, rev: "flaky" });
      return [k === 1 ? "Once" : `Up to ${k} times`, X.bad, pc(X.bad) + " fail", X.bad > 0.02 ? "bad" : "good", c.tries === k];
    })) + kRow("Calls for 100 pages", Math.round(like(c, { rev: "flaky" }).asks * 100)) + kRow("A call fails", "1 in 10")],
    wait: (c, M) => ["The shop waits", kRow("Pages at the same time", SHOP) + kRow("One call takes", c.tmo ? "at most " + kMs(LIMIT) : "as long as it takes", c.tmo ? "good" : "bad") + kRow("Reviews can do", kN(M.cap) + "/s") + kRow("Pages wanted", kN(c.rps) + "/s") + kRow("Shop is", M.full >= 1 ? "full, stuck" : `${kPct(M.full)} full`, M.full >= 1 ? "bad" : "good") + kRow("Pages that fail", M.stuck ? "all, soon" : pc(M.bad), M.stuck || M.bad > 0.01 ? "bad" : "good")],
    storm: (c) => ["Calls to the slow service", kBars([["Ask once", { tries: 1, brk: 0 }], ["Ask 3 times", { tries: 3, brk: 0 }], ["With a breaker", { tries: 3, brk: 1 }]].map(([t, o]) => {
      const X = like(c, Object.assign({ tmo: 1, rev: "slow" }, o)), v = X.asks * c.rps;
      return [t, v, kN(v) + "/s", v > cap(c) * 1.2 ? "bad" : "good", c.tries === o.tries && c.brk === o.brk];
    })) + kRow("It can do", kN(REV * 1e3 / SLOW) + "/s") + kRow("Asking more often", "does not help", "bad")],
    after: (c) => ["The slow minute is over", kBars([["Asked once", 1, 0], ["Asked 3 times", 3, 0], ["With a breaker", 3, 1]].map(([t, k, b]) => {
      const v = after(c, k, b);
      return [t, isFinite(v) ? v : 200, isFinite(v) ? v > 90 ? Math.round(v / 60) + " min" : Math.round(v) + " s" : "never", v > 10 ? "bad" : "good", c.tries === k && c.brk === b];
    })) + kRow("It can do again", kN(REV * 1e3 / WORK) + "/s") + kRow("Three tries need", kN(c.rps * 3) + "/s", c.rps * 3 > REV * 1e3 / WORK ? "bad" : "")],
    sum: (c, M) => ["The whole design", kRow("Every call", `has a limit, ${kMs(LIMIT)}`) + kRow("It failed", `ask up to ${c.tries} times`) + kRow("Most of them fail", "stop asking") + kRow("No reviews", "show the page anyway") + kRow("Pages that fail", pc(M.bad), "good")]
  };
  SD_LIVE["fault-tolerance"] = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    legend: [["up", "asks for reviews"], ["fail", "failed, or too late"]],
    slow: 8,
    cards: (c, M) => [{ k: "p50", t: "Half see the page in", v: M.stuck ? NaN : M.p50, fmt: (v) => isFinite(v) ? kMs(v) : M.stuck ? "no limit" : "–", tone: M.stuck ? "bad" : "" }, Object.assign(kFailCard(M.bad), { fmt: pc, tone: M.bad > 0.01 ? "bad" : "good" }), { k: "less", t: "Without reviews", v: M.less, fmt: kPct, tone: M.less > 0.01 ? "warm" : "good" }, { k: "load", t: "Reviews busy", v: M.load, fmt: kPct, tone: M.load >= 1 ? "bad" : M.load >= 0.7 ? "warm" : "good" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Pages", (v) => kN(v) + "/s"], ["rev", "The review service", (v) => ({ ok: "works", flaky: "fails now and then", slow: "is ten times slower" })[v]], ["tmo", "The shop waits", (v) => v ? "at most " + kMs(LIMIT) : "as long as it takes"], ["tries", "It asks", (v) => v > 1 ? `up to ${v} times` : "once"], ["brk", "When most calls fail", (v) => v ? "it stops asking" : "it asks on"], ["fall", "Without an answer", (v) => v ? "the page has no reviews" : "the page fails"]], [kFail, ["Reviews busy", (M) => M.load, kPct, true], ["Half see the page in", (M) => M.stuck ? Infinity : isFinite(M.p50) ? M.p50 : null, (v) => isFinite(v) ? kMs(v) : "no limit", true]]),
    operate: {
      start: { rev: "slow" },
      rps: [20, 300],
      rate: "Pages",
      panels: [["wait", "The shop"], ["tries", "Ask again"], ["storm", "Calls"], ["after", "Afterwards"]],
      segs: [{ k: "rev", t: "The review service", o: [["ok", "Works"], ["flaky", "1 in 10 fails"], ["slow", "Is slow"]] }, { k: "tmo", t: "The shop waits", o: [[0, "As long as it takes"], [1, "300 ms at most"]] }, { k: "tries", t: "It asks", o: [[1, "Once"], [2, "Twice"], [3, "3 times"]] }, { k: "brk", t: "When most calls fail", when: (S) => S.tmo, o: [[0, "Ask on"], [1, "Stop asking"]] }, { k: "fall", t: "Without an answer", o: [[0, "The page fails"], [1, "No reviews shown"]] }],
      fix(c) {
        if (!c.tmo) c.brk = 0;
        return c;
      },
      why(c, M) {
        if (M.stuck) return `The review service can do ${kN(M.cap)} calls a second, and ${kN(c.rps)} pages want one. All ${SHOP} places in the shop are taken by pages that **only wait**, so nobody gets in.`;
        if (c.brk && c.rev === "slow") return `Most calls failed, so the shop stopped asking and tries one call a second. ${c.fall ? "Buyers see the page **without reviews**, and quickly." : `The pages still fail, **${pc(M.bad)}** of them, but at once.`}`;
        if (M.load >= 1) return `${c.fall ? "Pages come without reviews, each after a long wait." : M.full >= 1 ? `Each page waits up to ${c.tries} times ${kMs(LIMIT)}, so the shop is full again, and **${pc(M.bad)}** of pages fail.` : `The shop is free again, but **${pc(M.bad)}** of pages fail.`} It sends ${kN(c.rps * M.asks)} calls a second to a service that can do ${kN(M.cap)}.`;
        if (c.rev === "flaky") return `One call in ten fails. ${c.tries > 1 ? `Asked up to ${c.tries} times, only **${pc(M.bad)}** of pages do.` : "Asked once, so one page in ten does too."}`;
        return "The review service answers. All the safety costs nothing now.";
      },
      goals: [
        { text: "Reviews are slow. Get the shop **unstuck**.", test: (c, M) => c.rev === "slow" && M.full < 1, win: "Now pages fail instead of hanging. That is a step." },
        { text: "Let **no** page fail.", test: (c, M) => c.rev === "slow" && !M.stuck && M.bad < 1e-3, win: "A page without reviews still sells." },
        { text: "And see the page in **under 100 ms**.", test: (c, M) => c.rev === "slow" && !M.stuck && M.bad < 1e-3 && M.p50 < 100, win: "Do not wait for an answer you know will not come." }
      ]
    }
  };
}
