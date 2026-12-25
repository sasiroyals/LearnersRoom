import {
  kaiGb,
  kaiStops,
  kaiUsd
} from "./c.6LWOTPDQ.js";
import "./c.IP2AQQSF.js";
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
  kRow
} from "./c.ZRJI6443.js";
import {
  SD_CONCEPTS
} from "./c.FO75J3R7.js";
import "./c.MDPNK7B2.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.ai.heavy.15.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "index-freshness": { "learn": { "idea": ["Stale retrieval gives confidently wrong answers. Stream changes into the index: **change data capture** turns every insert, update and delete into an ordered event, a queue absorbs bursts, and workers re-chunk, embed and replace a document's chunks by **document id**. Average load is small; size for bulk imports.", "**Deletes** must take effect at once: remove the document's chunks (HNSW marks them deleted and compacts later), and expire every other copy, such as answer caches.", "A new embedding model makes every vector incomparable with the old ones. Build a **new index** beside the live one, dual-write changes to both, check it on evaluation questions, then switch questions and index together, keeping the old one briefly for roll-back."], "flow_title": "Keeping retrieval current", "flow": [{ "t": "Capture", "d": "every change as an ordered event" }, { "t": "Replace", "d": "a document's chunks by document id" }, { "t": "Delete now", "d": "tombstones, then compaction" }, { "t": "New model", "d": "new index, dual-write, switch together" }], "key": [{ "term": "Change data capture", "means": "Reading a database's log to publish every change as an event." }, { "term": "Upsert", "means": "Insert, or replace if the id exists." }, { "term": "Tombstone", "means": "A marker that hides a deleted item until the index is compacted." }, { "term": "Dual-write", "means": "Writing every change to both the old and the new index during a migration." }, { "term": "Blue/green index", "means": "Building the new index beside the live one and switching in one step." }], "numbers": ["100,000 changed documents a day: about **857,000** chunks, about **10** a second on average, **42 minutes** of one L4.", "Nightly rebuild: answers wrong for about **12 hours** on average, up to a day.", "Re-embedding 42.9 million chunks (17.1 billion tokens): about **35** L4-hours with the base encoder, **106** with the large one.", "On 16 L4s the large model takes about **6.6 hours** and **$85**."], "how_intro": "The chapters on the left, explained. Press Watch it to replay one.", "how": [{ "title": "Stream changes", "text": ["Change capture, queue, workers, replace by document id.", "Seconds instead of a day."], "sim": "live" }, { "title": "Deletes", "text": ["Remove at once; compact later.", "Expire caches and copies too."], "sim": "live" }, { "title": "Re-embedding", "text": ["A new model needs a new index.", "Build beside, dual-write, switch together."], "sim": "live" }], "choose": [{ "q": "Policies change during the day, and the index is rebuilt nightly. Users quote wrong limits. What do you build?", "option": [{ "name": "Change data capture into a queue, workers replacing each document's chunks", "grade": "Strong", "text": "Seconds of staleness; the average load is small.", "sim": "live" }, { "name": "Rebuild the whole index every hour", "grade": "Weak", "text": "Still up to an hour wrong, and re-embedding everything hourly wastes GPU time on unchanged text." }] }, { "q": "You want to adopt a new embedding model. How do you roll it out?", "option": [{ "name": "Re-embed all chunks into a new index, dual-write changes, evaluate, then switch questions and index together", "grade": "Strong", "text": "No mixed vectors, and a roll-back path.", "sim": "live" }, { "name": "Re-embed documents gradually in the live index", "grade": "Weak", "text": "For days the index mixes two models' vectors and search quality collapses." }] }], "tradeoffs": [{ "choice": "Updates", "pick": "Streamed by change capture", "over": "Nightly rebuild", "why": "Answers right within seconds; GPU time only for changed text." }, { "choice": "Model upgrade", "pick": "Blue/green index", "over": "In-place re-embedding", "why": "Never mixes vector spaces; instant roll-back." }], "related": [], "interview": { "intro": "Freshness separates a demo from a product. Say how changes and deletes flow, and how you change the embedding model.", "when": ["Documents change often.", "Compliance or privacy deletions.", "Asked about upgrading the embedding model."], "say": [{ "weak": "We re-index every night.", "strong": "Change data capture puts each change on a queue; workers replace the document's chunks by id, so answers update in seconds. 100,000 changes a day is about 10 chunks a second; we size the GPUs for bulk imports." }, { "weak": "We will switch to the new embedding model.", "strong": "We re-embed all 42.9 million chunks into a new index (about 106 L4-hours, about 6.6 hours on 16 GPUs), dual-write changes, evaluate, then switch model and index together." }], "traps": ["Nightly batch rebuilds for content that changes hourly.", "Updating single chunks instead of replacing a document's set.", "Mixing two embedding models' vectors in one index.", "Forgetting caches when deleting."] }, "check": [{ "q": "Why replace all of a document's chunks when it changes?", "options": ["It is cheaper", "Chunk boundaries move, so old chunks do not match new ones", "Indexes require it"], "answer": 1, "why": "Key chunks by document id and replace the set." }, { "q": "What does a tombstone do in an HNSW index?", "options": ["Hides a deleted vector from searches until compaction", "Backs up the index", "Speeds up inserts"], "answer": 0, "why": "The graph is repaired later." }, { "q": "A new embedding model is adopted. What must happen?", "options": ["Only new documents use it", "Every chunk is re-embedded into a new index, then questions and index switch together", "Nothing"], "answer": 1, "why": "Vectors from different models cannot be compared." }, { "q": "About how many chunks a second do 100,000 changed documents a day produce on average?", "options": ["About 10", "About 1,000", "About 100,000"], "answer": 0, "why": "857,000 chunks ÷ 86,400 seconds." }] }, "sim": [{ "id": "live", "title": "Yesterday's answer, live", "live": "index-freshness", "intro": "Your assistant finds the right page and answers from it. At ten in the morning somebody raises the hotel limit in London from £180 to £200. At eleven Ann asks. The page is right, the model is good, and the answer is still wrong.", "outro": "Follow the changes, keep large and small apart, hide what is deleted, and build the new beside the old. Now keep it fresh yourself.", "step": [{ "from": "db", "to": "cdc", "msg": "One hour ago", "kind": "problem", "t": "The page says 200, the answer says 180", "say": "The store is built **once a night**. That was last night, and the limit was changed this morning. So Ann reads £180, with a neat link to a page that says £200. She will have to wait until tomorrow for the right answer.", "idea": "A copy only knows what was true when it was made.", "panel": "old" }, { "from": "db", "to": "cdc", "msg": "Fifty thousand", "kind": "impact", "t": "Always the wrong ones", "say": "In your company about **100,000 pages change every day**. So at any moment, some 50,000 are old in the store. That is only one in a hundred. But nobody asks about the page that has been the same for years. They ask about what is new.", "idea": "The few that are old are the ones people need.", "panel": "wrong" }, { "from": "db", "to": "cdc", "msg": "As it happens", "kind": "solution", "t": "Follow every change", "say": "The database writes down **each change** anyway. You read along, put it into a line, and an encoder does it at once. That is about ten pieces a second, and one small GPU can do 344. Now the new limit is found after two seconds.", "idea": "The same work, only not all at night.", "set": { "how": "live" }, "panel": "live" }, { "from": "db", "to": "cdc", "msg": "Nine for nine", "kind": "how it works", "t": "Replace the whole page", "say": "A page is nine pieces. If one sentence gets longer, **all the cuts move**, and the new pieces do not match the old. So you do not look for the one that changed. You put in the nine new ones and take out all the old, by the number of the page.", "idea": "Do not mend a label. Print a new one.", "panel": "page" }, { "from": "db", "to": "cdc", "msg": "A large import", "kind": "problem", "t": "A million pages stand in front", "say": "Then somebody moves an old archive over: **a million pages at once**. They all go into the same line, and one encoder needs seven hours. A small change that comes now has to wait behind them for hours.", "idea": "One removal van blocks the whole street.", "set": { "bulk": 1 }, "panel": "bulk" }, { "from": "db", "to": "cdc", "msg": "Two lines", "kind": "solution", "t": "Small changes go first", "say": "So you give the archive **a line of its own**, for things that can wait. The encoder takes from it only when there is nothing else to do. The archive takes just as long, and nobody minds. Ann's change is found in two seconds again.", "idea": "Let those with one thing go first.", "set": { "lane": 1 }, "panel": "bulk" }, { "from": "db", "to": "cdc", "msg": "Deleted", "kind": "problem", "t": "And still found", "say": "Ben's pay slip was in there by mistake, and somebody deletes it. **The page is gone, but its pieces are not**, until their turn comes. If something gets stuck, they stay much longer. And for a page like this one, a few seconds are too many.", "idea": "Deleting the book does not empty the card index.", "set": { "bulk": 0, "gone": 1 }, "panel": "gone" }, { "from": "db", "to": "cdc", "msg": "Skip it", "kind": "solution", "t": "Not found from this moment on", "say": "You keep **a list of deleted pages**, and each search leaves them out at once. The pieces are really removed later, when there is time. The caches forget it now, too, and the backups when their time is up.", "idea": "First hide it, then clean up.", "set": { "hide": 1 }, "panel": "gone" }, { "from": "db", "to": "cdc", "msg": "A better encoder", "kind": "problem", "t": "The old numbers do not fit", "say": "Now there is **a better encoder**, and you put it in for the questions. But the store is full of numbers from the old one. They do not fit together, and Ann finds nothing any more. All 43 million pieces have to be done again.", "idea": "You cannot change half of a language.", "set": { "model": "swap", "gone": 0 }, "panel": "model" }, { "from": "db", "to": "cdc", "msg": "Beside it", "kind": "solution", "t": "Build the new one, then switch", "say": "You leave everything as it is and **build a second store beside it**. Sixteen GPUs need seven hours and cost less than a hundred dollars. New changes go into both. Then you try your test questions, and switch over in one go.", "idea": "Print all the labels first. Then swap them.", "set": { "model": "beside" }, "panel": "beside" }, { "from": "db", "to": "cdc", "msg": "All together", "kind": "complete design", "t": "The complete design", "say": "**Every change is followed**, what can wait has its own line, deleted pages are hidden at once, and a new encoder gets a new store. If one night is fresh enough for you, do that. But look at how little it saves.", "idea": "The answer is only as good as the last change it has seen.", "set": { "model": "none", "lane": 1, "hide": 1 }, "panel": "sum" }] }], "play": { "intro": "The update path on a busy day: chunks a second from change capture through the workers and embedding GPUs into the live index. A bulk import can multiply the usual 10 a second many times.", "rps": 100, "flow": [{ "name": "Changed chunk", "share": 1, "path": ["cdc", "queue", "worker", "embed", "blue"] }], "node": [{ "id": "worker", "n": 2 }, { "id": "embed", "n": 1, "max": 60, "embed": { "model": "base", "chunk": 400 } }, { "id": "blue", "n": 2, "vec": { "n": 42857143, "dims": 768 } }], "goal": [{ "text": "Push updates until the **embedding service** goes past 100%.", "overload": "embed", "hold": 2 }, { "text": "Absorb a bulk import of **3,000** chunks a second with under **1%** errors.", "rps": 3e3, "err": 1, "win": "About 9 L4s: a 5-million-document re-import in about 4 hours." }, { "text": "At **2,000** a second, **kill a server** and keep errors under **1%**.", "rps": 2e3, "killed": true, "err": 1 }] } } });

// src/js/14-index-freshness.js
{
  let run = function(c, n, seed, keep = true) {
    const M = solve(c), z = keep ? thin(c) : 1, H = 420, night = c.how === "night";
    if (!keep) return kaiStops({ n, rate: 1, seed, front: ["u", "app"], stops: [["v", 1e-3, 0]] });
    const q = kaiStops({ n, rate: 1, seed, keep, look: H, even: 1, front: ["u", "app"], stops: (s, r) => {
      r.end = M.lost ? "fail" : night || c.bulk && !c.lane || M.stuck || c.gone && !c.hide ? "wait" : "res";
      return [["v", 0.15, 0]];
    } });
    const add = (t0, leg) => q.push({ t0, t3: leg[leg.length - 1][4], show: leg[leg.length - 1][4], bg: 1, leg }), end = n * 1e3 + 4e3;
    if (!night) for (let t = 200, i = 0; t < end; t += 1150, i++) {
      const go = (a, b, k, cls) => [0, a, b, t + k * H, t + k * H + H, cls, false], leg = [go("db", "line", 0, "cdc"), go("line", "em", 1.3, "cdc"), go("em", "v", 2.8, "res")];
      if (c.model === "beside") leg.push(go("em", "v2", 2.8, "res"));
      add(t, leg);
    }
    if (c.bulk && !night) for (let t = 0; t < end; t += 130) add(t, [[0, "db", c.lane ? "slow" : "line", t, t + H, "req", false], [0, c.lane ? "slow" : "line", "em", t + H * 1.4, t + H * 2.4, "req", false], [0, "em", "v", t + H * 2.8, t + H * 3.8, "res", false]]);
    if (c.model === "beside") for (let t = 60; t < end; t += 210) add(t, [[0, "db", "em2", t, t + H * 1.6, "up", false], [0, "em2", "v2", t + H * 1.9, t + H * 2.9, "up", false]]);
    return q.sort((a, b) => a.t0 - b.t0);
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", "Ann", ...kAt(0, 2.4))], G = [];
    if (c.off) return { nodes: N, edges: G };
    const M = solve(c), night = c.how === "night", two = c.model === "beside";
    N.push(kPart("app", "app", tight ? "Answers" : "Answers questions", ...kAt(3.4, 2.4), { tag: c.gone && c.hide ? "skips deleted ones" : "" }), kPart("v", "vector", "Store", ...kAt(7.6, two ? 1.8 : 1.4), { tag: M.lost ? "old numbers" : night ? "from last night" : "", state: M.lost ? "over" : night ? "warm" : "ok" }), kPart("db", "sql", "Pages", ...kAt(0, -0.9), { tag: kN(DOCS) }));
    G.push(["u", "app"], ["app", "v"]);
    N.push(kPart("em", "embed", c.n > 1 ? c.n + " encoders" : "Encoder", ...kAt(5.4, -0.9), Object.assign({ n: Math.min(3, c.n) }, night ? { tag: "works at night" } : c.bulk ? { tag: "100% busy", state: c.lane ? "warm" : "hot" } : kLoad(M.use))));
    G.push(["em", "v"]);
    if (night) G.push(["db", "em"]);
    else {
      N.push(kPart("line", "queue", "Changes", ...kAt(2.7, -0.9), c.bulk && !c.lane ? { tag: "1M are waiting", state: "over" } : { tag: "" }));
      G.push(["db", "line"], ["line", "em"]);
    }
    if (c.bulk && c.lane && !night) {
      N.push(kPart("slow", "queue", "Can wait", ...kAt(2.5, -3.5), { small: 1, tag: "1M" }));
      G.push(["db", "slow"], ["slow", "em"]);
    }
    if (two) {
      N.push(kPart("em2", "embed", "New encoder", ...kAt(3.6, -3.4), { small: 1, n: 3, tag: "16 GPUs" }), kPart("v2", "vector", "New store", ...kAt(8.6, -1.9), { tag: "is being built", state: "warm" }));
      G.push(["db", "em2"], ["em2", "v2"], ["em", "v2"]);
    }
    return { nodes: N, edges: G };
  };
  const DOCS = 5e6, TOKENS = 3e3, CHUNK = 400, FRESH = 350, FIX = 2, BULK = 1e6, NIGHT = 86400;
  const PIECES = Math.ceil(TOKENS / FRESH), ALL = DOCS * TOKENS / FRESH;
  const base = { rps: 1.2, how: "night", bulk: 0, lane: 0, n: 1, gone: 0, hide: 0, model: "none" };
  const B = aiEmbed({ chunk: CHUNK }), L = aiEmbed({ model: "large", chunk: CHUNK });
  const solve = kKeep((c) => {
    const one = B.chunkS / PIECES, cap = c.n * one, use = c.rps / cap, night = c.how === "night", svc = 1 / one, free = Math.max(0, cap - c.rps);
    const bulkS = c.bulk ? free > 0 ? BULK / free : Infinity : 0, lag = night ? NIGHT / 2 : FIX + svc + svc / c.n * use / Math.max(1e-9, 1 - use) / 2, wait = !night && c.bulk && !c.lane ? lag + bulkS / 2 : lag;
    const o = { cap, one, use, wait, bulkS, busy: c.bulk && !night ? 0.999 : use, pieces: c.rps * PIECES, bad: 0, wrong: Math.round(c.rps * wait), V: aiVector({ n: ALL }), V2: aiVector({ n: ALL, dims: AI_ENCODERS.large.dims }), gpuH: ALL * CHUNK / L.tokS / 3600, ghost: c.gone && !c.hide ? wait : 0, lost: c.model === "swap" ? 1 : 0, month: B.usdHour * 730 * c.n, nightH: c.rps * 86400 / cap / 3600 };
    return use >= 1 && !night ? Object.assign(o, { stuck: true, come: c.rps, out: cap, wait: Infinity }) : o;
  });
  const age = (s) => !isFinite(s) ? "ever longer" : s < 90 ? s.toFixed(s < 10 ? 1 : 0) + " s" : s < 5400 ? Math.round(s / 60) + " min" : (s / 3600).toFixed(s < 36e3 ? 1 : 0).replace(/\.0$/, "") + " hours";
  const thin = (c) => Math.max(1, Math.round(c.rps / 1.2));
  const like = (c, o) => solve(Object.assign({}, c, o));
  const PANELS = {
    old: (c, M) => ["A price has changed", kRow("10:00", "£180 becomes £200") + kRow("11:00", "Ann asks") + kRow("The page says", "£200", "good") + kRow("The store says", c.how === "night" ? "£180" : "£200", c.how === "night" ? "bad" : "good") + kRow("It is built", c.how === "night" ? "once a night" : "as things change") + kRow("Old for", age(M.wait), M.wait > 600 ? "bad" : "good")],
    wrong: (c, M) => ["How many are old?", kRow("Pages", kN(DOCS)) + kRow("Change in a day", kN(c.rps * 86400)) + kRow("Old at any moment", kN(M.wrong), M.wrong > 1e3 ? "bad" : "good") + kRow("Of all pages", kPct(M.wrong / DOCS)) + kRow("People ask", "about what is new", "warm")],
    live: (c, M) => {
      const a = like(c, { how: "night" });
      return ["As it happens", kRow("One page", PIECES + " pieces") + kRow("Pieces a second", kN(M.pieces)) + kRow("An encoder does", kN(B.chunkS), "good") + kRow("It is", kPct(M.use) + " busy", "good") + kBars([["Once a night", a.wait, age(a.wait), "bad"], ["As it happens", M.wait, age(M.wait), "good", true]])];
    },
    page: () => ["A page is replaced", kRow("Old pieces of it", "9") + kRow("New ones", "9, cut elsewhere", "warm") + kRow("First", "the new ones go in") + kRow("Then", "all old ones go out", "good") + kRow("By", "the number of the page") + kRow("Sent twice?", "nothing happens", "good")],
    bulk: (c, M) => ["A million at once", kRow("They bring", kN(BULK) + " pages") + kRow("An encoder does", kN(M.one) + " a second") + kRow("That takes", age(M.bulkS), "bad") + kBars([["One line", like(c, { lane: 0 }).wait, age(like(c, { lane: 0 }).wait), "bad", !c.lane], ["Two lines", like(c, { lane: 1 }).wait, age(like(c, { lane: 1 }).wait), "good", !!c.lane]]) + kRow("Shown", "a small change waits")],
    gone: (c, M) => ["A page is deleted", kRow("Ben’s pay", "there by mistake") + kRow("The page", "is gone") + kRow("Its pieces", c.hide ? "are skipped at once" : "can still be found", c.hide ? "good" : "bad") + kRow("For", c.hide ? "not a moment" : age(M.ghost) + ", if all goes well", c.hide ? "good" : "bad") + kRow("Really removed", "later, in peace") + kRow("Do not forget", "caches and copies", "warm")],
    model: (c, M) => ["A better encoder", kRow("The old one", "768 numbers") + kRow("The new one", kN(AI_ENCODERS.large.dims) + " numbers") + kRow("Do they fit?", "not at all", "bad") + kRow("Pieces to do again", kN(ALL), "bad") + kRow("On one GPU", age(M.gpuH * 3600), "bad") + kRow("Ann gets", M.lost ? "nothing useful" : "the usual", M.lost ? "bad" : "good")],
    beside: (c, M) => ["Build it beside the old", kBars([1, 4, 16].map((n) => [n + (n > 1 ? " GPUs" : " GPU"), M.gpuH / n, age(M.gpuH * 3600 / n), "", n === 16])) + kRow("It costs", kaiUsd(M.gpuH * L.usdHour), "good") + kRow("Two stores", `${kaiGb(M.V.bytes)} + ${kaiGb(M.V2.bytes)}`, "warm") + kRow("New changes go", "into both") + kRow("Then", "try, and switch over", "good") + kRow("If it is worse", "switch back", "good")],
    need: (c, M) => ["How fresh does it have to be?", kRow("A price, a rule", "seconds") + kRow("A handbook", "a night is fine") + kRow("A deleted page", "at once", "bad") + kRow("An encoder costs", kaiUsd(B.usdHour * 730) + " a month") + kRow("At night it works", age(M.nightH * 3600)) + kRow("So it saves", "less than you think", "warm")],
    sum: (c, M) => ["The whole design", kRow("A change is found", "after " + age(M.wait), "good") + kRow("A deleted page", c.hide ? "is gone at once" : "lingers", c.hide ? "good" : "bad") + kRow("Imports", c.lane ? "have their own line" : "block the line", c.lane ? "good" : "bad") + kRow("New encoder", "gets a new store") + kRow("In a month", kaiUsd(M.month))]
  };
  SD_LIVE["index-freshness"] = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    slow: 1,
    thin,
    legend: [["cdc", "a changed page"], ["wait", "an old answer"]],
    warm: () => 6e3,
    cards: (c, M) => [{ k: "wait", t: "A change is found after", v: M.wait, fmt: age, tone: M.wait > 600 ? "bad" : M.wait > 60 ? "warm" : "good" }, { k: "wrong", t: "Pages that are old now", v: M.wrong, fmt: (v) => isFinite(v) ? kN(v) : "more and more", tone: M.wrong > 1e3 ? "bad" : "good" }, { k: "busy", t: "Encoders", v: M.busy, fmt: (v) => kPct(v > 0.99 && v < 1 ? 1 : v) + " busy", tone: M.busy > 0.9 ? "bad" : "good" }, { k: "ghost", t: "Deleted pages", v: M.ghost, fmt: (v) => v ? "found" : c.gone ? "gone" : "none", tone: M.ghost ? "bad" : c.gone ? "good" : "" }],
    diff: (a, A, b, B2) => kDiff(a, A, b, B2, [["rps", "Pages that change", (v) => kN(v * 86400) + " a day"], ["how", "The store is renewed", (v) => v === "night" ? "once a night" : "as things change"], ["bulk", "A million pages", (v) => v ? "come at once" : "are done"], ["lane", "Small changes", (v) => v ? "have their own line" : "stand in the same line"], ["n", "Encoders", kN], ["gone", "A page", (v) => v ? "was deleted" : "stays"], ["hide", "Deleted pages", (v) => v ? "are skipped at once" : "wait their turn"], ["model", "A new encoder", (v) => ({ none: "is not needed", swap: "reads the old store", beside: "gets its own store" })[v]]], [["A change is found after", (M) => M.stuck ? null : M.wait, age, true], ["Pages that are old", (M) => M.stuck ? null : M.wrong, kN, true], ["Encoders", (M) => M.busy, (v) => kPct(v > 0.99 && v < 1 ? 1 : v) + " busy", true]]),
    operate: {
      start: { rps: 10 },
      rps: [1, 200],
      rate: "Changed pages",
      panels: [["old", "One change"], ["live", "The work"], ["bulk", "A large import"], ["beside", "A new encoder"]],
      counts: [{ k: "n", t: "Encoders", most: 12 }],
      segs: [{ k: "how", t: "The store is renewed", o: [["night", "Once a night"], ["live", "As it happens"]] }, { k: "bulk", t: "A large import", o: [[0, "None"], [1, "A million pages"]] }, { k: "lane", t: "Small changes", when: (S) => S.how === "live", o: [[0, "In the same line"], [1, "Their own line"]] }, { k: "gone", t: "A page", o: [[0, "Stays"], [1, "Is deleted"]] }, { k: "hide", t: "Deleted pages", o: [[0, "Wait their turn"], [1, "Skipped at once"]] }],
      why(c, M) {
        if (M.stuck) return `${kN(c.rps)} pages change in a second, and ${c.n > 1 ? c.n + " encoders manage" : "the encoder manages"} ${kN(M.cap)}. The line gets longer all day, and answers get **older and older**.`;
        if (M.ghost) return `The page is deleted, but its pieces are still in the store. For ${age(M.ghost)} people can **still find it**.`;
        if (c.how === "night") return `The store is as old as last night. On average a change waits **${age(M.wait)}**, and at any moment ${kN(M.wrong)} pages are old.`;
        if (c.bulk && !c.lane) return `A million pages stand in the line, and that takes ${age(M.bulkS)}. A small change behind them waits **${age(M.wait)}** on average.`;
        return `A changed page is ${PIECES} pieces. They are found after **${age(M.wait)}**${c.bulk ? ", though a million others are waiting in the slow line" : ""}. The encoders do ${kN(M.pieces)} pieces a second for it.`;
      },
      goals: [
        { text: "Let a change be found in **under 5 seconds**.", test: (c, M) => !M.stuck && M.wait < 5, win: "It is hardly more work than once a night. It is only done at another time." },
        { text: "Keep that up while **a million pages** come at once.", test: (c, M) => !M.stuck && c.bulk && M.wait < 5, win: "What can wait must not stand in front of what cannot." },
        { text: "Now **100 changes** a second, and a **deleted page** is gone at once.", test: (c, M) => c.rps >= 98 && !M.stuck && M.wait < 5 && c.gone && !M.ghost, win: "Skip it when you search. Clean up when you have time." }
      ]
    }
  };
}
