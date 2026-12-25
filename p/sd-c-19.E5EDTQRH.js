import "./c.ZXCOIMIP.js";
import {
  SD_LIVE,
  kAt,
  kBars,
  kDiff,
  kDots,
  kFail,
  kKeep,
  kN,
  kPart,
  kPct,
  kPlay,
  kRow,
  kStats
} from "./c.AETAAMWO.js";
import {
  SD_CONCEPTS
} from "./c.FO75J3R7.js";
import "./c.EQSB5CTC.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.heavy.19.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "deployments": { "learn": { "idea": ["Changes cause most incidents, so the deployment strategy decides how bad a bad change can get. **All at once** restarts everything: simple, with downtime. **Rolling** replaces servers in batches: no downtime, little extra capacity, but rolling back is another rollout. **Blue-green** runs two full environments and switches traffic: instant rollback, double capacity during the deploy.", "**Canary** releases send a small share of traffic (1-5%) to the new version, compare its error rate and latency with the old one, and widen in steps or roll back automatically. This limits the **blast radius** of a bad release. **Feature flags** go further, separating deploying code from turning features on.", "Old and new versions run side by side during most strategies, so every change, especially to the database schema and APIs, must be **backward compatible**: expand first, contract later."], "flow_title": "A safe rollout", "flow": [{ "t": "Build once", "d": "the same artefact for every stage" }, { "t": "Canary", "d": "small share, compare metrics" }, { "t": "Widen", "d": "in steps while healthy" }, { "t": "Roll back", "d": "automatically on bad metrics" }], "key": [{ "term": "Rolling deployment", "means": "Replacing instances in batches, keeping the service up." }, { "term": "Blue-green", "means": "Two full environments; traffic switches from one to the other." }, { "term": "Canary", "means": "Sending a small share of traffic to a new version before everyone." }, { "term": "Blast radius", "means": "How many users a bad change can affect." }, { "term": "Expand-contract", "means": "Making schema changes in backward-compatible steps: add, migrate, then remove." }, { "term": "Feature flag", "means": "A switch that turns code paths on or off without deploying." }], "numbers": ["Canary shares of **1-5%** for **5-30 minutes** are common before widening.", "Blue-green needs **2×** capacity during the switch.", "At 10,000 requests a minute, a 5% canary caught in 6 minutes fails about **3,000** requests; all at once, about **150,000**."], "how_intro": "The three chapters on the left. Press Watch it to replay one.", "how": [{ "title": "Canary", "text": ["Expose a few users, compare with the old version, roll back automatically."], "sim": "live" }, { "title": "Blue-green", "text": ["A full second copy; one switch forward, one switch back."], "sim": "live" }, { "title": "Schema changes", "text": ["Old and new code share the database: expand, migrate, contract."], "sim": "live" }], "choose": [{ "q": "A payments service deploys several times a day. Which strategy?", "option": [{ "name": "All at once at night", "grade": "Weak", "text": "Downtime, and a bad release hits everyone.", "sim": "live" }, { "name": "Canary with automated metric comparison and rollback", "grade": "Strong", "text": "Bad releases reach few users and are undone automatically.", "sim": "live" }] }, { "q": "A release must drop a column the old version reads. How?", "option": [{ "name": "Drop it in the same release", "grade": "Weak", "text": "Breaks the old version during the rollout.", "sim": "live" }, { "name": "Stop reading it first; drop it in a later release", "grade": "Strong", "text": "Every step stays backward compatible.", "sim": "live" }] }], "tradeoffs": [{ "choice": "Strategy", "pick": "canary with automated rollback", "over": "all at once", "why": "Limits the blast radius, at the cost of pipeline complexity." }, { "choice": "Rollback speed", "pick": "blue-green", "over": "rolling", "why": "Instant switch back, at double capacity during the deploy." }], "related": ["feature-flags", "payments", "inference-router"], "interview": { "when": ["When asked how changes reach production safely.", "In any discussion of reliability: most incidents are changes."], "say": [{ "weak": "We deploy with CI/CD.", "strong": "Each build is promoted unchanged; production gets a 5% canary for 15 minutes with automated comparison of error rate and p99 against the baseline, then 25%, 50%, 100%; alarms roll back automatically. Schema changes go expand-then-contract so old and new versions can coexist." }], "traps": ["Breaking schema changes during a rolling deploy.", "Canaries with no automated metric check.", "No tested rollback path."] }, "check": [{ "q": "What does a canary limit?", "options": ["Cost", "How many users a bad release affects", "Build time"], "answer": 1, "why": "Only a small share sees the new version at first." }, { "q": "Why is blue-green rollback instant?", "options": ["It's cached", "The old environment is still running; you switch back", "It skips tests"], "answer": 1, "why": "One switch each way." }, { "q": "Why must schema changes be backward compatible?", "options": ["For speed", "Old and new versions share the database during the rollout", "Databases require it"], "answer": 1, "why": "Both versions run at once." }, { "q": "Which strategy causes downtime?", "options": ["Rolling", "All at once", "Canary"], "answer": 1, "why": "Everything restarts together." }] }, "sim": [{ "id": "live", "title": "Deployment strategies, live", "live": "deployments", "intro": "Ten servers run your shop, and today a new version is ready. It has a mistake, but nobody knows that yet. How you bring it in decides how many people find out.", "outro": "A few first, watched by the system, and always a way back. Now a bad version is coming. Let hardly anybody notice.", "step": [{ "from": "users", "to": "lb", "msg": "All at once", "kind": "how it works", "t": "The shop is closed", "say": "You stop all ten servers, copy the new version and start them again. That takes half a minute, and during that time nobody can buy anything.", "idea": "The simplest way closes the door.", "set": { "at": -1 }, "panel": "how" }, { "from": "users", "to": "lb", "msg": "Two by two", "kind": "solution", "t": "Nobody notices", "say": "Now two servers at a time are swapped while eight go on working. After five minutes all are new. In between, old and new run side by side. This is a **rolling** deployment.", "idea": "Change the wheels while the car is moving.", "set": { "how": "roll", "at": 0.4 }, "panel": "how" }, { "from": "users", "to": "lb", "msg": "A mistake", "kind": "problem", "t": "It reaches everyone", "say": "The new version has a mistake: three in ten answers are errors. After five minutes everybody is on it. After ten somebody notices, and going back takes five more.", "idea": "A smooth way in is smooth for mistakes, too.", "set": { "at": 1, "bug": 1 }, "panel": "hurt" }, { "from": "users", "to": "lb", "msg": "A second set", "kind": "improvement", "t": "A way back in seconds", "say": "You set up ten more servers with the new version and switch everybody over in one go. If something is wrong, you switch back in seconds. This is **blue-green**. For that time you pay for twenty servers.", "idea": "Keep the old one until the new one is proven.", "set": { "how": "blue" }, "panel": "hurt" }, { "from": "users", "to": "lb", "msg": "A few first", "kind": "solution", "t": "Five people in a hundred", "say": "Still, everybody met the mistake until it was seen. So only one person in twenty gets the new version at first. If it is bad, few are hurt. If it is good, more follow. This is a **canary**.", "idea": "Let a few find it, not all.", "set": { "how": "can" }, "panel": "hurt" }, { "from": "users", "to": "lb", "msg": "Watch the numbers", "kind": "improvement", "t": "It goes back by itself", "say": "The system compares old and new all the time. After one minute it is plain that the new one is worse, and it switches back without asking anybody. Ten minutes become one.", "idea": "How soon you see it counts as much as how many see it.", "set": { "auto": 1 }, "panel": "watch" }, { "from": "users", "to": "lb", "msg": "The database", "kind": "problem", "t": "It cannot go back", "say": "The new version renames a column. In that moment the old version no longer finds it, and 95 in 100 people are still on the old one. And there is no way back.", "idea": "Programs are swapped. Data stays.", "set": { "bug": 0, "db": "cut" }, "panel": "db" }, { "from": "users", "to": "lb", "msg": "First add, then remove", "kind": "solution", "t": "Room for both", "say": "The new column is added, and the old one stays. Both versions work, and you can go back at any time. Only when nobody uses the old column any more is it removed.", "idea": "Every change must fit the version before it.", "set": { "db": "both" }, "panel": "db" }, { "from": "users", "to": "lb", "msg": "A switch", "kind": "improvement", "t": "Without any deployment", "say": "The new part gets a switch. You bring the program in with the part turned off and turn it on later. If it goes wrong, one click turns it off again within a second. This is a **feature flag**.", "idea": "Bringing it in and turning it on are two things.", "set": { "db": "", "bug": 1, "flag": "off" }, "panel": "flag" }, { "from": "users", "to": "lb", "msg": "The whole design", "kind": "complete design", "t": "What to remember", "say": "Give it to a few, compare, and go back by yourself if it is worse. Keep the database fit for both versions, and give risky parts a switch.", "idea": "Most breakdowns come from changes. Make each one small.", "set": { "flag": 0, "bug": 0 }, "panel": "sum" }] }], "play": { "intro": "The router splits traffic between blue and green. Push the traffic and see which side fills.", "rps": 2e3, "flow": [{ "name": "Blue", "share": 0.9, "path": ["users", "lb", "blue", "db"] }, { "name": "Green (canary)", "share": 0.1, "path": ["users", "lb", "green", "db"] }], "goal": [{ "text": "Push traffic until **blue** goes past 100%.", "overload": "blue", "hold": 2, "win": "During a canary, the old version still carries most of the load: keep it sized." }, { "text": "Handle **6,000** requests a second with p95 under **200 ms** and under **1%** errors.", "rps": 6e3, "p95": 200, "err": 1 }] } } });

// src/js/14-deployments.js
{
  let run = function(c, n, seed, keep = true) {
    let S = [];
    const T = setsOf(c);
    return kPlay({
      n,
      rate: c.rps,
      seed,
      keep,
      look: 9,
      setup(s) {
        S = T.map((t, i) => s.st(t, T.length === 5 ? 2 * W : i && c.how === "can" ? W : N10 * W));
      },
      *make(r, s) {
        yield ["go", "u", "lb", RTT / 2 - 2];
        let i;
        if (T.length === 5) i = Math.floor(s.R() * 5);
        else i = s.R() < share(c) ? 1 : 0;
        const w = isNew(c, i), id = T[i];
        r.fresh = w ? 1 : 0;
        yield ["go", "lb", id, 2];
        if (c.at < 0) {
          r.bad = 1;
        } else {
          yield ["in", S[i], s.exp(WORK), "lb"];
          if (w && c.bug && c.flag !== "off" && s.R() < ERR) r.bad = 1;
          if (!w && c.db === "cut") r.bad = 1;
        }
        const k = r.bad ? "fail" : w ? "cdc" : "res";
        yield ["back", "lb", id, 2, k];
        yield ["back", "u", "lb", RTT / 2 - 2, k];
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", "Buyers", 0, 0), kPart("lb", "lb", tight ? "LB" : "Load balancer", 2.7, 0)], E = [["u", "lb"]], T = setsOf(c);
    if (c.off) return { nodes: N.slice(0, 1), edges: [] };
    if (T.length === 2) {
      const b = c.bug && share(c) && c.flag !== "off";
      N.push(kPart("old", "app", tight ? "Old" : `Old version ×${N10}`, ...kAt(6, -1.6), { n: 5, tag: tight ? "" : kPct(1 - share(c)) + " of people" }), kPart("new", "app", tight ? "New" : `New version ×${c.how === "can" ? 1 : N10}`, ...kAt(6, 2.4), { n: c.how === "can" ? 1 : 5, low: 1, state: b ? "over" : "ok", tag: tight ? "" : kPct(share(c)) + " of people" }));
    } else T.forEach((id, i) => {
      const w = isNew(c, i), bad = w && c.bug && c.flag !== "off";
      N.push(kPart(id, "app", tight ? ["1–2", "3–4", "5–6", "7–8", "9–10"][i] : "Servers " + ["1, 2", "3, 4", "5, 6", "7, 8", "9, 10"][i], ...kAt(7 + i % 2 * 2.8, -3 + i * 1.45), Object.assign({ small: 1, low: i === 4 ? 1 : 0, tag: tight ? "" : c.at < 0 ? i === 4 ? "Restarting" : "" : i === 4 || i === 0 ? w ? "New" : "Old" : "" }, c.at < 0 ? { state: "dead" } : bad ? { state: "over" } : w && c.how === "roll" && share(c) < 1 ? { state: "warm" } : {})));
    });
    T.forEach((id) => E.push(["lb", id]));
    if (c.db) {
      N.push(kPart("db", "sql", "Database", ...kAt(T.length === 2 ? 9.6 : 11, 0.2), { small: 1, state: c.db === "cut" ? "over" : "ok", tag: tight ? "" : c.db === "cut" ? "Name changed" : "Both names" }));
      T.forEach((id) => E.push([id, "db", "dash"]));
    }
    return { nodes: N, edges: E };
  };
  const RTT = 40, WORK = 20, N10 = 10, W = 2, RESTART = 30, SEE = 600, AUTO = 60, SWITCH = 5, FLAG = 1, PART = 0.05, ERR = 0.3, STEP = 60;
  const base = { rps: 300, how: "all", bug: 0, auto: 0, at: 0, db: "", flag: 0 };
  const share = (c) => c.at < 0 ? 0 : c.how === "can" ? c.at ? PART : 0 : c.at, off = (c) => c.bug && c.flag === "off";
  const seen = (c) => c.auto ? AUTO : SEE, back = (c) => c.flag ? FLAG : c.how === "blue" ? SWITCH : c.how === "can" ? SWITCH : c.how === "roll" ? N10 / 2 * STEP : RESTART;
  const harmed = (c) => {
    if (!c.bug) return 0;
    const slow = N10 / 2 * STEP, t = seen(c), top = c.how === "can" ? PART : 1, roll = c.how === "roll", level = roll ? Math.min(1, t / slow) : 1, inn = !roll ? t : t < slow ? t * level / 2 : t - slow / 2;
    const out = c.flag ? FLAG * level : roll ? slow * level * level / 2 : c.how === "all" ? 0 : back(c);
    return c.rps * ERR * top * (inn + out);
  };
  const closed = (c) => c.how === "all" ? RESTART * (c.bug && !c.flag ? 2 : 1) : 0;
  const dbFails = (c) => c.db === "cut" ? 1 - share(c) : 0;
  const failing = (c) => c.at < 0 ? 1 : share(c) * (c.bug && c.flag !== "off" ? ERR : 0) + dbFails(c);
  const setsOf = (c) => c.how === "blue" || c.how === "can" ? ["old", "new"] : ["s0", "s1", "s2", "s3", "s4"];
  const isNew = (c, i) => c.how === "can" || c.how === "blue" ? i === 1 : (i + 1) / 5 <= share(c) + 1e-9;
  const solve = kKeep((c) => Object.assign(kStats(run(c, 9e3, 7, false), c.rps), { bad: failing(c), fresh: share(c), hurt: harmed(c), closed: closed(c), n: c.how === "blue" ? 2 * N10 : c.how === "can" ? N10 + 1 : N10 }));
  const like = (c, o) => solve(Object.assign({}, c, o)), sec = (v) => !v ? "never" : v >= 120 ? (v / 60).toFixed(v % 60 ? 1 : 0) + " min" : v + " s", ways = [["At once", "all"], ["Two by two", "roll"], ["A second set", "blue"], ["5% first", "can"]];
  const PANELS = {
    how: (c) => ["Bringing it in", kRow("Servers", N10) + kRow("Shop is closed", sec(closed(Object.assign({}, c, { bug: 0 }))), c.how === "all" ? "bad" : "good") + kRow("It takes", c.how === "roll" ? sec(N10 / 2 * STEP) : c.how === "all" ? sec(RESTART) : c.how === "blue" ? "one switch" : "step by step") + kRow("Old and new together", c.how === "all" || c.how === "blue" ? "no" : "yes, for a while") + kRow("Going back takes", sec(back(c)), back(c) > 60 ? "bad" : "good")],
    hurt: (c) => ["Errors until it is gone", kBars(ways.map(([t, h]) => {
      const v = harmed(Object.assign({}, c, { how: h, bug: 1 }));
      return [t, v, kN(v), v > 1e4 ? "bad" : "good", c.how === h];
    })) + kRow("New version fails", "3 in 10") + kRow("Seen after", c.auto ? sec(AUTO) + ", by itself" : sec(SEE) + ", by people", c.auto ? "good" : "bad") + kRow("Going back takes", sec(back(c)), back(c) > 60 ? "bad" : "good")],
    watch: (c, M) => ["Old against new", kBars([["Old version", 1e-3, "none fail", "good"], ["New version", c.bug ? ERR : 1e-3, c.bug ? "30% fail" : "none fail", c.bug ? "bad" : "good"]]) + kRow("Answers a minute, new", kN(c.rps * share(c) * 60)) + kRow("Errors a minute, new", kN(c.rps * share(c) * 60 * (c.bug ? ERR : 0)), c.bug ? "bad" : "good") + kRow("Goes back after", sec(seen(c)), c.auto ? "good" : "bad") + kRow("Errors in all", kN(harmed(c)), harmed(c) > 1e3 ? "bad" : "good")],
    db: (c, M) => ["“name” becomes “full name”", kRow("Old version writes", "“name”") + kRow("New version writes", "“full name”") + kRow("Database has", c.db === "cut" ? "only “full name”" : c.db === "both" ? "both" : "only “name”", c.db === "cut" ? "bad" : "good") + kRow("Old version", c.db === "cut" ? "fails" : "works", c.db === "cut" ? "bad" : "good") + kRow("Going back", c.db === "cut" ? "not possible" : "possible", c.db === "cut" ? "bad" : "good") + kRow("Remove “name”", "a week later")],
    flag: (c) => ["Switch it off", kBars([["Bring old one back", N10 / 2 * STEP, sec(N10 / 2 * STEP), "bad", !c.flag], ["Turn the switch", FLAG, sec(FLAG), "good", !!c.flag]]) + kRow("New part is", c.flag === "off" ? "off" : "on", c.flag === "off" ? "good" : "") + kRow("New version", "stays in place") + kRow("Requests that fail", kPct(failing(c)), failing(c) > 1e-3 ? "bad" : "good")],
    sum: (c) => ["The whole design", kRow("First", "5% of people") + kRow("Watch", "old against new") + kRow("Worse?", "back by itself") + kRow("Database", "must fit both") + kRow("Risky parts", "have a switch") + kRow("Errors, at worst", kN(harmed(Object.assign({}, c, { bug: 1, how: "can", auto: 1, flag: 0 }))), "good")]
  };
  SD_LIVE.deployments = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    legend: [["cdc", "answer of the new version"], ["fail", "an error"]],
    slow: 8,
    cards: (c, M) => [{ k: "fresh", t: "On the new version", v: M.fresh, fmt: kPct, tone: "" }, { k: "bad", t: "Requests that fail", v: M.bad, fmt: kPct, tone: M.bad > 1e-3 ? "bad" : "good" }, { k: "hurt", t: "Errors in all", v: M.hurt, fmt: (v) => v < 1 ? "none" : kN(v), tone: M.hurt > 1e3 ? "bad" : "good" }, { k: "n", t: "Servers", v: M.n, fmt: (v) => String(Math.round(v)), tone: M.n > 12 ? "warm" : "" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Requests", (v) => kN(v) + "/s"], ["how", "It comes in", (v) => ({ all: "all at once", roll: "two servers at a time", blue: "by a switch to a second set", can: "to 5% of people first" })[v]], ["at", "So far", (v) => v < 0 ? "servers restart" : v === 0 ? "not begun" : v < 1 ? "in the middle" : "done"], ["bug", "New version", (v) => v ? "has a mistake" : "works"], ["auto", "It is watched", (v) => v ? "by the system" : "by people"], ["db", "The column", (v) => ({ "": "has its old name", cut: "was renamed", both: "has both names" })[v]], ["flag", "A switch", (v) => v === "off" ? "is off" : v ? "is on" : "is missing"]], [kFail, ["Errors in all", (M) => M.hurt, kN, true], ["Servers", (M) => M.n, String, true]]),
    operate: {
      start: { how: "roll", bug: 1, at: 1 },
      rps: [50, 500],
      rate: "Requests",
      panels: [["hurt", "Who is hurt"], ["watch", "Old and new"], ["how", "Way in"], ["db", "Database"]],
      segs: [{ k: "how", t: "It comes in", o: [["all", "All at once"], ["roll", "Two by two"], ["blue", "A second set"], ["can", "5% first"]] }, { k: "auto", t: "It is watched", o: [[0, "By people"], [1, "By the system"]] }, { k: "bug", t: "New version", o: [[1, "Has a mistake"], [0, "Works"]] }, { k: "db", t: "A column", o: [["", "Stays"], ["cut", "Is renamed"], ["both", "Has both names"]] }],
      fix(c) {
        c.at = c.how === "roll" && c.db === "cut" ? 0.4 : 1;
        c.flag = 0;
        return c;
      },
      why(c, M) {
        if (c.db === "cut" && M.bad > 0.3) return `The column has its new name, but **${kPct(1 - M.fresh)}** of requests still meet the old version. It looks for the old name and fails.`;
        if (!c.bug) return `The new version works. ${c.how === "all" ? `But the shop was closed for ${sec(RESTART)}.` : "Nobody noticed anything."}`;
        return `**${kPct(M.fresh)}** of people are on the new version, and three in ten of its answers are errors. It is seen after ${sec(seen(c))} and gone ${sec(back(c))} later. Until then **${kN(M.hurt)}** requests fail.`;
      },
      goals: [
        { text: "The new version is bad. Keep it **under 10,000** failed requests, at 300 a second or more.", test: (c, M) => c.bug === 1 && c.rps >= 300 && M.hurt < 1e4, win: "Few people see it, or it does not stay long." },
        { text: "Now **under 500**.", test: (c, M) => c.bug === 1 && c.rps >= 300 && M.hurt < 500, win: "Few people, and not for long." },
        { text: "**Rename a column** on the way and let nobody fail because of it.", test: (c, M) => c.db === "both", win: "First add, then move, then remove." }
      ]
    }
  };
}
