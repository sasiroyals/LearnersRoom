import {
  kaiEach,
  kaiLoad,
  kaiMonth,
  kaiPer,
  kaiTalk,
  kaiUsd
} from "./c.2RJRZUTG.js";
import "./c.INQBULG7.js";
import {
  SD_LIVE,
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

// src/js/gen/design.SD_CONCEPTS.ai.heavy.2.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "ai-capacity": { "learn": { "idea": ["AI capacity estimates use the same first steps as any System Design estimate: daily users × actions each ÷ 86,400 seconds gives the average requests a second, and a peak factor (often 2 to 5) gives the number to size for.", "Then add the AI step: requests a second × tokens per request gives **tokens a second**, in and out. Divide by what one GPU server can do at those prompt and answer sizes (worked out from GPU memory and bandwidth in the next stage), and keep servers around 70 to 80% busy so queues stay short.", "Multiply by the server price and you have the bill. The estimate shows quickly which choices matter most: model size (an 8B model needs a fraction of a 70B model's GPUs), prompt length, answer length and how many hours a day the peak fleet must run."], "flow_title": "The estimate in five lines", "flow": [{ "t": "Requests a second", "d": "daily users × actions ÷ 86,400, then × the peak factor" }, { "t": "Tokens a second", "d": "× prompt tokens and × output tokens" }, { "t": "Servers at 100%", "d": "÷ answers a second per server" }, { "t": "Servers to run", "d": "÷ 0.8 for headroom" }, { "t": "Monthly bill", "d": "× $ per server-month" }], "key": [{ "term": "Peak factor", "means": "How much busier the busiest hour is than the daily average." }, { "term": "Headroom", "means": "Spare capacity kept free so bursts and failures do not overload the fleet." }, { "term": "Answers per server per second", "means": "A server's capacity at given prompt and answer sizes; it falls as prompts and answers grow." }, { "term": "Model copy (replica)", "means": "One full copy of the model on one or more GPUs; a big model may need several GPUs per copy." }, { "term": "GPU-hour", "means": "One GPU rented for one hour: the unit of AI infrastructure cost." }], "numbers": ["A day has **86,400** seconds; 1 million requests a day is about **12** a second.", "8B model on one H100, 1,500 tokens in and 300 out: about **17** answers a second.", "70B model on four H100s, same sizes: about **7.8** answers a second per copy.", "One H100 on demand: about **$6.88** an hour, **$5,022** a month (AWS us-east-1, December 2026)."], "how_intro": "The chapters on the left, explained. Press Watch it to replay one.", "how": [{ "title": "Users to tokens", "text": ["Requests a day ÷ 86,400 gives the average; multiply by a peak factor.", "Multiply by prompt and output tokens: the AI-specific step."], "sim": "live" }, { "title": "Tokens to a fleet and a bill", "text": ["Divide the peak by one server's answers a second, then by 0.8 for headroom.", "Model size multiplies everything: compare the 8B and 70B fleets for the same users."], "sim": "live" }], "choose": [{ "q": "The 70B model's answers are a little better, but the fleet costs almost nine times as much. What would you propose?", "option": [{ "name": "Use the 70B model for everything", "grade": "Weak", "text": "Most requests do not need it, and the product may not survive the bill." }, { "name": "Use the 8B model by default and send only hard requests to the 70B model", "grade": "Strong", "text": "If one request in ten needs the big model, the fleet costs a fraction of the all-70B one. The routing lesson shows how.", "sim": "live" }, { "name": "Use the 8B model for everything", "grade": "Good", "text": "Cheapest, and often good enough; measure quality on real tasks before deciding." }] }, { "q": "How many GPU servers should you plan for?", "option": [{ "name": "Enough for the average", "grade": "Weak", "text": "Every evening the queue would grow until requests time out." }, { "name": "Enough for the peak at about 80% busy, scaled down when traffic falls", "grade": "Strong", "text": "Headroom keeps waits short; scaling with demand avoids paying for idle GPUs at night.", "sim": "live" }] }], "tradeoffs": [{ "choice": "Model size", "pick": "the smallest model that passes your quality checks", "over": "the biggest model available", "why": "GPUs per answer grow with model size; a 70B model needs almost nine times the 8B fleet here." }, { "choice": "Utilisation target", "pick": "about 80% at peak", "over": "100%", "why": "A fully busy fleet queues every burst; the cost is about 25% more servers." }], "related": ["inference-router"], "interview": { "intro": "Do this estimate out loud right after the requirements. Interviewers want the token step and a fleet size, rounded, with what it means for the design.", "when": ["After requirements in any AI design.", "When choosing between model sizes or GPU types.", "When asked whether the product is affordable."], "say": [{ "weak": "We will need a lot of GPUs.", "strong": "2 million users × 8 messages is 185 a second, 555 at peak; at 1,500 tokens in and 300 out an 8B model does about 17 answers a second per H100, so about 41 servers at 80% busy, roughly $206k a month at the peak size." }, { "weak": "We will use the best model.", "strong": "The 70B model would need about 360 GPUs for the same load, so we default to the 8B model and route only hard requests up." }], "traps": ["Stopping at requests a second and never converting to tokens.", "Sizing for the average instead of the peak.", "Forgetting that a big model needs several GPUs per copy."] }, "check": [{ "q": "10 million requests a day is about how many a second on average?", "options": ["About 12", "About 116", "About 10,000"], "answer": 1, "why": "10,000,000 ÷ 86,400 ≈ 116." }, { "q": "Peak is 300 requests a second and one server does 12 answers a second. How many servers at 80% busy?", "options": ["25", "About 32", "300"], "answer": 1, "why": "300 ÷ 12 = 25 at 100%; 25 ÷ 0.8 ≈ 32." }, { "q": "Which change cuts GPU servers the most for the same users?", "options": ["A faster load balancer", "A smaller model, if it is good enough", "More app servers"], "answer": 1, "why": "Model size sets how many answers each GPU can produce." }, { "q": "Why plan servers at about 80% busy rather than 100%?", "options": ["GPUs overheat at 100%", "Queues and waits grow sharply near full, and failures need spare room", "Licences require it"], "answer": 1, "why": "Waiting time grows as 1 ÷ (1 − utilisation)." }] }, "sim": [{ "id": "live", "title": "How many GPUs, live", "live": "ai-capacity", "intro": "Somebody has an idea for a chat, and asks you: what will it cost? You have no program yet and no users. But you have an envelope and a pencil, and five minutes are enough for an answer that is about right.", "outro": "People, questions, tokens, GPUs, money, and always for the evening. Now half a million come. Do the sum.", "step": [{ "from": "users", "to": "app", "msg": "People", "kind": "how it works", "t": "A hundred thousand people", "say": "You think of **a hundred thousand people** a day, and each asks eight times. That is 800,000 questions. A day has 86,400 seconds. So about nine come each second. That does not sound like much.", "idea": "Turn a day into a second, and it becomes something you can hold.", "panel": "one" }, { "from": "users", "to": "app", "msg": "Tokens", "kind": "how it works", "t": "Nine questions, one server", "say": "Each question brings 1,500 tokens and gets 300 back. One GPU server can do about **seventeen** of those in a second. Nine come, so one server is enough. Five thousand dollars a month, and you are done.", "idea": "The sum is right. And it is still wrong.", "panel": "tokens" }, { "from": "users", "to": "app", "msg": "The evening", "kind": "problem", "t": "Nobody comes on average", "say": "At four in the morning people sleep. At **eight in the evening** they all sit on the sofa, and three times as many ask as on average. For them, one server is far too small, just when most people are there.", "idea": "The average is an hour that does not exist.", "set": { "peak": 3 }, "panel": "day" }, { "from": "users", "to": "app", "msg": "For the evening", "kind": "solution", "t": "Two servers, and full to the brim", "say": "So you plan for **the loudest hour**: 28 a second, that is two servers. Now it works in the evening too. But they are more than eighty percent busy, and if one of them dies, the other one drowns.", "idea": "Plan for the day on which you are needed.", "set": { "plan": "peak" }, "panel": "day" }, { "from": "users", "to": "app", "msg": "Room to breathe", "kind": "solution", "t": "Divide by 0.8", "say": "You always leave **a fifth free**. Divide by 0.8, and round up. That is for the evening when a few more come, and for the server that is just being started again. It is the last line of the sum, and the one most people forget.", "idea": "A full glass cannot be carried.", "set": { "room": 1 }, "panel": "room" }, { "from": "users", "to": "app", "msg": "It is a success", "kind": "impact", "t": "Two million people", "say": "Now the sum shows what it can do. **Two million people** come, twenty times as many. Everything grows with them: questions, tokens, servers, and the bill. You could have known that before the first line was written.", "idea": "A good sum tells you today what tomorrow costs.", "set": { "rps": 2e3 }, "panel": "sum" }, { "from": "users", "to": "app", "msg": "They send papers", "kind": "problem", "t": "The same people, three times the GPUs", "say": "Somebody has built in that you can **send a paper along**. There are not more people and not more questions. But each question now has 6,000 tokens to read, and one server does far fewer of them.", "idea": "Never ask only how many. Ask how much.", "set": { "inn": 6e3 }, "panel": "size" }, { "from": "users", "to": "app", "msg": "Which model?", "kind": "trade-off", "t": "The large one costs nine times as much", "say": "Back to short questions. A model with **seventy billion** numbers would be cleverer. For the same evening it needs nine times the money. Whether that is worth it depends on what a person pays you, and that you now know as well.", "idea": "The envelope also says what you should not build.", "set": { "inn": 1500 }, "panel": "model" }, { "from": "users", "to": "app", "msg": "At night", "kind": "solution", "t": "At four, they stand around", "say": "At four in the morning nearly all GPUs are **idle**, and cost as much as in the evening. So they come and go with the day. As a new one needs minutes to start, they are called before the evening begins, not when it is there.", "idea": "Pay for what you use, and start early.", "set": { "follow": 1 }, "panel": "follow" }, { "from": "users", "to": "app", "msg": "How wrong?", "kind": "insight", "t": "Which guess matters most?", "say": "All your numbers were **guesses**. So you try it out: half as many people more, answers half as long again, half as much more to read. Now you know which of them to measure first, once the first hundred people are there.", "idea": "A sum that is roughly right beats a feeling.", "panel": "wrong" }, { "from": "users", "to": "app", "msg": "All together", "kind": "complete design", "t": "The whole sum", "say": "People, times eight, divided by a day. Times three for the evening, divided by what a server can do, and by 0.8. Then times what a GPU costs. That is all. It fits on one envelope.", "idea": "Five minutes with a pencil can save a year.", "panel": "sum" }] }], "play": { "intro": "You are sizing the writing assistant's GPU fleet: 1,500 tokens in, 300 out, an 8B model on H100s. Find the fleet that survives the evening peak of about 555 requests a second, then see what a failure costs you.", "rps": 185, "flow": [{ "name": "Assistant request", "share": 1, "path": ["users", "app", "router", "gpu"] }], "node": [{ "id": "app", "n": 2 }, { "id": "gpu", "n": 20, "max": 80, "serve": { "gpu": "h100", "model": "8b", "prompt": 1500, "output": 300 } }], "goal": [{ "text": "At the average of about **185** a second, keep errors under **1%**.", "rps": 185, "err": 1, "win": "About 11 servers are enough at the average: the peak needs three times as many." }, { "text": "Push traffic until the **GPU fleet** goes past 100%.", "overload": "gpu", "hold": 2 }, { "text": "Survive the peak: **555** a second with under **1%** errors and p95 under **400 ms**.", "rps": 555, "err": 1, "p95": 400, "win": "About 52 servers: at 80% busy (41) the queue still pushes p95 past 400 ms. Roughly $260,000 a month if they all run all day." }, { "text": "At **400** a second, **kill a server** and keep errors under **1%**.", "rps": 400, "killed": true, "err": 1 }] } } });

// src/js/14-ai-capacity.js
{
  let run = function(c, n, seed, keep = true) {
    const M = solve(c), z = keep ? thin(c) : 1;
    return kaiTalk({ n, rate: M.top / z, seed, keep, path: ["u", "rt", "gpu"], seats: M.stuck ? Math.max(4, Math.round(M.S.batch * M.n / z)) : 1e6, read: M.read, write: M.stuck ? M.S.gen : M.gen - M.read });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", "People", ...kAt(0, 0), { tag: folk(c.rps) })], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c);
    N.push(kPart("rt", "gateway", "Router", ...kAt(3.7, 0), { tag: kaiPer(M.top) }), kPart("gpu", "gpu", M.gpus > 1 ? kN(M.gpus) + " GPUs" : "One GPU", ...kAt(7.4, 0), Object.assign({ n: Math.min(6, M.gpus) }, kLoad(M.use))));
    E.push(["u", "rt"], ["rt", "gpu"]);
    if (c.follow) {
      N.push(kPart("sc", "cron", tight ? "Adds, takes" : "Adds and takes away", ...kAt(7.3, 2.7), { low: 1, small: 1, tag: "" }));
      E.push(["sc", "gpu"]);
    }
    return { nodes: N, edges: E };
  };
  const EACH = 8, DAY = 86400, FULL = 0.8, ZERO = 0.6;
  const base = { rps: 100, peak: 1, inn: 1500, out: 300, model: "8b", plan: "avg", room: 0, follow: 0 };
  const solve = kKeep((c) => {
    const avg = c.rps * 1e3 * EACH / DAY, top = avg * c.peak, S = kaiLoad({ rps: 1e-3, prompt: c.inn, output: c.out, model: c.model, tp: c.model === "70b" ? 4 : 1 }).S, n = Math.max(1, Math.ceil((c.plan === "avg" ? avg : top) / S.rps / (c.room ? FULL : 1))), R = kaiLoad({ rps: top, n, prompt: c.inn, output: c.out, model: c.model, tp: S.tp });
    const hours = Array.from({ length: 24 }, (_, h) => avg * hourly(h, c.peak)), need = hours.map((v) => Math.max(1, Math.ceil(v / S.rps / FULL))), mean = need.reduce((a, b) => a + b, 0) / 24, paid = c.follow ? Math.min(n, mean * 1.1) : n;
    const o = { avg, top, can: S.rps, n, gpus: n * S.tp, use: R.use, busy: R.use, month: kaiMonth(S, paid), mean, hours, need, night: avg * hourly(4, c.peak) / S.rps / n, tokens: top * (c.inn + c.out), S, gen: R.gen, read: S.prefill, bad: 0, each: kaiEach(S) };
    o.head = o.month / (c.rps * 1e3);
    return R.stuck ? Object.assign(o, { stuck: true, come: top, out: S.rps * n }) : o;
  });
  const wave = (p) => {
    if (p <= 1) return Array(24).fill(1);
    let lo = 0.2, hi = 30;
    const shape = (k) => Array.from({ length: 24 }, (_, h) => Math.pow((1 + Math.cos((h - 20) / 24 * 2 * Math.PI)) / 2, k) + 0.04);
    const ratio = (k) => {
      const v2 = shape(k);
      return Math.max(...v2) / (v2.reduce((a2, b) => a2 + b, 0) / 24);
    };
    for (let i = 0; i < 40; i++) {
      const m = (lo + hi) / 2;
      if (ratio(m) < p) lo = m;
      else hi = m;
    }
    const v = shape(lo), a = v.reduce((x, y) => x + y, 0) / 24;
    return v.map((x) => x / a);
  };
  const waves = kKeep(({ p }) => wave(p)), hourly = (h, p) => waves({ p })[h];
  const thin = (c) => Math.max(1, Math.round(solve(c).top / 6));
  const folk = (v) => v >= 1e3 ? (v / 1e3).toFixed(v % 1e3 ? 1 : 0) + " million" : kN(v * 1e3);
  const like = (c, o) => solve(Object.assign({}, c, o));
  const PANELS = {
    one: (c, M) => ["People to questions", kRow("People in a day", folk(c.rps)) + kRow("Each asks", EACH + " times") + kRow("In a day", kN(c.rps * 1e3 * EACH) + " questions") + kRow("A day has", "86,400 seconds") + kRow("On average", M.avg.toFixed(1) + " a second", "good")],
    tokens: (c, M) => ["Questions to GPUs", kRow("To read", kN(c.inn) + " tokens each") + kRow("To write", kN(c.out) + " tokens each") + kRow("One server does", M.can.toFixed(1) + " a second") + kRow("On average", M.avg.toFixed(1) + " a second") + kRow("So we need", M.n + (M.n > 1 ? " servers" : " server"), M.stuck ? "bad" : "good") + kRow("A month", kaiUsd(M.month))],
    day: (c, M) => ["A day", kCurve(M.hours.map((v, h) => [h, v]), [20, M.top], "0:00", "23:00", M.stuck) + kRow("On average", kaiPer(M.avg)) + kRow("At eight in the evening", kaiPer(M.top), M.stuck ? "bad" : "") + kRow("We can do", kaiPer(M.can * M.n), M.stuck ? "bad" : "good") + kRow("GPUs then", kPct(M.use) + " busy", M.use >= 1 ? "bad" : "good")],
    room: (c, M) => ["Not to the brim", kRow("Needed at the peak", (M.top / M.can).toFixed(1) + " servers") + kRow("Divide by", c.room ? "0.8" : "1") + kRow("We take", M.n) + kRow("Then they are", kPct(M.use) + " busy", M.use > 0.9 ? "bad" : "good") + kRow("One of them dies", M.n > 1 && M.top / M.can < M.n - 1 ? "still enough" : "too few", M.n > 1 && M.top / M.can < M.n - 1 ? "good" : "bad")],
    size: (c, M) => {
      const a = like(c, { inn: 1500 }), b = like(c, { inn: 6e3 });
      return ["The same people", kBars([["A chat", a.gpus, a.gpus + " GPUs", "", c.inn === 1500], ["8 pages with it", b.gpus, b.gpus + " GPUs", "bad", c.inn === 6e3]]) + kRow("To read", kN(c.inn) + " tokens each") + kRow("One server does", M.can.toFixed(1) + " a second") + kRow("In a month", kaiUsd(M.month), M.month > 1e5 ? "bad" : "")];
    },
    model: (c, M) => {
      const a = like(c, { model: "8b" }), b = like(c, { model: "70b" });
      return ["Which model?", kBars([["8 billion", a.month, kaiUsd(a.month), "good", c.model === "8b"], ["70 billion", b.month, kaiUsd(b.month), "bad", c.model === "70b"]]) + kRow("GPUs", `${a.gpus} or ${b.gpus}`) + kRow("For each person", kaiUsd(M.head) + " a month") + kRow("One pays", "say $5 a month?")];
    },
    follow: (c, M) => {
      const a = like(c, { follow: 0 }), b = like(c, { follow: 1 });
      return ["At four in the morning", kRow("Busy then", c.follow ? "a few are left" : kPct(M.night), c.follow ? "good" : "bad") + kBars([["All, all day", a.month, kaiUsd(a.month), "bad", !c.follow], ["As needed", b.month, kaiUsd(b.month), "good", !!c.follow]]) + kRow("On average", M.mean.toFixed(0) + " servers") + kRow("A new one", "needs minutes", "warm")];
    },
    wrong: (c, M) => ["If a guess is wrong by half", kBars([["As planned", M.gpus, M.gpus + " GPUs", "", true], ["More people", like(c, { rps: c.rps * 1.5 }).gpus, like(c, { rps: c.rps * 1.5 }).gpus + " GPUs"], ["Long answers", like(c, { out: c.out * 1.5 }).gpus, like(c, { out: c.out * 1.5 }).gpus + " GPUs"], ["More to read", like(c, { inn: c.inn * 1.5 }).gpus, like(c, { inn: c.inn * 1.5 }).gpus + " GPUs"]]) + kRow("Measure first", "what is sent", "good")],
    sum: (c, M) => ["On one envelope", kRow("People × " + EACH + " ÷ 86,400", kaiPer(M.avg)) + kRow("× " + c.peak + " for the evening", kaiPer(M.top)) + kRow("÷ " + M.can.toFixed(1) + " for a server", (M.top / M.can).toFixed(1)) + kRow("÷ 0.8 to breathe", M.n + " servers", "good") + kRow("In a month", kaiUsd(M.month)) + kRow("For each person", kaiUsd(M.head), "good")]
  };
  SD_LIVE["ai-capacity"] = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    slow: 1,
    thin,
    legend: [["up", "questions"]],
    warm: () => 9e3,
    cards: (c, M) => [{ k: "top", t: "At the peak", v: M.top, fmt: (v) => (v < 100 ? v.toFixed(0) : kN(v)) + "/s", tone: "" }, { k: "gpus", t: "GPUs", v: M.gpus, fmt: kN, tone: "" }, { k: "busy", t: "Busy at the peak", v: M.use, fmt: kPct, tone: M.use >= 1 ? "bad" : M.use > 0.9 ? "warm" : "good" }, { k: "month", t: "In a month", v: M.month, fmt: kaiUsd, tone: "" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "People in a day", folk], ["peak", "In the evening", (v) => v > 1 ? v + " times as many" : "like all day"], ["plan", "Planned for", (v) => v === "avg" ? "the average" : "the evening"], ["room", "Room to breathe", (v) => v ? "a fifth" : "none"], ["inn", "Tokens to read", kN], ["out", "Tokens to write", kN], ["model", "The model", (v) => v === "8b" ? "8 billion" : "70 billion"], ["follow", "GPUs", (v) => v ? "come and go with the day" : "are there all day"]], [["At the peak", (M) => M.top, kaiPer, true], ["GPUs", (M) => M.gpus, kN, true], ["Busy at the peak", (M) => M.use, kPct, true], ["In a month", (M) => M.month, kaiUsd, true]]),
    operate: {
      start: { rps: 500, peak: 3, plan: "avg" },
      rps: [50, 2e3],
      rate: "People, in thousands",
      per: [1, "thousand"],
      panels: [["day", "A day"], ["room", "Room"], ["model", "The model"], ["follow", "At night"]],
      segs: [{ k: "plan", t: "Planned for", o: [["avg", "The average"], ["peak", "The evening"]] }, { k: "room", t: "Room to breathe", o: [[0, "None"], [1, "A fifth"]] }, { k: "inn", t: "Tokens to read", o: [[1500, "1,500"], [6e3, "6,000"]] }, { k: "model", t: "The model", o: [["8b", "8 billion"], ["70b", "70 billion"]] }, { k: "follow", t: "GPUs", o: [[0, "All day"], [1, "With the day"]] }],
      why(c, M) {
        if (M.stuck) return `On average ${kaiPer(M.avg)} come, and for that it is enough. But in the evening it is **${kaiPer(M.top)}**, and ${M.n} server${M.n > 1 ? "s" : ""} can do ${kaiPer(M.can * M.n)}.`;
        if (M.use > 0.92) return `In the evening the GPUs are **${kPct(M.use)} busy**. If a few more people come, or one server dies, the line starts to grow.`;
        return `${folk(c.rps)} people ask ${kaiPer(M.top)} in the evening. That takes **${M.gpus} GPUs**, ${kaiUsd(M.month)} a month, or ${kaiUsd(M.head)} for each person.`;
      },
      goals: [
        { text: "Get through **the evening** with 500,000 people.", test: (c, M) => c.rps >= 490 && !M.stuck, win: "Nobody is served by an average." },
        { text: "Leave some room: **at most 85% busy** at the peak, with 2 million people.", test: (c, M) => c.rps >= 1960 && !M.stuck && M.use <= 0.85, win: "Four times the people, four times the GPUs. This sum is honest." },
        { text: "Bring it **under $140,000** a month, with the same people and model.", test: (c, M) => c.rps >= 1960 && !M.stuck && M.use <= 0.85 && M.month < 14e4, win: "At four in the morning you need only a few." }
      ]
    }
  };
}
