import "./c.ZXCOIMIP.js";
import {
  SD_LIVE,
  kAt,
  kBars,
  kBusyCard,
  kDiff,
  kDots,
  kKeep,
  kLoad,
  kMs,
  kN,
  kP99,
  kPart,
  kPct,
  kPlay,
  kRow,
  kStats
} from "./c.SSZUU6YM.js";
import {
  SD_CONCEPTS
} from "./c.FO75J3R7.js";
import "./c.I42P2TFZ.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.heavy.5.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "bloom-filters": { "learn": { "idea": ["A **Bloom filter** is an array of **m** bits, all 0 at the start, and **k** hash functions. To **add** an item, hash it k ways and set those k bits to 1. To **check** an item, look at its k bits: if any is 0, it was **definitely never added**; if all are 1, it was **probably** added.", "It never gives a false 'no', but can give a false 'yes' when other items happen to have set all of an item's bits. The rate depends on bits per item and hashes: about **(1 − e^(−k·n/m))^k**. With **9.6 bits per item and 7 hashes**, 1 in 100 checks is a false positive, whatever the items' size: a billion long URLs fit in 1.2 GB.", "Use it in front of something slow, to skip work that is certainly unnecessary: a disk read, a network call, a page fetch. Bits cannot be cleared, so to forget items use a new filter per period, or a counting Bloom filter or cuckoo filter. Its cousins answer other questions in tiny memory: **HyperLogLog** counts distinct items, **count-min sketch** counts how often each item appears."], "flow_title": "Checking one item", "flow": [{ "t": "Hash", "d": "k hash functions give k positions" }, { "t": "Look", "d": "read those k bits" }, { "t": "Any 0", "d": "definitely never added" }, { "t": "All 1", "d": "probably added; confirm if it matters" }, { "t": "Add", "d": "set all k bits to 1" }], "key": [{ "term": "False positive", "means": "The filter says 'probably seen' for an item that was never added. Rare, and its rate can be chosen." }, { "term": "False negative", "means": "Saying 'not seen' for an added item. A Bloom filter never does this." }, { "term": "Bits per item", "means": "m / n. 9.6 bits gives about 1% false positives, 14.4 bits about 0.1%." }, { "term": "Hash count k", "means": "How many bits each item sets. Best at (m/n) × ln 2; more is not better." }, { "term": "HyperLogLog", "means": "A sketch that estimates how many distinct items there are, within about 1%, in 12 KB." }, { "term": "Count-min sketch", "means": "A grid of counters that estimates how often each item appears, never under-counting." }], "numbers": ["1% false positives needs about **9.6 bits** per item; 0.1% about **14.4 bits**.", "1 billion items at 1%: about **1.2 GB** and **7** hashes.", "A check is k memory reads, well under **a microsecond**; a disk read it avoids is about **5 ms**."], "how_intro": "The three chapters, then where Bloom filters show up.", "how": [{ "title": "Skip what you have certainly not seen", "text": ["Hash each URL k ways. Any 0 bit: definitely new, queue it and set its bits. All bits 1: probably seen, skip it. The disk is only touched for writes of new URLs."], "sim": "live" }, { "title": "False positives and sizing", "text": ["False positives come from other items' bits. Size the filter from the expected count and the rate you can live with: m = −n·ln(p)/(ln 2)², k = (m/n)·ln 2. Confirm a 'probably' answer on disk only where a mistake is costly."], "sim": "live" }, { "title": "No deletes, so rotate", "text": ["Clearing a bit could erase other items. Start a fresh filter each period and drop the oldest, or use a counting Bloom filter or cuckoo filter when single deletes are needed."], "sim": "live" }, { "title": "Where they show up", "text": ["Databases built on LSM trees (Cassandra, RocksDB, HBase) keep a Bloom filter per file, so a read skips files that cannot hold the key. Crawlers skip seen URLs. CDNs and caches avoid storing items that were only ever asked for once. Feeds avoid showing a post twice."] }], "choose": [{ "q": "A crawler checks 100,000 discovered links a second against 5 billion seen URLs. Most are already seen. How do you check?", "option": [{ "name": "Look every link up in the seen-URL table on disk", "grade": "Weak", "text": "100,000 disk reads a second, almost all to learn 'yes, seen'." }, { "name": "A Bloom filter in memory, sized for 1%, in front of the table", "grade": "Strong", "text": "About 6 GB of RAM answers every link; only new URLs touch the disk, and missing 1 new page in 100 is acceptable.", "sim": "live" }, { "name": "Keep all 5 billion URLs in a hash set in memory", "grade": "Good", "text": "Exact, but about 500 GB of RAM across many machines." }] }, { "q": "Your filter was sized for 1 billion URLs at 1%. You now have 3 billion in it. What do you expect?", "option": [{ "name": "Still 1%", "grade": "Weak", "text": "The rate depends on bits per item, which fell to a third.", "sim": "live" }, { "name": "Around 40% false positives: rebuild it bigger, or start a new filter", "grade": "Strong", "text": "(1 − e^(−7·3/9.6))^7 is about 0.43. An overfull filter says 'probably' to almost everything.", "sim": "live" }, { "name": "It starts giving false negatives", "grade": "Weak", "text": "Never: it only gets more false positives." }] }], "tradeoffs": [{ "choice": "Membership check at huge scale", "pick": "Bloom filter in memory, exact table on disk", "over": "an exact set in memory", "why": "About a hundredth of the memory, at the cost of a small, chosen false positive rate." }, { "choice": "Forgetting items", "pick": "a new filter per period", "over": "clearing bits", "why": "Clearing shared bits would create false negatives." }], "related": ["web-crawler", "top-k", "news-feed", "distributed-cache"], "interview": { "intro": "Bring up a Bloom filter whenever a design checks 'have we seen this?' against a huge set, and say the false positive rate and the memory.", "when": ["Deduplicating URLs, events or messages at very large scale.", "Avoiding disk or network lookups for keys that probably do not exist.", "Interviewers ask how to save memory on a huge set."], "say": [{ "weak": "We use a Bloom filter to deduplicate.", "strong": "Seen URLs go into a Bloom filter sized at 9.6 bits per URL with 7 hashes: 5 billion URLs in about 6 GB with 1% false positives; we accept missing 1% of new pages because they will be linked again." }, { "weak": "Bloom filters make lookups faster.", "strong": "Each SSTable has a Bloom filter, so a read for a missing key skips almost every file instead of reading each from disk." }], "traps": ["Thinking a Bloom filter can give false negatives, or that it stores the items.", "Letting it fill far past its planned size.", "Trying to delete by clearing bits."] }, "check": [{ "q": "A Bloom filter says an item is 'not present'. How sure can you be?", "options": ["Certain: it was never added", "About 99% sure", "Not sure at all"], "answer": 0, "why": "No false negatives." }, { "q": "What sets the false positive rate?", "options": ["The size of each item", "Bits per item and the number of hashes", "How fast the CPU is"], "answer": 1, "why": "About (1 − e^(−kn/m))^k." }, { "q": "Why can you not remove one item by clearing its bits?", "options": ["Bits are shared with other items, so they would be wrongly removed too", "It is too slow", "Hashes cannot be reversed"], "answer": 0, "why": "Clearing a shared bit creates false negatives." }, { "q": "About how many bits per item give a 1% false positive rate?", "options": ["1", "9.6", "100"], "answer": 1, "why": "−ln(0.01)/(ln 2)² ≈ 9.6." }] }, "sim": [{ "id": "live", "title": "Bloom filters, live", "live": "bloom-filters", "intro": "A shop has a million discount codes on disk. Buyers type them in, and the shop looks whether a code exists. Then bots start guessing. The filter on this board is a real one: codes are added to it, and its mistakes are counted.", "outro": "You let bots drown the disk, put 1.3 MB of bits in front of it, filled the filter too far, and saw what it can never do. Now set the bits yourself.", "step": [{ "from": "crawlers", "to": "web", "msg": "Look it up", "kind": "how it works", "t": "Does this code exist?", "say": "A buyer types a code. The shop server looks for it on the disk and gives the discount. 500 times a second, nine in ten codes are real, and the disk is half busy.", "idea": "One question, one look on the disk.", "panel": "disk" }, { "from": "crawlers", "to": "web", "msg": "Bots", "kind": "problem", "t": "Somebody is guessing", "say": "Bots try 4,000 codes a second. Nine in ten do not exist. The disk does not know that until it has looked, so it works hard to find **nothing**, and buyers wait behind bots.", "idea": "Finding nothing costs as much as finding something.", "set": { "rps": 4e3, "good": 0.1 }, "panel": "disk" }, { "from": "crawlers", "to": "web", "msg": "Marks", "kind": "solution", "t": "A row of bits in memory", "say": "In front of the disk now stands a **Bloom filter**: a long row of bits, all empty at first. Each code is scrambled in seven ways, and each way points to one bit. These are marked. The code itself is not kept.", "idea": "A few marks instead of the code.", "set": { "b": 10 }, "panel": "how" }, { "from": "crawlers", "to": "web", "msg": "Ask it", "kind": "how it works", "t": "One empty place is enough", "say": "To check a code, look at its places. If one of them is **empty**, this code was never added, and the disk is left alone. If all are marked, it is “maybe”, and the disk decides.", "idea": "“No” is certain. “Yes” means maybe.", "panel": "ask" }, { "from": "crawlers", "to": "web", "msg": "Quiet again", "kind": "impact", "t": "Nine in ten never reach the disk", "say": "The disk is busy with real codes again. The price is 1.3 MB of memory, for a million codes. And the filter never turns away a real code, because its marks are always there.", "idea": "Cheap, quick, and never wrong when it says no.", "panel": "sum" }, { "from": "crawlers", "to": "web", "msg": "How many bits?", "kind": "trade-off", "t": "Memory against mistakes", "say": "With four bits for each code instead of ten, the memory shrinks to 0.5 MB. But many places are marked by chance, and one wrong code in seven slips through to the disk.", "idea": "Ten bits a code: about 1 false alarm in 100.", "set": { "b": 4 }, "panel": "size" }, { "from": "crawlers", "to": "web", "msg": "Too full", "kind": "problem", "t": "Four times the codes", "say": "The filter is back at ten bits, but the shop now has four million codes, and nobody told the filter. Nearly all bits are marked, so it answers “maybe” to most bots. The disk is drowning again.", "idea": "A filter is built for a number of codes. Know that number.", "set": { "b": 10, "codes": 4 }, "panel": "fill" }, { "from": "crawlers", "to": "web", "msg": "Build it new", "kind": "solution", "t": "Bigger, from the start", "say": "Built with room for the growth, there are enough empty bits again. You cannot simply make a filter longer: all places would change. So it is filled again from the list on disk.", "idea": "Plan the size, or build it new.", "set": { "codes": 1 }, "panel": "fill" }, { "from": "crawlers", "to": "web", "msg": "No way back", "kind": "problem", "t": "Codes that ran out", "say": "Half of the codes have run out and are deleted. Their marks stay, because other codes share them. So the filter still says “maybe”, and the disk looks for nothing.", "idea": "A mark cannot be rubbed out.", "set": { "gone": 0.5 }, "panel": "gone" }, { "from": "crawlers", "to": "web", "msg": "The whole design", "kind": "complete design", "t": "Where it fits", "say": "The filter is built new every night, without the old codes. The same trick saves databases from reading files that do not hold a key, and tells a crawler which pages it has seen.", "idea": "Use it when most answers are no, and looking is expensive.", "set": { "gone": 0 }, "panel": "sum" }] }], "play": { "intro": "Every second the crawlers find this many links. About **80%** point to pages we already have. The Bloom filter answers those from memory; only new URLs are written to the seen-URL table. Switch the filter off and every link hits the disk.", "rps": 1e4, "flow": [{ "name": "Links found", "share": 1, "path": ["crawlers", "frontier", "bloom", "seen"], "cache": "bloom", "hit": 0.8 }], "node": [{ "id": "crawlers", "n": 4, "cap": 5e3 }, { "id": "frontier", "n": 1 }, { "id": "bloom", "n": 1, "cap": 1e6 }, { "id": "seen", "n": 1, "cap": 4e3 }], "goal": [{ "text": "Switch the **Bloom filter off** and watch the **seen-URL table** go past 100%.", "cache": false, "overload": "seen", "hold": 2, "win": "Without it, every one of the links becomes a disk read." }, { "text": "Filter on: handle **100,000** links a second with under **1%** errors.", "rps": 1e5, "err": 1, "cache": true, "win": "The filter stops 80,000 of them in memory; the table only sees the 20,000 new URLs." }, { "text": "At **50,000** a second, **kill a server** and keep errors under **1%**.", "rps": 5e4, "killed": true, "err": 1, "cache": true, "win": "Spare crawler and table servers absorb a crash." }] } } });

// src/js/14-bloom-filters.js
{
  let run = function(c, n, seed, keep = true) {
    let D;
    const f = facts(c), p = reach(c);
    return kPlay({
      n,
      rate: c.rps,
      seed,
      keep,
      look: 3.5,
      setup(s) {
        D = s.st("db", DW);
      },
      *make(r, s) {
        const u = s.R(), real = u < p.g, look = real || u < p.g + p.old || s.R() < f.wrong;
        yield ["go", "u", "app", RTT / 2, "req"];
        if (c.b) {
          yield ["go", "app", "bf", 0.01, "ask"];
          yield ["back", "app", "bf", 0.01, look ? "res" : "fail"];
        }
        if (look) {
          yield ["go", "app", "db", 0.5, real ? "ask" : "up"];
          yield ["in", D, s.exp(DMS), "app", real ? "ask" : "up"];
          yield ["back", "app", "db", 0.5, real ? "res" : "fail"];
        }
        yield ["back", "u", "app", RTT / 2, real ? "res" : "fail"];
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", tight ? "Buyers" : c.good < 0.5 ? "Buyers and bots" : "Buyers", 0, 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c);
    N.push(kPart("app", "app", tight ? "Shop" : "Shop server", 3.4, 0), kPart("db", "sql", tight ? "Codes" : "Codes on disk", 7.2, 0.6, kLoad(M.busy)));
    E.push(["u", "app"], ["app", "db"]);
    if (c.b) {
      N.push(kPart("bf", "guard", tight ? "Filter" : "Bloom filter", ...kAt(4.1, -3.3), { small: 1, state: M.full > 0.75 ? "warm" : "ok", tag: kPct(M.full) + " marked" }));
      E.push(["app", "bf"]);
    }
    return { nodes: N, edges: E };
  }, grid = function(c, ask) {
    const m = 192, k = facts(c).k, F = new Uint8Array(m), n = Math.round(m / c.b * c.codes);
    for (let i = 0; i < n; i++) spots(i + 1, m, k).forEach((p) => {
      F[p] = 1;
    });
    const S = ask == null ? [] : spots(ask, m, k);
    let h = "";
    for (let i = 0; i < m; i++) {
      const x = i % 24 * 8.75, y = Math.floor(i / 24) * 9.5, me = S.includes(i);
      h += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="7" height="7" rx="1.5" class="${me ? F[i] ? "warm" : "bad" : F[i] ? "" : "soft"}"/>`;
    }
    return { h: `<svg viewBox="0 0 210 76" class="st-plot">${h}</svg>`, hit: S.filter((p) => F[p]).length, k };
  };
  const RTT = 40, DW = 8, DMS = 8, SET = 2e4, REAL = 1e6, SCALE = REAL / SET;
  const base = { rps: 500, good: 0.9, b: 0, codes: 1, gone: 0 };
  const mix = (x) => {
    x = Math.imul(x ^ x >>> 16, 73244475);
    x = Math.imul(x ^ x >>> 16, 73244475);
    return (x ^ x >>> 16) >>> 0;
  };
  const spots = (x, m, k) => {
    const a = mix(x * 2 + 1), b = mix(x + 2654435769) | 1, S = [];
    for (let i = 0; i < k; i++) S.push((a + Math.imul(i, b) >>> 0) % m);
    return S;
  };
  const marks = (b) => Math.min(8, Math.max(1, Math.round(b * Math.LN2)));
  const filter = kKeep(({ b, codes }) => {
    const m = SET * b, k = marks(b), F = new Uint8Array(m);
    for (let i = 0; i < SET * codes; i++) spots(i + 1, m, k).forEach((p) => {
      F[p] = 1;
    });
    let on = 0, yes = 0;
    F.forEach((v) => {
      on += v;
    });
    for (let i = 0; i < 4e4; i++) if (spots(5e6 + i, m, k).every((p) => F[p])) yes++;
    return { full: on / m, wrong: yes / 4e4, k };
  });
  const facts = (c) => c.b ? filter({ b: c.b, codes: c.codes }) : { full: 0, wrong: 1, k: 0 };
  const reach = (c) => {
    const g = c.good * (1 - c.gone), old = c.good * c.gone;
    return { g, old, wrong: (1 - c.good) * facts(c).wrong };
  };
  const solve = kKeep((c) => {
    const f = facts(c), p = reach(c), disk = c.rps * (p.g + p.old + p.wrong), busy = disk * DMS / 1e3 / DW, o = { busy, disk, wrong: c.b ? f.wrong : NaN, full: f.full, k: f.k, use: p.g / (p.g + p.old + p.wrong), mb: c.b * REAL / 8 / 1e6, saved: 1 - disk / c.rps, cap: c.rps / busy, bad: 0 };
    if (busy >= 1) return Object.assign(o, { stuck: true, out: o.cap });
    return Object.assign(kStats(run(c, 14e3, 7, false), c.rps), o);
  });
  const MISS = (() => {
    for (let a = 7e6; ; a++) if (grid({ b: 10, codes: 1 }, a).hit === 5) return a;
  })(), few = (v) => v > 0 && v < 1e-3 ? "under 0.1%" : kPct(v);
  const PANELS = {
    disk: (c, M) => ["Looks on the disk", kRow("Codes to check", kN(c.rps) + "/s") + kRow("They exist", kPct(c.good * (1 - c.gone))) + kRow("Looks on the disk", kN(M.disk) + "/s") + kRow("The disk can", kN(DW * 1e3 / DMS) + "/s") + kRow("Looks for nothing", kPct(1 - M.use), M.use < 0.5 ? "bad" : "")],
    how: (c) => {
      const G = grid(c, 1);
      return ["Code “MAY-10” is added", G.h + kRow("Scrambled", G.k + " ways") + kRow("That gives", G.k + " places") + kRow("Marked there", G.k + " bits") + kRow("The code itself", "is not kept")];
    },
    ask: (c, M) => {
      if (!c.b) return PANELS.disk(c, M);
      const G = grid(c, MISS);
      return ["A bot asks for “XQ-77”", G.h + kRow("Places marked", `${G.hit} of ${G.k}`) + (G.hit < G.k ? kRow("So it was", "never added", "good") + kRow("Look on the disk?", "no need", "good") : kRow("So it was", "maybe added", "bad") + kRow("Look on the disk?", "yes", "bad"))];
    },
    size: (c) => ["False alarms", kBars([4, 6, 8, 10, 16].map((b) => {
      const f = filter({ b, codes: 1 });
      return [`${b} bits a code`, f.wrong, few(f.wrong), f.wrong > 0.05 ? "bad" : "good", b === c.b];
    })) + kRow("Memory for a million", (c.b * REAL / 8 / 1e6).toFixed(1) + " MB") + kRow("The codes themselves", "12 MB")],
    fill: (c, M) => {
      if (!c.b) return PANELS.disk(c, M);
      const G = grid(c, null);
      return [c.codes > 1 ? "Four times the codes planned" : "As many codes as planned", G.h + kRow("Bits marked", kPct(M.full), M.full > 0.7 ? "bad" : "") + kRow("False alarms", kPct(M.wrong), M.wrong > 0.05 ? "bad" : "good") + kRow("Looks on the disk", kN(M.disk) + "/s")];
    },
    gone: (c, M) => ["Codes that ran out", kRow("Deleted", kPct(c.gone) + " of all") + kRow("Their marks", "are still there", "bad") + kRow("Others use them too", "so they stay") + kRow("Looks for nothing", kPct(1 - M.use), M.use < 0.6 ? "bad" : "") + kRow("What helps", "build it new")],
    sum: (c, M) => ["The whole design", kRow("Bits for a code", c.b) + kRow("Memory", M.mb.toFixed(1) + " MB") + kRow("False alarms", kPct(M.wrong)) + kRow("“Never added” wrong", "never", "good") + kRow("Never reach the disk", kPct(M.saved), "good")]
  };
  SD_LIVE["bloom-filters"] = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    legend: [["ask", "a real code"], ["up", "looks for nothing"], ["fail", "no such code"]],
    slow: 14,
    cards: (c, M) => [{ k: "p99", t: "Slowest 1% over", v: M.stuck ? NaN : M.p99, fmt: (v) => isFinite(v) ? kMs(v) : "no limit", tone: M.stuck ? "bad" : "" }, kBusyCard(M.busy, "Disk busy"), { k: "saved", t: "Never reach the disk", v: M.saved, fmt: kPct, tone: M.saved > 0.5 ? "good" : "" }, { k: "wrong", t: "False alarms", v: M.wrong, fmt: (v) => isFinite(v) ? kPct(v) : "–", tone: M.wrong > 0.05 ? "bad" : c.b ? "good" : "" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Codes to check", (v) => kN(v) + "/s"], ["good", "Real codes", kPct], ["b", "Bits for a code", (v) => v || "no filter"], ["codes", "Codes", (v) => kN(v * REAL)], ["gone", "Codes that ran out", kPct]], [["Disk looks", (M) => M.disk, (v) => kN(v) + "/s", true], ["False alarms", (M) => M.wrong, kPct, true], ["Disk busy", (M) => M.busy, kPct, true], kP99]),
    operate: {
      start: { rps: 4e3, good: 0.1 },
      rps: [200, 2e4],
      rate: "Codes to check",
      panels: [["ask", "One question"], ["size", "How many bits"], ["fill", "How full"]],
      segs: [{ k: "good", t: "Codes that exist", o: [[0.02, "2%"], [0.1, "10%"], [0.9, "90%"]] }, { k: "b", t: "Bits for each code", o: [[0, "No filter"], [4, "4"], [10, "10"], [40, "40"]] }, { k: "codes", t: "Codes since it was built", o: [[1, "As planned"], [4, "4 times"]] }, { k: "gone", t: "Codes that ran out", o: [[0, "None"], [0.5, "Half"]] }],
      why(c, M) {
        if (!c.b) return `Every code is looked up on the disk, also the ${kPct(1 - c.good)} that do not exist. That is **${kN(M.disk)}** looks a second, and the disk can do ${kN(DW * 1e3 / DMS)}.`;
        if (c.good > 0.5) return `Most codes exist, so the filter says “maybe” nearly every time, and the disk is asked anyway. A filter saves work only when **most answers are no**.`;
        if (M.wrong > 0.1) return `${kPct(M.full)} of the bits are marked. Then a code that nobody made finds all its places marked in **${kPct(M.wrong)}** of the cases, and the disk is asked for nothing.${c.codes > 1 ? " The filter was built for a quarter of these codes." : ""}`;
        return `The filter needs ${M.mb.toFixed(1)} MB of memory and keeps **${kPct(M.saved)}** of the questions away from the disk. One in ${kN(1 / Math.max(M.wrong, 1e-5))} wrong codes slips through${c.gone ? ", and codes that ran out are still looked up" : ""}.`;
      },
      goals: [
        { text: "Bring the disk **below 60%** with bots at work.", test: (c, M) => c.rps >= 4e3 && c.good <= 0.1 && M.busy < 0.6, win: "Most of the wrong codes never got past the filter." },
        { text: "Get **four times** the codes, and see the false alarms rise above 30%.", test: (c, M) => c.codes === 4 && M.wrong > 0.3, win: "A full filter says “maybe” to everybody." },
        { text: "With four times the codes, stay **below 10%** false alarms.", test: (c, M) => c.codes === 4 && c.b > 0 && M.wrong < 0.1, win: "More bits to start with. You have to plan for the growth." },
        { text: "Find a case where the filter saves **almost nothing**.", test: (c, M) => c.b > 0 && M.saved < 0.15, win: "When most answers are yes, the filter is just one more step." }
      ]
    }
  };
}
