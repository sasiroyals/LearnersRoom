import "./c.N4CWPI3L.js";
import {
  SD_LIVE,
  kBars,
  kBusyCard,
  kCards,
  kDiff,
  kDots,
  kFail,
  kFailCard,
  kGrow,
  kKeep,
  kLoad,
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

// src/js/gen/design.SD_CONCEPTS.heavy.10.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "client-server": { "learn": { "idea": ["The web runs on one simple pattern: a **client** sends a request and a **server** sends a reply. The client is whatever starts the conversation: a browser, a phone app, or another server calling an API. The server waits for requests and answers them. A server is just a program listening on a network address; the word is also used for the machine it runs on.", "Real systems split the server side into **tiers**, each with one job. A **web server** (NGINX, Apache) is excellent at holding many connections, handling HTTPS and sending files. An **application server** runs your code and business rules. A **database server** stores the data durably and handles many readers and writers safely.", "Splitting them lets each tier grow on its own (add app servers when code is the bottleneck), fail on its own (a crashed app server does not take the database with it), and be protected on its own (only the app servers may talk to the database). Small apps often run all three on one machine; the roles are still there, just sharing a box."], "flow_title": "Who does what", "flow": [{ "t": "Client", "d": "asks; shows the answer" }, { "t": "Web server", "d": "connections, HTTPS, files" }, { "t": "App server", "d": "your code and rules" }, { "t": "Database server", "d": "keeps data safe and consistent" }], "key": [{ "term": "Client", "means": "The side that starts a request: a browser, an app, or another service." }, { "term": "Server", "means": "A program that listens on an address and answers requests. Also the machine it runs on." }, { "term": "Web server", "means": "Handles connections, HTTPS and static files, and forwards dynamic requests. NGINX and Apache are web servers." }, { "term": "Application server", "means": "Runs the application's code: authentication, business rules, building replies." }, { "term": "Database server", "means": "Stores data durably and answers queries, keeping concurrent changes safe." }, { "term": "Tier", "means": "A layer of servers that all do the same job and can be scaled together." }, { "term": "Static and dynamic content", "means": "Static is the same for everyone (images, CSS). Dynamic is built per request from code and data." }, { "term": "502 Bad Gateway", "means": "The server you reached is fine, but the server behind it did not answer properly." }], "numbers": ["A web server like NGINX serves **tens of thousands** of small static files a second on a few cores.", "One application server typically handles **hundreds to a few thousand** dynamic requests a second, depending on the code.", "A static page or image usually makes up **most** of the requests a browser sends for one page view.", "Between servers in one data centre a call adds about **0.5 to 1 ms**."], "how_intro": "The three chapters on the left, in words. Press Watch it to replay one.", "how": [{ "title": "One request, three servers", "text": ["The client only knows one address. The web server takes the request and decides: a file it can send, or something that needs code. Dynamic requests go to the application server, which asks the database and builds the reply.", "Each hop inside the data centre is under a millisecond; the database read and your code are where the time goes."], "sim": "live" }, { "title": "Static files skip the expensive tiers", "text": ["Images, stylesheets and scripts are identical for every visitor, so the web server sends them without involving your code. Most requests for a page are files like these.", "Later this job often moves further out, to a CDN near the user, and the files to object storage."], "sim": "live" }, { "title": "Separate tiers fail separately", "text": ["When the application crashes, the web server is still up: it can return a clear 502, keep serving files and wait for the application to come back. A 502 points at the tier behind the web server; a 504 means it answered too slowly.", "Running two or more application servers behind the web server (or a load balancer) means one crash goes unnoticed by users."], "sim": "live" }], "choose": [{ "q": "A small new product has 200 users. How would you deploy it?", "option": [{ "name": "Web, app and database on one machine, with backups", "grade": "Strong", "text": "Cheapest and simplest. The roles are still separate programs, so moving the database to its own machine later is easy when load or safety needs it." }, { "name": "Separate tiers across three regions from day one", "grade": "Weak", "text": "Months of extra work and cost for traffic that one small machine can serve." }, { "name": "Only an app server; the code writes JSON files for data", "grade": "Weak", "text": "You lose safe concurrent writes, queries and crash recovery, which is exactly what a database server is for." }] }, { "q": "Pages are slow. The app servers sit at 15% CPU, the database at 95%. What do you do?", "option": [{ "name": "Add more app servers", "grade": "Weak", "text": "They are already mostly idle; more of them would send even more queries to the busy database." }, { "name": "Look at the database: slow queries, missing indexes, then caching or read replicas", "grade": "Strong", "text": "The busy tier is the bottleneck. Fixing it there helps every page." }, { "name": "Move the database onto the app servers", "grade": "Weak", "text": "It would compete with your code for the same CPU and memory, and every app server would have its own copy of the data." }] }], "tradeoffs": [{ "choice": "Where the tiers run", "pick": "separate machines once load or safety needs it", "over": "everything on one box forever", "why": "Each tier then scales and fails on its own. The cost is a network hop of about a millisecond, and more machines to run." }, { "choice": "Who sends static files", "pick": "the web server (later a CDN)", "over": "the application code", "why": "Files are cheap to send from a web server and expensive to push through application code." }], "related": ["url-shortener", "photo-sharing"], "interview": { "intro": 'Interviewers rarely ask "what is a web server", but every design you draw starts with clients, a web or load-balancing tier, application servers and storage. Naming the tiers and their jobs is how you show you know where work and failures land.', "when": ["At the start of any design: draw the client, the entry point, the application tier and the data tier before anything else.", "When asked where a bottleneck is: say which tier's resources run out, and why.", "When asked how to scale: say which tier you scale and what that needs (stateless app servers, a database that can take more load)."], "say": [{ "weak": "The client calls the server, which talks to the database.", "strong": "Clients hit NGINX, which terminates TLS and serves static assets, and forwards API calls to a stateless application tier; that tier is the only thing allowed to reach PostgreSQL." }, { "weak": "We'll add more servers if it's slow.", "strong": "I'd check which tier saturates first. If the app tier is CPU-bound I add instances; if the database is, adding app servers only adds load, so I'd look at queries, indexes and caching." }], "traps": ["Letting clients talk to the database directly: no place for rules, security or scaling.", "Scaling the tier that is not the bottleneck.", 'Forgetting that "one server" in a small design still contains all three roles.'] }, "check": [{ "q": "Which server usually sends images and CSS?", "options": ["The database server", "The web server (or a CDN in front of it)", "The application server"], "answer": 1, "why": "They are the same for everyone, so they need no code or data." }, { "q": "The user sees 502 Bad Gateway. What does it tell you?", "options": ["The user's internet is down", "The web server is up but the server behind it did not answer properly", "The database rejected a query"], "answer": 1, "why": "502 is reported by a server acting as a gateway or proxy about the server behind it." }, { "q": "Why split the application and the database onto different machines?", "options": ["So each can grow, fail and be secured on its own", "Because databases cannot run on Linux", "It always makes requests faster"], "answer": 0, "why": "Separation adds a small network hop but lets each tier scale and fail independently." }, { "q": "App servers are idle and the database is overloaded. Adding app servers will…", "options": ["Fix it", "Make it worse or change nothing, since more app servers send more queries", "Move load off the database"], "answer": 1, "why": "Always scale the tier that is the bottleneck." }] }, "sim": [{ "id": "live", "title": "Clients, servers and tiers, live", "live": "client-server", "intro": "Potluck is a small site for recipes. It begins on one machine, as many sites do. Watch that machine fill up, and see how its jobs move apart, one after another. Everything on the board is a running model.", "outro": "You found three jobs in one machine, gave each its own place, and added hands only where they were missing. Now build it yourself.", "step": [{ "from": "client", "to": "web", "msg": "Ask and answer", "kind": "how it works", "t": "One side asks, the other answers", "say": "A cook opens a recipe. The browser is the **client**: it asks. The machine at Potluck is the **server**: it answers. First comes the page, then the five files it needs, such as pictures and styles.", "idea": "A client starts the talk. A server waits to be asked.", "set": { "rps": 20 } }, { "from": "client", "to": "web", "msg": "Three jobs", "kind": "insight", "t": "One machine, three jobs", "say": "Behind one page there are three kinds of work. **Files** are handed out as they are. The **program** builds the page. The **data** is looked up. Together they take about 28 ms.", "idea": "Files, program, data: nearly every site has these three.", "panel": "jobs" }, { "from": "client", "to": "web", "msg": "A busy Sunday", "kind": "problem", "t": "Everything fills up together", "say": "150 cooks a second. The machine can do about 145. All three jobs stand in the same line, so even a tiny picture waits behind a long calculation.", "idea": "When jobs share a machine, the slowest one makes all of them wait.", "set": { "rps": 150 }, "panel": "grow" }, { "from": "client", "to": "web", "msg": "The data moves", "kind": "solution", "t": "The data gets its own machine", "say": "The database moves out. The two machines talk over a short cable, which costs about 1 ms. The first machine has less to do, and there is room again.", "idea": "Splitting a machine buys room for a little extra travel.", "set": { "split": 1 }, "panel": "tiers" }, { "from": "client", "to": "web", "msg": "Busier", "kind": "problem", "t": "The first machine is full again", "say": "Now 200 a second. The database is relaxed, but the first machine still builds pages **and** hands out files. More memory for the data would not help here.", "idea": "Look which part is full before you change anything.", "set": { "rps": 200 }, "panel": "tiers" }, { "from": "client", "to": "web", "msg": "Three tiers", "kind": "solution", "t": "Each job in its own place", "say": "A web server takes the files and passes on only the questions that need thinking. The app server only thinks. The database only remembers. These layers are called **tiers**.", "idea": "Give each kind of work a machine that does only that.", "set": { "split": 2 }, "panel": "tiers" }, { "from": "client", "to": "web", "msg": "More of one", "kind": "solution", "t": "Add only what is missing", "say": "At 450 a second the app server alone would be far too small. So there are now three, and nothing else changed. They are all alike and keep nothing for themselves.", "idea": "Tiers let you grow one part without touching the others.", "set": { "rps": 450, "app": 3 }, "panel": "tiers" }, { "from": "client", "to": "web", "msg": "One breaks", "kind": "problem", "t": "An app server dies", "say": "One of the three stops. The other two take its cooks, but it gets tight: they are now 84% busy. Nobody saw an error.", "idea": "Two of the same are safer than one that is twice as big.", "set": { "down": 1 }, "panel": "broke" }, { "from": "client", "to": "web", "msg": "The data breaks", "kind": "problem", "t": "And if the database dies?", "say": "The web server still hands out files and the app servers still run. But every page needs data, and there is one database. So every page fails.", "idea": "Ask of each tier: what happens when it is gone?", "set": { "down": 0, "dbdown": 1 }, "panel": "broke" }, { "from": "client", "to": "web", "msg": "The whole design", "kind": "complete design", "t": "The design you will meet everywhere", "say": "Clients ask. A web server hands out files. Four equal app servers think. One database remembers, and it is the part to protect next.", "idea": "Client, web, app, data. Most designs in this course begin here.", "set": { "dbdown": 0, "app": 4 }, "panel": "sum" }] }], "play": { "intro": "Pages go web server → app server → database; static files are answered by the web server alone. Push the traffic and see which tier saturates first.", "rps": 800, "flow": [{ "name": "Static files", "share": 0.6, "path": ["client", "web", "files"] }, { "name": "Product pages", "share": 0.4, "path": ["client", "web", "app", "db"] }], "node": [{ "id": "web", "cap": 2e4, "max": 10 }, { "id": "files", "cap": 5e4, "ms": 1, "cost": 20 }, { "id": "app", "cap": 1e3 }, { "id": "db", "cap": 4e3, "max": 8 }], "goal": [{ "text": "Push traffic until the **App server** goes past 100%.", "overload": "app", "hold": 2, "win": "The application tier runs your code, so it fills up long before the web server does." }, { "text": "Serve **8,000** requests a second with p95 under **150 ms** and under **1%** errors.", "rps": 8e3, "p95": 150, "err": 1, "win": "Each tier was sized for its own share of the work: most requests never reach the app server at all." }, { "text": "At **2,000** a second, **kill a server** and keep errors under **1%**.", "rps": 2e3, "killed": true, "err": 1 }] } } });

// src/js/14-client-server.js
{
  let run = function(c, n, seed, keep = true) {
    let S = {}, A = [];
    return kPlay({
      n,
      rate: c.rps,
      seed,
      keep,
      look: 3,
      setup(s) {
        S = { one: s.st("one", W), web: s.st("web", W), db: s.st("db", W) };
        A = Array.from({ length: Math.max(0, c.app - c.down) }, () => s.st("app", W));
      },
      *make(r, s) {
        const door = c.split < 2 ? "one" : "web", D = S[door], dead = c.split < 2 && c.down;
        const no = function* () {
          r.bad = 1;
          yield ["back", "u", door, RTT / 2, "fail"];
        };
        yield ["go", "u", door, RTT / 2];
        if (dead) {
          yield* no();
          return;
        }
        if (c.split === 2) {
          if (!A.length) {
            yield* no();
            return;
          }
          let x = A[Math.floor(s.R() * A.length)];
          A.forEach((y) => {
            if (y.busy + y.q.length < x.busy + x.q.length) x = y;
          });
          yield ["go", "web", "app", HOP / 2];
          yield ["in", x, s.exp(APP), "web"];
        } else yield ["in", D, s.exp(APP), "u"];
        const from = c.split === 2 ? "app" : "one";
        if (c.split) {
          yield ["go", from, "db", HOP / 2, "ask"];
          if (c.dbdown) {
            yield* no();
            return;
          }
          yield ["in", S.db, s.exp(DB), from, "ask"];
          yield ["back", from, "db", HOP / 2];
        } else {
          if (c.dbdown) {
            yield* no();
            return;
          }
          yield ["in", D, s.exp(DB), null];
        }
        if (c.split === 2) yield ["back", "web", "app", HOP / 2];
        yield ["back", "u", door, RTT / 2];
        yield ["all", Array.from({ length: FILES }, function* () {
          yield ["go", "u", door, RTT / 2, "row"];
          yield ["in", D, s.exp(FILE), "u", "row"];
          yield ["back", "u", door, RTT / 2];
        })];
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", "Cooks", 0, 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c), L = (k) => M.of[k] >= 1 ? kLoad(1) : kLoad(M.of[k]), dead = { state: "dead", tag: "Down" };
    if (c.split < 2) {
      N.push(kPart("one", "app", c.split ? tight ? "Files, app" : "Files and app" : "One machine", 3.6, 0, c.down ? dead : Object.assign({ pips: 1 }, L("one"))));
      E.push(["u", "one"]);
    } else {
      N.push(kPart("web", "web", tight ? "Web" : "Web server", 2.9, 0, L("web")));
      N.push(kPart("app", "app", c.app > 1 ? `${tight ? "App" : "App servers"} ×${c.app}` : tight ? "App" : "App server", 5.7, tight ? 1.4 : 0, c.app <= c.down ? Object.assign({ n: Math.min(6, c.app), down: c.down }, dead) : Object.assign({ n: Math.min(6, c.app), down: c.down }, L("app"))));
      E.push(["u", "web"], ["web", "app"]);
    }
    if (c.split) {
      N.push(kPart("db", "sql", "Database", c.split === 2 ? 8.5 : 7, 0, c.dbdown ? dead : L("db")));
      E.push([c.split === 2 ? "app" : "one", "db"]);
    }
    return { nodes: N, edges: E };
  };
  const RTT = 40, W = 4, FILES = 5, FILE = 1.5, APP = 15, DB = 5, HOP = 1;
  const base = { rps: 20, split: 0, app: 1, down: 0, dbdown: 0 };
  const jobs = (c) => c.split === 0 ? { one: FILES * FILE + APP + DB } : c.split === 1 ? { one: FILES * FILE + APP, db: DB } : { web: FILES * FILE, app: APP, db: DB };
  const cap = (c) => {
    const J = jobs(c), o = {};
    Object.keys(J).forEach((k) => o[k] = (k === "app" ? Math.max(0, c.app - c.down) : k === "one" ? c.down ? 0 : 1 : c.dbdown ? 0 : 1) * W * 1e3 / J[k]);
    if (o.web === 0) o.web = W * 1e3 / J.web;
    if (c.split === 2) o.web = W * 1e3 / J.web;
    return o;
  };
  const solve = kKeep((c) => {
    const C = cap(c), all = Object.assign({}, C), busy = {};
    Object.keys(C).forEach((k) => busy[k] = C[k] ? c.rps / C[k] : 0);
    const dead = c.dbdown || (c.split < 2 ? c.down : c.app <= c.down), o = { cap: Math.min(...Object.values(all).filter((v) => v > 0)), busy: Math.max(...Object.values(busy)), of: busy, machines: c.split === 0 ? 1 : c.split === 1 ? 2 : 2 + c.app };
    o.at = Object.keys(busy).sort((a, b) => busy[b] - busy[a])[0];
    if (!dead && o.busy >= 1) return Object.assign(o, { stuck: true, out: o.cap, bad: 0 });
    return Object.assign(kStats(run(c, 16e3, 7, false), c.rps), o);
  });
  const NAMES = { one: "One machine", web: "Web server", app: "App servers", db: "Database" };
  const PANELS = {
    jobs: () => ["The work behind one page", kBars([[`${FILES} files`, FILES * FILE, FILES * FILE + " ms"], ["The program", APP, APP + " ms", "", true], ["The data", DB, DB + " ms"]]) + kRow("Together", FILES * FILE + APP + DB + " ms")],
    grow: (c, M) => ["If it stays like this", kGrow(c.rps, M.cap)],
    tiers: (c, M) => ["How busy is each part?", kBars(Object.keys(M.of).map((k) => [NAMES[k], Math.min(1, M.of[k]), kPct(M.of[k]), M.of[k] >= 0.9 ? "bad" : "", k === M.at])) + kRow("First to fill up", NAMES[M.at], "")],
    broke: (c, M) => ["What still works?", kRow("The files", c.split === 2 || !c.down ? "yes" : "no", c.split === 2 || !c.down ? "good" : "bad") + kRow("The program", (c.split === 2 ? c.app > c.down : !c.down) ? "yes" : "no", (c.split === 2 ? c.app > c.down : !c.down) ? "good" : "bad") + kRow("The data", c.dbdown || !c.split && c.down ? "no" : "yes", c.dbdown || !c.split && c.down ? "bad" : "good") + kRow("Pages that fail", kPct(M.bad), M.bad ? "bad" : "good")],
    sum: (c, M) => ["The whole design", Object.keys(M.of).map((k) => kRow(NAMES[k], kPct(M.of[k]) + " busy")).join("") + kRow("Machines", M.machines)]
  };
  SD_LIVE["client-server"] = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    legend: [["ask", "a query"], ["fail", "failed"]],
    cards: (c, M) => kCards(M, [kBusyCard(M.busy, "Busiest part"), kFailCard(M.bad)]),
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Pages", (v) => kN(v) + "/s"], ["split", "Machines for", (v) => ["everything: one", "data, and the rest", "files, program, data"][v]], [(c) => c.split === 2 ? c.app - c.down : null, "App servers working"], ["dbdown", "The database", (v) => v ? "down" : "works"]], [["It can carry", (M) => M.cap, (v) => kN(v) + "/s"], ["Busiest part", (M) => M.busy, kPct, true], kP99, kFail]),
    operate: {
      start: { rps: 100 },
      rps: [10, 2e3],
      rate: "Pages",
      counts: [{ k: "app", t: "App servers", most: 8, down: "down", when: (S) => S.split === 2 }],
      segs: [{ k: "split", t: "Its own machine for", o: [[0, "Nothing"], [1, "The data"], [2, "Files, program, data"]] }, { k: "dbdown", t: "The database", o: [[0, "Works"], [1, "Is down"]] }],
      panels: [["tiers", "How busy"], ["jobs", "The work"], ["broke", "Breaking"]],
      why(c, M) {
        if (c.dbdown) return `The database is down. ${c.split === 2 ? "The web server still hands out files and the app servers still run, but every page needs data, so every page fails." : "Every page needs data, so every page fails."}`;
        if (M.bad > 0.5) return "No app server is left, so nobody can build a page. Bring one back.";
        if (M.stuck) return `${NAMES[M.at]} can carry **${kN(M.cap)}** pages a second and ${kN(c.rps)} arrive. ${c.split === 0 ? "It does the files, the program and the data, all at once." : M.at === "app" ? "More app servers would help. More of anything else would not." : M.at === "one" ? "It still does the files and the program." : "It is the only one of its kind."}`;
        return `${NAMES[M.at]} ${M.at === "app" ? "are" : "is"} the busiest part at **${kPct(M.busy)}**. This design can carry **${kN(M.cap)}** pages a second on ${M.machines} machine${M.machines > 1 ? "s" : ""}.`;
      },
      goals: [
        { text: "Ask more of the **one machine** than it can do.", test: (c, M) => c.split === 0 && !!M.stuck, win: "Three jobs, one set of hands." },
        { text: "Carry **450** pages a second.", test: (c, M) => c.rps >= 450 && !M.stuck && M.bad < 1e-3, win: "Once the jobs are apart, you add hands only where they are missing." },
        { text: "Keep 450 while one app server is **down**.", test: (c, M) => c.rps >= 450 && c.down > 0 && !M.stuck && M.bad < 1e-3, win: "The others look the same, so they can take over." },
        { text: "Find the part you **cannot** lose.", test: (c, M) => c.split === 2 && c.dbdown === 1, win: "The data exists once. Copies of it are a chapter of their own." }
      ]
    }
  };
}
