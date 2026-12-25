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
} from "./c.DM7UCQQ2.js";
import "./c.ZXCOIMIP.js";
import {
  SD_CONCEPTS
} from "./c.FO75J3R7.js";
import "./c.SYNBFMHN.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.heavy.2.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "authorization": { "learn": { "idea": ["**Authentication** proves who the caller is; **authorization** decides what they may do. Check on **every request**, on the server, and **deny by default**.", "**RBAC** (roles) answers what kind of action a caller may take. It doesn't answer which records: the classic bug is an **IDOR**, where changing an ID shows someone else's data. Always check the caller against the specific record (ownership, tenant), ideally enforced in one place such as a policy engine or database **row-level security**. **ABAC** adds rules on attributes (region, department, time); relationship-based models (as in Google's Zanzibar paper, and OpenFGA) handle sharing, such as documents shared with teams.", "Services need identities too. Give each its own (IAM roles, Kubernetes service accounts, OAuth client credentials) with **short-lived credentials** and only the **scopes** it needs. Shared, long-lived keys mean one leak or bug can do anything."], "flow_title": "An authorization decision", "flow": [{ "t": "Who", "d": "the authenticated user or service" }, { "t": "What", "d": "the action: read, update, delete" }, { "t": "Which", "d": "the specific record and its attributes" }, { "t": "Decide", "d": "policy says allow or deny; log it" }], "key": [{ "term": "Authentication vs authorization", "means": "Who you are, versus what you are allowed to do." }, { "term": "RBAC", "means": "Role-based access control: permissions granted to roles, roles to users." }, { "term": "ABAC", "means": "Attribute-based access control: rules over attributes of the user, the record and the context." }, { "term": "IDOR", "means": "Insecure direct object reference: accessing another user's record by changing its ID." }, { "term": "Least privilege", "means": "Give each user or service only the permissions it needs." }, { "term": "Scope", "means": "A permission carried in a token, such as invoices:read." }], "numbers": ["Broken access control is first in the **OWASP Top 10 (2021)** list of web application risks.", "Service credentials from IAM roles typically last **an hour** or less, and are renewed automatically.", "A policy check with data already loaded costs **microseconds to a millisecond**."], "how_intro": "The three chapters on the left. Press Watch it to replay one.", "how": [{ "title": "Check the record, not just the role", "text": ["A valid role doesn't mean this record is yours.", "Ownership checks on every request, enforced in one place."], "sim": "live" }, { "title": "Rules on attributes", "text": ["Region, tenant or department rules need attributes of the user and the record.", "Keep them in a policy that is reviewed and tested."], "sim": "live" }, { "title": "Least privilege for services", "text": ["Each service gets its own short-lived identity and only the scopes it needs."], "sim": "live" }], "choose": [{ "q": "An endpoint returns /orders/{id}. How do you make sure customers only see their own?", "option": [{ "name": "Hide other IDs in the UI", "grade": "Weak", "text": "Anyone can type a different number.", "sim": "live" }, { "name": "Check order.owner == caller on every request, enforced centrally (policy or row-level security)", "grade": "Strong", "text": "The rule can't be forgotten by a new endpoint.", "sim": "live" }] }, { "q": "A reporting job needs to read the orders database. Which credentials?", "option": [{ "name": "The application's admin database user", "grade": "Weak", "text": "A bug or leak could change or delete orders.", "sim": "live" }, { "name": "Its own read-only identity with short-lived credentials", "grade": "Strong", "text": "The worst case is reading, and every query is attributable.", "sim": "live" }] }], "tradeoffs": [{ "choice": "Where rules live", "pick": "one policy module or engine", "over": "if-statements spread across endpoints", "why": "Reviewed and tested once; new endpoints can't skip them." }, { "choice": "Service access", "pick": "per-service identities with narrow scopes", "over": "a shared admin key", "why": "Limits damage and makes every action attributable." }], "related": ["payments", "collab-editor", "file-sync"], "interview": { "when": ["Whenever the design has users who must not see each other's data.", "When asked how services authenticate to each other."], "say": [{ "weak": "Users log in with JWTs, so it's secure.", "strong": "The JWT authenticates; every request then checks the caller may perform this action on this record. Ownership and tenant rules live in one policy module, with Postgres row-level security as a second line, and services use IAM roles with read-only scopes where possible." }, { "weak": "Admins can do everything, users can do user things.", "strong": "RBAC for actions, plus record-level checks against owner and tenant, and ABAC for support agents' region restrictions." }], "traps": ["Checking roles but not record ownership.", "Doing authorization only in the front end.", "One shared admin credential for every service."] }, "check": [{ "q": "A customer reads another customer's order by changing the ID in the URL. What is this?", "options": ["A CSRF attack", "An IDOR: a missing record-level check", "A DDoS"], "answer": 1, "why": "The role check passed; nobody checked the record." }, { "q": "Which rule needs ABAC rather than plain RBAC?", "options": ["Admins may delete invoices", "Support may read invoices only for customers in their region", "Customers may read invoices"], "answer": 1, "why": "It depends on attributes of the user and the record." }, { "q": "Where must authorization be enforced?", "options": ["In the browser", "On the server, on every request", "Only at login"], "answer": 1, "why": "Clients can be modified; the server decides." }, { "q": "What's the best credential for a service that only reads invoices?", "options": ["A shared admin API key", "Its own short-lived identity with an invoices:read scope", "A user's password"], "answer": 1, "why": "Least privilege, and every action is attributable." }] }, "sim": [{ "id": "live", "title": "Authorization, live", "live": "authorization", "intro": "You know who somebody is. But may they see this invoice? A shop asks that question a hundred times a second, and it is surprisingly easy to ask it wrong.", "outro": "Who, what, and whose. Then one place for the rule, and small keys for services. Now close the holes yourself.", "step": [{ "from": "user", "to": "gw", "msg": "Logged in is enough", "kind": "how it works", "t": "So it seems", "say": "Ada opens her invoice at an address that ends in 512. The site checks that she is logged in and shows it. Two people in a hundred are curious and try 511 and 513.", "idea": "Who you are is only the first question.", "panel": "who" }, { "from": "user", "to": "gw", "msg": "A different number", "kind": "problem", "t": "And there is Ben’s invoice", "say": "It works. The site only asked if they are logged in, and they are. More than a hundred thousand times a day an invoice is seen by the wrong people, and nothing looks like an error.", "idea": "This is one of the most common holes of all.", "panel": "who" }, { "from": "user", "to": "gw", "msg": "Roles", "kind": "improvement", "t": "What kind of person is it?", "say": "Now there are roles. Customers may read, staff may change, and only the boss may delete. That is useful: Ben can no longer delete anything. But he can still read Ada’s invoice, because he is a customer, and customers may read.", "idea": "A role says what. It does not say whose.", "set": { "check": "role" }, "panel": "roles" }, { "from": "user", "to": "gw", "msg": "Is it yours?", "kind": "solution", "t": "Look at the invoice, too", "say": "Before it shows an invoice, the site looks at whose it is. If it is not yours, you get “not found”. The curious ones now see nothing.", "idea": "Check the person, the action, and the thing.", "set": { "check": "own" }, "panel": "who" }, { "from": "user", "to": "gw", "msg": "A new program", "kind": "problem", "t": "Somebody forgot", "say": "The shop now has a phone app and a program for partners. Each has its own check, written by different people. In the third one it was forgotten, and nobody noticed.", "idea": "What is written three times is wrong once.", "set": { "three": 1, "forgot": 1 }, "panel": "places" }, { "from": "user", "to": "gw", "msg": "One place", "kind": "solution", "t": "All ask the same rule", "say": "The rule moves to one place, and all programs ask there. A new program cannot forget it, because without an answer it shows nothing. And if the rule changes, it changes everywhere.", "idea": "Write it once, ask it always.", "set": { "one": 1 }, "panel": "places" }, { "from": "user", "to": "gw", "msg": "Remember it?", "kind": "trade-off", "t": "Quicker, and a little old", "say": "Asking every time takes a few milliseconds, and if the rules are down, nobody gets in. If each program remembers an answer for a minute, that is better. But whoever was dismissed today can still look for one more minute.", "idea": "Quick, or up to the second.", "set": { "stale": 60 }, "panel": "cost" }, { "from": "user", "to": "gw", "msg": "Services, too", "kind": "problem", "t": "The mail service has a master key", "say": "Programs ask for invoices as well. The mail service sends out forty of them a day, but its key can read all of them and even delete them. Now somebody breaks into it.", "idea": "A program is also somebody.", "set": { "stale": 0, "broke": 1 }, "panel": "keys" }, { "from": "user", "to": "gw", "msg": "Small keys", "kind": "solution", "t": "Only what it needs", "say": "The mail service gets a key for today’s mails, and for nothing else. The break-in still happens, but it reaches forty invoices instead of two hundred thousand.", "idea": "Give everybody as little as possible. That is **least privilege**.", "set": { "wide": 0 }, "panel": "keys" }, { "from": "user", "to": "gw", "msg": "The whole design", "kind": "complete design", "t": "What to remember", "say": "Ask three things at every request: who are you, what may you do, and is this yours? Keep the rule in one place, and give every service only the key it needs.", "idea": "If nobody said yes, the answer is no.", "set": { "broke": 0 }, "panel": "sum" }] }], "play": { "intro": "Requests pass the gateway to the invoices service, which checks each one before reading the database. Push the traffic and see what fills.", "rps": 1500, "flow": [{ "name": "Invoice reads", "share": 1, "path": ["user", "gw", "api", "db"] }], "goal": [{ "text": "Push traffic until the **invoices service** goes past 100%.", "overload": "api", "hold": 2, "win": "Authorization checks run on every request; keep them cheap (data already loaded, policies cached)." }, { "text": "Handle **5,000** requests a second with p95 under **200 ms** and under **1%** errors.", "rps": 5e3, "p95": 200, "err": 1 }] } } });

// src/js/14-authorization.js
{
  let run = function(c, n, seed, keep = true) {
    let S = {}, G, D;
    return kPlay({
      n,
      rate: c.rps,
      seed,
      keep,
      look: 10,
      setup(s) {
        APPS.forEach(([k]) => {
          S[k] = s.st(k, 20);
        });
        G = s.st("guard", 20);
        D = s.st("db", 20);
      },
      *make(r, s) {
        const x = s.R(), k = !c.three ? "web" : x < 0.5 ? "web" : x < 0.9 ? "app" : "part", staff = s.R() < STAFF, curious = !staff && s.R() < CURIOUS, left = staff && s.R() < LEFT * Math.min(1, c.stale / 60);
        r.nosy = curious ? 1 : 0;
        yield ["go", "u", k, RTT / 2];
        yield ["in", S[k], s.exp(WORK), "u"];
        const forgot = c.forgot && !c.one && k === "part", how = forgot ? "in" : c.check;
        if (c.one && !c.stale) {
          yield ["go", k, "guard", 1, "ask"];
          yield ["in", G, s.exp(ASK - 2), k, "ask"];
          yield ["back", k, "guard", 1];
        }
        yield ["go", k, "db", 1, "up"];
        yield ["in", D, s.exp(DB), k, "up"];
        yield ["back", k, "db", 1];
        const foreign = curious || left, stop = curious && how === "own";
        if (stop) {
          r.no = 1;
          yield ["back", "u", k, RTT / 2, "wait"];
          return;
        }
        if (foreign) {
          r.leak = 1;
          yield ["back", "u", k, RTT / 2, "fail"];
          return;
        }
        yield ["back", "u", k, RTT / 2];
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", "People", 0, 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    const A = c.three ? APPS : APPS.slice(0, 1);
    A.forEach(([k, t], i) => {
      const miss = c.forgot && !c.one && k === "part";
      N.push(kPart(k, "app", tight ? ["Web", "App", "Partner"][i] : t, ...kAt(3.3, A.length === 1 ? -1.3 : -3.8 + i * 2.6), Object.assign({ small: A.length > 1 ? 1 : 0, low: i === 2 ? 1 : 0 }, miss ? { state: "over", tag: tight ? "" : "Forgot to check" } : {})));
      E.push(["u", k]);
    });
    N.push(kPart("db", "sql", "Invoices", ...kAt(7.2, -1.4), c.broke && c.wide ? { state: "over", tag: tight ? "" : "All can be read" } : {}));
    A.forEach(([k]) => E.push([k, "db"]));
    if (c.one) {
      N.push(kPart("guard", "guard", tight ? "Rules" : "One set of rules", ...kAt(7.2, -5), { small: 1 }));
      A.forEach(([k]) => E.push([k, "guard", c.stale ? "dash" : ""]));
    }
    if (c.broke) {
      N.push(kPart("mail", "worker", tight ? "Mails" : "Mail service", ...kAt(6.4, 2.3), { small: 1, low: 1, state: "over", tag: tight ? "Broken into" : "Broken into" }));
      E.push(["mail", "db"]);
    }
    return { nodes: N, edges: E };
  };
  const RTT = 40, WORK = 10, DB = 5, CURIOUS = 0.02, STAFF = 0.05, LEFT = 0.01, ASK = 4, APPS = [["web", "Website", 0.5], ["app", "Phone app", 0.4], ["part", "For partners", 0.1]], TOTAL = 2e5, NEED = 40;
  const base = { rps: 100, three: 0, check: "in", one: 0, forgot: 0, stale: 0, wide: 1, broke: 0 };
  const solve = kKeep((c) => {
    const q = run(c, 24e3, 7, false), f = (g) => q.filter(g).length / q.length;
    return Object.assign(kStats(q, c.rps), { bad: 0, leak: f((r) => r.leak), no: f((r) => r.no), nosy: f((r) => r.nosy), reach: c.wide ? TOTAL : NEED });
  });
  const like = (c, o) => solve(Object.assign({}, c, o)), pc = (v) => v > 0 && v < 0.1 ? (v * 100).toFixed(v < 0.01 ? 2 : 1) + "%" : kPct(v), day = (c, v) => kN(v * c.rps * 86400), yes = (b, a = "yes", n = "no") => b ? a : n;
  const PANELS = {
    who: (c, M) => ["May Ben see invoice 512?", kRow("Is he logged in?", "yes") + kRow("Is he a customer?", c.check === "in" ? "not asked" : "yes", c.check === "in" ? "bad" : "") + kRow("Is it his invoice?", c.check === "own" ? "no, it is Ada’s" : "not asked", c.check === "own" ? "good" : "bad") + kRow("So he sees", c.check === "own" ? "nothing" : "Ada’s invoice", c.check === "own" ? "good" : "bad") + kRow("In a day", day(c, M.leak), M.leak > 0 ? "bad" : "good")],
    roles: (c) => ["Who may do what?", kRow("Customer", "read invoices") + kRow("Shop staff", "read, change") + kRow("Boss", "read, change, delete") + kRow("Ben deletes one", c.check === "in" ? "works" : "refused", c.check === "in" ? "bad" : "good") + kRow("Ben reads Ada’s", c.check === "own" ? "refused" : "works", c.check === "own" ? "good" : "bad")],
    places: (c, M) => ["Who checks?", kRow("Website", "checks", "good") + kRow("Phone app", "checks", "good") + kRow("For partners", c.one ? "checks" : c.forgot ? "forgot it" : "checks", c.one || !c.forgot ? "good" : "bad") + kRow("The rule is written", c.one ? "once" : "3 times", c.one ? "good" : "bad") + kRow("Not theirs, in a day", day(c, M.leak), M.leak > 0 ? "bad" : "good")],
    cost: (c, M) => ["Ask each time, or remember?", kBars([["Ask each time", 0], ["Remember 1 min", 60]].map(([t, stale]) => {
      const X = like(c, { one: 1, stale });
      return [t, X.avg, kMs(X.avg), "", c.stale === stale];
    })) + kRow("Right removed", c.stale ? "known within a minute" : "known at once", c.stale ? "" : "good") + kRow("Rules are down", c.stale ? "goes on for a minute" : "nobody gets in", c.stale ? "" : "bad")],
    keys: (c, M) => ["The mail service is broken into", kBars([["Key to everything", 1], ["Only today’s mails", 0]].map(([t, w]) => [t, w ? 1 : NEED / TOTAL, kN(w ? TOTAL : NEED), w ? "bad" : "good", c.wide === w])) + kRow("Invoices it can read", kN(M.reach), c.wide ? "bad" : "good") + kRow("Invoices it needs", kN(NEED)) + kRow("May it delete?", yes(c.wide), c.wide ? "bad" : "good")],
    sum: (c, M) => ["The whole design", kRow("Logged in", "who are you?") + kRow("Role", "what may you do?") + kRow("Is it yours?", "to which one?") + kRow("The rule", "in one place") + kRow("Each service", "only what it needs") + kRow("Saw what is not theirs", pc(M.leak), M.leak > 0 ? "bad" : "good")]
  };
  SD_LIVE.authorization = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    legend: [["ask", "may they?"], ["up", "reads an invoice"], ["fail", "saw what is not theirs"]],
    slow: 8,
    cards: (c, M) => [{ k: "leak", t: "Saw what is not theirs", v: M.leak, fmt: pc, tone: M.leak > 0 ? "bad" : "good" }, { k: "no", t: "Refused", v: M.no, fmt: pc, tone: "" }, { k: "p50", t: "Half answered in", v: M.p50, fmt: kMs, tone: "" }, { k: "reach", t: "A break-in reaches", v: M.reach, fmt: (v) => kN(v) + " invoices", tone: c.wide ? c.broke ? "bad" : "" : "good" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Requests", (v) => kN(v) + "/s"], ["check", "It checks", (v) => ({ in: "if you are logged in", role: "what kind of person you are", own: "if it is yours" })[v]], ["three", "Programs that show invoices", (v) => v ? 3 : 1], ["forgot", "The new one", (v) => v ? "forgot the check" : "checks"], ["one", "The rule is", (v) => v ? "in one place" : "in each program"], [(c) => c.one ? c.stale : null, "An answer is remembered for", (v) => v ? "1 min" : "no time"], ["wide", "The mail service may read", (v) => v ? "everything" : "only what it needs"], ["broke", "The mail service", (v) => v ? "is broken into" : "is safe"]], [["Saw what is not theirs", (M) => M.leak, pc, true], ["Half answered in", (M) => M.p50, kMs, true], ["A break-in reaches", (M) => M.reach, kN, true]]),
    operate: {
      start: { three: 1, forgot: 1 },
      rps: [20, 300],
      rate: "Requests",
      panels: [["who", "May Ben?"], ["places", "Who checks"], ["cost", "What it costs"], ["keys", "A break-in"]],
      segs: [{ k: "check", t: "It checks", o: [["in", "Logged in?"], ["role", "What kind of person?"], ["own", "Is it yours?"]] }, { k: "one", t: "The rule is", o: [[0, "In each program"], [1, "In one place"]] }, { k: "stale", t: "An answer is remembered", when: (S) => S.one, o: [[0, "Not at all"], [60, "For 1 min"]] }, { k: "wide", t: "The mail service may read", o: [[1, "Everything"], [0, "What it needs"]] }, { k: "broke", t: "Somebody breaks into it", o: [[0, "No"], [1, "Yes"]] }],
      why(c, M) {
        if (c.broke && c.wide) return `The mail service only sends mails, but its key opens everything. Whoever breaks into it reads **${kN(TOTAL)}** invoices.`;
        if (c.check === "in") return `Everybody who is logged in may see every invoice. They only have to change the number in the address: **${day(c, M.leak)}** times a day.`;
        if (c.check === "role") return "Ben is a customer, and customers may read invoices. Nobody asks **whose** invoice it is.";
        if (M.leak > 0 && c.forgot && !c.one) return `Two programs check, the third forgot. **${day(c, M.leak)}** wrong looks a day come through that one door.`;
        if (M.leak > 0) return `A right that was taken away is still remembered for a while. **${pc(M.leak)}** of looks should not have worked.`;
        return `Every request is asked three things: who, what, and whose. ${c.one ? "All programs use the same rule." : ""} **${pc(M.no)}** are refused.`;
      },
      goals: [
        { text: "Bring wrong looks **under 0.5%**.", test: (c, M) => M.leak < 5e-3, win: "The question is not only who, but whose." },
        { text: "Bring them to **zero**, in all three programs.", test: (c, M) => c.three === 1 && M.leak === 0, win: "A rule in one place cannot be forgotten in another." },
        { text: "Somebody **breaks into** the mail service. Keep the invoices safe.", test: (c, M) => c.broke === 1 && !c.wide, win: "It can only lose what it was given." }
      ]
    }
  };
}
