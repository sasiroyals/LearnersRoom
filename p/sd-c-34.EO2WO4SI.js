import "./c.357AGG2H.js";
import {
  SD_LIVE,
  kAt,
  kBars,
  kDiff,
  kDots,
  kFail,
  kKeep,
  kMs,
  kN,
  kPart,
  kPct,
  kPlay,
  kRow,
  kStats,
  kWater
} from "./c.ZRJI6443.js";
import {
  SD_CONCEPTS
} from "./c.FO75J3R7.js";
import "./c.MDPNK7B2.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.heavy.34.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "kubernetes": { "learn": { "idea": ["Kubernetes is **declarative**: you submit the desired state (a Deployment with an image, replicas, CPU and memory **requests and limits**, probes) and **controllers** reconcile reality towards it forever. The **scheduler** places **pods** (one or more containers) on **nodes** with enough free resources.", "A **Service** gives pods a stable name and load-balances across the ready ones; an Ingress or Gateway brings outside traffic in. **Readiness probes** gate traffic until a pod can serve; **liveness probes** restart stuck pods. Rolling updates replace pods gradually and can be rolled back.", "It's powerful and complex: networking, security, upgrades and cost all need care. Managed control planes (EKS, GKE, AKS) help. For a few services, simpler platforms (ECS, Cloud Run, a PaaS) are often enough."], "flow_title": "How Kubernetes keeps things running", "flow": [{ "t": "Declare", "d": "Deployment: image, replicas, resources" }, { "t": "Schedule", "d": "pods onto nodes with room" }, { "t": "Serve", "d": "Service routes to ready pods" }, { "t": "Reconcile", "d": "controllers replace what dies" }], "key": [{ "term": "Pod", "means": "The smallest unit Kubernetes runs: one or more containers sharing a network address." }, { "term": "Node", "means": "A machine in the cluster that runs pods." }, { "term": "Deployment", "means": "Desired state for a set of identical pods, including how to roll out new versions." }, { "term": "Service", "means": "A stable name and load balancer for a changing set of pods." }, { "term": "Requests and limits", "means": "CPU and memory a pod is guaranteed (requests) and may not exceed (limits)." }, { "term": "Readiness and liveness probes", "means": "Checks that decide when a pod gets traffic, and when it is restarted." }], "numbers": ["A node is marked NotReady after about **40 seconds** without heartbeats.", "By default, pods on a lost node are rescheduled after a **5-minute** toleration.", "A container in a pod typically starts in **seconds**, plus however long the app takes to be ready."], "how_intro": "The three chapters on the left. Press Watch it to replay one.", "how": [{ "title": "Desired state and controllers", "text": ["Declare what should run; controllers keep making it true."], "sim": "live" }, { "title": "Probes and rolling updates", "text": ["Readiness gates traffic; rollouts replace pods one at a time."], "sim": "live" }, { "title": "Losing a node", "text": ["Spread replicas so one node can't take them all; they are rescheduled after a timeout."], "sim": "live" }], "choose": [{ "q": "A startup has three services and two engineers. Kubernetes?", "option": [{ "name": "Yes, self-managed Kubernetes on VMs", "grade": "Weak", "text": "A lot of operational work for three services.", "sim": "live" }, { "name": "A managed container platform (ECS, Cloud Run) or managed Kubernetes if the team knows it", "grade": "Strong", "text": "The same benefits with far less to run.", "sim": "live" }] }, { "q": "Rolling updates cause a burst of errors each time. What's most likely missing?", "option": [{ "name": "More replicas", "grade": "Weak", "text": "More pods still get traffic before they're ready.", "sim": "live" }, { "name": "A readiness probe, and maxUnavailable 0", "grade": "Strong", "text": "Traffic reaches pods only once they can serve, and capacity never dips.", "sim": "live" }] }], "tradeoffs": [{ "choice": "Platform", "pick": "managed Kubernetes for many services and teams", "over": "hand-placed containers", "why": "Scheduling, self-healing and rollouts, at the cost of complexity." }, { "choice": "Replicas", "pick": "at least 2-3, spread across nodes and zones", "over": "one replica", "why": "One node or zone failing can't take the service down." }], "related": ["inference-router", "job-scheduler", "video-streaming"], "interview": { "when": ["When describing how services run and scale.", "When asked about zero-downtime deploys or self-healing."], "say": [{ "weak": "We'll put it on Kubernetes.", "strong": "Each service is a Deployment with 3+ replicas spread across zones, CPU/memory requests sized from load tests, readiness probes on /ready, rolling updates with maxUnavailable 0, and an HPA on CPU; managed EKS so we don't run the control plane." }], "traps": ["No readiness probe, so rollouts cause errors.", "All replicas on one node or zone.", "No resource requests, so the scheduler packs pods badly."] }, "check": [{ "q": "What does a Kubernetes controller do?", "options": ["Runs once at deploy", "Continually moves actual state towards the declared state", "Builds images"], "answer": 1, "why": "Reconciliation loops are the core idea." }, { "q": "What does a readiness probe control?", "options": ["When a pod is restarted", "When a pod receives traffic", "How many pods run"], "answer": 1, "why": "Liveness restarts; readiness gates traffic." }, { "q": "Why spread replicas across nodes?", "options": ["Faster startup", "So one node failing can't take them all", "Cheaper"], "answer": 1, "why": "Co-located replicas fail together." }, { "q": "What does a Service provide?", "options": ["Storage", "A stable name and load balancing over ready pods", "Secrets"], "answer": 1, "why": "Pods come and go; the Service stays." }] }, "sim": [{ "id": "live", "title": "Kubernetes, live", "live": "kubernetes", "intro": "A machine dies at three in the morning. You sleep on, and in the morning all is well. This is how a small loop does your work at night.", "outro": "Say what you want, ask if they are ready, and leave some room. Now a machine has just died. Help the loop.", "step": [{ "from": "user", "to": "svc", "msg": "Say what you want", "kind": "how it works", "t": "Four copies, please", "say": "You do not start programs yourself any more. You write down “four copies of the shop”, and **Kubernetes** finds machines with room for them. A loop compares what you want with what is running, again and again.", "idea": "You say what. It finds out how.", "panel": "want" }, { "from": "user", "to": "svc", "msg": "A machine dies", "kind": "problem", "t": "The first seconds", "say": "Machine 2 stops without a word. Its copies are gone, but nobody knows yet. One in four requests still goes there and fails.", "idea": "A dead machine does not say goodbye.", "set": { "dead": 1, "when": 0 }, "panel": "want" }, { "from": "user", "to": "svc", "msg": "It is noticed", "kind": "how it works", "t": "Go around it", "say": "Every machine reports every few seconds. After 40 seconds without a word, this one counts as lost. Requests now go only to the copies that are left. They have more to do, but nobody gets an error.", "idea": "Silence is a message, too.", "set": { "when": 1 }, "panel": "time" }, { "from": "user", "to": "svc", "msg": "It heals", "kind": "solution", "t": "Wanted four, running three", "say": "Wanted and running are not the same, so the loop starts a new copy on a machine with room. After about six minutes all is as you wrote it. You did nothing.", "idea": "It does not repair. It compares, and fills the gap.", "set": { "when": 2 }, "panel": "want" }, { "from": "user", "to": "svc", "msg": "Without the loop", "kind": "insight", "t": "Three in the morning", "say": "Before, somebody had to see it, get up, find a free machine and start the program there. The loop does exactly that, only it never sleeps.", "idea": "Do not write down steps. Write down the goal.", "panel": "hand" }, { "from": "user", "to": "svc", "msg": "A bad version", "kind": "problem", "t": "And it replaces all of them", "say": "You roll out a new version. The loop swaps the copies one after the other. The new ones start, but they do not work, and nobody asked them. Soon every copy is broken.", "idea": "Started is not the same as ready.", "set": { "dead": 0, "when": 0, "ver": 1, "probe": 0 }, "panel": "roll" }, { "from": "user", "to": "svc", "msg": "“Are you ready?”", "kind": "solution", "t": "Ask first", "say": "Each new copy is now asked if it is ready. This one never says yes, so it gets no requests, and no further copy is swapped. The old ones just go on. This is a **readiness probe**.", "idea": "Let it prove itself before it counts.", "set": { "probe": 1 }, "panel": "roll" }, { "from": "user", "to": "svc", "msg": "No room", "kind": "problem", "t": "More copies than places", "say": "It is a busy evening, and you want six copies. Then a machine dies again. The loop wants to start new ones, but the other two machines are full. The four that are left cannot do it all.", "idea": "It can fill a gap only where there is room.", "set": { "ver": 0, "rps": 440, "want": 6, "dead": 1, "when": 2 }, "panel": "room" }, { "from": "user", "to": "svc", "msg": "One machine more", "kind": "solution", "t": "Room to heal", "say": "With a fourth machine there is room for the lost copies. Six run again, and buyers notice nothing. On normal days this machine is spare, and that is its job.", "idea": "Always leave room for one to fall.", "set": { "m": 4 }, "panel": "room" }, { "from": "user", "to": "svc", "msg": "Do you need it?", "kind": "trade-off", "t": "Not for two programs", "say": "There is a lot to learn, and the loop needs machines of its own. For two programs a simple service is better. For fifty that change every day, nobody wants to do it by hand.", "idea": "It pays when there is much to look after.", "set": { "dead": 0, "when": 0 }, "panel": "cost" }, { "from": "user", "to": "svc", "msg": "The whole design", "kind": "complete design", "t": "What to remember", "say": "Write down what you want. Let the loop make it so. Send requests only to copies that say they are ready, and keep room for one lost machine.", "idea": "Wanted, running, compare, repeat.", "panel": "sum" }] }], "play": { "intro": "The Service spreads requests over pods on three nodes. Push the traffic and see what fills.", "rps": 1500, "flow": [{ "name": "Node 1", "share": 0.34, "path": ["user", "svc", "n1"] }, { "name": "Node 2", "share": 0.33, "path": ["user", "svc", "n2"] }, { "name": "Node 3", "share": 0.33, "path": ["user", "svc", "n3"] }], "goal": [{ "text": "Push traffic until **node 1** goes past 100%.", "overload": "n1", "hold": 2, "win": "A Horizontal Pod Autoscaler would add pods; a cluster autoscaler would add nodes." }, { "text": "Handle **5,000** requests a second with p95 under **200 ms** and under **1%** errors.", "rps": 5e3, "p95": 200, "err": 1 }] } } });

// src/js/14-kubernetes.js
{
  let copies = function(c) {
    const L = [], load = new Array(c.m).fill(0), put = (o, skip) => {
      let k = -1;
      for (let i = 0; i < c.m; i++) if (i !== skip && load[i] < ROOM && (k < 0 || load[i] < load[k])) k = i;
      if (k < 0) {
        L.push(Object.assign({ m: -1, up: 0, gets: 0 }, o));
        return;
      }
      load[k]++;
      L.push(Object.assign({ m: k, up: 1, gets: 1 }, o));
    };
    for (let i = 0; i < c.want; i++) put({});
    if (c.dead) {
      L.forEach((p) => {
        if (p.m === 1) {
          p.up = 0;
          p.gets = c.when === 0 ? 1 : 0;
          p.lost = 1;
        }
      });
      if (c.when === 2 && c.loop) {
        const n = L.filter((p) => p.lost).length;
        for (let i = 0; i < n; i++) put({ fresh: 1 }, 1);
      }
    }
    if (c.ver && !c.dead) {
      if (!c.probe) L.forEach((p) => {
        if (p.up) p.wrong = 1;
      });
      else {
        put({ fresh: 1, wrong: 1 });
        const x = L[L.length - 1];
        x.gets = 0;
      }
    }
    return L;
  }, run = function(c, n, seed, keep = true) {
    const L = copies(c), T = L.filter((p) => p.gets);
    let S = [];
    return kPlay({
      n,
      rate: c.rps,
      seed,
      keep,
      look: 9,
      setup(s) {
        S = T.map((p) => s.st("m" + p.m, W));
      },
      *make(r, s) {
        yield ["go", "u", "svc", RTT / 2 - 2];
        if (!T.length) {
          r.bad = 1;
          yield ["back", "u", "svc", RTT / 2 - 2, "fail"];
          return;
        }
        const ok = (i) => T[i].up && !T[i].wrong;
        let k = Math.floor(s.R() * T.length);
        const j = Math.floor(s.R() * T.length);
        if (ok(k) && ok(j) && S[j].busy + S[j].q.length < S[k].busy + S[k].q.length) k = j;
        const id = "m" + T[k].m;
        yield ["go", "svc", id, 2];
        if (!ok(k)) {
          r.bad = 1;
          yield ["back", "svc", id, 2, "fail"];
          yield ["back", "u", "svc", RTT / 2 - 2, "fail"];
          return;
        }
        yield ["in", S[k], s.exp(WORK), "svc"];
        yield ["back", "svc", id, 2, "res"];
        yield ["back", "u", "svc", RTT / 2 - 2, "res"];
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", "Buyers", 0, 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c), L = copies(c);
    N.push(kPart("svc", "lb", tight ? "LB" : "Address", 3.2, 0));
    E.push(["u", "svc"]);
    const four = c.m > 3;
    let said = 0;
    for (let i = 0; i < c.m; i++) {
      const all = L.filter((p) => p.m === i), n = all.filter((p) => p.up).length, wrong = all.some((p) => p.wrong), dead = c.dead && i === 1, note = dead ? "Dead" : wrong && !said++ && !(four && i < 3) ? c.probe ? "Not ready" : "Broken version" : "";
      N.push(kPart("m" + i, "app", tight ? "M" + (i + 1) : `Machine ${i + 1}${dead ? "" : ` ×${n}`}`, ...four ? kAt(6.6 + i % 2 * 3.4, -3.4 + i * 1.9) : kAt(6.8 + (i === 1 ? 2.6 : 0), -2.8 + i * 2.6), Object.assign({ n: Math.max(1, dead ? 1 : n), small: 1, low: 1, tag: tight ? "" : note }, dead ? { state: "dead" } : wrong ? { state: c.probe ? "warm" : "over" } : M.busy >= 1 && n ? { state: "over" } : {})));
      E.push(["svc", "m" + i]);
    }
    if (c.loop) {
      N.push(kPart("ctl", "monitor", tight ? "Loop" : "Control loop", ...kAt(2, 4.4), { small: 1, low: 1, state: M.runs < c.want ? "warm" : "ok", tag: tight ? `${M.runs} of ${c.want}` : `Wanted ${c.want}, running ${M.runs}` }));
      for (let i = 0; i < c.m; i++) E.push(["ctl", "m" + i, "dash"]);
    }
    return { nodes: N, edges: E };
  };
  const RTT = 40, WORK = 20, ONE = 100, W = 2, ROOM = 2, SEEN = 40, GIVEUP = 300, START = 10, PULL = 20;
  const base = { rps: 240, want: 4, m: 3, dead: 0, when: 0, ver: 0, probe: 1, loop: 1 };
  const solve = kKeep((c) => {
    const L = copies(c), T = L.filter((p) => p.gets), ok = T.filter((p) => p.up && !p.wrong).length, good = T.length ? ok / T.length : 0, X = { runs: L.filter((p) => p.up && !p.wrong).length, wait: L.filter((p) => p.m < 0).length, bad: 1 - good, busy: ok ? c.rps * good / (ok * ONE) : 0 };
    return X.busy >= 1 ? Object.assign(X, { stuck: true, out: ok * ONE }) : Object.assign(kStats(run(c, 12e3, 7, false), c.rps), X);
  });
  const like = (c, o) => solve(Object.assign({}, c, o)), sec = (v) => v >= 120 ? (v / 60).toFixed(v % 60 ? 1 : 0) + " min" : v + " s";
  const PANELS = {
    want: (c, M) => ["Wanted and running", kRow("You write", `${c.want} copies, please`) + kRow("It runs", M.runs + " copies", M.runs < c.want ? "bad" : "good") + kRow("Missing", c.want - M.runs, M.runs < c.want ? "bad" : "good") + (M.wait ? kRow("No room for", M.wait, "bad") : "") + kRow("Copies are busy", kPct(M.busy), M.busy >= 1 ? "bad" : "") + kRow("Requests that fail", kPct(M.bad), M.bad > 1e-3 ? "bad" : "good")],
    time: (c) => ["A machine died", kWater([["Nobody knows", SEEN * 1e3, "wait"], ["Waits for it", GIVEUP * 1e3, "wait"], ["New copies start", (PULL + START) * 1e3]]) + kRow("Requests go around it", `after ${SEEN} s`, c.when > 0 ? "good" : "bad") + kRow("All copies are back", "after " + sec(SEEN + GIVEUP + PULL + START), c.when === 2 ? "good" : "") + kRow("You had to", "do nothing", "good")],
    hand: () => ["A machine dies at 3 a.m.", kRow("Who sees it?", "the buyers", "bad") + kRow("Who mends it?", "you, when you wake", "bad") + kRow("With a loop", "", "") + kRow("Who sees it?", "the loop", "good") + kRow("Who mends it?", "the loop", "good")],
    roll: (c, M) => ["A new version", kRow("Start one new copy", "done") + kRow("Is it ready?", c.probe ? "it says no" : "nobody asked", c.probe ? "good" : "bad") + kRow("So", c.probe ? "stop here" : "replace all of them", c.probe ? "good" : "bad") + kRow("Old copies left", c.probe ? c.want : 0, c.probe ? "good" : "bad") + kRow("Requests that fail", kPct(M.bad), M.bad > 1e-3 ? "bad" : "good")],
    room: (c) => ["One machine less", kBars([3, 4].map((m) => {
      const M = like(c, { m, dead: 1, when: 2 });
      return [`Of ${m} machines`, M.runs, `${M.runs} of ${c.want} run`, M.runs < c.want ? "bad" : "good", c.m === m];
    })) + kRow("Room on each", ROOM + " copies") + kRow("One copy can do", ONE + "/s") + kRow("Wanted", kN(c.rps) + "/s") + kRow("Copies needed", Math.ceil(c.rps / ONE + 1e-9))],
    cost: () => ["What it takes", kRow("To run it well", "people who know it", "warm") + kRow("Own machines", "3, or rented") + kRow("Two programs", "you do not need it") + kRow("Fifty programs", "you will want it", "good")],
    sum: (c, M) => ["The whole design", kRow("You say", "what you want") + kRow("The loop", "makes it so") + kRow("Requests", "to those ready") + kRow("Machines", "one more than needed") + kRow("Running", `${M.runs} of ${c.want}`, "good")]
  };
  SD_LIVE.kubernetes = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    slow: 8,
    cards: (c, M) => [{ k: "runs", t: "Copies running", v: M.runs, fmt: (v) => `${Math.round(v)} of ${c.want}`, tone: M.runs < c.want ? "bad" : "good" }, { k: "bad", t: "Requests that fail", v: M.bad, fmt: kPct, tone: M.bad > 1e-3 ? "bad" : "good" }, { k: "busy", t: "Copies busy", v: M.busy, fmt: kPct, tone: M.busy >= 1 ? "bad" : M.busy >= 0.85 ? "warm" : "good" }, { k: "p99", t: "Slowest 1% over", v: M.stuck ? NaN : M.p99, fmt: (v) => isFinite(v) ? kMs(v) : M.stuck ? "no limit" : "–", tone: M.stuck ? "bad" : "" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Requests", (v) => kN(v) + "/s"], ["want", "Copies wanted"], ["m", "Machines"], ["dead", "Machine 2", (v) => v ? "is dead" : "works"], [(c) => c.dead ? c.when : null, "Since then", (v) => ["a few seconds", "40 seconds", "6 minutes"][v]], ["ver", "New version", (v) => v ? "does not work" : "none"], ["probe", "“Are you ready?”", (v) => v ? "is asked" : "is not asked"], ["loop", "The control loop", (v) => v ? "runs" : "is missing"]], [["Copies running", (M) => M.runs, String, false], kFail, ["Copies busy", (M) => M.busy, kPct, true]]),
    operate: {
      start: { rps: 400, want: 6, dead: 1, when: 0 },
      rps: [50, 800],
      rate: "Requests",
      counts: [{ k: "want", t: "Copies wanted", most: 10 }, { k: "m", t: "Machines", least: 2, most: 5 }],
      panels: [["want", "Wanted"], ["time", "Healing"], ["room", "Room"], ["roll", "New version"]],
      segs: [{ k: "dead", t: "Machine 2", o: [[0, "Works"], [1, "Is dead"]] }, { k: "when", t: "Look at it", when: (S) => S.dead, o: [[0, "At once"], [1, "After 40 s"], [2, "After 6 min"]] }, { k: "ver", t: "New version", when: (S) => !S.dead, o: [[0, "None"], [1, "A broken one"]] }, { k: "probe", t: "“Are you ready?”", when: (S) => !S.dead, o: [[0, "Not asked"], [1, "Asked"]] }],
      fix(c) {
        if (c.dead) c.ver = 0;
        else c.when = 0;
        return c;
      },
      why(c, M) {
        if (c.ver && !c.dead) return c.probe ? "One new copy was started. It never says it is ready, so it gets **no requests**, and the old ones stay." : "Nobody asked the new copies if they are ready, so they replaced all old ones. **Every request** fails.";
        if (M.stuck) return `${M.runs} copies run and can do ${kN(M.out)} a second, but **${kN(c.rps)}** come. ${M.wait ? `There is no room for ${M.wait} more.` : c.dead && c.when === 1 ? "New ones come only after some minutes." : "Ask for more copies."}`;
        if (c.dead && c.when === 0) return `Machine 2 is dead, but nobody has noticed yet. **${kPct(M.bad)}** of requests still go there and fail.`;
        return `${M.runs} of ${c.want} copies run and are **${kPct(M.busy)}** busy.${c.dead ? c.when === 1 ? " Requests go around the dead machine." : " The lost copies run on other machines now." : ""}${M.wait ? ` There is no room for ${M.wait}.` : ""}`;
      },
      goals: [
        { text: "Wait until **no request** fails, though the machine is dead.", test: (c, M) => c.dead === 1 && M.bad < 1e-3, win: "Requests go only to copies that answer." },
        { text: "Get **all 6 copies** running again.", test: (c, M) => c.dead === 1 && c.want >= 6 && M.runs >= c.want, win: "It heals itself, if there is room to heal." },
        { text: "Roll out the **broken version** and harm nobody.", test: (c, M) => c.ver === 1 && !c.dead && c.probe === 1 && M.bad < 1e-3, win: "It stopped at the first copy, and nobody was woken." }
      ]
    }
  };
}
