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
} from "./c.SGZOBP2X.js";
import "./c.FO75J3R7.js";
import "./c.ZWKLZMO6.js";
import {
  SD_PROBLEMS
} from "./c.7WWQHWH3.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_PROBLEMS.heavy.20.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_PROBLEMS, { "payments": { "walk": { "req": { "intro": "This is the charge API of a card payment service. Everything revolves around money being right: never charge twice, never lose a payment, account for every cent. Ask how the shop learns the result.", "questions": [{ "q": "Do we talk to banks directly?", "a": "Through card networks and processors; treat them as one slow, sometimes failing service." }, { "q": "How does the shop learn the result?", "a": "From the API response, and from a webhook for anything later (refunds, disputes)." }, { "q": "What if the shop retries?", "a": "It must be safe: the same request must not charge twice." }, { "q": "Refunds?", "a": "Yes, full and partial." }, { "q": "Scale?", "a": "About 10,000 payments a second at peak." }], "functional": ["Shops can create a payment to charge a customer's card.", "Shops can refund a payment.", "Shops are notified of the result by webhook."], "nfr": [{ "need": "Never charge twice", "target": "Zero duplicate charges", "drives": "Idempotency keys stored with the payment; retries return the first result." }, { "need": "Never lose a payment", "target": "Every attempt recorded before calling the bank", "drives": "Payment row written as `pending` first; a recovery job resolves anything stuck." }, { "need": "Every cent accounted for", "target": "Ledger always balances", "drives": "Double-entry ledger: every movement is two lines that sum to zero; append-only." }, { "need": "Reliable webhooks", "target": "The shop eventually hears every result", "drives": "Webhook queue with retries and backoff for days; signed payloads." }, { "need": "Truth with the bank", "target": "Our records match the network's", "drives": "Daily reconciliation against settlement files." }], "out": ["Fraud scoring, beyond a mention.", "Payouts to shops' bank accounts.", "Storing raw card numbers (we use a vault and tokens)."], "capacity": [{ "q": "How many payments a day?", "calc": "10,000 a second at peak; average perhaps 2,000.\n2,000 × 86,400 ≈ 170 million payments a day.", "result": "About 170 million payments a day." }, { "q": "How many ledger lines?", "calc": "Each payment: at least 2 lines (customer to merchant, fee to us) = 4 entries with double-entry.\n170 M × 4 ≈ 700 million lines a day.", "result": "About 700 million ledger lines a day: append-only, sharded by account." }, { "q": "How long does a charge take?", "calc": "Network round trip to the card network ≈ 300 ms, sometimes seconds.\nOur own work ≈ 20 ms.", "result": "Our servers mostly wait; use asynchronous I/O and many concurrent calls." }, { "q": "How many webhooks?", "calc": "About 2 per payment (created, succeeded) = 340 M a day ≈ 4,000 a second.\nShops' servers fail often, so retries add maybe 20%.", "result": "About 5,000 webhook sends a second, retried for up to 3 days." }], "numbers": ["The volume is moderate; the bar for correctness is extreme.", "Calls to the bank are slow and can time out with an unknown result, which drives the whole design."] }, "entities": [{ "name": "Payment", "field": [{ "name": "id", "type": "text, primary key", "note": "`pay_…`." }, { "name": "merchant_id", "type": "bigint", "note": "" }, { "name": "idempotency_key", "type": "text, unique with merchant_id", "note": "The shop's key; repeats return this payment." }, { "name": "amount, currency", "type": "bigint (minor units), text", "note": "Store cents as integers: never floating point." }, { "name": "status", "type": "enum: pending, succeeded, failed, unknown, refunded", "note": "`unknown` when the bank timed out; resolved by a recovery job." }, { "name": "card_token", "type": "text", "note": "A token from the card vault, never the card number." }, { "name": "network_ref", "type": "text, nullable", "note": "The card network's ID, used for reconciliation." }] }, { "name": "Ledger entry", "why": "Append-only. Every money movement is two or more entries that sum to zero.", "field": [{ "name": "id", "type": "bigint", "note": "" }, { "name": "payment_id", "type": "text", "note": "" }, { "name": "account", "type": "text", "note": "`customer_funds`, `merchant:42`, `fees`." }, { "name": "amount", "type": "bigint, signed", "note": "Debits negative, credits positive." }, { "name": "created_at", "type": "timestamp", "note": "" }] }, { "name": "Webhook delivery", "field": [{ "name": "id", "type": "bigint", "note": "" }, { "name": "merchant_id, event", "type": "bigint, text", "note": "`payment.succeeded`." }, { "name": "attempts, next_try_at", "type": "int, timestamp", "note": "Backoff up to 3 days." }, { "name": "status", "type": "enum: pending, delivered, failed", "note": "" }] }], "store": { "pick": "PostgreSQL (sharded by merchant) for payments and the ledger, with synchronous replicas; a durable queue for webhooks", "why": "Money needs ACID transactions, unique constraints for idempotency, and no data loss on failover, so synchronous replication.", "code": "-- one payment = balanced entries\nINSERT INTO ledger (payment_id, account, amount) VALUES\n  ('pay_9', 'customer_funds', -10000),\n  ('pay_9', 'merchant:42',     9710),\n  ('pay_9', 'fees',             290);\n-- SUM(amount) WHERE payment_id = 'pay_9'  must be 0" }, "api": [{ "method": "POST", "path": "/v1/payments", "auth": "The shop's secret API key. `Idempotency-Key` header required.", "body": '{ "amount": 10000, "currency": "usd", "card_token": "tok_visa_4242", "description": "Order 881" }', "returns": "201 Created", "response": '{ "id": "pay_9", "status": "succeeded", "amount": 10000, "currency": "usd" }', "errors": [{ "code": "402", "when": "Card declined; the response says why." }, { "code": "409", "when": "Same idempotency key with a different body." }], "note": "If the bank does not answer in time we return **202** with status `unknown`; a webhook tells the final result once we have checked with the network." }, { "method": "POST", "path": "/v1/payments/{id}/refunds", "auth": "The shop's secret API key. `Idempotency-Key` header.", "body": '{ "amount": 2500 }', "returns": "201 Created", "response": '{ "id": "re_3", "status": "pending" }', "errors": [{ "code": "400", "when": "More than the remaining refundable amount." }] }, { "method": "POST", "path": "(our call to the shop) https://shop.example.com/webhooks", "body": '{ "type": "payment.succeeded", "data": { "id": "pay_9" } }\nStripe-Signature: t=1764620103,v1=5257a8…', "returns": "Any 2xx from the shop", "note": "Retried with backoff until a 2xx, for up to 3 days. The signature lets the shop check it came from us." }], "hld": [{ "title": "Record, then charge", "text": ["The **payment service** saves the payment and idempotency key, calls the **card network**, then records the result in the **ledger**."], "sim": "charge" }, { "title": "Idempotent retries", "text": ["Repeated requests with the same key return the saved result instead of charging again."], "sim": "retry" }, { "title": "Reliable webhooks and reconciliation", "text": ["The **webhook sender** retries until the shop acknowledges. A daily **reconciliation** job checks our ledger against the processor's records."], "sim": "webhook" }], "deep": [{ "q": "How do you avoid charging twice?", "option": [{ "grade": "Weak", "name": "Ask shops not to retry", "text": "Networks fail; shops must retry, or they lose sales." }, { "grade": "Strong", "name": "Idempotency keys with saved responses", "text": "Store each key with its result in the same transaction as the payment. A repeat returns the saved result; a repeat while the first is still running waits or gets `in progress`.", "sim": "retry" }] }, { "q": "How do you keep money correct?", "option": [{ "grade": "Weak", "name": "Update a balance column", "text": "If a bug or crash skips one update, money silently appears or vanishes, with no trail." }, { "grade": "Strong", "name": "Double-entry, append-only ledger", "text": "Every movement is a set of entries summing to zero. Balances are derived; nothing is edited, only corrected with new entries. Daily reconciliation with the processor catches gaps.", "sim": "charge" }] }, { "q": "What if we crash after the bank approves but before we save the result?", "option": [{ "grade": "Strong", "name": "Recover from the payment state", "text": "The payment is stuck in `processing`. A recovery job asks the processor about it using our reference, and finishes or reverses it." }] }], "tradeoffs": [{ "choice": "Retries", "pick": "Idempotency keys on every write", "over": "Asking shops not to retry", "why": "Networks fail between shop and us, and between us and the bank. Keys make every retry safe, which is the only way to guarantee no double charges." }, { "choice": "Accounting", "pick": "Double-entry, append-only ledger", "over": "Updating balance columns", "why": "Every cent has a source and a destination, history is never rewritten, and errors show up as imbalances. Balances are computed or cached from the ledger." }, { "choice": "Bank timeouts", "pick": "Mark `unknown`, resolve later by asking the network", "over": "Retry the charge", "why": "A timeout may mean the charge went through. Retrying could charge twice; checking status by our reference is safe." }], "say": { "lines": ["Correctness is the main goal: I will design for networks failing at every step.", "Each payment is saved first, charged with our reference, recorded in a double-entry ledger, and reported by retried webhooks."], "traps": ["Not having idempotency keys.", "Editing balances instead of keeping a ledger.", "Calling the bank before recording the payment.", "Treating webhooks as exactly-once."], "follow": [{ "q": "How do refunds work in the ledger?", "a": "A refund is new entries in the other direction (bookshop -$40, Eva +$40), linked to the original payment. Nothing is deleted." }, { "q": "How do you keep card numbers safe?", "a": "Card numbers go into a separate, locked-down vault that returns a token; everything else only ever sees the token." }], "strong": [{ "weak": "We make sure payments are not duplicated.", "strong": "Every POST requires an idempotency key, stored with a unique constraint alongside the payment. A retry with the same key returns the original result, so a shop can safely retry after a timeout." }, { "weak": "We store each merchant's balance.", "strong": "Money moves as balanced double-entry lines in an append-only ledger; a payment of $100 is three lines summing to zero. Nightly reconciliation compares our ledger with the network's settlement file." }] } }, "sim": [{ "id": "live", "title": "Payments, live", "live": "payments", "intro": "A shop sells a lamp for $40 and wants the money from the buyer's card. The bank moves it, and that takes a moment. In that moment a line can break or a server can die, and then somebody has paid twice, or nobody knows if they have paid at all.", "outro": "A number for each payment, written down before and after, a book with two sides, and a check at night. Now operate it.", "step": [{ "from": "shop", "to": "api", "msg": "A lamp", "kind": "how it works", "t": "Ask the bank, write it down, say yes", "say": 'The shop asks for $40 from a card. You ask **the bank**, which takes about 300 ms. You write "paid" into your book and tell the shop. It packs the lamp.', "idea": "Three parties must believe the same thing in the end.", "panel": "one" }, { "from": "shop", "to": "api", "msg": "No answer", "kind": "problem", "t": "The money moved, the answer did not arrive", "say": 'The bank has moved the money, your book says "paid", and then **the line breaks**. The shop hears nothing. Should it send the lamp? One in a hundred ends like this, and the shop has to guess.', "idea": "No answer does not mean no.", "panel": "open" }, { "from": "shop", "to": "api", "msg": "Ask again", "kind": "impact", "t": "It asks again, and the buyer pays twice", "say": "So the shop simply **asks again**. If the first time had not worked, that is right. But if only the answer was lost, the bank moves $40 a second time. About eleven in a thousand buyers pay twice.", "idea": "Trying again is only harmless if doing it twice is harmless.", "set": { "again": 1 }, "panel": "twice" }, { "from": "shop", "to": "api", "msg": "A number", "kind": "solution", "t": "A number makes it one payment", "say": "The shop gives each payment **a number** and sends the same one when it asks again. You remember each number with its answer. A number you know gets the old answer, and the bank is not asked.", "idea": "Ask as often as you like. It happens once.", "set": { "key": 1 }, "panel": "twice" }, { "from": "shop", "to": "api", "msg": "In between", "kind": "problem", "t": "We die after the bank has paid", "say": "Your server dies in the worst moment: the bank has paid, and **your book is empty**. When it is back, it knows nothing. One in a thousand is little, but it is other people's money.", "idea": "There is always a moment between doing and noting it down.", "panel": "first" }, { "from": "shop", "to": "api", "msg": "Before", "kind": "solution", "t": "Write down what you are about to do", "say": 'Write **"about to ask for 7781"** into the book, then ask the bank, then write the result. After a crash you find what is still open and ask the bank what became of it. Nothing is ever without a trace.', "idea": "Leave a note before you step into the dark.", "set": { "first": 1 }, "panel": "first" }, { "from": "shop", "to": "api", "msg": "Two sides", "kind": "insight", "t": "Every sum is written twice", "say": "Money never appears or vanishes. It **goes from somewhere to somewhere**. So each payment is written on both sides, and together they are always zero. Lines are never changed. A refund is a new one.", "idea": "If it does not add up to zero, you know it the same second.", "set": { "both": 1 }, "panel": "both" }, { "from": "shop", "to": "api", "msg": "A slow bank", "kind": "problem", "t": "One slow bank stops everything", "say": "One bank answers after **eight seconds**. With 2,000 payments a second, 16,000 of them wait at the same time, and there are 9,000 places. Now cards of other banks do not work either.", "idea": "Waiting politely can bring down the house.", "set": { "rps": 2e3, "n": 6, "slow": 1 }, "panel": "slow" }, { "from": "shop", "to": "api", "msg": "Leave it alone", "kind": "solution", "t": 'Say "try later" at once', "say": 'If a bank fails to answer again and again, you **stop asking** it for half a minute. Its customers hear "try later" at once. All others pay as usual. After the pause you try with one, and if it works, you open again.', "idea": "A quick no protects every other yes.", "set": { "cut": 1 }, "panel": "slow" }, { "from": "shop", "to": "api", "msg": "Tell the shop", "kind": "solution", "t": "Tell the shop until it says yes", "say": `A phone switches off, a page is closed. So you **call the shop's server** and say "7781 is paid", and again until it says yes. That message is written together with the payment, so neither exists without the other.`, "idea": "Do not rely on somebody listening at the right moment.", "set": { "slow": 0, "cut": 0, "tell": 1 }, "panel": "tell" }, { "from": "shop", "to": "api", "msg": "At night", "kind": "trade-off", "t": "Hold both books side by side", "say": "Every night the bank sends **its list**. Yours is laid beside it, line by line. Out of 170 million a few thousand do not match, and people look at them. It costs hours, and it finds the mistakes that no program had thought of.", "idea": "Trust your system, and check it all the same.", "set": { "check": 1 }, "panel": "check" }, { "from": "shop", "to": "api", "msg": "All together", "kind": "complete design", "t": "The complete design", "say": "A number makes many questions one payment. A note before and after survives a crash. The book has two sides, a slow bank is left alone, shops are told until they know, and at night all of it is checked.", "idea": 'With money, "nearly always right" is another word for wrong.', "panel": "sum" }] }, { "id": "charge", "title": "Charge a card", "intro": "A bookshop charges Eva $40 for an order.", "outro": "The payment moved through clear states, the ledger got a balanced pair of entries, and the shop learned the result by webhook as well as in the reply.", "data": { "ledger": "eva: … | bookshop: $1,200" }, "step": [{ "from": "shop", "to": "api", "msg": "POST /payments (key ord-41)", "talk": "Charge Eva's card $40 for order 41. My key is ord-41.", "say": "The shop sends an idempotency key it made up, unique to this order.", "code": 'POST /payments\nIdempotency-Key: ord-41\n{ "amount": 4000, "currency": "usd", "card": "tok_eva" }' }, { "from": "api", "to": "db", "msg": "save key ord-41; payment p9 created", "talk": "Noting ord-41, and payment p9 in state `created`.", "say": "Before touching the card, we store the key and the payment.", "data": { "db": "ord-41 → p9\np9: created" }, "ask": { "q": "Why save the payment before asking the bank?", "options": ["So if we crash mid-call we know p9 exists and can check on it", "Because the bank requires it"], "answer": 0, "why": "Write first, then act. Otherwise a crash could leave a real charge we have no record of." } }, { "from": "api", "to": "bank", "msg": "authorise $40", "talk": "Card network, can Eva pay $40?", "say": "Sent to the processor with our payment ID p9 as its reference." }, { "from": "bank", "to": "api", "msg": "approved", "talk": "Approved.", "say": "The bank reserves the money." }, { "from": "api", "to": "ledger", "msg": "debit eva $40 / credit bookshop $40", "talk": "Writing two entries: Eva -$40, bookshop +$40.", "say": "Double entry: every movement has two sides that add to zero, so money can never appear or vanish.", "data": { "ledger": "eva: -$40 | bookshop: $1,240" } }, { "from": "api", "to": "db", "msg": "p9: succeeded", "talk": "p9 succeeded.", "say": "State and saved response updated.", "data": { "db": "ord-41 → p9\np9: succeeded" } }, { "from": "api", "to": "shop", "msg": "200 p9 succeeded", "talk": "Done. Payment p9 succeeded.", "say": "The direct reply." }, { "from": "api", "to": "hooks", "msg": "event payment.succeeded p9", "talk": "Tell the bookshop about p9.", "say": "A webhook event is queued too." }, { "from": "hooks", "to": "shop", "msg": "POST /webhook", "talk": "Bookshop: payment p9 succeeded.", "say": "The shop ships the book when it hears this." }] }, { "id": "retry", "title": "The shop's request times out", "intro": "The bookshop sends the charge, but its network drops before our reply arrives. It does not know if Eva was charged, so it retries.", "outro": "The second request carried the same key, so we replied with the saved result. Eva was charged exactly once.", "data": { "db": "ord-41 → p9\np9: succeeded" }, "step": [{ "from": "shop", "to": "api", "msg": "POST /payments (key ord-41) again", "talk": "Did that work? Sending it again: order 41, key ord-41.", "say": "Retrying is the right thing for the shop to do, because it cannot tell what happened." }, { "from": "api", "to": "db", "msg": "key ord-41?", "talk": "Have I seen ord-41?", "say": "The first thing we do is look up the key." }, { "from": "db", "to": "api", "msg": "yes → p9 succeeded", "talk": "Yes: payment p9, already succeeded.", "say": "The stored response is found.", "ask": { "q": "What should the payment service do now?", "options": ["Charge the card again", "Return the saved result for p9 without charging", "Return an error"], "answer": 1, "why": "That is idempotency: the same request with the same key always gives the same result, and only one charge." } }, { "from": "api", "to": "shop", "msg": "200 p9 succeeded (replayed)", "talk": "That already went through: p9 succeeded.", "say": "Same answer as the first time, no second charge." }] }, { "id": "webhook", "title": "Webhook delivery fails", "intro": "The bookshop's server is down for maintenance when our webhook for p9 is sent.", "outro": "The webhook was retried until the shop answered. Because shops may receive an event twice, each event has an ID they can ignore if seen.", "data": { "hooks": "p9 succeeded: pending" }, "step": [{ "from": "hooks", "to": "shop", "msg": "POST /webhook (evt_51)", "talk": "Bookshop, p9 succeeded!", "say": "The first attempt..." }, { "from": "shop", "to": "hooks", "msg": "503", "talk": "(down for maintenance)", "say": "...fails." }, { "from": "hooks", "to": "hooks", "msg": "retry in 1 min, 5 min, 30 min…", "talk": "I will try again in a minute, then less often, for up to 3 days.", "say": "Exponential backoff.", "data": { "hooks": "evt_51: attempt 2 in 1 min" }, "ask": { "q": "The shop might get evt_51 twice if its reply is lost. How should it cope?", "options": ["It cannot", "Remember processed event IDs and skip repeats"], "answer": 1, "why": "Webhooks are at-least-once. Receivers deduplicate by event ID, just as we deduplicate by idempotency key." }, "wait": "1 minute, then longer" }, { "from": "hooks", "to": "shop", "msg": "POST /webhook (evt_51)", "talk": "Trying again: p9 succeeded.", "say": "A later attempt." }, { "from": "shop", "to": "hooks", "msg": "200", "talk": "Got it, thanks.", "say": "Delivered.", "data": { "hooks": "evt_51: delivered" } }] }, { "id": "unknown", "title": "The card network times out", "intro": "We send a charge to the card network and the connection times out. Did the customer's card get charged or not? We genuinely do not know.", "outro": "We never charged twice and never guessed. The payment stayed 'pending' until reconciliation asked the network what really happened, then it was settled and the shop was told.", "data": { "db": "pay_42: created", "ledger": "(nothing)" }, "step": [{ "from": "api", "to": "bank", "msg": "charge pay_42 (idempotency key)", "talk": "Charge 30 € to this card.", "say": "The charge is sent with our payment id as the idempotency key." }, { "from": "bank", "to": "bank", "msg": "timeout", "talk": "…", "say": "The **card network** does not answer within 10 seconds.", "down": ["bank"] }, { "from": "api", "to": "db", "msg": "pay_42: pending (unknown)", "talk": "Outcome unknown.", "say": "We record that we do **not know**.", "data": { "db": "pay_42: pending" }, "ask": { "q": "What must the payment service NOT do now?", "options": ["Send a new charge with a new key, because the first may have succeeded", "Record the state", "Tell the shop it is pending"], "answer": 0, "why": "A blind retry with a fresh key can charge the customer twice. Unknown is a real state." } }, { "from": "api", "to": "shop", "msg": "202 pending", "talk": "Pending. We'll confirm shortly.", "say": "The shop is told honestly and shows 'processing'." }, { "from": "recon", "to": "bank", "msg": "status of pay_42?", "talk": "What happened to pay_42?", "say": "A minute later, **reconciliation** asks the network about pending payments.", "up": ["bank"] }, { "from": "bank", "to": "api", "msg": "pay_42: approved", "talk": "It went through.", "say": "The charge had succeeded." }, { "from": "api", "to": "ledger", "msg": "debit card, credit shop", "talk": "Recording the money movement.", "say": "Now the ledger records it.", "data": { "ledger": "pay_42: 30 € settled", "db": "pay_42: succeeded" } }, { "from": "hooks", "to": "shop", "msg": "payment.succeeded pay_42", "talk": "pay_42 succeeded.", "say": "The shop's webhook confirms the order." }] }], "arch": { "solves": "The payment service **records the payment first**, then charges the card network, then writes the ledger; an **idempotency key** makes retries safe, webhooks tell the shop the result with retries, and reconciliation checks our records against the bank's every day.", "takeaways": ["**Idempotency keys** are the core answer to “never charge twice”.", "Record intent before calling the bank, so every outcome can be recovered.", "Money lives in an **append-only double-entry ledger**.", "Webhooks are retried, and reconciliation catches anything the online path missed."], "risk": [{ "node": "bank", "kind": "bottleneck", "what": "The card network is the slowest step and is outside our control.", "then": "Set timeouts, keep payment status as pending while waiting, and never retry blindly without the idempotency key." }, { "node": "ledger", "kind": "bottleneck", "what": "Every payment writes balanced ledger entries, which must never be wrong.", "then": "Use append-only, double-entry rows in a strongly consistent database." }, { "node": "api", "kind": "failure", "what": "We crash after the bank approves but before saving the result.", "then": "The payment was recorded first as pending; reconciliation (or a status query to the bank) finds the approval and completes it." }, { "node": "hooks", "kind": "failure", "what": "The shop's webhook endpoint is down.", "then": "Retry with exponential backoff for days, and let the shop fetch payment status by API as well." }] }, "play": { "intro": "You run a payment service that online shops call to charge cards. Shops send charges; we save each payment, ask the card network (slow), write the ledger, and tell the shop by webhook. Push the traffic as Black Friday starts.", "rps": 1e3, "flow": [{ "name": "Charge the card", "share": 0.35, "path": ["shop", "api", "bank"] }, { "name": "Save the payment", "share": 0.3, "path": ["shop", "api", "db"] }, { "name": "Write the ledger", "share": 0.25, "path": ["shop", "api", "ledger"] }, { "name": "Send the webhook", "share": 0.1, "path": ["api", "hooks", "shop"] }], "node": [{ "id": "api", "n": 2, "cap": 2e3, "ms": 3 }, { "id": "db", "n": 1, "cap": 3e3, "ms": 6 }, { "id": "ledger", "n": 1, "cap": 3e3, "ms": 6 }, { "id": "hooks", "n": 1, "cap": 1e3, "ms": 10 }, { "id": "bank", "ms": 300 }], "goal": [{ "text": "Handle **5,000** requests a second with p95 under **600 ms**.", "rps": 5e3, "p95": 600, "err": 1 }, { "text": "Push the **ledger** past 100%.", "overload": "ledger", "hold": 2, "win": "Every payment writes at least two ledger lines. Shard the ledger by merchant, and keep each write a small append." }, { "text": "Black Friday: **25,000** a second with under **1%** errors.", "rps": 25e3, "err": 1, "win": "A failed payment is a lost sale and an angry shop: payments get generous headroom." }, { "text": "At **10,000** a second, **kill a server** and keep errors under **1%**.", "rps": 1e4, "killed": true, "err": 1 }] } } });

// src/js/14-payments.js
{
  let run = function(c, n, seed, keep = true) {
    const z = keep ? thin(c) : 1;
    let S;
    return kPlay({
      n,
      rate: c.rps / z,
      seed,
      keep,
      look: 90,
      setup(s) {
        S = s.st("app", Math.max(2, Math.round(PLACES * c.n / z)));
        if (keep && c.check) {
          const go = () => {
            if (!s.on()) return;
            s.side(function* () {
              yield ["go", "chk", "book", 170, "ask"];
              yield ["back", "chk", "book", 170, "ask"];
            });
            s.at(s.t + 1100, go);
          };
          go();
        }
      },
      *make(r, s) {
        yield ["go", "u", "app", RTT / 2];
        yield ["take", S, "u"];
        if (c.key) {
          yield ["go", "app", "key", 1, "ask"];
          yield ["back", "app", "key", 1, "ask"];
        }
        if (c.first) {
          yield ["go", "app", "book", 1, "up"];
          yield 6;
        }
        const fail = c.slow && c.cut;
        if (!fail) {
          yield ["go", "app", "bank", 20, "cdc"];
          yield c.slow ? 8e3 : BANK - 60 + s.exp(20);
          yield ["back", "app", "bank", 20, "cdc"];
        } else yield 2;
        yield ["go", "app", "book", 1, "up"];
        yield 6;
        s.free(S);
        const lost = keep && s.R() < 0.06;
        yield ["back", "u", "app", RTT / 2, lost ? "fail" : "res"];
        if (lost && c.again) s.side(function* () {
          yield 260;
          yield ["go", "u", "app", 120, "wait"];
          if (c.key) {
            yield ["go", "app", "key", 100, "ask"];
            yield ["back", "app", "key", 100, "ask"];
          } else {
            yield ["go", "app", "bank", 120, "fail"];
            yield ["back", "app", "bank", 120, "fail"];
          }
          yield ["back", "u", "app", 120];
        });
        if (c.tell) s.side(function* () {
          yield 200;
          yield ["go", "book", "tell", 130, "up"];
          yield ["back", "u", "tell", 200, "up"];
        });
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "app", "A shop", ...kAt(0, 0), { tag: "" })], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c);
    N.push(kPart("app", "web", "Payments", ...kAt(3.7, 0), Object.assign({ n: Math.min(4, c.n) }, c.slow || M.use > 0.5 ? kLoad(M.use) : { tag: "" })), kPart("bank", "ext", "The bank", ...kAt(8, -0.4), c.slow ? { tag: tight ? "" : "Answers in 8 s", state: "warm" } : { tag: "" }), kPart("book", "sql", c.both ? tight ? "Book" : "Book, two sides" : "Our book", ...kAt(6.8, 2.3), { low: 1, tag: "" }));
    E.push(["u", "app"], ["app", "bank"], ["app", "book"]);
    if (c.key && !(tight && c.slow)) {
      N.push(kPart("key", "cache", tight ? "Numbers" : "Known numbers", ...kAt(4, -2.6), { small: 1, tag: "" }));
      E.push(["app", "key"]);
    }
    if (c.tell) {
      N.push(kPart("tell", "queue", tight ? "News" : "News for shops", ...kAt(2, 2.7), { low: 1, small: 1, tag: "" }));
      E.push(["book", "tell"], ["u", "tell"]);
    }
    if (c.check) {
      N.push(kPart("chk", "cron", "Night check", ...kAt(10.2, 1.8), { low: 1, small: 1, tag: "" }));
      E.push(["chk", "book"]);
    }
    return { nodes: N, edges: E };
  };
  const RTT = 60, BANK = 300, PLACES = 1500, LOSS = 0.01, PRICE = 40;
  const base = { rps: 50, again: 0, key: 0, first: 0, both: 0, tell: 0, check: 0, n: 1, slow: 0, cut: 0 };
  const wrong = kKeep(({ again, key, first, check }) => {
    const R = kRand(17), n = 2e4;
    let twice = 0, open = 0, blind = 0;
    for (let i = 0; i < n; i++) {
      let moved = 0, sure = false, noted = false;
      for (let k = 0; k < (again ? 5 : 1) && !sure; k++) {
        if (R() < LOSS) continue;
        const did = key && moved;
        if (!did) moved++;
        const dies = R() < 2e-3;
        if (!dies) noted = true;
        if (!dies && R() >= LOSS) sure = true;
        if (dies && R() < 0.5) break;
      }
      if (moved > 1) twice++;
      if (moved && !sure && !again) open++;
      if (moved && !noted && !first && !check) blind++;
      if (!moved) open++;
    }
    return { twice: twice / n, open: open / n, blind: blind / n };
  });
  const load = (c) => {
    const hold = (c.slow ? c.cut ? 0.3 : 8 : BANK / 1e3) + 0.02, use = c.rps * hold / (PLACES * c.n), X = wrong({ again: c.again, key: c.key, first: c.first, check: c.check });
    return Object.assign({ hold, use, money: X.twice * c.rps * 86400 * PRICE }, X);
  };
  const thin = (c) => Math.max(1, Math.round(c.rps / 30));
  const solve = kKeep((c) => {
    const L = load(c), o = Object.assign(L, { busy: L.use });
    if (L.use >= 1) return Object.assign(o, { stuck: true, come: c.rps, out: PLACES * c.n / L.hold, bad: 0 });
    const q = kStats(run(c, 4e3, 7, false), c.rps);
    return Object.assign(o, { p50: q.p50, p99: q.p99, bad: 0 });
  });
  const eur = (v) => v >= 1e6 ? "$" + (v / 1e6).toFixed(1) + " million" : "$" + kN(v), of = (v) => v < 5e-5 ? "none" : v < 1e-3 ? Math.round(v * 1e4) + " in 10,000" : Math.round(v * 1e3) + " in 1,000";
  const like = (c, o) => wrong(Object.assign({ again: c.again, key: c.key, first: c.first, check: c.check }, o));
  const PANELS = {
    one: (c, M) => ["A lamp for $40", kRow("1 The shop asks", "$40, this card") + kRow("2 The bank moves it", "≈ 300 ms") + kRow("3 Our book", "“paid”") + kRow("4 The shop hears", "after " + kMs(M.p50)) + kRow("Payments", kN(c.rps) + "/s")],
    open: (c, M) => ["The answer got lost", kRow("The bank", "has moved $40", "warm") + kRow("Our book", "says “paid”") + kRow("The shop", "has heard nothing", "bad") + kRow("So it", c.again ? "asks again" : "does not know", c.again ? "warm" : "bad") + kRow("Happens to", "1 in 100") + kRow("Unclear for ever", of(M.open), M.open > 1e-3 ? "bad" : "good")],
    twice: (c, M) => ["Asking again", kBars([["No number", like(c, { again: 1, key: 0 }).twice, of(like(c, { again: 1, key: 0 }).twice), "bad", !c.key], ["A number", like(c, { again: 1, key: 1 }).twice, "none", "good", !!c.key]]) + kRow("Paid twice", c.key ? "nobody" : eur(M.money) + " a day", c.key ? "good" : "bad") + kRow("Number", "7781, from the shop") + kRow("Seen before?", c.key ? "old answer again" : "nobody looks", c.key ? "good" : "bad")],
    first: (c, M) => ["We die right after the bank", kRow("Bank", "has moved $40") + kRow("Our book", c.first ? "“about to ask”" : "empty", c.first ? "warm" : "bad") + kRow("We come back", c.first ? "see it is open" : "know nothing", c.first ? "good" : "bad") + kRow("Then we ask", c.first ? "“what of 7781?”" : "nobody", c.first ? "good" : "bad") + kRow("Money nobody knows", of(M.blind), M.blind ? "bad" : "good")],
    both: (c, M) => ["Every sum stands twice", kRow("Buyer’s card", "− 40.00") + kRow("The shop", "+ 38.80") + kRow("Our fee", "+ 1.20") + kRow("Together", "0.00", "good") + kRow("Changed", "never, only added to", "good") + kRow("A refund is", "three new lines")],
    slow: (c, M) => ["The bank is slow", kRow("It answers after", "8 s", "bad") + kRow("Payments", kN(c.rps) + "/s") + kRow("Places held", kN(Math.min(PLACES * c.n, c.rps * M.hold)) + " of " + kN(PLACES * c.n), M.use >= 1 ? "bad" : "good") + kRow("So we", c.cut ? "say “try later”" : "wait with it", c.cut ? "good" : "bad") + kRow("Others", M.use >= 1 ? "stand still as well" : "go through", M.use >= 1 ? "bad" : "good")],
    tell: (c, M) => ["How does the shop hear of it?", kRow("It waits for us", "may break off", "warm") + kRow("We tell it", "until it says yes", "good") + kRow("Written with", "the payment itself", "good") + kRow("Twice?", "same number, skipped") + kRow("Unclear for ever", "none", "good")],
    check: (c, M) => ["Our book against the bank’s", kRow("In both", kN(Math.round(c.rps * 86400 * 0.99997 / 1e3) * 1e3), "good") + kRow("Only at the bank", kN(c.rps * 86400 * 2e-5), "warm") + kRow("Only with us", kN(c.rps * 86400 * 1e-5), "warm") + kRow("Sums differ", "0", "good") + kRow("Each is", "looked at by a person")],
    sum: (c, M) => ["The whole design", kRow("Payments", kN(c.rps) + "/s") + kRow("Half done in", M.stuck ? "no limit" : kMs(M.p50), "good") + kRow("Paid twice", of(M.twice), "good") + kRow("Unclear for ever", of(M.open), "good") + kRow("Money nobody knows", of(M.blind), "good") + kRow("May break", "any server or line", "good")]
  };
  SD_LIVE.payments = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    slow: 4,
    thin,
    legend: [["cdc", "the bank"], ["up", "into our book"], ["fail", "lost, or twice"], ["ask", "seen before?"]],
    warm: (c) => c.slow && !c.cut ? 7e3 : 700,
    cards: (c, M) => [{ k: "p50", t: "Half done in", v: M.stuck ? NaN : M.p50, fmt: (v) => isFinite(v) ? kMs(v) : "no limit", tone: M.stuck || M.p50 > 2e3 ? "bad" : "" }, { k: "twice", t: "Paid twice", v: M.twice, fmt: of, tone: M.twice > 5e-5 ? "bad" : "good" }, { k: "open", t: "Nobody knows", v: c.tell ? 0 : Math.max(M.open, M.blind), fmt: of, tone: !c.tell && Math.max(M.open, M.blind) > 5e-5 ? "bad" : "good" }, { k: "busy", t: "Places taken", v: M.use, fmt: kPct, tone: M.use >= 1 ? "bad" : M.use > 0.8 ? "warm" : "good" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Payments", (v) => kN(v) + "/s"], ["again", "The shop hears nothing", (v) => v ? "and asks again" : "and gives up"], ["key", "Each payment", (v) => v ? "has a number" : "has none"], ["first", "Before asking the bank", (v) => v ? "we write it down" : "we do nothing"], ["both", "A sum is written", (v) => v ? "twice, from and to" : "once"], ["n", "Servers"], ["slow", "The bank answers after", (v) => v ? "8 s" : "0.3 s"], ["cut", "A bank that hangs", (v) => v ? "is left alone for a while" : "is waited for"], ["tell", "The shop", (v) => v ? "is told until it says yes" : "hears it once"], ["check", "At night", (v) => v ? "both books are compared" : "nothing"]], [["Half done in", (M) => M.stuck ? null : M.p50, kMs, true], ["Places taken", (M) => M.use, kPct, true], ["Paid twice", (M) => M.twice, of, true], ["Unclear for ever", (M) => M.open, of, true], ["Money nobody knows", (M) => M.blind, of, true]]),
    operate: {
      start: { rps: 2e3, n: 1, again: 1, slow: 0 },
      rps: [10, 1e4],
      rate: "Payments",
      panels: [["twice", "Paid twice"], ["first", "A crash"], ["slow", "A slow bank"], ["tell", "The shop"]],
      counts: [{ k: "n", t: "Servers", kind: "web", min: 1, max: 12, all: 1 }],
      segs: [{ k: "again", t: "The shop hears nothing", o: [[0, "Gives up"], [1, "Asks again"]] }, { k: "key", t: "Each payment", o: [[0, "No number"], [1, "Has a number"]] }, { k: "first", t: "Before asking the bank", o: [[0, "Nothing"], [1, "Write it down"]] }, { k: "slow", t: "The bank", o: [[0, "Works"], [1, "Takes 8 s"]] }, { k: "cut", t: "A bank that hangs", o: [[0, "Wait for it"], [1, "Leave it alone"]] }],
      why(c, M) {
        if (M.stuck) return c.slow ? `Each payment waits **eight seconds** for the bank and holds a place. ${kN(c.rps)} a second need ${kN(c.rps * M.hold)} places, and there are ${kN(PLACES * c.n)}. Now other banks cannot be reached either.` : `${kN(c.rps)} payments a second hold ${kN(c.rps * M.hold)} places. There are ${kN(PLACES * c.n)}, so add servers.`;
        if (M.twice > 5e-5) return `When the answer is lost, the shop asks again, and you pay again: **${of(M.twice)}**. That is ${eur(M.money)} a day taken from people who bought one lamp.`;
        if (M.open > 1e-3) return `The shop hears nothing in 1 of 100 cases and gives up. Did the buyer pay? **Nobody can say.**`;
        if (M.blind) return `Now and then a server dies after the bank has paid and before you wrote it down: **${of(M.blind)}**. Money moved, and your book is empty.`;
        return `Half of the payments are done in **${kMs(M.p50)}**. Nobody pays twice, and every cent stands in the book${c.slow ? ', though this bank gets a "try later"' : ""}.`;
      },
      goals: [
        { text: "Let the shop **ask again** without anybody paying twice.", test: (c, M) => c.again && M.twice < 5e-5 && !M.stuck, win: "The number makes two questions one payment." },
        { text: "Know about **every cent**, even when a server dies in the middle.", test: (c, M) => c.again && M.twice < 5e-5 && !M.blind && !M.stuck, win: "What you wrote down before, you can finish afterwards." },
        { text: "The bank takes **eight seconds**. Keep the others going.", test: (c, M) => c.slow && c.rps >= 1900 && !M.stuck, win: 'A quick "try later" is better than standing still together.' }
      ]
    }
  };
}
