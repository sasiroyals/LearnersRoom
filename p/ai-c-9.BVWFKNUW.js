import {
  AI_DOC,
  AI_DOC_ANS,
  aiChunk
} from "./c.NF46CDQV.js";
import {
  kaiGb,
  kaiLanes,
  kaiSec,
  kaiUsd
} from "./c.6LWOTPDQ.js";
import "./c.ASKIWGRQ.js";
import {
  AI_ENCODERS,
  SD_LIVE,
  aiEmbed,
  aiVector,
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
import "./c.RWPEW3MO.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.ai.heavy.9.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "chunking-embeddings": { "learn": { "idea": ["Retrieval searches **chunks**: pieces of a few hundred tokens cut from each document. A chunk that is too small splits facts; one that is too big mixes topics and makes prompts long. **Overlap** between neighbouring chunks keeps facts that sit on a boundary whole, at the cost of more chunks.", "An **embedding model** turns each chunk into a vector (384 to 1,536 numbers). It runs on GPUs and is arithmetic-bound, so its throughput is GPU speed ÷ (2 × parameters) tokens a second. Embedding a whole library once is cheap; the same model must embed every question too.", "Run it as a **pipeline**: changes go onto a queue, chunkers and embedding workers scale independently, and each chunk is stored with its text, title, source link and access rules, so answers can cite and filter."], "flow_title": "From document to vector", "flow": [{ "t": "Change", "d": "added, changed or deleted: onto a queue" }, { "t": "Chunk", "d": "a few hundred tokens, at sentences, with overlap" }, { "t": "Embed", "d": "same model as the questions" }, { "t": "Store", "d": "vector + text + source + access rules" }], "key": [{ "term": "Chunk", "means": "A piece of a document, usually 200 to 800 tokens, retrieved and pasted into the prompt." }, { "term": "Overlap", "means": "Tokens that neighbouring chunks share, so a sentence on a boundary is whole in one of them." }, { "term": "Embedding", "means": "A list of numbers from an encoder model; similar meanings give nearby vectors." }, { "term": "Encoder", "means": "A model that reads text and outputs one vector, rather than generating text." }, { "term": "Ingestion pipeline", "means": "The queue and workers that keep the index in step with the documents." }], "numbers": ["600 million tokens in 400-token chunks with 50 overlap: about **1.7 million** chunks.", "A base encoder (110M parameters) on one L4: about **137,500 tokens** or **344 chunks** a second (assumed 25% of peak).", "Embedding that library: about **1.4 GPU-hours**, about **$1.10** on an L4 at $0.80 an hour.", "768 float32 numbers: **3 KB** per vector; about **3.3 KB** with graph links and metadata."], "how_intro": "The chapters on the left, explained. Press Watch it to replay one.", "how": [{ "title": "Chunks", "text": ["Cut documents into pieces the model can read and the search can match sharply.", "Overlap keeps boundary sentences whole."], "sim": "live" }, { "title": "Vectors", "text": ["An encoder turns each chunk into numbers; throughput follows its size.", "Questions must use the same model."], "sim": "live" }, { "title": "Size", "text": ["Small chunks split facts; big ones blur topics and make prompts long.", "Measure on real questions."], "sim": "live" }], "choose": [{ "q": "Answers often quote half a rule and miss the number that follows. What do you change first?", "option": [{ "name": "Cut at sentence boundaries and add 10 to 25% overlap", "grade": "Strong", "text": "Facts on chunk boundaries stay whole in at least one chunk.", "sim": "live" }, { "name": "Switch to a bigger generator model", "grade": "Weak", "text": "The generator never saw the number: retrieval handed it a broken chunk." }] }, { "q": "You want to try a better embedding model. What must happen to the index?", "option": [{ "name": "Embed new documents with the new model, keep old vectors", "grade": "Weak", "text": "Old and new vectors are in different spaces; searches mix incomparable numbers." }, { "name": "Re-embed every chunk into a new index, then switch questions and index together", "grade": "Strong", "text": "Same model for chunks and questions, always.", "sim": "live" }] }], "tradeoffs": [{ "choice": "Chunk size", "pick": "A few hundred tokens, at sentences", "over": "Whole pages", "why": "Sharper matches and shorter prompts; overlap and structure keep facts whole." }, { "choice": "Pipeline", "pick": "Queue + independent workers", "over": "One script that does everything", "why": "Chunkers and GPUs scale separately, retries are per chunk, and changes flow in continuously." }], "related": [], "interview": { "intro": "Every RAG design starts with ingestion. Show the pipeline, the chunk choice and the cost.", "when": ["Any question-answering or search over documents.", "Asked how the index stays up to date.", "Asked about embedding cost or GPU needs."], "say": [{ "weak": "We embed the documents.", "strong": "Changes go onto a queue; workers cut 400-token chunks at sentences with 50 tokens of overlap, and an encoder on L4s embeds about 344 chunks a second per GPU, so the 1.7 million chunks take about 1.4 GPU-hours." }, { "weak": "We store the vectors.", "strong": "Each vector is stored with its chunk text, title, link and access list, so answers cite sources and users only retrieve what they may see." }], "traps": ["One vector per whole document.", "No overlap, so facts on boundaries are lost.", "Mixing vectors from two embedding models.", "Forgetting access rules: retrieval can leak documents a user may not read."] }, "check": [{ "q": "Why cut documents into chunks?", "options": ["To save disk", "Models read limited tokens, and one vector per file blurs its topics together", "Vector stores require it"], "answer": 1, "why": "Chunks give sharp matches and short prompts." }, { "q": "What does overlap between chunks buy?", "options": ["Fewer chunks", "Facts that sit on a boundary stay whole in one chunk", "Faster embedding"], "answer": 1, "why": "It costs a few more chunks." }, { "q": "Questions and documents are embedded with different models. What happens?", "options": ["Nothing", "Searches compare vectors from different spaces and return poor matches", "It is faster"], "answer": 1, "why": "Always embed both with the same model." }, { "q": "Roughly how long does a base encoder on one L4 take to embed 1.7 million 400-token chunks?", "options": ["About a minute", "About 1.4 hours", "About a week"], "answer": 1, "why": "686M tokens ÷ about 137,500 tokens a second." }] }, "sim": [{ "id": "live", "title": "Cutting up a library, live", "live": "chunking-embeddings", "intro": "There are 200,000 documents in your company, and people want to ask them questions. A search by meaning needs each text as a list of numbers. So you give every document to an encoder, and put the lists into a store. What should one list stand for?", "outro": "Pieces of a sensible size, a little said twice, and one encoder for both sides. Now you are the one with the scissors.", "step": [{ "from": "docs", "to": "queue", "msg": "In one piece", "kind": "how it works", "t": "One list for a whole document", "say": "The travel rules go into the encoder **as they are**, and out comes one list of numbers. It has to stand for everything: flights, taxis, food, and one sentence on hotels in London. So it stands for a bit of everything.", "idea": "Mix all the paints, and you get brown.", "panel": "whole" }, { "from": "docs", "to": "queue", "msg": "Hardly found", "kind": "problem", "t": "The answer is a tenth of the text", "say": "Now Ann asks for the hotel price in London. Her question is about one thing, and **the list is about ten**. So it does not lie near. And if it is found after all, the model has to read the whole document for one sentence.", "idea": "The needle is in there. So is the hay.", "set": { "ask": 1 }, "panel": "whole" }, { "from": "docs", "to": "queue", "msg": "Scissors", "kind": "insight", "t": "Cut it into pieces of one topic", "say": "You cut each document **into pieces**, and each piece gets a list of its own. Small ones, you think, so that each is about one thing. The sample beside the board is a quarter of a real page, and it has become five pieces.", "idea": "One card, one thought.", "set": { "size": 200 }, "panel": "cut" }, { "from": "docs", "to": "queue", "msg": "Cut in two", "kind": "problem", "t": "The city here, the price there", "say": "But look where the scissors went. One piece says: hotel stays in **London** are reimbursed up to. The next one says: **£180** a night. Each has half of the answer, and half an answer helps nobody.", "idea": "Scissors do not read.", "panel": "cut" }, { "from": "docs", "to": "queue", "msg": "Say it twice", "kind": "solution", "t": "The end of one, the start of the next", "say": "Each piece now **begins with the end** of the one before, about a quarter of it. What is cut at one edge is whole in the next piece. That makes a few more pieces, and the answer is found again.", "idea": "Roof tiles overlap for the same reason.", "set": { "ov": 0.25 }, "panel": "cut" }, { "from": "docs", "to": "queue", "msg": "Four times larger", "kind": "trade-off", "t": "What if you do not cut so finely?", "say": "Large pieces cut hardly anything in two. But now the answer is only **an eighth of its piece**, so it is harder to find. And five of them make a long prompt, which you pay for with every question. Most people end up with 200 to 500 tokens.", "idea": "Too small loses the fact, too large hides it.", "set": { "size": 800 }, "panel": "size" }, { "from": "docs", "to": "queue", "msg": "Into numbers", "kind": "how it works", "t": "What the encoder gives you", "say": "You settle on **400 tokens**. For each piece the encoder writes 768 numbers. Texts that mean something similar get similar numbers, even if they share no word. One small GPU does hundreds of pieces a second.", "idea": "Meaning becomes a place on a map.", "set": { "size": 400 }, "panel": "list" }, { "from": "docs", "to": "queue", "msg": "The library", "kind": "improvement", "t": "All documents in half an hour", "say": "Now all of them: **two million pieces**. One encoder needs an hour and a half. But no piece needs another, so four encoders need a quarter of that, and it costs the same. It is little more than a dollar.", "idea": "Work that can be split costs no more when it is quick.", "set": { "n": 4, "rps": 100 }, "panel": "lib" }, { "from": "docs", "to": "queue", "msg": "A larger one?", "kind": "trade-off", "t": "Finer numbers, and more of them", "say": "A larger encoder tells **finer differences** apart. It is three times as dear, and its lists are longer, so the store grows, too. Try it with fifty questions from your own people, and look which one finds the right page.", "idea": "Do not ask which is best. Ask which is best for you.", "set": { "rps": 0.4 }, "panel": "model" }, { "from": "docs", "to": "queue", "msg": "Another encoder", "kind": "problem", "t": "Numbers of two languages", "say": "Then someone puts **a newer encoder** in for the questions, and forgets the documents. Both write 768 numbers, so there is no error. But the numbers mean something else, and Ann gets any page at all.", "idea": "Two maps, and the same grid square is another town.", "set": { "mix": 1 }, "panel": "mix" }, { "from": "docs", "to": "queue", "msg": "All together", "kind": "complete design", "t": "The complete design", "say": "Pieces of **a sensible size**, cut at the ends of sentences, with a bit said twice. Each knows where it comes from. And one encoder for the documents and the questions. If you ever change it, change it for all.", "idea": "The search can only find what you have cut well.", "set": { "mix": 0 }, "panel": "sum" }] }], "play": { "intro": "The ingestion pipeline during a big import: chunks a second flowing from the change queue through the chunkers and the embedding GPUs into the vector store. Each L4 embeds about 344 chunks of 400 tokens a second.", "rps": 300, "flow": [{ "name": "Chunk to embed", "share": 1, "path": ["queue", "chunker", "embed", "vector"] }], "node": [{ "id": "chunker", "n": 2 }, { "id": "embed", "n": 2, "max": 60, "embed": { "model": "base", "chunk": 400 } }], "goal": [{ "text": "Push the import until the **embedding service** goes past 100%.", "overload": "embed", "hold": 2 }, { "text": "Embed **3,000** chunks a second with under **1%** errors.", "rps": 3e3, "err": 1, "win": "About 9 L4s at 344 chunks a second each: the 1.7 million chunks of the library in under 10 minutes." }, { "text": "At **2,000** a second, **kill a server** and keep errors under **1%**.", "rps": 2e3, "killed": true, "err": 1 }] } } });

// src/js/14-chunking-embeddings.js
{
  let run = function(c, n, seed, keep = true) {
    const M = solve(c), z = keep ? thin(c) : 1, H = 500;
    let S = null, K = null;
    return kPlay({
      n,
      rate: c.rps / z,
      seed,
      keep,
      even: c.rps < 1,
      setup(s) {
        S = s.st("em", 1);
        K = s.st("cut", 4);
        if (keep && c.ask) for (let i = 1; i < 400; i++) s.at(i * 1700, () => s.side(function* () {
          yield ["go", "u", "app", H, "req"];
          const q = c.mix ? "em2" : "em";
          yield ["go", "app", q, H, "up"];
          yield 200;
          yield ["back", "app", q, H, "res"];
          yield ["go", "app", "v", H, "up"];
          yield ["back", "app", "v", H, c.mix ? "fail" : "res"];
          yield ["back", "u", "app", H, c.mix ? "fail" : "res"];
        }));
      },
      *make(r, s) {
        yield ["go", "docs", "cut", H, "req"];
        yield ["in", K, 400, "docs", "req"];
        yield ["all", Array.from({ length: M.cut }, (_, i) => (function* () {
          yield i * 170;
          yield ["go", "cut", "em", H, "up"];
          yield ["in", S, Math.max(30, M.sec * 1e3 / M.cut * z), "cut", "up"];
          yield ["go", "em", "v", H, "res"];
        })())];
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("docs", "blob", "Documents", ...kAt(0, -0.6), { tag: "200,000" })], G = [];
    if (c.off) return { nodes: N, edges: G };
    const M = solve(c), a = c.ask;
    N.push(kPart("cut", "worker", "Cutter", ...kAt(2.6, -0.6), { tag: c.size >= WHOLE ? "cuts nothing" : `${M.per} pieces each` }), kPart("em", "embed", c.n > 1 ? c.n + " encoders" : "Encoder", ...kAt(5.2, -0.6), Object.assign({ n: Math.min(4, c.n) }, kLoad(M.use))), kPart("v", "vector", "Store", ...kAt(7.9, -0.6), { tag: c.size >= WHOLE ? "" : kN(M.chunks) + " lists" }));
    G.push(["docs", "cut"], ["cut", "em"], ["em", "v"]);
    if (a) {
      N.push(kPart("u", "client", "Ann", ...kAt(1.4, 2.5), { small: 1 }), kPart("app", "app", "Questions", ...kAt(4.2, 2.5), { low: 1 }));
      G.push(["u", "app"], ["app", "v"], c.mix ? ["app", "em2"] : ["app", "em"]);
      if (c.mix) N.push(kPart("em2", "embed", "Another one", ...kAt(7, 3.6), { low: 1, small: 1, state: "over", tag: "other numbers" }));
    }
    return { nodes: N, edges: G };
  };
  const TOKENS = 3e3, LIB = 2e5, WHOLE = 8e3, SENT = 5;
  const base = { rps: 0.4, size: WHOLE, ov: 0, model: "base", n: 1, ask: 0, mix: 0 };
  const cut = kKeep((c) => {
    const all = AI_DOC.length, a = AI_DOC.indexOf(AI_DOC_ANS), b = a + AI_DOC_ANS.length, L = c.size >= WHOLE ? [AI_DOC] : aiChunk(AI_DOC, c.size / 4, Math.round(c.size / 4 * c.ov));
    const P = L.map((t) => {
      const s = AI_DOC.indexOf(t), e = s + t.length, x = Math.max(a, s), y = Math.min(b, e);
      return { s: s / all, e: e / all, x: x / all, y: y / all, part: Math.max(0, y - x) / (b - a), full: x === a && y === b, len: t.length };
    });
    const best = P.slice().sort((p, q) => q.part - p.part || p.len - q.len)[0];
    return { P, whole: best.full, part: best.part, focus: best.part * (b - a) / best.len };
  });
  const solve = kKeep((c) => {
    const D = cut({ size: c.size, ov: c.ov }), E = aiEmbed({ model: c.model, chunk: Math.min(c.size, TOKENS) }), fresh = c.size * (1 - c.ov), per = c.size >= WHOLE ? 1 : Math.ceil(TOKENS / fresh), sec = per * Math.min(c.size, TOKENS) / E.tokS, use = c.rps * sec / c.n;
    const chunks = c.size >= WHOLE ? LIB : Math.ceil(LIB * TOKENS / fresh), hours = LIB * sec / c.n / 3600, V = aiVector({ n: chunks, dims: E.E.dims });
    const o = { whole: D.whole, part: D.part, focus: c.mix ? 0 : D.focus, cut: D.P.length, per, E, sec, use, busy: use, chunks, hours, usd: hours * c.n * E.usdHour, V, prompt: SENT * Math.min(c.size, TOKENS), cap: c.n / sec, bad: 0 };
    return use >= 1 ? Object.assign(o, { stuck: true, come: c.rps, out: o.cap }) : o;
  });
  const thin = (c) => Math.max(1, Math.round(c.rps / 0.6));
  const like = (c, o) => solve(Object.assign({}, c, o)), size = (s) => s >= WHOLE ? "whole" : kN(s);
  const strip = (c) => kaiLanes(cut({ size: c.size, ov: c.ov }).P.map((p) => [[p.s, p.e, "s"], ...p.part > 0.02 ? [[p.x, p.y, p.full ? "k" : "r"]] : []]), 1, [["s", "a piece"], cut({ size: c.size, ov: c.ov }).whole ? ["k", "the answer"] : ["r", "a part of it"]]);
  const PANELS = {
    whole: (c, M) => ["A document in one piece", strip(c) + kRow("“£180 in London”", "one sentence") + kRow("Of the piece, that is", kPct(M.focus), "bad") + kRow("The rest", "flights, taxis, food") + kRow("The list means", "a bit of all", "bad") + kRow("To read", "the whole document", "warm")],
    cut: (c, M) => ["The travel rules, cut up", strip(c) + kRow("Pieces", String(M.cut)) + kRow("The answer is", M.whole ? "in one piece" : "cut in two", M.whole ? "good" : "bad") + kRow("The best piece has", kPct(M.part) + " of it", M.whole ? "good" : "bad") + kRow("Of that piece, it is", kPct(M.focus), M.focus > 0.3 ? "good" : "warm")],
    size: (c, M) => ["How large a piece?", kBars([200, 400, 800, WHOLE].map((s) => {
      const x = like(c, { size: s, ov: s >= WHOLE ? 0 : 0.25 });
      return [s >= WHOLE ? "Not cut" : kN(s) + " tokens", x.focus, kPct(x.focus), x.focus > 0.3 ? "good" : x.focus < 0.15 ? "bad" : "", s === c.size];
    })) + kRow("Shown", "share that answers") + kRow("Five pieces are", kN(M.prompt) + " tokens", M.prompt > 3e3 ? "bad" : "") + kRow("Too small", "cuts the fact", "warm") + kRow("Too large", "hides it", "warm")],
    list: (c, M) => ["A piece becomes a list", kRow("“Hotel stays in London…”", "") + kRow("becomes", "0.12, −0.80, 0.33 …") + kRow("How many numbers", kN(M.E.E.dims)) + kRow("It takes up", kN(M.V.vecBytes) + " bytes") + kRow("Near in sense", "near in numbers", "good") + kRow("An encoder does", kN(M.E.chunkS) + " a second", "good")],
    lib: (c, M) => ["The whole library", kRow("Documents", kN(LIB)) + kRow("Pieces", kN(M.chunks)) + kBars([1, 4, 16].map((n) => {
      const x = like(c, { n });
      return [n + (n > 1 ? " encoders" : " encoder"), x.hours, kaiSec(x.hours * 3600), "", n === c.n];
    })) + kRow("It costs", kaiUsd(M.usd), "good") + kRow("The store needs", kaiGb(M.V.bytes))],
    model: (c) => ["How large an encoder?", kBars(["small", "base", "large"].map((m) => {
      const x = like(c, { model: m });
      return [`${kN(AI_ENCODERS[m].dims)} numbers`, x.usd, kaiUsd(x.usd), m === "large" ? "bad" : "", c.model === m];
    })) + kRow("Shown", "the whole library") + kRow("More numbers", "finer meaning", "good") + kRow("And", "a larger store", "warm") + kRow("A test with", "your own questions")],
    mix: (c, M) => ["Two encoders, two languages", kRow("Documents", "the base encoder") + kRow("Questions", c.mix ? "another one" : "the base encoder", c.mix ? "bad" : "good") + kRow("Number 1 means", c.mix ? "two things" : "the same", c.mix ? "bad" : "good") + kRow("The nearest is", c.mix ? "any page at all" : "the right one", c.mix ? "bad" : "good") + kRow("An error", "is not shown", c.mix ? "bad" : "")],
    card: (c) => ["On each piece", kRow("The text", "Hotel stays in…") + kRow("From", "Travel rules") + kRow("Part", "5, Hotels") + kRow("Link", "to the page", "good") + kRow("May be read by", "all staff") + kRow("Cut at", "ends of sentences", "good")],
    sum: (c, M) => ["The whole design", kRow("Pieces of", kN(c.size) + " tokens") + kRow("Said again", kPct(c.ov)) + kRow("The answer", M.whole ? "in one piece" : "cut in two", "good") + kRow("Pieces", kN(M.chunks)) + kRow("Ready after", kaiSec(M.hours * 3600), "good") + kRow("For", kaiUsd(M.usd), "good") + kRow("One encoder", c.mix ? "no" : "for both", "good")]
  };
  SD_LIVE["chunking-embeddings"] = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    slow: 1,
    thin,
    legend: [["up", "a piece"]],
    warm: () => 9e3,
    cards: (c, M) => [{ k: "part", t: "The answer is", v: M.part, fmt: (v) => v > 0.999 ? "whole" : "cut in two", tone: M.whole ? "good" : "bad" }, { k: "focus", t: "Share of its piece", v: M.focus, fmt: (v) => v ? kPct(v) : "lost", tone: M.focus > 0.3 ? "good" : M.focus > 0.2 ? "warm" : "bad" }, { k: "prompt", t: "Five pieces", v: M.prompt, fmt: (v) => kN(v) + " tok.", tone: M.prompt > 3e3 ? "bad" : "" }, { k: "hours", t: "The library", v: M.hours, fmt: (v) => kaiSec(v * 3600), tone: "" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["size", "Tokens in a piece", size], ["ov", "Said again in the next", kPct], ["rps", "Documents a second", (v) => v < 1 ? v.toFixed(1) : kN(v)], ["model", "The encoder is", (v) => v === "base" ? "middle-sized" : v], ["n", "Encoders", kN], ["ask", "People", (v) => v ? "ask questions" : "do not ask yet"], ["mix", "Questions use", (v) => v ? "another encoder" : "the same encoder"]], [["Of its piece, the answer is", (M) => M.focus, (v) => v ? kPct(v) : "lost", false], ["Five pieces", (M) => M.prompt, (v) => kN(v) + " tokens", true], ["Encoders", (M) => M.use, (v) => kPct(v) + " busy", true]]),
    operate: {
      start: { rps: 10, size: 200, ask: 1 },
      rps: [1, 300],
      rate: "New documents",
      panels: [["cut", "The pieces"], ["size", "The size"], ["lib", "The library"], ["model", "The encoder"]],
      counts: [{ k: "n", t: "Encoders", most: 16 }],
      segs: [{ k: "size", t: "Tokens in a piece", o: [[200, "200"], [400, "400"], [800, "800"], [WHOLE, "Not cut"]] }, { k: "ov", t: "Said again", when: (S) => S.size < WHOLE, o: [[0, "Nothing"], [0.25, "A quarter"]] }, { k: "model", t: "The encoder", o: [["small", "Small"], ["base", "Middle"], ["large", "Large"]] }, { k: "mix", t: "Questions use", o: [[0, "The same one"], [1, "Another one"]] }],
      why(c, M) {
        if (M.stuck) return `${kN(c.rps)} documents a second are ${kN(c.rps * M.per)} pieces, and ${c.n > 1 ? c.n + " encoders manage" : "the encoder manages"} ${kN(M.cap * M.per)}. **The line grows**, and new pages cannot be found yet.`;
        if (c.mix) return `The pages and the questions are turned into numbers by **two encoders**. The numbers do not mean the same, so what lies near is there by chance.`;
        if (!M.whole) return `Your answer is **cut in two**. The best piece has ${kPct(M.part)} of it, so either the city is missing or the price.`;
        return `The answer is in one piece, and it is **${kPct(M.focus)}** of it. Five such pieces are ${kN(M.prompt)} tokens. The library makes ${kN(M.chunks)} pieces and is ready after ${kaiSec(M.hours * 3600)}.`;
      },
      goals: [
        { text: "Get the answer **into one piece**, and at least **a third** of it.", test: (c, M) => M.whole && M.focus > 0.33 && !M.stuck && !c.mix, win: "What one piece cuts off, the next one says again." },
        { text: "Keep up with **100 new documents** a second.", test: (c, M) => c.rps >= 98 && M.whole && !M.stuck && !c.mix, win: "Every piece stands alone, so more encoders simply share them." },
        { text: "Read the **whole library** in under **10 minutes**.", test: (c, M) => M.hours < 1 / 6 && M.whole && !M.stuck && !c.mix, win: "More encoders, or a smaller one. The bill is the same or less." }
      ]
    }
  };
}
