import "./c.ZXCOIMIP.js";
import {
  SD_LIVE,
  kAt,
  kBars,
  kBusyCard,
  kDiff,
  kDots,
  kGate,
  kKeep,
  kLoad,
  kMs,
  kN,
  kOpen,
  kP99,
  kPart,
  kPct,
  kPlay,
  kRow,
  kStats
} from "./c.ZRJI6443.js";
import {
  SD_CONCEPTS
} from "./c.FO75J3R7.js";
import "./c.MDPNK7B2.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.heavy.58.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "search": { "learn": { "idea": ["Text search asks `which documents contain these words?`. A database B-tree cannot answer that (a wildcard at the start defeats it), and scanning is too slow beyond a small table. It also misses word forms and cannot rank results.", "An **inverted index** maps each **term** to its **posting list**: the IDs (and positions) of documents that contain it. Text is first **analysed**: split into words, lower-cased, stop words dropped, and **stemmed** (`running` → `run`). A query is analysed the same way; the engine reads each term's list, intersects or unions them, and **ranks** matches (usually BM25: frequent in this document, rare overall, scores high).", "A search engine (Elasticsearch, OpenSearch, Solr) is a separate system: sharded and replicated like a database, and fed from the database through a **change stream**. The database stays the source of truth; search is a fast, eventually consistent copy built for one job."], "flow_title": "From text to results", "flow": [{ "t": "Analyse", "d": "split, lower-case, stem" }, { "t": "Look up", "d": "each term's posting list" }, { "t": "Combine", "d": "intersect for AND, union for OR" }, { "t": "Rank", "d": "BM25, plus signals like recency" }, { "t": "Fetch", "d": "details by ID from the database" }], "key": [{ "term": "Inverted index", "means": "A map from each term to the documents containing it." }, { "term": "Posting list", "means": "The sorted list of document IDs for one term." }, { "term": "Analyser", "means": "The steps that turn text into terms: tokenise, lower-case, stem." }, { "term": "Stemming", "means": "Reducing words to a root so `runs` and `running` match `run`." }, { "term": "BM25", "means": "The standard relevance score: term frequency, adjusted for how rare the term is." }, { "term": "Change data capture", "means": "Streaming every database change to other systems." }], "numbers": ["An inverted-index query over **billions** of documents: about **10 to 100 ms**.", "Indexing lag (write to searchable): about **1 second** in Elasticsearch by default.", "The index is often **30 to 100%** of the size of the original text."], "how_intro": "The three chapters, plus typeahead.", "how": [{ "title": "Why LIKE does not scale", "text": ["Leading wildcards cannot use a B-tree, so the database reads everything. It also matches raw characters, not words."], "sim": "live" }, { "title": "How the inverted index works", "text": ["Analyse text into terms, store a posting list per term, intersect lists at query time, rank the matches. Shard the index by document across machines and query all shards in parallel."], "sim": "live" }, { "title": "Keeping it in sync", "text": ["Write to the database; stream changes to the indexer. Accept a second or so of lag, and rebuild the index from the database when needed."], "sim": "live" }, { "title": "Typeahead", "text": ["Search-as-you-type uses prefix structures (a trie, or edge n-grams in the index) and caches the most popular prefixes, because it fires on every keystroke."] }], "choose": [{ "q": "A marketplace with 50 million listings needs keyword search with typo tolerance and relevance. What do you use?", "option": [{ "name": "LIKE queries on the listings table", "grade": "Weak", "text": "Full scans on every search, no relevance, no typo handling." }, { "name": "Elasticsearch fed by a change stream from the database", "grade": "Strong", "text": "Inverted index, analysers, fuzzy matching and BM25 ranking, kept in sync within seconds.", "sim": "live" }, { "name": "A Redis set per word, built by hand", "grade": "Weak", "text": "Reinvents a search engine without ranking, stemming or sharding." }] }, { "q": "After adding search, new posts sometimes take a second to appear in results. A product manager calls it a bug. What do you say?", "option": [{ "name": "Write to the index synchronously in the same request as the database", "grade": "Weak", "text": "Two writes that can fail separately; search still refreshes on an interval." }, { "name": "It is expected: search is an eventually consistent copy; show the user's own new post from the database directly", "grade": "Strong", "text": "Keep one source of truth, and use read-your-writes for the author.", "sim": "live" }] }], "tradeoffs": [{ "choice": "Where search runs", "pick": "a dedicated search engine", "over": "the main database", "why": "Built for text, ranking and scale; costs another system and a sync pipeline." }, { "choice": "Freshness", "pick": "about a second of lag", "over": "instant consistency", "why": "Batching index updates keeps indexing fast; users rarely notice a second." }], "related": ["product-search", "local-reviews", "audit-log"], "interview": { "intro": "When a design has a search box, name the search engine, how it is fed, how results are ranked, and the lag.", "when": ["Keyword search over posts, products, messages or documents.", "Search-as-you-type.", "Filters plus text (price, location, category)."], "say": [{ "weak": "We'll search the database.", "strong": "Posts are indexed in Elasticsearch, sharded by post ID, fed by Debezium from Postgres; queries go to all shards, each returns its top 20 by BM25 plus a recency boost, and we merge and fetch details by ID." }, { "weak": "Search is instant.", "strong": "Index refresh is about 1 second, so search is eventually consistent; the author sees their own post through a direct database read." }], "traps": ["Using LIKE '%…%' at scale.", "Treating the search index as the source of truth.", "Forgetting analysis (stemming, case) and ranking."] }, "check": [{ "q": "What does an inverted index map?", "options": ["Document → words", "Word → documents that contain it", "ID → row"], "answer": 1, "why": "Like the index at the back of a book." }, { "q": "Why does `LIKE '%shoe%'` read the whole table?", "options": ["The text could be anywhere in the value, so a B-tree cannot narrow it down", "LIKE is always slow"], "answer": 0, "why": "B-trees need the start of the value." }, { "q": "What does stemming do?", "options": ["Removes duplicates", "Reduces words to a root so forms match", "Sorts results"], "answer": 1, "why": "`running`, `runs` → `run`." }, { "q": "How does the search index usually get new posts?", "options": ["Users write to it directly", "A change stream from the database feeds an indexer", "It scans the database every night only"], "answer": 1, "why": "The database stays the source of truth." }] }, "sim": [{ "id": "live", "title": "Search, live", "live": "search", "intro": "A newspaper wants a search box. Readers type a few words and expect the best articles at once, out of millions. The board starts with the simplest way, and grows to forty million articles on eight machines.", "outro": "You read every article, then only lists of words, split the lists over eight machines and saw that the slowest one decides. Now run the search yourself.", "step": [{ "from": "client", "to": "api", "msg": "Read it all", "kind": "how it works", "t": "Look into every article", "say": "The paper is young and has 10,000 articles. For each question the database reads all of them and keeps those with “bike” in them. That takes 10 ms, and nobody complains.", "idea": "Small enough to read it all.", "panel": "scan" }, { "from": "client", "to": "api", "msg": "A million", "kind": "problem", "t": "It still reads all of them", "say": "Years later there are a million articles. Reading them takes a whole second, for every question, even if only three articles match. A hundred readers a second are far too many.", "idea": "The work grows with what you have, not with what you find.", "set": { "m": 1 }, "panel": "scan" }, { "from": "client", "to": "api", "msg": "Lists of words", "kind": "solution", "t": "Turn it around", "say": "Like the index at the back of a book: for each **word** a list of the articles it is in. It is made once, when an article comes in. To find “bike”, read one list. This is an **inverted index**.", "idea": "Do the reading before anybody asks.", "set": { "how": "index" }, "panel": "lists" }, { "from": "client", "to": "api", "msg": "Two words", "kind": "how it works", "t": "Articles in both lists", "say": "For “red bike” it takes both lists and keeps what is in both. The lists are sorted, so one walk along them is enough. Words are also made equal first: Bikes, BIKE and bike share one list.", "idea": "Two lists, one walk.", "set": { "words": 2 }, "panel": "both" }, { "from": "client", "to": "api", "msg": "The best first", "kind": "improvement", "t": "Points for each article", "say": "Thousands match, and readers look at ten. So each article gets points. A word that is in few articles counts more than one that is everywhere. Good engines also look at how often and where it stands.", "idea": "Rare words say more.", "panel": "rank" }, { "from": "client", "to": "api", "msg": "Forty million", "kind": "problem", "t": "The lists get long too", "say": "The paper buys the archives of others: forty million articles. The list for “bike” alone is now so long that one search takes 240 ms. One machine cannot do that a hundred times a second.", "idea": "Lists make it a lot better, not endless.", "set": { "m": 40 }, "panel": "scan" }, { "from": "client", "to": "api", "msg": "Eight parts", "kind": "solution", "t": "Every machine searches its own part", "say": "The articles are split over eight machines, each with its own lists. The search server asks **all eight** at the same time and merges the best ten of each. A part needs only 31 ms.", "idea": "Split the articles, ask all, merge.", "set": { "parts": 8 }, "panel": "parts" }, { "from": "client", "to": "api", "msg": "The slowest", "kind": "impact", "t": "You wait for the last one", "say": "The answer is ready when the last part is. And now one machine is only half as fast. Seven are done and wait for it, for every single question.", "idea": "The more you ask, the surer one is slow.", "set": { "slow": 1 }, "panel": "slow" }, { "from": "client", "to": "api", "msg": "A second copy", "kind": "improvement", "t": "Two machines for each part", "say": "Each part now has a copy, and a question goes to the one that will answer sooner. The slow machine gets little work, and if one breaks, the other carries on.", "idea": "Copies share the work, and cover for each other.", "set": { "copies": 2 }, "panel": "slow" }, { "from": "client", "to": "api", "msg": "Do not wait", "kind": "trade-off", "t": "Nearly all is good enough", "say": "After 80 ms the search server answers with what it has. Some articles are missing now, and readers hardly notice. In a bank that would be wrong, here it is a fine deal.", "idea": "Decide how long an answer may take.", "set": { "cut": 1 }, "panel": "cut" }, { "from": "client", "to": "api", "msg": "The whole design", "kind": "complete design", "t": "A second place for the same articles", "say": "Lists of words, eight parts, two copies, an answer in time. The articles themselves stay in the database, and new ones can be found after about a second. If the lists are lost, they are built again.", "idea": "The database keeps it. The search finds it.", "panel": "fresh" }] }], "play": { "intro": "Searches go to the search index; new posts are saved and copied into the index through a change stream. Push the traffic and find the limit.", "rps": 2e3, "flow": [{ "name": "Search", "share": 0.9, "path": ["client", "api", "es"] }, { "name": "New post", "share": 0.1, "path": ["client", "api", "db", "cdc", "es"] }], "node": [{ "id": "api", "n": 2, "cap": 3e3 }, { "id": "es", "cap": 3e3 }, { "id": "db", "cap": 4e3 }], "goal": [{ "text": "Push traffic until the **Search index** goes past 100%.", "overload": "es", "hold": 2, "win": "Searches are most of the work. Add index replicas to serve more." }, { "text": "Serve **20,000** requests a second with p95 under **150 ms** and under **1%** errors.", "rps": 2e4, "p95": 150, "err": 1 }, { "text": "At **8,000** a second, **kill a server** and keep errors under **1%**.", "rps": 8e3, "killed": true, "err": 1, "win": "Spare capacity means one dead server does not hurt anyone." }] } } });

// src/js/14-search.js
{
  let run = function(c, n, seed, keep = true) {
    let P = [];
    const ms = svc(c);
    return kPlay({
      n,
      rate: c.rps,
      seed,
      keep,
      look: 3.5,
      setup(s) {
        P = Array.from({ length: c.parts }, (_, i) => Array.from({ length: c.copies }, (_2, j) => s.st("p" + i, W, { copy: j })));
      },
      *make(r, s) {
        const G = kGate(s, "g");
        let open = c.parts;
        r.parts = 0;
        yield ["go", "u", "api", RTT / 2];
        const t0 = s.t;
        for (let i = 0; i < c.parts; i++) s.side(function* () {
          const pace = (S2) => c.slow && i === 0 && S2.copy ? SLOW : 1, S = P[i].slice().sort((a, b) => (a.busy + a.q.length + 1) * pace(a) - (b.busy + b.q.length + 1) * pace(b))[0];
          yield ["go", "api", "p" + i, 0.5, "ask"];
          yield ["in", S, s.exp(ms) * (c.slow && i === 0 && (S.copy || c.copies === 1) ? SLOW : 1), "api", "ask"];
          yield ["back", "api", "p" + i, 0.5, "res"];
          r.parts++;
          if (!--open) kOpen(s, G);
        });
        if (c.cut) s.at(s.t + LIMIT, () => kOpen(s, G));
        yield ["take", G, "api"];
        r.took = s.t - t0;
        r.got = r.parts;
        yield ["back", "u", "api", RTT / 2];
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", "Readers", 0, 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c), scan = c.how === "scan";
    N.push(kPart("api", "app", tight ? "Search" : "Search server", 3.2, 0));
    E.push(["u", "api"]);
    if (c.parts === 1) N.push(kPart("p0", scan ? "sql" : "search", scan ? "Articles" : tight ? "Lists" : "Lists of words", 7, 0, kLoad(M.busy)));
    else for (let i = 0; i < c.parts; i++) {
      const w = c.parts / 2, low = i >= w ? 1 : 0;
      N.push(kPart("p" + i, "search", tight ? String(i + 1) : "Part " + (i + 1), ...kAt(5.6 + i % w * (tight ? 1.7 : 2.3), -1.8 + (low - 0.5) * 2.7), Object.assign({ small: 1, low }, kLoad(M.L[i]), M.L[i] < 0.7 || tight && M.L[i] < 1 ? { tag: "" } : {}, c.copies > 1 ? { n: c.copies } : {})));
    }
    for (let i = 0; i < c.parts; i++) E.push(["api", "p" + i]);
    return { nodes: N, edges: E };
  };
  const RTT = 40, W = 8, READ = 1e3, LIST = 3, SLOW = 2, LIMIT = 80;
  const base = { rps: 100, m: 0.01, how: "scan", words: 1, parts: 1, slow: 0, copies: 1, cut: 0 };
  const svc = (c) => c.how === "scan" ? c.m * READ : 1 + c.m * LIST * c.words / c.parts;
  const loads = (c) => Array.from({ length: c.parts }, (_, i) => c.rps * svc(c) / 1e3 / W * (c.slow && i === 0 ? c.copies > 1 ? 2 / (1 + 1 / SLOW) / 2 : SLOW : 1 / c.copies));
  const solve = kKeep((c) => {
    const L = loads(c), busy = Math.max(...L), o = { L, busy, svc: svc(c), cap: c.rps / busy, bad: 0, miss: 0 };
    if (busy >= 1) return Object.assign(o, { stuck: true, out: o.cap });
    const q = run(c, 9e3, 7, false).filter((r) => !r.bg);
    return Object.assign(kStats(q, c.rps), o, { miss: 1 - q.reduce((s, r) => s + (r.got || 0), 0) / q.length / c.parts, one: q.reduce((s, r) => s + r.took, 0) / q.length });
  });
  const DOC = ["Red bike for sale", "How to paint a bike", "Red paint that lasts", "A city for every bike"], NAME = ["A", "B", "C", "D"], WORDS = DOC.map((d) => d.toLowerCase().split(" "));
  const list = (w) => WORDS.map((d, i) => d.includes(w) ? i : -1).filter((i) => i >= 0), rare = (w) => Math.log(1 + DOC.length / list(w).length);
  const names = (L) => L.map((i) => NAME[i]).join(" ") || "none", score = (i, Q) => Q.reduce((s, w) => s + (WORDS[i].includes(w) ? rare(w) : 0), 0), like = (c, o) => solve(Object.assign({}, c, o));
  const PANELS = {
    scan: (c, M) => ["Looking for “bike”", kRow("Articles", kN(c.m * 1e6)) + kRow("It reads", c.how === "scan" ? "all of them" : "one list", c.how === "scan" && c.m > 0.1 ? "bad" : "") + kRow("That takes", kMs(M.svc), M.svc > 200 ? "bad" : "good") + kRow("Questions", kN(c.rps) + "/s") + kRow("It can answer", kN(M.cap) + "/s", M.stuck ? "bad" : "good")],
    lists: () => ["The lists of four headlines", DOC.map((d, i) => kRow(NAME[i], d)).join("") + kRow("bike", names(list("bike")), "good") + kRow("red", names(list("red")), "good") + kRow("paint", names(list("paint")), "good")],
    both: () => ["“red bike”", kRow("red", names(list("red"))) + kRow("bike", names(list("bike"))) + kRow("In both lists", names(list("red").filter((i) => list("bike").includes(i))), "good") + kRow("Lists are sorted", "one walk is enough")],
    rank: () => {
      const Q = ["red", "bike"], R = DOC.map((d, i) => [d, score(i, Q), i]).sort((a, b) => b[1] - a[1]);
      return ["Points for “red bike”", kBars(R.map(([d, v, i]) => [`${NAME[i]}: ${d.split(" ").slice(0, 3).join(" ")}`, v, v.toFixed(1), ""])) + kRow("“red” is in", list("red").length + " of 4") + kRow("“bike” is in", list("bike").length + " of 4") + kRow("Worth more", "the rarer word")];
    },
    parts: (c) => ["Split into how many parts?", kBars([1, 2, 4, 8].map((p) => {
      const X = like(c, { parts: p, slow: 0, cut: 0 });
      return [`${p} part${p > 1 ? "s" : ""}`, X.svc, kMs(X.svc), X.stuck ? "bad" : "good", p === c.parts];
    })) + kRow("Each part has", kN(c.m * 1e6 / c.parts) + " articles") + kRow("Work for one question", c.parts + " searches")],
    slow: (c, M) => {
      const A = like(c, { slow: 0, copies: 1, cut: 0 }), B = like(c, { slow: 1, copies: 1, cut: 0 }), C = like(c, { slow: 1, copies: 2, cut: 0 });
      return ["The slowest part decides", kBars([["One part alone", M.svc, 0], ["All eight", A.p50 - RTT, 0], ["One is slow", B.p50 - RTT, c.slow && c.copies === 1], ["Slow, but two copies", C.p50 - RTT, c.copies > 1]].map(([t, v, me]) => [t, v, kMs(v), "", me])) + kRow("Shown", "half take longer")];
    },
    cut: (c, M) => ["Wait for all?", kRow("Answer after", c.cut ? kMs(LIMIT) + " at most" : "the last part") + kRow("Slowest 1% over", kMs(M.p99), "good") + kRow("Results missing", kPct(M.miss), M.miss > 0.05 ? "bad" : "") + kRow("Good for", "searching articles") + kRow("Not for", "counting money")],
    fresh: () => ["A new article", kRow("Its words", "in a new list") + kRow("Found after", "1 second") + kRow("Small lists", "are joined later") + kRow("The article", "in the database") + kRow("Lists lost?", "build them again", "good")],
    sum: (c, M) => ["The whole design", kRow("Articles", kN(c.m * 1e6)) + kRow("Parts, copies", `${c.parts}, ${c.copies}`) + kRow("Half answered in", kMs(M.p50), "good") + kRow("Slowest 1% over", kMs(M.p99)) + kRow("Could answer", kN(M.cap) + "/s", "good")]
  };
  SD_LIVE.search = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    legend: [["ask", "asks a part"]],
    slow: 12,
    cards: (c, M) => [{ k: "p50", t: "Half answered in", v: M.stuck ? NaN : M.p50, fmt: (v) => isFinite(v) ? kMs(v) : "no limit", tone: M.stuck ? "bad" : "" }, { k: "p99", t: "Slowest 1% over", v: M.stuck ? NaN : M.p99, fmt: (v) => isFinite(v) ? kMs(v) : "no limit", tone: M.stuck ? "bad" : "" }, kBusyCard(M.busy, c.parts > 1 ? "Busiest part" : "Busy"), { k: "miss", t: "Results missing", v: M.miss, fmt: kPct, tone: M.miss > 0.05 ? "warm" : "good" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Questions", (v) => kN(v) + "/s"], ["m", "Articles", (v) => kN(v * 1e6)], ["how", "It reads", (v) => v === "scan" ? "every article" : "lists of words"], ["words", "Words in a question"], ["parts", "Parts"], ["slow", "One machine", (v) => v ? "is slow" : "like the others"], ["copies", "Copies of each part"], ["cut", "It waits", (v) => v ? `${LIMIT} ms at most` : "for all parts"]], [["One search takes", (M) => M.svc, kMs, true], ["Busiest", (M) => M.busy, kPct, true], ["Results missing", (M) => M.miss, kPct, true], kP99]),
    operate: {
      start: { m: 10, how: "index", words: 2 },
      rps: [10, 1500],
      rate: "Questions",
      panels: [["parts", "Parts"], ["slow", "The slowest"], ["cut", "Waiting"]],
      segs: [{ k: "how", t: "It reads", o: [["scan", "Every article"], ["index", "Lists of words"]] }, { k: "m", t: "Articles", o: [[1, "1 million"], [10, "10 million"], [40, "40 million"]] }, { k: "parts", t: "Parts", o: [[1, "1"], [2, "2"], [4, "4"], [8, "8"]] }, { k: "copies", t: "Copies of each part", o: [[1, "1"], [2, "2"]] }, { k: "slow", t: "One machine", o: [[0, "Like the others"], [1, "Is slow"]] }, { k: "cut", t: "It waits", o: [[0, "For all parts"], [1, "80 ms at most"]] }],
      why(c, M) {
        if (c.how === "scan") return `For each question it reads all ${kN(c.m * 1e6)} articles. That takes **${kMs(M.svc)}**, whatever you ask for.`;
        if (M.stuck) return `One search in ${c.parts > 1 ? "one part" : "the lists"} takes ${kMs(M.svc)}, and the busiest machine would be **${kPct(M.busy)}** busy. ${c.slow && c.copies === 1 ? "The slow machine holds everybody up, because every question needs it." : "Smaller parts are searched faster, and more copies share the work."}`;
        if (c.cut && M.miss > 1e-3) return `After ${LIMIT} ms it answers with what is there. **${kPct(M.miss)}** of the results are missing, and nobody waits longer.`;
        return c.parts > 1 ? `Each part needs ${kMs(M.svc)} on average, but the answer needs **all ${c.parts}**. So half of the questions take longer than ${kMs(M.p50 - RTT)} in there.${c.slow ? c.copies > 1 ? " Most questions now go to the faster copy." : " The slow one makes every question slow." : ""}` : `The list for a word is found at once. Reading it and giving points takes **${kMs(M.svc)}**.`;
      },
      goals: [
        { text: "Search **40 million** articles, 100 times a second.", test: (c, M) => c.m === 40 && c.rps >= 100 && !M.stuck, win: "Every machine searches its own small part." },
        { text: "Make one machine **slow**, and get the slowest 1% over 300 ms.", test: (c, M) => c.slow === 1 && c.m === 40 && !M.stuck && M.p99 > 300, win: "One slow machine in eight makes every question slow." },
        { text: "Keep it slow, and get the slowest 1% **under 130 ms**.", test: (c, M) => c.slow === 1 && c.m === 40 && !M.stuck && M.p99 < 130, win: "You stopped waiting for the last one." },
        { text: "Answer **400** a second with less than 2% missing.", test: (c, M) => c.m === 40 && c.rps >= 400 && !M.stuck && M.miss < 0.02, win: "Parts make one search fast. Copies make many searches possible." }
      ]
    }
  };
}
