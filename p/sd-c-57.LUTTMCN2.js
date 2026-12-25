import "./c.ZXCOIMIP.js";
import {
  SD_LIVE,
  kBars,
  kBusyCard,
  kBusyOut,
  kCards,
  kDiff,
  kDots,
  kFail,
  kFailCard,
  kFleet,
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
} from "./c.WQ2WXTDF.js";
import {
  SD_CONCEPTS
} from "./c.FO75J3R7.js";
import "./c.GN3GMLVU.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.heavy.57.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "scaling": { "learn": { "idea": ["Every server has limits: CPU, memory, network and disk. When traffic approaches them, requests start to queue and the site slows down, then fails.", "**Vertical scaling** (scaling up) means moving to a bigger machine. It needs no code changes, which makes it the right first move for small systems. But price climbs faster than power, there is a largest machine, and a single server is a **single point of failure**.", "**Horizontal scaling** (scaling out) means running many ordinary machines behind a load balancer. There is no ceiling and a crash only removes a slice of capacity. The price is that servers must be **stateless** and something must spread the work. App servers scale out easily; databases are harder, which is why later concepts cover replication and sharding."], "flow_title": "How a system usually grows", "flow": [{ "t": "One server", "d": "everything on one machine" }, { "t": "Scale up", "d": "a bigger machine buys time" }, { "t": "Split the tiers", "d": "database on its own machine" }, { "t": "Scale out", "d": "stateless app servers + load balancer" }, { "t": "Scale the data", "d": "cache, replicas, then shards" }], "key": [{ "term": "Vertical scaling", "means": "A bigger machine: more CPU, memory or disk for one server." }, { "term": "Horizontal scaling", "means": "More machines sharing the work behind a load balancer." }, { "term": "Stateless", "means": "A server that keeps no user data between requests, so any copy can serve anyone." }, { "term": "Single point of failure", "means": "One part whose failure takes the whole system down." }, { "term": "Autoscaling", "means": "Adding and removing servers automatically based on load, such as CPU above 70%." }, { "term": "Headroom", "means": "Spare capacity kept for peaks and failures, often 30 to 50%." }], "numbers": ["Doubling a cloud machine's size roughly **doubles** its price; the biggest ones cost **tens of times** more than small ones.", "Keep servers under about **70%** CPU at peak; above that, waiting time grows sharply.", "A new cloud server or container starts in about **30 seconds to a few minutes**, so autoscaling reacts in minutes, not seconds."], "how_intro": "The three chapters on the left, explained, plus what makes scaling out possible.", "how": [{ "title": "Every server has a ceiling", "text": ["Work per second grows with traffic. Once CPU or another resource is full, extra requests wait in a queue, and queues grow very fast near 100%. That is why latency explodes suddenly instead of slowly."], "sim": "live" }, { "title": "Scaling up is the easy first step", "text": ["Moving to a bigger machine needs no code changes and is perfectly sensible early on. Know its limits: higher price per unit, a largest size, a restart to resize, and still one machine that can fail."], "sim": "live" }, { "title": "Scaling out has no ceiling", "text": ["Several identical servers behind a load balancer share the work. Add one when traffic grows; lose one and the rest carry on. Autoscaling does this automatically."], "sim": "live" }, { "title": "Make the servers stateless", "text": ["Move sessions to Redis, uploads to object storage and everything durable to the database. Then a server is just code plus CPU, and copies are interchangeable.", "The shared stores now take the load, which is the next thing to scale."] }], "choose": [{ "q": "A new startup's app runs on one small server and is getting slow. Traffic doubles every few months. What first?", "option": [{ "name": "Rebuild as 20 microservices across many machines", "grade": "Weak", "text": "Far too much work and complexity for a small team. It solves problems the startup does not have yet." }, { "name": "Move to a bigger machine now, and make the app stateless so it can scale out next", "grade": "Strong", "text": "Scaling up buys time cheaply today. Making the app stateless (sessions in Redis, files in object storage) means scaling out later is just adding servers.", "sim": "live" }, { "name": "Keep the small server and hope", "grade": "Weak", "text": "With traffic doubling, it will fall over at the next peak." }] }, { "q": "Your app tier runs on 10 servers. The site is still slow at peak, and the database CPU is at 95%. What do you do?", "option": [{ "name": "Add 10 more app servers", "grade": "Weak", "text": "More app servers send the database even more queries. The bottleneck is the database." }, { "name": "Take load off the database: cache hot reads, add read replicas, or a bigger database machine", "grade": "Strong", "text": "Find the box that is full and fix that one. Caching and replicas cut reads; scaling the database up is a fine short-term move too." }, { "name": "Lower the autoscaler's threshold", "grade": "Weak", "text": "That just adds app servers sooner, which still does not help the database." }] }], "tradeoffs": [{ "choice": "Growing the app tier", "pick": "many small stateless servers", "over": "one very large server", "why": "No ceiling, cheaper per unit of work, and survives crashes. The cost is a load balancer and moving state to shared stores." }, { "choice": "Growing the database early on", "pick": "scale up first", "over": "sharding from day one", "why": "One big database is simple and consistent and goes a long way. Sharding adds lots of complexity; do it only when the numbers say so." }], "related": ["url-shortener", "news-feed", "inventory-hold"], "interview": { "intro": "Every design grows. Interviewers want to hear which part becomes the bottleneck first and how you would scale it, with numbers.", "when": ["After the first design: `how would this handle 10 times the traffic?`", "Whenever you draw app servers: say they are stateless and horizontally scaled.", "When the database is the bottleneck: caching, replicas, then sharding, in that order."], "say": [{ "weak": "We can just add more servers.", "strong": "The API servers are stateless, so they scale out behind the load balancer with autoscaling at 70% CPU; at 60,000 requests a second that is about 30 servers. The database becomes the limit first, so reads go through Redis and replicas." }, { "weak": "We use a big database.", "strong": "Writes are about 1,000 a second, which one large Postgres primary handles; I would scale it up first and only shard by user ID once we approach 10,000 writes a second." }], "traps": ["Adding app servers when the database is the bottleneck.", "Scaling out servers that keep sessions in memory.", "Jumping to sharding or microservices before the numbers need them."] }, "check": [{ "q": "What is vertical scaling?", "options": ["Adding more servers", "Moving to a bigger machine", "Splitting the database"], "answer": 1, "why": "Up means bigger; out means more." }, { "q": "Why must servers be stateless to scale out?", "options": ["So any server can handle any request", "Stateless servers use less memory", "Load balancers require it by law"], "answer": 0, "why": "If a user's data lives on one server, requests that land elsewhere break." }, { "q": "Which is a weakness of relying only on vertical scaling?", "options": ["It needs code changes", "There is a largest machine, and it is a single point of failure", "It cannot use more memory"], "answer": 1, "why": "One machine has a ceiling and takes everything down when it fails." }, { "q": "App servers are at 30% CPU and the database is at 95%. What is the bottleneck?", "options": ["The app servers", "The database", "The load balancer"], "answer": 1, "why": "Scale the box that is full." }, { "q": "What does an autoscaler do?", "options": ["Makes servers faster", "Adds and removes servers based on load", "Moves data between databases"], "answer": 1, "why": "It watches a metric like CPU and changes the number of servers." }] }, "sim": [{ "id": "live", "title": "Scaling, live", "live": "scaling", "intro": "Quillbox runs live quizzes for schools. It starts on one small server. Follow it through exam week, when every classroom logs in at once. Everything on the board is a running model.", "outro": "You bought bigger machines until there was none bigger, then added more machines, and learned that they can share work only when they keep nothing to themselves. Now operate it yourself.", "step": [{ "from": "client", "to": "app", "msg": "One small server", "kind": "how it works", "t": "One small server is plenty", "say": "Classrooms send answers to one small server. It has four workers and most of them are idle, so every answer is quick. This is the cheapest design that works.", "idea": "Start small. The first server is rarely the wrong one.", "set": { "rps": 80 } }, { "from": "client", "to": "app", "msg": "Exam week", "kind": "problem", "t": "Exam week arrives", "say": "Now 300 requests a second arrive and the server can finish 200. The line grows every second. Something has to get bigger.", "idea": "When work arrives faster than it leaves, no tuning of the line helps.", "set": { "rps": 300 }, "panel": "grow" }, { "from": "client", "to": "app", "msg": "Scale up", "kind": "solution", "t": "Buy a bigger machine", "say": "The same program moves to a **medium** machine with twice the workers. Nothing else changes: no new parts, no new code. This is **scaling up**.", "idea": "Scaling up is the easiest fix there is, so use it first.", "set": { "size": 2 }, "panel": "sizes" }, { "from": "client", "to": "app", "msg": "The biggest one", "kind": "trade-off", "t": "Keep going up, and the price runs ahead", "say": "More schools join: 1,300 requests a second. Only the **biggest** machine sold can carry that. It does eight times the work of the small one and costs ten times as much.", "idea": "Past the middle sizes, each step up costs more than it gives.", "set": { "rps": 1300, "size": 8 }, "panel": "sizes" }, { "from": "client", "to": "app", "msg": "It breaks", "kind": "problem", "t": "One machine, one failure", "say": "A power supply fails. There is only one machine, so every classroom sees an error at the same moment. Its size does not matter now.", "idea": "One machine is a single point of failure, however big it is.", "set": { "down": 1 }, "panel": "one" }, { "from": "client", "to": "app", "msg": "No bigger one", "kind": "problem", "t": "And one day there is no bigger machine", "say": "It is repaired, but the exams spread to a new country and 2,000 requests a second arrive. The biggest machine sold can do 1,600. There is nothing larger to buy.", "idea": "Scaling up ends at the biggest machine in the shop.", "set": { "down": 0, "rps": 2e3 }, "panel": "grow" }, { "from": "client", "to": "app", "msg": "Scale out", "kind": "solution", "t": "Use many medium ones instead", "say": "A **load balancer** and seven medium servers replace the giant. Together they do more than any single machine can. This is **scaling out**, and the next growth is just one more server.", "idea": "Scaling out has no ceiling: add another when you need it.", "set": { "size": 2, "n": 7 }, "panel": "ways" }, { "from": "client", "to": "app", "msg": "Lost answers", "kind": "problem", "t": "But your answers are on another server", "say": "Each server still keeps quiz answers in its own memory. The next request usually lands on a different server, which has never heard of them. Most requests fail, on servers that are not even busy.", "idea": "Servers that remember things cannot stand in for each other.", "set": { "keep": "mem" }, "panel": "keep" }, { "from": "client", "to": "app", "msg": "Shared answers", "kind": "solution", "t": "Move the memory out", "say": "Answers now live in one **shared store**. Every server can read any quiz, so any server can take any request. Servers that keep nothing are called **stateless**.", "idea": "Make servers stateless first. Then scaling out is only a number.", "set": { "keep": "store" }, "panel": "keep" }, { "from": "client", "to": "app", "msg": "One dies", "kind": "solution", "t": "Lose one, lose nothing", "say": "The same power failure happens again. One of seven servers is gone and the other six carry its share. They are busier, and no classroom sees an error.", "idea": "In a fleet, a failure costs a little speed instead of the whole service.", "set": { "down": 1 }, "panel": "one" }, { "from": "client", "to": "app", "msg": "Night", "kind": "trade-off", "t": "At night, give them back", "say": "Exams are over for today and 200 requests a second remain. Five servers go away and so does their price. A giant machine would cost the same at three in the morning.", "idea": "Out can also go back in. Up is paid for all day.", "set": { "down": 0, "n": 2, "rps": 200 }, "panel": "bill" }, { "from": "client", "to": "app", "msg": "The whole design", "kind": "complete design", "t": "The design for exam week", "say": "Follow one request: one address, any free server, the shared answers, and back. Eight medium servers have room to spare, any one can fail, and growing again means adding a ninth.", "idea": "Scale up while it is easy. Scale out when you need more, or need to survive a failure.", "set": { "n": 8, "rps": 2e3 }, "panel": "sum" }] }], "play": { "intro": "Your shop is growing. Push the traffic up, see which box turns red, and add app servers to scale out. Keep an eye on the database: it is shared by every app server.", "rps": 1500, "flow": [{ "name": "Shop pages", "share": 1, "path": ["client", "lb", "app", "db"] }], "node": [{ "id": "lb", "n": 1, "cap": 6e4 }, { "id": "app", "n": 1, "cap": 2e3 }, { "id": "db", "n": 1, "cap": 12e3 }], "goal": [{ "text": "Push traffic past what **one** app server can handle, and watch it turn red.", "overload": "app", "hold": 2, "win": "One server has a ceiling. Past it, requests queue and fail." }, { "text": "Scale out: serve **6,000** requests a second with p95 under **100 ms**.", "rps": 6e3, "p95": 100, "err": 1, "win": "More identical servers behind the load balancer means more capacity." }, { "text": "At **6,000** a second, **kill a server** and keep errors under **1%**.", "rps": 6e3, "killed": true, "err": 1, "win": "With a spare server (N + 1), losing one does not hurt users." }, { "text": "Serve **20,000** a second with under **1%** errors. Which box is the limit now?", "rps": 2e4, "err": 1, "win": "App servers scale out easily; the shared database is next. That is why replication and sharding come next." }] } } });

// src/js/14-scaling.js
{
  let run = function(c, n, seed, keep = true) {
    const F = fleet(c);
    let store;
    return kPlay({
      n,
      rate: c.rps,
      seed,
      keep,
      setup(s) {
        F.setup(s);
        store = s.st("mem", 64);
      },
      *make(r, s) {
        yield* F.via(r, s, function* (x, from) {
          if (c.keep === "mem" && c.n > 1 && Math.floor(s.R() * F.up) !== r.srv) {
            r.bad = 1;
            yield ["in", x, 1, from];
            return;
          }
          if (c.keep === "store") {
            yield ["go", x.id, "mem", 0.5, "ask"];
            yield ["in", store, 0.1, null];
            yield ["back", x.id, "mem", 0.5];
          }
          yield ["in", x, s.exp(MS), from];
        });
      }
    });
  }, scene = function(c, tight) {
    const F = fleet(c), M = c.off ? {} : solve(c), [N, E, ids, x] = F.parts(tight, kLoad(M.busy), { one: NAME[c.size] + " server" });
    if (c.off) return { nodes: N, edges: E };
    if (c.n === 1) N[N.length - 1].zoom = { 1: 0.8, 2: 0.94, 4: 1.08, 8: 1.24 }[c.size];
    if (c.keep === "store") {
      N.push(kPart("mem", "cache", tight ? "Answers" : "Shared answers", x, 0));
      ids.forEach((id, i) => {
        if (F.many || i < F.up) E.push([id, "mem"]);
      });
    }
    return { nodes: N, edges: E };
  };
  const MS = 20, W = 4, PRICE = { 1: 70, 2: 140, 4: 280, 8: 700 }, NAME = { 1: "Small", 2: "Medium", 4: "Large", 8: "Biggest" };
  const base = { rps: 80, size: 1, n: 1, down: 0, keep: "" };
  const fleet = (c) => kFleet(c, { w: W * c.size, ms: MS, max: 5, user: "Classrooms", tightUser: "Classes" }), cost = (c) => c.n * PRICE[c.size];
  const solve = kKeep((c) => {
    const F = fleet(c), busy = F.cap ? c.rps / F.cap : Infinity, o = { cap: F.cap, busy, cost: cost(c), up: F.up };
    if (!F.up) return Object.assign(o, { p50: NaN, p99: NaN, bad: 1, busy: 0, out: 0 });
    if (busy >= 1) return Object.assign(o, { stuck: true, out: F.cap, bad: 0 });
    return Object.assign(kStats(run(c, 2e4, 7, false), c.rps), o);
  });
  const PANELS = {
    grow: (c, M) => ["If it stays like this", kGrow(c.rps, M.cap)],
    sizes: (c, M) => ["One machine: work and price", [1, 2, 4, 8].map((k) => kRow(`${NAME[k]}`, `${kN(W * k * 1e3 / MS)}/s · $${PRICE[k]}`, c.n === 1 && k === c.size ? "me" : "")).join("") + kRow("Arriving", kN(c.rps) + "/s", M.stuck ? "bad" : "good")],
    one: (c, M) => ["How many can break?", kRow("Servers", c.n) + kRow("Still working", M.up, M.up ? "good" : "bad") + kRow("Requests lost", kPct(M.bad), M.bad ? "bad" : "good") + (M.up ? kRow("Busy", kPct(M.busy)) : "")],
    ways: (c, M) => {
      const k = c.size, need = Math.ceil(c.rps / (W * k * 1e3 / MS) / 0.7);
      return ["Two ways to serve " + kN(c.rps) + "/s", kRow("One machine", c.rps > W * 8 * 1e3 / MS ? "none is big enough" : "$" + kN(PRICE[8]), c.rps > W * 8 * 1e3 / MS ? "bad" : "") + kRow(`${NAME[k]} ones needed`, need) + kRow("Their price", "$" + kN(need * PRICE[k]) + " a month") + kRow("Running now", c.n)];
    },
    keep: (c, M) => ["Where answers are kept", kRow("Servers", c.n) + kRow("That have your answers", c.keep === "store" ? "any of them" : "1", c.keep === "store" ? "good" : "bad") + kRow("Answers not found", kPct(M.bad), M.bad ? "bad" : "good")],
    bill: (c, M) => ["Pay for what you use", kBars([["Now", M.cost, "$" + kN(M.cost), "good", true], ["At the peak", cost({ n: 7, size: 2 }), "$" + kN(cost({ n: 7, size: 2 }))]]) + kRow("Servers busy", kPct(M.busy))],
    sum: (c, M) => ["The whole design", kRow("Serving", kN(c.rps) + "/s", "good") + kRow("Room to spare", kPct(1 - M.busy)) + kRow("99% answered in", kMs(M.p99)) + kRow("Price", "$" + kN(M.cost) + " a month")]
  };
  SD_LIVE.scaling = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    legend: [["fail", "failed"]],
    cards: (c, M) => kCards(M, [kFailCard(M.bad), kBusyCard(M.busy)]),
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Traffic", (v) => kN(v) + "/s"], ["size", "Machine", (v) => NAME[v]], [(c) => c.n - c.down, "Servers working"], ["keep", "Answers kept", (v) => v === "mem" ? "in one server" : v ? "shared" : "not yet"], [cost, "Price a month", (v) => "$" + kN(v)]], [kBusyOut, kP99, kFail]),
    operate: {
      start: { rps: 300, size: 1, n: 1, keep: "mem" },
      rps: [20, 4e3],
      counts: [{ k: "n", t: "Servers", most: 12, down: "down" }],
      segs: [{ k: "size", t: "Machine size", o: [[1, "Small"], [2, "Medium"], [4, "Large"], [8, "Biggest"]] }, { k: "keep", t: "Answers are kept", o: [["mem", "In each server"], ["store", "In a shared store"]] }],
      panels: [["sizes", "Sizes"], ["ways", "Up or out"], ["one", "Breaking"]],
      why(c, M) {
        if (!M.up) return `Every server is down, so everyone sees an error. ${c.n === 1 ? "With one machine, one failure is a full outage." : "Bring one back."}`;
        if (M.stuck) return `${c.n - c.down} × ${NAME[c.size].toLowerCase()} can answer **${kN(M.cap)}** a second and **${kN(c.rps)}** arrive. ${c.size < 8 ? "A bigger machine or more machines would help." : "There is no bigger machine to buy. Only more machines can help."}`;
        if (M.bad > 1e-3) return `Each server keeps answers in its own memory, so **${kPct(M.bad)}** of requests land on a server that does not have them. Servers cannot share work until they share what they remember.`;
        return `The servers are ${kPct(M.busy)} busy and the slowest 1% take **${kMs(M.p99)}**. This costs **$${kN(M.cost)}** a month${c.n === 1 ? ", and one failure stops everything" : `, and ${(c.n - c.down - 1) * W * c.size * 1e3 / MS > c.rps ? "one more can break without a line" : "losing one more would overload the rest"}`}.`;
      },
      goals: [
        { text: "Serve **300** a second or more under **80%** busy with **one** server.", test: (c, M) => c.n === 1 && !M.stuck && M.up && M.busy < 0.8 && c.rps >= 300, win: "Scaling up needs no change to the code. That is why it comes first." },
        { text: "Serve **2,000** a second or more. No single machine can.", test: (c, M) => c.rps >= 2e3 && !M.stuck && M.bad < 1e-3, win: "More machines have no ceiling, once they keep nothing to themselves." },
        { text: "Keep 2,000 a second, **kill a server** and lose nothing.", test: (c, M) => c.rps >= 2e3 && c.down > 0 && !M.stuck && M.bad < 1e-3, win: "One of many broke. Nobody noticed." },
        { text: "It is night: at **200** a second or less, bring the price under **$150** a month and stay under 70% busy.", test: (c, M) => c.rps <= 200 && c.rps >= 100 && M.cost < 150 && !M.stuck && M.busy < 0.7 && M.bad < 1e-3 && c.down === 0, win: "What was added can be taken away. A machine bought for the peak is paid for all day." }
      ]
    }
  };
}
