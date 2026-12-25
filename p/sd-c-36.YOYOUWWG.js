import {
  SD_LIVE,
  kBars,
  kBusyCard,
  kBusyOut,
  kCards,
  kDiff,
  kDots,
  kFail,
  kFailCard,
  kGrow,
  kKeep,
  kLoad,
  kMs,
  kN,
  kP99,
  kPart,
  kPct,
  kPlay,
  kRow,
  kStats
} from "./c.YVSSJZ5F.js";
import "./c.ZXCOIMIP.js";
import {
  SD_CONCEPTS
} from "./c.FO75J3R7.js";
import "./c.SYNBFMHN.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.heavy.36.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "load-balancing": { "learn": { "idea": ["A single server has a limit: so much CPU, so much memory, so many requests a second. It is also a single point of failure: if it crashes, the site is gone.", "The answer is to run several identical copies and put a **load balancer** in front of them. Users talk only to the load balancer's address. It hands each request to one copy, and stops using any copy that fails its **health checks**. To handle more traffic, you add copies.", "This only works if the copies are interchangeable, which means **stateless**: no user's data lives only in one server's memory. Logins, carts and uploads go to shared stores such as Redis, a database or object storage."], "flow_title": "What a load balancer does", "flow": [{ "t": "One address", "d": "users only ever see the load balancer" }, { "t": "Pick a server", "d": "round robin, least connections or a hash" }, { "t": "Check health", "d": "drop servers that stop answering" }, { "t": "Scale out", "d": "add copies when traffic grows" }], "key": [{ "term": "Round robin", "means": "Give requests to the servers in turn: A, B, C, A, B, C." }, { "term": "Least connections", "means": "Give the request to the server with the fewest requests open right now." }, { "term": "Hashing", "means": "Pick the server from a hash of something in the request, such as the user ID, so the same user always lands on the same server." }, { "term": "Health check", "means": "A tiny request the load balancer sends every few seconds to see if a server is alive." }, { "term": "Stateless server", "means": "Keeps nothing about users between requests, so any copy can serve anyone." }, { "term": "Sticky session", "means": "Sending one user to the same server every time. A workaround for servers that are not stateless." }, { "term": "Connection draining", "means": "Taking a server out of rotation for new requests while letting its open requests finish, up to a deadline, before it stops." }, { "term": "Layer 4 and layer 7", "means": "A layer 4 balancer only sees connections (fast, simple); a layer 7 balancer reads HTTP, so it can route by path, such as `/api` to one group of servers." }], "numbers": ["A typical app server handles about **1,000 to 10,000** simple requests a second.", "A managed load balancer handles **hundreds of thousands** of requests a second and adds about **1 ms**.", "Health checks usually run every **5 to 30 seconds**; a server is dropped after **2 or 3** misses in a row.", "Plan for **N + 1**: enough servers that losing one still leaves enough capacity."], "how_intro": "The six chapters on the left, explained. Press Watch it to replay one.", "how": [{ "title": "Taking turns", "text": ["Round robin deals requests out in order. It needs no information about the servers and works well when every request costs about the same.", "Weighted round robin gives a bigger server a bigger share."], "sim": "live" }, { "title": "Picking the least busy", "text": ["Least connections sends each request to the server with the fewest open requests. It handles a mix of quick and slow requests, such as uploads, much better.", "A cheap trick that works almost as well: pick two servers at random and use the less busy one."], "sim": "live" }, { "title": "Health checks hide failures", "text": ["The load balancer asks each server `are you alive?` every few seconds. After a few misses it stops sending traffic there; after a few passes it adds the server back.", "This is also how you update servers without downtime: take one out, update it, put it back, then the next."], "sim": "live" }, { "title": "Layer 4 or layer 7", "text": ["A layer 4 balancer routes connections by address and port without reading them. It is very fast, works for any protocol, and can pass encrypted traffic straight through, but it balances connections, not requests: one long-lived connection always lands on the same server.", "A layer 7 balancer terminates HTTPS and reads each request, so it can route by path or header, retry, add headers and spread the requests of one connection. It costs CPU and holds the certificates. Web apps usually use layer 7; databases and non-HTTP traffic use layer 4."], "sim": "layers" }, { "title": "Draining connections for safe deploys", "text": ["To restart a server, deregister it first. The load balancer stops sending new requests but lets the open ones finish, up to a draining deadline (often 30 to 300 seconds).", "Then restart it, wait for its readiness check to pass, and move on to the next server. With spare capacity on the others, users never see the deploy."], "sim": "live" }, { "title": "Stateless servers make it work", "text": ["If a login lived only in Server A's memory, Asha would be logged out every time she landed on B or C. Keeping sessions in a shared store fixes this.", "Sticky sessions (always sending Asha to A) also work, but if A dies she loses her session, and load gets uneven."], "sim": "live" }], "choose": [{ "q": "Your servers keep users' shopping carts in their own memory. Users complain that carts randomly empty. What is the best fix?", "option": [{ "name": "Sticky sessions: always send each user to the same server", "grade": "Good", "text": "It stops the random emptying, and needs no code change. But when that server restarts, every cart on it is lost, and busy users can overload one server." }, { "name": "Move carts to a shared store such as Redis, and keep servers stateless", "grade": "Strong", "text": "Any server can now serve any user, servers can restart freely, and adding servers is trivial.", "sim": "live" }, { "name": "Use one bigger server instead", "grade": "Weak", "text": "The carts stop moving, but you are back to one machine that limits growth and takes the whole site down when it fails." }] }, { "q": "Most requests take 5 ms, but some are video uploads that take 30 seconds. Which balancing rule?", "option": [{ "name": "Round robin", "grade": "Weak", "text": "Round robin ignores how busy a server is, so a server can be handed new requests while it is stuck with several uploads." }, { "name": "Least connections", "grade": "Strong", "text": "It sees which servers are tied up with long uploads and sends new requests elsewhere.", "sim": "live" }, { "name": "Random", "grade": "Good", "text": "Fine on average, and simple, but it can still pile work on a busy server by chance. Picking the better of two random servers fixes most of that." }] }], "tradeoffs": [{ "choice": "Where user state lives", "pick": "a shared store, with stateless servers", "over": "each server's own memory with sticky sessions", "why": "Servers become disposable and easy to add. The cost is one fast network call per request to read the session." }, { "choice": "How many servers", "pick": "N + 1, with one spare", "over": "exactly enough for today's peak", "why": "Losing a server, or updating one, should never overload the rest. The cost is one idle server's worth of money." }], "related": ["url-shortener", "chat", "ticket-booking"], "interview": { "intro": "A load balancer in front of stateless servers is part of almost every diagram. Draw it early, say one sentence about it, and spend your time on the harder parts.", "when": ["As soon as you draw the app servers: put a load balancer in front and say they are stateless.", "When asked how the design survives a server crash: health checks plus N + 1 servers.", "When the service keeps long connections (chat, WebSockets): the balancer must spread connections, not requests, and users must reconnect when a server goes."], "say": [{ "weak": "We add a load balancer to handle traffic.", "strong": "The API servers are stateless behind an L7 load balancer using least connections, with health checks every 10 seconds and one spare server, so a crash or a deploy never drops capacity below peak." }, { "weak": "We use sticky sessions.", "strong": "I would keep sessions in Redis rather than use sticky sessions, so any server can take any request and losing a server does not log anyone out." }], "traps": ["Keeping user state in a server's memory and then adding more servers.", "Forgetting the load balancer itself can fail: managed ones run as several machines, and you can run two of your own.", "Sizing for exactly the peak, so that one server failing overloads the rest."] }, "check": [{ "q": "What does a load balancer do when a server fails its health checks?", "options": ["Restarts the server", "Stops sending it requests until it passes again", "Sends users an error"], "answer": 1, "why": "It quietly takes the server out of the list, so users never notice." }, { "q": "Why should servers behind a load balancer be stateless?", "options": ["So any server can handle any user's request", "Because stateless servers are faster", "Load balancers cannot talk to stateful servers"], "answer": 0, "why": "If a user's data lives in one server's memory, landing on another server breaks things." }, { "q": "Requests vary a lot in how long they take. Which rule spreads the load best?", "options": ["Round robin", "Least connections", "Always the first server"], "answer": 1, "why": "Least connections looks at how busy each server is right now." }, { "q": "You need 4 servers to handle the peak. How many should you run?", "options": ["4", "At least 5", "2"], "answer": 1, "why": "N + 1: if one fails or is being updated, the other four still cover the peak." }, { "q": "What is a sticky session?", "options": ["A session that never expires", "Sending the same user to the same server every time", "A session stored in a database"], "answer": 1, "why": "It is a workaround for servers that keep state. A shared session store is usually better." }, { "q": "A mobile app sends all its requests over one long-lived HTTP/2 connection. Which balancer spreads those requests over several servers?", "options": ["A layer 4 balancer", "A layer 7 balancer", "Either; they behave the same"], "answer": 1, "why": "Layer 4 pins the whole connection to one server. Layer 7 reads each request and can send each to a different server." }, { "q": "During a rolling deploy, what does connection draining protect?", "options": ["The database from too many writes", "Requests already running on the server being restarted", "The load balancer's certificates"], "answer": 1, "why": "The server gets no new work but its open requests may finish before it stops, so none are cut off mid-way." }] }, "sim": [{ "id": "live", "title": "Load balancing, live", "live": "load-balancing", "intro": "Ridgeline is an app where hikers share trail notes and photos. It starts on one server. Follow it as it grows, breaks and recovers. Everything on the board is a running model: press Next step and watch who gets each request.", "outro": "You put servers behind one address, chose a rule that sees who is busy, lost a server without losing requests, and freed the logins from one machine. Now operate the same system yourself.", "step": [{ "from": "client", "to": "a", "msg": "One server", "kind": "how it works", "t": "One server answers everyone", "say": "Hikers send requests straight to the only server. It has **four workers**, each busy for about 20 ms a request, so there is plenty of room.", "idea": "One server is the right start. It is also the only thing that can break.", "set": { "rps": 60 } }, { "from": "client", "to": "a", "msg": "Summer", "kind": "problem", "t": "Summer arrives and one is not enough", "say": "Now 230 requests a second arrive. Four workers can finish 200. The rest stand in a line that grows every second, and nothing on this server can make it shorter.", "idea": "A bigger machine only moves the limit. You still have just one.", "set": { "rps": 230 }, "panel": "grow" }, { "from": "client", "to": "lb", "msg": "Three servers", "kind": "solution", "t": "One address, three servers", "say": "A **load balancer** takes the address hikers use and hands requests to three equal servers **in turn**: one, two, three, one. The line is gone and no hiker had to change anything.", "idea": "Users talk to one address. Behind it you can add servers whenever you need.", "set": { "n": 3 }, "panel": "share" }, { "from": "client", "to": "lb", "msg": "Photo uploads", "kind": "problem", "t": "Equal turns, unequal work", "say": "Hikers start to upload photos. One request in 20 now takes 400 ms instead of 20. Everyone still gets equal turns, but a server that drew two uploads makes quick requests wait behind them, even while another server has free workers.", "idea": "Sharing requests equally is not the same as sharing work equally.", "set": { "up": 1 }, "panel": "rules" }, { "from": "client", "to": "lb", "msg": "Least busy", "kind": "solution", "t": "Ask who is least busy", "say": "The balancer now counts the open requests on each server and picks the one with the **fewest**. Quick requests go around the server that is stuck with photos. Same servers, same traffic, a much shorter wait.", "idea": "Least busy costs one counter per server and beats taking turns whenever requests differ.", "set": { "pol": "least" }, "panel": "rules" }, { "from": "client", "to": "lb", "msg": "A crash", "kind": "problem", "t": "A dead server looks free", "say": "App 3 crashes. It refuses every request at once, so its count of open requests stays at zero, and the balancer keeps choosing it. One dead server out of three now fails far more than a third of the requests.", "idea": "Fast failure looks like good service, unless something checks.", "set": { "down": 1, "seen": 0 }, "panel": "share" }, { "from": "client", "to": "lb", "msg": "Health checks", "kind": "impact", "t": "Health checks find it, but two are too few", "say": "The balancer asks every server **are you alive?** every few seconds, and after a few misses takes App 3 out. Nothing is refused any more. But the two that are left cannot carry the work of three.", "idea": "A health check hides the failure. It does not replace the capacity.", "set": { "seen": 1 }, "panel": "spare" }, { "from": "client", "to": "lb", "msg": "Spare servers", "kind": "solution", "t": "Keep room for one to break", "say": "With five servers instead of three, App 5 can stay dead and the other four still have free workers. Nobody has to wake up at night.", "idea": "Plan for N + 1: enough servers that losing one is boring.", "set": { "n": 5 }, "panel": "spare" }, { "from": "client", "to": "lb", "msg": "Logins", "kind": "problem", "t": "Only one server knows you", "say": "Hikers can now log in, and each server keeps its own logins in memory. The next request usually lands on **another** server, which has never seen that hiker and asks them to log in again.", "idea": "Servers can share work only if any of them can do it.", "set": { "down": 0, "n": 4, "login": "mem" }, "panel": "login" }, { "from": "client", "to": "lb", "msg": "Shared logins", "kind": "solution", "t": "Move what they must remember", "say": "Logins move to one small **shared store** that every server asks. It takes about a millisecond. Now any server can answer any hiker, and servers can come and go.", "idea": "Keep servers stateless: what must be remembered lives somewhere they all can reach.", "set": { "login": "store" }, "panel": "login" }, { "from": "client", "to": "lb", "msg": "An update", "kind": "trade-off", "t": "Update without cutting anyone off", "say": "App 1 needs a new version. The balancer stops giving it **new** requests and lets it finish the ones it has. That is called draining. The other three are busier for a minute, which is the price of losing nothing.", "idea": "To take a server away politely, stop feeding it first.", "set": { "drain": 1 }, "panel": "drain" }, { "from": "client", "to": "lb", "msg": "The whole design", "kind": "complete design", "t": "The design that carries the summer", "say": "Follow one request: one address, the least busy healthy server, the shared logins, and back. Six servers carry almost twice the traffic, and any one of them can break or be updated without a hiker noticing.", "idea": "One address, a rule that sees the work, health checks, spare servers and nothing remembered in one place.", "set": { "drain": 0, "n": 6, "rps": 400 }, "panel": "sum" }] }, { "id": "layers", "title": "Layer 4 or layer 7", "intro": "Two kinds of load balancer. A **layer 4** one sees only connections: addresses and ports. A **layer 7** one ends the HTTPS connection and reads each HTTP request, so it can route by path, header or cookie.", "outro": "The layer 4 balancer chose a server once per connection and never looked inside. The layer 7 balancer read every request, so it could send uploads to Server C and spread one connection's requests across servers, at the cost of decrypting and parsing everything.", "data": { "lb": "mode: layer 4" }, "stats": { "Requests seen by the balancer": "0", "Routed by path": "no" }, "step": [{ "from": "client", "to": "lb", "msg": "TCP connect :443", "talk": "New connection, port 443.", "say": "A **layer 4** balancer sees a new TCP connection: source and destination addresses and ports. The bytes inside are encrypted and it does not try to read them." }, { "from": "lb", "to": "a", "msg": "whole connection → A", "talk": "This connection is Server A's.", "say": "It picks a server per **connection** and passes the packets through. Very fast, and it works for any protocol: HTTP, gRPC, database traffic, games.", "stats": { "Requests seen by the balancer": "0" } }, { "from": "client", "to": "lb", "msg": "100 requests, same connection", "talk": "My app keeps one connection open and sends everything on it.", "say": "A phone keeps one HTTP/2 connection open and sends 100 requests on it.", "ask": { "q": "With a layer 4 balancer, where do those 100 requests go?", "options": ["Spread over A, B and C", "All to Server A, because the connection is pinned to A"], "answer": 1, "why": "Layer 4 balances connections, not requests. Long-lived connections can leave one server much busier than the others." } }, { "from": "lb", "to": "a", "msg": "all 100 → A", "talk": "Same connection, so A again.", "say": "Server A gets all of them. With many long-lived connections, load can end up very uneven.", "data": { "a": "100 requests", "b": "0", "c": "0" } }, { "from": "client", "to": "lb", "msg": "POST /upload (HTTPS)", "talk": "Here comes a 200 MB video.", "say": "Now a **layer 7** balancer. It holds the certificate, decrypts the request and reads `POST /upload`.", "data": { "lb": "mode: layer 7" }, "stats": { "Requests seen by the balancer": "1" } }, { "from": "lb", "to": "c", "msg": "/upload → C", "talk": "Uploads go to the upload server.", "say": "A rule sends `/upload` to Server C, kept for slow uploads, so they never hold up quick API calls.", "stats": { "Routed by path": "yes" } }, { "from": "client", "to": "lb", "msg": "GET /api/orders × 2", "talk": "Two quick API calls.", "say": "Two API requests on the same connection.", "ask": { "q": "What can the layer 7 balancer do that layer 4 could not?", "options": ["Nothing, it is just slower", "Send each request to a different server and route by path, because it reads every request"], "answer": 1, "why": "Layer 7 works per request: path rules, header and cookie rules, retries, and even spreading of one connection's requests." } }, { "from": "lb", "to": "b", "msg": "request 2 → B", "talk": "First to A, second to B.", "say": "The requests from one connection are spread over A and B. The price: decrypting and parsing every request costs CPU and about a millisecond.", "data": { "a": "1 request", "b": "1 request" } }] }], "play": { "intro": "Users reach one load balancer, which shares requests across three servers that keep logins in a shared session store.", "rps": 3e3, "flow": [{ "name": "To server A", "share": 0.34, "path": ["client", "lb", "a", "sess"] }, { "name": "To server B", "share": 0.33, "path": ["client", "lb", "b", "sess"] }, { "name": "To server C", "share": 0.33, "path": ["client", "lb", "c", "sess"] }], "node": [{ "id": "lb", "cap": 5e4 }, { "id": "a", "cap": 2e3 }, { "id": "b", "cap": 2e3 }, { "id": "c", "cap": 2e3 }, { "id": "sess", "cap": 8e4 }], "goal": [{ "text": "Push traffic until **Server A** goes past 100%.", "overload": "a", "hold": 2, "win": "The load balancer shares evenly, so all servers fill up together. That is when you add more." }, { "text": "Serve **15,000** requests a second with p95 under **120 ms** and under **1%** errors.", "rps": 15e3, "p95": 120, "err": 1 }, { "text": "At **4,000** a second, **kill a server** and keep errors under **1%**.", "rps": 4e3, "killed": true, "err": 1, "win": "Spare capacity means one dead server does not hurt anyone." }] } } });

// src/js/14-load-balancing.js
{
  let run = function(c, n, seed, keep = true) {
    const S = [], lb = c.n > 1;
    let turn = -1, store;
    return kPlay({
      n,
      rate: c.rps,
      seed,
      keep,
      setup(s) {
        for (let i = 0; i < c.n; i++) S.push(s.st("s" + i, WORKERS));
        store = s.st("login", 64);
      },
      *make(r, s) {
        const big = c.up && s.R() < UP_SHARE, ms = s.exp(big ? UPLOAD : QUICK), cls = big ? "up" : "req";
        if (!lb) {
          yield ["go", "u", "s0", RTT / 2, cls];
          if (dead(c, 0)) {
            r.bad = 1;
            yield ["back", "u", "s0", RTT / 2, "fail"];
            return;
          }
          yield ["in", S[0], ms, "u", cls];
          yield ["back", "u", "s0", RTT / 2];
          return;
        }
        yield ["go", "u", "lb", RTT / 2, cls];
        const list = S.filter((_, i2) => !(c.seen && dead(c, i2)) && !(c.drain && i2 === 0 && s.t > 1100)), open = (x2) => x2.busy + x2.q.length;
        if (!list.length) {
          r.bad = 1;
          yield ["back", "u", "lb", RTT / 2, "fail"];
          return;
        }
        let x;
        const any = () => list[Math.floor(s.R() * list.length)];
        if (c.pol === "rr") x = list[++turn % list.length];
        else if (c.pol === "rand") x = any();
        else if (c.pol === "two") {
          const a = any(), b = any();
          x = open(b) < open(a) ? b : a;
        } else {
          const o = Math.floor(s.R() * list.length);
          x = list[o];
          for (let j = 1; j < list.length; j++) {
            const y = list[(o + j) % list.length];
            if (open(y) < open(x)) x = y;
          }
        }
        const i = S.indexOf(x);
        r.srv = i;
        if (dead(c, i)) {
          r.bad = 1;
          yield ["go", "lb", x.id, 3, cls];
          yield ["back", "lb", x.id, 2.4, "fail"];
          yield ["back", "u", "lb", RTT / 2 - 2.4, "fail"];
          return;
        }
        const lost = c.login === "mem" && Math.floor(s.R() * c.n) !== i;
        if (lost) {
          r.bad = 1;
          yield ["in", x, 1, "lb", cls];
          yield ["back", "lb", x.id, 2.4, "fail"];
          yield ["back", "u", "lb", RTT / 2 - 2.4, "fail"];
          return;
        }
        if (c.login === "store") {
          yield ["go", x.id, "login", LOGIN / 2, "ask"];
          yield ["in", store, 0.1, null];
          yield ["back", x.id, "login", LOGIN / 2, "res"];
        }
        yield ["in", x, ms, "lb", cls];
        yield ["back", "lb", x.id, 2.4];
        yield ["back", "u", "lb", RTT / 2 - 2.4];
      }
    });
  }, scene = function(c, tight) {
    const u = kPart("u", "client", tight ? "Hikers" : "Hikers on the trail", 0, 0);
    if (c.off) return { nodes: [u], edges: [] };
    const M = solve(c), N = [u], E = [];
    if (c.n === 1) {
      N.push(kPart("s0", "app", "App server", 3.6, 0, Object.assign({ pips: 1 }, c.down ? { n: 1, down: 1, state: "dead", tag: "Down" } : kLoad(M.busy))));
      return { nodes: N, edges: [["u", "s0"]] };
    }
    N.push(kPart("lb", "lb", tight ? "LB" : "Load balancer", 2.9, 0));
    E.push(["u", "lb"]);
    const two = c.n > 4;
    for (let i = 0; i < c.n; i++) {
      const cols = two ? Math.ceil(c.n / 2) : c.n, r = two && i >= cols ? 1 : 0, k = r ? i - cols : i, m = r ? c.n - cols : cols, y = (k - (m - 1) / 2) * 2.3;
      const o = dead(c, i) ? { n: 1, down: 1, state: "dead", tag: c.seen ? "Taken out" : "Down" } : c.drain && i === 0 ? { state: "warm", tag: "Finishing", pips: 1 } : Object.assign({ pips: 1 }, kLoad(M.busy), c.n > 3 && M.busy < 1 ? { tag: "" } : {});
      N.push(kPart("s" + i, "app", "App " + (i + 1), 5.9 + r * 3.1 + y * 0.3, y + (r && m === cols ? 1.15 : 0), o));
      E.push(["lb", "s" + i]);
    }
    if (c.login === "store") {
      N.push(kPart("login", "cache", tight ? "Logins" : "Shared logins", two ? 12 : 9, 0));
      for (let i = 0; i < c.n; i++) if (!dead(c, i)) E.push(["s" + i, "login"]);
    }
    return { nodes: N, edges: E };
  };
  const RTT = 40, WORKERS = 4, QUICK = 20, UPLOAD = 400, UP_SHARE = 0.05, LOGIN = 1;
  const RULES = [["rand", "At random"], ["rr", "In turn"], ["two", "Better of two"], ["least", "Least busy"]], RULE = Object.fromEntries(RULES);
  const base = { rps: 60, n: 1, down: 0, seen: 1, pol: "rr", up: 0, login: "", drain: 0 };
  const each = (c) => c.up ? (1 - UP_SHARE) * QUICK + UP_SHARE * UPLOAD : QUICK;
  const inUse = (c) => Math.max(0, c.n - c.down - (c.drain ? 1 : 0)), dead = (c, i) => i >= c.n - c.down;
  const solve = kKeep((c) => {
    const up = inUse(c), cap = up * WORKERS * 1e3 / each(c), blind = c.down && !c.seen, busy = cap ? c.rps / cap : Infinity;
    if (busy >= 1 && !blind) return { stuck: true, busy, cap, out: cap, bad: cap ? 0 : 1, at: "app", share: [] };
    const q = run(c, 24e3, 7, false), M = kStats(q, c.rps), share = new Array(c.n).fill(0);
    q.forEach((r) => {
      if (r.srv != null) share[r.srv]++;
    });
    return Object.assign(M, { stuck: false, cap, busy: blind ? c.rps * (1 - M.bad) / cap : busy, share: share.map((v) => v / q.length) });
  });
  const PANELS = {
    grow: (c, M) => ["If it stays like this", kGrow(c.rps, M.cap)],
    share: (c, M) => ["Who got the requests", kBars(M.share.length ? M.share.map((v, i) => ["App " + (i + 1), v, kPct(v), dead(c, i) ? "bad" : ""]) : [["Everyone", 1, "100%"]])],
    rules: (c) => ["Average wait for a worker, by rule", kBars(RULES.map(([k, t]) => {
      const M = solve(Object.assign({}, c, { pol: k }));
      return [t, M.stuck ? Infinity : M.wait, M.stuck ? "no limit" : kMs(M.wait), "", k === c.pol];
    }))],
    spare: (c, M) => ["Room for one to break", kRow("Servers working", inUse(c)) + kRow("They can answer", kN(M.cap) + "/s", M.stuck ? "bad" : "good") + kRow("Arriving", kN(c.rps) + "/s") + kRow("With one fewer", ((x) => x < c.rps ? "not enough" : "still enough")((inUse(c) - 1) * WORKERS * 1e3 / each(c)), (inUse(c) - 1) * WORKERS * 1e3 / each(c) < c.rps ? "bad" : "good")],
    login: (c, M) => ["Who knows this hiker?", kRow("Servers working", inUse(c)) + kRow("That know the login", c.login === "store" ? "all of them" : "1", c.login === "store" ? "good" : "bad") + kRow("Asked to log in again", kPct(M.bad), M.bad > 1e-3 ? "bad" : "good")],
    drain: (c, M) => ["Updating App 1", kRow("New requests for it", "none") + kRow("Its open requests", "finish first", "good") + kRow("The others are", kPct(M.busy) + " busy") + kRow("Requests lost", kPct(M.bad), "good")],
    sum: (c, M) => ["The whole design", kRow("Serving", kN(c.rps) + "/s", "good") + kRow("Rule", RULE[c.pol]) + kRow("99% answered in", kMs(M.p99)) + kRow("One can break", (inUse(c) - 1) * WORKERS * 1e3 / each(c) > c.rps ? "yes" : "no", "good")]
  };
  SD_LIVE["load-balancing"] = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    slow: 40,
    legend: [["up", "photo upload"], ["fail", "failed"]],
    warm: () => 940,
    cards: (c, M) => kCards(M, [kFailCard(M.bad), kBusyCard(M.busy)]),
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Traffic", (v) => kN(v) + "/s"], [inUse, "Servers working"], ["pol", "Rule", (v) => RULE[v]], ["up", "Photo uploads", (v) => v ? "1 in 20" : "none"], ["login", "Logins kept", (v) => v === "mem" ? "in one server" : v ? "shared" : "not needed"]], [kBusyOut, kP99, kFail]),
    operate: {
      start: { rps: 150, n: 2, pol: "rr", up: 1, login: "store" },
      rps: [20, 900],
      counts: [{ k: "n", t: "App servers", most: 8, down: "down", unit: "server" }],
      segs: [
        { k: "pol", t: "Rule", when: (S) => S.n > 1, o: RULES },
        { k: "up", t: "Photo uploads", o: [[0, "None"], [1, "1 in 20"]] },
        { k: "seen", t: "Health checks", when: (S) => S.down > 0 && S.n > 1, o: [[1, "On"], [0, "Off"]] },
        { k: "login", t: "Logins are kept", when: (S) => S.n > 1, o: [["store", "In a shared store"], ["mem", "In one server"]] }
      ],
      panels: [["rules", "Rules"], ["share", "Who got what"], ["spare", "Spare room"]],
      why(c, M) {
        const up = inUse(c);
        if (!up) return "No server is left. The balancer has nobody to give requests to. Bring one back.";
        if (c.down && !c.seen && c.n > 1) return `Without health checks the balancer still sends requests to the broken server, and **${kPct(M.bad)}** fail. ${c.pol === "least" ? "It fails so fast that it always looks like the least busy one, so it gets even more." : "It gets its usual turn."}`;
        if (c.login === "mem" && c.n > 1) return `A login lives in one server, and there are ${up}. So **${kPct(M.bad)}** of requests land on a server that has never seen the hiker.`;
        if (M.stuck) return `${up} server${up > 1 ? "s" : ""} can answer **${kN(M.cap)}** a second and **${kN(c.rps)}** arrive. No rule can fix that. Add a server.`;
        if (c.up && (c.pol === "rr" || c.pol === "rand") && c.n > 1) return `The rule cannot see that one server is stuck with photo uploads, so quick requests wait behind them. The slowest 1% take **${kMs(M.p99)}**. Compare the rules in the picture.`;
        return `The servers are ${kPct(M.busy)} busy and share the work well. The slowest 1% take **${kMs(M.p99)}**${c.up ? ", and those are mostly the uploads themselves" : ""}.`;
      },
      goals: [
        { text: "Overload the two servers, then **add servers** until they are under **70%** busy at **300** a second or more.", test: (c, M) => c.rps >= 300 && !M.stuck && M.busy < 0.7 && c.up === 1, win: "Servers behind one address: hikers never see that there are more of them." },
        { text: "With uploads on, make **no request wait for a worker** more than 3 ms on average. Try the rules.", test: (c, M) => c.up === 1 && c.rps >= 300 && !M.stuck && M.bad < 1e-3 && M.wait < 3, win: "A rule that looks at who is busy avoids the server stuck with uploads." },
        { text: "**Kill a server** and turn the **health checks off**.", test: (c, M) => c.down > 0 && !c.seen && M.bad > 0.1, win: "A dead server fails fast, so to the balancer it looks free." },
        { text: "Keep the server dead and get back to **0% failed** at under **80%** busy.", test: (c, M) => c.down > 0 && !M.stuck && M.bad < 1e-3 && M.busy < 0.8 && c.rps >= 300, win: "Health checks find the dead one. Spare servers carry its share." }
      ]
    }
  };
}
