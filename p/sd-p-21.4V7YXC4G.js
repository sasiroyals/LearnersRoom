import {
  SD_LIVE,
  kAt,
  kBars,
  kDiff,
  kDots,
  kKeep,
  kLoad,
  kMs,
  kN,
  kPart,
  kPct,
  kPlay,
  kPopular,
  kRow,
  kStats
} from "./c.WQ2WXTDF.js";
import "./c.FO75J3R7.js";
import "./c.G4TDL3C3.js";
import {
  SD_PROBLEMS
} from "./c.GN3GMLVU.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_PROBLEMS.heavy.21.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_PROBLEMS, { "photo-sharing": { "walk": { "req": { "intro": "This is a photo sharing app: a news feed plus heavy media. Say early that photo bytes never pass through our app servers: they go straight to storage and are served by a CDN.", "questions": [{ "q": "Photos only, or video too?", "a": "Photos only for this version." }, { "q": "How big are photos?", "a": "Up to about 10 MB from the phone; we make smaller copies." }, { "q": "Is the feed in time order?", "a": "Yes, newest first; ranking is out of scope." }, { "q": "How many users and posts?", "a": "500 million daily users, 100 million photos a day." }, { "q": "Do posts appear instantly for followers?", "a": "Within about a minute is fine." }], "functional": ["Users can post photos with captions.", "Users can follow other users.", "Users can view a feed of posts from people they follow."], "nfr": [{ "need": "Fast photos anywhere", "target": "Photos load in under 200 ms worldwide", "drives": "Resized copies served from a CDN close to the viewer." }, { "need": "Fast feed", "target": "Feed loads in under 500 ms", "drives": "Precomputed feeds (lists of post IDs) in a cache, built by fan-out on write." }, { "need": "Durability", "target": "Photos are never lost", "drives": "Object storage with copies in several data centers." }, { "need": "Upload efficiency", "target": "Our servers never carry photo bytes", "drives": "Presigned URLs: the phone uploads straight to storage." }, { "need": "Freshness", "target": "New posts reach followers within a minute", "drives": "Eventual consistency; fan-out runs in the background." }], "out": ["Video and stories.", "Comments, likes and DMs.", "Filters and editing (done on the phone)."], "capacity": [{ "q": "How much new photo storage a day?", "calc": "100 million photos × 2 MB original = 200 TB.\nPlus resized copies (thumbnail, 640 px, 1080 px) ≈ 0.5 times more: 300 TB a day.", "result": "About 300 TB a day, over 100 PB a year: object storage with cheaper tiers for old photos." }, { "q": "How many photo loads per second?", "calc": "500 M users × 100 photos viewed a day = 50 billion a day.\n50 B ÷ 86,400 ≈ 580,000 a second.", "result": "About 580,000 photo loads a second: the CDN serves almost all of them." }, { "q": "How many feed loads?", "calc": "500 M users × 10 feed opens a day = 5 B a day ÷ 86,400 ≈ 58,000 a second.", "result": "About 58,000 feed loads a second, each a cache read plus a batch of post lookups." }, { "q": "How many posts per second?", "calc": "100 M ÷ 86,400 ≈ 1,160 a second; each fans out to about 200 followers = 230,000 feed writes a second.", "result": "About 1,200 posts a second, 230,000 feed inserts a second in the background." }], "numbers": ["Bytes dominate: 300 TB a day of new photos and hundreds of thousands of loads a second, so CDN and object storage are the core.", "The feed is the same problem as a news feed: precompute it."] }, "entities": [{ "name": "Post", "field": [{ "name": "id", "type": "bigint, time-sortable", "note": "" }, { "name": "author_id", "type": "bigint", "note": "" }, { "name": "caption", "type": "text", "note": "" }, { "name": "photo_key", "type": "text", "note": "Base key; sizes are `{key}/thumb.jpg`, `/640.jpg`, `/1080.jpg`." }, { "name": "status", "type": "enum: uploading, ready", "note": "Hidden from feeds until the photo is processed." }, { "name": "created_at", "type": "timestamp", "note": "" }] }, { "name": "Follow", "field": [{ "name": "follower_id, followee_id", "type": "bigint", "note": "Stored both ways for fast lookups." }] }, { "name": "Feed (cache)", "field": [{ "name": "feed:{user_id}", "type": "list of post IDs, newest 500", "note": "Written by fan-out workers." }] }], "store": { "pick": "S3 plus a CDN for photos, Cassandra or a sharded SQL database for posts and follows, Redis for feeds", "why": "Photos are immutable files read worldwide. Posts and follows are big and read by key. Feeds are short lists read constantly.", "code": "# upload flow\n1. POST /v1/posts            -> { post_id, upload_url }  (presigned S3 PUT)\n2. PUT  upload_url  <bytes>  -> phone to S3 directly\n3. S3 event -> resizer makes thumb/640/1080 -> post becomes ready -> fan-out" }, "api": [{ "method": "POST", "path": "/v1/posts", "auth": "Signed-in user.", "body": '{ "caption": "Snowdon at sunrise", "content_type": "image/jpeg", "size": 4200000 }', "returns": "201 Created", "response": '{ "post_id": "7268…", "upload_url": "https://s3…?X-Amz-Signature=…", "expires_in": 600 }', "errors": [{ "code": "413", "when": "Photo larger than 10 MB." }, { "code": "415", "when": "Not a supported image type." }], "note": "The phone then PUTs the bytes to `upload_url`. The post becomes visible once resizing finishes." }, { "method": "PUT", "path": "/v1/users/{id}/followers/me", "auth": "Signed-in user.", "returns": "204 No Content", "note": "Follow; `DELETE` unfollows." }, { "method": "GET", "path": "/v1/feed?cursor=…&limit=20", "auth": "Signed-in user.", "returns": "200 OK", "response": '{\n  "posts": [ { "id": "7268…", "author": "ava", "caption": "…",\n    "photo": { "640": "https://cdn…/640.jpg", "1080": "https://cdn…/1080.jpg" } } ],\n  "next_cursor": "…"\n}', "note": "Photo URLs point at the CDN; the app picks the size for the screen." }], "hld": [{ "title": "Upload photos straight to storage", "text": ["The post service returns a **presigned URL**; the phone uploads to **object storage**, which notifies us when it lands. Then resized copies are made."], "sim": "upload" }, { "title": "Fan out post IDs to followers", "text": ["As in the news feed problem, push new post IDs into each follower's list in the **feed cache**, except for very popular accounts."], "sim": "upload" }, { "title": "Serve the feed and photos", "text": ["The **feed service** returns post data with CDN links. Phones download photos from the **CDN** at the right size."], "sim": "view" }], "deep": [{ "q": "How do you upload and serve billions of photos?", "option": [{ "grade": "Weak", "name": "Store photos in the database", "text": "Databases are a poor and expensive place for large binary files, and every view would load the database." }, { "grade": "Good", "name": "Object storage, served by our servers", "text": "Cheap and durable, but every photo view passes through our servers." }, { "grade": "Strong", "name": "Presigned uploads, resized copies, CDN delivery", "text": "Bytes go straight to storage, several sizes are generated once, and a CDN serves them close to users.", "sim": "view" }] }, { "q": "How do you build feeds when some accounts have 100 million followers?", "option": [{ "grade": "Weak", "name": "Fan out every post to every follower", "text": "One celebrity post becomes 100 million writes." }, { "grade": "Strong", "name": "Hybrid fan-out", "text": "Push for normal accounts, pull for celebrities at read time and merge. Celebrity posts are cached because everyone reads them." }] }, { "q": "How do you make the feed fast for users who have been away?", "option": [{ "grade": "Good", "name": "Only precompute for active users", "text": "Skip fan-out to users inactive for weeks; build their feed on read when they return, then resume." }] }], "tradeoffs": [{ "choice": "Uploading photos", "pick": "Presigned URL, straight to object storage", "over": "Through our API servers", "why": "Our servers stay small and fast; storage handles the bytes. The cost: a two-step flow (create post, then upload) and a `ready` status." }, { "choice": "Photo sizes", "pick": "Make 3 sizes after upload", "over": "Serve the original everywhere", "why": "A phone feed needs a 640 px image, not a 10 MB original: faster for users and far cheaper bandwidth." }, { "choice": "Feed building", "pick": "Fan-out on write, pull for celebrities", "over": "Build the feed when it is read", "why": "Reads are much more common than posts, so precomputing pays. Celebrity posts are merged in at read time to avoid millions of writes." }], "say": { "lines": ["Photos are big and read far more than written, so bytes must go straight to object storage and be served from a CDN."], "traps": ["Uploading photos through the API.", "Forgetting resized copies and the CDN.", "Fanning out celebrity posts to everyone."], "follow": [{ "q": "How would you add likes without slowing anything down?", "a": "Write likes to their own table and keep a count per post, updated in batches; show approximate counts for very popular posts." }, { "q": "What if a photo upload never finishes?", "a": "The post stays hidden with status `pending`. A cleanup job deletes pending posts and partial uploads after a day." }], "strong": [{ "weak": "The user uploads the photo to our server.", "strong": "The app gets a presigned S3 URL and uploads directly. An S3 event triggers resizing to three sizes, then the post goes live and fans out. Our servers never touch the bytes." }, { "weak": "We serve photos from storage.", "strong": "About 580,000 photo loads a second come from a CDN at roughly a 97% hit rate, so storage sees under 20,000 a second and viewers get photos from a nearby edge." }] } }, "sim": [{ "id": "live", "title": "Photo sharing, live", "live": "photo-sharing", "intro": "Ana posts a photo, and her friends see it a moment later on the other side of the world. The words of this app are tiny. The photos are not. Follow the bytes, and the design explains itself.", "outro": "Photos go straight to storage, in the right size, and wait close to the people. Your servers only talk about them. Now operate it.", "step": [{ "from": "poster", "to": "gw", "msg": "A photo", "kind": "how it works", "t": "Save it, show it", "say": "Ana's photo weighs 3 MB. A server saves it on its disk and notes who posted it. When a friend opens the app, the server reads the file and sends it. With 300 photos a second that works.", "idea": "The note is a hundred bytes. The photo is thirty thousand times that.", "set": { "rps": 300 }, "panel": "one" }, { "from": "poster", "to": "gw", "msg": "Many viewers", "kind": "problem", "t": "The lines are full", "say": "At 5,000 photos a second the servers must send **120 gigabits** a second. Four servers can send 40. Their processors are bored, but their network lines are full.", "idea": "Look for the limit in the right place. Here it is bytes, not thinking.", "set": { "rps": 5e3 }, "panel": "grow" }, { "from": "poster", "to": "gw", "msg": "Straight", "kind": "solution", "t": "Let the bytes go past you", "say": "Photos move into **object storage**, which is made for that. A phone asks your server only for a **signed link**, and then sends or fetches the photo itself. Nothing large passes your servers any more.", "idea": "Do not carry what you can point to.", "set": { "where": "blob", "own": 0 }, "panel": "way" }, { "from": "poster", "to": "gw", "msg": "Too large", "kind": "problem", "t": "A big photo on a small screen", "say": "A friend waits **one and a half seconds** for each photo. The way takes 0.3 seconds, the 3 MB take the rest. And the phone shows only a fraction of those dots.", "idea": "What the eye cannot see, the network should not carry.", "panel": "one" }, { "from": "poster", "to": "gw", "msg": "The right size", "kind": "solution", "t": "Make a few sizes", "say": "When a photo arrives, a worker makes smaller copies: 200 KB for a screen, 20 KB for a grid. The phone asks for the one it needs. The bytes now take 80 ms, and storage grows by a few percent.", "idea": "Work once when it is posted, save it on every view.", "set": { "size": "screen" }, "panel": "size" }, { "from": "poster", "to": "gw", "msg": "It is far", "kind": "problem", "t": "The way takes the rest", "say": "What remains is distance. Storage stands on another continent, and every photo makes that long way. At **200,000** photos a second, storage is also asked far too often for the same popular photos.", "idea": "You cannot make light faster. You can make the way shorter.", "set": { "rps": 2e5 }, "panel": "near" }, { "from": "poster", "to": "gw", "msg": "Close by", "kind": "solution", "t": "Keep copies close to the people", "say": "A **CDN** keeps photos in hundreds of cities. It holds one in ten of today's photos and still answers most requests, because popular ones are seen again and again. A photo never changes, so a copy is never wrong.", "idea": "What never changes can be kept anywhere, for ever.", "set": { "cdn": 1 }, "panel": "near" }, { "from": "poster", "to": "gw", "msg": "How many?", "kind": "insight", "t": "Ten times the room, a few more found", "say": "Keep one photo in a hundred close, and a third is found there. Keep three in ten, and it is most of them. Every step costs more and brings less.", "idea": "Buy room until the next piece costs more than the way it saves.", "set": { "keep": 0.3 }, "panel": "keep" }, { "from": "poster", "to": "gw", "msg": "The table is down", "kind": "problem", "t": "Nobody can post", "say": "The table that notes who posted what does not answer. Everybody can still see photos, because those come from the CDN. But Ana's new photo is **refused**.", "idea": "See which half still works, and then help the other one.", "set": { "dbdown": 1 }, "panel": "down" }, { "from": "poster", "to": "gw", "msg": "Put it aside", "kind": "solution", "t": "Take it, note it later", "say": "The photo goes to storage as always. The note about it is **put aside** in a queue, and Ana sees her post at once. When the table is back, the notes are written and her friends see it too.", "idea": "Accept what you can keep safely, even if you cannot finish it now.", "set": { "wait": 1 }, "panel": "down" }, { "from": "poster", "to": "gw", "msg": "Old photos", "kind": "trade-off", "t": "A hundred petabytes a year", "say": "Almost nobody looks at photos from last year, and still they cost as much as today's. On a **cheaper shelf** they cost a sixth. When someone does look, that photo costs a small fee.", "idea": "Pay for how often a thing is used, not for how large it is.", "set": { "dbdown": 0, "wait": 0, "cold": 1 }, "panel": "shelf" }, { "from": "poster", "to": "gw", "msg": "All together", "kind": "complete design", "t": "The complete design", "say": "The phone sends a photo straight to storage, a worker makes the sizes, and a CDN keeps them close. Your servers handle notes and signed links. The table may be away for a while, and old photos rest on a cheap shelf.", "idea": "Keep the heavy things away from the clever ones.", "panel": "sum" }] }, { "id": "upload", "title": "Post a photo", "intro": "Zoe posts a photo of her dog with the caption `first snow`.", "outro": "The photo went straight to storage; our servers only handled the caption and a few small messages. Followers' feeds were updated in the background.", "step": [{ "from": "poster", "to": "gw", "msg": "POST /posts", "talk": "New post: first snow. Here is the caption.", "say": "The app sends the caption and photo details, not the photo itself.", "code": '{ "caption": "first snow", "content_type": "image/jpeg", "size": 4200000 }' }, { "from": "gw", "to": "post", "msg": "route", "talk": "New post. Post service.", "say": "Routed to the post service." }, { "from": "post", "to": "db", "msg": "INSERT post 900 (pending)", "talk": "Saving post 900, waiting for its photo.", "say": "The post exists but is hidden until its photo arrives.", "data": { "db": "post 900: pending" } }, { "from": "post", "to": "gw", "msg": "presigned upload URL", "talk": "Upload the photo here. This link works once, for 10 minutes.", "say": "A presigned URL lets the phone upload directly to storage." }, { "from": "gw", "to": "poster", "msg": "upload link", "talk": "Here is where to send the photo.", "say": "The phone gets the link." }, { "from": "poster", "to": "store", "msg": "PUT photo (4 MB)", "talk": "Uploading the photo straight to storage.", "say": "4 MB goes directly to object storage.", "data": { "store": "900/original.jpg" }, "ask": { "q": "Which path does the 4 MB photo take?", "options": ["Phone → gateway → post service → storage", "Phone → storage directly"], "answer": 1, "why": "The presigned URL means bytes skip our servers entirely, which is what lets this scale to billions of photos." }, "ms": 2e3, "took": "uploading 4 MB from a phone" }, { "from": "store", "to": "post", "msg": "upload complete", "talk": "Photo 900 has arrived.", "say": "Storage notifies the post service." }, { "from": "post", "to": "post", "msg": "resize: thumb, 640, 1080", "talk": "Making small, medium and large copies.", "say": "Phones download a size that fits their screen, saving bandwidth. (In a big system this runs as a separate job.)", "data": { "store": "900/original, thumb, 640, 1080" } }, { "from": "post", "to": "fcache", "msg": "add 900 to 350 feeds", "talk": "Adding post 900 to the feeds of Zoe's 350 followers.", "say": "Fan-out on write, as in the news feed: each follower's list gets the new post ID. For accounts with millions of followers we skip this and pull at read time.", "data": { "fcache": "feed:jon → [900, 871, …]" } }] }, { "id": "view", "title": "Scroll the feed", "intro": "Jon, one of Zoe's followers, opens the app.", "outro": "The feed itself was a tiny JSON response. The heavy part, the photos, came from a CDN server near Jon, at a size suited to his phone.", "data": { "fcache": "feed:jon → [900, 871, …]", "store": "900/original, thumb, 640, 1080" }, "step": [{ "from": "viewer", "to": "gw", "msg": "GET /feed", "talk": "Show me my feed.", "say": "The app asks for the first page." }, { "from": "gw", "to": "feed", "msg": "route", "talk": "Feed service.", "say": "Routed to the feed service." }, { "from": "feed", "to": "fcache", "msg": "first 12 IDs for jon", "talk": "What are Jon's newest 12 posts?", "say": "One list read." }, { "from": "fcache", "to": "feed", "msg": "[900, 871, …]", "talk": "900, 871 and 10 more.", "say": "Zoe's post is first." }, { "from": "feed", "to": "db", "msg": "get 12 posts", "talk": "Captions and photo links for these 12, please.", "say": "One batch read, mostly served from a cache in front of the database." }, { "from": "feed", "to": "gw", "msg": "12 posts + photo URLs", "talk": "Here is the page. Photos are on the CDN.", "say": "The response contains CDN links, not photos." }, { "from": "gw", "to": "viewer", "msg": "feed JSON", "talk": "Feed ready.", "say": "A few kilobytes." }, { "from": "viewer", "to": "cdn", "msg": "GET 900/640.jpg", "talk": "The 640-pixel version fits my screen.", "say": "The phone picks the size that fits.", "ask": { "q": "Where should the photo come from?", "options": ["Our API servers", "A CDN server near Jon"], "answer": 1, "why": "Photos are big and the same for everyone, which is exactly what CDNs are for." } }, { "from": "cdn", "to": "store", "msg": "first time: fetch 900/640", "talk": "I do not have this one yet. Fetching it once.", "say": "On the first request in this city, the CDN fetches from storage and keeps a copy. Everyone else nearby gets the copy.", "data": { "cdn": "900/640 cached" } }] }, { "id": "db-down", "title": "The posts database fails", "intro": "The posts database's primary fails for a minute during the evening peak. Millions are scrolling; a few thousand are posting.", "outro": "Scrolling barely noticed: feeds came from the cache and photos from the CDN. Posting paused for a minute, with photos already safe in storage, and the posts went through on retry.", "data": { "db": "primary up" }, "step": [{ "from": "db", "to": "db", "msg": "primary fails", "talk": "…", "say": "The **posts DB** primary fails; a replica is being promoted.", "down": ["db"] }, { "from": "viewer", "to": "gw", "msg": "GET /feed", "talk": "What's new?", "say": "A viewer scrolls." }, { "from": "gw", "to": "feed", "msg": "feed", "talk": "Feed please.", "say": "The **feed service** reads the pre-built feed." }, { "from": "feed", "to": "fcache", "msg": "get feed (hit)", "talk": "Here's the feed.", "say": "It comes from the **feed cache**; the database is not needed." }, { "from": "viewer", "to": "cdn", "msg": "GET photos", "talk": "Images please.", "say": "Photos come from the **CDN**." }, { "from": "poster", "to": "store", "msg": "upload photo", "talk": "Here's my photo.", "say": "A poster uploads; the photo lands safely in **photo storage**." }, { "from": "poster", "to": "gw", "msg": "create post", "talk": "Post it.", "say": "Now the post itself must be saved." }, { "from": "gw", "to": "post", "msg": "save post (db down)", "talk": "Can't save right now.", "say": "The **post service** cannot write. The app keeps the post queued and shows 'posting…'.", "ask": { "q": "Why is the photo not lost even though the post failed?", "options": ["It was uploaded to storage first; only the small post record is retried", "The CDN keeps it", "It is lost"], "answer": 0, "why": "Separating the heavy upload from the small database write makes retries cheap and safe." } }, { "from": "post", "to": "db", "msg": "save post (retry)", "talk": "Saved.", "say": "A minute later the new primary is up and the app's retry succeeds.", "up": ["db"] }] }], "arch": { "solves": "Photos go **straight to photo storage** and are served from a **CDN**; the post service saves only the caption and photo URL, and fan-out puts post IDs into followers' feed caches. The heavy bytes and the light feed logic never share a path.", "takeaways": ["It is a news feed plus heavy media: **bytes to object storage and a CDN, metadata to a database**.", "Create several image sizes once, at upload, not on every view.", "Feeds hold post IDs; images are fetched by URL from the CDN.", "Use the same celebrity trick as the news feed: push for most, pull for the very largest accounts."], "risk": [{ "node": "cdn", "kind": "bottleneck", "what": "Photos make up almost all the bytes served.", "then": "Serve every image from the CDN in a few sizes, so phones download small versions and storage only sees misses." }, { "node": "fcache", "kind": "bottleneck", "what": "Fan-out for accounts with 100 million followers is too many writes.", "then": "Merge celebrity posts in at read time instead of pushing them to every follower." }, { "node": "store", "kind": "failure", "what": "An upload fails halfway on a mobile connection.", "then": "Uploads use presigned URLs and can be retried; the post is created only after the photo is safely stored." }, { "node": "fcache", "kind": "failure", "what": "A user's cached feed is missing after a long time away.", "then": "Build it on demand from the people they follow, then cache it." }] }, "play": { "intro": "You run a photo app. Most requests are phones loading photos, which the CDN serves from nearby. Some open the feed, and a few post new photos. Push the traffic, then switch the CDN off and watch photo storage.", "rps": 2e4, "flow": [{ "name": "Load a photo", "share": 0.75, "path": ["viewer", "cdn", "store"], "cache": "cdn", "hit": 0.97 }, { "name": "Open my feed", "share": 0.22, "path": ["viewer", "gw", "feed", "fcache"] }, { "name": "Post a photo", "share": 0.03, "path": ["poster", "store", "post", "db"] }], "node": [{ "id": "cdn", "n": 1, "cap": 5e5, "ms": 5, "cost": 4e3 }, { "id": "store", "n": 1, "cap": 2e4, "ms": 30, "cost": 500 }, { "id": "gw", "n": 1, "cap": 25e3 }, { "id": "feed", "n": 2, "cap": 4e3 }, { "id": "fcache", "n": 1, "cap": 8e4 }, { "id": "post", "n": 1, "cap": 2e3 }, { "id": "db", "n": 1, "cap": 5e3 }], "goal": [{ "text": "Handle **60,000** requests a second with p95 under **150 ms**.", "rps": 6e4, "p95": 150, "err": 1 }, { "text": "Switch the **CDN off** and push **photo storage** past 100%.", "cache": false, "overload": "store", "hold": 2, "win": "Photos are read again and again from all over the world. The CDN serves 97% of them from nearby, cheaply." }, { "text": "Holiday season: **150,000** a second with under **1%** errors.", "rps": 15e4, "err": 1 }, { "text": "At **80,000** a second, **kill a server** and keep errors under **1%**.", "rps": 8e4, "killed": true, "err": 1 }] } } });

// src/js/14-photo-sharing.js
{
  let run = function(c, n, seed, keep = true) {
    const L = load(c), z = keep ? thin(c) : 1, b = SIZES[c.size];
    let net;
    return kPlay({
      n,
      rate: c.rps / z,
      seed,
      keep,
      look: 20,
      setup(s) {
        net = s.st("app", 8);
        const go = () => {
          if (!s.on()) return;
          const big = c.own;
          s.side(function* () {
            if (c.dbdown) {
              yield ["go", "a", "app", 70, "up"];
              yield c.wait ? ["go", "app", "q", 20, "up"] : ["back", "a", "app", 70, "fail"];
              return;
            }
            yield ["go", "a", "app", 70, "up"];
            if (!big) {
              yield ["back", "a", "app", 70, "ask"];
              for (let i = 0; i < 4; i++) s.side(function* () {
                yield i * 60;
                yield ["go", "a", "blob", 200, "up"];
              });
              yield 440;
              yield ["go", "blob", "mk", 30, "up"];
              if (c.size !== "full") yield ["back", "blob", "mk", 30, "cdc"];
            } else if (c.where === "blob") yield ["go", "app", "blob", 40, "up"];
            yield ["go", "app", "db", 10, "up"];
          });
          s.at(s.t + 250 + s.exp(350), go);
        };
        go();
      },
      *make(r, s) {
        const hit = s.R() < L.hit, bytes = b * 8 / LINE * 1e3;
        if (c.cdn) {
          yield ["go", "u", "cdn", NEAR, "req"];
          if (!hit) {
            yield ["go", "cdn", c.own ? "app" : "blob", FAR / 2, "ask"];
            yield ["back", "cdn", c.own ? "app" : "blob", FAR / 2 + 20, "cdc"];
          }
          yield ["back", "u", "cdn", NEAR + bytes, "cdc"];
          return;
        }
        if (c.own) {
          yield ["go", "u", "app", FAR, "req"];
          yield ["in", net, s.exp(8 * b / (c.n * CARD) * 1e3) * (keep ? z : 1), "u", "req"];
          if (c.where === "blob") {
            yield ["go", "app", "blob", 4, "ask"];
            yield ["back", "app", "blob", 4, "cdc"];
          }
          yield ["back", "u", "app", FAR + bytes, "cdc"];
          return;
        }
        yield ["go", "u", "blob", FAR, "req"];
        yield 15;
        yield ["back", "u", "blob", FAR + bytes, "cdc"];
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("u", "client", "Viewers", 0, 0)], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c), blob = c.where === "blob";
    N.push(kPart("app", "app", c.own ? `Servers ×${c.n}` : `App ×${c.n}`, ...c.own ? kAt(4.2, 0) : kAt(3.8, 2.4), Object.assign({ n: Math.min(5, c.n), low: c.own ? 0 : 1, small: c.own ? 0 : 1 }, c.own ? kLoad(M.busy) : { tag: "" })));
    N.push(kPart("a", "client", "A poster", ...kAt(0.6, 2.5), { small: 1, low: 1, tag: M.fail && !tight ? "Cannot post" : "", state: M.fail ? "over" : "" }));
    E.push(["a", "app"]);
    if (c.cdn) {
      N.push(kPart("cdn", "cdn", "CDN, close by", ...kAt(3, -1.4), { tag: kPct(M.hit) + " found", state: "ok" }));
      E.push(["u", "cdn"], ["cdn", c.own ? "app" : "blob"]);
    } else E.push(["u", c.own ? "app" : "blob"]);
    if (blob) {
      N.push(kPart("blob", "blob", "Photo storage", ...c.own ? kAt(7.6, -0.6) : kAt(6.6, 0), { tag: "" }));
      if (c.own) E.push(["app", "blob"]);
      else E.push(["a", "blob"]);
    }
    if (!c.own && c.size !== "full") {
      N.push(kPart("mk", "worker", tight ? "Sizes" : "Makes sizes", ...kAt(9.4, -0.8), { small: 1, tag: "" }));
      E.push(["blob", "mk"]);
    } else if (!c.own) {
      N.push(kPart("mk", "worker", "Checks", ...kAt(9.4, -0.8), { small: 1, tag: "" }));
      E.push(["blob", "mk"]);
    }
    N.push(kPart("db", "sql", "Who posted what", ...c.own ? kAt(6.8, 2.3) : kAt(6.8, 2.6), Object.assign({ small: 1, low: 1, tag: "" }, c.dbdown ? { state: "dead", tag: "Down", down: 1 } : {})));
    E.push(["app", "db"]);
    if (c.dbdown && c.wait) {
      N.push(kPart("q", "queue", "Put aside", ...kAt(2, 4.2), { small: 1, low: 1, tag: "" }));
      E.push(["app", "q"]);
    }
    return { nodes: N, edges: E };
  };
  const LINE = 2e7, CARD = 125e7, FULL = 3e6, SIZES = { full: FULL, screen: 2e5 }, NEAR = 20, FAR = 140, PICS = 2e5, pop = kPopular(PICS, 0.8), HOT = 0.023, COLD = 4e-3, YEAR = 1e17, APP = 5e3, UP = 2e-3;
  const base = { rps: 300, n: 4, where: "disk", own: 1, size: "full", cdn: 0, keep: 0.1, dbdown: 0, wait: 0, cold: 0 };
  const cover = kKeep(({ k }) => {
    let s = 0;
    for (let i = 0; i < PICS * k; i++) s += pop.p(i);
    return s;
  });
  const load = (c) => {
    const b = SIZES[c.size], hit = c.cdn ? cover({ k: c.keep }) : 0, all = c.rps * b, up = c.rps * UP * FULL, mine = c.own ? all * (1 - hit) + up : 0;
    return { bytes: b, hit, all, mine, net: mine / (c.n * CARD), app: c.rps / 20 / (c.n * APP), far: (1 - hit) * all, gets: c.rps * (1 - hit) };
  };
  const time = (c, hit) => {
    const w = c.cdn && hit ? NEAR : FAR;
    return 2 * w + SIZES[c.size] * 8 / LINE * 1e3;
  };
  const thin = (c) => Math.max(1, Math.round(c.rps / 400));
  const solve = kKeep((c) => {
    const L = load(c), busy = Math.max(L.net, L.app), store = YEAR / 1e9 * (c.cold ? 0.1 * HOT + 0.9 * COLD : HOT), o = Object.assign(L, { busy, store, fail: c.dbdown && !c.wait ? 1 : 0 });
    if (busy >= 1) return Object.assign(o, { stuck: true, come: L.mine / SIZES[c.size], out: c.n * CARD / SIZES[c.size], bad: 0 });
    return Object.assign(kStats(run(c, 16e3, 7, false), c.rps), o);
  });
  const gb = (v) => v * 8 >= 1e12 ? (v * 8 / 1e12).toFixed(1) + " Tbit/s" : v * 8 >= 1e9 ? (v * 8 / 1e9).toFixed(v * 8 < 1e10 ? 1 : 0) + " Gbit/s" : Math.round(v * 8 / 1e6) + " Mbit/s", kb = (v) => v >= 1e6 ? v / 1e6 + " MB" : v / 1e3 + " KB", usd = (v) => v >= 1e6 ? "$" + (v / 1e6).toFixed(1) + " million" : "$" + kN(v);
  const PANELS = {
    one: (c, M) => ["One photo on the way", kRow("It weighs", kb(M.bytes)) + kRow("The phone’s line", "20 Mbit/s") + kRow("So the bytes take", kMs(M.bytes * 8 / LINE * 1e3), M.bytes > 1e6 ? "bad" : "good") + kRow("There and back", kMs(2 * (c.cdn ? NEAR : FAR))) + kRow("Seen after", kMs(time(c, true)), time(c, true) > 1e3 ? "bad" : "good")],
    grow: (c, M) => ["The lines of the servers", kRow("Photos seen", kN(c.rps) + "/s") + kRow("Each weighs", kb(M.bytes)) + kRow("To carry", gb(M.mine), "bad") + kRow(`${c.n} servers can carry`, gb(c.n * CARD)) + kRow("Missing", gb(M.mine - c.n * CARD), "bad")],
    way: (c, M) => ["What passes our servers", kBars([["Through us", c.rps * M.bytes, gb(c.rps * M.bytes + c.rps * UP * FULL), "bad", !!c.own], ["Straight", c.rps * M.bytes * 1e-3, "only words", "good", !c.own]]) + kRow("We give", "a signed link") + kRow("Good for", "1 photo, 10 min") + kRow("Servers busy", kPct(M.busy), "good")],
    size: (c, M) => ["The same photo, three sizes", kBars([["As taken", FULL, "full"], ["For a screen", 2e5, "screen"], ["In a grid", 2e4, ""]].map(([t, b, k]) => [t, b, kb(b) + ", " + kMs(b * 8 / LINE * 1e3), b > 1e6 ? "bad" : "good", c.size === k])) + kRow("Sent in all", gb(M.all), c.size === "full" ? "bad" : "good") + kRow("Extra to store", "7%")],
    near: (c, M) => ["Where a photo comes from", kBars([["Close by", M.hit, kPct(M.hit), "good"], ["From storage", 1 - M.hit, kPct(1 - M.hit)]]) + kRow("From close by", kMs(2 * NEAR + M.bytes * 8 / LINE * 1e3), "good") + kRow("From storage", kMs(c.cdn ? 2 * NEAR + FAR + 20 + M.bytes * 8 / LINE * 1e3 : time(c, false))) + kRow("Storage asked", kN(M.gets) + "/s") + kRow("It changes", "never", "good")],
    keep: (c) => ["How many photos to keep close", kBars([0.01, 0.1, 0.3].map((k) => [kPct(k) + " of them", cover({ k }), kPct(cover({ k })) + " found", "", k === c.keep])) + kRow("Asked from storage", kN(c.rps * (1 - cover({ k: c.keep }))) + "/s")],
    down: (c, M) => ["The table is down", kRow("Photos seen", "as before", "good") + kRow("Come from", "CDN and storage") + kRow("New photos", c.wait ? "put aside" : "refused", c.wait ? "good" : "bad") + kRow("Shown", c.wait ? "when it is back" : "never", c.wait ? "warm" : "bad") + kRow("Lost", c.wait ? "nothing" : "every new post", c.wait ? "good" : "bad")],
    shelf: (c, M) => ["A year of photos: 100 PB", kBars([["All at hand", YEAR / 1e9 * HOT, usd(YEAR / 1e9 * HOT), "bad", !c.cold], ["Old ones apart", YEAR / 1e9 * (0.1 * HOT + 0.9 * COLD), usd(YEAR / 1e9 * (0.1 * HOT + 0.9 * COLD)), "good", !!c.cold]]) + kRow("Price", "a month, from the list") + kRow("Seen after a month", "few photos") + kRow("Far shelf", "at once, for a fee", "warm")],
    sum: (c, M) => ["The whole design", kRow("Photos seen", kN(c.rps) + "/s", "good") + kRow("Half seen after", kMs(M.p50), "good") + kRow("From close by", kPct(M.hit)) + kRow("Through our servers", "only words") + kRow("Storage a month", usd(M.store)) + kRow("May break", "the table", "good")]
  };
  SD_LIVE["photo-sharing"] = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    slow: 5,
    thin,
    legend: [["up", "a new photo"], ["cdc", "a photo, coming"], ["ask", "asks for it"]],
    warm: () => 900,
    cards: (c, M) => [{ k: "p50", t: "Half see it after", v: M.stuck ? NaN : M.p50, fmt: (v) => isFinite(v) ? kMs(v) : "no limit", tone: M.stuck || M.p50 > 1e3 ? "bad" : M.p50 < 300 ? "good" : "" }, { k: "rps", t: "Photos seen", v: c.rps, fmt: (v) => kN(v) + "/s", tone: "" }, { k: "all", t: "Sent", v: M.all, fmt: gb, tone: "" }, { k: "busy", t: "Our lines busy", v: M.busy, fmt: kPct, tone: M.busy >= 1 ? "bad" : M.busy > 0.8 ? "warm" : "good" }],
    diff: (a, A, b, B) => kDiff(a, A, b, B, [["rps", "Photos seen", (v) => kN(v) + "/s"], ["where", "Photos are kept", (v) => v === "disk" ? "on the servers" : "in object storage"], ["own", "Photos go", (v) => v ? "through our servers" : "straight"], ["size", "A phone gets", (v) => kb(SIZES[v])], ["cdn", "Copies close by", (v) => v ? "yes" : "no"], [(c) => c.cdn ? c.keep : null, "Kept close", kPct], ["dbdown", "The table", (v) => v ? "down" : "works"], ["wait", "New posts then", (v) => v ? "are put aside" : "are refused"], ["cold", "Old photos", (v) => v ? "on the far shelf" : "to hand"]], [["Through our servers", (M) => M.mine, gb, true], ["Sent in all", (M) => M.all, gb, true], ["Half see it after", (M) => M.stuck ? Infinity : M.p50, (v) => v === Infinity ? "no limit" : kMs(v), true], ["Storage asked", (M) => M.gets, (v) => kN(v) + "/s", true], ["Storage a month", (M) => M.store, usd, true]]),
    operate: {
      start: { rps: 2e4, where: "blob", n: 10 },
      rps: [100, 6e5],
      rate: "Photos seen",
      counts: [{ k: "n", t: "Servers", most: 12 }],
      panels: [["way", "Through us"], ["size", "Size"], ["near", "Close by"], ["keep", "How many"], ["shelf", "Storage"]],
      segs: [{ k: "own", t: "Photos go", o: [[1, "Through our servers"], [0, "Straight to and from storage"]] }, { k: "size", t: "A phone gets", o: [["full", "The photo as taken"], ["screen", "One made for its screen"]] }, { k: "cdn", t: "Copies close by", o: [[0, "No"], [1, "Yes"]] }, { k: "keep", t: "Kept close", when: (S) => S.cdn, o: [[0.01, "1%"], [0.1, "10%"], [0.3, "30%"]] }, { k: "dbdown", t: "The table", o: [[0, "Works"], [1, "Is down"]] }, { k: "wait", t: "New posts then", when: (S) => S.dbdown, o: [[0, "Are refused"], [1, "Are put aside"]] }, { k: "cold", t: "Old photos", o: [[0, "To hand"], [1, "Far shelf"]] }],
      why(c, M) {
        if (M.stuck) return `The servers must carry **${gb(M.mine)}** and their lines can carry **${gb(c.n * CARD)}**. They only pass bytes on. Let the phones fetch them from storage.`;
        if (M.fail) return "People see photos as before, because those come from storage. But nobody can post: the table does not answer, and the new photo is refused.";
        return `A photo weighs **${kb(M.bytes)}**, which takes ${kMs(M.bytes * 8 / LINE * 1e3)} on a phone's line, and the way takes the rest. Half of the people see it after **${kMs(M.p50)}**. ${c.cdn ? `**${kPct(M.hit)}** come from close by.` : "All of them come from far away."}`;
      },
      goals: [
        { text: "Show **20,000** photos a second without overloading your servers.", test: (c, M) => c.rps >= 19500 && !M.stuck && !c.own, win: "A server that only passes bytes on is a server you do not need." },
        { text: "Let half of the people see a photo in **under 200 ms**.", test: (c, M) => c.rps >= 19500 && !M.stuck && M.p50 < 200, win: "Fewer bytes and a shorter way. Both were needed." },
        { text: "Break the table and **lose no new post**.", test: (c, M) => c.dbdown && c.wait && !M.stuck && c.rps >= 19500, win: "The photo is safe in storage, and the note about it waits its turn." }
      ]
    }
  };
}
