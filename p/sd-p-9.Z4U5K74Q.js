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

// src/js/gen/design.SD_PROBLEMS.heavy.9.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_PROBLEMS, { "fraud-check": { "walk": { "req": { "intro": "Fraud scoring sits inside the payment itself, so every millisecond is paid for by every customer. The design is shaped by the budget: everything expensive happens before the request, and every part has a plan for when it is missing.", "questions": [{ "q": "How many payments?", "a": "About 5,000 a second on average, 20,000 at peak." }, { "q": "How long may we take?", "a": "30 ms for the whole check, measured at the payment service." }, { "q": "How fresh must features be?", "a": "Seconds. Card-testing attacks last minutes." }, { "q": "What if we are unsure?", "a": "Ask the bank for extra verification, or hold for review." }, { "q": "What if the fraud system is down?", "a": "Payments must continue, with sensible fallbacks." }], "functional": ["Return approve, review or decline for every payment within the budget.", "Use live counts per card, device, email and address.", "Send unsure payments to extra verification or human review.", "Record every decision and its features for learning."], "nfr": [{ "need": "Latency", "target": "p99 under 30 ms end to end", "drives": "Pre-computed features in memory, one batched read, a model that runs in a few ms, strict timeouts." }, { "need": "Freshness", "target": "Features under 2 s old", "drives": "Stream processing of every payment event into sliding windows." }, { "need": "Availability", "target": "No payment blocked by a fraud-system failure", "drives": "Fallback rules: fail open for small amounts, fail closed (verify) for large ones." }, { "need": "Learning", "target": "Every decision explainable and reusable for training", "drives": "Log decisions with their features; join with chargebacks weeks later." }], "out": ["Training the model itself.", "Chargeback disputes with banks."], "capacity": [{ "q": "How many feature reads?", "calc": "20,000 payments × 3 keys (card, device, email) = 60,000 reads a second, batched into 20,000 requests.", "result": "Easy for an in-memory store cluster." }, { "q": "How much scorer CPU?", "calc": "20,000 payments × 3 ms of model time = 60 CPU-seconds per second.", "result": "About 60 cores busy; with headroom, about 100." }, { "q": "How big is the feature store?", "calc": "500 million cards, devices and emails × 200 bytes ≈ 100 GB.", "result": "A memory cluster of a few nodes." }, { "q": "How many decisions a day?", "calc": "5,000 × 86,400 ≈ 430 million, about 1 KB each with features.", "result": "About 430 GB a day into the warehouse." }], "numbers": ["30 ms total budget; the model gets about 3.", "60,000 feature reads a second.", "About 100 GB of live features."] }, "entities": [{ "name": "Feature record", "why": "What we know right now about one card, device or email.", "field": [{ "name": "key", "type": "text", "note": "For example `device:d-19`." }, { "name": "count_10m", "type": "int", "note": "Payment attempts in the last 10 minutes." }, { "name": "cards_24h", "type": "int", "note": "Distinct cards seen in 24 hours (for devices)." }, { "name": "declines_1h", "type": "int", "note": "Bank declines in the last hour." }, { "name": "avg_amount_30d", "type": "decimal", "note": "" }] }, { "name": "Decision", "why": "What we decided and why.", "field": [{ "name": "payment_id", "type": "text", "note": "" }, { "name": "risk", "type": "float", "note": "" }, { "name": "action", "type": "enum", "note": "approve, verify, review, decline." }, { "name": "features", "type": "json", "note": "Exactly what the model saw." }, { "name": "fallback", "type": "boolean", "note": "True if decided without features." }, { "name": "outcome", "type": "enum", "note": "Filled in later: fine or chargeback." }] }], "store": { "pick": "An in-memory key-value store for features; a warehouse for decisions", "why": "Features are read tens of thousands of times a second by key and must answer in a millisecond or two. Decisions are written once and analysed in bulk later.", "code": "# one batched read per payment\nHMGET device:d-19 count_10m cards_24h declines_1h\nHMGET card:4417   count_10m avg_amount_30d\nHMGET email:sam   count_10m" }, "api": [{ "method": "POST", "path": "/v1/score", "auth": "Internal service identity.", "body": '{ "payment_id": "pay_88", "amount": 80.00, "currency": "EUR", "card": "…4417", "device": "d-19", "email": "…" }', "returns": "200 OK", "response": '{ "action": "approve", "risk": 0.03, "fallback": false }', "note": "Callers set a deadline; the scorer always answers before it, using fallback rules if needed." }, { "method": "POST", "path": "/v1/cases/{id}/decision", "auth": "Fraud analyst.", "body": '{ "label": "genuine" }', "returns": "200 OK", "response": '{ "case": "c_31", "label": "genuine" }' }], "hld": [{ "title": "Score inside the budget", "text": ["The **fraud scorer** reads pre-computed **live features**, runs the model and rules, and answers in single-digit milliseconds."], "sim": "score" }, { "title": "Keep features seconds fresh", "text": ["Every attempt goes to **payment events**; **feature builders** update sliding windows within a second or two."], "sim": "attack" }, { "title": "Have a plan for every failure", "text": ["Timeouts and fallback rules keep payments moving when parts are down; unsure cases go to verification or the **review queue**."], "sim": "outage" }], "deep": [{ "q": "How do we fit features into a few milliseconds?", "option": [{ "grade": "Weak", "name": "Query the payment history during the request", "text": "Counting rows for every payment cannot fit in 30 ms at 20,000 a second." }, { "grade": "Good", "name": "Nightly batch features", "text": "Fast to read, but blind to anything that happened today." }, { "grade": "Strong", "name": "Streaming windows in memory", "text": "Builders update counts within seconds; the scorer reads them in one batched call.", "sim": "attack" }] }, { "q": "What happens when the fraud system cannot answer?", "option": [{ "grade": "Weak", "name": "Wait as long as it takes", "text": "Payments hang and checkout fails." }, { "grade": "Good", "name": "Always approve", "text": "Payments flow, but an attacker who can slow us down gets free rein." }, { "grade": "Strong", "name": "Fallback rules by amount, decided before the deadline", "text": "Small payments pass on simple rules, large ones go to extra verification, and every fallback is re-scored later.", "sim": "outage" }] }, { "q": "What do we do with unsure payments?", "option": [{ "grade": "Weak", "name": "Decline everything above a low risk", "text": "Many genuine customers are lost." }, { "grade": "Strong", "name": "Three bands: approve, verify or review, decline", "text": "Extra verification costs good customers a few seconds; reviews become training labels.", "sim": "unsure" }] }], "tradeoffs": [{ "choice": "Model size", "pick": "A fast model (gradient-boosted trees)", "over": "A large deep model", "why": "It fits in 3 ms. A bigger model can run afterwards on held orders where time allows." }, { "choice": "When features are missing", "pick": "Fail open for small, closed for large", "over": "One rule for all", "why": "Matches the cost of a mistake to the size of the payment." }, { "choice": "Feature freshness", "pick": "Seconds, via streaming", "over": "Hours, via batch", "why": "Catches fast attacks; the price is a stream processing system to run." }], "say": { "lines": ["The budget decides the design: nothing expensive happens during the request.", "Features are seconds fresh because attacks last minutes.", "Every part has a fallback, and every fallback is recorded."], "traps": ["Querying history during the payment.", "No timeout on the fraud check.", "Declining everything you are unsure about.", "Not logging the features behind each decision."], "follow": [{ "q": "How do you know the model still works?", "a": "Compare decisions with chargebacks as they arrive weeks later, and watch the share of approvals, reviews and declines every hour for sudden changes." }, { "q": "Could an attacker learn our rules?", "a": "They can probe them, so rules change often, the model uses many weak signals, and suspected probing devices are blocked silently." }], "strong": [{ "weak": "We check for fraud with machine learning.", "strong": "The scorer reads about a dozen streaming features in one 2 ms call and runs a 3 ms model, so the check fits a 30 ms budget with room for the network." }, { "weak": "If fraud is down we approve.", "strong": "Small payments fail open on simple rules, large ones fail closed into bank verification, and every fallback decision is re-scored when features return." }] } }, "sim": [{ "id": "live", "title": "Fraud check, live", "live": "fraud-check", "intro": "You pay, and before the money moves somebody has to say whether it is really you. The shop waits thirty milliseconds for that, not longer. One payment in a hundred is a thief, and the ninety-nine others want to go home.", "outro": "Known facts, all in one go, weighed together, and a question when in doubt. Now operate it.", "step": [{ "from": "checkout", "to": "score", "msg": "One rule", "kind": "how it works", "t": "Dear things are stopped", "say": "A payment comes in, and the check has **one rule**: over 500 dollars, no. That is done in no time at all, and it does catch some thieves.", "idea": "A rule everybody can understand. Thieves too.", "panel": "rule" }, { "from": "checkout", "to": "score", "msg": "Thieves can count", "kind": "problem", "t": "They stay below the limit", "say": "Many thieves buy small things, or simply less than the limit. The rule catches **fewer than one in four**. And it stops an honest buyer who has saved a year for a sofa.", "idea": "One number tells you little about a person.", "panel": "sums" }, { "from": "checkout", "to": "score", "msg": "What is known", "kind": "solution", "t": "Is this like you?", "say": "Now the check **looks up the card**: where do you usually buy, is this phone known, how much do you spend? Far from home, and on a new phone, is not a proof, but it is a reason to look.", "idea": "Compare with what is normal for this one person.", "set": { "facts": 1 }, "panel": "facts" }, { "from": "checkout", "to": "score", "msg": "Too slow", "kind": "problem", "t": "The answer comes after the money", "say": "Eight facts, asked **one after the other**, four thousandths of a second each. That is more than the thirty the shop waits, so most payments go through unchecked. The best check is worth nothing when it comes too late.", "idea": "A right answer that is late is no answer.", "panel": "time" }, { "from": "checkout", "to": "score", "msg": "In one go", "kind": "solution", "t": "One question instead of eight", "say": "All eight facts are asked for **in one go**. It takes as long as a single one. Now there is time for the check itself, and plenty is left over for a bad day.", "idea": "Do not walk eight times to the same shelf.", "set": { "batch": 1 }, "panel": "time" }, { "from": "checkout", "to": "score", "msg": "Trying cards", "kind": "problem", "t": "Twelve payments in a minute", "say": "A thief has a list of stolen cards and tries them, **a dollar each**, twelve in one minute. The counts are from last night, so the check sees nothing odd at all.", "idea": "Yesterday's facts do not see what happens now.", "panel": "fresh" }, { "from": "checkout", "to": "score", "msg": "Counting along", "kind": "solution", "t": "Each payment is counted at once", "say": "Now every payment is also **counted as it happens**, and a moment later the count is where the check looks. The fifth try in a minute is stopped, and all that follow.", "idea": "Count while it happens, and looking is quick.", "set": { "fresh": 1 }, "panel": "fresh" }, { "from": "checkout", "to": "score", "msg": "All together", "kind": "solution", "t": "Weigh it, do not tick boxes", "say": "A bit dear, a bit far, a new phone: none of it is a proof, but **weighed together** it is clear. The weights are learned from old payments, of which we know how they ended. As many thieves are caught, and far fewer honest buyers are stopped.", "idea": "Many small hints are worth more than one big one.", "set": { "model": 1 }, "panel": "model" }, { "from": "checkout", "to": "score", "msg": "Friday evening", "kind": "problem", "t": "More payments than it can check", "say": "On Friday evening there are **20,000 a second**. Each needs three thousandths of a second of a core. That is sixty cores of work, and there are 32. The line grows, and nothing is checked in time.", "idea": "Count the work before the evening counts it for you.", "set": { "rps": 2e4 }, "panel": "busy" }, { "from": "checkout", "to": "score", "msg": "More cores", "kind": "solution", "t": "Ninety-six, and room to breathe", "say": "The check itself **remembers nothing**. So more of them can stand side by side, and any one can take any payment. With 96 there is room, even when a third of them is gone.", "idea": "What keeps no notes is easy to double.", "set": { "n": 96 }, "panel": "busy" }, { "from": "checkout", "to": "score", "msg": "No facts", "kind": "solution", "t": "The memory is gone", "say": "The machines with the facts are **not there**. Should all shops close? No. After a moment the check falls back to the old rule: small sums pass, dear ones are stopped. Worse than usual, but people can buy bread.", "idea": "Decide beforehand what to do when you know less.", "set": { "dead": 1, "fall": 1 }, "panel": "dead" }, { "from": "checkout", "to": "score", "msg": "In doubt", "kind": "solution", "t": '"Please type the code"', "say": 'Between "yes" and "no" there is a third way. When it is **not sure**, you get a code on your phone. You type it, and that was it. The thief does not have your phone.', "idea": "A question is kinder than a no.", "set": { "dead": 0, "ask": 1 }, "panel": "ask" }, { "from": "checkout", "to": "score", "msg": "How strict?", "kind": "trade-off", "t": "More thieves, or fewer angry buyers?", "say": "**Strict** catches nearly all, but doubts many who did nothing. As there are a hundred honest buyers for each thief, even a small share of them is a crowd. The middle is a decision of people, not of machines.", "idea": "Every caught thief has a price that others pay.", "panel": "cut" }, { "from": "checkout", "to": "score", "msg": "All together", "kind": "complete design", "t": "The complete design", "say": "Counted along, looked up in one go, weighed together, asked when in doubt, and a simple rule for bad days. All of it in half the time the shop waits.", "idea": "Decide fast, and be kind when you are not sure.", "panel": "sum" }] }, { "id": "score", "title": "Score one payment in 30 ms", "intro": "Sam pays 80 euros for headphones. The payment service gives the fraud check 30 milliseconds. Watch where the time goes.", "outro": "The whole check took about 9 ms: two for the features, three for the model, the rest for the network. It fitted the budget with room to spare.", "data": { "feat": "card …4417: 2 payments in 30 days, usual 40-90 €" }, "step": [{ "from": "checkout", "to": "score", "msg": "score: card …4417, 80 €, device d-19", "talk": "Approve this? You have 30 ms.", "say": "The **payment service** asks the **fraud scorer**, with a hard **time budget** of 30 ms.", "ms": 1, "took": "1 ms" }, { "from": "score", "to": "feat", "msg": "get features (card, device, email)", "talk": "What do we know about this card, device and email right now?", "say": "One batched read from **live features**.", "ms": 2, "took": "2 ms" }, { "from": "feat", "to": "score", "msg": "12 features", "talk": "Card: 2 payments this month, usual 40-90 €. Device: 1 card ever. Address matches.", "say": "All facts are pre-computed; nothing is counted during the request.", "ask": { "q": "Why are the counts pre-computed instead of counted from the payment history now?", "options": ["Counting millions of rows cannot fit in a few milliseconds", "Counting is not allowed", "The history is secret"], "answer": 0, "why": "The budget forces every expensive calculation to happen before the request arrives." } }, { "from": "score", "to": "score", "msg": "model → 0.03; rules → none", "talk": "Risk 0.03. No rule matched.", "say": "The model gives a risk between 0 and 1; hard rules (blocked cards, sanctioned countries) are checked too.", "ms": 3, "took": "3 ms", "code": "risk = model.predict(features)   # 0.03\naction = 'approve' if risk < 0.30 else 'review' if risk < 0.85 else 'decline'" }, { "from": "score", "to": "checkout", "msg": "approve (risk 0.03)", "talk": "Approve.", "say": "The answer comes back in about 9 ms.", "ms": 1, "took": "1 ms" }, { "from": "score", "to": "labels", "msg": "log decision + features", "talk": "Recording why.", "say": "The decision and its features are logged asynchronously, so later we can learn whether it was right." }] }, { "id": "attack", "title": "A card-testing attack", "intro": "Someone with a list of stolen card numbers starts trying them one after another from the same device, buying small gift cards to see which numbers work.", "outro": "Within a few attempts the device's counters climbed and the model began declining. Live features, updated in about a second, were what caught it.", "data": { "feat": "device d-666: 0 cards seen today" }, "step": [{ "from": "checkout", "to": "stream", "msg": "attempts 1-5 from d-666 (5 cards)", "talk": "Five payments, five different cards, one device.", "say": "Every attempt is published to **payment events**.", "ms": 1, "took": "1 ms" }, { "from": "stream", "to": "agg", "msg": "events", "talk": "New attempts.", "say": "**Feature builders** update sliding windows." }, { "from": "agg", "to": "feat", "msg": "d-666: 5 cards in 3 min", "talk": "Device d-666 has used five cards in three minutes.", "say": "Counts are updated within about a second.", "data": { "feat": "device d-666: 5 cards in 3 min, 3 declined by banks" } }, { "from": "checkout", "to": "score", "msg": "score attempt 6 (card …0021, 10 €)", "talk": "Approve this one?", "say": "The sixth attempt.", "ms": 1, "took": "1 ms" }, { "from": "score", "to": "feat", "msg": "get features", "talk": "What about this device?", "say": "The fresh count is there." }, { "from": "score", "to": "score", "msg": "model → 0.97", "talk": "Five cards on one device in three minutes, three bank declines. Risk 0.97.", "say": "The pattern is clear.", "ask": { "q": "Why do features need to be seconds old, not hours?", "options": ["A card-testing run lasts minutes; hourly features would see it after it is over", "They don't", "To save money"], "answer": 0, "why": "Attacks happen fast. Freshness is a fraud-catching feature in its own right." } }, { "from": "score", "to": "checkout", "msg": "decline", "talk": "Decline.", "say": "The attempt is refused, and the device is blocked for an hour.", "ms": 1, "took": "1 ms" }, { "from": "score", "to": "review", "msg": "case: device d-666", "talk": "Someone should look at this device.", "say": "A case is opened so an analyst can check the earlier attempts." }] }, { "id": "unsure", "title": "A payment the model is unsure about", "intro": "A first-time customer orders a 1,400 euro laptop to an address in another country. The model's risk is 0.55: not clearly safe, not clearly fraud.", "outro": "Instead of guessing, the system asked for more proof, then let a person look. The analyst's decision became training data for the next model.", "step": [{ "from": "checkout", "to": "score", "msg": "score: new card, 1,400 €, other country", "talk": "Approve this?", "say": "A large first purchase.", "ms": 1, "took": "1 ms" }, { "from": "score", "to": "feat", "msg": "get features", "talk": "What do we know?", "say": "Very little: a new card, a new device." }, { "from": "score", "to": "score", "msg": "model → 0.55", "talk": "Risk 0.55.", "say": "In the middle band." }, { "from": "score", "to": "checkout", "msg": "step up: ask the bank to verify", "talk": "Ask the card's bank to confirm it's really them.", "say": "The payment service asks the shopper to approve in their bank app. Most real customers pass in seconds.", "ms": 1, "took": "1 ms", "ask": { "q": "Why not simply decline in the middle band?", "options": ["Many good customers sit there; declining them loses real sales", "Banks forbid it", "The model is always right"], "answer": 0, "why": "Extra checks for unsure cases protect revenue and stop fraud. Declines are for high risk." } }, { "from": "score", "to": "review", "msg": "hold for review", "talk": "Please have a look before we ship.", "say": "The order is held for an analyst before it ships." }, { "from": "analyst", "to": "review", "msg": "open case", "talk": "Let's see.", "say": "An **analyst** reviews the order: the address, the email's history, the device." }, { "from": "analyst", "to": "labels", "msg": "genuine", "talk": "It's a real student moving abroad.", "say": "The label is stored with the features, ready for the next model." }] }, { "id": "outage", "title": "Live features go down", "intro": "The feature store's cluster fails during the evening rush. The scorer cannot read any features. Should payments stop?", "outro": "Payments kept flowing. Small ones were approved on simple rules, large ones were asked for extra proof, and every decision made without features was flagged for a second look later.", "data": { "feat": "up" }, "step": [{ "from": "feat", "to": "feat", "msg": "cluster fails", "talk": "…", "say": "**Live features** are down.", "down": ["feat"], "data": { "feat": "down" } }, { "from": "checkout", "to": "score", "msg": "score: 25 €", "talk": "Approve this? 30 ms.", "say": "Payments keep arriving.", "ms": 1, "took": "1 ms" }, { "from": "score", "to": "feat", "msg": "get features (timeout 5 ms)", "talk": "Anything?", "say": "The scorer gives the feature read only 5 ms of its 30 ms budget.", "ms": 5, "took": "5 ms (timed out)", "ask": { "q": "With no features, what should the scorer do for a 25 € payment?", "options": ["Approve on simple rules (fail open) and flag it", "Decline every payment (fail closed)", "Wait until features return"], "answer": 0, "why": "Blocking every small payment would hurt far more than the little fraud that slips through for a few minutes." } }, { "from": "score", "to": "checkout", "msg": "approve (fallback rules)", "talk": "Approve, on fallback rules.", "say": "Small amounts **fail open**; large ones **fail closed** into extra verification.", "ms": 1, "took": "1 ms" }, { "from": "score", "to": "labels", "msg": "decision without features", "talk": "Flag for re-scoring.", "say": "Every fallback decision is marked so it can be re-scored once features return." }, { "from": "agg", "to": "feat", "msg": "rebuild windows from stream", "talk": "Rebuilding counts from the last hour of events.", "say": "The feature store returns and builders replay recent events to refill the windows.", "up": ["feat"], "data": { "feat": "up, refilled" } }] }], "arch": { "solves": "The **payment service** asks the **fraud scorer**, which reads **live features** kept fresh by **feature builders** from **payment events**, runs a fast model and rules inside a 30 ms budget, sends unsure payments to verification or the **review queue**, and logs every decision in **decisions and outcomes** for learning, with fallbacks when any part fails.", "takeaways": ["A hard time budget pushes all heavy work ahead of the request.", "Streaming features catch attacks that last minutes.", "Three outcome bands beat a yes/no answer.", "Fail open or closed by the cost of a mistake, and record it."], "risk": [{ "node": "score", "kind": "bottleneck", "what": "Model CPU time on every payment.", "then": "Scale scorers out and keep them well below full, because queueing eats the budget first." }, { "node": "feat", "kind": "bottleneck", "what": "Tens of thousands of reads a second, all latency-critical.", "then": "Batch keys per payment, replicate, and keep the store in memory." }, { "node": "feat", "kind": "failure", "what": "The feature store is down.", "then": "Scorers time out at 5 ms and use fallback rules by amount; builders refill windows from the stream on recovery." }, { "node": "agg", "kind": "failure", "what": "Feature builders fall behind.", "then": "Features go stale; alert on feature age and tighten rules until they catch up." }] }, "play": { "intro": "You run fraud scoring for a payment platform. Every payment is scored and also published so features stay fresh. The scorer has a strict time budget, so watch p95 closely.", "rps": 2e3, "internet": 1, "flow": [{ "name": "Payments scored", "share": 0.5, "path": ["checkout", "score", "feat"] }, { "name": "Payment events (feature updates)", "share": 0.44, "path": ["checkout", "stream", "agg", "feat"] }, { "name": "Decisions logged", "share": 0.05, "path": ["score", "labels"] }, { "name": "Analyst reviews", "share": 0.01, "path": ["analyst", "review"] }], "node": [{ "id": "checkout", "cap": 1e9, "cost": 0 }, { "id": "score", "n": 2, "cap": 1500, "ms": 4 }, { "id": "agg", "n": 1, "cap": 3e3 }, { "id": "labels", "cap": 2e4 }], "goal": [{ "text": "Score **20,000** payments a second with p95 under **30 ms**.", "rps": 2e4, "p95": 30, "err": 1, "win": "The model is CPU-heavy, so scorers are what you add. Keep them below about 70% busy, or queueing eats the budget." }, { "text": "Push the **fraud scorer** past 100%.", "overload": "score", "hold": 2, "win": "An overloaded scorer blows the budget; the payment service then falls back to rules, so keep spare capacity." }, { "text": "At **10,000** a second, **kill a server** and keep errors under **1%**.", "rps": 1e4, "killed": true, "err": 1 }, { "text": "Score **15,000** a second with under **1%** errors for under **$3,500** a month.", "rps": 15e3, "err": 1, "cost": 3500, "win": "Scorers are the bill. A faster model is the cheapest way to score more payments per server." }] } } });

// src/js/14-fraud-check.js
{
  let run = function(c, n, seed, keep = true) {
    const z = keep ? thin(c) : 1, look = c.facts && !(c.dead && c.fall);
    let S;
    return kPlay({
      n,
      rate: c.rps / z,
      seed,
      keep,
      look: 60,
      setup(s) {
        S = s.st("chk", c.n);
        if (keep && c.fresh) {
          const g = () => {
            if (!s.on()) return;
            s.side(function* () {
              yield ["go", "pay", "str", 120, "cdc"];
              yield ["go", "str", "mem", 120, "cdc"];
            });
            s.at(s.t + 420, g);
          };
          g();
        }
      },
      *make(r, s) {
        yield ["go", "u", "pay", 4];
        yield 1;
        yield ["go", "pay", "chk", 0.5];
        const t0 = s.t;
        if (look) {
          if (c.dead) {
            yield ["go", "chk", "mem", 0.5, "fail"];
            yield 60;
          } else for (let i = 0; i < (c.batch ? 1 : FACTS); i++) {
            const w = s.exp(ASK - 1.5) + 1.5;
            yield ["go", "chk", "mem", w / 2, "ask"];
            yield ["back", "chk", "mem", w / 2, "ask"];
          }
        }
        yield ["in", S, s.exp(c.facts || c.model ? CHECK : RULE) * (keep ? z : 1), "pay"];
        const late = s.t - t0 > LIMIT;
        if (late) r.late = 1;
        const no = !late && s.R() < 0.06;
        yield ["back", "pay", "chk", 0.5, late ? "wait" : no ? "fail" : "res"];
        yield ["back", "u", "pay", 4, late ? "wait" : no ? "fail" : "res"];
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", "Buyers", ...kAt(0, 0), { tag: "" })], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c);
    N.push(kPart("pay", "app", "Payments", ...kAt(2.7, 0), { n: 2, tag: "" }), kPart("chk", c.model ? "guard" : "worker", tight ? "Check" : "Fraud check", ...kAt(5.6, 0), Object.assign({ n: c.n > CORES ? 4 : 2 }, kLoad(M.u))));
    E.push(["u", "pay"], ["pay", "chk"]);
    if (c.facts) {
      N.push(kPart("mem", "cache", tight ? "Facts" : "About the card", ...kAt(8.4, 0), c.dead ? { down: 1, tag: "Gone", state: "dead" } : { n: 2, tag: "" }));
      E.push(["chk", "mem"]);
    }
    if (c.fresh) {
      N.push(kPart("str", "stream", tight ? "Counts" : "Counts along", ...kAt(5.5, 2.6), { low: 1, tag: "" }));
      E.push(["pay", "str"], ["str", "mem"]);
    }
    return { nodes: N, edges: E };
  };
  const LIMIT = 30, ASK = 4, FACTS = 8, CORES = 32, CHECK = 3, RULE = 0.2;
  const base = { rps: 500, facts: 0, batch: 0, fresh: 0, model: 0, n: CORES, cut: 2, ask: 0, dead: 0, fall: 0 };
  const people = kKeep(() => {
    const R = kRand(17), nor = () => Math.sqrt(-2 * Math.log(1 - R())) * Math.cos(6.2832 * R());
    return Array.from({ length: 4e4 }, () => {
      const bad = R() < 0.01, k = R(), P = { bad, sum: Math.exp(3.6 + 1.1 * nor()), far: R() < 0.06, dev: R() < 0.1, often: Math.floor(R() * R() * 4), night: R() < 0.1 };
      if (bad) {
        if (k < 0.5) {
          P.sum = Math.exp(6.2 + 0.8 * nor());
          P.far = R() < 0.7;
          P.dev = R() < 0.85;
          P.night = R() < 0.3;
        } else if (k < 0.85) {
          P.sum = 1 + R() * 4;
          P.often = 6 + Math.floor(R() * 20);
          P.dev = R() < 0.8;
        } else {
          P.dev = R() < 0.5;
          P.far = R() < 0.2;
        }
      }
      return P;
    });
  });
  const seen = (p, fresh) => [1, Math.max(0, Math.log(p.sum / 40)), Math.max(0, Math.log(8 / p.sum)), +p.far, +p.dev, +p.night, fresh ? Math.min(8, p.often) : 0];
  const weights = kKeep(({ fresh }) => {
    const all = people({}).slice(0, 2e4), X = all.map((p) => seen(p, fresh)), k = X[0].length;
    let w = new Array(k).fill(0);
    for (let it = 0; it < 9; it++) {
      const g = w.map((v) => -0.01 * v), H = w.map((_, i) => w.map((__, j) => i === j ? 0.01 : 0));
      X.forEach((x, a) => {
        let z = 0;
        for (let i = 0; i < k; i++) z += w[i] * x[i];
        const q = 1 / (1 + Math.exp(-z)), d = (all[a].bad ? 1 : 0) - q, v = q * (1 - q);
        for (let i = 0; i < k; i++) {
          g[i] += d * x[i];
          for (let j = 0; j < k; j++) H[i][j] += v * x[i] * x[j];
        }
      });
      for (let i = 0; i < k; i++) for (let j = i + 1; j < k; j++) {
        const f = H[j][i] / H[i][i];
        for (let l = i; l < k; l++) H[j][l] -= f * H[i][l];
        g[j] -= f * g[i];
      }
      for (let i = k - 1; i >= 0; i--) {
        for (let j = i + 1; j < k; j++) g[i] -= H[i][j] * g[j];
        g[i] /= H[i][i];
      }
      w = w.map((v, i) => v + g[i]);
    }
    const old = all.filter((p) => !p.bad).map((p) => seen(p, fresh).reduce((t, x, i) => t + x * w[i], 0)).sort((a, b) => b - a);
    return { w, at: (share) => old[Math.floor(share * old.length)] };
  });
  const judge = kKeep(({ facts, fresh, model, cut, ask }) => {
    let thief = 0, got = 0, stop = 0, good = 0, asked = 0;
    const lim = [0, 900, 500, 200][cut], W = model ? weights({ fresh: facts ? fresh : 0 }) : null, share = [0, 1e-3, 4e-3, 0.03][cut], lvl = W && W.at(share), low = W && W.at(share * 5);
    people({}).slice(2e4).forEach((p) => {
      const o = facts && fresh ? p.often : 0;
      let s;
      if (model) {
        const x = seen(facts ? p : { sum: p.sum, night: p.night }, o);
        s = 0;
        for (let i = 0; i < x.length; i++) s += x[i] * W.w[i];
        s = s > lvl ? 2 : ask && s > low ? 1 : 0;
      } else s = p.sum > lim || facts && (p.far && p.dev || o >= 5) ? 2 : 0;
      if (p.bad) {
        thief++;
        if (s) got++;
      } else {
        good++;
        if (s === 2) {
          if (ask) asked++;
          else stop++;
        } else if (s === 1) asked++;
      }
    });
    return { got: got / thief, stop: stop / good, asked: asked / good };
  });
  const use = (c) => c.rps * (c.facts || c.model ? CHECK : RULE) / 1e3 / c.n;
  const thin = (c) => Math.max(1, Math.round(c.rps / 60));
  const solve = kKeep((c) => {
    const u = use(c), J = judge({ facts: c.dead ? 0 : c.facts, fresh: c.fresh, model: c.dead && c.fall ? 0 : c.model, cut: c.cut, ask: c.ask }), o = Object.assign({ u, busy: u }, J);
    if (u >= 1) return Object.assign(o, { stuck: true, come: c.rps, out: c.n * 1e3 / (c.facts || c.model ? CHECK : RULE), late: 1, bad: 1, got: 0, stop: 0, asked: 0 });
    const R = run(c, 5e3, 7, false), q = kStats(R, c.rps), all = R.filter((r) => !r.bg);
    const late = all.length ? all.filter((r) => r.late).length / all.length : 0;
    return Object.assign(o, { p50: q.p50 - 10, p99: q.p99 - 10, late, bad: late, got: J.got * (1 - late), stop: J.stop * (1 - late), asked: J.asked * (1 - late) });
  });
  const pc = (v) => v < 0.1 && v > 0 ? (v * 100).toFixed(1) + "%" : kPct(v);
  const who = (c, M) => kRow("Thieves caught", pc(M.got), M.got > 0.7 ? "good" : M.got > 0.4 ? "warm" : "bad") + kRow("Stopped for nothing", pc(M.stop), M.stop > 0.02 ? "bad" : "good");
  const PANELS = {
    rule: (c, M) => ["One rule", kRow("Sum over", "$" + [0, 900, 500, 200][c.cut]) + kRow("Then", "no") + who(c, M) + kRow("Takes", kMs(M.p50)) + kRow("The shop waits", LIMIT + " ms at most")],
    sums: (c, M) => ["What thieves buy", kBars([["Dear, far away", 0.5, "5 in 10"], ["Many small", 0.35, "3 to 4 in 10"], ["Just like you", 0.15, "1 to 2 in 10"]]) + who(c, M)],
    facts: (c, M) => ["Known about this card", kRow("Usually buys", "near home") + kRow("Now", "far away", "warm") + kRow("This phone", "never seen", "warm") + kRow("Facts looked up", FACTS) + kRow("Would catch", pc(judge({ facts: 1, fresh: 0, model: 0, cut: 2, ask: 0 }).got), "good") + kRow("Catches in time", pc(M.got), M.got < 0.3 ? "bad" : "good")],
    time: (c, M) => ["Thirty milliseconds", kBars([["One by one", FACTS * ASK, FACTS * ASK + " ms", "bad", !c.batch], ["In one go", ASK, ASK + " ms", "good", !!c.batch], ["The check", CHECK, CHECK + " ms"]]) + kRow("Half take", kMs(M.p50)) + kRow("Too late", pc(M.late), M.late > 0.01 ? "bad" : "good") + kRow("Thieves caught", pc(M.got), M.got > 0.5 ? "good" : "bad")],
    fresh: (c, M) => ["Forty stolen cards, $1 each", kRow("This phone", "12 in a minute", "warm") + kRow("Check sees", c.fresh ? "12" : "last night’s count", c.fresh ? "good" : "bad") + kRow("Counted", c.fresh ? "with each payment" : "once a night") + who(c, M)],
    model: (c, M) => {
      const a = judge({ facts: 1, fresh: 1, model: 0, cut: 2, ask: 0 }), b = judge({ facts: 1, fresh: 1, model: 1, cut: 2, ask: 0 });
      return ["One rule each, or all together", kBars([["Rules", a.got, pc(a.got) + " caught", "", !c.model], ["Weighed", b.got, pc(b.got) + " caught", "good", !!c.model]]) + kRow("Rules stop for nothing", pc(a.stop), a.stop > b.stop ? "bad" : "") + kRow("Weighed", pc(b.stop), "good")];
    },
    busy: (c, M) => ["Friday evening", kRow("Payments", kN(c.rps) + "/s") + kRow("Each needs", CHECK + " ms of a core") + kRow("So that is", Math.round(c.rps * CHECK / 1e3) + " cores of work", M.u >= 1 ? "bad" : "") + kRow("There are", c.n, M.u >= 1 ? "bad" : "good") + kRow("Busy", kPct(M.u), M.u >= 1 ? "bad" : "good") + kRow("Too late", M.stuck ? "nearly all" : pc(M.late), M.stuck ? "bad" : "good")],
    dead: (c, M) => ["The memory is gone", kRow("Waits for facts", c.fall ? "no" : "until it is too late", c.fall ? "good" : "bad") + kRow("Decides by", c.fall ? "the sum alone" : "nothing", c.fall ? "warm" : "bad") + kRow("Too late", pc(M.late), M.late > 0.01 ? "bad" : "good") + kRow("Thieves caught", pc(M.got), "warm") + kRow("Buyers can pay", "yes", "good")],
    ask: (c, M) => ["In doubt, ask", kRow("Sure it is you", "go on") + kRow("Not sure", c.ask ? "“type the code, please”" : "stopped", c.ask ? "good" : "bad") + kRow("Honest and asked", pc(M.asked), M.asked > 0.06 ? "warm" : "") + kRow("Honest and stopped", pc(M.stop), M.stop > 0.02 ? "bad" : "good") + kRow("Thieves caught", pc(M.got), "good")],
    cut: (c, M) => ["How strict?", kBars([[1, "Lenient"], [2, "Middle"], [3, "Strict"]].map(([k, t]) => {
      const J = judge({ facts: 1, fresh: 1, model: 1, cut: k, ask: 0 });
      return [t, J.got, `${pc(J.got)}, ${pc(J.stop)} wrong`, J.stop > 0.05 ? "bad" : "", c.cut === k];
    })) + kRow("Of 10,000 honest", kN(judge({ facts: 1, fresh: 1, model: 1, cut: c.cut, ask: 0 }).stop * 1e4) + " doubted")],
    sum: (c, M) => ["The whole design", kRow("Payments", kN(c.rps) + "/s") + kRow("Slowest 1%", kMs(M.p99), M.p99 < LIMIT ? "good" : "bad") + kRow("Thieves caught", pc(M.got), "good") + kRow("Asked for a code", pc(M.asked)) + kRow("Stopped for nothing", pc(M.stop), "good") + kRow("Check busy", kPct(M.u), "good")]
  };
  SD_LIVE["fraud-check"] = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    slow: 7,
    thin,
    legend: [["ask", "what is known?"], ["fail", "no"], ["wait", "too late, unchecked"], ["cdc", "counted along"]],
    warm: () => 400,
    cards: (c, M) => [{ k: "rps", t: "Payments", v: c.rps, fmt: (v) => kN(v) + "/s", tone: "" }, { k: "tail", t: "Slowest 1%", v: M.stuck ? NaN : M.p99, fmt: (v) => isNaN(v) ? "no answer" : kMs(v), tone: M.stuck || M.p99 > LIMIT ? "bad" : "good" }, { k: "got", t: "Thieves caught", v: M.got, fmt: pc, tone: M.got > 0.7 ? "good" : M.got > 0.4 ? "warm" : "bad" }, { k: "stop", t: "Stopped for nothing", v: M.stop, fmt: pc, tone: M.stop > 0.02 ? "bad" : "good" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Payments", (v) => kN(v) + "/s"], ["facts", "About the card", (v) => v ? FACTS + " facts" : "nothing"], ["batch", "Facts asked", (v) => v ? "in one go" : "one by one"], ["fresh", "Counted", (v) => v ? "with each payment" : "once a night"], ["model", "The facts are", (v) => v ? "weighed together" : "one rule each"], ["n", "Cores", kN], ["ask", "In doubt", (v) => v ? "ask for a code" : "stop"], ["cut", "How strict", (v) => ["", "lenient", "middle", "strict"][v]], ["dead", "The memory", (v) => v ? "is gone" : "works"], ["fall", "Without facts", (v) => v ? "the sum decides" : "wait"]], [["Thieves caught", (M) => M.got, pc, false], ["Stopped for nothing", (M) => M.stop, pc, true], ["Slowest 1%", (M) => M.stuck ? null : M.p99, kMs, true], ["Too late", (M) => M.late, pc, true], ["Check busy", (M) => M.u, kPct, true]]),
    operate: {
      start: { rps: 500 },
      rps: [100, 2e4],
      rate: "Payments",
      panels: [["time", "The time"], ["model", "The facts"], ["cut", "How strict"], ["busy", "The cores"]],
      segs: [{ k: "n", t: "Cores", o: [[32, "32"], [64, "64"], [96, "96"]] }, { k: "facts", t: "About the card", o: [[0, "Nothing"], [1, "Look it up"]] }, { k: "batch", t: "Facts asked", when: (S) => !!S.facts, o: [[0, "One by one"], [1, "In one go"]] }, { k: "fresh", t: "Counted", when: (S) => !!S.facts, o: [[0, "Once a night"], [1, "Each payment"]] }, { k: "model", t: "The facts are", o: [[0, "One rule each"], [1, "Weighed"]] }, { k: "cut", t: "How strict", o: [[1, "Lenient"], [2, "Middle"], [3, "Strict"]] }, { k: "ask", t: "In doubt", o: [[0, "Stop"], [1, "Ask for a code"]] }],
      why(c, M) {
        if (M.stuck) return `${kN(c.rps)} payments need **${Math.round(c.rps * CHECK / 1e3)} cores**, and there are ${c.n}. Hardly any answer comes in time, so everything goes through unchecked.`;
        if (M.late > 0.05) return `The shop waits ${LIMIT} ms. **${pc(M.late)}** of the answers come later, and those payments go through unchecked. ${c.batch ? "" : `${FACTS} questions one after the other take too long.`}`;
        if (!c.facts) return `The check sees only the sum. It catches **${pc(M.got)}** of the thieves and stops ${pc(M.stop)} of the honest buyers.`;
        if (M.stop > 0.02) return `**${pc(M.stop)} of honest buyers** stand at the till and hear no. That is many more people than there are thieves.`;
        return `**${pc(M.got)}** of the thieves are caught, ${pc(M.stop)} of the honest are stopped, and the slowest 1% of answers take ${kMs(M.p99)}.`;
      },
      goals: [
        { text: "Catch at least **60%** of the thieves, in time.", test: (c, M) => !M.stuck && M.late < 0.01 && M.got >= 0.6, win: "Look up what is known, and ask for all of it in one go." },
        { text: "Do it with **20,000 payments** a second.", test: (c, M) => c.rps >= 19600 && !M.stuck && M.late < 0.01 && M.got >= 0.6, win: "Three milliseconds each: sixty cores of work, and some to spare." },
        { text: "Catch **80%**, and stop fewer than 1 in 200 honest buyers.", test: (c, M) => c.rps >= 19600 && !M.stuck && M.late < 0.01 && M.got >= 0.8 && M.stop < 5e-3, win: "Weigh everything, and when in doubt ask instead of saying no." }
      ]
    }
  };
}
