import "./c.ZXCOIMIP.js";
import {
  SD_LIVE,
  kBars,
  kBusyCard,
  kDiff,
  kDots,
  kGate,
  kKeep,
  kLoad,
  kMs,
  kN,
  kOpen,
  kPart,
  kPct,
  kPlay,
  kPopular,
  kRow,
  kStats
} from "./c.3Y4KLDJP.js";
import {
  SD_CONCEPTS
} from "./c.FO75J3R7.js";
import "./c.IAK4DNZ4.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.heavy.9.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "cdn": { "learn": { "idea": ["Distance costs time: light in fibre covers about 200 km per millisecond, so a round trip from Tokyo to Virginia is about 150 ms however fast the servers are. A **CDN** puts caching servers, called **edges**, in hundreds of cities, so most users are a few milliseconds from one.", "A CDN is a **pull-through cache**: the edge answers from its copy on a **hit**, and on a **miss** fetches from your **origin**, keeps a copy for the file's **TTL** (from the `Cache-Control` header), and answers. Popular files end up at every edge; rare ones are evicted.", "CDNs are for content that is the same for many people: images, video, scripts, styles, downloads, and even whole public pages. Personal data (a cart, a feed) goes to the origin. To change a cached file, give it a new name with a version in it, or purge it."], "flow_title": "How a CDN request is answered", "flow": [{ "t": "DNS", "d": "points the user at the nearest edge" }, { "t": "Edge lookup", "d": "is the file here and fresh?" }, { "t": "Hit", "d": "answer in a few ms" }, { "t": "Miss", "d": "fetch from the origin, keep a copy" }, { "t": "Expire", "d": "after its TTL, ask again" }], "key": [{ "term": "Edge (PoP)", "means": "A CDN location near users that keeps copies of files." }, { "term": "Origin", "means": "Your own servers or bucket that hold the real files." }, { "term": "Hit rate", "means": "The share of requests the edge answers from its copy. 90 to 99% is normal for static files." }, { "term": "Cache-Control", "means": "The HTTP header that says whether and how long a reply may be cached, such as max-age=86400." }, { "term": "Cache busting", "means": "Putting a version or hash in a file's name so a change gets a new name." }, { "term": "Purge", "means": "Telling the CDN to drop its copies of a path right away." }], "numbers": ["A nearby edge is about **5 to 20 ms** away; another continent is **100 to 300 ms**.", "Static files often reach a **95 to 99%** hit rate, so the origin sees 1 to 5 requests in 100.", "Data sent out from a CDN costs a few **cents per GB**; video sites send petabytes a month, so this is a big line in the budget."], "how_intro": "The three chapters, plus what to put on a CDN.", "how": [{ "title": "A miss fetches from the origin once", "text": ["The first request at each edge goes all the way to the origin. The edge keeps the reply for as long as Cache-Control allows. A popular file is fetched once per edge, not once per user."], "sim": "live" }, { "title": "Hits are fast and free for you", "text": ["Every later request is answered nearby in a few milliseconds and never touches your servers. That is a speed win for users and a load win for you."], "sim": "live" }, { "title": "Changing cached files", "text": ["Edges keep a copy until its TTL runs out. For files you change, put a hash or version in the name and give them a very long TTL: a new version is a new name. For a page you must change in place, purge it or give it a short TTL."], "sim": "live" }, { "title": "What goes on a CDN", "text": ["Yes: images, video segments, JS and CSS, fonts, downloads, public pages that are the same for everyone.", "No: anything personal or private, such as carts, account pages and API replies for one user. Those go to the origin, or to app servers in several regions."] }], "choose": [{ "q": "Your site is slow for users in Asia and Europe. Your servers are all in Virginia. Most of each page's weight is images. What first?", "option": [{ "name": "Buy bigger servers in Virginia", "grade": "Weak", "text": "The servers are not the problem; the distance is. A faster machine does not shorten the cable." }, { "name": "Put images, scripts and styles on a CDN", "grade": "Strong", "text": "Most bytes now come from a few milliseconds away, and the origin gets far fewer requests. It is the cheapest big win.", "sim": "live" }, { "name": "Run the whole app in three regions", "grade": "Good", "text": "Helps the dynamic parts too, but needs data replicated across regions. Do it after the CDN, if the API is still slow." }] }, { "q": "After a deploy, some users see the new page with the old stylesheet, and it looks broken. How do you stop this for good?", "option": [{ "name": "Set the TTL of every file to 1 minute", "grade": "Weak", "text": "Users get new files faster, but most requests now miss and go to the origin." }, { "name": "Put a content hash in the file names and cache them for a year", "grade": "Strong", "text": "The new page points at new names, so it can never be paired with an old file. Old names can stay cached forever.", "sim": "live" }, { "name": "Purge the whole CDN after every deploy", "grade": "Good", "text": "Works, but every edge then misses on everything at once and the origin gets a burst of traffic." }] }], "tradeoffs": [{ "choice": "TTL for files", "pick": "long TTL with versioned names", "over": "short TTL", "why": "A very high hit rate and no stale files, because a change is a new name." }, { "choice": "Personal API responses", "pick": "served from the origin (or regional servers)", "over": "cached at the CDN", "why": "Data for one user must not be shown to another and changes often." }], "related": ["video-streaming", "photo-sharing", "news-feed"], "interview": { "intro": "Any design with images, video or a global audience should have a CDN in the picture. Say what goes on it and how files are kept fresh.", "when": ["Media in the design: photos, video, thumbnails, attachments.", "Users around the world and a latency target.", "A read-heavy public page, such as a product page or a news article."], "say": [{ "weak": "We put a CDN in front.", "strong": "Photos are stored in S3 and served through CloudFront with a one-year TTL, since each upload gets a unique key; the edges absorb about 98% of the 200,000 image requests a second, so the origin sees about 4,000." }, { "weak": "We clear the cache when files change.", "strong": "Built assets have a content hash in their names, so deploys never serve a mix of old and new; only the HTML has a short TTL." }], "traps": ["Caching personal or private responses at the CDN.", "Forgetting that the first request at every edge is a miss to the origin.", "Changing a file in place under the same name with a long TTL."] }, "check": [{ "q": "What does a CDN edge do on a miss?", "options": ["Returns 404", "Fetches the file from the origin, keeps a copy and answers", "Sends the user to the origin"], "answer": 1, "why": "A CDN is a pull-through cache." }, { "q": "Why does a CDN make pages faster?", "options": ["Its servers have faster CPUs", "Files travel a short distance from a nearby edge", "It makes files smaller"], "answer": 1, "why": "Distance dominates; the edge is close to the user." }, { "q": "Which of these should NOT be cached at the CDN?", "options": ["A product photo", "The site's JavaScript", "A logged-in user's cart"], "answer": 2, "why": "Personal data must not be shared between users." }, { "q": "Which header tells the CDN how long it may keep a copy?", "options": ["Content-Type", "Cache-Control", "Authorization"], "answer": 1, "why": "Cache-Control: max-age sets the TTL." }, { "q": "What is cache busting?", "options": ["Deleting the whole CDN", "Giving a changed file a new name, such as with a hash", "Turning the TTL down to zero"], "answer": 1, "why": "A new name is a miss everywhere, so everyone gets the new version at once." }] }, "sim": [{ "id": "live", "title": "CDN, live", "live": "cdn", "intro": "A film school in Paris shows its clips and pictures to the world. Half of its viewers live in Paris, the other half in Tokyo. Distance costs time, and no server can be made fast enough to change that. Everything on the board is a running model with 1,000 real files.", "outro": "You brought the files to the viewers, took the load off the school, replaced a poster everywhere at once, and lost a whole place without an outage. Now run the network yourself.", "step": [{ "from": "client", "to": "cdn", "msg": "One place", "kind": "how it works", "t": "Everyone asks Paris", "say": "The files stand in one place. A viewer in Paris is 20 ms away and gets a picture almost at once.", "idea": "Close by, one server is enough.", "set": { "rps": 200 } }, { "from": "client", "to": "cdn", "msg": "Far away", "kind": "problem", "t": "The same picture, nine times slower", "say": "A viewer in Tokyo asks for the same picture. The question and the answer travel around the world, 240 ms. The server does nothing differently, and the viewer still waits.", "idea": "Distance is a cost you pay on every trip.", "panel": "far" }, { "from": "client", "to": "cdn", "msg": "A film goes viral", "kind": "problem", "t": "And now there are too many", "say": "900 a second want to see the student film of the year. The school can do 800. Both cities wait now, because both stand in the same line.", "idea": "One place has one limit, and every viewer shares it.", "set": { "rps": 900 }, "panel": "far" }, { "from": "client", "to": "cdn", "msg": "Copies nearby", "kind": "solution", "t": "Put copies next to the viewers", "say": "A **content delivery network** has places all over the world. Each keeps copies of the files its viewers ask for. Only a missing file is fetched from Paris, once, and then it stays.", "idea": "A CDN brings the answer to the viewer's side of the distance.", "set": { "edge": 1 }, "panel": "far" }, { "from": "client", "to": "cdn", "msg": "A few files", "kind": "insight", "t": "It need not keep everything", "say": "Look at the picture: even a place that keeps only 200 of the 1,000 files answers most of the requests, because a few files are wanted far more than the rest.", "idea": "What many people want is worth keeping close.", "set": { "keep": 200 }, "panel": "hit" }, { "from": "client", "to": "cdn", "msg": "A new poster", "kind": "problem", "t": "Paris changed it, Tokyo did not", "say": "Ten minutes ago the school replaced its poster. But copies are used for an hour, so most viewers still get the old one. Paris cannot see that, because nobody asks Paris any more.", "idea": "A copy does not know that the original has changed.", "set": { "edited": 10 }, "panel": "old" }, { "from": "client", "to": "cdn", "msg": "A new name", "kind": "solution", "t": "Give a new version a new name", "say": "The page now asks for poster.v2. No place has a copy with that name, so it is fetched fresh. Old copies can stay as long as they like, because nobody asks for them.", "idea": "Never change a file. Publish a new one.", "set": { "ver": 1 }, "panel": "old" }, { "from": "client", "to": "cdn", "msg": "A live score", "kind": "problem", "t": "A page that is old after two seconds", "say": "Tonight is the final, and half of the requests are for the score. It may be kept for only two seconds. Each time it runs out, a whole crowd goes to Paris at the same moment.", "idea": "Short-lived copies bring the crowd back, in waves.", "set": { "live": 1, "rps": 1500 }, "panel": "herd" }, { "from": "client", "to": "cdn", "msg": "One goes", "kind": "solution", "t": "One goes, the others wait", "say": "Now the first one who finds the score missing fetches it, and the others wait those few moments for the same answer. Paris makes the score once per city, not a hundred times.", "idea": "Join requests for the same thing into one.", "set": { "one": 1 }, "panel": "herd" }, { "from": "client", "to": "cdn", "msg": "Tokyo goes dark", "kind": "problem", "t": "A whole place disappears", "say": "The place in Tokyo loses power. Its viewers are sent to the next one, in Seoul, 45 ms away. A little slower, and nobody sees an error.", "idea": "Many places mean that one may fail.", "set": { "down": 1 }, "panel": "far" }, { "from": "client", "to": "cdn", "msg": "The whole design", "kind": "complete design", "t": "The design around the world", "say": "Copies in both cities, files with a new name for each version, a live page fetched by one for all, and a neighbour that steps in. The school answers about one request in seven.", "idea": "Keep what is popular close, name versions, join the crowd, and let places cover for each other.", "set": { "down": 0 }, "panel": "sum" }] }], "play": { "intro": "A photo site. Almost all traffic is images, which go through the CDN; pages and APIs go straight to our origin. Push traffic up, then switch the CDN off and watch the origin.", "rps": 5e3, "flow": [{ "name": "Images", "share": 0.9, "path": ["client", "cdn", "origin", "store"], "cache": "cdn", "hit": 0.95, "through": true }, { "name": "Pages and API", "share": 0.1, "path": ["client", "origin"] }], "node": [{ "id": "cdn", "n": 1, "cap": 1e6 }, { "id": "origin", "n": 1, "cap": 3e3 }, { "id": "store", "n": 1, "cap": 2e4 }], "goal": [{ "text": "Switch the **CDN off** and watch the **origin** go past 100%.", "cache": false, "overload": "origin", "hold": 2, "win": "Without the CDN every image request lands on our servers." }, { "text": "CDN on: serve **100,000** requests a second with p95 under **150 ms** and under **1%** errors.", "rps": 1e5, "p95": 150, "err": 1, "cache": true, "win": "With 95% of images served at the edge, the origin only sees the misses and the API calls." }, { "text": "At **50,000** a second, **kill a server** and keep errors under **1%**.", "rps": 5e4, "killed": true, "err": 1, "win": "Keep spare origin servers: when they fail, every miss fails." }, { "text": "Serve **150,000** a second with under **1%** errors.", "rps": 15e4, "err": 1, "cache": true, "win": "The edge took over 128,000 of those. The API calls are now most of the origin's work." }] } } });

// src/js/14-cdn.js
{
  let run = function(c, n, seed, keep = true, free = false) {
    let org;
    const S = { pa: /* @__PURE__ */ new Map(), to: /* @__PURE__ */ new Map() }, wait = /* @__PURE__ */ new Map();
    return kPlay({
      n,
      rate: c.rps,
      seed,
      keep,
      look: 3,
      setup(s) {
        org = s.st("org", free ? 1e6 : W);
        if (c.edge) ["pa", "to"].forEach((e) => {
          for (let k = Math.min(c.keep, FILES) - 1; k >= 0; k--) S[e].set(k, s.R() * c.ttl * 1e3);
          if (c.live) S[e].set(FILES, s.R() * LIVE_TTL);
        });
      },
      *make(r, s) {
        const me = s.R() < 0.5 ? "pa" : "to", k = c.live && s.R() < LIVE ? FILES : pop.pick(s.R()), u = me === "pa" ? "up" : "ut", far = me === "pa" ? NEAR : FAR, ms = k === FILES ? LIVE_MS : MS;
        r.at = me;
        if (!c.edge) {
          yield ["go", u, "org", far / 2];
          r.work = ms;
          yield ["in", org, k === FILES ? ms : s.exp(ms), u];
          yield ["back", u, "org", far / 2];
          return;
        }
        const e = me === "pa" ? "epa" : c.down ? "ese" : "eto", way = e === "ese" ? SEOUL : EDGE, M = S[me];
        yield ["go", u, e, way / 2];
        const end = M.get(k);
        if (end !== void 0 && end > s.t) {
          M.delete(k);
          M.set(k, end);
          r.hit = 1;
          r.old = k === 0 && c.edited && !c.ver && s.R() < Math.max(0, 1 - c.edited * 60 / c.ttl) ? 1 : 0;
          yield ["back", u, e, way / 2];
          return;
        }
        const id = me + k;
        if (c.one && wait.has(id)) {
          r.near = 1;
          yield ["take", wait.get(id), u];
          yield ["back", u, e, way / 2];
          return;
        }
        const G = c.one ? kGate(s, e) : null;
        if (G) wait.set(id, G);
        r.work = ms;
        yield ["go", e, "org", far / 2, "ask"];
        yield ["in", org, k === FILES ? ms : s.exp(ms), e, "ask"];
        yield ["back", e, "org", far / 2];
        M.set(k, s.t + (k === FILES ? LIVE_TTL : c.ttl * 1e3));
        while (M.size > c.keep + (c.live ? 1 : 0)) M.delete(M.keys().next().value);
        if (G) {
          wait.delete(id);
          kOpen(s, G);
        }
        yield ["back", u, e, way / 2];
      }
    });
  }, scene = function(c, tight) {
    if (c.off) return { nodes: [kPart("up", "client", tight ? "Paris" : "Viewers in Paris", 0, -1.7), kPart("ut", "client", tight ? "Tokyo" : "Viewers in Tokyo", 0, 1.7)], edges: [] };
    const M = solve(c), N = [kPart("up", "client", tight ? "Paris" : "Viewers in Paris", 0, c.edge ? -2.3 : -1.7), kPart("ut", "client", tight ? "Tokyo" : "Viewers in Tokyo", 0, c.edge ? 2.1 : 1.7)], E = [];
    const org = kPart("org", "blob", tight ? "School" : "Film school, Paris", c.edge ? 7 : 5, c.edge ? -0.4 : 0, kLoad(M.busy));
    if (!c.edge) {
      N.push(org);
      return { nodes: N, edges: [["up", "org"], ["ut", "org"]] };
    }
    const tag = { tag: kPct(M.hit) + " found" };
    N.push(kPart("epa", "cdn", tight ? "Copies" : "Copies in Paris", 3, -2.3, tag));
    N.push(kPart("eto", "cdn", tight ? "Copies" : "Copies in Tokyo", 3, c.down ? 1.1 : 2.1, c.down ? { state: "dead", tag: tight ? "" : "Down" } : Object.assign({ low: tight ? 1 : 0 }, tag)));
    E.push(["up", "epa"], ["epa", "org"]);
    if (c.down) {
      N.push(kPart("ese", "cdn", tight ? "Seoul" : "Copies in Seoul", 3.6, 3.9, tight ? {} : tag));
      E.push(["ut", "ese"], ["ese", "org"]);
    } else E.push(["ut", "eto"], ["eto", "org"]);
    N.push(org);
    return { nodes: N, edges: E };
  };
  const FILES = 1e3, NEAR = 20, FAR = 240, EDGE = 12, SEOUL = 45, W = 8, MS = 10, LIVE = 0.5, LIVE_MS = 100, LIVE_TTL = 2e3, pop = kPopular(FILES);
  const base = { rps: 200, edge: 0, keep: 1e3, ttl: 3600, edited: 0, ver: 0, live: 0, one: 0, down: 0 };
  const count = (q, c) => {
    const b = q.slice(q.length * 0.1 | 0), s = (f) => b.reduce((a, r) => a + (f(r) || 0), 0) / b.length;
    return { hit: s((r) => r.hit), work: s((r) => r.work), org: c.rps * s((r) => r.work ? 1 : 0), old: s((r) => r.old) };
  };
  const solve = kKeep((c) => {
    const o = count(run(c, 24e3, 7, false, true), c);
    o.busy = c.rps * o.work / 1e3 / W;
    o.cap = c.rps / Math.max(1e-9, o.busy);
    if (o.busy >= 1) return Object.assign(o, { stuck: true, out: o.cap, bad: 0, tokyo: Infinity, paris: Infinity });
    const q = run(c, 24e3, 7, false), mid = (w) => {
      const T = q.filter((r) => r.at === w).map((r) => r.t3 - r.t0).sort((a, b) => a - b);
      return T[T.length >> 1];
    };
    return Object.assign(kStats(q, c.rps), o, count(q, c), { paris: mid("pa"), tokyo: mid("to") });
  });
  const PANELS = {
    far: (c, M) => ["Half of the viewers get it in", kBars([["In Paris", M.paris, M.stuck ? "no limit" : kMs(M.paris), M.stuck ? "bad" : "good"], ["In Tokyo", M.tokyo, M.stuck ? "no limit" : kMs(M.tokyo), M.stuck ? "bad" : "", true]]) + kRow("Tokyo to Paris and back", FAR + " ms") + (c.edge ? kRow("Tokyo to its copies", EDGE + " ms", "good") : "")],
    hit: (c, M) => ["How many files to keep nearby", kBars([10, 50, 200, 1e3].map((k) => {
      const X = solve(Object.assign({}, c, { keep: k }));
      return [`${k} files`, X.hit, kPct(X.hit) + " found", "", k === c.keep];
    })) + kRow("The school is asked", kN(M.org) + "/s")],
    old: (c, M) => ["The poster was changed", kRow("How long ago", c.edited + " min") + kRow("A copy is used for", c.ttl >= 3600 ? "1 hour" : c.ttl + " s") + kRow("Its name", c.ver ? "new: poster.v2" : "the same", c.ver ? "good" : "bad") + kRow("Old posters shown", kPct(M.old / pop.p(0)), M.old ? "bad" : "good")],
    herd: (c, M) => ["The score is kept for 2 s", kRow("Making it takes", LIVE_MS + " ms") + kRow("Asked for meanwhile", "≈ " + kN(c.rps * 0.5 * (c.live ? LIVE : 0) * (LIVE_MS + (NEAR + FAR) / 2) / 1e3) + " times") + kRow("That go to the school", c.one ? "1" : "all of them", c.one ? "good" : "bad") + kRow("School busy", kPct(M.busy), M.busy > 0.7 ? "bad" : "good")],
    sum: (c, M) => ["The whole design", kRow("Serving", kN(c.rps) + "/s", "good") + kRow("Answered nearby", kPct(M.hit), "good") + kRow("The school is asked", kN(M.org) + "/s") + kRow("Tokyo gets it in", kMs(M.tokyo)) + kRow("Old files shown", kPct(M.old), "good")]
  };
  SD_LIVE.cdn = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    legend: [["ask", "fetching a copy"]],
    warm: () => 1400,
    cards: (c, M) => [{ k: "pa", t: "Paris, half in", v: M.stuck ? NaN : M.paris, fmt: (v) => isFinite(v) ? kMs(v) : "no limit", tone: M.stuck ? "bad" : "" }, { k: "p99", t: M.stuck ? "A new request waits" : "Tokyo, half in", v: M.stuck ? NaN : M.tokyo, fmt: (v) => isFinite(v) ? kMs(v) : "no limit", tone: M.stuck ? "bad" : M.tokyo > 100 ? "warm" : "good" }, { k: "hit", t: "Answered nearby", v: M.hit, fmt: kPct, tone: M.hit > 0.8 ? "good" : "" }, kBusyCard(M.busy, "School busy")],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Traffic", (v) => kN(v) + "/s"], ["edge", "Copies near the viewers", (v) => v ? "yes" : "no"], [(c) => c.edge ? c.keep : null, "Files kept nearby", kN], [(c) => c.edge ? c.ttl : null, "A copy is used for", (v) => v >= 3600 ? "1 hour" : v + " s"], ["edited", "The poster", (v) => v ? "changed" : "the same"], ["ver", "A changed file", (v) => v ? "gets a new name" : "keeps its name"], ["live", "Live score", (v) => v ? "on" : "off"], ["one", "A missing copy is fetched by", (v) => v ? "one" : "everyone"], ["down", "Copies in Tokyo", (v) => v ? "down" : "working"]], [["Tokyo gets it in", (M) => M.tokyo, (v) => isFinite(v) ? kMs(v) : "no limit", true], ["The school is asked", (M) => M.org, (v) => kN(v) + "/s", true], ["Old files shown", (M) => M.old, kPct, true]]),
    operate: {
      start: { rps: 600 },
      rps: [50, 5e3],
      counts: [],
      segs: [{ k: "edge", t: "Copies near the viewers", o: [[0, "No"], [1, "Yes"]] }, { k: "keep", t: "Files a place can keep", when: (S) => S.edge, o: [[10, "10"], [50, "50"], [200, "200"], [1e3, "All 1,000"]] }, { k: "edited", t: "The poster changed", o: [[0, "No"], [10, "10 min ago"]] }, { k: "ttl", t: "A copy is used for", when: (S) => S.edge, o: [[60, "1 minute"], [3600, "1 hour"]] }, { k: "ver", t: "A changed file", when: (S) => S.edge, o: [[0, "Keeps its name"], [1, "Gets a new name"]] }, { k: "live", t: "Live score page", o: [[0, "Off"], [1, "On"]] }, { k: "one", t: "A missing copy is fetched by", when: (S) => S.edge, o: [[0, "Everyone"], [1, "One"]] }, { k: "down", t: "The place in Tokyo", when: (S) => S.edge, o: [[0, "Works"], [1, "Is down"]] }],
      panels: [["far", "Distance"], ["hit", "Files kept"], ["old", "Old files"], ["herd", "Live score"]],
      why(c, M) {
        if (M.stuck) return `**${kN(M.org)}** requests a second reach the school in Paris, more work than it can do. ${c.edge ? c.live && !c.one ? "Each time the score runs out, a crowd fetches it at once." : "Too few files are kept nearby." : "Every viewer in the world asks the same place."}`;
        if (!c.edge) return `Every file comes from Paris. Viewers in Tokyo wait **${kMs(M.tokyo)}**, and ${FAR} ms of that is distance. A faster server would not help them.`;
        if (M.old > 1e-4) return `A copy is used for ${c.ttl / 3600} hour, whatever happens in Paris. The poster changed ${c.edited} min ago, and **${kPct(M.old / pop.p(0))}** of those who ask for it still get the old one.`;
        if (c.down) return `The place in Tokyo is dark, so its viewers are sent to the next one, in Seoul. They wait **${kMs(M.tokyo)}** instead of ${EDGE} ms. Nobody had to do anything.`;
        return `**${kPct(M.hit)}** of requests end at a copy nearby. Tokyo gets half of its files in **${kMs(M.tokyo)}**, and the school is asked only ${kN(M.org)} times a second.`;
      },
      goals: [
        { text: "Bring Tokyo under **20 ms**.", test: (c, M) => !M.stuck && M.tokyo < 20, win: "You cannot make the distance shorter. You can store the answer on this side of it." },
        { text: "Serve **3,000** a second or more with the school under **50%** busy.", test: (c, M) => c.rps >= 3e3 && !M.stuck && M.busy < 0.5, win: "Copies carry the load as well as the distance." },
        { text: "The poster **changed**. Show no old one and keep copies for an **hour**.", test: (c, M) => !!c.edge && c.edited > 0 && c.ttl === 3600 && M.old === 0, win: "A new name is a new file. Nobody has an old copy of it." },
        { text: "Turn on the **live score** at 3,000 a second and keep the school under **50%** busy.", test: (c, M) => !!c.live && c.rps >= 3e3 && !M.stuck && M.busy < 0.5, win: "One fetches the score, the rest wait a moment for it." }
      ]
    }
  };
}
