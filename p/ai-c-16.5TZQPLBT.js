import {
  kaiEach,
  kaiLoad,
  kaiMap,
  kaiMb,
  kaiTalk,
  kaiUsd
} from "./c.6LWOTPDQ.js";
import "./c.IP2AQQSF.js";
import {
  AI_STATIC_CTX,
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
  kRow
} from "./c.ZRJI6443.js";
import {
  SD_CONCEPTS
} from "./c.FO75J3R7.js";
import "./c.MDPNK7B2.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.ai.heavy.16.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "kv-paging": { "learn": { "idea": ["The KV cache grows as a request writes tokens, but nobody knows in advance how long an answer will be. Early servers reserved the whole context window for every request, so most cache memory sat reserved but empty, batches were small and GPUs were underused.", "A **paged KV cache** (introduced as PagedAttention in vLLM) borrows the idea of virtual memory: cache is handed out in small fixed blocks (16 tokens is common) only as tokens are written, a block table maps each request to its blocks, and blocks return to a free list the moment a request ends. Far more requests fit in the same memory.", "Blocks also make sharing easy. Requests that begin with the same tokens (a system prompt, a long document asked about many times, earlier turns of a chat) can point to the same blocks. **Prefix caching** finds those blocks by hashing the tokens, skipping their prefill and storing them once. Routers send requests with the same prefix to the same server to make hits likely."], "flow_title": "Two memory fixes", "flow": [{ "t": "Page it", "d": "blocks of 16 tokens, given out as tokens are written" }, { "t": "Free it early", "d": "blocks return when a request ends" }, { "t": "Share it", "d": "identical prompt starts use the same blocks" }, { "t": "Route for it", "d": "send same-prefix requests to the same server" }], "key": [{ "term": "Reserved (static) KV cache", "means": "Memory for the whole context window set aside when a request starts." }, { "term": "Paged KV cache", "means": "Cache in small blocks handed out on demand, tracked in a block table." }, { "term": "Fragmentation", "means": "Memory that is free or reserved but cannot be used for new requests." }, { "term": "Prefix caching", "means": "Reusing cache blocks for a prompt start that an earlier request already computed." }, { "term": "Cache-aware routing", "means": "Sending requests with the same prompt start to the server that already holds its blocks." }], "numbers": ["Reserving a 4,096-token window for the 8B shape: about **537 MB** per request; a typical chat request uses about **147 MB**.", "On an L4 (about 5.5 GB free): **10** requests reserved, about **37** paged, about **66** paged with a 500-token shared prefix.", "Answers a second on that L4: about **0.55**, **1.65** and **2.9**.", "On an H100 with the same prefix: about **25** answers a second reserved against about **41** paged with prefix caching. Even reserved, 104 requests fit, enough to fill the H100's arithmetic, so there the gain comes from not re-reading the shared 500 tokens."], "how_intro": "The chapters on the left, explained. Press Watch it to replay one.", "how": [{ "title": "Reserving wastes most of it", "text": ["Reserving the maximum for every request leaves about three quarters of the cache unused.", "Few requests fit, so the GPU runs small, wasteful batches."], "sim": "live" }, { "title": "Paging hands out what is used", "text": ["Small blocks on demand, returned as soon as a request ends.", "The same memory now holds several times as many requests."], "sim": "live" }, { "title": "Shared prefixes are computed once", "text": ["Identical prompt starts reuse the same blocks: no repeated prefill, no repeated storage.", "Put the fixed part of a prompt first and the changing part last so prefixes match."], "sim": "live" }], "choose": [{ "q": "Your prompts are: the user's question, then 2,000 tokens of fixed instructions and examples. Prefix caching gets almost no hits. Why?", "option": [{ "name": "Prefix caching does not work for long prompts", "grade": "Weak", "text": "Long shared prefixes are where it helps most." }, { "name": "The changing part comes first, so no two prompts share a starting prefix", "grade": "Strong", "text": "A prefix must match from the first token. Put the fixed instructions first and the question last, and almost every request hits.", "sim": "live" }] }, { "q": "Requests that share a document are spread at random over 20 servers. How can the router raise the prefix hit rate?", "option": [{ "name": "Route by a hash of the prompt's first blocks, so same-prefix requests land on the same server", "grade": "Strong", "text": "Each server then holds the prefixes its requests need. Fall back to the least busy server when one gets hot.", "sim": "live" }, { "name": "Give every server more memory", "grade": "Good", "text": "More cache keeps more prefixes, but each prefix is still computed once per server it lands on." }, { "name": "Random is fine", "grade": "Weak", "text": "With 20 servers, each prefix is recomputed up to 20 times and stored 20 times." }] }], "tradeoffs": [{ "choice": "Cache layout", "pick": "paged blocks", "over": "reserved windows", "why": "Several times more requests fit. The cost is a block table lookup in the attention step, which modern engines make cheap." }, { "choice": "Routing", "pick": "prefix-aware routing", "over": "pure least-busy", "why": "Hits save prefill and memory; the risk is a hot server for a very popular prefix, so balance load too." }], "related": ["inference-router"], "interview": { "intro": "Mentioning paged KV cache and prefix caching shows you know where serving capacity is really won. Tie each to the memory sum.", "when": ["Serving many chats with the same system prompt.", "Long documents asked about many times.", "When memory, not arithmetic, limits the batch."], "say": [{ "weak": "The GPU caches things.", "strong": "We use a paged KV cache so requests hold only the blocks they use, and prefix caching for the 500-token system prompt, which halves prefill and roughly doubles answers a second per server." }, { "weak": "We load-balance randomly.", "strong": "The router hashes the prompt's first blocks so requests with the same prefix go to the server that already holds it, falling back to the least busy server." }], "traps": ["Putting the per-user content before the shared instructions, so prefixes never match.", "Spreading same-prefix requests over every server and recomputing the prefix on each.", "Assuming cache memory per request equals the maximum context length."] }, "check": [{ "q": "What does a paged KV cache change?", "options": ["The model's answers", "Memory is given out in small blocks as tokens are written, instead of reserving the maximum", "The GPU's bandwidth"], "answer": 1, "why": "Requests hold only what they use, so more fit." }, { "q": "A request reserves 4,096 tokens but uses 1,100. Roughly how much of its reserved cache is wasted?", "options": ["About 10%", "About 73%", "None"], "answer": 1, "why": "(4,096 − 1,100) ÷ 4,096 ≈ 73%." }, { "q": "Which prompt layout gets prefix-cache hits?", "options": ["Question first, fixed instructions after", "Fixed instructions first, question last", "Either"], "answer": 1, "why": "A prefix matches from the first token." }, { "q": "What does a prefix-cache hit save?", "options": ["Prefill work and cache memory for the shared tokens", "Output tokens", "Network round trips"], "answer": 0, "why": "The shared tokens are already computed and stored." }] }, "sim": [{ "id": "live", "title": "Loose pages, live", "live": "kv-paging", "intro": "Every chat needs a notebook in the memory of the GPU, and nobody knows how thick it will get. The careful way is to keep a whole book for each. Then the shelf is full of empty books, and people stand outside.", "outro": "Hand out pages, keep the same start once, and send people to where it is. Now forty customers come to one GPU full of empty books.", "step": [{ "from": "router", "to": "static", "msg": "It grows", "kind": "how it works", "t": "A little longer with every token", "say": "A chat begins with a thousand tokens in its notebook. With each token of the answer it gets **a little longer**, and at the end it is thrown away. How long will it be? Nobody knows before, not even the model.", "idea": "You have to plan for something you cannot know.", "panel": "grow" }, { "from": "router", "to": "static", "msg": "A book for each", "kind": "how it works", "t": "To be on the safe side", "say": "So the server is careful. For each chat it keeps **a whole book free**, for the longest chat that is allowed. That is 537 MB. A usual chat fills 147 of them, and the rest stays empty, but nobody else may use it.", "idea": "Safe, and very generous with something dear.", "panel": "kept" }, { "from": "router", "to": "static", "msg": "Full of nothing", "kind": "problem", "t": "Ten chats, and no room", "say": "A little more than one a second come, and **the memory is full** after ten chats. Look at the map: red is kept and empty. The GPU could do three times as many, if it only had somewhere to write.", "idea": "It is not full. It is reserved.", "set": { "rps": 1.2 }, "panel": "kept" }, { "from": "router", "to": "static", "msg": "Pages", "kind": "solution", "t": "You get one when you need one", "say": "Now memory is handed out **in small pages** of sixteen tokens. Whoever writes on gets the next one. Nobody keeps anything for later. Suddenly 37 chats fit, on the same GPU, and the line is gone.", "idea": "Do not book a hall for a talk of unknown size.", "set": { "page": 1 }, "panel": "kept" }, { "from": "router", "to": "static", "msg": "The list", "kind": "insight", "t": "They need not lie together", "say": "Ann's first page is here, her second one over there. That does not matter, because **a list** knows where each of them is. And when Ann is done, all her pages are free at once, for whoever comes next. No gaps are left that fit nobody.", "idea": "Your computer has done this with its own memory for sixty years.", "panel": "list" }, { "from": "router", "to": "static", "msg": "The same words", "kind": "problem", "t": "Thirty-seven times the same page", "say": "Two and a bit come each second, and it is full again. But look at what is written there: each chat begins with **the same five hundred tokens**, the rules. They lie in the memory once for each chat, and each time the GPU has read them anew.", "idea": "It has learned the same poem thirty-seven times.", "set": { "rps": 2.4 }, "panel": "share" }, { "from": "router", "to": "static", "msg": "Once for all", "kind": "solution", "t": "Everybody looks at the same page", "say": "The pages with the rules are **kept once**, and all lists point to them. Only what comes after is one's own. Now 66 chats fit, nearly twice as many. And the GPU need not read the rules again, so the first token comes sooner too.", "idea": "What is the same for all is needed only once.", "set": { "share": 1 }, "panel": "share" }, { "from": "router", "to": "static", "msg": "Forty customers", "kind": "problem", "t": "Forty different beginnings", "say": "It goes well, and **forty customers** come, each with rules of their own. Two GPUs share the work, and any chat can go to either. So in the end both keep all forty starts. That fills half of the room, and only a few chats fit next to it.", "idea": "Now the shared pages take the place of people.", "set": { "kinds": 40, "n": 2, "rps": 4 }, "panel": "send" }, { "from": "router", "to": "static", "msg": "To where it is", "kind": "solution", "t": "Ann always goes to the left", "say": "The router remembers **where which start lies**, and sends people there. Each GPU keeps only twenty of them, and has more room for chats. If one of them gets too full, a chat may go to the other one all the same.", "idea": "Bring the people to the page, not the page to the people.", "set": { "send": "same" }, "panel": "send" }, { "from": "router", "to": "static", "msg": "How large?", "kind": "trade-off", "t": "A page of sixteen tokens", "say": "The last page of each chat is **only half full**, on average. With large pages, that is a lot of empty paper. With tiny ones, the list gets very long, and the GPU jumps around in it. Sixteen tokens lose next to nothing, and most servers use about that.", "idea": "Small enough to waste nothing, large enough to be found.", "panel": "size" }, { "from": "router", "to": "static", "msg": "All together", "kind": "complete design", "t": "The complete design", "say": "Pages when they are needed, the same beginning kept once, and a router that knows where it is. The same two GPUs do more than **four times** as much as with whole books.", "idea": "Keep nothing for somebody who may never come.", "panel": "sum" }] }], "play": { "intro": "Two H100 pools run the same 8B model for a support bot whose prompts all start with the same 500-token instructions. One reserves the full 4,096-token window per request; the other uses a paged cache with prefix caching. Capacities come from the memory maths.", "rps": 100, "flow": [{ "name": "Bot on the reserved-cache pool", "share": 0.5, "path": ["router", "static"] }, { "name": "Bot on the paged pool", "share": 0.5, "path": ["router", "paged"] }], "node": [{ "id": "static", "n": 4, "serve": { "gpu": "h100", "model": "8b", "prompt": 1e3, "output": 250, "paged": false } }, { "id": "paged", "n": 2, "serve": { "gpu": "h100", "model": "8b", "prompt": 1e3, "output": 250, "shared": 500 } }], "goal": [{ "text": "Push traffic until the **Reserved-cache server** pool goes past 100%.", "overload": "static", "hold": 2 }, { "text": "Serve **300** requests a second with under **1%** errors.", "rps": 300, "err": 1, "win": "About 7 reserved-cache servers but only about 4 paged ones with the shared prefix for the same half of the traffic." }, { "text": "At **300** a second, **kill a server** and keep errors under **1%**.", "rps": 300, "killed": true, "err": 1 }] } } });

// src/js/14-kv-paging.js
{
  let run = function(c, n, seed, keep = true) {
    const M = solve(c), z = keep ? zoom(c) : 1;
    return kaiTalk({ n, rate: c.rps / z, seed, keep, path: ["u", "rt", "gpu"], seats: Math.max(1, Math.round(M.seats * c.n / z)), read: M.S.prefill, write: M.gen - M.S.prefill, say: 14 });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", "People", ...kAt(0, 0), { tag: "" })], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c);
    N.push(kPart("rt", "gateway", "Router", ...kAt(3.7, 0), { tag: c.send === "same" ? "knows the starts" : "" }), kPart("gpu", "gpu", c.n > 1 ? c.n + " GPUs" : "One GPU", ...kAt(7.4, 0), Object.assign({ n: Math.min(4, c.n), pips: DOTS }, kLoad(M.use))));
    E.push(["u", "rt"], ["rt", "gpu"]);
    if (c.page) {
      N.push(kPart("mem", "cache", tight ? "Page list" : "List of pages", ...kAt(7.3, 2.7), { low: 1, small: 1, tag: kN(M.seats) + " chats" }));
      E.push(["gpu", "mem"]);
    }
    return { nodes: N, edges: E };
  };
  const P = 1e3, O = 250, SAME = 500, KINDS = 40, DOTS = 8;
  const base = { rps: 0.4, page: 0, share: 0, kinds: 1, n: 1, send: "any", size: 16 };
  const solve = kKeep((c) => {
    const tok = aiServe({ gpu: "l4" }).kvTok, here = c.kinds === 1 ? 1 : c.send === "same" ? c.kinds / c.n : c.kinds, sh = c.page && c.share ? SAME : 0, waste = c.page && c.size > 16 ? c.size / 2 : 0;
    const o = { gpu: "l4", prompt: P, output: O, paged: !!c.page, shared: sh, extra: sh ? (here - 1) * sh * tok : 0 }, probe = aiServe(o);
    if (waste) o.extra += probe.batch * waste * tok;
    const L = kaiLoad(Object.assign(o, { rps: c.rps, n: c.n })), S = L.S, real = tok * (P - sh + O / 2), all = S.mem;
    const r = { S, tok, here, use: L.use, busy: L.use, seats: S.batch, can: S.rps, top: S.rps * c.n, each: kaiEach(S), one: c.page ? real : S.kvSeq, real, starts: sh * here * tok, left: all - S.weights, all, words: L.words, gen: L.gen, B: Math.min(L.B, S.batch), waste, bad: 0, filled: c.page ? 1 - waste * tok / (real + waste * tok) : real / S.kvSeq };
    return L.stuck ? Object.assign(r, { stuck: true, come: c.rps, out: r.top }) : r;
  });
  const zoom = (c) => Math.max(1, solve(c).seats * c.n / DOTS), thin = (c) => Math.max(1, Math.round(zoom(c)));
  const like = (c, o) => solve(Object.assign({}, c, o));
  const map = (c, M) => {
    const full = M.stuck ? M.seats : Math.max(1, M.B), w = M.S.weights / M.all, k = full * M.real / M.all, s = M.starts / M.all, r = c.page ? full * M.waste * M.tok / M.all : full * (M.one - M.real) / M.all;
    return kaiMap([["w", w, "the model"], ["s", s, s ? "shared" : ""], ["k", k, "written on"], ["r", r, r > 4e-3 ? "empty" : ""], ["f", Math.max(0, 1 - w - k - s - r), ""]]);
  };
  const PANELS = {
    grow: (c, M) => ["A notebook that grows", kBars([[" At the start", P, kN(P) + " tokens"], ["Half way", P + O / 2, kN(P + O / 2) + " tokens"], ["At the end", P + O, kN(P + O) + " tokens"]]) + kRow("Each token", Math.round(M.tok / 1024) + " KB") + kRow("How long?", "nobody knows", "warm") + kRow("The longest allowed", kN(AI_STATIC_CTX) + " tokens")],
    kept: (c, M) => [c.page ? "Loose pages" : "A whole book for each", map(c, M) + kRow(c.page ? "One chat takes" : "Kept for each chat", kaiMb(M.one), c.page ? "good" : "bad") + kRow("Really written on", kaiMb(M.real)) + kRow("Empty", kPct(1 - M.filled), M.filled < 0.5 ? "bad" : "good") + kRow("Room for", M.seats + " chats", M.seats < 20 ? "bad" : "good") + kRow("It can do", M.can.toFixed(2) + " a second", M.stuck ? "bad" : "good")],
    list: (c, M) => ["The list of pages", kRow("Page 1 of Ann", "is at 812") + kRow("Page 2 of Ann", "is at 17") + kRow("Page 1 of Ben", "is at 813") + kRow("A page holds", c.size + " tokens, " + kaiMb(c.size * M.tok)) + kRow("Ann is done", "her pages are free", "good") + kRow("Side by side?", "does not matter", "good")],
    share: (c, M) => {
      const a = like(c, { share: 0 }), b = like(c, { share: 1 });
      return ["The same first page", map(c, M) + kRow("“You are a helpful …”", SAME + " tokens") + kRow("Is kept", c.share ? "once for all" : "once for each", c.share ? "good" : "bad") + kBars([["Each their own", a.seats, a.seats + " chats", "", !c.share], ["Shared", b.seats, b.seats + " chats", "good", !!c.share]]) + kRow("And read", c.share ? "only once" : "each time", c.share ? "good" : "")];
    },
    send: (c, M) => {
      const a = like(c, { send: "any" }), b = like(c, { send: "same" });
      return ["Where does it go?", kRow("Customers, own rules", c.kinds) + kRow("Kept on each GPU", Math.round(M.here) + " starts", M.here > 20 ? "bad" : "good") + kRow("They take", kaiMb(M.starts)) + kBars([["Anywhere", a.top, a.top.toFixed(1) + "/s", "bad", c.send === "any"], ["To its start", b.top, b.top.toFixed(1) + "/s", "good", c.send === "same"]]) + kRow("If it is full", "go elsewhere", "warm")];
    },
    size: (c, M) => ["How large is a page?", kBars([16, 128, 512].map((s) => {
      const X = like(c, { size: s });
      return [s + " tokens", X.seats, X.seats + " chats", s === 512 ? "bad" : "", c.size === s];
    })) + kRow("The last page", "is half empty") + kRow("Pages for a chat", Math.ceil((P + O) / c.size)) + kRow("Small pages", "a longer list") + kRow("Large pages", "more empty space")],
    sum: (c, M) => {
      const a = solve(Object.assign({}, base, { rps: c.rps, n: c.n }));
      return ["The whole design", map(c, M) + kBars([["Whole books", a.top, a.top.toFixed(1) + "/s", "bad"], ["Shared pages", M.top, M.top.toFixed(1) + "/s", "good"]]) + kRow("Chats on each", `${M.seats} instead of ${a.seats}`, "good") + kRow("An answer costs", kaiUsd(M.each), "good") + kRow("Before", kaiUsd(a.each), "bad")];
    }
  };
  SD_LIVE["kv-paging"] = {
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
    cards: (c, M) => [{ k: "rps", t: "Chats", v: c.rps, fmt: (v) => v.toFixed(1) + "/s", tone: "" }, { k: "fill", t: "Of the kept memory is used", v: M.filled, fmt: kPct, tone: M.filled < 0.5 ? "bad" : M.filled < 0.9 ? "warm" : "good" }, { k: "seats", t: "Room on each GPU", v: M.seats, fmt: (v) => kN(v) + " chats", tone: M.seats < 20 ? "bad" : "good" }, { k: "top", t: "It can do", v: M.top, fmt: (v) => v.toFixed(1) + "/s", tone: M.stuck ? "bad" : "good" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Chats", (v) => v.toFixed(1) + "/s"], ["page", "Memory is given out", (v) => v ? "page by page" : "as a whole book"], ["share", "The same start", (v) => v ? "is kept once" : "is kept by each"], ["kinds", "Customers with own rules", kN], ["n", "GPUs", kN], ["send", "A chat goes", (v) => v === "any" ? "anywhere" : "where its start is"], ["size", "Tokens on a page", kN]], [["Room on each GPU", (M) => M.seats, (v) => kN(v) + " chats", false], ["It can do", (M) => M.top, (v) => v.toFixed(1) + "/s", false], ["An answer costs", (M) => M.each, kaiUsd, true]]),
    operate: {
      start: { rps: 1.2, kinds: 40, n: 1 },
      rps: [0.2, 10],
      rate: "Chats",
      panels: [["kept", "The memory"], ["share", "The start"], ["send", "The router"], ["size", "The page"]],
      counts: [{ k: "n", t: "GPUs", most: 4 }],
      segs: [{ k: "page", t: "Memory is given out", o: [[0, "As whole books"], [1, "Page by page"]] }, { k: "share", t: "The same start", when: (S) => !!S.page, o: [[0, "Kept by each"], [1, "Kept once"]] }, { k: "send", t: "A chat goes", when: (S) => !!S.page && !!S.share, o: [["any", "Anywhere"], ["same", "To its start"]] }, { k: "size", t: "Tokens on a page", when: (S) => !!S.page, o: [[16, "16"], [128, "128"], [512, "512"]] }],
      why(c, M) {
        const e = `${c.n > 1 ? c.n + " GPUs" : "One GPU"} can do **${M.top.toFixed(1)} a second**, and ${c.rps.toFixed(1)} come.`;
        if (!c.page) return `For each chat **${kaiMb(M.one)}** are kept, in case it gets very long. It uses ${kaiMb(M.real)} of them. So after ${M.seats} chats the memory is full of nothing. ${e}`;
        if (!c.share) return `Pages are handed out when they are needed, so ${M.seats} chats fit. But the same ${SAME} tokens are kept **${M.seats} times**. ${e}`;
        if (c.send === "any" && c.n > 1) return `Each GPU keeps the starts of **all ${c.kinds} customers**, ${kaiMb(M.starts)}, because any chat can come to it. ${e}`;
        return `Each GPU keeps ${Math.round(M.here)} starts, once each, and has room for **${M.seats} chats**. ${e}`;
      },
      goals: [
        { text: "Get **1.2 chats** a second through one GPU.", test: (c, M) => c.n === 1 && c.rps >= 1.17 && !M.stuck, win: "Nothing was added. The memory was there all the time, kept free for nobody." },
        { text: "Give each GPU room for **more than 50** chats, with all 40 customers.", test: (c, M) => M.seats > 50 && c.kinds === 40, win: "One copy of a start, and only where its customers go." },
        { text: "Answer **8 a second** with at most 4 GPUs.", test: (c, M) => c.n <= 4 && c.rps >= 7.8 && !M.stuck, win: "Fourteen times as many as with whole books on one GPU." }
      ]
    }
  };
}
