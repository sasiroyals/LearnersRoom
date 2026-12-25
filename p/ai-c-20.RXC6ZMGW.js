import {
  kaiEach,
  kaiLoad,
  kaiMonth,
  kaiPer,
  kaiSec,
  kaiTalk,
  kaiUsd
} from "./c.6LWOTPDQ.js";
import "./c.IP2AQQSF.js";
import {
  SD_LIVE,
  aiServe,
  kAt,
  kBars,
  kDiff,
  kDots,
  kKeep,
  kLoad,
  kPart,
  kPct,
  kRow
} from "./c.ZRJI6443.js";
import {
  SD_CONCEPTS
} from "./c.FO75J3R7.js";
import "./c.MDPNK7B2.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.ai.heavy.20.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "model-routing": { "learn": { "idea": ["Requests are not equally hard. A small model answers most of them as well as a big one; the big one is needed for a minority. **Routing** sends each request to the cheapest model that answers it well.", "A **router** decides before answering, with a small classifier or rules (about 6 ms). A **cascade** answers with the small model first and escalates when a check fails: no router to train, but escalated requests pay for both models and wait for the whole small answer.", "Every routing decision can be wrong in two ways: an easy request sent big wastes money, a hard request sent small comes back wrong. Measure on labelled real traffic, keep checking a sample of live traffic against both models, and send high-stakes requests big."], "flow_title": "One routed request", "flow": [{ "t": "Classify", "d": "small model, rules: about 6 ms" }, { "t": "Small model", "d": "most requests, $0.08 per 1,000" }, { "t": "Big model", "d": "hard ones, $0.68 per 1,000" }, { "t": "Check", "d": "a sample of both, every day" }], "key": [{ "term": "Model routing", "means": "Choosing which model answers each request." }, { "term": "Router", "means": "A small classifier or rules that make the choice before answering." }, { "term": "Cascade", "means": "Try a cheap model first, escalate when a check fails." }, { "term": "Escalation", "means": "Sending a request on to a bigger model." }, { "term": "Shadow comparison", "means": "Sending a sample of requests to both models to keep measuring the router." }], "numbers": ["8B on one H100: about **25** answers a second, **$0.08** per 1,000 (1,000 + 250 tokens).", "70B on four H100s: about **11** answers a second per copy, **$0.68** per 1,000: about **9×**.", "20% hard, router 95% accurate: about **99%** good answers for **$0.22** per 1,000.", "Cascade, 90% of bad answers caught: **98%** good, **$0.20** per 1,000, escalated wait about **11 s**."], "how_intro": "The chapters on the left, explained. Press Watch it to replay one.", "how": [{ "title": "Router", "text": ["Decide before answering, in milliseconds.", "Mistakes cost money one way and quality the other."], "sim": "live" }, { "title": "Cascade", "text": ["Small model first, check, escalate.", "Cheap and simple; escalated requests are slow."], "sim": "live" }, { "title": "Measure", "text": ["Route on labelled real traffic.", "Keep comparing a live sample."], "sim": "live" }], "choose": [{ "q": "An interactive chat assistant needs answers to start within a second. Router or cascade?", "option": [{ "name": "A router that decides up front", "grade": "Strong", "text": "Adds about 6 ms; no request waits for two models.", "sim": "live" }, { "name": "A cascade", "grade": "Weak", "text": "Escalated questions wait for a whole small answer first: about 11 s." }] }, { "q": "How do you decide which requests the small model may answer?", "option": [{ "name": "Replay labelled real traffic and keep checking a live sample against both", "grade": "Strong", "text": "Decisions follow measured quality, and drift is caught.", "sim": "live" }, { "name": "Guess from prompt length", "grade": "Weak", "text": "Short questions can be hard; long ones can be easy." }] }], "tradeoffs": [{ "choice": "Default model", "pick": "Small, with routing", "over": "Big for everything", "why": "About a third of the bill at 99% good answers in this lesson's model." }, { "choice": "Decision", "pick": "Router for chat, cascade for background work", "over": "One rule for all", "why": "A cascade's escalated requests wait for two models." }, { "choice": "High-stakes requests", "pick": "Always big", "over": "Routed", "why": "A wrong answer costs more than the GPU time saved." }], "related": ["code-assistant", "inference-router"], "interview": { "intro": "Show that you know the price gap between model sizes, the two ways to route, and what a wrong route costs.", "when": ["A design where an AI feature's cost or latency matters.", "Asked how to cut the model bill without hurting quality.", "A platform serving several models."], "say": [{ "weak": "We use the best model for everything.", "strong": "The 70B model costs about 9 times the 8B per answer; a router sends the 20% hard questions big and keeps 99% of answers good for about a third of the bill." }, { "weak": "We try a small model first.", "strong": "A cascade is cheap but escalated questions wait for the whole small answer, about 11 s, so I use it for background work and a router for chat." }], "traps": ["Routing by prompt length or keywords without measuring.", "Cascades on interactive paths.", "Training a router once and never checking it again."] }, "check": [{ "q": "Why route at all?", "options": ["Small models are more accurate", "Most requests are easy, and a small model answers them for a fraction of the cost", "Big models cannot stream"], "answer": 1, "why": "The big model is needed for a minority of requests." }, { "q": "What is the main cost of a cascade?", "options": ["Training a router", "Escalated requests pay for both models and wait for the small answer first", "It cannot use GPUs"], "answer": 1, "why": "The steps run one after another." }, { "q": "A router sends a hard question to the small model. What happens?", "options": ["It is slower", "The answer is likely wrong", "It costs more"], "answer": 1, "why": "That is the quality side of a routing mistake." }, { "q": "Which path suits a cascade best?", "options": ["Live chat", "Background work where a few slow answers are fine", "Payments"], "answer": 1, "why": "Escalated requests wait for two models." }] }, "sim": [{ "id": "live", "title": "Small or large, live", "live": "model-routing", "intro": "You have a large, clever model and a small, quick one. The large one costs nine times as much for each answer. Most of what people ask is so easy that both get it right. If you only knew which ones.", "outro": "Sort them first, take the large one when in doubt, and keep looking. Now all of them go to the dearest model. Do something about it.", "step": [{ "from": "users", "to": "router", "msg": "All to large", "kind": "how it works", "t": "To be on the safe side", "say": "Forty questions come each second, and all go to **the large model**. One copy of it needs four GPUs. The answers are good, and the bill is a hundred thousand dollars a month. Nobody has ever looked at what people really ask.", "idea": "You drive to the letter box in a truck.", "panel": "big" }, { "from": "users", "to": "router", "msg": "What do they ask?", "kind": "insight", "t": '"When do you open?"', "say": "So you read a few hundred of them. **Eight in ten are easy**: when do you open, say this more kindly, what is the word for that. The small model does those just as well, for a ninth of the price. Two in ten are really hard.", "idea": "Look at the questions before you look at the models.", "panel": "who" }, { "from": "users", "to": "router", "msg": "All to small", "kind": "problem", "t": "One in five is wrong", "say": "Then all to **the small one**! The bill is only ten thousand. But the hard questions are still there, and it gets them wrong. It does not even notice. One in five people gets nonsense, said in a very friendly way.", "idea": "Cheap answers can be dear.", "set": { "way": "small" }, "panel": "ways" }, { "from": "users", "to": "router", "msg": "Sort first", "kind": "solution", "t": "A look at the question", "say": 'Now somebody **sorts** in front. A tiny model reads the question and says "easy" or "hard", in six milliseconds. The easy ones go to the small model, the hard ones to the large. The bill is less than half, and nearly everything is right.', "idea": "Do not ask who is best. Ask who is good enough.", "set": { "way": "route" }, "panel": "sort" }, { "from": "users", "to": "router", "msg": "Two mistakes", "kind": "insight", "t": "Too dear, or wrong", "say": "It is wrong in one of twenty, and there are **two ways to be wrong**. An easy question goes to the large model: that costs a little money. A hard one goes to the small model: that is a bad answer. The second one hurts more.", "idea": "Not all mistakes weigh the same.", "panel": "sort" }, { "from": "users", "to": "router", "msg": "Small first", "kind": "solution", "t": "Let it try, and look at the answer", "say": "There is another way. The small model **tries all of them**, and a check looks at the answer: is it complete, does the code run, is it sure? If not, the large one does it again. You need nobody who sorts before.", "idea": "It is easier to see a bad answer than a hard question.", "set": { "way": "both" }, "panel": "check" }, { "from": "users", "to": "router", "msg": "Twice", "kind": "problem", "t": "The hard ones wait", "say": "But the hard ones now **wait for two models**. The large one begins only when the small one is done, and that is two seconds with nothing on the screen. You also pay for both. And one in ten bad answers gets through, as they sound so sure.", "idea": "Trying first is cheap for most, and slow for some.", "panel": "wait" }, { "from": "users", "to": "router", "msg": "In doubt", "kind": "trade-off", "t": "When you do not know", "say": "Back to sorting. When it is **not sure**, what then? Take the small one, and you save money. Take the large one, and hardly anything is wrong. For a letter to a friend the first is fine. For a contract it is not.", "idea": "What does a mistake cost? That decides it.", "set": { "way": "route", "lean": "safe" }, "panel": "lean" }, { "from": "users", "to": "router", "msg": "They change", "kind": "problem", "t": "Suddenly twice as many are hard", "say": "In spring the exams come, and **four in ten** questions are hard. Nobody told the router. The large model needs more GPUs, and more is wrong. You see it only because one in a hundred questions always goes to both, and somebody compares.", "idea": "What was right last month may be wrong today.", "set": { "hard": 0.4 }, "panel": "drift" }, { "from": "users", "to": "router", "msg": "All together", "kind": "complete design", "t": "The complete design", "say": "A quick look at each question, the small model for most, **the large one for the hard ones and when in doubt**, and one in a hundred to both, to see if it is still right. It costs about half, and nobody misses anything.", "idea": "Use the large one where it makes a difference.", "set": { "hard": 0.2 }, "panel": "sum" }] }], "play": { "intro": "A support assistant at its busiest. The router sends 80% of questions to the 8B model and 20% to the 70B model. Capacities and prices come from this module's GPU model: which pool needs more GPUs, and which costs more?", "rps": 50, "flow": [{ "name": "Easy questions", "share": 0.8, "path": ["users", "router", "small"] }, { "name": "Hard questions", "share": 0.2, "path": ["users", "router", "big"] }], "node": [{ "id": "router", "n": 1 }, { "id": "small", "n": 3, "max": 60, "serve": { "gpu": "h100", "model": "8b", "prompt": 1e3, "output": 250 } }, { "id": "big", "n": 2, "max": 40, "serve": { "gpu": "h100", "model": "70b", "tp": 4, "prompt": 1e3, "output": 250 } }], "goal": [{ "text": "Push traffic until the **big model** goes past 100%.", "overload": "big", "hold": 2 }, { "text": "Answer **200** questions a second with under **1%** errors.", "rps": 200, "err": 1, "win": "About 7 small and 4 big copies: the big pool takes a fifth of the traffic and most of the bill." }, { "text": "At **150** a second, **kill a server** and keep errors under **1%**.", "rps": 150, "killed": true, "err": 1 }] } } });

// src/js/14-model-routing.js
{
  let run = function(c, n, seed, keep = true) {
    const M = solve(c), z = keep ? thin(c) : 1, [miss, over] = LEAN[c.lean];
    return kaiTalk({
      n,
      rate: c.rps / z,
      seed,
      keep,
      say: 4,
      path: (s, r) => {
        r.hard = s.R() < c.hard;
        const u = s.R();
        r.big = c.way === "big" || c.way === "route" && (r.hard ? u >= miss : u < over) || c.way === "both" && (r.hard ? u < CATCH : u < FALSE);
        return c.way === "both" && r.big ? ["u", "rt", "s", "b"] : ["u", "rt", r.big ? "b" : "s"];
      },
      cls: (s, r) => r.hard ? "up" : "req",
      read: (s, r) => r.big ? 0.07 + (c.way === "both" ? M.A.gen : 0) : 0.03,
      write: (s, r) => r.big ? M.B.gen : M.A.gen
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", "People", ...kAt(0, 0), { tag: "" })], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c), one = c.way === "big" || c.way === "small";
    N.push(kPart("rt", "gateway", c.way === "route" ? tight ? "Sorts" : "Sorts them" : "Router", ...kAt(3.4, 0), { tag: c.way === "route" ? "easy or hard?" : "" }));
    E.push(["u", "rt"]);
    if (M.A.n) {
      N.push(kPart("s", "gpu", tight ? "Small" : "Small model", ...kAt(6.6, one ? 0 : -1.4), Object.assign({ n: Math.min(4, M.A.n) }, kLoad(M.A.use))));
      E.push(["rt", "s"]);
    }
    if (M.B.n) {
      N.push(kPart("b", "gpu", tight ? "Large" : "Large model", ...kAt(6.9, one ? 0 : 1.6), Object.assign({ n: Math.min(6, M.B.gpus) }, kLoad(M.B.use))));
      E.push(c.way === "both" ? ["s", "b"] : ["rt", "b"]);
    }
    return { nodes: N, edges: E };
  };
  const P = 1e3, O = 250, FULL = 0.8, LOOK = 6e-3, CATCH = 0.9, FALSE = 0.05;
  const LEAN = { bold: [0.2, 0.01], even: [0.05, 0.05], safe: [0.01, 0.2] };
  const base = { rps: 40, way: "big", hard: 0.2, lean: "even" };
  const SMALL = aiServe({ prompt: P, output: O }), BIG = aiServe({ model: "70b", tp: 4, prompt: P, output: O });
  const solve = kKeep((c) => {
    const h = c.hard, [miss, over] = LEAN[c.lean];
    let s, b, wrong, twice = 0;
    if (c.way === "big") {
      s = 0;
      b = 1;
      wrong = 0;
    } else if (c.way === "small") {
      s = 1;
      b = 0;
      wrong = h;
    } else if (c.way === "route") {
      b = h * (1 - miss) + (1 - h) * over;
      s = 1 - b;
      wrong = h * miss;
    } else {
      twice = h * CATCH + (1 - h) * FALSE;
      s = 1;
      b = twice;
      wrong = h * (1 - CATCH);
    }
    const fleet = (share, S, tp) => {
      if (!share) return { n: 0, gpus: 0, use: 0, gen: 0, first: 0, words: 0 };
      const r = c.rps * share, n = Math.max(1, Math.ceil(r / S.rps / FULL)), L = kaiLoad({ rps: r, n, model: tp > 1 ? "70b" : "8b", tp, prompt: P, output: O });
      return { n, gpus: n * tp, use: L.use, gen: L.gen, first: L.first, words: L.words };
    };
    const A = fleet(s, SMALL, 1), B = fleet(b, BIG, 4), look = c.way === "route" ? LOOK : 0, month = kaiMonth(SMALL, A.n) + kaiMonth(BIG, B.n);
    return { A, B, s, b, wrong, twice, gpus: A.gpus + B.gpus, month, each: s * kaiEach(SMALL) + b * kaiEach(BIG), hardWait: c.way === "big" || c.way === "route" ? look + B.first : c.way === "both" ? A.gen + B.first : A.first, easyWait: look + (s ? A.first : B.first), over: c.way === "route" ? (1 - h) * over : 0, miss: c.way === "route" ? h * miss : 0, use: Math.max(A.use, B.use), busy: Math.max(A.use, B.use), bad: 0 };
  });
  const thin = (c) => Math.max(1, Math.round(c.rps / 6));
  const like = (c, o) => solve(Object.assign({}, c, o)), pct = (v) => v < 5e-4 ? "none" : (v * 100).toFixed(v < 0.1 ? 1 : 0) + "%";
  const WAYS = [["big", "All to large"], ["small", "All to small"], ["route", "Sort first"], ["both", "Small first"]];
  const PANELS = {
    big: (c, M) => ["Everything to the large one", kRow("It has", "70 billion numbers") + kRow("One copy", "4 GPUs") + kRow("Does", BIG.rps.toFixed(0) + " a second") + kRow("We need", M.gpus + " GPUs", "bad") + kRow("In a month", kaiUsd(M.month), "bad") + kRow("Wrong answers", pct(M.wrong), "good")],
    who: (c, M) => ["What do they ask?", kBars([["Easy", 1 - c.hard, kPct(1 - c.hard), "good"], ["Hard", c.hard, kPct(c.hard), "bad"]]) + kRow("“When do you open?”", "easy") + kRow("“Say it more kindly”", "easy") + kRow("“Find the mistake”", "hard") + kRow("Large, for each", kaiUsd(kaiEach(BIG))) + kRow("Small, for each", kaiUsd(kaiEach(SMALL)), "good")],
    ways: (c, M) => ["Four ways", kBars(WAYS.map(([w, t]) => {
      const X = like(c, { way: w });
      return [t, X.month, kaiUsd(X.month), w === "big" ? "bad" : "", c.way === w];
    })) + kRow("Wrong answers", pct(M.wrong), M.wrong > 0.1 ? "bad" : "good") + kRow("GPUs", M.gpus)],
    sort: (c, M) => ["Easy or hard?", kRow("It needs", kaiSec(LOOK), "good") + kRow("Easy, to small", kPct(1 - c.hard - M.over), "good") + kRow("Hard, to large", kPct(c.hard - M.miss), "good") + kRow("Easy, to large", pct(M.over) + ", dear", "warm") + kRow("Hard, to small", pct(M.miss) + ", wrong", "bad") + kRow("In a month", kaiUsd(M.month), "good")],
    check: (c, M) => ["Look at the answer", kRow("The small one tries", "all of them") + kRow("A check says", "“not good enough”") + kRow("Goes on to large", pct(M.twice), "warm") + kRow("Of the wrong ones it finds", kPct(CATCH), "good") + kRow("Wrong answers", pct(M.wrong), M.wrong > 0.015 ? "warm" : "good") + kRow("In a month", kaiUsd(M.month), "good")],
    wait: (c, M) => ["The hard ones wait", kBars([["Sort first", like(c, { way: "route" }).hardWait, kaiSec(like(c, { way: "route" }).hardWait), "good", c.way === "route"], ["Small first", like(c, { way: "both" }).hardWait, kaiSec(like(c, { way: "both" }).hardWait), "bad", c.way === "both"]]) + kRow("Until", "a good first token") + kRow("Paid for", c.way === "both" ? "both models" : "one of them", c.way === "both" ? "warm" : "good") + kRow("Wrong answers", pct(M.wrong))],
    lean: (c, M) => ["When in doubt", kBars([["bold", "Take small"], ["even", "Even"], ["safe", "Take large"]].map(([l, t]) => {
      const X = like(c, { lean: l, way: "route" });
      return [t, X.month, kaiUsd(X.month), "", c.lean === l];
    })) + kRow("Wrong", ["bold", "even", "safe"].map((l) => pct(like(c, { lean: l, way: "route" }).wrong)).join(" · ")) + kRow("A letter to a friend", "take small") + kRow("A contract", "take large")],
    drift: (c, M) => ["The people change", kRow("Hard ones were", "20%") + kRow("Hard ones are", kPct(c.hard), c.hard > 0.2 ? "bad" : "") + kRow("GPUs", M.gpus) + kRow("Wrong answers", pct(M.wrong), M.wrong > 0.015 ? "warm" : "good") + kRow("1 in 100", "is sent to both", "good") + kRow("And compared", "every day", "good")],
    sum: (c, M) => {
      const a = like(c, { way: "big" });
      return ["The whole design", kRow("In a month", kaiUsd(M.month), "good") + kRow("All to large", kaiUsd(a.month), "bad") + kRow("GPUs", `${M.gpus} instead of ${a.gpus}`, "good") + kRow("Wrong answers", pct(M.wrong), "good") + kRow("First token, easy", kaiSec(M.easyWait), "good") + kRow("First token, hard", kaiSec(M.hardWait), "good")];
    }
  };
  SD_LIVE["model-routing"] = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    slow: 1,
    thin,
    legend: [["up", "a hard one"]],
    warm: () => 9e3,
    cards: (c, M) => [{ k: "rps", t: "Questions", v: c.rps, fmt: kaiPer, tone: "" }, { k: "month", t: "In a month", v: M.month, fmt: kaiUsd, tone: "" }, { k: "wrong", t: "Wrong answers", v: M.wrong, fmt: pct, tone: M.wrong > 0.05 ? "bad" : M.wrong > 0.015 ? "warm" : "good" }, { k: "wait", t: "Hard ones begin after", v: M.hardWait, fmt: kaiSec, tone: M.hardWait > 1 ? "warm" : "good" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Questions", kaiPer], ["way", "They go", (v) => ({ big: "to the large model", small: "to the small model", route: "where they fit", both: "to the small one first" })[v]], ["hard", "Hard questions", kPct], [(c) => c.way === "route" ? c.lean : null, "In doubt", (v) => ({ bold: "take the small one", even: "it is even", safe: "take the large one" })[v]]], [["In a month", (M) => M.month, kaiUsd, true], ["Wrong answers", (M) => M.wrong, pct, true], ["Hard ones begin after", (M) => M.hardWait, kaiSec, true]]),
    operate: {
      start: { rps: 40 },
      rps: [10, 200],
      rate: "Questions",
      panels: [["ways", "The price"], ["sort", "Sorting"], ["lean", "In doubt"], ["wait", "The wait"]],
      segs: [{ k: "way", t: "They go", o: [["big", "To large"], ["small", "To small"], ["route", "Sort first"], ["both", "Small first"]] }, { k: "lean", t: "In doubt", when: (S) => S.way === "route", o: [["bold", "Small"], ["even", "Even"], ["safe", "Large"]] }, { k: "hard", t: "Hard questions", o: [[0.1, "10%"], [0.2, "20%"], [0.4, "40%"]] }],
      why(c, M) {
        const e = `That takes **${M.gpus} GPUs**, ${kaiUsd(M.month)} a month.`;
        if (c.way === "big") return `Every question goes to the large model, also “when do you open?”. ${e}`;
        if (c.way === "small") return `The small model answers all of them, and the hard ones badly: **${pct(M.wrong)}** are wrong. ${e}`;
        if (c.way === "route") return `${pct(M.miss)} are hard and went to the small one, so they are wrong. ${pct(M.over)} are easy and went to the large one, so they cost too much. ${e}`;
        return `The small one tries everything, and ${pct(M.twice)} go on to the large one. They wait **${kaiSec(M.hardWait)}** for the first token, and are paid for twice. ${e}`;
      },
      goals: [
        { text: "Halve the bill, with at most **2%** wrong.", test: (c, M) => M.month <= like(c, { way: "big" }).month * 0.505 && M.wrong <= 0.0201 && c.rps >= 40, win: "Most questions never needed the large model." },
        { text: "At most **0.3%** wrong, and still cheaper than sending all to the large one.", test: (c, M) => M.wrong <= 3e-3 && c.way !== "big" && M.month < like(c, { way: "big" }).month && c.rps >= 40, win: "When in doubt, take the large one. You pay for being sure." },
        { text: "Now **40%** are hard. At most 2.1% wrong, and the hard ones begin **within a second**.", test: (c, M) => c.hard === 0.4 && M.wrong <= 0.021 && M.hardWait < 1 && c.way !== "big", win: "Who asks can change. Keep looking." }
      ]
    }
  };
}
