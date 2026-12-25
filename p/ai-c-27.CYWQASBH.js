import {
  kaiGb,
  kaiStops,
  kaiUsd
} from "./c.6LWOTPDQ.js";
import "./c.ASKIWGRQ.js";
import {
  AI_SHARD,
  SD_LIVE,
  aiVector,
  kAt,
  kBars,
  kCurve,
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
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.ai.heavy.27.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "vector-stores": { "learn": { "idea": ["Exact nearest-neighbour search compares the query with every vector: fine for thousands, far too slow for millions. **Approximate** indexes such as **HNSW** (a layered graph of near neighbours) check about ef × M candidates instead, returning almost all of the true nearest. **Recall** measures how many; **ef** trades recall for speed.", "HNSW lives in RAM. Memory per vector = dimensions × bytes per number + graph links + metadata, so the index size decides the number of **shards**. Every query must ask every shard, so a full copy answers as many queries as one shard can.", "Traffic and failures decide the number of **copies** (replicas): at least two, then as many as the peak needs. Cheaper per-vector storage (int8, product quantization), lower ef and smaller embeddings are the levers, each measured against recall on your own questions."], "flow_title": "Sizing a vector store", "flow": [{ "t": "Bytes per vector", "d": "dims × bytes + links + metadata" }, { "t": "Shards", "d": "index size ÷ usable RAM per machine" }, { "t": "Copies", "d": "peak ÷ queries per copy, at least 2" }, { "t": "Check recall", "d": "on your questions, at the ef you pick" }], "key": [{ "term": "HNSW", "means": "Hierarchical navigable small world: a layered graph that search walks towards the query." }, { "term": "Recall@10", "means": "Share of the true 10 nearest that the approximate search returned." }, { "term": "ef", "means": "How many candidates the search keeps: higher is more accurate and slower." }, { "term": "Scalar quantization", "means": "Storing each number in 8 bits instead of 32." }, { "term": "Scatter-gather", "means": "Sending the query to every shard and merging their results." }], "numbers": ["768 float32 numbers + links + metadata: about **3.3 KB** per vector; int8: about **1 KB**.", "r7g.2xlarge (8 vCPUs, 64 GiB, $0.43 an hour): about **14.6 million** float32 vectors of 768 numbers per shard.", "HNSW at ef 64: about **1,000** distances, **1.1 ms** of one vCPU per query; about **5,000** queries a second per copy.", "Exact search over 1 million vectors: about **1.1 s** of one vCPU per query."], "how_intro": "The chapters on the left, explained. Press Watch it to replay one.", "how": [{ "title": "Approximate search", "text": ["HNSW checks about ef × M vectors instead of all of them.", "Recall tells you what that costs in accuracy."], "sim": "live" }, { "title": "Shards", "text": ["Bytes per vector × vectors ÷ usable RAM = machines per copy.", "int8 storage cuts it about 3×."], "sim": "live" }, { "title": "Copies", "text": ["Every query hits every shard: a copy answers what one shard can.", "At least two copies; more for traffic."], "sim": "live" }], "choose": [{ "q": "You have 300,000 chunks and 20 queries a second. Do you need a dedicated vector database cluster?", "option": [{ "name": "No: a vector index in the database you already run (such as pgvector) is enough", "grade": "Strong", "text": "300,000 × 3.3 KB is about 1 GB, and 20 queries a second is light. Add a cluster when size or traffic demand it." }, { "name": "Yes: build a sharded cluster with replicas now", "grade": "Weak", "text": "A cluster for one gigabyte adds operations work for no gain." }] }, { "q": "The index has grown past one machine's memory. What do you add?", "option": [{ "name": "Shards, and keep at least two copies of the whole index", "grade": "Strong", "text": "Shards for memory, copies for traffic and failures.", "sim": "live" }, { "name": "More copies of the single machine", "grade": "Weak", "text": "Copies do not add memory: each holds the whole index." }] }], "tradeoffs": [{ "choice": "Index", "pick": "HNSW (approximate)", "over": "Exact search", "why": "About a thousand times less work per query on a million vectors, for a few per cent of recall." }, { "choice": "Storage", "pick": "int8 vectors", "over": "float32", "why": "About 3× less memory and faster distances; check recall on your own questions." }, { "choice": "Where", "pick": "An index in your existing database at small scale", "over": "A dedicated cluster from day one", "why": "Fewer systems to run until size or traffic demands more." }], "related": [], "interview": { "intro": "Vector store sizing is the RAG version of database sizing. Interviewers want bytes per vector, shards, copies and recall.", "when": ["Any design with semantic search or RAG.", "Asked how many machines the index needs.", "Asked how search stays fast at billions of vectors."], "say": [{ "weak": "We use a vector database.", "strong": "100 million 768-number chunks at about 3.3 KB each is 330 GB: 7 shards of 64 GiB machines. HNSW at ef 64 answers about 5,000 queries a second per copy, so two copies for the 2,000 peak plus a spare." }, { "weak": "We make search more accurate.", "strong": "We tune ef against recall@10 on a labelled question set, and try int8 storage, which cuts memory about 3× for a small recall loss." }], "traps": ["Thinking replicas add memory or shards add query capacity.", "Ignoring that every query hits every shard.", "Quoting recall without measuring it on your own data.", "Building a cluster for an index that fits in one database."] }, "check": [{ "q": "Why do vector stores use approximate indexes like HNSW?", "options": ["They are more accurate", "Exact search compares with every vector, far too slow at millions", "They use less disk"], "answer": 1, "why": "A thousand distances instead of a million, for a little recall." }, { "q": "What decides the number of shards?", "options": ["Queries a second", "Index size ÷ usable RAM per machine", "The number of users"], "answer": 1, "why": "Shards are for memory." }, { "q": "What decides the number of copies?", "options": ["Peak queries a second and surviving a failure", "The dimensions", "The chunk size"], "answer": 0, "why": "Copies are for traffic and availability." }, { "q": "What does raising ef do?", "options": ["Higher recall, slower queries", "Lower memory", "More shards"], "answer": 0, "why": "More candidates are checked." }] }, "sim": [{ "id": "live", "title": "The nearest of a hundred million, live", "live": "vector-stores", "intro": "Every piece of text has become a list of 768 numbers. A question becomes one, too. Now all you want to know is which ten lists lie nearest to it. That sounds simple, and it is, as long as there are few of them.", "outro": "Walk there, cut it into parts, shorten the numbers, and keep a copy. Now it is your store.", "step": [{ "from": "users", "to": "app", "msg": "Compare all", "kind": "how it works", "t": "A million lists, one after the other", "say": "There are **a million lists** in the store. For each question it compares all of them with yours, and keeps the ten nearest. That takes about a second, and it finds exactly the right ones.", "idea": "It looks behind every door in the city.", "panel": "all" }, { "from": "users", "to": "app", "msg": "Twelve a second", "kind": "problem", "t": "It cannot keep up", "say": "Then twelve questions come each second. The machine has eight cores, and **each question keeps one of them busy for a second**. It manages five without stress and seven at most. The line grows, though nobody asks for much.", "idea": "Being thorough is dear when you do it every time.", "set": { "rps": 12 }, "panel": "all" }, { "from": "users", "to": "app", "msg": "Ask your way", "kind": "solution", "t": "From one neighbour to the next", "say": "Now each list **knows some others that lie near it**. The search starts anywhere, looks at the neighbours, goes to the one that is nearer, and asks again. After a thousand comparisons it has arrived. That is a millisecond.", "idea": "You ask a few people on the way, not the whole city.", "set": { "how": "walk", "rps": 1e3 }, "panel": "walk" }, { "from": "users", "to": "app", "msg": "A miss", "kind": "problem", "t": "Now and then it stops too early", "say": "But on the way it can **walk past a near one**. Of the ten that are really nearest, it finds about 96 in a hundred. That is the price. For a search it hardly matters, because the ones it finds instead are nearly as good.", "idea": "A very good café. Perhaps not the best in town.", "panel": "miss" }, { "from": "users", "to": "app", "msg": "Keep more in mind", "kind": "trade-off", "t": "Fewer misses, more work", "say": "You can tell it to **keep more good ones in mind** while it walks. With 256 instead of 64 it misses far fewer. But it compares four times as many, so the machine manages only a quarter of the questions.", "idea": "You choose how sure you want to be.", "set": { "ef": 256 }, "panel": "miss" }, { "from": "users", "to": "app", "msg": "A hundred million", "kind": "problem", "t": "It does not fit into the memory", "say": "Then the library grows to **a hundred million lists**. The walk jumps back and forth, so all of it has to lie in fast memory. That is 330 GB. One machine has room for 48. So the lists have to be split among seven machines.", "idea": "It is not the search that is too slow. It is the room that is too small.", "set": { "ef": 64, "m": 100 }, "panel": "size" }, { "from": "users", "to": "app", "msg": "In parts", "kind": "how it works", "t": "Each question asks all of them", "say": "Nobody knows in which part the nearest lists lie. So each question goes **to all seven at once**. Each gives back its best ten, and the service keeps the best ten of those. That works well. But seven machines are busy with every question.", "idea": "More parts give you room, not speed.", "panel": "parts" }, { "from": "users", "to": "app", "msg": "One byte", "kind": "solution", "t": "A quarter of the memory", "say": "Does each number need four bytes? You round it to **one of 256 steps**, and it takes one. Now three machines are enough. To make up for the rounding, the best hundred are compared once more with the full numbers.", "idea": "Rough numbers find the street, exact ones the house.", "set": { "bits": 8 }, "panel": "byte" }, { "from": "users", "to": "app", "msg": "Twenty thousand", "kind": "problem", "t": "More questions than one copy can do", "say": "Now **20,000 questions** come each second. More parts would not help, because each question goes to all of them. What helps is a second copy of everything, and a third. Each question then asks only one of the copies.", "idea": "Parts for memory, copies for questions.", "set": { "rps": 2e4, "copies": 3 }, "panel": "copies" }, { "from": "users", "to": "app", "msg": "A machine dies", "kind": "problem", "t": "What if there were only one copy?", "say": "A machine goes down in the night. With one copy, **a third of your lists** would be gone, and no error would tell you. The answers would only be a little worse. With three copies, the others take over, and nobody notices.", "idea": "The quiet failures are the worst.", "set": { "down": 1 }, "panel": "down" }, { "from": "users", "to": "app", "msg": "All together", "kind": "complete design", "t": "The complete design", "say": "A walk instead of a crowd, **parts** for the memory, one byte for each number, and **copies** for the questions and the bad nights. If you have only some ten thousand lists, forget all this and compare them all.", "idea": "It misses a little, and it is a thousand times quicker.", "set": { "down": 0 }, "panel": "sum" }] }], "play": { "intro": "Questions flow through the embedding service into the vector store. Each vector store server here is one full copy of a 100-million-chunk index (7 machines), answering about 5,000 queries a second at ef 64.", "rps": 2e3, "flow": [{ "name": "Question", "share": 1, "path": ["users", "app", "embed", "vector"] }], "node": [{ "id": "app", "n": 2 }, { "id": "embed", "n": 2, "embed": { "model": "base" } }, { "id": "vector", "n": 1, "max": 12, "vec": { "n": 1e8, "dims": 768 } }], "goal": [{ "text": "Push traffic until the **vector store** goes past 100%.", "overload": "vector", "hold": 2 }, { "text": "Serve **15,000** questions a second with under **1%** errors.", "rps": 15e3, "err": 1, "win": "Four copies of seven machines each: 28 machines, about $8,800 a month." }, { "text": "At **8,000** a second, **kill a server** and keep errors under **1%**.", "rps": 8e3, "killed": true, "err": 1 }] } } });

// src/js/14-vector-stores.js
{
  let run = function(c, n, seed, keep = true) {
    const M = solve(c), z = keep ? thin(c) : 1, all = c.how === "all", k = shown(M.V);
    return kaiStops({
      n,
      rate: c.rps / z,
      seed,
      keep,
      look: all ? 350 : 1.6,
      front: ["u", "app"],
      seats: Object.fromEntries(Array.from({ length: 4 }, (_, i) => ["s" + i, 8 * c.copies / (all ? 1 : z)])),
      cls: "req",
      stops: (s, r) => {
        if (c.down && M.miss) r.end = "wait";
        const L = Array.from({ length: k }, (_, i) => ["s" + i, c.down && M.miss && !i ? 0 : M.V.cpu * (all ? 0.8 + 0.4 * s.R() : 1), 0]);
        return k > 1 ? [L] : L;
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", "Questions", ...kAt(0, 0))], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c), V = M.V, k = shown(V, tight);
    N.push(kPart("app", "app", tight ? "Search" : "Search service", ...kAt(3, 0), { tag: V.shards > 1 ? "asks all parts" : "" }));
    E.push(["u", "app"]);
    for (let i = 0; i < k; i++) {
      const rest = V.shards - k + 1, last = i === k - 1 && rest > 1, gone = c.down && i === 0;
      N.push(kPart("s" + i, "vector", V.shards === 1 ? "The store" : last ? `${rest} more` : "Part " + (i + 1), ...kAt(6.8, (i - (k - 1) / 2) * 2.4), Object.assign({ small: k > 1 ? 1 : 0 }, kLoad(M.use), { n: c.copies }, gone && c.copies === 1 ? { state: "down", tag: "Gone" } : gone ? { tag: "one copy gone" } : k > 1 && M.use < 0.7 ? { tag: "" } : {})));
      E.push(["app", "s" + i]);
    }
    return { nodes: N, edges: E };
  };
  const BYTE = 0.015, AGAIN = 0.1;
  const finds = (ef, bits, again) => Math.max(0, 1 - 0.9 * Math.pow(ef, -0.75) - (bits === 8 ? BYTE * (again ? AGAIN : 1) : 0));
  const base = { rps: 2, m: 1, how: "all", ef: 64, bits: 32, copies: 1, down: 0 };
  const solve = kKeep((c) => {
    const V = aiVector({ n: c.m * 1e6, ef: c.ef, bits: c.bits, exact: c.how === "all" }), left = c.copies - (c.down ? 1 : 0), all = c.how === "all";
    const miss = c.down && !left ? 1 / V.shards : 0, share = c.rps / V.qps, use = share / Math.max(1, left) * 0.7, o = { V, use, busy: use, cap: V.qps * Math.max(1, left), found: (all ? 1 : finds(c.ef, c.bits, c.bits === 8)) * (1 - miss), miss, bad: 0, machines: V.shards * c.copies, month: V.usdMonth * c.copies };
    const u = Math.min(use, 0.999) / 8;
    return use >= 1 ? Object.assign(o, { stuck: true, come: c.rps, out: o.cap / 0.7, took: NaN }) : Object.assign(o, { took: V.ms * (1 + u / (1 - use)), out: c.rps });
  });
  const thin = (c) => c.how === "all" ? 1 : Math.max(1, Math.round(c.rps / 800));
  const shown = (V, tight) => Math.min(tight ? 3 : 4, V.shards);
  const like = (c, o) => solve(Object.assign({}, c, o));
  const PANELS = {
    all: (c, M) => ["Compare with all", kRow("Lists in the store", kN(c.m * 1e6)) + kRow("It compares", kN(M.V.comps), c.how === "all" ? "bad" : "good") + kRow("One question", kMs(M.V.cpu * 1e3), M.V.cpu > 0.1 ? "bad" : "good") + kRow("The machine has", AI_SHARD.vcpu + " cores") + kRow("So it can do", kN(M.cap) + " a second", M.stuck ? "bad" : "good") + kRow("It finds", kPct(M.found), "good")],
    walk: (c, M) => ["Ask your way there", kRow("A list knows", "16 to 32 near ones") + kRow("Start", "anywhere") + kRow("Then", "to the nearer ones") + kBars([["Compare all", 1e6, kN(1e6), "bad"], ["Walk", M.V.comps, kN(M.V.comps), "good"]]) + kRow("One question", kMs(M.V.cpu * 1e3), "good") + kRow("It can do", kN(M.cap) + "/s", "good")],
    miss: (c, M) => ["How many does it find?", kCurve(Array.from({ length: 24 }, (_, i) => [16 + i * 11, finds(16 + i * 11, c.bits, c.bits === 8) - 0.85]), [c.ef, M.found - 0.85], "little in mind", "a lot") + kBars([32, 64, 256].map((e) => [`Keeps ${e}`, like(c, { ef: e }).V.comps, kPct(finds(e, c.bits, c.bits === 8)), "", c.ef === e])) + kRow("The bar shows", "the work") + kRow("It can do", kN(M.cap) + "/s")],
    size: (c, M) => {
      const V = M.V;
      return ["Does it fit?", kRow("One list", kN(V.vecBytes) + " bytes") + kRow("With links and name", kN(V.perVec) + " bytes") + kRow("Lists", kN(c.m * 1e6)) + kBars([["All of it", V.bytes, kaiGb(V.bytes), V.shards > 1 ? "bad" : ""], ["One machine", V.usable, kaiGb(V.usable), "good"]]) + kRow("Machines needed", String(V.shards), V.shards > 3 ? "warm" : "")];
    },
    parts: (c, M) => ["In parts", kRow("Parts", String(M.V.shards)) + kRow("A question goes to", "all", "warm") + kRow("Each finds", "its nearest ten") + kRow("The service keeps", "the best ten", "good") + kRow("One question", kMs(M.took)) + kRow("More parts", "not more answers", "warm")],
    byte: (c, M) => {
      const a = like(c, { bits: 32 }), b = like(c, { bits: 8 });
      return ["Shorter numbers", kBars([["4 bytes each", a.V.bytes, kaiGb(a.V.bytes), "bad", c.bits === 32], ["1 byte each", b.V.bytes, kaiGb(b.V.bytes), "good", c.bits === 8]]) + kRow("Machines", `${a.V.shards} → ${b.V.shards}`, "good") + kRow("In a month", `${kaiUsd(a.month)} → ${kaiUsd(b.month)}`, "good") + kRow("Best 100", "compared again") + kRow("It finds", kPct(M.found), "good")];
    },
    copies: (c, M) => ["Parts and copies", kRow("Parts are for", "memory") + kRow("Copies are for", "questions") + kRow("Questions", kN(c.rps) + "/s") + kRow("One copy does", kN(M.V.qps) + "/s") + kRow("Copies", String(c.copies), M.stuck ? "bad" : "good") + kRow("Machines", `${M.V.shards} × ${c.copies} = ${M.machines}`) + kRow("In a month", kaiUsd(M.month))],
    down: (c, M) => ["A machine is gone", kRow("Copies", String(c.copies)) + kRow("Lists that are missing", M.miss ? kPct(M.miss) : "none", M.miss ? "bad" : "good") + kRow("An error", M.miss ? "is not shown" : "nothing to show", M.miss ? "bad" : "") + kRow("It finds", kPct(M.found), M.miss ? "bad" : "good") + kRow("The others are", kPct(M.use) + " busy", M.use > 0.7 ? "warm" : "good")],
    how: (c) => ["What do you need?", kRow("Under 50,000 lists", "compare all", "good") + kRow("Some millions", "your own database") + kRow("A hundred million", "parts and one byte") + kRow("Finds too little?", "keep more in mind") + kRow("Too slow?", "keep less, or copies")],
    sum: (c, M) => ["The whole design", kRow("Lists", kN(c.m * 1e6)) + kRow("Parts and copies", `${M.V.shards} × ${c.copies}`) + kRow("One question", kMs(M.took), "good") + kRow("It finds", kPct(M.found), "good") + kRow("It can do", kN(M.cap) + "/s", "good") + kRow("In a month", kaiUsd(M.month))]
  };
  SD_LIVE["vector-stores"] = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    slow: (c) => c.how === "all" ? 1 : 200,
    thin,
    legend: [["up", "asks a part"], ["wait", "something is missing"]],
    warm: (c) => c.how === "all" ? 6e3 : 40,
    cards: (c, M) => [{ k: "took", t: "One search takes", v: M.took, fmt: (v) => isFinite(v) ? kMs(v) : "no limit", tone: !isFinite(M.took) || M.took > 100 ? "bad" : "good" }, { k: "found", t: "Of the ten nearest, it finds", v: M.found, fmt: kPct, tone: M.found > 0.96 ? "good" : M.found > 0.9 ? "warm" : "bad" }, { k: "busy", t: "Machines", v: M.use, fmt: (v) => kPct(v) + " busy", tone: M.use >= 0.95 ? "bad" : M.use > 0.7 ? "warm" : "good" }, { k: "n", t: "Machines needed", v: M.machines, fmt: kN, tone: "" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Questions", (v) => kN(v) + "/s"], ["m", "Lists", (v) => kN(v * 1e6)], ["how", "It", (v) => v === "all" ? "compares all" : "walks there"], ["ef", "It keeps in mind", kN], ["bits", "A number takes", (v) => v === 32 ? "4 bytes" : "1 byte"], ["copies", "Copies", kN], ["down", "One machine", (v) => v ? "is gone" : "works again"]], [["One search", (M) => M.stuck ? null : M.took, kMs, true], ["It finds", (M) => M.found, kPct, false], ["Machines", (M) => M.machines, kN, true]]),
    operate: {
      start: { rps: 1e3, m: 100, how: "walk" },
      rps: [2, 2e4],
      rate: "Questions",
      panels: [["miss", "What it finds"], ["size", "The memory"], ["copies", "The copies"], ["down", "A failure"]],
      counts: [{ k: "copies", t: "Copies", most: 6 }],
      segs: [{ k: "m", t: "Lists", o: [[1, "1 million"], [10, "10 million"], [100, "100 million"]] }, { k: "how", t: "It", o: [["all", "Compares all"], ["walk", "Walks there"]] }, { k: "ef", t: "It keeps in mind", when: (S) => S.how === "walk", o: [[32, "32"], [64, "64"], [256, "256"]] }, { k: "bits", t: "A number takes", o: [[32, "4 bytes"], [8, "1 byte"]] }, { k: "down", t: "One machine", o: [[0, "All work"], [1, "Is gone"]] }],
      why(c, M) {
        if (M.miss) return `The part on the lost machine has no copy. The others answer as if nothing had happened, and **${kPct(M.miss)}** of the lists are never looked at.`;
        if (c.how === "all") return `For each question it compares ${kN(M.V.comps)} lists on each machine. That is **${kMs(M.V.cpu * 1e3)}** of work${M.stuck ? `, so it manages ${kN(M.out)} a second and no more.` : "."}`;
        if (M.stuck) return `One copy does ${kN(M.V.qps)} questions a second, and ${kN(c.rps)} come. More parts do not help, because each question goes to all of them. **More copies do.**`;
        return `It compares about ${kN(M.V.comps)} lists in each of ${M.V.shards} part${M.V.shards > 1 ? "s" : ""} and finds **${kPct(M.found)}** of the ten nearest. ${kaiGb(M.V.bytes)} on ${M.machines} machine${M.machines > 1 ? "s" : ""}, for ${kaiUsd(M.month)} a month.`;
      },
      goals: [
        { text: "Keep **100 million** lists on at most **4 machines**.", test: (c, M) => c.m === 100 && M.machines <= 4 && !M.stuck && !M.miss, win: "A quarter of the memory, and hardly a miss." },
        { text: "Now answer **20,000 questions** a second.", test: (c, M) => c.m === 100 && c.rps >= 19600 && M.use <= 0.7 && !M.miss, win: "Copies share the questions. Parts only share the memory." },
        { text: "**Lose a machine**, and miss nothing.", test: (c, M) => c.m === 100 && c.down && c.rps >= 19600 && M.use <= 0.75 && !M.miss, win: "One copy more than you need is what you pay for sleeping well." }
      ]
    }
  };
}
