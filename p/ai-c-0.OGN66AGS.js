import {
  kaiLoad,
  kaiPer,
  kaiSec,
  kaiTalk,
  kaiUsd
} from "./c.2RJRZUTG.js";
import "./c.INQBULG7.js";
import {
  SD_LIVE,
  kAt,
  kBars,
  kDiff,
  kDots,
  kKeep,
  kLoad,
  kN,
  kPart,
  kPct,
  kRow
} from "./c.ZRJI6443.js";
import {
  SD_CONCEPTS
} from "./c.FO75J3R7.js";
import "./c.MDPNK7B2.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.ai.heavy.0.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "admission-control": { "learn": { "idea": ["GPU capacity is slow to add and often scarce, so a model API will see demand bigger than its fleet. With no control everyone joins one queue; it grows every second, everyone waits, and the GPUs do work for requests that have already timed out.", "**Admission control** decides at the door. Budgets are counted in **tokens** per tenant, because GPU work follows tokens. **Tiers** go first in order. Requests over budget get an immediate **429, try later**. Work nobody is waiting for is **deferred** to a queue for quiet hours.", "Output length is unknown at the door, so the gateway reserves prompt tokens plus max_tokens and refunds the unused part when the answer ends."], "flow_title": "At the door", "flow": [{ "t": "Count", "d": "prompt + max_tokens per tenant" }, { "t": "Tier", "d": "paid, then free, then batch" }, { "t": "Decide", "d": "admit, 429 at once, or defer" }, { "t": "Refund", "d": "unused tokens when the answer ends" }], "key": [{ "term": "Admission control", "means": "Deciding at the door which requests get GPU time now." }, { "term": "Token budget", "means": "Tokens a tenant may use per second or minute." }, { "term": "Priority tier", "means": "An order in which kinds of traffic are served." }, { "term": "Load shedding", "means": "Refusing some work quickly so the rest is served well." }, { "term": "Deferral", "means": "Queuing work that can wait for quiet hours." }], "numbers": ["8 copies of 8B on H100s: about **197** answers a second (1,000 + 250 tokens).", "Demand 300 a second with one queue: everyone waits about **31 s** after a minute.", "Free tier budget: about 60 answers a second, about **75,000** tokens a second."], "how_intro": "The chapters on the left, explained. Press Watch it to replay one.", "how": [{ "title": "Pile-up", "text": ["One queue grows every second.", "Paying users wait like everyone else."], "sim": "live" }, { "title": "Tiers", "text": ["Paid first, fast 429s for the rest.", "Batch deferred, not lost."], "sim": "live" }, { "title": "Tokens", "text": ["Reserve prompt + max_tokens.", "Refund when the answer ends."], "sim": "live" }], "choose": [{ "q": "Demand is 1.5 times the fleet for the next hour. What do you do?", "option": [{ "name": "Admit by tier and budget, 429 the overflow at once, defer batch", "grade": "Strong", "text": "The fleet serves whole answers to people still waiting.", "sim": "live" }, { "name": "Queue everything and scale up", "grade": "Weak", "text": "New GPUs take minutes; meanwhile everyone waits and many time out.", "sim": "live" }] }, { "q": "How do you count a tenant's use?", "option": [{ "name": "Tokens: prompt plus reserved output", "grade": "Strong", "text": "Matches GPU work.", "sim": "live" }, { "name": "Requests per second", "grade": "Weak", "text": "A 10,000-token request counts the same as a 100-token one." }] }], "tradeoffs": [{ "choice": "When full", "pick": "Fast 429 for low tiers", "over": "Queue everyone", "why": "Paying users keep their speed; the rest know at once." }, { "choice": "Budget unit", "pick": "Tokens", "over": "Requests", "why": "GPU work grows with tokens." }, { "choice": "Batch work", "pick": "Defer to quiet hours", "over": "Reject", "why": "It can wait; nothing is lost." }], "related": ["inference-router", "finetuned-models"], "interview": { "intro": "Explain why model APIs need admission control, in tokens, by tier, and what each tier hears.", "when": ["Any multi-tenant model API.", "Asked what happens in a traffic spike.", "Free and paid plans on the same GPUs."], "say": [{ "weak": "We autoscale.", "strong": "GPUs take minutes to add and may not be available, so the gateway counts tokens per tenant, serves paid first, sends free overflow an immediate 429 and defers batch work." }, { "weak": "We rate-limit requests.", "strong": "Budgets are in tokens: prompt plus max_tokens reserved at the door and refunded when the answer ends." }], "traps": ["One shared queue for every tier.", "Counting requests instead of tokens.", "Assuming GPU autoscaling is fast."] }, "check": [{ "q": "Why can't a GPU fleet absorb a sudden surge by autoscaling?", "options": ["It can, in seconds", "New GPU servers take minutes to start and load a model, and may not be available", "GPUs cannot scale"], "answer": 1, "why": "The door has to decide now." }, { "q": "What does a low-tier user get when the fleet is full?", "options": ["A long wait", 'An immediate "try later"', "A worse model silently"], "answer": 1, "why": "A fast no is better than a slow timeout." }, { "q": "Why reserve max_tokens at the door?", "options": ["To slow users down", "The answer's length is unknown until it ends", "Models need it"], "answer": 1, "why": "Reserve, then refund the unused part." }, { "q": "What happens with one shared queue when demand is above capacity?", "options": ["It stays the same", "It grows every second, so everyone waits longer and longer", "Only free users wait"], "answer": 1, "why": "One queue treats every tier the same." }] }, "sim": [{ "id": "live", "title": "At the door, live", "live": "admission-control", "intro": "Some evenings more people come than your GPUs can answer, and you cannot buy more of them in a minute. If you let everybody in, nobody gets an answer in time. So somebody has to stand at the door. What should they say, and to whom?", "outro": "A quick no, those who pay first, a budget for the others, and jobs at night. Now three hundred come at once. Stand at the door.", "step": [{ "from": "paid", "to": "gw", "msg": "A usual day", "kind": "how it works", "t": "Three kinds of people", "say": 'Some of your users **pay**. More of them use it for free. And some programs send big jobs, such as "sum up these ten thousand letters". Today 120 a second come, eight GPUs can do 197, and everyone sees the first token in the blink of an eye.', "idea": "As long as there is room, nobody has to choose.", "panel": "day" }, { "from": "paid", "to": "gw", "msg": "A rush", "kind": "problem", "t": "All in one line", "say": "Then **three hundred** a second come. All of them get in, and stand in one line. It grows by a hundred each second. After a minute, everyone waits for half a minute, also those who pay. Most have left by then, and the GPUs write answers for nobody.", "idea": "Being nice to all is being late for all.", "set": { "rps": 300 }, "panel": "line" }, { "from": "paid", "to": "gw", "msg": "A door", "kind": "solution", "t": '"In twenty seconds, please"', "say": "Now there is **a door**. When it is nearly full inside, the next ones hear at once: not now, try in twenty seconds. Those who are inside get their answer as fast as ever. The GPUs work only for people who are still there.", "idea": "A quick no is kinder than a slow nothing.", "set": { "door": 1 }, "panel": "door" }, { "from": "paid", "to": "gw", "msg": "The wrong ones", "kind": "problem", "t": "It does not look at who it is", "say": "But the door **does not look at faces**. Four in ten are sent away, and so are four in ten of those who pay. At the same time, a job that nobody is waiting for gets a place. That is fair, in a way that helps nobody.", "idea": "If you have to choose, choose with your eyes open.", "panel": "door" }, { "from": "paid", "to": "gw", "msg": "Who first?", "kind": "solution", "t": "Those who pay go first", "say": "So there is **an order**. First all who pay, then the free ones, and then the jobs, if anything is left. Now no paying customer is sent away. The free ones get what remains, and the jobs get nothing at all.", "idea": "A place in the line is a promise you have made.", "set": { "first": 1 }, "panel": "door" }, { "from": "paid", "to": "gw", "msg": "A budget", "kind": "solution", "t": "So many tokens for all the free ones", "say": "The free ones together get **a budget**: 75,000 tokens a second. It counts tokens, not questions, because a long question costs as much as many short ones. What they do not get is left over for the jobs.", "idea": "Give everyone a share, and count it in what it costs you.", "set": { "budget": 75e3 }, "panel": "budget" }, { "from": "paid", "to": "gw", "msg": "How long?", "kind": "problem", "t": "It has to guess", "say": "But at the door nobody knows **how long the answer will be**. So it takes the most it could be, a thousand tokens. Most answers have a quarter of that. The budget is used up on paper, and fewer get in than could have.", "idea": "You cannot count what has not happened yet.", "panel": "back" }, { "from": "paid", "to": "gw", "msg": "Change back", "kind": "solution", "t": "What you did not use, you get back", "say": "When an answer is done, the door **gives back** what it did not need. It is like a deposit on a bottle. The budget now fits what really happens, and 60 a second get in instead of 38. It is the same budget.", "idea": "Take enough at first, and give the rest back.", "set": { "back": 1 }, "panel": "back" }, { "from": "paid", "to": "gw", "msg": "Tonight", "kind": "solution", "t": "Nobody is waiting for them", "say": "And the big jobs? Nobody sits in front of a screen for them. So they are **written down and done at night**, when the GPUs have nothing else to do. None of them is turned away, and their places go to the free ones, who get a larger budget.", "idea": "Ask not only who, but also when.", "set": { "later": 1, "budget": 125e3 }, "panel": "night" }, { "from": "paid", "to": "gw", "msg": "Or buy more?", "kind": "trade-off", "t": "Eight GPUs, or sixteen", "say": "You could simply have **twice as many GPUs**. Then you would need no door on an evening like this. But on all other evenings half of them would stand around. And when you need them, there may be none to be had.", "idea": "A door costs nothing, and works at once.", "panel": "more" }, { "from": "paid", "to": "gw", "msg": "All together", "kind": "complete design", "t": "The complete design", "say": "A door that says **no at once**, those who pay first, a budget in tokens for the rest, change back, and a list for the night. Three hundred came, and those you promised something got it.", "idea": "When there is not enough, decide before the line does.", "panel": "sum" }] }], "play": { "intro": "The three kinds of traffic on one fleet of 8B model copies. Capacities come from this module's GPU model. In this playground every request reaches the GPUs; the lab shows what the gateway changes when they are full.", "rps": 150, "flow": [{ "name": "Paying users", "share": 0.44, "path": ["paid", "gw", "gpu"] }, { "name": "Free users", "share": 0.34, "path": ["free", "gw", "gpu"] }, { "name": "Batch API", "share": 0.22, "path": ["batch", "gw", "later", "gpu"] }], "node": [{ "id": "gw", "n": 1 }, { "id": "later", "n": 1 }, { "id": "gpu", "n": 8, "max": 60, "serve": { "gpu": "h100", "model": "8b", "prompt": 1e3, "output": 250 } }], "goal": [{ "text": "Push traffic until the **GPU fleet** goes past 100%.", "overload": "gpu", "hold": 2 }, { "text": "Handle a **300** a second surge with under **1%** errors.", "rps": 300, "err": 1, "win": "About 16 copies at 80% busy. Without spare GPUs, the gateway has to say no." }, { "text": "At **200** a second, **kill a server** and keep errors under **1%**.", "rps": 200, "killed": true, "err": 1 }] } } });

// src/js/14-admission-control.js
{
  let run = function(c, n, seed, keep = true) {
    const M = solve(c), z = keep ? thin(c) : 1;
    return kaiTalk({
      n,
      rate: c.rps / z,
      seed,
      keep,
      seats: M.stuck ? { gpu: Math.max(8, Math.round(M.S.batch * c.n / z)) } : 0,
      path: (s, r) => {
        r.k = kind(s);
        return r.k === "job" && c.later ? ["job", "door", "night"] : [r.k, "door", "gpu"];
      },
      cls: (s, r) => r.k === "pay" ? "req" : r.k === "free" ? "cdc" : "ask",
      no: (s, r) => !(r.k === "job" && c.later) && s.R() < 1 - M.got[r.k] / M.ask[r.k],
      read: (s, r) => r.k === "job" && c.later ? 0.02 : M.S.prefill,
      write: (s, r) => r.k === "job" && c.later ? 0.02 : M.gen - M.S.prefill,
      say: (s, r) => r.k === "job" && c.later ? 1 : 3
    });
  }, scene = function(c, tight) {
    const N = [kPart("pay", "client", "Paying", ...kAt(0, -1.7), { tag: "", small: 1 })], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c), no = (v) => v > 1e-3 ? { tag: kPct(v) + " hear no", state: v > 0.3 ? "over" : "warm" } : { tag: "" };
    Object.assign(N[0], no(M.pay));
    N.push(kPart("free", "client", "Free", ...kAt(0, 0.5), Object.assign({ small: 1 }, no(M.free))), kPart("job", "worker", tight ? "Jobs" : "Big jobs", ...kAt(0, 2.7), Object.assign({ small: 1 }, no(M.job))));
    N.push(kPart("door", "ratelimit", "The door", ...kAt(4, 0.5), { tag: "" }), kPart("gpu", "gpu", c.n + " GPUs", ...kAt(7.6, 0.5), Object.assign({ n: Math.min(6, c.n) }, kLoad(M.use))));
    E.push(["pay", "door"], ["free", "door"], ["job", "door"], ["door", "gpu"]);
    if (c.later) {
      N.push(kPart("night", "queue", tight ? "Tonight" : "For tonight", ...kAt(4.3, 3), { low: 1, small: 1, tag: "" }));
      E.push(["door", "night"]);
    }
    return { nodes: N, edges: E };
  };
  const P = 1e3, O = 250, MOST = 1e3, WHO = { pay: 0.25, free: 0.55, job: 0.2 }, LINE = 0.9, NIGHT = 0.2, QUIET = 8;
  const base = { rps: 120, door: 0, first: 0, budget: 0, back: 0, later: 0, n: 8 };
  const solve = kKeep((c) => {
    const S = kaiLoad({ rps: 1e-6, n: c.n, prompt: P, output: O }).S, top = S.rps * c.n, room = top * LINE, ask = {}, got = {};
    for (const k in WHO) ask[k] = c.rps * WHO[k];
    const may = c.budget ? c.budget / (P + (c.back ? O : MOST)) : Infinity, want = { pay: ask.pay, free: Math.min(ask.free, may), job: c.later ? 0 : ask.job };
    const sum = want.pay + want.free + want.job;
    if (!c.door) Object.assign(got, want);
    else if (c.first) {
      let left = room;
      for (const k of ["pay", "free", "job"]) {
        got[k] = Math.min(want[k], left);
        left -= got[k];
      }
    } else for (const k in WHO) got[k] = want[k] * Math.min(1, room / sum);
    const run2 = got.pay + got.free + got.job, L = kaiLoad({ rps: run2, n: c.n, prompt: P, output: O }), no = (k) => 1 - got[k] / ask[k], tonight = c.later ? ask.job : 0;
    const o = { S, top, ask, got, may, run: run2, use: L.use, busy: L.use, B: L.B, words: L.words, first: L.first, gen: L.gen, pay: no("pay"), free: no("free"), job: c.later ? 0 : no("job"), tonight, spare: top * LINE - (ask.pay + ask.free) * NIGHT, month: S.usdHour * 730 * c.n, bad: (c.rps - run2 - tonight) / c.rps };
    o.hours = tonight ? tonight * (24 - QUIET) / o.spare : 0;
    o.wait = L.stuck ? 60 * (run2 - top) / top : L.first;
    return L.stuck ? Object.assign(o, { stuck: true, come: run2, out: top }) : o;
  });
  const thin = (c) => Math.max(1, Math.round(c.rps / 8));
  const kind = (s) => {
    const u = s.R();
    return u < WHO.pay ? "pay" : u < WHO.pay + WHO.free ? "free" : "job";
  };
  const NAME = { pay: "Paying", free: "Free", job: "Big jobs" }, like = (c, o) => solve(Object.assign({}, c, o)), says = (v) => v > 1e-3 ? kPct(v) : "nobody";
  const three = (c, M) => kBars(["pay", "free", "job"].filter((k) => k !== "job" || !c.later).map((k) => [NAME[k], M.got[k], `${Math.round(M.got[k])} of ${Math.round(M.ask[k])}/s`, M.got[k] >= M.ask[k] - 0.5 ? "good" : k === "pay" ? "bad" : ""]));
  const PANELS = {
    day: (c, M) => ["Who asks", kBars(["pay", "free", "job"].map((k) => [NAME[k], M.ask[k], Math.round(M.ask[k]) + "/s"])) + kRow("Together", c.rps + "/s") + kRow("The GPUs can do", Math.round(M.top) + "/s", M.stuck ? "bad" : "good") + kRow("First token", kaiSec(M.first), "good")],
    line: (c, M) => ["One line for all", kRow("There come", Math.round(M.run) + "/s") + kRow("They can do", Math.round(M.top) + "/s", M.stuck ? "bad" : "good") + kRow("The line grows by", M.stuck ? Math.round(M.run - M.top) + " a second" : "nothing", M.stuck ? "bad" : "good") + kRow("In a minute", M.stuck ? "all wait " + Math.round(M.wait) + " s" : "as before", M.stuck ? "bad" : "good") + kRow("Give up after", "about 10 s") + kRow("GPUs work for", M.stuck ? "who has left" : "you", M.stuck ? "bad" : "good")],
    door: (c, M) => ["At the door", three(c, M) + kRow("Those inside wait", kaiSec(M.first), "good") + kRow("The others hear", "“in 20 seconds”") + kRow("Paying, turned away", says(M.pay), M.pay > 1e-3 ? "bad" : "good") + kRow("GPUs", kPct(M.use) + " busy")],
    budget: (c, M) => ["Tokens, not questions", three(c, M) + kRow("Free users get", c.budget ? kN(c.budget) + " tokens/s" : "all that is left", c.budget ? "good" : "warm") + kRow("An answer is counted as", c.budget ? kN(P + (c.back ? O : MOST)) : "–") + kRow("It really was", kN(P + O)) + kRow("So of them get in", Math.round(M.got.free) + " a second")],
    back: (c, M) => ["How long will it be?", kRow("The question", kN(P) + " tokens") + kRow("The answer, at most", kN(MOST)) + kRow("Taken from the budget", kN(P + MOST), "warm") + kRow("The answer was", O) + kRow("Given back", c.back ? kN(MOST - O) : "nothing", c.back ? "good" : "bad") + kBars([["Not back", like(c, { back: 0 }).got.free, Math.round(like(c, { back: 0 }).got.free) + "/s", "bad", !c.back], ["Back", like(c, { back: 1 }).got.free, Math.round(like(c, { back: 1 }).got.free) + "/s", "good", !!c.back]])],
    night: (c, M) => ["It can wait", kRow("Big jobs", Math.round(M.ask.job) + "/s") + kRow("Who waits for them?", "nobody", "good") + kRow("Kept until", "midnight") + kRow("Free at night", Math.round(M.spare) + "/s", "good") + kRow("Done in", (Math.round(M.ask.job) * (24 - QUIET) / M.spare).toFixed(1) + " hours", "good") + kRow("Turned away", c.later ? "none of them" : says(M.job), c.later ? "good" : "bad")],
    more: (c, M) => ["Or more GPUs?", kBars([8, 12, 16].map((n) => {
      const X = like(c, { n });
      return [n + " GPUs", X.month, kaiUsd(X.month), n === 16 ? "bad" : "", c.n === n];
    })) + kRow("Free, turned away", [8, 12, 16].map((n) => kPct(like(c, { n, budget: 0 }).free)).join(" · ")) + kRow("This rush lasts", "two hours") + kRow("A new GPU", "needs minutes", "warm")],
    sum: (c, M) => ["The whole design", three(c, M) + kRow("Paying wait", kaiSec(M.first), "good") + kRow("Free, turned away", says(M.free), "warm") + kRow("Big jobs", "done by morning", "good") + kRow("GPUs", kPct(M.use) + " busy")]
  };
  SD_LIVE["admission-control"] = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    slow: 1,
    thin,
    legend: [["cdc", "free"], ["ask", "a job"], ["fail", "later, please"]],
    warm: () => 9e3,
    cards: (c, M) => [{ k: "rps", t: "Questions", v: c.rps, fmt: kaiPer, tone: "" }, { k: "wait", t: M.stuck ? "Wait after a minute" : "First token after", v: M.wait, fmt: kaiSec, tone: M.stuck ? "bad" : "good" }, { k: "pay", t: "Paying, turned away", v: M.pay, fmt: says, tone: M.pay > 1e-3 ? "bad" : "good" }, { k: "busy", t: "GPUs", v: M.use, fmt: (v) => kPct(v) + " busy", tone: M.use >= 1 ? "bad" : "good" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Questions", kaiPer], ["door", "When it is full", (v) => v ? "some hear “later”" : "all wait"], ["first", "Who goes first", (v) => v ? "those who pay" : "whoever comes"], ["budget", "Free users", (v) => v ? "share " + kN(v) + " tokens/s" : "have no limit"], ["back", "Tokens not used", (v) => v ? "are given back" : "are lost"], ["later", "Big jobs", (v) => v ? "wait for the night" : "run at once"], ["n", "GPUs", kN]], [["Wait", (M) => M.wait, kaiSec, true], ["Paying, turned away", (M) => M.pay, says, true], ["Free, turned away", (M) => M.free, says, true], ["GPUs", (M) => M.use, (v) => kPct(v) + " busy", true]]),
    operate: {
      start: { rps: 300 },
      rps: [50, 500],
      rate: "Questions",
      panels: [["line", "The line"], ["door", "The door"], ["back", "The budget"], ["night", "The night"]],
      counts: [{ k: "n", t: "GPUs", most: 16 }],
      segs: [{ k: "door", t: "When it is full", o: [[0, "All wait"], [1, "Some hear “later”"]] }, { k: "first", t: "Who goes first", when: (S) => !!S.door, o: [[0, "Whoever comes"], [1, "Who pays"]] }, { k: "budget", t: "Free users", o: [[0, "No limit"], [75e3, "75,000 tokens/s"], [125e3, "125,000"]] }, { k: "back", t: "Tokens not used", when: (S) => !!S.budget, o: [[0, "Are lost"], [1, "Given back"]] }, { k: "later", t: "Big jobs", o: [[0, "Run at once"], [1, "Tonight"]] }],
      why(c, M) {
        if (M.stuck) return `**${Math.round(M.run)}** a second want to be answered, and ${c.n} GPUs can do ${Math.round(M.top)}. Everyone stands in the same line, and after a minute **everyone waits ${Math.round(M.wait)} s**.`;
        const no = [["pay", "paying"], ["free", "free"], ["job", "job"]].filter(([k]) => M[k] > 1e-3).map(([k, t]) => `${kPct(M[k])} of the ${t} ones`).join(", ");
        return `${Math.round(M.run)} a second get in, and see the first token after **${kaiSec(M.first)}**. ${no ? `Turned away: **${no}**.` : "Nobody is turned away."}${M.tonight ? ` ${Math.round(M.tonight)} a second are kept for the night, and done in ${M.hours.toFixed(1)} hours.` : ""}`;
      },
      goals: [
        { text: "300 a second come. Let nobody who gets in **wait**.", test: (c, M) => c.rps >= 290 && !M.stuck, win: "A quick no is better than a slow nothing." },
        { text: "Turn **no paying** customer away.", test: (c, M) => c.rps >= 290 && !M.stuck && M.pay < 1e-3, win: "If not all fit in, somebody has to choose. You did." },
        { text: "Turn away **no jobs**, and at most **four in ten** free users, with 8 GPUs.", test: (c, M) => c.rps >= 290 && c.n === 8 && !M.stuck && M.pay < 1e-3 && M.job < 1e-3 && M.free < 0.4, win: "What nobody waits for makes room for those who do." }
      ]
    }
  };
}
