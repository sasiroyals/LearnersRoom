import {
  kaiEach,
  kaiGb,
  kaiLoad,
  kaiMap,
  kaiPer,
  kaiSec,
  kaiTalk,
  kaiUsd
} from "./c.6LWOTPDQ.js";
import "./c.IP2AQQSF.js";
import {
  AI_GPUS,
  AI_MODELS,
  SD_LIVE,
  aiKvPerToken,
  kAt,
  kBars,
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

// src/js/gen/design.SD_CONCEPTS.ai.heavy.21.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "prefix-reuse": { "learn": { "idea": ["Product prompts usually start with a long fixed block: instructions, rules, examples, tool descriptions. Without reuse the GPU **prefills** that block for every request and stores a private copy of its **KV cache** per request, which costs time to the first token and shrinks the batch.", "**Prefix caching** keeps the KV blocks of a prompt's beginning, keyed by its exact tokens. A request that starts with the same tokens skips straight to its own part. With 2,000 shared tokens and 300 new ones, answers get about **4.6 times** cheaper and the first token comes in about 28 ms instead of 133.", "It only works if the shared part is **identical and first**. A timestamp, a name or a reordered rule at the top makes every prompt unique. Fixed first, changing last."], "flow_title": "Building a reusable prompt", "flow": [{ "t": "Fixed", "d": "instructions, rules, examples first" }, { "t": "Stable", "d": "never a date or name at the top" }, { "t": "Changing", "d": "user details and question last" }, { "t": "Server", "d": "prefix caching on" }], "key": [{ "term": "Prefix", "means": "The start of a prompt, the same across many requests." }, { "term": "Prefix caching", "means": "Keeping the KV cache of a prefix and reusing it for later requests." }, { "term": "Prefill", "means": "Reading the prompt before the first output token." }, { "term": "KV block", "means": "A fixed-size piece of KV cache, shareable when its tokens match." }], "numbers": ["2,300-token prompt, no reuse: about **133 ms** to first token, **12** answers a second per H100, **$0.00016** an answer.", "With 2,000 tokens reused: about **28 ms**, **56** a second, **$0.00003**: about **4.6×** cheaper.", "4,000 shared tokens: about **8×** cheaper per answer."], "how_intro": "The chapters on the left, explained. Press Watch it to replay one.", "how": [{ "title": "Again and again", "text": ["The fixed block is prefilled every time.", "Private copies shrink the batch."], "sim": "live" }, { "title": "Reuse", "text": ["Prefill the prefix once.", "Requests start from their own part."], "sim": "live" }, { "title": "Order", "text": ["Fixed first, changing last.", "One line at the top breaks it."], "sim": "live" }], "choose": [{ "q": "Your prompt is 3,000 tokens of fixed instructions plus a short question. How do you cut the cost?", "option": [{ "name": "Fixed instructions first, prefix caching on, changing details last", "grade": "Strong", "text": "Each request prefills only its own tokens.", "sim": "live" }, { "name": "A bigger GPU", "grade": "Weak", "text": "Still reads 3,000 tokens per request." }] }, { "q": "Where does today's date go in the prompt?", "option": [{ "name": "After the fixed part", "grade": "Strong", "text": "The long prefix stays shared.", "sim": "live" }, { "name": "At the top, so the model sees it first", "grade": "Weak", "text": "Every prompt becomes unique; no reuse." }] }], "tradeoffs": [{ "choice": "Prompt layout", "pick": "Fixed first, changing last", "over": "Personal details first", "why": "Reuse needs identical leading tokens." }, { "choice": "Long instructions", "pick": "Kept and reused", "over": "Trimmed to save tokens", "why": "With reuse, a long fixed prefix costs little per request." }], "related": ["inference-router", "code-assistant"], "interview": { "intro": "Show that you can turn prompt layout into GPU savings.", "when": ["Long system prompts, few-shot examples or tool descriptions.", "Asked to cut latency or cost of an assistant.", "RAG prompts with fixed instructions."], "say": [{ "weak": "We keep prompts short.", "strong": "The 2,000-token fixed block goes first with prefix caching on, so each request prefills only its 300 tokens: about 4.6 times cheaper and a 28 ms first token." }, { "weak": "We add the user's name at the top for personalisation.", "strong": "Personal details go last; anything changing at the top breaks prefix reuse." }], "traps": ["Timestamps or user names at the top of every prompt.", "Reordering instructions between versions without noticing the cost.", "Assuming prompt length always costs the same."] }, "check": [{ "q": "What does prefix caching skip?", "options": ["The answer", "Prefilling and storing the shared start of the prompt again", "Loading the model"], "answer": 1, "why": "Only new tokens are prefilled." }, { "q": "What breaks prefix reuse?", "options": ["Longer answers", "Any change in the first tokens of the prompt", "More users"], "answer": 1, "why": "Blocks match on exact leading tokens." }, { "q": "Why does reuse also raise answers a second, not only cut first-token time?", "options": ["The GPU runs faster", "Less prefill work, and less KV memory per request so more fit in a batch", "Answers get shorter"], "answer": 1, "why": "Both prefill and memory shrink." }, { "q": "Which prompt layout reuses best?", "options": ["Date, name, instructions, question", "Instructions, examples, then date, name and question", "Question, then instructions"], "answer": 1, "why": "Fixed first, changing last." }] }, "sim": [{ "id": "live", "title": "Reading the same rules again, live", "live": "prefix-reuse", "intro": "Your assistant has rules: be kind, name your source, never promise a refund, and here are ten examples. That is 2,000 tokens. The model remembers nothing between two questions, so the rules go along with every single one of them.", "outro": "Read once, put what is fixed first, and send people back to where they are known. Now it is your prompt.", "step": [{ "from": "users", "to": "app", "msg": "The same rules", "kind": "how it works", "t": "Two thousand tokens, and then a question", "say": "Everybody sends **a short question**, and in front of it stand your rules. The GPU reads all of it, six times a second. Most of what it reads, it has read a moment ago for somebody else.", "idea": "A waiter who learns the menu anew for each guest.", "panel": "same" }, { "from": "users", "to": "app", "msg": "It adds up", "kind": "impact", "t": "Time, room, and money", "say": "It costs you **three times**. Everybody waits until the rules are read. The rules lie in the memory once for each answer, so fewer answers fit. And for more questions you need more GPUs, which read the rules, too.", "idea": "Paying for the same page, again and again.", "panel": "cost" }, { "from": "users", "to": "app", "msg": "Keep it", "kind": "solution", "t": "Read the rules once", "say": "So the server **keeps what it worked out** for the rules. The next prompt begins with the same tokens, and the GPU goes on from there. It only reads the 300 that are new. The answer is exactly the same as before.", "idea": "The first act is known. Go on with the second.", "set": { "keep": 1 }, "panel": "once" }, { "from": "users", "to": "app", "msg": "Five times", "kind": "improvement", "t": "More answers from the same GPU", "say": "Now the rules lie in the memory **only once**, for all. More answers fit side by side, and each needs less work. The same GPU does more than four times as many, and each costs less than a quarter.", "idea": "You have not bought anything. You have stopped wasting.", "set": { "rps": 50 }, "panel": "gain" }, { "from": "users", "to": "app", "msg": "One line", "kind": "problem", "t": "Somebody writes the time at the top", "say": "Then somebody adds one friendly line: **the name and the time**, at the very top. Now each prompt begins differently, from the first token on. Nothing matches any more. The GPU reads everything again, and it cannot keep up.", "idea": "One small line, and the whole gain is gone.", "set": { "top": "day" }, "panel": "order" }, { "from": "users", "to": "app", "msg": "Fixed first", "kind": "solution", "t": "What changes comes last", "say": "The GPU compares **from the start**, token by token, and stops at the first difference. So all that never changes goes to the top: rules, examples, tools. Name, time and question come at the end.", "idea": "The order costs nothing, and decides everything.", "set": { "top": "fixed" }, "panel": "order" }, { "from": "users", "to": "app", "msg": "Long talks", "kind": "how it works", "t": "The talk so far is a start, too", "say": "In a chat, the whole talk is sent again each time. And that is **a beginning you know**, too: your own talk up to the last answer. You put up two more servers for it. But now each talk is kept on only one of the three.", "idea": "It remembers you. If you find the right one.", "set": { "talk": 1, "n": 3, "rps": 50 }, "panel": "talk" }, { "from": "users", "to": "app", "msg": "Back home", "kind": "solution", "t": "Each talk goes to its own server", "say": "Until now, any server got your next question, and two times out of three it did not know you. So the talk is **sent back to where it was**. If that server is full or gone, another one takes over. It has to read more, and that is all that happens.", "idea": "The same doctor knows your story.", "set": { "same": 1 }, "panel": "home" }, { "from": "users", "to": "app", "msg": "What does it need?", "kind": "trade-off", "t": "Long and shared pays off most", "say": "The longer the shared part, **the more it brings**. But kept things take room, so what nobody asks for is thrown away after some minutes. And it must match exactly: one more space, and it is another text.", "idea": "Keep what comes back, forget the rest.", "panel": "size" }, { "from": "users", "to": "app", "msg": "All together", "kind": "complete design", "t": "The complete design", "say": "**What never changes comes first**, and is read once. A talk goes back to its own server. People get their first token at once, and the same GPUs do far more. The model is no quicker than before.", "idea": "It only stops reading what it already knows.", "panel": "sum" }] }], "play": { "intro": "The course chat at its busiest, with prefix caching on: each request prefills only its own 300 tokens. Capacities come from this module's GPU model (2,000 shared tokens, 2,300-token prompts, 250-token answers).", "rps": 200, "flow": [{ "name": "Questions", "share": 1, "path": ["users", "app", "gpu"] }], "node": [{ "id": "app", "n": 2 }, { "id": "gpu", "n": 4, "max": 40, "serve": { "gpu": "h100", "model": "8b", "prompt": 2300, "output": 250, "shared": 2e3 } }], "goal": [{ "text": "Push traffic until the **model server** goes past 100%.", "overload": "gpu", "hold": 2 }, { "text": "Answer **1,000** questions a second with under **1%** errors.", "rps": 1e3, "err": 1, "win": "About 22 GPUs with reuse; without it, about 103." }, { "text": "At **800** a second, **kill a server** and keep errors under **1%**.", "rps": 800, "killed": true, "err": 1 }] } } });

// src/js/14-prefix-reuse.js
{
  let run = function(c, n, seed, keep = true) {
    const M = solve(c), z = keep ? thin(c) : 1;
    return kaiTalk({ n, rate: c.rps / z, seed, keep, say: 4, hop: 60, look: 200, seats: M.stuck ? Math.max(4, Math.round(M.S.batch * c.n / z)) : 1e6, path: ["u", "app", "gpu"], read: M.S.prefill, write: M.gen - M.S.prefill });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", c.talk ? "Long talks" : "Everybody", ...kAt(0, 0))], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c);
    N.push(kPart("app", "app", tight ? "Prompt" : "Builds the prompt", ...kAt(3.2, 0), { tag: c.top === "day" ? "name and time first" : c.same && c.n > 1 ? "back to its own" : "", state: c.top === "day" ? "warm" : "ok" }), kPart("gpu", "gpu", c.n > 1 ? c.n + " GPUs" : "One GPU", ...kAt(6.8, 0), Object.assign({ n: Math.min(4, c.n) }, kLoad(M.use))));
    E.push(["u", "app"], ["app", "gpu"]);
    if (c.keep) {
      N.push(kPart("kv", "cache", tight ? "Kept" : "Already read", ...kAt(6.9, 2.8), { low: 1, small: 1, tag: M.reuse ? kN(M.reuse) + " tokens" : "nothing fits", state: M.reuse ? "ok" : "over" }));
      E.push(["kv", "gpu"]);
    }
    return { nodes: N, edges: E };
  };
  const OWN = 300, O = 250, TALK = 4e3, KV = aiKvPerToken(AI_MODELS["8b"]), ALL = AI_GPUS.h100.mem;
  const base = { rps: 6, sys: 2e3, keep: 0, top: "fixed", talk: 0, n: 1, same: 0 };
  const solve = kKeep((c) => {
    const past = c.talk ? TALK : 0, prompt = c.sys + past + OWN, on = c.keep && c.top === "fixed", known = c.same || c.n === 1 ? 1 : 1 / c.n, rules = on ? c.sys : 0, old = on ? past * known : 0;
    const room = ALL * 0.9 - AI_MODELS["8b"].params * 2 - rules * KV, batch = Math.max(1, Math.floor(room / (KV * (prompt - rules + O / 2)))), L = kaiLoad({ rps: c.rps, n: c.n, prompt, output: O, shared: rules + old, batch }), S = L.S;
    const o = { S, prompt, reuse: rules + old, rules, old, read: prompt - rules - old, known: on ? known : 0, first: L.first, use: L.use, busy: L.use, words: L.words, gen: L.gen, each: kaiEach(S), top: S.rps * c.n, seats: S.batch, bad: 0 };
    return L.stuck ? Object.assign(o, { stuck: true, come: c.rps, out: o.top, first: NaN }) : o;
  });
  const thin = (c) => Math.max(1, Math.round(c.rps / 6));
  const like = (c, o) => solve(Object.assign({}, c, o));
  const PANELS = {
    same: (c, M) => ["What is in a prompt?", kBars([["The rules", c.sys, kN(c.sys), "bad"], ["Your question", OWN, kN(OWN), "good"]]) + kRow("The rules are", "the same for all", "warm") + kRow("Read again", kaiPer(c.rps)) + kRow("Tokens in a second", kN(c.rps * c.sys), "bad") + kRow("All of them", "known already", "bad")],
    cost: (c, M) => {
      const p = M.S.prefill * c.sys / M.prompt;
      return ["What does that take?", kBars([["Read the rules", p, kaiSec(p), "bad"], ["Read the rest", M.S.prefill - p, kaiSec(M.S.prefill - p), "good"]]) + kaiMap([["w", M.S.weights / ALL, "the model"], ["r", M.seats * c.sys * KV / ALL, `rules, ${M.seats} times`], ["k", M.seats * (OWN + O / 2) * KV / ALL, "the rest"]]) + kRow("First token", kaiSec(M.first), "warm") + kRow("It can do", M.top.toFixed(0) + "/s")];
    },
    once: (c, M) => {
      const a = like(c, { keep: 0, top: "fixed" }), b = like(c, { keep: 1, top: "fixed" });
      return ["Read once, keep it", kBars([["Each time", a.S.prefill, kaiSec(a.S.prefill), "bad", !c.keep], ["Once", b.S.prefill, kaiSec(b.S.prefill), "good", !!c.keep]]) + kRow("Kept", kaiGb(M.rules * KV) + " for all") + kRow("Still to read", kN(M.read) + " tokens", "good") + kRow("First token", kaiSec(M.first), "good") + kRow("The answer", "stays the same", "good")];
    },
    gain: (c, M) => {
      const a = like(c, { keep: 0, top: "fixed" }), b = like(c, { keep: 1, top: "fixed" });
      return ["What it brings", kRow("Side by side", `${a.seats} → ${b.seats} answers`, "good") + kBars([["Each time", a.S.rps, Math.round(a.S.rps) + "/s", "bad", !c.keep], ["Once", b.S.rps, Math.round(b.S.rps) + "/s", "good", !!c.keep]]) + kRow("It costs", `${kaiUsd(a.each)} → ${kaiUsd(b.each)}`, "good") + kRow("Cheaper by", (a.each / b.each).toFixed(1) + " times", "good")];
    },
    order: (c, M) => ["What stands first?", kRow("1", c.top === "day" ? "“Ann, 14 March, 9:41”" : "the rules", c.top === "day" ? "bad" : "good") + kRow("2", c.top === "day" ? "the rules" : "“Ann, 14 March, 9:41”") + kRow("3", "the question") + kRow("Same as before", c.top === "day" ? "nothing" : kN(M.reuse) + " tokens", c.top === "day" ? "bad" : "good") + kRow("Read again", kN(M.read), M.read > 1e3 ? "bad" : "good") + kRow("First token", M.stuck ? "later and later" : kaiSec(M.first), M.stuck ? "bad" : "")],
    talk: (c, M) => ["A long talk", kBars([["The rules", c.sys, kN(c.sys)], ["The talk so far", TALK, kN(TALK), "warm"], ["Your question", OWN, kN(OWN), "good"]]) + kRow("Servers", kN(c.n)) + kRow("Your talk is kept", c.n > 1 ? "on one of them" : "there") + kRow("You come back to it", kPct(M.known), M.known < 1 ? "bad" : "good") + kRow("Read again", kN(M.read) + " tokens", M.read > 1e3 ? "bad" : "good")],
    home: (c, M) => {
      const a = like(c, { same: 0 }), b = like(c, { same: 1 });
      return ["Which server?", kBars([["Any of them", a.read, kN(a.read), "bad", !c.same], ["Your own", b.read, kN(b.read), "good", !!c.same]]) + kRow("Shown", "tokens to read") + kRow("They can do", `${Math.round(a.top)} → ${Math.round(b.top)}/s`, "good") + kRow("Is it full, or gone?", "then any other") + kRow("That only costs", "time, no answer", "good")];
    },
    size: (c, M) => ["How long are the rules?", kBars([500, 2e3, 4e3].map((s) => {
      const a = like(c, { sys: s, keep: 0, talk: 0, top: "fixed" }), b = like(c, { sys: s, keep: 1, talk: 0, top: "fixed" });
      return [kN(s) + " tokens", a.each / b.each, (a.each / b.each).toFixed(1) + " times", "", s === c.sys];
    })) + kRow("Shown", "how much cheaper") + kRow("Kept rules take", kaiGb(c.sys * KV)) + kRow("Unused for minutes", "thrown away") + kRow("Different by a space", "is different", "warm")],
    sum: (c, M) => {
      const a = like(c, { keep: 0 });
      return ["The whole design", kRow("In the prompt", kN(M.prompt) + " tokens") + kRow("Read of it", kN(M.read), "good") + kRow("First token", kaiSec(M.first), "good") + kRow("It can do", `${Math.round(M.top)}/s, not ${Math.round(a.top)}`, "good") + kRow("An answer costs", kaiUsd(M.each), "good") + kRow("Fixed things", "always first", "good")];
    }
  };
  SD_LIVE["prefix-reuse"] = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    slow: 3,
    thin,
    legend: [["up", "a prompt"]],
    warm: () => 3500,
    cards: (c, M) => [{ k: "read", t: "Tokens to read", v: M.read, fmt: kN, tone: M.read > 1500 ? "bad" : "good" }, { k: "first", t: "First token after", v: M.first, fmt: (v) => isFinite(v) ? kaiSec(v) : "never", tone: !isFinite(M.first) ? "bad" : M.first > 0.1 ? "warm" : "good" }, { k: "busy", t: "GPUs", v: M.use, fmt: (v) => kPct(v) + " busy", tone: M.use >= 1 ? "bad" : M.use > 0.85 ? "warm" : "good" }, { k: "each", t: "An answer costs", v: M.each, fmt: kaiUsd, tone: "" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Questions", kaiPer], ["sys", "The rules", (v) => kN(v) + " tokens"], ["keep", "What was read", (v) => v ? "is kept" : "is thrown away"], ["top", "First stands", (v) => v === "day" ? "name and time" : "what never changes"], ["talk", "People", (v) => v ? "talk for a long time" : "ask one thing"], ["n", "GPU servers", kN], ["same", "A talk goes to", (v) => v ? "its own server" : "any server"]], [["Tokens to read", (M) => M.read, kN, true], ["First token", (M) => M.stuck ? null : M.first, kaiSec, true], ["They can do", (M) => M.top, (v) => Math.round(v) + "/s", false], ["An answer costs", (M) => M.each, kaiUsd, true]]),
    operate: {
      start: { rps: 10 },
      rps: [1, 300],
      rate: "Questions",
      panels: [["once", "The wait"], ["gain", "The price"], ["order", "The order"], ["home", "The servers"]],
      counts: [{ k: "n", t: "GPU servers", most: 8 }],
      segs: [{ k: "sys", t: "The rules", o: [[500, "500"], [2e3, "2,000"], [4e3, "4,000 tokens"]] }, { k: "keep", t: "What was read", o: [[0, "Thrown away"], [1, "Kept"]] }, { k: "top", t: "First stands", o: [["fixed", "The rules"], ["day", "Name and time"]] }, { k: "talk", t: "People", o: [[0, "Ask one thing"], [1, "Talk for long"]] }, { k: "same", t: "A talk goes to", when: (S) => S.n > 1, o: [[0, "Any server"], [1, "Its own"]] }],
      why(c, M) {
        if (M.stuck) return `For each question ${kN(M.read)} tokens are read, so ${c.n > 1 ? c.n + " servers do" : "the server does"} ${Math.round(M.top)} a second. ${kaiPer(c.rps)} come. **The line grows.**`;
        if (!c.keep) return `All ${kN(M.prompt)} tokens are read for each question, though ${kN(c.sys)} of them are **the same every time**.`;
        if (c.top === "day") return `What was read is kept, but every prompt **begins differently**. So nothing can be used again, and all ${kN(M.prompt)} tokens are read.`;
        return `Of ${kN(M.prompt)} tokens, **${kN(M.reuse)}** were read before. Only ${kN(M.read)} are left to read, so the first token comes after ${kaiSec(M.first)}, and an answer costs ${kaiUsd(M.each)}.`;
      },
      goals: [
        { text: "Answer **50 questions** a second on **one GPU**.", test: (c, M) => c.rps >= 49 && c.n === 1 && !M.stuck, win: "It does not work faster. It has less to read." },
        { text: "Now the rules have **4,000 tokens**. Keep it on **one GPU**.", test: (c, M) => c.sys === 4e3 && c.rps >= 49 && c.n === 1 && !M.stuck, win: "What is read once may be long." },
        { text: "**Long talks**, 100 a second, on at most **3 servers**.", test: (c, M) => c.talk && c.rps >= 98 && c.n <= 3 && !M.stuck, win: "Send people back to where they are known." }
      ]
    }
  };
}
