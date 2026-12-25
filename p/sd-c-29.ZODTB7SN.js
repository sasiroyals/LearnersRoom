import {
  SD_LIVE,
  kBars,
  kDiff,
  kDots,
  kKeep,
  kMs,
  kN,
  kPart,
  kPct,
  kPlay,
  kRow,
  kStats
} from "./c.GKRD336J.js";
import "./c.U432LIH7.js";
import {
  SD_CONCEPTS
} from "./c.XIOUYJ5G.js";
import "./c.SYNBFMHN.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.heavy.29.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "http-versions": { "learn": { "idea": ["**HTTP/1.1** (1997) is text, one request at a time per connection. Keep-alive reuses connections, but a slow reply blocks the requests behind it on that connection, so browsers open about six connections per site. Sites used to bundle and sprite files to work around it.", "**HTTP/2** (2015) is binary and **multiplexes** many requests as streams over one connection, with compressed headers. It removes HTTP-level waiting in line, but everything still shares one TCP byte stream, so a lost packet stalls all streams (TCP head-of-line blocking).", "**HTTP/3** (2022) runs HTTP over **QUIC**. Streams are independent at the transport level, setup takes one round trip including TLS, and connections survive network changes. It helps most on long, lossy mobile links. Each hop can use a different version: browsers often speak HTTP/3 to a CDN, which speaks HTTP/1.1 or 2 to your origin."], "flow_title": "What changed each time", "flow": [{ "t": "HTTP/1.1", "d": "one at a time per connection; ~6 connections" }, { "t": "HTTP/2", "d": "many streams on one TCP connection" }, { "t": "HTTP/3", "d": "many streams on QUIC; loss stays local" }, { "t": "Per hop", "d": "browser to edge and edge to origin can differ" }], "key": [{ "term": "Keep-alive", "means": "Reusing one connection for many requests instead of opening a new one each time." }, { "term": "Multiplexing", "means": "Sending many requests and replies interleaved over one connection." }, { "term": "Stream", "means": "One request and its reply inside a multiplexed connection." }, { "term": "Header compression", "means": "HPACK (HTTP/2) and QPACK (HTTP/3) avoid resending the same headers, such as cookies, in full." }, { "term": "Head-of-line blocking", "means": "Later data waiting behind earlier data: at the HTTP level in 1.1, at the TCP level in 2." }, { "term": "ALPN", "means": "The part of the TLS handshake where client and server agree on HTTP/1.1 or HTTP/2." }], "numbers": ["Browsers open up to **6** HTTP/1.1 connections per host.", "HTTP/2 and HTTP/3 carry **100 or more** concurrent streams on one connection by default.", "QUIC sets up in **1** round trip (0 when resuming); TCP + TLS 1.3 needs **2**.", "A typical page loads **50 to 100** separate files."], "how_intro": "The three chapters on the left. Press Watch it to replay one.", "how": [{ "title": "HTTP/1.1: waiting in line", "text": ["One request at a time per connection means 60 files take about 10 round trips over 6 connections. On high-latency links that dominates load time.", "Bundling and spriting were workarounds; with HTTP/2 and 3 they matter much less."], "sim": "live" }, { "title": "HTTP/2: one connection, many streams", "text": ["Every request goes at once, so a page costs about one round trip plus download time. Header compression saves bandwidth on repeated cookies.", "The catch is TCP: one lost packet stalls every stream until it is resent."], "sim": "live" }, { "title": "HTTP/3: independent streams on QUIC", "text": ["QUIC knows which stream each packet belongs to, so a loss only delays that stream. Setup is one round trip including encryption.", "Turn it on at the CDN or edge load balancer; the origin does not need to change."], "sim": "live" }], "choose": [{ "q": "Mobile users in places with weak signal report slow pages. You already use HTTP/2. What do you try?", "option": [{ "name": "Enable HTTP/3 at the CDN", "grade": "Strong", "text": "Lossy links are exactly where QUIC's per-stream recovery and faster setup help.", "sim": "live" }, { "name": "Go back to HTTP/1.1", "grade": "Good", "text": "On very lossy links it can beat HTTP/2, but HTTP/3 beats both." }, { "name": "Add more origin servers", "grade": "Weak", "text": "The time is lost on the last mile, not at the origin." }] }, { "q": "A team still bundles 200 small icons into one sprite image for HTTP/1.1. After moving to HTTP/2, should they keep it?", "option": [{ "name": "Yes, always bundle everything", "grade": "Good", "text": "Fewer requests still helps a little, but a change to one icon invalidates the whole bundle in every cache." }, { "name": "Mostly drop it: small separate files cache and update independently, and HTTP/2 makes extra requests cheap", "grade": "Strong", "text": "Keep modest bundling where it helps compression; stop the hacks that only existed for six connections.", "sim": "live" }] }], "tradeoffs": [{ "choice": "Version towards browsers", "pick": "HTTP/2 and HTTP/3 at the edge", "over": "HTTP/1.1 only", "why": "Fewer round trips and connections for many-file pages. The cost is newer infrastructure, which CDNs provide." }, { "choice": "Version towards the origin", "pick": "HTTP/1.1 keep-alive or HTTP/2", "over": "HTTP/3 everywhere", "why": "Inside a data centre links are short and clean, so QUIC's advantages are small." }], "related": ["video-streaming", "photo-sharing"], "interview": { "intro": "HTTP versions come up in front-end performance, CDN design, gRPC (which needs HTTP/2) and mobile clients.", "when": ["When explaining page-load latency: count round trips and connections per version.", "When choosing gRPC: it runs on HTTP/2 streams.", "When users are on mobile or far away: HTTP/3 at the edge."], "say": [{ "weak": "HTTP/2 is faster.", "strong": "HTTP/2 multiplexes all requests on one connection, so a 60-file page needs about one round trip instead of ten; on lossy links TCP head-of-line blocking hurts it, which HTTP/3 over QUIC fixes." }, { "weak": "We'll use HTTP/3 everywhere.", "strong": "I'd enable HTTP/3 at the CDN for browsers and keep HTTP/1.1 keep-alive or HTTP/2 to the origin, where the link is short and clean." }], "traps": ["Thinking HTTP/2 removed all head-of-line blocking (TCP's remains).", "Assuming the whole path must use one version.", "Keeping HTTP/1.1-era hacks that now hurt caching."] }, "check": [{ "q": "Why do browsers open several connections per site with HTTP/1.1?", "options": ["To encrypt better", "Each connection carries one request at a time", "Servers require it"], "answer": 1, "why": "Parallel connections are the only way to have several requests in flight." }, { "q": "One TCP packet is lost on an HTTP/2 connection carrying 40 streams. How many streams stall?", "options": ["1", "All 40", "None"], "answer": 1, "why": "They share one TCP byte stream." }, { "q": "What does HTTP/3 run on?", "options": ["QUIC over UDP", "TCP with TLS 1.2", "WebSockets"], "answer": 0, "why": "QUIC provides the independent streams and built-in encryption." }, { "q": "Must the origin speak HTTP/3 for browsers to use it?", "options": ["Yes", "No, the CDN or edge can speak HTTP/3 to browsers and another version to the origin"], "answer": 1, "why": "Each hop negotiates its own version." }] }, "sim": [{ "id": "live", "title": "HTTP versions, live", "live": "http-versions", "intro": "A shop for posters has one page with a style file and many small pictures. The files, the server and the cable never change in this chapter. Only the rules for asking change. Every page on the board is worked out packet by packet.", "outro": "You sent 24 files through six lines, then through one, saw one lost packet stop them all, and gave each file its own numbers. Now load some pages yourself.", "step": [{ "from": "browser", "to": "cdn", "msg": "Six files", "kind": "how it works", "t": "Six lines, six files", "say": "The browser opens six lines to the shop. On each it asks for one file and gets it. With HTTP/1.1 a line carries **one file at a time**. For six files that is just right.", "idea": "One line, one question, one answer.", "panel": "plan" }, { "from": "browser", "to": "cdn", "msg": "Many files", "kind": "problem", "t": "The page grows to 24 files", "say": "Six files travel, and eighteen wait. Only when a line is free may the next question leave, and each question is a trip of 80 ms. The picture shows a staircase of four rounds.", "idea": "The files are small. The waiting for a turn is long.", "set": { "files": 24 }, "panel": "plan" }, { "from": "browser", "to": "cdn", "msg": "More lines?", "kind": "trade-off", "t": "Why not open more lines?", "say": "Because each one costs a greeting, and memory on the server. Six lines for 20,000 visitors are already 120,000 open lines. Browsers stop at six for this reason.", "idea": "More lines move the problem to the server.", "panel": "lines" }, { "from": "browser", "to": "cdn", "msg": "HTTP/2", "kind": "solution", "t": "Everything at once, on one line", "say": "HTTP/2 cuts files into small pieces with a label and mixes them on **one** line. All 24 questions leave together, and the staircase is gone.", "idea": "Do not wait for an answer before you ask the next question.", "set": { "v": 2 }, "panel": "plan" }, { "from": "browser", "to": "cdn", "msg": "What first?", "kind": "problem", "t": "But everybody is served equally", "say": "All files take turns, a piece of each. So the style file, without which nothing can be shown, is finished as late as the last picture. The visitor looks at a white page.", "idea": "Sharing fairly is not always what helps.", "panel": "style" }, { "from": "browser", "to": "cdn", "msg": "The important one", "kind": "solution", "t": "Say what matters most", "say": "The browser marks the style file as urgent, and the server sends it before the pictures. The page takes just as long, but it can be shown much earlier.", "idea": "The order decides when a page feels ready.", "set": { "first": 1 }, "panel": "style" }, { "from": "browser", "to": "cdn", "msg": "On the train", "kind": "problem", "t": "One lost packet stops them all", "say": "On the train three packets in a hundred get lost. One line is **one row of numbers**, so everything behind a hole waits until it is filled, whichever file it belongs to. HTTP/2 mixed the files, and TCP does not know that.", "idea": "One line for everything also means one hole for everything.", "set": { "loss": 0.03 }, "panel": "loss" }, { "from": "browser", "to": "cdn", "msg": "HTTP/3", "kind": "solution", "t": "A row of numbers for each file", "say": "HTTP/3 runs over QUIC, where each file has its own row. A lost packet holds up its own file, and the others arrive as planned.", "idea": "Mixed on the cable, separate in the counting.", "set": { "v": 3 }, "panel": "loss" }, { "from": "browser", "to": "cdn", "msg": "Not always better", "kind": "trade-off", "t": "On a good line you see nothing", "say": "At home, without loss, versions 2 and 3 are equally fast. HTTP/3 helps on bad lines, and some company networks do not let it through. Then the browser falls back to HTTP/2.", "idea": "A better rule helps where the problem is.", "set": { "loss": 0 }, "panel": "three" }, { "from": "browser", "to": "cdn", "msg": "The whole design", "kind": "complete design", "t": "What a page needs today", "say": "The shop offers all three, and the browser takes the best that gets through. One line, all questions at once, the style first, and one loss for one file.", "idea": "Ask at once, order by importance, and keep losses apart.", "set": { "loss": 0.01 }, "panel": "sum" }] }], "play": { "intro": "Browsers fetch page files from the CDN edge, which fetches misses from the origin. Raise the traffic and turn the cache off.", "rps": 5e3, "flow": [{ "name": "Page files", "share": 1, "path": ["browser", "cdn", "origin"], "cache": "cdn", "hit": 0.95 }], "node": [{ "id": "cdn", "cap": 1e6, "cost": 400 }, { "id": "origin", "cap": 3e3 }], "goal": [{ "text": "Turn the edge cache **off** and push until the **Origin server** passes 100%.", "overload": "origin", "hold": 2, "cache": false, "win": "Without the edge, every file hits the origin." }, { "text": "Serve **100,000** requests a second with p95 under **100 ms** and under **1%** errors.", "rps": 1e5, "p95": 100, "err": 1, "win": "The edge answers 95% of files and speaks HTTP/2 and HTTP/3 to browsers." }, { "text": "At **20,000** a second, **kill a server** and keep errors under **1%**.", "rps": 2e4, "killed": true, "err": 1 }] } } });

// src/js/14-http-versions.js
{
  let page = function(c, R) {
    const F = Array.from({ length: c.files }, (_, k) => ({ k, t0: 0, a: 0, z: 0, left: PACKS, held: 0 }));
    let cable = 0;
    if (c.v === 1) {
      const L = new Array(LANES).fill(0), stop = new Array(LANES).fill(0);
      const on = [];
      for (let l = 0, k = 0; l < LANES && k < c.files; l++, k++) on.push({ l, f: F[k] });
      let next = on.length;
      on.forEach((o) => {
        o.f.t0 = 0;
        o.ready = RTT + SERVE;
        o.f.a = o.ready;
      });
      while (on.length) {
        on.sort((x, y) => x.ready - y.ready || y.f.left - x.f.left || x.l - y.l);
        const o = on[0], t = Math.max(cable, o.ready);
        cable = t + EACH;
        if (R() < c.loss) {
          o.ready = cable + RTT;
          o.f.held = 1;
          continue;
        }
        o.ready = cable;
        if (!--o.f.left) {
          o.f.z = cable;
          on.shift();
          if (next < c.files) {
            const f = F[next++];
            f.t0 = cable;
            on.push({ l: o.l, f, ready: cable + RTT + SERVE });
            f.a = cable + RTT + SERVE;
          }
        }
      }
    } else {
      F.forEach((f) => f.a = RTT + SERVE);
      let line = RTT + SERVE;
      const ready = F.map(() => RTT + SERVE);
      let left = c.files * PACKS, i = 0, guard = 0;
      while (left && guard++ < 5e3) {
        let f = null, t = Infinity;
        const from = c.first && F[0].left ? 0 : i;
        for (let j = 0; j < c.files; j++) {
          const g = F[(from + j) % c.files];
          if (g.left && ready[g.k] < t - 1e-3) {
            f = g;
            t = ready[g.k];
            if (t <= cable || c.first && g.k === 0) break;
          }
        }
        t = Math.max(t, cable);
        cable = t + EACH;
        i = (f.k + 1) % c.files;
        if (R() < c.loss) {
          if (c.v === 2) line = Math.max(line, cable + RTT);
          f.held = 1;
          ready[f.k] = cable + RTT;
          continue;
        }
        if (c.v === 2 && line > cable) F.forEach((g) => {
          if (g.left) g.held = 1;
        });
        if (!--f.left) f.z = c.v === 2 ? Math.max(cable, line) : cable;
        left--;
      }
    }
    return F;
  }, run = function(c, n, seed, keep = true) {
    return kPlay({
      n: Math.min(n, keep ? 300 : n),
      rate: c.rps,
      seed,
      keep,
      even: 1,
      look: 3,
      *make(r, s) {
        const F = r.F = page(c, s.R);
        r.held = F.reduce((a, f) => a + f.held, 0);
        r.style = F[0].z;
        r.sum = F.reduce((a, f) => a + f.z, 0) / F.length;
        yield ["all", F.map((f) => (function* () {
          const w = c.v === 1 ? "l" + f.k % 3 : c.v === 2 ? "l0" : "l" + f.k % 3;
          if (f.t0) yield f.t0;
          yield ["go", "u", w, RTT / 4];
          yield ["go", w, "app", RTT / 4];
          yield SERVE;
          const dur = Math.max(1, f.z - f.t0 - RTT - SERVE);
          yield ["back", w, "app", RTT / 4 + dur * 0.5, f.held ? "wait" : "res"];
          yield ["back", "u", w, RTT / 4 + dur * 0.5, f.held ? "wait" : "res"];
        })())];
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", "Browser", 0, 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c), n = c.v === 2 ? 1 : 3;
    for (let i = 0; i < n; i++) {
      const y = n === 1 ? 0 : (i - 1) * 2.3;
      N.push(kPart("l" + i, "gateway", c.v === 1 ? `Lines ${2 * i + 1}, ${2 * i + 2}` : c.v === 2 ? "One line" : tight ? `Group ${i + 1}` : `File group ${i + 1}`, 3.7 + y * 0.35, y, { small: 1, tag: tight ? "" : c.v === 1 && !i && c.files > LANES ? "one file at a time" : c.v === 2 && c.loss ? "one loss stops all" : "" }));
      E.push(["u", "l" + i], ["l" + i, "app"]);
    }
    N.push(kPart("app", "web", tight ? "Shop" : "Poster shop", 7.4, 0));
    return { nodes: N, edges: E };
  };
  const RTT = 80, SERVE = 10, LANES = 6, PACKS = 6, MEM = 60;
  const base = { rps: 12, v: 1, files: 6, loss: 0, first: 0 }, EACH = 1.2;
  const solve = kKeep((c) => {
    const q = run(c, 3e3, 7, false), m = (f) => q.reduce((a, r) => a + f(r), 0) / q.length;
    return Object.assign(kStats(q, c.rps), { held: m((r) => r.held) / c.files, style: m((r) => r.style), sum: m((r) => r.sum), conns: c.v === 1 ? Math.min(LANES, c.files) : 1, one: page(Object.assign({}, c, { loss: 0 }), () => 0.5) });
  });
  const NAME = { 1: "HTTP/1.1", 2: "HTTP/2", 3: "HTTP/3" };
  const by = (c, o) => solve(Object.assign({}, c, o));
  const plan = (c, M) => {
    const end = Math.max(420, ...M.one.map((f) => f.z)), h = 84 / M.one.length, W = 210, x = (v) => (4 + v / end * (W - 8)).toFixed(1);
    return `<svg viewBox="0 0 ${W} 100" class="st-plot"><path class="ax" d="M4 2V88H${W - 4}"/>${M.one.map((f, i) => `<rect class="soft" x="${x(f.t0)}" y="${(3 + i * h).toFixed(1)}" width="${(x(f.a) - x(f.t0)).toFixed(1)}" height="${(h * 0.7).toFixed(1)}"/><rect x="${x(f.a)}" y="${(3 + i * h).toFixed(1)}" width="${Math.max(1, x(f.z) - x(f.a)).toFixed(1)}" height="${(h * 0.7).toFixed(1)}"/>`).join("")}<text x="4" y="99">0</text><text x="${W - 4}" y="99" text-anchor="end">${Math.round(end)} ms</text></svg>`;
  };
  const PANELS = {
    plan: (c, M) => ["The files of one page", plan(c, M) + kRow("Without any loss", kMs(Math.max(...M.one.map((f) => f.z)))) + kRow("Files at the same time", c.v === 1 ? LANES : c.files)],
    loss: (c, M) => ["A file is there after: HTTP/2 · HTTP/3", [0, 0.01, 0.03].map((l) => kRow(`${l ? kPct(l) + " lost" : "None lost"}`, `${kMs(by(c, { v: 2, loss: l }).sum)} · ${kMs(by(c, { v: 3, loss: l }).sum)}`, l === c.loss ? "me" : "")).join("") + kRow("Files held up", kPct(M.held), M.held > 0.3 ? "bad" : "")],
    three: (c) => ["The same page", kBars([1, 2, 3].map((v) => {
      const X = by(c, { v });
      return [NAME[v], X.avg, kMs(X.avg), "", v === c.v];
    })) + kRow("Files", c.files) + kRow("Packets lost", kPct(c.loss))],
    lines: (c, M) => ["What the server keeps open", kRow("Lines for each visitor", M.conns) + kRow("For 20,000 visitors", kN(M.conns * 2e4), M.conns > 1 ? "bad" : "good") + kRow("Memory for them", (M.conns * 2e4 * MEM / 1e6).toFixed(1) + " GB")],
    style: (c, M) => ["What comes first?", kRow("The style file is there after", kMs(M.style), c.first ? "good" : "bad") + kRow("The whole page after", kMs(M.avg)) + kRow("Order", c.first ? "style first" : "all take turns")],
    sum: (c, M) => ["The whole design", kBars([1, 2, 3].map((v) => {
      const X = by(c, { v });
      return [NAME[v], X.avg, kMs(X.avg), "", v === c.v];
    })) + kRow("Style is there after", kMs(M.style), "good") + kRow("Lines per visitor", M.conns)]
  };
  SD_LIVE["http-versions"] = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    slow: 14,
    legend: [],
    warm: () => 700,
    cards: (c, M) => [{ k: "avg", t: "Page is complete after", v: M.avg, fmt: kMs, tone: M.avg > 420 ? "bad" : M.avg < 280 ? "good" : "" }, { k: "sum", t: "A file, on average", v: M.sum, fmt: kMs, tone: "" }, { k: "held", t: "Files held up", v: M.held, fmt: kPct, tone: M.held > 0.3 ? "bad" : M.held > 0.1 ? "warm" : "good" }, { k: "lines", t: "Lines per visitor", v: M.conns, fmt: (v) => String(Math.round(v)), tone: "" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["files", "Files on the page", String], ["v", "Version", (v) => NAME[v]], ["loss", "Packets lost", kPct], ["first", "The style file", (v) => v ? "goes first" : "waits its turn"]], [["Page is complete after", (M) => M.avg, kMs, true], ["A file, on average", (M) => M.sum, kMs, true], ["Style is there after", (M) => M.style, kMs, true], ["Files held up", (M) => M.held, kPct, true], ["Lines per visitor", (M) => M.conns, String, true]]),
    operate: {
      start: { files: 24 },
      counts: [],
      segs: [{ k: "v", t: "Version", o: [[1, "HTTP/1.1"], [2, "HTTP/2"], [3, "HTTP/3"]] }, { k: "files", t: "Files on the page", o: [[6, "6"], [24, "24"], [60, "60"]] }, { k: "loss", t: "Packets lost", o: [[0, "None"], [0.01, "1%"], [0.03, "3%"]] }, { k: "first", t: "The style file", when: (S) => S.v > 1, o: [[0, "Waits its turn"], [1, "Goes first"]] }],
      panels: [["plan", "The files"], ["three", "Compare"], ["loss", "Loss"], ["lines", "Lines"]],
      why(c, M) {
        const lane = `${LANES} lines with one file each. ${c.files > LANES ? `${c.files} files are ${Math.ceil(c.files / LANES)} rounds, and every round costs a trip.` : "With so few files nobody waits."}`;
        if (c.v === 1) return `HTTP/1.1 uses ${lane} The page is complete after **${kMs(M.avg)}**.${c.loss ? " A lost packet stops one line only." : ""}`;
        if (c.v === 2) return `All ${c.files} files are asked for at once over one line and share the cable. ${c.loss ? `But TCP keeps back everything behind a lost packet, so **${kPct(M.held)}** of the files are held up.` : `The page is complete after **${kMs(M.avg)}**.`}`;
        return `All ${c.files} files at once, and each has its own numbers. ${c.loss ? `A lost packet stops only its own file: **${kPct(M.held)}** are held up, and a file is there after ${kMs(M.sum)} on average.` : `Without any loss this is as fast as HTTP/2: **${kMs(M.avg)}**.`}`;
      },
      goals: [
        { text: "Get the 24 files in under **280 ms**.", test: (c, M) => c.files >= 24 && M.avg < 280, win: "Ask for everything at once, and the trips fall away." },
        { text: "Hold up more than **80%** of the files on HTTP/2.", test: (c, M) => c.v === 2 && c.files === 24 && M.held > 0.8, win: "One line for all: one lost packet stops them all." },
        { text: "Keep that loss and hold up fewer than **25%** of the files.", test: (c, M) => c.files === 24 && c.loss === 0.03 && c.v === 3 && M.held < 0.25, win: "Each file waits only for its own packets." },
        { text: "Have the **style file** there in under **110 ms**.", test: (c, M) => c.files >= 24 && M.style < 110, win: "What the page needs first should travel first." }
      ]
    }
  };
}
