import "./c.ZXCOIMIP.js";
import {
  SD_LIVE,
  kBars,
  kCurve,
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
} from "./c.CYF6AAP6.js";
import {
  SD_CONCEPTS
} from "./c.FO75J3R7.js";
import "./c.IAK4DNZ4.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.heavy.59.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "serverless": { "learn": { "idea": ["Serverless functions run your code in response to requests or events; the platform creates instances as needed, **scales to zero** when idle and bills per request and per unit of compute time. No servers to size, patch or keep running, which makes them excellent for glue code, event handlers, scheduled jobs and APIs with uneven traffic.", "Trade-offs: **cold starts** after idle periods (mitigated by small packages, light runtimes or provisioned instances), limits on run time (Lambda: 15 minutes) and memory, statelessness between invocations, and bursts that can overwhelm databases unless you pool connections, cap concurrency or put a queue in between.", "Cost is per unit of work. At low or spiky volume it's very cheap; at steady high volume, always-on containers or servers usually cost less. Compare with your real traffic shape, and include the operational time saved."], "flow_title": "A function invocation", "flow": [{ "t": "Event", "d": "HTTP request, message, file, timer" }, { "t": "Instance", "d": "warm, or a cold start" }, { "t": "Handler", "d": "runs, calls dependencies" }, { "t": "Bill", "d": "per request + per GB-second" }], "key": [{ "term": "Function as a service", "means": "Running code per event without managing servers; billed per use." }, { "term": "Cold start", "means": "The delay when a new instance must be created and initialised." }, { "term": "Scale to zero", "means": "No instances, and no compute cost, when there's no traffic." }, { "term": "Provisioned concurrency", "means": "Instances kept initialised in advance to avoid cold starts, paid for while kept." }, { "term": "GB-second", "means": "Memory allocated × seconds run: the unit of function compute billing." }], "numbers": ["Lambda (us-east-1, x86, checked 2026-12-08): **$0.20** per million requests + **$0.0000166667** per GB-second.", "Fargate (us-east-1, Linux x86): **$0.04048** per vCPU-hour + **$0.004445** per GB-hour.", "A Lambda invocation can run for at most **15 minutes**."], "how_intro": "The three chapters on the left. Press Watch it to replay one.", "how": [{ "title": "Scale to zero, and cold starts", "text": ["Nothing runs when idle; the next request pays to start an instance."], "sim": "live" }, { "title": "Bursts and the database", "text": ["Functions scale faster than databases accept connections.", "Pool connections, cap concurrency, or queue."], "sim": "live" }, { "title": "The price crossover", "text": ["Cheap at low or spiky volume; always-on wins at steady high volume."], "sim": "live" }], "choose": [{ "q": "A webhook receiver gets a few thousand calls a day, in bursts. How do you run it?", "option": [{ "name": "Two always-on servers", "grade": "Weak", "text": "Paying for idle machines most of the day.", "sim": "live" }, { "name": "A function behind a queue, so bursts are absorbed", "grade": "Strong", "text": "Pennies a month, scales with bursts, nothing to patch.", "sim": "live" }] }, { "q": "A core API serves a steady 2,000 requests a second with a p99 target of 50 ms. Functions?", "option": [{ "name": "Yes, functions for everything", "grade": "Weak", "text": "Expensive at steady volume and cold starts threaten the p99.", "sim": "live" }, { "name": "Containers or servers, autoscaled; functions for the event-driven edges", "grade": "Strong", "text": "Cheaper and steadier for constant load.", "sim": "live" }] }], "tradeoffs": [{ "choice": "Low or spiky traffic", "pick": "functions", "over": "always-on servers", "why": "Pay only for use, scale from zero." }, { "choice": "Steady high traffic, tight latency", "pick": "containers or servers", "over": "functions", "why": "Lower cost per request and no cold starts." }], "related": ["webhooks", "notifications", "photo-sharing"], "interview": { "when": ["For event-driven pieces: uploads, webhooks, scheduled jobs.", "When asked about cost at low traffic, or operational simplicity."], "say": [{ "weak": "Everything will be serverless.", "strong": "Thumbnail generation runs as Lambda on S3 events with a concurrency cap; the main API runs on autoscaled containers because its steady 2,000 rps would cost several times more as functions and cold starts would hurt the p99." }], "traps": ["Ignoring cold starts for latency-critical paths.", "Letting thousands of instances connect straight to a relational database.", "Assuming serverless is always cheaper."] }, "check": [{ "q": "What is a cold start?", "options": ["A server reboot", "The delay creating and initialising a new function instance", "A failed request"], "answer": 1, "why": "It happens after idle periods or when scaling out." }, { "q": "When are functions usually cheaper than always-on containers?", "options": ["Steady high traffic", "Low or spiky traffic", "Never"], "answer": 1, "why": "You pay nothing while idle." }, { "q": "A burst starts 1,000 function instances against a database allowing 500 connections. A fix?", "options": ["Bigger function memory", "A connection pooler or a concurrency cap", "More regions"], "answer": 1, "why": "Protect the database from the burst." }, { "q": "What's Lambda billed on?", "options": ["Per hour per server", "Per request plus GB-seconds of compute", "Per user"], "answer": 1, "why": "Pay per use." }] }, "sim": [{ "id": "live", "title": "Serverless, live", "live": "serverless", "intro": "A small program makes invoices, once in ten minutes. Must a server wait for it all day? You will let it run only when it is needed, and find out when that is a bad idea.", "outro": "Pay only for work, keep the program small, and share the connections. Now a crowd comes out of nowhere.", "step": [{ "from": "client", "to": "gw", "msg": "Only when called", "kind": "how it works", "t": "Nothing runs in between", "say": "Every ten minutes somebody needs an invoice. A **function** starts, works for a tenth of a second, and is gone. You pay for that moment and look after no server.", "idea": "No call, no cost.", "panel": "idle" }, { "from": "client", "to": "gw", "msg": "The first call", "kind": "problem", "t": "It has to start first", "say": "If nobody calls for five minutes, the copy is thrown away. The next call waits until a new one is ready: find a machine, load the program, start it. This is a **cold start**.", "idea": "Who comes after a pause has to wait.", "panel": "cold" }, { "from": "client", "to": "gw", "msg": "How often?", "kind": "insight", "t": "It depends on the pauses", "say": "With one call in ten minutes, more than half start cold. With one a minute hardly any do, and with one a second none. So those with few calls feel it most.", "idea": "The busier it is, the warmer it stays.", "panel": "often" }, { "from": "client", "to": "gw", "msg": "Keep one ready", "kind": "solution", "t": "And pay a little for it", "say": "One copy is kept warm, even if nobody calls. Now nobody waits. It costs a few dollars a month. Making the program smaller helps as well, because it then starts quicker.", "idea": "Buy back the wait where it matters.", "set": { "warm": 1 }, "panel": "often" }, { "from": "client", "to": "gw", "msg": "A crowd", "kind": "improvement", "t": "From nothing to 100 a second", "say": "Every morning a shop sends its newsletter, and for ten minutes a hundred calls come each second. Ninety copies appear within a second. You did not plan for it, and nothing fell over. But most of the first calls wait for a cold start.", "idea": "It grows by itself, and it shrinks by itself.", "set": { "warm": 0, "rps": 100, "spike": 1 }, "panel": "spike" }, { "from": "client", "to": "gw", "msg": "The database", "kind": "problem", "t": "It does not grow", "say": "Now the crowd is five times larger. Each copy opens its own connection, and the database allows only a hundred. For the others there is none left, and their calls fail.", "idea": "What grows without limit meets something that does not.", "set": { "rps": 500 }, "panel": "db" }, { "from": "client", "to": "gw", "msg": "Share them", "kind": "solution", "t": "One pool for all", "say": "A small helper in between keeps a hundred connections and lends them out. The copies borrow one for a moment and give it back. No call fails any more.", "idea": "Put a gate before what cannot grow.", "set": { "pool": 1 }, "panel": "db" }, { "from": "client", "to": "gw", "msg": "All day long", "kind": "trade-off", "t": "Now it is dear", "say": "It is no longer a crowd, but normal business: 500 a second, day and night. You pay for every single call, and that adds up. Servers that are always busy would cost much less.", "idea": "A taxi is good for a trip, not for every day.", "set": { "spike": 0 }, "panel": "price" }, { "from": "client", "to": "gw", "msg": "Servers", "kind": "solution", "t": "For steady work", "say": "The steady part moves to servers. They wait for nobody, and they cost the same, busy or not. For the rare jobs and the sudden crowds the function stays.", "idea": "Steady work on servers, the rest on functions.", "set": { "how": "srv", "pool": 0 }, "panel": "price" }, { "from": "client", "to": "gw", "msg": "The whole design", "kind": "complete design", "t": "What to remember", "say": "Rare or sudden work goes into functions. Keep one ready if the first call must be quick, and guard the database. When work comes all day, count again.", "idea": "Pay for work, or pay for waiting. Choose.", "panel": "sum" }] }], "play": { "intro": "Requests pass the gateway to function instances, which call the database. Push the traffic and see what fills.", "rps": 1e3, "flow": [{ "name": "Requests", "share": 1, "path": ["client", "gw", "fn", "db"] }], "goal": [{ "text": "Push traffic until the **database** goes past 100%.", "overload": "db", "hold": 2, "win": "Functions scale out easily; what they call usually doesn't." }, { "text": "Handle **5,000** requests a second with p95 under **200 ms** and under **1%** errors.", "rps": 5e3, "p95": 200, "err": 1 }] } } });

// src/js/14-serverless.js
{
  let run = function(c, n, seed, keep = true) {
    let ready = 0, open = 0;
    const p = c.warm ? 0 : quiet(c);
    return kPlay({
      n,
      rate: drawn(c),
      seed,
      keep,
      look: 10,
      even: c.rps < 1,
      setup(s) {
        ready = c.how === "srv" ? 1e9 : c.spike ? c.warm : c.rps < 1 ? 0 : atOnce(c) * 2 + 4;
        open = c.rps < 1 || c.spike ? 0 : ready;
        if (!c.pool && c.how === "fn" && c.rps >= 1) ready = open = Math.min(CONN, ready);
      },
      *make(r, s) {
        yield ["go", "u", "fn", RTT / 2];
        let cold = 0;
        if (c.how === "fn") {
          if (c.rps < 1) cold = s.R() < p ? 1 : 0;
          else if (ready > 0) ready--;
          else cold = 1;
        }
        r.cold = cold;
        if (cold) yield start(c);
        if (cold && c.rps >= 1) {
          if (!c.pool && open >= CONN) {
            r.bad = 1;
            yield ["go", "fn", "db", 2, "fail"];
            yield ["back", "u", "fn", RTT / 2, "fail"];
            return;
          }
          open++;
        }
        yield ["go", "fn", "db", 2, "up"];
        yield WORK - 4;
        yield ["back", "fn", "db", 2, "res"];
        if (c.rps >= 1) ready++;
        yield ["back", "u", "fn", RTT / 2, "res"];
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", "People", 0, 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c), fn = c.how === "fn";
    N.push(kPart("fn", fn ? "worker" : "app", fn ? c.rps >= 1 ? `Function ×${kN(M.copies)}` : "Function" : `Servers ×${M.copies}`, 3.6, 0, { n: Math.min(6, M.copies), tag: tight ? "" : fn ? c.spike ? "All new" : c.warm ? `${c.warm} kept ready` : c.rps < 1 ? "Gone after 5 min" : "Ready" : "Always on", state: c.spike && !c.warm ? "warm" : "ok" }));
    N.push(kPart("db", "sql", "Database", 7.2, 0, M.bad > 1e-3 ? { state: "over", tag: tight ? "Full" : "No free connection" } : { tag: tight ? "" : c.pool ? "Shared connections" : "" }));
    E.push(["u", "fn"], ["fn", "db"]);
    return { nodes: N, edges: E };
  };
  const RTT = 40, WORK = 100, COLD = 800, SLIM = 200, KEEP = 300, GBS = 0.5, CALL = 2e-7, GBSEC = 166667e-10, WARM = 41667e-10, SERVER = 70, PER = 200, MONTH = 30 * 86400, CONN = 100, RUSH = 10 / 1440;
  const base = { rps: 1 / 600, how: "fn", warm: 0, slim: 0, spike: 0, pool: 0 };
  const start = (c) => c.slim ? SLIM : COLD, servers = (c) => Math.max(2, Math.ceil(c.rps / PER / 0.7));
  const atOnce = (c) => c.how === "srv" ? servers(c) : Math.max(1, Math.ceil(c.rps * WORK / 1e3)), quiet = (c) => Math.exp(-c.rps * KEEP);
  const drawn = (c) => Math.max(2, c.rps);
  const fnPrice = (rps, warm) => rps * MONTH * (CALL + WORK / 1e3 * GBS * GBSEC) + warm * GBS * WARM * MONTH, srvPrice = (rps) => SERVER * servers({ rps });
  const price = (c) => c.how === "srv" ? srvPrice(c.rps) : fnPrice(c.rps, 0) * (c.spike ? RUSH : 1) + fnPrice(0, c.warm);
  const solve = kKeep((c) => {
    const n = c.spike ? Math.max(200, Math.round(c.rps * 3)) : 4e3, q = run(c, n, 7, false), o = kStats(q, c.rps), a = c.spike ? q.filter((r) => r.t0 < start(c) + WORK) : q;
    return Object.assign(o, { cold: a.filter((r) => r.cold).length / a.length, copies: c.how === "srv" ? servers(c) : c.spike ? Math.round(c.rps * (start(c) + WORK) / 1e3) : c.rps < 1 ? 1 : atOnce(c), price: price(c), bad: a.filter((r) => r.bad).length / a.length });
  });
  const each = (v) => v >= 1 ? kN(v) + " a second" : v * 60 >= 1 ? kN(v * 60) + " a minute" : `1 in ${Math.round(1 / v / 60)} min`, usd = (v) => v < 0.1 ? "under 10 ¢" : v < 10 ? "$" + v.toFixed(2) : "$" + kN(v);
  const like = (c, o) => solve(Object.assign({}, c, o)), RATES = [1 / 600, 1 / 60, 1, 20, 100, 500], cross = () => {
    let r = 1;
    while (fnPrice(r, 0) < srvPrice(r)) r += 1;
    return r;
  };
  const PANELS = {
    idle: (c, M) => ["Between two calls", kRow("Calls", each(c.rps)) + kRow("It works", kMs(WORK)) + kRow("Of an hour, it runs", kMs(Math.min(36e5, c.rps * 3600 * WORK))) + kRow("A month, function", usd(fnPrice(c.rps, 0)), "good") + kRow("A month, 2 servers", usd(srvPrice(c.rps)), "bad") + kRow("Servers to look after", 0, "good")],
    cold: (c, M) => ["The first call after a pause", kRow("Get a machine and code", kMs(start(c) * 0.5), "bad") + kRow("Start the program", kMs(start(c) * 0.5), "bad") + kRow("Do the work", kMs(WORK)) + kRow("With the way", kMs(start(c) + WORK + RTT), "bad") + kRow("Next call", kMs(WORK + RTT), "good") + kRow("Calls that wait", kPct(M.cold), M.cold > 0.1 ? "bad" : "good")],
    often: (c) => ["How many calls start cold?", kBars([[1 / 600, "1 in 10 min"], [1 / 60, "1 a minute"], [1 / 6, "10 a minute"], [1, "1 a second"]].map(([r, t]) => [t, quiet({ rps: r }), kPct(quiet({ rps: r })), quiet({ rps: r }) > 0.1 ? "bad" : "good", Math.abs(c.rps - r) < 1e-6])) + `<p class="st-sum">nobody for 5 min: e<sup>−<b>rate</b> × <b>300 s</b></sup></p>` + kRow("Kept ready", c.warm ? c.warm + " copy" : "none", c.warm ? "good" : "")],
    spike: (c, M) => [`From 0 to ${kN(c.rps)} a second`, kRow("Copies at once", kN(M.copies)) + kRow("You did", "nothing", "good") + kRow("A month, 10 min a day", usd(M.price)) + kRow("Calls that start cold", kPct(M.cold), M.cold > 0.1 ? "warm" : "good") + kRow("Slowest 1%", kMs(M.p99), M.p99 > 500 ? "bad" : "") + kRow("Calls that fail", kPct(M.bad), M.bad > 1e-3 ? "bad" : "good")],
    db: (c, M) => ["Connections to the database", kBars([["Copies want", M.copies, kN(M.copies), M.copies > CONN && !c.pool ? "bad" : ""], ["Database allows", CONN, CONN + "", "good"]]) + kRow("Each copy has", c.pool ? "none of its own" : "one of its own", c.pool ? "good" : "bad") + (c.pool ? kRow("They share", `${CONN} at most`, "good") : "") + kRow("Calls that fail", kPct(M.bad), M.bad > 1e-3 ? "bad" : "good")],
    price: (c, M) => {
      const x = cross(), top = 200;
      return ["One month", kCurve(Array.from({ length: 41 }, (_, i) => [i * top / 40, fnPrice(i * top / 40, 0)]), [Math.min(top, c.rps), fnPrice(Math.min(top, c.rps), 0)], "0", top + "/s", c.rps > x) + kRow("Calls", each(c.rps)) + kRow("Function", usd(fnPrice(c.rps, 0)), fnPrice(c.rps, 0) > srvPrice(c.rps) ? "bad" : "good") + kRow(`${servers(c)} servers`, usd(srvPrice(c.rps)), fnPrice(c.rps, 0) > srvPrice(c.rps) ? "good" : "bad") + kRow("The same at", `${x} a second`)];
    },
    sum: (c, M) => ["The whole design", kRow("Seldom, or in bursts", "a function") + kRow("All day long", "servers") + kRow("Must be quick", "keep one ready") + kRow("The database", "shared connections") + kRow("A month", usd(M.price))]
  };
  SD_LIVE.serverless = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    legend: [["up", "asks the database"]],
    slow: 8,
    cards: (c, M) => [{ k: "p50", t: "Half answered in", v: M.p50, fmt: kMs, tone: "" }, { k: "cold", t: "Calls that start cold", v: M.cold, fmt: kPct, tone: M.cold > 0.1 ? "bad" : "good" }, { k: "bad", t: "Calls that fail", v: M.bad, fmt: kPct, tone: M.bad > 1e-3 ? "bad" : "good" }, { k: "price", t: "A month", v: M.price, fmt: usd, tone: "" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Calls", each], ["how", "It runs as", (v) => v === "fn" ? "a function" : "servers, all the time"], [(c) => c.how === "fn" ? c.warm : null, "Copies kept ready"], ["slim", "The program", (v) => v ? "is small, starts in 0.2 s" : "starts in 0.8 s"], ["spike", "The calls", (v) => v ? "come all of a sudden" : "come as usual"], ["pool", "Connections", (v) => v ? "are shared" : "one for each copy"]], [["Start cold", (M) => M.cold, kPct, true], ["Fail", (M) => M.bad, kPct, true], ["A month", (M) => M.price, usd, true]]),
    operate: {
      start: { rps: 500, spike: 1 },
      panels: [["spike", "The rush"], ["db", "Database"], ["often", "Cold starts"], ["price", "Price"]],
      segs: [{ k: "rps", t: "Calls", o: [[1 / 600, "1 in 10 min"], [1, "1 a second"], [20, "20/s"], [500, "500/s"], [2e3, "2,000/s"]] }, { k: "spike", t: "They come", when: (S) => S.rps >= 20 && S.how === "fn", o: [[0, "All day"], [1, "All of a sudden"]] }, { k: "how", t: "It runs as", o: [["fn", "A function"], ["srv", "Servers"]] }, { k: "slim", t: "The program", when: (S) => S.how === "fn", o: [[0, "Large"], [1, "Small"]] }, { k: "warm", t: "Kept ready", when: (S) => S.how === "fn", o: [[0, "None"], [1, "1 copy"], [100, "100 copies"]] }, { k: "pool", t: "Connections", when: (S) => S.how === "fn", o: [[0, "One each"], [1, "Shared"]] }],
      fix(c) {
        if (c.rps < 20 || c.how === "srv") c.spike = 0;
        if (c.how === "srv") {
          c.warm = 0;
          c.slim = 0;
          c.pool = 0;
        }
        return c;
      },
      why(c, M) {
        if (c.how === "srv") return `${M.copies} servers wait for calls day and night. That is **${usd(M.price)}** a month, busy or not.`;
        const p = ` It costs **${usd(M.price)}** a month.`;
        if (M.bad > 1e-3) return `**${kN(M.copies)}** copies are needed, and each opens its own connection. The database allows ${CONN}, so **${kPct(M.bad)}** of calls fail${c.spike ? " in the first second" : ""}.`;
        if (c.spike) return `The platform makes **${kN(M.copies)}** copies within a second. While they start, **${kPct(M.cold)}** of calls wait for a new one.${p.replace(".", "")}, for ten minutes a day.`;
        if (M.cold > 0.01) return `After five quiet minutes the copy is thrown away. So **${kPct(M.cold)}** of calls wait ${kMs(start(c))} for a new one.${p}`;
        return `There is nearly always a copy ready.${p}${fnPrice(c.rps, 0) > srvPrice(c.rps) ? ` ${servers(c)} servers would cost **${usd(srvPrice(c.rps))}**.` : ""}`;
      },
      goals: [
        { text: "500 a second come out of nowhere. Let **no call** fail.", test: (c, M) => c.spike === 1 && c.rps >= 500 && M.bad < 1e-3, win: "Copies grow by themselves. The database does not." },
        { text: "Bring the slowest 1% **under 400 ms**.", test: (c, M) => c.spike === 1 && c.rps >= 500 && M.bad < 1e-3 && M.p99 < 400, win: "A small program starts quickly." },
        { text: "Now 500 a second come **all day**. Pay under **$400** a month.", test: (c, M) => c.rps >= 500 && !c.spike && M.price < 400, win: "For steady work, servers are cheaper." }
      ]
    }
  };
}
