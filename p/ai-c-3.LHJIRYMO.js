import {
  kaiLoad,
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
  kCurve,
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

// src/js/gen/design.SD_CONCEPTS.ai.heavy.3.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "ai-cost": { "learn": { "idea": ["A per-token API has a **flat price per request**: tokens in × input price + tokens out × output price. Your own GPUs have a **flat price per hour**: whatever arrives shares it. Cost per request on your own GPUs = GPU cost a day ÷ requests a day, so it falls as the GPUs get busier.", "The lines cross where GPU cost a day ÷ API price per request = requests a day. For two H100s ($330 a day) against $0.002 a request that is about **165,000** a day. Below it the API is cheaper; well above it, with GPUs kept busy, owning them is.", "The GPU bill is a floor: people, monitoring, upgrades and spare copies come on top, and a bigger model moves the line. Many products own the steady base and send spikes to an API. Either way, **log tokens per request**: every estimate starts from them."], "flow_title": "Price a request", "flow": [{ "t": "Tokens", "d": "log in and out per request" }, { "t": "API", "d": "tokens × price per million" }, { "t": "Own", "d": "GPU cost a day ÷ requests a day" }, { "t": "Cross", "d": "GPU cost ÷ API price" }], "key": [{ "term": "Cost per request", "means": "What one request costs, all in." }, { "term": "Utilisation", "means": "The share of paid GPU time doing useful work." }, { "term": "Break-even volume", "means": "The daily volume where both options cost the same." }, { "term": "Per-token pricing", "means": "Paying an API per million input and output tokens." }], "numbers": ["Example tier $1 / $4 per million: 1,000 + 250 tokens = **$0.002** a request.", "Two H100s: about **$330** a day. 10,000 a day: **$0.033** each; 1 million: about **$0.0005**.", "Break-even for the 8B model against $0.002: about **165,000** requests a day."], "how_intro": "The chapters on the left, explained. Press Watch it to replay one.", "how": [{ "title": "Per token", "text": ["Flat price per request.", "Nothing to run."], "sim": "live" }, { "title": "Own GPUs", "text": ["Flat price per hour.", "Cheap only when busy."], "sim": "live" }, { "title": "Mix", "text": ["Own the base, rent the spikes.", "Log tokens always."], "sim": "live" }], "choose": [{ "q": "A new feature will start at about 5,000 requests a day. Where do you run the model?", "option": [{ "name": "A per-token API, logging tokens, revisiting at higher volume", "grade": "Strong", "text": "Two idle GPUs would cost many times more per request.", "sim": "live" }, { "name": "Your own GPUs from day one", "grade": "Weak", "text": "Busy well under 1% of the time." }] }, { "q": "Traffic is now 2 million a day, steady, with rare spikes. What do you do?", "option": [{ "name": "Own GPUs sized for the daily peak, API for rare spikes", "grade": "Strong", "text": "Busy GPUs, no idle copies for one day a month.", "sim": "live" }, { "name": "Own GPUs sized for the biggest spike", "grade": "Weak", "text": "Idle most of the month." }] }], "tradeoffs": [{ "choice": "Low volume", "pick": "Per-token API", "over": "Own GPUs", "why": "Idle GPUs make every request expensive." }, { "choice": "High, steady volume", "pick": "Own GPUs, kept busy", "over": "API", "why": "Past break-even each extra request is nearly free." }, { "choice": "Spikes", "pick": "Overflow to an API", "over": "GPUs for the spike", "why": "Capacity bought for one day a month waits the rest." }], "related": [], "interview": { "intro": "Price a request both ways out loud, then name the break-even and what the sum leaves out.", "when": ["Build or buy for an AI feature.", "Asked for the cost of a model-backed product.", "Asked when to move off a hosted API."], "say": [{ "weak": "Self-hosting is cheaper.", "strong": "Two H100s are $330 a day; against $0.002 a request the break-even is about 165,000 requests a day, and only with the GPUs kept busy." }, { "weak": "APIs are expensive.", "strong": "At 10,000 a day an API costs $0.002 a request against $0.033 on two mostly idle GPUs." }], "traps": ["Comparing a busy GPU's cost per token with an API price.", "Forgetting the minimum fleet for failures.", "Leaving out people and operations."] }, "check": [{ "q": "Why are own GPUs expensive per request at low volume?", "options": ["GPUs are slow", "They cost the same every hour, busy or not", "Tokens cost more"], "answer": 1, "why": "Few requests share the whole bill." }, { "q": "How do you find the break-even volume?", "options": ["GPU cost a day ÷ API price per request", "API price × GPUs", "Tokens ÷ seconds"], "answer": 0, "why": "That is where both cost the same." }, { "q": "What is the best use of an API alongside your own GPUs?", "options": ["Nothing", "Taking spikes and overflow", "Only testing"], "answer": 1, "why": "Own the steady base, rent the peaks." }, { "q": "What does the GPU bill leave out of self-hosting cost?", "options": ["Nothing", "People, monitoring, upgrades and spare capacity", "Electricity is always extra"], "answer": 1, "why": "The GPU bill is the floor." }] }, "sim": [{ "id": "live", "title": "Pay for each, or own the machine, live", "live": "ai-cost", "intro": "There is a new helper in your app, and it needs a large model. You can pay a provider for each answer. Or you can rent GPUs and run a model yourself. Everybody tells you that one of the two is much cheaper. They do not agree which.", "outro": "Few answers, a provider. Many, your own GPUs. And both for the wild days. Now work it out for yourself.", "step": [{ "from": "users", "to": "app", "msg": "Ten thousand a day", "kind": "how it works", "t": "You pay for each answer", "say": "Your helper is new, and people ask it **ten thousand things a day**. That is one question every eight seconds. For each answer the provider takes a fifth of a cent. That makes twenty dollars a day, and nothing on a day when nobody asks.", "idea": "A taxi waits for nobody, and costs nothing then.", "panel": "api" }, { "from": "users", "to": "app", "msg": "Your own", "kind": "problem", "t": "Three hundred dollars, and hardly a trip", "say": "Our own is cheaper, says somebody. So you rent **two GPUs**, because one may fail. They cost 330 dollars a day, busy or not. One answer now costs three cents, sixteen times as much as before.", "idea": "A car in front of the door that is never driven.", "set": { "way": "own" }, "panel": "own" }, { "from": "users", "to": "app", "msg": "They wait", "kind": "insight", "t": "You pay for the hours, not for the work", "say": "The GPUs could do **more than four million** answers a day. You have ten thousand. All of a day's work is done in seven minutes, and the rest of the time they stand there. That is what you are paying for.", "idea": "Not the GPU is dear. The waiting is.", "panel": "idle" }, { "from": "users", "to": "app", "msg": "A million", "kind": "improvement", "t": "Now it is the other way round", "say": "A year later people ask **a million times a day**. The provider would take 2,000 dollars for it, every day. Three GPUs of your own can do it for 500, even in the busiest hour. One answer costs a quarter.", "idea": "Now the car drives all day.", "set": { "rps": 12, "n": 3 }, "panel": "many" }, { "from": "users", "to": "app", "msg": "The crossing", "kind": "how it works", "t": "From when does it pay?", "say": "You can work it out **on a napkin**. Two GPUs cost 330 dollars a day. One answer costs 0.2 cents. Divide the one by the other, and you get about 165,000 answers a day. Below that, pay for each. Well above it, have your own.", "idea": "One division is worth more than ten opinions.", "panel": "cross" }, { "from": "users", "to": "app", "msg": "A wild day", "kind": "problem", "t": "Ten times as many, and nobody told you", "say": "Then somebody well known **writes about you**. Today ten times as many people come. Your three GPUs are full in a minute, and everybody waits. You would need seven, and you will not get them in the next five minutes.", "idea": "On the best day of the year you look your worst.", "set": { "burst": 1 }, "panel": "burst" }, { "from": "users", "to": "app", "msg": "Both", "kind": "solution", "t": "Your own first, and help for the rest", "say": "So you have **both**. Your GPUs take as much as they do well, and the rest goes to the provider. Today is a dear day, but nobody waits. On all other days, hardly anybody goes there, and you pay as little as before.", "idea": "A car for every day, a taxi when all the cousins come.", "set": { "way": "mix" }, "panel": "mix" }, { "from": "users", "to": "app", "msg": "A new price", "kind": "trade-off", "t": "And there is no crossing any more", "say": "Next spring a provider offers a model that is good enough for **a seventh of the price**. At that price your own GPUs are never cheaper, however many people come: they have to be enough for the busiest hour, and rest in all the others. What was right last year is wrong now.", "idea": "Write the sum down, so that you can do it again.", "set": { "price": "low", "burst": 0 }, "panel": "price" }, { "from": "users", "to": "app", "msg": "Not on the bill", "kind": "trade-off", "t": "Who gets up at night?", "say": "Own GPUs need **somebody who looks after them**, also at three in the morning. For that, your data stays at home, and the model does what you taught it. A provider takes all that work off you, and may change the price or the model.", "idea": "Count people, too, not only machines.", "panel": "hidden" }, { "from": "users", "to": "app", "msg": "All together", "kind": "complete design", "t": "The complete design", "say": "You know **what one answer costs**, and from when your own GPUs pay. They do the everyday work and are busy with it. The provider helps on the wild days. And twice a year you do the sum again.", "idea": "It is not about taste. It is a division.", "set": { "price": "mid" }, "panel": "sum" }] }], "play": { "intro": "Steady traffic on your own 8B copies, with a share going to a per-token API. Capacities and GPU prices come from this module's GPU model; the API has no capacity limit here.", "rps": 40, "flow": [{ "name": "Own GPUs", "share": 0.8, "path": ["users", "app", "gpu"] }, { "name": "API overflow", "share": 0.2, "path": ["users", "app", "api"] }], "node": [{ "id": "app", "n": 2 }, { "id": "gpu", "n": 3, "max": 60, "serve": { "gpu": "h100", "model": "8b", "prompt": 1e3, "output": 250 } }], "goal": [{ "text": "Push traffic until **your GPUs** go past 100%.", "overload": "gpu", "hold": 2 }, { "text": "Carry **200** requests a second with under **1%** errors.", "rps": 200, "err": 1, "win": "About 8 copies of your own for 80% of the traffic; the API takes the rest with no capacity to plan." }, { "text": "At **150** a second, **kill a server** and keep errors under **1%**.", "rps": 150, "killed": true, "err": 1 }] } } });

// src/js/14-ai-cost.js
{
  let crossing = function(one) {
    for (let n = 2; n < 400; n++) {
      const d = n * DAY / one;
      if (d <= n * S8.rps * FULL / WAVE * 86400) return d;
    }
    return Infinity;
  }, run = function(c, n, seed, keep = true) {
    const M = solve(c), z = keep ? thin(c) : 1, g = M.L.stuck ? S8.gen : M.L.gen;
    return kaiTalk({
      n,
      rate: Math.max(0.3, M.now / z),
      seed,
      keep,
      even: M.now < 1,
      say: 4,
      seats: { gpu: M.stuck ? Math.max(4, Math.round(S8.batch * c.n / z)) : 1e6, api: 1e6 },
      path: (s, r) => {
        r.api = s.R() < M.out / M.now && c.way !== "own";
        return ["u", "app", r.api ? "api" : "gpu"];
      },
      read: (s, r) => r.api ? THERE : S8.prefill,
      write: (s, r) => r.api ? 1.6 : g - S8.prefill
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", "People", ...kAt(0, 0), { tag: c.burst ? "ten times as many" : "", state: c.burst ? "warm" : "ok" })], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c), two = c.way === "mix";
    N.push(kPart("app", "app", tight ? "Service" : "Your service", ...kAt(3.2, 0)));
    E.push(["u", "app"]);
    if (c.way !== "api") {
      N.push(kPart("gpu", "gpu", c.n + " own GPUs", ...kAt(6.7, two ? -1.5 : 0), Object.assign({ n: Math.min(4, c.n) }, kLoad(M.use))));
      E.push(["app", "gpu"]);
    }
    if (c.way !== "own") {
      N.push(kPart("api", "ext", "A provider", ...kAt(6.7, two ? 1.7 : 0), { tag: two ? kPct(M.out / M.now) + " go there" : "pay for each", low: two ? 1 : 0 }));
      E.push(["app", "api"]);
    }
    return { nodes: N, edges: E };
  };
  const P = 1e3, O = 250, PRICE = { low: [0.15, 0.6], mid: [1, 4] }, WAVE = 3, FULL = 0.7, THERE = 0.3;
  const S8 = aiServe({ prompt: P, output: O }), DAY = S8.usdHour * 24;
  const base = { rps: 0.12, way: "api", price: "mid", n: 2, burst: 0 };
  const solve = kKeep((c) => {
    const one = (P * PRICE[c.price][0] + O * PRICE[c.price][1]) / 1e6, day = c.rps * 86400, now = c.rps * (c.burst ? 10 : 1), top = c.n * S8.rps, own = c.way === "api" ? 0 : c.way === "own" ? now : Math.min(now, top * FULL), out = now - own, L = kaiLoad({ rps: Math.max(1e-6, own), n: c.n, prompt: P, output: O });
    const need = Math.max(2, Math.ceil(c.rps * WAVE / S8.rps / FULL)), gpus = c.way === "api" ? 0 : c.n * DAY, calls = out * 86400 * one, usd = gpus + calls, all = now * 86400;
    const o = { one, day, now, own, out, L, use: c.way === "api" ? 0 : L.use, busy: c.way === "api" ? 0 : L.use, need, gpus, calls, usd, each: usd / Math.min(all, c.way === "own" ? top * 86400 : Infinity), self: need * DAY / day, even: crossing(one), first: c.way === "api" ? THERE : L.first, bad: 0 };
    return c.way === "own" && L.use >= 1 ? Object.assign(o, { stuck: true, come: now, out: top, first: NaN }) : o;
  });
  const thin = (c) => Math.max(1, Math.round(c.rps * (c.burst ? 10 : 1) / 5));
  const like = (c, o) => solve(Object.assign({}, c, o)), cent = (v) => v >= 0.01 ? (v * 100).toFixed(1) + " ¢" : (v * 100).toFixed(2) + " ¢", mil = (v) => v >= 1e6 ? (v / 1e6).toFixed(1).replace(/\.0$/, "") + "M" : kN(v);
  const PANELS = {
    api: (c, M) => ["Pay for each answer", kRow("1,000 tokens in", cent(P * PRICE[c.price][0] / 1e6)) + kRow("250 tokens out", cent(O * PRICE[c.price][1] / 1e6)) + kRow("One answer", cent(M.one)) + kRow("Answers in a day", mil(M.day)) + kRow("In a day", kaiUsd(M.day * M.one), "good") + kRow("Nobody asks?", "$0", "good")],
    own: (c, M) => ["Two GPUs of your own", kRow("One costs", "$6.88 an hour") + kRow("Why two?", "one may fail") + kRow("In a day", kaiUsd(M.gpus), "bad") + kRow("Answers in a day", mil(M.day)) + kBars([["A provider", M.one, cent(M.one), "good"], ["Your own", M.each, cent(M.each), "bad"]]) + kRow("They are", kPct(M.use) + " busy", "bad")],
    idle: (c, M) => ["What you pay for", kBars([["They write", M.use, kPct(M.use), "good"], ["They wait", 1 - M.use, kPct(1 - M.use), "bad"]]) + kRow("Two GPUs could do", mil(2 * S8.rps * 86400) + " a day") + kRow("You need", mil(M.day)) + kRow("The day’s work takes", kaiSec(M.day / S8.rps)) + kRow("The rest", "is rent", "warm")],
    many: (c, M) => {
      const a = M.day * M.one;
      return ["Side by side", kBars([["A provider", a, kaiUsd(a), "bad", c.way === "api"], ["Your own", M.need * DAY, kaiUsd(M.need * DAY), "good", c.way === "own"]]) + kRow("Shown", "in a day") + kRow("GPUs for the peak", String(M.need)) + kRow("They are", kPct(M.day / 86400 / (M.need * S8.rps)) + " busy", "good") + kRow("One answer", cent(M.need * DAY / M.day), "good")];
    },
    cross: (c, M) => ["Where do they cross?", kCurve(Array.from({ length: 40 }, (_, i) => {
      const d = 4e4 + i * 12e3;
      return [d, Math.max(2, Math.ceil(d / 86400 * WAVE / S8.rps / FULL)) * DAY / d / 2e-3];
    }), [like(c, { price: "mid" }).even, 1], "40,000 a day", "500,000") + kRow("The line", "own ÷ provider") + kRow("The dot", "the same price") + kRow("Your GPUs", kaiUsd(2 * DAY) + " a day") + kRow("÷ one answer", cent(M.one)) + kRow("= from", mil(Math.round(M.even / 1e3) * 1e3) + " a day", "good")],
    burst: (c, M) => ["Ten times as many", kRow("Usually", Math.round(c.rps) + "/s") + kRow("Today", Math.round(M.now) + "/s", "bad") + kRow("Your GPUs do", Math.round(c.n * S8.rps) + "/s", M.stuck ? "bad" : "") + kRow("For today", Math.ceil(c.rps * 10 / S8.rps / FULL) + " GPUs") + kRow("New ones take", "minutes, or days", "warm") + kRow("And tomorrow", "they stand idle", "warm")],
    mix: (c, M) => ["Own GPUs, and help", kBars([["Your own", M.own, Math.round(M.own) + "/s", "good"], ["A provider", M.out, Math.round(M.out) + "/s", "warm"]]) + kRow("First token", kaiSec(M.L.first), "good") + kRow("A day like today", kaiUsd(M.usd)) + kRow("A usual day", kaiUsd(like(c, { burst: 0 }).usd), "good") + kRow("Is it the same model?", "better be", "warm")],
    price: (c, M) => {
      const a = like(c, { price: "mid" }), b = like(c, { price: "low" });
      return ["A cheaper provider", kBars([["$1 and $4", a.one, cent(a.one), "", c.price === "mid"], ["$0.15, $0.60", b.one, cent(b.one), "good", c.price === "low"]]) + kRow("For a million tokens", "in and out") + kRow("Own ones paid", `from ${mil(Math.round(a.even / 1e3) * 1e3)} a day`) + kRow("And now", isFinite(b.even) ? `from ${mil(Math.round(b.even / 1e4) * 1e4)} a day` : "never", "bad") + kRow("Work it out again", "twice a year", "good")];
    },
    hidden: (c, M) => ["What is not on the bill", kRow("Your own", "someone on call", "warm") + kRow("", "your data at home", "good") + kRow("", "a model of your own", "good") + kRow("A provider", "no work for you", "good") + kRow("", "the newest model", "good") + kRow("", "its price can change", "warm")],
    sum: (c, M) => ["The whole design", kRow("Answers in a day", mil(M.day)) + kRow("Own GPUs", `${c.n}, ${kPct(M.use)} busy`, "good") + kRow("In a day", kaiUsd(M.usd), "good") + kRow("One answer", cent(M.each), "good") + kRow("At a provider", cent(M.one)) + kRow("Too many?", "to the provider", "good")]
  };
  SD_LIVE["ai-cost"] = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    slow: 1,
    thin,
    legend: [["up", "to the model"]],
    warm: () => 9e3,
    cards: (c, M) => [{ k: "day", t: "Answers in a day", v: M.now * 86400, fmt: mil, tone: "" }, { k: "usd", t: "All in a day", v: M.usd, fmt: kaiUsd, tone: "" }, { k: "each", t: "One answer costs", v: M.each, fmt: cent, tone: M.each > 0.01 ? "bad" : M.each < 11e-4 ? "good" : "" }, { k: "busy", t: "Own GPUs", v: M.use, fmt: (v) => c.way === "api" ? "none" : kPct(v) + " busy", tone: c.way === "api" ? "" : M.use >= 1 || M.use < 0.05 ? "bad" : "good" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Answers in a day", (v) => mil(v * 86400)], ["way", "You", (v) => ({ api: "pay a provider", own: "have your own GPUs", mix: "have both" })[v]], ["price", "The provider takes", (v) => v === "mid" ? "$1 and $4" : "$0.15 and $0.60"], ["n", "Own GPUs", kN], ["burst", "Today", (v) => v ? "ten times as many come" : "is a usual day"]], [["One answer costs", (M) => M.each, cent, true], ["All in a day", (M) => M.usd, kaiUsd, true], ["First token", (M) => M.stuck ? null : M.first, kaiSec, true]]),
    operate: {
      start: { rps: 1 },
      rps: [1, 200],
      rate: "Questions",
      panels: [["many", "Side by side"], ["cross", "The crossing"], ["burst", "A wild day"], ["price", "The price"]],
      counts: [{ k: "n", t: "Own GPUs", least: 2, most: 20, when: (S) => S.way !== "api" }],
      segs: [{ k: "way", t: "You", o: [["api", "Pay a provider"], ["own", "Have your own"], ["mix", "Have both"]] }, { k: "price", t: "A million tokens", o: [["low", "$0.15 and $0.60"], ["mid", "$1 and $4"]] }, { k: "burst", t: "Today", o: [[0, "A usual day"], [1, "Ten times more"]] }],
      why(c, M) {
        if (M.stuck) return `${kaiPer(M.now)} come, and your ${c.n} GPUs do ${kaiPer(c.n * S8.rps)}. **People wait**, and new GPUs are not there in a minute.`;
        if (c.way === "api") return `You pay ${cent(M.one)} for each answer, however many there are. ${mil(M.now * 86400)} a day are **${kaiUsd(M.usd)}**. ${isFinite(M.even) ? `Your own GPUs would pay from ${mil(Math.round(M.even / 1e3) * 1e3)} a day` : "At this price your own GPUs would never be cheaper"}.`;
        if (M.out > 1e-6) return `Your ${c.n} GPUs take what they can do well, and **${kPct(M.out / M.now)}** go to the provider. Nobody waits.`;
        return `${c.n} GPUs cost ${kaiUsd(M.gpus)} a day, busy or not. They are **${kPct(M.use)}** busy, so one answer costs ${cent(M.each)}, against ${cent(M.one)} at the provider.`;
      },
      goals: [
        { text: "Get one answer **under 0.1 ¢** with the provider at **$1 and $4**.", test: (c, M) => M.each < 1e-3 && c.price === "mid" && !M.stuck, win: "Own GPUs are cheap when they have something to do." },
        { text: "**Ten times as many** come today. Let nobody wait, with at most **6 GPUs**.", test: (c, M) => c.burst && c.rps >= 9.8 && !M.stuck && c.n <= 6 && c.way === "mix", win: "Buy for every day, rent for the wild ones." },
        { text: "A usual day with **50 a second**, one answer **under 0.05 ¢**.", test: (c, M) => !c.burst && c.rps >= 49 && c.rps < 60 && M.each < 5e-4 && !M.stuck, win: "Few GPUs, and all of them busy." }
      ]
    }
  };
}
