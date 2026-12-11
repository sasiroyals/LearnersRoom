/* 15z-ops-data.js: Operate it scenarios for rate limiting and the Data chapters (Bloom filters, consistent hashing,
   picking databases, geospatial search, indexes, object storage, resharding, search, transactions, unique IDs).
   Each runs on the chapter's own lab through 15y-oplab.js; goals read the lab's state and model. */
import { OPLAB, opN0 as n0, opMs as ms } from './15y-oplab.js';


/* ---------- Rate limiting ---------- */
OPLAB['rate-limiting'] = {
  lab: 'rate', scene: 'The public API launched on Monday; on Tuesday a scraper found it',
  start(S){ S.who = 'steady'; },
  beats: {
    problem: {h: 'One client, everyone\'s outage', body: [
      'The new public API can serve **100 requests a second** in total. Normal users send about 5 a second each. On Tuesday a scraper started sending **200 a second** and every user saw timeouts.',
      'Our own mobile app also syncs in **bursts of 30** every 10 seconds. Design a limit that stops the scraper without breaking the app.']},
    observe: {h: 'Let the scraper in', body: ['Switch the caller to the **scraper bot** with no limit and watch the API load.'],
      goalText: 'With no limit, see the scraper push the API past what it can serve.',
      goal: (S, M)=> S.who==='bot' && S.algo==='none' && M.overNow, won: 'Two hundred a second against a capacity of 100: everyone is slowed down, not just the scraper.'},
    experiment: {h: 'A simple limit', body: ['Add the **fixed window** limit of 10 a second and watch what the scraper gets.'],
      goalText: 'Let at most 50 a second of the scraper through and reject more than 70%.',
      goal: (S, M)=> S.who==='bot' && S.algo!=='none' && S.hist.length >= 2 && M.okRate <= 50 && M.share > .7, won: 'The scraper gets 429 Too Many Requests and the API stays healthy for everyone else.'},
    concept: {h: 'Limits that allow bursts', body: ['A rate limit counts requests per client and rejects the excess with **429**. The algorithm decides how it treats bursts.'],
      list: ['Fixed window: N per second; simple, but harsh on bursts and lets 2N through at a window edge.', 'Token bucket: tokens refill at a steady rate; the bucket size is the burst you allow.', 'Sliding window: smoother counting, more memory.', 'Limit per API key or user, and return Retry-After so good clients back off.']},
    why: {h: 'Why the bucket fits our app', body: ['The app averages 3 requests a second but sends 30 at once. A bucket that refills 10 a second and holds 30 or more lets the burst through after a quiet spell, while the average stays capped at the refill rate.'],
      live: (S, M)=> `<p>Now: <b>${S.who==='bot' ? 'scraper' : S.who==='burst' ? 'syncing app' : 'normal user'}</b> with <b>${S.algo==='bucket' ? `a bucket of ${S.size}, +${S.refill}/s` : S.algo==='fixed' ? 'a fixed 10/s' : 'no limit'}</b>: ${n0(M.okRate)} a second through, ${Math.round(M.share*100)}% rejected.</p>`},
    challenge: {h: 'Keep the scraper out, let the app sync', body: ['Switch to the **syncing app** and set a token bucket with a refill of at most **10 a second** that lets a **whole burst of 30** through.'],
      goalText: 'Token bucket, refill 10 a second or less, bucket of 30 or more, the latest burst of 30 fully let through.',
      goal: S=> S.who==='burst' && S.algo==='bucket' && S.refill <= 10 && S.size >= 30 && S.lastBurst===true, won: 'Bursts allowed, average still capped: the scraper would get at most 10 a second.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'Which status code tells a client it is being rate limited?', o: ['403', '429', '503'], a: 1},
      {q: 'In a token bucket, what sets the long-run average a client may send?', o: ['The bucket size', 'The refill rate', 'The number of servers'], a: 1},
      {q: 'Why is a fixed window harsh on our syncing app?', o: ['It counts bytes, not requests', 'It rejects most of a burst even though the app\'s average is low', 'It needs a database'], a: 1}]},
    takeaway: {h: 'Takeaway', body: ['Limit per client, size the refill to the average you allow and the bucket to the burst you accept, and answer the excess with 429 and Retry-After.'],
      say: 'I would put a token bucket per API key at the gateway, refill at the allowed average, bucket sized for legitimate bursts, stored in Redis so all gateway nodes share the counts, and return 429 with Retry-After.'},
  },
  via: {observe: [['seg', 'who', 'bot'], ['wait', 1500]], experiment: [['seg', 'algo', 'fixed'], ['wait', 1500]], challenge: [['seg', 'who', 'burst'], ['seg', 'algo', 'bucket'], ['seg', 'size', 100], ['wait', 9000]]},
};

/* ---------- Bloom filters ---------- */
OPLAB['bloom-filters'] = {
  lab: 'bloom', scene: 'A web crawler keeps re-downloading pages it has already seen',
  start(){},
  beats: {
    problem: {h: 'Seen it before?', body: [
      'Our crawler checks every new link against the set of URLs it has already fetched. That set no longer fits in memory, so each check is a database lookup, and the crawler spends most of its time asking "have I seen this?".',
      'A **Bloom filter** answers in memory with a few bits per URL. It can wrongly say "probably seen" (a false positive, so we skip a new page), but never misses one it was given. Size it so we skip fewer than 1% of new pages.']},
    observe: {h: 'The crawl triples', body: ['The filter was sized for 40 URLs. Put **120** URLs into the same **512 bits** and measure the false positives.'],
      goalText: 'With 120 URLs in 512 bits, see more than 10% false positives.',
      goal: (S, M)=> S.n===120 && S.m===512 && M.fp > 100, won: 'The same bits, three times the URLs: most bits are set, so new URLs often look seen.'},
    experiment: {h: 'More hashes?', body: ['Someone suggests **10 hashes** instead of 3 to be "more precise". Try it on the same 512 bits and 120 URLs.'],
      goalText: 'Show that 10 hashes gives more false positives than 3 with 512 bits and 120 URLs.',
      goal: (S, M)=> S.m===512 && S.n===120 && S.k===10 && M.fp3!==null && M.fp > M.fp3, won: 'Each hash sets more bits; in a crowded filter that makes collisions worse, not better.'},
    concept: {h: 'Bits, hashes and the formula', body: ['Each URL sets k bits chosen by k hashes. A check says "probably seen" only if all k bits are set. The false positive rate is about (1 − e^(−k·n/m))^k.'],
      list: ['More bits per item (m/n) is what lowers false positives.', 'The best number of hashes is about (m/n) × ln 2.', 'About 10 bits per item with 7 hashes gives about 1%.', 'No false negatives: an added item always checks as seen.', 'You cannot delete from a plain Bloom filter.']},
    why: {h: 'Why it saves the crawler', body: ['A "definitely not seen" answer, which is most answers, costs a few bit reads in memory. Only "probably seen" may need the database, and a 1% error means we skip 1 page in 100 at worst.'],
      live: (S, M)=> `<p>Now: <b>${S.m}</b> bits for <b>${S.n}</b> URLs (${(S.m/S.n).toFixed(1)} bits each), <b>${S.k}</b> hashes; measured <b>${M.fp}</b> false positives in 1,000; best k for this size: <b>${M.best}</b>.</p>`},
    challenge: {h: 'Under 1% on a memory budget', body: ['Hold **120** URLs with fewer than **1%** false positives, measured, using at most **2,048 bits**.'],
      goalText: '120 URLs, at most 2,048 bits, under 10 false positives in 1,000.',
      goal: (S, M)=> S.n===120 && S.m <= 2048 && M.fp < 10, won: 'About 17 bits per URL with a sensible k: measured well under 1%.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'A Bloom filter says "not seen". How sure is that?', o: ['Certain', 'Probably', '50/50'], a: 0},
      {q: 'What mainly lowers the false positive rate?', o: ['More bits per item', 'Faster hashes', 'Fewer items checked'], a: 0},
      {q: 'Why can more hashes make things worse?', o: ['Hashes are slow', 'Each item sets more bits, so a crowded filter fills up faster', 'They cause false negatives'], a: 1}]},
    takeaway: {h: 'Takeaway', body: ['Size a Bloom filter from the number of items and the error you accept: bits per item first, then k ≈ (m/n) ln 2.'],
      say: 'I put a Bloom filter in front of the seen-URL store, sized at about 10 bits per URL with 7 hashes for 1% false positives, so most checks never touch the database.'},
  },
  via: {observe: [['seg', 'n', 120]], experiment: [['seg', 'k', 10]], challenge: [['seg', 'm', 2048], ['seg', 'k', 6]]},
};

/* ---------- Consistent hashing ---------- */
OPLAB['consistent-hashing'] = {
  lab: 'ring', scene: 'Adding one cache server at peak took the database down',
  start(){},
  beats: {
    problem: {h: 'The fifth cache server', body: [
      'Four cache servers hold 2,000 hot keys, placed with **hash(key) mod 4**. Last Friday, at peak, ops added a fifth server to get more memory. Within a minute the database was at 100% and the site went down.',
      'Find out why one more cache server caused a flood of misses, and change the placement so the next change is calm.']},
    observe: {h: 'Replay Friday', body: ['With **mod N**, add a server and count the keys that land somewhere new. Each moved key is a cache miss that goes to the database.'],
      goalText: 'With mod N, add a server and see more than 60% of keys move.',
      goal: S=> S.method==='mod' && S.last==='add' && S.moved > .6, won: 'Changing N reshuffles almost everything: 4 of every 5 keys moved, so 80% of reads missed at once.'},
    experiment: {h: 'Put the servers on a ring', body: ['Switch to the **consistent hashing ring** and add a server again.'],
      goalText: 'On the ring, add a server and move under 35% of keys.',
      goal: S=> S.method==='ring' && S.last==='add' && S.moved < .35, won: 'Only the keys the new server takes over move, about 1 in N.'},
    concept: {h: 'The ring', body: ['Servers and keys are hashed onto the same circle; each key belongs to the next server clockwise. Adding or removing a server only moves the keys next to it.'],
      list: ['mod N moves about (N−1)/N of keys when N changes.', 'A ring moves about 1/N of keys.', 'Virtual nodes: each server gets many points on the ring, which evens out the load.', 'Used by DynamoDB, Cassandra, memcached clients and many load balancers.']},
    why: {h: 'Why the database fell over', body: ['The cache shields the database from most reads. When 80% of keys move, 80% of reads miss at once and all go to the database, which was sized for the 5% that normally miss.'],
      live: (S, M)=> `<p>Now: <b>${S.method==='ring' ? `ring, ${S.vn} point${S.vn===1 ? '' : 's'} per server` : 'mod N'}</b>, ${S.srv.length} servers, last change moved <b>${S.moved==null ? '–' : Math.round(S.moved*100)+'%'}</b>, busiest server <b>${M.ratio.toFixed(2)}×</b> the average.</p>`},
    challenge: {h: 'A server dies, calmly', body: ['On the ring, **remove** a server (as if it failed) moving under **35%** of keys, with the busiest remaining server under **1.25×** the average load.'],
      goalText: 'Ring: remove a server, under 35% of keys move, busiest under 1.25× average.',
      goal: (S, M)=> S.method==='ring' && S.last==='remove' && S.moved < .35 && M.ratio < 1.25, won: 'Many virtual nodes per server spread the dead server\'s keys evenly over the survivors.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'Going from 4 to 5 servers with hash mod N, about what share of keys move?', o: ['20%', '80%', '0%'], a: 1},
      {q: 'On a consistent hashing ring with N servers, adding one moves about?', o: ['1/N of keys', 'Half of keys', 'All keys'], a: 0},
      {q: 'What are virtual nodes for?', o: ['Encryption', 'Spreading load evenly by giving each server many points on the ring', 'Backups'], a: 1}]},
    takeaway: {h: 'Takeaway', body: ['Place keys with consistent hashing and virtual nodes, so adding or losing a server moves only its share of keys.'],
      say: 'For a cache cluster I use consistent hashing with about 100 virtual nodes per server, so adding or losing a node moves roughly 1/N of keys and load stays even.'},
  },
  via: {observe: [['act', 'add']], experiment: [['seg', 'method', 'ring'], ['act', 'add']], challenge: [['seg', 'vn', 100], ['act', 'remove']]},
};

/* ---------- Picking databases ---------- */
OPLAB.databases = {
  lab: 'dbpick', scene: 'A delivery startup put everything in one document database',
  start(S){ S.pick = {bank: 'doc', sessions: 'doc', catalog: 'doc', social: 'doc', metrics: 'doc', chat: 'doc'}; S.sc = 'bank'; S.db = 'doc'; },
  beats: {
    problem: {h: 'One database for everything', body: [
      'To move fast, the startup stored all its data in one document database. Now finance found a payout that left one account and never arrived in the other, the friend-suggestion job takes hours, and server metrics fill the disks.',
      'Go through the six kinds of data and give each a store built for what it must do. Only **catalog** is in a natural home right now.']},
    observe: {h: 'Money first', body: ['Bank transfers are selected. Look at the needs (all-or-nothing changes across rows, reports with joins), then move them to the store built for that.'],
      goalText: 'Give bank transfers a strong home.',
      goal: (S, M)=> S.pick.bank==='sql' && M.strong >= 2, won: 'Transactions across rows and joins for reports: that is what relational databases are built for.'},
    experiment: {h: 'Metrics at 10,000 writes a second', body: ['Pick **server metrics** and try a store built for time: huge write volume, reads by time range, and roll-ups per hour and day.'],
      goalText: 'Give server metrics a strong home.',
      goal: S=> S.pick.metrics==='ts', won: 'Time-series stores compress by time, roll up automatically and drop old data on a schedule.'},
    concept: {h: 'Match the store to the access pattern', body: ['Pick a database by what the data must do: the questions you ask, how much you write, and what must never go wrong.'],
      list: ['Relational: transactions and joins; the safe default.', 'Key-value: fastest reads by key, expiry built in (sessions, caches).', 'Document: whole objects with different fields read by ID (catalogs).', 'Wide-column: huge write volume, read by partition and time (chat, feeds).', 'Graph: many hops of relationships (friends of friends).', 'Time-series: metrics, roll-ups, retention.']},
    why: {h: 'Why one store fought us', body: ['A document store has no multi-row transactions by default, cannot follow many hops quickly, and keeps every metric point forever unless told otherwise. Each weakness showed up as one of the three incidents.'],
      live: (S, M)=> `<p>Strong homes so far: <b>${M.strong} of 6</b>. Selected: <b>${S.sc}</b> in <b>${S.db || 'nothing yet'}</b>${M.fit >= 0 ? `, fit ${M.fit===2 ? 'strong' : M.fit===1 ? 'workable' : 'poor'}` : ''}.</p>`},
    challenge: {h: 'A home for everything', body: ['Find a strong home for **all six** kinds of data. Expect several stores: that is normal for a product this size, as long as each one earns its place.'],
      goalText: 'All six kinds of data in a store built for them.',
      goal: (S, M)=> M.strong===6, won: 'Six needs, six fits. In a real design you would also weigh how many systems your team can run well.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'Login sessions: 50,000 checks a second by ID, expire after 30 idle minutes. Best fit?', o: ['Graph', 'Key-value with TTL', 'Time-series'], a: 1},
      {q: 'Which needs multi-row transactions most?', o: ['Bank transfers', 'Server metrics', 'Product catalog'], a: 0},
      {q: '"Latest 50 messages in this chat" at 10 billion messages a day fits?', o: ['Wide-column partitioned by chat, sorted by time', 'One relational table without partitions', 'A graph'], a: 0}]},
    takeaway: {h: 'Takeaway', body: ['Choose stores by access pattern and guarantees. Start with relational, add a specialised store when a need clearly outgrows it.'],
      say: 'Payments go in PostgreSQL for transactions, sessions in Redis with TTL, the catalog in a document store, messages in Cassandra keyed by chat and time, metrics in a time-series DB, and the social graph in a graph store if hops matter.'},
  },
  via: {observe: [['seg', 'db', 'sql']], experiment: [['seg', 'sc', 'metrics'], ['seg', 'db', 'ts']], challenge: [['seg', 'sc', 'sessions'], ['seg', 'db', 'kv'], ['seg', 'sc', 'social'], ['seg', 'db', 'graph'], ['seg', 'sc', 'chat'], ['seg', 'db', 'wide']]},
};

/* ---------- Geospatial ---------- */
OPLAB.geospatial = {
  lab: 'geo', scene: 'Downtown searches for nearby drivers are slow, and riders by the airport see none',
  start(S){ S.how = 'scan'; },
  beats: {
    problem: {h: 'Measuring 2,000 drivers per search', body: [
      'Every time a rider opens the app downtown, the server measures the distance to **all 2,000 online drivers**. At 5,000 searches a second that is 10 million distance calculations a second.',
      'Ops wants searches to touch a small share of drivers. Product also wants a **2 km** search for airport pickups. Use geohash cells and keep every nearby driver.']},
    observe: {h: 'Only the rider\'s cell', body: ['Switch to **only the rider\'s cell**: drivers are grouped by geohash, and the search looks in one cell.'],
      goalText: 'Search only the rider\'s cell and see nearby drivers missed.',
      goal: (S, M)=> S.how==='one' && M.missed.length > 0, won: 'Much less work, but drivers just across the cell border are invisible.'},
    experiment: {h: 'The cell and its neighbours', body: ['Search the rider\'s cell **and its 8 neighbours**.'],
      goalText: 'Downtown, 500 m: find every driver while measuring under 10% of them.',
      goal: (S, M)=> S.how==='nine' && S.radius===0.5 && S.density==='downtown' && !M.missed.length && M.checked.length < .1*M.all.length, won: 'Nine cells always cover a circle no wider than a cell, wherever the rider stands.'},
    concept: {h: 'Cells instead of distances', body: ['A geohash turns a location into a string; nearby places share a prefix. Index drivers by cell and look only at a few cells.'],
      list: ['Longer geohash = smaller cell.', 'Always search the cell and its 8 neighbours: a rider near an edge has drivers in the next cell.', 'Pick cells at least as big as the search radius, or neighbours will not cover it.', 'Other grids: S2 cells, H3 hexagons, or a quadtree.']},
    why: {h: 'Why the airport search misses drivers', body: ['With 600 m cells, the 8 neighbours reach only about 600 m in each direction. A 2 km circle sticks far out of them, so drivers inside the circle are never looked at.'],
      live: (S, M)=> `<p>Now: measured <b>${n0(M.checked.length)}</b> of ${n0(M.all.length)} drivers, found <b>${M.found.length}</b>, missed <b>${M.missed.length}</b>${M.cellW ? `; cells about ${(M.cellW*1000).toFixed(0)} × ${(M.cellH*1000).toFixed(0)} m` : ''}.</p>`},
    challenge: {h: 'Airport pickups', body: ['A rider stands **by a cell edge** and searches **2 km** using the 9-cell search. Miss no driver.'],
      goalText: 'Rider at a cell edge, 2 km radius, 9 cells, no driver missed.',
      goal: (S, M)=> S.where==='edge' && S.radius===2 && S.how==='nine' && !M.missed.length, won: 'Bigger cells cover the radius. Downtown that means measuring most drivers again; real systems then cover the circle with many smaller cells.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'Why search 8 neighbour cells too?', o: ['To be faster', 'A nearby driver may be just across the cell border', 'Geohash requires it'], a: 1},
      {q: 'Search radius 2 km with 600 m cells and 9 cells. What happens?', o: ['Drivers inside the radius are missed', 'Too many results', 'Nothing changes'], a: 0},
      {q: 'Two geohashes share a long prefix. What does that tell you?', o: ['They are near each other', 'They are in different countries', 'Nothing'], a: 0}]},
    takeaway: {h: 'Takeaway', body: ['Index locations by cell, search the cell and its neighbours, and size cells to the radius so nothing inside it is missed.'],
      say: 'I keep drivers in a geohash index (or Redis GEO), search the rider\'s cell plus 8 neighbours at a precision where a cell is at least the radius, then filter by exact distance.'},
  },
  via: {observe: [['seg', 'how', 'one']], experiment: [['seg', 'how', 'nine']], challenge: [['seg', 'where', 'edge'], ['seg', 'radius', 2], ['seg', 'prec', 5]]},
};

/* ---------- Indexing ---------- */
OPLAB.indexing = {
  lab: 'index', scene: 'Login takes over a minute since the users table reached a billion rows',
  start(S){ S.rows = 1e9; },
  beats: {
    problem: {h: 'Login by email', body: [
      'Login looks up a user by **email** in a table of **1 billion** users. It used to be instant; now it takes over a minute and the database CPU is pinned.',
      'Next sprint marketing also wants "users in this city" on the admin page. Fix login, add the city search, and keep sign-ups (inserts) under **1 ms**.']},
    observe: {h: 'A lookup that is fast', body: ['Look up a user **by id** instead and compare rows read. The id is the primary key, which already has an index.'],
      goalText: 'Find one user by id in under 5 ms.',
      goal: (S, M)=> S.rows===1e9 && S.q==='id' && M.use && M.ms < 5, won: 'A B-tree finds one row among a billion in a few page reads.'},
    experiment: {h: 'Index the email', body: ['Back to the **email** query. Add an index on email.'],
      goalText: 'Find one user by email in under 5 ms.',
      goal: (S, M)=> S.rows===1e9 && S.q==='email' && S.email && M.use && M.ms < 5, won: 'Login is instant again; each insert now also updates the email index.'},
    concept: {h: 'What an index buys and costs', body: ['An index is a sorted copy of some columns pointing at rows. Lookups read a few pages instead of the table; every insert and update must change every index too.'],
      list: ['B-tree depth grows very slowly: 1 billion rows is about 4 levels.', 'Each index adds work to every write and takes disk.', 'An index helps `=` and prefix searches, not `LIKE \'%son\'`.', 'Many matches are still slow to read: add LIMIT or paginate.']},
    why: {h: 'Why the city search is still slow with an index', body: ['A popular city matches millions of users. The index finds them quickly, but the database still has to read every match. Paging (LIMIT) returns the first screen only.'],
      live: (S, M)=> `<p>Now: reads <b>${n0(M.read)}</b> rows, query <b>${ms(M.ms)}</b>, insert <b>${M.ins.toFixed(2)} ms</b> with ${[S.email && 'email', S.city && 'city', S.name && 'name'].filter(Boolean).join(', ') || 'no extra'} index${[S.email, S.city, S.name].filter(Boolean).length===1 ? '' : 'es'}.</p>`},
    challenge: {h: 'City search, fast sign-ups', body: ['On 1 billion rows, keep the email index, make the **city** search under **10 ms**, and keep inserts at **1 ms** or less.'],
      goalText: 'Email index kept, city search under 10 ms, inserts at most 1 ms.',
      goal: (S, M)=> S.rows===1e9 && S.q==='city' && S.email && M.use && M.ms < 10 && M.ins <= 1, won: 'Two indexes and a page size: only the indexes you query, and never more rows than a screen.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'Why does `WHERE name LIKE \'%son\'` not use an index on name?', o: ['Indexes ignore text', 'The index is sorted by the start of the name, not the end', 'LIKE is not SQL'], a: 1},
      {q: 'What does every extra index cost?', o: ['Nothing', 'Slower inserts and updates, more disk', 'Slower primary key lookups'], a: 1},
      {q: 'About how many levels does a B-tree need for 1 billion rows?', o: ['About 4', 'About 1,000', 'About 30'], a: 0}]},
    takeaway: {h: 'Takeaway', body: ['Index the columns your hot queries filter on, page large results, and drop indexes nothing uses: each one taxes every write.'],
      say: 'I index the login email (unique), index city for the admin search with keyset pagination, and check the query plan; I avoid indexes nobody queries because each one slows every insert.'},
  },
  via: {observe: [['seg', 'q', 'id']], experiment: [['seg', 'q', 'email'], ['seg', 'email', true]], challenge: [['seg', 'q', 'city'], ['seg', 'city', true], ['seg', 'limit', true]]},
};

/* ---------- Object storage ---------- */
OPLAB['object-storage'] = {
  lab: 'upload', scene: 'Video uploads need 100 API servers, and big files fail on trains',
  start(){},
  beats: {
    problem: {h: 'Every byte through our servers', body: [
      'Creators upload **200 MB** videos from their phones, about **1,000** at a time. Every byte goes through our API servers to object storage, so uploads alone keep about **100 servers** busy.',
      'Creators on trains also say big uploads restart from zero when the signal drops, and the studio wants to upload **50 GB** raw footage. Redesign the upload path.']},
    observe: {h: 'Upload straight to storage', body: ['Give the phone a **presigned URL** so it uploads **straight to object storage**. Our API only signs the URL.'],
      goalText: '1,000 uploads of 200 MB with nothing passing through our servers.',
      goal: (S, M)=> S.how==='direct' && S.users===1000 && S.size >= 200e6 && M.through===0, won: 'Object storage takes the bytes; our servers only hand out short-lived signed URLs.'},
    experiment: {h: 'A 5 GB file on a train', body: ['Make the file **5 GB** and the network **flaky**, with a single-piece upload.'],
      goalText: 'Upload 5 GB on a flaky network in one piece and see it take over twice the ideal time.',
      goal: (S, M)=> S.size===5e9 && S.net==='flaky' && S.multi==='off' && M.time > 2*M.ideal, won: 'Every drop restarts the whole file, so a long upload almost never finishes in one go.'},
    concept: {h: 'Presigned URLs and multipart uploads', body: ['Let clients talk to object storage directly, and split big files into parts that can be retried on their own.'],
      list: ['Presigned URL: the API signs a time-limited upload permission; the bytes skip our servers.', 'Multipart upload: parts of e.g. 8 to 100 MB, sent in parallel, each retried alone.', 'Single uploads have a size limit (5 GB on S3); multipart goes to 5 TB.', 'Storage notifies us when the upload completes (an event), and we process it then.']},
    why: {h: 'Why a drop costs so much', body: ['With one piece, the chance a 5 GB upload survives without a drop is tiny, and each failure throws away everything sent. With parts, a drop costs only the current part.'],
      live: (S, M)=> `<p>Now: <b>${M.tooBig ? 'too big for one piece' : `about ${ms(M.time*1000)}`}</b> (ideal ${ms(M.ideal*1000)}), ${M.parts} part${M.parts===1 ? '' : 's'}, about ${M.tries.toFixed(1)} attempts each; <b>${n0(M.servers)}</b> of our servers busy with uploads.</p>`},
    challenge: {h: 'The studio\'s raw footage', body: ['Upload **50 GB** on the **flaky** network straight to storage, in under twice the ideal time.'],
      goalText: '50 GB, flaky network, direct to storage, under twice the ideal time.',
      goal: (S, M)=> S.size===50e9 && S.net==='flaky' && S.how==='direct' && !M.tooBig && M.time < 2*M.ideal, won: 'Direct multipart upload: close to the ideal time even on a bad line.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'What does a presigned URL let a client do?', o: ['Read our database', 'Upload one object straight to storage for a limited time', 'Skip authentication forever'], a: 1},
      {q: 'Why use multipart for big files?', o: ['Cheaper storage', 'A failed part is retried alone, and parts go in parallel', 'It encrypts the file'], a: 1},
      {q: 'How does our backend learn an upload finished?', o: ['It polls every second', 'Storage sends an event or the client confirms', 'It cannot'], a: 1}]},
    takeaway: {h: 'Takeaway', body: ['Keep big bytes off your servers: presigned URLs for direct uploads, multipart for anything large, and an event when the upload completes.'],
      say: 'The client asks our API for presigned multipart URLs, uploads parts directly to S3 in parallel with per-part retries, and an S3 event triggers processing when the object is complete.'},
  },
  via: {observe: [['seg', 'how', 'direct']], experiment: [['seg', 'size', 5e9], ['seg', 'net', 'flaky']], challenge: [['seg', 'size', 50e9], ['seg', 'multi', 'on']]},
};

/* ---------- Resharding ---------- */
OPLAB.resharding = {
  lab: 'reshard', scene: 'Four shards are 85% full; finance will not approve a weekend outage',
  start(S){ S.to = 6; },
  beats: {
    problem: {h: 'Out of room', body: [
      'The orders database is spread over **4 shards** by hash, 2 TB in all, and the disks are 85% full. The plan is to add shards.',
      'Last time the team resharded, the site was read-only for hours. This time finance allows under **1 minute** of downtime, and the data will soon be **10 TB**.']},
    observe: {h: 'Add one shard with mod N', body: ['With **hash mod N**, go from 4 to **5** shards and read how much data has to move.'],
      goalText: 'Go from 4 to 5 shards with hash mod N and see most keys move.',
      goal: (S, M)=> S.scheme==='mod' && S.to===5 && M.moved > .7, won: '80% of keys change shard, so 80% of the data must be copied.'},
    experiment: {h: 'Fixed slots', body: ['Use **fixed slots** (like Redis Cluster\'s 16,384): keys hash to slots, and whole slots move between shards.'],
      goalText: 'Go from 4 to 5 shards moving under 25% of keys.',
      goal: (S, M)=> S.to===5 && M.moved < .25, won: 'Only the slots the new shard takes over move: 1 − 4/5 = 20%.'},
    concept: {h: 'Move little, and move it live', body: ['Two separate questions: how much data must move (the scheme), and whether users wait while it moves (the method).'],
      list: ['hash mod N: almost everything moves when N changes.', 'Fixed slots or a ring: only the new shard\'s share moves.', 'Online move: copy in the background, keep writing, replay the changes, then switch the slot\'s owner.', 'The switch itself is the only pause: seconds, not hours.']},
    why: {h: 'Why offline copying means downtime', body: ['If writes stop during the copy, downtime equals the copy time: data moved ÷ copy rate. Copying live and catching up with the change log shrinks the pause to the final switch.'],
      live: (S, M)=> `<p>Now: ${S.from} to ${S.to} shards with <b>${S.scheme}</b>, ${Math.round(M.moved*100)}% of keys move, ${n0(M.gb)} GB copied over ${ms(M.secs*1000)}, downtime <b>${ms(M.down*1000)}</b>.</p>`},
    challenge: {h: '10 TB, under a minute', body: ['Migrate **10 TB** from 4 to 5 shards with under **1 minute** of downtime, moving under 25% of keys.'],
      goalText: '10 TB, under 1 minute of downtime, under 25% of keys moved.',
      goal: (S, M)=> S.size===10000 && M.down < 60 && M.moved < .25, won: 'Slots plus an online copy: hours of copying, seconds of pause.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'From 4 to 5 shards with hash mod N, about what share of keys move?', o: ['20%', '80%', '100%'], a: 1},
      {q: 'With fixed slots, what moves when a shard is added?', o: ['Every key', 'Whole slots the new shard takes over', 'Nothing'], a: 1},
      {q: 'In an online migration, when do users notice?', o: ['For the whole copy', 'Only during the final switch', 'Never, because no data moves'], a: 1}]},
    takeaway: {h: 'Takeaway', body: ['Shard by slots or a ring so growth moves only a share of data, and move it online: copy, catch up from the change log, then switch.'],
      say: 'I shard into many fixed slots, move slots to the new shard with a background copy plus change-log catch-up, and flip ownership atomically, so downtime is seconds.'},
  },
  via: {observe: [['seg', 'to', 5]], experiment: [['seg', 'scheme', 'slots']], challenge: [['seg', 'size', 10000], ['seg', 'online', true]]},
};

/* ---------- Search ---------- */
OPLAB.search = {
  lab: 'search', scene: 'Marketplace search times out now there are a billion posts',
  start(){},
  beats: {
    problem: {h: 'Search was fine with eight posts', body: [
      'The marketplace\'s search runs `WHERE text LIKE \'%red shoes%\'` over every post. It worked at launch. With **1 billion** posts it times out.',
      'Buyers also complain that searching **running** misses posts that say "run" or "runs". Fix speed first, then relevance.']},
    observe: {h: 'Scan a billion posts', body: ['Set **1 billion** posts and search by **scanning**.'],
      goalText: 'Scan 1 billion posts and see it take over a minute.',
      goal: (S, M)=> S.how==='scan' && S.n===1e9 && M.ms > 60000, won: 'A scan reads every post for every search: time grows with the whole collection.'},
    experiment: {h: 'An inverted index', body: ['Switch to an **inverted index**: each word points at the posts that contain it.'],
      goalText: 'Find red shoes in 1 billion posts in under 50 ms.',
      goal: (S, M)=> S.how==='index' && S.n===1e9 && S.q==='red shoes' && M.ms < 50, won: 'Look up two short lists of posts and intersect them: the work depends on matches, not on the collection.'},
    concept: {h: 'How search engines find text', body: ['An inverted index maps each term to a list of documents. Text goes through analysis on the way in and on the way out, so the same words match.'],
      list: ['Tokenise, lowercase, remove punctuation.', 'Stemming maps "running", "runs" and "run" to one term.', 'Ranking (BM25) scores rarer, repeated terms higher.', 'Elasticsearch and OpenSearch shard the index and merge results.']},
    why: {h: 'Why "running" missed "run"', body: ['Without stemming the index holds three different words. The query looks up only "running", so posts with the other forms never appear.'],
      live: (S, M)=> `<p>Now: <b>${S.how==='index' ? 'inverted index' : 'scan'}</b> over ${n0(S.n)} posts, stemming <b>${S.stem}</b>, ranking <b>${S.rank}</b>: ${M.hits.length} results in <b>${ms(M.ms)}</b>.</p>`},
    challenge: {h: 'Relevant and fast', body: ['On **1 billion** posts, make **running** find at least **4** posts (including run and runs) in under **50 ms**, with ranking on.'],
      goalText: 'Index, 1 billion posts, "running" with stemming and ranking: at least 4 results under 50 ms.',
      goal: (S, M)=> S.how==='index' && S.n===1e9 && S.q==='running' && S.stem==='on' && S.rank==='on' && M.hits.length >= 4 && M.ms < 50, won: 'Analysis at index and query time makes word forms match; ranking orders them.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'What does an inverted index map?', o: ['Posts to their authors', 'Each word to the posts that contain it', 'Users to passwords'], a: 1},
      {q: 'Why does stemming help?', o: ['It compresses posts', 'Different forms of a word become one term, so they match', 'It ranks results'], a: 1},
      {q: 'Why is LIKE \'%word%\' slow on a large table?', o: ['It reads every row', 'It locks the table', 'It uses too many indexes'], a: 0}]},
    takeaway: {h: 'Takeaway', body: ['Use an inverted index with the same text analysis on indexing and querying, and rank results; never scan text in the database at scale.'],
      say: 'I index posts in Elasticsearch with an analyser (lowercase, stemming), query with BM25 ranking, and feed it from the database by change events.'},
  },
  via: {observe: [['seg', 'n', 1e9]], experiment: [['seg', 'how', 'index']], challenge: [['seg', 'q', 'running'], ['seg', 'stem', 'on'], ['seg', 'rank', 'on']]},
};

/* ---------- Transactions ---------- */
OPLAB.transactions = {
  lab: 'txn', scene: 'A concert sold the same seat to two fans',
  start(){},
  beats: {
    problem: {h: 'Seat 12A, sold twice', body: [
      'Tickets for a big concert went on sale at 10:00. Two fans arrived at the venue with tickets for the **same seat**. The booking code reads the seat, checks it is free, then writes the new owner.',
      'The next sale expects **200** people clicking the same seat at once. Make the code sell each seat exactly once, and keep everyone\'s wait under **50 ms**.']},
    observe: {h: 'Replay the race', body: ['With **read, then write** and 2 buyers, press **Run the race**.'],
      goalText: 'Run the race with read, then write and sell the seat twice.',
      goal: S=> S.res && S.res.how==='none' && S.res.double, won: 'Both read "free" before either wrote. Each request was correct alone; together they were wrong.'},
    experiment: {h: 'Lock the row, at scale', body: ['Use a **row lock** (SELECT … FOR UPDATE) and run it with **200** buyers.'],
      goalText: 'With a row lock and 200 buyers, sell once but see the slowest buyer wait over 50 ms.',
      goal: S=> S.res && S.res.how==='lock' && S.res.n >= 200 && !S.res.double && S.res.slow >= 50, won: 'Correct, but buyers queue for the lock one after another, each holding it across round trips.'},
    concept: {h: 'Ways to stop a race', body: ['A race happens when a decision is based on data that may change before you write. Either hold the row, or make the write itself check.'],
      list: ['Pessimistic lock: SELECT … FOR UPDATE; others wait.', 'Optimistic: read a version, UPDATE … WHERE version = v; a loser sees 0 rows and gives up or retries.', 'Conditional update: UPDATE … WHERE owner IS NULL in one statement.', 'Isolation levels (Serializable) can also prevent it, at a cost.']},
    why: {h: 'Why the lock is slow under load', body: ['Each buyer holds the lock for a whole read, think and write round trip. With 200 buyers they line up: the last one waits for all the others.'],
      live: S=> S.res ? `<p>Last race: <b>${S.res.how}</b> with ${S.res.n} buyers: ${S.res.winners} told "you got it", slowest waited <b>${ms(S.res.slow)}</b>.</p>` : '<p>Press <b>Run the race</b> to see the timeline.</p>'},
    challenge: {h: '200 buyers, one seat, fast', body: ['With **200** buyers, sell the seat **exactly once** and keep the slowest wait under **50 ms**.'],
      goalText: '200 buyers, sold once, slowest wait under 50 ms.',
      goal: S=> S.res && S.res.n >= 200 && !S.res.double && S.res.slow < 50, won: 'No lock held across round trips: one write wins, the rest learn at once that the seat is taken.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'Two requests read "free" and both write. What is this?', o: ['A deadlock', 'A race condition (lost update)', 'A timeout'], a: 1},
      {q: 'What does UPDATE … WHERE version = 7 do when someone else already wrote version 8?', o: ['Overwrites it', 'Changes 0 rows, so the caller knows it lost', 'Waits forever'], a: 1},
      {q: 'When is a pessimistic lock a good fit?', o: ['Many people fight over one row', 'Conflicts are rare but costly to redo', 'Never'], a: 1}]},
    takeaway: {h: 'Takeaway', body: ['Make the write itself check the condition (version or WHERE owner IS NULL) when many compete; use locks where conflicts are rare and the work is long.'],
      say: 'For hot seats I book with one conditional UPDATE … WHERE owner IS NULL and check the row count, so exactly one buyer wins without holding locks across round trips.'},
  },
  via: {observe: [['act', 'run']], experiment: [['seg', 'how', 'lock'], ['seg', 'buyers', 200], ['act', 'run']], challenge: [['seg', 'how', 'opt'], ['act', 'run']]},
};

/* ---------- Unique IDs ---------- */
OPLAB['unique-ids'] = {
  lab: 'ids', scene: 'Posts move from one database to 64 servers',
  start(){},
  beats: {
    problem: {h: 'Who hands out the next ID?', body: [
      'Posts get their ID from the database\'s auto-increment counter. The team is spreading writes over **64 servers** to reach **1 million posts a second**.',
      'Feeds sort posts by ID, and IDs go in URLs and indexes, so they should stay **8 bytes** and **in time order**. Choose a scheme.']},
    observe: {h: 'One counter, a million a second', body: ['Keep the database counter and raise the rate to **1 million** a second.'],
      goalText: 'Ask one database counter for 1 million IDs a second and see it fall short.',
      goal: (S, M)=> S.how==='auto' && S.rate===1e6 && M.max < S.rate, won: 'Every ID is a write to one database: about 20,000 a second, far below the target.'},
    experiment: {h: 'A counter per server', body: ['Give each of the **64** servers its **own counter**.'],
      goalText: 'Get duplicate IDs with a counter per server on 64 servers.',
      goal: (S, M)=> S.how==='local' && S.servers===64 && M.dup > 0, won: 'Server 1\'s post 17 and server 2\'s post 17 have the same ID.'},
    concept: {h: 'ID schemes', body: ['An ID scheme trades coordination, size and order.'],
      list: ['Database counter: simple and ordered; every ID is a database write.', 'UUID v4: no coordination, 16 bytes, random order (bad for B-tree inserts).', 'Snowflake: 41-bit time + 10-bit machine + 12-bit sequence in 8 bytes, roughly time-ordered.', 'Each machine needs a unique machine number, and clocks must not go backwards.']},
    why: {h: 'Why time order matters', body: ['New rows with random IDs land all over the index, splitting pages and missing the cache. Time-ordered IDs append at the end and let feeds sort by ID.'],
      live: (S, M)=> `<p>Now: <b>${S.how}</b> on ${S.servers} server${S.servers===1 ? '' : 's'} at ${n0(S.rate)} a second: unique <b>${M.unique ? 'yes' : 'no'}</b>, time-ordered <b>${M.sorted ? 'yes' : 'no'}</b>, <b>${M.bytes}</b> bytes.</p>`},
    challenge: {h: 'A million a second, 8 bytes, in order', body: ['On **64** servers at **1 million** a second, make IDs that are unique, time-ordered and **8 bytes**.'],
      goalText: '64 servers, 1 million a second: unique, time-ordered, 8 bytes.',
      goal: (S, M)=> S.servers===64 && S.rate===1e6 && M.unique && M.sorted && M.bytes===8 && (M.max==null || M.max >= S.rate), won: 'Snowflake-style IDs: each server makes its own, no coordination, sorted by time.'},
    test: {h: 'Test yourself', quiz: [
      {q: 'Why not use UUID v4 as a B-tree primary key at huge write rates?', o: ['They are not unique', 'Random order scatters inserts across the index', 'They are 4 bytes'], a: 1},
      {q: 'What makes Snowflake IDs unique across machines?', o: ['A central counter', 'A machine number inside each ID', 'Luck'], a: 1},
      {q: 'What breaks Snowflake ordering?', o: ['A clock that jumps backwards', 'Too many machines', 'Long posts'], a: 0}]},
    takeaway: {h: 'Takeaway', body: ['At scale, generate IDs on each machine with time + machine + sequence; keep them 64-bit and time-ordered, and guard against clock jumps.'],
      say: 'I use Snowflake-style 64-bit IDs: timestamp, machine ID from a registry, and a per-millisecond sequence, so 64 servers make millions a second without coordination and IDs sort by time.'},
  },
  via: {observe: [['seg', 'rate', 1e6]], experiment: [['seg', 'how', 'local'], ['seg', 'servers', 64]], challenge: [['seg', 'how', 'snow']]},
};
