import {
  kaiEach,
  kaiLoad,
  kaiPer,
  kaiSec,
  kaiUsd
} from "./c.6LWOTPDQ.js";
import "./c.IP2AQQSF.js";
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
  kPlay,
  kRow
} from "./c.ZRJI6443.js";
import {
  SD_CONCEPTS
} from "./c.FO75J3R7.js";
import "./c.MDPNK7B2.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.ai.heavy.5.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "ai-fallbacks": { "learn": { "idea": ["Model servers usually fail **slowly**: overloaded or stuck, they accept requests and stall. So the most important number is a timeout on the **first token**, a little above a healthy server's normal time, not a timeout on the whole answer.", "**Retries** multiply load on a fleet that is already struggling: 3 retries is 4 times the load. Keep them few, with backoff, and stop sending to a fleet that is clearly sick (a **circuit breaker**).", "A **fallback** only helps if it fails independently: another region or another provider shares no machines, deploys or quotas. A smaller model of your own is a good way to **degrade on purpose** when quality can drop for a while."], "flow_title": "When the main fleet stalls", "flow": [{ "t": "Timeout", "d": "on the first token, about 2 s" }, { "t": "Retry", "d": "at most once, with backoff" }, { "t": "Fall back", "d": "independent region or provider" }, { "t": "Breaker", "d": "stop trying until it is healthy" }], "key": [{ "term": "Time to first token timeout", "means": "Giving up when no token arrives within a short limit." }, { "term": "Retry amplification", "means": "Each retry adds load: retries + 1 requests per user request." }, { "term": "Fallback", "means": "A second backend that answers when the first fails." }, { "term": "Independent failure", "means": "Two backends that share nothing that can break both." }, { "term": "Graceful degradation", "means": "Answering with less quality instead of not at all." }], "numbers": ["30 s timeout × 4 tries: **2 minutes** of waiting, **4×** the load.", "2 s timeout × 2 tries: about **4 s** before the fallback answers.", "99.5% and 99.9%, independent: about **99.9995%**, about 0.2 minutes down a month."], "how_intro": "The chapters on the left, explained. Press Watch it to replay one.", "how": [{ "title": "Slow failure", "text": ["Long timeouts and retries bury a sick fleet.", "Users wait minutes for an error."], "sim": "live" }, { "title": "Fail fast", "text": ["Short first-token timeout, one retry.", "An independent fallback."], "sim": "live" }, { "title": "Degrade", "text": ["Circuit breaker on a sick fleet.", "A smaller model, on purpose."], "sim": "live" }], "choose": [{ "q": "What timeout do you put on a streaming model call?", "option": [{ "name": "About 2 s to the first token, and a generous one for the whole stream", "grade": "Strong", "text": "Detects a stuck server fast without cutting off long answers.", "sim": "live" }, { "name": "30 s for the whole answer", "grade": "Weak", "text": "Long answers get cut; stuck servers hold users for 30 s.", "sim": "live" }] }, { "q": "Where should the fallback live?", "option": [{ "name": "Another region or provider", "grade": "Strong", "text": "Fails independently of the main fleet.", "sim": "live" }, { "name": "More copies in the same region and deploy", "grade": "Weak", "text": "A regional failure or a bad deploy takes both." }] }], "tradeoffs": [{ "choice": "Retries", "pick": "At most one, with backoff", "over": "Three quick retries", "why": "Retries quadruple load on a struggling fleet." }, { "choice": "Fallback", "pick": "Independent provider or region", "over": "Same region", "why": "Only independent failures add up to higher availability." }, { "choice": "Bad times", "pick": "Smaller model, said openly", "over": "Errors", "why": "A plainer answer beats none." }], "related": ["inference-router"], "interview": { "intro": "Talk about slow failures, first-token timeouts, retry amplification and independent fallbacks.", "when": ["Any product that depends on a model API.", "Asked about availability targets for an AI feature.", "Asked what happens when the provider goes down."], "say": [{ "weak": "We retry if the model fails.", "strong": "A 2 s timeout on the first token, one retry with backoff, then an independent provider; a breaker stops sending to a sick fleet so retries do not multiply its load." }, { "weak": "We have two models for redundancy.", "strong": "Redundancy only counts if failures are independent: 99.5% and 99.9% in different providers gives about 99.9995%, in the same region it does not." }], "traps": ["One long timeout for the whole streamed answer.", "Unlimited quick retries.", "A fallback that shares a region, deploy or quota with the main fleet."] }, "check": [{ "q": "How do model servers usually fail?", "options": ["They refuse at once", "They get slow and stall", "They return wrong answers"], "answer": 1, "why": "Overloaded or stuck servers accept and hang." }, { "q": "What do 3 retries do to a struggling fleet?", "options": ["Nothing", "Up to 4 times the load", "Halve the load"], "answer": 1, "why": "Every retry is another request." }, { "q": "When does a fallback raise availability?", "options": ["Always", "When it fails independently of the main backend", "When it is the same model"], "answer": 1, "why": "1 − (1 − a) × (1 − b) assumes independence." }, { "q": "What does a circuit breaker do for a sick fleet?", "options": ["Restarts it", "Stops sending it traffic until test requests show it is healthy", "Doubles its retries"], "answer": 1, "why": "No time is wasted waiting on it, and it gets room to recover." }] }, "sim": [{ "id": "live", "title": "When nobody answers, live", "live": "ai-fallbacks", "intro": "When a model server breaks, it seldom tells you. It takes your question, very politely, and then it says nothing. So the hard part is not what you do then. The hard part is to notice. And while you wait, somebody waits for you.", "outro": "Wait a short time, try not too often, ask somebody in another house, and remember who was silent. Now your GPUs have stopped talking.", "step": [{ "from": "users", "to": "gw", "msg": "All is well", "kind": "how it works", "t": "Eighty a second, and nothing to think about", "say": "Eighty questions come each second, and five of your own GPUs answer them. The first token is there **in the blink of an eye**, now and then after half a second. There is nobody else who could answer, but why should there be?", "idea": "The best time to look for a helper is when you do not need one.", "panel": "well" }, { "from": "users", "to": "gw", "msg": "Silence", "kind": "problem", "t": "It takes the question and says nothing", "say": 'Somebody brought a new version, and now the GPUs are stuck. They do not say "I am broken". They **take each question and say nothing**. Your program waits for thirty seconds, as somebody once wrote down. People leave after six.', "idea": "A no would have been a gift.", "set": { "sick": 1 }, "panel": "silent" }, { "from": "users", "to": "gw", "msg": "Once more", "kind": "problem", "t": "And once more, and once more", "say": '"Then try again", you think, and set it to **four tries**. Now everyone waits for two minutes and gets nothing all the same. And the poor GPUs are asked four times as often as before. If they had been about to recover, they will not now.', "idea": "Shouting louder does not wake the one who has fainted.", "set": { "tries": 4 }, "panel": "tries" }, { "from": "users", "to": "gw", "msg": "Wait less", "kind": "solution", "t": "Two seconds for the first token", "say": "A healthy server begins after a tenth of a second. So if **after two seconds** not even the first token is there, something is wrong. You need not wait for the whole answer to know that. Two tries, four seconds, and you know.", "idea": "Do not ask how long an answer takes. Ask when it begins.", "set": { "wait": 2, "tries": 2 }, "panel": "wait" }, { "from": "users", "to": "gw", "msg": "Somebody else", "kind": "solution", "t": "A second one to ask", "say": "But knowing is not enough. You need **somebody else** who can answer: another provider, with a model as good as yours. After four seconds of silence the question goes there, and people get what they wanted. It costs a little, for as long as it lasts.", "idea": "Have a second number to call.", "set": { "help": "other" }, "panel": "help" }, { "from": "users", "to": "gw", "msg": "Every time", "kind": "problem", "t": "Everyone waits for four seconds", "say": "It works, but **everyone waits for four seconds** first. The thousandth question goes to the silent GPUs as well, waits twice, and only then goes on. As if nobody had told it. The nine hundred before it all knew.", "idea": "You do not ring at the same empty house each morning.", "panel": "sw" }, { "from": "users", "to": "gw", "msg": "A switch", "kind": "solution", "t": "It remembers who was silent", "say": "Now the router **remembers**. After five silent ones it switches over, and all go straight to the helper. The first token comes in half a second. Only one in fifty still tries the old way. When one of those gets an answer, it switches back.", "idea": "Learn it once, for all.", "set": { "sw": 1 }, "panel": "sw" }, { "from": "users", "to": "gw", "msg": "The same house", "kind": "problem", "t": "The helper is silent too", "say": "Then the power goes out, and the helper **says nothing either**. It stood in the same house, behind the same door. You had two of them, and they broke together. On paper it looked very safe.", "idea": "Two ropes on one hook are one rope.", "set": { "near": 1 }, "panel": "near" }, { "from": "users", "to": "gw", "msg": "Another house", "kind": "solution", "t": "Not the same power, not the same version", "say": "The helper has to be **somewhere else**: another house, other people who bring new versions, another bill. Then it is only bad luck if both are down at once, and that is seconds in a month. If they share something, it is hours.", "idea": "Ask of each pair: what could break both?", "set": { "near": 0 }, "panel": "near" }, { "from": "users", "to": "gw", "msg": "Who helps?", "kind": "trade-off", "t": "As good, or your own", "say": "Another provider is **as good as you**, but it costs money, and it reads what your people write. A small model of your own is cheap and stays with you, but one in five of its answers is poor. For ten minutes, that may be quite all right.", "idea": "Decide before it happens how good it has to be.", "set": { "help": "small" }, "panel": "small" }, { "from": "users", "to": "gw", "msg": "Well again", "kind": "how it works", "t": "It switches back by itself", "say": "The GPUs are repaired. One of the few who still tried **gets an answer**, and the switch goes back. Nobody had to get up at night for that. You keep the two seconds. With less, you would cut off healthy ones that are only a little late.", "idea": "Quick to notice, but not nervous.", "set": { "sick": 0 }, "panel": "wait" }, { "from": "users", "to": "gw", "msg": "All together", "kind": "complete design", "t": "The complete design", "say": "Two seconds for **the first token**, two tries at most, a switch that remembers, and a helper in another house. Here the GPUs are silent once more. Look how little you see of it.", "idea": "It will break. Make it boring.", "set": { "sick": 1, "help": "other" }, "panel": "sum" }] }], "play": { "intro": "The main 70B fleet carries almost everything; a small share already goes to the second provider. Capacities come from this module's GPU model. Kill a server and watch what is left carry the load.", "rps": 30, "flow": [{ "name": "Main answers", "share": 0.95, "path": ["users", "gw", "main"] }, { "name": "Fallback answers", "share": 0.05, "path": ["users", "gw", "other"] }], "node": [{ "id": "gw", "n": 2 }, { "id": "main", "n": 4, "max": 40, "serve": { "gpu": "h100", "model": "70b", "tp": 4, "prompt": 1e3, "output": 250 } }], "goal": [{ "text": "Push traffic until the **main fleet** goes past 100%.", "overload": "main", "hold": 2 }, { "text": "Answer **80** requests a second with under **1%** errors.", "rps": 80, "err": 1, "win": "About 7 copies of 4 H100s: 28 GPUs." }, { "text": "At **60** a second, **kill a server** and keep errors under **1%**.", "rps": 60, "killed": true, "err": 1 }] } } });

// src/js/14-ai-fallbacks.js
{
  let run = function(c, n, seed, keep = true) {
    const M = solve(c), z = keep ? thin(c) : 1, write = M.gen * 1e3;
    return kPlay({ n, rate: c.rps / z, seed, keep, look: 550, *make(r, s) {
      const words = function* (from) {
        const back = function* () {
          yield ["back", "rt", from, 20, "res"];
          yield ["back", "u", "rt", 20, "res"];
        };
        if (keep) for (let i = 1; i < 4; i++) s.at(s.t + write * i / 4, () => s.side(back));
        yield write;
        yield* back();
      };
      yield ["go", "u", "rt", 20, "req"];
      const ask = !c.sick || !c.sw || s.R() < TRY * 3;
      if (ask) {
        yield ["go", "rt", "own", 20, "up"];
        if (!c.sick) {
          yield M.S.prefill * 1e3;
          yield* words("own");
          return;
        }
        for (let i = 0; i < c.tries; i++) {
          yield c.wait * 1e3;
          if (i < c.tries - 1) yield ["go", "rt", "own", 20, "up"];
        }
      }
      if (!M.toHelp) {
        r.bad = 1;
        yield ["back", "u", "rt", 20, "fail"];
        return;
      }
      yield ["go", "rt", "help", 20, "up"];
      yield 300;
      yield* words("help");
    } });
  }, scene = function(c, tight) {
    const N1 = [kPart("u", "client", "People", ...kAt(0, 0), { tag: "" })], E = [];
    if (c.off) return { nodes: N1, edges: E };
    const M = solve(c), two = c.help !== "no";
    N1.push(kPart("rt", "gateway", "Router", ...kAt(3.4, 0), { tag: c.sw ? c.sick ? "switched off" : "watches" : "", state: c.sw && c.sick ? "warm" : "ok" }), kPart("own", "gpu", tight ? "Our GPUs" : N + " of our GPUs", ...kAt(6.7, two ? -1.3 : 0), Object.assign({ n: 4 }, c.sick ? { tag: "Says nothing", state: "over" } : kLoad(M.use))));
    E.push(["u", "rt"], ["rt", "own"]);
    if (two) {
      N1.push(kPart("help", c.help === "small" ? "gpu" : "ext", c.help === "small" ? tight ? "Small one" : "A small model" : tight ? "Another" : "Another provider", ...kAt(7, 1.6), c.near && c.sick ? { tag: "Says nothing", state: "over" } : { tag: M.toHelp > 0.5 ? "answers" : "ready" }));
      E.push(["rt", "help"]);
    }
    return { nodes: N1, edges: E };
  };
  const P = 1e3, O = 250, N = 5, TRY = 0.02, LATE = 0.25, AWAY = 6, PRICE = 2e-3;
  const base = { rps: 80, sick: 0, wait: 30, tries: 1, sw: 0, help: "no", near: 0 };
  const slow = (w) => 0.1 * Math.exp(-w / LATE);
  const solve = kKeep((c) => {
    const own = kaiLoad({ rps: c.rps, n: N, prompt: P, output: O }), first = own.first, silent = c.sick ? 1 : slow(Math.max(0, c.wait - first)), deaf = c.help !== "no" && c.near && c.sick;
    let asks = 0, left = 1;
    for (let i = 0; i < c.tries; i++) {
      asks += left;
      left *= silent;
    }
    const off = c.sick && c.sw, hold = off ? TRY * asks * c.wait : c.sick ? c.tries * c.wait : left * c.tries * c.wait;
    const tiny = (v) => v < 5e-4 ? 0 : v, helped = c.help !== "no" && !deaf ? 1 : 0, over = off ? 1 : left, fail = over * (1 - helped), at = c.help === "small" ? 0.04 : 0.3;
    const see = c.sick ? helped ? hold + at : NaN : first + (1 - left) * 0.1 * LATE, load = off ? TRY * asks : asks, use = c.sick ? 1 : own.use * load, toHelp = tiny(over * helped);
    const gone = c.sick ? helped ? hold > AWAY ? 1 : 0 : 1 : tiny(fail);
    return { first, silent, asks, load, hold, over, toHelp, fail, see, use, busy: use, words: own.words, gen: own.gen, S: own.S, each: kaiEach(own.S), gone, bad: gone, wrong: c.help === "small" ? toHelp * 0.2 : 0, extra: toHelp * c.rps * 3600 * (c.help === "other" ? PRICE : 0) };
  });
  const thin = (c) => Math.max(1, Math.round(c.rps / 5));
  const like = (c, o) => solve(Object.assign({}, c, o)), sec = (v) => isFinite(v) ? kaiSec(v) : "never", part = (v) => v < 5e-4 ? "none" : v > 0.9995 ? "all of them" : v < 0.1 ? (v * 100).toFixed(1) + "%" : kPct(v);
  const PANELS = {
    well: (c, M) => ["When all is well", kRow("Questions", kaiPer(c.rps)) + kRow("First token", kaiSec(M.first), "good") + kRow("Now and then", "half a second") + kRow("GPUs", kPct(M.use) + " busy", "good") + kRow("If not", "nobody else is there", "warm")],
    silent: (c, M) => ["How does it break?", kRow("You ask", "“Hello?”") + kRow("It takes the question", "yes", "good") + kRow("It says “I am broken”", "no", "bad") + kRow("It says", "nothing at all", "bad") + kRow("We wait for", kaiSec(c.wait), "bad") + kRow("People leave after", AWAY + " s") + kRow("Get an answer", kPct(1 - M.gone), M.gone > 0.5 ? "bad" : "good")],
    tries: (c, M) => ["Once more, please", kBars([1, 2, 4].map((t) => {
      const X = like(c, { tries: t });
      return [t === 1 ? "One try" : t + " tries", X.hold, kaiSec(X.hold), t > 2 ? "bad" : "", c.tries === t];
    })) + kRow("Until we give up", kaiSec(M.hold), M.hold > AWAY ? "bad" : "good") + kRow("Questions sent there", kN(c.rps * M.load) + "/s", M.load > 2 ? "bad" : "") + kRow("Instead of", c.rps + "/s")],
    wait: (c, M) => ["How long is too long?", kBars([0.3, 2, 30].map((w) => {
      const X = like(c, { wait: w, sick: 1, sw: 0 });
      return [kaiSec(w), X.hold, kaiSec(X.hold), w === 30 ? "bad" : "", c.wait === w];
    })) + kRow("A healthy one begins", "after " + kaiSec(M.first), "good") + kRow("Healthy, cut", [0.3, 2, 30].map((w) => part(slow(w - M.first))).join(" · ")) + kRow("We wait", "for the first token", "good")],
    help: (c, M) => ["Somebody else", kRow("Our GPUs", c.sick ? "say nothing" : "answer", c.sick ? "bad" : "good") + kRow("First we wait", kaiSec(M.hold), M.hold > 1 ? "warm" : "good") + kRow("Then they answer", c.near && c.sick ? "nothing" : "after " + kaiSec(M.see), c.near && c.sick ? "bad" : "good") + kRow("They get", kaiPer(c.rps * Math.max(M.toHelp, 1e-3))) + kRow("Costs in an hour", c.help === "other" ? kaiUsd(M.extra) : "our own GPU", "warm") + kRow("Give up", kPct(M.gone), M.gone > 0.5 ? "bad" : "good")],
    sw: (c, M) => ["The switch", kRow("Five are silent", "switch off", "good") + kRow("After that", "go straight to help") + kBars([["Each waits", like(c, { sw: 0 }).hold, kaiSec(like(c, { sw: 0 }).hold), "bad", !c.sw], ["With a switch", like(c, { sw: 1 }).hold, kaiSec(like(c, { sw: 1 }).hold), "good", !!c.sw]]) + kRow("A few still try", kPct(TRY)) + kRow("One hears back", "switch on", "good") + kRow("Sent to the sick ones", kaiPer(c.rps * M.load))],
    near: (c, M) => ["Do they break together?", kRow("We are down", "0.5% of the time") + kRow("They are down", "0.1%") + kRow("In another house", "0.5% × 0.1%", "good") + kRow("Both, in a month", "0.2 minutes", "good") + kRow("In the same house", "both at once", "bad") + kRow("That would be", "3.6 hours", "bad") + kRow("Now", c.near ? "the same house" : "another house", c.near ? "bad" : "good")],
    small: (c, M) => ["Whom do you ask?", kRow("The other one", "as good as ours", "good") + kRow("It costs", kaiUsd(like(c, { help: "other", near: 0, sick: 1 }).extra) + " an hour", "warm") + kRow("It sees", "what people write", "warm") + kRow("The small one", "ours, elsewhere", "good") + kRow("Of these", "one in five is poor", "warm") + kRow("Now helps", c.help === "small" ? "the small one" : "the other one")],
    sum: (c, M) => ["The whole design", kRow("Our GPUs", c.sick ? "say nothing" : "answer", c.sick ? "bad" : "good") + kRow("First token", sec(M.see), "good") + kRow("Wait at most", `${kaiSec(c.wait)}, ${c.tries} tries`) + kRow("After five", "go straight on", "good") + kRow("Help comes from", "another house", "good") + kRow("Give up", kPct(M.gone), "good")]
  };
  SD_LIVE["ai-fallbacks"] = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    slow: 1,
    thin,
    legend: [["up", "to a model"], ["fail", "no answer"]],
    warm: () => 9e3,
    cards: (c, M) => [{ k: "see", t: "First token after", v: M.see, fmt: sec, tone: !isFinite(M.see) || M.see > AWAY ? "bad" : M.see > 1 ? "warm" : "good" }, { k: "gone", t: "Give up", v: M.gone, fmt: kPct, tone: M.gone > 0.05 ? "bad" : "good" }, { k: "load", t: "Our GPUs are asked", v: c.rps * M.load, fmt: kaiPer, tone: M.load > 1.5 ? "bad" : "" }, { k: "help", t: "Answered by somebody else", v: M.toHelp, fmt: kPct, tone: "" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Questions", kaiPer], ["sick", "Our GPUs", (v) => v ? "say nothing" : "are well"], ["wait", "We wait for", kaiSec], ["tries", "Tries", kN], ["help", "Help comes from", (v) => ({ no: "nobody", other: "another provider", small: "our small model" })[v]], ["sw", "After a few silent ones", (v) => v ? "we go straight on" : "we try each time"], ["near", "The helper is in", (v) => v ? "the same house" : "another house"]], [["First token after", (M) => M.see, sec, true], ["Give up", (M) => M.gone, kPct, true], ["Questions sent to our GPUs", (M) => M.load, (v) => v < 0.1 ? "hardly any" : v.toFixed(1) + " for each", true]]),
    operate: {
      start: { rps: 80, sick: 1, tries: 4 },
      rps: [10, 100],
      rate: "Questions",
      panels: [["wait", "The wait"], ["tries", "Tries"], ["sw", "The switch"], ["help", "The helper"]],
      segs: [{ k: "sick", t: "Our GPUs", o: [[0, "Are well"], [1, "Say nothing"]] }, { k: "wait", t: "We wait for", o: [[0.3, "0.3 s"], [2, "2 s"], [30, "30 s"]] }, { k: "tries", t: "Tries", o: [[1, "1"], [2, "2"], [4, "4"]] }, { k: "help", t: "Help comes from", o: [["no", "Nobody"], ["other", "Another provider"], ["small", "A small model"]] }, { k: "near", t: "The helper is in", when: (S) => S.help !== "no", o: [[1, "The same house"], [0, "Another house"]] }, { k: "sw", t: "After five silent ones", o: [[0, "Try each time"], [1, "Go straight on"]] }],
      why(c, M) {
        if (!c.sick) return M.silent > 0.01 ? `All is well, but you wait only ${kaiSec(c.wait)}, and **${part(M.silent)}** of the healthy answers begin later than that. You ask twice for nothing.` : `All is well. The first token is there after **${kaiSec(M.first)}**.`;
        if (c.help === "no") return `Our GPUs take each question and say nothing. We wait ${kaiSec(c.wait)}, ${c.tries} times, and then we have **nothing to show**. They are asked ${kN(c.rps * M.load)} times a second.`;
        if (c.near) return `The helper stands **in the same house**, and what made our GPUs sick has made it sick as well.`;
        return `${c.sw ? "Hardly anyone asks our GPUs any more." : `Everyone first waits **${kaiSec(M.hold)}** for our GPUs.`} Then ${c.help === "small" ? "the small model" : "the other provider"} answers. The first token is there after **${kaiSec(M.see)}**${M.gone ? `, and by then people have left` : ""}.`;
      },
      goals: [
        { text: "Our GPUs say nothing. Get people an answer **before they leave** (6 seconds).", test: (c, M) => c.sick && M.gone < 0.01, win: "Wait less, and have somebody else to ask." },
        { text: "Now show the first token in **under half a second**, though they still say nothing.", test: (c, M) => c.sick && M.see < 0.5, win: "Once you know that nobody is in, you need not ring." },
        { text: "They are well again. Do not cut off more than **0.1%** of the healthy answers, and keep the rest as it is.", test: (c, M) => !c.sick && M.silent < 1e-3 && c.sw && c.help !== "no" && !c.near && c.wait <= 2, win: "Quick to notice, and not nervous." }
      ]
    }
  };
}
