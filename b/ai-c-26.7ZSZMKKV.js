import {
  kaiEach,
  kaiLoad,
  kaiMonth,
  kaiPer,
  kaiTalk,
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
  kRow
} from "./c.ZRJI6443.js";
import {
  SD_CONCEPTS
} from "./c.FO75J3R7.js";
import "./c.MDPNK7B2.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.ai.heavy.26.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "tokens-cost": { "learn": { "idea": ["A **token** is the piece of text a model reads or writes, about 4 characters of English. The GPU must process every prompt token once (prefill) and generate every output token one step at a time (decode), so tokens, not requests, measure the work.", "Prompts are bigger than they look. They carry the system instructions, any retrieved documents and, in a chat, the whole conversation so far, because the model keeps no memory between calls. Each turn re-sends everything before it.", "So capacity, latency and cost all follow tokens. Long prompts use more arithmetic and more GPU memory per request, so fewer fit in a batch; long answers hold a batch slot longer. Budgets, prices and capacity plans are written in tokens per minute and dollars per million tokens."], "flow_title": "From text to dollars", "flow": [{ "t": "Characters to tokens", "d": "about 4 characters per token in English" }, { "t": "Tokens to GPU time", "d": "prompt tokens are prefill work, output tokens are decode steps" }, { "t": "GPU time to answers a second", "d": "worked out from memory and bandwidth" }, { "t": "Answers a second to dollars", "d": "server price ÷ answers an hour" }], "key": [{ "term": "Input (prompt) tokens", "means": "Everything sent to the model: instructions, history, documents, the question." }, { "term": "Output tokens", "means": "The tokens the model writes. Each one is a decode step." }, { "term": "Context window", "means": "The most tokens a model can take in one call, prompt and answer together." }, { "term": "Tokens per minute (TPM)", "means": "The usual unit of a customer's budget or a rate limit." }, { "term": "Cost per million tokens", "means": "The usual unit of price, quoted separately for input and output." }, { "term": "Stateless model", "means": "The model remembers nothing between calls; the app must send the history each time." }], "numbers": ["English: about **4 characters** or **0.75 words** per token.", "An 8B model on one H100 (1,000 tokens in, 250 out): about **25** answers a second, roughly **$0.00008** of GPU time each.", "The same server with 8,000-token prompts: about **3.7** answers a second, about **$0.0005** each.", "A chat with a 500-token system prompt and 250 tokens a turn sends about **5,250** prompt tokens over 5 turns."], "how_intro": "The chapters on the left, explained. Press Watch it to replay one.", "how": [{ "title": "Counting", "text": ["The gateway estimates tokens from characters (or runs the real tokenizer) before any GPU work, and charges the budget in tokens.", "Two requests can differ by a factor of a hundred in work."], "sim": "live" }, { "title": "History grows the prompt", "text": ["Because the model is stateless, every chat turn re-sends the conversation. Prompts grow every turn, and so does the cost.", "Trim old turns, summarise them, or reuse the cached start of the prompt (a later lesson) to keep it down."], "sim": "live" }, { "title": "From GPU time to price", "text": ["Divide the server's hourly price by the answers it finishes in an hour.", "The same server makes long-prompt answers far more expensive, because they use more prefill work and more memory per request."], "sim": "live" }], "choose": [{ "q": "A chat product's prompts grow every turn and long conversations are getting slow and expensive. What should it do?", "option": [{ "name": "Nothing: the model needs the whole history", "grade": "Weak", "text": "Old turns rarely matter word for word, and cost grows with every turn." }, { "name": "Keep the last few turns word for word and replace older ones with a short running summary", "grade": "Strong", "text": "The prompt stops growing without losing what matters. Combined with caching the fixed instructions, most of the repeated work disappears.", "sim": "live" }, { "name": "Cut the system instructions", "grade": "Good", "text": "Shorter instructions help every call, but the history keeps growing." }] }, { "q": "Your API limits customers to 600 requests a minute. One customer sends 50,000-token prompts. What goes wrong?", "option": [{ "name": "Nothing, they are under the limit", "grade": "Weak", "text": "600 requests of 50,000 tokens is 30 million tokens a minute, enough to fill a whole fleet." }, { "name": "Limit tokens per minute instead, input and output", "grade": "Strong", "text": "The limit then follows the real work, so one customer cannot take everyone's GPUs with a few huge prompts.", "sim": "live" }] }], "tradeoffs": [{ "choice": "Long and short prompts", "pick": "separate GPU pools", "over": "one shared pool", "why": "Long prompts take more memory per request and long prefills; mixing them in every batch slows every chat. The cost is managing two pools." }, { "choice": "Old chat turns", "pick": "summarise beyond the last few", "over": "send everything", "why": "Bounded prompts keep cost and latency flat as a conversation grows. A summary can drop a detail a user later asks about." }], "related": ["inference-router"], "interview": { "intro": "Token maths is the first estimate in any AI design. Say how many tokens one request uses before you count requests or servers.", "when": ["During estimation: requests a second × tokens per request = tokens a second.", "When designing chat: the prompt grows with history.", "When asked about cost or limits: per million tokens, and per minute."], "say": [{ "weak": "We get 100 requests a second.", "strong": "100 requests a second at 1,000 tokens in and 250 out is 100,000 prompt tokens and 25,000 output tokens a second; at about 25 answers a second per H100 that is 4 servers before headroom." }, { "weak": "Chat history is stored in the database.", "strong": "History is stored in the database, but it is also re-sent in every prompt, so we cap it: the last 6 turns word for word and a summary of the rest." }], "traps": ["Counting requests and forgetting that one request can be a hundred times another.", "Forgetting that the conversation is re-sent on every turn.", "Quoting a price without saying input and output tokens separately."] }, "check": [{ "q": "About how many tokens is a 2,000-character English paragraph?", "options": ["About 50", "About 500", "About 2,000"], "answer": 1, "why": "About 4 characters per token." }, { "q": "Why does the fifth turn of a chat cost more than the first?", "options": ["The model gets tired", "The prompt carries all four earlier turns", "Later answers are always longer"], "answer": 1, "why": "The model is stateless, so the history is part of every prompt." }, { "q": "Same server, same answer length: why does an 8,000-token prompt make an answer about seven times as expensive as a 1,000-token one?", "options": ["Its prefill takes more arithmetic and its cache takes more memory, so the server finishes far fewer answers a second", "Long prompts use a bigger model", "Output tokens cost more after long prompts"], "answer": 0, "why": "The server's hourly price is fixed; fewer answers an hour means each costs more." }, { "q": "What unit should a per-customer rate limit on an AI API use?", "options": ["Requests per minute", "Tokens per minute", "Connections"], "answer": 1, "why": "Tokens measure the work." }] }, "sim": [{ "id": "live", "title": "What a question costs, live", "live": "tokens-cost", "intro": "Two people ask a model something. One pays less than a hundredth of a cent, the other ten times as much, and both only asked one question. A model does not count questions. It counts tokens, those it reads and those it writes.", "outro": "Send less, do not send it twice, and keep answers short. Now a long chat is waiting. Make it cheap.", "step": [{ "from": "app", "to": "gw", "msg": "One question", "kind": "how it works", "t": "Cut into pieces", "say": "Your question is cut into **tokens**, words or parts of words. In front of it come the rules: be friendly, be short, do not tell secrets. The model reads five hundred tokens of rules, fifty of yours, and writes two hundred.", "idea": "Everything it reads and writes is counted, also what you do not see.", "panel": "cut" }, { "from": "app", "to": "gw", "msg": "With a paper", "kind": "problem", "t": "The same question, and fifteen pages", "say": "Now somebody asks the same thing, and sends **fifteen pages** along. For you it is still one question. For the GPU it is fourteen times as much to read, and it fills its memory as well. One GPU can do far fewer of these.", "idea": "Two questions can be as different as a walk and a journey.", "set": { "doc": 7450 }, "panel": "doc" }, { "from": "app", "to": "gw", "msg": "A chat", "kind": "problem", "t": "It has forgotten everything", "say": "A model **remembers nothing**. That it seems to know what you said before is a trick: each time, the whole chat is sent again. In turn ten it reads all nine turns before, and then your fifty new tokens.", "idea": "You pay for the past with every sentence.", "set": { "doc": 0, "turn": 10 }, "panel": "chat" }, { "from": "app", "to": "gw", "msg": "Turn twenty", "kind": "impact", "t": "It gets longer and longer", "say": "In **turn twenty** more than five thousand tokens are read, for fifty new ones. Forty people a second do that. The number of questions has not changed since this morning, but the number of GPUs has.", "idea": "Growing slowly is growing too.", "set": { "turn": 20, "rps": 40 }, "panel": "chat" }, { "from": "app", "to": "gw", "msg": "Sum it up", "kind": "solution", "t": "The last three, and a short note", "say": 'Only the **last three turns** are sent word for word. All that was before becomes a short note: "Ann plans a trip to Rome in May, for four." The model still knows what it is about, and reads a quarter of it.', "idea": "Remember what matters, not every word.", "set": { "trim": 1 }, "panel": "sum20" }, { "from": "app", "to": "gw", "msg": "The beginning", "kind": "solution", "t": "The rules are always the same", "say": "The five hundred tokens of rules are **the same for everybody**. What the GPU worked out while reading them can be kept in its memory. Then it starts right after them, with your chat.", "idea": "Do not read the first page of the book again each time.", "set": { "reuse": 1 }, "panel": "reuse" }, { "from": "app", "to": "gw", "msg": "Long answers", "kind": "problem", "t": "It likes to talk", "say": 'Somebody changed the rules to "explain it well", and answers now have **eight hundred tokens**. They are written one by one, and in the next turn they are read again. Nobody reads them to the end.', "idea": "Words you do not need are paid for twice.", "set": { "out": 800 }, "panel": "out" }, { "from": "app", "to": "gw", "msg": "Shorter", "kind": "solution", "t": '"In a few sentences, please"', "say": 'The rules say **"in a few sentences"**, and there is a limit after which it stops. Whoever wants more asks for it. People like it better, and it costs a quarter.', "idea": "Saying less is the easiest way to save.", "set": { "out": 200 }, "panel": "out" }, { "from": "app", "to": "gw", "msg": "How large?", "kind": "trade-off", "t": "The large model knows more", "say": 'A model with **seventy billion** numbers gives better answers to hard questions. But each token goes through all of them, and one copy fills four GPUs. For "how tall is the tower" the small one is good enough.', "idea": "Do not take a truck to buy bread.", "panel": "model" }, { "from": "app", "to": "gw", "msg": "All together", "kind": "complete design", "t": "The complete design", "say": "A short past, a beginning that is kept, short answers, and the smallest model that is good enough. The same people ask the same questions, and the bill is a fifth of what it was.", "idea": "Count tokens, and you see where the money goes.", "panel": "sum" }] }], "play": { "intro": "Your API serves short chats (90% of requests) and long-document summaries (10%). Both use the same 8B model on H100 servers; the router keeps them in separate pools. Capacity is worked out from tokens: watch how a tenth of the requests needs most of the GPUs.", "rps": 100, "flow": [{ "name": "Chat (1,000 in, 250 out)", "share": 0.9, "path": ["app", "gw", "router", "chat"] }, { "name": "Summary (8,000 in, 250 out)", "share": 0.1, "path": ["app", "gw", "router", "long"] }], "node": [{ "id": "chat", "n": 6, "serve": { "gpu": "h100", "model": "8b", "prompt": 1e3, "output": 250 } }, { "id": "long", "n": 4, "serve": { "gpu": "h100", "model": "8b", "prompt": 8e3, "output": 250 } }], "goal": [{ "text": "Push traffic until the **Long-document pool** goes past 100%.", "overload": "long", "hold": 2, "win": "At 10% of requests it saturates first: each summary is about seven chats' worth of GPU time." }, { "text": "Serve **200** requests a second with under **1%** errors.", "rps": 200, "err": 1, "win": "About 8 chat servers and 6 long-document servers: the 10% of long requests need almost as many GPUs as the 90% of chats." }, { "text": "At **150** a second, **kill a server** and keep errors under **1%**.", "rps": 150, "killed": true, "err": 1 }] } } });

// src/js/14-tokens-cost.js
{
  let run = function(c, n, seed, keep = true) {
    const M = solve(c);
    return kaiTalk({ n, rate: c.rps / (keep ? thin(c) : 1), seed, keep, path: ["u", "gw", "gpu"], read: M.read, write: M.gen - M.read, say: Math.max(2, Math.min(8, Math.round(c.out / 50))) });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", "People", ...kAt(0, 0), { tag: "" })], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c);
    N.push(kPart("gw", "gateway", tight ? "Counts" : "Counts tokens", ...kAt(3.7, 0), { tag: kN(M.P) + " in", state: M.P > 4e3 ? "over" : M.P > 2e3 ? "warm" : "ok" }), kPart("gpu", "gpu", M.gpus > 1 ? M.gpus + " GPUs" : "One GPU", ...kAt(7.4, 0), Object.assign({ n: Math.min(6, M.gpus) }, kLoad(M.use))));
    E.push(["u", "gw"], ["gw", "gpu"]);
    if (c.trim) {
      N.push(kPart("note", "worker", tight ? "Sums up" : "Sums up the old", ...kAt(3.8, 2.7), { low: 1, small: 1, tag: "" }));
      E.push(["gw", "note"]);
    }
    return { nodes: N, edges: E };
  };
  const RULES = 500, ASK = 50, KEEP = 3, NOTE = 150, FULL = 0.8;
  const base = { rps: 10, doc: 0, turn: 1, trim: 0, reuse: 0, out: 200, model: "8b" };
  const sent = (c) => {
    const old = c.turn - 1, kept = c.trim ? Math.min(KEEP, old) : old, note = c.trim && old > KEEP ? NOTE : 0;
    return RULES + c.doc + note + kept * (ASK + c.out) + ASK;
  };
  const load = (c) => {
    const P = sent(c), L = kaiLoad({ rps: 1e-3, prompt: P, output: c.out, shared: c.reuse ? RULES : 0, model: c.model, tp: c.model === "70b" ? 4 : 1 }), S = L.S, n = Math.max(1, Math.ceil(c.rps / S.rps / FULL)), R = kaiLoad({ rps: c.rps, n, prompt: P, output: c.out, shared: c.reuse ? RULES : 0, model: c.model, tp: S.tp });
    return { S, P, n, R };
  };
  const solve = kKeep((c) => {
    const { S, P, n, R } = load(c);
    return { P, n, use: R.use, busy: R.use, each: kaiEach(S) / FULL, month: kaiMonth(S, n), can: S.rps, tokens: c.rps * (P + c.out), read: S.prefill, gen: R.gen, bad: 0, gpus: n * S.tp };
  });
  const thin = (c) => Math.max(1, Math.round(c.rps / 6));
  const like = (c, o) => solve(Object.assign({}, c, o));
  const PANELS = {
    cut: (c, M) => ["“How tall is the Eiffel Tower?”", kRow("Cut into", "How · tall · is …") + kRow("Your question", "about " + ASK + " tokens") + kRow("Rules in front", RULES + " tokens") + kRow("The answer", c.out + " tokens") + kRow("Costs", kaiUsd(M.each), "good") + kRow("GPUs", M.gpus)],
    doc: (c, M) => {
      const a = like(c, { doc: 0 }), b = like(c, { doc: 7450 });
      return ["The same question", kBars([["Alone", a.P, kN(a.P) + " tokens", "", !c.doc], ["With 15 pages", b.P, kN(b.P) + " tokens", "bad", !!c.doc]]) + kRow("Costs alone", kaiUsd(a.each)) + kRow("With 15 pages", kaiUsd(b.each), "bad") + kRow("One GPU can do", kaiPer(M.can), M.can < 8 ? "bad" : "good") + kRow("Still counts as", "one question", "warm")];
    },
    chat: (c, M) => [`Turn ${c.turn} of a chat`, kBars([1, 5, 10, 20].map((t) => {
      const p = sent(Object.assign({}, c, { turn: t }));
      return ["Turn " + t, p, kN(p) + " in", p > 3e3 ? "bad" : "", t === c.turn];
    })) + kRow("Your new words", ASK + " tokens") + kRow("Read again", kN(M.P - ASK) + " tokens", M.P > 3e3 ? "bad" : "")],
    sum20: (c, M) => {
      const a = like(c, { trim: 0, turn: 20 }), b = like(c, { trim: 1, turn: 20 });
      return ["Turn 20", kRow("Word for word", c.trim ? "the last " + KEEP + " turns" : "all 19 turns", c.trim ? "good" : "bad") + kRow("Older ones", c.trim ? `a ${NOTE} token note` : "–") + kBars([["All of it", a.each, kaiUsd(a.each), "bad", !c.trim], ["Last " + KEEP + " + note", b.each, kaiUsd(b.each), "good", !!c.trim]]) + kRow("GPUs", M.gpus) + kRow("Forgets", c.trim ? "a detail of turn 2" : "nothing", c.trim ? "warm" : "")];
    },
    reuse: (c, M) => ["The rules in front", kRow("“You are a helpful …”", RULES + " tokens") + kRow("The same for", "everybody") + kRow("Worked out", c.reuse ? "once, then kept" : "for each question", c.reuse ? "good" : "bad") + kRow("Read anew", kN(M.P - (c.reuse ? RULES : 0)) + " tokens") + kRow("Costs", kaiUsd(M.each), "good")],
    out: (c, M) => ["Long answers", kBars([100, 200, 800].map((o) => {
      const X = like(c, { out: o, turn: 1 });
      return [o + " tokens", X.each, kaiUsd(X.each), o === 800 ? "bad" : "", c.out === o];
    })) + kRow("It takes", M.gen.toFixed(1) + " s") + kRow("“Keep it short”", "is a saving", "good")],
    model: (c, M) => {
      const a = like(c, { model: "8b" }), b = like(c, { model: "70b" });
      return ["Small or large model", kBars([["8 billion", a.each, kaiUsd(a.each), "good", c.model === "8b"], ["70 billion", b.each, kaiUsd(b.each), "bad", c.model === "70b"]]) + kRow("GPUs for a copy", c.model === "70b" ? 4 : 1) + kRow("In a month", kaiUsd(M.month)) + kRow("Better at", "hard questions")];
    },
    sum: (c, M) => {
      const a = solve(Object.assign({}, base, { rps: c.rps, turn: 20 }));
      return ["The whole design", kRow("Questions", kaiPer(c.rps)) + kRow("Tokens", kN(M.tokens) + " a second") + kRow("Costs", kaiUsd(M.each) + " each", "good") + kRow("Before", kaiUsd(a.each), "bad") + kRow("GPUs", `${M.gpus} instead of ${a.gpus}`, "good") + kRow("In a month", kaiUsd(M.month))];
    }
  };
  SD_LIVE["tokens-cost"] = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    slow: 1,
    thin,
    legend: [["up", "tokens to read"]],
    warm: () => 8e3,
    cards: (c, M) => [{ k: "rps", t: "Questions", v: c.rps, fmt: kaiPer, tone: "" }, { k: "in", t: "Tokens in each", v: M.P, fmt: kN, tone: M.P > 4e3 ? "bad" : M.P > 2e3 ? "warm" : "good" }, { k: "each", t: "An answer costs", v: M.each, fmt: kaiUsd, tone: M.each > 3e-4 ? "bad" : "good" }, { k: "month", t: "In a month", v: M.month, fmt: kaiUsd, tone: "" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Questions", kaiPer], ["doc", "A paper with it", (v) => v ? "15 pages" : "none"], ["turn", "Turn of the chat", kN], ["trim", "Old turns", (v) => v ? "are summed up" : "are sent again"], ["reuse", "The rules in front", (v) => v ? "are kept ready" : "are read each time"], ["out", "Tokens of an answer", kN], ["model", "The model", (v) => v === "8b" ? "8 billion" : "70 billion"]], [["Tokens in each", (M) => M.P, kN, true], ["An answer costs", (M) => M.each, kaiUsd, true], ["GPUs", (M) => M.gpus, kN, true], ["In a month", (M) => M.month, kaiUsd, true]]),
    operate: {
      start: { rps: 40, turn: 20, out: 200 },
      rps: [5, 200],
      rate: "Questions",
      panels: [["chat", "The chat"], ["sum20", "Old turns"], ["out", "The answer"], ["model", "The model"]],
      segs: [{ k: "turn", t: "Turn of the chat", o: [[1, "1"], [5, "5"], [10, "10"], [20, "20"]] }, { k: "trim", t: "Old turns", o: [[0, "Sent again"], [1, "Summed up"]] }, { k: "reuse", t: "The rules in front", o: [[0, "Read each time"], [1, "Kept ready"]] }, { k: "out", t: "Tokens of an answer", o: [[100, "100"], [200, "200"], [800, "800"]] }, { k: "model", t: "The model", o: [["8b", "8 billion"], ["70b", "70 billion"]] }],
      why(c, M) {
        const p = `At ${kaiPer(c.rps)}, that is **${M.gpus} GPU${M.gpus > 1 ? "s" : ""}** and ${kaiUsd(M.month)} a month.`;
        if (c.model === "70b") return `The large model has nearly nine times as many numbers to go through for each token. ${p}`;
        if (M.P > 4e3) return `You type ${ASK} new tokens, and the model reads **${kN(M.P)}**, because it remembers nothing from before. ${p}`;
        if (c.out > 400) return `The answer is **${c.out} tokens** long, and each of them is a step through the whole model. ${p}`;
        return `Each question brings ${kN(M.P)} tokens and gets ${c.out} back. It costs **${kaiUsd(M.each)}**. ${p}`;
      },
      goals: [
        { text: "It is turn 20. Send **fewer than 1,600 tokens** with each question.", test: (c, M) => c.turn === 20 && M.P < 1600, win: "The last few turns word for word, and a short note for the rest." },
        { text: "Get an answer **under 0.01 ¢**, still at turn 20.", test: (c, M) => c.turn === 20 && c.model === "8b" && M.each < 1e-4, win: "Read less, and do not read the same thing twice." },
        { text: "Answer **120 a second** with at most **5 GPUs**.", test: (c, M) => c.turn === 20 && c.rps >= 117 && M.gpus <= 5, win: "The number of questions is the same. The number of tokens is not." }
      ]
    }
  };
}
