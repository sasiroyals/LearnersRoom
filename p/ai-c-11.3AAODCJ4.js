import {
  kaiTalk
} from "./c.6LWOTPDQ.js";
import "./c.ASKIWGRQ.js";
import {
  AI_GPUS,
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
  kRow
} from "./c.ZRJI6443.js";
import {
  SD_CONCEPTS
} from "./c.FO75J3R7.js";
import "./c.MDPNK7B2.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.ai.heavy.11.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "gpu-autoscaling": { "learn": { "idea": ["A GPU fleet should follow traffic: at about **$6.88 an hour** per H100, a fleet sized for the daily peak but kept on all night wastes a lot of money. The autoscaler compares a load signal with a target and adds or removes servers.", "The catch is the **cold start**. A new GPU server must boot, pull a large image, load gigabytes of weights into GPU memory and warm up before its first answer: about **5 minutes** for an 8B model in this model, longer for bigger models. Reactive scaling cannot keep up with a sudden rise.", "Three fixes, often together: keep **headroom** (target about 70% busy), keep a **warm pool** of stopped, pre-loaded machines that wake in about a minute and a half, and use **scheduled scaling** before known events. Scale on **requests waiting and running per server**, not GPU utilisation, and scale in slowly."], "flow_title": "Scaling a GPU fleet", "flow": [{ "t": "Signal", "d": "requests waiting and running per server" }, { "t": "Target", "d": "about 70% busy, for headroom" }, { "t": "Ready faster", "d": "warm pool, weights on local disk" }, { "t": "Known events", "d": "scheduled scale-up, one cold start ahead" }], "key": [{ "term": "Cold start", "means": "Time from asking for a server to its first answer: boot, image, weights, warm-up." }, { "term": "Warm pool", "means": "Pre-initialised instances kept stopped (or running idle) so they join the fleet quickly." }, { "term": "Scheduled scaling", "means": "Raising the fleet's minimum at a set time, before a known event." }, { "term": "Target tracking", "means": "A policy that adds or removes servers to keep a metric near a target value." }, { "term": "Scale-in cooldown", "means": "Waiting a while after the last scale-up before removing servers, so the fleet does not flap." }], "numbers": ["Cold start for the 8B model: about **5.4 min** (4 min boot, 40 s image, 16 s weights, 30 s warm-up); for the 70B model about **7.5 min**.", "Warm pool start: about **1.5 min** for the 8B model, **2 min** for the 70B model.", "Launch day, 8B model: fixed for the launch peak about **$8,750** of GPU time; target tracking about **$3,420** but **3%** of launch requests dropped; scheduled scale-up about **$3,510** with none dropped.", "One H100 serves about **25** chat answers a second; at 70% busy, 800 a second needs about **47**."], "how_intro": "The chapters on the left, explained. Press Watch it to replay one.", "how": [{ "title": "The cold start", "text": ["Boot, image, weights, warm-up: minutes, not seconds.", "Bigger models take longer because more bytes must be loaded."], "sim": "live" }, { "title": "Reactive scaling lags", "text": ["The metric is a little old and the servers arrive minutes later.", "Requests in between are dropped or wait too long."], "sim": "live" }, { "title": "Being ready", "text": ["Warm pools shorten the start; scheduled actions start before known events.", "Scale in slowly after the peak."], "sim": "live" }], "choose": [{ "q": "Your chat product gets sudden bursts after TV adverts, announced a week in advance. Reactive scaling drops requests for the first few minutes. What do you do?", "option": [{ "name": "Schedule a scale-up 15 minutes before each advert, and keep a warm pool for surprises", "grade": "Strong", "text": "Known events are scaled ahead of time; the warm pool covers the bursts nobody announced.", "sim": "live" }, { "name": "Run the whole day sized for the advert peak", "grade": "Weak", "text": "It works, but costs about two and a half times as much for capacity used a few hours a week." }] }, { "q": "Which metric should drive the GPU fleet's autoscaler?", "option": [{ "name": "GPU utilisation percent", "grade": "Weak", "text": "It sits near 100% whenever anything runs, so it cannot show how full the batch is." }, { "name": "Requests waiting and running per server, compared with what one server handles well", "grade": "Strong", "text": "Directly measures pressure on the batch and the queue.", "sim": "live" }] }], "tradeoffs": [{ "choice": "Sudden rises", "pick": "Warm pool + headroom", "over": "Reactive scaling alone", "why": "Cold starts take minutes; capacity must already be close by when the burst arrives." }, { "choice": "Known events", "pick": "Scheduled scale-up", "over": "Fixed fleet sized for the event", "why": "Pays for the extra servers only around the event." }, { "choice": "Scaling in", "pick": "Slowly, after a quiet period", "over": "As soon as load drops", "why": "Each server removed by mistake costs another cold start to add back." }], "related": ["inference-router"], "interview": { "intro": "Autoscaling GPU fleets comes up in almost every model-serving design. Show you know the cold start and how to hide it.", "when": ["Traffic changes a lot over the day.", "Bursty or event-driven launches.", "Asked about cost of a GPU fleet."], "say": [{ "weak": "We will autoscale the GPU servers.", "strong": "We autoscale on requests in flight per server at about 70% of capacity. A new server takes about 5 minutes (boot, image, 16 GB of weights, warm-up), so we keep a warm pool and schedule scale-ups before known launches." }, { "weak": "Scale on GPU utilisation.", "strong": "GPU utilisation reads high even when the batch has room, so we scale on queue depth and batch occupancy instead." }], "traps": ["Assuming GPU servers start as fast as web containers.", "Scaling on GPU or CPU utilisation.", "Scaling in aggressively, then paying another cold start minutes later.", "Health checks that pass before the model can actually generate."] }, "check": [{ "q": "What usually takes longest when a new GPU server starts?", "options": ["Booting the machine and loading the model", "Sending the first token", "DNS"], "answer": 0, "why": "Minutes of boot, image pull, weight loading and warm-up." }, { "q": "What does a warm pool hold?", "options": ["Cached answers", "Pre-initialised machines that already have the image and weights, kept stopped or idle", "Spare GPUs on the same server"], "answer": 1, "why": "They skip most of the cold start." }, { "q": "A product launch is scheduled for noon. When should the fleet grow?", "options": ["At noon", "At least one cold start before noon, with a margin", "After errors appear"], "answer": 1, "why": "Ready capacity must exist when the traffic arrives." }, { "q": "Why scale in slowly?", "options": ["Removing servers is expensive", "Adding a server back costs minutes, so flapping drops requests", "Clouds forbid it"], "answer": 1, "why": "A scale-in cooldown avoids paying another cold start minutes later." }] }, "sim": [{ "id": "live", "title": "Ordered too late, live", "live": "gpu-autoscaling", "intro": "GPUs cost seven dollars an hour, so you want only as many as you need. But a new one needs more than five minutes until it says its first word. In ten minutes there will be a launch, and four times as many people. Can you be quick enough?", "outro": "Count the people, keep some GPUs asleep, and put launches into the calendar. Now here comes one that nobody has told the loop about.", "step": [{ "from": "users", "to": "router", "msg": "A quiet hour", "kind": "how it works", "t": "Twelve GPUs, two hundred people", "say": "Two hundred people ask each second, and twelve GPUs answer them. They are **about two thirds busy**, so there is some room. An hour of this costs eighty-three dollars. Everything is fine, and you know that a launch is planned.", "idea": "It is quiet. That is when you should think.", "panel": "hour" }, { "from": "users", "to": "router", "msg": "For the launch", "kind": "problem", "t": "Forty-seven, all day long", "say": "At the launch, **eight hundred** a second will come. You could simply put enough GPUs there and leave them running. Nobody would ever wait. But most of the time, three of four would do nothing, for seven dollars an hour each.", "idea": "You do not rent a stadium for a birthday party.", "set": { "n": 47, "rps": 800 }, "panel": "hour" }, { "from": "users", "to": "router", "msg": "A loop", "kind": "solution", "t": "It counts, and it orders", "say": "So **a loop** does it. Every fifteen seconds it looks at how busy the GPUs are, and works out how many there should be so that they are 70% busy. In quiet hours there are twelve, and when more people come, there will be more.", "idea": "Let somebody look who does not get tired.", "set": { "auto": 1, "n": 12, "rps": 200 }, "panel": "loop" }, { "from": "users", "to": "router", "msg": "The launch", "kind": "problem", "t": "It has seen it, and orders", "say": "It begins. In two minutes, four times as many people come. The loop sees it and **orders more GPUs**. But look at them: they stand there and load. The twelve old ones do all the work alone, and most people are sent away.", "idea": "Ordered is not delivered.", "set": { "at": 14, "rps": 800 }, "panel": "hour" }, { "from": "users", "to": "router", "msg": "Why so slow?", "kind": "insight", "t": "Five and a half minutes", "say": "A new GPU server first has to be **found and started**. Then it gets the program, then 16 GB of model, and then it warms up. Together that is more than five minutes. The launch needed two to get going.", "idea": "With web servers it is seconds. With GPUs it is a coffee break.", "panel": "start" }, { "from": "users", "to": "router", "msg": "The wrong question", "kind": "problem", "t": '"How busy are you?"', "say": 'And there is a second mistake. The loop asks **"how busy are you?"**, and all say "100%". They cannot say more than that. So it orders a few, waits until they are there, asks again, and orders a few more. It goes up in small steps, while people leave.', "idea": "A full glass does not tell you how much is being spilled.", "set": { "at": 20 }, "panel": "look" }, { "from": "users", "to": "router", "msg": "Count the people", "kind": "solution", "t": "How many come, and how many wait", "say": "Now it asks something else: **how many people come, and how many are waiting?** Then it knows at once that 47 are needed, and orders them all in one go. It still takes five minutes. But only once.", "idea": "Ask for what you want to know.", "set": { "by": "line", "at": 14 }, "panel": "look" }, { "from": "users", "to": "router", "msg": "Asleep", "kind": "solution", "t": "They have the model already", "say": "You keep **forty GPUs asleep**. They have been started before, have loaded everything, and were then put to sleep. Asleep, they cost a small part of the price. When they are needed, they wake up in a minute and a half, not in five.", "idea": "Keep your shoes by the door.", "set": { "pool": 40 }, "panel": "pool" }, { "from": "users", "to": "router", "msg": "The calendar", "kind": "solution", "t": "You knew when it would come", "say": "But a launch is **no surprise**. You wrote the invitation yourself. So you put it into the calendar, and the loop orders the GPUs seven minutes before. When the first one comes, all of them are there. Nobody is sent away.", "idea": "What you know, you should tell the machine.", "set": { "pool": 0, "plan": 1 }, "panel": "plan" }, { "from": "users", "to": "router", "msg": "How full?", "kind": "trade-off", "t": "Some empty chairs", "say": "You could have them 90% busy, and pay less. But then there is **no room for a surprise**, and help is five minutes away. At 50% you sleep very well, and pay for it. The longer a new GPU needs, the more empty chairs you should have.", "idea": "Slow help needs a big cushion.", "set": { "at": 30 }, "panel": "keep" }, { "from": "users", "to": "router", "msg": "Going down", "kind": "how it works", "t": "Slowly, please", "say": "The launch is over, and people leave. The loop does **not switch off at once**. It waits for five minutes, to see if they really stay away. If it was wrong, it would take another five to get them back.", "idea": "Quick to come, slow to go.", "set": { "at": 49 }, "panel": "hour" }, { "from": "users", "to": "router", "msg": "All together", "kind": "complete design", "t": "The complete design", "say": "A loop that counts people, GPUs that are ordered **before** a launch you know of, a few asleep for those you do not, and a slow way down. Nobody was sent away, and it costs less than keeping them all.", "idea": "With GPUs, being quick means being early.", "set": { "pool": 20, "at": 30 }, "panel": "sum" }] }], "play": { "intro": "You are the autoscaler. The fleet runs an 8B model on H100s, about 25 answers a second per server. Find the fleet size for an ordinary evening, then for the launch, and see what one lost server does.", "rps": 300, "flow": [{ "name": "Chat request", "share": 1, "path": ["users", "router", "fleet"] }], "node": [{ "id": "fleet", "n": 20, "max": 80, "serve": { "gpu": "h100", "model": "8b", "prompt": 1e3, "output": 250 } }], "goal": [{ "text": "Push traffic until the **GPU fleet** goes past 100%.", "overload": "fleet", "hold": 2 }, { "text": "Survive the launch: **800** a second with under **1%** errors.", "rps": 800, "err": 1, "win": "About 47 servers at 70% busy. A reactive autoscaler needs more than 5 minutes to get there; a scheduled one starts at 11:45." }, { "text": "At **500** a second, **kill a server** and keep errors under **1%**.", "rps": 500, "killed": true, "err": 1 }] } } });

// src/js/14-gpu-autoscaling.js
{
  let run = function(c, n, seed, keep = true) {
    const M = solve(c), z = keep ? thin(c) : 1, B = M.stuck ? S0.batch : 40, w = O * S0.stepAt(B);
    return kaiTalk({ n, rate: M.rate / z, seed, keep, path: ["u", "rt", "gpu"], read: S0.prefill, write: w, say: 5, no: M.stuck ? (s) => s.R() < 1 - M.out / M.rate : void 0 });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", "People", ...kAt(0, 0), { tag: "" })], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c);
    N.push(kPart("rt", "gateway", "Router", ...kAt(3.3, 0), { tag: "" }), kPart("gpu", "gpu", M.n + " GPUs", ...kAt(6.6, 0), Object.assign({ n: 6 }, kLoad(M.use))));
    E.push(["u", "rt"], ["rt", "gpu"]);
    if (c.auto) {
      N.push(kPart("as", "cron", tight ? "Counts" : "Counts, orders", ...kAt(3.4, 2.7), { low: 1, small: 1, tag: M.soon ? "ordered " + M.soon : "" }));
      E.push(["rt", "as"]);
    }
    if (M.soon) {
      N.push(kPart("new", "gpu", tight ? "Loading" : "Loading the model", ...kAt(6.8, 2.7), { n: Math.min(6, M.soon), small: 1, low: 1, state: "dead", tag: M.soon + " more" }));
      E.push(["as", "new"]);
    } else if (c.pool) {
      N.push(kPart("new", "gpu", tight ? "Asleep" : "Asleep, ready", ...kAt(6.8, 2.7), { n: Math.min(6, c.pool), small: 1, low: 1, state: "dead", tag: c.pool + " of them" }));
    }
    return { nodes: N, edges: E };
  }, plot = function(c, a, b) {
    const D = hour(past(c)), W = 210, H = 84, i0 = a * 60 / DT, i1 = Math.min(D.rate.length - 1, b * 60 / DT), at = Math.max(i0, Math.min(i1, c.at * 60 / DT));
    let top = 0;
    for (let i = i0; i <= i1; i++) top = Math.max(top, D.rate[i], D.up[i] * ONE);
    const x = (i) => (4 + (i - i0) / (i1 - i0) * (W - 8)).toFixed(1), y = (v) => (H - 4 - v / top / 1.04 * (H - 10)).toFixed(1);
    let L = "", U = "";
    for (let i = i0; i <= i1; i += 2) {
      L += (i > i0 ? "L" : "M") + x(i) + " " + y(D.rate[i]);
      U += i > i0 ? `H${x(i)}V${y(D.up[i] * ONE)}` : `M${x(i)} ${y(D.up[i] * ONE)}`;
    }
    return `<svg viewBox="0 0 ${W} ${H + 14}" class="st-plot"><path class="ax" d="M4 4V${H - 4}H${W - 4}"/><path class="l2" d="${U}"/><path class="ln" d="${L}"/><path class="mk" d="M${x(at)} 4V${H - 4}"/><text x="4" y="${H + 11}">${a}</text><text x="${W - 4}" y="${H + 11}" text-anchor="end">${b} min</text></svg><p class="st-key"><i class="ln"></i>come <i class="l2"></i>GPUs can do</p>`;
  };
  const P = 1e3, O = 250, DT = 5, END = 60, CALM = 200, UP = 10, FAST = 2, LONG = 30, LOAD = 1e9;
  const S0 = aiServe({ prompt: P, output: O }), ONE = S0.rps, BOOT = [["Machine", 240], ["Program", 40], ["Model", S0.weights / LOAD], ["Warm up", 30]], COLD = BOOT.reduce((s, b) => s + b[1], 0), AWAKE = 90, KEEP = 0.15;
  const base = { rps: 200, auto: 0, n: 12, by: "gpu", keep: 0.7, pool: 0, plan: 0, at: 5 };
  const come = (c, m) => m < UP ? CALM : m < UP + FAST ? CALM + (c.rps - CALM) * (m - UP) / FAST : m < UP + FAST + LONG ? c.rps : m < UP + LONG + 3 * FAST ? c.rps + (CALM - c.rps) * (m - UP - FAST - LONG) / (2 * FAST) : CALM;
  const hour = kKeep((c) => {
    const N = END * 60 / DT, rate = [], up = [], soon = [], line = [];
    let run2 = c.auto ? Math.ceil(CALM / ONE / c.keep) : c.n, boot = [], wait = 0, lost = 0, all = 0, sec = 0, low = [], sleep = c.pool;
    for (let i = 0; i < N; i++) {
      const s = i * DT, r = come(c, s / 60);
      boot = boot.filter((t) => {
        if (t > s) return true;
        run2++;
        return false;
      });
      const can = run2 * ONE;
      wait += (r - can) * DT;
      if (wait < 0) wait = 0;
      const most = can * 10;
      if (wait > most) {
        lost += wait - most;
        wait = most;
      }
      all += r * DT;
      sec += (run2 + boot.length) * DT;
      rate.push(r);
      up.push(run2);
      soon.push(boot.length);
      line.push(wait);
      if (c.auto && s % 15 === 0 && s) {
        const busy = Math.min(1, r / can), seen = c.by === "gpu" ? busy * run2 : (r + wait / 60) / ONE;
        let need = Math.ceil(seen / c.keep - 1e-9);
        if (c.plan && s >= (UP - COLD / 60 - 1) * 60 && s < (UP + FAST + 1) * 60) need = Math.max(need, Math.ceil(c.rps / ONE / c.keep));
        low.push(need);
        if (low.length > 20) low.shift();
        const have = run2 + boot.length;
        if (need > have && !(c.by === "gpu" && boot.length)) for (let k = have; k < need; k++) {
          const warm = sleep > 0;
          if (warm) sleep--;
          boot.push(s + (warm ? AWAKE : COLD));
        }
        else if (!boot.length) {
          const to = Math.max(...low);
          if (to < run2 && low.length === 20) run2 = to;
        }
      }
    }
    return { rate, up, soon, line, lost, all, cost: sec / 3600 * AI_GPUS.h100.usd + c.pool * AI_GPUS.h100.usd * KEEP * END / 60 };
  });
  const past = (c) => Object.assign({}, c, { at: 0 });
  const solve = kKeep((c) => {
    const D = hour(past(c)), i = Math.min(END * 60 / DT - 1, Math.round(c.at * 60 / DT)), r = D.rate[i], n = D.up[i], use = r / (n * ONE), o = { D, i, rate: r, n, soon: D.soon[i], use, busy: use, top: n * ONE, lost: D.lost / D.all, gone: D.lost, cost: D.cost, bad: 0 };
    let end = 0;
    for (let k = UP * 60 / DT; k < D.rate.length; k++) if (D.rate[k] > D.up[k] * ONE) end = (k + 1) * DT - UP * 60;
    o.short = end / 60;
    return use >= 1 ? Object.assign(o, { stuck: true, come: r, out: n * ONE }) : o;
  });
  const thin = (c) => Math.max(1, Math.round(solve(c).rate / 6));
  const clock = (m) => "minute " + m;
  const like = (c, o) => solve(Object.assign({}, c, o)), usd = (v) => "$" + Math.round(v), went = (M) => M.gone < 1 ? "nobody" : kN(M.gone);
  const PANELS = {
    hour: (c, M) => ["One hour", plot(c, 0, END) + kRow("Sent away", went(M), M.gone > 1 ? "bad" : "good") + kRow("This hour costs", usd(M.cost))],
    loop: (c, M) => ["Every fifteen seconds", kRow("There come", kN(M.rate) + "/s") + kRow("One GPU does", ONE.toFixed(1) + "/s") + kRow("It wants them", kPct(c.keep) + " busy") + `<p class="st-sum"><b>${kN(M.rate)}</b> ÷ <b>${ONE.toFixed(1)}</b> ÷ <b>${c.keep}</b> = <b>${(M.rate / ONE / c.keep).toFixed(1)}</b></p>` + kRow("So it runs", M.n, "good") + kRow("The hour costs", usd(M.cost), "good")],
    start: (c, M) => ["Until a GPU helps", kBars(BOOT.map(([t, s]) => [t, s, Math.round(s) + " s", s > 100 ? "bad" : ""])) + kRow("Together", (COLD / 60).toFixed(1) + " min", "bad") + kRow("The launch climbs in", FAST + " min") + kRow("Too few for", M.short ? M.short.toFixed(1) + " min" : "no time", M.short ? "bad" : "good") + kRow("Sent away", went(M), M.gone > 1 ? "bad" : "good")],
    look: (c, M) => {
      const a = like(c, { by: "gpu" }), b = like(c, { by: "line" });
      return ["What does it look at?", plot(c, 5, 35) + kRow("“100%”", "and how much more?", c.by === "gpu" ? "bad" : "") + kBars([["How busy", a.gone, went(a), "bad", c.by === "gpu"], ["Who comes", b.gone, went(b), "good", c.by === "line"]])];
    },
    pool: (c, M) => ["Sleeping, but ready", plot(c, 5, 35) + kRow("From nothing", (COLD / 60).toFixed(1) + " min", "bad") + kRow("From sleep", AWAKE / 60 + " min", "good") + kRow("Asleep, each costs", kPct(KEEP) + " of a GPU") + kRow("Sent away", went(M), M.gone > 1 ? "warm" : "good")],
    plan: (c, M) => ["It is in the calendar", plot(c, 0, 35) + kRow("Ordered at", `minute ${(UP - COLD / 60 - 1).toFixed(0)}`) + kRow("Launch at", "minute " + UP) + kRow("Sent away", went(M), M.gone > 1 ? "bad" : "good") + kRow("The hour costs", usd(M.cost))],
    keep: (c, M) => ["How full?", kBars([0.5, 0.7, 0.9].map((k) => {
      const X = like(c, { keep: k });
      return [kPct(k) + " busy", X.cost, usd(X.cost), k === 0.5 ? "bad" : "", c.keep === k];
    })) + kRow("Some more come at 90%", "too few", "bad") + kRow("At 70%", "enough", "good") + kRow("A GPU costs", "$6.88 an hour")],
    sum: (c, M) => {
      const a = like(c, { auto: 0, n: Math.ceil(c.rps / ONE / 0.7), pool: 0, plan: 0 });
      return ["The whole design", plot(c, 0, END) + kRow("Sent away", went(M), M.gone > 1 ? "bad" : "good") + kRow("This hour", usd(M.cost), "good") + kRow("All GPUs, all hour", usd(a.cost), "bad")];
    }
  };
  SD_LIVE["gpu-autoscaling"] = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    slow: 1,
    thin,
    legend: [["up", "to a GPU"], ["fail", "sent away"]],
    warm: () => 9e3,
    cards: (c, M) => [{ k: "rate", t: "In " + clock(c.at), v: M.rate, fmt: (v) => kN(v) + "/s", tone: "" }, { k: "n", t: "GPUs that help", v: M.n, fmt: kN, tone: M.stuck ? "bad" : "good" }, { k: "gone", t: "Sent away in this hour", v: M.gone, fmt: (v) => v < 1 ? "nobody" : kN(v), tone: M.gone > 1 ? "bad" : "good" }, { k: "cost", t: "This hour costs", v: M.cost, fmt: usd, tone: "" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["at", "The time", clock], ["rps", "The launch", (v) => v > CALM ? kN(v) + "/s" : "none"], ["auto", "GPUs are ordered", (v) => v ? "by the loop" : "by hand"], [(c) => c.auto ? null : c.n, "GPUs all hour", kN], [(c) => c.auto ? c.by : null, "It looks at", (v) => v === "gpu" ? "how busy they are" : "how many come and wait"], ["pool", "Asleep and ready", kN], ["plan", "Before the launch", (v) => v ? "they are ordered" : "nobody knows"], ["keep", "It wants them busy", kPct]], [["Sent away", (M) => M.gone, (v) => v < 1 ? "nobody" : kN(v), true], ["This hour costs", (M) => M.cost, usd, true]]),
    operate: {
      start: { rps: 800, auto: 1, at: 13 },
      rps: [200, 1500],
      rate: "The launch",
      panels: [["hour", "The hour"], ["start", "The start"], ["look", "The signal"], ["keep", "How full"]],
      segs: [{ k: "at", t: "Look at", o: [[5, "Minute 5"], [13, "13"], [30, "30"], [55, "55"]] }, { k: "auto", t: "GPUs are ordered", o: [[0, "By hand, 12"], [1, "By the loop"]] }, { k: "by", t: "It looks at", when: (S) => !!S.auto, o: [["gpu", "How busy"], ["line", "Who comes"]] }, { k: "pool", t: "Asleep and ready", when: (S) => !!S.auto, o: [[0, "None"], [20, "20"], [40, "40"]] }, { k: "plan", t: "Before the launch", when: (S) => !!S.auto, o: [[0, "Nobody knows"], [1, "Order them"]] }, { k: "keep", t: "It wants them", when: (S) => !!S.auto, o: [[0.5, "50% busy"], [0.7, "70%"], [0.9, "90%"]] }],
      why(c, M) {
        const e = M.gone > 1 ? ` In this hour **${kN(M.gone)}** are sent away.` : " Nobody is sent away in this hour.";
        if (M.stuck) return `In ${clock(c.at)}, **${kN(M.rate)}** a second come, and ${M.n} GPUs can do ${kN(M.top)}. ${M.soon ? `${M.soon} more have been ordered, but they are still loading the model.` : c.auto ? "The loop has not ordered more yet." : "Nobody orders more."}${e}`;
        return `In ${clock(c.at)}, ${kN(M.rate)} a second come, and ${M.n} GPUs are **${kPct(M.use)} busy**. The hour costs **${usd(M.cost)}**.${e}`;
      },
      goals: [
        { text: "Face the launch with a **better signal**: under 150,000 sent away.", test: (c, M) => c.rps >= 780 && c.auto && !c.plan && M.gone < 15e4 && !c.pool, win: "“100% busy” does not say how much is missing. The people do." },
        { text: "Under **30,000**, and the launch is still a surprise.", test: (c, M) => c.rps >= 780 && c.auto && !c.plan && M.gone < 3e4, win: "Sleeping GPUs have the model loaded already." },
        { text: "Send **nobody** away, for under $300 this hour.", test: (c, M) => c.rps >= 780 && c.auto && M.gone < 1 && M.cost < 300, win: "The quickest start is the one that began before." }
      ]
    }
  };
}
