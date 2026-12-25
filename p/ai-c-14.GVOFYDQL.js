import {
  AI_QUERIES,
  aiHybrid
} from "./c.Y5HVQOAR.js";
import {
  kaiPer,
  kaiStops,
  kaiUsd
} from "./c.6LWOTPDQ.js";
import "./c.IP2AQQSF.js";
import {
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
  kMs,
  kN,
  kPart,
  kPct,
  kRow
} from "./c.ZRJI6443.js";
import {
  SD_CONCEPTS
} from "./c.FO75J3R7.js";
import "./c.MDPNK7B2.js";
import "./c.RWPEW3MO.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.ai.heavy.14.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "hybrid-search": { "learn": { "idea": ["**Keyword search** (BM25) scores documents by the query's words, weighting rare words more: perfect for codes, names and exact phrases, blind to paraphrases. **Vector search** matches meaning: perfect for vague descriptions, weak on exact tokens. Real queries need both.", "**Hybrid search** runs both in parallel and merges the ranked lists with **reciprocal rank fusion** (each item scores 1 ÷ (60 + rank) per list), which needs no tuning of incompatible score scales. Filters (in stock, region, permissions) apply to both.", "A **reranker** (cross-encoder) reads the query with each candidate and scores the pair. It is the most accurate step and the most expensive, so it only sees a short list: its GPU cost grows with candidates × tokens."], "flow_title": "Hybrid retrieval", "flow": [{ "t": "Keyword", "d": "BM25 top k: exact words and codes" }, { "t": "Vector", "d": "HNSW top k: meaning" }, { "t": "Fuse", "d": "reciprocal rank fusion" }, { "t": "Rerank", "d": "cross-encoder on the shortlist" }], "key": [{ "term": "BM25", "means": "Keyword scoring: term frequency with diminishing returns, weighted by how rare the term is." }, { "term": "Reciprocal rank fusion", "means": "Merging ranked lists by summing 1 ÷ (k + rank), usually with k = 60." }, { "term": "Cross-encoder", "means": "A model that reads query and document together and outputs a relevance score." }, { "term": "Recall@3", "means": "Share of the relevant items found in the top 3 results." }, { "term": "Shortlist", "means": "The few candidates passed to the expensive reranker." }], "numbers": ["Sample of 14 products, 4 queries: relevant items in the top 3, keyword **75%**, vector **75%**, hybrid **100%** (computed in the lab).", "RRF with k = 60: first place is worth 1/61, second 1/62.", "Reranking 20 candidates of 100 tokens: about **2,600** tokens, **24 ms**, about **53** queries a second per L4.", "Reranking 50 chunks of 400 tokens: about **161 ms** and **6.4** queries a second per L4."], "how_intro": "The chapters on the left, explained. Press Watch it to replay one.", "how": [{ "title": "Meaning", "text": ["Vector search finds paraphrases keyword search cannot.", "Words differ, meanings match."], "sim": "live" }, { "title": "Exact tokens", "text": ["Codes and names need keyword search.", "Embeddings blur them."], "sim": "live" }, { "title": "Fuse and rerank", "text": ["Merge by rank, not score.", "Rerank only a shortlist."], "sim": "live" }], "choose": [{ "q": "Your RAG bot fails whenever users paste an error code. What do you add?", "option": [{ "name": "A keyword index next to the vector index, merged with reciprocal rank fusion", "grade": "Strong", "text": "Exact tokens get found; paraphrases still work.", "sim": "live" }, { "name": "A bigger embedding model", "grade": "Weak", "text": "Embeddings of any size capture meaning, not arbitrary codes." }] }, { "q": "Reranking 100 candidates is too slow. What do you change?", "option": [{ "name": "Rerank a shorter list, such as the fused top 20", "grade": "Strong", "text": "Cost grows with candidates × tokens; good fusion puts the right items near the top already.", "sim": "live" }, { "name": "Drop the reranker entirely", "grade": "Weak", "text": "Possible, but measure first: it often decides the final top 3." }] }], "tradeoffs": [{ "choice": "Retrieval", "pick": "Hybrid (BM25 + vector)", "over": "Vector only", "why": "Catches codes and names that embeddings blur." }, { "choice": "Merging", "pick": "Reciprocal rank fusion", "over": "Weighted score sums", "why": "No tuning of incompatible score scales; robust out of the box." }, { "choice": "Reranker input", "pick": "A short fused list", "over": "Everything retrieved", "why": "Its cost is per candidate token." }], "related": ["product-search"], "interview": { "intro": "Hybrid search is a strong signal of real-world experience. Explain why both indexes, how you merge, and what reranking costs.", "when": ["Product, document or code search.", "RAG over technical content with identifiers.", "Asked how to improve retrieval quality."], "say": [{ "weak": "We use vector search for relevance.", "strong": "We run BM25 and HNSW in parallel, merge with reciprocal rank fusion so codes and paraphrases both work, then rerank the top 20 with a cross-encoder, about 24 ms on an L4." }, { "weak": "We tune the weights between keyword and vector scores.", "strong": "We merge by rank, which avoids mixing scales, and measure recall@k on labelled queries before changing anything." }], "traps": ["Vector-only search for queries full of codes and names.", "Adding raw scores from different systems.", "Reranking hundreds of candidates per query.", "No labelled queries to measure changes against."] }, "check": [{ "q": "Which queries does keyword search handle better than vector search?", "options": ["Vague descriptions", "Exact codes, names and identifiers", "Translations"], "answer": 1, "why": "Rare exact tokens score highly in BM25." }, { "q": "How does reciprocal rank fusion score an item?", "options": ["Sum of raw scores", "Sum of 1 ÷ (60 + rank) over the lists it appears in", "Its best rank only"], "answer": 1, "why": "Ranks are comparable across systems." }, { "q": "Why is the reranker given only a shortlist?", "options": ["It cannot read more", "Its cost grows with every candidate it reads", "Lists must be short"], "answer": 1, "why": "A cross-encoder processes query + candidate tokens each time." }, { "q": "In the sample, which method found every relevant product in its top 3?", "options": ["Keyword", "Vector", "Hybrid"], "answer": 2, "why": "Each single method failed on a different query." }] }, "sim": [{ "id": "live", "title": "Two ways to find a flask, live", "live": "hybrid-search", "intro": "You run a small shop on the internet with fourteen things in it, and there is a box to search in. People type what comes into their heads. Some know the exact number of a part. Others want something for their coffee.", "outro": "Words for the exact, meaning for the vague, places to join them, and a close reader at the end. Now the shop is yours.", "step": [{ "from": "users", "to": "app", "msg": "By words", "kind": "how it works", "t": "Which things share your words?", "say": "Somebody types: **waterproof jacket for hiking**. The search looks for things with the same words. A rare word like “jacket” gives many points, a common one like “for” gives few. The rain jacket comes first, as it should.", "idea": "Old, quick, and very often right.", "panel": "word" }, { "from": "users", "to": "app", "msg": "Hot coffee", "kind": "problem", "t": "The flask is not there", "say": "The next one types: **keep my coffee hot on the commute**. The mug is found, because it says “hot” and “commute”. But the thermos flask is missing, and it would be perfect. In its place there is a power bank for “on the go”.", "idea": "Perfect, and nowhere to be seen.", "set": { "q": 0 }, "panel": "word" }, { "from": "users", "to": "app", "msg": "Other words", "kind": "insight", "t": "It counts letters, not sense", "say": "Look at what is written on the flask: **for hot or cold drinks**. It does not say coffee. For you that is the same thing. For a search by words it is not, because “coffee” and “drinks” are two different words.", "idea": "People do not know your words. They use their own.", "panel": "flask" }, { "from": "users", "to": "app", "msg": "By meaning", "kind": "solution", "t": "What lies near?", "say": "So you turn each thing into numbers that stand for **its meaning**, and the question, too. Coffee and hot drinks lie close together. Now the mug and the flask are the first two, though the flask does not share the word.", "idea": "This assistant understands what you want.", "set": { "how": "mean" }, "panel": "mean" }, { "from": "users", "to": "app", "msg": "TX-4471", "kind": "problem", "t": "Four chargers, and the wrong one first", "say": "Then somebody types **TX-4471 charger**. They need exactly this one. By meaning, all chargers lie close together, and the number means nothing at all. So the right one comes fifth, behind four others that do not fit.", "idea": "Understanding is no help when you need the exact one.", "set": { "q": 1 }, "panel": "code" }, { "from": "users", "to": "app", "msg": "Ask both", "kind": "solution", "t": "At the same time", "say": "Each is good at what the other cannot do. So you **ask both at once**, and join the two lists. That takes no longer than the slower of them. The right charger is now among the first three, and so is the flask.", "idea": "Two assistants, one question.", "set": { "how": "both" }, "panel": "all" }, { "from": "users", "to": "app", "msg": "How to join?", "kind": "how it works", "t": "Count the places, not the points", "say": "But one gives points like 5.3, and the other says how near, like 0.98. You **cannot add those up**. So you count only the places. First place gives a little more than second, and what is high in both lists comes to the top.", "idea": "Judges with different scales can still agree on an order.", "panel": "both" }, { "from": "users", "to": "app", "msg": "Only third", "kind": "problem", "t": "Found, but not in front", "say": "The right charger is there, but **only in third place**. Two others are high in both lists, because they are chargers, too. In a shop people look at the first one, perhaps the second. Third is nearly as bad as missing.", "idea": "Being on the list is not enough.", "panel": "both" }, { "from": "users", "to": "app", "msg": "A close reader", "kind": "solution", "t": "It looks at the best twenty", "say": "A small model now takes the best twenty and **reads each together with the question**. It sees “TX-4471” on both sides, and puts it first. For the whole shop it would be far too slow. For twenty it takes 24 milliseconds.", "idea": "First find quickly, then judge carefully.", "set": { "rr": 1 }, "panel": "rank" }, { "from": "users", "to": "app", "msg": "What does it cost?", "kind": "trade-off", "t": "The dearest part of the search", "say": "The close reader takes longer than all the rest, and **one machine does about 53 questions a second**. When two hundred come, you need five of them. If the first two searches are good enough for you, leave it out.", "idea": "Pay for order where people look.", "set": { "rps": 200, "rs": 5 }, "panel": "time" }, { "from": "users", "to": "app", "msg": "All together", "kind": "complete design", "t": "The complete design", "say": "**Words and meaning** at the same time, joined by their places, and a close reader for the best twenty. The mug, the flask, the jacket and the TX-4471 are all found, and what people want comes first.", "idea": "The shopper only sees a box that understands them.", "panel": "sum" }] }], "play": { "intro": "Hybrid search at the shop's peak: every query goes to the keyword index, the embedding service, the vector index and the reranker (top 20 products of about 100 tokens). In this playground the parts run one after another, so times add up; a real service queries both indexes in parallel.", "rps": 400, "flow": [{ "name": "Search query", "share": 1, "path": ["users", "app", "search", "embed", "vector", "rerank"] }], "node": [{ "id": "app", "n": 2 }, { "id": "search", "n": 1 }, { "id": "embed", "n": 1, "embed": { "model": "base" } }, { "id": "vector", "n": 2, "vec": { "n": 2e6, "dims": 768 } }, { "id": "rerank", "n": 10, "max": 80, "rerank": { "top": 20, "chunk": 100 } }], "goal": [{ "text": "Push traffic until the **reranker** goes past 100%.", "overload": "rerank", "hold": 2 }, { "text": "Serve **2,000** searches a second with under **1%** errors.", "rps": 2e3, "err": 1, "win": "About 50 L4 rerankers: reranking is the expensive part, so keep the shortlist short." }, { "text": "At **1,500** a second, **kill a server** and keep errors under **1%**.", "rps": 1500, "killed": true, "err": 1 }] } } });

// src/js/14-hybrid-search.js
{
  let run = function(c, n, seed, keep = true) {
    const M = solve(c), z = keep ? thin(c) : 1, w = ["kw", WORDS / 1e3, 0], m = ["v", E.queryMs / 1e3 + V.ms / 1e3, 0];
    return kaiStops({ n, rate: c.rps / z, seed, keep, look: 22, front: ["u", "app"], seats: { rr: c.rs }, stops: (s, r) => {
      r.end = M.hit < 1 ? "wait" : "res";
      return [...c.how === "both" ? [[w, m]] : c.how === "word" ? [w] : [m], ...c.rr ? [["rr", z / R.qps, 0]] : []];
    } });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", "Shoppers", ...kAt(0, 0.2))], G = [];
    if (c.off) return { nodes: N, edges: G };
    const M = solve(c), two = c.how === "both";
    N.push(kPart("app", "app", "Search", ...kAt(3, 0.2), { tag: two ? "joins two lists" : "" }));
    G.push(["u", "app"]);
    if (c.how !== "mean") {
      N.push(kPart("kw", "search", tight ? "Words" : "By words", ...kAt(6.3, two ? -2 : 0.2)));
      G.push(["app", "kw"]);
    }
    if (c.how !== "word") {
      N.push(kPart("v", "vector", tight ? "Meaning" : "By meaning", ...kAt(two ? 7.2 : 6.3, 0.2 + (two ? 0.3 : 0))));
      G.push(["app", "v"]);
    }
    if (c.rr) {
      N.push(kPart("rr", "embed", c.rs > 1 ? c.rs + " readers" : "Close reader", ...kAt(5, 2.9), Object.assign({ low: 1, n: Math.min(3, c.rs) }, kLoad(M.use))));
      G.push(["app", "rr"]);
    }
    return { nodes: N, edges: G };
  };
  const NAME = ["Travel mug", "Thermos flask", "Coffee grinder", "Hot water bottle", "Glass teapot", "Tea infuser", "Tea towels", "TX-4471 charger", "Phone charger", "Charging pad", "Car charger", "Power bank", "Rain jacket", "Hiking boots"];
  const SHORT = { 0: "mug", 1: "flask", 4: "teapot", 5: "infuser" };
  const NET = 20, WORDS = 8, TOP = 20, LONG = 100, SHOP = 1e6;
  const base = { rps: 10, q: 2, how: "word", rr: 0, rs: 1 };
  const E = aiEmbed({}), V = aiVector({ n: SHOP }), R = aiRerank({ top: TOP, chunk: LONG });
  const find = kKeep(({ q, how, rr }) => {
    const H = aiHybrid(q), top2 = H.kw[0].s, word = new Map(H.kw.map((r) => [r.i, r.s])), mean = new Map(H.vec.map((r) => [r.i, r.s])), L = how === "word" ? H.kw : how === "mean" ? H.vec : H.fused;
    const S = rr ? L.slice(0, 5).map((r) => ({ i: r.i, s: mean.get(r.i) + (word.get(r.i) || 0) / top2 })).sort((a, b) => b.s - a.s) : L, rel = H.Q.rel;
    return { H, L: S.slice(0, 5), hit: rel.filter((x) => S.slice(0, 3).some((r) => r.i === x)).length / rel.length, first: rel.includes(S[0].i) ? 1 : 0 };
  });
  const solve = kKeep((c) => {
    const F = find({ q: c.q, how: c.how, rr: c.rr }), A = AI_QUERIES.map((_, q) => find({ q, how: c.how, rr: c.rr })), sum = (k) => A.reduce((s, x) => s + x[k], 0) / A.length, use = c.rr ? c.rps / R.qps / c.rs : 0;
    const w = c.how === "mean" ? 0 : WORDS, m = c.how === "word" ? 0 : E.queryMs + V.ms, line = use < 1 ? use / (1 - use) / 2 * 1e3 / R.qps / c.rs : Infinity;
    const o = { F, hit: F.hit, first: F.first, all: sum("hit"), firsts: sum("first"), use, busy: use, w, m, look: c.rr ? R.ms + line : 0, bad: 0, machines: Math.ceil(c.rps / R.qps / 0.7), month: R.usdHour * 730 * c.rs * (c.rr ? 1 : 0) };
    return use >= 1 ? Object.assign(o, { stuck: true, come: c.rps, out: R.qps * c.rs, took: NaN }) : Object.assign(o, { took: NET + Math.max(w, m) + o.look });
  });
  const thin = (c) => Math.max(1, Math.round(c.rps / 20));
  const top = (L, rel, n = 3, f = (r) => r.s.toFixed(2)) => L.slice(0, n).map((r, i) => kRow(`${i + 1}. ${NAME[r.i]}`, f(r), rel.includes(r.i) ? "good" : "")).join("");
  const like = (c, o) => solve(Object.assign({}, c, o)), quote = (c) => `“${AI_QUERIES[c.q].q}”`;
  const PANELS = {
    word: (c, M) => {
      const F = find({ q: c.q, how: "word", rr: 0 }), Q = AI_QUERIES[c.q];
      return [quote(c), kRow("By words", "points") + top(F.L, Q.rel) + kRow("Wanted", Q.rel.map((i) => SHORT[i] || NAME[i]).join(" and ")) + kRow("In the first three", `${Q.rel.filter((x) => F.L.slice(0, 3).some((r) => r.i === x)).length} of ${Q.rel.length}`, F.hit < 1 ? "bad" : "good")];
    },
    flask: () => ["Why is the flask missing?", kRow("Asked", "coffee, hot, commute") + kRow("The mug", "hot, commute", "good") + kRow("The flask", "hot or cold drinks", "bad") + kRow("“coffee” is in", "the grinder") + kRow("It counts", "letters, not sense", "warm")],
    mean: (c, M) => {
      const F = find({ q: c.q, how: "mean", rr: 0 }), Q = AI_QUERIES[c.q];
      return [quote(c), kRow("By meaning", "how near") + top(F.L, Q.rel, 4) + kRow("Wanted", Q.rel.map((i) => SHORT[i] || NAME[i]).join(" and ")) + kRow("In the first three", `${Q.rel.filter((x) => F.L.slice(0, 3).some((r) => r.i === x)).length} of ${Q.rel.length}`, F.hit < 1 ? "bad" : "good")];
    },
    code: (c) => {
      const F = find({ q: 1, how: "mean", rr: 0 });
      return ["“TX-4471 charger”", kRow("By meaning", "how near") + top(F.L, AI_QUERIES[1].rel, 5) + kRow("It understands", "a charger", "good") + kRow("Not", "which one", "bad")];
    },
    both: (c) => {
      const H = aiHybrid(c.q), rel = H.Q.rel, pl = (L, i) => {
        const k = L.slice(0, 5).findIndex((r) => r.i === i);
        return k < 0 ? "–" : String(k + 1);
      };
      return ["Join them by their places", kRow("", "words · meaning") + H.fused.slice(0, 4).map((r) => kRow(NAME[r.i], `${pl(H.kw, r.i)} · ${pl(H.vec, r.i)}`, rel.includes(r.i) ? "good" : "")).join("") + kRow("Points", "1 ÷ (60 + place)") + kRow("High in both", "comes first", "good")];
    },
    all: (c) => ["All four questions", kBars([["word", "Words"], ["mean", "Meaning"], ["both", "Both"]].map(([k, t]) => {
      const x = like(c, { how: k, rr: 0 });
      return [t, x.all, kPct(x.all), x.all > 0.99 ? "good" : "bad", c.how === k];
    })) + kRow("Shown", "wanted, in first 3") + kRow("Words miss", "other words") + kRow("Meaning misses", "part numbers") + kRow("Together", "none is missed", "good")],
    rank: (c, M) => {
      const F = find({ q: c.q, how: "both", rr: 1 }), Q = AI_QUERIES[c.q];
      return ["Read the best closely", top(F.L, Q.rel, 3) + kRow("It reads", TOP + " things") + kRow("Each together with", "the question") + kRow("That takes", kMs(R.ms), "warm") + kRow("Wanted comes first", `${Math.round(like(c, { rr: 0 }).firsts * 4)} → ${Math.round(like(c, { rr: 1 }).firsts * 4)} of 4`, "good")];
    },
    time: (c, M) => ["How long does it take?", kBars([["Words", WORDS, kMs(WORDS)], ["Meaning", E.queryMs + V.ms, kMs(E.queryMs + V.ms)], ["Close reader", M.look, kMs(M.look), "bad"]]) + kRow("The first two", "at the same time", "good") + kRow("One reader does", Math.round(R.qps) + "/s") + kRow("Questions", kaiPer(c.rps)) + kRow("Readers", String(c.rs), M.stuck ? "bad" : "good")],
    need: (c, M) => ["Which do you need?", kRow("Names and codes", "by words") + kRow("Descriptions", "by meaning") + kRow("Real people", "both", "good") + kRow("Order matters", "a close reader") + kRow("It costs", kaiUsd(R.usdHour * 730) + " a month each", "warm")],
    sum: (c, M) => ["The whole design", kRow("Found", kPct(M.all) + " of what they want", "good") + kRow("Wanted comes first", `${Math.round(M.firsts * 4)} of 4`, "good") + kRow("It takes", kMs(M.took), "good") + kRow("Lists joined by", "their places") + kRow("Close readers", String(c.rs)) + kRow("In a month", kaiUsd(M.month))]
  };
  SD_LIVE["hybrid-search"] = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    slow: 10,
    thin,
    legend: [["up", "asks a part"], ["wait", "something is missing"]],
    warm: () => 400,
    cards: (c, M) => [{ k: "hit", t: "Wanted, in the first 3", v: M.hit, fmt: (v) => v === 1 ? "all of it" : v ? "half of it" : "nothing", tone: M.hit === 1 ? "good" : M.hit ? "warm" : "bad" }, { k: "all", t: "Over all four questions", v: M.all, fmt: kPct, tone: M.all > 0.99 ? "good" : "warm" }, { k: "first", t: "Wanted comes first", v: M.firsts, fmt: (v) => Math.round(v * 4) + " of 4", tone: M.firsts === 1 ? "good" : "" }, { k: "took", t: "It takes", v: M.took, fmt: (v) => isFinite(v) ? kMs(v) : "no limit", tone: !isFinite(M.took) || M.took > 150 ? "bad" : "good" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["q", "Somebody looks for", (v) => `“${AI_QUERIES[v].q}”`], ["how", "It searches", (v) => ({ word: "by words", mean: "by meaning", both: "in both ways" })[v]], ["rr", "A close reader", (v) => v ? "puts the best first" : "is not there"], ["rps", "Questions", kaiPer], ["rs", "Close readers", kN]], [["Wanted, in the first 3", (M) => M.hit, kPct, false], ["Over all four", (M) => M.all, kPct, false], ["It takes", (M) => M.stuck ? null : M.took, kMs, true]]),
    operate: {
      start: { rps: 20, q: 0 },
      rps: [10, 500],
      rate: "Questions",
      panels: [["word", "By words"], ["mean", "By meaning"], ["both", "Joined"], ["all", "All four"]],
      counts: [{ k: "rs", t: "Close readers", most: 12, when: (S) => !!S.rr }],
      segs: [{ k: "q", t: "Somebody looks for", o: [[0, "Hot coffee"], [1, "TX-4471"], [2, "A rain jacket"], [3, "A tea gift"]] }, { k: "how", t: "It searches", o: [["word", "By words"], ["mean", "By meaning"], ["both", "Both ways"]] }, { k: "rr", t: "A close reader", o: [[0, "No"], [1, "Puts the best first"]] }],
      why(c, M) {
        if (M.stuck) return `A close reader does ${Math.round(R.qps)} questions a second, and ${kaiPer(c.rps)} come. **A line grows** in front of ${c.rs > 1 ? `the ${c.rs} of them` : "it"}.`;
        const f = NAME[M.F.L[0].i], miss = AI_QUERIES[c.q].rel.filter((x) => !M.F.L.slice(0, 3).some((r) => r.i === x)).map((i) => NAME[i]);
        return miss.length ? `First comes “${f}”. But **${miss.join(" and ")}** ${miss.length > 1 ? "are" : "is"} not among the first three. ${c.how === "word" ? "It does not share the words of the question." : "By meaning, other things lie just as near."}` : `What the shopper wants is among the first three, and first comes **${f}**. Over all four questions, ${kPct(M.all)} of what they want is there.`;
      },
      goals: [
        { text: "Find **all** that is wanted, for **all four** questions.", test: (c, M) => M.all > 0.99 && !M.stuck, win: "One counts letters, the other understands. You need both." },
        { text: "Put something they want **in first place**, all four times.", test: (c, M) => M.firsts === 1 && M.all > 0.99 && !M.stuck, win: "Finding is one job. Putting in order is another." },
        { text: "Do that for **200 questions** a second.", test: (c, M) => c.rps >= 196 && M.firsts === 1 && M.all > 0.99 && !M.stuck, win: "Only the close reader needs more machines. The searches hardly notice." }
      ]
    }
  };
}
