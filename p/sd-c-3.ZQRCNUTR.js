import "./c.ZXCOIMIP.js";
import {
  SD_LIVE,
  kBars,
  kBusyCard,
  kBusyOut,
  kCards,
  kDiff,
  kDots,
  kFleet,
  kKeep,
  kLoad,
  kN,
  kP99,
  kPart,
  kPct,
  kPlay,
  kRow,
  kStats
} from "./c.SSZUU6YM.js";
import {
  SD_CONCEPTS
} from "./c.FO75J3R7.js";
import "./c.I42P2TFZ.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.heavy.3.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "autoscaling": { "learn": { "idea": ['An autoscaler changes the number of servers (or pods) between a minimum and a maximum to keep a metric near a target. **Target tracking** ("keep CPU at 60%") is the usual policy; scale on whatever actually limits you, such as requests per server or queue depth for workers.', "It always **lags**: metrics are aggregated over a minute or so, and new capacity must start, warm up and pass health checks. Slow growth is fine; sudden spikes aren't. Keep **headroom** (the target below 100%), make start-up fast, keep a sensible **minimum**, and protect the system with rate limits and load shedding while it catches up.", "**Scheduled scaling** handles known events. Scale in slowly (cooldowns) to avoid flapping, and remember what doesn't scale with the servers: the database, connection limits and third-party quotas."], "flow_title": "One scaling decision", "flow": [{ "t": "Measure", "d": "a metric that reflects load" }, { "t": "Compare", "d": "with the target" }, { "t": "Change", "d": "desired count, within min and max" }, { "t": "Wait", "d": "start-up, then the metric settles" }], "key": [{ "term": "Target tracking", "means": "A policy that adjusts capacity to keep a metric near a target value." }, { "term": "Scale out / scale in", "means": "Adding / removing instances (horizontal scaling)." }, { "term": "Cooldown", "means": "A wait after scaling before scaling again, so the group doesn't flap." }, { "term": "Warm pool", "means": "Pre-initialised instances kept ready to join quickly." }, { "term": "Scheduled scaling", "means": "Changing capacity at set times for known events." }, { "term": "HPA / cluster autoscaler", "means": "Kubernetes scales pods (HPA) and, separately, the nodes they need." }], "numbers": ["VMs typically take **1-5 minutes** to join; containers on existing nodes, **seconds**.", "Metrics are usually averaged over **1 minute**; scale-in cooldowns of **5-15 minutes** are common.", "A 60% CPU target leaves **40%** headroom for growth while new capacity starts."], "how_intro": "The three chapters on the left. Press Watch it to replay one.", "how": [{ "title": "Target tracking", "text": ["Keep a metric near a target; the buffer covers start-up time."], "sim": "live" }, { "title": "Spikes outrun it", "text": ["Metric lag plus start-up time means drops during a sudden jump.", "Faster starts, headroom and load shedding help."], "sim": "live" }, { "title": "Known events", "text": ["Scale ahead of a sale or launch; check downstream limits too."], "sim": "live" }], "choose": [{ "q": "Queue workers process image uploads. What should they autoscale on?", "option": [{ "name": "CPU", "grade": "Weak", "text": "Workers waiting on I/O can have a long queue and low CPU.", "sim": "live" }, { "name": "Queue depth or the age of the oldest message", "grade": "Strong", "text": "Directly measures the backlog users feel.", "sim": "live" }] }, { "q": "A product launch at 09:00 tomorrow will bring 10× traffic. Plan?", "option": [{ "name": "Trust the autoscaler", "grade": "Weak", "text": "It will lag the step change by minutes.", "sim": "live" }, { "name": "Scheduled scale-up before 09:00, check database and third-party limits, then target tracking", "grade": "Strong", "text": "Capacity ready before it's needed.", "sim": "live" }] }], "tradeoffs": [{ "choice": "Target", "pick": "50-70% utilisation", "over": "90%", "why": "Headroom covers the minutes scaling takes." }, { "choice": "Known peaks", "pick": "scheduled scaling", "over": "reactive only", "why": "Nothing reactive beats a step change." }], "related": ["ticket-booking", "video-streaming", "online-exam"], "interview": { "when": ["When traffic varies by time of day or has spikes.", "When asked how the design handles 10× load."], "say": [{ "weak": "We'll autoscale.", "strong": "Target tracking at 60% CPU on the API (min 4 across 3 zones, max 60), queue-depth scaling for workers, scheduled scale-up before known events, and rate limiting to protect the database during the minutes scaling takes." }], "traps": ["Assuming autoscaling is instant.", "Scaling the app tier into a database that can't take it.", "Scaling workers on CPU when the queue is the real signal."] }, "check": [{ "q": "Why does autoscaling lag a sudden spike?", "options": ["It's disabled at peaks", "The metric is delayed and new servers take time to start", "Load balancers are slow"], "answer": 1, "why": "Measurement plus start-up time." }, { "q": "Why target 60% CPU rather than 95%?", "options": ["Cheaper", "Headroom to absorb growth while scaling", "CPUs overheat"], "answer": 1, "why": "The buffer covers the lag." }, { "q": "Best way to handle a known launch at 09:00?", "options": ["Hope", "Scheduled scaling ahead of time", "Turn off autoscaling"], "answer": 1, "why": "Don't react to what you can predict." }, { "q": "What should queue workers scale on?", "options": ["CPU", "Queue depth or oldest message age", "Memory"], "answer": 1, "why": "It measures the backlog directly." }] }, "sim": [{ "id": "live", "title": "Autoscaling, live", "live": "autoscaling", "intro": "Front Row sells cinema tickets. Hardly anyone buys at five in the morning, and everyone does at eight in the evening. Follow one whole day, and then a day with a big sale at noon. The day is really played through, ten seconds at a time.", "outro": "You let the servers follow the buyers, saw why help always comes a little late, and prepared for the moment you knew about. Now run the shop yourself.", "step": [{ "from": "users", "to": "lb", "msg": "Early morning", "kind": "how it works", "t": "Five in the morning", "say": "Two servers sell the tickets. At five o'clock a few night owls are buying, and the servers are mostly idle.", "idea": "Traffic has a daily rhythm. Servers do not, unless someone changes their number.", "set": { "at": 300 }, "panel": "day" }, { "from": "users", "to": "lb", "msg": "Eight o'clock", "kind": "problem", "t": "The same two servers at eight", "say": "In the evening 700 buyers a second arrive, and two servers can answer 400. The line only gets longer. Look at the picture: for hours, the buyers are above what the servers can answer.", "idea": "The size that was fine this morning is far too small tonight.", "set": { "at": 1200 }, "panel": "day" }, { "from": "users", "to": "lb", "msg": "Buy for the peak", "kind": "trade-off", "t": "Six servers, day and night", "say": "Someone sets it to six for good. The evening is fine now. But look at five in the morning: six servers with work for less than one, and the bill is three times as high.", "idea": "Sized for the peak, you pay for the peak at every hour.", "set": { "n": 6, "at": 300 }, "panel": "bill" }, { "from": "users", "to": "lb", "msg": "An autoscaler", "kind": "solution", "t": "Let the number follow the buyers", "say": "An **autoscaler** checks once a minute how busy the servers are and adds or removes some. By evening it has started enough of them, one after another, without anybody watching.", "idea": "Capacity becomes something that changes, like the traffic.", "set": { "auto": 1, "at": 1200 }, "panel": "loop" }, { "from": "users", "to": "lb", "msg": "The bill", "kind": "insight", "t": "What the rhythm is worth", "say": "At five in the morning it is back to two. Nobody was turned away all day, and the day costs less than two thirds of six fixed servers.", "idea": "You save the space between the peak and the rest of the day.", "set": { "at": 300 }, "panel": "bill" }, { "from": "users", "to": "lb", "msg": "A big sale", "kind": "problem", "t": "A big sale, at noon sharp", "say": "Tickets for a premiere go on sale at 12:00, and within a minute 1,600 more buyers a second are there. At 12:03 the new servers are still **starting**. They cost money, and they help nobody yet.", "idea": "An autoscaler reacts. It cannot see what is coming.", "set": { "sale": 1600, "at": 723 }, "panel": "hour" }, { "from": "users", "to": "lb", "msg": "It guesses low", "kind": "insight", "t": "A full server cannot say how full", "say": "The autoscaler looks at how busy servers are, and that number stops at 100%. Servers with three times too much work look the same as servers with a little too much. So it adds a few, waits, and adds a few more.", "idea": "A measure that has a ceiling hides how bad it is.", "panel": "lag" }, { "from": "users", "to": "lb", "msg": "Count requests", "kind": "solution", "t": "Measure what people ask for", "say": "Now it counts requests per server instead. That number has no ceiling, so it asks for **all** the servers it needs at the first look.", "idea": "Scale on the demand itself, not on a sign of it.", "set": { "by": "req" }, "panel": "lag" }, { "from": "users", "to": "lb", "msg": "Start faster", "kind": "solution", "t": "Servers that start in 30 seconds", "say": "Most of the wait is a server getting ready: starting, loading the program, filling its memory. Prepared images cut that from three minutes to half a minute.", "idea": "A quick start helps more than a clever rule.", "set": { "boot": 0.5 }, "panel": "lag" }, { "from": "users", "to": "lb", "msg": "Tell it", "kind": "solution", "t": "Tell it what you know", "say": "Still some buyers were too early. But everyone knew about the sale. So the plan asks for 14 servers from 11:45, and at noon they are already standing there.", "idea": "Scale ahead for what you know, and let the loop handle what you don't.", "set": { "sched": 14 }, "panel": "hour" }, { "from": "users", "to": "lb", "msg": "Too tight", "kind": "trade-off", "t": "Do not run them too full", "say": "Someone wants to save more and keeps servers 90% busy. It costs a little less, and every evening buyers wait longer, because nothing is left for a busy second or for the minute until help arrives.", "idea": "The space you leave free is what covers the delay.", "set": { "target": 0.9, "at": 1200 }, "panel": "day" }, { "from": "users", "to": "lb", "msg": "The whole design", "kind": "complete design", "t": "The design for every day", "say": "Servers follow requests, not a guess. They start in half a minute, run 60% busy, and are ready before a known sale. At 12:01 on the biggest day of the year, everyone gets an answer.", "idea": "Follow the demand, start fast, leave room, and plan for what you know.", "set": { "target": 0.6, "at": 721 }, "panel": "sum" }] }], "play": { "intro": "The load balancer spreads traffic over the server group and its database. Push traffic, then add servers to the group and see where the limit moves.", "rps": 2e3, "flow": [{ "name": "Requests", "share": 1, "path": ["users", "lb", "asg", "db"] }], "goal": [{ "text": "Push traffic until the **server group** goes past 100%.", "overload": "asg", "hold": 2, "win": "This is where an autoscaler would add servers." }, { "text": "Handle **6,000** requests a second with p95 under **200 ms** and under **1%** errors.", "rps": 6e3, "p95": 200, "err": 1 }] } } });

// src/js/14-autoscaling.js
{
  let run = function(c, n, seed, keep = true) {
    const w = now(c), F = fleet(w.n);
    return kPlay({ n, rate: w.rate, seed, keep, setup: F.setup, make: (r, s) => F.via(r, s, function* (x, from) {
      yield ["in", x, s.exp(20), from];
    }) });
  }, scene = function(c, tight) {
    if (c.off) return { nodes: [kPart("u", "client", tight ? "Buyers" : "Ticket buyers", 0, 0)], edges: [] };
    const M = solve(c), F = fleet(M.n), [N, E, ids, x] = F.parts(tight, kLoad(M.busy));
    if (c.auto) {
      N.push(kPart("as", "worker", "Autoscaler", 2.6, 2.9, { low: 1, tag: M.soon ? `starting ${M.soon}` : tight ? "" : "watching", state: M.soon ? "warm" : "ok" }));
      ids.forEach((id) => E.push(["as", id]));
    }
    if (M.soon) N.push(kPart("new", "app", `Starting ×${M.soon}`, x - 0.1, F.many ? 1.6 : 2.4, { n: Math.min(6, M.soon), state: "dead" }));
    return { nodes: N, edges: E };
  }, plot = function(c, a, b, words) {
    const D = day(past(c)), W = 210, H = 84, i0 = a * 60 / DT, i1 = Math.min(DAY / DT - 1, b * 60 / DT), step = Math.max(1, Math.round((i1 - i0) / 140)), R = [], U = [];
    let top = 0;
    for (let i = i0; i <= i1; i += step) {
      R.push([i, D.rate[i]]);
      U.push([i, D.up[i] * ONE]);
      top = Math.max(top, D.rate[i], D.up[i] * ONE);
    }
    const x = (i) => (4 + (i - i0) / (i1 - i0) * (W - 8)).toFixed(1), y = (v) => (H - 4 - v / top / 1.04 * (H - 10)).toFixed(1), at = x(Math.max(i0, Math.min(i1, c.at * 60 / DT)));
    return `<svg viewBox="0 0 ${W} ${H + 14}" class="st-plot"><path class="ax" d="M4 4V${H - 4}H${W - 4}"/><path class="l2" d="M${U.map(([i, v], k) => (k ? `H${x(i)}V` : x(i) + " ") + y(v)).join("")}"/><path class="ln" d="M${R.map(([i, v]) => x(i) + " " + y(v)).join("L")}"/><path class="mk" d="M${at} 4V${H - 4}"/><text x="4" y="${H + 11}">${clock(a)}</text><text x="${W - 4}" y="${H + 11}" text-anchor="end">${clock(b)}</text></svg><p class="st-key"><i class="ln"></i>${words || "buyers"} <i class="l2"></i>servers can answer</p>`;
  };
  const DT = 10, DAY = 86400, ONE = 200, SALE = 12 * 3600, PRICE = 0.1;
  const base = { rps: 700, n: 2, auto: 0, target: 0.6, by: "cpu", boot: 3, sale: 0, sched: 0, at: 300 };
  const shape = (s) => {
    const h = (s / 3600 + 19) % 24, p = h < 15 ? h / 15 : (24 - h) / 9;
    return 0.12 + 0.88 * Math.pow(0.5 - 0.5 * Math.cos(Math.PI * p), 1.3);
  };
  const arriving = (c, s) => c.rps * shape(s) + (c.sale && s >= SALE && s < SALE + 5400 ? c.sale * Math.min(1, (s - SALE) / 60) * Math.exp(-Math.max(0, s - SALE - 900) / 900) : 0);
  const day = kKeep((c) => {
    const N = DAY / DT, rate = new Float64Array(N), up = new Int16Array(N), soon = new Int16Array(N);
    let run2 = c.auto ? Math.max(2, Math.ceil(arriving(c, 0) / ONE / c.target)) : c.n, boot = [], hist = [], lost = 0, sec = 0, sum = 0;
    for (let i = 0; i < N; i++) {
      const s = i * DT, r = rate[i] = arriving(c, s);
      boot = boot.filter((t) => {
        if (t > s) return true;
        run2++;
        return false;
      });
      lost += Math.max(0, r - run2 * ONE) * DT;
      up[i] = run2;
      soon[i] = boot.length;
      sec += (run2 + boot.length) * DT;
      sum += r;
      if (c.auto && s % 60 === 0 && s) {
        const seen = sum / 6;
        let need = Math.ceil((c.by === "cpu" ? Math.min(1, seen / (run2 * ONE)) * run2 : seen / ONE) / c.target - 1e-9);
        if (c.sched && s >= SALE - 900 && s < SALE + 2700) need = Math.max(need, c.sched);
        need = Math.max(2, need);
        hist.push(need);
        if (hist.length > 10) hist.shift();
        const have = run2 + boot.length;
        if (need > have) for (let k = have; k < need; k++) boot.push(s + c.boot * 60);
        else if (!boot.length) run2 = Math.min(run2, Math.max(...hist));
      }
      if (s % 60 === 0) sum = 0;
    }
    return { rate, up, soon, lost, hours: sec / 3600 };
  });
  const past = (c) => Object.assign({}, c, { at: 0 }), now = (c) => {
    const D = day(past(c)), i = Math.min(DAY / DT - 1, c.at * 60 / DT);
    return { D, i, rate: D.rate[i], n: D.up[i], soon: D.soon[i] };
  };
  const fleet = (n, tight) => kFleet({ n, down: 0 }, { max: 2, lb: true, user: "Ticket buyers", tightUser: "Buyers" });
  const solve = kKeep((c) => {
    const w = now(c), busy = w.rate / (w.n * ONE), o = { busy, n: w.n, soon: w.soon, rate: w.rate, lost: w.D.lost, hours: w.D.hours, cap: w.n * ONE };
    return busy >= 1 ? Object.assign(o, { stuck: true, out: o.cap, bad: 0 }) : Object.assign(kStats(run(c, 16e3, 7, false), w.rate), o);
  });
  const clock = (m) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;
  const enough = (c) => {
    const D = day(past(c));
    let i = SALE / DT;
    const a = D.up[i];
    let first = 0, all = 0;
    for (let k = i; k < i + 540; k++) {
      if (!first && D.up[k] > a) first = (k - i) * DT;
      if (D.rate[k] > D.up[k] * ONE) all = (k - i + 1) * DT;
    }
    return { first, all };
  };
  const mins = (s) => s ? (s / 60).toFixed(1) + " min" : "at once";
  const PANELS = {
    day: (c, M) => ["One day", plot(c, 0, 1440) + kRow("Turned away today", kN(M.lost), M.lost > 1 ? "bad" : "good")],
    hour: (c, M) => ["Around noon", plot(c, 705, 750) + kRow("Turned away today", kN(M.lost), M.lost > 1 ? "bad" : "good")],
    bill: (c, M) => {
      const rows = [["Two all day", { auto: 0, n: 2 }], ["For the peak", { auto: 0, n: 6 }], ["Autoscaling", { auto: 1 }]].map(([t, o]) => {
        const D = day(past(Object.assign({}, c, o)));
        return [t, D.hours, "$" + (D.hours * PRICE).toFixed(0), D.lost > 1 ? "bad" : "good", c.auto ? !!o.auto : c.n === o.n];
      });
      return ["Price of one day", kBars(rows) + kRow("Turned away today", kN(M.lost), M.lost > 1 ? "bad" : "good")];
    },
    loop: (c, M) => ["How it decides, every minute", kRow("Buyers a second", kN(M.rate)) + kRow("One server answers", ONE + "/s") + kRow("It wants them", kPct(c.target) + " busy") + `<p class="st-sum"><b>${kN(M.rate)}</b> ÷ (<b>${ONE}</b> × <b>${c.target}</b>) = <b>${(M.rate / ONE / c.target).toFixed(1)}</b></p>` + kRow("So it runs", M.n, "good")],
    lag: (c, M) => {
      const e = enough(c);
      return ["Why help comes late", kRow("It looks", "once a minute") + kRow("A server starts in", c.boot < 1 ? c.boot * 60 + " s" : c.boot + " min", c.boot > 1 ? "bad" : "good") + kRow("First help after", mins(e.first), e.first > 120 ? "bad" : "") + kRow("Enough after", mins(e.all), e.all > 60 ? "bad" : "good") + kRow("Turned away", kN(M.lost), M.lost > 1 ? "bad" : "good")];
    },
    sum: (c, M) => ["The whole design", plot(c, 0, 1440) + kRow("Turned away today", kN(M.lost), M.lost > 1 ? "bad" : "good") + kRow("Price of the day", "$" + (M.hours * PRICE).toFixed(0))]
  };
  SD_LIVE.autoscaling = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    cards: (c, M) => kCards(M, [{ k: "n", t: "Servers at " + clock(c.at), v: M.n, fmt: (v) => String(Math.round(v)), tone: "" }, kBusyCard(M.busy)]),
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["at", "The time", clock], [(c) => kN(now(c).rate), "Buyers a second"], ["auto", "Servers are set", (v) => v ? "by the autoscaler" : "by hand"], [(c) => now(c).n, "Servers now"], [(c) => c.auto ? c.by : null, "It looks at", (v) => v === "cpu" ? "how busy they are" : "requests per server"], [(c) => c.auto ? c.boot : null, "A server starts in", (v) => v < 1 ? v * 60 + " s" : v + " min"], [(c) => c.auto ? c.target : null, "Kept at", kPct]], [["Turned away today", (M) => M.lost, kN, true], kBusyOut, kP99]),
    operate: {
      start: { rps: 700, n: 2, at: 1200 },
      rps: [100, 3e3],
      rate: "Evening peak",
      counts: [{ k: "n", t: "Servers all day", most: 16, when: (S) => !S.auto }],
      segs: [{ k: "at", t: "Look at", o: [[300, "5:00"], [719, "11:59"], [723, "12:03"], [1200, "20:00"]] }, { k: "sale", t: "Big sale at noon", o: [[0, "No"], [1600, "Yes"]] }, { k: "auto", t: "Autoscaler", o: [[0, "Off"], [1, "On"]] }, { k: "target", t: "Keep servers", when: (S) => S.auto, o: [[0.4, "40% busy"], [0.6, "60%"], [0.9, "90%"]] }, { k: "by", t: "It looks at", when: (S) => S.auto, o: [["cpu", "How busy"], ["req", "Requests"]] }, { k: "boot", t: "A server starts in", when: (S) => S.auto, o: [[0.5, "30 s"], [3, "3 min"], [8, "8 min"]] }, { k: "sched", t: "Ready before the sale", when: (S) => S.auto, o: [[0, "No"], [14, "14 servers"]] }],
      panels: [["day", "The day"], ["hour", "Noon"], ["loop", "Rule"], ["lag", "Lag"]],
      why(c, M) {
        const lost = M.lost > 1 ? ` Over the day **${kN(M.lost)}** requests are turned away.` : " Nobody is turned away today.";
        if (M.stuck) return `At ${clock(c.at)} **${kN(M.rate)}** buyers a second meet ${M.n} servers that can answer **${kN(M.cap)}**. ${c.auto ? M.soon ? `${M.soon} more are starting, but a starting server helps nobody yet.` : "The autoscaler has not seen it yet." : "Nobody is there to add one."}${lost}`;
        if (!c.auto) return `${c.n} servers run all day, whether they are needed or not. At ${clock(c.at)} they are **${kPct(M.busy)}** busy. The day costs **$${(M.hours * PRICE).toFixed(0)}**.${lost}`;
        return `At ${clock(c.at)} there are ${kN(M.rate)} buyers a second. To keep servers near ${kPct(c.target)} busy it runs **${M.n}**. The day costs **$${(M.hours * PRICE).toFixed(0)}**.${lost}`;
      },
      goals: [
        { text: "With the autoscaler **off**, turn **nobody** away on a normal day (evening peak 700 or more).", test: (c, M) => !c.auto && c.rps >= 700 && !c.sale && M.lost < 1, win: "It works, and you pay for the evening all night long." },
        { text: "Do the same for **under $9** a day.", test: (c, M) => c.rps >= 700 && !c.sale && M.lost < 1 && M.hours * PRICE < 9, win: "The servers now follow the buyers." },
        { text: "Open the **sale** and let the autoscaler face it alone: under **70,000** turned away.", test: (c, M) => c.sale > 0 && c.auto === 1 && !c.sched && M.lost < 7e4, win: "A true measure and fast starts shorten the lag. They do not remove it." },
        { text: "Get through the sale and turn **nobody** away.", test: (c, M) => c.sale > 0 && c.auto === 1 && M.lost < 1, win: "You knew when it would start. The autoscaler did not, until you told it." }
      ]
    }
  };
}
