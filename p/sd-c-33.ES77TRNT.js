import "./c.ZXCOIMIP.js";
import {
  SD_LIVE,
  kAt,
  kBars,
  kDiff,
  kDots,
  kKeep,
  kMs,
  kPart,
  kPct,
  kPlay,
  kRand,
  kRow,
  kStats
} from "./c.SMPM27C7.js";
import {
  SD_CONCEPTS
} from "./c.FO75J3R7.js";
import "./c.T7L5YTII.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.heavy.33.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "job-scheduling": { "learn": { "idea": ["Cron is a single-machine tool. Put a job in one machine's crontab and it stops when that machine does; put it in every machine's crontab and it runs once per machine. A distributed scheduler needs **one decision per run**, made somewhere every machine agrees on.", "Common designs: a **leader** scheduler chosen by a lease in a consensus store (etcd, ZooKeeper) or a database lock decides what runs; or every instance tries and a **lock per run** (a row lock, `SELECT … FOR UPDATE SKIP LOCKED`, or a unique key on job and scheduled time) lets only one succeed. The decision becomes a message on a **queue**, and **workers** execute it with retries.", 'Retries mean at-least-once execution, so jobs must be **idempotent**. A lease holder can pause and lose its lease without knowing, so long jobs use fencing tokens. And schedule with **jitter**: thousands of jobs "at midnight" are a spike you create yourself.'], "flow_title": "A distributed scheduler", "flow": [{ "t": "Decide once", "d": "a leader with a lease, or a lock per run" }, { "t": "Record", "d": "unique key on (job, scheduled time)" }, { "t": "Enqueue", "d": "workers pull and retry" }, { "t": "Execute idempotently", "d": "a retry changes nothing twice" }], "key": [{ "term": "Lease", "means": "A lock with an expiry. The holder must renew it; if it dies, the lease expires and another can take it." }, { "term": "Leader election", "means": "Choosing one instance to act, usually through a lease in a consensus store." }, { "term": "Missed run", "means": "A scheduled run that never happened because the only machine that would run it was down." }, { "term": "Jitter", "means": "A small random or per-key offset added to scheduled times to spread load." }, { "term": "Fencing token", "means": "A number that increases with each lease; the resource rejects work from an older token." }, { "term": "Catch-up (misfire) policy", "means": "What to do with runs missed during an outage: run once, run all, or skip." }], "numbers": ["A lease is typically **10 to 30 seconds**, renewed every few seconds.", "An hourly job runs **720** times a month; even rare failures add up.", "Workers starting 200 jobs a second take **50 seconds** to start 10,000."], "how_intro": "The three chapters on the left. Press Watch it to replay one.", "how": [{ "title": "Why cron is not enough", "text": ["Cron on every machine duplicates every run; cron on one machine misses runs while it is down.", "The missing piece is a shared decision per run."], "sim": "live" }, { "title": "Leases, unique runs and retries", "text": ["Only the lease holder enqueues runs; a standby takes over when the lease expires. A unique key on job and time makes double-enqueueing impossible.", "Workers retry failed runs, so jobs are written to be idempotent."], "sim": "live" }, { "title": "Thundering herds", "text": ["Jobs scheduled for the same instant all hit the database together.", "Add jitter or a stable per-entity offset: the same work, spread out."], "sim": "live" }], "choose": [{ "q": "A daily invoicing job must run once a day even if machines fail. What do you build?", "option": [{ "name": "Cron on one dedicated machine", "grade": "Weak", "text": "Simple, but invoicing silently skips days when that machine is down.", "sim": "live" }, { "name": "Cron on every machine", "grade": "Weak", "text": "Every machine invoices: customers billed several times.", "sim": "live" }, { "name": "A leader-elected scheduler or per-run lock, enqueueing to workers, with idempotent jobs", "grade": "Strong", "text": "Runs once, survives failures, retries safely.", "sim": "live" }] }, { "q": "Each of 2 million users gets a daily digest email. When do you schedule them?", "option": [{ "name": "All at 08:00 sharp", "grade": "Weak", "text": "A two-million-job spike every morning on the database and the email provider.", "sim": "live" }, { "name": "Spread across a window, with a stable per-user offset", "grade": "Strong", "text": "The same emails, a smooth load, and each user still gets theirs at a consistent time.", "sim": "live" }] }], "tradeoffs": [{ "choice": "Deciding who runs", "pick": "a lease or per-run lock in a shared store", "over": "cron on each machine", "why": "Exactly one decision per run, and failover when a machine dies." }, { "choice": "Execution", "pick": "at-least-once with idempotent jobs", "over": "trying for exactly-once", "why": "Retries are unavoidable; making them harmless is simpler than preventing them." }], "related": ["job-scheduler", "email-delivery", "notifications"], "interview": { "when": ["When a design includes anything periodic: billing, reports, cleanup, reminders.", "In the job scheduler problem, as the core of the answer."], "say": [{ "weak": "We use cron for that.", "strong": "A scheduler instance holding a lease in etcd enqueues each run once, keyed by (job, scheduled time); workers pull from SQS with retries, jobs are idempotent, and a standby scheduler takes over within the 10-second lease." }, { "weak": "Reports run at midnight.", "strong": "Reports are spread over the night with a per-user offset from a hash of the user ID, so the database sees a steady trickle instead of a spike." }], "traps": ["Cron on every instance.", "Assuming a job runs exactly once without idempotency.", "Scheduling large batches at the same instant."] }, "check": [{ "q": "What goes wrong with a job in every server's crontab?", "options": ["Nothing, it's redundant", "It runs once per server", "It never runs"], "answer": 1, "why": "Each cron runs independently." }, { "q": "What happens when the scheduler holding the lease crashes?", "options": ["Jobs stop forever", "The lease expires and a standby takes it", "Both schedulers run jobs"], "answer": 1, "why": "A lease must be renewed; an expired lease can be taken by another instance." }, { "q": "Why must scheduled jobs be idempotent?", "options": ["For speed", "Retries after a crash run them again", "Queues require it"], "answer": 1, "why": "Execution is at least once." }, { "q": "What is jitter for?", "options": ["Security", "Spreading jobs scheduled for the same time to avoid a load spike", "Making runs random"], "answer": 1, "why": "It removes self-inflicted thundering herds." }] }, "sim": [{ "id": "live", "title": "Job scheduling, live", "live": "job-scheduling", "intro": "Every customer gets a report, made at a set time. Making one takes 20 seconds, some take over a minute. It has to happen once: not never, and not twice. On this board each report is followed, and machines die in the middle of them.", "outro": "You missed reports, made them three times, handed them out with a lease and learned to tell a dead machine from a slow one. Now run the night shift yourself.", "step": [{ "from": "sched", "to": "lease", "msg": "One clock", "kind": "how it works", "t": "A machine with a timer", "say": "One machine has a list of times, a **cron** table. When it is time, it makes the report. For a small shop this is all you need.", "idea": "A clock, a list, a machine.", "panel": "fate" }, { "from": "sched", "to": "lease", "msg": "It is down", "kind": "problem", "t": "Nothing happens, and nobody sees it", "say": "The machine is down. Reports are due, and none is made. There is no error either, because the one who would write it is gone. The first to notice is a customer.", "idea": "What does not start does not complain.", "set": { "die": 1 }, "panel": "fate" }, { "from": "sched", "to": "lease", "msg": "Three clocks", "kind": "impact", "t": "Everybody makes it", "say": "So put the same clock on three machines. Now one may die. But as long as all three live, each report is made three times, and Ada gets three mails.", "idea": "More clocks, more reports.", "set": { "who": "each", "n": 3, "die": 0 }, "panel": "fate" }, { "from": "sched", "to": "lease", "msg": "Take it", "kind": "solution", "t": "One row for each job", "say": "The jobs now stand in a table. When one is due, a machine writes its name into the row. The database lets **only one** do that. The others take the next row.", "idea": "Do not agree with each other. Let the table decide.", "set": { "who": "claim" }, "panel": "claim" }, { "from": "sched", "to": "lease", "msg": "Taken, then dead", "kind": "problem", "t": "The row says somebody has it", "say": "Machines die in one of twenty jobs. The row still says “machine 2”, and so nobody else touches it. These reports are never made.", "idea": "Taken by somebody who is gone.", "set": { "die": 1 }, "panel": "fate" }, { "from": "sched", "to": "lease", "msg": "Only for a while", "kind": "solution", "t": "A lease", "say": "A machine now gets a job for 30 seconds only. This is a **lease**. If it is not done by then, the job is free again and another machine takes it. No job is lost.", "idea": "Lend it, do not give it away.", "set": { "lease": 3e4 }, "panel": "fate" }, { "from": "sched", "to": "lease", "msg": "Slow, not dead", "kind": "problem", "t": "Made twice again", "say": "Some reports take longer than 30 seconds. The machine is still working when its lease ends, and a second one starts the same report. With a longer lease there are fewer doubles, but dead jobs wait longer.", "idea": "From outside, slow and dead look the same.", "panel": "lease" }, { "from": "sched", "to": "lease", "msg": "Still here", "kind": "improvement", "t": "A sign of life", "say": "A working machine now says every five seconds “still here”, and its lease starts again. A dead one says nothing, and after 30 seconds somebody else takes the job.", "idea": "The living say so. The silent lose the job.", "set": { "beat": 1 }, "panel": "beat" }, { "from": "sched", "to": "lease", "msg": "Midnight", "kind": "trade-off", "t": "Everybody wants it at the same time", "say": "1,200 customers all chose midnight. Three machines can make twelve at once, so the last report is ready after half an hour. During the day they are idle.", "idea": "A round time is a popular time.", "set": { "peak": 1 }, "panel": "night" }, { "from": "sched", "to": "lease", "msg": "The whole design", "kind": "complete design", "t": "Spread, take, renew", "say": "If “during the night” is good enough, spread the start times, and three machines are plenty. Jobs are rows, taken with a lease, renewed with a sign of life. And because twice can still happen in a rare case, let a report know its number.", "idea": "Take it, renew it, and make twice harmless.", "set": { "peak": 2 }, "panel": "night" }] }], "play": { "intro": "The scheduler enqueues runs; workers pull them and write to the jobs database. Push the number of runs a second and see what fills.", "rps": 200, "flow": [{ "name": "Runs", "share": 1, "path": ["sched", "queue", "w1", "db"] }], "node": [{ "id": "w1", "cap": 300 }], "goal": [{ "text": "Push runs until **Worker 1** goes past 100%.", "overload": "w1", "hold": 2, "win": "Workers scale out; the scheduler only decides when." }, { "text": "Handle **3,000** runs a second with p95 under **200 ms** and under **1%** errors.", "rps": 3e3, "p95": 200, "err": 1 }] } } });

// src/js/14-job-scheduling.js
{
  let run = function(c, n, seed, keep = true) {
    let S;
    const out = kPlay({
      n,
      rate: c.rps,
      seed,
      keep,
      look: 300,
      even: 1,
      setup(s) {
        S = Array.from({ length: c.n }, (_, i) => s.st("w" + i, SHOTS));
      },
      *make(r, s) {
        r.runs = 0;
        r.ok = 0;
        yield ["go", "clock", "jobs", 300, "ask"];
        if (c.who === "timer") {
          if (c.die) {
            return;
          }
          yield ["go", "jobs", "w0", 300, "up"];
          yield ["in", S[0], long(s.R), "jobs", "up"];
          r.runs = 1;
          r.ok = 1;
          return;
        }
        if (c.who === "each") {
          yield ["all", S.map((Q, i) => (function* () {
            yield ["go", "jobs", "w" + i, 300, "up"];
            yield ["in", Q, long(s.R), "jobs", "up"];
            r.runs++;
            r.ok = 1;
          })())];
          return;
        }
        const take = function* (k) {
          if (k > 20) return;
          const i = S.map((Q2, j) => [Q2.busy + Q2.q.length, j]).sort((a, b) => a[0] - b[0])[0][1], Q = S[i], ms = long(s.R), dies = c.die && s.R() < 0.05;
          yield ["go", "jobs", "w" + i, 300, k ? "fail" : "up"];
          yield ["take", Q, "jobs"];
          const start = s.t;
          let over = 0;
          if (c.lease) s.at(start + c.lease, function look() {
            if (over === 1) return;
            if (over === 0 && c.beat && !dies) {
              s.at(s.t + c.lease, look);
              return;
            }
            if (!r.ok || over === 0) s.side(() => take(k + 1));
          });
          if (dies) {
            yield ms * s.R();
            over = 2;
            s.free(Q);
            return;
          }
          yield ms;
          over = 1;
          s.free(Q);
          r.runs++;
          if (!r.ok) {
            r.ok = 1;
            r.end = s.t;
          }
          yield ["back", "jobs", "w" + i, 300];
        };
        s.side(() => take(0));
        for (let k = 0; k < 40 && !r.ok; k++) yield 5e3;
      }
    });
    return out;
  }, scene = function(c, tight) {
    const N = [kPart("clock", "cron", tight ? "Clock" : "The clock", 0, 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c), row = c.who === "claim";
    N.push(kPart("jobs", row ? "sql" : "queue", row ? tight ? "Jobs" : "Table of jobs" : tight ? "Reports" : "Reports to make", 3.4, 0, row && c.lease ? { tag: tight ? "" : `Lease ${kMs(c.lease)}` } : {}));
    E.push(["clock", "jobs"]);
    const m = c.who === "timer" ? 1 : c.n;
    for (let i = 0; i < m; i++) {
      const dead = c.who === "timer" && c.die;
      N.push(kPart("w" + i, "worker", tight ? "M" + (i + 1) : "Machine " + (i + 1), ...kAt(6.4 + i % 2 * 0, -1.6 + (i - (m - 1) / 2) * 2.5), Object.assign(m > 1 ? { small: 1 } : {}, dead ? { state: "dead", tag: "Down" } : { tag: tight || i < m - 1 ? "" : kPct(M.busy) + " busy", low: m > 1 ? 1 : 0, state: M.busy > 0.9 ? "hot" : "ok" })));
      E.push(["jobs", "w" + i]);
    }
    return { nodes: N, edges: E };
  }, hill = function(c) {
    const m = c.n * SHOTS * 1e3 / WORK, R = kRand(3), A = c.peak === 2 ? Array.from({ length: 1200 }, () => R() * 3 * 3600) : new Array(1200).fill(0), pts = [], W0 = 210, H = 70, top = 1200, end = 3 * 3600;
    let left = 0, k = 0;
    A.sort((a, b) => a - b);
    for (let t = 0; t <= end; t += 60) {
      while (k < A.length && A[k] <= t) {
        left++;
        k++;
      }
      pts.push([t, left]);
      left = Math.max(0, left - m * 60);
    }
    return { most: Math.max(...pts.map((p) => p[1])), svg: `<svg viewBox="0 0 ${W0} ${H + 14}" class="st-plot"><path class="ax" d="M0 ${H}H${W0}"/><path class="ln" d="M${pts.map(([t, v]) => (t / end * W0).toFixed(1) + " " + (H - v / top * (H - 6)).toFixed(1)).join("L")}"/><text x="0" y="${H + 12}">midnight</text><text x="${W0}" y="${H + 12}" text-anchor="end">3:00</text></svg>` };
  };
  const SHOTS = 4, WORK = 2e4, SPREAD = 600;
  const base = { rps: 0.15, who: "timer", n: 1, die: 0, lease: 0, beat: 0, peak: 0 };
  const long = (R) => -Math.log(1 - R()) * WORK * 0.7 + WORK * 0.3;
  const solve = kKeep((c) => {
    const machines = c.who === "timer" ? 1 : c.n, busy = c.who === "timer" && c.die ? 0 : c.rps * (c.who === "each" ? c.n : 1) * WORK / 1e3 / SHOTS / machines;
    const q = run(Object.assign({}, c), 3e3, 7, false).filter((r) => !r.bg), n = q.length;
    const o = Object.assign(kStats(q, c.rps), { busy, bad: 0, never: q.filter((r) => !r.ok).length / n, twice: q.filter((r) => r.runs > 1).length / n, runs: q.reduce((s, r) => s + r.runs, 0) / n });
    const jobs = 1200;
    o.night = jobs * WORK / 1e3 / SHOTS / machines;
    const T = q.filter((r) => r.end).map((r) => r.end - r.t0).sort((a, b) => a - b);
    o.slow = T.length ? T[Math.floor(T.length * 0.99)] : NaN;
    return o;
  });
  const fine = (v) => v > 0 && v < 0.1 ? (v * 100).toFixed(1) + "%" : kPct(v), like = (c, o) => solve(Object.assign({}, c, o)), min = (s) => s >= 5400 ? (s / 3600).toFixed(1) + " hours" : s >= 60 ? Math.round(s / 60) + " min" : Math.round(s) + " s";
  const PANELS = {
    fate: (c, M) => ["Out of all reports", kBars([["Never made", M.never], ["Made twice", M.twice]].map(([t, v]) => [t, v, fine(v), v > 1e-3 ? "bad" : "good"])) + kRow("Machines with the clock", c.who === "claim" ? "does not matter" : c.who === "each" ? c.n : 1) + kRow("Somebody notices", M.never > 0.5 ? "the customer" : "nothing to notice", M.never > 0.5 ? "bad" : "good")],
    claim: () => ["One row for each job", kRow("job", "512, report for Ada") + kRow("due", "00:00") + kRow("taken by", "machine 2", "good") + kRow("Two want it", "only one changes it") + kRow("The other", "takes the next one")],
    lease: (c) => ["Free again after", kBars([3e4, 6e4, 12e4].map((v) => {
      const X = like(c, { lease: v, die: 1 });
      return [kMs(v), X.twice, fine(X.twice) + " twice", X.twice > 0.01 ? "bad" : "good", v === c.lease];
    })) + kRow("A report takes", "20 s, some a minute") + kRow("If a machine dies", c.lease ? `another waits ${kMs(c.lease)}` : "the job is lost", c.lease ? "good" : "bad")],
    beat: (c, M) => ["Still working", kRow("Every 5 seconds", "“I am still here”") + kRow("The lease", "starts again") + kRow("Silent for " + kMs(c.lease || 3e4), "free for others") + kRow("Never made", fine(M.never), M.never ? "bad" : "good") + kRow("Made twice", fine(M.twice), M.twice > 1e-3 ? "bad" : "good")],
    night: (c, M) => [c.peak === 2 ? "1,200 reports, spread over the night" : "1,200 reports, all at midnight", hill(c).svg + kRow("At once", c.n * SHOTS) + kRow(c.peak === 2 ? "Waiting at most" : "The last is done after", c.peak === 2 ? hill(c).most : min(M.night), c.peak === 2 ? "good" : "bad")],
    sum: (c, M) => ["The whole design", kRow("Jobs", "rows in a table") + kRow("Never made", fine(M.never), "good") + kRow("Made twice", fine(M.twice), "good") + kRow("A machine dies", `30 s, then another`) + kRow("Machines", c.n)]
  };
  SD_LIVE["job-scheduling"] = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    legend: [["ask", "it is time"], ["up", "a machine takes it"], ["fail", "taken again"]],
    slow: 0.1,
    cards: (c, M) => [{ k: "never", t: "Never made", v: M.never, fmt: fine, tone: M.never > 5e-4 ? "bad" : "good" }, { k: "twice", t: "Made twice", v: M.twice, fmt: fine, tone: M.twice > 1e-3 ? "bad" : "good" }, { k: "busy", t: "Machines busy", v: M.busy, fmt: kPct, tone: M.busy > 0.9 ? "bad" : "good" }, { k: "runs", t: "Work for 100 reports", v: M.runs, fmt: (v) => Math.round(v * 100) + " runs", tone: M.runs > 1.05 ? "warm" : "" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Reports", (v) => Math.round(v * 60) + " a minute"], ["who", "Who starts a job", (v) => ({ timer: "one machine with a clock", each: "every machine", claim: "who takes the row" })[v]], ["n", "Machines"], ["die", "Machines", (v) => v ? "die now and then" : "never die"], [(c) => c.who === "claim" ? c.lease : null, "Free again after", (v) => v ? kMs(v) : "never"], ["beat", "“Still working”", (v) => v ? "every 5 s" : "no"], ["peak", "Reports are due", (v) => v === 2 ? "spread over the night" : v ? "all at midnight" : "all day"]], [["Never made", (M) => M.never, fine, true], ["Made twice", (M) => M.twice, fine, true], ["Machines busy", (M) => M.busy, kPct, true]]),
    operate: {
      start: { die: 1, n: 3 },
      rps: [0.05, 0.6],
      rate: "Reports",
      per: [60, "a minute"],
      panels: [["fate", "What happens"], ["lease", "The lease"], ["night", "Midnight"]],
      segs: [{ k: "who", t: "Who starts a job", o: [["timer", "One clock"], ["each", "Every machine"], ["claim", "Who takes it"]] }, { k: "n", t: "Machines", o: [[2, "2"], [3, "3"], [4, "4"]] }, { k: "die", t: "Machines", o: [[0, "Never die"], [1, "Die sometimes"]] }, { k: "lease", t: "Free again after", when: (S) => S.who === "claim", o: [[0, "Never"], [3e4, "30 s"], [12e4, "2 min"]] }, { k: "beat", t: "“Still working”", when: (S) => S.who === "claim" && S.lease, o: [[0, "Not said"], [1, "Every 5 s"]] }],
      why(c, M) {
        if (c.who === "timer") return c.die ? "The one machine with the clock is down. No report starts, and **no error is written**, because nobody is there to write one." : "One machine, one clock. It works until the machine does not.";
        if (c.who === "each") return `All ${c.n} machines have the same clock, so each report is made **${c.n} times**. Ada gets ${c.n} mails.`;
        if (M.never > 5e-4) return `A machine took the job and died. The row still says “taken”, so nobody else touches it. **${fine(M.never)}** are never made.`;
        if (M.twice > 1e-3) return `Some reports take longer than the lease of ${kMs(c.lease)}. The job becomes free while it is still being worked on, and **${fine(M.twice)}** are made twice.`;
        return `Each job is one row, and one machine takes it.${c.die ? ` If that machine goes silent, the job is free again after ${kMs(c.lease)}.` : ""} Machines are **${kPct(M.busy)}** busy.`;
      },
      goals: [
        { text: "Machines die. Make **every** report.", test: (c, M) => c.die === 1 && M.never < 5e-4, win: "Somebody else takes over." },
        { text: "Every report, and **none twice**.", test: (c, M) => c.die === 1 && M.never < 5e-4 && M.twice < 1e-3, win: "The lease knows the dead from the slow." },
        { text: "The same with a lease of **30 seconds**.", test: (c, M) => c.die === 1 && c.lease === 3e4 && M.never < 5e-4 && M.twice < 1e-3, win: "Who still says something keeps the job." }
      ]
    }
  };
}
