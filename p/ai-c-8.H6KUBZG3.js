import {
  AI_DAY
} from "./c.Y5HVQOAR.js";
import {
  kaiEach,
  kaiSec,
  kaiUsd
} from "./c.6LWOTPDQ.js";
import "./c.IP2AQQSF.js";
import {
  SD_LIVE,
  aiServe,
  kAt,
  kBars,
  kDiff,
  kDots,
  kKeep,
  kLoad,
  kN,
  kPart,
  kPct,
  kPlay,
  kRow
} from "./c.ZRJI6443.js";
import {
  SD_CONCEPTS
} from "./c.FO75J3R7.js";
import "./c.MDPNK7B2.js";
import "./c.RWPEW3MO.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.ai.heavy.8.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "batch-inference": { "learn": { "idea": ["A live model API is sized for its **busiest hour** and keeps batches modest so every user sees fast tokens. Through the night it is mostly idle, already paid for.", "**Batch** (offline) work has no one watching each token. It can use **full batches** (more answers per GPU-hour), run in the live fleet's **quiet hours** through a queue, and finish by morning for close to no extra GPU cost.", "Batch work must **yield**: workers send at low priority, watch the fleet's queue and back off when live traffic rises. A queue with acknowledgements makes a million-document job restartable one document at a time."], "flow_title": "A nightly job", "flow": [{ "t": "Queue", "d": "one message per document" }, { "t": "Quiet hours", "d": "traffic under half the peak" }, { "t": "Full batches", "d": "about 200 instead of 16" }, { "t": "Yield", "d": "live users always first" }], "key": [{ "term": "Online inference", "means": "Answering a person who is waiting, token by token." }, { "term": "Batch inference", "means": "Processing many inputs nobody is watching, as fast and cheaply as possible." }, { "term": "Quiet hours", "means": "Times when live traffic leaves the fleet mostly idle." }, { "term": "Low priority", "means": "Work admitted only when live work leaves room." }], "numbers": ["8B on an H100, 2,000 + 200 tokens: batch 16 about **10.5** answers a second (about 130 tokens a second per user); a full batch of 203 about **14** (14 per user).", "1 million summaries: about **$182** through the live API, **$137** on rented GPUs, **$0** extra in quiet hours.", "Quiet hours fit about **18 million** summaries a night on this fleet."], "how_intro": "The chapters on the left, explained. Press Watch it to replay one.", "how": [{ "title": "Live API", "text": ["Small batches at the busiest time.", "Users wait behind the job."], "sim": "live" }, { "title": "Quiet hours", "text": ["Queue, full batches, overnight.", "No extra GPUs."], "sim": "live" }, { "title": "Yield", "text": ["Low priority, back off.", "Users always first."], "sim": "live" }], "choose": [{ "q": "Marketing wants every product description rewritten by tomorrow. How do you run it?", "option": [{ "name": "A queued job with full batches in the live fleet's quiet hours, at low priority", "grade": "Strong", "text": "No extra GPUs, no effect on users.", "sim": "live" }, { "name": "Through the live API right away", "grade": "Weak", "text": "Competes with users at the busiest time.", "sim": "live" }] }, { "q": "Live traffic arrives early while the job is running. What happens?", "option": [{ "name": "Workers back off; the rest waits for the next quiet window", "grade": "Strong", "text": "Users never pay for batch work.", "sim": "live" }, { "name": "The job keeps its speed to finish on time", "grade": "Weak", "text": "Users wait behind it." }] }], "tradeoffs": [{ "choice": "Batch size", "pick": "Full for jobs, modest for users", "over": "One size for both", "why": "Users need fast tokens; jobs need answers per GPU-hour." }, { "choice": "When", "pick": "Quiet hours", "over": "Now", "why": "The fleet is already paid for." }, { "choice": "Priority", "pick": "Live first", "over": "First come, first served", "why": "A person is waiting on one, not the other." }], "related": [], "interview": { "intro": "Show you separate work by who is waiting, and use the idle half of a fleet sized for its peak.", "when": ["Any bulk AI job: tagging, summarising, embedding a backlog.", "Asked how to cut GPU cost.", "A fleet with a strong daily pattern."], "say": [{ "weak": "We call the model API in a loop.", "strong": "A queue feeds low-priority workers that run full batches in the live fleet's quiet hours: 1 million summaries for no extra GPUs." }, { "weak": "Batch jobs need their own cluster.", "strong": "The live fleet is sized for its peak and idle at night; the job uses that, and backs off when users return." }], "traps": ["Bulk jobs through the live API at peak.", "No priority between live and batch work.", "Jobs that cannot restart from the middle."] }, "check": [{ "q": "Why can batch jobs use bigger batches than live traffic?", "options": ["Different hardware", "Nobody is waiting on each token", "They use a smaller model"], "answer": 1, "why": "Per-request speed does not matter; throughput does." }, { "q": "Where does the cheap capacity for batch work come from?", "options": ["Free GPUs", "The live fleet's quiet hours", "Smaller prompts"], "answer": 1, "why": "A fleet sized for its peak is idle off-peak." }, { "q": "What should batch workers do when live traffic rises?", "options": ["Speed up", "Back off", "Stop forever"], "answer": 1, "why": "Users first." }, { "q": "Why put a million-document job in a queue?", "options": ["Queues are faster", "Each document can be retried alone, and workers can pause and resume", "The model needs it"], "answer": 1, "why": "A crash costs one document, not the whole job." }] }, "sim": [{ "id": "live", "title": "Work that can wait, live", "live": "batch-inference", "intro": "Your chat is doing well, and there are enough GPUs for the busiest hour of the day. Then a colleague comes by. They need short summaries of a million documents, by tomorrow morning, and they know your address.", "outro": "A line, full batches, the quiet hours, and people always first. Now you have the job and the clock.", "step": [{ "from": "users", "to": "api", "msg": "At ten o'clock", "kind": "how it works", "t": "Quick answers for people", "say": "It is ten in the morning, and people ask **380 questions a second**. Each GPU writes only 16 answers side by side, so everybody gets their words quickly. The GPUs are two thirds busy. The rest is there for the busiest moment.", "idea": "People are watching. So speed counts.", "panel": "live" }, { "from": "users", "to": "api", "msg": "The front door", "kind": "problem", "t": "A million documents between the people", "say": "Your colleague simply sends the documents **to the same address**, 250 a second. For the GPUs they look like questions. Now more comes in than they can do, and people stand in line behind documents that nobody will read today.", "idea": "One guest orders for a thousand, at noon.", "set": { "job": "front" }, "panel": "front" }, { "from": "users", "to": "api", "msg": "Who is waiting?", "kind": "insight", "t": "Nobody, until tomorrow", "say": "A person looks at the screen. **Nobody looks at a summary** being written. And see what the day looks like: at night, people ask almost nothing. The GPUs stand there, and you pay for them all the same.", "idea": "Work that can wait, and machines that wait.", "panel": "day" }, { "from": "users", "to": "api", "msg": "A line", "kind": "solution", "t": "Taken in at once, done later", "say": "So the documents go **into a line**. The job is accepted at once, with a time when it will be ready. Workers will take from the line, but only when it is quiet. Now it is ten o'clock, so they wait. People notice nothing any more.", "idea": "Yes, and not now.", "set": { "job": "line" }, "panel": "line" }, { "from": "users", "to": "api", "msg": "At night", "kind": "how it works", "t": "Full batches, because nobody watches", "say": "At eleven at night it is quiet, and the workers begin. Each GPU now takes **203 documents side by side** instead of 16. Each one goes more slowly, but all together they get a third more done.", "idea": "A bus is slower than a taxi, and moves more people.", "set": { "rps": 160, "clock": "23:00" }, "panel": "full" }, { "from": "users", "to": "api", "msg": "Before one o'clock", "kind": "improvement", "t": "A million, and nothing more to pay", "say": "The job uses what would stand idle. **A million documents** are done within an hour, and a whole night has room for many millions. No GPU was bought for it, and none was rented.", "idea": "The ovens were hot anyway.", "panel": "night" }, { "from": "users", "to": "api", "msg": "Too early", "kind": "problem", "t": "People come, and the job does not stop", "say": "Then a morning comes when people are **there earlier than usual**. The job does not look up. It keeps its share of the GPUs, and what is left is not enough for the people. They wait again.", "idea": "A guest who stays when the family wants to eat.", "set": { "rps": 240, "clock": "6:30", "give": 0 }, "panel": "give" }, { "from": "users", "to": "api", "msg": "Step back", "kind": "solution", "t": "People first, always", "say": "Now the workers **watch how many people are asking**. If it gets busy, they take nothing new from the line, and what they have begun is done after some seconds. The rest waits for the next quiet hour. That is what the line is for.", "idea": "What can wait, waits again.", "set": { "give": 1 }, "panel": "give" }, { "from": "users", "to": "api", "msg": "A machine dies", "kind": "problem", "t": "Must it start all over?", "say": "In the third night **a GPU dies** in the middle of the job. If the million were one large piece, everything would be lost. But each summary is written away as soon as it is ready. Only what it had in hand goes back into the line.", "idea": "Small pieces make small losses.", "set": { "dead": 1, "rps": 160, "clock": "2:00" }, "panel": "dead" }, { "from": "users", "to": "api", "msg": "In a hurry?", "kind": "trade-off", "t": "Three ways to pay for it", "say": "If it has to be ready **in an hour**, the night is no help. Then you rent GPUs for the job alone, with full batches, and give them back afterwards. That is still cheaper than the front door, and it does not disturb anybody.", "idea": "Ask first: until when do you need it?", "set": { "dead": 0 }, "panel": "price" }, { "from": "users", "to": "api", "msg": "All together", "kind": "complete design", "t": "The complete design", "say": "People come in at the front and are **served at once**. Everything else goes into a line and takes what they leave. The same GPUs do both, and they are busy day and night.", "idea": "The colleague has a million summaries. Nobody has noticed.", "panel": "sum" }] }], "play": { "intro": "Live traffic and a nightly job share one fleet at batch 16. Capacities come from this module's GPU model (2,000-token prompts, 200-token answers). The lab shows what full batches and quiet hours change.", "rps": 300, "flow": [{ "name": "Live users", "share": 0.8, "path": ["users", "api", "gpu"] }, { "name": "Batch job", "share": 0.2, "path": ["sched", "queue", "workers", "gpu"] }], "node": [{ "id": "api", "n": 2 }, { "id": "workers", "n": 2 }, { "id": "gpu", "n": 40, "max": 120, "serve": { "gpu": "h100", "model": "8b", "prompt": 2e3, "output": 200, "batch": 16 } }], "goal": [{ "text": "Push traffic until the **GPU fleet** goes past 100%.", "overload": "gpu", "hold": 2 }, { "text": "Carry **600** a second (users and job) with under **1%** errors.", "rps": 600, "err": 1, "win": "About 72 copies at batch 16. Moving the job to quiet hours takes its share off the peak." }, { "text": "At **500** a second, **kill a server** and keep errors under **1%**.", "rps": 500, "killed": true, "err": 1 }] } } });

// src/js/14-batch-inference.js
{
  let run = function(c, n, seed, keep = true) {
    const M = solve(c), z = keep ? thin(c) : 1, H = 260, gen = LIVE.gen * 1e3, seats = M.stuck ? Math.max(3, Math.round(16 * N / z * 0.72)) : 1e6;
    let G = null, W = null;
    return kPlay({
      n,
      rate: c.rps / z,
      seed,
      keep,
      setup(s) {
        G = s.st("gpu", seats);
        W = s.st("gw", 1e6);
        if (!keep || c.job === "none") return;
        const each = Z * 1e3 / Math.max(1, M.doc), front = c.job === "front", own = c.rent ? "own" : "gpu", K = s.st(own, 1e6);
        if (M.doc) for (let i = 1; i * each < n * 1e3 * z / c.rps + 9e3; i++) s.at(i * each, () => s.side(function* () {
          if (front) {
            yield ["go", "jobs", "app", H, "up"];
            yield ["go", "app", "gpu", H, "up"];
            yield ["take", G, "app"];
            yield gen;
            s.free(G);
            yield ["back", "app", "gpu", H, "res"];
            yield ["back", "jobs", "app", H, "res"];
          } else {
            yield ["go", "line", "wk", H, "up"];
            yield ["go", "wk", own, H, "up"];
            yield ["in", K, 700, "wk", "up"];
            yield ["go", own, "out", H, "res"];
          }
        }));
      },
      *make(r, s) {
        yield ["go", "u", "app", H, "req"];
        yield ["go", "app", "gpu", H, "req"];
        yield ["take", G, "app"];
        yield gen;
        s.free(G);
        yield ["back", "app", "gpu", H, "res"];
        yield ["back", "u", "app", H, "res"];
      }
    });
  }, scene = function(c, tight) {
    const N0 = [kPart("u", "client", "People", ...kAt(0, -0.6), { tag: c.clock })], E = [];
    if (c.off) return { nodes: N0, edges: E };
    const M = solve(c), line = c.job === "line";
    N0.push(kPart("app", "app", "The service", ...kAt(3.1, -0.6)), kPart("gpu", "gpu", `${N} GPUs`, ...kAt(6.6, -0.6), Object.assign({ n: 4 }, kLoad(M.use), c.dead ? { tag: "one has died" } : {})));
    E.push(["u", "app"], ["app", "gpu"]);
    if (c.job === "front") {
      N0.push(kPart("jobs", "app", "A big job", ...kAt(1.1, 2.4), { small: 1, state: "warm", tag: FRONT + "/s" }));
      E.push(["jobs", "app"]);
    }
    if (line) {
      N0.push(kPart("line", "queue", tight ? "Line" : "Documents", ...kAt(0.8, 2.4), { tag: "1M" }), kPart("wk", "worker", "Workers", ...kAt(3.9, 2.4), { low: 1, tag: M.doc ? Math.round(M.doc) + "/s" : "waiting for night", state: M.doc ? "ok" : "warm" }), kPart("out", "blob", "Summaries", ...kAt(8.6, c.rent ? 1 : 1.9), { small: 1 }));
      E.push(["line", "wk"]);
      if (c.rent) {
        N0.push(kPart("own", "gpu", `${c.rent} rented`, ...kAt(6.4, 3.4), { low: 1, small: 1, n: Math.min(3, c.rent), tag: "full batches" }));
        E.push(["wk", "own"], ["own", "out"]);
      } else E.push(["wk", "gpu"], ["gpu", "out"]);
    }
    return { nodes: N0, edges: E };
  };
  const P = 2e3, O = 200, PEAK = 400, FRONT = 250, SPARE = 0.1, JOB = 1e6;
  const LIVE = aiServe({ prompt: P, output: O, batch: 16 }), FULL = aiServe({ prompt: P, output: O }), N = Math.ceil(PEAK / LIVE.rps / 0.7), CAP = N * LIVE.rps;
  const base = { rps: 380, job: "none", clock: "10:00", give: 1, dead: 0, rent: 0 };
  const free = (rps, give) => Math.max(0, 1 - rps / CAP - (give ? SPARE : 0));
  const solve = kKeep((c) => {
    const quiet = c.rps <= PEAK / 2, on = c.job === "line" && (quiet || !c.give), fr = on && !c.rent ? c.give ? free(c.rps, 1) : 0.7 : 0, doc = c.job === "front" ? FRONT : c.rent ? c.rent * FULL.rps : fr * N * FULL.rps;
    const people = c.rps / CAP, use = people + (c.job === "front" ? FRONT / CAP : fr), stuck = use >= 1, S = LIVE, wait = stuck ? NaN : S.prefill + S.step;
    const night = AI_DAY.reduce((s, f) => s + (f <= 0.5 ? free(PEAK * f, 1) * N * FULL.rps * 3600 : 0), 0), hours2 = c.job === "none" ? 0 : doc ? JOB / doc / 3600 : Infinity;
    const o = { people, use, busy: use, doc, hours: hours2, wait, night, free: fr, quiet, usd: c.job === "none" ? 0 : c.job === "front" ? JOB * kaiEach(LIVE) : c.rent ? JOB * kaiEach(FULL) : 0, bad: 0 };
    return stuck ? Object.assign(o, { stuck: true, come: c.rps + (c.job === "front" ? FRONT : 0), out: CAP * Math.min(1, (c.rps + 0) / CAP + 1e-3) }) : o;
  });
  const thin = (c) => Math.max(1, Math.round(c.rps / 7)), Z = 40;
  const like = (c, o) => solve(Object.assign({}, c, o)), hours = (h) => !isFinite(h) ? "not yet" : h < 1 ? Math.round(h * 60) + " min" : h.toFixed(1).replace(/\.0$/, "") + " h";
  const day = (h) => [["Midnight", AI_DAY[0]], ["4:00", AI_DAY[4]], ["8:00", AI_DAY[8]], ["Noon", AI_DAY[12]], ["20:00", AI_DAY[20]], ["23:00", AI_DAY[23]]].map(([t, f]) => [t, f, Math.round(PEAK * f) + "/s", f <= 0.5 ? "good" : ""]);
  const PANELS = {
    live: (c, M) => ["For people", kRow("Questions", kN(c.rps) + "/s") + kRow("GPUs", String(N)) + kRow("They are", kPct(M.people) + " busy") + kRow("Side by side", LIVE.batch + " answers") + kRow("Each gets", Math.round(LIVE.perUser) + " tokens a second", "good") + kRow("First token", kaiSec(M.wait), "good")],
    front: (c, M) => ["Through the front door", kBars([["People", c.rps, kN(c.rps) + "/s", "good"], ["The job", FRONT, FRONT + "/s", "bad"], ["They can do", CAP, Math.round(CAP) + "/s"]]) + kRow("Together", M.stuck ? "too much" : "it fits", M.stuck ? "bad" : "good") + kRow("People", M.stuck ? "wait in line with it" : "notice nothing", M.stuck ? "bad" : "good") + kRow("It would cost", kaiUsd(JOB * kaiEach(LIVE)), "warm")],
    day: () => ["A day on these GPUs", kBars(day()) + kRow("Paid for", "all 24 hours", "warm") + kRow("Watching a summary", "nobody", "good")],
    line: (c, M) => ["It waits its turn", kRow("Documents in the line", kN(JOB)) + kRow("Accepted", "at once", "good") + kRow("Now it is", c.clock) + kRow("The job does", M.doc ? Math.round(M.doc) + "/s" : "nothing", M.doc ? "good" : "") + kRow("GPUs", kPct(M.use) + " busy") + kRow("People", M.stuck ? "wait" : "notice nothing", M.stuck ? "bad" : "good")],
    full: (c, M) => ["Nobody is watching", kBars([["For people", LIVE.rps, LIVE.rps.toFixed(1) + "/s"], ["For the job", FULL.rps, FULL.rps.toFixed(1) + "/s", "good"]]) + kRow("Side by side", `${LIVE.batch} or ${FULL.batch}`) + kRow("Each gets", `${Math.round(LIVE.perUser)} or ${Math.round(FULL.perUser)} tokens/s`, "warm") + kRow("A summary takes", kaiSec(FULL.gen)) + kRow("That matters to", "nobody", "good")],
    night: (c, M) => ["One night", kRow("The job does", Math.round(M.doc) + "/s", "good") + kRow("A million take", hours(M.hours), "good") + kRow("A night has room for", kN(M.night), "good") + kRow("More GPUs", "none", "good") + kRow("It costs more", "$0", "good")],
    give: (c, M) => ["People come early", kRow("They ask", kN(c.rps) + "/s") + kBars([["People", M.people, kPct(M.people), "good"], ["The job", M.free, kPct(M.free), M.free ? "bad" : ""]]) + kRow("The job", c.give ? "steps back" : "does not stop", c.give ? "good" : "bad") + kRow("First token", M.stuck ? "later and later" : kaiSec(M.wait), M.stuck ? "bad" : "good") + kRow("The rest", "the next night")],
    dead: (c) => ["A machine dies", kRow("Done so far", "is in the store", "good") + kRow("Lost", "what it had in hand") + kRow("That is", "about " + FULL.batch + " summaries") + kRow("They go", "back into the line", "good") + kRow("Twice?", "the same file again", "good") + kRow("One bad document", "is set aside", "warm")],
    price: (c, M) => ["A million summaries", kBars([["Front door", JOB * kaiEach(LIVE), kaiUsd(JOB * kaiEach(LIVE)), "bad", c.job === "front"], ["Rented GPUs", JOB * kaiEach(FULL), kaiUsd(JOB * kaiEach(FULL)), "", !!c.rent], ["Quiet hours", 0, "$0", "good", c.job === "line" && !c.rent]]) + kRow("Rented, 3 GPUs", hours(JOB / 3 / FULL.rps / 3600)) + kRow("At night", "by the morning", "good") + kRow("Needed in an hour?", "then rent", "warm")],
    sum: (c, M) => ["The whole design", kRow("People", "always first", "good") + kRow("First token", kaiSec(M.wait), "good") + kRow("The job does", Math.round(M.doc) + "/s") + kRow("A million take", hours(M.hours), "good") + kRow("GPUs", kPct(M.use) + " busy", "good") + kRow("It costs more", "$0", "good")]
  };
  SD_LIVE["batch-inference"] = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    slow: 1,
    thin,
    legend: [["up", "a document"]],
    warm: () => 6e3,
    cards: (c, M) => [{ k: "wait", t: "People’s first token", v: M.wait, fmt: (v) => isFinite(v) ? kaiSec(v) : "never", tone: isFinite(M.wait) ? "good" : "bad" }, { k: "busy", t: "GPUs", v: M.use, fmt: (v) => kPct(v) + " busy", tone: M.use >= 1 ? "bad" : "" }, { k: "doc", t: "Documents", v: M.doc, fmt: (v) => v ? Math.round(v) + "/s" : "none", tone: M.doc ? "good" : "" }, { k: "hours", t: "A million take", v: M.hours, fmt: (v) => v === 0 ? "–" : hours(v), tone: "" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["clock", "It is"], ["rps", "People ask", (v) => kN(v) + "/s"], ["job", "The job", (v) => ({ none: "is not there yet", front: "uses the front door", line: "waits in a line" })[v]], ["give", "When people come", (v) => v ? "the job steps back" : "the job goes on"], ["dead", "One machine", (v) => v ? "dies" : "is replaced"], ["rent", "Rented GPUs", kN]], [["GPUs", (M) => M.use, (v) => kPct(v) + " busy", true], ["Documents", (M) => M.doc, (v) => v ? Math.round(v) + "/s" : "none", false], ["People’s first token", (M) => M.stuck ? null : M.wait, kaiSec, true]]),
    operate: {
      start: { job: "front", rps: 300, clock: "your hour" },
      rps: [20, 500],
      rate: "People ask",
      panels: [["front", "The load"], ["full", "The batches"], ["give", "Who goes first"], ["price", "The price"]],
      counts: [{ k: "rent", t: "Rented GPUs", least: 0, most: 12, when: (S) => S.job === "line" }],
      segs: [{ k: "job", t: "The job", o: [["none", "Not there"], ["front", "Front door"], ["line", "In a line"]] }, { k: "give", t: "When people come", when: (S) => S.job === "line", o: [[1, "It steps back"], [0, "It goes on"]] }],
      why(c, M) {
        if (M.stuck) return `People need ${kPct(M.people)} of the GPUs, and the job takes the rest and more. **People wait** in a line behind documents that nobody is looking at.`;
        if (c.job === "none") return `People use **${kPct(M.people)}** of ${N} GPUs. The rest stands there and is paid for.`;
        if (c.job === "front") return `It fits just now, with the GPUs ${kPct(M.use)} busy. But the job runs in **small batches**, as if somebody were watching, and costs ${kaiUsd(M.usd)}.`;
        if (c.rent) return `${c.rent} rented GPUs do nothing else, with full batches. A million documents take **${hours(M.hours)}** and cost ${kaiUsd(M.usd)}, and people notice nothing.`;
        return M.doc ? `People use ${kPct(M.people)}, and the job takes **${kPct(M.free)}** that would stand idle. A million documents take ${hours(M.hours)} and cost nothing more.` : `People ask more than half of what they do in the busiest hour. So the job **waits** until it is quiet.`;
      },
      goals: [
        { text: "Run the job, and let **nobody wait**.", test: (c, M) => c.job !== "none" && !M.stuck && M.doc > 0 && c.job !== "front", win: "It takes what is left, or gets its own." },
        { text: "Do the million in **under half an hour**, for **no extra money**.", test: (c, M) => M.hours < 0.5 && !c.rent && c.job === "line" && c.give && !M.stuck, win: "At night the GPUs are there anyway." },
        { text: "It is the busy hour: **400 questions** a second, and the job must be done **in 3 hours**.", test: (c, M) => c.rps >= 392 && M.hours < 3 && !M.stuck, win: "When it cannot wait, it needs machines of its own." }
      ]
    }
  };
}
