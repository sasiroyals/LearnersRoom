import {
  SD_LIVE,
  kAt,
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
  kPopular,
  kRow,
  kStats
} from "./c.CYF6AAP6.js";
import "./c.FO75J3R7.js";
import "./c.3MQN5EK5.js";
import {
  SD_PROBLEMS
} from "./c.IAK4DNZ4.js";
import "./c.DFV54LCO.js";

// src/js/gen/design.SD_PROBLEMS.heavy.5.js
import { lrHeavy } from "lr-shell";
lrHeavy(SD_PROBLEMS, { "distributed-cache": { "walk": { "req": { "intro": "Build Redis or Memcached across many machines. Pin down the operations, size and what `available` means, then the deep questions are partitioning, eviction and failure.", "questions": [{ "q": "What operations?", "a": "get, set with a TTL, and delete. No complex data types." }, { "q": "How big are values?", "a": "Mostly under 10 KB; at most 1 MB." }, { "q": "How much data and traffic?", "a": "About 1 TB of data and over 100,000 operations a second." }, { "q": "Can we lose data?", "a": "It is a cache: losing some keys on failure is fine; the database is the truth." }, { "q": "Must replicas be exactly in sync?", "a": "No, eventual consistency is acceptable." }], "functional": ["set(key, value, ttl), get(key) and delete(key).", "Keys expire after their TTL.", "When memory is full, the least recently used keys are evicted."], "nfr": [{ "need": "Latency", "target": "About 1 ms per operation", "drives": "Everything in memory; clients go straight to the right node (no extra hop)." }, { "need": "Scale", "target": "1 TB, over 100,000 ops a second, growing", "drives": "Consistent hashing across nodes, so adding a node moves only about 1/N of keys." }, { "need": "Availability", "target": "A node failure loses little and the cache keeps serving", "drives": "Each shard has a replica; the config service promotes a replica when a primary dies." }, { "need": "Memory limits", "target": "Never run out of memory", "drives": "LRU eviction per node, using a hash map plus a doubly linked list." }, { "need": "Consistency", "target": "Replica may lag slightly", "drives": "Asynchronous replication from primary to replica." }], "out": ["Persistence to disk (snapshots), beyond a mention.", "Transactions and complex data types."], "capacity": [{ "q": "How many nodes?", "calc": "1 TB of data ÷ 64 GB usable memory per node = 16 nodes.\nWith one replica each: 32 machines.", "result": "16 primary nodes plus 16 replicas." }, { "q": "How much throughput per node?", "calc": "One node does about 100,000 simple ops a second.\n16 nodes × 100,000 = 1.6 million ops a second total.", "result": "Far more than 100,000, as long as keys are spread evenly." }, { "q": "What happens when we add a node with plain hashing?", "calc": "`node = hash(key) % N`. Going from 16 to 17 nodes changes the node for about 16/17 ≈ 94% of keys.", "result": "Nearly every key misses at once and the database is flooded. This is why we use consistent hashing." }, { "q": "And with consistent hashing?", "calc": "Only the keys between the new node and its neighbour on the ring move: about 1/17 ≈ 6%.\nWith 100 virtual positions per node, the load stays even.", "result": "About 6% of keys move instead of 94%." }, { "q": "How much memory does LRU cost?", "calc": "Per entry: hash map slot (~16 B) + two list pointers (16 B) + expiry (8 B) ≈ 40 B overhead.\nWith 1 KB average values: 4% overhead.", "result": "A few percent extra memory for O(1) eviction." }], "numbers": ["Size decides the number of nodes; even key spread decides whether throughput scales.", "Re-sharding is the hidden danger: consistent hashing keeps it gentle."] }, "entities": [{ "name": "Entry", "field": [{ "name": "key", "type": "bytes, up to 250 B", "note": "" }, { "name": "value", "type": "bytes, up to 1 MB", "note": "" }, { "name": "expires_at", "type": "timestamp, nullable", "note": "Checked lazily on read, and by a background sweeper." }, { "name": "prev, next", "type": "pointers", "note": "Position in the LRU list; moved to the front on every read." }] }, { "name": "Node", "field": [{ "name": "id", "type": "text", "note": "" }, { "name": "address", "type": "host:port", "note": "" }, { "name": "role", "type": "enum: primary, replica", "note": "" }, { "name": "ring_positions", "type": "list of 100 hashes", "note": "Virtual nodes, so each node owns many small ranges." }] }, { "name": "Ring (cluster config)", "why": "Kept in a small consistent store (etcd or ZooKeeper); every client caches it and is told when it changes.", "field": [{ "name": "positions", "type": "sorted list of (hash, node_id)", "note": "A key belongs to the first position clockwise from hash(key)." }, { "name": "version", "type": "int", "note": "Clients refresh when a node replies `moved`." }] }], "store": { "pick": "Our own in-memory nodes; etcd (or ZooKeeper) for cluster config", "why": "The cache itself is the store. The ring and node roles must be strongly consistent and rarely change, which is what etcd is for.", "code": "// LRU: O(1) get and set\nget(k):  e = map[k]; if !e or e.expired: return miss\n         list.moveToFront(e); return e.value\nset(k,v,ttl): if memory full: evict(list.back()); map.delete(...)\n              e = list.pushFront(k, v, now + ttl); map[k] = e" }, "api": [{ "method": "PUT", "path": "/{key}?ttl=300", "auth": "Internal: app servers on the private network.", "body": "<value bytes>", "returns": "204 No Content", "errors": [{ "code": "413", "when": "Value over 1 MB." }, { "code": "421", "when": "Wrong node for this key (ring changed); the client refreshes the ring and retries." }] }, { "method": "GET", "path": "/{key}", "returns": "200 OK with the value, or 404 on a miss", "response": "HTTP/1.1 200 OK\nContent-Length: 912\n\n<value bytes>", "note": "In practice this is a compact binary protocol over TCP, like Redis's RESP; HTTP is shown for clarity." }, { "method": "DELETE", "path": "/{key}", "returns": "204 No Content", "note": "Used when the database row changes, so readers do not see stale data for the whole TTL." }], "hld": [{ "title": "One node first: hash map plus LRU list", "text": ["A hash map gives constant-time lookup. A doubly linked list in recency order gives constant-time eviction. TTLs are checked on read and cleaned up by a background sweep."], "sim": "evict" }, { "title": "Spread keys with consistent hashing", "text": ["Clients hash each key onto a ring and send it to the owning node, so there is no central lookup."], "sim": "get" }, { "title": "Replicate for failures", "text": ["Each node copies writes to a replica asynchronously. When a node dies, its replica takes over its range."], "sim": "fail" }], "deep": [{ "q": "How do you decide which node holds a key?", "option": [{ "grade": "Weak", "name": "hash(key) mod N", "text": "Simple, but adding or removing a node changes N and remaps nearly every key, so the cache is suddenly almost empty." }, { "grade": "Strong", "name": "Consistent hashing with virtual nodes", "text": "Nodes own ranges of a ring; a change only moves the keys of the affected range. Placing each node at many points on the ring evens out the load.", "sim": "fail" }] }, { "q": "How do you evict and expire efficiently?", "option": [{ "grade": "Weak", "name": "Scan for the oldest key when full", "text": "Scanning millions of keys on every write is far too slow." }, { "grade": "Strong", "name": "Hash map + doubly linked list, lazy and periodic expiry", "text": "Move a key to the front on every access, evict from the tail, all constant time. Check TTLs on read and sweep a sample of keys in the background.", "sim": "evict" }] }, { "q": "What about one extremely hot key?", "option": [{ "grade": "Good", "name": "Copies on several nodes", "text": "Store the hot key under a few suffixed names on different nodes and read one at random, or keep a tiny local cache in each app server for the very hottest keys." }] }], "tradeoffs": [{ "choice": "Partitioning", "pick": "Consistent hashing with virtual nodes", "over": "hash(key) mod N", "why": "Adding or losing a node moves about 1/N of keys instead of nearly all of them. The cost: a ring to maintain and share with clients." }, { "choice": "Replication", "pick": "Asynchronous primary to replica", "over": "Synchronous", "why": "Writes stay at about 1 ms. A failover can lose the last few writes, which is acceptable for a cache." }, { "choice": "Eviction", "pick": "LRU (approximate, sampled)", "over": "Exact LRU or random", "why": "Sampling a few keys and evicting the oldest is nearly as good as exact LRU, with less memory and locking. Redis does exactly this." }], "say": { "lines": ["It is a cache, so speed and availability matter more than never losing a value; the database can always refill it.", "Each node is a hash map plus a linked list for LRU. Keys are placed with consistent hashing so a node change moves only its own keys."], "traps": ["Using `hash mod N`.", "Evicting by scanning.", "Treating the cache as the source of truth."], "follow": [{ "q": "How do clients find out the ring changed?", "a": "They watch the cluster config service, which pushes membership changes. Until they hear, a node that no longer owns a key can redirect the client." }, { "q": "How do you avoid a thundering herd when a popular key expires?", "a": "Let one request refill it while others wait briefly or get the slightly stale value, or refresh popular keys just before they expire." }], "strong": [{ "weak": "We split keys across nodes by hashing.", "strong": "Plain modulo hashing would move about 94% of keys when going from 16 to 17 nodes and flood the database. Consistent hashing with about 100 virtual nodes each moves only about 6%, and keeps load even." }, { "weak": "When a node dies we use another one.", "strong": "Each shard has an async replica. The config service (etcd) notices missed heartbeats, promotes the replica and bumps the ring version; clients get a `moved` reply and refresh." }] } }, "sim": [{ "id": "live", "title": "Distributed cache, live", "live": "distributed-cache", "intro": "A shop asks its database the same questions all day. You build the memory that stands in front of it: first one server, then many that act as one. The model places 100,000 real keys, so you see exactly what moves.", "outro": "Many small memories that act as one big one: a ring to find things, a copy for each server, and a closer place for what everybody wants. Now operate it.", "step": [{ "from": "app", "to": "n1", "msg": "One memory", "kind": "how it works", "t": "Ask the memory first", "say": "App servers need 40,000 things a second. They ask a **cache** first. What is there comes back in about a millisecond. What is missing is read from the database, and the cache keeps it for the next one.", "idea": "Memory in front, truth behind. Most questions never get past the front.", "set": { "rps": 4e4 }, "panel": "one" }, { "from": "app", "to": "n1", "msg": "It is full", "kind": "problem", "t": "One memory is too small", "say": "The shop is busy: 90,000 reads a second. One server has room for an eighth of the things. Popular ones stay and others are thrown out, but more than a third of the reads still miss. The database is asked more than it can answer.", "idea": "A cache only helps with what fits in it.", "set": { "rps": 9e4 }, "panel": "grow" }, { "from": "app", "to": "n1", "msg": "Four servers", "kind": "solution", "t": "Four memories that act as one", "say": "Each thing gets one home: take its number, divide by four, and the rest says which server. Every app server works that out by itself, so nobody has to be asked. Together the four hold half of everything.", "idea": "If everybody can calculate where a thing is, nobody has to look for it.", "set": { "n": 4 }, "panel": "room" }, { "from": "app", "to": "n1", "msg": "One more", "kind": "problem", "t": "Add one, and nearly everything moves", "say": "You add a fifth server. Now you divide by **five**, and the rest is different for four things in five. The servers are full of things nobody looks for there any more, and the database gets it all.", "idea": "A rule that depends on the number of servers breaks when that number changes.", "set": { "n": 5, "grew": 1 }, "panel": "move" }, { "from": "app", "to": "n1", "msg": "A ring", "kind": "solution", "t": "Only its own share moves", "say": "Put servers and things on a **ring**. A thing belongs to the next server along the way. A new server takes a piece from its neighbours, about a fifth, and everything else stays where it is.", "idea": "When something joins or leaves, only its own share should move.", "set": { "place": "ring" }, "panel": "move" }, { "from": "app", "to": "n1", "msg": "One dies", "kind": "problem", "t": "A fifth of the memory is gone", "say": "The day gets busy: 150,000 reads a second on five filled servers. Then one of them breaks. Its things are missing at once, and all those reads fall on the database, which gives in.", "idea": "Losing part of a cache does not lose data. It loses the shield.", "set": { "grew": 0, "rps": 15e4, "dead": 1 }, "panel": "lost" }, { "from": "app", "to": "n1", "msg": "A copy of each", "kind": "solution", "t": "Every server has a twin", "say": "Each server sends what it is told to a **copy** on another machine. If one breaks, its copy answers within seconds. The database hardly notices.", "idea": "A shield you cannot do without needs a second one behind it.", "set": { "rep": 1 }, "panel": "lost" }, { "from": "app", "to": "n1", "msg": "What it costs", "kind": "trade-off", "t": "Quick, or quite safe?", "say": "The copy is told a moment **later**, so that nobody has to wait. If a server dies, the last millisecond of changes is gone. You could wait for the copy each time, and pay with slower writes.", "idea": "For a cache you choose speed. The truth is in the database anyway.", "panel": "late" }, { "from": "app", "to": "n1", "msg": "Everybody wants it", "kind": "problem", "t": "One thing, wanted by everyone", "say": "A star shows a pair of shoes. Suddenly **30%** of 300,000 reads ask for that one thing. It lives on one server, and that server cannot answer them all. The others have time.", "idea": "Many servers help with many keys. They do not help with one.", "set": { "dead": 0, "hot": 1, "rps": 3e5 }, "panel": "hot" }, { "from": "app", "to": "n1", "msg": "Closer", "kind": "solution", "t": "Keep it where it is asked", "say": "Each app server now keeps such a thing in its own memory for a second. It asks the cache once a second instead of thousands of times. The busy server is just like the others again.", "idea": "The hottest things should be closest to those who ask.", "set": { "near": 1 }, "panel": "hot" }, { "from": "app", "to": "n1", "msg": "All together", "kind": "complete design", "t": "The complete design", "say": "Six servers on a ring share the keys, each with a copy. A new one takes only its share, a broken one is replaced by its twin, and the hottest things never leave the app servers. The database sees a fraction.", "idea": "Everybody can find everything, and nothing is needed twice.", "set": { "hot": 0, "near": 0, "n": 6 }, "panel": "sum" }] }, { "id": "get", "title": "Read a key", "intro": "The app needs `user:42`. It must find the right node without a central lookup.", "outro": "No directory was asked. The key's hash told the app exactly which node to call, so one network trip was enough.", "data": { "n2": "user:42 → {name: Ada}\nLRU: … user:42 …" }, "step": [{ "from": "app", "to": "app", "msg": "hash(user:42) → node B", "talk": "hash(user:42) lands in node B's part of the ring.", "say": "The client hashes the key onto a ring of positions. Each node owns a range of the ring, so every client works out the same owner on its own.", "ask": { "q": "How does the app know which node has user:42?", "options": ["It asks every node", "It asks a central directory", "It hashes the key and looks at the ring"], "answer": 2, "why": "Consistent hashing: the hash of the key picks the node. No extra network call is needed." } }, { "from": "app", "to": "n2", "msg": "GET user:42", "talk": "Node B, do you have user:42?", "say": "One request to the owner." }, { "from": "n2", "to": "n2", "msg": "hash map lookup; move to front", "talk": "Found it. Marking it as recently used.", "say": "A hash map finds the value in constant time. The key moves to the front of the least-recently-used list.", "data": { "n2": "user:42 → {name: Ada}\nLRU: user:42 (most recent) …" } }, { "from": "n2", "to": "app", "msg": "{name: Ada}", "talk": "Here you are.", "say": "A cache hit in well under a millisecond." }] }, { "id": "miss", "title": "Miss, then fill", "intro": "The app asks for `product:7`, which is not cached yet.", "outro": "This is cache-aside: the app checks the cache, falls back to the database, and fills the cache. The next reader gets a hit.", "step": [{ "from": "app", "to": "app", "msg": "hash(product:7) → node A", "talk": "product:7 belongs to node A.", "say": "Same ring calculation." }, { "from": "app", "to": "n1", "msg": "GET product:7", "talk": "Node A, do you have product:7?", "say": "Ask the owner." }, { "from": "n1", "to": "app", "msg": "miss", "talk": "No, never seen it.", "say": "A miss." }, { "from": "app", "to": "db", "msg": "SELECT product 7", "talk": "Database, product 7 please.", "say": "Fall back to the source of truth." }, { "from": "db", "to": "app", "msg": "row", "talk": "Here is product 7.", "say": "The slow path, once." }, { "from": "app", "to": "n1", "msg": "SET product:7 TTL 10 min", "talk": "Node A, keep this for 10 minutes.", "say": "Fill the cache with a time to live, so stale data cannot live forever.", "data": { "n1": "product:7 → {…} (10 min)" } }] }, { "id": "evict", "title": "Memory is full", "intro": "Node C's memory is full and the app wants to store something new.", "outro": "The least recently used key made room. Popular keys stay because they keep being touched.", "data": { "n3": "full: 64 GB\nLRU tail: cart:9 (3 h idle)" }, "step": [{ "from": "app", "to": "n3", "msg": "SET session:77", "talk": "Node C, store session:77 please.", "say": "A new key for node C." }, { "from": "n3", "to": "n3", "msg": "evict least recently used", "talk": "I am full. Throwing out cart:9, nobody has touched it for 3 hours.", "say": "The key at the tail of the LRU list goes. Both the hash map and the linked list update in constant time.", "data": { "n3": "session:77 stored\nevicted: cart:9" }, "ask": { "q": "Memory is full. Which key should go?", "options": ["The oldest key ever written", "The key nobody has used for longest", "A random key"], "answer": 1, "why": "LRU keeps whatever is being used. A key written long ago but read every second should stay." } }, { "from": "n3", "to": "app", "msg": "OK", "talk": "Stored.", "say": "The write succeeds." }] }, { "id": "fail", "title": "A node dies", "intro": "Node B's machine fails. Its keys must not all become misses at once, and the rest of the ring should not be reshuffled.", "outro": "Only node B's slice moved, and it moved to a replica that already had the data. With plain `hash mod N`, almost every key in the whole cluster would have moved.", "data": { "r2": "copy of B: user:42 …" }, "step": [{ "from": "config", "to": "app", "msg": "B is down; replica promoted", "down": ["n2"], "talk": "Node B stopped answering. Its replica takes over B's range.", "say": "The cluster config notices missed heartbeats, promotes the replica, and tells every client." }, { "from": "app", "to": "app", "msg": "ring: B's range → replica", "talk": "Updating my ring. Only B's keys move.", "say": "With consistent hashing, only the failed node's range changes owner. Keys on A and C stay where they are.", "ask": { "q": "With 3 nodes, about how many keys change node when B fails?", "options": ["About one third (B's keys)", "Almost all of them"], "answer": 0, "why": "That is the point of consistent hashing. With `hash mod N`, changing N from 3 to 2 would move most keys and empty the cache." } }, { "from": "app", "to": "r2", "msg": "GET user:42", "talk": "Replica, do you have user:42?", "say": "The app now asks the promoted replica." }, { "from": "r2", "to": "app", "msg": "{name: Ada}", "talk": "Yes, I copied it from B.", "say": "Still a hit, because the replica had the data." }] }], "arch": { "solves": "Each cache node is a hash map with an LRU list for eviction and TTLs for expiry; **consistent hashing** spreads keys across nodes, and replicas take over when a node dies. Gets and sets stay around a millisecond as the cluster grows.", "takeaways": ["Inside one node: a **hash map for lookups plus a linked list for LRU eviction**, both O(1).", "Across nodes: **consistent hashing** so adding a node moves few keys.", "Replicate for availability, and say the trade-off: asynchronous copies can lose the last few writes.", "Name the hot-key problem and a fix for it."], "risk": [{ "node": "n2", "kind": "bottleneck", "what": "One extremely hot key sends most of the traffic to a single node.", "then": "Replicate hot keys to several nodes and read from any of them, or keep a tiny local cache of the hottest keys in the app." }, { "node": "app", "kind": "bottleneck", "what": "Adding or removing a node could move most keys and cause a flood of misses.", "then": "**Consistent hashing with virtual nodes** moves only about 1/N of the keys when the cluster changes." }, { "node": "n2", "kind": "failure", "what": "A cache node dies.", "then": "Its replica is promoted using the cluster config, and the app's next lookup goes to the new primary; a few writes since the last copy may be lost." }, { "node": "db", "kind": "failure", "what": "After a failure, many misses hit the database at once (a stampede).", "then": "Let only one request refill each missing key while the others wait or get a slightly stale value." }] }, "play": { "intro": "You run a cache cluster. App servers hash each key to one of three nodes; node B holds a few very popular keys, so it gets more than its share, and its replica can take some reads. Misses fall through to the database. Push the traffic and find the hot node.", "rps": 5e4, "flow": [{ "name": "Get a key on node A", "share": 0.25, "path": ["app", "n1"] }, { "name": "Get a key on node B (has hot keys)", "share": 0.35, "path": ["app", "n2"] }, { "name": "Read node B's replica", "share": 0.1, "path": ["app", "r2"] }, { "name": "Get a key on node C", "share": 0.25, "path": ["app", "n3"] }, { "name": "Miss: read the database", "share": 0.05, "path": ["app", "db"] }], "node": [{ "id": "n1", "n": 1, "cap": 6e4, "ms": 1 }, { "id": "n2", "n": 1, "cap": 6e4, "ms": 1 }, { "id": "r2", "n": 1, "cap": 6e4, "ms": 1 }, { "id": "n3", "n": 1, "cap": 6e4, "ms": 1 }, { "id": "db", "n": 2, "cap": 5e3, "ms": 5 }], "goal": [{ "text": "Serve **150,000** operations a second with p95 under **60 ms**.", "rps": 15e4, "p95": 60, "err": 1, "win": "Notice node B needed help first: one hot key can overload one node however many nodes you have." }, { "text": "Push **node B** past 100%.", "overload": "n2", "hold": 2, "win": "Fixes for a hot key: more replicas of that shard for reads, a small local cache in each app server, or splitting the key." }, { "text": "At **120,000** a second, **kill a server** and keep errors under **1%**.", "rps": 12e4, "killed": true, "err": 1, "win": "When a node dies its keys move to the next node on the hash ring; only about 1/N of keys miss, not all of them." }, { "text": "Serve **180,000** a second with under **1%** errors for under **$4,000** a month.", "rps": 18e4, "err": 1, "cost": 4e3 }] } } });

// src/js/14-distributed-cache.js
{
  let run = function(c, n, seed, keep = true) {
    const L = load(c), z = keep ? thin(c) : 1, W = 4;
    let S, db;
    const tot = L.share.reduce((a, b) => a + b, 0) || 1, cap = c.dead && !c.rep ? c.n - 1 : c.n;
    return kPlay({
      n,
      rate: c.rps / z,
      seed,
      keep,
      look: 9,
      setup(s) {
        S = Array.from({ length: c.n }, (_, i) => s.st("n" + i, W));
        db = s.st("db", DB * DBMS / 1e3);
      },
      *make(r, s) {
        const hot = c.hot && s.R() < HOT;
        if (hot && c.near) {
          yield 0.1;
          r.hit = 1;
          return;
        }
        let i = 0;
        if (!hot) {
          let u = s.R() * (c.n === 1 ? 1 : 1);
          const T = L.share.map((v, j) => v - (j === 0 && c.hot && !c.near ? c.rps * HOT : 0)), A = T.reduce((a, b) => a + b, 0);
          u *= A;
          while (i < T.length - 1 && (u -= T[i]) > 0) i++;
        }
        const lost = c.dead && !c.rep && !hot && s.R() < 1 - tot / c.rps;
        if (lost) {
          i = c.n - 1;
        }
        yield ["go", "a", "n" + i, HOP, "ask"];
        const found = !lost && (hot || s.R() < L.found / (1 - (c.dead && !c.rep ? 1 - tot / c.rps : 0)));
        if (lost) {
          yield ["back", "a", "n" + i, HOP, "fail"];
        } else {
          yield ["in", S[i], s.exp(W * 1e3 / NODE) * z, "a", "ask"];
          yield ["back", "a", "n" + i, HOP, found ? "res" : "ask"];
        }
        if (found) {
          r.hit = 1;
          return;
        }
        yield ["go", "a", "db", WAY, "up"];
        yield ["in", db, s.exp(DBMS) * (keep ? z : 1), "a", "up"];
        yield ["back", "a", "db", WAY];
      }
    });
  }, scene = function(c, tight) {
    const N = [kPart("a", "app", "App servers", 0, 0, { n: 4 })], E = [];
    if (c.off) return { nodes: N, edges: E };
    const M = solve(c), few = c.n <= 4;
    const row = Math.min(c.n, few ? 4 : 4);
    for (let i = 0; i < c.n; i++) {
      const two = c.n > 4, m = two ? Math.ceil(c.n / 2) : c.n, b = two && i >= m ? 1 : 0, k = b ? i - m : i, w = b ? c.n - m : m;
      const v = M.share[i] / NODE, off = c.dead && i === c.n - 1, o = off ? c.rep ? { state: "warm", tag: "Copy took over" } : { state: "dead", down: 1, tag: "Down" } : c.grew && i === c.n - 1 ? { state: "warm", tag: "New, empty" } : Object.assign(kLoad(v), few && c.n < 3 || v >= 0.9 ? {} : { tag: "" });
      N.push(kPart("n" + i, "cache", c.n === 1 ? "Cache" : "Cache " + String.fromCharCode(65 + i), ...kAt(4 + b * 3.3 + (k - (w - 1) / 2) * -0.5, (k - (w - 1) / 2) * 1.75 + (two ? b * 0.2 : 0)), Object.assign({ n: c.rep ? 2 : 1, small: c.n > 2 ? 1 : 0 }, o)));
      E.push(["a", "n" + i]);
    }
    N.push(kPart("db", "sql", "Database", ...kAt(-3.4, 0), kLoad(M.db)));
    E.push(["a", "db"]);
    return { nodes: N, edges: E };
  };
  const KEYS = 1e5, ROOM = 12500, NODE = 1e5, DB = 3e4, HOP = 0.5, DBMS = 5, WAY = 1, pop = kPopular(KEYS, 0.8), POINTS = 200, HOT = 0.3;
  const base = { rps: 4e4, n: 1, place: "mod", grew: 0, dead: 0, rep: 0, hot: 0, near: 0 };
  const mix = (v) => {
    v = Math.imul(v ^ v >>> 16, 73244475);
    v = Math.imul(v ^ v >>> 16, 73244475);
    return (v ^ v >>> 16) >>> 0;
  };
  const ring = kKeep(({ n }) => {
    const P = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < POINTS; j++) P.push([mix(i * 7919 + j * 104729 + 17), i]);
    return P.sort((a, b) => a[0] - b[0]);
  });
  const home = (k, n, place) => {
    const h = mix(k + 1);
    if (place === "mod") return h % n;
    const P = ring({ n });
    let lo = 0, hi = P.length;
    while (lo < hi) {
      const m = lo + hi >> 1;
      if (P[m][0] < h) lo = m + 1;
      else hi = m;
    }
    return P[lo % P.length][1];
  };
  const count = kKeep((c) => {
    const share = new Float64Array(c.n), used = new Uint32Array(c.n);
    let hit = 0, moved = 0;
    for (let k = 0; k < KEYS; k++) {
      const s = home(k, c.n, c.place), p = pop.p(k);
      if (c.grew && home(k, c.n - 1, c.place) !== s) {
        moved++;
        share[s] += p;
        continue;
      }
      if (c.dead && s === c.n - 1 && !c.rep) {
        continue;
      }
      if (used[s]++ < ROOM) hit += p;
      share[s] += p;
    }
    return { share: [...share], hit, moved: moved / KEYS, kept: used.reduce((s, v) => s + Math.min(ROOM, v), 0) / KEYS };
  });
  const load = (c) => {
    const K = count({ n: c.n, place: c.place, grew: c.grew, dead: c.dead, rep: c.rep }), hot = c.hot ? HOT : 0, onNode = c.near ? 0 : hot, all = c.rps * (1 - hot), top = Math.max(...K.share), big = all * top + c.rps * onNode;
    return { hit: K.hit * (1 - hot) + hot, found: K.hit, moved: K.moved, kept: K.kept, share: K.share.map((v, i) => all * v + (i === 0 ? c.rps * onNode : 0)), big: Math.max(all * top, all * K.share[0] + c.rps * onNode) / NODE, ask: all * (1 - K.hit), db: all * (1 - K.hit) / DB };
  };
  const thin = (c) => Math.max(1, Math.round(c.rps / 2500));
  const solve = kKeep((c) => {
    const L = load(c), busy = Math.max(L.big, L.db), at = L.big >= 1 ? "n" : "db", o = Object.assign(L, { busy, at });
    if (busy >= 1) return Object.assign(o, { stuck: true, out: at === "n" ? NODE : DB, come: at === "n" ? L.big * NODE : L.ask, bad: 0 });
    return Object.assign(kStats(run(c, 24e3, 7, false), c.rps), o);
  });
  const like = (c, o) => solve(Object.assign({}, c, o)), us = (v) => v < 1 ? v.toFixed(2) + " ms" : kMs(v);
  const PANELS = {
    one: (c, M) => ["One read", kRow("Found in memory", "about 1 ms", "good") + kRow("Read from the database", "≈ " + (DBMS + 2 + 1) + " ms") + kRow("All the data", kN(KEYS) + " things") + kRow("One server holds", kN(ROOM)) + kRow("Found", kPct(M.hit), M.hit > 0.8 ? "good" : "bad")],
    grow: (c, M) => [M.at === "n" ? "The busiest cache, if it stays like this" : "The database, if it stays like this", kGrow(M.come, M.out)],
    room: (c, M) => ["More servers, more memory", kBars([1, 2, 4, 8].map((n) => {
      const v = count({ n, place: "ring", grew: 0, dead: 0, rep: 0 }).hit;
      return [`${n} server${n > 1 ? "s" : ""}`, v, kPct(v) + " found", "", n === c.n];
    })) + kRow("Database asked", kN(M.ask) + "/s", M.db >= 1 ? "bad" : "good") + kRow("It can answer", kN(DB) + "/s")],
    move: (c, M) => ["Things that now live elsewhere", kBars([["Divide by count", "mod"], ["Places on a ring", "ring"]].map(([t, place]) => {
      const v = count({ n: c.n, place, grew: 1, dead: 0, rep: 0 }).moved;
      return [t, v, kPct(v), place === "mod" ? "bad" : "good", c.place === place];
    })) + kRow("Found right now", kPct(M.hit), M.hit > 0.6 ? "good" : "bad") + kRow("Database asked", kN(M.ask) + "/s", M.db >= 1 ? "bad" : "good")],
    lost: (c, M) => ["One server is gone", kRow("Found before", kPct(like(c, { dead: 0 }).hit)) + kRow("Found now", kPct(M.hit), c.rep ? "good" : "bad") + kRow("Database asked", kN(M.ask) + "/s", M.db >= 1 ? "bad" : "good") + kRow("It can answer", kN(DB) + "/s") + kRow("Copies", c.rep ? "one of each server" : "none", c.rep ? "good" : "bad")],
    hot: (c, M) => ["How busy each server is", kBars(M.share.map((v, i) => ["Cache " + String.fromCharCode(65 + i), v / NODE, kPct(v / NODE), v >= NODE ? "bad" : ""]))],
    late: (c, M) => ["What a copy costs", kRow("Memory", "twice as much", "warm") + kRow("Writes", "sent to both") + kRow("Copy is behind by", "≈ 1 ms") + kRow("If one dies", "1 ms is lost", "warm") + kRow("If writes wait", "half as many") + kRow("The truth is", "in the database", "good")],
    sum: (c, M) => ["The whole design", kRow("Reads", kN(c.rps) + "/s", "good") + kRow("Found", kPct(M.hit), "good") + kRow("Database asked", kN(M.ask) + "/s") + kRow("Busiest server", kPct(M.big)) + kRow("Half answered in", us(M.p50)) + kRow("One may die", "its copy takes over", "good")]
  };
  SD_LIVE["distributed-cache"] = {
    base,
    solve,
    run,
    scene,
    dots: kDots,
    panels: PANELS,
    slow: 200,
    thin,
    legend: [["ask", "asks a cache"], ["up", "asks the database"]],
    warm: () => 20,
    cards: (c, M) => [{ k: "p50", t: "Half answered in", v: M.stuck ? NaN : M.p50, fmt: (v) => isFinite(v) ? us(v) : "no limit", tone: M.stuck ? "bad" : "" }, { k: "hit", t: "Found", v: M.hit, fmt: kPct, tone: M.hit > 0.8 ? "good" : M.db >= 1 ? "bad" : "warm" }, { k: "big", t: "Busiest cache", v: M.big, fmt: kPct, tone: M.big >= 1 ? "bad" : M.big > 0.8 ? "warm" : "good" }, { k: "db", t: "Database busy", v: M.db, fmt: kPct, tone: M.db >= 1 ? "bad" : M.db > 0.8 ? "warm" : "good" }],
    diff: (a, A, b, B) => kDiff(
      a,
      A,
      b,
      B,
      [["rps", "Reads", (v) => kN(v) + "/s"], ["n", "Cache servers"], ["place", "A key’s server", (v) => v === "mod" ? "number divided by count" : "its place on a ring"], ["grew", "New server", (v) => v ? "just joined, empty" : "filled up"], ["dead", "Broken servers", (v) => v || "none"], ["rep", "Copies", (v) => v ? "one of each" : "none"], ["hot", "One thing everybody wants", (v) => v ? kPct(HOT) + " of reads" : "no"], ["near", "App servers keep it", (v) => v ? "for a second" : "no"]],
      [["Found", (M) => M.hit, kPct], ["Database busy", (M) => M.db, kPct, true], ["Busiest cache", (M) => M.big, kPct, true], kP99]
    ),
    operate: {
      start: { rps: 15e4, n: 4, place: "mod" },
      rps: [1e4, 4e5],
      rate: "Reads",
      counts: [{ k: "n", t: "Cache servers", most: 8, least: 2 }],
      panels: [["hot", "Servers"], ["room", "Memory"], ["move", "Joining"], ["lost", "Losing one"]],
      segs: [{ k: "place", t: "A key’s server is", o: [["mod", "Divide by count"], ["ring", "Place on a ring"]] }, { k: "grew", t: "The newest server", o: [[0, "Is filled"], [1, "Has just joined"]] }, { k: "dead", t: "One server", o: [[0, "Works"], [1, "Is broken"]] }, { k: "rep", t: "Copies", o: [[0, "None"], [1, "One of each"]] }, { k: "hot", t: "One thing everybody wants", o: [[0, "No"], [1, "Yes"]] }, { k: "near", t: "App servers keep it", when: (S) => S.hot, o: [[0, "No"], [1, "For a second"]] }],
      why(c, M) {
        if (M.at === "n" && M.stuck) return `The busiest server is asked **${kN(M.come)}** times a second and can answer **${kN(NODE)}**. ${c.hot && !c.near ? "One key lives on one server, however many servers there are. Keep that key closer to those who ask." : "Add servers to share the reads."}`;
        const db = `The database is asked **${kN(M.ask)}** times a second and can answer **${kN(DB)}**.`;
        if (c.grew) return `A server joined, and **${kPct(M.moved)}** of all things now belong somewhere else, where nobody has them yet. ${db}`;
        if (c.dead) return c.rep ? `The broken server's copy answers in its place. ${db}` : `Everything on the broken server is missing, so its reads fall on the database. ${db}`;
        return `${c.n} servers hold **${kPct(M.kept)}** of all things, and the popular ones among them answer **${kPct(M.hit)}** of the reads. ${db}`;
      },
      goals: [
        { text: "Let a server **join** without drowning the database.", test: (c, M) => c.grew && !M.stuck && c.rps >= 14e4, win: "On a ring a new server only takes its own share of the keys. The rest stay where they are." },
        { text: "**Lose** a server and keep the database under **80%** busy.", test: (c, M) => c.dead && !M.stuck && M.db < 0.8 && c.rps >= 14e4, win: "The copy had the same things in memory." },
        { text: "Serve **300,000** reads a second while **everybody wants the same thing**.", test: (c, M) => c.hot && c.rps >= 295e3 && !M.stuck, win: "For one hot key, the best server is the one that asks for it." }
      ]
    }
  };
}
