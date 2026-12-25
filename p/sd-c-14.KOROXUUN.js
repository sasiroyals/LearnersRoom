import "./c.ZXCOIMIP.js";
import {
  SD_LIVE,
  kAt,
  kBars,
  kDiff,
  kDots,
  kKeep,
  kN,
  kPart,
  kPct,
  kPlay,
  kRow,
  kStats
} from "./c.3Y4KLDJP.js";
import {
  SD_CONCEPTS
} from "./c.FO75J3R7.js";
import "./c.IAK4DNZ4.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.heavy.14.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "containers": { "learn": { "idea": ["A **container image** bundles an app with its runtime and libraries, defined in a Dockerfile. Running it gives a **container**: an ordinary process isolated with kernel features (namespaces for what it can see, cgroups for how much CPU and memory it can use).", "Compared with a **virtual machine**, which boots its own operating system on virtual hardware, a container shares the host's kernel: it starts in about a second, uses less memory, and many pack onto one machine. The trade-off is weaker isolation, so untrusted code often runs in lightweight VMs (Firecracker, gVisor).", "The workflow: build the image once per commit in CI, test it, push it to a **registry**, and run that exact image everywhere. Keep images small and patched, don't store data inside containers (they're disposable), and use an **orchestrator** once you have more than a handful of machines."], "flow_title": "From code to running container", "flow": [{ "t": "Dockerfile", "d": "base image, dependencies, app" }, { "t": "Build + test", "d": "in CI, once per commit" }, { "t": "Registry", "d": "tagged, versioned images" }, { "t": "Run", "d": "the same image everywhere" }], "key": [{ "term": "Image", "means": "A read-only package of an app and its dependencies, in layers." }, { "term": "Container", "means": "A running instance of an image: an isolated process on a shared kernel." }, { "term": "Dockerfile", "means": "The recipe for building an image." }, { "term": "Registry", "means": "A store of versioned images that machines pull from." }, { "term": "Namespaces and cgroups", "means": "Linux features that limit what a process sees and how many resources it uses." }, { "term": "Orchestrator", "means": "Software that places containers on machines and keeps them running: Kubernetes, ECS, Nomad." }], "numbers": ["A container starts in about **1-2 seconds**; a VM boots in about **a minute**.", "A slim base image is tens of **MB**; a full OS image can be **hundreds of MB to GBs**.", "50 services needing half a CPU each fit on **4** eight-CPU machines packed to 80%."], "how_intro": "The three chapters on the left. Press Watch it to replay one.", "how": [{ "title": "Build once, run anywhere", "text": ["The image carries its runtime, so CI and production match.", "Deploy and roll back by image tag."], "sim": "live" }, { "title": "Containers versus VMs", "text": ["Shared kernel: fast start, dense packing, weaker isolation."], "sim": "live" }, { "title": "Why orchestration", "text": ["Across many machines, something must place and replace containers."], "sim": "live" }], "choose": [{ "q": 'A team keeps hitting "works on my machine" bugs between laptops, CI and servers. What helps most?', "option": [{ "name": "A wiki page listing the versions to install", "grade": "Weak", "text": "Drifts the moment someone upgrades.", "sim": "live" }, { "name": "A container image built in CI and run unchanged everywhere", "grade": "Strong", "text": "One artefact, identical environments.", "sim": "live" }] }, { "q": "An app writes uploaded files to /data inside its container. What happens on the next deploy?", "option": [{ "name": "Nothing, files persist", "grade": "Weak", "text": "The new container starts from the image: the uploads are gone.", "sim": "live" }, { "name": "Store uploads in object storage (or a mounted volume) instead", "grade": "Strong", "text": "Containers stay disposable; data survives them.", "sim": "live" }] }], "tradeoffs": [{ "choice": "Packaging", "pick": "containers", "over": "one VM per service", "why": "Faster starts and denser packing, with weaker isolation than VMs." }, { "choice": "State", "pick": "outside the container (databases, object storage, volumes)", "over": "inside it", "why": "Containers are replaced all the time; their local files go with them." }], "related": ["url-shortener", "webhooks", "inference-router"], "interview": { "when": ["When describing how services are deployed.", "When asked how to start capacity quickly."], "say": [{ "weak": "We use Docker.", "strong": "Each service is a container image built and tested in CI, pushed to ECR tagged by commit, and run unchanged in staging and production; rollbacks redeploy the previous tag." }], "traps": ["Keeping data in a container's filesystem.", "Building different images per environment.", "Treating containers as a strong security boundary for untrusted code."] }, "check": [{ "q": "Why does a container start faster than a VM?", "options": ["It's compressed", "It shares the host kernel instead of booting an OS", "It skips the network"], "answer": 1, "why": "It's an isolated process, not a virtual computer." }, { "q": "What does production run?", "options": ["A fresh build from source", "The exact image CI built and tested", "Whatever is on the server"], "answer": 1, "why": "One artefact, everywhere." }, { "q": "Where should a container's important data live?", "options": ["In the container", "In a database, object storage or a mounted volume", "In the image"], "answer": 1, "why": "Containers are disposable." }, { "q": "What does an orchestrator add?", "options": ["Image builds", "Placing containers across machines and replacing them when they die", "Faster CPUs"], "answer": 1, "why": "That's the job of Kubernetes, ECS or Nomad." }] }, "sim": [{ "id": "live", "title": "Containers, live", "live": "containers", "intro": "Six small programs, six machines, and nearly all of them idle. You will move the programs together, and then stop them from hurting each other.", "outro": "Its own files, its own limit, and no more than it needs. Now six quarrelling programs are waiting for you.", "step": [{ "from": "dev", "to": "ci", "msg": "A machine each", "kind": "how it works", "t": "Six programs, six bills", "say": "Shop, search, cart, photos, mails and reports each have a machine to themselves. Nothing can go wrong between them. But the machines are mostly idle, and you pay for each of them.", "idea": "A machine for each is safe and wasteful.", "panel": "full" }, { "from": "dev", "to": "ci", "msg": "Move together", "kind": "problem", "t": "Photos does not start", "say": "All six could fit on two machines. But Photos needs an old version of a library, and the shop needs the new one. Only one can be installed, so one request in ten fails.", "idea": "Programs quarrel over what they share.", "set": { "how": "bare" }, "panel": "lib" }, { "from": "dev", "to": "ci", "msg": "A box for each", "kind": "solution", "t": "It brings its own files", "say": "Each program is packed together with everything it needs: libraries, settings, the right versions. That is a **container**. Photos has its old library inside, and nobody else sees it. The same box runs on your computer, too.", "idea": "Pack the program with its world.", "set": { "how": "box" }, "panel": "lib" }, { "from": "dev", "to": "ci", "msg": "Lighter than a machine", "kind": "insight", "t": "Why not virtual machines?", "say": "A virtual machine brings a whole operating system. That needs memory and about a minute to start. Containers share the system of the machine, so three times as many small ones fit, and they start in a second.", "idea": "Share the system, not the files.", "panel": "fit" }, { "from": "dev", "to": "ci", "msg": "One gets greedy", "kind": "problem", "t": "Reports eats the memory", "say": "Reports has a mistake and takes more and more memory. In the end the machine has none left, and everything on it crashes. The box keeps the files apart, but nobody said how much it may take.", "idea": "A box without a lid.", "set": { "leak": 1 }, "panel": "mem" }, { "from": "dev", "to": "ci", "msg": "A limit", "kind": "solution", "t": "Up to here", "say": "Each container gets a limit. When Reports goes over it, only Reports is stopped and started again. Its neighbours do not even notice.", "idea": "Say how much each one may have.", "set": { "lim": 1 }, "panel": "mem" }, { "from": "dev", "to": "ci", "msg": "To be safe", "kind": "trade-off", "t": "“Give me three times as much”", "say": "The mistake is mended. But everybody was frightened, and now each program asks for three times what it needs. The machines look full, and nearly nothing happens on them. You pay for fear.", "idea": "Reserved is not used.", "set": { "leak": 0, "wide": 1 }, "panel": "ask" }, { "from": "dev", "to": "ci", "msg": "Ask for what you need", "kind": "improvement", "t": "Pack them well", "say": "You measure what each program really uses and ask for that, plus a little. Now the same six fit on two machines, like boxes in a well-packed car.", "idea": "Measure first, then ask.", "set": { "wide": 0 }, "panel": "ask" }, { "from": "dev", "to": "ci", "msg": "The wall", "kind": "trade-off", "t": "It is thinner", "say": "All containers on a machine share one operating system. A hole in it reaches all of them. For your own programs that is fine. Programs from strangers get a virtual machine.", "idea": "Thin walls are for friends.", "panel": "wall" }, { "from": "dev", "to": "ci", "msg": "The whole design", "kind": "complete design", "t": "What to remember", "say": "Pack each program with all it needs, build it once and run it anywhere. Give each one a limit, and ask for what it really uses.", "idea": "Many boxes, few machines.", "panel": "sum" }] }], "play": { "intro": "The load balancer spreads traffic over containers on two machines. Push the traffic and see what fills.", "rps": 1500, "flow": [{ "name": "Host 1", "share": 0.5, "path": ["lb", "h1"] }, { "name": "Host 2", "share": 0.5, "path": ["lb", "h2"] }], "goal": [{ "text": "Push traffic until **machine 1** goes past 100%.", "overload": "h1", "hold": 2, "win": "Containers start fast, so adding copies is quick." }, { "text": "Handle **5,000** requests a second with p95 under **200 ms** and under **1%** errors.", "rps": 5e3, "p95": 200, "err": 1 }] } } });

// src/js/14-containers.js
{
  let run = function(c, n, seed, keep = true) {
    const M = place(c), B = broken(c), where = APPS.map((a, i) => M.flatMap((m, k) => m.in.filter((p) => p.i === i).map(() => k)));
    let S = [];
    return kPlay({
      n,
      rate: c.rps,
      seed,
      keep,
      look: 10,
      setup(s) {
        S = M.map((m, k) => s.st(spot(M, k), CORES));
      },
      *make(r, s) {
        let u = s.R(), i = 0;
        while (i < APPS.length - 1 && u >= APPS[i][1]) {
          u -= APPS[i][1];
          i++;
        }
        const k = where[i][Math.floor(s.R() * where[i].length)], id = spot(M, k);
        r.i = i;
        yield ["go", "u", id, RTT / 2];
        if (isBroken(B, i, k)) {
          r.bad = 1;
          yield ["back", "u", id, RTT / 2, "fail"];
          return;
        }
        yield ["in", S[k], s.exp(APPS[i][2]), "u"];
        yield ["back", "u", id, RTT / 2, "res"];
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", "Buyers", 0, 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = place(c), B = broken(c), many = M.length > shown + 2, L = many ? shown + 1 : M.length;
    for (let k = 0; k < L; k++) {
      const rest = many && k === shown, m = M[k], hurt = m.in.filter((p) => isBroken(B, p.i, k)).length, all = hurt === m.in.length, two = L > 3, own = m.in.length === 1;
      N.push(kPart(
        "m" + k,
        "app",
        rest ? `${M.length - shown} more` : own ? APPS[m.in[0].i][0] : (tight ? "" : "Machine ") + (k + 1),
        ...two ? kAt(3.9 + k % 2 * 3, -2.4 + (L > 5 ? 1.15 : 1.4) * k) : kAt(4.8, L === 1 ? 0 : -1.8 + k * (L === 2 ? 3.4 : 2.7)),
        Object.assign({ small: L > 2 ? 1 : 0, low: k === L - 1 && L > 1 ? 1 : 0, tag: tight || rest || two && k < L - 1 || own && k < L - 1 && !hurt ? "" : hurt ? all ? "Down" : `${APPS[m.in.find((p) => isBroken(B, p.i, k)).i][0]} fails` : own ? kPct(m.cpu / CORES) + " busy" : `${m.in.length} programs` }, hurt ? { state: all ? "dead" : "over" } : {})
      ));
      E.push(["u", "m" + k]);
    }
    return { nodes: N, edges: E };
  };
  const RTT = 40, CORES = 8, GB = 32, PRICE = 150, OS = 2, OSCPU = 0.25, ROOM = 0.7;
  const APPS = [["Shop", 0.4, 30, 4], ["Search", 0.2, 50, 8], ["Cart", 0.2, 20, 2], ["Photos", 0.1, 100, 6], ["Mails", 0.08, 20, 2], ["Reports", 0.02, 200, 8]];
  const base = { rps: 200, how: "own", leak: 0, lim: 0, wide: 0 };
  const need = (c, a) => c.rps * a[1] * a[2] / 1e3;
  const place = kKeep((c) => {
    const L = [];
    APPS.forEach((a, i) => {
      const cpu = need(c, a), ask = cpu / ROOM * (c.wide ? 3 : 1), k = Math.max(1, Math.ceil(ask / (CORES / 2))), vm = c.how === "vm";
      for (let j = 0; j < k; j++) L.push({ i, cpu: cpu / k, ask: ask / k + (vm ? OSCPU : 0), gb: a[3] + (vm ? OS : 0) });
    });
    if (c.how === "own") {
      const M2 = [];
      L.forEach((p) => M2.push({ in: [p], ask: p.ask, gb: p.gb, cpu: p.cpu }));
      return M2;
    }
    const M = [];
    L.sort((a, b) => b.ask - a.ask || a.i - b.i).forEach((p) => {
      let m = M.find((m2) => m2.ask + p.ask <= CORES + 1e-9 && m2.gb + p.gb <= GB);
      if (!m) M.push(m = { in: [], ask: 0, gb: 0, cpu: 0 });
      m.in.push(p);
      m.ask += p.ask;
      m.gb += p.gb;
      m.cpu += p.cpu;
    });
    return M;
  });
  const broken = (c) => {
    const out = /* @__PURE__ */ new Set();
    if (c.how === "bare") out.add("3");
    if (c.leak) {
      if (c.how === "own" || c.lim || c.how === "vm") out.add("5");
      else place(c).forEach((m, k) => {
        if (m.in.some((p) => p.i === 5)) m.in.forEach((p) => out.add(p.i + "@" + k));
      });
    }
    return out;
  };
  const isBroken = (B, i, k) => B.has(String(i)) || B.has(i + "@" + k);
  const shown = 4, spot = (M, k) => M.length > shown + 2 ? "m" + Math.min(k, shown) : "m" + k;
  const solve = kKeep((c) => {
    const M = place(c), B = broken(c);
    let bad = 0;
    APPS.forEach((a, i) => {
      const w = M.flatMap((m, k) => m.in.filter((p) => p.i === i).map(() => k));
      bad += a[1] * w.filter((k) => isBroken(B, i, k)).length / w.length;
    });
    return Object.assign(kStats(run(c, 9e3, 7, false), c.rps), { n: M.length, price: M.length * PRICE, busy: M.reduce((s, m) => s + m.cpu, 0) / (M.length * CORES), asked: M.reduce((s, m) => s + m.ask, 0) / (M.length * CORES), bad });
  });
  const names = (m) => {
    const T = {};
    m.in.forEach((p) => T[p.i] = (T[p.i] || 0) + 1);
    return Object.entries(T).map(([i, k]) => APPS[i][0] + (k > 1 ? " ×" + k : ""));
  };
  const like = (c, o) => solve(Object.assign({}, c, o)), usd = (v) => "$" + kN(v);
  const PANELS = {
    full: (c, M) => {
      const P = place(c);
      return ["How busy is each?", kBars(P.slice(0, 6).map((m, k) => [m.in.length === 1 ? APPS[m.in[0].i][0] : "Machine " + (k + 1), m.cpu / CORES, kPct(m.cpu / CORES), ""]).concat([["Could be", 1, "100%", "good"]])) + kRow("A month", usd(M.price), c.how === "own" ? "bad" : "good")];
    },
    map: (c, M) => ["Which runs where?", place(c).slice(0, 5).map((m, k) => kRow("Machine " + (k + 1), names(m).slice(0, 3).join(", ") + (names(m).length > 3 ? " +" + (names(m).length - 3) : ""))).join("") + kRow("Busy", kPct(M.busy)) + kRow("Requests that fail", kPct(M.bad), M.bad > 1e-3 ? "bad" : "good")],
    lib: (c) => ["One library, two versions", kRow("Shop needs", "version 2") + kRow("Photos needs", "version 1") + kRow("Installed", c.how === "box" ? "both, each in its box" : "only version 2", c.how === "box" ? "good" : "bad") + kRow("Photos", c.how === "box" ? "works" : "does not start", c.how === "box" ? "good" : "bad") + kRow("Your own computer", c.how === "box" ? "runs the same box" : "is different again", c.how === "box" ? "good" : "bad")],
    fit: (c) => {
      const vm = Math.floor(GB / (1 + OS)), box = Math.floor(GB / 1.05);
      return ["Small programs on one machine", kBars([["Virtual machines", vm, vm + "", "", c.how === "vm"], ["Containers", box, box + "", "good", c.how === "box"]]) + kRow("Each one brings", c.how === "vm" ? "a whole system" : "only its files") + kRow("Extra memory, VM", OS + " GB each") + kRow("Starts: VM", "in about a minute") + kRow("Starts: container", "in about a second", "good")];
    },
    mem: (c, M) => ["Reports eats memory", kRow("It asked for", APPS[5][3] + " GB") + kRow("It takes", c.lim ? APPS[5][3] + " GB, then stops" : "all it can get", c.lim ? "good" : "bad") + kRow("Its neighbours", c.lim ? "notice nothing" : "crash, too", c.lim ? "good" : "bad") + kRow("Requests that fail", kPct(M.bad), M.bad > 0.05 ? "bad" : "good")],
    ask: (c) => ["How much to ask for?", kBars([["3 times too much", 1], ["What it needs", 0]].map(([t, w]) => {
      const M = like(c, { wide: w });
      return [t, M.n, M.n + " machines", w ? "bad" : "good", c.wide === w];
    })) + kRow("Machines look", kPct(solve(c).asked) + " full") + kRow("Really busy", kPct(solve(c).busy), c.wide ? "bad" : "good") + kRow("A month", usd(solve(c).price))],
    wall: () => ["How thick is the wall?", kRow("A machine each", "thickest") + kRow("Virtual machines", "own system each") + kRow("Containers", "share the system", "warm") + kRow("A hole in it", "reaches all of them", "warm") + kRow("Strangers", "virtual machines") + kRow("Your own programs", "containers", "good")],
    sum: (c, M) => ["The whole design", kRow("Each program", "in its own box") + kRow("Built once", "runs anywhere") + kRow("Has a limit", "for memory and time") + kRow("Machines", M.n) + kRow("A month", usd(M.price), "good")]
  };
  SD_LIVE.containers = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    slow: 8,
    cards: (c, M) => [{ k: "n", t: "Machines", v: M.n, fmt: (v) => String(Math.round(v)), tone: "" }, { k: "price", t: "A month", v: M.price, fmt: usd, tone: "" }, { k: "busy", t: "Really busy", v: M.busy, fmt: kPct, tone: M.busy < 0.25 ? "warm" : "good" }, { k: "bad", t: "Requests that fail", v: M.bad, fmt: kPct, tone: M.bad > 1e-3 ? "bad" : "good" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Requests", (v) => kN(v) + "/s"], ["how", "The programs run", (v) => ({ own: "on a machine each", bare: "together, as they are", vm: "in virtual machines", box: "in containers" })[v]], ["leak", "Reports", (v) => v ? "eats memory" : "works"], ["lim", "A limit for each", (v) => v ? "yes" : "no"], ["wide", "They ask for", (v) => v ? "3 times too much" : "what they need"]], [["Machines", (M) => M.n, String, true], ["A month", (M) => M.price, usd, true], ["Fail", (M) => M.bad, kPct, true]]),
    operate: {
      start: { how: "bare", leak: 1, wide: 1 },
      rps: [50, 600],
      rate: "Requests",
      panels: [["map", "Where"], ["ask", "Asked for"], ["mem", "Memory"], ["fit", "How many fit"]],
      segs: [{ k: "how", t: "The programs run", o: [["own", "A machine each"], ["bare", "Together"], ["vm", "Virtual machines"], ["box", "Containers"]] }, { k: "lim", t: "A limit for each", when: (S) => S.how === "box", o: [[0, "No"], [1, "Yes"]] }, { k: "wide", t: "They ask for", o: [[1, "3 times too much"], [0, "What they need"]] }, { k: "leak", t: "Reports", o: [[0, "Works"], [1, "Eats memory"]] }],
      fix(c) {
        if (c.how !== "box") c.lim = 0;
        return c;
      },
      why(c, M) {
        const end = ` ${M.n} machines cost **${usd(M.price)}** a month and are **${kPct(M.busy)}** busy.`;
        if (c.how === "bare") return `Photos needs an old library that the others have replaced, so it does not start.${c.leak ? " And Reports takes its neighbours down with it." : ""} **${kPct(M.bad)}** of requests fail.`;
        if (c.leak && c.how === "box" && !c.lim) return `Every program has its own files now, but they still share the memory. Reports takes it all, and **${kPct(M.bad)}** of requests fail.`;
        return `${c.how === "own" ? "Nobody disturbs anybody." : c.how === "vm" ? "Each program has a whole system of its own." : "Each program is in its own box."}${c.leak ? ` Only Reports itself fails: ${kPct(M.bad)} of requests.` : ""}${end}${c.wide ? " The programs ask for much more than they use." : ""}`;
      },
      goals: [
        { text: "Get **Photos** running next to the others.", test: (c, M) => c.how === "box" || c.how === "vm", win: "Each brings its own files, so they cannot quarrel." },
        { text: "Reports eats memory. Keep failures **under 3%**.", test: (c, M) => c.leak === 1 && c.how !== "own" && M.bad < 0.03, win: "The one with the mistake is stopped, and only that one." },
        { text: "Do it with **2 machines** or fewer, at 200 requests a second or more.", test: (c, M) => c.rps >= 200 && c.leak === 1 && M.bad < 0.03 && M.n <= 2, win: "Ask for what you need, and the packer can do its work." }
      ]
    }
  };
}
