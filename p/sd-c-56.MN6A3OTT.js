import "./c.ZXCOIMIP.js";
import {
  SD_LIVE,
  kAt,
  kBars,
  kDiff,
  kDots,
  kKeep,
  kMs,
  kN,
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

// src/js/gen/design.SD_CONCEPTS.heavy.56.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "saga": { "learn": { "idea": ["When each service owns its database, a business operation that spans services cannot be one ACID transaction, and two-phase commit across services is fragile. A **saga** accepts that: it is a series of local transactions, each committed in one service, with a **compensation** for each that undoes its effect if a later step fails.", "Compensations are new actions, not rollbacks: a refund, a release, a cancellation. Some steps have none (an email, a shipped parcel), so order the saga with steps that might fail first and irreversible ones last. Every step and compensation must be **idempotent** and retryable, because messages and crashes will repeat them.", 'Sagas give **atomicity eventually**, not isolation: other requests can see intermediate states, such as reserved stock that is about to be released. Design for it with pending states ("order pending"), semantic locks, or by re-checking at the end.'], "flow_title": "A saga", "flow": [{ "t": "Local steps", "d": "each committed in its own service" }, { "t": "Progress saved", "d": "after each step, so it can resume" }, { "t": "On failure", "d": "compensations in reverse order" }, { "t": "End state", "d": "all done, or all undone" }], "key": [{ "term": "Saga", "means": "A sequence of local transactions across services, with compensations that undo earlier steps if a later one fails." }, { "term": "Compensation", "means": "An action that semantically undoes a committed step: refund, release, cancel." }, { "term": "Orchestration", "means": "A central coordinator tells each service what to do next and tracks the saga's state." }, { "term": "Choreography", "means": "Services react to each other's events; there is no central coordinator." }, { "term": "Pivot step", "means": "The step after which the saga can no longer be undone and must complete; irreversible actions come after it." }, { "term": "Semantic lock", "means": 'A state like "pending" that tells other requests a record is in the middle of a saga.' }], "numbers": ["Each step is one local commit (a few ms) plus a message; a five-step saga usually completes in **tens to hundreds of ms**, longer when it calls outside services.", "An orchestrated step costs **2 messages** (command and reply); a choreographed step costs **1 event**.", "Compensations run **newest first**."], "how_intro": "The three chapters on the left. Press Watch it to replay one.", "how": [{ "title": "Local transactions in sequence", "text": ["Each step commits in one service. The orchestrator persists the saga's progress after each step so a crash can resume it.", "Steps carry idempotency keys so a resumed or retried step does not repeat its effect."], "sim": "live" }, { "title": "Compensations", "text": ["If a step fails, the saga runs the compensations of the completed steps, newest first.", "Put steps that can fail early and steps that cannot be undone last, so failures need only reversible compensations."], "sim": "live" }, { "title": "Orchestration or choreography", "text": ["Choreography: each service subscribes to the events it must react to, including failures. Loosely coupled, but the flow is spread across services.", "Orchestration: one component owns the flow, which is easier to see, test and change, at the cost of a central piece to run."], "sim": "live" }], "choose": [{ "q": "A booking flow has seven steps and changes often. How do you coordinate it?", "option": [{ "name": "Choreography: each service reacts to events", "grade": "Good", "text": "No central component, but seven steps of subscriptions spread over services are hard to follow and change.", "sim": "live" }, { "name": "An orchestrator (a workflow engine or a state machine)", "grade": "Strong", "text": "The whole flow, including compensations and timeouts, lives in one place you can read and test.", "sim": "live" }, { "name": "Two-phase commit across the services", "grade": "Weak", "text": "Locks across services and blocking on coordinator failure; many services' stores cannot take part." }] }, { "q": "The saga sends a confirmation email and later steps can still fail. What do you change?", "option": [{ "name": "Add a compensation that sends an apology", "grade": "Good", "text": 'Honest, but customers get "confirmed" then "cancelled".' }, { "name": "Move the email after the last step that can fail", "grade": "Strong", "text": "Irreversible actions go after the pivot, so they only happen once success is certain.", "sim": "live" }] }], "tradeoffs": [{ "choice": "Consistency across services", "pick": "sagas", "over": "distributed transactions", "why": "Services stay independent and available; you give up isolation and write compensations." }, { "choice": "Saga coordination", "pick": "orchestration for long flows", "over": "choreography", "why": "One place to read and change the flow; choreography suits short, stable flows." }], "related": ["payments", "ticket-booking", "inventory-hold"], "interview": { "when": ["When one user action spans several services, each with its own database.", "When the interviewer asks what happens if step three fails."], "say": [{ "weak": "If payment fails we roll everything back.", "strong": "It's an orchestrated saga: create order, reserve stock, charge, book courier, then email. If the courier fails we refund, release the stock and cancel the order, newest first; every step and compensation is idempotent, and the email waits until nothing can fail." }, { "weak": "Services publish events to each other.", "strong": "For this two-step flow choreography is fine: stock listens for OrderCreated and for PaymentFailed to release; for the seven-step booking flow we use a Temporal workflow so the flow and its compensations are in one place." }], "traps": ['Saying compensations "roll back" committed transactions.', "Putting irreversible steps early.", "Forgetting that other requests see intermediate states."] }, "check": [{ "q": "What is a compensation?", "options": ["A database rollback", "A new action that undoes a committed step's effect", "A retry"], "answer": 1, "why": "Committed transactions cannot be rolled back; a refund or release undoes their effect instead." }, { "q": "In what order do compensations run?", "options": ["Oldest first", "Newest first, in reverse of the steps", "All at once"], "answer": 1, "why": "Undo the most recent step first, like unwinding." }, { "q": "What property do sagas give up compared with an ACID transaction?", "options": ["Durability", "Isolation: intermediate states are visible to others", "Atomicity"], "answer": 1, "why": "They reach all-or-nothing eventually, but others can see the half-way states." }, { "q": "Why must saga steps be idempotent?", "options": ["For speed", "Crashes and message redelivery mean steps can run more than once", "Because they are in different languages"], "answer": 1, "why": "A resumed or retried step must not repeat its effect." }] }, "sim": [{ "id": "live", "title": "Sagas, live", "live": "saga", "intro": "A trip is a flight, a hotel, a car and a payment. Four companies, four systems, and none of them will wait for the others. So what do you do when the last one says no?", "outro": "Do the steps, undo them if one fails, and write everything down. Now clean up after a no yourself.", "step": [{ "from": "client", "to": "orch", "msg": "Step by step", "kind": "how it works", "t": "Four companies, one trip", "say": "The trip service books the flight, then the hotel, then the car, and takes the money at the end. Each company does its step at once and knows nothing of the others.", "idea": "No common database, so no common transaction.", "panel": "steps" }, { "from": "client", "to": "orch", "msg": "The card says no", "kind": "problem", "t": "And the rest stays booked", "say": "Eight cards in a hundred are refused. The flight, the hotel and the car were booked before. The traveller does not go, but three companies expect them.", "idea": "A no at the end comes too late.", "set": { "no": 1 }, "panel": "left" }, { "from": "client", "to": "orch", "msg": "Backwards", "kind": "solution", "t": "Undo what was done", "say": "Every step gets a partner that undoes it. After a no, the service goes back: return the car, cancel the hotel, cancel the flight. This way of working is called a **saga**.", "idea": "Not everything at once, but all of it or nothing in the end.", "set": { "undo": 1 }, "panel": "undo" }, { "from": "client", "to": "orch", "msg": "The undo fails", "kind": "problem", "t": "A no to the no", "say": "Cancelling is a call too, and one in ten fails. If the service forgets about it, a room stays booked for nobody.", "idea": "Undoing can go wrong as well.", "panel": "undo" }, { "from": "client", "to": "orch", "msg": "Try until it works", "kind": "solution", "t": "It must not give up", "say": "An undo is tried until it works. For that it must be harmless to do it twice: cancelling a cancelled room changes nothing.", "idea": "A step may fail. An undo may not.", "set": { "again": 1 }, "panel": "undo" }, { "from": "client", "to": "orch", "msg": "The service dies", "kind": "problem", "t": "It forgets where it was", "say": "One trip in 200, the service itself dies in the middle. What it had booked was only in its memory. Nobody goes on, and nobody undoes anything.", "idea": "Who cleans up after the cleaner?", "set": { "die": 1 }, "panel": "die" }, { "from": "client", "to": "orch", "msg": "Write it down", "kind": "solution", "t": "Read on after the restart", "say": "Before and after each step, the service writes a line into its database. When it is back, it reads the last line and goes on from there, forwards or backwards.", "idea": "The notes live longer than the service.", "set": { "save": 1 }, "panel": "die" }, { "from": "client", "to": "orch", "msg": "Payment first", "kind": "improvement", "t": "Ask the difficult one early", "say": "Most trips fail at the payment. So the service checks the card first. If it says no, there is nothing to undo.", "idea": "What often fails goes first.", "set": { "first": 1 }, "panel": "first" }, { "from": "client", "to": "orch", "msg": "Others can look in", "kind": "trade-off", "t": "A room that is taken for a moment", "say": "Between booking and undoing, the last room looks taken, and somebody else goes away. In a single database nobody would have seen that. A saga does not hide what is going on inside.", "idea": "In the end it is right. On the way, not always.", "panel": "seen" }, { "from": "client", "to": "orch", "msg": "The whole design", "kind": "complete design", "t": "What to remember", "say": "Give every step an undo, try undos until they work, write every step down, and put the step that often fails first. If you can keep everything in one database, do that instead.", "idea": "All of it, or none of it, just not at once.", "panel": "sum" }] }], "play": { "intro": "Each order runs through the orchestrator to every service in turn. Push the traffic and see which service fills first.", "rps": 500, "flow": [{ "name": "Order saga", "share": 1, "path": ["client", "orch", "ord", "bus", "stock"] }], "node": [{ "id": "orch", "n": 2 }, { "id": "stock", "cap": 2e3 }], "goal": [{ "text": "Push traffic until the **Stock service** goes past 100%.", "overload": "stock", "hold": 2, "win": "Each step is a separate service, scaled on its own." }, { "text": "Serve **5,000** orders a second with p95 under **150 ms** and under **1%** errors.", "rps": 5e3, "p95": 150, "err": 1 }, { "text": "At **2,000** a second, **kill a server** and keep errors under **1%**.", "rps": 2e3, "killed": true, "err": 1, "win": "Spare capacity means one dead server does not hurt anyone." }] } } });

// src/js/14-saga.js
{
  let run = function(c, n, seed, keep = true) {
    let S = {};
    return kPlay({
      n,
      rate: c.rps,
      seed,
      keep,
      look: 16,
      setup(s) {
        Object.keys(STEP).forEach((k) => {
          S[k] = s.st(k, W);
        });
      },
      *make(r, s) {
        const has = [];
        r.undone = 0;
        let told = 0;
        yield ["go", "u", "trip", RTT / 2];
        const O = order(c), at = c.die && s.R() < DIES ? 1 + Math.floor(s.R() * 3) : -1;
        for (let i = 0; i < O.length; i++) {
          const k = O[i], ok = !(c.no && NO[k] && s.R() < NO[k]);
          if (i === at) {
            r.died = 1;
            if (!c.save) {
              r.left = has.length;
              r.bad = 1;
              yield ["back", "u", "trip", RTT / 2, "fail"];
              return;
            }
            yield BACK;
          }
          yield ["go", "trip", k, 4, "up"];
          yield ["in", S[k], s.exp(STEP[k][1]) * 0.5 + STEP[k][1] * 0.5, "trip", "up"];
          yield ["back", "trip", k, 4, ok ? "res" : "fail"];
          if (ok) {
            has.push(k);
            continue;
          }
          r.no = 1;
          r.when = i;
          if (!c.undo) {
            r.left = has.length;
            break;
          }
          const t = s.t;
          for (const u of has.slice().reverse()) {
            for (let q = 0; q < 20; q++) {
              yield ["go", "trip", u, 4, "cdc"];
              yield ["in", S[u], UNDO, "trip", "cdc"];
              r.undone++;
              const bad = s.R() < UNFAIL;
              yield ["back", "trip", u, 4, bad ? "fail" : "cdc"];
              if (!bad) break;
              if (!c.again) {
                r.left = (r.left || 0) + 1;
                break;
              }
            }
          }
          r.undoing = s.t - t;
          break;
        }
        yield ["back", "u", "trip", RTT / 2, r.no ? "fail" : "res"];
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", "Travellers", 0, 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    const P = { flight: [5.6, -4.4], hotel: [8, -2.4], car: [8, 1], pay: [5.4, 2.6] };
    N.push(kPart("trip", "app", tight ? "Trips" : "Trip service", ...kAt(3.6, -0.9), c.die ? { state: c.save ? "ok" : "warm", tag: tight ? "" : c.save ? "Writes it down" : "Dies now and then" } : {}));
    E.push(["u", "trip"]);
    Object.entries(P).forEach(([k, [x, y]]) => {
      const i = order(c).indexOf(k) + 1;
      N.push(kPart(k, "ext", `${i}. ${STEP[k][0]}`, ...kAt(x, y), Object.assign({ small: 1, low: y > 0 ? 1 : 0 }, k === "pay" && c.no ? { state: "warm", tag: tight ? "" : "8 in 100 refused" } : {})));
      E.push(["trip", k]);
    });
    return { nodes: N, edges: E };
  };
  const RTT = 40, W = 40, STEP = { flight: ["Flight", 60], hotel: ["Hotel", 80], car: ["Car", 40], pay: ["Payment", 120] }, NO = { pay: 0.08, car: 0.02 }, UNDO = 40, UNFAIL = 0.1, DIES = 1 / 200, BACK = 2e3;
  const base = { rps: 40, no: 0, undo: 0, again: 0, first: 0, die: 0, save: 0 };
  const order = (c) => c.first ? ["pay", "flight", "hotel", "car"] : ["flight", "hotel", "car", "pay"];
  const solve = kKeep((c) => {
    const q = run(c, 12e3, 7, false).filter((r) => !r.bg), n = q.length, f = (g) => q.filter(g).length / n, no = q.filter((r) => r.no && r.undoing);
    return Object.assign(kStats(q.filter((r) => !r.no && !r.died || r.died), c.rps), { left: f((r) => r.left), no: f((r) => r.no), undone: q.reduce((s, r) => s + r.undone, 0) / n, undoing: no.length ? no.reduce((s, r) => s + r.undoing, 0) / no.length : 0, ok: f((r) => !r.no && !r.bad) });
  });
  const like = (c, o) => solve(Object.assign({}, c, o)), pc = (v) => v > 0 && v < 0.1 ? (v * 100).toFixed(v < 1e-3 ? 2 : 1) + "%" : kPct(v);
  const PANELS = {
    steps: (c, M) => ["One trip, four companies", order(c).map((k, i) => kRow(`${i + 1}. ${STEP[k][0]}`, c.no && NO[k] ? `${Math.round(NO[k] * 100)} in 100 say no` : kMs(STEP[k][1]), c.no && NO[k] ? "bad" : "")).join("") + kRow("Trip booked after", kMs(M.p50))],
    left: (c, M) => ["Paid or not, what is left?", kRow("Payment refused", "8 in 100") + kRow("Flight, hotel, car", c.undo ? "given back" : "still booked", c.undo ? "good" : "bad") + kRow("Trips with leftovers", pc(M.left), M.left ? "bad" : "good") + kRow("In a day", kN(M.left * c.rps * 86400), M.left ? "bad" : "good")],
    undo: (c, M) => ["Backwards", kRow("Payment", "says no", "bad") + kRow("Car", "given back") + kRow("Hotel", "given back") + kRow("Flight", "given back") + kRow("One undo in ten fails", c.again ? "try until it works" : "and is forgotten", c.again ? "good" : "bad") + kRow("Trips with leftovers", pc(M.left), M.left ? "bad" : "good")],
    first: (c) => ["What goes first?", kBars([["Payment last", 0], ["Payment first", 1]].map(([t, first]) => {
      const X = like(c, { first });
      return [t, X.undone, Math.round(X.undone * 100) + " undos", first ? "good" : "", c.first === first];
    })) + kRow("For", "100 trips") + kRow("Who says no most?", "the payment") + kRow("Then nothing", "has to be undone", "good")],
    die: (c, M) => ["It dies in the middle", kRow("Step 1, done", c.save ? "written down" : "only in its head", c.save ? "good" : "bad") + kRow("Step 2, done", c.save ? "written down" : "only in its head", c.save ? "good" : "bad") + kRow("It dies", "one trip in 200") + kRow("Then", c.save ? `goes on after ${kMs(BACK)}` : "nobody knows", c.save ? "good" : "bad") + kRow("Trips with leftovers", pc(M.left), M.left ? "bad" : "good")],
    seen: (c, M) => ["Others can look in", kRow("Your hotel room", "is taken") + kRow("Your payment", "says no") + kRow("Room is free again after", kMs(like(c, { first: 0 }).undoing)) + kRow("Somebody saw", "“no rooms left”", "bad") + kRow("In one database", "nobody would see it")],
    sum: (c, M) => ["The whole design", kRow("Each step", "has an undo") + kRow("Who often says no", "goes first") + kRow("An undo fails", "try until it works") + kRow("The service dies", "read on in the notes") + kRow("Leftovers", pc(M.left), "good")]
  };
  SD_LIVE.saga = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    legend: [["up", "does a step"], ["cdc", "undoes it"], ["fail", "no"]],
    slow: 4,
    cards: (c, M) => [{ k: "left", t: "Trips with leftovers", v: M.left, fmt: pc, tone: M.left ? "bad" : "good" }, { k: "no", t: "Trips refused", v: M.no, fmt: pc, tone: "" }, { k: "undone", t: "Undos for 100 trips", v: M.undone * 100, fmt: (v) => String(Math.round(v)), tone: M.undone > 0.1 ? "warm" : "" }, { k: "p50", t: "Half booked in", v: M.p50, fmt: kMs, tone: "" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Trips", (v) => kN(v) + "/s"], ["no", "Payments and cars", (v) => v ? "are refused now and then" : "always work"], ["undo", "After a no", (v) => v ? "the rest is given back" : "the rest stays booked"], [(c) => c.undo ? c.again : null, "An undo that fails", (v) => v ? "is tried again" : "is forgotten"], ["first", "The payment", (v) => v ? "goes first" : "goes last"], ["die", "The trip service", (v) => v ? "dies now and then" : "never dies"], ["save", "Its steps", (v) => v ? "are written down" : "are in its memory"]], [["Trips with leftovers", (M) => M.left, pc, true], ["Undos for 100 trips", (M) => M.undone * 100, (v) => String(Math.round(v)), true]]),
    operate: {
      start: { no: 1, die: 1 },
      rps: [5, 100],
      rate: "Trips",
      panels: [["steps", "The steps"], ["left", "Leftovers"], ["first", "The order"]],
      segs: [{ k: "undo", t: "After a no", o: [[0, "Leave the rest"], [1, "Give it back"]] }, { k: "again", t: "An undo that fails", when: (S) => S.undo, o: [[0, "Forget it"], [1, "Try again"]] }, { k: "first", t: "The payment goes", o: [[0, "Last"], [1, "First"]] }, { k: "save", t: "The service", o: [[0, "Remembers its steps"], [1, "Writes them down"]] }],
      why(c, M) {
        if (!c.undo) return `When the payment says no, flight, hotel and car stay booked. **${pc(M.left)}** of the trips leave something behind.`;
        if (M.left > 0) return !c.again && !c.save ? `Two holes are left: one undo in ten fails, and the service dies in the middle of one trip in 200. **${pc(M.left)}** still leave something.` : !c.again ? `One undo in ten fails and is forgotten. **${pc(M.left)}** of trips leave something behind.` : `The service dies in the middle and forgets what it had booked. **${pc(M.left)}** of trips leave something behind.`;
        return `Every trip ends in one of two ways: all of it, or none of it. ${c.first ? `With the payment first there are only **${Math.round(M.undone * 100)}** undos for 100 trips.` : `It takes **${Math.round(M.undone * 100)}** undos for 100 trips.`}`;
      },
      goals: [
        { text: "Bring leftovers **under 2%**.", test: (c, M) => M.left < 0.02, win: "Every step needs a way back." },
        { text: "Leave **nothing** behind, though the service dies.", test: (c, M) => c.die === 1 && M.left === 0, win: "Write it down, and try until it works." },
        { text: "And need **fewer than 10** undos for 100 trips.", test: (c, M) => M.left === 0 && M.undone < 0.1, win: "Ask the one who often says no first." }
      ]
    }
  };
}
