import {
  kaiEach,
  kaiGb,
  kaiLoad,
  kaiMap,
  kaiMb,
  kaiPer,
  kaiTalk,
  kaiUsd
} from "./c.I466CS3G.js";
import "./c.357AGG2H.js";
import {
  AI_GPUS,
  AI_MEM_USE,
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
  kRow
} from "./c.ZRJI6443.js";
import {
  SD_CONCEPTS
} from "./c.FO75J3R7.js";
import "./c.MDPNK7B2.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.ai.heavy.12.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "gpu-memory": { "learn": { "idea": ["GPU memory holds two things. The **weights**: parameters × bytes per parameter (an 8B model in 16-bit numbers is 16 GB; a 70B model is 141 GB). And the **KV cache**: for every token of every running request, a key and a value vector per layer, so the model does not recompute them at each step.", "The weights are a fixed cost; whatever is left is shared by requests. The cache per token is 2 × layers × KV heads × head size × 2 bytes (131 KB for the 8B shape used here), and a request holds it for its prompt and everything it has written so far. Free memory ÷ cache per request = how many requests fit in one batch.", "That subtraction drives most serving decisions. A model whose weights do not fit must be split across GPUs or stored in fewer bits. A GPU with little memory left runs small batches and so gives few answers a second. Long prompts take memory from everyone else. Before asking how fast, ask what fits."], "flow_title": "The memory sum", "flow": [{ "t": "Usable memory", "d": "about 90% of the GPU's memory" }, { "t": "− weights", "d": "parameters × bytes per parameter" }, { "t": "÷ cache per request", "d": "tokens held × 2 × layers × KV heads × head size × 2 bytes" }, { "t": "= requests per batch", "d": "capped by the scheduler, here at 256" }], "key": [{ "term": "Parameters", "means": "The numbers a model learned. An 8B model has about 8 billion." }, { "term": "Weights in memory", "means": "Parameters × bytes each: 2 bytes in 16-bit form, 1 in 8-bit, half a byte in 4-bit." }, { "term": "KV cache", "means": "Stored keys and values for every token a running request has seen, in every layer." }, { "term": "KV heads", "means": "How many key and value vectors each layer keeps per token. Many recent models share them across query heads (grouped-query attention) to shrink the cache." }, { "term": "Batch size", "means": "How many requests a server runs together; limited by free memory and by the scheduler." }, { "term": "Context length", "means": "Prompt plus output tokens of one request; the cache grows with it." }], "numbers": ["H100: **80 GB** at 3.35 TB/s. L4: **24 GB** at 300 GB/s.", "8B model: **16 GB** of weights in 16-bit; 70B model: **141 GB**.", "KV cache for the 8B shape: **131 KB per token**, about **147 MB** for a request of 1,000 tokens in and 250 out; for the 70B shape **328 KB per token**.", "An 8,000-token prompt needs about **1.1 GB** of cache: as much as seven chat requests."], "how_intro": "The chapters on the left, explained. Press Watch it to replay one.", "how": [{ "title": "Weights first", "text": ["Parameters × bytes. If that is more than the GPU's memory, the model does not run there at all.", "The fix is more GPUs per copy, or fewer bytes per parameter."], "sim": "live" }, { "title": "The cache sets the batch", "text": ["Every running request keeps a key and value per token per layer. Free memory ÷ cache per request is the batch limit.", "A small GPU that holds the weights may still have room for only a few dozen requests."], "sim": "live" }, { "title": "Long contexts cost memory", "text": ["Cache grows with tokens, so one long prompt takes the room of several short ones and the batch shrinks.", "Separate long-context traffic, or give its copies more GPUs."], "sim": "live" }], "choose": [{ "q": "L4 GPUs cost about an eighth of an H100 per hour. Should you serve the 8B chat model on L4s to save money?", "option": [{ "name": "Yes, cheaper GPUs mean cheaper answers", "grade": "Weak", "text": "Each L4 has room for only 37 requests and a tenth of the bandwidth, so it finishes about 1.7 answers a second against 25: per answer it costs about 1.7 times as much here." }, { "name": "Work out answers a second per dollar for each GPU at your prompt sizes, then choose", "grade": "Strong", "text": "Per answer, the H100 wins for this workload. L4s can win for small models, short prompts or low traffic where a whole H100 would sit idle.", "sim": "live" }] }, { "q": "One customer's 8,000-token prompts are slowing down everyone's chats on shared servers. What helps most?", "option": [{ "name": "Give long prompts their own pool of copies with more GPUs each", "grade": "Strong", "text": "Chats keep their big batches; long requests get the memory they need.", "sim": "live" }, { "name": "Reject prompts over 2,000 tokens", "grade": "Weak", "text": "It protects the servers by refusing work customers need." }, { "name": "Add more of the same servers", "grade": "Good", "text": "It restores capacity, but every server still mixes long and short requests and runs smaller batches." }] }], "tradeoffs": [{ "choice": "GPU type", "pick": "the one with the most answers per dollar at your prompt sizes", "over": "the cheapest per hour", "why": "Memory and bandwidth set answers a second; a cheap GPU with small batches can cost more per answer." }, { "choice": "Long prompts", "pick": "a separate pool", "over": "mixing them in", "why": "Long contexts shrink every batch they join. The cost is running and sizing two pools." }], "related": ["inference-router"], "interview": { "intro": "When an interviewer asks which GPUs or how many, start with the memory sum. It shows you know why a model fits or does not, and where batch limits come from.", "when": ["Choosing a GPU type or a model size.", "Explaining why long contexts are expensive.", "Explaining why a model needs more than one GPU."], "say": [{ "weak": "The model runs on a GPU.", "strong": "An 8B model in 16-bit is 16 GB, so one 80 GB H100 holds it with about 56 GB left for KV cache, about 147 MB per chat request: room for well over 256 requests." }, { "weak": "Long prompts are slower.", "strong": "An 8,000-token prompt needs about 1.1 GB of KV cache, the room of seven chats, so the batch and the answers a second shrink. Long-context traffic gets its own pool." }], "traps": ["Forgetting the KV cache and sizing GPUs for the weights alone.", "Picking the cheapest GPU per hour instead of per answer.", "Saying a 70B model 'runs on an H100' without saying in how many bits or on how many GPUs."] }, "check": [{ "q": "How much memory do the weights of a 13-billion-parameter model take in 16-bit form?", "options": ["About 13 GB", "About 26 GB", "About 52 GB"], "answer": 1, "why": "13 billion × 2 bytes." }, { "q": "What does the KV cache store?", "options": ["The model's weights", "Keys and values for every token a running request has seen, in every layer", "Finished answers"], "answer": 1, "why": "It saves recomputing them at every decode step, and grows with each request's tokens." }, { "q": "A GPU has 10 GB free after the weights and each request needs 0.5 GB of cache. How many requests can run at once?", "options": ["5", "20", "200"], "answer": 1, "why": "10 ÷ 0.5 = 20." }, { "q": "Why might a cheap GPU give more expensive answers?", "options": ["Its little free memory and bandwidth mean small batches and slow steps, so few answers per dollar", "Cheap GPUs charge per token", "It cannot stream"], "answer": 0, "why": "Cost per answer = price per hour ÷ answers per hour." }] }, "sim": [{ "id": "live", "title": "What fits, live", "live": "gpu-memory", "intro": "Before you ask how fast a GPU is, ask what fits into it. Its memory has to hold the whole model, and next to it a notebook for every chat that is going on. If you know these two numbers, you know nearly everything about your server.", "outro": "Memory, minus the model, divided by one chat. Now two a second come, and the small GPU is full. Do the sum.", "step": [{ "from": "router", "to": "h100", "msg": "The model", "kind": "how it works", "t": "Three quarters are gone at once", "say": "This GPU has **24 GB** of memory. The model has eight billion numbers of two bytes each, that is 16 GB, and it has to lie there all the time. Not a single person has asked anything yet, and most of the memory is full.", "idea": "The furniture is in. Now see how many guests fit.", "panel": "model" }, { "from": "router", "to": "h100", "msg": "A notebook", "kind": "how it works", "t": "Everyone brings a notebook", "say": "So that it need not read everything anew for each token, the GPU keeps **a notebook for each chat**. Every token, read or written, takes 128 KB in it. A usual chat needs about 147 MB, as much as a small film.", "idea": "A chat does not only need time. It needs a place.", "panel": "chat" }, { "from": "router", "to": "h100", "msg": "Full", "kind": "problem", "t": "Thirty-seven notebooks", "say": "Three people come each second. The GPU has room for **37 notebooks**, and one chat takes over twenty seconds, because this GPU reads slowly. Then no one else gets in. It could do more sums, but there is no place to write them down.", "idea": "It is not too slow. It is too small.", "set": { "rps": 3 }, "panel": "full" }, { "from": "router", "to": "h100", "msg": "A paper", "kind": "problem", "t": "One takes the place of seven", "say": "Now somebody sends **eight thousand tokens** with it. Its notebook is seven times as thick. Only five of those fit at once, and the server does one every few seconds. And everyone else has to make room for them.", "idea": "Long questions take the seats of others.", "set": { "rps": 0.5, "read": 8e3 }, "panel": "papers" }, { "from": "router", "to": "h100", "msg": "A larger one", "kind": "solution", "t": "Three times the memory, ten times the room", "say": "You take a GPU with **80 GB**. The model still needs 16, so what is left is not three times as much, but ten times. Now up to 256 can talk, and as this GPU also reads faster, an answer costs less than on the small one.", "idea": "What counts is what is left over.", "set": { "gpu": "h100", "read": 1e3, "rps": 15 }, "panel": "gpu" }, { "from": "router", "to": "h100", "msg": "A cleverer model", "kind": "problem", "t": "It does not go through the door", "say": "You want the model with **seventy billion** numbers. That is 141 GB, and even the large GPU has only 80. It cannot be loaded. Not slowly, not a little: not at all. Everyone who asks gets an error.", "idea": "What does not fit does not run.", "set": { "model": "70b", "rps": 2 }, "panel": "split" }, { "from": "router", "to": "h100", "msg": "Two of them", "kind": "solution", "t": "It fits, and there is room for seven", "say": "**Two GPUs** hold half of the model each. It fits, and everybody is happy, for a minute. Only 2.8 GB are left, and that is enough for seven notebooks. The two most expensive parts you own answer one person a second.", "idea": "Fitting in is not the same as having room.", "set": { "tp": 2 }, "panel": "split" }, { "from": "router", "to": "h100", "msg": "Four of them", "kind": "solution", "t": "Twice the GPUs, eleven times the answers", "say": "With **four GPUs** the model takes less than half of the memory. All the rest is for notebooks, and now 256 can talk. You pay twice as much and get eleven times as many answers. So each one costs a fifth.", "idea": "The second half of the memory is the one that earns.", "set": { "tp": 4 }, "panel": "split" }, { "from": "router", "to": "h100", "msg": "What else?", "kind": "trade-off", "t": "Three ways to make room", "say": "If memory is short, you can do three things. **Take more of it**. Make the notebooks thinner, with shorter chats. Or make the model smaller, with fewer digits for each number. The first costs money, the second memory, the third a little cleverness.", "idea": "Find out first what fills it.", "panel": "chat" }, { "from": "router", "to": "h100", "msg": "All together", "kind": "complete design", "t": "The complete design", "say": "Take the memory, keep a tenth back, take off the model, and divide by **one notebook**. That is how many can talk at once, and from that comes all the rest: the speed, the bill, and which GPU you should buy.", "idea": "One subtraction and one division, before anything else.", "panel": "sum" }] }], "play": { "intro": "The same 8B model runs on two pools: H100 servers and much cheaper L4 servers. The router splits chat traffic evenly. Capacity on each comes from its memory and bandwidth. Which pool gives you more answers per dollar?", "rps": 100, "flow": [{ "name": "Chat on H100", "share": 0.5, "path": ["router", "h100"] }, { "name": "Chat on L4", "share": 0.5, "path": ["router", "l4"] }], "node": [{ "id": "router", "n": 1 }, { "id": "h100", "n": 3, "serve": { "gpu": "h100", "model": "8b", "prompt": 1e3, "output": 250 } }, { "id": "l4", "n": 20, "max": 80, "serve": { "gpu": "l4", "model": "8b", "prompt": 1e3, "output": 250 } }], "goal": [{ "text": "Push traffic until the **L4 server** pool goes past 100%.", "overload": "l4", "hold": 2, "win": "Each L4 finishes only about 1.7 answers a second: little free memory means small batches, and low bandwidth means slow steps." }, { "text": "Serve **100** requests a second with under **1%** errors.", "rps": 100, "err": 1, "win": "About 3 H100s ($15,000 a month) carry their half with room to spare; the L4 half needs about 31 servers (about $18,000). Cheaper chips, more expensive answers." }, { "text": "At **100** a second, **kill a server** and keep errors under **1%**.", "rps": 100, "killed": true, "err": 1 }] } } });

// src/js/14-gpu-memory.js
{
  let run = function(c, n, seed, keep = true) {
    const M = solve(c), z = keep ? zoom(c) : 1;
    return kaiTalk({ n, rate: c.rps / z, seed, keep, path: ["u", "rt", "gpu"], seats: M.none ? 0.5 : Math.max(1, Math.round(M.seats / z)), read: M.none ? 1 : M.S.prefill, write: M.none ? 1 : M.gen - M.S.prefill, say: 14, no: M.none ? () => true : void 0 });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", "People", ...kAt(0, 0), { tag: "" })], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c);
    N.push(kPart("rt", "gateway", "Router", ...kAt(3.7, 0), { tag: "" }), kPart("gpu", "gpu", c.tp > 1 ? c.tp + " " + card(c) + "s" : "One " + card(c), ...kAt(7.4, 0), Object.assign({ n: Math.min(8, c.tp), pips: M.none || !lit(c) ? void 0 : Math.min(DOTS, M.seats) }, M.none ? { tag: "Does not fit", state: "over" } : kLoad(M.use))));
    E.push(["u", "rt"], ["rt", "gpu"]);
    return { nodes: N, edges: E };
  };
  const O = 250, DOTS = 8;
  const base = { rps: 0.5, gpu: "l4", model: "8b", tp: 1, read: 1e3 };
  const of = (c) => ({ gpu: c.gpu, model: c.model, tp: c.tp, prompt: c.read, output: O });
  const solve = kKeep((c) => {
    const S = aiServe(of(c)), all = c.tp * AI_GPUS[c.gpu].mem, o = { S, all, model: S.weights, left: S.kvFree, one: S.kvSeq, seats: S.batch, mem: S.memBatch, can: S.rps, bad: 0, usd: S.usdHour, each: S.batch ? kaiEach(S) : Infinity, none: !S.batch };
    if (!S.batch) return Object.assign(o, { use: Infinity, busy: Infinity, B: 0, words: 0, gen: 0, stuck: true, come: c.rps, out: 0 });
    const L = kaiLoad(Object.assign(of(c), { rps: c.rps }));
    Object.assign(o, { use: L.use, busy: L.use, B: L.B, words: L.words, gen: L.gen });
    return L.stuck ? Object.assign(o, { stuck: true, come: c.rps, out: S.rps }) : o;
  });
  const zoom = (c) => Math.max(1, Math.min(solve(c).seats / DOTS, c.rps / 2.5)), lit = (c) => zoom(c) > 1 && zoom(c) === solve(c).seats / DOTS || solve(c).seats <= DOTS, thin = (c) => Math.max(1, Math.round(zoom(c)));
  const card = (c) => c.gpu === "l4" ? "small GPU" : "large GPU";
  const map = (c, M) => {
    const over = 1 - AI_MEM_USE, w = Math.min(M.model / M.all, 1), k = M.none ? 0 : Math.min(M.B, M.seats) * M.one / M.all;
    return kaiMap([["w", w, "the model"], ["k", k, "chats"], ["r", Math.min(over, 1 - w - k), "kept back"], ["f", Math.max(0, 1 - w - k - over), ""]]);
  };
  const like = (c, o) => solve(Object.assign({}, c, o));
  const PANELS = {
    model: (c, M) => ["The memory of the GPU", map(c, M) + kRow("It has", kaiGb(M.all)) + kRow("The model", kaiGb(M.model), "warm") + kRow("8 billion numbers", "2 bytes each") + kRow("Left for chats", kaiGb(M.left), "good")],
    chat: (c, M) => ["The notebook of a chat", map(c, M) + kRow("For each token", Math.round(M.S.kvTok / 1024) + " KB") + kRow("Holds on average", kN(c.read + O / 2) + " tokens") + kRow("One chat", kaiMb(M.one), M.one > 5e8 ? "bad" : "") + kRow("Left for chats", kaiGb(M.left)) + kRow("Room for", kN(M.seats) + " chats", M.seats < 20 ? "bad" : "good")],
    full: (c, M) => ["No room left", map(c, M) + kRow("Room for", kN(M.seats) + " chats", M.stuck ? "bad" : "good") + kRow("One takes", Math.round(M.gen) + " s") + kRow("So it can do", M.can.toFixed(1) + " a second", M.stuck ? "bad" : "good") + kRow("There come", c.rps.toFixed(1) + " a second")],
    papers: (c, M) => {
      const a = like(c, { read: 1e3 }), b = like(c, { read: 8e3 });
      return ["A chat and a paper", kBars([["A chat", a.one, kaiMb(a.one), "", c.read === 1e3], ["A paper", b.one, kaiMb(b.one), "bad", c.read === 8e3]]) + kRow("Room for chats", kN(a.seats), "good") + kRow("Room for papers", kN(b.seats), "bad") + kRow("It can do", (M.can < 1 ? M.can.toFixed(2) : M.can.toFixed(1)) + " a second", M.stuck ? "bad" : "good")];
    },
    gpu: (c, M) => {
      const a = like(c, { gpu: "l4", tp: 1 }), b = like(c, { gpu: "h100", tp: 1 });
      return ["A small one, a large one", kBars([["24 GB", a.seats, kN(a.seats) + " chats", "", c.gpu === "l4"], ["80 GB", b.seats, kN(b.seats) + " chats", "good", c.gpu === "h100"]]) + kRow("Reads", "300 or 3,350 GB/s") + kRow("An hour", `${kaiUsd(a.usd)} or ${kaiUsd(b.usd)}`) + kRow("An answer", `${kaiUsd(a.each)} or ${kaiUsd(b.each)}`, "good")];
    },
    split: (c, M) => [c.tp > 1 ? c.tp + " GPUs hold it together" : "Too large", map(c, M) + kRow("The model", kaiGb(M.model), M.none ? "bad" : "warm") + kRow("They have", kaiGb(M.all * AI_MEM_USE) + " to use", M.none ? "bad" : "") + kRow("Left for chats", M.none ? "nothing" : kaiGb(M.left), M.seats < 20 ? "bad" : "good") + kRow("Room for", M.none ? "nobody" : kN(M.seats) + " chats", M.seats < 20 ? "bad" : "good") + kRow("An answer costs", kaiUsd(M.each), M.each > 1e-3 ? "bad" : "good")],
    sum: (c, M) => ["The sum that comes first", kRow("The memory", kaiGb(M.all)) + kRow("Keep back a tenth", "– " + kaiGb(M.all * (1 - AI_MEM_USE))) + kRow("The model", "– " + kaiGb(M.model)) + kRow("Left", kaiGb(M.left), "good") + kRow("÷ one chat", kaiMb(M.one)) + kRow("Room for", kN(M.mem) + " chats", "good") + kRow("It uses", M.mem > 256 ? "256 at most" : "all of them")]
  };
  SD_LIVE["gpu-memory"] = {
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
    cards: (c, M) => [{ k: "rps", t: "Chats", v: c.rps, fmt: (v) => v < 10 ? v.toFixed(1) + "/s" : Math.round(v) + "/s", tone: "" }, { k: "left", t: "Left after the model", v: M.left, fmt: kaiGb, tone: M.left < 4e9 ? "bad" : M.left < 1e10 ? "warm" : "good" }, { k: "seats", t: "Room for", v: M.seats, fmt: (v) => kN(v) + " chats", tone: M.seats < 10 ? "bad" : M.seats < 40 ? "warm" : "good" }, { k: "can", t: "It can do", v: M.can, fmt: (v) => v < 1 && v > 0 ? v.toFixed(2) + "/s" : v.toFixed(1) + "/s", tone: M.stuck ? "bad" : "good" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Chats", kaiPer], ["read", "Tokens somebody sends", kN], ["gpu", "The GPU has", (v) => v === "l4" ? "24 GB" : "80 GB"], ["model", "The model", (v) => v === "8b" ? "8 billion" : "70 billion"], ["tp", "GPUs for one model", kN]], [["Left after the model", (M) => M.left, kaiGb, false], ["Room for chats", (M) => M.seats, kN, false], ["It can do", (M) => M.can, (v) => v.toFixed(1) + "/s", false], ["An answer costs", (M) => M.each, (v) => isFinite(v) ? kaiUsd(v) : "nothing works", true]]),
    operate: {
      start: { rps: 2 },
      rps: [1, 24],
      rate: "Chats",
      panels: [["full", "The memory"], ["papers", "Papers"], ["gpu", "The GPU"], ["sum", "The sum"]],
      segs: [{ k: "gpu", t: "The GPU has", o: [["l4", "24 GB"], ["h100", "80 GB"]] }, { k: "model", t: "The model", o: [["8b", "8 billion"], ["70b", "70 billion"]] }, { k: "tp", t: "GPUs for one model", o: [[1, "1"], [2, "2"], [4, "4"], [8, "8"]] }, { k: "read", t: "Tokens somebody sends", o: [[1e3, "1,000"], [4e3, "4,000"], [8e3, "8,000"]] }],
      why(c, M) {
        if (M.none) return `The model needs **${kaiGb(M.model)}**, and ${c.tp > 1 ? "these GPUs have" : "this GPU has"} ${kaiGb(M.all * AI_MEM_USE)} to use. ${M.model > M.all * AI_MEM_USE ? "It cannot even be loaded." : "Nothing is left for a single chat."}`;
        return `After the model, **${kaiGb(M.left)}** are left. One chat needs ${kaiMb(M.one)}, so ${kN(M.seats)}${M.mem > 256 ? " (the most a server takes)" : ""} can talk at once. That makes **${M.can.toFixed(M.can < 1 ? 2 : 1)} a second**, and ${kaiPer(c.rps)} come.`;
      },
      goals: [
        { text: "Get **2 chats** a second through.", test: (c, M) => !M.stuck && c.rps >= 1.96 && c.model === "8b", win: "More memory is more seats, and more seats are more answers." },
        { text: "Load the **70 billion** model, for 2 a second.", test: (c, M) => !M.stuck && c.rps >= 1.96 && c.model === "70b", win: "That it fits is not enough. The chats have to fit as well." },
        { text: "Now let them send **8,000 tokens** each, still 2 a second with the large model.", test: (c, M) => !M.stuck && c.rps >= 1.96 && c.model === "70b" && c.read === 8e3, win: "Long papers need memory and sums. The sum told you so." }
      ]
    }
  };
}
