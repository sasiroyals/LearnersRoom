import "./c.ZXCOIMIP.js";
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
  kStats
} from "./c.3Y4KLDJP.js";
import {
  SD_CONCEPTS
} from "./c.FO75J3R7.js";
import "./c.IAK4DNZ4.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.heavy.28.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "http-apis": { "learn": { "idea": ["Programs talk to each other through **APIs**. On the web, an API call is an **HTTP request**: a **method** (what to do), a **path** (to what), **headers** (who is asking, what format) and sometimes a **body** (the data). The reply has a **status code**, headers and a body.", "**REST** is the common style: model your system as **resources** (products, orders, users) with plural nouns in the path, and use the method for the action. `GET /orders/9031` reads an order; `POST /orders` creates one; `PATCH /orders/9031` changes part of it; `DELETE /orders/9031` removes it.", "The status code is a contract. 2xx means success, 3xx means look elsewhere, 4xx means the caller must fix something, 5xx means the server failed. Callers, caches, load balancers and monitoring all rely on these codes being honest."], "flow_title": "One request, piece by piece", "flow": [{ "t": "Method", "d": "GET, POST, PUT, PATCH, DELETE" }, { "t": "Path", "d": "/orders/9031: a resource, not a verb" }, { "t": "Headers", "d": "Authorization, Content-Type, Idempotency-Key" }, { "t": "Body", "d": "JSON for POST, PUT and PATCH" }, { "t": "Status", "d": "2xx ok, 4xx caller, 5xx server" }], "key": [{ "term": "GET", "means": "Read a resource. Must not change anything, so it is safe to repeat and to cache." }, { "term": "POST", "means": "Create a new resource (or run an action). Repeating it may create a second one." }, { "term": "PUT and PATCH", "means": "PUT replaces a whole resource; PATCH changes some fields. PUT is idempotent: doing it twice gives the same result." }, { "term": "Idempotent", "means": "Doing it once or many times has the same effect. GET, PUT and DELETE are idempotent; POST is not." }, { "term": "Status codes", "means": "200 OK, 201 Created, 204 No Content, 304 Not Modified, 400 Bad Request, 401, 403, 404, 409 Conflict, 429 Too Many Requests, 500, 503." }, { "term": "REST", "means": "A style of API built around resources (nouns) and the standard HTTP methods." }, { "term": "Pagination", "means": "Returning a long list in pages, usually with a `cursor` that says where the next page starts." }], "numbers": ["A typical JSON API reply is **1 to 50 KB**; keep list pages to about **20 to 100** items.", "HTTP headers add about **0.5 to 1 KB** to every request, so tiny chatty calls waste bandwidth.", "Rate-limited callers get **429** with a `Retry-After` header in seconds."], "how_intro": "The three chapters on the left, explained, plus the habits of a good API.", "how": [{ "title": "Reading is GET", "text": ["A GET names a resource and asks for it. It never changes anything, so clients can retry it, and caches and CDNs can store the reply for as long as `Cache-Control` allows.", "An `ETag` lets the client ask `has it changed since v7?`; if not, the server answers **304 Not Modified** with no body."], "sim": "live" }, { "title": "Creating is POST", "text": ["A POST to a collection creates a new item in it. Reply **201 Created** with a `Location` header and the new item.", "Because two identical POSTs create two items, payment and order APIs accept an `Idempotency-Key` header, so a retried POST is recognised and not applied twice."], "sim": "live" }, { "title": "Fail clearly", "text": ["Use 4xx when the caller must change the request (400 bad input, 401 not logged in, 403 not allowed, 404 not found, 409 conflict, 429 slow down) and 5xx when the server failed.", "Return a short JSON error body with a machine-readable code and a human message."], "sim": "live", "code": 'HTTP/1.1 409 Conflict\n{ "error": "alias_taken", "message": "lr.example/sale is already in use" }' }, { "title": "Habits of a good API", "text": ["Plural nouns for paths (`/users/77/orders`), not verbs (`/getOrders`). Paginate every list with a cursor. Version the API (`/v1/...`) so old apps keep working. Accept and return JSON with consistent field names."] }], "choose": [{ "q": "The app shows a user's order history, which can be thousands of orders. How should the API return them?", "option": [{ "name": "Return every order in one reply", "grade": "Weak", "text": "Slow and huge for heavy users, and it gets worse forever as orders pile up." }, { "name": "Pages with a cursor: `GET /users/77/orders?limit=20&cursor=...`", "grade": "Strong", "text": "Each reply is small and fast. A cursor (the last ID seen) stays correct even while new orders arrive, unlike page numbers." }, { "name": "Pages by number: `?page=3`", "grade": "Good", "text": "Simple and fine for small lists, but if new orders arrive while you page, items shift and you see some twice or miss some." }] }, { "q": "A client must change only the shipping address of an order. Which request?", "option": [{ "name": "`POST /updateOrderAddress`", "grade": "Weak", "text": "A verb in the path hides what is happening and breaks the resource style. Every action ends up as a new endpoint." }, { "name": "`PATCH /orders/9031` with just the address", "grade": "Strong", "text": "PATCH changes some fields of one resource. Small body, clear meaning." }, { "name": "`PUT /orders/9031` with the whole order", "grade": "Good", "text": "Correct and idempotent, but the client must send every field, and can overwrite changes made by someone else in between." }] }], "tradeoffs": [{ "choice": "API style", "pick": "REST with JSON for public and app APIs", "over": "gRPC everywhere", "why": "REST works in every browser and tool and is easy to debug. gRPC is faster and typed, so it is often used between internal services instead." }, { "choice": "Paging", "pick": "cursor-based pages", "over": "page numbers", "why": "Cursors stay correct while data changes and work well with indexes. You give up jumping straight to page 50." }], "related": ["url-shortener", "ticket-booking", "payments"], "interview": { "intro": "Right after requirements, interviewers expect a short API: one endpoint per functional requirement, with method, path, body and response.", "when": ["Straight after the requirements: write 3 to 5 endpoints, one per feature.", "When asked about retries or payments: say which methods are idempotent and how POST gets an idempotency key.", "When a list can grow: say how it is paginated."], "say": [{ "weak": "We have an endpoint to get orders.", "strong": "`GET /users/{id}/orders?limit=20&cursor=...` returns 20 orders and a next cursor, newest first, which is one index range scan on (user_id, created_at)." }, { "weak": "The API returns an error if it fails.", "strong": "Validation errors return 400 with a JSON error code, a taken alias returns 409, and rate-limited callers get 429 with Retry-After, so clients know whether to fix or retry." }], "traps": ["Verbs in paths (`/createUser`) instead of methods on resources.", "Returning 200 with an error message inside: clients, caches and monitoring all think it worked.", "Lists with no pagination."] }, "check": [{ "q": "Which method should create a new order?", "options": ["GET", "POST", "DELETE"], "answer": 1, "why": "POST to the collection creates a new item." }, { "q": "Which of these methods is NOT idempotent?", "options": ["PUT", "DELETE", "POST"], "answer": 2, "why": "Two identical POSTs create two items. PUT and DELETE end in the same state however often you repeat them." }, { "q": "A logged-in user asks for a page they are not allowed to see. Which code?", "options": ["401", "403", "404"], "answer": 1, "why": "403 Forbidden: the server knows who you are and still says no." }, { "q": "The server crashed while handling a request. Which family of codes?", "options": ["4xx", "5xx", "2xx"], "answer": 1, "why": "5xx means the server failed; the request itself may have been fine." }, { "q": "Why use a cursor rather than page numbers for a feed?", "options": ["Cursors are shorter", "Items do not shift or repeat when new ones arrive", "Page numbers are not allowed in REST"], "answer": 1, "why": "A cursor marks exactly where you stopped, so new items at the top do not push old ones into the next page." }] }, "sim": [{ "id": "live", "title": "HTTP and APIs, live", "live": "http-apis", "intro": "A flower shop takes orders from an app on people's phones. The two talk in HTTP. You will see what a question and an answer look like, and why the word at the front decides whether a customer gets twelve tulips or twenty-four.", "outro": "You read with GET, created with POST, lost an answer, booked an order twice, and repaired that with a key. Now send some orders yourself.", "step": [{ "from": "client", "to": "gw", "msg": "A question", "kind": "how it works", "t": "A question and its answer", "say": "The phone asks for order 42. The first word is the **method**: GET means “show me”. Then comes the path, which says what. The answer starts with a number: 200 means it worked.", "idea": "A method, a path, a status code.", "panel": "msg" }, { "from": "client", "to": "gw", "msg": "An order", "kind": "how it works", "t": "A new order", "say": "POST means “make a new one”. The phone sends what it wants: 12 tulips for Friday. The shop writes it down, gives it a number and answers 201, created.", "idea": "GET only looks. POST changes something.", "set": { "m": "post" }, "panel": "msg" }, { "from": "client", "to": "gw", "msg": "No answer", "kind": "problem", "t": "Some answers never arrive", "say": "Phones ride in trains. One message in twenty now gets lost, on the way there or on the way back. The phone waits 300 ms and hears nothing. It cannot tell whether the order was booked.", "idea": "Silence does not mean that nothing happened.", "set": { "loss": 0.05 }, "panel": "lost" }, { "from": "client", "to": "gw", "msg": "Ask again", "kind": "impact", "t": "So the phone sends it again", "say": "Now nearly everybody gets an answer. But if only the **answer** was lost, the shop already has the order. It books a second one, and nobody notices until Friday.", "idea": "A repeat can do the work twice.", "set": { "tries": 3 }, "panel": "method" }, { "from": "client", "to": "gw", "msg": "PUT", "kind": "insight", "t": "Another method, no harm", "say": "PUT means “order 42 should look like this”. Say it twice, and order 42 still looks like this. Such a request is called **idempotent**. GET and DELETE are too. POST is not.", "idea": "Can it be repeated without harm? Know that before you retry.", "set": { "m": "put" }, "panel": "method" }, { "from": "client", "to": "gw", "msg": "A key", "kind": "solution", "t": "A key for every order", "say": "But the phone has no order number before the shop makes one. So it makes up a random key and sends it with the POST. The shop looks: have I seen this key? Then it gives the **same answer** again.", "idea": "With a key, POST can be repeated too.", "set": { "m": "post", "key": 1 }, "panel": "method" }, { "from": "client", "to": "gw", "msg": "A mistake", "kind": "problem", "t": "Some orders are simply wrong", "say": "One order in five has a date in the past. The shop answers 400. This phone does not read the number and sends the same thing again, and again. All of it is work for nothing.", "idea": "Asking again does not repair a wrong question.", "set": { "wrong": 0.2, "dumb": 1 }, "panel": "codes" }, { "from": "client", "to": "gw", "msg": "Read the code", "kind": "solution", "t": "Let the number decide", "say": "A code from 400 on says: **you** made a mistake, change it. From 500 on: **we** made a mistake, try later. Now the phone stops after a 400 and shows the customer the date.", "idea": "4 at the front: do not repeat. 5 at the front: you may.", "set": { "dumb": 0 }, "panel": "codes" }, { "from": "client", "to": "gw", "msg": "How often?", "kind": "trade-off", "t": "How often should it try?", "say": "Every further try saves nearly everybody who is left, but it can add 300 ms of waiting. If the shop is really in trouble, all phones asking again make it worse. Three is a common choice.", "idea": "A few tries, then be honest with the user.", "panel": "tries" }, { "from": "client", "to": "gw", "msg": "The whole design", "kind": "complete design", "t": "An API that is safe to repeat", "say": "Read with GET, replace with PUT, create with POST and a key. The phone reads the code and tries at most three times. No order is ever booked twice.", "idea": "A good API expects that messages get lost.", "panel": "sum" }] }], "play": { "intro": "Every request comes through the API gateway: most read products, some sign in. Push the traffic and see what fills up.", "rps": 3e3, "flow": [{ "name": "GET /products", "share": 0.8, "path": ["client", "gw", "svc", "db"] }, { "name": "POST /login", "share": 0.2, "path": ["client", "gw", "auth"] }], "node": [{ "id": "svc", "n": 2, "cap": 3e3 }, { "id": "auth", "cap": 2e3 }, { "id": "db", "cap": 4e3 }], "goal": [{ "text": "Push traffic until the **Database** goes past 100%.", "overload": "db", "hold": 2, "win": "Reads were most of the traffic, and every one reached the database. A cache in front would help." }, { "text": "Serve **30,000** requests a second with p95 under **120 ms** and under **1%** errors.", "rps": 3e4, "p95": 120, "err": 1 }, { "text": "At **10,000** a second, **kill a server** and keep errors under **1%**.", "rps": 1e4, "killed": true, "err": 1, "win": "Spare capacity means one dead server does not hurt anyone." }] } } });

// src/js/14-http-apis.js
{
  let run = function(c, n, seed, keep = true) {
    let A = {}, D = {};
    return kPlay({
      n,
      rate: c.rps,
      seed,
      keep,
      even: 1,
      look: 6,
      setup(s) {
        A = s.st("api", 64);
        D = s.st("db", 64);
      },
      *make(r, s) {
        const no = s.R() < c.wrong;
        r.no = no ? 1 : 0;
        r.sent = 0;
        r.made = 0;
        r.told = 0;
        let kept = false;
        for (let k = 0; k < c.tries; k++) {
          r.sent++;
          const t = s.t, lostGo = s.R() < c.loss, lostBack = s.R() < c.loss, cls = k ? "up" : "req";
          yield ["go", "u", "api", WAY, lostGo ? "fail" : cls];
          if (!lostGo) {
            yield ["in", A, WORK, "u", cls];
            if (!no) {
              if (c.key && c.m === "post") {
                yield ["go", "api", "keys", LOOK, "ask"];
                yield ["back", "api", "keys", LOOK, "res"];
              }
              if (!(c.key && kept)) {
                yield ["go", "api", "db", 1, "ask"];
                yield ["in", D, WRITE, "api", "ask"];
                yield ["back", "api", "db", 1];
                if (c.m !== "get") r.made = c.m === "put" ? 1 : r.made + 1;
                kept = true;
              }
            }
            yield ["back", "u", "api", WAY, lostBack || no ? "fail" : "res"];
            if (!lostBack) {
              if (!no || !c.dumb || k === c.tries - 1) {
                r.told = 1;
                if (no) r.wrongAt = s.t - r.t0;
                return;
              }
              yield 40;
              continue;
            }
          }
          yield Math.max(0, PATIENCE - (s.t - t));
        }
        if (!r.told) r.bad = 1;
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", tight ? "Phones" : "Customers’ phones", 0, 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c);
    N.push(kPart("api", "app", tight ? "The shop" : "Flower shop’s API", 4, 0, { tag: tight ? "" : LINE[c.m] }), kPart("db", "sql", "Orders", 6.6, -1.5, M.twice > 0 ? { state: "over", tag: kPct(M.twice) + " twice" } : {}));
    E.push(["u", "api"], ["api", "db"]);
    if (c.key) {
      N.push(kPart("keys", "cache", tight ? "Keys" : "Keys seen", 5.2, 2.7, { small: 1 }));
      E.push(["api", "keys"]);
    }
    return { nodes: N, edges: E };
  };
  const WAY = 20, WORK = 10, WRITE = 5, LOOK = 1, PATIENCE = 300;
  const base = { rps: 20, m: "get", loss: 0, tries: 1, key: 0, wrong: 0, dumb: 0 };
  const solve = kKeep((c) => {
    const q = run(c, 4e4, 7, false), b = q.filter((r) => !r.bg), n = b.length, share = (f) => b.reduce((s, r) => s + f(r), 0) / n;
    return Object.assign(kStats(q, c.rps), { sent: share((r) => r.sent), twice: share((r) => r.made > 1 ? 1 : 0), ghost: share((r) => r.bad && r.made ? 1 : 0), idle: share((r) => r.no ? r.sent - 1 : 0) / share((r) => r.sent), flight: c.rps * share((r) => r.t3 - r.t0) / 1e3 });
  });
  const M3 = { get: "GET", put: "PUT", post: "POST" }, LINE = { get: "GET /orders/42", put: "PUT /orders/42", post: "POST /orders" };
  const like = (c, o) => solve(Object.assign({}, c, o));
  const PANELS = {
    msg: (c) => ["What travels", kRow("Question", LINE[c.m]) + kRow("Carries", c.m === "get" ? "nothing" : "12 tulips, Friday") + kRow("Answer", c.m === "post" ? "201 Created" : "200 OK", "good") + kRow("Carries", c.m === "post" ? "order 42 is yours" : "order 42")],
    lost: (c, M) => ["The phone hears nothing", kRow("Messages that get lost", kPct(c.loss)) + kRow("The phone waits", kMs(PATIENCE)) + kRow("Never hears an answer", kPct(M.bad), M.bad > 0.01 ? "bad" : "good") + kRow("… and it was booked", c.m === "get" ? "–" : kPct(M.ghost), M.ghost > 0.01 && c.m !== "get" ? "bad" : "")],
    method: (c) => ["Booked twice, by method", kBars([["GET", "get", 0], ["PUT", "put", 0], ["POST", "post", 0], ["POST + key", "post", 1]].map(([t, m, key]) => {
      const X = like(c, { m, key });
      return [t, X.twice, X.twice ? kPct(X.twice) : "never", X.twice ? "bad" : "good", m === c.m && key === c.key];
    })) + kRow("Messages lost", kPct(c.loss)) + kRow("Tries", "up to " + c.tries)],
    codes: (c, M) => ["What the code tells the phone", kRow("200, 201", "done") + kRow("400, 404", "your mistake: fix it", c.dumb ? "bad" : "good") + kRow("500, 503", "our mistake: try later") + kRow("Nothing", "try again") + kRow("Sent for nothing", kPct(M.idle), M.idle > 0.01 ? "bad" : "good")],
    tries: (c) => ["Never hears, by tries", kBars([1, 2, 3, 4].map((k) => {
      const X = like(c, { tries: k });
      return [k === 1 ? "once" : k + " times", X.bad, (X.bad > 0 && X.bad < 5e-4 ? "under 0.1%" : kPct(X.bad)) + "", X.bad > 0.01 ? "bad" : "good", k === c.tries];
    })) + kRow("Longest wait", kMs(PATIENCE * c.tries))],
    sum: (c, M) => ["The whole design", kRow("Read", "GET") + kRow("Replace", "PUT") + kRow("Create", "POST + key") + kRow("Booked twice", M.twice ? kPct(M.twice) : "never", M.twice ? "bad" : "good") + kRow("Never hears", kPct(M.bad), M.bad > 0.01 ? "bad" : "good")]
  };
  SD_LIVE["http-apis"] = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    legend: [["up", "sent again"], ["ask", "a query"], ["fail", "lost, or refused"]],
    warm: () => 1200,
    slow: 12,
    cards: (c, M) => [{ k: "p50", t: "Half answered in", v: M.p50, fmt: kMs }, { k: "twice", t: "Booked twice", v: M.twice, fmt: kPct, tone: M.twice > 0 ? "bad" : "good" }, { k: "bad", t: "Never hears", v: M.bad, fmt: kPct, tone: M.bad > 0.01 ? "bad" : M.bad ? "warm" : "good" }, { k: "sent", t: "Sent per request", v: M.sent, fmt: (v) => v.toFixed(2), tone: "" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["m", "Method", (v) => M3[v]], ["loss", "Messages lost", kPct], ["tries", "Tries", (v) => v === 1 ? "one" : "up to " + v], ["key", "A key for each order", (v) => v ? "yes" : "no"], ["wrong", "Orders with a mistake", kPct], [(c) => c.wrong ? c.dumb : null, "After a 400", (v) => v ? "sends again" : "stops"]], [["Booked twice", (M) => M.twice, kPct, true], ["Never hears", (M) => M.bad, kPct, true], ["Sent per request", (M) => M.sent, (v) => v.toFixed(2), true]]),
    operate: {
      start: { m: "post", loss: 0.05, tries: 3 },
      rps: [10, 200],
      rate: "Requests",
      panels: [["method", "By method"], ["tries", "How often"], ["codes", "Codes"]],
      segs: [{ k: "m", t: "Method", o: [["get", "GET"], ["put", "PUT"], ["post", "POST"]] }, { k: "key", t: "A key for each order", when: (S) => S.m === "post", o: [[0, "No"], [1, "Yes"]] }, { k: "loss", t: "Messages lost", o: [[0, "None"], [0.05, "5%"], [0.2, "20%"]] }, { k: "tries", t: "Tries at most", o: [[1, "1"], [2, "2"], [3, "3"], [4, "4"]] }, { k: "wrong", t: "Orders with a mistake", o: [[0, "None"], [0.2, "20%"]] }, { k: "dumb", t: "After a 400", when: (S) => S.wrong, o: [[0, "Stop"], [1, "Send again"]] }],
      why(c, M) {
        if (M.twice > 0) return `**${kPct(M.twice)}** of orders are booked twice. The first one was booked, its answer got lost, and the phone sent it again. To the shop, two POSTs are two orders.`;
        if (c.dumb && c.wrong && c.tries > 1) return `**${kPct(M.idle)}** of what is sent is pointless: an order with a mistake is still wrong the next time. A 400 means: change it, then ask.`;
        if (c.loss && c.tries === 1) return `Nobody asks again, so **${kPct(M.bad)}** never hear an answer.${c.m === "get" ? "" : ` For ${kPct(M.ghost)} the order was booked all the same.`}`;
        if (c.loss) return `${c.m === "get" ? "Reading changes nothing, so it can be asked again safely." : c.m === "put" ? "PUT says what order 42 should look like. Said twice, it still looks like that." : "The shop knows the key already, so it gives the first answer again and books nothing."} **${kPct(M.bad)}** still hear nothing after ${c.tries} tries.`;
        return `Nothing gets lost, so every request is sent once and answered in **${kMs(M.p50)}**. The method makes no difference yet.`;
      },
      goals: [
        { text: "Stop the double orders and keep **POST** and three tries.", test: (c, M) => c.m === "post" && c.tries >= 3 && c.loss > 0 && !M.twice, win: "The key turns “again” into “the same one”." },
        { text: "Do it **without** a key.", test: (c, M) => !(c.m === "post" && c.key) && c.m === "put" && c.tries > 1 && c.loss > 0 && !M.twice, win: "PUT names the order itself, so a repeat replaces it with the same thing." },
        { text: "Lose **20%** of messages and let fewer than **3%** hear nothing.", test: (c, M) => c.loss === 0.2 && M.bad < 0.03, win: "Each try works 64% of the time. Four tries in a row rarely all fail." },
        { text: "Waste over **20%** of what is sent.", test: (c, M) => M.idle > 0.2, win: "That is what happens when nobody reads the status code." }
      ]
    }
  };
}
