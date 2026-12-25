import {
  SD_LIVE,
  kBars,
  kBusyCard,
  kCards,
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
  kStats,
  kWater
} from "./c.6UUDFSVQ.js";
import "./c.VLPCTJVS.js";
import {
  SD_CONCEPTS
} from "./c.LRI6WFBB.js";
import "./c.SYNBFMHN.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.heavy.27.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "handshakes": { "learn": { "idea": ["Every connection starts with a **handshake**, and every handshake message must cross the network. **TCP** needs one round trip to agree to talk. **TLS 1.2** needs two more to agree keys; **TLS 1.3** needs one, because the client sends its key share up front. **QUIC** (under HTTP/3) sets up transport and TLS 1.3 together in one round trip. The request itself costs one more. On a 100 ms link, TCP + TLS 1.2 waits 400 ms before the first byte; QUIC waits 200 ms.", "The certificate in the TLS handshake proves the server's identity: the phone checks the chain to a trusted root, the signatures, the dates, the name and revocation (an OCSP answer the server staples). Keys come from a fresh **ECDHE** exchange, which gives **forward secrecy**. A returning client can **resume** with a session ticket and skip the certificate exchange; with **0-RTT** it even sends its first request in the first flight. That early data can be **replayed**, so only safe, idempotent requests may use it.", "The cheapest handshake is the one you never do. **Keep-alive** reuses the client's connection for later requests; **pools** reuse connections from the load balancer to app servers and from apps to databases; **ending TLS at an edge** near users makes the remaining handshakes short. Long-lived connections bring their own rules: idle timeouts must be ordered (the server behind must wait longer), **WebSockets** need proxies that pass the Upgrade and allow long idle gaps, and **mutual TLS** between services spreads its extra cost over pooled connections."], "flow_title": "Round trips before the first byte", "flow": [{ "t": "TCP + TLS 1.2, cold", "d": "4 round trips" }, { "t": "TCP + TLS 1.3, cold", "d": "3 round trips" }, { "t": "QUIC, cold", "d": "2 round trips" }, { "t": "QUIC resumed with 0-RTT", "d": "1 round trip" }, { "t": "Kept-alive connection", "d": "1 round trip, no setup" }], "key": [{ "term": "Round trip (RTT)", "means": "The time for a message to reach the other side and a reply to come back. Distance sets its minimum." }, { "term": "TCP three-way handshake", "means": "SYN, SYN-ACK, ACK: one round trip to open a TCP connection." }, { "term": "TLS handshake", "means": "Agreeing encryption keys and checking the server's certificate: two round trips in TLS 1.2, one in TLS 1.3." }, { "term": "Certificate chain", "means": "The server's certificate, signed by intermediates, leading to a root the client already trusts." }, { "term": "OCSP stapling", "means": 'The server attaches a fresh, signed "not revoked" answer from the CA to its handshake.' }, { "term": "Forward secrecy", "means": "Each session's keys come from a throwaway ECDHE exchange, so a stolen certificate key cannot decrypt old traffic." }, { "term": "Session resumption", "means": "A returning client uses a ticket (pre-shared key) from an earlier session and skips the certificate exchange." }, { "term": "0-RTT early data", "means": "Data sent in the client's first flight when resuming. Fast, but it can be replayed." }, { "term": "Keep-alive", "means": "Leaving a connection open after a request so the next request skips setup." }, { "term": "Connection pool", "means": "A set of open connections reused across requests, between servers or to a database." }, { "term": "WebSocket upgrade", "means": "An HTTP/1.1 request with Upgrade: websocket answered by 101 Switching Protocols, turning the connection into a two-way channel." }, { "term": "Mutual TLS (mTLS)", "means": "Both sides present certificates, so a service can verify who is calling it." }], "numbers": ["Round trips before the first byte: TCP + TLS 1.2 **4**, TCP + TLS 1.3 **3**, QUIC **2**, resumed with 0-RTT **1** over QUIC (**2** over TCP), kept-alive **1**.", "At **150 ms** a round trip, every handshake round trip you remove saves **150 ms**.", "A full TLS handshake costs the server roughly **1 to 2 ms** of CPU for the signature and key exchange; a resumed one a fraction of that.", "Common idle timeouts: AWS load balancers **60 s**, Node.js keep-alive **5 s** by default. Keep the app's longer than the load balancer's.", "A lost SYN is resent after about **1 s** (TCP's initial retransmission timer), so packet loss hurts setup far more than its percentage suggests."], "how_intro": "The six chapters on the left. Press Watch it to replay one.", "how": [{ "title": "Count the round trips", "text": ["A cold HTTPS request over TCP and TLS 1.2 waits four round trips for its first byte: TCP, two for TLS, one for the request. Far from the servers, that waiting dwarfs the server's work.", "Whenever you estimate latency for distant users, count handshake round trips first."], "sim": "live" }, { "title": "TLS 1.3 and trust", "text": ["The client sends its key share in the first message, so TLS 1.3 needs one round trip. The certificate is checked against a trusted root, its dates, its name and a stapled revocation answer.", "ECDHE gives forward secrecy, which is why TLS 1.3 dropped RSA key transport."], "sim": "live" }, { "title": "Resumption and its trap", "text": ["A session ticket skips the certificate exchange; 0-RTT sends the first request in the first flight.", "Early data can be replayed. Allow it only for safe, idempotent requests, answer 425 Too Early to the rest, and keep idempotency keys on anything that changes money or state."], "sim": "live" }, { "title": "QUIC", "text": ["Transport and TLS 1.3 in one round trip, 0-RTT on a repeat visit, and connection IDs that survive a change of network.", "Where UDP is blocked, clients fall back to TCP, so HTTP/2 stays on and HTTP/3 is advertised with Alt-Svc."], "sim": "live" }, { "title": "Reuse beats speed", "text": ["Keep-alive, load balancer pools and database poolers mean most requests pay no setup at all.", "Order idle timeouts so the side that sends requests closes idle connections first: the app server's timeout longer than the load balancer's."], "sim": "live" }, { "title": "Long-lived and mutual", "text": ["WebSockets start as an HTTP/1.1 Upgrade and need proxies that pass it and tolerate idle gaps, with heartbeats from the app.", "Mutual TLS lets services verify each other; pooled connections and automatic certificate rotation keep its cost low."], "sim": "live" }], "choose": [{ "q": "Shoppers in a region 150 ms away wait almost a second for the first byte of checkout. What do you change first?", "option": [{ "name": "End TLS at an edge near them with TLS 1.3 or HTTP/3, keep connections alive, and pool edge-to-origin connections", "grade": "Strong", "text": "Each removes whole long-distance round trips, which are most of the wait.", "sim": "live" }, { "name": "Make the checkout code faster", "grade": "Weak", "text": "The server's 40 ms is a small part; the round trips are the problem." }, { "name": "Turn on 0-RTT for every request", "grade": "Weak", "text": "Helps returning visitors, but POST /pay in early data can be replayed and charged twice.", "sim": "live" }] }, { "q": "Users see occasional 502 errors that track idle periods, not load. Logs show connection resets between the load balancer and app servers. Fix?", "option": [{ "name": "Make the app server's keep-alive timeout longer than the load balancer's idle timeout", "grade": "Strong", "text": "The load balancer then always closes idle connections first and never reuses one the app dropped.", "sim": "live" }, { "name": "Add more app servers", "grade": "Weak", "text": "The errors are not about capacity." }, { "name": "Turn off keep-alive between them", "grade": "Good", "text": "It stops the resets, but every request pays a new connection again." }] }, { "q": "Internal services must only accept calls from known services. How?", "option": [{ "name": "Mutual TLS with short-lived certificates from an internal CA, rotated automatically, on pooled connections", "grade": "Strong", "text": "Identity is checked cryptographically on every connection, and pooling keeps the cost low.", "sim": "live" }, { "name": "Trust anything inside the private network", "grade": "Weak", "text": "One compromised machine can then call anything." }, { "name": "A shared API key in every service", "grade": "Good", "text": "Better than nothing, but one leaked key exposes everything and it is hard to rotate." }] }], "tradeoffs": [{ "choice": "0-RTT", "pick": "on for safe GET requests only, 425 Too Early for the rest", "over": "on for everything", "why": "Early data can be replayed; a repeated GET is harmless, a repeated payment is not." }, { "choice": "Where TLS ends", "pick": "at an edge near users, pooled connections to the origin", "over": "only at the origin", "why": "Handshakes cross the short distance; the long haul runs over connections that are already open. The cost is trusting and paying for the edge provider." }, { "choice": "Idle timeouts", "pick": "app server longer than load balancer, load balancer longer than client keep-alive", "over": "defaults everywhere", "why": "Whoever sends requests must close idle connections first, or it reuses dead ones." }], "related": ["payments", "chat", "notifications"], "interview": { "intro": "Handshakes come up whenever latency for distant users matters, in real-time designs that hold connections open, and in security questions about service-to-service trust.", "when": ["In any latency estimate for far-away users: count handshake round trips, then remove them.", "When the design holds connections open (chat, live updates): say keep-alive, idle timeouts and heartbeats.", "When services call each other: mTLS and how its cost is amortised."], "say": [{ "weak": "We use HTTPS.", "strong": "TLS 1.3 ends at the edge near users, so a cold visit costs two short round trips; the edge reaches the origin over pooled, kept-alive connections." }, { "weak": "0-RTT makes it faster.", "strong": "We allow 0-RTT only for idempotent GETs; anything that changes state gets 425 Too Early and waits for the full handshake, and payments carry idempotency keys." }, { "weak": "The load balancer handles connections.", "strong": "The app's keep-alive timeout is 65 s, longer than the load balancer's 60 s, so the load balancer always closes idle connections first and never reuses a dead one." }], "traps": ["Forgetting that the request itself costs a round trip after the handshakes.", "Turning on 0-RTT for every endpoint.", "Idle timeouts in the wrong order, causing 502s after quiet periods.", "Assuming UDP always works: QUIC needs a TCP fallback."] }, "check": [{ "q": "How many round trips before the first byte with TCP + TLS 1.3 on a cold connection?", "options": ["2", "3", "4"], "answer": 1, "why": "One for TCP, one for TLS 1.3, one for the request and reply." }, { "q": "Which requests may use 0-RTT early data?", "options": ["Any request", "Only safe, idempotent ones such as GET", "Only payments, because they are urgent"], "answer": 1, "why": "Early data can be replayed. Repeating a GET is harmless; repeating a payment is not." }, { "q": "The load balancer's idle timeout is 60 s. What should the app server's be?", "options": ["5 s", "Longer than 60 s", "Exactly 60 s"], "answer": 1, "why": "The load balancer must close idle connections first, or it will send a request on one the app has dropped." }, { "q": "What keeps a QUIC connection alive when a phone switches from Wi-Fi to mobile data?", "options": ["Its connection ID", "A new TLS handshake", "DNS"], "answer": 0, "why": "QUIC identifies a connection by its ID, not by addresses and ports, so it can move to the new address." }, { "q": "What does forward secrecy protect against?", "options": ["Slow handshakes", "A stolen certificate key being used to decrypt previously recorded traffic", "Replayed early data"], "answer": 1, "why": "Each session's keys came from a throwaway ECDHE exchange, so the long-term key cannot recover them." }] }, "sim": [{ "id": "live", "title": "Handshakes, live", "live": "handshakes", "intro": "Tramline sells tickets on the phone. A passenger is 80 ms away from its server, there and back. Before anything useful is said, the two have to greet each other. Count the trips. Everything on the board is a running model.", "outro": "You counted the trips before the first answer, removed them one after another, and found the one place where speed is dangerous. Now greet some phones yourself.", "step": [{ "from": "client", "to": "edge", "msg": "Hello", "kind": "how it works", "t": "Hello, can you hear me?", "say": "The phone says hello, the server says hello back. That is the **TCP handshake**, one trip there and back. Only then does the phone ask for a ticket, which is the second trip.", "idea": "Every new connection starts with a trip that carries nothing useful.", "panel": "trips" }, { "from": "client", "to": "edge", "msg": "In the open", "kind": "problem", "t": "Anybody can read along", "say": "But all of this is readable for everyone on the way: the wifi of the café, the phone company. They could even change the answer. A ticket shop cannot work like that.", "idea": "A fast line that others can read is no use.", "panel": "kinds" }, { "from": "client", "to": "edge", "msg": "A secret", "kind": "solution", "t": "Agree on a secret first", "say": "With **TLS** the server proves who it is, and both agree on a key that nobody else knows. The older version, 1.2, needs two more trips for that. Now it is four trips until the ticket.", "idea": "Safety costs trips. The question is how many.", "set": { "v": "tls12" }, "panel": "trips" }, { "from": "client", "to": "edge", "msg": "TLS 1.3", "kind": "solution", "t": "Guess the key right away", "say": "The newer version sends its half of the key with the very first word, so one trip is enough. A new phone has its answer 80 ms sooner, on every first visit.", "idea": "The same safety, one trip less.", "set": { "v": "tls13" }, "panel": "trips" }, { "from": "client", "to": "edge", "msg": "Rush hour", "kind": "problem", "t": "The server is busy saying hello", "say": "At 1,200 requests a second the server gives up. Answering takes 1 ms. Agreeing on a key takes 3 ms, and every request does it again. Three quarters of its work is greeting.", "idea": "A greeting costs the server more than the answer does.", "set": { "rps": 1200 }, "panel": "work" }, { "from": "client", "to": "edge", "msg": "Stay on the line", "kind": "solution", "t": "Do not hang up after one question", "say": "Phones now keep the line open and ask again on it. Nine of ten requests need no greeting at all: one trip instead of three, and hardly any work for the server.", "idea": "The cheapest handshake is the one you already made.", "set": { "keep": 0.9 }, "panel": "work" }, { "from": "client", "to": "edge", "msg": "Send it along", "kind": "solution", "t": "A returning phone skips the queue", "say": "A phone that was here before still has a secret from last time. It sends its question **together with** its first word. That is called 0-RTT: the secret costs no trip of its own any more.", "idea": "An old secret can start a new conversation.", "set": { "early": 1 }, "panel": "trips" }, { "from": "client", "to": "edge", "msg": "A copy", "kind": "problem", "t": "Somebody sends it a second time", "say": "Somebody in the café cannot read that first word, but can record it and send it **again**. To the server it looks real. The timetable is read twice, which is harmless. The ticket is bought twice, which is not.", "idea": "What travels in the first word can be repeated by others.", "set": { "copy": 1 }, "panel": "copy" }, { "from": "client", "to": "edge", "msg": "Only reading", "kind": "solution", "t": "Reading early, buying later", "say": "The server now accepts only questions that change nothing in the first word. For a purchase it asks for one more trip, and the copy buys nothing.", "idea": "Send early only what is safe to do twice.", "set": { "once": 1 }, "panel": "copy" }, { "from": "client", "to": "edge", "msg": "Out of the door", "kind": "problem", "t": "The phone leaves the house", "say": "One passenger in ten walks out of the wifi in the middle of a question. The address of the phone changes, and TCP knows a line only by its address. The line is dead, it takes a while to notice, and the greeting starts over.", "idea": "With TCP, a new address is a new stranger.", "set": { "move": 0.1 }, "panel": "move" }, { "from": "client", "to": "edge", "msg": "QUIC", "kind": "solution", "t": "A line with a name of its own", "say": "**QUIC** puts hello and secret into one trip, and gives each line its own number. When the address changes the number stays, and the talk goes on as if nothing had happened.", "idea": "Know the line by its number, not by its address.", "set": { "v": "quic" }, "panel": "move" }, { "from": "client", "to": "edge", "msg": "The whole design", "kind": "complete design", "t": "The whole greeting", "say": "One trip for a new phone, none for one that returns, lines that stay open and survive a walk out of the door. Purchases always take the safe way.", "idea": "Fewer trips, used again, and early only when it is safe.", "panel": "sum" }] }], "play": { "intro": "Checkout pages come through the CDN edge and the TLS load balancer; live order status holds WebSockets open; payments go from the app to the payments service over mutual TLS. Push the traffic and see which part runs out first.", "rps": 2e3, "flow": [{ "name": "Checkout pages", "share": 0.6, "path": ["client", "edge", "lb", "app", "pool", "db"] }, { "name": "Live order status", "share": 0.25, "path": ["client", "lb", "app"] }, { "name": "Payments over mTLS", "share": 0.15, "path": ["client", "lb", "app", "pay"] }], "node": [{ "id": "lb", "cap": 2e4 }, { "id": "app", "cap": 2500 }, { "id": "pay", "cap": 1500 }, { "id": "pool", "cap": 3e4, "max": 4 }, { "id": "db", "cap": 5e3, "max": 6 }], "goal": [{ "text": "Push traffic until the **App server** passes 100%.", "overload": "app", "hold": 2, "win": "Once connections are reused, handshakes are cheap; the app's own work is what runs out first." }, { "text": "Serve **10,000** requests a second with p95 under **100 ms** and under **1%** errors.", "rps": 1e4, "p95": 100, "err": 1 }, { "text": "At **4,000** a second, **kill a server** and keep errors under **1%**.", "rps": 4e3, "killed": true, "err": 1 }] } } });

// src/js/14-handshakes.js
{
  let run = function(c, n, seed, keep = true, free = false) {
    let S;
    const twice = { n: 0 };
    const q = kPlay({
      n,
      rate: c.rps,
      seed,
      keep,
      look: 3,
      setup(s) {
        S = s.st("app", free ? 1e6 : W);
      },
      *make(r, s) {
        const buy = r.buy = s.R() < 0.3, open = s.R() < c.keep;
        r.open = open ? 1 : 0;
        r.trips = 1;
        r.work = WORK;
        function* hello() {
          const g = greet(c);
          for (let k = 0; k < g; k++) {
            r.trips++;
            yield ["go", "u", "app", RTT / 2, "up"];
            if (k === g - 1 && key(c)) {
              yield ["in", S, key(c), "u", "up"];
              r.work += key(c);
            }
            yield ["back", "u", "app", RTT / 2, "up"];
          }
        }
        if (!open) yield* hello();
        if (c.move && s.R() < c.move) {
          yield ["go", "u", "app", RTT / 2];
          if (c.v !== "quic") {
            r.cut = 1;
            yield RTT * 3;
            yield* hello();
            yield ["go", "u", "app", RTT / 2];
          }
        } else yield ["go", "u", "app", RTT / 2];
        const first = !open && early(c);
        if (first && buy && c.once) {
          r.trips++;
          yield ["back", "u", "app", RTT / 2, "ask"];
          yield ["go", "u", "app", RTT / 2];
        }
        const extra = first && greet(c) === 0 ? key(c) : 0;
        r.work += extra;
        yield ["in", S, s.exp(WORK) + extra, "u"];
        if (c.copy && first && s.R() < 0.1) s.side(function* () {
          yield 25;
          yield ["go", "spy", "app", RTT / 2, "fail"];
          if (buy && !c.once) twice.n++;
        });
        yield ["back", "u", "app", RTT / 2];
        r.done = 1;
      }
    });
    q.twice = twice.n;
    return q;
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", tight ? "Phones" : "Passengers’ phones", 0, 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c);
    N.push(kPart("app", "app", "Ticket server", 5, 0, Object.assign({ pips: 1 }, kLoad(M.busy))));
    E.push(["u", "app"]);
    if (c.copy && early(c)) {
      N.push(kPart("spy", "ext", tight ? "Listener" : "Somebody listening", 2.2, 2.5, { low: 1, tag: c.once ? "gets nothing" : "sends it again", state: c.once ? "ok" : "hot" }));
      E.push(["spy", "app"]);
    }
    return { nodes: N, edges: E };
  };
  const RTT = 80, W = 4, WORK = 1, KEY = 3;
  const base = { rps: 30, v: "plain", keep: 0, early: 0, copy: 0, once: 0, move: 0 };
  const TRIPS = { plain: 1, tls12: 3, tls13: 2, quic: 1 }, NAME = { plain: "TCP alone", tls12: "TCP + TLS 1.2", tls13: "TCP + TLS 1.3", quic: "QUIC" };
  const early = (c) => c.early && (c.v === "tls13" || c.v === "quic"), greet = (c) => early(c) ? c.v === "quic" ? 0 : 1 : TRIPS[c.v], key = (c) => c.v === "plain" ? 0 : early(c) ? KEY * 0.2 : KEY;
  const solve = kKeep((c) => {
    const count = (q) => {
      const a = q.filter((r) => !r.bg), m = (f) => a.reduce((s, r) => s + (f(r) || 0), 0) / a.length;
      return { trips: m((r) => r.trips), work: m((r) => r.work), cut: m((r) => r.cut), twice: q.twice / a.length };
    };
    const o = count(run(c, 16e3, 7, false, true));
    o.cap = W * 1e3 / o.work;
    o.busy = c.rps / o.cap;
    o.first = (greet(c) + 1) * RTT + key(c) + WORK;
    if (o.busy >= 1) return Object.assign(o, { stuck: true, out: o.cap, bad: 0 });
    return Object.assign(kStats(run(c, 16e3, 7, false), c.rps), o);
  });
  const by = (c, o) => solve(Object.assign({}, c, o));
  const PANELS = {
    trips: (c, M) => {
      const g = c.keep === 1 ? 0 : greet(c), rows = [];
      if (g) {
        if (c.v === "quic") rows.push(["Hello + secret", RTT, "way"]);
        else {
          rows.push(["Hello", RTT, "way"]);
          for (let k = 1; k < g; k++) rows.push([k === 1 && g === 2 ? "Secret" : "Secret, " + k, RTT, "way"]);
        }
      }
      rows.push(["The question", RTT]);
      return ["Until the first answer", kWater(rows, 4 * RTT) + kRow("Together", kMs(rows.length * RTT), rows.length > 2 ? "bad" : "good") + kRow("Readable by others", c.v === "plain" ? "yes" : "no", c.v === "plain" ? "bad" : "good")];
    },
    kinds: (c) => ["First answer after", kBars(Object.keys(TRIPS).map((v) => {
      const t = (TRIPS[v] + 1) * RTT;
      return [NAME[v], t, kMs(t), v === "plain" ? "bad" : "", v === c.v];
    }))],
    work: (c, M) => ["What the server does", kRow("Answer a question", WORK + " ms") + kRow("Agree on a secret", key(c) + " ms", c.keep ? "" : "bad") + kRow("Lines used again", kPct(c.keep), c.keep ? "good" : "bad") + kRow("Work for each request", M.work.toFixed(1) + " ms") + kRow("It can answer", kN(M.cap) + "/s", M.stuck ? "bad" : "good")],
    copy: (c, M) => ["The first word, sent twice", kRow("Looking at the timetable", "harmless", "good") + kRow("Buying a ticket", c.once ? "not accepted early" : "bought again", c.once ? "good" : "bad") + kRow("Bought twice", kN(M.twice * 1e4) + " of 10,000", M.twice > 1e-4 ? "bad" : "good")],
    move: (c, M) => ["From wifi to mobile", kRow("A line is known by", c.v === "quic" ? "a number of its own" : "the address", c.v === "quic" ? "good" : "bad") + kRow("Phones that move", kPct(c.move)) + kRow("Lines that break", kPct(M.cut), M.cut > 1e-3 ? "bad" : "good") + kRow("Slowest 1%", kMs(M.p99), M.p99 > 300 ? "bad" : "good")],
    sum: (c, M) => ["The whole design", kRow("A new phone waits", kMs((TRIPS[c.v] + 1) * RTT)) + kRow("Half are answered in", kMs(M.p50), "good") + kRow("Lines used again", kPct(c.keep)) + kRow("Server busy", kPct(M.busy)) + kRow("Bought twice", M.twice > 1e-4 ? "some" : "none", "good")]
  };
  SD_LIVE.handshakes = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    slow: 18,
    legend: [["up", "greeting"], ["fail", "a copy"]],
    warm: () => 900,
    cards: (c, M) => kCards(M, [{ k: "trips", t: "Round trips each", v: M.trips, fmt: (v) => v.toFixed(1), tone: M.trips > 2.5 ? "warm" : "good" }, kBusyCard(M.busy, "Server busy")]),
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["v", "The greeting", (v) => NAME[v]], ["rps", "Requests", (v) => kN(v) + "/s"], ["keep", "Lines used again", kPct], ["early", "Question sent along", (v) => v ? "yes" : "no"], ["once", "Buying early", (v) => v ? "refused" : "allowed"], ["move", "Phones that move", kPct]], [["Round trips each", (M) => M.trips, (v) => v.toFixed(1), true], ["Half answered in", (M) => M.stuck ? Infinity : M.p50, (v) => v === Infinity ? "no limit" : kMs(v), true], ["Server busy", (M) => M.busy, kPct, true], ["Lines that break", (M) => M.cut, kPct, true]]),
    operate: {
      start: { rps: 600, v: "tls12" },
      rps: [20, 3600],
      counts: [],
      segs: [{ k: "v", t: "The greeting", o: [["plain", "TCP alone"], ["tls12", "TLS 1.2"], ["tls13", "TLS 1.3"], ["quic", "QUIC"]] }, { k: "keep", t: "Lines used again", o: [[0, "None"], [0.5, "50%"], [0.9, "90%"]] }, { k: "early", t: "Send the question along", when: (S) => S.v === "tls13" || S.v === "quic", o: [[0, "No"], [1, "Yes"]] }, { k: "copy", t: "Somebody listens", when: (S) => S.early, o: [[0, "No"], [1, "And sends it again"]] }, { k: "once", t: "Buying in the first word", when: (S) => S.early, o: [[0, "Allowed"], [1, "Refused"]] }, { k: "move", t: "Phones change network", o: [[0, "None"], [0.1, "10%"]] }],
      panels: [["trips", "Trips"], ["kinds", "Compare"], ["work", "Work"], ["copy", "Copies"], ["move", "Moving"]],
      why(c, M) {
        if (M.stuck) return `Every new line costs the server ${key(c).toFixed(1)} ms to agree on a secret and only ${WORK} ms to answer. It can do **${kN(M.cap)}** a second and ${kN(c.rps)} arrive. Use lines again.`;
        if (c.v === "plain") return `Only one trip for the greeting, but anybody on the way can **read and change** what is sent. Fast, and not acceptable.`;
        if (M.twice > 1e-4) return `The question travels in the first word, before the server has seen this phone today. Somebody records it and sends it again, and a ticket is **bought twice**. Reading twice does no harm. Buying does.`;
        if (M.cut > 1e-3) return `TCP knows a line by its address. When a phone changes from wifi to mobile, its address changes and the line is dead. **${kPct(M.cut)}** have to notice that and greet again.`;
        return `A new phone makes **${greet(c)}** trip${greet(c) === 1 ? "" : "s"} before its question, and ${kPct(c.keep)} of requests find a line that is still open. On average a request takes ${M.trips.toFixed(1)} trips, and the server is ${kPct(M.busy)} busy.`;
      },
      goals: [
        { text: "Overload the server with **greetings**: under 1,200 requests a second.", test: (c, M) => !!M.stuck && c.rps < 1200 && c.v !== "plain", win: "Most of its work was agreeing on secrets, not answering." },
        { text: "Serve **2,000** a second, encrypted.", test: (c, M) => c.rps >= 2e3 && !M.stuck && c.v !== "plain", win: "A line that is used again has already paid for its greeting." },
        { text: "Get the average under **1.2** round trips, encrypted.", test: (c, M) => c.v !== "plain" && M.trips < 1.2, win: "Nearly every trip now carries something useful." },
        { text: "Send questions along, let somebody **copy** them, and sell nothing twice.", test: (c, M) => !!early(c) && c.copy === 1 && M.twice === 0 && !M.stuck, win: "Only what is safe to repeat may travel in the first word." }
      ]
    }
  };
}
