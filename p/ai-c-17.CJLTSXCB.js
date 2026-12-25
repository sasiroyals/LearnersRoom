import {
  kaiGb,
  kaiLoad,
  kaiMap,
  kaiMb,
  kaiMonth,
  kaiPer,
  kaiSec,
  kaiTalk,
  kaiUsd
} from "./c.6LWOTPDQ.js";
import "./c.ASKIWGRQ.js";
import {
  AI_GPUS,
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
  kPopular,
  kRow
} from "./c.ZRJI6443.js";
import {
  SD_CONCEPTS
} from "./c.FO75J3R7.js";
import "./c.MDPNK7B2.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.ai.heavy.17.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "lora-adapters": { "learn": { "idea": ["A fully fine-tuned model is a full copy of the weights: 16 GB for an 8B model. Serving many quiet customers that way means many mostly idle GPUs, because a model must sit in memory whether or not anyone is asking.", "**LoRA** trains two thin matrices (rank r) beside each attention matrix instead of changing the weights. A rank-16 adapter for an 8B model is about **27 MB**, 0.17% of the model. A server keeps the **base weights once** and many adapters, and one batch can mix requests for different customers.", "Sharing a fleet needs **fair scheduling** per customer (so one bulk job does not slow everyone), adapter versioning in a store, and a cap on adapters held in GPU memory, because they take room from the KV cache."], "flow_title": "One customer's request", "flow": [{ "t": "Gateway", "d": "API key → adapter id" }, { "t": "Batch", "d": "mixed customers, shared base" }, { "t": "Adapter", "d": "27 MB, loaded on demand" }, { "t": "Fair share", "d": "tokens per customer" }], "key": [{ "term": "Fine-tuning", "means": "Training a model further on your own examples." }, { "term": "LoRA", "means": "Low-rank adaptation: a fine-tune stored as small extra matrices." }, { "term": "Adapter", "means": "One customer's LoRA matrices, loaded beside the base model." }, { "term": "Rank", "means": "How thin the adapter's matrices are; higher rank, bigger adapter." }, { "term": "Multi-adapter serving", "means": "One server running many adapters in the same batch." }], "numbers": ["Rank-16 adapter for an 8B model: about **13.6 million** numbers, **27 MB**.", "100 customers × 0.5 a second: **100** dedicated GPUs (about **$502,000** a month) or **4** shared (about **$20,000**).", "1,000 rank-64 adapters: about **109 GB**: more than a GPU should hold."], "how_intro": "The chapters on the left, explained. Press Watch it to replay one.", "how": [{ "title": "Dedicated", "text": ["A full copy per customer.", "Mostly idle GPUs."], "sim": "live" }, { "title": "Shared", "text": ["Base weights once, small adapters.", "Mixed batches."], "sim": "live" }, { "title": "Fairness", "text": ["Fair share of tokens per customer.", "Bulk jobs fill the gaps."], "sim": "live" }], "choose": [{ "q": "300 customers each want a tuned model, each with light traffic. How do you serve them?", "option": [{ "name": "A shared base model with one LoRA adapter per customer", "grade": "Strong", "text": "GPUs sized by total traffic, not by customer count.", "sim": "live" }, { "name": "One fully fine-tuned model per customer", "grade": "Weak", "text": "300 GPUs, each a few percent busy.", "sim": "live" }] }, { "q": "One customer floods the shared fleet. What protects the others?", "option": [{ "name": "Fair scheduling by tokens per customer", "grade": "Strong", "text": "The flood uses only spare capacity.", "sim": "live" }, { "name": "First come, first served", "grade": "Weak", "text": "The flood sets everyone's latency." }] }], "tradeoffs": [{ "choice": "Fine-tune", "pick": "LoRA adapter", "over": "Full fine-tune", "why": "27 MB instead of 16 GB, and it can share a GPU." }, { "choice": "Adapters in memory", "pick": "Busy ones, loaded on demand", "over": "All of them", "why": "Adapters take room from the KV cache, which sets the batch." }, { "choice": "Scheduling", "pick": "Fair share per customer", "over": "First come, first served", "why": "One customer must not slow all the others." }], "related": ["finetuned-models"], "interview": { "intro": "Explain why per-customer full models waste GPUs and how adapters share one fleet fairly.", "when": ["A platform where customers bring their own fine-tunes.", "Asked to serve many models cheaply.", "Multi-tenant AI products."], "say": [{ "weak": "Each customer gets their own model server.", "strong": "100 quiet customers on dedicated GPUs are 100 GPUs at 2% busy; with 27 MB LoRA adapters on a shared base, 4 GPUs carry them." }, { "weak": "We put all customers on one fleet.", "strong": "With fair scheduling by tokens per customer and adapters loaded on demand, so one customer cannot slow everyone and adapters do not eat the KV cache." }], "traps": ["A GPU per customer for light traffic.", "Forgetting adapters take memory from the KV cache.", "No per-customer fairness on a shared fleet."] }, "check": [{ "q": "Why is one GPU per fine-tuned customer wasteful?", "options": ["GPUs are slow", "Each GPU must hold a full 16 GB copy even when the customer is quiet", "Fine-tuned models are bigger"], "answer": 1, "why": "Memory is held whether or not anyone asks." }, { "q": "About how big is a rank-16 LoRA adapter for an 8B model?", "options": ["16 GB", "About 27 MB", "About 1 KB"], "answer": 1, "why": "Two thin matrices beside each attention matrix." }, { "q": "What stops one customer's bulk job from slowing the others?", "options": ["More adapters", "Fair scheduling per customer", "Bigger batches"], "answer": 1, "why": "Shared fleets need fairness." }, { "q": "Why cap how many adapters a GPU holds?", "options": ["Licences", "Adapters take memory from the KV cache, which sets the batch size", "They slow loading"], "answer": 1, "why": "Memory is shared between weights, adapters and cache." }] }, "sim": [{ "id": "live", "title": "A thin sheet for each, live", "live": "lora-adapters", "intro": "Your customers want a model that talks like them: the lawyer strictly, the toy shop with a joke. You can train a copy for each of them. But a copy is 16 GB, and it has to lie in a GPU all day, even if its owner asks something only now and then.", "outro": "One model for all, a thin sheet for each, only those in use, and a fair share. Now a hundred customers have a hundred GPUs. Do something about it.", "step": [{ "from": "tenants", "to": "gw", "msg": "Ann", "kind": "how it works", "t": "A model that talks like Ann", "say": "Ann wants a model that writes **like her company**. So you train a copy of yours with her letters. It is 16 GB, just like the first one, and it lies on a GPU of its own. Every two seconds somebody asks it something.", "idea": "One customer, one GPU. It feels very natural.", "panel": "own" }, { "from": "tenants", "to": "gw", "msg": "A hundred", "kind": "problem", "t": "A hundred GPUs that hardly do anything", "say": "It works so well that **a hundred customers** want one. That is a hundred GPUs, for half a million dollars a month. And each of them is two percent busy. All the rest of the time it stands there with a full memory and waits for its owner.", "idea": "You have built a hundred hotels with one guest each.", "set": { "cust": 100, "rps": 50 }, "panel": "own" }, { "from": "tenants", "to": "gw", "msg": "What is new?", "kind": "insight", "t": "Hardly anything", "say": "You look at what the training **has really changed**. It is very little. You can write it down in two thin tables beside each large one, and that is all. Together they have 27 MB, less than a five hundredth of the model. A thin sheet that is laid over it.", "idea": "A copy with some notes in it is not a new book.", "panel": "sheet" }, { "from": "tenants", "to": "gw", "msg": "One for all", "kind": "solution", "t": "The model once, a hundred sheets", "say": "Now the model lies on each GPU **only once**, and beside it all hundred sheets. When Ann asks, her sheet is laid over it. When Ben asks, his. Four GPUs do what a hundred did before, one of them as a spare.", "idea": "Share what is the same. Keep apart what is not.", "set": { "way": "share" }, "panel": "share" }, { "from": "tenants", "to": "gw", "msg": "Side by side", "kind": "how it works", "t": "Ann and Ben in the same step", "say": "They need not even take turns. **In one step** the GPU reads the model once, writes a token for each seat, and adds to each what is on its own sheet. That makes hardly any more work. And Ann never sees anything of Ben's.", "idea": "Sitting at one table, each with their own glasses.", "panel": "mix" }, { "from": "tenants", "to": "gw", "msg": "A thousand", "kind": "problem", "t": "Thick sheets, and no room", "say": "Now there are **a thousand customers**, and they want to teach it more, so the sheets get four times as thick. All of them together are 109 GB. The GPU has 80. It does not fit, and nobody gets an answer at all.", "idea": "Thin things can make a thick pile.", "set": { "cust": 1e3, "rank": 64 }, "panel": "full" }, { "from": "tenants", "to": "gw", "msg": "Those in use", "kind": "solution", "t": "The others lie in the store", "say": "But they do not all ask at once. So the GPU keeps only **two hundred sheets**, the ones that were used last. The others lie in a store. If one is needed, it is fetched in a tenth of a second. Most of the time it is there already.", "idea": "Have on the table what you are working with.", "set": { "keep": "used" }, "panel": "keep" }, { "from": "tenants", "to": "gw", "msg": "A loud one", "kind": "problem", "t": "Ann sends everything at once", "say": "Then Ann starts **a big job**, and sends as much as all your GPUs can do. All seats are taken by her. Ben asks a small question, and waits, and waits. He pays as much as she does, and has never heard of her.", "idea": "Who shares a house hears the neighbours.", "set": { "loud": 1 }, "panel": "fair" }, { "from": "tenants", "to": "gw", "msg": "A share for each", "kind": "solution", "t": "Ann may, but not everything", "say": "Each customer gets **a share**. As long as there is room, Ann may have more. But when others come, they go first, up to their share. Ben notices nothing. Ann's big job takes longer, and nobody promised her anything else.", "idea": "Good neighbours need a rule for noise.", "set": { "fair": 1 }, "panel": "fair" }, { "from": "tenants", "to": "gw", "msg": "How thick?", "kind": "trade-off", "t": "Thin, thick, or a copy after all", "say": "For a tone or a form, **a thin sheet** is enough. If it is to learn something really new, it has to be thicker, and takes more room. And if one customer has enough questions to fill a GPU all by themselves, then give them their own.", "idea": "Start thin. Get thicker when a test says so.", "set": { "loud": 0 }, "panel": "rank" }, { "from": "tenants", "to": "gw", "msg": "All together", "kind": "complete design", "t": "The complete design", "say": "One model, **a thousand thin sheets** in a store, the ones in use beside the model, and a share for each. Four GPUs instead of a thousand. Each customer has a model of their own, and it costs you twenty dollars.", "idea": "They all get their own, and you have only one.", "panel": "sum" }] }], "play": { "intro": "100 customers on shared 8B servers, each holding the base model and 100 rank-16 adapters (2.7 GB). Capacities come from this module's GPU model with that memory taken from the KV cache; the 10% cost of mixing adapters is in the lab, not here.", "rps": 50, "flow": [{ "name": "Customer requests", "share": 1, "path": ["tenants", "gw", "gpu"] }], "node": [{ "id": "gw", "n": 1 }, { "id": "gpu", "n": 4, "max": 60, "serve": { "gpu": "h100", "model": "8b", "prompt": 1e3, "output": 250, "extra": 2726297600 } }], "goal": [{ "text": "Push traffic until the **GPU servers** go past 100%.", "overload": "gpu", "hold": 2 }, { "text": "Serve all customers at **100** a second with under **1%** errors.", "rps": 100, "err": 1, "win": "About 6 shared GPUs, against 100 dedicated ones." }, { "text": "At **80** a second, **kill a server** and keep errors under **1%**.", "rps": 80, "killed": true, "err": 1 }] } } });

// src/js/14-lora-adapters.js
{
  let run = function(c, n, seed, keep = true) {
    const M = solve(c), z = keep ? thin(c) : 1, W = three(c), own = c.way === "own";
    return kaiTalk({
      n,
      rate: (c.loud ? c.rps * 1.6 : c.rps) / z,
      seed,
      keep,
      say: 4,
      seats: { gpu: M.none ? 0.5 : c.loud && !c.fair ? Math.max(4, Math.round(M.n * 20 / z)) : 1e6 },
      path: (s, r) => {
        const u = s.R();
        r.k = W.length < 2 ? "a" : c.loud ? u < 0.6 ? "a" : u < 0.75 ? "b" : "x" : W[Math.floor(u * 3)];
        return own ? [r.k, "g" + r.k] : [r.k, "rt", "gpu"];
      },
      cls: (s, r) => r.k === "a" ? "req" : r.k === "b" ? "cdc" : "ask",
      no: (s, r) => M.none || c.loud && c.fair && r.k === "a" && s.R() < 0.6,
      read: M.none ? 1 : M.S.prefill,
      write: M.none ? 1 : M.gen
    });
  }, scene = function(c, tight) {
    const W = three(c), at = W.length > 1 ? [-1.8, 0.4, 2.6] : [0], own = c.way === "own", name = { a: "Ann", b: "Ben", x: tight ? `${c.cust - 2} more` : `${kN(c.cust - 2)} others` }, N = W.map((k, i) => kPart(k, "client", name[k], ...kAt(0, at[i]), { tag: c.loud && k === "a" ? "very loud" : "", state: c.loud && k === "a" ? "warm" : "ok", small: 1 })), E = [];
    if (c.off) return { nodes: N.slice(0, 1), edges: E };
    const M = solve(c);
    if (own) {
      W.forEach((k, i) => {
        N.push(kPart("g" + k, "gpu", k === "x" ? `${kN(c.cust - 2)} GPUs` : tight ? "A GPU" : name[k] + "’s own", ...kAt(6, at[i]), Object.assign({ n: k === "x" ? 6 : 1, small: 1 }, kLoad(M.use))));
        E.push([k, "g" + k]);
      });
      return { nodes: N, edges: E };
    }
    N.push(kPart("rt", "gateway", "Router", ...kAt(3.3, 0.4), { tag: c.fair ? "fair shares" : "" }), kPart("gpu", "gpu", M.none ? "GPUs" : M.n + " GPUs", ...kAt(6.8, 0.4), Object.assign({ n: Math.min(4, M.n) }, M.none ? { tag: "Does not fit", state: "over" } : kLoad(M.use))));
    W.forEach((k) => E.push([k, "rt"]));
    E.push(["rt", "gpu"]);
    N.push(kPart("st", "blob", "The sheets", ...kAt(6.9, 3.1), { low: 1, small: 1, tag: kaiGb(M.sheets) }));
    E.push(["st", "gpu"]);
    return { nodes: N, edges: E };
  };
  const P = 1e3, O = 250, FULL = 0.8, STORE = 12e8, HOLD = 200, M8 = AI_MODELS["8b"];
  const base = { rps: 0.5, cust: 1, way: "own", rank: 16, keep: "all", loud: 0, fair: 0 };
  const sheet = (r) => {
    const h = M8.hidden, k = M8.kvHeads * M8.headDim;
    return M8.layers * r * (2 * (h + h) + 2 * (h + k)) * 2;
  };
  const solve = kKeep((c) => {
    const one = sheet(c.rank), held = c.keep === "all" ? c.cust : Math.min(HOLD, c.cust), extra = c.way === "own" ? 0 : one * held, S = aiServe({ prompt: P, output: O, extra }), copy = M8.params * 2;
    const o = { S, one, held, extra, copy, sheets: one * c.cust, bad: 0 };
    if (!S.batch) return Object.assign(o, { none: true, n: 4, use: Infinity, busy: Infinity, month: kaiMonth(S, 4), each: Infinity, wait: NaN, words: 0, gen: 0, B: 0, quiet: NaN, stuck: true, come: c.rps, out: 0, hit: 0 });
    const pop = kPopular(c.cust, 0.9);
    let hit = 0;
    for (let i = 0; i < held; i++) hit += pop.p(i);
    const n = c.way === "own" ? c.cust * Math.max(1, Math.ceil(c.rps / c.cust / S.rps / FULL)) : Math.ceil(c.rps / S.rps / FULL) + 1, load = one / STORE, L = kaiLoad({ rps: c.rps, n, prompt: P, output: O, extra });
    const total = c.loud ? c.rps + n * S.rps : c.rps, over = total / (n * S.rps), wait = L.first + (c.way === "own" || hit > 0.999 ? 0 : (1 - hit) * load), quiet = c.loud && !c.fair && c.way === "share" ? wait + 30 * (over - 1) : wait;
    return Object.assign(o, { n, use: c.loud ? Math.min(over, c.fair ? 0.99 : 9) : L.use, busy: c.loud ? Math.min(over, c.fair ? 0.99 : 9) : L.use, month: kaiMonth(S, n), each: kaiMonth(S, n) / (c.rps * 730 * 3600), per: kaiMonth(S, n) / c.cust, wait, load, hit, quiet, words: L.words, gen: L.gen, B: L.B, over }, c.loud && !c.fair && over >= 1 ? { stuck: true, come: total, out: n * S.rps } : {});
  });
  const thin = (c) => Math.max(1, Math.round(c.rps / 6));
  const three = (c) => c.cust > 1 ? ["a", "b", "x"] : ["a"];
  const like = (c, o) => solve(Object.assign({}, c, o));
  const PANELS = {
    own: (c, M) => ["A copy for each", kRow("Customers", kN(c.cust)) + kRow("Each has", kaiGb(M.copy) + " of model") + kRow("GPUs", kN(M.n), M.n > 10 ? "bad" : "") + kRow("Busy", kPct(M.use), M.use < 0.1 ? "bad" : "good") + kRow("In a month", kaiUsd(M.month), M.month > 1e5 ? "bad" : "") + kRow("For each customer", kaiUsd(M.per), "bad")],
    sheet: (c, M) => ["What has changed?", kBars([["The model", M.copy, kaiGb(M.copy), "bad"], ["The sheet", M.one, kaiMb(M.one), "good"]]) + kRow("Of the model that is", (M.one / M.copy * 100).toFixed(2) + "%", "good") + kRow("It is laid", "over the model") + kRow("And added", "to each result") + kRow("The model itself", "stays as it is", "good")],
    share: (c, M) => {
      const a = like(c, { way: "own" }), b = like(c, { way: "share" });
      return ["One for all", kaiMap([["w", M.S.weights / AI_GPUS.h100.mem, "the model"], ["s", M.extra / AI_GPUS.h100.mem, "all the sheets"], ["f", 1, ""]]) + kBars([["A copy each", a.month, kaiUsd(a.month), "bad", c.way === "own"], ["One for all", b.month, kaiUsd(b.month), "good", c.way === "share"]]) + kRow("GPUs", `${b.n} instead of ${a.n}`, "good") + kRow("For each customer", kaiUsd(M.per), "good")];
    },
    mix: (c, M) => ["One step, many customers", kRow("Seat 1, Ann", "model + her sheet") + kRow("Seat 2, Ben", "model + his sheet") + kRow("Seat 3, Cleo", "model + her sheet") + kRow("The model is read", "once for all", "good") + kRow("The sheets add", (M.one / M.copy * 100).toFixed(1) + "% more", "good") + kRow("In one step", kN(M.B) + " answers")],
    full: (c, M) => {
      const m = AI_GPUS.h100.mem;
      return ["The memory of a GPU", kaiMap([["w", M.S.weights / m, "the model"], [M.none ? "r" : "s", Math.min(M.extra / m, 1 - M.S.weights / m), "sheets"], ["f", 1, ""]]) + kRow("Customers", kN(c.cust)) + kRow("A sheet", kaiMb(M.one)) + kRow("All of them", kaiGb(M.sheets), M.sheets > 5e10 ? "bad" : "") + kRow("Kept in the GPU", kN(M.held), "good") + kRow("Room for chats", M.none ? "none" : kN(M.S.memBatch), M.none ? "bad" : "good")];
    },
    keep: (c, M) => ["Only those in use", kRow("In the GPU", kN(M.held) + " sheets", "good") + kRow("In the store", kN(c.cust) + " sheets") + kRow("It is there already", kPct(M.hit), "good") + kRow("Else it is fetched in", kaiSec(M.load)) + kRow("First token", kaiSec(M.wait), "good") + kRow("Room for chats", M.none ? "none" : kN(M.S.memBatch), "good")],
    fair: (c, M) => ["One is very loud", kBars([["Usual", c.rps, kN(c.rps) + "/s"], ["Ann alone", M.n * M.S.rps, kN(M.n * M.S.rps) + "/s", "bad"]]) + kRow("Each has a share", c.fair ? "yes" : "no", c.fair ? "good" : "bad") + kRow("Ann", c.fair ? "waits for her turn" : "fills all seats", c.fair ? "warm" : "bad") + kRow("Ben waits", M.stuck ? kaiSec(M.quiet) + " and more" : kaiSec(M.quiet), M.stuck ? "bad" : "good")],
    rank: (c, M) => ["How thick a sheet?", kBars([8, 16, 64].map((r) => ["Rank " + r, sheet(r), kaiMb(sheet(r)), r === 64 ? "bad" : "", c.rank === r])) + kRow("A tone, a form", "rank 8 is enough") + kRow("A new skill", "needs more") + kRow("Its own model pays", `above ${kN(M.S.rps ? M.S.rps * FULL : 0)}/s`, "warm") + kRow("One customer has", kaiPer(c.rps / c.cust))],
    sum: (c, M) => {
      const a = like(c, { way: "own", loud: 0 });
      return ["The whole design", kRow("Customers", kN(c.cust)) + kRow("GPUs", `${M.n} instead of ${kN(a.n)}`, "good") + kRow("For each", kaiUsd(M.per) + " a month", "good") + kRow("It was", kaiUsd(a.per), "bad") + kRow("First token", kaiSec(M.wait), "good") + kRow("Sheets", "in a store, by version", "good")];
    }
  };
  SD_LIVE["lora-adapters"] = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    slow: 1,
    thin,
    legend: [["cdc", "Ben"], ["ask", "others"], ["fail", "later, please"]],
    warm: () => 9e3,
    cards: (c, M) => [{ k: "cust", t: "Customers", v: c.cust, fmt: kN, tone: "" }, { k: "n", t: "GPUs", v: M.n, fmt: kN, tone: M.n > 20 ? "bad" : "good" }, { k: "busy", t: "They are", v: M.use, fmt: (v) => isFinite(v) ? kPct(Math.min(v, 9.99)) + " busy" : "too small", tone: M.use < 0.1 || M.use >= 1 ? "bad" : "good" }, { k: "quiet", t: "Ben’s first token", v: M.quiet, fmt: (v) => isFinite(v) ? kaiSec(v) : "never", tone: !isFinite(M.quiet) || M.quiet > 1 ? "bad" : "good" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["cust", "Customers", kN], ["rps", "Questions, all together", kaiPer], ["way", "Each customer has", (v) => v === "own" ? "a copy of the model" : "a thin sheet"], ["rank", "Rank of a sheet", kN], ["keep", "In the GPU are", (v) => v === "all" ? "all sheets" : "the sheets in use"], ["loud", "Ann", (v) => v ? "is very loud" : "is like the others"], ["fair", "Each customer", (v) => v ? "has a share" : "takes what they get"]], [["GPUs", (M) => M.n, kN, true], ["In a month", (M) => M.month, kaiUsd, true], ["Ben’s first token", (M) => M.quiet, (v) => isFinite(v) ? kaiSec(v) : "never", true]]),
    operate: {
      start: { rps: 50, cust: 100 },
      rps: [10, 200],
      rate: "Questions",
      panels: [["own", "The price"], ["full", "The memory"], ["fair", "The share"], ["rank", "The sheet"]],
      segs: [{ k: "cust", t: "Customers", o: [[10, "10"], [100, "100"], [1e3, "1,000"]] }, { k: "way", t: "Each customer has", o: [["own", "A copy"], ["share", "A thin sheet"]] }, { k: "rank", t: "Rank of a sheet", when: (S) => S.way === "share", o: [[8, "8"], [16, "16"], [64, "64"]] }, { k: "keep", t: "In the GPU are", when: (S) => S.way === "share", o: [["all", "All sheets"], ["used", "Those in use"]] }, { k: "loud", t: "Ann", o: [[0, "Like the others"], [1, "Very loud"]] }, { k: "fair", t: "Each customer", when: (S) => S.way === "share", o: [[0, "Takes what they get"], [1, "Has a share"]] }],
      why(c, M) {
        if (M.none) return `${kN(M.held)} sheets of ${kaiMb(M.one)} are **${kaiGb(M.extra)}**. Together with the model that is more than the GPU has.`;
        if (c.way === "own") return `Each of the ${kN(c.cust)} customers has ${kaiGb(M.copy)} of model on a GPU of their own, and uses it for ${kaiPer(c.rps / c.cust)}. So **${kN(M.n)} GPUs** are ${kPct(M.use)} busy, for ${kaiUsd(M.month)} a month.`;
        if (M.stuck) return `Ann sends as much as all the servers can do, and nobody stops her. **Ben waits**, though he has done nothing.`;
        return `The model is there once on each GPU, with ${kN(M.held)} sheets of ${kaiMb(M.one)} over it. **${M.n} GPUs** do the work of ${kN(like(c, { way: "own", loud: 0 }).n)}, for ${kaiUsd(M.per)} a customer.${c.fair && c.loud ? " Ann is loud, but she only gets her share." : ""}`;
      },
      goals: [
        { text: "Serve **100 customers** for under **$25,000** a month.", test: (c, M) => c.cust === 100 && c.rps >= 49 && !M.stuck && M.month < 25e3, win: "They all share what is the same, and keep what is theirs." },
        { text: "Now **1,000 customers** with sheets of rank 64.", test: (c, M) => c.cust === 1e3 && c.rank === 64 && c.rps >= 49 && !M.stuck, win: "Most of them are not asking right now." },
        { text: "Ann gets **very loud**. Do not let Ben wait.", test: (c, M) => c.loud && c.cust >= 100 && c.way === "share" && !M.stuck && M.quiet < 0.5, win: "Sharing works when nobody can take it all." }
      ]
    }
  };
}
