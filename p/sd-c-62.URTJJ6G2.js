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
  kRand,
  kRow,
  kStats
} from "./c.AETAAMWO.js";
import {
  SD_CONCEPTS
} from "./c.FO75J3R7.js";
import "./c.EQSB5CTC.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.heavy.62.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "slos": { "learn": { "idea": ["An **SLI** (service level indicator) measures reliability as users feel it: good events ÷ all events, such as checkout requests answered successfully within 500 ms. An **SLO** (objective) is the target for it over a window: 99.9% over 30 days. An **SLA** (agreement) is a contract with consequences such as refunds, set looser than the SLO so you notice trouble before you owe money.", "100% is the wrong target: users can't tell 99.99% from 100% through their own Wi-Fi, and every nine costs far more. The gap between the SLO and 100% is the **error budget**, 43 minutes a month at 99.9%. Spend it on releases and experiments; when it's gone, slow down and fix reliability.", "Your SLO can't beat your dependencies: services in a row multiply, so three at 99.95% give about 99.85%. Alert on **burn rate**, how fast the budget is being spent, so people are paged for problems that threaten the SLO and not for blips: the Observability concept shows how."], "flow_title": "From measurement to decisions", "flow": [{ "t": "SLI", "d": "good ÷ total, as users feel it" }, { "t": "SLO", "d": "a target over a window" }, { "t": "Error budget", "d": "1 − SLO: room for change" }, { "t": "Policy", "d": "budget gone: slow down, fix" }], "key": [{ "term": "SLI", "means": "A measured ratio of good events to all events, such as successful fast requests." }, { "term": "SLO", "means": "The target for an SLI over a time window, such as 99.9% over 30 days." }, { "term": "SLA", "means": "A contract with customers, with penalties; looser than the internal SLO." }, { "term": "Error budget", "means": "The allowed unreliability, 1 − SLO, spent on change and accidents." }, { "term": "Burn rate", "means": "How fast the budget is being used; 1 means exactly on budget for the window." }, { "term": "Nines", "means": "Shorthand for availability: three nines is 99.9%, about 43 minutes a month of downtime." }], "numbers": ["Per 30 days: **99%** allows 7.2 hours, **99.9%** 43 minutes, **99.95%** 22 minutes, **99.99%** 4.3 minutes.", "Three dependencies at 99.95% in a row: about **99.85%** at best.", "120 minutes of outage in 30 days is about **99.72%**: below a 99.9% SLO, above a 99.5% SLA."], "how_intro": "The three chapters on the left. Press Watch it to replay one.", "how": [{ "title": "Measure what users feel", "text": ["Machine health can look perfect while requests fail.", "Count good requests over total, close to the user."], "sim": "live" }, { "title": "Spend the error budget", "text": ["The gap to 100% is room for change. When it's nearly gone, slow down.", "Check that dependencies allow the SLO at all."], "sim": "live" }, { "title": "SLA versus SLO", "text": ["The contract (SLA) is looser than the team's own target (SLO).", "Missing the SLO triggers action before customers are owed anything."], "sim": "live" }], "choose": [{ "q": "What should the checkout SLI be?", "option": [{ "name": "Average CPU across servers", "grade": "Weak", "text": "Says nothing about whether customers succeed.", "sim": "live" }, { "name": "Share of checkout requests that succeed within 500 ms, at the load balancer", "grade": "Strong", "text": "What customers feel, measured close to them.", "sim": "live" }] }, { "q": "The product manager asks for a 99.999% SLO. Checkout depends on a database and a payment provider at 99.95% each. What do you say?", "option": [{ "name": "Agree: higher is better", "grade": "Weak", "text": "Impossible with these dependencies, and it would freeze all releases.", "sim": "live" }, { "name": "Propose 99.9%, explain the dependency ceiling and what the budget buys", "grade": "Strong", "text": "An honest target that leaves room to ship.", "sim": "live" }] }], "tradeoffs": [{ "choice": "SLO level", "pick": "what users need and dependencies allow", "over": "as many nines as possible", "why": "Each nine costs far more and leaves less room for change." }, { "choice": "Alerting", "pick": "burn-rate alerts on the SLO", "over": "alerts on every error or resource metric", "why": "Pages that matter, fewer false alarms." }], "related": ["payments", "api-metering", "metrics"], "interview": { "when": ['When asked about availability targets, or "how reliable does this need to be?"', "In non-functional requirements at the start of any design."], "say": [{ "weak": "It should be highly available, like 100%.", "strong": "Checkout SLO: 99.9% of requests succeed within 500 ms over 30 days, measured at the load balancer. That's a 43-minute monthly error budget, and with two 99.95% dependencies in the path it's about the highest we can honestly promise." }, { "weak": "Our SLA and SLO are both 99.9%.", "strong": "The SLA in contracts is 99.5% with service credits; our internal SLO is 99.9%, so we act on a missed SLO long before customers are owed anything." }], "traps": ["Promising 100% or five nines without checking dependencies.", "Measuring server uptime instead of user requests.", "Making the SLA equal to the SLO."] }, "check": [{ "q": "About how much outage does a 99.9% SLO allow per 30 days?", "options": ["4 minutes", "43 minutes", "7 hours"], "answer": 1, "why": "0.1% of 43,200 minutes." }, { "q": "Which is the best SLI for a checkout API?", "options": ["CPU usage", "Share of checkout requests succeeding within 500 ms", "Number of servers up"], "answer": 1, "why": "It measures what users experience." }, { "q": "What should a team do when the error budget is nearly spent?", "options": ["Ship faster", "Slow risky releases and prioritise reliability", "Lower the SLI"], "answer": 1, "why": "The budget is the amount of risk you may take." }, { "q": "Two dependencies in a row are 99.95% each. The best availability you can promise is about…", "options": ["99.95%", "99.9%", "99.99%"], "answer": 1, "why": "0.9995² ≈ 0.999." }] }, "sim": [{ "id": "live", "title": "Error budgets, live", "live": "slos", "intro": "Nothing works always. So how often may a shop fail? You will choose a number, turn it into minutes, and then spend those minutes on new versions.", "outro": "The budget made one team slower and then much faster. Now ship as often as you can without using it up.", "step": [{ "from": "users", "to": "lb", "msg": "How good?", "kind": "how it works", "t": "Nobody needs 100 percent", "say": "You decide: 99.9% of all requests must work. This is the goal, the **SLO**. The rest may fail. In a month that is 43 minutes, and those minutes are your **error budget**.", "idea": "Perfect is not a goal. A number is.", "panel": "goal" }, { "from": "users", "to": "lb", "msg": "Spend it", "kind": "insight", "t": "Every new version is a risk", "say": "New versions make the shop better, and one in ten is bad. Then every fifth request fails until it is taken back. With two new versions a week, that costs some budget and leaves some.", "idea": "A budget is there to be spent.", "set": { "ship": 2 }, "panel": "burn" }, { "from": "users", "to": "lb", "msg": "Faster", "kind": "problem", "t": "Ten a week", "say": "Now the team ships ten a week, and an hour passes before a bad one is taken back. The budget is often gone before the month is over. The shop is worse than promised.", "idea": "More change, more mistakes.", "set": { "ship": 10 }, "panel": "burn" }, { "from": "users", "to": "lb", "msg": "Stop", "kind": "solution", "t": "Budget gone, nothing new", "say": "The rule is simple: when the budget is used up, nothing new goes out until it is full again. The team repairs instead. Nobody has to argue about it, because the number decides.", "idea": "It ends the fight between new and stable.", "set": { "stop": 1 }, "panel": "burn" }, { "from": "users", "to": "lb", "msg": "Back sooner", "kind": "improvement", "t": "Five minutes instead of an hour", "say": "The team now spends its time on one thing: a bad version is taken back by itself after five minutes. The same mistakes cost much less.", "idea": "You cannot avoid every mistake. You can make it short.", "set": { "stop": 0, "back": 5 }, "panel": "bad" }, { "from": "users", "to": "lb", "msg": "A few first", "kind": "improvement", "t": "Ten in a hundred", "say": "A new version first goes to one person in ten. If it is bad, nine of ten never see it. Together with taking it back quickly, a bad version costs almost nothing.", "idea": "Short and small.", "set": { "part": 0.1 }, "panel": "bad" }, { "from": "users", "to": "lb", "msg": "Fifty a week", "kind": "impact", "t": "And still within the budget", "say": "Now they ship fifty a week. There are more bad ones than ever, and still a good part of the budget is left. It became safe, so they can be quick.", "idea": "Safety is what makes you fast.", "set": { "ship": 50 }, "panel": "ship" }, { "from": "users", "to": "lb", "msg": "The alarm", "kind": "solution", "t": "Ring when it burns", "say": "A few errors are always there, and nobody has to get up for them. But right now a bad version went to everybody by mistake, and at this speed the budget is empty in a few hours. That is worth an alarm.", "idea": "Not every error is a fire.", "set": { "now": 1, "part": 1 }, "panel": "alarm" }, { "from": "users", "to": "lb", "msg": "One more nine", "kind": "trade-off", "t": "Ten times harder", "say": "99.99% sounds hardly different. But it leaves only four minutes a month. The same shop, just as good as before, now fails its goal. And a phone on a train fails far more often than that anyway.", "idea": "Every nine costs ten times as much as the last.", "set": { "now": 0, "part": 0.1, "goal": 0.9999 }, "panel": "ship" }, { "from": "users", "to": "lb", "msg": "The whole design", "kind": "complete design", "t": "What to remember", "say": "Measure what people feel, choose a number, and turn the rest into a budget. Spend it on new things while there is some. When it is gone, repair. What you promise customers in a contract, the **SLA**, should be a little lower than your own goal.", "idea": "Good enough, on purpose.", "set": { "goal": 0.999 }, "panel": "sum" }] }], "play": { "intro": "Requests pass the load balancer to the checkout API and its database. Push the traffic and see which part limits the success rate.", "rps": 1500, "flow": [{ "name": "Checkout", "share": 1, "path": ["users", "lb", "api", "db"] }], "goal": [{ "text": "Push traffic until the **database** goes past 100%.", "overload": "db", "hold": 2, "win": "Overload spends error budget as fast as an outage does." }, { "text": "Handle **5,000** requests a second with p95 under **200 ms** and under **0.1%** errors: a 99.9% SLO.", "rps": 5e3, "p95": 200, "err": 0.1 }] } } });

// src/js/14-slos.js
{
  let month = function(c, seed, points) {
    const R = kRand(seed), all = (1 - c.goal) * MONTH;
    let used = 0, out = 0, gone = Infinity, bad = 0;
    const P = [[0, 1]], days = 5, per = c.ship / days;
    let owe = 0;
    for (let d = 0; d < 30; d++) {
      used += NOISE * DAY;
      if (d % 7 < 5) {
        owe += per;
        while (owe >= 1 || R() < owe && (owe = 1)) {
          owe--;
          if (c.stop && used >= all) continue;
          out++;
          if (R() < BADREL) {
            bad++;
            used += HURT * c.part * c.back;
          }
        }
      }
      if (used >= all && gone === Infinity) gone = d + 1;
      if (points) P.push([d + 1, 1 - used / all]);
    }
    return { bad: used / MONTH, out, gone, broke: bad, P, left: 1 - used / all };
  }, run = function(c, n, seed, keep = true) {
    let A, B;
    return kPlay({
      n,
      rate: c.rps,
      seed,
      keep,
      look: 8,
      setup(s) {
        A = s.st("old", 30);
        B = s.st("new", 30);
      },
      *make(r, s) {
        const fresh = s.R() < c.part && c.ship, S = c.part < 1 && c.ship ? fresh ? B : A : A, bad = c.now && fresh && s.R() < HURT;
        yield ["go", "u", S.id, RTT / 2];
        yield ["in", S, s.exp(WORK), "u"];
        r.fail = bad ? 1 : 0;
        yield ["back", "u", S.id, RTT / 2, bad ? "fail" : "res"];
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", "Buyers", 0, 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c), two = c.part < 1 && c.ship, sick = c.now ? { state: "over", tag: tight ? "1 in 5 fails" : "1 in 5 fails here" } : {}, L = M.left;
    N.push(kPart("old", "app", two ? tight ? "Old" : "Old version" : "Shop", ...kAt(3.6, two ? -2.4 : -1), two ? {} : sick));
    E.push(["u", "old"]);
    if (two) {
      N.push(kPart("new", "app", tight ? "New" : "New version", ...kAt(3.9, 0.9), Object.assign({ small: 1 }, sick)));
      E.push(["u", "new"]);
    }
    N.push(kPart("bud", "monitor", tight ? "Budget" : "Error budget", ...kAt(7, -1.6), { tag: L < 0 ? "Used up" : tight ? kPct(L) : `${kPct(Math.max(0, L))} left`, state: L < 0 ? "over" : L < 0.3 ? "warm" : "ok" }));
    E.push(["old", "bud", "dash"]);
    if (two) E.push(["new", "bud", "dash"]);
    return { nodes: N, edges: E };
  }, burn = function(c, M) {
    const W0 = 210, H = 78, y = (v) => 6 + (1 - Math.max(-0.25, v)) / 1.25 * (H - 8), x = (d) => d / 30 * W0;
    return `<svg viewBox="0 0 ${W0} ${H + 14}" class="st-plot"><path class="ax" d="M0 ${y(0).toFixed(1)}H${W0}"/><path class="ln" d="M${M.one.P.map(([d, v]) => x(d).toFixed(1) + " " + y(v).toFixed(1)).join("L")}"/><text x="0" y="${H + 12}">day 1</text><text x="${W0}" y="${H + 12}" text-anchor="end">day 30</text></svg>`;
  };
  const DAY = 1440, MONTH = 30 * DAY, BADREL = 0.1, HURT = 0.2, NOISE = 1e-4, RTT = 40, WORK = 30, EXAMPLE = 400;
  const base = { rps: 80, goal: 0.999, ship: 0, back: 60, part: 1, stop: 0, now: 0 };
  const avg = (A, f) => A.reduce((s, a) => s + f(a), 0) / A.length;
  const solve = kKeep((c) => {
    const A = Array.from({ length: 600 }, (_, i) => month(c, 100 + i * 17)), one = month(c, EXAMPLE, true);
    const share = c.now ? HURT * c.part : NOISE, q = run(c, 3e3, 7, false);
    return Object.assign(kStats(q, c.rps), { bad: share, month: avg(A, (a) => a.bad), left: 1 - avg(A, (a) => a.bad) / (1 - c.goal), over: A.filter((a) => a.left < 0).length / A.length, ships: avg(A, (a) => a.out), broke: avg(A, (a) => a.broke), one, mins: (1 - c.goal) * MONTH, empty: c.now ? (1 - c.goal) * MONTH / (HURT * c.part) : Infinity });
  });
  const nine = (v) => +(v * 100).toFixed(3) + "%", mins = (v) => v >= 100 ? (v / 60).toFixed(1) + " hours" : v >= 10 ? Math.round(v) + " min" : v.toFixed(1) + " min", pc = (v) => v > 0 && v < 0.1 ? (v * 100).toFixed(v < 0.01 ? 2 : 1) + "%" : kPct(v);
  const like = (c, o) => solve(Object.assign({}, c, o));
  const PANELS = {
    goal: (c, M) => ["How good is good enough?", kBars([0.99, 0.999, 0.9999].map((g) => [nine(g), (1 - g) * MONTH, mins((1 - g) * MONTH), "", c.goal === g])) + kRow("May fail", "in one month") + kRow("Of 1 million requests", kN((1 - c.goal) * 1e6))],
    burn: (c, M) => ["An example month, day by day", burn(c, M) + kRow("New versions", kN(M.one.out)) + kRow("Bad ones", M.one.broke) + kRow("Budget is gone on", isFinite(M.one.gone) ? "day " + M.one.gone : "no day", isFinite(M.one.gone) ? "bad" : "good")],
    bad: (c, M) => ["One bad version", kRow("Of its people fail", kPct(HURT)) + kRow("Who gets it", c.part < 1 ? `${kPct(c.part)} of people` : "everybody", c.part < 1 ? "good" : "bad") + kRow("Taken back after", c.back + " min", c.back > 30 ? "bad" : "good") + kRow("Costs", mins(HURT * c.part * c.back) + " of budget") + kRow("Budget for a month", mins(M.mins))],
    ship: (c) => ["New versions a week", kBars([2, 10, 50].map((s) => {
      const X = like(c, { ship: s, stop: 0 });
      return [String(s), Math.min(3, 1 - X.left), kPct(1 - X.left) + " used", X.left < 0 ? "bad" : "good", c.ship === s];
    })) + kRow("One bad one costs", mins(HURT * c.part * c.back)) + kRow("Months that go over", kPct(like(c, { stop: 0 }).over))],
    alarm: (c, M) => ["When should it ring?", kRow("A few errors, always", "budget lasts", "good") + kRow("So", "let people sleep") + kRow("Right now fail", pc(M.bad), M.bad > 0.01 ? "bad" : "good") + kRow("Budget is gone in", isFinite(M.empty) ? mins(M.empty) : "never", isFinite(M.empty) ? "bad" : "good") + kRow("So", M.empty < DAY ? "ring now" : isFinite(M.empty) ? "look at it tomorrow" : "nothing to do", M.empty < DAY ? "bad" : "good")],
    sum: (c, M) => ["The whole design", kRow("Goal", nine(c.goal)) + kRow("May fail", mins(M.mins) + " a month") + kRow("New versions", c.ship + " a week", "good") + kRow("Used on average", kPct(1 - M.left), "good") + kRow("When it is gone", "repair, do not ship")]
  };
  SD_LIVE.slos = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    legend: [["fail", "failed"]],
    slow: 8,
    cards: (c, M) => [{ k: "now", t: "Fail right now", v: M.bad, fmt: pc, tone: M.bad > 0.01 ? "bad" : "good" }, { k: "mins", t: "May fail in a month", v: M.mins, fmt: mins, tone: "" }, { k: "left", t: "Left after a month", v: M.left, fmt: (v) => v < 0 ? "nothing" : kPct(v), tone: M.left < 0 ? "bad" : M.left < 0.3 ? "warm" : "good" }, { k: "ships", t: "New versions", v: M.ships, fmt: (v) => `${Math.round(v)} a month`, tone: "" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Requests", (v) => kN(v) + "/s"], ["goal", "The goal", nine], ["ship", "New versions a week"], ["back", "A bad one is taken back after", (v) => v + " min"], ["part", "A new version first goes to", (v) => v < 1 ? kPct(v) + " of people" : "everybody"], ["stop", "When the budget is gone", (v) => v ? "nothing new is shipped" : "shipping goes on"], ["now", "Right now", (v) => v ? "a bad version is out" : "all is well"]], [["Left after a month", (M) => M.left, (v) => v < 0 ? "nothing" : kPct(v)], ["New versions a month", (M) => M.ships, (v) => String(Math.round(v))]]),
    operate: {
      start: { ship: 10 },
      rps: [20, 200],
      rate: "Requests",
      panels: [["burn", "The month"], ["bad", "A bad version"], ["ship", "How many"], ["alarm", "The alarm"]],
      segs: [{ k: "goal", t: "The goal", o: [[0.99, "99%"], [0.999, "99.9%"], [0.9999, "99.99%"]] }, { k: "ship", t: "New versions a week", o: [[2, "2"], [10, "10"], [50, "50"]] }, { k: "back", t: "A bad one is taken back", o: [[60, "After 1 hour"], [5, "After 5 min"]] }, { k: "part", t: "New versions go to", o: [[1, "Everybody"], [0.1, "10% first"]] }, { k: "stop", t: "When the budget is gone", o: [[0, "Go on"], [1, "Ship nothing new"]] }, { k: "now", t: "Right now", o: [[0, "All is well"], [1, "A bad version is out"]] }],
      why(c, M) {
        if (c.now) return `A bad version is out, and **${pc(M.bad)}** of requests fail. At this speed the budget of the whole month is gone in **${mins(M.empty)}**. ${M.empty < DAY ? "Somebody has to get up." : "That can wait until tomorrow."}`;
        return M.left < 0 ? `You may fail for ${mins(M.mins)} a month. ${kN(M.broke)} bad versions cost ${mins(HURT * c.part * c.back)} each. In **${kPct(M.over)}** of all months that is too much.` : `Bad versions still happen, ${M.broke.toFixed(1)} a month. Each costs only ${mins(HURT * c.part * c.back)}, so **${kPct(M.left)}** of the budget is left on average.`;
      },
      goals: [
        { text: "Ship **10** new versions a week, and keep to 99.9%.", test: (c, M) => c.ship === 10 && c.goal === 0.999 && !c.stop && M.left > 0, win: "Small and short mistakes are cheap." },
        { text: "Ship **50** a week, and keep to it.", test: (c, M) => c.ship === 50 && c.goal === 0.999 && !c.stop && M.left > 0, win: "Quick and safe are not opposites." },
        { text: "Now try **99.99%**. What has to give?", test: (c, M) => c.goal === 0.9999 && M.left < 0, win: "The next nine is ten times harder. Does anybody notice it?" }
      ]
    }
  };
}
