import {
  AI_EV_CAT,
  AI_EV_SHARE,
  aiEval
} from "./c.EONXFYIN.js";
import {
  kaiEach,
  kaiTalk,
  kaiUsd
} from "./c.FV2NMHJ2.js";
import "./c.Z4ILZ6UX.js";
import {
  SD_CONCEPTS,
  SD_LIVE,
  aiServe,
  kAt,
  kBars,
  kDiff,
  kDots,
  kKeep,
  kN,
  kPart,
  kPct,
  kRow
} from "./c.4JNFNT6X.js";
import "./c.MDPNK7B2.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.ai.heavy.4.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "ai-evals": { "learn": { "idea": ["Every change to a model, prompt or retrieval setting goes through an **evaluation pipeline**: run the candidate on a fixed, labelled **test set**, grade the answers (exact checks where possible, a grader model with a rubric otherwise), and compare with the current version.", 'Compare **per category**, not on average. In the lab, v8 raises the average from 87.0% to 88.4% while refund answers fall from 88% to 80%. And give each difference a **margin**: with 10 examples per category it is ±32 points, with 200 it is ±7.1. A drop inside the margin means "get more examples", not "ship".', "A release that passes still goes to a **canary**: a small share of live traffic, watched with live signals (hand-offs, thumbs down, repeat questions), rolled back in seconds. Failures found there become new test cases."], "flow_title": "One release", "flow": [{ "t": "Run", "d": "the candidate on the test set" }, { "t": "Grade", "d": "exact checks or a grader model" }, { "t": "Gate", "d": "per category, with margins" }, { "t": "Canary", "d": "5% of traffic, then everyone" }], "key": [{ "term": "Test set", "means": "Fixed, labelled conversations, versioned and never used for tuning." }, { "term": "Grader", "means": "Exact checks, or a model with a written rubric that marks each answer pass or fail." }, { "term": "Release gate", "means": "The automatic decision: ship, block, or get more examples." }, { "term": "Margin", "means": "How big a difference must be before it is unlikely to be chance." }, { "term": "Canary", "means": "A small share of live traffic sent to the new version first." }], "numbers": ["Lab release: average **87.0% → 88.4%**, refunds **88% → 80%**.", "Margin on an 8-point refund drop: **±32** points at 10 per category, **±14** at 50, **±7.1** at 200.", "Shipped to everyone: about **69,120** worse refund answers on day one; as a 5% canary: about **3,456**.", "Grading 1,000 answers with an 8B grader: about **47 s** of one H100, about **$0.09**."], "how_intro": "The chapters on the left, explained. Press Watch it to replay one.", "how": [{ "title": "Averages hide regressions", "text": ["Better on average, worse on refunds.", "Check every category."], "sim": "live" }, { "title": "Margins", "text": ["Small test sets cannot tell.", "Inside the margin: get more examples."], "sim": "live" }, { "title": "Canary", "text": ["5% of live traffic first.", "Failures become test cases."], "sim": "live" }], "choose": [{ "q": "v8 is better on average and worse on one category. Ship?", "option": [{ "name": "Block if the drop is bigger than its margin; otherwise get more examples", "grade": "Strong", "text": "A real regression never reaches customers.", "sim": "live" }, { "name": "Ship: the average went up", "grade": "Weak", "text": "Tens of thousands of worse refund answers on day one." }] }, { "q": "The offline gate passed. What next?", "option": [{ "name": "A 5% canary watched with live signals, then everyone", "grade": "Strong", "text": "Catches what the test set lacks, for a small share of users.", "sim": "live" }, { "name": "Everyone at once", "grade": "Weak", "text": "Any surprise reaches all customers." }] }], "tradeoffs": [{ "choice": "Comparison", "pick": "Per category with margins", "over": "One average", "why": "The average hid an 8-point refund drop." }, { "choice": "Test set size", "pick": "Enough per category to see the drop you care about", "over": "A handful of examples", "why": "10 per category cannot see anything smaller than 32 points." }, { "choice": "Rollout", "pick": "Canary, then everyone", "over": "Everyone", "why": "3,456 affected instead of 69,120." }], "related": ["eval-platform"], "interview": { "intro": "Show how you know a change is safe: a fixed test set, per-category gates with margins, and a canary.", "when": ["Changing the model, prompt or retrieval of a production assistant.", "Asked how you would test an LLM feature.", "Asked how to roll out a new model version."], "say": [{ "weak": "We test the new model on some examples and ship if it looks better.", "strong": "Every change runs on a versioned test set split by category; the gate blocks any category that drops by more than its margin, and what passes goes to a 5% canary watched with live signals." }, { "weak": "We use an LLM to judge quality.", "strong": "We use exact checks where we can and a grader model with a rubric elsewhere, and we check the grader against human labels before trusting its scores." }], "traps": ["Releasing on an average.", "A test set too small to see the drop you care about.", "Tuning prompts on the test set until it passes."] }, "check": [{ "q": "v8 is 1.4 points better on average. What could still be wrong?", "options": ["Nothing", "One category could be much worse", "The GPUs"], "answer": 1, "why": "Refunds fell 8 points in the lab while the average rose." }, { "q": "With 10 examples per category, the refunds margin is ±32 points. What does an 8-point drop tell you?", "options": ["It is real", "Not enough: it could be chance", "v8 is better"], "answer": 1, "why": "Get more examples; at 200 per category the margin is ±7.1." }, { "q": "Why canary a release that passed every offline gate?", "options": ["To slow it down", "Real traffic holds cases the test set does not", "Gates are always wrong"], "answer": 1, "why": "And each failure found there becomes a new test case." }, { "q": "Which data must never be used to tune the prompt?", "options": ["Production logs", "The test set used by the release gate", "The documentation"], "answer": 1, "why": "Tuning on it makes the gate pass without the model getting better." }] }, "sim": [{ "id": "live", "title": "Better on average, live", "live": "ai-evals", "intro": "Your support bot answers fifty conversations a second, and it is good at it. Now somebody has built version 8. It sounds friendlier, and everybody in the team likes it. Shall it go to all customers this afternoon?", "outro": "Old questions, each kind for itself, enough of them, and a careful start. Now you stand at the gate.", "step": [{ "from": "dev", "to": "runner", "msg": "Version 7", "kind": "how it works", "t": "Right most of the time", "say": "People ask about five things: orders, refunds, shipping, their account, and the rules. Version 7 is right in **87 of 100** cases. The light blue dots are refunds. There it is right 88 times out of 100, and that is where it hurts most when it is not.", "idea": "Good, and everybody wants it better.", "panel": "now" }, { "from": "dev", "to": "runner", "msg": "Looks good", "kind": "problem", "t": "Everybody liked it, so it went out", "say": "Somebody tried version 8 on **five questions**. They all came back fine. So now it answers everybody. No error, no alarm. But at refunds it is now right only 80 times out of 100. That makes 69,000 worse answers on the first day.", "idea": "It says wrong things in a very friendly way.", "set": { "v": 8 }, "panel": "ship" }, { "from": "dev", "to": "runner", "msg": "The same test", "kind": "solution", "t": "Is it better on average?", "say": "So you put **a gate** in front. 250 old questions with known answers are given to the new version, and it only gets through if its average is not lower. Version 8 gets 88.4 instead of 87. The gate opens.", "idea": "A test is only as good as the question it asks.", "set": { "gate": "avg" }, "panel": "avg" }, { "from": "dev", "to": "runner", "msg": "It hides", "kind": "insight", "t": "Four got better, one got worse", "say": "Look at **each kind for itself**. Orders, shipping, account and rules have all got better. That is why the average went up. And under it, refunds went down by eight points, where nobody was looking.", "idea": "A river that is one metre deep on average.", "panel": "avg" }, { "from": "dev", "to": "runner", "msg": "Or chance?", "kind": "problem", "t": "With fifty of each kind, you cannot tell", "say": "Now the gate looks at each kind. But there are only **fifty tests** for refunds. With so few, 14 points up or down may be pure luck, and it fell by 8. So the gate says honestly: I cannot tell yet.", "idea": "Ten throws do not tell you whether the coin is fair.", "set": { "gate": "cat" }, "panel": "cat" }, { "from": "dev", "to": "runner", "msg": "A thousand", "kind": "solution", "t": "Now it is no accident", "say": "You take **a thousand questions**, two hundred of each kind. Now only 7 points can be luck, and it fell by 8. The gate says no. Version 8 goes back to its builders, together with the refunds it got wrong. No customer has seen it.", "idea": "Now it is not an opinion any more.", "set": { "n": 1e3 }, "panel": "cat" }, { "from": "dev", "to": "runner", "msg": "The marks", "kind": "how it works", "t": "Who says what is right?", "say": "If there is one right answer, a program compares. Else **a second model** gives the marks, with a clear rule. Two thousand marks cost a few cents. But let people mark a hundred of them, too, and see whether both agree.", "idea": "Somebody has to test the tester.", "panel": "mark" }, { "from": "dev", "to": "runner", "msg": "Version 9", "kind": "improvement", "t": "The refunds are repaired", "say": "A week later version 9 comes. It has kept all that was better, and refunds are now right **92 times out of 100**. The gate looks at each kind, finds nothing that fell, and opens. The team need not argue about it.", "idea": "A gate that says yes is worth just as much.", "set": { "v": 9 }, "panel": "fix" }, { "from": "dev", "to": "runner", "msg": "An odd one", "kind": "problem", "t": "What no test has asked", "say": "Then real people come, with **questions nobody thought of**. My twin bought it, whose money is it? On such things version 9 is worse than the old one. It has gone out to everybody at once, so everybody meets it, for a whole day.", "idea": "You can only test what you can imagine.", "set": { "odd": 1 }, "panel": "roll" }, { "from": "dev", "to": "runner", "msg": "A few first", "kind": "solution", "t": "Five in a hundred", "say": "So the next one goes **to five customers in a hundred first**. You watch: do more of them ask for a person, or ask the same thing twice? After ten minutes it is clear, and the splitter sends everybody back to version 7.", "idea": "One foot in the water, before you jump.", "set": { "roll": "some" }, "panel": "roll" }, { "from": "dev", "to": "runner", "msg": "They grow", "kind": "trade-off", "t": "Yesterday's mistake is tomorrow's test", "say": "What went wrong goes **into the tests**, without names. So the same thing cannot happen twice. It costs work: tests get old, and somebody has to look after them. And never train the model on them, or it only learns them by heart.", "idea": "A good test set is a memory of all your mistakes.", "panel": "learn" }, { "from": "dev", "to": "runner", "msg": "All together", "kind": "complete design", "t": "The complete design", "say": "Old questions, **each kind for itself**, enough of them, marks that people have checked, and then a careful start. A new version can go out on any day, and nobody has to hold their breath.", "idea": "You do not hope that it is better. You know where it is.", "set": { "odd": 0 }, "panel": "sum" }] }], "play": { "intro": "Live traffic during a canary: 95% of conversations to v7, 5% to v8, both 8B model fleets. Capacities come from this module's GPU model. Grow the traffic: which fleet runs out first, and does the canary fleet need more than one server?", "rps": 50, "flow": [{ "name": "Current version", "share": 0.95, "path": ["users", "router", "v7"] }, { "name": "Canary", "share": 0.05, "path": ["users", "router", "v8"] }], "node": [{ "id": "router", "n": 1 }, { "id": "v7", "n": 3, "max": 60, "serve": { "gpu": "h100", "model": "8b", "prompt": 1e3, "output": 250 } }, { "id": "v8", "n": 1, "max": 20, "serve": { "gpu": "h100", "model": "8b", "prompt": 1e3, "output": 250 } }], "goal": [{ "text": "Push traffic until the **current fleet** goes past 100%.", "overload": "v7", "hold": 2 }, { "text": "Answer **300** conversations a second with under **1%** errors.", "rps": 300, "err": 1, "win": "About 15 servers for v7 and 1 for the canary: 15 a second is well within one H100." }, { "text": "At **200** a second, **kill a server** and keep errors under **1%**.", "rps": 200, "killed": true, "err": 1 }] } } });

// src/js/14-ai-evals.js
{
  let run = function(c, n, seed, keep = true) {
    const M = solve(c), z = keep ? thin(c) : 1;
    return kaiTalk({
      n,
      rate: c.rps / z,
      seed,
      keep,
      stream: 0,
      hop: 80,
      look: 320,
      path: (s, r) => {
        r.new = M.live && s.R() < (M.back ? CANARY : M.share);
        r.kind = Math.floor(s.R() * 5);
        return ["u", "rt", r.new ? "b" : "a"];
      },
      read: 0.05,
      write: 1.2,
      cls: (s, r) => r.kind === 1 ? "cdc" : "req",
      also: (s) => {
        if (c.v && c.gate !== "none") for (let i = 1; i < 260; i++) s.at(i * 330, () => s.side(function* () {
          yield ["go", "set", "gate", 420, "ask"];
          if (i % 2) yield ["go", "b", "gate", 420, M.decision === "block" && i % 5 === 0 ? "fail" : "up"];
        }));
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", "Customers", ...kAt(0, -0.4))], G = [];
    if (c.off) return { nodes: N, edges: G };
    const M = solve(c);
    N.push(kPart("rt", "gateway", "Splitter", ...kAt(3.2, -0.4), { tag: c.v ? "new: " + kPct(M.back ? 0 : M.share) : "" }), kPart("a", "gpu", "Version 7", ...kAt(6, c.v ? -1.7 : -0.4), { tag: "refunds " + kPct(M.list[1][1]) }));
    G.push(["u", "rt"], ["rt", "a"]);
    if (c.v) {
      N.push(kPart("b", "gpu", "Version " + c.v, ...kAt(6.8, 0.9), { tag: "refunds " + kPct(M.list[1][2]), state: M.list[1][2] < M.list[1][1] ? M.live ? "over" : "warm" : "ok" }));
      if (M.live) G.push(["rt", "b"]);
    }
    if (c.v && c.gate !== "none") {
      N.push(kPart("gate", "monitor", tight ? "Gate" : "The gate", ...kAt(4.6, 2.5), { low: 1, tag: { ship: "may go", block: "stopped", more: "cannot tell yet" }[M.decision], state: M.decision === "ship" ? "ok" : M.decision === "block" ? "over" : "warm" }), kPart("set", "blob", tight ? "Tests" : "Old questions", ...kAt(1.2, 2.3), { small: 1, low: 1, tag: kN(c.n) }));
      G.push(["set", "gate"], ["b", "gate"]);
    }
    return { nodes: N, edges: G };
  };
  const GRADE = aiServe({ prompt: 1400, output: 50 }), CANARY = 0.05, STOP = 600;
  const NEXT = AI_EV_CAT.map(([n, a, b]) => n === "Refunds" ? [n, a, 0.92] : [n, a, b]);
  const base = { rps: 50, v: 0, gate: "none", n: 250, roll: "all", odd: 0 };
  const solve = kKeep((c) => {
    const list = c.v === 9 ? NEXT : AI_EV_CAT, E = aiEval(c.n, c.gate === "avg" ? "avg" : "cat", list), decision = !c.v ? "none" : c.gate === "none" ? "ship" : E.decision, live = decision === "ship", first = live && c.roll === "some" ? CANARY : live ? 1 : 0;
    const drop = Math.max(0, list[1][1] - list[1][2]), odd = c.odd && live ? 0.06 : 0, hurt = c.rps * (AI_EV_SHARE * drop + odd) * first, seen = c.roll === "some" && odd ? STOP : 86400, back = c.roll === "some" && odd ? 1 : 0;
    const ref = !c.v ? list[1][1] : list[1][1] + (list[1][2] - list[1][1]) * first, avg = E.avgA + (E.avgB - E.avgA) * first;
    return { E, list, decision, live, share: back ? 0 : first, first, back, hurt: hurt * seen, ref, avg, odd, use: 0.5, busy: 0.5, bad: 0, cost: c.n * 2 * kaiEach(GRADE) };
  });
  const thin = (c) => Math.max(1, Math.round(c.rps / 6));
  const like = (c, o) => solve(Object.assign({}, c, o)), pt = (v) => {
    const p = Math.round(v * 1e3) / 10;
    return (p > 0 ? "+" : p < 0 ? "−" : "") + String(Math.abs(p));
  }, cap = (c) => c.v || 8;
  const PANELS = {
    now: (c, M) => ["How good is version 7?", kBars(M.list.map(([n, a]) => [n, a, kPct(a), n === "Refunds" ? "good" : ""])) + kRow("On average", (M.E.avgA * 100).toFixed(1) + "%") + kRow("Conversations", kN(c.rps) + "/s") + kRow("About refunds", "1 in 5")],
    ship: (c, M) => ["The first day", kRow("Tried by", "the one who built it") + kRow("On", "five questions", "warm") + kRow("Refunds a day", kN(c.rps * 86400 * AI_EV_SHARE)) + kRow("Right before", kPct(M.list[1][1])) + kRow("Right now", kPct(M.list[1][2]), "bad") + kRow("Worse answers", kN(M.hurt), "bad") + kRow("Errors in the log", "none", "warm")],
    avg: (c, M) => ["Only the average", kBars([["Version 7", M.E.avgA, (M.E.avgA * 100).toFixed(1) + "%"], ["Version " + cap(c), M.E.avgB, (M.E.avgB * 100).toFixed(1) + "%", "good"]]) + kRow("The gate says", M.decision === "ship" ? "may go" : "no", M.decision === "ship" ? "bad" : "good") + kRow("Refunds", `${kPct(M.list[1][1])} → ${kPct(M.list[1][2])}`, "bad") + kRow("Worse answers", kN(M.hurt) + " a day", "bad")],
    cat: (c, M) => ["Each kind for itself", M.E.cats.map((k) => kRow(k.name, `${pt(k.d)} ± ${(k.e * 100).toFixed(0)}`, k.verdict === "worse" ? "bad" : k.verdict === "better" ? "good" : "")).join("") + kRow("Tried on", `${Math.round(M.E.m)} of each kind`) + kRow("The gate says", { ship: "may go", block: "stop", more: "I cannot tell yet" }[M.E.decision], M.E.decision === "ship" ? "good" : M.E.decision === "block" ? "bad" : "warm")],
    size: (c) => ["How sure can it be?", kBars([250, 1e3, 5e3].map((n) => {
      const e = like(c, { n }).E.cats[1].e;
      return [kN(n) + " tests", e, "± " + (e * 100).toFixed(0), "", n === c.n];
    })) + kRow("Shown", "what may be chance") + kRow("Refunds fell by", pt(like(c, { v: 8 }).E.cats[1].d).replace("−", "") + " points") + kRow("Seen with 250?", "no", "warm") + kRow("With 1,000?", "yes", "good")],
    mark: (c, M) => ["Who gives the marks?", kRow("There is one answer", "compare the text", "good") + kRow("Else", "a second model") + kRow("It gets", "question, answer, rule") + kRow(kN(c.n * 2) + " marks cost", kaiUsd(M.cost), "good") + kRow("People mark 100", "and compare", "good") + kRow("Never let it mark", "its own work", "warm")],
    fix: (c, M) => ["Version 9", kBars(M.list.map(([n, , b]) => [n, b, kPct(b), n === "Refunds" ? "good" : ""])) + kRow("Refunds", `${kPct(M.list[1][1])} → ${kPct(M.list[1][2])}`, "good") + kRow("The gate says", M.decision === "ship" ? "may go" : "no", M.decision === "ship" ? "good" : "bad")],
    roll: (c, M) => {
      const a = like(c, { odd: 1, roll: "all" }), b = like(c, { odd: 1, roll: "some" });
      return ["A question nobody tested", kRow("“My twin bought it.", "") + kRow("Whose money is it?”", "") + kRow("Gets worse", "6 in 100", "bad") + kBars([["All at once", a.hurt, kN(a.hurt), "bad", c.roll === "all"], ["5 in 100 first", b.hurt, kN(b.hurt), "good", c.roll === "some"]]) + kRow("Seen after", c.roll === "some" ? "10 minutes" : "a day", c.roll === "some" ? "good" : "bad") + kRow("Then", c.roll === "some" ? "back to version 7" : "a bad morning")];
    },
    learn: () => ["The tests grow", kRow("What went wrong", "becomes a test", "good") + kRow("So it cannot", "go wrong twice", "good") + kRow("Names and numbers", "are taken out") + kRow("Tests nobody fails", "may go") + kRow("Never train on them", "then they lie", "warm")],
    sum: (c, M) => ["The whole design", kRow("Tried on", kN(c.n) + " old questions") + kRow("Looked at", "each kind", "good") + kRow("Version " + cap(c), M.decision === "ship" ? "may go" : "is stopped", "good") + kRow("First to", "5 in 100", "good") + kRow("Marks cost", kaiUsd(M.cost)) + kRow("Worse answers", M.hurt ? kN(M.hurt) : "none", M.hurt ? "bad" : "good")]
  };
  SD_LIVE["ai-evals"] = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    slow: 1,
    thin,
    legend: [["cdc", "about a refund"], ["up", "an answer to mark"]],
    warm: () => 5e3,
    cards: (c, M) => [{ k: "avg", t: "Right on average", v: M.avg, fmt: (v) => (v * 100).toFixed(1) + "%", tone: "" }, { k: "ref", t: "Right on refunds", v: M.ref, fmt: kPct, tone: M.ref < 0.85 ? "bad" : "good" }, { k: "gate", t: "The gate says", v: { none: 0, ship: 1, block: 2, more: 3 }[c.gate === "none" ? "none" : M.decision], fmt: (v) => ["nothing", "may go", "stop", "not yet"][Math.round(v)], tone: c.gate === "none" ? "" : M.decision === "ship" ? "good" : "warm" }, { k: "hurt", t: "Worse answers, day 1", v: M.hurt, fmt: (v) => v ? kN(v) : "none", tone: M.hurt ? "bad" : "good" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Conversations", (v) => kN(v) + "/s"], ["v", "New is", (v) => v ? "version " + v : "nothing"], ["gate", "The gate", (v) => ({ none: "is not there", avg: "looks at the average", cat: "looks at each kind" })[v]], ["n", "It is tried on", (v) => kN(v) + " questions"], ["roll", "The new one goes to", (v) => v === "all" ? "all at once" : "5 in 100 first"], ["odd", "People", (v) => v ? "ask odd things" : "ask the usual"]], [["Right on refunds", (M) => M.ref, kPct, false], ["Worse answers, day 1", (M) => M.hurt, (v) => v ? kN(v) : "none", true]]),
    operate: {
      start: { v: 8, gate: "avg" },
      rps: [5, 500],
      rate: "Conversations",
      panels: [["cat", "Each kind"], ["size", "How sure?"], ["avg", "The average"], ["roll", "The first day"]],
      segs: [{ k: "v", t: "New is", o: [[8, "Version 8"], [9, "Version 9"]] }, { k: "gate", t: "The gate looks at", o: [["none", "Nothing"], ["avg", "The average"], ["cat", "Each kind"]] }, { k: "n", t: "Tried on", when: (S) => S.gate !== "none", o: [[250, "250"], [1e3, "1,000"], [5e3, "5,000"]] }, { k: "roll", t: "It goes to", o: [["all", "All at once"], ["some", "5 in 100 first"]] }, { k: "odd", t: "People ask", o: [[0, "The usual"], [1, "Odd things, too"]] }],
      why(c, M) {
        if (M.decision === "block") return `Refunds fell by ${pt(-M.E.cats[1].d).replace("+", "")} points, and only ${(M.E.cats[1].e * 100).toFixed(0)} could be chance. **It is stopped**, and no customer has seen it.`;
        if (M.decision === "more") return `Refunds fell by ${pt(-M.E.cats[1].d).replace("+", "")} points. But with ${Math.round(M.E.m)} tests of a kind, **${(M.E.cats[1].e * 100).toFixed(0)} points** can be chance. It wants more tests.`;
        if (M.back) return `The tests did not know these questions. But only 5 in 100 got the new version, so after ten minutes it went back, with **${kN(M.hurt)}** worse answers.`;
        if (M.hurt) return `${c.gate === "avg" ? "The average is fine, so the gate lets it go." : c.gate === "none" ? "Nobody looked." : "The tests are fine."} On the first day **${kN(M.hurt)}** customers get a worse answer.`;
        return `Version ${c.v} is at least as good in **every kind** of question, and it may go. Refunds are right ${kPct(M.list[1][2])} of the time.`;
      },
      goals: [
        { text: "Have the gate **stop version 8**.", test: (c, M) => c.v === 8 && M.decision === "block", win: "Look at each kind, and at enough of them to be sure." },
        { text: "Bring **version 9** to all customers, with **no worse answer**.", test: (c, M) => c.v === 9 && c.gate === "cat" && M.live && !M.hurt && M.share === 1, win: "A gate is not there to say no. It is there so that you can say yes." },
        { text: "People ask **odd things**. Keep it **under 200** worse answers.", test: (c, M) => c.odd && M.live && M.hurt > 0 && M.hurt < 200 && c.rps >= 49, win: "Tests find what you thought of. A careful start finds the rest." }
      ]
    }
  };
}
