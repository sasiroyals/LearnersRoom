import {
  SD_LIVE,
  kBars,
  kCurve,
  kDiff,
  kDots,
  kGate,
  kKeep,
  kMs,
  kN,
  kOpen,
  kPart,
  kPct,
  kPlay,
  kRow,
  kStats
} from "./c.VTTG7CTT.js";
import "./c.A2G6DJ4Z.js";
import {
  SD_CONCEPTS
} from "./c.A6JT3LUN.js";
import "./c.SYNBFMHN.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.heavy.66.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "transport": { "learn": { "idea": ["IP only promises to try. A **transport protocol** on top decides how to deal with loss, order and speed. **TCP** turns packets into a reliable, ordered byte stream: it numbers bytes, acknowledges them, resends what was lost, and slows down when the network is congested. The cost is a handshake to start (one round trip) and **head-of-line blocking**: one lost packet holds up everything behind it.", "**UDP** adds only ports and a checksum. No handshake, no resends, no order. It suits things where late is as bad as lost (voice, video calls, games) and protocols that do their own recovery. **QUIC** (the transport under HTTP/3) runs on UDP but provides reliable streams that do not block each other, survives a phone switching from Wi-Fi to mobile, and includes TLS 1.3.", "**TLS** encrypts the connection and authenticates the server with a **certificate**. TLS 1.3 needs one round trip to set up (TLS 1.2 needed two) and can resume a recent session faster. Setup round trips dominate on long links, which is why connections are reused, and why TLS is usually terminated at a load balancer or CDN close to users."], "flow_title": "Round trips before the first byte", "flow": [{ "t": "TCP + TLS 1.2", "d": "3 round trips" }, { "t": "TCP + TLS 1.3", "d": "2 round trips" }, { "t": "QUIC", "d": "1 round trip" }, { "t": "Reused connection", "d": "0 setup" }], "key": [{ "term": "TCP", "means": "A reliable, ordered byte stream. Resends lost packets and controls the sending rate." }, { "term": "UDP", "means": "Sends independent packets with no setup, order or resends." }, { "term": "QUIC", "means": "A transport on UDP with reliable independent streams and built-in TLS 1.3. HTTP/3 runs on it." }, { "term": "TLS", "means": "Encryption and server authentication for a connection. HTTPS is HTTP over TLS." }, { "term": "Handshake", "means": "Messages exchanged to set up a connection before data flows." }, { "term": "Head-of-line blocking", "means": "Data behind a lost packet waits until it is resent, even if it already arrived." }, { "term": "Certificate", "means": "A signed document binding a domain name to a public key, issued by a certificate authority." }, { "term": "TLS termination", "means": "Decrypting at a load balancer or proxy so servers behind it do not have to." }], "numbers": ["TCP handshake: **1** round trip. TLS 1.3: **1** more (TLS 1.2: **2**). QUIC: **1** in total, **0** when resuming.", "At **80 ms** a round trip, TCP + TLS 1.2 spends **240 ms** before the request leaves.", "Voice sends about **50** packets a second; a play-out buffer of about **150 ms** absorbs jitter.", "Light in fibre covers about **200 km per millisecond**, so a London to New York round trip (about 5,600 km each way) can never take less than about **56 ms**."], "how_intro": "The three chapters on the left. Press Watch it to replay one.", "how": [{ "title": "Handshakes cost round trips", "text": ["TCP agrees starting numbers in one round trip; TLS 1.3 agrees keys and proves the server's identity in one more. Only then does the request travel.", "Keep connections open and reuse them (HTTP keep-alive, connection pools), and end TLS close to the user, at a CDN or regional load balancer."], "sim": "live" }, { "title": "Reliability means waiting", "text": ["TCP resends a lost packet and holds everything after it, so the application always sees bytes in order. On a lossy link this shows up as stalls.", "This matters most when many independent things share one TCP connection, like the files of a page over HTTP/2."], "sim": "live" }, { "title": "UDP and QUIC", "text": ["UDP leaves loss to the application, which is right for live media: a late voice packet is useless. QUIC rebuilds reliability per stream on top of UDP, so one loss stalls only its own stream.", "QUIC's connection ID lets a phone keep the connection when its IP address changes from Wi-Fi to mobile."], "sim": "live" }], "choose": [{ "q": "A multiplayer game sends player positions 30 times a second. Which transport?", "option": [{ "name": "TCP, so nothing is lost", "grade": "Weak", "text": "A lost position is resent after a round trip and holds up newer positions behind it. Players see stutter." }, { "name": "UDP, sending the latest state each time; old updates are simply replaced", "grade": "Strong", "text": "The next packet carries a newer position anyway. Important events (a purchase) can go over a reliable channel.", "sim": "live" }, { "name": "Email-style store and forward", "grade": "Weak", "text": "Far too slow for live state." }] }, { "q": "Users far away see slow first page loads. Most of the time is before the first byte. What helps most?", "option": [{ "name": "A faster database", "grade": "Weak", "text": "The time is in handshakes across a long link, not in the database." }, { "name": "End TLS at a CDN or edge near users, use TLS 1.3 or HTTP/3, and reuse connections", "grade": "Strong", "text": "Each saves whole round trips on the long link, the biggest cost here.", "sim": "live" }, { "name": "Turn off encryption", "grade": "Weak", "text": "Saves a round trip and exposes every user's data. Never." }] }], "tradeoffs": [{ "choice": "Transport for an API", "pick": "TCP (HTTP/1.1, HTTP/2) or QUIC (HTTP/3)", "over": "raw UDP", "why": "APIs need every byte; let the transport handle loss and order." }, { "choice": "Where TLS ends", "pick": "at the edge load balancer, with private or re-encrypted traffic inside", "over": "on every app server from the internet", "why": "Certificates and key handling live in one place close to users; app servers stay simple. Zero-trust setups re-encrypt inside with mTLS." }], "related": ["chat", "video-streaming"], "interview": { "intro": 'Transport protocols come up in "what happens when you load a page", in real-time designs (chat, calls, games) and in latency budgets for users far away.', "when": ["In any latency estimate for distant users: count handshake round trips.", "In real-time media or games: say UDP (or WebRTC) and why late is the same as lost.", "When security comes up: TLS everywhere, terminated at the edge, and mTLS between services if needed."], "say": [{ "weak": "We use HTTPS so it's secure.", "strong": "TLS 1.3 terminates at the load balancer, so clients pay one round trip for TLS after TCP's one; inside, services use mTLS so they can verify each other too." }, { "weak": "UDP is faster than TCP.", "strong": "UDP has no handshake or resends, so a lost packet never delays later ones. That is what live audio needs; for an API I want TCP or QUIC, because every byte must arrive." }], "traps": ["Forgetting handshake round trips in latency estimates for far-away users.", "Using TCP for live media and getting stutter from head-of-line blocking.", 'Saying UDP is "unreliable so never use it": QUIC and every voice and video call run on it.'] }, "check": [{ "q": "How many round trips does TCP + TLS 1.3 take before the request is sent?", "options": ["0", "2", "5"], "answer": 1, "why": "One for the TCP handshake, one for TLS 1.3." }, { "q": "What is head-of-line blocking in TCP?", "options": ["The first request is always slow", "Data behind a lost packet waits until it is resent", "The server handles one client at a time"], "answer": 1, "why": "TCP delivers bytes in order, so a gap holds up everything after it." }, { "q": "Which runs HTTP/3?", "options": ["TCP", "QUIC over UDP", "Raw IP"], "answer": 1, "why": "HTTP/3 maps HTTP onto QUIC streams." }, { "q": "What does a TLS certificate let the browser check?", "options": ["That the site is fast", "That the server it is talking to really owns the domain name", "That the page has no bugs"], "answer": 1, "why": "A trusted authority signed a binding between the domain name and the server's public key." }] }, "sim": [{ "id": "live", "title": "TCP, UDP and QUIC, live", "live": "transport", "intro": "Four cameras watch a harbour and share one line to the office. Packets can get lost on that line. TCP, UDP and QUIC are three sets of rules for what happens then. Every dot is a packet of a running model.", "outro": "You saw one loss stop four cameras, gave each its own line, let live sound skip what is old, and taught a sender to slow down. Now try the rules yourself.", "step": [{ "from": "client", "to": "edge", "msg": "TCP", "kind": "how it works", "t": "Numbers, and a promise", "say": "TCP numbers every packet and promises: all of them arrive, in the right order. On a quiet line that costs nothing. Half a trip, and each picture is there.", "idea": "TCP turns an unsure line into a sure one.", "set": { "rps": 200 }, "panel": "rules" }, { "from": "client", "to": "edge", "msg": "A loss", "kind": "problem", "t": "One is lost, and everybody waits", "say": "Now one packet in fifty is lost. It is sent again, which takes about 80 ms. Until it is there, TCP holds back **everything** behind it, of all four cameras, although it has arrived.", "idea": "In one numbered line, the whole line waits for the missing one.", "set": { "loss": 0.02 }, "panel": "held" }, { "from": "client", "to": "edge", "msg": "A small loss", "kind": "insight", "t": "A little loss holds up a lot", "say": "Look at how it grows. During the 80 ms of one repeat about sixteen other packets arrive, and all of them wait. So even one loss in a hundred holds up far more than one in a hundred.", "idea": "What a loss costs is not the packet. It is everything behind it.", "panel": "loss" }, { "from": "client", "to": "edge", "msg": "QUIC", "kind": "solution", "t": "A line for each camera", "say": "QUIC numbers each camera by itself. If a packet of camera 2 is lost, camera 2 waits, and the other three go on. Everything still arrives, in order.", "idea": "Things that do not depend on each other should not wait for each other.", "set": { "how": "quic" }, "panel": "held" }, { "from": "client", "to": "edge", "msg": "People talk", "kind": "problem", "t": "Now two people want to talk", "say": "The same line now carries live voices. A word that comes 100 ms late is useless, because the talk has moved on. Waiting for a lost one only makes the next words late too.", "idea": "For live things, late is the same as lost.", "set": { "live": 1 }, "panel": "live" }, { "from": "client", "to": "edge", "msg": "UDP", "kind": "solution", "t": "Let it go", "say": "UDP has no numbers and sends nothing again. Two in a hundred little bits of sound are missing, which the ear hardly hears. Nothing ever waits.", "idea": "Sometimes a small gap is better than a pause.", "set": { "how": "udp" }, "panel": "live" }, { "from": "client", "to": "edge", "msg": "Too much", "kind": "problem", "t": "Nobody slows down", "say": "The cameras switch to high quality and send 800 packets a second into a line that carries 400. Half are thrown away. With UDP alone the senders never learn of it, and keep pushing.", "idea": "Without someone listening, a full line stays full.", "set": { "rps": 800, "loss": 0, "live": 0 }, "panel": "pace" }, { "from": "client", "to": "edge", "msg": "Slow down", "kind": "solution", "t": "A loss is a signal", "say": "Now the sender listens. When something is lost it slows down, and when all goes well it speeds up a little. It finds the width of the line by itself. TCP and QUIC do this always.", "idea": "This is congestion control. It keeps the shared line usable for everybody.", "set": { "pace": 1, "how": "quic" }, "panel": "pace" }, { "from": "client", "to": "edge", "msg": "The whole design", "kind": "complete design", "t": "Choose the rules by what you send", "say": "Pictures go over QUIC: a line for each camera, lost packets sent again, and a sender that listens. Live voice would go over UDP. A single file is well served by TCP.", "idea": "Ask two questions: may it have gaps, and may it be late?", "set": { "rps": 200, "pace": 0, "loss": 0.01 }, "panel": "sum" }] }], "play": { "intro": "HTTPS requests go through the TLS-terminating load balancer to the app; voice traffic goes to the UDP relay. Push both.", "rps": 2e3, "flow": [{ "name": "HTTPS requests", "share": 0.7, "path": ["client", "edge", "app"] }, { "name": "Voice packets", "share": 0.3, "path": ["client", "voice"] }], "node": [{ "id": "edge", "cap": 3e4 }, { "id": "app", "cap": 2e3 }, { "id": "voice", "cap": 2e4, "ms": 1 }], "goal": [{ "text": "Push traffic until the **App server** passes 100%.", "overload": "app", "hold": 2, "win": "Encryption and connections are cheap at the load balancer; your own code is the expensive part." }, { "text": "Serve **20,000** requests a second with p95 under **100 ms** and under **1%** errors.", "rps": 2e4, "p95": 100, "err": 1 }, { "text": "At **5,000** a second, **kill a server** and keep errors under **1%**.", "rps": 5e3, "killed": true, "err": 1 }] } } });

// src/js/14-transport.js
{
  let run = function(c, n, seed, keep = true) {
    let link, now = c.rps, cut = -1e9, L;
    const P = [];
    const q = kPlay({
      n,
      rate: () => now,
      seed,
      keep,
      even: 1,
      setup(s) {
        link = s.st("wire", 1);
        L = Array.from({ length: c.how === "quic" ? CAMS : 1 }, () => ({ sent: 0, next: 0, here: /* @__PURE__ */ new Map() }));
        if (c.pace) {
          now = WIDTH * 0.7;
          const up = () => {
            if (!s.on()) return;
            now += 12;
            P.push([s.t, now]);
            s.at(s.t + RTT, up);
          };
          up();
        }
      },
      *make(r, s) {
        const cam = r.i % CAMS, a = "c" + cam, line = L[c.how === "quic" ? cam : 0], id = line.sent++;
        r.cam = cam;
        const less = () => {
          if (c.pace && s.t - cut > RTT * 2) {
            cut = s.t;
            now *= 0.6;
            P.push([s.t, now]);
          }
        };
        for (let t = 0; ; t++) {
          yield ["go", a, "wire", RTT / 4, t ? "up" : "req"];
          const full = link.q.length >= BUF;
          if (!full) yield ["in", link, 1e3 / WIDTH, a];
          if (!full && s.R() >= c.loss) break;
          less();
          if (c.how === "udp") {
            r.bad = 1;
            r.gone = 1;
            yield ["go", "wire", "port", RTT / 8, "fail"];
            return;
          }
          if (t > 25) {
            r.bad = 1;
            return;
          }
          yield RTT * 3 / 4;
        }
        yield ["go", "wire", "port", RTT / 4, "req"];
        if (c.how !== "udp") {
          const t = s.t;
          if (id > line.next) {
            const G2 = kGate(s, "port");
            line.here.set(id, G2);
            yield ["take", G2, "wire"];
          }
          r.held = s.t - t > 1 ? 1 : 0;
          line.next = id + 1;
          const G = line.here.get(id + 1);
          if (G) {
            line.here.delete(id + 1);
            kOpen(s, G);
          }
        }
        if (c.live && s.t - r.t0 > LATE) {
          r.bad = 1;
          r.late = 1;
        }
      }
    });
    q.pace = P;
    return q;
  }, scene = function(c, tight) {
    const N = [], E = [];
    for (let i = 0; i < CAMS; i++) N.push(kPart("c" + i, "client", `${tight ? "" : "Camera "}${i + 1}`, (i - 1.5) * (tight ? 0 : 0.5), (i - 1.5) * 2, { small: 1 }));
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c);
    N.push(kPart("wire", "gateway", "The line", 4.2, 0, { tag: M.busy > 1.02 ? "too much" : kPct(Math.min(1, M.busy)) + " full", state: M.busy > 1.02 ? "over" : M.busy > 0.9 ? "warm" : "ok" }));
    N.push(kPart("port", "monitor", tight ? "Harbour" : "Harbour office", 7.6, 0, { tag: M.bad > 0.3 ? "mostly noise" : M.bad > 5e-3 ? kPct(M.bad) + " useless" : "", state: M.bad > 0.3 ? "over" : M.bad > 0.1 ? "hot" : "ok" }));
    for (let i = 0; i < CAMS; i++) E.push(["c" + i, "wire"]);
    E.push(["wire", "port"]);
    return { nodes: N, edges: E };
  };
  const RTT = 80, CAMS = 4, WIDTH = 400, BUF = 24, LATE = 100;
  const base = { rps: 200, how: "tcp", loss: 0, live: 0, pace: 0 };
  const solve = kKeep((c) => {
    const q = run(c, 24e3, 7, false), b = q.slice(q.length * 0.15 | 0), m = (f) => b.reduce((a, r) => a + (f(r) || 0), 0) / b.length, rate = b.length / (b[b.length - 1].t0 - b[0].t0) * 1e3;
    return Object.assign(kStats(b, rate), { held: m((r) => r.held), late: m((r) => r.late), gone: m((r) => r.gone), rate, busy: rate / WIDTH, pace: q.pace.filter((p) => p[0] > 4e3 && p[0] < 14e3) });
  });
  const NAME = { tcp: "TCP", quic: "QUIC", udp: "UDP" }, by = (c, o) => solve(Object.assign({}, c, o));
  const PANELS = {
    rules: (c, M) => [NAME[c.how] + " in four lines", kRow("Numbered", c.how === "udp" ? "no" : c.how === "quic" ? "per camera" : "all together") + kRow("Lost ones", c.how === "udp" ? "stay lost" : "sent again") + kRow("In order", c.how === "udp" ? "as they come" : "always") + kRow("Slows down", c.pace ? "when it must" : "never", c.pace ? "good" : "")],
    held: (c, M) => ["Packets held up by another", kBars([["One line", "tcp"], ["A line each", "quic"]].map(([t, how]) => {
      const X = by(c, { how });
      return [t, X.held, kPct(X.held), how === "tcp" ? "bad" : "good", how === c.how];
    })) + kRow("Lost on the way", kPct(c.loss)) + kRow("A repeat takes", RTT + " ms")],
    loss: (c, M) => ["Held up, by how much is lost", kBars([5e-3, 0.01, 0.02, 0.05].map((l) => {
      const X = by(c, { loss: l });
      return [kPct(l) + " lost", X.held, kPct(X.held), "", l === c.loss];
    }))],
    live: (c, M) => ["Sound for people who are talking", kBars([["TCP", "tcp"], ["QUIC", "quic"], ["UDP", "udp"]].map(([t, how]) => {
      const X = by(c, { how, live: 1 });
      return [t, X.bad, kPct(X.bad) + " useless", how === c.how ? "" : "", how === c.how];
    })) + kRow("Too late after", LATE + " ms") + kRow("Slowest 1% arrive after", kMs(M.p99), M.p99 > LATE ? "bad" : "good")],
    pace: (c, M) => {
      if (!c.pace) return ["Nobody slows down", kRow("Sent", kN(M.rate) + "/s") + kRow("The line carries", WIDTH + "/s") + kRow("Thrown away", kPct(M.bad), M.bad > 0.01 ? "bad" : "good")];
      return ["The sender feels its way", kCurve(M.pace, null, "time", "10 s later") + kRow("Sent, on average", kN(M.rate) + "/s") + kRow("The line carries", WIDTH + "/s") + kRow("Thrown away", kPct(M.bad), M.bad > 0.03 ? "bad" : "good")];
    },
    sum: (c, M) => ["Which one, when?", kRow("Pages, files, orders", "TCP or QUIC") + kRow("Many things at once", "QUIC") + kRow("Voice, games", "UDP") + kRow("Here: useless", kPct(M.bad), "good") + kRow("Slowest 1% after", kMs(M.p99))]
  };
  SD_LIVE.transport = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    slow: 14,
    legend: [["up", "sent again"], ["fail", "lost"]],
    warm: (c) => c.pace ? 6e3 : 700,
    cards: (c, M) => [{ k: "p50", t: "Half arrive after", v: M.p50, fmt: kMs, tone: "" }, { k: "p99", t: "Slowest 1% over", v: M.p99, fmt: kMs, tone: M.p99 > LATE ? "warm" : "" }, { k: "held", t: "Held up", v: M.held, fmt: kPct, tone: M.held > 0.15 ? "bad" : M.held > 0.02 ? "warm" : "good" }, { k: "bad", t: c.live ? "Useless or lost" : "Lost for good", v: M.bad, fmt: kPct, tone: M.bad > 0.1 ? "bad" : M.bad > 1e-3 ? "warm" : "good" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["how", "Rules", (v) => NAME[v]], ["rps", "Packets", (v) => kN(v) + "/s"], ["loss", "Lost on the way", kPct], ["live", "Old sound is", (v) => v ? "useless" : "fine"], ["pace", "The sender", (v) => v ? "slows down" : "does not listen"]], [["Held up", (M) => M.held, kPct, true], ["Slowest 1%", (M) => M.p99, kMs, true], ["Useless or lost", (M) => M.bad, kPct, true]]),
    operate: {
      start: { loss: 0.02 },
      rps: [40, 1200],
      rate: "Packets",
      counts: [],
      segs: [{ k: "how", t: "Rules of the line", o: [["tcp", "TCP"], ["quic", "QUIC"], ["udp", "UDP"]] }, { k: "loss", t: "Lost on the way", o: [[0, "None"], [0.01, "1%"], [0.02, "2%"], [0.05, "5%"]] }, { k: "live", t: "What is sent", o: [[0, "Pictures"], [1, "Live sound"]] }, { k: "pace", t: "The sender", o: [[0, "Does not listen"], [1, "Slows down"]] }],
      panels: [["held", "Held up"], ["live", "Live"], ["pace", "Speed"], ["rules", "Rules"]],
      why(c, M) {
        if (!c.pace && c.rps > WIDTH) return `${kN(c.rps)} packets a second enter a line that carries ${WIDTH}. The rest is thrown away.${c.how === "udp" ? ` **${kPct(M.bad)}** never arrive, and the senders do not notice.` : " They are sent again, which makes it even fuller."}`;
        if (c.pace) return `The sender speeds up until something is lost, then slows down, again and again. It finds about **${kN(M.rate)}** a second by itself, on a line that carries ${WIDTH}.`;
        if (c.how === "udp") return `${c.loss ? `**${kPct(M.bad)}** are lost and nobody asks for them.` : "Nothing is lost today."} Nothing ever waits for something else, so nearly all arrive after ${kMs(M.p50)}.${c.live ? " For live sound that is the better deal." : " For a picture, a gap would not be fine."}`;
        if (!c.loss) return "Nothing is lost, so all three kinds of rules behave the same. Lose some packets to see the difference.";
        return `A lost packet comes ${RTT} ms late, and ${c.how === "tcp" ? "every later packet, of all cameras, has to wait for it" : "only the later ones of the same camera wait for it"}. **${kPct(M.held)}** are held up.${c.live ? ` For live sound, **${kPct(M.bad)}** come too late.` : ""}`;
      },
      goals: [
        { text: "Lose 2% and hold up **fewer than 10%** of the packets, without losing any for good.", test: (c, M) => c.loss >= 0.02 && M.held < 0.1 && M.bad < 1e-3 && c.how !== "udp", win: "A line for each camera: one loss stops one camera, not four." },
        { text: "Send **live sound** with 2% lost, and make fewer than **3%** useless.", test: (c, M) => c.live === 1 && c.loss >= 0.02 && M.bad < 0.03, win: "For live sound a gap is better than a pause." },
        { text: "Offer the line **more than it carries**: over 40% thrown away.", test: (c, M) => !c.pace && c.rps > WIDTH && M.bad > 0.4 && c.how === "udp", win: "UDP itself never slows down. A polite program has to do that." },
        { text: "Send pictures over TCP or QUIC on a line that loses **nothing**, and let the sender find its own speed: over **300** a second and under **5%** lost.", test: (c, M) => c.pace === 1 && M.rate > 300 && M.bad < 0.05 && c.how !== "udp", win: "A little loss is the signal. TCP and QUIC do this for you." }
      ]
    }
  };
}
