import {
  SD_LIVE,
  kBars,
  kCurve,
  kDiff,
  kDots,
  kFailCard,
  kKeep,
  kMs,
  kN,
  kPart,
  kPct,
  kPlay,
  kRow,
  kStats,
  kWater
} from "./c.ZDPVZ2MC.js";
import "./c.J3HP4SAR.js";
import {
  SD_CONCEPTS
} from "./c.EHDJVFD7.js";
import "./c.SYNBFMHN.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_CONCEPTS.heavy.23.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "dns": { "learn": { "idea": ["Every machine on the internet is reached by an **IP address**, a number. DNS (the Domain Name System) lets people use names instead. When you type a name, something has to look up the number first.", "No single computer knows every name. The work is split into a tree: the **root** knows who runs each ending like `.com`; the `.com` servers know who runs each domain; each domain's **authoritative** server knows its own names. A **resolver** walks that tree on your behalf.", "Walking the tree every time would be slow, so every answer carries a **TTL** (time to live) and is cached by the resolver, the operating system and the browser. Most lookups never leave the resolver. The price is that changes take up to one TTL to reach everyone."], "flow_title": "One lookup, step by step", "flow": [{ "t": "Ask", "d": "the laptop asks its resolver" }, { "t": "Root", "d": "points to the .com servers" }, { "t": ".com", "d": "points to example.com's servers" }, { "t": "Authoritative", "d": "gives the address and a TTL" }, { "t": "Cache", "d": "resolver and laptop keep it for the TTL" }], "key": [{ "term": "Resolver", "means": "The server that does the lookup for you and caches the results. Usually run by your internet provider or a public service like 1.1.1.1." }, { "term": "Authoritative server", "means": "The server that holds the real records for a domain. You edit records there." }, { "term": "A and AAAA records", "means": "Name to IPv4 address, and name to IPv6 address." }, { "term": "CNAME record", "means": "An alias: `www.example.com` is another name for `example.com`. Often used to point at a CDN or load balancer." }, { "term": "NS and MX records", "means": "Which name servers run a domain, and which servers receive its email." }, { "term": "TTL", "means": "How many seconds an answer may be reused before asking again." }], "numbers": ["A lookup answered from the resolver's cache: about **1 to 20 ms**.", "A full walk down the tree: about **50 to 150 ms**.", "Common TTLs: **60 to 300 seconds** for things that may move, **1 hour to 1 day** for things that rarely change."], "how_intro": "The three chapters on the left, explained. Press Watch it to replay one.", "how": [{ "title": "The tree is walked from the top", "text": ["A resolver with nothing cached asks the root, then the top-level domain, then the authoritative server. Each step is a referral, until the last one gives the answer.", "In practice resolvers cache the root and `.com` referrals for days, so even a cold lookup usually starts lower down."], "sim": "live" }, { "title": "Caching makes DNS fast", "text": ["Every answer has a TTL, and every level keeps a copy for that long. A resolver shared by thousands of people answers popular names from memory almost every time.", "The remaining TTL is passed along, so all the copies expire together."], "sim": "live" }, { "title": "Changes spread as caches expire", "text": ["When you change a record, people who already have the old answer keep using it until their TTL runs out. So a change takes up to one TTL to reach everyone.", "Before a planned move, lower the TTL (for example to 60 seconds) a day ahead, keep the old server running during the move, and raise the TTL again afterwards."], "sim": "live" }, { "title": "DNS can also steer traffic", "text": ["A name can return several addresses, and the client picks one: a simple way to spread load. Managed DNS can answer differently by location (send Europeans to the European servers) or drop an address whose health check fails.", "It is coarse, because cached answers keep sending people to the old place for up to one TTL. That is why a load balancer sits behind the address for fast decisions."] }], "choose": [{ "q": "Tomorrow you move the whole site to new servers. The A record has a TTL of one day. What do you do?", "option": [{ "name": "Change the record tomorrow and switch the old servers off", "grade": "Weak", "text": "People with the old answer cached will keep going to the old servers for up to a day, and find them switched off." }, { "name": "Lower the TTL to 60 seconds a day ahead, then move and keep the old servers running for a while", "grade": "Strong", "text": "After a day every cache has picked up the short TTL, so the move spreads within a minute. Keeping the old servers up covers anyone still late.", "sim": "live" }, { "name": "Set the TTL to 0 for ever", "grade": "Weak", "text": "Every visit would need a fresh lookup. That adds latency for every user and a lot of load on the DNS servers, for a move that happens once." }] }, { "q": "Users in Asia and Europe should each reach the nearest data centre. How do you route them?", "option": [{ "name": "Geo DNS: answer with the nearest region's address", "grade": "Strong", "text": "Managed DNS (for example Route 53 latency routing) looks at where the resolver is and answers with the closest region. Each region then has its own load balancer." }, { "name": "One global address, and let the servers forward requests", "grade": "Weak", "text": "Every Asian user would first travel to wherever that one address lives, which is exactly the long trip you wanted to avoid. (Anycast addresses fix this, but that is a different tool.)" }, { "name": "Ask users to pick a region on the website", "grade": "Weak", "text": "Users should never need to know where the servers are." }] }], "tradeoffs": [{ "choice": "Length of the TTL", "pick": "a short TTL (60 to 300 s) for records that might change", "over": "a long TTL of hours or days", "why": "Changes and failovers spread in minutes. The cost is a few more lookups, which the resolvers handle easily." }, { "choice": "Spreading load", "pick": "DNS to pick a region, a load balancer to pick a server", "over": "DNS alone", "why": "DNS answers are cached, so it reacts slowly. A load balancer can stop sending to a dead server within seconds." }], "related": ["url-shortener", "video-streaming", "web-crawler"], "interview": { "intro": "DNS is usually one box at the far left of the diagram. Mention it in a sentence, and go deeper only when the problem is global or needs failover.", "when": ["When the design has users on several continents: geo DNS sends each user to the nearest region.", "When asked about failover between regions: DNS health checks can remove a dead region, within about one TTL.", "When designing a web crawler: crawlers make millions of lookups, so they cache DNS answers themselves."], "say": [{ "weak": "DNS points to our server.", "strong": "The domain resolves through Route 53 with latency-based routing to the nearest regional load balancer, with a 60-second TTL so a region can be failed over in about a minute." }, { "weak": "We change DNS to move servers.", "strong": "We lower the TTL a day ahead, switch the record, and keep the old servers up for at least one old TTL, because resolvers will keep serving the old answer until it expires." }], "traps": ["Expecting a DNS change to take effect instantly everywhere.", "Using DNS as the only load balancer: cached answers keep sending traffic to a dead server.", "Forgetting that DNS is a dependency: if your DNS provider goes down, nobody can find you, so large sites use two providers."] }, "check": [{ "q": "Which server gives the final answer for shop.example.com?", "options": ["The root server", "The .com server", "example.com's authoritative server"], "answer": 2, "why": "The root and the .com servers only refer you onwards. The authoritative server holds the domain's own records." }, { "q": "Why is most DNS traffic so fast?", "options": ["Answers are cached for their TTL at every level", "DNS servers are very powerful machines", "Browsers guess the address"], "answer": 0, "why": "A resolver shared by many users answers popular names from memory." }, { "q": "You change a record that had a TTL of one hour. When will everyone see the new address?", "options": ["Immediately", "Within about one hour", "Never, unless they restart"], "answer": 1, "why": "Each cache keeps the old answer until its TTL runs out, at most one hour." }, { "q": "Which record makes www.example.com another name for example.com?", "options": ["A", "CNAME", "MX"], "answer": 1, "why": "A CNAME is an alias. A maps to an IPv4 address and MX names the mail servers." }, { "q": "Why do big sites still put a load balancer behind the DNS name?", "options": ["DNS cannot return an IP address", "DNS answers are cached, so DNS reacts slowly when a server dies", "Load balancers are cheaper than DNS"], "answer": 1, "why": "A load balancer can stop sending to a dead server in seconds; DNS needs up to one TTL." }] }, "sim": [{ "id": "live", "title": "DNS, live", "live": "dns", "intro": "Skylark Coffee sells beans at skylark.example. Computers cannot call a name. They need a number, the address. Follow the search for that number, see it remembered, and then watch the shop move house. Everything on the board is a running model.", "outro": "You followed a name down the chain, let it be remembered, moved a shop without losing anyone, and gave the name a second keeper. Now move the shop yourself.", "step": [{ "from": "client", "to": "resolver", "msg": "Nobody knows", "kind": "how it works", "t": "Ask one, who asks the others", "say": "Your computer asks a **resolver** nearby. It knows nothing yet, so it asks the root, which points to the keepers of .example, who point to the shop's own name server. That one knows the address.", "idea": "Nobody knows every name. Each one knows who to ask next.", "set": { "rps": 12 }, "panel": "walk" }, { "from": "client", "to": "resolver", "msg": "Remember", "kind": "solution", "t": "Write it down", "say": "The resolver keeps the answer for an hour. The next visitor hears it in 10 ms, without any walk. Look how rarely anyone still climbs the chain.", "idea": "The memory near you answers nearly every question.", "set": { "cold": 0, "rps": 40 }, "panel": "walk" }, { "from": "client", "to": "resolver", "msg": "How long?", "kind": "insight", "t": "Kept for as long as the owner says", "say": "Each answer carries a time to live, or **TTL**. With an hour, the shop's name server is asked a few hundred times instead of 144,000. A shorter time means more questions for it.", "idea": "The owner of a name decides how long others may remember it.", "panel": "keep" }, { "from": "client", "to": "resolver", "msg": "The shop moves", "kind": "problem", "t": "The shop moves house", "say": "Skylark gets a new server, changes the address and switches the old one off. Ten minutes later most visitors still see an error. Their resolvers remember the **old** number and have no reason to ask again.", "idea": "You can change the answer. You cannot make others forget the old one.", "set": { "moved": 10, "dark": 1 }, "panel": "move" }, { "from": "client", "to": "resolver", "msg": "Keep both", "kind": "solution", "t": "Leave the old one running", "say": "The old server keeps answering while the new address spreads. Visitors arrive at one or the other and notice nothing. After an hour nobody comes to the old one any more.", "idea": "Move first, switch off later.", "set": { "dark": 0 }, "panel": "move" }, { "from": "client", "to": "resolver", "msg": "Prepare", "kind": "solution", "t": "Shorten the memory before you move", "say": "Next time, the shop lowers the time to one minute a day **before** the move. Now ten minutes after the move everybody has the new address, and the old server can go.", "idea": "Lower the time first, wait until the old time has passed, then change.", "set": { "ttl": 60, "dark": 1 }, "panel": "move" }, { "from": "client", "to": "resolver", "msg": "The price", "kind": "trade-off", "t": "Short memory costs questions", "say": "Why not keep it at a minute for ever? Because resolvers now ask again and again. The shop's name server is asked many times more, and more visitors have to wait for the walk.", "idea": "Short memory changes fast. Long memory is quick and quiet.", "set": { "moved": 0, "dark": 0 }, "panel": "keep" }, { "from": "client", "to": "resolver", "msg": "Its names go down", "kind": "problem", "t": "The shop works, and nobody finds it", "say": "The shop's name server breaks for ten minutes. With a memory of one minute, everyone has forgotten the address by then. The shop is open, and its street has no sign.", "idea": "If a name cannot be looked up, everything behind it is gone.", "set": { "nsdown": 1 }, "panel": "gone" }, { "from": "client", "to": "resolver", "msg": "Two keepers", "kind": "solution", "t": "A second keeper of the name", "say": "A second name server at another company knows the same answers. One may break, and resolvers simply ask the other.", "idea": "Give a name at least two keepers that do not fail together.", "set": { "ns": 2 }, "panel": "gone" }, { "from": "client", "to": "resolver", "msg": "The whole design", "kind": "complete design", "t": "The design for a name", "say": "Two name servers, one of them replaced. Answers are kept for an hour on normal days, and for a minute around a move. Nearly every visitor hears the address from around the corner.", "idea": "Remember long, forget quickly when you plan a change, and never have one keeper.", "set": { "nsdown": 0, "ttl": 3600 }, "panel": "sum" }] }], "play": { "intro": "Every visitor first asks the resolver for the address, then loads the site. Most answers come from the resolver's memory; a few go all the way to the root, .com and example.com servers.", "rps": 5e3, "flow": [{ "name": "Answer from memory", "share": 0.45, "path": ["client", "resolver"] }, { "name": "Full lookup", "share": 0.05, "path": ["client", "resolver", "root", "tld", "auth"] }, { "name": "Load the site", "share": 0.5, "path": ["client", "new"] }], "node": [{ "id": "resolver", "cap": 5e4, "ms": 1 }, { "id": "root", "cap": 5e5, "ms": 20, "max": 1 }, { "id": "tld", "cap": 2e5, "ms": 20, "max": 1 }, { "id": "auth", "cap": 4e3, "ms": 15 }, { "id": "new", "n": 2, "cap": 3e3 }], "goal": [{ "text": "Push traffic until the **example.com DNS** servers go past 100%.", "overload": "auth", "hold": 2, "win": "Only lookups the resolver has not remembered reach our own DNS servers. Short TTLs send more of them." }, { "text": "Serve **40,000** requests a second with p95 under **150 ms** and under **1%** errors.", "rps": 4e4, "p95": 150, "err": 1 }, { "text": "At **15,000** a second, **kill a server** and keep errors under **1%**.", "rps": 15e3, "killed": true, "err": 1, "win": "Spare capacity means one dead server does not hurt anyone." }] } } });

// src/js/14-dns.js
{
  let run = function(c, n, seed, keep = true) {
    let R = [], ends = new Float64Array(MANY);
    const gone = c.nsdown >= c.ns;
    return kPlay({
      n,
      rate: c.rps,
      seed,
      keep,
      even: c.rps < 20 ? 1 : 0,
      look: 3,
      setup(s) {
        R = Float64Array.from({ length: MANY }, () => s.R() * c.ttl);
        ends = R.map((v) => v * 1e3);
      },
      *make(r, s) {
        const j = Math.floor(s.R() * MANY);
        yield ["go", "u", "res", HOME / 2];
        let old = false;
        if (c.cold || !(c.moved || gone) && ends[j] <= s.t || c.moved && !gone && R[j] <= c.moved * 60 && s.R() < 1 / (1 + c.rps / MANY * c.ttl)) {
          r.walk = 1;
          ends[j] = s.t + c.ttl * 1e3 + ROOT + TLD + OWN;
          yield ["go", "res", "root", ROOT / 2, "ask"];
          yield ["back", "res", "root", ROOT / 2, "up"];
          yield ["go", "res", "tld", TLD / 2, "ask"];
          yield ["back", "res", "tld", TLD / 2, "up"];
          yield ["go", "res", "own", OWN / 2, "ask"];
          yield ["back", "res", "own", OWN / 2, "up"];
        } else if (gone && R[j] <= OUT * 60) {
          r.bad = 1;
          yield ["go", "res", "own", OWN / 2, "ask"];
          yield ["back", "res", "own", OWN / 2, "fail"];
          yield ["back", "u", "res", HOME / 2, "fail"];
          return;
        } else old = c.moved > 0 && R[j] > c.moved * 60;
        yield ["back", "u", "res", HOME / 2];
        r.look = s.t - r.t0;
        r.old = old ? 1 : 0;
        const to = old ? "old" : "shop";
        yield ["go", "u", to, SHOP / 2, "row"];
        if (old && c.dark) {
          r.bad = 1;
          yield ["back", "u", to, SHOP / 2, "fail"];
          return;
        }
        yield ["back", "u", to, SHOP / 2];
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", tight ? "Guests" : "Coffee lovers", 0, 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    const gone = c.nsdown >= c.ns, M = solve(c);
    N.push(kPart("res", "dns", tight ? "Resolver" : "Resolver nearby", 2.6, -2.2, { tag: c.cold ? "remembers nothing" : M.walk > 0.5 ? "" : "remembers", n: 3 }));
    E.push(["u", "res"]);
    if (!c.moved) N.push(kPart("root", "dns", "Root", 5.4, -3.6, { small: 1 }), kPart("tld", "dns", ".example", 6.6, -1.5, { small: 1 }));
    N.push(kPart("own", "dns", tight ? "Its names" : c.ns > 1 ? `Shop’s names ×${c.ns}` : "Shop’s names", c.moved ? 5.8 : 7, c.moved ? -1.4 : 0.9, { small: 1, n: c.ns, down: c.nsdown, state: gone ? "dead" : "ok", tag: gone ? "Down" : "" }));
    if (!c.moved) E.push(["res", "root"], ["res", "tld"]);
    E.push(["res", "own"]);
    if (c.moved) {
      N.push(kPart("old", "app", "Old server", 2.1, 2.8, c.dark ? { state: "dead", tag: "Switched off" } : { tag: kPct(M.old) + " come here" }));
      E.push(["u", "old"]);
    }
    N.push(kPart("shop", "app", c.moved ? "New server" : "Coffee shop", c.moved ? 4.7 : 3.9, c.moved ? 2.6 : 2, {}));
    E.push(["u", "shop"]);
    return { nodes: N, edges: E };
  };
  const HOME = 10, ROOT = 30, TLD = 40, OWN = 60, SHOP = 40, MANY = 200;
  const base = { rps: 12, cold: 1, ttl: 3600, moved: 0, dark: 0, ns: 1, nsdown: 0 };
  const OUT = 10;
  const solve = kKeep((c) => {
    const q = run(c, 4e4, 7, false), b = q.slice(q.length * 0.2 | 0), look = b.filter((r) => r.look), M = kStats(q, c.rps), per = c.rps / MANY;
    const walk = c.cold ? 1 : 1 / (1 + per * c.ttl);
    return Object.assign(M, { look: look.length ? look.reduce((s, r) => s + r.look, 0) / look.length : NaN, old: b.reduce((s, r) => s + (r.old || 0), 0) / b.length, walk, seen: b.reduce((s, r) => s + (r.walk || 0), 0) / b.length, asked: c.rps * walk * 3600 });
  });
  const span = (s) => s >= 3600 ? s / 3600 + (s === 3600 ? " hour" : " hours") : s / 60 + (s === 60 ? " minute" : " minutes");
  const PANELS = {
    walk: (c, M) => ["Finding the address", c.cold ? kWater([["Resolver", HOME, "way"], ["Root", ROOT, "way"], [".example", TLD, "way"], ["The shop’s", OWN, "way"]]) + kRow("Together", kMs(M.look)) : kWater([["Resolver", HOME, "way"]], HOME + ROOT + TLD + OWN) + kRow("On average", kMs(M.look), "good") + kRow("Kept for", span(c.ttl))],
    keep: (c, M) => ["How long to remember?", kBars([60, 300, 3600].map((t) => {
      const X = solve(Object.assign({}, c, { ttl: t, cold: 0, moved: 0, nsdown: 0 }));
      return [span(t), X.asked, kN(X.asked) + " an hour", "", t === c.ttl];
    })) + kRow("Lookups", kN(c.rps * 3600) + " an hour") + kRow("Answered nearby", kPct(1 - M.walk), "good")],
    move: (c, M) => {
      const P = Array.from({ length: 41 }, (_, i) => [i * 1.5, Math.max(0, 1 - i * 1.5 * 60 / c.ttl)]);
      return ["Who still has the old address?", kCurve(P, [Math.min(60, c.moved), Math.max(0, 1 - c.moved * 60 / c.ttl)], "the move", "60 min", c.dark && M.old > 0) + kRow(`After ${c.moved} minutes`, kPct(M.old), M.old > 0.01 ? "bad" : "good") + kRow("Everyone has the new one", "after " + span(c.ttl))];
    },
    gone: (c, M) => [`Name servers down for ${OUT} minutes`, kRow("The shop itself", "works", "good") + kRow("Answers kept for", span(c.ttl)) + kRow("Name servers left", Math.max(0, c.ns - c.nsdown) + " of " + c.ns, c.nsdown >= c.ns ? "bad" : "good") + kRow("Cannot find the shop", kPct(M.bad), M.bad > 1e-3 ? "bad" : "good")],
    sum: (c, M) => ["The whole design", kRow("Kept for", span(c.ttl)) + kRow("Answered nearby", kPct(1 - M.walk), "good") + kRow("Finding the address", kMs(M.look)) + kRow("Name servers", c.ns) + kRow("A move is over after", span(c.ttl))]
  };
  SD_LIVE.dns = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    legend: [["ask", "who knows it?"], ["up", "a hint"], ["fail", "failed"]],
    warm: () => 1200,
    slow: 14,
    cards: (c, M) => [{ k: "look", t: "Finding the address", v: M.look, fmt: kMs, tone: M.look < 20 ? "good" : "" }, { k: "near", t: "Answered nearby", v: 1 - M.walk, fmt: kPct, tone: M.walk < 0.1 ? "good" : "" }, { k: "old", t: "Sent to the old server", v: M.old, fmt: kPct, tone: M.old > 0.01 ? "warm" : "" }, kFailCard(M.bad)],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["cold", "The resolver", (v) => v ? "knows nothing" : "remembers"], ["ttl", "Kept for", span], ["moved", "The shop", (v) => v ? `moved ${v} min ago` : "stays"], [(c) => c.moved ? c.dark : null, "Old server", (v) => v ? "switched off" : "still answers"], [(c) => c.ns - c.nsdown, "Name servers working"]], [["Finding the address", (M) => M.look, kMs, true], ["Sent to the old server", (M) => M.old, kPct, true], ["Shop’s names asked", (M) => M.asked, (v) => kN(v) + " an hour", true], ["Cannot reach the shop", (M) => M.bad, kPct, true]]),
    operate: {
      start: { cold: 0, rps: 40, moved: 10, dark: 1 },
      rps: [20, 400],
      rate: "Lookups",
      counts: [{ k: "ns", t: "Name servers of the shop", unit: "name server", most: 4, down: "nsdown" }],
      segs: [{ k: "ttl", t: "An answer is kept for", o: [[60, "1 minute"], [300, "5 minutes"], [3600, "1 hour"], [86400, "1 day"]] }, { k: "moved", t: "The shop moved", o: [[0, "No"], [1, "1 min ago"], [10, "10 min ago"], [60, "1 hour ago"]] }, { k: "dark", t: "The old server", when: (S) => S.moved, o: [[0, "Still answers"], [1, "Switched off"]] }],
      panels: [["move", "The move"], ["keep", "Keeping"], ["gone", "Outage"]],
      why(c, M) {
        if (c.nsdown >= c.ns) return `The shop works, but nobody can tell its address. Answers are kept for ${span(c.ttl)}, and the name servers have been gone for ${OUT} minutes, so **${kPct(M.bad)}** of visitors have already lost it.${c.ttl > 3600 ? " Long memory helps in an outage." : ""}`;
        if (c.moved && M.old > 1e-3) return `**${kPct(M.old)}** still have the old address in memory, because an answer is kept for ${span(c.ttl)} and the shop moved ${c.moved} min ago. ${c.dark ? "The old server is off, so they see an error." : "The old server still answers, so nobody notices."}`;
        return `Of ${kN(c.rps * 3600)} lookups an hour, **${kPct(1 - M.walk)}** are answered nearby. The shop’s own name server is asked ${kN(M.asked)} times an hour.${c.moved ? " Everyone has the new address by now." : ""}`;
      },
      goals: [
        { text: "The shop just moved. Let **nobody** see an error, without waiting.", test: (c, M) => c.moved > 0 && c.moved <= 10 && c.ns === 1 && M.bad < 1e-3, win: "Keep both running, or make the old answer short-lived before you move." },
        { text: "Switch the old server **off** after ten minutes and still lose nobody.", test: (c, M) => c.moved === 10 && c.dark === 1 && M.bad < 1e-3, win: "You lowered the time before the move, so ten minutes were enough." },
        { text: "**Kill** the only name server and lose fewer than **5%** of visitors.", test: (c, M) => !c.moved && c.ns === c.nsdown && M.bad < 0.05, win: "Remembered answers carry you through a short outage." },
        { text: "Lose **one** name server and nobody at all.", test: (c, M) => c.nsdown > 0 && c.ns > c.nsdown && !c.moved && M.bad < 1e-3, win: "Every name should have at least two, in different places." }
      ]
    }
  };
}
