import "./c.ZXCOIMIP.js";
import {
  SD_LIVE,
  kAt,
  kBars,
  kDiff,
  kDots,
  kKeep,
  kN,
  kPart,
  kPlay,
  kRow,
  kStats
} from "./c.SSZUU6YM.js";
import {
  SD_CONCEPTS
} from "./c.FO75J3R7.js";
import "./c.I42P2TFZ.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.heavy.20.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "disaster-recovery": { "learn": { "idea": ["**RPO** (recovery point objective) is how much recent data you can lose: the gap between the last safe copy and the disaster. **RTO** (recovery time objective) is how long you can be down. Both are business decisions, and both cost money to shrink.", "Four strategies, cheapest and slowest first: **backup and restore** (snapshots plus logs; hours), **pilot light** (data replicated, servers off; tens of minutes), **warm standby** (a small running copy; minutes), **active-active** (two regions serving; about a minute, at double the cost).", "**Replicas are not backups**: they copy deletes and corruption instantly. Keep backups with history (point-in-time recovery), in another account and region with deletion protection, and **test restores** regularly, timing them against the RTO."], "flow_title": "A recovery plan", "flow": [{ "t": "Set RPO and RTO", "d": "per system, with the business" }, { "t": "Pick a strategy", "d": "backup, pilot light, warm, active-active" }, { "t": "Protect backups", "d": "another account, locked, with history" }, { "t": "Drill", "d": "restore and fail over, on a schedule" }], "key": [{ "term": "RPO", "means": "Recovery point objective: the most recent data you can afford to lose, as time." }, { "term": "RTO", "means": "Recovery time objective: how long until the service is back." }, { "term": "Point-in-time recovery", "means": "Restoring a snapshot then replaying logs up to a chosen moment." }, { "term": "Pilot light", "means": "Data kept replicated in a second region, servers off until needed." }, { "term": "Warm standby", "means": "A scaled-down copy of everything running in a second region." }, { "term": "Immutable backup", "means": "A backup that can't be changed or deleted before its retention ends (for example S3 Object Lock)." }], "numbers": ["Restoring at about **200 MB/s**: 2 TB takes about **3 hours**, 10 TB about **14 hours**.", "Cross-region async replication is typically **seconds** behind.", "Active-active costs roughly **2×** one region; pilot light only a little more than one."], "how_intro": "The three chapters on the left. Press Watch it to replay one.", "how": [{ "title": "Replicas are not backups", "text": ["Replication copies mistakes instantly.", "Backups with logs let you restore to a moment before the mistake."], "sim": "live" }, { "title": "Failing over to another region", "text": ["With data already replicated, recovery is promoting, scaling and moving DNS.", "Rehearsed runbooks turn hours into minutes."], "sim": "live" }, { "title": "Test the restore", "text": ["A backup you haven't restored is a hope.", "Drills find missing data and slow restores before a real disaster does."], "sim": "live" }], "choose": [{ "q": "An internal reporting tool can be down for a day and lose an hour of data. Which strategy?", "option": [{ "name": "Active-active in two regions", "grade": "Weak", "text": "Twice the cost for a tolerance nobody asked for.", "sim": "live" }, { "name": "Backup and restore with point-in-time recovery, tested", "grade": "Strong", "text": "Cheap and meets a day's RTO comfortably.", "sim": "live" }] }, { "q": "Payments can lose no more than seconds of data and must be back within 15 minutes. Which strategy?", "option": [{ "name": "Nightly backups", "grade": "Weak", "text": "Up to a day of payments lost, hours to restore.", "sim": "live" }, { "name": "Warm standby with cross-region replication, plus backups", "grade": "Strong", "text": "Seconds of RPO, minutes of RTO; backups still cover bad writes.", "sim": "live" }] }], "tradeoffs": [{ "choice": "Strategy", "pick": "the cheapest that meets each system's RPO and RTO", "over": "the same strategy everywhere", "why": "Payments and internal reports need very different protection." }, { "choice": "Protection against mistakes", "pick": "backups with history in a separate account", "over": "relying on replicas", "why": "Replicas copy deletes; locked backups survive them and attackers." }], "related": ["payments", "file-sync", "photo-sharing"], "interview": { "when": ['When asked "what if the region goes down?" or "what if someone deletes the data?"', "In any design holding money, orders or user files."], "say": [{ "weak": "We have replicas, so we're covered.", "strong": "Replicas cover machine and region loss; for bad writes we keep snapshots plus WAL for point-in-time recovery in a separate, locked account. RPO seconds via cross-region replication, RTO 15 minutes via a warm standby, and we drill both quarterly." }, { "weak": "We back up every night.", "strong": "Nightly backups mean up to 24 hours of RPO; we add continuous log shipping so RPO is about five minutes, and time the restore against the RTO." }], "traps": ["Treating replicas as backups.", "Backups in the same account an attacker or a script can delete.", "Never testing a restore."] }, "check": [{ "q": "What does RPO measure?", "options": ["How long recovery takes", "How much recent data you can lose", "How many replicas you have"], "answer": 1, "why": "Recovery point: the last moment you can get back to." }, { "q": "Why isn't a replica a backup?", "options": ["It's too slow", "It copies deletes and corruption immediately", "It's in the same region"], "answer": 1, "why": "Backups keep history; replicas keep only the present." }, { "q": "Which strategy has the lowest RTO?", "options": ["Backup and restore", "Pilot light", "Active-active"], "answer": 2, "why": "The second region is already serving." }, { "q": "What makes a backup trustworthy?", "options": ["Its size", "A recent, timed, successful restore test", "Encryption alone"], "answer": 1, "why": "Only a tested restore proves it works and how long it takes." }] }, "sim": [{ "id": "live", "title": "Disaster recovery, live", "live": "disaster-recovery", "intro": "A shop runs in one city. One day the building burns down. One other day somebody deletes the wrong table. Before that happens, two questions need an answer: how much may be lost, and how long may it take?", "outro": "You lost a day, then minutes, then seconds, and saw what each step costs. Now choose the plan yourself, and test it with a disaster.", "step": [{ "from": "users", "to": "dns", "msg": "One city", "kind": "how it works", "t": "Everything in one place", "say": "Buyers, orders and all the data are in one building. It works well and it is cheap. If the building burns, everything is gone, and the shop is closed for ever.", "idea": "Think about it on a good day.", "panel": "cost" }, { "from": "users", "to": "dns", "msg": "Backups at night", "kind": "improvement", "t": "A copy in the next room", "say": "Every night the whole database is copied. If somebody deletes something now, you can put it back. But the copies lie in the same building.", "idea": "A copy is a start.", "set": { "every": 86400 }, "panel": "cost" }, { "from": "users", "to": "dns", "msg": "The building burns", "kind": "problem", "t": "And the copies with it", "say": "City 1 is gone. The shop is gone, and the backups were in the next room. There is nothing to put back.", "idea": "Keep the key and the spare key apart.", "set": { "hit": "city" }, "panel": "time" }, { "from": "users", "to": "dns", "msg": "Another city", "kind": "solution", "t": "The copies are somewhere else", "say": "Now the backups are sent to city 2, so there is something left. But orders since last night are missing, and it takes hours: notice it, decide, start servers, read 2 TB back.", "idea": "It works, and it hurts.", "set": { "far": 1 }, "panel": "time" }, { "from": "users", "to": "dns", "msg": "Two numbers", "kind": "insight", "t": "How much, and how long?", "say": "How many hours of orders may be lost? That number is called **RPO**, and it depends on how often you copy. How long may the shop be closed? That one is called **RTO**, and it depends on how quickly you can put it back.", "idea": "Two questions, two different solutions.", "panel": "every" }, { "from": "users", "to": "dns", "msg": "Every change", "kind": "improvement", "t": "Nearly nothing is lost", "say": "Besides an hourly backup, each single change is now sent to city 2 and kept there. So only the last few minutes are missing. Reading it back takes just as long as before.", "idea": "Less is lost. It is not any quicker.", "set": { "every": 3600, "log": 1 }, "panel": "every" }, { "from": "users", "to": "dns", "msg": "Try it out", "kind": "improvement", "t": "Before you need it", "say": "You have never put a backup back. Does it work? Who knows how? So the team practises it twice a year. The steps are written down, and hours of searching and guessing are gone.", "idea": "A backup you never tried is only a hope.", "set": { "tried": 1 }, "panel": "tried" }, { "from": "users", "to": "dns", "msg": "A second shop", "kind": "solution", "t": "Ready and waiting", "say": "In city 2 a full copy of the shop runs all the time and follows every order. When city 1 goes, buyers are sent over. Closed for minutes instead of hours. But you pay for two shops.", "idea": "Quick recovery is bought in advance.", "set": { "warm": "all", "back": 1 }, "panel": "ways" }, { "from": "users", "to": "dns", "msg": "Deleted", "kind": "problem", "t": "The second shop obeys", "say": "Another day, both cities are fine. Somebody deletes the orders by mistake. The second shop does exactly the same, a few seconds later. Now two shops are empty, and only the backup helps.", "idea": "A copy that follows is not a backup.", "set": { "hit": "wipe", "back": 0 }, "panel": "time" }, { "from": "users", "to": "dns", "msg": "In between", "kind": "trade-off", "t": "Only the data waits", "say": "Many shops do not need minutes. In city 2 only the database runs, and servers are started when they are needed. The shop is closed for about an hour, and the bill is far smaller.", "idea": "Pay for the hour you really need.", "set": { "hit": "", "warm": "data" }, "panel": "ways" }, { "from": "users", "to": "dns", "msg": "The whole design", "kind": "complete design", "t": "What to remember", "say": "Keep copies in another city, and every change with them. Decide how much may be lost and how long it may take, then buy just that. And practise it.", "idea": "The plan is worth as much as the last time you tried it.", "panel": "sum" }] }], "play": { "intro": "Users reach region A through DNS. Push the traffic and see which part limits it; the same must fit in region B after a failover.", "rps": 1500, "flow": [{ "name": "Requests", "share": 1, "path": ["users", "dns", "appA", "dbA"] }], "goal": [{ "text": "Push traffic until region A's **database** goes past 100%.", "overload": "dbA", "hold": 2, "win": "Region B must be able to carry this too, or failover just moves the outage." }, { "text": "Handle **5,000** requests a second with p95 under **200 ms** and under **1%** errors.", "rps": 5e3, "p95": 200, "err": 1 }] } } });

// src/js/14-disaster-recovery.js
{
  let fate = function(c, hit) {
    const T = [["Notice it", NOTICE]], old = c.every ? c.every / 2 : Infinity, load = SIZE / READ, end = (lost, rest) => ({ lost, steps: T.concat(rest) });
    if (hit === "city") {
      if (c.warm === "all") return end(LAG, [["Switch over", SWITCH]]);
      if (c.warm === "data") return end(LAG, [["Decide", DECIDE], ["Start servers", BUILD / 4], ["Switch over", SWITCH]]);
      if (!c.every || !c.far) return { lost: Infinity, steps: null };
      return end(c.log ? 5 * MIN : old, [["Decide", c.tried ? DECIDE : 3 * DECIDE], ["Start servers", c.tried ? BUILD / 2 : BUILD * 2], ["Read it back", load], ["Switch over", SWITCH]]);
    }
    if (!c.every) return { lost: Infinity, steps: null };
    return end(c.log ? 1 * MIN : old, [["Decide", c.tried ? DECIDE : 3 * DECIDE], ["Read it back", load]]);
  }, run = function(c, n, seed, keep = true) {
    let A, B;
    const up = !c.hit || c.back, two = c.back && c.hit === "city";
    return kPlay({
      n,
      rate: c.rps,
      seed,
      keep,
      look: 10,
      setup(s) {
        A = s.st("shop", 40);
        B = s.st("shop2", 40);
        const e = keep ? n * 1e3 / c.rps : 0;
        if (c.every && up && !two) for (let t = 200; t < e; t += c.log ? 120 : 1600) s.at(t, () => s.side(function* () {
          yield ["go", "shop", "store", 30, "cdc", 90];
        }));
        if (c.warm !== "none" && up && !two) for (let t = 90; t < e; t += 90) s.at(t, () => s.side(function* () {
          yield ["go", "shop", "shop2", 30, "up", 90];
        }));
      },
      *make(r, s) {
        const to = two ? "shop2" : "shop";
        yield ["go", "u", to, RTT / 2, up ? "req" : "fail"];
        if (!up) {
          r.bad = 1;
          yield ["back", "u", to, RTT / 2, "fail"];
          return;
        }
        yield ["in", two ? B : A, s.exp(WORK), "u"];
        yield ["back", "u", to, RTT / 2];
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", "Buyers", 0, 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    const city = c.hit === "city", wiped = c.hit === "wipe" && !c.back;
    N.push(kPart("shop", "sql", tight ? "Shop" : "Shop, city 1", ...kAt(4, -1.4), city ? { state: "dead", tag: "Gone" } : wiped ? { state: "over", tag: tight ? "Empty" : "Orders deleted" } : {}));
    E.push(["u", "shop"]);
    if (c.warm !== "none") {
      N.push(kPart("shop2", "sql", tight ? "Shop 2" : "Shop, city 2", ...kAt(4, 2.6), wiped ? { low: 1, state: "over", tag: tight ? "Empty" : "Deleted, too" } : { low: 1, tag: tight ? "" : c.back && city ? "Open" : c.warm === "all" ? "Ready" : "Data only" }));
      E.push(city ? null : ["shop", "shop2", "dash"], ["u", "shop2"]);
    } else if (city && c.back) {
      N.push(kPart("shop2", "sql", tight ? "Shop 2" : "Shop, city 2", ...kAt(4, 2.6), { low: 1, tag: tight ? "" : "Built again" }));
      E.push(["u", "shop2"]);
    }
    if (c.every) {
      const lost = city && !c.far;
      N.push(kPart("store", "blob", tight ? "Backup" : c.far ? "Backups, city 2" : "Backups, city 1", ...kAt(7.2, -0.4), lost ? { state: "dead", tag: "Gone, too" } : { tag: tight ? "" : c.log ? "And every change" : c.every >= DAY ? "Every night" : "Every hour" }));
      if (!lost) E.push(["shop", "store", "dash"]);
    }
    return { nodes: N, edges: E.filter(Boolean) };
  }, kWaterS = function(S) {
    let at = 0;
    const all = S.reduce((s, x) => s + x[1], 0);
    return `<div class="st-water">${S.map(([t, v]) => {
      const a = at;
      at += v;
      return `<div><span>${t}</span><i><u style="margin-left:${(100 * a / all).toFixed(1)}%;width:${Math.max(1.5, 100 * v / all).toFixed(1)}%"></u></i><b>${span(v)}</b></div>`;
    }).join("")}</div>`;
  };
  const MIN = 60, HOUR = 3600, DAY = 86400, NOTICE = 10 * MIN, DECIDE = 20 * MIN, BUILD = 2 * HOUR, SIZE = 2e3, READ = 0.2, SWITCH = 5 * MIN, LAG = 5, RTT = 40, WORK = 20;
  const base = { rps: 40, every: 0, far: 0, warm: "none", log: 0, tried: 0, hit: "", back: 0 };
  const price = (c) => 1 + (c.every ? 0.05 + 0.1 * Math.min(1, HOUR / c.every) * 0.5 : 0) + (c.log ? 0.05 : 0) + (c.warm === "data" ? 0.35 : c.warm === "all" ? 0.9 : 0);
  const solve = kKeep((c) => {
    const hit = c.hit || "city", F = fate(c, hit), down = F.steps ? F.steps.reduce((s, x) => s + x[1], 0) : Infinity;
    return Object.assign(kStats(run(c, 3e3, 7, false), c.rps), { lost: F.lost, down, steps: F.steps, price: price(c), orders: F.lost * c.rps * 0.05 });
  });
  const span = (v) => !isFinite(v) ? "for ever" : v >= 1.5 * DAY ? (v / DAY).toFixed(1) + " days" : v >= HOUR ? +(v / HOUR).toFixed(1) + (v === HOUR ? " hour" : " hours") : v >= MIN ? Math.round(v / MIN) + " min" : Math.round(v) + " s", gone = (v) => isFinite(v) ? "last " + span(v) : "all";
  const PANELS = {
    cost: (c, M) => ["If it happened now", kRow("City 1 burns", "") + kRow("Orders gone", gone(fate(c, "city").lost), isFinite(fate(c, "city").lost) ? "" : "bad") + kRow("Closed for", ever(D(c, "city")), isFinite(D(c, "city")) ? "" : "bad") + kRow("Somebody deletes", "") + kRow("Orders gone", gone(fate(c, "wipe").lost), isFinite(fate(c, "wipe").lost) ? "" : "bad") + kRow("Closed for", ever(D(c, "wipe")), isFinite(D(c, "wipe")) ? "" : "bad")],
    time: (c, M) => M.steps ? ["Until the shop is open again", kWaterS(M.steps) + kRow("Closed for", span(M.down), M.down > 2 * HOUR ? "bad" : "good") + kRow("Orders gone", gone(M.lost), M.lost > HOUR ? "bad" : "good")] : ["Until the shop is open again", kRow("Copies left", "none", "bad") + kRow("Orders", "gone", "bad") + kRow("Customers", "gone", "bad") + kRow("Closed for", "ever", "bad")],
    every: (c) => ["How old is the last copy?", kBars([[DAY, 0, "Every night"], [HOUR, 0, "Every hour"], [HOUR, 1, "And every change"]].map(([e, l, t]) => {
      const v = fate(Object.assign({}, c, { every: e, log: l, warm: "none", far: 1 }), "wipe").lost;
      return [t, Math.sqrt(v), span(v), v > 6 * HOUR ? "bad" : "good", c.every === e && c.log === l];
    })) + kRow("Orders gone", "from half that time")],
    ways: (c) => ["What does it cost?", [["Backups", { warm: "none" }], ["Data waits", { warm: "data" }], ["All of it waits", { warm: "all" }]].map(([t, o]) => {
      const X = Object.assign({}, c, o);
      return kRow(`${t}: closed`, span(D(X, "city")), c.warm === o.warm ? "good" : "");
    }).join("") + [["Backups", { warm: "none" }], ["Data waits", { warm: "data" }], ["All of it waits", { warm: "all" }]].map(([t, o]) => kRow(`${t}: bill`, "×" + price(Object.assign({}, c, o)).toFixed(1))).join("")],
    tried: (c, M) => ["Have you ever tried it?", kRow("Backups that do not work", c.tried ? "you would know" : "nobody knows", c.tried ? "good" : "bad") + kRow("Who knows how?", c.tried ? "it is written down" : "one person, on holiday", c.tried ? "good" : "bad") + kRow("Closed for", span(M.down), c.tried ? "good" : "bad")],
    sum: (c, M) => ["The whole design", kRow("Orders gone", gone(fate(c, "city").lost)) + kRow("Closed for", ever(D(c, "city"))) + kRow("After a deletion", gone(fate(c, "wipe").lost)) + kRow("Bill", "×" + M.price.toFixed(1)) + kRow("Practised", c.tried ? "twice a year" : "never", c.tried ? "good" : "bad")]
  };
  const ever = (v) => isFinite(v) ? span(v) : "ever", D = (c, h) => {
    const s = fate(c, h).steps;
    return s ? s.reduce((a, x) => a + x[1], 0) : Infinity;
  };
  SD_LIVE["disaster-recovery"] = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    legend: [["cdc", "a backup"], ["up", "a copy of each order"], ["fail", "nobody answers"]],
    slow: 8,
    cards: (c, M) => [{ k: "lost", t: "Orders gone", v: M.lost, fmt: gone, tone: M.lost > HOUR ? "bad" : M.lost > 10 * MIN ? "warm" : "good" }, { k: "down", t: "Closed for", v: M.down, fmt: (v) => isFinite(v) ? span(v) : "ever", tone: M.down > 8 * HOUR ? "bad" : M.down > HOUR ? "warm" : "good" }, { k: "price", t: "Bill", v: M.price, fmt: (v) => "×" + v.toFixed(1), tone: M.price > 1.5 ? "warm" : "" }, { k: "bad", t: "Right now", v: M.bad > 0.5 ? 1 : 0, fmt: (v) => v > 0.5 ? "closed" : "open", tone: M.bad > 0.5 ? "bad" : "good" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Requests", (v) => kN(v) + "/s"], ["every", "Backups", (v) => v ? v >= DAY ? "every night" : "every hour" : "none"], [(c) => c.every ? c.far : null, "They are kept", (v) => v ? "in another city" : "in the same city"], ["log", "Every change", (v) => v ? "is kept, too" : "is not kept"], ["warm", "A second place", (v) => ({ none: "none", data: "has the data", all: "is ready to go" })[v]], ["tried", "Putting it back", (v) => v ? "is practised" : "was never tried"], ["hit", "City 1", (v) => ({ "": "is fine", city: "is gone", wipe: "has lost its orders" })[v]], ["back", "The shop", (v) => v ? "is open again" : "is closed"]], [["Orders gone", (M) => M.lost, gone, true], ["Closed for", (M) => M.down, (v) => isFinite(v) ? span(v) : "ever", true], ["Bill", (M) => M.price, (v) => "×" + v.toFixed(1), true]]),
    operate: {
      start: { every: DAY, hit: "city" },
      rps: [10, 100],
      rate: "Requests",
      panels: [["time", "Until it is open"], ["every", "How often"], ["ways", "What it costs"]],
      segs: [{ k: "every", t: "Backups", o: [[0, "None"], [DAY, "Every night"], [HOUR, "Every hour"]] }, { k: "far", t: "They are kept", when: (S) => S.every, o: [[0, "In city 1"], [1, "In city 2"]] }, { k: "log", t: "Every change", when: (S) => S.every, o: [[0, "Not kept"], [1, "Kept, too"]] }, { k: "warm", t: "A second place", o: [["none", "None"], ["data", "Has the data"], ["all", "Is ready"]] }, { k: "tried", t: "Putting it back", o: [[0, "Never tried"], [1, "Practised"]] }, { k: "hit", t: "What happens", o: [["city", "City 1 is gone"], ["wipe", "Orders deleted"]] }],
      why(c, M) {
        if (!isFinite(M.lost)) return c.hit === "wipe" ? "Somebody deleted the orders. The second place did what it is told and deleted them, too. **A copy that follows is not a backup.**" : c.every ? "The backups were in the same building. They are gone, too." : "There is no copy anywhere. That is the end of the shop.";
        return `The orders of the last **${span(M.lost)}** are gone, and the shop is closed for **${span(M.down)}**. ${M.down > 4 * HOUR ? `Most of that is reading ${SIZE / 1e3} TB back.` : c.warm === "all" && c.hit === "city" ? "The second place only had to take over." : ""}`;
      },
      goals: [
        { text: "Lose city 1, and **survive** it.", test: (c, M) => c.hit === "city" && isFinite(M.down), win: "A copy in another city is the smallest thing that helps." },
        { text: "Be open again **within 15 minutes**.", test: (c, M) => c.hit === "city" && M.down <= 15 * MIN, win: "That is what the double bill buys." },
        { text: "Now somebody **deletes** the orders. Lose less than 5 minutes of them.", test: (c, M) => c.hit === "wipe" && M.lost < 5 * MIN, win: "Only what was kept can be read back." }
      ]
    }
  };
}
