import {
  SD_LIVE,
  kBars,
  kDiff,
  kDots,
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
} from "./c.UTK3VCLZ.js";
import "./c.EEDP2Y7K.js";
import {
  SD_CONCEPTS
} from "./c.UZSN6Q3A.js";
import "./c.SYNBFMHN.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.heavy.0.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "api-styles": { "learn": { "idea": ["**REST** exposes resources at URLs and uses HTTP methods on them: `GET /orders/9001`, `POST /orders`. It is simple, works with every client and tool, and GET responses can be cached by browsers and CDNs. Its weak spots are over-fetching (resources return every field) and under-fetching (a screen needs several dependent calls). A **screen-specific endpoint** or a **backend for frontend** fixes both for one client.", "**GraphQL** has one endpoint and a typed schema. The client sends a query naming exactly the fields it wants, nested as deep as it likes, and gets that shape back in one round trip. The server runs a resolver per field, so it must batch lookups (DataLoader) to avoid N+1 calls, limit query cost so one query cannot ask for everything, and caching is harder because every query is a POST to the same URL.", "**gRPC** defines services and messages in a `.proto` schema, generates client and server code, and sends binary protocol buffers over HTTP/2. Messages are small, calls are typed, deadlines and streaming are built in. It is the common choice between internal services; browsers need gRPC-Web through a proxy, so public APIs usually stay REST or GraphQL."], "flow_title": "Picking a style", "flow": [{ "t": "Public, cacheable resources", "d": "REST" }, { "t": "Many screens, varied data needs", "d": "GraphQL or a BFF" }, { "t": "Service to service", "d": "gRPC" }, { "t": "Any of them", "d": "versioning, auth, limits still needed" }], "key": [{ "term": "REST", "means": "Resources at URLs, acted on with HTTP methods; stateless requests; cacheable GETs." }, { "term": "Over-fetching", "means": "Receiving fields the client does not need." }, { "term": "Under-fetching", "means": "Needing several requests to get everything for one screen." }, { "term": "GraphQL", "means": "A query language where the client names the exact fields; one endpoint, typed schema." }, { "term": "Resolver", "means": "A GraphQL server function that produces one field's value." }, { "term": "N+1 problem", "means": "One query for a list, then one more per item. Fixed by batching." }, { "term": "gRPC", "means": "Remote procedure calls with protocol buffers over HTTP/2, with generated code." }, { "term": "Protocol buffers", "means": "A compact binary format with numbered fields defined in a schema." }], "numbers": ["In the lab's sample screen, protocol buffers take about **40 to 50%** of the bytes of the same JSON; full REST resources send **3 to 4 times** what the screen uses.", "On a 100 ms mobile round trip, each extra layer of dependent requests adds **100 ms**.", "GraphQL servers usually cap query depth or cost, for example **depth 10** or a cost budget per request.", "gRPC calls between services in one data centre take about **1 ms** plus the work."], "how_intro": "The three chapters on the left. Press Watch it to replay one.", "how": [{ "title": "REST resources", "text": ["Clean, cacheable, and easy for anyone to call. A screen that needs data from several resources makes several calls, some of which must wait for others.", "For a busy screen on mobile, add an endpoint shaped for that screen, or a backend for frontend that calls the resources server-side."], "sim": "live" }, { "title": "GraphQL queries", "text": ["One request with exactly the fields needed. Excellent when many clients need different shapes of the same data.", "The server must batch resolver lookups, limit query cost and handle caching itself (persisted queries help)."], "sim": "live" }, { "title": "gRPC between services", "text": ["A schema first, generated code on both sides, compact binary messages, HTTP/2 streams, deadlines.", "Schema changes need care: never reuse a field number, add fields as optional, and old clients keep working."], "sim": "live" }], "choose": [{ "q": "A public API for third-party developers to read product data. Which style?", "option": [{ "name": "REST with good documentation, pagination and caching headers", "grade": "Strong", "text": "Every developer and tool understands it, and GET responses cache at CDNs." }, { "name": "gRPC", "grade": "Weak", "text": "Excellent internally, but browsers and many developers cannot call it without extra tooling." }, { "name": "GraphQL", "grade": "Good", "text": "Flexible for consumers with varied needs, but harder to cache and to protect from expensive queries." }] }, { "q": "Twenty internal services call each other thousands of times a second. Which style?", "option": [{ "name": "gRPC with shared .proto schemas", "grade": "Strong", "text": "Typed, compact, fast, with deadlines and generated clients in every language.", "sim": "live" }, { "name": "REST with JSON", "grade": "Good", "text": "Works and is easy to debug, but larger messages and no enforced schema." }, { "name": "GraphQL between services", "grade": "Weak", "text": "Its strength is client-chosen shapes, which services rarely need." }] }], "tradeoffs": [{ "choice": "Mobile screen data", "pick": "one call shaped for the screen (GraphQL or a BFF endpoint)", "over": "many generic REST calls", "why": "Round trips dominate on mobile. The cost is server-side work: batching and query limits." }, { "choice": "Internal calls", "pick": "gRPC", "over": "JSON over HTTP", "why": "Smaller messages and typed contracts. The cost is binary traffic that is harder to read by eye, and schema discipline." }], "related": ["news-feed", "api-metering"], "interview": { "intro": 'API style questions come up when you define the API in a design, or are asked "why not GraphQL?". Pick per audience and justify with round trips, bytes and caching.', "when": ["When writing the API section: REST for the public API unless there is a reason not to.", "When clients are varied (web, iOS, Android) and screens change often: GraphQL or a BFF.", "Between services: gRPC, and say why."], "say": [{ "weak": "GraphQL is better than REST.", "strong": "For our mobile app a single GraphQL query replaces three dependent REST round trips, about 200 ms on 4G; I'd batch resolvers with DataLoader and cap query cost. The public partner API stays REST so CDNs can cache it." }, { "weak": "We use gRPC because it's fast.", "strong": "Services talk gRPC: typed contracts generated from .proto files, protobuf messages under half the size of the JSON, deadlines propagated on every call." }], "traps": ["Choosing GraphQL and forgetting N+1 and query cost limits.", "Exposing gRPC directly to browsers without gRPC-Web.", "Designing REST endpoints that mirror tables, forcing clients into many round trips."] }, "check": [{ "q": "What is the N+1 problem?", "options": ["One extra field in a response", "One query for a list, then one per item", "A server with N+1 replicas"], "answer": 1, "why": "Batching the per-item lookups fixes it." }, { "q": "Why are gRPC messages smaller than JSON ones?", "options": ["They drop fields", "Field names become small numbers and numbers are packed", "They use HTTP/1.1"], "answer": 1, "why": "Protocol buffers send tags and compact values instead of repeated text names." }, { "q": "Which style makes CDN caching easiest?", "options": ["REST GETs on resource URLs", "GraphQL POSTs to one endpoint", "gRPC streams"], "answer": 0, "why": "A URL per resource with Cache-Control headers is exactly what CDNs cache." }, { "q": "A screen needs data from three dependent REST calls on a 100 ms network. Minimum time on the network?", "options": ["100 ms", "300 ms", "30 ms"], "answer": 1, "why": "Each dependent call waits for the previous reply: three round trips." }] }, "sim": [{ "id": "live", "title": "REST, GraphQL and gRPC, live", "live": "api-styles", "intro": "The home screen of a recipe app shows ten recipes. Later it also shows who wrote each one. The data stays the same in this chapter. What changes is how the phone asks for it, and what that costs.", "outro": "You fetched one screen with eleven calls, with one question, and from a copy nearby, and saw where each way pays. Now build the screen yourself.", "step": [{ "from": "phone", "to": "gw", "msg": "REST", "kind": "how it works", "t": "One address for each thing", "say": "The app asks GET /recipes and gets a list. With REST every thing has its own address, and every browser, tool and cache understands it. One call, and the screen is ready.", "idea": "An address for each thing.", "panel": "calls" }, { "from": "phone", "to": "gw", "msg": "The cooks", "kind": "problem", "t": "Now show who wrote them", "say": "The list holds only a number for each cook. So the phone asks again, ten times: /cooks/7, /cooks/12 and so on. It cannot start those before the list is there. So the screen waits for a second round.", "idea": "Eleven calls for one screen.", "set": { "names": 1 }, "panel": "calls" }, { "from": "phone", "to": "gw", "msg": "Too much", "kind": "impact", "t": "And most of it is never shown", "say": "Each recipe comes with all its steps, each cook with a whole life story. The phone downloads 38 kB and shows 4. On a slow mobile line that is time and money.", "idea": "A fixed answer is too big for one screen and too small for another.", "panel": "size" }, { "from": "phone", "to": "gw", "msg": "GraphQL", "kind": "solution", "t": "Ask for exactly this", "say": "With GraphQL the phone sends one question with a shape: ten recipes, of each the title and the name of the cook. One call, and exactly 4 kB come back.", "idea": "The client says what it needs. The server does the running.", "set": { "how": "graph" }, "panel": "size" }, { "from": "phone", "to": "gw", "msg": "Hidden work", "kind": "problem", "t": "The running is real", "say": "200 people a second open the app. For the phone it is one question. But the server fetches the list, then **each cook** with a query of its own. That is 11 queries for a screen, and the database is overloaded.", "idea": "One small question can hide a lot of work.", "set": { "rps": 200 }, "panel": "db" }, { "from": "phone", "to": "gw", "msg": "Together", "kind": "solution", "t": "Fetch all the cooks at once", "say": "The server first collects which cooks are needed and then asks for all of them in **one** query. Two queries for a screen instead of eleven.", "idea": "Collect first, then ask once.", "set": { "batch": 1 }, "panel": "db" }, { "from": "phone", "to": "gw", "msg": "REST again", "kind": "insight", "t": "What REST is really good at", "say": "Back to REST for a moment, with a CDN in front. Every answer has its own address, so a copy can be kept near the user, and nine of ten calls never reach the server. A GraphQL question usually has no such address.", "idea": "Easy to keep a copy of: that is the strength of REST.", "set": { "how": "rest", "near": 1 }, "panel": "table" }, { "from": "phone", "to": "gw", "msg": "Between servers", "kind": "how it works", "t": "Servers talk to each other too", "say": "The recipe server now asks a taste service to rate 500 recipes for each user. As JSON text that is 60 kB, and both sides spend time writing and reading it.", "idea": "Between your own servers, nobody has to read it by eye.", "set": { "how": "graph", "near": 0, "taste": "json" }, "panel": "wire" }, { "from": "phone", "to": "gw", "msg": "gRPC", "kind": "solution", "t": "Binary, with a contract", "say": "With gRPC both sides share one file that describes the messages. So no field names travel, only values: 18 kB, and quick to read. Browsers cannot speak it directly, so it stays inside.", "idea": "Small and fast inside, simple and open outside.", "set": { "taste": "bin" }, "panel": "wire" }, { "from": "phone", "to": "gw", "msg": "The whole design", "kind": "complete design", "t": "Each style where it fits", "say": "Phones ask with GraphQL, because screens differ. The cooks are fetched together. Servers speak gRPC with each other. For other people's programs you would add plain REST.", "idea": "Do not look for the best style. Ask who is asking.", "panel": "sum" }] }], "play": { "intro": "The API layer fans out to the users, orders and catalog services. Push traffic and see which service gives first.", "rps": 800, "flow": [{ "name": "Profile part", "share": 0.3, "path": ["phone", "gw", "users"] }, { "name": "Orders part", "share": 0.7, "path": ["phone", "gw", "orders", "catalog"] }], "node": [{ "id": "gw", "cap": 15e3 }, { "id": "users", "cap": 3e3 }, { "id": "orders", "cap": 1500 }, { "id": "catalog", "cap": 2500 }], "goal": [{ "text": "Push traffic until the **Orders service** passes 100%.", "overload": "orders", "hold": 2, "win": "The service that does the most work per screen saturates first." }, { "text": "Serve **8,000** requests a second with p95 under **100 ms** and under **1%** errors.", "rps": 8e3, "p95": 100, "err": 1 }, { "text": "At **2,000** a second, **kill a server** and keep errors under **1%**.", "rps": 2e3, "killed": true, "err": 1 }] } } });

// src/js/14-api-styles.js
{
  let run = function(c, n, seed, keep = true) {
    let A = {}, D = {}, T = {};
    return kPlay({
      n,
      rate: c.rps,
      seed,
      keep,
      look: 3,
      setup(s) {
        A = s.st("api", W);
        D = s.st("db", QW);
        T = s.st("taste", W);
      },
      *make(r, s) {
        const query = function* (cls) {
          yield ["go", "api", "db", 0.5, "ask"];
          yield ["in", D, s.exp(Q), "api", "ask"];
          yield ["back", "api", "db", 0.5, cls];
        };
        const taste = function* () {
          if (!c.taste) return;
          const t = TASTE[c.taste], w = t.kb * t.ms;
          yield ["go", "api", "taste", 1, "ask"];
          yield ["in", T, 3 + w, "api", "ask"];
          yield ["back", "api", "taste", 1];
          yield ["in", A, w, null];
        };
        const door = c.near && c.how === "rest";
        const call = function* (kb, first) {
          const a = door ? "cdn" : "api", ms = door ? NEAR : RTT;
          yield ["go", "u", a, ms / 2, first ? "req" : "row"];
          if (!(door && s.R() < HIT)) {
            if (door) yield ["go", "cdn", "api", (RTT - NEAR) / 2, "ask"];
            yield ["in", A, s.exp(CPU), a, "req"];
            yield* query("res");
            if (first) yield* taste();
            if (door) yield ["back", "cdn", "api", (RTT - NEAR) / 2];
          }
          yield ["back", "u", a, ms / 2 + kb * KB];
        };
        if (c.how === "rest") {
          yield* call(LIST, 1);
          r.first = s.t - r.t0;
          if (c.names) yield ["all", Array.from({ length: ITEMS }, () => call(COOK, 0))];
        } else {
          yield ["go", "u", "api", RTT / 2];
          yield ["in", A, s.exp(CPU), "u"];
          yield* query("res");
          if (c.names) {
            if (c.batch) yield* query("res");
            else yield ["all", Array.from({ length: ITEMS }, () => query("res"))];
          }
          yield* taste();
          yield ["back", "u", "api", RTT / 2 + NEED * KB];
        }
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", tight ? "Phones" : "Hungry people", 0, 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c), door = c.near && c.how === "rest";
    if (door) {
      N.push(kPart("cdn", "cdn", tight ? "CDN" : "CDN nearby", 1.9, -1.7, { tag: tight ? "" : "keeps answers" }));
      E.push(["u", "cdn"], ["cdn", "api"]);
    } else E.push(["u", "api"]);
    N.push(kPart("api", "app", tight ? "Server" : c.how === "graph" ? "GraphQL server" : "Recipe server", 4, 0, { tag: tight ? "" : M.calls === 1 ? "1 call" : M.calls + " calls" }), kPart("db", "sql", tight ? "Data" : "Recipes, cooks", 7, -1.3, Object.assign({ pips: QW <= 8 ? 1 : 0 }, kLoad(M.db))));
    E.push(["api", "db"]);
    if (c.taste) {
      N.push(kPart("taste", "worker", tight ? "Taste" : "Taste service", 5.3, 2.9, { tag: tight ? "" : c.taste === "bin" ? "binary" : "JSON" }));
      E.push(["api", "taste"]);
    }
    return { nodes: N, edges: E };
  };
  const RTT = 80, NEAR = 10, KB = 1 / 0.25, W = 16, CPU = 2, Q = 4, QW = 8, ITEMS = 10, HIT = 0.9;
  const LIST = 18, COOK = 2, NEED = 4, TASTE = { json: { kb: 60, ms: 0.12 }, bin: { kb: 18, ms: 0.02 } };
  const base = { rps: 20, how: "rest", names: 0, batch: 0, near: 0, taste: 0 };
  const calls = (c) => c.how === "rest" ? c.names ? 1 + ITEMS : 1 : 1;
  const queries = (c) => !c.names ? 1 : c.how === "rest" ? 1 + ITEMS : c.batch ? 2 : 1 + ITEMS;
  const size = (c) => c.how === "rest" ? LIST + (c.names ? ITEMS * COOK : 0) : NEED;
  const near = (c) => c.near && c.how === "rest" ? HIT : 0;
  const solve = kKeep((c) => {
    const miss = 1 - near(c), dbCap = QW * 1e3 / (Q * queries(c) * miss), db = c.rps / dbCap, o = { db, dbCap, calls: calls(c), queries: queries(c) * miss, kb: size(c), cap: dbCap };
    if (db >= 1) return Object.assign(o, { stuck: true, out: dbCap, bad: 0 });
    return Object.assign(kStats(run(c, 12e3, 7, false), c.rps), o);
  });
  const HOW = { rest: "REST", one: "REST, one address", graph: "GraphQL" };
  const like = (c, o) => solve(Object.assign({}, c, o)), ready = (M) => M.stuck ? Infinity : M.p50, say = (M) => M.stuck ? "too much" : kMs(M.p50);
  const PANELS = {
    calls: (c, M) => ["One screen", kRow("Calls from the phone", M.calls, M.calls > 1 ? "bad" : "good") + kRow("One after another", c.how === "rest" && c.names ? "2 rounds" : "1 round") + kRow("Queries for them", c.how === "rest" ? M.calls : queries(c)) + kRow("Screen is ready after", say(M), M.p50 > 300 ? "bad" : "good")],
    size: (c, M) => ["What the phone downloads", kBars([["REST", "rest"], ["Made for it", "one"], ["GraphQL", "graph"]].map(([t, how]) => {
      const k = size(Object.assign({}, c, { how }));
      return [t, k, k + " kB", "", how === c.how];
    })) + kRow("Shown on the screen", NEED + " kB") + kRow("Thrown away", M.kb - NEED + " kB", M.kb > NEED ? "bad" : "good")],
    db: (c, M) => ["Work for the database", kRow("Queries for one screen", M.queries < 1.95 && M.queries % 1 ? M.queries.toFixed(1) : Math.round(M.queries * 10) / 10, M.queries > 5 ? "bad" : "good") + kRow("Screens a second", kN(c.rps)) + kRow("Queries a second", kN(M.queries * c.rps)) + kRow("It can do", kN(QW * 1e3 / Q)) + (M.stuck ? kGrow(c.rps, M.out).replace(/^.*?<\/div>.*?<\/div>/, "") : kRow("Database busy", kPct(M.db), M.db > 0.7 ? "bad" : "good"))],
    wire: (c) => ["500 recipes, server to server", kBars([["JSON", "json"], ["Binary", "bin"]].map(([t, k]) => [t, TASTE[k].kb, TASTE[k].kb + " kB", "", k === c.taste])) + kRow("To write and read it, JSON", kMs(2 * TASTE.json.kb * TASTE.json.ms)) + kRow("Binary", kMs(2 * TASTE.bin.kb * TASTE.bin.ms), "good")],
    table: (c) => ["The same screen", kBars([["REST", { how: "rest", near: 0 }], ["REST + CDN", { how: "rest", near: 1 }], ["Made for it", { how: "one", near: 0 }], ["GraphQL", { how: "graph", near: 0 }]].map(([t, o]) => {
      const X = like(c, o), me = Object.keys(o).every((k) => c[k] === o[k]);
      return [t, ready(X), say(X), X.stuck ? "bad" : "", me];
    }))],
    sum: (c, M) => ["The whole design", kRow("Phone to server", HOW[c.how]) + kRow("Server to server", c.taste === "bin" ? "gRPC" : "JSON") + kRow("Calls", M.calls) + kRow("Queries", Math.round(M.queries * 10) / 10) + kRow("Screen is ready after", say(M), "good")]
  };
  SD_LIVE["api-styles"] = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    legend: [["ask", "inside"]],
    slow: 14,
    cards: (c, M) => [{ k: "p50", t: "Screen is ready after", v: M.stuck ? NaN : M.p50, fmt: (v) => isFinite(v) ? kMs(v) : "no limit", tone: M.stuck || M.p50 > 300 ? "bad" : "good" }, { k: "calls", t: "Calls", v: M.calls, fmt: kN, tone: M.calls > 1 ? "warm" : "good" }, { k: "kb", t: "Downloaded", v: M.kb, fmt: (v) => v + " kB", tone: "" }, { k: "db", t: "Database busy", v: M.db, fmt: kPct, tone: M.db >= 0.9 ? "bad" : M.db >= 0.7 ? "warm" : "good" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Screens", (v) => kN(v) + "/s"], ["how", "The phone asks with", (v) => HOW[v]], ["names", "The screen shows", (v) => v ? "recipes and cooks" : "recipes"], [(c) => c.how === "rest" ? null : c.batch, "Cooks are fetched", (v) => v ? "together" : "one by one"], ["near", "A CDN", (v) => v ? "keeps answers" : "no"], ["taste", "Taste service", (v) => v ? v === "bin" ? "speaks binary" : "speaks JSON" : "not asked"]], [["Screen is ready after", (M) => M.stuck ? Infinity : M.p50, (v) => v === Infinity ? "no limit" : kMs(v), true], ["Calls", (M) => M.calls, kN, true], ["Downloaded", (M) => M.kb, (v) => v + " kB", true], ["Database busy", (M) => M.db, kPct, true], kP99]),
    operate: {
      start: { names: 1, rps: 60 },
      rps: [10, 600],
      rate: "Screens",
      panels: [["table", "Compared"], ["size", "Size"], ["db", "Database"]],
      segs: [{ k: "how", t: "The phone asks with", o: [["rest", "REST"], ["one", "REST, one address"], ["graph", "GraphQL"]] }, { k: "near", t: "A CDN keeps answers", when: (S) => S.how === "rest", o: [[0, "No"], [1, "Yes"]] }, { k: "batch", t: "The server fetches cooks", when: (S) => S.how !== "rest", o: [[0, "One by one"], [1, "Together"]] }, { k: "taste", t: "Ask the taste service", o: [[0, "No"], ["json", "In JSON"], ["bin", "In binary"]] }],
      why(c, M) {
        if (M.stuck) return `One screen costs the database **${Math.round(M.queries)}** queries, so ${kN(c.rps)} screens a second are ${kN(c.rps * M.queries)}. It can do ${kN(QW * 1e3 / Q)}. ${c.how === "rest" ? "Ten of the eleven ask for one cook each." : "The phone asked once, but the server asks for the cooks one by one."}`;
        if (c.how === "rest") return `The phone needs the list before it knows which cooks to ask for: **${M.calls}** calls in two rounds, ${M.kb} kB.${c.near ? ` The CDN has 9 of 10 answers, because every call has an address of its own.` : ""} The screen is ready after **${kMs(M.p50)}**.`;
        return `One call brings exactly ${NEED} kB, and the screen is ready after **${kMs(M.p50)}**. Behind it, the server makes ${Math.round(M.queries)} queries.${c.how === "one" ? " This address fits this screen only. The next screen needs another." : ""}`;
      },
      goals: [
        { text: "Show the screen in under **200 ms**.", test: (c, M) => !M.stuck && M.p50 < 200, win: "One round trip, and only what is shown." },
        { text: "Let GraphQL **overload** the database.", test: (c, M) => c.how === "graph" && !!M.stuck, win: "One small question from the phone was eleven queries inside." },
        { text: "Serve **500** screens a second with GraphQL.", test: (c, M) => c.how === "graph" && c.rps >= 500 && !M.stuck, win: "Two queries instead of eleven." },
        { text: "Serve **500** a second with plain **REST**.", test: (c, M) => c.how === "rest" && c.rps >= 500 && !M.stuck, win: "Every REST answer has its own address, so a CDN can keep it. That is its strength." }
      ]
    }
  };
}
