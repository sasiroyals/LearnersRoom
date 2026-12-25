import "./c.ZXCOIMIP.js";
import {
  SD_LIVE,
  kDiff,
  kDots,
  kKeep,
  kMs,
  kPart,
  kPct,
  kPlay,
  kRow,
  kStats
} from "./c.SGZOBP2X.js";
import {
  SD_CONCEPTS
} from "./c.FO75J3R7.js";
import "./c.7WWQHWH3.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.heavy.41.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "networking": { "learn": { "idea": ["Every machine on a network has an **IP address**: four numbers like `203.0.113.7` for IPv4, or a longer IPv6 address like `2001:db8::7`. Many programs run on one machine, so each listens on a **port**, a number from 1 to 65,535: 443 for HTTPS, 5432 for PostgreSQL, 6379 for Redis. A **socket** is one end of a connection, an address plus a port; a connection is a pair of sockets.", "Data travels in **packets** of at most about 1,500 bytes on most networks (the MTU). Each carries an IP header (from, to) and a transport header (ports, sequence number). **Routers** forward each packet towards its destination independently, so packets can take different paths, arrive out of order, or be dropped when a router's queue overflows.", "Homes and data centres use **private addresses** (10.x, 172.16-31.x, 192.168.x) that the internet cannot reach. Getting out needs **NAT**, which maps many private addresses onto one public one. This is why your database can sit on a private network that nothing outside can connect to."], "flow_title": "What a packet needs", "flow": [{ "t": "IP address", "d": "which machine" }, { "t": "Port", "d": "which program on it" }, { "t": "Sequence number", "d": "which piece of the stream" }, { "t": "Routers", "d": "pass it on, hop by hop" }], "key": [{ "term": "IP address", "means": "The number that identifies a machine (or network interface) on a network." }, { "term": "Port", "means": "A number that identifies a program on a machine. Servers listen on well-known ports; clients use temporary ones." }, { "term": "Socket", "means": "One end of a connection: an IP address plus a port. A connection is identified by both ends." }, { "term": "Packet", "means": "One piece of data with headers saying where it goes. About 1,500 bytes at most on typical networks." }, { "term": "MTU", "means": "Maximum transmission unit: the largest packet a link carries, usually 1,500 bytes on Ethernet." }, { "term": "Router", "means": "A device that forwards packets one hop closer to their destination." }, { "term": "Private address and NAT", "means": "Addresses such as 10.0.0.0/8 that only work inside a network; NAT translates them to a public address to reach the internet." }, { "term": "Ephemeral port", "means": "A temporary port the operating system gives the client side of a connection. Linux uses 32,768 to 60,999 by default." }], "numbers": ["A packet carries at most about **1,460 bytes** of data over TCP on Ethernet (1,500 minus 40 bytes of headers).", "Linux has **28,232** ephemeral ports by default, so one source address can hold about that many connections to one destination address and port.", "Across a continent a packet passes **10 to 20** routers; inside a data centre, **2 to 4**.", "Packet loss on a good wired link is well under **0.1%**; on poor mobile it can reach **several percent**."], "how_intro": "The three chapters on the left. Press Watch it to replay one.", "how": [{ "title": "Addresses, ports and NAT", "text": ["The IP address gets the packet to the right machine; the port gets it to the right program. The client's operating system picks a temporary port for its end.", "At home and in the cloud, private addresses sit behind NAT. Inbound connections only work where something forwards them, which is a security feature as much as an addressing trick."], "sim": "live" }, { "title": "Packets get lost and reordered", "text": ["Big messages are cut into numbered packets. Routers may drop or reorder them. The receiver acknowledges what arrived; the sender resends what did not.", "Every loss costs at least one round trip of waiting, which is why lossy mobile networks feel slow even with plenty of bandwidth."], "sim": "live" }, { "title": "Sockets are a finite resource", "text": ["Every connection from one machine to one database address and port needs its own local port, and only about 28,000 exist. Closed connections also stay in TIME_WAIT for up to a minute.", "Reuse connections (pools, keep-alive), or spread over more addresses, rather than opening one per request."], "sim": "live" }], "choose": [{ "q": "Where should the database live on the network?", "option": [{ "name": "On a public IP so developers can reach it", "grade": "Weak", "text": "Anything on the internet can now try to connect and guess passwords." }, { "name": "On a private address, reachable only from the app servers' network", "grade": "Strong", "text": "Nothing outside can even open a connection. Developers use a bastion or VPN.", "sim": "live" }, { "name": "On a public IP with a strong password", "grade": "Weak", "text": "Better than nothing, but one leaked password or unpatched bug is enough." }] }, { "q": 'A proxy opens a new connection to the backend for every request and starts failing at high load with "cannot assign requested address". Fix?', "option": [{ "name": "Reuse connections with keep-alive or a pool", "grade": "Strong", "text": "A few hundred long-lived connections carry all the traffic, and ports stop running out.", "sim": "live" }, { "name": "Restart the proxy every hour", "grade": "Weak", "text": "It hides the symptom until the next burst." }, { "name": "Add more source IP addresses", "grade": "Good", "text": "Each address brings another 28,000 ports. Useful at huge scale, but reuse is the real fix." }] }], "tradeoffs": [{ "choice": "Message size", "pick": "fewer, larger messages (batching)", "over": "many tiny ones", "why": "Each packet carries about 40 to 60 bytes of headers and each request a round trip; batching cuts both, at the cost of a little delay." }, { "choice": "Where services listen", "pick": "private addresses behind a load balancer", "over": "public addresses on every server", "why": "Only the entry point is exposed; everything else is unreachable from outside." }], "related": ["web-crawler", "chat"], "interview": { "intro": 'Networking basics come up in "what happens when you type a URL", in debugging connection errors, and whenever you place parts on public or private networks.', "when": ["When drawing the design: say which parts have public addresses (only the load balancer or CDN) and which are private.", "When a design holds many connections (chat, proxies): mention ports, file descriptors and connection reuse.", "When latency matters across regions: packets cannot travel faster than light in fibre, about 200 km per millisecond."], "say": [{ "weak": "The server connects to the database.", "strong": "App servers reach PostgreSQL on 5432 over a private subnet; only the load balancer has a public address, and the database security group accepts connections from the app tier only." }, { "weak": "We'll open a connection per request.", "strong": "We reuse connections through a pool, because each new one costs a handshake and a local port, and one host only has about 28,000 ports towards a single backend." }], "traps": ["Putting databases or caches on public addresses.", "Forgetting that packets get lost, so every protocol needs retries or a reliable transport.", "Opening a new connection per request at high load."] }, "check": [{ "q": "What does a port identify?", "options": ["A machine", "A program on a machine", "A router"], "answer": 1, "why": "The IP address finds the machine; the port finds the program listening on it." }, { "q": "A 30 KB reply is sent over TCP. About how many packets?", "options": ["1", "About 21", "About 300"], "answer": 1, "why": "30,000 ÷ 1,460 bytes per packet ≈ 21." }, { "q": "Why can your laptop at 192.168.1.23 not be reached directly from the internet?", "options": ["It is a private address behind NAT", "Laptops cannot accept connections", "Its port is closed by law"], "answer": 0, "why": "Private ranges are not routed on the internet; the home router's NAT has no mapping for unsolicited inbound connections." }, { "q": "What identifies one TCP connection?", "options": ["The server's IP alone", "Source IP and port plus destination IP and port", "The URL"], "answer": 1, "why": "That four-part tuple is unique per connection, which is why ports can run out." }] }, "sim": [{ "id": "live", "title": "Networks, live", "live": "networking", "intro": "A traveller sends a holiday picture to a photo album on the other side of the country. Nothing carries a whole picture. It is cut up, sent in pieces, and put together again. Every dot on the board is one of those pieces.", "outro": "You wrote an address on a packet, cut up a picture, lost pieces and got them back, and watched the network walk around a broken router. Now send some yourself.", "step": [{ "from": "laptop", "to": "home", "msg": "An address", "kind": "how it works", "t": "One message, one address", "say": "The phone writes the **address** of the album on a small packet, and a **port**: 443, the number of the program that shall get it. A router reads the address and passes it on.", "idea": "The address finds the machine. The port finds the program on it.", "panel": "letter" }, { "from": "laptop", "to": "home", "msg": "A picture", "kind": "problem", "t": "A picture does not fit", "say": "A packet carries about 1,500 bytes, and even a small picture has 18,000. So the phone cuts it into twelve packets and sends them one after another.", "idea": "Everything on a network travels in small packets.", "set": { "cut": 12, "rps": 40 }, "panel": "letter" }, { "from": "laptop", "to": "home", "msg": "Two ways", "kind": "problem", "t": "They do not arrive in order", "say": "There are two ways through, and each packet takes whichever the router chooses. The long way takes longer, so later packets overtake earlier ones. Put together as they come, the picture is nonsense.", "idea": "Packets travel alone. Nobody promises an order.", "set": { "two": 1 }, "panel": "order" }, { "from": "laptop", "to": "home", "msg": "Numbers", "kind": "solution", "t": "Write a number on each", "say": "Now every packet carries its number. The album waits until it has them all and sorts them. How they travelled no longer matters.", "idea": "Order is made at the end, not on the way.", "set": { "num": 1 }, "panel": "order" }, { "from": "laptop", "to": "home", "msg": "A busy cable", "kind": "problem", "t": "Some never arrive", "say": "Today the cables are busy, and one packet in twenty is thrown away by a full router. That sounds harmless. But a picture needs **all twelve**, so nearly half of the pictures have a gap.", "idea": "A small loss for packets is a large loss for pictures.", "set": { "loss": 0.05 }, "panel": "loss" }, { "from": "laptop", "to": "home", "msg": "Send again", "kind": "solution", "t": "Ask for the one that is missing", "say": "The album looks at the numbers and says: seven is missing. The phone sends only seven again. It costs one more trip, and every picture is complete.", "idea": "Number, check, and send again: that makes a reliable line from an unreliable one.", "set": { "again": 1 }, "panel": "loss" }, { "from": "laptop", "to": "home", "msg": "Wide or near?", "kind": "insight", "t": "Two reasons why things take time", "say": "The way takes the same time for a letter and a film. Pushing the bytes into the cable does not. For a small picture the way counts. For a film the width of the cable counts.", "idea": "Small things are slow because of distance, large things because of width.", "panel": "size" }, { "from": "laptop", "to": "home", "msg": "A router dies", "kind": "problem", "t": "The short way breaks", "say": "A router loses power. The first router does not know that yet and still sends packets there. They vanish, are missed, and are sent again. Pictures still arrive, but late.", "idea": "Sending again hides a broken way, and makes it slow.", "set": { "dead": 1 }, "panel": "loss" }, { "from": "laptop", "to": "home", "msg": "Around it", "kind": "solution", "t": "The network finds another way", "say": "Routers tell their neighbours what they can reach. After a short while the first one knows and sends everything along the long way. A little slower, and nothing is lost there.", "idea": "Many ways through: that is why a network survives.", "set": { "round": 1 }, "panel": "order" }, { "from": "laptop", "to": "home", "msg": "The whole design", "kind": "complete design", "t": "What carries every website", "say": "An address and a port, small packets with numbers, missing ones sent again, and routers that go around trouble. Your program sees none of this. It just gets the picture.", "idea": "Packets, addresses, order, repair. Everything in the next chapters stands on this.", "set": { "dead": 0, "round": 0, "loss": 0.01 }, "panel": "sum" }] }], "play": { "intro": "Traffic from users crosses their home router and the internet to the web server, which queries the database. Push it until something gives.", "rps": 1e3, "internet": 60, "flow": [{ "name": "Page requests", "share": 1, "path": ["laptop", "home", "isp", "router", "srv", "db"] }], "node": [{ "id": "home", "cap": 1e9, "ms": 1, "cost": 0, "max": 1 }, { "id": "isp", "cap": 1e9, "ms": 10, "cost": 0, "max": 1 }, { "id": "router", "cap": 1e9, "ms": 10, "cost": 0, "max": 1 }, { "id": "srv", "cap": 2500 }, { "id": "db", "cap": 5e3, "max": 8 }], "goal": [{ "text": "Push traffic until the **Web server** passes 100%.", "overload": "srv", "hold": 2, "win": "The network carries far more than one server can answer: the servers are usually the first limit." }, { "text": "Serve **10,000** requests a second with p95 under **200 ms** and under **1%** errors.", "rps": 1e4, "p95": 200, "err": 1, "win": "Most of the p95 is distance: the internet hops you cannot buy away, only shorten with servers nearer users." }, { "text": "At **3,000** a second, **kill a server** and keep errors under **1%**.", "rps": 3e3, "killed": true, "err": 1 }] } } });

// src/js/14-networking.js
{
  let run = function(c, n, seed, keep = true) {
    return kPlay({
      n: Math.min(n, keep ? 500 : n),
      rate: c.rps,
      seed,
      keep,
      even: 1,
      *make(r, s) {
        const got = new Array(c.cut).fill(0), order = [];
        r.sent = 0;
        r.lost = 0;
        function* pack(k) {
          yield k * each(c);
          for (let t = 0; t < (c.again ? 12 : 1); t++) {
            r.sent++;
            yield ["go", "u", "in", LEG / 2, "req"];
            const short = c.round ? 0 : c.two ? s.R() < 0.5 : 1, way = short ? "ra" : "rb", ms = short ? A : B, gone = short && c.dead || s.R() < c.loss;
            yield ["go", "in", way, ms / 2, gone ? "fail" : "req"];
            if (!gone) {
              yield ["go", way, "web", ms / 2, "req"];
              got[k] = 1;
              order.push(k);
              return;
            }
            r.lost++;
            if (!c.again) return;
            yield ms / 2 + (short ? A : B) + LEG;
          }
        }
        yield ["all", got.map((_, k) => pack(k))];
        r.mixed = order.some((k, i) => i && k < order[i - 1]) ? 1 : 0;
        r.gap = got.some((v) => !v) ? 1 : 0;
        if (r.gap || r.mixed && !c.num) r.bad = 1;
        r.arrive = s.t - r.t0;
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", tight ? "Phone" : "Traveller’s phone", 0, 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c), alt = c.two || c.round;
    N.push(kPart("in", "gateway", tight ? "Router" : "First router", 2.5, 0));
    N.push(kPart("ra", "gateway", tight ? "Short" : "Short way", 5, alt ? -1.7 : 0, c.dead ? { state: "dead", tag: "Down" } : {}));
    E.push(["u", "in"], ["in", "ra"], ["ra", "web"]);
    if (alt) {
      N.push(kPart("rb", "gateway", tight ? "Long" : "Long way", 5, 1.7));
      E.push(["in", "rb"], ["rb", "web"]);
    }
    N.push(kPart("web", "app", tight ? "Album" : "Photo album", WEB, 0, { tag: M.bad > 5e-3 ? kPct(M.bad) + " unreadable" : "port 443", state: M.bad > 0.4 ? "over" : M.bad > 5e-3 ? "hot" : "ok" }));
    return { nodes: N, edges: E };
  };
  const PACK = 1500, A = 18, B = 27, LEG = 6, WEB = 8;
  const base = { rps: 60, cut: 1, two: 0, num: 0, loss: 0, again: 0, dead: 0, round: 0, wide: 10 };
  const each = (c) => PACK * 8 / (c.wide * 1e3);
  const solve = kKeep((c) => {
    const q = run(c, 6e3, 7, false), m = (f) => q.reduce((a, r) => a + f(r), 0) / q.length, sent = m((r) => r.sent);
    return Object.assign(kStats(q, c.rps), { sent, lost: m((r) => r.lost) / sent, mixed: m((r) => r.mixed), gap: m((r) => r.gap), arrive: m((r) => r.arrive), way: LEG / 2 + (c.round ? B : A), push: c.cut * each(c) });
  });
  const PANELS = {
    letter: (c, M) => ["What is written on a packet", kRow("To", "203.0.113.7") + kRow("Which program", "port 443") + kRow("From", "198.51.100.4") + kRow("Number", c.num ? "1 to " + c.cut : "none", c.num ? "good" : c.cut > 1 && c.two ? "bad" : "") + kRow("Room for", PACK.toLocaleString("en") + " bytes")],
    order: (c, M) => ["Do they arrive in order?", kRow("Short way", A + LEG / 2 + " ms") + kRow("Long way", c.two || c.round ? B + LEG / 2 + " ms" : "closed") + kRow("Pictures mixed up", kPct(M.mixed), M.mixed && !c.num ? "bad" : "") + kRow("Unreadable", kPct(M.bad), M.bad > 5e-3 ? "bad" : "good")],
    loss: (c, M) => ["Lost on the way", kRow("Each packet is lost", kPct(M.lost), M.lost ? "bad" : "") + kRow("Packets in a picture", c.cut) + kRow("Pictures with a gap", kPct(M.gap), M.gap ? "bad" : "good") + kRow("Packets sent for each", M.sent.toFixed(1))],
    size: (c, M) => {
      const f = (mb, w) => M.way + mb * 8e3 / w;
      return ["Far away, or a thin cable?", [["Picture, 18 kB", 0.018], ["Film, 60 MB", 60]].map(([t, mb]) => `<p class="st-sum">${t}</p>` + kRow("10 megabits", kMs(f(mb, 10))) + kRow("100 megabits", kMs(f(mb, 100)), f(mb, 100) < f(mb, 10) * 0.5 ? "good" : "")).join("")];
    },
    sum: (c, M) => ["The whole way", kRow("Packets in a picture", c.cut) + kRow("Arrives complete", kPct(1 - M.bad), "good") + kRow("Complete after", kMs(M.arrive)) + kRow("Sent twice or more", kPct(M.lost))]
  };
  SD_LIVE.networking = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    slow: 12,
    legend: [["fail", "lost"]],
    warm: () => 500,
    cards: (c, M) => [{ k: "arr", t: "Picture is there after", v: M.arrive, fmt: kMs, tone: "" }, { k: "bad", t: "Unreadable pictures", v: M.bad, fmt: kPct, tone: M.bad > 5e-3 ? "bad" : "good" }, { k: "lost", t: "Packets lost", v: M.lost, fmt: kPct, tone: M.lost > 5e-3 ? "warm" : "good" }],
    diff: (a, A2, b, B2) => kDiff(a, A2, b, B2, [["cut", "Packets", String], ["two", "Ways through", (v) => v ? "two" : "one"], ["num", "Packets are", (v) => v ? "numbered" : "not numbered"], ["loss", "Lost on the way", kPct], ["again", "A missing one is", (v) => v ? "sent again" : "gone"], ["dead", "Router on the short way", (v) => v ? "down" : "works"], ["round", "First router", (v) => v ? "goes round it" : "does not know"]], [["Unreadable pictures", (M) => M.bad, kPct, true], ["Picture is there after", (M) => M.arrive, kMs, true]]),
    operate: {
      start: { rps: 40, cut: 12, two: 1, loss: 0.05 },
      counts: [],
      segs: [{ k: "cut", t: "Size of the picture", o: [[1, "1 packet"], [12, "12 packets"], [48, "48 packets"]] }, { k: "two", t: "Ways through", o: [[0, "One"], [1, "Two"]] }, { k: "num", t: "Packets are", o: [[0, "Not numbered"], [1, "Numbered"]] }, { k: "loss", t: "Lost on the way", o: [[0, "None"], [0.01, "1%"], [0.05, "5%"], [0.2, "20%"]] }, { k: "again", t: "A missing packet", o: [[0, "Is gone"], [1, "Is sent again"]] }, { k: "wide", t: "The cable", o: [[2, "2 megabits"], [10, "10"], [100, "100"]] }, { k: "dead", t: "Router on the short way", o: [[0, "Works"], [1, "Is down"]] }, { k: "round", t: "First router", when: (S) => S.dead, o: [[0, "Does not know"], [1, "Goes round it"]] }],
      panels: [["loss", "Lost"], ["order", "Order"], ["letter", "A packet"], ["size", "Cable"]],
      why(c, M) {
        if (c.dead && !c.round) return `The first router still sends ${c.two ? "half of the" : "all"} packets to a router that is down. ${c.again ? "They are sent again and again, and the picture takes **" + kMs(M.arrive) + "**." : "**" + kPct(M.bad) + "** of pictures have a gap."}`;
        if (M.gap > 1e-3) return `One packet in ${Math.round(1 / M.lost)} is lost, and a picture needs all ${c.cut}. So **${kPct(M.gap)}** of pictures have a gap. Small losses add up over many packets.`;
        if (M.bad > 1e-3) return `Nothing is lost, but the two ways are not equally long. In **${kPct(M.mixed)}** of pictures a later packet overtakes an earlier one, and without numbers nobody can tell.`;
        return `Every picture arrives complete, after **${kMs(M.arrive)}** on average. ${c.loss ? `${kPct(M.lost)} of packets had to be sent again, and only those.` : ""} Pushing it into the cable takes ${kMs(M.push)}, the way itself ${kMs(M.way)}.`;
      },
      goals: [
        { text: "Lose only **1%** of packets and still spoil more than a **third** of the pictures.", test: (c, M) => c.loss === 0.01 && M.gap > 0.33, win: "A picture needs every packet. Many small chances make a large one." },
        { text: "Make **every** picture readable, with 5% loss or more and both ways open.", test: (c, M) => c.loss >= 0.05 && c.two === 1 && M.bad < 1e-3, win: "Numbers put them in order. Sending again fills the gaps." },
        { text: "Break the **short way** and keep the picture under **60 ms**.", test: (c, M) => c.dead === 1 && c.cut >= 12 && M.bad < 1e-3 && M.arrive < 60, win: "The network found another way. Your program did not have to." }
      ]
    }
  };
}
