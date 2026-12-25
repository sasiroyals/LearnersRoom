import "./c.357AGG2H.js";
import {
  SD_LIVE,
  kBars,
  kDiff,
  kDots,
  kKeep,
  kMs,
  kPart,
  kPct,
  kPlay,
  kRow,
  kStats,
  kWater
} from "./c.ZRJI6443.js";
import {
  SD_CONCEPTS
} from "./c.FO75J3R7.js";
import "./c.MDPNK7B2.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.heavy.54.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "request-lifecycle": { "learn": { "idea": ["Every system design question is about one thing: a request leaving someone's device, travelling through a few machines, and coming back with an answer. If you can describe that trip, and say how long each part takes, you already have the skeleton of every design.", "The trip has the same stages almost every time. Find the server's address. Open a connection and make it private. Send the request to one of many servers. Let that server read from fast memory, or from a slower database. Send the answer back. Fetch the extra files from somewhere close by.", "Each stage costs time. Trips across the internet are the expensive part (tens of milliseconds each), while work inside one data centre is cheap (about a millisecond). Most of the tricks you will learn later, such as caches, CDNs and keeping connections open, exist to remove internet trips."], "flow_title": "The trip in seven stages", "flow": [{ "t": "Name", "d": "you type shop.example.com" }, { "t": "Address", "d": "DNS answers 203.0.113.10" }, { "t": "Connect", "d": "TCP handshake, one round trip" }, { "t": "Secure", "d": "TLS, one more round trip" }, { "t": "Ask", "d": "GET /products/42" }, { "t": "Work", "d": "load balancer, server, cache, database" }, { "t": "Answer and draw", "d": "HTML back, files from the CDN" }], "key": [{ "term": "DNS", "means": "The internet's address book: it turns a name like `shop.example.com` into the number of the machine to talk to (its IP address)." }, { "term": "Round trip", "means": "A message there and the reply back. Across a continent, about 40 ms." }, { "term": "Latency", "means": "How long one request takes from start to finish." }, { "term": "IP address", "means": "The number that names one machine on the internet, such as `203.0.113.10`.", "advanced": true }, { "term": "TCP", "means": "The rules that make a reliable connection: lost packets are sent again and the bytes arrive in the order they were sent.", "advanced": true }, { "term": "TLS", "means": "Encryption on top of TCP, plus a certificate that proves who the server is. HTTPS is HTTP over TLS.", "advanced": true }, { "term": "HTTP", "means": "The language of requests and replies on the web: a method, a path, headers and a body.", "advanced": true }, { "term": "Load balancer", "means": "Spreads requests across many identical servers and skips the broken ones.", "advanced": true }], "numbers": ["A round trip across one continent: about **40 ms**. Across the world: **150 ms** or more.", "Between two servers in the same data centre: about **0.5 to 1 ms**.", "Reading from an in-memory cache like Redis: under **1 ms**.", "An indexed database read: about **1 to 10 ms**.", "People notice a delay above about **100 ms**, and leave slow pages after a few seconds."], "how_intro": "The four chapters on the left, explained. Press Watch it to replay one.", "how": [{ "title": "The name becomes an address", "text": ["The browser asks a DNS resolver for the IP address behind the name. Answers are cached at every level (browser, operating system, resolver) for as long as their TTL says.", "That is why the first visit pays a lookup, and later visits usually do not."], "sim": "live" }, { "title": "Two round trips just to say hello", "text": ["TCP's handshake costs one round trip and TLS 1.3 costs another. On a 40 ms connection that is 80 ms before the request is even sent.", "Browsers keep connections open and reuse them for many requests (keep-alive, HTTP/2), so this cost is paid once, not on every click."], "sim": "live" }, { "title": "The work inside the data centre", "text": ["The load balancer picks a healthy web server. The server checks the cache, and only on a miss asks the database. It saves what it read back into the cache.", "Each hop here costs about a millisecond. The database is the slowest and the hardest part to scale, so the cache protects it."], "sim": "live" }, { "title": "The rest of the page comes from nearby", "text": ["The HTML points to images, styles and scripts. They are the same for everyone, so a CDN keeps copies close to users.", "The browser then lays out and paints the page. The total on a first visit is a few hundred milliseconds."], "sim": "live" }], "choose": [{ "q": "Shoppers in Australia say the site is slow. The servers are in Europe. What helps most?", "why": "Look at which part of the trip is long.", "option": [{ "name": "Buy a bigger web server", "grade": "Weak", "text": "The server is not the slow part. Each round trip to Europe is about 300 ms, and a first visit needs several of them. A faster machine does nothing for distance." }, { "name": "Serve files from a CDN and reuse connections", "grade": "Strong", "text": "A CDN puts the heavy files, and often the TLS handshake, in Australia. Keep-alive and HTTP/2 stop paying the handshake again. This removes most long trips.", "sim": "live" }, { "name": "Add a database index", "grade": "Weak", "text": "A good habit, but the database adds a few milliseconds. The problem here is hundreds of milliseconds of distance." }] }, { "q": "Every visit to a popular product page reads the same row from the database. The database is getting busy. What do you add first?", "option": [{ "name": "A cache in front of the database", "grade": "Strong", "text": "The same answer is read thousands of times. Keep it in memory with a TTL and the database only sees the first read of each product.", "sim": "live" }, { "name": "More web servers", "grade": "Weak", "text": "More servers send the database even more queries. It makes the busy part busier." }, { "name": "A bigger database machine", "grade": "Good", "text": "It works for a while and needs no code changes, but it is expensive and has a ceiling. A cache is cheaper and much faster." }] }], "tradeoffs": [{ "choice": "Opening connections", "pick": "keep connections open and reuse them", "over": "a new connection for every request", "why": "Each new connection costs two round trips. Keeping one open costs a little memory on the server." }, { "choice": "Where static files live", "pick": "a CDN near the users", "over": "our own web servers", "why": "Faster for users and less load for us. The cost is that a changed file can stay old in the CDN until its TTL runs out, so file names usually include a version." }], "related": ["url-shortener", "news-feed", "photo-sharing"], "interview": { "intro": "Interviewers rarely ask about the request trip directly, but they expect you to know it. It is what lets you put numbers on your design.", "when": ["At the start of the high-level design: draw client, load balancer, servers, cache and database, and walk one request through them.", "When asked about latency: add up the hops using rough numbers, and point at the biggest one.", "When asked how to make it faster: remove internet round trips first (CDN, keep-alive, caching), then speed up the slowest box."], "say": [{ "weak": "The request goes to the server and gets the data.", "strong": "The client resolves DNS, opens a TLS connection to the load balancer, and the request reaches one of N stateless servers, which reads Redis first and Postgres on a miss. About 100 ms end to end, mostly network." }, { "weak": "We can make it faster with caching.", "strong": "Two round trips of handshake dominate the first request, so I would serve static files and TLS from a CDN edge and keep connections alive. Then the cache takes the database off the hot path." }], "traps": ["Forgetting that the network, not the server, is usually the slowest part.", "Drawing a single server with no load balancer, which leaves no way to add capacity or survive a crash.", "Putting the database on every request when the same data is read again and again."] }, "check": [{ "q": "What does DNS do?", "options": ["Encrypts the connection", "Turns a name into an IP address", "Spreads requests across servers"], "answer": 1, "why": "DNS is the address book. TLS encrypts, and the load balancer spreads requests." }, { "q": "Before the browser can send the first HTTPS request to a new server, how many round trips does it usually need?", "options": ["None", "About two: TCP, then TLS", "Ten"], "answer": 1, "why": "One for the TCP handshake and one for TLS 1.3. That is why connections are reused." }, { "q": "Which is the slowest of these?", "options": ["Reading Redis in the same data centre", "An indexed database read", "One round trip from Sydney to London"], "answer": 2, "why": "Redis is under 1 ms and the database a few ms, but the trip around the world is about 300 ms." }, { "q": "The web server finds the product in the cache. What does it skip?", "options": ["The load balancer", "The database", "The DNS lookup"], "answer": 1, "why": "A cache hit means the database is never asked. That is the cache's whole purpose." }, { "q": "Why are images and scripts often served by a CDN?", "options": ["They are the same for everyone, so copies can sit close to users", "Only CDNs can store images", "It makes the HTML smaller"], "answer": 0, "why": "Files that do not change per user can be copied worldwide, which is faster for users and cheaper for us." }] }, "sim": [{ "id": "live", "title": "The life of a request, live", "live": "request-lifecycle", "intro": "A visitor in Lisbon opens the page of a museum. Its server stands in Virginia, across the ocean. Follow that one click through every place it has to visit, and watch the time add up. Every number is added up from the trips you see.", "outro": "You followed one click to the end, found out that most of its time is travel, and walked the way fewer times. Now move the server around yourself.", "step": [{ "from": "client", "to": "dns", "msg": "The address", "kind": "how it works", "t": "First, where is it?", "say": "The browser knows a name, night-museum.example, but it needs a number, the address. It asks a **name server**, and the answer is back after 60 ms. Nothing has been asked of the museum yet.", "idea": "Every visit begins with a question to somebody else.", "set": { "upto": 1 }, "panel": "time" }, { "from": "client", "to": "dns", "msg": "A safe line", "kind": "how it works", "t": "Then, a line that nobody can read", "say": "Now it calls the server. One trip to say hello, one more to agree on a secret key. Each trip crosses the ocean and comes back, 90 ms. Still no page.", "idea": "Opening a safe connection costs trips before the first useful word.", "set": { "upto": 2 }, "panel": "time" }, { "from": "client", "to": "dns", "msg": "The question", "kind": "how it works", "t": "Now it can ask", "say": `"The page of tonight's exhibition, please." One more trip, and the server works on it for 8 ms. Look at how small that piece is.`, "idea": "The server is a small part of the story.", "set": { "upto": 3 }, "panel": "time" }, { "from": "client", "to": "dns", "msg": "The data", "kind": "how it works", "t": "The server asks too", "say": "The page needs tonight's opening hours, so the server asks its **database**, which is right beside it: 15 ms. Then the finished page travels home.", "idea": "A request can start other requests. Close neighbours are quick.", "set": { "upto": 4 }, "panel": "time" }, { "from": "client", "to": "dns", "msg": "Add it up", "kind": "insight", "t": "Where did the time go?", "say": "More than nine tenths of the time went into **travelling**. Server and database together worked for 23 ms. A machine twice as fast would save the visitor almost nothing.", "idea": "Far away, a page is made of trips, not of work.", "panel": "way" }, { "from": "client", "to": "dns", "msg": "The pictures", "kind": "problem", "t": "And the page is not finished", "say": "The page names twelve pictures. The browser fetches six at a time, so that is two more rounds across the ocean. Only now can the visitor see everything.", "idea": "The first answer is rarely the last one.", "set": { "upto": 5 }, "panel": "time" }, { "from": "client", "to": "dns", "msg": "Remember", "kind": "solution", "t": "Do not ask twice for the address", "say": "The browser writes the address down for a while. On the next click the first question falls away.", "idea": "The fastest trip is the one you do not make.", "set": { "name": 1 }, "panel": "time" }, { "from": "client", "to": "dns", "msg": "Keep it open", "kind": "solution", "t": "Do not hang up", "say": "The line stays open after the first page. The next click needs no hello and no new key: two trips across the ocean less.", "idea": "Keep connections open and use them again.", "set": { "open": 1 }, "panel": "time" }, { "from": "client", "to": "dns", "msg": "A slow query", "kind": "problem", "t": "One slow piece can hide them all", "say": "Someone adds a list of related works, and the database reads every row to find them: 400 ms. Now it is not the way that is slow, it is the work.", "idea": "Look at the pieces every time. The largest one changes.", "set": { "slow": 1 }, "panel": "time" }, { "from": "client", "to": "dns", "msg": "An index", "kind": "solution", "t": "Fix the piece that is largest", "say": "With an index the database finds the rows at once. The slow piece is gone, and travelling is the largest again.", "idea": "Fix the largest piece, measure, and look again.", "set": { "slow": 0 }, "panel": "time" }, { "from": "client", "to": "dns", "msg": "Nearby", "kind": "solution", "t": "Pictures from around the corner", "say": "Pictures look the same for everyone, so copies can stand in Lisbon. They come from 12 ms away instead of 90. The page itself still comes from the server.", "idea": "What is the same for everyone can live close to everyone.", "set": { "near": 1 }, "panel": "time" }, { "from": "client", "to": "dns", "msg": "The whole design", "kind": "complete design", "t": "The whole way, and the short way", "say": "The first visit makes every trip once. The next click asks the server for the page and gets the rest from memory, from an open line and from nearby.", "idea": "Know the pieces of a request, find the largest, and make fewer trips.", "panel": "sum" }] }], "play": { "intro": "Every page load: find the address, ask our servers for the HTML (cache first, database on a miss), and fetch the images from a CDN. Push the traffic, then switch the cache off.", "rps": 3e3, "flow": [{ "name": "Find the address", "share": 0.1, "path": ["client", "dns"] }, { "name": "Ask for the page", "share": 0.4, "path": ["client", "lb", "web", "cache", "db"], "cache": "cache", "hit": 0.9 }, { "name": "Images, CSS, JS", "share": 0.5, "path": ["client", "cdn"] }], "node": [{ "id": "dns", "cap": 2e5, "ms": 5 }, { "id": "web", "n": 2, "cap": 3e3 }, { "id": "db", "cap": 3e3 }, { "id": "cdn", "cap": 1e6 }], "goal": [{ "text": "Switch the **cache off** and push the **Database** past 100%.", "cache": false, "overload": "db", "hold": 2, "win": "Without the cache every page reads the database." }, { "text": "Serve **30,000** requests a second with p95 under **150 ms** and under **1%** errors.", "rps": 3e4, "p95": 150, "err": 1, "cache": true }, { "text": "At **10,000** a second, **kill a server** and keep errors under **1%**.", "rps": 1e4, "killed": true, "err": 1, "win": "Spare capacity means one dead server does not hurt anyone." }] } } });

// src/js/14-request-lifecycle.js
{
  let run = function(c, n, seed, keep = true) {
    return kPlay({
      n,
      rate: c.rps,
      seed,
      keep,
      even: 1,
      look: 3,
      *make(r) {
        if (!c.name) {
          yield ["go", "u", "dns", ASK / 2, "ask"];
          yield ["back", "u", "dns", ASK / 2, "ask"];
        }
        if (c.upto < 2) return;
        if (!c.open) for (let k = 0; k < 2; k++) {
          yield ["go", "u", "app", c.rtt / 2, "up"];
          yield ["back", "u", "app", c.rtt / 2, "up"];
        }
        if (c.upto < 3) return;
        yield ["go", "u", "app", c.rtt / 2];
        yield APP;
        if (c.upto > 3) {
          yield ["go", "app", "db", db(c) * 0.1, "ask"];
          yield db(c) * 0.8;
          yield ["back", "app", "db", db(c) * 0.1];
        }
        yield ["back", "u", "app", c.rtt / 2];
        if (c.upto < 5) return;
        const from = c.near ? "edge" : "app", way = c.near ? EDGE : c.rtt;
        for (let k = 0; k < PICS / LANES; k++) yield ["all", Array.from({ length: LANES }, function* () {
          yield ["go", "u", from, way / 2, "row"];
          yield PIC;
          yield ["back", "u", from, way / 2];
        })];
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", "Visitor", 0, 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    N.push(kPart("dns", "dns", tight ? "Names" : "Name server", 2.2, -2.4, { tag: c.name ? "not asked" : "", state: c.name ? "dead" : "ok" }));
    E.push(["u", "dns"]);
    if (c.upto < 2) return { nodes: N, edges: E };
    N.push(kPart("app", "app", c.rtt > 150 ? "Server, far away" : c.rtt < 40 ? "Server, same city" : tight ? "Server" : "Museum server", 5, 0, { tag: c.open && c.upto > 2 ? "line stays open" : "" }));
    E.push(["u", "app"]);
    if (c.upto > 3) {
      N.push(kPart("db", "sql", "Database", 8, 0, c.slow ? { tag: "slow query", state: "over" } : {}));
      E.push(["app", "db"]);
    }
    if (c.near) {
      N.push(kPart("edge", "cdn", tight ? "Nearby" : "Copy nearby", 2.7, 2.5));
      E.push(["u", "edge"]);
    }
    return { nodes: N, edges: E };
  };
  const ASK = 60, APP = 8, FAST = 15, SLOW = 400, PICS = 12, LANES = 6, PIC = 10, EDGE = 12;
  const base = { rps: 16, upto: 1, rtt: 90, name: 0, open: 0, slow: 0, near: 0 };
  const db = (c) => c.slow ? SLOW : FAST, pics = (c) => Math.ceil(PICS / LANES) * ((c.near ? EDGE : c.rtt) + PIC);
  const parts = (c) => [["Address", c.name ? 0 : ASK, "way"], ["Safe line", c.upto < 2 || c.open ? 0 : 2 * c.rtt, "way"], ["There, back", c.upto < 3 ? 0 : c.rtt, "way"], ["Server", c.upto < 3 ? 0 : APP], ["Database", c.upto < 4 ? 0 : db(c), c.slow ? "slow" : ""], ["Pictures", c.upto < 5 ? 0 : pics(c), "way"]].slice(0, c.upto + 1);
  const solve = kKeep((c) => {
    const M = kStats(run(c, 60, 7, false), c.rps), P = parts(c), way = P.filter((p) => p[2] === "way").reduce((s, p) => s + p[1], 0) - (c.upto > 4 ? Math.ceil(PICS / LANES) * PIC : 0);
    const trips = (c.name ? 0 : 1) + (c.upto > 1 && !c.open ? 2 : 0) + (c.upto > 2 ? 1 : 0) + (c.upto > 4 ? Math.ceil(PICS / LANES) : 0);
    return { total: M.avg, way: way / M.avg, work: M.avg - way, trips, first: P.slice(0, 5).reduce((s, p) => s + p[1], 0) };
  });
  const water = (c) => kWater(parts(c)), PANELS = {
    time: (c, M) => ["Where the time goes", water(c) + kRow("Together", kMs(M.total))],
    way: (c, M) => ["Travelling or working?", kBars([["On the way", M.way * M.total, kMs(M.way * M.total), "", true], ["Working", M.work, kMs(M.work), "good"]]) + kRow("Trips there and back", M.trips) + kRow("One trip takes", kMs(c.rtt))],
    sum: (c, M) => ["First visit and next click", kBars([["First visit", solve(Object.assign({}, c, { name: 0, open: 0 })).total, kMs(solve(Object.assign({}, c, { name: 0, open: 0 })).total), ""], ["Next click", M.total, kMs(M.total), "good", true]]) + water(c)]
  };
  SD_LIVE["request-lifecycle"] = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    slow: 12,
    legend: [["ask", "a question"], ["up", "opening the line"]],
    warm: (c) => 1500 + c.rtt,
    cards: (c, M) => [{ k: "total", t: "The page is ready in", v: M.total, fmt: kMs, tone: M.total < 200 ? "good" : M.total > 700 ? "bad" : "" }, { k: "trips", t: "Trips there and back", v: M.trips, fmt: (v) => String(Math.round(v)), tone: "" }, { k: "way", t: "Time on the way", v: M.way, fmt: kPct, tone: "" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["name", "The address", (v) => v ? "remembered" : "looked up"], [(c) => c.upto > 1 ? c.open : null, "The line", (v) => v ? "still open" : "opened first"], ["slow", "The query", (v) => v ? "reads everything" : "uses an index"], ["near", "Pictures from", (v) => v ? "nearby" : "the server"], ["rtt", "One trip", kMs]], [["The page is ready in", (M) => M.total, kMs, true], ["Trips there and back", (M) => M.trips, (v) => String(v), true], ["Time working", (M) => M.work, kMs]]),
    operate: {
      start: { upto: 5, slow: 1 },
      counts: [],
      segs: [{ k: "rtt", t: "The server is", o: [[10, "In the same city"], [90, "Across an ocean"], [250, "On the other side"]] }, { k: "name", t: "The address", o: [[0, "Look it up"], [1, "Remembered"]] }, { k: "open", t: "The line", o: [[0, "Open a new one"], [1, "Still open"]] }, { k: "slow", t: "The database query", o: [[1, "Reads everything"], [0, "Uses an index"]] }, { k: "near", t: "Pictures come from", o: [[0, "The server"], [1, "A copy nearby"]] }],
      panels: [["time", "Time"], ["way", "Way or work"], ["sum", "Next click"]],
      why(c, M) {
        const P = parts(c).slice().sort((a, b) => b[1] - a[1])[0];
        return `The page takes **${kMs(M.total)}**. The largest piece is “${P[0]}” with **${kMs(P[1])}**. ${M.way > 0.6 ? `Most of the time (${kPct(M.way)}) is spent on the way, in ${M.trips} trips of ${kMs(c.rtt)} or less. A faster server would hardly help.` : `The server and the database need ${kMs(M.work)} of it. Here faster work does help.`}`;
      },
      goals: [
        { text: "Find the largest piece and get the page under **600 ms**.", test: (c, M) => M.total < 600, win: "Measure first. The largest piece is the one worth fixing." },
        { text: "Move the server to the **other side** of the world. How bad is a first visit? Make it over **1.2 s**.", test: (c, M) => c.rtt === 250 && !c.name && !c.open && M.total > 1200, win: "The same work, but every trip is longer, and there are many trips." },
        { text: "Keep it there and get under **350 ms**.", test: (c, M) => c.rtt === 250 && M.total < 350, win: "You cannot shorten the way. You can walk it less often." }
      ]
    }
  };
}
