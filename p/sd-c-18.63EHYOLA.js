import "./c.ZXCOIMIP.js";
import {
  SD_LIVE,
  kBars,
  kDiff,
  kDots,
  kKeep,
  kLoad,
  kMs,
  kN,
  kPart,
  kPct,
  kPlay,
  kRow,
  kStats
} from "./c.P3HHSLS5.js";
import {
  SD_CONCEPTS
} from "./c.FO75J3R7.js";
import "./c.PNW5TQZU.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.heavy.18.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "delivery-guarantees": { "learn": { "idea": ["A consumer does two things for each message: applies its effect and acknowledges it. A crash can fall between them. Acknowledge first and a crash **loses** the message (at most once). Acknowledge after and a crash **repeats** it (at least once). No broker setting removes this choice; it is a property of doing two things over a network.", `Most systems choose at least once and make the effect **idempotent**: store the message's ID in the same transaction as its effect and skip IDs already seen, or make the effect naturally repeatable ("set status to paid" rather than "add 40 points"). That combination is **effectively once**, which is what "exactly once" means in practice. Kafka's exactly-once feature gives the same within Kafka (read, process and write back atomically), not for side effects outside it.`, "Ordering is separate. A log keeps order **within a partition** only. Events that must stay in order, such as everything about one order, need the same **partition key**. Retries, parallel consumers and multiple producers can still reorder things, so consumers that care keep a **version** and ignore anything older than what they have."], "flow_title": "Three guarantees", "flow": [{ "t": "At most once", "d": "ack first: never repeated, sometimes lost" }, { "t": "At least once", "d": "ack after: never lost, sometimes repeated" }, { "t": "Effectively once", "d": "at least once + idempotent consumer" }], "key": [{ "term": "At most once", "means": "Each message is processed zero or one times. Simple; loses messages on crashes." }, { "term": "At least once", "means": "Each message is processed one or more times. Nothing is lost; duplicates must be handled." }, { "term": "Effectively once", "means": "At-least-once delivery with deduplication, so each effect happens once." }, { "term": "Idempotent consumer", "means": "A consumer for which processing the same message twice has the same result as once." }, { "term": "Partition key", "means": "The value (order ID, user ID) that decides a message's partition; same key, same partition, same order." }, { "term": "Version check", "means": "Applying an update only if it is newer than the stored version, so late, older events are ignored." }], "numbers": ["Kafka keeps order within a partition only; a topic often has **tens to hundreds** of partitions.", "A consumer group can have at most **one active consumer per partition**.", "Deduplication tables only need to remember IDs for as long as redelivery can happen: often **hours to days**."], "how_intro": "The three chapters on the left. Press Watch it to replay one.", "how": [{ "title": "At least once, made safe", "text": ["Process, then acknowledge. A crash in between causes a redelivery.", "Store the event ID with the effect in one transaction and skip IDs already done, so the repeat changes nothing."], "sim": "live" }, { "title": "At most once", "text": ["Acknowledge, then process. A crash loses the event for good.", "Acceptable for data where a small loss does not matter: some metrics, logs, presence pings."], "sim": "live" }, { "title": "Ordering", "text": ["Only events in the same partition keep their order. Key by the entity whose events must stay in order.", "Add a version check anyway: retries and replays can still deliver an older event late."], "sim": "live" }], "choose": [{ "q": 'A consumer adds loyalty points for each "order paid" event. How do you stop double points?', "option": [{ "name": "Acknowledge before processing", "grade": "Weak", "text": "No doubles, but crashes silently lose points customers earned.", "sim": "live" }, { "name": "Use Kafka's exactly-once setting", "grade": "Weak", "text": "It covers reading and writing Kafka, not your database write of the points." }, { "name": "Record the event ID with the points in one transaction and skip seen IDs", "grade": "Strong", "text": "Redeliveries change nothing: effectively once.", "sim": "live" }] }, { "q": "Order status updates sometimes go backwards (paid → created). What do you fix?", "option": [{ "name": "Use a single consumer for everything", "grade": "Weak", "text": "Throughput collapses, and retries can still reorder." }, { "name": "Partition by order ID and apply only newer versions", "grade": "Strong", "text": "Per-order order is kept, and anything late is ignored.", "sim": "live" }] }], "tradeoffs": [{ "choice": "Delivery", "pick": "at least once with idempotent consumers", "over": "at most once", "why": "Losing business events is worse than handling duplicates." }, { "choice": "Ordering", "pick": "per-key order via partitioning", "over": "global order", "why": "Global order means one partition and one consumer; per-key order scales." }], "related": ["payments", "ad-clicks", "audit-log"], "interview": { "when": ["Whenever your design has a queue or a log.", 'When asked "what if the consumer crashes?" or "can events arrive twice or out of order?".'], "say": [{ "weak": "Kafka gives us exactly once.", "strong": "Delivery is at least once; consumers write the event ID and the effect in one transaction and skip duplicates. Events are keyed by order ID for per-order ordering, and updates carry a version so a late event can't overwrite a newer state." }, { "weak": "Messages are processed in order.", "strong": "Only within a partition. We key by order ID, so one order's events are ordered, and accept that different orders interleave." }], "traps": ["Promising exactly-once side effects from a broker setting.", "Assuming a whole topic is ordered.", "Deduplicating in a separate step from the effect, so a crash between them still duplicates."] }, "check": [{ "q": "A consumer acknowledges after processing and crashes before acknowledging. What happens?", "options": ["The message is lost", "The message is delivered again", "Nothing"], "answer": 1, "why": "Unacknowledged messages are redelivered: at least once." }, { "q": "How do you get effectively-once processing?", "options": ["Acknowledge first", "At-least-once delivery plus an idempotent consumer", "Use more partitions"], "answer": 1, "why": "Repeats still arrive, but change nothing." }, { "q": "What does Kafka guarantee about order?", "options": ["Order across the whole topic", "Order within a partition", "No order at all"], "answer": 1, "why": "Use a partition key for what must stay ordered." }, { "q": "Why store the processed event ID in the same transaction as the effect?", "options": ["For speed", "So a crash cannot leave the effect done but the ID unrecorded, or the reverse", "Because Kafka needs it"], "answer": 1, "why": "Two separate writes could disagree after a crash, bringing duplicates back." }] }, "sim": [{ "id": "live", "title": "Delivery guarantees, live", "live": "delivery-guarantees", "intro": "A shop gives points for every order. It puts a message in a queue, and a worker adds ten points. What can go wrong? On this board workers die at a random moment, and every single message is followed to its end.", "outro": "You lost messages, got them twice, waited too little, and then counted each one exactly once. Now let the workers die yourself.", "step": [{ "from": "prod", "to": "log", "msg": "Take, say done, work", "kind": "how it works", "t": "Everything goes well", "say": "A worker takes a message, says “done” to the queue, and adds the points. The queue forgets the message at “done”. As long as nobody dies, this is perfect.", "idea": "“Done” means the queue may forget it.", "panel": "one" }, { "from": "prod", "to": "log", "msg": "A worker dies", "kind": "problem", "t": "Said done, and never did it", "say": "Now three in a hundred workers die in the middle of their work. Those who had already said “done” take the message with them. Nobody will ever add these points.", "idea": "“Done” before the work can lose it. **At most once.**", "set": { "crash": 1 }, "panel": "count" }, { "from": "prod", "to": "log", "msg": "Work first", "kind": "solution", "t": "Say done when it is done", "say": "The worker now adds the points first and says “done” afterwards. If it dies, the queue hears nothing, waits a second, and gives the message to somebody else. Nothing is lost.", "idea": "“Done” after the work loses nothing. **At least once.**", "set": { "ack": "after" }, "panel": "one" }, { "from": "prod", "to": "log", "msg": "Twice", "kind": "impact", "t": "It was done, but nobody said so", "say": "Some die after adding the points and before “done”. The queue cannot know that. It gives the message out again, and Ada gets twenty points instead of ten.", "idea": "No answer does not mean nothing happened.", "panel": "count" }, { "from": "prod", "to": "log", "msg": "Too impatient", "kind": "problem", "t": "It is still working", "say": "Somebody finds a second too long and sets it to 60 ms. But one job in five takes longer than that. While the first worker is still busy, a second one gets the same message.", "idea": "Wait longer than the slowest normal work.", "set": { "vis": 60 }, "panel": "vis" }, { "from": "prod", "to": "log", "msg": "Patience", "kind": "improvement", "t": "Back to one second", "say": "With a second, only the messages of dead workers come again. A message may be late by a second, and that is fine for points. Doubles are rare now, but not gone.", "idea": "Rare is not never.", "set": { "vis": 1e3 }, "panel": "vis" }, { "from": "prod", "to": "log", "msg": "A number", "kind": "solution", "t": "Seen this before?", "say": "Each message carries its own number. The worker looks whether the number is already saved. If so, it does nothing and says “done”. The message comes twice, and counts once.", "idea": "Make doing it twice the same as doing it once.", "set": { "ids": 1 }, "panel": "ids" }, { "from": "prod", "to": "log", "msg": "Together", "kind": "trade-off", "t": "In one step, or not at all", "say": "Saved one after the other, there is a gap again: points are added, the worker dies, and the number is missing. So both are saved in one **transaction**. That only works if both live in the same database.", "idea": "The work and its number belong together.", "set": { "tx": 0 }, "panel": "ids" }, { "from": "prod", "to": "log", "msg": "Nobody can do it", "kind": "problem", "t": "It comes back forever", "say": "One message in a hundred has no name in it. Every worker fails, and the queue gives it out again and again. The workers are busy with work that will never succeed.", "idea": "Trying again does not help against a broken message.", "set": { "tx": 1, "bad": 1 }, "panel": "poison" }, { "from": "prod", "to": "log", "msg": "Put aside", "kind": "solution", "t": "After five tries", "say": "After five tries the message goes to a **second queue**. The workers have time for the others again, and a person looks at the broken ones in the morning.", "idea": "Give up on one, so the others go on.", "set": { "aside": 1 }, "panel": "poison" }, { "from": "prod", "to": "log", "msg": "The whole design", "kind": "complete design", "t": "Counted exactly once", "say": "No queue can promise that a message arrives exactly once. But it can promise at least once, and your worker can make sure it **counts** once. Together that is what people mean by “exactly once”.", "idea": "At least once, plus a number.", "panel": "sum" }] }], "play": { "intro": "Events flow from the producer through the log to two consumers that write to the database. Push the traffic and see what fills.", "rps": 2e3, "flow": [{ "name": "Events, partitions 0-5", "share": 0.5, "path": ["prod", "log", "c1", "db"] }, { "name": "Events, partitions 6-11", "share": 0.5, "path": ["prod", "log", "c2", "db"] }], "node": [{ "id": "c1", "cap": 2e3 }, { "id": "c2", "cap": 2e3 }], "goal": [{ "text": "Push traffic until **Consumer 1** goes past 100%.", "overload": "c1", "hold": 2, "win": "Consumers scale by adding members to the group, up to one per partition." }, { "text": "Serve **12,000** events a second with p95 under **100 ms** and under **1%** errors.", "rps": 12e3, "p95": 100, "err": 1 }] } } });

// src/js/14-delivery-guarantees.js
{
  let run = function(c, n, seed, keep = true) {
    let S, B;
    const out = kPlay({
      n,
      rate: c.rps,
      seed,
      keep,
      look: 4,
      setup(s) {
        S = s.st("w", W);
        B = s.st("aside", 1e6);
      },
      *make(r, s) {
        r.did = 0;
        r.known = 0;
        r.done = 0;
        const poison = c.bad && s.R() < BADONE;
        r.poison = poison ? 1 : 0;
        yield ["go", "u", "q", 5];
        const go = function* (k) {
          if (k > (poison ? 12 : 30)) return;
          r.tries = k + 1;
          if (poison && c.aside && k >= TRIES) {
            r.aside = 1;
            yield ["go", "w", "aside", 3, "fail"];
            return;
          }
          yield ["go", "q", "w", 3, k ? "cdc" : "up"];
          yield ["take", S, "q"];
          if (c.ack === "before") r.done = 1;
          const again = c.ack === "after" ? s.t + c.vis : Infinity;
          let told = 0;
          if (c.ack === "after") s.at(again, () => {
            if (!told) s.side(() => go(k + 1));
          });
          const skip = c.ids && r.known, ms = skip ? 2 : s.exp(WORK), dies = c.crash && s.R() < CRASH, when = s.R();
          if (poison) {
            yield ms;
            s.free(S);
            r.t3x = s.t;
            yield ["back", "q", "w", 3, "fail"];
            return;
          }
          if (dies && when < 0.5) {
            yield ms * when * 2;
            s.free(S);
            return;
          }
          yield ms;
          if (!(c.ids && r.known)) {
            r.did++;
            if (c.ids && (c.tx || !dies)) r.known = 1;
          }
          if (!r.first) r.first = s.t;
          s.free(S);
          if (dies) return;
          if (c.ack === "after") {
            yield ["back", "q", "w", 3];
            told = 1;
            r.done = 1;
          }
        };
        s.side(() => go(0));
        while (!r.done && !r.aside && !r.poison) yield 25;
      }
    });
    return out;
  }, scene = function(c, tight) {
    const N = [kPart("u", "app", "Shop", 0, 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c);
    N.push(kPart("q", "queue", "Queue", 3, 0), kPart("w", "worker", tight ? "Workers" : "Workers", 6.2, 0, Object.assign({ n: 4 }, kLoad(M.busy))), kPart("db", "sql", "Points", 9, 0.3, { tag: c.ids && !tight ? "Knows the numbers" : "" }));
    E.push(["u", "q"], ["q", "w"], ["w", "db", "dash"]);
    if (c.aside) {
      N.push(kPart("aside", "queue", tight ? "Aside" : "Put aside", 5.6, 3.8, { small: 1, low: 1, tag: tight ? "" : "For a person" }));
      E.push(["w", "aside"]);
    }
    return { nodes: N, edges: E };
  };
  const W = 16, WORK = 40, CRASH = 0.03, TRIES = 5, BADONE = 0.01;
  const base = { rps: 120, ack: "before", crash: 0, vis: 1e3, ids: 0, tx: 1, bad: 0, aside: 0 };
  const solve = kKeep((c) => {
    const q = run(c, 6e3, 7, false).filter((r) => !r.bg), n = q.length, lost = q.filter((r) => !r.poison && !r.did).length / n, twice = q.filter((r) => r.did > 1).length / n, tries = q.reduce((s, r) => s + (r.tries || 0), 0) / n;
    const T = q.filter((r) => r.first).map((r) => r.first - r.t0).sort((a, b) => a - b), busy = c.rps * WORK * tries / 1e3 / W;
    return Object.assign(kStats(q, c.rps), { lost, twice, tries, busy, bad: 0, p50: T[T.length >> 1], p99: T[Math.floor(T.length * 0.99)], wrong: lost + twice });
  });
  const fine = (v) => v > 0 && v < 0.1 ? (v * 100).toFixed(1) + "%" : kPct(v), like = (c, o) => solve(Object.assign({}, c, o)), day = (c, v) => kN(v * c.rps * 86400);
  const PANELS = {
    one: (c) => ["One message", kRow("It says", "+10 points for Ada") + kRow("1.", "take it from the queue") + kRow("2.", c.ack === "before" ? "say “done”" : "add the points") + kRow("3.", c.ack === "before" ? "add the points" : "say “done”") + kRow("The queue forgets it", "at “done”")],
    count: (c, M) => ["Out of all messages", kBars([["Lost", M.lost], ["Done twice", M.twice]].map(([t, v]) => [t, v, fine(v), v > 1e-3 ? "bad" : "good"])) + kRow("In a day, lost", day(c, M.lost), M.lost ? "bad" : "good") + kRow("In a day, twice", day(c, M.twice), M.twice > 5e-4 ? "bad" : "good") + kRow("A worker dies", c.crash ? "in 3 of 100" : "never")],
    vis: (c) => ["No “done”? Give it out again after", kBars([60, 200, 1e3].map((v) => {
      const X = like(c, { vis: v });
      return [kMs(v), X.twice, kPct(X.twice) + " twice", X.twice > 0.03 ? "bad" : "good", v === c.vis];
    })) + kRow("The work takes", kMs(WORK)) + kRow("A tenth take over", kMs(WORK * Math.log(10)))],
    ids: (c, M) => ["Seen this number before?", kRow("Message", "m-7731, +10 points") + kRow("The points table", "keeps m-7731") + kRow("It comes again", "skip, say “done”", "good") + kRow("Done twice", kPct(M.twice), M.twice > 5e-4 ? "bad" : "good") + kRow("Points and number", c.tx ? "saved together" : "saved one by one", c.tx ? "good" : "bad")],
    poison: (c, M) => ["A message nobody can do", kRow("It says", "+10 points for “”") + kRow("Tried", c.aside ? TRIES + " times" : "again and again", c.aside ? "good" : "bad") + kRow("Then", c.aside ? "put aside" : "tried again", c.aside ? "good" : "bad") + kRow("Going round after 1 hour", c.aside ? "none" : kN(c.rps * BADONE * 3600), c.aside ? "good" : "bad") + kRow("Workers busy by then", kPct(c.aside ? M.busy : c.rps * WORK / 1e3 / W * (1 + BADONE * 3600 * 1e3 / c.vis)), c.aside ? "good" : "bad")],
    sum: (c, M) => ["The whole design", kRow("“Done” comes", "after the work", "good") + kRow("Lost", kPct(M.lost), "good") + kRow("Delivered twice", "sometimes") + kRow("Counted twice", kPct(M.twice), "good") + kRow("Cannot be done", "put aside")]
  };
  SD_LIVE["delivery-guarantees"] = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    legend: [["up", "given to a worker"], ["cdc", "given out again"], ["fail", "cannot be done"]],
    slow: 10,
    cards: (c, M) => [{ k: "lost", t: "Lost", v: M.lost, fmt: fine, tone: M.lost > 5e-4 ? "bad" : "good" }, { k: "twice", t: "Done twice", v: M.twice, fmt: fine, tone: M.twice > 5e-4 ? "bad" : "good" }, { k: "p99", t: "Slowest 1% after", v: M.p99, fmt: kMs, tone: "" }, { k: "busy", t: "Workers busy", v: M.busy, fmt: kPct, tone: M.busy >= 0.9 ? "bad" : M.busy >= 0.7 ? "warm" : "good" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Messages", (v) => kN(v) + "/s"], ["ack", "“Done” is said", (v) => v === "before" ? "before the work" : "after the work"], ["crash", "Workers", (v) => v ? "die now and then" : "never die"], [(c) => c.ack === "after" ? c.vis : null, "Given out again after", kMs], ["ids", "Numbers seen before", (v) => v ? "are skipped" : "nobody looks"], [(c) => c.ids ? c.tx : null, "Points and number", (v) => v ? "saved together" : "one by one"], ["bad", "Messages nobody can do", (v) => v ? "1 in 100" : "none"], ["aside", "After five tries", (v) => v ? "put aside" : "tried again"]], [["Lost", (M) => M.lost, fine, true], ["Done twice", (M) => M.twice, fine, true], ["Workers busy", (M) => M.busy, kPct, true]]),
    operate: {
      start: { crash: 1 },
      rps: [20, 300],
      rate: "Messages",
      panels: [["count", "Lost, twice"], ["vis", "How long to wait"], ["poison", "Cannot be done"]],
      segs: [{ k: "ack", t: "“Done” is said", o: [["before", "Before the work"], ["after", "After the work"]] }, { k: "vis", t: "Given out again after", when: (S) => S.ack === "after", o: [[60, "60 ms"], [200, "200 ms"], [1e3, "1 s"]] }, { k: "ids", t: "Numbers seen before", o: [[0, "Nobody looks"], [1, "Are skipped"]] }, { k: "tx", t: "Points and number", when: (S) => S.ids, o: [[0, "One by one"], [1, "Saved together"]] }, { k: "bad", t: "Messages nobody can do", o: [[0, "None"], [1, "1 in 100"]] }, { k: "aside", t: "After five tries", when: (S) => S.bad && S.ack === "after", o: [[0, "Try again"], [1, "Put aside"]] }],
      why(c, M) {
        if (M.lost > 5e-4) return `“Done” is said before the work. If the worker dies after that, the queue has already forgotten the message. **${fine(M.lost)}** of them are never done.`;
        if (M.twice > 0.03) return `The queue waits only ${kMs(c.vis)} for “done”. Slow work is still going on when it gives the message to somebody else, so **${fine(M.twice)}** are done twice.`;
        if (M.twice > 5e-4) return c.ids ? "The points are saved, then the worker dies before the number is. When the message comes again, nobody knows it. **Save both in one step.**" : `A worker that dies after the work cannot say “done” any more. The message comes again, and **${fine(M.twice)}** are done twice.`;
        if (c.bad && !c.aside && c.ack === "after") return `A message that cannot be done comes back every ${kMs(c.vis)}, for ever. After an hour **${kN(c.rps * BADONE * 3600)}** of them go round, and the workers do nothing else.`;
        return c.ids ? "Messages still arrive twice sometimes. But the number is known, so they are **counted once**." : "Nothing is lost and nothing is doubled, as long as nobody dies.";
      },
      goals: [
        { text: "Workers die. Lose **nothing**.", test: (c, M) => c.crash === 1 && M.lost < 2e-4, win: "First the work, then “done”." },
        { text: "Lose nothing, and count nothing **twice**.", test: (c, M) => c.crash === 1 && M.lost < 2e-4 && M.twice < 2e-4, win: "It may come twice. It counts once." },
        { text: "Handle messages that **nobody can do**, too.", test: (c, M) => c.bad === 1 && c.aside === 1 && M.lost < 2e-4 && M.twice < 2e-4, win: "A person looks at them, and the others go on." }
      ]
    }
  };
}
