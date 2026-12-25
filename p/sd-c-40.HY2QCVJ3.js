import "./c.IP2AQQSF.js";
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

// src/js/gen/design.SD_CONCEPTS.heavy.40.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "network-security": { "learn": { "idea": ["Decide **what can reach what**. Only the edge and the load balancer face the internet. App servers and databases sit in **private subnets**, which have no route from the internet; they reach out (for updates or APIs) through a NAT gateway.", "**Security groups** are stateful firewalls on each resource. Allow by role, not by address: the database accepts 5432 only from the app servers' group; the app servers accept traffic only from the load balancer. Humans come in through an audited **session manager** or bastion with SSO and MFA, never SSH open to the world.", "A **WAF** and CDN at the edge absorb floods and filter common attacks, but filters can be evaded, so the code must still be safe (parameterised queries, validated input). Assume one layer will fail and make sure another catches it: **defence in depth**, with least privilege limiting how far a breach can spread."], "flow_title": "Layers of defence", "flow": [{ "t": "Edge", "d": "CDN, WAF, rate rules" }, { "t": "Network", "d": "private subnets, no public IPs" }, { "t": "Firewalls", "d": "security groups by role" }, { "t": "Code", "d": "parameterised queries, validation" }], "key": [{ "term": "Private subnet", "means": "A network segment with no route from the internet." }, { "term": "Security group", "means": "A stateful firewall attached to a resource, allowing specific ports from specific sources." }, { "term": "WAF", "means": "Web application firewall: filters HTTP requests by rules (rates, known attack patterns)." }, { "term": "Bastion / session manager", "means": "The single, audited entry point for humans into private networks." }, { "term": "Least privilege", "means": "Give each component only the access it needs, nothing more." }, { "term": "Blast radius", "means": "How much an attacker or a failure can reach from one compromised point." }], "numbers": ["A new public IP address is typically **scanned within minutes to hours**.", "A database needs exactly **one** inbound rule: its port, from the app tier.", "Large layer 7 floods reach **millions** of requests a second; only a distributed edge absorbs them."], "how_intro": "The three chapters on the left. Press Watch it to replay one.", "how": [{ "title": "Nothing private gets a public address", "text": ["Scanners find open ports fast.", "Private subnets and role-based security groups remove the route entirely."], "sim": "live" }, { "title": "The edge filters, the code defends", "text": ["A WAF and rate rules absorb floods and common attacks.", "Rules can be evaded; parameterised queries can't."], "sim": "live" }, { "title": "Limit the blast radius", "text": ["Assume a server will be compromised.", "Least privilege between tiers stops one breach becoming all of them."], "sim": "live" }], "choose": [{ "q": "Engineers need to run queries on the production database occasionally. How?", "option": [{ "name": "Give the database a public IP, restricted by a strong password", "grade": "Weak", "text": "Exposed to every scanner on the internet.", "sim": "live" }, { "name": "Private subnet; engineers connect through a session manager with SSO and MFA", "grade": "Strong", "text": "No public route, and every session is audited.", "sim": "live" }] }, { "q": "A security review finds SQL injection in the search endpoint. Quickest safe plan?", "option": [{ "name": "Turn on the WAF and close the ticket", "grade": "Weak", "text": "Filters can be evaded; the bug is still there.", "sim": "live" }, { "name": "Add a WAF rule now as a stopgap, and fix the code with parameterised queries", "grade": "Strong", "text": "Immediate cover plus the real fix.", "sim": "live" }] }], "tradeoffs": [{ "choice": "Firewall rules", "pick": "by security group (role)", "over": "by IP address ranges", "why": "Rules keep working as servers are replaced and scaled." }, { "choice": "WAF", "pick": "a layer in front of secure code", "over": "a replacement for it", "why": "Patterns can be evaded; code-level fixes can't." }], "related": ["payments", "rate-limiter", "url-shortener"], "interview": { "when": ["When asked how the system is protected, or in any design that holds personal or payment data.", "When drawing the network: which parts are public."], "say": [{ "weak": "It's secure, we use HTTPS.", "strong": "Only CloudFront and the ALB are public. App servers and databases are in private subnets; security groups allow ALB→app on 8080 and app→DB on 5432 only; payments is in its own VPC. WAF rate rules at the edge, parameterised queries in code, and engineers use Session Manager with SSO." }, { "weak": "We have a firewall.", "strong": "Least-privilege security groups per tier, so a compromised app server can reach the orders DB but not payments." }], "traps": ["Databases with public IPs.", "SSH open to 0.0.0.0/0.", "Relying on a WAF to fix injection."] }, "check": [{ "q": "What does a private subnet guarantee?", "options": ["Encryption", "No route from the internet to its resources", "Faster networking"], "answer": 1, "why": "Things in it can't be reached from outside directly." }, { "q": "The best rule for the database's security group?", "options": ["Allow 5432 from 0.0.0.0/0", "Allow 5432 from the app servers' security group", "Allow all ports from the VPC"], "answer": 1, "why": "Only the tier that needs it, on the one port." }, { "q": "Why isn't a WAF enough to stop SQL injection?", "options": ["It's too slow", "Its pattern rules can be evaded; only parameterised queries remove the bug", "It only works on GET"], "answer": 1, "why": "Filters are a layer, not the fix." }, { "q": "What does least privilege between tiers limit?", "options": ["Cost", "The blast radius of a compromise", "Latency"], "answer": 1, "why": "A breached server can reach only what it needs." }] }, "sim": [{ "id": "live", "title": "Network security, live", "live": "network-security", "intro": "A shop goes online. Within an hour, strangers knock on every door it has. A week later somebody sends so many useless requests that the buyers cannot get in. You will build the walls, one after another.", "outro": "A door less, a limit, a filter and walls inside. Now stand at the gate yourself.", "step": [{ "from": "users", "to": "edge", "msg": "All open", "kind": "how it works", "t": "Every machine has an address", "say": "The shop, its load balancer and the database with the orders all have a public address. That was quick to set up. But the whole internet can be searched in an hour, and somebody finds the database today.", "idea": "What can be reached will be tried.", "panel": "doors" }, { "from": "users", "to": "edge", "msg": "Fewer doors", "kind": "solution", "t": "Only one faces the street", "say": "Now only the load balancer has a public address. The shop talks only to it, and the database only to the shop. A **firewall** drops everything else.", "idea": "The safest door is the one that is not there.", "set": { "priv": 1 }, "panel": "doors" }, { "from": "users", "to": "edge", "msg": "The flood", "kind": "problem", "t": "Two thousand useless requests a second", "say": "Somebody sends 2,000 requests a second that nobody needs. The shop can do 500. It cannot see the difference, so it works on all of them, and the buyers stand in line behind.", "idea": "You do not need to break in to do harm.", "set": { "flood": 2e3 }, "panel": "flood" }, { "from": "users", "to": "edge", "msg": "A limit", "kind": "solution", "t": "Five a second for each address", "say": "The load balancer counts how many requests come from each address and drops everything over five a second. No buyer clicks that fast. The flood comes from only fifty addresses, so most of it stops here.", "idea": "Nobody gets more than their share.", "set": { "lim": 1 }, "panel": "sift" }, { "from": "users", "to": "edge", "msg": "From everywhere", "kind": "problem", "t": "Five thousand addresses", "say": "Now the same flood comes from 5,000 machines that somebody has taken over. Each sends less than one request a second. For the limit, every single one of them looks like a buyer.", "idea": "Many small ones make a big one.", "set": { "from": 5e3 }, "panel": "sift" }, { "from": "users", "to": "edge", "msg": "Far out", "kind": "solution", "t": "Stop it before it arrives", "say": "A filter now stands in front, run by a company with servers all over the world. It sees the traffic of many sites and knows what such requests look like. Nearly all of the flood ends there, far away from your shop. This is a **WAF** with flood protection.", "idea": "Stop it where there is room for it.", "set": { "edge": "mild" }, "panel": "sift" }, { "from": "users", "to": "edge", "msg": "Too strict", "kind": "trade-off", "t": "Buyers stand outside, too", "say": "Somebody sets the filter to strict. Now almost nothing useless gets through. But three real buyers in a hundred look odd to it, perhaps because of an old browser, and they are turned away.", "idea": "Every wall also stops some friends.", "set": { "edge": "strict" }, "panel": "strict" }, { "from": "users", "to": "edge", "msg": "Inside", "kind": "problem", "t": "One machine is lost", "say": "The flood was only noise. Meanwhile somebody got into the shop server through an old program. From there they can talk to all twelve machines, because inside everybody trusts everybody.", "idea": "One wall around everything is not enough.", "set": { "edge": "mild", "in_": 1 }, "panel": "inside" }, { "from": "users", "to": "edge", "msg": "Walls inside", "kind": "solution", "t": "Talk only if you must", "say": "Now every machine has its own small firewall: the shop may talk to the orders and to nothing else. The intruder is still there, but stuck. The other machines do not even answer.", "idea": "A lost room is not a lost house.", "set": { "seg": 1 }, "panel": "inside" }, { "from": "users", "to": "edge", "msg": "The whole design", "kind": "complete design", "t": "What to remember", "say": "A filter far out, a limit at the door, one public address, and walls inside. No layer stops everything, but each one stops something the others let through. That is **defence in depth**.", "idea": "Several thin walls are better than one thick one.", "set": { "in_": 0 }, "panel": "sum" }] }], "play": { "intro": "Customer traffic flows through the edge and the load balancer to the app servers and the database. Push the load and see what fills first.", "rps": 2e3, "flow": [{ "name": "Customers", "share": 1, "path": ["users", "edge", "lb", "web", "db"] }], "goal": [{ "text": "Push traffic until the **app servers** go past 100%.", "overload": "web", "hold": 2, "win": "Without rate rules at the edge, a flood fills this just as fast." }, { "text": "Handle **6,000** requests a second with p95 under **200 ms** and under **1%** errors.", "rps": 6e3, "p95": 200, "err": 1 }] } } });

// src/js/14-network-security.js
{
  let sift = function(c) {
    const e = c.flood * (1 - CATCH[c.edge]), l = c.lim ? Math.min(e, c.from * PER) : e;
    return { edge: c.flood - e, lim: e - l, left: l };
  }, run = function(c, n, seed, keep = true) {
    let A;
    const all = c.rps + c.flood, F = sift(c), pass = c.flood ? c.lim ? F.left / Math.max(1e-9, c.flood * (1 - CATCH[c.edge])) : 1 : 1;
    return kPlay({
      n,
      rate: all,
      seed,
      keep,
      look: 8,
      setup(s) {
        A = s.st("app", W);
      },
      *make(r, s) {
        const junk = s.R() >= c.rps / all, who = junk ? "bots" : "u";
        if (junk) r.bg = 1;
        const fly = junk ? "fail" : "req";
        let from = who;
        if (c.edge) {
          yield ["go", who, "edge", RTT / 4, fly];
          from = "edge";
          if (s.R() < (junk ? CATCH : HONEST)[c.edge]) {
            r.t3 = s.t;
            if (!junk) {
              r.bad = 1;
              r.wrong = 1;
              yield ["back", who, "edge", RTT / 4, "wait"];
            }
            return;
          }
        }
        yield ["go", from, "lb", RTT / 4, fly];
        if (c.lim && junk && s.R() >= pass) return;
        yield ["go", "lb", "app", RTT / 4, fly];
        let on = 0;
        s.at(s.t + PATIENCE, () => {
          if (!on) A.q.forEach((x) => {
            if (x.r === r) x.gone = 1;
          });
        });
        if (A.q.length > 400) {
          r.bad = 1;
          yield ["back", "lb", "app", RTT / 4, "fail"];
          return;
        }
        yield ["take", A, "lb"];
        on = 1;
        yield s.exp(WORK);
        s.free(A);
        if (junk) return;
        yield ["back", "lb", "app", RTT / 4];
        yield ["back", from, "lb", RTT / 4];
        if (c.edge) yield ["back", "u", "edge", RTT / 4];
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", "Buyers", 0, 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c), L = kLoad(M.busy);
    if (c.flood) N.push(kPart("bots", "client", tight ? "Flood" : `Flood, ${kN(c.from)} addresses`, ...kAt(0, 3.6), { state: "over", low: 1, tag: kN(c.flood) + "/s" }));
    const x = c.edge ? 6 : 4.2;
    if (c.edge) {
      N.push(kPart("edge", "firewall", tight ? "Filter" : "Filter", ...kAt(3, 0.9), { tag: tight ? "" : c.edge === "strict" ? "Strict" : "" }));
      E.push(["u", "edge"]);
      if (c.flood) E.push(["bots", "edge"]);
    }
    N.push(kPart("lb", c.lim ? "ratelimit" : "lb", c.lim ? tight ? "Limit" : "5/s each" : tight ? "LB" : "Load balancer", ...kAt(x, -0.2)));
    if (c.edge) E.push(["edge", "lb"]);
    else {
      E.push(["u", "lb"]);
      if (c.flood) E.push(["bots", "lb"]);
    }
    N.push(kPart("app", "app", "Shop", ...kAt(x + 2.6, -1.2), c.in_ ? { state: "over", tag: tight ? "Inside" : "Somebody is inside" } : tight && M.busy < 1 ? {} : L), kPart("db", "sql", tight ? "Orders" : "Orders", ...kAt(x + (c.edge ? 2.9 : 3.6), 2), { low: 1, small: 1, state: c.priv ? "ok" : "warm", tag: tight ? "" : c.priv ? "Only for the shop" : "Open to all" }));
    E.push(["lb", "app"], ["app", "db"]);
    return { nodes: N, edges: E };
  };
  const RTT = 40, REAL = 100, W = 20, WORK = 40, CAP = W * 1e3 / WORK, PER = 5, WRONG = 0.03, PATIENCE = 1e3, MACHINES = 12;
  const base = { rps: REAL, flood: 0, from: 50, lim: 0, edge: "", priv: 0, seg: 0, in_: 0 };
  const CATCH = { "": 0, mild: 0.97, strict: 0.999 }, HONEST = { "": 0, mild: 1e-3, strict: WRONG };
  const reach = (c) => c.seg ? c.priv ? 2 : 3 : MACHINES;
  const solve = kKeep((c) => {
    const F = sift(c), busy = (c.rps * (1 - HONEST[c.edge]) + F.left) / CAP, q = run(c, Math.min(26e3, Math.round((c.rps + c.flood) * 12)), 7, false).filter((r) => r.bg !== 1);
    return Object.assign(kStats(q, c.rps), { busy, sift: F, wrong: HONEST[c.edge], reach: reach(c), tries: c.priv ? 0 : 1, cap: CAP });
  });
  const like = (c, o) => solve(Object.assign({}, c, o)), pc = (v) => v > 0 && v < 0.1 ? (v * 100).toFixed(1) + "%" : kPct(v);
  const PANELS = {
    doors: (c) => ["Who can be reached from outside?", kRow("Load balancer", "everybody") + kRow("Shop", c.priv ? "load balancer only" : "everybody", c.priv ? "good" : "bad") + kRow("Orders", c.priv ? "shop only" : "everybody", c.priv ? "good" : "bad") + kRow("Strangers can try", c.priv ? "1 door" : "3 doors", c.priv ? "good" : "bad") + kRow("4 billion addresses", "scanned in an hour")],
    flood: (c, M) => ["Who gets the servers?", kBars([["Buyers", c.rps * (1 - M.wrong)], ["Flood", M.sift.left]].map(([t, v], i) => [t, v, kN(v) + "/s", i && v > CAP ? "bad" : "good"])) + kRow("The shop can do", kN(CAP) + "/s") + kRow("Shop is", kPct(M.busy) + " busy", M.busy >= 1 ? "bad" : "good") + kRow("Buyers that fail", pc(M.bad), M.bad > 0.01 ? "bad" : "good")],
    sift: (c, M) => ["Where the flood stops", kBars([["Arrives", c.flood, ""], ["After the filter", c.flood - M.sift.edge, ""], ["After the limit", M.sift.left, M.sift.left > CAP ? "bad" : "good"]].map(([t, v, tone]) => [t, v, kN(v) + "/s", tone])) + kRow("Addresses", kN(c.from)) + kRow("Each one sends", (c.flood / c.from).toFixed(1) + "/s") + kRow("Limit for each", c.lim ? PER + "/s" : "none")],
    strict: (c) => ["How strict?", ["mild", "strict"].map((e) => {
      const X = like(c, { edge: e });
      return kRow(e === "mild" ? "Mild: flood left" : "Strict: flood left", kN(X.sift.left) + "/s", X.sift.left > CAP ? "bad" : "good") + kRow(e === "mild" ? "Mild: buyers stopped" : "Strict: buyers stopped", pc(X.wrong), X.wrong > 0.01 ? "bad" : "good");
    }).join("") + kRow("Now", c.edge || "no filter")],
    inside: (c, M) => ["Somebody is in the shop server", kBars([["All may talk to all", 0], ["Only who must", 1]].map(([t, seg]) => [t, reach(Object.assign({}, c, { seg })), reach(Object.assign({}, c, { seg })) + " machines", seg ? "good" : "bad", c.seg === seg])) + kRow("Machines in all", MACHINES) + kRow("Pay and staff data", c.seg ? "not reachable" : "reachable", c.seg ? "good" : "bad")],
    sum: (c, M) => ["The whole design", kRow("Far out", "filter the flood") + kRow("At the door", "limit per address") + kRow("Shop, orders", "no public address") + kRow("Inside", "talk only if you must") + kRow("Buyers that fail", pc(M.bad), "good")]
  };
  SD_LIVE["network-security"] = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    legend: [["fail", "flood"]],
    slow: (c) => c.flood ? 20 : 8,
    cards: (c, M) => [Object.assign(kFailCard(M.bad), { t: "Buyers that fail", fmt: pc, tone: M.bad > 0.01 ? "bad" : "good" }), { k: "p99", t: "Slowest 1% over", v: M.p99, fmt: (v) => isFinite(v) ? kMs(v) : "–", tone: M.p99 > 500 ? "bad" : "" }, { k: "busy", t: "Shop busy", v: M.busy, fmt: kPct, tone: M.busy >= 0.9 ? "bad" : M.busy >= 0.7 ? "warm" : "good" }, { k: "reach", t: "A break-in reaches", v: M.reach, fmt: (v) => Math.round(v) + " machines", tone: c.seg ? "good" : c.in_ ? "bad" : "" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Buyers", (v) => kN(v) + "/s"], ["flood", "Useless requests", (v) => v ? kN(v) + "/s" : "none"], [(c) => c.flood ? c.from : null, "They come from", (v) => kN(v) + " addresses"], ["lim", "A limit for each address", (v) => v ? PER + "/s" : "none"], ["edge", "A filter far out", (v) => v || "none"], ["priv", "Shop and orders", (v) => v ? "cannot be reached from outside" : "are open to all"], ["seg", "Machines inside", (v) => v ? "talk only if they must" : "may all talk"], ["in_", "An intruder", (v) => v ? "is in the shop server" : "is not inside"]], [kFail, ["Shop busy", (M) => M.busy, kPct, true], ["A break-in reaches", (M) => M.reach, (v) => v + " machines", true]]),
    operate: {
      start: { flood: 2e3 },
      rps: [20, 300],
      rate: "Buyers",
      panels: [["flood", "The servers"], ["sift", "Layer by layer"], ["strict", "How strict"], ["inside", "A break-in"], ["doors", "The doors"]],
      segs: [{ k: "flood", t: "Useless requests", o: [[0, "None"], [2e3, "2,000/s"], [6e3, "6,000/s"]] }, { k: "from", t: "They come from", when: (S) => S.flood, o: [[50, "50 addresses"], [5e3, "5,000 addresses"]] }, { k: "lim", t: "A limit for each address", o: [[0, "None"], [1, "5/s"]] }, { k: "edge", t: "A filter far out", o: [["", "None"], ["mild", "Mild"], ["strict", "Strict"]] }, { k: "priv", t: "Shop and orders", o: [[0, "Open to all"], [1, "Not public"]] }, { k: "seg", t: "Machines inside", o: [[0, "All may talk"], [1, "Only who must"]] }],
      why(c, M) {
        if (M.busy >= 1) return c.lim ? `${kN(c.from)} addresses, and each sends only ${(c.flood / c.from).toFixed(1)} a second. **The limit sees nothing wrong**, and ${kN(M.sift.left)} useless requests a second reach the shop.` : `The shop can do ${kN(CAP)} a second. ${kN(M.sift.left)} useless requests take nearly all of that, and **${kPct(M.bad)}** of buyers get nothing.`;
        if (M.wrong > 0.01) return `The flood is gone, but the strict filter also stops **${pc(M.wrong)}** of real buyers. They see a wall and leave.`;
        if (!c.flood) return c.priv ? "Only the load balancer has a public address. Everything else can be reached only by the one in front of it." : "All is well today. But every machine has a public address, and strangers knock on all of them.";
        return `${kN(c.flood - M.sift.left)} of ${kN(c.flood)} useless requests stop before the shop. It is **${kPct(M.busy)}** busy, and buyers notice nothing.`;
      },
      goals: [
        { text: "Stop the flood from **50 addresses** at the door.", test: (c, M) => c.flood >= 2e3 && c.lim === 1 && !c.edge && M.bad < 0.01, win: "Who asks too often has to wait." },
        { text: "Now it comes from **5,000 addresses**. Stop it without losing buyers.", test: (c, M) => c.flood >= 2e3 && c.from >= 5e3 && M.bad < 0.01, win: "It has to be stopped far away from your door." },
        { text: "Let a break-in reach **as few machines** as possible.", test: (c, M) => M.reach <= 2, win: "One lost machine is bad. Twelve are the end." }
      ]
    }
  };
}
