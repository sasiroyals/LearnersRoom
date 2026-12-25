import "./c.ZXCOIMIP.js";
import {
  SD_LIVE,
  kAt,
  kBars,
  kDiff,
  kDots,
  kFailCard,
  kKeep,
  kMs,
  kN,
  kPart,
  kPct,
  kPlay,
  kRow,
  kStats
} from "./c.SGZOBP2X.js";
import {
  SD_CONCEPTS
} from "./c.FO75J3R7.js";
import "./c.7WWQHWH3.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.heavy.60.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "service-discovery": { "learn": { "idea": ["Addresses in a cloud are temporary. Instances are added by autoscaling, replaced by deploys, moved by the scheduler and killed by failures. Callers need a current list of healthy instances, which is what **service discovery** provides.", "Instances **register** with a registry (Consul, etcd, Eureka) or are registered by the platform (Kubernetes adds pods to a Service's endpoints when they pass readiness checks). They stay registered while **heartbeats** or health checks succeed. **Client-side discovery**: callers query the registry, cache the list and choose an instance. **Server-side discovery**: callers use a stable name, and a load balancer, DNS server or service-mesh sidecar chooses for them.", "Between a crash and every caller knowing about it there is always a window. Its length is detection time (heartbeat interval × misses) plus propagation (watch push, or DNS TTL). Retries on another instance and outlier detection cover that window."], "flow_title": "How discovery works", "flow": [{ "t": "Register", "d": "on start: name, address, health check" }, { "t": "Stay alive", "d": "heartbeats or health checks" }, { "t": "Look up", "d": "callers or a proxy fetch and watch the list" }, { "t": "Drop the dead", "d": "missed checks remove an instance" }], "key": [{ "term": "Service registry", "means": "A database of which instances of each service exist and are healthy." }, { "term": "Heartbeat", "means": `A periodic "I'm alive" message. Missing several means the instance is considered dead.` }, { "term": "Client-side discovery", "means": "The caller looks up instances and picks one itself." }, { "term": "Server-side discovery", "means": "The caller uses one stable name; a load balancer or proxy picks the instance." }, { "term": "Service mesh", "means": "A sidecar proxy next to every service (Envoy, Linkerd) that handles discovery, retries, timeouts and TLS between services." }, { "term": "Outlier detection", "means": "Removing an instance from rotation after it returns several errors in a row, without waiting for a health check." }], "numbers": ["Typical heartbeat or health-check intervals: **5 to 30 seconds**, with **2 or 3** misses to declare an instance dead.", "A watch on the registry pushes changes to callers within about **a second**.", "DNS TTLs for internal discovery are often **5 to 30 seconds**; some clients cache longer than the TTL.", "Envoy's outlier detection ejects a host after **5** consecutive 5xx responses by default."], "how_intro": "The three chapters on the left. Press Watch it to replay one.", "how": [{ "title": "Registration and lookup", "text": ["Instances register their address and a health check when they start, and deregister when they stop cleanly.", "Callers look the service up and watch it, so they hear about changes instead of polling."], "sim": "live" }, { "title": "Detecting a dead instance", "text": ["A crashed instance cannot deregister. The registry notices missed heartbeats after a few intervals and removes it.", "Until then, some calls hit it. Short connect timeouts and a retry on another instance hide that window from users."], "sim": "live" }, { "title": "Client-side or server-side", "text": ["Client-side discovery saves a hop and lets callers balance cleverly, but every caller in every language needs a discovery client.", "Server-side discovery (a load balancer, a Kubernetes Service, a mesh sidecar) keeps callers simple. DNS-based discovery is simplest of all, but caching makes it slow to notice changes."], "sim": "live" }], "choose": [{ "q": "Services in five languages call each other inside Kubernetes. How do they find each other?", "option": [{ "name": "A Consul client library in every service", "grade": "Good", "text": "Works, but you maintain discovery clients in five languages." }, { "name": "Kubernetes Services (DNS name and virtual IP), optionally with a mesh sidecar", "grade": "Strong", "text": "Every caller just uses a name; the platform tracks healthy pods.", "sim": "live" }, { "name": "A shared config file of addresses", "grade": "Weak", "text": "Pods are replaced constantly; the file is wrong within hours.", "sim": "live" }] }, { "q": "After an instance crashes, about 30 seconds of calls to it fail. How do you shrink the impact?", "option": [{ "name": "Heartbeat every 100 ms", "grade": "Weak", "text": "Detection gets faster, but heartbeat traffic and false alarms (a GC pause looks like death) go up a lot." }, { "name": "Short connect timeouts plus a retry on another instance, and outlier detection", "grade": "Strong", "text": "Users barely notice the crash, and the dead instance is ejected after a few failures.", "sim": "live" }] }], "tradeoffs": [{ "choice": "Finding instances", "pick": "server-side (platform or mesh)", "over": "client-side libraries", "why": "Callers stay simple in any language; the cost is an extra hop or a sidecar." }, { "choice": "Detection speed", "pick": "moderate heartbeats plus retries", "over": "very fast heartbeats", "why": "Fast heartbeats create load and false positives; retries cover the gap more cheaply." }], "related": ["notifications", "job-scheduler", "inference-router"], "interview": { "when": ["When you draw several services calling each other: say how they find each other.", "When asked what happens when an instance crashes or a new one starts."], "say": [{ "weak": "The services talk to each other directly.", "strong": "Services call each other through Kubernetes Service names; pods join the endpoints only after their readiness check passes, and the mesh retries idempotent calls once on another pod and ejects pods after five consecutive 5xx." }, { "weak": "We use DNS.", "strong": "Internal DNS with a 10-second TTL, plus client-side retries, because some resolvers cache longer than the TTL and we don't want a dead instance to cost more than one retry." }], "traps": ["Hard-coding instance addresses.", "Assuming a crashed instance disappears from every caller instantly.", "Retrying non-idempotent calls on another instance."] }, "check": [{ "q": "Why can't a crashed instance remove itself from the registry?", "options": ["It is not allowed to", "It crashed: it cannot send anything, so the registry must notice missed heartbeats", "Registries are read-only"], "answer": 1, "why": "Only a clean shutdown deregisters. Crashes are found by missing heartbeats or failed checks." }, { "q": "What is the main cost of client-side discovery?", "options": ["An extra network hop", "Every caller needs a discovery-aware client library", "It cannot balance load"], "answer": 1, "why": "It saves a hop, but logic lives in every caller, in every language." }, { "q": "Why is plain DNS slow to reflect a new or dead instance?", "options": ["DNS servers are slow", "Answers are cached for their TTL, sometimes longer", "DNS only supports one address"], "answer": 1, "why": "Callers keep using a cached answer until it expires." }, { "q": "What covers the window between a crash and every caller knowing?", "options": ["Nothing can", "Short timeouts and a retry on another instance, for idempotent calls", "Restarting the registry"], "answer": 1, "why": "A retry turns a failed call into a slightly slower success." }] }, "sim": [{ "id": "live", "title": "Service discovery, live", "live": "service-discovery", "intro": "A shop asks four small servers for its prices. They come and go: a new version, a dead machine, one more for the evening. How does the shop know where they are right now?", "outro": "A list that writes itself, reports, a goodbye and a copy for bad days. Now move the servers yourself.", "step": [{ "from": "caller", "to": "reg", "msg": "A list", "kind": "how it works", "t": "Four addresses in a file", "say": "The shop has a file with four addresses and picks one for each call. As long as the four servers stay where they are, nothing could be simpler.", "idea": "An address is a promise that somebody is there.", "panel": "list" }, { "from": "caller", "to": "reg", "msg": "One moves away", "kind": "problem", "t": "The list does not know", "say": "One server is replaced, and the new one has another address. The file still has the old one, so one call in four goes to nobody. It stays like that until a person changes the file.", "idea": "Servers move faster than people type.", "set": { "move": 1 }, "panel": "list" }, { "from": "caller", "to": "reg", "msg": "A registry", "kind": "solution", "t": "Servers sign themselves in", "say": "Every server tells a **registry** “I am here”, again and again. The shop asks the registry who is there. Who has not reported three times in a row is struck out. But here they report only every ten seconds.", "idea": "Nobody types addresses any more.", "set": { "reg": 1 }, "panel": "reg" }, { "from": "caller", "to": "reg", "msg": "More often", "kind": "improvement", "t": "Notice it sooner", "say": "Now they report every second. A dead server is noticed ten times sooner, and far fewer calls go wrong. With thousands of servers, though, that is thousands of reports a second.", "idea": "Quick to notice, and more to do.", "set": { "beat": 1e3 }, "panel": "beat" }, { "from": "caller", "to": "reg", "msg": "Try another one", "kind": "improvement", "t": "Hide the rest", "say": "Some calls still go to a server that has just died. The shop waits a moment, then asks another one. The buyer gets the price a little later, and hardly any call fails.", "idea": "There are three others, so ask them.", "set": { "retry": 1 }, "panel": "reg" }, { "from": "caller", "to": "reg", "msg": "The registry dies", "kind": "problem", "t": "Nobody knows the way", "say": "All four price servers are fine. But before every call the shop asks the registry, and the registry is dead. So nothing works, because of a phone book.", "idea": "You built a new single point of failure.", "set": { "down": 1 }, "panel": "down" }, { "from": "caller", "to": "reg", "msg": "Keep the last list", "kind": "solution", "t": "Yesterday’s phone book", "say": "The shop keeps the last list and asks for a new one only once a second. If nobody answers, it goes on with the old one. For a few minutes that is good enough. It also asks the registry far less.", "idea": "An old list is better than none.", "set": { "keep": 1 }, "panel": "down" }, { "from": "caller", "to": "reg", "msg": "Say goodbye", "kind": "improvement", "t": "Most servers do not die, they leave", "say": "Usually a server goes because there is a new version. Then it can tell the registry first, finish its open calls and stop. Nobody ever calls it again.", "idea": "Leave politely, and nobody notices.", "set": { "down": 0, "bye": 1 }, "panel": "bye" }, { "from": "caller", "to": "reg", "msg": "The whole design", "kind": "complete design", "t": "What to remember", "say": "Servers sign in, report and say goodbye. The shop keeps the last list and tries another one when a call fails. In Kubernetes and most clouds this is built in, and you only use a name.", "idea": "Ask for a name, not for an address.", "panel": "sum" }] }], "play": { "intro": "Checkout calls the orders instances through the load balancer. Push the traffic, add instances and kill one.", "rps": 3e3, "flow": [{ "name": "To Orders 1", "share": 0.34, "path": ["caller", "lb", "o1"] }, { "name": "To Orders 2", "share": 0.33, "path": ["caller", "lb", "o2"] }, { "name": "To Orders 3", "share": 0.33, "path": ["caller", "lb", "o3"] }], "node": [{ "id": "caller", "n": 2 }], "goal": [{ "text": "Push traffic until **Orders 1** goes past 100%.", "overload": "o1", "hold": 2, "win": "More instances, discovered automatically, are how the service scales." }, { "text": "Serve **12,000** requests a second with p95 under **100 ms** and under **1%** errors.", "rps": 12e3, "p95": 100, "err": 1 }, { "text": "At **6,000** a second, **kill a server** and keep errors under **1%**.", "rps": 6e3, "killed": true, "err": 1, "win": "With spare instances, discovery routes around the dead one." }] } } });

// src/js/14-service-discovery.js
{
  let run = function(c, n, seed, keep = true) {
    const T0 = 40 * LIFE;
    let S, A, list = null, asked = -1e9;
    return kPlay({
      n,
      rate: c.rps,
      seed,
      keep,
      look: 10,
      setup(s) {
        S = Array.from({ length: N0 }, (_, i) => s.st("s" + i, 8));
        A = s.st("reg", 8);
        if (keep && c.reg && !c.down) for (let i = 0; i < N0; i++) for (let t = i * c.beat / N0; t < n * 1e3 / c.rps; t += c.beat) s.at(t, () => s.side(function* () {
          yield ["back", "reg", "s" + i, 2, "cdc", 90];
        }));
      },
      *make(r, s) {
        yield ["go", "u", "shop", RTT / 2];
        const t = () => s.t + T0, first = () => c.move ? Math.floor(t() / LIFE) : 0;
        if (c.reg) {
          if (!c.keep || t() - asked > FRESH) {
            if (!c.down) {
              yield ["go", "shop", "reg", 2, "ask"];
              yield LOOK;
              yield ["back", "shop", "reg", 2, "ask"];
              r.asks = 1;
              list = believed(c, t(), first());
              asked = t();
            } else if (!c.keep) {
              yield ["go", "shop", "reg", 2, "fail"];
              r.bad = 1;
              yield ["back", "u", "shop", RTT / 2, "fail"];
              return;
            } else if (!list) list = believed(c, t(), first());
          }
        } else list = believed(c, t(), first());
        let L = list.slice();
        for (let k = 0; k <= c.retry; k++) {
          if (!L.length) break;
          const j = L.splice(Math.floor(s.R() * L.length), 1)[0], live = c.move && !c.reg ? j !== 0 : j >= first(), i = j % N0;
          yield ["go", "shop", "s" + i, 2, live ? "up" : "fail"];
          if (live) {
            yield ["in", S[i], s.exp(WORK), "shop", "up"];
            yield ["back", "shop", "s" + i, 2];
            yield ["back", "u", "shop", RTT / 2];
            return;
          }
          r.miss = (r.miss || 0) + 1;
          yield DEAD;
        }
        r.bad = 1;
        yield ["back", "u", "shop", RTT / 2, "fail"];
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", "Buyers", 0, 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    N.push(kPart("shop", "app", "Shop", 3, 0));
    E.push(["u", "shop"]);
    if (c.reg) {
      N.push(kPart("reg", "registry", "Registry", ...kAt(4.6, -4), c.down ? { state: "dead", tag: "Down" } : {}));
      E.push(["shop", "reg"]);
    }
    for (let i = 0; i < N0; i++) {
      const y = -1.4 + (i - 1.5) * 1.55, gone = c.move && !c.reg && !i;
      N.push(kPart("s" + i, "app", (tight ? "P" : "Prices ") + (i + 1), ...kAt(6 + i % 2 * 2.1, y + 1.1), Object.assign({ small: 1 }, gone ? { state: "dead", tag: tight ? "" : "Moved away" } : {})));
      E.push(["shop", "s" + i]);
      if (c.reg && !c.down) E.push(["reg", "s" + i, "dash"]);
    }
    return { nodes: N, edges: E };
  };
  const RTT = 40, N0 = 4, LIFE = 6e4, WORK = 10, DEAD = 200, MISS = 3, LOOK = 3, FRESH = 1e3;
  const base = { rps: 100, move: 0, reg: 0, beat: 1e4, retry: 0, down: 0, keep: 0, bye: 0 };
  const believed = (c, t, from) => {
    const out = [];
    if (!c.reg) return Array.from({ length: N0 }, (_, i) => i);
    for (let j = Math.max(0, from - 4 * N0); j < from + N0; j++) {
      const dies = c.move ? (j + 1) * LIFE + 0.5 : Infinity, last = Math.floor((dies - j * 7919 % 1e3 / 1e3 * c.beat) / c.beat) * c.beat + j * 7919 % 1e3 / 1e3 * c.beat;
      if (dies > t || !c.bye && last + MISS * c.beat > t) out.push(j);
    }
    return out;
  };
  const late = (c) => !c.reg ? Infinity : c.bye ? 0 : (MISS - 0.5) * c.beat;
  const solve = kKeep((c) => {
    const n = Math.min(4e4, Math.round(c.rps * (c.down ? 45 : 240))), q = run(c, n, 7, false).filter((r) => !r.bg);
    return Object.assign(kStats(q, c.rps), { late: c.move ? late(c) : NaN, miss: q.reduce((s, r) => s + (r.miss || 0), 0) / q.length, load: c.reg && !c.down ? N0 * 1e3 / c.beat + c.rps * q.reduce((s, r) => s + (r.asks || 0), 0) / q.length : 0 });
  });
  const like = (c, o) => solve(Object.assign({}, c, o)), pc = (v) => v > 0 && v < 0.1 ? (v * 100).toFixed(v < 1e-3 ? 2 : 1) + "%" : kPct(v);
  const PANELS = {
    list: (c, M) => ["The list in the shop", [0, 1, 2, 3].map((i) => kRow("10.0.0." + (11 + i), c.move && !i ? "nobody there" : "answers", c.move && !i ? "bad" : "good")).join("") + kRow("Who changes it?", "a person") + kRow("Calls that fail", pc(M.bad), M.bad ? "bad" : "good")],
    reg: (c, M) => ["The registry knows", kRow("Servers report", "every " + kMs(c.beat)) + kRow("Struck out", `after ${MISS} missed`) + kRow("A dead one is believed", kMs(M.late), M.late > 5e3 ? "bad" : "") + kRow("Calls to dead ones", pc(M.miss), M.miss > 0.05 ? "bad" : "") + kRow("Calls that fail", pc(M.bad), M.bad > 0.01 ? "bad" : "good")],
    beat: (c) => ["How often to report?", kBars([1e4, 5e3, 1e3].map((b) => {
      const X = like(c, { beat: b, retry: 0, down: 0, bye: 0 });
      return [kMs(b), X.bad, pc(X.bad) + " fail", X.bad > 0.05 ? "bad" : "good", c.beat === b];
    })) + kRow("Reports, now", kN(N0 * 1e3 / c.beat * 60) + " a minute") + kRow("With 5,000 servers", kN(5e3 * 1e3 / c.beat) + " a second")],
    down: (c, M) => ["The registry is dead", kRow("Price servers", "all fine", "good") + kRow("The shop", c.keep ? "uses its last list" : "does not know where", c.keep ? "good" : "bad") + kRow("Calls that fail", pc(M.bad), M.bad > 0.01 ? "bad" : "good") + kRow("Asked before", c.keep ? "once a second" : "for every call") + kRow("A minute later", c.keep ? "one address is old" : "still nothing", c.keep ? "" : "bad")],
    bye: (c, M) => ["Shutting a server down", kRow("1.", "tell the registry") + kRow("2.", "finish open calls") + kRow("3.", "then stop") + kRow("Calls to dead ones", pc(M.miss), M.miss > 0.01 ? "bad" : "good") + kRow("If it just dies", `believed for ${kMs((MISS - 0.5) * c.beat)}`)],
    sum: (c, M) => ["The whole design", kRow("Servers report", "every " + kMs(c.beat)) + kRow("Leaving", "they say goodbye") + kRow("The shop", "keeps the last list") + kRow("A call fails", "try another one") + kRow("Calls that fail", pc(M.bad), "good")]
  };
  SD_LIVE["service-discovery"] = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    legend: [["ask", "where are you?"], ["cdc", "“I am here”"], ["up", "asks for a price"], ["fail", "nobody there"]],
    slow: 10,
    cards: (c, M) => [Object.assign(kFailCard(M.bad), { fmt: pc, tone: M.bad > 0.01 ? "bad" : "good" }), { k: "late", t: "Dead one is believed", v: M.late, fmt: (v) => !isFinite(v) ? c.move ? "for ever" : "–" : v ? kMs(v) : "not at all", tone: M.late > 5e3 ? "bad" : "good" }, { k: "p99", t: "Slowest 1% over", v: M.p99, fmt: (v) => isFinite(v) ? kMs(v) : "–", tone: M.p99 > 200 ? "warm" : "" }, { k: "load", t: "Registry is asked", v: M.load, fmt: (v) => v ? (v < 9.95 ? v.toFixed(1) : kN(v)) + "/s" : "–", tone: "" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Calls", (v) => kN(v) + "/s"], ["move", "Servers", (v) => v ? "are replaced, one a minute" : "stay where they are"], ["reg", "Addresses come from", (v) => v ? "a registry" : "a fixed list"], [(c) => c.reg ? c.beat : null, "Servers report every", kMs], ["retry", "After a failed call", (v) => v ? "try another server" : "give up"], ["down", "The registry", (v) => v ? "is dead" : "works"], ["keep", "The shop", (v) => v ? "keeps the last list" : "asks each time"], ["bye", "Leaving servers", (v) => v ? "say goodbye" : "just stop"]], [["Failed", (M) => M.bad, pc, true], ["Dead one is believed", (M) => Number.isNaN(M.late) ? null : M.late, (v) => v === Infinity ? "for ever" : kMs(v), true], ["Registry is asked", (M) => M.load || null, (v) => kN(v) + "/s", true]]),
    operate: {
      start: { move: 1 },
      rps: [20, 400],
      rate: "Calls",
      panels: [["reg", "The registry"], ["beat", "How often"], ["down", "If it dies"]],
      segs: [{ k: "reg", t: "Addresses come from", o: [[0, "A fixed list"], [1, "A registry"]] }, { k: "beat", t: "Servers report every", when: (S) => S.reg, o: [[1e4, "10 s"], [1e3, "1 s"]] }, { k: "bye", t: "Leaving servers", when: (S) => S.reg, o: [[0, "Just stop"], [1, "Say goodbye"]] }, { k: "retry", t: "After a failed call", o: [[0, "Give up"], [1, "Try another"]] }, { k: "keep", t: "The shop", when: (S) => S.reg, o: [[0, "Asks each time"], [1, "Keeps the list"]] }, { k: "down", t: "The registry", when: (S) => S.reg, o: [[0, "Works"], [1, "Is dead"]] }],
      fix(c) {
        if (!c.reg) {
          c.down = 0;
          c.keep = 0;
          c.bye = 0;
        }
        return c;
      },
      why(c, M) {
        if (c.down && !c.keep) return "All four price servers are fine. But the shop asks the dead registry where they are, before every call. **Nothing works because of a phone book.**";
        if (!c.reg) return `One server has moved, and the list still has the old address. **${pc(M.miss)}** of the calls go to nobody.${c.retry ? " A second try hides it, slowly." : ""}`;
        if (c.bye) return `Servers tell the registry before they leave, so nobody calls a dead address.${c.down ? " The registry is dead now, and the shop lives from its last list." : ""}`;
        return `A dead server is believed for ${kMs(M.late)}, until it has missed ${MISS} reports. **${pc(M.miss)}** of calls go to dead ones${c.retry ? ", and a second try saves most of them" : ""}.`;
      },
      goals: [
        { text: "Servers move all the time. Bring failures **under 5%**.", test: (c, M) => c.move === 1 && M.bad < 0.05 && c.reg === 1, win: "The list writes itself now." },
        { text: "Bring them **under 0.1%**.", test: (c, M) => c.move === 1 && c.reg === 1 && !c.down && M.bad < 1e-3, win: "Say goodbye, or try another one. Best do both." },
        { text: "Kill the **registry**, and keep selling.", test: (c, M) => c.down === 1 && M.bad < 0.01, win: "An old list is better than none." }
      ]
    }
  };
}
