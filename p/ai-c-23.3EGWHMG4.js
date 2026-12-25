import {
  kaiEach,
  kaiLoad,
  kaiPer,
  kaiSec,
  kaiStops,
  kaiUsd
} from "./c.6LWOTPDQ.js";
import "./c.ASKIWGRQ.js";
import {
  AI_QUERY_TOKENS,
  SD_LIVE,
  aiEmbed,
  aiRerank,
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
  kRow
} from "./c.ZRJI6443.js";
import {
  SD_CONCEPTS
} from "./c.FO75J3R7.js";
import "./c.MDPNK7B2.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.ai.heavy.23.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "rag-path": { "learn": { "idea": ["A RAG answer runs: **embed** the question, **search** the nearest chunks (filtered to what the user may read), **rerank** them with a model that reads each chunk with the question, **build a prompt** with instructions and the best few, and **generate** a cited answer, streaming it back.", "Every chunk in the prompt is prefill work and KV cache on the generator for every question. The **context budget** (how many chunks of what size) is therefore a latency and cost decision: 20 chunks instead of 5 costs about 3.3 times as much. A good reranker lets you send few chunks.", 'Trust comes from the design: filter by permission before the prompt, require numbered citations the app can verify, and say "I could not find this" when retrieval scores are low.'], "flow_title": "One RAG answer", "flow": [{ "t": "Embed + search", "d": "about 6 ms, filtered by access" }, { "t": "Rerank", "d": "50 → 5, about 160 ms on an L4" }, { "t": "Prompt", "d": "fixed instructions first, then chunks" }, { "t": "Generate", "d": "cite sources, or say it is not there" }], "key": [{ "term": "RAG", "means": "Retrieval-augmented generation: answering from retrieved document chunks." }, { "term": "Reranker", "means": "A cross-encoder that scores each question-chunk pair; slower than vector search and more accurate." }, { "term": "Context budget", "means": "How many prompt tokens you spend on retrieved text." }, { "term": "Grounding", "means": "Making the answer follow and cite the retrieved sources." }, { "term": "Permission filter", "means": "Restricting retrieval to chunks the asking user may read." }], "numbers": ["Embed a question: about **5 ms**. Search: about **1 ms**.", "Rerank 50 chunks of 400 tokens: about **21,500** tokens, **161 ms**, about **6.4** questions a second per L4.", "8B on an H100 with 5 chunks (2,330 prompt tokens): first token about **125 ms**, about **11.7** answers a second, about **$0.00016** each.", "With 20 chunks (8,330 tokens): about **297 ms** and **$0.00082** per answer."], "how_intro": "The chapters on the left, explained. Press Watch it to replay one.", "how": [{ "title": "The path", "text": ["Embed, search with permissions, rerank, prompt, generate.", "Search is milliseconds; the GPUs take the time."], "sim": "live" }, { "title": "The budget", "text": ["Each chunk costs prefill and cache on every question.", "Rerank, then send few chunks."], "sim": "live" }, { "title": "Grounded", "text": ["Cite numbered sources the app can check.", 'Say "not found" when retrieval is weak.'], "sim": "live" }], "choose": [{ "q": "Answers sometimes miss facts that were in the 6th to 20th nearest chunks. What do you do?", "option": [{ "name": "Retrieve 50, rerank, and keep the best 5", "grade": "Strong", "text": "Better ordering, same short prompt.", "sim": "live" }, { "name": "Put all 20 chunks into every prompt", "grade": "Weak", "text": "About 3.3 times the GPU cost and 2.5 times the wait, for every question." }] }, { "q": "Where do you enforce who may see which document?", "option": [{ "name": "As a filter in the vector search, from each chunk's access list", "grade": "Strong", "text": "Forbidden text never reaches the prompt.", "sim": "live" }, { "name": "In the instructions: tell the model not to reveal private documents", "grade": "Weak", "text": "Instructions are not access control; text in the prompt can come out." }] }], "tradeoffs": [{ "choice": "Context", "pick": "Rerank 50, send 5", "over": "Send 20 unranked", "why": "Similar answer quality for about a third of the generator cost and wait." }, { "choice": "Access control", "pick": "Filter at retrieval", "over": "Ask the model to keep secrets", "why": "What is never retrieved cannot leak." }, { "choice": "Weak retrieval", "pick": "Say it was not found", "over": "Answer anyway", "why": `A wrong confident answer costs more trust than a plain "I don't know".` }], "related": [], "interview": { "intro": "Walk the RAG path out loud with a latency budget, then talk about cost, permissions and grounding.", "when": ["Chat over documents, support bots, internal search.", "Asked where the time goes in an AI answer.", "Asked how to stop hallucinations or data leaks."], "say": [{ "weak": "We find relevant documents and give them to the LLM.", "strong": "Embed (5 ms), HNSW search with an access filter (1 ms), rerank 50 to 5 on an L4 (about 160 ms), then the 8B model reads 2,330 tokens and streams: first token at about 290 ms." }, { "weak": "We tell the model not to make things up.", "strong": 'It answers only from numbered sources, the app checks each citation, and a low rerank score returns "not found" instead of a guess.' }], "traps": ["Stuffing many chunks into the prompt instead of reranking.", "Access control in the prompt instead of the search.", 'No answer for "the documents do not say".', "Forgetting the generator dominates cost and latency."] }, "check": [{ "q": "Which step of a RAG answer usually takes the longest before the first token?", "options": ["The vector search", "Reranking and the generator's prefill", "Embedding the question"], "answer": 1, "why": "Search is about a millisecond; the GPU models take hundreds." }, { "q": "Why does sending 20 chunks instead of 5 cost more?", "options": ["Vector search is slower", "The generator must prefill and cache every chunk's tokens for every question", "Citations get longer"], "answer": 1, "why": "Prompt tokens are GPU work." }, { "q": "Where should document permissions be enforced?", "options": ["In the model's instructions", "As a filter when retrieving chunks", "After the answer is written"], "answer": 1, "why": "Forbidden text must never reach the prompt." }, { "q": "Retrieval found nothing close. What should the answer be?", "options": ["The model's best guess", "That the documents do not cover it, with where it looked", "An error page"], "answer": 1, "why": 'Honest "not found" keeps trust.' }] }, "sim": [{ "id": "live", "title": "The right page on the table, live", "live": "rag-path", "intro": "You put a model into your company's chat. It writes beautifully, and it knows a great deal. Then Ann asks how much she may spend on a hotel in London, and it answers at once, politely, and wrongly. It has never seen your travel rules.", "outro": "Look it up, read closely, send little, check who asks, and name the page. Now the whole company asks. Keep it quick.", "step": [{ "from": "users", "to": "app", "msg": "Never read", "kind": "problem", "t": "A confident answer that is wrong", "say": "Ann asks: **how much can I spend on a hotel in London?** The model has read half the internet, but not your travel rules. So it says what sounds likely: about £250. The rules say £180. And it sounds just as sure as always.", "idea": "It does not lie. It does not know that it does not know.", "panel": "know" }, { "from": "users", "to": "app", "msg": "Open book", "kind": "insight", "t": "Put the pages into the question", "say": "You need not teach it your rules. You can **put the right pages in front of it**, together with the question, and say: answer from these. It is an exam with the book open. The model stays as it is, and when the rules change tomorrow, you change the page.", "idea": "The trick is to find the page.", "set": { "find": 1 }, "panel": "open" }, { "from": "users", "to": "app", "msg": "Look it up", "kind": "how it works", "t": "The nearest pages in a few milliseconds", "say": "The encoder turns the question into **a list of numbers** that stands for its meaning. All your pages have been turned into such lists before. The store gives back the five that lie nearest. That takes 6 milliseconds, and the model starts to read.", "idea": "Finding costs almost nothing.", "panel": "find" }, { "from": "users", "to": "app", "msg": "Seventh place", "kind": "problem", "t": "The right page was not among them", "say": "But near is not always right. Three times out of ten, **the right page is not among the five**. It was in seventh place, behind a page on hotels in Leeds. So the model gets five wrong pages, and answers from those.", "idea": "The best writer cannot use a page that is not there.", "panel": "miss" }, { "from": "users", "to": "app", "msg": "Send more", "kind": "problem", "t": "Twenty pages, and everything gets dear", "say": "So you simply send twenty pages. Now the right one is there more often. But **the model has to read them all**, for every single question. The first token takes three times as long, and an answer costs more than three times as much.", "idea": "Bringing the whole shelf is not finding the book.", "set": { "k": 20 }, "panel": "more" }, { "from": "users", "to": "app", "msg": "Look closely", "kind": "solution", "t": "Find fifty, pick five", "say": "Do it in two steps. The store finds **fifty pages**, quickly and roughly. Then a small model reads each of them together with the question, and picks the best five. The right page is there even more often, and an answer costs a third of what it did.", "idea": "First a wide net, then a careful hand.", "set": { "k": 5, "rr": 1 }, "panel": "rank" }, { "from": "users", "to": "app", "msg": "Ben's pay", "kind": "problem", "t": "The store finds everything", "say": "Then Ann asks: what does Ben earn? And the store finds **Ben's pay slip**, because that is the nearest page. The model gets it, and answers politely. Nobody has broken in. You have put all pages into one store, and nobody asked who may read them.", "idea": "A good memory with no manners.", "panel": "may" }, { "from": "users", "to": "app", "msg": "Who asks?", "kind": "solution", "t": "Only what Ann may read", "say": "Now each page carries **a list of who may read it**, and the search looks only among the pages that Ann may see. It has to happen there. What has once been in the prompt can end up in the answer, whatever you tell the model.", "idea": "What it never gets, it cannot tell.", "set": { "may": 1 }, "panel": "may" }, { "from": "users", "to": "app", "msg": "Say where from", "kind": "solution", "t": "The page beside the answer", "say": "The model has to **name the page** for each thing it says. Ann can click on it and read it herself. And if there is nothing in the pages, it says: I could not find this. That is not a failure. It is the most useful thing it can say.", "idea": "An answer you can check is worth two that you cannot.", "set": { "cite": 1 }, "panel": "cite" }, { "from": "users", "to": "app", "msg": "Where the time goes", "kind": "trade-off", "t": "A quarter of a second, spent on purpose", "say": "The careful look takes **more time than all the rest**. It is worth it here, because it saves the large model a lot of reading. If you need to be quicker, look at fewer pages, or leave it out where the first search is good enough.", "idea": "Spend time where it finds the right page.", "panel": "time" }, { "from": "users", "to": "app", "msg": "All together", "kind": "complete design", "t": "The complete design", "say": "Ann asks. The encoder, the store, the close reader, and then the model, **each with one small job**. She may see all the pages it used, and none that she may not. The first token is there in less than a third of a second.", "idea": "The model writes. Your pages know.", "set": { "rps": 5, "rs": 2 }, "panel": "sum" }] }], "play": { "intro": "The full RAG path at the evening peak. Every question is embedded, searched, reranked (50 chunks) and answered by the 8B model with 5 chunks in the prompt. Capacities come from this module's models. Which part needs the most servers?", "rps": 50, "flow": [{ "name": "Question", "share": 1, "path": ["users", "app", "embed", "vector", "rerank", "gpu"] }], "node": [{ "id": "app", "n": 2 }, { "id": "embed", "n": 1, "embed": { "model": "base" } }, { "id": "vector", "n": 2, "vec": { "n": 1714286, "dims": 768 } }, { "id": "rerank", "n": 10, "max": 80, "rerank": { "top": 50, "chunk": 400 } }, { "id": "gpu", "n": 8, "max": 80, "serve": { "gpu": "h100", "model": "8b", "prompt": 2330, "output": 300 } }], "goal": [{ "text": "Push traffic until the **reranker** goes past 100%.", "overload": "rerank", "hold": 2 }, { "text": "Answer **200** questions a second with under **1%** errors.", "rps": 200, "err": 1, "win": "About 32 L4 rerankers and 22 H100 generators: the GPUs are the system; search is a rounding error." }, { "text": "At **150** a second, **kill a server** and keep errors under **1%**.", "rps": 150, "killed": true, "err": 1 }] } } });

// src/js/14-rag-path.js
{
  let run = function(c, n, seed, keep = true) {
    const M = solve(c), z = keep ? thin(c) : 1;
    return kaiStops({
      n,
      rate: c.rps / z,
      seed,
      keep,
      even: c.rps < 1,
      front: ["u", "app"],
      seats: { rr: c.rs, gpu: M.ug >= 1 ? Math.max(3, Math.round(M.S.batch * c.n / z)) : 1e6 },
      stops: (s, r) => {
        const miss = c.find && s.R() > M.got;
        if (miss && !c.cite) r.end = "wait";
        return [...c.find ? [["em", M.embed], ["v", M.search]] : [], ...c.find && c.rr ? [["rr", R.ms / 1e3 * z]] : [], ["gpu", M.gen, miss ? 0 : 5]];
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", c.rps < 1 ? "Ann" : "Everybody", ...kAt(0, 0.2))], E1 = [];
    if (c.off) return { nodes: N, edges: E1 };
    const M = solve(c);
    N.push(kPart("app", "app", tight ? "Service" : "Question service", ...kAt(3.1, 0.2), { tag: c.may && c.find ? "knows who asks" : "" }), kPart("gpu", "gpu", c.n > 1 ? c.n + " GPUs" : "The model", ...kAt(c.find ? 5.2 : 6.4, c.find ? 2.9 : 0.2), Object.assign({ n: Math.min(3, c.n) }, kLoad(M.ug))));
    E1.push(["u", "app"], ["app", "gpu"]);
    if (c.find) {
      N.push(kPart("em", "embed", "Encoder", ...kAt(3.5, -2.5), { small: 1 }), kPart("v", "vector", tight ? "Pages" : "Your pages", ...kAt(6.6, -2.1), { tag: c.may ? "only hers" : "1.7M pages" }));
      E1.push(["app", "em"], ["app", "v"]);
    }
    if (c.find && c.rr) {
      N.push(kPart("rr", "embed", c.rs > 1 ? c.rs + " readers" : "Close reader", ...kAt(7.6, 0.7), Object.assign({ n: Math.min(3, c.rs) }, kLoad(M.ur))));
      E1.push(["app", "rr"]);
    }
    return { nodes: N, edges: E1 };
  };
  const TOP = 50, CHUNK = 400, RULES = 300, O = 250, NET = 0.02, PAGES = 17e5;
  const near = (r) => 1 - 0.3 * Math.pow(5 / r, 0.8), PICK = 0.97, ASKED = 0.1;
  const base = { rps: 0.25, find: 0, k: 5, rr: 0, may: 0, cite: 0, rs: 1, n: 1 };
  const E = aiEmbed({}), V = aiVector({ n: PAGES }), R = aiRerank({ top: TOP, chunk: CHUNK });
  const solve = kKeep((c) => {
    const prompt = RULES + AI_QUERY_TOKENS + (c.find ? c.k * CHUNK : 0), L = kaiLoad({ rps: c.rps, n: c.n, prompt, output: O }), ur = c.find && c.rr ? c.rps / R.qps / c.rs : 0;
    const line = ur < 1 ? ur / (1 - ur) / 2 / R.qps / c.rs : Infinity, embed = c.find ? E.queryMs / 1e3 : 0, search = c.find ? V.ms / 1e3 : 0, rank = c.find && c.rr ? R.ms / 1e3 + line : 0;
    const got = !c.find ? 0 : c.rr ? near(TOP) * PICK : near(c.k), each = kaiEach(L.S) + (c.find && c.rr ? R.usdHour / 3600 / R.qps : 0), use = Math.max(L.use, ur);
    const o = { S: L.S, prompt, embed, search, rank, read: L.first, ur, ug: L.use, use, busy: use, got, each, words: L.words, gen: L.gen, bad: 0, leak: c.find && !c.may ? 1 : 0 };
    return use >= 1 ? Object.assign(o, { stuck: true, come: c.rps, out: Math.min(L.S.rps * c.n, c.find && c.rr ? R.qps * c.rs : Infinity), first: NaN }) : Object.assign(o, { first: NET + embed + search + rank + L.first });
  });
  const thin = (c) => Math.max(1, Math.round(c.rps / 4));
  const like = (c, o) => solve(Object.assign({}, c, o));
  const PANELS = {
    know: (c, M) => ["What the model knows", kRow("Has read", "much of the internet") + kRow("Your travel rules", "never", "bad") + kRow("It says", "“about £250 a night”", "bad") + kRow("Right would be", "£180") + kRow("It sounds", "just as sure", "warm")],
    open: (c, M) => ["What the model gets", kBars([["Rules", RULES, kN(RULES)], ["The question", AI_QUERY_TOKENS, String(AI_QUERY_TOKENS)], [`${c.k} pages`, c.k * CHUNK, kN(c.k * CHUNK), "good"]]) + kRow("All tokens", kN(M.prompt)) + kRow("It answers from", "the pages", "good") + kRow("The model itself", "stays as it is")],
    find: (c, M) => ["How is a page found?", kRow("Question", "becomes 768 numbers") + kRow("That takes", kaiSec(M.embed)) + kRow("Pages in the store", kN(PAGES)) + kRow("The nearest " + c.k, "in " + kaiSec(M.search), "good") + kRow("First token", kaiSec(M.first), "good")],
    miss: (c, M) => ["Is the right page there?", kBars([[`Nearest 5`, near(5), kPct(near(5)), "bad", c.k === 5 && !c.rr], ["Nearest 20", near(20), kPct(near(20)), "", c.k === 20 && !c.rr], ["Nearest 50", near(50), kPct(near(50)), "good"]]) + kRow("Near is", "not always right", "warm") + kRow("Page is missing", kPct(1 - M.got) + " of the time", M.got < 0.8 ? "bad" : "")],
    more: (c, M) => {
      const a = like(c, { k: 5, rr: 0 }), b = like(c, { k: 20, rr: 0 });
      return ["More pages", kRow("Prompt", `${kN(a.prompt)} → ${kN(b.prompt)}`) + kBars([["Read 5", a.read, kaiSec(a.read), "good"], ["Read 20", b.read, kaiSec(b.read), "bad"]]) + kBars([["5 cost", a.each, kaiUsd(a.each), "good"], ["20 cost", b.each, kaiUsd(b.each), "bad"]])];
    },
    rank: (c, M) => {
      const b = like(c, { k: 20, rr: 0 });
      return ["Look closely, send few", kRow("It reads", "50 pages") + kRow("Each together with", "the question") + kRow("In", kaiSec(R.ms / 1e3)) + kRow("Right page is there", `${kPct(b.got)} → ${kPct(M.got)}`, "good") + kBars([["20 pages", b.each, kaiUsd(b.each), "bad", !c.rr], ["Best 5 of 50", M.each, kaiUsd(M.each), "good", !!c.rr]])];
    },
    may: (c) => ["Who may read what?", kRow("“What does Ben earn?”", "") + kRow("Asked by", "Ann") + kRow("The nearest page", "Ben’s pay slip", c.may ? "" : "bad") + kRow("It is found", c.may ? "no" : "yes", c.may ? "good" : "bad") + kRow("The model is told", c.may ? "nothing of it" : "all of it", c.may ? "good" : "bad") + kRow("A filter after that", "is too late", "warm")],
    cite: (c, M) => ["The answer", kRow("“Up to £180 a night", "") + kRow("with breakfast [1]”", "") + kRow("[1]", "Travel rules, page 5", "good") + kRow("No page has it", kPct(ASKED + (1 - ASKED) * (1 - M.got))) + kRow("Then it says", c.cite ? "“not found”" : "something", c.cite ? "good" : "bad") + kRow("You can", "look it up", "good")],
    time: (c, M) => ["Until the first token", kBars([["On the way", NET, kaiSec(NET)], ["Numbers", M.embed, kaiSec(M.embed)], ["Search", M.search, kaiSec(M.search)], ["Look closely", M.rank, kaiSec(M.rank), "bad"], ["Read it all", M.read, kaiSec(M.read), "warm"]]) + kRow("Together", kaiSec(M.first), "good")],
    busy: (c, M) => ["How many can ask?", kRow("Questions", kaiPer(c.rps)) + kRow("One close reader", R.qps.toFixed(1) + "/s") + kRow("There are", String(c.rs), M.ur >= 1 ? "bad" : "") + kRow("One GPU server", M.S.rps.toFixed(1) + "/s") + kRow("There are", String(c.n), M.ug >= 1 ? "bad" : "") + kRow("An answer costs", kaiUsd(M.each))],
    sum: (c, M) => ["The whole design", kRow("First token", kaiSec(M.first), "good") + kRow("Right page is there", kPct(M.got), "good") + kRow("Pages in the prompt", String(c.k)) + kRow("An answer costs", kaiUsd(M.each), "good") + kRow("Others’ pages", c.may ? "never found" : "can leak", c.may ? "good" : "bad") + kRow("Not there?", c.cite ? "It says so" : "It invents", c.cite ? "good" : "bad")]
  };
  SD_LIVE["rag-path"] = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    slow: 1,
    thin,
    legend: [["up", "asks a part"], ["wait", "without the right page"]],
    warm: () => 9e3,
    cards: (c, M) => [{ k: "got", t: "The right page is there", v: M.got, fmt: (v) => v ? kPct(v) : "never", tone: M.got > 0.9 ? "good" : M.got > 0.8 ? "warm" : "bad" }, { k: "first", t: "First token after", v: M.first, fmt: (v) => isFinite(v) ? kaiSec(v) : "never", tone: !isFinite(M.first) || M.first > 0.6 ? "bad" : M.first > 0.45 ? "warm" : "good" }, { k: "prompt", t: "Tokens to read", v: M.prompt, fmt: kN, tone: M.prompt > 5e3 ? "warm" : "" }, { k: "each", t: "An answer costs", v: M.each, fmt: kaiUsd, tone: M.each > 4e-4 ? "bad" : "" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Questions", kaiPer], ["find", "Your pages", (v) => v ? "are looked up" : "are not used"], ["k", "Pages in the prompt", kN], ["rr", "A close reader", (v) => v ? "picks the best" : "is not there"], ["may", "It finds", (v) => v ? "only what you may read" : "everything"], ["cite", "An answer", (v) => v ? "names its page" : "stands alone"], ["rs", "Close readers", kN], ["n", "GPU servers", kN]], [["The right page is there", (M) => M.got, (v) => v ? kPct(v) : "never", false], ["First token", (M) => M.stuck ? null : M.first, kaiSec, true], ["An answer costs", (M) => M.each, kaiUsd, true]]),
    operate: {
      start: { rps: 3, find: 1, may: 1, cite: 1 },
      rps: [1, 50],
      rate: "Questions",
      panels: [["miss", "The right page"], ["time", "The time"], ["more", "The price"], ["busy", "The machines"]],
      counts: [{ k: "rs", t: "Close readers", most: 10, when: (S) => !!S.rr }, { k: "n", t: "GPU servers", most: 8 }],
      segs: [{ k: "find", t: "Your pages", o: [[0, "Not used"], [1, "Looked up"]] }, { k: "k", t: "Pages in the prompt", when: (S) => !!S.find, o: [[5, "5"], [10, "10"], [20, "20"]] }, { k: "rr", t: "A close reader", when: (S) => !!S.find, o: [[0, "No"], [1, "Picks the best"]] }, { k: "may", t: "It finds", when: (S) => !!S.find, o: [[0, "Everything"], [1, "What you may read"]] }],
      why(c, M) {
        if (!c.find) return `The model reads ${kN(M.prompt)} tokens and **none of your pages**. It is quick and cheap, and it does not know your rules.`;
        if (M.stuck) return M.ur >= 1 ? `A close reader manages ${R.qps.toFixed(1)} questions a second, because it reads ${kN(R.tokens)} tokens for each. ${kaiPer(c.rps)} come, so **a line grows** in front of ${c.rs > 1 ? "them" : "it"}.` : `With ${c.k} pages in the prompt, a GPU server manages ${M.S.rps.toFixed(1)} questions a second. ${kaiPer(c.rps)} come, and **${c.n}** ${c.n > 1 ? "are" : "is"} not enough.`;
        if (!c.may) return `It finds the right page ${kPct(M.got)} of the time. But it also finds pages that this person **must not read**.`;
        return `${c.rr ? `50 pages are found, a closer look picks the best ${c.k}` : `The nearest ${c.k} pages go into the prompt`}. The right one is there **${kPct(M.got)}** of the time, the first token comes after ${kaiSec(M.first)}, and an answer costs ${kaiUsd(M.each)}.`;
      },
      goals: [
        { text: "Have the **right page** there at least **9 times out of 10**.", test: (c, M) => M.got >= 0.895 && c.may && !M.stuck, win: "Send more pages, or choose them better." },
        { text: "The same, but an answer costs **under 0.03 ¢**.", test: (c, M) => M.got >= 0.895 && M.each < 3e-4 && c.may && !M.stuck, win: "Reading closely is a small job for a small model." },
        { text: "Now **30 questions** a second, first token in **half a second**.", test: (c, M) => c.rps >= 29.4 && c.may && !M.stuck && M.got >= 0.895 && M.first < 0.5, win: "Each part needs its own number of machines." }
      ]
    }
  };
}
