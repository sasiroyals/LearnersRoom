import {
  SD_LIVE,
  kBusyCard,
  kCards,
  kCurve,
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
} from "./c.UTK3VCLZ.js";
import "./c.EEDP2Y7K.js";
import {
  SD_CONCEPTS
} from "./c.UZSN6Q3A.js";
import "./c.SYNBFMHN.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.heavy.47.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "queues": { "learn": { "idea": ["A **message queue** sits between a **producer** (who has work) and **consumers** or workers (who do it). The producer adds a message and moves on; a worker takes it, does the work, and **acknowledges** it. This makes the slow or unreliable part **asynchronous**: the user is not kept waiting for it.", "Queues also **absorb spikes**. If 500 jobs a second arrive and workers do 120, the extra waits in the queue instead of failing. Workers can be scaled on the queue length, and the queue **decouples** the two sides: either can be deployed, slowed or restarted without breaking the other.", "Most queues deliver **at least once**: if a worker crashes before acknowledging, the job comes back. So jobs must be **idempotent** (safe to run twice). Failed jobs are retried with **backoff**, and after a limit go to a **dead-letter queue**. Use queues for work that can finish a little later: emails, thumbnails, invoices, webhooks, video encoding."], "flow_title": "The life of a job", "flow": [{ "t": "Enqueue", "d": "producer adds it, replies to the user" }, { "t": "Receive", "d": "a worker takes it; it is hidden from others" }, { "t": "Work", "d": "do the slow or risky part" }, { "t": "Ack", "d": "delete on success" }, { "t": "Or retry", "d": "reappears after a timeout; DLQ after N tries" }], "key": [{ "term": "Producer / consumer", "means": "The side that adds messages / the side that processes them." }, { "term": "Acknowledge (ack)", "means": "Telling the queue a message is done so it can be deleted." }, { "term": "Visibility timeout", "means": "How long a taken message stays hidden before it is offered again." }, { "term": "At-least-once delivery", "means": "A message may be delivered more than once, never zero times." }, { "term": "Backoff", "means": "Waiting longer between each retry: 1 s, 2 s, 4 s…" }, { "term": "Dead-letter queue", "means": "Where messages go after too many failures." }, { "term": "Back-pressure", "means": "Slowing producers down when the queue grows too long." }], "numbers": ["Enqueueing takes about **1 to 10 ms**; a managed queue like SQS handles **thousands** of messages a second per queue and more with batching.", "Wait time ≈ **jobs waiting ÷ jobs done per second**: 3,000 waiting at 100 a second is 30 seconds.", "Common limits: **5** retries with backoff, then dead-letter; visibility timeout a few times the normal job time."], "how_intro": "The three chapters, plus when not to use a queue.", "how": [{ "title": "Make slow work asynchronous", "text": ["Anything the user does not need in the reply (emails, PDFs, thumbnails, calls to slow partners) goes on a queue. The request does the minimum and replies."], "sim": "live" }, { "title": "Absorb spikes", "text": ["A queue lets arrivals exceed processing for a while. Watch queue length and the age of the oldest message; scale workers on them."], "sim": "live" }, { "title": "Retries and dead letters", "text": ["Acknowledge only after success, so crashes cause retries rather than lost work. Make jobs idempotent. Back off between retries, and dead-letter after a limit."], "sim": "live" }, { "title": "When not to", "text": ["If the user needs the result in the reply (the price, whether payment succeeded), do it synchronously. A queue adds a little delay and more moving parts; it is a tool for work that can finish later."] }], "choose": [{ "q": "Uploading a video should create 5 sizes of thumbnails, which takes 20 seconds. How should the upload request handle it?", "option": [{ "name": "Make the thumbnails inside the upload request", "grade": "Weak", "text": "The user waits 20 seconds, and an upload spike ties up every web server." }, { "name": "Store the video, enqueue a `make thumbnails` job, reply at once", "grade": "Strong", "text": "The page shows `processing` and workers do the work at their pace. Spikes just lengthen the queue.", "sim": "live" }, { "name": "Make them in the browser", "grade": "Weak", "text": "Slow phones, many formats, and you cannot trust the client's output." }] }, { "q": "A worker sometimes crashes after charging a card but before acknowledging the job, so the job runs again. How do you avoid charging twice?", "option": [{ "name": "Acknowledge before doing the work", "grade": "Weak", "text": "Then a crash loses the job: the customer is never charged or never gets their order." }, { "name": "Make the job idempotent: pass an idempotency key to the payment provider and record the result", "grade": "Strong", "text": "A repeated job sees the charge already happened and does nothing. At-least-once becomes effectively once.", "sim": "live" }] }], "tradeoffs": [{ "choice": "Slow side effects", "pick": "queue and workers", "over": "doing them in the request", "why": "Fast replies and spike protection, at the cost of eventual (not instant) completion and more parts to run." }, { "choice": "When to ack", "pick": "after the work succeeds", "over": "when the message is received", "why": "Crashes cause retries, not lost work; the price is needing idempotent jobs." }], "related": ["notifications", "video-streaming", "web-crawler", "job-scheduler"], "interview": { "intro": "Draw a queue wherever work is slow, bursty or talks to an unreliable outside service. Then say what happens on failure.", "when": ["Emails, notifications, image or video processing, webhooks.", "Traffic with sharp peaks: sales, launches, the top of the hour.", "Calling a partner API that is slow or rate-limited."], "say": [{ "weak": "We'll add Kafka for scalability.", "strong": "The upload API writes the file to S3 and enqueues a transcode job on SQS; a worker pool scaled on queue age processes it; jobs are idempotent by video ID, retried 5 times with backoff, then dead-lettered with an alert." }, { "weak": "The queue makes it reliable.", "strong": "Delivery is at least once, so the worker records `receipt sent for order 881` before acking; a duplicate delivery finds the record and skips." }], "traps": ["Putting work the user needs right now on a queue.", "Assuming exactly-once delivery.", "No dead-letter queue, so a bad message retries forever."] }, "check": [{ "q": "What is the main benefit of putting email sending on a queue?", "options": ["Emails become faster", "The user's request does not wait for the slow email step", "Emails are cheaper"], "answer": 1, "why": "The request replies once the job is safely queued." }, { "q": "When should a worker acknowledge a message?", "options": ["As soon as it receives it", "After the work succeeds", "Never"], "answer": 1, "why": "So a crash leads to a retry, not lost work." }, { "q": "Because delivery is at least once, jobs must be...", "options": ["Idempotent (safe to run twice)", "Very small", "Encrypted"], "answer": 0, "why": "A job can be delivered again after a timeout." }, { "q": "3,000 jobs are waiting and workers do 150 a second (with no new jobs). How long to drain?", "options": ["2 seconds", "20 seconds", "200 seconds"], "answer": 1, "why": "3,000 ÷ 150 = 20." }] }, "sim": [{ "id": "live", "title": "Message queues, live", "live": "queues", "intro": "Framed prints photos on canvas. Taking an order is quick. Preparing the picture for the printer takes 400 ms of hard work. Watch what changes when the shopper no longer waits for that part. Everything on the board is a running model.", "outro": "You moved slow work out of the way, let a rush wait in line, and made sure each picture is printed once. Now operate the same shop yourself.", "step": [{ "from": "client", "to": "web", "msg": "One order", "kind": "how it works", "t": "The shopper waits for everything", "say": "A shopper orders a print. The web server saves the order in 10 ms, prepares the picture for 400 ms, and only then says thank you. The shopper needs only the first part.", "idea": "Much of a slow answer is often work nobody is waiting for.", "set": { "rps": 10 }, "panel": "time" }, { "from": "client", "to": "web", "msg": "Before the holidays", "kind": "problem", "t": "Fifty orders a second", "say": "Everyone wants a print as a present. Each order keeps the web server busy for 410 ms, so it can take just 29 a second. Now people cannot even **order**.", "idea": "Slow work inside a request limits how many requests you can take.", "set": { "rps": 50 }, "panel": "time" }, { "from": "client", "to": "web", "msg": "A queue", "kind": "solution", "t": "Write it down, do it later", "say": 'The web server now writes a note, "prepare picture 4711", into a **queue** and answers at once. Workers take notes out, one at a time, and do the slow part. Shoppers are done in a moment, at 50 a second.', "idea": "A queue separates taking work from doing work.", "set": { "q": 1 }, "panel": "time" }, { "from": "client", "to": "web", "msg": "The line", "kind": "insight", "t": "The rush waits in line, not the shopper", "say": "Six workers finish 15 jobs a second, and 50 arrive. The line grows, but nobody is refused. When the rush ends, the workers catch up. Look how long that takes.", "idea": "A queue turns a peak in orders into a delay in the work.", "panel": "rush" }, { "from": "client", "to": "web", "msg": "More workers", "kind": "solution", "t": "Add workers, and the line is gone", "say": "With 24 workers the line hardly forms. The web server did not change and does not know how many workers there are. You can add or stop them at any time.", "idea": "Each side of the queue can grow by itself.", "set": { "w": 24 }, "panel": "rush" }, { "from": "client", "to": "web", "msg": "A worker dies", "kind": "problem", "t": "A worker dies with a job in its hands", "say": "One worker in twenty stops in the middle: out of memory, or restarted. The queue handed out the job and forgot it. So the picture is **never** printed, and no error appears anywhere.", "idea": "If a job is forgotten when it is handed out, a crash loses it.", "set": { "crash": 0.05 }, "panel": "safe" }, { "from": "client", "to": "web", "msg": "Report done", "kind": "solution", "t": "Gone only when it is done", "say": "Now the queue keeps every job until the worker reports it **done**. If it hears nothing for two seconds, it hands the job to another worker. No picture is lost any more.", "idea": "The report is called an acknowledgement. Without it, the job comes back.", "set": { "ack": 1 }, "panel": "safe" }, { "from": "client", "to": "web", "msg": "Twice", "kind": "trade-off", "t": "And some are printed twice", "say": "Some workers die after the print but **before** the report. The queue cannot know that, so the job comes back and the picture is printed again. Now a few shoppers get two.", "idea": '"At least once" means exactly that: sometimes twice.', "panel": "safe" }, { "from": "client", "to": "web", "msg": "Order numbers", "kind": "solution", "t": "Remember what is already done", "say": "Each job carries its order number. A worker first looks: is 4711 printed already? If so, it only reports it done. Handing out a job twice does no harm any more.", "idea": "Make the work safe to repeat, and repeats stop mattering.", "set": { "once": 1 }, "panel": "safe" }, { "from": "client", "to": "web", "msg": "A broken file", "kind": "problem", "t": "A picture that can never be printed", "say": "Two in a hundred files are broken. A worker fails, the job comes back, another worker fails. It never ends, and every minute adds new ones, until the workers do little else.", "idea": "A job that always fails will be tried for ever, if you let it.", "set": { "poison": 0.02 }, "panel": "poison" }, { "from": "client", "to": "web", "msg": "Set aside", "kind": "solution", "t": "Five tries, then set it aside", "say": "After five tries the job goes into a second queue, for a person to look at. It is called a **dead letter queue**. The good pictures move again.", "idea": "Give up on purpose, and keep what you gave up on.", "set": { "dlq": 1 }, "panel": "poison" }, { "from": "client", "to": "web", "msg": "The whole design", "kind": "complete design", "t": "The design for the holidays", "say": "Follow one order: saved and answered at once, prepared by one of 28 workers, reported done, printed once. Workers may die and files may be broken. The shopper notices neither.", "idea": "Answer first, work later, acknowledge at the end, make repeats harmless, and set failures aside.", "set": { "w": 28 }, "panel": "sum" }] }], "play": { "intro": "The order API answers at once and puts the slow work (emails) on a queue for workers. Push the traffic and watch the workers.", "rps": 1500, "flow": [{ "name": "Order, then email", "share": 1, "path": ["client", "web", "q", "w", "mail"] }], "node": [{ "id": "web", "n": 2, "cap": 3e3 }, { "id": "w", "n": 2, "cap": 500 }, { "id": "mail", "ms": 60 }], "goal": [{ "text": "Push traffic until the **Workers** go past 100%.", "overload": "w", "hold": 2, "win": "Workers are the slow part. A queue lets them fall behind without failing the buyer." }, { "text": "Serve **15,000** requests a second with p95 under **300 ms** and under **1%** errors.", "rps": 15e3, "p95": 300, "err": 1 }, { "text": "At **5,000** a second, **kill a server** and keep errors under **1%**.", "rps": 5e3, "killed": true, "err": 1, "win": "Spare capacity means one dead server does not hurt anyone." }] } } });

// src/js/14-queues.js
{
  let run = function(c, n, seed, keep = true) {
    let web, job;
    const J = { made: 0, lost: 0, twice: 0, work: 0, aside: 0, tries: 0, waits: [] };
    const q = kPlay({
      n,
      rate: c.rps,
      seed,
      keep,
      setup(s) {
        web = s.st("web", WEB);
        job = s.st("w", c.w);
      },
      *make(r, s) {
        const from = "q", bad = s.R() < c.poison;
        yield ["go", "u", "web", RTT / 2];
        if (!c.q) {
          yield ["in", web, TAKE + s.exp(JOB), "u"];
          yield ["back", "u", "web", RTT / 2];
          return;
        }
        yield ["in", web, TAKE, "u"];
        yield ["go", "web", "q", 4, "ask", 15];
        const t0 = s.t;
        let printed = 0;
        const tryJob = (k) => s.side(function* (x) {
          yield ["take", job, from];
          if (k === 1) J.waits.push([t0, s.t - t0]);
          J.tries++;
          yield ["go", from, "w", 1, "up", 40];
          const dies = s.R() < c.crash, half = dies && s.R() < 0.5, ms = c.once && printed ? 5 : s.exp(JOB);
          yield half ? ms * 0.5 : ms;
          J.work += half ? ms * 0.5 : ms;
          s.free(job);
          if (!half && !bad && !(c.once && printed)) {
            if (printed) J.twice++;
            else J.made++;
            printed = 1;
          }
          if (!dies && !bad) {
            if (c.ack) yield ["back", from, "w", 1, "res", 40];
            return;
          }
          if (!c.ack) {
            if (!printed) J.lost++;
            return;
          }
          if (bad) yield ["back", from, "w", 1, "fail", 40];
          if (bad && c.dlq && k >= 5) {
            J.aside++;
            yield ["go", "q", "dlq", 40, "fail"];
            return;
          }
          yield bad ? BACK / 2 : BACK;
          if (s.on()) tryJob(k + 1);
        });
        tryJob(1);
        yield ["back", "web", "q", 4];
        yield ["back", "u", "web", RTT / 2];
      }
    });
    q.J = J;
    return q;
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", "Shoppers", 0, tight && c.q && !c.off ? -1.15 : 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c), low = tight && c.q ? 1.15 : 0;
    N.push(kPart("web", "app", tight && c.q ? "Web" : "Web server", c.q ? 2.9 : 4, low, Object.assign(kLoad(M.webBusy), low ? { tag: "" } : {})));
    E.push(["u", "web"]);
    if (!c.q) return { nodes: N, edges: E };
    N.push(kPart("q", "queue", tight ? "Queue" : "Print queue", 5.7, -low, { tag: M.grow ? `+${kN(M.grow)} a second` : "keeps up", state: M.never ? "over" : M.grow ? "hot" : "ok" }));
    E.push(["web", "q"]);
    N.push(kPart("w", "worker", `Workers ×${c.w}`, 8.6, low, { n: Math.min(6, c.w), tag: M.busy >= 1 ? "all busy" : kPct(M.busy) + " busy", state: M.busy >= 1 ? "hot" : kLoad(M.busy).state }));
    E.push(["q", "w"]);
    if (c.dlq) {
      N.push(kPart("dlq", "queue", tight ? "Set aside" : "Set aside to look at", 5.9, 2.7 + low, { low: 1, tag: kPct(M.aside) + " of jobs" }));
      E.push(["q", "dlq"]);
    }
    return { nodes: N, edges: E };
  };
  const RTT = 40, WEB = 12, TAKE = 10, JOB = 400, BACK = 2e3, SPIKE = 600;
  const base = { rps: 10, q: 0, w: 6, ack: 0, crash: 0, once: 0, poison: 0, dlq: 0 };
  const solve = kKeep((c) => {
    const each = TAKE + (c.q ? 0 : JOB), webCap = WEB * 1e3 / each, jobCap = c.w * 1e3 / JOB, o = { webBusy: c.rps / webCap, jobCap, webCap, grow: 0, lost: 0, twice: 0, aside: 0, left: 0 };
    if (!c.q) return c.rps >= webCap ? Object.assign(o, { stuck: true, out: webCap, bad: 0, busy: o.webBusy, cap: webCap }) : Object.assign(kStats(run(c, 12e3, 7, false), c.rps), o, { busy: o.webBusy });
    const q = run(c, 9e3, 7, false), J = q.J, T = q.filter((r) => !r.bg), sec = T[T.length - 1].t0 / 1e3, late = J.waits.filter((x) => x[0] > sec * 600), n = T.length;
    const again = c.poison && c.ack && !c.dlq, per = (1 - c.poison) * (1 / (1 - (c.ack ? c.crash : 0))) + c.poison * (c.ack ? 5 : 1), busy = again ? Infinity : c.rps * per / jobCap;
    return Object.assign(kStats(T, c.rps), o, { busy, grow: Math.max(0, busy === Infinity ? c.rps - jobCap * 0.5 : c.rps - jobCap / per), never: !!again, lost: J.lost / n, twice: J.twice / n, aside: J.aside / n, jobWait: late.length && busy < 1 ? late.reduce((a, x) => a + x[1], 0) / late.length : Infinity, tries: J.tries / n });
  });
  const rush = (c, M) => {
    const calm = 10, peak = Math.max(0, c.rps - M.jobCap) * SPIKE, rest = M.jobCap - calm;
    return { peak, drain: peak ? rest > 0 ? peak / rest : Infinity : 0 };
  };
  const PANELS = {
    time: (c, M) => ["What the shopper waits for", kRow("The way there and back", RTT + " ms") + kRow("Take the order", TAKE + " ms") + kRow("Prepare the print", c.q ? "later" : JOB + " ms", c.q ? "good" : "bad") + kRow("Web server can take", kN(M.webCap) + "/s", M.webBusy >= 1 ? "bad" : "good")],
    rush: (c, M) => {
      const R = rush(c, M), end = SPIKE + (isFinite(R.drain) ? R.drain : 0), span = Math.max(1200, end * 1.05), P = [[0, 0], [SPIKE, R.peak], [end, isFinite(R.drain) ? 0 : R.peak], [span, isFinite(R.drain) ? 0 : R.peak]];
      return ["Jobs waiting: a 10-minute rush", (R.peak ? kCurve(P.map(([a, b]) => [a, b || 1e-3]), null, "start", Math.round(span / 60) + " min") : "") + kRow("Most in line", kN(R.peak)) + kRow("Empty again after", R.peak ? isFinite(R.drain) ? Math.round(end / 60) + " min" : "never" : "no line", isFinite(R.drain) ? "good" : "bad") + kRow("Orders refused", "0", "good")];
    },
    safe: (c, M) => ["Of 1,000 orders", kRow("Never printed", kN(M.lost * 1e3), M.lost > 1e-3 ? "bad" : "good") + kRow("Printed twice", kN(M.twice * 1e3), M.twice > 1e-3 ? "bad" : "good") + kRow("Workers that died", kN(c.crash * 1e3)) + (c.dlq ? kRow("Set aside", kN(M.aside * 1e3)) : "")],
    poison: (c, M) => ["Files that can never print", kRow("Of 1,000 orders", kN(c.poison * 1e3)) + kRow("Tries for each", c.dlq ? "5, then aside" : "no end", c.dlq ? "good" : "bad") + kRow("Workers needed", M.never ? "more every minute" : (M.busy * c.w).toFixed(1), M.never ? "bad" : "good") + kRow("Workers there", c.w)],
    sum: (c, M) => ["The whole design", kRow("Orders", kN(c.rps) + "/s") + kRow("Shoppers wait", kMs(M.p50), "good") + kRow("A print starts after", kMs(M.jobWait)) + kRow("Lost or doubled", kN((M.lost + M.twice) * 1e3) + " of 1,000", M.lost + M.twice > 1e-3 ? "bad" : "good")]
  };
  SD_LIVE.queues = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    slow: 12,
    legend: [["up", "a job"], ["fail", "failed"]],
    warm: () => 2500,
    cards: (c, M) => kCards(M, c.q ? [{ k: "busy", t: "Workers busy", v: Math.min(1, M.busy), fmt: kPct, tone: M.busy >= 1 ? "bad" : M.busy >= 0.8 ? "warm" : "good" }, { k: "lost", t: "Prints lost", v: M.lost, fmt: kPct, tone: M.lost > 1e-3 ? "bad" : "good" }] : [kBusyCard(M.busy, "Web server busy"), { k: "lost", t: "Prints lost", v: 0, fmt: kPct, tone: "good" }]),
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Orders", (v) => kN(v) + "/s"], ["q", "Prints are prepared", (v) => v ? "later, by workers" : "while they wait"], [(c) => c.q ? c.w : null, "Workers"], ["ack", "A job is gone when", (v) => v ? "reported done" : "handed out"], ["once", "Order numbers", (v) => v ? "remembered" : "not checked"], ["crash", "Workers that die", kPct], ["poison", "Broken files", kPct], ["dlq", "After five tries", (v) => v ? "set aside" : "try again"]], [["Half answered in", (M) => M.stuck ? Infinity : M.p50, (v) => v === Infinity ? "no limit" : kMs(v), true], ["Prints lost", (M) => M.lost, kPct, true], ["Printed twice", (M) => M.twice, kPct, true], ["Line grows by", (M) => M.grow, (v) => kN(v) + "/s", true]]),
    operate: {
      start: { rps: 10, crash: 0.05 },
      rps: [2, 100],
      rate: "Orders",
      counts: [{ k: "w", t: "Workers", unit: "worker", most: 48, when: (S) => S.q }],
      segs: [{ k: "q", t: "Prints are prepared", o: [[0, "While they wait"], [1, "Later"]] }, { k: "ack", t: "A job is gone when", when: (S) => S.q, o: [[0, "Handed out"], [1, "Reported done"]] }, { k: "once", t: "Remember finished orders", when: (S) => S.q && S.ack, o: [[0, "No"], [1, "Yes"]] }, { k: "crash", t: "Workers that die on a job", when: (S) => S.q, o: [[0, "None"], [0.05, "5%"], [0.2, "20%"]] }, { k: "poison", t: "Files that never print", when: (S) => S.q, o: [[0, "None"], [0.02, "2%"]] }, { k: "dlq", t: "After five tries", when: (S) => S.q && S.ack, o: [[0, "Try again"], [1, "Set aside"]] }],
      panels: [["time", "Waiting"], ["rush", "A rush"], ["safe", "Lost, twice"]],
      why(c, M) {
        if (!c.q) return M.stuck ? `Each order keeps the web server busy for ${TAKE + JOB} ms, so it can take **${kN(M.webCap)}** a second. ${kN(c.rps)} arrive, and shoppers stand in line for a print they do not even need yet.` : `Shoppers wait for the print to be prepared: most of their **${kMs(M.p50)}** is that. The web server can take only ${kN(M.webCap)} orders a second.`;
        if (M.never) return "Broken files fail, come back, and fail again, for ever. There are more of them every minute, until workers do nothing else.";
        const s = `Shoppers wait **${kMs(M.p50)}**, whatever the workers do. `;
        if (M.grow) return s + `But ${c.w} workers finish **${kN(M.jobCap)}** jobs a second and more arrive. The line grows by ${kN(M.grow)} a second: fine for a rush, not for ever.`;
        if (M.lost > 1e-3) return s + `A job is taken off the queue the moment it is handed out, so when its worker dies, nobody knows about it. **${kPct(M.lost)}** of prints are never made.`;
        if (M.twice > 1e-3) return s + `A worker that dies after printing cannot report it, so the job comes back. **${kPct(M.twice)}** are printed twice.`;
        return s + `The workers are ${kPct(M.busy)} busy and a print starts after ${kMs(M.jobWait)}. Nothing is lost and nothing is printed twice.`;
      },
      goals: [
        { text: "Take **50** orders a second and answer half of the shoppers in under **100 ms**.", test: (c, M) => c.rps >= 50 && !M.stuck && M.p50 < 100, win: "The shopper waits for the order. The print can wait for a worker." },
        { text: "Still at 50 or more: stop the line from **growing**.", test: (c, M) => c.rps >= 50 && c.q === 1 && M.busy < 1, win: "A queue hides a lack of workers for a while. Not for ever." },
        { text: "Workers die on **5%** of jobs or more. Lose **no** print.", test: (c, M) => c.q === 1 && c.crash >= 0.05 && M.lost < 1e-3 && !M.never && c.rps >= 10, win: "Gone only when done. That means some jobs are done twice." },
        { text: "And print **nothing twice**.", test: (c, M) => c.q === 1 && c.crash >= 0.05 && M.lost < 1e-3 && M.twice < 1e-3 && M.busy < 1, win: "At least once, plus a memory of what is done, is as good as exactly once." }
      ]
    }
  };
}
