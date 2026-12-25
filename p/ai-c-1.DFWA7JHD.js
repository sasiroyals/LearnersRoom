import {
  AI_AG,
  aiAgent
} from "./c.EONXFYIN.js";
import {
  kaiPer,
  kaiSec,
  kaiStops,
  kaiUsd
} from "./c.FV2NMHJ2.js";
import "./c.Z4ILZ6UX.js";
import {
  SD_CONCEPTS,
  SD_LIVE,
  kAt,
  kBars,
  kDiff,
  kDots,
  kKeep,
  kLoad,
  kN,
  kPart,
  kRow
} from "./c.4JNFNT6X.js";
import "./c.MDPNK7B2.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.ai.heavy.1.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "ai-agents": { "learn": { "idea": ["An **agent** is a loop around a model: the model reads the conversation and asks for a **tool call**, the service runs it and appends the result, and the model reads everything again. A five-step refund is five model calls, and the last one reads the longest prompt.", "Tools with side effects bring back distributed-systems rules. A **timeout** means the answer did not arrive, not that the action failed: in the lab, a slow refund times out and still happens, and a blind retry refunds twice. The agent service attaches an **idempotency key** made from the order and step, so a retry returns the first result.", "The model can loop, and every turn costs more than the last because the conversation keeps growing. A **step budget** in the service, plus a hand-off to a person with the full conversation, bounds both cost and time."], "flow_title": "One step", "flow": [{ "t": "Model call", "d": "reads the whole conversation, asks for a tool" }, { "t": "Check", "d": "allowed tool? within budget?" }, { "t": "Run the tool", "d": "timeout; retry with the same key" }, { "t": "Append the result", "d": "and loop, or answer" }], "key": [{ "term": "Agent", "means": "A loop in which a model chooses tool calls and reads their results until it can answer." }, { "term": "Tool call", "means": "A structured request from the model (name and arguments) that the service runs." }, { "term": "Idempotency key", "means": "An id sent with a request so that repeating it returns the first result instead of acting twice." }, { "term": "Step budget", "means": "The most model calls the service allows for one task before handing it off." }, { "term": "Hand-off", "means": "Passing the task, with the conversation, to a person." }], "numbers": ["The refund plan in the lab: **5** model calls, **10,850** prompt tokens, about **13 s**, about **$0.0007** of GPU time.", "Payments slow (12 s) with a 10 s timeout and a blind retry: **2** refunds. A 2 s timeout with the same key: **1** refund, about **25 s**.", "A looping model: **13,950** prompt tokens by call 6, **39,060** by call 12."], "how_intro": "The chapters on the left, explained. Press Watch it to replay one.", "how": [{ "title": "The loop", "text": ["Model, tool, result, repeat.", "Each call re-reads everything."], "sim": "live" }, { "title": "Timeouts and retries", "text": ["A timeout is not a failure.", "Retry with the same idempotency key."], "sim": "live" }, { "title": "Budgets", "text": ["Cap the model calls.", "Hand off with the conversation."], "sim": "live" }], "choose": [{ "q": "The refund tool timed out. What does the agent service do?", "option": [{ "name": "Retry with the same idempotency key, made by the service", "grade": "Strong", "text": "The provider returns the first refund instead of making a second.", "sim": "live" }, { "name": "Let the model decide whether to call issue_refund again", "grade": "Weak", "text": "A new call is a new refund." }] }, { "q": "How do you stop an agent that loops?", "option": [{ "name": "A step budget in the service, then a hand-off to a person", "grade": "Strong", "text": "Bounded cost, and the customer still gets help.", "sim": "live" }, { "name": "Tell the model in the prompt not to repeat itself", "grade": "Weak", "text": "The model already ignored its plan once." }] }], "tradeoffs": [{ "choice": "Retries on side effects", "pick": "Same idempotency key", "over": "Blind retry", "why": "A blind retry refunded twice in the lab." }, { "choice": "Timeout", "pick": "Short, with a safe retry", "over": "Long, hoping it finishes", "why": "With the key, a short timeout costs nothing extra." }, { "choice": "Limits", "pick": "Step budget in code", "over": "Instructions in the prompt", "why": "The service always enforces it; the model may not." }], "related": ["support-agent"], "interview": { "intro": "Treat the agent as a distributed system whose planner is a model: tools, timeouts, retries and budgets.", "when": ["Designing an assistant that takes actions: refunds, bookings, emails.", "Asked how an agent stays reliable.", "Asked about the cost of multi-step agents."], "say": [{ "weak": "The model calls the refund API and we retry on errors.", "strong": "The agent service runs every tool with a timeout and retries side effects with an idempotency key it creates from the order and step, so a slow refund is never issued twice." }, { "weak": "We prompt the model to stop when it is stuck.", "strong": "The service enforces a step budget and hands the conversation to a person; each model call re-reads the growing conversation, so loops get more expensive every turn." }], "traps": ["Treating a timeout as a failure.", "Letting the model generate the idempotency key.", "No step budget, so a loop runs up the bill."] }, "check": [{ "q": "A refund call timed out. What do you know?", "options": ["The refund failed", "Nothing about the refund: only that the answer did not arrive in time", "The refund succeeded"], "answer": 1, "why": "In the lab it completed 2 s after the timeout." }, { "q": "What makes a retry of issue_refund safe?", "options": ["A longer timeout", "Sending the same idempotency key", "Asking the model first"], "answer": 1, "why": "The provider recognises the key and returns the first result." }, { "q": "Why does the fifth model call cost more than the first?", "options": ["The model gets tired", "It reads a longer conversation: every tool result was added", "GPUs slow down"], "answer": 1, "why": "From 1,550 prompt tokens on the first call to 2,790 on the fifth." }, { "q": "Where does the step budget belong?", "options": ["In the system prompt", "In the agent service's code", "In the payments API"], "answer": 1, "why": "Code always enforces it." }] }, "sim": [{ "id": "live", "title": "A bot that pays money back, live", "live": "ai-agents", "intro": "Your support bot can talk. Now it is to do something, too. Ann's blender is broken, and she wants her money back. The bot shall look up the order, read the rules, pay, and send her a mail. All by itself.", "outro": "One number for each refund, a limit on the rounds, and a person for the large sums. Now you let it loose.", "step": [{ "from": "users", "to": "agent", "msg": "Round by round", "kind": "how it works", "t": "It thinks, does, looks, and thinks again", "say": "Ann writes: my blender is broken. The model says: **look up the order**. The program does that and shows it the result. Then: read the rules. Pay back. Send a mail. Answer Ann. That is five rounds, and it takes 13 seconds.", "idea": "The model never touches anything itself. It only asks for it.", "panel": "loop" }, { "from": "users", "to": "agent", "msg": "From the top", "kind": "impact", "t": "Each round reads all that came before", "say": "The model remembers nothing between two rounds. So each time it gets **everything again**: its instructions, what Ann wrote, and all results so far. For fifty tokens from Ann it reads almost eleven thousand.", "idea": "A colleague who starts the file on page one, every time.", "panel": "read" }, { "from": "users", "to": "agent", "msg": "Twelve seconds", "kind": "problem", "t": "One blender, two refunds", "say": "Today the payment service is slow and needs 12 seconds. The bot waits ten, thinks it has **failed**, and tries again. But the first one was only late. Two seconds later it goes through, and then the second one does, too.", "idea": "No answer does not mean no.", "set": { "pay": "slow" }, "panel": "slow" }, { "from": "users", "to": "agent", "msg": "Give up?", "kind": "insight", "t": "Then it tells Ann something wrong", "say": "What if it tries only once? Then the money is paid back once. But the bot **tells Ann it did not work**, because that is what it believes. She calls you, and somebody has to find out where the money is.", "idea": "Now you have one refund and one angry customer.", "set": { "retry": "none" }, "panel": "give" }, { "from": "users", "to": "agent", "msg": "A number", "kind": "solution", "t": "Ask again, but for the same one", "say": "The program gives **each refund a number**, made from the order and the step. When it asks again, it sends the same number. The payment service sees: I know this one. It does not pay again, it only says how it went.", "idea": "You may knock twice. The door opens once.", "set": { "retry": "key" }, "panel": "key" }, { "from": "users", "to": "agent", "msg": "In circles", "kind": "problem", "t": "It reads the rules, and reads the rules", "say": "Another day the model loses its thread. It asks for the rules, gets them, and **asks for them again**. Nobody stops it. After twelve rounds it has read 39,000 tokens, and Ann still has no money.", "idea": "It is very busy, and nothing happens.", "set": { "pay": "ok", "loop": 1 }, "panel": "stuck" }, { "from": "users", "to": "agent", "msg": "A limit", "kind": "solution", "t": "After six rounds a person takes over", "say": "The program **counts the rounds**. After six it stops and hands the case to somebody on your team, with all that the bot has found out. The limit is in the program, not in the instructions, because the model would forget those, too.", "idea": "Asking for help is not a failure.", "set": { "budget": 6 }, "panel": "stuck" }, { "from": "users", "to": "agent", "msg": "How many?", "kind": "trade-off", "t": "Too few is no good either", "say": "A normal case takes **five rounds**. With a limit of three, not one would be finished, and your team would have to do them all. Look at how many rounds your normal cases need, and add a little.", "idea": "Tight enough to stop it, wide enough to work.", "set": { "loop": 0 }, "panel": "limit" }, { "from": "users", "to": "agent", "msg": "£900", "kind": "solution", "t": "Large sums need a yes", "say": "Then somebody wants £900 back. The bot would do it, just as quickly as £40. So for large sums **a person has to say yes** first. They see all that the bot has read, and press a button. Looking things up needs no yes.", "idea": "The more it can break, the more somebody should look.", "set": { "big": 1, "ask": 1 }, "panel": "ask" }, { "from": "users", "to": "agent", "msg": "An agent at all?", "kind": "trade-off", "t": "Most things need none", "say": "If the steps are **always the same**, write a program. It is quicker, costs nothing, and does the same each time. An agent is for cases where the next step depends on the last. And let it only look at first, before it may touch anything.", "idea": "The best agent is often none.", "set": { "big": 0 }, "panel": "need" }, { "from": "users", "to": "agent", "msg": "All together", "kind": "complete design", "t": "The complete design", "say": "The model **chooses the next step**. The program gives each refund a number, counts the rounds, and asks a person when it gets dear. Ann has her money after 13 seconds, and exactly once.", "idea": "Let it think freely, and act within a fence.", "set": { "pay": "ok" }, "panel": "sum" }] }], "play": { "intro": "Traffic here is agent steps a second. Each refund conversation takes 9 steps: 5 model calls (5/9 of the traffic), 2 lookups, 1 refund and 1 email. A model call averages 2,170 prompt tokens and 78 answer tokens, so one H100 serves about 14 calls a second (this module's GPU model). Which part needs the servers?", "rps": 100, "flow": [{ "name": "Model calls", "share": 0.5556, "path": ["users", "agent", "gpu"] }, { "name": "Lookups", "share": 0.2222, "path": ["users", "agent", "orders"] }, { "name": "Refunds", "share": 0.1111, "path": ["users", "agent", "pay"] }, { "name": "Emails", "share": 0.1111, "path": ["users", "agent", "email"] }], "node": [{ "id": "agent", "n": 2 }, { "id": "gpu", "n": 5, "max": 80, "serve": { "gpu": "h100", "model": "8b", "prompt": 2170, "output": 78 } }, { "id": "orders", "n": 1 }, { "id": "email", "n": 1 }], "goal": [{ "text": "Push traffic until the **model** goes past 100%.", "overload": "gpu", "hold": 2 }, { "text": "Run **50** refund conversations a second (**450** steps) with under **1%** errors.", "rps": 450, "err": 1, "win": "About 23 H100s for 250 model calls a second. The tools barely notice." }, { "text": "At **300** steps a second, **kill a server** and keep errors under **1%**.", "rps": 300, "killed": true, "err": 1 }] } } });

// src/js/14-ai-agents.js
{
  let run = function(c, n, seed, keep = true) {
    const M = solve(c), z = keep ? thin(c) : 1;
    return kaiStops({ n, rate: c.rps / z, seed, keep, even: 1, look: 300, front: ["u", "app"], stops: (s, r) => {
      r.end = M.refunds === 1 && !M.over ? "res" : M.refunds > 1 || M.told ? "fail" : "wait";
      return [...M.A.steps.flatMap(([w, t]) => place(w) === "pay" && c.big && c.ask ? [["man", 4, 0], ["pay", t, 0]] : [[place(w), t, 0]]), ...M.over ? [["man", 1.5, 0]] : []];
    } });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", c.rps < 0.2 ? "Ann" : "Customers", ...kAt(0, 0.2))], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c), man = M.over || c.big;
    N.push(kPart("app", "app", "The agent", ...kAt(3, 0.2), { tag: c.budget < NONE ? `at most ${c.budget} rounds` : "" }), kPart("gpu", "gpu", c.n > 1 ? c.n + " GPUs" : "The model", ...kAt(3.6, -2.5), Object.assign({ n: Math.min(3, c.n) }, M.use > 0.3 ? kLoad(M.use) : { tag: `asked ${M.calls} times`, state: M.calls > 6 ? "over" : "ok" })), kPart("shop", "sql", tight ? "Orders" : "Orders, rules", ...kAt(6.7, -1.8), { small: 1 }), kPart("pay", "ext", tight ? "Pays" : "Payments", ...kAt(7.4, 0.5), { tag: c.pay === "slow" ? "needs 12 s" : M.refunds + " paid back", state: M.refunds > 1 ? "over" : c.pay === "slow" ? "warm" : "ok" }), kPart("mail", "queue", "Mail", ...kAt(6.6, 2.7), { small: 1, low: 1 }));
    E.push(["u", "app"], ["app", "gpu"], ["app", "shop"], ["app", "pay"], ["app", "mail"]);
    if (man) {
      N.push(kPart("man", "client", "Your team", ...kAt(3.4, 3), { small: 1, low: 1, tag: M.over ? "takes over" : c.ask ? "says yes or no" : "", state: M.over ? "warm" : "ok" }));
      E.push(["app", "man"]);
    }
    return { nodes: N, edges: E };
  };
  const ASK = 90, NONE = 12;
  const base = { rps: 0.05, pay: "ok", T: 10, retry: "retry", loop: 0, budget: NONE, big: 0, ask: 0, n: 1 };
  const solve = kKeep((c) => {
    const A = aiAgent(c.pay, c.T, c.retry, c.budget, !!c.loop), write = A.steps.filter((s) => /^model|^answer/.test(s[0])).reduce((s, x) => s + x[1], 0), wait = c.big && c.ask && A.refunds ? ASK : 0, use = c.rps * write / AI_AG.batch / c.n;
    const o = { A, refunds: A.refunds, calls: A.calls, read: A.inTok, took: A.t + wait, wait, write, usd: A.usd, use, busy: use, over: A.outcome === "done" ? 0 : 1, told: /told the customer/.test(A.note) ? 1 : 0, bad: 0 };
    return use >= 1 ? Object.assign(o, { stuck: true, come: c.rps, out: c.rps / use }) : o;
  });
  const thin = (c) => Math.max(1, Math.round(c.rps / 0.2));
  const place = (w) => /^model|^answer/.test(w) ? "gpu" : /refund|retry/.test(w) ? "pay" : /email/.test(w) ? "mail" : "shop";
  const like = (c, o) => solve(Object.assign({}, c, o));
  const SAY = { get_order: "the order", get_policy: "the rules", issue_refund: "pay back", send_email: "a mail" };
  const rounds = (M) => {
    let t = AI_AG.sys + AI_AG.user;
    const L = [];
    M.A.steps.forEach(([w]) => {
      if (/^model|^answer/.test(w)) {
        L.push(t);
        t += AI_AG.call;
      } else if (!/^retry/.test(w)) t += AI_AG.result;
    });
    return L;
  };
  const PANELS = {
    loop: (c, M) => ["It goes round and round", M.A.steps.filter((s) => /^model|^answer/.test(s[0])).slice(0, 5).map(([w, t], i) => kRow(`${i + 1}. ${/^answer/.test(w) ? "answers Ann" : SAY[w.split(" ")[2]] || w}`, kaiSec(t))).join("") + kRow("Asked the model", M.calls + " times") + kRow("All of it took", kaiSec(M.took)) + kRow("Paid back", M.refunds + " time", "good")],
    read: (c, M) => {
      const L = rounds(M);
      return ["It reads all of it again", kBars(L.slice(0, 5).map((t, i) => [`Round ${i + 1}`, t, kN(t), i === Math.min(4, L.length - 1) ? "bad" : ""])) + kRow("Together", kN(M.read) + " tokens", M.read > 2e4 ? "bad" : "warm") + kRow("Ann wrote", AI_AG.user + " tokens") + kRow("It costs", kaiUsd(M.usd))];
    },
    slow: (c, M) => ["Did it work or not?", kRow("The bot waits", c.T + " s") + kRow("The payment needs", c.pay === "slow" ? "12 s" : "0.4 s") + kRow("After 10 s", "it thinks: failed", "bad") + kRow("After 12 s", "the money is gone", "warm") + kRow("So it", c.retry === "none" ? "gives up" : c.retry === "key" ? "asks with the number" : "tries again", c.retry === "key" ? "good" : "bad") + kRow("Paid back", M.refunds + (M.refunds === 1 ? " time" : " times"), M.refunds > 1 ? "bad" : "good")],
    give: (c, M) => ["Just give up?", kRow("Paid back", M.refunds + " time", "good") + kRow("The bot tells Ann", "“it did not work”", "bad") + kRow("Ann’s bank says", "it did") + kRow("A person", "has to find out", "warm") + kRow("Too late is", "not the same as no")],
    key: (c, M) => ["A number for each refund", kRow("First try", "order 4417, step 3") + kRow("Second try", "order 4417, step 3", "good") + kRow("The payment service", "knows it already", "good") + kRow("And says", "“done, one refund”", "good") + kRow("Paid back", M.refunds + " time", M.refunds > 1 ? "bad" : "good") + kRow("The number is made by", "the program")],
    stuck: (c, M) => {
      const L = rounds(M);
      return ["It does not get on", kRow("Round 3", "“read the rules”") + kRow("Round 4", "“read the rules”", "bad") + kRow("Round 5", "“read the rules”", "bad") + kRow("Rounds", String(M.calls), M.calls > 6 ? "bad" : "good") + kRow("Tokens read", kN(M.read), M.read > 2e4 ? "bad" : "warm") + kRow("Paid back", M.refunds ? M.refunds + " time" : "nothing", M.refunds ? "good" : "bad") + kRow("In the end", c.budget < NONE ? "a person takes over" : "nobody stops it", c.budget < NONE ? "good" : "bad")];
    },
    limit: (c) => ["How many rounds?", kBars([3, 6, 12].map((b) => {
      const x = like(c, { budget: b, loop: 1 });
      return [`At most ${b}`, x.read, kN(x.read), b === 12 ? "bad" : "", b === c.budget];
    })) + kRow("Shown", "tokens, when it loops") + kRow("A normal case needs", "5 rounds") + kRow("With 3", "nothing gets done", "bad") + kRow("With 6", "a little room", "good")],
    ask: (c, M) => ["£900 at once", kRow("Usual refund", "£40") + kRow("This one", "£900", "warm") + kRow("Who decides?", c.ask ? "a person" : "the model", c.ask ? "good" : "bad") + kRow("They see", "all it has read") + kRow("Ann waits", c.ask ? "about " + kaiSec(M.wait) : "not at all", c.ask ? "warm" : "") + kRow("Reading, looking up", "needs no yes", "good")],
    need: () => ["Does it have to be an agent?", kRow("Always the same steps", "a program", "good") + kRow("One question, one text", "ask the model once", "good") + kRow("Steps that depend", "an agent") + kRow("It costs", "time, and surprises", "warm") + kRow("First let it", "only look, not touch", "good")],
    sum: (c, M) => ["The whole design", kRow("Paid back", M.refunds + " time", "good") + kRow("Even if it is slow", "only once", "good") + kRow("Rounds", `${M.calls}, at most ${c.budget}`, "good") + kRow("Large sums", "a person says yes", "good") + kRow("It took", kaiSec(M.took)) + kRow("It costs", kaiUsd(M.usd))]
  };
  SD_LIVE["ai-agents"] = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    slow: 1,
    thin,
    legend: [["up", "one step"], ["fail", "something went wrong"]],
    warm: (c) => 21500,
    cards: (c, M) => [{ k: "refunds", t: "Paid back", v: M.refunds, fmt: (v) => v === 1 ? "once" : v ? "twice" : "nothing", tone: M.refunds === 1 && !M.told ? "good" : "bad" }, { k: "calls", t: "Asked the model", v: M.calls, fmt: (v) => v + " times", tone: M.calls > 6 ? "bad" : "" }, { k: "took", t: "Done after", v: M.took, fmt: kaiSec, tone: M.took > 60 ? "warm" : "" }, { k: "read", t: "Tokens it has read", v: M.read, fmt: kN, tone: M.read > 2e4 ? "bad" : "" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Customers", kaiPer], ["pay", "Payments", (v) => v === "ok" ? "are quick" : "need 12 s"], ["T", "The bot waits", (v) => v + " s"], ["retry", "When it takes too long", (v) => ({ none: "it gives up", retry: "it tries again", key: "it asks again with the same number" })[v]], ["loop", "The model", (v) => v ? "goes round in circles" : "follows its plan"], ["budget", "Rounds", (v) => v < NONE ? "at most " + v : "no limit"], ["big", "The sum", (v) => v ? "is large" : "is small"], ["ask", "A person", (v) => v ? "has to say yes" : "is not asked"], ["n", "GPU servers", kN]], [["Paid back", (M) => M.refunds, (v) => v + (v === 1 ? " time" : " times"), true], ["Done after", (M) => M.took, kaiSec, true], ["Tokens it has read", (M) => M.read, kN, true]]),
    operate: {
      start: { pay: "slow", rps: 0.1 },
      rps: [0.05, 5],
      rate: "Customers",
      panels: [["slow", "A slow payment"], ["read", "What it reads"], ["limit", "The rounds"], ["ask", "A large sum"]],
      counts: [{ k: "n", t: "GPU servers", most: 4 }],
      segs: [{ k: "pay", t: "Payments", o: [["ok", "Quick"], ["slow", "Need 12 s"]] }, { k: "retry", t: "When it takes too long", o: [["none", "Give up"], ["retry", "Try again"], ["key", "Same number"]] }, { k: "loop", t: "The model", o: [[0, "Follows its plan"], [1, "Goes in circles"]] }, { k: "budget", t: "Rounds at most", o: [[3, "3"], [6, "6"], [NONE, "No limit"]] }, { k: "big", t: "The sum", o: [[0, "£40"], [1, "£900"]] }, { k: "ask", t: "A person says yes", when: (S) => !!S.big, o: [[0, "No"], [1, "Yes"]] }],
      why(c, M) {
        if (M.stuck) return `Each customer keeps a seat busy for ${kaiSec(M.write)}, and there are ${AI_AG.batch * c.n}. ${c.rps.toFixed(1)} a second are **too many**.`;
        if (M.refunds > 1) return `The first refund needed 12 s, and the bot waited only ${c.T}. It tried again, and that was **a second refund**. Both went through.`;
        if (M.told) return `The bot gave up after ${c.T} s and told Ann that it had failed. Two seconds later **the money was on its way**.`;
        if (c.loop) return `The model keeps reading the rules. ${c.budget < NONE ? `After **${M.calls} rounds** the program stops it, and a person goes on.` : `Nobody stops it: **${M.calls} rounds** and ${kN(M.read)} tokens, and nothing is paid back.`}`;
        if (M.over) return `A normal case needs five rounds, and it may only do **${c.budget}**. So a person has to finish it each time.`;
        return `${M.calls} rounds, ${kaiSec(M.took)}, and the money is paid back **once**.${c.big && !c.ask ? " But nobody has looked at £900." : ""}`;
      },
      goals: [
        { text: "Payments **need 12 s**. Pay the money back **exactly once**, and finish.", test: (c, M) => c.pay === "slow" && M.refunds === 1 && !M.over && !M.stuck, win: "It may ask as often as it likes. The number makes it one refund." },
        { text: "The model goes **in circles**. Stop it before **20,000 tokens**.", test: (c, M) => c.loop && M.read < 2e4 && c.budget >= 5, win: "The limit is in the program, where no text can change it." },
        { text: "**£900**, the same slow payments, and all goes well.", test: (c, M) => c.big && c.ask && c.pay === "slow" && !c.loop && M.refunds === 1 && !M.over && c.budget < NONE, win: "The more it can break, the more somebody should look." }
      ]
    }
  };
}
