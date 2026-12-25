import {
  SD_LIVE,
  kBars,
  kBusyCard,
  kCards,
  kDiff,
  kDots,
  kFail,
  kFailCard,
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
} from "./c.VTTG7CTT.js";
import "./c.A2G6DJ4Z.js";
import {
  SD_CONCEPTS
} from "./c.A6JT3LUN.js";
import "./c.SYNBFMHN.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.heavy.32.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "inside-a-server": { "learn": { "idea": ["A server has four resources. **CPU cores** do the computing; four cores run four threads at a time. **Memory (RAM)** is fast (about 100 ns a read) but limited and lost on restart. **Disk** keeps data but is far slower (about 0.1 ms for a random SSD read). The **network** connects it to everything else and is slower again (0.5 ms inside a data centre, tens of ms across a continent).", "Your program runs as a **process**, which owns memory. Inside it, **threads** run code; the operating system moves threads on and off cores. Two common designs serve many requests at once: a **thread pool** (one thread per request in progress, which simply blocks while waiting) and an **event loop** (one thread per core that never waits; I/O completes in the background and the loop is told when).", "Most web requests spend most of their time **waiting** on a database or another service. That is why a server with four cores can have hundreds of requests in progress, and why the usual limit is threads, memory or a downstream service rather than raw CPU. When work is CPU-heavy (image resizing, encryption, big JSON), cores become the limit and only less work or more cores helps."], "flow_title": "How a request uses the machine", "flow": [{ "t": "Arrive", "d": "a thread or the loop takes it" }, { "t": "Compute", "d": "on a core, briefly" }, { "t": "Wait", "d": "for database, disk or network" }, { "t": "Finish", "d": "compute the reply, free the thread" }], "key": [{ "term": "CPU core", "means": "Runs one thread at a time. More cores means more truly parallel work." }, { "term": "RAM", "means": "Fast working memory, lost on restart. Holds code, thread stacks, caches." }, { "term": "Process", "means": "A running program with its own memory. Crashing one does not crash others." }, { "term": "Thread", "means": "A line of execution inside a process, scheduled onto cores by the operating system. Threads share the process's memory." }, { "term": "Thread pool", "means": "A fixed set of threads reused for requests, so threads are not created for every request." }, { "term": "Event loop", "means": "One thread that handles many requests by never waiting; it reacts when I/O completes." }, { "term": "Blocking call", "means": "A call that makes the thread wait until it finishes, such as a synchronous database query." }, { "term": "CPU-bound and I/O-bound", "means": "CPU-bound work is limited by computing; I/O-bound work is limited by waiting. Web apps are mostly I/O-bound." }], "numbers": ["Memory read about **100 ns**; local SSD random read about **0.1 ms**; network round trip in a data centre about **0.5 ms**.", "A thread typically reserves about **1 MB** for its stack (the JVM's common default), so 10,000 threads need about **10 GB** of address space.", "An event loop handles **thousands** of idle connections per core; it can only *compute* for one at a time.", "Typical cloud web server: **2 to 8** cores and **4 to 32 GB** of memory."], "how_intro": "The three chapters on the left. Press Watch it to replay one.", "how": [{ "title": "Computing versus waiting", "text": ["A request spends a little time on a core and a lot of time waiting on memory, disk and especially the network. The ratio decides the design.", "Measure both: CPU time per request tells you how many cores you need; waiting time tells you how many requests will be in progress at once."], "sim": "live" }, { "title": "Threads: simple, one per request", "text": ["Each request gets a thread from a pool. Code reads top to bottom and simply blocks while waiting, and the operating system runs other threads meanwhile.", "The limit is the pool size and memory: with 200 threads and 100 ms per request, at most 2,000 requests a second, whatever the cores could do."], "sim": "live" }, { "title": "Event loop: many requests, one thread", "text": ["The loop starts I/O and moves on, so waiting costs almost nothing. Run one loop per core (for example several Node.js or Uvicorn processes) to use every core.", "Never block the loop: CPU-heavy work and blocking calls freeze every request on it. Java's virtual threads give the same economy with blocking-style code."], "sim": "live" }], "choose": [{ "q": "An API calls a slow partner service (300 ms) and does 2 ms of work. Traffic is 2,000 requests a second on a 4-core machine. Which setup?", "option": [{ "name": "A thread pool of 10", "grade": "Weak", "text": "10 threads ÷ 0.3 s = about 33 requests a second. Nearly everything queues." }, { "name": "An event loop per core, or a large pool of virtual threads", "grade": "Strong", "text": "Waiting costs almost nothing, so 600 requests in flight are cheap, and the cores (4 ÷ 2 ms = 2,000 a second) become the limit." }, { "name": "8,000 operating-system threads", "grade": "Good", "text": "It can work, but each thread costs memory and scheduling; at this size memory becomes the risk." }] }, { "q": "Each request resizes an image for 50 ms of CPU. The server has 4 cores and an event loop. What happens at 100 requests a second?", "option": [{ "name": "Fine: event loops are fast", "grade": "Weak", "text": "The loop can only compute for one request at a time: 1 core × 20 a second. And it blocks everything else while it does." }, { "name": "Move resizing to a worker pool or a queue of background jobs, sized to the cores", "grade": "Strong", "text": "4 cores ÷ 50 ms = 80 a second at most, so you also need more machines or less work per image (resize once, cache the result)." }, { "name": "Add more threads to the loop", "grade": "Weak", "text": "An event loop is one thread by design; more cores are only used by more processes or workers." }] }], "tradeoffs": [{ "choice": "Concurrency model", "pick": "threads for simple code; event loop or virtual threads for many slow calls", "over": "one fixed answer", "why": "Threads are easy to reason about but cost memory each. Event loops are cheap per request but must never block." }, { "choice": "Sizing a thread pool", "pick": "rate × time per request, plus headroom", "over": "a round number", "why": "Little's law gives the number of requests in progress; a pool smaller than that queues, a much larger one wastes memory." }], "related": ["url-shortener", "chat"], "interview": { "intro": "This comes up when you are asked why a server is slow, how many requests one machine can handle, or why Node.js or Go handles many connections well.", "when": ["When estimating capacity: CPU time per request gives cores; waiting time gives concurrency.", "When a design holds many long connections (WebSockets, long polling): explain why an event loop or lightweight threads suit it.", "When a request does heavy computing: move it off the request path or to dedicated workers."], "say": [{ "weak": "Node.js is faster than Java.", "strong": "For I/O-bound requests an event loop keeps thousands of requests in flight on one thread, so it uses little memory per connection; Java with virtual threads gets the same economy. For CPU-bound work both are limited by cores." }, { "weak": "We'll add threads if it's slow.", "strong": "At 500 requests a second and 200 ms each, about 100 are in progress, so a pool of 100 is the floor; I'd size for peak with headroom, and check memory per thread." }], "traps": ["Assuming CPU is always the limit when requests mostly wait.", "Blocking an event loop with heavy computing or a synchronous call.", "Creating a thread per request with no limit, until memory runs out."] }, "check": [{ "q": "A request does 2 ms of CPU work and waits 98 ms for a database. What usually limits a thread-pool server?", "options": ["The CPU", "The number of threads (and their memory)", "The disk"], "answer": 1, "why": "Each request holds a thread for 100 ms but uses a core for only 2 ms." }, { "q": "Why must you never run a long computation on an event loop?", "options": ["It uses too much memory", "Every other request on that loop stops until it finishes", "It corrupts the database"], "answer": 1, "why": "The loop is one thread; while it computes, it cannot handle any other event." }, { "q": "How many threads can truly run at the same instant on a 4-core machine?", "options": ["4", "As many as you create", "1"], "answer": 0, "why": "One per core. The rest are waiting or queued to run." }, { "q": "Which is fastest to read?", "options": ["SSD", "RAM", "Another server in the same data centre"], "answer": 1, "why": "About 100 ns for memory, about 100 µs for an SSD, about 500 µs for a network round trip." }] }, "sim": [{ "id": "live", "title": "Inside a server, live", "live": "inside-a-server", "intro": "Stopwatch tells travellers when their bus comes. It runs on one small machine with four cores and 512 MB of memory. This time we open the machine and look inside. Everything on the board is a running model.", "outro": "You saw that a server mostly waits, ran out of threads and out of memory, and held thousands of requests on four loops. Now open the machine yourself.", "step": [{ "from": "client", "to": "proc", "msg": "One request", "kind": "how it works", "t": "What a server does all day", "say": "A traveller asks for the next bus. A **thread** picks the request up, a core computes for 1 ms, asks the database, and computes 1 ms more to write the answer. In between it waits 45 ms.", "idea": "Look inside a request: most of it is waiting.", "set": { "rps": 4 }, "panel": "one" }, { "from": "client", "to": "proc", "msg": "Thirty a second", "kind": "problem", "t": "One thread, one request at a time", "say": "Thirty travellers a second. The thread waits for the database, and nobody else is served while it waits. The line grows although the cores have almost nothing to do.", "idea": "A server can be full and idle at the same time.", "set": { "rps": 30 }, "panel": "hands" }, { "from": "client", "to": "proc", "msg": "More threads", "kind": "solution", "t": "Fifty threads", "say": "While one thread waits, a core can work for another. With fifty threads the server takes 600 a second, twenty times more, on the same machine.", "idea": "Threads let a core work while others wait.", "set": { "t": 50, "rps": 600 }, "panel": "hands" }, { "from": "client", "to": "proc", "msg": "How many?", "kind": "insight", "t": "How many threads are enough?", "say": "Multiply: requests a second × seconds each one stays. At 1,500 a second that is about 74 at the same time, and there are only fifty threads. So it is stuck again.", "idea": "Rate × time says how many hands you need.", "set": { "rps": 1500 }, "panel": "hands" }, { "from": "client", "to": "proc", "msg": "Two hundred", "kind": "trade-off", "t": "Threads cost memory", "say": "Two hundred threads are enough, and the server is fine. But each thread keeps about 1 MB for itself, whether it works or waits. Memory is now more than half full.", "idea": "Every thread you add is paid for in memory.", "set": { "t": 200 }, "panel": "mem" }, { "from": "client", "to": "proc", "msg": "A slow database", "kind": "problem", "t": "The database gets slow", "say": "Today the database takes 300 ms instead of 45. Nothing changed in this server, but every request now stays six times as long, and 200 threads are all taken.", "idea": "A slow neighbour fills your threads with waiting.", "set": { "db": 300 }, "panel": "hands" }, { "from": "client", "to": "proc", "msg": "Too many", "kind": "problem", "t": "So add more threads?", "say": "Someone sets it to 500. That needs more memory than the machine has. The system stops the whole program, and every traveller gets an error.", "idea": "Memory does not slow down when it is full. It stops.", "set": { "t": 500 }, "panel": "mem" }, { "from": "client", "to": "proc", "msg": "An event loop", "kind": "solution", "t": "One loop instead of 500 threads", "say": "An **event loop** does not wait. It asks the database, writes down who asked, and turns to the next request. When an answer comes, it continues there. Four loops, one per core, hold 450 requests with little memory.", "idea": "Waiting requests need a note, not a thread.", "set": { "loop": 4 }, "panel": "mem" }, { "from": "client", "to": "proc", "msg": "A report", "kind": "problem", "t": "One long calculation stops them all", "say": "The database is fast again. But some travellers ask for a yearly report: 200 ms of pure computing. While a loop computes it, nobody else on that loop is served. Two in a thousand are enough to make the slowest 1% wait far longer.", "idea": "Never compute for long on an event loop.", "set": { "db": 45, "heavy": 2e-3, "rps": 1200 }, "panel": "cores" }, { "from": "client", "to": "proc", "msg": "Hand it over", "kind": "solution", "t": "Give the report to someone else", "say": "Reports now go to another machine that does nothing else. To the loop, that is one more thing to wait for, and waiting is what it is good at.", "idea": "Loops for waiting, workers for computing.", "set": { "away": 1 }, "panel": "cores" }, { "from": "client", "to": "proc", "msg": "The whole design", "kind": "complete design", "t": "The design inside the machine", "say": "1,500 travellers a second, some of them asking for a report. Four loops hold them all, the cores have work but not too much, and memory is far from full.", "idea": "Know what your server does: compute or wait. Then choose how it holds requests.", "set": { "rps": 1500 }, "panel": "sum" }] }], "play": { "intro": "Requests run in the app process, which waits on the database for most of each request. Raise the traffic and add processes.", "rps": 500, "flow": [{ "name": "Requests with a query", "share": 1, "path": ["client", "proc", "db"] }], "node": [{ "id": "proc", "cap": 1500, "ms": 2 }, { "id": "db", "cap": 6e3, "max": 6 }], "goal": [{ "text": "Push traffic until the **App process** passes 100%.", "overload": "proc", "hold": 2, "win": "One process has a fixed number of threads and cores. Past that, requests queue and time out." }, { "text": "Serve **5,000** requests a second with p95 under **100 ms** and under **1%** errors.", "rps": 5e3, "p95": 100, "err": 1 }, { "text": "At **2,000** a second, **kill a server** and keep errors under **1%**.", "rps": 2e3, "killed": true, "err": 1 }] } } });

// src/js/14-inside-a-server.js
{
  let run = function(c, n, seed, keep = true) {
    let T, K, L, X;
    const dead = full(c);
    return kPlay({
      n,
      rate: c.rps,
      seed,
      keep,
      setup(s) {
        T = s.st("thr", c.t);
        K = s.st("cpu", CORES);
        L = Array.from({ length: c.loop }, () => s.st("cpu", 1));
        X = s.st("far", 8);
      },
      *make(r, s) {
        yield ["go", "u", "thr", RTT / 2];
        if (dead) {
          r.bad = 1;
          yield ["back", "u", "thr", RTT / 2, "fail"];
          return;
        }
        const big = s.R() < c.heavy, core = c.loop ? L[Math.floor(s.R() * c.loop)] : K;
        r.big = big;
        if (!c.loop) yield ["take", T, "u"];
        yield ["in", core, CPU, "thr"];
        yield ["go", "thr", "db", 1, "ask"];
        yield s.exp(c.db);
        yield ["back", "thr", "db", 1];
        if (big && c.away) {
          yield ["go", "thr", "far", 1, "up"];
          yield ["in", X, HEAVY, null];
          yield ["back", "thr", "far", 1];
        }
        yield ["in", core, CPU + (big && !c.away ? HEAVY : 0), "thr", big && !c.away ? "up" : "req"];
        if (!c.loop) s.free(T);
        yield ["back", "u", "thr", RTT / 2];
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", tight ? "Users" : "Travellers", 0, 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c), who = M.stuck && M.at === "thr";
    N.push(kPart("thr", "app", c.loop ? `Event loop${c.loop > 1 ? "s ×" + c.loop : ""}` : c.t === 1 ? "One thread" : `Threads ×${c.t}`, 3.4, 0, { tag: M.dead ? "Out of memory" : who ? "All taken" : c.loop ? `holds ${kN(Math.max(1, M.held))}` : `${M.held < 10 ? M.held.toFixed(1) : kN(Math.min(c.t, M.held))} in use`, state: M.dead ? "dead" : who ? "over" : "ok" }));
    N.push(kPart("cpu", "worker", `${CORES} cores`, 6, -2, Object.assign({ pips: c.loop ? 0 : 1 }, kLoad(M.stuck && M.at === "cpu" ? 1 : M.busy))));
    N.push(kPart("db", "sql", "Database", 6.9, 1.2, { tag: c.db > 100 ? "slow today" : "", state: c.db > 100 ? "warm" : "ok" }));
    E.push(["u", "thr"], ["thr", "cpu"], ["thr", "db"]);
    if (c.away && c.heavy) {
      N.push(kPart("far", "worker", tight ? "Reports" : "Report machine", 4.2, 2.9, {}));
      E.push(["thr", "far"]);
    }
    return { nodes: N, edges: E };
  };
  const RTT = 40, CORES = 4, CPU = 1, MEM = 512, OWN = 160, STACK = 1, CONN = 0.02, HEAVY = 200;
  const base = { rps: 4, t: 1, loop: 0, db: 45, heavy: 0, away: 0 };
  const need = (c) => 2 * CPU + (c.away ? 0 : c.heavy * HEAVY);
  const flight = (c) => c.rps * (c.db + need(c) + 1) / 1e3, mem = (c) => OWN + (c.loop ? c.loop * 40 + flight(c) * CONN : c.t * STACK), full = (c) => mem(c) > MEM;
  const solve = kKeep((c) => {
    const cores = c.loop ? Math.min(c.loop, CORES) : CORES, coreCap = cores * 1e3 / need(c), hold = c.db + 2 + need(c), slotCap = c.loop ? Infinity : c.t * 1e3 / hold, cap = Math.min(coreCap, slotCap);
    const o = { cap, coreCap, slotCap, hold, busy: Math.min(1, Math.min(c.rps, cap) * need(c) / CORES / 1e3), mem: mem(c), held: c.rps * hold / 1e3, coreBusy: c.rps / coreCap };
    if (full(c)) return Object.assign(o, { p50: NaN, p99: NaN, bad: 1, busy: 0, out: 0, dead: true });
    if (c.rps >= cap) return Object.assign(o, { stuck: true, out: cap, bad: 0, at: slotCap < coreCap ? "thr" : "cpu" });
    const q = run(c, 24e3, 7, false), M = kStats(q, c.rps), S = kStats(q.filter((r) => !r.big), c.rps);
    return Object.assign(M, o, { p50: S.p50, p99: S.p99 });
  });
  const PANELS = {
    one: (c, M) => ["One request inside the server", `<svg viewBox="0 0 210 40" class="st-plot"><rect class="bad" x="4" y="8" width="${(202 * CPU / M.hold).toFixed(1)}" height="16"/><rect class="soft" x="${(4 + 202 * CPU / M.hold).toFixed(1)}" y="8" width="${(202 * c.db / M.hold).toFixed(1)}" height="16"/><rect class="bad" x="${(206 - 202 * CPU / M.hold).toFixed(1)}" y="8" width="${(202 * CPU / M.hold).toFixed(1)}" height="16"/><text x="4" y="37">0</text><text x="206" y="37" text-anchor="end">${Math.round(M.hold)} ms</text></svg>` + kRow("A core computes", 2 * CPU + " ms", "good") + kRow("It waits for the database", c.db + " ms", "bad") + kRow("Waiting", kPct(c.db / M.hold))],
    hands: (c, M) => ["How many can it hold?", `<p class="st-sum"><b>${kN(c.rps)}</b> a second × <b>${(M.hold / 1e3).toFixed(3)} s</b> each</p>` + kRow("At the same time", M.held < 10 ? M.held.toFixed(1) : kN(M.held), !c.loop && M.held > c.t ? "bad" : "good") + kRow(c.loop ? "It can hold" : "Threads", c.loop ? "thousands" : c.t, c.loop ? "good" : "") + kRow("Cores busy", kPct(M.busy))],
    mem: (c, M) => ["Memory", kBars([["Program", OWN, OWN + " MB"], [c.loop ? "Loops" : "Threads", M.mem - OWN, Math.round(M.mem - OWN) + " MB", M.dead ? "bad" : "", true]]) + kRow("Together", Math.round(M.mem) + " MB", M.dead ? "bad" : "good") + kRow("The machine has", MEM + " MB")],
    cores: (c, M) => ["What the cores do", kRow("A normal request", 2 * CPU + " ms") + kRow("A report", HEAVY + " ms", c.heavy && !c.away ? "bad" : "") + kRow("Reports", c.heavy * 1e3 + " of 1,000") + kRow("Cores busy", kPct(M.busy)) + kRow("Slowest 1% wait", M.stuck ? "no limit" : kMs(M.p99), M.stuck || M.p99 > 350 ? "bad" : "good")],
    sum: (c, M) => ["The whole design", kRow("Serving", kN(c.rps) + "/s", "good") + kRow("Held at once", kN(M.held)) + kRow("Cores busy", kPct(M.busy)) + kRow("Memory", `${Math.round(M.mem)} of ${MEM} MB`)]
  };
  SD_LIVE["inside-a-server"] = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    legend: [["up", "a report"], ["fail", "failed"]],
    warm: (c) => 900 + 3 * c.db,
    cards: (c, M) => kCards(M, [M.dead ? kFailCard(1) : kBusyCard(M.busy, "Cores busy"), { k: "mem", t: "Memory used", v: Math.min(1, M.mem / MEM), fmt: kPct, tone: M.dead ? "bad" : M.mem > MEM * 0.85 ? "warm" : "" }]),
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Requests", (v) => kN(v) + "/s"], [(c) => c.loop ? `${c.loop} event loop${c.loop > 1 ? "s" : ""}` : c.t === 1 ? "one thread" : c.t + " threads", "Handled by"], ["db", "The database takes", kMs], ["heavy", "Reports", (v) => v * 1e3 + " of 1,000"], ["away", "Reports are made", (v) => v ? "elsewhere" : "here"]], [["Cores busy", (M) => M.busy, kPct], ["Memory", (M) => M.mem, (v) => Math.round(v) + " MB", true], ["Half answered in", (M) => M.stuck ? Infinity : M.p50, (v) => v === Infinity ? "no limit" : kMs(v), true], kP99, kFail]),
    operate: {
      start: { rps: 300, t: 50 },
      rps: [5, 3e3],
      rate: "Requests",
      counts: [],
      segs: [{ k: "loop", t: "Handled by", o: [[0, "Threads"], [1, "1 event loop"], [4, "4 loops"]] }, { k: "t", t: "Threads", when: (S) => !S.loop, o: [[1, "1"], [10, "10"], [50, "50"], [200, "200"], [500, "500"]] }, { k: "db", t: "The database takes", o: [[5, "5 ms"], [45, "45 ms"], [300, "300 ms"]] }, { k: "heavy", t: "Reports, 200 ms of computing", o: [[0, "None"], [2e-3, "2 of 1,000"], [0.01, "10 of 1,000"]] }, { k: "away", t: "Reports are made", when: (S) => S.heavy, o: [[0, "Here"], [1, "On another machine"]] }],
      panels: [["one", "One request"], ["hands", "Held"], ["mem", "Memory"], ["cores", "Cores"]],
      why(c, M) {
        if (M.dead) return `${c.t} threads need ${c.t * STACK} MB for themselves, ${Math.round(M.mem)} MB with the program. The machine has ${MEM}. The system stops the program, and everything in it is gone.`;
        if (M.stuck && M.at === "thr") return `Each request keeps its thread for ${Math.round(M.hold)} ms, and ${c.db} of those are waiting. ${c.t} ${c.t === 1 ? "thread" : "threads"} can serve **${kN(M.slotCap)}** a second, while the cores are only **${kPct(M.busy)}** busy.`;
        if (M.stuck) return `The cores are the limit: each request computes for ${need(c).toFixed(1)} ms on average, and ${c.loop && c.loop < CORES ? c.loop + " loop uses one core" : CORES + " cores"} can do **${kN(M.coreCap)}** a second.`;
        if (c.loop && c.heavy && !c.away) return `While a report is computed, its loop does nothing else, and everyone on that loop waits. Reports are rare, yet the slowest 1% now take **${kMs(M.p99)}**.`;
        return `${kN(Math.max(1, M.held))} requests are inside at the same time, nearly all of them waiting for the database. ${c.loop ? "A loop holds them for almost no memory." : `They hold ${kN(Math.max(1, M.held))} of ${c.t} threads.`} The cores are ${kPct(M.busy)} busy.`;
      },
      goals: [
        { text: "Overload the server while its cores are under **20%** busy.", test: (c, M) => M.stuck && M.busy < 0.2, win: "It ran out of threads, not of power. A processor graph would show nothing." },
        { text: "Serve **1,000** a second with threads.", test: (c, M) => !c.loop && c.rps >= 1e3 && !M.stuck && !M.dead, win: "Threads needed = requests a second × seconds each one stays." },
        { text: "Keep 1,000 a second when the database takes **300 ms**.", test: (c, M) => c.rps >= 1e3 && c.db === 300 && !M.stuck && !M.dead, win: "Waiting is cheap for an event loop and expensive for threads." },
        { text: "Add **reports** and keep the slowest 1% under **300 ms**.", test: (c, M) => c.rps >= 1e3 && c.loop > 0 && c.heavy > 0 && !M.stuck && c.away === 1 && M.p99 < 300, win: "Never compute for long on a loop. Hand it to someone else." }
      ]
    }
  };
}
