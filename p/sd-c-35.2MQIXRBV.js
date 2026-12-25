import {
  SD_LIVE
} from "./c.YVSSJZ5F.js";
import "./c.ZXCOIMIP.js";
import {
  SD_CONCEPTS
} from "./c.FO75J3R7.js";
import "./c.SYNBFMHN.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.heavy.35.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "latency": { "learn": { "idea": ["**Latency** is how long one request waits. **Throughput** is how many requests a system handles per second. A design has to meet both: each user wants a fast answer, and the system must serve all users at once.", "Latency comes in rungs that are each about ten times apart: memory under a microsecond, a network hop in the same data centre half a millisecond, a database read a few milliseconds, object storage tens of milliseconds, another continent hundreds. Knowing the rung of each hop tells you where the time goes.", "**Back-of-the-envelope estimates** turn users into load. Daily users times actions per user gives requests a day; divide by about 100,000 seconds in a day to get the average per second, then multiply by 2 to 5 for the peak. The same trick gives storage: items a day times size times days."], "flow_title": "Estimating in four lines", "flow": [{ "t": "Requests a day", "d": "daily users × actions each" }, { "t": "Per second", "d": "÷ 100,000 (a day is 86,400 s)" }, { "t": "Peak", "d": "× 2 to 5 for the busiest hour" }, { "t": "Storage", "d": "new items a day × size × 365" }], "key": [{ "term": "Latency", "means": "Time for one request, from start to finish." }, { "term": "Throughput", "means": "Requests handled per second (QPS or RPS)." }, { "term": "p50, p95, p99", "means": "Percentiles: 95% of requests are faster than the p95. Users notice the slow tail, so designs quote p95 or p99." }, { "term": "Round trip time (RTT)", "means": "There and back over the network." }, { "term": "Bandwidth", "means": "How much data per second a link carries." }, { "term": "Read to write ratio", "means": "How many reads per write. 100 to 1 is typical for social and content apps, and says caching will pay off." }], "numbers": ["Memory read: **100 ns**. SSD random read: **0.1 ms**. Same data centre round trip: **0.5 ms**.", "Redis read: **under 1 ms**. Indexed database read: **1 to 10 ms**. Object storage first byte: **20 to 100 ms**.", "Round trip within a continent: **30 to 80 ms**. Across the world: **150 to 300 ms**.", "A day has **86,400 s**: use **100,000** for quick maths. 1 million requests a day is about **12 a second**.", "One app server: **1,000 to 10,000** simple requests a second. One well-sized relational database: about **10,000 to 50,000** simple indexed queries a second, far fewer for heavy queries."], "how_intro": "The three chapters on the left, explained, plus how to estimate size.", "how": [{ "title": "Queues push latency and throughput apart", "text": ["Requests arrive at random, so a line can form long before a server is full. Past 70% busy the slowest requests get much slower, and past 100% the line never gets shorter.", "More servers remove the waiting. Only a shorter road removes distance, and only batches make one disk save more."], "sim": "live" }, { "title": "Know the ladder", "text": ["Memory, network in a data centre, database, object storage, another continent: each rung about ten times slower. When asked `is this fast enough?`, place each hop on the ladder."], "sim": "ladder" }, { "title": "Add up the hops", "text": ["Sequential calls add. Write the hops down with rough numbers and add them: you will see at once which one to attack.", "The network to the user is usually the biggest piece; inside the data centre, the slowest store is."], "sim": "budget" }, { "title": "Run independent calls in parallel", "text": ["If calls do not depend on each other, send them together and wait for the slowest. A page that makes ten 20 ms calls goes from 200 ms to about 20 ms.", "The cost is a little more complexity, and more load arriving at the same instant."], "sim": "parallel" }, { "title": "Estimate load and storage", "text": ["100 million daily users each reading 20 times a day is 2 billion reads a day, about 20,000 a second on average and 50,000 to 100,000 at peak. That is 10 to 50 app servers and definitely a cache.", "10 million new posts a day at 1 KB each is 10 GB a day, about 3.6 TB a year: one big database is fine for years; 3.6 PB would need sharding."], "code": "2,000,000,000 reads / 100,000 s = 20,000 / s average\n20,000 × 3 (peak)             = 60,000 / s at peak\n60,000 / 2,000 per server     = 30 app servers" }], "choose": [{ "q": "A page makes 8 calls to different services, one after another, each about 25 ms. It takes 220 ms. What do you try first?", "option": [{ "name": "Make each service faster", "grade": "Good", "text": "It helps a little each, but it is 8 separate projects, and each call has a floor of network time." }, { "name": "Call the independent ones in parallel", "grade": "Strong", "text": "If most calls do not depend on each other, the page waits for the slowest instead of the sum: about 30 to 60 ms.", "sim": "parallel" }, { "name": "Add more app servers", "grade": "Weak", "text": "More servers add capacity, not speed. Each request still waits for 8 calls in a row." }] }, { "q": "You expect 50 million daily users, each posting once a day, posts of 2 KB. How much storage for a year of posts?", "option": [{ "name": "About 36 GB", "grade": "Weak", "text": "Check the zeros: 50 million × 2 KB is 100 GB a day." }, { "name": "About 36 TB", "grade": "Strong", "text": "50 M × 2 KB = 100 GB a day; × 365 ≈ 36.5 TB a year. Too big for comfort on one machine for long, so plan to shard or tier old data." }, { "name": "About 36 PB", "grade": "Weak", "text": "That would be a thousand times more. Off by three zeros." }] }], "tradeoffs": [{ "choice": "Precision", "pick": "round numbers and powers of ten", "over": "exact maths", "why": "Estimates decide the shape of the design (one database or a hundred?). Being within a factor of two is enough and keeps you fast in an interview." }, { "choice": "Average or tail", "pick": "design for the p95 or p99 at peak", "over": "the average on a normal day", "why": "Users remember the slow requests, and systems fall over at the peak. The cost is more capacity sitting idle most of the time." }], "related": ["url-shortener", "news-feed", "top-k"], "interview": { "intro": "Most interviews have a short estimation step after the requirements. Do it out loud, round hard, and say what each number means for the design.", "when": ["Right after requirements: daily users to requests a second (average and peak), and storage per year.", "When choosing whether to cache, shard or use a CDN: the numbers decide.", "When asked if the design is fast enough: add up the hops on the critical path."], "say": [{ "weak": "It will be a lot of traffic.", "strong": "100 M daily users × 10 reads is a billion a day, about 12,000 a second on average and 40,000 at peak. That is 20 or so app servers and a cache in front of the database." }, { "weak": "The request should be fast.", "strong": "Inside the data centre the path is Redis (1 ms) and at most one indexed read (5 ms) on a miss, so the p95 is dominated by the 40 ms network trip; we are well inside a 200 ms budget." }], "traps": ["Spending ten minutes on exact maths. Round to powers of ten and move on.", "Giving numbers without saying what they change in the design.", "Forgetting the peak: average traffic is not what knocks systems over."] }, "check": [{ "q": "Which is fastest?", "options": ["An indexed database read", "A Redis read in the same data centre", "A round trip to another continent"], "answer": 1, "why": "Memory over a local network: under a millisecond." }, { "q": "About how many requests a second is 1 million requests a day?", "options": ["About 12", "About 1,200", "About 120,000"], "answer": 0, "why": "1,000,000 / 100,000 seconds ≈ 10 (exactly 11.6)." }, { "q": "Three independent calls take 10, 20 and 40 ms. In parallel, how long?", "options": ["70 ms", "40 ms", "10 ms"], "answer": 1, "why": "You wait for the slowest one." }, { "q": "Why do designs quote p99 latency instead of the average?", "options": ["It is always smaller", "Users notice the slow requests, and averages hide them", "Averages are hard to compute"], "answer": 1, "why": "One slow request in a hundred still hits heavy users many times a day." }, { "q": "Why can't a faster server fix a 270 ms round trip to Sydney?", "options": ["The time is mostly the distance travelled by light in fibre", "Servers in Sydney are slow", "HTTP is slow"], "answer": 0, "why": "Physics sets the floor. Only putting data closer to the user helps." }] }, "sim": [{ "id": "live", "title": "Latency and throughput, live", "live": "latency", "intro": "Stagelight sells concert tickets from one server. Follow it from a quiet morning to the minute a big tour goes on sale. Everything on the board is a running model: press Next step and watch what the traffic does.", "outro": "You watched a queue form, removed it with servers, met a delay no server can remove, and traded a few milliseconds for a lot of throughput. Now operate the same system yourself.", "step": [{ "from": "client", "to": "svc", "msg": "One request", "kind": "how it works", "t": "How long does one request take?", "say": "A fan opens a ticket page. The request crosses the network, gets about **20 ms** of work, and the answer travels back. That whole wait is **latency**.", "idea": "Latency is measured by the person who waits, from click to answer.", "set": { "rps": 20 } }, { "from": "client", "to": "svc", "msg": "Many requests", "kind": "how it works", "t": "How many can it handle?", "say": "Four times as many fans arrive. The server has **four workers**, so it answers several requests at once. The number answered each second is **throughput**. Latency hardly moved.", "idea": "Latency is about one request. Throughput is about all of them.", "set": { "rps": 80 } }, { "from": "client", "to": "svc", "msg": "A busy evening", "kind": "problem", "t": "Sometimes everyone comes at once", "say": "The four workers can do 200 requests a second and only 150 arrive. But they arrive at random. When five come together, one waits, shown in amber.", "idea": "A queue can form long before a server is full.", "set": { "rps": 150 }, "panel": "curve" }, { "from": "client", "to": "svc", "msg": "Almost full", "kind": "problem", "t": "The last few percent hurt the most", "say": "Traffic grew by a quarter. The slowest requests got far slower, because a worker is almost never free when a burst arrives. Watch the dot climb the curve.", "idea": "Plan to run at 60 to 70% busy, not 95%.", "set": { "rps": 190 }, "panel": "curve" }, { "from": "client", "to": "svc", "msg": "Tickets on sale", "kind": "problem", "t": "Past the limit, the line never ends", "say": "Now 240 a second arrive and only 200 can leave. The other 40 join the line, every second. The server works as hard as it can and every new fan waits longer than the last.", "idea": "An overloaded server is not slow. It is getting slower.", "set": { "rps": 240 }, "panel": "grow" }, { "from": "client", "to": "svc", "msg": "The rush eases", "kind": "impact", "t": "The average hides the unlucky fans", "say": "The rush drops to 170 a second and the line clears. The average looks fine again, but look at the right end: one fan in a hundred still waits several times longer.", "idea": "Watch p99, the time 99 in 100 requests beat. Averages hide the pain.", "set": { "rps": 170 }, "panel": "tail" }, { "from": "client", "to": "svc", "msg": "Three servers", "kind": "solution", "t": "Add servers, remove the waiting", "say": "The sale is back at 240 a second. A **load balancer** arrives with two more servers and hands each request to a free worker. The work still takes 20 ms. Only the waiting is gone.", "idea": "More servers add throughput. They cut latency only while there is a queue.", "set": { "rps": 240, "n": 3 }, "panel": "cost" }, { "from": "client", "to": "svc", "msg": "Fans in Sydney", "kind": "limit", "t": "Distance is latency too", "say": "The tour adds Australia. The servers in London are just as free as before, yet every answer is far slower: light needs time to cross the world and come back.", "idea": "No faster server fixes distance. Only moving closer does.", "set": { "place": "Sydney" }, "panel": "road" }, { "from": "client", "to": "svc", "msg": "Count them", "kind": "insight", "t": "How many are in flight?", "say": "Count the dots on the board. The same 240 a second now fill the road, because each one stays on it longer. Traffic times time gives the number, and the count agrees.", "idea": "In flight = arrivals a second × seconds each. Use it to size pools, workers and memory.", "panel": "little" }, { "from": "client", "to": "svc", "msg": "Ask six parts", "kind": "problem", "t": "One page, six answers to wait for", "say": "Back in London, the search page asks **six** search parts and waits for all of them. Each part is slow only one time in a hundred, but a page is slow if **any** of the six is.", "idea": "The more parts a page waits for, the more often it meets a slow one.", "set": { "place": "London", "fan": 6 }, "panel": "fan" }, { "from": "client", "to": "svc", "msg": "Save each order", "kind": "problem", "t": "The line moved to the database", "say": "Now every request is an order that must be saved. The disk saves one order at a time and cannot keep up with 240 a second. The app servers are fine. The queue is in a new place.", "idea": "Fix one limit and the next one appears. Always ask where the line is now.", "set": { "fan": 0, "save": "one" }, "panel": "disk" }, { "from": "client", "to": "svc", "msg": "Save together", "kind": "solution", "t": "Wait a little, save a lot more", "say": "The database now collects the orders that arrive close together and saves them in **one** commit. Each order waits a few milliseconds for company, and the same disk saves many times more.", "idea": "Batching trades a little latency for a lot of throughput.", "set": { "save": "batch" }, "panel": "batch" }, { "from": "client", "to": "svc", "msg": "The whole design", "kind": "complete design", "t": "The design that sold the tour", "say": "Follow one request: load balancer, a free worker, six search parts at once, a shared commit, and back. Fans in Sydney get servers near them. Every part is here because you saw what happens without it.", "idea": "Servers buy throughput and cost money. Batches buy throughput and cost milliseconds. Closeness buys latency and costs a second site.", "set": { "place": "Sydney", "near": 1, "fan": 6, "rps": 400 }, "panel": "sum" }] }, { "id": "ladder", "title": "The latency ladder", "intro": "The app server makes the same tiny request to four places. Watch how far apart the answers are: each rung of the ladder is roughly ten times slower than the one before.", "outro": "Memory 1 ms, database 5 ms, object storage 30 ms, another continent 250 ms. Remember the shape, not the exact numbers: every design decision about speed comes back to this ladder.", "stats": { "Fastest": "-", "Slowest": "-" }, "step": [{ "from": "svc", "to": "cache", "msg": "GET user:77", "talk": "Redis, user 77 please.", "say": "Memory in a machine next door.", "ms": 1, "took": "an in-memory read over the local network", "stats": { "Fastest": "Redis, 1 ms" } }, { "from": "svc", "to": "db", "msg": "SELECT user 77", "talk": "Database, user 77 please.", "say": "An indexed read: the database finds the row through its index, often already in its own memory.", "ms": 5, "took": "an indexed database read", "ask": { "q": "Roughly how much slower is the database read than Redis?", "options": ["About the same", "About 5 to 10 times slower", "About 1,000 times slower"], "answer": 1, "why": "Both are in the same data centre. The database does more work per read, but it is the same order of size." } }, { "from": "svc", "to": "store", "msg": "GET avatar.jpg", "talk": "Object storage, the profile photo please.", "say": "Object storage is built for huge amounts of data, not speed. The first byte takes tens of milliseconds.", "ms": 30, "took": "a read from object storage" }, { "from": "svc", "to": "far", "msg": "GET /prices (Sydney)", "talk": "Sydney, what are your prices?", "say": "Light in fibre covers about 200 km per millisecond. London to Sydney and back is about 34,000 km of cable.", "ms": 270, "took": "a round trip to another continent", "ask": { "q": "Could a faster server in Sydney make this much quicker?", "options": ["Yes, buy a bigger machine", "No, most of the time is the distance itself"], "answer": 1, "why": "The speed of light sets the floor. Only moving the data closer helps." }, "stats": { "Slowest": "Sydney, 270 ms" } }] }, { "id": "budget", "title": "Add up one request", "intro": "Asha opens her profile page. The app server needs her user row, her last orders and her photo. Done one after another, the times simply add up.", "outro": "40 ms of internet each way dominates, then the photo. The server's own work is a few milliseconds. When a page is slow, always ask which hop is the big one.", "stats": { "Calls made": "0", "Page budget": "200 ms" }, "step": [{ "from": "client", "to": "svc", "msg": "GET /profile", "talk": "Show me my profile.", "say": "One trip over the internet to the data centre.", "ms": 20, "took": "half a round trip within one country" }, { "from": "svc", "to": "cache", "msg": "GET session", "talk": "Who is this? Redis knows.", "say": "Look up the session.", "ms": 1, "took": "an in-memory read", "stats": { "Calls made": "1" } }, { "from": "svc", "to": "db", "msg": "SELECT orders", "talk": "Database, her last 10 orders.", "say": "An index range scan on (user_id, created_at).", "ms": 6, "took": "an indexed range read", "stats": { "Calls made": "2" } }, { "from": "svc", "to": "store", "msg": "GET avatar", "talk": "And her photo.", "say": "The photo comes from object storage.", "ms": 30, "took": "a read from object storage", "stats": { "Calls made": "3" }, "ask": { "q": "Which single change would save the most time on this page?", "options": ["A faster database", "Serving the photo from a CDN instead of through the server", "A faster cache"], "answer": 1, "why": "The photo is the biggest hop inside the data centre, and a CDN would also skip the server for it entirely." } }, { "from": "svc", "to": "client", "msg": "200 OK", "talk": "Here is your profile.", "say": "Back over the internet.", "ms": 20, "took": "half a round trip back" }] }, { "id": "parallel", "title": "Do it at the same time", "intro": "The three calls do not depend on each other. Instead of waiting for each one in turn, the server can send all three at once and wait only for the slowest.", "outro": "Sequential: 1 + 6 + 30 = 37 ms. Parallel: about 30 ms, the slowest call. With many independent calls, running them in parallel is one of the cheapest speed-ups there is.", "stats": { "If one by one": "37 ms", "In parallel": "-" }, "step": [{ "from": "client", "to": "svc", "msg": "GET /profile", "talk": "Show me my profile.", "say": "Same request.", "ms": 20, "took": "half a round trip" }, { "from": "svc", "to": "cache", "msg": "GET session (all at once)", "talk": "Three requests, sent together. Redis first.", "say": "All three calls leave at the same moment.", "ms": 1, "took": "the session read" }, { "from": "svc", "to": "db", "msg": "SELECT orders (same time)", "talk": "Database, in parallel.", "say": "This one started at the same time, so it adds only the extra time beyond the Redis call.", "ms": 5, "took": "the extra time this call takes beyond the one before" }, { "from": "svc", "to": "store", "msg": "GET avatar (same time)", "talk": "Photo, in parallel.", "say": "The photo is the slowest. When it arrives, all three are done.", "ms": 24, "took": "the extra time until the slowest call finishes", "ask": { "q": "Three independent calls take 1, 6 and 30 ms. In parallel, roughly how long do they take?", "options": ["37 ms", "30 ms", "12 ms"], "answer": 1, "why": "You wait for the slowest one, not the sum." }, "stats": { "In parallel": "30 ms" } }, { "from": "svc", "to": "client", "msg": "200 OK", "talk": "Here is your profile, faster.", "say": "Back over the internet.", "ms": 20, "took": "half a round trip back" }] }], "play": { "intro": "One app server, and the things it calls: a cache, a database, object storage and a service on the other side of the world. Watch how far-away calls set the slowest times.", "rps": 3e3, "flow": [{ "name": "From the cache", "share": 0.6, "path": ["client", "svc", "cache"] }, { "name": "Database read", "share": 0.3, "path": ["client", "svc", "db"] }, { "name": "Image from storage", "share": 0.08, "path": ["client", "svc", "store"] }, { "name": "Call Sydney", "share": 0.02, "path": ["client", "svc", "far"] }], "node": [{ "id": "svc", "n": 2, "cap": 3e3 }, { "id": "db", "cap": 3e3 }, { "id": "far", "ms": 150 }], "goal": [{ "text": "Push traffic until the **Database** goes past 100%.", "overload": "db", "hold": 2, "win": "A 5 ms query is cheap alone; thousands a second add up." }, { "text": "Serve **30,000** requests a second with p95 under **300 ms** and under **1%** errors.", "rps": 3e4, "p95": 300, "err": 1 }, { "text": "At **10,000** a second, **kill a server** and keep errors under **1%**.", "rps": 1e4, "killed": true, "err": 1, "win": "Spare capacity means one dead server does not hurt anyone." }] } } });

// src/js/14-latency.js
import { RIG_KINDS } from "lr-shell";
var LAT_N = 6e4;
var LAT_WORKERS = 4;
var LAT_KM = 200;
var LAT_BASE = { rps: 20, n: 1, down: 0, S: 20, rtt: 40, fan: 0, db: 0, rows: 1, hold: 0, place: "London" };
var LAT_PLACES = { London: { rtt: 40, km: 0, t: "Users in London" }, York: { rtt: 75, km: 5600, t: "Users in New York" }, Sydney: { rtt: 270, km: 17e3, t: "Users in Sydney" } };
var LAT_FAST = 8;
var LAT_SLOW = 80;
var LAT_SLOW_P = 0.01;
var LAT_COMMIT = 5;
var LAT_ROW = 0.1;
var latCommit = (c) => LAT_COMMIT + LAT_ROW * c.rows;
function latLoad(c) {
  const up = Math.max(0, c.n - c.down), cap = up * LAT_WORKERS * 1e3 / c.S, dbCap = c.db ? 1e3 * c.rows / latCommit(c) : Infinity;
  return { up, cap, busy: cap ? c.rps / cap : Infinity, dbCap, dbBusy: c.db ? c.rps / dbCap : 0 };
}
function latRand(seed) {
  let a = seed >>> 0;
  return () => {
    a = a + 1831565813 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function latRun(c, n, seed) {
  const R = latRand(seed || 7), up = Math.max(0, c.n - c.down), W = up * LAT_WORKERS, free = new Float64Array(Math.max(1, W)), q = [];
  const exp = (m) => -Math.log(1 - R()) * m;
  let t = 0;
  for (let i = 0; i < n; i++) {
    t += exp(1e3 / c.rps);
    const t1 = t + c.rtt / 2;
    let w = 0;
    for (let j = 1; j < W; j++) if (free[j] < free[w]) w = j;
    const ts = W ? Math.max(t1, free[w]) : Infinity, te = ts + exp(c.S);
    free[w] = te;
    let t2 = te, tf = null;
    if (c.fan) {
      tf = [];
      for (let j = 0; j < c.fan; j++) {
        const f = R() < LAT_SLOW_P ? LAT_SLOW : LAT_FAST / 2 + exp(LAT_FAST / 2);
        tf.push(f);
        t2 = Math.max(t2, te + f);
      }
    }
    q.push({ t0: t, t1, ts, w, te, tf, t2, td: t2, tb: t2, t3: t2 + c.rtt / 2 });
  }
  if (c.db) {
    const o = q.slice().sort((a, b) => a.t2 - b.t2);
    let disk = 0;
    for (let i = 0; i < o.length; ) {
      const full = i + c.rows - 1 < o.length ? o[i + c.rows - 1].t2 : Infinity, start = Math.max(disk, Math.min(full, o[i].t2 + c.hold));
      let k = 1;
      while (k < c.rows && i + k < o.length && o[i + k].t2 <= start) k++;
      const end = start + LAT_COMMIT + LAT_ROW * k;
      for (let j = i; j < i + k; j++) {
        o[j].td = start;
        o[j].tb = end;
        o[j].t3 = end + c.rtt / 2;
        o[j].k = k;
      }
      disk = end;
      i += k;
    }
  }
  return q;
}
var latKept = /* @__PURE__ */ new Map();
function latSolve(c, n) {
  const key = JSON.stringify([c.rps, c.n - c.down, c.S, c.rtt, c.fan, c.db, c.rows, c.hold, n]);
  if (latKept.has(key)) return latKept.get(key);
  const L = latLoad(c), stuck = L.busy >= 1 || L.dbBusy >= 1;
  let M;
  if (stuck) {
    const out = Math.min(L.cap, L.dbCap);
    M = Object.assign(L, { stuck, out, grow: out ? (c.rps - out) / out : Infinity, at: L.busy >= 1 ? "app" : "db" });
  } else {
    const q = latRun(c, n || LAT_N, 7), a = q.slice(Math.floor(q.length * 0.1)), T = Float64Array.from(a, (r) => r.t3 - r.t0).sort(), at = (p) => T[Math.min(T.length - 1, Math.floor(p * T.length))];
    const avg = T.reduce((s, v) => s + v, 0) / T.length, bins = new Array(24).fill(0), top = at(0.99) * 1.25;
    T.forEach((v) => {
      bins[Math.min(23, Math.floor(v / top * 24))]++;
    });
    let lone = 0;
    if (c.fan) a.forEach((r) => {
      if (r.tf.some((f) => f >= LAT_SLOW)) lone++;
    });
    let inUs = 0;
    a.forEach((r) => {
      inUs += r.tb - r.t1;
    });
    M = Object.assign(L, { stuck, out: c.rps, p50: at(0.5), p95: at(0.95), p99: at(0.99), avg, flight: c.rps * avg / 1e3, inUs: inUs / a.length, wait: a.reduce((s, r) => s + r.ts - r.t1, 0) / a.length, bins, top, slowPages: lone / a.length });
  }
  if (latKept.size > 400) latKept.clear();
  latKept.set(key, M);
  return M;
}
function latCurve(c) {
  const cap = latLoad(c).cap;
  return [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.75, 0.8, 0.85, 0.9, 0.93, 0.95, 0.97].map((u) => [u, latSolve(Object.assign({}, c, { rps: u * cap, fan: 0, db: 0 }), 3e4).p99]);
}
var latPart = (id, kind, label, x, y, o) => Object.assign({ id, kind, label, x, y }, o);
function latScene(c, tight) {
  const L = latLoad(c), far = c.near ? 0 : { London: 0, York: -2.2, Sydney: tight ? -2.6 : -4.6 }[c.place] || 0, who = tight ? c.place === "York" ? "New York" : c.place : LAT_PLACES[c.place].t, one = c.n === 1 && !c.lb, deep = c.fan || c.db, group = c.n > 1 && (deep || c.n > 6), N = [], E = [];
  if (c.off) return { nodes: [latPart("u", "client", LAT_PLACES[c.place].t, 0, 0)], edges: [], entry: "u", app: null };
  const state = (b) => b >= 1 ? "over" : b >= 0.9 ? "hot" : b >= 0.7 ? "warm" : "ok", tag = (b) => b >= 1 ? "Overloaded" : Math.round(b * 100) + "% busy";
  N.push(latPart("u", "client", who, far, 0));
  const app = (id, label, x2, y, o) => latPart(id, "app", label, x2, y, Object.assign({ tag: tag(L.busy), state: state(L.busy) }, o));
  if (!one) {
    N.push(latPart("lb", "lb", tight ? "LB" : "Load balancer", 2.9, 0));
    E.push(["u", "lb"]);
  }
  if (one || group) {
    N.push(app("s0", one ? "App server" : `${tight ? "Apps" : "App servers"} ×${c.n}`, one ? 3.6 : 5.6, 0, { n: c.n, down: c.down, pips: one ? [0] : null }));
    E.push([one ? "u" : "lb", "s0"]);
  } else for (let i = 0; i < c.n; i++) {
    const dead = i >= c.n - c.down;
    N.push(app("s" + i, "App " + (i + 1), 6 + (i - (c.n - 1) / 2) * 0.7, (i - (c.n - 1) / 2) * 2.3, dead ? { n: 1, down: 1, tag: "Down", state: "dead" } : { pips: [i] }));
    E.push(["lb", "s" + i]);
  }
  const x = one ? 3.6 : 5.6;
  if (c.fan) for (let i = 0; i < c.fan; i++) {
    const m = Math.min(3, c.fan), j = i % m - (m - 1) / 2;
    N.push(latPart("f" + i, "search", (tight ? "" : "Part ") + (i + 1), x + 3.3 + (i >= m ? 2.5 : 0) + j * 0.6, j * 1.9, { small: 1 }));
    E.push(["s0", "f" + i]);
  }
  if (c.db) {
    N.push(latPart("db", "sql", tight ? "Orders" : "Orders database", x + (c.fan ? -1.5 : 3.2), c.fan ? 4.1 : 0, { tag: tag(L.dbBusy), state: state(L.dbBusy), low: c.fan ? 1 : 0 }));
    E.push(["s0", "db"]);
  }
  return { nodes: N, edges: E, entry: one ? "s0" : "lb", app: one || group ? "s0" : null };
}
function latDots(c, sc, q, t, put, wait, work) {
  if (c.off) return { now: 0, queue: 0, rows: 0 };
  let queue = 0, rows = 0, now = 0;
  const pips = {}, up = Math.max(0, c.n - c.down);
  for (let i = q.lo || 0; i < q.length; i++) {
    const r = q[i];
    if (r.t0 > t) break;
    if (r.t3 < t) {
      if (i === (q.lo || 0)) q.lo = i + 1;
      continue;
    }
    now++;
    const srv = "s" + (sc.app ? 0 : Math.floor(r.w / LAT_WORKERS));
    if (t < r.t1) put("u", sc.entry, (t - r.t0) / (r.t1 - r.t0), "req");
    else if (t < r.ts) queue++;
    else if (t < r.te) {
      pips[srv] = (pips[srv] || 0) + 1;
      const hop = Math.min(6, (r.te - r.ts) * 0.5);
      if (sc.entry === "lb" && t - r.ts < hop) put("lb", srv, (t - r.ts) / hop, "req");
    } else if (t < r.t2) r.tf.forEach((f, j) => {
      const g = (t - r.te) / f;
      if (g < 1) {
        put(srv, "f" + j, g < 0.5 ? g * 2 : 2 - g * 2, f >= LAT_SLOW ? "slow" : g < 0.5 ? "ask" : "res");
        if (f >= LAT_SLOW) work("f" + j, "slow");
      }
    });
    else if (t < r.td) rows++;
    else if (t < r.tb) put(srv, "db", 0.75 + 0.25 * (t - r.td) / (r.tb - r.td), "row");
    else {
      const g = (t - r.tb) / (r.t3 - r.tb);
      if (sc.entry === "lb" && g < 0.12) put("lb", srv, 1 - g / 0.12, "res");
      else put("u", sc.entry, 1 - (sc.entry === "lb" ? (g - 0.12) / 0.88 : g), "res");
    }
  }
  wait(sc.entry, sc.entry === "lb" ? "u" : "u", queue);
  if (c.db) wait("db", "s0", rows);
  for (let i = 0; i < (sc.app ? 1 : up); i++) work("s" + i, pips["s" + i] || 0);
  return { now, queue, rows };
}
var latMs = (v) => v == null || !isFinite(v) ? "–" : v >= 1e4 ? Math.round(v / 1e3) + " s" : v >= 1e3 ? (v / 1e3).toFixed(1) + " s" : Math.round(v) + " ms";
var latN = (v) => Math.round(v).toLocaleString("en");
var latCost = (c) => c.n * (RIG_KINDS.app.cost || 0);
function latDiff(a, A, b, B) {
  const D = [], add = (t, x2, y2, good) => D.push({ t, x: x2, y: y2, good });
  if (a.rps !== b.rps) add("Traffic", latN(a.rps) + "/s", latN(b.rps) + "/s");
  if (a.n - a.down !== b.n - b.down) add("App servers", a.n - a.down, b.n - b.down);
  if (a.S !== b.S) add("Work each", a.S + " ms", b.S + " ms");
  if (!a.near && b.near) add("Servers near the users", "no", "yes");
  if (a.rtt !== b.rtt) add("Round trip", a.rtt + " ms", b.rtt + " ms");
  if (a.fan !== b.fan) add("Search parts asked", a.fan, b.fan);
  if (a.db !== b.db) add("Saved to the database", a.db ? "yes" : "no", b.db ? "yes" : "no");
  if (a.db && b.db && a.rows !== b.rows) add("Orders per commit", a.rows, b.rows);
  const p = (m) => m.stuck ? m.at === "app" ? Infinity : Infinity : m.p99, x = p(A), y = p(B);
  if (Math.round(A.busy * 100) !== Math.round(B.busy * 100)) add("Servers busy", isFinite(A.busy) ? Math.round(A.busy * 100) + "%" : "none left", isFinite(B.busy) ? Math.round(B.busy * 100) + "%" : "none left", B.busy < A.busy);
  if (x !== y && !(Math.abs(x - y) < 0.04 * x)) add("Slowest 1%", x === Infinity ? "no limit" : latMs(x), y === Infinity ? "no limit" : latMs(y), y < x);
  return D;
}
var latRow = (a, b, c) => `<div class="st-row${c ? " " + c : ""}"><span>${a}</span><b>${b}</b></div>`;
var LAT_PANELS = {
  curve: (c, M) => {
    const W = 210, H = 84, pts = latCurve(c), top = pts[pts.length - 1][1] * 1.02, x = (u2) => 4 + u2 * (W - 8), y = (v2) => H - 4 - Math.min(1, v2 / top) * (H - 10), u = Math.min(1, M.busy), v = M.stuck ? top : latSolve(Object.assign({}, c, { fan: 0, db: 0 })).p99;
    return ["The slowest 1% against how busy", `<svg viewBox="0 0 ${W} ${H + 14}" class="st-plot"><path class="ax" d="M4 4V${H - 4}H${W - 4}"/><path class="ln" d="M${pts.map(([a, b]) => x(a).toFixed(1) + " " + y(b).toFixed(1)).join("L")}"/><circle class="me${u >= 0.9 ? " bad" : ""}" cx="${x(u).toFixed(1)}" cy="${y(v).toFixed(1)}" r="5"/><text x="4" y="${H + 11}">0%</text><text x="${W - 4}" y="${H + 11}" text-anchor="end">100% busy</text></svg>` + latRow(M.stuck ? "Past 100%" : Math.round(M.busy * 100) + "% busy", M.stuck ? "no limit" : latMs(M.p99), u >= 0.9 ? "bad" : "")];
  },
  grow: (c, M) => ["If it stays like this", latRow("Arriving", latN(c.rps) + "/s") + latRow("Getting out", latN(M.out) + "/s") + latRow("Wait after 1 minute", latMs(6e4 * M.grow), "bad") + latRow("Wait after 5 minutes", latMs(3e5 * M.grow), "bad")],
  tail: (c, M) => {
    const W = 210, H = 70, mx = Math.max(...M.bins), bw = W / M.bins.length, at = (v) => (v / M.top * W).toFixed(1);
    return ["How long requests took", `<svg viewBox="0 -12 ${W} ${H + 14}" class="st-plot">${M.bins.map((b, i) => `<rect class="${(i + 0.5) / M.bins.length * M.top > M.p99 ? "bad" : (i + 0.5) / M.bins.length * M.top > M.p95 ? "warm" : ""}" x="${(i * bw + 0.6).toFixed(1)}" y="${(H - Math.max(b ? 1.5 : 0, b / mx * H)).toFixed(1)}" width="${(bw - 1.2).toFixed(1)}" height="${Math.max(b ? 1.5 : 0, b / mx * H).toFixed(1)}"/>`).join("")}<path class="mk" d="M${at(M.avg)} -2V${H}"/><text x="${at(M.avg)}" y="-4" text-anchor="middle">average</text><path class="mk bad" d="M${at(M.p99)} -2V${H}"/><text x="${at(M.p99)}" y="-4" text-anchor="middle">p99</text></svg>` + latRow("Average", latMs(M.avg)) + latRow("Half are faster than (p50)", latMs(M.p50)) + latRow("1 in 100 is slower than (p99)", latMs(M.p99), "bad")];
  },
  cost: (c, M) => ["What it buys, what it costs", latRow("Can serve", latN(M.cap) + "/s", "good") + latRow("Room to spare", Math.round(100 - M.busy * 100) + "%", "good") + latRow("Servers", `${c.n} × $${latN(latCost(c) / c.n)} a month`)],
  road: (c, M) => ["Where the time goes", latRow("On the road", latMs(c.rtt), c.rtt > 150 ? "bad" : "") + latRow("In our servers", latMs(M.inUs)) + latRow(`${latN(LAT_PLACES[c.place].km * 2)} km there and back`, latMs(LAT_PLACES[c.place].km * 2 / LAT_KM) + " at best")],
  little: (c, M) => ["Little's law", `<p class="st-sum"><b>${latN(c.rps)}</b> a second × <b>${(M.avg / 1e3).toFixed(3)} s</b> each</p>` + latRow("In flight, on average", "≈ " + latN(M.flight), "good") + `<div class="st-row"><span>Counted on the board now</span><b data-live="now">–</b></div>`],
  fan: (c, M) => [`Each part is slow 1 time in 100`, [1, 6, 100].map((n) => latRow(n === 1 ? "Ask 1 part" : `Ask ${n} parts`, (100 * (1 - Math.pow(1 - LAT_SLOW_P, n))).toFixed(n === 100 ? 0 : 1) + "% of pages slow", n === 100 ? "bad" : "")).join("") + latRow("Measured here", (100 * M.slowPages).toFixed(1) + "%", "good")],
  disk: (c, M) => ["One disk, one commit at a time", latRow("A commit takes", latCommit(c).toFixed(1) + " ms") + latRow("So the most it can save", latN(M.dbCap) + " orders/s", M.dbBusy >= 1 ? "bad" : "good") + latRow("Orders arriving", latN(c.rps) + "/s")],
  batch: (c, M) => {
    const one = Object.assign({}, c, { rows: 1, hold: 0 });
    return [`Up to ${c.rows} orders per commit`, latRow("One by one", latN(latLoad(one).dbCap) + " orders/s") + latRow("Together", latN(M.dbCap) + " orders/s", "good") + latRow("The price: each waits up to", c.hold + " ms more")];
  },
  sum: (c, M) => ["The whole design", latRow("Serving", latN(c.rps) + "/s", "good") + latRow("Half answered in", latMs(M.p50)) + latRow("99% answered in", latMs(M.p99)) + latRow("Cost of the servers", "$" + latN(latCost(c)) + " a month")]
};
var stPct = (v) => isFinite(v) ? Math.round(v * 100) + "%" : "none left";
var stN = (v) => Math.round(v).toLocaleString("en");
SD_LIVE.latency = {
  base: LAT_BASE,
  solve: latSolve,
  scene: latScene,
  run: latRun,
  dots: latDots,
  diff: latDiff,
  panels: LAT_PANELS,
  fix: (c) => Object.assign({}, c, { rtt: c.near ? LAT_PLACES.London.rtt : LAT_PLACES[c.place].rtt, rows: c.save === "batch" ? 20 : 1, hold: c.save === "batch" ? 25 : 0, db: c.save && c.save !== "off" ? 1 : 0 }),
  cards: (c, M) => [
    { k: "p50", t: "Half answered in", v: M.stuck ? NaN : M.p50, fmt: (v) => isFinite(v) ? latMs(v) : "no limit", tone: M.stuck ? "bad" : "" },
    { k: "p99", t: M.stuck ? "A new request waits" : "Slowest 1% over", v: M.stuck ? NaN : M.p99, fmt: (v) => isFinite(v) ? latMs(v) : M.stuck ? "no limit" : "…", tone: M.stuck ? "bad" : M.p99 > 4 * (c.rtt + c.S) ? "warm" : "" },
    { k: "out", t: "Answered", v: M.out, fmt: (v) => stN(v) + "/s", tone: M.stuck ? "bad" : "" },
    { k: "busy", t: "Servers busy", v: M.busy, fmt: stPct, tone: M.busy >= 0.9 ? "bad" : M.busy >= 0.7 ? "warm" : "good" }
  ],
  operate: {
    start: { rps: 120, n: 1, near: 0, save: "off" },
    rps: [10, 1200],
    counts: [{ k: "n", t: "App servers", most: 6, down: "down" }],
    segs: [
      { k: "S", t: "Work per request", o: [[10, "10 ms"], [20, "20 ms"], [40, "40 ms"]] },
      { k: "place", t: "Users are in", o: [["London", "London"], ["York", "New York"], ["Sydney", "Sydney"]] },
      { k: "near", t: "Our servers are", when: (S) => S.place !== "London", o: [[0, "Only in London"], [1, "Near the users too"]] },
      { k: "fan", t: "Search parts asked per page", o: [[0, "None"], [2, "2"], [6, "6"]] },
      { k: "save", t: "Save every order", o: [["off", "No"], ["one", "One by one"], ["batch", "In batches"]] }
    ],
    panels: [["curve", "Busy or not"], ["tail", "Slow ones"], ["little", "Little's law"], ["road", "Time"]],
    why(c, M) {
      const up = c.n - c.down;
      if (!up) return "No server is left, so nothing is answered. Bring one back.";
      if (M.stuck && M.at === "db") return `The database can save **${stN(M.dbCap)}** orders a second and **${stN(c.rps)}** arrive. The app servers are fine; the line is now at the database. Save orders in batches.`;
      if (M.stuck) return `${up} server${up > 1 ? "s" : ""} can answer **${stN(M.cap)}** a second and **${stN(c.rps)}** arrive. The extra ${stN(c.rps - M.cap)} a second join a line that never gets shorter.`;
      if (M.busy >= 0.9) return `The workers are free only ${Math.max(1, Math.round(100 - M.busy * 100))}% of the time, so a small burst has nowhere to go. That is why the slowest 1% take **${latMs(M.p99)}** while half take ${latMs(M.p50)}.`;
      if (c.rtt > 60) return `The servers are only ${Math.round(M.busy * 100)}% busy. **${latMs(c.rtt)}** of every request is the road there and back, and no faster server can shorten it.`;
      if (c.fan) return `A page waits for the slowest of ${c.fan} search parts. **${(M.slowPages * 100).toFixed(1)}%** of pages met a slow part, although each part is slow only 1% of the time.`;
      if (c.rows > 1) return `Up to ${c.rows} orders share one commit, so the disk can save ${stN(M.dbCap)} a second. Each order waits up to ${c.hold} ms for company.`;
      return `At ${Math.round(M.busy * 100)}% busy a request almost always finds a free worker, so it takes little more than the road (${c.rtt} ms) and the work (${c.S} ms).`;
    },
    goals: [
      { text: "Raise the traffic until the line **never gets shorter**.", test: (c, M) => M.stuck && M.at === "app", win: "Past 100% busy, more arrives than leaves. Latency has no limit." },
      { text: "Serve **500** a second with the slowest 1% under **170 ms**, using at most **4** servers.", test: (c, M) => c.rps >= 500 && c.n <= 4 && c.S === 20 && !M.stuck && M.p99 < 170, win: "Adding servers did not make the work faster. It removed the waiting." },
      { text: "Keep 500 a second, then **kill a server** and stay under **90%** busy.", test: (c, M) => c.rps >= 500 && c.down > 0 && !M.stuck && M.busy < 0.9, win: "Spare servers are what you pay so that one failure is not an outage." },
      { text: "Users are in **Sydney**. Get half of the answers under **100 ms**.", test: (c, M) => c.place === "Sydney" && !M.stuck && M.p50 < 100, win: "More servers in London cannot do this. Only a shorter road can." },
      { text: "**Save every order** at **400** a second or more without a line at the database.", test: (c, M) => !!c.db && c.rps >= 400 && !M.stuck, win: "Batches trade a few milliseconds for many times the throughput." }
    ]
  }
};
export {
  LAT_BASE,
  LAT_KM,
  LAT_N,
  LAT_PANELS,
  LAT_PLACES,
  LAT_WORKERS,
  latCommit,
  latCost,
  latCurve,
  latDiff,
  latDots,
  latLoad,
  latMs,
  latRun,
  latScene,
  latSolve
};
