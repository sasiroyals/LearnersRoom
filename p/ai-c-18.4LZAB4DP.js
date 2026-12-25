import {
  AI_ML,
  aiMl
} from "./c.EONXFYIN.js";
import {
  kaiStops
} from "./c.FV2NMHJ2.js";
import "./c.Z4ILZ6UX.js";
import {
  SD_CONCEPTS,
  SD_LIVE,
  kAt,
  kBars,
  kDiff,
  kDots,
  kKeep,
  kLoad,
  kMs,
  kN,
  kPart,
  kPct,
  kRow
} from "./c.4JNFNT6X.js";
import "./c.MDPNK7B2.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.ai.heavy.18.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "ml-platforms": { "learn": { "idea": ["Real-time models live inside someone else's latency budget. The model itself is a few milliseconds; the **features** are the hard part. Compute aggregates once, as events stream in, and serve them from an **online feature store** in milliseconds, instead of querying a database on every request.", "Training reads features from an offline store; serving reads them online. If the two are built by different code, they drift apart: **training-serving skew**. One feature definition feeding both stores removes the second copy of the logic.", "Labels can take weeks (chargebacks take about 30 days). So a new model runs in **shadow** first: it scores live traffic, decides nothing, and its score distribution is compared with the current model's. Then a canary, then everyone, with the model registry recording which version decided what."], "flow_title": "One payment", "flow": [{ "t": "Event", "d": "every payment updates the running totals" }, { "t": "Features", "d": "one read from the online store, about 3 ms" }, { "t": "Score", "d": "live model decides; candidate scores in shadow" }, { "t": "Compare", "d": "score distributions now, labels in 30 days" }], "key": [{ "term": "Feature", "means": "A number the model uses, such as the card's spending in the last hour." }, { "term": "Online feature store", "means": "A fast key-value store holding each entity's latest features for serving." }, { "term": "Offline store", "means": "Historical feature tables, joined with labels, used for training." }, { "term": "Training-serving skew", "means": "Features computed differently in training and in production." }, { "term": "Shadow mode", "means": "A new model scores live traffic, but its decisions are only logged." }], "numbers": ["Features from the database: p99 about **44 ms** and **20,000** queries a second against a database that handles **5,000**. From the online store: about **7 ms**.", "A broken model found by labels after 30 days: about **5.2 billion** payments decided if rolled out to everyone, **259 million** as a 5% canary.", "Found by comparing score distributions: about **360,000** payments as a 5% canary, **none** in shadow."], "how_intro": "The chapters on the left, explained. Press Watch it to replay one.", "how": [{ "title": "Feature store", "text": ["Compute once, as events arrive.", "Read in milliseconds."], "sim": "live" }, { "title": "Skew", "text": ["One feature definition.", "Both stores built from it."], "sim": "live" }, { "title": "Shadow", "text": ["Score, decide nothing.", "Compare distributions before labels arrive."], "sim": "live" }], "choose": [{ "q": "The fraud model needs last-hour spending per card. Where does it come from?", "option": [{ "name": "A stream processor updates it per payment into an online feature store", "grade": "Strong", "text": "Fresh within seconds, one read at score time.", "sim": "live" }, { "name": "Query the payments database on every score", "grade": "Weak", "text": "Four times what the database handles in the lab." }] }, { "q": "v2 passed offline tests. How does it go live?", "option": [{ "name": "Shadow, compare score distributions with v1, then a canary", "grade": "Strong", "text": "Problems show within an hour, before anyone is affected.", "sim": "live" }, { "name": "To everyone, then watch fraud labels", "grade": "Weak", "text": "Labels arrive in about 30 days." }] }], "tradeoffs": [{ "choice": "Aggregates", "pick": "Computed on the stream", "over": "Computed per request", "why": "Once per payment instead of 10 queries per score." }, { "choice": "Feature code", "pick": "One definition for both stores", "over": "Separate training and serving code", "why": "Two copies drift: amounts in pounds and in pence." }, { "choice": "Rollout", "pick": "Shadow, canary, everyone", "over": "Everyone", "why": "Labels are 30 days late." }], "related": ["fraud-check"], "interview": { "intro": "Show that serving a model is a data platform problem: fresh features, one definition, and safe rollout without labels.", "when": ["Fraud, ranking, pricing or recommendation systems.", "Asked to design an ML platform or a feature store.", "Asked how to deploy a new model version safely."], "say": [{ "weak": "The model service queries the database for the features it needs.", "strong": "A stream processor computes the aggregates per event into an online feature store; scoring is one 3 ms read plus a 2 ms model, well inside the 100 ms budget." }, { "weak": "We A/B test the new model and check fraud rates.", "strong": "Fraud labels take a month, so v2 runs in shadow first and we compare its score distribution with v1's on the same payments; then a canary." }], "traps": ["Computing features per request from the source database.", "Separate feature code for training and serving.", "Waiting for labels to find a broken model."] }, "check": [{ "q": "Why compute spending aggregates on the event stream?", "options": ["It is more accurate", "Once per payment instead of 10 database queries per score", "Streams are cheaper than databases"], "answer": 1, "why": "20,000 queries a second overloaded the lab's database." }, { "q": "What causes training-serving skew?", "options": ["Too little data", "Features computed by different code in training and serving", "A slow model"], "answer": 1, "why": "Pounds in training, pence in serving." }, { "q": "Fraud labels arrive after about 30 days. How do you catch a broken model sooner?", "options": ["Wait", "Run it in shadow and compare its scores with the current model's", "Retrain daily"], "answer": 1, "why": "Within about an hour in the lab, with no payment decided by it." }, { "q": "In shadow mode, what does the new model do?", "options": ["Decides 5% of payments", "Scores every payment, decides none", "Only runs offline"], "answer": 1, "why": "Its scores are logged and compared." }] }, "sim": [{ "id": "live", "title": "Fraud or not, in a blink, live", "live": "ml-platforms", "intro": "Somebody holds a card to a reader. In a tenth of a second your bank has to say yes or no. A small model decides that, and it is quick. What is slow is everything it wants to know about the card first.", "outro": "Sums that are kept up to date, one recipe for teaching and deciding, and a new model that watches first. Now it is your bank.", "step": [{ "from": "card", "to": "auth", "msg": "One payment", "kind": "how it works", "t": "Two milliseconds to decide, forty to find out", "say": "A payment comes in, and the model wants to know: **how much did this card spend in the last hour**, the last day, the last month? The database adds that up from all payments. That takes 40 milliseconds. The model then needs two.", "idea": "It thinks quickly and asks slowly.", "panel": "sums" }, { "from": "card", "to": "auth", "msg": "Two thousand", "kind": "problem", "t": "The database cannot add so much", "say": "Now it is Saturday, and **2,000 payments** come each second. Ten sums for each make 20,000 a second, and the database can do 5,000. The answers come too late. So the payments go through, and nobody has looked at them.", "idea": "The doorman is still looking through his files.", "set": { "rps": 2e3 }, "panel": "load" }, { "from": "card", "to": "auth", "msg": "At night", "kind": "improvement", "t": "Quick, but from yesterday", "say": "So all sums are made **once a night** and laid out ready. Now a look takes three milliseconds. But this card was stolen at two in the afternoon and has been used forty times since. The sum from last night says: a quiet card.", "idea": "Quick and sure, about yesterday.", "set": { "src": "nightly" }, "panel": "night" }, { "from": "card", "to": "auth", "msg": "As it happens", "kind": "solution", "t": "Each payment is added at once", "say": "Now **each payment is an event**, too. A small program reads them and adds each to the sums of its card, at once. A look still takes three milliseconds, but what you see is only seconds old. Forty payments in one hour stand out now.", "idea": "Write it down when it happens, not when somebody asks.", "set": { "src": "stream" }, "panel": "live" }, { "from": "card", "to": "auth", "msg": "Model 2", "kind": "problem", "t": "Everybody seems to be rich", "say": "Your team has taught a better model, and all tests were fine. So it takes over. But it was **taught in pounds**, and now it gets pence. To it, every card has just spent 41,200. It thinks that is quite normal, and lets almost everything through.", "idea": "The same number, and not the same thing.", "set": { "v2": "all", "skew": 1 }, "panel": "skew" }, { "from": "card", "to": "auth", "msg": "Thirty days", "kind": "impact", "t": "The proof comes in a month", "say": "There is no error. When do you notice? When people see **a strange payment on their bill**, and call. That takes about 30 days. By then the wrong model has decided five billion payments.", "idea": "You drive, and the windscreen shows last month.", "panel": "late" }, { "from": "card", "to": "auth", "msg": "In the shadow", "kind": "solution", "t": "It says something, and nobody acts on it", "say": "So take it back, and let model 2 **only watch**. It gets every payment, too, and what it says is written down. Model 1 goes on deciding. After an hour you lay both side by side, and see at once that something is wrong. Nobody has lost a penny.", "idea": "A learner driver, with the engine off.", "set": { "v2": "shadow" }, "panel": "shadow" }, { "from": "card", "to": "auth", "msg": "One recipe", "kind": "improvement", "t": "The same sum for teaching and deciding", "say": "The mistake was that **two people had written the same sum**, one for teaching and one for deciding. Now it is written once, and both use it. Model 2 looks fine in the shadow, so it may decide five payments in a hundred, and then more.", "idea": "What is written twice will differ one day.", "set": { "skew": 0, "v2": "some" }, "panel": "one" }, { "from": "card", "to": "auth", "msg": "All of it?", "kind": "trade-off", "t": "Not for one small model", "say": "All that is **a lot of machinery**, and people have to look after it. If your model decides once a day whom to write to, a table is enough. It pays when things must be fresh, or when many teams need the same sums. The shadow always pays.", "idea": "Buy the kitchen when you cook every day.", "panel": "need" }, { "from": "card", "to": "auth", "msg": "All together", "kind": "complete design", "t": "The complete design", "say": "Sums that are **kept up to date**, one recipe for teaching and deciding, and a new model that watches before it decides. Each payment is checked in 7 milliseconds.", "idea": "The model is two of them. The rest is good housekeeping.", "set": { "v2": "all" }, "panel": "sum" }] }], "play": { "intro": "The scoring path at 2,000 card payments a second. Each scorer CPU instance handles about 2,000 scores a second (an assumption, like the lab's); feature reads hit the online store. Grow the traffic toward a holiday peak: what runs out first?", "rps": 2e3, "flow": [{ "name": "Payments", "share": 1, "path": ["card", "auth", "scorer", "fstore"] }], "node": [{ "id": "auth", "n": 1 }, { "id": "scorer", "n": 2, "cap": 2e3, "ms": 2 }, { "id": "fstore", "n": 1 }], "goal": [{ "text": "Push traffic until the **scorer** goes past 100%.", "overload": "scorer", "hold": 2 }, { "text": "Score a holiday peak of **10,000** payments a second with under **1%** errors.", "rps": 1e4, "err": 1, "win": "About 7 scorer instances and 5 payment-service instances; one feature store instance is still mostly idle." }, { "text": "At **8,000** a second, **kill a server** and keep errors under **1%**.", "rps": 8e3, "killed": true, "err": 1 }] } } });

// src/js/14-ml-platforms.js
{
  let run = function(c, n, seed, keep = true) {
    const M = solve(c), z = keep ? thin(c) : 1, src = c.src === "db" ? "db" : "fs", fetch = c.src === "db" ? AI_ML.dbq : AI_ML.store;
    let end = 0;
    const q = kaiStops({ n, rate: c.rps / z, seed, keep, look: 12, front: ["u", "app"], seats: { db: M.stuck ? Math.max(3, Math.round(AI_ML.dbCap / AI_ML.agg / z * AI_ML.dbq / 1e3)) : 1e6 }, stops: (s, r) => {
      const two = s.R() < M.share;
      r.end = c.skew && two ? "fail" : "res";
      return [[src, fetch / 1e3, 0], ...c.v2 === "shadow" ? [[["m1", AI_ML.model / 1e3, 0], ["m2", AI_ML.model / 1e3, 0]]] : [[two ? "m2" : "m1", AI_ML.model / 1e3, 0]]];
    } });
    if (keep && c.src === "stream") q.slice().forEach((r) => {
      if (r.bg || !isFinite(r.t3)) return;
      const t = r.t0, L = [["u", "ev"], ["ev", "sum"], ["sum", "fs"]].map(([a, b], i) => [0, a, b, t + i * 13, t + i * 13 + 13, "cdc", false]);
      end = t + 40;
      q.push({ t0: t, t3: end, show: end, bg: 1, leg: L });
    });
    return q.sort((a, b) => a.t0 - b.t0);
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", "Card payments", ...kAt(0, 0))], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c), v2 = c.v2 !== "none";
    N.push(kPart("app", "app", tight ? "Checks" : "Fraud check", ...kAt(3.1, 0), { tag: M.stuck ? "too late" : "" }), kPart("m1", "gpu", v2 ? "Model 1" : "The model", ...kAt(6.9, 0), { small: 1, tag: c.v2 === "all" ? "retired" : v2 ? "decides" : "" }));
    E.push(["u", "app"], ["app", "m1"]);
    if (c.src === "db") {
      N.push(kPart("db", "sql", "Database", ...kAt(3.7, -2.7), kLoad(M.use)));
      E.push(["app", "db"]);
    } else {
      N.push(kPart("fs", "cache", tight ? "Sums" : "Ready sums", ...kAt(4.2, -2.7), { tag: c.src === "nightly" ? "from last night" : "seconds old", state: c.src === "nightly" ? "warm" : "ok" }));
      E.push(["app", "fs"]);
    }
    if (c.src === "stream") {
      N.push(kPart("ev", "queue", "Events", ...kAt(-0.5, -2.7), { small: 1 }), kPart("sum", "stream", tight ? "Adds" : "Adds up", ...kAt(1.8, -2.7), { small: 1 }));
      E.push(["u", "ev"], ["ev", "sum"], ["sum", "fs"]);
    }
    if (v2) {
      N.push(kPart("m2", "gpu", "Model 2", ...kAt(6.9, 2.5), { small: 1, low: 1, tag: c.v2 === "shadow" ? "only watches" : c.v2 === "all" ? "decides all" : "decides 5%", state: c.skew ? c.v2 === "shadow" ? "warm" : "over" : "ok" }));
      E.push(["app", "m2"]);
    }
    return { nodes: N, edges: E };
  };
  const FRAUD = 1e-3, OLD = 0.45, SEES = 0.8, SKEW = 0.3;
  const base = { rps: 400, src: "db", v2: "none", skew: 0 };
  const solve = kKeep((c) => {
    const roll = c.v2 === "all" ? "all" : c.v2 === "some" ? "canary" : "shadow", A = aiMl(c.src, roll, c.v2 === "shadow" || c.v2 === "some" ? "dist" : "labels", c.rps), use = A.dbLoad / AI_ML.dbCap, share = c.v2 === "all" ? 1 : c.v2 === "some" ? 0.05 : 0;
    const one = c.src === "nightly" ? OLD : SEES, caught = one * (1 - share) + share * (c.skew ? SKEW : c.src === "nightly" ? OLD : 0.88), wrong = c.skew ? A.bad * (c.v2 === "none" ? 0 : 1) : 0;
    const o = { A, use, busy: use, caught, share, wrong, seen: c.v2 !== "none" && c.skew ? A.catchH : 0, time: A.p99 / (1 - Math.min(0.9, use * use * 0.5)), missed: c.rps * 86400 * FRAUD * (1 - caught), bad: 0 };
    return use >= 1 ? Object.assign(o, { stuck: true, come: c.rps, out: AI_ML.dbCap / AI_ML.agg, time: Infinity }) : o;
  });
  const thin = (c) => Math.max(1, Math.round(c.rps / (c.src === "db" ? 100 : 200)));
  const like = (c, o) => solve(Object.assign({}, c, o)), long = (h) => h >= 24 ? Math.round(h / 24) + " days" : h + (h === 1 ? " hour" : " hours"), big = (v) => v >= 1e9 ? (v / 1e9).toFixed(1) + " billion" : v >= 1e6 ? Math.round(v / 1e6) + " million" : kN(v);
  const PANELS = {
    sums: (c, M) => ["What the model wants to know", kRow("This payment", "£80 in Leeds") + kRow("In the last hour", "3 payments, £120") + kRow("In the last month", "£900") + kRow("And", "27 numbers more") + kRow("It decides in", AI_ML.model + " ms", "good") + kRow("To add up the rest", AI_ML.dbq + " ms", "warm") + kRow("It may take", AI_ML.budget + " ms")],
    load: (c, M) => ["Added up each time", kRow("Payments", kN(c.rps) + "/s") + kRow("Sums for each", String(AI_ML.agg)) + kBars([["Asked for", M.A.dbLoad, kN(M.A.dbLoad) + "/s", M.use >= 1 ? "bad" : ""], ["It can do", AI_ML.dbCap, kN(AI_ML.dbCap) + "/s", "good"]]) + kRow("An answer", M.stuck ? "comes too late" : "in " + kMs(M.time), M.stuck ? "bad" : "good") + kRow("A payment", M.stuck ? "goes through unseen" : "is checked", M.stuck ? "bad" : "good")],
    night: (c, M) => ["Sums from last night", kRow("To look them up", AI_ML.store + " ms", "good") + kRow("Stolen today", "at 2 o’clock") + kRow("Used since then", "40 times", "bad") + kRow("The sum says", c.src === "nightly" ? "“a quiet card”" : "“40 in an hour”", c.src === "nightly" ? "bad" : "good") + kRow("Frauds caught", kPct(M.caught), M.caught < 0.6 ? "bad" : "good")],
    live: (c, M) => ["Added up as it happens", kBars([["Each time anew", 40, "40 ms", "bad", c.src === "db"], ["Ready made", 3, "3 ms", "good", c.src === "stream"]]) + kRow("One payment is", "added once") + kRow("And read", "as often as you like") + kRow("How old?", "some seconds", "good") + kRow("Frauds caught", kPct(M.caught), "good") + kRow("All in all", kMs(M.time), "good")],
    skew: (c, M) => ["The same number?", kRow("When it was taught", "412 pounds") + kRow("Now it gets", c.skew ? "41,200 pence" : "412 pounds", c.skew ? "bad" : "good") + kRow("So it thinks", c.skew ? "everybody is rich" : "what it learned", c.skew ? "bad" : "good") + kRow("Its old tests", "all fine", "warm") + kRow("Errors", "none", "warm") + kRow("Frauds caught", kPct(M.caught), M.caught < 0.6 ? "bad" : "good")],
    late: (c, M) => ["When do you find out?", kRow("Somebody sees a", "strange payment") + kRow("Calls the bank", "after weeks") + kRow("You know it", "after 30 days", "bad") + kRow("Until then, decided", "") + kRow("by the wrong model", big(AI_ML.labels * 86400 * c.rps), "bad") + kRow("Waiting for it", "is no plan", "warm")],
    shadow: (c, M) => ["It only watches", kRow("Both get", "the same payment") + kRow("Model 1", "decides", "good") + kRow("Model 2", "is written down") + kBars([["Model 1", SEES, kN(c.rps * 3600 * FRAUD * SEES), "good"], ["Model 2", c.skew ? SKEW : 0.88, kN(c.rps * 3600 * FRAUD * (c.skew ? SKEW : 0.88)), c.skew ? "bad" : "good"]]) + kRow("Shown", "said no in an hour") + kRow("Decided wrongly", M.wrong ? big(M.wrong) : "none", M.wrong ? "bad" : "good")],
    one: (c, M) => ["One recipe for both", kRow("“Spent in an hour”", "written once", "good") + kRow("For teaching", "the same recipe") + kRow("For deciding", "the same recipe") + kRow("Pounds or pence?", "cannot differ", "good") + kRow("Model 2 gets", "5% first") + kRow("Frauds caught", kPct(M.caught), "good")],
    need: () => ["Do you need all this?", kRow("One model, once a day", "a table is enough", "good") + kRow("Must be fresh?", "then as it happens") + kRow("Five teams, ten models", "one place for sums", "good") + kRow("It costs", "people to look after it", "warm") + kRow("Start with", "the shadow, always", "good")],
    sum: (c, M) => ["The whole design", kRow("Payments", kN(c.rps) + "/s") + kRow("Checked in", kMs(M.time), "good") + kRow("Sums", "some seconds old", "good") + kRow("Frauds caught", kPct(M.caught), "good") + kRow("A new model", "watches first", "good") + kRow("Wrong ones seen", "in an hour", "good")]
  };
  SD_LIVE["ml-platforms"] = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    slow: 20,
    thin,
    legend: [["up", "asks a part"], ["cdc", "an event"]],
    warm: () => 300,
    cards: (c, M) => [{ k: "time", t: "Checked in", v: M.time, fmt: (v) => isFinite(v) ? kMs(v) : "too late", tone: !isFinite(M.time) || M.time > 100 ? "bad" : "good" }, { k: "caught", t: "Frauds caught", v: M.stuck ? 0 : M.caught, fmt: (v) => v ? kPct(v) : "none", tone: M.stuck || M.caught < 0.6 ? "bad" : M.caught < 0.75 ? "warm" : "good" }, { k: "busy", t: "Database", v: M.use, fmt: (v) => v ? kPct(v) + " busy" : "is not asked", tone: M.use >= 1 ? "bad" : "good" }, { k: "wrong", t: "Wrongly decided", v: M.wrong, fmt: (v) => v ? big(v) : "none", tone: M.wrong ? "bad" : "good" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Payments", (v) => kN(v) + "/s"], ["src", "The sums", (v) => ({ db: "are added up each time", nightly: "are from last night", stream: "are kept up to date" })[v]], ["v2", "Model 2", (v) => ({ none: "is not there", all: "decides everything", shadow: "only watches", some: "decides 5 in 100" })[v]], ["skew", "It gets", (v) => v ? "pence for pounds" : "what it was taught with"]], [["Checked in", (M) => M.stuck ? null : M.time, kMs, true], ["Frauds caught", (M) => M.stuck ? 0 : M.caught, kPct, false], ["Wrongly decided", (M) => M.wrong, (v) => v ? big(v) : "none", true]]),
    operate: {
      start: { rps: 1e3 },
      rps: [100, 5e3],
      rate: "Payments",
      panels: [["load", "The database"], ["live", "The sums"], ["skew", "The new model"], ["late", "The proof"]],
      segs: [{ k: "src", t: "The sums", o: [["db", "Added up each time"], ["nightly", "From last night"], ["stream", "Kept up to date"]] }, { k: "v2", t: "Model 2", o: [["none", "Not there"], ["shadow", "Only watches"], ["some", "Decides 5%"], ["all", "Decides all"]] }, { k: "skew", t: "It gets", when: (S) => S.v2 !== "none", o: [[0, "The right numbers"], [1, "Pence for pounds"]] }],
      why(c, M) {
        if (M.stuck) return `Each payment needs ${AI_ML.agg} sums, so the database is asked **${kN(M.A.dbLoad)} times a second**. It can do ${kN(AI_ML.dbCap)}. The answers come too late to stop anything.`;
        if (M.wrong) return `Model 2 gets pence and thinks they are pounds. ${c.v2 === "all" ? "It decides everything, and the proof comes after 30 days" : "It decides 5 in 100, and its marks look odd after an hour"}. By then **${big(M.wrong)}** payments were decided wrongly.`;
        if (c.skew) return `Model 2 is wrong, but it **only watches**. After an hour its scores look odd beside those of model 1, and no payment was touched.`;
        if (c.src === "nightly") return `The check is quick. But the sums are from last night, so a card that was stolen today **looks quiet**. Only ${kPct(M.caught)} of the frauds are caught.`;
        return `The check takes **${kMs(M.time)}**, with ${c.src === "db" ? `the database ${kPct(M.use)} busy` : "sums that are seconds old"}. ${kPct(M.caught)} of the frauds are caught.`;
      },
      goals: [
        { text: "Check **2,000 payments** a second, and catch at least **3 in 4** frauds.", test: (c, M) => c.rps >= 1960 && !M.stuck && M.caught >= 0.75, win: "Add it up once, when it happens, and read it as often as you like." },
        { text: "Model 2 gets **the wrong numbers**. Find out **without harm**.", test: (c, M) => c.skew && c.v2 === "shadow" && !M.stuck && !M.wrong && M.caught >= 0.75, win: "It may say what it likes, as long as nobody acts on it." },
        { text: "Repair it, and let **model 2 decide**.", test: (c, M) => !c.skew && c.v2 === "all" && !M.stuck && M.caught >= 0.85, win: "Now it has earned it." }
      ]
    }
  };
}
