import {
  SD_LIVE,
  kAt,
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
  kRand,
  kRow,
  kStats
} from "./c.ZRJI6443.js";
import "./c.FO75J3R7.js";
import "./c.BMUGCBLC.js";
import {
  SD_PROBLEMS
} from "./c.MDPNK7B2.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_PROBLEMS.heavy.12.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_PROBLEMS, { "inventory-hold": { "walk": { "req": { "intro": "Overselling happens when two checkouts both see 'one left'. The design hinges on one atomic step per product, holds that expire by themselves, and a permanent record that can always rebuild the fast counters.", "questions": [{ "q": "How much stock?", "a": "From a few hundred units for a limited drop to thousands for ordinary products." }, { "q": "How big is the crowd?", "a": "Up to 100,000 requests a second at the start of a drop; about 15% are checkouts." }, { "q": "How long does a hold last?", "a": "Ten minutes." }, { "q": "Can we ever oversell?", "a": "No. Underselling for a few seconds is acceptable; overselling is not." }, { "q": "Must the page count be exact?", "a": "No. A count a second or two old is fine on the product page." }], "functional": ["Show roughly how many are left.", "Hold one unit per checkout for ten minutes.", "Turn a hold into an order after payment.", "Return expired holds to stock automatically."], "nfr": [{ "need": "Correctness", "target": "Never sell more units than exist", "drives": "An atomic check-and-take per product; conditional state changes on holds." }, { "need": "Throughput", "target": "100,000 requests a second at drop start", "drives": "Counters in memory; the database only sees holds, not page views." }, { "need": "Recovery", "target": "Counters rebuildable at any time", "drives": "The database records every hold and order; counters are derived." }, { "need": "Fairness", "target": "First to press Buy gets the unit", "drives": "Commands for one product are handled one at a time, in arrival order." }], "out": ["Bots and queue-jumping (a separate waiting-room design).", "Stock across several warehouses."], "capacity": [{ "q": "How many atomic steps on one product?", "calc": "100,000 requests × (80% page reads + 15% checkouts) = 95,000 a second, all on one key.", "result": "Close to one node's limit. Pages must read a cached copy instead." }, { "q": "How many database writes?", "calc": "15,000 checkouts a second, but only 500 can succeed for a 500-unit drop; the rest are refused by the counter.", "result": "The database sees hundreds of writes, not tens of thousands." }, { "q": "How many active holds?", "calc": "At most the stock size: 500.", "result": "Tiny. The sweeper scans an index on expiry time." }], "numbers": ["95,000 operations a second on one product's counter is the hot spot.", "Only as many holds as units ever reach the database.", "A ten-minute hold means abandoned stock returns within ten minutes plus a few seconds."] }, "entities": [{ "name": "Hold", "why": "One unit set aside for one shopper.", "field": [{ "name": "hold_id", "type": "text", "note": "Also the payment idempotency key." }, { "name": "product_id", "type": "text", "note": "" }, { "name": "shopper_id", "type": "text", "note": "" }, { "name": "state", "type": "enum", "note": "held, ordered or expired. Only moves forward." }, { "name": "expires_at", "type": "timestamp", "note": "Indexed for the sweeper." }] }, { "name": "Product stock", "why": "The permanent count.", "field": [{ "name": "product_id", "type": "text", "note": "" }, { "name": "received", "type": "int", "note": "Units that arrived." }] }], "store": { "pick": "PostgreSQL for holds and orders; Redis for live counters", "why": "Holds need transactions and conditional updates, which a relational database does well. The counter needs tens of thousands of atomic steps a second on one key, which an in-memory store does best.", "code": "UPDATE holds SET state = 'ordered'\n WHERE hold_id = 'h_91' AND state = 'held';\n-- 1 row changed: sold. 0 rows: it expired first." }, "api": [{ "method": "POST", "path": "/v1/holds", "auth": "Signed-in shopper.", "body": '{ "product_id": "jacket-ltd" }', "returns": "201 Created", "response": '{ "hold_id": "h_91", "expires_at": "10:10:00" }', "errors": [{ "code": "409", "when": "Sold out." }, { "code": "429", "when": "You already hold one of these." }] }, { "method": "POST", "path": "/v1/holds/{id}/order", "auth": "The shopper who owns the hold.", "body": '{ "payment_method": "pm_…" }', "returns": "200 OK", "response": '{ "order_id": "o_5512" }', "errors": [{ "code": "410", "when": "The hold expired before payment." }] }], "hld": [{ "title": "One atomic step per checkout", "text": ["The **checkout service** takes a unit from the **stock counter** in a single atomic step, then records the hold."], "sim": "hold" }, { "title": "Holds expire by themselves", "text": ["The **hold sweeper** returns expired holds; a conditional update makes sure each one is returned at most once."], "sim": "expire" }, { "title": "The database can always rebuild the counters", "text": ["Counters are derived from **holds and orders**, so losing them costs a short pause, never an oversell."], "sim": "outage" }], "deep": [{ "q": "How do we stop two checkouts taking the last unit?", "option": [{ "grade": "Weak", "name": "Read the count, then write count − 1", "text": "Two readers both see 1 and both write 0: oversold." }, { "grade": "Good", "name": "Lock the database row", "text": "Correct, but a crowd of 15,000 checkouts a second queues on one row lock." }, { "grade": "Strong", "name": "Atomic check-and-take in memory, record holds in the database", "text": "The counter refuses everyone after the last unit in microseconds; only winners reach the database.", "sim": "race" }] }, { "q": "How do abandoned holds come back?", "option": [{ "grade": "Weak", "name": "Wait for the shopper to cancel", "text": "Most abandoned carts are never cancelled." }, { "grade": "Strong", "name": "Expiry time plus a sweeper with conditional updates", "text": "Holds return within seconds of expiring, and the state change makes sure a late payment and the sweeper cannot both win.", "sim": "expire" }] }, { "q": "How do product pages show stock without overloading the counter?", "option": [{ "grade": "Weak", "name": "Read the live counter on every page view", "text": "80,000 extra reads a second on one key." }, { "grade": "Strong", "name": "Read a copy refreshed every second", "text": "Pages show 'about 40 left'; only checkout touches the live counter." }] }], "tradeoffs": [{ "choice": "When to take stock", "pick": "When checkout starts", "over": "When payment succeeds", "why": "Shoppers are not charged for something that sells out while they type their card. The price: some stock sits in holds that later expire." }, { "choice": "Source of truth", "pick": "The database", "over": "The in-memory counter", "why": "Counters can be lost and rebuilt; holds and orders cannot be lost." }, { "choice": "When the counter is down", "pick": "Pause checkout briefly", "over": "Guess", "why": "A few seconds of 'try again' beats overselling." }], "say": { "lines": ["Check and take in one atomic step, or two shoppers both get the last one.", "Holds expire on their own; a conditional update decides each one exactly once.", "Counters are fast copies; the database can always rebuild them."], "traps": ["Read-then-write stock updates.", "Holds that never expire.", "Product pages hammering the live counter.", "Charging the card twice when a request is retried."], "follow": [{ "q": "What if one shopper's payment arrives a second after their hold expired?", "a": "The conditional update to 'ordered' fails because the state is already 'expired', so we refund the charge automatically and tell the shopper." }, { "q": "How would you handle many products at once?", "a": "One counter key per product, spread across counter nodes by hashing the product id; only a single hot product concentrates load." }], "strong": [{ "weak": "We use a lock to avoid overselling.", "strong": "An atomic check-and-decrement on an in-memory counter refuses everyone after the last unit in microseconds; holds go to the database with a ten-minute expiry." }, { "weak": "Expired carts are cleaned up.", "strong": "A sweeper flips expired holds with a conditional update and only returns the unit if its update changed the row, so a unit is never returned twice." }] } }, "sim": [{ "id": "live", "title": "Inventory hold, live", "live": "inventory-hold", "intro": 'A shop has five hundred lamps, very pretty ones, and at noon the sale begins. Thousands press "buy" in the same second. Five hundred must get one, nobody else may, and those who put one in their basket and walk away must not keep it.', "outro": "Look and take in one step, keep it for ten minutes, give it back, and let the curious read a copy. Now operate it.", "step": [{ "from": "shopper", "to": "pages", "msg": "One buyer", "kind": "how it works", "t": "Look, then take", "say": 'You press "buy". The shop looks **how many are left**, sees 500, and writes 499. The lamp is yours. With ten buyers a second this goes well all day.', "idea": "Two small steps, and nobody steps in between. Yet.", "panel": "one" }, { "from": "shopper", "to": "pages", "msg": "At noon", "kind": "problem", "t": "It sells lamps that do not exist", "say": "At noon **15,000 people** press in one second. Between looking and writing lie five thousandths of a second, enough for 75 others to look too. All of them see the last lamp, and all of them get it.", "idea": "What you saw a moment ago may no longer be true.", "set": { "rps": 15e3 }, "panel": "over" }, { "from": "shopper", "to": "pages", "msg": "One step", "kind": "solution", "t": "Look and take in one step", "say": 'The counter does both **in one step**: "take one, if there is one". Nobody can look in between, because there is no in between. Number 501 hears no, and exactly 500 are sold.', "idea": "Do not check and then act. Act only if it is still true.", "set": { "one": 1 }, "panel": "over" }, { "from": "shopper", "to": "pages", "msg": "At the till", "kind": "problem", "t": "Gone while you type your card number", "say": 'You have pressed "buy" and look for your card. That takes **three minutes**. If a lamp counts as sold only once it is paid, everybody is let through to the till. The first 500 cards are done after seconds, and tens of thousands hear a no with their card in hand.', "idea": "A promise that ends at the till is none.", "panel": "hold" }, { "from": "shopper", "to": "pages", "msg": "Kept for you", "kind": "solution", "t": "The lamp is yours for ten minutes", "say": "With your click, one lamp is **held for ten minutes**, in your name. The number of lamps left goes down at once. You can pay in peace, and nobody hears a no after a yes.", "idea": "First keep it, then talk about money.", "set": { "hold": 10 }, "panel": "hold" }, { "from": "shopper", "to": "pages", "msg": "Walked away", "kind": "problem", "t": "Two hundred lamps nobody will buy", "say": 'Four in ten hold a lamp and **never pay**. The page is closed, the lamp still kept. The shop says "sold out", with more than two hundred lamps on the shelf, and people who want them outside.', "idea": "Whoever can take must also give back.", "panel": "back" }, { "from": "shopper", "to": "pages", "msg": "Given back", "kind": "solution", "t": "What is not paid goes back", "say": "Each hold has **an end**. A small clock looks for those that are over and puts the lamp back. The next one in line gets it. After little more than an hour every lamp has found somebody who really wants it.", "idea": "Never lend without a date.", "set": { "back": 1 }, "panel": "back" }, { "from": "shopper", "to": "pages", "msg": "The curious", "kind": "solution", "t": "Everybody wants to see the number", "say": 'For each buyer, **four pages** show how many are left. That is 60,000 questions a second, four in five of all the counter hears, and most of it is curiosity. So pages read a copy that is a second old. Only "buy" goes to the counter.', "idea": "Looking may be a little wrong. Taking may not.", "set": { "copy": 1 }, "panel": "pages" }, { "from": "shopper", "to": "pages", "msg": "Too famous", "kind": "insight", "t": "Ten counters of fifty", "say": 'A famous singer sells five hundred lamps, and **120,000 people** a second press "buy". One counter cannot say no that fast. So there are ten of them with fifty lamps each. If yours is empty, the next one is asked.', "idea": "Even saying no takes time.", "set": { "rps": 12e4, "split": 1 }, "panel": "split" }, { "from": "shopper", "to": "pages", "msg": "It is gone", "kind": "solution", "t": "The counter forgets everything", "say": "The counter lived in memory, and its machine dies. But every hold and every order is **in the table** as well. Lamps, minus holds, minus orders, and the number is there again. Without that it would start with 500 and sell them all once more.", "idea": "Be quick in memory, and be sure on disk.", "set": { "die": 1, "book": 1 }, "panel": "die" }, { "from": "shopper", "to": "pages", "msg": "How long?", "kind": "trade-off", "t": "Five minutes, or thirty?", "say": "With **five minutes**, one in five who wanted to pay is too slow. With thirty, the lamps of those who left lie around for half an hour, again and again, until all are sold. Ten is where most shops end up.", "idea": "Patience with one is impatience with the others.", "set": { "die": 0 }, "panel": "long" }, { "from": "shopper", "to": "pages", "msg": "All together", "kind": "complete design", "t": "The complete design", "say": "One step to look and take, ten minutes to pay, a clock that gives back, a copy for the curious, and a table that remembers. Five hundred lamps, five hundred happy people.", "idea": "Promise only what you have, and take back what is not used.", "set": { "rps": 15e3 }, "panel": "sum" }] }, { "id": "hold", "title": "Hold and buy one unit", "intro": "Three limited-edition jackets are left. Mina presses 'Buy'. Follow how one jacket is set aside for her and then sold.", "outro": "The counter went from 3 to 2 at the moment Mina started checkout, so nobody else could take her jacket while she paid. The hold became an order once the payment cleared.", "data": { "stock": "jacket: 3 available", "holds": "(none)" }, "step": [{ "from": "shopper", "to": "checkout", "msg": "buy jacket", "talk": "I'd like the jacket, please.", "say": "Mina presses **Buy**." }, { "from": "checkout", "to": "stock", "msg": "take 1 if available", "talk": "Take one jacket if any are left.", "say": "The **checkout service** asks the **stock counters** to take one unit, but only if at least one is available. Check and take happen as **one atomic step**.", "code": "if redis.call('GET', KEYS[1]) >= 1 then return redis.call('DECR', KEYS[1]) else return -1 end", "data": { "stock": "jacket: 2 available" }, "ask": { "q": "Why must 'check' and 'take' be one step?", "options": ["If they were two steps, two shoppers could both see 1 left and both take it", "It is faster", "Redis requires it"], "answer": 0, "why": "Between a separate check and take, another checkout can sneak in. One atomic step closes that gap." } }, { "from": "stock", "to": "checkout", "msg": "ok (2 left)", "talk": "Done. Two left.", "say": "Mina has a unit." }, { "from": "checkout", "to": "holds", "msg": "INSERT hold h_91, expires 10:10", "talk": "Mina holds one jacket until 10:10.", "say": "The hold is written to **holds and orders** with an expiry ten minutes away.", "data": { "holds": "h_91 Mina: held until 10:10" } }, { "from": "checkout", "to": "shopper", "msg": "reserved for 10 min", "talk": "It's yours for ten minutes. Please pay.", "say": "Mina sees a timer." }, { "from": "shopper", "to": "checkout", "msg": "pay", "talk": "Here's my card.", "say": "She pays within the time." }, { "from": "checkout", "to": "pay", "msg": "charge (key h_91)", "talk": "Charge this card.", "say": "The charge carries the hold id as an idempotency key, so a retried request never charges twice.", "ms": 700, "took": "700 ms" }, { "from": "checkout", "to": "holds", "msg": "h_91 → order (if still held)", "talk": "Turn the hold into an order, if it is still held.", "say": "A conditional update: it only succeeds if the hold has not expired in the meantime.", "data": { "holds": "h_91 Mina: ORDERED" } }, { "from": "checkout", "to": "shopper", "msg": "order confirmed", "talk": "It's yours!", "say": "The jacket is sold." }] }, { "id": "race", "title": "Two shoppers, one jacket", "intro": "One jacket is left. Mina and Leo press 'Buy' in the same millisecond on two different checkout servers.", "outro": "Exactly one of them got the jacket. The atomic step meant the second request saw 0 and was told straight away, before entering any card details.", "data": { "stock": "jacket: 1 available" }, "step": [{ "from": "shopper", "to": "checkout", "msg": "buy (Mina) + buy (Leo)", "talk": "Buy! Buy!", "say": "Two requests at once, on two different servers." }, { "from": "checkout", "to": "stock", "msg": "take 1 (Mina's request)", "talk": "Take one if available.", "say": "The counters handle one command at a time for each product. Mina's arrives a hair first.", "data": { "stock": "jacket: 0 available" } }, { "from": "checkout", "to": "stock", "msg": "take 1 (Leo's request)", "talk": "Take one if available.", "say": "Leo's runs next and sees 0.", "ask": { "q": "What does Leo's request get back?", "options": ["'None left': the counter is 0, so nothing is taken", "A jacket too", "An error page"], "answer": 0, "why": "The check and decrement run as one step, after Mina's. There is nothing to take." } }, { "from": "stock", "to": "checkout", "msg": "-1 (sold out)", "talk": "None left.", "say": "Leo's request is refused without touching the database." }, { "from": "checkout", "to": "shopper", "msg": "Leo: sold out (join waitlist?)", "talk": "Sorry, the last one has just been reserved. Join the waitlist?", "say": "If Mina's hold expires, the jacket comes back and Leo may still get it." }] }, { "id": "expire", "title": "An abandoned checkout", "intro": "Ana starts checkout for the last jacket, then closes her laptop. Watch the jacket find its way back to the shelf.", "outro": "The jacket returned to stock exactly once. The conditional update made sure that a late payment and the sweeper could not both win.", "data": { "stock": "jacket: 0 available", "holds": "h_93 Ana: held until 10:20" }, "step": [{ "from": "sweeper", "to": "holds", "msg": "find holds expired before 10:20:05", "talk": "Any holds past their time?", "say": "Every few seconds the **hold sweeper** looks for expired holds." }, { "from": "holds", "to": "sweeper", "msg": "h_93 (Ana)", "talk": "Ana's hold ran out.", "say": "Ana never paid." }, { "from": "sweeper", "to": "holds", "msg": "h_93 held → expired (only if still held)", "talk": "Mark it expired, if nobody has turned it into an order.", "say": "A conditional update. If Ana's payment had just landed, the hold would already be 'ordered' and this would change nothing.", "data": { "holds": "h_93 Ana: EXPIRED" }, "ask": { "q": "Why does the sweeper only give the unit back if its update changed the row?", "options": ["So that a hold can never be returned twice, or returned after it was sold", "To save time", "It doesn't matter"], "answer": 0, "why": "The row's state is the single decision point: whoever changes it from 'held' decides the unit's fate." } }, { "from": "sweeper", "to": "stock", "msg": "give back 1", "talk": "One jacket back.", "say": "Only now does the counter go up.", "data": { "stock": "jacket: 1 available" } }, { "from": "shopper", "to": "checkout", "msg": "buy (Leo, from waitlist)", "talk": "Is it back? Buy!", "say": "Leo was waiting." }, { "from": "checkout", "to": "stock", "msg": "take 1 if available", "talk": "Take one.", "say": "It works.", "data": { "stock": "jacket: 0 available" } }] }, { "id": "outage", "title": "The stock counters fail", "intro": "The machine holding the stock counters dies during a sale. The counters were only in memory. Can we still avoid overselling?", "outro": "Checkout paused for a few seconds instead of guessing, and the counters were rebuilt from the permanent records. Pages showed slightly stale numbers; nobody was sold a jacket that did not exist.", "data": { "stock": "jacket: 40 available", "holds": "received 500, sold 410, held 50" }, "step": [{ "from": "stock", "to": "stock", "msg": "machine fails", "talk": "…", "say": "The **stock counters** are gone.", "down": ["stock"] }, { "from": "shopper", "to": "checkout", "msg": "buy jacket", "talk": "Buy!", "say": "Checkouts keep coming." }, { "from": "checkout", "to": "shopper", "msg": "please retry in a moment", "talk": "One moment, please try again.", "say": "Without a trustworthy counter, checkout refuses new holds for a few seconds rather than guess.", "ask": { "q": "Why not let checkout decrement the database directly while the counter is down?", "options": ["It could, but a flash crowd would overwhelm the database; a short pause is safer", "The database has no numbers", "It would oversell"], "answer": 0, "why": "Correctness never depended on the counter: the database knows the truth. The counter exists to absorb load." } }, { "from": "checkout", "to": "holds", "msg": "available = received − sold − held", "talk": "How many jackets are really free?", "say": "A standby counter node starts empty. It is rebuilt from the database: 500 − 410 − 50 = 40.", "data": { "holds": "received 500, sold 410, held 50 → 40 free" } }, { "from": "checkout", "to": "stock", "msg": "SET jacket 40", "talk": "40 available.", "say": "The rebuilt counter goes live.", "up": ["stock"], "data": { "stock": "jacket: 40 available" } }, { "from": "shopper", "to": "checkout", "msg": "buy jacket", "talk": "Buy!", "say": "Checkout carries on." }, { "from": "checkout", "to": "stock", "msg": "take 1 if available", "talk": "Take one.", "say": "Back to normal.", "data": { "stock": "jacket: 39 available" } }] }], "arch": { "solves": "**Product pages** show a copy of the count; the **checkout service** takes a unit from the **stock counters** in one atomic step, records a hold in **holds and orders**, charges through the **payment provider** and converts the hold, while the **hold sweeper** returns expired holds exactly once, so a crowd can never be sold more units than exist.", "takeaways": ["One atomic check-and-take is the heart of no overselling.", "Holds have expiry times; state changes are conditional and one-way.", "In-memory counters absorb the crowd; the database stays the truth.", "Pages read a slightly stale copy; only checkout needs the live value."], "risk": [{ "node": "stock", "kind": "bottleneck", "what": "A hot product's counter is one key on one node.", "then": "Keep page reads off it, and for huge stock split it into several sub-counters (buckets) that checkouts pick at random." }, { "node": "pages", "kind": "bottleneck", "what": "Most of the crowd is page views.", "then": "Scale out and cache the page; the count can be a second old." }, { "node": "stock", "kind": "failure", "what": "The counter node fails.", "then": "Pause checkouts, rebuild from received minus sold minus held, and resume on a standby." }, { "node": "pay", "kind": "failure", "what": "The payment provider is slow or down.", "then": "Holds expire as normal and stock returns; idempotency keys make retries safe once it recovers." }] }, "play": { "intro": "A limited drop goes live. Most shoppers only look at the product page; some start checkout; a few pay. Each product's counter lives on one counter node, so watch that part as the crowd grows.", "rps": 5e3, "flow": [{ "name": "Product page views", "share": 0.8, "path": ["shopper", "pages", "stock"] }, { "name": "Checkouts (place a hold)", "share": 0.15, "path": ["shopper", "checkout", "stock", "holds"] }, { "name": "Payments", "share": 0.04, "path": ["checkout", "pay"] }, { "name": "Expired holds swept", "share": 0.01, "path": ["sweeper", "holds", "stock"] }], "node": [{ "id": "pages", "n": 2, "cap": 4e3 }, { "id": "checkout", "n": 1 }, { "id": "stock", "max": 6 }, { "id": "pay", "ms": 400 }], "goal": [{ "text": "Serve a **100,000** request-a-second drop with p95 under **900 ms**.", "rps": 1e5, "p95": 900, "err": 1, "win": "Pages and checkout scale out; one counter node handles a product's 80,000 atomic steps a second." }, { "text": "Push the **stock counters** past 100%.", "overload": "stock", "hold": 2, "win": "A hot product's counter is one key on one node. Pages can read a copy that is a second old; only checkouts need the real counter." }, { "text": "At **50,000** a second, **kill a server** and keep errors under **1%**.", "rps": 5e4, "killed": true, "err": 1 }, { "text": "Serve **60,000** a second with under **1%** errors for under **$6,000** a month.", "rps": 6e4, "err": 1, "cost": 6e3, "win": "The database only sees the winners, so it stays small even when the crowd is huge." }] } } });

// src/js/14-inventory-hold.js
{
  let run = function(c, n, seed, keep = true) {
    const z = keep ? thin(c) : 1, M = load(c);
    let S, got = 0;
    return kPlay({
      n,
      rate: c.rps / z,
      seed,
      keep,
      look: 80,
      setup(s) {
        S = s.st("cnt", 8);
        if (!keep) return;
        let i = 0;
        const go = () => {
          if (!s.on()) return;
          const a = i++;
          s.side(function* () {
            yield ["go", "u", "app", 110, "ask"];
            const to = c.copy ? "copy" : "cnt";
            yield ["go", "app", to, 80, "ask"];
            yield ["back", "app", to, 80, "ask"];
            yield ["back", "u", "app", 110, "ask"];
            if (a < 0) yield 0;
          });
          s.at(s.t + (c.rps > 1e3 ? 55 : 260), go);
        };
        go();
        if (c.back) {
          const g = () => {
            if (!s.on()) return;
            s.side(function* () {
              yield ["go", "swp", "cnt", 160, "cdc"];
            });
            s.at(s.t + 900, g);
          };
          g();
        }
      },
      *make(r, s) {
        yield ["go", "u", "app", RTT / 2];
        yield 2;
        yield ["go", "app", "cnt", 0.5, "up"];
        yield ["in", S, s.exp(8 / NODE * 1e3) * (keep ? z : 1), "app", "up"];
        if (!c.one) {
          yield ["back", "app", "cnt", 0.5, "up"];
          yield GAP * 1e3;
          yield ["go", "app", "cnt", 0.5, "up"];
        }
        const yes = !keep || s.R() < Math.min(0.85, Math.max(0.08, 60 / c.rps * 3));
        yield ["back", "app", "cnt", 0.5, yes ? "res" : "fail"];
        if (yes && c.book && got++ < 1e9) {
          yield ["go", "app", "db", 0.5, "up"];
          yield 4;
        }
        yield ["back", "u", "app", RTT / 2, yes ? "res" : "fail"];
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", "Buyers", ...kAt(0, 0), { tag: "" })], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c);
    N.push(kPart("app", "app", "The shop", ...kAt(3.5, 0), { n: 4, tag: "" }), kPart("cnt", "cache", c.split ? "Ten counters" : tight ? "Lamps" : "Lamps left", ...kAt(7.4, 0), c.die ? { n: c.split ? 4 : 1, tag: c.book ? "Counted anew" : "Gone", state: c.book ? "warm" : "over" } : Object.assign({ n: c.split ? 4 : 1 }, kLoad(M.use))));
    E.push(["u", "app"], ["app", "cnt"]);
    if (c.copy) {
      N.push(kPart("copy", "cdn", tight ? "Copy" : "Copy for pages", ...kAt(3.8, -2.5), { small: 1, tag: "" }));
      E.push(["app", "copy"]);
    }
    if (c.book) {
      N.push(kPart("db", "sql", "Holds, orders", ...kAt(3.9, 2.7), { low: 1, tag: "" }));
      E.push(["app", "db"]);
    }
    if (c.back) {
      N.push(kPart("swp", "cron", tight ? "Clock" : "Gives back", ...kAt(7.6, 2.6), { low: 1, small: 1, tag: "" }));
      E.push(["swp", "cnt"]);
    }
    return { nodes: N, edges: E };
  };
  const STOCK = 500, GAP = 5e-3, NODE = 1e5, RTT = 40, PAGES = 4, TYPES = 180;
  const base = { rps: 10, one: 0, hold: 0, back: 0, copy: 0, split: 0, die: 0, book: 0 };
  const crowd = kKeep(({ rps, one }) => {
    const R = kRand(3), took = [];
    let t = 0, k = 0, yes = 0;
    for (let i = 0; i < 2e5 && t < 120; i++) {
      t += -Math.log(1 - R()) / rps;
      if (one) {
        if (yes < STOCK) yes++;
        else break;
        continue;
      }
      while (k < took.length && took[k] <= t) k++;
      if (k < STOCK) {
        yes++;
        took.push(t + GAP);
      } else break;
    }
    return { yes, over: Math.max(0, yes - STOCK), gone: t };
  });
  const till = kKeep(({ hold, back }) => {
    const R = kRand(5), T = hold * 60;
    let free = STOCK, t = 0, sold = 0, late = 0, five = 0;
    const ends = [];
    for (let g = 0; g < 9e3 && sold < STOCK; g++) {
      for (let i = 0; i < free; i++) {
        const w = -Math.log(1 - R()) * TYPES, pays = R() < 0.6;
        if (pays && w <= T) ends.push([t + w, 1]);
        else {
          if (pays) late++;
          ends.push([t + T, 0]);
        }
      }
      free = 0;
      ends.sort((a, b) => a[0] - b[0]);
      if (!back) {
        sold = ends.filter((e2) => e2[1]).length;
        t = Infinity;
        break;
      }
      const e = ends.shift();
      if (!e) break;
      t = e[0];
      if (e[1]) {
        sold++;
        if (t <= 300) five++;
      } else free++;
    }
    return { min: t / 60, sold, left: STOCK - sold, late, five };
  });
  const typing = kKeep(({ rps }) => {
    const paid = (t) => 0.6 * rps * (t - TYPES * (1 - Math.exp(-t / TYPES)));
    let a = 0, b = 1e5;
    for (let i = 0; i < 60; i++) {
      const m = (a + b) / 2;
      if (paid(m) < STOCK) a = m;
      else b = m;
    }
    return { t: b, late: 0.6 * rps * b - STOCK };
  });
  const load = (c) => {
    const pages = c.rps * PAGES, steps = c.rps + (c.copy ? 0 : pages), top = steps / (c.split ? 10 : 1), C = crowd({ rps: c.rps, one: c.one }), H = c.hold ? till({ hold: c.hold, back: c.back }) : null;
    return { pages, top, use: top / NODE, over: C.over, yes: C.yes, gone: C.gone, H, angry: c.hold ? 0 : typing({ rps: c.rps }).late };
  };
  const thin = (c) => Math.max(1, Math.round(c.rps / 60));
  const solve = kKeep((c) => {
    const L = load(c), o = Object.assign(L, { busy: L.use });
    if (L.use >= 1) return Object.assign(o, { stuck: true, come: L.top, out: NODE, bad: 0 });
    const q = kStats(run(c, 5e3, 7, false), c.rps);
    return Object.assign(o, { p50: q.p50, p99: q.p99, bad: 0 });
  });
  const min = (v) => !isFinite(v) ? "never" : v < 1 ? "under 1 min" : Math.round(v) + " min";
  const PANELS = {
    one: (c, M) => ["Buying a lamp", kRow("1 Look", "how many are left? 500") + kRow("2 More than none?", "yes") + kRow("3 Write", "499") + kRow("Between 1 and 3", GAP * 1e3 + " ms", c.one ? "" : "warm") + kRow("Press “buy”", kN(c.rps) + "/s") + kRow("Sold too many", M.over || "none", M.over ? "bad" : "good")],
    over: (c, M) => ["Five hundred lamps", kBars([["There are", STOCK, "500"], ["Look, then write", crowd({ rps: c.rps, one: 0 }).yes, kN(crowd({ rps: c.rps, one: 0 }).yes) + " sold", "bad", !c.one], ["In one step", crowd({ rps: c.rps, one: 1 }).yes, kN(crowd({ rps: c.rps, one: 1 }).yes) + " sold", "good", !!c.one]]) + kRow("Press “buy”", kN(c.rps) + "/s") + kRow("All gone after", M.gone < 1 ? kMs(M.gone * 1e3) : Math.round(M.gone) + " s") + kRow("Letters of regret", M.over || "none", M.over ? "bad" : "good")],
    hold: (c, M) => ["You type your card number", kRow("That takes", "≈ 3 minutes") + kRow("Your lamp", c.hold ? `is kept for ${c.hold} min` : "may be gone by then", c.hold ? "good" : "bad") + kRow("Told so at the till", c.hold ? "nobody" : kN(M.angry) + " people", c.hold ? "good" : "bad") + kRow("500 paid after", kMs(typing({ rps: c.rps }).t * 1e3)) + kRow("Sent to the till", c.hold ? "only 500" : "everybody", c.hold ? "good" : "bad")],
    back: (c, M) => ["Four in ten never pay", kRow("Hold a lamp", kN(STOCK)) + kRow("Close the page", "≈ 200", "warm") + kRow("Their lamps", c.back ? "back in " + c.hold + " min" : "are kept for ever", c.back ? "good" : "bad") + kRow("Sold in the end", M.H ? kN(M.H.sold) + " of 500" : "–", M.H && M.H.left ? "bad" : "good") + kRow("All sold after", M.H ? min(M.H.min) : "–")],
    pages: (c, M) => ["Who asks for the number?", kBars([["Pages", M.pages, kN(M.pages) + "/s", c.copy ? "" : "bad"], ["Buyers", c.rps, kN(c.rps) + "/s"]]) + kRow("Pages read", c.copy ? "a copy, 1 s old" : "the counter itself", c.copy ? "good" : "bad") + kRow("The counter gets", kN(M.top) + "/s") + kRow("It can do", kN(NODE) + "/s") + kRow("Busy", kPct(M.use), M.use >= 1 ? "bad" : "good")],
    split: (c, M) => ["Ten counters of fifty", kRow("Press “buy”", kN(c.rps) + "/s") + kRow("One counter gets", kN(M.top) + "/s") + kRow("It can do", kN(NODE) + "/s") + kRow("Busy", kPct(M.use), M.use >= 1 ? "bad" : "good") + kRow("Yours empty?", "ask the next one", "warm") + kRow("How many are left?", "add up ten", "warm")],
    die: (c, M) => {
      const five = M.H ? M.H.five : 0;
      return ["The counter is gone", kRow("It was in memory", "so it is empty") + kRow("After 5 min", kN(five) + " paid, " + (STOCK - five) + " held") + kRow("Written down?", c.book ? "yes, in the table" : "no", c.book ? "good" : "bad") + kRow("Starts with", c.book ? `500 − ${five} − ${STOCK - five} = 0` : "500", c.book ? "good" : "bad") + kRow("Would sell twice", c.book ? "none" : "500", c.book ? "good" : "bad")];
    },
    long: (c, M) => ["All lamps sold, if kept for", kBars([5, 10, 30].map((h) => {
      const H = till({ hold: h, back: 1 });
      return [h + " min", H.min, "in " + min(H.min), h > 20 ? "bad" : "", h === c.hold];
    })) + kRow("Too slow in 5 min", kPct(Math.exp(-300 / TYPES))) + kRow("Too slow in 10 min", kPct(Math.exp(-600 / TYPES)), "good")],
    sum: (c, M) => ["The whole design", kRow("Press “buy”", kN(c.rps) + "/s") + kRow("Sold", kN(M.yes) + " of 500", "good") + kRow("Sold too many", M.over || "none", M.over ? "bad" : "good") + kRow("Counter busy", kPct(M.use)) + kRow("All paid for after", M.H ? min(M.H.min) : "–", "good") + kRow("May break", "the counter", "good")]
  };
  SD_LIVE["inventory-hold"] = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    slow: 7,
    thin,
    legend: [["ask", "just looking"], ["up", "wants one"], ["fail", "sold out"], ["cdc", "given back"]],
    warm: () => 500,
    cards: (c, M) => [{ k: "over", t: "Sold too many", v: M.over, fmt: (v) => v < 0.5 ? "none" : kN(v), tone: M.over ? "bad" : "good" }, { k: "rps", t: "Press “buy”", v: c.rps, fmt: (v) => kN(v) + "/s", tone: "" }, { k: "min", t: "All paid for after", v: M.H ? M.H.min : NaN, fmt: (v) => isNaN(v) ? "–" : min(v), tone: !M.H ? "" : M.H.left ? "bad" : "good" }, { k: "busy", t: "Counter", v: M.use, fmt: (v) => kPct(v) + " busy", tone: M.use >= 1 ? "bad" : M.use > 0.8 ? "warm" : "good" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Press “buy”", (v) => kN(v) + "/s"], ["one", "Look and take", (v) => v ? "are one step" : "are two steps"], ["hold", "A lamp is kept for you", (v) => v ? v + " min" : "not at all"], ["back", "Not paid for", (v) => v ? "goes back" : "stays kept"], ["copy", "Pages read", (v) => v ? "a copy" : "the counter"], ["split", "Counters", (v) => v ? 10 : 1], ["die", "The counter", (v) => v ? "is gone" : "works"], ["book", "Holds are", (v) => v ? "in the table as well" : "only in memory"]], [["Sold too many", (M) => M.over, (v) => v || "none", true], ["The counter gets", (M) => M.top, (v) => kN(v) + "/s", true], ["Counter busy", (M) => M.use, kPct, true], ["Never sold", (M) => M.H ? M.H.left : null, (v) => v || "none", true], ["All paid for after", (M) => M.H ? M.H.min : null, min, true]]),
    operate: {
      start: { rps: 15e3 },
      rps: [10, 15e4],
      rate: "Press “buy”",
      panels: [["over", "The lamps"], ["back", "Not paid"], ["pages", "The pages"], ["long", "How long"]],
      segs: [{ k: "one", t: "Look and take", o: [[0, "Two steps"], [1, "One step"]] }, { k: "hold", t: "A lamp is kept for you", o: [[0, "No"], [5, "5 min"], [10, "10 min"], [30, "30 min"]] }, { k: "back", t: "Not paid for", when: (S) => !!S.hold, o: [[0, "Stays kept"], [1, "Goes back"]] }, { k: "copy", t: "Pages read", o: [[0, "The counter"], [1, "A copy"]] }, { k: "split", t: "Counters", o: [[0, "1"], [1, "10"]] }],
      why(c, M) {
        if (M.stuck) return `The counter is asked **${kN(M.top)} times a second** and can do ${kN(NODE)}. ${c.copy ? "Those are all buyers now. Cut it into ten." : `${kN(M.pages)} of them only want to see the page.`}`;
        if (M.over) return `Between looking and writing lie ${GAP * 1e3} ms. In that time ${kN(c.rps * GAP)} others look as well, and all of them see a lamp. You sold **${M.over} lamps** that do not exist.`;
        if (!c.hold) return `No lamp is sold twice. But it is yours only once it is paid. **${kN(M.angry)} people** type their card number and hear at the till that it is gone.`;
        if (M.H.left) return `**${M.H.left} lamps** are kept for people who closed the page. They will never be sold, and the shop says "sold out".`;
        return `Exactly 500 are sold, none twice, and all are paid for after **${min(M.H.min)}**.`;
      },
      goals: [
        { text: "Sell **exactly 500**, with 15,000 people pressing at once.", test: (c, M) => c.rps >= 14700 && !M.over && !M.stuck, win: "Looking and taking are one step. There is nothing in between." },
        { text: "Keep a lamp for whoever is **paying**, and sell all of them in the end.", test: (c, M) => !M.over && !M.stuck && M.H && !M.H.left, win: "Kept for a while, not for ever." },
        { text: "Stand **120,000 people** a second.", test: (c, M) => c.rps >= 117e3 && !M.over && !M.stuck, win: "Those who look read a copy, and those who buy are spread over ten counters." }
      ]
    }
  };
}
