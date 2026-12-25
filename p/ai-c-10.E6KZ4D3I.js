import {
  kaiEach,
  kaiLanes,
  kaiLoad,
  kaiPer,
  kaiSec,
  kaiUsd
} from "./c.6LWOTPDQ.js";
import "./c.ASKIWGRQ.js";
import {
  SD_LIVE,
  aiServe,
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
  kRand,
  kRow
} from "./c.ZRJI6443.js";
import {
  SD_CONCEPTS
} from "./c.FO75J3R7.js";
import "./c.MDPNK7B2.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.ai.heavy.10.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "continuous-batching": { "learn": { "idea": ["A decode step makes one token for every request in the batch, and it must read all the model's weights from GPU memory to do it. Reading 16 GB takes about 6 ms on an H100, whether the step serves one request or 256. So **batching** many requests multiplies a server's output for a small rise in step time, until the arithmetic catches up: each step also does the work for its tokens and for the new prompts it reads in pieces (**chunked prefill**), and past that point a bigger batch adds no answers, only a slower step.", "**Static batching** starts a group of requests together and ends it when the longest finishes, so short answers leave empty slots and new requests wait outside. **Continuous batching** schedules at every step: finished requests leave, waiting ones join, and the batch stays full. Every modern inference engine (vLLM, TensorRT-LLM, TGI, SGLang) does this.", "The trade-off is per-user speed against cost. A bigger batch makes each step longer, so each user's stream is slower, but each answer costs far less, up to the batch where the arithmetic is full; beyond it the cost stays flat and only the streams slow down. Operators pick the batch limit so that per-user speed stays above what users need (often 20 to 50 tokens a second) and memory still fits every request's cache."], "flow_title": "Why batching wins", "flow": [{ "t": "Every step reads the weights", "d": "16 GB for an 8B model, about 6 ms on an H100" }, { "t": "More requests per step", "d": "adds only their caches to read" }, { "t": "Keep the batch full", "d": "join and leave at every step" }, { "t": "Cap the batch", "d": "by memory and by the per-user speed you promise" }], "key": [{ "term": "Batch", "means": "The requests a server advances together in one step." }, { "term": "Memory-bandwidth bound", "means": "Limited by how fast data can be read from memory, not by arithmetic. Decode at small batches is." }, { "term": "Static batching", "means": "Fixed groups that start and end together; slots idle until the longest request finishes." }, { "term": "Continuous batching", "means": "Scheduling at every step, so requests join and leave the running batch individually." }, { "term": "Throughput", "means": "Tokens or answers a second for the whole server." }, { "term": "Per-user speed", "means": "Tokens a second one user sees: 1 ÷ step time." }], "numbers": ["8B model on one H100: step at batch 1 about **6 ms**, at 32 about **7.8 ms**, at 64 about **10 ms**, at 256 about **42 ms** (arithmetic-bound).", "Answers a second (1,000 in, 250 out): batch 1 **0.65**, batch 32 **16.5**, batch 64 and above **24.6**.", "GPU time per million output tokens: batch 1 about **$11.80**, batch 64 or more about **$0.31**.", "Per-user speed at batch 64: about **96 tokens a second**; at 256 about **24**; people read about 5."], "how_intro": "The chapters on the left, explained. Press Watch it to replay one.", "how": [{ "title": "One at a time wastes the GPU", "text": ["Each step reads every weight to make one token. The arithmetic units mostly wait.", "Fast for one user, very expensive per answer."], "sim": "live" }, { "title": "Static batches waste slots", "text": ["A batch of 32 shares each step, but runs until its longest answer ends.", "Finished slots sit empty and new requests wait outside."], "sim": "live" }, { "title": "Continuous batching keeps it full", "text": ["The scheduler fills free slots before every step, so the batch stays at its limit.", "Thirty times the answers of the one-at-a-time server, at a slower but still comfortable speed per user."], "sim": "live" }], "choose": [{ "q": "Users of a premium tier complain their answers stream too slowly (about 25 tokens a second). What should you change?", "option": [{ "name": "Remove batching for premium users", "grade": "Weak", "text": "Each premium user would take a whole GPU: almost forty times the cost per answer." }, { "name": "Run premium traffic on servers with a lower batch limit, so steps are shorter", "grade": "Strong", "text": "A batch of 64 steps in about 10 ms: about 96 tokens a second per user, at the same cost per answer, because at 256 the extra requests only made the steps longer.", "sim": "live" }, { "name": "Buy faster networking", "grade": "Weak", "text": "The time is in the GPU step, not the network." }] }, { "q": "Your inference server uses static batches of 32. Answers vary from 50 to 1,000 tokens. What is the biggest win?", "option": [{ "name": "Switch to continuous batching", "grade": "Strong", "text": "Slots are refilled the moment a request finishes, so the GPU stops waiting for the longest answer.", "sim": "live" }, { "name": "Make the static batch bigger", "grade": "Good", "text": "More tokens per step, but even more slots sit idle behind the longest answer." }] }], "tradeoffs": [{ "choice": "Batch limit", "pick": "the largest that keeps per-user speed above the promise", "over": "the largest that fits in memory", "why": "Beyond a point bigger batches add little throughput but make every user's stream slower." }, { "choice": "Scheduling", "pick": "continuous batching", "over": "static batches", "why": "Requests of different lengths would otherwise leave slots idle. The cost is a more complex scheduler, which inference engines already provide." }], "related": ["inference-router"], "interview": { "intro": "Batching is the single most important idea in GPU serving. Expect the follow-up: 'what does it cost each user?'", "when": ["Whenever you put a model on a GPU in a design.", "When asked why GPU serving is affordable at all.", "When latency and cost pull in different directions."], "say": [{ "weak": "Each GPU handles one request at a time.", "strong": "We use continuous batching: at small batches a step is bound by reading memory, so a step at batch 64 takes about 10 ms against 6 ms at batch 1, and the server finishes almost forty times the answers." }, { "weak": "Bigger batches are always better.", "strong": "Bigger batches cut cost per token only until the arithmetic is full (about 64 here); past that they just slow each user's stream, so we cap the batch where users still see at least 40 tokens a second." }], "traps": ["Assuming one request per GPU.", "Forgetting the per-user speed cost of big batches.", "Describing static batching as if it were how modern servers work."] }, "check": [{ "q": "Why does a batch of 32 take only about 30% longer per step than a batch of 1?", "options": ["Each step must read all the weights anyway; extra requests add only their caches", "The GPU runs faster when busy", "Requests share answers"], "answer": 0, "why": "Decode is limited by reading memory, and the weights are the biggest thing read." }, { "q": "What does continuous batching fix?", "options": ["Slots idling until the longest request in a batch ends", "Model accuracy", "Network latency"], "answer": 0, "why": "Requests join and leave at every step, so the batch stays full." }, { "q": "A step takes 25 ms. How many tokens a second does each user in the batch see?", "options": ["25", "40", "250"], "answer": 1, "why": "1 ÷ 0.025 s = 40." }, { "q": "What is the cost of a larger batch?", "options": ["Each user's text arrives more slowly", "Answers get shorter", "It needs more network bandwidth"], "answer": 0, "why": "Every user waits for the whole, longer step." }] }, "sim": [{ "id": "live", "title": "Sitting together, live", "live": "continuous-batching", "intro": "For every single token, a GPU reads its whole model from memory, 16 GB of it. That takes the same time whether one person is waiting for a token or thirty-two. So the question is not how fast it is, but how many sit at the table.", "outro": "Fill the seats, and keep them filled. Now a server works for one person at a time. Put it to use.", "step": [{ "from": "router", "to": "queue", "msg": "One by one", "kind": "how it works", "t": "Sixteen gigabytes for one token", "say": "One person asks. For each token the GPU reads **all 16 GB** of the model, does a small sum, and writes one token. Six milliseconds. Then it reads all of it again, for the next token.", "idea": "Nearly all of its time goes into reading.", "panel": "one" }, { "from": "router", "to": "queue", "msg": "Five a second", "kind": "problem", "t": "The others stand in line", "say": "Now **five people** ask each second. The server works for one after the other and does not even finish one a second. The line grows, though the GPU hardly does any sums. It is busy, but not with work.", "idea": "Busy is not the same as useful.", "set": { "rps": 5 }, "panel": "step" }, { "from": "router", "to": "queue", "msg": "Together", "kind": "solution", "t": "A bus instead of a taxi", "say": "So **thirty-two sit down together**. The GPU reads the model once and writes a token for each of them. A step takes a third longer, and gives thirty-two times as much. All who wait get on, and the bus leaves.", "idea": "If you make the trip anyway, take everybody along.", "set": { "way": "static" }, "panel": "group" }, { "from": "router", "to": "queue", "msg": "The longest", "kind": "problem", "t": "They wait for the one who talks most", "say": "Ten come each second, and it is **not enough again**. One wants a line, another a whole story, and the group ends only when the longest answer ends. Look at the lights under the GPU: one after the other goes out, and the seats stay empty.", "idea": "More than half of the seats are paid for and unused.", "set": { "rps": 10 }, "panel": "group" }, { "from": "router", "to": "queue", "msg": "Seat by seat", "kind": "solution", "t": "You get up, I sit down", "say": "Nobody waits for a group any more. **After every token** the server looks: who is done gets up, and the next one sits down at once. The lights stay on. It is the same GPU, and it does three times as much.", "idea": "Do not plan in groups what can be decided token by token.", "set": { "way": "cont" }, "panel": "cont" }, { "from": "router", "to": "queue", "msg": "Twenty", "kind": "problem", "t": "All seats are taken", "say": "Twenty come each second, and now all **32 seats are taken** all the time. There is nothing left to gain by filling them better. But the GPU still spends most of a step on reading. It could do sums for more people meanwhile.", "idea": "First fill the seats, then ask for more of them.", "set": { "rps": 20 }, "panel": "seats" }, { "from": "router", "to": "queue", "msg": "More seats", "kind": "solution", "t": "Sixty-four", "say": "With **sixty-four seats** everyone finds a place. A step now takes ten milliseconds instead of eight. Each one gets their tokens a little more slowly, and nobody notices, because they still come much faster than you read.", "idea": "Give a little speed, get a lot of room.", "set": { "seats": 64 }, "panel": "seats" }, { "from": "router", "to": "queue", "msg": "Even more?", "kind": "problem", "t": "256 seats, and not one answer more", "say": "Thirty a second. So **256 seats**? Now the sums take longer than the reading, and a step takes four times as long. The same number of answers come out, and each person gets only 24 tokens a second. The line has moved inside.", "idea": "More seats do not make a kitchen cook faster.", "set": { "rps": 30, "seats": 256 }, "panel": "limit" }, { "from": "router", "to": "queue", "msg": "A second one", "kind": "solution", "t": "Back to 64, and another GPU", "say": "You go back to **64 seats** and put a second server next to it. That is the only thing that helps when the sums are the limit. The seats now protect the speed: whoever sits gets their tokens quickly.", "idea": "Know which of the two limits you have hit.", "set": { "seats": 64, "n": 2 }, "panel": "limit" }, { "from": "router", "to": "queue", "msg": "All together", "kind": "complete design", "t": "The complete design", "say": "Everyone who comes takes the next free seat. There are as many seats as the GPU can do sums for, and more servers when that is not enough. An answer costs a fortieth of what it cost one by one.", "idea": "A GPU is a bus. Do not drive it for one.", "panel": "sum" }] }], "play": { "intro": "Two pools serve the same chat traffic with the same 8B model on H100s. The first runs one request at a time; the second uses continuous batching. Their capacities come from the same memory and bandwidth maths. Try to keep the first pool alive.", "rps": 100, "flow": [{ "name": "Chat on the batching pool", "share": 0.9, "path": ["router", "queue", "gpu"] }, { "name": "Chat on the one-at-a-time pool", "share": 0.1, "path": ["router", "single"] }], "node": [{ "id": "gpu", "n": 6, "serve": { "gpu": "h100", "model": "8b", "prompt": 1e3, "output": 250 } }, { "id": "single", "n": 20, "max": 40, "serve": { "gpu": "h100", "model": "8b", "prompt": 1e3, "output": 250, "batching": false } }], "goal": [{ "text": "Push traffic until the **one-at-a-time pool** goes past 100%.", "overload": "single", "hold": 2, "win": "Its 20 servers finish only about 13 answers a second together: less than one batching server." }, { "text": "Serve **200** requests a second with under **1%** errors.", "rps": 200, "err": 1 }, { "text": "At **200** a second, **kill a server** and keep errors under **1%**.", "rps": 200, "killed": true, "err": 1 }] } } });

// src/js/14-continuous-batching.js
{
  let run = function(c, n, seed, keep = true) {
    const M = solve(c), z = keep ? zoom(c) : 1, C = c.way === "one" ? c.n : keep ? DOTS : c.seats * c.n, group = c.way === "static";
    let G, W, open = 0;
    return kPlay({
      n,
      rate: c.rps / z,
      seed,
      keep,
      look: 500,
      setup(s) {
        G = s.st("wait", group ? 0 : C);
        W = s.st("gpu", 1e9);
      },
      *make(r, s) {
        const start = () => {
          if (open || !G.q.length) return;
          open = Math.min(C, G.q.length);
          G.busy = 0;
          G.c = open;
          s.wake(G);
        }, len = LONG[Math.floor(s.R() * LONG.length)], back = function* () {
          yield ["back", "wait", "gpu", 20, "res"];
          yield ["back", "u", "wait", 20, "res"];
        };
        yield ["go", "u", "wait", 20, "req"];
        if (group) s.at(s.t + 300, start);
        yield ["take", G, "u"];
        yield ["go", "wait", "gpu", 1, "up"];
        const T = ((group ? c.seats * M.S.prefill : M.S.prefill) + len * M.step) * 1e3, say = Math.max(2, Math.round(len / 60));
        if (keep) for (let i = 1; i < say; i++) s.at(s.t + T * i / say, () => s.side(back));
        yield ["in", W, T, "wait", "up"];
        if (group) {
          if (--open === 0) {
            G.c = 0;
            start();
          }
        } else s.free(G);
        yield* back();
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", "People", ...kAt(0, 0), { tag: "" })], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c), L = kLoad(M.use);
    N.push(kPart("wait", "queue", tight ? "Line" : "Waiting line", ...kAt(3.7, 0), { tag: "" }), kPart("gpu", "gpu", c.n > 1 ? c.n + " GPUs" : "One GPU", ...kAt(7.4, 0), Object.assign({ n: Math.min(4, c.n), pips: c.way === "one" ? void 0 : DOTS }, L)));
    E.push(["u", "wait"], ["wait", "gpu"]);
    return { nodes: N, edges: E };
  };
  const P = 1e3, O = 250, LONG = [50, 100, 250, 600], DOTS = 8;
  const base = { rps: 0.5, way: "one", seats: 32, n: 1 };
  const longest = (B) => {
    let was = 0, sum = 0;
    LONG.forEach((l, i) => {
      const p = Math.pow((i + 1) / LONG.length, B);
      sum += l * (p - was);
      was = p;
    });
    return sum;
  };
  const solve = kKeep((c) => {
    const B = c.way === "one" ? 1 : c.seats, S = aiServe({ prompt: P, output: O, batch: B, batching: c.way !== "one" });
    let can, step, words, seats, gen, wait = 0;
    if (c.way === "static") {
      const E = longest(B);
      step = S.decode;
      gen = B * S.prefill + E * step;
      can = B / gen;
      seats = O / E;
      words = 1 / step;
    } else {
      const L = kaiLoad({ rps: c.rps, n: c.n, prompt: P, output: O, batch: B, batching: c.way !== "one" });
      can = S.rps;
      step = L.step;
      words = L.words;
      gen = L.gen;
      seats = Math.min(1, L.B / B);
    }
    const top = can * c.n, use = c.rps / top, o = { S, B, step, words, can, top, use, busy: use, seats, gen, wait, long: longest(B), bad: 0, each: kaiEach(Object.assign({}, S, { rps: can })) };
    return use >= 1 ? Object.assign(o, { stuck: true, come: c.rps, out: top }) : o;
  });
  const zoom = (c) => c.way === "one" ? 1 : Math.max(1, c.seats * c.n / DOTS), thin = (c) => Math.max(1, Math.round(zoom(c)));
  const lanes = kKeep(({ way, seats }) => {
    const R = kRand(5), who = Array.from({ length: 90 }, () => LONG[Math.floor(R() * 4)]), rows = Array.from({ length: 6 }, () => []), end = 1500;
    if (way === "one") {
      let t = 0;
      for (const w of who) {
        if (t >= end) break;
        rows[0].push([t, t + w, "k"]);
        t += w;
      }
      return { rows, end };
    }
    if (way === "static") {
      let t = 0, i = 0;
      while (t < end) {
        const g = who.slice(i, i += 6), m = Math.max(...g);
        g.forEach((w, k) => {
          rows[k].push([t, t + w, "k"]);
          if (w < m) rows[k].push([t + w, t + m, "r"]);
        });
        t += m;
      }
    } else {
      const at2 = Array(6).fill(0);
      for (const w of who) {
        const k = at2.indexOf(Math.min(...at2));
        if (at2[k] >= end) break;
        rows[k].push([at2[k], at2[k] + w, "k"]);
        at2[k] += w;
      }
    }
    return { rows: rows.map((r) => r.filter((x) => x[0] < end)), end };
  });
  const seen = (c) => {
    const L = lanes({ way: c.way });
    return kaiLanes(L.rows, L.end, c.way === "static" || c.way === "one" ? [["k", "an answer"], c.way === "static" ? ["r", "nobody sits here"] : ["f", "empty"]] : [["k", "an answer"]]);
  };
  const at = (B) => aiServe({ prompt: P, output: O, batch: B });
  const PANELS = {
    one: (c, M) => ["Six seats, seen over time", seen(c) + kRow("A step", kaiSec(M.step)) + kRow("It reads", "all 16 GB") + kRow("And writes", "one token", "bad") + kRow("It can do", kaiPer(M.can), M.stuck ? "bad" : "")],
    step: (c, M) => ["One step of the GPU", kBars([1, 32, 64].map((b) => {
      const s = at(b);
      return [b === 1 ? "For one" : "For " + b, s.step, kaiSec(s.step), b === 1 ? "" : "good"];
    })) + kRow("It reads", "16 GB, each time") + kRow("Writes", "a token for each", "good") + kRow("32 at once", "a third slower", "good")],
    group: (c, M) => ["All together", seen(c) + kRow("The longest of " + c.seats, Math.round(M.long) + " tokens") + kRow("The average", O + " tokens") + kRow("Seats at work", kPct(M.seats), M.seats < 0.6 ? "bad" : "good") + kRow("It can do", kaiPer(M.can), M.stuck ? "bad" : "good")],
    cont: (c, M) => {
      const s = like(c, { way: "static" });
      return ["A free seat is filled", seen(c) + kBars([["All together", s.can, kaiPer(s.can), "bad", c.way === "static"], ["Seat by seat", like(c, { way: "cont" }).can, kaiPer(like(c, { way: "cont" }).can), "good", c.way === "cont"]]) + kRow("An answer costs", kaiUsd(M.each), "good")];
    },
    seats: (c, M) => ["How many seats?", kBars([16, 32, 64, 128, 256].map((b) => {
      const s = at(b);
      return [b + " seats", s.rps, s.rps.toFixed(1) + "/s", b > 64 ? "bad" : "", b === c.seats];
    })) + kRow("Full, each gets", Math.round(1 / at(c.seats).step) + " tokens/s", c.seats > 64 ? "bad" : "good") + kRow("A step then", kaiSec(at(c.seats).step))],
    limit: (c, M) => {
      const s = at(c.seats);
      return ["What holds it up?", kRow("Read the model", kaiSec(s.weights / (335e10 * 0.8))) + kRow("Do the sums for " + c.seats, kaiSec(s.batch * (1 + P / O) * 2 * s.M.params / (989e12 * 0.5)), s.memBound ? "" : "bad") + kRow("So it is held up by", s.memBound ? "reading" : "the sums", s.memBound ? "good" : "bad") + kRow("More seats", s.memBound ? "help" : "help nobody", s.memBound ? "good" : "bad") + kRow("Servers", c.n)];
    },
    sum: (c, M) => {
      const o = aiServe({ prompt: P, output: O, batching: false });
      return ["The whole design", kBars([["One by one", o.rps, o.rps.toFixed(2) + "/s", "bad"], ["Seat by seat", M.can, M.can.toFixed(1) + "/s", "good"]]) + kRow("Seats", c.seats) + kRow("Each gets", Math.round(M.words) + " tokens a second", "good") + kRow("An answer costs", kaiUsd(M.each), "good") + kRow("Before", kaiUsd(kaiEach(o)), "bad")];
    }
  };
  const like = (c, o) => solve(Object.assign({}, c, o));
  SD_LIVE["continuous-batching"] = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    slow: 1,
    thin,
    legend: [["up", "takes a seat"]],
    warm: (c) => Math.min(14e3, solve(c).gen * 1500),
    cards: (c, M) => [{ k: "rps", t: "Questions", v: c.rps, fmt: (v) => v < 1 ? kaiPer(v) : Math.round(v) + "/s", tone: "" }, { k: "can", t: "It can do", v: M.top, fmt: (v) => v < 10 ? v.toFixed(1) + "/s" : Math.round(v) + "/s", tone: M.stuck ? "bad" : "good" }, { k: "words", t: "Each one gets", v: M.words, fmt: (v) => Math.round(v) + " tokens/s", tone: M.words < 40 ? "warm" : "" }, { k: "each", t: "An answer costs", v: M.each, fmt: kaiUsd, tone: M.each > 3e-4 ? "bad" : "good" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Questions", kaiPer], ["way", "Answers are written", (v) => ({ one: "one by one", static: "in groups", cont: "seat by seat" })[v]], ["seats", "Seats", kN], ["n", "GPU servers", kN]], [["It can do", (M) => M.top, (v) => v.toFixed(1) + "/s", false], ["An answer costs", (M) => M.each, kaiUsd, true], ["GPUs busy", (M) => M.use, kPct, true]]),
    operate: {
      start: { rps: 5, way: "one", seats: 16 },
      rps: [1, 100],
      rate: "Questions",
      panels: [["group", "The seats"], ["cont", "Seat by seat"], ["seats", "How many"], ["limit", "The limit"]],
      counts: [{ k: "n", t: "GPU servers", most: 6 }],
      segs: [{ k: "way", t: "Answers are written", o: [["one", "One by one"], ["static", "In groups"], ["cont", "Seat by seat"]] }, { k: "seats", t: "Seats", when: (S) => S.way !== "one", o: [[16, "16"], [32, "32"], [64, "64"], [256, "256"]] }],
      why(c, M) {
        const e = `${c.n > 1 ? c.n + " servers" : "The server"} can do **${M.top.toFixed(1)} a second**, and ${kaiPer(c.rps)} come.`;
        if (c.way === "one") return `Each step reads all 16 GB of the model, to write **one token for one person**. ${e}`;
        if (c.way === "static") return `The group ends when its longest answer ends, after about ${Math.round(M.long)} tokens. The average has ${O}, so **${kPct(1 - M.seats)} of the seats** are paid for and empty. ${e}`;
        if (c.seats > 64) return `With ${c.seats} seats the server writes no more than with 64, because it is busy with the sums. When it is full, each one gets only **${Math.round(1 / at(c.seats).step)} tokens** a second. ${e}`;
        return `As soon as one answer ends, the next person sits down. ${e}`;
      },
      goals: [
        { text: "Answer **15 a second** with one server.", test: (c, M) => c.n === 1 && c.rps >= 14.7 && !M.stuck, win: "Same GPU, same model. Only the seats are never empty." },
        { text: "Answer **20 a second** with one server.", test: (c, M) => c.n === 1 && c.rps >= 19.6 && !M.stuck, win: "More seats, up to the point where the sums take longer than the reading." },
        { text: "Answer **70 a second**, and let everyone have at least 40 tokens a second even when it is full.", test: (c, M) => c.rps >= 68.6 && !M.stuck && 1 / at(c.seats).step >= 40 && c.way === "cont", win: "Past the limit only another server helps." }
      ]
    }
  };
}
