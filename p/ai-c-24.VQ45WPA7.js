import {
  AI_SC_Q,
  aiCos,
  aiSemCache
} from "./c.Y5HVQOAR.js";
import {
  kaiEach,
  kaiLoad,
  kaiPer,
  kaiSec,
  kaiStops,
  kaiUsd
} from "./c.6LWOTPDQ.js";
import "./c.IP2AQQSF.js";
import {
  SD_LIVE,
  aiEmbed,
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
import "./c.RWPEW3MO.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.ai.heavy.24.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "semantic-caching": { "learn": { "idea": ["Exact-text caches rarely hit on natural language: people word the same question differently. A **semantic cache** stores the embedding of each answered question and reuses the answer when a new question's embedding is close enough (cosine similarity at or above a **threshold**).", 'Similar wording is not the same question. "Ship to Canada?" and "Ship to Mexico?" are 0.962 similar in the lab and need different answers. A low threshold gives wrong answers; a high one gives few hits. Requiring the **named things** (country, product, plan) to match lets a lower threshold through safely.', "Cache only answers that are the same for everyone, partition by anything that changes the answer, and expire entries when the facts behind them change. A hit skips the model, so nothing checks it."], "flow_title": "One question", "flow": [{ "t": "Embed", "d": "small encoder, about 5 ms" }, { "t": "Look up", "d": "nearest stored question, about 2 ms" }, { "t": "Check", "d": "threshold and named things" }, { "t": "Hit or miss", "d": "stored answer, or model + store" }], "key": [{ "term": "Semantic cache", "means": "A cache keyed by meaning (an embedding) instead of exact text." }, { "term": "Similarity threshold", "means": "How close a stored question must be to count as a hit." }, { "term": "False hit", "means": "A hit that returns the answer to a different question." }, { "term": "Partitioning", "means": "Separate caches or keys for anything that changes the answer." }, { "term": "Invalidation", "means": "Deleting cached answers when their facts change." }], "numbers": ["In the lab's 17 questions: exact text **1** hit; meaning at 0.80 **12** hits with **4** wrong; at 0.95 with named things **6** hits, none wrong.", "A hit costs about **7 ms** and no GPU; a miss about **$0.00008** of GPU time (8B, 1,000 + 250 tokens)."], "how_intro": "The chapters on the left, explained. Press Watch it to replay one.", "how": [{ "title": "Hit", "text": ["Different words, same meaning.", "No model call."], "sim": "live" }, { "title": "False hit", "text": ["Similar is not the same.", "Check the named things."], "sim": "live" }, { "title": "Safe to cache", "text": ["Only answers that are the same for everyone.", "Expire when facts change."], "sim": "live" }], "choose": [{ "q": "Your semantic cache gave a customer the wrong shipping policy. What do you change?", "option": [{ "name": "Require named things (country, product) to match, keep a high threshold", "grade": "Strong", "text": "Stops near-identical questions with different answers.", "sim": "live" }, { "name": "Lower the threshold for more hits", "grade": "Weak", "text": "More wrong answers." }] }, { "q": "Which answers do you cache?", "option": [{ "name": "General answers that are the same for everyone, expired when their facts change", "grade": "Strong", "text": "Safe and fresh.", "sim": "live" }, { "name": "Everything, including account questions", "grade": "Weak", "text": "One customer's details could reach another." }] }], "tradeoffs": [{ "choice": "Threshold", "pick": "High, plus named-thing checks", "over": "Low for more hits", "why": "A wrong cached answer costs more than a model call." }, { "choice": "Scope", "pick": "General answers only", "over": "Everything", "why": "Personal answers must never cross users." }, { "choice": "Key", "pick": "Meaning", "over": "Exact text", "why": "Exact text hit 1 in 17 in the lab." }], "related": [], "interview": { "intro": "Show both sides of a semantic cache: the GPU it saves and the wrong answers it can give.", "when": ["High-volume assistants with repetitive questions.", "Asked to cut model cost.", "FAQ-style support bots."], "say": [{ "weak": "We cache LLM responses.", "strong": "We cache by meaning with a high similarity threshold and require named things like the country to match, only for answers that are the same for everyone, expired when the policy changes." }, { "weak": "Semantic caching saves money.", "strong": "Each hit skips about $0.00008 of GPU work and answers in about 7 ms, but a hit is never checked, so a false hit is a confidently wrong answer." }], "traps": ["A low threshold chasing hit rate.", "Caching answers that depend on who is asking.", "No invalidation when the facts change."] }, "check": [{ "q": "Why does an exact-text cache rarely hit on chat questions?", "options": ["It is too small", "People word the same question differently", "Hashes collide"], "answer": 1, "why": "That is why the key is an embedding." }, { "q": '"Ship to Canada?" and "Ship to Mexico?" are very similar. What prevents a wrong hit?', "options": ["A lower threshold", "Requiring the named country to match", "A bigger cache"], "answer": 1, "why": "Meaning is close; the answer depends on one word." }, { "q": "Which answer should never be served from a shared cache?", "options": ["Your refund policy", "A customer's order status", "Opening hours"], "answer": 1, "why": "It depends on who asks." }, { "q": "Raising the threshold from 0.80 to 0.98 does what?", "options": ["More hits", "Fewer wrong answers and fewer hits", "Nothing"], "answer": 1, "why": "In the lab: 12 hits with 4 wrong at 0.80, 5 hits with none wrong at 0.98." }] }, "sim": [{ "id": "live", "title": "Asked before, in other words, live", "live": "semantic-caching", "intro": "Your support bot gets the same questions all day long. But people do not use the same words. One asks how long delivery takes, another when the parcel will come. The model writes a new answer each time, and it always says the same.", "outro": "Find it by meaning, check the names, never keep what is private, and forget in time. Now you decide what is near enough.", "step": [{ "from": "users", "to": "app", "msg": "Again and again", "kind": "how it works", "t": "The same answer, written anew", "say": "Seventeen questions come one after another. At nine somebody asks: **how long does delivery take?** Four minutes later: how long is delivery? The model writes both answers from the beginning, word by word, and they say the same.", "idea": "It does not get bored. It does cost you, though.", "panel": "asked" }, { "from": "users", "to": "app", "msg": "The same letters?", "kind": "problem", "t": "Only one is found again", "say": "So you keep each answer, and look whether **the same question** comes again. But people hardly ever type the same. Of the seventeen, only one is letter for letter like an earlier one.", "idea": "Same thought, other words, and the cache is blind.", "set": { "how": "exact" }, "panel": "exact" }, { "from": "users", "to": "app", "msg": "The same meaning", "kind": "solution", "t": "Near enough counts", "say": "Now each question becomes **numbers for its meaning**. If an old one lies near, its answer is sent at once, without the model. That takes 7 milliseconds instead of more than a second. Twelve of the seventeen are found.", "idea": "It does not compare letters. It compares what you want.", "set": { "how": "mean" }, "panel": "mean" }, { "from": "users", "to": "app", "msg": "Mexico", "kind": "problem", "t": "A quick and wrong answer", "say": "But look at the red ones. Somebody asks: do you ship to **Mexico**? Very near lies: do you ship to Canada? So they hear: yes, in five days. You do not ship to Mexico at all. Four of the seventeen got an answer to another question.", "idea": "Nothing is as quick as a wrong answer.", "panel": "wrong" }, { "from": "users", "to": "app", "msg": "Stricter", "kind": "improvement", "t": "Fewer mistakes, fewer finds", "say": "So you draw **the line higher**. From 0.95 on, seven are found again, and two of those are still wrong. From 0.98 on none is wrong, but only five are left. Canada and Mexico differ in a single word, and the numbers hardly see it.", "idea": "One line cannot do it alone.", "set": { "th": 0.95 }, "panel": "line" }, { "from": "users", "to": "app", "msg": "Look at the names", "kind": "solution", "t": "Mexico is not Canada", "say": "So the service also writes down **which things are named**: countries, products, plans. An old answer is only used if they are the same. Now six are found again with the line at 0.95, and none of them is wrong.", "idea": "Near in meaning, and the same in name.", "set": { "ent": 1 }, "panel": "name" }, { "from": "users", "to": "app", "msg": "My order", "kind": "problem", "t": "Ben hears where Ann's parcel is", "say": "Then three in ten ask: **where is my order?** They all use the same words. Ann's answer is kept, and Ben asks a minute later. He hears about Ann's parcel, with her address in it.", "idea": "The same question is not always the same question.", "set": { "own": 1 }, "panel": "own" }, { "from": "users", "to": "app", "msg": "Never keep it", "kind": "solution", "t": "What depends on who asks", "say": "An answer is only kept if it is **the same for everybody**. What uses the customer's own data goes straight to the model, and nothing of it stays. You find a little less again. That is as it should be.", "idea": "When in doubt, do not keep it.", "set": { "priv": 1 }, "panel": "own" }, { "from": "users", "to": "app", "msg": "Fourteen days", "kind": "problem", "t": "The answer has gone stale", "say": "Yesterday you could return things within 30 days, since today it is 14. **The memory still says 30.** So each kept answer knows which pages it came from. When a page changes, its answers are deleted. And after some hours all are forgotten anyway.", "idea": "A good memory also knows how to forget.", "panel": "old" }, { "from": "users", "to": "app", "msg": "Is it worth it?", "kind": "trade-off", "t": "It depends on what people ask", "say": "A support bot hears the same things all day, and **saves a quarter** or more. In a chat about code, hardly anything comes twice. And one wrong answer can cost more than thousands of right ones save. Look at a day of real questions first.", "idea": "Count first, then build.", "panel": "worth" }, { "from": "users", "to": "app", "msg": "All together", "kind": "complete design", "t": "The complete design", "say": "Near in meaning, **the same in name**, nothing private, and nothing old. Then people get their answer before they have sat back, and the model has time for the questions that are really new.", "idea": "Quick is good. Quick and right is what they came for.", "panel": "sum" }] }], "play": { "intro": "Support chat at its busiest. Every question is embedded and looked up; 35% hit (the lab's rate at 0.95 with named things checked) and skip the model. Capacities come from this module's models. Turn the cache off to see what it was saving.", "rps": 100, "flow": [{ "name": "Questions", "share": 1, "path": ["users", "app", "embed", "cache", "gpu"], "cache": "cache", "hit": 0.35 }], "node": [{ "id": "app", "n": 2 }, { "id": "embed", "n": 1, "embed": { "model": "small" } }, { "id": "cache", "n": 1, "vec": { "n": 1e6, "dims": 384 } }, { "id": "gpu", "n": 6, "max": 60, "serve": { "gpu": "h100", "model": "8b", "prompt": 1e3, "output": 250 } }], "goal": [{ "text": "Push traffic until the **model** goes past 100%.", "overload": "gpu", "hold": 2 }, { "text": "Answer **300** questions a second with under **1%** errors.", "rps": 300, "err": 1, "win": "About 10 GPUs with the cache; about 15 without it." }, { "text": "Turn the **cache** off at **300** a second and watch the **model** pass 100%.", "rps": 300, "cache": false, "overload": "gpu", "hold": 2 }] } } });

// src/js/14-semantic-caching.js
{
  let run = function(c, n, seed, keep = true) {
    const M = solve(c), z = keep ? thin(c) : 1, on = c.how !== "none";
    let i = 0;
    return kaiStops({ n, rate: c.rps / z, seed, keep, look: 260, front: ["u", "app"], seats: { gpu: M.stuck ? Math.max(4, Math.round(M.S.batch * c.n / z)) : 1e6 }, stops: (s, r) => {
      const mine = c.own && s.R() < OWN, row = mine ? null : M.R.rows[i++ % M.R.n], hit = mine ? on && !c.priv : row.hit, bad = mine ? hit : hit && row.wrong, skip = mine && c.priv;
      if (bad) r.end = "fail";
      return [...on && !skip ? [...c.how === "mean" ? [["em", E.queryMs / 1e3, 0]] : [], ["mem", LOOK, 0]] : [], ...hit ? [] : [["gpu", M.gen, 4]]];
    } });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", "Customers", ...kAt(0, 0.2))], G = [];
    if (c.off) return { nodes: N, edges: G };
    const M = solve(c), on = c.how !== "none";
    N.push(kPart("app", "app", tight ? "Support" : "Support service", ...kAt(3.2, 0.2), { tag: "" }), kPart("gpu", "gpu", c.n > 1 ? c.n + " GPUs" : "The model", ...kAt(on ? 6.4 : 6.6, on ? 2.2 : 0.2), Object.assign({ n: Math.min(4, c.n) }, kLoad(M.use))));
    G.push(["u", "app"], ["app", "gpu"]);
    if (on) {
      N.push(kPart("mem", c.how === "mean" ? "semcache" : "cache", tight ? "Memory" : "Old answers", ...kAt(7, -0.9), { tag: kPct(M.hit) + " found", state: M.wrong ? "over" : "ok" }));
      G.push(["app", "mem"]);
    }
    if (c.how === "mean") {
      N.push(kPart("em", "embed", "Encoder", ...kAt(3.8, -2.5), { small: 1 }));
      G.push(["app", "em"]);
    }
    return { nodes: N, edges: G };
  };
  const P = 1e3, O = 250, E = aiEmbed({ model: "small" }), LOOK = 2e-3, NET = 0.02, OWN = 0.3;
  const base = { rps: 2, how: "none", th: 0.8, ent: 0, own: 0, priv: 0, n: 1 };
  const play = kKeep((c) => c.how === "none" ? { rows: AI_SC_Q.map((Q) => ({ Q, hit: false })), hits: 0, wrong: 0, n: AI_SC_Q.length } : aiSemCache(c.how === "exact" ? "exact" : "semantic", c.th, !!c.ent));
  const solve = kKeep((c) => {
    const R = play({ how: c.how, th: c.th, ent: c.ent }), mine = c.own ? OWN : 0, on = c.how !== "none", hit = R.hits / R.n * (1 - mine) + (on && !c.priv ? mine : 0), bad = R.wrong / R.n * (1 - mine) + (on && !c.priv ? mine : 0);
    const L = kaiLoad({ rps: c.rps * (1 - hit), n: c.n, prompt: P, output: O }), ask = c.how === "mean" ? E.queryMs / 1e3 + LOOK : on ? LOOK : 0, each = kaiEach(L.S);
    const o = { R, hit, wrong: bad, leak: on && c.own && !c.priv ? 1 : 0, S: L.S, use: L.use, busy: L.use, gen: L.gen, first: L.first, ask, fast: NET + ask, slow: NET + ask + L.gen, mean: NET + ask + (1 - hit) * L.gen, each: each * (1 - hit), full: each, bad: 0 };
    return L.stuck ? Object.assign(o, { stuck: true, come: c.rps, out: L.S.rps * c.n / (1 - hit), mean: NaN, slow: NaN }) : o;
  });
  const thin = (c) => Math.max(1, Math.round(c.rps / 3));
  const like = (c, o) => solve(Object.assign({}, c, o)), num = (c, o) => {
    const R = play(Object.assign({ how: "mean", th: c.th, ent: c.ent }, o));
    return R;
  }, sim = (a, b) => aiCos(AI_SC_Q[a].v, AI_SC_Q[b].v);
  const PANELS = {
    asked: (c, M) => ["What do people ask?", kRow("“How long does", "") + kRow("delivery take?”", "asked at 9:00") + kRow("“How long is", "") + kRow("delivery?”", "asked at 9:04") + kRow("The same answer", "written twice", "bad") + kRow("That takes", kaiSec(M.gen)) + kRow("Each costs", kaiUsd(M.full))],
    exact: (c, M) => {
      const x = num(c, { how: "exact" });
      return ["The same letters?", kRow("Questions", String(x.n)) + kRow("Found again", String(x.hits), "bad") + kRow("“Do you ship to", "") + kRow("Canada?”", "asked twice", "good") + kRow("“How long is", "") + kRow("delivery?”", "is another text", "bad")];
    },
    mean: (c, M) => ["The same meaning?", kBars([["delivery take?", sim(15, 3), sim(15, 3).toFixed(2), "good"], ["refund policy?", sim(15, 0), sim(15, 0).toFixed(2)], ["to Canada?", sim(15, 1), sim(15, 1).toFixed(2)]]) + kRow("Near enough is", "from " + c.th.toFixed(2)) + kRow("Found again", `${M.R.hits} of ${M.R.n}`, "good") + kRow("It answers after", kaiSec(M.ask), "good")],
    wrong: (c, M) => ["Near is not the same", kRow("“Do you ship to", "") + kRow("Mexico?”", "is asked") + kRow("Near is", "“… to Canada?”") + kRow("How near?", sim(5, 1).toFixed(2), "warm") + kRow("It says", "“Yes, in 5 days”", "bad") + kRow("Right would be", "“Not to Mexico”") + kRow("Wrong like that", `${M.R.wrong} of ${M.R.n}`, M.R.wrong ? "bad" : "good")],
    line: (c, M) => ["Where is the line?", kBars([0.8, 0.9, 0.95, 0.98].flatMap((t) => {
      const x = num(c, { th: t });
      return [[`From ${t.toFixed(2)}`, x.hits - x.wrong, `${x.hits - x.wrong} right`, "good", t === c.th], ["", x.wrong, `${x.wrong} wrong`, x.wrong ? "bad" : "", false]];
    })) + kRow("A line alone", "is not enough", "warm")],
    name: (c, M) => ["The same things named?", kRow("Asked about", "Mexico") + kRow("Kept answer", "Canada") + kRow("So", c.ent ? "not used" : "used anyway", c.ent ? "good" : "bad") + kRow("Right", String(M.R.hits - M.R.wrong), "good") + kRow("Wrong", String(M.R.wrong), M.R.wrong ? "bad" : "good") + kRow("Also compare", "product, plan")],
    own: (c, M) => ["“Where is my order?”", kRow("Ann asks", "it is in Leeds") + kRow("Ben asks", "the same words") + kRow("Ben hears", c.priv ? "about his own" : "Ann’s order", c.priv ? "good" : "bad") + kRow("Such questions", kPct(OWN)) + kRow("They are", c.priv ? "never kept" : "kept like all", c.priv ? "good" : "bad") + kRow("Found again", kPct(M.hit))],
    old: () => ["When the rules change", kRow("Yesterday", "“30 days to return”") + kRow("Since today", "14 days") + kRow("The memory says", "30 days", "bad") + kRow("So", "delete what used it", "good") + kRow("And", "forget all after hours") + kRow("Each answer knows", "its pages")],
    worth: (c, M) => ["Is it worth it?", kBars([["Without", M.full, kaiUsd(M.full), "bad"], ["With", M.each, kaiUsd(M.each), "good"]]) + kRow("Without the model", kPct(M.hit), "good") + kRow("One saves", kaiUsd(M.full)) + kRow("A wrong one", "can lose a customer", "warm") + kRow("Chats on code", "are rarely the same")],
    sum: (c, M) => ["The whole design", kRow("Found again", kPct(M.hit), "good") + kRow("Wrong ones", M.wrong ? kPct(M.wrong) : "none", M.wrong ? "bad" : "good") + kRow("Then it takes", kaiSec(M.fast), "good") + kRow("Else", kaiSec(M.slow)) + kRow("An answer costs", kaiUsd(M.each)) + kRow("Private things", c.priv ? "are never kept" : "can leak", c.priv ? "good" : "bad")]
  };
  SD_LIVE["semantic-caching"] = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    slow: 1,
    thin,
    legend: [["up", "asks a part"], ["fail", "a wrong answer"]],
    warm: () => 6e3,
    cards: (c, M) => [{ k: "hit", t: "Found again", v: M.hit, fmt: kPct, tone: M.hit > 0.25 ? "good" : "" }, { k: "wrong", t: "Wrong answers", v: M.wrong, fmt: (v) => v ? kPct(v) : "none", tone: M.wrong ? "bad" : "good" }, { k: "mean", t: "Done after, on average", v: M.mean, fmt: (v) => isFinite(v) ? kaiSec(v) : "never", tone: isFinite(M.mean) ? "" : "bad" }, { k: "each", t: "An answer costs", v: M.each, fmt: kaiUsd, tone: "" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Questions", kaiPer], ["how", "Old answers", (v) => ({ none: "are forgotten", exact: "found by letters", mean: "found by meaning" })[v]], ["th", "Near enough is", (v) => "from " + v.toFixed(2)], ["ent", "Named things", (v) => v ? "must be the same" : "do not matter"], ["own", "People", (v) => v ? "ask about their orders" : "ask in general"], ["priv", "Private answers", (v) => v ? "are never kept" : "are kept"], ["n", "GPU servers", kN]], [["Found again", (M) => M.hit, kPct, false], ["Wrong answers", (M) => M.wrong, (v) => v ? kPct(v) : "none", true], ["An answer costs", (M) => M.each, kaiUsd, true]]),
    operate: {
      start: { rps: 10, how: "mean" },
      rps: [1, 100],
      rate: "Questions",
      panels: [["line", "The line"], ["wrong", "A wrong one"], ["name", "The names"], ["worth", "The price"]],
      counts: [{ k: "n", t: "GPU servers", most: 4 }],
      segs: [{ k: "how", t: "Old answers", o: [["none", "Forgotten"], ["exact", "Same letters"], ["mean", "Same meaning"]] }, { k: "th", t: "Near enough is", when: (S) => S.how === "mean", o: [[0.8, "0.80"], [0.9, "0.90"], [0.95, "0.95"], [0.98, "0.98"]] }, { k: "ent", t: "Named things", when: (S) => S.how === "mean", o: [[0, "Do not matter"], [1, "Must be the same"]] }, { k: "own", t: "“Where is my order?”", o: [[0, "Nobody asks"], [1, "Many ask"]] }, { k: "priv", t: "Private answers", o: [[0, "Kept"], [1, "Never kept"]] }],
      why(c, M) {
        if (M.leak) return `Three in ten ask about **their own order**, in the same words. The answer to the first one is kept, and all the others get it.`;
        if (M.stuck) return `${kaiPer(c.rps * (1 - M.hit))} still have to go to the model, and ${c.n > 1 ? c.n + " servers do" : "one server does"} ${kaiPer(M.S.rps * c.n)}. **The line grows.**`;
        if (c.how === "none") return `Every question goes to the model, also the ones it has **answered before**. Each takes ${kaiSec(M.gen)} and costs ${kaiUsd(M.full)}.`;
        return `Of 17 questions, **${M.R.hits}** are found again${M.R.wrong ? `, but **${M.R.wrong}** of them get the answer to another question` : ", and none gets a wrong answer"}. ${c.how === "mean" ? `That takes ${kaiSec(M.ask)} and no GPU for the model.` : "People hardly ever write the same letters twice."}`;
      },
      goals: [
        { text: "Find **6 of 17** again, and answer **none wrongly**.", test: (c, M) => M.R.hits >= 6 && !M.R.wrong && !M.wrong && !M.stuck, win: "A line for the meaning, and a look at the names." },
        { text: "Many ask **“where is my order?”**. Let nobody hear about another’s.", test: (c, M) => c.own && !M.leak && !M.wrong && c.how !== "none" && !M.stuck, win: "What depends on who asks is never kept for all." },
        { text: "**30 questions** a second on **one server**, and none wrong.", test: (c, M) => c.rps >= 29.4 && c.n === 1 && !M.stuck && !M.wrong, win: "What the memory answers, the model need not." }
      ]
    }
  };
}
