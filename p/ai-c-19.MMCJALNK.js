import {
  kaiGb,
  kaiMap,
  kaiPer,
  kaiSec,
  kaiUsd
} from "./c.6LWOTPDQ.js";
import "./c.IP2AQQSF.js";
import {
  AI_GPUS,
  AI_MEM_USE,
  AI_MODELS,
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
  kRow
} from "./c.ZRJI6443.js";
import {
  SD_CONCEPTS
} from "./c.FO75J3R7.js";
import "./c.MDPNK7B2.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.ai.heavy.19.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "model-parallelism": { "learn": { "idea": ["When a model's weights are bigger than one GPU's memory, it must be split. **Tensor parallelism** cuts every layer's matrices into slices, one per GPU; each GPU stores and reads only its slice, and after each layer the GPUs combine their results (an all-reduce). Because that exchange happens many times per token, it needs the very fast links inside one server.", "**Pipeline parallelism** gives each server a range of layers and passes activations from one to the next, once per boundary per token, so it works across servers. Several micro-batches keep every stage busy. **Data parallelism** is simply more identical copies behind the router: the way capacity grows once one copy fits well.", "How many GPUs per copy is a cost decision, not just a fit decision. A copy that barely fits the weights has no room for KV cache, runs tiny batches and is very expensive per answer. Giving it more GPUs leaves room for a full batch and adds bandwidth, so each step is faster too; communication overhead eventually limits the gain."], "flow_title": "Three ways to use more GPUs", "flow": [{ "t": "Tensor parallel", "d": "split every layer across GPUs in one server" }, { "t": "Pipeline parallel", "d": "split the layers across servers" }, { "t": "Data parallel", "d": "more whole copies behind the router" }], "key": [{ "term": "Tensor parallelism (TP)", "means": "Every layer's weights split across GPUs, which exchange partial results after each layer." }, { "term": "All-reduce", "means": "The step where GPUs add up their partial results so each has the full answer." }, { "term": "Pipeline parallelism (PP)", "means": "Layers split into stages on different GPUs or servers, with activations passed along." }, { "term": "Pipeline bubble", "means": "Time a stage sits idle waiting for work; reduced by keeping several micro-batches in flight." }, { "term": "Data parallelism", "means": "Identical copies of the model, each serving its own requests." }, { "term": "NVLink", "means": "NVIDIA's high-bandwidth link between GPUs in one server: about 900 GB/s per H100." }], "numbers": ["70B model in 16-bit: **141 GB**; its cache is **328 KB per token**, about **369 MB** per chat request.", "On 2 × H100: weights fit with about **2.8 GB** to spare: **7** requests, about **1** answer a second, about **$14.60** per million output tokens.", "On 4 × H100: full batch of **256**, about **11** answers a second, about **$2.73** per million (this model ignores communication time, so real gains from more GPUs are a little smaller).", "NVLink on H100: **900 GB/s**; network links between servers are typically 50 to 400 Gb/s per port, several times slower."], "how_intro": "The chapters on the left, explained. Press Watch it to replay one.", "how": [{ "title": "Tensor parallelism", "text": ["Each GPU holds a slice of every layer and reads only its slice, so the step uses all their bandwidth.", "The GPUs exchange results after every layer, so keep them in one server on NVLink."], "sim": "live" }, { "title": "Fitting is not serving", "text": ["Weights that barely fit leave no room for cache, and a tiny batch makes every answer expensive.", "Choose GPUs per copy for a healthy batch, not just for the weights."], "sim": "live" }, { "title": "Pipelines and copies", "text": ["Pipeline parallelism spans servers by splitting layers; micro-batches keep stages busy.", "Data parallelism, more copies, grows capacity in steps of one copy."], "sim": "live" }], "choose": [{ "q": "A 70B model fits on two H100s. Your manager asks why you are using four per copy.", "option": [{ "name": "Two GPUs leave almost no memory for KV cache, so the batch is tiny and each answer costs about six times more", "grade": "Strong", "text": "Four GPUs per copy make a full batch possible; cost per answer falls even though each copy costs twice as much.", "sim": "live" }, { "name": "Four is the standard", "grade": "Weak", "text": "That is not a reason; the memory sum is." }] }, { "q": "A model needs 16 GPUs. How would you split it?", "option": [{ "name": "Tensor parallel across all 16 GPUs in two servers", "grade": "Weak", "text": "Every layer would exchange data over the slower network between servers." }, { "name": "Tensor parallel 8 within each server, pipeline parallel 2 across the two servers", "grade": "Strong", "text": "The chatty all-reduces stay on NVLink; only one hand-over per token crosses the network.", "sim": "live" }] }], "tradeoffs": [{ "choice": "GPUs per copy", "pick": "enough for weights plus a full batch of cache", "over": "the minimum that fits the weights", "why": "A starved cache makes each answer several times more expensive; too many GPUs per copy adds communication overhead." }, { "choice": "Splitting across servers", "pick": "pipeline parallelism between servers", "over": "tensor parallelism across them", "why": "Pipeline stages exchange data once per boundary per token, tensor slices after every layer." }], "related": ["inference-router"], "interview": { "intro": "Large-model questions test whether you know why a model is split and how. Lead with the memory sum, then name the split.", "when": ["Any model larger than one GPU's memory.", "Choosing GPUs per copy for cost.", "Explaining capacity steps when the fleet grows."], "say": [{ "weak": "We run the 70B model on GPUs.", "strong": "141 GB of weights, so we run tensor parallel 4 on one H100 server: 35 GB per GPU and about 147 GB left for cache, so full batches of 256 and about 11 answers a second per copy." }, { "weak": "We add GPUs when traffic grows.", "strong": "We add whole copies, four GPUs at a time, and keep one spare copy, because one failed GPU takes down its whole copy." }], "traps": ["Splitting tensor parallel across servers.", "Choosing the fewest GPUs that fit the weights.", "Forgetting that one failed GPU stops the whole copy."] }, "check": [{ "q": "Why can't one 80 GB GPU serve a 70B model in 16-bit form?", "options": ["The weights alone are about 141 GB", "70B models need special GPUs", "The cache is too large"], "answer": 0, "why": "70.6 billion × 2 bytes." }, { "q": "What does tensor parallelism split?", "options": ["Requests between copies", "Every layer's weights across GPUs", "The layers across servers"], "answer": 1, "why": "Each GPU holds a slice of every layer." }, { "q": "Which kind of split is best suited to crossing between servers?", "options": ["Tensor parallelism", "Pipeline parallelism", "Neither"], "answer": 1, "why": "It exchanges data once per stage boundary per token." }, { "q": "Why can two GPUs per copy be more expensive per answer than four?", "options": ["Two GPUs are slower each", "With the weights filling memory, the batch is tiny", "Licences cost more"], "answer": 1, "why": "Each step's weight read is shared by very few requests." }] }, "sim": [{ "id": "live", "title": "Several GPUs for one model, live", "live": "model-parallelism", "intro": "Some models are too large for any GPU you can buy. Then several of them have to share one model, and that means they have to talk. How you cut it decides how much they talk, and that decides whether it works.", "outro": "First make it fit, then give it room, keep the talkers close, and copy what works. Now five a second come.", "step": [{ "from": "router", "to": "tp4", "msg": "Too large", "kind": "problem", "t": "It does not even start", "say": "The model has **141 GB**, and one GPU can hold 72. There is nothing to be tuned here. It does not load, and all who ask get an error. If you want this model, it has to be on more than one GPU.", "idea": "The largest box in the shop is too small.", "panel": "fit" }, { "from": "router", "to": "tp4", "msg": "Two halves", "kind": "solution", "t": "Each takes half of every layer", "say": "So you **cut every layer in half**, and each GPU does its half. Now it fits. But only 2.8 GB are left over, enough for seven chats. Two of the dearest GPUs you can get answer one person a second.", "idea": "It fits like a foot in a shoe two sizes too small.", "set": { "g": 2 }, "panel": "fit" }, { "from": "router", "to": "tp4", "msg": "Four slices", "kind": "solution", "t": "Now there is room", "say": "With **four GPUs** the model takes less than half of the memory. The rest is for people, and 256 of them can chat. Twice the money, and ten times as many answers. Each GPU now has a quarter of every layer.", "idea": "Room is what you pay for, and room is what earns.", "set": { "g": 4 }, "panel": "fit" }, { "from": "router", "to": "tp4", "msg": "They talk", "kind": "how it works", "t": "160 times for one token", "say": "A quarter of a layer is no result. So after each layer the four **add up what they have**, and only then does the next one begin. That is 160 times for a single token. It works because they sit in one server, joined by a very fast wire.", "idea": "Four who work on one sentence have to sit at one table.", "set": { "rps": 8 }, "panel": "cut" }, { "from": "router", "to": "tp4", "msg": "Farther away", "kind": "problem", "t": "Eight do less than four", "say": "More people come, so you take **eight**. They do not fit in one server, so half of them sit in another, and talk over the network. That is eighteen times slower than the wire. Now they talk longer than they work, and eight of them do less than four did.", "idea": "A table that reaches into the next house is no table.", "set": { "g": 8, "rps": 14 }, "panel": "wire" }, { "from": "router", "to": "tp4", "msg": "Half the layers", "kind": "solution", "t": "You do the first forty, I do the rest", "say": "You cut it **the other way**. The first server has layers 1 to 40, the second one 41 to 80. Between them, the work changes hands only once for each token. The network is quick enough for that. But look at what comes out.", "idea": "It is hardly better. Something else is wrong now.", "set": { "way": "stage" }, "panel": "stage" }, { "from": "router", "to": "tp4", "msg": "One waits", "kind": "problem", "t": "While I work, you wait", "say": "There is only **one group of chats**. While the first server works on it, the second has nothing to do. Then the group moves on, and the first one waits. Each of them stands around for half of the time, and both are paid for all of it.", "idea": "A line of workers needs more than one piece of work.", "panel": "stage" }, { "from": "router", "to": "tp4", "msg": "Two groups", "kind": "solution", "t": "There is always one on the way", "say": "So you make **two groups** out of the chats. While one is with the second server, the other one is with the first. Then they change places. Nobody waits any more, and eight GPUs do nearly twice as much as four.", "idea": "Keep every station busy, and the line pays off.", "set": { "split": 2 }, "panel": "stage" }, { "from": "router", "to": "tp4", "msg": "Or just twice", "kind": "insight", "t": "Two copies that know nothing of each other", "say": "But do you need that? The model **fits into four GPUs**. So you can put a second copy next to the first, with a router in front. They do not talk at all, and if one breaks, the other goes on. For the same money, it even does a little more.", "idea": "If it fits into one server, do not spread it over two.", "set": { "g": 4, "way": "slice", "split": 1, "n": 2 }, "panel": "copy" }, { "from": "router", "to": "tp4", "msg": "How many?", "kind": "trade-off", "t": "Two, four or eight for one copy", "say": "With two, there is no room for chats, and an answer is dear. With eight over the network, they talk too much. **Four is where it is cheapest**: full of people, and all at one table. Only a model that is larger still needs the second server.", "idea": "As few as leave room, and all of them close together.", "panel": "many" }, { "from": "router", "to": "tp4", "msg": "All together", "kind": "complete design", "t": "The complete design", "say": "One copy is four GPUs in one server, each with a slice of every layer. When more people come, you **add copies**. And only for a model that does not fit into a server do you cut it into stages.", "idea": "First fit, then room, then copies.", "set": { "n": 3, "rps": 24 }, "panel": "sum" }] }], "play": { "intro": "Your premium tier runs a 70B model. Each server here is one copy on four H100s (tensor parallel), sized from the memory and bandwidth maths: about 11 answers a second for about $20,000 a month. Grow the fleet in whole copies.", "rps": 100, "flow": [{ "name": "Premium request (70B)", "share": 1, "path": ["router", "tp4"] }], "node": [{ "id": "tp4", "n": 6, "serve": { "gpu": "h100", "model": "70b", "tp": 4, "prompt": 1e3, "output": 250 } }], "goal": [{ "text": "Push traffic until the **70B copies** go past 100%.", "overload": "tp4", "hold": 2 }, { "text": "Serve **200** requests a second with under **1%** errors.", "rps": 200, "err": 1, "win": "About 18 copies, 72 H100s: roughly $360,000 a month. The 8B model would need about 9 GPUs." }, { "text": "At **150** a second, **kill a server** and keep errors under **1%**.", "rps": 150, "killed": true, "err": 1, "win": "Losing one GPU takes out the whole four-GPU copy, so spare capacity comes in copies too." }] } } });

// src/js/14-model-parallelism.js
{
  let run = function(c, n, seed, keep = true) {
    const M = solve(c), z = keep ? zoom(c) : 1, ids = cards(c).map((x) => x[0]), talkers = c.n > 1 ? 0 : ids.length, stages = c.way === "stage" && c.g > BOX && c.n === 1;
    let G, turn = 0;
    return kPlay({ n, rate: c.rps / z, seed, keep, look: 550, setup(s) {
      G = s.st("c0", M.none ? 0.5 : Math.max(1, Math.round(M.seats * c.n / z)));
      if (keep && talkers > 1 && !M.none) {
        const g = () => {
          if (!s.on()) return;
          if (stages) s.side(function* () {
            yield ["go", "c0", "c1", 1, "cdc"];
          });
          else ids.forEach((a, i) => s.side(function* () {
            yield ["go", a, ids[(i + 1) % ids.length], 1, "cdc"];
          }));
          s.at(s.t + (stages && c.split < 2 ? 1500 : 700), g);
        };
        g();
      }
    }, *make(r, s) {
      yield ["go", "u", "rt", 20, "req"];
      if (M.none) {
        r.bad = 1;
        yield ["back", "u", "rt", 20, "fail"];
        return;
      }
      const to = c.n > 1 ? ids[turn++ % ids.length] : ids[0], from = c.n > 1 || !stages ? to : ids[ids.length - 1], word = function* () {
        yield ["back", "rt", from, 20, "res"];
        yield ["back", "u", "rt", 20, "res"];
      };
      yield ["take", G, "rt", "up"];
      yield ["go", "rt", to, 20, "up"];
      yield M.S.prefill * 1e3;
      const T = (M.gen - M.S.prefill) * 1e3;
      for (let i = 0; i < 6; i++) {
        yield T / 6;
        if (i < 5) s.side(word);
      }
      s.free(G);
      yield* word();
    } });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", "People", ...kAt(0, 0), { tag: "" })], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c), cs = cards(c), wide = cs.length > 2;
    N.push(kPart("rt", "gateway", "Router", ...kAt(3, 0), { tag: "" }));
    E.push(["u", "rt"]);
    const at = cs.length === 1 ? [[6.2, 0]] : cs.length === 2 ? [[5.9, -1.1], [6.6, 1.3]] : cs.length === 3 ? [[5.8, -1.9], [6.7, 0], [6.5, 2]] : [[5.6, -1.1], [8.4, -1.1], [8.6, 1.3], [5.8, 1.3]];
    cs.forEach(([id, t, k], i) => N.push(kPart(id, "gpu", tight && wide ? t.replace("Server ", "S").replace("Copy ", "C").replace("GPU ", "G") : t, ...kAt(...at[i]), Object.assign({ n: Math.min(4, k), small: wide ? 1 : 0 }, i ? { tag: "" } : M.none ? { tag: "Does not fit", state: "over" } : kLoad(M.use)))));
    if (c.n > 1) cs.forEach((x) => E.push(["rt", x[0]]));
    else {
      E.push(["rt", "c0"]);
      if (cs.length === 2) {
        E.push(["c0", "c1"]);
        if (c.way === "stage") E.push(["rt", "c1"]);
      }
      if (cs.length > 2) cs.forEach((x, i) => E.push([x[0], cs[(i + 1) % cs.length][0]]));
    }
    return { nodes: N, edges: E };
  };
  const P = 1e3, O = 250, BOX = 4, DOTS = 8;
  const WIRE = { nv: { bw: 9e11, lat: 5e-6, name: "the short wire" }, net: { bw: 5e10, lat: 4e-5, name: "the network" } };
  const M70 = AI_MODELS["70b"];
  const base = { rps: 2, g: 1, way: "slice", split: 1, n: 1 };
  const step = (c, S, B) => {
    const many = B * (1 + (B > 1 ? P / O : 0)) * M70.hidden * 2, boxes = Math.ceil(c.g / BOX), w = c.way === "slice" && boxes > 1 ? WIRE.net : WIRE.nv, talk = c.g === 1 ? 0 : 2 * M70.layers * (w.lat + many / w.bw);
    if (c.way === "slice" || boxes === 1) return { work: S.stepAt(B), talk, idle: 0, turn: S.stepAt(B) + talk };
    const b = B / c.split, one = S.stepAt(b) + 2 * M70.layers / boxes * (WIRE.nv.lat + many / c.split / WIRE.nv.bw) + WIRE.net.lat + many / c.split / WIRE.net.bw, turns = Math.max(c.split, boxes);
    return { work: S.stepAt(b) * c.split, talk: (one - S.stepAt(b)) * c.split, idle: (turns - c.split) * one, turn: turns * one };
  };
  const solve = kKeep((c) => {
    const S = aiServe({ model: "70b", tp: c.g, prompt: P, output: O }), all = c.g * AI_GPUS.h100.mem, boxes = Math.ceil(c.g / BOX), o = { S, all, boxes, gpus: c.g * c.n, left: S.kvFree, seats: S.batch, none: !S.batch, bad: 0, month: S.usdHour * 730 * c.n };
    if (o.none) return Object.assign(o, { use: Infinity, busy: Infinity, can: 0, top: 0, each: Infinity, words: 0, gen: 0, B: 0, talk: 0, work: 0, idle: 0, turn: 0, stuck: true, come: c.rps, out: 0 });
    const full = step(c, S, S.batch), can = S.batch / (O * full.turn), top = can * c.n, r = c.rps / c.n;
    let a = 0, b = S.batch;
    for (let i = 0; i < 40; i++) {
      const m = (a + b) / 2;
      if (r * O * step(c, S, Math.max(1, m)).turn > m) a = m;
      else b = m;
    }
    const now = step(c, S, Math.max(1, b)), use = c.rps / top;
    Object.assign(o, { use, busy: use, can, top, B: b, each: S.usdHour / (can * 3600), words: 1 / now.turn, gen: S.prefill + O * now.turn, talk: full.talk, work: full.work, idle: full.idle, turn: full.turn });
    return use >= 1 ? Object.assign(o, { stuck: true, come: c.rps, out: top }) : o;
  });
  const zoom = (c) => Math.max(1, c.rps / 2.5), thin = (c) => Math.max(1, Math.round(zoom(c)));
  const cards = (c) => c.n > 1 ? Array.from({ length: Math.min(3, c.n) }, (_, i) => [`c${i}`, "Copy " + (i + 1), c.g]) : c.g > BOX ? Array.from({ length: c.g / BOX }, (_, i) => [`c${i}`, "Server " + (i + 1), BOX]) : Array.from({ length: c.g }, (_, i) => [`c${i}`, c.g === 1 ? "One GPU" : "GPU " + (i + 1), 1]);
  const like = (c, o) => solve(Object.assign({}, c, o)), rate = (v) => v < 10 ? v.toFixed(1) + "/s" : Math.round(v) + "/s";
  const PANELS = {
    fit: (c, M) => {
      const w = Math.min(1, M.S.weights / M.all), k = M.none ? 0 : Math.min(M.B, M.seats) * M.S.kvSeq / M.all;
      return [c.g > 1 ? c.g + " GPUs hold it together" : "Too large for one", kaiMap([["w", w, "the model"], ["k", k, "chats"], ["r", Math.min(1 - AI_MEM_USE, 1 - w - k), "kept back"], ["f", Math.max(0, AI_MEM_USE - w - k), ""]]) + kRow("The model", kaiGb(M.S.weights), M.none ? "bad" : "") + kRow("They can hold", kaiGb(M.all * AI_MEM_USE), M.none ? "bad" : "good") + kRow("Room for", M.none ? "nobody" : kN(M.seats) + " chats", M.seats < 20 ? "bad" : "good") + kRow("It can do", M.none ? "nothing" : rate(M.top), M.stuck ? "bad" : "good")];
    },
    cut: (c, M) => ["A slice of every layer", kRow("Layers", M70.layers) + kRow("A GPU has", "1/" + c.g + " of each") + kRow("After each layer", "they add up", "warm") + kRow("In one step", kN(2 * M70.layers) + " times") + kBars([["Work", M.work, kaiSec(M.work), "good"], ["Talk", M.talk, kaiSec(M.talk), M.talk > M.work * 0.3 ? "bad" : ""]]) + kRow("An answer costs", kaiUsd(M.each))],
    wire: (c, M) => ["How far apart are they?", kRow("In one server", "900 GB/s", "good") + kRow("Between two", "50 GB/s", "bad") + kBars([["Work", M.work, kaiSec(M.work), "good"], ["Talk", M.talk, kaiSec(M.talk), M.talk > M.work * 0.3 ? "bad" : ""], ["Wait", M.idle, kaiSec(M.idle), M.idle > 0 ? "bad" : ""]]) + kRow("8 GPUs do", rate(M.top)) + kRow("4 GPUs do", rate(like(c, { g: 4, way: "slice", split: 1 }).top))],
    stage: (c, M) => ["Some layers each", kRow("Server 1", "layers 1 to 40") + kRow("Server 2", "layers 41 to 80") + kRow("They talk", "once for each token", "good") + kRow("Groups on the way", c.split, c.split < 2 ? "bad" : "good") + kBars([["Work", M.work, kaiSec(M.work), "good"], ["Talk", M.talk, kaiSec(M.talk)], ["Wait", M.idle, kaiSec(M.idle), M.idle > 0 ? "bad" : ""]]) + kRow("It can do", rate(M.top), M.idle ? "bad" : "good")],
    copy: (c, M) => {
      const a = like(c, { g: 8, n: 1, way: "stage", split: 2 }), b = like(c, { g: 4, n: 2, way: "slice" });
      return ["Eight GPUs, two ways", kBars([["One large", a.top, rate(a.top), "", c.n === 1], ["Two copies", b.top, rate(b.top), "good", c.n > 1]]) + kRow("One breaks", c.n > 1 ? "leaves another" : "leaves nothing", c.n > 1 ? "good" : "bad") + kRow("They talk", c.n > 1 ? "not at all" : "for each token", c.n > 1 ? "good" : "") + kRow("One more later", c.n > 1 ? "just add it" : "rebuild it all", c.n > 1 ? "good" : "bad")];
    },
    many: (c, M) => ["How many for one copy?", kBars([2, 4, 8].map((g) => {
      const X = like(c, { g, n: 1, way: "slice", split: 1 });
      return [g + " GPUs", X.each, kaiUsd(X.each), g === 4 ? "good" : "bad", c.g === g];
    })) + kRow("Two", "no room for chats") + kRow("Four", "full, and near", "good") + kRow("Eight, over the net", "much talk") + kRow("In a month", kaiUsd(M.month))],
    sum: (c, M) => ["The whole design", kRow("The model", kaiGb(M.S.weights)) + kRow("One copy", c.g + " GPUs, one server", "good") + kRow("Talk in a step", kPct(M.talk / M.turn), "good") + kRow("Copies", c.n) + kRow("Together", rate(M.top), "good") + kRow("An answer costs", kaiUsd(M.each), "good")]
  };
  SD_LIVE["model-parallelism"] = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    slow: 1,
    thin,
    legend: [["up", "to the GPUs"], ["cdc", "GPUs talk"]],
    warm: (c) => Math.min(2e4, 3e3 + solve(c).gen * 1100),
    cards: (c, M) => [{ k: "rps", t: "Questions", v: c.rps, fmt: kaiPer, tone: "" }, { k: "gpus", t: "GPUs", v: M.gpus, fmt: kN, tone: "" }, { k: "top", t: "They can do", v: M.top, fmt: rate, tone: M.stuck ? "bad" : "good" }, { k: "each", t: "An answer costs", v: M.each, fmt: (v) => isFinite(v) ? kaiUsd(v) : "nothing works", tone: M.each > 1e-3 ? "bad" : "good" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Questions", kaiPer], ["g", "GPUs for one copy", kN], ["way", "Each server has", (v) => v === "slice" ? "a slice of all layers" : "some of the layers"], ["split", "Groups on the way", kN], ["n", "Copies", kN]], [["They can do", (M) => M.top, rate, false], ["Talk in a step", (M) => M.talk, (v) => v ? kaiSec(v) : "none", true], ["An answer costs", (M) => M.each, (v) => isFinite(v) ? kaiUsd(v) : "nothing works", true]]),
    operate: {
      start: { rps: 5 },
      rps: [1, 40],
      rate: "Questions",
      panels: [["fit", "The memory"], ["wire", "The wires"], ["copy", "Copies"], ["many", "How many"]],
      counts: [{ k: "n", t: "Copies", most: 5 }],
      segs: [{ k: "g", t: "GPUs for one copy", o: [[1, "1"], [2, "2"], [4, "4"], [8, "8"]] }, { k: "way", t: "Two servers share", when: (S) => S.g > BOX, o: [["slice", "Every layer"], ["stage", "Half the layers each"]] }, { k: "split", t: "Groups on the way", when: (S) => S.g > BOX && S.way === "stage", o: [[1, "1"], [2, "2"]] }],
      why(c, M) {
        if (M.none) return `The model has ${kaiGb(M.S.weights)}, and one GPU can hold ${kaiGb(AI_GPUS.h100.mem * AI_MEM_USE)}. **Nobody gets an answer.**`;
        const e = `${M.gpus} GPUs can do **${rate(M.top)}**, and ${kaiPer(c.rps)} come.`;
        if (M.seats < 20) return `It fits, but only ${kaiGb(M.left)} are left, enough for **${M.seats} chats**. ${e}`;
        if (M.boxes > 1 && c.way === "slice") return `The GPUs put their slices together ${2 * M70.layers} times in each step, **over the network**. That is ${kaiSec(M.talk)} of talk for ${kaiSec(M.work)} of work. ${e}`;
        if (M.idle) return `While one server works on the group, **the other one waits** for it. ${e}`;
        return `In each step they work for ${kaiSec(M.work)} and talk for **${kaiSec(M.talk)}**. ${e}`;
      },
      goals: [
        { text: "Answer **5 a second**.", test: (c, M) => c.rps >= 4.9 && !M.stuck, win: "It has to fit, and leave room for the chats." },
        { text: "Use **8 GPUs** in one copy, and get at least **20 a second** out of them.", test: (c, M) => c.g === 8 && c.n === 1 && M.top >= 20, win: "What has to talk a lot belongs together. What talks little may be far apart." },
        { text: "Answer **30 a second**, with each copy inside one server.", test: (c, M) => c.rps >= 29.4 && !M.stuck && c.g === 4, win: "Once a copy is good, you only make more of them." }
      ]
    }
  };
}
