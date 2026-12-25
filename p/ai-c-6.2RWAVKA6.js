import {
  AI_OBS,
  AI_SHAPE,
  aiObs
} from "./c.EONXFYIN.js";
import {
  kaiEach,
  kaiGb,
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

// src/js/gen/design.SD_CONCEPTS.ai.heavy.6.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "ai-observability": { "learn": { "idea": ["AI services fail quietly: the answer arrives on time with status 200 and is wrong, or costs twice as much. Watch two layers. **Counters** on every request (tokens in and out, time to first token, errors, model, cost) are tiny and catch load and cost problems in minutes.", "Quality needs the text. Keep a **sample** of full traces (prompt, retrieved chunks, answer), **grade** them automatically, and treat the quality score as a metric with an alert. In the lab, 43 graded answers show a fall from 85% to 70%; at 1% sampling that takes about a minute, and keeping 100% only multiplies storage by 100.", "Traces are customer data. Mask personal details before they leave the service, keep them for a fixed time, and log who reads them."], "flow_title": "Every request", "flow": [{ "t": "Counters", "d": "every request: tokens, time, errors, cost" }, { "t": "Sample", "d": "1% keep text, personal details masked" }, { "t": "Grade", "d": "a grader marks each kept answer" }, { "t": "Alert", "d": "on counters and on the quality score" }], "key": [{ "term": "Counter", "means": "A number recorded for every request: tokens, time to first token, errors, cost." }, { "term": "Trace", "means": "The full record of one request: prompt, retrieved chunks, tool calls, answer, timings." }, { "term": "Sampling", "means": "Keeping full traces for only a share of requests." }, { "term": "Quality score", "means": "The share of sampled answers a grader marks good, tracked like any metric." }, { "term": "Redaction", "means": "Masking personal details before a trace is stored." }], "numbers": ["100 requests a second, 6 KB per full trace, 30 days: **1,555 GB** at 100%, **15.5 GB** at 1%, **155 MB** at 0.01%.", "Grading every answer with an 8B grader: about **$778** a day; 1%: about **$7.78**.", "43 graded answers show 85% → 70%: about **1 minute** at 1%, **72 minutes** at 0.01%, **never** with timings only.", "Doubled prompts: caught by the token counter in **5 minutes**; each answer costs **80%** more meanwhile."], "how_intro": "The chapters on the left, explained. Press Watch it to replay one.", "how": [{ "title": "Counters", "text": ["Every request, a few bytes.", "Catch cost and load bugs."], "sim": "live" }, { "title": "Graded samples", "text": ["Quality needs the text.", "A small sample is enough."], "sim": "live" }, { "title": "Privacy", "text": ["Mask before storing.", "Fixed retention, logged access."], "sim": "live" }], "choose": [{ "q": "How much of the text do you keep?", "option": [{ "name": "A small sample, masked and graded; counters for everything", "grade": "Strong", "text": "Fast quality alerts for a hundredth of the storage.", "sim": "live" }, { "name": "Every prompt and answer, forever", "grade": "Weak", "text": "1,555 GB a month and every customer's words at risk." }] }, { "q": "Prompts suddenly double in size. What catches it?", "option": [{ "name": "A tokens-per-request counter with an alert", "grade": "Strong", "text": "Covers every request; fires in one window.", "sim": "live" }, { "name": "Reading sampled traces by hand", "grade": "Weak", "text": "Someone has to happen to look." }] }], "tradeoffs": [{ "choice": "Text kept", "pick": "A sample", "over": "Everything", "why": "1% alerted as fast as 100% in the lab, for 1% of the storage and grading." }, { "choice": "Quality signal", "pick": "Graded samples with an alert", "over": "Errors and latency", "why": "Wrong answers return status 200." }, { "choice": "Personal data", "pick": "Masked in the service", "over": "Masked later", "why": "What never leaves cannot leak." }], "related": ["eval-platform"], "interview": { "intro": "Explain how you would know an AI feature got worse, cheaper or slower, without storing everything.", "when": ["Any production LLM feature.", "Asked how you monitor model quality.", "Asked about logging prompts and privacy."], "say": [{ "weak": "We log all prompts and responses.", "strong": "Counters for every request, and a 1% sample of masked traces graded automatically; the quality score has its own alert. That alerts on an 85% to 70% drop in about a minute at 100 requests a second." }, { "weak": "We alert on errors and latency.", "strong": "Errors and latency miss quiet failures: a broken index still returns 200 on time. We alert on tokens per request, cost and a graded quality score too." }], "traps": ["Only errors and latency.", "Storing every prompt and answer without masking.", "No baseline, so a doubled prompt looks normal."] }, "check": [{ "q": "Retrieval breaks and answers get worse. Which signal shows it?", "options": ["The error rate", "A graded quality score from sampled traces", "Time to first token"], "answer": 1, "why": "Nothing errors and the timings are normal." }, { "q": "Why keep only 1% of full traces?", "options": ["The law requires it", "It answers the quality question almost as fast, for 1% of the storage, grading and risk", "Traces are useless"], "answer": 1, "why": "43 graded answers are enough to see the drop in the lab." }, { "q": "Which incident is caught the same way at any sampling rate?", "options": ["Worse answers", "Prompts doubling in size", "A grader bug"], "answer": 1, "why": "Token counters cover every request." }, { "q": "Where are personal details masked?", "options": ["In the trace store", "In the service, before the trace is sent", "In the dashboard"], "answer": 1, "why": "Then the pipeline and store never hold them." }] }, "sim": [{ "id": "live", "title": "Everything green, and wrong, live", "live": "ai-observability", "intro": "Your assistant answers a hundred questions a second. You watch it as you watch any program: is it up, is it quick, are there errors? For a shop or a login that is enough. But an assistant can fail in a way that no lamp shows.", "outro": "Numbers for all, a few whole talks, clean ones, and an alarm that says what to do. Now something will go wrong. When do you notice?", "step": [{ "from": "users", "to": "app", "msg": "All green", "kind": "how it works", "t": "Up, quick, and no errors", "say": "A hundred questions a second go in, and a hundred answers come out. The servers are up, the first token is there quickly, and **nothing has failed**. You can go to lunch.", "idea": "A thermometer that only knows on and off.", "panel": "green" }, { "from": "users", "to": "app", "msg": "Twice", "kind": "problem", "t": "Nothing is broken, only dear", "say": "On Tuesday somebody changes the program that builds the prompts. By mistake it puts **the whole talk in twice**. The answers are as good as ever, so nobody complains. But each one now costs 80 percent more, all day long.", "idea": "A tap that drips where nobody hears it.", "set": { "bug": "twice" }, "panel": "twice" }, { "from": "users", "to": "app", "msg": "Count", "kind": "solution", "t": "A few numbers for every answer", "say": "So the service writes down **a few numbers for every answer**: tokens in and out, how long it took, which version, what it cost. That is hardly any data. If the tokens double, an alarm goes off after five minutes.", "idea": "What you count, you can miss.", "set": { "count": 1 }, "panel": "count" }, { "from": "users", "to": "app", "msg": "Half a library", "kind": "problem", "t": "No number moves", "say": "On Thursday the search is built anew, and **half of the pages are missing**. The answers come just as quickly and are just as long. But now only 70 in a hundred are good, not 85. Your numbers do not see it. They cannot read.", "idea": "All green, and wrong.", "set": { "bug": "half" }, "panel": "half" }, { "from": "users", "to": "app", "msg": "Read some", "kind": "solution", "t": "One in a hundred, with a mark", "say": "So you keep **one whole talk in a hundred**: the question, the pages that were found, the answer. A second model reads them and gives a mark. That is 60 a minute, and it takes 43 to be sure. After a minute somebody is woken up.", "idea": "You do not have to taste the whole soup.", "set": { "keep": 0.01 }, "panel": "marks" }, { "from": "users", "to": "app", "msg": "How many?", "kind": "trade-off", "t": "Too few is late, all is dear", "say": "With one in ten thousand it would take **more than an hour**. If you kept them all, you would need 1.5 terabytes and almost 800 dollars a day for the marks, and would know it no sooner. One in a hundred is plenty here.", "idea": "More is not more.", "panel": "share" }, { "from": "users", "to": "app", "msg": "Ann's number", "kind": "problem", "t": "People write what they like", "say": "Look at what is in there now: **names, telephone numbers**, sometimes an illness. The whole team can read it, and it stays there for ever. Nobody planned that. It just came along with the answers.", "idea": "You wanted to watch the machine, not the people.", "panel": "mask" }, { "from": "users", "to": "app", "msg": "Take it out", "kind": "solution", "t": "Before it is kept", "say": "Names and numbers are taken out **before the talk is stored**. An answer can still be marked without them. After thirty days it is deleted, and only a few people may look at it at all. What you do not have, nobody can steal.", "idea": "A good memory is also a discreet one.", "set": { "mask": 1 }, "panel": "mask" }, { "from": "users", "to": "app", "msg": "A good alarm", "kind": "how it works", "t": "It says what to do", "say": "An alarm at three in the morning must **say what is worse**, since when, and since which version. It shows three bad answers, and the way back to yesterday's version. And it does not ring for a single bad one, or soon nobody will hear it.", "idea": "Wake people only when they can do something.", "panel": "alarm" }, { "from": "users", "to": "app", "msg": "All together", "kind": "complete design", "t": "The complete design", "say": "**Numbers for every answer**, one whole talk in a hundred, without names and with a mark, and alarms that say what to do. Dearer is seen in five minutes, and worse in one.", "idea": "Now green means that it is really good.", "set": { "bug": "none" }, "panel": "sum" }] }], "play": { "intro": "Every request reaches the model and sends counters down the telemetry pipeline; 1% also keep their text and are graded. Capacities come from this module's models: one H100 grader handles about 21 grades a second. Does the grader ever need a second server?", "rps": 100, "flow": [{ "name": "Answers", "share": 0.99, "path": ["users", "app", "gpu", "pipe"] }, { "name": "Graded samples", "share": 0.01, "path": ["users", "app", "gpu", "pipe", "traces", "judge"] }], "node": [{ "id": "app", "n": 2 }, { "id": "gpu", "n": 6, "max": 60, "serve": { "gpu": "h100", "model": "8b", "prompt": 1e3, "output": 250 } }, { "id": "pipe", "n": 1 }, { "id": "traces", "n": 1 }, { "id": "judge", "n": 1, "max": 10, "serve": { "gpu": "h100", "model": "8b", "prompt": 1400, "output": 50 } }], "goal": [{ "text": "Push traffic until the **model** goes past 100%.", "overload": "gpu", "hold": 2 }, { "text": "Answer **500** requests a second with under **1%** errors.", "rps": 500, "err": 1, "win": "About 26 H100s answer; one grader handles the 5 graded samples a second." }, { "text": "At **400** a second, **kill a server** and keep errors under **1%**.", "rps": 400, "killed": true, "err": 1 }] } } });

// src/js/14-ai-observability.js
{
  let run = function(c, n, seed, keep = true) {
    const M = solve(c), z = keep ? thin(c) : 1;
    let i = 0;
    const every = c.keep >= 1 ? 1 : c.keep >= 0.01 ? 5 : 16;
    return kaiTalk({ n, rate: c.rps / z, seed, keep, stream: 0, hop: 80, look: 320, path: ["u", "app", "gpu"], read: c.bug === "twice" ? 0.4 : 0.2, write: 1.1, cls: "req", also: (s) => {
      if (c.count) for (let k = 1; k < 300; k++) s.at(k * 260, () => s.side(function* () {
        yield ["go", "app", "num", 420, "ask"];
        if (M.seen && c.bug === "twice" && k % 4 === 0) yield ["go", "num", "man", 420, "fail"];
      }));
      if (c.keep) for (let k = 1; k < 400; k++) s.at(k * 220 * every, () => s.side(function* () {
        yield ["go", "app", "tr", 420, c.mask ? "up" : "wait"];
        yield ["go", "tr", "judge", 420, "up"];
        if (c.bug === "half" && k % 2 === 0 && M.seen) yield ["go", "judge", "man", 420, "fail"];
      }));
      i++;
    } });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", "People", ...kAt(0, -0.8))], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c), man = c.count || c.keep;
    N.push(kPart("app", "app", "The service", ...kAt(3, -0.8), { tag: "no errors" }), kPart("gpu", "gpu", "The model", ...kAt(6.6, -1.4), { tag: c.bug === "twice" ? "reads twice as much" : c.bug === "half" ? "half the pages gone" : "", state: c.bug === "none" ? "ok" : "warm" }));
    E.push(["u", "app"], ["app", "gpu"]);
    if (c.count) {
      N.push(kPart("num", "monitor", "Counts", ...kAt(3.2, 2.1), { low: 1, tag: c.bug === "twice" ? "tokens ×2" : "all fine", state: c.bug === "twice" ? "over" : "ok" }));
      E.push(["app", "num"]);
    }
    if (c.keep) {
      N.push(kPart("tr", "blob", tight ? "Kept" : "Kept talks", ...kAt(6.3, 1), { small: 1, tag: kPct(c.keep) + " of all" }), kPart("judge", "gpu", tight ? "Marks" : "Gives marks", ...kAt(8, 2.9), { small: 1, low: 1, tag: kPct(M.good) + " good", state: c.bug === "half" ? "over" : "ok" }));
      E.push(["app", "tr"], ["tr", "judge"]);
    }
    if (man) {
      N.push(kPart("man", "client", "On call", ...kAt(0.2, 2.4), { small: 1, low: 1, tag: c.bug !== "none" && M.seen ? "woken up" : "sleeps", state: c.bug !== "none" && M.seen ? "warm" : "ok" }));
      if (c.count) E.push(["num", "man"]);
      if (c.keep) E.push(["judge", "man"]);
    }
    return { nodes: N, edges: E };
  };
  const TELL = 6 * 3600;
  const ONE = aiServe(AI_SHAPE), TWO = aiServe({ prompt: 2 * AI_SHAPE.prompt, output: AI_SHAPE.output });
  const base = { rps: 100, bug: "none", count: 0, keep: 0, mask: 0 };
  const solve = kKeep((c) => {
    const O = aiObs(Math.max(1e-9, c.keep), c.keep ? "full" : "none", c.bug === "twice" ? "tokens" : "quality", c.rps), found = c.bug === "none" ? 0 : c.bug === "twice" ? c.count ? O.detect : TELL : c.keep ? Math.max(60, O.need / (c.rps * 60 * c.keep) * 60) : TELL;
    const good = c.bug === "half" ? AI_OBS.p1 : AI_OBS.p0, each = c.bug === "twice" ? kaiEach(TWO) : kaiEach(ONE), more = (kaiEach(TWO) - kaiEach(ONE)) * c.rps;
    return { O, found, seen: c.bug === "none" ? 1 : found < TELL ? 1 : 0, good, each, more, wrong: c.bug === "half" ? c.rps * (AI_OBS.p0 - AI_OBS.p1) * found : 0, lost: c.bug === "twice" ? more * found : 0, store: c.keep ? O.stored : 0, judge: c.keep ? O.judgeDay : 0, need: O.need, minute: c.rps * 60 * c.keep, use: 0.5, busy: 0.5, bad: 0 };
  });
  const thin = (c) => Math.max(1, Math.round(c.rps / 5));
  const like = (c, o) => solve(Object.assign({}, c, o)), time = (s) => !s ? "nothing to find" : s < 5400 ? Math.max(1, Math.round(s / 60)) + " min" : Math.round(s / 3600) + " hours", gb = (v) => kaiGb(v * 1e9), share = (v) => v ? (v * 100).toFixed(v < 1e-3 ? 2 : 0) + "%" : "none";
  const PANELS = {
    green: (c, M) => ["All lights are green", kRow("Servers", "up", "good") + kRow("Errors", "0", "good") + kRow("First token", "as always", "good") + kRow("Are the answers right?", "nobody asks", "warm") + kRow("What does it cost?", "the bill will say", "warm")],
    twice: (c, M) => ["Everything is in there twice", kBars([["Before", 1e3, "1,000"], ["Since today", 2e3, "2,000", "bad"]]) + kRow("Shown", "tokens in a prompt") + kRow("The answers", "are as good as ever") + kRow("Each costs", "+" + Math.round((kaiEach(TWO) / kaiEach(ONE) - 1) * 100) + "%", "bad") + kRow("In a day", kaiUsd(M.more * 86400) + " more", "bad") + kRow("Seen after", time(M.found), M.seen ? "good" : "bad")],
    count: (c, M) => ["A few numbers for each", kRow("Tokens in and out", "1,000 and 250") + kRow("First token, whole time", "") + kRow("Which version", "of prompt and model") + kRow("What it costs", kaiUsd(M.each)) + kRow("That is", "some 100 bytes", "good") + kRow("Kept for", "every single answer", "good") + kRow("Twice the tokens?", "an alarm in 5 min", "good")],
    half: (c, M) => ["Half of the pages are gone", kRow("Errors", "0", "good") + kRow("Tokens, time, cost", "as always", "good") + kBars([["Good before", AI_OBS.p0, kPct(AI_OBS.p0), "good"], ["Good now", M.good, kPct(M.good), "bad"]]) + kRow("The counts say", "all is well", "bad") + kRow("Seen after", time(M.found), M.seen ? "good" : "bad")],
    marks: (c, M) => ["A few whole talks, marked", kRow("Kept", share(c.keep) + " of all") + kRow("Marked in a minute", kN(M.minute)) + kRow("Needed to be sure", String(M.need)) + kRow("An alarm after", time(M.found), "good") + kRow("Marks cost", kaiUsd(M.judge) + " a day", "good") + kRow("Worse till then", kN(M.wrong), "warm")],
    share: (c) => ["How many do you need?", kBars([1e-4, 0.01, 1].map((k) => {
      const x = like(c, { keep: k, bug: "half" });
      return [share(k), x.found, time(x.found), x.found > 900 ? "bad" : "good", k === c.keep];
    })) + kBars([0.01, 1].map((k) => {
      const x = like(c, { keep: k });
      return ["Store " + share(k), x.store, gb(x.store), k === 1 ? "bad" : "good", k === c.keep];
    })) + kRow("Marks for all", kaiUsd(like(c, { keep: 1 }).judge) + " a day", "bad")],
    mask: (c) => ["What do people write?", kRow("“I am", c.mask ? "[name]," : "Ann Miller,", c.mask ? "good" : "bad") + kRow("my number is", c.mask ? "[number]," : "555 0142,", c.mask ? "good" : "bad") + kRow("where is my parcel?”", "") + kRow("Can it be marked?", "yes, all the same", "good") + kRow("Kept for", "30 days, then gone") + kRow("Who may read it?", c.mask ? "a few, by name" : "the whole team", c.mask ? "good" : "bad")],
    alarm: () => ["A good alarm", kRow("Says", "what is worse") + kRow("Since", "when, which version") + kRow("Shows", "three bad answers", "good") + kRow("And the way back", "to yesterday", "good") + kRow("One bad answer", "wakes nobody", "good") + kRow("Ten false alarms", "and nobody looks", "warm")],
    sum: (c, M) => ["The whole design", kRow("Numbers", "for every answer", "good") + kRow("Whole talks", share(c.keep), "good") + kRow("Names", c.mask ? "taken out" : "still in there", c.mask ? "good" : "bad") + kRow("More tokens, seen in", time(like(c, { bug: "twice" }).found), "good") + kRow("Worse answers, in", time(like(c, { bug: "half" }).found), "good") + kRow("Store", gb(M.store)) + kRow("Marks", kaiUsd(M.judge) + " a day")]
  };
  SD_LIVE["ai-observability"] = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    slow: 1,
    thin,
    legend: [["ask", "numbers"], ["up", "a kept talk"], ["fail", "an alarm"]],
    warm: () => 5e3,
    cards: (c, M) => [{ k: "err", t: "Errors", v: 0, fmt: () => "none", tone: "good" }, { k: "good", t: "Good answers", v: M.good, fmt: kPct, tone: c.bug === "half" ? "bad" : "good" }, { k: "each", t: "An answer costs", v: M.each, fmt: kaiUsd, tone: c.bug === "twice" ? "bad" : "" }, { k: "found", t: "Somebody notices after", v: M.found, fmt: (v) => v ? time(v) : "–", tone: !M.found ? "" : M.found > 900 ? "bad" : "good" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Questions", (v) => kN(v) + "/s"], ["bug", "What is wrong", (v) => ({ none: "nothing", twice: "prompts are twice as long", half: "half of the pages are missing" })[v]], ["count", "Numbers", (v) => v ? "for every answer" : "none"], ["keep", "Whole talks kept", share], ["mask", "Names", (v) => v ? "are taken out" : "stay in there"]], [["Somebody notices after", (M) => M.found || null, time, true], ["Good answers", (M) => M.good, kPct, false], ["Store", (M) => M.store, (v) => v ? gb(v) : "nothing", true]]),
    operate: {
      start: { bug: "half", count: 1 },
      rps: [10, 1e3],
      rate: "Questions",
      panels: [["marks", "The marks"], ["share", "How many?"], ["twice", "The tokens"], ["mask", "The names"]],
      segs: [{ k: "bug", t: "What is wrong", o: [["none", "Nothing"], ["twice", "Prompts twice as long"], ["half", "Pages missing"]] }, { k: "count", t: "Numbers", o: [[0, "None"], [1, "For every answer"]] }, { k: "keep", t: "Whole talks kept", o: [[0, "None"], [1e-4, "0.01%"], [0.01, "1%"], [1, "All"]] }, { k: "mask", t: "Names", when: (S) => !!S.keep, o: [[0, "Stay in"], [1, "Taken out"]] }],
      why(c, M) {
        if (c.bug === "none") return `Nothing is wrong just now. The question is **who would notice**, and how soon.`;
        if (!M.seen) return `${c.bug === "twice" ? "The answers are fine, only dearer, and nobody counts tokens." : "No error, no delay, only worse answers. Counting does not show that."} It takes **${time(M.found)}** until enough people have complained.`;
        if (c.bug === "twice") return `Tokens are counted for every answer, so five minutes of twice as many are enough. The alarm comes after **${time(M.found)}**.`;
        return `${kN(M.minute)} talks a minute are kept and marked, and it takes ${M.need} to be sure. So the alarm comes after **${time(M.found)}**.${c.keep >= 1 ? ` But that needs ${gb(M.store)} and ${kaiUsd(M.judge)} a day.` : ""}${c.mask ? "" : " And people’s names are in there."}`;
      },
      goals: [
        { text: "Half of the pages are missing. Notice it **within 15 minutes**.", test: (c, M) => c.bug === "half" && M.seen && M.found <= 900, win: "You have to look at some answers. Not at all of them." },
        { text: "The same, with **under 50 GB** kept, and **no names** in it.", test: (c, M) => c.bug === "half" && M.seen && M.found <= 900 && M.store < 50 && c.mask, win: "A small sample is enough, and it can be a clean one." },
        { text: "Only **10 questions** a second. Still notice it **within 15 minutes**.", test: (c, M) => c.rps < 10.4 && c.bug === "half" && M.seen && M.found <= 900 && c.mask, win: "With fewer questions, the same share takes longer to be sure." }
      ]
    }
  };
}
