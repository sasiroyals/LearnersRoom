import {
  kaiLoad,
  kaiPer,
  kaiSec,
  kaiTalk
} from "./c.6LWOTPDQ.js";
import "./c.IP2AQQSF.js";
import {
  SD_LIVE,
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

// src/js/gen/design.SD_CONCEPTS.ai.heavy.25.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "streaming-tokens": { "learn": { "idea": ["A model writes its answer one token per decode step, so a 250-token answer takes about 10 seconds on a busy server. **Streaming** sends each token as soon as it exists, so the wait people feel is the **time to first token** (TTFT), not the time to the last.", "The usual transport is **server-sent events** (SSE): one ordinary HTTP response with the type `text/event-stream`, kept open, carrying a small `data:` event per token or few tokens. WebSockets also work, but SSE is simpler, passes through most proxies, and has a built-in way to resume (`Last-Event-ID`).", "Streaming changes the plumbing. Every hop holds a connection for seconds, not milliseconds, so connection limits matter; no proxy may buffer the body; idle timeouts must outlast the gaps between tokens; and a dropped connection should resume, not start the expensive work again."], "flow_title": "Two numbers instead of one", "flow": [{ "t": "TTFT", "d": "network + queue + prefill: what the user waits for" }, { "t": "TPOT", "d": "one decode step: how fast the text fills in" }, { "t": "Total", "d": "TTFT + output tokens × TPOT" }], "key": [{ "term": "Streaming", "means": "Sending the answer in pieces while it is being generated." }, { "term": "Server-sent events (SSE)", "means": "An HTTP response of type text/event-stream that stays open and carries `data:` lines, one event at a time." }, { "term": "Time to first token (TTFT)", "means": "From sending the request to receiving the first token." }, { "term": "Time per output token (TPOT)", "means": "The gap between tokens: one decode step. Its inverse is tokens per second per user." }, { "term": "Response buffering", "means": "A proxy collecting a whole response before passing it on. It breaks streaming and must be turned off." }, { "term": "Last-Event-ID", "means": "An SSE header the client sends when it reconnects, so the server can continue where it stopped." }], "numbers": ["8B model, full batch on an H100: TTFT about **75 ms** on the server, TPOT about **42 ms** (about **24 tokens/s**). With a single request the step is about 6 ms.", "People read about **4 words** (5 tokens) a second, so anything above about 10 tokens a second feels instant.", "A 250-token answer takes about **10 s** to generate in a full batch, whether or not it streams.", "Default idle timeouts are often **60 s** on load balancers: fine for token gaps, but long tool calls in the middle of an answer can hit them."], "how_intro": "The chapters on the left, explained. Press Watch it to replay one.", "how": [{ "title": "Without streaming", "text": ["The whole answer is collected, then sent. The user sees nothing for seconds.", "A dropped connection at the end throws all of the work away."], "sim": "live" }, { "title": "With server-sent events", "text": ["One response that stays open, one small event per token. The first words appear after TTFT.", "Every hop must flush each event: one buffering proxy turns the stream back into a long wait."], "sim": "live" }, { "title": "Resuming a broken stream", "text": ["Give each stream an id and number its events. Keep the tail of the answer for a minute after the client drops.", "On reconnect, the client sends Last-Event-ID and receives only what it missed, with no extra GPU work."], "sim": "live" }], "choose": [{ "q": "Users say answers 'freeze for 10 seconds then appear all at once', but the API streams correctly in tests. What is most likely?", "option": [{ "name": "The GPU is too slow", "grade": "Weak", "text": "A slow GPU would make the text fill in slowly, not arrive all at once." }, { "name": "A proxy or load balancer on the path is buffering the response body", "grade": "Strong", "text": "Buffering collects the stream and releases it at the end. Turn it off for event-stream responses (for example `X-Accel-Buffering: no` on NGINX).", "sim": "live" }, { "name": "The browser cannot show streams", "grade": "Weak", "text": "Every modern browser can read a response body as it arrives." }] }, { "q": "A stream breaks at token 180 of 250. What should happen?", "option": [{ "name": "The app retries the whole request", "grade": "Good", "text": "It works, but pays for the prefill and all 250 tokens again, and the user sees the answer restart." }, { "name": "The router keeps the rest of the answer briefly and the app resumes with Last-Event-ID", "grade": "Strong", "text": "The user sees the answer continue, and no GPU work is repeated.", "sim": "live" }, { "name": "Show an error", "grade": "Weak", "text": "The answer exists; throwing it away is the worst outcome." }] }], "tradeoffs": [{ "choice": "Transport", "pick": "server-sent events", "over": "WebSockets", "why": "Answers flow one way, from server to user. SSE is plain HTTP, works through most proxies and can resume. WebSockets are needed only when the client must also send a stream." }, { "choice": "Latency target", "pick": "TTFT and TPOT separately", "over": "one end-to-end number", "why": "A 10-second answer with a 0.1 s TTFT feels fast; one total number hides which part to fix." }], "related": ["inference-router"], "interview": { "intro": "Interviewers expect streaming in any chat design. The follow-ups are about the plumbing: connections held for seconds, buffering, timeouts and resuming.", "when": ["Any user-facing generation longer than a second.", "When stating latency targets: give TTFT and TPOT.", "When the design has proxies, load balancers or a gateway between user and model."], "say": [{ "weak": "We return the answer when it is ready.", "strong": "We stream over server-sent events: TTFT target 500 ms at p95, then about 20 to 50 tokens a second depending on load; proxies have buffering off, and streams can resume with Last-Event-ID." }, { "weak": "Latency is 10 seconds.", "strong": "Generation takes about 10 seconds, but the user sees the first token after about 100 ms; we watch TTFT and TPOT separately." }], "traps": ["Giving one latency number for a streamed answer.", "Forgetting that every hop now holds a connection for seconds, so connection limits and idle timeouts change.", "Retrying a broken stream from scratch and paying for the answer twice."] }, "check": [{ "q": "What does streaming improve?", "options": ["The total time to generate the answer", "The time until the user sees the first words", "The GPU's throughput"], "answer": 1, "why": "The work is the same; the waiting before reading starts is what shrinks." }, { "q": "Which number is one decode step?", "options": ["Time to first token", "Time per output token", "Network round trip"], "answer": 1, "why": "Each step produces one token per request, so the gap between tokens is one step." }, { "q": "Answers arrive all at once after a long pause. Where would you look first?", "options": ["The GPU's memory", "Response buffering in a proxy or load balancer", "The tokenizer"], "answer": 1, "why": "Buffering collects the stream before passing it on." }, { "q": "What does Last-Event-ID let a server do?", "options": ["Authenticate the user", "Continue a broken stream from where the client stopped", "Pick a GPU server"], "answer": 1, "why": "The client says the last event it received; the server sends only what comes after it." }] }, "sim": [{ "id": "live", "title": "Words as they come, live", "live": "streaming-tokens", "intro": "A model writes its answer word by word, for some seconds. You can wait for the end and send all of it, like a letter. Or you can let people watch. For that, every part on the way has to play along, and one that does not is enough to spoil it.", "outro": 'Send at once, say "still here", and go on where it broke. Now try it with lines that break.', "step": [{ "from": "app", "to": "lb", "msg": "Like a letter", "kind": "how it works", "t": "Sent when it is done", "say": "You ask. The GPU reads and writes, and when the last word is there, the answer is **sent as a whole**. For a second and a half you look at an empty page. That is not nice, but it works.", "idea": "The first word is ready long before you see it.", "panel": "end" }, { "from": "app", "to": "lb", "msg": "It gets fuller", "kind": "problem", "t": "One in six has left", "say": "Now more people ask, 23 a second. The GPU writes for all of them at once, and so more slowly for each. The empty page stays **more than two seconds**, and some people think it is broken and leave. The GPU writes on for them.", "idea": "Nobody waits gladly in front of nothing.", "set": { "rps": 23 }, "panel": "leave" }, { "from": "app", "to": "lb", "msg": "Watch it", "kind": "solution", "t": "Every word on its own", "say": "Now each word is sent **as soon as it exists**, over one line that stays open. But the balancer in between means well: it collects sixteen kilobytes first, because that is less work. So you wait, and then get eighty words in one heap.", "idea": "One part that waits makes all of you wait.", "set": { "stream": 1 }, "panel": "sse" }, { "from": "app", "to": "lb", "msg": "Pass it on", "kind": "solution", "t": "Do not collect", "say": "The balancer is told: **pass on what you get**, at once. Now the first word is there after a tenth of a second. It is the same GPU, the same speed and the same answer.", "idea": "Check every part on the way. One is enough to stop it.", "set": { "heap": 0 }, "panel": "sse" }, { "from": "app", "to": "lb", "msg": "How fast?", "kind": "insight", "t": "You read more slowly than it writes", "say": "There are now two times that matter: how long until **the first word**, and how long from one to the next. People read about five tokens a second. As long as it writes more than that, nobody feels that the GPU is full.", "idea": "Quick to begin, and never slower than the eye.", "panel": "read" }, { "from": "app", "to": "lb", "msg": "A silence", "kind": "problem", "t": '"Let me look that up"', "say": "In the middle of the answer the model asks **a tool** that needs 75 seconds. Not a letter comes through the line. After sixty seconds the balancer thinks nobody is there any more, and hangs up. You have half a sentence.", "idea": "Silence and death look the same from outside.", "set": { "tool": 1, "rps": 5 }, "panel": "tool" }, { "from": "app", "to": "lb", "msg": "Still here", "kind": "solution", "t": "A letter every fifteen seconds", "say": 'So every fifteen seconds an **empty message** goes through the line. It means "still here", and the page does not show it. The balancer hears something and stays. After 75 seconds the answer goes on.', "idea": "If you need long, say so now and then.", "set": { "beat": 1 }, "panel": "tool" }, { "from": "app", "to": "lb", "msg": "A tunnel", "kind": "problem", "t": "Gone at word 120", "say": "Your train goes into **a tunnel**, and the line breaks. When you come out, the page asks once more. The GPU begins again, and writes something else, as it never says it twice in the same way. What you had read is gone.", "idea": "The work was done. Only the line was not there.", "set": { "tool": 0, "cut": 1, "rps": 20 }, "panel": "cut" }, { "from": "app", "to": "lb", "msg": "Go on", "kind": "solution", "t": '"I have 120"', "say": 'Each word gets **a number**, and the router keeps all it has sent for another minute. When you are back, the page says "I have 120", and gets 121 and all that came meanwhile. The GPU does not even hear of it.', "idea": "Remember what you have said, for those who did not hear.", "set": { "keep": 1 }, "panel": "cut" }, { "from": "app", "to": "lb", "msg": "Open lines", "kind": "trade-off", "t": "Many people on the phone", "say": "A web page is done in a blink. A stream stays **open for seconds**, so far more lines are open at the same time, and each part has to hold them. And if you bring a new version, you have to let them all finish first.", "idea": "You pay for watching with lines that stay open.", "panel": "open" }, { "from": "app", "to": "lb", "msg": "All together", "kind": "complete design", "t": "The complete design", "say": "Words that go out at once, no one who collects them, a sign of life in a silence, and numbers for the tunnel. You see the first word in a tenth of a second, and never lose the last.", "idea": "Let people watch you work.", "set": { "beat": 1 }, "panel": "sum" }] }], "play": { "intro": "Every request holds a stream open for its whole answer, through the load balancer, the gateway and the router, while the GPU writes it. Push traffic and see which part runs out first.", "rps": 100, "flow": [{ "name": "Streamed chat answer", "share": 1, "path": ["app", "lb", "gw", "router", "gpu"] }], "node": [{ "id": "gpu", "n": 6, "serve": { "gpu": "h100", "model": "8b", "prompt": 1e3, "output": 250 } }], "goal": [{ "text": "Push traffic until the **GPU servers** go past 100%.", "overload": "gpu", "hold": 2 }, { "text": "Serve **400** requests a second with under **1%** errors and p95 under **300 ms** to the first token.", "rps": 400, "err": 1, "p95": 300, "win": "About 27 H100 servers: 17 would carry the tokens, the rest keep the first-token wait short. The plumbing in front is cheap; the GPUs set the size of the fleet." }, { "text": "At **250** a second, **kill a server** and keep errors under **1%**.", "rps": 250, "killed": true, "err": 1 }] } } });

// src/js/14-streaming-tokens.js
{
  let run = function(c, n, seed, keep = true) {
    const M = solve(c), heap = c.stream && c.heap, say = !c.stream ? 1 : heap ? Math.ceil(O / M.chunk) : 8;
    return kaiTalk({
      n,
      rate: c.rps / (keep ? thin(c) : 1),
      seed,
      keep,
      path: ["u", "lb", "rt", "gpu"],
      read: M.read,
      write: (M.gen - M.read) * 1.02,
      stream: c.stream,
      say,
      no: (s, r) => c.cut && !(c.stream && c.keep) && s.R() < CUT * 2,
      also(s) {
        if (!c.beat) return;
        const g = () => {
          if (!s.on()) return;
          s.side(function* () {
            yield ["back", "lb", "rt", 300, "cdc"];
            yield ["back", "u", "lb", 300, "cdc"];
          });
          s.at(s.t + 1500, g);
        };
        g();
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", "People", ...kAt(0, 0), { tag: "" })], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c);
    N.push(kPart("lb", "lb", tight ? "Balancer" : "Load balancer", ...kAt(2.9, 0), M.hung ? { tag: "Hangs up", state: "over" } : c.stream && c.heap ? { tag: "Collects", state: "warm" } : { tag: "" }), kPart("rt", "gateway", "Router", ...kAt(5.7, 0), { tag: c.keep ? "keeps a copy" : "" }), kPart("gpu", "gpu", "GPU", ...kAt(8.5, 0), kLoad(M.use)));
    E.push(["u", "lb"], ["lb", "rt"], ["rt", "gpu"]);
    if (c.tool) {
      N.push(kPart("tool", "ext", tight ? "Tool" : "A slow tool", ...kAt(5.6, 2.7), { low: 1, small: 1, tag: TOOL + " s" }));
      E.push(["rt", "tool"]);
    }
    return { nodes: N, edges: E };
  };
  const P = 1e3, O = 250, NET = 0.04, EVENT = 200, HEAP = 16384, READS = 5, TOOL = 75, IDLE = 60, BEAT = 15, CUT = 0.03, AT = 0.5, LEFT = 0.1;
  const base = { rps: 5, stream: 0, heap: 1, tool: 0, beat: 0, cut: 0, keep: 0, n: 1 };
  const solve = kKeep((c) => {
    const L = kaiLoad({ rps: c.rps, n: c.n, prompt: P, output: O }), first = L.first + NET, all = L.gen + NET + (c.tool ? TOOL : 0), chunk = Math.min(O, Math.round(HEAP / EVENT)), held = c.stream && c.heap, see = !c.stream ? all : held ? L.S.prefill + chunk * L.step + NET : first;
    const hung = c.tool && !(c.stream && c.beat) ? 1 : 0, lost = c.cut && !(c.stream && c.keep) ? CUT : 0, waste = lost * AT;
    return { see, first, all, words: L.words, step: L.step, B: L.B, use: L.use, busy: L.use, chunk, hung, lost, waste, open: c.rps * all, read: L.S.prefill, gen: L.gen, leave: 1 - Math.exp(-LEFT * Math.max(0, see - 0.5)), bad: Math.max(hung, lost), stuck: L.stuck, come: c.rps, out: L.out };
  });
  const thin = (c) => Math.max(1, Math.round(c.rps / 5));
  const like = (c, o) => solve(Object.assign({}, c, o));
  const PANELS = {
    end: (c, M) => ["A letter, sent when it is done", kRow("Read the question", kaiSec(M.read)) + kRow("Write " + O + " tokens", kaiSec(M.gen - M.read)) + kRow("You see something", "after " + kaiSec(M.see), M.see > 1 ? "bad" : "good") + kRow("It was ready to show", "after " + kaiSec(M.first), "good") + kRow("GPU", kPct(M.use) + " busy")],
    leave: (c, M) => ["How long does one wait?", kBars([[5, "5/s"], [15, "15/s"], [23, "23/s"]].map(([r, t]) => {
      const X = like(c, { rps: r, stream: 0 });
      return ["At " + t, X.see, kaiSec(X.see), r === 23 ? "bad" : "", c.rps === r];
    })) + kRow("Leave before it comes", kPct(M.leave), M.leave > 0.1 ? "bad" : "good") + kRow("The GPU", "writes on for them", M.leave > 0.1 ? "bad" : "")],
    sse: (c, M) => ["One line that stays open", kRow("data:", '{"token": "The"}') + kRow("data:", '{"token": " sky"}') + kRow("data:", '{"token": " is"}') + kRow("Balancer", c.heap ? `collects ${HEAP / 1024} KB first` : "sends on at once", c.heap ? "bad" : "good") + kRow("That is", c.heap ? M.chunk + " tokens in one heap" : "token by token", c.heap ? "bad" : "good") + kRow("You see something", "after " + kaiSec(M.see), M.see > 0.5 ? "bad" : "good")],
    read: (c, M) => ["Written, and read", kBars([["It writes", M.words, Math.round(M.words) + " tokens/s", "good"], ["You read", READS, READS + " tokens/s"]]) + kRow("Ready after", kaiSec(M.gen)) + kRow("Read after", kaiSec(O / READS)) + kRow("Time to first token", kaiSec(M.first), "good") + kRow("Time per token", kaiSec(M.step), "good")],
    tool: (c, M) => ["A long silence", kRow("The tool needs", TOOL + " s") + kRow("The balancer waits", IDLE + " s") + kRow("It hears", c.beat ? "“still here”" : "nothing", c.beat ? "good" : "bad") + kRow("So it", M.hung ? "hangs up" : "keeps the line", M.hung ? "bad" : "good") + kRow("You see", M.hung ? "half a sentence" : "the whole answer", M.hung ? "bad" : "good")],
    cut: (c, M) => ["Into a tunnel", kRow("Lines that break", kPct(CUT) + " of all") + kRow("You have read", "up to token 120") + kRow("You say", c.keep ? "“I have 120”" : "“once more, please”", c.keep ? "good" : "bad") + kRow("Then comes", c.keep ? "token 121" : "token 1 again", c.keep ? "good" : "bad") + kRow("GPU work twice", M.waste ? (M.waste * 100).toFixed(1) + "%" : "none", M.waste ? "warm" : "good")],
    open: (c, M) => ["Open lines", kBars([["A web page", c.rps * 0.1, kN(Math.max(1, c.rps * 0.1)) + " open"], ["Streams", M.open, kN(M.open) + " open", "warm"]]) + kRow("Each is open for", kaiSec(M.all)) + kRow("New version", "let them finish", "warm") + kRow("“Stop” is pressed", "free the GPU", "good")],
    sum: (c, M) => ["The whole design", kRow("First word", kaiSec(M.see), "good") + kRow("Then", Math.round(M.words) + " tokens a second", "good") + kRow("Long silence", c.beat ? "a sign of life" : "hangs up", c.beat ? "good" : "bad") + kRow("Line breaks", c.keep ? "goes on at 121" : "starts anew", c.keep ? "good" : "bad") + kRow("GPU work twice", M.waste ? "some" : "none", "good") + kRow("Give up", kPct(M.leave), "good")]
  };
  SD_LIVE["streaming-tokens"] = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    slow: 1,
    thin,
    legend: [["cdc", "“still here”"], ["fail", "line broke"]],
    warm: () => 9e3,
    cards: (c, M) => [{ k: "see", t: "You see something after", v: M.see, fmt: kaiSec, tone: M.see > 2 ? "bad" : M.see > 0.5 ? "warm" : "good" }, { k: "words", t: "It writes", v: M.words, fmt: (v) => Math.round(v) + " tokens/s", tone: "" }, { k: "bad", t: "Answers cut off", v: M.bad, fmt: (v) => v > 1e-3 ? kPct(v) : "none", tone: M.bad > 1e-3 ? "bad" : "good" }, { k: "leave", t: "Give up waiting", v: M.leave, fmt: kPct, tone: M.leave > 0.1 ? "bad" : "good" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Answers", kaiPer], ["stream", "Words are sent", (v) => v ? "as they come" : "at the end"], ["heap", "The balancer", (v) => v ? "collects them" : "sends them on"], ["tool", "In the middle", (v) => v ? "a slow tool" : "no break"], ["beat", "In a silence", (v) => v ? "“still here”" : "nothing"], ["cut", "Lines", (v) => v ? "break sometimes" : "hold"], ["keep", "After a break", (v) => v ? "it goes on" : "it starts anew"]], [["You see something after", (M) => M.see, kaiSec, true], ["Answers cut off", (M) => M.bad, (v) => v > 1e-3 ? kPct(v) : "none", true], ["GPU work twice", (M) => M.waste, (v) => (v * 100).toFixed(1) + "%", true], ["Give up waiting", (M) => M.leave, kPct, true]]),
    operate: {
      start: { rps: 20, cut: 1, tool: 0 },
      rps: [1, 24],
      rate: "Answers",
      panels: [["sse", "The line"], ["read", "The speed"], ["tool", "A silence"], ["cut", "A break"]],
      segs: [{ k: "stream", t: "Words are sent", o: [[0, "At the end"], [1, "As they come"]] }, { k: "heap", t: "The balancer", when: (S) => !!S.stream, o: [[1, "Collects them"], [0, "Sends them on"]] }, { k: "tool", t: "In the middle", o: [[0, "No break"], [1, "A slow tool"]] }, { k: "beat", t: "In a silence", when: (S) => !!S.stream, o: [[0, "Nothing"], [1, "“Still here”"]] }, { k: "keep", t: "After a break", when: (S) => !!S.stream, o: [[0, "It starts anew"], [1, "It goes on"]] }],
      why(c, M) {
        if (M.hung) return `The tool needs ${TOOL} s, and for all that time not a letter moves. After **${IDLE} s of silence** the balancer thinks nobody is there, and hangs up.`;
        if (!c.stream) return `The first word was ready after ${kaiSec(M.first)}. You see it after **${kaiSec(M.see)}**, together with the last one.`;
        if (c.heap) return `The GPU sends word by word, but the balancer waits until it has ${HEAP / 1024} KB. That is **${M.chunk} tokens**, so you see nothing for ${kaiSec(M.see)}, and then a heap.`;
        if (M.lost) return `**${kPct(M.lost)}** of the lines break, and the answer is written again from the beginning, in other words.`;
        return `The first word is there after **${kaiSec(M.see)}**, and then ${Math.round(M.words)} tokens a second. You read ${READS}.`;
      },
      goals: [
        { text: "Show the first word in **under 0.3 seconds**.", test: (c, M) => M.see < 0.3 && c.rps >= 15, win: "Every part on the way has to send on what it gets, at once." },
        { text: "Turn on the **slow tool**, and let no answer be cut off by the silence.", test: (c, M) => c.tool && !M.hung && M.see < 0.3, win: "A few letters every fifteen seconds are enough to say: I am here." },
        { text: "Some lines **break**. Do no work twice.", test: (c, M) => c.cut && !M.lost && !M.hung && M.see < 0.3, win: "Number the words, and keep them for a minute." }
      ]
    }
  };
}
