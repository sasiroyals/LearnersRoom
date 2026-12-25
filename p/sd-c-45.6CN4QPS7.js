import "./c.357AGG2H.js";
import {
  SD_LIVE,
  kBars,
  kDiff,
  kDots,
  kFail,
  kFailCard,
  kGrow,
  kKeep,
  kMs,
  kN,
  kP99,
  kPart,
  kPct,
  kPlay,
  kRow,
  kStats
} from "./c.ZRJI6443.js";
import {
  SD_CONCEPTS
} from "./c.FO75J3R7.js";
import "./c.MDPNK7B2.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.heavy.45.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "proxies": { "learn": { "idea": ["A **proxy** receives a request and makes it again on someone's behalf. Which side it serves is the difference that matters. A **forward proxy** is on the clients' side: clients are configured to send through it, and it reaches out to the internet for them. Companies use them to control and record outgoing traffic; websites see the proxy's address.", "A **reverse proxy** is on the servers' side: clients think it *is* the website. It terminates TLS, buffers slow clients so expensive app workers are freed in milliseconds, compresses, caches, rewrites headers, routes by path or host, and balances load with health checks. NGINX, Envoy and HAProxy are the usual software; cloud load balancers, API gateways and CDNs are managed reverse proxies.", "Because every request passes through it, a reverse proxy is also where you add rate limits, request size limits, authentication checks and logs, and it must itself be redundant (two or more instances, or a managed service) so it does not become the single point of failure."], "flow_title": "What a reverse proxy takes off the app", "flow": [{ "t": "HTTPS", "d": "decrypt once, at the edge" }, { "t": "Slow clients", "d": "buffer replies, free workers" }, { "t": "Caching and compression", "d": "answer repeats, shrink replies" }, { "t": "Routing and health", "d": "pick a healthy backend by path" }], "key": [{ "term": "Forward proxy", "means": "Acts for clients, sending their requests out to other servers. Hides the clients." }, { "term": "Reverse proxy", "means": "Acts for servers, receiving requests for them. Hides the servers." }, { "term": "TLS termination", "means": "Decrypting HTTPS at the proxy so backends receive plain HTTP (or re-encrypted)." }, { "term": "Response buffering", "means": "The proxy reads the whole reply from the backend quickly, then sends it to a slow client itself." }, { "term": "Upstream / backend", "means": "The servers a reverse proxy forwards to." }, { "term": "X-Forwarded-For", "means": "A header where proxies record the original client address, since the backend only sees the proxy's." }], "numbers": ["NGINX or Envoy handles **tens of thousands** of requests a second per core for simple proxying.", "A slow mobile client can take **seconds** to download a 100 KB reply; an app worker takes **tens of milliseconds** to produce it.", "Compression usually shrinks HTML, CSS and JSON by **70 to 90%**.", "A reverse proxy adds about **0.1 to 1 ms** per request."], "how_intro": "The three chapters on the left. Press Watch it to replay one.", "how": [{ "title": "Forward proxies serve clients", "text": ["Clients send everything through the forward proxy, which applies the organisation's rules, logs and caches, and fetches from the internet with its own address.", "Websites see the proxy, not the user, which is also why VPNs and privacy proxies hide a user's address."], "sim": "live" }, { "title": "Reverse proxies protect servers", "text": ["Terminating HTTPS, buffering slow clients and caching all move cheap, slow work off expensive app workers. With 50 workers and 2-second clients, an unbuffered app can serve about 25 requests a second; buffered, about 2,300.", "This is why NGINX in front of a Python or Ruby app server is the classic setup."], "sim": "live" }, { "title": "Routing and health checks", "text": ["One public address can front many services, chosen by path or host name, and the proxy skips backends that fail health checks.", "Load balancers and API gateways are reverse proxies focused on exactly this; they are covered in their own lessons."], "sim": "live" }], "choose": [{ "q": "A Python app with 32 workers serves mobile users and times out under modest load, while CPU is low. Most fixable cause?", "option": [{ "name": "Workers are held by slow clients; put a buffering reverse proxy in front", "grade": "Strong", "text": "The workers are waiting on downloads, not working. Buffering frees them in milliseconds.", "sim": "live" }, { "name": "Rewrite the app in a faster language", "grade": "Weak", "text": "CPU is low; the problem is waiting, not computing." }, { "name": "Add a forward proxy", "grade": "Weak", "text": "A forward proxy sits on the clients' side and does nothing for your servers." }] }, { "q": "A company must make sure staff laptops cannot upload files to unapproved storage sites. What do you use?", "option": [{ "name": "A reverse proxy in front of the company website", "grade": "Weak", "text": "That protects the company's servers, not the outbound traffic of its staff." }, { "name": "A forward proxy (secure web gateway) that all outbound web traffic must pass", "grade": "Strong", "text": "It sees and controls every outbound request, with a log.", "sim": "live" }] }], "tradeoffs": [{ "choice": "Where TLS ends", "pick": "at the reverse proxy, re-encrypting inside if required", "over": "on every app server", "why": "One place for certificates and modern TLS settings; app servers stay simple. Zero-trust setups add mTLS between proxy and backends." }, { "choice": "Caching at the proxy", "pick": "short TTLs for shared, public replies", "over": "caching personalised pages", "why": "Caching per-user pages at a shared proxy can show one user's data to another. Cache only what is the same for everyone, or vary the key correctly." }], "related": ["url-shortener", "rate-limiter"], "interview": { "intro": "Proxies appear in almost every diagram as the load balancer, gateway or CDN. Knowing why they exist lets you justify them in one sentence.", "when": ["At the entry point of any design: name the reverse proxy or load balancer and what it does (TLS, routing, health checks).", "When the app tier is slow but not CPU-bound: slow clients and buffering.", "When asked about corporate or privacy setups: forward proxies."], "say": [{ "weak": "We put NGINX in front.", "strong": "NGINX terminates TLS, buffers slow mobile clients so app workers are freed in milliseconds, compresses responses and routes /api to the app tier with health checks; we run two instances behind a cloud load balancer." }, { "weak": "A proxy hides things.", "strong": "A forward proxy acts for clients and hides them from servers; a reverse proxy acts for servers and hides them from clients. Load balancers, API gateways and CDNs are reverse proxies." }], "traps": ["Mixing up forward and reverse proxies.", "Caching personalised responses at a shared proxy.", "Forgetting that the backend sees the proxy's IP, so client IPs must come from X-Forwarded-For (and only be trusted from your own proxy)."] }, "check": [{ "q": "Which acts on behalf of servers?", "options": ["A forward proxy", "A reverse proxy", "A DNS resolver"], "answer": 1, "why": "Clients reach it as if it were the site; it forwards to the servers behind." }, { "q": "Why does response buffering raise how many requests an app server can take?", "options": ["It makes the code faster", "Workers hand the reply to the proxy and are free in milliseconds instead of waiting for slow clients", "It skips the database"], "answer": 1, "why": "The slow part, sending to the client, moves to the proxy." }, { "q": "A backend logs every request as coming from 10.0.0.5. Why?", "options": ["All users share one IP", "That is the reverse proxy's address; the real client address is in X-Forwarded-For", "The logs are broken"], "answer": 1, "why": "The backend's TCP connection is from the proxy." }, { "q": "Which of these is a reverse proxy?", "options": ["A CDN edge", "A browser", "A company's outbound web filter"], "answer": 0, "why": "A CDN receives requests on behalf of the origin servers." }] }, "sim": [{ "id": "live", "title": "Proxies, live", "live": "proxies", "intro": "A museum has one web server with 16 places, and each visitor needs one of them until the page has been sent. Visitors use phones, and phones are slow. The server never gets faster in this chapter. A door in front takes work away from it, piece by piece.", "outro": "You put a door in front of one server and gave it the encryption, the waiting, the files and the choice of the way. Then you broke the door. Now run the museum yourself.", "step": [{ "from": "staff", "to": "fwd", "msg": "One server", "kind": "how it works", "t": "The server does everything itself", "say": "It opens the encrypted letter, builds the page, sends it, and hands out four pictures. While it sends, the place stays taken. Building takes 10 ms. Sending to a phone takes 120.", "idea": "Most of the time it is only waiting for the phone.", "panel": "time" }, { "from": "staff", "to": "fwd", "msg": "More visitors", "kind": "problem", "t": "All places are taken", "say": "Now 65 visitors a second. The processor is nearly idle, but all 16 places are held by phones that slowly take their data. New visitors wait in a line that grows.", "idea": "A server can be full without doing much.", "set": { "rps": 65 }, "panel": "room" }, { "from": "staff", "to": "fwd", "msg": "A door", "kind": "solution", "t": "Put a door in front", "say": "A **reverse proxy** now stands between the visitors and the server. They know only its address. It takes over the encryption. That alone helps little: the server still waits for each phone.", "idea": "Visitors talk to the door, not to the server.", "set": { "door": 1 }, "panel": "jobs" }, { "from": "staff", "to": "fwd", "msg": "Waiting", "kind": "solution", "t": "Let the door do the waiting", "say": "The server hands over the whole answer in 1 ms and is free again. The door keeps it and feeds the slow phone. It is built to hold thousands of open lines at once.", "idea": "Move the waiting to somebody who is good at it.", "set": { "buf": 1 }, "panel": "time" }, { "from": "staff", "to": "fwd", "msg": "Files", "kind": "improvement", "t": "The door can hand out files too", "say": "Pictures are the same for everybody, so the server need not see those requests at all. The door has them. Now 500 visitors a second are easy.", "idea": "What never changes does not need the server.", "set": { "files": 1, "rps": 500 }, "panel": "jobs" }, { "from": "staff", "to": "fwd", "msg": "Two services", "kind": "solution", "t": "One address, two servers", "say": "Tickets move to a server of their own. Visitors notice nothing: same address, same lock in the browser. The door looks at the path, and /tickets goes to the other one.", "idea": "Behind a door you can rebuild the house.", "set": { "two": 1 }, "panel": "path" }, { "from": "staff", "to": "fwd", "msg": "Two kinds", "kind": "insight", "t": "Who is behind it?", "say": "A **forward** proxy is the mirror image. It stands in front of people, for example in an office, and asks the internet for them. And one trap: the server now sees only the door's address. The real one is in a header.", "idea": "In front of servers: reverse. In front of people: forward.", "panel": "who" }, { "from": "staff", "to": "fwd", "msg": "The door breaks", "kind": "problem", "t": "Everybody comes through here", "say": "The door stops. Both servers are healthy and have nothing to do, because nobody can reach them. One part in front of everything is one part that can stop everything.", "idea": "Who stands in front of all must not stand alone.", "set": { "down": 1 }, "panel": "broke" }, { "from": "staff", "to": "fwd", "msg": "Two doors", "kind": "solution", "t": "A second one next to it", "say": "There are two doors now. One is still broken, and the other takes everybody. A door keeps nothing important, so it is easy to have more of them.", "idea": "Two doors, no single point that stops it all.", "set": { "doors": 2 }, "panel": "broke" }, { "from": "staff", "to": "fwd", "msg": "The whole design", "kind": "complete design", "t": "What a front door is for", "say": "Two doors take encryption, slow phones, files and the choice of the way. The two servers behind them only do what is their own work.", "idea": "A load balancer, a CDN and an API gateway are all such doors.", "set": { "down": 0 }, "panel": "sum" }] }], "play": { "intro": "Users reach the reverse proxy, which caches some replies and balances the rest across two app servers.", "rps": 1500, "flow": [{ "name": "Pages via server A", "share": 0.5, "path": ["user", "rev", "app1"] }, { "name": "Pages via server B", "share": 0.5, "path": ["user", "rev", "app2"] }], "node": [{ "id": "rev", "cap": 4e4 }, { "id": "app1", "cap": 1500 }, { "id": "app2", "cap": 1500 }], "goal": [{ "text": "Push traffic until **App server A** passes 100%.", "overload": "app1", "hold": 2, "win": "The proxy handles far more than the app servers; add app servers behind it as traffic grows." }, { "text": "Serve **12,000** requests a second with p95 under **100 ms** and under **1%** errors.", "rps": 12e3, "p95": 100, "err": 1 }, { "text": "At **2,000** a second, **kill a server** and keep errors under **1%**.", "rps": 2e3, "killed": true, "err": 1 }] } } });

// src/js/14-proxies.js
{
  let run = function(c, n, seed, keep = true) {
    let A = {}, T = {}, W = {};
    return kPlay({
      n,
      rate: c.rps,
      seed,
      keep,
      look: 4,
      setup(s) {
        A = s.st("app", PLACES);
        T = s.st("tick", PLACES);
        W = s.st("door", 1e6);
      },
      *make(r, s) {
        const f = c.door ? "door" : "u", tick = c.two && s.R() < SHARE, id = tick ? "tick" : "app", S = tick ? T : A;
        yield ["go", "u", c.door ? "door" : "app", RTT / 2];
        if (c.door && c.down >= c.doors) {
          r.bad = 1;
          yield ["back", "u", "door", RTT / 2, "fail"];
          return;
        }
        if (c.door) {
          yield ["in", W, TLS, "u"];
          yield ["go", "door", id, HOP / 2];
        }
        const answer = function* (P, pid, ms, send, cls) {
          yield ["take", P, f];
          const t = s.t;
          yield ms;
          if (!c.buf) {
            yield ["back", f, pid, send, cls];
            s.free(P);
            if (c.door) yield ["back", "u", "door", RTT / 2, cls];
          } else {
            yield ["back", "door", pid, HOP, cls];
            s.free(P);
            yield ["back", "u", "door", send + RTT / 2, cls];
          }
          P.work += s.t - t;
        };
        yield* answer(S, id, (c.door ? 0 : TLS) + s.exp(PAGE), SEND, "res");
        r.page = s.t - r.t0;
        yield ["all", Array.from({ length: FILES }, function* () {
          yield ["go", "u", c.door ? "door" : "app", RTT / 2, "row"];
          if (c.files) {
            yield ["in", W, 0.2, "u", "row"];
            yield ["back", "u", "door", FSEND + RTT / 2, "up"];
            return;
          }
          if (c.door) yield ["go", "door", "app", HOP / 2, "row"];
          yield* answer(A, "app", FILE, FSEND, "up");
        })];
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", "Visitors", 0, 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c), x = c.door ? 6.4 : 4;
    if (c.door) {
      N.push(kPart("door", "gateway", tight ? "Proxy" : c.doors > 1 ? "Reverse proxies ×" + c.doors : "Reverse proxy", 3, 0, { n: c.doors, down: c.down, state: M.dead ? "dead" : "ok", tag: M.dead ? "Down" : tight ? "" : c.files ? "keeps the files" : c.buf ? "does the sending" : "opens the letters" }));
      E.push(["u", "door"], ["door", "app"]);
    } else E.push(["u", "app"]);
    N.push(kPart("app", "app", tight ? "Museum" : "Museum server", x + (c.two ? 0.5 : 0), c.two ? -2.3 : 0, look(M.busy)));
    if (c.two) {
      N.push(kPart("tick", "app", tight ? "Tickets" : "Ticket server", x + 0.9, 1.9, look(M.tick)));
      E.push(["door", "tick"]);
    }
    return { nodes: N, edges: E };
  };
  const RTT = 40, PLACES = 16, TLS = 3, PAGE = 10, SEND = 120, FILES = 4, FILE = 1, FSEND = 40, HOP = 1, DOOR = 8e3, TICKET = 0.3, SHARE = 0.3;
  const base = { rps: 10, door: 0, buf: 0, files: 0, two: 0, doors: 1, down: 0 };
  const hold = (c) => (c.door ? 0 : TLS) + PAGE + (c.buf ? HOP : SEND) + (c.files ? 0 : FILES * (FILE + (c.buf ? HOP : FSEND)));
  const solve = kKeep((c) => {
    const page = (c.door ? 0 : TLS) + PAGE + (c.buf ? HOP : SEND), files = hold(c) - page, one = page * (c.two ? 1 - SHARE : 1) + files, dead = c.door && c.down >= c.doors, cap = PLACES * 1e3 / one, busy = dead ? 0 : c.rps / cap, o = { cap, busy, hold: hold(c), tick: c.two ? c.rps * SHARE * page / PLACES / 1e3 : 0, doorBusy: c.door && !dead ? c.rps * (1 + FILES) / (DOOR * (c.doors - c.down)) : 0, dead };
    if (busy >= 1) return Object.assign(o, { stuck: true, out: cap, bad: 0 });
    return Object.assign(kStats(run(c, 14e3, 7, false), c.rps), o);
  });
  const look = (b) => ({ state: b >= 1 ? "over" : b >= 0.9 ? "hot" : b >= 0.7 ? "warm" : "ok", tag: b >= 1 ? "All places taken" : Math.round(b * 100) + "% taken" });
  const like = (c, o) => Object.assign({}, c, o);
  const PANELS = {
    time: (c) => ["What keeps a place busy", kBars([["Encryption", c.door ? 0 : TLS], ["Building it", PAGE], ["Sending it", c.buf ? HOP : SEND], ["Four files", c.files ? 0 : FILES * (FILE + (c.buf ? HOP : FSEND))]].map(([t, v]) => [t, v, v ? kMs(v) : "the door", v > 50 ? "bad" : v ? "" : "good"])) + kRow("One visitor", kMs(hold(c)))],
    room: (c, M) => ["How many fit?", kRow("Places", PLACES) + kRow("One visitor holds one for", kMs(M.hold)) + (M.stuck ? kGrow(c.rps, M.out) : kRow("So it can serve", kN(M.cap) + "/s", "good") + kRow("Places taken", kPct(M.busy)))],
    jobs: (c) => {
      const S = [["On its own", { door: 0, buf: 0, files: 0, two: 0 }], ["+ encryption", { door: 1, buf: 0, files: 0, two: 0 }], ["+ sending", { door: 1, buf: 1, files: 0, two: 0 }], ["+ files", { door: 1, buf: 1, files: 1, two: 0 }], ["+ tickets apart", { door: 1, buf: 1, files: 1, two: 1 }]];
      return ["The museum server can serve", kBars(S.map(([t, o]) => {
        const v = solve(like(c, Object.assign({ down: 0, rps: 10 }, o))).cap;
        return [t, v, kN(v) + "/s", "", Object.keys(o).every((k) => c[k] === o[k])];
      }))];
    },
    path: (c, M) => ["One address, by its path", kRow("/", "museum server") + kRow("/tickets", c.two ? "ticket server" : "museum server") + kRow("/images", c.files ? "the door itself" : "museum server") + kRow("Seen from outside", "one address", "good") + kRow("Museum · tickets", kPct(M.busy) + " · " + kPct(M.tick))],
    who: () => ["Whom does it stand for?", kRow("Reverse proxy", "the servers") + kRow("Forward proxy", "the people") + kRow("The server sees", "the door, 10.0.0.5", "bad") + kRow("Real visitor", "X-Forwarded-For", "good")],
    broke: (c, M) => ["When a door breaks", kRow("Doors that work", `${c.doors - c.down} of ${c.doors}`, M.dead ? "bad" : "") + kRow("Museum server", "works", "good") + kRow("Visitors who see an error", kPct(M.bad), M.bad ? "bad" : "good") + kRow("Each door is busy", M.dead ? "–" : kPct(M.doorBusy))],
    sum: (c, M) => ["The whole design", kRow("Doors", c.doors) + kRow("Encryption, sending, files", "the door") + kRow("Museum server can serve", kN(M.cap) + "/s", "good") + kRow("It is busy", kPct(M.busy)) + kRow("Half are served in", kMs(M.p50))]
  };
  SD_LIVE.proxies = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    legend: [["up", "a file"], ["fail", "failed"]],
    slow: 14,
    cards: (c, M) => [{ k: "p50", t: "Page and files after", v: M.stuck || M.bad > 0.5 ? NaN : M.p50, fmt: (v) => isFinite(v) ? kMs(v) : M.stuck ? "no limit" : "–", tone: M.stuck ? "bad" : "" }, { k: "hold", t: "A place is held for", v: M.hold, fmt: kMs, tone: M.hold > 100 ? "warm" : "good" }, { k: "busy", t: "Places taken", v: M.busy, fmt: kPct, tone: M.busy >= 0.9 ? "bad" : M.busy >= 0.7 ? "warm" : "good" }, kFailCard(M.bad)],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Visitors", (v) => kN(v) + "/s"], ["door", "A door in front", (v) => v ? "yes" : "no"], ["buf", "Slow sending", (v) => v ? "the door" : "the server"], ["files", "Files", (v) => v ? "the door" : "the server"], ["two", "Tickets", (v) => v ? "own server" : "same server"], [(c) => c.door ? c.doors - c.down : null, "Doors that work"]], [["The server can serve", (M) => M.cap, (v) => kN(v) + "/s"], ["A place is held for", (M) => M.hold, kMs, true], ["Places taken", (M) => M.busy, kPct, true], kP99, kFail]),
    operate: {
      start: { rps: 45 },
      rps: [10, 1200],
      rate: "Visitors",
      counts: [{ k: "doors", t: "Doors", unit: "door", most: 3, down: "down", when: (S) => S.door }],
      panels: [["jobs", "Step by step"], ["time", "One place"], ["broke", "Breaking"]],
      segs: [{ k: "door", t: "A proxy in front", o: [[0, "No"], [1, "Yes"]] }, { k: "buf", t: "The slow sending", when: (S) => S.door, o: [[0, "The server"], [1, "The door"]] }, { k: "files", t: "The files", when: (S) => S.door, o: [[0, "The server"], [1, "The door"]] }, { k: "two", t: "Tickets", when: (S) => S.door, o: [[0, "Same server"], [1, "Own server"]] }],
      why(c, M) {
        if (M.dead) return "The museum server works and has nothing to do. Every visitor comes through the door, and **no door works**.";
        const slow = !c.buf ? ` Of the ${kMs(M.hold)} a place is held, only ${PAGE} are for building the page. The rest is mostly waiting for a phone to take its data.` : "";
        if (M.stuck) return `${PLACES} places, each held for ${kMs(M.hold)}, are enough for **${kN(M.cap)}** visitors a second. ${kN(c.rps)} arrive.${slow}`;
        return `The museum server can serve **${kN(M.cap)}** visitors a second and is **${kPct(M.busy)}** taken.${slow}${c.buf ? " The door keeps the answer and waits for the phone. Waiting costs it almost nothing." : ""}`;
      },
      goals: [
        { text: "Serve **45** a second with a door that does the sending.", test: (c, M) => c.rps >= 45 && c.buf === 1 && !M.stuck, win: "The same server, the same places. Only the waiting has moved." },
        { text: "Get to **1,000** a second.", test: (c, M) => c.rps >= 1e3 && !M.stuck && M.bad < 1e-3, win: "The server now does only what nobody else can do." },
        { text: "Break the **only** door.", test: (c, M) => !!M.dead, win: "What everybody passes through can stop everybody." },
        { text: "Break a door and lose **nobody**.", test: (c, M) => c.door === 1 && c.down > 0 && !M.stuck && M.bad < 1e-3, win: "Two doors, and nobody notices when one is gone." }
      ]
    }
  };
}
