import "./c.ASKIWGRQ.js";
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
  kRow
} from "./c.ZRJI6443.js";
import {
  SD_CONCEPTS
} from "./c.FO75J3R7.js";
import "./c.MDPNK7B2.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.heavy.50.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "realtime": { "learn": { "idea": ["In plain HTTP only the client starts a conversation. To show new data quickly you have four options. **Polling**: ask on a timer; simple, but delayed and wasteful when little changes. **Long polling**: the server holds each request open until there is news or a timeout, then the client asks again; fast, still plain HTTP, one request per update.", "**Server-sent events (SSE)**: one long HTTP response the server keeps writing events into; one-way (server to browser), automatic reconnect, works with normal HTTP infrastructure. **WebSockets**: one upgraded connection that carries small messages **both ways**; the best fit for chat, games and collaboration.", "Push means servers hold an **open connection per online user** and need a way to route a message to the server that holds the user, usually a **pub/sub bus**. Connections drop, so clients reconnect with backoff and fetch what they missed from storage. Push is the fast path; the database stays the source of truth."], "flow_title": "Picking a method", "flow": [{ "t": "Changes rarely, delay OK?", "d": "polling" }, { "t": "Server to browser only?", "d": "server-sent events" }, { "t": "Both ways, chatty?", "d": "WebSockets" }, { "t": "Old proxies or simple setup?", "d": "long polling as a fallback" }], "key": [{ "term": "Polling", "means": "The client asks for updates on a fixed timer." }, { "term": "Long polling", "means": "The server keeps a request open until there is news, then the client asks again." }, { "term": "Server-sent events", "means": "A long-lived HTTP response carrying a stream of events to the browser." }, { "term": "WebSocket", "means": "A persistent two-way connection, started by an HTTP upgrade." }, { "term": "Connection server", "means": "A server whose job is holding many open client connections." }, { "term": "Presence", "means": "Knowing which users are online, and on which server." }, { "term": "Thundering herd", "means": "Many clients reconnecting at the same instant after a failure." }], "numbers": ["A tuned server holds about **50,000 to 1 million** idle connections; around **10 to 50 KB** of memory each.", "Polling every **5 s** with 1 million users is **200,000** requests a second, mostly empty.", "Push delay is about **one network trip**, 20 to 100 ms."], "how_intro": "The three chapters, plus scaling connections.", "how": [{ "title": "Polling", "text": ["Easy, stateless and cache-friendly. Delay is half the interval on average; cost is users ÷ interval requests a second whether or not anything changed."], "sim": "live" }, { "title": "Push over an open connection", "text": ["The server sends as soon as it knows. Use a pub/sub bus so any service can reach the connection server holding a user."], "sim": "live" }, { "title": "Reconnect and catch up", "text": ["Assume connections drop. Store first, push second. On reconnect, the client sends its last-seen ID and fetches the gap. Add jitter to reconnect timers."], "sim": "live" }, { "title": "Scaling connections", "text": ["Connection servers are stateful: load balancers must support long-lived connections, deploys must drain connections gently, and a presence store tracks who is on which server."] }], "choose": [{ "q": "A sports site shows live scores to 2 million viewers; updates come every few seconds, only from server to browser. What do you use?", "option": [{ "name": "Poll every second", "grade": "Weak", "text": "2 million requests a second, most of them returning the same score." }, { "name": "Server-sent events", "grade": "Strong", "text": "One-way push over plain HTTP with built-in reconnect. Scores reach viewers in milliseconds.", "sim": "live" }, { "name": "WebSockets", "grade": "Good", "text": "Works, but two-way connections are more than you need, and need more special handling." }] }, { "q": "A dashboard of daily sales totals updates once an hour. How should it refresh?", "option": [{ "name": "WebSockets with a pub/sub bus", "grade": "Weak", "text": "A lot of moving parts for data that changes hourly." }, { "name": "Poll every few minutes", "grade": "Strong", "text": "Simple, cheap and cache-friendly; a few minutes of delay does not matter here.", "sim": "live" }] }], "tradeoffs": [{ "choice": "Frequent, two-way updates", "pick": "WebSockets", "over": "polling", "why": "Low delay and tiny messages, at the cost of stateful servers and connection routing." }, { "choice": "Rare updates", "pick": "polling", "over": "push", "why": "Stateless and simple; the delay is acceptable when data changes slowly." }], "related": ["chat", "leaderboard", "feature-flags", "collab-editor"], "interview": { "intro": "Pick the method from how often data changes and in which direction, then explain how a message finds the server holding the user.", "when": ["Chat, live comments, collaborative editing, games.", "Live scores, prices, delivery tracking.", "Any `the user should see it immediately` requirement."], "say": [{ "weak": "We'll use WebSockets for real time.", "strong": "Clients hold a WebSocket to a connection server; a Redis-backed presence map says which server holds each user; the chat service saves the message, then publishes to the user's channel so that server pushes it. On reconnect the client sends its last message ID and fetches the gap." }, { "weak": "We'll poll the server.", "strong": "Driver locations change every 4 seconds and only flow one way, so the rider app uses SSE; polling every 4 seconds would be 250,000 requests a second at our scale." }], "traps": ["Pushing without storing, so dropped connections lose messages.", "Forgetting that connection servers are stateful and need routing.", "Using WebSockets for data that changes once an hour."] }, "check": [{ "q": "Polling every 10 s: roughly how long does a new update wait before the user sees it, on average?", "options": ["About 5 s", "About 10 ms", "About 1 minute"], "answer": 0, "why": "Half the interval, on average." }, { "q": "Which method is two-way over one connection?", "options": ["Server-sent events", "WebSockets", "Polling"], "answer": 1, "why": "SSE is server to browser only." }, { "q": "A user's connection drops and messages arrive meanwhile. How do they get them?", "options": ["They are lost", "On reconnect the client asks for everything after its last-seen ID", "The server sends an email"], "answer": 1, "why": "Storage is the source of truth; push is the fast path." }, { "q": "Why is a pub/sub bus used with WebSocket servers?", "options": ["To compress messages", "To route a message to whichever server holds the user's connection", "To store messages"], "answer": 1, "why": "Any service can publish; the right connection server receives it." }] }, "sim": [{ "id": "live", "title": "Realtime, live", "live": "realtime", "intro": "20,000 fans follow a football match on their phones. Something happens about every thirty seconds, and everybody wants to know at once. But a web server only answers when it is asked. One dot on this board stands for many fans.", "outro": "The fans asked and asked, then waited, then kept a line open, and all called back when a server fell. Now follow the match yourself.", "step": [{ "from": "client", "to": "lb", "msg": "Ask again", "kind": "how it works", "t": "“Anything new?”", "say": "Every phone asks every ten seconds. The server answers, most of the time with “nothing new”. News is five seconds old on average when a fan sees it. This is **polling**.", "idea": "Simple, and always a bit late.", "panel": "ask" }, { "from": "client", "to": "lb", "msg": "Ask faster", "kind": "problem", "t": "And if they ask every two seconds?", "say": "Now news is only a second old. But the questions grow five times. With 60,000 fans they overload both servers, and nine in ten answers still say “nothing new”.", "idea": "Quicker news, and mostly empty answers.", "set": { "every": 2, "fans": 6e4 }, "panel": "ask" }, { "from": "client", "to": "lb", "msg": "Wait with the answer", "kind": "improvement", "t": "The server holds the question", "say": "The phone asks once, and the server does not answer until there is news. Then the phone asks again. Now there is one question for each piece of news. This is **long polling**.", "idea": "Do not say “nothing new”. Say nothing.", "set": { "how": "wait" }, "panel": "ways" }, { "from": "client", "to": "lb", "msg": "A line that stays open", "kind": "solution", "t": "News comes by itself", "say": "Even better: the line stays open, and the server sends whenever it has something. **Server-sent events** go one way, a **WebSocket** both ways, for a chat. No more questions at all.", "idea": "Do not ask. Be told.", "set": { "how": "line" }, "panel": "ways" }, { "from": "client", "to": "lb", "msg": "Lines need memory", "kind": "trade-off", "t": "Little work, many lines", "say": "An open line costs almost no work, but some memory, even when nothing happens. With 200,000 fans two servers run out of lines long before they run out of work.", "idea": "Count the lines, not the requests.", "set": { "fans": 2e5 }, "panel": "lines" }, { "from": "client", "to": "lb", "msg": "More servers", "kind": "solution", "t": "Five servers share the lines", "say": "Five servers hold 40,000 lines each. The balancer gives a new line to the server with the fewest, because a line stays for a whole match.", "idea": "Lines stay where they are.", "set": { "n": 5 }, "panel": "lines" }, { "from": "client", "to": "lb", "msg": "Who hears it?", "kind": "problem", "t": "Only one server knows", "say": "A goal! The news reaches server 1, and it tells its own fans. The fans on the other four servers have an open line and hear nothing.", "idea": "A fan hangs on one server. News must reach all of them.", "set": { "bus": 0 }, "panel": "bus" }, { "from": "client", "to": "lb", "msg": "Tell all servers", "kind": "solution", "t": "Between the servers", "say": "The news now goes into a **topic**, and every server reads it and tells its own fans. For a private message the server looks up where Ada's line is.", "idea": "First to all servers, then to their fans.", "set": { "bus": 1 }, "panel": "bus" }, { "from": "client", "to": "lb", "msg": "One falls", "kind": "problem", "t": "Everybody calls back", "say": "A server dies, and 40,000 lines are gone. All these phones notice at once and call again within five seconds. Opening a line is real work, and the others are overloaded. They may fall next.", "idea": "Those who come back together knock down the door.", "set": { "down": 1 }, "panel": "back" }, { "from": "client", "to": "lb", "msg": "Not all at once", "kind": "improvement", "t": "Come back a little later", "say": "Each phone now waits a random time, up to thirty seconds, before it calls. The same phones, the same work, spread out. The others hardly notice.", "idea": "A little chance keeps the crowd apart.", "set": { "calm": 1 }, "panel": "back" }, { "from": "client", "to": "lb", "msg": "The whole design", "kind": "complete design", "t": "And nothing is missed", "say": "Every piece of news has a number. A phone that was away says “I saw 41” and first gets 42 and 43. Open lines, a topic behind them, a slow return, and a number for each piece of news.", "idea": "Told at once, and nothing missed.", "set": { "gap": 1, "n": 6 }, "panel": "gap" }] }], "play": { "intro": "Browsers keep a connection open to connection servers; new messages travel over a pub/sub bus. Push the traffic and see what fills.", "rps": 3e3, "flow": [{ "name": "Push to browsers", "share": 0.6, "path": ["client", "lb", "ws", "bus"] }, { "name": "Send and save", "share": 0.4, "path": ["client", "lb", "ws", "bus", "chat", "db"] }], "node": [{ "id": "ws", "n": 2, "cap": 1e4 }, { "id": "chat", "n": 2, "cap": 3e3 }, { "id": "db", "cap": 4e3 }], "goal": [{ "text": "Push traffic until the **Messages DB** goes past 100%.", "overload": "db", "hold": 2, "win": "Every sent message is saved once, however many people receive it." }, { "text": "Serve **30,000** requests a second with p95 under **150 ms** and under **1%** errors.", "rps": 3e4, "p95": 150, "err": 1 }, { "text": "At **10,000** a second, **kill a server** and keep errors under **1%**.", "rps": 1e4, "killed": true, "err": 1, "win": "Spare capacity means one dead server does not hurt anyone." }] } } });

// src/js/14-realtime.js
{
  let facts = function(c) {
    const ask = per(c) * ASKMS / 1e3 / W / left(c), push = c.how === "line" ? c.fans / NEWS * PUSH / 1e3 / W / left(c) : 0, join = calls(c) * JOINMS / 1e3 / W / left(c), lines = c.how === "ask" ? 0 : c.fans / left(c) / LINES;
    return { rps: per(c), ask, push, join, cpu: ask + push + join, lines, busy: Math.max(ask + push + join, lines), waste: c.how === "ask" ? 1 - Math.min(1, c.every / NEWS) : 0, late: c.how === "ask" ? c.every * 500 + 40 : c.how === "wait" ? 60 : 45, miss: c.how === "line" && !c.bus && c.n > 1 ? 1 - 1 / c.n : 0 };
  }, run = function(c, n, seed, keep = true) {
    const f = facts(c), over = f.cpu >= 1;
    let S = [], up = 0;
    return kPlay({
      n,
      rate: SHOW,
      seed,
      keep,
      look: 60,
      setup(s) {
        S = Array.from({ length: c.n }, (_, i) => s.st("s" + i, over ? 2 : 8));
      },
      *make(r, s) {
        const live = left(c), i = Math.floor(s.R() * live), sv = "s" + i, joins = c.how === "line" && c.down && s.R() < 0.7;
        if (c.how === "line" && !joins) {
          const all = c.bus ? live : 1;
          if (r.i % (4 * all) === 0) yield ["go", "src", "s" + Math.floor(r.i / 4) % live, 60, "cdc"];
          else yield 60;
          yield ["back", "u", c.bus ? sv : "s0", 90, "res"];
          return;
        }
        yield ["go", "u", sv, 60, joins ? "fail" : "req"];
        if (c.how === "wait") {
          yield ["take", S[i], "u"];
          yield 500;
          s.free(S[i]);
        } else yield ["in", S[i], over ? 2e3 * live / SHOW * Math.min(2, f.cpu) : 30, "u"];
        const hit = c.how !== "ask" || s.R() > f.waste;
        yield ["back", "u", sv, 60, hit ? "res" : "ask"];
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", tight ? "Fans" : kN(c.fans) + " fans", 0, 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c), line = c.how === "line";
    for (let i = 0; i < c.n; i++) {
      const dead = i >= c.n - c.down, b = kLoad(M.cpu);
      N.push(kPart("s" + i, line ? "ws" : "app", tight ? "S" + (i + 1) : "Server " + (i + 1), ...c.n > 3 ? kAt(3.6 + i % 2 * 2.3, -1.2 + (i - (c.n - 1) / 2) * 1.4) : kAt(4.2, -1.2 + (i - (c.n - 1) / 2) * 2.5), Object.assign(c.n > 1 ? { small: 1 } : {}, dead ? { state: "dead", tag: i === c.n - 1 ? "Down" : "", low: 1 } : M.cpu >= 1 ? b : M.lines >= 1 ? { state: "over", tag: "No lines left" } : line || c.how === "wait" ? { state: "ok", tag: tight ? "" : kN(c.fans / left(c)) + " lines" } : tight ? { state: b.state, tag: "" } : b, (tight || c.n > 2) && i && !dead ? { tag: "" } : {})));
      E.push(["u", "s" + i]);
    }
    if (line) {
      N.push(kPart("src", "kafka", "News", ...kAt(c.n > 3 ? 8.6 : 7.6, -1.2)));
      for (let i = 0; i < c.n; i++) if (c.bus || i === 0) {
        if (i < c.n - c.down) E.push(["src", "s" + i]);
      }
    }
    return { nodes: N, edges: E };
  };
  const W = 16, ASKMS = 8, JOINMS = 25, PUSH = 0.08, LINES = 5e4, NEWS = 30, BACK = 5;
  const base = { fans: 2e4, how: "ask", every: 10, n: 2, down: 0, calm: 0, bus: 1, gap: 0 };
  const per = (c) => c.how === "ask" ? c.fans / c.every : c.how === "wait" ? c.fans / NEWS : 0;
  const left = (c) => Math.max(1, c.n - c.down), calls = (c) => c.down && c.how === "line" ? c.fans / c.n / (c.calm ? 30 : BACK) : 0;
  const SHOW = 26;
  const solve = kKeep((c) => {
    const f = facts(c);
    return Object.assign({ p50: f.late, p99: f.late * 2, bad: f.miss, out: per(c), cap: c.fans / f.busy }, f, f.cpu >= 1 ? { stuck: true } : {});
  });
  const like = (c, o) => solve(Object.assign({}, c, o));
  const PANELS = {
    ask: (c, M) => ["Asking for news", kRow("Fans", kN(c.fans)) + kRow("Each asks", c.how === "ask" ? `every ${c.every} s` : "once, and waits") + kRow("Questions", kN(M.rps) + "/s", M.cpu >= 1 ? "bad" : "") + kRow("“Nothing new”", kPct(M.waste), M.waste > 0.5 ? "bad" : "good") + kRow("News comes after", kMs(M.late), M.late > 1e3 ? "bad" : "good")],
    ways: (c) => ["Requests a second", kBars([["Ask every 10 s", { how: "ask", every: 10 }], ["Ask every 2 s", { how: "ask", every: 2 }], ["Wait for news", { how: "wait" }], ["Open line", { how: "line" }]].map(([t, o]) => {
      const X = like(c, Object.assign({ down: 0 }, o));
      return [t, X.rps, kN(X.rps), X.cpu >= 1 ? "bad" : "good", c.how === o.how && (c.how !== "ask" || c.every === o.every)];
    })) + kRow("News after", kMs(M0(c)))],
    lines: (c, M) => ["Open lines", kRow("Fans", kN(c.fans)) + kRow("Lines on a server", kN(c.fans / left(c)), M.lines >= 1 ? "bad" : "good") + kRow("It can hold", kN(LINES)) + kRow("Memory for one", "10 KB") + kRow("Memory in all", kN(c.fans * 10 / 1e3) + " MB") + kRow("Work with them", kPct(M.cpu), "good")],
    bus: (c, M) => ["Goal! Who hears of it?", kRow("Told to", c.bus ? "all servers" : "server 1", c.bus ? "good" : "bad") + kRow("Fans on it", c.bus ? "all" : kPct(1 / c.n)) + kRow("They hear nothing", kPct(M.miss), M.miss ? "bad" : "good") + kRow("Each server tells", "its own fans")],
    back: (c, M) => ["Everybody calls back", kRow("Lines lost", kN(c.fans / c.n)) + kRow("They call back", c.calm ? "spread over 30 s" : "within 5 s") + kRow("New lines", kN(calls(c)) + "/s") + kRow("One needs", kMs(JOINMS)) + kRow("The others are", kPct(M.cpu) + " busy", M.cpu >= 1 ? "bad" : "good")],
    gap: (c) => ["Away for 20 seconds", kRow("Fan", "last saw number 41") + kRow("Calls back", c.gap ? "“after 41, please”" : "“hello”", c.gap ? "good" : "bad") + kRow("Gets", c.gap ? "42, 43, then live" : "only what comes now", c.gap ? "good" : "bad") + kRow("Missed", c.gap ? "nothing" : "a goal", c.gap ? "good" : "bad")],
    sum: (c, M) => ["The whole design", kRow("Fans", kN(c.fans)) + kRow("Open lines", kN(c.fans / left(c)) + " a server") + kRow("News after", kMs(M.late), "good") + kRow("Servers busy", kPct(M.cpu), "good") + kRow("One dies", "come back slowly")]
  };
  const M0 = (c) => solve(c).late;
  SD_LIVE.realtime = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    legend: [["ask", "nothing new"], ["cdc", "news"], ["fail", "calls back"]],
    slow: 5,
    cards: (c, M) => [{ k: "late", t: "News comes after", v: M.stuck ? NaN : M.late, fmt: (v) => isFinite(v) ? kMs(v) : "no limit", tone: M.stuck || M.late > 3e3 ? "bad" : M.late > 500 ? "warm" : "good" }, { k: "rps", t: "Requests", v: M.rps + calls(c), fmt: (v) => kN(v) + "/s", tone: "" }, { k: "cpu", t: "Servers busy", v: M.cpu, fmt: kPct, tone: M.cpu >= 0.9 ? "bad" : M.cpu >= 0.7 ? "warm" : "good" }, M.miss ? { k: "bad", t: "Hear nothing", v: M.miss, fmt: kPct, tone: "bad" } : { k: "lines", t: "Lines in use", v: M.lines, fmt: kPct, tone: M.lines >= 1 ? "bad" : M.lines > 0.8 ? "warm" : "good" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["fans", "Fans", kN], ["how", "They", (v) => ({ ask: "ask again and again", wait: "ask, and the answer waits", line: "keep a line open" })[v]], [(c) => c.how === "ask" ? c.every : null, "Each asks every", (v) => v + " s"], ["n", "Servers"], ["down", "Servers down"], ["calm", "They call back", (v) => v ? "over 30 s" : "at once"], ["bus", "News goes to", (v) => v ? "all servers" : "one server"], ["gap", "After a break", (v) => v ? "they say what they saw last" : "they start anew"]], [["Requests", (M) => M.rps, (v) => kN(v) + "/s", true], ["News comes after", (M) => M.late, kMs, true], ["Servers busy", (M) => M.cpu, kPct, true], ["Hear nothing", (M) => M.miss, kPct, true]]),
    operate: {
      start: { fans: 6e4, n: 3 },
      counts: [{ k: "n", t: "Servers", unit: "server", most: 5, down: "down" }],
      panels: [["ways", "Compare"], ["lines", "Open lines"], ["back", "Calling back"]],
      segs: [{ k: "fans", t: "Fans", o: [[2e4, "20,000"], [6e4, "60,000"], [2e5, "200,000"]] }, { k: "how", t: "They", o: [["ask", "Keep asking"], ["wait", "Wait for news"], ["line", "Keep a line open"]] }, { k: "every", t: "Each asks every", when: (S) => S.how === "ask", o: [[10, "10 s"], [2, "2 s"], [1, "1 s"]] }, { k: "calm", t: "After a break they call back", when: (S) => S.how === "line", o: [[0, "At once"], [1, "Over 30 s"]] }, { k: "bus", t: "News goes to", when: (S) => S.how === "line", o: [[0, "One server"], [1, "All servers"]] }],
      fix(c) {
        if (c.how !== "line") {
          c.bus = 1;
        }
        return c;
      },
      why(c, M) {
        if (M.join > 0.5 && M.cpu >= 1) return `${kN(c.fans / c.n * c.down)} fans lost their line and all call back within five seconds. That is **${kN(calls(c))}** new lines a second, and each is work. The other servers may fall next.`;
        if (M.cpu >= 1) return `${kN(M.rps)} questions a second, and **${kPct(M.waste)}** of the answers are “nothing new”.`;
        if (M.lines >= 1) return `Open lines cost little work, but each needs memory. One server can hold ${kN(LINES)}, and here it would need **${kN(c.fans / left(c))}**.`;
        if (M.miss) return `The news reaches one server. Fans on the others keep their line open and **hear nothing**.`;
        return c.how === "ask" ? `Each fan asks every ${c.every} s, so news is **${kMs(M.late)}** old on average, and ${kPct(M.waste)} of the questions are for nothing.` : `News arrives after **${kMs(M.late)}**. The servers are ${kPct(M.cpu)} busy and hold ${kN(c.fans / left(c))} lines each.`;
      },
      goals: [
        { text: "Bring news to 60,000 fans in **under 100 ms**.", test: (c, M) => c.fans >= 6e4 && !M.stuck && M.late < 100 && M.lines < 1 && !M.miss, win: "Nobody asks. They are told." },
        { text: "Do it for **200,000** fans.", test: (c, M) => c.fans === 2e5 && !M.stuck && M.late < 100 && M.lines < 1 && !M.miss, win: "Lines need memory, so they need more servers." },
        { text: "Let one server **die**, and keep the others standing.", test: (c, M) => c.how === "line" && c.down >= 1 && !M.stuck && M.lines < 1.01 && !M.miss, win: "They come back a little at a time." }
      ]
    }
  };
}
