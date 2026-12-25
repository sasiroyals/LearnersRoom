import "./c.357AGG2H.js";
import {
  SD_LIVE,
  kAt,
  kBars,
  kBusyCard,
  kDiff,
  kDots,
  kFailCard,
  kKeep,
  kLoad,
  kMs,
  kN,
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

// src/js/gen/design.SD_CONCEPTS.heavy.1.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "auth-sessions": { "learn": { "idea": ["**Authentication** is proving who you are; **authorisation** is what you may do. Passwords are stored only as **slow salted hashes** (bcrypt, scrypt, Argon2), so stolen hashes are expensive to crack. After the one slow check, the user gets proof to send with every request.", "A **session** is a random id in a cookie that points to a record in a store. Checking it is one lookup; logging out deletes the record, so it stops working instantly. A **JWT** carries the claims itself with a signature, so any server with the key can check it with no lookup, but it cannot be cancelled before it expires. Keep access tokens short (5 to 15 minutes) and use a revocable **refresh token**.", "**Sign in with Google** (OpenID Connect) sends the user to Google, gets back a one-time code, and swaps it server-to-server for a signed **ID token** saying who the user is. Use the authorization code flow with PKCE and check state, signature, audience and expiry. Never put tokens where page scripts can read them: use HttpOnly, Secure cookies."], "flow_title": "Every request after login", "flow": [{ "t": "Carry", "d": "the cookie comes with the request" }, { "t": "Identify", "d": "look up the session, or verify the JWT" }, { "t": "Expiry", "d": "reject if expired or revoked" }, { "t": "Pass on", "d": "send the user id to the service" }, { "t": "Authorise", "d": "may this user do this to this thing?" }], "key": [{ "term": "Password hash", "means": "A slow, salted one-way hash of the password, such as bcrypt. The password itself is never stored." }, { "term": "Session id", "means": "A long random value in a cookie that points to a record in the session store." }, { "term": "JWT", "means": "A token with a readable payload of claims and a signature that proves who issued it." }, { "term": "Refresh token", "means": "A long-lived token, kept in the store so it can be revoked, used to get new short access tokens." }, { "term": "OpenID Connect", "means": "The standard behind Sign in with Google: an OAuth 2.0 flow that returns a signed ID token." }, { "term": "PKCE", "means": "A secret the app keeps and proves at the code exchange, so a stolen code cannot be used." }], "numbers": ["A bcrypt check at cost 10 to 12 takes about **50 to 250 ms**; aim for at least 50 ms.", "A Redis session lookup is under **1 ms**; a JWT check is a few **microseconds** with HMAC and about **50 microseconds** with RSA.", "1 million signed-in users with 15-minute access tokens make about **1,100** refreshes a second."], "how_intro": "The three chapters, and how to choose between sessions and JWTs.", "how": [{ "title": "Passwords and sessions", "text": ["Check the password once against a bcrypt hash, store a random session id with the user id, and send it in an HttpOnly, Secure cookie. Each request is one lookup; logout deletes the record."], "sim": "live" }, { "title": "Signed tokens", "text": ["A JWT holds the user id and expiry with a signature. The gateway verifies it with no lookup. It cannot be cancelled early, so access tokens are short-lived and a refresh token in the store gets new ones."], "sim": "live" }, { "title": "Sign in with Google", "text": ["Redirect to Google with state and a PKCE challenge, receive a one-time code, swap it server-to-server for an ID token, verify Google's signature, then create our own session."], "sim": "live" }, { "title": "Sessions or JWTs?", "text": ["One web app with one backend: sessions are simple and instantly revocable. Many services or regions checking identity on every call: short JWTs avoid a shared lookup, with refresh tokens for revocation. Many systems use both: a session at the edge, a short JWT between services."] }], "choose": [{ "q": "A banking app must be able to sign a stolen phone out instantly. Each page makes a few API calls. Which proof do you use?", "option": [{ "name": "JWTs that last 24 hours", "grade": "Weak", "text": "A stolen token keeps working for up to a day.", "sim": "live" }, { "name": "Server-side sessions in Redis, deleted on logout", "grade": "Strong", "text": "Revocation is instant, and one sub-millisecond lookup per call is cheap at banking volumes.", "sim": "live" }, { "name": "15-minute JWTs with a revocable refresh token", "grade": "Good", "text": "Revocation within 15 minutes. Often good enough, but not 'instantly'." }] }, { "q": "Users want to sign in with Google. Your intern proposes sending Google's ID token straight to the browser in the URL. What do you say?", "option": [{ "name": "Fine, it is signed", "grade": "Weak", "text": "URLs leak into history, logs and referrer headers; anyone who sees the token can use it until it expires." }, { "name": "Use the authorization code flow with PKCE and a state check, swapping the code server-to-server", "grade": "Strong", "text": "Only a useless one-time code crosses the browser; the real token is fetched with our secret and the PKCE verifier.", "sim": "live" }, { "name": "Ask users for their Google password and log in for them", "grade": "Weak", "text": "Never handle another site's password." }] }], "tradeoffs": [{ "choice": "Per-request proof", "pick": "short JWTs plus refresh tokens across many services", "over": "a session lookup on every hop", "why": "No shared lookup on the hot path, and revocation within minutes." }, { "choice": "Where tokens live", "pick": "HttpOnly, Secure, SameSite cookies", "over": "localStorage", "why": "Scripts injected into a page cannot read HttpOnly cookies." }], "related": ["payments", "chat", "photo-sharing", "online-exam"], "interview": { "intro": "Usually one or two sentences: how users log in, what proves identity on each request, and how a session is revoked.", "when": ["Any design with user accounts.", "Many services that each need to know the caller.", "Security questions: stolen tokens, logout, third-party sign-in."], "say": [{ "weak": "We use JWT for authentication.", "strong": "The gateway verifies a 15-minute JWT signed by the auth service and passes the user id on; refresh tokens live in Redis so logout revokes them, and passwords are stored as Argon2 hashes." }, { "weak": "Users can log in with Google.", "strong": "Sign in with Google uses the OIDC authorization code flow with PKCE; we verify the ID token's signature, audience and expiry, then issue our own session cookie, HttpOnly and Secure." }], "traps": ["Storing passwords with a fast hash like SHA-256, or encrypted instead of hashed.", "Long-lived JWTs with no way to revoke them.", "Keeping tokens in localStorage, where any injected script can read them."] }, "check": [{ "q": "Why store passwords with bcrypt or Argon2 instead of SHA-256?", "options": ["They are slow on purpose, so cracking stolen hashes takes far longer", "They are shorter", "SHA-256 cannot hash text"], "answer": 0, "why": "Each guess costs milliseconds instead of nanoseconds." }, { "q": "What is the main drawback of a JWT compared with a session id?", "options": ["It cannot be cancelled before it expires", "It needs a database lookup", "It cannot hold a user id"], "answer": 0, "why": "Nothing is looked up, so nothing can be deleted; keep them short." }, { "q": "Someone changes the role in a JWT's payload. What happens?", "options": ["The change works", "The signature no longer matches, so the token is rejected", "The token expires"], "answer": 1, "why": "The signature covers the payload." }, { "q": "In Sign in with Google, what does our server receive through the browser?", "options": ["The user's Google password", "A one-time code it swaps server-to-server for a signed ID token", "Nothing"], "answer": 1, "why": "The authorization code flow keeps tokens off the front channel." }] }, "sim": [{ "id": "live", "title": "Authentication and sessions, live", "live": "auth-sessions", "intro": "You log in once in the morning, and the site knows you all day. But every single request arrives alone and has to prove who sent it. How, without asking for the password each time?", "outro": "A slow password, a quick number, a signed token and a way to call it back. Now choose the proof yourself.", "step": [{ "from": "user", "to": "gw", "msg": "The password, each time", "kind": "how it works", "t": "Slow on purpose", "say": "The simplest way: every request brings the password, and the site checks it. That check takes 100 ms, and it is meant to. The site is busy with nothing else.", "idea": "It is safe, and it is a lot of work.", "panel": "work" }, { "from": "user", "to": "gw", "msg": "More people", "kind": "problem", "t": "All cores check passwords", "say": "With 400 requests a second the site needs far more cores than it has. Not for the pages, only for the same passwords again and again.", "idea": "The question is always the same. So is the answer.", "set": { "rps": 400 }, "panel": "work" }, { "from": "user", "to": "gw", "msg": "Make it quick?", "kind": "problem", "t": "Quick for the thief, too", "say": "Somebody stores the passwords in a way that is quick to check. The load is gone. But if the list is ever stolen, a thief can try billions of words just as quickly, and short passwords are known within the hour.", "idea": "The slow check protects you when everything else has failed.", "set": { "fast": 1 }, "panel": "leak" }, { "from": "user", "to": "gw", "msg": "A number", "kind": "solution", "t": "Show the ticket, not the passport", "say": "The password is checked slowly again, but only once, at login. Then the browser gets a long random number and sends it along. The site looks up who it belongs to. That is a **session**.", "idea": "Prove it once, then show the ticket.", "set": { "fast": 0, "how": "id" }, "panel": "ways" }, { "from": "user", "to": "gw", "msg": "The store is down", "kind": "problem", "t": "Nobody is logged in", "say": "Every request asks the store who this is. Now the store is down. The site is fine, but it does not know anybody any more. All people are logged out at once.", "idea": "Every request hangs on this one store.", "set": { "dead": 1 }, "panel": "store" }, { "from": "user", "to": "gw", "msg": "A signed token", "kind": "solution", "t": "It carries its own proof", "say": "Now the browser gets a small note: “This is Ada, good until tomorrow”, with a signature only the site can make. The site checks the signature itself and asks nobody. The store may be down.", "idea": "A signature is checked, not looked up. **JWT** is the common form.", "set": { "how": "token" }, "panel": "token" }, { "from": "user", "to": "gw", "msg": "Stolen", "kind": "problem", "t": "You cannot call it back", "say": "Somebody steals the token from a laptop. Ada logs out, but the note is still signed and still good. For the rest of the day it opens the door.", "idea": "Nobody is asked, so nobody can say no.", "set": { "dead": 0 }, "panel": "stolen" }, { "from": "user", "to": "gw", "msg": "Only 15 minutes", "kind": "improvement", "t": "And renew it", "say": "Now a token is good for 15 minutes, and then the browser gets a new one. Only for that is the store asked, and there you can say no. A thief has 15 minutes instead of a day.", "idea": "Short, and renewed.", "set": { "ttl": 900 }, "panel": "stolen" }, { "from": "user", "to": "gw", "msg": "A list", "kind": "trade-off", "t": "At once, but you ask again", "say": "If 15 minutes are too long, for a bank perhaps, keep a list of tokens that were called back. A stolen one stops at once. But now every request asks the store again, and that is where you started.", "idea": "Quick to check, or quick to call back.", "set": { "list": 1 }, "panel": "stolen" }, { "from": "user", "to": "gw", "msg": "The whole design", "kind": "complete design", "t": "What to remember", "say": "Check the password once, and slowly. Then use a session, or a short token that is renewed. With “Sign in with Google”, Google checks the password and sends you a signed token. You never see the password at all.", "idea": "The best password to store is none.", "set": { "list": 0 }, "panel": "sum" }] }], "play": { "intro": "Most requests carry a JWT the gateway checks by itself and go straight to the service. A few are token refreshes, and very few are logins with Google. Push the traffic up.", "rps": 1e4, "flow": [{ "name": "API calls with a token", "share": 0.94, "path": ["user", "gw", "svc"] }, { "name": "Token refreshes", "share": 0.05, "path": ["user", "gw", "auth", "sess"] }, { "name": "Sign-ins with Google", "share": 0.01, "path": ["user", "gw", "auth", "idp"] }], "node": [{ "id": "gw", "n": 1 }, { "id": "svc", "n": 4 }, { "id": "auth", "n": 1, "cap": 2e3 }, { "id": "sess", "n": 1 }], "goal": [{ "text": "Push past about **34,000** a second and overload the **auth service**.", "overload": "auth", "hold": 2, "win": "Refreshes and sign-ins all land on it. It scales out like any stateless service, because the state is in the store." }, { "text": "Serve **100,000** a second with under **1%** errors.", "rps": 1e5, "err": 1, "win": "The gateway checks 94,000 tokens a second with no lookups; only 6,000 requests a second need the auth service." }, { "text": "At **30,000** a second, **kill a server** and keep errors under **1%**.", "rps": 3e4, "killed": true, "err": 1, "win": "Sessions live in the store, not in a server's memory, so any server can take over." }] } } });

// src/js/14-auth-sessions.js
{
  let run = function(c, n, seed, keep = true) {
    let A, S;
    return kPlay({
      n,
      rate: c.rps,
      seed,
      keep,
      look: 14,
      setup(s) {
        A = s.st("app", CORES);
        S = s.st("store", 16);
      },
      *make(r, s) {
        yield ["go", "u", "app", RTT / 2];
        const login = s.R() < LOGIN, look = s.R() < asks(c);
        let ms = s.exp(PAGE);
        r.login = login ? 1 : 0;
        if (look) {
          if (c.dead) {
            yield ["go", "app", "store", 1, "fail"];
            r.bad = 1;
            yield ["back", "u", "app", RTT / 2, "fail"];
            return;
          }
          yield ["go", "app", "store", 1, "ask"];
          yield ["in", S, LOOK, "app", "ask"];
          yield ["back", "app", "store", 1];
        }
        if (c.how === "pass") ms += hash(c);
        else {
          if (c.how === "token") ms += SIGN;
          if (login) ms += hash(c);
        }
        yield ["in", A, ms, "u"];
        yield ["back", "u", "app", RTT / 2];
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", tight ? "People" : "People", 0, 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c), word = c.how === "pass" ? "Checks the password" : c.how === "id" ? "Looks up a number" : "Checks a signature";
    N.push(kPart("app", "app", "Site", 3.4, 0, M.stuck ? kLoad(M.busy) : Object.assign(kLoad(M.busy), { tag: tight ? "" : word })));
    E.push(["u", "app"]);
    if (asks(c)) {
      N.push(kPart("store", c.how === "id" ? "cache" : "cache", c.how === "id" ? tight ? "Sessions" : "Who is logged in" : c.list ? tight ? "List" : "Called back" : tight ? "Logins" : "Who may renew", ...kAt(7.8, -1.9), c.dead ? { state: "dead", tag: "Down" } : {}));
      E.push(["app", "store"]);
    }
    N.push(kPart("pw", "sql", tight ? "Passwords" : "Stored passwords", ...kAt(4.4, 2.5), { small: 1, low: 1, tag: tight ? "" : c.fast ? "Quick to check" : "Slow to check", state: c.fast ? "over" : "ok" }));
    E.push(["app", "pw", "dash"]);
    return { nodes: N, edges: E };
  };
  const RTT = 40, CORES = 16, PAGE = 10, SLOWHASH = 100, LOOK = 1, SIGN = 0.1, LOGIN = 1 / 200, CORE = 4, DAY = 86400, SHORT = 900;
  const base = { rps: 120, how: "pass", fast: 0, ttl: DAY, list: 0, dead: 0 };
  const hash = (c) => c.fast ? 0.01 : SLOWHASH, asks = (c) => c.how === "id" ? 1 : c.how === "token" ? c.list ? 1 : c.ttl < DAY ? 30 / c.ttl : 0 : 0;
  const cpu = (c) => PAGE + (c.how === "pass" ? hash(c) : c.how === "token" ? SIGN + LOGIN * hash(c) : LOGIN * hash(c));
  const stolen = (c) => c.how === "pass" ? Infinity : c.how === "id" || c.list ? 0 : c.ttl;
  const solve = kKeep((c) => {
    const busy = c.rps * cpu(c) / 1e3 / CORES, X = { busy, cap: c.rps / busy, cores: c.rps * cpu(c) / 1e3, stolen: stolen(c), looks: c.rps * asks(c) };
    if (busy >= 1) return Object.assign(X, { stuck: true, bad: 0, out: X.cap });
    return Object.assign(kStats(run(c, 9e3, 7, false), c.rps), X);
  });
  const like = (c, o) => solve(Object.assign({}, c, o)), WAYS = [["Password", { how: "pass", list: 0 }], ["Number, looked up", { how: "id", list: 0 }], ["Signed token", { how: "token", list: 0 }]];
  const span = (v) => !isFinite(v) ? "until it is changed" : !v ? "not any more" : v >= DAY ? "1 day" : Math.round(v / 60) + " min", yrs = (s) => s < 90 ? Math.round(s) + " seconds" : s < 5400 ? Math.round(s / 60) + " min" : s < 2 * DAY ? Math.round(s / 3600) + " hours" : s < 700 * DAY ? Math.round(s / DAY) + " days" : kN(s / DAY / 365) + " years";
  const WORDS = Math.pow(26, 8);
  const PANELS = {
    work: (c, M) => ["One request", kRow("Make the page", kMs(PAGE)) + kRow("Who is it?", c.how === "pass" ? c.fast ? "0.01 ms" : kMs(SLOWHASH) : c.how === "id" ? "3 ms, asks the store" : "0.1 ms", c.how === "pass" && !c.fast ? "bad" : "good") + kRow("Cores needed", M.cores.toFixed(1)) + kRow("Cores there", CORES) + kRow("Site is", kPct(M.busy) + " busy", M.busy >= 1 ? "bad" : "good")],
    leak: (c) => ["Somebody steals the list", kRow("Passwords in it", "scrambled") + kRow("One guess takes", c.fast ? "0.01 ms" : kMs(SLOWHASH)) + kRow("8 letters", kN(WORDS / 1e9) + " billion guesses") + kRow("With 1,000 cores", yrs(WORDS * hash(c) / 1e3 / 1e3), c.fast ? "bad" : "good") + kRow("Stored", c.fast ? "quick to check" : "slow to check", c.fast ? "bad" : "good")],
    ways: (c) => ["The same requests, three proofs", kBars(WAYS.map(([t, o]) => {
      const X = like(Object.assign({}, c, { fast: 0, dead: 0 }), o);
      return [t, X.cores, X.cores.toFixed(1) + " cores", X.busy >= 1 ? "bad" : "good", c.how === o.how];
    })) + kRow("Store is asked", kN(solve(c).looks) + "/s") + kRow("Logging in", "still slow, once")],
    store: (c, M) => ["If the store is down", kRow("Site", "fine") + kRow("Store", c.dead ? "down" : "works", c.dead ? "bad" : "good") + kRow("Who is this?", c.dead && c.how === "id" ? "nobody knows" : "known", c.dead && c.how === "id" ? "bad" : "good") + kRow("Requests that fail", kPct(M.bad), M.bad > 0.01 ? "bad" : "good") + kRow("Asked", kN(M.looks) + "/s")],
    token: (c, M) => ["What is in the token", kRow("Name", "Ada, number 512") + kRow("Good until", c.ttl < DAY ? "12:15 today" : "12:00 tomorrow") + kRow("Signature", "only we can make it", "good") + kRow("Store is asked", M.looks ? kN(M.looks) + "/s" : "never", "good") + kRow("Requests that fail", kPct(M.bad), M.bad > 0.01 ? "bad" : "good")],
    stolen: (c) => ["Somebody steals it", kBars([["Good for a day", { ttl: DAY, list: 0 }], ["Good for 15 min", { ttl: SHORT, list: 0 }], ["And a list", { ttl: SHORT, list: 1 }]].map(([t, o]) => {
      const v = stolen(Object.assign({}, c, { how: "token" }, o));
      return [t, Math.sqrt(v), v ? span(v) : "stops at once", v >= DAY ? "bad" : "good", c.ttl === o.ttl && c.list === o.list];
    })) + kRow("Store is asked", kN(solve(c).looks) + "/s") + kRow("Log out everywhere", c.list || c.how === "id" ? "at once" : `after ${span(c.ttl)}`)],
    sum: (c, M) => ["The whole design", kRow("Password", "checked once, slowly") + kRow("Then a token", "good for 15 min") + kRow("Renewing it", "asks the store") + kRow("A stolen one", `works ${span(M.stolen)}`) + kRow("Store is asked", kN(M.looks) + "/s", "good")]
  };
  SD_LIVE["auth-sessions"] = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    legend: [["ask", "who is this?"], ["fail", "nobody knows"]],
    slow: 8,
    cards: (c, M) => [{ k: "p50", t: "Half answered in", v: M.stuck ? NaN : M.p50, fmt: (v) => isFinite(v) ? kMs(v) : M.stuck ? "no limit" : "–", tone: M.stuck ? "bad" : "" }, kBusyCard(M.busy, "Site busy"), kFailCard(M.bad), { k: "stolen", t: "A stolen one works", v: M.stolen, fmt: (v) => isFinite(v) ? v ? span(v) : "not any more" : "for ever", tone: M.stolen >= DAY ? "bad" : M.stolen ? "warm" : "good" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Requests", (v) => kN(v) + "/s"], ["how", "A request proves itself with", (v) => ({ pass: "the password", id: "a number we look up", token: "a signed token" })[v]], ["fast", "Passwords are", (v) => v ? "quick to check" : "slow to check"], [(c) => c.how === "token" ? c.ttl : null, "A token is good for", span], ["list", "Called-back tokens", (v) => v ? "are looked up" : "are not known"], ["dead", "The store", (v) => v ? "is down" : "works"]], [["Site busy", (M) => M.busy, kPct, true], ["Store is asked", (M) => M.looks, (v) => kN(v) + "/s", true], ["A stolen one works", (M) => M.stolen, (v) => isFinite(v) ? v ? span(v) : "not any more" : "for ever", true]]),
    operate: {
      start: { rps: 400 },
      rps: [50, 1500],
      rate: "Requests",
      panels: [["ways", "Compare"], ["stolen", "Stolen"], ["store", "The store"], ["leak", "The list"]],
      segs: [{ k: "how", t: "A request proves itself with", o: [["pass", "The password"], ["id", "A number"], ["token", "A signed token"]] }, { k: "fast", t: "Passwords are", o: [[0, "Slow to check"], [1, "Quick to check"]] }, { k: "ttl", t: "A token is good for", when: (S) => S.how === "token", o: [[DAY, "1 day"], [SHORT, "15 min"]] }, { k: "list", t: "Called-back tokens", when: (S) => S.how === "token", o: [[0, "Not known"], [1, "Looked up"]] }, { k: "dead", t: "The store", o: [[0, "Works"], [1, "Is down"]] }],
      fix(c) {
        if (c.how !== "token") c.list = 0;
        return c;
      },
      why(c, M) {
        if (M.stuck) return `Checking a password takes ${kMs(SLOWHASH)} on purpose, and now it is done for **every** request. The site needs ${M.cores.toFixed(0)} cores and has ${CORES}.`;
        if (c.fast) return `Quick for you is quick for a thief. If the list is stolen, every password of 8 letters is known after **${yrs(WORDS * hash(c) / 1e3 / 1e3)}**.`;
        if (c.dead && M.bad > 0.5) return "The site is fine, but the store with all the logins is down. **Nobody is logged in any more.**";
        if (c.how === "token") return `The site checks the signature itself and asks the store ${kN(M.looks)} times a second. ${M.stolen ? `But a stolen token cannot be called back: it works for **${span(M.stolen)}**.` : "A stolen token is on the list, so it stops at once."}`;
        if (c.how === "id") return `The number means nothing by itself, so the store is asked **${kN(M.looks)}** times a second. Strike it out, and that login is over.`;
        return "The password goes over the line with every request, and each time it has to be checked.";
      },
      goals: [
        { text: "Serve 400 requests a second, with passwords that are **slow** to check.", test: (c, M) => !c.fast && c.rps >= 380 && !M.stuck && M.bad < 0.01, win: "Check the password once, then remember it." },
        { text: "The store is **down**. Keep people logged in.", test: (c, M) => c.dead === 1 && !c.fast && !M.stuck && M.bad < 0.05, win: "A signature can be checked without asking anybody." },
        { text: "Let a stolen token work for **15 minutes at most**.", test: (c, M) => c.how === "token" && M.stolen <= SHORT && !M.stuck, win: "Short tokens, or a list. You choose what to pay with." }
      ]
    }
  };
}
