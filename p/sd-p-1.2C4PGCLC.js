import {
  SD_LIVE,
  kAt,
  kBars,
  kDiff,
  kDots,
  kGrow,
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

// src/js/gen/design.SD_PROBLEMS.heavy.1.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_PROBLEMS, { "api-metering": { "walk": { "req": { "intro": "Metering needs two different counts. Quotas need a fast, roughly right number every second; invoices need an exact number at month end. Mixing them up gives either a slow API or wrong bills.", "questions": [{ "q": "How many calls?", "a": "About 30,000 a second on average, 100,000 at peak." }, { "q": "How exact must billing be?", "a": "Exact. Every call counted once." }, { "q": "How exact must quotas be?", "a": "Within about a second of usage; a small overshoot is acceptable." }, { "q": "How quickly do customers see usage?", "a": "Within a minute on their dashboard." }, { "q": "Can usage arrive late?", "a": "Yes, up to a couple of hours after a network problem." }], "functional": ["Count every successful call per customer, endpoint and hour.", "Refuse calls once a customer reaches their plan's limit.", "Show live usage to customers.", "Produce exact monthly totals for invoices."], "nfr": [{ "need": "Billing accuracy", "target": "Every call counted exactly once", "drives": "Unique request ids, deduplication, and totals committed with stream positions in one transaction." }, { "need": "Quota speed", "target": "Limits enforced within about 1 s, no per-call network hop", "drives": "Local counts at gateways synced to shared counters each second." }, { "need": "API latency", "target": "Metering adds under 1 ms", "drives": "Usage emitted asynchronously after the response." }, { "need": "Late data", "target": "Calls billed in the hour they happened", "drives": "Hours stay open for a grace period; later data becomes labelled adjustments." }], "out": ["Pricing plans and payment collection.", "Per-byte or per-compute metering (same design, different unit)."], "capacity": [{ "q": "How many usage events a day?", "calc": "30,000 a second × 86,400 s ≈ 2.6 billion events a day.", "result": "Too many to store row by row in a billing database; aggregate first." }, { "q": "How many ledger rows?", "calc": "50,000 customers × 20 endpoints × 24 hours ≈ 24 million hourly rows a day, most empty; about 1 million real ones.", "result": "Small after aggregation." }, { "q": "How many ids to remember for deduplication?", "calc": "2 hours × 100,000 a second × 16 bytes ≈ 11.5 GB across all aggregators.", "result": "Fits in memory or local disk, spread by customer partition." }, { "q": "How many quota syncs?", "calc": "40 gateways × 1 sync a second × active customers they served.", "result": "Thousands a second instead of 100,000." }], "numbers": ["2.6 billion events a day shrink to about a million hourly rows.", "Quota syncs once a second turn 100,000 checks into thousands.", "Two hours of request ids is about 12 GB."] }, "entities": [{ "name": "Usage event", "why": "One billable call.", "field": [{ "name": "request_id", "type": "text", "note": "Unique; made by the gateway." }, { "name": "customer_id", "type": "text", "note": "Partition key." }, { "name": "endpoint", "type": "text", "note": "" }, { "name": "at", "type": "timestamp", "note": "When the call happened." }, { "name": "units", "type": "int", "note": "Usually 1; some endpoints cost more." }] }, { "name": "Usage hour", "why": "What invoices are built from.", "field": [{ "name": "customer_id", "type": "text", "note": "" }, { "name": "endpoint", "type": "text", "note": "" }, { "name": "hour", "type": "timestamp", "note": "" }, { "name": "units", "type": "bigint", "note": "" }, { "name": "state", "type": "enum", "note": "open, closed, invoiced." }] }], "store": { "pick": "A partitioned stream for events; a relational ledger for hourly totals", "why": "Events need replay and per-customer order. Hourly totals need transactions so totals and stream positions commit together.", "code": "BEGIN;\nINSERT INTO usage_hours (customer_id, endpoint, hour, units)\nVALUES ('acme', '/translate', '2026-03-11 10:00', 412)\nON CONFLICT (customer_id, endpoint, hour)\nDO UPDATE SET units = usage_hours.units + EXCLUDED.units;\nUPDATE offsets SET position = 5100412 WHERE partition = 7;\nCOMMIT;" }, "api": [{ "method": "GET", "path": "/v1/usage?from=2026-03-01&to=2026-03-31", "auth": "The customer's API key or dashboard session.", "returns": "200 OK", "response": '{ "units": 1000050, "limit": 1000000, "by_day": [ … ], "as_of": "11:41:02" }', "note": "Shows how fresh the figure is." }, { "method": "GET", "path": "/internal/invoices/{customer}/{month}/usage", "auth": "Billing service only.", "returns": "200 OK", "response": '{ "units": 1000050, "closed": true, "adjustments": [] }' }], "hld": [{ "title": "Serve first, meter after", "text": ["**API gateways** check quotas locally, serve the call, then emit a **usage event** with a unique request id."], "sim": "meter" }, { "title": "Fast quotas, roughly right", "text": ["Gateways sync counts to **quota counters** every second, so limits bite within about a second."], "sim": "quota" }, { "title": "Exact totals for billing", "text": ["**Usage aggregators** drop duplicates, sum per hour, and commit totals with their stream position to the **usage ledger**."], "sim": "outage" }], "deep": [{ "q": "How do we count each call exactly once?", "option": [{ "grade": "Weak", "name": "Increment a counter on every call", "text": "A retried increment counts twice; a lost one is never noticed." }, { "grade": "Good", "name": "Store every event row, count at month end", "text": "Exact if ids are unique, but billions of rows a day." }, { "grade": "Strong", "name": "Dedupe by id, aggregate, commit totals with positions", "text": "Repeats are dropped, totals are small, and a crash replays exactly what was not committed.", "sim": "outage" }] }, { "q": "How do we enforce quotas without slowing every call?", "option": [{ "grade": "Weak", "name": "Ask the central counter on every call", "text": "100,000 network round trips a second and a single point of failure." }, { "grade": "Strong", "name": "Local counts, synced each second", "text": "No per-call network hop; overshoot is bounded by one second of traffic.", "sim": "quota" }] }, { "q": "What about usage that arrives late?", "option": [{ "grade": "Weak", "name": "Count it in the hour it arrives", "text": "Customers see usage in the wrong hour and sometimes the wrong month." }, { "grade": "Strong", "name": "Event-time hours with a grace period, then adjustments", "text": "Late events land in the right hour while it is open; after an invoice is final, they appear as labelled adjustments.", "sim": "late" }] }], "tradeoffs": [{ "choice": "Quota accuracy", "pick": "Within one second", "over": "Exact on every call", "why": "Keeps the API fast and available; overshoot is tiny and can be forgiven or billed." }, { "choice": "Billing pipeline", "pick": "Asynchronous, exactly-once aggregation", "over": "Synchronous writes during the call", "why": "Metering never slows the API, and replays are exact." }, { "choice": "Late data after invoicing", "pick": "Adjustment next month", "over": "Reissue the invoice", "why": "Final invoices stay final; corrections are visible and explained." }], "say": { "lines": ["Two counts: a fast one for quotas, an exact one for bills.", "Unique request ids plus totals committed with positions give exactly-once results.", "Late events go into the hour they happened while it is still open."], "traps": ["Billing from the quota counter.", "A central check on every call.", "Counting by arrival time.", "Saving totals and stream positions separately."], "follow": [{ "q": "What if the customer retries a call that actually succeeded?", "a": "That is two calls and both are billed, unless the customer sends an idempotency key, in which case the gateway returns the first result and emits no second event." }, { "q": "How do you prove a bill is right?", "a": "Hourly totals can be recomputed from the 7 days of raw events in the stream, and from archived events after that, and compared." }], "strong": [{ "weak": "We count API calls in Redis.", "strong": "Redis holds approximate per-second quota counts; exact billing totals come from deduplicated events aggregated per hour and committed with their stream positions in one transaction." }, { "weak": "We handle late data.", "strong": "Hours are keyed by when the call happened and stay open for two hours; anything later becomes a labelled adjustment on the next invoice." }] } }, "sim": [{ "id": "live", "title": "API metering, live", "live": "api-metering", "intro": "Your customers pay for each call to your API, a fifth of a cent. So every call must be counted, once. And when a plan is used up, it must stop. All that while nobody should notice that anybody is counting.", "outro": "A note at the gate, sums for an hour, a number against doubles, and limits that are nearly exact. Now operate it.", "step": [{ "from": "client", "to": "gw", "msg": "One more", "kind": "how it works", "t": "Add it to the bill, then answer", "say": "A call from customer 58 comes in. The gate makes 9,112 into 9,113 **in the table with the bills** and passes the call on. With 200 calls a second this is simple and exact.", "idea": "Count first, then serve. Nobody waits long, yet.", "panel": "row" }, { "from": "client", "to": "gw", "msg": "Twenty thousand", "kind": "problem", "t": "Everybody waits for the bill", "say": "Now there are **20,000 calls** a second at ten gates. The table can add 5,000. Every call waits for its place in the line, although the customer's answer has nothing to do with the bill.", "idea": "You are slow in order to charge for being fast.", "set": { "rps": 2e4, "g": 14 }, "panel": "grow" }, { "from": "client", "to": "gw", "msg": "A note", "kind": "solution", "t": "Write a note and answer", "say": 'The gate only writes **a note**, "customer 58, one call, 14:03", and answers at once. The notes go into a log. Somebody else reads and adds them, a moment later.', "idea": "The answer is now. The bill is at the end of the month.", "set": { "how": "note" }, "panel": "note" }, { "from": "client", "to": "gw", "msg": "Add up", "kind": "solution", "t": "One row for an hour", "say": 'Even a billion notes a day are too many rows for a table. So they are **added up** for each customer and hour before they go in: "customer 58, 14 to 15, 41,220 calls". A million rows a day, and nothing a bill needs is missing.', "idea": "Keep what you will be asked for.", "set": { "sum": 1 }, "panel": "sum" }, { "from": "client", "to": "gw", "msg": "Twice", "kind": "problem", "t": "The same note comes twice", "say": "A gate sends notes, hears nothing, and **sends them again**. Four in a thousand are counted twice. With 20,000 calls a second, that is almost $14,000 a day too much, and sooner or later a customer counts as well.", "idea": "A small mistake on a bill is a large one.", "panel": "twice" }, { "from": "client", "to": "gw", "msg": "A number", "kind": "solution", "t": "Each note has a number", "say": "Each note gets **a number** at the gate. The one who adds up remembers the numbers of the last two hours, and counts each once. They weigh only two gigabytes.", "idea": "Give things a name, and you will know them again.", "set": { "key": 1 }, "panel": "twice" }, { "from": "client", "to": "gw", "msg": "A gate dies", "kind": "problem", "t": "Three thousand notes in its head", "say": "A gate dies with **2,857 notes** that it had not sent on. So a note goes to the gate's own disk first. When it is back, it sends them all, and the numbers sort out what had already arrived.", "idea": "First safe, then sent.", "set": { "die": 1, "disk": 1 }, "panel": "die" }, { "from": "client", "to": "gw", "msg": "The plan is used up", "kind": "problem", "t": "Nobody stops the customer", "say": "A plan has **100,000 calls**. One customer sends 20,000 a second, by mistake, through all the gates. The bill will show it in an hour. Until then your servers work for nothing.", "idea": "Counting for the bill is too late for the limit.", "set": { "die": 0 }, "panel": "stop" }, { "from": "client", "to": "gw", "msg": "Ask each time", "kind": "impact", "t": "Ask the table at every call?", "say": "Then the gate could ask the table **at each call**: still something left? It is exact to the last call. And the table is where it was at the beginning, with a line of waiting calls in front of it.", "idea": "Exact in every moment is the most expensive kind of exact.", "set": { "stop": "table" }, "panel": "ask" }, { "from": "client", "to": "gw", "msg": "Nearly", "kind": "solution", "t": "Each gate counts, and they compare", "say": "Each gate **counts for itself** and compares with the others once a second. A customer can get over the limit by less than one in a hundred, because a second passes before all know. That costs you a dollar.", "idea": "Be exact on the bill. Be quick at the gate.", "set": { "stop": "near" }, "panel": "stop" }, { "from": "client", "to": "gw", "msg": "Two hours late", "kind": "trade-off", "t": "A note from two hours ago", "say": 'A gate had no line for two hours. Its notes say 13:58 and arrive at 16:02. They count for **the hour they belong to**, and bills close only after three days. The live page says honestly: "up to a minute ago".', "idea": "Wait long enough for the truth, but not for ever.", "set": { "late": 1 }, "panel": "late" }, { "from": "client", "to": "gw", "msg": "All together", "kind": "complete design", "t": "The complete design", "say": "Gates write notes and answer. Notes are safe on disk, have numbers, and are added up by the hour. Limits are counted at the gates and compared each second. Nobody waits for a sum.", "idea": "Two counters: a quick one that stops, an exact one that charges.", "set": { "late": 0, "rps": 6e4, "g": 30 }, "panel": "total" }] }, { "id": "meter", "title": "Count one call", "intro": "A customer's app calls our translation API. Follow how that one call is checked, served and counted for billing.", "outro": "The call was checked against the quota in microseconds, served, and counted exactly once in the ledger, even though counting happened later and elsewhere.", "data": { "quota": "acme: 412,300 of 1,000,000", "usage": "acme 10:00-11:00: 18,204" }, "step": [{ "from": "client", "to": "gw", "msg": "POST /translate (key acme)", "talk": "Please translate this.", "say": "A customer call arrives at an **API gateway**." }, { "from": "gw", "to": "gw", "msg": "local count acme: +1", "talk": "Acme is well under its limit.", "say": "The gateway keeps its own count per customer and checks it against the latest total from the **quota counters**. No network call per request." }, { "from": "gw", "to": "backend", "msg": "translate", "talk": "Do the work.", "say": "The call goes to the **backend**." }, { "from": "backend", "to": "gw", "msg": "200 OK", "talk": "Done.", "say": "The customer gets the result." }, { "from": "gw", "to": "stream", "msg": "usage: req r-91c2, acme, /translate", "talk": "One call by acme.", "say": "The gateway emits a usage event with a **unique request id**.", "ask": { "q": "Why give each usage event its own id?", "options": ["So that a repeated event can be recognised and counted once", "For logging only", "To make it bigger"], "answer": 0, "why": "Events can be sent twice after a crash or retry. The id is how we keep billing exact." } }, { "from": "stream", "to": "agg", "msg": "r-91c2", "talk": "Next event.", "say": "An **aggregator** reads the customer's partition." }, { "from": "agg", "to": "agg", "msg": "new id → hour 10:00 +1", "talk": "Not seen before. Adding to acme's 10:00 hour.", "say": "It checks the id against ids seen in this window and adds the call to the hourly total." }, { "from": "agg", "to": "usage", "msg": "commit totals + stream position (one transaction)", "talk": "Totals and my place in the stream, together.", "say": "Totals and the stream position are saved **in one transaction**: either both happen or neither does.", "data": { "usage": "acme 10:00-11:00: 18,205" } }, { "from": "agg", "to": "quota", "msg": "acme: +1 (batched each second)", "talk": "Acme used about this much more.", "say": "Gateways and aggregators also push running totals to the quota counters every second.", "data": { "quota": "acme: 412,301 of 1,000,000" } }] }, { "id": "quota", "title": "A customer hits their limit", "intro": "Acme's plan allows 1,000,000 calls a month. Their batch job races towards the limit through 40 gateways at once.", "outro": "Acme was stopped about a second after crossing the limit, a few hundred calls over. Exact enforcement would have meant a shared lock on every call; a tiny, known overshoot is the trade.", "data": { "quota": "acme: 999,400 of 1,000,000" }, "step": [{ "from": "client", "to": "gw", "msg": "calls (40 gateways, 2,000/s)", "talk": "Lots of calls.", "say": "Acme's job is spread over every gateway." }, { "from": "gw", "to": "quota", "msg": "sync: acme +600 (this second)", "talk": "I served 600 for acme in the last second.", "say": "Each gateway sends its count once a second and gets back the new total.", "data": { "quota": "acme: 1,000,050 of 1,000,000" } }, { "from": "quota", "to": "gw", "msg": "acme total 1,000,050: over", "talk": "Acme is over its limit.", "say": "Every gateway learns within about a second.", "ask": { "q": "Acme went 50 calls over. Is that a bug?", "options": ["No: it is the known cost of syncing every second instead of on every call", "Yes, a serious one", "The counter is broken"], "answer": 0, "why": "Exact limits need a central check on every call. A one-second sync keeps gateways fast and bounds the overshoot." } }, { "from": "client", "to": "gw", "msg": "next call", "talk": "Another call.", "say": "Acme keeps calling." }, { "from": "gw", "to": "client", "msg": "429 quota exceeded", "talk": "You've used your monthly calls. Upgrade or wait.", "say": "Refused at the gateway; the backend never sees it." }, { "from": "gw", "to": "stream", "msg": "(no usage event for refused calls)", "talk": "Nothing to bill.", "say": "Refused calls are not billed." }] }, { "id": "late", "title": "Duplicates and late events", "intro": "A gateway crashes after sending some usage events but before recording that it sent them. When it restarts, it sends them again. Some events from a network partition also arrive an hour late.", "outro": "The ledger counted each call once and put late calls into the hour they happened. Usage that arrives after an invoice is final becomes an adjustment on the next one, never a silent change.", "data": { "usage": "acme 10:00-11:00: 18,205 (open)" }, "step": [{ "from": "gw", "to": "stream", "msg": "resend r-91c0 … r-91c2", "talk": "Re-sending events I'm not sure about.", "say": "After a crash, the gateway resends its last few events." }, { "from": "stream", "to": "agg", "msg": "r-91c2 (again)", "talk": "Next event.", "say": "The aggregator sees r-91c2 a second time." }, { "from": "agg", "to": "agg", "msg": "r-91c2 seen: skip", "talk": "Already counted.", "say": "The duplicate is dropped.", "ask": { "q": "How long should the aggregator remember ids?", "options": ["At least as long as a duplicate could arrive: a few hours, per customer partition", "Forever", "One second"], "answer": 0, "why": "Ids only need remembering as long as repeats are possible; after that the hour is closed anyway." } }, { "from": "stream", "to": "agg", "msg": "r-77a0 (happened 10:58, arrives 11:40)", "talk": "An old one.", "say": "An event from 10:58 arrives at 11:40 after a network partition." }, { "from": "agg", "to": "usage", "msg": "hour 10:00 +1 (still open)", "talk": "Hour 10 is still open. Adding it there.", "say": "Hours stay open for two hours after they end, so late events land where they belong.", "data": { "usage": "acme 10:00-11:00: 18,206 (open until 13:00)" } }, { "from": "billing", "to": "usage", "msg": "close March (with adjustments)", "talk": "March is final.", "say": "At month end, billing closes the period. Anything arriving later for March goes on April's invoice as a labelled adjustment." }] }, { "id": "outage", "title": "The aggregators go down", "intro": "All usage aggregators stop for twenty minutes. Customers keep calling. Do we lose money, or bill people twice?", "outro": "Nothing was lost or counted twice: events waited in the stream, and because totals and positions were saved together, the aggregators restarted exactly after the last committed batch.", "data": { "agg": "committed up to position 5,100,000", "usage": "acme 11:00: 9,000" }, "step": [{ "from": "agg", "to": "agg", "msg": "crash", "talk": "…", "say": "Every aggregator stops. One was halfway through a batch it had not committed.", "down": ["agg"] }, { "from": "client", "to": "gw", "msg": "calls", "talk": "More calls.", "say": "The API keeps serving; quotas keep working from gateway counts." }, { "from": "gw", "to": "stream", "msg": "usage events", "talk": "Usage.", "say": "Events pile up safely in the **usage events** stream." }, { "from": "stream", "to": "agg", "msg": "resume from 5,100,000", "talk": "Your last committed position was 5,100,000.", "say": "Aggregators restart from the position stored **with** the totals.", "up": ["agg"], "ask": { "q": "The crashed batch had added 300 calls to acme's total but never committed. Are they counted twice now?", "options": ["No: the uncommitted totals were never saved, so they are counted once on replay", "Yes", "They are lost"], "answer": 0, "why": "Saving totals and position in one transaction makes replay exact. This is what 'exactly once' means in practice." } }, { "from": "agg", "to": "usage", "msg": "commit catch-up batches", "talk": "Catching up.", "say": "The backlog is processed and committed in order.", "data": { "usage": "acme 11:00: 9,300" } }] }], "arch": { "solves": "**API gateways** check **quota counters** that sync every second, serve calls from the **backend APIs** and emit **usage events** with unique ids; **usage aggregators** drop duplicates, sum per hour and commit totals with stream positions to the **usage ledger**, from which **billing** builds exact invoices.", "takeaways": ["Separate fast approximate counts from slow exact counts.", "Unique ids plus transactional commits give exactly-once totals.", "Use event time with a grace period; adjust, never rewrite, after invoicing.", "Never put metering on the request's critical path."], "risk": [{ "node": "agg", "kind": "bottleneck", "what": "Every usage event passes through an aggregator.", "then": "Partition by customer and add aggregators; each owns its partitions." }, { "node": "backend", "kind": "bottleneck", "what": "The backend does the real work for every call.", "then": "Scale it as usual; metering adds almost nothing to it." }, { "node": "agg", "kind": "failure", "what": "Aggregators crash mid-batch.", "then": "They restart from the position committed with the totals; nothing is lost or doubled." }, { "node": "quota", "kind": "failure", "what": "The quota counters are down.", "then": "Gateways enforce on their own local counts per customer and resync when the counters return." }] }, "play": { "intro": "You meter a busy public API. Every call is served by the backend and becomes a usage event; gateways sync quota counts every second. Push traffic and see which part limits you.", "rps": 8e3, "flow": [{ "name": "API calls served", "share": 0.6, "path": ["client", "gw", "backend"] }, { "name": "Quota syncs", "share": 0.05, "path": ["gw", "quota"] }, { "name": "Usage events counted", "share": 0.34, "path": ["gw", "stream", "agg", "usage"] }, { "name": "Billing and usage pages", "share": 0.01, "path": ["billing", "usage"] }], "node": [{ "id": "backend", "n": 2 }, { "id": "agg", "n": 1, "cap": 8e3 }, { "id": "usage", "n": 1, "cap": 2e4 }], "goal": [{ "text": "Handle **100,000** calls a second with p95 under **120 ms**.", "rps": 1e5, "p95": 120, "err": 1, "win": "Aggregators batch events, so the ledger sees thousands of hourly updates, not millions of rows." }, { "text": "Push the **usage aggregators** past 100%.", "overload": "agg", "hold": 2, "win": "Behind aggregators delay the usage page, never the API or the bill's accuracy." }, { "text": "At **50,000** a second, **kill a server** and keep errors under **1%**.", "rps": 5e4, "killed": true, "err": 1 }, { "text": "Handle **60,000** a second with under **1%** errors for under **$5,500** a month.", "rps": 6e4, "err": 1, "cost": 5500, "win": "The backend doing the real work is most of the bill; metering itself is a small slice." }] } } });

// src/js/14-api-metering.js
{
  let run = function(c, n, seed, keep = true) {
    const L = load(c), z = keep ? thin(c) : 1;
    let T, G;
    return kPlay({
      n,
      rate: c.rps / z,
      seed,
      keep,
      look: 80,
      setup(s) {
        T = s.st("db", 20);
        G = s.st("g", Math.max(2, Math.round(c.g * ONE * 0.01 * (c.how === "row" ? 1 : 3) / Math.min(z, 12))));
        if (!keep) return;
        if (c.how === "note") {
          const go = () => {
            if (!s.on()) return;
            s.side(function* () {
              yield ["go", "g", "log", 120, "up"];
              yield ["go", "log", "add", 120, "up"];
            });
            s.at(s.t + 70, go);
          };
          go();
          const g2 = () => {
            if (!s.on()) return;
            s.side(function* () {
              yield ["go", "add", "db", 150, "cdc"];
            });
            s.at(s.t + (c.sum ? 800 : 160), g2);
          };
          g2();
        }
        if (c.stop === "near") {
          const go = () => {
            if (!s.on()) return;
            s.side(function* () {
              yield ["go", "g", "lim", 130, "ask"];
              yield ["back", "g", "lim", 130, "ask"];
            });
            s.at(s.t + 420 * Math.sqrt(c.sync), go);
          };
          go();
        }
      },
      *make(r, s) {
        yield ["go", "u", "g", RTT / 2];
        if (c.stop !== "none" && s.R() < 0.08) {
          yield ["back", "u", "g", RTT / 2, "fail"];
          r.bg = 1;
          return;
        }
        if (c.how === "row") {
          yield ["go", "g", "db", 0.5, "up"];
          yield ["in", T, s.exp(20 / TABLE * 1e3) * (keep ? z : 1), "g", "up"];
          yield ["back", "g", "db", 0.5];
        } else if (c.stop === "table") {
          yield ["go", "g", "db", 0.5, "ask"];
          yield ["in", T, s.exp(10 / TABLE * 1e3) * (keep ? z : 1), "g", "ask"];
          yield ["back", "g", "db", 0.5, "ask"];
        }
        yield 0.3;
        yield ["go", "g", "api", 1];
        yield 10 + s.exp(8);
        yield ["back", "g", "api", 1];
        yield ["back", "u", "g", RTT / 2];
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", "Customers", ...kAt(0, 0), { tag: "" })], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c), note = c.how === "note";
    N.push(kPart("g", "gateway", c.g > 1 ? `Gates ×${c.g}` : "Gate", ...kAt(3.2, 0), Object.assign({ n: Math.min(6, c.g), down: c.die ? 1 : 0 }, c.die ? { tag: "One died", state: c.disk ? "warm" : "over" } : kLoad(M.gate))), kPart("api", "app", tight ? "API" : "Your API", ...kAt(6.8, -1.3), { n: 3, tag: "" }));
    E.push(["u", "g"], ["g", "api"]);
    if (note) {
      N.push(kPart("log", "kafka", "Notes", ...kAt(4.5, 2.5), { low: 1, small: 1, tag: "" }), kPart("add", "stream", "Adds up", ...kAt(7.3, 2.5), { low: 1, small: 1, tag: "" }));
      E.push(["g", "log"], ["log", "add"], ["add", "db"]);
    }
    N.push(kPart("db", "sql", "Bill", ...note ? kAt(10, 1.7) : kAt(6.6, 1.7), Object.assign({ low: 1 }, note && M.table < 0.5 ? { tag: "" } : kLoad(M.table))));
    if (!note || c.stop === "table") E.push(["g", "db"]);
    if (c.stop === "near") {
      N.push(kPart("lim", "ratelimit", tight ? "Limits" : "Compares limits", ...kAt(2.9, -2.7), { small: 1, tag: "" }));
      E.push(["g", "lim"]);
    }
    return { nodes: N, edges: E };
  }, big = function(v) {
    return v >= 1e9 ? (v / 1e9).toFixed(1) + " billion" : v >= 1e6 ? (v / 1e6).toFixed(0) + " million" : kN(v);
  };
  const RTT = 40, TABLE = 5e3, QUOTA = 1e5, FEE = 2e-3, ONE = 1500;
  const base = { rps: 200, g: 1, how: "row", sum: 0, key: 0, stop: "none", sync: 1, die: 0, disk: 0, late: 0 };
  const over = kKeep(({ g, stop, sync }) => {
    if (stop === "none") return 99;
    if (stop === "table") return 0;
    const R = kRand(8), seen = new Array(g).fill(0);
    let all = 0, known = 0, t = 0;
    while (t < 60) {
      for (let i = 0; i < g; i++) {
        const calls = 2e4 / g * 0.1 * (0.7 + 0.6 * R());
        if (known + seen[i] < QUOTA) {
          all += calls;
          seen[i] += calls;
        }
      }
      t += 0.1;
      if (Math.round(t * 10) % Math.max(1, Math.round(sync * 10)) === 0) {
        known = all;
        seen.fill(0);
      }
      if (known >= QUOTA) break;
    }
    return Math.max(0, all / QUOTA - 1);
  });
  const load = (c) => {
    const rows = c.how === "row" ? c.rps : c.sum ? Math.min(c.rps, 14) + c.rps * 2e-4 : c.rps / 20, ask = c.stop === "table" ? c.rps : c.stop === "near" ? c.g / c.sync * 20 : 0;
    const table = (rows + (c.stop === "table" ? c.rps * 0.5 : 0)) / TABLE, gate = c.rps / (c.g * ONE * (c.how === "row" ? 1 : 3)), lost = c.die && !c.disk && c.how === "note" ? c.rps / c.g * 2 : 0;
    const O = over({ g: c.g, stop: c.stop, sync: c.sync });
    return { rows, ask, table, gate, lost, twice: c.how === "row" || c.key ? 0 : 4e-3, over: O, busy: Math.max(table, gate), at: table >= gate ? "table" : "gate", money: c.rps * 86400 * FEE };
  };
  const thin = (c) => Math.max(1, Math.round(c.rps / 80));
  const solve = kKeep((c) => {
    const L = load(c), o = Object.assign(L, {});
    if (L.busy >= 1) return Object.assign(o, { stuck: true, come: c.rps, out: c.rps / L.busy, bad: 0 });
    const q = kStats(run(c, 5e3, 7, false), c.rps);
    return Object.assign(o, { p50: q.p50, p99: q.p99, bad: 0 });
  });
  const eur = (v) => v >= 1e6 ? "$" + (v / 1e6).toFixed(1) + " million" : "$" + kN(v), of = (v) => v < 5e-5 ? "none" : v >= 1 ? "no end" : v < 0.01 ? Math.round(v * 1e3) + " in 1,000" : kPct(v), over1 = (v) => v >= 99 ? "without end" : v < 5e-4 ? "not at all" : "by " + kPct(v);
  const PANELS = {
    row: (c, M) => ["One call, one more on the bill", kRow("1 A call arrives", "customer 58") + kRow("2 The bill", "9,112 becomes 9,113") + kRow("3 The answer", "only now") + kRow("A call costs", "$" + FEE) + kRow("Calls", kN(c.rps) + "/s") + kRow("A day", eur(M.money))],
    grow: (c, M) => ["The table with the bills", kGrow(M.come || c.rps, M.out || c.rps)],
    note: (c, M) => ["A note instead of a sum", kBars([["Add first", 45, "a wait", "bad", c.how === "row"], ["Write a note", 40, "no wait", "good", c.how === "note"]]) + kRow("Calls", kN(c.rps) + "/s") + kRow("Rows into the table", kN(M.rows) + "/s") + kRow("Half answered in", M.stuck ? "no limit" : kMs(M.p50), "good")],
    sum: (c, M) => ["Before it reaches the bill", kBars([["A row a call", c.rps, kN(c.rps) + "/s", "bad", !c.sum], ["A row an hour", 60, kN(load(Object.assign({}, c, { sum: 1 })).rows) + "/s", "good", !!c.sum]]) + kRow("One row", "58, 14 h, 41,220") + kRow("Notes a day", big(c.rps * 86400)) + kRow("Rows a day", "≈ 1 million", "good")],
    twice: (c, M) => ["The same note, twice", kRow("Sent again", "4 in 1,000") + kRow("Counted twice", of(M.twice), M.twice ? "bad" : "good") + kRow("Too much on bills", eur(M.money * M.twice) + " a day", M.twice ? "bad" : "good") + kRow("Numbers kept", "for 2 hours") + kRow("They weigh", Math.round(c.rps * 7200 * 16 / 1e9 * 10) / 10 + " GB")],
    die: (c, M) => ["A gate dies with notes in its head", kRow("Not yet sent on", kN(c.rps / c.g * 2) + " notes") + kRow("They were", c.disk ? "on its disk" : "in memory", c.disk ? "good" : "bad") + kRow("Lost", M.lost ? kN(M.lost) + " calls" : "nothing", M.lost ? "bad" : "good") + kRow("Worth", eur(M.lost * FEE)) + kRow("Sent again?", "the number helps", "good")],
    stop: (c, M) => ["The plan ends at 100,000 calls", kBars([["Nobody stops", 1.5, "without end", "bad", c.stop === "none"], ["Every 10 s", over({ g: c.g, stop: "near", sync: 10 }), over1(over({ g: c.g, stop: "near", sync: 10 })), "bad", c.stop === "near" && c.sync === 10], ["Each second", over({ g: c.g, stop: "near", sync: 1 }), over1(over({ g: c.g, stop: "near", sync: 1 })), "warm", c.stop === "near" && c.sync === 1], ["Each time", 3e-3, "not at all", "good", c.stop === "table"]]) + kRow("Shown", "how far over") + kRow("It sends", "20,000/s") + kRow("Gates", c.g)],
    ask: (c, M) => ["What does being exact cost?", kRow("Ask the table", kN(c.rps) + "/s", "bad") + kRow("Table busy", kPct(M.table), M.table >= 1 ? "bad" : "good") + kRow("Compare each second", kN(c.g * 20) + "/s", "good") + kRow("Too many let through", kN(Math.max(0, over({ g: c.g, stop: "near", sync: 1 })) * QUOTA)) + kRow("They cost you", eur(Math.max(0, over({ g: c.g, stop: "near", sync: 1 })) * QUOTA * FEE), "good")],
    late: (c, M) => ["A note comes two hours late", kRow("It happened at", "13:58") + kRow("It arrived at", "16:02", "warm") + kRow("Belongs to", "the hour 13 to 14", "good") + kRow("Bills close", "three days later") + kRow("After that", "on the next bill") + kRow("Live page", "“a minute ago”")],
    total: (c, M) => ["The whole design", kRow("Calls", kN(c.rps) + "/s") + kRow("Half answered in", M.stuck ? "no limit" : kMs(M.p50), "good") + kRow("Rows into the table", kN(M.rows) + "/s", "good") + kRow("Counted twice", of(M.twice), "good") + kRow("Over the limit", over1(M.over), "good") + kRow("May break", "any gate", "good")]
  };
  SD_LIVE["api-metering"] = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    slow: 9,
    thin,
    legend: [["up", "a note"], ["cdc", "a sum"], ["ask", "how many so far?"], ["fail", "plan used up"]],
    warm: () => 500,
    cards: (c, M) => [{ k: "p50", t: "Half answered in", v: M.stuck ? NaN : M.p50, fmt: (v) => isFinite(v) ? kMs(v) : "no limit", tone: M.stuck ? "bad" : "good" }, { k: "rps", t: "Calls", v: c.rps, fmt: (v) => kN(v) + "/s", tone: "" }, { k: "wrong", t: "Wrong on the bill", v: M.lost ? 0.02 : M.twice, fmt: (v) => M.lost ? kN(M.lost) + " lost" : of(v), tone: M.lost || M.twice ? "bad" : "good" }, { k: "busy", t: "Busiest part", v: M.busy, fmt: (v) => `${M.at === "table" ? "Table" : "Gates"} ${kPct(v)}`, tone: M.busy >= 1 ? "bad" : M.busy > 0.8 ? "warm" : "good" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Calls", (v) => kN(v) + "/s"], ["g", "Gates"], ["how", "A call", (v) => v === "row" ? "is added to the bill first" : "leaves a note"], ["sum", "Notes", (v) => v ? "are added up for an hour" : "go in as they come"], ["key", "A note", (v) => v ? "has a number" : "has none"], ["die", "Gates that died", (v) => v || "none"], ["disk", "Notes wait", (v) => v ? "on disk" : "in memory"], ["stop", "The limit", (v) => ({ none: "nobody looks", table: "is asked at each call", near: "is counted at the gates" })[v]], ["sync", "Gates compare", (v) => v === 1 ? "each second" : `every ${v} s`], ["late", "A note", (v) => v ? "comes hours late" : "comes at once"]], [["Half answered in", (M) => M.stuck ? null : M.p50, kMs, true], ["Rows into the table", (M) => M.rows, (v) => kN(v) + "/s", true], ["Busiest part", (M) => M.busy, kPct, true], ["Counted twice", (M) => M.twice, of, true], ["Lost", (M) => M.lost, (v) => v ? kN(v) + " calls" : "nothing", true], ["Over the limit", (M) => M.over, over1, true]]),
    operate: {
      start: { rps: 2e4, g: 10, how: "row" },
      rps: [100, 12e4],
      rate: "Calls",
      panels: [["note", "The answer"], ["sum", "The rows"], ["twice", "Twice?"], ["stop", "The limit"]],
      counts: [{ k: "g", t: "Gates", kind: "gateway", min: 1, max: 40, all: 1 }],
      segs: [{ k: "how", t: "A call", o: [["row", "Is added to the bill first"], ["note", "Leaves a note"]] }, { k: "sum", t: "Notes", when: (S) => S.how === "note", o: [[0, "Go in as they come"], [1, "Added up for an hour"]] }, { k: "key", t: "A note", when: (S) => S.how === "note", o: [[0, "No number"], [1, "Has a number"]] }, { k: "stop", t: "The limit", o: [["none", "Nobody looks"], ["table", "Ask at each call"], ["near", "Counted at the gates"]] }, { k: "sync", t: "Gates compare", when: (S) => S.stop === "near", o: [[1, "Each second"], [10, "Every 10 s"]] }],
      why(c, M) {
        if (M.stuck) return M.at === "gate" ? `${c.g} gates can take ${kN(c.rps / M.gate)} calls a second, and ${kN(c.rps)} come. Add gates.` : c.how === "row" ? `Every call waits until the bill has gone up by one. **${kN(c.rps)} a second**, and the table can do ${kN(TABLE)}. Your customers pay you to be slow.` : `The table is asked at each call whether the plan is used up. That is too much for it, and ${c.stop === "table" ? "only to be exact to the last call" : "notes should be added up first"}.`;
        if (M.over >= 99) return `Quick, but a customer with a plan of ${kN(QUOTA)} calls can send **as many as they like**.`;
        if (M.twice) return `Notes are sent again when no "got it" comes: 4 in 1,000 calls are paid twice. That is **${eur(M.money * M.twice)} a day** too much.`;
        return `Half answered in **${kMs(M.p50)}**, ${kN(M.rows)} rows a second for ${kN(c.rps)} calls, and a customer gets over the limit ${over1(M.over)}.`;
      },
      goals: [
        { text: "Count **20,000 calls** a second without slowing them down.", test: (c, M) => c.rps >= 19600 && !M.stuck && M.p50 < 80, win: "A note takes no time. Adding can happen later." },
        { text: "Write a **bill** without a single call twice.", test: (c, M) => c.rps >= 19600 && !M.stuck && !M.twice && !M.lost, win: "A number for each note. The same number counts once." },
        { text: "Stop a customer **within one in a hundred** of the plan, at 60,000 calls a second.", test: (c, M) => c.rps >= 58e3 && !M.stuck && M.over < 0.01, win: "Each gate counts its own and compares with the others now and then." }
      ]
    }
  };
}
