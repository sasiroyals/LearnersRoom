import {
  SD_LIVE,
  kBars,
  kBusyCard,
  kCards,
  kDiff,
  kDots,
  kGate,
  kGrow,
  kKeep,
  kLoad,
  kMs,
  kN,
  kOpen,
  kP99,
  kPart,
  kPct,
  kPlay,
  kPopular,
  kRow,
  kStats
} from "./c.GKRD336J.js";
import "./c.U432LIH7.js";
import {
  SD_CONCEPTS
} from "./c.XIOUYJ5G.js";
import "./c.SYNBFMHN.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.heavy.6.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "caching": { "learn": { "idea": ["Reading from a database takes a few milliseconds and uses up a resource that is hard to scale. Reading from memory takes a fraction of a millisecond. Most systems read far more than they write, and the same items are read again and again. A **cache** keeps recent answers in memory so the expensive read happens once.", "The most common pattern is **cache-aside**: the app asks the cache first; on a **miss** it reads the database and puts the answer in the cache. Every entry gets a **TTL**, and when memory is full the cache **evicts** the least recently used entries.", "The catch is that the cache holds a copy, and copies go stale. When the data changes, the app must update the database and delete the cached copy, and the TTL is the safety net if it forgets. Some data must never be stale (a bank balance); a lot can be a few seconds old (a like count)."], "flow_title": "Cache-aside in four moves", "flow": [{ "t": "Read the cache", "d": "hit? done in under a millisecond" }, { "t": "Miss: read the database", "d": "the slow, reliable copy" }, { "t": "Fill the cache", "d": "save it with a TTL" }, { "t": "On change: delete", "d": "write the database, then delete the cached copy" }], "key": [{ "term": "Cache hit and miss", "means": "A hit finds the answer in the cache. A miss does not, so the app falls back to the database." }, { "term": "Hit rate", "means": "The share of reads that are hits. 95% means the database sees only 1 read in 20." }, { "term": "TTL", "means": "How long an entry lives before it expires on its own." }, { "term": "Eviction and LRU", "means": "Throwing entries out when memory is full. LRU throws out the least recently used first.", "advanced": true }, { "term": "Invalidation", "means": "Deleting or updating a cached copy because the real data changed.", "advanced": true }, { "term": "Stale data", "means": "A cached copy that no longer matches the database.", "advanced": true }, { "term": "Cache stampede", "means": "Many requests missing the same expired entry at once and all rebuilding it, overloading the database.", "advanced": true }, { "term": "Request coalescing (single-flight)", "means": "Letting one request rebuild a missing entry while the others wait for its result.", "advanced": true }, { "term": "Write-through", "means": "A different pattern: every write goes to the cache and the database together, so the cache is always fresh, at the cost of slower writes.", "advanced": true }], "numbers": ["Redis read in the same data centre: about **0.2 to 1 ms**. Indexed database read: about **1 to 10 ms**.", "One Redis server handles about **100,000** simple operations a second.", "A **90 to 99%** hit rate is normal for popular data.", "Memory costs about **10 times** more than SSD storage, so caches hold only the hot part of the data."], "how_intro": "The four chapters on the left, explained. Press Watch it to replay one.", "how": [{ "title": "Miss, then fill", "text": ["On a miss the app reads the database and saves the result in the cache, so the cost is paid once per item per TTL.", "Only things that are actually read end up in the cache, so memory is not wasted on data nobody wants."], "sim": "live" }, { "title": "Hits are almost free", "text": ["Every later read is answered from memory. With a 95% hit rate, the database sees one read in twenty.", "That is why a read-heavy system, such as a URL shortener or a news feed, often scales by adding cache before anything else."], "sim": "live" }, { "title": "Keeping the copy fresh", "text": ["When data changes, write the database first, then delete the cached copy. The next read fills it again with the new value.", "If the delete fails, the TTL still fixes the copy eventually. Pick the TTL by asking how stale this data may safely be."], "sim": "live", "code": 'def update_price(id, price):\n    db.execute("UPDATE products SET price = %s WHERE id = %s", (price, id))\n    cache.delete(f"product:{id}")' }, { "title": "Full caches evict", "text": ["A cache is far smaller than the database. When it is full, it throws something out, usually the least recently used entry (LRU).", "Popular items stay in memory because they are read all the time; rare items fall out and are fetched again if anyone asks."], "sim": "live" }, { "title": "Stampedes", "text": ["When a popular entry expires, every request that misses during the rebuild runs the same query.", "One rebuilder (a short lock or single-flight), early refresh and TTL jitter keep the database calm."], "sim": "live" }], "choose": [{ "q": "The product page shows the price, the stock level and the reviews. How should each be cached?", "why": "Ask how stale each one may safely be.", "option": [{ "name": "Cache everything for one hour", "grade": "Weak", "text": "Reviews can wait an hour, but a price or stock level that is an hour out of date sells things you do not have, at the wrong price." }, { "name": "Short TTL and delete on change for price and stock; a long TTL for reviews", "grade": "Strong", "text": "Each piece gets the freshness it needs. Price and stock are deleted from the cache whenever they change; reviews can be an hour old.", "sim": "live" }, { "name": "Do not cache anything that can change", "grade": "Weak", "text": "Almost everything can change. You would lose most of the benefit of caching." }] }, { "q": "A celebrity posts a link, and one item suddenly gets 50,000 reads a second. Its cache entry expires. What happens?", "option": [{ "name": "Nothing special, one request refills it", "grade": "Weak", "text": "Thousands of requests miss at the same instant and all hit the database together. This is called a **cache stampede** and it can take the database down." }, { "name": "Let only one request refill the entry, while the others wait or get the old value", "grade": "Strong", "text": "A short lock (or `request coalescing`) means one database read refills the cache. Refreshing hot keys a little before they expire also helps." }, { "name": "Make the TTL longer", "grade": "Good", "text": "It makes stampedes rarer but does not stop them, and the data stays stale longer." }] }], "tradeoffs": [{ "choice": "When data changes", "pick": "delete the cached copy", "over": "write the new value into the cache", "why": "Two updates racing each other can leave the older value in the cache. Deleting means the next read always fetches the latest. The cost is one extra miss." }, { "choice": "Pattern", "pick": "cache-aside", "over": "write-through", "why": "Cache-aside only caches what is read and keeps working if the cache dies. Write-through keeps the cache always fresh, but every write is slower and the cache fills with data nobody reads." }], "related": ["url-shortener", "news-feed", "distributed-cache", "local-reviews"], "interview": { "intro": "Caching is the first answer to `this is read-heavy`. The interviewer then wants to hear what you cache, for how long, and what happens when it goes stale or the cache dies.", "when": ["When reads outnumber writes by 10 to 1 or more: put a cache in front of the database.", "When the same items are read by many people (popular links, profiles, product pages).", "When latency matters: memory is about 10 times faster than an indexed database read."], "say": [{ "weak": "We add a cache to make it faster.", "strong": "Reads outnumber writes 100 to 1, so I would put Redis in front of Postgres using cache-aside with a 10-minute TTL. At a 95% hit rate the database sees 5% of reads." }, { "weak": "We update the cache when data changes.", "strong": "On a write we update Postgres and then delete the key, rather than set it, to avoid two writers racing. The TTL bounds staleness if a delete is lost." }], "traps": ["Caching data that must never be stale, such as account balances, without saying how it stays correct.", "Forgetting what happens when the cache is empty or down: the database must survive the misses.", "Ignoring hot keys: one very popular item can overload a single cache server or stampede the database."] }, "check": [{ "q": "In cache-aside, what does the app do on a cache miss?", "options": ["Returns an error", "Reads the database, then saves the answer in the cache", "Waits until the cache is filled by someone else"], "answer": 1, "why": "Miss, read the source of truth, fill the cache, answer." }, { "q": "The hit rate is 90%. Out of 1,000 reads, how many reach the database?", "options": ["10", "100", "900"], "answer": 1, "why": "90% are hits, so 10% (100 reads) miss and go to the database." }, { "q": "A price changes in the database. What is the safest thing to do with the cache?", "options": ["Nothing, it will update itself", "Delete the cached copy", "Restart the cache"], "answer": 1, "why": "Deleting makes the next read fetch the new price. The TTL is only the safety net." }, { "q": "The cache is full and a new item arrives. With LRU, what is removed?", "options": ["The newest item", "The item that has gone longest without being read", "A random item"], "answer": 1, "why": "Least recently used: the item least likely to be needed soon." }, { "q": "Which data is a poor fit for a long cache TTL?", "options": ["A product's reviews", "The number of items left in stock", "A country list"], "answer": 1, "why": "Stock changes often and selling what you do not have is costly. Reviews and country lists can be a little old." }, { "q": "A popular cache entry expires and 1,000 requests all query the database for it. What is this, and one fix?", "options": ["Eviction; add memory", "A cache stampede; let one request rebuild while others wait or get the old copy", "Replication lag; read the primary"], "answer": 1, "why": "Coalescing the rebuild (a short lock or single-flight) means one query instead of a thousand." }] }, "sim": [{ "id": "live", "title": "Caching, live", "live": "caching", "intro": "Tablecloth shows the menus of 2,000 restaurants. Every page is read from one database. Follow it into the lunch rush, and watch what a small piece of memory can do. Everything on the board is a running model with real menus in a real cache.", "outro": "You took most of the work off the database, kept the prices right, survived a stampede and a dead cache. Now operate the same system yourself.", "step": [{ "from": "client", "to": "app", "msg": "Read a menu", "kind": "how it works", "t": "Every page asks the database", "say": "A guest opens a menu. The app server reads it from the database, which needs about 10 ms, and sends it back. At 200 guests a second that is easy.", "idea": "Without a cache, the same question is worked out again every time.", "set": { "rps": 200 } }, { "from": "client", "to": "app", "msg": "Lunch", "kind": "problem", "t": "Lunch, and everyone reads the same menus", "say": "At noon 1,000 requests a second arrive and the database can answer 800. Most of them ask for the **same** few hundred popular menus it read a moment ago.", "idea": "Reads repeat. That is wasted work, and it is an opportunity.", "set": { "rps": 1e3 }, "panel": "grow" }, { "from": "client", "to": "app", "msg": "Add a cache", "kind": "solution", "t": "Keep a copy in memory", "say": "The app now looks in a **cache** first. If the menu is there, it takes about a millisecond. If not, the database is asked once and the copy is kept for the next guest. The database is almost idle.", "idea": "Look in the cache, else read and keep a copy. This is called cache-aside.", "set": { "cache": 1 }, "panel": "hit" }, { "from": "client", "to": "app", "msg": "A small one", "kind": "insight", "t": "A small cache catches most of it", "say": "Memory is expensive, so keep only 100 menus, one in twenty. It still answers about half of the requests, because a few menus are far more popular than the rest. When it is full, the copy nobody used for longest leaves.", "idea": "You do not need to cache everything. You need to cache what is hot.", "set": { "size": 100 }, "panel": "size" }, { "from": "client", "to": "app", "msg": "Prices change", "kind": "problem", "t": "The copy is not the truth", "say": "Owners edit their menus, five a second. The database is right at once, but a copy stays in the cache for 60 seconds. Until then guests see the **old price**.", "idea": "Every cache is a promise to be a little wrong. Decide how wrong.", "set": { "size": 2e3, "edit": 1 }, "panel": "old" }, { "from": "client", "to": "app", "msg": "Expire sooner", "kind": "trade-off", "t": "Shorter life, more work", "say": "Keep copies for only 2 seconds. Far fewer guests see an old price, but menus must be fetched again and again, and the database works ten times as hard.", "idea": "A short time to live buys freshness and pays with work.", "set": { "ttl": 2 }, "panel": "old" }, { "from": "client", "to": "app", "msg": "Delete on edit", "kind": "solution", "t": "Delete the copy when it changes", "say": "Copies live for 60 seconds again, but an edit now also **deletes** the copy. The next guest fetches the new menu. Fresh prices and a quiet database, at the same time.", "idea": "Whoever changes the data tells the cache. The time to live is only the safety net.", "set": { "ttl": 60, "inv": 1 }, "panel": "old" }, { "from": "client", "to": "app", "msg": "A stampede", "kind": "problem", "t": "Everyone wants the same page", "say": "A star chef posts a daily special. Two in five guests want it, it takes 120 ms to build, and its copy expires every 2 seconds. In that moment dozens of requests all miss and all ask the database for the **same** page.", "idea": "A popular copy that expires turns into a stampede.", "set": { "hot": 1 }, "panel": "herd" }, { "from": "client", "to": "app", "msg": "One fetches", "kind": "solution", "t": "Let one fetch it, and the rest wait", "say": "The first request that misses fetches the page. The others wait for that one answer instead of asking again. The database builds the special once, and the spike is gone.", "idea": "Never let a crowd do work that one can do for everyone.", "set": { "one": 1 }, "panel": "herd" }, { "from": "client", "to": "app", "msg": "The cache dies", "kind": "problem", "t": "The database had grown used to the help", "say": 'The cache server crashes. Every request goes straight to a database that can carry only a part of them. The whole service is down because of a part that was "only" there for speed.', "idea": "If you cannot live without the cache, it is not optional any more.", "set": { "down": 1 }, "panel": "lost" }, { "from": "client", "to": "app", "msg": "A second cache", "kind": "solution", "t": "Give the cache a spare", "say": "A second cache server holds the same copies. When the first one dies, the second answers, and the database never notices.", "idea": "Protect a cache like any part you depend on.", "set": { "n": 2 }, "panel": "lost" }, { "from": "client", "to": "app", "msg": "The whole design", "kind": "complete design", "t": "The design that survives lunch", "say": "Follow one request: the cache first, one fetch when it is missing, edits that delete the copy, and a spare cache. Four thousand guests a second, and the same small database.", "idea": "Keep what is hot, delete what changed, let one fetch, and have a spare.", "set": { "down": 0, "rps": 4e3 }, "panel": "sum" }] }], "play": { "intro": "You run the shop's product pages. Push the traffic up, watch the database, then switch the cache off and on to see how much work it is doing for you.", "rps": 3e3, "flow": [{ "name": "Read a product", "share": 0.95, "path": ["client", "app", "cache", "db"], "cache": "cache", "hit": 0.95 }, { "name": "Change a product", "share": 0.05, "path": ["client", "app", "db"] }], "node": [{ "id": "app", "n": 2, "cap": 4e3 }, { "id": "cache", "n": 1, "cap": 1e5 }, { "id": "db", "n": 1, "cap": 3e3 }], "goal": [{ "text": "Serve **8,000** requests a second with p95 under **80 ms**.", "rps": 8e3, "p95": 80, "err": 1, "win": "The app servers were the limit. The cache kept the database calm." }, { "text": "Switch the **cache off** and push the **database** past 100%.", "cache": false, "overload": "db", "hold": 2, "win": "Without the cache, every read lands on the database. A cache with a 95% hit rate takes 95% of that work away." }, { "text": "Cache back on: serve **40,000** a second with under **1%** errors and p95 under **150 ms**.", "rps": 4e4, "err": 1, "p95": 150, "cache": true }, { "text": "At **20,000** a second, **kill a server** and keep errors under **1%**.", "rps": 2e4, "killed": true, "err": 1, "win": "Spare capacity means one dead server does not hurt shoppers." }] } } });

// src/js/14-caching.js
{
  let run = function(c, n, seed, keep = true, free = false) {
    let app, mem, db;
    const C = /* @__PURE__ */ new Map(), ver = new Int32Array(KEYS + 1), wait = /* @__PURE__ */ new Map(), ttl = (k) => k === KEYS ? HOT_TTL : c.ttl * 1e3;
    return kPlay({
      n,
      rate: c.rps,
      seed,
      keep,
      look: 3.5,
      setup(s) {
        app = s.st("app", 256);
        mem = s.st("mem", 64);
        db = s.st("db", free ? 1e6 : DB_W);
        if (on(c)) for (let k = Math.min(c.size, KEYS) - 1; k >= 0; k--) {
          const age = s.R() * Math.min(1, pop.p(k) * c.rps * c.ttl) * ttl(k), old = c.edit && !c.inv && s.R() < 1 - Math.exp(-EDITS * pop.p(k) * age / 1e3);
          C.set(k, { end: ttl(k) - age, v: old ? -1 : 0 });
        }
        if (on(c) && c.hot) C.set(KEYS, { end: HOT_TTL * 0.6, v: 0 });
        if (c.edit) {
          const go = () => {
            if (!s.on()) return;
            const k = pop.pick(s.R());
            s.side(function* () {
              yield ["go", "u", "app", RTT / 2, "up"];
              yield ["go", "app", "db", 0.5, "up"];
              ver[k]++;
              if (c.inv && on(c)) {
                yield ["go", "app", "mem", 0.4, "up"];
                C.delete(k);
              }
            });
            s.at(s.t + s.exp(1e3 / EDITS), go);
          };
          go();
        }
      },
      *make(r, s) {
        const k = c.hot && s.R() < HOT ? KEYS : pop.pick(s.R());
        yield ["go", "u", "app", RTT / 2];
        yield ["in", app, 1, null];
        if (on(c)) {
          yield ["go", "app", "mem", 0.4, "ask"];
          const e = C.get(k), found = !!e && e.end > s.t;
          if (found) {
            C.delete(k);
            C.set(k, e);
            r.old = e.v < ver[k] ? 1 : 0;
          }
          yield ["back", "app", "mem", 0.4, found ? "res" : "ask"];
          if (found) {
            r.hit = 1;
            yield ["back", "u", "app", RTT / 2];
            return;
          }
          if (c.one && wait.has(k)) {
            r.hit = 0;
            r.near = 1;
            yield ["take", wait.get(k), "app"];
            yield ["back", "u", "app", RTT / 2];
            return;
          }
        }
        const G = c.one && on(c) ? kGate(s, "mem") : null;
        if (G) wait.set(k, G);
        r.hit = 0;
        r.db = k === KEYS ? HOT_MS : DB_MS;
        yield ["go", "app", "db", 0.5, "ask"];
        yield ["in", db, k === KEYS ? HOT_MS : s.exp(DB_MS), "app", "ask"];
        const v = ver[k];
        yield ["back", "app", "db", 0.5];
        if (on(c)) {
          C.delete(k);
          C.set(k, { end: s.t + ttl(k), v });
          while (C.size > c.size) C.delete(C.keys().next().value);
          if (G) {
            wait.delete(k);
            kOpen(s, G);
          }
        }
        yield ["back", "u", "app", RTT / 2];
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", tight ? "Guests" : "Hungry guests", 0, 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c), L = kLoad(M.busy);
    N.push(kPart("app", "app", "App server", 3.4, 0));
    E.push(["u", "app"]);
    if (c.cache) {
      N.push(kPart("mem", "cache", c.n > 1 ? `Cache ×${c.n}` : "Cache", 6.6, -1.7, on(c) ? { tag: kPct(M.hit) + " found", state: "ok", n: c.n, down: c.down } : { n: c.n, down: c.down, state: "dead", tag: "Down" }));
      E.push(["app", "mem"]);
    }
    N.push(kPart("db", "sql", "Database", c.cache ? 6.3 : 7.2, c.cache ? 1.9 : 0, Object.assign({ low: tight && c.cache ? 1 : 0 }, L)));
    E.push(["app", "db"]);
    return { nodes: N, edges: E };
  };
  const RTT = 40, KEYS = 2e3, DB_W = 8, DB_MS = 10, HOT_MS = 120, HOT_TTL = 2e3, HOT = 0.4, EDITS = 5, pop = kPopular(KEYS);
  const base = { rps: 200, cache: 0, size: 2e3, ttl: 60, edit: 0, inv: 0, hot: 0, one: 0, n: 1, down: 0 };
  const on = (c) => c.cache && c.n > c.down;
  const count = (q, c) => {
    const a = q.filter((r) => !r.bg), b = a.slice(a.length * 0.1 | 0);
    let hit = 0, old = 0, work = 0, near = 0;
    b.forEach((r) => {
      hit += r.hit || 0;
      old += r.old || 0;
      work += r.db || 0;
      near += r.near || 0;
    });
    return { hit: hit / b.length, old: old / b.length, near: near / b.length, work: work / b.length, dbRps: c.rps * (1 - (hit + near) / b.length) };
  };
  const solve = kKeep((c) => {
    let o = count(run(c, 24e3, 7, false, true), c);
    o.busy = c.rps * o.work / 1e3 / DB_W;
    o.cap = c.rps / o.busy;
    if (o.busy >= 1) return Object.assign(o, { stuck: true, out: o.cap, bad: 0 });
    const q = run(c, 24e3, 7, false);
    return Object.assign(kStats(q, c.rps), o, count(q, c));
  });
  const less = (c, o) => solve(Object.assign({}, c, o));
  const PANELS = {
    grow: (c, M) => ["The database, if it stays like this", kGrow(c.rps, M.cap)],
    hit: (c, M) => ["Two ways to get a menu", kRow("From memory", "about 1 ms", "good") + kRow("From the database", "about " + DB_MS + " ms") + kRow("Found in the cache", kPct(M.hit), "good") + kRow("Database asked", kN(M.dbRps) + "/s")],
    size: (c) => ["How much of the menu to keep", kBars([20, 100, 400, 2e3].map((k) => {
      const M = less(c, { size: k });
      return [`${kPct(k / KEYS)} of it`, M.hit, kPct(M.hit) + " found", "", k === c.size];
    }))],
    old: (c, M) => ["How old may a price be?", kBars([2, 10, 60].map((k) => {
      const M2 = less(c, { ttl: k, inv: 0 });
      return [`Keep ${k} s`, M2.old, kPct(M2.old) + " old", "", k === c.ttl && !c.inv];
    }).concat(c.inv ? [["Delete on edit", M.old, kPct(M.old) + " old", "good", true]] : [])) + kRow("Database asked", kN(M.dbRps) + "/s")],
    herd: (c, M) => ["The special expires every 2 s", kRow("It takes the database", HOT_MS + " ms") + kRow("Requests for it meanwhile", "≈ " + kN(c.rps * HOT * HOT_MS / 1e3)) + kRow("That fetch it", c.one ? "1" : "all of them", c.one ? "good" : "bad") + kRow("Slowest 1%", kMs(M.p99), c.one ? "good" : "bad")],
    lost: (c, M) => ["What the database must carry", kRow("With the cache", kN(less(c, { down: 0 }).dbRps) + "/s") + kRow("Now", kN(M.dbRps) + "/s", M.stuck ? "bad" : "good") + kRow("Cache servers working", `${c.n - c.down} of ${c.n}`)],
    sum: (c, M) => ["The whole design", kRow("Serving", kN(c.rps) + "/s", "good") + kRow("Found in the cache", kPct(M.hit)) + kRow("Database asked", kN(M.dbRps) + "/s") + kRow("Old prices shown", kPct(M.old), "good")]
  };
  SD_LIVE.caching = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    slow: 40,
    legend: [["up", "a menu is edited"]],
    warm: () => 700,
    cards: (c, M) => kCards(M, [{ k: "hit", t: "Found in cache", v: M.hit, fmt: kPct, tone: !c.cache ? "" : M.hit > 0.6 ? "good" : "warm" }, kBusyCard(M.busy, "Database busy")]),
    diff: (a, A, b, B) => kDiff(
      a,
      A,
      b,
      B,
      [["rps", "Traffic", (v) => kN(v) + "/s"], [(c) => c.cache ? c.n - c.down : 0, "Cache servers working"], [(c) => c.cache ? c.size : null, "Menus kept", kN], [(c) => c.cache ? c.ttl : null, "Kept for", (v) => v + " s"], ["edit", "Menus edited", (v) => v ? EDITS + "/s" : "no"], ["inv", "An edit deletes the copy", (v) => v ? "yes" : "no"], ["hot", "Daily special", (v) => v ? "on" : "off"], ["one", "Who fetches a missing copy", (v) => v ? "one" : "everyone"]],
      [["Database asked", (M) => M.dbRps, (v) => kN(v) + "/s", true], ["Old prices shown", (M) => M.old, kPct, true], kP99]
    ),
    operate: {
      start: { rps: 700, cache: 0, edit: 1 },
      rps: [50, 6e3],
      counts: [{ k: "n", t: "Cache servers", most: 3, down: "down", when: (S) => S.cache }],
      segs: [
        { k: "cache", t: "Cache", o: [[0, "Off"], [1, "On"]] },
        { k: "size", t: "Menus it can hold", when: (S) => S.cache, o: [[20, "20"], [100, "100"], [400, "400"], [2e3, "All 2,000"]] },
        { k: "ttl", t: "A copy is kept for", when: (S) => S.cache, o: [[2, "2 s"], [10, "10 s"], [60, "60 s"]] },
        { k: "inv", t: "When a menu is edited", when: (S) => S.cache, o: [[0, "Let the copy expire"], [1, "Delete the copy"]] },
        { k: "hot", t: "Daily special", o: [[0, "Off"], [1, "On"]] },
        { k: "one", t: "A missing copy is fetched by", when: (S) => S.cache, o: [[0, "Everyone"], [1, "One, the rest wait"]] }
      ],
      panels: [["hit", "Found"], ["size", "Size"], ["old", "Old prices"]],
      why(c, M) {
        if (c.cache && !on(c)) return `The cache is down, so all **${kN(c.rps)}** requests a second go to the database, which can carry about ${kN(M.cap)}. ${M.stuck ? "It had grown used to the help." : "It copes, for now."}`;
        if (M.stuck) return `**${kN(M.dbRps)}** requests a second reach the database and it can answer about **${kN(M.dbRps / M.busy)}**. ${c.cache ? "Too few are found in the cache: keep more menus, or keep them longer." : "Most of them ask for the same popular menus. Turn the cache on."}`;
        if (c.hot && !c.one && c.cache) return `Every 2 seconds the copy of the special expires. Until a new one arrives, about ${kN(c.rps * HOT * HOT_MS / 1e3)} requests all ask the database for the same page, and the slowest 1% take **${kMs(M.p99)}**.`;
        if (c.cache && c.edit && M.old > 5e-3) return `**${kPct(M.old)}** of guests see an old price, because a copy lives for ${c.ttl} s whatever happens to the menu. Keep it for less time, or delete it when the menu is edited.`;
        if (c.cache) return `**${kPct(M.hit)}** of requests are answered from memory. Only ${kN(M.dbRps)} a second reach the database, which is ${kPct(M.busy)} busy.`;
        return `Every request reads from the database, which is ${kPct(M.busy)} busy. Many of them ask for a menu it read a moment ago.`;
      },
      goals: [
        { text: "Serve **2,000** requests a second or more with the database under **50%** busy.", test: (c, M) => c.rps >= 2e3 && !M.stuck && M.busy < 0.5, win: "The database only does each piece of work once." },
        { text: "Hold only **100** menus and still find about **half** of the requests in the cache.", test: (c, M) => !!on(c) && c.size === 100 && M.hit > 0.45, win: "5% of the menus get about half of the requests. A small cache goes a long way." },
        { text: "Keep copies for **60 s** and show **no old prices**.", test: (c, M) => !!on(c) && c.ttl === 60 && c.edit === 1 && M.old < 1e-3, win: "Deleting on write lets you keep copies long and still be right." },
        { text: "Turn on the **daily special** at 2,000 a second and keep the slowest 1% under **200 ms**.", test: (c, M) => !!c.hot && c.rps >= 2e3 && !M.stuck && M.p99 < 200, win: "One fetches, the rest wait for that one answer." }
      ]
    }
  };
}
