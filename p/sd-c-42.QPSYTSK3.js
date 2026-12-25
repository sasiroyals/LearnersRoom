import "./c.INQBULG7.js";
import {
  SD_LIVE,
  kAt,
  kBars,
  kBusyCard,
  kDiff,
  kDots,
  kFail,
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

// src/js/gen/design.SD_CONCEPTS.heavy.42.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_CONCEPTS, { "object-storage": { "learn": { "idea": ["**Object storage** (S3, GCS, Azure Blob) stores **objects**: a blob of bytes plus a little metadata, under a **key** in a **bucket**. You put, get, list and delete whole objects over HTTP. It scales to any size, costs a few cents per GB a month, and keeps each object on many devices, so it practically never loses data.", "It is not a database and not a file system: no queries over contents, no editing the middle of a file, and each request takes tens of milliseconds. The standard pattern is **bytes in object storage, metadata in a database**: the database row holds the key, owner, size and status.", "Keep big bytes off your servers. Clients upload and download with **presigned URLs**: short-lived, signed links for one key and one action, issued by your API after it checks permissions. Big uploads use **multipart** (parts in parallel, retry only failed parts). Storage **events** trigger processing, and a **CDN** serves popular objects."], "flow_title": "Uploading a file the right way", "flow": [{ "t": "Ask the API", "d": "check the user, create a metadata row" }, { "t": "Presigned URL", "d": "one key, one action, minutes long" }, { "t": "Upload direct", "d": "multipart for big files" }, { "t": "Event", "d": "object created → process it" }, { "t": "Mark ready", "d": "serve through a CDN or signed GET" }], "key": [{ "term": "Bucket", "means": "A container of objects with its own access rules." }, { "term": "Object key", "means": "The object's name, such as videos/u77/v9.mp4." }, { "term": "Presigned URL", "means": "A link signed with our credentials that allows one action on one key until it expires." }, { "term": "Multipart upload", "means": "Uploading a large object in parts that are joined at the end." }, { "term": "Durability", "means": "How unlikely data loss is. S3 is designed for 11 nines (99.999999999%)." }, { "term": "Storage class", "means": "Cheaper tiers for rarely read data, such as infrequent access or archive." }], "numbers": ["First byte from object storage: about **20 to 100 ms**.", "Standard storage costs about **$0.02 per GB a month**; archive tiers about **$0.001**.", "On Amazon S3: a single PUT up to **5 GB**; multipart objects up to **50 TB** (raised from 5 TB in December 2025), in up to **10,000** parts."], "how_intro": "The three chapters, plus organising keys.", "how": [{ "title": "Presigned uploads", "text": ["The API checks the user and signs a URL for one key; the client uploads straight to storage. The API and database only see small metadata."], "sim": "live" }, { "title": "Multipart for big files", "text": ["Split into parts (5 MB to 5 GB each), upload in parallel, retry failed parts, then complete. Resumable and faster."], "sim": "live" }, { "title": "Serving and privacy", "text": ["Keep buckets private. Public, popular objects go through a CDN; private ones get short-lived presigned GET URLs after a permission check."], "sim": "live" }, { "title": "Keys and lifecycle", "text": ["Use keys that do not reveal private data and spread well, such as user ID plus a random ID. Lifecycle rules move old objects to cheaper classes or delete them, and versioning protects against accidental deletes."] }], "choose": [{ "q": "Users upload profile photos and videos. Where do the files go?", "option": [{ "name": "In the database as BLOB columns", "grade": "Weak", "text": "Huge rows slow every backup, replica and query; databases are the most expensive place to keep bytes." }, { "name": "In object storage, with the key and metadata in the database", "grade": "Strong", "text": "Cheap, durable, unlimited bytes; small, queryable rows.", "sim": "live" }, { "name": "On the app servers' local disks", "grade": "Weak", "text": "Lost when a server dies, and other servers cannot see the files." }] }, { "q": "Uploads of large videos are tying up your API servers. Fix?", "option": [{ "name": "Add more API servers", "grade": "Weak", "text": "You pay for servers whose only job is copying bytes." }, { "name": "Issue presigned multipart URLs and let clients upload directly", "grade": "Strong", "text": "The API does only checks and signing; storage takes the bytes.", "sim": "live" }] }], "tradeoffs": [{ "choice": "Where to keep files", "pick": "object storage + metadata DB", "over": "database BLOBs", "why": "Far cheaper and simpler to scale; the database stays small and fast." }, { "choice": "How bytes flow", "pick": "client direct with presigned URLs", "over": "through the API", "why": "No bandwidth or threads spent on copying; permissions still enforced by our API." }], "related": ["photo-sharing", "video-streaming", "file-sync"], "interview": { "intro": "Any design with files should separate bytes (object storage) from metadata (database), and keep bytes off the API servers.", "when": ["Photos, videos, documents, attachments, backups.", "Large uploads from mobile clients.", "Serving media to many viewers."], "say": [{ "weak": "We store videos on our servers.", "strong": "The client asks the upload API for a presigned multipart URL; parts go straight to S3; an S3 event triggers transcoding workers, which write renditions back to S3; CloudFront serves them; Postgres holds the video row with keys and status." }, { "weak": "We put images in the database.", "strong": "Images live in S3 under keys like u/{userId}/{uuid}.jpg; the posts table stores only the key, size and dimensions." }], "traps": ["Streaming uploads through API servers.", "Public buckets for private data.", "Storing file bytes in the database."] }, "check": [{ "q": "What is a presigned URL?", "options": ["A public link to the whole bucket", "A short-lived signed link allowing one action on one object", "A CDN address"], "answer": 1, "why": "Signed by our credentials, limited in key, action and time." }, { "q": "Why use multipart upload for a 5 GB file?", "options": ["It compresses the file", "Parts upload in parallel and only failed parts are retried", "It is required for photos"], "answer": 1, "why": "Faster and resumable." }, { "q": "Where should a video's title, owner and status live?", "options": ["In the object's bytes", "In a database row, next to the object key", "In the CDN"], "answer": 1, "why": "Metadata is small and needs queries." }, { "q": "Object storage is a bad fit for...", "options": ["Backups", "Frequent small updates to the middle of a record", "Images"], "answer": 1, "why": "Objects are replaced whole; use a database for small, changing data." }] }, "sim": [{ "id": "live", "title": "Object storage, live", "live": "object-storage", "intro": "People share photos in an app. Half of the requests upload one, half look at one. Files are big and phones are slow, and that changes where they should go.", "outro": "You kept photos on the server and lost half of them, carried them through the app until it was full, and then sent them straight to the storage, in pieces. Now decide where the files go.", "step": [{ "from": "client", "to": "api", "msg": "On the server", "kind": "how it works", "t": "One server, and its own disk", "say": "The app server takes the photo and saves it on its own disk. Who wants to see it asks the same server. A photo of 4 MB takes a phone one second to send.", "idea": "With one server it simply works.", "panel": "hold" }, { "from": "client", "to": "api", "msg": "Two servers", "kind": "problem", "t": "The photo is on the other one", "say": "A second server shares the work. Now a photo is saved on one of them, and the next person may ask the other. Half of the photos cannot be found, though none is lost.", "idea": "What is on one server is not there for the others.", "set": { "n": 2 }, "panel": "find" }, { "from": "client", "to": "api", "msg": "Object storage", "kind": "solution", "t": "One place for all files", "say": "Files now go to **object storage**: a service that keeps any number of files, each under one long name. You put a file in, and you get it by its name. Every server finds every photo.", "idea": "Servers come and go. The files stay.", "set": { "how": "app" }, "panel": "find" }, { "from": "client", "to": "api", "msg": "The evening", "kind": "problem", "t": "Servers that only wait", "say": "120 requests a second. Each upload holds a place in an app server for a whole second, while it does nothing but wait for a slow phone. All 64 places are taken.", "idea": "Carrying files is no work for an app server.", "set": { "rps": 120 }, "panel": "hold" }, { "from": "client", "to": "api", "msg": "Straight there", "kind": "solution", "t": "A signed link", "say": "The phone now asks the app: may I upload? The app checks who it is and signs a link that is good for this one file and ten minutes. The phone sends the photo **straight to the storage**.", "idea": "The app says yes. The storage does the carrying.", "set": { "how": "direct" }, "panel": "link" }, { "from": "client", "to": "api", "msg": "Free again", "kind": "impact", "t": "The app has time", "say": "Signing takes 5 ms, holding a photo took a second. The same two servers are hardly busy now and could take thousands of requests a second. Looking at photos goes straight to the storage as well.", "idea": "Small talk with the app, big files with the storage.", "panel": "hold" }, { "from": "client", "to": "api", "msg": "Videos", "kind": "problem", "t": "The line breaks", "say": "Now people send videos of 60 MB, 15 seconds each. A phone goes into a tunnel, the line breaks, and it has to start **from the beginning**. A quarter of all that is sent is for nothing.", "idea": "The longer it takes, the surer it breaks.", "set": { "mb": 60, "brk": 1, "rps": 20 }, "panel": "retry" }, { "from": "client", "to": "api", "msg": "In pieces", "kind": "solution", "t": "Send only the lost piece again", "say": "The video goes up in 15 pieces of 4 MB. If the line breaks, only this one piece goes again. When all are there, the storage puts them together. This is a **multipart upload**.", "idea": "Small pieces, small losses.", "set": { "pieces": 1 }, "panel": "retry" }, { "from": "client", "to": "api", "msg": "It stays", "kind": "how it works", "t": "Many disks for each file", "say": "Disks die, and the storage expects it. It keeps three copies, or cuts a file into six pieces with three spare ones: any six of the nine are enough. That needs half the space of three copies, and is safer.", "idea": "Spare pieces beat whole copies.", "panel": "safe" }, { "from": "client", "to": "api", "msg": "Its limits", "kind": "trade-off", "t": "Not a disk, and not a database", "say": "You cannot change a part of a file, only replace all of it. The first byte takes about 50 ms. And you cannot ask “all photos of Anna”, so the database keeps a row for each file with its name.", "idea": "Files in the storage, facts in the database.", "panel": "fit" }, { "from": "client", "to": "api", "msg": "The whole design", "kind": "complete design", "t": "Files, facts and links", "say": "The app checks and signs, the database knows the names, the storage keeps the files. For photos that many people look at, a **CDN** stands in front.", "idea": "Keep big files away from your app.", "panel": "sum" }] }], "play": { "intro": "Phones upload straight to object storage, and viewers download through a CDN. Push the traffic, then switch the CDN off and see storage take the whole crowd.", "rps": 5e3, "flow": [{ "name": "Ask for an upload URL", "share": 0.05, "path": ["client", "api", "db"] }, { "name": "Upload the bytes", "share": 0.05, "path": ["client", "s3"] }, { "name": "Watch through the CDN", "share": 0.9, "path": ["viewer", "cdn", "s3"], "cache": "cdn", "hit": 0.97, "through": true }], "node": [{ "id": "api", "n": 2, "cap": 3e3 }, { "id": "s3", "cap": 5e3 }, { "id": "cdn", "cap": 1e6 }], "goal": [{ "text": "Switch the **CDN off** and push **Object storage** past 100%.", "cache": false, "overload": "s3", "hold": 2, "win": "Without the CDN, every view is a download from storage." }, { "text": "Serve **50,000** requests a second with p95 under **150 ms** and under **1%** errors.", "rps": 5e4, "p95": 150, "err": 1, "cache": true }, { "text": "At **20,000** a second, **kill a server** and keep errors under **1%**.", "rps": 2e4, "killed": true, "err": 1, "win": "Spare capacity means one dead server does not hurt anyone." }] } } });

// src/js/14-object-storage.js
{
  let send = function(c, R) {
    const one2 = c.pieces ? PIECE : c.mb, n = c.mb / one2, need = one2 / SPEED * 1e3;
    let t = 0, waste = 0;
    if (!c.brk) return { t: up(c), waste: 0, tries: 1 };
    let tries = 0;
    for (let i = 0; i < n; i++) for (let k = 0; ; k++) {
      tries++;
      const b = -Math.log(1 - R()) / BREAK * 1e3;
      if (b >= need || k > 40) {
        t += need;
        break;
      }
      t += b;
      waste += b / 1e3 * SPEED;
    }
    return { t, waste, tries };
  }, run = function(c, n, seed, keep = true) {
    let A = [];
    return kPlay({
      n,
      rate: c.rps,
      seed,
      keep,
      look: c.mb > 20 ? 200 : 25,
      setup(s) {
        A = Array.from({ length: c.n }, (_, i) => s.st("s" + i, W));
      },
      *make(r, s) {
        const i = r.i % c.n, S = A[i], sv = "s" + i, read = s.R() < 0.5;
        r.read = read ? 1 : 0;
        if (c.how === "direct") {
          yield ["go", "u", sv, RTT / 2];
          yield ["in", S, SIGN, "u"];
          yield ["back", "u", sv, RTT / 2];
          if (read) {
            yield ["go", "u", "store", RTT / 2];
            yield VIEW / 2;
            yield ["back", "u", "store", RTT / 2 + VIEW / 2, "res"];
          } else {
            const x = send(c, s.R);
            r.waste = x.waste;
            yield ["go", "u", "store", x.t, x.waste ? "fail" : "up"];
          }
          return;
        }
        yield ["go", "u", sv, RTT / 2];
        yield ["take", S, "u"];
        if (read) {
          yield VIEW / 2;
          if (c.how === "disk" && s.R() >= 1 / c.n) {
            r.bad = 1;
            s.free(S);
            yield ["back", "u", sv, RTT / 2, "fail"];
            return;
          }
          if (c.how === "app") yield ["go", sv, "store", 5, "ask"];
          yield VIEW / 2;
          s.free(S);
          yield ["back", "u", sv, RTT / 2];
        } else {
          const x = send(c, s.R);
          r.waste = x.waste;
          yield ["go", "u", sv, x.t, x.waste ? "fail" : "up"];
          if (c.how === "app") yield ["go", sv, "store", 5, "up"];
          s.free(S);
          yield ["back", "u", sv, RTT / 2];
        }
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", tight ? "Phones" : "People", 0, 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c), two = c.n > 1;
    for (let i = 0; i < c.n; i++) {
      N.push(kPart("s" + i, "app", tight ? "App " + (i + 1) : two ? "App server " + (i + 1) : "App server", two ? 4 + i * 0.9 : 4.4, two ? (i - (c.n - 1) / 2) * 3.4 - 0.8 : 0, Object.assign(two ? { small: 1 } : {}, kLoad(M.busy))));
      E.push(["u", "s" + i]);
    }
    if (c.how !== "disk") {
      N.push(kPart("store", "blob", tight ? "Storage" : "Object storage", ...c.how === "direct" ? kAt(6.4, 1.4) : [8.2, 0.4], { low: c.how === "direct" ? 1 : 0, tag: tight ? "" : c.how === "direct" ? "Files come straight" : "" }));
      if (c.how === "app") for (let i = 0; i < c.n; i++) E.push(["s" + i, "store"]);
      else E.push(["u", "store"]);
    }
    return { nodes: N, edges: E };
  };
  const RTT = 40, W = 32, SPEED = 4, VIEW = 100, SIGN = 5, PIECE = 4, BREAK = 0.03;
  const base = { rps: 40, how: "disk", n: 1, mb: 4, brk: 0, pieces: 0 };
  const up = (c) => c.mb / SPEED * 1e3, holds = (c) => c.how === "direct" ? SIGN : 0.5 * up(c) + 0.5 * VIEW;
  const solve = kKeep((c) => {
    const hold = c.brk && c.how !== "direct" ? NaN : holds(c), busy = c.rps * hold / 1e3 / W / c.n, o = { busy, hold, cap: c.rps / busy, bad: 0 };
    if (busy >= 1) return Object.assign(o, { stuck: true, out: o.cap, waste: 0, upms: NaN });
    const q = run(c, 9e3, 7, false), U = q.filter((r) => !r.read && isFinite(r.t3)), T = U.map((r) => r.t3 - r.t0).sort((a, b) => a - b);
    return Object.assign(kStats(q, c.rps), o, { bad: q.filter((r) => r.bad).length / q.length, waste: U.reduce((s, r) => s + (r.waste || 0), 0) / U.length / c.mb, upms: T[T.length >> 1], up99: T[Math.floor(T.length * 0.99)] });
  });
  const LAM = 0.02, HEAL = 6 / 8760, LOSS = [["1 copy", LAM, 1], ["3 copies", 6 * LAM ** 3 * HEAL ** 2, 3], ["6 pieces + 3", 9 * 8 * 7 * 6 * LAM ** 4 * HEAL ** 3, 1.5]];
  const one = (p) => {
    const v = 1 / p;
    return v >= 1e12 ? "1 in " + Math.round(v / 1e12).toLocaleString("en") + " trillion" : v >= 1e9 ? "1 in " + Math.round(v / 1e9) + " billion" : "1 in " + kN(v);
  };
  const like = (c, o) => solve(Object.assign({}, c, o));
  const PANELS = {
    hold: (c, M) => ["A place in the app server", kRow("One upload holds it", kMs(c.how === "direct" ? SIGN : up(c)), c.how === "direct" ? "good" : "") + kRow("Places", `${c.n} × ${W}`) + kRow("In use", kN(Math.min(1, M.busy) * W * c.n), M.stuck ? "bad" : "good") + kRow("It can take", kN(M.cap) + "/s", M.stuck ? "bad" : "good")],
    find: (c, M) => ["Where is the photo?", kRow("It was saved", c.how === "disk" ? "on one server" : "in the storage") + kRow("You ask", c.n > 1 ? "any of the " + c.n : "the only one") + kRow("It is there", c.how === "disk" ? "1 time in " + c.n : "always", c.how === "disk" && c.n > 1 ? "bad" : "good") + kRow("Requests that fail", kPct(M.bad), M.bad ? "bad" : "good") + (c.how === "disk" ? kRow("If it breaks", "photos are gone", "bad") : kRow("Its address", "/photos/8f3a.jpg"))],
    link: () => ["A signed link", kRow("The phone asks", "may I upload?") + kRow("The app checks", "who you are") + kRow("It signs", "this file, 10 minutes") + kRow("The phone sends to", "the storage", "good") + kRow("Work for the app", kMs(SIGN), "good")],
    retry: (c) => [`${c.mb} MB from a phone`, kBars([[0, "In one go"], [1, "In pieces"]].map(([p, t]) => {
      const X = like(c, { how: "direct", pieces: p, brk: 1 });
      return [t, X.waste, kPct(X.waste) + " extra", X.waste > 0.1 ? "bad" : "good", p === c.pieces];
    })) + [0, 1].map((p) => kRow(p ? "Pieces, slowest 1%" : "One go, slowest 1%", kMs(like(c, { how: "direct", pieces: p, brk: 1 }).up99), p ? "good" : "bad")).join("") + kRow("Without a break", kMs(up(c)))],
    safe: () => ["Will the photo still be there?", kRow("Kept as", "lost in a year") + LOSS.map(([t, p, x]) => kRow(t, one(p), p > 1e-3 ? "bad" : "good")).join("") + kRow("Space they take", "1×, 3×, 1.5×") + kRow("Disks that die", "2% a year")],
    fit: () => ["What it is not made for", kRow("Change a bit", "write it all again", "bad") + kRow("First byte", "50 ms, a disk 1 ms", "bad") + kRow("Folders", "only long names") + kRow("Search", "keep a table for that") + kRow("Size", "nearly no limit", "good")],
    sum: (c, M) => ["The whole design", kRow("Files", "in the storage") + kRow("Who and when", "in the database") + kRow("App servers busy", kPct(M.busy), "good") + kRow("Sent for nothing", kPct(M.waste), "good") + kRow("Could take", kN(M.cap) + "/s", "good")]
  };
  SD_LIVE["object-storage"] = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    legend: [["up", "a file goes up"], ["ask", "fetches a file"], ["fail", "not found, or sent again"]],
    slow: (c) => c.mb > 20 ? 0.2 : 2,
    cards: (c, M) => [{ k: "up", t: "Half uploaded in", v: M.stuck ? NaN : M.upms, fmt: (v) => isFinite(v) ? kMs(v) : "no limit", tone: M.stuck ? "bad" : "" }, kBusyCard(M.busy, "App servers busy"), kFailCard(M.bad), { k: "waste", t: "Sent for nothing", v: M.waste, fmt: kPct, tone: M.waste > 0.1 ? "bad" : "good" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Requests", (v) => kN(v) + "/s"], ["n", "App servers"], ["how", "Files go", (v) => ({ disk: "on the app server", app: "through it, to the storage", direct: "straight to the storage" })[v]], ["mb", "A file", (v) => v + " MB"], ["brk", "Connections", (v) => v ? "break sometimes" : "hold"], ["pieces", "Sent", (v) => v ? "in pieces" : "in one go"]], [["App servers busy", (M) => M.busy, kPct, true], ["Sent for nothing", (M) => M.waste, kPct, true], kFail]),
    operate: {
      start: { rps: 120, how: "app", n: 2 },
      rps: [10, 2e3],
      rate: "Requests",
      counts: [{ k: "n", t: "App servers", unit: "server", most: 4 }],
      panels: [["hold", "Places"], ["retry", "Broken lines"], ["safe", "Keeping it"]],
      segs: [{ k: "how", t: "Files go", o: [["disk", "On the server"], ["app", "Through it"], ["direct", "Straight there"]] }, { k: "mb", t: "A file", o: [[4, "Photo, 4 MB"], [60, "Video, 60 MB"]] }, { k: "brk", t: "Connections", when: (S) => S.how === "direct", o: [[0, "Hold"], [1, "Break sometimes"]] }, { k: "pieces", t: "Sent", when: (S) => S.how === "direct", o: [[0, "In one go"], [1, "In pieces"]] }],
      fix(c) {
        if (c.how !== "direct") {
          c.brk = 0;
          c.pieces = 0;
        }
        return c;
      },
      why(c, M) {
        if (M.stuck) return `One upload holds a place in an app server for **${kMs(up(c))}**, and all the server does is wait for the phone. ${c.n * W} places are not enough.`;
        if (M.bad > 1e-3) return `Each server knows only its own files. With ${c.n} servers you ask the right one **1 time in ${c.n}**.`;
        if (M.waste > 0.1) return `A break sends the phone back to the beginning. It sends **${kPct(M.waste)}** more than the file is big, and the unlucky ones need ${kMs(M.up99)}.`;
        return c.how === "direct" ? `The app server only checks and signs, ${kMs(SIGN)} for each request, so it is **${kPct(M.busy)}** busy. The storage takes the files.` : `The app servers are **${kPct(M.busy)}** busy, nearly all of it with waiting for uploads.`;
      },
      goals: [
        { text: "Upload **500** a second with one or two app servers.", test: (c, M) => c.rps >= 500 && c.n <= 2 && !M.stuck && M.bad < 1e-3, win: "The app says yes, and the storage does the carrying." },
        { text: "Send **videos** over bad lines, and see more than 20% sent for nothing.", test: (c, M) => c.mb === 60 && c.brk === 1 && M.waste > 0.2, win: "The bigger the file, the surer the break." },
        { text: "Bring that **below 5%**.", test: (c, M) => c.mb === 60 && c.brk === 1 && M.waste < 0.05, win: "Only the broken piece goes again." }
      ]
    }
  };
}
