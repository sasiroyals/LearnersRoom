import "./c.ZXCOIMIP.js";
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
} from "./c.3Y4KLDJP.js";
import {
  SD_CONCEPTS
} from "./c.FO75J3R7.js";
import "./c.IAK4DNZ4.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.heavy.46.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "pubsub": { "learn": { "idea": ["In **publish/subscribe**, a producer publishes an event to a **topic** and every **subscriber** gets a copy. The producer does not know who listens, so new features (a fraud check, a loyalty service) are added by subscribing, without touching the producer.", "An **event stream** (Kafka, Kinesis) stores the topic as a durable, ordered **log** split into **partitions**. Events with the same key go to the same partition and stay in order. Each **consumer group** tracks its own **offset**; inside a group, each partition is read by one consumer, so partitions limit parallelism.", "Because events stay in the log for days, a slow group just builds **lag** (and catches up later), and a group can **replay** history after a bug or to build a new service. Compare with a **work queue**, where each message goes to one worker and is deleted when done: queues share work, streams broadcast facts."], "flow_title": "Queue or stream?", "flow": [{ "t": "One job, one worker", "d": "work queue (SQS, RabbitMQ)" }, { "t": "One event, many services", "d": "pub/sub or a stream" }, { "t": "Order per key matters", "d": "stream, keyed by that ID" }, { "t": "Need replay or history", "d": "stream with retention" }], "key": [{ "term": "Topic", "means": "A named stream of events, such as `orders`." }, { "term": "Partition", "means": "One ordered slice of a topic; the unit of ordering and parallelism." }, { "term": "Offset", "means": "An event's position in a partition; a group's offset is how far it has read." }, { "term": "Consumer group", "means": "A set of consumers that share a topic's partitions; each group gets every event." }, { "term": "Lag", "means": "How many events a group has not processed yet." }, { "term": "Retention", "means": "How long the log keeps events, such as 7 days." }, { "term": "Rebalance", "means": "Reassigning a group's partitions when a consumer joins, leaves or dies; the group pauses briefly." }, { "term": "Fan-out", "means": "One event delivered to many subscribers." }], "numbers": ["A Kafka partition handles about **10 MB/s** of writes; clusters handle **millions** of events a second.", "Publishing with replication is about **2 to 10 ms**.", "Typical retention: **7 days**; some topics are kept forever (compacted) as a record of state."], "how_intro": "The three chapters, plus how ordering works.", "how": [{ "title": "Fan-out to independent services", "text": ["One publish, many consumer groups. Each group gets every event and processes it in its own way. Services are decoupled: they do not call each other."], "sim": "live" }, { "title": "Lag and partitions", "text": ["Each group reads at its own pace; lag measures how far behind it is. Within a group one consumer reads each partition, so more partitions allow more parallel consumers."], "sim": "live" }, { "title": "Replay", "text": ["Events stay in the log after they are read. A group can move its offset back to reprocess after a bug, or a new service can read history from the start."], "sim": "live" }, { "title": "Ordering", "text": ["Order is guaranteed only within a partition. Key events by the thing whose order matters (order ID, user ID), so all events for it land in one partition in order."] }, { "title": "Consumer groups and rebalancing", "text": ["Within a group each partition has one reader, so partitions cap parallelism.", "When a consumer dies the group rebalances and survivors resume from committed offsets, so some events are processed twice."], "sim": "live" }], "choose": [{ "q": "When an order is placed, email, stock, analytics and loyalty points must all react. How should the order service tell them?", "option": [{ "name": "Call each service's API in turn", "grade": "Weak", "text": "The order request is now as slow and fragile as the slowest service, and every new listener means changing the order service." }, { "name": "Publish one `OrderPlaced` event to a topic; each service subscribes", "grade": "Strong", "text": "One fast publish. Services are independent, a slow one only builds its own lag, and new ones just subscribe.", "sim": "live" }, { "name": "Put one job on a work queue", "grade": "Weak", "text": "A work queue hands each message to one worker, so only one service would see it." }] }, { "q": "Events for the same order (placed, paid, shipped) must be processed in order. What do you do?", "option": [{ "name": "Use the order ID as the event key", "grade": "Strong", "text": "All events for one order go to the same partition, which is read in order.", "sim": "live" }, { "name": "Use one partition for the whole topic", "grade": "Good", "text": "Ordered, but now only one consumer per group can read: no parallelism." }, { "name": "Random keys", "grade": "Weak", "text": "Events for one order spread across partitions and can be processed out of order." }] }], "tradeoffs": [{ "choice": "Notifying other services", "pick": "publish events", "over": "direct calls", "why": "Loose coupling and resilience; the cost is eventual consistency and harder debugging across services." }, { "choice": "Partition count", "pick": "enough for peak consumers", "over": "very few", "why": "Partitions cap parallelism, but too many add overhead; pick for expected peak with room to grow." }], "related": ["notifications", "news-feed", "ad-clicks", "metrics"], "interview": { "intro": "Use events when several parts must react to the same fact. Name the topic, the key and the consumer groups, and say what happens when one is slow.", "when": ["Several services react to one action.", "High-volume data like clicks, metrics or logs flowing to several systems.", "Need to rebuild or backfill a service from history."], "say": [{ "weak": "We'll use Kafka.", "strong": "The click service publishes to a `clicks` topic with 64 partitions keyed by ad ID; a Flink job aggregates per minute, a fraud group samples clicks, and raw events land in S3. Retention is 7 days, so we can replay after a bug." }, { "weak": "Services subscribe to events.", "strong": "Each consumer group commits offsets after processing and handles duplicates, since delivery is at least once." }], "traps": ["Using a work queue when several services need the same event.", "Expecting global order across partitions.", "Starting more consumers than partitions and expecting more speed."] }, "check": [{ "q": "How many copies of an event does each consumer group receive?", "options": ["One, shared with all groups", "One per group", "One per partition"], "answer": 1, "why": "Every group gets every event." }, { "q": "A topic has 6 partitions. A group starts 10 consumers. How many read?", "options": ["10", "6, and 4 sit idle", "1"], "answer": 1, "why": "One consumer per partition within a group." }, { "q": "What does lag measure?", "options": ["Network delay", "How many events a group has not processed yet", "Disk usage"], "answer": 1, "why": "Distance between the newest event and the group's offset." }, { "q": "Why can a stream replay events but a classic work queue usually cannot?", "options": ["Streams keep events after they are read", "Queues are slower"], "answer": 0, "why": "Queues delete a message once it is acknowledged." }, { "q": "A topic has 6 partitions. How many consumers in one group can be reading at the same time?", "options": ["Any number", "At most 6", "Exactly 1"], "answer": 1, "why": "Each partition is read by one consumer in the group, so extra consumers sit idle." }] }, "sim": [{ "id": "live", "title": "Publish and subscribe, live", "live": "pubsub", "intro": "Somebody buys something, and others want to know: the mails, the stock, the statistics, and next month somebody new. The shop can call each of them. Or it can say it once, where everybody can read it.", "outro": "You called reader after reader, lost orders to a broken one, and then wrote each order once for everybody. Now run the readers yourself.", "step": [{ "from": "orders", "to": "topic", "msg": "Call them", "kind": "how it works", "t": "The shop tells everybody itself", "say": "A buyer orders. The order service saves it, calls Mails, then Stock, and then answers. With two of them that is quick and easy to follow.", "idea": "One after the other, and then the answer.", "panel": "call" }, { "from": "orders", "to": "topic", "msg": "One more", "kind": "problem", "t": "Every order gets slower", "say": "Now Statistics wants to know too. The order service gets one more call, and every buyer waits 30 ms longer. Next month it is the fraud check. The shop has to know them all.", "idea": "Whoever wants to know makes the buyer wait.", "set": { "n": 3 }, "panel": "call" }, { "from": "orders", "to": "topic", "msg": "One is down", "kind": "impact", "t": "No statistics, no orders", "say": "Statistics breaks. The order service calls it, gets an error, and the order fails. The mail is already out. Nobody needs statistics to buy a lamp, and still nobody can.", "idea": "The weakest reader decides for the shop.", "set": { "down": 1 }, "panel": "down" }, { "from": "orders", "to": "topic", "msg": "A topic", "kind": "solution", "t": "Say it once", "say": "The order service now writes “order 512 was placed” into a **topic** and answers. It does not know who reads. Whoever wants to know **subscribes** and reads. Statistics is still down, and orders go through.", "idea": "Say what happened, not who has to do what.", "set": { "how": "topic" }, "panel": "down" }, { "from": "orders", "to": "topic", "msg": "Its own place", "kind": "how it works", "t": "Everybody reads everything", "say": "Statistics is back and reads on from where it stopped. Each reader has its own place in the topic. Reading an event does not take it away, so all of them see every order.", "idea": "A topic is a notebook, not a letterbox.", "set": { "down": 0 }, "panel": "place" }, { "from": "orders", "to": "topic", "msg": "A slow one", "kind": "problem", "t": "One falls behind", "say": "A new report makes Statistics slow, 80 ms for each order. It cannot keep up and falls behind, more every second. But only Statistics does. Buyers and the others notice nothing.", "idea": "Falling behind is a problem for one, not for all.", "set": { "slow": 1 }, "panel": "place" }, { "from": "orders", "to": "topic", "msg": "Helpers", "kind": "solution", "t": "Three copies share the work", "say": "The topic is split into three **parts**. Three copies of Statistics form a group, and each reads one part. Orders of the same customer always go to the same part, so they stay in order.", "idea": "Split the topic, then share the parts.", "set": { "hands": 3 }, "panel": "hands" }, { "from": "orders", "to": "topic", "msg": "Too many hands", "kind": "trade-off", "t": "The parts are the limit", "say": "Six copies are no faster than three. A part is read by one copy at a time, or the order would be lost. Three copies stand around. More parts would help, but they are hard to change later.", "idea": "As many helpers as parts, not more.", "set": { "hands": 6 }, "panel": "hands" }, { "from": "orders", "to": "topic", "msg": "A new reader", "kind": "improvement", "t": "From the very beginning", "say": "The fraud check is new. It starts at the oldest event and learns from a whole week of orders. The shop does not change a line for it.", "idea": "New readers cost the shop nothing.", "set": { "hands": 3, "n": 4 }, "panel": "fresh" }, { "from": "orders", "to": "topic", "msg": "The whole design", "kind": "complete design", "t": "Say it once, read it often", "say": "The shop writes each order once, and four readers use it at their own pace. The price: the mail goes out a moment **later**, and somebody has to watch who falls behind.", "idea": "Good when others only need to know. Call them if you need their answer.", "panel": "sum" }] }], "play": { "intro": "The order service publishes events to a topic; email, stock and analytics each read them at their own pace. Push the traffic and find the slow reader.", "rps": 2e3, "flow": [{ "name": "To email", "share": 0.34, "path": ["orders", "topic", "email"] }, { "name": "To stock", "share": 0.33, "path": ["orders", "topic", "stock"] }, { "name": "To analytics", "share": 0.33, "path": ["orders", "topic", "analytics"] }], "node": [{ "id": "orders", "n": 2, "cap": 5e3 }, { "id": "email", "n": 2, "cap": 1e3 }, { "id": "stock", "n": 2, "cap": 1e3 }, { "id": "analytics", "n": 1, "cap": 1e3 }], "goal": [{ "text": "Push traffic until **Analytics** goes past 100%.", "overload": "analytics", "hold": 2, "win": "The slowest reader falls behind alone; the others keep up because the topic keeps every event." }, { "text": "Serve **20,000** requests a second with p95 under **150 ms** and under **1%** errors.", "rps": 2e4, "p95": 150, "err": 1 }, { "text": "At **6,000** a second, **kill a server** and keep errors under **1%**.", "rps": 6e3, "killed": true, "err": 1, "win": "Spare capacity means one dead server does not hurt anyone." }] } } });

// src/js/14-pubsub.js
{
  let run = function(c, n, seed, keep = true) {
    let R = [];
    return kPlay({
      n,
      rate: c.rps,
      seed,
      keep,
      look: 4,
      setup(s) {
        R = WHO.slice(0, c.n).map((w, i) => Array.from({ length: able(c, i) }, () => s.st(w[0], W)));
      },
      *make(r, s) {
        yield ["go", "u", "shop", RTT / 2];
        yield SAVE;
        const work = (i, from) => function* () {
          yield ["go", from, WHO[i][0], 0.5, "up"];
          if (i === 2 && c.down) {
            yield ["back", from, WHO[i][0], 0.5, "fail"];
            return;
          }
          yield ["in", R[i][r.i % R[i].length], s.exp(ms(c, i)), from, "up"];
          if (from === "shop") yield ["back", from, WHO[i][0], 0.5];
        };
        if (c.how === "call") {
          for (let i = 0; i < c.n; i++) {
            yield* work(i, "shop")();
            if (i === 2 && c.down) {
              r.bad = 1;
              break;
            }
          }
        } else {
          yield ["go", "shop", "topic", KAFKA, "cdc"];
          for (let i = 0; i < c.n; i++) if (!(i === 2 && c.down)) s.side(work(i, "topic"));
        }
        yield ["back", "u", "shop", RTT / 2, r.bad ? "fail" : "res"];
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", "Buyers", 0, 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c), T = c.how === "topic", x = T ? 8.4 : 6.2;
    N.push(kPart("shop", "app", "Shop", 3, 0));
    E.push(["u", "shop"]);
    if (T) {
      N.push(kPart("topic", "kafka", "Topic", 6, 0));
      E.push(["shop", "topic"]);
    }
    for (let i = 0; i < c.n; i++) {
      const row = c.n > 3 && i > 1 ? 5 - i : i, y = (row - (c.n - 1) / 2) * 2.3 - (T ? 2.3 : 1.7), three = i === 2 && c.hands > 1, dead = i === 2 && c.down;
      N.push(kPart(WHO[i][0], "worker", tight ? WHO[i][1].split(" ")[0].slice(0, 5) : WHO[i][1] + (three ? " ×" + c.hands : ""), ...kAt(x, y), Object.assign({ small: 1 }, three ? { n: c.hands } : {}, dead ? { state: "dead", tag: "Down" } : M.L[i] >= 1 && T ? { state: "over", tag: tight ? "Behind" : "Falls behind" } : kLoad(M.L[i]), (tight || c.n > 2) && M.L[i] < 1 && !dead ? { tag: "" } : {}, i === 2 ? { low: 1 } : {})));
      E.push([T ? "topic" : "shop", WHO[i][0]]);
    }
    return { nodes: N, edges: E };
  };
  const RTT = 40, W = 8, KAFKA = 2, SAVE = 5, PARTS = 3, WEEK = 7 * 86400;
  const WHO = [["mail", "Mails", 20], ["stock", "Stock", 10], ["stat", "Statistics", 30], ["fraud", "Fraud", 12]], SLOWMS = 80;
  const base = { rps: 200, how: "call", n: 2, down: 0, slow: 0, hands: 1, fresh: 0 };
  const ms = (c, i) => i === 2 && c.slow ? SLOWMS : WHO[i][2], able = (c, i) => i === 2 ? Math.min(c.hands, PARTS) : 1;
  const loads = (c) => WHO.slice(0, c.n).map((_, i) => i === 2 && c.down ? 0 : c.rps * ms(c, i) / 1e3 / W / able(c, i));
  const solve = kKeep((c) => {
    const L = loads(c), busy = Math.max(...L), at = L.indexOf(busy), o = { L, busy, at, cap: c.rps / busy, lag: 0 };
    o.behind = c.down && c.how === "topic" ? c.rps : busy >= 1 ? c.rps - o.cap : 0;
    if (busy >= 1 && c.how === "call") return Object.assign(o, { stuck: true, out: o.cap, bad: 0 });
    return Object.assign(kStats(run(busy >= 1 ? Object.assign({}, c, { slow: 0, hands: 3 }) : c, 8e3, 7, false).filter((r) => !r.bg), c.rps), o);
  });
  const like = (c, o) => solve(Object.assign({}, c, o)), ago = (s) => s >= 172800 ? Math.round(s / 86400) + " days" : s >= 5400 ? (s / 3600).toFixed(1) + " hours" : s >= 90 ? Math.round(s / 60) + " min" : Math.round(s) + " s";
  const PANELS = {
    call: (c, M) => ["One order waits for", kBars([["Saving it", SAVE], ...WHO.slice(0, c.n).map((w, i) => [w[1], c.how === "call" ? ms(c, i) + 1 : 0]), ...c.how === "topic" ? [["Topic", KAFKA]] : []].map(([t, v]) => [t, v, v ? kMs(v) : "nothing", ""])) + kRow("Together", kMs(SAVE + (c.how === "topic" ? KAFKA : WHO.slice(0, c.n).reduce((s, w, i) => s + ms(c, i) + 1, 0))), c.how === "topic" ? "good" : "") + kRow("The shop has to know", c.how === "topic" ? "only the topic" : "all " + c.n, c.how === "topic" ? "good" : "")],
    down: (c, M) => ["Statistics is down", kRow("Orders that fail", kPct(M.bad), M.bad ? "bad" : "good") + kRow("Mails and stock", c.how === "call" ? "done, but no order" : "go on", c.how === "call" ? "bad" : "good") + kRow("Its events", c.how === "call" ? "are lost" : "wait in the topic", c.how === "call" ? "bad" : "good") + (c.how === "topic" ? kRow("They pile up", kN(c.rps) + "/s") + kRow("It may be away", "up to a week") : "")],
    place: (c, M) => ["Each reader has its own place", WHO.slice(0, c.n).map((w, i) => kRow(w[1], M.L[i] >= 1 || i === 2 && c.down ? `${kN(i === 2 && c.down ? c.rps : c.rps - c.rps / M.L[i])}/s behind` : "up to date", M.L[i] >= 1 || i === 2 && c.down ? "bad" : "good")).join("") + kRow("Reading an event", "does not remove it") + kRow("Behind after 1 hour", M.behind ? ago(3600 * M.behind / c.rps) : "0 s", M.behind ? "bad" : "good")],
    hands: (c, M) => ["Statistics, with helpers", kBars([1, 2, 3, 6].map((h) => {
      const X = like(c, { hands: h, down: 0 });
      return [`${h} cop${h > 1 ? "ies" : "y"}`, X.L[2], kPct(X.L[2]), X.L[2] >= 1 ? "bad" : "good", h === c.hands];
    })) + kRow("Parts of the topic", PARTS) + kRow("One part is read by", "one copy") + kRow("Copies with nothing to do", Math.max(0, c.hands - PARTS), c.hands > PARTS ? "bad" : "good")],
    fresh: (c, M) => {
      const cap = W * 1e3 / WHO[3][2];
      return ["A new reader, from the start", kRow("Events in the topic", kN(c.rps * WEEK)) + kRow("It can read", kN(cap) + "/s") + kRow("New ones come", kN(c.rps) + "/s") + kRow("Caught up after", ago(c.rps * WEEK / (cap - c.rps)), "") + kRow("Changes in the shop", "none", "good")];
    },
    sum: (c, M) => ["The whole design", kRow("The shop knows", "one topic", "good") + kRow("Readers", c.n) + kRow("Order answered in", kMs(M.p50), "good") + kRow("Same customer", "same part, in order") + kRow("Mail goes out", "a moment later")]
  };
  SD_LIVE.pubsub = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    legend: [["cdc", "the order is told once"], ["up", "a reader works"], ["fail", "failed"]],
    slow: 14,
    cards: (c, M) => [{ k: "p50", t: "Half ordered in", v: M.stuck ? NaN : M.p50, fmt: (v) => isFinite(v) ? kMs(v) : M.stuck ? "no limit" : "–", tone: M.stuck ? "bad" : "" }, kFailCard(M.bad), { k: "busy", t: "Busiest reader", v: M.busy, fmt: kPct, tone: M.busy >= 1 ? "bad" : M.busy >= 0.7 ? "warm" : "good" }, { k: "lag", t: "One falls behind", v: M.stuck ? 0 : M.behind, fmt: (v) => v ? kN(v) + "/s" : "no", tone: M.behind ? "warm" : "good" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Orders", (v) => kN(v) + "/s"], ["how", "The shop", (v) => v === "call" ? "calls each reader" : "writes to a topic"], ["n", "Readers"], ["down", "Statistics", (v) => v ? "is down" : "works"], ["slow", "Statistics needs", (v) => v ? SLOWMS + " ms" : "30 ms"], ["hands", "Copies of Statistics"]], [["Half ordered in", (M) => M.stuck ? Infinity : M.p50, (v) => isFinite(v) ? kMs(v) : "no limit", true], ["Busiest reader", (M) => M.busy, kPct, true], kFail, kP99]),
    operate: {
      start: { n: 3 },
      rps: [20, 1500],
      rate: "Orders",
      panels: [["call", "One order"], ["place", "Places"], ["hands", "Helpers"]],
      segs: [{ k: "how", t: "The shop", o: [["call", "Calls each"], ["topic", "Writes to a topic"]] }, { k: "n", t: "Readers", o: [[2, "2"], [3, "3"], [4, "4"]] }, { k: "down", t: "Statistics", when: (S) => S.n > 2, o: [[0, "Works"], [1, "Is down"]] }, { k: "slow", t: "Statistics needs", when: (S) => S.n > 2, o: [[0, "30 ms"], [1, "80 ms"]] }, { k: "hands", t: "Copies of Statistics", when: (S) => S.n > 2 && S.how === "topic", o: [[1, "1"], [2, "2"], [3, "3"], [6, "6"]] }],
      fix(c) {
        if (c.how === "call") c.hands = 1;
        if (c.n < 3) {
          c.down = 0;
          c.slow = 0;
          c.hands = 1;
        }
        return c;
      },
      why(c, M) {
        if (c.how === "call") return M.bad > 0.01 ? "The shop calls Statistics before it answers. Statistics is down, so **no order goes through**, though nobody needs statistics to buy something." : M.stuck ? `Every order waits for ${WHO[M.at][1]}, which can do ${kN(M.cap)} a second. It would be **${kPct(M.busy)}** busy, and holds up the whole shop.` : `Each order waits for all ${c.n} readers, one after the other: **${kMs(M.p50)}** for half of them.`;
        if (c.down) return `Orders go through as if nothing happened. The events for Statistics wait in the topic, ${kN(c.rps)} more each second, and it reads them when it is back.`;
        if (M.behind) return `${WHO[M.at][1]} can read ${kN(M.cap)} a second and falls **${kN(M.behind)}** behind every second. The buyers and the other readers notice nothing.${M.at === 2 && c.hands < 3 ? " More copies of it would help." : ""}`;
        return `The shop writes the order once and answers in ${kMs(M.p50)}. The busiest reader is at **${kPct(M.busy)}**.${c.hands > PARTS ? ` ${c.hands - PARTS} copies of Statistics do nothing: the topic has only ${PARTS} parts.` : ""}`;
      },
      goals: [
        { text: "Let Statistics **break**, and keep taking orders.", test: (c, M) => c.down === 1 && c.how === "topic" && M.bad < 1e-3, win: "The shop no longer knows who reads." },
        { text: "Make Statistics **slow**, and let it fall behind alone.", test: (c, M) => c.slow === 1 && c.how === "topic" && !c.down && M.behind > 0, win: "Everybody reads at their own pace." },
        { text: "Let it **catch up**, still slow.", test: (c, M) => c.slow === 1 && !c.down && c.how === "topic" && !M.behind, win: "Several copies share the parts of the topic." }
      ]
    }
  };
}
