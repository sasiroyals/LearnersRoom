import "./c.ZXCOIMIP.js";
import {
  SD_LIVE,
  kAt,
  kBars,
  kDiff,
  kDots,
  kKeep,
  kMs,
  kN,
  kPart,
  kPct,
  kPlay,
  kRow,
  kStats
} from "./c.AETAAMWO.js";
import {
  SD_CONCEPTS
} from "./c.FO75J3R7.js";
import "./c.EQSB5CTC.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.heavy.39.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "multi-tenancy": { "learn": { "idea": ["A **tenant** is a customer organisation in a shared system. Isolation can be **pooled** (shared tables with tenant_id), **bridged** (a schema per tenant) or **siloed** (a database, or a whole stack, per tenant). More isolation costs more and means more to operate: every schema change runs once per schema or database.", "Pooled systems must make tenant context unavoidable: take the tenant from the authenticated token, carry it through every call, and let the database enforce it with **row-level security**. Add **per-tenant limits** so a noisy neighbour can't starve others, and per-tenant metrics so you can see who uses what.", "Most products go **hybrid**: pooled for the many small tenants, dedicated for the few that need it for size, compliance or data residency. A **tenant catalog** maps each tenant to its plan, limits and home, so moving a tenant is a migration plus one catalog update."], "flow_title": "Serving a tenant's request", "flow": [{ "t": "Identify", "d": "tenant from the token" }, { "t": "Look up", "d": "home, plan, limits in the catalog" }, { "t": "Limit", "d": "per-tenant rates and quotas" }, { "t": "Query", "d": "with enforced tenant filter" }], "key": [{ "term": "Tenant", "means": "One customer organisation using a shared system." }, { "term": "Pooled / siloed", "means": "Shared resources for many tenants, versus dedicated resources per tenant." }, { "term": "Row-level security", "means": "A database feature that filters rows by a policy, such as tenant_id = current tenant." }, { "term": "Noisy neighbour", "means": "A tenant whose load degrades others on shared resources." }, { "term": "Tenant catalog", "means": "The mapping from tenant to plan, limits and where its data lives." }, { "term": "Data residency", "means": "A requirement that a tenant's data stays in a given country or region." }], "numbers": ["One pooled database can hold **tens of thousands** of small tenants.", "A database per tenant at 100,000 tenants means **100,000** schema migrations per release.", "Per-tenant limits cost one counter lookup per request: about **a millisecond** in Redis."], "how_intro": "The three chapters on the left. Press Watch it to replay one.", "how": [{ "title": "Enforce the tenant filter", "text": ["In pooled tables, one forgotten WHERE leaks data.", "Row-level security makes the database apply it on every query."], "sim": "live" }, { "title": "Contain noisy neighbours", "text": ["Shared capacity means one tenant's surge slows all.", "Per-tenant limits and quotas keep shares fair."], "sim": "live" }, { "title": "Pooled and dedicated, one codebase", "text": ["A tenant catalog says where each tenant lives.", "Move big or regulated tenants to dedicated databases without forking the code."], "sim": "live" }], "choose": [{ "q": "A new SaaS product expects 50,000 small business customers. How do you store their data?", "option": [{ "name": "A database per tenant", "grade": "Weak", "text": "50,000 databases to patch, back up and migrate.", "sim": "live" }, { "name": "Pooled tables with tenant_id, row-level security and per-tenant limits", "grade": "Strong", "text": "Cheap, one migration per release, isolation enforced by the database.", "sim": "live" }] }, { "q": "A bank wants to become a customer but requires its data in its own database in Germany. What do you do?", "option": [{ "name": "Fork the codebase for them", "grade": "Weak", "text": "Two products to maintain forever.", "sim": "live" }, { "name": "Place them on a dedicated database in an EU region via the tenant catalog, same code", "grade": "Strong", "text": "Isolation where it's needed, one product.", "sim": "live" }] }], "tradeoffs": [{ "choice": "Isolation model", "pick": "pooled by default, dedicated where justified", "over": "one model for all", "why": "Cost and operations stay low for most, isolation for those who need it." }, { "choice": "Tenant filtering", "pick": "enforced by the database (row-level security)", "over": "remembered in every query", "why": "A forgotten filter returns nothing instead of leaking." }], "related": ["api-metering", "feature-flags", "audit-log"], "interview": { "when": ["Whenever the product is B2B software serving many organisations.", "When asked about data isolation, noisy neighbours or per-customer limits."], "say": [{ "weak": "Each customer gets their own database.", "strong": "Pooled Postgres tables keyed by tenant_id with row-level security set from the token, per-tenant rate limits and query timeouts, and a tenant catalog so enterprise or data-residency customers can be placed on dedicated databases with the same code." }, { "weak": "We filter by tenant in the queries.", "strong": "The tenant comes only from the authenticated token, and the database enforces it, so a missed filter can't leak data." }], "traps": ["Taking the tenant ID from a request parameter the user can change.", "A database per tenant at huge tenant counts.", "No per-tenant limits on shared resources."] }, "check": [{ "q": "What does row-level security give a pooled database?", "options": ["Encryption", "Automatic filtering of rows to the current tenant", "Faster queries"], "answer": 1, "why": "A forgotten WHERE no longer leaks other tenants' rows." }, { "q": "One tenant's heavy export slows everyone. What is this called and what contains it?", "options": ["Split brain; consensus", "A noisy neighbour; per-tenant limits", "A cache stampede; jitter"], "answer": 1, "why": "Limits bound any tenant's share of shared capacity." }, { "q": "Where should the app get the tenant from?", "options": ["A URL parameter", "The authenticated token", "A cookie the user can edit"], "answer": 1, "why": "Only the authenticated identity can be trusted." }, { "q": "What does a tenant catalog store?", "options": ["Product images", "Each tenant's plan, limits and where its data lives", "Passwords"], "answer": 1, "why": "It makes placement a lookup." }] }, "sim": [{ "id": "live", "title": "Multi-tenancy, live", "live": "multi-tenancy", "intro": "You sell the same shop software to fifty shops. Shall each get its own servers, or do they share? You will see what it saves, and two ways it can go badly wrong.", "outro": "Share by default, let the database guard the walls, and give the big one room. Now a sale is on. Keep all fifty happy.", "step": [{ "from": "small", "to": "api", "msg": "One each", "kind": "how it works", "t": "Fifty shops, fifty servers", "say": "Every shop gets its own server. Nobody can see or disturb anybody. But each server has almost nothing to do, and you pay for all of them. A new shop needs a new server first.", "idea": "Safe, simple, and expensive.", "panel": "price" }, { "from": "small", "to": "api", "msg": "Share", "kind": "solution", "t": "Four servers for all", "say": "Now all shops use the same four servers and the same tables. Each row says which shop it belongs to. The bill falls to less than a tenth, and a new shop is just a new row. This is **multi-tenancy**.", "idea": "Tenants of one house share the roof.", "set": { "way": "pool" }, "panel": "price" }, { "from": "small", "to": "api", "msg": "A forgotten word", "kind": "problem", "t": "Shop A sees everything", "say": "Every question to the database must say “only this shop”. On one new page somebody forgot it. Now shop A sees the orders of all fifty.", "idea": "One forgotten word opens every door.", "set": { "filt": "code" }, "panel": "leak" }, { "from": "small", "to": "api", "msg": "The database guards", "kind": "solution", "t": "It adds the word itself", "say": "The database now knows which shop is asking and adds “only this shop” to every question. The page still has its mistake, but it can no longer show what is not theirs. This is **row-level security**.", "idea": "Do not rely on nobody ever forgetting.", "set": { "filt": "db" }, "panel": "leak" }, { "from": "small", "to": "api", "msg": "A loud neighbour", "kind": "problem", "t": "One shop has a sale", "say": "The biggest shop suddenly sends 600 requests a second, three times as many as all others together. The shared servers cannot keep up, and 49 shops that did nothing wrong stand still.", "idea": "Who shares a house hears the neighbours.", "set": { "big": 600 }, "panel": "who" }, { "from": "small", "to": "api", "msg": "A limit for each", "kind": "solution", "t": "Fair shares", "say": "No shop may send more than 50 a second. What is over is refused at once and costs next to nothing. The others are quick again and do not even notice the sale.", "idea": "One may be loud, but not at the cost of all.", "set": { "lim": 1 }, "panel": "who" }, { "from": "small", "to": "api", "msg": "And the big one?", "kind": "trade-off", "t": "Refused in its best hour", "say": "The big shop is your best customer. Now most of its buyers are sent away while it has a sale. The limit protects the others, but it does not help the one who really needs more.", "idea": "Fair is not always right.", "panel": "who" }, { "from": "small", "to": "api", "msg": "A house of its own", "kind": "improvement", "t": "The big one moves out", "say": "The biggest shop gets its own servers, and pays for them. The others go on sharing. All of them run the same program, so you repair everything only once.", "idea": "Share where you can, separate where you must.", "set": { "way": "apart", "lim": 0 }, "panel": "who" }, { "from": "small", "to": "api", "msg": "Three ways", "kind": "insight", "t": "You can mix them", "say": "With an own server for everyone nothing can go wrong, and it costs many times more. Sharing is cheapest, until one gets loud. Most software ends up in between.", "idea": "Let a customer move when it grows.", "panel": "ways" }, { "from": "small", "to": "api", "msg": "The whole design", "kind": "complete design", "t": "What to remember", "say": "Small customers share. The database keeps them apart, a limit keeps them fair, and the biggest get their own servers.", "idea": "One program, many shops, clear walls.", "panel": "sum" }] }], "play": { "intro": "Small tenants and one enterprise tenant share the app servers and the pooled database. Push traffic and see what fills.", "rps": 2e3, "flow": [{ "name": "Small tenants", "share": 0.8, "path": ["small", "api", "pool"] }, { "name": "Enterprise tenant", "share": 0.2, "path": ["big", "api", "pool"] }], "goal": [{ "text": "Push traffic until the **pooled database** goes past 100%.", "overload": "pool", "hold": 2, "win": "Shared capacity: one tenant's surge is everyone's problem unless limited." }, { "text": "Handle **6,000** requests a second with p95 under **200 ms** and under **1%** errors.", "rps": 6e3, "p95": 200, "err": 1 }] } } });

// src/js/14-multi-tenancy.js
{
  let run = function(c, n, seed, keep = true) {
    let P = [], B, tokens = 10, last = 0;
    const all = c.rps + c.big, share = c.big / all;
    return kPlay({
      n,
      rate: all,
      seed,
      keep,
      look: 8,
      setup(s) {
        const k = c.way === "own" ? 3 : c.n;
        for (let i = 0; i < (c.way === "own" ? SHOPS : k); i++) P.push(s.st("s" + (c.way === "own" ? i % 3 : 0), W));
        B = s.st("big", c.way === "own" ? W * Math.max(1, Math.ceil(c.big / ONE / 0.75)) : BIGN * W);
      },
      *make(r, s) {
        const big = r.big = s.R() < share ? 1 : 0, who = big ? "b" : "u";
        let S = P[Math.floor(s.R() * P.length)];
        if (big && c.way !== "pool") S = B;
        yield ["go", who, S.id, RTT / 2, big ? "up" : "req"];
        if (big && c.way === "pool" && c.lim) {
          tokens = Math.min(10, tokens + (s.t - last) / 1e3 * LIMIT);
          last = s.t;
          if (tokens < 1) {
            r.bad = 1;
            yield ["back", who, S.id, RTT / 2, "fail"];
            return;
          }
          tokens--;
        }
        yield ["in", S, s.exp(WORK), who, big ? "up" : "req"];
        if (!big && c.way !== "own" && c.filt === "code" && s.R() < NEWPAGE) r.leak = 1;
        yield ["back", who, S.id, RTT / 2, r.leak ? "fail" : "res"];
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", c.big ? tight ? "Others" : "The other shops" : tight ? "Shops" : "50 shops", 0, 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c), hot = M.busy >= 1, st = { state: hot ? "over" : M.busy >= 0.7 ? "warm" : "ok" }, lb = hot ? "Overloaded" : kPct(M.busy) + " busy";
    const own = c.way === "own", k = own ? 3 : 1;
    for (let i = 0; i < k; i++) {
      N.push(own ? kPart("s" + i, "app", tight ? ["A", "B", "…"][i] : ["Shop A’s own", "Shop B’s own", "48 more"][i], ...kAt(4.6, -2.4 + i * 2.5), Object.assign({ small: 1, low: i === 2 ? 1 : 0, tag: i === 2 && !tight ? lb : "" }, st)) : kPart("s0", "app", `Shared ×${c.n}`, ...kAt(5, 0), Object.assign({ n: c.n, tag: tight ? "" : lb }, st)));
      E.push(["u", "s" + i]);
    }
    if (c.big) {
      N.push(kPart("b", "client", tight ? "Big" : "The big shop", ...kAt(0.2, 3.8), { small: 1, low: 1, tag: tight ? "" : c.lim && c.way === "pool" ? kPct(M.no) + " refused" : kN(c.big) + "/s", state: c.way === "pool" ? c.lim ? "warm" : "over" : "ok" }));
      if (c.way === "pool") for (let i = 0; i < k; i++) E.push(["b", "s" + i]);
      else {
        N.push(kPart("big", "app", tight ? "Own" : `Its own ×${c.way === "own" ? Math.ceil(c.big / ONE / 0.75) : BIGN}`, ...kAt(4.6, 5.4), { small: 1 }));
        E.push(["b", "big"]);
      }
    }
    return { nodes: N, edges: E };
  };
  const RTT = 40, SHOPS = 50, W = 2, WORK = 20, ONE = W * 1e3 / WORK, NEWPAGE = 1 / 50, LIMIT = 50, BIGN = 8, PRICE = 100;
  const base = { rps: 200, way: "own", n: 4, filt: "hand", big: 0, lim: 0 };
  const small = (c) => c.rps, bigIn = (c) => c.big && c.way === "pool" ? Math.min(c.big, c.lim ? LIMIT : Infinity) : 0;
  const servers = (c) => c.way === "own" ? SHOPS + (c.big ? Math.ceil(c.big / ONE / 0.75) - 1 : 0) : c.n + (c.way === "apart" ? BIGN : 0);
  const poolBusy = (c) => c.way === "own" ? c.rps / SHOPS / ONE : (small(c) + bigIn(c)) / (c.n * ONE);
  const solve = kKeep((c) => {
    const busy = poolBusy(c), X = { busy, n: servers(c), price: servers(c) * PRICE, leak: c.way !== "own" && c.filt === "code" ? NEWPAGE : 0, no: c.big ? 1 - (c.way === "pool" ? bigIn(c) : c.big) / c.big : 0 };
    if (busy >= 1) return Object.assign(X, { stuck: true, out: c.n * ONE, bad: 0 });
    const q = run(c, 14e3, 7, false), o = q.filter((r) => !r.big);
    return Object.assign(kStats(o, c.rps), X, { bad: 0 });
  });
  const like = (c, o) => solve(Object.assign({}, c, o)), usd = (v) => "$" + kN(v), p99 = (M) => M.stuck ? Infinity : M.p99, ms = (v) => isFinite(v) ? kMs(v) : "no limit";
  const PANELS = {
    price: (c) => ["What it costs in a month", kBars([["Own servers", { way: "own", big: 0 }], ["Shared", { way: "pool", big: 0 }]].map(([t, o]) => {
      const M = like(c, o);
      return [t, M.price, usd(M.price), o.way === "own" ? "bad" : "good", c.way === o.way];
    })) + kRow("For one shop, own", usd(PRICE)) + kRow("For one shop, shared", usd(c.n * PRICE / SHOPS), "good") + kRow("Own server is", kPct(c.rps / SHOPS / ONE) + " busy", "bad") + kRow("Shared ones are", kPct(like(c, { way: "pool", big: 0 }).busy) + " busy")],
    leak: (c, M) => ["The new page asks", `<p class="st-sum">orders <b>${c.filt === "db" ? "where shop = A" : "of … everybody"}</b></p>` + kRow("Written by", c.filt === "db" ? "the database, always" : "a person, each time", c.filt === "db" ? "good" : "bad") + kRow("Shop A sees", c.filt === "db" ? "its own orders" : "all 50 shops", c.filt === "db" ? "good" : "bad") + kRow("Requests that leak", kPct(M.leak), M.leak ? "bad" : "good") + kRow("In a day", kN(M.leak * c.rps * 86400), M.leak ? "bad" : "good")],
    who: (c, M) => {
      const b = bigIn(c), cap = c.n * ONE;
      return ["Who uses the shared ones?", kBars([["49 others", c.rps, kN(c.rps) + "/s", ""], ["The big shop", b, kN(b) + "/s", b > c.rps ? "bad" : "good"]]) + kRow("They can do", kN(cap) + "/s") + kRow("Asked for", kN(c.rps + b) + "/s", c.rps + b >= cap ? "bad" : "good") + kRow("Others: slowest 1%", ms(p99(M)), M.stuck ? "bad" : "good") + kRow("Big shop refused", kPct(M.no), M.no > 0.01 ? "bad" : "good")];
    },
    ways: (c) => ["Three ways", [["Own", { way: "own" }], ["Shared", { way: "pool" }], ["Big one apart", { way: "apart" }]].map(([t, o]) => {
      const M = like(c, o);
      return kRow(t + (c.way === o.way ? " ←" : ""), `${usd(M.price)}, ${M.stuck ? "stuck" : M.no > 0.01 ? kPct(M.no) + " refused" : "fine"}`, M.stuck || M.no > 0.01 ? "bad" : "good");
    }).join("") + kRow("One mistake hits", c.way === "own" ? "one shop" : "all who share") + kRow("A new shop", c.way === "own" ? "needs a server" : "is a new row", c.way === "own" ? "bad" : "good")],
    sum: (c, M) => ["The whole design", kRow("Small shops", "share") + kRow("Only your own", "the database checks") + kRow("Each has", "a limit") + kRow("The biggest", "its own servers") + kRow("The program", "the same for all") + kRow("A month", usd(M.price))]
  };
  SD_LIVE["multi-tenancy"] = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    legend: [["up", "the big shop"], ["fail", "refused, or not theirs"]],
    slow: 8,
    cards: (c, M) => [{ k: "p99", t: c.big ? "Others: slowest 1%" : "Slowest 1% over", v: p99(M), fmt: ms, tone: M.stuck ? "bad" : "" }, { k: "leak", t: "See other shops", v: M.leak, fmt: kPct, tone: M.leak ? "bad" : "good" }, { k: "no", t: "Big shop refused", v: M.no, fmt: kPct, tone: M.no > 0.01 ? "bad" : "good" }, { k: "price", t: "A month", v: M.price, fmt: usd, tone: M.price > 3e3 ? "bad" : "" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Requests", (v) => kN(v) + "/s"], ["way", "The shops", (v) => ({ own: "have a server each", pool: "share", apart: "share, but the big one is apart" })[v]], [(c) => c.way === "own" ? null : c.n, "Shared servers"], [(c) => c.way === "own" ? null : c.filt, "“Only this shop”", (v) => ({ hand: "is written by hand", code: "was forgotten on a new page", db: "is added by the database" })[v]], ["big", "The big shop sends", (v) => v ? kN(v) + "/s" : "no more than others"], [(c) => c.way === "pool" ? c.lim : null, "A limit for each shop", (v) => v ? LIMIT + "/s" : "none"]], [["Slowest 1%", p99, ms, true], ["See other shops", (M) => M.leak, kPct, true], ["Big shop refused", (M) => M.no, kPct, true], ["A month", (M) => M.price, usd, true]]),
    operate: {
      start: { way: "pool", big: 600, filt: "code" },
      rps: [50, 600],
      rate: "The other shops",
      counts: [{ k: "n", t: "Shared servers", most: 6, when: (S) => S.way !== "own" }],
      panels: [["who", "Who uses it"], ["leak", "The new page"], ["ways", "Three ways"], ["price", "Price"]],
      segs: [{ k: "way", t: "The shops", o: [["own", "Own servers"], ["pool", "All share"], ["apart", "Big one apart"]] }, { k: "lim", t: "Limit for each shop", when: (S) => S.way === "pool", o: [[0, "None"], [1, "50/s"]] }, { k: "filt", t: "“Only this shop”", when: (S) => S.way !== "own", o: [["code", "Written by hand"], ["db", "The database adds it"]] }, { k: "big", t: "The big shop", o: [[0, "Quiet"], [600, "Has a sale"]] }],
      why(c, M) {
        const leak = M.leak ? ` And one page in ${1 / NEWPAGE} shows the orders of **other shops**.` : "";
        if (M.stuck) return `${c.n} servers can do ${kN(c.n * ONE)} a second and get **${kN(c.rps + bigIn(c))}**. ${bigIn(c) > c.rps ? "Most of it is one shop, and all others wait with it." : "That is too much."}${leak}`;
        if (c.way === "own") return `Nobody can disturb anybody. But ${M.n} servers cost **${usd(M.price)}** a month, and most of them are ${kPct(M.busy)} busy.`;
        if (M.no > 0.01) return `The other shops are quick again. The big one is sent away **${kPct(M.no)}** of the time, in the middle of its sale.${leak}`;
        return `${c.way === "apart" ? "The big shop has its own servers, and the others do not notice its sale." : "All share the same servers."} It costs **${usd(M.price)}** a month.${leak}`;
      },
      goals: [
        { text: "The big shop has a sale. Protect the **others**, on shared servers.", test: (c, M) => c.big > 0 && c.way === "pool" && c.lim === 1 && !M.stuck, win: "One loud shop no longer takes it all." },
        { text: "Refuse **nobody** and stay under **$2,000**.", test: (c, M) => c.big > 0 && !M.stuck && M.no < 0.01 && M.price < 2e3, win: "Most share. Who is big gets room of its own." },
        { text: "Make sure **no shop** sees another.", test: (c, M) => c.way !== "own" && !M.stuck && M.leak === 0, win: "What must never be forgotten should not depend on people." }
      ]
    }
  };
}
