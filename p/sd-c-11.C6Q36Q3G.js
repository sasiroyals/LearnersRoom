import {
  SD_LIVE,
  kBars,
  kBusyCard,
  kCards,
  kDiff,
  kDots,
  kFail,
  kFailCard,
  kKeep,
  kLoad,
  kMs,
  kN,
  kP99,
  kPart,
  kPct,
  kPlay,
  kRow,
  kSpots,
  kStats
} from "./c.6UUDFSVQ.js";
import "./c.VLPCTJVS.js";
import {
  SD_CONCEPTS
} from "./c.LRI6WFBB.js";
import "./c.SYNBFMHN.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.heavy.11.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "connection-pooling": { "learn": { "idea": ["A database connection is expensive to create: TCP and TLS handshakes, authentication, and in PostgreSQL a new backend process with its own memory. Creating one per request adds milliseconds to every request and churns the database. A **connection pool** in the application opens a set of connections once and lends them out: borrow, run the query or transaction, give back.", "Size the pool with **Little's law**: connections busy = queries a second × time each holds a connection. Add headroom for bursts. A pool that is too small makes requests wait (watch the pool's wait time); one that is too big wastes database memory and can make the database slower, because beyond a few active connections per core they mostly contend for the same CPU, locks and disk.", "Every app server has its own pool, so total connections = app servers × pool size, and that grows when you scale out. PostgreSQL's default limit is 100. A **pooler** such as PgBouncer or Amazon RDS Proxy sits in between and multiplexes many client connections onto a few server connections, usually per transaction. For what pooling looks like inside the database itself, see the SQL track's connection pooling lesson."], "flow_title": "Sizing a pool", "flow": [{ "t": "Measure", "d": "queries/s and time each holds a connection" }, { "t": "Little's law", "d": "busy = rate × hold time" }, { "t": "Add headroom", "d": "bursts, slow queries" }, { "t": "Check the total", "d": "servers × pool ≤ database limit" }], "key": [{ "term": "Connection pool", "means": "A set of open connections reused across requests." }, { "term": "Borrow and return", "means": "A request takes an idle connection for its query or transaction, then gives it back." }, { "term": "Pool exhaustion", "means": "Every connection is in use, so new requests wait and may time out." }, { "term": "max_connections", "means": "The database's hard limit on simultaneous connections (PostgreSQL default 100)." }, { "term": "PgBouncer", "means": "A lightweight PostgreSQL connection pooler that shares few server connections among many clients." }, { "term": "Transaction pooling", "means": "A server connection is assigned only for the duration of a transaction, then returned." }], "numbers": ["A new PostgreSQL connection with TLS typically costs **several to tens of milliseconds** and a backend process using **several MB** of memory.", "PostgreSQL's default **max_connections is 100**; MySQL's default is **151**.", "A common starting pool size is about **(2 × cores) + disks** on the database side, then tune from measurements.", "2,000 queries a second × 5 ms = **10** busy connections (Little's law)."], "how_intro": "The three chapters on the left. Press Watch it to replay one.", "how": [{ "title": "Connections are expensive", "text": ["Each new connection repeats handshakes and login, and the database starts and stops a process each time. At high rates this costs both latency and database CPU.", "Keep connections open and reuse them."], "sim": "live" }, { "title": "Pools reuse them", "text": ["Borrow, query, return: no setup on the request path. Bursts wait briefly for a free connection.", "Set a borrow timeout and alert on wait time: a growing wait is the first sign of an undersized pool or slow queries."], "sim": "live" }, { "title": "Totals across the fleet", "text": ["Pools multiply with app servers. Autoscaling can push the total past the database's limit at the worst moment.", "Cap pool sizes from the total, or put PgBouncer or RDS Proxy in front so the database sees a fixed, small number."], "sim": "live" }], "choose": [{ "q": "A serverless function scales to 500 copies during a spike, each opening its own database connection. The database falls over. Fix?", "option": [{ "name": "A managed connection proxy (RDS Proxy, PgBouncer) between the functions and the database", "grade": "Strong", "text": "The database sees a bounded number of connections however many functions run.", "sim": "live" }, { "name": "Raise max_connections to 1,000", "grade": "Weak", "text": "Each connection costs memory and the database gets slower with many active ones; the next spike goes higher anyway." }, { "name": "Limit the function's concurrency", "grade": "Good", "text": "It protects the database, but rejects or delays traffic instead of serving it." }] }, { "q": "Queries take 4 ms; each app server does 1,000 a second; there are 8 app servers. Pool size per server?", "option": [{ "name": "100", "grade": "Weak", "text": "800 in total would exceed the database's limit, and most would sit idle." }, { "name": "About 8 to 10", "grade": "Strong", "text": "1,000 × 4 ms = 4 busy on average; 8 to 10 covers bursts. 8 servers × 10 = 80 total, under 100.", "sim": "live" }, { "name": "1", "grade": "Weak", "text": "Every request would queue behind the one before." }] }], "tradeoffs": [{ "choice": "Pool size", "pick": "Little's law plus headroom, with the fleet total under the limit", "over": 'large pools "to be safe"', "why": "Big pools waste database memory and make contention worse. The cost of small pools is occasional brief waits." }, { "choice": "Where pooling happens", "pick": "in the app, plus a pooler when the fleet is large or elastic", "over": "app pools only", "why": "A pooler keeps the database's connection count fixed as the app tier scales. The cost is one more component and, in transaction mode, no session features such as session-level prepared statements or advisory locks across transactions." }], "related": ["url-shortener", "payments"], "interview": { "intro": "Connection limits are a classic hidden bottleneck. Mentioning them when you scale the app tier shows real production experience.", "when": ["When you scale the app tier horizontally: say what happens to database connections.", "When using serverless functions with a relational database.", "When latency has a fixed overhead per request that does not depend on the query."], "say": [{ "weak": "We'll add app servers.", "strong": "Adding app servers multiplies connection pools; with 20 servers × 10 we'd pass PostgreSQL's 100, so we run PgBouncer in transaction mode with about 40 server connections." }, { "weak": "We use a connection pool.", "strong": "Each instance has a HikariCP pool of 10: 800 queries a second at 5 ms is 4 busy, so 10 covers bursts, and we alert when borrow wait exceeds 5 ms." }], "traps": ["Opening a connection per request.", "Forgetting that pool size multiplies by the number of app servers.", "Making pools huge, which slows the database instead of helping it."] }, "check": [{ "q": "Why is opening a new database connection per request slow?", "options": ["Queries run slower on new connections", "Handshakes, login and a new database process happen every time", "It is not slow"], "answer": 1, "why": "All that setup is paid on every request." }, { "q": "3,000 queries a second at 2 ms each. About how many connections are busy?", "options": ["6", "60", "1,500"], "answer": 0, "why": "3,000 × 0.002 = 6." }, { "q": "15 app servers with pools of 10 connect to PostgreSQL with the default limit. What happens?", "options": ["Fine", "150 exceeds 100; some connections are refused", "PostgreSQL raises the limit automatically"], "answer": 1, "why": "Totals multiply across servers." }, { "q": "What does PgBouncer in transaction mode do?", "options": ["Caches query results", "Lends a real database connection to a client only for the length of a transaction", "Shards the database"], "answer": 1, "why": "Many client connections share a few server connections." }] }, "sim": [{ "id": "live", "title": "Connection pooling, live", "live": "connection-pooling", "intro": "Larder is an app for recipes and shopping lists. Every tap needs one short query. Follow what happens between the app server and its database, long before the query starts. Everything on the board is a running model.", "outro": "You stopped paying for a login on every tap, sized the pool with one multiplication, hit the database's own limit and shared a few connections among many. Now operate it yourself.", "step": [{ "from": "client", "to": "app", "msg": "One tap", "kind": "how it works", "t": "Knock, log in, ask, leave", "say": "A cook taps a recipe. The app server opens a connection to the database: hello, encryption, login. Only then does it ask its question, and then it hangs up. The purple dots are all of that opening.", "idea": "The query takes 5 ms. Getting ready to ask it takes 30.", "set": { "rps": 50 }, "panel": "cost" }, { "from": "client", "to": "app", "msg": "Dinner time", "kind": "problem", "t": "The database is busy opening doors", "say": "At dinner 950 taps a second arrive. For each one the database starts a new process and checks a password, and that is almost **half** of its work. It can no longer keep up, although the queries alone would fit.", "idea": "Work done around the work also fills a machine.", "set": { "rps": 950 }, "panel": "cost" }, { "from": "client", "to": "app", "msg": "A pool", "kind": "solution", "t": "Keep some open and lend them out", "say": "The app server now opens ten connections once and keeps them. A request **borrows** one, asks, and gives it back. No hello, no login. Answers are faster and the same database has room again.", "idea": "A connection pool pays the opening cost once instead of every time.", "set": { "pool": 10 }, "panel": "cost" }, { "from": "client", "to": "app", "msg": "How many?", "kind": "insight", "t": "How many do we really use?", "say": "Multiply: 950 queries a second × 0.006 seconds each is fewer than six connections in use at once. Ten is enough, with a little room for bursts.", "idea": "Rate × time gives the size of a pool too.", "panel": "little" }, { "from": "client", "to": "app", "msg": "Too small", "kind": "problem", "t": "Too few, and the line is in the app", "say": "Someone sets the pool to four. Now requests wait for a connection while the database sits half idle. It looks like a slow database, and it is not.", "idea": "When a pool is too small, the wait is in front of it, not behind it.", "set": { "pool": 4 }, "panel": "sizes" }, { "from": "client", "to": "app", "msg": "Too big", "kind": "trade-off", "t": "Fifty is not faster than ten", "say": "So someone sets it to fifty. Nothing gets faster: the database has eight cores, and it can only do eight things at the same moment however many connections are open.", "idea": "More connections do not add cores. They only add memory and noise.", "set": { "pool": 50 }, "panel": "sizes" }, { "from": "client", "to": "app", "msg": "More servers", "kind": "problem", "t": "Every server brings its own pool", "say": "Larder grows to six app servers with 20 connections each. That is 120, and the database allows **100**. The last server is refused, so every tap that lands on it fails.", "idea": "Pools multiply. Count servers × connections before you add a server.", "set": { "pool": 20, "n": 6, "rps": 1200 }, "panel": "wall" }, { "from": "client", "to": "app", "msg": "Smaller pools", "kind": "solution", "t": "Divide what there is", "say": "Ten each makes sixty, and everyone gets in. Each server needs only two or three at a time anyway, so nobody misses the rest.", "idea": "The limit belongs to the database. The pools share it.", "set": { "pool": 10 }, "panel": "wall" }, { "from": "client", "to": "app", "msg": "More still", "kind": "problem", "t": "And then it happens again", "say": "A busy season brings autoscaling and twelve servers. 12 × 10 = 120, over the limit once more. Making pools smaller for every new server cannot go on for ever.", "idea": "A limit that depends on how many servers you run will surprise you.", "set": { "n": 12 }, "panel": "wall" }, { "from": "client", "to": "app", "msg": "A pooler", "kind": "solution", "t": "Put one pool in front of the database", "say": "A **pooler** such as PgBouncer stands between them. All twelve servers may keep ten open to it, and it lends out just **16** real connections, one query at a time.", "idea": "Many borrowed connections, few real ones.", "set": { "mid": 1 }, "panel": "wall" }, { "from": "client", "to": "app", "msg": "It breaks", "kind": "trade-off", "t": "One more part that can fail", "say": "The pooler crashes. The database is healthy and the servers are healthy, but nothing connects them. Every part you add to the path has to be as reliable as the path.", "idea": "If everything goes through it, run more than one.", "set": { "middown": 1 }, "panel": "wall" }, { "from": "client", "to": "app", "msg": "The whole design", "kind": "complete design", "t": "The design for the busy season", "say": "Follow one tap: a borrowed connection to one of two poolers, a real one for five milliseconds, and back. Fourteen servers share 16 real connections, and either pooler can fail.", "idea": "Open once, lend often, count the total, and share when there are many.", "set": { "middown": 0, "mid": 2, "n": 14, "rps": 1300 }, "panel": "sum" }] }], "play": { "intro": "App servers run queries through PgBouncer to PostgreSQL. Push the traffic and see where it stops.", "rps": 1e3, "flow": [{ "name": "Queries through the pooler", "share": 1, "path": ["client", "app", "bouncer", "db"] }], "node": [{ "id": "app", "cap": 1500 }, { "id": "bouncer", "cap": 3e4, "max": 4 }, { "id": "db", "cap": 6e3, "max": 6 }], "goal": [{ "text": "Push traffic until the **App servers** pass 100%.", "overload": "app", "hold": 2 }, { "text": "Serve **15,000** requests a second with p95 under **100 ms** and under **1%** errors.", "rps": 15e3, "p95": 100, "err": 1 }, { "text": "At **3,000** a second, **kill a server** and keep errors under **1%**.", "rps": 3e3, "killed": true, "err": 1 }] } } });

// src/js/14-connection-pooling.js
{
  let run = function(c, n, seed, keep = true) {
    let P, db, mid;
    return kPlay({
      n,
      rate: c.rps,
      seed,
      keep,
      look: 3,
      setup(s) {
        P = Array.from({ length: c.n }, (_, i) => s.st(id(c, i), given(c, i)));
        db = s.st("db", CORES);
        mid = s.st("mid", REAL);
      },
      *make(r, s) {
        const i = Math.floor(s.R() * c.n), me = id(c, i), home = function* (cls) {
          yield ["back", "u", me, RTT / 2, cls];
        };
        yield ["go", "u", me, RTT / 2];
        if (c.pool) {
          if (!P[i].c) {
            r.bad = 1;
            yield ["go", me, "db", 0.5];
            yield ["back", me, "db", 0.5, "fail"];
            yield* home("fail");
            return;
          }
          yield ["take", P[i], "u"];
          if (c.mid) {
            yield ["go", me, "mid", 0.3, "ask"];
            if (c.middown >= c.mid) {
              r.bad = 1;
              yield ["back", me, "mid", 0.3, "fail"];
              s.free(P[i]);
              yield* home("fail");
              return;
            }
            yield ["take", mid, me];
            yield ["go", "mid", "db", 0.5, "ask"];
            yield ["in", db, s.exp(QUERY), "mid", "ask"];
            yield ["back", "mid", "db", 0.5];
            s.free(mid);
            yield ["back", me, "mid", 0.3];
          } else {
            yield ["go", me, "db", 0.5, "ask"];
            yield ["in", db, s.exp(QUERY), me, "ask"];
            yield ["back", me, "db", 0.5];
          }
          s.free(P[i]);
        } else {
          yield ["go", me, "db", SHAKE / 2, "up"];
          yield ["in", db, LOGIN, me, "up"];
          yield ["back", me, "db", SHAKE / 2, "up"];
          yield ["go", me, "db", 0.5, "ask"];
          yield ["in", db, s.exp(QUERY), me, "ask"];
          yield ["back", me, "db", 0.5];
        }
        yield* home();
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", tight ? "Cooks" : "Home cooks", 0, 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c), last = c.mid ? "mid" : "db", words = c.pool ? `${c.pool} open` : "opens one each time", over = M.stuck && M.at === "pool";
    if (many(c)) {
      N.push(kPart("s0", "app", `${tight ? "Apps" : "App servers"} ×${c.n}`, 3.7, 0, { n: Math.min(6, c.n), tag: c.pool + " open each", state: M.refused ? "hot" : over ? "over" : "ok" }));
      E.push(["u", "s0"], ["s0", last]);
    } else kSpots(c.n).forEach(([dx, y], i) => {
      const none = c.pool && !given(c, i);
      N.push(kPart("s" + i, "app", c.n === 1 ? "App server" : "App " + (i + 1), 3.7 + dx, y, { tag: none ? "Refused" : words, state: none || over ? "over" : "ok" }));
      E.push(["u", "s" + i], ["s" + i, last]);
    });
    if (c.mid) {
      N.push(kPart("mid", "gateway", c.mid > 1 ? tight ? "Poolers" : `Pooler ×${c.mid}` : "Pooler", 6.6, 0, { n: c.mid, down: c.middown, state: c.middown >= c.mid ? "dead" : "ok", tag: c.middown >= c.mid ? "Down" : REAL + " real ones" }));
      E.push(["mid", "db"]);
    }
    N.push(kPart("db", "sql", "Database", c.mid ? 9.4 : 7.4, 0, kLoad(M.busy)));
    return { nodes: N, edges: E };
  };
  const RTT = 40, CORES = 8, QUERY = 5, LOGIN = 4, SHAKE = 26, MAX = 100, REAL = 16;
  const base = { rps: 50, n: 1, pool: 0, mid: 0, middown: 0 };
  const opened = (c) => c.mid ? REAL : c.n * c.pool, given = (c, i) => c.mid ? c.pool : Math.max(0, Math.min(c.pool, MAX - i * c.pool)), refused = (c) => c.pool && !c.mid ? Array.from({ length: c.n }, (_, i) => given(c, i)).filter((v) => !v).length / c.n : 0;
  const many = (c) => c.n > 4, id = (c, i) => "s" + (many(c) ? 0 : i), hold = (c) => QUERY + 1 + (c.mid ? 0.6 : 0);
  const solve = kKeep((c) => {
    const each = c.pool ? QUERY : QUERY + LOGIN, dbCap = CORES * 1e3 / each, ok = 1 - refused(c), dead = c.mid && c.middown >= c.mid;
    const slots = c.pool ? Math.min(...Array.from({ length: c.n }, (_, i) => given(c, i)).filter(Boolean)) : 0, poolCap = c.pool ? slots * c.n * 1e3 / hold(c) : Infinity, midCap = c.mid ? REAL * 1e3 / (QUERY + 1) : Infinity;
    const o = { dbCap, busy: dead ? 0 : c.rps * ok / dbCap, poolBusy: c.pool ? c.rps / poolCap : 0, open: c.pool ? opened(c) : c.rps * (SHAKE + each + 1) / 1e3, inUse: c.rps * (c.pool ? QUERY + 1 : SHAKE + each + 1) / 1e3, refused: refused(c), each };
    const cap = Math.min(dbCap / Math.max(ok, 1e-9), poolCap, midCap);
    if (c.rps >= cap && !dead) return Object.assign(o, { stuck: true, cap, out: cap, at: cap === poolCap ? "pool" : "db", bad: refused(c) });
    return Object.assign(kStats(run(c, 2e4, 7, false), c.rps), o, { cap });
  });
  const PANELS = {
    cost: (c, M) => ["What one request costs", kRow("Open a connection", c.pool ? "already open" : SHAKE + LOGIN + " ms", c.pool ? "good" : "bad") + kRow("The query itself", QUERY + " ms") + kRow("Database work", M.each + " ms", c.pool ? "good" : "bad") + kRow("So it can answer", kN(M.dbCap) + "/s")],
    little: (c, M) => ["How many are really in use?", `<p class="st-sum"><b>${kN(c.rps)}</b> a second × <b>${(QUERY + 1) / 1e3} s</b> each</p>` + kRow("In use, on average", M.inUse.toFixed(1), "good") + kRow("Kept open", M.open)],
    sizes: (c) => ["Slowest 1% by pool size", kBars([4, 6, 10, 20, 50].map((k) => {
      const M = solve(Object.assign({}, c, { pool: k }));
      return [k + " open", M.stuck ? Infinity : M.p99, M.stuck ? "no limit" : kMs(M.p99), M.stuck ? "bad" : "", k === c.pool];
    }))],
    wall: (c, M) => ["The database counts too", kRow("App servers", c.n) + kRow(c.mid ? "Asked of the pooler" : "Connections wanted", `${c.n} × ${c.pool} = ${c.n * c.pool}`, !c.mid && c.n * c.pool > MAX ? "bad" : "") + kRow("Open at the database", Math.min(MAX, M.open), "good") + kRow("It allows", MAX)],
    sum: (c, M) => ["The whole design", kRow("Serving", kN(c.rps) + "/s", "good") + kRow("App servers", c.n) + kRow("Connections at the database", `${M.open} of ${MAX}`) + kRow("Database busy", kPct(M.busy))]
  };
  SD_LIVE["connection-pooling"] = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    slow: 40,
    legend: [["up", "opening a connection"], ["fail", "refused"]],
    warm: () => 500,
    cards: (c, M) => kCards(M, [{ k: "open", t: "Connections open", v: Math.min(MAX, M.open), fmt: (v) => `${Math.round(v)} of ${MAX}`, tone: !c.mid && c.pool * c.n > MAX ? "bad" : "" }, M.bad ? kFailCard(M.bad) : kBusyCard(M.busy, "Database busy")]),
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Traffic", (v) => kN(v) + "/s"], ["n", "App servers"], ["pool", "Kept open by each", (v) => v || "none"], [(c) => c.mid ? c.mid - c.middown : 0, "Poolers working"]], [["Database busy", (M) => M.busy, kPct, true], ["Half answered in", (M) => M.stuck ? Infinity : M.p50, (v) => v === Infinity ? "no limit" : kMs(v), true], kP99, kFail]),
    operate: {
      start: { rps: 700, n: 1, pool: 0 },
      rps: [20, 3e3],
      counts: [{ k: "n", t: "App servers", most: 16 }, { k: "mid", t: "Poolers", unit: "pooler", least: 0, most: 2, down: "middown", when: (S) => S.pool > 0 }],
      segs: [{ k: "pool", t: "Connections each server keeps open", o: [[0, "None"], [2, "2"], [4, "4"], [10, "10"], [20, "20"], [50, "50"]] }],
      panels: [["cost", "Cost"], ["little", "In use"], ["wall", "The limit"]],
      why(c, M) {
        if (c.mid && c.middown >= c.mid) return "Every query goes through the pooler, and it is down. The database is fine and nobody can reach it. Run two.";
        if (M.refused) return `${c.n} servers × ${c.pool} connections = **${c.n * c.pool}**, and the database allows ${MAX}. The last ones are refused, so **${kPct(M.bad)}** of requests fail. Keep fewer open, or put a pooler in between.`;
        if (M.stuck && M.at === "pool") return `${c.pool * c.n} connections, each busy for ${hold(c).toFixed(1)} ms a query, can carry **${kN(M.cap)}** queries a second. The database is only ${kPct(Math.min(1, M.cap / M.dbCap))} busy, but requests cannot get to it.`;
        if (M.stuck) return `The database can do **${kN(M.dbCap)}** a second${c.pool ? "" : `, because ${LOGIN} of every ${LOGIN + QUERY} ms go into logging in, not into queries`}. ${kN(c.rps)} arrive.`;
        if (!c.pool) return `Every request opens its own connection: hello, encryption, login. That is **${SHAKE + LOGIN} ms** before a query of ${QUERY} ms, and the database does ${LOGIN} ms of extra work each time.`;
        return `Connections are already open, so a request borrows one and gives it back. On average only **${M.inUse.toFixed(1)}** are in use, out of ${M.open} open. The database is ${kPct(M.busy)} busy with queries, not logins.`;
      },
      goals: [
        { text: "Serve **1,200** a second from **one** server with the slowest 1% under **100 ms**.", test: (c, M) => c.n === 1 && c.rps >= 1200 && !M.stuck && M.p99 < 100, win: "The database does queries now, not logins." },
        { text: "Grow to **8 servers** or more and make the database **refuse** some of them.", test: (c, M) => c.n >= 8 && M.refused > 0, win: "Every new app server brings its whole pool. The database has one limit for all of them." },
        { text: "Keep those servers with **10 or more** connections each, and lose **nothing**.", test: (c, M) => c.n >= 8 && c.pool >= 10 && c.n * c.pool > MAX && !M.stuck && M.bad < 1e-3, win: "The pooler lends a few real connections to very many borrowed ones." }
      ]
    }
  };
}
