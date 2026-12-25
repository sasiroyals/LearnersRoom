import {
  SD_LIVE,
  kAt,
  kBars,
  kDiff,
  kDots,
  kFailCard,
  kKeep,
  kMs,
  kN,
  kPart,
  kPct,
  kPlay,
  kRow,
  kStats
} from "./c.GKRD336J.js";
import "./c.U432LIH7.js";
import {
  SD_CONCEPTS
} from "./c.XIOUYJ5G.js";
import "./c.SYNBFMHN.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.heavy.7.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "cap": { "learn": { "idea": ["Copies on different machines talk over a network, and networks fail: cables are cut, switches die, a data centre is cut off. This is a **partition**. It is not a question of if, but how often.", "**CAP** says: during a partition, a system must give up either **consistency** (every read sees the latest write) or **availability** (every request gets an answer). **CP** systems refuse on the side that cannot reach a majority. **AP** systems keep answering and merge the differences later (**eventual consistency**).", "Most of the time there is no partition, and the real trade-off is **latency vs consistency** (the PACELC idea): waiting for other copies, especially in other regions, makes every write slower. Choose per kind of data: money, stock and bookings want consistency; carts, likes, feeds and view counts can be a little stale."], "flow_title": "Choosing per kind of data", "flow": [{ "t": "Could a stale answer cost money or trust?", "d": "choose consistency (CP)" }, { "t": "Is an error worse than a slightly old answer?", "d": "choose availability (AP)" }, { "t": "No partition?", "d": "still pay latency for strong consistency" }, { "t": "AP data", "d": "decide how conflicts merge" }], "key": [{ "term": "Partition", "means": "Part of the system cannot talk to another part, though both are running." }, { "term": "Consistency (in CAP)", "means": "Every read returns the most recent write." }, { "term": "Availability (in CAP)", "means": "Every request to a working node gets a non-error answer." }, { "term": "Quorum / majority", "means": "More than half the copies must agree, so two sides can never both win." }, { "term": "Eventual consistency", "means": "Copies may differ for a while but converge once updates stop flowing." }, { "term": "Last write wins", "means": "A simple merge that keeps the newest change and silently drops the other." }, { "term": "PACELC", "means": "If Partition: Availability or Consistency; Else: Latency or Consistency." }], "numbers": ["London to New York round trip: about **75 ms**; to Sydney: about **250 ms**. A strongly consistent cross-region write pays at least one.", "Within one data centre, replicas are about **1 ms** apart, so strong consistency is cheap there.", "A majority of **3** copies is 2; of **5** is 3. Five copies survive two failures."], "how_intro": "The three chapters, plus how real databases choose.", "how": [{ "title": "Normal operation", "text": ["With the network fine, a consistent system confirms a write only after a majority of copies have it. Reads anywhere see it. The cost is the round trip to the other copies."], "sim": "live" }, { "title": "CP: refuse rather than be wrong", "text": ["During a partition, only the side with a majority keeps accepting writes. The other side returns errors. Use for money, inventory, bookings and anything with a uniqueness rule."], "sim": "live" }, { "title": "AP: answer, then merge", "text": ["Every side keeps working and records its changes. When the link returns, changes are merged: union for carts, sum for counters, last write wins when losing one is acceptable."], "sim": "live" }, { "title": "Real systems", "text": ["Spanner, CockroachDB, etcd and ZooKeeper lean CP. Cassandra and DynamoDB lean AP by default but let you ask for quorum reads and writes per request. Many apps mix: a CP database for orders, an AP store for sessions and feeds."] }], "choose": [{ "q": "A concert ticket site runs in two regions. A partition cuts them apart during a big sale. Which behaviour do you want?", "option": [{ "name": "Both regions keep selling from their own copy", "grade": "Weak", "text": "The same seat can be sold in both regions. Refunds and angry fans follow." }, { "name": "Only the region with the majority sells; the other shows `try again`", "grade": "Strong", "text": "A seat can never be sold twice. Some buyers wait a few minutes, which beats a double sale.", "sim": "live" }, { "name": "Stop selling everywhere", "grade": "Weak", "text": "Safe but needlessly unavailable: the majority side could keep selling correctly." }] }, { "q": "A social app's like counter is replicated in three regions. What do you choose?", "option": [{ "name": "Strong consistency: every like waits for a majority across regions", "grade": "Weak", "text": "Every tap pays 100+ ms and fails during partitions, for a number nobody needs to be exact." }, { "name": "AP with counters that merge by adding up", "grade": "Strong", "text": "Likes are accepted locally and summed later. A count that is briefly off by a few is fine.", "sim": "live" }] }], "tradeoffs": [{ "choice": "Bookings, payments, stock", "pick": "consistency (CP)", "over": "availability", "why": "A wrong answer costs money and trust; a short error is acceptable." }, { "choice": "Likes, views, carts, feeds", "pick": "availability (AP)", "over": "consistency", "why": "Users prefer an answer; small, temporary differences are harmless and can be merged." }], "related": ["ticket-booking", "payments", "news-feed", "chat"], "interview": { "intro": "Do not just recite CAP. Say which data needs which guarantee, what happens during a partition, and what consistency costs in latency.", "when": ["Data replicated across regions or data centres.", "Anything with scarce stock: seats, rooms, items in a flash sale.", "When the interviewer asks `what if a region goes down?`"], "say": [{ "weak": "We choose AP because availability matters.", "strong": "Seat holds go to a CP store (a single-leader Postgres per region shard, or Spanner) so a seat is never sold twice; the event page and like counts are served from an AP cache that can be a few seconds stale." }, { "weak": "CAP means we can only have two of three.", "strong": "Partitions will happen, so the real choice is what each piece of data does during one, and whether we pay cross-region latency on every write the rest of the time." }], "traps": ["Treating CAP as `pick any two` as if partitions were optional.", "Choosing one model for all data in the system.", "Forgetting how AP conflicts are merged."] }, "check": [{ "q": "In CAP, what is a partition?", "options": ["A database table", "Two parts of a system that are up but cannot talk to each other", "A crashed server"], "answer": 1, "why": "Both sides run; the link between them is broken." }, { "q": "During a partition, a CP system on the minority side...", "options": ["Keeps answering from its copy", "Refuses requests", "Deletes its data"], "answer": 1, "why": "It cannot be sure its data is current." }, { "q": "Which data suits an AP choice?", "options": ["Seat bookings", "Bank balance", "View counts on videos"], "answer": 2, "why": "Briefly stale counts are harmless." }, { "q": "Without any partition, what does strong consistency across regions cost?", "options": ["Nothing", "Latency: writes wait for other regions", "Storage"], "answer": 1, "why": "That is the `else latency` part of PACELC." }] }, "sim": [{ "id": "live", "title": "Consistency and CAP, live", "live": "cap", "intro": "Concert seats are sold in London and in New York. Both cities keep a copy of who sits where. Then the line between them is cut, and each city has to decide alone.", "outro": "You saw both choices: refuse, or answer and maybe be wrong. Now cut the line yourself, and choose for seats and for likes.", "step": [{ "from": "client", "to": "lon", "msg": "Ask first", "kind": "how it works", "t": "Two cities, one list", "say": "Before a city sells a seat, it asks the other one. Only when both agree is the seat sold. That takes one trip across the ocean and back for every sale.", "idea": "Both always know the same.", "panel": "agree" }, { "from": "client", "to": "lon", "msg": "The line is cut", "kind": "problem", "t": "Now nobody can ask", "say": "The cable between the cities is broken. London asks and hears nothing. Is New York gone, or is it selling right now? London cannot tell, and New York cannot either. So both stop.", "idea": "No answer can mean two things.", "set": { "split": 1 }, "panel": "agree" }, { "from": "client", "to": "lon", "msg": "Go on anyway", "kind": "solution", "t": "Stay open", "say": "First idea: each city simply sells from its own copy. Everybody can buy again, and quickly. This choice is called **available**.", "idea": "Always an answer, not always a true one.", "set": { "how": "go" }, "panel": "twice" }, { "from": "client", "to": "lon", "msg": "Two owners", "kind": "impact", "t": "The same seat, sold twice", "say": "London does not know what New York sells. When the line is back, some seats have two owners. Somebody will stand in front of a taken chair tonight.", "idea": "You see the price only later.", "panel": "twice" }, { "from": "client", "to": "lon", "msg": "A third vote", "kind": "solution", "t": "The bigger half goes on", "say": "Now a small third site near New York gets a vote, and two of three must agree. New York and the third site are two. London is alone, so it refuses. This choice is called **consistent**.", "idea": "There can be only one bigger half.", "set": { "how": "wait", "vote": 1 }, "panel": "agree" }, { "from": "client", "to": "lon", "msg": "Send them over", "kind": "improvement", "t": "London is closed, not its buyers", "say": "Europeans can still reach New York themselves. Their orders are sent there while London may not sell. It is slower for them, but they get a real seat.", "idea": "Refusing in one place need not mean refusing.", "set": { "alt": 1 }, "panel": "who" }, { "from": "client", "to": "lon", "msg": "A normal day", "kind": "trade-off", "t": "What asking costs", "say": "The line is back. It is cut maybe one hour a year. But asking first costs time on every sale of every day. Selling at once is much quicker, and a few seats still collide.", "idea": "You pay for certainty all year, not only when the line is cut.", "set": { "split": 0, "how": "go" }, "panel": "price" }, { "from": "client", "to": "lon", "msg": "Likes", "kind": "insight", "t": "Some things cannot collide", "say": "The line is cut again, but this time people press “like”. Both cities count for themselves and add the numbers up later. Nobody notices, nobody is refused, and nothing is wrong afterwards.", "idea": "Ask what happens if both say yes.", "set": { "split": 1, "what": "like" }, "panel": "likes" }, { "from": "client", "to": "lon", "msg": "The whole design", "kind": "complete design", "t": "Choose for each kind of data", "say": "Seats and money: ask first, and let the bigger half go on. Likes and views: answer at once and add up later. The **CAP theorem** says only this: when the line is cut, you cannot have both.", "idea": "Not one choice for the company. One for each kind of data.", "set": { "what": "seat", "how": "wait" }, "panel": "sum" }] }], "play": { "intro": "Two copies of the stock, one in London and one in New York. Every sale is written to the local copy and copied across the Atlantic. Push the traffic and watch both copies fill up.", "rps": 3e3, "flow": [{ "name": "Europe buys", "share": 0.3, "path": ["client", "lon", "nyc"] }, { "name": "Europe looks", "share": 0.2, "path": ["client", "lon"] }, { "name": "America buys", "share": 0.3, "path": ["nyc_user", "nyc", "lon"] }, { "name": "America looks", "share": 0.2, "path": ["nyc_user", "nyc"] }], "node": [{ "id": "lon", "n": 2, "cap": 4e3 }, { "id": "nyc", "n": 2, "cap": 4e3 }], "goal": [{ "text": "Push traffic until the **London copy** goes past 100%.", "overload": "lon", "hold": 2, "win": "Every sale is written twice: once where it happens and once in the other copy. Copies multiply write work." }, { "text": "Serve **20,000** requests a second with p95 under **150 ms** and under **1%** errors.", "rps": 2e4, "p95": 150, "err": 1 }, { "text": "At **8,000** a second, **kill a server** and keep errors under **1%**.", "rps": 8e3, "killed": true, "err": 1, "win": "Spare capacity means one dead server does not hurt anyone." }] } } });

// src/js/14-cap.js
{
  let run = function(c, n, seed, keep = true) {
    let known = {}, sold = {};
    const free = (set, R) => {
      for (let k = 0; k < 40; k++) {
        const x = Math.floor(R() * SEATS);
        if (!set.has(x)) return x;
      }
      for (let x = 0; x < SEATS; x++) if (!set.has(x)) return x;
      return -1;
    };
    const of = (o, k) => o[k] || (o[k] = /* @__PURE__ */ new Set());
    return kPlay({
      n,
      rate: c.rps,
      seed,
      keep,
      look: 4,
      *make(r, s) {
        const eu = s.R() < 0.5, me = eu ? "eu" : "us", home = eu ? "lon" : "nyc", other = eu ? "nyc" : "lon", cut = c.split && c.how === "wait" && eu && c.vote, at = cut && c.alt ? "nyc" : home, way = at === home ? NEAR : OVER;
        r.eu = eu ? 1 : 0;
        yield ["go", me, at, way];
        const show = Math.floor(s.t / SHOW);
        if (c.how === "wait") {
          const near = c.vote && at === "nyc", ok = near || !c.split, ask = near ? "vote" : at === "nyc" ? "lon" : "nyc", d = near ? COAST : SEA;
          const W = [ask, at].sort().join() === ["lon", "nyc"].join() ? ["lon", "nyc"] : ["nyc", "vote"], on = at === W[0];
          yield [on ? "go" : "back", W[0], W[1], d, ok ? "up" : "fail"];
          if (!ok) {
            yield PATIENCE - d;
            r.bad = 1;
            yield ["back", me, at, way, "fail"];
            return;
          }
          yield WORK;
          if (c.what === "seat") {
            const S = of(sold, show), x = free(S, s.R);
            S.add(x);
          }
          yield [on ? "back" : "go", W[0], W[1], d, "up"];
        } else {
          yield WORK;
          if (c.what === "seat") {
            const K = of(known, at + show), x = free(K, s.R), S = of(sold, show);
            if (S.has(x)) {
              r.twice = 1;
              r.seat = x;
            }
            S.add(x);
            K.add(x);
            if (!c.split) s.at(s.t + SEA, () => of(known, other + show).add(x));
          }
          if (!c.split) s.side(function* () {
            yield [at === "lon" ? "go" : "back", "lon", "nyc", SEA, "cdc"];
          });
        }
        yield ["back", me, at, way];
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("eu", "client", tight ? "Europe" : "Buyers in Europe", 0, 0), kPart("us", "client", tight ? "America" : "Buyers in America", ...kAt(0, 3.6))], E = [];
    if (c.off) return { nodes: N, edges: E };
    const no = c.split && c.how === "wait";
    N.push(kPart("lon", "sql", "London", ...kAt(3.8, -1), no ? { state: "over", tag: "Sells nothing" } : {}), kPart("nyc", "sql", tight ? "N. York" : "New York", ...kAt(3.8, 2.6), Object.assign({ low: 1 }, no && !c.vote ? { state: "over", tag: "Sells nothing" } : {})));
    E.push(["eu", "lon"], ["us", "nyc"], ...c.split && (c.vote || c.how === "go") ? [] : [["lon", "nyc"]]);
    if (c.vote) {
      N.push(kPart("vote", "registry", tight ? "Third" : "Third site", ...kAt(6.6, 1.2), { small: 1 }));
      E.push(["nyc", "vote"]);
    }
    if (c.alt && no && c.vote) E.push(["eu", "nyc", "dash"]);
    return { nodes: N, edges: E };
  };
  const NEAR = 20, SEA = 40, COAST = 10, OVER = 50, WORK = 4, SEATS = 500, SHOW = 5e3, PATIENCE = 100;
  const base = { rps: 40, split: 0, how: "wait", vote: 0, alt: 0, what: "seat" };
  const med = (a) => a.length ? a.sort((x, y) => x - y)[a.length >> 1] : NaN;
  const solve = kKeep((c) => {
    const q = run(c, 8e3, 7, false).filter((r) => !r.bg), ok = q.filter((r) => !r.bad), t = (r) => r.t3 - r.t0, X = q.find((r) => r.twice);
    return Object.assign(kStats(q, c.rps), { twice: q.filter((r) => r.twice).length / q.length, eu: med(ok.filter((r) => r.eu).map(t)), us: med(ok.filter((r) => !r.eu).map(t)), seat: X ? X.seat + 1 : 0 });
  });
  const like = (c, o) => solve(Object.assign({}, c, o)), pc = (v) => v > 0 && v < 0.1 ? (v * 100).toFixed(1) + "%" : kPct(v);
  const PANELS = {
    agree: (c, M) => ["May I sell this seat?", kRow("Sites", c.vote ? 3 : 2) + kRow("Must agree", "2") + kRow("Line to London", c.split ? "cut" : "works", c.split ? "bad" : "good") + kRow("New York can sell", c.split && !c.vote ? "no" : "yes", c.split && !c.vote ? "bad" : "good") + kRow("London can sell", c.split ? "no" : "yes", c.split ? "bad" : "good")],
    twice: (c, M) => ["Both sell on", kRow("London knows", "its own sales") + kRow("New York knows", "its own sales") + kRow("Of 1,000 sales", `${Math.round(M.twice * 1e3)} seats twice`, M.twice > 5e-3 ? "bad" : "good") + (M.seat ? kRow(`Seat ${M.seat}`, "two owners", "bad") : "") + kRow("Cannot buy", kPct(M.bad), M.bad ? "bad" : "good")],
    who: (c, M) => ["How long does it take?", kBars([["Europe", M.eu], ["America", M.us]].map(([t, v]) => [t, isFinite(v) ? v : 0, isFinite(v) ? kMs(v) : "refused", isFinite(v) ? "" : "bad"])) + kRow("London sells", c.split ? "nothing" : "yes", c.split ? "bad" : "good") + kRow("Europeans go to", c.split && c.alt ? "New York" : "London") + kRow("Seats sold twice", pc(M.twice), "good")],
    price: (c) => ["On a normal day", kBars([["Ask first", "wait"], ["Sell at once", "go"]].map(([t, how]) => {
      const X = like(c, { how, split: 0 });
      return [t, X.eu, kMs(X.eu), "", c.how === how];
    })) + [["Ask first", "wait"], ["Sell at once", "go"]].map(([t, how]) => {
      const v = like(c, { how, split: 0 }).twice;
      return kRow(t + ", twice", pc(v), v ? "bad" : "good");
    }).join("")],
    likes: (c, M) => ["Seats, or likes?", kRow("London counts", "+3 likes") + kRow("New York counts", "+5 likes") + kRow("Line is back", "+8, no quarrel", "good") + kRow("Cannot like", kPct(M.bad), M.bad ? "bad" : "good") + kRow("A like takes", kMs(M.p50), "good")],
    sum: () => ["The whole design", kRow("Seats, money", "ask first") + kRow("Likes, views", "answer at once") + kRow("Cut", "the bigger half sells") + kRow("The others", "are sent there") + kRow("Sold twice", "never", "good")]
  };
  SD_LIVE.cap = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    legend: [["up", "asks the other site"], ["cdc", "tells it later"], ["fail", "refused"]],
    slow: 8,
    cards: (c, M) => [{ k: "p50", t: "Half answered in", v: M.p50, fmt: kMs, tone: "" }, Object.assign(kFailCard(M.bad), { t: c.what === "like" ? "Cannot like" : "Cannot buy" }), { k: "twice", t: "Seats sold twice", v: M.twice, fmt: pc, tone: M.twice > 5e-3 ? "bad" : M.twice ? "warm" : "good" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Sales", (v) => kN(v) + "/s"], ["split", "The line between them", (v) => v ? "is cut" : "works"], ["how", "Before selling", (v) => v === "wait" ? "more than half must agree" : "nobody is asked"], ["vote", "A third site", (v) => v ? "has a vote" : "none"], ["alt", "Europeans", (v) => v ? "are sent to New York" : "stay in London"], ["what", "It is about", (v) => v === "seat" ? "seats" : "likes"]], [["Cannot buy", (M) => M.bad, kPct, true], ["Sold twice", (M) => M.twice, pc, true], ["Half answered in", (M) => isFinite(M.p50) ? M.p50 : null, kMs, true]]),
    operate: {
      start: { split: 1 },
      rps: [10, 80],
      rate: "Sales",
      panels: [["agree", "Who may sell"], ["twice", "Sold twice"], ["price", "A normal day"]],
      segs: [{ k: "split", t: "The line", o: [[0, "Works"], [1, "Is cut"]] }, { k: "how", t: "Before selling", o: [["wait", "Ask the others"], ["go", "Ask nobody"]] }, { k: "vote", t: "Third site", o: [[0, "None"], [1, "Has a vote"]] }, { k: "alt", t: "When London may not sell", when: (S) => S.vote && S.how === "wait", o: [[0, "Say sorry"], [1, "Send to New York"]] }, { k: "what", t: "It is about", o: [["seat", "Seats"], ["like", "Likes"]] }],
      why(c, M) {
        if (c.how === "go") return c.what === "like" ? "Both count for themselves and add it up later. Likes cannot collide, so **answering at once costs nothing**." : c.split ? `Everybody can buy, and **${Math.round(M.twice * 1e3)} of 1,000** sales are for a seat the other city has sold already.` : `Quick, and nearly right. For ${kMs(SEA)} the other city does not know about a sale, and now and then that is enough.`;
        if (c.split && !c.vote) return "Two sites, and neither can ask the other. New York cannot know if London is dead or still selling, so **both have to stop**.";
        if (c.split) return c.alt ? `London may not sell, so Europeans buy in New York. It takes ${kMs(M.eu)}, and it works.` : "New York and the third site are two of three, so they may go on. London is alone and **has to refuse**.";
        return `Every sale asks another site first. Nothing is sold twice, and a European waits **${kMs(M.eu)}**.`;
      },
      goals: [
        { text: "The line is cut. Let **half** of the people buy, and sell nothing twice.", test: (c, M) => c.split === 1 && c.what === "seat" && M.bad < 0.6 && M.twice === 0, win: "With three votes there is always a bigger half." },
        { text: "Let **everybody** buy, and sell nothing twice.", test: (c, M) => c.split === 1 && c.what === "seat" && M.bad < 1e-3 && M.twice === 0, win: "London is still closed. Its buyers are not." },
        { text: "Find something where **asking nobody** does no harm.", test: (c, M) => c.split === 1 && c.how === "go" && M.twice === 0 && M.bad < 1e-3, win: "The choice belongs to the data, not to the company." }
      ]
    }
  };
}
