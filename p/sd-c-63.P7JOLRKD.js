import "./c.357AGG2H.js";
import {
  SD_LIVE,
  kAt,
  kBars,
  kDiff,
  kDots,
  kKeep,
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
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.heavy.63.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "stream-processing": { "learn": { "idea": ["A **stream processor** reads events from a log as they arrive and keeps **state**, such as a counter per ad and minute, in memory. It writes a small result for each **window** of time instead of storing every event in a database and summing later.", "Count by **event time**, when the thing happened, not arrival time. Because events arrive late and out of order, the processor uses a **watermark**: 'I have probably seen everything before time T'. A window closes when the watermark passes its end. A bigger margin catches more late events and delays every result by that much. Events later still are dropped or sent as corrections.", "To survive crashes, the processor saves a **checkpoint** of its state together with its position in the log. After a crash it restores both and re-reads from that position, so each event affects the counts once: **exactly-once** results. Writing results as upserts keyed by window keeps repeated writes harmless."], "flow_title": "What happens to one click", "flow": [{ "t": "Append", "d": "the API writes it to the log" }, { "t": "Read", "d": "the processor reads its partition in order" }, { "t": "Window", "d": "add it to the bucket of its event time" }, { "t": "Watermark", "d": "close buckets that are surely complete" }, { "t": "Emit", "d": "upsert one row per window" }], "key": [{ "term": "Event time", "means": "When the thing happened, recorded by the device. Results should be grouped by this." }, { "term": "Tumbling window", "means": "Fixed, non-overlapping buckets of time, such as each minute." }, { "term": "Sliding window", "means": "Overlapping buckets, such as the last 5 minutes, updated every minute." }, { "term": "Watermark", "means": "The processor's estimate that no older events are still coming. A window closes when it passes the window's end." }, { "term": "Checkpoint", "means": "A saved copy of the processor's state and its log position, taken together." }, { "term": "Exactly-once", "means": "Each event changes the results once, even after crashes and replays." }], "numbers": ["One Flink task slot can count about **tens of thousands** of simple events a second; add slots and log partitions to go further.", "Checkpoints every **10 seconds** are common; a crash re-reads at most that much.", "Most mobile events arrive within **a few seconds**, but a few arrive **minutes** or hours late."], "how_intro": "The three chapters, plus when a stream is the wrong tool.", "how": [{ "title": "Windows turn a stream into rows", "text": ["Each event is added to the bucket of its event time. When a bucket is complete, the processor writes one row and frees the memory. Millions of events become a few rows a minute."], "sim": "live" }, { "title": "Late events and watermarks", "text": ["A watermark of W seconds waits W seconds past a window's end before closing it. Bigger W: more late events counted, later results. Events after the window closes are dropped or sent as updates; choose on purpose."], "sim": "live" }, { "title": "Checkpoints give exactly-once", "text": ["Saving state and log position together means a restart resumes exactly where the saved state left off. Re-reading the log is safe because the counts were rolled back too. Upserts keyed by window make writes repeatable."], "sim": "live" }, { "title": "When not to stream", "text": ["If an answer can be an hour old, a batch job over the raw files is simpler and cheaper. Streams are for answers needed within seconds: live dashboards, fraud checks, trending lists, alerts."] }], "choose": [{ "q": "Advertisers pay per click and want clicks per minute on a dashboard, live. 100,000 clicks a second. What do you build?", "option": [{ "name": "Insert every click into Postgres and run SUM queries", "grade": "Weak", "text": "100,000 inserts a second into one database, and every dashboard query scans millions of rows." }, { "name": "Clicks into Kafka, Flink counting per ad per minute, rows into ClickHouse, nightly recount from S3", "grade": "Strong", "text": "Live numbers within seconds, a tiny write load on the store, and a batch check before billing.", "sim": "live" }, { "name": "A nightly Spark job only", "grade": "Good", "text": "Correct and cheap, but advertisers see yesterday's numbers, not this minute's." }] }, { "q": "Phones on trains send clicks up to 2 minutes late. Advertisers see 12:00 within 5 seconds and complain later that it changed. What should you do?", "option": [{ "name": "Count by arrival time so numbers never change", "grade": "Weak", "text": "Numbers stop changing because they are wrong: clicks land in the wrong minute.", "sim": "live" }, { "name": "Watermark of a few seconds, then send late clicks as corrections, and show a minute as final after 2 minutes", "grade": "Strong", "text": "Quick first numbers, correct final numbers, and the dashboard says which is which.", "sim": "live" }, { "name": "Wait 2 minutes before showing any minute", "grade": "Good", "text": "Correct first time, but every number is 2 minutes late." }] }], "tradeoffs": [{ "choice": "Watermark margin", "pick": "a few seconds, plus corrections for late events", "over": "a long margin", "why": "Fast results that are fixed later, instead of slow results for everyone." }, { "choice": "Live numbers", "pick": "a stream, checked by a nightly batch recount", "over": "a stream alone", "why": "A cheap second count catches bugs before money changes hands." }], "related": ["ad-clicks", "top-k", "metrics", "warehouse-tracking", "api-metering"], "interview": { "intro": "When a problem asks for counts, rankings or alerts in real time, draw a log and a stream processor, and talk about time and failure.", "when": ["Counting or ranking things as they happen: clicks, views, trending items.", "Real-time alerts or fraud checks over recent events.", "Any design where a batch job would be too slow for the users."], "say": [{ "weak": "We use Kafka and Flink to count clicks.", "strong": "Clicks go into Kafka partitioned by ad_id; Flink keeps tumbling one-minute counts by event time with a 10-second watermark, checkpoints every 10 seconds, and upserts rows into ClickHouse; late clicks within an hour come through as corrections." }, { "weak": "It is exactly-once.", "strong": "Exactly-once comes from checkpointing state with the Kafka offsets and writing idempotent upserts keyed by ad and minute; a nightly Spark job recounts from S3 before invoicing." }], "traps": ["Grouping by arrival time instead of event time.", "Ignoring late events, or never saying what happens to them.", "Writing every raw event to the database the dashboard reads from."] }, "check": [{ "q": "Which time should click counts be grouped by?", "options": ["When the click reached our servers", "When the click happened on the phone", "When the dashboard was opened"], "answer": 1, "why": "Event time is what users and advertisers mean." }, { "q": "What does a watermark of 30 seconds do?", "options": ["Deletes events older than 30 seconds", "Keeps a window open until events 30 seconds past its end are seen", "Writes a checkpoint every 30 seconds"], "answer": 1, "why": "It waits for stragglers before closing a window." }, { "q": "Why are state and log position checkpointed together?", "options": ["To save disk space", "So a restart neither misses nor double counts events", "Because Kafka requires it"], "answer": 1, "why": "Restoring both rolls the counts and the reading position back to the same moment." }, { "q": "What is a tumbling window?", "options": ["Fixed, non-overlapping buckets of time", "A window that shrinks when it is busy", "The last N events"], "answer": 0, "why": "Like one bucket per minute." }] }, "sim": [{ "id": "live", "title": "Stream processing, live", "live": "stream-processing", "intro": "A taxi app wants to know how many rides start in every ten seconds, right now, to set the price. Rides come in all the time, so there is never a moment when all of them are there. And some phones are in a tunnel.", "outro": "You counted rides when they arrived, then when they started, waited for the late ones, corrected results, and survived a crash. Now set the counter yourself.", "step": [{ "from": "phones", "to": "api", "msg": "Count in windows", "kind": "how it works", "t": "Ten seconds at a time", "say": "Rides flow into a stream, and a counter reads them. It counts for ten seconds, writes the number on the board, and starts at zero. Such a piece of time is a **window**.", "idea": "An endless stream, cut into windows.", "panel": "count" }, { "from": "phones", "to": "api", "msg": "Tunnels", "kind": "problem", "t": "Some come late", "say": "One phone in five has no signal for a while and sends its ride later. The counter puts it into the window in which it **arrives**. So one window has too few rides, and the next too many.", "idea": "Late rides land in the wrong window.", "set": { "tunnel": 1 }, "panel": "count" }, { "from": "phones", "to": "api", "msg": "The time of the ride", "kind": "solution", "t": "Look at when it started", "say": "Each ride carries the time at which it started. The counter now uses that. A ride from 12:00:07 belongs to 12:00:00, whenever it arrives. People call this **event time**.", "idea": "What counts is when it happened.", "set": { "by": "event" }, "panel": "one" }, { "from": "phones", "to": "api", "msg": "When is it over?", "kind": "problem", "t": "The window is closed", "say": "The window ends, and the counter writes the number at once. The rides that are still in a tunnel come to a closed window and are dropped.", "idea": "You cannot know who is still on the way.", "panel": "count" }, { "from": "phones", "to": "api", "msg": "Wait a little", "kind": "solution", "t": "Keep the window open", "say": "Each window now stays open five seconds longer. The mark that says “I think all up to here have come” is the **watermark**. More rides make it in time.", "idea": "Say how long you are ready to wait.", "set": { "wait": 5e3 }, "panel": "wait" }, { "from": "phones", "to": "api", "msg": "Wait longer?", "kind": "trade-off", "t": "Right or quick", "say": "With a minute nearly every ride makes it. But the price is a minute old, and seven windows are open in memory. For a price that is too late, for an invoice it would be fine.", "idea": "More patience, better numbers, older news.", "set": { "wait": 6e4 }, "panel": "wait" }, { "from": "phones", "to": "api", "msg": "First quick, then right", "kind": "improvement", "t": "Correct it later", "say": "Now the counter writes a first number after five seconds, and **corrects** it when late rides come. The price is quick, and the report in the evening is right. The board must be able to replace a number.", "idea": "A number may be better later.", "set": { "wait": 5e3, "fix": 1 }, "panel": "fix" }, { "from": "phones", "to": "api", "msg": "It dies", "kind": "problem", "t": "Everything was in its head", "say": "Once a minute the counter crashes. The rides are still in the stream, but what it had counted in this window was only in memory. It starts at zero in the middle of the window.", "idea": "A counter has a memory, and memory gets lost.", "set": { "crash": 1 }, "panel": "crash" }, { "from": "phones", "to": "api", "msg": "Save and read again", "kind": "solution", "t": "Back to the last mark", "say": "Every five seconds it saves its counts, together with its place in the stream. After a crash it takes the last saved counts and reads on **from that place**. Nothing is missing, and nothing counts twice.", "idea": "Save the counts and the place together.", "set": { "snap": 1 }, "panel": "crash" }, { "from": "phones", "to": "api", "msg": "The whole design", "kind": "complete design", "t": "Always a bit behind, and right", "say": "Count by the time it happened, wait a little, correct later, save as you go. And if ten seconds are not needed, count once in the night. That is much simpler.", "idea": "Decide how late is too late.", "panel": "sum" }] }], "play": { "intro": "Clicks flow through the API into the log, and the processor counts them. Advertisers read the counts. The processor writes a few rows a minute, so the dashboard is the only load on the counts store. Push the traffic up.", "rps": 1e4, "flow": [{ "name": "Clicks", "share": 0.95, "path": ["phones", "api", "log", "proc"] }, { "name": "Dashboard reads", "share": 0.05, "path": ["dash", "olap"] }], "node": [{ "id": "api", "n": 3, "cap": 5e3 }, { "id": "log", "n": 1 }, { "id": "proc", "n": 1, "cap": 25e3 }, { "id": "olap", "n": 1, "cap": 2e3 }], "goal": [{ "text": "Push the clicks past what **one processor** can count.", "overload": "proc", "hold": 2, "win": "Add task slots: Flink spreads partitions of the log over them, as long as the log has enough partitions." }, { "text": "Serve **150,000** clicks a second with under **1%** errors.", "rps": 15e4, "err": 1, "win": "About 29 API servers, 3 log brokers, 6 processors and 4 counts-store servers." }, { "text": "At **50,000** a second, **kill a server** and keep errors under **1%**.", "rps": 5e4, "killed": true, "err": 1, "win": "A lost processor restarts from its checkpoint; spare capacity keeps the rest flowing meanwhile." }] } } });

// src/js/14-stream-processing.js
{
  let run = function(c, n, seed, keep = true) {
    const out = kPlay({
      n,
      rate: c.rps,
      seed,
      keep,
      look: 250,
      setup(s) {
        if (keep) for (let k = 1; k < 40; k++) s.at(k * WIN + c.wait, () => s.side(function* () {
          yield ["go", "cnt", "board", 400, "cdc"];
        }));
        if (keep && c.snap) for (let k = 1; k < 80; k++) s.at(k * SAVE, () => s.side(function* () {
          yield ["go", "cnt", "snap", 300, "ask"];
        }));
      },
      *make(r, s) {
        const d = SOON * (0.5 + s.R()) + (c.tunnel && s.R() < SHARE ? s.exp(LATE) : 0);
        r.start = r.t0;
        yield Math.max(0, d - 200);
        r.arr = r.t0 + d;
        const f = fate(c, r);
        yield ["go", "u", "log", 200, "req"];
        yield ["go", "log", "cnt", 200, f.in === f.true ? "up" : "fail"];
      }
    });
    return out;
  }, fate = function(c, r) {
    const t = Math.floor(r.start / WIN), a = Math.floor(r.arr / WIN), out = { true: t, in: t, late: false };
    if (c.by === "arrival") out.in = a;
    else if (r.arr > (t + 1) * WIN + c.wait) {
      out.late = true;
      if (!c.fix) out.in = -1;
    }
    if (c.crash && !c.snap && out.in >= 0) {
      const k = out.in - out.in % 6 + 3, at = (k + 0.8) * WIN;
      if (out.in === k && r.arr < at) out.in = -1;
    }
    return out;
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", tight ? "Phones" : "Riders’ phones", 0, 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c);
    N.push(kPart("log", "kafka", tight ? "Rides" : "Stream of rides", 3.1, 0), kPart("cnt", "stream", "Counter", 6.2, 0, c.crash ? { state: c.snap ? "ok" : "hot", tag: tight ? "" : "Dies once a minute" } : { tag: tight ? "" : `${M.open} window${M.open > 1 ? "s" : ""} open` }), kPart("board", "dwh", tight ? "Prices" : "Rides in 10 s", 9.1, 0));
    E.push(["u", "log"], ["log", "cnt"], ["cnt", "board"]);
    if (c.snap) {
      N.push(kPart("snap", "blob", tight ? "Saved" : "Saved counts", ...kAt(4.6, 0.7), { small: 1 }));
      E.push(["cnt", "snap", "dash"]);
    }
    return { nodes: N, edges: E };
  }, pairs = function(M, from = 0) {
    const P = M.W.slice(from, from + 6), top = Math.max(...P.flat(), 1) * 1.08, H = 72;
    return `<svg viewBox="0 0 210 ${H + 14}" class="st-plot">${P.map(([t, g], i) => {
      const x = 6 + i * 34, off = Math.abs(t - g) > 0.06 * t;
      return `<rect class="soft" x="${x}" y="${(H - t / top * H).toFixed(1)}" width="12" height="${(t / top * H).toFixed(1)}"/><rect class="${off ? "bad" : ""}" x="${x + 13}" y="${(H - g / top * H).toFixed(1)}" width="12" height="${(g / top * H).toFixed(1)}"/><text x="${x + 12}" y="${H + 12}" text-anchor="middle">${i * 10}s</text>`;
    }).join("")}</svg><p class="st-key"><i class="soft"></i>really <i></i>counted</p>`;
  };
  const WIN = 1e4, SOON = 200, LATE = 9e3, SHARE = 0.2, SAVE = 5e3, SPAN = 12;
  const base = { rps: 30, by: "arrival", tunnel: 0, wait: 0, fix: 0, crash: 0, snap: 0 };
  const solve = kKeep((c) => {
    const q = run(c, Math.round(c.rps * SPAN * WIN / 1e3 * 2), 7, false).filter((r) => !r.bg && r.arr), last = Math.floor(q[q.length - 1].start / WIN) - 3, T = {}, G = {};
    let late = 0, n = 0;
    q.forEach((r) => {
      const f = fate(c, r);
      if (f.true < last) {
        T[f.true] = (T[f.true] || 0) + 1;
        n++;
        if (f.late) late++;
      }
      if (f.in >= 0) G[f.in] = (G[f.in] || 0) + 1;
    });
    const W = Array.from({ length: last }, (_, i) => [T[i] || 0, G[i] || 0]).slice(c.by === "arrival" && c.tunnel ? 1 : 0), all = W.reduce((s, w) => s + w[0], 0), wrong = W.reduce((s, w) => s + Math.abs(w[0] - w[1]), 0) / all;
    let placed = 0;
    q.forEach((r) => {
      const f = fate(c, r);
      if (f.true < last && f.in !== f.true) placed++;
    });
    return { W, wrong, placed: placed / n, late: late / n, ready: c.by === "arrival" ? 0 : c.wait, open: c.by === "arrival" ? 1 : 1 + Math.ceil(c.wait / WIN), bad: 0, p50: 0, p99: 0, out: c.rps };
  });
  const like = (c, o) => solve(Object.assign({}, c, o)), sec = (v) => v ? v / 1e3 + " s" : "at once";
  const PANELS = {
    count: (c, M) => ["Rides in each ten seconds", pairs(M) + kRow("In the wrong place", kPct(M.placed), M.placed > 0.03 ? "bad" : "good") + kRow("Result ready", sec(M.ready))],
    one: (c) => ["One ride in a tunnel", kRow("It started", "12:00:07") + kRow("It arrives", "12:00:24") + kRow("Counted in", c.by === "arrival" ? "12:00:20" : "12:00:00", c.by === "arrival" ? "bad" : "good") + kRow("It belongs to", "12:00:00") + kRow("The ride itself says", "when it started")],
    wait: (c) => ["How long to wait?", kBars([0, 5e3, 2e4, 6e4].map((v) => {
      const X = like(c, { by: "event", wait: v, fix: 0, crash: 0 });
      return [sec(v), X.late, kPct(X.late) + " too late", X.late > 0.03 ? "bad" : "good", v === c.wait];
    })) + kRow("Windows open at once", solve(c).open) + kRow("Price known after", sec(c.wait))],
    fix: (c, M) => ["First quick, then right", kRow("12:00:00, first", like(c, { fix: 0 }).W[0][1] + " rides") + kRow("12:00:00, corrected", M.W[0][1] + " rides", "good") + kRow("There really were", M.W[0][0]) + kRow("First result", sec(c.wait)) + kRow("Came after it", kPct(M.late)) + kRow("Still wrong", kPct(M.placed), M.placed > 0.01 ? "bad" : "good")],
    crash: (c, M) => ["The counter dies at 0:38", pairs(M, 0) + (c.snap ? kRow("Saved every", "5 s") + kRow("Then read again", "from that place", "good") : kRow("What it had counted", "was in its memory", "bad"))],
    sum: (c, M) => ["The whole design", kRow("Counted by", "when it started") + kRow("First result", sec(c.wait)) + kRow("In the wrong place", kPct(M.placed), "good") + kRow("After a crash", "reads on") + kRow("Windows open", M.open)]
  };
  SD_LIVE["stream-processing"] = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    legend: [["up", "counted right"], ["fail", "counted wrong"], ["cdc", "a result"]],
    slow: 0.5,
    cards: (c, M) => [{ k: "wrong", t: "In the wrong place", v: M.placed, fmt: kPct, tone: M.placed > 0.03 ? "bad" : "good" }, { k: "ready", t: "First result", v: M.ready, fmt: sec, tone: M.ready > 1e4 ? "warm" : "good" }, { k: "late", t: "Came too late", v: M.late, fmt: kPct, tone: M.late > 0.03 && !c.fix ? "bad" : "good" }, { k: "open", t: "Windows open", v: M.open, fmt: (v) => String(Math.round(v)), tone: M.open > 4 ? "warm" : "" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Rides", (v) => kN(v) + "/s"], ["tunnel", "Phones in tunnels", (v) => v ? "1 in 5" : "none"], ["by", "A ride counts", (v) => v === "arrival" ? "when it arrives" : "when it started"], [(c) => c.by === "event" ? c.wait : null, "A window waits", sec], ["fix", "Late rides", (v) => v ? "correct the result" : "are dropped"], ["crash", "The counter", (v) => v ? "dies once a minute" : "runs"], ["snap", "Its counts", (v) => v ? "are saved" : "are in memory only"]], [["In the wrong place", (M) => M.placed, kPct, true], ["Windows open", (M) => M.open, String, true]]),
    operate: {
      start: { tunnel: 1 },
      rps: [5, 60],
      rate: "Rides",
      panels: [["count", "The counts"], ["wait", "How long to wait"], ["crash", "The crash"]],
      segs: [{ k: "by", t: "A ride counts", o: [["arrival", "When it arrives"], ["event", "When it started"]] }, { k: "wait", t: "A window waits", when: (S) => S.by === "event", o: [[0, "Not at all"], [5e3, "5 s"], [2e4, "20 s"], [6e4, "60 s"]] }, { k: "fix", t: "Late rides", when: (S) => S.by === "event", o: [[0, "Are dropped"], [1, "Correct it"]] }, { k: "crash", t: "The counter", o: [[0, "Runs"], [1, "Dies once a minute"]] }, { k: "snap", t: "Its counts", when: (S) => S.crash, o: [[0, "In memory only"], [1, "Saved too"]] }],
      why(c, M) {
        if (c.crash && !c.snap) return `The counter dies, and what it had counted in this window was only in its memory. Everything before the crash is **missing**.`;
        if (c.by === "arrival") return c.tunnel ? `A ride from a tunnel arrives late and is counted in a later window. **${kPct(M.placed)}** of the rides are in the wrong place.` : "Everything arrives at once, so it does not matter which time you take.";
        if (M.late > 1e-3 && !c.fix) return `A window closes ${c.wait ? sec(c.wait) + " after its end" : "as soon as it ends"}. **${kPct(M.late)}** of the rides come later than that and are dropped.`;
        return c.fix ? `The first number comes ${c.wait ? "after " + sec(c.wait) : "at once"}, and the last ${kPct(M.late)} correct it later. Whoever reads it must be able to **change a number**.` : `Each window waits ${sec(c.wait)}, so nearly all rides are in it. But a price is that much older, and **${M.open}** windows are in memory.`;
      },
      goals: [
        { text: "Get fewer than **3%** of the rides in the wrong place.", test: (c, M) => c.tunnel === 1 && M.placed < 0.03, win: "By the time of the ride, and with some patience." },
        { text: "The same, with the first result **within 5 seconds**.", test: (c, M) => c.tunnel === 1 && M.placed < 0.03 && M.ready <= 5e3, win: "First quick, then right." },
        { text: "And now with a counter that **dies**.", test: (c, M) => c.tunnel === 1 && c.crash === 1 && M.placed < 0.03, win: "It reads on from where it saved." }
      ]
    }
  };
}
