import "./c.ASKIWGRQ.js";
import {
  SD_LIVE,
  kAt,
  kBars,
  kDiff,
  kDots,
  kFail,
  kFailCard,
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
} from "./c.ZRJI6443.js";
import {
  SD_CONCEPTS
} from "./c.FO75J3R7.js";
import "./c.MDPNK7B2.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.heavy.55.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "resharding": { "learn": { "idea": ["Sharding is never done once. Data and traffic grow, so shards are split or added, and data has to **move**. How much moves depends entirely on how keys are mapped to shards.", "With **hash mod N**, a key's shard depends on N, so going from 4 to 5 shards moves **80%** of keys. **Consistent hashing** (a ring with virtual nodes) or a fixed number of **slots** (Redis Cluster's 16,384; Vitess and Citus use key ranges) tie keys to something that doesn't change; adding a shard only reassigns its share, about 1 ÷ N of the data.", "Moving terabytes takes hours, so nobody stops writes for it. An **online migration** bulk-copies a snapshot, replays changes since (change data capture), **double-writes**, **verifies**, then **switches** the shard map in a few seconds, keeping the old copy until the new one is trusted."], "flow_title": "Moving data without downtime", "flow": [{ "t": "Copy", "d": "a snapshot, throttled" }, { "t": "Catch up", "d": "replay changes since the snapshot" }, { "t": "Double-write", "d": "old and new both get writes" }, { "t": "Verify", "d": "counts and checksums" }, { "t": "Switch", "d": "flip the shard map; keep the old copy a while" }], "key": [{ "term": "Resharding", "means": "Changing how data is split across shards, usually to add capacity." }, { "term": "Hash mod N", "means": "shard = hash(key) mod N. Simple, but changing N moves most keys." }, { "term": "Slots", "means": "A fixed number of buckets keys hash into; shards own ranges of slots, and slots move between shards." }, { "term": "Double-write", "means": "Writing to both the old and new location during a migration so neither falls behind." }, { "term": "Backfill", "means": "Copying existing data into a new location." }, { "term": "Cut-over", "means": "The brief moment when reads and writes switch to the new location." }], "numbers": ["4 → 5 shards with hash mod N moves **80%** of keys; with slots or consistent hashing, **20%**.", "400 GB at 100 MB/s takes about **67 minutes**; 10 TB at 200 MB/s about **14 hours**.", "An online cut-over pauses writes for **seconds**, not hours."], "how_intro": "The three chapters on the left. Press Watch it to replay one.", "how": [{ "title": "Why hash mod N is a trap", "text": ["A key's shard depends on N, so adding one shard moves 80% of keys.", "Most of the copying is between old shards, buying no extra capacity."], "sim": "live" }, { "title": "Slots and consistent hashing", "text": ["Keys hash to a fixed set of slots (or points on a ring), and shards own slots.", "Adding a shard moves only the slots it takes over: about 1 ÷ N of the data."], "sim": "live" }, { "title": "Moving data online", "text": ["Copy, catch up, double-write, verify, switch.", "Hours of copying, seconds of disruption, and the old copy kept as a way back."], "sim": "live" }], "choose": [{ "q": "You are designing a key-value store that will grow from 4 to 40 nodes over three years. How do you map keys?", "option": [{ "name": "hash(key) mod N", "grade": "Weak", "text": "Every growth step moves most of the data.", "sim": "live" }, { "name": "Fixed slots or consistent hashing with virtual nodes", "grade": "Strong", "text": "Each step moves only the new nodes' share.", "sim": "live" }] }, { "q": "2 TB must move to a new shard and the product cannot go down. How?", "option": [{ "name": "Maintenance window: stop writes, copy, restart", "grade": "Weak", "text": "Hours of downtime, and no way back if the copy is wrong.", "sim": "live" }, { "name": "Bulk copy, replay changes, double-write, verify, then switch the map", "grade": "Strong", "text": "Seconds of cut-over and a verified copy.", "sim": "live" }] }], "tradeoffs": [{ "choice": "Key mapping", "pick": "slots or consistent hashing", "over": "hash mod N", "why": "Growth moves only the new shard's share, at the cost of a map to maintain." }, { "choice": "Migration", "pick": "online copy with double-writes", "over": "a stop-the-world copy", "why": "No outage and an undo path, at the cost of a more complex, longer process." }], "related": ["distributed-cache", "news-feed", "chat"], "interview": { "when": ["When you propose sharding and the interviewer asks what happens when you outgrow it.", "In any design that grows a database or cache cluster over time."], "say": [{ "weak": "We'll add more shards when we need to.", "strong": "Keys hash into 16,384 slots and shards own slot ranges, so adding a shard moves only its share, about 20% going from 4 to 5. The move is online: snapshot copy, CDC catch-up, double-write, checksum verify, then a few-second cut-over." }, { "weak": "We'll take a maintenance window to rebalance.", "strong": "At 100 MB/s a 400 GB move takes over an hour, too long to stop writes, so we migrate online and keep the old copy until the new shard has run cleanly." }], "traps": ["Using hash mod N and adding a node.", "Planning to stop writes for a multi-hour copy.", "Switching reads to the new shard before verifying it."] }, "check": [{ "q": "Going from 4 to 5 shards with hash(key) mod N, about what share of keys move?", "options": ["20%", "50%", "80%"], "answer": 2, "why": "Only 4 in every 20 hash values give the same shard." }, { "q": "Why do fixed slots make resharding cheaper?", "options": ["Slots compress data", "Keys map to slots that never change; only slots given to the new shard move", "Slots don't need copying"], "answer": 1, "why": "The new shard takes its share of slots; everything else stays." }, { "q": "In an online migration, when do reads switch to the new shard?", "options": ["As soon as the copy starts", "After double-writes and verification", "Never"], "answer": 1, "why": "The old shard stays the source of truth until the new one is verified." }, { "q": "What is double-writing for?", "options": ["Making writes faster", "Keeping old and new copies in step during the move", "Backups"], "answer": 1, "why": "Neither copy falls behind while traffic is switched." }] }, "sim": [{ "id": "live", "title": "Resharding, live", "live": "resharding", "intro": "A chat app keeps its messages on four shards, 2,000 GB in all, and they are nearly full. A fifth shard is ready. A fifth of the rows has to move there while millions of people keep writing.", "outro": "You closed the app to copy, then copied while it was open, first too fast and then too forgetfully, and in the end switched without anybody noticing. Now move the rows yourself.", "step": [{ "from": "app", "to": "router", "msg": "Four shards", "kind": "how it works", "t": "Four shards, and they hold", "say": "2,600 requests a second are spread evenly over four shards. Every message belongs to one of 16,384 fixed **slots**, and the router keeps a list of which shard has which slot. That list will be useful soon.", "idea": "Slots never change. Only who has them.", "panel": "each" }, { "from": "app", "to": "router", "msg": "Nearly full", "kind": "problem", "t": "The app grows", "say": "3,400 requests a second, and each shard is 85% busy. Next month it will be too much. It is time for a fifth shard.", "idea": "Split again while there is still room to work.", "set": { "rps": 3400 }, "panel": "each" }, { "from": "app", "to": "router", "msg": "An empty shard", "kind": "impact", "t": "A new shard does not help yet", "say": "The fifth shard stands there and does nothing. It has no rows, so the router sends it nothing. A fifth of all slots, 400 GB, has to get there first.", "idea": "A new shard only helps once it has the data.", "set": { "at": "empty" }, "panel": "move" }, { "from": "app", "to": "router", "msg": "Close the app?", "kind": "problem", "t": "Stop, copy, open again", "say": "The simple way: let nobody in, copy, open. Nothing changes while you copy, so nothing can go wrong. But 400 GB at 200 MB a second takes 33 minutes, and all that time every request fails.", "idea": "Safe, and your users are gone.", "set": { "at": "stop" }, "panel": "move" }, { "from": "app", "to": "router", "msg": "Stay open", "kind": "problem", "t": "Copy while people write", "say": "So the app stays open and the copy runs beside it. But the rows are read from the same four shards that are already busy. Now they are overloaded, and everybody waits.", "idea": "A copy is work too, for those who have least time.", "set": { "at": "copy" }, "panel": "pace" }, { "from": "app", "to": "router", "msg": "Slower", "kind": "solution", "t": "Copy slowly", "say": "At 50 MB a second the old shards hardly notice. It takes over two hours instead of half an hour, but nobody is waiting for it. Good tools slow down by themselves when the shards get busy.", "idea": "A copy nobody waits for may take its time.", "set": { "pace": 50 }, "panel": "pace" }, { "from": "app", "to": "router", "msg": "Too late", "kind": "impact", "t": "Changed after it was copied", "say": "A row is copied, and a minute later somebody edits it. The change goes to the old shard, and the new one never hears of it. After the switch, hundreds of thousands of changes would be gone.", "idea": "A copy is old the moment it is made.", "panel": "late" }, { "from": "app", "to": "router", "msg": "Write to both", "kind": "solution", "t": "Every change goes to both places", "say": "While the copy runs, the router writes each change of a moving row to the old **and** the new shard. What was copied early is kept up to date. Reads still come from the old one.", "idea": "Two places to write, one place to read.", "set": { "both": 1 }, "panel": "late" }, { "from": "app", "to": "router", "msg": "Compare first", "kind": "improvement", "t": "Trust, but check", "say": "Before the switch, old and new are compared block by block. If something differs, that block is copied again. Until now everything can still be called off, because the old shards have it all.", "idea": "Do not take a step you cannot take back before you have checked.", "set": { "check": 1 }, "panel": "check" }, { "from": "app", "to": "router", "msg": "Switch", "kind": "trade-off", "t": "Slot by slot", "say": "Now the router's list changes: slot after slot belongs to the new shard. If something looks wrong, only one slot is affected. The price was hours of double writing and code that you will throw away.", "idea": "Many small switches instead of one big one.", "set": { "at": "done" }, "panel": "plan" }, { "from": "app", "to": "router", "msg": "The whole design", "kind": "complete design", "t": "Five shards, and nobody noticed", "say": "Each shard is now 68% busy. The app was never closed, and no change was lost. The same four moves work for almost any big change of data: write to both, copy the old, compare, switch.", "idea": "Write to both, copy, compare, switch.", "panel": "sum" }] }], "play": { "intro": "The router sends traffic across five shards. Push the request rate and see which shard fills first.", "rps": 2e3, "flow": [{ "name": "Shard 1 keys", "share": 0.2, "path": ["app", "router", "s1"] }, { "name": "Shard 2 keys", "share": 0.2, "path": ["app", "router", "s2"] }, { "name": "Shard 3 keys", "share": 0.2, "path": ["app", "router", "s3"] }, { "name": "Shard 4 keys", "share": 0.2, "path": ["app", "router", "s4"] }, { "name": "Shard 5 keys", "share": 0.2, "path": ["app", "router", "s5"] }], "goal": [{ "text": "Push requests until a **shard** goes past 100%.", "overload": "s1", "hold": 2, "win": "Each shard has a limit; that is when you reshard." }, { "text": "Handle **6,000** requests a second with p95 under **200 ms** and under **1%** errors.", "rps": 6e3, "p95": 200, "err": 1 }] } } });

// src/js/14-resharding.js
{
  let loads = function(c) {
    const a = c.rps * MS / 1e3 / W, copy = c.at === "copy" ? c.pace / OLD * CHUNK / 1e3 / W : 0;
    if (c.at === "stop") return [0, 0, 0, 0, 0];
    if (c.at === "done") return [0, 1, 2, 3, 4].map(() => a / 5);
    const L = [0, 1, 2, 3].map(() => a / OLD + copy);
    if (more(c)) L.push(c.at === "copy" && c.both ? a * WRITE * MOVE : 0);
    return L;
  }, run = function(c, n, seed, keep = true) {
    let D = [];
    return kPlay({
      n,
      rate: c.rps,
      seed,
      keep,
      look: 3,
      setup(s) {
        D = LETTER.map((_, i) => s.st("d" + i, W));
      },
      *make(r, s) {
        if (c.at === "copy" && s.R() < c.pace / c.rps) {
          const i2 = Math.floor(s.R() * OLD);
          s.side(function* () {
            yield ["in", D[i2], CHUNK, "d" + i2, "up"];
            yield ["go", "d" + i2, "d4", 1, "up", 9];
          });
        }
        yield ["go", "u", "router", RTT / 2];
        if (c.at === "stop") {
          r.bad = 1;
          yield ["back", "u", "router", RTT / 2, "fail"];
          return;
        }
        const i = Math.floor(s.R() * (c.at === "done" ? 5 : OLD)), one = function* (j, cls) {
          yield ["go", "router", "d" + j, 0.5, cls];
          yield ["in", D[j], s.exp(MS), "router", cls];
          yield ["back", "router", "d" + j, 0.5];
        };
        if (c.at === "copy" && c.both && s.R() < WRITE * MOVE) yield ["all", [one(i, "ask"), one(4, "cdc")]];
        else yield* one(i, "ask");
        yield ["back", "u", "router", RTT / 2];
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", tight ? "Users" : "Chat users", 0, 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c);
    N.push(kPart("router", "gateway", tight ? "Router" : "Shard router", 3, 0, c.at === "stop" ? { state: "hot", tag: "Closed" } : {}));
    E.push(["u", "router"]);
    LETTER.slice(0, more(c) ? 5 : 4).forEach((l, i) => {
      const low = i > 1 && i < 4 ? 1 : 0, p = i === 4 ? kAt(tight ? 12.4 : 11.8, -1.7) : kAt(5.8 + i % 2 * (tight ? 3.4 : 2.9), -1.7 + (low - 0.5) * 2.9);
      N.push(kPart("d" + i, "sql", tight ? l : i === 4 ? "New shard E" : "Shard " + l, ...p, Object.assign({ small: 1, low }, c.at === "stop" ? { tag: i === 4 ? "" : "Copying" } : i === 4 && c.at === "empty" ? { tag: "Empty" } : kLoad(M.L[i]), tight ? { tag: "" } : {})));
      if (i < 4 || c.at === "done" || c.both) E.push(["router", "d" + i]);
      if (i < 4 && (c.at === "copy" || c.at === "stop")) E.push(["d" + i, "d4", "dash"]);
    });
    return { nodes: N, edges: E };
  };
  const RTT = 40, W = 4, MS = 4, CHUNK = 20, DATA = 2e3, MOVE = 0.2, WRITE = 0.2, OLD = 4;
  const base = { rps: 2600, at: "before", pace: 200, both: 0, check: 0 };
  const more = (c) => c.at !== "before", LETTER = ["A", "B", "C", "D", "E"];
  const takes = (c) => DATA * MOVE * 1e3 / c.pace;
  const solve = kKeep((c) => {
    const L = loads(c), T = takes(c), busy = Math.max(...L), o = { L, busy, T, closed: c.at === "stop" ? T : 0 };
    o.late = c.rps * WRITE * MOVE * T / 2;
    o.lost = (c.at === "copy" || c.at === "done") && !c.both ? o.late : 0;
    o.cap = busy ? c.rps / busy : 0;
    if (busy >= 1) return Object.assign(o, { stuck: true, out: c.rps * (1 - (busy - 1)), bad: 0 });
    return Object.assign(kStats(run(c, 14e3, 7, false), c.rps), o);
  });
  const time = (s) => s >= 5400 ? (s / 3600).toFixed(1) + " hours" : Math.round(s / 60) + " min", PLAN = [["before", "Four shards"], ["copy", "Copy, and write to both"], ["check", "Compare old and new"], ["done", "Switch, slot by slot"]];
  const PANELS = {
    each: (c, M) => ["How busy is each shard?", kBars(M.L.map((v, i) => ["Shard " + LETTER[i], v, kPct(v), v >= 1 ? "bad" : ""])) + kRow("Together they can", kN(M.cap) + "/s")],
    move: (c, M) => ["What has to move", kRow("Data", kN(DATA) + " GB") + kRow("The new shard takes", "1 slot in 5") + kRow("To copy", kN(DATA * MOVE) + " GB") + kRow("Copied", c.pace + " MB a second") + kRow("That takes", time(M.T), M.T > 3600 ? "bad" : "") + (c.at === "stop" ? kRow("Closed for", time(M.T), "bad") : "")],
    pace: (c) => ["How fast should it copy?", kBars([50, 100, 200, 400].map((p) => {
      const X = solve(Object.assign({}, c, { at: "copy", pace: p }));
      return [`${p} MB/s`, X.busy, kPct(X.busy), X.stuck ? "bad" : "good", p === c.pace];
    })) + kRow("Busy without the copy", kPct(c.rps * MS / 1e3 / W / OLD)) + kRow("The copy takes", time(takes(c)))],
    late: (c, M) => ["Changed after it was copied", kRow("Changes to these rows", kN(c.rps * WRITE * MOVE) + "/s") + kRow("The copy takes", time(M.T)) + kRow("Changed too late", kN(M.late)) + kRow("Written to", c.both ? "old and new" : "the old shard", c.both ? "good" : "bad") + kRow("Lost at the switch", M.lost ? kN(M.lost) : "none", M.lost ? "bad" : "good")],
    check: (c, M) => ["Is the copy right?", kRow("Rows to compare", "400 GB") + kRow("Compared by", "checksums") + kRow("If one is wrong", "copy those again") + kRow("Reads come from", "the old shard", "good") + kRow("Way back", "just stop", "good")],
    plan: (c) => ["The order", PLAN.map(([k, t], i) => kRow(`${i + 1}. ${t}`, k === c.at || k === "check" && c.check && c.at === "copy" ? "now" : i === 0 || c.at === "done" ? "done" : "", c.at === "done" ? "good" : "")).join("")],
    sum: (c, M) => ["The whole design", kRow("Shards", M.L.length) + kRow("Busiest", kPct(M.busy)) + kRow("Could serve", kN(M.cap) + "/s", "good") + kRow("Closed for", M.closed ? time(M.closed) : "0 seconds", "good") + kRow("Changes lost", M.lost ? kN(M.lost) : "none", M.lost ? "bad" : "good")]
  };
  SD_LIVE.resharding = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    legend: [["ask", "a query"], ["up", "rows being moved"], ["cdc", "written twice"]],
    slow: 14,
    cards: (c, M) => [{ k: "p99", t: "Slowest 1% over", v: M.stuck ? NaN : M.p99, fmt: (v) => isFinite(v) ? kMs(v) : c.at === "stop" ? "–" : "no limit", tone: M.stuck ? "bad" : "" }, { k: "busy", t: "Busiest shard", v: M.busy, fmt: kPct, tone: M.busy >= 0.95 ? "bad" : M.busy >= 0.7 ? "warm" : "good" }, kFailCard(M.bad), { k: "lost", t: "Changes lost", v: M.lost, fmt: (v) => v ? kN(v) : "none", tone: M.lost ? "bad" : "good" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Requests", (v) => kN(v) + "/s"], ["at", "Now", (v) => ({ before: "four shards", empty: "a fifth, still empty", stop: "closed, copying", copy: "open, copying", done: "five shards" })[v]], [(c) => c.at === "copy" || c.at === "stop" ? c.pace : null, "Copied each second", (v) => v + " MB"], ["both", "Changes are written to", (v) => v ? "old and new" : "the old shard"], ["check", "Old and new compared", (v) => v ? "yes" : "no"]], [["Busiest shard", (M) => M.busy, kPct, true], ["Changes lost", (M) => M.lost, (v) => v ? kN(v) : "none", true], kFail, kP99]),
    operate: {
      start: { rps: 3400, at: "before" },
      rps: [500, 8e3],
      rate: "Requests",
      panels: [["pace", "How fast"], ["late", "Late changes"], ["each", "Each shard"]],
      segs: [{ k: "at", t: "What happens now", o: [["before", "Nothing"], ["stop", "Close, copy"], ["copy", "Copy, stay open"], ["done", "Switched"]] }, { k: "pace", t: "Copied each second", when: (S) => S.at !== "before", o: [[50, "50 MB"], [100, "100 MB"], [200, "200 MB"], [400, "400 MB"]] }, { k: "both", t: "Changes are written to", when: (S) => S.at === "copy" || S.at === "done", o: [[0, "Old shard"], [1, "Old and new"]] }],
      why(c, M) {
        if (c.at === "stop") return `Nothing can get lost, because nobody can write. But nobody can do anything else either, for **${time(M.T)}**.`;
        if (M.stuck) return c.at === "copy" ? `Reading the rows for the copy is work for the four old shards, on top of their normal work. Together that is **${kPct(M.busy)}**. Copy slower.` : `${M.L.length} shards can answer ${kN(M.cap)} a second. ${c.at === "before" ? "A fifth would help, but its rows have to get there first." : "It is time for more."}`;
        if (M.lost) return `The copy took ${time(M.T)}. In that time about **${kN(M.lost)}** changes hit rows that were already copied. The new shard does not have them.`;
        if (c.at === "copy") return `The copy takes ${time(M.T)}, and the old shards are ${kPct(M.busy)} busy. Changes go to both places, so the new shard is **never behind**.`;
        return `The busiest shard is at **${kPct(M.busy)}**. Together they could answer ${kN(M.cap)} a second.`;
      },
      goals: [
        { text: "Copy without closing, and keep every shard **below 95%**.", test: (c, M) => c.at === "copy" && M.busy < 0.95 && c.rps >= 3400, win: "Slow is fine. Nobody waits for the copy." },
        { text: "Make sure **no change** gets lost.", test: (c, M) => c.at === "copy" && c.both === 1 && !M.stuck, win: "Each change goes to the old and the new place." },
        { text: "**Switch**, with nothing lost.", test: (c, M) => c.at === "done" && !M.lost && !M.stuck, win: "Five shards, and nobody noticed." },
        { text: "Now serve **4,600** a second.", test: (c, M) => c.at === "done" && c.rps >= 4600 && !M.stuck && !M.lost, win: "Four shards could not have done that." }
      ]
    }
  };
}
