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
} from "./c.SMPM27C7.js";
import "./c.FO75J3R7.js";
import "./c.7ZMOEY7L.js";
import {
  SD_PROBLEMS
} from "./c.T7L5YTII.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_PROBLEMS.heavy.18.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_PROBLEMS, { "notifications": { "walk": { "req": { "intro": "This is a platform for every team: they say what happened, we decide how and whether to tell the user. Clarify channels, priorities and duplicates.", "questions": [{ "q": "Which channels?", "a": "Push, email and SMS." }, { "q": "Who calls us?", "a": "Other internal services: orders, chat, marketing." }, { "q": "Do some messages matter more?", "a": "Yes: login codes and order updates must never wait behind marketing." }, { "q": "Can users opt out?", "a": "Yes, per type and channel, plus quiet hours." }, { "q": "How many?", "a": "About 100 million a day, with campaigns bursting far higher." }], "functional": ["Services can send a notification to a user by type, with data.", "Users can choose which channels they get for each type, and set quiet hours.", "Notifications can be scheduled and sent in bulk (for example a marketing campaign)."], "nfr": [{ "need": "Speed for important messages", "target": "Login codes and order updates within seconds", "drives": "Separate high-priority queues per channel, never shared with campaigns." }, { "need": "Isolation", "target": "One slow channel never delays another", "drives": "A queue and sender pool per channel." }, { "need": "No duplicates", "target": "A user gets each notification once", "drives": "Idempotency keys from callers, stored in the delivery log." }, { "need": "Reliability", "target": "At-least-once to providers", "drives": "Retries with exponential backoff and jitter; dead-letter queue after N attempts." }, { "need": "Respect users", "target": "Preferences and quiet hours always applied", "drives": "One place checks preferences before queueing." }], "out": ["Building our own SMS or push delivery; we use providers.", "An in-app inbox, beyond a mention."], "capacity": [{ "q": "Average rate?", "calc": "100,000,000 a day ÷ 86,400 ≈ 1,160 a second.", "result": "About 1,200 a second on average." }, { "q": "Campaign burst?", "calc": "A campaign to 50 million users, sent over 30 minutes:\n50 M ÷ 1,800 s ≈ 28,000 a second.", "result": "About 28,000 a second during campaigns: queues absorb it and senders drain at the providers' rates." }, { "q": "How many email senders?", "calc": "An email send takes about 150 ms of waiting; one sender process runs about 100 in parallel = 670 a second.\n28,000 × 30% email = 8,400 a second ÷ 670 ≈ 13 senders.", "result": "About 13 email sender processes at campaign peak." }, { "q": "How big is the delivery log?", "calc": "100 M a day × 300 B = 30 GB a day; keep 90 days = 2.7 TB.", "result": "About 3 TB: a write-heavy store with a TTL." }], "numbers": ["Average load is small; campaigns are bursts 25 times bigger, so queues, not servers, absorb them.", "Providers' own rate limits cap how fast we can drain."] }, "entities": [{ "name": "Notification", "field": [{ "name": "id", "type": "uuid, primary key", "note": "" }, { "name": "user_id", "type": "bigint", "note": "" }, { "name": "type", "type": "text", "note": "`order_shipped`, `login_code`, `promo`." }, { "name": "data", "type": "json", "note": "Filled into the template." }, { "name": "idempotency_key", "type": "text, unique per caller", "note": "A repeated request with the same key is ignored." }, { "name": "priority", "type": "enum: high, normal, bulk", "note": "Chooses the queue." }, { "name": "status", "type": "per channel: queued, sent, failed", "note": "" }] }, { "name": "Preference", "field": [{ "name": "user_id, type", "type": "bigint, text", "note": "Primary key." }, { "name": "channels", "type": "set: push, email, sms", "note": "" }, { "name": "quiet_hours", "type": "time range + time zone", "note": "Non-urgent messages wait until it ends." }] }, { "name": "Template", "field": [{ "name": "type, channel, locale", "type": "text", "note": "" }, { "name": "body", "type": "text with placeholders", "note": "`Your order {{order}} has shipped`." }] }, { "name": "Device", "field": [{ "name": "user_id", "type": "bigint", "note": "" }, { "name": "token", "type": "text", "note": "Apple or Google push token; removed when the provider says it is invalid." }, { "name": "platform", "type": "enum: ios, android, web", "note": "" }] }], "store": { "pick": "PostgreSQL for preferences and templates (cached), SQS or Kafka for channel queues, Cassandra or DynamoDB for the delivery log", "why": "Preferences are small and read on every send, so cache them. The delivery log is a huge write-heavy stream with a TTL, and doubles as the dedup check.", "code": "queues:\n  push.high   push.normal   push.bulk\n  email.high  email.normal  email.bulk\n  sms.high    sms.normal\nsenders read high first, then normal, then bulk" }, "api": [{ "method": "POST", "path": "/v1/notifications", "auth": "Internal service token.", "body": '{\n  "user": 7, "type": "order_shipped",\n  "data": { "order": 881 },\n  "key": "ship-881", "priority": "normal"\n}', "returns": "202 Accepted", "response": '{ "id": "n_51", "channels": ["push", "email"] }', "errors": [{ "code": "409", "when": "Same idempotency key already processed; returns the original result." }, { "code": "422", "when": "Unknown type or missing template." }] }, { "method": "POST", "path": "/v1/campaigns", "auth": "Marketing tool.", "body": '{ "type": "promo", "audience": "segment:winter-buyers", "send_at": "2026-12-02T10:00:00+01:00" }', "returns": "202 Accepted", "response": '{ "campaign_id": "c_9", "estimated_recipients": 48200000 }', "note": "Expanded in batches onto the bulk queues, respecting preferences and quiet hours." }, { "method": "PUT", "path": "/v1/users/{id}/preferences", "auth": "The user (through the app).", "body": '{ "order_shipped": ["push", "email"], "promo": [], "quiet_hours": "22:00-07:00" }', "returns": "200 OK" }], "hld": [{ "title": "One service decides channels", "text": ["The **notification service** deduplicates, checks **preferences**, renders templates and puts one message per channel on its **queue**."], "sim": "send" }, { "title": "A queue and workers per channel", "text": ["Push and email have separate queues and **senders**, so a problem with one never blocks the other."], "sim": "send" }, { "title": "Retry and deduplicate", "text": ["Failed sends are retried with backoff; repeated requests are dropped by their idempotency key."], "sim": "retry" }], "deep": [{ "q": "How do you keep one slow provider from blocking everything?", "option": [{ "grade": "Weak", "name": "Send all channels in one request handler", "text": "If email takes 10 seconds, the push waits too, and the caller times out." }, { "grade": "Strong", "name": "Separate queues per channel (and priority)", "text": "Each channel scales and fails on its own. Put one-time codes on a high-priority queue so a marketing blast never delays them.", "sim": "send" }] }, { "q": "How do you avoid duplicates while still retrying?", "option": [{ "grade": "Weak", "name": "Never retry", "text": "Messages are lost whenever a provider hiccups." }, { "grade": "Strong", "name": "Idempotency keys plus retries with backoff", "text": "Every request carries a key we store; repeats are dropped. Sends are retried with exponential backoff and then moved to a dead-letter queue.", "sim": "retry" }] }, { "q": "How do you send a campaign to 50 million users?", "option": [{ "grade": "Good", "name": "Batch expansion on a low-priority queue", "text": "A job expands the audience in batches of thousands, respects preferences and quiet hours, and feeds a low-priority queue at a rate the providers allow." }] }], "tradeoffs": [{ "choice": "Queues", "pick": "One per channel and priority", "over": "One shared queue", "why": "A campaign or a slow email provider cannot delay a login code. The cost: more queues to run and monitor." }, { "choice": "Duplicates", "pick": "Idempotency keys from callers", "over": "Trusting callers not to retry", "why": "Callers retry when unsure, and they should. Storing the key makes retries safe." }, { "choice": "Where preferences are applied", "pick": "Centrally in the notification service", "over": "In each calling team's code", "why": "One place means every team respects opt-outs and quiet hours, and users change settings once." }], "say": { "lines": ["This is a platform: other services say what happened, and we decide how and whether to tell the user."], "traps": ["Every team calling providers directly.", "One queue for all channels and priorities.", "Retrying without deduplication."], "follow": [{ "q": "How do you respect quiet hours?", "a": "If a non-urgent notification would land in the user's quiet hours, schedule it for when they end instead of queueing it now." }, { "q": "What happens when a device token is no longer valid?", "a": "The push provider says so; the worker removes that token from the user's devices so we stop trying." }], "strong": [{ "weak": "We put notifications in a queue and send them.", "strong": "Each channel has its own high, normal and bulk queues with separate senders, so a 50-million-user campaign drains slowly from bulk while login codes on `high` still arrive in seconds." }, { "weak": "We retry failures.", "strong": "Retries use exponential backoff with jitter and go to a dead-letter queue after five attempts; callers' idempotency keys mean a retried request never produces a second notification." }] } }, "sim": [{ "id": "live", "title": "Notification system, live", "live": "notifications", "intro": "An order is confirmed, a parcel is on its way, a login needs a code. Every service wants to tell somebody something, by mail or on the phone. The sending is done by other companies, and they are slow, picky and sometimes gone.", "outro": "Lines keep the shop away from slow providers, and keep a code away from a campaign. Now operate it.", "step": [{ "from": "svc", "to": "api", "msg": "Just send it", "kind": "how it works", "t": "The shop sends the mail itself", "say": "Somebody orders. The shop calls the mail provider, waits a quarter of a second for its answer, and only then says **thank you**. With 200 orders a second nobody minds.", "idea": "It works, as long as the other company works.", "panel": "call" }, { "from": "svc", "to": "api", "msg": "Provider down", "kind": "problem", "t": "A mail stops the shop", "say": "The mail provider is down. Each call hangs for **ten seconds** and then fails. The orders pile up behind it until every place in the service is taken. People cannot buy, because a mail cannot be sent.", "idea": "What you wait for can stop you.", "set": { "down": 1, "rps": 400 }, "panel": "call" }, { "from": "svc", "to": "api", "msg": "Put it in line", "kind": "solution", "t": "Write it down and go on", "say": "The shop puts the notification **in a line** and goes on at once. Senders take it from there when they can. An order is answered in under fifty milliseconds, whatever the provider does.", "idea": "Promise it now, do it in a moment.", "set": { "down": 0, "how": "one" }, "panel": "line" }, { "from": "svc", "to": "api", "msg": "A campaign", "kind": "problem", "t": "Five million mails push in", "say": "Marketing sends **five million** mails, 28,000 a second. The senders manage about 2,600. The line grows for three minutes, and somewhere at its end stands your login code. It arrives half an hour later.", "idea": "A line is fair. That is exactly the problem.", "set": { "burst": 1, "rps": 1200 }, "panel": "burst" }, { "from": "svc", "to": "api", "msg": "A line each way", "kind": "impact", "t": "Phone messages do not wait for mails", "say": "Mails and phone messages go through different companies at different speeds, so each gets **its own line** and its own senders. Phone messages are quick again. A code by mail still waits behind the campaign.", "idea": "Separate what does not belong together. One part heals, one is left.", "set": { "how": "ways", "mail": 13 }, "panel": "ways" }, { "from": "svc", "to": "api", "msg": "What matters first", "kind": "solution", "t": "Codes have their own line", "say": "A campaign gets a line of its own. Senders always empty **codes and receipts** first and take from the campaign when nothing else is waiting. The code leaves at once, and the campaign takes its time.", "idea": "Not everything is urgent. Let what is urgent go first.", "set": { "how": "rank" }, "panel": "ways" }, { "from": "svc", "to": "api", "msg": "Twenty minutes", "kind": "solution", "t": "The provider comes back to a crowd", "say": "The mail provider is down for twenty minutes, and **720,000 mails** wait. If all of them try again the moment it returns, it falls over again. So each waits longer after every failure, and a little at random.", "idea": "The one who is getting up should not be run over.", "set": { "burst": 0, "down": 1, "again": "wait" }, "panel": "down" }, { "from": "svc", "to": "api", "msg": "Sent or not?", "kind": "insight", "t": "Did it go out, or not?", "say": "The provider took the mail, but its **answer got lost**. Was it sent? To be safe you send again, and one in a hundred people gets it twice. Give each notification a **number**. The provider sees that it knows this one.", "idea": "Send again as often as you like, if it is known to be the same.", "set": { "down": 0, "key": 1 }, "panel": "trust" }, { "from": "svc", "to": "api", "msg": "Wanted?", "kind": "trade-off", "t": "Three in ten do not want it", "say": "Before sending, look up **what the person wants**: no mails about offers, nothing at night. That is one more look-up for each, and three in ten are never sent. People who get too much switch off everything, also what matters.", "idea": "The best notification is often none.", "set": { "pref": 1 }, "panel": "pref" }, { "from": "svc", "to": "api", "msg": "All together", "kind": "complete design", "t": "The complete design", "say": "Services drop a notification and go on. It is checked against what the person wants, waits in the right line, is sent until it works and never comes twice. Even with a campaign running, a code leaves at once.", "idea": "Everything outside your house may fail. Leave a line in between.", "set": { "burst": 1, "mail": 20 }, "panel": "sum" }] }, { "id": "send", "title": "Your order shipped", "intro": "The order service wants to tell Pia that her order has shipped.", "outro": "The order service made one call. Preferences decided the channels, separate queues kept them independent, and the log recorded the result.", "data": { "prefs": "pia: push ✓, email ✓, sms ✗" }, "step": [{ "from": "svc", "to": "api", "msg": "notify pia: order_shipped", "talk": "Please tell Pia her order 881 has shipped.", "say": "Callers send the event type and data, with an idempotency key.", "code": '{ "user": "pia", "type": "order_shipped", "data": {"order": 881}, "key": "ship-881" }' }, { "from": "api", "to": "prefs", "msg": "pia's settings", "talk": "How does Pia like to be told about orders?", "say": "Preferences are read (and cached) per user." }, { "from": "prefs", "to": "api", "msg": "push + email", "talk": "Push and email. No SMS.", "say": "Pia turned SMS off.", "ask": { "q": "Who should decide that Pia gets no SMS?", "options": ["The order service", "The notification service, using Pia's preferences"], "answer": 1, "why": "Keeping preferences in one place means every team respects them, and Pia changes them once." } }, { "from": "api", "to": "q_push", "msg": "push: Your order shipped", "talk": "One push for Pia's phone.", "say": "The message is rendered from a template and queued per channel.", "data": { "q_push": "pia: Your order shipped" } }, { "from": "api", "to": "q_email", "msg": "email: Order 881 shipped", "talk": "And one email.", "say": "Another queue, another channel.", "data": { "q_email": "pia: Order 881 shipped" } }, { "from": "q_push", "to": "w_push", "msg": "take", "talk": "Push sender, here is one.", "say": "Workers pull from their channel's queue." }, { "from": "w_push", "to": "apns", "msg": "send to device token", "talk": "Apple, please deliver this to Pia's iPhone.", "say": "The platform delivers it to the phone." }, { "from": "w_push", "to": "log", "msg": "ship-881 push: sent", "talk": "Push sent.", "say": "The status is logged.", "data": { "log": "ship-881: push sent" } }] }, { "id": "retry", "title": "Provider fails, then a duplicate", "intro": "The email provider is having a bad minute. Then the order service, unsure if its call worked, sends the same request again.", "outro": "The failed email was retried with backoff until it went through. The duplicate request was stopped by its key, so Pia got one email, not two.", "data": { "q_email": "pia: Order 881 shipped", "log": "ship-881: push sent" }, "step": [{ "from": "q_email", "to": "w_email", "msg": "take", "talk": "Email sender, here is Pia's email.", "say": "A worker takes the email." }, { "from": "w_email", "to": "mail", "msg": "send", "talk": "Email provider, please send this.", "say": "The call to the provider..." }, { "from": "mail", "to": "w_email", "msg": "503 busy", "talk": "Sorry, overloaded right now.", "say": "...fails with a temporary error." }, { "from": "w_email", "to": "q_email", "msg": "retry in 30 s", "talk": "I will try again in 30 seconds.", "say": "The message goes back with a delay that grows each time: 30 s, 1 min, 2 min...", "data": { "q_email": "pia: retry 1 at +30 s" }, "ask": { "q": "Why wait longer after each failure?", "options": ["To give the provider time to recover instead of hammering it", "To save money"], "answer": 0, "why": "Exponential backoff with some randomness stops thousands of workers retrying at the same instant." } }, { "from": "q_email", "to": "w_email", "msg": "retry 1", "talk": "Trying again.", "say": "30 seconds later.", "wait": "30 s before retrying" }, { "from": "w_email", "to": "mail", "msg": "send", "talk": "Second try.", "say": "The provider has recovered." }, { "from": "w_email", "to": "log", "msg": "ship-881 email: sent", "talk": "Email sent on the second try.", "say": "Logged.", "data": { "log": "ship-881: push sent, email sent", "q_email": "(empty)" } }, { "from": "svc", "to": "api", "msg": "notify pia (key ship-881) again", "talk": "Did that work? Sending it again to be safe.", "say": "The caller retries the same request." }, { "from": "api", "to": "api", "msg": "key ship-881 seen → skip", "talk": "I have already handled ship-881. Ignoring.", "say": "The idempotency key is checked first.", "ask": { "q": "What stops Pia getting the notification twice?", "options": ["The caller remembers", "The notification service skips a key it has already seen"], "answer": 1, "why": "Callers retry when unsure. Deduplicating by key on our side makes that safe." } }] }, { "id": "provider-down", "title": "The push platform is down", "intro": "The push platform that delivers to phones has an outage for twenty minutes. Thousands of order updates are waiting to go out.", "outro": "Push sends backed off and waited in the queue, email kept flowing, and every push was delivered when the platform recovered, except ones that had expired and were no longer worth sending.", "data": { "q_push": "0 waiting", "log": "…" }, "step": [{ "from": "apns", "to": "apns", "msg": "outage", "talk": "…", "say": "The **push platform** stops accepting messages.", "down": ["apns"] }, { "from": "svc", "to": "api", "msg": "order 512 shipped", "talk": "Tell Mei her order shipped.", "say": "Notifications keep arriving." }, { "from": "api", "to": "q_push", "msg": "push for Mei", "talk": "A push for Mei.", "say": "Queued as usual." }, { "from": "q_push", "to": "w_push", "msg": "push for Mei", "talk": "Send this.", "say": "A **push sender** takes it." }, { "from": "w_push", "to": "apns", "msg": "send (503)", "talk": "…", "say": "The platform refuses." }, { "from": "w_push", "to": "log", "msg": "deferred, retry in 1 min", "talk": "Deferred.", "say": "The attempt is logged and the message returns to the queue with a growing delay.", "data": { "q_push": "40,000 waiting" }, "ask": { "q": "An 'item back in stock' push has waited 6 hours. Should it still be sent?", "options": ["Only if still useful: each message carries an expiry, and stale ones are dropped", "Always", "Never send anything late"], "answer": 0, "why": "Late notifications can be worse than none. Expiry times let the system drop what no longer matters." } }, { "from": "api", "to": "q_email", "msg": "email for Mei", "talk": "And her email.", "say": "Email has its own queue and senders, so it is unaffected." }, { "from": "w_push", "to": "apns", "msg": "send (backlog)", "talk": "Here's the backlog, steadily.", "say": "The platform recovers and senders drain the queue at a controlled rate.", "up": ["apns"], "data": { "q_push": "draining" } }] }], "arch": { "solves": "Other services call one notification service, which checks preferences and puts each message on a **queue per channel**; dedicated senders deliver through push and email providers, retry failures and record every delivery. A slow email provider never blocks a push.", "takeaways": ["One shared service, **one queue per channel**, so one slow provider cannot block the others.", "Respect user preferences and quiet hours before anything is queued.", "Retries need an idempotency key and a delivery log, or users get spammed.", "Big campaigns are expanded in batches, not sent in one burst."], "risk": [{ "node": "api", "kind": "bottleneck", "what": "A campaign to 50 million users would flood the service in one call.", "then": "Accept the campaign once, then expand it in batches into the channel queues at a controlled rate." }, { "node": "w_email", "kind": "bottleneck", "what": "Email providers limit how fast you can send.", "then": "Each channel's senders respect that provider's rate limit; the queue absorbs the rest." }, { "node": "mail", "kind": "failure", "what": "The email provider is down or slow.", "then": "Only the email queue backs up; senders retry with backoff, and push keeps flowing on its own queue." }, { "node": "w_push", "kind": "failure", "what": "A sender crashes after sending but before recording it.", "then": "Each notification carries an ID; the delivery log is checked first, so the retry does not send a duplicate." }] }, "play": { "intro": "You run the notification platform every team uses. Each request reads the user's preferences and goes onto the push or email queue, where senders hand it to Apple, Google or the email provider. Push the traffic, as if marketing just launched a campaign.", "rps": 2e3, "flow": [{ "name": "Send a push", "share": 0.55, "path": ["svc", "api", "q_push", "w_push", "apns"] }, { "name": "Send an email", "share": 0.3, "path": ["svc", "api", "q_email", "w_email", "mail"] }, { "name": "Read preferences", "share": 0.15, "path": ["svc", "api", "prefs"] }], "node": [{ "id": "api", "n": 2, "cap": 5e3 }, { "id": "prefs", "n": 1, "cap": 8e3 }, { "id": "q_push", "n": 1, "cap": 3e4 }, { "id": "q_email", "n": 1, "cap": 3e4 }, { "id": "w_push", "n": 2, "cap": 2e3, "ms": 5 }, { "id": "w_email", "n": 2, "cap": 800, "ms": 10 }, { "id": "apns", "ms": 80 }, { "id": "mail", "ms": 150 }], "goal": [{ "text": "Send **8,000** notifications a second with p95 under **400 ms**.", "rps": 8e3, "p95": 400, "err": 1 }, { "text": "Push the **email senders** past 100%.", "overload": "w_email", "hold": 2, "win": "Email providers are slower, so email senders fill up first. Because push has its own queue and senders, push keeps flowing." }, { "text": "A campaign: **40,000** a second with under **1%** errors.", "rps": 4e4, "err": 1 }, { "text": "At **20,000** a second, **kill a server** and keep errors under **1%**.", "rps": 2e4, "killed": true, "err": 1 }] } } });

// src/js/14-notifications.js
{
  let run = function(c, n, seed, keep = true) {
    const L = load(c), z = keep ? thin(c) : 1, q = c.how !== "call";
    let mail, push, ph;
    return kPlay({
      n,
      rate: c.rps / z,
      seed,
      keep,
      look: 60,
      setup(s) {
        ph = s.st("api", APP);
        const k = keep ? 1 / z : 1;
        mail = s.st("mail", Math.max(1, Math.round((c.how === "one" ? c.mail + c.push : c.mail) * PER * k)));
        push = s.st("push", Math.max(1, Math.round(c.push * PER * k)));
        s.pile = 0;
        if (keep && c.burst && q) {
          const go = () => {
            if (!s.on()) return;
            s.side(function* () {
              yield ["go", "camp", "api", 70, "up"];
              yield ["go", "api", c.how === "rank" ? "qlow" : "qm", 70, "up"];
              yield ["in", mail, SEND, c.how === "rank" ? "qlow" : "qm", "up"];
              if (!c.down) yield ["go", "mail", "pm", 70, "up"];
            });
            s.at(s.t + 24, go);
          };
          go();
        }
        if (keep && c.down && c.again && q) {
          const go = () => {
            if (!s.on()) return;
            s.side(function* () {
              yield ["go", "mail", "pm", 70, "fail"];
              yield ["back", "mail", "pm", 70, "fail"];
            });
            s.at(s.t + (c.again === "now" ? 30 : 380), go);
          };
          go();
        }
      },
      *make(r, s) {
        yield ["go", "u", "api", RTT / 2];
        yield s.exp(2);
        if (!q) {
          yield ["take", ph, "u"];
          yield ["go", "api", "pm", 20];
          yield c.down ? 1e4 : SEND - 40;
          yield ["back", "api", "pm", 20, c.down ? "fail" : "res"];
          s.free(ph);
          if (c.down) r.bad = 1;
          yield ["back", "u", "api", RTT / 2, c.down ? "fail" : "res"];
          return;
        }
        const by = s.R() < 0.5;
        if (c.pref && s.R() < 0.3) {
          yield ["back", "u", "api", RTT / 2];
          return;
        }
        s.side(function* () {
          const one = c.how === "one", to = by && !one ? "push" : "mail", way = by && !one ? "qp" : "qm", p = by ? "pp" : "pm";
          yield ["go", "api", way, 70, "cdc"];
          yield ["in", to === "push" ? push : mail, c.down && p === "pm" ? 2500 : SEND, way, "cdc"];
          if (!(c.down && p === "pm")) yield ["go", to, p, 70, "cdc"];
          else yield ["go", to, p, 70, "fail"];
        });
        yield 1;
        yield ["back", "u", "api", RTT / 2];
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "app", c.how === "call" ? "The shop" : "The services", 0, 0, { tag: c.how === "call" && c.down ? "Stands still" : "", state: c.how === "call" && c.down ? "over" : "ok" })], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c);
    N.push(kPart("api", "web", tight ? "Notify" : "Notifications", ...kAt(3.1, 0), c.how === "call" ? kLoad(M.call) : { tag: "" }));
    E.push(["u", "api"]);
    const gone = { tag: "Down", state: "dead", n: 1, down: 1 };
    if (c.how === "call") {
      N.push(kPart("pm", "ext", "Mail provider", ...kAt(7, 0), c.down ? gone : { tag: "" }));
      E.push(["api", "pm"]);
      return { nodes: N, edges: E };
    }
    const long = M.line > 1e3, w = c.how === "one", rank = c.how === "rank", X = tight ? [5.6, 8.2, 10.4] : [6.4, 9.6, 12.8], my = w ? 0 : rank ? -0.3 : -0.4;
    if (c.burst) {
      N.push(kPart("camp", "client", tight ? "Campaign" : "A campaign", ...kAt(0.1, rank ? -2.8 : 2.6), { low: 1, small: 1, tag: "", state: "warm" }));
      E.push(["camp", "api"]);
    }
    N.push(kPart("qm", "queue", w ? "One line" : rank ? "Codes" : "Mail line", ...kAt(X[0], my), Object.assign({ small: 1 }, long && !(rank && !c.down) ? { tag: kN(M.line) + " wait", state: "over" } : { tag: "" })), kPart("mail", "worker", w ? "Senders" : "Mail senders", ...kAt(X[1], my), Object.assign({ n: Math.min(6, w ? c.mail + c.push : c.mail) }, long ? { tag: c.down ? "Wait" : "All busy", state: c.down ? "warm" : "hot" } : kLoad(M.flow))));
    E.push(["api", "qm"], ["qm", "mail"]);
    if (rank && c.burst) {
      N.push(kPart("qlow", "queue", "Campaigns", ...kAt(X[0], -2.9), Object.assign({ small: 1 }, long && !c.down ? { tag: kN(M.line) + " wait", state: "warm" } : { tag: "" })));
      E.push(["api", "qlow"], ["qlow", "mail"]);
    }
    if (!tight) {
      N.push(kPart("pm", "ext", "Mail provider", ...kAt(X[2], w ? -1.3 : my), c.down ? gone : { tag: "" }), kPart("pp", "ext", "Phone makers", ...kAt(X[2], w ? 1.5 : 2.4), { low: 1, tag: "" }));
      E.push(["mail", "pm"]);
      if (w) E.push(["mail", "pp"]);
    }
    if (!w) {
      N.push(kPart("qp", "queue", "Push line", ...kAt(X[0], 2.4), { low: 1, small: 1, tag: "" }), kPart("push", "worker", "Push senders", ...kAt(X[1], 2.4), { low: 1, n: Math.min(6, c.push), tag: "" }));
      E.push(["api", "qp"], ["qp", "push"]);
      if (!tight) E.push(["push", "pp"]);
    }
    if (c.pref) {
      N.push(kPart("pref", "sql", tight ? "Wishes" : "What they want", ...kAt(3.2, 2.6), { low: 1, small: 1, tag: "" }));
      E.push(["api", "pref"]);
    }
    return { nodes: N, edges: E };
  };
  const RTT = 40, SEND = 250, PER = 80, EACH = PER * 1e3 / SEND, APP = 2e3, DROP = 0.01;
  const base = { rps: 200, how: "call", burst: 0, mail: 4, push: 4, down: 0, again: "", key: 0, pref: 0 };
  const CAMP = 5e6, POUR = 28e3, OUTAGE = 1200, TAKES = 15e3;
  const load = (c) => {
    const q = c.how !== "call", mix = c.how === "one" ? c.mail + c.push : c.mail, can = mix * EACH, share = q && c.how !== "one" ? 0.5 : 1, own = c.rps * share * (c.pref ? 0.7 : 1);
    const camp = c.burst ? POUR * (c.pref ? 0.7 : 1) : 0, all = own + camp, dead = c.down ? 1 : 0, wait = c.down ? 10 : SEND / 1e3;
    const call = c.rps * wait / APP, grow = Math.max(0, all - (dead && c.how !== "one" ? 0 : dead ? can * 0.03 : can)), line = c.burst ? grow * CAMP / POUR : dead ? own * OUTAGE : 0;
    const back = Math.max(1, can - own), late = !q ? 0 : c.how === "rank" && !dead ? 0 : line / (dead ? back : can), knock = c.down && c.again === "now" ? line / 1 : c.down && c.again === "wait" ? line / 600 : 0;
    const pushLate = c.how === "one" ? late : 0;
    return { call, can, own, all, line, late, pushLate, flow: own / can, knock, storm: knock / TAKES, pours: c.burst ? CAMP / POUR : 0, clear: line / Math.max(1, can - own) };
  };
  const trust = kKeep(({ again, key }) => {
    const R = kRand(3), n = 2e4;
    let lost = 0, twice = 0;
    for (let i = 0; i < n; i++) {
      let got = 0, sure = false;
      for (let k = 0; k < (again ? 6 : 1) && !sure; k++) {
        if (R() < 0.05) continue;
        got++;
        if (R() >= DROP) sure = true;
      }
      if (!got) lost++;
      else if (got > 1 && !key) twice++;
    }
    return { lost: lost / n, twice: twice / n };
  });
  const thin = (c) => Math.max(1, Math.round(c.rps / 60));
  const solve = kKeep((c) => {
    const L = load(c), T = trust({ again: c.again, key: c.key }), busy = c.how === "call" ? L.call : Math.max(L.flow, L.storm), o = Object.assign(L, T, { busy });
    if (c.how === "call" && L.call >= 1) return Object.assign(o, { stuck: true, come: c.rps, out: APP / (c.down ? 10 : SEND / 1e3), bad: c.down ? 1 : 0 });
    const q = kStats(run(Object.assign({}, c, { down: c.how === "call" ? c.down : 0 }), 6e3, 7, false), c.rps);
    return Object.assign(o, { p50: q.p50, p99: q.p99, bad: q.bad });
  });
  const dur = (v) => v < 1 ? "at once" : v < 90 ? Math.round(v) + " s" : v < 5400 ? Math.round(v / 60) + " min" : (v / 3600).toFixed(1) + " h", pct = (v) => v < 5e-5 ? "none" : kPct(v);
  const PANELS = {
    call: (c, M) => ["The shop waits for the mail", kRow("Provider takes", c.down ? "10 s, then fails" : kMs(SEND), c.down ? "bad" : "") + kRow("Orders", kN(c.rps) + "/s") + kRow("Waiting places", kN(Math.min(APP, c.rps * (c.down ? 10 : 0.25))) + " of " + kN(APP), M.call >= 1 ? "bad" : "") + kRow("An order takes", M.stuck ? "no limit" : kMs(M.p50), M.stuck ? "bad" : "")],
    line: (c, M) => ["Take it, then send it", kBars([["Waiting for it", 295, "≈ 300 ms", "bad", c.how === "call"], ["Put in line", c.how === "call" ? 45 : M.p50, kMs(c.how === "call" ? 45 : M.p50), "good", c.how !== "call"]]) + kRow("One sender does", kN(EACH) + "/s") + kRow("Provider is down", "the line grows", "warm") + kRow("The shop", "does not notice", "good")],
    burst: (c, M) => ["The line during the campaign", kBars([["Comes in", M.all, kN(M.all) + "/s", "bad"], ["Goes out", M.can, kN(M.can) + "/s", "good"]]) + kRow("Lasts", dur(M.pours)) + kRow("Then in line", kN(M.line), M.line > 1e3 ? "bad" : "good") + kRow("Empty again after", dur(M.clear + M.pours)) + kRow("A code comes after", dur(M.late), M.late > 30 ? "bad" : "good")],
    ways: (c, M) => ["A login code during the campaign", kBars([["One line", "one"], ["Line each way", "ways"], ["Urgent first", "rank"]].map(([t, h]) => {
      const x = load(Object.assign({}, c, { how: h }));
      return [t, x.late, dur(x.late), x.late > 30 ? "bad" : "good", h === c.how];
    })) + kRow("On the phone", c.how === "one" ? "waits as well" : "at once", c.how === "one" ? "bad" : "good") + kRow("Campaign out", "after " + dur(M.clear + M.pours))],
    down: (c, M) => ["The mail provider is down, 20 minutes", kRow("Mails wait", kN(M.line), "warm") + kRow("Push", "goes on", "good") + kRow("When it is back", kN(M.knock) + "/s knock", M.storm >= 1 ? "bad" : "good") + kBars([["All at once", M.line, kN(M.line) + "/s", "bad", c.again === "now"], ["Wait longer", M.line / 600, kN(M.line / 600) + "/s", "good", c.again === "wait"]])],
    trust: (c, M) => ["Was it sent?", kBars([["Never again", trust({ again: "", key: 0 }).lost, "lost", "bad", !c.again], ["Send again", trust({ again: "wait", key: 0 }).twice, "twice", "warm", !!c.again && !c.key], ["With a number", 1e-4, "right", "good", !!c.key]].map(([a, v, w, t, m]) => [a, v, w === "right" ? "all right" : kPct(v) + " " + w, t, m])) + kRow("Provider says “later”", "5 in 100") + kRow("Its answer is lost", "1 in 100")],
    pref: (c, M) => ["What does this person want?", kRow("Sent without asking", kN(c.rps) + "/s") + kRow("Not wanted", "3 in 10", "warm") + kRow("Really sent", kN(c.rps * (c.pref ? 0.7 : 1)) + "/s", "good") + kRow("At night", "waits for morning") + kRow("Login codes", "always go", "good")],
    sum: (c, M) => ["The whole design", kRow("Notifications", kN(c.rps) + "/s") + kRow("The shop waits", kMs(M.p50), "good") + kRow("A code comes after", dur(M.late), "good") + kRow("Campaign is out", "after " + dur(M.clear + M.pours)) + kRow("Lost, or twice", pct(M.lost + M.twice), "good") + kRow("May break", "any provider", "good")]
  };
  SD_LIVE.notifications = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    slow: 8,
    thin,
    legend: [["cdc", "to one person"], ["up", "a campaign"], ["fail", "did not work"]],
    warm: () => 900,
    cards: (c, M) => [{ k: "p50", t: "The shop waits", v: M.stuck ? NaN : M.p50, fmt: (v) => isFinite(v) ? kMs(v) : "no limit", tone: M.stuck ? "bad" : "" }, { k: "late", t: "Waits in line", v: c.how === "call" ? 0 : M.late, fmt: (v) => v < 1 ? "hardly" : dur(v), tone: M.late > 30 ? "bad" : "good" }, { k: "lost", t: "Lost", v: M.lost, fmt: pct, tone: M.lost > 1e-3 ? "bad" : "good" }, { k: "twice", t: "Came twice", v: M.twice, fmt: pct, tone: M.twice > 1e-3 ? "warm" : "good" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Notifications", (v) => kN(v) + "/s"], ["how", "They are sent", (v) => ({ call: "while the shop waits", one: "from one line", ways: "from a line for each way", rank: "what matters first" })[v]], ["burst", "A campaign", (v) => v ? "5 million mails" : "no"], ["mail", "Mail senders"], ["push", "Push senders"], ["down", "Mail provider", (v) => v ? "down" : "works"], ["again", "When it fails", (v) => ({ "": "give up", now: "try again at once", wait: "wait longer each time" })[v]], ["key", "Each has a number", (v) => v ? "yes" : "no"], ["pref", "Asks what is wanted", (v) => v ? "yes" : "no"]], [["The shop waits", (M) => M.stuck ? null : M.p50, kMs, true], ["Waits in line", (M) => M.late, dur, true], ["Mails in line", (M) => M.line, kN, true], ["Knock at the provider", (M) => M.knock || null, (v) => kN(v) + "/s", true], ["Lost", (M) => M.lost, pct, true], ["Came twice", (M) => M.twice, pct, true]]),
    operate: {
      start: { rps: 1200, burst: 1, how: "one", mail: 4, push: 4 },
      rps: [50, 6e3],
      rate: "Notifications",
      panels: [["ways", "The lines"], ["burst", "The campaign"], ["trust", "Sent or not"], ["down", "Provider down"]],
      counts: [{ k: "mail", t: "Mail senders", kind: "worker", min: 1, max: 60, all: 1 }, { k: "push", t: "Push senders", kind: "worker", min: 1, max: 30, all: 1 }],
      segs: [{ k: "how", t: "They are sent", o: [["call", "While the shop waits"], ["one", "One line"], ["ways", "A line each way"], ["rank", "What matters first"]] }, { k: "burst", t: "A campaign", o: [[0, "No"], [1, "5 million"]] }, { k: "down", t: "Mail provider", o: [[0, "Works"], [1, "Down"]] }, { k: "again", t: "When it fails", o: [["", "Give up"], ["now", "At once again"], ["wait", "Wait longer"]] }, { k: "key", t: "Each has a number", o: [[0, "No"], [1, "Yes"]] }],
      why(c, M) {
        if (M.stuck) return `Every order waits for the mail provider, and it answers after ${c.down ? "ten seconds" : kMs(SEND)}. All ${kN(APP)} places are taken, so **the shop stands still** because of a mail.`;
        if (M.storm >= 1) return `**${kN(M.line)} mails** wait and all try again in the same second when the provider comes back. That takes it down again.`;
        if (M.late > 30) return `${c.down ? "The provider is down" : "The campaign pours in faster than it goes out"}, and a login code stands in the same line. It comes after **${dur(M.late)}**.`;
        if (M.lost > 1e-3) return `The provider says "later" to 5 in 100, and nobody tries again: **${kPct(M.lost)}** are gone.`;
        return `The shop waits **${kMs(M.p50)}** and a login code leaves at once. ${M.twice > 1e-3 ? `But ${kPct(M.twice)} come twice.` : c.burst ? `The campaign is out after ${dur(M.clear + M.pours)}.` : "Nothing is lost."}`;
      },
      goals: [
        { text: "Send a **login code at once** while a campaign of five million goes out.", test: (c, M) => c.burst && !c.down && !M.stuck && c.how !== "call" && M.late < 1, win: "It never stood behind the campaign, because it has its own line." },
        { text: "Lose **nothing** and send **nothing twice**.", test: (c, M) => M.lost < 1e-4 && M.twice < 1e-4 && !M.stuck, win: "Try until it works, with a number that tells the provider it is the same one." },
        { text: "The mail provider goes **down**. Let it come back **without a stampede**.", test: (c, M) => c.down && !M.stuck && c.how !== "call" && c.again === "wait" && M.storm < 1, win: "Wait longer after every try, and add a bit of chance." }
      ]
    }
  };
}
