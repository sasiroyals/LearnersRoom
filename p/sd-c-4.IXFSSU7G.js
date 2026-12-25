import "./c.ZXCOIMIP.js";
import {
  SD_LIVE,
  kBars,
  kDiff,
  kDots,
  kKeep,
  kLoad,
  kMs,
  kN,
  kPart,
  kPct,
  kPlay,
  kRow
} from "./c.SGZOBP2X.js";
import {
  SD_CONCEPTS
} from "./c.FO75J3R7.js";
import "./c.7WWQHWH3.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.heavy.4.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "backpressure": { "learn": { "idea": ["Every component has a throughput limit. When arrivals exceed it, the difference has to go somewhere: a queue, a rejection, or a slower producer. The default, an unbounded queue, is the worst choice under sustained overload: waits grow without limit, clients time out and retry, and the server spends its capacity on answers nobody receives. Throughput stays high while **goodput**, useful work, collapses.", "**Load shedding** rejects excess work early and cheaply: bounded queues, concurrency limits and 429 or 503 responses with Retry-After. Shed the least important work first (browsing before checkout, background before interactive) and drop requests whose deadline has already passed.", "**Backpressure** carries the limit upstream so the source slows down: consumers pull instead of being pushed, bounded buffers block or reject writers, queue depth drives producers and autoscaling. Combined with client-side retry budgets and jittered backoff, the system degrades gracefully instead of collapsing."], "flow_title": "Handling overload", "flow": [{ "t": "Bound", "d": "short queues, concurrency limits" }, { "t": "Prioritise", "d": "shed the least important first" }, { "t": "Reject early", "d": "429 or 503 with Retry-After, at the edge" }, { "t": "Push back", "d": "pull-based consumers, producers slow down" }], "key": [{ "term": "Backpressure", "means": "A signal from a slow part back to the parts feeding it, telling them to slow down." }, { "term": "Load shedding", "means": "Deliberately rejecting some work when overloaded so the rest is served well." }, { "term": "Goodput", "means": "The rate of useful work: requests answered in time, as opposed to all work done." }, { "term": "Bounded queue", "means": "A queue with a maximum size; when full, new work is rejected or the producer blocks." }, { "term": "429 Too Many Requests", "means": "An HTTP status saying the client should slow down; with Retry-After it says when to try again." }, { "term": "Deadline propagation", "means": "Passing the time a request must finish by along with it, so every part can skip work that is already too late." }], "numbers": ["At 1.5× capacity, an unbounded queue grows by **half a second of waiting every second**.", "A useful queue bound is a fraction of the client timeout: queuing more than the timeout's worth only produces late answers.", "Retry budgets commonly cap retries at about **10%** of requests, so retries cannot double the load."], "how_intro": "The three chapters on the left. Press Watch it to replay one.", "how": [{ "title": "Why unbounded queues fail", "text": ["When arrivals exceed capacity, a queue only converts the excess into waiting. Once waits exceed client timeouts, every answer is wasted, and retries add more load.", "The server stays busy, which hides the problem on CPU graphs: watch goodput and queue time instead."], "sim": "live" }, { "title": "Shed early, by priority", "text": ["Bound the queue and reject the excess immediately with 429 and Retry-After. Decide in advance what to shed first.", "Cheap rejections at the edge protect the expensive work behind them."], "sim": "live" }, { "title": "Backpressure through the chain", "text": ["Consumers that pull work can never be overloaded. The backlog becomes a signal: slow the producer, defer optional work, scale consumers.", "Every link from the database back to the user should have a limit and a way to say so."], "sim": "live" }], "choose": [{ "q": "During a flash sale the API is at 150% of capacity and p99 is 40 seconds. What do you change first?", "option": [{ "name": "Make the request queue bigger", "grade": "Weak", "text": "Waits get even longer; clients time out and retry, adding load.", "sim": "live" }, { "name": "Bound the queue, return 429 with Retry-After, shed browsing before checkout", "grade": "Strong", "text": "Accepted requests stay fast, revenue paths are protected, and clients back off.", "sim": "live" }, { "name": "Raise client timeouts to 60 seconds", "grade": "Weak", "text": "Users still leave, and each waiting request holds resources longer." }] }, { "q": "A producer can write to a queue far faster than consumers can process. What keeps this safe?", "option": [{ "name": "Push messages to consumers as fast as they arrive", "grade": "Weak", "text": "Consumers are overwhelmed and crash, losing in-flight work." }, { "name": "Consumers pull at their own pace; queue depth alerts and drives autoscaling and producer throttling", "grade": "Strong", "text": "Load never exceeds what consumers can take, and the backlog is visible and acted on.", "sim": "live" }] }], "tradeoffs": [{ "choice": "Under overload", "pick": "reject excess early", "over": "queue everything", "why": "Accepted work stays fast; rejected clients can retry later instead of timing out." }, { "choice": "What to shed", "pick": "by business priority", "over": "at random", "why": "Losing some browsing costs little; losing checkouts costs revenue." }], "related": ["ticket-booking", "rate-limiter", "notifications"], "interview": { "when": ["When asked what happens at 10× normal traffic.", "Whenever your design has a queue: say what happens when it fills."], "say": [{ "weak": "We put a queue in front so nothing is dropped.", "strong": "The queue is bounded at about half a second of work; past that the gateway returns 429 with Retry-After, shedding browse traffic before checkout, and queue depth drives autoscaling." }, { "weak": "Autoscaling handles spikes.", "strong": "Autoscaling takes minutes; for the first minutes of a spike we rely on shedding and bounded queues so the instances we have stay useful." }], "traps": ["Unbounded queues and unlimited retries.", "Measuring throughput instead of goodput.", "Shedding at random instead of by priority."] }, "check": [{ "q": "Why can an unbounded queue make overload worse?", "options": ["Queues are slow", "Waits exceed client timeouts, so the server does work nobody receives, and retries add load", "It loses messages"], "answer": 1, "why": "Throughput stays high while useful output collapses." }, { "q": "What does a 429 with Retry-After tell a client?", "options": ["The request failed permanently", "Slow down and try again after the given time", "Use another API"], "answer": 1, "why": "It is a cheap, explicit backpressure signal." }, { "q": "What is goodput?", "options": ["Total requests processed", "Requests answered successfully within their deadline", "Network bandwidth"], "answer": 1, "why": "Work finished too late does not count." }, { "q": "How do pull-based consumers provide backpressure?", "options": ["They pull only what they can process, so they are never pushed more", "They pull faster than producers write", "They do not"], "answer": 0, "why": "The consumer sets the pace; the backlog stays visible in the queue." }] }, "sim": [{ "id": "live", "title": "Backpressure and load shedding, live", "live": "backpressure", "intro": "Corner Cart is an online shop on one server. People wait one second for an answer and then leave, as people do. Watch what the server does for those who already left. Everything on the board is a running model.", "outro": "You said no early, chose who hears it first, and let a hungry program take only what was free. Now operate the same server yourself.", "step": [{ "from": "client", "to": "gw", "msg": "A calm evening", "kind": "how it works", "t": "A calm evening", "say": '140 shoppers a second, and the server can do 200. It is 70% busy and nearly every answer is quick. Some requests are for the page itself, others for the little box "you may also like".', "idea": "Up to its limit, a server needs no rules.", "set": { "rps": 140 } }, { "from": "client", "to": "gw", "msg": "A busy evening", "kind": "problem", "t": "Everyone waits, and nobody gets an answer", "say": "Now 260 a second arrive. All of them join the line, and the line grows. After a few seconds everyone in it has waited longer than a second. Useful answers do not drop to 200. They drop to almost **nothing**.", "idea": "A line without a limit turns a little too much into a full outage.", "set": { "rps": 260 }, "panel": "useful" }, { "from": "client", "to": "gw", "msg": "Wasted work", "kind": "insight", "t": "Busy with answers nobody reads", "say": "Follow a red dot back. The server worked on it for the full 20 ms, but the shopper had left. The server is 100% busy, and nearly all of its work goes into the bin.", "idea": "Count useful answers, not work done.", "panel": "waste" }, { "from": "client", "to": "gw", "msg": "They try again", "kind": "problem", "t": "And then they press reload", "say": "People who get nothing try again, up to twice. Each try is a new request in the same line, so the server is now asked for far more than before, by the same number of people.", "idea": "Trouble brings more traffic. That is why it does not go away by itself.", "set": { "again": 2 }, "panel": "waste" }, { "from": "client", "to": "gw", "msg": "A short line", "kind": "solution", "t": "At most twenty may wait", "say": 'Now only twenty may stand in line. Everyone else hears **"busy, try later"** at once, which costs the server almost nothing. Those who are let in are answered in time, and the server is useful again.', "idea": "This is load shedding: say no early to keep the yes fast.", "set": { "q": 20 }, "panel": "useful" }, { "from": "client", "to": "gw", "msg": "Too long a line", "kind": "trade-off", "t": "Why not let 400 wait?", "say": "It sounds kinder. But 400 people at 200 a second is two seconds of waiting, and people leave after one. It is the same outage as before, only with a limit on it.", "idea": "A line may be as long as people are willing to wait, and no longer.", "set": { "q": 400 }, "panel": "line" }, { "from": "client", "to": "gw", "msg": "Too short a line", "kind": "trade-off", "t": "And why not only one?", "say": "On a calmer evening, with 170 a second, a line of one refuses people although the server has room. Requests come in little bunches, and a bunch needs a place to stand for a moment.", "idea": "Too short refuses for nothing. Too long answers for nobody.", "set": { "q": 1, "rps": 170, "again": 0 }, "panel": "line" }, { "from": "client", "to": "gw", "msg": "Who first?", "kind": "solution", "t": "Not everyone matters the same", "say": 'Back to twenty places and the busy evening. The box "you may also like" is nice, but nobody comes for it. So when the line fills up, those requests are refused first, and shoppers who want to pay get through.', "idea": "Choose what to drop while it is calm, not while it burns.", "set": { "q": 20, "rps": 260, "again": 2, "prio": 1 }, "panel": "who" }, { "from": "client", "to": "gw", "msg": "An import", "kind": "problem", "t": "A program that never waits", "say": "At night, 140 shoppers and a program that imports new products. It sends 300 rows a second, as fast as it can, and does not care who else is waiting. Paying shoppers are refused because of it.", "idea": "A sender that does not listen can fill any line.", "set": { "rps": 140, "imp": "push" }, "panel": "who" }, { "from": "client", "to": "gw", "msg": "Slow down", "kind": "solution", "t": "Let the server set the pace", "say": 'The import now sends one row, waits until it is **done**, and sends the next. When the server is busy, "done" comes later, so the import slows down by itself.', "idea": "This is backpressure: the slow side sets the speed of the fast side.", "set": { "imp": "pull" }, "panel": "who" }, { "from": "client", "to": "gw", "msg": "The whole design", "kind": "complete design", "t": "The design that bends", "say": "The busy evening again, with everything at once: people who try again, suggestions, and the import. The line is short, suggestions go first, the import takes what is left, and paying shoppers get their answer.", "idea": "Short lines, an early no, the right order, and senders that listen.", "set": { "rps": 260 }, "panel": "sum" }] }], "play": { "intro": "Requests pass the gateway to the API, which writes to the database and queues background work. Push the traffic past what the API can take.", "rps": 1500, "flow": [{ "name": "Orders", "share": 0.6, "path": ["client", "gw", "api", "db"] }, { "name": "Background jobs", "share": 0.4, "path": ["client", "gw", "api", "queue", "worker", "db"] }], "node": [{ "id": "api", "cap": 1e3, "n": 2 }, { "id": "worker", "cap": 800 }], "goal": [{ "text": "Push traffic until the **Order API** goes past 100%.", "overload": "api", "hold": 2, "win": "Past capacity, something must give: queueing, rejecting or slowing producers." }, { "text": "Serve **10,000** requests a second with p95 under **150 ms** and under **1%** errors.", "rps": 1e4, "p95": 150, "err": 1 }] } } });

// src/js/14-backpressure.js
{
  let run = function(c, n, seed, keep = true) {
    let S, G;
    const work = { late: 0, all: 0, imp: 0, sent: 0 };
    const q = kPlay({
      n,
      rate: c.rps,
      seed,
      keep,
      setup(s) {
        S = s.st("app", W);
        G = work;
        if (c.imp === "push") {
          const more = () => {
            if (!s.on()) return;
            s.side(function* () {
              yield ["go", "imp", "app", 2, "up"];
              if (c.q && S.q.length >= c.q) return;
              yield ["in", S, s.exp(MS), "imp", "up"];
              G.imp++;
            });
            s.at(s.t + s.exp(1e3 / 300), more);
          };
          s.at(0, more);
        }
        if (c.imp === "pull") s.side(function* () {
          while (s.on()) {
            yield ["go", "imp", "app", 2, "up"];
            yield ["in", S, s.exp(MS), "imp", "up"];
            G.imp++;
            yield ["back", "imp", "app", 2];
          }
        });
      },
      *make(r, s) {
        r.low = s.R() < LOW;
        let tries = 0;
        function* once(x) {
          G.sent++;
          const t0 = s.t;
          let quit = false, asked = false;
          tries++;
          const again = (wait) => {
            if (!r.ok && tries <= c.again && s.on()) s.at(s.t + wait, () => s.side(once));
          };
          s.at(t0 + WAIT, () => {
            if (!r.ok && !asked) {
              quit = true;
              again(0);
            }
          });
          yield ["go", "u", "app", RTT / 2, r.low ? "ask" : "req"];
          const room = c.q ? c.prio && r.low ? Math.floor(c.q / 4) : c.q : Infinity;
          if (S.busy >= W && S.q.length >= room) {
            asked = true;
            x.no = 1;
            yield ["back", "u", "app", RTT / 2, "fail"];
            again(200 + s.R() * 200);
            return;
          }
          yield ["in", S, s.exp(MS), "u", r.low ? "ask" : "req"];
          G.all++;
          if (s.t + RTT / 2 - t0 > WAIT) G.late++;
          yield ["back", "u", "app", RTT / 2, quit ? "fail" : "res"];
          if (!quit && !r.ok) {
            r.ok = 1;
            r.took = s.t - r.t0;
          }
        }
        yield* once(r);
        if (!r.ok) r.bad = 1;
      }
    });
    q.work = work;
    return q;
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", "Shoppers", 0, c.imp ? -1.5 : 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c), x = 4.8, drowned = M.dead || M.late > 0.3;
    if (c.imp) {
      N.push(kPart("imp", "worker", tight ? "Import" : "Nightly import", 0, 1.7, { tag: kN(M.imp) + "/s" }));
      E.push(["imp", "app"]);
    }
    N.push(kPart("app", "app", "Shop server", x, 0, { pips: 1, tag: drowned ? "Too late" : c.q ? `${c.q} may wait` : kLoad(Math.min(1, M.busy)).tag, state: drowned ? "over" : M.busy >= 1 ? "hot" : kLoad(M.busy).state }));
    E.unshift(["u", "app"]);
    return { nodes: N, edges: E };
  };
  const RTT = 40, W = 4, MS = 20, CAP = W * 1e3 / MS, WAIT = 1e3, LOW = 0.4;
  const base = { rps: 140, q: 0, again: 0, prio: 0, imp: "" };
  const measure = kKeep((c) => {
    const N = Math.round(Math.min(3e4, c.rps * (c.q ? 120 : 45))), q = run(c, N, 7, false), T = q[q.length - 1].t0, a = q.filter((r) => !r.bg), b = a.slice(Math.floor(a.length * 0.3)), ok = b.filter((r) => r.ok), rate = b.length / (b[b.length - 1].t0 - b[0].t0) * 1e3, share = (f) => {
      const z = b.filter(f);
      return z.length ? z.filter((r) => !r.ok).length / z.length : 0;
    };
    const took = Float64Array.from(ok, (r) => r.took).sort(), at = (p) => took.length ? took[Math.floor(p * took.length)] : NaN;
    const sec = new Array(20).fill(0);
    a.forEach((r) => {
      const k = Math.floor(r.t0 / 1e3);
      if (k < 20 && r.ok) sec[k]++;
    });
    return { p50: at(0.5), p99: at(0.99), bad: share(() => true), buys: share((r) => !r.low), sugg: share((r) => r.low), good: ok.length / b.length * c.rps, late: q.work.all ? q.work.late / q.work.all : 0, imp: q.work.imp / T * 1e3, sent: q.work.sent / T * 1e3, sec };
  });
  const solve = (c) => {
    const M = measure(c), load = M.sent + (c.imp === "push" ? 300 : M.imp);
    return Object.assign({}, M, { load, busy: c.imp === "pull" ? (c.rps + M.imp) / CAP : load / CAP, cap: CAP, dead: M.good < 0.1 * c.rps });
  };
  const PANELS = {
    useful: (c, M) => {
      const top = CAP * 1.1, W2 = 210, H = 84;
      return ["Useful answers, first 20 seconds", `<svg viewBox="0 0 ${W2} ${H + 14}" class="st-plot"><path class="ax" d="M4 4V${H - 4}H${W2 - 4}"/>${M.sec.map((v, i) => {
        const h = Math.min(1, v / top) * (H - 12);
        return `<rect class="${v < c.rps * 0.5 ? "bad" : ""}" x="${(6 + i * 10).toFixed(1)}" y="${(H - 4 - h).toFixed(1)}" width="8" height="${h.toFixed(1)}"/>`;
      }).join("")}<text x="4" y="${H + 11}">0 s</text><text x="${W2 - 4}" y="${H + 11}" text-anchor="end">20 s</text></svg>` + kRow("After that", kN(M.good) + " a second", M.good < c.rps * 0.5 ? "bad" : "good")];
    },
    waste: (c, M) => ["Where the work goes", kRow("Tries arriving", kN(M.sent) + "/s") + kRow("It can finish", CAP + "/s") + kRow("Finished too late", kPct(M.late), M.late > 0.02 ? "bad" : "good") + kRow("Useful answers", kN(M.good) + "/s", M.good < c.rps * 0.5 ? "bad" : "good")],
    line: (c) => ["How long may the line be?", kBars([1, 5, 20, 100, 400].map((q) => {
      const M = measure(Object.assign({}, c, { q }));
      return [q + " may wait", M.good, kN(M.good) + "/s", M.good < c.rps * 0.5 ? "bad" : "", q === c.q];
    })) + kRow("Longest wait", kMs(c.q / CAP * 1e3), c.q / CAP * 1e3 > WAIT * 0.9 ? "bad" : "good")],
    who: (c, M) => ["Who is refused", kRow("Paying shoppers", kPct(M.buys), M.buys > 0.01 ? "bad" : "good") + kRow("“You may also like”", kPct(M.sugg), "") + (c.imp ? kRow("Import gets", kN(M.imp) + "/s") : "")],
    sum: (c, M) => ["The whole design", kRow("Shoppers", kN(c.rps) + "/s") + kRow("Paying ones refused", kPct(M.buys), M.buys > 0.01 ? "bad" : "good") + kRow("99% answered in", kMs(M.p99)) + kRow("Import gets", kN(M.imp) + "/s")]
  };
  SD_LIVE.backpressure = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    legend: [["ask", "a suggestion"], ["up", "from the import"], ["fail", "refused or too late"]],
    warm: (c) => c.q ? 1500 : 100,
    cards: (c, M) => [{ k: "good", t: "Useful answers", v: M.good, fmt: (v) => kN(v) + "/s", tone: M.good < c.rps * 0.5 ? "bad" : M.bad < 0.01 ? "good" : "" }, { k: "bad", t: "Get no answer", v: M.bad, fmt: kPct, tone: M.bad > 1e-3 ? "bad" : "good" }, { k: "p99", t: "Slowest 1% over", v: M.p99, fmt: kMs, tone: M.p99 > 600 ? "bad" : "" }, { k: "load", t: "Asked of the server", v: M.busy, fmt: kPct, tone: M.busy > 1 ? "bad" : M.busy >= 0.7 ? "warm" : "good" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Shoppers", (v) => kN(v) + "/s"], ["q", "May wait in line", (v) => v || "everyone"], ["again", "Tries again", (v) => v ? `up to ${v} times` : "never"], ["prio", "Refused first", (v) => v ? "suggestions" : "anyone"], ["imp", "The import", (v) => ({ push: "sends all it can", pull: "one at a time" })[v] || "not running"]], [["Useful answers", (M) => M.good, (v) => kN(v) + "/s"], ["Get no answer", (M) => M.bad, kPct, true], ["Paying ones refused", (M) => M.buys, kPct, true], ["Slowest 1%", (M) => M.p99, kMs, true]]),
    operate: {
      start: { rps: 140, again: 2 },
      rps: [20, 800],
      rate: "Shoppers",
      counts: [],
      segs: [{ k: "q", t: "How many may wait", o: [[0, "No limit"], [1, "1"], [20, "20"], [100, "100"], [400, "400"]] }, { k: "prio", t: "Refuse first", when: (S) => S.q, o: [[0, "Anyone"], [1, "Suggestions"]] }, { k: "again", t: "Shoppers try again", o: [[0, "Never"], [2, "Twice"]] }, { k: "imp", t: "Nightly import", o: [["", "Off"], ["push", "Sends all it can"], ["pull", "One at a time"]] }],
      panels: [["useful", "Useful"], ["waste", "Wasted"], ["line", "Line"], ["who", "Who"]],
      why(c, M) {
        if (M.dead) return `The server works all the time and **${kPct(M.late)}** of its answers come after people have left. ${c.q ? `A line of ${c.q} takes ${kMs(c.q / CAP * 1e3)} to get through, and people leave after ${kMs(WAIT)}.` : "The line has no limit, so everyone in it waits longer than they are willing to."}${c.again ? " Those who left ask again, which makes the line longer still." : ""}`;
        if (M.busy > 1 && c.q) return `More arrives than ${CAP} a second. The rest is refused at once, which costs almost nothing, so **${kN(M.good)}** a second get a useful answer and the slowest 1% take **${kMs(M.p99)}**.${c.prio ? ` Suggestions go first: **${kPct(M.buys)}** of paying shoppers are refused.` : ""}`;
        if (M.bad > 0.02) return `The server has room on average, but a line of ${c.q} is too short for an ordinary busy moment. **${kPct(M.bad)}** get no answer although a very short wait would do.`;
        return `Asked of the server: **${kPct(M.busy)}** of what it can do. Lines are short, nearly everyone gets an answer, and the slowest 1% take ${kMs(M.p99)}.${c.imp === "pull" ? ` The import takes only what is free: ${kN(M.imp)} a second.` : ""}`;
      },
      goals: [
        { text: "Make the server work hard for **almost nothing**: useful answers under 10%.", test: (c, M) => M.dead, win: "It looks busy and healthy on a graph. No shopper would agree." },
        { text: "At **260** shoppers a second or more, get at least **180** useful answers a second.", test: (c, M) => c.rps >= 260 && M.good >= 180, win: "Saying no to some is what makes the yes worth something." },
        { text: "Refuse **under 1%** of paying shoppers, still at 260 or more.", test: (c, M) => c.rps >= 260 && M.buys < 0.01 && M.good >= 150, win: "Decide before the rush what you can live without." },
        { text: "Run the **import** too, and still refuse under 1% of paying shoppers.", test: (c, M) => c.rps >= 260 && c.imp !== "" && M.buys < 0.01 && M.good >= 150, win: "It takes what is free, and waits when nothing is." }
      ]
    }
  };
}
