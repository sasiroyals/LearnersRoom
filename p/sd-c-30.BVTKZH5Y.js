import "./c.357AGG2H.js";
import {
  SD_LIVE,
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

// src/js/gen/design.SD_CONCEPTS.heavy.30.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "idempotency": { "learn": { "idea": ["In distributed systems, requests and replies get lost, servers restart mid-request, and queues deliver messages more than once. The cure is to **retry**. But after a timeout the client does not know whether the server acted, so a retry can do the work **twice**.", "An operation is **idempotent** if doing it many times has the same effect as doing it once. Reads, `PUT` (replace) and `DELETE` are idempotent by nature; `POST` (create) and `add 10` are not. Make operations idempotent where you can: set values instead of adding, and enforce **unique constraints** on natural keys.", "For actions that are inherently not idempotent (charge a card, send an email, create an order), use an **idempotency key**: the client makes one unique key per intended action and sends it with every try. The server claims the key atomically, does the work, stores the result under the key, and returns that stored result for any repeat."], "flow_title": "Handling a request with a key", "flow": [{ "t": "Look up the key", "d": "seen and done? return the saved result" }, { "t": "Claim it", "d": "insert as `in progress`, unique" }, { "t": "Do the work", "d": "pass the key downstream too" }, { "t": "Save the result", "d": "under the key, with a TTL" }], "key": [{ "term": "Idempotent", "means": "Safe to do more than once: the end state is the same as doing it once." }, { "term": "Idempotency key", "means": "A client-made unique ID for one intended action, sent with every retry." }, { "term": "Timeout", "means": "Giving up waiting. It says nothing about whether the server acted." }, { "term": "At-least-once", "means": "A delivery promise where duplicates are possible, so handlers must be idempotent." }, { "term": "Exponential backoff with jitter", "means": "Waiting longer and slightly random times between retries, so clients do not retry in sync." }, { "term": "Deduplication", "means": "Spotting and dropping repeats, often by a unique key." }], "numbers": ["Idempotency keys are usually kept for about **24 hours**; retries happen within seconds to minutes.", "A typical retry policy: **3 to 5** tries, backoff **100 ms, 200 ms, 400 ms…** with random jitter.", "Checking a key costs about **1 ms**, far less than a double charge."], "how_intro": "The three chapters, plus how to retry politely.", "how": [{ "title": "Timeouts are ambiguous", "text": ["A lost reply looks exactly like a failed request. Blind retries of non-idempotent actions double them."], "sim": "live" }, { "title": "Idempotency keys", "text": ["One key per intended action, made by the client. The server claims it atomically, stores the result, and replays it for repeats. Pass the key to downstream services that support it."], "sim": "live" }, { "title": "Idempotent by design", "text": ["Prefer set over add, PUT over POST where it fits, and unique constraints on natural keys (one points award per order). Then duplicates are harmless."], "sim": "live" }, { "title": "Retry politely", "text": ["Retry only errors that may be temporary (timeouts, 503, 429). Use exponential backoff with jitter and a cap on attempts, or a retry storm can keep a struggling service down."] }], "choose": [{ "q": "A worker reads `send welcome email` jobs from a queue with at-least-once delivery. Some users get two emails. Fix?", "option": [{ "name": "Switch to a queue that promises exactly-once", "grade": "Weak", "text": "Exactly-once end to end is very hard; duplicates still sneak in on crashes between sending and acking." }, { "name": "Record `welcome sent for user 77` with a unique constraint before sending, and skip if it exists", "grade": "Strong", "text": "The handler is now idempotent, so duplicate deliveries do nothing.", "sim": "live" }, { "name": "Stop retrying failed jobs", "grade": "Weak", "text": "Then some users never get the email." }] }, { "q": "Where should the idempotency key for `pay for order 881` come from?", "option": [{ "name": "A new random key on each retry", "grade": "Weak", "text": "Each retry looks like a new payment; the key protects nothing." }, { "name": "Made once by the client for that order, reused on every retry", "grade": "Strong", "text": "Every try of the same intended action carries the same key.", "sim": "live" }] }], "tradeoffs": [{ "choice": "Making payments safe to retry", "pick": "idempotency keys", "over": "never retrying", "why": "Retries hide flaky networks from users; keys stop retries from doubling the effect." }, { "choice": "Designing operations", "pick": "naturally idempotent writes", "over": "increments", "why": "Duplicates become harmless without extra storage." }], "related": ["payments", "notifications", "job-scheduler", "ticket-booking"], "interview": { "intro": "Whenever the design has retries, queues or payments, say how duplicates are made harmless.", "when": ["Payments, orders, bookings, anything that moves money or stock.", "Queue consumers and webhooks (both deliver at least once).", "Mobile clients on unreliable networks."], "say": [{ "weak": "We'll retry failed requests.", "strong": "Clients retry with exponential backoff and jitter, up to 3 times, only on timeouts and 5xx; every payment carries an Idempotency-Key created per checkout, stored with the result for 24 hours, and passed on to Stripe." }, { "weak": "Our queue guarantees no duplicates.", "strong": "Delivery is at least once, so the consumer inserts (order_id, event_type) into a processed table with a unique index before acting; duplicates hit the constraint and are skipped." }], "traps": ["Treating a timeout as a failure.", "Generating a new key on every retry.", "Retrying immediately and forever, causing a retry storm."] }, "check": [{ "q": "Which is idempotent?", "options": ["POST /orders (create an order)", "PUT /profile with the full new profile", "Add 10 points"], "answer": 1, "why": "Replacing with the same value gives the same result." }, { "q": "A request times out. What do you know?", "options": ["It failed", "It succeeded", "Nothing for sure"], "answer": 2, "why": "The reply may have been lost after the work was done." }, { "q": "What does the server do when it sees an idempotency key it already completed?", "options": ["Does the work again", "Returns the saved result", "Returns an error"], "answer": 1, "why": "Same key, same answer." }, { "q": "Why add jitter to retry backoff?", "options": ["To make retries faster", "So many clients do not retry at the same instant", "To save memory"], "answer": 1, "why": "Synchronised retries hit a recovering service all at once." }] }, "sim": [{ "id": "live", "title": "Idempotency, live", "live": "idempotency", "intro": "You press “pay”, and nothing happens. Did it work? Do you press again? Every payment system has to answer this question, and it does so with one small number.", "outro": "The number went from the phone to the shop and all the way to the bank. Now lose some answers yourself, and let nobody pay twice.", "step": [{ "from": "client", "to": "api", "msg": "Pay once", "kind": "how it works", "t": "The phone, the shop, the bank", "say": "The phone asks the shop, the shop asks the bank, and the answer comes back the same way. Everybody knows what happened.", "idea": "A question, and an answer.", "panel": "pay" }, { "from": "client", "to": "api", "msg": "The answer is lost", "kind": "problem", "t": "Did I pay?", "say": "Three answers in a hundred get lost on the way back, in a tunnel perhaps. The bank has taken the money. The phone shows nothing, and the buyer does not know.", "idea": "No answer does not mean no payment.", "set": { "lossy": 1 }, "panel": "pay" }, { "from": "client", "to": "api", "msg": "Try again", "kind": "impact", "t": "Now they pay twice", "say": "The phone waits three seconds and tries again, so in the end everybody gets an answer. But for the shop the second try is a new payment. The card is charged twice.", "idea": "Trying again repeats everything, the money too.", "set": { "tries": 4 }, "panel": "twice" }, { "from": "client", "to": "api", "msg": "A number", "kind": "solution", "t": "I know this one", "say": "The phone makes up one number for each payment and sends the same one with every try. The shop writes down what it has done. If the number comes again, it gives the same answer and does nothing. This is an **idempotency key**.", "idea": "Doing it twice is the same as doing it once.", "set": { "key": 1 }, "panel": "key" }, { "from": "client", "to": "api", "msg": "Too quick", "kind": "problem", "t": "Two tries at the same moment", "say": "Somebody makes the phone impatient: it tries again after 0.2 seconds. The first try is often still at the bank then. The number is not written down yet, so the second one goes to the bank as well.", "idea": "Not yet written down looks like never seen.", "set": { "wait": 200 }, "panel": "race" }, { "from": "client", "to": "api", "msg": "Write it first", "kind": "solution", "t": "This one is being worked on", "say": "Now the shop writes the number down before it asks the bank. The second try finds it, sees that somebody is working on it, and waits for that answer.", "idea": "First claim it, then do it.", "set": { "claim": 1 }, "panel": "race" }, { "from": "client", "to": "api", "msg": "The shop dies", "kind": "problem", "t": "The bank knows more than the shop", "say": "Now and then the shop dies right after the bank took the money. It could not write that down. When the phone tries again, the shop asks the bank once more.", "idea": "There is always one last gap.", "set": { "wait": 3e3, "die": 1 }, "panel": "bank" }, { "from": "client", "to": "api", "msg": "Pass it on", "kind": "solution", "t": "The bank gets the number, too", "say": "The shop sends the same number to the bank. The bank has already seen it, so it takes nothing and says “done”. Payment companies offer exactly this.", "idea": "The number must reach the one who does the work.", "set": { "pass": 1 }, "panel": "bank" }, { "from": "client", "to": "api", "msg": "What is harmless?", "kind": "insight", "t": "Not everything needs a number", "say": "Setting a price to 40 dollars twice changes nothing. Adding 40 dollars twice does. Things of the first kind are harmless by nature. The second kind needs a number.", "idea": "Say what it should be, not what to add.", "panel": "kinds" }, { "from": "client", "to": "api", "msg": "The whole design", "kind": "complete design", "t": "What to remember", "say": "One number for each payment, made by the phone. The shop writes it down first, and the bank gets it too. Then everybody may try as often as they like.", "idea": "Try again without fear.", "panel": "sum" }] }], "play": { "intro": "Payments go to the provider; retries carrying a key we have already seen are answered from the idempotency store without charging again.", "rps": 1e3, "flow": [{ "name": "New payments", "share": 0.7, "path": ["client", "api", "psp"] }, { "name": "Retries (answered from the store)", "share": 0.3, "path": ["client", "api", "keys"] }], "node": [{ "id": "api", "n": 2, "cap": 2e3 }, { "id": "keys", "cap": 4e3 }, { "id": "psp", "ms": 80 }], "goal": [{ "text": "Push traffic until the **Payments API** goes past 100%.", "overload": "api", "hold": 2, "win": "Retries still cost work, but only a cheap lookup, never a second charge." }, { "text": "Serve **15,000** requests a second with p95 under **250 ms** and under **1%** errors.", "rps": 15e3, "p95": 250, "err": 1 }, { "text": "At **5,000** a second, **kill a server** and keep errors under **1%**.", "rps": 5e3, "killed": true, "err": 1, "win": "Spare capacity means one dead server does not hurt anyone." }] } } });

// src/js/14-idempotency.js
{
  let run = function(c, n, seed, keep = true) {
    let W, B;
    const book = /* @__PURE__ */ new Map(), bank = /* @__PURE__ */ new Map();
    return kPlay({
      n,
      rate: c.rps,
      seed,
      keep,
      look: 10,
      setup(s) {
        W = s.st("shop", 200);
        B = s.st("bank", 200);
      },
      *make(r, s) {
        const k = r.i;
        r.paid = 0;
        r.tries = 0;
        let done = 0;
        const one = function* (no) {
          yield ["go", "u", "shop", WAY, no ? "cdc" : "req"];
          if (c.key) {
            yield SAVE;
            for (; ; ) {
              const b = book.get(k);
              if (b === "done") {
                r.known = 1;
                yield* answer();
                return;
              }
              if (b === "open") {
                yield 50;
                continue;
              }
              break;
            }
            if (c.claim) book.set(k, "open");
          }
          const dies = c.die && !no && s.R() < DIES;
          yield ["go", "shop", "bank", HOP, "up"];
          yield ["in", B, s.exp(BANK * 0.6) + BANK * 0.4, "shop", "up"];
          if (c.pass && bank.has(k)) r.second = 1;
          else {
            r.paid++;
            bank.set(k, 1);
          }
          yield ["back", "shop", "bank", HOP, "res"];
          if (dies) {
            r.died = 1;
            if (c.key && c.claim) s.at(s.t + 500, () => {
              if (book.get(k) === "open") book.delete(k);
            });
            return;
          }
          if (c.key) {
            yield SAVE;
            book.set(k, "done");
          }
          yield* answer();
        };
        const answer = function* () {
          const gone = c.lossy && s.R() < LOST;
          yield ["back", "u", "shop", WAY, gone ? "fail" : "res"];
          if (!gone) done = 1;
        };
        for (let no = 0; no < c.tries && !done; no++) {
          r.tries++;
          s.side(() => one(no));
          const end = s.t + c.wait;
          while (!done && s.t < end) yield 10;
        }
        if (!done) r.bad = 1;
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", "Phones", 0, 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    N.push(kPart("shop", "app", "Shop", 3.6, 0, c.die ? { state: "warm", tag: tight ? "" : "Dies now and then" } : {}), kPart("bank", "ext", "Bank", 7.4, 0, c.pass ? { tag: tight ? "" : "Knows the numbers" } : {}));
    E.push(["u", "shop"], ["shop", "bank"]);
    if (c.key) {
      N.push(kPart("book", "sql", tight ? "Numbers" : "Numbers seen", 2.7, 3.7, { small: 1, low: 1, tag: tight ? "" : c.claim ? "Written before" : "Written after" }));
      E.push(["shop", "book"]);
    }
    return { nodes: N, edges: E };
  };
  const WAY = 30, HOP = 4, BANK = 150, SAVE = 4, LOST = 0.03, DIES = 1 / 300;
  const base = { rps: 40, lossy: 0, tries: 1, wait: 3e3, key: 0, claim: 0, die: 0, pass: 0 };
  const solve = kKeep((c) => {
    const q = run(c, 16e3, 7, false).filter((r) => !r.bg), n = q.length, f = (g) => q.filter(g).length / n;
    return Object.assign(kStats(q, c.rps), { twice: f((r) => r.paid > 1), unknown: f((r) => r.bad), asks: q.reduce((s, r) => s + r.tries, 0) / n, known: f((r) => r.known), second: f((r) => r.second) });
  });
  const like = (c, o) => solve(Object.assign({}, c, o)), pc = (v) => v > 0 && v < 0.1 ? (v * 100).toFixed(v < 1e-3 ? 2 : 1) + "%" : kPct(v), day = (c, v) => kN(v * c.rps * 86400);
  const PANELS = {
    pay: (c, M) => ["One payment", kRow("Phone", "$40, please") + kRow("Shop asks the bank", kMs(BANK)) + kRow("Answer lost", c.lossy ? "3 in 100" : "never", c.lossy ? "bad" : "good") + kRow("Phone does not know", pc(M.unknown), M.unknown > 1e-3 ? "bad" : "good") + kRow("Paid twice", pc(M.twice), M.twice ? "bad" : "good")],
    twice: (c, M) => ["Tried again, paid again?", kRow("Phone tries", `up to ${c.tries} times`) + kRow("Does not know", pc(M.unknown), M.unknown > 1e-3 ? "bad" : "good") + kRow("Paid twice", pc(M.twice), M.twice ? "bad" : "good") + kRow("In a day", day(c, M.twice), M.twice ? "bad" : "good") + kRow("Shop recognises it", c.key ? pc(M.known) : "cannot", c.key ? "good" : "bad")],
    key: (c, M) => ["The same number again", kRow("Payment", "p-5512, $40") + kRow("Seen before?", "yes, it worked") + kRow("The shop says", "the same again", "good") + kRow("Asks the bank", "no") + kRow("Paid twice", pc(M.twice), M.twice ? "bad" : "good")],
    race: (c, M) => ["Two at the same moment", kRow("First one", "at the bank") + kRow("Second one sees", c.claim ? "p-5512 is open" : "p-5512 not there", c.claim ? "good" : "bad") + kRow("So it", c.claim ? "waits" : "asks the bank, too", c.claim ? "good" : "bad") + kRow("Tries again after", kMs(c.wait)) + kRow("Paid twice", pc(M.twice), M.twice ? "bad" : "good")],
    bank: (c, M) => ["The shop dies", kRow("Bank", "has the money") + kRow("Shop", "dead, nothing written", "bad") + kRow("Phone", "tries again") + kRow("Bank sees", c.pass ? "p-5512 again" : "a new payment", c.pass ? "good" : "bad") + kRow("Paid twice", pc(M.twice), M.twice ? "bad" : "good") + kRow("In a day", day(c, M.twice), M.twice ? "bad" : "good")],
    kinds: () => ["Harmless to do twice?", kRow("Look at an order", "yes", "good") + kRow("Set the price to $40", "yes", "good") + kRow("Delete order 512", "yes", "good") + kRow("Add $40", "no", "bad") + kRow("Send a mail", "no", "bad")],
    sum: (c, M) => ["The whole design", kRow("Phone", "one number each time") + kRow("Shop", "writes it down first") + kRow("Bank", "gets it, too") + kRow("Paid twice", pc(M.twice), "good") + kRow("Does not know", pc(M.unknown), "good")]
  };
  SD_LIVE.idempotency = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    legend: [["cdc", "tries again"], ["up", "takes the money"], ["fail", "answer is lost"]],
    slow: 5,
    cards: (c, M) => [{ k: "twice", t: "Paid twice", v: M.twice, fmt: pc, tone: M.twice ? "bad" : "good" }, { k: "unknown", t: "Does not know", v: M.unknown, fmt: pc, tone: M.unknown > 1e-3 ? "bad" : "good" }, { k: "p50", t: "Half paid in", v: M.p50, fmt: kMs, tone: "" }, { k: "asks", t: "Tries for 100", v: M.asks * 100, fmt: (v) => String(Math.round(v)), tone: M.asks > 1.2 ? "warm" : "" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Payments", (v) => kN(v) + "/s"], ["lossy", "Answers", (v) => v ? "get lost, 3 in 100" : "always arrive"], ["tries", "The phone tries", (v) => v > 1 ? `up to ${v} times` : "once"], [(c) => c.tries > 1 ? c.wait : null, "It tries again after", kMs], ["key", "A payment", (v) => v ? "has a number" : "has no number"], [(c) => c.key ? c.claim : null, "The number is written down", (v) => v ? "before the bank" : "after the bank"], ["die", "The shop", (v) => v ? "dies now and then" : "never dies"], ["pass", "The bank", (v) => v ? "gets the number, too" : "knows no number"]], [["Paid twice", (M) => M.twice, pc, true], ["Does not know", (M) => M.unknown, pc, true]]),
    operate: {
      start: { lossy: 1, die: 1 },
      rps: [5, 100],
      rate: "Payments",
      panels: [["twice", "Paid twice"], ["race", "Same moment"], ["bank", "The shop dies"], ["kinds", "What is harmless"]],
      segs: [{ k: "tries", t: "The phone tries", o: [[1, "Once"], [4, "Up to 4 times"]] }, { k: "wait", t: "It tries again after", when: (S) => S.tries > 1, o: [[200, "0.2 s"], [3e3, "3 s"]] }, { k: "key", t: "A payment", o: [[0, "Has no number"], [1, "Has a number"]] }, { k: "claim", t: "The number is written", when: (S) => S.key, o: [[0, "After the bank"], [1, "Before the bank"]] }, { k: "pass", t: "The bank", when: (S) => S.key, o: [[0, "Knows no number"], [1, "Gets it, too"]] }],
      fix(c) {
        if (!c.key) {
          c.claim = 0;
          c.pass = 0;
        }
        return c;
      },
      why(c, M) {
        if (c.tries === 1) return `The money is taken, but the answer is lost. **${pc(M.unknown)}** of people do not know if they have paid. Many will press the button again.`;
        if (!c.key) return `The phone tries again, and for the shop that is a new payment. **${day(c, M.twice)}** people a day pay twice.`;
        if (M.twice > 0.01) return `The phone tries again after ${kMs(c.wait)}, while the first try is still at the bank. The number is not written down yet, so the shop asks the bank a second time. **${pc(M.twice)}** pay twice.`;
        if (M.twice > 0) return `The shop dies right after the bank took the money, before it can write that down. The next try looks new. **${pc(M.twice)}** pay twice.`;
        return `Tries are repeated, ${Math.round(M.asks * 100)} for 100 payments. Every payment is taken **once**.`;
      },
      goals: [
        { text: "Let everybody **know** if they have paid.", test: (c, M) => c.lossy === 1 && M.unknown < 1e-3, win: "Try until there is an answer. But what does that cost?" },
        { text: "Bring double payments **under 1%**.", test: (c, M) => c.lossy === 1 && M.unknown < 1e-3 && M.twice < 0.01, win: "The shop recognises the second try." },
        { text: "Let **nobody** pay twice, even when the shop dies.", test: (c, M) => c.die === 1 && M.unknown < 1e-3 && M.twice === 0, win: "The number goes all the way to the one who takes the money." }
      ]
    }
  };
}
