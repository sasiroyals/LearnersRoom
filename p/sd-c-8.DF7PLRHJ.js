import {
  SD_LIVE,
  kBars,
  kBusyCard,
  kBusyOut,
  kCurve,
  kDiff,
  kDots,
  kGrow,
  kKeep,
  kLoad,
  kMs,
  kN,
  kPart,
  kPct,
  kPlay,
  kRow,
  kSpots,
  kStats
} from "./c.YVSSJZ5F.js";
import "./c.ZXCOIMIP.js";
import {
  SD_CONCEPTS
} from "./c.FO75J3R7.js";
import "./c.SYNBFMHN.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.heavy.8.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "capacity": { "learn": { "idea": ["**Throughput** is how many requests a system finishes per second. **Latency** is how long each one takes. **Concurrency** is how many are in progress at once. **Little's law** connects them for any stable system: concurrency = throughput × latency. At 2,000 requests a second and 100 ms each, about 200 are in progress, so you need at least 200 threads, connections or slots somewhere along the path.", "**Utilisation** is throughput × work per request ÷ capacity. Because requests arrive at random moments, queues form before 100%. Queueing theory says waiting grows roughly like 1 ÷ (1 − utilisation): at 50% busy a request waits about as long as the work, at 90% about nine times longer, and at 100% the queue grows without bound. That cliff is **saturation**.", "**Capacity management** means measuring every resource that can saturate (CPU, memory, threads, connections, disk, network, downstream limits), forecasting the peak, and keeping utilisation at peak around 60 to 75%, with room to lose a machine. The resource that saturates first, the bottleneck, decides the whole system's capacity."], "flow_title": "The capacity checklist", "flow": [{ "t": "Measure", "d": "rate, latency, utilisation per resource" }, { "t": "Little's law", "d": "concurrency = rate × time" }, { "t": "Find the bottleneck", "d": "first resource to saturate" }, { "t": "Plan headroom", "d": "60 to 75% at peak, N + 1" }], "key": [{ "term": "Throughput", "means": "Requests completed per second." }, { "term": "Concurrency", "means": "Requests in progress at the same moment." }, { "term": "Little's law", "means": "In progress = arrival rate × time each spends in the system (L = λW)." }, { "term": "Utilisation", "means": "The share of time a resource is busy: rate × work per request ÷ capacity." }, { "term": "Saturation", "means": "Demand at or above capacity: queues grow without limit and latency climbs." }, { "term": "Bottleneck", "means": "The resource that saturates first and caps the whole system." }, { "term": "Headroom", "means": "Spare capacity kept on purpose for bursts and failures." }, { "term": "Queueing delay", "means": "Time spent waiting for a free resource, as opposed to being served." }], "numbers": ["With random arrivals, at **50%** busy the average wait is about **1×** the work; at **80%**, about **4×**; at **90%**, about **9×** (single server).", "Keep peak utilisation around **60 to 75%** for latency-sensitive services.", "1,000 requests a second × 200 ms = **200** in progress (Little's law).", "Throughput never exceeds capacity; beyond it, only latency and errors grow."], "how_intro": "The three chapters on the left. Press Watch it to replay one.", "how": [{ "title": "Little's law", "text": ["Concurrency equals rate times time. It needs no assumptions about the traffic, only a stable system, so it works for threads, connections, queue depth and even people in a shop.", "Use it backwards too: if a pool of 50 connections is always full and queries take 10 ms, you are doing about 5,000 queries a second."], "sim": "live" }, { "title": "Why the curve bends", "text": ["Random arrivals bunch up. At low utilisation a bunch finds free workers; near 100% it finds them all busy, and the backlog takes a long time to clear.", "This is why a service that was fine at 70% falls over at 95% with only a modest traffic increase."], "sim": "live" }, { "title": "Planning headroom", "text": ["Size for the forecast peak at 60 to 75% utilisation, check every resource on the path, and add one machine so a failure does not push you onto the cliff.", "Autoscaling helps with gradual growth; headroom covers the minutes before new capacity arrives."], "sim": "live" }], "choose": [{ "q": "A service runs at 92% CPU at peak and its p99 is terrible, though average latency looks acceptable. Best next step?", "option": [{ "name": "Add capacity to bring peak utilisation to about 70%", "grade": "Strong", "text": "Near saturation, queueing dominates the tail. A little headroom cuts it dramatically.", "sim": "live" }, { "name": "Optimise the code by 5%", "grade": "Good", "text": "Helps a little; at 92% even small improvements matter, but not enough on their own." }, { "name": "Nothing: the average is fine", "grade": "Weak", "text": "Averages hide the queue. Users in the tail are the ones who leave." }] }, { "q": "Traffic: 4,000 requests a second, 25 ms each, on servers with 16 threads each. How many servers at minimum, before headroom?", "option": [{ "name": "1", "grade": "Weak", "text": "4,000 × 0.025 = 100 in progress, far more than 16 threads." }, { "name": "7, then about 9 to 10 with headroom", "grade": "Strong", "text": "100 ÷ 16 = 6.25, so 7 at 100%. At 70% that is 9, plus one spare.", "sim": "live" }, { "name": "250", "grade": "Weak", "text": "That treats each request as needing its own server." }] }], "tradeoffs": [{ "choice": "Peak utilisation target", "pick": "about 70%", "over": "90% or more to save money", "why": "Short queues and room for failures and bursts. The cost is paying for capacity that is idle most of the time." }, { "choice": "What to watch", "pick": "saturation signals: queue length, pool waits, p99", "over": "average CPU only", "why": "Queues and tails show trouble before averages do." }], "related": ["url-shortener", "ticket-booking"], "interview": { "intro": 'Capacity reasoning is how you turn "1 million daily users" into a number of servers, and how you explain why a system that looked fine fell over.', "when": ["In the estimation step: requests a second at peak, then concurrency with Little's law.", "When sizing pools, workers or partitions.", "When asked why latency spiked during a traffic increase."], "say": [{ "weak": "We'll have enough servers.", "strong": "At peak 4,000 requests a second at 25 ms each, Little's law gives 100 in flight; with 16 threads per server that's 7 servers at 100%, so I'd run 10 for 70% utilisation with one to spare." }, { "weak": "Latency went up because traffic went up.", "strong": "Utilisation went from 70% to 95%; queueing delay grows roughly like 1/(1−ρ), so a 35% traffic increase made the p99 several times worse." }], "traps": ["Planning for 100% utilisation.", "Watching averages and missing the queue in the tail.", "Sizing one tier and forgetting the database, pools or a downstream limit."] }, "check": [{ "q": "500 requests a second, each taking 200 ms. How many are in progress?", "options": ["2.5", "100", "2,500"], "answer": 1, "why": "Little's law: 500 × 0.2 = 100." }, { "q": "Why do queues form before a resource is 100% busy?", "options": ["Requests arrive at random and bunch up", "Servers slow down when warm", "They do not"], "answer": 0, "why": "A burst can find every worker busy even when the average leaves room." }, { "q": "What happens to throughput once a resource saturates?", "options": ["It keeps rising with traffic", "It stays at capacity while waiting and errors grow", "It drops to zero"], "answer": 1, "why": "Capacity caps throughput; extra demand becomes queueing and timeouts." }, { "q": "A sensible peak utilisation target for a latency-sensitive service is about…", "options": ["99%", "60 to 75%", "10%"], "answer": 1, "why": "Enough headroom to keep queues short and survive a failure." }] }, "sim": [{ "id": "live", "title": "Capacity, live", "live": "capacity", "intro": "Harborline sells ferry tickets. Every booking keeps one worker busy until it is done. Follow the desk from a slow Tuesday to the first weekend of summer, and work out how many servers it needs. Everything on the board is a running model.", "outro": "You counted the workers with one multiplication, met the point where waiting explodes, and turned it into a number of servers. Now plan it yourself.", "step": [{ "from": "client", "to": "lb", "msg": "Ten a second", "kind": "how it works", "t": "How many workers are busy?", "say": "Ten bookings arrive each second and each takes 0.2 seconds. Multiply: 10 × 0.2 = **2** workers busy, on average. Count the lights under the server, they agree.", "idea": "Busy workers = arrivals a second × seconds each. This is Little's law.", "set": { "rps": 10 }, "panel": "little" }, { "from": "client", "to": "lb", "msg": "A busier day", "kind": "insight", "t": "Twice the traffic, twice the workers", "say": "Twenty a second now arrive, so four of the eight workers are busy. You did not have to measure anything. The multiplication told you before it happened.", "idea": "Two of the three numbers always give you the third.", "set": { "rps": 20 }, "panel": "little" }, { "from": "client", "to": "lb", "msg": "A slow partner", "kind": "problem", "t": "Same traffic, slower work", "say": "The payment partner has a bad day and each booking takes 0.5 seconds instead of 0.2. Nobody new came, yet 20 × 0.5 = **10** workers are needed and there are eight. The line starts to grow.", "idea": "Slow work fills a system exactly like more traffic does.", "set": { "S": 500 }, "panel": "grow" }, { "from": "client", "to": "lb", "msg": "Near the top", "kind": "problem", "t": "90% busy feels nothing like 60%", "say": "The partner is fast again and 36 bookings a second arrive. The workers are 90% busy. That sounds efficient, but a free worker is now rare, so almost every burst becomes a line.", "idea": "Waiting does not rise steadily. It bends upward near the top: the **knee**.", "set": { "S": 200, "rps": 36 }, "panel": "knee" }, { "from": "client", "to": "lb", "msg": "The last percent", "kind": "impact", "t": "Two more a second", "say": "Only two more bookings a second, 5% more traffic. Look at how much the slowest wait grew. This is why a system that was fine last week falls apart on a normal Friday.", "idea": "Past the knee, small growth has a big price.", "set": { "rps": 38 }, "panel": "tail" }, { "from": "client", "to": "lb", "msg": "A second server", "kind": "solution", "t": "Add room, lose the line", "say": "A second server doubles the workers. The same 38 a second now keep under half of them busy, and the wait almost vanishes. The bookings still take 0.2 seconds each.", "idea": "You buy capacity to remove waiting, not to make work faster.", "set": { "n": 2 }, "panel": "knee" }, { "from": "client", "to": "lb", "msg": "Two lines", "kind": "problem", "t": "Free workers, waiting people", "say": "Summer starts: 72 a second. Bookings are dealt to the two servers blindly, so each has **its own line**. Someone waits at Server 1 while a worker at Server 2 does nothing.", "idea": "Total capacity is not enough. It has to be reachable.", "set": { "rps": 72, "split": 1 }, "panel": "lines" }, { "from": "client", "to": "lb", "msg": "One line", "kind": "solution", "t": "One shared line for everyone", "say": "Now everyone stands in **one** line and the next free worker, anywhere, takes the next booking. Same servers, same traffic, less waiting. Airports queue this way for the same reason.", "idea": "One big pool beats several small ones of the same total size.", "set": { "split": 0 }, "panel": "lines" }, { "from": "client", "to": "lb", "msg": "Equal work", "kind": "insight", "t": "Mixed work makes longer lines", "say": "Suppose every booking took exactly 0.2 seconds. The servers would be just as busy, but the line would be shorter. Part of every line comes from a few long jobs that hold the others up.", "idea": "Split long jobs up, or give them their own workers.", "set": { "even": 1 }, "panel": "even" }, { "from": "client", "to": "lb", "msg": "The peak", "kind": "solution", "t": "Turn it into a number", "say": "The first summer weekend will bring 150 a second. The plan takes three lines: how many workers are busy, how many keep them at 70%, and how many servers that is. Then one more, for the day one breaks.", "idea": "Plan for the peak, not the average, and stay below the knee.", "set": { "even": 0, "rps": 150, "n": 7 }, "panel": "plan" }, { "from": "client", "to": "lb", "msg": "What it costs", "kind": "trade-off", "t": "Pay a little or wait a lot", "say": "Could **four** servers do it? They can, but only just: 94% busy, and the line is back. A fifth costs $90 a month and the wait almost disappears. A sixth buys nothing you can feel.", "idea": "Before the knee, a server buys a lot. After it, almost nothing.", "set": { "n": 4 }, "panel": "price" }, { "from": "client", "to": "lb", "msg": "The whole plan", "kind": "complete design", "t": "The plan meets the weekend", "say": "The weekend came and a server broke. Six of seven carry it, still below the knee, and nobody at the harbour noticed. Every number here came from two others: the rate and the time.", "idea": "Rate × time gives the workers. The knee gives the margin. One spare gives the sleep.", "set": { "n": 7, "down": 1 }, "panel": "sum" }] }], "play": { "intro": "Requests queue for the workers, which query the database. Push the traffic past the knee and add workers.", "rps": 100, "flow": [{ "name": "Requests", "share": 1, "path": ["client", "lb", "w", "db"] }], "node": [{ "id": "lb", "cap": 5e4 }, { "id": "w", "cap": 160, "n": 1, "max": 40, "ms": 50, "cost": 70 }, { "id": "db", "cap": 4e3, "max": 6 }], "goal": [{ "text": "Push traffic until the **8 workers** pass 100%.", "overload": "w", "hold": 2, "win": "Past capacity, only the waiting grows." }, { "text": "Serve **2,000** requests a second with p95 under **200 ms** and under **1%** errors.", "rps": 2e3, "p95": 200, "err": 1, "win": "Enough worker groups to keep utilisation below the knee." }, { "text": "At **1,000** a second, **kill a server** and keep errors under **1%**.", "rps": 1e3, "killed": true, "err": 1 }] } } });

// src/js/14-capacity.js
{
  let run = function(c, n, seed, keep = true) {
    let S;
    return kPlay({
      n,
      rate: c.rps,
      seed,
      keep,
      setup(s) {
        const up = c.n - c.down;
        S = c.split && up > 1 ? Array.from({ length: up }, (_, i) => s.st("s" + i, DESK)) : [s.st("all", W(c), { idle: Array.from({ length: W(c) }, (_, i) => i % up * DESK + Math.floor(i / up)) })];
      },
      *make(r, s) {
        const lb = c.n > 1, x = S[Math.floor(s.R() * S.length)], ms = c.even ? c.S : s.exp(c.S), from = lb ? "lb" : "u";
        yield ["go", "u", lb ? "lb" : "s0", RTT / 2];
        if (!W(c)) {
          r.bad = 1;
          yield ["back", "u", lb ? "lb" : "s0", RTT / 2, "fail"];
          return;
        }
        yield ["in", x, ms, from];
        if (lb) {
          yield ["back", "lb", x.id === "all" ? "s" + Math.floor(r.w / DESK) : x.id, 2.4];
          yield ["back", "u", "lb", RTT / 2 - 2.4];
        } else yield ["back", "u", "s0", RTT / 2];
      }
    });
  }, dots = function(c, sc, q, t, put, wait, work) {
    if (c.off) return { now: 0, queue: 0, rows: 0 };
    const up = Math.max(1, c.n - c.down), n = {};
    const seen = kDots(c, sc, q, t, (a, b, f, cls, w) => b === "all" ? put(a, "s" + Math.floor(w / DESK), f, cls) : put(a, b, f, cls), (id, from, k) => id === "all" ? wait(c.n > 1 ? "lb" : "s0", "u", k) : wait(id, from, k), () => {
    });
    for (let i = q.lo || 0; i < q.length && q[i].t0 <= t; i++) for (const l of q[i].leg) if (l[0] === 2 && t >= l[3] && t < l[4]) {
      const id = l[1] === "all" ? "s" + Math.floor(l[6] / DESK) : l[1];
      n[id] = (n[id] || 0) + 1;
    }
    for (let i = 0; i < up; i++) work("s" + i, n["s" + i] || 0);
    return seen;
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", tight ? "Buyers" : "Travellers booking", 0, 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c), L = kLoad(M.busy), lb = c.n > 1;
    if (lb) {
      N.push(kPart("lb", "lb", c.split ? "Splitter" : tight ? "One line" : "One shared line", 2.9, 0));
      E.push(["u", "lb"]);
    }
    kSpots(c.n).forEach(([dx, y], i) => {
      const dead = i >= c.n - c.down;
      N.push(kPart("s" + i, "app", c.n === 1 ? "Booking server" : "Server " + (i + 1), (lb ? 5.9 : 3.6) + dx, y, dead ? { n: 1, down: 1, state: "dead", tag: "Down" } : Object.assign({ pips: DESK }, L, c.n > 3 && M.busy < 1 ? { tag: "" } : {})));
      E.push([lb ? "lb" : "u", "s" + i]);
    });
    return { nodes: N, edges: E };
  };
  const RTT = 40, DESK = 8, COST = 90;
  const base = { rps: 10, S: 200, n: 1, down: 0, split: 0, even: 0 };
  const W = (c) => Math.max(0, c.n - c.down) * DESK, capOf = (c) => W(c) * 1e3 / c.S;
  const solve = kKeep((c) => {
    const cap = capOf(c), busy = cap ? c.rps / cap : Infinity, o = { cap, busy, inUse: c.rps * c.S / 1e3, seats: W(c), cost: c.n * COST };
    if (busy >= 1) return Object.assign(o, { stuck: true, out: cap, bad: cap ? 0 : 1 });
    const M = kStats(run(c, 24e3, 7, false), c.rps);
    return Object.assign(M, o, { inside: c.rps * (M.avg - RTT) / 1e3 });
  });
  const curve = kKeep((c) => [0.2, 0.4, 0.5, 0.6, 0.7, 0.8, 0.85, 0.9, 0.94, 0.97].map((u) => [u * 100, solve(Object.assign({}, c, { rps: u * capOf(c) })).wait]));
  const PANELS = {
    little: (c, M) => ["Little's law", `<p class="st-sum"><b>${kN(c.rps)}</b> a second × <b>${(c.S / 1e3).toFixed(1)} s</b> each</p>` + kRow("Workers busy, on average", M.inUse % 1 ? M.inUse.toFixed(1) : M.inUse, "good") + kRow("Workers there are", M.seats) + `<div class="st-row"><span>Bookings on the board now</span><b data-live="now">–</b></div>`],
    grow: (c, M) => ["If it stays like this", kGrow(c.rps, M.cap)],
    knee: (c, M) => ["Average wait against how busy", kCurve(curve(Object.assign({}, c, { rps: 0 })), [Math.min(97, M.busy * 100), M.stuck ? 1e9 : M.wait], "20% busy", "97% busy", M.busy >= 0.85) + kRow(kPct(M.busy) + " busy", M.stuck ? "no limit" : kMs(M.wait) + " in line", M.busy >= 0.85 ? "bad" : "")],
    tail: (c, M) => ["What it does to people", kRow("Half are done in", kMs(M.p50)) + kRow("1 in 20 waits over", kMs(M.p95), "warm") + kRow("1 in 100 waits over", kMs(M.p99), "bad")],
    lines: (c) => ["Average wait, same servers", kBars([[0, "One line"], [1, "Own lines"]].map(([k, t]) => {
      const M = solve(Object.assign({}, c, { split: k }));
      return [t, M.wait, kMs(M.wait), "", k === c.split];
    }))],
    even: (c) => ["Average wait, same traffic", kBars([[0, "Mixed work"], [1, "Equal work"]].map(([k, t]) => {
      const M = solve(Object.assign({}, c, { even: k }));
      return [t, M.stuck ? Infinity : M.wait, M.stuck ? "no limit" : kMs(M.wait), "", k === c.even];
    }))],
    plan: (c, M) => {
      const need = Math.ceil(c.rps * c.S / 1e3 / DESK / 0.7);
      return ["The plan, in three lines", kRow("Busy workers", `${kN(c.rps)} × ${c.S / 1e3} = ${kN(M.inUse)}`) + kRow("Kept to 70% busy", kN(M.inUse / 0.7) + " workers") + kRow(`Servers of ${DESK}`, need) + kRow("Plus one to lose", need + 1, "good")];
    },
    price: (c) => ["Servers against the wait", kBars([-1, 0, 1, 2].map((d) => {
      const n = Math.max(1, c.n + d), M = solve(Object.assign({}, c, { n, down: 0 }));
      return [`${n} · $${n * COST}`, M.stuck ? Infinity : M.wait, M.stuck ? "no limit" : kMs(M.wait), M.stuck ? "bad" : "", d === 0];
    }))],
    sum: (c, M) => ["The whole plan", kRow("Bookings", kN(c.rps) + "/s", "good") + kRow("Busy at the peak", kPct(M.busy)) + kRow("With one down", kPct(c.rps / ((c.n - 1) * DESK * 1e3 / c.S))) + kRow("Price", "$" + kN(c.n * COST) + " a month")]
  };
  SD_LIVE.capacity = {
    base,
    solve,
    run,
    scene,
    dots,
    panels: PANELS,
    slow: 10,
    warm: () => 2500,
    cards: (c, M) => [
      { k: "use", t: "Workers busy", v: Math.min(M.inUse, M.seats), fmt: (v) => `${v < 10 && v % 1 > 0.05 ? v.toFixed(1) : Math.round(v)} of ${M.seats}`, tone: M.busy >= 0.9 ? "bad" : M.busy >= 0.75 ? "warm" : "good" },
      { k: "wait", t: "Average wait in line", v: M.stuck ? NaN : M.wait, fmt: (v) => isFinite(v) ? kMs(v) : "no limit", tone: M.stuck || M.wait > c.S ? "bad" : "" },
      { k: "p99", t: M.stuck ? "A new booking waits" : "Slowest 1% over", v: M.stuck ? NaN : M.p99, fmt: (v) => isFinite(v) ? kMs(v) : "…", tone: M.stuck ? "bad" : "" },
      kBusyCard(M.busy, "Utilisation")
    ],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Bookings", (v) => kN(v) + "/s"], ["S", "Time for each", kMs], [(c) => c.n - c.down, "Servers working"], ["split", "Lines", (v) => v ? "one per server" : "one shared"], ["even", "Time varies", (v) => v ? "no" : "yes"]], [["Workers busy", (M) => Math.min(M.inUse, M.seats), (v) => v.toFixed(v < 10 ? 1 : 0)], kBusyOut, ["Average wait", (M) => M.stuck ? Infinity : M.wait, (v) => v === Infinity ? "no limit" : kMs(v), true]]),
    operate: {
      start: { rps: 20, S: 200, n: 1 },
      rps: [5, 400],
      rate: "Bookings",
      counts: [{ k: "n", t: "Servers of 8 workers", most: 8, down: "down" }],
      segs: [{ k: "S", t: "Time for each booking", o: [[100, "100 ms"], [200, "200 ms"], [500, "500 ms"]] }, { k: "split", t: "Lines", when: (S) => S.n > 1, o: [[0, "One shared"], [1, "One per server"]] }, { k: "even", t: "Every booking takes", o: [[0, "Its own time"], [1, "The same time"]] }],
      panels: [["little", "Little's law"], ["knee", "The knee"], ["price", "Price"]],
      why(c, M) {
        if (!M.seats) return "No server is working, so every booking fails. Bring one back.";
        if (M.stuck) return `**${kN(c.rps)}** bookings × ${c.S / 1e3} s need **${kN(M.inUse)}** workers and there are ${M.seats}. The missing ones become a line that never ends.`;
        if (M.busy >= 0.85) return `On average ${M.inUse.toFixed(0)} of ${M.seats} workers are busy, which sounds fine. But a free one is rare, so every small burst becomes a line: **${kMs(M.wait)}** on average and ${kMs(M.p99)} for the unlucky.`;
        if (c.split && c.n > 1) return `Each server has its own line. A booking can wait at one server while another has free workers. The average wait is **${kMs(M.wait)}**; with one shared line it would be ${kMs(solve(Object.assign({}, c, { split: 0 })).wait)}.`;
        return `${kN(c.rps)} a second × ${c.S / 1e3} s keeps **${M.inUse.toFixed(1)}** workers busy out of ${M.seats}. With ${kPct(1 - M.busy)} free, a new booking almost always finds one, so the average wait is only ${kMs(M.wait)}.`;
      },
      goals: [
        { text: "Keep **exactly 16 workers** busy on average, on as many servers as you need, without a line that grows.", test: (c, M) => Math.abs(M.inUse - 16) < 0.7 && !M.stuck, win: "Rate × time. Halving the time frees as many workers as halving the traffic." },
        { text: "Push one or more servers to between **90% and 99%** busy and watch the wait.", test: (c, M) => M.busy >= 0.9 && M.busy < 0.995 && !M.stuck, win: "The last few percent cost more waiting than all the percent before them." },
        { text: "Serve **100** a second at 200 ms with an average wait under **10 ms**, and survive **one server down**.", test: (c, M) => c.rps >= 100 && c.S === 200 && c.down > 0 && !M.stuck && M.wait < 10, win: "That is a capacity plan: the peak, room below the knee, and one to lose." }
      ]
    }
  };
}
