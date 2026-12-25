import {
  kaiEach,
  kaiGb,
  kaiLoad,
  kaiMap,
  kaiMonth,
  kaiTalk,
  kaiUsd
} from "./c.6LWOTPDQ.js";
import "./c.IP2AQQSF.js";
import {
  AI_GPUS,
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
  kRand,
  kRow
} from "./c.ZRJI6443.js";
import {
  SD_CONCEPTS
} from "./c.FO75J3R7.js";
import "./c.MDPNK7B2.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.ai.heavy.22.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "quantization": { "learn": { "idea": ["**Quantization** stores weights with fewer bits: 8-bit integers or floating point, or 4-bit integers with a scale for each small group of weights. The weights take half or a quarter of the memory, so a model fits on fewer GPUs, more memory is left for the KV cache, and each decode step reads fewer bytes.", "It saves the most where memory is the bottleneck: small GPUs, big models, long contexts. Where the batch is already full and prefill arithmetic dominates, savings are small unless the GPU can also do the arithmetic in fewer bits (H100s support 8-bit floating point).", "The cost is approximation. 8-bit is usually close to lossless; 4-bit loses more and varies by model and task. Treat it like any risky release: measure on an evaluation set of your own real tasks, compare per category, and route any weak category to the full-precision model."], "flow_title": "Should we quantize?", "flow": [{ "t": "Is memory the limit?", "d": "weights do not fit, or the batch is small" }, { "t": "Pick bits", "d": "8-bit first, 4-bit if memory is still short" }, { "t": "Measure", "d": "your own graded tasks, per category" }, { "t": "Route", "d": "send weak categories to full precision" }], "key": [{ "term": "Quantization", "means": "Storing numbers with fewer bits, accepting small rounding errors." }, { "term": "Weight-only quantization", "means": "Only the weights are stored in low precision; arithmetic still runs at 16 bits." }, { "term": "FP8", "means": "8-bit floating point, supported in hardware on H100s for both storage and arithmetic." }, { "term": "Group scale", "means": "A shared factor for a small group of weights that maps 4-bit levels back to real values." }, { "term": "Evaluation set", "means": "Graded examples of your real tasks used to compare model versions." }], "numbers": ["70B weights: **141 GB** in 16-bit, **71 GB** in 8-bit, **35 GB** in 4-bit.", "8B on an L4: about **$0.54** per million output tokens in 16-bit, **$0.30** in 8-bit.", "8B on an H100: about **$0.31** in 16-bit and in 4-bit (memory was not the limit; arithmetic was).", "70B: about **$2.73** on 4 GPUs in 16-bit and on 1 GPU in 4-bit."], "how_intro": "The chapters on the left, explained. Press Watch it to replay one.", "how": [{ "title": "Smaller weights", "text": ["Bits per weight × parameters = memory. 4-bit puts a 70B model on one H100.", "The freed memory becomes room for the KV cache."], "sim": "live" }, { "title": "Where it pays", "text": ["Big savings when memory limits the batch or the GPU count; small savings when it does not.", "Work it out for your GPU, model and prompt sizes before deciding."], "sim": "live" }, { "title": "Measure the quality", "text": ["Compare scores on your own tasks, per category.", "Route categories that suffer to the full-precision model."], "sim": "live" }], "choose": [{ "q": "Your 8B chat model on H100s already runs full batches. Someone proposes 4-bit to halve the GPU bill. What do you say?", "option": [{ "name": "Agree: 4 bits is a quarter of 16, so the bill falls a lot", "grade": "Weak", "text": "Memory was not the limit here; this model shows no saving, and some quality risk comes with it." }, { "name": "Work out the saving first: here it is close to nothing, so it is not worth the quality risk", "grade": "Strong", "text": "Quantize where memory is the bottleneck. Here, a smaller batch target or prefix caching may save more.", "sim": "live" }] }, { "q": "The 4-bit model scores 1% lower overall. How do you decide whether to ship it?", "option": [{ "name": "Look at scores per task category and at what the product needs", "grade": "Strong", "text": "A 1% average can hide a 10% drop in one category. Route that category to the full-precision model.", "sim": "live" }, { "name": "1% is small, ship it", "grade": "Weak", "text": "Averages hide the cases users notice." }] }], "tradeoffs": [{ "choice": "Precision", "pick": "8-bit first", "over": "4-bit straight away", "why": "8-bit usually keeps quality and still halves the weights; go to 4-bit when memory is still the limit." }, { "choice": "Big model on few GPUs", "pick": "4-bit on one GPU per copy", "over": "16-bit on four", "why": "More independent copies, smaller failure units and similar cost per answer here; the cost is some quality, which you must measure." }], "related": ["inference-router"], "interview": { "intro": "Quantization comes up whenever cost or GPU count is tight. Show you know where it helps and that you would measure quality.", "when": ["A model does not fit, or barely fits, on the GPUs you have.", "Serving on small GPUs or at the edge.", "Cutting cost when memory limits the batch."], "say": [{ "weak": "We will quantize to save money.", "strong": "On L4s memory limits the batch to 37, so 8-bit weights raise it to 92 and cut cost per token by about 45%; we check quality on our eval set per category first." }, { "weak": "4-bit is always better.", "strong": "On H100s with full batches it saves almost nothing, so we only use it where it lets the 70B model run on one GPU." }], "traps": ["Assuming quantization always cuts cost in proportion to bits.", "Shipping a quantized model without evaluating on your own tasks.", "Ignoring the KV cache, which weight quantization does not shrink."] }, "check": [{ "q": "How big are a 70B model's weights in 4-bit form?", "options": ["About 18 GB", "About 35 GB", "About 141 GB"], "answer": 1, "why": "70.6 billion × 0.5 bytes." }, { "q": "When does weight quantization save the most?", "options": ["When memory limits the batch or the number of GPUs", "When the GPU is idle", "When prompts are very short and the batch is full"], "answer": 0, "why": "It saves memory and memory bandwidth." }, { "q": "What must you check before shipping a quantized model?", "options": ["Its scores on your own tasks, per category", "Its file name", "Nothing"], "answer": 0, "why": "Quality loss varies by model and task." }, { "q": "Does 4-bit weight quantization shrink the KV cache?", "options": ["Yes, by four times", "No, the cache is stored separately (cache quantization is a different option)", "It removes it"], "answer": 1, "why": "Weights and cache are different memory; here the cache stays 16-bit." }] }, "sim": [{ "id": "live", "title": "Fewer digits, live", "live": "quantization", "intro": "A model is a long list of numbers, and each has more digits than you may need. If you write them down shorter, the model takes half the room, or a quarter. It also gets a little wrong. The question is where you notice.", "outro": "Half the digits first, and test on your own questions. Now the large model costs too much. Make it cheaper, and look at the sums.", "step": [{ "from": "router", "to": "q16", "msg": "Many digits", "kind": "how it works", "t": "Two bytes for each number", "say": "The model has seventy billion numbers, and each takes **sixteen bits**, or two bytes. Together that is 141 GB. One GPU has 80, so four of them hold it, with room for chats. Only two people ask each second, but you pay for all four.", "idea": "You pay for the size, not for the questions.", "panel": "size" }, { "from": "router", "to": "q16", "msg": "Rounding", "kind": "insight", "t": "0.7312, or about 0.73", "say": "Do you need all these digits? **With 8 bits** there are 255 steps to choose from, and each number goes to the nearest. That is hardly off at all. With 4 bits there are fifteen steps, and the nearest one can be some way off.", "idea": `You also say "about three o'clock", and nobody is late.`, "panel": "round" }, { "from": "router", "to": "q16", "msg": "8 bits", "kind": "solution", "t": "Half the size, half the GPUs", "say": "With **8 bits** the model is 71 GB. Now two GPUs are enough, and there is still room for the chats. Same model, same people, and half the bill. The answers? Let us look at them in a moment.", "idea": "Smaller things need smaller houses.", "set": { "bits": 8 }, "panel": "mem" }, { "from": "router", "to": "q16", "msg": "4 bits", "kind": "solution", "t": "On a single GPU", "say": "Why stop there? With **4 bits** it is 35 GB, and it fits on one GPU, with room for nearly a hundred chats. A quarter of what you paid at the beginning. You are proud, and switch it on for everyone.", "idea": "It all looks very good, from here.", "set": { "bits": 4 }, "panel": "mem" }, { "from": "router", "to": "q16", "msg": "The sums", "kind": "problem", "t": '"17 times 24 is 418"', "say": "Then somebody asks for **a sum**, and it is wrong. In a chat there are many good words, and it does not matter if a number is off by a little. In a sum only one digit is right, and it wins only just. A small push, and another one wins.", "idea": "A rounded number does harm where it is close.", "panel": "test" }, { "from": "router", "to": "q16", "msg": "Look first", "kind": "solution", "t": "Test it with your own questions", "say": "So you test **each kind of question on its own**, not all in one pot. With 4 bits, the sums are bad. With 8 bits, hardly anything changes, neither here nor there. You go back to 8, and still save half.", "idea": "An average would have told you that all is well.", "set": { "bits": 8 }, "panel": "test" }, { "from": "router", "to": "q16", "msg": "No gain", "kind": "problem", "t": "The small model on a large GPU", "say": "You are keen now, and do the same with **the small model**, twenty questions a second. It gets smaller, and there is more room. And it costs exactly the same as before. The memory was never short here. What takes time here is the arithmetic.", "idea": "More room does not help where nobody was waiting for room.", "set": { "what": "mid", "rps": 20 }, "panel": "same" }, { "from": "router", "to": "q16", "msg": "Here it pays", "kind": "insight", "t": "The small model on a small GPU", "say": "On **a small GPU** with 24 GB it is different. There the model takes most of the room. With half of it gone, more than twice as many chats fit, and an answer costs nearly half. The same trick, and another machine.", "idea": "First find out what is short. Then make it smaller.", "set": { "what": "small", "rps": 8 }, "panel": "same" }, { "from": "router", "to": "q16", "msg": "Which one?", "kind": "trade-off", "t": "Three ways, one table", "say": "Back to the large model. All the digits, half of them, or a quarter. **Half is nearly always right** to begin with. A quarter is for when you really have to, and if your test allows it. Or you send only the sums to a copy that has all its digits.", "idea": "Saving is a choice you make with a test in your hand.", "set": { "what": "big", "rps": 2 }, "panel": "pick" }, { "from": "router", "to": "q16", "msg": "All together", "kind": "complete design", "t": "The complete design", "say": "Eight bits for each number, two GPUs instead of four, and a test with your own questions that runs each time something changes. The bill is **half** of what it was, and nobody has noticed.", "idea": "Leave away what nobody misses, and check that nobody does.", "panel": "sum" }] }], "play": { "intro": "Premium traffic is split between the 70B model in 16 bits (four GPUs per copy) and in 4 bits (one GPU per copy). Capacities and prices come from the memory maths. Compare how many GPUs each half needs.", "rps": 100, "flow": [{ "name": "70B in 16 bits", "share": 0.5, "path": ["router", "q16"] }, { "name": "70B in 4 bits", "share": 0.5, "path": ["router", "q4"] }], "node": [{ "id": "q16", "n": 5, "serve": { "gpu": "h100", "model": "70b", "tp": 4, "prompt": 1e3, "output": 250 } }, { "id": "q4", "n": 18, "max": 60, "serve": { "gpu": "h100", "model": "70b", "bits": 4, "prompt": 1e3, "output": 250 } }], "goal": [{ "text": "Push traffic until the **4-bit copies** go past 100%.", "overload": "q4", "hold": 2 }, { "text": "Serve **150** requests a second with under **1%** errors.", "rps": 150, "err": 1, "win": "About 7 four-GPU copies (28 GPUs) against about 27 one-GPU copies: similar money, but losing one GPU costs a whole 16-bit copy." }, { "text": "At **150** a second, **kill a server** and keep errors under **1%**.", "rps": 150, "killed": true, "err": 1 }] } } });

// src/js/14-quantization.js
{
  let run = function(c, n, seed, keep = true) {
    const M = solve(c), z = keep ? zoom(c) : 1;
    return kaiTalk({ n, rate: c.rps / z, seed, keep, path: ["u", "rt", "gpu"], read: M.S.prefill, write: M.gen - M.S.prefill, say: 8 });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", "People", ...kAt(0, 0), { tag: "" })], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c), w = c.what === "small" ? "small GPU" : "GPU";
    N.push(kPart("rt", "gateway", "Router", ...kAt(3.7, 0), { tag: "" }), kPart("gpu", "gpu", M.gpus > 1 ? M.gpus + " " + w + "s" : "One " + w, ...kAt(7.4, 0), Object.assign({ n: Math.min(8, M.gpus) }, kLoad(M.use))));
    E.push(["u", "rt"], ["rt", "gpu"]);
    N.push(kPart("w", "blob", tight ? "The model" : "The model, " + c.bits + " bits", ...kAt(7.3, 2.7), { low: 1, small: 1, tag: kaiGb(M.size), state: c.bits === 4 ? "warm" : "ok" }));
    E.push(["w", "gpu"]);
    return { nodes: N, edges: E };
  };
  const P = 1e3, O = 250, DOTS = 8, FULL = 0.8, GROUP = 32, EASY = 2, HARD = 0.3;
  const base = { rps: 2, bits: 16, what: "big" };
  const HW = { big: { gpu: "h100", model: "70b", name: "70 billion", sizes: [1, 2, 4, 8] }, mid: { gpu: "h100", model: "8b", name: "8 billion", sizes: [1] }, small: { gpu: "l4", model: "8b", name: "8 billion", sizes: [1] } };
  const rounded = (xs, bits) => {
    const top = Math.pow(2, bits - 1) - 1, m = Math.max(...xs.map(Math.abs)), step = m / top;
    return xs.map((x) => Math.round(x / step) * step);
  };
  const error = kKeep(({ bits }) => {
    if (bits >= 16) return 0;
    const R = kRand(11), g = () => Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(2 * Math.PI * R());
    let e = 0, a = 0;
    for (let k = 0; k < 400; k++) {
      const x = Array.from({ length: GROUP }, g), y = rounded(x, bits);
      x.forEach((v, i) => {
        e += (v - y[i]) ** 2;
        a += v * v;
      });
    }
    return Math.sqrt(e / a);
  });
  const tips = (bits, lead) => error({ bits }) * Math.sqrt(2 / Math.PI) / 2 / lead;
  const fit = (what, bits) => {
    const h = HW[what], o = (tp2) => ({ gpu: h.gpu, model: h.model, tp: tp2, bits, prompt: P, output: O }), tp = h.sizes.find((t) => aiServe(o(t)).batch >= 32) || h.sizes[h.sizes.length - 1];
    return Object.assign(o(tp), { tp });
  };
  const solve = kKeep((c) => {
    const o = fit(c.what, c.bits), S = aiServe(o), n = Math.max(1, Math.ceil(c.rps / S.rps / FULL)), L = kaiLoad(Object.assign({ rps: c.rps, n }, o));
    return { S, n, tp: o.tp, gpus: n * o.tp, size: S.weights, use: L.use, busy: L.use, month: kaiMonth(S, n), each: kaiEach(S), words: L.words, gen: L.gen, B: L.B, seats: S.batch, can: S.rps, err: error({ bits: c.bits }), chat: tips(c.bits, EASY), sums: tips(c.bits, HARD), bad: 0 };
  });
  const zoom = (c) => Math.max(1, c.rps / 2.5), thin = (c) => Math.max(1, Math.round(zoom(c)));
  const name = (c) => HW[c.what].name;
  const like = (c, o) => solve(Object.assign({}, c, o)), BITS = [16, 8, 4], pct = (v) => v < 5e-4 ? "none" : (v * 100).toFixed(1) + "%";
  const SOME = [0.7312, -0.2045, 0.0587, -1], say = (v) => (v < 0 ? "–" : "") + Math.abs(v).toFixed(4);
  const PANELS = {
    size: (c, M) => ["Bytes for a number", kBars(BITS.map((b) => {
      const s = aiServe(fit(c.what, b)).weights;
      return [b + " bits", s, kaiGb(s), b === 16 ? "bad" : "", c.bits === b];
    })) + kRow("Numbers in the model", name(c)) + kRow("Bytes for each", c.bits / 8) + kRow("GPUs for a copy", M.tp, M.tp > 2 ? "bad" : "good") + kRow("In a month", kaiUsd(M.month))],
    round: (c, M) => {
      const a = rounded(SOME, 8), b = rounded(SOME, 4);
      return ["Fewer digits", SOME.slice(0, 3).map((v, i) => kRow(say(v), `${say(a[i])} · ${say(b[i])}`)).join("") + kRow("Steps there are", "255 · 15") + kRow("Off by, on average", `${pct(error({ bits: 8 }))} · ${pct(error({ bits: 4 }))}`, "warm") + kRow("", "8 bits · 4 bits")];
    },
    mem: (c, M) => {
      const all = M.tp * AI_GPUS[HW[c.what].gpu].mem, w = M.size / all, k = Math.min(M.B, M.seats) * M.S.kvSeq / all;
      return [M.tp > 1 ? M.tp + " GPUs, together" : "The memory of a GPU", kaiMap([["w", w, "the model"], ["k", k, "chats"], ["r", Math.min(0.1, 1 - w - k), "kept back"], ["f", Math.max(0, 0.9 - w - k), ""]]) + kRow("Room for", kN(M.seats) + " chats", "good") + kBars(BITS.map((b) => {
        const X = like(c, { bits: b });
        return [b + " bits", X.month, kaiUsd(X.month), b === 16 ? "bad" : "", c.bits === b];
      })) + kRow("GPUs", M.gpus)];
    },
    test: (c, M) => ["Tested on your own questions", kBars(BITS.slice(1).flatMap((b) => [[`Chat, ${b} bits`, tips(b, EASY), pct(tips(b, EASY)), "good", c.bits === b], [`Sums, ${b} bits`, tips(b, HARD), pct(tips(b, HARD)), tips(b, HARD) > 0.05 ? "bad" : "good", c.bits === b]])) + kRow("It shows how many", "answers changed") + kRow("In a sum", "the best wins just", "warm")],
    same: (c, M) => ["An answer costs", kBars(BITS.map((b) => {
      const X = like(c, { bits: b });
      return [b + " bits", X.each, kaiUsd(X.each), "", c.bits === b];
    })) + kRow("Room for chats", BITS.map((b) => like(c, { bits: b }).seats).join(" · ")) + kRow("Held up by", M.S.memBound ? "its memory" : "its arithmetic", M.S.memBound ? "bad" : "") + kRow("Fewer bits", like(c, { bits: 8 }).each < like(c, { bits: 16 }).each * 0.95 ? "pay here" : "change nothing here", like(c, { bits: 8 }).each < like(c, { bits: 16 }).each * 0.95 ? "good" : "bad")],
    pick: (c, M) => ["Which one?", BITS.map((b) => {
      const X = like(c, { bits: b });
      return kRow(b + " bits", `${X.gpus} GPU${X.gpus > 1 ? "s" : ""}, ${pct(X.sums)} of sums`, b === c.bits ? "good" : "");
    }).join("") + kRow("Begin with", "8 bits", "good") + kRow("4 bits only if", "your test says so", "warm") + kRow("Or for sums", "a copy with 16")],
    sum: (c, M) => {
      const a = like(c, { bits: 16 });
      return ["The whole design", kRow("The model", kaiGb(M.size), "good") + kRow("It was", kaiGb(a.size), "bad") + kRow("GPUs", `${M.gpus} instead of ${a.gpus}`, "good") + kRow("In a month", kaiUsd(M.month), "good") + kRow("Before", kaiUsd(a.month), "bad") + kRow("Other answers in a chat", pct(M.chat), "good") + kRow("And in sums", pct(M.sums), "good")];
    }
  };
  SD_LIVE.quantization = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    slow: 1,
    thin,
    legend: [["up", "to the GPU"]],
    warm: (c) => Math.min(26e3, 3e3 + solve(c).gen * 1100),
    cards: (c, M) => [{ k: "size", t: "The model", v: M.size, fmt: kaiGb, tone: "" }, { k: "gpus", t: "GPUs", v: M.gpus, fmt: kN, tone: "" }, { k: "month", t: "In a month", v: M.month, fmt: kaiUsd, tone: "" }, { k: "sums", t: "Sums that change", v: M.sums, fmt: pct, tone: M.sums > 0.05 ? "bad" : "good" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Questions", (v) => v + "/s"], ["bits", "Bits for a number", kN], ["what", "Model and GPU", (v) => ({ big: "70 billion, 80 GB", mid: "8 billion, 80 GB", small: "8 billion, 24 GB" })[v]]], [["The model", (M) => M.size, kaiGb, true], ["GPUs", (M) => M.gpus, kN, true], ["In a month", (M) => M.month, kaiUsd, true], ["Sums that change", (M) => M.sums, pct, true]]),
    operate: {
      start: { rps: 2 },
      rps: [1, 40],
      rate: "Questions",
      panels: [["mem", "The memory"], ["test", "The test"], ["same", "The price"], ["round", "The digits"]],
      segs: [{ k: "bits", t: "Bits for a number", o: [[16, "16"], [8, "8"], [4, "4"]] }, { k: "what", t: "Model and GPU", o: [["big", "70 billion, 80 GB"], ["mid", "8 billion, 80 GB"], ["small", "8 billion, 24 GB"]] }],
      why(c, M) {
        const s = `**${kaiGb(M.size)}** of model on ${M.gpus} GPU${M.gpus > 1 ? "s" : ""}, ${kaiUsd(M.month)} a month.`;
        if (c.bits === 16) return `Every number has all its digits. ${s}`;
        return `${s} The rounding changes ${pct(M.chat)} of the answers in a chat, and **${pct(M.sums)}** of the sums${M.sums > 0.05 ? ", where the right digit wins only just" : ""}.`;
      },
      goals: [
        { text: "Run the **70 billion** model for under **$6,000** a month.", test: (c, M) => c.what === "big" && M.month < 6e3, win: "One GPU instead of four. Now look at the sums." },
        { text: "Now with **under 2%** of the sums changed, and under $11,000.", test: (c, M) => c.what === "big" && M.sums < 0.02 && M.month < 11e3, win: "Half the digits cost you next to nothing." },
        { text: "Take the small GPUs, 10 a second, for **under $3,000** a month.", test: (c, M) => c.what === "small" && c.rps >= 9.8 && M.month < 3e3, win: "Where memory is short, fewer bits are more answers." }
      ]
    }
  };
}
