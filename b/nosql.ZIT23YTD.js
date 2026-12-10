import {
  DB_CHAPTER,
  nqEsc,
  nqFmt,
  nqPlayer,
  nqTry
} from "./c.2TOXFZ7K.js";
import {
  dbHero,
  dbMachine,
  dbMorph,
  dbThumb
} from "./c.YAU7WSLR.js";
import {
  NOSQL_INTERVIEW
} from "./c.ERDPVABR.js";
import {
  DS_ICON,
  IQ_ANS,
  IQ_RATE,
  IQ_RATES,
  dsNarrow,
  dsReduce,
  dsTabKeys,
  iqJ,
  iqSet,
  nqBm25,
  nqRrf,
  nqWords
} from "./c.HA7CIJDO.js";

// src/js/gen/nosql.js
var NOSQL_DATA = { "tracks": [{ "id": "foundations", "title": "Foundations", "blurb": "Why NoSQL exists, the main kinds of database, and the rules every distributed database lives by", "lessons": ["why-nosql", "sql-vs-nosql", "document-db", "key-value-db", "wide-column-db", "graph-db", "time-series-db", "vector-db", "flexible-schema", "access-patterns", "cap", "pacelc", "consistency", "quorum"] }, { "id": "mongodb", "title": "MongoDB", "blurb": "Documents, queries, updates, modelling, indexes, the aggregation pipeline, replica sets and sharding, step by step", "lessons": ["mongo-insert", "mongo-find", "mongo-arrays", "mongo-shape", "mongo-update", "mongo-upsert-delete", "mongo-model", "mongo-validate", "mongo-index", "mongo-esr", "mongo-multikey", "mongo-agg", "mongo-lookup", "mongo-replica", "mongo-shard"] }, { "id": "dynamodb", "title": "DynamoDB", "blurb": "Keys, queries, capacity, indexes, single-table design, transactions, TTL, streams and hot partitions, on a labelled DynamoDB model", "lessons": ["ddb-table", "ddb-cond", "ddb-capacity", "ddb-query", "ddb-filter", "ddb-scan", "ddb-update", "ddb-gsi", "ddb-single", "ddb-transact", "ddb-ttl", "ddb-streams", "ddb-hot"] }, { "id": "redis", "title": "Redis", "blurb": "Strings, expiry, lists, sets, hashes and sorted sets, then caching, rate limits, locks, eviction and cluster slots, on a Redis model tested against a real server", "lessons": ["redis-strings", "redis-expire", "redis-lists", "redis-sets", "redis-hashes", "redis-zsets", "redis-cache", "redis-ratelimit", "redis-lock", "redis-evict", "redis-cluster"] }, { "id": "cassandra", "title": "Cassandra", "blurb": "Primary keys, the token ring, replication, consistency levels and repair, then the storage engine: commit log, memtable, SSTables, Bloom filters, tombstones and compaction", "lessons": ["cass-keys", "cass-ring", "cass-rf", "cass-scale", "cass-query", "cass-denorm", "cass-buckets", "cass-cl", "cass-repair", "cass-write", "cass-read", "cass-tombstone", "cass-compact"] }, { "id": "vector", "title": "Vector databases", "blurb": "Distance measures, exact search, HNSW and IVF indexes, recall versus work, filters, hybrid search, quantization and chunking for retrieval, all computed on the points you see", "lessons": ["vec-distance", "vec-knn", "vec-hnsw-build", "vec-hnsw-search", "vec-ivf", "vec-tradeoff", "vec-filter", "vec-hybrid", "vec-quant", "vec-chunk"] }, { "id": "graph", "title": "Graph databases", "blurb": "Nodes and relationships, pattern matching, paths that multiply, shortest routes, recommendations, fraud rings, supernodes, PageRank and splitting a graph over machines, all computed on the graph you see", "lessons": ["gr-model", "gr-match", "gr-trails", "gr-path", "gr-recommend", "gr-fraud", "gr-supernode", "gr-pagerank", "gr-shard"] }], "lessons": [{ "id": "why-nosql", "title": "Why NoSQL exists", "level": "Beginner", "sim": "why-nosql", "tags": ["scaling", "sharding", "horizontal", "nosql"], "what": "NoSQL databases are built to spread data and traffic across many machines, so no single machine has to hold or serve everything.", "analogy": "One cashier can serve only so many shoppers. A bigger, faster cashier helps for a while. Opening more tills helps for much longer.", "problem": "Your app is a hit. Every second, tens of thousands of people save something. All of it goes to one database server, and that server has a limit.", "why": "A classic database runs on one main server. When traffic grows you buy a bigger server. That works until the biggest server you can buy is not big enough, or costs too much.\n\nSpreading the data over many cheaper servers removes that wall. But the classic database was not designed to split its tables across machines, so a new family of databases grew up around that idea.", "idea": "Give each piece of data a home on one of many nodes. A hash of the data's key picks the node, so data spreads evenly without anyone planning it.\n\nEach node takes only its share of the writes. Add a node and you add capacity. The price: a question about lots of different keys may have to ask every node.", "watch": ["The server's busy meter as traffic rises.", "How long each write waits as the server gets busier.", "Writes that fail once traffic passes what one server can take.", "In the spread set-up, how evenly the hash shares the work."], "explore": "Set traffic to the maximum and find the smallest number of nodes where no write fails.", "use": "Traffic or data is too big for one machine, and most requests touch one user, one order or one device at a time.", "avoid": "Your data fits comfortably on one server and you need flexible questions across all of it. A single relational database is simpler.", "costs": ["Questions that span many keys must ask many nodes and merge the answers.", "More machines means more things that can fail, so data must be copied.", "Keeping copies in step across machines costs time (later lessons)."], "mistakes": ["Choosing NoSQL because it sounds modern, with traffic one server handles easily.", "Splitting data without first knowing which questions the app will ask."], "tries": [{ "say": "Spread the same traffic over 5 nodes instead of one.", "set": { "act": "many" }, "see": "No write fails. The busiest node takes about a fifth of the writes, so each write waits only a few ms." }, { "say": "Keep one server and lower the peak to 8,000 writes a second.", "set": { "act": "one", "traffic": 8e3 }, "see": "The server copes: at the peak it is 80% busy and a write waits about 5 ms. One server is fine at this size." }, { "say": "Push 80,000 writes a second through only 3 nodes.", "set": { "act": "many", "traffic": 8e4, "nodes": 3 }, "see": "Every node is past its limit, so writes fail. Spreading helps only when there are enough nodes for the load." }], "real": [{ "title": "Spreading a MongoDB collection over shards", "note": "The shard key decides which shard holds each document. A hashed key spreads them evenly.", "lang": "mongosh", "code": 'sh.enableSharding("shop")\nsh.shardCollection("shop.events", { userId: "hashed" })' }, { "title": "A DynamoDB table spreads itself", "note": "DynamoDB hashes the partition key and adds partitions as traffic and data grow. You only choose the key.", "lang": "AWS CLI", "code": "aws dynamodb create-table --table-name events \\\n  --attribute-definitions AttributeName=userId,AttributeType=S \\\n  --key-schema AttributeName=userId,KeyType=HASH \\\n  --billing-mode PAY_PER_REQUEST" }], "quiz": [{ "q": "One server can take 10,000 writes a second. Traffic is 30,000. What happens to the extra 20,000?", "opts": ["They wait a little longer", "They queue, time out and fail", "The server speeds up"], "a": 1, "why": "A server cannot do more work than its limit. Past it, the queue grows without end and requests time out." }, { "q": "Why do NoSQL systems hash the key to pick a node?", "opts": ["To encrypt the data", "To spread data evenly without planning where each item goes", "To make keys shorter"], "a": 1, "why": "A good hash scatters keys evenly, so each node gets a fair share without a central plan." }, { "q": "What becomes harder once data is spread over many nodes?", "opts": ["Reading one user by id", "A question about many users at once", "Writing one new item"], "a": 1, "why": "One key lives on one node. A question across many keys has to ask every node and merge the results." }] }, { "id": "sql-vs-nosql", "title": "SQL and NoSQL side by side", "level": "Beginner", "sim": "sql-vs-nosql", "tags": ["sql", "join", "denormalize", "embedding", "document"], "what": "SQL stores each fact once and joins tables when you read. A document database stores what you read together in one place, and pays for it when data changes.", "analogy": "A library card catalogue sends you to three shelves for one story. A scrapbook glues the whole story on one page, but if a name changes you must fix every page it appears on.", "problem": "A blog page shows one post, its author and all its comments with their writers' names. How many lookups does one page cost?", "why": "Relational databases split data into tables so that every fact lives in exactly one place. That keeps data correct, but a page has to gather pieces from several tables.\n\nAt large scale those joins become expensive, especially when tables live on different machines. Document databases let you store the whole page together instead.", "idea": "Store data the way the app reads it. If a page always shows a post with its comments, keep the comments inside the post document.\n\nReads become one lookup. The trade: a fact copied into many documents must be updated in many places.", "watch": ["How many lookups the SQL version needs for one page.", "How the document version answers with a single read.", "What happens when a user's name, copied into many documents, changes."], "explore": "Pick each question with both storage choices and count the lookups. Which question favours which design?", "use": "Most reads fetch one thing and its parts together, like a post with comments or an order with its items.", "avoid": "Data is shared by many parents and changes often, or you need many unplanned questions across everything.", "costs": ["Copies of a fact must be kept in step by your code.", "A new kind of question may need a new index or a new copy of the data.", "Joins still exist ($lookup in MongoDB) but are not what the design is built around."], "mistakes": ["Copying table design straight into documents, then joining everything at read time.", "Embedding lists that grow forever, like every comment ever written by a user."], "tries": [{ "say": "Store the blog as documents and show the same page.", "set": { "q": "page", "store": "doc" }, "see": "One read by _id returns the whole page. No joins." }, { "say": "With documents, rename Bo to Bea.", "set": { "q": "rename", "store": "doc" }, "see": "The name was copied into 5 places across 4 documents, and every copy has to change." }, { "say": "With documents, find all of Bo's comments.", "set": { "q": "user", "store": "doc" }, "see": "Without an index every post is read. A multikey index on comments.by.id cuts it to the 4 posts that matter." }], "real": [{ "title": "The page in SQL", "lang": "SQL", "code": "SELECT p.title, a.name AS author, c.text, u.name AS commenter\nFROM posts p\nJOIN users a ON a.id = p.author\nLEFT JOIN comments c ON c.post = p.id\nLEFT JOIN users u ON u.id = c.by\nWHERE p.id = 'p2';" }, { "title": "The page as one document", "lang": "mongosh", "code": 'db.posts.findOne({ _id: "p2" })\n// { _id: "p2", title: "Caching", author: { id: "u2", name: "Bo" },\n//   comments: [ { by: { id: "u1", name: "Ada" }, text: "+1" }, ... ] }' }, { "title": "Renaming means updating every copy", "lang": "mongosh", "code": 'db.posts.updateMany(\n  { "comments.by.id": "u2" },\n  { $set: { "comments.$[c].by.name": "Bea" } },\n  { arrayFilters: [ { "c.by.id": "u2" } ] }\n)' }], "quiz": [{ "q": "Why does the SQL page need several lookups?", "opts": ["SQL is slow", "Each fact lives in its own table, so the page gathers pieces with joins", "The data is not indexed"], "a": 1, "why": "Normalised tables store each fact once. A page that needs facts from three tables reads all three." }, { "q": "What is the main cost of copying a user's name into every comment?", "opts": ["Reads get slower", "A rename must update every copy", "The database refuses duplicates"], "a": 1, "why": "Copies make reads fast and updates slow. That is a good deal only for data that rarely changes." }] }, { "id": "document-db", "title": "Document databases", "level": "Beginner", "sim": "document-db", "tags": ["mongodb", "document", "json", "bson", "nested"], "what": "A document database stores records as JSON-like documents. Each can hold lists and nested documents, and documents in one collection can differ.", "analogy": "A folder of forms where each person filled in only the boxes that apply to them, and could staple extra pages on.", "problem": "People have different details. Some have pets, some have two addresses, some have none. A table needs a column for everything, mostly empty.", "why": "Real records are uneven and nested. Forcing them into flat rows means many tables, many empty cells and many joins.\n\nA document keeps one record whole, in the same shape the app uses in code.", "idea": "Insert a document as it is. Fields can hold numbers, text, lists or other documents.\n\nQuery with dotted paths to reach inside, like address.city. A document that lacks the field simply does not match.", "watch": ["Each document's shape: some fields only some documents have.", "The _id each document gets on insert.", "How the dotted path reaches into nested documents when you query."], "explore": 'Insert a document with a list of objects, then query a field inside that list, like { "pets.kind": "cat" }.', "use": "Records are naturally nested and read whole, and their shape varies or changes over time.", "avoid": "Data is highly connected across records and you join many kinds of record in most queries.", "costs": ["No columns to declare also means no automatic checks, unless you add a validator.", "Very large documents are slow to read and rewrite. MongoDB caps one document at 16 MB."], "mistakes": ["Using different field names for the same thing in different documents.", "Querying a field that is not indexed in a large collection, which reads every document."], "tries": [{ "say": "Insert a document with no address at all, then look for Pune again.", "set": { "doc": '{ name: "Mo", langs: ["Rust"] }' }, "see": "Mo goes in without complaint. The Pune query still finds the documents whose address.city is Pune; Mo just does not match." }, { "say": "Search inside the list of languages.", "set": { "filter": '{ langs: "SQL" }' }, "see": "Matching a single value against a list finds documents whose list contains it." }, { "say": "Use a range operator on a nested number.", "set": { "doc": '{ name: "Raj", address: { city: "Pune" }, age: 41 }', "filter": "{ age: { $gt: 30 } }" }, "see": "Only documents with an age above 30 match. Documents without age are skipped." }], "real": [{ "title": "Insert and find in mongosh", "lang": "mongosh", "code": 'db.people.insertOne({ name: "Lin", address: { city: "Pune", zip: "411001" }, langs: ["Go", "SQL"] })\ndb.people.find({ "address.city": "Pune" })\ndb.people.find({ langs: "SQL" }, { name: 1, _id: 0 })' }, { "title": "The same with PyMongo", "lang": "Python", "code": 'from pymongo import MongoClient\npeople = MongoClient()["demo"]["people"]\npeople.insert_one({"name": "Lin", "address": {"city": "Pune"}, "langs": ["Go", "SQL"]})\nfor p in people.find({"address.city": "Pune"}):\n    print(p["name"])' }], "quiz": [{ "q": 'A document has no address field. Does { "address.city": "Pune" } match it?', "opts": ["Yes", "No, it simply does not match", "It raises an error"], "a": 1, "why": "Missing fields are not errors in a document database. The condition is just false for that document." }, { "q": '{ langs: "SQL" } where langs is a list matches when…', "opts": ['The list is exactly ["SQL"]', 'The list contains "SQL"', "Never; lists need a special operator"], "a": 1, "why": "MongoDB matches a plain value against each element of a list, so any list containing it matches." }] }, { "id": "key-value-db", "title": "Key-value stores", "level": "Beginner", "sim": "key-value-db", "tags": ["redis", "key-value", "hash", "cache", "dynamodb"], "what": "A key-value store is a giant dictionary: give it a key, it gives back the value, in about the same time however much data there is.", "analogy": 'A coat check. Hand over ticket 47 and get coat 47 back at once. Ask for "every red coat" and the attendant has to look at every coat.', "problem": "Your app looks up sessions, carts and settings by an id thousands of times a second. It never needs to search them any other way.", "why": 'When every question is "give me the thing with this key", the full power of a query language is wasted.\n\nA store that only knows keys can be extremely fast and simple to spread across machines.', "idea": "The store hashes the key to find its slot directly, so a lookup never searches.\n\nThe value is opaque: the store does not look inside it. You design keys like user:7 or cart:7 to match the questions you will ask.", "watch": ["The bucket each key's hash picks.", "A GET going straight to one bucket, found or not found.", "KEYS user:* touching every bucket instead."], "explore": "Write your own commands. Try SET with EX 60, then TTL, to see a key with an expiry.", "use": "Every lookup is by a known key: sessions, carts, feature flags, cached pages, counters.", "avoid": "You need to search by what is inside the values, or combine records.", "costs": ["No queries by value. Anything else needs another key you maintain yourself.", "Scanning all keys is slow and, in Redis, blocks other clients while it runs."], "mistakes": ["Running KEYS in production. Use SCAN, or keep a set of the keys you need.", "Keys without a naming scheme, so nobody can tell what a key holds."], "tries": [{ "say": "Count visits with a counter instead of storing text.", "set": { "cmds": "INCR visits; INCR visits; INCRBY visits 10; GET visits" }, "see": "INCR adds one to the number stored under visits. The final GET returns 12." }, { "say": "Ask for a key that was never written.", "set": { "cmds": "SET user:1 Ada; GET user:2" }, "see": "The hash still points to one bucket, and the reply is nil: found to be missing just as fast." }], "real": [{ "title": "redis-cli", "lang": "redis-cli", "code": 'SET user:7 Ada\nGET user:7\nSET session:abc "{...}" EX 1800\nINCR page:home:views' }, { "title": "redis-py", "lang": "Python", "code": `import redis
r = redis.Redis()
r.set("user:7", "Ada")
print(r.get("user:7"))          # b'Ada'
r.set("session:abc", "...", ex=1800)` }], "quiz": [{ "q": "Why is GET fast however many keys exist?", "opts": ["The keys are sorted", "The key's hash points straight at its slot", "Redis caches every key twice"], "a": 1, "why": "Hashing turns the key into a slot number, so there is nothing to search." }, { "q": "Which question can a plain key-value store not answer quickly?", "opts": ["Get user:7", "Which users are named Ada?", "Does cart:9 exist?"], "a": 1, "why": "The store never looks inside values. Finding by value means reading every key." }] }, { "id": "wide-column-db", "title": "Wide-column stores", "level": "Intermediate", "sim": "wide-column-db", "tags": ["cassandra", "partition key", "clustering", "scylla", "ring"], "what": "A wide-column store groups rows into partitions. The partition key decides which node holds them, and rows inside a partition are kept sorted.", "analogy": "A filing room where each drawer holds one sensor's readings, already in date order. Asking for one sensor's week means opening one drawer and reading a run of pages.", "problem": "Thousands of sensors each send a reading every minute. You often ask for one sensor's readings over a time range.", "why": "Huge, steady write streams overwhelm a single database. Wide-column stores like Cassandra were built to accept writes on many nodes at once.\n\nThey are fast because every query is planned around the partition key. A query that ignores it has to visit every node.", "idea": "Choose a partition key (sensor) and a clustering column (ts). A hash of the partition key places the partition on the ring of nodes.\n\nA query that names the partition key goes to one node and reads one sorted slice. One table per question is normal.", "watch": ["Each sensor's partition landing on a node of the ring.", "A range query going to a single node.", "The filtering query touching every node and every partition."], "explore": "Compare the three queries. Count nodes visited and rows read for each.", "use": "Very high write rates, and every query can name the partition key: time series, events, messages per conversation.", "avoid": "You need ad-hoc questions, joins, or queries that do not know the partition key.", "costs": ["Data is copied into several tables, one per question.", "A partition that grows forever (one sensor, all time) becomes too big. Add a time bucket to the key."], "mistakes": ["Using ALLOW FILTERING in production queries.", "A partition key with few values, so a few nodes do all the work."], "tries": [{ "say": "Ask for the latest reading of sensor s4.", "set": { "q": "latest" }, "see": "One node, one partition, one row: the newest row sits at one end of the sorted partition." }, { "say": "Ask for every reading above 24 degrees.", "set": { "q": "temp" }, "see": "Temperature is not in the key, so Cassandra refuses it unless you add ALLOW FILTERING. Then it reads every row on every node to keep 9." }], "real": [{ "title": "CQL table and query", "lang": "CQL", "code": "CREATE TABLE readings (\n  sensor text, ts timestamp, temp float,\n  PRIMARY KEY ((sensor), ts)\n) WITH CLUSTERING ORDER BY (ts DESC);\n\nSELECT ts, temp FROM readings\nWHERE sensor = 's2' AND ts >= '2026-12-07 10:00' AND ts <= '2026-12-07 10:20';" }, { "title": "With the Python driver", "lang": "Python", "code": 'from cassandra.cluster import Cluster\ns = Cluster(["127.0.0.1"]).connect("iot")\nrows = s.execute("SELECT ts, temp FROM readings WHERE sensor = %s LIMIT 1", ["s4"])' }], "quiz": [{ "q": "What does the partition key decide?", "opts": ["The order of rows", "Which node stores the rows", "The column types"], "a": 1, "why": "The partition key is hashed to a token on the ring, and the node owning that range stores the partition." }, { "q": "What does the clustering column decide?", "opts": ["The order of rows inside a partition", "How many copies exist", "Which node is the leader"], "a": 0, "why": "Rows in a partition are stored sorted by the clustering column, so range reads are one contiguous slice." }] }, { "id": "graph-db", "title": "Graph databases", "level": "Beginner", "sim": "graph-db", "tags": ["graph", "neo4j", "traversal", "relationships", "friends"], "what": "A graph database stores things and the links between them. Following a link is a direct step, not a search.", "analogy": "Each person keeps a list of their friends' phone numbers. To reach a friend of a friend, call a friend and ask for their list.", "problem": "Suggest people a user might know: friends of their friends they are not yet connected to.", "why": "In tables, every hop is a join that searches an index. Three or four hops means joining a big table with itself again and again.\n\nGraph databases store each node's links next to it, so each hop only reads that node's own list.", "idea": "Start at one person. Each hop reads the friend lists of the people found in the previous hop.\n\nThe work depends on how many people you reach, not on how many people exist in total.", "watch": ["Each hop lighting up the next ring of people.", "People reached by more than one path, which is how mutual friends are counted.", "The suggestion list at the end, ranked by mutual friends."], "explore": "Start from someone at the edge of the network and raise the hops until everyone is reached.", "use": "The questions are about connections: recommendations, fraud rings, routes, dependencies, permissions.", "avoid": "Most queries are simple lookups or totals over many rows, with little linking.", "costs": ["Highly connected nodes (a celebrity) make traversals explode.", "Spreading a graph across machines is hard, because links cross machine boundaries."], "mistakes": ["Using a graph database for data that is mostly a list of independent records.", "Traversing without a hop limit on a large graph."], "tries": [{ "say": "Start from jo and go 4 hops.", "set": { "start": "jo", "hops": 4 }, "see": "Each hop reaches a wider ring. jo sits at the edge, so it takes more hops to reach the far side." }, { "say": "Just 1 hop from eli.", "set": { "start": "eli", "hops": 1 }, "see": "Only eli's 4 direct friends light up. Suggestions still come from their friend lists, ranked by mutual friends." }], "real": [{ "title": "Friends of friends in Cypher", "lang": "Cypher", "code": 'MATCH (me:Person {name: "ana"})-[:FRIEND]-(f)-[:FRIEND]-(fof)\nWHERE fof <> me AND NOT (me)-[:FRIEND]-(fof)\nRETURN fof.name, count(f) AS mutual\nORDER BY mutual DESC' }, { "title": "The same idea in SQL", "note": "Each hop is a self-join on the friendships table.", "lang": "SQL", "code": "SELECT f2.b AS suggestion, COUNT(*) AS mutual\nFROM friends f1 JOIN friends f2 ON f2.a = f1.b\nWHERE f1.a = 'ana' AND f2.b <> 'ana'\n  AND f2.b NOT IN (SELECT b FROM friends WHERE a = 'ana')\nGROUP BY f2.b ORDER BY mutual DESC;" }], "quiz": [{ "q": "Why is one hop cheap in a graph database?", "opts": ["The graph is cached", "Each node stores its own links, so a hop reads one list", "Graphs are small"], "a": 1, "why": "Links are stored with the node. There is no index search for each step." }, { "q": "How are suggestions ranked in the simulation?", "opts": ["Alphabetically", "By number of mutual friends", "At random"], "a": 1, "why": "Someone reached through two of your friends is more likely to be someone you know." }] }, { "id": "time-series-db", "title": "Time-series databases", "level": "Beginner", "sim": "time-series-db", "tags": ["time series", "metrics", "iot", "downsampling", "retention", "compression"], "what": "A time-series database stores measurements stamped with a time, arriving in order, and is built to write, compress, summarise and expire them cheaply.", "analogy": "A weather diary: a new line every minute, always at the end. Old pages get summarised into a monthly note, and very old pages are thrown out.", "problem": "A thousand machines each report CPU and temperature every few seconds. A year of raw data is huge, and nobody charts last year at one-second detail.", "why": "Measurements never change after they are written and always arrive near the present. A general database treats them like any other rows and wastes space and effort.\n\nTime-series stores use that pattern: they write in time order, compress neighbouring values, and delete whole old blocks at once.", "idea": "Group readings into chunks by time. Seal and compress old chunks: timestamps that arrive at a steady rhythm compress to almost nothing.\n\nKeep summaries (averages per 10 minutes) for long ranges, and drop raw chunks after a retention period.", "watch": ["Hourly chunks being sealed as time passes.", "How many bits the timestamps need once compressed.", "Downsampling turning many points into a few averages.", "Old chunks dropped whole by the retention rule."], "explore": "Change how long raw data is kept and the downsampling interval, and watch storage change.", "use": "Metrics, sensor readings, prices and logs: append-only data queried by time range.", "avoid": "Records that are updated in place or looked up by something other than time.", "costs": ["Late or out-of-order data is awkward to insert into sealed chunks.", "Downsampled data has lost detail for good."], "mistakes": ["Putting a unique id (like a request id) in a tag, creating millions of separate series.", "Keeping raw data forever because nobody set a retention rule."], "tries": [{ "say": "Keep raw data for 5 hours instead of 3.", "set": { "keep": 5 }, "see": "Only the oldest chunk is dropped. More raw detail stays, at the cost of more storage." }, { "say": "Downsample to 30-minute averages.", "set": { "bucket": "1800" }, "see": "360 readings become 12 points. Coarser summaries are smaller and still show the trend." }], "real": [{ "title": "TimescaleDB (PostgreSQL)", "lang": "SQL", "code": "SELECT create_hypertable('readings', by_range('ts', INTERVAL '1 hour'));\nSELECT time_bucket('10 minutes', ts) AS t, avg(temp) FROM readings\nWHERE sensor = 's1' AND ts > now() - INTERVAL '6 hours' GROUP BY t ORDER BY t;\nSELECT add_retention_policy('readings', INTERVAL '3 hours');" }, { "title": "MongoDB time-series collection", "lang": "mongosh", "code": 'db.createCollection("readings", {\n  timeseries: { timeField: "ts", metaField: "sensor", granularity: "minutes" },\n  expireAfterSeconds: 10800\n})' }], "quiz": [{ "q": "Why do steady timestamps compress so well?", "opts": ["They are short numbers", "The difference between differences is 0, which fits in one bit", "They are stored as text"], "a": 1, "why": "60, 60, 60 seconds apart means the change in the gap is 0 every time, and 0 can be stored in a single bit." }, { "q": "Why is deleting a whole chunk cheaper than deleting rows?", "opts": ["It is one file delete instead of many row deletes", "Chunks are smaller", "Deletes are free"], "a": 0, "why": "A chunk holds a time range. Dropping it removes all its rows at once." }] }, { "id": "vector-db", "title": "Vector databases", "level": "Beginner", "sim": "vector-db", "tags": ["vector", "embedding", "similarity", "cosine", "euclidean", "ai"], "what": "A vector database stores lists of numbers that describe meaning, and finds the stored items whose numbers are closest to a question's.", "analogy": 'Placing every dish on a map by how sweet and how filling it is. "Something like tiramisu" means looking at the dishes nearest to it on the map.', "problem": 'A user wants "something like tiramisu". No other dish shares that word, so a keyword search finds nothing.', "why": 'Words are not meaning. Two things can be similar without sharing a single word.\n\nModels can turn text, images or sound into vectors where similar things land close together. Then "similar" becomes "nearby", which a database can search.', "idea": "Store each item's vector. To search, turn the question into a vector and measure its distance to the stored ones.\n\nEuclidean distance measures the straight line. Cosine compares direction only, ignoring length. The k smallest distances are the answer.", "watch": ["The query dish on the 2D map.", "A line to every dish as each distance is measured.", "The k nearest dishes highlighted."], "explore": "Switch between Euclidean and cosine for the same dish. Which results change, and why?", "use": "Semantic search, recommendations, finding similar images, and giving an AI model the right documents to read.", "avoid": "Exact lookups (an order id) or filters that a normal index answers directly.", "costs": ["Vectors are only as good as the model that made them.", "Exact search compares with everything. Fast indexes return almost, not exactly, the best answer."], "mistakes": ["Comparing vectors made by two different models.", "Using cosine on vectors whose length carries meaning, or the reverse."], "tries": [{ "say": "Use cosine instead of Euclidean.", "set": { "metric": "cosine" }, "see": "The top results change: cosine only cares about direction from the origin, so a lighter dish in the same direction can rank higher." }, { "say": "Start from ramen and ask for 5 results.", "set": { "q": "ramen", "k": 5 }, "see": "Burrito, lasagne, sushi and miso soup come back, the savoury dishes near ramen. The fifth, pancakes, is already far away: k only says how many, not how similar." }], "real": [{ "title": "pgvector", "lang": "SQL", "code": "CREATE EXTENSION vector;\nCREATE TABLE dishes (id bigserial PRIMARY KEY, name text, v vector(2));\nSELECT name FROM dishes ORDER BY v <-> '[0.15, 0.6]' LIMIT 3;   -- Euclidean\nSELECT name FROM dishes ORDER BY v <=> '[0.15, 0.6]' LIMIT 3;   -- cosine distance" }, { "title": "The maths in Python", "lang": "Python", "code": "import math\ndef euclid(a, b): return math.dist(a, b)\ndef cosine_dist(a, b):\n    dot = sum(x*y for x, y in zip(a, b))\n    return 1 - dot / (math.hypot(*a) * math.hypot(*b))" }], "quiz": [{ "q": 'Why does keyword search fail for "something like tiramisu"?', "opts": ["The index is missing", "No other dish shares the word", "Tiramisu is misspelled"], "a": 1, "why": "Keyword search matches words. Similar meaning with different words needs vectors." }, { "q": "Cosine distance ignores…", "opts": ["Direction", "Length", "Both"], "a": 1, "why": "Cosine compares the angle between two vectors, so scaling one does not change it." }] }, { "id": "flexible-schema", "title": "Flexible schemas", "level": "Beginner", "sim": "flexible-schema", "tags": ["schema", "validation", "jsonschema", "mongodb", "migration"], "what": "A flexible schema lets records in one collection have different fields, so the data can change without a migration. A validator can still enforce the rules that matter.", "analogy": `A shop's notebook where each product gets the notes that suit it. Handy, until someone writes "prcie" and nobody notices.`, "problem": "A shop sells books, shirts and later gift cards. Each has different details. Adding a column for every one, and migrating every time, is slow.", "why": "In a fixed schema, a new kind of product means changing the table for everyone.\n\nA document store lets each product carry its own fields. That freedom also means a typo is stored as happily as a real field.", "idea": "Let documents differ where they genuinely differ, and add a validator for the fields every document must have.\n\nThe database then rejects bad writes at the door, instead of your code finding them months later.", "watch": ["Three product types living in one collection.", "The misspelled field slipping in when there is no validator.", "The price query quietly missing the broken document."], "explore": "Turn validation on and watch where the same typo is caught.", "use": "Data whose shape varies by type or changes often, with a few rules that must always hold.", "avoid": "Every record has the same fixed fields and strict relations; a relational table states that more clearly.", "costs": ["Without rules, mistakes are stored silently.", "Old documents keep old shapes; code must handle every version still stored."], "mistakes": ['Treating "schemaless" as "no schema". The schema still exists, in your code.', "Adding a validator later without checking existing documents."], "tries": [{ "say": "Turn schema validation on.", "set": { "val": "on" }, "see": "The document with prcie is rejected: price is required. The price query returns only real prices." }], "real": [{ "title": "A validator in MongoDB", "lang": "mongosh", "code": 'db.createCollection("products", { validator: { $jsonSchema: {\n  bsonType: "object",\n  required: ["name", "price"],\n  properties: { name: { bsonType: "string" }, price: { bsonType: ["double", "int"], minimum: 0 } }\n} } })' }], "quiz": [{ "q": 'Without a validator, what happens to a document with "prcie" instead of "price"?', "opts": ["It is rejected", "It is stored without complaint", "The field is corrected"], "a": 1, "why": "A flexible schema accepts any field name. Only a validator knows price is required." }, { "q": "Why did the cheap mug not appear in the price query?", "opts": ["Its price was too high", "It had no field called price", "The query was wrong"], "a": 1, "why": "The query looked at price. The mug's price was stored under a different name." }] }, { "id": "access-patterns", "title": "Design for your access patterns", "level": "Intermediate", "sim": "access-patterns", "tags": ["dynamodb", "partition key", "sort key", "gsi", "query", "scan", "access patterns"], "what": "In NoSQL you list the questions the app will ask first, then choose keys and indexes so each question is a single cheap lookup.", "analogy": "Arranging a kitchen around the meals you cook: the pan next to the stove, the cups next to the kettle. A kitchen arranged alphabetically would be tidy and useless.", "problem": 'An online shop asks two questions all day: "the latest orders of this customer" and "order number o1017". Which key makes both cheap?', "why": "A relational database lets you ask anything later and plans each query at run time.\n\nDynamoDB and similar stores only make questions cheap if the key fits them. Anything else is a Scan that reads the whole table and is billed for all of it.", "idea": "Write down every access pattern. Pick a partition key and sort key for the most important one (customer, then date).\n\nAdd a secondary index for each other pattern (orderId). Then every question is a GetItem or a Query, never a Scan.", "watch": ["Where each order lands for each key design.", "Items read and capacity units used by each question.", "The Scan that reads every item to find a few."], "explore": "Try all three key designs and write down the read cost of each question.", "use": "High traffic with a known set of questions: almost every DynamoDB or Cassandra design.", "avoid": "Questions are not known in advance (reporting, exploration). Use a relational or analytics database for those.", "costs": ["Each index is another copy of the data, with its own write cost.", "A new question later may need a new index or a backfill."], "mistakes": ["Designing tables like a relational model and Scanning to answer questions.", "Choosing a key nobody queries by, like a random id, when the app asks by customer."], "tries": [{ "say": "Key the table by customer, then date.", "set": { "design": "cust" }, "see": "The latest orders of c3 become one Query. But finding order o1017 by its number now needs a Scan." }, { "say": "Keep customer + date, and add an index on orderId.", "set": { "design": "both" }, "see": "Both questions are cheap reads. The index is kept up to date by DynamoDB on every write." }], "real": [{ "title": "Query a customer's latest orders", "lang": "AWS CLI", "code": `aws dynamodb query --table-name orders \\
  --key-condition-expression "customer = :c" \\
  --expression-attribute-values '{":c": {"S": "c3"}}' \\
  --no-scan-index-forward --limit 3` }, { "title": "Find one order through the index (boto3)", "lang": "Python", "code": 'import boto3\nfrom boto3.dynamodb.conditions import Key\norders = boto3.resource("dynamodb").Table("orders")\nr = orders.query(IndexName="byOrderId", KeyConditionExpression=Key("orderId").eq("o1017"))' }], "quiz": [{ "q": "What does a Scan cost?", "opts": ["Only the items it returns", "Every item it reads, even ones the filter throws away", "Nothing"], "a": 1, "why": "DynamoDB bills for what it reads. A filter is applied after reading." }, { "q": "What is the first step of NoSQL table design?", "opts": ["Choose column types", "List the questions the app will ask", "Normalise the data"], "a": 1, "why": "Keys and indexes are chosen to make those questions cheap, so the questions come first." }] }, { "id": "cap", "title": "The CAP theorem", "level": "Intermediate", "sim": "cap", "tags": ["cap", "partition", "consistency", "availability", "split brain"], "what": "When the network splits copies of your data apart, each side must choose: refuse requests to stay correct, or answer and risk disagreeing.", "analogy": "Two shop branches lose their phone line. Either they stop selling the last item in stock until the line is back, or both keep selling and may sell it twice.", "problem": "Three replicas hold the same value. The network breaks: one replica can no longer reach the other two. Clients on both sides keep sending writes.", "why": "Networks do fail, so a distributed database must decide in advance what happens during a split.\n\nIt cannot both accept every write on both sides and guarantee every read is the latest: the two sides cannot see each other's writes.", "idea": "CP: only the side with a majority accepts writes; the minority refuses. Answers are never wrong, but some clients get errors.\n\nAP: both sides keep answering. Everyone gets a reply, but the sides drift apart and must be reconciled after the network heals.", "watch": ["The cut link between C and the others.", "The minority side refusing (CP) or accepting (AP) a write.", "What happens to the two different values when the network heals."], "explore": "Play the AP version and work out which write is lost, and why the clock decided.", "use": "Every distributed database design, to decide what happens during failures.", "avoid": "Do not use it to label a whole product forever; most databases let you choose per operation.", "costs": ["CP: some clients see errors during a split.", "AP: conflicting writes must be merged, and simple rules like last-write-wins lose data."], "mistakes": ['Saying a system "gives up partition tolerance". Splits happen whether you like it or not.', "Thinking CAP describes normal operation; it only describes behaviour during a split."], "tries": [{ "say": "Make the system stay available instead.", "set": { "mode": "ap" }, "see": "Both sides accept a write. When the network heals, last-write-wins keeps the later timestamp and v3 is silently lost." }], "real": [{ "title": "MongoDB: a majority write", "note": "A write confirmed by a majority survives a split; the minority side cannot elect a primary.", "lang": "mongosh", "code": 'db.orders.insertOne({ _id: 1, item: "lamp" }, { writeConcern: { w: "majority" } })' }, { "title": "Cassandra: choose per query", "lang": "CQL", "code": "CONSISTENCY QUORUM;   -- refuse if a majority of replicas cannot answer\nCONSISTENCY ONE;      -- answer if any one replica can" }], "quiz": [{ "q": "During a split, a CP system on the minority side…", "opts": ["Accepts writes and merges later", "Refuses requests", "Shuts down the majority"], "a": 1, "why": "Without a majority it cannot be sure it has the latest data, so it refuses rather than risk being wrong." }, { "q": "In the AP run, why was v3 lost?", "opts": ["It was never written", "Last-write-wins kept the write with the later timestamp", "C deleted it"], "a": 1, "why": "When both sides wrote, the merge rule kept only the newer timestamp and discarded the other." }] }, { "id": "pacelc", "title": "PACELC: the everyday trade-off", "level": "Intermediate", "sim": "pacelc", "tags": ["pacelc", "latency", "consistency", "multi-region", "cassandra"], "what": "PACELC adds the part CAP leaves out: even when nothing is broken, waiting for more copies makes answers more up to date but slower.", "analogy": "Before announcing a decision, you can wait for one colleague's reply or for everyone's. Waiting for everyone is safer and always slower.", "problem": "Your app runs in two regions, far apart. The far app saves a new value, then your app reads it a few ms later. Do you see it?", "why": "CAP is about rare network splits. Most of the time the network is fine, but distance still costs time.\n\nEvery write and read chooses how many replicas to wait for. Fewer means faster, and also means a reader may hit a replica the newest write has not reached yet.", "idea": "If there is a Partition, choose Availability or Consistency. Else, choose Latency or Consistency.\n\nWaiting for ONE is fast and can be stale. Waiting for QUORUM or ALL is consistent and pays the round trip to far replicas.", "watch": ["The far app's write reaching the far replica first.", "Your read asking the nearby replica before the write arrives there.", "The time each write and read took for each setting."], "explore": "Raise the delay between regions and compare how long the far app's write takes with QUORUM and with ALL.", "use": "Choosing consistency levels per operation in any replicated or multi-region system.", "avoid": "Do not pick one setting for everything: a balance shown on screen may tolerate staleness that a payment cannot.", "costs": ["Strong settings add the round trip to distant replicas to every operation.", "Fast settings return stale data until replication catches up."], "mistakes": ['Assuming "no failure" means "no staleness".', "Using strong consistency across regions for data that does not need it."], "tries": [{ "say": "Make reads and writes wait for a QUORUM.", "set": { "cl": "2" }, "see": "Your read now sees the far app's write, but that write took twice the delay between regions instead of 2 ms." }, { "say": "Wait for ALL 3, with 150 ms between regions.", "set": { "cl": "3", "far": 150 }, "see": "Every read is fresh. The far app's write takes about 300 ms: two trips across the distance." }], "real": [{ "title": "Cassandra consistency per statement", "lang": "Python", "code": 'from cassandra import ConsistencyLevel\nfrom cassandra.query import SimpleStatement\nq = SimpleStatement("SELECT v FROM kv WHERE k = %s", consistency_level=ConsistencyLevel.LOCAL_QUORUM)\nsession.execute(q, ["x"])' }, { "title": "DynamoDB strongly consistent read", "note": "Strong reads cost twice the read capacity of eventually consistent ones, and are served in the table's own region.", "lang": "AWS CLI", "code": `aws dynamodb get-item --table-name kv --key '{"k": {"S": "x"}}' --consistent-read` }], "quiz": [{ "q": "With no failures at all, can a read be stale?", "opts": ["No, staleness needs a failure", "Yes, if it waits for fewer replicas than the write reached", "Only on Tuesdays"], "a": 1, "why": "Replication takes time. A read that waits for a replica the write has not reached yet returns the old value." }, { "q": 'What does the "ELC" in PACELC stand for?', "opts": ["Else, Latency or Consistency", "Every Leader Commits", "Eventually Lost Copies"], "a": 0, "why": "Else, when there is no partition, the trade-off is between latency and consistency." }] }, { "id": "consistency", "title": "Strong and eventual consistency", "level": "Intermediate", "sim": "consistency", "tags": ["consistency", "eventual", "replication lag", "read your writes", "mongodb", "replica set"], "what": "Strong consistency means every read sees the latest write. Eventual consistency means copies catch up after a while, and a read in between can be old.", "analogy": "You change your profile photo. You see the new one at once, but a friend's phone shows the old one for a few seconds.", "problem": "You save a new bio and the page reloads from a secondary copy. It still shows the old bio. Was the save lost?", "why": "Copies are kept on other machines for safety and to share the reading work. Copying takes time: that delay is replication lag.\n\nReading from a copy is cheaper and spreads load, but during the lag it can return data older than what you just wrote.", "idea": "Read from the primary, or wait for the copy, when a user must see their own write.\n\nRead from secondaries when slightly old data is fine, like a count of likes.", "watch": ["The write landing on the primary first.", "The secondaries catching up after their lag.", "A read from a secondary before and after it caught up."], "explore": "Find the shortest wait after the write at which reading from a secondary shows the new bio.", "use": "Choosing where each read goes and how long a user may see old data.", "avoid": "Do not read your own just-written data from a lagging copy.", "costs": ["Primary-only reads put all reading work on one machine.", "Secondary reads can be stale by the replication lag, which grows under load."], "mistakes": ["Testing on a quiet laptop with no lag, then meeting stale reads in production.", "Sending a user's read straight after their write to a secondary."], "tries": [{ "say": "Read from the primary instead.", "set": { "from": "primary" }, "see": "The read shows the new bio. The primary always has the latest write." }, { "say": "Read from a secondary, but 500 ms after the write.", "set": { "wait": 500 }, "see": "The secondary has caught up by then, so the read shows the new bio. That is timing, not a promise." }, { "say": "Make the lag tiny: 50 ms.", "set": { "lag": 50 }, "see": "With little lag, the read 100 ms later already sees the new bio." }], "real": [{ "title": "MongoDB read preference", "lang": "mongosh", "code": 'db.users.find({ _id: 7 }).readPref("primary")\ndb.users.find({ _id: 7 }).readPref("secondaryPreferred")' }, { "title": "Read your own writes with a causal session", "lang": "mongosh", "code": 'const s = db.getMongo().startSession({ causalConsistency: true })\nconst users = s.getDatabase("app").users\nusers.updateOne({ _id: 7 }, { $set: { bio: "new" } }, { writeConcern: { w: "majority" } })\nusers.find({ _id: 7 }).readPref("secondary").readConcern("majority")' }], "quiz": [{ "q": "The read from a secondary showed the old bio. Was the write lost?", "opts": ["Yes", "No, the secondary had not copied it yet", "The primary rejected it"], "a": 1, "why": "The primary had the write. The secondary was behind by its replication lag." }, { "q": "Where should a read go when a user must see what they just saved?", "opts": ["Any secondary", "The primary, or a copy known to have caught up", "The fastest node"], "a": 1, "why": "Only those are sure to have the latest write." }] }, { "id": "quorum", "title": "Quorum reads and writes", "level": "Advanced", "sim": "quorum", "tags": ["quorum", "replication", "dynamo", "cassandra", "r+w>n"], "what": "With N copies, a write waits for W of them and a read asks R of them. If R + W is more than N, every read hears from at least one copy that has the latest write.", "analogy": "Five people keep the same diary. If you tell any three, and later ask any three, at least one person you ask was told.", "problem": "Each key is kept on several replicas. You want reads to see the latest write, without waiting for every replica every time.", "why": "Waiting for all replicas is slow and fails if any one is down. Waiting for one is fast and can be stale.\n\nLeaderless databases such as Cassandra let you pick numbers in between, per request.", "idea": "Choose W and R so that R + W > N. The group a write reached and the group a read asks must then share a member, and the newest timestamp among the answers wins.\n\nLower W or R for speed and failure tolerance, knowing reads may then be stale.", "watch": ["The coordinator sending a write to all N replicas but waiting only for W.", "A read waiting for the first R answers.", "The overlap box: whether the two groups must meet.", "Stale reads counted over 200 runs with random delays."], "explore": "Find the settings that still work with two replicas down. What did you give up?", "use": "Tuning a leaderless database for the right mix of speed, freshness and failure tolerance.", "avoid": "Do not assume a quorum gives full transactions; two writers can still race.", "costs": ["Higher W or R means waiting for slower replicas.", "Higher W or R means fewer failures can be tolerated."], "mistakes": ["Setting W = 1 and R = 1 and expecting reads to be up to date.", "Forgetting that a node coming back may hold old data until repair."], "tries": [{ "say": "Wait for just one replica on both sides.", "set": { "W": 1, "R": 1 }, "see": "R + W = 2 is not more than N = 3. The stage shows a run where a read was stale, and the 200 runs count how often." }, { "say": "Take one replica down with W = 2 and R = 2.", "set": { "W": 2, "R": 2, "down": "one" }, "see": "Everything still works: 2 replicas are enough for both. The down replica just misses the write." }, { "say": "Take two replicas down with W = 2 and R = 2.", "set": { "W": 2, "R": 2, "down": "two" }, "see": "Writes and reads fail: only one replica can answer, and each needs two." }], "real": [{ "title": "Cassandra", "lang": "CQL", "code": "CREATE KEYSPACE shop WITH replication = { 'class': 'SimpleStrategy', 'replication_factor': 3 };\nCONSISTENCY QUORUM;   -- 2 of 3 for this session's reads and writes\nINSERT INTO carts (id, items) VALUES ('7', 3);" }, { "title": "The rule in code", "lang": "Python", "code": "def overlaps(n, w, r):\n    return r + w > n\nprint(overlaps(3, 2, 2))   # True: QUORUM writes + QUORUM reads\nprint(overlaps(3, 1, 1))   # False: ONE + ONE can miss each other" }], "quiz": [{ "q": "N = 3, W = 2, R = 2. Is every read guaranteed to see the last successful write?", "opts": ["Yes, 2 + 2 > 3", "No", "Only if no node is down"], "a": 0, "why": "Any 2 replicas read must include one of the 2 that confirmed the write." }, { "q": "N = 3, W = 3. How many replicas can be down before writes fail?", "opts": ["0", "1", "2"], "a": 0, "why": "W = 3 needs every replica to confirm. One down replica blocks every write." }] }, { "id": "mongo-insert", "title": "Documents, collections and _id", "level": "Beginner", "sim": "mongo-insert", "tags": ["mongodb", "insert", "objectid", "_id", "collection"], "what": "MongoDB stores documents in collections. Every document has an _id that is unique in its collection; leave it out and MongoDB makes one for you.", "analogy": "A drawer of index cards. Each card can say different things, but each has a unique number stamped in the corner so you can always find it again.", "problem": "You need to save products quickly, without first agreeing on every column, and still be able to point at one exact product later.", "why": "A database needs a way to tell two records apart, even when they look the same.\n\nMongoDB uses the _id field for this, and keeps a unique index on it in every collection.", "idea": "insertOne adds one document; insertMany adds several. The collection is created the first time you insert.\n\nIf you give no _id, the driver makes an ObjectId: 12 bytes that start with the time it was made. If you give your own, it must be unique.", "watch": ["The ObjectId each document gets, and how its first digits grow with time.", "Documents of different shapes sitting in the same collection.", "What happens when a second document reuses an _id."], "explore": 'Insert a document whose _id is itself a small document, like { _id: { shop: 1, sku: 7 }, name: "Pot" }. It works, as long as it is unique.', "use": "Always: every MongoDB document has an _id. Use your own when you already have a natural unique key, such as a SKU or an email.", "avoid": "Do not use a value that can change, like a product name, as _id. An _id cannot be updated; you would have to delete and re-insert.", "costs": ["An ObjectId is 12 bytes, larger than a 4-byte number. Small in one document, noticeable in large indexes.", "Your own _id must be truly unique, or inserts start failing with duplicate key errors."], "mistakes": ['Comparing an ObjectId with its text form: "6934…" is a string, ObjectId("6934…") is not the same value.', "Assuming ObjectIds are strictly in insert order across many servers. They are roughly time-ordered, not exactly."], "tries": [{ "say": "Give your document your own text _id.", "set": { "id": "own" }, "see": "It goes in with _id 'fern-01'. No ObjectId is made for it." }, { "say": "Reuse an _id that Mint already has.", "set": { "id": "dup" }, "see": "The insert is rejected with E11000 duplicate key error, and the collection still has 2 documents." }, { "say": "Insert a document with nested fields and a list.", "set": { "doc": '{ name: "Pot", size: { cm: 20 }, colours: ["red", "blue"] }', "id": "auto" }, "see": "It goes in with the next ObjectId. Its shape is nothing like Basil's or Mint's, and that is allowed." }], "real": [{ "title": "mongosh", "lang": "mongosh", "code": 'db.products.insertOne({ name: "Basil", price: 4 })\ndb.products.insertMany([{ _id: 2, name: "Mint", price: 3 }, { _id: "fern-01", name: "Fern" }])\ndb.products.find()' }, { "title": "PyMongo", "lang": "Python", "code": 'from pymongo import MongoClient\nproducts = MongoClient()["shop"]["products"]\nresult = products.insert_one({"name": "Basil", "price": 4})\nprint(result.inserted_id)          # an ObjectId\nprint(result.inserted_id.generation_time)   # when it was made' }], "quiz": [{ "q": "You insert a document with no _id. What happens?", "opts": ["It is rejected", "MongoDB adds an ObjectId as its _id", "It is stored with _id: null"], "a": 1, "why": "Every document needs an _id, so the driver generates an ObjectId before sending it." }, { "q": "Two documents in one collection have different fields. Is that allowed?", "opts": ["Yes, unless a validator says otherwise", "No, the first document fixes the shape", "Only if both have the same _id type"], "a": 0, "why": "A collection has no fixed columns. Shape rules only exist if you add a validator." }] }, { "id": "mongo-find", "title": "Finding documents with filters", "level": "Beginner", "sim": "mongo-find", "tags": ["mongodb", "find", "filter", "query", "operators"], "what": "find() returns the documents that match a filter. A filter is a document of conditions, and all of them must be true.", "analogy": "A bouncer with a checklist. Every guest is checked against every line; only those who pass all of them get in.", "problem": "The shop has thousands of products. The page needs only cheap ones that are in stock.", "why": "Reading everything and filtering in your app wastes time and network.\n\nThe database can test each document where it lives and send back only the matches.", "idea": "Write the conditions as a document: { price: { $lt: 20 }, stock: { $gt: 0 } }.\n\nOperators start with $: $eq, $ne, $gt, $gte, $lt, $lte, $in, $nin. Several fields in one filter mean AND; use $or for OR.", "watch": ["Each document being tested, one at a time.", "Which condition makes a document fail.", "Matching documents flying into the result."], "explore": 'Try { $or: [ { cat: "tree" }, { price: { $lt: 5 } } ] } and watch documents that pass for different reasons.', "use": "Any time you want some documents, not all. Filter on the server, never in your app.", "avoid": "Do not run an unfiltered find() on a big collection to search it in code. Push the condition into the query.", "costs": ["Without an index on the filtered fields, every document is read and tested (a collection scan).", "$ne and $nin cannot use an index well: they still read most entries."], "mistakes": ['Writing { price: { "$lt": "20" } } with a string: "20" is text, and text never equals a number.', 'Expecting { cat: "herb", cat: "tree" } to mean either one. A field can appear only once; use $in.'], "tries": [{ "say": "Find one category.", "set": { "filter": '{ cat: "herb" }' }, "see": "Basil, Mint, Rosemary and Thyme match. Four of eight." }, { "say": "Use $in for several values.", "set": { "filter": '{ cat: { $in: ["tree", "plant"] } }' }, "see": "Fern, Monstera, Cactus and Olive tree match: each one's cat is in the list." }, { "say": "Use $or so a document can pass for either reason.", "set": { "filter": '{ $or: [ { cat: "tree" }, { price: { $lt: 5 } } ] }' }, "see": "Basil and Mint pass because they are cheap, Olive tree because it is a tree. Three match." }], "real": [{ "title": "mongosh", "lang": "mongosh", "code": 'db.products.find({ price: { $lt: 20 }, stock: { $gt: 0 } })\ndb.products.find({ cat: { $in: ["tree", "plant"] } })\ndb.products.countDocuments({ stock: 0 })' }, { "title": "PyMongo", "lang": "Python", "code": 'cheap = products.find({"price": {"$lt": 20}, "stock": {"$gt": 0}})\nfor p in cheap:\n    print(p["name"], p["price"])' }], "quiz": [{ "q": "{ price: { $lt: 20 }, stock: { $gt: 0 } } matches a document when…", "opts": ["either condition is true", "both conditions are true", "the first condition is true"], "a": 1, "why": "Fields listed together in one filter are combined with AND." }, { "q": "A product has no stock field. Does { stock: { $gt: 0 } } match it?", "opts": ["Yes", "No", "It raises an error"], "a": 1, "why": "A missing field is not greater than 0, so the condition is false and the document is skipped." }] }, { "id": "mongo-arrays", "title": "Querying lists and nested documents", "level": "Intermediate", "sim": "mongo-arrays", "tags": ["mongodb", "arrays", "elemMatch", "all", "dot notation"], "what": "Queries can reach inside lists and nested documents. A condition on a list matches if any element satisfies it.", "analogy": 'Asking "does anyone in this family have a bike?" instead of "does the family have a bike?". One member is enough.', "problem": "Each product has a list of ratings. You want products that ana rated 5 stars, and a simple query also finds ones she rated badly.", "why": "Lists are where documents shine, but the rules are surprising.\n\nTwo separate conditions on a list can each be met by a different element. Most of the time that is not what you meant.", "idea": 'A plain value matches if any element equals it: { tags: "outdoor" }.\n\nDot paths reach into lists of documents: "ratings.stars". $elemMatch demands that one single element pass every condition. $all needs every value present; $size counts elements.', "watch": ["Which rating satisfies each condition, highlighted inside the document.", "Documents that match the plain query but fail $elemMatch.", "How $all and $size look at the whole list."], "explore": "Compare the two ratings queries and note Mint: ana gave it 2 stars, and cy gave it 5.", "use": "Any time your documents have lists: tags, line items, ratings, addresses.", "avoid": 'Do not use two dotted conditions on the same list when you mean "one element with both". Use $elemMatch.', "costs": ["$size cannot use an index. To query list lengths often, store the count in its own field.", "Indexes on lists grow with the number of elements, not the number of documents."], "mistakes": ['Using { "ratings.user": "ana", "ratings.stars": 5 } and getting products where ana gave 2 stars.', 'Writing { tags: ["indoor"] }, which matches only a list exactly equal to ["indoor"], not lists that contain it.'], "tries": [{ "say": "Switch to $elemMatch.", "set": { "q": "elem" }, "see": "Only Basil and Cactus match: their 5-star rating is ana's. Mint, Monstera and Olive tree drop out." }, { "say": "Ask for products tagged both indoor and pet-safe.", "set": { "q": "all" }, "see": "Fern and Cactus match. Basil is pet-safe but not indoor, so it fails." }, { "say": "Ask for lists with exactly one tag.", "set": { "q": "size" }, "see": "Mint, Monstera and Olive tree match: each has a single tag." }], "real": [{ "title": "mongosh", "lang": "mongosh", "code": 'db.products.find({ ratings: { $elemMatch: { user: "ana", stars: 5 } } })\ndb.products.find({ tags: { $all: ["indoor", "pet-safe"] } })\ndb.products.find({ "ratings.stars": { $gte: 4 } })' }, { "title": "PyMongo", "lang": "Python", "code": 'q = {"ratings": {"$elemMatch": {"user": "ana", "stars": 5}}}\nnames = [p["name"] for p in products.find(q, {"name": 1, "_id": 0})]' }], "quiz": [{ "q": '{ tags: "indoor" } where tags is a list matches when…', "opts": ['the list is exactly ["indoor"]', 'the list contains "indoor"', "never"], "a": 1, "why": "A plain value is compared with each element; one equal element is enough." }, { "q": "Why use $elemMatch?", "opts": ["It is faster", "So one element must pass all the conditions", "Plain conditions cannot reach into lists"], "a": 1, "why": "Without it, each condition may be satisfied by a different element of the list." }] }, { "id": "mongo-shape", "title": "Sort, skip, limit and projection", "level": "Beginner", "sim": "mongo-shape", "tags": ["mongodb", "sort", "limit", "skip", "projection", "pagination"], "what": "A cursor can sort the results, skip some, limit how many come back, and keep only the fields you need.", "analogy": "A librarian who puts the books in order, skips the first shelf, hands you three, and tears off the covers you did not ask for.", "problem": "A product page shows three items at a time, cheapest first, and only needs the name and price.", "why": "Sending every field of every document is slow and wasteful.\n\nPaging and projection keep the answer small, so the page loads fast.", "idea": "sort({ price: 1 }) orders ascending, -1 descending. skip(n) passes over n, limit(n) keeps n.\n\nThe server always applies them in that order: sort, skip, limit. A projection like { name: 1, price: 1, _id: 0 } keeps only those fields.", "watch": ["Documents sliding into sorted order.", "Which documents skip passes over for the page you chose.", "Fields disappearing when the projection is applied."], "explore": "Go to page 3 and note that only 2 products are left. Then sort by name instead.", "use": "Lists, search results, feeds: anything shown a page at a time.", "avoid": "Avoid big skip values on large collections. Page by remembering the last value you showed instead.", "costs": ["skip(n) still walks past n documents, so deep pages get slower.", "Sorting without an index means sorting in memory, which costs time and memory on big results."], "mistakes": ["Paging without a sort: the order is not guaranteed, so items repeat or vanish between pages.", "Mixing 1 and 0 in one projection (except for _id): MongoDB rejects it."], "tries": [{ "say": "Show the first page.", "set": { "page": 1 }, "see": "No skip step: limit keeps the three cheapest, Mint, Basil and Thyme." }, { "say": "Sort dearest first.", "set": { "sort": "-price" }, "see": "Olive tree, Monstera and Fern lead; page 2 shows Cactus, Rosemary and Thyme." }, { "say": "Keep every field.", "set": { "proj": "all" }, "see": "The last step sends whole documents, _id and stock included." }], "real": [{ "title": "mongosh", "lang": "mongosh", "code": "db.products.find({}, { name: 1, price: 1, _id: 0 }).sort({ price: 1 }).skip(3).limit(3)\n// faster deep pages: continue after the last price you showed\ndb.products.find({ price: { $gt: 5 } }).sort({ price: 1 }).limit(3)" }, { "title": "PyMongo", "lang": "Python", "code": 'page = (products.find({}, {"name": 1, "price": 1, "_id": 0})\n        .sort("price", 1).skip(3).limit(3))\nprint(list(page))' }], "quiz": [{ "q": "You write .limit(3).sort({ price: 1 }). What comes back?", "opts": ["Three random documents, then sorted", "The three cheapest", "An error"], "a": 1, "why": "The server always sorts before it limits, whatever order you chain the calls in." }, { "q": "Why is skip(100000) slow?", "opts": ["It sorts twice", "It still walks past 100,000 documents", "It reads every field"], "a": 1, "why": "Skipped documents are not free; the server has to step over each one." }] }, { "id": "mongo-update", "title": "Update operators", "level": "Beginner", "sim": "mongo-update", "tags": ["mongodb", "update", "$set", "$inc", "$push", "$addToSet"], "what": "updateOne and updateMany change fields in place with operators such as $set, $inc, $push and $addToSet.", "analogy": "Correcting one line on a form with a pen, instead of filling out the whole form again.", "problem": `One sale ends: every herb's stock goes down by one and gets a "sale" tag. Rewriting each whole document from the app is slow and can overwrite someone else's change.`, "why": "Read-change-write from the app leaves a gap where another request can change the same document.\n\nUpdate operators run on the server, on one document at a time, so each change is applied safely.", "idea": "$set sets a field, $unset removes it, $inc adds to a number, $push appends to a list, $addToSet appends only if missing, $pull removes from a list.\n\nThe reply says how many documents matched and how many were actually modified.", "watch": ["Which documents the filter picks.", "The changed fields lighting up in each document.", "matchedCount and modifiedCount after running the same update twice."], "explore": 'Use { $set: { cat: "herb" } } on the herbs: it matches 4 and modifies 0, because nothing changed.', "use": "Any change to existing documents: counters, status changes, adding to lists.", "avoid": "Do not send a plain document as the update; that replaces the whole document. Use operators.", "costs": ["updateMany touches every match. On a large collection, filter on an indexed field.", "$push on a list that keeps growing makes the document grow toward the 16 MB limit."], "mistakes": ["Retrying an $inc after a timeout and counting twice.", "Using updateOne and expecting every match to change."], "tries": [{ "say": "Change only the first match.", "set": { "many": "one" }, "see": "updateOne finds 4 herbs but changes only Basil. matchedCount 1, modifiedCount 1." }, { "say": "Set a value the documents already have.", "set": { "upd": '{ $set: { cat: "herb" } }' }, "see": "matchedCount 4, modifiedCount 0: nothing needed changing, so nothing was written." }, { "say": "Remove a tag from every product.", "set": { "filter": "{}", "upd": '{ $pull: { tags: "kitchen" } }' }, "see": "Basil, Mint, Rosemary and Thyme lose their kitchen tag. Running it again modifies 0." }], "real": [{ "title": "mongosh", "lang": "mongosh", "code": 'db.products.updateMany({ cat: "herb" }, { $inc: { stock: -1 }, $addToSet: { tags: "sale" } })\ndb.products.updateOne({ _id: 7 }, { $set: { price: 79 } })\ndb.products.updateOne({ _id: 7 }, { $pull: { tags: "outdoor" } })' }, { "title": "PyMongo", "lang": "Python", "code": 'r = products.update_many({"cat": "herb"},\n                         {"$inc": {"stock": -1}, "$addToSet": {"tags": "sale"}})\nprint(r.matched_count, r.modified_count)' }], "quiz": [{ "q": "Which operator is safe to retry without changing the result?", "opts": ["$inc", "$push", "$addToSet"], "a": 2, "why": "$addToSet adds a value only if it is missing, so a second run changes nothing." }, { "q": "matchedCount is 4 and modifiedCount is 0. What happened?", "opts": ["The update failed", "Four matched but already had those values", "Nothing matched"], "a": 1, "why": "MongoDB skips writing documents that the update would leave unchanged." }] }, { "id": "mongo-upsert-delete", "title": "Upserts and deletes", "level": "Beginner", "sim": "mongo-upsert-delete", "tags": ["mongodb", "upsert", "delete", "deleteMany"], "what": "An upsert updates a matching document or inserts a new one if none matches. deleteOne and deleteMany remove documents.", "analogy": `"Change Sage's price, or add Sage to the list if it is not there yet", said in one sentence.`, "problem": "Prices arrive from a supplier feed. Some products are new and some already exist, and you do not want two calls for each.", "why": "Checking first and then inserting takes two round trips, and another request can sneak in between.\n\nUpsert does both in one operation. Deletes need the same care: they are permanent.", "idea": "Add { upsert: true } to an update. If nothing matches, MongoDB builds a document from the filter's equality fields plus the update.\n\ndeleteOne removes the first match; deleteMany removes all matches.", "watch": ["A new document appearing when the filter finds nothing.", "An existing document being updated instead when it does match.", "Matched documents falling away on delete."], "explore": "Compare the two upserts: the same call either inserts or updates, depending on the data.", "use": 'Syncing from a feed, counters keyed by date, "save" buttons that work for new and old records.', "avoid": "Avoid deleteMany with a filter you have not run as a find() first.", "costs": ["Two upserts racing on a field without a unique index can both insert.", "Deletes leave space that is reused later; the files on disk do not shrink right away."], "mistakes": ["deleteMany({}) on the wrong collection: it removes every document.", "Upserting with a range filter like { price: { $gt: 5 } }; only equality fields are copied into the new document."], "tries": [{ "say": "Upsert a product that already exists.", "set": { "op": "old" }, "see": "Mint is found and its price becomes 7. Still 8 documents, upsertedId null." }, { "say": "Delete every product that is out of stock.", "set": { "op": "many" }, "see": "Fern and Rosemary have stock 0. Both fall away; deletedCount 2." }, { "say": "Delete just one herb.", "set": { "op": "one" }, "see": "Four herbs match but only Basil is deleted; deletedCount 1." }], "real": [{ "title": "mongosh", "lang": "mongosh", "code": 'db.products.updateOne({ name: "Sage" }, { $set: { cat: "herb", price: 7 } }, { upsert: true })\ndb.products.deleteMany({ stock: 0 })' }, { "title": "PyMongo", "lang": "Python", "code": 'products.update_one({"name": "Sage"}, {"$set": {"cat": "herb", "price": 7}}, upsert=True)\nprint(products.delete_many({"stock": 0}).deleted_count)' }], "quiz": [{ "q": "An upsert's filter matches nothing. What happens?", "opts": ["Nothing", "A new document is inserted", "An error"], "a": 1, "why": "That is what upsert means: update if found, insert if not." }, { "q": "How do you stop two concurrent upserts from inserting twice?", "opts": ["Use deleteMany first", "Add a unique index on the upsert field", "Use updateMany"], "a": 1, "why": "With a unique index the second insert fails, and the driver can retry it as an update." }] }, { "id": "mongo-model", "title": "Embed or reference?", "level": "Intermediate", "sim": "mongo-model", "tags": ["mongodb", "data modeling", "embedding", "references", "16MB"], "what": "Related data can live inside one document (embedded) or in separate documents that point at each other (referenced).", "analogy": 'A recipe card with the ingredient list written on it, or a card that says "see the ingredients binder, page 12".', "problem": "A blog post and its comments. Most posts get a few comments; a viral one gets hundreds of thousands.", "why": "Embedding makes the common read one fast lookup. But a document can only hold 16 MB, and every change rewrites it.\n\nThe right choice depends on how the data is read and how big it can grow.", "idea": "Embed what is read together and stays small: an order's lines, a user's addresses.\n\nReference what grows without limit or is shared by many: comments on a popular post, a product used in many orders.", "watch": ["The document's size, computed exactly from BSON rules, against the 16 MB line.", "How many documents and bytes each design reads to show the latest comments.", "What adding one comment costs in each design."], "explore": "Drag the comment count to 300,000 with embedding and watch the update get refused.", "use": "Embed one-to-few. Reference one-to-many-thousands and many-to-many.", "avoid": "Never embed a list that can grow forever, like all events, logs or comments.", "costs": ["Embedded data is duplicated if it appears in many places, and every copy must be updated.", "References need a second query or $lookup on every read that wants both sides."], "mistakes": ["Embedding all comments in the post because it is easy at first.", "Splitting data that is always read together into many collections, then joining it on every request."], "tries": [{ "say": "Store comments in their own collection.", "set": { "design": "ref" }, "see": "The latest 10 comments cost 2 queries and 11 small documents, however many comments exist." }, { "say": "Make the post go viral with embedding.", "set": { "design": "embed", "n": 3e5 }, "see": "The document is over 16 MB, so adding one more comment is refused with BSONObjectTooLarge." }], "real": [{ "title": "Embedded", "lang": "mongosh", "code": 'db.posts.insertOne({ _id: 1, title: "Our spring garden",\n  comments: [{ by: "ana", text: "Lovely!" }] })\ndb.posts.updateOne({ _id: 1 }, { $push: { comments: { by: "ben", text: "Wow" } } })' }, { "title": "Referenced", "lang": "mongosh", "code": 'db.comments.createIndex({ postId: 1, at: -1 })\ndb.comments.insertOne({ postId: 1, by: "ben", text: "Wow", at: new Date() })\ndb.comments.find({ postId: 1 }).sort({ at: -1 }).limit(10)' }], "quiz": [{ "q": "What is the largest a single MongoDB document can be?", "opts": ["1 MB", "16 MB", "No limit"], "a": 1, "why": "BSON documents are capped at 16 MB, so unbounded lists must live elsewhere." }, { "q": "An order and its 3 line items, always shown together. Embed or reference?", "opts": ["Embed", "Reference", "Neither"], "a": 0, "why": "They are read together and the list is small and bounded." }] }, { "id": "mongo-validate", "title": "Schema validation", "level": "Intermediate", "sim": "mongo-validate", "tags": ["mongodb", "validation", "jsonSchema", "data quality"], "what": "A collection can have a validator, a $jsonSchema rulebook that every insert and update must pass.", "analogy": "A form that will not submit until the required boxes are filled and the numbers make sense.", "problem": "A bug sends a product with a negative price. Nothing stops it, and the sales report quietly goes wrong.", "why": "Flexible documents do not mean any document is fine.\n\nA validator keeps the flexibility you want and blocks the shapes you never want.", "idea": "Create the collection with validator: { $jsonSchema: { required: [...], properties: { ... } } }.\n\nEach property can set bsonType, minimum, maximum, enum and minLength. A failing write is rejected with a reason.", "watch": ["The rules the validator checks.", "Your document bouncing off with the exact rule it broke.", "How a bad document skews a simple average when nothing guards the door."], "explore": 'Insert { name: "X", price: 5 } and see which rule a one-letter name breaks.', "use": "Fields every reader relies on: prices, required ids, status values from a fixed list.", "avoid": "Do not try to encode every business rule. Keep the validator to shape and range checks.", "costs": ["Every write is checked, which adds a little work per insert and update.", "Turning a validator on over old, messy data rejects updates to those documents until they are fixed."], "mistakes": ["Adding a validator and forgetting old documents already break it.", 'Using bsonType "int" for prices that are sent as decimals.'], "tries": [{ "say": "Remove the validator.", "set": { "guard": "none" }, "see": "The negative price is accepted, and the average price drops to 19.89." }, { "say": "Leave out the price.", "set": { "doc": '{ name: "Sage" }' }, "see": "Rejected: price is required." }, { "say": "Insert a valid product.", "set": { "doc": '{ name: "Sage", price: 7, tags: ["kitchen"] }' }, "see": "Accepted: it passes every rule, and the average price becomes 21." }], "real": [{ "title": "mongosh", "lang": "mongosh", "code": 'db.createCollection("products", { validator: { $jsonSchema: {\n  bsonType: "object", required: ["name", "price"],\n  properties: { name: { bsonType: "string", minLength: 2 },\n                price: { bsonType: "number", minimum: 0 } } } } })' }, { "title": "PyMongo", "lang": "Python", "code": 'from pymongo.errors import WriteError\ntry:\n    products.insert_one({"name": "Sage", "price": -3})\nexcept WriteError as e:\n    print(e.details["errInfo"])   # which rule failed' }], "quiz": [{ "q": "What does a validator do with a document that breaks a rule?", "opts": ["Fixes it", "Rejects the write", "Stores it in another collection"], "a": 1, "why": 'With the default validationAction "error", the insert or update is refused.' }, { "q": "Does a validator make MongoDB need a fixed set of columns?", "opts": ["Yes", "No, documents can still have extra fields unless you forbid them"], "a": 1, "why": "Rules apply only to what you list; other fields are allowed unless additionalProperties is false." }] }, { "id": "mongo-index", "title": "Indexes: COLLSCAN and IXSCAN", "level": "Intermediate", "sim": "mongo-index", "tags": ["mongodb", "index", "explain", "collscan", "ixscan", "performance"], "what": "An index is a sorted list of one field's values, each pointing at its document. With one, a query reads only the documents it needs.", "analogy": 'The index at the back of a book. Instead of reading every page for "Pune", you look up P and turn straight to pages 12 and 87.', "problem": "Searching 120 products by price reads all 120 to return 14. At a million products, every search reads a million documents.", "why": "A collection scan grows with the whole collection. Users wait, and the server works for nothing.\n\nAn index makes the work grow with the size of the answer instead.", "idea": 'createIndex({ price: 1 }) builds the sorted list. The planner then walks only the range of entries that match, and fetches those documents.\n\nexplain("executionStats") shows the plan (COLLSCAN or IXSCAN), keys examined and documents examined.', "watch": ["Every document lighting up during a COLLSCAN.", "The narrow slice of index entries an IXSCAN walks.", "Documents examined compared with documents returned."], "explore": "Build the index on cat but query by price: the index is there, yet it cannot help.", "use": "Fields you filter or sort on often, in collections that are more than a few thousand documents.", "avoid": "Do not index every field. Each index slows every insert and takes memory.", "costs": ["Every insert, update and delete must also update each index.", "Indexes take memory; ones that do not fit in RAM are much slower."], "mistakes": ["Adding an index and never checking explain() to see if it is used.", "Indexing a field with only two values, like a true/false flag, which barely narrows anything."], "tries": [{ "say": "Add an index on price.", "set": { "ix": "price" }, "see": "IXSCAN: 15 keys walked, 14 documents examined, 14 returned. The other 106 are never touched." }, { "say": "Index cat but keep the price query.", "set": { "ix": "cat" }, "see": "Still a COLLSCAN of all 120: an index on cat cannot answer a question about price." }, { "say": "Grow the collection without an index.", "set": { "n": 400 }, "see": "The COLLSCAN now examines 400 documents for the same kind of answer." }], "real": [{ "title": "mongosh", "lang": "mongosh", "code": 'db.products.createIndex({ price: 1 })\ndb.products.find({ price: { $gte: 90 } }).explain("executionStats")\ndb.products.getIndexes()' }, { "title": "PyMongo", "lang": "Python", "code": 'products.create_index("price")\nplan = products.find({"price": {"$gte": 90}}).explain()\nprint(plan["executionStats"]["totalDocsExamined"])' }], "quiz": [{ "q": "explain() shows COLLSCAN. What does that mean?", "opts": ["The query used an index", "Every document was read", "The query failed"], "a": 1, "why": "COLLSCAN is a full collection scan: no index helped." }, { "q": "What does an index cost?", "opts": ["Nothing", "Slower writes and more memory", "Slower reads"], "a": 1, "why": "Each write must also update every index, and indexes live in memory." }] }, { "id": "mongo-esr", "title": "Compound indexes and the ESR rule", "level": "Advanced", "sim": "mongo-esr", "tags": ["mongodb", "compound index", "ESR", "sort", "explain"], "what": "A compound index sorts by several fields in order. The order of those fields decides which queries it serves well.", "analogy": 'A phone book sorted by city, then surname, then first name. Great for "Smiths in Pune", useless for "everyone called Ana".', "problem": "Show herbs with at least 20 in stock, cheapest first. Three different indexes give three very different costs.", "why": "A query mixes kinds of conditions: exact matches, a sort order and ranges.\n\nPut them in the wrong order and the database either reads too much or has to sort everything in memory.", "idea": "The ESR rule: Equality fields first, then Sort fields, then Range fields.\n\nWith { cat: 1, price: 1, stock: 1 }, the herb slice is already in price order, so no sort is needed.", "watch": ["The slice of index entries each order walks.", "Keys examined under each index.", "Whether a sort in memory is needed."], "explore": "Compare ESR and ERS: ERS reads fewer keys but must sort in memory.", "use": "Queries that combine an exact match, a sort and a range: lists, feeds, dashboards.", "avoid": "Do not start an index with a range field when other fields are exact matches.", "costs": ["ESR may read a few extra keys to avoid the sort.", "Each compound index is its own structure; many of them slow writes down."], "mistakes": ["Ordering index fields by how often they appear instead of by Equality, Sort, Range.", "Expecting { a: 1, b: 1 } to help a query on b alone. It does not: b is sorted only within each a."], "tries": [{ "say": "Put the range before the sort (E, R, S).", "set": { "ix": "ers" }, "see": "Only 9 keys are walked, but the 8 results must be sorted in memory." }, { "say": "Start with the range field.", "set": { "ix": "rse" }, "see": "33 keys walked across every category, and still a sort in memory." }], "real": [{ "title": "mongosh", "lang": "mongosh", "code": 'db.products.createIndex({ cat: 1, price: 1, stock: 1 })\ndb.products.find({ cat: "herb", stock: { $gte: 20 } })\n  .sort({ price: 1 }).explain("executionStats")' }, { "title": "PyMongo", "lang": "Python", "code": 'products.create_index([("cat", 1), ("price", 1), ("stock", 1)])\ncur = products.find({"cat": "herb", "stock": {"$gte": 20}}).sort("price", 1)' }], "quiz": [{ "q": "In the ESR rule, which fields go first?", "opts": ["Range", "Sort", "Equality"], "a": 2, "why": "Exact matches narrow the slice the most, so they lead." }, { "q": "Why prefer ESR over ERS when both work?", "opts": ["It reads fewer keys", "It avoids sorting in memory", "It uses less disk"], "a": 1, "why": "ERS can read fewer keys, but the in-memory sort blocks until every match is collected." }] }, { "id": "mongo-multikey", "title": "Multikey and unique indexes", "level": "Intermediate", "sim": "mongo-multikey", "tags": ["mongodb", "multikey", "unique", "index", "duplicates"], "what": "An index on a list field holds one entry per element (multikey). A unique index refuses two documents with the same key.", "analogy": "A recipe index that lists a recipe under every ingredient it uses; and a coat check that refuses a second ticket with the same number.", "problem": "You search products by tag, and you must never sell two products with the same name.", "why": 'Lists need special indexing so any one element can be found quickly.\n\nUniqueness checked in your app has a race: two requests can both see "no Mint yet" and both insert one.', "idea": "createIndex({ tags: 1 }) becomes multikey automatically when tags holds lists.\n\ncreateIndex({ name: 1 }, { unique: true }) makes the database itself reject duplicates, even when requests arrive together.", "watch": ["Entry counts: more index entries than documents for a list field.", "The duplicate insert bouncing off the unique index.", "A unique index that cannot be built because duplicates already exist."], "explore": "Count the entries for the tags index and compare with the number of tags in all documents.", "use": "Multikey: tags, categories, lists of ids. Unique: emails, usernames, SKUs.", "avoid": "Avoid multikey indexes on lists that can hold thousands of elements.", "costs": ["Each element is an index entry, so long lists make big indexes and slow writes.", "A unique index must check for an existing key on every insert."], "mistakes": ["Adding a unique index after duplicates exist, and being surprised that it fails.", "Putting two list fields in one compound index; MongoDB refuses documents where both are lists."], "tries": [{ "say": "Make the name unique and insert a second Mint.", "set": { "case": "unique" }, "see": "The insert fails with E11000 duplicate key error. Sage, a new name, goes in." }, { "say": "Try to add the unique index after a duplicate exists.", "set": { "case": "late" }, "see": "Building the index fails because there are already two Basils." }], "real": [{ "title": "mongosh", "lang": "mongosh", "code": 'db.products.createIndex({ tags: 1 })\ndb.products.createIndex({ name: 1 }, { unique: true })\ndb.products.find({ tags: "pet-safe" }).explain("executionStats")' }, { "title": "PyMongo", "lang": "Python", "code": 'from pymongo.errors import DuplicateKeyError\nproducts.create_index("name", unique=True)\ntry:\n    products.insert_one({"name": "Mint"})\nexcept DuplicateKeyError:\n    print("already have Mint")' }], "quiz": [{ "q": "8 products with 13 tags between them. How many entries in a { tags: 1 } index?", "opts": ["8", "13", "1"], "a": 1, "why": "A multikey index has one entry per element." }, { "q": "Why use a unique index instead of checking in your app?", "opts": ["It is the only way to sort", "It closes the race between two inserts", "It makes reads faster"], "a": 1, "why": "Two app servers can check at the same moment; the index rejects the second write." }] }, { "id": "mongo-agg", "title": "The aggregation pipeline", "level": "Intermediate", "sim": "mongo-agg", "tags": ["mongodb", "aggregation", "$group", "$match", "pipeline"], "what": "aggregate() sends documents through a list of stages. Each stage filters, groups, sorts or reshapes them and passes the result on.", "analogy": "A conveyor belt in a sorting office: one station throws out junk mail, the next sorts letters into piles by city, the last counts each pile.", "problem": "The owner wants paid revenue per city, biggest first. find() can filter, but it cannot add up.", "why": "Reports need sums, averages and counts across many documents.\n\nDoing it in the database sends back three numbers instead of thousands of orders.", "idea": "Stages run in order: $match filters, $group collects documents into piles by an _id expression and computes accumulators ($sum, $avg, $max), $sort orders the result.\n\nPut $match first so later stages see fewer documents.", "watch": ["Documents failing $match and dropping out.", "Documents flying into piles by city in $group.", "Each pile collapsing into one result document."], "explore": "Remove the $match stage and see refunded and pending orders count towards the totals.", "use": "Reports, dashboards, counts per category, reshaping data for an API.", "avoid": "Avoid putting $group or $sort before $match on big collections; they then work on everything.", "costs": ["$group and $sort hold their input in memory; big ones spill to disk and slow down.", "Only an early $match or $sort can use an index."], "mistakes": ['Writing "$amount" without the dollar sign: "amount" is the text amount, not the field.', "Expecting $group to keep the order of its input."], "tries": [{ "say": "Count orders per status instead.", "set": { "pipe": '[ { $group: { _id: "$status", n: { $sum: 1 } } }, { $sort: { n: -1 } } ]' }, "see": "Three piles: paid with 6, refunded with 1, pending with 1." }, { "say": "Average paid order per city.", "set": { "pipe": '[ { $match: { status: "paid" } }, { $group: { _id: "$city", avg: { $avg: "$amount" } } } ]' }, "see": "Pune averages 27.5, Lagos 23.33…, Oslo 90." }], "real": [{ "title": "mongosh", "lang": "mongosh", "code": 'db.orders.aggregate([\n  { $match: { status: "paid" } },\n  { $group: { _id: "$city", total: { $sum: "$amount" }, orders: { $sum: 1 } } },\n  { $sort: { total: -1 } }\n])' }, { "title": "PyMongo", "lang": "Python", "code": 'pipeline = [{"$match": {"status": "paid"}},\n            {"$group": {"_id": "$city", "total": {"$sum": "$amount"}}},\n            {"$sort": {"total": -1}}]\nfor row in orders.aggregate(pipeline):\n    print(row["_id"], row["total"])' }], "quiz": [{ "q": "Which stage should usually come first?", "opts": ["$group", "$sort", "$match"], "a": 2, "why": "$match shrinks the input for every later stage and can use an index." }, { "q": "In $group, what does _id decide?", "opts": ["The output order", "Which pile each document joins", "Which documents are dropped"], "a": 1, "why": "Documents with the same _id expression value end up in the same group." }] }, { "id": "mongo-lookup", "title": "Joining with $lookup and $unwind", "level": "Intermediate", "sim": "mongo-lookup", "tags": ["mongodb", "$lookup", "$unwind", "join", "aggregation"], "what": "$lookup copies matching documents from another collection into each document as a list. $unwind turns that list into separate documents.", "analogy": "Clipping each customer's contact card to their order slip, then making one slip per card.", "problem": "Orders store only customerId. The invoice page needs the customer's name and city too.", "why": "Referenced data has to be brought together at read time.\n\n$lookup does it inside the database, in one request, instead of one extra query per order.", "idea": '{ $lookup: { from: "customers", localField: "customerId", foreignField: "_id", as: "customer" } } adds a list called customer.\n\n{ $unwind: "$customer" } makes it a plain sub-document. With preserveNullAndEmptyArrays, orders with no match are kept.', "watch": ["The customer each order finds, highlighted on the right.", "An order with no customer getting an empty list.", "What plain $unwind does to that order."], "explore": "Delete customer c3, then compare plain $unwind with the version that keeps unmatched orders.", "use": "Occasional joins in reports and admin pages, or to combine referenced data for one response.", "avoid": "If every page view needs the join, consider embedding the few fields you show instead.", "costs": ["One search in the other collection per input document; index foreignField.", "Large joined lists can push a document past 16 MB inside the pipeline."], "mistakes": ["Forgetting that $lookup always returns a list, even for one match.", "Using plain $unwind and silently losing orders with no customer."], "tries": [{ "say": "Delete customer c3.", "set": { "data": "gone" }, "see": "Order 204 gets an empty customer list, and plain $unwind drops it: 3 orders come out." }, { "say": "Keep unmatched orders.", "set": { "data": "gone", "unwind": "keep" }, "see": "All 4 orders come out; order 204 simply has no customer field, like a left join." }], "real": [{ "title": "mongosh", "lang": "mongosh", "code": 'db.orders.aggregate([\n  { $lookup: { from: "customers", localField: "customerId", foreignField: "_id", as: "customer" } },\n  { $unwind: { path: "$customer", preserveNullAndEmptyArrays: true } }\n])' }, { "title": "PyMongo", "lang": "Python", "code": 'rows = orders.aggregate([\n    {"$lookup": {"from": "customers", "localField": "customerId",\n                 "foreignField": "_id", "as": "customer"}},\n    {"$unwind": "$customer"}])' }], "quiz": [{ "q": "What does $lookup put into each document?", "opts": ["One matching document", "A list of matching documents", "Only the matching _id"], "a": 1, "why": "The as field is always a list, empty if nothing matched." }, { "q": "Plain $unwind on an empty list does what?", "opts": ["Keeps the document", "Drops the document", "Raises an error"], "a": 1, "why": "No elements means no output documents, unless preserveNullAndEmptyArrays is true." }] }, { "id": "mongo-replica", "title": "Replica sets and write concern", "level": "Advanced", "sim": "mongo-replica", "tags": ["mongodb", "replica set", "election", "write concern", "rollback"], "what": "A replica set keeps copies of the data on several servers. One primary takes writes; secondaries copy its log and elect a new primary if it fails.", "analogy": "A teacher writing on the board while two students copy it into notebooks. If the teacher leaves, the student with the most complete notes takes over.", "problem": "The server holding your data crashes. You need the shop to keep running, and you must not lose orders customers were told were saved.", "why": 'One server is one failure away from downtime.\n\nBut copying takes time, so what "saved" means depends on how many copies exist when the app is told ok.', "idea": `Secondaries apply the primary's oplog a little behind. If the primary goes silent, a majority elects the most up-to-date member.

Write concern w: 1 answers after the primary alone has the write; w: "majority" waits until most members do.`, "watch": ["The write that only the crashing primary had.", "The election and the new primary.", "The old primary coming back and rolling back its lost write."], "explore": 'Raise the lag and watch the w: "majority" acknowledgement take longer.', "use": "Every production MongoDB deployment: three members is the usual minimum.", "avoid": "Do not use w: 1 for writes you cannot afford to lose, like payments.", "costs": ['w: "majority" adds the time for a secondary to copy each write.', "Reading from secondaries can return slightly old data."], "mistakes": ["Running two members only: if one fails, the other cannot reach a majority to elect itself.", "Treating an acknowledged w: 1 write as durable across failover."], "tries": [{ "say": 'Use w: "majority".', "set": { "w": "majority" }, "see": "Each write waits for a secondary. Nothing is rolled back, and the final stock is 23 on every member." }, { "say": "Make replication slow.", "set": { "lag": 400 }, "see": "With w: 1 the stock = 24 write is still lost, and the old primary rolls it back when it returns." }], "real": [{ "title": "mongosh", "lang": "mongosh", "code": 'rs.status()\ndb.orders.insertOne({ item: "Basil" }, { writeConcern: { w: "majority", wtimeout: 5000 } })' }, { "title": "PyMongo", "lang": "Python", "code": 'from pymongo import WriteConcern\nsafe = db.get_collection("orders", write_concern=WriteConcern(w="majority"))\nsafe.insert_one({"item": "Basil"})' }], "quiz": [{ "q": 'With w: 1, the app gets "ok" when…', "opts": ["every member has the write", "a majority has it", "the primary alone has it"], "a": 2, "why": "w: 1 waits only for the primary, so a failover can lose the write." }, { "q": "Why do replica sets usually have three members?", "opts": ["For faster writes", "So two can still form a majority if one fails", "MongoDB requires exactly three"], "a": 1, "why": "An election needs a majority; two of three still have one." }] }, { "id": "mongo-shard", "title": "Sharding and the shard key", "level": "Advanced", "sim": "mongo-shard", "tags": ["mongodb", "sharding", "shard key", "hot shard", "mongos"], "what": "Sharding splits one collection across several replica sets (shards) by a shard key. A router, mongos, sends each request to the right shard.", "analogy": 'A post office split into counters by surname: A to H, I to P, Q to Z. Fine for names, terrible if every letter that day is for "Zhang".', "problem": "Orders outgrow one server. You split them over three shards, but the new shards sit idle while one is overwhelmed.", "why": "The shard key decides where every new document goes and which shards each query must ask.\n\nA key that only grows, like a date, sends every insert to the last range.", "idea": "Ranged keys keep nearby values together, good for range queries. Hashed keys spread inserts evenly but scatter ranges.\n\nQueries that include the shard key are targeted to one shard; others ask every shard (scatter-gather).", "watch": ["Each new order flying from the router to its shard.", "One shard turning red when every insert lands there.", "How many shards a query has to ask."], "explore": "Compare the ranged date key with the hashed one, then query by a field that is not the shard key.", "use": "When one replica set cannot hold the data or take the write load any more.", "avoid": "Do not shard early. It adds servers, a router and harder operations.", "costs": ["Queries without the shard key ask every shard and wait for the slowest.", "Changing a shard key later means moving data; choose carefully."], "mistakes": ["Sharding on a timestamp or auto-increment id and getting one hot shard.", "Choosing a key with few values, like country, so chunks cannot be split."], "tries": [{ "say": "Hash the date instead.", "set": { "key": "hash" }, "see": "The six new orders spread 2, 2, 2 across the shards." }, { "say": "Query by a field that is not the shard key.", "set": { "q": "other" }, "see": "The router asks all three shards and merges the answers: a scatter-gather query." }], "real": [{ "title": "mongosh", "lang": "mongosh", "code": 'sh.enableSharding("shop")\nsh.shardCollection("shop.orders", { customerId: 1, orderDate: 1 })\ndb.orders.find({ customerId: "c34" }).explain()   // which shards were asked' }, { "title": "Hashed key", "lang": "mongosh", "code": 'sh.shardCollection("shop.events", { deviceId: "hashed" })' }], "quiz": [{ "q": "Sharding by an ever-increasing date sends new inserts…", "opts": ["evenly to all shards", "to the shard with the newest range", "to a random shard"], "a": 1, "why": "Every new date is above all existing ones, so it falls in the last chunk." }, { "q": "A query does not include the shard key. What does mongos do?", "opts": ["Rejects it", "Asks every shard", "Asks the primary shard only"], "a": 1, "why": "Without the key it cannot know where matches live, so it scatters and gathers." }] }, { "id": "ddb-table", "title": "Tables, items and the primary key", "level": "Beginner", "sim": "ddb-table", "tags": ["dynamodb", "partition key", "sort key", "primary key", "putitem"], "what": "A DynamoDB table holds items. Each item is found by its primary key: a partition key alone, or a partition key plus a sort key.", "analogy": "A row of filing cabinets. The partition key picks the cabinet; the sort key is the order of the folders inside it.", "problem": "You must store millions of orders and fetch any one, or one customer's, in a few milliseconds, at any size.", "why": "DynamoDB spreads a table over many partitions by hashing the partition key. That is how it stays fast at any size.\n\nBut it means every lookup starts from the key. The key is the most important design decision you make.", "idea": "Declare only the key when you create the table. Every other attribute is free-form, item by item.\n\nWith a sort key, many items can share one partition key: they are stored together, sorted. Without one, the partition key alone must be unique.", "watch": ["Which partition each customer's orders land in.", "A second order for ana: a new item, or a replacement?", "What GetItem does when you give it only part of the key."], "explore": "Switch the key to customer only and count how many orders survive. Then switch back and see the same 12 orders kept.", "use": "Every table. Pick a partition key with many distinct values that your app always knows when it reads.", "avoid": "Do not pick a partition key that is not unique per item unless you also have a sort key. PutItem will replace items silently.", "costs": ["The key cannot be changed after the table is created. A new key means a new table and a copy.", "Questions that do not start from the key need an index or a Scan."], "mistakes": ["Thinking PutItem fails when the key already exists. It replaces the item unless you add a condition.", "Choosing a partition key with few values, like a status. A few keys means a few busy partitions."], "tries": [{ "say": "Make the primary key just customer.", "set": { "key": "pk" }, "see": "ana's February order replaces her January one with no error, and only 4 items survive out of 12 orders." }, { "say": "Use customer + placed, and watch the last GetItem.", "set": { "key": "pksk" }, "see": "All 12 orders are kept, and GetItem with only customer is rejected because placed is missing." }], "real": [{ "title": "AWS CLI", "lang": "AWS CLI", "code": `aws dynamodb create-table --table-name Orders \\
  --attribute-definitions AttributeName=customer,AttributeType=S AttributeName=placed,AttributeType=S \\
  --key-schema AttributeName=customer,KeyType=HASH AttributeName=placed,KeyType=RANGE \\
  --billing-mode PAY_PER_REQUEST
aws dynamodb put-item --table-name Orders \\
  --item '{"customer":{"S":"ana"},"placed":{"S":"2025-01-14#o101"},"total":{"N":"40"}}' ` }, { "title": "boto3", "lang": "Python", "code": 'import boto3\norders = boto3.resource("dynamodb").Table("Orders")\norders.put_item(Item={"customer": "ana", "placed": "2025-01-14#o101", "total": 40})\nitem = orders.get_item(Key={"customer": "ana", "placed": "2025-01-14#o101"}).get("Item")' }], "quiz": [{ "q": "A table's key is customer only. You put a second item for the same customer. What happens?", "opts": ["It replaces the first item", "It fails with a duplicate key error", "Both items are kept"], "a": 0, "why": "PutItem writes the whole item at that key. Without a condition it replaces whatever was there." }, { "q": "What does the sort key decide?", "opts": ["Which partition an item goes to", "The order of items that share a partition key", "Which attributes an item may have"], "a": 1, "why": "The partition key picks the partition; the sort key orders and distinguishes the items under one partition key." }] }, { "id": "ddb-cond", "title": "Conditional writes", "level": "Beginner", "sim": "ddb-cond", "tags": ["dynamodb", "condition expression", "attribute_not_exists", "optimistic locking", "version"], "what": "A condition expression makes a write happen only if the item, as it is right now, passes a check. Otherwise the write fails and nothing changes.", "analogy": "A locker that opens only if it is still empty. If someone got there first, your key does not turn.", "problem": "Two people sign up with the same username at once, or two servers sell the last item at once. One of them must lose, cleanly.", "why": "Read, then write, leaves a gap: someone else can write in between.\n\nA condition is checked inside DynamoDB at the moment of the write, so there is no gap.", "idea": 'attribute_not_exists(username) means "only create, never replace".\n\nFor updates, keep a version number. Write with "version = what I read", and add 1. If someone else wrote first, your write fails and you read again.', "watch": ["The second sign-up: replaced, or refused?", "Server B's write bouncing off the version check.", "The retry that makes both sales count."], "explore": "Try the sign-up with and without attribute_not_exists, and look at the email left on the account each time.", "use": "Creating items that must be unique, and any update where another writer could change the item between your read and your write.", "avoid": "Do not use a version check on a value many writers change every second, like a view counter. Most writes would fail and retry; use ADD instead.", "costs": ["A failed condition still uses a write unit.", "Optimistic locking needs retry code, and retries add latency when writers collide often."], "mistakes": ["Checking with a GetItem first and then writing. Another writer can slip in between; the check must be part of the write.", "Forgetting to increase the version on every update, so the check never catches anything."], "tries": [{ "say": "Add attribute_not_exists to the sign-up.", "set": { "case": "guard" }, "see": "The second sign-up fails with ConditionalCheckFailedException and the account keeps the email sam.a@example.com." }, { "say": "Two servers sell mint with a version check.", "set": { "case": "version" }, "see": "Server B's first write is refused at version 4; it reads again, retries, and the stock ends at 8 with both sales counted." }], "real": [{ "title": "boto3", "lang": "Python", "code": 'from botocore.exceptions import ClientError\ntry:\n    users.put_item(Item={"username": "sam", "email": email},\n                   ConditionExpression="attribute_not_exists(username)")\nexcept ClientError as e:\n    if e.response["Error"]["Code"] == "ConditionalCheckFailedException":\n        print("That name is taken")' }, { "title": "Optimistic locking", "lang": "Python", "code": 'item = stock.get_item(Key={"sku": "mint"}, ConsistentRead=True)["Item"]\nstock.update_item(Key={"sku": "mint"},\n    UpdateExpression="SET stock = :s, version = :n",\n    ConditionExpression="version = :v",\n    ExpressionAttributeValues={":s": item["stock"] - 1, ":n": item["version"] + 1, ":v": item["version"]})' }], "quiz": [{ "q": "Why not GetItem first, and only PutItem if nothing was found?", "opts": ["Another writer can create the item between the two calls", "GetItem is too slow", "PutItem cannot follow a GetItem"], "a": 0, "why": "The check and the write must be one step. A condition expression does exactly that." }, { "q": "With optimistic locking, what does a failed write mean?", "opts": ["The table is broken", "You ran out of capacity", "Someone changed the item since you read it"], "a": 2, "why": "The version no longer matches, so you read the new item and try again." }] }, { "id": "ddb-capacity", "title": "Item size and capacity units", "level": "Beginner", "sim": "ddb-capacity", "tags": ["dynamodb", "rcu", "wcu", "capacity", "item size", "consistency"], "what": "DynamoDB counts work in capacity units: a write unit per 1 KB written, a read unit per 4 KB read, rounded up. Item size drives both cost and speed.", "analogy": "A post office that charges by weight, rounded up to the next stamp. Two small letters in one envelope can be cheaper than two envelopes.", "problem": "Your bill and your throughput limits depend on how much data each request touches, not on how many rows you think you have.", "why": "With provisioned capacity you buy units a second; with on-demand you pay per unit used. Either way the unit count is the price.\n\nKnowing the rounding rules lets you shape items and requests to use fewer of them.", "idea": "A write costs ceil(size / 1 KB) units. A strongly consistent read costs ceil(size / 4 KB); an eventually consistent read costs half that.\n\nGetItem rounds each item up. A Query adds up all the bytes it reads and rounds once. An item can be at most 400 KB.", "watch": ["The units for one write and one read of the same item.", "Ten GetItems against one Query of the same ten items.", "The 400 KB item being refused."], "explore": "Set the size to 4 KB and then to 5 KB. One extra kilobyte doubles the cost of each GetItem.", "use": "When choosing what goes in an item, sizing provisioned capacity, or estimating an on-demand bill.", "avoid": "Do not store large blobs, like images, in items. Put them in object storage and keep the address in the item.", "costs": ["Strongly consistent reads cost twice as much, and are not available on global secondary indexes.", "Every attribute name is stored in every item, so long names add bytes to every read and write."], "mistakes": ["Fetching items one by one with GetItem when a Query could read them together for less.", 'Using strongly consistent reads everywhere "to be safe" and paying double for reads that did not need it.'], "tries": [{ "say": "Make the item 5 KB.", "set": { "kb": 5, "read": "eventual" }, "see": "Each GetItem costs 1 unit, so ten cost 10 units, while one Query of the same ten notes costs 6.5." }, { "say": "Make it 40 KB and read it strongly consistent.", "set": { "kb": 40, "read": "strong" }, "see": "The write costs 40 units and the read 10 units." }, { "say": "Make the item exactly 4 KB, strongly consistent.", "set": { "kb": 4, "read": "strong" }, "see": "One read costs 1 unit, and ten GetItems cost the same 10 units as one Query: nothing to round up." }], "real": [{ "title": "AWS CLI", "lang": "AWS CLI", "code": `aws dynamodb get-item --table-name Notes \\
  --key '{"user":{"S":"cy"},"id":{"S":"n00"}}' \\
  --consistent-read --return-consumed-capacity TOTAL` }, { "title": "boto3", "lang": "Python", "code": 'r = notes.query(KeyConditionExpression=Key("user").eq("cy"),\n                ReturnConsumedCapacity="TOTAL")\nprint(r["ConsumedCapacity"]["CapacityUnits"])' }], "quiz": [{ "q": "An item is 6 KB. How many read units does an eventually consistent GetItem use?", "opts": ["0.5", "1", "1.5", "2"], "a": 1, "why": "6 KB rounds up to 8 KB, which is 2 strongly consistent units; eventually consistent is half: 1." }, { "q": "How big can one item be?", "opts": ["4 KB", "16 MB", "400 KB"], "a": 2, "why": "DynamoDB's item size limit is 400 KB, attribute names included." }] }, { "id": "ddb-query", "title": "Query: one partition, a slice of the sort key", "level": "Beginner", "sim": "ddb-query", "tags": ["dynamodb", "query", "key condition", "begins_with", "between"], "what": "Query reads the items of one partition key value, optionally only a slice of their sort key, in sort order or reversed.", "analogy": "Opening one cabinet drawer and flipping from the first folder for February to the last one, without touching any other drawer.", "problem": "The order history page needs one customer's orders for a month, newest first, quickly, however many customers there are.", "why": "A Scan would read the whole table. A Query reads only one partition key's items, and because they are stored sorted, only the slice you ask for.\n\nIts cost depends on the answer, not on the size of the table.", "idea": "The key condition names the partition key with =, and may add one condition on the sort key: =, <, <=, >, >=, BETWEEN or begins_with.\n\nScanIndexForward = false reads backwards, and Limit stops early. Design sort keys so your slices are prefixes or ranges, like date#orderId.", "watch": ["Only one partition lighting up.", "The slice of cy's orders that matches the sort key condition.", "What happens when the condition names an attribute that is not a key."], "explore": "Ask for the newest 2: the order is reversed and Limit stops after two, leaving a LastEvaluatedKey for the next page.", "use": "Every read of related items: a customer's orders, a chat's messages, a device's readings in a time range.", "avoid": "Do not try to Query by an attribute that is not the key. Use a filter for a small narrowing, or an index for a real access pattern.", "costs": ["A Query reads at most 1 MB per request; bigger answers come in pages.", "Sort key conditions work on the stored order only, so the sort key format must be chosen up front."], "mistakes": ["Storing dates in a format that does not sort as text, like 3/9/2025. Use 2025-03-09.", 'Forgetting that every request must give the exact partition key value; there is no "customer begins with c".'], "tries": [{ "say": "Ask for orders BETWEEN two dates.", "set": { "q": "range" }, "see": "Partition 2 alone is read, and o110 and o113 come back: the orders from 15 February to 20 March." }, { "say": "Ask for the newest 2.", "set": { "q": "latest" }, "see": "o116 then o113 come back, newest first, with a LastEvaluatedKey because Limit stopped the read." }, { "say": "Put total > 100 in the key condition.", "set": { "q": "bad" }, "see": "Rejected with a ValidationException: total is not part of the key." }], "real": [{ "title": "AWS CLI", "lang": "AWS CLI", "code": `aws dynamodb query --table-name Orders \\
  --key-condition-expression "customer = :c AND begins_with(placed, :m)" \\
  --expression-attribute-values '{":c":{"S":"cy"},":m":{"S":"2025-02"}}' ` }, { "title": "boto3", "lang": "Python", "code": 'from boto3.dynamodb.conditions import Key\nr = orders.query(\n    KeyConditionExpression=Key("customer").eq("cy") & Key("placed").between("2025-02-15", "2025-03-20"),\n    ScanIndexForward=False, Limit=10)' }], "quiz": [{ "q": "Which of these can a key condition do?", "opts": ['placed begins_with "2025-02" for one customer', 'customer begins_with "c"', "total > 100 for one customer"], "a": 0, "why": "The partition key needs =; the sort key can use begins_with; other attributes cannot appear." }, { "q": "Why are cy's orders already in date order?", "opts": ["Query sorts them after reading", "Items sharing a partition key are stored sorted by sort key", "DynamoDB sorts every table by date"], "a": 1, "why": "The sort key decides the stored order within a partition key, so reading in order is free." }] }, { "id": "ddb-filter", "title": "Filters run after the read", "level": "Intermediate", "sim": "ddb-filter", "tags": ["dynamodb", "filter expression", "limit", "pagination", "reserved words"], "what": "A FilterExpression drops items after DynamoDB has read them. It shrinks the response, but you pay for everything that was read.", "analogy": "Paying a courier by the kilo for a whole box, and then throwing away the things you did not want once it arrives.", "problem": "You want cy's big orders. total is not in the key, so the Query cannot narrow on it, only filter.", "why": "A filter is handy for small trims. But it is easy to think it makes a read cheap, and it never does.\n\nAnd Limit counts items read, not items returned, which surprises people.", "idea": "Read, then filter, then return. Count is what came back; ScannedCount is what was read and billed.\n\nWords like total and status are reserved in expressions, so name them with #t and ExpressionAttributeNames.", "watch": ["cy's items lighting up as they are read.", "The ones that fail the filter falling away.", "Read units staying the same with or without the filter."], "explore": "Set Limit 3 with total >= 100: three are read, one comes back, and you must ask again for the rest.", "use": "Trimming a small, already-narrow read, like one customer's orders by status.", "avoid": "Do not use a filter as your main way to find items in a big set. Make the condition part of a key or an index.", "costs": ["Filtered-out items still cost read units and count toward the 1 MB page limit.", "A page can come back with zero items and a LastEvaluatedKey, so your code must keep paging."], "mistakes": ['Treating an empty page as "no more results". Check LastEvaluatedKey instead.', "Writing status or total directly in an expression and getting a reserved word error."], "tries": [{ "say": "Filter for paid orders.", "set": { "f": "paid", "limit": "none" }, "see": "2 of 5 read items come back, o108 and o116, for 0.5 units." }, { "say": "Use total >= 100 with Limit 3.", "set": { "f": "big", "limit": "3" }, "see": "Three items are read, only o108 comes back, and a LastEvaluatedKey says there is more to read." }, { "say": "Take the filter away.", "set": { "f": "none", "limit": "none" }, "see": "All 5 come back for the same 0.5 units." }], "real": [{ "title": "AWS CLI", "lang": "AWS CLI", "code": `aws dynamodb query --table-name Orders \\
  --key-condition-expression "customer = :c" \\
  --filter-expression "#t >= :min" \\
  --expression-attribute-names '{"#t":"total"}' \\
  --expression-attribute-values '{":c":{"S":"cy"},":min":{"N":"100"}}' ` }, { "title": "boto3 (every page)", "lang": "Python", "code": 'from boto3.dynamodb.conditions import Key, Attr\nkw = dict(KeyConditionExpression=Key("customer").eq("cy"), FilterExpression=Attr("total").gte(100))\nwhile True:\n    r = orders.query(**kw)\n    handle(r["Items"])\n    if "LastEvaluatedKey" not in r: break\n    kw["ExclusiveStartKey"] = r["LastEvaluatedKey"]' }], "quiz": [{ "q": "A Query reads 5 items and the filter keeps 2. What do you pay for?", "opts": ["5 items", "2 items", "Nothing for the dropped 3, a little for the 2"], "a": 0, "why": "Capacity is charged for what is read, before the filter runs." }, { "q": "With Limit 3 and a filter, how many items can come back?", "opts": ["Always 3", "More than 3 if many match", "Up to 3, possibly 0"], "a": 2, "why": "Limit stops the read after 3 items; the filter then drops some of those." }] }, { "id": "ddb-scan", "title": "Scan and pagination", "level": "Intermediate", "sim": "ddb-scan", "tags": ["dynamodb", "scan", "pagination", "lastevaluatedkey", "cost"], "what": "Scan reads every item in the table, 1 MB at a time, and can filter what it returns. Each page hands back a LastEvaluatedKey to continue from.", "analogy": "Reading every page of a phone book to find everyone on one street, a chapter per trip to the library.", "problem": "You need one customer's orders but only have a Scan: the whole table is read to find a few items.", "why": "Some jobs really do need every item: a nightly export, a one-off fix. Scan is for those.\n\nFor anything a user waits for, Scan's cost grows with the table, not with the answer.", "idea": "Each Scan request reads up to 1 MB, then returns a LastEvaluatedKey. Pass it as ExclusiveStartKey to get the next page.\n\nA Query on the key reads only the matching items, in one or a few pages, whatever the table size.", "watch": ["Pages of the table lighting up, one request at a time.", "How few of the read items are actually c7's.", "The total read units for Scan against Query."], "explore": "Double the number of orders. The Scan's pages and units double; the Query stays the same.", "use": "Exports, backfills, one-off maintenance, and tables small enough that the cost does not matter.", "avoid": "Do not Scan to answer a question a page view asks. Change the key or add an index.", "costs": ["A Scan uses read units for the whole table, which can starve other requests of capacity.", "Parallel scan (Segment and TotalSegments) finishes faster but uses capacity even faster."], "mistakes": ["Reading only the first page and missing the rest.", "Assuming Scan returns items in insert or key order. It returns them in storage order."], "tries": [{ "say": "Find c7's orders with a Query instead.", "set": { "op": "query", "n": 120 }, "see": "One request reads only c7's 15 orders and returns all 15." }, { "say": "Scan a table of 240 orders.", "set": { "op": "scan", "n": 240 }, "see": "10 requests read all 240 orders to return c7's 23." }], "real": [{ "title": "AWS CLI", "lang": "AWS CLI", "code": `aws dynamodb scan --table-name Orders \\
  --filter-expression "customer = :c" \\
  --expression-attribute-values '{":c":{"S":"c7"}}'
# the CLI follows LastEvaluatedKey for you unless you pass --max-items` }, { "title": "boto3 paginator", "lang": "Python", "code": 'client = boto3.client("dynamodb")\nfor page in client.get_paginator("scan").paginate(TableName="Orders"):\n    for item in page["Items"]:\n        export(item)' }], "quiz": [{ "q": "How much does one Scan request read at most?", "opts": ["100 items", "1 MB", "The whole table"], "a": 1, "why": "Each request stops at 1 MB (or Limit) and returns a LastEvaluatedKey to continue." }, { "q": "The table doubles in size. What happens to a Scan for one customer's orders?", "opts": ["It stays the same", "It gets faster", "It reads about twice as much"], "a": 2, "why": "Scan reads everything, so its cost follows the table size." }] }, { "id": "ddb-update", "title": "Update expressions and atomic counters", "level": "Intermediate", "sim": "ddb-update", "tags": ["dynamodb", "updateitem", "update expression", "atomic counter", "add"], "what": "UpdateItem changes named attributes of one item on the server: SET, REMOVE, ADD and DELETE, without sending the whole item.", "analogy": 'Telling the bank "add 10 to my balance" instead of reading the balance, adding 10 yourself, and telling them the new number.', "problem": "A post gets likes from many readers at once. If each server reads the count and writes back count + 1, likes get lost.", "why": "Read, change in your app, write back is a race: two servers read the same old value and one write overwrites the other.\n\nAn update expression is applied to the stored value inside DynamoDB, one update after another, so nothing is lost.", "idea": "SET likes = likes + :one, or ADD likes :one, increments on the server. list_append adds to a list; if_not_exists sets only when missing; REMOVE deletes an attribute.\n\nOne UpdateItem can do all of these at once, and only touches the attributes it names.", "watch": ["Two servers holding the same old copy.", "The second write overwriting the first, and the lost like.", "ADD making both likes count."], "explore": 'Try "One update, many actions" and see five changes made by one request, leaving the other attributes alone.', "use": 'Counters, appending to lists, partial edits, and setting "first seen" values with if_not_exists.', "avoid": "Do not use ADD for amounts that must be exact under retries, like money. A retried ADD counts twice; use a condition or a transaction with a token.", "costs": ["An update is billed on the larger of the item's size before and after, not just the changed bytes.", "Every update to one item goes to the same partition, so one very hot counter can be throttled."], "mistakes": ["Using PutItem with a whole item you read earlier, wiping out changes made in between.", "Trying to change a key attribute with UpdateItem. Keys cannot be updated; delete and put instead."], "tries": [{ "say": "Send ADD likes 1 from both servers.", "set": { "mode": "add" }, "see": "The likes go 41, 42, 43: both likes count and none is lost." }, { "say": "Run one update with many actions.", "set": { "mode": "many" }, "see": "likes becomes 42, tags gains herbs, published is set and draft is removed, all in one request; running if_not_exists again leaves published at 2025-03-30." }], "real": [{ "title": "AWS CLI", "lang": "AWS CLI", "code": `aws dynamodb update-item --table-name Posts --key '{"id":{"S":"p1"}}' \\
  --update-expression "ADD likes :one" \\
  --expression-attribute-values '{":one":{"N":"1"}}' --return-values UPDATED_NEW` }, { "title": "boto3", "lang": "Python", "code": 'posts.update_item(Key={"id": "p1"},\n    UpdateExpression="SET likes = likes + :one, tags = list_append(tags, :t) REMOVE draft",\n    ExpressionAttributeValues={":one": 1, ":t": ["herbs"]})' }], "quiz": [{ "q": "Two servers read likes = 41 and each write back 42. What is the count?", "opts": ["42", "43", "It fails"], "a": 0, "why": "The second write overwrites the first with the same value: one like is lost." }, { "q": "What does if_not_exists(published, :now) do on an item that already has published?", "opts": ["Overwrites it with :now", "Keeps the existing value", "Fails the update"], "a": 1, "why": "It returns the existing value when there is one, so the SET writes it back unchanged." }] }, { "id": "ddb-gsi", "title": "Global secondary indexes", "level": "Intermediate", "sim": "ddb-gsi", "tags": ["dynamodb", "gsi", "secondary index", "projection", "eventual consistency"], "what": "A global secondary index is a second copy of your items, kept by DynamoDB, with a different key. You Query it like a table.", "analogy": "A library that shelves books by author, and keeps a second catalogue by subject that the librarians update for you.", "problem": "The packing team needs every pending order, but the table is keyed by customer. Without help that is a Scan of everything.", "why": "One key answers one family of questions. Real apps have several.\n\nAn index lets you add another key without changing the table, and DynamoDB keeps it in sync on every write.", "idea": "Define the index's key (here status, sorted by placed) and its projection: which attributes are copied. Query with IndexName.\n\nIndex reads are eventually consistent: a change shows up in the index a moment after the table write.", "watch": ["The index's copies, grouped by status.", "The Query reading only the pending group.", "Ben's order moving between groups after an update to the table."], "explore": "Switch the index to keys only and see the extra GetItems needed to fetch each order's total.", "use": "Each extra access pattern your app needs that the table's key cannot answer.", "avoid": "Do not add an index for a question asked once a month. A Scan then is cheaper than paying for the index on every write.", "costs": ["Every table write that touches indexed attributes also writes to the index, costing write units.", "The index stores its own copy of projected attributes, so storage grows."], "mistakes": ["Reading from an index right after a write and expecting to see it. Index reads are eventually consistent.", "Projecting keys only, then doing a GetItem for every result. Project what the query needs."], "tries": [{ "say": "Remove the index.", "set": { "ix": "none", "proj": "all" }, "see": "A Scan reads all 12 orders to return 2 pending ones." }, { "say": "Keep the index but project keys only.", "set": { "ix": "gsi", "proj": "keys" }, "see": "The Query returns 2 orders without totals, and fetching the totals takes 2 more GetItems." }], "real": [{ "title": "AWS CLI", "lang": "AWS CLI", "code": `aws dynamodb update-table --table-name Orders \\
  --attribute-definitions AttributeName=status,AttributeType=S AttributeName=placed,AttributeType=S \\
  --global-secondary-index-updates '[{"Create":{"IndexName":"byStatus",
    "KeySchema":[{"AttributeName":"status","KeyType":"HASH"},{"AttributeName":"placed","KeyType":"RANGE"}],
    "Projection":{"ProjectionType":"ALL"}}}]'
aws dynamodb query --table-name Orders --index-name byStatus \\
  --key-condition-expression "#s = :p" --expression-attribute-names '{"#s":"status"}' \\
  --expression-attribute-values '{":p":{"S":"pending"}}' ` }, { "title": "boto3", "lang": "Python", "code": 'r = orders.query(IndexName="byStatus",\n                 KeyConditionExpression=Key("status").eq("pending"))' }], "quiz": [{ "q": "Can you read a global secondary index with ConsistentRead=True?", "opts": ["No, GSI reads are always eventually consistent", "Yes", "Only for keys-only indexes"], "a": 0, "why": "GSIs are updated asynchronously, so DynamoDB does not offer strongly consistent reads on them." }, { "q": "Who writes to the index when an order's status changes?", "opts": ["Your app, with a second write", "Nobody until you rebuild the index", "DynamoDB, automatically"], "a": 2, "why": "DynamoDB maintains the index for you on every table write." }] }, { "id": "ddb-single", "title": "Single-table design", "level": "Advanced", "sim": "ddb-single", "tags": ["dynamodb", "single-table design", "item collection", "pk sk", "modelling"], "what": "Single-table design stores different kinds of items in one table, with generic keys like PK and SK, so related items can be read in one Query.", "analogy": "A folder per customer holding their profile sheet and every receipt, instead of one cabinet for profiles and another for receipts.", "problem": "The customer page needs the profile and the orders. With two tables that is two round trips and code to stitch them together.", "why": "DynamoDB has no joins. Data you read together should be stored together.\n\nGiving related items the same partition key puts them in one item collection, sorted, readable in one request.", "idea": 'Name keys by role: PK = CUST#cy for everything about cy; SK = PROFILE or ORDER#date#id.\n\nQuery PK = CUST#cy for everything, or add begins_with(SK, "ORDER#") for just the orders.', "watch": ["Profile and orders sitting together under one partition key.", "One Query bringing back both kinds of item.", "The two-table version needing two requests."], "explore": 'Compare "Orders only" in both designs. When a page needs one kind of item, separate tables cost nothing extra.', "use": "When your app has a few well-known pages or API calls that read related items together, at scale.", "avoid": "Do not force it when access patterns are unknown or change often, or when analysts must read the data by eye. Separate tables are simpler.", "costs": ["The table is harder to read and to query in ad hoc ways.", "New access patterns can need new indexes or reshaped keys, and a data migration."], "mistakes": ["Putting everything under one partition key, like PK = SHOP. That partition becomes the bottleneck.", "Copying relational tables one to one into DynamoDB and then needing many requests per page."], "tries": [{ "say": "Use two tables.", "set": { "design": "multi", "q": "all" }, "see": "The page needs 2 requests: a GetItem on Customers and a Query on Orders." }, { "say": "Ask the single table for orders only.", "set": { "design": "single", "q": "orders" }, "see": `One Query with begins_with(SK, "ORDER#") returns just cy's 5 orders.` }], "real": [{ "title": "Items in one table", "lang": "JSON", "code": '{"PK": "CUST#cy", "SK": "PROFILE", "name": "Cy Okafor", "city": "Lagos"}\n{"PK": "CUST#cy", "SK": "ORDER#2025-02-11#o108", "total": 310}\n{"PK": "CUST#cy", "SK": "ORDER#2025-03-30#o116", "total": 9}' }, { "title": "boto3", "lang": "Python", "code": 'everything = shop.query(KeyConditionExpression=Key("PK").eq("CUST#cy"))["Items"]\norders_only = shop.query(KeyConditionExpression=Key("PK").eq("CUST#cy") & Key("SK").begins_with("ORDER#"))["Items"]' }], "quiz": [{ "q": "Why can one Query return a profile and orders?", "opts": ["DynamoDB joins them", "They share a partition key, so they are one item collection", "Query reads two tables at once"], "a": 1, "why": "Items with the same partition key are stored together and read together." }, { "q": "When is single-table design a poor fit?", "opts": ["Access patterns are known and fixed", "The app reads related items together", "Access patterns are unknown and change often"], "a": 2, "why": "The keys are designed around known questions; unknown ones are hard to serve without reshaping." }] }, { "id": "ddb-transact", "title": "Transactions", "level": "Advanced", "sim": "ddb-transact", "tags": ["dynamodb", "transactions", "transactwriteitems", "atomic", "consistency"], "what": "TransactWriteItems groups up to 100 writes, across items and tables, so that all happen or none do.", "analogy": "A bank transfer: money leaves one account and arrives in the other, or neither. Never just one half.", "problem": "Placing an order must take the stock and create the order together. Two separate writes can leave an order with no stock behind it.", "why": "Separate writes can fail between each other: a condition fails, the app crashes, the network drops.\n\nA transaction checks every condition first and applies every write together, or cancels the whole thing.", "idea": "List the actions: Put, Update, Delete, or ConditionCheck, each with its own condition.\n\nIf any condition fails, you get TransactionCanceledException with a reason for each action, and nothing was written.", "watch": ["The order created by the first separate write, left behind when the second fails.", "The transaction cancelled as a whole.", "The doubled write units when it succeeds."], "explore": "Order 3 mints with a transaction, then 7. See the stock and order appear together, or neither.", "use": "Money, stock, uniqueness across several items, and any group of writes where half done is wrong.", "avoid": "Do not wrap every write in a transaction. Single-item writes are already atomic, and transactions cost twice as much.", "costs": ["Transactional writes cost two write units per unit of a normal write.", "A transaction is cancelled if another request is changing one of its items at the same moment, so busy items need retries."], "mistakes": ["Expecting a transaction to read and then decide in the middle. All conditions are fixed up front.", "Putting two actions on the same item in one transaction, which is not allowed."], "tries": [{ "say": "Order 3 mints in one transaction.", "set": { "qty": 3, "mode": "tx" }, "see": "Stock drops to 2 and order o117 is created together, for 4 write units, twice a normal write." }, { "say": "Order 7 mints with two separate writes.", "set": { "qty": 7, "mode": "separate" }, "see": "The order is created, then the stock update fails: an order for 7 mints exists with the stock still 5." }], "real": [{ "title": "AWS CLI", "lang": "AWS CLI", "code": `aws dynamodb transact-write-items --transact-items '[
  {"Update": {"TableName": "Shop", "Key": {"PK":{"S":"PRODUCT#mint"},"SK":{"S":"STOCK"}},
    "UpdateExpression": "SET stock = stock - :q", "ConditionExpression": "stock >= :q",
    "ExpressionAttributeValues": {":q":{"N":"3"}}}},
  {"Put": {"TableName": "Shop", "Item": {"PK":{"S":"CUST#cy"},"SK":{"S":"ORDER#o117"},"qty":{"N":"3"}},
    "ConditionExpression": "attribute_not_exists(PK)"}}]' ` }, { "title": "boto3", "lang": "Python", "code": 'client.transact_write_items(TransactItems=[\n    {"Update": {...}},   # stock - :q if stock >= :q\n    {"Put": {...}},      # the order, if it does not exist yet\n])  # raises TransactionCanceledException if any condition fails' }], "quiz": [{ "q": "The second action's condition fails. What happens to the first action?", "opts": ["It is never written", "It stays written", "It is written, then undone later"], "a": 0, "why": "All conditions are checked before anything is written, so nothing from a cancelled transaction is applied." }, { "q": "How do transactional writes compare in cost with normal writes?", "opts": ["The same", "Twice as much", "Ten times as much"], "a": 1, "why": "DynamoDB charges two write units for each unit a transactional write would use as a normal write." }] }, { "id": "ddb-ttl", "title": "Time to live", "level": "Intermediate", "sim": "ddb-ttl", "tags": ["dynamodb", "ttl", "expiry", "sessions", "streams"], "what": "Time to live deletes items for you some time after the moment stored in one of their attributes, at no write cost.", "analogy": "Milk with a best-before date. After the date it is still in the fridge until someone clears it out, so you check the date before you drink.", "problem": "Login sessions, carts and temporary codes pile up forever unless something deletes them.", "why": "Writing your own cleanup job costs capacity and code.\n\nTTL does it in the background for free, but not at the exact second, so reads must still check the time.", "idea": "Pick a Number attribute holding a Unix time in seconds, like expiresAt, and switch TTL on for it.\n\nAfter that time the item is expired; DynamoDB deletes it later, usually within days, and writes a REMOVE to the stream marked as made by the service.", "watch": ["Sessions turning dim as the clock passes their expiry.", "An expired session still being returned by a plain read.", "The sweep deleting them, with no write units used."], "explore": "Move the clock to 60 minutes and read without the filter: every session is expired, and every one comes back.", "use": "Sessions, caches, one-time codes, temporary carts, and old event data you are allowed to forget.", "avoid": "Do not rely on TTL for exact timing, like ending an auction on the second. Check the time in your reads and writes.", "costs": ["Expired items stay readable and keep using storage until the sweep reaches them.", "The TTL attribute must be a Number in seconds; milliseconds or text dates are ignored."], "mistakes": ["Storing expiresAt in milliseconds, so items look 1,000 times further in the future and never expire.", "Assuming expired means gone and skipping the time check in reads."], "tries": [{ "say": "Filter out expired sessions.", "set": { "filter": "on", "now": 30 }, "see": "Only s3 and s4 come back, the two sessions still live at 12:30." }, { "say": "Move the clock to 60 and read without a filter.", "set": { "now": 60, "filter": "off" }, "see": "All 5 sessions have expired, all 5 come back, and then the sweep deletes all 5." }], "real": [{ "title": "AWS CLI", "lang": "AWS CLI", "code": 'aws dynamodb update-time-to-live --table-name Sessions \\\n  --time-to-live-specification "Enabled=true, AttributeName=expiresAt"' }, { "title": "boto3", "lang": "Python", "code": 'import time\nsessions.put_item(Item={"sid": sid, "user": user, "expiresAt": int(time.time()) + 3600})\nlive = sessions.get_item(Key={"sid": sid}).get("Item")\nif live and live["expiresAt"] <= time.time():\n    live = None   # expired but not yet deleted' }], "quiz": [{ "q": "An item's expiresAt passed a minute ago. Can a read still return it?", "opts": ["Yes, until the background sweep deletes it", "No, it is deleted at once", "Only with a strongly consistent read"], "a": 0, "why": "TTL deletes in the background, usually within days, so expired items can still be read." }, { "q": "What do TTL deletes cost?", "opts": ["One write unit each", "Twice a normal delete", "Nothing in write units"], "a": 2, "why": "Deletes made by TTL do not use write capacity." }] }, { "id": "ddb-streams", "title": "DynamoDB Streams", "level": "Advanced", "sim": "ddb-streams", "tags": ["dynamodb", "streams", "change data capture", "events", "lambda"], "what": "A stream is an ordered log of every change to a table's items: INSERT, MODIFY and REMOVE, kept for 24 hours for your code to read.", "analogy": "A shop's till roll. Every sale and refund is printed in order, and the accountant reads the roll instead of recounting the stock.", "problem": "When an order changes you also want to update a revenue total, send an email and refresh a search index, without slowing the write.", "why": "Doing all of that inside the write request makes it slow and fragile.\n\nA stream lets other code react to changes afterwards, in order, and retry if it fails.", "idea": "Choose a view type: KEYS_ONLY, NEW_IMAGE, OLD_IMAGE or NEW_AND_OLD_IMAGES. It decides what each record carries.\n\nRecords for the same item arrive in the order the writes happened. A consumer, often a Lambda function, processes them in batches.", "watch": ["Each write adding a record to the stream.", "The consumer's revenue changing with each record.", "The MODIFY and REMOVE records the consumer cannot use without the old image."], "explore": "Switch the view type to NEW_AND_OLD_IMAGES and watch the consumer's revenue match the table at every step.", "use": "Keeping aggregates, search indexes and caches in sync, sending notifications, and copying changes to other systems.", "avoid": "Do not use a stream for something the writer must know succeeded before replying to the user. Stream processing happens afterwards.", "costs": ["Records are kept for 24 hours; a consumer that falls further behind loses changes.", "Consumers can see the same record more than once after a failure, so their work must be safe to repeat."], "mistakes": ["Choosing NEW_IMAGE and then needing the old value to compute a difference.", "Assuming records for different items arrive in write order. Ordering is guaranteed per item only."], "tries": [{ "say": "Switch to NEW_AND_OLD_IMAGES.", "set": { "view": "both" }, "see": "The consumer subtracts 20 on the discount and 40 on the cancellation, ending at 70, the same as the table." }, { "say": "Stay on NEW_IMAGE and watch the last steps.", "set": { "view": "new" }, "see": "The consumer ends at 130 while the true revenue is 70, because it never saw the old totals." }], "real": [{ "title": "AWS CLI", "lang": "AWS CLI", "code": "aws dynamodb update-table --table-name Orders \\\n  --stream-specification StreamEnabled=true,StreamViewType=NEW_AND_OLD_IMAGES" }, { "title": "A Lambda consumer", "lang": "Python", "code": 'def handler(event, context):\n    for rec in event["Records"]:\n        new = rec["dynamodb"].get("NewImage")\n        old = rec["dynamodb"].get("OldImage")\n        delta = (int(new["total"]["N"]) if new else 0) - (int(old["total"]["N"]) if old else 0)\n        add_to_revenue(delta)' }], "quiz": [{ "q": "What does a REMOVE record carry with view type NEW_IMAGE?", "opts": ["The deleted item", "Only the key", "Nothing at all"], "a": 1, "why": "There is no new image after a delete, and NEW_IMAGE does not include the old one, so only the keys remain." }, { "q": "How long are stream records kept?", "opts": ["1 hour", "Forever", "24 hours"], "a": 2, "why": "DynamoDB Streams keeps records for 24 hours." }] }, { "id": "ddb-hot", "title": "Hot partitions and write sharding", "level": "Advanced", "sim": "ddb-hot", "tags": ["dynamodb", "hot partition", "throttling", "write sharding", "partition key"], "what": "All writes to one partition key value go to one partition, and a partition has a limit. A key that gets too much traffic is throttled, however big the table.", "analogy": "One checkout open at a supermarket with a hundred trolleys waiting, while nine other tills stand empty.", "problem": "A live poll writes every vote with the day as its key. At peak, most votes are refused with throttling errors.", "why": "DynamoDB scales by spreading keys over partitions. A single busy key cannot be spread.\n\nAWS documents a partition's limit as 1,000 write units and 3,000 read units a second.", "idea": "Spread one logical key over several: add a suffix, day#0 to day#9, chosen at random or from the item's id.\n\nWrites spread over the suffixes. Reads now need one Query per suffix, merged in your code.", "watch": ["Every vote landing on one partition.", "The load bars, and the limit line.", "The same rate spread over 10 suffixes."], "explore": "With 10 suffixes, raise the rate to 4,000. The hash puts 3 suffixes on one partition, and it hits the limit first.", "use": "Any key that a lot of traffic shares: today's date, a popular product, a global counter.", "avoid": "Do not shard keys that are not hot. It multiplies the reads for no gain.", "costs": ["Reading the whole logical key means one request per suffix.", "Too few suffixes still leaves a hot partition; too many makes reads slow."], "mistakes": ["Using a timestamp or date as the partition key for high-volume writes.", "Expecting on-demand mode to fix a hot key. On-demand raises the table's capacity, not one key's limit."], "tries": [{ "say": "Spread the key over 10 suffixes.", "set": { "key": "shard", "rate": 2400 }, "see": "The busiest partition takes 720 writes a second, under the limit, and nothing is throttled; reading the day takes 10 Queries." }, { "say": "Push 10 suffixes to 4,000 votes a second.", "set": { "key": "shard", "rate": 4e3 }, "see": "Two partitions reach 1,200 a second and 400 writes a second are throttled." }, { "say": "Lower one key to 800 votes a second.", "set": { "key": "day", "rate": 800 }, "see": "One partition takes all 800 a second, under the limit, so nothing is throttled." }], "real": [{ "title": "boto3", "lang": "Python", "code": 'import random\nvotes.put_item(Item={"pk": f"2025-03-30#{random.randrange(10)}", "sk": vote_id, "choice": choice})\ntotal = sum(len(votes.query(KeyConditionExpression=Key("pk").eq(f"2025-03-30#{i}"))["Items"]) for i in range(10))' }], "quiz": [{ "q": "Why does one busy partition key get throttled even in a huge table?", "opts": ["All its writes go to one partition, which has a limit", "The table is too small", "On-demand tables cannot scale"], "a": 0, "why": "A partition key value always maps to one partition, and AWS documents a per-partition limit." }, { "q": "What is the cost of adding suffixes #0 to #9 to a key?", "opts": ["Writes get slower", "Reading the whole key needs 10 Queries", "Items get bigger than 400 KB"], "a": 1, "why": "The data for one logical key now lives under 10 keys, so reading it all means asking each." }] }, { "id": "redis-strings", "title": "Strings, SET options and counters", "level": "Beginner", "sim": "redis-strings", "tags": ["redis", "strings", "set", "incr", "counters"], "what": "Redis keeps keys in memory. The simplest value is a string, which can be text or a number you add to with INCR.", "analogy": "A wall of labelled pigeonholes. Each label is a key; whatever is in the hole is its value, and you can grab it instantly.", "problem": "Your site needs a page-view counter and a few settings, read thousands of times a second, faster than any disk database can answer.", "why": "Redis answers from memory in well under a millisecond, and runs each command on its own, one after another.\n\nSo a command like INCR is never half done: two clients adding at once both count.", "idea": "SET key value stores; GET key reads. SET has options: NX (only if new), XX (only if it exists) and EX seconds (expire).\n\nINCR and INCRBY add to a number stored as a string, inside Redis, and reply with the new value.", "watch": ["Each key card appearing as it is set.", "SET with NX doing nothing because the key exists.", "The counter growing with INCR and INCRBY."], "explore": "Try INCR on a key holding text, like a name. Redis refuses, because the value is not a number.", "use": "Counters, feature flags, small settings, cached pages and anything you read by an exact key.", "avoid": "Do not use Redis as the only copy of data you cannot lose unless you have set up persistence and replication for it.", "costs": ["Everything lives in memory, which costs far more per gigabyte than disk.", "You can only find a value by its key; there is no query by value."], "mistakes": ["Reading a counter, adding 1 in your app and writing it back. Two clients do that at once and one update is lost; use INCR.", "Using KEYS * to find keys on a busy server. It walks every key and blocks other clients while it does."], "tries": [{ "say": "Count up and down.", "set": { "script": "SET views 10; INCR views; INCR views; DECRBY views 4" }, "see": "views goes 10, 11, 12, then 8." }, { "say": "Use XX, which only overwrites.", "set": { "script": "SET user:1:name Ana; SET user:1:name Bo XX; SET user:2:name Cy XX; GET user:1:name" }, "see": "XX replaces Ana with Bo, refuses to create user:2:name (nil), and the last GET reads Bo." }, { "say": "Add 1 to a name.", "set": { "script": "SET name Ana; INCR name" }, "see": "Redis refuses: the value is not an integer." }], "real": [{ "title": "redis-cli", "lang": "redis-cli", "code": 'SET user:1:name "Ana"\nSET user:1:name "Bo" NX      # (nil): it already exists\nINCR views\nINCRBY views 5' }, { "title": "redis-py", "lang": "Python", "code": 'import redis\nr = redis.Redis(decode_responses=True)\nr.set("user:1:name", "Ana")\ncreated = r.set("user:1:name", "Bo", nx=True)   # None: not set\nviews = r.incr("views")' }], "quiz": [{ "q": "Two clients run INCR views at the same moment, starting from 10. What is views afterwards?", "opts": ["12", "11", "It depends on timing"], "a": 0, "why": "Redis runs commands one at a time and INCR happens inside Redis, so both increments count." }, { "q": "What does SET key value NX do when key already exists?", "opts": ["Replaces the value", "Nothing, and replies nil", "Returns an error"], "a": 1, "why": "NX means only if the key does not exist; otherwise the write is skipped." }] }, { "id": "redis-expire", "title": "Keys that expire", "level": "Beginner", "sim": "redis-expire", "tags": ["redis", "ttl", "expire", "sessions", "otp"], "what": "Any Redis key can have a time to live. When it runs out, Redis deletes the key by itself.", "analogy": "A parking ticket that is valid for 30 minutes. After that it is worthless, whether or not anyone checks it.", "problem": "One-time codes, sessions and cached pages must disappear after a while, and you do not want a cleanup job for each.", "why": "Temporary data is everywhere, and forgetting to delete it fills memory.\n\nWith a TTL the key carries its own expiry, and Redis enforces it.", "idea": "SET key value EX 30 sets a value and its expiry together; EXPIRE key 30 adds one to an existing key. TTL key shows the seconds left: -1 means no expiry, -2 means the key is gone.\n\nRedis deletes expired keys when they are touched, and with a background sweep that samples keys with a TTL.", "watch": ["The time left shrinking as the clock moves.", "A key disappearing once its time is up.", "TTL answering -2 for a key that no longer exists."], "explore": "Set a code with EX 30, wait 10 seconds, then PERSIST it. It survives any wait after that.", "use": "Login codes, sessions, cache entries, rate-limit counters and locks.", "avoid": "Do not use expiry for exact timing, like ending an auction on the second; expired keys may linger briefly in memory until removed.", "costs": ["Writing a key again with plain SET removes its TTL unless you pass a new EX or KEEPTTL.", "Many keys expiring at the same second can cause a burst of misses on whatever they were caching."], "mistakes": ["Setting the value and the expiry in two commands; if the app dies between them the key never expires. Use SET … EX.", "Forgetting that SET without EX clears an existing TTL."], "tries": [{ "say": "Keep a code alive with PERSIST.", "set": { "script": "SET otp:ana 4821 EX 30; sleep 10; TTL otp:ana; PERSIST otp:ana; sleep 60; GET otp:ana" }, "see": "TTL shows 20 seconds left; after PERSIST the code survives another 60 seconds and GET still reads 4821." }, { "say": "Let a 5-second code run out.", "set": { "script": "SET code 77 EX 5; sleep 6; GET code" }, "see": "After 6 seconds GET code replies nil: the key has expired." }], "real": [{ "title": "redis-cli", "lang": "redis-cli", "code": "SET otp:ana 4821 EX 30\nTTL otp:ana          # (integer) 30\nEXPIRE session:ana 3600\nPERSIST session:ana" }, { "title": "redis-py", "lang": "Python", "code": 'r.set("otp:ana", "4821", ex=30)\nleft = r.ttl("otp:ana")        # seconds, -1 no expiry, -2 gone\nr.expire("session:ana", 3600)' }], "quiz": [{ "q": "TTL replies -2. What does that mean?", "opts": ["The key does not exist", "The key never expires", "It expires in 2 seconds"], "a": 0, "why": "-2 means no such key; -1 means the key exists without an expiry." }, { "q": "Why prefer SET key value EX 30 over SET then EXPIRE?", "opts": ["It is faster to type", "EXPIRE is deprecated", "Value and expiry are set in one step, so the key can never be left without one"], "a": 2, "why": "If the app stops between two commands, the key would live forever." }] }, { "id": "redis-lists", "title": "Lists: queues and recent items", "level": "Beginner", "sim": "redis-lists", "tags": ["redis", "lists", "queue", "lpush", "ltrim"], "what": "A Redis list is an ordered sequence of strings. Pushing and popping at either end is instant, however long it is.", "analogy": "A line at a bakery: new people join at the back, the person at the front is served next.", "problem": `Background jobs must be handed out in order, and each user's "recently viewed" needs only the latest few items.`, "why": "A database table makes a poor queue: workers fight over the same rows and old rows pile up.\n\nA list gives first-in, first-out with one command at each end, and LTRIM keeps it short.", "idea": "RPUSH adds to the right, LPUSH to the left; LPOP and RPOP take from the ends. Push on one side and pop on the other for a queue; the same side for a stack.\n\nLTRIM key 0 9 keeps the first ten and drops the rest, so a list can act as a capped log.", "watch": ["Items sliding into the list at the end they were pushed.", "Popped items leaving from the other end.", "LTRIM cutting the list down to three."], "explore": "Push p1 to p6 to the left, then LTRIM to 0 2. Only the three newest stay.", "use": "Simple job queues, recent activity, latest-N feeds and logs you cap at a size.", "avoid": "Do not look items up by position in a long list, or search it; that walks the list. Use a hash or a set for lookups.", "costs": ["A popped job is gone: if the worker crashes before finishing, the job is lost unless you move it to a processing list first.", "Reading or inserting in the middle of a long list is slow."], "mistakes": ["Letting a log list grow without LTRIM until it eats all memory.", "Polling an empty list in a tight loop instead of using a blocking pop (BLPOP)."], "tries": [{ "say": "Make a first-in, first-out queue.", "set": { "script": "LPUSH q a; LPUSH q b; LPUSH q c; RPOP q; RPOP q" }, "see": "The pops return a, then b: push on the left and pop on the right, and the oldest comes out first." }, { "say": "Make a stack.", "set": { "script": "RPUSH stack a b c; RPOP stack; RPOP stack" }, "see": "c then b come off: pushing and popping at the same end gives the newest first." }, { "say": "Keep only the newest three.", "set": { "script": "LPUSH recent p1 p2 p3 p4 p5 p6; LTRIM recent 0 2; LRANGE recent 0 -1" }, "see": "Only p6, p5 and p4 remain." }], "real": [{ "title": "redis-cli", "lang": "redis-cli", "code": "RPUSH jobs email:1 email:2\nLPOP jobs\nLPUSH recent:ana p2\nLTRIM recent:ana 0 9" }, { "title": "redis-py worker", "lang": "Python", "code": 'while True:\n    _, job = r.blpop("jobs")     # waits until a job arrives\n    handle(job)' }], "quiz": [{ "q": "You LPUSH a, b, c and then RPOP. What comes out?", "opts": ["c", "a", "b"], "a": 1, "why": "LPUSH puts each new item at the left, so a ends up at the right end, where RPOP takes from." }, { "q": "What does LTRIM recent 0 9 do?", "opts": ["Deletes items 0 to 9", "Reads items 0 to 9", "Keeps items 0 to 9 and drops the rest"], "a": 2, "why": "LTRIM keeps the given range, which caps the list at ten items." }] }, { "id": "redis-sets", "title": "Sets: membership and overlap", "level": "Beginner", "sim": "redis-sets", "tags": ["redis", "sets", "sadd", "sinter", "unique"], "what": 'A Redis set holds unique strings with no order. It answers "is this in it?" instantly and can combine sets on the server.', "analogy": "A guest list: a name is on it or not, writing it twice changes nothing, and two lists can be compared to find shared guests.", "problem": 'You need unique visitors per day, tags per post and "plants you both like", without duplicates and without pulling everything into your app.', "why": "Checking membership in a list means walking it. A set checks in one step.\n\nAnd intersection, union and difference run inside Redis, so only the answer crosses the network.", "idea": "SADD adds members (duplicates are ignored), SISMEMBER checks one, SCARD counts them.\n\nSINTER gives members in all sets, SUNION in any, SDIFF in the first but not the others.", "watch": ["A duplicate member being ignored.", "The yes-or-no answer from SISMEMBER.", "The overlap of two people's likes."], "explore": "Add the same visitor several times to seen:today and compare SCARD with the number of SADD calls.", "use": 'Tags, followers, unique visitors, permissions and any "who is in this group" question.', "avoid": "Do not use a set when you need order or counts per member; use a list or a sorted set.", "costs": ["SMEMBERS on a huge set sends every member at once and can block other clients.", "Set operations on very large sets take time proportional to their size."], "mistakes": ["Expecting SMEMBERS to return members in insertion order. Sets have no order.", "Counting unique visitors with a counter, which counts repeat visits twice."], "tries": [{ "say": "Combine two posts' tags.", "set": { "script": "SADD tags:post1 redis cache db; SADD tags:post2 db sql; SUNION tags:post1 tags:post2; SINTER tags:post1 tags:post2" }, "see": "The union has 4 tags, and the only shared tag is db." }, { "say": "Count unique visitors.", "set": { "script": "SADD seen:today ana bo ana cy bo; SCARD seen:today" }, "see": "Five visits, but only 3 new members are added and SCARD says 3." }], "real": [{ "title": "redis-cli", "lang": "redis-cli", "code": "SADD likes:ana basil mint fern\nSISMEMBER likes:ana fern\nSINTER likes:ana likes:bo" }, { "title": "redis-py", "lang": "Python", "code": 'r.sadd("seen:2025-03-30", user_id)\nunique_today = r.scard("seen:2025-03-30")\nboth = r.sinter("likes:ana", "likes:bo")' }], "quiz": [{ "q": "SADD s a b a. How many members does s have?", "opts": ["3", "2", "1"], "a": 1, "why": "Sets keep each member once; the second a is ignored." }, { "q": "Which command finds members in both likes:ana and likes:bo?", "opts": ["SUNION", "SINTER", "SDIFF"], "a": 1, "why": "SINTER is the intersection: members present in every set named." }] }, { "id": "redis-hashes", "title": "Hashes: one object, many fields", "level": "Beginner", "sim": "redis-hashes", "tags": ["redis", "hashes", "hset", "hincrby", "objects"], "what": "A Redis hash stores one object as field-value pairs under one key, so you can read or change single fields.", "analogy": "A form with labelled boxes. You can fill in or read one box without rewriting the whole form.", "problem": "A product has a name, price and stock. Stock changes all the time; rewriting the whole product as JSON each time is wasteful and risky.", "why": "A JSON string can only be replaced whole. Two apps updating different fields at once overwrite each other.\n\nA hash updates one field in place, and HINCRBY changes a number field atomically.", "idea": "HSET key field value [field value …] sets fields; HGET reads one; HGETALL reads all; HINCRBY adds to a number field; HDEL removes a field.\n\nKeep one hash per object, like product:7.", "watch": ["The product's fields appearing in one card.", "Stock changing in place with HINCRBY.", "The JSON string next to it, which can only change whole."], "explore": "Try HSET on a key that already holds a string. Redis refuses with WRONGTYPE.", "use": "Objects with fields read or changed separately: user profiles, product stock, session data.", "avoid": "Do not nest objects inside a field; a hash is one level deep. Use separate keys or JSON for deep structures.", "costs": ["A field cannot have its own expiry in older Redis versions; the TTL applies to the whole key.", "HGETALL on a hash with thousands of fields is slow; read only the fields you need."], "mistakes": ["Storing a whole object as one JSON string and then rewriting it to change one field.", "Using one huge hash for all users instead of one hash per user."], "tries": [{ "say": "Count visits in a field.", "set": { "script": "HSET user:9 name Ana visits 1; HINCRBY user:9 visits 1; HINCRBY user:9 visits 1; HGET user:9 visits" }, "see": 'visits goes to 3, and the last HGET reads "3", without reading the whole hash first.' }, { "say": "Use a hash command on a string.", "set": { "script": "SET user:9 Ana; HSET user:9 name Bo" }, "see": "HSET fails with WRONGTYPE: user:9 holds a string, not a hash." }], "real": [{ "title": "redis-cli", "lang": "redis-cli", "code": "HSET product:7 name Basil price 4 stock 25\nHINCRBY product:7 stock -3\nHGET product:7 stock" }, { "title": "redis-py", "lang": "Python", "code": 'r.hset("product:7", mapping={"name": "Basil", "price": 4, "stock": 25})\nr.hincrby("product:7", "stock", -3)\nproduct = r.hgetall("product:7")' }], "quiz": [{ "q": "Why use a hash rather than one JSON string for a product?", "opts": ["You can change one field without rewriting the others", "Hashes use no memory", "JSON cannot be stored in Redis"], "a": 0, "why": "Single-field updates avoid overwriting other fields changed at the same time." }, { "q": "What happens if you HSET a key that holds a list?", "opts": ["The list is converted", "A new key is created", "WRONGTYPE error"], "a": 2, "why": "Each key has one type; commands for another type are refused." }] }, { "id": "redis-zsets", "title": "Sorted sets: a live leaderboard", "level": "Intermediate", "sim": "redis-zsets", "tags": ["redis", "sorted sets", "leaderboard", "zadd", "zrank"], "what": "A sorted set is a set where each member has a score. Redis keeps it ordered by score at all times.", "analogy": "A sports league table that reorders itself the moment any result comes in.", "problem": "A game with a million players needs the top 10 and each player's rank, updated on every point scored.", "why": "Sorting a million rows on every request is too slow.\n\nA sorted set pays a small cost on each update to stay sorted, so reading the top or a rank is instant.", "idea": "ZADD sets scores, ZINCRBY adds to one. ZREVRANGE 0 9 WITHSCORES gives the top ten; ZREVRANK gives a member's place from the top, counting from 0.\n\nScores can be times too: a sorted set of timestamps is a time-ordered feed or a sliding-window rate limiter.", "watch": ["The board reordering when bo's score jumps.", "The top three read without any sorting step.", "A rank answered directly."], "explore": "Give the last player a big ZINCRBY and watch them climb past everyone.", "use": 'Leaderboards, priority queues, "most popular" lists, time-ordered feeds and rate limiters.', "avoid": "Do not use a sorted set when you only need membership; a plain set is smaller.", "costs": ["Each member costs more memory than in a plain set, because of the score and the ordering structure.", "Updates take a little longer than a set's, growing slowly (logarithmically) with size."], "mistakes": ["Forgetting that ranks count from 0, so ZREVRANK 0 is first place.", "Using ZRANGE when you wanted the highest scores first; use ZREVRANGE or ZRANGE … REV."], "tries": [{ "say": "Let the last player overtake.", "set": { "script": "ZADD board 10 ana 20 bo 30 cy; ZINCRBY board 25 ana; ZREVRANGE board 0 -1 WITHSCORES" }, "see": "ana jumps from last to first with 35, ahead of cy's 30." }, { "say": "Ask for a rank both ways.", "set": { "script": "ZADD board 10 ana 20 bo 30 cy; ZRANK board ana; ZREVRANK board ana" }, "see": "ana is in place 1 from the bottom and place 3 from the top." }], "real": [{ "title": "redis-cli", "lang": "redis-cli", "code": "ZADD board 120 ana 95 bo 140 cy\nZINCRBY board 50 bo\nZREVRANGE board 0 2 WITHSCORES\nZREVRANK board bo" }, { "title": "redis-py", "lang": "Python", "code": 'r.zincrby("board", 50, "bo")\ntop3 = r.zrevrange("board", 0, 2, withscores=True)\nplace = r.zrevrank("board", "bo") + 1' }], "quiz": [{ "q": "ZREVRANK board cy replies 0. Where is cy?", "opts": ["Last", "First", "Not in the set"], "a": 1, "why": "Ranks count from 0, and ZREVRANK counts from the highest score." }, { "q": 'Why is "top 10" instant on a sorted set?', "opts": ["Redis caches it", "It reads only 10 random members", "The set is always kept in score order"], "a": 2, "why": "Order is maintained on every write, so reading the top is just reading the start." }] }, { "id": "redis-cache", "title": "Cache-aside", "level": "Intermediate", "sim": "redis-cache", "tags": ["redis", "cache", "cache-aside", "ttl", "invalidation"], "what": "Cache-aside: the app looks in Redis first; on a miss it reads the database and stores the answer in Redis with a TTL.", "analogy": "Keeping today's prices on a whiteboard by the till, and checking the stockroom ledger only when the board has nothing.", "problem": "Product pages hit the database thousands of times a second for the same few products.", "why": "Most reads ask for the same popular things. Answering them from memory spares the database.\n\nBut a copy can go stale. The TTL and what you do on writes decide how stale.", "idea": "Read: GET; if nil, query the database, then SET key value EX ttl.\n\nWrite: update the database, then delete the cached copy so the next read fetches the new value.", "watch": ["Misses going to the database and filling the cache.", "Hits answered without the database.", "A stale price served after the database changes."], "explore": "Switch to deleting the cached copy on change, and compare the stale answers with the 60-second TTL.", "use": "Read-heavy data that changes rarely: product details, profiles, settings, rendered pages.", "avoid": "Do not cache data that must always be exact at read time, like a bank balance, without invalidating on every write.", "costs": ["Every miss pays for both Redis and the database.", "Stale data for up to the TTL unless you invalidate on writes."], "mistakes": ["Updating the cache instead of deleting it on writes, which can race with a concurrent read and store an old value.", "Giving every key the same TTL, so they all expire at once and the database gets a burst of misses."], "tries": [{ "say": "Use a 10-second TTL.", "set": { "ttl": "10", "inval": "none" }, "see": "1 answer is stale; at 15 s the copy has expired, so it is fetched again with the new price." }, { "say": "Delete the cached copy when the price changes.", "set": { "ttl": "60", "inval": "del" }, "see": "No stale answers: the read at 6 s misses and fetches price 5." }], "real": [{ "title": "redis-py", "lang": "Python", "code": 'def get_product(pid):\n    key = f"product:{pid}"\n    hit = r.get(key)\n    if hit: return json.loads(hit)\n    row = db.fetch_product(pid)\n    r.set(key, json.dumps(row), ex=60)\n    return row\n\ndef set_price(pid, price):\n    db.update_price(pid, price)\n    r.delete(f"product:{pid}")' }], "quiz": [{ "q": "On a cache miss in cache-aside, who fills the cache?", "opts": ["The app, after reading the database", "Redis, automatically", "The database"], "a": 0, "why": "The app reads the source of truth and writes the answer to Redis itself." }, { "q": "The price changes in the database. How do you stop stale reads?", "opts": ["Wait for the TTL", "Restart Redis", "Delete the cached key when you write"], "a": 2, "why": "Deleting the copy makes the next read fetch the new value." }] }, { "id": "redis-ratelimit", "title": "Rate limiting", "level": "Intermediate", "sim": "redis-ratelimit", "tags": ["redis", "rate limiting", "incr", "sorted sets", "sliding window"], "what": "A rate limiter counts each user's recent requests in Redis and rejects them past a limit. Fixed windows use a counter; sliding windows use a sorted set of times.", "analogy": "A turnstile that lets five people through per minute. A fixed clock resets it on the minute; a sliding one looks at the last 60 seconds.", "problem": "One user's script sends hundreds of requests a second and slows the site for everyone.", "why": "Every app server must agree on the count, so it lives in a shared, fast place: Redis.\n\nHow you count decides how fair the limit is at the edges of each window.", "idea": "Fixed window: INCR rl:user:<window start>, EXPIRE it with the window. Allow while the count is within the limit.\n\nSliding window: remove entries older than the window from a sorted set (ZREMRANGEBYSCORE), count the rest (ZCARD), and add the new request if there is room.", "watch": ["The counter resetting to 1 at the 10-second mark.", "Requests landing in allowed or rejected.", "How many slip through within 10 seconds with each method."], "explore": "Compare the fixed and sliding windows at the same limit and count how many get through across the 10-second edge.", "use": "APIs, login attempts, message sending, anything one client could abuse.", "avoid": "Do not rely on a fixed window when bursts across the window edge would hurt; use a sliding window or a token bucket.", "costs": ["A sliding window stores one entry per allowed request, so it uses more memory.", "Each check is a few Redis commands; group them in one pipeline or script."], "mistakes": ["Calling INCR and EXPIRE separately and losing the EXPIRE, leaving a counter that never resets.", "Keying the limit by IP alone, which punishes everyone behind one office router."], "tries": [{ "say": "Use a sliding window.", "set": { "algo": "sliding", "limit": 5 }, "see": "Only 5 are allowed; every request from 9.8 s on is rejected because 5 already happened in the last 10 seconds." }, { "say": "Use a fixed window with a limit of 3.", "set": { "algo": "fixed", "limit": 3 }, "see": "6 are allowed: 3 before and 3 just after the 10-second mark, all within 2.6 seconds." }], "real": [{ "title": "redis-py, fixed window", "lang": "Python", "code": 'window = int(time.time()) // 10 * 10\nkey = f"rl:{user}:{window}"\nn = r.incr(key)\nif n == 1: r.expire(key, 10)\nallowed = n <= 5' }, { "title": "redis-py, sliding window", "lang": "Python", "code": 'now = int(time.time() * 1000)\np = r.pipeline()\np.zremrangebyscore(f"rl:{user}", "-inf", now - 10_000)\np.zcard(f"rl:{user}")\n_, count = p.execute()\nif count < 5:\n    r.zadd(f"rl:{user}", {str(uuid.uuid4()): now}); r.expire(f"rl:{user}", 10)' }], "quiz": [{ "q": "With a fixed 10-second window and a limit of 5, how many requests can pass within 1 second?", "opts": ["5", "Up to 10, across a window edge", "1"], "a": 1, "why": "5 at the end of one window and 5 at the start of the next can arrive within a second." }, { "q": "What does the sliding window store?", "opts": ["One counter", "The user's last request only", "The time of each allowed request"], "a": 2, "why": "It keeps timestamps in a sorted set and counts those within the window." }] }, { "id": "redis-lock", "title": "A lock with SET NX and a timeout", "level": "Intermediate", "sim": "redis-lock", "tags": ["redis", "lock", "set nx", "mutex", "distributed"], "what": "SET key value NX EX seconds creates a key only if it does not exist, with an expiry. That makes a simple lock that frees itself.", "analogy": "A single meeting-room key on a hook. Whoever takes it has the room; it has a timer that returns it to the hook if they forget.", "problem": "Two servers run the nightly report job. Both must not run it at the same time.", "why": 'Checking "is anyone running it?" and then starting leaves a gap where both see "no".\n\nSET NX takes the lock in one atomic step, and the expiry stops a crashed holder from blocking everyone forever.', "idea": `Each worker tries SET lock:report <its id> NX EX 10. OK means it holds the lock; nil means someone else does.

Release with "delete only if the value is still mine", done in one step (a short Lua script), so you never delete someone else's lock.`, "watch": ["A's SET succeeding and B's returning nil.", "The lock's time left.", "B getting the lock once A lets go."], "explore": "Make A take the lock and never release it, then wait 11 seconds: the lock expires and B gets in.", "use": "Making sure only one worker runs a job, or one process updates a shared thing, at a time.", "avoid": "Do not rely on a single Redis lock where two holders at once would corrupt money or data; use the database's own transactions or a fencing token.", "costs": ["If the work takes longer than the expiry, the lock frees itself mid-job and a second worker can start.", "A single Redis server is a single point of failure for the lock."], "mistakes": ["Releasing with plain DEL, which can delete a lock another worker took after yours expired.", "Taking the lock with SETNX and EXPIRE as two commands; a crash between them leaves a lock that never expires."], "tries": [{ "say": "Let A crash while holding the lock.", "set": { "script": "A> SET lock:report A NX EX 10; sleep 11; B> SET lock:report B NX EX 10" }, "see": "A never releases the lock, but after 11 seconds it has expired and B takes it." }, { "say": "Have B keep trying while A holds it.", "set": { "script": "A> SET lock:report A NX EX 10; B> SET lock:report B NX EX 10; B> SET lock:report B NX EX 10" }, "see": "B is refused twice with nil while A holds the lock." }], "real": [{ "title": "redis-cli", "lang": "redis-cli", "code": "SET lock:report worker-7 NX EX 30   # OK or (nil)" }, { "title": "redis-py, safe release", "lang": "Python", "code": `import uuid
me = str(uuid.uuid4())
if r.set("lock:report", me, nx=True, ex=30):
    try: build_report()
    finally:
        r.eval("if redis.call('get', KEYS[1]) == ARGV[1] then return redis.call('del', KEYS[1]) end return 0",
               1, "lock:report", me)` }], "quiz": [{ "q": "Why give the lock an expiry?", "opts": ["So a crashed holder cannot block everyone forever", "To save memory", "Redis requires it"], "a": 0, "why": "Without one, a holder that dies never releases the lock." }, { "q": "Why not release with plain DEL?", "opts": ["DEL is slow", "It may delete a lock another worker took after yours expired", "DEL cannot delete strings"], "a": 1, "why": "Check that the value is still yours, in the same atomic step, before deleting." }] }, { "id": "redis-evict", "title": "Eviction policies", "level": "Advanced", "sim": "redis-evict", "tags": ["redis", "maxmemory", "eviction", "lru", "lfu"], "what": "When Redis reaches maxmemory, its eviction policy decides what to delete to make room, or refuses writes.", "analogy": "A fridge with a fixed size. When it is full you throw out what you used longest ago, what you use least, or what goes off soonest; or you stop buying.", "problem": "Your cache keeps growing until the server runs out of memory, and you must choose what gets dropped.", "why": "Memory is finite and expensive. A cache must forget something.\n\nThe right policy keeps the data you will ask for again.", "idea": "allkeys-lru drops the key idle the longest; allkeys-lfu the key used least often (a counter that decays over time); volatile-ttl the key closest to expiring; noeviction refuses writes with an OOM error.\n\nReal Redis picks by sampling a few keys (maxmemory-samples, default 5), so its choice is close to, not exactly, the best.", "watch": ["The memory bar filling up.", "Which page each policy removes.", "The OOM error under noeviction."], "explore": "Run the same traffic under allkeys-lru and allkeys-lfu and see which keeps the home page.", "use": "allkeys-lru or allkeys-lfu for caches; noeviction for data you must not lose silently; volatile-* when only some keys are disposable.", "avoid": "Do not run a cache with noeviction: once full, every write fails.", "costs": ["LFU needs time to learn: a new key starts with a low count and can be evicted early.", "Sampling means an evicted key is not always the very best choice."], "mistakes": ["Leaving maxmemory unset on a cache, so Redis grows until the operating system kills it.", "Using a volatile policy when few keys have a TTL, so there is nothing it may evict."], "tries": [{ "say": "Switch to allkeys-lfu.", "set": { "policy": "allkeys-lfu" }, "see": "page:b goes: it was used once, long ago. The home page, page:a, stays." }, { "say": "Switch to noeviction.", "set": { "policy": "noeviction" }, "see": "page:f is accepted and memory goes over the limit; page:g is then refused with an OOM error." }, { "say": "Switch to volatile-ttl.", "set": { "policy": "volatile-ttl" }, "see": "page:d goes: of the keys with a TTL, it is the one closest to expiring." }], "real": [{ "title": "redis.conf", "lang": "config", "code": "maxmemory 2gb\nmaxmemory-policy allkeys-lfu\nmaxmemory-samples 5" }, { "title": "redis-cli", "lang": "redis-cli", "code": "CONFIG SET maxmemory-policy allkeys-lru\nINFO stats      # evicted_keys, keyspace_hits, keyspace_misses" }], "quiz": [{ "q": "Which policy keeps a page read 30 times an hour ago over pages read once a minute ago?", "opts": ["allkeys-lfu", "allkeys-lru", "noeviction"], "a": 0, "why": "LFU ranks by how often a key is used; LRU only by how recently." }, { "q": "What does a write get under noeviction when memory is full?", "opts": ["It evicts the oldest key", "An OOM error", "It is queued"], "a": 1, "why": "noeviction never deletes data; writes that need memory are refused." }] }, { "id": "redis-cluster", "title": "Redis Cluster and hash slots", "level": "Advanced", "sim": "redis-cluster", "tags": ["redis", "cluster", "hash slots", "hash tags", "crossslot"], "what": "Redis Cluster spreads keys over several primaries using 16,384 hash slots. A key's slot is the CRC16 of its name modulo 16,384.", "analogy": "A post office with 16,384 numbered boxes split between three counters. Your name decides the box, and the box decides the counter.", "problem": "Your data and traffic outgrow one Redis server, so keys must be spread across several, and every client must know where each key lives.", "why": "Slots make the split fixed and cheap to compute. Moving data between servers means moving slots, not rehashing every key.\n\nBut commands that touch several keys only work when those keys share a slot.", "idea": "slot = CRC16(key) mod 16384, and each primary owns ranges of slots.\n\nIf a key contains {…}, only the part inside the braces is hashed. {user:1}:name and {user:1}:cart share a slot, so MSET and transactions can use both.", "watch": ["Each key's slot and the node that owns it.", "The MSET refused with CROSSSLOT.", "Hash tags putting related keys on one node."], "explore": "Switch the key names to hash tags and watch all three land on the same node.", "use": "Data or traffic too big for one Redis server, with keys you can group by something small like a user.", "avoid": "Do not put a huge group under one hash tag; it all lands on one node and makes it hot.", "costs": ["Multi-key commands, transactions and scripts must stay within one slot.", "Clients must follow MOVED redirects when slots move between nodes."], "mistakes": ["Using MGET or MSET across unrelated keys in a cluster and getting CROSSSLOT errors.", "Hash-tagging everything with the same tag, which puts all data on one node."], "tries": [{ "say": "Use hash tags.", "set": { "keys": "tags" }, "see": "All three keys land in slot 10778 on node B, and the MSET succeeds." }], "real": [{ "title": "redis-cli", "lang": "redis-cli", "code": "CLUSTER KEYSLOT user:1:name        # (integer) 12440\nCLUSTER KEYSLOT {user:1}:name      # (integer) 10778\nMSET {user:1}:name Ana {user:1}:cart 3" }, { "title": "redis-py cluster", "lang": "Python", "code": 'from redis.cluster import RedisCluster\nrc = RedisCluster(host="localhost", port=7000)\nrc.mset({"{user:1}:name": "Ana", "{user:1}:cart": "3"})' }], "quiz": [{ "q": "How many hash slots does Redis Cluster have?", "opts": ["1,024", "16,384", "65,536"], "a": 1, "why": "Every key maps to one of 16,384 slots." }, { "q": "Which keys share a slot?", "opts": ["user:1:name and user:1:cart", "Any keys starting with user", "{user:1}:name and {user:1}:cart"], "a": 2, "why": "Only the part inside braces is hashed, so the same tag gives the same slot." }] }, { "id": "cass-keys", "title": "Choosing the primary key", "level": "Beginner", "sim": "cass-keys", "tags": ["cassandra", "partition key", "clustering column", "data modelling"], "what": "In Cassandra the primary key does two jobs: the partition key picks which node holds a row, and the clustering columns sort rows inside that partition.", "analogy": "A filing cabinet per drawer label. The label (partition key) decides which drawer a letter goes in; inside the drawer, letters are kept in date order (clustering column).", "problem": "A chat app must show one channel's messages for one day, newest first, for millions of users, and never let one channel's data grow without limit.", "why": "Cassandra can only find rows fast when the query names the partition. Inside one partition, rows sit on disk in clustering order.\n\nSo the right primary key makes the main query one lookup on one node, already sorted.", "idea": "Pick the partition key from what every query gives you exactly, and add a time bucket (day, week) if it would grow forever.\n\nPick the clustering columns from the order you want rows back in.", "watch": ["Each partition hashing to a node.", "How many partitions one channel becomes under each key.", "The query landing on one node, or being refused."], "explore": "Switch between the three keys and watch the biggest partition's row count and how many nodes the query asks.", "use": "Every Cassandra table starts here: write down the queries first, then choose a key for each.", "avoid": "Do not copy a relational schema with an id key and hope to filter later. Cassandra won't filter on non-key columns without scanning.", "costs": ["A key built for one query is often useless for another, so you end up with more tables.", "Time buckets mean a query over a long range reads several partitions."], "mistakes": ["Using a low-variety value like country or status as the partition key, so a few partitions get all the data.", "Leaving out a time bucket for data that grows forever, like messages or sensor readings."], "tries": [{ "say": "Key on the channel alone, with day and sent as clustering columns.", "set": { "pk": "channel" }, "see": "Each channel is one partition on one node. The query asks one node, but #general's single partition is on course for 973 rows a year, and it never closes." }, { "say": "Key on the message id.", "set": { "pk": "id" }, "see": "24 tiny partitions scattered over the nodes; the query is refused without ALLOW FILTERING, and then reads all 24 rows on 4 nodes." }], "real": [{ "title": "CQL", "lang": "CQL", "code": "CREATE TABLE messages (\n  channel text, day date, sent timestamp, author text, body text,\n  PRIMARY KEY ((channel, day), sent)\n) WITH CLUSTERING ORDER BY (sent DESC);\n\nSELECT * FROM messages WHERE channel = 'general' AND day = '2026-12-02';" }, { "title": "Python driver", "lang": "Python", "code": 'from cassandra.cluster import Cluster\ns = Cluster(["127.0.0.1"]).connect("chat")\nrows = s.execute(\n    "SELECT sent, author, body FROM messages WHERE channel = %s AND day = %s",\n    ("general", "2026-12-02"))' }], "quiz": [{ "q": "In PRIMARY KEY ((channel, day), sent), what decides which node stores a row?", "opts": ["sent", "channel and day together", "channel only"], "a": 1, "why": "The inner parentheses are the partition key: both values together are hashed to a token." }, { "q": "Why add day to the partition key of a messages table?", "opts": ["To sort messages", "To make each partition stop growing", "To make writes go to every node"], "a": 1, "why": "A partition per channel per day closes at midnight, so no partition grows forever." }] }, { "id": "cass-ring", "title": "The token ring and virtual nodes", "level": "Beginner", "sim": "cass-ring", "tags": ["cassandra", "token ring", "consistent hashing", "vnodes", "murmur3"], "what": "Cassandra hashes each partition key to a token, a number on a ring. Each node owns parts of the ring, and a key belongs to the node whose token comes next clockwise.", "analogy": "A round table with seats. Guests (keys) arrive at random places and walk clockwise to the next waiter (node) who serves them.", "problem": "Rows must be spread over many machines evenly, and with no central list of where every row lives.", "why": "Anyone can compute the hash of a key, so any node can tell which node owns it, with no lookup table.\n\nBut one token per node leaves uneven arcs. Giving each node many small tokens (virtual nodes) evens them out.", "idea": "Token = Murmur3(partition key). Owner = the first node token at or after it, going clockwise.\n\nnum_tokens sets how many tokens each node takes; 16 is the default since Cassandra 4.", "watch": ["Nodes joining and claiming arcs of the ring.", "Each key's dashed walk to the next node token.", "The share of the ring each node ends up with."], "explore": "Set 4 nodes and switch tokens per node from 1 to 16: watch the biggest and smallest shares move toward 25%.", "use": "Any system that spreads keys over machines without a directory: Cassandra, ScyllaDB, DynamoDB's partitioning, Riak and many caches.", "avoid": "Don't assume each node holds an equal share with very few tokens per node; measure with nodetool status.", "costs": ["More tokens per node means more ranges to track and repair.", "A range query over keys in order is impossible: hashing scatters neighbouring keys."], "mistakes": ["Expecting keys that look alike (user:1, user:2) to sit together. Their hashes are unrelated.", "Running with one token per node and a handful of nodes, then wondering why one node is full."], "tries": [{ "say": "Use 16 tokens per node.", "set": { "nodes": 4, "vnodes": "16" }, "see": "The arcs get small and mixed; the biggest share falls to about 30% and the smallest rises to about 21%." }, { "say": "One token each on 6 nodes.", "set": { "nodes": 6, "vnodes": "1" }, "see": "Very uneven: one node owns far more than a sixth, another owns almost nothing." }], "real": [{ "title": "CQL and nodetool", "lang": "CQL", "code": "SELECT token(user_id), user_id FROM users LIMIT 5;\n\n-- shell: how much of the ring each node owns\n-- nodetool status app" }, { "title": "cassandra.yaml", "lang": "YAML", "code": "num_tokens: 16\nallocate_tokens_for_local_replication_factor: 3" }], "quiz": [{ "q": "A key's token falls between node B's token and node C's token, going clockwise. Who owns it?", "opts": ["B", "C", "Whoever is less busy"], "a": 1, "why": "Walk clockwise from the key's token: the first node token you meet is C's." }, { "q": "What do virtual nodes improve?", "opts": ["How evenly data spreads", "How fast one key is read", "How many replicas there are"], "a": 0, "why": "Many small arcs per node average out, so each node owns close to its fair share." }] }, { "id": "cass-rf", "title": "Replication factor and failures", "level": "Beginner", "sim": "cass-rf", "tags": ["cassandra", "replication", "replication factor", "availability"], "what": "The replication factor (RF) is how many nodes keep a copy of every row: the owner on the ring, plus the next nodes clockwise.", "analogy": "Keeping copies of your house key with neighbours: with three copies, losing one still leaves two.", "problem": "Machines fail every day in a big cluster. Data must stay readable when one or two are down.", "why": "With RF copies, a read needs only some of them to answer.\n\nWith RF = 3 and QUORUM (2 of 3), any one node can be down and every query still works.", "idea": "Replicas = the token's owner and the next RF - 1 distinct nodes clockwise.\n\nRF is set per keyspace. Most production keyspaces use RF = 3 in each data centre.", "watch": ["Each row's copies landing on RF nodes.", "Nodes going down and their copies greying out.", "Rows that can't reach QUORUM turning red."], "explore": "Set RF to 1 and take one node down, then set RF to 3 with two nodes down. Compare how many rows survive.", "use": "Choose RF when you create a keyspace. RF = 3 with QUORUM is the usual default for data you care about.", "avoid": "Avoid RF = 1 for anything you can't rebuild: one dead disk loses data.", "costs": ["Every copy costs disk space and network traffic on every write.", "More copies mean more work for repair."], "mistakes": ["Using SimpleStrategy in production, which ignores racks and data centres. Use NetworkTopologyStrategy.", "Raising RF without running a repair, so the new copies start empty."], "tries": [{ "say": "Only one copy, one node down.", "set": { "rf": 1, "down": "1" }, "see": "Node C goes down and user:ana has no live copy at all: unreadable until C returns." }, { "say": "Three copies, two nodes down.", "set": { "rf": 3, "down": "2" }, "see": "Every row still has a live copy, but 2 rows can't reach QUORUM (2 of 3)." }], "real": [{ "title": "CQL", "lang": "CQL", "code": "CREATE KEYSPACE shop WITH replication = {\n  'class': 'NetworkTopologyStrategy', 'eu-west': 3, 'us-east': 3\n};" }, { "title": "nodetool", "lang": "Shell", "code": "# which nodes hold this key in this table\nnodetool getendpoints shop carts ana" }], "quiz": [{ "q": "RF = 3 and reads at QUORUM. How many replicas of a row can be down while reads still work?", "opts": ["0", "1", "2"], "a": 1, "why": "QUORUM of 3 is 2, so one replica can be down." }, { "q": "With RF = 3, where are a row's copies?", "opts": ["On three random nodes", "On the token's owner and the next two nodes clockwise", "All on one node, three times"], "a": 1, "why": "Replicas follow the ring clockwise from the owner, skipping nodes already chosen." }] }, { "id": "cass-scale", "title": "Adding a node: who moves?", "level": "Intermediate", "sim": "cass-scale", "tags": ["cassandra", "scaling", "consistent hashing", "rebalancing"], "what": "When a node joins the ring it takes over some token ranges, and only the rows in those ranges move to it.", "analogy": "A new cashier opens a till and only some people from each queue walk over, instead of everyone lining up again.", "problem": "Your cluster is full and you add a machine. If adding one machine moves most of the data, the cluster drowns in copying.", "why": "With hash mod N, changing N changes almost every key's answer.\n\nOn a ring, a new node only takes the arcs just before its tokens, so about 1/N of the data moves, and all of it goes to the new node.", "idea": "Ring: moved ≈ 1 / (new number of nodes).\n\nhash mod N: moved ≈ 1 − 1 / (new number of nodes), with keys shuffling between old nodes too.", "watch": ["The new node's empty column joining.", "The few chips that glide to the new node.", "How many of 1,000 keys moved under each scheme."], "explore": "Switch to hash mod N and add a node again: count how many chips jump, including between old nodes.", "use": "Adding capacity to Cassandra, DynamoDB, distributed caches or any sharded store that should grow without a full reshuffle.", "avoid": "Don't place keys with hash mod N if the number of machines will ever change.", "costs": ["The new node still has to stream its ranges from the others, which uses disk and network for a while.", "After adding nodes, old nodes keep the moved data until nodetool cleanup runs."], "mistakes": ["Adding several nodes at once without waiting for each to finish joining.", "Forgetting nodetool cleanup, so old nodes keep data they no longer own."], "tries": [{ "say": "Grow from 3 to 4 nodes with hash mod N.", "set": { "from": 3, "scheme": "mod" }, "see": "Most chips change node, some between old nodes; 770 of 1,000 keys move." }, { "say": "Grow from 5 to 6 nodes on the ring.", "set": { "from": 5, "scheme": "ring" }, "see": "Only a few chips move, all to node F; roughly a sixth of the 1,000 keys." }], "real": [{ "title": "nodetool", "lang": "Shell", "code": "# on the new node, after it has joined (UN in nodetool status)\nnodetool status\n# then on every old node, drop data it no longer owns\nnodetool cleanup" }, { "title": "Python: ring vs mod N", "lang": "Python", "code": 'import bisect, mmh3\ndef owner(ring, key):  # ring: sorted list of (token, node)\n    t = mmh3.hash64(key)[0]\n    i = bisect.bisect_left(ring, (t, ""))\n    return ring[i % len(ring)][1]' }], "quiz": [{ "q": "On a ring with 4 nodes, a 5th joins. Roughly what share of the data moves?", "opts": ["About a fifth", "About four fifths", "None"], "a": 0, "why": "The new node should own about 1/5 of the ring, and only that moves." }, { "q": "With hash mod N, where does moved data go when a node is added?", "opts": ["Only to the new node", "Between many nodes, old ones included", "Nowhere"], "a": 1, "why": "Changing N changes most keys' answers, so keys shuffle everywhere." }] }, { "id": "cass-query", "title": "What a query may ask", "level": "Intermediate", "sim": "cass-query", "tags": ["cassandra", "cql", "allow filtering", "secondary index", "queries"], "what": "A fast Cassandra query names the full partition key, and may add conditions on clustering columns. Anything else is refused or becomes a scan of every node.", "analogy": "A post office: give the street and house number and a carrier goes straight there. Ask for every red door in town and someone has to walk every street.", "problem": "A developer writes WHERE placed > 'dec-10' on an orders table and Cassandra refuses with a warning about ALLOW FILTERING.", "why": "Without the partition key the coordinator can't know which nodes hold the rows, so it would have to ask all of them and read everything.\n\nCassandra refuses rather than let that happen by surprise.", "idea": "Allowed and fast: = on every partition key column, then =, <, >, ranges on clustering columns in order.\n\nPossible but costly: ALLOW FILTERING (a scan) or a secondary index (asks every node).", "watch": ["The coordinator going to one node when the partition key is given.", "A range read as one sorted slice inside the partition.", "Every node lighting up for a scan or an index query."], "explore": "Run each of the four queries and compare 'Nodes asked' and 'Rows read'.", "use": "Check every query you plan against this rule before you design a table.", "avoid": "Avoid ALLOW FILTERING in application code unless the query also names a partition.", "costs": ["Each new kind of query may need a new table.", "Secondary indexes add work to every write on every node."], "mistakes": ["Adding ALLOW FILTERING to silence the error, then seeing timeouts as the table grows.", "Indexing a column with only a few values (like status) and querying it without the partition key."], "tries": [{ "say": "Ask by date without naming the customer.", "set": { "q": "nopk" }, "see": "Refused; with ALLOW FILTERING all 4 nodes and all 19 rows are read to return 6." }, { "say": "Ask one customer for a date range.", "set": { "q": "range" }, "see": "One node, one partition, and only the rows between dec-10 and dec-20 are read." }], "real": [{ "title": "CQL", "lang": "CQL", "code": "-- fast: partition key, then a clustering range\nSELECT * FROM orders_by_customer\nWHERE customer = 'c2' AND placed >= '2026-12-10' AND placed <= '2026-12-20';\n\n-- refused without ALLOW FILTERING\nSELECT * FROM orders_by_customer WHERE placed >= '2026-12-10';" }, { "title": "Python driver", "lang": "Python", "code": 'q = s.prepare("SELECT * FROM orders_by_customer WHERE customer = ? AND placed >= ?")\nfor row in s.execute(q, ("c2", date(2026, 12, 10))):\n    print(row.placed, row.total)' }], "quiz": [{ "q": "Which query is fast on PRIMARY KEY ((customer), placed)?", "opts": ["WHERE placed > X", "WHERE customer = 'c2' AND placed > X", "WHERE total > 50"], "a": 1, "why": "It names the partition key, then ranges over the clustering column." }, { "q": "How does a secondary index query without the partition key run?", "opts": ["On one node", "On every node, each checking its own local index", "It is refused"], "a": 1, "why": "Each node indexes only its own rows, so the coordinator must ask all of them." }] }, { "id": "cass-denorm", "title": "One table per query", "level": "Intermediate", "sim": "cass-denorm", "tags": ["cassandra", "denormalization", "data modelling", "batch"], "what": "In Cassandra you design a table for each query and write the same data into each of them, instead of joining at read time.", "analogy": "A library that shelves a copy of each book by author and another copy by subject, so any visitor finds it in one place.", "problem": "The chat app also needs a page of everything one user wrote. The messages table is keyed by channel, so that page would scan the whole cluster.", "why": "Cassandra has no joins and no cheap scans, but writes are fast and disk is cheap.\n\nSo you pay at write time, writing a row per table, and every read becomes one partition.", "idea": "List the queries. For each, a table whose partition key is what the query gives.\n\nWrite to all of them together, often in a logged batch so they don't drift apart.", "watch": ["Each post being written into two tables at once.", "The channel page reading one partition.", "The user page reading one partition, or scanning, depending on the design."], "explore": "Switch to one table and watch the user page turn into a full scan.", "use": "Any read pattern that needs a different partition key from the main table: by user, by day, by status.", "avoid": "Avoid a new table for a rare admin query; a scan run once a night can be fine.", "costs": ["Every write costs one write per table.", "The copies can disagree if one write fails and isn't retried."], "mistakes": ["Writing the second table in a separate request and ignoring its failures.", "Using a batch for many partitions just to save round trips; batches are for keeping tables in step, not speed."], "tries": [{ "say": "Use a single table.", "set": { "design": "one" }, "see": "Each post is one write, but ana's page needs ALLOW FILTERING and reads all 6 rows in 3 partitions to find 3." }], "real": [{ "title": "CQL", "lang": "CQL", "code": "BEGIN BATCH\n  INSERT INTO messages_by_channel (channel, sent, author, body) VALUES (?, ?, ?, ?);\n  INSERT INTO messages_by_user (author, sent, channel, body) VALUES (?, ?, ?, ?);\nAPPLY BATCH;" }, { "title": "Python driver", "lang": "Python", "code": "from cassandra.query import BatchStatement\nb = BatchStatement()\nb.add(by_channel, (ch, sent, user, body))\nb.add(by_user, (user, sent, ch, body))\ns.execute(b)" }], "quiz": [{ "q": "Why is writing the same message to two tables normal in Cassandra?", "opts": ["Writes are cheap and it keeps every read to one partition", "It makes the data smaller", "Cassandra requires two tables"], "a": 0, "why": "You trade extra writes and disk for reads that never scan." }, { "q": "What does a logged batch of two inserts give you?", "opts": ["Both or neither, eventually", "Faster writes", "A join"], "a": 0, "why": "A logged batch is replayed until every statement in it has been applied." }] }, { "id": "cass-buckets", "title": "Keep partitions bounded: time buckets", "level": "Intermediate", "sim": "cass-buckets", "tags": ["cassandra", "wide partition", "time series", "bucketing"], "what": "A partition key that never changes for a stream of data makes one partition grow forever. Adding a time bucket to the key starts a fresh partition every day or month.", "analogy": "Starting a new notebook each month instead of gluing pages into one notebook until it won't close.", "problem": "A sensor table keyed by sensor works for a month. A year later one partition is hundreds of megabytes and reads, repairs and compaction on it crawl.", "why": "A partition always lives on the same replicas and is handled as one unit.\n\nCommon guidance is to keep partitions under about 100 MB and well under 100,000 rows.", "idea": "Partition key (sensor, day) or (sensor, month). Choose the bucket from the write rate so one bucket stays well under the limit.\n\nQueries over a long period read one partition per bucket.", "watch": ["The partition's bar growing over a day, week, month and year.", "New partitions starting with each bucket.", "The size crossing the 100 MB guideline, or never reaching it."], "explore": "Set 60 readings a minute and compare no bucket, month and day.", "use": "Time series, chat messages, event logs, activity feeds: anything keyed by an owner that keeps receiving rows.", "avoid": "Don't pick a bucket so small that normal queries read hundreds of partitions.", "costs": ["A query spanning many buckets makes many reads.", "The app must work out which buckets a time range covers."], "mistakes": ["Bucketing by a fixed size chosen on day one and never checking the real write rate.", "Forgetting that a few very busy keys (one huge customer) can still outgrow the bucket."], "tries": [{ "say": "Bucket by month at 60 readings a minute.", "set": { "bucket": "month", "rate": 60 }, "see": "Each month's partition reaches about 148 MB, past the 100 MB guideline, so the end step suggests a day bucket." }, { "say": "Bucket by day.", "set": { "bucket": "day", "rate": 10 }, "see": "365 partitions after a year, each 14,400 rows and about 0.8 MB." }], "real": [{ "title": "CQL", "lang": "CQL", "code": "CREATE TABLE readings (\n  sensor text, day date, ts timestamp, value double,\n  PRIMARY KEY ((sensor, day), ts)\n) WITH CLUSTERING ORDER BY (ts DESC)\n  AND compaction = {'class': 'TimeWindowCompactionStrategy'};" }, { "title": "Python: buckets for a range", "lang": "Python", "code": 'from datetime import date, timedelta\ndef days(start, end):\n    d = start\n    while d <= end:\n        yield d\n        d += timedelta(days=1)\nrows = [r for d in days(a, b) for r in s.execute(q, ("s1", d))]' }], "quiz": [{ "q": "Why is PRIMARY KEY ((sensor), ts) risky for a sensor that writes forever?", "opts": ["ts can't be sorted", "The sensor's partition grows without limit", "Writes are refused"], "a": 1, "why": "Every reading of that sensor lands in the same partition, forever." }, { "q": "What is the cost of bucketing by day?", "opts": ["Queries over a month read about 30 partitions", "Writes become slower", "Data is lost at midnight"], "a": 0, "why": "Each day is its own partition, so a long range reads one per day." }] }, { "id": "cass-cl", "title": "Consistency levels: ONE, QUORUM, ALL", "level": "Intermediate", "sim": "cass-cl", "tags": ["cassandra", "consistency level", "quorum", "tunable consistency"], "what": "Each Cassandra read and write says how many replicas must answer: ONE, QUORUM (a majority) or ALL. That choice sets how fresh reads are and how many failures you can survive.", "analogy": "Asking friends what time the film starts: ask one and you may get an old answer; ask a majority and at least one of them heard the change.", "problem": "A user updates a balance, refreshes the page and sees the old balance.", "why": "A write at ONE returns as soon as one replica has it. A read at ONE may then ask a replica the write hasn't reached.\n\nIf write replicas + read replicas > RF, the two groups always overlap, so the read sees the write.", "idea": "With RF = 3: QUORUM = 2. Writes at QUORUM plus reads at QUORUM: 2 + 2 > 3, always fresh.\n\nALL is fresh but fails if any replica is down.", "watch": ["The write's acknowledgement arriving after 1, 2 or 3 replicas.", "The read asking the fastest replica, which the write reached last.", "The stale-read count over 200 runs with random delays."], "explore": "Try ONE/ONE, then QUORUM/QUORUM, then ALL with a replica down.", "use": "QUORUM for both is the common default. ONE for data where a slightly old answer is fine, like view counts.", "avoid": "Avoid ALL for writes in production: one slow or dead replica fails the request.", "costs": ["Higher levels wait for slower replicas, so latency rises.", "Higher levels survive fewer failures."], "mistakes": ["Writing at ONE and reading at ONE, then assuming a read sees the write you just made.", "Using QUORUM across data centres when LOCAL_QUORUM was meant, adding a cross-region round trip."], "tries": [{ "say": "Write at QUORUM, read at QUORUM.", "set": { "w": "QUORUM", "r": "QUORUM" }, "see": "2 + 2 > 3, and 0 stale reads in 200 runs." }, { "say": "Write at ALL with a replica down.", "set": { "w": "ALL", "r": "ONE", "down": "yes" }, "see": "The second write fails because only 2 of 3 replicas can answer; over 200 runs, 200 of 600 operations fail." }], "real": [{ "title": "cqlsh", "lang": "CQL", "code": "CONSISTENCY QUORUM;\nUPDATE accounts SET balance = 80 WHERE id = 'ana';\nSELECT balance FROM accounts WHERE id = 'ana';" }, { "title": "Python driver", "lang": "Python", "code": 'from cassandra import ConsistencyLevel\nfrom cassandra.query import SimpleStatement\nq = SimpleStatement("SELECT balance FROM accounts WHERE id = %s",\n                    consistency_level=ConsistencyLevel.QUORUM)\ns.execute(q, ("ana",))' }], "quiz": [{ "q": "RF = 3. Which pair always reads its own write?", "opts": ["Write ONE, read ONE", "Write QUORUM, read QUORUM", "Write ONE, read QUORUM"], "a": 1, "why": "2 + 2 = 4 > 3, so the groups overlap. 1 + 2 = 3 isn't more than 3." }, { "q": "RF = 3, one replica is down. Which level fails?", "opts": ["ONE", "QUORUM", "ALL"], "a": 2, "why": "ALL needs all 3 replicas; QUORUM needs only 2." }] }, { "id": "cass-repair", "title": "Hinted handoff and read repair", "level": "Advanced", "sim": "cass-repair", "tags": ["cassandra", "hinted handoff", "read repair", "anti-entropy"], "what": "Cassandra heals replicas that missed writes in three ways: hints kept for a node that was down, read repair when a read finds replicas disagreeing, and full repair run by an operator.", "analogy": "A neighbour takes in your parcel while you are away and hands it over when you come home; if they forget, you notice the gap the next time you compare notes.", "problem": "A replica was down for a few minutes. When it comes back it has old data, and reads that land on it return stale answers.", "why": "Writes still succeed at QUORUM while one replica is down, so the cluster stays available.\n\nBut that replica now lags, and something must bring it up to date.", "idea": "Hinted handoff: another node stores the missed write and replays it when the replica returns.\n\nRead repair: a read above ONE that sees an older version writes the newest one back to the stale replica.", "watch": ["A node going down and a hint being kept for it.", "The hint replayed when the node returns.", "Read repair writing the newest value back to a stale replica."], "explore": "Turn hints off and read repair on, then both off. Watch node C's value at the end.", "use": "Hints and read repair run on their own. Schedule full repair (nodetool repair, or a tool like Reaper) within gc_grace_seconds.", "avoid": "Don't rely on hints alone for long outages: they are kept only for max_hint_window, 3 hours by default.", "costs": ["Hints take disk space on the node that keeps them.", "Read repair adds writes to some reads."], "mistakes": ["Never running full repair, so replicas drift and deleted data can come back.", "Reading at ONE and expecting read repair to fix things; it needs a read that compares replicas."], "tries": [{ "say": "Turn hinted handoff off.", "set": { "hints": "off", "rr": "on" }, "see": "C comes back with 1 item; the first read at ONE is stale, the QUORUM read repairs C, and the last read at ONE is fresh." }, { "say": "Turn both off.", "set": { "hints": "off", "rr": "off" }, "see": "C keeps 1 item to the end, and both reads at ONE return the old cart." }], "real": [{ "title": "nodetool", "lang": "Shell", "code": "nodetool statushandoff        # is hinted handoff running?\nnodetool repair -pr shop      # repair this node's primary ranges" }, { "title": "cassandra.yaml", "lang": "YAML", "code": "hinted_handoff_enabled: true\nmax_hint_window: 3h" }], "quiz": [{ "q": "What does hinted handoff do?", "opts": ["Stores a missed write and replays it when the replica returns", "Picks a new leader", "Deletes old data"], "a": 0, "why": "Another node keeps a hint for the down replica and delivers it later." }, { "q": "A replica was down for two days. What brings it fully up to date?", "opts": ["Hints", "A full repair", "Nothing is needed"], "a": 1, "why": "Hints are kept only for max_hint_window (3 hours by default); longer gaps need repair." }] }, { "id": "cass-write", "title": "The write path: commit log, memtable, SSTable", "level": "Intermediate", "sim": "cass-write", "tags": ["cassandra", "lsm tree", "memtable", "sstable", "commit log"], "what": "A Cassandra write appends to a commit log on disk and updates a sorted table in memory (the memtable). When the memtable is full it is written out as an immutable file, an SSTable.", "analogy": "Jotting orders in a notebook (commit log) and on a whiteboard (memtable); when the board is full you copy it neatly onto a new page in the ledger (SSTable) and wipe it.", "problem": "A database that updates rows in place on disk must find each row first, which makes heavy write traffic slow.", "why": "Appending to a log and changing memory are both very fast, and flushing a whole sorted memtable at once writes disk in one sweep.\n\nNothing on disk is ever updated in place.", "idea": "Write = commit log append + memtable update. Memtable full = flush to a new SSTable, clear the log.\n\nA newer write to the same key just shadows the older one; timestamps decide which wins.", "watch": ["Each write appearing in the commit log and the memtable.", "The memtable flushing as a new SSTable in key order.", "The same key ending up in more than one place."], "explore": "Make the memtable hold 2 rows, then 5. Count the SSTables you end up with.", "use": "Write-heavy work like events, logs, messages and sensor data, where an LSM tree shines.", "avoid": "Avoid workloads that rewrite the same few rows constantly and read them hard; old versions pile up until compaction.", "costs": ["Reads may have to look in several places.", "Old versions take space until compaction removes them."], "mistakes": ["Turning off the commit log for speed, then losing recent writes in a crash.", "Thinking an UPDATE reads the old row first. It doesn't; it writes a new version."], "tries": [{ "say": "Use a tiny memtable.", "set": { "mem": 2 }, "see": "Three flushes: sst-1, sst-2 and sst-3, and ana and ben each exist in more than one place." }], "real": [{ "title": "nodetool", "lang": "Shell", "code": "nodetool flush shop carts      # force the memtable to disk\nnodetool tablestats shop.carts # SSTable count, memtable size" }, { "title": "cassandra.yaml", "lang": "YAML", "code": "commitlog_sync: periodic\ncommitlog_sync_period: 10000ms\nmemtable_heap_space: 2048MiB" }], "quiz": [{ "q": "What happens on disk when you UPDATE a row in Cassandra?", "opts": ["The old row is rewritten in place", "A commit log entry is appended", "The SSTable holding the row is changed"], "a": 1, "why": "The write is appended to the commit log and kept in the memtable; SSTables are immutable." }, { "q": "When is an SSTable created?", "opts": ["On every write", "When the memtable is flushed", "When a read misses"], "a": 1, "why": "A full memtable is written out in key order as a new SSTable." }] }, { "id": "cass-read", "title": "The read path and Bloom filters", "level": "Advanced", "sim": "cass-read", "tags": ["cassandra", "bloom filter", "read path", "sstable"], "what": "A read checks the memtable, then SSTables from newest to oldest. A Bloom filter per SSTable says 'definitely not here' or 'maybe here', so most tables are skipped without touching disk.", "analogy": "Before searching a box in the attic, you check the label on it: if the label says no winter clothes, you don't open it.", "problem": "After many flushes a node has dozens of SSTables. Opening each one for every read would be far too slow.", "why": "A Bloom filter is a small bit array in memory. It never says no when the key is there, so skipping on 'no' is safe.\n\nIt sometimes says maybe when the key isn't there (a false positive), costing one wasted disk read.", "idea": "Each key sets k bits in the filter. To test a key, check its k bits: any 0 means definitely absent.\n\nMore bits per key means fewer false positives.", "watch": ["Each table being skipped by its key range or its filter.", "The key's bit positions lighting up in each filter.", "A false positive costing a disk read for nothing."], "explore": "Read jay with a 32-bit filter, eve with an 8-bit filter, then ana with no filter.", "use": "Every SSTable read in Cassandra, ScyllaDB, RocksDB and HBase goes through a filter like this.", "avoid": "Don't shrink filters (raise bloom_filter_fp_chance) on tables that get many reads for missing keys.", "costs": ["Filters take memory on every node.", "False positives still happen, and each costs a disk read."], "mistakes": ["Thinking a 'maybe' means the key exists.", "Ignoring read latency as SSTable count grows; the fix is compaction, not bigger filters."], "tries": [{ "say": "Read a missing key with a small filter.", "set": { "key": "eve", "bits": "8" }, "see": "Three false positives: the filters of sst-3, sst-2 and sst-1 all say maybe, so 3 disk reads find nothing." }, { "say": "Read a missing key with a 32-bit filter.", "set": { "key": "jay", "bits": "32" }, "see": "Even a bigger filter can be wrong: sst-3's filter says maybe, one wasted disk read." }], "real": [{ "title": "CQL", "lang": "CQL", "code": "ALTER TABLE carts WITH bloom_filter_fp_chance = 0.01;" }, { "title": "Python: a Bloom filter", "lang": "Python", "code": "import mmh3\nclass Bloom:\n    def __init__(self, m, k): self.bits, self.m, self.k = [0] * m, m, k\n    def _pos(self, s): return [mmh3.hash(s, i) % self.m for i in range(self.k)]\n    def add(self, s):\n        for i in self._pos(s): self.bits[i] = 1\n    def maybe(self, s): return all(self.bits[i] for i in self._pos(s))" }], "quiz": [{ "q": "A Bloom filter says 'definitely not here'. Can the key be in that SSTable?", "opts": ["Yes, sometimes", "No, never", "Only after compaction"], "a": 1, "why": "Bloom filters have no false negatives: every key added set all of its bits." }, { "q": "What does a false positive cost?", "opts": ["A wrong answer", "One wasted disk read", "Lost data"], "a": 1, "why": "The node looks in the SSTable, finds nothing and moves on; the answer is still correct." }] }, { "id": "cass-tombstone", "title": "Deletes are writes: tombstones", "level": "Advanced", "sim": "cass-tombstone", "tags": ["cassandra", "tombstone", "delete", "gc_grace_seconds"], "what": "Because SSTables can't be changed, a DELETE writes a marker called a tombstone that hides older data. The data and the tombstone are removed only later, during compaction.", "analogy": "Crossing an entry out in a printed ledger with a dated note, instead of tearing the page out; the next reprint leaves both out.", "problem": "A team deletes thousands of rows, yet disk use goes up and some reads get slower. Then a deleted row comes back.", "why": "Tombstones must live long enough for every replica to learn about the delete, through hints or repair.\n\nThat period is gc_grace_seconds, 10 days by default.", "idea": "Delete = a write of a tombstone with a timestamp. Reads let the newest timestamp win.\n\nCompaction drops shadowed data at once, and the tombstone only after gc_grace_seconds.", "watch": ["The tombstone written next to the old row.", "A read returning nothing because the tombstone is newer.", "Compaction dropping the old row, and the tombstone too or not."], "explore": "Switch gc_grace_seconds between passed and not passed, and compare what is left after compaction.", "use": "Every delete, every TTL expiry and every write of null creates a tombstone; know where yours come from.", "avoid": "Avoid queue-like tables where you delete what you just read; each read wades through the tombstones.", "costs": ["Tombstones take space and slow reads until they are purged.", "Repair must run within gc_grace_seconds or deleted data can return."], "mistakes": ["Setting gc_grace_seconds to 0 on a replicated table without frequent repair.", "Inserting null into columns, which writes tombstones you never meant to."], "tries": [{ "say": "Let gc_grace_seconds pass before compaction.", "set": { "grace": "passed" }, "see": "Compaction drops both the old cart and the tombstone: ben's data is gone from disk." }], "real": [{ "title": "CQL", "lang": "CQL", "code": "DELETE FROM carts WHERE user = 'ben';\nALTER TABLE carts WITH gc_grace_seconds = 864000;  -- 10 days" }, { "title": "cassandra.yaml", "lang": "YAML", "code": "tombstone_warn_threshold: 1000\ntombstone_failure_threshold: 100000" }], "quiz": [{ "q": "What does DELETE write to disk?", "opts": ["Nothing", "A tombstone", "A new SSTable without the row"], "a": 1, "why": "The delete is a write of a tombstone that shadows older versions." }, { "q": "Why are tombstones kept for gc_grace_seconds?", "opts": ["So replicas that missed the delete learn about it", "To make reads faster", "Because compaction is slow"], "a": 0, "why": "Drop the tombstone too soon and a replica still holding the data can bring it back." }] }, { "id": "cass-compact", "title": "Compaction", "level": "Advanced", "sim": "cass-compact", "tags": ["cassandra", "compaction", "lsm tree", "read amplification"], "what": "Compaction merges several SSTables into one, keeping only the newest version of each row and dropping data that tombstones have hidden.", "analogy": "Merging a pile of dated notes into one clean list, crossing out every superseded line.", "problem": "A busy table has many SSTables full of old versions. Reads check more and more files, and disk fills with data nobody can see.", "why": "Every flush adds a file and every update leaves an old version behind.\n\nMerging in the background, while the files are already sorted, costs one sequential pass and leaves fewer files to search.", "idea": "Merge sorted files like the merge step of merge sort; for each key keep the newest timestamp.\n\nThe strategy decides which files merge when: size-tiered, leveled, time-window, or unified in Cassandra 5.", "watch": ["SSTables piling up round after round.", "A read checking several tables before it finds the newest version.", "Compaction turning them into one and the same read checking one."], "explore": "Set 5 update rounds and compare rows on disk before and after compaction.", "use": "Compaction runs on its own; pick the strategy that fits the table: LCS for read-heavy, TWCS for time series.", "avoid": "Avoid triggering major compaction by hand on big tables; it makes one huge file that is costly to compact again.", "costs": ["Compaction uses disk bandwidth and CPU in the background.", "Size-tiered compaction needs free disk space for the merged copy."], "mistakes": ["Letting disks fill above about half with size-tiered compaction, leaving no room to merge.", "Using time-window compaction for data that gets updated or deleted out of order."], "tries": [{ "say": "Run only two rounds.", "set": { "rounds": 2 }, "see": "Compaction reads both SSTables and drops nothing, since no cart was written twice yet." }], "real": [{ "title": "CQL", "lang": "CQL", "code": "ALTER TABLE carts WITH compaction = {\n  'class': 'LeveledCompactionStrategy', 'sstable_size_in_mb': 160 };" }, { "title": "nodetool", "lang": "Shell", "code": "nodetool compactionstats    # what is compacting now\nnodetool tablestats shop.carts" }], "quiz": [{ "q": "What does compaction keep when a key appears in three SSTables?", "opts": ["All three versions", "The version with the newest timestamp", "The first one written"], "a": 1, "why": "Newest timestamp wins; the others are dropped." }, { "q": "Which strategy suits time-series data written once and expired by TTL?", "opts": ["Time-window (TWCS)", "Size-tiered (STCS)", "No compaction"], "a": 0, "why": "TWCS groups SSTables by time window, so whole expired windows drop at once." }] }, { "id": "vec-distance", "title": 'Three ways to measure "close"', "level": "Beginner", "sim": "vec-distance", "tags": ["vector", "cosine", "euclidean", "dot product", "similarity"], "what": "A vector search ranks stored vectors by how close they are to the query's vector. Euclidean distance, cosine similarity and dot product are three ways to define close, and they can disagree.", "analogy": "Asking which town is nearest: as the crow flies (Euclidean), in the same compass direction (cosine), or the one in that direction that is biggest (dot product).", "problem": "Two teams build search on the same vectors and get different results. One used cosine, the other dot product, and nobody noticed.", "why": "Embedding models are trained with one measure in mind. Use another and similar items stop ranking first.\n\nLength is the difference: cosine ignores it, dot product rewards it, Euclidean punishes a mismatch.", "idea": "Euclidean: straight-line distance, smaller is closer.\n\nCosine: the angle between the vectors, 1 means same direction. Dot product: length times length times cosine, bigger is closer.", "watch": ["Texts drawn as arrows, longer for longer texts.", "The ranking under the chosen measure.", "The three winners side by side."], "explore": "Ask about cooking and switch between the three measures: the short tip wins one way, the long blog another.", "use": "Use the measure your embedding model's documentation names. With vectors of length 1 all three rank the same.", "avoid": "Don't mix vectors from two different models in one index; their numbers mean different things.", "costs": ["Cosine needs each vector's length; storing vectors already normalised saves that work.", "Changing the measure later means re-checking every tuned threshold."], "mistakes": ["Using dot product on vectors that weren't normalised, so long documents win every search.", "Comparing similarity scores across models as if they were on the same scale."], "tries": [{ "say": "Ask about cooking, ranked by dot product.", "set": { "q": "cooking", "metric": "dot" }, "see": "The recipe blog wins: it points the right way and is long. Euclidean would pick the quick pasta tip." }, { "say": "Ask about sport and food, ranked by cosine.", "set": { "q": "both", "metric": "cosine" }, "see": "The food-at-the-stadium piece wins: it points in the query's direction." }], "real": [{ "title": "Python with NumPy", "lang": "Python", "code": "import numpy as np\na, b = np.array([1, .1]), np.array([3.6, .5])\neuclid = np.linalg.norm(a - b)\ncosine = a @ b / (np.linalg.norm(a) * np.linalg.norm(b))\ndot = a @ b" }, { "title": "pgvector", "lang": "SQL", "code": "SELECT id FROM docs ORDER BY embedding <-> '[1,0.1]' LIMIT 5;  -- Euclidean\nSELECT id FROM docs ORDER BY embedding <=> '[1,0.1]' LIMIT 5;  -- cosine distance\nSELECT id FROM docs ORDER BY embedding <#> '[1,0.1]' LIMIT 5;  -- negative dot product" }], "quiz": [{ "q": "Which measure ignores how long a vector is?", "opts": ["Dot product", "Cosine", "Euclidean"], "a": 1, "why": "Cosine depends only on the angle between the two vectors." }, { "q": "All vectors have length 1. What happens to the three rankings?", "opts": ["They are the same", "Dot product is reversed", "Cosine becomes random"], "a": 0, "why": "For unit vectors, dot product equals cosine and Euclidean distance is a function of it." }] }, { "id": "vec-knn", "title": "Exact search compares with every vector", "level": "Beginner", "sim": "vec-knn", "tags": ["vector", "knn", "exact search", "brute force"], "what": "Exact (flat) search measures the query's distance to every stored vector and keeps the k smallest. It is always right and always does all the work.", "analogy": "Finding the closest café by measuring the walk to every café in the city.", "problem": "A search over a few thousand items works fine. At a few million, each query takes seconds.", "why": "Exact search has no shortcut: the last vector checked could be the nearest.\n\nSo its cost grows with every vector stored, times the number of dimensions.", "idea": "For each stored vector: compute the distance, keep the k best so far.\n\nCost per query = vectors × dimensions multiply-adds.", "watch": ["The scan sweeping through the collection.", "The best-so-far ring changing as better vectors turn up.", "The final count: every vector compared."], "explore": "Change the collection from 300 to 3,000 and watch 'Distances computed' grow with it.", "use": "Small collections, a filtered subset, and measuring the recall of an approximate index.", "avoid": "Avoid exact search on millions of vectors behind an interactive page.", "costs": ["Work grows in a straight line with the collection.", "Every query reads every vector, so memory bandwidth runs out first."], "mistakes": ["Building a complex index for a few thousand vectors, where a scan is fast and exact.", "Measuring an approximate index without an exact search to compare against."], "tries": [{ "say": "Store 3,000 vectors.", "set": { "n": "3000", "k": 5 }, "see": "The scan runs through all 3,000; the last step shows 3,000 distances computed." }], "real": [{ "title": "Python with NumPy", "lang": "Python", "code": "import numpy as np\nd = np.linalg.norm(X - q, axis=1)      # one distance per stored vector\ntop = np.argsort(d)[:5]" }, { "title": "FAISS", "lang": "Python", "code": "import faiss\nindex = faiss.IndexFlatL2(768)   # exact search\nindex.add(X)\nD, I = index.search(q, 5)" }], "quiz": [{ "q": "What is the recall of exact search?", "opts": ["100%", "About 95%", "It depends on k"], "a": 0, "why": "It checks every vector, so it always returns the true nearest." }, { "q": "The collection grows ten times. Exact search work per query...", "opts": ["stays the same", "grows ten times", "doubles"], "a": 1, "why": "One distance per stored vector." }] }, { "id": "vec-hnsw-build", "title": "HNSW: a graph with express lanes", "level": "Intermediate", "sim": "vec-hnsw-build", "tags": ["vector", "hnsw", "index", "graph"], "what": "HNSW (Hierarchical Navigable Small World) links each vector to its nearest neighbours, in several layers: a few points on the top layers with long links, every point on the bottom layer with short ones.", "analogy": "Motorways, main roads and streets: you drive the motorway to the right region, then main roads, then streets to the door.", "problem": "Exact search is too slow, and you need an index that finds near neighbours by checking only a small part of the collection.", "why": "In a graph where every point links to its neighbours, you can walk towards the query, always stepping closer.\n\nThe upper layers let that walk cross the whole space in a few long hops.", "idea": "Each new point gets a random top layer (higher layers are rarer). On each of its layers it searches for its nearest points and links to up to M of them.\n\nM sets the links per point; ef_construction sets how hard the insert searches.", "watch": ["Each new point linking to its nearest points.", "Bigger dots reaching higher layers.", "The finished layers side by side, from sparse to full."], "explore": "Build with M = 2, then M = 8, and compare the average links per point.", "use": "The most common vector index: pgvector, Qdrant, Weaviate, Milvus, OpenSearch, Redis and others offer it.", "avoid": "Avoid HNSW when memory is tight and the collection is huge; the links cost memory on top of the vectors.", "costs": ["Links use memory: about 2M ids per point on the bottom layer.", "Inserts are slower than appending to a list, since each one searches the graph."], "mistakes": ["Setting M very low to save memory, then losing recall when the graph splits into islands.", "Deleting many points without rebuilding, leaving holes in the graph."], "tries": [{ "say": "Use M = 2.", "set": { "M": "2" }, "see": "Very few links per point: the last step reports 3.0 links on average." }], "real": [{ "title": "pgvector", "lang": "SQL", "code": "CREATE INDEX ON items USING hnsw (embedding vector_cosine_ops)\n  WITH (m = 16, ef_construction = 64);" }, { "title": "FAISS", "lang": "Python", "code": "import faiss\nindex = faiss.IndexHNSWFlat(768, 16)   # M = 16\nindex.hnsw.efConstruction = 64\nindex.add(X)" }], "quiz": [{ "q": "Why does HNSW have several layers?", "opts": ["To store copies", "So a search can cross the space in a few long hops before refining", "To sort the vectors"], "a": 1, "why": "Sparse upper layers act as express lanes towards the right region." }, { "q": "What does a larger M give you?", "opts": ["Fewer links and less memory", "More links: better recall, more memory", "Faster inserts"], "a": 1, "why": "M is the number of links per point on each layer." }] }, { "id": "vec-hnsw-search", "title": "HNSW search: zoom in layer by layer", "level": "Intermediate", "sim": "vec-hnsw-search", "tags": ["vector", "hnsw", "ef_search", "recall"], "what": "An HNSW search starts at the top layer's entry point, walks greedily towards the query, drops a layer, and on the bottom layer keeps the ef best candidates it has seen.", "analogy": "Zooming into a map: country, city, street, then you look around the block.", "problem": "You need the 10 nearest out of 500 vectors without measuring all 500, and you want to know how many you got right.", "why": "Greedy steps on the sparse layers get close fast. On the dense bottom layer a list of ef candidates lets the search look around instead of stopping at the first local best.\n\nA bigger ef looks wider: better recall, more work.", "idea": "Top layers: keep 1 candidate and hop while a neighbour is closer.\n\nBottom layer: keep ef candidates, expand the closest, stop when nothing closer can be found.", "watch": ["The dashed path on each upper layer.", "The cloud of points expanded on layer 0.", "True neighbours the search missed, ringed in red."], "explore": "Put the query between clusters and try ef_search 10, 40 and 120. Compare recall and distances computed.", "use": "Tune ef_search per query: low for fast suggestions, high where missing a result matters.", "avoid": "Don't set ef_search below k; the search can't return more than it keeps.", "costs": ["Higher ef means more distances per query.", "Recall can't be known without an exact search to compare against."], "mistakes": ["Tuning ef on easy queries inside clusters, then missing results for unusual queries.", "Assuming HNSW results are exact because they look right."], "tries": [{ "say": "Search between clusters with a small ef.", "set": { "ef": "10", "q": "b" }, "see": "71 distances computed and only 6 of the true 10 found (recall 60%); the 4 it missed are ringed. With ef 120 it finds all 10." }], "real": [{ "title": "pgvector", "lang": "SQL", "code": "SET hnsw.ef_search = 100;\nSELECT id FROM items ORDER BY embedding <=> $1 LIMIT 10;" }, { "title": "Qdrant (Python)", "lang": "Python", "code": 'from qdrant_client import models\nclient.query_points("items", query=vec, limit=10,\n    search_params=models.SearchParams(hnsw_ef=128))' }], "quiz": [{ "q": "What does raising ef_search do?", "opts": ["Builds more links", "Keeps more candidates on layer 0: better recall, more work", "Uses fewer layers"], "a": 1, "why": "ef is the size of the candidate list during the bottom-layer search." }, { "q": "How do you know an HNSW search's recall?", "opts": ["It is always 100%", "Compare its results with an exact search", "Read the index size"], "a": 1, "why": "Recall is the share of the true nearest that the index found." }] }, { "id": "vec-ivf", "title": "IVF: search only the nearest clusters", "level": "Intermediate", "sim": "vec-ivf", "tags": ["vector", "ivf", "k-means", "nprobe", "index"], "what": "An IVF index groups vectors into clusters with k-means. A query is compared with the cluster centres, then only the vectors in the nearest few clusters (nprobe) are scanned.", "analogy": "A library by sections: check which sections fit your topic, then browse only those shelves.", "problem": "You want an index that is cheap to build and small in memory, and still skips most of the collection.", "why": "Comparing with a few dozen centres is cheap, and most vectors live in clusters far from the query.\n\nBut a true neighbour can sit just over a border, in a cluster that isn't searched.", "idea": "Build: k-means into nlist clusters; each vector goes in its nearest centre's list.\n\nSearch: rank the centres, scan the nprobe nearest lists. More probes, better recall, more work.", "watch": ["k-means rounds: points changing colour, centres moving.", "The query choosing its nearest centres.", "Neighbours missed across a cluster border, ringed in red."], "explore": "Keep nlist at 8 and raise nprobe from 1 to 4; then try 16 clusters with 1 probe.", "use": "Very large collections, especially with compressed vectors (IVF-PQ), where memory matters more than the last bit of recall.", "avoid": "Avoid building IVF on a tiny or unrepresentative sample; the clusters won't fit later data.", "costs": ["Needs a training step (k-means) before inserting.", "Recall drops at cluster borders unless nprobe is raised."], "mistakes": ["Building the index on an empty or tiny table, so the clusters are meaningless.", "Leaving nprobe at 1 and blaming the embeddings for poor results."], "tries": [{ "say": "Probe 4 of the 8 clusters.", "set": { "nlist": "8", "nprobe": 4 }, "see": "174 of 400 vectors scanned and recall reaches 90%." }, { "say": "Probe only 1 of 8 clusters.", "set": { "nlist": "8", "nprobe": 1 }, "see": "Only 56 vectors scanned, but recall falls to 30%: most true neighbours sit in lists that weren't searched." }], "real": [{ "title": "pgvector", "lang": "SQL", "code": "CREATE INDEX ON items USING ivfflat (embedding vector_l2_ops) WITH (lists = 100);\nSET ivfflat.probes = 10;" }, { "title": "FAISS", "lang": "Python", "code": "quant = faiss.IndexFlatL2(768)\nindex = faiss.IndexIVFFlat(quant, 768, 100)   # nlist = 100\nindex.train(X); index.add(X)\nindex.nprobe = 10" }], "quiz": [{ "q": "Why can IVF miss a true nearest neighbour?", "opts": ["It sits in a cluster that wasn't probed", "k-means deletes it", "IVF uses cosine only"], "a": 0, "why": "Only the nprobe nearest lists are scanned; a neighbour just over a border is skipped." }, { "q": "What does raising nprobe cost?", "opts": ["Nothing", "More vectors scanned per query", "A rebuild"], "a": 1, "why": "Each extra probe scans one more list." }] }, { "id": "vec-tradeoff", "title": "Recall versus work", "level": "Advanced", "sim": "vec-tradeoff", "tags": ["vector", "recall", "benchmark", "hnsw", "ivf"], "what": "Every approximate index has a knob that trades recall (how many true neighbours it finds) for work. Plotting the two shows which settings are worth it.", "analogy": "Studying for an exam: the first hours raise your score a lot, later hours add less.", "problem": "A team must choose index settings and has no idea whether 90% or 99% recall is cheap or expensive on their data.", "why": "Recall and speed pull against each other, and the curve depends on the data.\n\nMeasuring it on sample queries turns a guess into a choice.", "idea": "For each setting, run test queries, compare with exact search, and plot average recall against work.\n\nChoose the cheapest setting that meets the recall you need.", "watch": ["The curve growing one setting at a time.", "Recall levelling off as work keeps growing.", "HNSW and IVF on the same chart."], "explore": "Show HNSW only, then IVF only, and find the setting where each first passes 95%.", "use": "Before launch and whenever the data changes a lot: pick ef_search, nprobe or quantization by measurement.", "avoid": "Don't tune on the same handful of queries you use to judge the result.", "costs": ["Measuring needs exact results for the test queries, which is slow on big collections.", "The best setting can change as the data grows."], "mistakes": ["Reporting speed without recall, which makes any index look fast.", "Testing on random vectors instead of real queries."], "tries": [{ "say": "Show IVF only.", "set": { "index": "ivf" }, "see": "Four points: nprobe 1 reaches 85% recall, nprobe 2 reaches 99%, and nprobe 4 and 8 reach 100% for twice and four times the work." }], "real": [{ "title": "Measuring recall", "lang": "Python", "code": "def recall_at_k(exact_ids, approx_ids):\n    return len(set(exact_ids) & set(approx_ids)) / len(exact_ids)\n\nscores = [recall_at_k(flat.search(q, 10)[1][0], hnsw.search(q, 10)[1][0]) for q in sample]" }, { "title": "pgvector", "lang": "SQL", "code": "-- exact results for comparison: run the query without the index\nBEGIN; SET LOCAL enable_indexscan = off;\nSELECT id FROM items ORDER BY embedding <-> $1 LIMIT 10;\nCOMMIT;" }], "quiz": [{ "q": "What does recall@10 = 90% mean?", "opts": ["9 of the true 10 nearest were found", "The search was 90% faster", "10% of results were duplicates"], "a": 0, "why": "Recall is the share of the exact top 10 that the index returned." }, { "q": "Why measure on your own queries?", "opts": ["The curve depends on the data", "Vendors forbid it otherwise", "Recall is fixed by the index type"], "a": 0, "why": "The same settings give different recall on different data." }] }, { "id": "vec-filter", "title": "Filters: before or after the search?", "level": "Intermediate", "sim": "vec-filter", "tags": ["vector", "filter", "metadata", "pre-filter", "post-filter"], "what": "Real searches combine meaning with conditions, like 'similar items, but only books'. Applying the filter after the vector search can silently return too few results.", "analogy": "Asking a shop for its 5 closest matches, then throwing away the ones in the wrong size: you may walk out with one.", "problem": "A product search for 'similar, in stock, under 20 euros' sometimes returns one result although hundreds of products match.", "why": "An approximate search returns its top k without knowing about the filter.\n\nIf few of those match, filtering afterwards leaves fewer than k.", "idea": "Post-filter: search, then filter; fetch extra candidates to make up for it.\n\nPre-filter: filter, then search the matching subset. Many engines filter inside the index search.", "watch": ["The 5 nearest of any category, ringed red when they don't match.", "How many survive the filter.", "Pre-filtering always returning 5."], "explore": "Try post-filter for books, then fetch 40, then pre-filter. Compare 'Results' each time.", "use": "Any search with metadata: category, language, tenant, permissions, price, date.", "avoid": "Never apply permission filters only after the search; a too-small result list is the mild outcome, a leaked one the bad one.", "costs": ["Fetching extra candidates means more work per query.", "Pre-filtering a large subset loses the index speed-up."], "mistakes": ["Assuming k results always come back.", "Filtering by tenant after a shared search instead of keeping tenants in separate indexes or partitions."], "tries": [{ "say": "Fetch 40 candidates, then filter.", "set": { "mode": "over", "cat": "books" }, "see": "Better but still short: 4 of 5 results, so only filtering before the search guarantees 5." }, { "say": "Post-filter for food.", "set": { "mode": "post", "cat": "food" }, "see": "Only 2 of 5 results, although 49 matching products exist." }], "real": [{ "title": "pgvector", "lang": "SQL", "code": "SET hnsw.iterative_scan = relaxed_order;   -- keep scanning until enough rows pass\nSELECT id FROM items WHERE category = 'books'\nORDER BY embedding <=> $1 LIMIT 5;" }, { "title": "Qdrant (Python)", "lang": "Python", "code": 'from qdrant_client import models\nclient.query_points("items", query=vec, limit=5,\n    query_filter=models.Filter(must=[\n        models.FieldCondition(key="category", match=models.MatchValue(value="books"))]))' }], "quiz": [{ "q": "Search returns the top 5, then a filter keeps books. What can go wrong?", "opts": ["Fewer than 5 results", "Wrong distances", "Duplicate results"], "a": 0, "why": "If most of the top 5 aren't books, they are dropped and nothing replaces them." }, { "q": "When does a pre-filter scan of the subset make sense?", "opts": ["When the filter matches few items", "When it matches almost everything", "Never"], "a": 0, "why": "A small subset is cheap to scan exactly." }] }, { "id": "vec-hybrid", "title": "Hybrid search: keywords and meaning", "level": "Advanced", "sim": "vec-hybrid", "tags": ["vector", "hybrid search", "bm25", "rrf", "keyword search"], "what": "Hybrid search runs a keyword search (BM25) and a vector search, then merges the two ranked lists, often with reciprocal rank fusion (RRF).", "analogy": "Asking two shop assistants, one who knows every label by heart and one who understands what you mean, and favouring items both point to.", "problem": "Vector search can't find product code TX-90, and keyword search can't understand 'something to stay dry on a walk'.", "why": "Keywords are exact: codes, names, rare words. Vectors capture meaning but blur exact strings.\n\nFusing ranks needs no common score scale, so the two lists can be merged fairly.", "idea": "BM25 scores documents by query words, rare words counting more.\n\nRRF gives each document 1/(60 + rank) from each list and sums them.", "watch": ["The keyword column filling, or staying empty.", "The vector column ranking every product.", "Products gliding into the fused list."], "explore": "Search for TX-90, then for something to stay dry on a walk, and see which side saves each search.", "use": "Product search, documentation search and retrieval for chat assistants, where users type both codes and descriptions.", "avoid": "Don't add scores from the two searches directly; their scales differ. Fuse ranks or normalise first.", "costs": ["Two searches per query, and two indexes to keep up to date.", "Tuning the balance takes test queries."], "mistakes": ["Dropping keyword search because vectors seem smarter, then failing on part numbers.", "Summing raw BM25 and cosine scores."], "tries": [{ "say": "Search for a product code.", "set": { "q": "code" }, "see": "BM25 finds TX-90 exactly and the fused list puts the TX-90 shoe first." }, { "say": "Search for waterproof boots.", "set": { "q": "both" }, "see": "Both lists agree on boots and the fused winner is the Wellington boots." }], "real": [{ "title": "RRF in Python", "lang": "Python", "code": "def rrf(*ranked_lists, k=60):\n    score = {}\n    for lst in ranked_lists:\n        for rank, doc in enumerate(lst, start=1):\n            score[doc] = score.get(doc, 0) + 1 / (k + rank)\n    return sorted(score, key=score.get, reverse=True)" }, { "title": "OpenSearch / Elasticsearch idea", "lang": "JSON", "code": '{ "retriever": { "rrf": { "retrievers": [\n  { "standard": { "query": { "match": { "title": "waterproof boots" } } } },\n  { "knn": { "field": "embedding", "query_vector": [0.7, 0.85, 0.85], "k": 10 } }\n] } } }' }], "quiz": [{ "q": "Which query does keyword search handle better than vector search?", "opts": ["A product code like TX-90", '"something to stay dry"', '"shoes like these"'], "a": 0, "why": "Exact strings are matched exactly by keywords; vectors blur them." }, { "q": "Why does RRF use ranks instead of scores?", "opts": ["Ranks are comparable across very different scoring methods", "Ranks are faster to store", "Scores are secret"], "a": 0, "why": "BM25 and cosine scores live on different scales; ranks don't." }] }, { "id": "vec-quant", "title": "Quantization: smaller vectors", "level": "Advanced", "sim": "vec-quant", "tags": ["vector", "quantization", "memory", "binary quantization", "rescoring"], "what": "Quantization stores each number of a vector with fewer bits: 8, 4 or even 1 instead of 32. Memory drops a lot; distances get a little blurry.", "analogy": "Writing prices rounded to the euro instead of to the cent: the list is shorter, and close prices may swap places.", "problem": "100 million vectors of 768 floats need about 286 GiB of memory just for the vectors.", "why": "Most of a float's precision doesn't change which vectors are nearest.\n\nRounding keeps the ranking mostly right, and checking a shortlist with full vectors (rescoring) recovers the rest.", "idea": "Scalar: map each number to one of 2^bits levels. Binary: keep only whether it is above the middle.\n\nRescore: search with small vectors, fetch more candidates, re-rank them with full vectors.", "watch": ["One vector's 8 numbers before and after rounding.", "The memory bar shrinking.", "Recall falling with fewer bits, and coming back with rescoring."], "explore": "Try 8 bits, then 4 bits with and without rescoring.", "use": "Large collections where memory is the cost driver; keep full vectors on disk for rescoring.", "avoid": "Avoid binary quantization for low-dimensional vectors; with few numbers there is too little left to compare.", "costs": ["Recall drops unless you rescore.", "Rescoring reads full vectors for the shortlist, often from disk."], "mistakes": ["Turning on quantization without measuring recall before and after.", "Rescoring too short a list to make a difference."], "tries": [{ "say": "Use 4 bits.", "set": { "bits": "4", "rescore": "no" }, "see": "4 bytes per vector instead of 32, and recall@10 falls to 74%." }, { "say": "Use 1 bit and rescore.", "set": { "bits": "1", "rescore": "yes" }, "see": "Rescoring lifts recall only to 24%: with just 8 numbers, 1 bit each holds too little to pick good candidates." }], "real": [{ "title": "pgvector", "lang": "SQL", "code": "-- binary index, then rescore with full vectors\nCREATE INDEX ON items USING hnsw ((binary_quantize(embedding)::bit(768)) bit_hamming_ops);\nSELECT id FROM (\n  SELECT id, embedding FROM items\n  ORDER BY binary_quantize(embedding)::bit(768) <~> binary_quantize($1) LIMIT 40\n) c ORDER BY embedding <=> $1 LIMIT 10;" }, { "title": "Python: scalar quantization", "lang": "Python", "code": "import numpy as np\nlo, hi = X.min(0), X.max(0)\nq8 = np.round((X - lo) / (hi - lo) * 255).astype(np.uint8)   # 4x smaller" }], "quiz": [{ "q": "Going from 32-bit floats to 8 bits per number saves...", "opts": ["about 75% of the memory", "about 25%", "nothing"], "a": 0, "why": "8 bits is a quarter of 32." }, { "q": "What does rescoring do?", "opts": ["Re-ranks a shortlist with full-precision vectors", "Rebuilds the index", "Normalises the query"], "a": 0, "why": "The cheap search picks candidates; full vectors put them in the right order." }] }, { "id": "vec-chunk", "title": "Chunking: what retrieval can find", "level": "Intermediate", "sim": "vec-chunk", "tags": ["vector", "rag", "chunking", "retrieval"], "what": "Before a document is indexed for retrieval it is split into chunks. Retrieval returns whole chunks, so their size decides what an assistant gets to read.", "analogy": "Cutting a manual into index cards: cards too small split one rule across two cards, cards too big bury the rule in unrelated text.", "problem": "An assistant answers 'Can I return opened headphones?' with 'No', missing the sentence that says faulty ones are exchanged.", "why": "The answer needs two neighbouring sentences. If they land in different chunks, retrieval may bring back only one.\n\nBigger chunks keep them together but send more noise and cost more tokens.", "idea": "Split by size (sentences, tokens) or by structure (headings, paragraphs), optionally with overlap.\n\nRetrieve the top chunks, then measure on real questions whether the answer text was in them.", "watch": ["The page split into chunks.", "Each chunk's score for the question.", "Whether both answer sentences reach the prompt."], "explore": "Try 1 sentence per chunk, then 2, then 5. Watch 'Answer sentences retrieved' and 'Words sent'.", "use": "Every retrieval-augmented assistant over documents: help centres, manuals, policies, code.", "avoid": "Avoid one fixed chunk size for every kind of document; tables, code and prose split differently.", "costs": ["Overlap stores some text twice.", "Larger chunks cost more tokens on every question."], "mistakes": ["Splitting in the middle of a sentence or a table row.", "Never checking whether the retrieved chunks actually contain the answer."], "tries": [{ "say": "Use 2 sentences per chunk.", "set": { "size": "2", "overlap": "0" }, "see": "Sentences 5 and 6 share a chunk: both answer sentences are retrieved." }, { "say": "Use 5 sentences per chunk.", "set": { "size": "5", "overlap": "0" }, "see": "Both answer sentences arrive, along with many unrelated words." }], "real": [{ "title": "Python: sentence chunks with overlap", "lang": "Python", "code": 'def chunks(sentences, size=2, overlap=0):\n    step = size - overlap\n    return [" ".join(sentences[i:i + size]) for i in range(0, len(sentences), step)]' }, { "title": "pgvector: store chunks", "lang": "SQL", "code": "CREATE TABLE chunks (\n  id bigserial PRIMARY KEY, doc_id int, position int,\n  body text, embedding vector(768));" }], "quiz": [{ "q": "Why can one-sentence chunks give a wrong answer?", "opts": ["Related sentences end up in different chunks", "They are too long", "Vectors can't hold one sentence"], "a": 0, "why": "Retrieval may bring back only half of a rule that spans two sentences." }, { "q": "What is the cost of very large chunks?", "opts": ["More noise and more tokens per question", "Lower recall always", "They can't be indexed"], "a": 0, "why": "Each retrieved chunk carries unrelated text into the prompt." }] }, { "id": "gr-model", "title": "Nodes, relationships and properties", "level": "Beginner", "sim": "gr-model", "tags": ["graph", "property graph", "nodes", "relationships", "cypher"], "what": "A property graph stores things as nodes and the links between them as relationships. Both can carry properties, and every relationship has a type and a direction.", "analogy": "A detective's wall: photos of people and places pinned up, with labelled strings between them saying how each pair is connected.", "problem": "A film site keeps people, films, cast lists and crews in four tables. Every question about who worked with whom needs a pile of joins through the link tables.", "why": "In tables, a connection is a row in a link table, found by matching keys at query time.\n\nIn a graph, the connection is stored with the node itself, so following it is a direct step from one node to the next.", "idea": "Nodes have labels (Person, Movie) and properties (name, year).\n\nRelationships have a type (ACTED_IN, DIRECTED), a direction and their own properties (role).", "watch": ["People and films appear as nodes.", "ACTED_IN relationships connect them, each with the role played.", "A question walks out from one person and back to their co-workers."], "explore": "Ask about Lara, who acted in one film and directed two: both relationship types lead to co-workers.", "use": "Use a graph when the questions are about connections: who knows whom, what depends on what, how things are linked.", "avoid": "Don't pick a graph for data that is mostly totals over big tables, such as monthly sales by region.", "costs": ["Every relationship is stored data, so heavily linked data takes more space than a plain foreign key.", "Graph query languages are newer to most teams than SQL."], "mistakes": ["Storing a relationship as a property (a list of film ids on a person) instead of as a relationship.", "Making everything a node, including simple values like a year, which only adds hops."], "tries": [{ "say": "Ask about Mei.", "set": { "who": "mei" }, "see": "Mei has worked with Ines, Lara, Tomas, Kofi and Ravi, found by reading 3 edges and then 10 more." }, { "say": "Ask about Lara.", "set": { "who": "lara" }, "see": "Lara has 3 edges: acted in The Long Field, directed Paper Moons and The Long Field. Co-workers: Tomas, Mei and Ines." }], "real": [{ "title": "Cypher", "lang": "Cypher", "code": "CREATE (m:Person {name: 'Mei', born: 1992})\nCREATE (f:Movie {title: 'Paper Moons', year: 2021})\nCREATE (m)-[:ACTED_IN {role: 'Ada'}]->(f);\n\nMATCH (me:Person {name: 'Mei'})-->(film:Movie)<--(other:Person)\nWHERE other <> me\nRETURN DISTINCT other.name;" }, { "title": "The same question in SQL", "lang": "SQL", "code": "SELECT DISTINCT p2.name\nFROM person p1\nJOIN credits c1 ON c1.person_id = p1.id\nJOIN credits c2 ON c2.movie_id = c1.movie_id\nJOIN person p2 ON p2.id = c2.person_id\nWHERE p1.name = 'Mei' AND p2.id <> p1.id;" }], "quiz": [{ "q": "Where does a property graph keep the role an actor played?", "opts": ["On the Person node", "On the ACTED_IN relationship", "In a separate roles table"], "a": 1, "why": "The role belongs to the connection between that person and that film, so it is a property of the relationship." }, { "q": "What does every relationship in a property graph have?", "opts": ["A type and a direction", "A weight", "A unique name"], "a": 0, "why": "Relationships always have a type such as ACTED_IN and point from one node to another. Weights and other properties are optional." }] }, { "id": "gr-match", "title": "Draw the pattern, get the matches", "level": "Beginner", "sim": "gr-match", "tags": ["graph", "cypher", "pattern matching", "match"], "what": "A graph query describes a small shape of nodes and arrows. The database finds every place in the graph where that shape fits and returns one row per fit.", "analogy": "Showing a friend a sketch of a family tree, two siblings and a parent, and asking them to circle every such trio in a huge family photo album.", "problem": "You need every pair of actors who appeared in the same film. In SQL that is a self-join you have to think through; you want to just draw it.", "why": "The pattern is written the way you would draw it: (a)-[:ACTED_IN]->(m)<-[:ACTED_IN]-(b).\n\nThe database tries each possible starting node and follows only the relationships the pattern names.", "idea": "Start from every node with the first label, then follow the arrows of the pattern.\n\nWithin one match a relationship is used once, so a person can't be their own co-star.", "watch": ["The pattern is shown as Cypher.", "Each person is tried as the starting node, and their matches light up.", "All rows are listed at the end, with the edges that were read."], "explore": "Switch to co-stars and count the rows: every pair shows up twice, once from each side.", "use": "Use patterns for questions about shapes: who worked together, which accounts share a device, which services call each other.", "avoid": "Don't leave the first node of a pattern unlabelled on a big graph: the database then has to try every node as the start.", "costs": ["Symmetric patterns return each pair twice unless you add a rule such as a.name < b.name.", "Patterns that start without a label or an index scan every node to find starting points."], "mistakes": ["Forgetting that rows are pairs in both orders and doubling every count.", "Using the wrong arrow direction, so the pattern quietly matches nothing."], "tries": [{ "say": "Match co-stars.", "set": { "pat": "costar" }, "see": "22 rows: each of the 11 pairs appears twice, once from each side." }, { "say": "Find people who acted in a film they directed.", "set": { "pat": "actdir" }, "see": "2 rows: Lara in The Long Field and Ravi in Night Harbour, after reading 15 edges." }], "real": [{ "title": "Cypher", "lang": "Cypher", "code": "MATCH (a:Person)-[:ACTED_IN]->(m:Movie)<-[:ACTED_IN]-(b:Person)\nWHERE a.name < b.name\nRETURN a.name, b.name, m.title;\n\nMATCH (p:Person)-[:ACTED_IN]->(m:Movie)<-[:DIRECTED]-(p)\nRETURN p.name, m.title;" }], "quiz": [{ "q": "Why is nobody listed as their own co-star?", "opts": ["The database removes duplicates", "One match can't use the same relationship twice", "People can't act in two films"], "a": 1, "why": "To pair a with itself, the pattern would need a's ACTED_IN relationship twice in one match, which relationship uniqueness forbids." }, { "q": "The co-star pattern returns 22 rows for 11 pairs. Why?", "opts": ["Each pair is found once from each side", "Some films are counted twice", "It is a bug"], "a": 0, "why": "Starting from a finds (a, b) and starting from b finds (b, a). Add WHERE a.name < b.name to keep one." }] }, { "id": "gr-trails", "title": "Paths multiply, people run out", "level": "Intermediate", "sim": "gr-trails", "tags": ["graph", "variable length", "traversal", "paths", "performance"], "what": "A variable-length pattern such as -[:FRIEND*1..5]- returns every path up to that length. The number of paths can grow far faster than the number of people they reach.", "analogy": "Counting the different walking routes to every house within five streets. There are only a few houses, but a huge number of ways to wander there.", "problem": "A query for everyone within five hops takes seconds on a small graph, while the answer is just nine people.", "why": "Each extra hop multiplies the paths by the number of friends at the end of each one.\n\nCycles make it worse: a path can come back to a person through a different friendship.", "idea": "The database follows every path, so the work tracks the path count.\n\nAsk for DISTINCT people, or a shortest path, when that is what you need.", "watch": ["Hop by hop, newly reached people light up.", "One example path of the current length is drawn.", "The path count races ahead while distinct people stop growing."], "explore": "Set 6 hops from ana, then from jo: the path count explodes while distinct people stay at 9.", "use": "Use variable-length patterns with a small upper bound, and return distinct nodes or shortest paths.", "avoid": "Never write an unbounded pattern such as -[:FRIEND*]- on a real social graph.", "costs": ["The work grows with the number of paths, which can be exponential in the number of hops.", "Returning whole paths sends far more data than returning the people at their ends."], "mistakes": ["Counting paths and calling it the number of people.", "Leaving out the upper bound and letting a query walk the whole graph."], "tries": [{ "say": "Five hops from ana.", "set": { "start": "ana", "hops": 5 }, "see": "161 paths, but only 9 distinct people." }, { "say": "Two hops from ana.", "set": { "start": "ana", "hops": 2 }, "see": "6 paths reach 5 distinct people: still small." }], "real": [{ "title": "Cypher", "lang": "Cypher", "code": "// every route: grows with the number of paths\nMATCH p = (me:Person {name: 'ana'})-[:FRIEND*1..5]-(other)\nRETURN count(p);\n\n// the people: what you usually want\nMATCH (me:Person {name: 'ana'})-[:FRIEND*1..5]-(other)\nRETURN count(DISTINCT other);" }], "quiz": [{ "q": "Why do paths outgrow people?", "opts": ["Each hop forks at every friend, and cycles lead back to people already reached", "The database stores paths twice", "People are deleted as you go"], "a": 0, "why": "Paths multiply at every fork, while the people they end at are limited and soon all reached." }, { "q": "What is the safest change to a slow -[:FRIEND*]- query?", "opts": ["Add an upper bound and return DISTINCT nodes", "Add more memory", "Remove the relationship type"], "a": 0, "why": "A small upper bound limits the paths walked, and DISTINCT returns people rather than routes." }] }, { "id": "gr-path", "title": "Shortest path: fewest hops or fewest minutes", "level": "Intermediate", "sim": "gr-path", "tags": ["graph", "shortest path", "bfs", "dijkstra", "routing"], "what": "A shortest-path query finds the best route between two nodes. Fewest hops uses breadth-first search; lowest total cost, such as minutes, needs Dijkstra's algorithm.", "analogy": "The route with the fewest turns is not always the fastest drive. One long slow road can beat three quick ones on turns, but lose on time.", "problem": "The app sends people over the slow bridge road because it has the fewest roads, though a four-road route is twice as fast.", "why": "Breadth-first search grows rings of places one road at a time, so it finds the fewest roads.\n\nDijkstra always settles the closest unsettled place next, so it finds the fewest minutes.", "idea": "Breadth-first: ring 1, ring 2, ring 3, stop when the goal appears.\n\nDijkstra: settle the nearest place by minutes, update its neighbours, repeat until the goal is settled.", "watch": ["Rings or settled places grow outward from home.", "Each place shows its road count or its minutes.", "The final route is drawn, with both answers compared."], "explore": "Go to the library: two roads take 24 minutes, but three roads take 15.", "use": "Use hop counts for degrees of separation; use weighted shortest paths for travel time, cost or network latency.", "avoid": "Don't use an unweighted shortest path when the relationships have very different costs.", "costs": ["Dijkstra reads more of the graph than breadth-first search before it can be sure.", "Weighted algorithms usually run as library procedures, not as plain patterns."], "mistakes": ["Reading 'shortest' as fewest roads when users care about time.", "Using negative weights, which Dijkstra can't handle."], "tries": [{ "say": "To the clinic, fewest roads.", "set": { "to": "clinic", "by": "hops" }, "see": "home → bridge → library → clinic: 3 roads, 29 minutes. The fastest route takes 14 minutes over 4 roads." }, { "say": "To the clinic, fewest minutes.", "set": { "to": "clinic", "by": "minutes" }, "see": "home → park → market → station → clinic: 4 roads, 14 minutes, found after settling 8 places." }], "real": [{ "title": "Cypher shortestPath", "lang": "Cypher", "code": "MATCH p = shortestPath(\n  (:Place {name: 'home'})-[:ROAD*]-(:Place {name: 'clinic'}))\nRETURN [n IN nodes(p) | n.name] AS route, length(p) AS roads;" }, { "title": "Dijkstra with NetworkX", "lang": "Python", "code": 'import networkx as nx\ng = nx.Graph()\ng.add_edge("home", "park", minutes=3)\ng.add_edge("park", "market", minutes=4)\n# … every road …\nnx.dijkstra_path(g, "home", "clinic", weight="minutes")' }], "quiz": [{ "q": "Breadth-first search finds the clinic in ring 3. What does that guarantee?", "opts": ["No route has fewer roads", "No route is faster", "The route is unique"], "a": 0, "why": "Rings grow one road at a time, so the first ring containing the goal gives the fewest roads, not the fewest minutes." }, { "q": "Why can Dijkstra treat the nearest unsettled place as final?", "opts": ["Any other way there passes through a place that is already further away", "It checks every route", "Roads are one-way"], "a": 0, "why": "With no negative weights, a detour through a further place can only add minutes." }] }, { "id": "gr-recommend", "title": '"People who bought this also bought"', "level": "Intermediate", "sim": "gr-recommend", "tags": ["graph", "recommendations", "collaborative filtering", "traversal"], "what": "A graph recommendation walks from a customer to what they bought, to other buyers of those items, to what those buyers also bought. Each such path is a vote.", "analogy": "Asking friends who share your taste in books what else they enjoyed, and listening less to the ones who only share your liking for the most famous bestseller.", "problem": "Every customer is recommended the same few items, because one bestseller connects everybody to everybody.", "why": "Paths through very popular items say little about taste: almost everyone bought them.\n\nWeighting each path by how rare the shared item is makes real shared taste count.", "idea": "Hop 1: my items. Hop 2: other buyers. Hop 3: their items I don't have.\n\nScore each candidate by its paths, raw or divided by the buyers of the item in the middle.", "watch": ["The customer's items light up.", "Other buyers of those items join in.", "Candidates are ranked, with the number of paths behind each."], "explore": "Recommend for fay and switch the scoring: boots and stove tie on raw paths, but weighting puts stove ahead.", "use": "Use graph walks for recommendations on fresh data, where a new purchase should change suggestions straight away.", "avoid": "Don't count raw paths through items nearly everyone buys.", "costs": ["Three hops from a busy customer can touch a large part of the graph.", "Big catalogues usually precompute similar items in a batch job instead of walking per request."], "mistakes": ["Recommending things the customer already owns.", "Letting one bestseller dominate every list."], "tries": [{ "say": "Recommend for fay, counting every path.", "set": { "who": "fay", "rank": "count" }, "see": "Top pick: boots, tied with stove at 6 paths." }, { "say": "Recommend for fay, weighting by buyers of the shared item.", "set": { "who": "fay", "rank": "weight" }, "see": "Top pick: stove (1.43), ahead of boots (1.35)." }], "real": [{ "title": "Cypher", "lang": "Cypher", "code": "MATCH (me:Customer {name: 'fay'})-[:BOUGHT]->(x)<-[:BOUGHT]-(other)-[:BOUGHT]->(rec)\nWHERE NOT (me)-[:BOUGHT]->(rec)\nWITH rec, x, COUNT { (x)<-[:BOUGHT]-() } AS buyers\nRETURN rec.name, sum(1.0 / buyers) AS score\nORDER BY score DESC LIMIT 5;" }], "quiz": [{ "q": "Why divide a path's vote by the buyers of the shared item?", "opts": ["Sharing a rare item says more about taste than sharing a bestseller", "To make scores add up to 1", "To read fewer edges"], "a": 0, "why": "Nearly everyone buys the bottle, so sharing it tells you little. Sharing a rare item is a stronger signal." }, { "q": "Which items must be removed from the candidates?", "opts": ["Items the customer already bought", "Items with one buyer", "Items with no price"], "a": 0, "why": "The WHERE NOT (me)-[:BOUGHT]->(rec) line removes what the customer owns already." }] }, { "id": "gr-fraud", "title": "Fraud rings hide in shared details", "level": "Intermediate", "sim": "gr-fraud", "tags": ["graph", "fraud", "connected components", "entity resolution"], "what": "Accounts that look normal one by one can form a ring when you link them through the devices, cards, phones and addresses they share. Finding the groups is a connected components walk.", "analogy": "Strangers at a party who all arrived in the same two cars and gave the same three phone numbers. Each looks fine; together they are clearly a group.", "problem": "Ten new accounts each pass every check, yet four of them are run by the same person.", "why": "A ring rarely shares one detail across all its accounts. It shares a device here, a card there.\n\nOnly following the chain of shared details reveals the whole group.", "idea": "Link each account to its details. Start anywhere and follow every link until nothing new appears: that is one group.\n\nFlag groups above a size threshold for review.", "watch": ["Accounts link to the details they share.", "Each group is walked out from one account and coloured.", "Groups at or above the threshold are flagged as rings."], "explore": "Link by device only, then by everything: the pair 108 and 109 grows into a ring of four, 106 to 109.", "use": "Use graph components for fraud rings, duplicate customers and anything where identity is spread over several clues.", "avoid": "Don't link through details that innocent people share, such as an office address or public Wi-Fi.", "costs": ["One very common detail can glue thousands of honest accounts into one giant group.", "Groups change with every new account, so the walk has to be rerun or kept up to date."], "mistakes": ["Checking accounts one at a time and missing the group.", "Flagging every group of two, which catches families and flatmates."], "tries": [{ "say": "Link by device only.", "set": { "link": "device", "min": 3 }, "see": "1 ring flagged (101, 102, 103). 5 accounts share nothing with anyone." }, { "say": "Link by every detail.", "set": { "link": "all", "min": 3 }, "see": "2 rings of 4 flagged: 101 to 104, and 106 to 109, though 106 and 109 share nothing directly." }], "real": [{ "title": "Cypher with Neo4j Graph Data Science", "lang": "Cypher", "code": "CALL gds.graph.project('accounts', ['Account', 'Device', 'Card', 'Phone', 'Address'],\n  {USES: {orientation: 'UNDIRECTED'}});\nCALL gds.wcc.stream('accounts') YIELD nodeId, componentId\nWITH componentId, collect(gds.util.asNode(nodeId)) AS members\nRETURN componentId, size(members) ORDER BY size(members) DESC;" }, { "title": "NetworkX", "lang": "Python", "code": 'import networkx as nx\ng = nx.Graph()\ng.add_edges_from([("101", "device D1"), ("102", "device D1"), ("103", "card C1")])\nrings = [c for c in nx.connected_components(g) if sum(n.isdigit() for n in c) >= 3]' }], "quiz": [{ "q": "Accounts 106 and 109 share no detail. How can they be in the same ring?", "opts": ["Through a chain: 106 shares a phone with 107, 107 an address with 108, 108 a device with 109", "They have the same name", "The threshold joins them"], "a": 0, "why": "Connected components follow chains of links, so accounts join a group without sharing anything directly." }, { "q": "What risk comes with linking through an office address?", "opts": ["Many honest accounts join one giant group", "The walk stops early", "Cards are ignored"], "a": 0, "why": "A detail that many unrelated people share connects them all, which floods reviewers with false alarms." }] }, { "id": "gr-supernode", "title": "One celebrity can swamp a query", "level": "Advanced", "sim": "gr-supernode", "tags": ["graph", "supernode", "performance", "modelling"], "what": "A supernode is a node with a huge number of relationships, such as a celebrity with millions of followers. Any traversal that passes through it suddenly reads all of them.", "analogy": "Asking friends to pass a message to their friends, and one of them is a famous singer who forwards it to every fan.", "problem": '"People you may know" is fast for most users, but takes ages for anyone who follows one particular celebrity, and suggests thousands of strangers.', "why": "A traversal expands every node it reaches. Most nodes have a handful of edges; a supernode has thousands.\n\nOne of them in the path costs more than everything else combined.", "idea": "Traverse only the relationship type you mean (FRIEND, not FOLLOWS).\n\nOr skip nodes whose degree is over a limit, and model fans so they are read only when needed.", "watch": ["Hop 1 reaches your friends and, perhaps, the celebrity.", "Hop 2 expands everything reached: the fans light up if the celebrity is expanded.", "Edges read and people found are compared with the friends-only query."], "explore": "Switch between every relationship, FRIEND only and the cap: watch edges read go from over 10,000 to under 25.", "use": "Watch out for supernodes in social graphs, product catalogues (a 'category: all' node) and any shared hub.", "avoid": "Don't write traversals with no relationship type when hubs exist.", "costs": ["A degree check before expanding adds a little work to every node.", "Skipping supernodes can hide results someone actually wanted."], "mistakes": ["Testing on small data with no hubs, then going live with a celebrity in the graph.", "Linking every item to one shared node such as a 'country' or 'all products' node."], "tries": [{ "say": "Traverse every relationship.", "set": { "rule": "any" }, "see": "10,022 edges read and 10,012 people found, of whom 11 are real friends or friends of friends." }, { "say": "FRIEND only.", "set": { "rule": "friend" }, "see": "11 people found with 18 edges read in total." }], "real": [{ "title": "Cypher", "lang": "Cypher", "code": "// only the relationship you mean\nMATCH (me:Person {name: 'you'})-[:FRIEND*1..2]-(p)\nRETURN count(DISTINCT p);\n\n// or refuse to expand hubs\nMATCH (me:Person {name: 'you'})--(a)\nWHERE COUNT { (a)--() } <= 1000\nMATCH (a)--(p)\nRETURN count(DISTINCT p);" }], "quiz": [{ "q": "Why does following the celebrity cost so much?", "opts": ["Expanding it reads every one of its relationships", "Celebrities are stored on another disk", "The query runs twice"], "a": 0, "why": "A traversal reads the edge list of each node it expands; the celebrity's list has 10,002 entries." }, { "q": "Which fix keeps the answer correct for 'friends of friends'?", "opts": ["Traverse FRIEND relationships only", "Delete the celebrity", "Raise the hop limit"], "a": 0, "why": "Friends of friends are reached only through FRIEND relationships, so FOLLOWS edges never need to be read." }] }, { "id": "gr-pagerank", "title": "PageRank: important pages get links from important pages", "level": "Advanced", "sim": "gr-pagerank", "tags": ["graph", "pagerank", "graph algorithms", "analytics"], "what": "PageRank gives each node a share of importance that flows along its links, round after round, until the shares settle. A link from an important page is worth more than one from an obscure page.", "analogy": "Votes at a meeting where people who received many votes get to cast heavier votes in the next round.", "problem": "You want to rank pages, people or accounts by influence, and simply counting incoming links is easy to game.", "why": "Counting links treats every link the same.\n\nPageRank weighs each link by the importance of the page it comes from, and the damping factor keeps some importance spread evenly.", "idea": "Start with equal shares. Each round, every page passes d of its share equally along its links; 1 − d is spread over all pages.\n\nRepeat until nothing changes.", "watch": ["Every page starts at the same size.", "Round by round, shares flow and well-linked pages grow.", "The final ranking, and what a link farm does to it."], "explore": "Turn the link farm on: promo, which no real page links to, ends ahead of the shop.", "use": "Use PageRank and other centrality measures for influence, key accounts in fraud networks and important services in a dependency graph.", "avoid": "Don't run it inside a per-request query; it is a batch job over the whole graph.", "costs": ["Every round reads every relationship, so big graphs take many passes.", "Scores change whenever links change and need recomputing."], "mistakes": ["Treating PageRank as proof of quality: link farms can game it.", "Comparing scores from graphs of different sizes, where shares are spread differently."], "tries": [{ "say": "Damping 0.85, no farm.", "set": { "d": "0.85", "farm": "off" }, "see": "home leads, then blog and shop. The gap between first and last is 21.5 points." }, { "say": "Damping 0.85, link farm on.", "set": { "d": "0.85", "farm": "on" }, "see": "promo ends at 21.8%, ahead of the shop, with no link from a real page." }], "real": [{ "title": "NetworkX", "lang": "Python", "code": 'import networkx as nx\ng = nx.DiGraph([("home", "about"), ("home", "blog"), ("blog", "home")])\nnx.pagerank(g, alpha=0.85)' }, { "title": "Neo4j Graph Data Science", "lang": "Cypher", "code": "CALL gds.pageRank.stream('web', {dampingFactor: 0.85, maxIterations: 40})\nYIELD nodeId, score\nRETURN gds.util.asNode(nodeId).name AS page, score\nORDER BY score DESC;" }], "quiz": [{ "q": "What happens to the ranking with damping 0.5 instead of 0.85?", "opts": ["It flattens: more importance is spread evenly", "It reverses", "Nothing changes"], "a": 0, "why": "With 0.5, half of every share goes to all pages equally, so the gap between top and bottom shrinks." }, { "q": "How does a link farm raise promo's score?", "opts": ["Junk pages link to promo and back, so importance circles among them", "It deletes other pages", "It changes the damping"], "a": 0, "why": "Importance that flows into the farm keeps flowing back to promo instead of leaving." }] }, { "id": "gr-shard", "title": "Splitting a graph over two machines", "level": "Advanced", "sim": "gr-shard", "tags": ["graph", "partitioning", "sharding", "distributed"], "what": "When a graph is split over machines, every relationship between nodes on different machines becomes a network trip. How you place the nodes decides how many there are.", "analogy": "Splitting a big family across two houses for the holidays. Split by branch of the family and most chats stay in one house; split by birthday and everyone is phoning the other house.", "problem": "After sharding the social graph by user id, friends-of-friends queries got several times slower.", "why": "Hashing spreads nodes evenly but ignores who is linked to whom, so many relationships cross machines.\n\nPlacing connected nodes together keeps most hops local.", "idea": "Count the cut relationships: those whose two ends live on different machines.\n\nEach one walked by a query costs a network round trip.", "watch": ["Two cities of friends, with a few friendships between them.", "People are placed on two machines.", "Cut friendships turn red, and a query's cross-machine hops are counted."], "explore": "Switch from hash to city: cut friendships drop from 15 to 3.", "use": "Partition by a natural community (region, tenant, organisation) when most relationships stay inside it.", "avoid": "Don't hash-partition a graph whose queries hop along relationships, unless the graph fits on each replica instead.", "costs": ["Community splits can be uneven: a big city gives one machine more work.", "Communities change over time, so good splits drift."], "mistakes": ["Treating a graph like key-value data and hashing nodes on their id.", "Splitting a graph that would fit on one machine with read replicas."], "tries": [{ "say": "Split by hash.", "set": { "split": "hash", "who": "eli" }, "see": "15 of 25 friendships cross machines; 59% of all friends-of-friends edge walks cross the network." }, { "say": "Split by city.", "set": { "split": "city", "who": "eli" }, "see": "3 of 25 friendships cross machines; 13% of edge walks cross the network." }], "real": [{ "title": "Measuring a split with NetworkX", "lang": "Python", "code": 'import networkx as nx\ng = nx.Graph([("ana", "ben"), ("cy", "ivy")])\nmachine = {"ana": 0, "ben": 0, "cy": 0, "ivy": 1}\ncut = [(a, b) for a, b in g.edges if machine[a] != machine[b]]' }], "quiz": [{ "q": "What does hashing nodes onto machines do well?", "opts": ["Spreads nodes evenly", "Keeps friends together", "Removes network trips"], "a": 0, "why": "A hash gives each machine about the same number of nodes, but scatters neighbours." }, { "q": "Why do cut relationships matter?", "opts": ["Walking one costs a network round trip", "They use more disk", "They can't have properties"], "a": 0, "why": "When the next node lives on another machine, the query has to ask that machine over the network." }] }], "problems": [{ "id": "nq-e01-cheap-herbs", "level": "easy", "engine": "mongo", "title": "Herbs under 5", "lessons": ["mongo-find"], "prompt": 'A customer wants a cheap herb. Find every product in the products collection whose cat is "herb" and whose price is below 5. Return the whole documents.', "judge": "result", "solution": 'db.products.find({ cat: "herb", price: { $lt: 5 } })', "wrong": 'db.products.find({ cat: "herb", price: { $lte: 5 } })', "hints": ["Put both conditions in one filter document: they are joined with AND.", '"Below 5" is $lt; $lte would also keep a price of exactly 5.'], "explain": "Two fields in one filter must both match. $lt is a strict less-than, so a herb priced exactly 5 is left out." }, { "id": "nq-e02-empty-shelves", "level": "easy", "engine": "mongo", "title": "Empty shelves", "lessons": ["mongo-find"], "prompt": "List the names of products with no stock left (stock is 0). Return only the name field, without _id.", "judge": "result", "solution": "db.products.find({ stock: 0 }, { name: 1, _id: 0 })", "wrong": "db.products.find({ stock: 0 }, { name: 1 })", "hints": ["The second argument of find is the projection.", "_id is always returned unless you set _id: 0."], "explain": "The projection { name: 1, _id: 0 } keeps the name and drops the _id, which MongoDB otherwise includes by default." }, { "id": "nq-e03-pet-safe", "level": "easy", "engine": "mongo", "title": "Safe for pets", "lessons": ["mongo-arrays"], "prompt": 'Each product has a tags array. Find the products tagged "pet-safe" (they may have other tags too). Return their name, with _id.', "judge": "result", "solution": 'db.products.find({ tags: "pet-safe" }, { name: 1 })', "wrong": 'db.products.find({ tags: ["pet-safe"] }, { name: 1 })', "hints": ["Comparing an array field with a single value matches when any element equals it.", 'Writing ["pet-safe"] would ask for an array that is exactly that, one element long.'], "explain": '{ tags: "pet-safe" } looks inside the array: any element equal to the value is a match. An array literal would demand the whole array be identical.' }, { "id": "nq-e04-top-three", "level": "easy", "engine": "mongo", "title": "The three priciest", "lessons": ["mongo-find"], "prompt": "Show the three most expensive products, most expensive first. Return name and price (and _id).", "judge": "result", "solution": "db.products.find({}, { name: 1, price: 1 }).sort({ price: -1 }).limit(3)", "wrong": "db.products.find({}, { name: 1, price: 1 }).sort({ price: 1 }).limit(3)", "hints": ["Sort by price with -1 for descending.", "Then .limit(3) keeps the first three."], "explain": "sort({ price: -1 }) puts the highest price first and limit(3) stops after three documents." }, { "id": "nq-e05-paid-count", "level": "easy", "engine": "mongo", "title": "How many are paid?", "lessons": ["mongo-find"], "prompt": 'Count the orders whose status is "paid".', "judge": "result", "solution": 'db.orders.countDocuments({ status: "paid" })', "wrong": 'db.orders.countDocuments({ status: "pending" })', "hints": ["countDocuments takes the same filter as find."], "explain": "countDocuments returns a number: how many documents match the filter." }, { "id": "nq-e06-add-sage", "level": "easy", "engine": "mongo", "title": "A new product", "lessons": ["mongo-insert"], "prompt": 'Add Sage to the products collection with _id 10, name "Sage", cat "herb", price 5, stock 20 and tags ["kitchen"].', "judge": "state", "solution": 'db.products.insertOne({ _id: 10, name: "Sage", cat: "herb", price: 5, stock: 20, tags: ["kitchen"] })', "wrong": 'db.products.insertOne({ name: "Sage", cat: "herb", price: 5, stock: 20, tags: ["kitchen"] })', "hints": ["insertOne takes one document.", "Give the _id yourself, or MongoDB makes an ObjectId."], "explain": "insertOne stores the document as given. Without _id: 10 the driver would generate an ObjectId, and the document would not be the one asked for." }, { "id": "nq-e07-restock-fern", "level": "easy", "engine": "mongo", "title": "Restock the Fern", "lessons": ["mongo-update"], "prompt": "Ten Ferns arrived. Set the Fern's stock to 10 without touching any of its other fields.", "judge": "state", "solution": 'db.products.updateOne({ name: "Fern" }, { $set: { stock: 10 } })', "wrong": 'db.products.replaceOne({ name: "Fern" }, { name: "Fern", stock: 10 })', "hints": ["$set changes only the fields you name.", "replaceOne would throw away every field you don't repeat."], "explain": "updateOne with $set edits one field in place. replaceOne swaps the whole document, losing price, tags and ratings." }, { "id": "nq-e08-count-view", "level": "easy", "engine": "redis", "title": "Count a page view", "lessons": ["redis-strings"], "prompt": "The key page:home:views counts views of the home page. Record one more view, then read the counter back.", "judge": "result", "solution": "INCR page:home:views\nGET page:home:views", "wrong": "SET page:home:views 121\nGET page:home:views", "hints": ["INCR adds 1 inside Redis, so two visitors at once never lose a count.", "Finish with GET so your last command reads the value."], "explain": "INCR is atomic: Redis reads, adds and writes in one step. Setting a number you calculated yourself breaks as soon as the counter is different." }, { "id": "nq-e09-one-field", "level": "easy", "engine": "redis", "title": "Just the plan", "lessons": ["redis-hashes"], "prompt": "user:ana is a hash. Read only her plan field.", "judge": "result", "solution": "HGET user:ana plan", "wrong": "HGETALL user:ana", "hints": ["HGET reads one field of a hash."], "explain": "HGET returns one field without sending the whole hash over the network." }, { "id": "nq-e10-cart-size", "level": "easy", "engine": "redis", "title": "How full is the cart?", "lessons": ["redis-lists"], "prompt": "cart:ana is a list of product names. Find how many items it holds, without reading them.", "judge": "result", "solution": "LLEN cart:ana", "wrong": "LRANGE cart:ana 0 -1", "hints": ["One command returns a list's length."], "explain": "LLEN returns the length directly; Redis keeps it, so it costs the same for 2 items or 2 million." }, { "id": "nq-e11-leader", "level": "easy", "engine": "redis", "title": "Who is winning?", "lessons": ["redis-zsets"], "prompt": "leaderboard is a sorted set of players and their points. Return only the player with the most points.", "judge": "result", "solution": "ZREVRANGE leaderboard 0 0", "wrong": "ZRANGE leaderboard 0 0", "hints": ["Sorted sets keep members ordered by score, lowest first.", "ZREVRANGE reads from the highest score down."], "explain": "ZREVRANGE leaderboard 0 0 reads one member from the top. ZRANGE would give the lowest score." }, { "id": "nq-e12-cy-orders", "level": "easy", "engine": "ddb", "title": "All of cy's orders", "lessons": ["ddb-query"], "prompt": 'The Orders table has partition key customer and sort key placed. Read every order of customer "cy", oldest first, without scanning the table.', "judge": "result", "limits": { "op": "query" }, "solution": 'query({ KeyConditionExpression: "customer = :c", ExpressionAttributeValues: { ":c": "cy" } })', "wrong": 'scan({ FilterExpression: "customer = :c", ExpressionAttributeValues: { ":c": "cy" } })', "hints": ["query reads one partition: name the partition key in KeyConditionExpression.", "Values go in ExpressionAttributeValues with a colon, like :c."], "explain": "A query goes straight to the partition holding cy's items and returns them in sort-key order. A scan would read and bill every item in the table." }, { "id": "nq-e13-one-order", "level": "easy", "engine": "ddb", "title": "Fetch one order", "lessons": ["ddb-table"], "prompt": 'Read the single order of customer "ben" placed "2025-01-20#o103".', "judge": "result", "solution": 'get({ Key: { customer: "ben", placed: "2025-01-20#o103" } })', "wrong": 'get({ Key: { customer: "ben", placed: "2025-01-20" } })', "hints": ["get needs the full primary key: partition key and sort key.", "The sort key value must match exactly, including the #o103 part."], "explain": "get reads one item by its whole key. A partial sort key value finds nothing: get does not do prefix matching." }, { "id": "nq-e14-new-order", "level": "easy", "engine": "ddb", "title": "Store a new order", "lessons": ["ddb-table"], "prompt": 'Store a new order: customer "ben", placed "2025-04-02#o121", total 48, status "paid".', "judge": "state", "solution": 'put({ Item: { customer: "ben", placed: "2025-04-02#o121", total: 48, status: "paid" } })', "wrong": 'put({ Item: { customer: "ben", placed: "2025-04-02", total: 48, status: "paid" } })', "hints": ["put takes the whole item, keys included."], "explain": "put writes the item under its primary key (customer, placed). Every attribute you include is stored." }, { "id": "nq-e15-delete-order", "level": "easy", "engine": "ddb", "title": "Cancel an order", "lessons": ["ddb-table"], "prompt": 'Customer "sam" cancelled the order placed "2025-02-17#o109". Delete it.', "judge": "state", "solution": 'delete({ Key: { customer: "sam", placed: "2025-02-17#o109" } })', "wrong": 'delete({ Key: { customer: "sam", placed: "2025-03-05#o112" } })', "hints": ["delete takes the full key, like get."], "explain": "delete removes the item with that exact key. It succeeds even when no item has the key, so check the key carefully." }, { "id": "nq-m01-ana-newest", "level": "medium", "engine": "mongo", "title": "Ana's orders, newest first", "lessons": ["mongo-find"], "prompt": 'List every order placed by user "ana", newest first. Return only _id, total and placed.', "judge": "result", "solution": 'db.orders.find({ user: "ana" }, { total: 1, placed: 1 }).sort({ placed: -1 })', "wrong": 'db.orders.find({ user: "ana" }, { total: 1, placed: 1 }).sort({ placed: 1 })', "hints": ["placed is a date; dates sort in time order.", "-1 means descending: newest first."], "explain": "Filter on user, project three fields (_id comes along by default) and sort on placed descending." }, { "id": "nq-m02-orders-with-mint", "level": "medium", "engine": "mongo", "title": "Which orders had Mint?", "lessons": ["mongo-arrays"], "prompt": "Mint is product 3. Each order has an items array of { product, qty }. Find the orders that include product 3, returning only _id and user.", "judge": "result", "solution": 'db.orders.find({ "items.product": 3 }, { user: 1 })', "wrong": "db.orders.find({ items: { product: 3 } }, { user: 1 })", "hints": ["A dotted path reaches into the documents inside an array.", "{ items: { product: 3 } } would ask for an element that is exactly { product: 3 }, with no qty."], "explain": '"items.product": 3 matches when any element of items has product 3. Matching a whole embedded document requires every field, in order.' }, { "id": "nq-m03-herbs-up", "level": "medium", "engine": "mongo", "title": "Herbs cost 1 more", "lessons": ["mongo-update"], "prompt": 'Prices of herbs go up by 1. Change every product whose cat is "herb", without typing any of the new prices yourself.', "judge": "state", "solution": 'db.products.updateMany({ cat: "herb" }, { $inc: { price: 1 } })', "wrong": 'db.products.updateOne({ cat: "herb" }, { $inc: { price: 1 } })', "hints": ["$inc adds to the current value.", "updateOne stops after the first match."], "explain": "updateMany applies the update to every matching document, and $inc adds 1 to each one's own price." }, { "id": "nq-m04-ana-gave-five", "level": "medium", "engine": "mongo", "title": "Ana's five-star picks", "lessons": ["mongo-arrays"], "prompt": "Each product has ratings: an array of { user, stars }. Find the products that ana rated 5 stars. Return their names (with _id).", "judge": "result", "solution": 'db.products.find({ ratings: { $elemMatch: { user: "ana", stars: 5 } } }, { name: 1 })', "wrong": 'db.products.find({ "ratings.user": "ana", "ratings.stars": 5 }, { name: 1 })', "hints": ["Both conditions must hold for the same rating, not just somewhere in the array.", "$elemMatch applies several conditions to one element."], "explain": "With two dotted conditions, one rating can be by ana and another can have 5 stars. $elemMatch insists one element satisfies both." }, { "id": "nq-m05-spend", "level": "medium", "engine": "mongo", "title": "Who spends the most?", "lessons": ["mongo-agg"], "prompt": "For each user, add up the total of their orders and count them. Return documents { _id: <user>, orders: <count>, spent: <sum> }, biggest spender first.", "judge": "result", "solution": 'db.orders.aggregate([\n  { $group: { _id: "$user", orders: { $sum: 1 }, spent: { $sum: "$total" } } },\n  { $sort: { spent: -1 } }\n])', "wrong": 'db.orders.aggregate([\n  { $group: { _id: "$user", orders: { $sum: 1 }, spent: { $sum: "$total" } } },\n  { $sort: { orders: -1 } }\n])', "hints": ['$group with _id: "$user" makes one result per user.', '$sum: 1 counts; $sum: "$total" adds the field.'], "explain": "$group collects each user's orders into one document; then $sort orders the groups by the sum." }, { "id": "nq-m06-per-category", "level": "medium", "engine": "mongo", "title": "Products per category", "lessons": ["mongo-agg"], "prompt": "How many products are in each category? Return { _id: <cat>, count: <n> }, sorted by category name A to Z.", "judge": "result", "solution": 'db.products.aggregate([\n  { $group: { _id: "$cat", count: { $sum: 1 } } },\n  { $sort: { _id: 1 } }\n])', "wrong": 'db.products.aggregate([\n  { $group: { _id: "$cat", count: { $sum: "$stock" } } },\n  { $sort: { _id: 1 } }\n])', "hints": ['Group on "$cat".', "Sort on _id, which now holds the category."], "explain": "Each group's _id is a category and $sum: 1 adds one per product in it." }, { "id": "nq-m07-clear-empty", "level": "medium", "engine": "mongo", "title": "Remove sold-out products", "lessons": ["mongo-upsert-delete"], "prompt": "Delete every product whose stock is 0.", "judge": "state", "solution": "db.products.deleteMany({ stock: 0 })", "wrong": "db.products.deleteOne({ stock: 0 })", "hints": ["deleteOne removes only the first match."], "explain": "deleteMany removes every document that matches the filter." }, { "id": "nq-m08-units-sold", "level": "medium", "engine": "mongo", "title": "Units sold per product", "lessons": ["mongo-agg"], "prompt": "Add up how many units of each product were ordered (the qty of every order item). Return { _id: <product id>, units: <n> }, most units first, and for equal units the smaller product id first.", "judge": "result", "solution": 'db.orders.aggregate([\n  { $unwind: "$items" },\n  { $group: { _id: "$items.product", units: { $sum: "$items.qty" } } },\n  { $sort: { units: -1, _id: 1 } }\n])', "wrong": 'db.orders.aggregate([\n  { $unwind: "$items" },\n  { $group: { _id: "$items.product", units: { $sum: 1 } } },\n  { $sort: { units: -1, _id: 1 } }\n])', "hints": ["$unwind turns one order with three items into three documents.", 'Sum "$items.qty", not 1.'], "explain": "$unwind gives one document per item, $group adds the quantities per product, and the two-key sort breaks ties." }, { "id": "nq-m09-sale-tag", "level": "medium", "engine": "mongo", "title": "Tag the plants for the sale", "lessons": ["mongo-update", "mongo-arrays"], "prompt": 'Add the tag "sale" to every product whose cat is "plant". Some may already have it: no product may end up with "sale" twice.', "judge": "state", "setup": 'db.products.updateOne({ _id: 2 }, { $push: { tags: "sale" } })', "solution": 'db.products.updateMany({ cat: "plant" }, { $addToSet: { tags: "sale" } })', "wrong": 'db.products.updateMany({ cat: "plant" }, { $push: { tags: "sale" } })', "hints": ["$push always appends.", "$addToSet appends only when the value is not there yet."], "explain": '$addToSet treats the array like a set, so the Fern, which already had "sale", is left alone.' }, { "id": "nq-m10-index-cat", "level": "medium", "engine": "mongo", "title": "Make the category query fast", "lessons": ["mongo-index"], "prompt": 'Find all products with cat "plant", but make sure the database uses an index instead of reading every document.', "judge": "result", "limits": { "stage": "IXSCAN" }, "solution": 'db.products.createIndex({ cat: 1 })\ndb.products.find({ cat: "plant" })', "wrong": 'db.products.find({ cat: "plant" })', "hints": ["Create the index first, then run the query.", "Add .explain() to see the plan the query used."], "explain": 'With an index on cat, the query walks only the index entries for "plant" (IXSCAN) instead of reading every document (COLLSCAN).' }, { "id": "nq-m11-otp", "level": "medium", "engine": "redis", "title": "A code that expires", "lessons": ["redis-expire"], "prompt": "Store the one-time code 4821 for ben under the key otp:ben, so that it disappears by itself after 120 seconds.", "judge": "state", "solution": "SET otp:ben 4821 EX 120", "wrong": "SET otp:ben 4821", "hints": ["SET takes an EX option in seconds.", "Or SET then EXPIRE, but one command can't be interrupted halfway."], "explain": "SET … EX 120 writes the value and its expiry together, so there is never a moment when the code exists without a time limit." }, { "id": "nq-m12-common-tags", "level": "medium", "engine": "redis", "title": "Tags in common", "lessons": ["redis-sets"], "prompt": "tags:basil and tags:mint are sets. Which tags do both have?", "judge": "result", "solution": "SINTER tags:basil tags:mint", "wrong": "SUNION tags:basil tags:mint", "hints": ["Intersection: members in every set."], "explain": "SINTER returns the members found in all the sets named; SUNION would return members found in any of them." }, { "id": "nq-m13-podium", "level": "medium", "engine": "redis", "title": "The podium", "lessons": ["redis-zsets"], "prompt": "Return the top three players of leaderboard with their scores, highest first.", "judge": "result", "solution": "ZREVRANGE leaderboard 0 2 WITHSCORES", "wrong": "ZREVRANGE leaderboard 0 2", "hints": ["Ranks 0 to 2 are the first three.", "WITHSCORES puts each score after its member."], "explain": "ZREVRANGE reads from the highest score down; WITHSCORES includes the points." }, { "id": "nq-m14-recent", "level": "medium", "engine": "redis", "title": "Recently viewed, three at most", "lessons": ["redis-lists"], "prompt": "recent:ana lists the products ana viewed, newest first. She just viewed fern. Put fern at the front, and keep only the three newest entries.", "judge": "state", "setup": "RPUSH recent:ana basil mint thyme", "solution": "LPUSH recent:ana fern\nLTRIM recent:ana 0 2", "wrong": "RPUSH recent:ana fern\nLTRIM recent:ana 0 2", "hints": ["The front of a list is the left: LPUSH.", "LTRIM keeps a range and drops the rest."], "explain": "LPUSH adds at the head, then LTRIM 0 2 keeps positions 0 to 2. Together they make a list that can never grow past three." }, { "id": "nq-m15-ana-rank", "level": "medium", "engine": "redis", "title": "Ana's place", "lessons": ["redis-zsets"], "prompt": "What is ana's rank on leaderboard, counting from the top (0 for the leader)?", "judge": "result", "solution": "ZREVRANK leaderboard ana", "wrong": "ZRANK leaderboard ana", "hints": ["ZRANK counts from the lowest score; ZREVRANK from the highest."], "explain": "ZREVRANK gives the position from the top, starting at 0, without reading the whole set." }, { "id": "nq-m16-bonus", "level": "medium", "engine": "redis", "title": "Bonus points", "lessons": ["redis-zsets"], "prompt": "ben earned 50 bonus points. Add them to his score on leaderboard, then return the whole leaderboard, highest first (members only).", "judge": "result", "solution": "ZINCRBY leaderboard 50 ben\nZREVRANGE leaderboard 0 -1", "wrong": "ZADD leaderboard 50 ben\nZREVRANGE leaderboard 0 -1", "hints": ["ZADD sets a score; ZINCRBY adds to it.", "-1 means the last rank."], "explain": "ZINCRBY adds to the current score inside Redis and the set reorders itself. ZADD would replace ben's score with 50." }, { "id": "nq-m17-profile", "level": "medium", "engine": "redis", "title": "Update a profile", "lessons": ["redis-hashes"], "prompt": "In the hash user:ana, change city to York and add 1 to logins. Leave the other fields as they are.", "judge": "state", "solution": "HSET user:ana city York\nHINCRBY user:ana logins 1", "wrong": "HSET user:ana city York logins 1", "hints": ["HSET changes only the fields you name.", "HINCRBY adds to a number field."], "explain": "HSET replaces one field; HINCRBY adds to logins in place, whatever its current value." }, { "id": "nq-m18-ana-march", "level": "medium", "engine": "ddb", "title": "Ana's March orders", "lessons": ["ddb-query"], "prompt": `The sort key placed starts with the date, like "2025-03-22#o115". Read ana's orders placed in March 2025, using the key, not a filter.`, "judge": "result", "limits": { "op": "query" }, "solution": 'query({\n  KeyConditionExpression: "customer = :c AND begins_with(placed, :m)",\n  ExpressionAttributeValues: { ":c": "ana", ":m": "2025-03" }\n})', "wrong": 'query({ KeyConditionExpression: "customer = :c", ExpressionAttributeValues: { ":c": "ana" } })', "hints": ["A key condition can also test the sort key.", "begins_with(placed, :m) matches a prefix."], "explain": "The key condition narrows the read to ana's partition and the March slice of her sort keys, so only those items are read and billed." }, { "id": "nq-m19-cy-big", "level": "medium", "engine": "ddb", "title": "cy's big orders", "lessons": ["ddb-filter"], "prompt": "Read cy's orders whose total is more than 100. total is not part of the key.", "judge": "result", "solution": 'query({\n  KeyConditionExpression: "customer = :c",\n  FilterExpression: "#t > :x",\n  ExpressionAttributeNames: { "#t": "total" },\n  ExpressionAttributeValues: { ":c": "cy", ":x": 100 }\n})', "wrong": 'query({\n  KeyConditionExpression: "customer = :c",\n  FilterExpression: "total > :x",\n  ExpressionAttributeValues: { ":c": "cy", ":x": 100 }\n})', "hints": ["Non-key conditions go in FilterExpression.", "total is a DynamoDB reserved word: refer to it through a name like #t."], "explain": "The filter runs after the partition is read. total is reserved, so it must be written as #t with ExpressionAttributeNames." }, { "id": "nq-m20-pending-index", "level": "medium", "engine": "ddb", "title": "Pending orders, from the index", "lessons": ["ddb-gsi"], "prompt": "Find every pending order, whoever placed it, without scanning the table. The global secondary index by-status has partition key status and sort key placed.", "judge": "result", "limits": { "op": "query" }, "solution": 'query({\n  IndexName: "by-status",\n  KeyConditionExpression: "#s = :p",\n  ExpressionAttributeNames: { "#s": "status" },\n  ExpressionAttributeValues: { ":p": "pending" }\n})', "wrong": 'scan({\n  FilterExpression: "#s = :p",\n  ExpressionAttributeNames: { "#s": "status" },\n  ExpressionAttributeValues: { ":p": "pending" }\n})', "hints": ["query can read an index: pass IndexName.", "status is a reserved word."], "explain": "The index stores the items again, grouped by status, so one query reads only the pending ones." }, { "id": "nq-m21-ana-latest", "level": "medium", "engine": "ddb", "title": "Ana's latest order", "lessons": ["ddb-query"], "prompt": "Read only ana's most recent order (the one with the largest placed).", "judge": "result", "solution": 'query({ KeyConditionExpression: "customer = :c", ExpressionAttributeValues: { ":c": "ana" }, ScanIndexForward: false, Limit: 1 })', "wrong": 'query({ KeyConditionExpression: "customer = :c", ExpressionAttributeValues: { ":c": "ana" }, Limit: 1 })', "hints": ["Items come back in sort-key order, oldest first.", "ScanIndexForward: false reverses it."], "explain": "Reading backwards with Limit: 1 returns the newest order and reads only one item." }, { "id": "nq-m22-ship-it", "level": "medium", "engine": "ddb", "title": "Mark an order shipped", "lessons": ["ddb-update"], "prompt": `ben's order placed "2025-03-02#o111" has shipped. Set its status to "shipped" without changing its other attributes.`, "judge": "state", "solution": 'update({\n  Key: { customer: "ben", placed: "2025-03-02#o111" },\n  UpdateExpression: "SET #s = :s",\n  ExpressionAttributeNames: { "#s": "status" },\n  ExpressionAttributeValues: { ":s": "shipped" }\n})', "wrong": 'put({ Item: { customer: "ben", placed: "2025-03-02#o111", status: "shipped" } })', "hints": ["put replaces the whole item.", "update with SET changes only what you name."], "explain": "update edits attributes in place; a put with only some attributes would wipe the total." }, { "id": "nq-m23-add-fee", "level": "medium", "engine": "ddb", "title": "Add a delivery fee", "lessons": ["ddb-update"], "prompt": `Add a delivery fee of 5 to the total of cy's order placed "2025-03-30#o116", without reading it first.`, "judge": "state", "solution": 'update({\n  Key: { customer: "cy", placed: "2025-03-30#o116" },\n  UpdateExpression: "SET #t = #t + :f",\n  ExpressionAttributeNames: { "#t": "total" },\n  ExpressionAttributeValues: { ":f": 5 }\n})', "wrong": 'update({\n  Key: { customer: "cy", placed: "2025-03-30#o116" },\n  UpdateExpression: "SET #t = :f",\n  ExpressionAttributeNames: { "#t": "total" },\n  ExpressionAttributeValues: { ":f": 5 }\n})', "hints": ["SET can do arithmetic: #t = #t + :f.", "ADD #t :f works too."], "explain": "The addition happens inside DynamoDB, so two fees added at the same time both count." }, { "id": "nq-m24-cy-window", "level": "medium", "engine": "ddb", "title": "cy between two dates", "lessons": ["ddb-query"], "prompt": "Read cy's orders placed from 10 February to 15 March 2025, inclusive, using the sort key.", "judge": "result", "limits": { "op": "query" }, "solution": 'query({\n  KeyConditionExpression: "customer = :c AND placed BETWEEN :a AND :b",\n  ExpressionAttributeValues: { ":c": "cy", ":a": "2025-02-10", ":b": "2025-03-15~" }\n})', "wrong": 'query({\n  KeyConditionExpression: "customer = :c AND placed BETWEEN :a AND :b",\n  ExpressionAttributeValues: { ":c": "cy", ":a": "2025-02-10", ":b": "2025-03-15" }\n})', "hints": ["Sort keys compare as text, character by character.", '"2025-03-15#o…" is greater than "2025-03-15", so an upper bound of just the date leaves out orders on that day. A character after # such as ~ fixes it.'], "explain": "BETWEEN compares strings. The upper bound must sort after every key that starts with 2025-03-15, so it ends with a character larger than #." }, { "id": "nq-m25-small-orders", "level": "medium", "engine": "ddb", "title": "Small orders, any customer", "lessons": ["ddb-scan"], "prompt": "Marketing wants every order with a total under 60, from any customer. There is no index on total. Return the matching items.", "judge": "result", "solution": 'scan({\n  FilterExpression: "#t < :x",\n  ExpressionAttributeNames: { "#t": "total" },\n  ExpressionAttributeValues: { ":x": 60 }\n})', "wrong": 'query({\n  KeyConditionExpression: "#t < :x",\n  ExpressionAttributeNames: { "#t": "total" },\n  ExpressionAttributeValues: { ":x": 60 }\n})', "hints": ["query needs a partition key value; this question has none.", "A scan with a filter reads everything and keeps the matches."], "explain": "Without a key or index for total, only a scan can answer. It reads (and bills) every item; the filter just trims what comes back." }, { "id": "nq-h01-revenue-by-name", "level": "hard", "engine": "mongo", "title": "Revenue by product name", "lessons": ["mongo-agg", "mongo-lookup"], "prompt": "Each order lists items as { product, qty }, where product is a product _id. Work out how much money each product brought in (qty times the product's current price, added over all orders). Return one document per product name, as { _id: <name>, revenue: <number> }, highest revenue first, ties by name.", "judge": "result", "solution": 'db.orders.aggregate([\n  { $unwind: "$items" },\n  { $lookup: { from: "products", localField: "items.product", foreignField: "_id", as: "p" } },\n  { $unwind: "$p" },\n  { $group: { _id: "$p.name", revenue: { $sum: { $multiply: ["$items.qty", "$p.price"] } } } },\n  { $sort: { revenue: -1, _id: 1 } }\n])', "wrong": 'db.orders.aggregate([\n  { $unwind: "$items" },\n  { $lookup: { from: "products", localField: "items.product", foreignField: "_id", as: "p" } },\n  { $unwind: "$p" },\n  { $group: { _id: "$p.name", revenue: { $sum: "$total" } } },\n  { $sort: { revenue: -1, _id: 1 } }\n])', "hints": ["$unwind the items array first, so each line of an order becomes its own document.", "$lookup brings the product in as an array; $unwind it too so you can reach p.price and p.name.", "The order's total covers every line in the order, so adding it up per product counts other products' money too."], "explain": "Unwind items, join each line to its product, unwind the joined array, then group by the product's name and add qty × price. Summing the order total instead credits every product in an order with the whole order." }, { "id": "nq-h02-never-ordered", "level": "hard", "engine": "mongo", "title": "Never ordered", "lessons": ["mongo-lookup"], "prompt": "Which products appear in no order at all? Return their name (with _id), in _id order.", "judge": "result", "ordered": true, "solution": 'db.products.aggregate([\n  { $lookup: { from: "orders", localField: "_id", foreignField: "items.product", as: "o" } },\n  { $match: { o: { $size: 0 } } },\n  { $project: { name: 1 } },\n  { $sort: { _id: 1 } }\n])', "wrong": 'db.products.aggregate([\n  { $lookup: { from: "orders", localField: "_id", foreignField: "items.product", as: "o" } },\n  { $match: { o: { $exists: false } } },\n  { $project: { name: 1 } },\n  { $sort: { _id: 1 } }\n])', "hints": ["$lookup from orders, matching the product's _id against items.product: a field inside an array matches if any element matches.", "$lookup always adds the field. With no matches it is an empty array, not a missing field."], "explain": "After the $lookup every product has the field o; the products nobody ordered have o = [], which { $size: 0 } finds. $exists: false never matches because the field is always there." }, { "id": "nq-h03-avg-rating", "level": "hard", "engine": "mongo", "title": "Average rating", "lessons": ["mongo-agg", "mongo-arrays"], "prompt": "Give the average star rating of every product that has at least one rating, as { _id: <name>, avg: <number>, n: <how many ratings> }. Best average first, ties by name.", "judge": "result", "solution": 'db.products.aggregate([\n  { $unwind: "$ratings" },\n  { $group: { _id: "$name", avg: { $avg: "$ratings.stars" }, n: { $sum: 1 } } },\n  { $sort: { avg: -1, _id: 1 } }\n])', "wrong": 'db.products.aggregate([\n  { $group: { _id: "$name", avg: { $avg: "$ratings.stars" }, n: { $sum: 1 } } },\n  { $sort: { avg: -1, _id: 1 } }\n])', "hints": ["Ratings is an array of { user, stars }. $group's $avg does not look inside arrays.", "$unwind ratings first: one document per rating. A product with an empty ratings array then disappears, which is what the task wants."], "explain": "$unwind turns each rating into its own document, so $avg and $sum: 1 count ratings, not products. Without it, $avg sees an array and gives null, and n counts products." }, { "id": "nq-h04-monthly-revenue", "level": "hard", "engine": "mongo", "title": "Revenue per month", "lessons": ["mongo-agg"], "prompt": "Finance wants order revenue by calendar month. Return { _id: <month number>, revenue: <sum of total>, orders: <count> }, in month order.", "judge": "result", "solution": 'db.orders.aggregate([\n  { $group: { _id: { $month: "$placed" }, revenue: { $sum: "$total" }, orders: { $sum: 1 } } },\n  { $sort: { _id: 1 } }\n])', "wrong": 'db.orders.aggregate([\n  { $group: { _id: "$placed", revenue: { $sum: "$total" }, orders: { $sum: 1 } } },\n  { $sort: { _id: 1 } }\n])', "hints": ["placed is a date. Grouping by it directly makes one group per exact moment.", '{ $month: "$placed" } turns a date into 1 to 12; use it as the group key.'], "explain": "The group key can be an expression. $month extracts the month from the date, so every order in March lands in the same group." }, { "id": "nq-h05-esr-index", "level": "hard", "engine": "mongo", "title": "An index for the herb shelf", "lessons": ["mongo-esr", "mongo-index"], "prompt": 'The herb page runs db.products.find({ cat: "herb", stock: { $gt: 0 } }).sort({ price: 1 }). Create one index that serves this query, then run the query. It must use the index, fetch at most 4 documents, and need no sort in memory afterwards.', "judge": "result", "limits": { "stage": "IXSCAN", "max_docs": 4, "no_sort": true }, "solution": 'db.products.createIndex({ cat: 1, price: 1, stock: 1 })\ndb.products.find({ cat: "herb", stock: { $gt: 0 } }).sort({ price: 1 })', "wrong": 'db.products.createIndex({ cat: 1, stock: 1, price: 1 })\ndb.products.find({ cat: "herb", stock: { $gt: 0 } }).sort({ price: 1 })', "hints": ["Order the index fields Equality, Sort, Range: the field tested with equals, then the sort field, then the range.", "If the range field comes before the sort field, the matching keys are no longer in price order, so the results must be sorted again."], "explain": "{ cat, price, stock } jumps to the herbs and walks them already in price order. Putting stock before price breaks that order and forces a sort in memory; an index on price alone walks every product." }, { "id": "nq-h06-biggest-order", "level": "hard", "engine": "mongo", "title": "Each customer's biggest order", "lessons": ["mongo-agg"], "prompt": "For every customer, find their single largest order. Return { _id: <user>, order: <order _id>, total: <its total> }, by user name.", "judge": "result", "solution": 'db.orders.aggregate([\n  { $sort: { total: -1 } },\n  { $group: { _id: "$user", order: { $first: "$_id" }, total: { $first: "$total" } } },\n  { $sort: { _id: 1 } }\n])', "wrong": 'db.orders.aggregate([\n  { $group: { _id: "$user", order: { $first: "$_id" }, total: { $max: "$total" } } },\n  { $sort: { _id: 1 } }\n])', "hints": ["$max gives the biggest total, but not which order it came from.", "Sort by total, largest first, before $group. Then $first picks fields from the same, largest, order."], "explain": "$first takes values from the first document of each group, so sorting first makes that the biggest order. Mixing $max with $first can pair one order's total with another order's _id." }, { "id": "nq-h07-discount", "level": "hard", "engine": "mongo", "title": "Ten percent off big plants", "lessons": ["mongo-update"], "prompt": "Take 10% off the price of every product that costs more than 40. The other products keep their price.", "judge": "state", "solution": "db.products.updateMany({ price: { $gt: 40 } }, { $mul: { price: 0.9 } })", "wrong": "db.products.updateOne({ price: { $gt: 40 } }, { $mul: { price: 0.9 } })", "hints": ["$mul multiplies a field in place: 10% off is × 0.9.", "updateOne stops after the first matching document."], "explain": "updateMany with $mul changes every match in one command, computing from each document's own price. updateOne changes only the first match." }, { "id": "nq-h08-repeat-customers", "level": "hard", "engine": "mongo", "title": "Repeat customers", "lessons": ["mongo-agg"], "prompt": "Find customers with at least two orders. Return { _id: <user>, n: <orders>, avg: <average total> }, by user name.", "judge": "result", "solution": 'db.orders.aggregate([\n  { $group: { _id: "$user", n: { $sum: 1 }, avg: { $avg: "$total" } } },\n  { $match: { n: { $gte: 2 } } },\n  { $sort: { _id: 1 } }\n])', "wrong": 'db.orders.aggregate([\n  { $group: { _id: "$user", n: { $sum: 1 }, avg: { $avg: "$total" } } },\n  { $match: { n: { $gt: 2 } } },\n  { $sort: { _id: 1 } }\n])', "hints": ["Group first, then $match on the group's count: a $match after $group works like SQL's HAVING.", '"At least two" includes exactly two.'], "explain": "The $match stage after $group filters groups, not orders. $gte: 2 keeps customers with exactly two orders, which $gt would drop." }, { "id": "nq-h09-over-300", "level": "hard", "engine": "redis", "title": "300 points or more", "lessons": ["redis-zsets"], "prompt": "List every player on leaderboard with a score of 300 or more, lowest score first, with their scores.", "judge": "result", "setup": "ZADD leaderboard 300 eli", "solution": "ZRANGEBYSCORE leaderboard 300 +inf WITHSCORES", "wrong": "ZRANGEBYSCORE leaderboard (300 +inf WITHSCORES", "hints": ["ZRANGEBYSCORE takes a min and a max score; +inf means no upper limit.", 'A ( before a bound makes it exclusive. "300 or more" must include 300.'], "explain": 'Score ranges are inclusive by default. (300 means "more than 300" and would leave out a player with exactly 300.' }, { "id": "nq-h10-rate-window", "level": "hard", "engine": "redis", "title": "Count a request without resetting the window", "lessons": ["redis-ratelimit", "redis-expire"], "prompt": "rate:ana counts ana's requests in the current one-minute window; its expiry ends the window. The window already started a while ago. Record one more request, and keep the window ending when it was going to end.", "judge": "state", "setup": "INCR rate:ana\nEXPIRE rate:ana 60\nsleep 20", "solution": "INCR rate:ana", "wrong": "INCR rate:ana\nEXPIRE rate:ana 60", "hints": ["INCR keeps the key's time to live.", "Calling EXPIRE again on every request pushes the end of the window back, so a steady caller is never reset."], "explain": "Set the expiry once, when the window starts (when INCR returns 1). Re-arming it on every request restarts the 60 seconds and breaks the limit." }, { "id": "nq-h11-only-basil", "level": "hard", "engine": "redis", "title": "Tags only Basil has", "lessons": ["redis-sets"], "prompt": "Return the tags that are on Basil (tags:basil) but not on Mint (tags:mint).", "judge": "result", "solution": "SDIFF tags:basil tags:mint", "wrong": "SDIFF tags:mint tags:basil", "hints": ["SDIFF returns the members of the first set that are in none of the others.", "The order of the keys matters."], "explain": "SDIFF a b is a minus b. Swapping the keys asks the opposite question: Mint's tags that Basil lacks." }, { "id": "nq-h12-score-band", "level": "hard", "engine": "redis", "title": "How many in the middle band", "lessons": ["redis-zsets"], "prompt": "How many players on leaderboard scored from 200 to 400, inclusive? Return just the number.", "judge": "result", "solution": "ZCOUNT leaderboard 200 400", "wrong": "ZCARD leaderboard", "hints": ["ZCOUNT counts members whose score is in a range, without returning them.", "ZCARD counts every member."], "explain": "ZCOUNT key min max counts by score using the sorted order, so it never has to send the members back." }, { "id": "nq-h13-safe-lock", "level": "hard", "engine": "redis", "title": "Don't steal the lock", "lessons": ["redis-lock"], "prompt": "worker-1 wants the lock lock:order:42 for 30 seconds (value worker-1). Another worker may already hold it. Try to take it in one command that never takes it from its current holder.", "judge": "state", "setup": "SET lock:order:42 worker-2 PX 30000", "solution": "SET lock:order:42 worker-1 NX PX 30000", "wrong": "SET lock:order:42 worker-1 PX 30000", "hints": ["NX means: only set the key if it does not exist.", "Put NX and the expiry in the same SET, so there is no moment when the lock has no expiry."], "explain": "SET … NX PX 30000 takes the lock only if it is free, with an expiry, atomically. Here worker-2 holds it, so the right answer changes nothing. A plain SET overwrites the other worker's lock." }, { "id": "nq-h14-paid-february", "level": "hard", "engine": "ddb", "title": "Paid in February", "lessons": ["ddb-gsi"], "prompt": "Find every paid order placed in February 2025, from any customer, with a query on the by-status index (partition key status, sort key placed).", "judge": "result", "limits": { "op": "query" }, "solution": 'query({\n  IndexName: "by-status",\n  KeyConditionExpression: "#s = :s AND begins_with(placed, :m)",\n  ExpressionAttributeNames: { "#s": "status" },\n  ExpressionAttributeValues: { ":s": "paid", ":m": "2025-02" }\n})', "wrong": 'query({\n  IndexName: "by-status",\n  KeyConditionExpression: "status = :s AND begins_with(placed, :m)",\n  ExpressionAttributeValues: { ":s": "paid", ":m": "2025-02" }\n})', "hints": ["status is a DynamoDB reserved word, so write #s in the expression and map it in ExpressionAttributeNames.", "begins_with on the sort key picks one month."], "explain": "The index is keyed by status, so the query names the status and a range of placed dates. Reserved words such as status must go through ExpressionAttributeNames." }, { "id": "nq-h15-two-fields", "level": "hard", "engine": "ddb", "title": "Just the total and status", "lessons": ["ddb-query"], "prompt": "Read only the total and status of cy's order with sort key 2025-02-11#o108. Nothing else should come back.", "judge": "result", "solution": 'get({\n  Key: { customer: "cy", placed: "2025-02-11#o108" },\n  ProjectionExpression: "#t, #s",\n  ExpressionAttributeNames: { "#t": "total", "#s": "status" }\n})', "wrong": 'get({\n  Key: { customer: "cy", placed: "2025-02-11#o108" },\n  ProjectionExpression: "total, status"\n})', "hints": ["ProjectionExpression lists the attributes to return.", "total and status are both reserved words: give each a #name."], "explain": "A projection trims what comes back (not what you pay for). Both names are reserved, so both need #names." }, { "id": "nq-h16-next-page", "level": "hard", "engine": "ddb", "title": "The second page", "lessons": ["ddb-query"], "prompt": "The app shows ana's orders two at a time, oldest first. Fetch the second page: read page one with Limit 2, then continue from where it stopped.", "judge": "result", "solution": 'query({ KeyConditionExpression: "customer = :c", ExpressionAttributeValues: { ":c": "ana" }, Limit: 2 })\nquery({ KeyConditionExpression: "customer = :c", ExpressionAttributeValues: { ":c": "ana" }, Limit: 2,\n  ExclusiveStartKey: { customer: "ana", placed: "2025-02-03#o107" } })', "wrong": 'query({ KeyConditionExpression: "customer = :c", ExpressionAttributeValues: { ":c": "ana" }, Limit: 2 })\nquery({ KeyConditionExpression: "customer = :c", ExpressionAttributeValues: { ":c": "ana" }, Limit: 4 })', "hints": ["The first query returns LastEvaluatedKey: the key of the last item it read.", "Pass that key as ExclusiveStartKey in the next query; it starts just after it."], "explain": "DynamoDB pages with keys, not offsets. LastEvaluatedKey from one page becomes ExclusiveStartKey for the next." }, { "id": "nq-h17-big-paid", "level": "hard", "engine": "ddb", "title": "Big paid orders", "lessons": ["ddb-gsi", "ddb-filter"], "prompt": "Find paid orders with a total over 200, from any customer, without scanning the table.", "judge": "result", "limits": { "op": "query" }, "solution": 'query({\n  IndexName: "by-status",\n  KeyConditionExpression: "#s = :s",\n  FilterExpression: "#t > :x",\n  ExpressionAttributeNames: { "#s": "status", "#t": "total" },\n  ExpressionAttributeValues: { ":s": "paid", ":x": 200 }\n})', "wrong": 'scan({\n  FilterExpression: "#s = :s AND #t > :x",\n  ExpressionAttributeNames: { "#s": "status", "#t": "total" },\n  ExpressionAttributeValues: { ":s": "paid", ":x": 200 }\n})', "hints": ["The by-status index groups orders by status: query it for paid.", "total is not a key of the index, so it goes in a FilterExpression."], "explain": "The query reads only paid orders; the filter then drops the small ones. A scan gets the same rows but reads, and bills, the whole table." }, { "id": "nq-h18-oldest-pending", "level": "hard", "engine": "ddb", "title": "Ship the oldest first", "lessons": ["ddb-gsi", "ddb-query"], "prompt": "The warehouse ships the oldest pending order first. Return just that one order, from the by-status index.", "judge": "result", "limits": { "op": "query" }, "solution": 'query({\n  IndexName: "by-status",\n  KeyConditionExpression: "#s = :s",\n  ExpressionAttributeNames: { "#s": "status" },\n  ExpressionAttributeValues: { ":s": "pending" },\n  Limit: 1\n})', "wrong": 'query({\n  IndexName: "by-status",\n  KeyConditionExpression: "#s = :s",\n  ExpressionAttributeNames: { "#s": "status" },\n  ExpressionAttributeValues: { ":s": "pending" },\n  ScanIndexForward: false,\n  Limit: 1\n})', "hints": ["Within one status the index keeps orders sorted by placed.", "Ascending order (the default) puts the oldest first; Limit: 1 stops there."], "explain": "The index's sort key is placed, so the first pending item is the oldest. ScanIndexForward: false would give the newest." }, { "id": "nq-h19-add-and-show", "level": "hard", "engine": "ddb", "title": "Change it and show the result", "lessons": ["ddb-update"], "prompt": "Add 5 to the total of cy's order 2025-02-11#o108 and, in the same call, get the whole item back as it is after the change.", "judge": "result", "solution": 'update({\n  Key: { customer: "cy", placed: "2025-02-11#o108" },\n  UpdateExpression: "SET #t = #t + :d",\n  ExpressionAttributeNames: { "#t": "total" },\n  ExpressionAttributeValues: { ":d": 5 },\n  ReturnValues: "ALL_NEW"\n})', "wrong": 'update({\n  Key: { customer: "cy", placed: "2025-02-11#o108" },\n  UpdateExpression: "SET #t = #t + :d",\n  ExpressionAttributeNames: { "#t": "total" },\n  ExpressionAttributeValues: { ":d": 5 },\n  ReturnValues: "ALL_OLD"\n})', "hints": ["SET #t = #t + :d adds in place, in one write.", "ReturnValues chooses what comes back: ALL_OLD is before the change, ALL_NEW after."], "explain": "The update adds on the server, so no read is needed first, and ReturnValues: ALL_NEW returns the item after the write." }, { "id": "nq-h20-key-not-filter", "level": "hard", "engine": "ddb", "title": "Put the date in the key", "lessons": ["ddb-filter", "ddb-query"], "prompt": "Find ana's orders placed in March 2025 with a total over 50. Read only her March orders: at most 1 item may be read.", "judge": "result", "limits": { "op": "query", "max_scanned": 1 }, "solution": 'query({\n  KeyConditionExpression: "customer = :c AND begins_with(placed, :m)",\n  FilterExpression: "#t > :x",\n  ExpressionAttributeNames: { "#t": "total" },\n  ExpressionAttributeValues: { ":c": "ana", ":m": "2025-03", ":x": 50 }\n})', "wrong": 'query({\n  KeyConditionExpression: "customer = :c",\n  FilterExpression: "begins_with(placed, :m) AND #t > :x",\n  ExpressionAttributeNames: { "#t": "total" },\n  ExpressionAttributeValues: { ":c": "ana", ":m": "2025-03", ":x": 50 }\n})', "hints": ["A FilterExpression runs after the items are read: they still count as read.", "The month is part of the sort key, so put it in the KeyConditionExpression."], "explain": "Conditions on the sort key narrow what DynamoDB reads; the filter only trims what it returns. Moving the month into the key condition reads one item instead of all of ana's." }] };

// src/js/40-nosql-0-doc.js
var NQ_TYPE_ORDER = { null: 1, number: 2, string: 3, object: 4, array: 5, oid: 6, bool: 7, date: 8, regex: 9 };
function nqType(v) {
  if (v === null || v === void 0) return "null";
  if (typeof v === "number") return "number";
  if (typeof v === "string") return "string";
  if (typeof v === "boolean") return "bool";
  if (Array.isArray(v)) return "array";
  if (v instanceof Date) return "date";
  if (v instanceof RegExp) return "regex";
  if (v && v.$oid) return "oid";
  return "object";
}
function nqCmp(a, b) {
  const ta = nqType(a), tb = nqType(b);
  if (ta !== tb) return NQ_TYPE_ORDER[ta] - NQ_TYPE_ORDER[tb];
  switch (ta) {
    case "null":
      return 0;
    case "number":
      return a < b ? -1 : a > b ? 1 : 0;
    case "string":
      return a < b ? -1 : a > b ? 1 : 0;
    case "bool":
      return (a ? 1 : 0) - (b ? 1 : 0);
    case "date":
      return a.getTime() - b.getTime();
    case "oid":
      return a.$oid < b.$oid ? -1 : a.$oid > b.$oid ? 1 : 0;
    case "array": {
      for (let i = 0; i < Math.min(a.length, b.length); i++) {
        const c = nqCmp(a[i], b[i]);
        if (c) return c;
      }
      return a.length - b.length;
    }
    case "object": {
      const ka = Object.keys(a), kb = Object.keys(b);
      for (let i = 0; i < Math.min(ka.length, kb.length); i++) {
        if (ka[i] !== kb[i]) return ka[i] < kb[i] ? -1 : 1;
        const c = nqCmp(a[ka[i]], b[kb[i]]);
        if (c) return c;
      }
      return ka.length - kb.length;
    }
    default:
      return String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0;
  }
}
var nqEq = (a, b) => nqType(a) === nqType(b) && nqCmp(a, b) === 0;
function nqClone(v) {
  if (v === null || typeof v !== "object") return v;
  if (v instanceof Date) return new Date(v.getTime());
  if (v instanceof RegExp) return new RegExp(v.source, v.flags);
  if (Array.isArray(v)) return v.map(nqClone);
  const o = {};
  for (const k of Object.keys(v)) o[k] = nqClone(v[k]);
  return o;
}
function nqGet(doc, path) {
  const parts = path.split(".");
  let cur = doc;
  for (const p of parts) {
    if (cur === null || cur === void 0) return void 0;
    if (Array.isArray(cur) && !/^\d+$/.test(p)) {
      const out = [];
      for (const x of cur) {
        if (x && typeof x === "object" && !Array.isArray(x) && p in x) out.push(x[p]);
      }
      cur = out.length ? out : void 0;
      continue;
    }
    cur = typeof cur === "object" ? cur[p] : void 0;
  }
  return cur;
}
function nqCandidates(doc, path) {
  const parts = path.split("."), out = [];
  const walk = (cur, i, viaArray) => {
    if (i === parts.length) {
      out.push({ v: cur, present: cur !== void 0 });
      if (Array.isArray(cur)) cur.forEach((x) => out.push({ v: x, present: true, el: true }));
      return;
    }
    if (cur === null || cur === void 0 || typeof cur !== "object") {
      out.push({ v: void 0, present: false });
      return;
    }
    const p = parts[i];
    if (Array.isArray(cur)) {
      if (/^\d+$/.test(p)) walk(cur[+p], i + 1, false);
      let any = false;
      for (const x of cur) {
        if (x && typeof x === "object" && !Array.isArray(x)) {
          any = true;
          walk(x[p], i + 1, true);
        }
      }
      if (!any && !/^\d+$/.test(p)) out.push({ v: void 0, present: false });
      return;
    }
    walk(cur[p], i + 1, viaArray);
  };
  walk(doc, 0, false);
  return out;
}
function nqSet(doc, path, val) {
  const parts = path.split(".");
  let cur = doc;
  for (let i = 0; i < parts.length - 1; i++) {
    const p = parts[i];
    if (cur[p] === void 0 || cur[p] === null || typeof cur[p] !== "object") cur[p] = /^\d+$/.test(parts[i + 1]) && Array.isArray(cur[p]) ? cur[p] : {};
    cur = cur[p];
  }
  cur[parts[parts.length - 1]] = val;
}
function nqUnset(doc, path) {
  const parts = path.split(".");
  let cur = doc;
  for (let i = 0; i < parts.length - 1; i++) {
    cur = cur && cur[parts[i]];
    if (!cur || typeof cur !== "object") return;
  }
  if (Array.isArray(cur)) cur[+parts[parts.length - 1]] = null;
  else delete cur[parts[parts.length - 1]];
}
var NQ_TYPE_NAMES = { double: "number", int: "number", long: "number", number: "number", string: "string", object: "object", array: "array", bool: "bool", null: "null", date: "date", objectId: "oid", regex: "regex" };
function nqOpMatch(op, arg, doc, path) {
  const cands = nqCandidates(doc, path);
  const any = (f) => cands.some((c) => f(c));
  switch (op) {
    case "$eq":
      return arg === null ? cands.some((c) => !c.present || c.v === null) : any((c) => c.present && nqEq(c.v, arg) || arg instanceof RegExp && typeof c.v === "string" && arg.test(c.v));
    case "$ne":
      return !nqOpMatch("$eq", arg, doc, path);
    case "$gt":
      return any((c) => c.present && nqComparable(c.v, arg) && nqCmp(c.v, arg) > 0);
    case "$gte":
      return any((c) => c.present && nqComparable(c.v, arg) && nqCmp(c.v, arg) >= 0);
    case "$lt":
      return any((c) => c.present && nqComparable(c.v, arg) && nqCmp(c.v, arg) < 0);
    case "$lte":
      return any((c) => c.present && nqComparable(c.v, arg) && nqCmp(c.v, arg) <= 0);
    case "$in":
      return arg.some((a) => nqOpMatch("$eq", a, doc, path));
    case "$nin":
      return !arg.some((a) => nqOpMatch("$eq", a, doc, path));
    case "$exists":
      return arg ? cands.some((c) => c.present && !c.el) : !cands.some((c) => c.present && !c.el);
    case "$size":
      return cands.some((c) => !c.el && Array.isArray(c.v) && c.v.length === arg);
    case "$all":
      return cands.some((c) => !c.el && Array.isArray(c.v) && arg.every((a) => c.v.some((x) => nqEq(x, a))));
    case "$regex": {
      const re = arg instanceof RegExp ? arg : new RegExp(arg);
      return any((c) => typeof c.v === "string" && re.test(c.v));
    }
    case "$type": {
      const want = NQ_TYPE_NAMES[arg] || arg;
      return cands.some((c) => c.present && nqType(c.v) === want);
    }
    case "$elemMatch": {
      const arrs = cands.filter((c) => !c.el && Array.isArray(c.v)).map((c) => c.v);
      const opsOnly = arg && typeof arg === "object" && Object.keys(arg).every((k) => k[0] === "$");
      return arrs.some((a) => a.some((x) => opsOnly ? Object.entries(arg).every(([o, v]) => nqOpMatch(o, v, { x }, "x")) : x && typeof x === "object" && !Array.isArray(x) && nqMatch(x, arg)));
    }
    case "$not":
      return !nqFieldMatch(doc, path, arg);
    default:
      throw new Error("Unsupported query operator " + op);
  }
}
function nqComparable(a, b) {
  return nqType(a) === nqType(b) || a === null && b === null;
}
function nqFieldMatch(doc, path, cond) {
  if (cond instanceof RegExp) return nqOpMatch("$regex", cond, doc, path);
  if (cond && typeof cond === "object" && !Array.isArray(cond) && !(cond instanceof Date) && !cond.$oid && Object.keys(cond).length && Object.keys(cond).every((k) => k[0] === "$")) {
    return Object.entries(cond).every(([op, arg]) => {
      if (op === "$options") return true;
      if (op === "$regex") return nqOpMatch("$regex", new RegExp(arg, cond.$options || ""), doc, path);
      return nqOpMatch(op, arg, doc, path);
    });
  }
  return nqOpMatch("$eq", cond, doc, path);
}
function nqMatch(doc, filter) {
  if (!filter) return true;
  for (const [k, v] of Object.entries(filter)) {
    if (k === "$and") {
      if (!v.every((f) => nqMatch(doc, f))) return false;
      continue;
    }
    if (k === "$or") {
      if (!v.some((f) => nqMatch(doc, f))) return false;
      continue;
    }
    if (k === "$nor") {
      if (v.some((f) => nqMatch(doc, f))) return false;
      continue;
    }
    if (k === "$expr") {
      if (!nqTruthy(nqExpr(v, doc))) return false;
      continue;
    }
    if (k[0] === "$") throw new Error("Unsupported top-level operator " + k);
    if (!nqFieldMatch(doc, k, v)) return false;
  }
  return true;
}
function nqPathTree(paths) {
  const t = {};
  for (const p of paths) {
    let cur = t;
    const ps = p.split(".");
    ps.forEach((k, i) => {
      if (i === ps.length - 1) cur[k] = true;
      else {
        if (cur[k] === true) return;
        cur = cur[k] = cur[k] || {};
      }
    });
  }
  return t;
}
function nqPick(src, tree) {
  const out = {};
  for (const k of Object.keys(src)) {
    const t = tree[k];
    if (!t) continue;
    if (t === true) {
      out[k] = nqClone(src[k]);
      continue;
    }
    const v = src[k];
    if (Array.isArray(v)) out[k] = v.filter((x) => x && typeof x === "object" && !Array.isArray(x)).map((x) => nqPick(x, t));
    else if (v && typeof v === "object" && !(v instanceof Date)) out[k] = nqPick(v, t);
  }
  return out;
}
function nqDrop(src, tree) {
  const out = {};
  for (const k of Object.keys(src)) {
    const t = tree[k], v = src[k];
    if (t === true) continue;
    if (!t) {
      out[k] = nqClone(v);
      continue;
    }
    if (Array.isArray(v)) out[k] = v.map((x) => x && typeof x === "object" && !Array.isArray(x) ? nqDrop(x, t) : nqClone(x));
    else if (v && typeof v === "object" && !(v instanceof Date)) out[k] = nqDrop(v, t);
    else out[k] = nqClone(v);
  }
  return out;
}
function nqProject(doc, proj) {
  if (!proj || !Object.keys(proj).length) return nqClone(doc);
  const keys = Object.keys(proj).filter((k) => k !== "_id");
  const isExpr = (v) => typeof v === "string" || v && typeof v === "object";
  const incl = keys.some((k) => proj[k] && !isExpr(proj[k])) || keys.some((k) => isExpr(proj[k]));
  const idOn = proj._id === void 0 ? true : !!proj._id;
  if (incl) {
    const plain = keys.filter((k) => proj[k] && !isExpr(proj[k]));
    if (idOn && !isExpr(proj._id)) plain.unshift("_id");
    const out = nqPick(doc, nqPathTree(plain));
    if (isExpr(proj._id)) out._id = nqExpr(proj._id, doc);
    for (const k of keys) {
      if (isExpr(proj[k])) {
        const v = nqExpr(proj[k], doc);
        if (v !== void 0) nqSet(out, k, v);
      }
    }
    return out;
  }
  return nqDrop(doc, nqPathTree([...keys, ...idOn ? [] : ["_id"]]));
}
function nqTruthy(v) {
  return !(v === false || v === null || v === void 0 || v === 0);
}
function nqExpr(e, doc, vars) {
  if (typeof e === "string") {
    if (e.startsWith("$$")) {
      const [name, ...rest] = e.slice(2).split(".");
      const base = vars && vars[name];
      return rest.length ? nqGet(base, rest.join(".")) : base;
    }
    if (e[0] === "$") return nqGet(doc, e.slice(1));
    return e;
  }
  if (e === null || typeof e !== "object" || e instanceof Date) return e;
  if (Array.isArray(e)) return e.map((x) => nqExpr(x, doc, vars));
  const ks = Object.keys(e);
  if (ks.length === 1 && ks[0][0] === "$") {
    const op = ks[0], raw = e[op], args = Array.isArray(raw) ? raw.map((x) => nqExpr(x, doc, vars)) : [nqExpr(raw, doc, vars)];
    const num = (x) => typeof x === "number" ? x : null;
    switch (op) {
      case "$literal":
        return raw;
      case "$add": {
        if (args.some((x) => x === null || x === void 0)) return null;
        return args.reduce((s, x) => s + x, 0);
      }
      case "$subtract":
        return args[0] == null || args[1] == null ? null : args[0] - args[1];
      case "$multiply":
        return args.some((x) => x == null) ? null : args.reduce((s, x) => s * x, 1);
      case "$divide":
        return args[0] == null || args[1] == null ? null : args[0] / args[1];
      case "$mod":
        return args[0] == null || args[1] == null ? null : args[0] % args[1];
      case "$round": {
        const [v, p] = args;
        if (v == null) return null;
        const f = Math.pow(10, p || 0);
        const x = v * f, r = Math.round(x);
        return (Math.abs(x % 1) === 0.5 ? r % 2 === 0 ? r : r - 1 : r) / f;
      }
      case "$abs":
        return args[0] == null ? null : Math.abs(args[0]);
      case "$concat":
        return args.some((x) => x == null) ? null : args.join("");
      case "$toUpper":
        return args[0] == null ? "" : String(args[0]).toUpperCase();
      case "$toLower":
        return args[0] == null ? "" : String(args[0]).toLowerCase();
      case "$size":
        if (!Array.isArray(args[0])) throw new Error("$size needs an array");
        return args[0].length;
      case "$ifNull":
        return args[0] == null ? args[1] : args[0];
      case "$cond": {
        if (Array.isArray(raw)) return nqTruthy(args[0]) ? args[1] : args[2];
        return nqTruthy(nqExpr(raw.if, doc, vars)) ? nqExpr(raw.then, doc, vars) : nqExpr(raw.else, doc, vars);
      }
      case "$eq":
        return nqCmp(args[0], args[1]) === 0;
      case "$ne":
        return nqCmp(args[0], args[1]) !== 0;
      case "$gt":
        return nqCmp(args[0], args[1]) > 0;
      case "$gte":
        return nqCmp(args[0], args[1]) >= 0;
      case "$lt":
        return nqCmp(args[0], args[1]) < 0;
      case "$lte":
        return nqCmp(args[0], args[1]) <= 0;
      case "$and":
        return args.every(nqTruthy);
      case "$or":
        return args.some(nqTruthy);
      case "$not":
        return !nqTruthy(args[0]);
      case "$in":
        return Array.isArray(args[1]) && args[1].some((x) => nqEq(x, args[0]));
      case "$arrayElemAt": {
        const [a, i] = args;
        if (!Array.isArray(a)) return null;
        const k = i < 0 ? a.length + i : i;
        return a[k];
      }
      case "$year":
        return args[0] instanceof Date ? args[0].getUTCFullYear() : null;
      case "$month":
        return args[0] instanceof Date ? args[0].getUTCMonth() + 1 : null;
      case "$dayOfMonth":
        return args[0] instanceof Date ? args[0].getUTCDate() : null;
      case "$sum": {
        const a = Array.isArray(args[0]) && args.length === 1 ? args[0] : args;
        return a.reduce((s, x) => s + (num(x) || 0), 0);
      }
      case "$avg": {
        const a = (Array.isArray(args[0]) && args.length === 1 ? args[0] : args).filter((x) => typeof x === "number");
        return a.length ? a.reduce((s, x) => s + x, 0) / a.length : null;
      }
      case "$max": {
        const a = (Array.isArray(args[0]) && args.length === 1 ? args[0] : args).filter((x) => x != null);
        return a.length ? a.reduce((m, x) => nqCmp(x, m) > 0 ? x : m) : null;
      }
      case "$min": {
        const a = (Array.isArray(args[0]) && args.length === 1 ? args[0] : args).filter((x) => x != null);
        return a.length ? a.reduce((m, x) => nqCmp(x, m) < 0 ? x : m) : null;
      }
      case "$filter": {
        const a = nqExpr(raw.input, doc, vars);
        if (!Array.isArray(a)) return null;
        const as = raw.as || "this";
        return a.filter((x) => nqTruthy(nqExpr(raw.cond, doc, { ...vars || {}, [as]: x })));
      }
      case "$map": {
        const a = nqExpr(raw.input, doc, vars);
        if (!Array.isArray(a)) return null;
        const as = raw.as || "this";
        return a.map((x) => nqExpr(raw.in, doc, { ...vars || {}, [as]: x }));
      }
      default:
        throw new Error("Unsupported expression " + op);
    }
  }
  const o = {};
  for (const k of ks) {
    o[k] = nqExpr(e[k], doc, vars);
  }
  return o;
}
function nqExpandPath(doc, path, filters) {
  const parts = path.split(".");
  const out = [];
  const walk = (cur, i, acc) => {
    if (i === parts.length) {
      out.push(acc.join("."));
      return;
    }
    const p = parts[i], m = p.match(/^\$\[(\w*)\]$/);
    if (!m) {
      walk(cur && typeof cur === "object" ? cur[p] : void 0, i + 1, [...acc, p]);
      return;
    }
    if (!Array.isArray(cur)) throw new NqError("BadValue", `The path '${acc.join(".")}' must exist in the document in order to apply array updates.`);
    cur.forEach((el, j) => {
      if (m[1]) {
        const f = filters && filters.find((x) => Object.keys(x).some((k) => k === m[1] || k.startsWith(m[1] + ".")));
        if (!f) throw new NqError("BadValue", `No array filter found for identifier '${m[1]}' in path '${path}'`);
        const ok = Object.entries(f).every(([k, c]) => k === m[1] ? nqFieldMatch({ x: el }, "x", c) : el && typeof el === "object" && nqFieldMatch(el, k.slice(m[1].length + 1), c));
        if (!ok) return;
      }
      walk(el, i + 1, [...acc, String(j)]);
    });
  };
  walk(doc, 0, []);
  return out;
}
function nqApplyUpdate(doc, upd, inserting, arrayFilters) {
  const ops = Object.keys(upd);
  if (!ops.length || ops.some((k) => k[0] !== "$")) {
    if (ops.some((k) => k[0] === "$")) throw new Error("An update mixes operators and plain fields");
    const out = nqClone(upd);
    out._id = doc._id;
    return out;
  }
  const d = nqClone(doc);
  for (const [op, spec] of Object.entries(upd)) {
    for (const [rawPath, arg] of Object.entries(spec)) for (const path of rawPath.includes("$[") ? nqExpandPath(d, rawPath, arrayFilters) : [rawPath]) {
      const cur = nqGet(d, path);
      switch (op) {
        case "$set":
          nqSet(d, path, nqClone(arg));
          break;
        case "$setOnInsert":
          if (inserting) nqSet(d, path, nqClone(arg));
          break;
        case "$unset":
          nqUnset(d, path);
          break;
        case "$inc":
          if (cur !== void 0 && typeof cur !== "number") throw new Error(`Cannot apply $inc to a non-number at ${path}`);
          nqSet(d, path, (cur || 0) + arg);
          break;
        case "$mul":
          if (cur !== void 0 && typeof cur !== "number") throw new Error(`Cannot apply $mul to a non-number at ${path}`);
          nqSet(d, path, (cur || 0) * arg);
          break;
        case "$min":
          if (cur === void 0 || nqCmp(arg, cur) < 0) nqSet(d, path, arg);
          break;
        case "$max":
          if (cur === void 0 || nqCmp(arg, cur) > 0) nqSet(d, path, arg);
          break;
        case "$rename":
          if (cur !== void 0) {
            nqUnset(d, path);
            nqSet(d, arg, cur);
          }
          break;
        case "$push": {
          if (cur !== void 0 && !Array.isArray(cur)) throw new Error(`$push needs an array at ${path}`);
          const a = cur ? cur.slice() : [], add = arg && typeof arg === "object" && "$each" in arg ? arg.$each : [arg];
          a.push(...add.map(nqClone));
          let res = a;
          if (arg && typeof arg === "object" && "$slice" in arg) {
            const s = arg.$slice;
            res = s < 0 ? a.slice(s) : a.slice(0, s);
          }
          nqSet(d, path, res);
          break;
        }
        case "$addToSet": {
          if (cur !== void 0 && !Array.isArray(cur)) throw new Error(`$addToSet needs an array at ${path}`);
          const a = cur ? cur.slice() : [], add = arg && typeof arg === "object" && "$each" in arg ? arg.$each : [arg];
          for (const x of add) if (!a.some((y) => nqEq(x, y))) a.push(nqClone(x));
          nqSet(d, path, a);
          break;
        }
        case "$pull": {
          if (!Array.isArray(cur)) break;
          const isCond = arg && typeof arg === "object" && !Array.isArray(arg);
          nqSet(d, path, cur.filter((x) => isCond ? !(Object.keys(arg).every((k) => k[0] === "$") ? nqFieldMatch({ x }, "x", arg) : x && typeof x === "object" && nqMatch(x, arg)) : !nqEq(x, arg)));
          break;
        }
        case "$pop": {
          if (Array.isArray(cur)) nqSet(d, path, arg === -1 ? cur.slice(1) : cur.slice(0, -1));
          break;
        }
        default:
          throw new Error("Unsupported update operator " + op);
      }
    }
  }
  return d;
}
function nqOid(sec, n) {
  const h = (x, w) => (x >>> 0).toString(16).padStart(w, "0").slice(-w);
  return { $oid: h(sec, 8) + "6c726f6f6d" + h(n, 6) };
}
var NqCollection = class {
  constructor(name, o = {}) {
    this.name = name;
    this.docs = [];
    this.validator = o.validator || null;
    this.indexes = [{ name: "_id_", key: [["_id", 1]], unique: true }];
    this.sec = o.clock || 1765065600;
    this.n = 0;
    this.log = [];
  }
  _newId() {
    this.n += 1;
    return nqOid(this.sec + this.n, this.n);
  }
  _checkUnique(doc, skip) {
    for (const ix of this.indexes) {
      if (!ix.unique) continue;
      const k = JSON.stringify(ix.key.map(([f]) => nqGet(doc, f) ?? null));
      for (const d of this.docs) {
        if (d === skip) continue;
        if (JSON.stringify(ix.key.map(([f]) => nqGet(d, f) ?? null)) === k) throw new NqError("E11000 duplicate key error", `index ${ix.name} already has ${ix.key.map(([f]) => f + ": " + JSON.stringify(nqGet(doc, f) ?? null)).join(", ")}`);
      }
    }
  }
  _validate(doc) {
    if (!this.validator) return;
    const why = nqValidate(doc, this.validator.$jsonSchema || this.validator);
    if (why.length) throw new NqError("DocumentValidationFailure", "Document failed validation: " + why.join("; "));
  }
  insertOne(doc) {
    const d = nqClone(doc);
    this._validate(d);
    if (d._id === void 0) {
      const id = this._newId();
      const o = { _id: id };
      Object.assign(o, d);
      this._checkUnique(o);
      this.docs.push(o);
      return { acknowledged: true, insertedId: id };
    }
    this._checkUnique(d);
    this.docs.push(d);
    return { acknowledged: true, insertedId: d._id };
  }
  insertMany(docs) {
    const ids = [];
    for (const d of docs) ids.push(this.insertOne(d).insertedId);
    return { acknowledged: true, insertedIds: ids };
  }
  find(filter, o = {}) {
    const plan = this.plan(filter || {}, o.sort);
    let rows = plan.rows.filter((d) => nqMatch(d, filter || {}));
    if (o.sort) rows = nqSort(rows, o.sort);
    if (o.skip) rows = rows.slice(o.skip);
    if (o.limit) rows = rows.slice(0, o.limit);
    return rows.map((d) => nqProject(d, o.projection));
  }
  findOne(filter, o = {}) {
    return this.find(filter, { ...o, limit: 1 })[0] || null;
  }
  countDocuments(filter) {
    return this.docs.filter((d) => nqMatch(d, filter || {})).length;
  }
  updateOne(filter, upd, o = {}) {
    return this._update(filter, upd, o, true);
  }
  updateMany(filter, upd, o = {}) {
    return this._update(filter, upd, o, false);
  }
  replaceOne(filter, doc, o = {}) {
    if (Object.keys(doc).some((k) => k[0] === "$")) throw new Error("replaceOne takes a whole document, not operators");
    return this._update(filter, doc, o, true);
  }
  _update(filter, upd, o, one) {
    let matched = 0, modified = 0, upsertedId = null;
    for (let i = 0; i < this.docs.length; i++) {
      const d = this.docs[i];
      if (!nqMatch(d, filter)) continue;
      matched++;
      const nd = nqApplyUpdate(d, upd, false, o.arrayFilters);
      this._validate(nd);
      if (!nqEq(nd, d)) {
        this._checkUnique(nd, d);
        this.docs[i] = nd;
        modified++;
      }
      if (one) break;
    }
    if (!matched && o.upsert) {
      const base = {};
      for (const [k, v] of Object.entries(filter || {})) if (k[0] !== "$" && !(v && typeof v === "object" && Object.keys(v).some((x) => x[0] === "$"))) nqSet(base, k, nqClone(v));
      const nd = nqApplyUpdate(base, upd, true);
      if (nd._id === void 0) {
        const id = this._newId();
        const z = { _id: id };
        Object.assign(z, nd);
        this._checkUnique(z);
        this.docs.push(z);
        upsertedId = id;
      } else {
        this._checkUnique(nd);
        this.docs.push(nd);
        upsertedId = nd._id;
      }
    }
    return { acknowledged: true, matchedCount: matched, modifiedCount: modified, upsertedId };
  }
  deleteOne(filter) {
    const i = this.docs.findIndex((d) => nqMatch(d, filter));
    if (i < 0) return { acknowledged: true, deletedCount: 0 };
    this.docs.splice(i, 1);
    return { acknowledged: true, deletedCount: 1 };
  }
  deleteMany(filter) {
    const n = this.docs.length;
    this.docs = this.docs.filter((d) => !nqMatch(d, filter));
    return { acknowledged: true, deletedCount: n - this.docs.length };
  }
  createIndex(key, o = {}) {
    const k = Object.entries(key);
    const name = o.name || k.map(([f, d]) => f + "_" + d).join("_");
    if (this.indexes.some((x) => x.name === name)) return name;
    const ix = { name, key: k, unique: !!o.unique };
    if (ix.unique) {
      const seen = /* @__PURE__ */ new Set();
      for (const d of this.docs) {
        const s = JSON.stringify(k.map(([f]) => nqGet(d, f) ?? null));
        if (seen.has(s)) throw new NqError("E11000 duplicate key error", `cannot build unique index ${name}: two documents share ${s}`);
        seen.add(s);
      }
    }
    this.indexes.push(ix);
    return name;
  }
  dropIndex(name) {
    if (name === "_id_") throw new Error("cannot drop the _id index");
    this.indexes = this.indexes.filter((x) => x.name !== name);
  }
  /* index entries: one per (document, key tuple). An array value makes the index multikey: one entry per element. */
  entries(ix) {
    const out = [];
    this.docs.forEach((d, pos) => {
      let tuples = [[]];
      for (const [f] of ix.key) {
        const v = nqGet(d, f), vals = Array.isArray(v) ? v.length ? v : [void 0] : [v];
        const nt = [];
        for (const t of tuples) for (const x of vals) nt.push([...t, x === void 0 ? null : x]);
        tuples = nt;
      }
      const seen = /* @__PURE__ */ new Set();
      for (const t of tuples) {
        const s = JSON.stringify(t);
        if (seen.has(s)) continue;
        seen.add(s);
        out.push({ k: t, pos });
      }
    });
    out.sort((a, b) => {
      for (let i = 0; i < ix.key.length; i++) {
        const c = nqCmp(a.k[i], b.k[i]) * ix.key[i][1];
        if (c) return c;
      }
      return a.pos - b.pos;
    });
    return out;
  }
  /* choose how to read: which index (if any), and count what that costs */
  plan(filter, sort) {
    const preds = nqPreds(filter);
    let best = null;
    for (const ix2 of this.indexes) {
      let eq = 0, range = false, sortOk = false;
      for (const [f] of ix2.key) {
        const p = preds[f];
        if (p && p.eq !== void 0) {
          eq++;
          continue;
        }
        if (p && (p.lo || p.hi || p.in)) range = true;
        break;
      }
      if (sort) {
        const sk = Object.entries(sort);
        const rest = ix2.key.slice(eq);
        sortOk = sk.every(([f, d], i) => rest[i] && rest[i][0] === f && Math.abs(rest[i][1]) === 1);
      }
      const score = eq * 4 + (range ? 2 : 0) + (sortOk ? 1 : 0);
      if (score > 0 && (!best || score > best.score)) best = { ix: ix2, eq, range, score };
    }
    if (!best) {
      return { stage: "COLLSCAN", index: null, keysExamined: 0, docsExamined: this.docs.length, rows: this.docs.slice(), why: filter && Object.keys(filter).length ? "No index starts with a field this filter pins, so every document is read." : "No filter: every document is read." };
    }
    const ix = best.ix, ents = this.entries(ix), lead = ix.key.slice(0, best.eq + (best.range ? 1 : 0)).map(([f]) => f);
    const inB = (e) => lead.every((f, i) => nqBound(preds[f], e.k[i]));
    let keys = 0, first = -1, last = -1;
    for (let i = 0; i < ents.length; i++) {
      if (inB(ents[i])) {
        if (first < 0) first = i;
        last = i;
      }
    }
    const pos = [], seen = /* @__PURE__ */ new Set();
    if (first >= 0) {
      for (let i = first; i <= last; i++) {
        keys++;
        if (inB(ents[i]) && !seen.has(ents[i].pos)) {
          seen.add(ents[i].pos);
          pos.push(ents[i].pos);
        }
      }
      keys++;
    } else keys = 1;
    return {
      stage: "IXSCAN",
      index: ix.name,
      keysExamined: keys,
      docsExamined: pos.length,
      rows: pos.sort((a, b) => a - b).map((p) => this.docs[p]),
      bounds: lead,
      why: `Index ${ix.name} pins ${lead.join(", ")} so only the matching part of the index is walked.`
    };
  }
  explain(filter, o = {}) {
    const p = this.plan(filter || {}, o.sort), n = this.find(filter, o).length;
    const sorted = !!o.sort && !(p.stage === "IXSCAN" && (() => {
      const ix = this.indexes.find((x) => x.name === p.index), preds = nqPreds(filter || {});
      let eq = 0;
      for (const [f] of ix.key) {
        if (preds[f] && preds[f].eq !== void 0) eq++;
        else break;
      }
      return Object.entries(o.sort).every(([f], i) => ix.key[eq + i] && ix.key[eq + i][0] === f);
    })());
    return {
      winningPlan: p.stage === "IXSCAN" ? { stage: "FETCH", inputStage: { stage: "IXSCAN", indexName: p.index } } : { stage: "COLLSCAN" },
      inMemorySort: sorted,
      executionStats: { nReturned: n, totalKeysExamined: p.keysExamined, totalDocsExamined: p.docsExamined },
      why: p.why
    };
  }
  aggregate(pipeline, db) {
    return nqAggregate(this.docs.map(nqClone), pipeline, db).out;
  }
};
var NQ_BSONTYPE = { string: "string", int: "number", long: "number", double: "number", number: "number", decimal: "number", object: "object", array: "array", bool: "bool", date: "date", objectId: "oid", null: "null" };
function nqValidate(doc, sc, at) {
  const out = [];
  at = at || "";
  (sc.required || []).forEach((f) => {
    if (doc[f] === void 0) out.push(`${at}${f} is required`);
  });
  for (const [f, rule] of Object.entries(sc.properties || {})) {
    const v = doc[f];
    if (v === void 0) continue;
    const types = rule.bsonType ? [].concat(rule.bsonType) : null;
    if (types && !types.some((t) => NQ_BSONTYPE[t] === nqType(v) && !(t === "int" && !Number.isInteger(v)))) {
      out.push(`${at}${f} must be ${types.join(" or ")}`);
      continue;
    }
    if (rule.minimum !== void 0 && v < rule.minimum) out.push(`${at}${f} must be at least ${rule.minimum}`);
    if (rule.maximum !== void 0 && v > rule.maximum) out.push(`${at}${f} must be at most ${rule.maximum}`);
    if (rule.minLength !== void 0 && typeof v === "string" && v.length < rule.minLength) out.push(`${at}${f} must have at least ${rule.minLength} characters`);
    if (rule.enum && !rule.enum.some((x) => nqEq(x, v))) out.push(`${at}${f} must be one of ${rule.enum.join(", ")}`);
    if (nqType(v) === "object" && (rule.properties || rule.required)) out.push(...nqValidate(v, rule, at + f + "."));
  }
  if (sc.additionalProperties === false) {
    const ok = /* @__PURE__ */ new Set(["_id", ...Object.keys(sc.properties || {})]);
    Object.keys(doc).forEach((f) => {
      if (!ok.has(f)) out.push(`${at}${f} is not an allowed field`);
    });
  }
  return out;
}
var NqError = class extends Error {
  constructor(code, msg) {
    super(code + ": " + msg);
    this.code = code;
  }
};
function nqPreds(filter) {
  const out = {};
  for (const [k, v] of Object.entries(filter || {})) {
    if (k === "$and") {
      v.forEach((f) => Object.assign(out, nqPreds(f)));
      continue;
    }
    if (k[0] === "$") continue;
    if (v && typeof v === "object" && !Array.isArray(v) && !(v instanceof Date) && !(v instanceof RegExp) && !v.$oid && Object.keys(v).some((x) => x[0] === "$")) {
      const p = {};
      if ("$eq" in v) p.eq = v.$eq;
      if ("$in" in v) p.in = v.$in;
      if ("$gt" in v) p.lo = [v.$gt, false];
      if ("$gte" in v) p.lo = [v.$gte, true];
      if ("$lt" in v) p.hi = [v.$lt, false];
      if ("$lte" in v) p.hi = [v.$lte, true];
      if (Object.keys(p).length) out[k] = p;
    } else if (!(v instanceof RegExp)) out[k] = { eq: v };
  }
  return out;
}
function nqBound(p, x) {
  if (!p) return true;
  if (p.eq !== void 0) return nqEq(x, p.eq);
  if (p.in) return p.in.some((y) => nqEq(x, y));
  if (p.lo) {
    if (!nqComparable(x, p.lo[0])) return false;
    const c = nqCmp(x, p.lo[0]);
    if (c < 0 || c === 0 && !p.lo[1]) return false;
  }
  if (p.hi) {
    if (!nqComparable(x, p.hi[0])) return false;
    const c = nqCmp(x, p.hi[0]);
    if (c > 0 || c === 0 && !p.hi[1]) return false;
  }
  return true;
}
function nqSort(rows, sort) {
  const ks = Object.entries(sort);
  return rows.map((d, i) => [d, i]).sort((a, b) => {
    for (const [f, dir] of ks) {
      const va = nqSortKey(nqGet(a[0], f), dir), vb = nqSortKey(nqGet(b[0], f), dir);
      const c = nqCmp(va, vb);
      if (c) return c * dir;
    }
    return a[1] - b[1];
  }).map((x) => x[0]);
}
function nqSortKey(v, dir) {
  if (v === void 0) return null;
  if (!Array.isArray(v)) return v;
  if (!v.length) return void 0;
  return v.reduce((m, x) => nqCmp(x, m) * dir < 0 ? x : m);
}
function nqAggregate(docs, pipeline, db) {
  let cur = docs;
  const stages = [];
  for (const st of pipeline) {
    const [op] = Object.keys(st), arg = st[op], before = cur.length;
    switch (op) {
      case "$match":
        cur = cur.filter((d) => nqMatch(d, arg));
        break;
      case "$project":
        cur = cur.map((d) => nqProject(d, arg));
        break;
      case "$addFields":
      case "$set":
        cur = cur.map((d) => {
          const o = nqClone(d);
          for (const [k, e] of Object.entries(arg)) nqSet(o, k, nqExpr(e, d));
          return o;
        });
        break;
      case "$unset":
        cur = cur.map((d) => {
          const o = nqClone(d);
          (Array.isArray(arg) ? arg : [arg]).forEach((k) => nqUnset(o, k));
          return o;
        });
        break;
      case "$sort":
        cur = nqSort(cur, arg);
        break;
      case "$limit":
        cur = cur.slice(0, arg);
        break;
      case "$skip":
        cur = cur.slice(arg);
        break;
      case "$count":
        cur = cur.length ? [{ [arg]: cur.length }] : [];
        break;
      case "$unwind": {
        const o = typeof arg === "string" ? { path: arg } : arg, f = o.path.slice(1), out = [];
        for (const d of cur) {
          const v = nqGet(d, f);
          if (Array.isArray(v) && v.length) {
            v.forEach((x, i) => {
              const c = nqClone(d);
              nqSet(c, f, nqClone(x));
              if (o.includeArrayIndex) c[o.includeArrayIndex] = i;
              out.push(c);
            });
          } else if (v !== void 0 && v !== null && !Array.isArray(v)) {
            out.push(nqClone(d));
          } else if (o.preserveNullAndEmptyArrays) {
            const c = nqClone(d);
            if (Array.isArray(v)) nqUnset(c, f);
            out.push(c);
          }
        }
        cur = out;
        break;
      }
      case "$group": {
        const groups = /* @__PURE__ */ new Map(), order = [];
        for (const d of cur) {
          const id = nqExpr(arg._id, d);
          const key = JSON.stringify(nqCanon(id ?? null));
          if (!groups.has(key)) {
            groups.set(key, { id: id === void 0 ? null : id, docs: [] });
            order.push(key);
          }
          groups.get(key).docs.push(d);
        }
        cur = order.map((key) => {
          const g = groups.get(key), o = { _id: g.id };
          for (const [f, acc] of Object.entries(arg)) {
            if (f === "_id") continue;
            o[f] = nqAcc(acc, g.docs);
          }
          return o;
        });
        break;
      }
      case "$sortByCount": {
        const r = nqAggregate(cur, [{ $group: { _id: arg, count: { $sum: 1 } } }, { $sort: { count: -1 } }]).out;
        cur = r;
        break;
      }
      case "$lookup": {
        if (!db || !db[arg.from]) throw new Error(`$lookup: no collection named ${arg.from}`);
        const other = db[arg.from].docs || db[arg.from];
        cur = cur.map((d) => {
          const o = nqClone(d), v = nqGet(d, arg.localField);
          const vals = Array.isArray(v) ? v : [v ?? null];
          o[arg.as] = other.filter((x) => {
            const w = nqGet(x, arg.foreignField);
            const ws = Array.isArray(w) ? w : [w ?? null];
            return vals.some((a) => ws.some((b) => nqEq(a, b)));
          }).map(nqClone);
          return o;
        });
        break;
      }
      default:
        throw new Error("Unsupported pipeline stage " + op);
    }
    stages.push({ op, arg, in: before, out: cur.length, docs: cur.map(nqClone) });
  }
  return { out: cur, stages };
}
function nqCanon(v) {
  if (v instanceof Date) return { $date: v.toISOString() };
  if (Array.isArray(v)) return v.map(nqCanon);
  if (v && typeof v === "object") {
    const o = {};
    for (const k of Object.keys(v)) o[k] = nqCanon(v[k]);
    return o;
  }
  return v;
}
function nqAcc(acc, docs) {
  const [op] = Object.keys(acc), e = acc[op];
  const vals = docs.map((d) => nqExpr(e, d));
  switch (op) {
    case "$sum":
      return vals.reduce((s, x) => s + (typeof x === "number" ? x : 0), 0);
    case "$count":
      return docs.length;
    case "$avg": {
      const n = vals.filter((x) => typeof x === "number");
      return n.length ? n.reduce((s, x) => s + x, 0) / n.length : null;
    }
    case "$min": {
      const n = vals.filter((x) => x != null);
      return n.length ? n.reduce((m, x) => nqCmp(x, m) < 0 ? x : m) : null;
    }
    case "$max": {
      const n = vals.filter((x) => x != null);
      return n.length ? n.reduce((m, x) => nqCmp(x, m) > 0 ? x : m) : null;
    }
    case "$push":
      return vals.filter((x) => x !== void 0);
    case "$addToSet": {
      const out = [];
      for (const x of vals) if (x !== void 0 && !out.some((y) => nqEq(x, y))) out.push(x);
      return out;
    }
    case "$first":
      return vals[0] ?? null;
    case "$last":
      return vals[vals.length - 1] ?? null;
    default:
      throw new Error("Unsupported accumulator " + op);
  }
}
function nqUtf8(s) {
  return typeof TextEncoder !== "undefined" ? [...new TextEncoder().encode(s)] : [...Buffer.from(s, "utf8")];
}
function nqBson(doc) {
  const out = [];
  const i32 = (n) => [n & 255, n >> 8 & 255, n >> 16 & 255, n >>> 24 & 255];
  const i64 = (n) => {
    const lo = Number(BigInt.asUintN(32, BigInt(n))), hi = Number(BigInt.asUintN(32, BigInt(n) >> 32n));
    return [...i32(lo), ...i32(hi)];
  };
  const f64 = (x) => {
    const b = new DataView(new ArrayBuffer(8));
    b.setFloat64(0, x, true);
    return [...new Uint8Array(b.buffer)];
  };
  const cstr = (s) => [...nqUtf8(s), 0];
  const enc = (d, parts2) => {
    const body = [];
    for (const [k, v] of Object.entries(d)) {
      if (v === void 0) continue;
      let t, b;
      if (v === null) {
        t = 10;
        b = [];
      } else if (typeof v === "boolean") {
        t = 8;
        b = [v ? 1 : 0];
      } else if (typeof v === "number") {
        if (Number.isInteger(v) && v >= -2147483648 && v <= 2147483647) {
          t = 16;
          b = i32(v);
        } else if (Number.isInteger(v) && Math.abs(v) <= Number.MAX_SAFE_INTEGER) {
          t = 18;
          b = i64(v);
        } else {
          t = 1;
          b = f64(v);
        }
      } else if (typeof v === "string") {
        const s = nqUtf8(v);
        t = 2;
        b = [...i32(s.length + 1), ...s, 0];
      } else if (v instanceof Date) {
        t = 9;
        b = i64(v.getTime());
      } else if (v && v.$oid) {
        t = 7;
        b = v.$oid.match(/../g).map((h) => parseInt(h, 16));
      } else if (Array.isArray(v)) {
        t = 4;
        const o = {};
        v.forEach((x, i) => o[i] = x);
        b = enc(o, null);
      } else {
        t = 3;
        b = enc(v, null);
      }
      const el = [t, ...cstr(k), ...b];
      if (parts2) parts2.push({ field: k, type: t, bytes: el });
      body.push(...el);
    }
    const total = 4 + body.length + 1;
    return [...i32(total), ...body, 0];
  };
  const parts = [];
  const bytes = enc(doc, parts);
  return { bytes, parts, size: bytes.length };
}
var NQ_BSON_TYPE = { 1: "double", 2: "string", 3: "embedded document", 4: "array", 7: "ObjectId", 8: "boolean", 9: "UTC datetime", 10: "null", 16: "int32", 18: "int64" };
function nqParse(src) {
  let i = 0;
  const s = String(src);
  const ws = () => {
    while (i < s.length) {
      if (/\s/.test(s[i])) i++;
      else if (s[i] === "/" && s[i + 1] === "/") {
        while (i < s.length && s[i] !== "\n") i++;
      } else break;
    }
  };
  const err = (m) => {
    throw new NqError("Syntax", m + " at character " + (i + 1));
  };
  const val = () => {
    ws();
    const c = s[i];
    if (c === "{") {
      i++;
      const o = {};
      ws();
      if (s[i] === "}") {
        i++;
        return o;
      }
      for (; ; ) {
        ws();
        let k;
        if (s[i] === '"' || s[i] === "'") k = str();
        else {
          const m2 = s.slice(i).match(/^[$A-Za-z_][\w$.]*/);
          if (!m2) err("Expected a field name");
          k = m2[0];
          i += k.length;
        }
        ws();
        if (s[i] !== ":") err(`Expected ":" after ${k}`);
        i++;
        o[k] = val();
        ws();
        if (s[i] === ",") {
          i++;
          ws();
          if (s[i] === "}") {
            i++;
            return o;
          }
          continue;
        }
        if (s[i] === "}") {
          i++;
          return o;
        }
        err('Expected "," or "}"');
      }
    }
    if (c === "[") {
      i++;
      const a = [];
      ws();
      if (s[i] === "]") {
        i++;
        return a;
      }
      for (; ; ) {
        a.push(val());
        ws();
        if (s[i] === ",") {
          i++;
          ws();
          if (s[i] === "]") {
            i++;
            return a;
          }
          continue;
        }
        if (s[i] === "]") {
          i++;
          return a;
        }
        err('Expected "," or "]"');
      }
    }
    if (c === '"' || c === "'") return str();
    if (c === "/") {
      const m2 = s.slice(i).match(/^\/((?:\\.|[^\/\\])+)\/([gimsuy]*)/);
      if (!m2) err("Bad regular expression");
      i += m2[0].length;
      return new RegExp(m2[1], m2[2]);
    }
    let m;
    if (m = s.slice(i).match(/^-?(\d+\.?\d*|\.\d+)([eE][-+]?\d+)?/)) {
      i += m[0].length;
      return +m[0];
    }
    if (m = s.slice(i).match(/^(true|false|null)\b/)) {
      i += m[0].length;
      return m[1] === "null" ? null : m[1] === "true";
    }
    if (m = s.slice(i).match(/^(?:new\s+)?(ISODate|Date)\(\s*(["'])([^"']*)\2\s*\)/)) {
      i += m[0].length;
      const d = new Date(m[3]);
      if (isNaN(d)) err("Bad date");
      return d;
    }
    if (m = s.slice(i).match(/^ObjectId\(\s*(["'])([0-9a-fA-F]{24})\1\s*\)/)) {
      i += m[0].length;
      return { $oid: m[2].toLowerCase() };
    }
    if (m = s.slice(i).match(/^(NumberInt|NumberLong|NumberDecimal|Int32|Long)\(\s*["']?(-?[\d.]+)["']?\s*\)/)) {
      i += m[0].length;
      return +m[2];
    }
    err("Unexpected " + (c ? `"${c}"` : "end of input"));
  };
  const str = () => {
    const q = s[i++];
    let o = "";
    while (i < s.length && s[i] !== q) {
      if (s[i] === "\\") {
        const n = s[i + 1];
        o += n === "n" ? "\n" : n === "t" ? "	" : n;
        i += 2;
      } else o += s[i++];
    }
    if (s[i] !== q) err("Unclosed string");
    i++;
    return o;
  };
  const v = val();
  ws();
  if (i < s.length) err("Unexpected text after the value");
  return v;
}
function nqShow(v, ind, d) {
  ind = ind == null ? 2 : ind;
  d = d || 0;
  const pad = (n) => " ".repeat(n * ind);
  if (v === void 0) return "undefined";
  if (v === null) return "null";
  if (v instanceof Date) return `ISODate("${v.toISOString()}")`;
  if (v instanceof RegExp) return String(v);
  if (v && v.$oid) return `ObjectId("${v.$oid}")`;
  if (typeof v === "string") return `'${v.replace(/\\/g, "\\\\").replace(/'/g, "\\'")}'`;
  if (typeof v !== "object") return String(v);
  if (Array.isArray(v)) {
    if (!v.length) return "[]";
    const flat = v.every((x) => x === null || typeof x !== "object");
    if (flat && ind) {
      const one2 = "[ " + v.map((x) => nqShow(x, ind, d + 1)).join(", ") + " ]";
      if (one2.length < 60) return one2;
    }
    return ind ? "[\n" + v.map((x) => pad(d + 1) + nqShow(x, ind, d + 1)).join(",\n") + "\n" + pad(d) + "]" : "[" + v.map((x) => nqShow(x, 0)).join(", ") + "]";
  }
  const ks = Object.keys(v);
  if (!ks.length) return "{}";
  const key = (k) => /^[A-Za-z_$][\w$]*$/.test(k) ? k : `'${k}'`;
  if (!ind) return "{ " + ks.map((k) => key(k) + ": " + nqShow(v[k], 0)).join(", ") + " }";
  const one = "{ " + ks.map((k) => key(k) + ": " + nqShow(v[k], 0)).join(", ") + " }";
  if (one.length <= 64) return one;
  return "{\n" + ks.map((k) => pad(d + 1) + key(k) + ": " + nqShow(v[k], ind, d + 1)).join(",\n") + "\n" + pad(d) + "}";
}

// src/js/40-nosql-1-redis.js
var NQ_R_OVERHEAD = 50;
var NqRedisError = class extends Error {
};
var nqRInt = (s) => {
  if (!/^-?\d+$/.test(String(s))) throw new NqRedisError("ERR value is not an integer or out of range");
  const n = Number(s);
  if (!Number.isSafeInteger(n)) throw new NqRedisError("ERR value is not an integer or out of range");
  return n;
};
var nqRFloat = (s) => {
  const t = String(s).toLowerCase();
  if (t === "+inf" || t === "inf") return Infinity;
  if (t === "-inf") return -Infinity;
  if (!/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(String(s))) throw new NqRedisError("ERR value is not a valid float");
  return Number(s);
};
function nqRScore(x) {
  if (x === Infinity) return "inf";
  if (x === -Infinity) return "-inf";
  if (Number.isInteger(x) && Math.abs(x) < 1e17) return String(x);
  let s = String(+x.toPrecision(17));
  if (/e/.test(s)) s = x.toPrecision(17).replace(/\.?0+e/, "e");
  return s;
}
function nqGlob(p) {
  return new RegExp("^" + String(p).replace(/[.+^${}()|\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".") + "$");
}
var NqRedis = class {
  constructor(o = {}) {
    this.db = /* @__PURE__ */ new Map();
    this.now = o.now || 0;
    this.maxmemory = o.maxmemory || 0;
    this.policy = o.policy || "noeviction";
    this.samples = o.samples || 5;
    this.sampled = o.sampled !== false;
    this.lfuLogFactor = o.lfuLogFactor ?? 10;
    this.lfuDecay = o.lfuDecay ?? 1;
    let s = o.seed || 12345;
    this.rand = () => {
      s ^= s << 13;
      s ^= s >>> 17;
      s ^= s << 5;
      return (s >>> 0) % 1e9 / 1e9;
    };
    this.stats = { hits: 0, misses: 0, evicted: 0, expired: 0, cmds: 0 };
    this.events = [];
    this.pool = [];
  }
  tick(ms) {
    this.now += ms;
    this.activeExpire();
  }
  /* ---------- memory (a stated approximation) ---------- */
  sizeOf(key, e) {
    const b = (x) => typeof TextEncoder !== "undefined" ? new TextEncoder().encode(String(x)).length : Buffer.byteLength(String(x));
    let n = NQ_R_OVERHEAD + b(key);
    if (e.type === "string") n += b(e.v);
    else if (e.type === "list") e.v.forEach((x) => n += b(x) + 8);
    else if (e.type === "set") e.v.forEach((x) => n += b(x) + 8);
    else if (e.type === "hash") e.v.forEach((x, k) => n += b(k) + b(x) + 16);
    else if (e.type === "zset") e.v.forEach((x, k) => n += b(k) + 24);
    return n;
  }
  used() {
    let n = 0;
    this.db.forEach((e, k) => n += this.sizeOf(k, e));
    return n;
  }
  /* ---------- expiry ---------- */
  expired(e) {
    return e.exp && e.exp <= this.now;
  }
  look(key, touch) {
    const e = this.db.get(key);
    if (!e) return null;
    if (this.expired(e)) {
      this.db.delete(key);
      this.stats.expired++;
      this.events.push({ t: "expire", key, lazy: true });
      return null;
    }
    if (touch !== false) this.touch(e);
    return e;
  }
  touch(e) {
    e.lru = this.now;
    const mins = Math.floor(this.now / 6e4), el = mins - (e.ldt || 0);
    if (this.lfuDecay && el > 0) {
      const periods = Math.floor(el / this.lfuDecay);
      e.lfu = Math.max(0, e.lfu - periods);
    }
    if (e.lfu < 255) {
      const base = Math.max(0, e.lfu - 5), p = 1 / (base * this.lfuLogFactor + 1);
      if (this.rand() < p) e.lfu++;
    }
    e.ldt = mins;
  }
  activeExpire() {
    for (let round = 0; round < 16; round++) {
      const vol = [...this.db.entries()].filter(([, e]) => e.exp);
      if (!vol.length) return;
      const pick = [];
      for (let i = 0; i < Math.min(20, vol.length); i++) pick.push(vol[Math.floor(this.rand() * vol.length)]);
      let gone = 0;
      const seen = /* @__PURE__ */ new Set();
      for (const [k, e] of pick) {
        if (seen.has(k)) continue;
        seen.add(k);
        if (this.expired(e) && this.db.get(k) === e) {
          this.db.delete(k);
          this.stats.expired++;
          gone++;
          this.events.push({ t: "expire", key: k });
        }
      }
      if (gone <= seen.size / 4) return;
    }
  }
  setEntry(key, type, v, keepExp) {
    const old = this.db.get(key);
    const e = { type, v, exp: keepExp && old ? old.exp : 0, lru: this.now, lfu: old ? old.lfu : 5, ldt: Math.floor(this.now / 6e4) };
    this.db.set(key, e);
    return e;
  }
  need(key, type) {
    const e = this.look(key);
    if (e && e.type !== type) throw new NqRedisError("WRONGTYPE Operation against a key holding the wrong kind of value");
    return e;
  }
  /* ---------- eviction ---------- */
  evictIfNeeded() {
    if (!this.maxmemory) return true;
    while (this.used() > this.maxmemory) {
      if (this.policy === "noeviction") return false;
      const victim = this.chooseVictim();
      if (victim == null) return false;
      this.db.delete(victim);
      this.stats.evicted++;
      this.events.push({ t: "evict", key: victim, policy: this.policy });
    }
    return true;
  }
  chooseVictim() {
    const vol = this.policy.startsWith("volatile");
    let keys = [...this.db.keys()].filter((k) => !vol || this.db.get(k).exp);
    if (!keys.length) return null;
    if (this.policy.endsWith("random")) return keys[Math.floor(this.rand() * keys.length)];
    const score = (k) => {
      const e = this.db.get(k);
      if (this.policy.endsWith("lru")) return this.now - e.lru;
      if (this.policy.endsWith("lfu")) return 255 - e.lfu;
      if (this.policy === "volatile-ttl") return -e.exp;
      return 0;
    };
    if (!this.sampled) {
      let best = keys[0];
      for (const k of keys) if (score(k) > score(best)) best = k;
      return best;
    }
    const sample = [];
    for (let i = 0; i < Math.min(this.samples, keys.length); i++) sample.push(keys[Math.floor(this.rand() * keys.length)]);
    this.pool = [.../* @__PURE__ */ new Set([...this.pool.filter((k) => this.db.has(k) && (!vol || this.db.get(k).exp)), ...sample])].sort((a, b) => score(b) - score(a)).slice(0, 16);
    this.lastSample = sample;
    return this.pool.shift();
  }
  /* ---------- commands ---------- */
  exec(argv) {
    if (typeof argv === "string") argv = nqRSplit(argv);
    if (!argv.length) throw new NqRedisError("ERR empty command");
    this.stats.cmds++;
    const cmd = argv[0].toUpperCase(), a = argv.slice(1), f = NQ_R_CMDS[cmd];
    if (!f) throw new NqRedisError(`ERR unknown command '${argv[0]}', with args beginning with: ${a.slice(0, 3).map((x) => `'${x}'`).join(" ")}${a.length ? " " : ""}`);
    if (f.arity && (f.arity > 0 ? a.length !== f.arity - 1 : a.length < -f.arity - 1)) throw new NqRedisError(`ERR wrong number of arguments for '${cmd.toLowerCase()}' command`);
    if (f.write && this.maxmemory && !this.evictIfNeeded() && f.grows) throw new NqRedisError("OOM command not allowed when used memory > 'maxmemory'.");
    const r = f.run.call(this, a, cmd);
    if (f.write) this.evictIfNeeded();
    return r;
  }
  run(line) {
    try {
      return { ok: true, v: this.exec(line) };
    } catch (e) {
      if (e instanceof NqRedisError) return { ok: false, err: e.message };
      throw e;
    }
  }
};
function nqRSplit(line) {
  const out = [];
  let i = 0;
  const s = String(line);
  while (i < s.length) {
    while (i < s.length && /\s/.test(s[i])) i++;
    if (i >= s.length) break;
    if (s[i] === '"' || s[i] === "'") {
      const q = s[i++];
      let w = "";
      while (i < s.length && s[i] !== q) {
        if (s[i] === "\\" && q === '"') {
          const n = s[i + 1];
          w += n === "n" ? "\n" : n === "t" ? "	" : n;
          i += 2;
        } else w += s[i++];
      }
      if (s[i] !== q) throw new NqRedisError("ERR unbalanced quotes in request");
      i++;
      out.push(w);
    } else {
      let w = "";
      while (i < s.length && !/\s/.test(s[i])) w += s[i++];
      out.push(w);
    }
  }
  return out;
}
function nqRShow(r, ind) {
  ind = ind || "";
  if (r === null || r === void 0) return "(nil)";
  if (typeof r === "number") return "(integer) " + r;
  if (r && r.status) return r.status;
  if (Array.isArray(r)) {
    if (!r.length) return "(empty array)";
    const w = String(r.length).length;
    return r.map((x, i) => (i ? ind : "") + String(i + 1).padStart(w) + ") " + nqRShow(x, ind + " ".repeat(w + 2))).join("\n");
  }
  return JSON.stringify(String(r));
}
var NQ_OK = { status: "OK" };
var nqRange = (len, s, e) => {
  let a = nqRInt(s), b = nqRInt(e);
  if (a < 0) a += len;
  if (b < 0) b += len;
  a = Math.max(0, a);
  b = Math.min(len - 1, b);
  return [a, b];
};
var nqZsorted = (z) => [...z.entries()].sort((x, y) => x[1] - y[1] || (x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : 0));
function nqZBound(s) {
  s = String(s);
  if (s[0] === "(") return { v: nqRFloat(s.slice(1)), open: true };
  return { v: nqRFloat(s), open: false };
}
var nqInB = (x, lo, hi) => (lo.open ? x > lo.v : x >= lo.v) && (hi.open ? x < hi.v : x <= hi.v);
var NQ_R_CMDS = {
  PING: { arity: -1, run(a) {
    return a.length ? a[0] : { status: "PONG" };
  } },
  GET: { arity: 2, run([k]) {
    const e = this.need(k, "string");
    if (e) {
      this.stats.hits++;
      this.events.push({ t: "hit", key: k });
      return e.v;
    }
    this.stats.misses++;
    this.events.push({ t: "miss", key: k });
    return null;
  } },
  SET: { arity: -3, write: true, grows: true, run([k, v, ...o]) {
    let ex = 0, nx = false, xx = false, keep = false, get = false;
    for (let i = 0; i < o.length; i++) {
      const w = o[i].toUpperCase();
      if (w === "EX" || w === "PX" || w === "EXAT" || w === "PXAT") {
        if (ex || keep || i + 1 >= o.length) throw new NqRedisError("ERR syntax error");
        const n = nqRInt(o[++i]);
        if (n <= 0) throw new NqRedisError("ERR invalid expire time in 'set' command");
        ex = w === "EX" ? this.now + n * 1e3 : w === "PX" ? this.now + n : w === "EXAT" ? n * 1e3 : n;
      } else if (w === "NX") {
        if (xx) throw new NqRedisError("ERR syntax error");
        nx = true;
      } else if (w === "XX") {
        if (nx) throw new NqRedisError("ERR syntax error");
        xx = true;
      } else if (w === "KEEPTTL") {
        if (ex) throw new NqRedisError("ERR syntax error");
        keep = true;
      } else if (w === "GET") get = true;
      else throw new NqRedisError("ERR syntax error");
    }
    const old = this.look(k, false);
    if (get && old && old.type !== "string") throw new NqRedisError("WRONGTYPE Operation against a key holding the wrong kind of value");
    const prev = get ? old ? old.v : null : void 0;
    if (nx && old || xx && !old) return get ? prev : null;
    const e = this.setEntry(k, "string", String(v), keep);
    if (ex) e.exp = ex;
    this.events.push({ t: "write", key: k });
    return get ? prev : NQ_OK;
  } },
  SETNX: { arity: 3, write: true, grows: true, run([k, v]) {
    if (this.look(k, false)) return 0;
    this.setEntry(k, "string", String(v));
    this.events.push({ t: "write", key: k });
    return 1;
  } },
  SETEX: { arity: 4, write: true, grows: true, run([k, s, v]) {
    const n = nqRInt(s);
    if (n <= 0) throw new NqRedisError("ERR invalid expire time in 'setex' command");
    const e = this.setEntry(k, "string", String(v));
    e.exp = this.now + n * 1e3;
    this.events.push({ t: "write", key: k });
    return NQ_OK;
  } },
  MSET: { arity: -3, write: true, grows: true, run(a) {
    if (a.length % 2) throw new NqRedisError("ERR wrong number of arguments for 'mset' command");
    for (let i = 0; i < a.length; i += 2) {
      this.setEntry(a[i], "string", String(a[i + 1]));
      this.events.push({ t: "write", key: a[i] });
    }
    return NQ_OK;
  } },
  MGET: { arity: -2, run(a) {
    return a.map((k) => {
      const e = this.look(k);
      if (e && e.type === "string") {
        this.stats.hits++;
        return e.v;
      }
      this.stats.misses++;
      return null;
    });
  } },
  GETDEL: { arity: 2, write: true, run([k]) {
    const e = this.need(k, "string");
    if (!e) return null;
    this.db.delete(k);
    return e.v;
  } },
  APPEND: { arity: 3, write: true, grows: true, run([k, v]) {
    const e = this.need(k, "string");
    if (e) {
      e.v += v;
      return e.v.length;
    }
    this.setEntry(k, "string", String(v));
    return String(v).length;
  } },
  STRLEN: { arity: 2, run([k]) {
    const e = this.need(k, "string");
    return e ? new TextEncoder().encode(e.v).length : 0;
  } },
  INCR: { arity: 2, write: true, grows: true, run([k]) {
    return NQ_R_CMDS.INCRBY.run.call(this, [k, "1"]);
  } },
  DECR: { arity: 2, write: true, grows: true, run([k]) {
    return NQ_R_CMDS.INCRBY.run.call(this, [k, "-1"]);
  } },
  DECRBY: { arity: 3, write: true, grows: true, run([k, n]) {
    return NQ_R_CMDS.INCRBY.run.call(this, [k, String(-nqRInt(n))]);
  } },
  INCRBY: { arity: 3, write: true, grows: true, run([k, n]) {
    const d = nqRInt(n), e = this.need(k, "string");
    const cur = e ? nqRInt(e.v) : 0;
    const v = cur + d;
    if (!Number.isSafeInteger(v)) throw new NqRedisError("ERR increment or decrement would overflow");
    if (e) {
      e.v = String(v);
    } else this.setEntry(k, "string", String(v));
    this.events.push({ t: "write", key: k });
    return v;
  } },
  DEL: { arity: -2, write: true, run(a) {
    let n = 0;
    for (const k of a) {
      if (this.look(k, false)) {
        this.db.delete(k);
        n++;
        this.events.push({ t: "del", key: k });
      }
    }
    return n;
  } },
  UNLINK: { arity: -2, write: true, run(a) {
    return NQ_R_CMDS.DEL.run.call(this, a);
  } },
  EXISTS: { arity: -2, run(a) {
    return a.filter((k) => this.look(k, false)).length;
  } },
  TYPE: { arity: 2, run([k]) {
    const e = this.look(k, false);
    return { status: e ? e.type : "none" };
  } },
  KEYS: { arity: 2, run([p]) {
    const re = nqGlob(p);
    return [...this.db.keys()].filter((k) => this.look(k, false) && re.test(k));
  } },
  DBSIZE: { arity: 1, run() {
    return [...this.db.keys()].filter((k) => this.look(k, false)).length;
  } },
  FLUSHALL: { arity: -1, write: true, run() {
    this.db.clear();
    return NQ_OK;
  } },
  EXPIRE: { arity: -3, write: true, run([k, s, ...o]) {
    return nqRSetExp.call(this, k, this.now + nqRInt(s) * 1e3, o);
  } },
  PEXPIRE: { arity: -3, write: true, run([k, s, ...o]) {
    return nqRSetExp.call(this, k, this.now + nqRInt(s), o);
  } },
  EXPIREAT: { arity: -3, write: true, run([k, s, ...o]) {
    return nqRSetExp.call(this, k, nqRInt(s) * 1e3, o);
  } },
  TTL: { arity: 2, run([k]) {
    const e = this.look(k, false);
    if (!e) return -2;
    if (!e.exp) return -1;
    return Math.round((e.exp - this.now) / 1e3);
  } },
  PTTL: { arity: 2, run([k]) {
    const e = this.look(k, false);
    if (!e) return -2;
    if (!e.exp) return -1;
    return e.exp - this.now;
  } },
  PERSIST: { arity: 2, write: true, run([k]) {
    const e = this.look(k, false);
    if (!e || !e.exp) return 0;
    e.exp = 0;
    return 1;
  } },
  /* lists */
  LPUSH: { arity: -3, write: true, grows: true, run([k, ...v]) {
    let e = this.need(k, "list");
    if (!e) e = this.setEntry(k, "list", []);
    v.forEach((x) => e.v.unshift(String(x)));
    this.events.push({ t: "write", key: k });
    return e.v.length;
  } },
  RPUSH: { arity: -3, write: true, grows: true, run([k, ...v]) {
    let e = this.need(k, "list");
    if (!e) e = this.setEntry(k, "list", []);
    v.forEach((x) => e.v.push(String(x)));
    this.events.push({ t: "write", key: k });
    return e.v.length;
  } },
  LPOP: { arity: -2, write: true, run([k, c]) {
    return nqRPop.call(this, k, c, true);
  } },
  RPOP: { arity: -2, write: true, run([k, c]) {
    return nqRPop.call(this, k, c, false);
  } },
  LLEN: { arity: 2, run([k]) {
    const e = this.need(k, "list");
    return e ? e.v.length : 0;
  } },
  LRANGE: { arity: 4, run([k, s, t]) {
    const e = this.need(k, "list");
    if (!e) return [];
    const [a, b] = nqRange(e.v.length, s, t);
    return a > b ? [] : e.v.slice(a, b + 1);
  } },
  LINDEX: { arity: 3, run([k, i]) {
    const e = this.need(k, "list");
    if (!e) return null;
    let n = nqRInt(i);
    if (n < 0) n += e.v.length;
    return e.v[n] ?? null;
  } },
  LTRIM: { arity: 4, write: true, run([k, s, t]) {
    const e = this.need(k, "list");
    if (!e) return NQ_OK;
    const [a, b] = nqRange(e.v.length, s, t);
    e.v = a > b ? [] : e.v.slice(a, b + 1);
    if (!e.v.length) this.db.delete(k);
    return NQ_OK;
  } },
  /* sets */
  SADD: { arity: -3, write: true, grows: true, run([k, ...m]) {
    let e = this.need(k, "set");
    if (!e) e = this.setEntry(k, "set", /* @__PURE__ */ new Set());
    let n = 0;
    m.forEach((x) => {
      if (!e.v.has(x)) {
        e.v.add(String(x));
        n++;
      }
    });
    this.events.push({ t: "write", key: k });
    return n;
  } },
  SREM: { arity: -3, write: true, run([k, ...m]) {
    const e = this.need(k, "set");
    if (!e) return 0;
    let n = 0;
    m.forEach((x) => {
      if (e.v.delete(x)) n++;
    });
    if (!e.v.size) this.db.delete(k);
    return n;
  } },
  SMEMBERS: { arity: 2, run([k]) {
    const e = this.need(k, "set");
    return e ? [...e.v] : [];
  } },
  SISMEMBER: { arity: 3, run([k, m]) {
    const e = this.need(k, "set");
    return e && e.v.has(m) ? 1 : 0;
  } },
  SCARD: { arity: 2, run([k]) {
    const e = this.need(k, "set");
    return e ? e.v.size : 0;
  } },
  SINTER: { arity: -2, run(ks) {
    const sets = ks.map((k) => {
      const e = this.need(k, "set");
      return e ? e.v : /* @__PURE__ */ new Set();
    });
    return [...sets[0]].filter((x) => sets.every((s) => s.has(x)));
  } },
  SUNION: { arity: -2, run(ks) {
    const o = /* @__PURE__ */ new Set();
    ks.forEach((k) => {
      const e = this.need(k, "set");
      if (e) e.v.forEach((x) => o.add(x));
    });
    return [...o];
  } },
  SDIFF: { arity: -2, run(ks) {
    const sets = ks.map((k) => {
      const e = this.need(k, "set");
      return e ? e.v : /* @__PURE__ */ new Set();
    });
    return [...sets[0]].filter((x) => sets.slice(1).every((s) => !s.has(x)));
  } },
  /* hashes */
  HSET: { arity: -4, write: true, grows: true, run([k, ...fv]) {
    if (fv.length % 2) throw new NqRedisError("ERR wrong number of arguments for 'hset' command");
    let e = this.need(k, "hash");
    if (!e) e = this.setEntry(k, "hash", /* @__PURE__ */ new Map());
    let n = 0;
    for (let i = 0; i < fv.length; i += 2) {
      if (!e.v.has(fv[i])) n++;
      e.v.set(fv[i], String(fv[i + 1]));
    }
    this.events.push({ t: "write", key: k });
    return n;
  } },
  HGET: { arity: 3, run([k, f]) {
    const e = this.need(k, "hash");
    const v = e ? e.v.get(f) : void 0;
    if (v !== void 0) {
      this.stats.hits++;
      return v;
    }
    this.stats.misses++;
    return null;
  } },
  HMGET: { arity: -3, run([k, ...fs]) {
    const e = this.need(k, "hash");
    return fs.map((f) => e && e.v.has(f) ? e.v.get(f) : null);
  } },
  HGETALL: { arity: 2, run([k]) {
    const e = this.need(k, "hash");
    if (!e) return [];
    const o = [];
    e.v.forEach((v, f) => o.push(f, v));
    return o;
  } },
  HDEL: { arity: -3, write: true, run([k, ...fs]) {
    const e = this.need(k, "hash");
    if (!e) return 0;
    let n = 0;
    fs.forEach((f) => {
      if (e.v.delete(f)) n++;
    });
    if (!e.v.size) this.db.delete(k);
    return n;
  } },
  HEXISTS: { arity: 3, run([k, f]) {
    const e = this.need(k, "hash");
    return e && e.v.has(f) ? 1 : 0;
  } },
  HLEN: { arity: 2, run([k]) {
    const e = this.need(k, "hash");
    return e ? e.v.size : 0;
  } },
  HKEYS: { arity: 2, run([k]) {
    const e = this.need(k, "hash");
    return e ? [...e.v.keys()] : [];
  } },
  HVALS: { arity: 2, run([k]) {
    const e = this.need(k, "hash");
    return e ? [...e.v.values()] : [];
  } },
  HINCRBY: { arity: 4, write: true, grows: true, run([k, f, n]) {
    const d = nqRInt(n);
    let e = this.need(k, "hash");
    if (!e) e = this.setEntry(k, "hash", /* @__PURE__ */ new Map());
    const cur = e.v.has(f) ? e.v.get(f) : "0";
    if (!/^-?\d+$/.test(cur)) throw new NqRedisError("ERR hash value is not an integer");
    const v = Number(cur) + d;
    e.v.set(f, String(v));
    return v;
  } },
  /* sorted sets */
  ZADD: { arity: -4, write: true, grows: true, run([k, ...a]) {
    let nx = false, xx = false, gt = false, lt = false, ch = false, incr = false;
    let i = 0;
    for (; i < a.length; i++) {
      const w = a[i].toUpperCase();
      if (w === "NX") nx = true;
      else if (w === "XX") xx = true;
      else if (w === "GT") gt = true;
      else if (w === "LT") lt = true;
      else if (w === "CH") ch = true;
      else if (w === "INCR") incr = true;
      else break;
    }
    const sm = a.slice(i);
    if (!sm.length || sm.length % 2) throw new NqRedisError("ERR syntax error");
    if (nx && xx) throw new NqRedisError("ERR XX and NX options at the same time are not compatible");
    if (gt && lt || nx && (gt || lt)) throw new NqRedisError("ERR GT, LT, and/or NX options at the same time are not compatible");
    if (incr && sm.length > 2) throw new NqRedisError("ERR INCR option supports a single increment-element pair");
    const pairs = [];
    for (let j = 0; j < sm.length; j += 2) pairs.push([nqRFloat(sm[j]), String(sm[j + 1])]);
    let e = this.need(k, "zset");
    let added = 0, changed = 0, last = null;
    for (const [s, m] of pairs) {
      const has = e && e.v.has(m);
      if (nx && has || xx && !has) {
        last = null;
        continue;
      }
      const nv = incr ? (has ? e.v.get(m) : 0) + s : s;
      if (has && (gt && !(nv > e.v.get(m)) || lt && !(nv < e.v.get(m)))) {
        last = null;
        continue;
      }
      if (!e) e = this.setEntry(k, "zset", /* @__PURE__ */ new Map());
      if (!has) {
        added++;
        changed++;
      } else if (e.v.get(m) !== nv) changed++;
      e.v.set(m, nv);
      last = nv;
    }
    this.events.push({ t: "write", key: k });
    if (incr) return last === null ? null : nqRScore(last);
    return ch ? changed : added;
  } },
  ZINCRBY: { arity: 4, write: true, grows: true, run([k, d, m]) {
    let e = this.need(k, "zset");
    if (!e) e = this.setEntry(k, "zset", /* @__PURE__ */ new Map());
    const v = (e.v.get(m) || 0) + nqRFloat(d);
    e.v.set(m, v);
    this.events.push({ t: "write", key: k });
    return nqRScore(v);
  } },
  ZSCORE: { arity: 3, run([k, m]) {
    const e = this.need(k, "zset");
    return e && e.v.has(m) ? nqRScore(e.v.get(m)) : null;
  } },
  ZCARD: { arity: 2, run([k]) {
    const e = this.need(k, "zset");
    return e ? e.v.size : 0;
  } },
  ZREM: { arity: -3, write: true, run([k, ...ms]) {
    const e = this.need(k, "zset");
    if (!e) return 0;
    let n = 0;
    ms.forEach((m) => {
      if (e.v.delete(m)) n++;
    });
    if (!e.v.size) this.db.delete(k);
    return n;
  } },
  ZRANK: { arity: 3, run([k, m]) {
    const e = this.need(k, "zset");
    if (!e || !e.v.has(m)) return null;
    return nqZsorted(e.v).findIndex((x) => x[0] === m);
  } },
  ZREVRANK: { arity: 3, run([k, m]) {
    const e = this.need(k, "zset");
    if (!e || !e.v.has(m)) return null;
    const s = nqZsorted(e.v);
    return s.length - 1 - s.findIndex((x) => x[0] === m);
  } },
  ZRANGE: { arity: -4, run([k, s, t, ...o]) {
    const flags = o.map((x) => x.toUpperCase());
    const ws = flags.includes("WITHSCORES"), rev = flags.includes("REV"), byscore = flags.includes("BYSCORE");
    if (flags.some((x) => !["WITHSCORES", "REV", "BYSCORE"].includes(x))) throw new NqRedisError("ERR syntax error");
    const e = this.need(k, "zset");
    if (!e) return [];
    let z = nqZsorted(e.v);
    if (rev) z = z.reverse();
    let out;
    if (byscore) {
      const lo = nqZBound(rev ? t : s), hi = nqZBound(rev ? s : t);
      out = z.filter(([, x]) => nqInB(x, lo, hi));
    } else {
      const [a, b] = nqRange(z.length, s, t);
      out = a > b ? [] : z.slice(a, b + 1);
    }
    return ws ? out.flatMap(([m, x]) => [m, nqRScore(x)]) : out.map((x) => x[0]);
  } },
  ZREVRANGE: { arity: -4, run([k, s, t, ...o]) {
    return NQ_R_CMDS.ZRANGE.run.call(this, [k, s, t, "REV", ...o]);
  } },
  ZRANGEBYSCORE: { arity: -4, run([k, s, t, ...o]) {
    const ws = o.some((x) => x.toUpperCase() === "WITHSCORES");
    const e = this.need(k, "zset");
    if (!e) return [];
    const lo = nqZBound(s), hi = nqZBound(t);
    const out = nqZsorted(e.v).filter(([, x]) => nqInB(x, lo, hi));
    return ws ? out.flatMap(([m, x]) => [m, nqRScore(x)]) : out.map((x) => x[0]);
  } },
  ZCOUNT: { arity: 4, run([k, s, t]) {
    const e = this.need(k, "zset");
    if (!e) return 0;
    const lo = nqZBound(s), hi = nqZBound(t);
    let n = 0;
    e.v.forEach((x) => {
      if (nqInB(x, lo, hi)) n++;
    });
    return n;
  } },
  ZREMRANGEBYSCORE: { arity: 4, write: true, run([k, s, t]) {
    const e = this.need(k, "zset");
    if (!e) return 0;
    const lo = nqZBound(s), hi = nqZBound(t);
    let n = 0;
    [...e.v.entries()].forEach(([m, x]) => {
      if (nqInB(x, lo, hi)) {
        e.v.delete(m);
        n++;
      }
    });
    if (!e.v.size) this.db.delete(k);
    return n;
  } }
};
function nqRSetExp(k, at, o) {
  const e = this.look(k, false);
  if (!e) return 0;
  const f = (o || []).map((x) => x.toUpperCase());
  if (f.includes("NX") && e.exp) return 0;
  if (f.includes("XX") && !e.exp) return 0;
  if (f.includes("GT") && (!e.exp || at <= e.exp)) return 0;
  if (f.includes("LT") && e.exp && at >= e.exp) return 0;
  if (at <= this.now) {
    this.db.delete(k);
    this.events.push({ t: "expire", key: k });
    return 1;
  }
  e.exp = at;
  return 1;
}
function nqRPop(k, c, left) {
  const e = this.need(k, "list");
  if (!e) return null;
  if (c === void 0) {
    const v = left ? e.v.shift() : e.v.pop();
    if (!e.v.length) this.db.delete(k);
    return v;
  }
  const n = nqRInt(c);
  if (n < 0) throw new NqRedisError("ERR value is out of range, must be positive");
  const out = [];
  for (let i = 0; i < n && e.v.length; i++) out.push(left ? e.v.shift() : e.v.pop());
  if (!e.v.length) this.db.delete(k);
  return out;
}
var NQ_CRC16 = (() => {
  const t = new Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i << 8;
    for (let j = 0; j < 8; j++) c = c & 32768 ? (c << 1 ^ 4129) & 65535 : c << 1 & 65535;
    t[i] = c;
  }
  return t;
})();
function nqCrc16(s) {
  const b = typeof TextEncoder !== "undefined" ? new TextEncoder().encode(s) : Buffer.from(s);
  let c = 0;
  for (const x of b) c = c << 8 & 65535 ^ NQ_CRC16[(c >> 8 ^ x) & 255];
  return c;
}
function nqKeySlot(key) {
  const s = key.indexOf("{");
  if (s >= 0) {
    const e = key.indexOf("}", s + 1);
    if (e > s + 1) key = key.slice(s + 1, e);
  }
  return nqCrc16(key) % 16384;
}

// src/js/40-nosql-2-dynamo.js
var NqDdbError = class extends Error {
  constructor(code, msg) {
    super(code + ": " + msg);
    this.code = code;
  }
};
var nqBytes = (s) => typeof TextEncoder !== "undefined" ? new TextEncoder().encode(String(s)).length : Buffer.byteLength(String(s));
function nqDdbNumSize(n) {
  const d = String(Math.abs(n)).replace(".", "").replace(/^0+/, "").replace(/e.*$/, "");
  return Math.ceil((d.length || 1) / 2) + 1;
}
function nqDdbValSize(v) {
  if (v === null || typeof v === "boolean") return 1;
  if (typeof v === "number") return nqDdbNumSize(v);
  if (typeof v === "string") return nqBytes(v);
  if (v instanceof Set) {
    let n = 0;
    v.forEach((x) => n += typeof x === "number" ? nqDdbNumSize(x) : nqBytes(x));
    return n;
  }
  if (Array.isArray(v)) return 3 + v.reduce((s, x) => s + 1 + nqDdbValSize(x), 0);
  if (typeof v === "object") return 3 + Object.entries(v).reduce((s, [k, x]) => s + 1 + nqBytes(k) + nqDdbValSize(x), 0);
  return 0;
}
function nqDdbSize(item) {
  return Object.entries(item).reduce((s, [k, v]) => s + nqBytes(k) + nqDdbValSize(v), 0);
}
function nqFnv(s) {
  let h = 2166136261;
  for (const b of typeof TextEncoder !== "undefined" ? new TextEncoder().encode(String(s)) : Buffer.from(String(s))) {
    h ^= b;
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}
var NQ_DDB_RESERVED = new Set("ABORT ABSOLUTE ACTION ADD AFTER AGENT AGGREGATE ALL ALLOCATE ALTER ANALYZE AND ANY ARCHIVE ARE ARRAY AS ASC ASCII ASENSITIVE ASSERTION ASYMMETRIC AT ATOMIC ATTACH ATTRIBUTE AUTH AUTHORIZATION AUTHORIZE AUTO AVG BACK BACKUP BASE BATCH BEFORE BEGIN BETWEEN BIGINT BINARY BIT BLOB BLOCK BOOLEAN BOTH BREADTH BUCKET BULK BY BYTE CALL CALLED CALLING CAPACITY CASCADE CASCADED CASE CAST CATALOG CHAR CHARACTER CHECK CLASS CLOB CLOSE CLUSTER CLUSTERED CLUSTERING CLUSTERS COALESCE COLLATE COLLATION COLLECTION COLUMN COLUMNS COMBINE COMMENT COMMIT COMPACT COMPILE COMPRESS CONDITION CONFLICT CONNECT CONNECTION CONSISTENCY CONSISTENT CONSTRAINT CONSTRAINTS CONSTRUCTOR CONSUMED CONTINUE CONVERT COPY CORRESPONDING COUNT COUNTER CREATE CROSS CUBE CURRENT CURSOR CYCLE DATA DATABASE DATE DATETIME DAY DEALLOCATE DEC DECIMAL DECLARE DEFAULT DEFERRABLE DEFERRED DEFINE DEFINED DEFINITION DELETE DELIMITED DEPTH DEREF DESC DESCRIBE DESCRIPTOR DETACH DETERMINISTIC DIAGNOSTICS DIRECTORIES DISABLE DISCONNECT DISTINCT DISTRIBUTE DO DOMAIN DOUBLE DROP DUMP DURATION DYNAMIC EACH ELEMENT ELSE ELSEIF EMPTY ENABLE END EQUAL EQUALS ERROR ESCAPE ESCAPED EVAL EVALUATE EXCEEDED EXCEPT EXCEPTION EXCEPTIONS EXCLUSIVE EXEC EXECUTE EXISTS EXIT EXPLAIN EXPLODE EXPORT EXPRESSION EXTENDED EXTERNAL EXTRACT FAIL FALSE FAMILY FETCH FIELDS FILE FILTER FILTERING FINAL FINISH FIRST FIXED FLATTERN FLOAT FOR FORCE FOREIGN FORMAT FORWARD FOUND FREE FROM FULL FUNCTION FUNCTIONS GENERAL GENERATE GET GLOB GLOBAL GO GOTO GRANT GREATER GROUP GROUPING HANDLER HASH HAVE HAVING HEAP HIDDEN HOLD HOUR IDENTIFIED IDENTITY IF IGNORE IMMEDIATE IMPORT IN INCLUDING INCLUSIVE INCREMENT INCREMENTAL INDEX INDEXED INDEXES INDICATOR INFINITE INITIALLY INLINE INNER INNTER INOUT INPUT INSENSITIVE INSERT INSTEAD INT INTEGER INTERSECT INTERVAL INTO INVALIDATE IS ISOLATION ITEM ITEMS ITERATE JOIN KEY KEYS LAG LANGUAGE LARGE LAST LATERAL LEAD LEADING LEAVE LEFT LENGTH LESS LEVEL LIKE LIMIT LIMITED LINES LIST LOAD LOCAL LOCALTIME LOCALTIMESTAMP LOCATION LOCATOR LOCK LOCKS LOG LOGED LONG LOOP LOWER MAP MATCH MATERIALIZED MAX MAXLEN MEMBER MERGE METHOD METRICS MIN MINUS MINUTE MISSING MOD MODE MODIFIES MODIFY MODULE MONTH MULTI MULTISET NAME NAMES NATIONAL NATURAL NCHAR NCLOB NEW NEXT NO NONE NOT NULL NULLIF NUMBER NUMERIC OBJECT OF OFFLINE OFFSET OLD ON ONLINE ONLY OPAQUE OPEN OPERATOR OPTION OR ORDER ORDINALITY OTHER OTHERS OUT OUTER OUTPUT OVER OVERLAPS OVERRIDE OWNER PAD PARALLEL PARAMETER PARAMETERS PARTIAL PARTITION PARTITIONED PARTITIONS PATH PERCENT PERCENTILE PERMISSION PERMISSIONS PIPE PIPELINED PLAN POOL POSITION PRECISION PREPARE PRESERVE PRIMARY PRIOR PRIVATE PRIVILEGES PROCEDURE PROCESSED PROJECT PROJECTION PROPERTY PROVISIONING PUBLIC PUT QUERY QUIT QUORUM RAISE RANDOM RANGE RANK RAW READ READS REAL REBUILD RECORD RECURSIVE REDUCE REF REFERENCE REFERENCES REFERENCING REGEXP REGION REINDEX RELATIVE RELEASE REMAINDER RENAME REPEAT REPLACE REQUEST RESET RESIGNAL RESOURCE RESPONSE RESTORE RESTRICT RESULT RETURN RETURNING RETURNS REVERSE REVOKE RIGHT ROLE ROLES ROLLBACK ROLLUP ROUTINE ROW ROWS RULE RULES SAMPLE SATISFIES SAVE SAVEPOINT SCAN SCHEMA SCOPE SCROLL SEARCH SECOND SECTION SEGMENT SEGMENTS SELECT SELF SEMI SENSITIVE SEPARATE SEQUENCE SERIALIZABLE SESSION SET SETS SHARD SHARE SHARED SHORT SHOW SIGNAL SIMILAR SIZE SKEWED SMALLINT SNAPSHOT SOME SOURCE SPACE SPACES SPARSE SPECIFIC SPECIFICTYPE SPLIT SQL SQLCODE SQLERROR SQLEXCEPTION SQLSTATE SQLWARNING START STATE STATIC STATUS STORAGE STORE STORED STREAM STRING STRUCT STYLE SUB SUBMULTISET SUBPARTITION SUBSTRING SUBTYPE SUM SUPER SYMMETRIC SYNONYM SYSTEM TABLE TABLESAMPLE TEMP TEMPORARY TERMINATED TEXT THAN THEN THROUGHPUT TIME TIMESTAMP TIMEZONE TINYINT TO TOKEN TOTAL TOUCH TRAILING TRANSACTION TRANSFORM TRANSLATE TRANSLATION TREAT TRIGGER TRIM TRUE TRUNCATE TTL TUPLE TYPE UNDER UNDO UNION UNIQUE UNIT UNKNOWN UNLOGGED UNNEST UNPROCESSED UNSIGNED UNTIL UPDATE UPPER URL USAGE USE USER USERS USING UUID VACUUM VALUE VALUED VALUES VARCHAR VARIABLE VARIANCE VARINT VARYING VIEW VIEWS VIRTUAL VOID WAIT WHEN WHENEVER WHERE WHILE WINDOW WITH WITHIN WITHOUT WORK WRAPPED WRITE YEAR ZONE".split(" "));
function nqDdbLex(src) {
  const t = [];
  let i = 0;
  const s = String(src);
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) {
      i++;
      continue;
    }
    let m = s.slice(i).match(/^(<>|<=|>=|=|<|>|\(|\)|,|\.|\[|\]|\+|-)/);
    if (m) {
      t.push({ k: "op", v: m[1] });
      i += m[1].length;
      continue;
    }
    m = s.slice(i).match(/^[#:]?[A-Za-z_][\w]*/);
    if (m) {
      const w = m[0];
      i += w.length;
      const up = w.toUpperCase();
      if (w[0] === ":") t.push({ k: "val", v: w });
      else if (w[0] === "#") t.push({ k: "name", v: w });
      else if (["AND", "OR", "NOT", "BETWEEN", "IN", "SET", "REMOVE", "ADD", "DELETE"].includes(up)) t.push({ k: "kw", v: up });
      else t.push({ k: "id", v: w });
      continue;
    }
    m = s.slice(i).match(/^\d+/);
    if (m) {
      t.push({ k: "num", v: +m[0] });
      i += m[0].length;
      continue;
    }
    throw new NqDdbError("ValidationException", `Invalid expression: unexpected "${c}"`);
  }
  return t;
}
function nqDdbReserved(w, src) {
  if (NQ_DDB_RESERVED.has(String(w).toUpperCase())) throw new NqDdbError("ValidationException", `Invalid expression "${src}": Attribute name is a reserved keyword; reserved keyword: ${w}`);
}
function nqDdbParser(src, names, values) {
  const T = nqDdbLex(src);
  let p = 0;
  const peek = (k, v) => T[p] && T[p].k === k && (v === void 0 || T[p].v === v);
  const eat = (k, v) => {
    if (!peek(k, v)) throw new NqDdbError("ValidationException", `Invalid expression "${src}": expected ${v || k} near token ${p + 1}`);
    return T[p++];
  };
  const usedNames = /* @__PURE__ */ new Set(), usedVals = /* @__PURE__ */ new Set();
  const path = () => {
    const parts = [];
    const one = () => {
      if (peek("name")) {
        const n = eat("name").v;
        if (!names || !(n in names)) throw new NqDdbError("ValidationException", `An expression attribute name used in the document path is not defined; attribute name: ${n}`);
        usedNames.add(n);
        return names[n];
      }
      const w = eat("id").v;
      nqDdbReserved(w, src);
      return w;
    };
    parts.push(one());
    for (; ; ) {
      if (peek("op", ".")) {
        p++;
        parts.push(one());
      } else if (peek("op", "[")) {
        p++;
        parts.push(eat("num").v);
        eat("op", "]");
      } else break;
    }
    return { path: parts };
  };
  const operand = () => {
    if (peek("val")) {
      const v = eat("val").v;
      if (!values || !(v in values)) throw new NqDdbError("ValidationException", `An expression attribute value used in expression is not defined; attribute value: ${v}`);
      usedVals.add(v);
      return { val: values[v], ref: v };
    }
    if (peek("id") && T[p + 1] && T[p + 1].k === "op" && T[p + 1].v === "(") {
      const f = eat("id").v;
      eat("op", "(");
      const args = [operand()];
      while (peek("op", ",")) {
        p++;
        args.push(operand());
      }
      eat("op", ")");
      return { fn: f, args };
    }
    return path();
  };
  const cond = () => or();
  const or = () => {
    let a = and();
    while (peek("kw", "OR")) {
      p++;
      a = { or: [a, and()] };
    }
    return a;
  };
  const and = () => {
    let a = not();
    while (peek("kw", "AND")) {
      p++;
      a = { and: [a, not()] };
    }
    return a;
  };
  const not = () => {
    if (peek("kw", "NOT")) {
      p++;
      return { not: not() };
    }
    return cmp();
  };
  const cmp = () => {
    if (peek("op", "(")) {
      p++;
      const c = cond();
      eat("op", ")");
      return c;
    }
    const a = operand();
    if (a.fn) return { call: a };
    if (peek("kw", "BETWEEN")) {
      p++;
      const lo = operand();
      eat("kw", "AND");
      const hi = operand();
      return { between: [a, lo, hi] };
    }
    if (peek("kw", "IN")) {
      p++;
      eat("op", "(");
      const list = [operand()];
      while (peek("op", ",")) {
        p++;
        list.push(operand());
      }
      eat("op", ")");
      return { in: [a, list] };
    }
    const op = eat("op").v;
    if (!["=", "<>", "<", "<=", ">", ">="].includes(op)) throw new NqDdbError("ValidationException", `Invalid comparison operator ${op}`);
    return { cmp: op, a, b: operand() };
  };
  return { T, get p() {
    return p;
  }, set p(x) {
    p = x;
  }, peek, eat, path, operand, cond, usedNames, usedVals, done: () => p >= T.length };
}
function nqDdbGetPath(item, parts) {
  let cur = item;
  for (const k of parts) {
    if (cur === void 0 || cur === null) return void 0;
    cur = cur instanceof Set ? void 0 : cur[k];
  }
  return cur;
}
function nqDdbVal(item, o) {
  if ("val" in o) return o.val;
  if (o.path) return nqDdbGetPath(item, o.path);
  if (o.fn === "size") {
    const v = nqDdbVal(item, o.args[0]);
    if (typeof v === "string") return nqBytes(v);
    if (Array.isArray(v)) return v.length;
    if (v instanceof Set) return v.size;
    if (v && typeof v === "object") return Object.keys(v).length;
    return void 0;
  }
  return void 0;
}
var nqDdbType = (v) => v === null ? "NULL" : typeof v === "number" ? "N" : typeof v === "string" ? "S" : typeof v === "boolean" ? "BOOL" : Array.isArray(v) ? "L" : v instanceof Set ? "SS" : "M";
function nqDdbCmp(a, b) {
  if (a === void 0 || b === void 0) return null;
  const ta = nqDdbType(a), tb = nqDdbType(b);
  if (ta !== tb) return null;
  if (ta === "N") return a < b ? -1 : a > b ? 1 : 0;
  if (ta === "S") {
    const x = new TextEncoder().encode(a), y = new TextEncoder().encode(b);
    for (let i = 0; i < Math.min(x.length, y.length); i++) {
      if (x[i] !== y[i]) return x[i] - y[i];
    }
    return x.length - y.length;
  }
  return JSON.stringify(a) === JSON.stringify(b) ? 0 : null;
}
var nqDdbEq = (a, b) => {
  if (a === void 0 || b === void 0) return false;
  if (a instanceof Set && b instanceof Set) return a.size === b.size && [...a].every((x) => b.has(x));
  return nqDdbType(a) === nqDdbType(b) && JSON.stringify(a) === JSON.stringify(b);
};
function nqDdbEval(item, c) {
  if (c.or) return nqDdbEval(item, c.or[0]) || nqDdbEval(item, c.or[1]);
  if (c.and) return nqDdbEval(item, c.and[0]) && nqDdbEval(item, c.and[1]);
  if (c.not) return !nqDdbEval(item, c.not);
  if (c.between) {
    const [a, lo, hi] = c.between.map((o) => nqDdbVal(item, o));
    const x = nqDdbCmp(a, lo), y = nqDdbCmp(a, hi);
    return x !== null && y !== null && x >= 0 && y <= 0;
  }
  if (c.in) {
    const a = nqDdbVal(item, c.in[0]);
    return c.in[1].some((o) => nqDdbEq(a, nqDdbVal(item, o)));
  }
  if (c.call) {
    const f = c.call.fn, A = c.call.args;
    if (f === "attribute_exists") return nqDdbGetPath(item, A[0].path) !== void 0;
    if (f === "attribute_not_exists") return nqDdbGetPath(item, A[0].path) === void 0;
    if (f === "begins_with") {
      const a = nqDdbVal(item, A[0]), b = nqDdbVal(item, A[1]);
      return typeof a === "string" && typeof b === "string" && a.startsWith(b);
    }
    if (f === "contains") {
      const a = nqDdbVal(item, A[0]), b = nqDdbVal(item, A[1]);
      if (typeof a === "string") return typeof b === "string" && a.includes(b);
      if (a instanceof Set) return a.has(b);
      if (Array.isArray(a)) return a.some((x) => nqDdbEq(x, b));
      return false;
    }
    if (f === "attribute_type") {
      const a = nqDdbGetPath(item, A[0].path), t = nqDdbVal(item, A[1]);
      return a !== void 0 && nqDdbType(a) === t;
    }
    throw new NqDdbError("ValidationException", `Invalid function name; function: ${f}`);
  }
  if (c.cmp) {
    const a = nqDdbVal(item, c.a), b = nqDdbVal(item, c.b);
    if (c.cmp === "=") return nqDdbEq(a, b);
    if (c.cmp === "<>") return a !== void 0 && b !== void 0 && !nqDdbEq(a, b);
    const r = nqDdbCmp(a, b);
    if (r === null) return false;
    return c.cmp === "<" ? r < 0 : c.cmp === "<=" ? r <= 0 : c.cmp === ">" ? r > 0 : r >= 0;
  }
  throw new Error("bad condition");
}
function nqDdbCond(src, names, values) {
  const P = nqDdbParser(src, names, values);
  const c = P.cond();
  if (!P.done()) throw new NqDdbError("ValidationException", `Invalid expression "${src}": unexpected text after the condition`);
  return c;
}
var NqTable = class {
  /* o: {name, pk, sk, gsi:[{name, pk, sk, projection:'ALL'|'KEYS_ONLY'|[attrs]}], lsi:[{name, sk, projection}], mode:'provisioned'|'on-demand', rcu, wcu} */
  constructor(o) {
    this.name = o.name || "Table";
    this.pk = o.pk;
    this.sk = o.sk || null;
    this.gsi = (o.gsi || []).map((g) => ({ projection: "ALL", ...g }));
    this.lsi = (o.lsi || []).map((g) => ({ projection: "ALL", ...g, pk: o.pk }));
    this.items = /* @__PURE__ */ new Map();
    this.mode = o.mode || "on-demand";
    this.rcu = o.rcu || 0;
    this.wcu = o.wcu || 0;
    this.stream = [];
    this.streamOn = !!o.stream;
    this.seq = 0;
    this.ttlAttr = o.ttl || null;
    this.used = { rcu: 0, wcu: 0 };
  }
  key(item) {
    return JSON.stringify([item[this.pk], this.sk ? item[this.sk] : null]);
  }
  checkKey(item, what) {
    for (const k of [this.pk, this.sk].filter(Boolean)) {
      const v = item[k];
      if (v === void 0) throw new NqDdbError("ValidationException", `One of the required keys was not given a value: ${k}`);
      if (typeof v !== "string" && typeof v !== "number") throw new NqDdbError("ValidationException", `The key ${k} must be a string or a number`);
      if (v === "") throw new NqDdbError("ValidationException", `One or more parameter values are not valid. The AttributeValue for a key attribute cannot contain an empty string value. Key: ${k}`);
    }
    if (what !== "key" && nqDdbSize(item) > 400 * 1024) throw new NqDdbError("ValidationException", "Item size has exceeded the maximum allowed size of 400 KB");
  }
  /* ---------- writes ---------- */
  put(item, o = {}) {
    this.checkKey(item);
    const k = this.key(item), old = this.items.get(k);
    if (o.ConditionExpression && !nqDdbEval(old || {}, nqDdbCond(o.ConditionExpression, o.ExpressionAttributeNames, o.ExpressionAttributeValues)))
      throw new NqDdbError("ConditionalCheckFailedException", "The conditional request failed");
    const it = nqDdbClone(item);
    this.items.set(k, it);
    const w = Math.max(Math.ceil(nqDdbSize(it) / 1024), old ? Math.ceil(nqDdbSize(old) / 1024) : 0);
    this.used.wcu += w;
    this.record(old ? "MODIFY" : "INSERT", old, it);
    return { Attributes: o.ReturnValues === "ALL_OLD" && old ? nqDdbClone(old) : void 0, ConsumedCapacity: { WriteCapacityUnits: w } };
  }
  get(key, o = {}) {
    this.checkKey(key, "key");
    const it = this.items.get(this.key(key));
    const r = (it ? Math.max(1, Math.ceil(nqDdbSize(it) / 4096)) : 1) * (o.ConsistentRead ? 1 : 0.5);
    this.used.rcu += r;
    return { Item: it ? nqDdbProject(it, o.ProjectionExpression, o.ExpressionAttributeNames) : void 0, ConsumedCapacity: { ReadCapacityUnits: r } };
  }
  delete(key, o = {}) {
    this.checkKey(key, "key");
    const k = this.key(key), old = this.items.get(k);
    if (o.ConditionExpression && !nqDdbEval(old || {}, nqDdbCond(o.ConditionExpression, o.ExpressionAttributeNames, o.ExpressionAttributeValues)))
      throw new NqDdbError("ConditionalCheckFailedException", "The conditional request failed");
    if (old) {
      this.items.delete(k);
      this.record("REMOVE", old, null, o.ttl);
    }
    const w = old ? Math.ceil(nqDdbSize(old) / 1024) : 1;
    this.used.wcu += w;
    return { Attributes: o.ReturnValues === "ALL_OLD" ? old : void 0, ConsumedCapacity: { WriteCapacityUnits: w } };
  }
  update(key, o) {
    this.checkKey(key, "key");
    const k = this.key(key), old = this.items.get(k);
    if (o.ConditionExpression && !nqDdbEval(old || {}, nqDdbCond(o.ConditionExpression, o.ExpressionAttributeNames, o.ExpressionAttributeValues)))
      throw new NqDdbError("ConditionalCheckFailedException", "The conditional request failed");
    const it = old ? nqDdbClone(old) : nqDdbClone(key);
    nqDdbApplyUpdate(it, o.UpdateExpression, o.ExpressionAttributeNames, o.ExpressionAttributeValues, [this.pk, this.sk].filter(Boolean));
    this.checkKey(it);
    this.items.set(k, it);
    const w = Math.max(Math.ceil(nqDdbSize(it) / 1024), old ? Math.ceil(nqDdbSize(old) / 1024) : 0);
    this.used.wcu += w;
    this.record(old ? "MODIFY" : "INSERT", old, it);
    const rv = o.ReturnValues;
    return { Attributes: rv === "ALL_NEW" ? nqDdbClone(it) : rv === "ALL_OLD" ? old && nqDdbClone(old) : void 0, ConsumedCapacity: { WriteCapacityUnits: w } };
  }
  record(ev, old, neu, ttl) {
    if (!this.streamOn) return;
    this.seq++;
    const keys = {};
    const src = neu || old;
    keys[this.pk] = src[this.pk];
    if (this.sk) keys[this.sk] = src[this.sk];
    this.stream.push({ seq: this.seq, eventName: ev, Keys: keys, OldImage: old ? nqDdbClone(old) : void 0, NewImage: neu ? nqDdbClone(neu) : void 0, userIdentity: ttl ? { type: "Service", principalId: "dynamodb.amazonaws.com" } : void 0 });
  }
  /* ---------- reads ---------- */
  index(name) {
    if (!name) return { name: null, pk: this.pk, sk: this.sk, projection: "ALL", base: true };
    const g = this.gsi.find((x) => x.name === name) || this.lsi.find((x) => x.name === name);
    if (!g) throw new NqDdbError("ValidationException", `The table does not have the specified index: ${name}`);
    return { ...g, gsi: this.gsi.includes(g) };
  }
  /* the items an index holds: a GSI only holds items that have its key attributes (a "sparse" index) */
  indexItems(ix) {
    const out = [];
    this.items.forEach((it) => {
      if (it[ix.pk] === void 0 || ix.sk && it[ix.sk] === void 0) return;
      out.push(it);
    });
    const cmpS = (a, b) => ix.sk ? nqDdbCmp(a[ix.sk], b[ix.sk]) : 0;
    out.sort((a, b) => cmpS(a, b) || nqDdbCmp(String(a[this.pk]), String(b[this.pk])) || (this.sk ? nqDdbCmp(a[this.sk], b[this.sk]) : 0));
    return out;
  }
  projectFor(ix, it) {
    if (ix.projection === "ALL") return it;
    const keep = new Set([this.pk, this.sk, ix.pk, ix.sk].filter(Boolean));
    if (Array.isArray(ix.projection)) ix.projection.forEach((a) => keep.add(a));
    const o = {};
    for (const [k, v] of Object.entries(it)) if (keep.has(k)) o[k] = v;
    return o;
  }
  query(o) {
    const ix = this.index(o.IndexName);
    if (!o.KeyConditionExpression) throw new NqDdbError("ValidationException", "Query needs a KeyConditionExpression");
    const kc = nqDdbCond(o.KeyConditionExpression, o.ExpressionAttributeNames, o.ExpressionAttributeValues);
    const parts = kc.and ? [kc.and[0], kc.and[1]] : [kc];
    const pkPart = parts.find((c) => c.cmp === "=" && c.a.path && c.a.path[0] === ix.pk && c.a.path.length === 1);
    if (!pkPart) throw new NqDdbError("ValidationException", `Query condition missed key schema element: ${ix.pk}`);
    const skPart = parts.find((c) => c !== pkPart);
    if (skPart) {
      const name = skPart.between ? skPart.between[0].path : skPart.call ? skPart.call.args[0].path : skPart.a && skPart.a.path;
      if (!name || name[0] !== ix.sk) throw new NqDdbError("ValidationException", `Query key condition not supported${ix.sk ? `: only ${ix.pk} and ${ix.sk} may appear` : ""}`);
      if (skPart.call && skPart.call.fn !== "begins_with") throw new NqDdbError("ValidationException", `Invalid operator used in KeyConditionExpression: ${skPart.call.fn}`);
      if (skPart.cmp === "<>" || skPart.in || skPart.or || skPart.not) throw new NqDdbError("ValidationException", "Unsupported operator in the key condition");
    }
    if (kc.or || kc.and && (kc.and[0].and || kc.and[1].and)) throw new NqDdbError("ValidationException", "A key condition can only combine two conditions with AND");
    if (o.ConsistentRead && ix.gsi) throw new NqDdbError("ValidationException", "Consistent reads are not supported on global secondary indexes");
    const pv = nqDdbVal({}, pkPart.b);
    let rows = this.indexItems(ix).filter((it) => nqDdbEq(it[ix.pk], pv) && (!skPart || nqDdbEval(it, skPart)));
    if (o.ScanIndexForward === false) rows.reverse();
    return this.page(rows, o, ix, "Query");
  }
  scan(o = {}) {
    const ix = this.index(o.IndexName);
    if (o.ConsistentRead && ix.gsi) throw new NqDdbError("ValidationException", "Consistent reads are not supported on global secondary indexes");
    let rows = this.indexItems(ix);
    rows.sort((a, b) => nqFnv(a[ix.pk]) - nqFnv(b[ix.pk]) || (ix.sk ? nqDdbCmp(a[ix.sk], b[ix.sk]) : 0));
    return this.page(rows, o, ix, "Scan");
  }
  /* reads stop at Limit items or 1 MB, whichever comes first; the filter runs after the read, so it saves no capacity */
  page(rows, o, ix, op) {
    let start = 0;
    if (o.ExclusiveStartKey) {
      const k = JSON.stringify([o.ExclusiveStartKey[this.pk], this.sk ? o.ExclusiveStartKey[this.sk] : null]);
      const i2 = rows.findIndex((it) => this.key(it) === k);
      start = i2 + 1;
    }
    const read = [];
    let bytes = 0, i = start;
    for (; i < rows.length; i++) {
      const sz = nqDdbSize(this.projectFor(ix, rows[i]));
      if (read.length && (bytes + sz > 1024 * 1024 || o.Limit && read.length >= o.Limit)) break;
      if (o.Limit && read.length >= o.Limit) break;
      read.push(rows[i]);
      bytes += sz;
    }
    const more = i < rows.length || !!o.Limit && read.length >= o.Limit;
    const flt = o.FilterExpression ? nqDdbCond(o.FilterExpression, o.ExpressionAttributeNames, o.ExpressionAttributeValues) : null;
    const items = read.map((it) => this.projectFor(ix, it)).filter((it) => !flt || nqDdbEval(it, flt));
    const units = Math.max(1, Math.ceil(bytes / 4096)) * (o.ConsistentRead ? 1 : 0.5);
    this.used.rcu += units;
    const last = more && read.length ? read[read.length - 1] : null, lek = last ? (() => {
      const k = { [this.pk]: last[this.pk] };
      if (this.sk) k[this.sk] = last[this.sk];
      if (ix.pk !== this.pk) k[ix.pk] = last[ix.pk];
      if (ix.sk && ix.sk !== this.sk) k[ix.sk] = last[ix.sk];
      return k;
    })() : void 0;
    return { Items: items.map((it) => nqDdbProject(it, o.ProjectionExpression, o.ExpressionAttributeNames)), Count: items.length, ScannedCount: read.length, LastEvaluatedKey: lek, ConsumedCapacity: { ReadCapacityUnits: units }, bytesRead: bytes, op };
  }
  /* ---------- transactions: every condition is checked first; any failure cancels them all ---------- */
  transactWrite(actions) {
    if (actions.length > 100) throw new NqDdbError("ValidationException", "A transaction can hold at most 100 actions");
    const seen = /* @__PURE__ */ new Set();
    const reasons = actions.map((a) => {
      const [kind] = Object.keys(a), x = a[kind];
      const key = kind === "Put" ? x.Item : x.Key;
      const k = this.key(key);
      if (seen.has(k)) throw new NqDdbError("ValidationException", "Transaction request cannot include multiple operations on one item");
      seen.add(k);
      const cur = this.items.get(k);
      if (x.ConditionExpression && !nqDdbEval(cur || {}, nqDdbCond(x.ConditionExpression, x.ExpressionAttributeNames, x.ExpressionAttributeValues))) return "ConditionalCheckFailed";
      return "None";
    });
    if (reasons.some((r) => r !== "None")) {
      const e = new NqDdbError("TransactionCanceledException", `Transaction cancelled, please refer cancellation reasons for specific reasons [${reasons.join(", ")}]`);
      e.reasons = reasons;
      throw e;
    }
    let w = 0;
    for (const a of actions) {
      const [kind] = Object.keys(a), x = a[kind];
      if (kind === "Put") w += this.put(x.Item).ConsumedCapacity.WriteCapacityUnits;
      else if (kind === "Update") w += this.update(x.Key, { UpdateExpression: x.UpdateExpression, ExpressionAttributeNames: x.ExpressionAttributeNames, ExpressionAttributeValues: x.ExpressionAttributeValues }).ConsumedCapacity.WriteCapacityUnits;
      else if (kind === "Delete") w += this.delete(x.Key).ConsumedCapacity.WriteCapacityUnits;
    }
    this.used.wcu += w;
    return { ConsumedCapacity: { WriteCapacityUnits: 2 * w } };
  }
  /* ---------- TTL: a background process deletes expired items some time after they expire ---------- */
  ttlSweep(nowSec, max) {
    if (!this.ttlAttr) return [];
    const gone = [];
    for (const [k, it] of [...this.items]) {
      if (max && gone.length >= max) break;
      const t = it[this.ttlAttr];
      if (typeof t === "number" && t <= nowSec) {
        this.items.delete(k);
        this.record("REMOVE", it, null, true);
        gone.push(it);
      }
    }
    return gone;
  }
  /* ---------- partitions (the model's placement) ---------- */
  partitionCount() {
    const gb = [...this.items.values()].reduce((s, it) => s + nqDdbSize(it), 0) / 1e9;
    return Math.max(1, Math.ceil(gb / 10), this.mode === "provisioned" ? Math.ceil(this.rcu / 3e3 + this.wcu / 1e3) : 1);
  }
  partitionOf(pkValue, n) {
    return nqFnv(pkValue) % (n || this.partitionCount());
  }
};
function nqDdbClone(v) {
  if (v instanceof Set) return new Set(v);
  if (Array.isArray(v)) return v.map(nqDdbClone);
  if (v && typeof v === "object") {
    const o = {};
    for (const k of Object.keys(v)) o[k] = nqDdbClone(v[k]);
    return o;
  }
  return v;
}
function nqDdbProject(it, expr, names) {
  if (!expr) return nqDdbClone(it);
  const out = {};
  for (const raw of expr.split(",")) {
    const parts = raw.trim().split(".").map((p) => {
      if (p[0] === "#") {
        if (!names || !(p in names)) throw new NqDdbError("ValidationException", `An expression attribute name used in the document path is not defined; attribute name: ${p}`);
        return names[p];
      }
      nqDdbReserved(p, expr);
      return p;
    });
    const v = nqDdbGetPath(it, parts);
    if (v === void 0) continue;
    let cur = out;
    parts.forEach((p, i) => {
      if (i === parts.length - 1) cur[p] = nqDdbClone(v);
      else cur = cur[p] = cur[p] || {};
    });
  }
  return out;
}
function nqDdbApplyUpdate(it, src, names, values, keys) {
  const P = nqDdbParser(src, names, values);
  const setPath = (parts, v) => {
    let cur = it;
    parts.forEach((p, i) => {
      if (i === parts.length - 1) cur[p] = v;
      else {
        if (cur[p] === void 0) throw new NqDdbError("ValidationException", "The document path provided in the update expression is invalid for update");
        cur = cur[p];
      }
    });
  };
  const delPath = (parts) => {
    let cur = it;
    for (let i = 0; i < parts.length - 1; i++) {
      cur = cur && cur[parts[i]];
    }
    if (cur) {
      if (Array.isArray(cur)) cur.splice(parts[parts.length - 1], 1);
      else delete cur[parts[parts.length - 1]];
    }
  };
  const keyGuard = (parts) => {
    if (parts.length === 1 && keys.includes(parts[0])) throw new NqDdbError("ValidationException", `One or more parameter values were invalid: Cannot update attribute ${parts[0]}. This attribute is part of the key`);
  };
  const ev = (a) => {
    if (a.fn === "if_not_exists") {
      const cur = nqDdbGetPath(it, a.args[0].path);
      return cur !== void 0 ? cur : ev(a.args[1]);
    }
    if (a.fn === "list_append") {
      const x = ev(a.args[0]), y = ev(a.args[1]);
      if (!Array.isArray(x) || !Array.isArray(y)) throw new NqDdbError("ValidationException", "list_append needs two lists");
      return [...x, ...y];
    }
    if (a.fn) throw new NqDdbError("ValidationException", `Invalid function name; function: ${a.fn}`);
    const v = nqDdbVal(it, a);
    if (v === void 0) throw new NqDdbError("ValidationException", "The provided expression refers to an attribute that does not exist in the item");
    return v;
  };
  const value = () => nqDdbClone(ev(P.operand()));
  const seen = /* @__PURE__ */ new Set();
  while (!P.done()) {
    const kw = P.eat("kw").v;
    if (seen.has(kw)) throw new NqDdbError("ValidationException", `The "${kw}" section can only be used once in an update expression`);
    seen.add(kw);
    for (; ; ) {
      if (kw === "SET") {
        const path = P.path().path;
        keyGuard(path);
        P.eat("op", "=");
        let v = value();
        while (P.peek("op", "+") || P.peek("op", "-")) {
          const op = P.eat("op").v, w = value();
          if (typeof v !== "number" || typeof w !== "number") throw new NqDdbError("ValidationException", "An operand in the update expression has an incorrect data type");
          v = op === "+" ? v + w : v - w;
        }
        setPath(path, v);
      } else if (kw === "REMOVE") {
        const path = P.path().path;
        keyGuard(path);
        delPath(path);
      } else if (kw === "ADD") {
        const path = P.path().path;
        keyGuard(path);
        const v = nqDdbVal(it, P.operand());
        const cur = nqDdbGetPath(it, path);
        if (typeof v === "number") {
          if (cur !== void 0 && typeof cur !== "number") throw new NqDdbError("ValidationException", "An operand in the update expression has an incorrect data type");
          setPath(path, (cur || 0) + v);
        } else if (v instanceof Set) {
          const s = cur instanceof Set ? new Set(cur) : /* @__PURE__ */ new Set();
          v.forEach((x) => s.add(x));
          setPath(path, s);
        } else throw new NqDdbError("ValidationException", "ADD only works on numbers and sets");
      } else if (kw === "DELETE") {
        const path = P.path().path;
        const v = nqDdbVal(it, P.operand());
        const cur = nqDdbGetPath(it, path);
        if (cur instanceof Set) {
          const s = new Set(cur);
          v.forEach((x) => s.delete(x));
          if (s.size) setPath(path, s);
          else delPath(path);
        }
      }
      if (P.peek("op", ",")) {
        P.p++;
        continue;
      }
      break;
    }
  }
  const unused = Object.keys(values || {}).filter((k) => !P.usedVals.has(k));
  return unused;
}

// src/js/40-nosql-3-dist.js
function nqMurmur3(str) {
  const M = 0xFFFFFFFFFFFFFFFFn, I = (x) => BigInt.asIntN(64, x), U = (x) => x & M;
  const rotl = (x, r) => U(x << BigInt(r) | U(x) >> BigInt(64 - r));
  const fmix = (k) => {
    k = U(k);
    k ^= k >> 33n;
    k = U(k * 0xff51afd7ed558ccdn);
    k ^= k >> 33n;
    k = U(k * 0xc4ceb9fe1a85ec53n);
    k ^= k >> 33n;
    return k;
  };
  const b = typeof TextEncoder !== "undefined" ? new TextEncoder().encode(str) : Buffer.from(str);
  const c1 = 0x87c37b91114253d5n, c2 = 0x4cf5ad432745937fn;
  let h1 = 0n, h2 = 0n;
  const nb = Math.floor(b.length / 16);
  const le = (o) => {
    let x = 0n;
    for (let i = 7; i >= 0; i--) x = x << 8n | BigInt(b[o + i]);
    return x;
  };
  for (let i = 0; i < nb; i++) {
    let k12 = le(i * 16), k22 = le(i * 16 + 8);
    k12 = U(k12 * c1);
    k12 = rotl(k12, 31);
    k12 = U(k12 * c2);
    h1 ^= k12;
    h1 = rotl(h1, 27);
    h1 = U(h1 + h2);
    h1 = U(h1 * 5n + 0x52dce729n);
    k22 = U(k22 * c2);
    k22 = rotl(k22, 33);
    k22 = U(k22 * c1);
    h2 ^= k22;
    h2 = rotl(h2, 31);
    h2 = U(h2 + h1);
    h2 = U(h2 * 5n + 0x38495ab5n);
  }
  const t = [...b.slice(nb * 16)].map((x) => x > 127 ? x - 256 : x);
  let k1 = 0n, k2 = 0n;
  if (t.length > 8) {
    for (let i = t.length - 1; i >= 8; i--) k2 ^= U(BigInt(t[i]) << BigInt((i - 8) * 8));
    k2 = U(k2 * c2);
    k2 = rotl(k2, 33);
    k2 = U(k2 * c1);
    h2 ^= k2;
  }
  if (t.length) {
    for (let i = Math.min(7, t.length - 1); i >= 0; i--) k1 ^= U(BigInt(t[i]) << BigInt(i * 8));
    k1 = U(k1 * c1);
    k1 = rotl(k1, 31);
    k1 = U(k1 * c2);
    h1 ^= k1;
  }
  h1 ^= BigInt(b.length);
  h2 ^= BigInt(b.length);
  h1 = U(h1 + h2);
  h2 = U(h2 + h1);
  h1 = fmix(h1);
  h2 = fmix(h2);
  h1 = U(h1 + h2);
  return I(h1);
}
var nqTokenFrac = (tok) => Number(BigInt.asUintN(64, tok + (1n << 63n)) >> 11n) / 2 ** 53;
function nqRing(nodeIds, o = {}) {
  const v = o.vnodes || 1, toks = [];
  nodeIds.forEach((n) => {
    for (let i = 0; i < v; i++) {
      const tok = nqMurmur3(`${n}#${i}`);
      toks.push({ tok, node: n, f: nqTokenFrac(tok), i });
    }
  });
  toks.sort((a, b) => a.tok < b.tok ? -1 : a.tok > b.tok ? 1 : 0);
  const R = { toks, nodes: nodeIds.slice(), vnodes: v };
  R.find = (key) => {
    const tok = nqMurmur3(String(key));
    let i = toks.findIndex((t) => t.tok >= tok);
    if (i < 0) i = 0;
    return { tok, f: nqTokenFrac(tok), i };
  };
  R.owners = (key, n) => {
    const s = R.find(key);
    const out = [];
    for (let k = 0; k < toks.length && out.length < (n || 1); k++) {
      const t = toks[(s.i + k) % toks.length];
      if (!out.includes(t.node)) out.push(t.node);
    }
    return out;
  };
  R.shares = () => {
    const sh = {};
    nodeIds.forEach((n) => sh[n] = 0);
    toks.forEach((t, i) => {
      const prev = toks[(i - 1 + toks.length) % toks.length];
      let d = t.f - prev.f;
      if (d <= 0) d += 1;
      if (toks.length === 1) d = 1;
      sh[t.node] += d;
    });
    return sh;
  };
  return R;
}
function nqRebalance(keys, before, after, o = {}) {
  const r0 = nqRing(before, o), r1 = nqRing(after, o);
  const ringMoved = keys.filter((k) => r0.owners(k)[0] !== r1.owners(k)[0]);
  const modOf = (k, n) => Number(BigInt.asUintN(64, nqMurmur3(String(k))) % BigInt(n));
  const modMoved = keys.filter((k) => modOf(k, before.length) !== modOf(k, after.length));
  return { ringMoved, modMoved, total: keys.length };
}
function nqRand(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) % 1e9 / 1e9;
  };
}
function nqQuorumSim(cfg, script) {
  const rnd = nqRand(cfg.seed || 1), N = cfg.N || 3, W0 = cfg.W || 2, R0 = cfg.R || 2, W = W0, R = R0;
  const nodes = {};
  cfg.nodes.forEach((n) => nodes[n] = { id: n, up: true, vers: {}, hints: [] });
  const ring = nqRing(cfg.nodes, { vnodes: cfg.vnodes || 1 });
  const frames = [];
  let mid = 0;
  const lat = (n, o) => (o && o[n] != null ? o[n] : cfg.lat && cfg.lat[n] != null ? cfg.lat[n] : 5) + Math.round(rnd() * (cfg.jitter ?? 2));
  const store5 = (n, key, v, ts2, at) => {
    (nodes[n].vers[key] = nodes[n].vers[key] || []).push({ v, ts: ts2, at });
  };
  const seen = (n, key, t) => {
    const vs = (nodes[n].vers[key] || []).filter((x) => x.at <= t);
    return vs.reduce((m, x) => !m || x.ts > m.ts ? x : m, null);
  };
  const view = (t) => cfg.nodes.map((n) => {
    const data = {};
    Object.keys(nodes[n].vers).forEach((k) => {
      const x = seen(n, k, t);
      if (x) data[k] = { v: x.v, ts: x.ts };
    });
    return { id: n, up: nodes[n].up, data, hints: nodes[n].hints.length };
  });
  const snap = (t, note, extra = {}) => frames.push({ t, note, nodes: view(t), msgs: extra.msgs || [], client: extra.client || null, kind: extra.kind || "info", via: extra.via || null });
  const results = [];
  snap(0, `${cfg.nodes.length} nodes. Every key is stored on N = ${N} of them; a write waits for W = ${W} replies and a read for R = ${R}.`, { kind: "start" });
  let ts = 1e3, lastAck = null;
  for (const op of script.slice().sort((a, b) => a.at - b.at)) {
    const t0 = op.afterAck != null && lastAck != null ? lastAck + op.afterAck : op.at;
    if (op.op === "down" || op.op === "up") {
      nodes[op.node].up = op.op === "up";
      if (op.op === "up" && cfg.hinted !== false) {
        const msgs = [];
        for (const h of Object.values(nodes)) {
          const mine = h.hints.filter((x) => x.for === op.node);
          if (!mine.length) continue;
          h.hints = h.hints.filter((x) => x.for !== op.node);
          mine.forEach((x) => {
            store5(op.node, x.key, x.v, x.ts, t0 + 1);
            msgs.push({ id: ++mid, from: h.id, to: op.node, kind: "hint", label: `${x.key}=${x.v}` });
          });
        }
        snap(t0 + 1, `${op.node} is back.${msgs.length ? ` ${msgs.length} stored hint${msgs.length > 1 ? "s" : ""} replayed to it (hinted handoff), so it catches up on writes it missed.` : " It missed nothing."}`, { msgs, kind: "up" });
      } else snap(t0, op.op === "down" ? `${op.node} goes down. Its replicas stop answering.` : `${op.node} is back.`, { kind: op.op });
      continue;
    }
    const reps = ring.owners(op.key, N);
    if (op.op === "write") {
      const W2 = op.W || W0;
      ts += 1;
      const stamp = op.ts || ts;
      const sends = reps.map((n) => ({ n, d: lat(n, op.lat), up: nodes[n].up }));
      snap(t0, `Write ${op.key} = ${op.val} (timestamp ${stamp}). The coordinator sends it to the ${N} replicas: ${reps.join(", ")}.`, { msgs: sends.map((s) => ({ id: ++mid, from: "client", to: s.n, kind: s.up ? "write" : "lost", label: `${op.key}=${op.val}` })), client: { op: "write", key: op.key, val: op.val, state: "sending" }, kind: "send", via: op.via });
      const acks = sends.filter((s) => s.up).sort((a, b) => a.d - b.d);
      acks.forEach((s) => store5(s.n, op.key, op.val, stamp, t0 + s.d));
      const downs = sends.filter((s) => !s.up);
      if (downs.length && cfg.hinted !== false) {
        const keeper = cfg.nodes.find((n) => nodes[n].up && !reps.includes(n)) || acks[0] && acks[0].n;
        if (keeper) downs.forEach((s) => nodes[keeper].hints.push({ for: s.n, key: op.key, v: op.val, ts: stamp }));
      }
      const ok = acks.length >= W2, took = ok ? acks[W2 - 1].d * 2 : null;
      results.push({ op: "write", key: op.key, ok, took, at: t0, stamp });
      if (ok) lastAck = t0 + took;
      const tEnd = ok ? t0 + took : t0 + Math.max(...sends.map((s) => s.d)) * 2;
      const slow = acks.slice(W2).filter((s) => s.d * 1 > took / 2);
      snap(
        tEnd,
        ok ? `The client got its ${W2}${W2 === 1 ? "st" : W2 === 2 ? "nd" : W2 === 3 ? "rd" : "th"} acknowledgement after ${took} ms, so the write succeeded.${slow.length ? ` ${slow.map((s) => s.n).join(", ")} ${slow.length > 1 ? "are" : "is"} still receiving it.` : ""}${downs.length ? ` ${downs.map((s) => s.n).join(", ")} missed it${cfg.hinted !== false ? "; a hint was kept for later" : ""}.` : ""}` : `Only ${acks.length} replica${acks.length === 1 ? "" : "s"} answered but W = ${W2}. The write fails with an "unavailable" error (the replicas that did store it keep the value).`,
        { msgs: acks.slice(0, Math.max(W2, 1)).map((s) => ({ id: ++mid, from: s.n, to: "client", kind: "ack", label: "ok" })), client: { op: "write", key: op.key, val: op.val, state: ok ? "ok" : "fail", took }, kind: ok ? "ok" : "fail", via: op.via }
      );
    } else {
      const R2 = op.R || R0;
      const sends = reps.map((n) => ({ n, d: lat(n, op.lat), up: nodes[n].up }));
      const asked = sends.filter((s) => s.up).sort((a, b) => a.d - b.d);
      snap(t0, `Read ${op.key}. The coordinator asks the replicas and waits for the first R = ${R2} answers.`, { msgs: sends.map((s) => ({ id: ++mid, from: "client", to: s.n, kind: s.up ? "read" : "lost", label: op.key })), client: { op: "read", key: op.key, state: "sending" }, kind: "send", via: op.via });
      if (asked.length < R2) {
        results.push({ op: "read", key: op.key, ok: false, at: t0 });
        snap(t0 + Math.max(...sends.map((s) => s.d)) * 2, `Only ${asked.length} replica${asked.length === 1 ? "" : "s"} can answer but R = ${R2}. The read fails.`, { client: { op: "read", key: op.key, state: "fail" }, kind: "fail", via: op.via });
        continue;
      }
      const got = asked.slice(0, R2).map((s) => ({ n: s.n, d: s.d, v: seen(s.n, op.key, t0 + s.d) }));
      const best = got.reduce((m, g) => g.v && (!m || g.v.ts > m.ts) ? g.v : m, null);
      const stale = got.filter((g) => !g.v || best && g.v.ts < best.ts);
      const took = got[R2 - 1].d * 2, tEnd = t0 + took;
      const wantTs = (() => {
        let m = 0;
        Object.values(nodes).forEach((nd) => (nd.vers[op.key] || []).forEach((v) => {
          const w = results.find((x) => x.op === "write" && x.key === op.key && x.ok && x.stamp === v.ts);
          if (w && w.at + w.took <= t0) m = Math.max(m, v.ts);
        }));
        return m;
      })();
      const fresh = !wantTs || best && best.ts >= wantTs;
      results.push({ op: "read", key: op.key, ok: true, v: best ? best.v : null, fresh, took, at: t0 });
      snap(
        tEnd,
        `Answers from ${got.map((g) => `${g.n} (${g.v ? g.v.v : "nothing"})`).join(" and ")}. The newest timestamp wins: the client reads ${best ? best.v : "nothing"} after ${took} ms.${fresh ? "" : " That is stale: a newer write had already succeeded, but none of the replicas this read waited for had it yet."}`,
        { msgs: got.map((g) => ({ id: ++mid, from: g.n, to: "client", kind: "reply", label: g.v ? g.v.v : "∅" })), client: { op: "read", key: op.key, state: fresh ? "ok" : "stale", v: best ? best.v : null, took }, kind: fresh ? "ok" : "stale", via: op.via }
      );
      if (cfg.readRepair !== false && best && stale.length) {
        stale.forEach((g) => store5(g.n, op.key, best.v, best.ts, tEnd + 1));
        snap(tEnd + 1, `Read repair: the coordinator writes ${best.v} back to ${stale.map((g) => g.n).join(", ")}, which answered with an older value.`, { msgs: stale.map((g) => ({ id: ++mid, from: "client", to: g.n, kind: "repair", label: best.v })), kind: "repair", via: op.via });
      }
    }
  }
  return { frames, results, ring };
}
function nqLeaderSim(cfg, script) {
  const ids = cfg.nodes, maj = Math.floor(ids.length / 2) + 1;
  const st = {};
  ids.forEach((n, i) => st[n] = { id: n, up: true, role: i === 0 ? "primary" : "secondary", log: [], data: {}, term: 1, rolled: [] });
  let primary = ids[0], term = 1, clock = 0, mid = 0, opn = 0;
  const frames = [], results = [];
  const lagOf = (n) => cfg.lag && cfg.lag[n] != null ? cfg.lag[n] : 40;
  const pending = [];
  const apply = (n, e) => {
    const s = st[n];
    if (s.log.some((x) => x.op === e.op)) return;
    s.log.push(e);
    s.data[e.key] = e.val;
  };
  const deliver = (upto) => {
    pending.sort((a, b) => a.at - b.at);
    const done = [];
    while (pending.length && pending[0].at <= upto) {
      const p = pending.shift();
      if (st[p.to].up && st[p.to].role === "secondary" && st[p.from].up) {
        apply(p.to, p.entry);
        done.push(p);
      }
    }
    return done;
  };
  const snap = (note, extra = {}) => frames.push({ t: clock, note, primary, term, nodes: ids.map((n) => ({ id: n, up: st[n].up, role: st[n].role, data: { ...st[n].data }, opTime: st[n].log.length ? st[n].log[st[n].log.length - 1].op : 0, rolled: st[n].rolled.slice() })), msgs: extra.msgs || [], client: extra.client || null, kind: extra.kind || "info" });
  snap(`A replica set: ${primary} is the primary and takes every write; ${ids.slice(1).join(" and ")} copy its log.`, { kind: "start" });
  for (const op of script.slice().sort((a, b) => a.at - b.at)) {
    const moved2 = deliver(op.at);
    clock = Math.max(clock, op.at);
    if (moved2.length) snap(`Replication catches up: ${[...new Set(moved2.map((m) => m.to))].join(", ")} applied ${moved2.length} entr${moved2.length === 1 ? "y" : "ies"} from the primary's log.`, { msgs: moved2.map((m) => ({ id: ++mid, from: m.from, to: m.to, kind: "repl", label: `${m.entry.key}=${m.entry.val}` })), kind: "repl" });
    if (op.op === "write") {
      if (!primary) {
        results.push({ op: "write", ok: false });
        snap(`No primary right now, so the write ${op.key} = ${op.val} is refused. The driver retries once an election finishes.`, { client: { op: "write", state: "fail", key: op.key, val: op.val }, kind: "fail" });
        continue;
      }
      const e = { op: ++opn, key: op.key, val: op.val, term };
      apply(primary, e);
      const sends = ids.filter((n) => n !== primary).map((n) => ({ from: primary, to: n, at: clock + lagOf(n), entry: e }));
      sends.forEach((s) => pending.push(s));
      const w = cfg.w === "majority" ? maj : cfg.w || 1;
      if (w === 1) {
        results.push({ op: "write", ok: true, took: 2, key: op.key });
        snap(`Write ${op.key} = ${op.val}. The primary stores it and answers at once (write concern w: 1). The secondaries get it later, ${ids.filter((n) => n !== primary && st[n].up).map((n) => `${n} after ${lagOf(n)} ms`).join(", ")}.`, { msgs: [{ id: ++mid, from: "client", to: primary, kind: "write", label: `${op.key}=${op.val}` }], client: { op: "write", state: "ok", key: op.key, val: op.val, took: 2 }, kind: "ok" });
      } else {
        const ups = sends.filter((s) => st[s.to].up).sort((a, b) => a.at - b.at);
        if (ups.length + 1 < w) {
          results.push({ op: "write", ok: false, key: op.key });
          snap(`Write ${op.key} = ${op.val} with w: "majority". Only ${ups.length + 1} of ${ids.length} members are up, so the majority acknowledgement never comes: the write times out (it may still be applied on the primary).`, { msgs: [{ id: ++mid, from: "client", to: primary, kind: "write", label: `${op.key}=${op.val}` }], client: { op: "write", state: "fail", key: op.key, val: op.val }, kind: "fail" });
          continue;
        }
        const at = ups[w - 2].at;
        const took = at - clock + 2;
        snap(`Write ${op.key} = ${op.val} with w: "majority". The primary stores it, then waits until ${w - 1} secondar${w - 1 === 1 ? "y has" : "ies have"} copied it.`, { msgs: [{ id: ++mid, from: "client", to: primary, kind: "write", label: `${op.key}=${op.val}` }], client: { op: "write", state: "sending", key: op.key, val: op.val }, kind: "send" });
        const moved22 = deliver(at);
        clock = at;
        results.push({ op: "write", ok: true, took, key: op.key });
        snap(`A majority (${w} of ${ids.length}) has it, so the client hears "ok" after ${took} ms. This write survives any single failure now.`, { msgs: moved22.map((m) => ({ id: ++mid, from: m.from, to: m.to, kind: "repl", label: `${m.entry.key}=${m.entry.val}` })), client: { op: "write", state: "ok", key: op.key, val: op.val, took }, kind: "ok" });
      }
    } else if (op.op === "read") {
      const from = op.from || (cfg.readFrom === "secondary" ? ids.find((n) => n !== primary && st[n].up) : primary);
      if (!from || !st[from].up) {
        results.push({ op: "read", ok: false });
        snap(`Nobody to read from.`, { kind: "fail" });
        continue;
      }
      const v = st[from].data[op.key], latest = primary ? st[primary].data[op.key] : v;
      const fresh = v === latest;
      results.push({ op: "read", ok: true, v, fresh, from });
      snap(`Read ${op.key} from ${from}: ${v === void 0 ? "nothing yet" : v}.${fresh ? "" : ` Stale: the primary already has ${latest}, but ${from} has not copied it yet (replication lag).`}`, { msgs: [{ id: ++mid, from: "client", to: from, kind: "read", label: op.key }, { id: ++mid, from, to: "client", kind: "reply", label: v === void 0 ? "∅" : String(v) }], client: { op: "read", key: op.key, v, state: fresh ? "ok" : "stale", from }, kind: fresh ? "ok" : "stale" });
    } else if (op.op === "kill") {
      st[op.node].up = false;
      const wasP = op.node === primary;
      if (wasP) {
        st[op.node].role = "down";
        primary = null;
        snap(`${op.node}, the primary, crashes. Writes have nowhere to go. The others notice missing heartbeats.`, { kind: "down" });
        const alive = ids.filter((n) => st[n].up);
        if (alive.length >= maj) {
          clock += cfg.electionMs || 1200;
          deliver(clock - 1e9);
          for (let i = pending.length - 1; i >= 0; i--) if (pending[i].from === op.node) pending.splice(i, 1);
          const best = alive.sort((a, b) => (st[b].log.length ? st[b].log[st[b].log.length - 1].op : 0) - (st[a].log.length ? st[a].log[st[a].log.length - 1].op : 0))[0];
          term++;
          primary = best;
          st[best].role = "primary";
          ids.forEach((n) => st[n].term = term);
          const lost = st[op.node].log.filter((e) => !st[best].log.some((x) => x.op === e.op));
          snap(`Election (term ${term}): ${alive.length} of ${ids.length} members can vote, a majority. ${best} has the newest log and becomes primary after ${cfg.electionMs || 1200} ms.${lost.length ? ` ${lost.length} write${lost.length > 1 ? "s" : ""} that only the old primary had (${lost.map((e) => `${e.key}=${e.val}`).join(", ")}) ${lost.length > 1 ? "are" : "is"} not on the new primary.` : ""}`, { kind: "elect", msgs: alive.filter((n) => n !== best).map((n) => ({ id: ++mid, from: n, to: best, kind: "vote", label: "vote" })) });
        } else snap(`Only ${alive.length} of ${ids.length} members are up: no majority, so nobody can be elected. The set stays read-only.`, { kind: "fail" });
      } else {
        st[op.node].role = "down";
        snap(`${op.node} goes down.`, { kind: "down" });
      }
    } else if (op.op === "revive") {
      const s = st[op.node];
      s.up = true;
      if (primary && primary !== op.node) {
        const lost = s.log.filter((e) => !st[primary].log.some((x) => x.op === e.op));
        if (lost.length) {
          s.rolled = lost.map((e) => `${e.key}=${e.val}`);
          s.log = s.log.filter((e) => !lost.includes(e));
          s.data = {};
          s.log.forEach((e) => s.data[e.key] = e.val);
        }
        st[primary].log.forEach((e) => apply(op.node, e));
        s.role = "secondary";
        s.term = term;
        snap(`${op.node} comes back as a secondary and syncs from ${primary}.${lost.length ? ` Its writes that never reached a majority are rolled back: ${s.rolled.join(", ")}.` : ""}`, { kind: lost.length ? "rollback" : "up" });
      } else {
        s.role = primary ? "secondary" : "primary";
        if (!primary) primary = op.node;
        snap(`${op.node} is back.`, { kind: "up" });
      }
    }
  }
  const moved = deliver(clock + 1e6);
  if (moved.length) {
    clock = Math.max(clock, ...moved.map((m) => m.at));
    snap(`Replication finishes: every live member applied the remaining entries.`, { msgs: moved.map((m) => ({ id: ++mid, from: m.from, to: m.to, kind: "repl", label: `${m.entry.key}=${m.entry.val}` })), kind: "repl" });
  }
  return { frames, results };
}
function nqBloom(m, k) {
  const bits = new Array(m).fill(0);
  const h = (s) => {
    const a = nqFnv(s), b = nqFnv("#" + s) | 1;
    const out = [];
    for (let i = 0; i < k; i++) out.push((a + Math.imul(i, b) >>> 0) % m);
    return out;
  };
  return { bits, m, k, add(s) {
    h(s).forEach((i) => bits[i] = 1);
  }, has(s) {
    return h(s).every((i) => bits[i]);
  }, pos: h };
}
var NqLsm = class {
  constructor(o = {}) {
    this.limit = o.memtable || 4;
    this.bloomBits = o.bloomBits || 32;
    this.bloomK = o.bloomK || 3;
    this.mem = /* @__PURE__ */ new Map();
    this.log = [];
    this.tables = [];
    this.n = 0;
    this.ts = 0;
    this.gcGrace = o.gcGrace ?? 0;
    this.strategy = o.strategy || "size";
  }
  put(k, v) {
    this.ts++;
    const e = { k, v, ts: this.ts, tomb: v === null };
    this.log.push(e);
    this.mem.set(k, e);
    const out = { wrote: "memtable", flushed: null };
    if (this.mem.size >= this.limit) out.flushed = this.flush();
    return out;
  }
  del(k) {
    return this.put(k, null);
  }
  flush() {
    if (!this.mem.size) return null;
    const rows = [...this.mem.values()].sort((a, b) => a.k < b.k ? -1 : a.k > b.k ? 1 : 0);
    const bf = nqBloom(this.bloomBits, this.bloomK);
    rows.forEach((r) => bf.add(r.k));
    const t = { id: "sst-" + ++this.n, rows, bloom: bf, level: 0, min: rows[0].k, max: rows[rows.length - 1].k };
    this.tables.unshift(t);
    this.mem = /* @__PURE__ */ new Map();
    this.log = [];
    return t;
  }
  /* returns what the read touched, in order, so the lesson can animate it */
  get(k) {
    const path = [];
    if (this.mem.has(k)) {
      const e = this.mem.get(k);
      path.push({ where: "memtable", hit: true });
      return { v: e.tomb ? null : e.v, path, found: !e.tomb };
    }
    path.push({ where: "memtable", hit: false });
    for (const t of this.tables) {
      if (k < t.min || k > t.max) {
        path.push({ where: t.id, skip: "range" });
        continue;
      }
      if (!t.bloom.has(k)) {
        path.push({ where: t.id, skip: "bloom" });
        continue;
      }
      const r = t.rows.find((x) => x.k === k);
      if (!r) {
        path.push({ where: t.id, falsePositive: true });
        continue;
      }
      path.push({ where: t.id, hit: true });
      return { v: r.tomb ? null : r.v, path, found: !r.tomb };
    }
    return { v: null, path, found: false };
  }
  /* size-tiered: merge every SSTable into one; newest version of each key wins; tombstones older than gcGrace go */
  compact(ids) {
    const pick = ids ? this.tables.filter((t2) => ids.includes(t2.id)) : this.tables.slice();
    if (pick.length < 2) return null;
    const best = /* @__PURE__ */ new Map();
    let read = 0;
    for (const t2 of pick) for (const r of t2.rows) {
      read++;
      const cur = best.get(r.k);
      if (!cur || r.ts > cur.ts) best.set(r.k, r);
    }
    const rows = [...best.values()].filter((r) => !(r.tomb && this.ts - r.ts >= this.gcGrace)).sort((a, b) => a.k < b.k ? -1 : a.k > b.k ? 1 : 0);
    const bf = nqBloom(this.bloomBits, this.bloomK);
    rows.forEach((r) => bf.add(r.k));
    const t = { id: "sst-" + ++this.n, rows, bloom: bf, level: 1, min: rows.length ? rows[0].k : "", max: rows.length ? rows[rows.length - 1].k : "" };
    const at = this.tables.indexOf(pick[pick.length - 1]);
    this.tables = this.tables.filter((x) => !pick.includes(x));
    this.tables.splice(Math.min(at, this.tables.length), 0, t);
    return { table: t, read, wrote: rows.length, dropped: read - rows.length, from: pick.map((p) => p.id) };
  }
};
function nqHotLoad(reqs, parts, cap, place) {
  const load = new Array(parts).fill(0), keys = Array.from({ length: parts }, () => []);
  reqs.forEach((r) => {
    const p = place ? place(r.key, parts) : nqFnv(r.key) % parts;
    load[p] += r.n;
    keys[p].push(r.key);
  });
  const served = load.map((l) => Math.min(l, cap)), throttled = load.map((l, i) => l - served[i]);
  const total = load.reduce((s, x) => s + x, 0);
  return { load, served, throttled, keys, total, throttledTotal: throttled.reduce((s, x) => s + x, 0), capacity: parts * cap };
}

// src/js/40-nosql-4-vector.js
var nqDot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
var nqNorm = (a) => Math.sqrt(nqDot(a, a));
var nqCos = (a, b) => {
  const d = nqNorm(a) * nqNorm(b);
  return d ? nqDot(a, b) / d : 0;
};
var nqEuc = (a, b) => Math.sqrt(a.reduce((s, x, i) => s + (x - b[i]) ** 2, 0));
var NQ_METRIC = { cosine: { f: (a, b) => 1 - nqCos(a, b), name: "cosine distance (1 − cosine similarity)" }, euclidean: { f: nqEuc, name: "Euclidean distance" }, dot: { f: (a, b) => -nqDot(a, b), name: "negative dot product" } };
function nqKnn(points, q, k, metric, filter) {
  const f = NQ_METRIC[metric || "euclidean"].f;
  let comps = 0;
  const all = [];
  points.forEach((p, i) => {
    if (filter && !filter(p)) return;
    comps++;
    all.push({ i, d: f(p.v, q) });
  });
  all.sort((a, b) => a.d - b.d || a.i - b.i);
  return { hits: all.slice(0, k), comps };
}
function nqCloud(n, dims, seed, clusters) {
  const r = nqRand(seed || 7), c = clusters || 5, gauss = () => {
    let u = 0, v = 0;
    while (!u) u = r();
    while (!v) v = r();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };
  const centres = Array.from({ length: c }, () => Array.from({ length: dims }, () => 0.15 + r() * 0.7));
  const cats = ["books", "music", "games", "tools", "food", "films"];
  return Array.from({ length: n }, (_, i) => {
    const ci = i % c;
    return { id: i, v: centres[ci].map((x) => Math.max(0, Math.min(1, x + gauss() * 0.07))), c: ci, cat: cats[Math.floor(r() * cats.length)], price: Math.round(5 + r() * 95) };
  });
}
var NqHnsw = class {
  constructor(o = {}) {
    this.M = o.M || 6;
    this.M0 = 2 * this.M;
    this.efC = o.efC || 32;
    this.metric = o.metric || "euclidean";
    this.mL = 1 / Math.log(this.M);
    this.r = nqRand(o.seed || 11);
    this.nodes = [];
    this.entry = -1;
    this.top = -1;
    this.comps = 0;
  }
  dist(a, b) {
    this.comps++;
    return NQ_METRIC[this.metric].f(a, b);
  }
  level() {
    return Math.floor(-Math.log(Math.max(1e-9, this.r())) * this.mL);
  }
  /* the ef closest points found on one layer, starting from the entry points */
  layerSearch(q, eps, ef, lc, trace) {
    const vis = new Set(eps), cand = eps.map((e) => ({ i: e, d: this.dist(q, this.nodes[e].v) })), best = cand.slice();
    while (cand.length) {
      cand.sort((a, b) => a.d - b.d);
      const c = cand.shift();
      best.sort((a, b) => a.d - b.d);
      const far = best[best.length - 1];
      if (c.d > far.d && best.length >= ef) break;
      if (trace) trace.push({ layer: lc, at: c.i });
      for (const nb of this.nodes[c.i].links[lc] || []) {
        if (vis.has(nb)) continue;
        vis.add(nb);
        const d = this.dist(q, this.nodes[nb].v);
        best.sort((a, b) => a.d - b.d);
        if (best.length < ef || d < best[best.length - 1].d) {
          cand.push({ i: nb, d });
          best.push({ i: nb, d });
          if (best.length > ef) {
            best.sort((a, b) => a.d - b.d);
            best.pop();
          }
        }
      }
    }
    return best.sort((a, b) => a.d - b.d || a.i - b.i);
  }
  /* keep the closest neighbours (the paper's simple selection) */
  select(cands, m) {
    return cands.slice(0, m).map((c) => c.i);
  }
  add(v, extra) {
    const i = this.nodes.length, L = this.level();
    this.nodes.push({ id: i, v, L, links: Array.from({ length: L + 1 }, () => []), ...extra || {} });
    if (this.entry < 0) {
      this.entry = i;
      this.top = L;
      return i;
    }
    let ep = [this.entry];
    for (let lc = this.top; lc > L; lc--) ep = [this.layerSearch(v, ep, 1, lc)[0].i];
    for (let lc = Math.min(L, this.top); lc >= 0; lc--) {
      const W = this.layerSearch(v, ep, this.efC, lc), m = lc ? this.M : this.M0;
      const nb = this.select(W, this.M);
      this.nodes[i].links[lc] = nb.slice();
      for (const n of nb) {
        const L2 = this.nodes[n].links[lc];
        L2.push(i);
        if (L2.length > m) {
          const sorted = L2.map((x) => ({ i: x, d: NQ_METRIC[this.metric].f(this.nodes[n].v, this.nodes[x].v) })).sort((a, b) => a.d - b.d);
          this.nodes[n].links[lc] = this.select(sorted, m);
        }
      }
      ep = W.map((w) => w.i);
    }
    if (L > this.top) {
      this.top = L;
      this.entry = i;
    }
    return i;
  }
  search(q, k, ef) {
    this.comps = 0;
    const trace = [];
    let ep = [this.entry];
    for (let lc = this.top; lc > 0; lc--) {
      const r = this.layerSearch(q, ep, 1, lc, trace);
      ep = [r[0].i];
    }
    const res = this.layerSearch(q, ep, Math.max(ef || k, k), 0, trace);
    return { hits: res.slice(0, k), comps: this.comps, trace };
  }
};
function nqRecall(exact, approx) {
  const s = new Set(exact.map((h) => h.i));
  return exact.length ? approx.filter((h) => s.has(h.i)).length / exact.length : 1;
}
function nqKmeans(points, k, seed, iters) {
  const r = nqRand(seed || 3), P = points.map((p) => p.v || p), steps = [];
  const cent = [P[Math.floor(r() * P.length)].slice()];
  while (cent.length < k) {
    const d = P.map((p) => Math.min(...cent.map((c) => nqEuc(p, c))) ** 2), sum = d.reduce((s, x) => s + x, 0);
    let t = r() * sum, i = 0;
    while (i < d.length - 1 && t > d[i]) {
      t -= d[i];
      i++;
    }
    cent.push(P[i].slice());
  }
  let assign = P.map(() => -1);
  for (let it = 0; it < (iters || 20); it++) {
    const na = P.map((p) => {
      let b = 0, bd = Infinity;
      cent.forEach((c, j) => {
        const d = nqEuc(p, c);
        if (d < bd) {
          bd = d;
          b = j;
        }
      });
      return b;
    });
    const moved = na.filter((a, i) => a !== assign[i]).length;
    assign = na;
    cent.forEach((c, j) => {
      const mine = P.filter((_, i) => assign[i] === j);
      if (mine.length) cent[j] = c.map((_, d) => mine.reduce((s, p) => s + p[d], 0) / mine.length);
    });
    steps.push({ cent: cent.map((c) => c.slice()), assign: assign.slice(), moved });
    if (!moved) break;
  }
  return { cent, assign, steps };
}
function nqIvf(points, nlist, seed) {
  const km = nqKmeans(points, nlist, seed);
  const lists = km.cent.map(() => []);
  km.assign.forEach((a, i) => lists[a].push(i));
  return { cent: km.cent, lists, search(q, k, nprobe, metric) {
    const order = km.cent.map((c, j) => ({ j, d: nqEuc(q, c) })).sort((a, b) => a.d - b.d).slice(0, nprobe);
    let comps = km.cent.length;
    const f = NQ_METRIC[metric || "euclidean"].f, all = [];
    order.forEach((o) => lists[o.j].forEach((i) => {
      comps++;
      all.push({ i, d: f(points[i].v, q) });
    }));
    all.sort((a, b) => a.d - b.d || a.i - b.i);
    return { hits: all.slice(0, k), comps, probed: order.map((o) => o.j) };
  } };
}
var NqGraph = class {
  constructor() {
    this.nodes = /* @__PURE__ */ new Map();
    this.out = /* @__PURE__ */ new Map();
    this.inn = /* @__PURE__ */ new Map();
    this.edges = [];
  }
  addNode(id, label, props) {
    this.nodes.set(id, { id, label, props: props || {} });
    if (!this.out.has(id)) this.out.set(id, []);
    if (!this.inn.has(id)) this.inn.set(id, []);
    return this;
  }
  addEdge(a, type, b, props) {
    const e = { a, type, b, props: props || {} };
    this.edges.push(e);
    this.out.get(a).push(e);
    this.inn.get(b).push(e);
    return this;
  }
  nbrs(id, type, dir) {
    const o = dir === "in" ? [] : this.out.get(id).filter((e) => !type || e.type === type).map((e) => e.b);
    const i = dir === "out" ? [] : dir === "in" || dir === "both" ? this.inn.get(id).filter((e) => !type || e.type === type).map((e) => e.a) : [];
    return [...o, ...i];
  }
  /* breadth-first: the frontier at each hop, and how many edges were followed (index-free adjacency: each step reads
     only the node's own edge list) */
  bfs(start, type, maxHops, dir) {
    const dist = /* @__PURE__ */ new Map([[start, 0]]), layers = [[start]];
    let touched = 0, parent = /* @__PURE__ */ new Map();
    for (let h = 0; h < (maxHops || 9); h++) {
      const next = [];
      for (const n of layers[h]) {
        const ns = this.nbrs(n, type, dir || "out");
        touched += ns.length;
        for (const m of ns) {
          if (!dist.has(m)) {
            dist.set(m, h + 1);
            parent.set(m, n);
            next.push(m);
          }
        }
      }
      if (!next.length) break;
      layers.push(next);
    }
    return { layers, dist, touched, parent };
  }
  path(a, b, type, dir) {
    const r = this.bfs(a, type, 50, dir);
    if (!r.dist.has(b)) return null;
    const p = [b];
    while (p[0] !== a) p.unshift(r.parent.get(p[0]));
    return p;
  }
  /* friends of friends who are not already friends, ranked by mutual friends */
  suggest(id, type) {
    const mine = new Set(this.nbrs(id, type, "both"));
    const score = /* @__PURE__ */ new Map();
    for (const f of mine) for (const g of this.nbrs(f, type, "both")) {
      if (g === id || mine.has(g)) continue;
      score.set(g, (score.get(g) || []).concat(f));
    }
    return [...score.entries()].map(([n, via]) => ({ n, via, mutual: via.length })).sort((a, b) => b.mutual - a.mutual || (a.n < b.n ? -1 : 1));
  }
  degree(id) {
    return this.out.get(id).length + this.inn.get(id).length;
  }
  /* edges leaving a node in a direction: [{e, to}] */
  hop(id, type, dir) {
    const o = dir === "in" ? [] : this.out.get(id).filter((e) => !type || e.type === type).map((e) => ({ e, to: e.b }));
    const i = dir === "out" ? [] : this.inn.get(id).filter((e) => !type || e.type === type).map((e) => ({ e, to: e.a }));
    return [...o, ...i];
  }
  /* pattern matching as in Cypher: pattern = {vars:{p:'Person', m:'Movie'}, edges:[['p', 'ACTED_IN', 'm'], …]}.
     Binds the first variable by scanning its label, then follows edges from bound nodes. A relationship is used at most
     once per match (Cypher's relationship uniqueness). Returns the rows and, per start node, how many edges it read. */
  match(pat) {
    const vars = Object.keys(pat.vars), rows = [], starts = [];
    const ok = (v, id) => !pat.vars[v] || this.nodes.get(id).label === pat.vars[v];
    const order = [vars[0]], todo = pat.edges.slice(), plan = [];
    while (todo.length) {
      const i = todo.findIndex(([a2, , b2]) => order.includes(a2) || order.includes(b2));
      const [a, t, b] = todo.splice(i, 1)[0];
      const fwd = order.includes(a);
      plan.push({ from: fwd ? a : b, to: fwd ? b : a, type: t, dir: fwd ? "out" : "in" });
      [a, b].forEach((v) => {
        if (!order.includes(v)) order.push(v);
      });
    }
    for (const id of this.nodes.keys()) {
      if (!ok(vars[0], id)) continue;
      const st = { id, read: 0, rows: [] };
      starts.push(st);
      const go = (k, bind, used) => {
        if (k === plan.length) {
          const r = Object.assign({}, bind);
          r.$e = used.slice();
          rows.push(r);
          st.rows.push(r);
          return;
        }
        const s = plan[k];
        for (const { e, to } of this.hop(bind[s.from], s.type, s.dir)) {
          st.read++;
          if (used.includes(e) || !ok(s.to, to) || bind[s.to] != null && bind[s.to] !== to) continue;
          const was = bind[s.to];
          bind[s.to] = to;
          used.push(e);
          go(k + 1, bind, used);
          used.pop();
          if (was == null) delete bind[s.to];
        }
      };
      go(0, { [vars[0]]: id }, []);
    }
    return { rows, starts };
  }
  /* variable-length traversal with relationship uniqueness: every trail of 1..maxHops edges from start.
     Per hop: how many trails end there and how many distinct nodes they reach. */
  trails(start, type, maxHops, dir) {
    const per = Array.from({ length: maxHops }, () => ({ paths: 0, ends: /* @__PURE__ */ new Set(), first: null }));
    let read = 0;
    const go = (at, used, nodes) => {
      if (used.length === maxHops) return;
      for (const { e, to } of this.hop(at, type, dir || "both")) {
        read++;
        if (used.includes(e)) continue;
        const h = per[used.length];
        h.paths++;
        if (to !== start) h.ends.add(to);
        if (!h.first) h.first = nodes.concat(to);
        used.push(e);
        go(to, used, nodes.concat(to));
        used.pop();
      }
    };
    go(start, [], [start]);
    return { per: per.map((h) => ({ paths: h.paths, ends: [...h.ends], first: h.first })), read };
  }
  /* Dijkstra on a numeric edge property, both directions (roads). Returns the order nodes were settled in. */
  dijkstra(a, prop, type) {
    const dist = /* @__PURE__ */ new Map([[a, 0]]), parent = /* @__PURE__ */ new Map(), done = /* @__PURE__ */ new Set(), order = [];
    let read = 0;
    while (true) {
      let u = null;
      for (const [n, d] of dist) if (!done.has(n) && (u === null || d < dist.get(u) || d === dist.get(u) && n < u)) u = n;
      if (u === null) break;
      done.add(u);
      const front = [];
      for (const { e, to } of this.hop(u, type, "both")) {
        read++;
        const nd = dist.get(u) + e.props[prop];
        if (!done.has(to) && (!dist.has(to) || nd < dist.get(to))) {
          dist.set(to, nd);
          parent.set(to, u);
          front.push(to);
        }
      }
      order.push({ n: u, d: dist.get(u), relaxed: front });
    }
    return { order, dist, parent, read, path: (b) => {
      if (!dist.has(b)) return null;
      const p = [b];
      while (p[0] !== a) p.unshift(parent.get(p[0]));
      return p;
    } };
  }
  /* connected components, ignoring direction, over the given relationship types */
  components(types) {
    const seen = /* @__PURE__ */ new Set(), out = [];
    for (const id of this.nodes.keys()) {
      if (seen.has(id)) continue;
      const comp = [id];
      seen.add(id);
      for (let i = 0; i < comp.length; i++) for (const { e, to } of this.hop(comp[i], null, "both")) {
        if (types && !types.includes(e.type)) continue;
        if (!seen.has(to)) {
          seen.add(to);
          comp.push(to);
        }
      }
      out.push(comp);
    }
    return out;
  }
  /* PageRank by power iteration on out-edges. Pages without out-links share their rank with every page (as NetworkX
     does). Returns the rank after each iteration, starting with the uniform guess. */
  pagerank(d, iters, type) {
    const ids = [...this.nodes.keys()], N = ids.length;
    let r = new Map(ids.map((x) => [x, 1 / N]));
    const hist = [r];
    for (let it = 0; it < iters; it++) {
      const nx = new Map(ids.map((x) => [x, (1 - d) / N]));
      let dang = 0;
      for (const u of ids) {
        const outs = this.nbrs(u, type, "out");
        if (!outs.length) {
          dang += r.get(u);
          continue;
        }
        for (const v of outs) nx.set(v, nx.get(v) + d * r.get(u) / outs.length);
      }
      ids.forEach((x) => nx.set(x, nx.get(x) + d * dang / N));
      r = nx;
      hist.push(r);
    }
    return hist;
  }
};
function nqSeries(n, seed, stepSec) {
  const r = nqRand(seed || 5);
  let v = 21;
  const out = [];
  for (let i = 0; i < n; i++) {
    v += (r() - 0.5) * 0.8 + Math.sin(i / 12) * 0.15;
    out.push({ t: i * (stepSec || 60), v: Math.round(v * 10) / 10 });
  }
  return out;
}
function nqBucket(points, sizeSec, fn) {
  const m = /* @__PURE__ */ new Map();
  points.forEach((p) => {
    const b = Math.floor(p.t / sizeSec) * sizeSec;
    (m.get(b) || m.set(b, []).get(b)).push(p.v);
  });
  return [...m.entries()].map(([t, vs]) => ({ t, n: vs.length, v: fn === "max" ? Math.max(...vs) : fn === "min" ? Math.min(...vs) : Math.round(vs.reduce((s, x) => s + x, 0) / vs.length * 100) / 100 }));
}
function nqDeltaOfDelta(ts) {
  const d = ts.map((t, i) => i ? t - ts[i - 1] : t);
  return d.map((x, i) => i < 2 ? x : x - d[i - 1]);
}

// src/js/41-nosql-0-kit.js
import { esc } from "lr-shell";
var NQ_SIMS = {};
var NQ_ENGINES = {
  doc: { name: "Document engine", real: "Runs your queries on Learners Room's document engine, which follows MongoDB's documented query semantics and is tested against an independent implementation (mingo). It is not a MongoDB server." },
  redis: { name: "Redis model", real: "Runs your commands on a Redis model whose replies are tested against a real Redis 7 server. Memory sizes are simplified (a fixed overhead per key). It is not a Redis server." },
  ddb: { name: "DynamoDB model", real: "Runs your requests on a DynamoDB model that follows AWS's documented key, expression, index and capacity rules, tested against moto (an AWS emulator). Which partition an item lands on is this model's own hash. It is not DynamoDB." },
  dist: { name: "Cluster model", real: "A deterministic model of machines, messages and failures. Tokens use Cassandra's real Murmur3 hash; network delays are stated assumptions. The same settings always replay the same way." },
  vector: { name: "Vector maths", real: "Real distance calculations, exact search and real HNSW and IVF indexes on the points shown. The small vectors are built by hand so you can read every number; real embedding models output hundreds of numbers." },
  graph: { name: "Graph model", real: "A real property graph and real traversals on the people and edges shown. Counts are edges actually followed." },
  ts: { name: "Time-series model", real: "Real bucketing, downsampling and encoding on a seeded series of readings." },
  calc: { name: "Capacity model", real: "Arithmetic from stated assumptions (shown below the stage). Not a benchmark." }
};
var nqPct = (x, W) => (100 * x / W).toFixed(3) + "%";
function nqMachine(m, W, H) {
  const cls = ["nq-m", "k-" + (m.kind || "node"), ...m.st ? String(m.st).split(" ").map((s) => "st-" + s) : []].join(" ");
  return `<div class="${cls}" data-node="${nqEsc(m.id)}" data-k="m-${nqEsc(m.id)}" style="left:${nqPct(m.x, W)};top:${nqPct(m.y, H)};${m.w ? `--mw:${m.w};` : ""}">
    <div class="nq-mh"><span class="nq-mi" aria-hidden="true">${NQ_GLYPH[m.kind || "node"] || ""}</span><b>${nqEsc(m.title || m.id)}</b>${m.tag ? `<em>${nqEsc(m.tag)}</em>` : ""}</div>
    ${m.body ? `<div class="nq-mb">${m.body}</div>` : ""}${m.sub ? `<div class="nq-ms">${m.sub}</div>` : ""}</div>`;
}
var NQ_GLYPH = {
  client: '<svg viewBox="0 0 20 20"><rect x="3" y="4" width="14" height="10" rx="1.5"/><path d="M7 17h6M10 14v3"/></svg>',
  app: '<svg viewBox="0 0 20 20"><rect x="3" y="3" width="14" height="14" rx="2"/><path d="M7 8l-2 2 2 2M13 8l2 2-2 2"/></svg>',
  node: '<svg viewBox="0 0 20 20"><ellipse cx="10" cy="5" rx="6" ry="2.2"/><path d="M4 5v10c0 1.2 2.7 2.2 6 2.2s6-1 6-2.2V5M4 10c0 1.2 2.7 2.2 6 2.2s6-1 6-2.2"/></svg>',
  db: '<svg viewBox="0 0 20 20"><ellipse cx="10" cy="5" rx="6" ry="2.2"/><path d="M4 5v10c0 1.2 2.7 2.2 6 2.2s6-1 6-2.2V5M4 10c0 1.2 2.7 2.2 6 2.2s6-1 6-2.2"/></svg>',
  cache: '<svg viewBox="0 0 20 20"><path d="M11 2L4 11h5l-1 7 7-9h-5z"/></svg>',
  coord: '<svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="3"/><path d="M10 2v4M10 14v4M2 10h4M14 10h4"/></svg>',
  shard: '<svg viewBox="0 0 20 20"><rect x="3" y="3" width="6" height="6" rx="1"/><rect x="11" y="3" width="6" height="6" rx="1"/><rect x="3" y="11" width="6" height="6" rx="1"/><rect x="11" y="11" width="6" height="6" rx="1"/></svg>'
};
function nqWires(ms, links, W, H) {
  const at = {};
  ms.forEach((m) => at[m.id] = m);
  return `<svg class="nq-wires" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${links.map(([a, b, c]) => {
    const A = at[a], B = at[b];
    if (!A || !B) return "";
    return `<line class="${c || ""}" x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}"/>`;
  }).join("")}</svg>`;
}
function nqStage(W, H, ms, links, extra) {
  return `<div class="nq-sc" style="--W:${W};--H:${H}" data-w="${W}" data-h="${H}">${nqWires(ms, links || [], W, H)}${ms.map((m) => nqMachine(m, W, H)).join("")}${extra || ""}</div>`;
}
function nqDocCard(doc, o = {}) {
  const hi = new Set(o.hi || []), dim = o.dim;
  const val = (v, path, d) => {
    if (v === null) return '<span class="nq-null">null</span>';
    if (v instanceof Date) return `<span class="nq-date">${nqEsc(v.toISOString().slice(0, 10))}</span>`;
    if (v && v.$oid) return `<span class="nq-oid" title="ObjectId('${v.$oid}')">…${nqEsc(v.$oid.slice(-6))}</span>`;
    if (Array.isArray(v)) {
      if (v.length && v.every((x) => x === null || typeof x !== "object")) return `<span class="nq-arr">[${v.map((x) => val(x, path, d + 1)).join(", ")}]</span>`;
      return `<div class="nq-sub nq-arrb">${v.map((x, i) => `<div class="nq-fld${hi.has(path + "." + i) ? " hi" : ""}"><span class="nq-k">${i}</span>${val(x, path + "." + i, d + 1)}</div>`).join("")}</div>`;
    }
    if (typeof v === "object") return `<div class="nq-sub">${Object.entries(v).map(([k, x]) => fld(k, x, path ? path + "." + k : k, d + 1)).join("")}</div>`;
    if (typeof v === "string") return `<span class="nq-str">"${nqEsc(v.length > 26 ? v.slice(0, 25) + "…" : v)}"</span>`;
    if (typeof v === "boolean") return `<span class="nq-bool">${v}</span>`;
    return `<span class="nq-num">${nqEsc(v)}</span>`;
  };
  const fld = (k, v, path, d) => `<div class="nq-fld${hi.has(path) ? " hi" : ""}${o.newPaths && o.newPaths.includes(path) ? " new" : ""}"><span class="nq-k">${nqEsc(k)}</span>${val(v, path, d)}</div>`;
  return `<div class="nq-doc${o.cls ? " " + o.cls : ""}${dim ? " dim" : ""}"${o.k ? ` data-k="${nqEsc(o.k)}"` : ""}>${o.title ? `<div class="nq-doc-t">${nqEsc(o.title)}</div>` : ""}${Object.entries(doc).filter(([k]) => !(o.hideId && k === "_id")).map(([k, v]) => fld(k, v, k, 0)).join("")}</div>`;
}
function nqTable(cols, rows, o = {}) {
  return `<table class="nq-tab${o.cls ? " " + o.cls : ""}">${o.cap ? `<caption>${o.cap}</caption>` : ""}<thead><tr>${cols.map(([, t]) => `<th scope="col">${nqEsc(t)}</th>`).join("")}</tr></thead>
    <tbody>${rows.map((r) => `<tr${r._k ? ` data-k="${nqEsc(r._k)}"` : ""} class="${r._c || ""}">${cols.map(([k]) => `<td>${r[k] === void 0 ? '<span class="nq-null">–</span>' : nqEsc(r[k])}</td>`).join("")}</tr>`).join("")}${!rows.length ? `<tr><td colspan="${cols.length}" class="nq-empty">${o.empty || "no rows"}</td></tr>` : ""}</tbody></table>`;
}
var nqChip = (t, tone) => `<span class="nq-chip${tone ? " t-" + tone : ""}">${t}</span>`;

// src/js/41-nosql-1-found.js
import { esc as esc2 } from "lr-shell";
var NQ_CAP = 1e4;
function nqQueueMs(load, cap) {
  const r = load / cap;
  return r >= 1 ? null : 1 / (1 - r);
}
NQ_SIMS["why-nosql"] = {
  title: "One database server, then many",
  engine: "calc",
  controls: [
    { k: "act", type: "seg", label: "Set-up", opts: [["one", "One big server"], ["many", "Spread over nodes"]], def: "one" },
    { k: "traffic", type: "range", label: "Writes a second at peak", min: 2e3, max: 8e4, step: 2e3, def: 4e4, fmt: nqFmt },
    { k: "nodes", type: "range", label: "Nodes (spread set-up)", min: 2, max: 12, def: 5 }
  ],
  run(p) {
    const steps = [], ramp = [0.1, 0.25, 0.5, 0.75, 1].map((f) => Math.round(p.traffic * f / 100) * 100);
    const users = Array.from({ length: 600 }, (_, i) => "user" + i);
    const share = (n) => {
      const c = new Array(n).fill(0);
      users.forEach((u) => c[nqFnv(u) % n]++);
      return c.map((x) => x / users.length);
    };
    const assume = `Assumption: one server takes ${nqFmt(NQ_CAP)} writes a second; one write needs 1 ms of work, and waiting grows as 1 ÷ (1 − busy share).`;
    if (p.act === "one") {
      ramp.forEach((load, i) => {
        const ms = nqQueueMs(load, NQ_CAP), drop = Math.max(0, load - NQ_CAP), util = Math.min(1, load / NQ_CAP);
        steps.push({
          note: ms ? `${nqFmt(load)} writes a second. The one server is ${Math.round(util * 100)}% busy and each write waits about ${ms.toFixed(1)} ms.` : !drop ? `${nqFmt(load)} writes a second: exactly what the server can take. It is 100% busy, so any small burst makes the queue grow without end.` : `${nqFmt(load)} writes a second, but the server can take only ${nqFmt(NQ_CAP)}. ${nqFmt(drop)} writes a second have nowhere to go: they queue, time out and fail.`,
          why: i === 0 ? "Every write goes to the same machine, because one machine holds all the data." : ms && util > 0.7 ? "Waiting grows fast near the limit: at 90% busy a write waits ten times as long as when idle." : !ms ? "A bigger machine only moves the wall. At some size there is no bigger machine to buy." : "",
          view: { act: "one", load, util, ms, drop, nodes: [{ id: "db", load, cap: NQ_CAP }], msgs: Array.from({ length: Math.min(6, 2 + i) }, (_, j) => ({ from: "app", to: "db", kind: !ms && j > 2 ? "lost" : "write" })) },
          metrics: [["Writes a second", nqFmt(load)], ["Server busy", Math.round(util * 100) + "%", util > 0.85 ? "bad" : ""], ["Wait per write", ms ? ms.toFixed(1) + " ms" : "unbounded", ms ? "" : "bad"], ["Failing writes a second", nqFmt(drop), drop ? "bad" : ""]],
          deep: assume,
          kind: ms ? "info" : "fail"
        });
      });
    } else {
      const sh = share(p.nodes);
      ramp.forEach((load, i) => {
        const per = sh.map((s) => s * load), worst = Math.max(...per), ms = nqQueueMs(worst, NQ_CAP), drop = per.reduce((s, x) => s + Math.max(0, x - NQ_CAP), 0);
        steps.push({
          note: i === 0 ? `${p.nodes} nodes. Each user's data lives on one node, picked by hashing the user's id, so each node gets about 1/${p.nodes} of the writes.` : drop ? `${nqFmt(load)} writes a second. The busiest node gets ${nqFmt(Math.round(worst))}, past its ${nqFmt(NQ_CAP)}: add nodes.` : `${nqFmt(load)} writes a second spread over ${p.nodes} nodes. The busiest node takes ${nqFmt(Math.round(worst))} and a write waits about ${ms.toFixed(1)} ms.`,
          why: i === 0 ? "Hashing spreads users evenly without anyone choosing where each user goes." : "No node holds everything, so no node takes every write. Adding a node adds capacity.",
          view: { act: "many", load, nodes: per.map((l, j) => ({ id: "n" + (j + 1), load: l, cap: NQ_CAP })), msgs: Array.from({ length: Math.min(p.nodes, 6) }, (_, j) => ({ from: "app", to: "n" + (j + 1), kind: "write" })) },
          metrics: [["Writes a second", nqFmt(load)], ["Busiest node", nqFmt(Math.round(worst))], ["Its wait per write", ms ? ms.toFixed(1) + " ms" : "unbounded", ms ? "" : "bad"], ["Failing writes a second", nqFmt(Math.round(drop)), drop ? "bad" : ""], ["Users on the busiest node", Math.round(Math.max(...sh) * 600) + " of 600"]],
          deep: assume + " Users are 600 ids hashed with FNV-1a; real systems hash too (MongoDB, Cassandra and DynamoDB each have their own function).",
          kind: drop ? "fail" : "ok"
        });
      });
      steps.push({ note: `The cost of spreading: a question about many users at once (say, "the 10 newest sign-ups") now has to ask all ${p.nodes} nodes and merge the answers. NoSQL designs avoid such questions or plan for them.`, view: { act: "many", load: p.traffic, nodes: sh.map((s, j) => ({ id: "n" + (j + 1), load: s * p.traffic, cap: NQ_CAP })), fan: true, msgs: sh.map((_, j) => ({ from: "app", to: "n" + (j + 1), kind: "read" })) }, metrics: [["Nodes one cross-user query asks", p.nodes + " of " + p.nodes]], deep: "This is why the rest of the module keeps asking: which questions will the application ask, and can each be answered by one partition?" });
    }
    return { steps };
  },
  draw(v) {
    const W = 1e3, H = 460, n = v.nodes.length;
    const ms = [{ id: "app", kind: "app", x: 500, y: 70, title: "Your app", body: `<span class="nq-big tnum">${nqFmt(v.load)}</span><span class="nq-unit">writes a second</span>` }];
    v.nodes.forEach((d, j) => {
      const x = n === 1 ? 500 : 80 + j * (840 / (n - 1)), u = d.load / d.cap;
      ms.push({
        id: d.id,
        kind: "db",
        x,
        y: 330,
        w: n === 1 ? 1.4 : n > 8 ? 0.8 : 1,
        title: n === 1 ? "Database server" : d.id,
        st: u > 1 ? "bad" : u > 0.85 ? "hot" : v.fan ? "cur" : "ok",
        body: `<div class="nq-gauge${u > 1 ? " over" : u > 0.85 ? " hot" : ""}"><i style="width:${Math.min(100, u * 100).toFixed(1)}%"></i></div><span class="nq-unit tnum">${nqFmt(Math.round(d.load))}/s · ${Math.round(u * 100)}%</span>`
      });
    });
    return nqStage(W, H, ms, v.nodes.map((d) => ["app", d.id, d.load > d.cap ? "bad" : "on"])) + (v.act === "one" && v.drop ? `<p class="nq-cap t-bad">${nqFmt(v.drop)} writes a second fail</p>` : "");
  }
};
var NQ_BLOG = {
  users: [{ id: "u1", name: "Ada" }, { id: "u2", name: "Bo" }, { id: "u3", name: "Cy" }],
  posts: [{ id: "p1", author: "u1", title: "Hello" }, { id: "p2", author: "u2", title: "Caching" }, { id: "p3", author: "u1", title: "Indexes" }, { id: "p4", author: "u3", title: "Queues" }],
  comments: [{ id: "c1", post: "p1", by: "u2", text: "Nice" }, { id: "c2", post: "p2", by: "u1", text: "+1" }, { id: "c3", post: "p2", by: "u3", text: "TTL?" }, { id: "c4", post: "p2", by: "u2", text: "Yes" }, { id: "c5", post: "p3", by: "u2", text: "B-tree?" }, { id: "c6", post: "p4", by: "u1", text: "Retry" }, { id: "c7", post: "p4", by: "u2", text: "DLQ" }, { id: "c8", post: "p1", by: "u3", text: "Hi" }]
};
function nqBlogDocs() {
  const nm = (id) => NQ_BLOG.users.find((u) => u.id === id).name;
  return NQ_BLOG.posts.map((p) => ({ _id: p.id, title: p.title, author: { id: p.author, name: nm(p.author) }, comments: NQ_BLOG.comments.filter((c) => c.post === p.id).map((c) => ({ by: { id: c.by, name: nm(c.by) }, text: c.text })) }));
}
NQ_SIMS["sql-vs-nosql"] = {
  title: "The same blog in tables and in documents",
  engine: "doc",
  controls: [
    { k: "q", type: "seg", label: "The question", opts: [["page", "Show post p2"], ["user", "All of Bo's comments"], ["rename", "Bo renames to Bea"]], def: "page" },
    { k: "store", type: "seg", label: "Stored as", opts: [["sql", "Tables (SQL)"], ["doc", "Documents"]], def: "sql" }
  ],
  run(p) {
    const steps = [];
    const T = { users: NQ_BLOG.users.map((x) => ({ ...x })), posts: NQ_BLOG.posts.map((x) => ({ ...x })), comments: NQ_BLOG.comments.map((x) => ({ ...x })) };
    const coll = new NqCollection("posts");
    coll.insertMany(nqBlogDocs());
    const docs = () => coll.docs.map((d) => nqClone(d));
    if (p.store === "sql") {
      const hl = { users: [], posts: [], comments: [] }, push = (note, extra) => steps.push({ note, view: { store: "sql", T: JSON.parse(JSON.stringify(T)), hl: JSON.parse(JSON.stringify(hl)), ...extra }, ...extra && extra.meta });
      let rows = 0, seeks = 0;
      push("Three tables. Each fact is written once: a user's name lives only in users, and other rows point to it by id.", { meta: { log: [["-- users(id, name), posts(id, author, title), comments(id, post, by, text)", ""]] } });
      if (p.q === "page") {
        seeks++;
        rows++;
        hl.posts.push("p2");
        push("Look up post p2 by its primary key: one index seek, one row.", { meta: { metrics: [["Index seeks", seeks], ["Rows read", rows]], log: [["SELECT * FROM posts WHERE id = 'p2';", "1 row"]] } });
        seeks++;
        rows++;
        hl.users.push("u2");
        push("Its author is u2: a second seek, into users.", { meta: { metrics: [["Index seeks", seeks], ["Rows read", rows]], log: [["… JOIN users ON users.id = posts.author", "Bo"]] } });
        const cs = T.comments.filter((c) => c.post === "p2");
        seeks++;
        rows += cs.length;
        cs.forEach((c) => hl.comments.push(c.id));
        push(`Its comments: a seek on the comments(post) index, then ${cs.length} rows.`, { meta: { metrics: [["Index seeks", seeks], ["Rows read", rows]], log: [["… JOIN comments ON comments.post = posts.id", cs.length + " rows"]] } });
        const who = [...new Set(cs.map((c) => c.by))];
        seeks += who.length;
        rows += who.length;
        who.forEach((u) => hl.users.push(u));
        push(`Each comment shows its writer's name, so ${who.length} more seeks into users. The page needed ${seeks} seeks across 3 tables, joined into one answer.`, { meta: { metrics: [["Index seeks", seeks], ["Rows read", rows], ["Tables touched", 3]], log: [["… JOIN users AS w ON w.id = comments.by", who.length + " rows"]] } });
      } else if (p.q === "user") {
        const cs = T.comments.filter((c) => c.by === "u2");
        seeks++;
        rows += cs.length;
        cs.forEach((c) => hl.comments.push(c.id));
        push(`With an index on comments(by), Bo's comments are one seek away: ${cs.length} rows, wherever the posts are.`, { meta: { metrics: [["Index seeks", seeks], ["Rows read", rows]], log: [["SELECT * FROM comments WHERE by = 'u2';", cs.length + " rows"]] } });
        push("Tables answer questions nobody planned for: any column can get an index, and joins combine anything with anything.", { meta: { metrics: [["Index seeks", seeks], ["Rows read", rows]] } });
      } else {
        T.users.find((u) => u.id === "u2").name = "Bea";
        hl.users.push("u2");
        rows++;
        seeks++;
        push("Bo becomes Bea: one row in users changes. Every page that joins to users shows the new name at once.", { meta: { metrics: [["Rows changed", 1]], log: [["UPDATE users SET name = 'Bea' WHERE id = 'u2';", "UPDATE 1"]] } });
      }
    } else {
      const push = (note, hi, extra) => steps.push({ note, view: { store: "doc", docs: docs(), hi: hi || {} }, ...extra });
      push("One document per post. The author's name and every comment (with its writer's name) are copied inside it, shaped like the page that shows it.", {}, { log: [["db.posts.findOne()", nqShow(coll.docs[0])]] });
      if (p.q === "page") {
        const e = coll.explain({ _id: "p2" });
        push("Show post p2: one read by _id returns the whole page. No joins.", { p2: ["title", "author", "comments"] }, { log: [['db.posts.findOne({ _id: "p2" })', "1 document"]], metrics: [["Documents read", e.executionStats.totalDocsExamined], ["Index keys read", e.executionStats.totalKeysExamined], ["Plan", e.winningPlan.inputStage ? "IXSCAN _id_" : "COLLSCAN"]] });
      } else if (p.q === "user") {
        const e = coll.explain({ "comments.by.id": "u2" }), found = coll.find({ "comments.by.id": "u2" });
        const hi = {};
        found.forEach((d) => hi[d._id] = d.comments.map((c, i) => c.by.id === "u2" ? "comments." + i : null).filter(Boolean));
        push(`Bo's comments are spread through ${found.length} posts. With no index on comments.by.id, every post document has to be read.`, hi, { log: [['db.posts.find({ "comments.by.id": "u2" })', found.length + " documents"]], metrics: [["Documents read", e.executionStats.totalDocsExamined, "bad"], ["Documents returned", e.executionStats.nReturned], ["Plan", "COLLSCAN", "bad"]] });
        coll.createIndex({ "comments.by.id": 1 });
        const e2 = coll.explain({ "comments.by.id": "u2" });
        push(`Add a multikey index on comments.by.id and it drops to ${e2.executionStats.totalDocsExamined} documents read. Documents can be indexed too, but each new question needs its own plan.`, hi, { log: [['db.posts.createIndex({ "comments.by.id": 1 })', "comments.by.id_1"]], metrics: [["Documents read", e2.executionStats.totalDocsExamined], ["Index keys read", e2.executionStats.totalKeysExamined], ["Plan", "IXSCAN comments.by.id_1"]] });
      } else {
        const a = coll.updateMany({ "author.id": "u2" }, { $set: { "author.name": "Bea" } });
        const b = coll.updateMany({ "comments.by.id": "u2" }, { $set: { "comments.$[c].by.name": "Bea" } }, { arrayFilters: [{ "c.by.id": "u2" }] });
        const hi = {};
        coll.docs.forEach((d) => {
          const h = [];
          if (d.author.id === "u2") h.push("author.name");
          d.comments.forEach((c, i) => {
            if (c.by.id === "u2") h.push("comments." + i + ".by.name");
          });
          if (h.length) hi[d._id] = h;
        });
        const copies = Object.values(hi).reduce((s, h) => s + h.length, 0);
        push(`Bo becomes Bea. The name was copied into ${copies} places across ${Object.keys(hi).length} documents, and every copy has to be found and changed.`, hi, { log: [['db.posts.updateMany({ "author.id": "u2" }, { $set: { "author.name": "Bea" } })', `matched ${a.matchedCount}, modified ${a.modifiedCount}`], ['db.posts.updateMany({ "comments.by.id": "u2" },\n  { $set: { "comments.$[c].by.name": "Bea" } },\n  { arrayFilters: [{ "c.by.id": "u2" }] })', `matched ${b.matchedCount}, modified ${b.modifiedCount}`]], metrics: [["Copies of the name", copies, "warn"], ["Documents changed", a.modifiedCount + b.modifiedCount]] });
        push("That is the price of copying data to make reads fast. Many apps accept it for names that rarely change, or keep only the id and look the name up.", hi, {});
      }
    }
    return { steps };
  },
  draw(v) {
    if (v.store === "sql") {
      const t = (name, cols, rows) => `<div class="nq-tbox"><div class="nq-tname">${name}</div>${nqTable(cols, rows.map((r) => ({ ...r, _k: name + r.id, _c: v.hl[name].includes(r.id) ? "hi" : "" })))}</div>`;
      return `<div class="nq-tables">${t("users", [["id", "id"], ["name", "name"]], v.T.users)}${t("posts", [["id", "id"], ["author", "author"], ["title", "title"]], v.T.posts)}${t("comments", [["id", "id"], ["post", "post"], ["by", "by"], ["text", "text"]], v.T.comments)}</div>`;
    }
    return `<div class="nq-docs">${v.docs.map((d) => nqDocCard(d, { k: "d" + d._id, hi: v.hi[d._id] || [], dim: Object.keys(v.hi).length && !v.hi[d._id] })).join("")}</div>`;
  }
};
NQ_SIMS["document-db"] = {
  title: "A collection of documents",
  engine: "doc",
  controls: [
    { k: "doc", type: "text", label: "Insert a document", def: '{ name: "Lin", address: { city: "Pune", zip: "411001" }, langs: ["Go", "SQL"] }' },
    { k: "filter", type: "text", label: "Then find", def: '{ "address.city": "Pune" }' }
  ],
  run(p) {
    const c = new NqCollection("people"), steps = [];
    const seed = [{ name: "Ana", age: 31, address: { city: "Lagos" } }, { name: "Ben", address: { city: "Pune", zip: "411002" }, langs: ["Java"] }, { name: "Cy", age: 24, pets: [{ kind: "cat", name: "Mo" }] }];
    steps.push({ note: "An empty collection called people. Unlike a table, it has no columns to declare first.", view: { docs: [] }, log: [['db.createCollection("people")', "{ ok: 1 }"]] });
    seed.forEach((d) => {
      const r = c.insertOne(d);
      steps.push({ note: `Insert ${d.name}. ${d.address && d.pets ? "" : d.pets ? "This one has a list of pets, each a small document of its own." : d.langs ? "This one has a zip code and a list of languages; the others do not, and that is fine." : "A document is a set of fields; a field can hold a value, a list, or another document."} MongoDB gives it a unique _id.`, view: { docs: c.docs.map(nqClone), fresh: String(r.insertedId.$oid) }, log: [[`db.people.insertOne(${nqShow(d, 0)})`, `{ acknowledged: true, insertedId: ObjectId("${r.insertedId.$oid}") }`]], metrics: [["Documents", c.docs.length]] });
    });
    const mine = nqTry(() => nqParse(p.doc));
    if (mine.err !== void 0 || typeof mine !== "object" || Array.isArray(mine)) steps.push({ note: `Your document could not be read: ${esc2(mine.err || "it must be a { … } document")}. Fix it in Inputs and press Run.`, view: { docs: c.docs.map(nqClone) }, log: [["db.people.insertOne(…)", "SyntaxError: " + (mine.err || "not a document"), "bad"]], kind: "fail" });
    else {
      const r = nqTry(() => c.insertOne(mine));
      steps.push(r.err ? { note: "The insert failed: " + esc2(r.err), view: { docs: c.docs.map(nqClone) }, log: [[`db.people.insertOne(${nqShow(mine, 0)})`, r.err, "bad"]], kind: "fail" } : { note: "Your document goes in as it is. Its shape did not need to match the others.", view: { docs: c.docs.map(nqClone), fresh: r.insertedId.$oid || String(r.insertedId) }, log: [[`db.people.insertOne(${nqShow(mine, 0)})`, `{ acknowledged: true, insertedId: ${nqShow(r.insertedId)} }`]], metrics: [["Documents", c.docs.length], ["BSON size of yours", nqBson(c.docs[c.docs.length - 1]).size + " bytes"]] });
    }
    const f = nqTry(() => nqParse(p.filter));
    if (f.err !== void 0 || typeof f !== "object") steps.push({ note: "Your filter could not be read: " + esc2(f.err || "it must be a { … } document"), view: { docs: c.docs.map(nqClone) }, kind: "fail" });
    else {
      const res = nqTry(() => c.find(f));
      if (res.err) steps.push({ note: "The query failed: " + esc2(res.err), view: { docs: c.docs.map(nqClone) }, log: [[`db.people.find(${nqShow(f, 0)})`, res.err, "bad"]], kind: "fail" });
      else {
        const ids = new Set(res.map((d) => JSON.stringify(d._id))), paths = Object.keys(f).filter((k) => k[0] !== "$");
        const e = c.explain(f);
        steps.push({
          note: `find(${esc2(nqShow(f, 0))}) checks every document${paths.some((x) => x.includes(".")) ? " and reaches inside nested documents with the dotted path" : ""}. ${res.length} match${res.length === 1 ? "es" : ""}.${c.docs.some((d) => paths.some((k) => nqGet(d, k) === void 0)) ? " Documents without the field simply do not match." : ""}`,
          view: { docs: c.docs.map(nqClone), match: [...ids], paths },
          log: [[`db.people.find(${nqShow(f, 0)})`, res.length ? res.map((d) => nqShow(d, 0)).join("\n") : "(no documents)"]],
          metrics: [["Matched", res.length], ["Documents examined", e.executionStats.totalDocsExamined], ["Plan", e.winningPlan.stage === "COLLSCAN" ? "COLLSCAN (no index yet)" : "IXSCAN"]]
        });
      }
    }
    return { steps };
  },
  draw(v) {
    if (!v.docs.length) return `<div class="nq-empty-c">people · 0 documents</div>`;
    const m = v.match ? new Set(v.match) : null;
    return `<div class="nq-docs">${v.docs.map((d) => {
      const k = JSON.stringify(d._id);
      return nqDocCard(d, { k: "d" + k, hi: m && m.has(k) ? v.paths : [], dim: m && !m.has(k), cls: v.fresh && d._id && (d._id.$oid === v.fresh || String(d._id) === v.fresh) ? "fresh" : m && m.has(k) ? "match" : "" });
    }).join("")}</div>`;
  }
};
NQ_SIMS["key-value-db"] = {
  title: "Keys, values and hash buckets",
  engine: "redis",
  controls: [{ k: "cmds", type: "text", label: "Commands (separate with ;)", def: 'SET user:7 Ada; SET user:9 Bo; SET cart:7 "3 items"; GET user:7; GET user:4; KEYS user:*' }],
  run(p) {
    const r = new NqRedis(), B = 8, steps = [];
    const view = (hot, ok, scan) => ({ buckets: Array.from({ length: B }, (_, b) => [...r.db.keys()].filter((k) => nqFnv(k) % B === b).map((k) => ({ k, v: r.db.get(k).type === "string" ? r.db.get(k).v : r.db.get(k).type }))), hot, ok, scan });
    steps.push({ note: `A key-value store is a giant dictionary. This one has ${B} buckets; a key's hash picks its bucket, so finding a key never needs a search.`, view: view() });
    const cmds = String(p.cmds).split(";").map((s) => s.trim()).filter(Boolean).slice(0, 14);
    let gets = 0;
    for (const line of cmds) {
      const out = r.run(line), argv = nqTry(() => nqRSplit(line), []), cmd = (argv[0] || "").toUpperCase(), key = argv[1];
      const reply = out.ok ? nqRShow(out.v) : "(error) " + out.err;
      if (cmd === "KEYS") {
        steps.push({ note: `${esc2(line)} has no bucket to go to: it has to look at every key in every bucket. Fine for 4 keys; a production store with millions blocks while it does this.`, view: { ...view(null, null, true) }, log: [[line, reply, out.ok ? "" : "bad"]], metrics: [["Keys looked at", r.db.size, "warn"], ["Buckets visited", B + " of " + B]] });
        continue;
      }
      if (!key || !out.ok) {
        steps.push({ note: out.ok ? esc2(line) : `That command failed: ${esc2(out.err)}`, view: view(), log: [[line, reply, out.ok ? "" : "bad"]], kind: out.ok ? "info" : "fail" });
        continue;
      }
      const b = nqFnv(key) % B;
      if (cmd === "GET") gets++;
      steps.push({
        note: cmd === "GET" ? out.v === null ? `GET ${esc2(key)}: hash it, go to bucket ${b}, and it is not there. The answer is nil, found just as fast.` : `GET ${esc2(key)}: hash it, go straight to bucket ${b}, and the value is ${esc2(out.v)}. One step, however many keys there are.` : `${cmd} ${esc2(key)}: the hash of "${esc2(key)}" picks bucket ${b}.`,
        view: view(b, out.ok && out.v !== null),
        log: [[line, reply]],
        metrics: [["Bucket", b], ["FNV-1a hash", nqFnv(key)], ["Keys stored", r.db.size]]
      });
    }
    steps.push({ note: 'The value is opaque to the store: it cannot answer "which users are named Ada?" without reading everything. You choose keys that match the questions you will ask.', view: view() });
    return { steps };
  },
  draw(v) {
    return `<div class="nq-buckets">${v.buckets.map((b, i) => `<div class="nq-bk${v.hot === i ? v.ok ? " hit" : " miss" : ""}${v.scan ? " scan" : ""}" data-node="b${i}"><span class="nq-bkn">bucket ${i}</span>${b.map((x) => `<span class="nq-kv" data-k="kv-${nqEsc(x.k)}"><b>${nqEsc(x.k)}</b><span>${nqEsc(x.v)}</span></span>`).join("") || '<span class="nq-null">empty</span>'}</div>`).join("")}</div>`;
  }
};
NQ_SIMS["wide-column-db"] = {
  title: "Partitions and clustering columns",
  engine: "dist",
  controls: [{ k: "q", type: "seg", label: "Query", opts: [["range", "Sensor s2, 10:00 to 10:20"], ["latest", "Latest reading of s4"], ["temp", "Any reading above 24°"]], def: "range" }],
  run(p) {
    const nodes = ["A", "B", "C", "D"], ring = nqRing(nodes, { vnodes: 4 }), r = nqRand(4);
    const rows = [];
    ["s1", "s2", "s3", "s4", "s5", "s6"].forEach((s) => {
      for (let m = 0; m < 30; m += 5) rows.push({ sensor: s, ts: `10:${String(m).padStart(2, "0")}`, temp: Math.round((19 + r() * 7) * 10) / 10 });
    });
    const parts = {};
    rows.forEach((x) => (parts[x.sensor] = parts[x.sensor] || []).push(x));
    Object.values(parts).forEach((a) => a.sort((x, y) => x.ts < y.ts ? -1 : 1));
    const place = {};
    Object.keys(parts).forEach((s) => place[s] = ring.owners(s, 1)[0]);
    const base = (hl) => ({ nodes: nodes.map((n) => ({ id: n, parts: Object.keys(parts).filter((s) => place[s] === n).map((s) => ({ s, rows: parts[s], tok: nqMurmur3(s).toString() })) })), hl: hl || {} });
    const steps = [{ note: "CREATE TABLE readings (sensor text, ts text, temp float, PRIMARY KEY ((sensor), ts)). The partition key, sensor, decides which node stores the rows; the clustering column, ts, keeps them sorted inside the partition.", view: base(), log: [["CREATE TABLE readings (sensor text, ts text, temp float,\n  PRIMARY KEY ((sensor), ts));", ""]] }];
    steps.push({ note: "Each sensor name is hashed with Murmur3 to a token on the ring; the node owning that part of the ring holds the whole partition.", view: base(), metrics: Object.keys(parts).map((s) => [s + " token", nqMurmur3(s).toString().slice(0, 9) + "…"]), deep: "These tokens are what Cassandra's Murmur3Partitioner computes for these keys (checked against the DataStax driver)." });
    if (p.q === "range" || p.q === "latest") {
      const s = p.q === "range" ? "s2" : "s4", n = place[s];
      const hit = p.q === "range" ? parts[s].filter((x) => x.ts >= "10:00" && x.ts <= "10:20") : [parts[s][parts[s].length - 1]];
      const cql = p.q === "range" ? `SELECT * FROM readings WHERE sensor = 's2' AND ts >= '10:00' AND ts <= '10:20';` : `SELECT * FROM readings WHERE sensor = 's4' ORDER BY ts DESC LIMIT 1;`;
      steps.push({ note: `The query names the partition key, so the coordinator hashes ${s} and asks only node ${n}.`, view: { ...base({ node: n, part: s }), msgs: [{ from: "client", to: "node" + n, kind: "read", label: s }] }, log: [[cql, ""]] });
      steps.push({ note: `Inside the partition the rows are already sorted by ts, so the answer is one contiguous slice: ${hit.length} row${hit.length > 1 ? "s" : ""}, read in order.`, view: base({ node: n, part: s, rows: hit.map((x) => s + x.ts) }), log: [[cql, hit.map((x) => `${x.sensor} | ${x.ts} | ${x.temp}`).join("\n")]], metrics: [["Nodes asked", "1 of 4"], ["Partitions read", 1], ["Rows read", hit.length]] });
    } else {
      const hit = rows.filter((x) => x.temp > 24);
      steps.push({ note: "temp is not part of the key. Cassandra refuses the query unless you add ALLOW FILTERING, because it would have to read every partition on every node.", view: base(), log: [[`SELECT * FROM readings WHERE temp > 24;`, "InvalidRequest: Cannot execute this query as it might involve data filtering … use ALLOW FILTERING", "bad"]], kind: "fail" });
      steps.push({ note: `With ALLOW FILTERING it runs: all 4 nodes, all ${Object.keys(parts).length} partitions, all ${rows.length} rows read to keep ${hit.length}.`, view: { ...base({ all: true, rows: hit.map((x) => x.sensor + x.ts) }), msgs: nodes.map((n) => ({ from: "client", to: "node" + n, kind: "read" })) }, log: [[`SELECT * FROM readings WHERE temp > 24 ALLOW FILTERING;`, hit.length + " rows"]], metrics: [["Nodes asked", "4 of 4", "bad"], ["Rows read", rows.length, "bad"], ["Rows returned", hit.length]] });
      steps.push({ note: "The fix in a wide-column store is another table keyed for this question (for example partitioned by day, clustered by temp), written alongside the first. One table per query is normal here.", view: base() });
    }
    return { steps };
  },
  draw(v) {
    const W = 1e3, H = 520;
    const ms = [{ id: "client", kind: "client", x: 500, y: 46, title: "Client" }, ...v.nodes.map((n, i) => ({
      id: "node" + n.id,
      kind: "node",
      x: 130 + i * 247,
      y: 290,
      w: 1.05,
      title: "Node " + n.id,
      st: v.hl.all || v.hl.node === n.id ? "cur" : "",
      body: n.parts.map((pt) => `<div class="nq-part${v.hl.part === pt.s || v.hl.all ? " on" : ""}" data-k="pt-${pt.s}"><div class="nq-ph">${pt.s}</div>${pt.rows.map((x) => `<span class="nq-cell${v.hl.rows && v.hl.rows.includes(pt.s + x.ts) ? " hi" : ""}">${x.ts}<em>${x.temp}</em></span>`).join("")}</div>`).join("") || '<span class="nq-null">no partitions</span>'
    }))];
    return nqStage(W, H, ms, v.nodes.map((n) => ["client", "node" + n.id, v.hl.all || v.hl.node === n.id ? "on" : ""]));
  }
};
var NQ_PEOPLE = { ana: [120, 220], ben: [300, 110], cy: [310, 330], dee: [500, 60], eli: [520, 220], fay: [500, 400], gus: [700, 120], hal: [720, 320], ivy: [880, 220], jo: [880, 420] };
var NQ_FRIENDS = [["ana", "ben"], ["ana", "cy"], ["ben", "dee"], ["ben", "eli"], ["cy", "eli"], ["cy", "fay"], ["dee", "gus"], ["eli", "gus"], ["eli", "hal"], ["fay", "hal"], ["gus", "ivy"], ["hal", "ivy"], ["hal", "jo"]];
NQ_SIMS["graph-db"] = {
  title: "Friends of friends",
  engine: "graph",
  controls: [{ k: "start", type: "select", label: "Start from", opts: Object.keys(NQ_PEOPLE).map((x) => [x, x]), def: "ana" }, { k: "hops", type: "range", label: "Hops", min: 1, max: 4, def: 2 }],
  run(p) {
    const g = new NqGraph();
    Object.keys(NQ_PEOPLE).forEach((x) => g.addNode(x, "Person"));
    NQ_FRIENDS.forEach(([a, b]) => g.addEdge(a, "FRIEND", b));
    const r = g.bfs(p.start, "FRIEND", p.hops, "both"), steps = [], E = NQ_FRIENDS.length * 2;
    const seen = [p.start];
    let followed = 0;
    steps.push({ note: `${Object.keys(NQ_PEOPLE).length} people and ${NQ_FRIENDS.length} friendships. Start at ${p.start}.`, view: { layers: [[p.start]], edges: [] }, log: [[`MATCH (me:Person {name: '${p.start}'})-[:FRIEND*1..${p.hops}]-(other)
RETURN DISTINCT other.name;`, ""]] });
    const used = [];
    for (let h = 1; h < r.layers.length; h++) {
      const front = r.layers[h - 1];
      front.forEach((n) => g.nbrs(n, "FRIEND", "both").forEach((m) => {
        followed++;
        if (r.layers[h].includes(m) && r.parent.get(m) === n) used.push([n, m]);
      }));
      seen.push(...r.layers[h]);
      const probes = front.length * Math.ceil(Math.log2(E));
      steps.push({
        note: `Hop ${h}: from ${front.join(", ")}, follow each person's own friend list. New: ${r.layers[h].join(", ")}.`,
        why: "A graph database stores each node's edges with the node, so one hop reads only those edges: the cost follows the edges you touch, not the size of the whole graph.",
        view: { layers: r.layers.slice(0, h + 1), edges: used.slice() },
        metrics: [["Hop", h], ["People reached", seen.length - 1], ["Edges followed so far", followed], ["Same hop in SQL: index probes", probes]],
        deep: `In SQL, each hop is a self-join on friendships(a, b): for each of the ${front.length} people in the frontier, an index lookup costs about log₂(${E}) ≈ ${Math.ceil(Math.log2(E))} page steps. At four or five hops, and millions of rows, those joins dominate; the graph keeps following pointers.`
      });
    }
    steps.push({ note: `Within ${p.hops} hop${p.hops > 1 ? "s" : ""} of ${p.start}: ${seen.length - 1} people. Suggestions (friends of friends you do not know yet, by mutual friends): ${g.suggest(p.start, "FRIEND").slice(0, 3).map((x) => `${x.n} (${x.mutual})`).join(", ") || "none"}.`, view: { layers: r.layers, edges: used }, metrics: [["Reached", seen.length - 1], ["Edges followed", followed]] });
    return { steps };
  },
  draw(v) {
    const at = {};
    v.layers.forEach((L, i) => L.forEach((n) => at[n] = i));
    const used = new Set(v.edges.map(([a, b]) => [a, b].sort().join("-")));
    return `<div class="nq-graph"><svg viewBox="0 0 1000 470" aria-hidden="true">${NQ_FRIENDS.map(([a, b]) => {
      const A = NQ_PEOPLE[a], B = NQ_PEOPLE[b];
      return `<line class="${used.has([a, b].sort().join("-")) ? "on" : ""}" x1="${A[0]}" y1="${A[1] + 20}" x2="${B[0]}" y2="${B[1] + 20}"/>`;
    }).join("")}</svg>
      ${Object.entries(NQ_PEOPLE).map(([n, [x, y]]) => `<span class="nq-gn${at[n] === 0 ? " me" : at[n] != null ? " h" + Math.min(at[n], 4) : ""}" data-k="g-${n}" style="left:${x / 10}%;top:${(y + 20) / 4.7}%">${n}${at[n] ? `<em>${at[n]}</em>` : ""}</span>`).join("")}</div>`;
  }
};
NQ_SIMS["time-series-db"] = {
  title: "Readings in time chunks",
  engine: "ts",
  controls: [{ k: "bucket", type: "seg", label: "Downsample to", opts: [["600", "10 minutes"], ["1800", "30 minutes"]], def: "600" }, { k: "keep", type: "range", label: "Keep raw data for (hours)", min: 1, max: 5, def: 3 }],
  run(p) {
    const raw = nqSeries(360, 9, 60), steps = [], bs = +p.bucket;
    const chunk = (t) => Math.floor(t / 3600);
    const view = (upto, extra) => ({ pts: raw.slice(0, upto), down: extra && extra.down, gone: extra && extra.gone || 0, n: upto, mark: extra && extra.mark });
    steps.push({ note: "A temperature sensor reports once a minute. New readings always arrive at the end of time, never in the middle: that is what time-series stores are built around.", view: view(30), metrics: [["Readings", 30]] });
    for (let h = 1; h <= 6; h++) steps.push({ note: `Hour ${h} closes. Its ${60} readings are sealed into one chunk; recent chunks stay in memory, older ones are compressed on disk.`, view: view(h * 60, { mark: h }), metrics: [["Readings", h * 60], ["Chunks", h]] });
    const ts = raw.map((x) => x.t), dod = nqDeltaOfDelta(ts);
    const bits = dod.reduce((s, d, i) => s + (i < 2 ? 64 : d === 0 ? 1 : Math.abs(d) <= 63 ? 9 : Math.abs(d) <= 255 ? 12 : Math.abs(d) <= 2047 ? 16 : 36), 0);
    steps.push({ note: `Compression: store the difference between differences of timestamps. Readings exactly 60 s apart become 0, 0, 0… Here ${dod.slice(2).filter((x) => x === 0).length} of ${dod.length - 2} timestamps encode as a single 0 bit.`, view: view(360, { mark: 6 }), metrics: [["Timestamps as raw 64-bit", nqFmt(ts.length * 8) + " bytes"], ["With delta of delta", nqFmt(Math.ceil(bits / 8)) + " bytes"], ["Saved", Math.round(100 - 100 * bits / (ts.length * 64)) + "%"]], deep: "The bit sizes follow the Gorilla scheme (Facebook, 2015): 0 → 1 bit; small differences → a short prefix plus 7, 9 or 12 bits; anything else → 36 bits.", log: [["first deltas of delta", dod.slice(0, 8).join(", ") + " …"]] });
    const down = nqBucket(raw, bs);
    steps.push({ note: `Downsample: average every ${bs / 60} minutes. ${raw.length} readings become ${down.length} points: enough for a month-long chart, at ${Math.round(100 * down.length / raw.length)}% of the size.`, view: view(360, { down, mark: 6 }), metrics: [["Raw points", raw.length], ["Downsampled points", down.length]], log: [[`SELECT time_bucket('${bs / 60} minutes', t) AS bucket, avg(temp) FROM readings GROUP BY bucket;`, down.slice(0, 3).map((x) => `${x.t / 60} min | ${x.v}`).join("\n") + "\n…"]] });
    const drop = Math.max(0, 6 - p.keep);
    steps.push({ note: `Retention: keep raw data for ${p.keep} hour${p.keep > 1 ? "s" : ""}. ${drop ? `The ${drop} oldest chunk${drop > 1 ? "s are" : " is"} dropped whole, which is a cheap file delete, not ${drop * 60} row deletes.` : "Nothing is old enough to drop yet."} The downsampled series stays.`, view: view(360, { down, gone: drop * 60, mark: 6 }), metrics: [["Chunks dropped", drop], ["Raw readings kept", 360 - drop * 60]], log: [[`SELECT drop_chunks('readings', older_than => INTERVAL '${p.keep} hours');`, drop + " chunks dropped"]] });
    return { steps };
  },
  draw(v) {
    const W = 1e3, H = 300, lo = 17, hi = 27, x = (t) => 20 + t / 21600 * 960, y = (val) => H - 20 - (val - lo) / (hi - lo) * (H - 40);
    const raw = v.pts.filter((p) => p.t >= v.gone * 60);
    const path = (pts) => pts.map((p, i) => `${i ? "L" : "M"}${x(p.t).toFixed(1)} ${y(p.v).toFixed(1)}`).join("");
    return `<div class="nq-ts"><svg viewBox="0 0 ${W} ${H}" aria-label="Temperature readings">
      ${[0, 1, 2, 3, 4, 5].map((h) => `<rect class="nq-chunk${h < v.gone / 60 ? " gone" : h < (v.mark || 0) ? " sealed" : ""}" x="${x(h * 3600)}" y="8" width="${x(3600) - x(0) - 2}" height="${H - 24}" rx="6"/><text class="nq-chl" x="${x(h * 3600) + 8}" y="24">hour ${h + 1}</text>`).join("")}
      <path class="nq-raw" d="${path(raw)}"/>${v.down ? `<path class="nq-down" d="${path(v.down.map((d) => ({ t: d.t + 300, v: d.v })))}"/>${v.down.map((d) => `<circle class="nq-dp" cx="${x(d.t + 300)}" cy="${y(d.v)}" r="4"/>`).join("")}` : ""}</svg>
      <p class="lx-key"><span><i></i>raw readings (${raw.length})</span>${v.down ? `<span><i class="on"></i>downsampled (${v.down.length})</span>` : ""}</p></div>`;
  }
};
var NQ_FOODS = { "mango sorbet": [0.05, 0.1], "fruit salad": [0.1, 0.2], "tiramisu": [0.15, 0.6], "cheesecake": [0.2, 0.75], "pancakes": [0.3, 0.7], "miso soup": [0.85, 0.2], "green salad": [0.7, 0.1], "ramen": [0.9, 0.7], "lasagne": [0.85, 0.9], "burrito": [0.8, 0.85], "sushi": [0.75, 0.4], "honey toast": [0.25, 0.45] };
NQ_SIMS["vector-db"] = {
  title: "Find dishes like this one",
  engine: "vector",
  controls: [{ k: "q", type: "select", label: "I feel like", opts: Object.keys(NQ_FOODS).map((x) => [x, x]), def: "tiramisu" }, { k: "k", type: "range", label: "How many results", min: 1, max: 5, def: 3 }, { k: "metric", type: "seg", label: "Distance", opts: [["euclidean", "Euclidean"], ["cosine", "Cosine"]], def: "euclidean" }],
  run(p) {
    const pts = Object.entries(NQ_FOODS).map(([n, v], i) => ({ id: i, n, v })).filter((x) => x.n !== p.q), q = NQ_FOODS[p.q], f = NQ_METRIC[p.metric].f;
    const steps = [{ note: `Each dish is stored as a vector: two numbers, sweet to savoury and light to filling (built by hand for this lesson). "${p.q}" is at (${q.join(", ")}).`, view: { q, pts, d: {}, top: [] }, log: [['keyword search: dishes whose name contains "' + p.q.split(" ")[0] + '"', pts.filter((x) => x.n.includes(p.q.split(" ")[0])).map((x) => x.n).join(", ") || "(none)"]] }];
    const d = {};
    pts.forEach((x) => d[x.n] = f(x.v, q));
    steps.push({ note: `Measure the ${NQ_METRIC[p.metric].name} from "${p.q}" to every dish. A keyword search would find nothing, because no other dish shares its words.`, view: { q, pts, d, top: [] }, metrics: pts.slice().sort((a, b) => d[a.n] - d[b.n]).slice(0, 6).map((x) => [x.n, d[x.n].toFixed(3)]) });
    const top = nqKnn(pts, q, p.k, p.metric).hits.map((h) => pts.find((x) => x.id === pts[h.i].id).n);
    steps.push({
      note: `The ${p.k} nearest: ${top.join(", ")}. Near in this space means similar in the qualities the vectors describe.`,
      view: { q, pts, d, top },
      metrics: [["Distances computed", pts.length], ...top.map((n) => [n, d[n].toFixed(3)])],
      log: [[`db.dishes.aggregate([{ $vectorSearch: { queryVector: [${q.join(", ")}], path: "taste", limit: ${p.k} } }])`, top.join("\n")]],
      deep: p.metric === "cosine" ? "Cosine compares directions from the origin and ignores length. With only two numbers, dishes in the same direction (say, both mostly savoury) count as alike even if one is much heavier." : "Euclidean distance is the straight line between the two points."
    });
    steps.push({ note: `Comparing with every vector is fine for ${pts.length} dishes. For millions, vector databases build an index (HNSW, IVF) that checks a small fraction and returns almost the same answer. The vector lessons show how.`, view: { q, pts, d, top } });
    return { steps };
  },
  draw(v) {
    const X = (a) => 60 + a * 880, Y = (b) => 420 - b * 380;
    return `<div class="nq-plane"><svg viewBox="0 0 1000 460" aria-hidden="true"><line class="nq-ax" x1="60" y1="420" x2="960" y2="420"/><line class="nq-ax" x1="60" y1="420" x2="60" y2="30"/>
      <text class="nq-axl" x="60" y="448">sweet</text><text class="nq-axl" x="960" y="448" text-anchor="end">savoury</text><text class="nq-axl" x="70" y="40">filling</text>
      ${v.top.map((n) => {
      const p = v.pts.find((x) => x.n === n);
      return `<line class="nq-near" x1="${X(v.q[0])}" y1="${Y(v.q[1])}" x2="${X(p.v[0])}" y2="${Y(p.v[1])}"/>`;
    }).join("")}</svg>
      ${v.pts.map((p) => `<span class="nq-pt${v.top.includes(p.n) ? " top" : ""}" data-k="f-${nqEsc(p.n)}" style="left:${X(p.v[0]) / 10}%;top:${Y(p.v[1]) / 4.6}%"><i></i>${nqEsc(p.n)}${v.d[p.n] != null ? `<em>${v.d[p.n].toFixed(2)}</em>` : ""}</span>`).join("")}
      <span class="nq-pt q" style="left:${X(v.q[0]) / 10}%;top:${Y(v.q[1]) / 4.6}%"><i></i>query</span></div>`;
  }
};
NQ_SIMS["flexible-schema"] = {
  title: "Shapes change; typos too",
  engine: "doc",
  controls: [{ k: "val", type: "seg", label: "Schema validation", opts: [["off", "Off"], ["on", "On"]], def: "off" }],
  run(p) {
    const validator = { $jsonSchema: { required: ["name", "price"], properties: { name: { bsonType: "string" }, price: { bsonType: ["int", "double"], minimum: 0 } } } };
    const c = new NqCollection("products", p.val === "on" ? { validator } : {}), steps = [];
    steps.push({ note: p.val === "on" ? "A products collection with a validator: every document needs a name (text) and a price (a number, zero or more). Anything else is free." : "A products collection with no rules at all.", view: { docs: [] }, log: [[p.val === "on" ? `db.createCollection("products", { validator: ${nqShow(validator, 0)} })` : 'db.createCollection("products")', "{ ok: 1 }"]] });
    const ins = [
      [{ name: "Notebook", price: 4, pages: 120 }, "A book has pages."],
      [{ name: "T-shirt", price: 12, size: "M", colour: "blue" }, "A shirt has a size and colour instead. Same collection, different fields: no migration needed."],
      [{ name: "Gift card", price: 25, delivery: { email: true } }, "Next year the shop adds gift cards with a delivery option. The old documents do not change."],
      [{ name: "Mug", prcie: 8 }, "A typo: prcie instead of price."]
    ];
    for (const [d, say] of ins) {
      const r = nqTry(() => c.insertOne(d));
      steps.push(r.err ? { note: `${say} The validator rejects it: ${esc2(r.err.replace(/^DocumentValidationFailure: /, ""))}.`, view: { docs: c.docs.map(nqClone), bad: d }, log: [[`db.products.insertOne(${nqShow(d, 0)})`, "MongoServerError: " + r.err, "bad"]], kind: "fail" } : { note: `${say}${d.prcie ? " With no validator it is stored without complaint." : ""}`, view: { docs: c.docs.map(nqClone), fresh: c.docs.length - 1 }, log: [[`db.products.insertOne(${nqShow(d, 0)})`, "{ acknowledged: true }"]], metrics: [["Documents", c.docs.length], ["Distinct field names", new Set(c.docs.flatMap((x) => Object.keys(x))).size]] });
    }
    const cheap = c.find({ price: { $lt: 10 } });
    steps.push({ note: `find({ price: { $lt: 10 } }) returns ${cheap.map((d) => d.name).join(", ")}. ${p.val === "off" ? "The mug costs 8 but is missing: its price is stored under the wrong name, and nothing warned anyone." : "The mug never got in, so the data stayed honest."}`, view: { docs: c.docs.map(nqClone), match: cheap.map((d) => d.name) }, log: [["db.products.find({ price: { $lt: 10 } })", cheap.map((d) => nqShow(d, 0)).join("\n")]], kind: p.val === "off" ? "stale" : "ok" });
    return { steps };
  },
  draw(v) {
    return `<div class="nq-docs">${v.docs.map((d, i) => nqDocCard(d, { k: "p" + d.name, hideId: true, cls: v.fresh === i ? "fresh" : v.match && v.match.includes(d.name) ? "match" : d.prcie ? "warn" : "", dim: v.match && !v.match.includes(d.name) })).join("")}${v.bad ? nqDocCard(v.bad, { k: "bad", cls: "rejected", title: "rejected" }) : ""}</div>`;
  }
};
function nqOrders() {
  const r = nqRand(21), out = [];
  for (let i = 0; i < 36; i++) {
    const c = "c" + (1 + Math.floor(r() * 6)), d = `2025-${String(1 + Math.floor(r() * 11)).padStart(2, "0")}-${String(1 + Math.floor(r() * 27)).padStart(2, "0")}`;
    out.push({ orderId: "o" + (1001 + i), customer: c, date: d, total: Math.round(r() * 300), lines: "x".repeat(900 + Math.floor(r() * 900)) });
  }
  return out;
}
NQ_SIMS["access-patterns"] = {
  title: "Design the key for the questions",
  engine: "ddb",
  controls: [{ k: "design", type: "seg", label: "Key design", opts: [["id", "Key: orderId"], ["cust", "Key: customer + date"], ["both", "Customer + date, and an index on orderId"]], def: "id" }],
  run(p) {
    const O = nqOrders(), steps = [];
    const t = p.design === "id" ? new NqTable({ name: "Orders", pk: "orderId" }) : new NqTable({ name: "Orders", pk: "customer", sk: "sk", gsi: p.design === "both" ? [{ name: "byOrderId", pk: "orderId", projection: "ALL" }] : [] });
    O.forEach((o) => t.put(p.design === "id" ? o : { ...o, sk: o.date + "#" + o.orderId }));
    const base = (hl) => ({ items: [...t.items.values()].map((x) => ({ k: x.orderId, c: x.customer, d: x.date, part: t.partitionOf(x[t.pk], 4) })), hl: hl || [], pk: t.pk });
    steps.push({ note: p.design === "id" ? "Orders keyed by orderId: each order is spread wherever its id hashes." : "Orders keyed by customer, sorted by date then orderId: one customer's orders sit together, in date order.", view: base(), log: [[`aws dynamodb create-table --table-name Orders --key-schema ${p.design === "id" ? "AttributeName=orderId,KeyType=HASH" : "AttributeName=customer,KeyType=HASH AttributeName=sk,KeyType=RANGE"}${p.design === "both" ? " \\\n  --global-secondary-indexes IndexName=byOrderId,KeySchema=[{AttributeName=orderId,KeyType=HASH}]" : ""}`, ""]], deep: "Items are about 1 to 2 KB each (they carry the order lines). Which partition an item lands on is this model's FNV-1a hash." });
    let r1, how1;
    if (p.design === "id") {
      r1 = t.scan({ FilterExpression: "customer = :c", ExpressionAttributeValues: { ":c": "c3" } });
      how1 = "Scan + filter";
    } else {
      r1 = t.query({ KeyConditionExpression: "customer = :c", ExpressionAttributeValues: { ":c": "c3" }, ScanIndexForward: false, Limit: 3 });
      how1 = "Query, newest first, Limit 3";
    }
    const got1 = p.design === "id" ? r1.Items.sort((a, b) => a.date < b.date ? 1 : -1).slice(0, 3) : r1.Items;
    steps.push({
      note: `Question 1: "the 3 latest orders of customer c3". ${p.design === "id" ? `The key does not help, so DynamoDB must Scan every item (${r1.ScannedCount}) and filter. Sorting by date happens in your code afterwards.` : `One Query on c3's partition reads its newest items in order and stops after 3.`}`,
      view: base(p.design === "id" ? [...t.items.values()].map((x) => x.orderId) : got1.map((x) => x.orderId)),
      log: [[p.design === "id" ? 'aws dynamodb scan --table-name Orders --filter-expression "customer = :c"' : 'aws dynamodb query --table-name Orders --key-condition-expression "customer = :c" --no-scan-index-forward --limit 3', got1.map((x) => `${x.orderId} ${x.date}`).join("\n")]],
      metrics: [["How", how1], ["Items read", r1.ScannedCount, p.design === "id" ? "bad" : ""], ["Items returned", got1.length], ["Read capacity used", r1.ConsumedCapacity.ReadCapacityUnits + " RCU", p.design === "id" ? "bad" : ""]]
    });
    let r2, how2, n2;
    if (p.design === "id") {
      r2 = t.get({ orderId: "o1017" });
      how2 = "GetItem";
      n2 = 1;
    } else if (p.design === "both") {
      r2 = t.query({ IndexName: "byOrderId", KeyConditionExpression: "orderId = :o", ExpressionAttributeValues: { ":o": "o1017" } });
      how2 = "Query on the index";
      n2 = r2.ScannedCount;
    } else {
      r2 = t.scan({ FilterExpression: "orderId = :o", ExpressionAttributeValues: { ":o": "o1017" } });
      how2 = "Scan + filter";
      n2 = r2.ScannedCount;
    }
    steps.push({
      note: `Question 2: "order o1017". ${p.design === "id" ? "Its key is the orderId, so it is one GetItem." : p.design === "both" ? "The global secondary index keyed by orderId answers it with one Query; DynamoDB keeps the index up to date on every write." : "The key is the customer, which we do not know, so this design must Scan everything."}`,
      view: base(p.design === "cust" ? [...t.items.values()].map((x) => x.orderId) : ["o1017"]),
      log: [[p.design === "id" ? `aws dynamodb get-item --table-name Orders --key '{"orderId":{"S":"o1017"}}'` : p.design === "both" ? 'aws dynamodb query --table-name Orders --index-name byOrderId --key-condition-expression "orderId = :o"' : 'aws dynamodb scan --table-name Orders --filter-expression "orderId = :o"', "o1017"]],
      metrics: [["How", how2], ["Items read", n2, n2 > 1 ? "bad" : ""], ["Read capacity used", r2.ConsumedCapacity.ReadCapacityUnits + " RCU", n2 > 1 ? "bad" : ""]]
    });
    steps.push({ note: p.design === "both" ? "Both questions are now cheap reads. That is access-pattern design: list the questions first, then choose keys and indexes so each one is a Get or a Query." : "One of the two questions needs a full Scan. Try another key design in Inputs.", view: base() });
    return { steps };
  },
  draw(v) {
    const parts = [0, 1, 2, 3].map((i) => v.items.filter((x) => x.part === i));
    return `<div class="nq-parts">${parts.map((ps, i) => `<div class="nq-pcol"><div class="nq-ph">partition ${i + 1}</div>${ps.sort((a, b) => v.pk === "customer" ? a.c + a.d < b.c + b.d ? -1 : 1 : 0).map((x) => `<span class="nq-item${v.hl.includes(x.k) ? " hi" : ""}" data-k="it-${x.k}"><b>${v.pk === "customer" ? x.c : x.k}</b><em>${v.pk === "customer" ? x.d.slice(5) + " " + x.k : x.c}</em></span>`).join("")}</div>`).join("")}</div>`;
  }
};
NQ_SIMS["cap"] = {
  title: "A network split, two choices",
  engine: "dist",
  controls: [{ k: "mode", type: "seg", label: "When the network splits", opts: [["cp", "Stay consistent (CP)"], ["ap", "Stay available (AP)"]], def: "cp" }],
  run(p) {
    const steps = [], N = ["A", "B", "C"], val = { A: "v1", B: "v1", C: "v1" }, ts = { A: 1, B: 1, C: 1 };
    const view = (cut, extra = {}) => ({ val: { ...val }, cut, ...extra });
    steps.push({ note: "Three replicas of the same data, all holding x = v1. Normally every write reaches all three.", view: view(false), log: [["GET x (any replica)", "v1"]] });
    steps.push({ note: "The network splits: C can no longer talk to A and B. Each side can still talk to its own clients.", view: view(true, { msgs: [{ from: "A", to: "C", kind: "lost" }, { from: "B", to: "C", kind: "lost" }] }), kind: "fail" });
    if (p.mode === "cp") {
      steps.push({ note: "A client on C's side writes x = v2. C can reach only itself, 1 of 3, not a majority, so it refuses. The client gets an error: unavailable, but never wrong.", view: view(true, { msgs: [{ from: "c2", to: "C", kind: "write", label: "x=v2" }], refuse: "C" }), log: [["SET x v2  (via C)", "error: not enough replicas (1 of 3, need 2)", "bad"]], kind: "fail", metrics: [["Writes accepted on C's side", 0], ["Replicas that disagree", 0]] });
      val.A = val.B = "v3";
      ts.A = ts.B = 3;
      steps.push({ note: "A client on the majority side writes x = v3. A and B are 2 of 3, a majority, so it succeeds there.", view: view(true, { msgs: [{ from: "c1", to: "A", kind: "write", label: "x=v3" }, { from: "A", to: "B", kind: "repl", label: "v3" }] }), log: [["SET x v3  (via A)", "OK"]], metrics: [["Writes accepted", 1]] });
      steps.push({ note: "C's side cannot read either, or it might return the old v1 as if it were current. CP systems give up availability on the minority side.", view: view(true, { refuse: "C" }), log: [["GET x  (via C)", "error: cannot reach a majority", "bad"]], kind: "fail" });
      val.C = "v3";
      ts.C = 3;
      steps.push({ note: "The network heals. C catches up from the majority and everyone holds v3. Nothing has to be reconciled.", view: view(false, { msgs: [{ from: "A", to: "C", kind: "repl", label: "v3" }] }), kind: "ok", metrics: [["Conflicts to resolve", 0]] });
    } else {
      val.C = "v2";
      ts.C = 5;
      steps.push({ note: "A client on C's side writes x = v2 at 10:00:05. C accepts it on its own and answers OK. Available, but now the replicas disagree.", view: view(true, { msgs: [{ from: "c2", to: "C", kind: "write", label: "x=v2" }] }), log: [["SET x v2  (via C, 10:00:05)", "OK"]], metrics: [["Replicas that disagree", 1, "warn"]] });
      val.A = val.B = "v3";
      ts.A = ts.B = 4;
      steps.push({ note: `Meanwhile a client on A's side writes x = v3 at 10:00:04 and also gets OK. Two different "latest" values exist.`, view: view(true, { msgs: [{ from: "c1", to: "A", kind: "write", label: "x=v3" }, { from: "A", to: "B", kind: "repl", label: "v3" }] }), log: [["SET x v3  (via A, 10:00:04)", "OK"]], metrics: [["Different values in the cluster", 2, "warn"]] });
      steps.push({ note: "Reads on each side answer at once, with different values. That is the AP promise: always an answer, maybe not the latest.", view: view(true, { msgs: [{ from: "C", to: "c2", kind: "reply", label: "v2" }, { from: "A", to: "c1", kind: "reply", label: "v3" }] }), log: [["GET x  (via A)", "v3"], ["GET x  (via C)", "v2"]], kind: "stale" });
      val.A = val.B = "v2";
      ts.A = ts.B = 5;
      steps.push({ note: "The network heals and the replicas compare. With last-write-wins, the later timestamp (v2 at 10:00:05) wins everywhere and v3 is silently lost. Systems that cannot lose writes keep both versions and let the app merge them.", view: view(false, { msgs: [{ from: "C", to: "A", kind: "repair", label: "v2" }, { from: "C", to: "B", kind: "repair", label: "v2" }], lost: "v3" }), kind: "stale", metrics: [["Writes lost to last-write-wins", 1, "bad"]] });
    }
    return { steps };
  },
  draw(v) {
    const W = 1e3, H = 440;
    const ms = [
      { id: "A", kind: "node", x: 220, y: 150, title: "Replica A", st: v.refuse === "A" ? "bad" : "", body: `<span class="nq-big">x = ${v.val.A}</span>` },
      { id: "B", kind: "node", x: 220, y: 340, title: "Replica B", body: `<span class="nq-big">x = ${v.val.B}</span>` },
      { id: "C", kind: "node", x: 760, y: 245, title: "Replica C", st: v.refuse === "C" ? "bad" : "", body: `<span class="nq-big">x = ${v.val.C}</span>` },
      { id: "c1", kind: "client", x: 60, y: 245, title: "Client 1" },
      { id: "c2", kind: "client", x: 940, y: 245, title: "Client 2" }
    ];
    return nqStage(W, H, ms, [["A", "B", "on"], ["A", "C", v.cut ? "cut" : "on"], ["B", "C", v.cut ? "cut" : "on"], ["c1", "A"], ["c2", "C"]]) + (v.cut ? '<span class="nq-split" aria-hidden="true"></span>' : "") + (v.lost ? `<p class="nq-cap t-bad">${v.lost} was overwritten and lost</p>` : "");
  }
};
NQ_SIMS["pacelc"] = {
  title: "Latency or consistency, every day",
  engine: "dist",
  controls: [{ k: "cl", type: "seg", label: "Reads and writes wait for", opts: [["1", "ONE replica"], ["2", "QUORUM (2 of 3)"], ["3", "ALL 3"]], def: "1" }, { k: "far", type: "range", label: "Delay between the regions (ms)", min: 20, max: 150, step: 10, def: 80 }],
  run(p) {
    const F = +p.far, W = +p.cl, R = +p.cl;
    const home = { local: 1, near: 4, far: F }, away = { far: 1, near: F, local: F + 1 };
    const tookAway = 2 * [1, F, F + 1][W - 1], readAt = 400 + tookAway + 5;
    const script = [{ at: 0, op: "write", key: "x", val: "v1", via: "home", lat: home }, { at: 400, op: "write", key: "x", val: "v2", via: "away", lat: away }, { at: readAt, op: "read", key: "x", via: "home", lat: home }];
    const sim = nqQuorumSim({ nodes: ["local", "near", "far"], N: 3, W, R, lat: home, jitter: 0, readRepair: false, hinted: false, seed: 3 }, script);
    const who = (f) => f.via === "away" ? "app2" : "app";
    const lab = { home: "the app in your region", away: "the app in the far region" };
    const steps = sim.frames.map((f, i) => ({
      note: (f.via && f.kind === "send" ? `From ${lab[f.via]}: ` : "") + f.note,
      why: f.via === "away" && f.kind === "send" ? `This app sits next to the far replica, ${F} ms from the other two.` : f.kind === "stale" ? "Waiting for one replica was fast, but the one replica it heard from had not received the newest write yet." : "",
      view: { nodes: f.nodes, msgs: f.msgs.map((m) => ({ ...m, from: m.from === "client" ? who(f) : m.from, to: m.to === "client" ? who(f) : m.to })), F },
      kind: f.kind
    }));
    const w = sim.results.filter((x) => x.op === "write" && x.ok), r = sim.results.filter((x) => x.op === "read" && x.ok), st = r.filter((x) => !x.fresh).length;
    const w2 = w.find((x) => x.stamp === 1002);
    steps.push({
      note: st ? `The far app's write was confirmed after ${w2.took} ms, and ${readAt - 400 - w2.took} ms later your read returned the old value. Without any failure, waiting for ONE bought speed and gave up consistency: the "else latency" half of PACELC.` : `Your read saw the far app's write, because ${W === 3 ? "every replica had to confirm it" : "the write and the read each waited for 2 of 3 replicas, so they overlap in at least one"}. The price: that write took ${w2.took} ms instead of 2 ms. No failure happened, and you still chose between latency and consistency.`,
      view: { nodes: sim.frames[sim.frames.length - 1].nodes, msgs: [], F },
      kind: st ? "stale" : "ok",
      metrics: [["Far app's write took", w2.took + " ms", W > 1 ? "warn" : ""], ["Your read took", r[0].took + " ms"], ["Stale reads", `${st} of ${r.length}`, st ? "bad" : "ok"]]
    });
    steps.forEach((s) => {
      if (!s.metrics) s.metrics = [["Waits for", p.cl + " of 3 replicas"], ["Delay between regions", F + " ms one way"]];
      s.deep = s.deep || "Modelled: one-way delays exactly as set, no jitter, no failures. Cassandra calls these levels ONE, QUORUM and ALL; DynamoDB and MongoDB make the same choice with other names (eventually consistent reads, read concern, write concern).";
    });
    return { steps };
  },
  draw(v) {
    const W = 1e3, H = 420, ms = [{ id: "app", kind: "app", x: 90, y: 210, title: "Your app" }, { id: "app2", kind: "app", x: 930, y: 210, title: "Far app" }];
    const tag = { local: "1 ms from you", near: "4 ms from you", far: v.F + " ms from you" };
    v.nodes.forEach((n, i) => ms.push({ id: n.id, kind: "node", x: [320, 520, 730][i], y: [120, 320, 120][i], title: n.id + " replica", tag: tag[n.id], body: `<span class="nq-big">x = ${n.data.x ? n.data.x.v : "–"}</span>` }));
    return nqStage(W, H, ms, [["app", "local", "on"], ["app", "near", "on"], ["app", "far", "long"], ["app2", "far", "on"], ["app2", "near", "long"], ["app2", "local", "long"]]);
  }
};
NQ_SIMS["consistency"] = {
  title: "Read your own write",
  engine: "dist",
  controls: [{ k: "from", type: "seg", label: "Read from", opts: [["primary", "The primary"], ["secondary", "A secondary"]], def: "secondary" }, { k: "lag", type: "range", label: "Replication lag (ms)", min: 0, max: 800, step: 50, def: 300 }, { k: "wait", type: "range", label: "Read this long after the write (ms)", min: 0, max: 1e3, step: 50, def: 100 }],
  run(p) {
    const sim = nqLeaderSim({ nodes: ["primary", "second-1", "second-2"], lag: { "second-1": +p.lag, "second-2": +p.lag + 150 }, w: 1, readFrom: p.from }, [{ at: 0, op: "write", key: "bio", val: "old" }, { at: 2e3, op: "write", key: "bio", val: "new" }, { at: 2e3 + +p.wait, op: "read", key: "bio", from: p.from === "primary" ? "primary" : "second-1" }, { at: 2e3 + +p.wait + 1200, op: "read", key: "bio", from: p.from === "primary" ? "primary" : "second-1" }]);
    const steps = sim.frames.map((f) => ({ note: f.note, view: { nodes: f.nodes, msgs: f.msgs.map((m) => ({ ...m, from: m.from === "client" ? "you" : m.from, to: m.to === "client" ? "you" : m.to })) }, kind: f.kind }));
    const reads = sim.results.filter((x) => x.op === "read");
    steps.push({
      note: reads[0].fresh ? `Your read ${p.wait} ms after saving showed "new". ${p.from === "primary" ? "Reading from the primary is strongly consistent: it always has the latest write." : `The secondary had caught up within ${p.lag} ms. Lucky timing, not a promise.`}` : `You saved "new", but the read ${p.wait} ms later showed "${reads[0].v}". The secondary was ${p.lag} ms behind. A little later the same read shows "new": the data is eventually consistent.`,
      view: { nodes: sim.frames[sim.frames.length - 1].nodes, msgs: [] },
      kind: reads[0].fresh ? "ok" : "stale",
      metrics: [["First read", reads[0].v + (reads[0].fresh ? " (latest)" : " (stale)"), reads[0].fresh ? "ok" : "bad"], ["Second read", reads[1].v], ["Lag", p.lag + " ms"]],
      deep: 'Fixes in real systems: read from the primary for things the user just changed, use a "read your own writes" session (MongoDB causal consistency), or wait for majority acknowledgement.'
    });
    return { steps };
  },
  draw(v) {
    const W = 1e3, H = 400, ms = [{ id: "you", kind: "client", x: 110, y: 200, title: "You" }];
    v.nodes.forEach((n, i) => ms.push({ id: n.id, kind: "db", x: [460, 820, 820][i], y: [200, 100, 300][i], title: n.id, tag: !n.up ? "down" : n.role === "primary" && n.id !== "primary" ? "now the primary" : "", st: n.up ? n.role === "primary" ? "cur" : "" : "down", body: `<span class="nq-big">bio = ${n.data.bio || "–"}</span>` }));
    return nqStage(W, H, ms, [["you", "primary"], ["you", "second-1", "dim"], ["primary", "second-1", "on"], ["primary", "second-2", "on"]]);
  }
};
NQ_SIMS["quorum"] = {
  title: "Quorum reads and writes",
  engine: "dist",
  controls: [{ k: "N", type: "range", label: "N, copies of each key", min: 3, max: 5, def: 3 }, { k: "W", type: "range", label: "W, replies a write waits for", min: 1, max: 5, def: 2 }, { k: "R", type: "range", label: "R, replies a read waits for", min: 1, max: 5, def: 2 }, { k: "down", type: "seg", label: "Failure", opts: [["none", "None"], ["one", "One replica down"], ["two", "Two down"]], def: "none" }],
  run(p) {
    const N = p.N, W = Math.min(p.W, N), R = Math.min(p.R, N), nodes = ["n1", "n2", "n3", "n4", "n5", "n6"];
    const lat = { n1: 3, n2: 9, n3: 22, n4: 14, n5: 30, n6: 6 };
    const reps = nqRing(nodes).owners("cart:7", N);
    const script = [{ at: 0, op: "write", key: "cart:7", val: "2 items" }, { at: 300, op: "write", key: "cart:7", val: "3 items" }, { at: 301, afterAck: 1, op: "read", key: "cart:7" }, { at: 600, op: "read", key: "cart:7" }];
    if (p.down !== "none") script.push({ at: 250, op: "down", node: reps[N - 1] });
    if (p.down === "two") script.push({ at: 250, op: "down", node: reps[N - 2] });
    let stale = 0, reads = 0, fails = 0, ops = 0, shown = 0;
    for (let s = 1; s <= 200; s++) {
      const r = nqQuorumSim({ nodes, N, W, R, lat, jitter: 25, seed: s, hinted: false, readRepair: false }, script).results;
      r.forEach((x) => {
        ops++;
        if (!x.ok) fails++;
        if (x.op === "read" && x.ok) {
          reads++;
          if (!x.fresh) {
            stale++;
            if (!shown) shown = s;
          }
        }
      });
    }
    const seed = shown || 1;
    const sim = nqQuorumSim({ nodes, N, W, R, lat, jitter: 25, seed, hinted: false, readRepair: false }, script);
    const base = [["N, W, R", `${N}, ${W}, ${R}`], ["Replicas of cart:7", reps.join(", ")]];
    if (shown) sim.frames[0].note += ` On stage: run ${shown} of 200, the first one with a stale read.`;
    const steps = sim.frames.map((f) => ({ note: f.note, view: { nodes: f.nodes, reps, msgs: f.msgs.map((m) => ({ ...m, from: m.from === "client" ? "coord" : m.from, to: m.to === "client" ? "coord" : m.to })) }, kind: f.kind, metrics: base }));
    const overlap = R + W > N;
    steps.push({
      note: overlap ? `R + W = ${R + W} > N = ${N}: any ${R} replicas a read hears from must include at least one of the ${W} that confirmed the last write, so reads see it. Over 200 runs with random delays: ${stale} stale reads.` : `R + W = ${R + W} ≤ N = ${N}: a read can hear only from replicas the last write has not reached yet. Over 200 runs with random delays, ${stale} of ${reads} reads were stale (${Math.round(100 * stale / Math.max(1, reads))}%).`,
      view: { nodes: sim.frames[sim.frames.length - 1].nodes, reps, msgs: [], overlap: { N, W, R } },
      kind: overlap ? "ok" : "stale",
      metrics: [["R + W", `${R} + ${W} = ${R + W}`], ["Overlap guaranteed", overlap ? "yes" : "no", overlap ? "ok" : "bad"], ["Stale reads in 200 runs", `${stale} of ${reads}`, stale ? "bad" : "ok"], ["Failed operations", `${fails} of ${ops}`, fails ? "bad" : ""]],
      deep: `Failures: with ${p.down === "none" ? "no replica" : p.down === "one" ? "one replica" : "two replicas"} down, an operation needs ${W} live replicas to write and ${R} to read. Higher W or R means more consistency but less tolerance of failures, and the wait is set by the ${Math.max(W, R)}${Math.max(W, R) === 1 ? "st" : Math.max(W, R) === 2 ? "nd" : Math.max(W, R) === 3 ? "rd" : "th"}-fastest replica.`
    });
    return { steps };
  },
  draw(v) {
    const W = 1e3, H = 470, cx = 560, cy = 240, R = 175;
    const ms = [{ id: "coord", kind: "coord", x: 110, y: 240, title: "Coordinator" }];
    v.nodes.forEach((n, i) => {
      const a = -Math.PI / 2 + 2 * Math.PI * i / v.nodes.length;
      const rep = v.reps.includes(n.id);
      ms.push({ id: n.id, kind: "node", x: cx + R * Math.cos(a) * 1.35, y: cy + R * Math.sin(a), title: n.id, tag: rep ? "replica" : "", st: !n.up ? "down" : rep ? "" : "dim", w: 0.85, body: rep ? `<span class="nq-v">${n.data["cart:7"] ? n.data["cart:7"].v : "–"}</span>` : "" });
    });
    const over = v.overlap ? `<div class="nq-overlap"><span>N = ${v.overlap.N}</span><span class="w">W = ${v.overlap.W}</span><span class="r">R = ${v.overlap.R}</span><b class="${v.overlap.R + v.overlap.W > v.overlap.N ? "ok" : "bad"}">${v.overlap.R + v.overlap.W > v.overlap.N ? "they overlap" : "they can miss each other"}</b></div>` : "";
    return nqStage(W, H, ms, v.nodes.filter((n) => v.reps.includes(n.id)).map((n) => ["coord", n.id, n.up ? "on" : "cut"])) + over;
  }
};

// src/js/41-nosql-2-mongo.js
import { esc as esc3 } from "lr-shell";
var MG_PRODUCTS = [
  { _id: 1, name: "Basil", cat: "herb", price: 4, stock: 25, tags: ["kitchen", "pet-safe"], ratings: [{ user: "ana", stars: 5 }, { user: "ben", stars: 3 }] },
  { _id: 2, name: "Fern", cat: "plant", price: 18, stock: 0, tags: ["indoor", "pet-safe"], ratings: [{ user: "ben", stars: 4 }] },
  { _id: 3, name: "Mint", cat: "herb", price: 3, stock: 40, tags: ["kitchen"], ratings: [{ user: "ana", stars: 2 }, { user: "cy", stars: 5 }] },
  { _id: 4, name: "Monstera", cat: "plant", price: 45, stock: 6, tags: ["indoor"], ratings: [{ user: "cy", stars: 5 }, { user: "ana", stars: 4 }] },
  { _id: 5, name: "Rosemary", cat: "herb", price: 6, stock: 0, tags: ["kitchen", "outdoor"], ratings: [] },
  { _id: 6, name: "Cactus", cat: "plant", price: 12, stock: 14, tags: ["indoor", "pet-safe"], ratings: [{ user: "ana", stars: 5 }] },
  { _id: 7, name: "Olive tree", cat: "tree", price: 89, stock: 2, tags: ["outdoor"], ratings: [{ user: "ben", stars: 5 }, { user: "ana", stars: 3 }] },
  { _id: 8, name: "Thyme", cat: "herb", price: 5, stock: 9, tags: ["kitchen", "outdoor"], ratings: [{ user: "cy", stars: 4 }] }
];
function mgShop(o = {}) {
  const c = new NqCollection("products", o);
  c.insertMany(MG_PRODUCTS.map(nqClone));
  return c;
}
function mgCatalogue(n) {
  const r = nqRand(11), cats = ["herb", "plant", "tree", "seed", "pot"], c = new NqCollection("products");
  for (let i = 1; i <= n; i++) c.insertOne({ _id: i, cat: cats[Math.floor(r() * cats.length)], price: Math.round(2 + r() * 98), stock: Math.floor(r() * 30) });
  return c;
}
var mgParse = (src, what) => {
  const v = nqTry(() => nqParse(src));
  if (v && v.err !== void 0) return { err: `Your ${what} could not be read: ${v.err}` };
  return { v };
};
var mgDoc = (v) => v && typeof v === "object" && !Array.isArray(v) && !(v instanceof Date) && !(v instanceof RegExp) && !v.$oid;
var mgKey = (d) => "d" + JSON.stringify(d._id);
var mgOne = (d, keep) => nqShow(keep ? nqProject(d, keep) : d, 0);
function mgChip(d, o = {}) {
  if (o.text !== void 0) return `<div class="mg-chip mg-t${o.cls ? " " + o.cls : ""}" data-k="${nqEsc(o.k || mgKey(d))}">${o.text}</div>`;
  const show = o.fields ? nqProject(d, Object.fromEntries(o.fields.map((f) => [f, 1]))) : d;
  return `<div class="mg-chip${o.cls ? " " + o.cls : ""}" data-k="${nqEsc(o.k || mgKey(d))}">${Object.entries(show).map(([k, v]) => `<span class="mg-f${(o.hi || []).some((h) => h === k || h.startsWith(k + ".")) ? " hi" : ""}${(o.fresh || []).includes(k) ? " new" : ""}"><i>${nqEsc(k)}</i>${nqEsc(nqShow(v, 0))}</span>`).join("")}</div>`;
}
function mgFlow(cols, o = {}) {
  return `<div class="mg-flow${o.cls ? " " + o.cls : ""}"${o.nofall ? " data-nofall" : ""}>${cols.map((c) => `${c.gate ? `<div class="sq-arw mg-gate${c.gateCls ? " " + c.gateCls : ""}" aria-hidden="true"><svg viewBox="0 0 40 16"><path d="M2 8h34M30 3l6 5-6 5"/></svg><span>${nqEsc(c.gate)}</span></div>` : ""}
    <section class="mg-col${c.cls ? " " + c.cls : ""}" data-home="${nqEsc(c.id)}"><header><b>${nqEsc(c.title)}</b>${c.cap != null ? `<small>${nqEsc(c.cap)}</small>` : ""}</header>
      <div class="mg-col-b">${c.docs.length ? c.docs.map((x) => x.full ? nqDocCard(x.d, { k: x.k || mgKey(x.d), cls: x.cls, hi: x.hi, newPaths: x.fresh }) : mgChip(x.d, x)).join("") : `<p class="mg-none">${nqEsc(c.empty || "nothing yet")}</p>`}</div></section>`).join("")}</div>`;
}
var mgFlowDraw = (v) => mgFlow(v.cols, v);
NQ_SIMS["mongo-insert"] = {
  title: "Inserting documents",
  engine: "doc",
  controls: [
    { k: "doc", type: "text", label: "Your document", def: '{ name: "Fern", price: 18, tags: ["indoor"] }' },
    { k: "id", type: "seg", label: "Its _id", opts: [["auto", "Leave it out"], ["own", 'My own: "fern-01"'], ["dup", "Reuse _id 2"]], def: "auto" }
  ],
  run(p) {
    const c = new NqCollection("products"), steps = [];
    const col = (fresh, bad) => ({ cols: [{ id: "c", title: "products", cap: `${c.docs.length} document${c.docs.length === 1 ? "" : "s"}`, docs: [...c.docs.map((d) => ({ d, k: mgKey(d), cls: fresh && JSON.stringify(d._id) === fresh ? "fresh" : "" })), ...bad ? [{ d: bad, k: "bad", cls: "fail cur" }] : []], empty: "no documents yet" }] });
    steps.push({ note: "A collection is a named group of documents, like a table with no columns. It appears the first time you insert into it.", view: col(), log: [["use shop", "switched to db shop"]] });
    const seed = [{ name: "Basil", price: 4 }, { _id: 2, name: "Mint", price: 3, tags: ["kitchen"] }];
    seed.forEach((d, i) => {
      const r2 = c.insertOne(d);
      steps.push({
        note: i === 0 ? `Insert Basil without an _id. Every document needs one, so the driver makes an ObjectId: <code>${r2.insertedId.$oid}</code>. Its first 8 hex digits are the creation time in seconds.` : "Insert Mint with _id: 2. Any value can be an _id (a number, a string, a whole document) as long as it is unique in the collection. And this document has tags; Basil does not. Both are fine.",
        view: col(JSON.stringify(r2.insertedId)),
        log: [[`db.products.insertOne(${nqShow(d, 0)})`, `{ acknowledged: true, insertedId: ${nqShow(r2.insertedId)} }`]],
        metrics: [["Documents", c.docs.length], ["BSON size", nqBson(c.docs[c.docs.length - 1]).size + " bytes"]]
      });
    });
    const t = mgParse(p.doc, "document");
    if (t.err || !mgDoc(t.v)) {
      steps.push({ note: esc3(t.err || "Your document must be a { … } document."), view: col(), kind: "fail" });
      return { steps };
    }
    const mine = nqClone(t.v);
    delete mine._id;
    if (p.id === "own") mine._id = "fern-01";
    if (p.id === "dup") mine._id = 2;
    const ord = p.id === "auto" ? mine : Object.assign({ _id: mine._id }, mine);
    const r = nqTry(() => c.insertOne(ord));
    if (r.err !== void 0) {
      steps.push({ note: `Rejected: ${esc3(r.err)}. The _id index is unique, so a second document with _id 2 bounces off. Nothing was written.`, view: col(null, ord), log: [[`db.products.insertOne(${nqShow(ord, 0)})`, "MongoServerError: " + r.err, "bad"]], metrics: [["Documents", c.docs.length]], kind: "fail" });
    } else steps.push({ note: p.id === "auto" ? `Yours goes in and gets the next ObjectId, ${esc3(r.insertedId.$oid)}. Its shape did not have to match the others.` : "Yours goes in with your own string _id. Choosing a natural, unique key saves an extra index.", view: col(JSON.stringify(r.insertedId)), log: [[`db.products.insertOne(${nqShow(ord, 0)})`, `{ acknowledged: true, insertedId: ${nqShow(r.insertedId)} }`]], metrics: [["Documents", c.docs.length], ["BSON size of yours", nqBson(c.docs[c.docs.length - 1]).size + " bytes"]] });
    const all = c.find({});
    steps.push({
      note: `find() with no filter returns all ${all.length} documents, each in the shape it was inserted.`,
      view: col(),
      log: [["db.products.find()", all.map((d) => nqShow(d, 0)).join("\n")]],
      metrics: [["Documents", c.docs.length]],
      deep: "A real ObjectId is 12 bytes: a 4-byte timestamp, 5 random bytes chosen once per process, and a 3-byte counter. This model keeps the timestamp and counter and uses a fixed middle part, so ids read the same on every run."
    });
    return { steps };
  },
  draw: mgFlowDraw
};
function mgWhy(d, f) {
  return Object.entries(f).map(([k, v]) => {
    const ok = nqMatch(d, { [k]: v });
    const val = k[0] === "$" ? "" : nqGet(d, k);
    return { k, ok, say: k[0] === "$" ? `${k} ${ok ? "holds" : "fails"}` : `${k} is ${val === void 0 ? "missing" : nqShow(val, 0)}, so ${nqShow({ [k]: v }, 0)} is ${ok ? "true" : "false"}` };
  });
}
NQ_SIMS["mongo-find"] = {
  title: "find() checks every document",
  engine: "doc",
  controls: [{ k: "filter", type: "text", label: "Filter", def: "{ price: { $lt: 20 }, stock: { $gt: 0 } }" }],
  run(p) {
    const c = mgShop(), steps = [], t = mgParse(p.filter, "filter"), F = ["name", "cat", "price", "stock"];
    const view = (left2, res2, cur, ok, gate2) => ({ cols: [
      { id: "c", title: "products", cap: `${c.docs.length} documents`, docs: left2.map((d) => ({ d, fields: F, cls: d === cur ? ok ? "cur" : "fail cur" : left2.indexOf(d) < left2.indexOf(cur) || cur === "done" ? "dim" : "" })) },
      { id: "r", title: "result", cap: `${res2.length} matched`, gate: gate2, gateCls: "", docs: res2.map((d) => ({ d, fields: F, cls: d === cur ? "new" : "" })) }
    ] });
    if (t.err || !mgDoc(t.v)) {
      steps.push({ note: esc3(t.err || "A filter is a { … } document."), view: view(c.docs, []), kind: "fail" });
      return { steps };
    }
    const f = t.v, gate = nqShow(f, 0).slice(0, 44), res = [];
    const bad = nqTry(() => c.find(f));
    if (bad && bad.err !== void 0) {
      steps.push({ note: "The query failed: " + esc3(bad.err), view: view(c.docs, []), log: [[`db.products.find(${nqShow(f, 0)})`, bad.err, "bad"]], kind: "fail" });
      return { steps };
    }
    steps.push({ note: `find(${esc3(nqShow(f, 0))}): with no index to help, MongoDB checks every document against the filter, one by one. All the conditions must be true.`, view: view(c.docs, [], null, false, gate), log: [[`db.products.find(${nqShow(f, 0)})`, "…"]] });
    let left = c.docs.slice();
    c.docs.forEach((d, i) => {
      const ok = nqMatch(d, f), w = mgWhy(d, f), fail = w.find((x) => !x.ok);
      if (ok) {
        res.push(d);
        left = left.filter((x) => x !== d);
      }
      steps.push({
        note: `${esc3(d.name)}: ${ok ? w.map((x) => esc3(x.say)).join("; ") + ". It matches and goes into the result." : esc3(fail ? fail.say : "the filter is false") + ". It stays behind."}`,
        view: view(left, res, d, ok, gate),
        metrics: [["Examined", i + 1], ["Matched", res.length]],
        kind: ok ? "ok" : "info"
      });
    });
    const e = c.explain(f);
    steps.push({
      note: `Done: ${res.length} of ${c.docs.length} matched. Every document was examined to find them; on a big collection an index on the filtered field avoids that.`,
      view: view(left, res, "done", false, gate),
      log: [[`db.products.find(${nqShow(f, 0)})`, res.length ? res.map((d) => mgOne(d)).join("\n") : "(no documents)"]],
      metrics: [["Examined", e.executionStats.totalDocsExamined], ["Matched", res.length], ["Plan", e.winningPlan.stage]]
    });
    return { steps };
  },
  draw: mgFlowDraw
};
var MG_ARRAY_Q = {
  plain: { f: { "ratings.user": "ana", "ratings.stars": 5 }, say: "Two conditions on fields inside the ratings list" },
  elem: { f: { ratings: { $elemMatch: { user: "ana", stars: 5 } } }, say: "$elemMatch: one rating must pass both" },
  all: { f: { tags: { $all: ["indoor", "pet-safe"] } }, say: "$all: the list must contain every value" },
  size: { f: { tags: { $size: 1 } }, say: "$size: lists with exactly one tag" },
  one: { f: { tags: "outdoor" }, say: "A plain value matches any element" }
};
NQ_SIMS["mongo-arrays"] = {
  title: "Queries that reach into lists",
  engine: "doc",
  controls: [{ k: "q", type: "seg", label: "Query", opts: [["plain", '"ratings.user" and "ratings.stars"'], ["elem", "$elemMatch"], ["all", "$all"], ["size", "$size"], ["one", 'tags: "outdoor"']], def: "plain" }],
  run(p) {
    const c = mgShop(), Q = MG_ARRAY_Q[p.q], f = Q.f, steps = [], res = [];
    const show = (d) => ({ _id: d._id, name: d.name, tags: d.tags, ratings: d.ratings });
    const view = (cur, hi, ok) => ({ cols: [
      { id: "c", title: "products", cap: "8 documents", docs: c.docs.filter((d) => !res.includes(d)).map((d) => ({ d: show(d), full: true, k: mgKey(d), hi: d === cur ? hi : [], cls: d === cur ? ok ? "cur" : "fail cur" : "" })) },
      { id: "r", title: "result", cap: `${res.length} matched`, gate: Q.say.split(":")[0], docs: res.map((d) => ({ d: show(d), full: true, k: mgKey(d), cls: d === cur ? "new" : "" })) }
    ] });
    steps.push({ note: `${esc3(Q.say)}: <code>${esc3(nqShow(f, 0))}</code>. Watch which list elements make each document match.`, view: view(), log: [[`db.products.find(${nqShow(f, 0)})`, "…"]] });
    for (const d of c.docs) {
      const ok = nqMatch(d, f);
      let say = "", hi = [];
      if (p.q === "plain" || p.q === "elem") {
        const u = d.ratings.map((r, i) => r.user === "ana" ? i : -1).filter((i) => i >= 0), s = d.ratings.map((r, i) => r.stars === 5 ? i : -1).filter((i) => i >= 0);
        const both = u.filter((i) => s.includes(i));
        hi = [.../* @__PURE__ */ new Set([...u, ...s])].map((i) => "ratings." + i);
        if (!d.ratings.length) say = "no ratings at all, so nothing can match.";
        else if (p.q === "plain") say = u.length && s.length ? `user "ana" is in rating ${u.join(", ")} and 5 stars is in rating ${s.join(", ")}. ${both.length ? "The same rating has both." : "Different ratings, but each condition only needs some element, so it still matches."}` : `${u.length ? "" : "no rating is by ana"}${!u.length && !s.length ? " and " : ""}${s.length ? "" : "no rating has 5 stars"}.`;
        else say = both.length ? `rating ${both[0]} is by ana with 5 stars: one element passes both.` : u.length && s.length ? `ana's rating has ${d.ratings[u[0]].stars} stars and the 5-star rating is someone else's. No single element passes both, so no match.` : "no single rating is ana's 5-star one.";
      } else if (p.q === "all") {
        const have = ["indoor", "pet-safe"].filter((x) => d.tags.includes(x));
        hi = d.tags.map((t, i) => have.includes(t) ? "tags." + i : null).filter(Boolean);
        say = `tags ${nqShow(d.tags, 0)} ${have.length === 2 ? "contain both values." : `are missing ${["indoor", "pet-safe"].filter((x) => !have.includes(x)).join(" and ")}.`}`;
      } else if (p.q === "size") {
        hi = d.tags.length === 1 ? ["tags"] : [];
        say = `tags has ${d.tags.length} element${d.tags.length === 1 ? "" : "s"}.`;
      } else {
        const i = d.tags.indexOf("outdoor");
        hi = i >= 0 ? ["tags." + i] : [];
        say = i >= 0 ? `element ${i} of tags is "outdoor".` : `no element of ${nqShow(d.tags, 0)} is "outdoor".`;
      }
      if (ok) res.push(d);
      steps.push({ note: `${esc3(d.name)}: ${esc3(say)}${ok ? " Match." : ""}`, view: view(d, hi, ok), metrics: [["Matched", res.length]], kind: ok ? "ok" : "info" });
    }
    const real = c.find(f).map((d) => d.name);
    steps.push({ note: `${res.length} match: ${esc3(real.join(", ") || "none")}.${p.q === "plain" || p.q === "elem" ? (() => {
      const a = c.find(MG_ARRAY_Q.plain.f).map((d) => d.name), b = c.find(MG_ARRAY_Q.elem.f).map((d) => d.name), extra = a.filter((x) => !b.includes(x));
      return p.q === "plain" ? ` $elemMatch would match only ${esc3(b.join(" and "))}: it needs one rating that is both by ana and 5 stars.` : ` The two separate conditions would also match ${esc3(extra.join(", "))}, where ana's rating and the 5-star rating are different elements.`;
    })() : ""}`, view: view(), log: [[`db.products.find(${nqShow(f, 0)}, { name: 1, _id: 0 })`, c.find(f, { projection: { name: 1, _id: 0 } }).map((d) => nqShow(d, 0)).join("\n") || "(no documents)"]], metrics: [["Matched", res.length]] });
    return { steps };
  },
  draw: mgFlowDraw
};
NQ_SIMS["mongo-shape"] = {
  title: "Sort, then skip, then limit, then project",
  engine: "doc",
  controls: [
    { k: "sort", type: "seg", label: "Sort by", opts: [["price", "price, cheapest first"], ["-price", "price, dearest first"], ["name", "name, A to Z"]], def: "price" },
    { k: "page", type: "range", label: "Page (3 per page)", min: 1, max: 3, def: 2 },
    { k: "proj", type: "seg", label: "Fields", opts: [["some", "{ name: 1, price: 1, _id: 0 }"], ["all", "every field"]], def: "some" }
  ],
  run(p) {
    const c = mgShop(), steps = [], F = ["_id", "name", "price", "stock"];
    const sort = p.sort === "name" ? { name: 1 } : { price: p.sort === "price" ? 1 : -1 }, skip = (p.page - 1) * 3, proj = p.proj === "some" ? { name: 1, price: 1, _id: 0 } : null;
    const one = (docs, note, extra = {}) => steps.push({ note, view: { cols: [{ id: "c", title: extra.title || "products", cap: `${docs.length} document${docs.length === 1 ? "" : "s"}`, docs: docs.map((d) => ({ d, k: mgKey(d), fields: extra.fields || F, hi: extra.hi || [], cls: extra.cls ? extra.cls(d) : "" })) }] }, ...extra.meta });
    const cmd = `db.products.find({}${proj ? ", " + nqShow(proj, 0) : ""}).sort(${nqShow(sort, 0)}).skip(${skip}).limit(3)`;
    one(c.docs, `The cursor <code>${esc3(cmd)}</code>. Whatever order you chain them in, MongoDB sorts first, then skips, then limits, then shapes each document.`, { meta: { log: [[cmd, "…"]] } });
    const sorted = nqSort(c.docs.slice(), sort);
    one(sorted, `Sort by ${esc3(Object.keys(sort)[0])} ${Object.values(sort)[0] === 1 ? "ascending" : "descending"}: the documents slide into order.`, { hi: [Object.keys(sort)[0]], title: "sorted" });
    const kept = sorted.slice(skip, skip + 3);
    if (skip) one(sorted, `skip(${skip}) passes over the first ${skip} for page ${p.page}. The server still had to sort them to know which ones to skip.`, { title: "sorted", cls: (d) => sorted.indexOf(d) < skip ? "fail cur" : kept.includes(d) ? "cur" : "dim" });
    one(kept, `limit(3) keeps ${kept.length}. The other ${sorted.length - kept.length}, skipped or past the limit, are not sent.`, { title: "page " + p.page, hi: [Object.keys(sort)[0]] });
    const out = c.find({}, { sort, skip, limit: 3, projection: proj || void 0 });
    if (proj) steps.push({ note: "The projection keeps only name and price, and drops _id, which is included unless you say _id: 0. Less data travels to the app.", view: { cols: [{ id: "c", title: "page " + p.page, cap: `${out.length} documents`, docs: kept.map((d, i) => ({ d: out[i], k: mgKey(d) })) }] }, log: [[cmd, out.map((d) => nqShow(d, 0)).join("\n")]], metrics: [["Sorted", c.docs.length], ["Returned", out.length]] });
    else steps.push({
      note: "No projection: every field of each document is sent to the app.",
      view: { cols: [{ id: "c", title: "page " + p.page, cap: `${out.length} documents`, docs: kept.map((d) => ({ d, k: mgKey(d) })) }] },
      log: [[cmd, out.map((d) => nqShow(d, 0)).join("\n")]],
      metrics: [["Sorted", c.docs.length], ["Returned", out.length]],
      deep: "skip(n) still walks past n documents. For deep pages, remember the last value you showed and ask for the next ones: find({ price: { $gt: lastPrice } }).sort({ price: 1 }).limit(3)."
    });
    return { steps };
  },
  draw: mgFlowDraw
};
function mgChanged(a, b) {
  return [.../* @__PURE__ */ new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => !nqEq(a[k], b[k]));
}
NQ_SIMS["mongo-update"] = {
  title: "Changing fields in place",
  engine: "doc",
  controls: [
    { k: "filter", type: "text", label: "Filter", def: '{ cat: "herb" }' },
    { k: "upd", type: "text", label: "Update", def: '{ $inc: { stock: -1 }, $addToSet: { tags: "sale" } }' },
    { k: "many", type: "seg", label: "Method", opts: [["one", "updateOne"], ["many", "updateMany"]], def: "many" }
  ],
  run(p) {
    const c = mgShop(), steps = [], F = ["_id", "name", "cat", "price", "stock", "tags"];
    const tf = mgParse(p.filter, "filter"), tu = mgParse(p.upd, "update");
    const view = (hl, fresh2) => ({ cols: [{ id: "c", title: "products", cap: "8 documents", docs: c.docs.map((d) => ({ d, k: mgKey(d), fields: F, cls: hl && hl.has(JSON.stringify(d._id)) ? fresh2 ? "new" : "cur" : "", fresh: fresh2 && fresh2[JSON.stringify(d._id)] || [] })) }] });
    if (tf.err || tu.err || !mgDoc(tf.v) || !mgDoc(tu.v)) {
      steps.push({ note: esc3(tf.err || tu.err || "The filter and the update must both be { … } documents."), view: view(), kind: "fail" });
      return { steps };
    }
    const f = tf.v, u = tu.v, m = p.many === "many" ? "updateMany" : "updateOne", cmd = `db.products.${m}(${nqShow(f, 0)}, ${nqShow(u, 0)})`;
    const hits = c.docs.filter((d) => nqMatch(d, f)), target = p.many === "many" ? hits : hits.slice(0, 1);
    steps.push({ note: `${m} first finds ${p.many === "many" ? "every document" : "the first document"} matching <code>${esc3(nqShow(f, 0))}</code>: ${target.length ? target.map((d) => esc3(d.name)).join(", ") : "none"}.${p.many === "one" && hits.length > 1 ? ` ${hits.length - 1} more match but updateOne stops at one.` : ""}`, view: view(new Set(target.map((d) => JSON.stringify(d._id)))), log: [[cmd, "…"]] });
    const before = c.docs.map(nqClone);
    const r = nqTry(() => p.many === "many" ? c.updateMany(f, u) : c.updateOne(f, u));
    if (r.err !== void 0) {
      steps.push({ note: "The update was refused: " + esc3(r.err) + ". Update operators start with $, like $set or $inc; a plain document would replace the whole thing.", view: view(), log: [[cmd, "MongoServerError: " + r.err, "bad"]], kind: "fail" });
      return { steps };
    }
    const fresh = {};
    c.docs.forEach((d, i) => {
      const ch = mgChanged(before[i], d);
      if (ch.length) fresh[JSON.stringify(d._id)] = ch;
    });
    steps.push({
      note: `Each operator changes only the fields it names, on the server, without reading the document into your app first. ${r.modifiedCount} document${r.modifiedCount === 1 ? "" : "s"} changed${r.matchedCount > r.modifiedCount ? `; ${r.matchedCount - r.modifiedCount} matched but already had those values, so nothing was written` : ""}.`,
      view: view(new Set(Object.keys(fresh)), fresh),
      log: [[cmd, `{ acknowledged: true, matchedCount: ${r.matchedCount}, modifiedCount: ${r.modifiedCount} }`]],
      metrics: [["Matched", r.matchedCount], ["Modified", r.modifiedCount]],
      kind: "ok"
    });
    if (Object.keys(fresh).length) {
      const again = nqTry(() => p.many === "many" ? c.updateMany(f, u) : c.updateOne(f, u));
      if (again.err === void 0) steps.push({ note: `Run the same update again: ${again.modifiedCount} modified. ${Object.keys(u).some((k) => k === "$inc" || k === "$push" || k === "$mul") ? "$inc and $push change the document every time they run, so a retried request applies twice." : "$set and $addToSet leave a document that already has the values unchanged, so retrying is safe."}`, view: view(), log: [[cmd, `{ acknowledged: true, matchedCount: ${again.matchedCount}, modifiedCount: ${again.modifiedCount} }`]], metrics: [["Matched", again.matchedCount], ["Modified", again.modifiedCount]] });
    }
    return { steps };
  },
  draw: mgFlowDraw
};
NQ_SIMS["mongo-upsert-delete"] = {
  title: "Upsert, deleteOne and deleteMany",
  engine: "doc",
  controls: [{ k: "op", type: "seg", label: "Operation", opts: [["new", "Upsert a new product"], ["old", "Upsert one that exists"], ["one", "deleteOne herbs"], ["many", "deleteMany out of stock"]], def: "new" }],
  run(p) {
    const c = mgShop(), steps = [], F = ["_id", "name", "cat", "price", "stock"];
    const view = (cls = {}) => ({ cols: [{ id: "c", title: "products", cap: `${c.docs.length} documents`, docs: c.docs.map((d) => ({ d, k: mgKey(d), fields: F, cls: cls[JSON.stringify(d._id)] || "" })) }] });
    steps.push({ note: "Eight products.", view: view(), metrics: [["Documents", c.docs.length]] });
    if (p.op === "new" || p.op === "old") {
      const f = p.op === "new" ? { name: "Sage" } : { name: "Mint" }, u = { $set: { cat: "herb", price: 7 } }, cmd = `db.products.updateOne(${nqShow(f, 0)}, ${nqShow(u, 0)}, { upsert: true })`;
      const hit = c.docs.find((d) => nqMatch(d, f));
      steps.push({ note: hit ? `Look for ${esc3(f.name)}: found, _id ${hit._id}.` : `Look for ${esc3(f.name)}: nothing matches.`, view: view(hit ? { [JSON.stringify(hit._id)]: "cur" } : {}), log: [[cmd, "…"]] });
      const r = c.updateOne(f, u, { upsert: true });
      const nd = r.upsertedId ? c.docs[c.docs.length - 1] : hit;
      steps.push({
        note: r.upsertedId ? `Because of upsert: true, a new document is built from the filter (name: "Sage") plus the $set fields, and inserted with a new _id. One call means "update it, or create it if it is missing".` : `It exists, so upsert acts like a normal update: price becomes 7. No second Mint appears.`,
        view: view({ [JSON.stringify(nd._id)]: r.upsertedId ? "fresh" : "new" }),
        log: [[cmd, `{ acknowledged: true, matchedCount: ${r.matchedCount}, modifiedCount: ${r.modifiedCount}, upsertedId: ${r.upsertedId ? nqShow(r.upsertedId) : "null"} }`]],
        metrics: [["Documents", c.docs.length], ["Matched", r.matchedCount], ["Upserted", r.upsertedId ? 1 : 0]],
        kind: "ok",
        deep: "Two upserts racing on a field with no unique index can both insert. Put a unique index on the field you upsert by, so the second one fails and can be retried as an update."
      });
    } else {
      const f = p.op === "one" ? { cat: "herb" } : { stock: 0 }, m = p.op === "one" ? "deleteOne" : "deleteMany", cmd = `db.products.${m}(${nqShow(f, 0)})`;
      const hits = c.docs.filter((d) => nqMatch(d, f)), gone = p.op === "one" ? hits.slice(0, 1) : hits;
      steps.push({ note: `${m}(${esc3(nqShow(f, 0))}) matches ${hits.length}: ${hits.map((d) => esc3(d.name)).join(", ")}.${p.op === "one" ? " deleteOne removes only the first, in the order the server meets them." : ""}`, view: view(Object.fromEntries(gone.map((d) => [JSON.stringify(d._id), "fail cur"]))), log: [[cmd, "…"]] });
      const r = p.op === "one" ? c.deleteOne(f) : c.deleteMany(f);
      steps.push({ note: `${r.deletedCount} deleted. There is no undo and no recycle bin: deleteMany({}) with an empty filter would remove every document.`, view: view(), log: [[cmd, `{ acknowledged: true, deletedCount: ${r.deletedCount} }`]], metrics: [["Documents", c.docs.length], ["Deleted", r.deletedCount]], kind: "ok" });
    }
    return { steps };
  },
  draw: mgFlowDraw
};
var MG_COMMENT = (i) => ({ by: "user" + String(i % 1e3).padStart(3, "0"), text: "Lovely photo of the garden!", at: i });
function mgPostSize(n) {
  const base = nqBson({ _id: 1, title: "Our spring garden", author: "ana" }).size;
  const c = nqBson(MG_COMMENT(0)).size;
  let arr = 5;
  for (let i = 0; i < n; i++) arr += 1 + String(i).length + 1 + c;
  return base + 1 + "comments".length + 1 + arr;
}
var MG_16MB = 16 * 1024 * 1024;
NQ_SIMS["mongo-model"] = {
  title: "Comments inside the post, or beside it",
  engine: "doc",
  controls: [
    { k: "design", type: "seg", label: "Design", opts: [["embed", "Embed comments in the post"], ["ref", "Comments in their own collection"]], def: "embed" },
    { k: "n", type: "range", label: "Comments on the post", min: 10, max: 3e5, step: 10, def: 50, fmt: nqFmt }
  ],
  run(p) {
    const steps = [], n = +p.n, c1 = nqBson(MG_COMMENT(0)).size, post = nqBson({ _id: 1, title: "Our spring garden", author: "ana" }).size;
    const show = Math.min(3, n), cm = Array.from({ length: show }, (_, i) => MG_COMMENT(n - show + i));
    const size = mgPostSize(n), over = size > MG_16MB;
    const fmtB = (b) => b >= 1048576 ? (b / 1048576).toFixed(2) + " MB" : b >= 1024 ? (b / 1024).toFixed(1) + " KB" : b + " bytes";
    const v = (extra) => ({ design: p.design, n, size, c1, post, cm, ...extra });
    if (p.design === "embed") {
      steps.push({ note: `One posts document holds the post and all ${nqFmt(n)} comments in a list. Its size is ${fmtB(size)} (exact BSON arithmetic).`, view: v({}), metrics: [["Post document", fmtB(size)], ["Limit", "16 MB"]], log: [["db.posts.findOne({ _id: 1 })", `{ _id: 1, title: 'Our spring garden', author: 'ana', comments: [ … ${n} … ] }`]] });
      steps.push({ note: `Show the post with its comments: one read, one document. ${n <= 500 ? "Great while the list is small." : `But to show 10 comments the server reads all ${fmtB(size)}.`}`, view: v({ read: "all" }), metrics: [["Documents read", 1], ["Bytes read", fmtB(size)]], kind: n > 500 ? "stale" : "ok" });
      steps.push({
        note: over ? `Add comment ${nqFmt(n + 1)}: the document would be ${fmtB(mgPostSize(n + 1))}, over MongoDB's 16 MB limit per document. The update is refused. An unbounded list inside a document always hits this wall.` : `Add a comment with $push: the whole ${fmtB(size)} document is rewritten on disk, and grows by ${1 + String(n).length + 1 + c1} bytes.`,
        view: over ? v({ add: true, over }) : v({ add: true, n: n + 1, size: mgPostSize(n + 1), cm: Array.from({ length: Math.min(3, n + 1) }, (_, i) => MG_COMMENT(n + 1 - Math.min(3, n + 1) + i)) }),
        log: [['db.posts.updateOne({ _id: 1 }, { $push: { comments: { by: "ben", text: "…" } } })', over ? "MongoServerError: BSONObjectTooLarge: document is larger than the maximum size 16777216" : "{ acknowledged: true, matchedCount: 1, modifiedCount: 1 }", over ? "bad" : ""]],
        metrics: [["Post document", fmtB(over ? size : mgPostSize(n + 1))], ["16 MB used", Math.min(999, Math.round(100 * (over ? size : mgPostSize(n + 1)) / MG_16MB)) + "%", over ? "bad" : size > MG_16MB * 0.5 ? "warn" : ""]],
        kind: over ? "fail" : "info"
      });
    } else {
      const ten = Math.min(10, n);
      steps.push({ note: `The post is a small document (${post} bytes). Each comment is its own document in comments, with postId pointing back (${c1 + 12} bytes each).`, view: v({}), metrics: [["Post document", post + " bytes"], ["Comment documents", nqFmt(n)]], log: [["db.comments.createIndex({ postId: 1, at: -1 })", "'postId_1_at_-1'"]] });
      steps.push({
        note: `Show the post with its latest ${ten} comments: two queries. The index on (postId, at) finds the newest ${ten} directly, however many there are.`,
        view: v({ read: "ten" }),
        metrics: [["Queries", 2], ["Documents read", 1 + ten], ["Bytes read", fmtB(post + ten * (c1 + 12))]],
        kind: "ok",
        log: [["db.posts.findOne({ _id: 1 })", "1 document"], ["db.comments.find({ postId: 1 }).sort({ at: -1 }).limit(10)", ten + " documents"]]
      });
      steps.push({ note: "Add a comment: insert one small document. The post never grows, so there is no size limit to hit.", view: v({ add: true, n: n + 1, cm: Array.from({ length: Math.min(3, n + 1) }, (_, i) => MG_COMMENT(n + 1 - Math.min(3, n + 1) + i)) }), log: [['db.comments.insertOne({ postId: 1, by: "ben", text: "…", at: … })', "{ acknowledged: true }"]], metrics: [["Written", c1 + 12 + " bytes"]], kind: "ok" });
    }
    steps.push({ note: p.design === "embed" ? "Embed what is read together and stays small (a few addresses, an order's lines). Reference what grows without bound." : 'Reference costs a second query, or a $lookup, every time you need both. Choose it when the "many" side can grow large.', view: v({}) });
    return { steps };
  },
  draw(v) {
    const gauge = Math.min(100, 100 * v.size / MG_16MB);
    const cm = v.cm.map((c, i) => `<div class="mg-chip${v.read === "ten" ? " cur" : ""}${v.add && i === v.cm.length - 1 ? " fresh" : ""}" data-k="cm${c.at}"><span class="mg-f"><i>by</i>'${nqEsc(c.by)}'</span><span class="mg-f"><i>at</i>${c.at}</span></div>`).join("");
    if (v.design === "embed") return `<div class="mg-model"><div class="mg-big${v.read ? " cur" : ""}${v.over ? " fail cur" : ""}" data-k="post"><header><b>posts</b> · _id 1</header><div class="mg-f"><i>title</i>'Our spring garden'</div><div class="mg-f"><i>comments</i>[ ${nqFmt(v.n)} comments ]</div><div class="mg-nest">${v.n > 3 ? `<p class="mg-none">… ${nqFmt(v.n - 3)} earlier comments …</p>` : ""}${cm}</div></div>
      <div class="mg-gauge"><span>Document size</span><b>${v.size >= 1048576 ? (v.size / 1048576).toFixed(2) + " MB" : (v.size / 1024).toFixed(1) + " KB"}</b><i class="${v.over ? "bad" : gauge > 50 ? "warn" : ""}"><em style="width:${gauge.toFixed(2)}%"></em></i><small>16 MB limit</small></div></div>`;
    return `<div class="mg-model ref"><div class="mg-big${v.read ? " cur" : ""}" data-k="post"><header><b>posts</b> · _id 1</header><div class="mg-f"><i>title</i>'Our spring garden'</div><div class="mg-f"><i>author</i>'ana'</div></div>
      <div class="sq-arw mg-gate" aria-hidden="true"><svg viewBox="0 0 40 16"><path d="M2 8h34M30 3l6 5-6 5"/></svg><span>postId: 1</span></div>
      <section class="mg-col" data-home="cm"><header><b>comments</b><small>${nqFmt(v.n)} documents</small></header><div class="mg-col-b">${v.n > 3 ? `<p class="mg-none">… ${nqFmt(v.n - 3)} more …</p>` : ""}${cm}</div></section></div>`;
  }
};
var MG_SCHEMA = { $jsonSchema: { bsonType: "object", required: ["name", "price"], properties: { name: { bsonType: "string", minLength: 2 }, price: { bsonType: "number", minimum: 0 }, tags: { bsonType: "array" } } } };
NQ_SIMS["mongo-validate"] = {
  title: "A validator guards the door",
  engine: "doc",
  controls: [
    { k: "doc", type: "text", label: "Insert", def: '{ name: "Sage", price: -3 }' },
    { k: "guard", type: "seg", label: "Collection", opts: [["none", "No validator"], ["schema", "With a $jsonSchema validator"]], def: "schema" }
  ],
  run(p) {
    const c = mgShop(p.guard === "schema" ? { validator: MG_SCHEMA } : {}), steps = [], F = ["_id", "name", "price", "tags"];
    const view = (extra, cls) => ({ cols: [{ id: "c", title: "products", cap: `${c.docs.length} documents`, docs: [...c.docs.slice(-4).map((d2) => ({ d: d2, k: mgKey(d2), fields: F, cls: cls && cls === JSON.stringify(d2._id) ? "fresh" : "" })), ...extra ? [{ d: extra, k: "bad", fields: Object.keys(extra), cls: "fail cur" }] : []] }] });
    steps.push({
      note: p.guard === "schema" ? "This collection was created with a validator: name must be text of 2 or more characters, price a number of at least 0, tags a list. Every insert and update is checked against it." : "This collection has no validator. Any document goes in, whatever its shape.",
      view: view(),
      log: [[p.guard === "schema" ? `db.createCollection("products", { validator: ${nqShow(MG_SCHEMA, 0)} })` : 'db.createCollection("products")', "{ ok: 1 }"]]
    });
    const t = mgParse(p.doc, "document");
    if (t.err || !mgDoc(t.v)) {
      steps.push({ note: esc3(t.err || "Your document must be a { … } document."), view: view(), kind: "fail" });
      return { steps };
    }
    const d = Object.assign({ _id: 9 }, t.v), cmd = `db.products.insertOne(${nqShow(d, 0)})`;
    const why = nqValidate(d, MG_SCHEMA.$jsonSchema), r = nqTry(() => c.insertOne(d));
    if (r.err !== void 0) steps.push({ note: `Rejected: ${esc3(why.join("; ") || r.err)}. The bad document never reaches the collection.`, view: view(d), log: [[cmd, "MongoServerError: " + r.err, "bad"]], metrics: [["Rules broken", why.length, "bad"]], kind: "fail" });
    else steps.push({ note: why.length ? `Accepted, even though it breaks the rules a validator would check (${esc3(why.join("; "))}). Nothing stops it.` : "Accepted: it passes every rule.", view: view(null, "9"), log: [[cmd, "{ acknowledged: true, insertedId: 9 }"]], metrics: [["Rules broken", why.length, why.length ? "bad" : ""]], kind: why.length ? "stale" : "ok" });
    const avg = c.aggregate([{ $group: { _id: null, avg: { $avg: "$price" }, n: { $sum: 1 } } }])[0];
    steps.push({
      note: `Average price over ${avg.n} products: ${avg.avg == null ? "none" : Math.round(avg.avg * 100) / 100}.${why.length && r.err === void 0 ? " Bad data quietly flows into every report that reads it." : ""}`,
      view: view(),
      log: [['db.products.aggregate([{ $group: { _id: null, avg: { $avg: "$price" } } }])', nqShow([{ _id: null, avg: avg.avg == null ? null : Math.round(avg.avg * 1e3) / 1e3 }], 0)]],
      metrics: [["Average price", avg.avg == null ? "–" : String(Math.round(avg.avg * 100) / 100)]],
      deep: 'A validator can also run with validationAction: "warn" (log, do not reject) while you clean up old data, and validationLevel: "moderate" to check only documents that already pass.'
    });
    return { steps };
  },
  draw: mgFlowDraw
};
function mgIndexView(c, ixName, o = {}) {
  const ix = c.indexes.find((x) => x.name === ixName), ents = ix ? c.entries(ix) : [];
  return {
    ix: ix ? { name: ix.name, key: ix.key, ents: ents.map((e, i) => ({ k: e.k, pos: e.pos, id: c.docs[e.pos]._id, on: o.walk && i >= o.walk[0] && i <= o.walk[1] })) } : null,
    docs: c.docs.map((d, i) => ({ id: d._id, label: o.label ? o.label(d) : "", st: o.fetched && o.fetched.has(i) ? o.match && o.match.has(i) ? "hit" : "look" : o.scanAll ? o.match && o.match.has(i) ? "hit" : "look" : "" })),
    ...o.extra
  };
}
function mgIndexDraw(v) {
  const ents = v.ix ? v.ix.ents : [];
  const show = ents.length > 48 ? ents.filter((e, i) => e.on || i % Math.ceil(ents.length / 40) === 0) : ents;
  return `<div class="mg-ix">${v.ix ? `<section class="mg-ixl"><header><b>index ${nqEsc(v.ix.name)}</b><small>${ents.length} entries, sorted</small></header><ol>${show.map((e) => `<li class="${e.on ? "on" : ""}"><span>${nqEsc(e.k.map((x) => nqShow(x, 0)).join(" · "))}</span><i>→ ${nqEsc(String(e.id))}</i></li>`).join("")}</ol>${ents.length > show.length ? `<p class="mg-none">${ents.length - show.length} entries not drawn</p>` : ""}</section>` : `<section class="mg-ixl none"><header><b>no index on this field</b></header><p class="mg-none">Only the _id index exists, which does not help this filter.</p></section>`}
    <section class="mg-grid"><header><b>products</b><small>${v.docs.length} documents in storage order</small></header><div>${v.docs.map((d) => `<span class="mg-cell ${d.st}" title="_id ${nqEsc(String(d.id))}">${nqEsc(d.label)}</span>`).join("")}</div></section></div>`;
}
NQ_SIMS["mongo-index"] = {
  title: "Reading everything, or walking an index",
  engine: "doc",
  controls: [
    { k: "ix", type: "seg", label: "Index", opts: [["none", "Only _id"], ["price", "{ price: 1 }"], ["cat", "{ cat: 1 }"]], def: "none" },
    { k: "q", type: "seg", label: "Query", opts: [["price", "{ price: { $gte: 90 } }"], ["cat", '{ cat: "tree" }']], def: "price" },
    { k: "n", type: "range", label: "Documents", min: 40, max: 400, step: 20, def: 120 }
  ],
  run(p) {
    const c = mgCatalogue(+p.n), steps = [], f = p.q === "price" ? { price: { $gte: 90 } } : { cat: "tree" };
    if (p.ix !== "none") c.createIndex({ [p.ix]: 1 });
    const ixName = p.ix === "none" ? null : p.ix + "_1", label = (d) => p.q === "price" ? String(d.price) : d.cat.slice(0, 2);
    const match = new Set(c.docs.map((d, i) => nqMatch(d, f) ? i : -1).filter((i) => i >= 0));
    const e = c.explain(f), plan = c.plan(f), cmd = `db.products.find(${nqShow(f, 0)}).explain("executionStats")`;
    steps.push({ note: `${nqFmt(c.docs.length)} products. ${ixName ? `There is an index on ${p.ix}: a sorted list of (${p.ix}, pointer to the document).` : "The only index is on _id."} Query: <code>${esc3(nqShow(f, 0))}</code>.`, view: mgIndexView(c, ixName, { label }), log: ixName ? [[`db.products.createIndex({ ${p.ix}: 1 })`, `'${ixName}'`]] : [] });
    if (plan.stage === "COLLSCAN") {
      steps.push({ note: `${ixName ? `The index is on ${p.ix}, but the filter is on ${Object.keys(f)[0]}, so it cannot help. ` : ""}COLLSCAN: read every document and test it. ${match.size} of ${c.docs.length} match.`, view: mgIndexView(c, ixName, { label, scanAll: true, match }), metrics: [["Plan", "COLLSCAN", "warn"], ["Keys examined", e.executionStats.totalKeysExamined], ["Docs examined", e.executionStats.totalDocsExamined, "warn"], ["Returned", e.executionStats.nReturned]], log: [[cmd, `{ stage: 'COLLSCAN', totalDocsExamined: ${e.executionStats.totalDocsExamined}, nReturned: ${e.executionStats.nReturned} }`]], kind: "stale" });
    } else {
      const ix = c.indexes.find((x) => x.name === ixName), ents = c.entries(ix), lead = plan.bounds;
      const inB = (en) => lead.every((fld, i) => nqBound(nqPreds(f)[fld], en.k[i]));
      const first = ents.findIndex(inB), last = ents.length - 1 - [...ents].reverse().findIndex(inB);
      steps.push({ note: `IXSCAN: jump straight to the first entry with ${esc3(nqShow(f, 0))} in the sorted index (a B-tree search, a few steps), then walk forward while entries still match.`, view: mgIndexView(c, ixName, { label, walk: first >= 0 ? [first, last] : null }), metrics: [["Plan", "IXSCAN", "ok"], ["Keys examined", e.executionStats.totalKeysExamined]] });
      steps.push({
        note: `FETCH: follow the ${plan.docsExamined} pointers to their documents. ${c.docs.length - plan.docsExamined} documents are never touched.`,
        view: mgIndexView(c, ixName, { label, walk: first >= 0 ? [first, last] : null, fetched: new Set(plan.rows.map((d) => c.docs.indexOf(d))), match }),
        metrics: [["Plan", "IXSCAN", "ok"], ["Keys examined", e.executionStats.totalKeysExamined], ["Docs examined", e.executionStats.totalDocsExamined, "ok"], ["Returned", e.executionStats.nReturned]],
        log: [[cmd, `{ stage: 'FETCH', inputStage: { stage: 'IXSCAN', indexName: '${ixName}' }, totalKeysExamined: ${e.executionStats.totalKeysExamined}, totalDocsExamined: ${e.executionStats.totalDocsExamined}, nReturned: ${e.executionStats.nReturned} }`]],
        kind: "ok"
      });
    }
    steps.push({
      note: `Docs examined for ${e.executionStats.nReturned} results: ${e.executionStats.totalDocsExamined}. ${plan.stage === "COLLSCAN" ? "That grows with the whole collection." : "That grows only with the size of the answer."} An index costs memory and a little time on every insert, because each insert also adds an index entry.`,
      view: mgIndexView(c, ixName, { label, match, scanAll: plan.stage === "COLLSCAN", fetched: plan.stage === "COLLSCAN" ? null : new Set(plan.rows.map((d) => c.docs.indexOf(d))) }),
      metrics: [["Docs examined", e.executionStats.totalDocsExamined], ["Returned", e.executionStats.nReturned], ["Ratio", (e.executionStats.totalDocsExamined / Math.max(1, e.executionStats.nReturned)).toFixed(1) + " : 1"]],
      deep: "This planner scores each index by how much of the filter it pins. MongoDB instead tries candidate plans for a short while and caches the winner; on a single-field query like this both choose the same plan."
    });
    return { steps };
  },
  draw: mgIndexDraw
};
var MG_ESR = { esr: { cat: 1, price: 1, stock: 1 }, ers: { cat: 1, stock: 1, price: 1 }, rse: { stock: 1, cat: 1, price: 1 } };
NQ_SIMS["mongo-esr"] = {
  title: "Equality, Sort, Range",
  engine: "doc",
  controls: [{ k: "ix", type: "seg", label: "Compound index", opts: [["esr", "{ cat: 1, price: 1, stock: 1 }"], ["ers", "{ cat: 1, stock: 1, price: 1 }"], ["rse", "{ stock: 1, cat: 1, price: 1 }"]], def: "esr" }],
  run(p) {
    const c = mgCatalogue(120), steps = [], key = MG_ESR[p.ix], f = { cat: "herb", stock: { $gte: 20 } }, sort = { price: 1 };
    const name = c.createIndex(key), e = c.explain(f, { sort }), plan = c.plan(f, sort), ix = c.indexes.find((x) => x.name === name), ents = c.entries(ix);
    const lead = plan.stage === "IXSCAN" ? plan.bounds : [], preds = nqPreds(f), inB = (en) => lead.every((fld, i) => nqBound(preds[fld], en.k[i]));
    const first = ents.findIndex(inB), last = ents.length - 1 - [...ents].reverse().findIndex(inB);
    const label = (d) => d.cat === "herb" ? String(d.stock) : "";
    const cmd = `db.products.find({ cat: "herb", stock: { $gte: 20 } }).sort({ price: 1 })`;
    const v = (o) => mgIndexView(c, name, { label, ...o });
    steps.push({ note: `The query has an Equality (cat is "herb"), a Sort (by price) and a Range (stock at least 20). The index ${esc3(nqShow(key, 0))} keeps entries sorted by ${Object.keys(key).join(", then ")}.`, view: v({}), log: [[`db.products.createIndex(${nqShow(key, 0)})`, `'${name}'`]] });
    if (plan.stage === "COLLSCAN") {
      steps.push({ note: `The index starts with stock, a range. With cat second, this planner cannot pin a narrow slice, so it reads every document and sorts the matches in memory.`, view: v({ scanAll: true, match: new Set(c.docs.map((d, i) => nqMatch(d, f) ? i : -1).filter((i) => i >= 0)) }), metrics: [["Keys examined", e.executionStats.totalKeysExamined], ["Docs examined", e.executionStats.totalDocsExamined, "bad"], ["Sort in memory", e.inMemorySort ? "yes" : "no", e.inMemorySort ? "bad" : "ok"]], kind: "stale" });
    } else {
      steps.push({ note: `Walk the slice of the index where ${lead.join(" and ")} ${lead.length > 1 ? "are" : "is"} pinned: ${e.executionStats.totalKeysExamined} keys.${p.ix === "esr" ? " Inside the herb slice the entries are already in price order, but stock is checked on each one, so some keys are read and thrown away." : p.ix === "ers" ? " The slice is tight: cat, then stock from 20 up, so only matching keys are read." : " The index starts with a range, so the walk covers every category with stock from 20 up, and cat is checked afterwards on each one."}`, view: v({ walk: first >= 0 ? [first, last] : null }), metrics: [["Keys examined", e.executionStats.totalKeysExamined], ["Docs examined", e.executionStats.totalDocsExamined]] });
      steps.push({
        note: e.inMemorySort ? `But the matches come out in stock order, not price order. MongoDB must collect all ${e.executionStats.nReturned} and sort them in memory before returning the first one. On a big result that sort uses a lot of memory, and past 100 MB it has to spill to disk.` : `The matches come out already in price order, straight from the index, so nothing is sorted in memory and the first result can be returned at once.`,
        view: v({ walk: first >= 0 ? [first, last] : null, fetched: new Set(plan.rows.map((d) => c.docs.indexOf(d))), match: new Set(c.docs.map((d, i) => nqMatch(d, f) ? i : -1).filter((i) => i >= 0)) }),
        metrics: [["Keys examined", e.executionStats.totalKeysExamined], ["Docs examined", e.executionStats.totalDocsExamined], ["Returned", e.executionStats.nReturned], ["Sort in memory", e.inMemorySort ? "yes" : "no", e.inMemorySort ? "bad" : "ok"]],
        kind: e.inMemorySort ? "stale" : "ok"
      });
    }
    steps.push({
      note: "The ESR rule: put Equality fields first, then Sort fields, then Range fields. It trades a few extra keys examined for never sorting in memory, which is usually the better deal.",
      view: v({}),
      log: [[cmd + '.explain("executionStats")', `{ totalKeysExamined: ${e.executionStats.totalKeysExamined}, totalDocsExamined: ${e.executionStats.totalDocsExamined}, nReturned: ${e.executionStats.nReturned}, sort in memory: ${e.inMemorySort} }`]],
      metrics: [["Keys examined", e.executionStats.totalKeysExamined], ["Docs examined", e.executionStats.totalDocsExamined], ["Sort in memory", e.inMemorySort ? "yes" : "no", e.inMemorySort ? "bad" : "ok"]]
    });
    return { steps };
  },
  draw: mgIndexDraw
};
NQ_SIMS["mongo-multikey"] = {
  title: "Indexes on lists, and unique indexes",
  engine: "doc",
  controls: [{ k: "case", type: "seg", label: "Index", opts: [["multi", "{ tags: 1 } on a list"], ["unique", "unique { name: 1 }"], ["late", "unique index on duplicates"]], def: "multi" }],
  run(p) {
    const c = mgShop(), steps = [], label = (d) => d.name.slice(0, 5);
    if (p.case === "multi") {
      const name = c.createIndex({ tags: 1 }), ix = c.indexes.find((x) => x.name === name), ents = c.entries(ix);
      steps.push({ note: `An index on tags, a list. MongoDB makes it multikey: one entry for every element of every list. 8 documents, ${ents.length} entries.`, view: mgIndexView(c, name, { label }), log: [["db.products.createIndex({ tags: 1 })", `'${name}'`]], metrics: [["Documents", 8], ["Index entries", ents.length]] });
      const f = { tags: "pet-safe" }, plan = c.plan(f), e = c.explain(f), first = ents.findIndex((x) => x.k[0] === "pet-safe"), last = ents.length - 1 - [...ents].reverse().findIndex((x) => x.k[0] === "pet-safe");
      steps.push({ note: `find({ tags: "pet-safe" }) walks the "pet-safe" entries only: ${plan.docsExamined} documents, each list read once.`, view: mgIndexView(c, name, { label, walk: [first, last], fetched: new Set(plan.rows.map((d) => c.docs.indexOf(d))), match: new Set(plan.rows.map((d) => c.docs.indexOf(d))) }), metrics: [["Keys examined", e.executionStats.totalKeysExamined], ["Docs examined", e.executionStats.totalDocsExamined], ["Returned", e.executionStats.nReturned]], log: [['db.products.find({ tags: "pet-safe" })', c.find(f, { projection: { name: 1, _id: 0 } }).map((d) => nqShow(d, 0)).join("\n")]], kind: "ok" });
      steps.push({ note: "A document with a 50-tag list adds 50 entries, so long lists make the index large. And a compound index may contain at most one list field per document.", view: mgIndexView(c, name, { label }), metrics: [["Index entries", ents.length], ["Entries per document", (ents.length / 8).toFixed(2)]] });
    } else if (p.case === "unique") {
      const name = c.createIndex({ name: 1 }, { unique: true });
      steps.push({ note: "A unique index on name: the index refuses a second entry with the same key.", view: mgIndexView(c, name, { label }), log: [["db.products.createIndex({ name: 1 }, { unique: true })", `'${name}'`]] });
      const d = { _id: 9, name: "Mint", cat: "herb", price: 2 }, r = nqTry(() => c.insertOne(d));
      steps.push({ note: `Insert another Mint: ${esc3(r.err)}. The insert is rejected, so two products can never share a name, even when two requests arrive at the same moment.`, view: mgIndexView(c, name, { label, walk: (() => {
        const i = c.entries(c.indexes.find((x) => x.name === name)).findIndex((x) => x.k[0] === "Mint");
        return [i, i];
      })() }), log: [[`db.products.insertOne(${nqShow(d, 0)})`, "MongoServerError: " + r.err, "bad"]], metrics: [["Documents", c.docs.length]], kind: "fail" });
      const ok = c.insertOne({ _id: 10, name: "Sage", cat: "herb", price: 7 });
      steps.push({ note: "Sage is new, so it goes in and its entry lands in sorted position in the index.", view: mgIndexView(c, name, { label }), log: [['db.products.insertOne({ _id: 10, name: "Sage", cat: "herb", price: 7 })', `{ acknowledged: true, insertedId: ${ok.insertedId} }`]], metrics: [["Documents", c.docs.length]], kind: "ok" });
    } else {
      c.insertOne({ _id: 9, name: "Basil", cat: "herb", price: 5 });
      steps.push({ note: "A second Basil sneaks in while there is no unique index.", view: mgIndexView(c, null, { label }), log: [['db.products.insertOne({ _id: 9, name: "Basil", … })', "{ acknowledged: true, insertedId: 9 }"]], metrics: [["Documents", c.docs.length]] });
      const r = nqTry(() => c.createIndex({ name: 1 }, { unique: true }));
      steps.push({ note: `Now try to add the unique index: ${esc3(r.err)}. MongoDB will not build it until the duplicates are fixed. Add unique indexes before the data, not after.`, view: mgIndexView(c, null, { label }), log: [["db.products.createIndex({ name: 1 }, { unique: true })", "MongoServerError: " + r.err, "bad"]], kind: "fail" });
      const dup = c.aggregate([{ $group: { _id: "$name", n: { $sum: 1 } } }, { $match: { n: { $gt: 1 } } }]);
      steps.push({ note: "Find the duplicates with a pipeline, fix them, then build the index.", view: mgIndexView(c, null, { label }), log: [['db.products.aggregate([{ $group: { _id: "$name", n: { $sum: 1 } } }, { $match: { n: { $gt: 1 } } }])', nqShow(dup, 0)]] });
    }
    return { steps };
  },
  draw: mgIndexDraw
};
var MG_ORDERS = [
  { _id: 101, city: "Pune", status: "paid", amount: 40 },
  { _id: 102, city: "Lagos", status: "paid", amount: 25 },
  { _id: 103, city: "Pune", status: "refunded", amount: 60 },
  { _id: 104, city: "Oslo", status: "paid", amount: 90 },
  { _id: 105, city: "Lagos", status: "paid", amount: 35 },
  { _id: 106, city: "Pune", status: "paid", amount: 15 },
  { _id: 107, city: "Oslo", status: "pending", amount: 20 },
  { _id: 108, city: "Lagos", status: "paid", amount: 10 }
];
NQ_SIMS["mongo-agg"] = {
  title: "Documents flowing through stages",
  engine: "doc",
  controls: [{ k: "pipe", type: "text", label: "Pipeline", def: '[ { $match: { status: "paid" } }, { $group: { _id: "$city", total: { $sum: "$amount" }, orders: { $sum: 1 } } }, { $sort: { total: -1 } } ]' }],
  run(p) {
    const c = new NqCollection("orders");
    c.insertMany(MG_ORDERS.map(nqClone));
    const steps = [], t = mgParse(p.pipe, "pipeline");
    const col = (id, title, docs, o = {}) => ({ id, title, cap: `${docs.length} document${docs.length === 1 ? "" : "s"}`, gate: o.gate, docs: docs.map((d) => ({ d, k: o.key ? o.key(d) : mgKey(d), cls: o.cls ? o.cls(d) : "" })) });
    if (t.err || !Array.isArray(t.v) || !t.v.every(mgDoc)) {
      steps.push({ note: esc3(t.err || "A pipeline is a list of stages: [ { $match: … }, { $group: … } ]."), view: { cols: [col("in", "orders", c.docs)] }, kind: "fail" });
      return { steps };
    }
    const r = nqTry(() => nqAggregate(c.docs.map(nqClone), t.v, {}));
    const cmd = `db.orders.aggregate(${nqShow(t.v, 0)})`;
    if (r.err !== void 0) {
      steps.push({ note: "The pipeline failed: " + esc3(r.err), view: { cols: [col("in", "orders", c.docs)] }, log: [[cmd, "MongoServerError: " + r.err, "bad"]], kind: "fail" });
      return { steps };
    }
    steps.push({ note: `${c.docs.length} orders enter the pipeline. Each stage takes the documents the stage before it produced, changes them, and passes them on, like a conveyor belt.`, view: { cols: [col("run", "orders", c.docs)] }, log: [[cmd, "…"]] });
    let prev = c.docs.map(nqClone), prevKey = mgKey;
    r.stages.forEach((s, i) => {
      const op = s.op, label = `${op} ${nqShow(s.arg, 0)}`.slice(0, 40), id = "s" + i;
      if (op === "$group") {
        const gkey = (d) => "g" + JSON.stringify(nqCanon(nqExpr(s.arg._id, d) ?? null));
        const groups = s.docs.map((g) => g._id);
        steps.push({
          note: `${op}: every document goes to the pile for its _id expression ${esc3(nqShow(s.arg._id, 0))}. ${groups.length} pile${groups.length === 1 ? "" : "s"}: ${esc3(groups.map((g) => nqShow(g, 0)).join(", "))}.`,
          view: { cols: groups.map((g, j) => ({ id: "p" + j, title: "_id: " + nqShow(g, 0), gate: j === 0 ? op : "", cap: "", docs: prev.filter((d) => nqEq(nqExpr(s.arg._id, d) ?? null, g ?? null)).map((d) => ({ d, k: prevKey(d) })) })), cls: "piles" },
          metrics: [["In", s.in], ["Groups", groups.length]]
        });
        steps.push({
          note: `Each pile becomes one new document: the accumulators (${esc3(Object.keys(s.arg).filter((k) => k !== "_id").join(", "))}) are worked out over the pile. ${s.in} documents in, ${s.out} out.`,
          view: { cols: [col("run", "after " + op, s.docs, { gate: label, key: (d) => "g" + JSON.stringify(nqCanon(d._id ?? null)), cls: () => "new" })], nofall: true },
          metrics: [["In", s.in], ["Out", s.out]],
          kind: "ok"
        });
        prevKey = (d) => "g" + JSON.stringify(nqCanon(d._id ?? null));
        prev = s.docs;
        void gkey;
        return;
      }
      const keep = new Set(s.docs.map((d) => JSON.stringify(nqCanon(d._id ?? null))));
      if (op === "$match") steps.push({ note: `${op} ${esc3(nqShow(s.arg, 0))}: test each document like find() does. ${s.in - s.out} fail${s.in - s.out === 1 ? "s" : ""} and drop${s.in - s.out === 1 ? "s" : ""} out of the pipeline.`, view: { cols: [col("run", "testing", prev, { key: prevKey, cls: (d) => keep.has(JSON.stringify(nqCanon(d._id ?? null))) ? "cur" : "fail cur" })] }, metrics: [["In", s.in], ["Out", s.out]] });
      const same = ["$match", "$sort", "$limit", "$skip"].includes(op);
      steps.push({
        note: `${op === "$match" ? "The survivors move on." : op === "$sort" ? `${op} ${esc3(nqShow(s.arg, 0))}: the documents slide into order.` : op === "$limit" || op === "$skip" ? `${op} ${s.arg}: ${s.out} remain.` : `${op}: every document is reshaped.`} ${s.out} document${s.out === 1 ? "" : "s"} leave this stage.`,
        view: { cols: [col("run", "after " + op, s.docs, { gate: label, key: same ? prevKey : ((d) => "x" + i + JSON.stringify(nqCanon(d._id ?? null))) })] },
        metrics: [["In", s.in], ["Out", s.out]],
        kind: "ok"
      });
      if (!same) prevKey = (d) => "x" + i + JSON.stringify(nqCanon(d._id ?? null));
      prev = s.docs;
    });
    steps.push({ note: `The result: ${r.out.length} document${r.out.length === 1 ? "" : "s"}. Put $match first, so the later stages handle fewer documents and $match can use an index.`, view: { cols: [col("run", "result", r.out, { key: prevKey })] }, log: [[cmd, r.out.map((d) => nqShow(d, 0)).join("\n") || "(no documents)"]], metrics: [["Stages", r.stages.length], ["Out", r.out.length]] });
    return { steps };
  },
  draw: mgFlowDraw
};
NQ_SIMS["mongo-lookup"] = {
  title: "Joining with $lookup",
  engine: "doc",
  controls: [
    { k: "data", type: "seg", label: "Data", opts: [["ok", "Every order has its customer"], ["gone", "Customer c3 was deleted"]], def: "ok" },
    { k: "unwind", type: "seg", label: "Then", opts: [["plain", "$unwind"], ["keep", "$unwind, keep orders with no match"]], def: "plain" }
  ],
  run(p) {
    const cust = [{ _id: "c1", name: "Ana", city: "Pune" }, { _id: "c2", name: "Ben", city: "Lagos" }, { _id: "c3", name: "Cy", city: "Oslo" }].filter((x) => p.data === "ok" || x._id !== "c3");
    const orders = [{ _id: 201, customerId: "c1", amount: 40 }, { _id: 202, customerId: "c2", amount: 25 }, { _id: 203, customerId: "c1", amount: 15 }, { _id: 204, customerId: "c3", amount: 90 }];
    const db = { customers: cust }, steps = [];
    const lk = { $lookup: { from: "customers", localField: "customerId", foreignField: "_id", as: "customer" } }, uw = p.unwind === "plain" ? { $unwind: "$customer" } : { $unwind: { path: "$customer", preserveNullAndEmptyArrays: true } };
    const cols = (left, mid, o = {}) => ({ cols: [{ id: "o", title: o.lt || "orders", cap: `${left.length} documents`, docs: left.map((d) => ({ d, k: o.lk ? o.lk(d) : mgKey(d), full: !!o.full, cls: o.cls ? o.cls(d) : "" })) }, { id: "c", title: "customers", cap: `${cust.length} documents`, gate: o.gate || "", docs: cust.map((d) => ({ d, k: "c" + d._id, cls: (o.hiC || []).includes(d._id) ? "cur" : "" })) }] });
    steps.push({ note: "Orders point at customers by customerId, like a foreign key. $lookup fetches the matching customers into each order.", view: cols(orders), log: [["db.orders.find()", orders.map((d) => nqShow(d, 0)).join("\n")]] });
    const looked = nqAggregate(orders.map(nqClone), [lk], db).out;
    looked.forEach((d, i) => {
      const so = looked.slice(0, i + 1).concat(orders.slice(i + 1));
      steps.push({
        note: `Order ${d._id}: find customers whose _id is "${esc3(d.customerId)}" → ${d.customer.length ? esc3(d.customer.map((x) => x.name).join(", ")) : "none"}. The match is copied into a new list field, customer.${d.customer.length ? "" : " An empty list, because nobody matched."}`,
        view: cols(so, null, { full: true, cls: (x) => x._id === d._id ? d.customer.length ? "new" : "fail cur" : "", hiC: d.customer.map((x) => x._id), gate: "$lookup" }),
        metrics: [["Lookups", i + 1]],
        kind: d.customer.length ? "ok" : "stale"
      });
    });
    const out = nqAggregate(orders.map(nqClone), [lk, uw], db).out;
    steps.push({
      note: `${p.unwind === "plain" ? "$unwind" : "$unwind with preserveNullAndEmptyArrays"} turns each one-element list into a plain sub-document. ${out.length < orders.length ? `Order ${orders.find((o) => !out.some((x) => x._id === o._id))._id} had an empty list, so plain $unwind drops it, like an inner join.` : p.data === "gone" ? "The order with no customer is kept, with no customer field, like a left join." : "Every order kept its customer."}`,
      view: { cols: [{ id: "o", title: "result", cap: `${out.length} documents`, gate: "$unwind", docs: out.map((d) => ({ d, k: mgKey(d), full: true, cls: "new" })) }] },
      log: [[`db.orders.aggregate([${nqShow(lk, 0)}, ${nqShow(uw, 0)}])`, out.map((d) => nqShow(d, 0)).join("\n")]],
      metrics: [["Orders in", orders.length], ["Out", out.length, out.length < orders.length ? "warn" : ""]],
      kind: out.length < orders.length ? "stale" : "ok"
    });
    steps.push({ note: "$lookup runs one search per order. Index customers on the field you join (here _id, which always is), or each lookup reads the whole customers collection.", view: { cols: [{ id: "o", title: "result", cap: `${out.length} documents`, docs: out.map((d) => ({ d, k: mgKey(d), full: true })) }] } });
    return { steps };
  },
  draw: mgFlowDraw
};
NQ_SIMS["mongo-replica"] = {
  title: "A primary fails mid-write",
  engine: "dist",
  controls: [
    { k: "w", type: "seg", label: "Write concern", opts: [["1", "w: 1"], ["majority", 'w: "majority"']], def: "1" },
    { k: "lag", type: "range", label: "Replication lag (ms)", min: 20, max: 400, step: 20, def: 120 }
  ],
  run(p) {
    const nodes = ["mongo-1", "mongo-2", "mongo-3"], lag = +p.lag;
    const sim = nqLeaderSim(
      { nodes, lag: { "mongo-2": lag, "mongo-3": lag + 60 }, w: p.w === "1" ? 1 : "majority", electionMs: 1200 },
      [{ at: 0, op: "write", key: "stock", val: "25" }, { at: 1e3, op: "write", key: "stock", val: "24" }, { at: 1010, op: "kill", node: "mongo-1" }, { at: 3e3, op: "write", key: "stock", val: "23" }, { at: 4e3, op: "revive", node: "mongo-1" }, { at: 4500, op: "read", key: "stock" }]
    );
    const acked = sim.results.filter((x) => x.op === "write" && x.ok).map((x) => x.key);
    const steps = sim.frames.map((f) => ({
      note: f.note,
      view: { nodes: f.nodes, primary: f.primary, term: f.term, client: f.client, msgs: f.msgs.map((m) => ({ ...m, from: m.from === "client" ? "app" : m.from, to: m.to === "client" ? "app" : m.to })) },
      kind: f.kind,
      metrics: [["Term", f.term], ["Primary", f.primary || "none", f.primary ? "" : "bad"], ["Writes acknowledged", sim.results.filter((x) => x.op === "write" && x.ok).length]]
    }));
    const last = sim.frames[sim.frames.length - 1], rolled = last.nodes.flatMap((n) => n.rolled);
    steps.push({
      note: rolled.length ? `The app was told "ok" for stock = 24 (w: 1), yet it was rolled back: only the crashed primary had it. With w: 1 an acknowledged write can be lost when the primary fails.` : `Every write the app was told succeeded is still there. With w: "majority", "ok" means a majority holds the write, and any new primary is elected from that majority.`,
      view: { nodes: last.nodes, primary: last.primary, term: last.term, msgs: [] },
      kind: rolled.length ? "fail" : "ok",
      metrics: [["Acknowledged writes lost", rolled.length, rolled.length ? "bad" : "ok"], ["Final stock", String(last.nodes.find((n) => n.role === "primary").data.stock)]],
      deep: `Assumptions: secondaries copy the log ${lag} and ${lag + 60} ms behind, an election takes 1.2 s. In MongoDB the rolled-back write is saved to a rollback file for a person to inspect. ${acked.length} writes were acknowledged in this run.`
    });
    return { steps };
  },
  draw(v) {
    const W = 1e3, H = 420, pos = { "mongo-1": [470, 110], "mongo-2": [800, 300], "mongo-3": [470, 330] };
    const ms = [{ id: "app", kind: "app", x: 120, y: 220, title: "Your app", tag: v.client ? v.client.state === "fail" ? "write refused" : v.client.op === "write" ? `wrote ${v.client.key} = ${v.client.val}` : `read ${v.client.v}` : "" }];
    v.nodes.forEach((n) => ms.push({ id: n.id, kind: "db", x: pos[n.id][0], y: pos[n.id][1], title: n.id, tag: !n.up ? "down" : n.role, st: !n.up ? "down" : n.role === "primary" ? "cur" : "", body: `<span class="nq-big">stock = ${n.data.stock ?? "–"}</span>${n.rolled.length ? `<span class="nq-chip t-bad">rolled back ${nqEsc(n.rolled.join(", "))}</span>` : ""}`, sub: `oplog at #${n.opTime}` }));
    const p = v.primary;
    return nqStage(W, H, ms, [["app", p || "mongo-1", p ? "on" : "cut"], ...["mongo-1", "mongo-2", "mongo-3"].filter((n) => n !== p).map((n) => [p || "mongo-1", n, p ? "on" : "dim"])]);
  }
};
NQ_SIMS["mongo-shard"] = {
  title: "Where new orders land",
  engine: "dist",
  controls: [
    { k: "key", type: "seg", label: "Shard key", opts: [["date", "orderDate (ranged)"], ["hash", "orderDate (hashed)"], ["cust", "customerId (ranged)"]], def: "date" },
    { k: "q", type: "seg", label: "Then query by", opts: [["key", "the shard key"], ["other", "another field"]], def: "key" }
  ],
  run(p) {
    const r = nqRand(21), shards = ["shard A", "shard B", "shard C"], steps = [];
    const old = Array.from({ length: 30 }, (_, i) => ({ _id: 1e3 + i, day: i, cust: "c" + String(Math.floor(r() * 90) + 10).padStart(2, "0") }));
    const fresh = Array.from({ length: 6 }, (_, i) => ({ _id: 2e3 + i, day: 30 + i, cust: "c" + String(Math.floor(r() * 90) + 10).padStart(2, "0") }));
    const hashOf = (d) => nqTokenFrac(nqMurmur3("day" + d.day));
    const val = (d) => p.key === "date" ? d.day : p.key === "hash" ? hashOf(d) : d.cust;
    const sorted = old.map(val).sort((a, b) => a < b ? -1 : a > b ? 1 : 0), cut = [sorted[10], sorted[20]];
    const shardOf = (d) => {
      const x = val(d);
      return x < cut[0] ? 0 : x < cut[1] ? 1 : 2;
    };
    const where = (docs) => shards.map((s, i) => docs.filter((d) => shardOf(d) === i));
    const fmtK = (x) => p.key === "date" ? "day " + x : p.key === "hash" ? x.toFixed(3) : x;
    const ranges = [`MinKey to ${fmtK(cut[0])}`, `${fmtK(cut[0])} to ${fmtK(cut[1])}`, `${fmtK(cut[1])} to MaxKey`];
    const view = (have2, router, hl = {}) => ({ shards: shards.map((s, i) => ({ id: s, range: ranges[i], docs: where(have2)[i].map((d) => ({ id: d._id, k: "o" + d._id, label: p.key === "cust" ? d.cust : "d" + d.day, cls: hl.new && hl.new === d._id ? "new" : "" })), hot: hl.hot === i, asked: (hl.asked || []).includes(i) })), router: (router || []).map((d) => ({ id: d._id, k: "o" + d._id, label: p.key === "cust" ? d.cust : "d" + d.day })), key: p.key });
    const keyName = p.key === "cust" ? "customerId" : "orderDate";
    steps.push({ note: `Orders are split over three shards by ${p.key === "hash" ? "a hash of orderDate" : keyName}. Each shard owns a range of ${p.key === "hash" ? "hash values" : "key values"} (a chunk); the router, mongos, sends each request to the shard that owns it.`, view: view(old), log: [[`sh.shardCollection("shop.orders", { ${keyName}: ${p.key === "hash" ? '"hashed"' : 1} })`, "{ ok: 1 }"]], metrics: shards.map((s, i) => [s, where(old)[i].length + " orders"]) });
    const have = old.slice();
    const count = [0, 0, 0];
    fresh.forEach((d, i) => {
      const s = shardOf(d);
      count[s]++;
      steps.push({
        note: `New order on day ${d.day} for ${d.cust}: ${p.key === "hash" ? `its hash is ${hashOf(d).toFixed(3)}` : `its ${keyName} is ${p.key === "date" ? "day " + d.day : d.cust}`}, so it goes to ${shards[s]}.${p.key === "date" && i === 2 ? " Every new date is bigger than all the old ones, so every insert lands in the last chunk." : ""}`,
        view: { ...view(have, [d]), router: [{ id: d._id, k: "o" + d._id, label: p.key === "cust" ? d.cust : "d" + d.day }] },
        metrics: shards.map((x, j) => [x + " new", count[j], count[j] >= 4 ? "bad" : ""])
      });
      have.push(d);
      steps.push({ note: `Stored on ${shards[s]}.`, view: view(have, [], { new: d._id, hot: count[s] >= 4 ? s : -1 }), metrics: shards.map((x, j) => [x + " new", count[j], count[j] >= 4 ? "bad" : ""]) });
    });
    const busiest = Math.max(...count);
    steps.push({ note: busiest === fresh.length ? `All ${fresh.length} new orders went to one shard. A key that only grows (a date, a counter) sends every insert to the same chunk: one hot shard does all the work while the others idle.` : busiest > fresh.length / 2 ? `The new orders landed ${count.join(", ")} across the shards: uneven in this small sample, because these customers happen to fall in one range, but each new order can go anywhere, so over time the load is shared.` : `The new orders spread over the shards (${count.join(", ")}), so the insert load is shared.`, view: view(have, [], { hot: busiest === fresh.length ? count.indexOf(busiest) : -1 }), kind: busiest === fresh.length ? "fail" : "ok", metrics: shards.map((x, j) => [x + " new", count[j], count[j] === busiest && busiest === fresh.length ? "bad" : ""]) });
    if (p.q === "key") {
      const t = fresh[4], s = shardOf(t);
      steps.push({
        note: `Find the order with ${keyName} = ${p.key === "cust" ? t.cust : "day " + t.day}: the router knows which chunk holds it and asks only ${shards[s]}. A targeted query.${p.key === "hash" ? " Hashed keys still allow this for exact matches, but a range of dates would have to ask every shard." : ""}`,
        view: view(have, [], { asked: [s] }),
        metrics: [["Shards asked", 1, "ok"]],
        kind: "ok",
        log: [[`db.orders.find({ ${keyName}: ${p.key === "cust" ? `"${t.cust}"` : "ISODate(…day " + t.day + ")"} })`, `targeted: ${shards[s]}`]]
      });
    } else {
      const other = p.key === "cust" ? "orderDate" : "customerId";
      steps.push({ note: `Find orders by ${other}, which is not the shard key: the router cannot know where they are, so it asks all three shards and merges the answers. A scatter-gather query costs every shard some work.`, view: view(have, [], { asked: [0, 1, 2] }), metrics: [["Shards asked", 3, "warn"]], kind: "stale", log: [[`db.orders.find({ ${other}: … })`, "scatter-gather: shard A, shard B, shard C"]] });
    }
    steps[steps.length - 1].deep = "A good shard key has many distinct values, spreads writes evenly, and appears in your most common queries. Real MongoDB hashes with its own function; this model uses Murmur3, which spreads the same way. Chunk boundaries here split the first 30 orders into thirds.";
    return { steps };
  },
  draw(v) {
    return `<div class="mg-shards"><section class="mg-router" data-home="router"><header><b>mongos</b><small>router</small></header><div>${v.router.map((d) => `<span class="mg-dot new" data-k="${d.k}">${nqEsc(d.label)}</span>`).join("") || '<p class="mg-none">idle</p>'}</div></section>
      ${v.shards.map((s) => `<section class="mg-shard${s.hot ? " hot" : ""}${s.asked ? " asked" : ""}" data-home="${nqEsc(s.id)}" data-node="${nqEsc(s.id)}"><header><b>${nqEsc(s.id)}</b><small>${nqEsc(s.range)}</small></header><div>${s.docs.map((d) => `<span class="mg-dot ${d.cls}" data-k="${d.k}">${nqEsc(d.label)}</span>`).join("")}</div><footer>${s.docs.length} orders</footer></section>`).join("")}</div>`;
  }
};

// src/js/41-nosql-3-dynamo.js
var DD_ORDERS = [
  { customer: "ana", placed: "2025-01-14#o101", total: 40, status: "shipped" },
  { customer: "ana", placed: "2025-02-03#o107", total: 125, status: "shipped" },
  { customer: "ana", placed: "2025-03-22#o115", total: 18, status: "pending" },
  { customer: "ben", placed: "2025-01-20#o103", total: 260, status: "shipped" },
  { customer: "ben", placed: "2025-03-02#o111", total: 75, status: "paid" },
  { customer: "cy", placed: "2025-01-09#o100", total: 12, status: "shipped" },
  { customer: "cy", placed: "2025-02-11#o108", total: 310, status: "paid" },
  { customer: "cy", placed: "2025-02-28#o110", total: 64, status: "shipped" },
  { customer: "cy", placed: "2025-03-15#o113", total: 150, status: "pending" },
  { customer: "cy", placed: "2025-03-30#o116", total: 9, status: "paid" },
  { customer: "sam", placed: "2025-02-17#o109", total: 88, status: "shipped" },
  { customer: "sam", placed: "2025-03-05#o112", total: 430, status: "paid" }
];
function ddOrders(o = {}) {
  const t = new NqTable({ name: "Orders", pk: "customer", sk: "placed", ...o });
  DD_ORDERS.forEach((x) => t.put(nqDdbClone(x)));
  t.used = { rcu: 0, wcu: 0 };
  return t;
}
var ddK = (t, it) => "i" + t.key(it);
var ddU = (n) => Math.round(n * 10) / 10 + (n === 1 ? " unit" : " units");
var ddJ = (o) => JSON.stringify(o).replace(/"([A-Za-z_][\w]*)":/g, "$1: ").replace(/,(?=[a-z"])/g, ", ");
function ddTry(f) {
  try {
    return { r: f() };
  } catch (e) {
    return { err: e };
  }
}
var ddShort = (v) => typeof v === "string" ? v.replace(/^2025-/, "").replace(/^ORDER#2025-/, "ORDER#") : v;
function ddText(it, F) {
  return F.filter((f) => it[f] !== void 0).map((f, i) => `<span class="dd-v${i === 0 ? " k" : ""}">${nqEsc(ddShort(it[f]))}</span>`).join("");
}
var ddDraw = (v) => (v.legend ? `<p class="dd-legend">Each item shows ${nqEsc(v.legend.join(" · "))}${v.legend.some((f) => f === "placed" || f === "SK") ? " (dates in 2025)" : ""}</p>` : "") + mgFlow(v.cols, v);
function ddParts(t, o = {}) {
  const P = o.P || 3, cols = [];
  for (let i = 0; i < P; i++) {
    const its = [...t.items.values()].filter((it) => t.partitionOf(it[t.pk], P) === i && !(o.hide && o.hide.has(ddK(t, it)))).sort((a, b) => nqDdbCmp(String(a[t.pk]), String(b[t.pk])) || (t.sk ? nqDdbCmp(a[t.sk], b[t.sk]) : 0));
    cols.push({
      id: "p" + i,
      title: `partition ${i + 1}`,
      cap: `${its.length} item${its.length === 1 ? "" : "s"}`,
      cls: o.colCls ? o.colCls(i) : "",
      empty: "empty",
      docs: its.map((it) => ({ d: it, k: ddK(t, it), text: ddText(it, o.fields || Object.keys(it)), cls: o.cls ? o.cls(it) : "" }))
    });
  }
  const F = o.fields || [];
  const out = o.out ? [{ id: "out", cls: "dd-out", empty: "nothing yet", ...o.out, docs: o.out.docs.map((x) => ({ ...x, text: ddText(x.d, x.fields || F) })) }] : [];
  return { cols: [...o.before || [], ...cols, ...o.extra || [], ...out], cls: `dd-flow dd-p${P}`, nofall: o.nofall, legend: F.length ? F : null };
}
var DD_F = ["customer", "placed", "total"];
NQ_SIMS["ddb-table"] = {
  title: "Where items land, and what the key means",
  engine: "ddb",
  controls: [{ k: "key", type: "seg", label: "Primary key", opts: [["pk", "customer only"], ["pksk", "customer + placed"]], def: "pksk" }],
  run(p) {
    const steps = [], two = p.key === "pksk";
    const t = new NqTable({ name: "Orders", pk: "customer", sk: two ? "placed" : null });
    const F = ["customer", "placed", "total"];
    const view = (cls, extra = {}) => ddParts(t, { fields: F, cls, ...extra });
    steps.push({
      note: two ? "A new table, Orders. Its primary key has two parts: customer (the partition key) and placed (the sort key, the date and order id). No other columns are declared: every other attribute is free-form." : "A new table, Orders, whose primary key is just customer. Every other attribute is free-form.",
      view: view(),
      log: [[`aws dynamodb create-table --table-name Orders --key-schema AttributeName=customer,KeyType=HASH${two ? " AttributeName=placed,KeyType=RANGE" : ""}`, '"TableStatus": "CREATING"']],
      deep: "DynamoDB hashes the partition key to pick a partition. Its real hash function is not published, so this model uses FNV-1a over 3 partitions to show the idea."
    });
    const first = nqDdbClone(DD_ORDERS[0]);
    t.put(first);
    steps.push({
      note: `PutItem ana's order from January. The partition key "ana" is hashed, which picks partition ${t.partitionOf("ana", 3) + 1}. That is where all of ana's items will live.`,
      view: view((it) => "fresh"),
      log: [[`aws dynamodb put-item --table-name Orders --item '${ddJ(first)}'`, "{}"]],
      metrics: [["Items", t.items.size]]
    });
    const second = nqDdbClone(DD_ORDERS[1]);
    const old = t.items.get(t.key(second));
    t.put(second);
    steps.push({
      note: old ? `PutItem ana's February order. Its key is still just "ana", the same as the January order, so PutItem replaced it. No error, no warning: order o101 is gone.` : `PutItem ana's February order. Same partition key, different sort key, so it is a new item. It sits next to the January one, kept in sort-key order.`,
      view: view((it) => it.placed === second.placed ? old ? "fail cur" : "fresh" : ""),
      kind: old ? "fail" : "ok",
      log: [[`aws dynamodb put-item --table-name Orders --item '${ddJ(second)}'`, "{}"]],
      metrics: [["Items", t.items.size, old ? "bad" : ""]]
    });
    DD_ORDERS.slice(2).forEach((x) => t.put(nqDdbClone(x)));
    steps.push({
      note: two ? `The other 10 orders go in. Each customer's orders gather in one partition, sorted by placed. 12 orders, 12 items.` : `The other 10 orders go in, but each customer can only ever have one item: ${t.items.size} items survive out of 12 orders. The rest were silently replaced.`,
      view: view(),
      kind: two ? "ok" : "fail",
      metrics: [["Orders written", 12], ["Items in the table", t.items.size, two ? "ok" : "bad"]]
    });
    const g = ddTry(() => t.get({ customer: "cy" }));
    steps.push({
      note: g.err ? 'GetItem needs the whole primary key. Asking for { customer: "cy" } alone is rejected, because cy has five items. To get all of them you Query the partition (two lessons on).' : `GetItem { customer: "cy" } returns exactly one item, cy's last order. With a one-part key there is nothing else to fetch.`,
      view: view((it) => it.customer === "cy" ? g.err ? "dim" : "cur" : ""),
      kind: g.err ? "fail" : "info",
      log: [[`aws dynamodb get-item --table-name Orders --key '{"customer": {"S": "cy"}}'`, g.err ? g.err.message : ddJ(g.r.Item), g.err ? "bad" : ""]]
    });
    steps.push({ note: two ? "Choose the partition key for how you will look things up, and the sort key for how items under it should be ordered and sliced." : "A key that is not unique per item loses data without telling you. Switch the key to customer + placed in Inputs.", view: view() });
    return { steps };
  },
  draw: ddDraw
};
NQ_SIMS["ddb-cond"] = {
  title: "Writes that check first",
  engine: "ddb",
  controls: [{ k: "case", type: "seg", label: "Case", opts: [["blind", "Sign-up, no condition"], ["guard", "Sign-up, attribute_not_exists"], ["version", "Two servers, version check"]], def: "blind" }],
  run(p) {
    const steps = [];
    if (p.case !== "version") {
      const t2 = new NqTable({ name: "Users", pk: "username" }), guard = p.case === "guard";
      const o = guard ? { ConditionExpression: "attribute_not_exists(username)" } : {};
      const cmd = (it) => `aws dynamodb put-item --table-name Users --item '${ddJ(it)}'${guard ? ' \\\n  --condition-expression "attribute_not_exists(username)"' : ""}`;
      const view2 = (cls) => ddParts(t2, { P: 3, cls });
      steps.push({ note: 'Usernames must be unique, and the username is the key. Two people try to sign up as "sam" a moment apart.', view: view2() });
      const a2 = { username: "sam", email: "sam.a@example.com", joined: "2025-03-01" };
      t2.put(a2, o);
      steps.push({ note: guard ? 'The first sign-up is written: its condition, "no item with this key exists yet", is true.' : "The first sign-up is written.", view: view2(() => "fresh"), log: [[cmd(a2), "{}"]], kind: "ok" });
      const b3 = { username: "sam", email: "sam.b@example.com", joined: "2025-03-01" };
      const r2 = ddTry(() => t2.put(b3, o));
      steps.push({
        note: r2.err ? 'The second sign-up checks the same condition, which is now false: an item with this key exists. It fails with ConditionalCheckFailedException and the first account is untouched. The app can say "name taken".' : "The second sign-up has no condition, so PutItem simply replaces the first account. The first person's email is gone and nobody was told.",
        view: view2(() => r2.err ? "cur" : "fail cur"),
        kind: r2.err ? "ok" : "fail",
        log: [[cmd(b3), r2.err ? "An error occurred (ConditionalCheckFailedException): The conditional request failed" : "{}", r2.err ? "bad" : ""]],
        metrics: [["Accounts named sam", 1], ["Email on the account", t2.get({ username: "sam" }).Item.email, r2.err ? "ok" : "bad"]]
      });
      steps.push({ note: "The check and the write happen together, inside DynamoDB, so nothing can sneak in between them. A failed condition still costs a write unit.", view: view2() });
      return { steps };
    }
    const t = new NqTable({ name: "Stock", pk: "sku" });
    t.put({ sku: "mint", stock: 10, version: 3 });
    const S = () => t.get({ sku: "mint" }, { ConsistentRead: true }).Item;
    const view = (a2, b3, cls) => ({ cols: [
      { id: "sa", title: "server A", cap: "its copy", docs: a2 ? [{ d: a2, k: "ca", cls: a2.cls }] : [], empty: "nothing read" },
      { id: "tb", title: "table Stock", cap: "1 item", docs: [{ d: S(), k: "mint", cls: cls || "" }] },
      { id: "sb", title: "server B", cap: "its copy", docs: b3 ? [{ d: b3, k: "cb", cls: b3.cls }] : [], empty: "nothing read" }
    ] });
    const up = (stock, ver) => ({ UpdateExpression: "SET stock = :s, version = :n", ConditionExpression: "version = :v", ExpressionAttributeValues: { ":s": stock, ":n": ver + 1, ":v": ver } });
    const ucmd = (stock, ver) => `update-item --key '{"sku":{"S":"mint"}}' --update-expression "SET stock = :s, version = :n" --condition-expression "version = :v"  (:s=${stock}, :n=${ver + 1}, :v=${ver})`;
    steps.push({ note: "One item: mint, stock 10, version 3. Two app servers each sell one mint at the same moment.", view: view() });
    const a = S(), b = S();
    steps.push({ note: "Both servers read the item. Both see stock 10 at version 3.", view: view({ ...a, cls: "new" }, { ...b, cls: "new" }), log: [[`get-item --key '{"sku":{"S":"mint"}}' --consistent-read  (A and B)`, ddJ(a)]] });
    t.update({ sku: "mint" }, up(9, 3));
    steps.push({ note: 'Server A writes stock 9 with the condition "version is still 3". It is, so the write succeeds and the version becomes 4.', view: view({ ...a, cls: "dim" }, b, "fresh"), log: [[ucmd(9, 3), "{}"]], kind: "ok", metrics: [["Stock", S().stock], ["Version", S().version]] });
    const r = ddTry(() => t.update({ sku: "mint" }, up(9, 3)));
    steps.push({
      note: 'Server B also writes stock 9 with "version is still 3". It is now 4, so the write is refused. Without the check, B would have overwritten A and one sale would vanish from the stock count.',
      view: view(null, { ...b, cls: "fail cur" }, ""),
      kind: "fail",
      log: [[ucmd(9, 3), r.err ? "An error occurred (ConditionalCheckFailedException): The conditional request failed" : "{}", "bad"]],
      metrics: [["Stock", S().stock], ["Version", S().version]]
    });
    const b2 = S();
    t.update({ sku: "mint" }, up(b2.stock - 1, b2.version));
    steps.push({
      note: `Server B reads again (stock ${b2.stock}, version ${b2.version}) and retries: stock ${b2.stock - 1}, version ${b2.version + 1}. Both sales are counted. This is optimistic locking: no locks, just a check at write time and a retry when it fails.`,
      view: view(null, { ...S(), cls: "new" }, "fresh"),
      kind: "ok",
      log: [[ucmd(b2.stock - 1, b2.version), "{}"]],
      metrics: [["Stock", S().stock, "ok"], ["Sales counted", 2, "ok"]]
    });
    return { steps };
  },
  draw: ddDraw
};
NQ_SIMS["ddb-capacity"] = {
  title: "What a read and a write cost",
  engine: "ddb",
  controls: [
    { k: "kb", type: "range", label: "Item size (KB)", min: 1, max: 40, step: 1, def: 6 },
    { k: "read", type: "seg", label: "Read", opts: [["eventual", "Eventually consistent"], ["strong", "Strongly consistent"]], def: "eventual" }
  ],
  run(p) {
    const steps = [], kb = +p.kb, strong = p.read === "strong";
    const t = new NqTable({ name: "Notes", pk: "user", sk: "id" });
    const mk = (i) => {
      const it = { user: "cy", id: "n" + String(i).padStart(2, "0"), body: "" };
      it.body = "x".repeat(Math.max(0, kb * 1024 - nqDdbSize(it)));
      return it;
    };
    const size = nqDdbSize(mk(0));
    const view = (units, label, cls, extra) => ({ units, label, size, n: t.items.size, cls, ...extra });
    steps.push({ note: `One note is ${(size / 1024).toFixed(1)} KB: its key, plus the text. DynamoDB charges by the size of what it reads and writes, rounded up.`, view: view(0, ""), metrics: [["Item size", (size / 1024).toFixed(1) + " KB"]] });
    const w = t.put(mk(0)).ConsumedCapacity.WriteCapacityUnits;
    steps.push({ note: `Write it: one write unit per 1 KB, rounded up, so ${ddU(w)}.`, view: view(w, "write units", "w"), log: [["put-item --table-name Notes --return-consumed-capacity TOTAL", `"WriteCapacityUnits": ${w}`]], metrics: [["Write", ddU(w)]] });
    const r = t.get({ user: "cy", id: "n00" }, { ConsistentRead: strong }).ConsumedCapacity.ReadCapacityUnits;
    steps.push({
      note: `Read it back: one read unit per 4 KB, rounded up${strong ? ". A strongly consistent read pays the full price and always sees the latest write" : ", and an eventually consistent read costs half. It may miss a write from the last second or so"}: ${ddU(r)}.`,
      view: view(r, "read units", "r"),
      log: [[`get-item --table-name Notes --key '{"user":{"S":"cy"},"id":{"S":"n00"}}'${strong ? " --consistent-read" : ""}`, `"ReadCapacityUnits": ${r}`]],
      metrics: [["Read", ddU(r)]]
    });
    for (let i = 1; i < 10; i++) t.put(mk(i));
    const gets = 10 * r, q = t.query({ KeyConditionExpression: "#u = :u", ExpressionAttributeNames: { "#u": "user" }, ExpressionAttributeValues: { ":u": "cy" }, ConsistentRead: strong }).ConsumedCapacity.ReadCapacityUnits;
    steps.push({
      note: `Read 10 such notes. Ten GetItems round up each item: ${ddU(gets)}. One Query adds up the bytes first and rounds once: ${ddU(q)}.${q < gets ? " Reading related items together is cheaper." : ""}`,
      view: view(q, "read units for 10 notes", "r", { vs: gets }),
      log: [['query --table-name Notes --key-condition-expression "#u = :u"  (#u = user, a reserved word)', `"Count": 10, "ReadCapacityUnits": ${q}`]],
      metrics: [["10 × GetItem", ddU(gets)], ["1 × Query", ddU(q), q < gets ? "ok" : ""]]
    });
    const big = { user: "cy", id: "huge", body: "x".repeat(410 * 1024) }, e = ddTry(() => t.put(big));
    steps.push({
      note: "One more rule: an item can be at most 400 KB. A 410 KB note is refused. Large files belong in object storage, with only their address in the item.",
      view: view(0, "", "fail", { huge: true }),
      kind: "fail",
      log: [[`put-item --table-name Notes --item '{ ..., "body": 410 KB }'`, e.err.message, "bad"]]
    });
    return { steps };
  },
  draw(v) {
    const shown = Math.min(v.units, 60), dots = Array.from({ length: Math.ceil(shown) }, (_, i) => `<span class="dd-u ${v.cls}${shown - i < 1 ? " half" : ""}" data-k="u${i}"></span>`).join("");
    return `<div class="mg-model"><div class="mg-big${v.huge ? " fail cur" : ""}" data-k="note"><header><b>Notes</b> · ${v.huge ? "body 410 KB" : `${v.n} item${v.n === 1 ? "" : "s"}`}</header>
      <div class="mg-f"><i>user</i>'cy'</div><div class="mg-f"><i>id</i>'n00'</div><div class="mg-f"><i>body</i>${v.huge ? "410 KB of text" : `${(v.size / 1024).toFixed(1)} KB of text`}</div></div>
      <div class="mg-gauge dd-units"><span>${v.label ? nqEsc(v.label) : "capacity used"}</span><b>${v.units ? ddU(v.units) : "–"}</b><div class="dd-us">${dots}</div>${v.vs ? `<small>ten GetItems: ${ddU(v.vs)}</small>` : ""}</div></div>`;
  }
};
var DD_KC = {
  all: { kc: "customer = :c", vals: { ":c": "cy" }, say: "every order of cy" },
  month: { kc: "customer = :c AND begins_with(placed, :m)", vals: { ":c": "cy", ":m": "2025-02" }, say: "cy's orders in February" },
  range: { kc: "customer = :c AND placed BETWEEN :a AND :b", vals: { ":c": "cy", ":a": "2025-02-15", ":b": "2025-03-20" }, say: "cy's orders from 15 February to 20 March" },
  latest: { kc: "customer = :c", vals: { ":c": "cy" }, back: true, limit: 2, say: "cy's 2 newest orders" },
  bad: { kc: "customer = :c AND #t > :x", vals: { ":c": "cy", ":x": 100 }, names: { "#t": "total" }, say: "cy's orders over 100, as a key condition" }
};
NQ_SIMS["ddb-query"] = {
  title: "Query reads one partition, in order",
  engine: "ddb",
  controls: [{ k: "q", type: "seg", label: "Ask for", opts: [["all", "All of cy"], ["month", "begins_with February"], ["range", "BETWEEN two dates"], ["latest", "Newest 2"], ["bad", "total > 100"]], def: "month" }],
  run(p) {
    const t = ddOrders(), Q = DD_KC[p.q], steps = [], home = t.partitionOf("cy", 3);
    const o = { KeyConditionExpression: Q.kc, ExpressionAttributeValues: Q.vals, ExpressionAttributeNames: Q.names, ScanIndexForward: Q.back ? false : void 0, Limit: Q.limit };
    const cmd = `aws dynamodb query --table-name Orders --key-condition-expression "${Q.kc}"${Q.back ? " --no-scan-index-forward" : ""}${Q.limit ? " --limit " + Q.limit : ""}`;
    steps.push({ note: `Question: ${Q.say}. The Orders table has 12 items in 3 partitions, keyed by customer and sorted by placed.`, view: ddParts(t, { fields: DD_F }) });
    const r = ddTry(() => t.query(o));
    if (r.err) {
      steps.push({ note: "Rejected: a key condition may only use the partition key (with =) and the sort key. total is neither, so it cannot narrow a Query. The filter lesson shows how to drop rows by other attributes, and what that costs.", view: ddParts(t, { fields: DD_F }), kind: "fail", log: [[cmd, r.err.message, "bad"]] });
      return { steps };
    }
    steps.push({ note: `Hash "cy": partition ${home + 1}. The other partitions are never touched, however big the table grows.`, view: ddParts(t, { fields: DD_F, colCls: (i) => i === home ? "cur" : "dim", cls: (it) => it.customer === "cy" ? "look" : "" }), metrics: [["Partitions touched", 1, "ok"]] });
    const got = new Set(r.r.Items.map((it) => ddK(t, it)));
    steps.push({
      note: `Inside the partition, cy's items are already sorted by placed, so DynamoDB jumps to the first match and reads forward${Q.back ? ", here backwards from the newest" : ""}, stopping ${Q.limit ? `after ${Q.limit}` : "at the last match"}. ${r.r.Count} item${r.r.Count === 1 ? "" : "s"} come back${Q.back ? ", newest first" : ""}.`,
      view: ddParts(t, { fields: DD_F, hide: got, colCls: (i) => i === home ? "cur" : "dim", out: { title: "result", cap: `${r.r.Count} items`, gate: "Query", gateCls: "db-pass", docs: r.r.Items.map((it) => ({ d: it, k: ddK(t, it), fields: DD_F, cls: "new" })) } }),
      log: [[cmd, r.r.Items.map((it) => `${it.customer}  ${it.placed}  ${it.total}`).join("\n") + (r.r.LastEvaluatedKey ? `
LastEvaluatedKey: ${ddJ(r.r.LastEvaluatedKey)}` : "")]],
      kind: "ok",
      metrics: [["Items read", r.r.ScannedCount], ["Returned", r.r.Count], ["Read units", ddU(r.r.ConsumedCapacity.ReadCapacityUnits)]]
    });
    steps.push({ note: "A Query always names one partition key value exactly. The sort key can then be =, &lt;, &lt;=, &gt;, &gt;=, BETWEEN or begins_with, and the order can be reversed. Anything else needs a different key or an index.", view: ddParts(t, { fields: DD_F, hide: got, out: { title: "result", cap: `${r.r.Count} items`, docs: r.r.Items.map((it) => ({ d: it, k: ddK(t, it), fields: DD_F })) } }) });
    return { steps };
  },
  draw: ddDraw
};
NQ_SIMS["ddb-filter"] = {
  title: "A filter after the read",
  engine: "ddb",
  controls: [
    { k: "f", type: "seg", label: "Filter", opts: [["none", "No filter"], ["big", "total >= 100"], ["paid", "status = paid"]], def: "big" },
    { k: "limit", type: "seg", label: "Limit", opts: [["none", "No limit"], ["3", "Limit 3"]], def: "none" }
  ],
  run(p) {
    const t = ddOrders(), steps = [], home = t.partitionOf("cy", 3);
    const F = { none: null, big: { fe: "#t >= :min", names: { "#t": "total" }, vals: { ":min": 100 } }, paid: { fe: "#s = :p", names: { "#s": "status" }, vals: { ":p": "paid" } } }[p.f];
    const o = { KeyConditionExpression: "customer = :c", ExpressionAttributeValues: { ":c": "cy", ...F ? F.vals : {} }, FilterExpression: F ? F.fe : void 0, ExpressionAttributeNames: F ? F.names : void 0, Limit: p.limit === "3" ? 3 : void 0 };
    const r = t.query(o), keep = new Set(r.Items.map((it) => ddK(t, it)));
    const read = t.query({ KeyConditionExpression: "customer = :c", ExpressionAttributeValues: { ":c": "cy" }, Limit: o.Limit }).Items, readK = new Set(read.map((it) => ddK(t, it)));
    const Fs = ["customer", "placed", "total", "status"];
    const cmd = `aws dynamodb query --table-name Orders --key-condition-expression "customer = :c"${F ? ` \\
  --filter-expression "${F.fe}" --expression-attribute-names '${JSON.stringify(F.names)}'` : ""}${o.Limit ? " --limit 3" : ""}`;
    steps.push({ note: `Question: cy's orders${F ? p.f === "big" ? " of 100 or more" : " that are paid" : ""}${o.Limit ? ", at most 3" : ""}. ${F ? `${p.f === "big" ? "total" : "status"} is not part of the key, so it can only be a filter. And it is a reserved word, so the request calls it ${Object.keys(F.names)[0]}.` : "No filter this time."}`, view: ddParts(t, { fields: Fs, colCls: (i) => i === home ? "cur" : "dim" }) });
    steps.push({
      note: `The Query reads cy's items first: ${read.length}${o.Limit ? ", because Limit counts items read, not items returned" : ""}. This is what you pay for.`,
      view: ddParts(t, { fields: Fs, colCls: (i) => i === home ? "cur" : "dim", cls: (it) => readK.has(ddK(t, it)) ? "look" : "" }),
      metrics: [["Items read", r.ScannedCount], ["Read units", ddU(r.ConsumedCapacity.ReadCapacityUnits)]]
    });
    const dropped = read.filter((it) => !keep.has(ddK(t, it)));
    if (F) steps.push({
      note: `Then the filter runs on what was read. ${dropped.length} item${dropped.length === 1 ? " fails" : "s fail"} it and ${dropped.length === 1 ? "is" : "are"} thrown away, but ${dropped.length === 1 ? "it was" : "they were"} already read and paid for.`,
      view: ddParts(t, { fields: Fs, colCls: (i) => i === home ? "cur" : "dim", cls: (it) => keep.has(ddK(t, it)) ? "look" : readK.has(ddK(t, it)) ? "fail cur" : "" }),
      kind: dropped.length ? "stale" : "info"
    });
    steps.push({
      note: `${r.Count} of ${r.ScannedCount} read item${r.ScannedCount === 1 ? "" : "s"} come back for ${ddU(r.ConsumedCapacity.ReadCapacityUnits)}, the same as with no filter.${o.Limit && r.LastEvaluatedKey ? " With Limit 3 the page stopped early: LastEvaluatedKey says there is more, and the app must ask again to find the rest." : ""} A filter saves network, never capacity.`,
      view: ddParts(t, { fields: Fs, hide: /* @__PURE__ */ new Set([...keep, ...dropped.map((it) => ddK(t, it))]), colCls: (i) => i === home ? "cur" : "dim", out: { title: "result", cap: `${r.Count} of ${r.ScannedCount} read`, gate: F ? "filter" : "Query", gateCls: "db-pass", docs: r.Items.map((it) => ({ d: it, k: ddK(t, it), fields: Fs, cls: "new" })) } }),
      log: [[cmd, `"Count": ${r.Count}, "ScannedCount": ${r.ScannedCount}${r.LastEvaluatedKey ? `, "LastEvaluatedKey": ${JSON.stringify(r.LastEvaluatedKey)}` : ""}`]],
      kind: r.Count < r.ScannedCount ? "stale" : "ok",
      metrics: [["Read", r.ScannedCount], ["Returned", r.Count], ["Read units", ddU(r.ConsumedCapacity.ReadCapacityUnits)], ["More pages", r.LastEvaluatedKey ? "yes" : "no", r.LastEvaluatedKey ? "warn" : ""]]
    });
    return { steps };
  },
  draw: ddDraw
};
function ddBigOrders(n) {
  const t = new NqTable({ name: "Orders", pk: "customer", sk: "placed" }), r = nqRand(5);
  for (let i = 0; i < n; i++) {
    const c = "c" + (1 + Math.floor(r() * 10));
    t.put({ customer: c, placed: `2025-${String(1 + i % 12).padStart(2, "0")}-${String(1 + i % 28).padStart(2, "0")}#o${1e3 + i}`, lines: "x".repeat(40 * 1024) });
  }
  t.used = { rcu: 0, wcu: 0 };
  return t;
}
NQ_SIMS["ddb-scan"] = {
  title: "Scan reads everything, a page at a time",
  engine: "ddb",
  controls: [
    { k: "op", type: "seg", label: "Find customer c7's orders with", opts: [["scan", "Scan + filter"], ["query", "Query on the key"]], def: "scan" },
    { k: "n", type: "range", label: "Orders in the table", min: 40, max: 240, step: 20, def: 120 }
  ],
  run(p) {
    const n = +p.n, t = ddBigOrders(n), steps = [];
    const all = [...t.items.values()].sort((a, b) => nqFnv(a.customer) - nqFnv(b.customer) || nqDdbCmp(a.placed, b.placed));
    const cell = (it, st) => ({ k: it.placed.split("#")[1], c: it.customer, st });
    const pages = [];
    let lek, total = 0, back = 0;
    if (p.op === "scan") {
      do {
        const r = t.scan({ FilterExpression: "customer = :c", ExpressionAttributeValues: { ":c": "c7" }, ExclusiveStartKey: lek });
        pages.push(r);
        lek = r.LastEvaluatedKey;
        total += r.ConsumedCapacity.ReadCapacityUnits;
        back += r.Count;
      } while (lek && pages.length < 50);
    } else {
      const r = t.query({ KeyConditionExpression: "customer = :c", ExpressionAttributeValues: { ":c": "c7" } });
      pages.push(r);
      total = r.ConsumedCapacity.ReadCapacityUnits;
      back = r.Count;
    }
    const read = /* @__PURE__ */ new Map(), hit = /* @__PURE__ */ new Set();
    const view = (cur) => ({ cells: all.map((it) => cell(it, hit.has(it.placed) ? "hit" : read.has(it.placed) ? read.get(it.placed) === cur ? "look" : "done" : "")), n, pages: pages.length });
    steps.push({ note: `${n} orders of about 40 KB each (they carry their order lines), from 10 customers. Question: all of customer c7's orders.`, view: view(-1), metrics: [["Table size", (n * 40 / 1024).toFixed(1) + " MB"]] });
    const rows = p.op === "scan" ? all : all.filter((it) => it.customer === "c7");
    let at = 0, shown = -1;
    const show = new Set(pages.length <= 6 ? pages.map((_, i) => i) : [0, 1, pages.length - 1, ...pages.map((pg, i) => pg.Count ? i : -1).filter((i) => i >= 0)].slice(0, 6));
    pages.forEach((pg, i) => {
      const got = rows.slice(at, at + pg.ScannedCount);
      at += pg.ScannedCount;
      got.forEach((it) => read.set(it.placed, i));
      pg.Items.forEach((it) => hit.add(it.placed));
      if (p.op === "scan" && !show.has(i)) return;
      const gap = i - shown > 1 ? ` (page${i - shown > 2 ? "s" : ""} ${shown + 2}${i - shown > 2 ? ` to ${i}` : ""} went the same way)` : "";
      shown = i;
      steps.push({
        note: p.op === "query" ? `Query goes straight to c7's partition and reads only c7's ${pg.ScannedCount} orders, in one request.` : `${i === 0 ? "Scan reads the table from the start, in storage order. " : ""}Page ${i + 1}${gap}: ${pg.LastEvaluatedKey ? `it stops at 1 MB, ${pg.ScannedCount} orders, and hands back a LastEvaluatedKey so the app can ask for the next page` : `the last ${pg.ScannedCount} orders, with no LastEvaluatedKey: the Scan is finished`}. The filter keeps ${pg.Count}${pg.Count ? ", all c7's" : ""}.`,
        view: view(i),
        kind: p.op === "query" ? "ok" : "stale",
        log: [[p.op === "scan" ? `aws dynamodb scan --table-name Orders --filter-expression "customer = :c"${i ? " --exclusive-start-key '…'" : ""}` : 'aws dynamodb query --table-name Orders --key-condition-expression "customer = :c"', `"Count": ${pg.Count}, "ScannedCount": ${pg.ScannedCount}${pg.LastEvaluatedKey ? ', "LastEvaluatedKey": {…}' : ""}`]],
        metrics: [["Requests so far", i + 1], ["Items read so far", [...read.values()].length], ["Read units so far", ddU(pages.slice(0, i + 1).reduce((s, x) => s + x.ConsumedCapacity.ReadCapacityUnits, 0))]]
      });
    });
    steps.push({
      note: p.op === "scan" ? `Done: ${pages.length} requests read all ${n} orders to return ${back}. Double the table and the Scan doubles, even though c7 has the same orders.` : `Done: 1 request, ${back} orders read, ${back} returned. The table could hold a million orders and this would cost the same.`,
      view: view(-1),
      kind: p.op === "scan" ? "stale" : "ok",
      metrics: [["Requests", pages.length, p.op === "scan" && pages.length > 1 ? "warn" : "ok"], ["Items read", [...read.values()].length, p.op === "scan" ? "bad" : "ok"], ["Returned", back], ["Read units", ddU(total), p.op === "scan" ? "bad" : "ok"]]
    });
    return { steps };
  },
  draw(v) {
    return `<div class="mg-ix dd-scan"><div class="mg-grid"><header><b>Orders</b><small>${v.n} items, 40 KB each, in storage order</small></header><div>${v.cells.map((c) => `<span class="mg-cell dd-c ${c.st}" data-k="${c.k}" title="${c.c}">${c.c}</span>`).join("")}</div></div></div>`;
  }
};
NQ_SIMS["ddb-update"] = {
  title: "Change an item in place",
  engine: "ddb",
  controls: [{ k: "mode", type: "seg", label: "Two likes at once", opts: [["rmw", "Read, add 1 in the app, put back"], ["add", "UpdateItem ADD likes 1"], ["many", "One update, many actions"]], def: "rmw" }],
  run(p) {
    const steps = [], t = new NqTable({ name: "Posts", pk: "id" });
    t.put({ id: "p1", title: "Spring garden", likes: 41, tags: ["garden"], draft: true });
    const S = () => t.get({ id: "p1" }, { ConsistentRead: true }).Item;
    const view = (a, b, cls, fresh) => ({ cols: [{ id: "sa", title: "server A", docs: a ? [{ d: a, k: "ca", cls: a.cls }] : [], empty: "idle" }, { id: "tb", title: "table Posts", cap: "1 item", docs: [{ d: S(), k: "p1", cls: cls || "", fresh }] }, { id: "sb", title: "server B", docs: b ? [{ d: b, k: "cb", cls: b.cls }] : [], empty: "idle" }] });
    if (p.mode === "many") {
      steps.push({ note: "One post. A single UpdateItem can make several changes at once, all on the server.", view: view() });
      const ex = "SET likes = likes + :one, tags = list_append(tags, :t), published = if_not_exists(published, :now) REMOVE draft";
      const r = t.update({ id: "p1" }, { UpdateExpression: ex, ExpressionAttributeValues: { ":one": 1, ":t": ["herbs"], ":now": "2025-03-30" }, ReturnValues: "ALL_NEW" });
      steps.push({
        note: 'SET adds 1 to likes and appends "herbs" to the tags list, sets published only if it is missing, and REMOVE deletes the draft flag. Attributes not named are left exactly as they were.',
        view: view(null, null, "fresh", ["likes", "tags", "published"]),
        kind: "ok",
        log: [[`aws dynamodb update-item --table-name Posts --key '{"id":{"S":"p1"}}' \\
  --update-expression "${ex}" --return-values ALL_NEW`, ddJ(r.Attributes)]],
        metrics: [["Requests", 1], ["Write units", ddU(r.ConsumedCapacity.WriteCapacityUnits)]]
      });
      const r2 = t.update({ id: "p1" }, { UpdateExpression: "SET published = if_not_exists(published, :now)", ExpressionAttributeValues: { ":now": "2025-04-02" }, ReturnValues: "ALL_NEW" });
      steps.push({ note: `Run if_not_exists again with a later date: published stays ${r2.Attributes.published}, because it already exists. Handy for "first seen" timestamps that a retry must not move.`, view: view(null, null, "cur"), log: [['update-item … "SET published = if_not_exists(published, :now)"  (:now = 2025-04-02)', ddJ(r2.Attributes)]] });
      return { steps };
    }
    steps.push({ note: "A post with 41 likes. Two readers press Like at the same moment; their requests reach two different app servers.", view: view(), metrics: [["Likes", 41]] });
    if (p.mode === "rmw") {
      const a = S(), b = S();
      steps.push({ note: "Each server reads the post: both see likes 41.", view: view({ ...a, cls: "new" }, { ...b, cls: "new" }), log: [[`get-item --key '{"id":{"S":"p1"}}'  (A and B)`, "likes: 41"]] });
      t.put({ ...a, likes: a.likes + 1 });
      steps.push({ note: "Server A adds 1 in its own memory and puts the whole item back: likes 42.", view: view({ ...a, likes: 42, cls: "dim" }, b, "fresh"), log: [[`put-item --item '{ …, "likes": 42 }'  (A)`, "{}"]], metrics: [["Likes", S().likes]] });
      t.put({ ...b, likes: b.likes + 1 });
      steps.push({ note: "Server B does the same from its copy, which still says 41: it also writes 42. Two likes, but the count went up by one. A lost update.", view: view(null, { ...b, likes: 42, cls: "fail cur" }, "fail cur"), kind: "fail", log: [[`put-item --item '{ …, "likes": 42 }'  (B)`, "{}"]], metrics: [["Likes", S().likes, "bad"], ["Likes lost", 1, "bad"]] });
    } else {
      const cmd = `update-item --key '{"id":{"S":"p1"}}' --update-expression "ADD likes :one"`;
      const r1 = t.update({ id: "p1" }, { UpdateExpression: "ADD likes :one", ExpressionAttributeValues: { ":one": 1 }, ReturnValues: "ALL_NEW" });
      steps.push({ note: 'Server A sends "add 1 to likes" without reading first. DynamoDB applies it to the stored value: 42.', view: view({ id: "p1", ADD: "likes 1", cls: "new" }, null, "fresh", ["likes"]), log: [[cmd + "  (A)", `likes: ${r1.Attributes.likes}`]], metrics: [["Likes", S().likes]] });
      const r2 = t.update({ id: "p1" }, { UpdateExpression: "ADD likes :one", ExpressionAttributeValues: { ":one": 1 }, ReturnValues: "ALL_NEW" });
      steps.push({ note: "Server B sends the same. Updates to one item are applied one after the other, so it starts from 42: 43. No like is lost, and nobody had to read.", view: view(null, { id: "p1", ADD: "likes 1", cls: "new" }, "fresh", ["likes"]), kind: "ok", log: [[cmd + "  (B)", `likes: ${r2.Attributes.likes}`]], metrics: [["Likes", S().likes, "ok"], ["Likes lost", 0, "ok"]] });
      steps.push({ note: "One catch: ADD is not idempotent. If server B's request times out and it retries, the like is counted twice. For counts that must be exact, pair it with a condition or a request token.", view: view(), kind: "info" });
    }
    return { steps };
  },
  draw: ddDraw
};
NQ_SIMS["ddb-gsi"] = {
  title: "A second way in: a global secondary index",
  engine: "ddb",
  controls: [
    { k: "ix", type: "seg", label: "Table has", opts: [["none", "No index"], ["gsi", "Index on status"]], def: "gsi" },
    { k: "proj", type: "seg", label: "Index copies", opts: [["all", "All attributes"], ["keys", "Keys only"]], def: "all" }
  ],
  run(p) {
    const steps = [], gsi = p.ix === "gsi";
    const t = ddOrders(gsi ? { gsi: [{ name: "byStatus", pk: "status", sk: "placed", projection: p.proj === "keys" ? "KEYS_ONLY" : "ALL" }] } : {});
    const Fs = ["customer", "placed", "status", "total"], keysF = ["customer", "placed", "status"];
    const ixCols = (o = {}) => {
      if (!gsi) return [];
      const ix = t.index("byStatus"), items = t.indexItems(ix);
      return ["paid", "pending", "shipped"].map((s) => {
        const its = items.filter((it) => it.status === s && !(o.hide && o.hide.has(ddK(t, it))));
        return { id: "x" + s, title: `byStatus: ${s}`, cap: `${its.length}`, cls: o.on === s ? "cur" : "dd-ix", docs: its.map((it) => ({ d: it, k: "x" + ddK(t, it), text: ddText(t.projectFor(ix, it), p.proj === "keys" ? keysF : Fs), cls: o.cls ? o.cls(it) : "" })) };
      });
    };
    const base = (o = {}) => ({ ...ddParts(t, { fields: Fs, colCls: o.colCls, cls: o.cls, out: o.out, extra: ixCols(o.ix || {}) }), cls: "dd-flow dd-p3" });
    steps.push({ note: `Question: "every pending order", for the packing team. The table is keyed by customer, so the key cannot answer it.${gsi ? ` The table has an index, byStatus, keyed by status and sorted by placed. DynamoDB keeps a second copy of each item there, grouped by status, ${p.proj === "keys" ? "with only the key attributes" : "with all attributes"}.` : ""}`, view: base() });
    if (!gsi) {
      const r2 = t.scan({ FilterExpression: "#s = :p", ExpressionAttributeNames: { "#s": "status" }, ExpressionAttributeValues: { ":p": "pending" } });
      steps.push({
        note: `Without an index the only way is a Scan of all ${r2.ScannedCount} orders with a filter. ${r2.Count} come back. That cost grows with the whole table, and the packing screen refreshes every minute.`,
        view: base({ cls: (it) => it.status === "pending" ? "new" : "look" }),
        kind: "stale",
        log: [['aws dynamodb scan --table-name Orders --filter-expression "#s = :p"', `"Count": ${r2.Count}, "ScannedCount": ${r2.ScannedCount}`]],
        metrics: [["Items read", r2.ScannedCount, "bad"], ["Returned", r2.Count], ["Read units", ddU(r2.ConsumedCapacity.ReadCapacityUnits)]]
      });
      steps.push({ note: 'Switch "Table has" to "Index on status" in Inputs to see the same question answered by a Query.', view: base() });
      return { steps };
    }
    const r = t.query({ IndexName: "byStatus", KeyConditionExpression: "#s = :p", ExpressionAttributeNames: { "#s": "status" }, ExpressionAttributeValues: { ":p": "pending" } }), got = new Set(r.Items.map((it) => ddK(t, it)));
    steps.push({
      note: `Query the index for status = pending: one group, ${r.ScannedCount} items read, ${r.Count} returned${p.proj === "keys" ? ", each with only its keys" : ""}.`,
      view: base({ ix: { on: "pending", hide: got }, out: { title: "result", cap: `${r.Count} items`, gate: "Query byStatus", gateCls: "db-pass", docs: r.Items.map((it) => ({ d: it, k: "x" + ddK(t, it), fields: p.proj === "keys" ? keysF : Fs, cls: "new" })) } }),
      kind: "ok",
      log: [['aws dynamodb query --table-name Orders --index-name byStatus --key-condition-expression "#s = :p"', r.Items.map((it) => `${it.customer}  ${it.placed}${it.total !== void 0 ? "  " + it.total : ""}`).join("\n")]],
      metrics: [["Items read", r.ScannedCount, "ok"], ["Read units", ddU(r.ConsumedCapacity.ReadCapacityUnits)]]
    });
    if (p.proj === "keys") {
      let extra = 0;
      r.Items.forEach((it) => extra += t.get({ customer: it.customer, placed: it.placed }).ConsumedCapacity.ReadCapacityUnits);
      steps.push({
        note: `The packing screen also needs each total, which a keys-only index does not hold. That means ${r.Count} more GetItems on the table (${ddU(extra)}). Project the attributes your query needs into the index; storage is cheaper than extra reads.`,
        view: base({ ix: { hide: got }, out: { title: "result", cap: `${r.Count} items`, docs: r.Items.map((it) => ({ d: t.get({ customer: it.customer, placed: it.placed }).Item, k: "x" + ddK(t, it), fields: Fs, cls: "fresh" })) } }),
        kind: "stale",
        metrics: [["Extra GetItems", r.Count, "warn"], ["Extra read units", ddU(extra)]]
      });
    }
    const w = t.update({ customer: "ben", placed: "2025-03-02#o111" }, { UpdateExpression: "SET #s = :s", ExpressionAttributeNames: { "#s": "status" }, ExpressionAttributeValues: { ":s": "shipped" } });
    steps.push({
      note: "Ben's order o111 ships: one UpdateItem on the table. DynamoDB moves its copy in the index from paid to shipped by itself, a moment later. You never write the index.",
      view: base({ cls: (it) => it.placed.endsWith("o111") ? "fresh" : "", ix: { cls: (it) => it.placed.endsWith("o111") ? "fresh" : "" } }),
      kind: "ok",
      log: [[`update-item --key '{"customer":{"S":"ben"},"placed":{"S":"2025-03-02#o111"}}' --update-expression "SET #s = :s"`, "{}"]],
      metrics: [["Write units", ddU(w.ConsumedCapacity.WriteCapacityUnits) + " + the index copy"]],
      deep: "Global secondary indexes are updated asynchronously, so reads from them are eventually consistent: a Query just after the write can still see o111 as paid. ConsistentRead is not allowed on a GSI. Each index write also costs write units."
    });
    return { steps };
  },
  draw: ddDraw
};
NQ_SIMS["ddb-single"] = {
  title: "One table, one request",
  engine: "ddb",
  controls: [
    { k: "design", type: "seg", label: "Design", opts: [["multi", "Customers + Orders tables"], ["single", "One table, PK and SK"]], def: "single" },
    { k: "q", type: "seg", label: "Customer page needs", opts: [["all", "Profile and orders"], ["orders", "Orders only"]], def: "all" }
  ],
  run(p) {
    const steps = [], single = p.design === "single";
    const profiles = { ana: { name: "Ana Silva", city: "Pune" }, cy: { name: "Cy Okafor", city: "Lagos" }, ben: { name: "Ben Wu", city: "Oslo" } };
    const pick = DD_ORDERS.filter((o) => profiles[o.customer]);
    if (single) {
      const t = new NqTable({ name: "Shop", pk: "PK", sk: "SK" });
      Object.entries(profiles).forEach(([c, x]) => t.put({ PK: "CUST#" + c, SK: "PROFILE", ...x }));
      pick.forEach((o) => t.put({ PK: "CUST#" + o.customer, SK: "ORDER#" + o.placed, total: o.total }));
      const F = ["PK", "SK", "name", "total"];
      steps.push({
        note: "One table, Shop, with generic key names PK and SK. A customer's profile and all their orders share PK = CUST#name, so they sit together, sorted: ORDER# items, then PROFILE.",
        view: ddParts(t, { fields: F }),
        deep: "This group of items with the same partition key is called an item collection. Naming the keys PK and SK lets many kinds of item share one table."
      });
      const kc = p.q === "all" ? "PK = :pk" : "PK = :pk AND begins_with(SK, :o)";
      const r = t.query({ KeyConditionExpression: kc, ExpressionAttributeValues: { ":pk": "CUST#cy", ...p.q === "orders" ? { ":o": "ORDER#" } : {} } }), got = new Set(r.Items.map((it) => ddK(t, it)));
      steps.push({
        note: `The customer page for cy: one Query on PK = CUST#cy${p.q === "orders" ? ' with begins_with(SK, "ORDER#")' : ""} returns ${p.q === "all" ? "the profile and all 5 orders" : "just the 5 orders"} in a single round trip, already sorted by date.`,
        view: ddParts(t, { fields: F, hide: got, out: { title: "one Query", cap: `${r.Count} items`, gate: "PK = CUST#cy", gateCls: "db-pass", docs: r.Items.map((it) => ({ d: it, k: ddK(t, it), fields: F, cls: "new" })) } }),
        kind: "ok",
        log: [[`aws dynamodb query --table-name Shop --key-condition-expression "${kc}"`, r.Items.map((it) => `${it.SK}${it.name ? "  " + it.name : "  " + it.total}`).join("\n")]],
        metrics: [["Requests", 1, "ok"], ["Items read", r.ScannedCount], ["Read units", ddU(r.ConsumedCapacity.ReadCapacityUnits)]]
      });
      steps.push({ note: "Design the keys from the screens you must serve. The cost: the table is harder to read by eye, and a new question may need a new index or a reshaped key.", view: ddParts(t, { fields: F }) });
      return { steps };
    }
    const C = new NqTable({ name: "Customers", pk: "customer" }), O = new NqTable({ name: "Orders", pk: "customer", sk: "placed" });
    Object.entries(profiles).forEach(([c, x]) => C.put({ customer: c, ...x }));
    pick.forEach((o) => O.put({ customer: o.customer, placed: o.placed, total: o.total }));
    const col = (t, id, title, F, o = {}) => ({ id, title, cap: `${t.items.size} items`, cls: o.cls, docs: [...t.items.values()].filter((it) => !(o.hide && o.hide.has(ddK(t, it)))).sort((a, b) => nqDdbCmp(a.customer, b.customer) || (t.sk ? nqDdbCmp(a[t.sk], b[t.sk]) : 0)).map((it) => ({ d: it, k: t.name + ddK(t, it), text: ddText(it, F) })) });
    const v = (o = {}) => ({ cols: [col(C, "tc", "table Customers", ["customer", "name"], o.c || {}), col(O, "to", "table Orders", ["customer", "placed", "total"], o.o || {}), ...o.out ? [o.out] : []], cls: "dd-flow" });
    steps.push({ note: "Two tables, as you would in SQL: Customers keyed by customer, Orders keyed by customer and placed. DynamoDB has no joins.", view: v() });
    const out = [];
    let rq = 0, units = 0;
    if (p.q === "all") {
      const g = C.get({ customer: "cy" });
      rq++;
      units += g.ConsumedCapacity.ReadCapacityUnits;
      out.push({ d: g.Item, k: "Customers" + ddK(C, g.Item), text: ddText(g.Item, ["customer", "name"]), cls: "new" });
    }
    const q = O.query({ KeyConditionExpression: "customer = :c", ExpressionAttributeValues: { ":c": "cy" } });
    rq++;
    units += q.ConsumedCapacity.ReadCapacityUnits;
    q.Items.forEach((it) => out.push({ d: it, k: "Orders" + ddK(O, it), text: ddText(it, ["customer", "placed", "total"]), cls: "new" }));
    const hideC = new Set(p.q === "all" ? [ddK(C, { customer: "cy" })] : []), hideO = new Set(q.Items.map((it) => ddK(O, it)));
    steps.push({
      note: p.q === "all" ? "The customer page for cy needs a GetItem on Customers and a Query on Orders: two round trips, and your code stitches them together." : "Orders only: one Query on Orders. With one kind of item per question, separate tables work fine.",
      view: v({ c: { hide: hideC }, o: { hide: hideO }, out: { id: "out", cls: "dd-out", title: `${rq} request${rq > 1 ? "s" : ""}`, cap: `${out.length} items`, gate: "your code", gateCls: "db-pass", docs: out } }),
      kind: rq > 1 ? "stale" : "ok",
      log: [...p.q === "all" ? [[`aws dynamodb get-item --table-name Customers --key '{"customer":{"S":"cy"}}'`, "Cy Okafor"]] : [], ['aws dynamodb query --table-name Orders --key-condition-expression "customer = :c"', `${q.Count} orders`]],
      metrics: [["Requests", rq, rq > 1 ? "warn" : "ok"], ["Read units", ddU(units)]]
    });
    steps.push({ note: p.q === "all" ? 'Each extra round trip adds latency. Switch Design to "One table" in Inputs to fetch both in one request.' : 'Ask for "Profile and orders" in Inputs to see where separate tables cost an extra request.', view: v() });
    return { steps };
  },
  draw: ddDraw
};
NQ_SIMS["ddb-transact"] = {
  title: "All or nothing: TransactWriteItems",
  engine: "ddb",
  controls: [
    { k: "qty", type: "range", label: "Customer orders (stock is 5)", min: 1, max: 8, step: 1, def: 7 },
    { k: "mode", type: "seg", label: "Write with", opts: [["separate", "Two separate writes"], ["tx", "One transaction"]], def: "tx" }
  ],
  run(p) {
    const steps = [], qty = +p.qty, t = new NqTable({ name: "Shop", pk: "PK", sk: "SK" });
    t.put({ PK: "PRODUCT#mint", SK: "STOCK", stock: 5 });
    t.used = { rcu: 0, wcu: 0 };
    const order = { PK: "CUST#cy", SK: "ORDER#o117", sku: "mint", qty };
    const view = (cls = {}) => ({ cols: [
      { id: "pr", title: "stock item", docs: [{ d: t.get({ PK: "PRODUCT#mint", SK: "STOCK" }, { ConsistentRead: true }).Item, k: "stock", fields: ["SK", "stock"], cls: cls.s || "" }] },
      { id: "or", title: "order items", docs: t.items.has(t.key(order)) ? [{ d: t.items.get(t.key(order)), k: "order", fields: ["SK", "qty"], cls: cls.o || "" }] : cls.ghost ? [{ d: order, k: "order", fields: ["SK", "qty"], cls: "fail cur" }] : [], empty: "no order" }
    ], cls: "dd-flow" });
    const dec = { Key: { PK: "PRODUCT#mint", SK: "STOCK" }, UpdateExpression: "SET stock = stock - :q", ConditionExpression: "stock >= :q", ExpressionAttributeValues: { ":q": qty } };
    steps.push({ note: `Placing an order means two writes: take ${qty} from mint's stock (only if at least ${qty} are left) and create the order. Both must happen, or neither.`, view: view() });
    if (p.mode === "separate") {
      const w1 = t.put(order).ConsumedCapacity.WriteCapacityUnits;
      steps.push({ note: "Write 1: the order is created.", view: view({ o: "fresh" }), log: [[`put-item --item '{"PK":"CUST#cy","SK":"ORDER#o117",…}'`, "{}"]], metrics: [["Write units", w1]] });
      const r2 = ddTry(() => t.update(dec.Key, dec));
      steps.push({
        note: r2.err ? `Write 2: take ${qty} from stock. Only 5 are left, so the condition fails. But the order already exists: the customer was promised ${qty} mints the shop does not have. Your code must now notice and delete the order by hand.` : `Write 2: take ${qty} from stock. It works this time, but if the app had crashed between the two writes, the order would exist with the stock never taken.`,
        view: view({ s: r2.err ? "fail cur" : "fresh", o: r2.err ? "fail cur" : "" }),
        kind: r2.err ? "fail" : "stale",
        log: [[`update-item --key '{"PK":"PRODUCT#mint","SK":"STOCK"}' --update-expression "SET stock = stock - :q" --condition-expression "stock >= :q"`, r2.err ? "ConditionalCheckFailedException" : "{}", r2.err ? "bad" : ""]],
        metrics: [["Order exists", "yes", r2.err ? "bad" : ""], ["Stock", t.get({ PK: "PRODUCT#mint", SK: "STOCK" }).Item.stock]]
      });
      steps.push({ note: 'Two separate writes can leave the data half done. Switch to "One transaction" in Inputs.', view: view() });
      return { steps };
    }
    const tx = [{ Update: dec }, { Put: { Item: order, ConditionExpression: "attribute_not_exists(PK)" } }];
    const r = ddTry(() => t.transactWrite(tx));
    const cmd = `aws dynamodb transact-write-items --transact-items '[{"Update": {stock - :q, if stock >= :q}}, {"Put": {order o117, if new}}]'`;
    if (r.err) {
      steps.push({
        note: `One request, two actions. DynamoDB checks every condition first. The stock check fails (5 is less than ${qty}), so the whole transaction is cancelled: no stock taken, no order created. Nothing to clean up.`,
        view: view({ s: "fail cur", ghost: true }),
        kind: "fail",
        log: [[cmd, `TransactionCanceledException: cancellation reasons [${r.err.reasons.join(", ")}]`, "bad"]],
        metrics: [["Order exists", "no", "ok"], ["Stock", 5, "ok"]]
      });
    } else {
      steps.push({
        note: `One request, two actions. Both conditions hold, so both writes happen together: stock ${5 - qty}, order o117 created. Nobody can ever see one without the other.`,
        view: view({ s: "fresh", o: "fresh" }),
        kind: "ok",
        log: [[cmd, "{}"]],
        metrics: [["Stock", 5 - qty], ["Write units", ddU(r.r.ConsumedCapacity.WriteCapacityUnits) + " (twice a normal write)", "warn"]]
      });
    }
    steps.push({ note: "A transaction holds up to 100 actions across tables, costs two units for each unit a plain write would, and is cancelled if another request changes one of its items at the same time. Use it where half done is wrong, not for every write.", view: view() });
    return { steps };
  },
  draw: ddDraw
};
NQ_SIMS["ddb-ttl"] = {
  title: "Items that expire",
  engine: "ddb",
  controls: [
    { k: "now", type: "range", label: "Clock (minutes past noon)", min: 0, max: 60, step: 5, def: 30 },
    { k: "filter", type: "seg", label: "Reads", opts: [["off", "Read as stored"], ["on", "Filter out expired"]], def: "off" }
  ],
  run(p) {
    const steps = [], now = +p.now, base = 1767268800;
    const t = new NqTable({ name: "Sessions", pk: "sid", ttl: "expiresAt", stream: true });
    [["s1", 10], ["s2", 25], ["s3", 40], ["s4", 55], ["s5", 20]].forEach(([sid, m]) => t.put({ sid, user: "u" + sid.slice(1), expiresAt: base + m * 60, at: `12:${String(m).padStart(2, "0")}` }));
    t.used = { rcu: 0, wcu: 0 };
    const F = ["sid", "at"], nowS = base + now * 60, clock = `${12 + Math.floor(now / 60)}:${String(now % 60).padStart(2, "0")}`;
    const view = (cls, extra = {}) => ({ ...ddParts(t, { P: 2, fields: F, cls, ...extra }), clock: extra.clock });
    steps.push({ note: 'Login sessions. Each has expiresAt, a Unix time in seconds, and TTL is switched on for that attribute. The "at" column shows the same time as a clock.', view: view(), log: [['aws dynamodb update-time-to-live --table-name Sessions --time-to-live-specification "Enabled=true, AttributeName=expiresAt"', '"TimeToLiveStatus": "ENABLING"']] });
    const dead = (it) => it.expiresAt <= nowS, n = [...t.items.values()].filter(dead).length;
    steps.push({ note: `The clock reaches ${clock}. ${n} session${n === 1 ? " has" : "s have"} expired. Expired does not mean gone: they are still stored, and DynamoDB will delete them later in the background.`, view: view((it) => dead(it) ? "dim" : ""), kind: n ? "stale" : "info", metrics: [["Expired, still stored", n]] });
    const o = p.filter === "on" ? { FilterExpression: "expiresAt > :now", ExpressionAttributeValues: { ":now": nowS } } : {};
    const r = t.scan(o), back = new Set(r.Items.map((it) => ddK(t, it)));
    steps.push({
      note: p.filter === "on" ? `A read with the filter expiresAt > now returns only the ${r.Count} live session${r.Count === 1 ? "" : "s"}. Always filter like this when an expired item must not be used.` : `A read before the sweep returns all ${r.Count} sessions, expired ones included. A user could still log in with an expired session.`,
      view: view((it) => back.has(ddK(t, it)) ? dead(it) ? "fail cur" : "look" : "dim"),
      kind: p.filter === "on" || !n ? "ok" : "fail",
      log: [[`aws dynamodb scan --table-name Sessions${p.filter === "on" ? ' --filter-expression "expiresAt > :now"' : ""}`, r.Items.map((it) => `${it.sid}  expires ${it.at}`).join("\n")]],
      metrics: [["Returned", r.Count], ["Expired among them", r.Items.filter(dead).length, r.Items.some(dead) ? "bad" : "ok"]]
    });
    const gone = t.ttlSweep(nowS);
    steps.push({
      note: `Later, the TTL sweep deletes the expired sessions: ${gone.map((x) => x.sid).join(", ") || "none yet"}. These deletes cost no write units. Each one appears in the table's stream as a REMOVE made by the service dynamodb.amazonaws.com, so your code can tell them apart from your own deletes.`,
      view: view(),
      kind: "ok",
      log: gone.length ? [["(stream record)", gone.map((x) => `REMOVE ${x.sid}  userIdentity: dynamodb.amazonaws.com`).join("\n")]] : void 0,
      metrics: [["Deleted by TTL", gone.length], ["Write units", 0, "ok"]],
      deep: "AWS documents that expired items are typically deleted within a few days of expiring, not at the exact second. This model runs the sweep as one step."
    });
    return { steps };
  },
  draw: ddDraw
};
NQ_SIMS["ddb-streams"] = {
  title: "Every change, as a stream of records",
  engine: "ddb",
  controls: [{ k: "view", type: "seg", label: "Stream view", opts: [["new", "NEW_IMAGE"], ["both", "NEW_AND_OLD_IMAGES"]], def: "new" }],
  run(p) {
    const steps = [], both = p.view === "both", t = new NqTable({ name: "Orders", pk: "customer", sk: "placed", stream: true });
    let revenue = 0, wrong = false;
    const recs = [];
    const consume = (rec) => {
      const img = rec.NewImage, old = both ? rec.OldImage : void 0;
      if (rec.eventName === "INSERT") revenue += img.total;
      else if (rec.eventName === "MODIFY") {
        if (old) revenue += img.total - old.total;
        else wrong = true;
      } else if (rec.eventName === "REMOVE") {
        if (old) revenue -= old.total;
        else wrong = true;
      }
      recs.push({ seq: rec.seq, ev: rec.eventName, key: rec.Keys.placed.split("#")[1], img: img ? img.total : null, old: old ? old.total : null });
    };
    const sp = (x, k) => `<span class="dd-v${k ? " k" : ""}">${nqEsc(x)}</span>`;
    const view = (cls) => ({ cols: [
      { id: "tb", title: "table Orders", cap: `${t.items.size} item${t.items.size === 1 ? "" : "s"}`, docs: [...t.items.values()].map((it) => ({ d: it, k: ddK(t, it), text: sp(it.placed.split("#")[1], 1) + sp("total " + it.total), cls: cls && cls(it) || "" })), empty: "empty" },
      { id: "st", title: "stream", cap: "kept 24 hours", gate: "change", gateCls: "db-pass", docs: recs.map((r) => ({ d: r, k: "r" + r.seq, text: sp("#" + r.seq, 1) + sp(r.ev) + sp(r.key) + (r.img !== null ? sp("new " + r.img) : "") + (both && r.old !== null ? sp("old " + r.old) : ""), cls: r.seq === recs.length ? "fresh" : "" })), empty: "no records" },
      { id: "cs", title: "consumer", gate: "reads", docs: [{ d: {}, k: "rev", text: sp("revenue", 1) + sp(revenue) + (wrong ? sp("wrong") : ""), cls: wrong ? "fail cur" : "" }] }
    ], cls: "dd-flow dd-row" });
    steps.push({
      note: `Streams are switched on for Orders with view type ${both ? "NEW_AND_OLD_IMAGES" : "NEW_IMAGE"}. A consumer, your own function, reads each record and keeps a running revenue total in another place.`,
      view: view(),
      log: [[`aws dynamodb update-table --table-name Orders --stream-specification StreamEnabled=true,StreamViewType=${both ? "NEW_AND_OLD_IMAGES" : "NEW_IMAGE"}`, '"StreamArn": "…/stream/…"']]
    });
    const run = (f, note, cmd) => {
      const before = t.stream.length;
      f();
      t.stream.slice(before).forEach(consume);
      const last = recs[recs.length - 1];
      steps.push({ note: note(last), view: view((it) => it.placed.split("#")[1] === last.key ? "fresh" : ""), kind: wrong ? "fail" : "ok", log: [[cmd, `${last.ev}  ${last.key}${last.img !== null ? "  NewImage.total=" + last.img : ""}${both && last.old !== null ? "  OldImage.total=" + last.old : ""}`]], metrics: [["Revenue in the consumer", revenue, wrong ? "bad" : ""], ["True revenue", [...t.items.values()].reduce((s, x) => s + x.total, 0)]] });
    };
    run(() => t.put({ customer: "cy", placed: "2025-03-30#o116", total: 90 }), () => "An order is created: the stream gets an INSERT record holding the new item. The consumer adds 90.", "put-item o116, total 90");
    run(() => t.put({ customer: "ana", placed: "2025-03-31#o117", total: 40 }), () => "Another order: INSERT, add 40. Records for one item always arrive in the order the writes happened.", "put-item o117, total 40");
    run(
      () => t.update({ customer: "cy", placed: "2025-03-30#o116" }, { UpdateExpression: "SET #t = :t", ExpressionAttributeNames: { "#t": "total" }, ExpressionAttributeValues: { ":t": 70 } }),
      () => both ? "A discount changes o116 from 90 to 70: a MODIFY record with both images, so the consumer adds the difference, minus 20." : "A discount changes o116 from 90 to 70: a MODIFY record with only the new image. The consumer sees 70 but cannot know what it was before, so its total is now wrong.",
      "update-item o116 SET total = 70"
    );
    run(() => t.delete({ customer: "ana", placed: "2025-03-31#o117" }), () => both ? "o117 is cancelled: a REMOVE record with the old image, so the consumer subtracts 40. Its revenue matches the table." : "o117 is cancelled: a REMOVE record has no new image, and this view type sends no old one. The consumer cannot subtract what it never sees.", "delete-item o117");
    steps.push({ note: both ? "Choose the view type for what your consumer must compute. Old and new images cost nothing extra in writes, only in record size." : "NEW_IMAGE is enough for copying items elsewhere, but not for anything that needs the change itself. Switch to NEW_AND_OLD_IMAGES in Inputs.", view: view() });
    return { steps };
  },
  draw: ddDraw
};
NQ_SIMS["ddb-hot"] = {
  title: "One busy key, one busy partition",
  engine: "ddb",
  controls: [
    { k: "rate", type: "range", label: "Votes per second", min: 200, max: 4e3, step: 200, def: 2400 },
    { k: "key", type: "seg", label: "Partition key", opts: [["day", "The day"], ["shard", "The day + #0 to #9"]], def: "day" }
  ],
  run(p) {
    const steps = [], rate = +p.rate, P = 4, LIM = 1e3, t = new NqTable({ name: "Votes", pk: "pk", sk: "sk" });
    const keys = p.key === "day" ? ["2025-03-30"] : Array.from({ length: 10 }, (_, i) => "2025-03-30#" + i);
    const load = Array(P).fill(0), keyOf = Array(P).fill(0).map(() => []);
    keys.forEach((k) => {
      const i = t.partitionOf(k, P);
      load[i] += rate / keys.length;
      keyOf[i].push(k);
    });
    const thr = load.reduce((s, l) => s + Math.max(0, l - LIM), 0);
    const view = (on) => ({ parts: load.map((l, i) => ({ i, load: on ? l : 0, keys: keyOf[i], hot: on && l > LIM })), lim: LIM });
    steps.push({
      note: `A live poll: ${nqFmt(rate)} votes a second, each written as an item. The table has ${P} partitions. AWS documents that one partition takes at most ${nqFmt(LIM)} write units a second.`,
      view: view(false),
      deep: "Which partition a key lands on is this model's FNV-1a hash. DynamoDB also splits busy partitions and shares spare capacity (adaptive capacity), but every write to one partition key value still lands on one partition, so one key can never take more than that limit."
    });
    steps.push({
      note: p.key === "day" ? `Every vote has the same partition key, the day. So every write goes to partition ${t.partitionOf(keys[0], P) + 1}, and the other three sit idle.` : `Each vote adds a random suffix #0 to #9 to the day, so the writes spread over 10 keys, which hash onto all ${P} partitions.`,
      view: view(true),
      kind: thr ? "fail" : "ok",
      metrics: load.map((l, i) => [`Partition ${i + 1}`, `${nqFmt(Math.round(l))}/s`, l > LIM ? "bad" : l ? "ok" : ""])
    });
    steps.push({
      note: thr ? `${nqFmt(Math.round(thr))} writes a second are over a partition's limit and are throttled: the app gets ProvisionedThroughputExceededException and must retry${p.key === "shard" ? ". Even 10 suffixes are not enough at this rate, because the hash puts 3 of them on one partition" : ""}.` : `No partition is over its limit, so nothing is throttled.`,
      view: view(true),
      kind: thr ? "fail" : "ok",
      metrics: [["Throttled per second", nqFmt(Math.round(thr)), thr ? "bad" : "ok"], ["Busiest partition", `${nqFmt(Math.round(Math.max(...load)))}/s`, Math.max(...load) > LIM ? "bad" : "ok"]]
    });
    steps.push({
      note: p.key === "day" ? 'Spread the writes: switch the key to "The day + #0 to #9" in Inputs.' : "The price of write sharding: to count today's votes you now Query 10 keys and add them up. Pick the number of suffixes from the write rate you need.",
      view: view(true),
      metrics: p.key === "shard" ? [["Queries to read the day", 10, "warn"]] : [["Queries to read the day", 1]]
    });
    return { steps };
  },
  draw(v) {
    return `<div class="mg-shards dd-hot">${v.parts.map((x) => `<section class="mg-shard${x.hot ? " hot" : x.load ? " asked" : ""}" data-node="p${x.i}"><header><b>partition ${x.i + 1}</b><small>${nqFmt(Math.round(x.load))}/s</small></header>
      <div>${x.keys.map((k) => `<span class="mg-dot${x.load ? " new" : ""}" data-k="k${k}">${nqEsc(k.includes("#") ? "#" + k.split("#")[1] : k)}</span>`).join("") || '<i class="mg-none">no keys</i>'}</div>
      <footer><span class="dd-bar"><em class="${x.hot ? "bad" : ""}" style="width:${Math.min(100, 100 * x.load / (2 * v.lim)).toFixed(1)}%"></em><b style="left:50%"></b></span>limit ${nqFmt(v.lim)}/s</footer></section>`).join("")}</div>`;
  }
};

// src/js/41-nosql-4-redis.js
var rdSp = (x, k) => `<span class="dd-v${k ? " k" : ""}">${nqEsc(x)}</span>`;
var rdQ = (v) => `"${String(v)}"`;
function rdKeys(r, o = {}) {
  const keys = [...r.db.keys()].filter((k) => !r.expired(r.db.get(k))).sort();
  const card = (k) => {
    const e = r.db.get(k), cls = o.bad && o.bad.has(k) ? " fail cur" : o.fresh && o.fresh.has(k) ? " fresh" : o.hot && o.hot.has(k) ? " cur" : "";
    const ttl = e.exp ? `<span class="rd-ttl${e.exp - r.now <= 5e3 ? " low" : ""}">expires in ${Math.max(0, Math.ceil((e.exp - r.now) / 1e3))} s</span>` : "";
    let body = "";
    if (e.type === "string") body = `<span class="rd-str">${nqEsc(String(e.v).length > 28 ? String(e.v).slice(0, 27) + "…" : e.v)}</span>`;
    else if (e.type === "list") {
      const seen = {};
      body = `<div class="rd-list">${e.v.slice(0, 12).map((x) => {
        seen[x] = (seen[x] || 0) + 1;
        return `<span class="rd-cell" data-k="${nqEsc(k + "|l|" + x + "|" + seen[x])}">${nqEsc(x)}</span>`;
      }).join("")}${e.v.length > 12 ? `<span class="rd-more">+${e.v.length - 12}</span>` : ""}</div>`;
    } else if (e.type === "set") body = `<div class="rd-set">${[...e.v].sort().map((x) => `<span class="rd-mem" data-k="${nqEsc(k + "|s|" + x)}">${nqEsc(x)}</span>`).join("")}</div>`;
    else if (e.type === "hash") body = `<div class="rd-hash">${[...e.v].map(([f, v]) => `<span class="rd-f" data-k="${nqEsc(k + "|h|" + f)}"><i>${nqEsc(f)}</i>${nqEsc(v)}</span>`).join("")}</div>`;
    else if (e.type === "zset") {
      const z = nqZsorted(e.v).reverse(), top = z.length ? Math.max(...z.map((x) => Math.abs(x[1])), 1) : 1;
      body = `<ol class="rd-z">${z.slice(0, 10).map(([m, s], i) => `<li data-k="${nqEsc(k + "|z|" + m)}"><b>${i + 1}</b><span>${nqEsc(m)}</span><i style="width:${Math.max(4, 60 * Math.abs(s) / top).toFixed(0)}px"></i><em>${nqEsc(nqRScore(s))}</em></li>`).join("")}</ol>`;
    }
    return `<section class="rd-key${cls}" data-k="${nqEsc("key|" + k)}"><header><b>${nqEsc(k)}</b><span class="rd-type t-${e.type}">${e.type}</span>${ttl}</header>${body}</section>`;
  };
  return `<div class="rd-space">${o.client ? `<div class="rd-client" data-k="client">${nqEsc(o.client)}</div>` : ""}<div class="rd-keys">${keys.map(card).join("") || '<p class="mg-none">no keys yet</p>'}</div>${o.cap ? `<p class="rd-cap">${o.cap}</p>` : ""}</div>`;
}
function rdSay(argv, out, r, ev) {
  const C = (argv[0] || "").toUpperCase(), k = argv[1], v = out.v, n = typeof v === "number" ? v : null;
  if (!out.ok) return `Redis refuses it: ${nqEsc(out.err)}.`;
  const lazy = ev.some((e) => e.t === "expire" && e.lazy && e.key === k) ? ` It expired earlier, and Redis deleted it at the moment it was asked for.` : "";
  const up = argv.slice(2).map((x) => String(x).toUpperCase());
  switch (C) {
    case "SET": {
      const ex = up.indexOf("EX");
      const nx = up.includes("NX"), xx = up.includes("XX");
      if (v === null) return `${nx ? `NX means "only if ${nqEsc(k)} does not exist yet". It exists, so nothing is written` : `XX means "only if ${nqEsc(k)} already exists". It does not, so nothing is written`}; the reply is nil.`;
      return `Store ${nqEsc(rdQ(argv[2]))} under ${nqEsc(k)}${ex >= 0 ? `, set to expire in ${nqEsc(argv[2 + ex + 1])} seconds` : ""}${nx ? " (it did not exist, so NX lets it through)" : ""}.`;
    }
    case "GET":
      return v === null ? `${nqEsc(k)} does not exist, so the reply is nil.${lazy}` : `Read ${nqEsc(k)}: ${nqEsc(rdQ(v))}.`;
    case "MSET":
      return `Store ${(argv.length - 1) / 2} keys in one round trip.`;
    case "MGET":
      return `Read ${argv.length - 1} keys in one round trip.`;
    case "INCR":
    case "INCRBY":
    case "DECR":
    case "DECRBY":
      return `${C.startsWith("DECR") ? "Subtract" : "Add"} ${C.endsWith("BY") ? nqEsc(argv[2]) : "1"} ${C.startsWith("DECR") ? "from" : "to"} ${nqEsc(k)} inside Redis: it is now ${n}. Two clients doing this at once can never lose an update.`;
    case "EXPIRE":
      return n ? `${nqEsc(k)} will be deleted in ${nqEsc(argv[2])} seconds.` : `${nqEsc(k)} does not exist, so there is nothing to expire (reply 0).`;
    case "TTL":
      return n === -2 ? `${nqEsc(k)} does not exist (TTL -2).${lazy}` : n === -1 ? `${nqEsc(k)} exists and never expires (TTL -1).` : `${nqEsc(k)} has ${n} seconds left.`;
    case "PERSIST":
      return n ? `Remove ${nqEsc(k)}'s expiry: it now lives until deleted.` : `${nqEsc(k)} had no expiry to remove.`;
    case "DEL":
      return `Delete ${argv.slice(1).map(nqEsc).join(", ")}: ${n} key${n === 1 ? "" : "s"} removed.`;
    case "EXISTS":
      return `${n} of the named keys exist.`;
    case "LPUSH":
    case "RPUSH":
      return `Push ${argv.slice(2).map((x) => nqEsc(rdQ(x))).join(", ")} onto the ${C === "LPUSH" ? "left (head)" : "right (tail)"} of ${nqEsc(k)}: the list now has ${n} item${n === 1 ? "" : "s"}.`;
    case "LPOP":
    case "RPOP":
      return v === null ? `${nqEsc(k)} is empty, so there is nothing to take (nil).` : `Take the item at the ${C === "LPOP" ? "left" : "right"} of ${nqEsc(k)}: ${nqEsc(rdQ(v))}. It is removed from the list.`;
    case "LRANGE":
      return `Read items ${nqEsc(argv[2])} to ${nqEsc(argv[3])} of ${nqEsc(k)}${argv[3] === "-1" ? " (-1 means the last one)" : ""}: ${v.length} item${v.length === 1 ? "" : "s"}.`;
    case "LTRIM":
      return `Keep only items ${nqEsc(argv[2])} to ${nqEsc(argv[3])} of ${nqEsc(k)}; the rest are dropped. The list can never grow past that.`;
    case "LLEN":
      return `${nqEsc(k)} has ${n} item${n === 1 ? "" : "s"}.`;
    case "SADD":
      return `Add ${argv.length - 2} member${argv.length === 3 ? "" : "s"} to the set ${nqEsc(k)}: ${n} new${argv.length - 2 > n ? `, ${argv.length - 2 - n} already there and ignored` : ""}.`;
    case "SREM":
      return `Remove from ${nqEsc(k)}: ${n} member${n === 1 ? "" : "s"} removed.`;
    case "SISMEMBER":
      return `Is ${nqEsc(rdQ(argv[2]))} in ${nqEsc(k)}? ${n ? "Yes (1)" : "No (0)"}, answered without reading the whole set.`;
    case "SCARD":
      return `${nqEsc(k)} has ${n} member${n === 1 ? "" : "s"}.`;
    case "SMEMBERS":
      return `All members of ${nqEsc(k)}: ${v.length}, in no particular order.`;
    case "SINTER":
      return `Members in every one of ${argv.slice(1).map(nqEsc).join(" and ")}: ${v.length ? v.slice().sort().map(nqEsc).join(", ") : "none"}.`;
    case "SUNION":
      return `Members in any of ${argv.slice(1).map(nqEsc).join(" or ")}: ${v.length}.`;
    case "SDIFF":
      return `Members of ${nqEsc(k)} that are not in ${argv.slice(2).map(nqEsc).join(", ")}: ${v.length ? v.slice().sort().map(nqEsc).join(", ") : "none"}.`;
    case "HSET": {
      const f = (argv.length - 2) / 2;
      return `Set ${f} field${f === 1 ? "" : "s"} of the hash ${nqEsc(k)}${n < f ? f === 1 ? " (it already existed, so its value is replaced)" : ` (${n} new, ${f - n} replaced)` : ""}. Other fields are untouched.`;
    }
    case "HGET":
      return v === null ? `${nqEsc(k)} has no field ${nqEsc(argv[2])} (nil).` : `Read one field, ${nqEsc(argv[2])}, of ${nqEsc(k)}: ${nqEsc(rdQ(v))}. No need to load the whole object.`;
    case "HGETALL":
      return `Read every field of ${nqEsc(k)}: ${v.length / 2} field${v.length === 2 ? "" : "s"}.`;
    case "HINCRBY":
      return `Add ${nqEsc(argv[3])} to the field ${nqEsc(argv[2])} of ${nqEsc(k)}, in place: now ${n}.`;
    case "HDEL":
      return `Delete ${n} field${n === 1 ? "" : "s"} from ${nqEsc(k)}.`;
    case "ZADD":
      return `Add ${(argv.length - 2) / 2} member${argv.length === 4 ? "" : "s"} with scores to ${nqEsc(k)}; Redis keeps them sorted by score at all times.`;
    case "ZINCRBY":
      return `${nqEsc(argv[3])}'s score in ${nqEsc(k)} goes up by ${nqEsc(argv[2])} to ${nqEsc(v)}, and the ranking reorders itself.`;
    case "ZSCORE":
      return v === null ? `${nqEsc(argv[2])} is not in ${nqEsc(k)}.` : `${nqEsc(argv[2])}'s score: ${nqEsc(v)}.`;
    case "ZRANK":
    case "ZREVRANK":
      return v === null ? `${nqEsc(argv[2])} is not in ${nqEsc(k)}.` : `${nqEsc(argv[2])} is in place ${n + 1} ${C === "ZREVRANK" ? "from the top" : "from the bottom"} (rank ${n}, counting from 0).`;
    case "ZRANGE":
    case "ZREVRANGE": {
      const ws = up.includes("WITHSCORES");
      const names = ws ? v.filter((_, i) => i % 2 === 0) : v;
      return `${C === "ZREVRANGE" || up.includes("REV") ? "Highest" : "Lowest"} scores first, places ${+argv[2] + 1} to ${argv[3] === "-1" ? "the end" : +argv[3] + 1}: ${names.map(nqEsc).join(", ") || "none"}. Already sorted, so no sorting happens now.`;
    }
    case "ZCARD":
      return `${nqEsc(k)} has ${n} member${n === 1 ? "" : "s"}.`;
    case "ZREMRANGEBYSCORE":
      return `Remove members of ${nqEsc(k)} with scores from ${nqEsc(argv[2])} to ${nqEsc(argv[3])}: ${n} removed.`;
    case "ZCOUNT":
      return `${n} member${n === 1 ? "" : "s"} of ${nqEsc(k)} have scores from ${nqEsc(argv[2])} to ${nqEsc(argv[3])}.`;
    case "KEYS":
      return `KEYS walks every key in the database to match the pattern: ${v.length} found. Fine here; on a big production server it blocks everyone while it runs. Use SCAN there.`;
    case "DBSIZE":
      return `${n} keys in the database.`;
    case "TYPE":
      return `${nqEsc(k)} holds a ${nqEsc(v.status || v)}.`;
    default:
      return `${nqEsc(C)} ran.`;
  }
}
function rdRun(r, script, o = {}) {
  const steps = [], lines = String(script).split(/;|\n/).map((s) => s.trim()).filter(Boolean).slice(0, o.max || 16);
  for (const raw of lines) {
    const m = /^([A-Z])>\s*(.*)$/.exec(raw), who = m ? m[1] : null, line = m ? m[2] : raw;
    const sl = /^sleep\s+(\d+(?:\.\d+)?)\s*s?$/i.exec(line);
    if (sl) {
      const before = new Set(r.db.keys());
      r.events = [];
      r.tick(Math.round(+sl[1] * 1e3));
      const gone = [...before].filter((k) => !r.db.has(k)), waiting = [...r.db.entries()].filter(([, e]) => r.expired(e)).map(([k]) => k);
      steps.push({
        note: `${sl[1]} seconds pass (the model's clock moves; this is not a Redis command).${gone.length ? ` Redis's background sweep has already deleted ${gone.map(nqEsc).join(", ")}.` : ""}${waiting.length ? ` ${waiting.map(nqEsc).join(", ")} ${waiting.length === 1 ? "has" : "have"} expired but ${waiting.length === 1 ? "is" : "are"} still in memory until someone touches ${waiting.length === 1 ? "it" : "them"} or the sweep finds ${waiting.length === 1 ? "it" : "them"}.` : ""}`,
        view: { html: rdKeys(r, { cap: `clock: ${(r.now / 1e3).toFixed(0)} s` }) },
        log: [[`(${sl[1]} seconds pass)`, ""]],
        metrics: [["Clock", (r.now / 1e3).toFixed(0) + " s"], ["Keys", r.db.size]]
      });
      continue;
    }
    const argv = nqTry(() => nqRSplit(line), null);
    r.events = [];
    const out = argv ? r.run(argv) : { ok: false, err: "ERR unbalanced quotes in request" };
    const ev = r.events, keys = new Set(argv ? ["MSET"].includes((argv[0] || "").toUpperCase()) ? argv.slice(1).filter((_, i) => i % 2 === 0) : ["SINTER", "SUNION", "SDIFF", "DEL", "EXISTS", "MGET"].includes((argv[0] || "").toUpperCase()) ? argv.slice(1) : [argv[1]] : []);
    const writes = new Set(ev.filter((e) => e.t === "write").map((e) => e.key)), wr = argv && NQ_R_CMDS[(argv[0] || "").toUpperCase()] && NQ_R_CMDS[(argv[0] || "").toUpperCase()].write;
    const reply = out.ok ? nqRShow(out.v) : "(error) " + out.err;
    steps.push({
      note: (who ? `Client ${who}: ` : "") + (argv ? rdSay(argv, out, r, ev) : "That line could not be read."),
      view: { html: rdKeys(r, { hot: keys, fresh: out.ok && wr ? keys : null, bad: out.ok ? null : keys, client: who ? "client " + who : null }) },
      log: [[(who ? who + "> " : "") + line, reply, out.ok ? "" : "bad"]],
      kind: out.ok ? o.kind ? o.kind(argv, out) : "info" : "fail",
      metrics: o.metrics ? o.metrics(r, argv, out) : [["Keys", r.db.size]]
    });
  }
  return steps;
}
var rdDraw = (v) => v.html;
function rdScript(p, intro, outro, o = {}) {
  const r = new NqRedis(o.redis || {});
  r.events = [];
  return { steps: [{ note: intro, view: { html: rdKeys(r) } }, ...rdRun(r, p.script, o), { note: outro, view: { html: rdKeys(r) } }] };
}
var RD_LABEL = "Commands (one per line or separated by ;)";
NQ_SIMS["redis-strings"] = {
  title: "Strings, SET options and counters",
  engine: "redis",
  controls: [{ k: "script", type: "text", label: RD_LABEL, def: 'SET user:1:name "Ana"; GET user:1:name; SET user:1:name "Bo" NX; SET views 10; INCR views; INCRBY views 5; GET user:2:name' }],
  run(p) {
    return rdScript(
      p,
      "An empty Redis database. Every key holds one value; the simplest kind is a string, which can also be a number.",
      "Keys are just strings; names like user:1:name are a convention that keeps them readable and easy to group.",
      {}
    );
  },
  draw: rdDraw
};
NQ_SIMS["redis-expire"] = {
  title: "Keys that expire",
  engine: "redis",
  controls: [{ k: "script", type: "text", label: RD_LABEL, def: "SET otp:ana 4821 EX 30; TTL otp:ana; SET session:ana token7; EXPIRE session:ana 10; sleep 12; TTL session:ana; sleep 20; GET otp:ana; TTL otp:ana" }],
  run(p) {
    return rdScript(
      p,
      "A login code and a session. Redis can delete a key by itself after a time to live, the way a one-time code should vanish.",
      "Redis deletes expired keys two ways: when someone touches one (lazily), and with a background sweep that samples keys with a TTL. Either way, an expired key is never returned.",
      {}
    );
  },
  draw: rdDraw
};
NQ_SIMS["redis-lists"] = {
  title: "Lists: queues and recent items",
  engine: "redis",
  controls: [{ k: "script", type: "text", label: RD_LABEL, def: "RPUSH jobs email:1 email:2 email:3; LPOP jobs; LPOP jobs; LPUSH recent:ana p9 p4 p7; LPUSH recent:ana p2; LTRIM recent:ana 0 2; LRANGE recent:ana 0 -1" }],
  run(p) {
    return rdScript(
      p,
      'A list is an ordered sequence you can push to and pop from at either end, fast. Here: a job queue and a "recently viewed" list.',
      "Push and pop at the ends are instant however long the list is. Reading or changing the middle of a long list is slow, so lists suit queues and latest-N, not lookups by position.",
      {}
    );
  },
  draw: rdDraw
};
NQ_SIMS["redis-sets"] = {
  title: "Sets: membership and overlap",
  engine: "redis",
  controls: [{ k: "script", type: "text", label: RD_LABEL, def: "SADD likes:ana basil mint fern; SADD likes:bo mint cactus fern; SADD likes:ana mint; SISMEMBER likes:ana fern; SINTER likes:ana likes:bo; SDIFF likes:bo likes:ana; SCARD likes:ana" }],
  run(p) {
    return rdScript(
      p,
      "A set holds unique members with no order. Two people's liked plants, kept as two sets.",
      'Sets answer "is it there?" in one step and do overlap maths on the server. Use them for tags, followers, unique visitors and "who liked this".',
      {}
    );
  },
  draw: rdDraw
};
NQ_SIMS["redis-hashes"] = {
  title: "Hashes: one object, many fields",
  engine: "redis",
  controls: [{ k: "script", type: "text", label: RD_LABEL, def: `HSET product:7 name Basil price 4 stock 25; HGET product:7 price; HINCRBY product:7 stock -3; HSET product:7 price 5; HGETALL product:7; SET product:8 '{"name":"Mint","price":3,"stock":40}'` }],
  run(p) {
    return rdScript(
      p,
      "A hash stores one object as fields and values under one key, like a small row.",
      "A hash can read or change one field. The JSON string in product:8 can only be read and rewritten whole, so two apps changing different fields at once can overwrite each other.",
      {}
    );
  },
  draw: rdDraw
};
NQ_SIMS["redis-zsets"] = {
  title: "Sorted sets: a live leaderboard",
  engine: "redis",
  controls: [{ k: "script", type: "text", label: RD_LABEL, def: "ZADD board 120 ana 95 bo 140 cy 80 dee; ZREVRANGE board 0 2 WITHSCORES; ZINCRBY board 50 bo; ZREVRANK board bo; ZREVRANGE board 0 2 WITHSCORES; ZSCORE board dee" }],
  run(p) {
    return rdScript(
      p,
      "A sorted set is a set where every member has a score, and Redis keeps it sorted by score as you change it. A game leaderboard.",
      'Every update keeps the order, so "top 3" and "my rank" are instant even with millions of players. The same structure powers rate limiters and time-ordered feeds.',
      {}
    );
  },
  draw: rdDraw
};
NQ_SIMS["redis-lock"] = {
  title: "A lock with SET NX and a timeout",
  engine: "redis",
  controls: [{ k: "script", type: "text", label: RD_LABEL, def: "A> SET lock:report A NX EX 10; B> SET lock:report B NX EX 10; A> GET lock:report; A> DEL lock:report; B> SET lock:report B NX EX 10" }],
  run(p) {
    return rdScript(
      p,
      "Two workers, A and B, must never build the nightly report at the same time. They agree: whoever creates the key lock:report first holds the lock.",
      'SET NX EX makes taking the lock one atomic step, and the expiry frees it if the holder crashes. Releasing safely needs "delete only if it is still mine", which real code does in one step with a small Lua script.',
      { kind: (argv, out) => (argv[0] || "").toUpperCase() === "SET" ? out.v === null ? "fail" : "ok" : "info" }
    );
  },
  draw: rdDraw
};
NQ_SIMS["redis-cache"] = {
  title: "Cache-aside: Redis in front of a database",
  engine: "redis",
  controls: [
    { k: "ttl", type: "seg", label: "Cache TTL", opts: [["10", "10 seconds"], ["60", "60 seconds"]], def: "60" },
    { k: "inval", type: "seg", label: "When the price changes", opts: [["none", "Leave the cache"], ["del", "Delete the cached copy"]], def: "none" }
  ],
  run(p) {
    const r = new NqRedis(), ttl = +p.ttl, db = { p1: { name: "Basil", price: 4 }, p2: { name: "Mint", price: 3 } };
    let hits = 0, misses = 0, dbq = 0, stale = 0;
    const steps = [], done = [], dropped = /* @__PURE__ */ new Set();
    const view = (req, cls, extra = "") => ({ html: `<div class="rd-cache"><section class="rd-box"><header><b>app</b></header><div>${done.slice(-6).map((d, i) => `<span class="mg-chip mg-t ${d.cls}" data-k="q${d.i}">${rdSp(d.t, 1)}${rdSp(d.id)}${rdSp(d.res)}</span>`).join("") || '<p class="mg-none">no requests yet</p>'}</div></section>
      <div class="sq-arw mg-gate${cls === "hit" ? " db-pass" : ""}" aria-hidden="true"><svg viewBox="0 0 40 16"><path d="M2 8h34M30 3l6 5-6 5"/></svg><span>GET</span></div>
      <section class="rd-box"><header><b>Redis</b><small>cache</small></header>${rdKeys(r, { hot: req ? /* @__PURE__ */ new Set(["product:" + req]) : null, fresh: cls === "fill" ? /* @__PURE__ */ new Set(["product:" + req]) : null })}</section>
      <div class="sq-arw mg-gate${cls === "miss" || cls === "fill" ? " db-stop" : ""}" aria-hidden="true"><svg viewBox="0 0 40 16"><path d="M2 8h34M30 3l6 5-6 5"/></svg><span>on a miss</span></div>
      <section class="rd-box"><header><b>database</b><small>${dbq} queries</small></header><div>${Object.entries(db).map(([id, x]) => `<span class="mg-chip mg-t${extra === id ? " fresh" : ""}" data-k="db${id}">${rdSp(id, 1)}${rdSp(x.name)}${rdSp("price " + x.price)}</span>`).join("")}</div></section></div>` });
    const met = () => [["Cache hits", hits, "ok"], ["Misses (database reads)", misses], ["Stale answers", stale, stale ? "bad" : ""]];
    steps.push({ note: `Product pages read prices through the cache. On a miss the app reads the database and stores the answer in Redis for ${ttl} seconds.`, view: view() });
    const at = (s) => r.tick(s * 1e3 - r.now);
    const get = (t, id) => {
      at(t);
      const key = "product:" + id, got = r.run(["GET", key]);
      if (got.v !== null) {
        hits++;
        const v = JSON.parse(got.v), old = v.price !== db[id].price;
        if (old) stale++;
        done.push({ i: done.length, t: t + "s", id, res: old ? `price ${v.price} (old)` : `price ${v.price} hit`, cls: old ? "fail cur" : "new" });
        steps.push({ note: `At ${t} s a page asks for ${id}. Redis has it: a hit, no database work.${old ? ` But the database now says ${db[id].price}: the cache answers with the old price ${v.price} until the copy expires.` : ""}`, view: view(id, "hit"), kind: old ? "stale" : "ok", log: [[`GET ${key}`, nqRShow(got.v)]], metrics: met() });
      } else {
        misses++;
        dbq++;
        const val = JSON.stringify(db[id]);
        r.run(["SET", key, val, "EX", String(ttl)]);
        done.push({ i: done.length, t: t + "s", id, res: `price ${db[id].price} miss`, cls: "" });
        const why = dropped.has(id) ? "Its cached copy was deleted when the price changed, so it is a miss" : done.filter((d) => d.id === id).length > 1 ? "Its cached copy has expired, so it is a miss" : "Not in Redis: a miss";
        dropped.delete(id);
        steps.push({ note: `At ${t} s a page asks for ${id}. ${why}. The app reads the database, then stores the answer with a ${ttl}-second TTL.`, view: view(id, "fill"), log: [[`GET ${key}`, "(nil)"], [`SET ${key} '${val}' EX ${ttl}`, "OK"]], metrics: met() });
      }
    };
    get(0, "p1");
    get(2, "p1");
    get(3, "p2");
    get(4, "p1");
    at(5);
    db.p1 = { ...db.p1, price: 5 };
    const del = p.inval === "del" ? r.run(["DEL", "product:p1"]) : null;
    if (del) dropped.add("p1");
    steps.push({ note: `At 5 s the price of p1 changes in the database, from 4 to 5. ${del ? "The code that changes it also deletes product:p1 from Redis, so the next read must fetch the new price." : "Nothing tells Redis."}`, view: view(null, "", "p1"), kind: del ? "ok" : "stale", log: del ? [["DEL product:p1", nqRShow(del.v)]] : void 0, metrics: met() });
    get(6, "p1");
    get(15, "p1");
    get(30, "p2");
    steps.push({ note: stale ? `${stale} answer${stale === 1 ? " was" : "s were"} stale. A long TTL saves database reads but serves old data for longer; deleting the cached copy on every change fixes it.` : `No stale answers, ${dbq} database reads for ${hits + misses} requests. Short TTLs or deleting on change keep the cache honest; the price is more misses.`, view: view(), kind: stale ? "stale" : "ok", metrics: met() });
    return { steps };
  },
  draw: rdDraw
};
NQ_SIMS["redis-ratelimit"] = {
  title: "Rate limiting at the window edge",
  engine: "redis",
  controls: [
    { k: "algo", type: "seg", label: "Algorithm", opts: [["fixed", "Fixed window (INCR)"], ["sliding", "Sliding window (sorted set)"]], def: "fixed" },
    { k: "limit", type: "range", label: "Limit per 10 seconds", min: 3, max: 8, step: 1, def: 5 }
  ],
  run(p) {
    const r = new NqRedis(), lim = +p.limit, fixed = p.algo === "fixed", steps = [];
    const times = [8, 8.5, 9, 9.2, 9.5, 9.8, 10.1, 10.3, 10.6, 11, 11.4];
    const ok = [], no = [];
    const view = (cur, extra) => ({ html: `<div class="mg-flow dd-flow dd-row">${[
      { id: "in", title: "incoming", cap: `${times.length - ok.length - no.length} waiting`, docs: times.filter((t) => !ok.includes(t) && !no.includes(t)).map((t) => ({ d: {}, k: "r" + t, text: rdSp(t.toFixed(1) + " s", 1), cls: t === cur ? "cur" : "" })) },
      { id: "ok", title: "allowed", cap: `${ok.length}`, gate: "check", gateCls: extra === "ok" ? "db-pass" : extra === "no" ? "db-stop" : "", docs: ok.map((t) => ({ d: {}, k: "r" + t, text: rdSp(t.toFixed(1) + " s", 1), cls: t === cur ? "new" : "" })) },
      { id: "no", title: "rejected (429)", cap: `${no.length}`, docs: no.map((t) => ({ d: {}, k: "r" + t, text: rdSp(t.toFixed(1) + " s", 1), cls: t === cur ? "fail cur" : "" })) }
    ].map((c) => `${c.gate ? `<div class="sq-arw mg-gate ${c.gateCls}" aria-hidden="true"><svg viewBox="0 0 40 16"><path d="M2 8h34M30 3l6 5-6 5"/></svg><span>${c.gate}</span></div>` : ""}<section class="mg-col" data-home="${c.id}"><header><b>${c.title}</b><small>${c.cap}</small></header><div class="mg-col-b">${c.docs.map((x) => mgChip(x.d, x)).join("") || '<p class="mg-none">none</p>'}</div></section>`).join("")}</div>${rdKeys(r)}` });
    steps.push({
      note: `One user may make ${lim} requests per 10 seconds. A burst of ${times.length} requests arrives between 8 and 11.4 seconds, right across the 10-second mark.`,
      view: view(),
      deep: fixed ? "Fixed window: one counter per user per 10-second window, named after the window's start. INCR it; on the first request also EXPIRE it." : "Sliding window: a sorted set per user holding the time of each allowed request. Remove entries older than 10 seconds, count the rest, and add the new one if there is room."
    });
    times.forEach((t) => {
      r.tick(Math.round(t * 1e3) - r.now);
      const log = [];
      let allowed;
      if (fixed) {
        const w = Math.floor(t / 10) * 10, key = `rl:ana:${w}`, n = r.exec(["INCR", key]);
        log.push([`INCR ${key}`, nqRShow(n)]);
        if (n === 1) {
          r.exec(["EXPIRE", key, "10"]);
          log.push([`EXPIRE ${key} 10`, "(integer) 1"]);
        }
        allowed = n <= lim;
        (allowed ? ok : no).push(t);
        steps.push({ note: `${t.toFixed(1)} s: window ${w} to ${w + 10} s, counter ${n}. ${allowed ? "Within the limit: allowed." : `Over ${lim}: rejected.`}${n === 1 && w === 10 ? " A new window has started, so the count is back to 1, even though the previous burst was a moment ago." : ""}`, view: view(t, allowed ? "ok" : "no"), kind: allowed ? n === 1 && w === 10 ? "stale" : "ok" : "fail", log, metrics: [["Allowed in the last 10 s", ok.filter((x) => x > t - 10).length, ok.filter((x) => x > t - 10).length > lim ? "bad" : ""], ["Allowed", ok.length], ["Rejected", no.length]] });
      } else {
        const key = "rl:ana", now = Math.round(t * 1e3);
        const rm = r.exec(["ZREMRANGEBYSCORE", key, "-inf", String(now - 1e4)]), c = r.exec(["ZCARD", key]);
        allowed = c < lim;
        log.push([`ZREMRANGEBYSCORE ${key} -inf ${now - 1e4}`, nqRShow(rm)], [`ZCARD ${key}`, nqRShow(c)]);
        if (allowed) {
          r.exec(["ZADD", key, String(now), "req" + now]);
          r.exec(["EXPIRE", key, "10"]);
          log.push([`ZADD ${key} ${now} req${now}`, "(integer) 1"]);
        }
        (allowed ? ok : no).push(t);
        steps.push({ note: `${t.toFixed(1)} s: drop requests older than 10 s, then count what is left: ${c}. ${allowed ? `Below ${lim}: allowed, and its time is added.` : `Already ${lim} in the last 10 seconds: rejected.`}`, view: view(t, allowed ? "ok" : "no"), kind: allowed ? "ok" : "fail", log, metrics: [["Allowed in the last 10 s", ok.filter((x) => x > t - 10).length], ["Allowed", ok.length], ["Rejected", no.length]] });
      }
    });
    const worst = Math.max(...ok.map((t) => ok.filter((x) => x > t - 10 && x <= t).length));
    steps.push({
      note: fixed ? `${ok.length} requests were allowed, and ${worst} of them within 10 seconds: ${worst > lim ? `${worst - lim} more than the limit, because the counter resets at the window edge` : "within the limit"}. Cheap (one counter), but bursty at the edges.` : `${ok.length} allowed, never more than ${lim} in any 10 seconds. More exact, at the cost of storing one entry per request.`,
      view: view(),
      kind: worst > lim ? "stale" : "ok",
      metrics: [["Most allowed in any 10 s", worst, worst > lim ? "bad" : "ok"], ["Limit", lim]]
    });
    return { steps };
  },
  draw: rdDraw
};
NQ_SIMS["redis-evict"] = {
  title: "When memory is full: eviction policies",
  engine: "redis",
  controls: [{ k: "policy", type: "seg", label: "maxmemory-policy", opts: [["noeviction", "noeviction"], ["allkeys-lru", "allkeys-lru"], ["allkeys-lfu", "allkeys-lfu"], ["volatile-ttl", "volatile-ttl"]], def: "allkeys-lru" }],
  run(p) {
    const one = NQ_R_OVERHEAD + "page:a".length + 100, r = new NqRedis({ maxmemory: one * 5 + 10, policy: p.policy, sampled: false }), steps = [], val = "x".repeat(100);
    const meta = () => [...r.db.entries()].map(([k, e]) => `${k}: idle ${Math.round((r.now - e.lru) / 6e4)} min, used ${e.lfu}`).join("\n");
    const view = (o = {}) => ({ html: rdKeys(r, o) + `<div class="rd-membar"><span>memory</span><i><em style="width:${Math.min(100, 100 * r.used() / r.maxmemory).toFixed(1)}%"></em></i><small>${r.used()} of ${r.maxmemory} bytes (model)</small></div>` });
    steps.push({
      note: `Redis keeps everything in memory, and this server may use ${r.maxmemory} bytes: room for 5 cached pages. The policy decides what happens when a write needs more.`,
      view: view(),
      log: [[`CONFIG SET maxmemory-policy ${p.policy}`, "OK"]],
      deep: "Memory here is the model's approximation (key and value bytes plus 50 bytes a key). Real Redis also picks victims by sampling 5 keys (maxmemory-samples), not by checking every key; this lesson checks every key so the choice is easy to follow."
    });
    ["a", "b", "c", "d", "e"].forEach((x, i) => {
      r.tick(6e4);
      r.exec(["SET", "page:" + x, val, ...x === "b" || x === "d" ? ["EX", String(x === "b" ? 3600 : 600)] : []]);
    });
    steps.push({ note: "Five pages are cached, one a minute. page:b and page:d were stored with a time to live (1 hour and 10 minutes); the others never expire.", view: view(), metrics: [["Keys", r.db.size], ["Memory used", Math.round(100 * r.used() / r.maxmemory) + "%"]] });
    r.tick(6e4);
    for (let i = 0; i < 30; i++) r.exec(["GET", "page:a"]);
    r.tick(6e4);
    ["b", "c", "d", "e"].forEach((x) => r.exec(["GET", "page:" + x]));
    steps.push({
      note: "Traffic: page:a, the home page, is read 30 times. A minute later the other four pages are read once each, so page:a is now the one idle the longest.",
      view: view({ hot: /* @__PURE__ */ new Set(["page:a", "page:b", "page:c", "page:d", "page:e"]) }),
      log: [["GET page:a  (×30), then GET page:b, c, d, e", meta()]],
      metrics: [...r.db.entries()].map(([k, e]) => [k, `idle ${Math.round((r.now - e.lru) / 6e4)} min, count ${e.lfu}`])
    });
    r.tick(6e4);
    r.events = [];
    let out = r.run(["SET", "page:f", val]);
    const ev = r.events.filter((e) => e.t === "evict");
    if (p.policy === "noeviction") {
      steps.push({ note: `page:f is written: Redis only checks memory before a command, and it was not full yet. Now it is over the limit, and with noeviction nothing is removed.`, view: view({ fresh: /* @__PURE__ */ new Set(["page:f"]) }), kind: "stale", log: [["SET page:f …", "OK"]], metrics: [["Memory used", Math.round(100 * r.used() / r.maxmemory) + "%", "bad"]] });
      r.tick(6e4);
      out = r.run(["SET", "page:g", val]);
    }
    const why = { "allkeys-lru": "the key idle the longest", "allkeys-lfu": "the key used least often", "volatile-ttl": "among keys with a TTL, the one closest to expiring", noeviction: "" }[p.policy];
    steps.push({
      note: out.ok ? `A new page, page:f, needs room. ${p.policy} removes ${why}: ${ev.map((e) => nqEsc(e.key)).join(", ")}.${ev.some((e) => e.key === "page:a") ? " That was the busiest page: LRU only looks at how recently a key was used." : ev.some((e) => e.key === "page:f") ? " That is the new page itself: a new key starts with a low use count (5), lower than pages that were read, so pure LFU can drop it first." : ""}` : "Another page, page:g. Memory is over the limit, so with noeviction Redis refuses the write with an OOM error. Reads still work; writes fail until memory is freed.",
      view: view({ fresh: out.ok ? /* @__PURE__ */ new Set(["page:f"]) : null }),
      kind: out.ok ? ev.some((e) => e.key === "page:a" || e.key === "page:f") ? "stale" : "ok" : "fail",
      log: [[out.ok ? "SET page:f …" : "SET page:g …", out.ok ? "OK" : "(error) " + out.err, out.ok ? "" : "bad"]],
      metrics: [["Evicted", ev.length ? ev.map((e) => e.key).join(", ") : "none"], ["Keys", r.db.size]]
    });
    steps.push({ note: "For a cache, allkeys-lru or allkeys-lfu are the usual choice: LRU protects what was used lately, LFU what is used often. volatile-ttl only touches keys with a TTL. noeviction suits data you must never lose silently; then plan memory so it is never hit.", view: view() });
    return { steps };
  },
  draw: rdDraw
};
NQ_SIMS["redis-cluster"] = {
  title: "Redis Cluster: 16,384 hash slots",
  engine: "redis",
  controls: [{ k: "keys", type: "seg", label: "Key names", opts: [["plain", "user:1:name, user:1:cart"], ["tags", "{user:1}:name, {user:1}:cart"]], def: "plain" }],
  run(p) {
    const steps = [], tag = p.keys === "tags", K = tag ? ["{user:1}:name", "{user:1}:cart", "{user:1}:seen"] : ["user:1:name", "user:1:cart", "user:1:seen"];
    const N = [{ id: "A", lo: 0, hi: 5460 }, { id: "B", lo: 5461, hi: 10922 }, { id: "C", lo: 10923, hi: 16383 }];
    const own = (s) => N.find((n) => s >= n.lo && s <= n.hi).id, slot = Object.fromEntries(K.map((k) => [k, nqKeySlot(k)]));
    const view = (shown, cls = {}) => ({ html: `<div class="mg-shards rd-cl"><section class="mg-router"><header><b>client</b></header><div>${K.filter((k) => !shown.includes(k)).map((k) => `<span class="mg-dot" data-k="${nqEsc(k)}">${nqEsc(k)}</span>`).join("") || '<i class="mg-none">all placed</i>'}</div></section>${N.map((n) => `<section class="mg-shard${cls[n.id] ? " " + cls[n.id] : ""}" data-node="${n.id}"><header><b>node ${n.id}</b><small>slots ${n.lo}–${n.hi}</small></header><div>${shown.filter((k) => own(slot[k]) === n.id).map((k) => `<span class="mg-dot new" data-k="${nqEsc(k)}">${nqEsc(k)} · ${slot[k]}</span>`).join("") || '<i class="mg-none">none of these keys</i>'}</div></section>`).join("")}</div>` });
    steps.push({
      note: "A cluster of three primaries splits 16,384 hash slots between them. A key's slot is the CRC16 of its name, modulo 16,384; the node owning that slot stores the key.",
      view: view([]),
      deep: `The slots shown are what CLUSTER KEYSLOT returns on a real cluster (checked in CI). ${tag ? "Only the part inside { } is hashed, so all three keys share a slot." : "With no { } in the name, the whole name is hashed."}`
    });
    K.forEach((k, i) => steps.push({ note: `${nqEsc(k)}: CRC16 gives slot ${slot[k]}, owned by node ${own(slot[k])}.${tag && i ? " Same hash tag, same slot, same node." : ""}`, view: view(K.slice(0, i + 1), { [own(slot[k])]: "asked" }), log: [[`CLUSTER KEYSLOT ${k}`, `(integer) ${slot[k]}`]], metrics: [["Slot", slot[k]], ["Node", own(slot[k])]] }));
    const same = new Set(K.map((k) => slot[k])).size === 1, cmd = `MSET ${K[0]} Ana ${K[1]} 3 ${K[2]} p7`;
    steps.push({
      note: same ? "One MSET writes all three keys at once: they live in one slot on one node, so a multi-key command (or a transaction) works." : "Now write all three in one MSET. They are in different slots, so the cluster refuses: a multi-key command must touch one slot only.",
      view: view(K, same ? { [own(slot[K[0]])]: "asked" } : Object.fromEntries(N.map((n) => [n.id, K.some((k) => own(slot[k]) === n.id) ? "hot" : ""]))),
      kind: same ? "ok" : "fail",
      log: [[cmd, same ? "OK" : "(error) CROSSSLOT Keys in request don't hash to the same slot", same ? "" : "bad"]]
    });
    steps.push({ note: same ? "The price: everything with one hash tag lives on one node. Tag by something small, like one user, never by something huge, like a country." : "Put the shared part in braces, like {user:1}:name, to keep related keys together. Switch the key names in Inputs.", view: view(K) });
    return { steps };
  },
  draw: rdDraw
};

// src/js/41-nosql-5-cass.js
var CS_COL = ["c0", "c1", "c2", "c3", "c4", "c5"];
var csSp = rdSp;
var csIx = (nodes, n) => CS_COL[nodes.indexOf(n) % CS_COL.length];
var csNodeCol = (nodes, n, docs, o = {}) => ({ id: "node" + n, title: "node " + n, cls: [csIx(nodes, n), o.cls].filter(Boolean).join(" "), cap: o.cap, docs, empty: o.empty || "nothing here" });
var csChip = (k, parts, cls) => ({ d: {}, k, cls, text: parts.map(([t, key]) => csSp(t, key)).join("") });
var csFlow = (cols, o = {}) => ({ cols, cls: "dd-flow cs-flow" + (o.cls ? " " + o.cls : ""), legend: o.legend });
var csDraw = (v) => v.html || (v.top || "") + mgFlow(v.cols, v) + (v.legend ? `<p class="dd-legend">${v.legend}</p>` : "") + (v.bottom || "");
function csRing(ring, o = {}) {
  const C = 210, Y = 175, R = 118, nodes = ring.nodes;
  const pt = (f, r) => {
    const a = f * 2 * Math.PI - Math.PI / 2;
    return [C + r * Math.cos(a), Y + r * Math.sin(a)];
  };
  const arc = (f0, f1, r) => {
    let d = f1 - f0;
    if (d <= 0) d += 1;
    if (ring.toks.length === 1) d = 0.9999;
    const [x0, y0] = pt(f0, r), [x1, y1] = pt(f0 + d, r);
    return `M${x0.toFixed(1)} ${y0.toFixed(1)}A${r} ${r} 0 ${d > 0.5 ? 1 : 0} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`;
  };
  const T = ring.toks, show = o.upto == null ? nodes : nodes.slice(0, o.upto);
  const vis = T.filter((t) => show.includes(t.node));
  const arcs = vis.map((t, i) => {
    const prev = vis[(i - 1 + vis.length) % vis.length];
    return `<path class="cs-arc ${csIx(nodes, t.node)}${o.dim && o.dim !== t.node ? " dim" : ""}" d="${arc(prev.f, t.f, R)}"/>`;
  }).join("");
  const dots = vis.map((t) => {
    const [x, y] = pt(t.f, R);
    return `<circle class="cs-tok ${csIx(nodes, t.node)}" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.5"/>`;
  }).join("");
  const walk = o.walk ? `<path class="cs-walk" d="${arc(o.walk.from, o.walk.to, R - 16)}"/>` : "";
  const keys = (o.keys || []).map((k) => {
    const [x, y] = pt(k.f, R - 16), [lx, ly] = pt(k.f, R + 24);
    return `<g class="cs-key${k.cls ? " " + k.cls : ""}"><circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5"/><line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${lx.toFixed(1)}" y2="${ly.toFixed(1)}"/><text x="${lx.toFixed(1)}" y="${(ly + 4).toFixed(1)}" text-anchor="${lx > C + 8 ? "start" : lx < C - 8 ? "end" : "middle"}">${nqEsc(k.k)}</text></g>`;
  }).join("");
  const sh = ring.shares(), sub = show.length < nodes.length ? nqRing(show, { vnodes: ring.vnodes }).shares() : sh;
  const leg = show.map((n) => `<li class="${csIx(nodes, n)}${o.hl === n ? " on" : ""}"><i></i><b>node ${nqEsc(n)}</b><span>${(100 * sub[n]).toFixed(1)}%</span>${o.count ? `<em>${o.count[n] || 0} key${o.count[n] === 1 ? "" : "s"}</em>` : ""}</li>`).join("");
  return `<div class="cs-ringw"><svg class="cs-ring" viewBox="0 0 420 350" role="img" aria-label="Token ring with ${show.length} nodes"><circle class="cs-track" cx="${C}" cy="${Y}" r="${R}"/>${arcs}${walk}${dots}${keys}<text class="cs-top" x="${C}" y="${Y - R + 34}" text-anchor="middle">▲ token 0</text></svg><ul class="cs-leg"><li class="h"><span>share of the ring</span></li>${leg}</ul></div>`;
}
var CS_MSGS = (() => {
  const r = nqRand(7), out = [];
  ["general", "random", "dev"].forEach((ch) => {
    for (let d = 1; d <= 3; d++) {
      const n = 2 + Math.floor(r() * 3);
      for (let i = 0; i < n; i++) {
        const h = 9 + Math.floor(r() * 9), m = Math.floor(r() * 60);
        out.push({ channel: ch, day: "dec-0" + d, sent: `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`, id: "m" + (out.length + 1) });
      }
    }
  });
  return out;
})();
NQ_SIMS["cass-keys"] = {
  title: "Choosing the primary key",
  engine: "dist",
  controls: [{ k: "pk", type: "seg", label: "PRIMARY KEY", opts: [["channel", "((channel), day, sent)"], ["bucket", "((channel, day), sent)"], ["id", "((id))"]], def: "bucket" }],
  run(p) {
    const nodes = ["A", "B", "C", "D"], ring = nqRing(nodes, { vnodes: 4 }), steps = [];
    const pkOf = (m) => p.pk === "channel" ? m.channel : p.pk === "bucket" ? `${m.channel}:${m.day}` : m.id;
    const parts = {};
    CS_MSGS.forEach((m) => (parts[pkOf(m)] = parts[pkOf(m)] || []).push(m));
    Object.values(parts).forEach((a) => a.sort((x, y) => x.day + x.sent < y.day + y.sent ? -1 : 1));
    const home = {};
    Object.keys(parts).forEach((k) => home[k] = ring.owners(k, 1)[0]);
    const label = { channel: "PRIMARY KEY ((channel), day, sent)", bucket: "PRIMARY KEY ((channel, day), sent)", id: "PRIMARY KEY ((id))" }[p.pk];
    const rowsText = (k) => p.pk === "id" ? [[k, 1], [parts[k][0].channel], [parts[k][0].day + " " + parts[k][0].sent]] : [[k.replace(":", ", "), 1], [parts[k].length + " rows"], [parts[k].map((m) => (p.pk === "channel" ? m.day.slice(4) + " " : "") + m.sent).slice(0, 3).join(" ") + (parts[k].length > 3 ? " …" : "")]];
    const view = (shown, o = {}) => csFlow(nodes.map((n) => csNodeCol(nodes, n, Object.keys(parts).filter((k) => home[k] === n && shown.includes(k)).sort().map((k) => csChip("p|" + k, rowsText(k), (o.hit || []).includes(k) ? "fresh" : o.all ? "look" : "")), { cls: o.ask && o.ask.includes(n) ? "cur" : o.ask ? "dim" : "", cap: Object.keys(parts).filter((k) => home[k] === n && shown.includes(k)).length + " partitions" })), { cls: "cs-n4", legend: "one chip = one partition: its key · how many rows · the first rows in clustering order" });
    const keys = Object.keys(parts).sort();
    steps.push({ note: `A chat app stores ${CS_MSGS.length} messages in 3 channels over 3 days. The table's primary key decides two things: which node holds a row (the partition key) and the order of rows inside a partition (the clustering column).`, view: view([]), log: [[`CREATE TABLE messages (channel text, day text, sent text, id text, body text,
  ${label});`, ""]] });
    const byCh = ["general", "random", "dev"];
    byCh.forEach((ch) => {
      const ks = keys.filter((k) => parts[k][0].channel === ch);
      const shown = keys.filter((k) => byCh.indexOf(parts[k][0].channel) <= byCh.indexOf(ch));
      steps.push({
        note: p.pk === "id" ? `#${ch}'s ${ks.length} messages: each id hashes to its own token, so they scatter over ${new Set(ks.map((k) => home[k])).size} nodes, one tiny partition each.` : `#${ch}'s messages: the partition key ${p.pk === "channel" ? `(${ch})` : `(${ch}, day)`} hashes to a token, so ${p.pk === "channel" ? "the whole channel lands on one node" : `each day of it is its own partition, here on ${new Set(ks.map((k) => home[k])).size} node${new Set(ks.map((k) => home[k])).size > 1 ? "s" : ""}`}. Inside a partition rows are kept sorted by sent.`,
        view: view(shown, { hit: ks }),
        metrics: [["Partitions so far", shown.length], ["Rows in the biggest", Math.max(...shown.map((k) => parts[k].length))]]
      });
    });
    const q = `SELECT * FROM messages WHERE channel = 'general' AND day = 'dec-02' ORDER BY sent DESC;`;
    if (p.pk === "bucket") {
      const k = "general:dec-02";
      steps.push({ note: `The screen asks for #general on dec-02, newest first. Both partition key values are given, so one token, one node (${home[k]}), one partition, already in order: ${parts[k].length} rows read, ${parts[k].length} returned.`, view: view(keys, { hit: [k], ask: [home[k]] }), kind: "ok", log: [[q, parts[k].slice().reverse().map((m) => `general | dec-02 | ${m.sent}`).join("\n")]], metrics: [["Nodes asked", "1 of 4"], ["Rows read", parts[k].length], ["Biggest partition", Math.max(...keys.map((k2) => parts[k2].length)) + " rows"]] });
    } else if (p.pk === "channel") {
      const k = "general", hit = parts[k].filter((m) => m.day === "dec-02");
      steps.push({ note: `One node (${home[k]}) and one partition answer, and the rows are sorted by day then sent, so dec-02 is one contiguous slice. But this partition holds every message #general will ever get: it never stops growing.`, view: view(keys, { hit: [k], ask: [home[k]] }), kind: "stale", log: [[q.replace("ORDER BY sent DESC", "ORDER BY day DESC, sent DESC"), hit.slice().reverse().map((m) => `general | dec-02 | ${m.sent}`).join("\n")]], metrics: [["Nodes asked", "1 of 4"], ["Rows in #general's partition", parts[k].length, "bad"], ["After a year at this rate", Math.round(parts[k].length / 3 * 365) + " rows", "bad"]] });
    } else {
      const hit = CS_MSGS.filter((m) => m.channel === "general" && m.day === "dec-02");
      steps.push({ note: `channel is not part of the key, so Cassandra refuses the query unless you add ALLOW FILTERING. Then it asks every node and reads every row to keep ${hit.length}, and the rows come back unsorted.`, view: view(keys, { all: true, ask: nodes }), kind: "fail", log: [[q, "InvalidRequest: Cannot execute this query as it might involve data filtering and thus may have unpredictable performance. If you want to execute this query despite the performance unpredictability, use ALLOW FILTERING", "bad"]], metrics: [["Nodes asked", "4 of 4", "bad"], ["Rows read", CS_MSGS.length, "bad"], ["Rows returned", hit.length]] });
    }
    steps.push({
      note: "Rule of thumb: the partition key is what every query gives you exactly, bucketed (by day, week…) so no partition grows forever; the clustering columns are how you want the rows sorted.",
      view: view(keys),
      deep: "Placement here hashes the key text with Cassandra's Murmur3. For a composite partition key Cassandra hashes a packed form of both values, so real tokens differ from these, but the rule is the same."
    });
    return { steps };
  },
  draw: csDraw
};
NQ_SIMS["cass-ring"] = {
  title: "The token ring and virtual nodes",
  engine: "dist",
  controls: [{ k: "nodes", type: "range", label: "Nodes", min: 3, max: 6, def: 4 }, { k: "vnodes", type: "seg", label: "Tokens per node (num_tokens)", opts: [["1", "1"], ["4", "4"], ["16", "16"]], def: "1" }],
  run(p) {
    const ids = ["A", "B", "C", "D", "E", "F"].slice(0, +p.nodes), v = +p.vnodes, ring = nqRing(ids, { vnodes: v }), steps = [];
    const K = ["user:ana", "user:ben", "cart:7", "order:42", "page:home"];
    steps.push({ note: `Cassandra arranges every possible token on a ring. Each of the ${ids.length} nodes takes ${v} token${v > 1 ? "s" : ""} on it (num_tokens = ${v}), placed by hashing.`, view: { html: csRing(ring, { upto: 0 }) } });
    ids.forEach((n, i) => steps.push({ note: `Node ${n} joins and takes ${v > 1 ? `${v} tokens` : "its token"}. It now owns every arc that ends at one of its tokens (walking clockwise).`, view: { html: csRing(ring, { upto: i + 1, hl: n }) } }));
    const sh = ring.shares(), vals = Object.values(sh), hi = Math.max(...vals), lo = Math.min(...vals);
    const placed = [], count = {};
    K.forEach((k) => {
      const f = ring.find(k), o = ring.owners(k, 1)[0], t = ring.toks[f.i];
      placed.push({ k, f: f.f });
      count[o] = (count[o] || 0) + 1;
      steps.push({ note: `${k} hashes to token ${String(f.tok).slice(0, 7)}…. Walk clockwise from there to the next node token: it belongs to node ${o}.`, view: { html: csRing(ring, { keys: placed.map((x) => ({ ...x, cls: x.k === k ? "on" : "" })), walk: { from: f.f, to: t.f }, hl: o, count }) }, log: [[`SELECT token('${k}');`, String(f.tok)]], metrics: [["Owner", "node " + o]] });
    });
    steps.push({
      note: `Share of the ring: the biggest node owns ${(100 * hi).toFixed(1)}%, the smallest ${(100 * lo).toFixed(1)}% (a fair share would be ${(100 / ids.length).toFixed(1)}%). ${v === 1 ? "With one token each, random placement leaves big gaps. Try 16 tokens per node." : `With ${v} tokens each the arcs are smaller and more even.`}`,
      view: { html: csRing(ring, { keys: placed, count }) },
      kind: hi / lo > 2 ? "stale" : "ok",
      metrics: [["Biggest share", (100 * hi).toFixed(1) + "%", hi / lo > 2 ? "bad" : ""], ["Smallest share", (100 * lo).toFixed(1) + "%"], ["Biggest ÷ smallest", (hi / lo).toFixed(2) + "×", hi / lo > 2 ? "bad" : "ok"]],
      deep: `Token values are Cassandra's Murmur3 for each key. Node tokens here come from hashing "node#i"; real clusters pick them with an allocation algorithm that balances better. Cassandra 4 and later default to num_tokens = 16.`
    });
    return { steps };
  },
  draw: csDraw
};
NQ_SIMS["cass-rf"] = {
  title: "Replication factor and failures",
  engine: "dist",
  controls: [{ k: "rf", type: "range", label: "Replication factor (RF)", min: 1, max: 3, def: 3 }, { k: "down", type: "seg", label: "Nodes down", opts: [["0", "none"], ["1", "one"], ["2", "two"]], def: "1" }],
  run(p) {
    const nodes = ["A", "B", "C", "D", "E"], ring = nqRing(nodes, { vnodes: 4 }), RF = +p.rf, steps = [];
    const K = ["user:ana", "user:ben", "user:cy", "user:dee", "user:eli", "user:fay"];
    const reps = Object.fromEntries(K.map((k) => [k, ring.owners(k, RF)]));
    const down = ["C", "E"].slice(0, +p.down), Q = Math.floor(RF / 2) + 1;
    const view = (upto, o = {}) => csFlow(nodes.map((n) => csNodeCol(nodes, n, K.slice(0, upto).filter((k) => reps[k].includes(n)).map((k) => csChip(`r|${k}|${n}`, [[k, 1], [reps[k][0] === n ? "first" : "copy"]], o.k === k ? "fresh" : (o.bad || []).includes(k) ? "fail cur" : "")), { cls: down.includes(n) && o.down ? "dim" : "", cap: down.includes(n) && o.down ? "DOWN" : "" })), { cls: "cs-n5" });
    steps.push({ note: `Five nodes. With replication factor ${RF} every row is stored on ${RF} node${RF > 1 ? "s" : ""}: the owner of its token and the next ${RF - 1} different node${RF - 1 === 1 ? "" : "s"} clockwise round the ring.`, view: view(0), log: [[`CREATE KEYSPACE app WITH replication = {'class': 'SimpleStrategy', 'replication_factor': ${RF}};`, ""]] });
    K.forEach((k, i) => steps.push({ note: `${k} → ${reps[k].join(", ")}.`, view: view(i + 1, { k }) }));
    if (down.length) {
      const none = K.filter((k) => reps[k].every((n) => down.includes(n))), noQ = K.filter((k) => reps[k].filter((n) => !down.includes(n)).length < Q);
      steps.push({
        note: `Node${down.length > 1 ? "s" : ""} ${down.join(" and ")} go${down.length > 1 ? "" : "es"} down. ${none.length ? `${none.join(", ")} ${none.length > 1 ? "have" : "has"} no live copy at all: unreadable until a node returns.` : "Every row still has a live copy, so a read at consistency ONE works for all of them."} ${noQ.length ? `${noQ.length} row${noQ.length > 1 ? "s" : ""} can't reach QUORUM (${Q} of ${RF} replicas).` : `Every row still has ${Q} live replicas, so QUORUM works too.`}`,
        view: view(K.length, { down: true, bad: noQ }),
        kind: none.length ? "fail" : noQ.length ? "stale" : "ok",
        metrics: [["Rows with no live copy", none.length, none.length ? "bad" : "ok"], ["Rows that fail at QUORUM", noQ.length, noQ.length ? "bad" : "ok"], ["QUORUM", `${Q} of ${RF}`]]
      });
    }
    steps.push({
      note: `RF = 3 is the usual choice: with QUORUM reads and writes (2 of 3), any one node can be down and every query still works. More copies cost more disk and more write traffic.`,
      view: view(K.length, { down: true }),
      deep: "This uses SimpleStrategy for clarity. Production keyspaces use NetworkTopologyStrategy, which places replicas in different racks and data centres."
    });
    return { steps };
  },
  draw: csDraw
};
NQ_SIMS["cass-scale"] = {
  title: "Adding a node: who moves?",
  engine: "dist",
  controls: [{ k: "from", type: "range", label: "Nodes before", min: 3, max: 5, def: 3 }, { k: "scheme", type: "seg", label: "Placement", opts: [["ring", "Token ring (16 tokens each)"], ["mod", "hash mod N"]], def: "ring" }],
  run(p) {
    const all = ["A", "B", "C", "D", "E", "F"], before = all.slice(0, +p.from), after = all.slice(0, +p.from + 1), nw = after[after.length - 1], steps = [];
    const K = Array.from({ length: 18 }, (_, i) => "k" + String(i + 1).padStart(2, "0")), big = Array.from({ length: 1e3 }, (_, i) => "key" + i);
    const ring = p.scheme === "ring";
    const r0 = nqRing(before, { vnodes: 16 }), r1 = nqRing(after, { vnodes: 16 });
    const mod = (k, n) => after[Number(BigInt.asUintN(64, nqMurmur3(k)) % BigInt(n))];
    const own0 = (k) => ring ? r0.owners(k, 1)[0] : mod(k, before.length), own1 = (k) => ring ? r1.owners(k, 1)[0] : mod(k, after.length);
    const view = (own, o = {}) => csFlow(after.map((n) => csNodeCol(after, n, K.filter((k) => own(k) === n).map((k) => csChip("k|" + k, [[k, 1]], (o.moved || []).includes(k) ? "fresh" : "")), { cls: n === nw && !o.joined ? "dim" : n === nw ? "cur" : "", cap: n === nw && !o.joined ? "not yet" : K.filter((k) => own(k) === n).length + " keys", empty: n === nw && !o.joined ? "joins next" : "none" })), { cls: "cs-n" + after.length });
    steps.push({ note: `${before.length} nodes hold 18 keys (and 1,000 more off screen), placed by ${ring ? "a token ring with 16 tokens per node" : "hash(key) mod " + before.length}.`, view: view(own0) });
    const moved = K.filter((k) => own0(k) !== own1(k));
    const reb = nqRebalance(big, before, after, { vnodes: 16 });
    const bigMoved = ring ? reb.ringMoved.length : reb.modMoved.length;
    steps.push({
      note: `Node ${nw} joins. ${ring ? `It takes 16 new tokens, so it takes over small arcs from every other node. Only the keys on those arcs move, all to ${nw}.` : `Now it is hash mod ${after.length}, so almost every key's answer changes, and keys move between old nodes too.`}`,
      view: view(own1, { joined: true, moved }),
      kind: ring ? "ok" : "fail",
      metrics: [["Shown keys that moved", `${moved.length} of 18`, ring ? "" : "bad"], ["Of 1,000 keys, moved", `${bigMoved} (${(bigMoved / 10).toFixed(1)}%)`, ring ? "ok" : "bad"], ["Ideal", `${(100 / after.length).toFixed(1)}% (only what ${nw} should own)`]]
    });
    steps.push({
      note: ring ? `About 1 in ${after.length} keys move, the least possible: ${nw} streams just its new ranges from the others while the cluster keeps serving. Switch to "hash mod N" to see the alternative.` : `With mod N, ${(bigMoved / 10).toFixed(0)}% of all data has to be copied across the network just to add one machine. That is why Cassandra, DynamoDB and Riak use a ring.`,
      view: view(own1, { joined: true }),
      deep: `Counts are computed by placing all 1,000 keys both ways with Cassandra's Murmur3 hash. Ring: ${reb.ringMoved.length} moved; mod N: ${reb.modMoved.length} moved.`
    });
    return { steps };
  },
  draw: csDraw
};
var CS_ORDERS = (() => {
  const r = nqRand(11), out = [];
  ["c1", "c2", "c3", "c4", "c5", "c6"].forEach((c) => {
    const n = 2 + Math.floor(r() * 3);
    for (let i = 0; i < n; i++) out.push({ customer: c, placed: `dec-${String(1 + Math.floor(r() * 28)).padStart(2, "0")}`, status: r() < 0.3 ? "open" : "shipped", total: 10 + Math.floor(r() * 90) });
  });
  out.forEach((o) => o.k = o.customer + o.placed);
  return out;
})();
NQ_SIMS["cass-query"] = {
  title: "What a query may ask",
  engine: "dist",
  controls: [{ k: "q", type: "seg", label: "Query", opts: [["pk", "one customer"], ["range", "one customer, a date range"], ["nopk", "a date range, any customer"], ["index", "status = open (secondary index)"]], def: "pk" }],
  run(p) {
    const nodes = ["A", "B", "C", "D"], ring = nqRing(nodes, { vnodes: 4 }), steps = [];
    const parts = {};
    CS_ORDERS.forEach((o) => (parts[o.customer] = parts[o.customer] || []).push(o));
    Object.values(parts).forEach((a) => a.sort((x, y) => x.placed < y.placed ? -1 : 1));
    const home = Object.fromEntries(Object.keys(parts).map((c) => [c, ring.owners(c, 1)[0]]));
    const view = (o = {}) => csFlow(nodes.map((n) => csNodeCol(nodes, n, Object.keys(parts).filter((c) => home[c] === n).flatMap((c) => parts[c].map((x) => csChip("o|" + x.k, [[c, 1], [x.placed], [x.status]], (o.hit || []).includes(x.k) ? "fresh" : (o.read || []).includes(x.k) ? "look" : o.read ? "dim" : ""))), { cls: o.ask ? o.ask.includes(n) ? "cur" : "dim" : "" })), { cls: "cs-n4", legend: "customer (partition key) · placed (clustering column) · status" });
    steps.push({ note: `orders_by_customer: PRIMARY KEY ((customer), placed). ${CS_ORDERS.length} orders in ${Object.keys(parts).length} partitions on 4 nodes, each partition sorted by date.`, view: view(), log: [["CREATE TABLE orders_by_customer (customer text, placed text, status text, total int,\n  PRIMARY KEY ((customer), placed));", ""]] });
    const fmt = (a) => a.map((x) => `${x.customer} | ${x.placed} | ${x.status} | ${x.total}`).join("\n") || "(0 rows)";
    if (p.q === "pk" || p.q === "range") {
      const c = "c2", n = home[c], hit = p.q === "pk" ? parts[c] : parts[c].filter((x) => x.placed >= "dec-10" && x.placed <= "dec-20");
      const cql = p.q === "pk" ? `SELECT * FROM orders_by_customer WHERE customer = 'c2';` : `SELECT * FROM orders_by_customer WHERE customer = 'c2' AND placed >= 'dec-10' AND placed <= 'dec-20';`;
      steps.push({ note: `customer = 'c2' is the partition key, so the coordinator hashes it and goes straight to node ${n}${p.q === "range" ? ", then reads the date range as one sorted slice inside the partition" : ""}.`, view: view({ ask: [n], read: parts[c].map((x) => x.k), hit: hit.map((x) => x.k) }), kind: "ok", log: [[cql, fmt(hit)]], metrics: [["Nodes asked", "1 of 4", "ok"], ["Rows read", p.q === "range" ? hit.length : parts[c].length], ["Rows returned", hit.length]] });
      steps.push({ note: p.q === "range" ? "Ranges (&gt;, &lt;, &gt;=, &lt;=) work on clustering columns, in key order, once the partition is fixed. That is the second half of query-first design." : "Every query that gives the full partition key is a single-partition read. This is the fast path Cassandra is built for.", view: view({ ask: [n], hit: hit.map((x) => x.k) }) });
    } else if (p.q === "nopk") {
      const hit = CS_ORDERS.filter((x) => x.placed >= "dec-10" && x.placed <= "dec-20");
      steps.push({ note: "No customer given. placed is a clustering column, but without the partition key Cassandra doesn't know which partitions to read, so it refuses.", view: view(), kind: "fail", log: [["SELECT * FROM orders_by_customer WHERE placed >= 'dec-10' AND placed <= 'dec-20';", "InvalidRequest: Cannot execute this query as it might involve data filtering and thus may have unpredictable performance. If you want to execute this query despite the performance unpredictability, use ALLOW FILTERING", "bad"]] });
      steps.push({ note: `With ALLOW FILTERING it runs a scan: every node, every partition, all ${CS_ORDERS.length} rows read to return ${hit.length}. With millions of customers it would time out.`, view: view({ ask: nodes, read: CS_ORDERS.map((x) => x.k), hit: hit.map((x) => x.k) }), kind: "fail", log: [["… ALLOW FILTERING;", fmt(hit)]], metrics: [["Nodes asked", "4 of 4", "bad"], ["Rows read", CS_ORDERS.length, "bad"], ["Rows returned", hit.length]] });
      steps.push({ note: "The fix: a second table keyed for this question, for example orders_by_day with PRIMARY KEY ((day), customer), written alongside the first.", view: view() });
    } else {
      const hit = CS_ORDERS.filter((x) => x.status === "open");
      steps.push({ note: `CREATE INDEX on status. Each node indexes only its own rows, so the index can't say which node holds "open" orders.`, view: view(), log: [["CREATE INDEX ON orders_by_customer (status);", ""]] });
      steps.push({
        note: `So the coordinator asks every node's local index. It works, and returns ${hit.length} rows, but each query costs a round trip to all 4 nodes, and more as the cluster grows.`,
        view: view({ ask: nodes, hit: hit.map((x) => x.k), read: hit.map((x) => x.k) }),
        kind: "stale",
        log: [["SELECT * FROM orders_by_customer WHERE status = 'open';", fmt(hit)]],
        metrics: [["Nodes asked", "4 of 4", "bad"], ["Rows returned", hit.length]],
        deep: "Secondary indexes suit a query that also gives the partition key, or a rare admin query. For a hot query, build a table keyed for it."
      });
    }
    return { steps };
  },
  draw: csDraw
};
var CS_POSTS = [["ana", "general", "09:02"], ["ben", "general", "09:05"], ["ana", "dev", "09:07"], ["cy", "dev", "09:12"], ["ben", "random", "09:20"], ["ana", "general", "09:31"]];
NQ_SIMS["cass-denorm"] = {
  title: "One table per query",
  engine: "dist",
  controls: [{ k: "design", type: "seg", label: "Design", opts: [["one", "one table: by channel"], ["two", "two tables: by channel and by user"]], def: "two" }],
  run(p) {
    const two = p.design === "two", steps = [], posts = CS_POSTS.map(([u, ch, t], i) => ({ u, ch, t, id: "m" + (i + 1) }));
    const view = (n, o = {}) => {
      const shown = posts.slice(0, n);
      const byCh = ["general", "dev", "random"].map((ch) => ({ id: "ch", title: "messages_by_channel", cap: `partition ${ch}`, cls: o.read === "ch" && o.part === ch ? "cur" : o.read === "scan" ? "cur" : "", docs: shown.filter((x) => x.ch === ch).map((x) => csChip("c|" + x.id, [[x.ch, 1], [x.t], [x.u]], o.fresh === x.id ? "fresh" : (o.hit || []).includes(x.id) ? "look" : "")) }));
      const byU = ["ana", "ben", "cy"].map((u) => ({ id: "us", title: "messages_by_user", cap: `partition ${u}`, cls: o.read === "u" && o.part === u ? "cur" : "", docs: shown.filter((x) => x.u === u).map((x) => csChip("u|" + x.id, [[x.u, 1], [x.t], [x.ch]], o.fresh === x.id ? "fresh" : (o.hit || []).includes(x.id) ? "look" : "")) }));
      return { html: `<div class="cs-tables"><div class="cs-tab"><h4>messages_by_channel <small>((channel), sent)</small></h4>${mgFlow(byCh.map((c, i) => ({ ...c, id: "ch" + i, title: c.cap.replace("partition ", "#"), cap: c.docs.length + " rows" })), { cls: "dd-flow cs-n3" })}</div>${two ? `<div class="cs-tab"><h4>messages_by_user <small>((user), sent)</small></h4>${mgFlow(byU.map((c, i) => ({ ...c, id: "us" + i, title: c.cap.replace("partition ", ""), cap: c.docs.length + " rows" })), { cls: "dd-flow cs-n3" })}</div>` : ""}</div>` };
    };
    steps.push({ note: two ? 'Two questions: "show a channel" and "show everything one user wrote". Each gets its own table, keyed for that question.' : 'One table, keyed by channel. It answers "show a channel" well. The other screen wants everything one user wrote.', view: view(0) });
    posts.forEach((x, i) => steps.push({
      note: two ? `${x.u} posts in #${x.ch}: the app writes the message twice, into both tables, in one logged batch so either both writes happen or the batch is retried.` : `${x.u} posts in #${x.ch}: one write.`,
      view: view(i + 1, { fresh: x.id }),
      log: [[two ? `BEGIN BATCH
  INSERT INTO messages_by_channel (channel, sent, user) VALUES ('${x.ch}', '${x.t}', '${x.u}');
  INSERT INTO messages_by_user (user, sent, channel) VALUES ('${x.u}', '${x.t}', '${x.ch}');
APPLY BATCH;` : `INSERT INTO messages_by_channel (channel, sent, user) VALUES ('${x.ch}', '${x.t}', '${x.u}');`, ""]],
      metrics: [["Writes so far", (i + 1) * (two ? 2 : 1)], ["Rows stored", (i + 1) * (two ? 2 : 1)]]
    }));
    const mine = posts.filter((x) => x.u === "ana");
    steps.push({ note: "Screen 1: #general. One partition of messages_by_channel, in order.", view: view(posts.length, { read: "ch", part: "general", hit: posts.filter((x) => x.ch === "general").map((x) => x.id) }), kind: "ok", log: [["SELECT * FROM messages_by_channel WHERE channel = 'general';", `${posts.filter((x) => x.ch === "general").length} rows`]], metrics: [["Partitions read", 1]] });
    steps.push({
      note: two ? `Screen 2: ana's messages. One partition of messages_by_user: ${mine.length} rows, nothing else read.` : `Screen 2: ana's messages. user is not the partition key, so this needs ALLOW FILTERING: every partition of every channel is read to find ${mine.length} rows.`,
      view: view(posts.length, two ? { read: "u", part: "ana", hit: mine.map((x) => x.id) } : { read: "scan", hit: mine.map((x) => x.id) }),
      kind: two ? "ok" : "fail",
      log: [[two ? "SELECT * FROM messages_by_user WHERE user = 'ana';" : "SELECT * FROM messages_by_channel WHERE user = 'ana' ALLOW FILTERING;", `${mine.length} rows`]],
      metrics: [["Partitions read", two ? 1 : 3, two ? "ok" : "bad"], ["Rows read", two ? mine.length : posts.length, two ? "" : "bad"]]
    });
    steps.push({
      note: two ? "The trade: every message is stored twice and every post costs two writes. Cassandra writes are cheap and disk is cheap; a scan across the cluster is not." : "Switch the design to two tables to see the usual Cassandra answer: write more, so every read is one partition.",
      view: view(posts.length),
      deep: "Materialized views can maintain the second table for you, but they are marked experimental in Cassandra and many teams write both tables from the app instead."
    });
    return { steps };
  },
  draw: csDraw
};
function csQuorumView(f, key, reps, o = {}) {
  const W = 1e3, H = 440, cx = 590, cy = 225, R = 170, ids = f.nodes.map((n) => n.id);
  const ms = [{ id: "coord", kind: "coord", x: 120, y: 225, title: "Coordinator", tag: o.tag || "" }];
  f.nodes.forEach((n, i) => {
    const a = -Math.PI / 2 + 2 * Math.PI * i / ids.length, rep = reps.includes(n.id), d = n.data[key];
    ms.push({
      id: n.id,
      kind: "node",
      x: cx + R * Math.cos(a) * 1.3,
      y: cy + R * Math.sin(a),
      title: "node " + n.id,
      tag: !n.up ? "down" : rep ? "replica" : "",
      st: !n.up ? "down" : rep ? o.stale && o.stale.includes(n.id) ? "bad" : "" : "dim",
      w: 0.85,
      body: rep ? `<span class="nq-v">${d ? nqEsc(d.v) : "–"}</span>${n.hints ? `<span class="nq-chip t-warn">${n.hints} hint${n.hints > 1 ? "s" : ""} kept</span>` : ""}` : n.hints ? `<span class="nq-chip t-warn">${n.hints} hint${n.hints > 1 ? "s" : ""} kept</span>` : ""
    });
  });
  return nqStage(W, H, ms, f.nodes.filter((n) => reps.includes(n.id)).map((n) => ["coord", n.id, n.up ? "on" : "cut"]));
}
var csMsgs = (f) => f.msgs.map((m) => ({ ...m, from: m.from === "client" ? "coord" : m.from, to: m.to === "client" ? "coord" : m.to }));
var CS_CL = { ONE: 1, QUORUM: 2, ALL: 3 };
NQ_SIMS["cass-cl"] = {
  title: "Consistency levels: ONE, QUORUM, ALL",
  engine: "dist",
  controls: [{ k: "w", type: "seg", label: "Write at", opts: [["ONE", "ONE"], ["QUORUM", "QUORUM"], ["ALL", "ALL"]], def: "ONE" }, { k: "r", type: "seg", label: "Read at", opts: [["ONE", "ONE"], ["QUORUM", "QUORUM"], ["ALL", "ALL"]], def: "ONE" }, { k: "down", type: "seg", label: "Replica down", opts: [["no", "none"], ["yes", "one"]], def: "no" }],
  run(p) {
    const nodes = ["A", "B", "C", "D", "E"], key = "balance:ana", reps = nqRing(nodes, { vnodes: 4 }).owners(key, 3);
    const W = CS_CL[p.w], R = CS_CL[p.r], lat = { [reps[0]]: 4, [reps[1]]: 12, [reps[2]]: 30 };
    const rlat = { [reps[0]]: 30, [reps[1]]: 14, [reps[2]]: 3 };
    const script = [{ at: 0, op: "write", key, val: "100" }, { at: 200, op: "write", key, val: "80" }, { at: 201, afterAck: 1, op: "read", key, lat: rlat }];
    if (p.down === "yes") script.push({ at: 150, op: "down", node: reps[1] });
    const sim = nqQuorumSim({ nodes, vnodes: 4, N: 3, W, R, lat, jitter: 0, seed: 1, hinted: false, readRepair: false }, script);
    let stale = 0, fails = 0, reads = 0;
    for (let s = 1; s <= 200; s++) {
      const res = nqQuorumSim({ nodes, vnodes: 4, N: 3, W, R, lat, jitter: 20, seed: s, hinted: false, readRepair: false }, script).results;
      res.forEach((x) => {
        if (!x.ok) fails++;
        if (x.op === "read" && x.ok) {
          reads++;
          if (!x.fresh) stale++;
        }
      });
    }
    const steps = sim.frames.map((f) => ({ note: f.note, view: { html: csQuorumView(f, key, reps), msgs: csMsgs(f) }, kind: f.kind, metrics: [["Replicas", reps.join(", ")], ["Write / read", `${p.w} (${W}) / ${p.r} (${R})`]] }));
    steps[0].log = [[`CONSISTENCY ${p.w};
UPDATE accounts SET balance = 80 WHERE id = 'ana';
CONSISTENCY ${p.r};
SELECT balance FROM accounts WHERE id = 'ana';`, ""]];
    const last = sim.frames[sim.frames.length - 1], ok = R + W > 3;
    const ops = 200 * sim.results.length;
    steps.push({
      note: fails ? `${fails} of ${ops} operations failed over 200 runs: with a replica down, ${W === 3 ? "a write at ALL" : "a read at ALL"} can't get all 3 answers. ${R + W > 3 ? "The reads that ran were never stale." : `${stale} of ${reads} reads were stale.`} QUORUM keeps working with one replica down.` : ok ? `${W} + ${R} > 3 replicas: the read always meets at least one replica that took the write. Over 200 runs with random delays, 0 stale reads.` : `${W} + ${R} ≤ 3: the read can be answered only by replicas the write hasn't reached. Over 200 runs with random delays, ${stale} of ${reads} reads were stale.${fails ? ` ${fails} operations failed.` : ""}`,
      view: { html: csQuorumView(last, key, reps) },
      kind: fails ? "fail" : stale ? "stale" : "ok",
      metrics: [["W + R", `${W} + ${R} = ${W + R}`], ["Stale reads (200 runs)", `${stale} of ${reads}`, stale ? "bad" : "ok"], ["Failed operations", `${fails} of ${ops}`, fails ? "bad" : "ok"]],
      deep: `${p.down === "yes" ? "With one of 3 replicas down, ALL can't succeed; QUORUM (2) still can. " : ""}Delays are assumptions: the write reaches the replicas in 4, 12 and 30 ms; the read's fastest replica is the one the write reaches last. LOCAL_QUORUM, used with several data centres, counts only replicas in the local one.`
    });
    return { steps };
  },
  draw: csDraw
};
NQ_SIMS["cass-repair"] = {
  title: "Hinted handoff and read repair",
  engine: "dist",
  controls: [{ k: "hints", type: "seg", label: "Hinted handoff", opts: [["on", "on"], ["off", "off"]], def: "on" }, { k: "rr", type: "seg", label: "Read repair", opts: [["on", "on"], ["off", "off"]], def: "on" }],
  run(p) {
    const nodes = ["A", "B", "C", "D", "E"], key = "cart:7", reps = nqRing(nodes, { vnodes: 4 }).owners(key, 3), late = reps[2];
    const lat = { [reps[0]]: 6, [reps[1]]: 9, [late]: 3 };
    const script = [{ at: 0, op: "write", key, val: "1 item" }, { at: 100, op: "down", node: late }, { at: 200, op: "write", key, val: "2 items" }, { at: 400, op: "up", node: late }, { at: 500, op: "read", key, R: 1 }, { at: 600, op: "read", key, R: 2 }, { at: 700, op: "read", key, R: 1 }];
    const sim = nqQuorumSim({ nodes, vnodes: 4, N: 3, W: 2, R: 2, lat, jitter: 0, seed: 1, hinted: p.hints === "on", readRepair: p.rr === "on" }, script);
    const steps = sim.frames.map((f) => {
      const d = f.nodes.find((n) => n.id === late).data[key], newest = "2 items";
      return { note: f.note, view: { html: csQuorumView(f, key, reps, { stale: d && d.v !== newest && f.t >= 200 ? [late] : [] }), msgs: csMsgs(f) }, kind: f.kind, metrics: [[`node ${late} holds`, d ? d.v : "–", d && d.v !== newest && f.t >= 200 ? "bad" : ""]] };
    });
    const reads = sim.results.filter((x) => x.op === "read"), last = sim.frames[sim.frames.length - 1], fin = last.nodes.find((n) => n.id === late).data[key];
    steps.push({
      note: p.hints === "on" ? `Hinted handoff did the work: a neighbour kept the missed write and replayed it when ${late} came back, so even a read at ONE from ${late} was fresh.` : p.rr === "on" ? `Without hints, ${late} came back stale and a read at ONE returned the old cart. The QUORUM read noticed the difference and repaired ${late}, so the next ONE read was fresh.` : `With neither, ${late} stays stale until someone runs nodetool repair: every read at ONE that lands on it returns the old cart.`,
      view: { html: csQuorumView(last, key, reps, { stale: fin && fin.v !== "2 items" ? [late] : [] }) },
      kind: reads.some((x) => !x.fresh) ? "stale" : "ok",
      metrics: [["Stale reads", `${reads.filter((x) => !x.fresh).length} of ${reads.length}`, reads.some((x) => !x.fresh) ? "bad" : "ok"], [`node ${late} at the end`, fin ? fin.v : "–", fin && fin.v !== "2 items" ? "bad" : "ok"]],
      deep: `Writes are at QUORUM. Reads: ONE, then QUORUM, then ONE; ${late} answers fastest. In Cassandra hints are kept for max_hint_window (3 hours by default); a node down longer needs a full repair. Since Cassandra 4, read repair happens only on reads above ONE that see a mismatch, as here.`
    });
    return { steps };
  },
  draw: csDraw
};
function csLsmView(t, o = {}) {
  const row = (r, where) => csChip(`${r.k}|${r.ts}`, [[r.k, 1], [r.tomb ? "tombstone" : r.v], ["t" + r.ts]], [r.tomb ? "dead" : "", o.hit && o.hit.k === r.k && o.hit.where === where ? "fresh" : (o.fresh || []).includes(r.ts) ? "fresh" : "", (o.gone || []).includes(r.ts) ? "dim" : ""].filter(Boolean).join(" "));
  const st = (where) => o.path ? o.path.find((x) => x.where === where) || {} : {};
  const tag = (where) => {
    const s = st(where);
    return s.hit ? "found" : s.skip === "bloom" ? "skip: filter" : s.skip === "range" ? "skip: range" : s.falsePositive ? "false maybe" : s.where ? "checked" : "";
  };
  const cls = (where) => {
    const s = st(where);
    return s.hit ? "cur" : s.skip ? "dim" : s.falsePositive ? "cs-fp" : s.where ? "cur" : "";
  };
  const bloom = (tb) => o.bloom ? `<div class="cs-bits">${tb.bloom.bits.map((b, i) => `<i class="${b ? "on" : ""}${o.probe && o.probe.includes(i) ? " p" : ""}"></i>`).join("")}</div>` : "";
  const log = o.log ? `<section class="mg-col cs-log" data-home="log"><header><b>commit log</b><small>${t.log.length} entries</small></header><div class="mg-col-b">${t.log.slice(-6).map((r) => mgChip({}, { k: "log|" + r.ts, text: csSp(r.k, 1) + csSp(r.tomb ? "delete" : r.v), cls: (o.fresh || []).includes(r.ts) ? "fresh" : "" })).join("") || '<p class="mg-none">empty</p>'}</div></section>` : "";
  const cols = [
    { id: "mem", title: "memtable (RAM)", cap: tag("memtable") || `${t.mem.size} of ${t.limit}`, cls: "cs-mem " + cls("memtable"), docs: [...t.mem.values()].sort((a, b) => a.k < b.k ? -1 : 1).map((r) => row(r, "memtable")), empty: "empty" },
    ...t.tables.map((tb) => ({ id: tb.id, title: tb.id, cap: tag(tb.id) || `${tb.rows.length} rows`, cls: cls(tb.id), docs: tb.rows.map((r) => row(r, tb.id)) }))
  ];
  const fl = mgFlow(cols, { cls: "dd-flow cs-lsm" });
  const bl = o.bloom ? `<div class="cs-blooms">${t.tables.map((tb) => `<div class="cs-bl ${cls(tb.id)}"><span>${tb.id} filter</span>${bloom(tb)}</div>`).join("")}</div>` : "";
  return { html: `<div class="cs-lsmw">${log ? `<div class="cs-logw">${log}</div>` : ""}${fl}${bl}</div>` };
}
NQ_SIMS["cass-write"] = {
  title: "The write path: commit log, memtable, SSTable",
  engine: "dist",
  controls: [{ k: "mem", type: "range", label: "Memtable holds (rows)", min: 2, max: 5, def: 3 }],
  run(p) {
    const t = new NqLsm({ memtable: +p.mem, bloomBits: 24, bloomK: 3 }), steps = [];
    const W = [["ana", "3 items"], ["ben", "1 item"], ["cy", "5 items"], ["ana", "4 items"], ["dee", "2 items"], ["eli", "1 item"], ["ben", "0 items"]];
    steps.push({ note: "A node stores rows in an LSM tree. Every write does two cheap things: append to the commit log on disk (for crash safety) and update the memtable in memory (sorted by key). Nothing on disk is rewritten.", view: csLsmView(t, { log: true }) });
    W.forEach(([k, v], wi) => {
      const before = t.mem.size, ts = t.ts + 1, o = t.put(k, v);
      steps.push({
        note: o.flushed ? `Write ${k} = ${v}. The memtable is now full (${t.limit} rows), so it is flushed: written out once, in key order, as a new immutable file ${o.flushed.id}. The commit log is cleared.` : `Write ${k} = ${v}: appended to the commit log and put in the memtable${t.mem.get(k) && before === t.mem.size ? `, replacing the older value of ${k} in memory` : ""}. The client gets its acknowledgement.`,
        view: csLsmView(t, { log: true, fresh: [ts] }),
        kind: o.flushed ? "ok" : "",
        log: [[`UPDATE carts SET items = '${v}' WHERE user = '${k}';`, ""]],
        metrics: [["Memtable", `${t.mem.size} of ${t.limit}`], ["SSTables on disk", t.tables.length], ["Disk writes so far", `${wi + 1} log appends, ${t.n} flush${t.n === 1 ? "" : "es"}`]]
      });
    });
    const dup = t.tables.flatMap((tb) => tb.rows.map((r) => r.k)).concat([...t.mem.keys()]);
    const twice = [...new Set(dup.filter((k, i) => dup.indexOf(k) !== i))];
    steps.push({
      note: `Writes never look for the old value, which is why Cassandra writes are fast. The price: ${twice.length ? `${twice.join(" and ")} now exist${twice.length > 1 ? "" : "s"} in more than one place, and` : ""} a read may have to look in the memtable and several SSTables. The timestamps (t1, t2…) decide which version wins.`,
      view: csLsmView(t, { log: true }),
      deep: "Rows are drawn per key for clarity; real SSTables hold partitions with their rows, plus an index, a summary, a Bloom filter and statistics. The memtable flushes on size or when the commit log grows too big."
    });
    return { steps };
  },
  draw: csDraw
};
NQ_SIMS["cass-read"] = {
  title: "The read path and Bloom filters",
  engine: "dist",
  controls: [{ k: "key", type: "seg", label: "Read", opts: [["ana", "ana (old row)"], ["gus", "gus (newest table)"], ["eve", "eve (missing)"], ["jay", "jay (missing)"]], def: "ana" }, { k: "bits", type: "seg", label: "Bloom filter size", opts: [["32", "32 bits"], ["8", "8 bits"], ["1", "no filter"]], def: "32" }],
  run(p) {
    const t = new NqLsm({ memtable: 3, bloomBits: +p.bits, bloomK: p.bits === "1" ? 1 : 3 }), steps = [];
    [["ana", "v1"], ["cy", "v1"], ["fay", "v1"], ["ben", "v1"], ["dee", "v1"], ["gus", "v1"], ["eli", "v1"], ["ivy", "v1"], ["kim", "v1"], ["amy", "v1"], ["bob", "v1"], ["gus", "v2"], ["lee", "v1"]].forEach(([k, v]) => t.put(k, v));
    const bl = p.bits !== "1";
    steps.push({ note: `This node has a memtable and ${t.tables.length} SSTables. ${bl ? `Each SSTable has a Bloom filter of ${p.bits} bits: a few bits per key it holds are set.` : "No Bloom filters: the only shortcut left is each table's first and last key."}`, view: csLsmView(t, { bloom: bl }) });
    const r = t.get(p.key);
    const shown = [];
    r.path.forEach((s) => {
      shown.push(s);
      const tb = t.tables.find((x) => x.id === s.where);
      const note = s.where === "memtable" ? s.hit ? `Check the memtable first: ${p.key} is there.` : `Check the memtable (in memory): no ${p.key}.` : s.hit ? `${s.where}: ${bl ? 'its filter says "maybe", and' : "no filter to ask;"} the index finds ${p.key}. One disk read.` : s.skip === "range" ? `${s.where} holds keys ${tb.min} to ${tb.max}; ${p.key} is outside that range, so it is skipped without touching disk.` : s.skip === "bloom" ? `${s.where}: ${p.key}'s ${t.bloomK} bit positions (${tb.bloom.pos(p.key).join(", ")}) aren't all set, so the filter says "definitely not here". Skipped, no disk read.` : `${s.where}: ${bl ? `every one of ${p.key}'s bits is set by other keys, so the filter says "maybe". A false positive:` : "no filter, and the key is within the table's range, so"} the node reads from disk and finds nothing.`;
      steps.push({ note, view: csLsmView(t, { path: shown.slice(), bloom: bl, probe: tb && bl ? tb.bloom.pos(p.key) : [], hit: s.hit ? { k: p.key, where: s.where } : null }), kind: s.hit ? "ok" : s.falsePositive ? "stale" : "" });
    });
    const disk = r.path.filter((s) => s.hit && s.where !== "memtable" || s.falsePositive).length, skipped = r.path.filter((s) => s.skip).length;
    steps.push({
      note: `${r.found ? `Found ${p.key} = ${r.v}.` : `${p.key} isn't stored on this node.`} Disk reads: ${disk}; SSTables skipped for free: ${skipped} of ${t.tables.length}. ${bl ? p.bits === "8" ? "A small filter has more bits set, so more false positives. Try 32 bits." : "A bigger filter means fewer false positives for a little memory." : "Without filters every table whose key range covers the key costs a disk read."}`,
      view: csLsmView(t, { path: r.path, bloom: bl, hit: r.found ? { k: p.key, where: r.path[r.path.length - 1].where } : null }),
      kind: disk > 1 ? "stale" : "ok",
      log: [[`SELECT * FROM carts WHERE user = '${p.key}';`, r.found ? `${p.key} | ${r.v}` : "(0 rows)"]],
      metrics: [["Disk reads", disk, disk > 1 ? "bad" : "ok"], ["Tables skipped", `${skipped} of ${t.tables.length}`], ["False positives", r.path.filter((s) => s.falsePositive).length]],
      deep: `The filters are real Bloom filters over these keys (${p.bits} bits, ${t.bloomK} hash function${t.bloomK > 1 ? "s" : ""}, double hashing). Cassandra sizes them per table by bloom_filter_fp_chance (0.01 by default for most compaction strategies).`
    });
    return { steps };
  },
  draw: csDraw
};
NQ_SIMS["cass-tombstone"] = {
  title: "Deletes are writes: tombstones",
  engine: "dist",
  controls: [{ k: "grace", type: "seg", label: "At compaction time, gc_grace_seconds has", opts: [["passed", "passed"], ["not", "not passed yet"]], def: "not" }],
  run(p) {
    const t = new NqLsm({ memtable: 3, gcGrace: p.grace === "passed" ? 0 : 1e9 }), steps = [];
    [["ana", "3 items"], ["ben", "1 item"], ["cy", "5 items"]].forEach(([k, v]) => t.put(k, v));
    steps.push({ note: "Three carts were flushed to sst-1 on disk. SSTables are immutable: nothing in them can be changed or removed in place.", view: csLsmView(t) });
    t.put("dee", "2 items");
    const ts = t.ts + 1;
    t.del("ben");
    steps.push({ note: `DELETE ben's cart. Cassandra can't erase the row in sst-1, so it writes a new row: a tombstone, a marker that says "ben was deleted at t5".`, view: csLsmView(t, { fresh: [ts] }), log: [["DELETE FROM carts WHERE user = 'ben';", ""]] });
    const r = t.get("ben");
    steps.push({ note: 'Read ben: the memtable has the tombstone, which is newer than the row in sst-1, so the answer is "no row". The old data is still on disk, hidden.', view: csLsmView(t, { path: r.path, hit: { k: "ben", where: "memtable" } }), kind: "ok", log: [["SELECT * FROM carts WHERE user = 'ben';", "(0 rows)"]] });
    t.put("eli", "1 item");
    steps.push({ note: "The memtable fills and is flushed as sst-2, tombstone included. Now ben has two rows on disk: the old cart and the tombstone that hides it.", view: csLsmView(t), metrics: [["Rows on disk", t.tables.reduce((s, x) => s + x.rows.length, 0)], ["Live carts", 4]] });
    const c = t.compact();
    steps.push({
      note: p.grace === "passed" ? `Compaction merges sst-1 and sst-2. gc_grace_seconds has passed, so the tombstone and the row it hid are both dropped: ben's data is finally gone from disk.` : `Compaction merges sst-1 and sst-2. The old cart is dropped (the tombstone shadows it), but gc_grace_seconds (10 days by default) hasn't passed, so the tombstone itself is kept.`,
      view: csLsmView(t),
      kind: "ok",
      metrics: [["Rows read", c.read], ["Rows written", c.wrote], ["Dropped", c.dropped], ["Tombstones left", t.tables[0].rows.filter((x) => x.tomb).length]]
    });
    steps.push({
      note: p.grace === "passed" ? "Danger if a replica missed the delete (it was down) and no repair ran within gc_grace_seconds: that replica still has ben's cart, the others have nothing to hide it with, and repair copies the deleted cart back. Run repair more often than gc_grace_seconds." : "Why keep it? A replica that was down during the delete still has ben's cart. Until repair runs, the tombstone is what tells the cluster that cart is deleted; drop it too early and the cart comes back.",
      view: csLsmView(t),
      deep: "Many tombstones in one partition (for example a queue where you delete what you read) slow reads, since each read must skip them. Cassandra warns at 1,000 tombstones read by one query and aborts it at 100,000 by default."
    });
    return { steps };
  },
  draw: csDraw
};
NQ_SIMS["cass-compact"] = {
  title: "Compaction",
  engine: "dist",
  controls: [{ k: "rounds", type: "range", label: "Update rounds before compaction", min: 2, max: 5, def: 4 }],
  run(p) {
    const t = new NqLsm({ memtable: 3, bloomBits: 64 }), steps = [], users = ["ana", "ben", "cy", "dee", "eli", "fay"];
    steps.push({ note: "Six users update their carts all day, two at a time. Every flush adds another SSTable; old versions pile up on disk.", view: csLsmView(t) });
    for (let i = 0; i < +p.rounds; i++) {
      [users[2 * i % 6], users[(2 * i + 1) % 6]].forEach((u) => t.put(u, `${i + 1} items`));
      if (t.mem.size) t.flush();
      steps.push({ note: `Round ${i + 1}: two carts change, flushed as ${t.tables[0].id}.`, view: csLsmView(t, { fresh: t.tables[0].rows.map((r) => r.ts) }), metrics: [["SSTables", t.tables.length], ["Rows on disk", t.tables.reduce((s, x) => s + x.rows.length, 0)], ["Live rows", users.filter((u) => t.get(u).found).length]] });
    }
    const who = users.slice().sort((a, b) => t.get(b).path.length - t.get(a).path.length)[0], r1 = t.get(who), d1 = r1.path.filter((s) => s.hit || s.falsePositive).length;
    steps.push({ note: `Read ${who}: the newest version is in ${r1.path[r1.path.length - 1].where}, so the read checks ${r1.path.length - 1} SSTables, newest first, before it finds it. Every extra table is one more place to look.`, view: csLsmView(t, { path: r1.path, hit: { k: who, where: r1.path[r1.path.length - 1].where } }), metrics: [["Tables checked", r1.path.length - 1], ["Disk reads", d1]] });
    const disk0 = t.tables.reduce((s, x) => s + x.rows.length, 0), c = t.compact();
    steps.push({ note: `Compaction reads ${c.from.length === 2 ? "both" : "all " + c.from.length} SSTables, keeps only the newest version of each key, and writes one new table. The old files are deleted.`, view: csLsmView(t, { fresh: t.tables[0].rows.map((r) => r.ts) }), kind: "ok", metrics: [["Rows read", c.read], ["Rows written", c.wrote], ["Old versions dropped", c.dropped, "ok"], ["Rows on disk", `${disk0} → ${c.wrote}`]] });
    const r2 = t.get(who);
    steps.push({
      note: `Read ${who} again: one table, one lookup. Compaction trades background disk work now for cheaper reads and less space later.`,
      view: csLsmView(t, { path: r2.path, hit: { k: who, where: r2.path[r2.path.length - 1].where } }),
      kind: "ok",
      metrics: [["Tables checked", r2.path.length - 1, "ok"]],
      deep: "This merges every table at once, which is the idea behind size-tiered compaction (STCS). Leveled (LCS) keeps tables in levels with no overlap, so a read touches about one table per level; time-window (TWCS) suits time series. Cassandra 5 adds unified compaction (UCS)."
    });
    return { steps };
  },
  draw: csDraw
};
NQ_SIMS["cass-buckets"] = {
  title: "Keep partitions bounded: time buckets",
  engine: "calc",
  controls: [{ k: "bucket", type: "seg", label: "Partition key", opts: [["none", "(sensor)"], ["month", "(sensor, month)"], ["day", "(sensor, day)"]], def: "none" }, { k: "rate", type: "range", label: "Readings per minute", min: 1, max: 60, def: 10 }],
  run(p) {
    const rate = +p.rate, ROW = 60, MB = 1024 * 1024, LIM = 100 * MB, steps = [];
    const span = { none: Infinity, month: 30 * 1440, day: 1440 }[p.bucket];
    const at = [["1 day", 1440], ["1 week", 7 * 1440], ["1 month", 30 * 1440], ["1 year", 365 * 1440]];
    const bars = (mins) => {
      const per = Math.min(mins, span), n = Math.ceil(mins / span) || 1;
      const rows = per * rate, bytes = rows * ROW;
      return { rows, bytes, n, html: `<div class="cs-parts">${Array.from({ length: Math.min(n, 12) }, (_, i) => {
        const full = i < n - 1 || mins % span === 0 || span === Infinity ? rows : mins % span * rate;
        const w = Math.min(100, 100 * full * ROW / LIM);
        return `<div class="cs-pb" data-k="pb${i}"><span>${p.bucket === "none" ? "sensor s1" : `s1 · ${p.bucket} ${i + 1}`}</span><i class="dd-bar"><em class="${full * ROW > LIM ? "bad" : ""}" style="width:${w.toFixed(1)}%"></em></i><small>${nqFmt(full)} rows · ${(full * ROW / MB).toFixed(1)} MB</small></div>`;
      }).join("")}${n > 12 ? `<p class="mg-none">… ${n - 12} more partitions like these</p>` : ""}<p class="cs-lim">bar = partition size against the 100 MB guideline</p></div>` };
    };
    steps.push({ note: `A sensor sends ${rate} reading${rate > 1 ? "s" : ""} a minute into readings, PRIMARY KEY (${p.bucket === "none" ? "(sensor)" : `(sensor, ${p.bucket})`}, ts). Each row takes about ${ROW} bytes on disk (an assumption).`, view: bars(0) });
    at.forEach(([lab, m]) => {
      const b = bars(m), big = b.bytes > LIM;
      steps.push({
        note: `After ${lab}: ${b.n} partition${b.n > 1 ? "s" : ""} for this sensor; the ${p.bucket === "none" ? "only" : "largest"} one holds ${nqFmt(b.rows)} rows, about ${(b.bytes / MB).toFixed(1)} MB.${big ? " That is past the usual guideline: one node must hold it all, and repairs and compaction handle it as one huge unit." : ""}`,
        view: b,
        kind: big ? "fail" : "",
        metrics: [["Rows in largest partition", nqFmt(b.rows)], ["Size of largest partition", (b.bytes / MB).toFixed(1) + " MB", big ? "bad" : "ok"], ["Partitions for this sensor", b.n]]
      });
    });
    const end = bars(365 * 1440), over = end.bytes > LIM;
    steps.push({
      note: p.bucket === "none" ? "With the sensor alone as key, the partition grows forever. Add a time bucket to the partition key so each one closes and stays small." : over ? `Bounded, but too big: at ${rate} readings a minute each ${p.bucket} still reaches ${(end.bytes / MB).toFixed(1)} MB. Pick a smaller bucket${p.bucket === "month" ? ", such as a day" : ", such as an hour"}.` : `Each ${p.bucket}'s readings get a partition of their own, so size stays bounded however long the sensor runs. The price: a query spanning several ${p.bucket}s reads several partitions, one per bucket.`,
      view: end,
      kind: p.bucket === "none" || over ? "fail" : "ok",
      deep: `Assumptions: ${ROW} bytes a row after compression. Common guidance is to keep partitions under about 100 MB and well under 100,000 rows; pick the bucket from the write rate so a bucket fills to well below that.`
    });
    return { steps };
  },
  draw: csDraw
};

// src/js/41-nosql-6-vector.js
var VX_W = 600;
var VX_H = 360;
var vxX = (x) => 22 + x * 556;
var vxY = (y) => 338 - y * 316;
var vxF = (n) => n.toFixed(1);
function vxPlane(o = {}) {
  const pts = (o.pts || []).map((p) => `<circle class="vx-p${p.c != null ? " k" + p.c % 8 : ""}${p.cls ? " " + p.cls : ""}" cx="${vxF(vxX(p.v[0]))}" cy="${vxF(vxY(p.v[1]))}" r="${p.r || 3.2}"/>`).join("");
  const links = (o.links || []).map(([a, b, c]) => `<line class="vx-l${c ? " " + c : ""}" x1="${vxF(vxX(a[0]))}" y1="${vxF(vxY(a[1]))}" x2="${vxF(vxX(b[0]))}" y2="${vxF(vxY(b[1]))}"/>`).join("");
  const path = o.path && o.path.length > 1 ? `<polyline class="vx-path" points="${o.path.map((v) => vxF(vxX(v[0])) + "," + vxF(vxY(v[1]))).join(" ")}"/>` : "";
  const ring = (o.ring || []).map((v) => `<circle class="vx-ring" cx="${vxF(vxX(v[0]))}" cy="${vxF(vxY(v[1]))}" r="7"/>`).join("");
  const cent = (o.cent || []).map((c) => `<g class="vx-cent${c.cls ? " " + c.cls : ""}"><rect x="${vxF(vxX(c.v[0]) - 6)}" y="${vxF(vxY(c.v[1]) - 6)}" width="12" height="12" rx="2"/>${c.t ? `<text x="${vxF(vxX(c.v[0]) + 9)}" y="${vxF(vxY(c.v[1]) - 8)}">${nqEsc(c.t)}</text>` : ""}</g>`).join("");
  const labels = (o.labels || []).map((l) => `<text class="vx-t${l.cls ? " " + l.cls : ""}" x="${vxF(vxX(l.v[0]) + 7)}" y="${vxF(vxY(l.v[1]) + 4)}">${nqEsc(l.t)}</text>`).join("");
  const q = o.q ? `<g class="vx-q"><circle cx="${vxF(vxX(o.q[0]))}" cy="${vxF(vxY(o.q[1]))}" r="7"/><text x="${vxF(vxX(o.q[0]) + 10)}" y="${vxF(vxY(o.q[1]) - 9)}">query</text></g>` : "";
  return `<figure class="vx-fig${o.cls ? " " + o.cls : ""}">${o.title ? `<figcaption>${o.title}</figcaption>` : ""}<svg class="vx-pl" viewBox="0 0 ${VX_W} ${VX_H}" role="img" aria-label="${nqEsc(o.aria || "Points on a plane")}"><rect class="vx-bg" x="1" y="1" width="${VX_W - 2}" height="${VX_H - 2}" rx="10"/>${links}${path}${pts}${ring}${cent}${labels}${q}</svg></figure>`;
}
var vxDraw = (v) => v.html;
function vxCloud(n, seed, c) {
  const P = nqCloud(n, 2, seed, c), lo = [0, 1].map((d) => Math.min(...P.map((p) => p.v[d]))), hi = [0, 1].map((d) => Math.max(...P.map((p) => p.v[d])));
  P.forEach((p) => p.v = p.v.map((x, d) => 0.03 + 0.94 * (x - lo[d]) / (hi[d] - lo[d] || 1)));
  return P;
}
var vxPct = (x) => (100 * x).toFixed(0) + "%";
var VX_DOCS = { "match report (short)": [1.2, 0.15], "match report (long)": [3.6, 0.5], "recipe blog": [0.3, 3.1], "food-at-the-stadium piece": [2.1, 2], "quick tip: pasta": [0.15, 0.9], "cricket diary": [2.6, 0.1] };
var VX_Q = { sport: [1, 0.1], cooking: [0.1, 1], both: [1, 1] };
NQ_SIMS["vec-distance"] = {
  title: 'Three ways to measure "close"',
  engine: "vector",
  controls: [{ k: "q", type: "seg", label: "Query is about", opts: [["sport", "sport"], ["cooking", "cooking"], ["both", "sport and food"]], def: "sport" }, { k: "metric", type: "seg", label: "Rank by", opts: [["euclidean", "Euclidean"], ["cosine", "cosine"], ["dot", "dot product"]], def: "euclidean" }],
  run(p) {
    const q = VX_Q[p.q], docs = Object.entries(VX_DOCS).map(([n, v], i) => ({ i, n, v })), steps = [], M = 4;
    const sc = { euclidean: (d) => nqEuc(d.v, q), cosine: (d) => nqCos(d.v, q), dot: (d) => nqDot(d.v, q) };
    const order = (m) => docs.slice().sort((a, b) => m === "euclidean" ? sc[m](a) - sc[m](b) : sc[m](b) - sc[m](a));
    const draw = (o = {}) => {
      const S = (x) => 22 + x * (556 / M), T = (y) => 338 - y * (316 / M);
      const arrow = (v, cls, t) => `<g class="vx-arw ${cls}"><line x1="${S(0)}" y1="${T(0)}" x2="${vxF(S(v[0]))}" y2="${vxF(T(v[1]))}"/><circle cx="${vxF(S(v[0]))}" cy="${vxF(T(v[1]))}" r="4"/><text x="${vxF(S(v[0]) + (S(v[0]) > 430 ? -4 : 7))}" y="${vxF(T(v[1]) - (cls === "q" ? -16 : 7))}" text-anchor="${S(v[0]) > 430 ? "end" : "start"}">${nqEsc(t)}</text></g>`;
      const rank = o.rank ? `<ol class="vx-rank">${o.rank.map((d, i) => `<li class="${i === 0 ? "top" : ""}" data-k="r-${d.i}"><b>${i + 1}</b><span>${nqEsc(d.n)}</span><em>${sc[o.m](d).toFixed(2)}</em></li>`).join("")}</ol>` : "";
      return { html: `<div class="vx-split"><figure class="vx-fig"><svg class="vx-pl" viewBox="0 0 ${VX_W} ${VX_H}" role="img" aria-label="Text vectors as arrows"><rect class="vx-bg" x="1" y="1" width="${VX_W - 2}" height="${VX_H - 2}" rx="10"/><text class="vx-ax" x="${VX_W - 30}" y="${VX_H - 8}" text-anchor="end">sport →</text><text class="vx-ax" x="30" y="20">↑ cooking</text>${docs.map((d) => arrow(d.v, o.top && o.top === d.i ? "top" : "", d.n)).join("")}${arrow(q, "q", "query")}</svg></figure>${rank}</div>` };
    };
    steps.push({ note: "Six texts as vectors built by hand: how much each is about sport (right) and about cooking (up). Longer texts have longer arrows, because they say more of the same thing.", view: draw() });
    steps.push({ note: `The query is about ${p.q === "both" ? "sport and food equally" : p.q}: a short arrow pointing ${p.q === "sport" ? "right" : p.q === "cooking" ? "up" : "diagonally"}.`, view: draw(), metrics: [["Query vector", `[${q.join(", ")}]`]] });
    const names = { euclidean: "Euclidean distance (straight line, smaller is closer)", cosine: "cosine similarity (angle only, 1 = same direction)", dot: "dot product (direction × length, bigger is closer)" };
    const r = order(p.metric);
    steps.push({ note: `Rank every text by ${names[p.metric]}. Winner: ${r[0].n}.`, view: draw({ rank: r, m: p.metric, top: r[0].i }), metrics: r.slice(0, 3).map((d) => [d.n, sc[p.metric](d).toFixed(3)]) });
    const w = { euclidean: order("euclidean")[0].n, cosine: order("cosine")[0].n, dot: order("dot")[0].n };
    steps.push({
      note: `Same vectors, ranked three ways: Euclidean picks ${w.euclidean}, cosine picks ${w.cosine}, dot product picks ${w.dot}. Euclidean prefers texts of similar length, cosine ignores length, dot product favours long texts.`,
      view: draw({ rank: r, m: p.metric, top: r[0].i }),
      metrics: [["Euclidean", w.euclidean], ["Cosine", w.cosine], ["Dot product", w.dot]],
      deep: "Use the metric the embedding model was trained for. Many models output vectors of length 1; then cosine, dot product and Euclidean give the same ranking, and dot product is the cheapest to compute."
    });
    return { steps };
  },
  draw: vxDraw
};
NQ_SIMS["vec-knn"] = {
  title: "Exact search compares with every vector",
  engine: "vector",
  controls: [{ k: "n", type: "seg", label: "Vectors stored", opts: [["300", "300"], ["1000", "1,000"], ["3000", "3,000"]], def: "1000" }, { k: "k", type: "range", label: "k (results)", min: 1, max: 10, def: 5 }],
  run(p) {
    const n = +p.n, k = p.k, pts = vxCloud(n, 9, 6), q = [0.52, 0.47], steps = [];
    const dot = (best, upto, cls) => pts.map((x, i) => ({ v: x.v, c: x.c, cls: best.has(i) ? "top" : i < upto ? "seen" : "dim" }));
    steps.push({ note: `${n.toLocaleString("en-US")} stored vectors (a seeded 2-D cloud, so you can see them) and one query. Exact search measures the distance to every one and keeps the ${k} smallest.`, view: { html: vxPlane({ pts: dot(/* @__PURE__ */ new Set(), 0), q }) } });
    [0.25, 0.5, 0.75, 1].forEach((fr) => {
      const upto = Math.round(n * fr), r = nqKnn(pts.slice(0, upto), q, k);
      steps.push({
        note: fr < 1 ? `${upto.toLocaleString("en-US")} compared so far. The best ${k} so far are ringed; they can still be beaten by vectors not yet checked.` : `All ${n.toLocaleString("en-US")} compared. ${k === 1 ? "This one is" : `These ${k} are`} guaranteed to be the true nearest: recall is 100% by definition.`,
        view: { html: vxPlane({ pts: dot(new Set(r.hits.map((h) => h.i)), upto), q, ring: r.hits.map((h) => pts[h.i].v) }) },
        kind: fr === 1 ? "ok" : "",
        metrics: [["Distances computed", upto.toLocaleString("en-US")], ["Nearest distance", r.hits[0].d.toFixed(4)]]
      });
    });
    const dims = 768, N = 1e6;
    steps.push({
      note: `The cost grows with every vector stored. With 1 million vectors of ${dims} numbers, one query is ${(N * dims / 1e6).toLocaleString("en-US")} million multiply-adds. That is why vector databases build approximate indexes.`,
      view: steps[steps.length - 1].view,
      metrics: [["Here", `${n.toLocaleString("en-US")} distances of 2 numbers`], ["1M × 768 dims", `${(N * dims / 1e9).toFixed(2)} billion multiply-adds per query`, "bad"]],
      deep: "Exact (flat) search is still the right choice for small collections, for measuring recall, and inside one filtered partition. pgvector, FAISS and most vector databases offer it."
    });
    return { steps };
  },
  draw: vxDraw
};
NQ_SIMS["vec-hnsw-build"] = {
  title: "HNSW: a graph with express lanes",
  engine: "vector",
  controls: [{ k: "M", type: "seg", label: "M (links per point)", opts: [["2", "2"], ["4", "4"], ["8", "8"]], def: "4" }],
  run(p) {
    const M = +p.M, pts = vxCloud(60, 31, 4), H = new NqHnsw({ M, efC: 24, seed: 5 }), steps = [];
    const view = (upto, o = {}) => {
      const nodes = H.nodes.slice(0, upto), L = o.layer || 0, links = [];
      nodes.forEach((nd) => (nd.links[L] || []).forEach((j) => {
        if (j < upto && j > nd.id) links.push([nd.v, H.nodes[j].v, o.fresh === nd.id || o.fresh === j ? "new" : ""]);
      }));
      return vxPlane({ pts: nodes.map((nd) => ({ v: nd.v, c: nd.L, r: (o.layer != null ? 6 : 3) + nd.L * 1.6, cls: nd.L >= L ? o.fresh === nd.id ? "top" : "" : "dim" })), links: links.filter((l) => !o.layer || true), title: o.title, ring: o.fresh != null && o.fresh < upto ? [H.nodes[o.fresh].v] : [] });
    };
    const marks = [1, 2, 6, 15, 30, 60];
    let at = 0;
    marks.forEach((m) => {
      while (at < m) {
        H.add(pts[at].v);
        at++;
      }
      const nd = H.nodes[m - 1];
      steps.push({
        note: m === 1 ? `The first point is the entry. Each point draws a random top layer: most stay on layer 0, a few reach layer 1, fewer layer 2 (bigger dots are higher).` : `${m} points in. Point ${m - 1} (layer ${nd.L}) searches the graph for its nearest points and links to up to ${M} of them on each of its layers.`,
        view: { html: view(m, { fresh: m - 1 }) },
        metrics: [["Points", m], ["Top layer", H.top], ["Links of the new point (layer 0)", nd.links[0].length]]
      });
    });
    const per = (l) => H.nodes.filter((nd) => nd.L >= l).length;
    const layers = H.top > 2 ? [H.top, 1, 0] : Array.from({ length: H.top + 1 }, (_, l) => H.top - l);
    steps.push({
      note: `The finished index, layer by layer${H.top > 2 ? ` (the top layer, layer 1 and layer 0 of ${H.top + 1})` : ""}. Upper layers have few points and long links (express lanes); layer 0 has every point and short links to its true neighbours.`,
      view: { html: `<div class="vx-row">${layers.map((l) => view(60, { layer: l, title: `layer ${l}: ${per(l)} point${per(l) === 1 ? "" : "s"}` })).join("")}</div>` },
      metrics: layers.map((l) => [`Layer ${l}`, `${per(l)} points`]),
      deep: `Each point's top layer is floor(−ln(random) × mL) with mL = 1/ln(M) = ${(1 / Math.log(M)).toFixed(2)}, as in Malkov and Yashunin's paper. Layer 0 allows 2M = ${2 * M} links per point.`
    });
    const avg = (H.nodes.reduce((s, nd) => s + nd.links[0].length, 0) / H.nodes.length).toFixed(1);
    steps.push({ note: `M = ${M}: on average ${avg} links per point on layer 0. ${M === 2 ? "Too few links and the graph can split into islands a search can't cross." : M === 8 ? "More links mean better recall but more memory and slower inserts." : "A middle setting: real systems often use M = 16 for hundreds of dimensions."}`, view: { html: view(60) }, metrics: [["Average links (layer 0)", avg], ["Memory for links", `${H.nodes.reduce((s, nd) => s + nd.links.reduce((t, l) => t + l.length, 0), 0)} ids`]] });
    return { steps };
  },
  draw: vxDraw
};
NQ_SIMS["vec-hnsw-search"] = {
  title: "HNSW search: zoom in layer by layer",
  engine: "vector",
  controls: [{ k: "ef", type: "seg", label: "ef_search (candidates kept)", opts: [["10", "10"], ["40", "40"], ["120", "120"]], def: "40" }, { k: "q", type: "seg", label: "Query", opts: [["a", "in a cluster"], ["b", "between clusters"]], def: "a" }],
  run(p) {
    const pts = vxCloud(500, 9, 6), H = new NqHnsw({ M: 6, efC: 32, seed: 4 });
    pts.forEach((x) => H.add(x.v));
    const q = p.q === "a" ? pts[37].v.map((x) => x + 0.012) : [0.45, 0.6], k = 10, ef = +p.ef, steps = [];
    const r = H.search(q, k, ef), ex = nqKnn(pts, q, k), rec = nqRecall(ex.hits, r.hits);
    const byL = (l) => r.trace.filter((t) => t.layer === l).map((t) => t.at);
    const view = (l, o = {}) => {
      const vis = byL(l), seen = new Set(vis);
      const links = [];
      if (!o.res) vis.forEach((i) => (H.nodes[i].links[l] || []).forEach((j) => links.push([H.nodes[i].v, H.nodes[j].v, seen.has(j) ? "on" : ""])));
      return vxPlane({ pts: H.nodes.map((nd) => ({ v: nd.v, r: nd.L >= l ? 2.6 + l * 1.4 : 1.6, cls: o.res && o.res.has(nd.id) ? "top" : seen.has(nd.id) ? "seen" : nd.L >= l ? "" : "dim" })), links, q, path: o.path ? vis.map((i) => H.nodes[i].v) : null, ring: o.miss ? o.miss.map((i) => pts[i].v) : [], title: o.title });
    };
    steps.push({ note: `500 points in an HNSW index (M = 6, top layer ${H.top}). The search starts at the single entry point on the top layer.`, view: { html: view(H.top, { title: `layer ${H.top}` }) } });
    for (let l = H.top; l > 0; l--) {
      const v = byL(l);
      steps.push({ note: `Layer ${l}: from the entry, hop to whichever linked point is closer to the query, until no link gets closer. ${v.length} point${v.length === 1 ? "" : "s"} expanded; the last one is the way down.`, view: { html: view(l, { path: true, title: `layer ${l}` }) }, metrics: [["Points expanded here", v.length]] });
    }
    const v0 = byL(0);
    steps.push({ note: `Layer 0 has every point. Keeping the ${ef} best candidates, the search explores the neighbourhood: ${v0.length} points expanded, ${r.comps} distances computed in all.`, view: { html: view(0, { title: "layer 0" }) }, metrics: [["Distances computed", `${r.comps} of 500`], ["ef_search", ef]] });
    const miss = ex.hits.filter((h) => !r.hits.some((x) => x.i === h.i)).map((h) => h.i);
    steps.push({
      note: `Result: the ${k} best found (green). Exact search agrees on ${Math.round(rec * k)} of ${k}: recall ${vxPct(rec)}.${miss.length ? ` Ringed: the ${miss.length} true neighbour${miss.length > 1 ? "s" : ""} it missed. Raise ef_search to look wider.` : ""}`,
      view: { html: view(0, { res: new Set(r.hits.map((h) => h.i)), miss, title: "layer 0" }) },
      kind: rec === 1 ? "ok" : "stale",
      metrics: [["Recall@10", vxPct(rec), rec === 1 ? "ok" : "bad"], ["Distances computed", `${r.comps} (exact: 500)`], ["Work saved", vxPct(1 - r.comps / 500)]],
      deep: "This is a real HNSW (Malkov and Yashunin) on these points. Recall is checked against an exact scan of all 500. Products such as pgvector, Qdrant, Weaviate, Milvus and OpenSearch expose the same knobs: M, ef_construction and ef_search."
    });
    return { steps };
  },
  draw: vxDraw
};
NQ_SIMS["vec-ivf"] = {
  title: "IVF: search only the nearest clusters",
  engine: "vector",
  controls: [{ k: "nlist", type: "seg", label: "nlist (clusters)", opts: [["4", "4"], ["8", "8"], ["16", "16"]], def: "8" }, { k: "nprobe", type: "range", label: "nprobe (clusters searched)", min: 1, max: 4, def: 1 }],
  run(p) {
    const pts = vxCloud(400, 17, 6), nl = +p.nlist, np2 = Math.min(p.nprobe, nl), steps = [], q = [0.46, 0.42], k = 10;
    const km = nqKmeans(pts, nl, 5), ivf = nqIvf(pts, nl, 5);
    const pv = (assign, o = {}) => pts.map((x, i) => ({ v: x.v, c: assign[i] < 0 ? null : assign[i], cls: o.res && o.res.has(i) ? "top" : o.on && !o.on.has(assign[i]) ? "dim" : "" }));
    steps.push({ note: `400 vectors. IVF first groups them with k-means into nlist = ${nl} clusters, each with a centre (square).`, view: { html: vxPlane({ pts: pts.map((x) => ({ v: x.v })) }) } });
    const shown = km.steps.length <= 4 ? km.steps : [km.steps[0], km.steps[1], km.steps[Math.floor(km.steps.length / 2)], km.steps[km.steps.length - 1]];
    shown.forEach((s, i) => steps.push({
      note: i === 0 ? "k-means round 1: every vector joins its nearest centre, then each centre moves to the middle of its members." : `Round ${km.steps.indexOf(s) + 1}: ${s.moved} vector${s.moved === 1 ? "" : "s"} changed cluster.${s.moved === 0 ? " Nothing moved: the clusters are final." : ""}`,
      view: { html: vxPlane({ pts: pv(s.assign), cent: s.cent.map((c, j) => ({ v: c, cls: "k" + j % 8 })) }) },
      metrics: [["Round", km.steps.indexOf(s) + 1], ["Vectors that moved", s.moved]]
    }));
    const order = ivf.cent.map((c, j) => ({ j, d: nqEuc(q, c) })).sort((a, b) => a.d - b.d), probe = new Set(order.slice(0, np2).map((o) => o.j));
    steps.push({ note: `A query arrives. Step 1: compare it with the ${nl} centres only. The nearest ${np2} (nprobe) are chosen.`, view: { html: vxPlane({ pts: pv(km.assign, { on: probe }), q, cent: ivf.cent.map((c, j) => ({ v: c, cls: "k" + j % 8 + (probe.has(j) ? " on" : " off"), t: probe.has(j) ? `#${order.findIndex((o) => o.j === j) + 1}` : "" })) }) }, metrics: [["Distances so far", nl]] });
    const r = ivf.search(q, k, np2), ex = nqKnn(pts, q, k), rec = nqRecall(ex.hits, r.hits), miss = ex.hits.filter((h) => !r.hits.some((x) => x.i === h.i)).map((h) => pts[h.i].v);
    steps.push({
      note: `Step 2: scan only the vectors in ${np2 === 1 ? "that cluster" : `those ${np2} clusters`}: ${r.comps - nl} of 400. Recall ${vxPct(rec)}.${miss.length ? ` Ringed: true neighbours sitting just over a cluster border, in a list that wasn't searched. Raise nprobe.` : ""}`,
      view: { html: vxPlane({ pts: pv(km.assign, { on: probe, res: new Set(r.hits.map((h) => h.i)) }), q, ring: miss, cent: ivf.cent.map((c, j) => ({ v: c, cls: "k" + j % 8 + (probe.has(j) ? " on" : " off") })) }) },
      kind: rec === 1 ? "ok" : "stale",
      metrics: [["Recall@10", vxPct(rec), rec === 1 ? "ok" : "bad"], ["Distances computed", `${r.comps} of 400`], ["Lists searched", `${np2} of ${nl}`]],
      deep: "IVF is used by FAISS (IndexIVFFlat) and pgvector (ivfflat, where nprobe is ivfflat.probes). Its lists are built from the data at index time, so a big change in the data calls for a rebuild."
    });
    return { steps };
  },
  draw: vxDraw
};
NQ_SIMS["vec-tradeoff"] = {
  title: "Recall versus work",
  engine: "vector",
  controls: [{ k: "index", type: "seg", label: "Show", opts: [["both", "HNSW and IVF"], ["hnsw", "HNSW only"], ["ivf", "IVF only"]], def: "both" }],
  run(p) {
    const pts = nqCloud(1500, 2, 9, 6), qs = nqCloud(30, 2, 123, 6), k = 10, N = pts.length, steps = [];
    const H = new NqHnsw({ M: 8, efC: 40, seed: 4 });
    pts.forEach((x) => H.add(x.v));
    const ivf = nqIvf(pts, 24, 5), exact = qs.map((q) => nqKnn(pts, q.v, k).hits);
    const run = (fn) => {
      let r = 0, c = 0;
      qs.forEach((q, i) => {
        const o = fn(q.v);
        r += nqRecall(exact[i], o.hits);
        c += o.comps;
      });
      return { rec: r / qs.length, work: c / qs.length / N };
    };
    const series = [];
    if (p.index !== "ivf") series.push({ id: "hnsw", name: "HNSW", knob: "ef", pts: [10, 20, 40, 80, 160].map((ef) => ({ knob: ef, ...run((q) => H.search(q, k, ef)) })) });
    if (p.index !== "hnsw") series.push({ id: "ivf", name: "IVF (24 lists)", knob: "nprobe", pts: [1, 2, 4, 8].map((np2) => ({ knob: np2, ...run((q) => ivf.search(q, k, np2)) })) });
    const chart = (upto) => {
      const X = (w) => 60 + w * 520 / 0.6, Y = (r) => 320 - (r - 0.5) * 560;
      let done = 0;
      const body = series.map((s) => {
        const shown = s.pts.slice(0, Math.max(0, upto - done));
        done += s.pts.length;
        return `<polyline class="vx-curve ${s.id}" points="${shown.map((x) => vxF(X(Math.min(x.work, 0.6))) + "," + vxF(Y(Math.max(x.rec, 0.5)))).join(" ")}"/>${shown.map((x, xi) => `<g class="vx-dot ${s.id}"><circle cx="${vxF(X(Math.min(x.work, 0.6)))}" cy="${vxF(Y(Math.max(x.rec, 0.5)))}" r="5"/><text x="${vxF(X(Math.min(x.work, 0.6)) + 6)}" y="${vxF(Y(Math.max(x.rec, 0.5)) + (s.id === "ivf" ? -10 : xi % 2 ? -10 : 18))}">${x.knob}</text></g>`).join("")}`;
      }).join("");
      const grid = [0.5, 0.6, 0.7, 0.8, 0.9, 1].map((r) => `<line class="vx-grid" x1="60" x2="580" y1="${Y(r)}" y2="${Y(r)}"/><text class="vx-ax" x="52" y="${Y(r) + 4}" text-anchor="end">${r * 100}%</text>`).join("") + [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6].map((w) => `<text class="vx-ax" x="${X(w)}" y="342" text-anchor="middle">${w * 100}%</text>`).join("");
      return { html: `<figure class="vx-fig"><svg class="vx-pl" viewBox="0 0 ${VX_W} ${VX_H}" role="img" aria-label="Recall against work"><rect class="vx-bg" x="1" y="1" width="${VX_W - 2}" height="${VX_H - 2}" rx="10"/>${grid}<text class="vx-ax" x="320" y="356" text-anchor="middle">share of the 1,500 vectors compared (exact search = 100%)</text><text class="vx-ax" x="14" y="20">recall@10</text>${body}</svg><figcaption class="vx-leg">${series.map((s) => `<span class="${s.id}"><i></i>${s.name} (labels: ${s.knob})</span>`).join("")}</figcaption></figure>` };
    };
    steps.push({ note: "1,500 vectors, 30 test queries. For each setting, average recall@10 (how many of the true 10 nearest were found) against how much of the collection was compared.", view: chart(0) });
    let n = 0;
    series.forEach((s) => s.pts.forEach((x) => {
      n++;
      steps.push({ note: `${s.name}, ${s.knob} = ${x.knob}: recall ${vxPct(x.rec)} after comparing ${(100 * x.work).toFixed(1)}% of the vectors.`, view: chart(n), metrics: [["Recall@10", vxPct(x.rec)], ["Work vs exact", (100 * x.work).toFixed(1) + "%"]] });
    }));
    const best = series.map((s) => s.pts.find((x) => x.rec >= 0.95)).filter(Boolean);
    const flat = series.filter((s) => s.pts.length > 2 && s.pts[s.pts.length - 1].rec - s.pts[s.pts.length - 3].rec < 5e-3).map((s) => s.name);
    steps.push({
      note: `Every index trades recall for work: turn the knob up and the work always rises, while recall climbs and then levels off${flat.length ? ` (${flat.join(" and ")} stops near ${vxPct(series.find((s) => s.name === flat[0]).pts.slice(-1)[0].rec)} here: a few true neighbours sit where the search never reaches)` : ""}. ${best.length ? `95% recall costs ${best.map((b, i) => `${series[i].name} ${(100 * b.work).toFixed(1)}%`).join(", ")} of an exact scan here.` : ""} Pick the point your product can live with, and measure it on your own data.`,
      view: chart(n),
      deep: "Measured on this seeded 2-D cloud with real HNSW and IVF indexes. In hundreds of dimensions the curves keep their shape but shift; the only way to know is to measure recall on a sample of your queries against exact search."
    });
    return { steps };
  },
  draw: vxDraw
};
NQ_SIMS["vec-filter"] = {
  title: "Filters: before or after the search?",
  engine: "vector",
  controls: [{ k: "mode", type: "seg", label: "Filter", opts: [["post", "after: top 5, then filter"], ["over", "after: top 40, then filter"], ["pre", "before: filter, then search"]], def: "post" }, { k: "cat", type: "seg", label: "Only category", opts: [["books", "books"], ["food", "food"]], def: "books" }],
  run(p) {
    const pts = vxCloud(300, 21, 6), q = [0.55, 0.5], k = 5, steps = [], keep = (x) => x.cat === p.cat;
    const share = pts.filter(keep).length;
    const view = (o = {}) => ({ html: vxPlane({ pts: pts.map((x, i) => ({ v: x.v, cls: o.res && o.res.has(i) ? "top" : o.cand && o.cand.has(i) ? keep(x) ? "seen" : "bad" : keep(x) ? "cat" : "dim" })), q, ring: o.ring || [] }) });
    steps.push({ note: `300 products as vectors; ${share} are ${p.cat} (highlighted). The user wants the ${k} nearest that are ${p.cat}.`, view: view() });
    const truth = nqKnn(pts, q, k, "euclidean", keep).hits;
    if (p.mode === "pre") {
      const r = nqKnn(pts, q, k, "euclidean", keep);
      steps.push({ note: `Filter first: only the ${share} matching vectors are compared. Always ${k} results, and exactly the right ones.`, view: view({ res: new Set(r.hits.map((h) => h.i)) }), kind: "ok", metrics: [["Results", `${r.hits.length} of ${k}`, "ok"], ["Distances computed", r.comps]] });
      steps.push({
        note: "The catch: with an index, filtering first breaks the graph or lists into the matching subset. Narrow filters work best as a scan of the subset; broad ones need the index to filter while it searches.",
        view: view({ res: new Set(r.hits.map((h) => h.i)) }),
        deep: "Databases handle this differently: pgvector applies WHERE after the index returns candidates (iterative scans help), Qdrant and Weaviate filter inside the HNSW search, and many pick a plan by how selective the filter is."
      });
    } else {
      const fetch = p.mode === "post" ? k : 40, top = nqKnn(pts, q, fetch).hits, kept = top.filter((h) => keep(pts[h.i])).slice(0, k);
      const missing = truth.filter((h) => !kept.some((x) => x.i === h.i));
      steps.push({ note: `Search first: the index returns the ${fetch} nearest of any category (ringed red if not ${p.cat}).`, view: view({ cand: new Set(top.map((h) => h.i)) }), metrics: [["Candidates", fetch], [`Of them ${p.cat}`, top.filter((h) => keep(pts[h.i])).length]] });
      steps.push({
        note: `Then drop the ones that aren't ${p.cat}: ${kept.length} of ${k} left.${kept.length < k ? ` The user asked for ${k} and gets ${kept.length}, although ${share} matching products exist.` : " Enough this time, because the search fetched extra."}`,
        view: view({ res: new Set(kept.map((h) => h.i)), ring: missing.map((h) => pts[h.i].v) }),
        kind: kept.length < k ? "fail" : "ok",
        metrics: [["Results", `${kept.length} of ${k}`, kept.length < k ? "bad" : "ok"], ["Right answers missed", missing.length, missing.length ? "bad" : "ok"]]
      });
      steps.push({ note: p.mode === "post" ? 'Post-filtering silently returns too few results whenever the filter is selective. Fetch more candidates (try "top 40"), or filter before.' : kept.length < k ? `Fetching 8 times as many helped, but ${kept.length} of ${k} is still short: only filtering before, or inside, the search guarantees ${k}.` : "Fetching extra fixes it here, at the cost of more work, and only if the filter isn't much narrower than the extra you fetch.", view: view({ res: new Set(kept.map((h) => h.i)) }) });
    }
    return { steps };
  },
  draw: vxDraw
};
var VX_SHOP = [
  { id: "d1", t: "TX-90 trail running shoe, light mesh", v: [0.8, 0.9, 0.1] },
  { id: "d2", t: "Waterproof hiking boot with sealed lining", v: [0.9, 0.9, 0.9] },
  { id: "d3", t: "Rain jacket, packable, taped seams", v: [0.8, 0, 0.95] },
  { id: "d4", t: "Leather office shoe, size 44", v: [0, 0.9, 0.1] },
  { id: "d5", t: "Wellington boots for gardening in the rain", v: [0.5, 0.8, 0.9] },
  { id: "d6", t: "Compact umbrella, wind resistant", v: [0.3, 0, 0.8] },
  { id: "d7", t: "Wool hiking socks, two pairs", v: [0.7, 0.5, 0.1] },
  { id: "d8", t: "Waterproof phone case", v: [0.3, 0, 0.7] }
];
var VX_HQ = { code: { t: "TX-90", v: [0.7, 0.8, 0.2] }, meaning: { t: "something to stay dry on a walk", v: [0.8, 0.3, 0.9] }, both: { t: "waterproof boots", v: [0.7, 0.85, 0.85] } };
NQ_SIMS["vec-hybrid"] = {
  title: "Hybrid search: keywords and meaning",
  engine: "vector",
  controls: [{ k: "q", type: "seg", label: "Search for", opts: [["code", '"TX-90"'], ["meaning", '"something to stay dry on a walk"'], ["both", '"waterproof boots"']], def: "meaning" }],
  run(p) {
    const Q = VX_HQ[p.q], docs = VX_SHOP, steps = [], K = 4;
    const bm = nqBm25(docs.map((d) => d.t), Q.t).filter((x) => x.s > 0).sort((a, b) => b.s - a.s).map((x) => ({ id: docs[x.i].id, s: x.s }));
    const vec = docs.map((d) => ({ id: d.id, s: nqCos(d.v, Q.v) })).sort((a, b) => b.s - a.s);
    const fused = nqRrf([bm.map((x) => x.id), vec.slice(0, 6).map((x) => x.id)]);
    const T = (id) => docs.find((d) => d.id === id).t;
    const col = (id, title, cap, list, fmt, o = {}) => ({ id, title, cap, docs: list.slice(0, K).map((x, i) => ({ d: {}, k: "h-" + x.id, cls: o.hl && o.hl.has(x.id) ? "fresh" : "", text: `${rdSp("#" + (i + 1), 1)}${rdSp(T(x.id))}${rdSp(fmt(x))}` })), empty: "no matches" });
    const cols = (stage) => [col("kw", "Keyword (BM25)", `${bm.length} match${bm.length === 1 ? "" : "es"}`, stage >= 1 ? bm : [], (x) => x.s.toFixed(2), {}), col("vec", "Vector (cosine)", "top 6", stage >= 2 ? vec : [], (x) => x.s.toFixed(3)), ...stage >= 3 ? [{ ...col("rrf", "Fused (RRF, k = 60)", "final", fused, (x) => x.s.toFixed(4), { hl: new Set(fused.slice(0, 1).map((x) => x.id)) }), gate: "fuse", cls: "dd-out" }] : []];
    const view = (s) => ({ cols: cols(s), cls: "dd-flow vx-hy", legend: "rank · product · score" });
    steps.push({ note: `The shopper types "${nqEsc(Q.t)}". Eight products; each has its text and a vector built by hand from three qualities (outdoors, footwear, keeps you dry).`, view: view(0) });
    steps.push({ note: bm.length ? `Keyword search (BM25) scores products by the query's words, weighting rare words higher: ${bm.length} product${bm.length > 1 ? "s share" : " shares"} a word with the query.` : "Keyword search (BM25) finds nothing: no product contains any of these words.", view: view(1), kind: bm.length ? "" : "stale", metrics: bm.slice(0, 3).map((x) => [T(x.id), x.s.toFixed(3)]) });
    steps.push({ note: `Vector search ranks every product by cosine similarity to the query's vector, so related products score well even with no shared words.`, view: view(2), metrics: vec.slice(0, 3).map((x) => [T(x.id), x.s.toFixed(3)]) });
    steps.push({ note: `Reciprocal rank fusion adds 1/(60 + rank) from each list. Items near the top of both lists rise; scores don't need to be comparable. Winner: ${T(fused[0].id)}.`, view: view(3), kind: "ok", metrics: fused.slice(0, 3).map((x) => [T(x.id), x.s.toFixed(4)]) });
    steps.push({
      note: p.q === "code" ? 'Exact codes, names and numbers are where keywords win: vectors blur "TX-90" into "some running shoe". Hybrid keeps the exact hit on top.' : p.q === "meaning" ? "Here meaning wins: no shared words, but the vectors know a rain jacket keeps you dry. Hybrid keeps that answer even when keywords are empty." : "When both agree, fusion makes the shared favourite a clear winner.",
      view: view(3),
      deep: "BM25 here uses k1 = 1.2 and b = 0.75 over these eight texts. Elasticsearch/OpenSearch, Weaviate, Qdrant, MongoDB Atlas and pgvector with full-text search all offer a way to combine the two lists; RRF with k = 60 is a common default."
    });
    return { steps };
  },
  draw: (v) => mgFlow(v.cols, v) + (v.legend ? `<p class="dd-legend">${v.legend}</p>` : "")
};
NQ_SIMS["vec-quant"] = {
  title: "Quantization: smaller vectors",
  engine: "vector",
  controls: [{ k: "bits", type: "seg", label: "Bits per number", opts: [["32", "32 (float)"], ["8", "8"], ["4", "4"], ["1", "1 (binary)"]], def: "8" }, { k: "rescore", type: "seg", label: "Rescore top 40 with full vectors", opts: [["no", "no"], ["yes", "yes"]], def: "no" }],
  run(p) {
    const D = 8, pts = nqCloud(1e3, D, 41, 8), qs = nqCloud(30, D, 77, 8), b = +p.bits, k = 10, steps = [];
    const lv = 2 ** Math.min(b, 16), qz = (v) => b >= 32 ? v.slice() : b === 1 ? v.map((x) => x >= 0.5 ? 1 : 0) : v.map((x) => Math.round(x * (lv - 1)) / (lv - 1));
    const Z = pts.map((x) => ({ v: qz(x.v) }));
    let rec = 0;
    qs.forEach((q) => {
      const ex = nqKnn(pts, q.v, k).hits;
      let got = nqKnn(Z, qz(q.v), p.rescore === "yes" ? 40 : k).hits;
      if (p.rescore === "yes") got = got.map((h) => ({ i: h.i, d: nqEuc(pts[h.i].v, q.v) })).sort((a, c) => a.d - c.d).slice(0, k);
      rec += nqRecall(ex, got);
    });
    rec /= qs.length;
    const one = pts[3].v, oneQ = qz(one), bytes = D * b / 8;
    const cells = (v, cls) => `<div class="vx-vec ${cls}">${v.map((x, i) => `<span data-k="${cls}${i}" style="--h:${(x * 100).toFixed(0)}%"><i></i><em>${b === 1 && cls === "z" ? x : x.toFixed(b >= 32 || cls === "f" ? 3 : b >= 8 ? 3 : 2)}</em></span>`).join("")}</div>`;
    const view = (o = {}) => ({ html: `<div class="vx-qz"><div class="vx-qrow"><b>original (32-bit floats)</b>${cells(one, "f")}</div>${o.z ? `<div class="vx-qrow"><b>${b >= 32 ? "stored as is" : `stored in ${b} bit${b > 1 ? "s" : ""} each`}</b>${cells(oneQ, "z")}</div>` : ""}${o.m ? `<div class="vx-meter"><span>memory per vector</span><i class="dd-bar"><em style="width:${(100 * bytes / 32).toFixed(1)}%"></em></i><small>${bytes} of 32 bytes</small></div><div class="vx-meter"><span>recall@10</span><i class="dd-bar"><em class="${rec < 0.9 ? "bad" : ""}" style="width:${(100 * rec).toFixed(1)}%"></em></i><small>${vxPct(rec)}</small></div>` : ""}</div>` });
    steps.push({ note: `One stored vector: ${D} numbers (seeded data; real models use hundreds), each a 32-bit float, ${D * 4} bytes.`, view: view() });
    steps.push({ note: b >= 32 ? "Kept at full precision: nothing is rounded." : b === 1 ? "Binary quantization keeps one bit per number: above the middle or not. Everything else is thrown away." : `Scalar quantization: each number is rounded to one of ${lv} levels, stored in ${b} bits.`, view: view({ z: true }), metrics: [["Bytes per vector", `${bytes} (was 32)`], ["Shrink", `${(32 / bytes).toFixed(0)}×`]] });
    steps.push({
      note: `Search 1,000 vectors with the ${b >= 32 ? "full" : "rounded"} numbers, for 30 test queries${p.rescore === "yes" ? ", take the top 40, and re-rank them with the full vectors" : ""}. Recall@10 against exact search: ${vxPct(rec)}.`,
      view: view({ z: true, m: true }),
      kind: rec >= 0.95 ? "ok" : rec >= 0.8 ? "stale" : "fail",
      metrics: [["Recall@10", vxPct(rec), rec >= 0.95 ? "ok" : "bad"], ["Memory for 1M × 768 dims", `${(768 * b / 8 * 1e6 / 2 ** 30).toFixed(2)} GiB (float: ${(768 * 4 * 1e6 / 2 ** 30).toFixed(2)} GiB)`]]
    });
    steps.push({
      note: p.rescore === "yes" ? rec >= 0.9 ? "Search small, then check the shortlist with the full vectors: most of the memory saving, most of the recall back. The full vectors can live on disk." : `Rescoring helps, but recall is still ${vxPct(rec)}: with only ${D} numbers, ${b} bit${b > 1 ? "s" : ""} each hold${b > 1 ? "" : "s"} too little to pick good candidates. Binary codes work with hundreds of dimensions, not ${D}.` : "Smaller vectors fit more in memory and compare faster, but rounding blurs near ties. Turn on rescoring to win most of it back.",
      view: view({ z: true, m: true }),
      deep: "Rounding here is uniform over 0 to 1, where this data lives; real systems learn the range per dimension. Product quantization (PQ) and binary quantization with rescoring are offered by FAISS, Qdrant, Weaviate, Milvus and pgvector (halfvec, bit)."
    });
    return { steps };
  },
  draw: vxDraw
};
var VX_POLICY = [
  "Welcome to the Learners Room store help page.",
  "Orders ship within two working days.",
  "Delivery inside the country is free over 30 euros.",
  "You can return most items within 30 days of delivery.",
  "Headphones and earbuds can be returned only if the seal is unopened.",
  "Opened headphones are exchanged for the same model when faulty.",
  "Refunds go back to the original card within five days.",
  "Gift cards cannot be returned or exchanged.",
  "Our support team answers chat messages from 9 to 17.",
  "Large items are collected from your home for free."
];
NQ_SIMS["vec-chunk"] = {
  title: "Chunking: what retrieval can find",
  engine: "vector",
  controls: [{ k: "size", type: "seg", label: "Sentences per chunk", opts: [["1", "1"], ["2", "2"], ["5", "5"]], def: "1" }, { k: "overlap", type: "seg", label: "Overlap", opts: [["0", "none"], ["1", "1 sentence"]], def: "0" }],
  run(p) {
    const size = +p.size, ov = Math.min(+p.overlap, size - 1), q = "can I return opened headphones", steps = [], top = 2;
    const chunks = [];
    for (let s = 0; s < VX_POLICY.length; s += size - ov) {
      chunks.push({ id: "c" + (chunks.length + 1), from: s, to: Math.min(s + size, VX_POLICY.length) - 1 });
      if (s + size >= VX_POLICY.length) break;
    }
    chunks.forEach((c) => c.text = VX_POLICY.slice(c.from, c.to + 1).join(" "));
    const sc = nqBm25(chunks.map((c) => c.text), q).map((x, i) => ({ ...chunks[i], s: x.s })).sort((a, b) => b.s - a.s || a.from - b.from), got = sc.slice(0, top);
    const need = [4, 5], has = need.filter((n) => got.some((c) => n >= c.from && n <= c.to));
    const words = got.reduce((s, c) => s + nqWords(c.text).length, 0);
    const view = (o = {}) => {
      const pick = new Set((o.got || []).map((c) => c.id));
      return { cols: [
        { id: "doc", title: "chunks", cap: `${chunks.length} chunks`, cls: "vx-chunks", docs: chunks.map((c) => ({ d: {}, k: "c-" + c.id, cls: pick.has(c.id) ? "fresh" : o.got ? "dim" : "", text: `${rdSp(c.id, 1)}${rdSp(c.from === c.to ? `s${c.from + 1}` : `s${c.from + 1}–${c.to + 1}`)}${o.s ? rdSp("score " + sc.find((x) => x.id === c.id).s.toFixed(2)) : ""}<span class="vx-ct">${nqEsc(c.text)}</span>` })) },
        ...o.got ? [{ id: "ctx", title: "sent to the model", cap: `${words} words`, gate: "top " + top, cls: "dd-out", docs: o.got.map((c) => ({ d: {}, k: "g-" + c.id, text: `${rdSp(c.id, 1)}<span class="vx-ct">${nqEsc(c.text)}</span>` })) }] : []
      ], cls: "dd-flow vx-ck" };
    };
    steps.push({ note: `A help page of ${VX_POLICY.length} sentences is split into chunks of ${size} sentence${size > 1 ? "s" : ""}${ov ? ", each overlapping the previous by one" : +p.overlap ? " (overlap needs chunks of 2 or more sentences)" : ""}. Each chunk is indexed separately; retrieval returns whole chunks.`, view: view() });
    steps.push({ note: `The question: "${q}". Each chunk is scored (BM25 on its words here; a vector index ranks the same chunks by meaning).`, view: view({ s: true }), metrics: sc.slice(0, 3).map((c) => [c.id, c.s.toFixed(3)]) });
    steps.push({
      note: `The top ${top} chunks go into the prompt. The full answer needs sentence 5 (only sealed headphones can be returned) and sentence 6 (opened ones are exchanged if faulty). ${has.length === 2 ? "Both are in the retrieved text." : `Retrieved: ${has.length ? "sentence " + has.map((n) => n + 1).join(" and ") : "neither"}. The model would answer from half the policy.`}`,
      view: view({ s: true, got }),
      kind: has.length === 2 ? "ok" : "fail",
      metrics: [["Answer sentences retrieved", `${has.length} of 2`, has.length === 2 ? "ok" : "bad"], ["Words sent", words, words > 60 ? "bad" : ""]]
    });
    steps.push({
      note: size === 1 ? "One sentence per chunk is precise but cuts related sentences apart. Try 2 sentences, or add overlap." : size === 5 ? `Big chunks keep context but carry noise: ${words} words, most unrelated, cost tokens and can distract the model.` : "Small chunks with neighbours together: the answer fits, with little noise.",
      view: view({ s: true, got }),
      deep: "Chunk size and overlap are tuned by measuring retrieval on real questions. Common practice splits on headings and paragraphs rather than a fixed count, and stores the source and position with each chunk so answers can cite it."
    });
    return { steps };
  },
  draw: (v) => mgFlow(v.cols, v)
};

// src/js/41-nosql-7-graph.js
var GR_F = (n) => n.toFixed(1);
function grScene(o) {
  const H = o.H || 470, pos = o.pos, cnt = {}, at = {};
  const key = (e) => e.a < e.b ? e.a + "|" + e.b : e.b + "|" + e.a;
  (o.edges || []).forEach((e) => cnt[key(e)] = (cnt[key(e)] || 0) + 1);
  const svg = (o.edges || []).map((e) => {
    const A = pos[e.a], B = pos[e.b], k = key(e), n = cnt[k], i = at[k] = (at[k] || 0) + 1;
    const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1, px = -dy / L, py = dx / L, flip = e.a < e.b ? 1 : -1;
    const off = n > 1 ? (i - (n + 1) / 2) * 44 * flip : 0, C = [(A[0] + B[0]) / 2 + px * off, (A[1] + B[1]) / 2 + py * off];
    const P = (t) => [(1 - t) * (1 - t) * A[0] + 2 * (1 - t) * t * C[0] + t * t * B[0], (1 - t) * (1 - t) * A[1] + 2 * (1 - t) * t * C[1] + t * t * B[1]];
    const T = (t) => {
      const x = 2 * (1 - t) * (C[0] - A[0]) + 2 * t * (B[0] - C[0]), y = 2 * (1 - t) * (C[1] - A[1]) + 2 * t * (B[1] - C[1]), l = Math.hypot(x, y) || 1;
      return [x / l, y / l];
    };
    const m = P(0.55), d = T(0.55), q = P(0.5);
    const arrow = e.dir === false ? "" : `<polygon points="${GR_F(m[0] + d[0] * 11)},${GR_F(m[1] + d[1] * 11)} ${GR_F(m[0] - d[0] * 8 + d[1] * 8)},${GR_F(m[1] - d[1] * 8 - d[0] * 8)} ${GR_F(m[0] - d[0] * 8 - d[1] * 8)},${GR_F(m[1] - d[1] * 8 + d[0] * 8)}"/>`;
    const lab = e.t ? `<text x="${GR_F(q[0] + px * (e.lo || 0))}" y="${GR_F(q[1] + py * (e.lo || 0) + 5)}" text-anchor="middle">${nqEsc(e.t)}</text>` : "";
    return `<g class="gr-e${e.cls ? " " + e.cls : ""}"><path d="M${GR_F(A[0])},${GR_F(A[1])} Q${GR_F(C[0])},${GR_F(C[1])} ${GR_F(B[0])},${GR_F(B[1])}"/>${arrow}${lab}</g>`;
  }).join("");
  const nodes = (o.nodes || []).map((n) => {
    const p = pos[n.id];
    return `<span class="gr-n${n.cls ? " " + n.cls : ""}" data-k="gn-${nqEsc(n.id)}" style="left:${GR_F(p[0] / 10)}%;top:${GR_F(p[1] / H * 100)}%${n.s ? `;--s:${n.s.toFixed(3)}` : ""}">${nqEsc(n.t || n.id)}${n.badge != null ? `<em>${nqEsc(n.badge)}</em>` : ""}</span>`;
  }).join("");
  const leg = o.legend ? `<div class="gr-leg">${o.legend.map(([c, t]) => `<span class="${c}"><i></i>${t}</span>`).join("")}</div>` : "";
  return `<div class="gr-wrap${o.cls ? " " + o.cls : ""}"><div class="gr-g" style="aspect-ratio:1000/${H}"><svg viewBox="0 0 1000 ${H}" aria-hidden="true">${o.under || ""}${svg}${o.svg || ""}</svg>${nodes}</div>${leg}${o.below || ""}</div>`;
}
var grDraw = (v) => v.html;
var grList = (title, items) => `<div class="gr-rows"><b>${title}</b><ol>${items.map((x) => `<li${x.cls ? ` class="${x.cls}"` : ""}${x.k ? ` data-k="${nqEsc(x.k)}"` : ""}>${x.html}</li>`).join("")}</ol></div>`;
var grPl = (n, one, many) => `${n.toLocaleString("en-US")} ${n === 1 ? one : many || one + "s"}`;
var GR_PEOPLE = { ines: "Ines", tomas: "Tomas", mei: "Mei", kofi: "Kofi", lara: "Lara", ravi: "Ravi" };
var GR_FILMS = { harbour: ["Night Harbour", 2019], moons: ["Paper Moons", 2021], field: ["The Long Field", 2022], signal: ["Salt and Signal", 2024] };
var GR_BORN = { ines: 1988, tomas: 1979, mei: 1992, kofi: 1985, lara: 1975, ravi: 1981 };
var GR_ACTED = [
  ["ines", "harbour", "Captain"],
  ["ines", "moons", "Juno"],
  ["tomas", "harbour", "Pilot"],
  ["tomas", "field", "Farmer"],
  ["mei", "moons", "Ada"],
  ["mei", "field", "Teacher"],
  ["mei", "signal", "Radio host"],
  ["kofi", "harbour", "Cook"],
  ["kofi", "signal", "Engineer"],
  ["lara", "field", "Neighbour"],
  ["ravi", "harbour", "Stranger"]
];
var GR_DIRECTED = [["ravi", "harbour"], ["lara", "moons"], ["lara", "field"], ["ravi", "signal"]];
var GR_FPOS = { ines: [90, 70], tomas: [250, 70], mei: [410, 70], kofi: [590, 70], lara: [750, 70], ravi: [910, 70], harbour: [170, 400], moons: [390, 400], field: [610, 400], signal: [830, 400] };
function grFilms() {
  const g = new NqGraph();
  Object.entries(GR_PEOPLE).forEach(([id, n]) => g.addNode(id, "Person", { name: n, born: GR_BORN[id] }));
  Object.entries(GR_FILMS).forEach(([id, [t, y]]) => g.addNode(id, "Movie", { title: t, year: y }));
  GR_ACTED.forEach(([p, m, r]) => g.addEdge(p, "ACTED_IN", m, { role: r }));
  GR_DIRECTED.forEach(([p, m]) => g.addEdge(p, "DIRECTED", m));
  return g;
}
var grFilmName = (id) => GR_PEOPLE[id] || GR_FILMS[id][0];
function grFilmView(g, st) {
  const show = st.show || "all", nodes = [], edges = [];
  Object.keys(GR_PEOPLE).forEach((id) => nodes.push({ id, t: GR_PEOPLE[id], cls: "k-person " + (st.node && st.node[id] || (st.dimRest ? "dim" : "")) }));
  if (show !== "people") Object.keys(GR_FILMS).forEach((id) => nodes.push({ id, t: GR_FILMS[id][0], cls: "k-movie " + (st.node && st.node[id] || (st.dimRest ? "dim" : "")) }));
  if (show === "acted" || show === "all") g.edges.forEach((e, i) => {
    if (show === "acted" && e.type !== "ACTED_IN") return;
    edges.push({ a: e.a, b: e.b, k: i, cls: "t-" + e.type + " " + (st.edge && st.edge[i] || (st.dimRest ? "dim" : "")), t: st.label && st.label[i] });
  });
  return grScene({ pos: GR_FPOS, nodes, edges, legend: [["l-person", "Person"], ["l-movie", "Movie"], ["l-acted", "ACTED_IN"], ["l-directed", "DIRECTED"]], below: st.below });
}
NQ_SIMS["gr-model"] = {
  title: "Nodes, relationships and properties",
  engine: "graph",
  controls: [{ k: "who", type: "select", label: "Ask about", opts: Object.entries(GR_PEOPLE).map(([id, n]) => [id, n]), def: "mei" }],
  run(p) {
    const g = grFilms(), who = p.who, name = GR_PEOPLE[who], steps = [];
    const v = (st) => ({ html: grFilmView(g, st) });
    steps.push({
      note: `Six people, stored as <b>nodes</b> with the label Person. Each node keeps its own properties, here a name and a birth year.`,
      view: v({ show: "people" }),
      log: [[`CREATE (:Person {name: 'Ines', born: 1988}), (:Person {name: 'Tomas', born: 1979}), …`, "6 nodes created", "ok"]],
      metrics: [["Nodes", 6]]
    });
    steps.push({
      note: `Four films join them, with the label Movie and their own properties (title, year). A node's label says what kind of thing it is.`,
      view: v({ show: "nodes" }),
      log: [[`CREATE (:Movie {title: 'Night Harbour', year: 2019}), …`, "4 nodes created", "ok"]],
      metrics: [["Nodes", 10]]
    });
    steps.push({
      note: `<b>Relationships</b> connect two nodes, always with a type and a direction: Person ACTED_IN Movie. A relationship can hold properties too: the role played.`,
      view: v({ show: "acted", label: Object.fromEntries(g.edges.map((e, i) => [i, e.props.role]).filter(([i]) => g.edges[i].type === "ACTED_IN" && g.edges[i].a === "ines")) }),
      log: [[`MATCH (p:Person {name: 'Ines'}), (m:Movie {title: 'Night Harbour'})
CREATE (p)-[:ACTED_IN {role: 'Captain'}]->(m)`, `${GR_ACTED.length} ACTED_IN relationships`, "ok"]],
      metrics: [["Relationships", GR_ACTED.length]]
    });
    steps.push({
      note: `A second type, DIRECTED (dashed). The same two nodes can be linked by several relationships of different types: Ravi acted in Night Harbour and directed it.`,
      view: v({}),
      metrics: [["Nodes", g.nodes.size], ["Relationships", g.edges.length]]
    });
    const mine = g.hop(who, null, "out"), films = [...new Set(mine.map((x) => x.to))];
    const lab = {}, ecls = {};
    mine.forEach(({ e }) => {
      const i = g.edges.indexOf(e);
      ecls[i] = "on";
      lab[i] = e.type === "ACTED_IN" ? e.props.role : "director";
    });
    const ncls = { [who]: "me" };
    films.forEach((f) => ncls[f] = "h1");
    steps.push({
      note: `Question: who has ${name} worked with? Start at the ${name} node and follow its own relationships: ${grPl(mine.length, "edge")} to ${films.map((f) => GR_FILMS[f][0]).join(", ")}. Nothing else in the graph is read.`,
      view: v({ node: ncls, edge: ecls, label: lab, dimRest: true }),
      log: [[`MATCH (me:Person {name: '${name}'})-[r]->(m:Movie)
RETURN type(r), r.role, m.title`, mine.map(({ e, to }) => `${e.type}  ${e.props.role || ""}  ${GR_FILMS[to][0]}`).join("\n")]],
      metrics: [["Edges read", mine.length]]
    });
    const back = [];
    films.forEach((f) => g.hop(f, null, "in").forEach((x) => {
      back.push(x);
    }));
    const co = [...new Set(back.map((x) => x.to).filter((x) => x !== who))];
    back.forEach(({ e }) => {
      const i = g.edges.indexOf(e);
      if (!ecls[i]) {
        ecls[i] = "path";
      }
    });
    co.forEach((c) => ncls[c] = "top");
    steps.push({
      note: `Then from each film, follow its relationships back to people: ${back.length} more edges. ${name} has worked with ${co.length ? co.map((c) => GR_PEOPLE[c]).join(", ") : "nobody yet"}. Two hops, and each hop read only the edges stored with the node it stood on.`,
      view: v({ node: ncls, edge: ecls, label: lab, dimRest: true }),
      kind: "ok",
      log: [[`MATCH (me:Person {name: '${name}'})-->(m:Movie)<--(other:Person)
WHERE other <> me
RETURN DISTINCT other.name`, co.map((c) => GR_PEOPLE[c]).join("\n")]],
      metrics: [["Edges read", mine.length + back.length], ["People found", co.length], ["Graph size", `${g.nodes.size} nodes, ${g.edges.length} relationships`]],
      deep: `In tables the same question joins people, acted_in, directed and movies, with a UNION for the two relationship types. On ten nodes both are instant. The graph's advantage is that relationships are stored data with a type, direction and properties, and the query has the same shape as the question.`
    });
    return { steps };
  },
  draw: grDraw
};
var GR_PATS = {
  acted: { cy: `MATCH (p:Person)-[:ACTED_IN]->(m:Movie)
RETURN p.name, m.title`, pat: { vars: { p: "Person", m: "Movie" }, edges: [["p", "ACTED_IN", "m"]] }, say: "every person who acted in a film", row: (r) => `${GR_PEOPLE[r.p]} → ${GR_FILMS[r.m][0]}` },
  costar: { cy: `MATCH (a:Person)-[:ACTED_IN]->(m:Movie)<-[:ACTED_IN]-(b:Person)
RETURN a.name, b.name, m.title`, pat: { vars: { a: "Person", m: "Movie", b: "Person" }, edges: [["a", "ACTED_IN", "m"], ["b", "ACTED_IN", "m"]] }, say: "two people who acted in the same film", row: (r) => `${GR_PEOPLE[r.a]} and ${GR_PEOPLE[r.b]} in ${GR_FILMS[r.m][0]}` },
  actdir: { cy: `MATCH (p:Person)-[:ACTED_IN]->(m:Movie)<-[:DIRECTED]-(p)
RETURN p.name, m.title`, pat: { vars: { p: "Person", m: "Movie" }, edges: [["p", "ACTED_IN", "m"], ["p", "DIRECTED", "m"]] }, say: "someone who acted in a film they directed", row: (r) => `${GR_PEOPLE[r.p]} in ${GR_FILMS[r.m][0]}` }
};
NQ_SIMS["gr-match"] = {
  title: "Draw the pattern, get the matches",
  engine: "graph",
  controls: [{ k: "pat", type: "seg", label: "Pattern", opts: [["acted", "acted in"], ["costar", "co-stars"], ["actdir", "acted and directed"]], def: "costar" }],
  run(p) {
    const g = grFilms(), P = GR_PATS[p.pat], res = g.match(P.pat), steps = [];
    steps.push({ note: `The pattern describes ${P.say}, drawn with arrows. The database finds every place in the graph where that shape fits.`, view: { html: grFilmView(g, {}) }, log: [[P.cy, ""]] });
    let rows = 0, read = 0;
    const found = [];
    res.starts.forEach((st) => {
      rows += st.rows.length;
      read += st.read;
      found.push(...st.rows);
      const ecls2 = {}, ncls = { [st.id]: "me" };
      st.rows.forEach((r) => r.$e.forEach((e) => {
        ecls2[g.edges.indexOf(e)] = "on";
        ncls[e.a] = ncls[e.a] || "h1";
        ncls[e.b] = ncls[e.b] || "h1";
      }));
      ncls[st.id] = "me";
      steps.push({
        note: `Start at ${GR_PEOPLE[st.id]}: follow ${grPl(st.read, "edge")}. ${st.rows.length ? `${grPl(st.rows.length, "match", "matches")}: ${st.rows.map(P.row).join("; ")}.` : "No match from here."}`,
        view: { html: grFilmView(g, { node: ncls, edge: ecls2, dimRest: true, below: grList("Matches so far", found.slice(-6).map((r) => ({ html: nqEsc(P.row(r)) }))) }) },
        kind: st.rows.length ? "ok" : "",
        metrics: [["Rows so far", rows], ["Edges read so far", read]]
      });
    });
    const ecls = {};
    res.rows.forEach((r) => r.$e.forEach((e) => ecls[g.edges.indexOf(e)] = "on"));
    const twice = p.pat === "costar";
    steps.push({
      note: `${grPl(res.rows.length, "row")} in all.${twice ? ` Each pair appears twice, once from each side (Ines and Tomas, Tomas and Ines): add WHERE a.name &lt; b.name to keep one of each, ${res.rows.length / 2} rows.` : ""} ${twice ? "The pattern never matched the same relationship twice in one row, which is why nobody is listed as their own co-star." : `Every start node was tried, and ${grPl(read, "edge")} were read to check them.`}`,
      view: { html: grFilmView(g, { edge: ecls, below: grList(`All ${res.rows.length} rows`, res.rows.map((r) => ({ html: nqEsc(P.row(r)) }))) }) },
      kind: "ok",
      log: [[P.cy, res.rows.map(P.row).join("\n")]],
      metrics: [["Rows", res.rows.length], ["Edges read", read], ["Start nodes tried", res.starts.length]],
      deep: "Cypher, and the ISO standard GQL based on it, use relationship uniqueness: within one match a relationship is used at most once, but a node may appear twice. That is why b is never the same person as a: reaching a again would need the same ACTED_IN relationship twice."
    });
    return { steps };
  },
  draw: grDraw
};
var GR_TPOS = { ana: [110, 230], ben: [290, 90], cy: [290, 370], dee: [490, 60], eli: [490, 230], fay: [490, 400], gus: [700, 110], hal: [700, 340], ivy: [890, 220], jo: [890, 410] };
var GR_TEDGES = [["ana", "ben"], ["ana", "cy"], ["ben", "dee"], ["ben", "eli"], ["cy", "eli"], ["cy", "fay"], ["dee", "eli"], ["eli", "fay"], ["dee", "gus"], ["eli", "gus"], ["eli", "hal"], ["fay", "hal"], ["gus", "hal"], ["gus", "ivy"], ["hal", "ivy"], ["hal", "jo"], ["ivy", "jo"]];
NQ_SIMS["gr-trails"] = {
  title: "Paths multiply, people run out",
  engine: "graph",
  controls: [{ k: "start", type: "select", label: "Start from", opts: Object.keys(GR_TPOS).map((x) => [x, x]), def: "ana" }, { k: "hops", type: "range", label: "Up to hops", min: 1, max: 6, def: 5 }],
  run(p) {
    const g = new NqGraph();
    Object.keys(GR_TPOS).forEach((x) => g.addNode(x, "Person"));
    GR_TEDGES.forEach(([a, b]) => g.addEdge(a, "FRIEND", b));
    const t = g.trails(p.start, "FRIEND", p.hops, "both"), steps = [], total = Object.keys(GR_TPOS).length - 1;
    const view = (h, ex) => {
      const reached = /* @__PURE__ */ new Set();
      t.per.slice(0, h).forEach((x) => x.ends.forEach((n) => reached.add(n)));
      const fresh = h ? new Set(t.per[h - 1].ends.filter((n) => !t.per.slice(0, h - 1).some((x) => x.ends.includes(n)))) : /* @__PURE__ */ new Set();
      const on = /* @__PURE__ */ new Set();
      if (ex) for (let i = 1; i < ex.length; i++) on.add([ex[i - 1], ex[i]].sort().join("|"));
      return { html: grScene({
        pos: GR_TPOS,
        nodes: Object.keys(GR_TPOS).map((id) => ({ id, cls: id === p.start ? "me" : fresh.has(id) ? "h1" : reached.has(id) ? "h2" : "" })),
        edges: GR_TEDGES.map(([a, b]) => ({ a, b, dir: false, cls: on.has([a, b].sort().join("|")) ? "path" : "" })),
        legend: [["l-me", "start"], ["l-h1", "new this hop"], ["l-h2", "reached before"], ["l-path", "one of the paths"]]
      }) };
    };
    steps.push({
      note: `${total + 1} people, ${GR_TEDGES.length} friendships. Ask for everyone within ${p.hops} hops of ${p.start}: <code>-[:FRIEND*1..${p.hops}]-</code>. The query returns <b>paths</b>, and that matters.`,
      view: view(0),
      log: [[`MATCH path = (me {name: '${p.start}'})-[:FRIEND*1..${p.hops}]-(other)
RETURN count(path), count(DISTINCT other)`, ""]]
    });
    let paths = 0;
    const seen = /* @__PURE__ */ new Set();
    t.per.forEach((h, i) => {
      paths += h.paths;
      h.ends.forEach((n) => seen.add(n));
      steps.push({
        note: `Hop ${i + 1}: ${grPl(h.paths, "path")} of length ${i + 1}, ending at ${grPl(h.ends.length, "person", "people")}. Distinct people reached so far: ${seen.size} of ${total}.${i > 0 && h.paths > t.per[i - 1].paths * 1.5 ? " Every path forks again at each friend, so the count multiplies." : ""}`,
        view: view(i + 1, h.first),
        kind: h.paths > 4 * total ? "stale" : "",
        metrics: [["Paths so far", paths.toLocaleString("en-US"), paths > 4 * total ? "bad" : ""], ["Distinct people", `${seen.size} of ${total}`]]
      });
    });
    steps.push({
      note: `${paths.toLocaleString("en-US")} paths, but only ${seen.size} distinct people. The database walked every path (no relationship twice in one path), so the work follows the path count. Return DISTINCT people, or ask for shortestPath, when you want people rather than routes.`,
      view: view(p.hops),
      kind: paths > 4 * total ? "stale" : "ok",
      log: [[`MATCH path = (me {name: '${p.start}'})-[:FRIEND*1..${p.hops}]-(other)
RETURN count(path), count(DISTINCT other)`, `${paths}, ${seen.size}`]],
      metrics: [["Paths", paths.toLocaleString("en-US"), paths > 4 * total ? "bad" : ""], ["Distinct people", seen.size], ["Edges read", t.read.toLocaleString("en-US")]],
      deep: "A path may visit a person twice as long as it uses different friendships (relationship uniqueness), so cycles in the graph produce many routes to the same people. Unbounded patterns such as -[:FRIEND*]- can run for a very long time on a real social graph: always set an upper bound."
    });
    return { steps };
  },
  draw: grDraw
};
var GR_TOWN = { home: [80, 235], bakery: [260, 90], park: [260, 380], school: [470, 60], bridge: [470, 235], market: [470, 410], library: [690, 110], station: [690, 330], clinic: [910, 210], harbour: [910, 420] };
var GR_ROADS = [
  ["home", "bakery", 4],
  ["home", "park", 3],
  ["home", "bridge", 15],
  ["bakery", "school", 5],
  ["bakery", "bridge", 6],
  ["park", "bridge", 5],
  ["park", "market", 4],
  ["school", "library", 6],
  ["bridge", "library", 9],
  ["bridge", "station", 12],
  ["market", "station", 3],
  ["library", "clinic", 5],
  ["station", "clinic", 4],
  ["station", "harbour", 4],
  ["market", "harbour", 14]
];
function grTown() {
  const g = new NqGraph();
  Object.keys(GR_TOWN).forEach((x) => g.addNode(x, "Place"));
  GR_ROADS.forEach(([a, b, m]) => g.addEdge(a, "ROAD", b, { minutes: m }));
  return g;
}
var grMins = (p) => p.slice(1).reduce((s, x, i) => s + GR_ROADS.find(([a, b]) => a === p[i] && b === x || b === p[i] && a === x)[2], 0);
NQ_SIMS["gr-path"] = {
  title: "Shortest path: fewest hops or fewest minutes",
  engine: "graph",
  controls: [{ k: "to", type: "seg", label: "From home to", opts: [["clinic", "clinic"], ["harbour", "harbour"], ["library", "library"]], def: "clinic" }, { k: "by", type: "seg", label: "Shortest by", opts: [["hops", "fewest roads"], ["minutes", "fewest minutes"]], def: "hops" }],
  run(p) {
    const g = grTown(), steps = [], to = p.to;
    const view = (o = {}) => {
      const on = /* @__PURE__ */ new Set();
      if (o.path) for (let i = 1; i < o.path.length; i++) on.add([o.path[i - 1], o.path[i]].sort().join("|"));
      return { html: grScene({
        pos: GR_TOWN,
        nodes: Object.keys(GR_TOWN).map((id) => ({ id, cls: "k-place " + (id === "home" ? "me" : id === to ? "goal " : "") + (o.node && o.node[id] || ""), badge: o.badge && o.badge[id] != null ? o.badge[id] : null })),
        edges: GR_ROADS.map(([a, b, m]) => ({ a, b, dir: false, t: m + " min", cls: on.has([a, b].sort().join("|")) ? "path" : o.edge && o.edge[[a, b].sort().join("|")] || "" })),
        legend: [["l-me", "home"], ["l-h1", "reached"], ["l-front", "just reached"], ["l-path", "route found"]]
      }) };
    };
    steps.push({ note: `Ten places and ${GR_ROADS.length} roads, each with the minutes it takes. Find the shortest way from home to the ${to}. "Shortest" can mean fewest roads or fewest minutes.`, view: view() });
    let route;
    if (p.by === "hops") {
      const r = g.bfs("home", "ROAD", 9, "both"), node = {}, badge = { home: 0 };
      for (let h = 1; h < r.layers.length; h++) {
        r.layers[h - 1].forEach((x) => node[x] = "h1");
        r.layers[h].forEach((x) => {
          node[x] = "front";
          badge[x] = h;
        });
        const edge = {};
        r.layers[h].forEach((x) => edge[[x, r.parent.get(x)].sort().join("|")] = "on");
        const hit = r.layers[h].includes(to);
        steps.push({ note: `Breadth-first, ring ${h}: every place one more road away. New: ${r.layers[h].join(", ")}.${hit ? ` The ${to} is in this ring, so ${h} roads is the fewest possible.` : ""}`, view: view({ node: Object.assign({}, node), badge: Object.assign({}, badge), edge }), metrics: [["Ring", h], ["Places reached", Object.keys(badge).length]] });
        if (hit) break;
      }
      route = g.path("home", to, "ROAD", "both");
    } else {
      const r = g.dijkstra("home", "minutes", "ROAD"), node = {}, badge = {};
      for (const s of r.order) {
        node[s.n] = "h1";
        s.relaxed.forEach((x) => {
          if (node[x] !== "h1") node[x] = "front";
        });
        [...r.order.slice(0, r.order.indexOf(s) + 1)].forEach((x) => badge[x.n] = x.d);
        const edge = {};
        if (s.n !== "home") edge[[s.n, r.parent.get(s.n)].sort().join("|")] = "on";
        steps.push({
          note: s.n === "home" ? "Dijkstra: home is 0 minutes away. Look at its roads and note how long each neighbour takes to reach." : `The closest place not yet settled is the ${s.n}, ${s.d} minutes away: nothing can beat that now. Check its roads for quicker ways to its neighbours.${s.n === to ? " That is the goal." : ""}`,
          view: view({ node: Object.assign({}, node), badge: Object.assign({}, badge), edge }),
          metrics: [["Settled", `${r.order.indexOf(s) + 1} of 10`], ["Minutes to here", s.d]]
        });
        if (s.n === to) break;
      }
      route = r.path(to);
    }
    const bh = g.path("home", to, "ROAD", "both"), bm = g.dijkstra("home", "minutes", "ROAD").path(to);
    steps.push({
      note: `Route: ${route.join(" → ")}: ${grPl(route.length - 1, "road")}, ${grMins(route)} minutes. ${p.by === "hops" ? grMins(bm) < grMins(route) ? `Fewest roads is not fastest: ${bm.join(" → ")} takes ${grMins(bm)} minutes over ${bm.length - 1} roads.` : "Here the fewest roads is also the fastest." : bh.length < route.length ? `It uses more roads than the ${bh.length - 1}-road route (${bh.join(" → ")}, ${grMins(bh)} minutes), but it is quicker.` : "Here the fastest route also has the fewest roads."}`,
      view: view({ path: route }),
      kind: "ok",
      log: [[p.by === "hops" ? `MATCH p = shortestPath((:Place {name: 'home'})-[:ROAD*]-(:Place {name: '${to}'}))
RETURN [n IN nodes(p) | n.name], length(p)` : `// weighted: a library procedure, for example Neo4j GDS
CALL gds.shortestPath.dijkstra.stream('town', {sourceNode: home, targetNode: ${to}, relationshipWeightProperty: 'minutes'})`, route.join(" → ")]],
      metrics: [["Fewest roads", `${bh.length - 1} roads, ${grMins(bh)} min`], ["Fewest minutes", `${bm.length - 1} roads, ${grMins(bm)} min`, "ok"]],
      deep: "Cypher's shortestPath counts relationships only. Weighted shortest paths (minutes, cost, distance) need Dijkstra or A*, which graph databases provide as library procedures rather than in the core pattern language."
    });
    return { steps };
  },
  draw: grDraw
};
var GR_BUY = { ana: ["tent", "stove", "bottle"], ben: ["tent", "stove", "lamp", "bottle"], cy: ["tent", "boots", "bottle"], dee: ["stove", "lamp", "mug", "bottle"], eli: ["boots", "map", "bottle"], fay: ["tent", "map", "mug", "bottle"], gus: ["boots", "map", "bottle"] };
var GR_PROD = ["tent", "stove", "lamp", "boots", "map", "mug", "bottle"];
var GR_SPOS = Object.assign({}, ...Object.keys(GR_BUY).map((c, i) => ({ [c]: [90 + i * 137, 70] })), ...GR_PROD.map((x, i) => ({ [x]: [90 + i * 137, 400] })));
NQ_SIMS["gr-recommend"] = {
  title: '"People who bought this also bought"',
  engine: "graph",
  controls: [{ k: "who", type: "select", label: "Recommend for", opts: Object.keys(GR_BUY).map((x) => [x, x]), def: "ana" }, { k: "rank", type: "seg", label: "Score each path", opts: [["count", "count every path"], ["weight", "÷ buyers of the shared item"]], def: "count" }],
  run(p) {
    const g = new NqGraph();
    Object.keys(GR_BUY).forEach((c) => g.addNode(c, "Customer"));
    GR_PROD.forEach((x) => g.addNode(x, "Product"));
    Object.entries(GR_BUY).forEach(([c, xs]) => xs.forEach((x) => g.addEdge(c, "BOUGHT", x)));
    const me = p.who, mine = g.nbrs(me, "BOUGHT", "out"), steps = [], buyers = (x) => g.nbrs(x, "BOUGHT", "in").length;
    const E = (o = {}) => g.edges.map((e) => ({ a: e.a, b: e.b, cls: o[e.a + ">" + e.b] || "" }));
    const draw = (n, e, below) => ({ html: grScene({ pos: GR_SPOS, nodes: [...Object.keys(GR_BUY).map((id) => ({ id, cls: "k-person " + (n[id] || "dim") })), ...GR_PROD.map((id) => ({ id, cls: "k-prod " + (n[id] || "dim"), badge: id === "bottle" ? `${buyers(id)} buyers` : null }))], edges: E(e), below }) });
    steps.push({ note: `${Object.keys(GR_BUY).length} customers and the products they BOUGHT. Recommend something for ${me}.`, view: draw(Object.fromEntries([...Object.keys(GR_BUY), ...GR_PROD].map((x) => [x, x === me ? "me" : ""])), {}) });
    const n1 = { [me]: "me" }, e1 = {};
    mine.forEach((x) => {
      n1[x] = "h1";
      e1[me + ">" + x] = "on";
    });
    steps.push({ note: `Hop 1: what ${me} bought: ${mine.join(", ")}.`, view: draw(n1, e1), metrics: [["Edges read", mine.length]] });
    const paths = [];
    mine.forEach((x) => g.nbrs(x, "BOUGHT", "in").filter((c) => c !== me).forEach((c) => paths.push({ x, c })));
    const others = [...new Set(paths.map((q) => q.c))], n2 = Object.assign({}, n1), e2 = Object.assign({}, e1);
    paths.forEach((q) => {
      n2[q.c] = "h2";
      e2[q.c + ">" + q.x] = "on";
    });
    steps.push({ note: `Hop 2: everyone else who bought one of those: ${others.join(", ")}. ${me} shares the bottle with ${paths.filter((q) => q.x === "bottle").length} of them, because nearly everybody buys a bottle.`, view: draw(n2, e2), metrics: [["Edges read", mine.length + paths.length]] });
    const sc = /* @__PURE__ */ new Map(), via = /* @__PURE__ */ new Map();
    let read = mine.length + paths.length;
    paths.forEach((q) => g.nbrs(q.c, "BOUGHT", "out").forEach((y) => {
      read++;
      if (mine.includes(y)) return;
      const w = p.rank === "count" ? 1 : 1 / buyers(q.x);
      sc.set(y, (sc.get(y) || 0) + w);
      via.set(y, (via.get(y) || 0) + 1);
    }));
    const rank = [...sc.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
    const n3 = Object.assign({}, n2), e3 = Object.assign({}, e2);
    rank.forEach(([y], i) => n3[y] = i === 0 ? "top" : "h3");
    paths.forEach((q) => g.nbrs(q.c, "BOUGHT", "out").forEach((y) => {
      if (!mine.includes(y)) e3[q.c + ">" + y] = rank[0] && y === rank[0][0] ? "path" : "on";
    }));
    const fmt = (v) => p.rank === "count" ? String(v) : v.toFixed(2);
    steps.push({
      note: `Hop 3: what those customers bought that ${me} hasn't. Each path customer → product → customer → product is one vote${p.rank === "weight" ? ", worth 1 ÷ (buyers of the product in the middle), so a path through the bottle counts for little" : ""}. Top pick: <b>${rank[0][0]}</b>${rank[1] && Math.abs(rank[1][1] - rank[0][1]) < 1e-9 ? `, tied with ${rank[1][0]} (ties go alphabetically)` : ""}.`,
      view: draw(n3, e3, grList("Recommendations", rank.map(([y, s], i) => ({ cls: i === 0 ? "top" : "", k: "rec-" + y, html: `<b>${y}</b><em>${fmt(s)}</em><small>${grPl(via.get(y), "path")}</small>` })))),
      kind: "ok",
      log: [[`MATCH (me:Customer {name: '${me}'})-[:BOUGHT]->(x)<-[:BOUGHT]-(other)-[:BOUGHT]->(rec)
WHERE NOT (me)-[:BOUGHT]->(rec)
${p.rank === "count" ? "RETURN rec.name, count(*) AS score" : "WITH rec, x, COUNT { (x)<-[:BOUGHT]-() } AS buyers\nRETURN rec.name, sum(1.0 / buyers) AS score"}
ORDER BY score DESC`, rank.map(([y, s]) => `${y}  ${fmt(s)}`).join("\n")]],
      metrics: [["Top pick", rank[0][0], "ok"], ["Paths counted", paths.reduce((s, q) => s + g.nbrs(q.c, "BOUGHT", "out").filter((y) => !mine.includes(y)).length, 0)], ["Edges read", read]],
      deep: "Counting raw paths lets popular items (here the bottle) connect everyone to everything. Dividing by how popular the shared item is, as in resource allocation or inverse-frequency weighting, makes rarer shared tastes count for more."
    });
    return { steps };
  },
  draw: grDraw
};
var GR_ACCTS = ["101", "102", "103", "104", "105", "106", "107", "108", "109", "110"];
var GR_IDS = { "device D1": ["device", ["101", "102", "103"]], "card C1": ["card", ["103", "104"]], "phone P1": ["phone", ["106", "107"]], "address A1": ["address", ["107", "108"]], "device D2": ["device", ["108", "109"]], "card C2": ["card", ["105", "110"]] };
var GR_APOS = Object.assign(
  {},
  ...["101", "102", "103", "104", "106", "107", "108", "109", "105", "110"].map((a, i) => ({ [a]: [60 + i * 98, 70] })),
  { "device D1": [158, 400], "card C1": [305, 300], "phone P1": [452, 300], "address A1": [550, 410], "device D2": [648, 300], "card C2": [893, 360] }
);
NQ_SIMS["gr-fraud"] = {
  title: "Fraud rings hide in shared details",
  engine: "graph",
  controls: [{ k: "link", type: "seg", label: "Link accounts by", opts: [["device", "device"], ["device_card", "device or card"], ["all", "device, card, phone or address"]], def: "all" }, { k: "min", type: "range", label: "Flag groups of at least", min: 2, max: 4, def: 3 }],
  run(p) {
    const types = { device: ["device"], device_card: ["device", "card"], all: ["device", "card", "phone", "address"] }[p.link];
    const g = new NqGraph();
    GR_ACCTS.forEach((a) => g.addNode(a, "Account"));
    const ids = Object.entries(GR_IDS).filter(([, [t]]) => types.includes(t));
    ids.forEach(([id, [t, as]]) => {
      g.addNode(id, t);
      as.forEach((a) => g.addEdge(a, "USES", id));
    });
    const comps = g.components().map((c) => ({ all: c, accts: c.filter((x) => GR_ACCTS.includes(x)).sort() })).filter((c) => c.accts.length).sort((a, b) => b.accts.length - a.accts.length || (a.accts[0] < b.accts[0] ? -1 : 1));
    const steps = [], groupOf = {};
    const draw = (o = {}) => ({ html: grScene({
      pos: GR_APOS,
      nodes: [...GR_ACCTS.map((id) => ({ id, t: id, cls: "k-acct " + (o.n && o.n[id] || "") })), ...ids.map(([id]) => ({ id, cls: "k-id " + (o.n && o.n[id] || "") }))],
      edges: g.edges.map((e2) => ({ a: e2.a, b: e2.b, cls: o.e && o.e[e2.b] || "" })),
      legend: [["l-acct", "account"], ["l-id", "shared detail"], ["l-flag", "possible ring"]],
      below: o.below
    }) });
    steps.push({ note: `Ten new accounts. On their own each looks fine. Link each account to the ${types.length > 1 ? types.slice(0, -1).join(", ") + " and " + types[types.length - 1] : types[0]} details it used (details used by only one account link nobody, so they aren't drawn).`, view: draw(), metrics: [["Accounts", 10], ["Shared details", ids.length]] });
    const n = {}, e = {};
    let flagged = 0;
    comps.filter((c) => c.accts.length > 1).forEach((c, i) => {
      const gi = "g" + i % 4, ring = c.accts.length >= p.min;
      if (ring) flagged++;
      c.all.forEach((x) => {
        n[x] = gi + (ring ? " flag" : "");
        e[x] = gi;
        groupOf[x] = i;
      });
      steps.push({
        note: `Start at account ${c.accts[0]} and follow every shared detail, then every account using it, until nothing new turns up: ${c.accts.map((a) => "acct " + a).join(", ")} through ${c.all.filter((x) => !GR_ACCTS.includes(x)).join(", ")}. ${ring ? `${c.accts.length} accounts: flag as a possible ring.` : `${c.accts.length} accounts: below the threshold of ${p.min}, maybe a family.`}`,
        view: draw({ n: Object.assign({}, n), e: Object.assign({}, e) }),
        kind: ring ? "fail" : "",
        metrics: [["Group size", c.accts.length], ["Rings flagged", flagged, flagged ? "bad" : ""]]
      });
    });
    const single = comps.filter((c) => c.accts.length === 1).map((c) => c.accts[0]);
    steps.push({
      note: `${grPl(flagged, "ring")} flagged. ${single.length ? `${grPl(single.length, "account")} share${single.length === 1 ? "s" : ""} nothing with anyone (${single.join(", ")}). ` : "Every account shares something with another. "}${p.link !== "all" ? "Link by more kinds of detail and separate pieces can join into one ring." : "Linking by every detail joined pieces that no single detail connects: 106 and 109 share nothing directly."}`,
      view: draw({ n, e, below: grList("Groups", comps.filter((c) => c.accts.length > 1).map((c) => ({ cls: c.accts.length >= p.min ? "bad" : "", html: `${c.accts.map((a) => "acct " + a).join(", ")}<small>${c.accts.length >= p.min ? "ring" : "ok"}</small>` }))) }),
      kind: flagged ? "fail" : "ok",
      log: [[`MATCH (a:Account)-[:USES]->(d)<-[:USES]-(b:Account)
// then group connected accounts, for example with GDS weakly connected components
CALL gds.wcc.stream('accounts') YIELD nodeId, componentId`, `${comps.filter((c) => c.accts.length > 1).length} groups of 2+, ${flagged} of ${p.min}+`]],
      metrics: [["Rings flagged", flagged, flagged ? "bad" : "ok"], ["Largest group", comps[0].accts.length], ["Accounts alone", single.length]],
      deep: "This is connected components: a breadth-first walk that ignores direction. Banks run it over millions of accounts; the hard part is choosing which shared details count, since a shared office address or a public Wi-Fi device can link innocent people."
    });
    return { steps };
  },
  draw: grDraw
};
var GR_FANS = 1e4;
var GR_SN_POS = { you: [110, 235], ana: [270, 80], ben: [310, 185], cy: [270, 390], dee: [160, 420], eli: [160, 60], fay: [450, 50], gus: [470, 150], hal: [470, 320], ivy: [450, 420], jo: [330, 440], kai: [330, 30], star: [700, 260] };
var GR_SN_FRIEND = [["you", "ana"], ["you", "ben"], ["you", "cy"], ["you", "dee"], ["you", "eli"], ["ana", "fay"], ["ana", "kai"], ["ben", "gus"], ["ben", "hal"], ["cy", "ivy"], ["cy", "jo"], ["dee", "jo"], ["eli", "kai"]];
NQ_SIMS["gr-supernode"] = {
  title: "One celebrity can swamp a query",
  engine: "graph",
  controls: [{ k: "rule", type: "seg", label: "Traverse", opts: [["any", "every relationship"], ["friend", "FRIEND only"], ["cap", "skip nodes over 1,000 links"]], def: "any" }],
  run(p) {
    const g = new NqGraph();
    Object.keys(GR_SN_POS).forEach((x) => g.addNode(x, x === "star" ? "Celebrity" : "Person"));
    GR_SN_FRIEND.forEach(([a, b]) => g.addEdge(a, "FRIEND", b));
    for (let i = 0; i < GR_FANS; i++) {
      g.addNode("fan" + i, "Person");
      g.addEdge("fan" + i, "FOLLOWS", "star");
    }
    g.addEdge("you", "FOLLOWS", "star");
    g.addEdge("ben", "FOLLOWS", "star");
    const type = p.rule === "friend" ? "FRIEND" : null, steps = [];
    const dist = /* @__PURE__ */ new Map([["you", 0]]), layers = [["you"]];
    let read = 0;
    const skipped = [], reads = [];
    for (let h = 0; h < 2; h++) {
      const next = [];
      let r = 0;
      for (const n of layers[h]) {
        if (p.rule === "cap" && g.degree(n) > 1e3) {
          skipped.push(n);
          continue;
        }
        for (const { to } of g.hop(n, type, "both")) {
          r++;
          if (!dist.has(to)) {
            dist.set(to, h + 1);
            next.push(to);
          }
        }
      }
      read += r;
      reads.push(r);
      layers.push(next);
    }
    const fans = [...dist.keys()].filter((x) => x.startsWith("fan")).length;
    const fan = (lit) => {
      let s = "";
      for (let i = 0; i < 60; i++) {
        const a = -1.1 + i * 2.2 / 59, r = 190 + i % 3 * 20;
        const x = GR_F(700 + Math.cos(a) * r), y = GR_F(260 + Math.sin(a) * r);
        s = `<line class="gr-fanl${lit ? " on" : ""}" x1="${x}" y1="${y}" x2="700" y2="260"/>` + s + `<circle class="gr-fan${lit ? " on" : ""}" cx="${x}" cy="${y}" r="5"/>`;
      }
      return s + `<text class="gr-cap" x="990" y="22" text-anchor="end">60 of ${GR_FANS.toLocaleString("en-US")} followers drawn</text>`;
    };
    const draw = (h, o = {}) => {
      const lay = /* @__PURE__ */ new Map();
      layers.slice(0, h + 1).forEach((L, i) => L.forEach((x) => lay.set(x, i)));
      const cls = (id) => id === "you" ? "me" : lay.has(id) ? "h" + lay.get(id) : "";
      return { html: grScene({
        pos: GR_SN_POS,
        nodes: Object.keys(GR_SN_POS).map((id) => ({ id, cls: (id === "star" ? "k-star " : "") + cls(id) + (id === "star" && skipped.includes("star") && h === 2 ? " capped" : ""), badge: id === "star" ? `${g.degree("star").toLocaleString("en-US")} links` : null })),
        edges: [...GR_SN_FRIEND.map(([a, b]) => ({ a, b, dir: false, cls: lay.has(a) && lay.has(b) && Math.abs(lay.get(a) - lay.get(b)) === 1 ? "on" : "" })), { a: "you", b: "star", cls: "t-FOLLOWS" + (lay.get("star") === 1 ? " on" : "") }, { a: "ben", b: "star", cls: "t-FOLLOWS" }],
        svg: fan(o.fans),
        legend: [["l-me", "you"], ["l-h1", "1 hop"], ["l-h2", "2 hops"], ["l-follows", "FOLLOWS"]]
      }) };
    };
    steps.push({ note: `You, your friends, their friends, and one celebrity you follow. The celebrity has ${GR_FANS.toLocaleString("en-US")} followers: a <b>supernode</b>. Query: everyone within 2 hops, for "people you may know".`, view: draw(0), log: [[p.rule === "friend" ? `MATCH (you:Person {name: 'you'})-[:FRIEND*1..2]-(p)
RETURN count(DISTINCT p)` : `MATCH (you:Person {name: 'you'})-[*1..2]-(p)
${p.rule === "cap" ? "// skip any node with more than 1,000 relationships\n" : ""}RETURN count(DISTINCT p)`, ""]] });
    steps.push({ note: `Hop 1 reads your ${reads[0]} relationships: ${layers[1].filter((x) => x !== "star").join(", ")}${layers[1].includes("star") ? " and the celebrity" : ""}.`, view: draw(1), metrics: [["Edges read", reads[0]], ["Reached", layers[1].length]] });
    const blew = layers[1].includes("star") && !skipped.includes("star");
    steps.push({
      note: blew ? `Hop 2 expands every node reached, the celebrity included: ${reads[1].toLocaleString("en-US")} edges read, reaching ${fans.toLocaleString("en-US")} strangers who merely follow the same person.` : skipped.includes("star") ? `Hop 2 expands your friends but skips the celebrity, whose ${g.degree("star").toLocaleString("en-US")} links are over the cap: ${reads[1]} edges read.` : `Hop 2 follows only FRIEND relationships, so the celebrity is never reached: ${reads[1]} edges read.`,
      view: draw(2, { fans: blew }),
      kind: blew ? "fail" : "ok",
      metrics: [["Edges read (hop 2)", reads[1].toLocaleString("en-US"), blew ? "bad" : "ok"], ["People reached", (dist.size - 1).toLocaleString("en-US")]]
    });
    const fr = g.bfs("you", "FRIEND", 2, "both");
    const frRead = fr.layers.slice(0, 2).reduce((s, L) => s + L.reduce((t, x) => t + g.nbrs(x, "FRIEND", "both").length, 0), 0);
    const real = [...dist.keys()].filter((x) => x !== "you" && x !== "star" && !x.startsWith("fan")).length;
    steps.push({
      note: `${blew ? `${(dist.size - 1).toLocaleString("en-US")} "people you may know", of whom ${real} are your actual friends and their friends. The same question over FRIEND relationships reads ${frRead} edges; one supernode made it ${read.toLocaleString("en-US")}.` : `${real} people found, all real friends or friends of friends${dist.has("star") ? ", plus the celebrity (reached, but not expanded)" : ""}, with ${read} edges read in total.`}`,
      view: draw(2, { fans: blew }),
      kind: blew ? "fail" : "ok",
      metrics: [["Edges read", read.toLocaleString("en-US"), blew ? "bad" : "ok"], ["People found", (dist.size - 1).toLocaleString("en-US")], ["Friends and friends of friends", real]],
      deep: "Fixes in real systems: give relationships specific types and traverse only the type you mean; check a node's degree before expanding it; or model fans differently (for example a counter on the celebrity plus FOLLOWS edges read only when needed)."
    });
    return { steps };
  },
  draw: grDraw
};
var GR_WEB = { home: [110, 220], about: [110, 420], blog: [340, 90], post1: [560, 40], post2: [560, 200], shop: [340, 330], help: [560, 400] };
var GR_WEB_LINKS = [["home", "about"], ["home", "blog"], ["home", "shop"], ["about", "home"], ["blog", "post1"], ["blog", "post2"], ["blog", "home"], ["post1", "post2"], ["post1", "shop"], ["post2", "blog"], ["shop", "help"], ["shop", "home"], ["help", "home"]];
var GR_FARM = { promo: [800, 230], s1: [920, 70], s2: [960, 180], s3: [960, 290], s4: [920, 400], s5: [740, 420] };
NQ_SIMS["gr-pagerank"] = {
  title: "PageRank: important pages get links from important pages",
  engine: "graph",
  controls: [{ k: "d", type: "seg", label: "Damping", opts: [["0.85", "0.85"], ["0.5", "0.5"]], def: "0.85" }, { k: "farm", type: "seg", label: "Link farm", opts: [["off", "off"], ["on", "on"]], def: "off" }],
  run(p) {
    const d = +p.d, g = new NqGraph(), pos = p.farm === "on" ? Object.assign({}, GR_WEB, GR_FARM) : Object.fromEntries(Object.entries(GR_WEB).map(([k, [x, y]]) => [k, [x + 170, y]]));
    Object.keys(pos).forEach((x) => g.addNode(x, "Page"));
    GR_WEB_LINKS.forEach(([a, b]) => g.addEdge(a, "LINKS", b));
    if (p.farm === "on") ["s1", "s2", "s3", "s4", "s5"].forEach((s) => {
      g.addEdge(s, "LINKS", "promo");
      g.addEdge("promo", "LINKS", s);
    });
    const hist = g.pagerank(d, 40, "LINKS"), N = g.nodes.size, steps = [];
    const view = (it, o = {}) => {
      const r = hist[it], best = [...r.entries()].sort((a, b) => b[1] - a[1])[0][0];
      return { html: grScene({
        pos,
        nodes: Object.keys(pos).map((id) => ({ id, cls: "k-page" + (id === best ? " top" : "") + (GR_FARM[id] ? " farm" : ""), s: Math.sqrt(r.get(id) * N), badge: (100 * r.get(id)).toFixed(1) + "%" })),
        edges: g.edges.map((e) => ({ a: e.a, b: e.b, cls: GR_FARM[e.a] || GR_FARM[e.b] ? "farm" : "" })),
        below: o.below
      }) };
    };
    const top = (it) => [...hist[it].entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
    steps.push({ note: `${N} pages and their links. Start by giving every page the same share of importance: 1/${N} = ${(100 / N).toFixed(1)}% each.`, view: view(0), metrics: [["Pages", N], ["Links", g.edges.length]] });
    const delta = (it) => Math.max(...[...hist[it].keys()].map((k) => Math.abs(hist[it].get(k) - hist[it - 1].get(k))));
    [1, 2, 3, 5, 10, 40].forEach((it) => steps.push({
      note: it === 1 ? `Round 1: each page hands ${Math.round(d * 100)}% of its share out equally along its links; the other ${Math.round((1 - d) * 100)}% is spread over all pages (a reader who jumps to a random page). Pages with many incoming links grow.` : it === 40 ? `After 40 rounds the shares have stopped moving. Most important: <b>${top(it)[0][0]}</b>, then ${top(it)[1][0]} and ${top(it)[2][0]}.` : delta(it) < 5e-5 ? `Round ${it}: the shares have almost stopped moving (the biggest change is under 0.01 points).` : `Round ${it}: shares keep flowing along links. The biggest change this round was ${(100 * delta(it)).toFixed(2)} points.`,
      view: view(it, it === 40 ? { below: grList("Ranking", top(it).slice(0, 5).map(([k, v], i) => ({ cls: i === 0 ? "top" : "", k: "pr-" + k, html: `<b>${k}</b><em>${(100 * v).toFixed(1)}%</em>` }))) } : {}),
      kind: it === 40 ? "ok" : "",
      metrics: [["Round", it], ["Leader", `${top(it)[0][0]} ${(100 * top(it)[0][1]).toFixed(1)}%`], ["Biggest change", (100 * delta(it)).toFixed(3) + " pts"]]
    }));
    const pr = hist[40];
    steps.push({
      note: p.farm === "on" ? `The link farm: five junk pages link to promo and promo links back, so importance circles inside the farm. promo ends at ${(100 * pr.get("promo")).toFixed(1)}% with no link from a real page${pr.get("promo") > pr.get("shop") ? ", ahead of the shop" : ""}. Search engines add defences on top of PageRank for this.` : `Damping ${d}: ${d === 0.5 ? "half of every share is spread evenly, so the ranking flattens: the gap between first and last is smaller." : "the usual setting. Shares follow links strongly, so well-linked pages stand out."} Gap between first and last: ${(100 * (top(40)[0][1] - top(40)[N - 1][1])).toFixed(1)} points.`,
      view: view(40),
      kind: p.farm === "on" && pr.get("promo") > pr.get("shop") ? "fail" : "ok",
      log: [[`CALL gds.pageRank.stream('web', {dampingFactor: ${d}, maxIterations: 40})
YIELD nodeId, score`, top(40).slice(0, 4).map(([k, v]) => `${k}  ${v.toFixed(4)}`).join("\n")]],
      metrics: [["Leader", top(40)[0][0], "ok"], ["Sum of all shares", [...pr.values()].reduce((s, x) => s + x, 0).toFixed(4)], ...p.farm === "on" ? [["promo", (100 * pr.get("promo")).toFixed(1) + "%", "bad"]] : []],
      deep: "This is the power iteration from the original PageRank paper by Brin and Page, checked against NetworkX's pagerank. Graph analytics libraries (Neo4j GDS, Spark GraphFrames, NetworkX) run it over millions of nodes; it is batch analytics, not a per-request query."
    });
    return { steps };
  },
  draw: grDraw
};
var GR_CITY = { north: ["ana", "ben", "cy", "dee", "eli", "fay", "gus", "hal"], south: ["ivy", "jo", "kai", "lea", "max", "ned", "ola", "pia"] };
var GR_SHPOS = { ana: [70, 90], ben: [220, 50], cy: [370, 100], dee: [120, 240], eli: [290, 220], fay: [420, 280], gus: [90, 400], hal: [260, 410], ivy: [600, 70], jo: [760, 50], kai: [920, 110], lea: [580, 230], max: [740, 210], ned: [900, 280], ola: [620, 410], pia: [800, 400] };
var GR_SHE = [
  ["ana", "ben"],
  ["ana", "dee"],
  ["ben", "cy"],
  ["ben", "eli"],
  ["cy", "eli"],
  ["cy", "fay"],
  ["dee", "eli"],
  ["dee", "gus"],
  ["eli", "hal"],
  ["fay", "hal"],
  ["gus", "hal"],
  ["ivy", "jo"],
  ["ivy", "lea"],
  ["jo", "kai"],
  ["jo", "max"],
  ["kai", "ned"],
  ["lea", "max"],
  ["lea", "ola"],
  ["max", "ned"],
  ["max", "pia"],
  ["ned", "pia"],
  ["ola", "pia"],
  ["cy", "ivy"],
  ["fay", "lea"],
  ["hal", "ola"]
];
NQ_SIMS["gr-shard"] = {
  title: "Splitting a graph over two machines",
  engine: "graph",
  controls: [{ k: "split", type: "seg", label: "Place people by", opts: [["hash", "hash of the name"], ["city", "city"]], def: "hash" }, { k: "who", type: "select", label: "Friends of friends of", opts: Object.keys(GR_SHPOS).map((x) => [x, x]), def: "eli" }],
  run(p) {
    const g = new NqGraph();
    Object.keys(GR_SHPOS).forEach((x) => g.addNode(x, "Person"));
    GR_SHE.forEach(([a, b]) => g.addEdge(a, "FRIEND", b));
    const mach = {};
    Object.keys(GR_SHPOS).forEach((x) => mach[x] = p.split === "city" ? GR_CITY.north.includes(x) ? 0 : 1 : nqMurmur3(x) < 0n ? 0 : 1);
    const cut = GR_SHE.filter(([a, b]) => mach[a] !== mach[b]), steps = [];
    const under = `<rect class="gr-m0" x="4" y="4" width="492" height="462" rx="12"/><rect class="gr-m1" x="504" y="4" width="492" height="462" rx="12"/><text class="gr-cap" x="16" y="458">north</text><text class="gr-cap" x="984" y="458" text-anchor="end">south</text>`;
    const draw = (o = {}) => ({ html: grScene({
      pos: GR_SHPOS,
      under,
      nodes: Object.keys(GR_SHPOS).map((id) => ({ id, cls: (o.m ? "m" + mach[id] + " " : "") + (o.n && o.n[id] || "") })),
      edges: GR_SHE.map(([a, b]) => ({ a, b, dir: false, cls: (o.cut && mach[a] !== mach[b] ? "cut " : "") + (o.e && o.e[[a, b].sort().join("|")] || "") })),
      legend: o.m ? [["l-m0", "machine 1"], ["l-m1", "machine 2"], ["l-cut", "friendship across machines"]] : null
    }) });
    steps.push({ note: `${Object.keys(GR_SHPOS).length} people in two cities. Most friendships stay inside a city; ${GR_SHE.filter(([a, b]) => GR_CITY.north.includes(a) !== GR_CITY.north.includes(b)).length} cross between them. The graph is too big for one machine (pretend), so split it over two.`, view: draw() });
    steps.push({
      note: p.split === "hash" ? `Place each person by the Murmur3 token of their name, as a two-node Cassandra ring would: negative tokens on machine 1, the rest on machine 2. That gives ${Object.values(mach).filter((x) => x === 0).length} and ${Object.values(mach).filter((x) => x === 1).length} people, and neighbours land wherever their hash says.` : "Place each person by city: the north on machine 1, the south on machine 2. Friends mostly end up together.",
      view: draw({ m: true }),
      metrics: [["Machine 1", `${Object.values(mach).filter((x) => x === 0).length} people`], ["Machine 2", `${Object.values(mach).filter((x) => x === 1).length} people`]]
    });
    steps.push({ note: `${cut.length} of ${GR_SHE.length} friendships now join people on different machines (red). Every time a query walks one, it waits for a network round trip.`, view: draw({ m: true, cut: true }), kind: cut.length > 6 ? "stale" : "ok", metrics: [["Cut friendships", `${cut.length} of ${GR_SHE.length}`, cut.length > 6 ? "bad" : "ok"]] });
    const r = g.bfs(p.who, "FRIEND", 2, "both");
    let cross = 0, hops = 0;
    const e = {}, n = { [p.who]: "me" };
    r.layers.slice(0, 2).forEach((L) => L.forEach((x) => g.nbrs(x, "FRIEND", "both").forEach((y) => {
      hops++;
      const k = [x, y].sort().join("|");
      if (mach[x] !== mach[y]) {
        cross++;
        e[k] = "cut on";
      } else if (!e[k]) e[k] = "on";
    })));
    r.layers[1].forEach((x) => n[x] = n[x] || "h1");
    (r.layers[2] || []).forEach((x) => n[x] = "h2");
    let all = 0, allX = 0;
    Object.keys(GR_SHPOS).forEach((s) => {
      const b = g.bfs(s, "FRIEND", 2, "both");
      b.layers.slice(0, 2).forEach((L) => L.forEach((x) => g.nbrs(x, "FRIEND", "both").forEach((y) => {
        all++;
        if (mach[x] !== mach[y]) allX++;
      })));
    });
    steps.push({
      note: `Friends of friends of ${p.who}: ${grPl(hops, "edge")} walked, ${cross} of them across machines. Over every person's friends-of-friends query, ${allX} of ${all} edge walks (${Math.round(100 * allX / all)}%) cross the network.`,
      view: draw({ m: true, cut: true, e, n }),
      kind: allX / all > 0.2 ? "stale" : "ok",
      metrics: [["Cross-machine hops here", `${cross} of ${hops}`, cross ? "bad" : "ok"], ["All such queries", `${Math.round(100 * allX / all)}% cross`, allX / all > 0.2 ? "bad" : "ok"], ["Cut friendships", cut.length]],
      deep: 'Hashing spreads load evenly but ignores who is connected to whom. Splitting by community (a city, a tenant, a region) keeps most edges local; finding good splits in general is the hard "graph partitioning" problem. Many graph databases scale reads with full copies on each replica instead of splitting one graph.'
    });
    return { steps };
  },
  draw: grDraw
};

// src/js/42-nosql-page.js
import { $ as $3, esc as esc7, lrMark, lrRing, store as store4 } from "lr-shell";
import { lrSteps } from "lr-shell";
import { PAGES, mode as mode3, setMode as setMode3 } from "lr-shell";
import { sqInline as sqInline2 } from "lr-shell";
import { lrAreaBack, lrTrack } from "lr-shell";
import { routeSync as routeSync3 } from "lr-shell";

// src/js/42a-nosql-play.js
import { $, esc as esc4, store } from "lr-shell";
var np = { eng: "mongo", db: {}, out: [], hl: null };
var NP_ENG = [["mongo", "MongoDB", "doc"], ["redis", "Redis", "redis"], ["ddb", "DynamoDB", "ddb"]];
var NP_MAX_SHOW = 20;
var NP_ORDERS = [
  [101, "ana", [[1, 2], [3, 1]], "shipped", "2025-01-14"],
  [102, "ben", [[4, 1]], "shipped", "2025-01-20"],
  [103, "cy", [[6, 2], [2, 1]], "paid", "2025-02-11"],
  [104, "ana", [[7, 1]], "pending", "2025-02-28"],
  [105, "sam", [[8, 3], [1, 1]], "shipped", "2025-03-02"],
  [106, "cy", [[3, 4]], "paid", "2025-03-15"],
  [107, "ben", [[6, 1], [8, 1]], "pending", "2025-03-22"],
  [108, "sam", [[4, 2]], "paid", "2025-03-30"]
];
function npMongo(tw) {
  const P = MG_PRODUCTS.map(nqClone), O = NP_ORDERS.map((o) => o.slice());
  if (tw) {
    P[0].price = 7;
    P[2].stock = 0;
    P[3].price = 39;
    P[5].cat = "herb";
    P[6].stock = 11;
    P[7].tags = ["kitchen"];
    P.push({ _id: 9, name: "Lavender", cat: "herb", price: 8, stock: 15, tags: ["outdoor", "pet-safe"], ratings: [{ user: "dee", stars: 4 }, { user: "ben", stars: 5 }] });
    O[1][3] = "paid";
    O[3][3] = "shipped";
    O[5][2] = [[3, 1], [9, 2]];
    O.push([109, "dee", [[9, 1], [5, 2]], "pending", "2025-04-02"]);
  }
  const products = new NqCollection("products");
  products.insertMany(P);
  const orders = new NqCollection("orders"), price = Object.fromEntries(P.map((p) => [p._id, p.price]));
  O.forEach(([id, user, items, status, day]) => orders.insertOne({ _id: id, user, items: items.map(([product, qty]) => ({ product, qty })), total: items.reduce((s, [p, q]) => s + price[p] * q, 0), status, placed: /* @__PURE__ */ new Date(day + "T10:00:00Z") }));
  return { colls: /* @__PURE__ */ new Map([["products", products], ["orders", orders]]) };
}
var NP_REDIS_SEED = ["SET page:home:views 120", "HSET user:ana name Ana plan pro city Leeds logins 4", "RPUSH cart:ana basil mint", "ZADD leaderboard 320 ana 280 ben 410 cy 150 sam", "SADD tags:basil kitchen pet-safe", "SADD tags:mint kitchen", "SET session:ana t-93f2 EX 600"];
var NP_REDIS_TWEAK = ["SET page:home:views 77", "HSET user:ana plan free logins 11", "HSET user:ben name Ben plan pro city York", "RPUSH cart:ana fern", "ZADD leaderboard 500 dee 90 ana", "SADD tags:basil outdoor", "SADD tags:mint pet-safe outdoor"];
function npRedis(tw) {
  const r = new NqRedis();
  [...NP_REDIS_SEED, ...tw ? NP_REDIS_TWEAK : []].forEach((l) => r.run(nqRSplit(l)));
  r.stats = { hits: 0, misses: 0, evicted: 0, expired: 0, cmds: 0 };
  r.events = [];
  return { r };
}
var NP_DDB_TWEAK = [{ customer: "dee", placed: "2025-01-30#o105", total: 55, status: "shipped" }, { customer: "dee", placed: "2025-03-11#o112b", total: 240, status: "pending" }, { customer: "ana", placed: "2025-03-28#o118", total: 66, status: "paid" }];
function npDdb(tw) {
  const t = ddOrders({ gsi: [{ name: "by-status", pk: "status", sk: "placed" }] });
  if (tw) {
    NP_DDB_TWEAK.forEach((x) => t.put(nqDdbClone(x)));
    const it = t.items.get(t.key({ customer: "cy", placed: "2025-02-11#o108" }));
    it.total = 95;
    it.status = "shipped";
    t.used = { rcu: 0, wcu: 0 };
  }
  return { t };
}
var NP_FRESH = { mongo: npMongo, redis: npRedis, ddb: npDdb };
function npDb(e) {
  if (!np.db[e]) np.db[e] = NP_FRESH[e]();
  return np.db[e];
}
var NP_EX = {
  mongo: [
    ["Find and sort", `// herbs under 6, cheapest first
db.products.find({ cat: "herb", price: { $lt: 6 } }, { name: 1, price: 1 }).sort({ price: 1 })`],
    ["Update", `db.products.updateOne({ name: "Fern" }, { $set: { stock: 12 }, $push: { tags: "restocked" } })
db.products.find({ name: "Fern" })`],
    ["Index and explain", `db.products.find({ cat: "plant" }).explain("executionStats")
db.products.createIndex({ cat: 1, price: 1 })
db.products.find({ cat: "plant" }).explain("executionStats")`],
    ["Aggregate", `// revenue per customer, biggest first
db.orders.aggregate([
  { $group: { _id: "$user", orders: { $sum: 1 }, spent: { $sum: "$total" } } },
  { $sort: { spent: -1 } }
])`],
    ["$lookup", `db.orders.aggregate([
  { $match: { _id: 103 } },
  { $unwind: "$items" },
  { $lookup: { from: "products", localField: "items.product", foreignField: "_id", as: "product" } },
  { $project: { qty: "$items.qty", name: { $arrayElemAt: ["$product.name", 0] } } }
])`]
  ],
  redis: [
    ["Counters", "INCR page:home:views\nINCRBY page:home:views 10\nGET page:home:views"],
    ["Leaderboard", "ZINCRBY leaderboard 200 sam\nZREVRANGE leaderboard 0 2 WITHSCORES\nZREVRANK leaderboard sam"],
    ["Expiry", "SET otp:ana 482913 EX 30\nTTL otp:ana\nsleep 31\nGET otp:ana"],
    ["Hash", "HGET user:ana plan\nHINCRBY user:ana logins 1\nHGETALL user:ana"],
    ["Sets", "SADD tags:thyme kitchen outdoor\nSINTER tags:basil tags:mint tags:thyme\nSMEMBERS tags:basil"]
  ],
  ddb: [
    ["Query a partition", `query({ KeyConditionExpression: "customer = :c", ExpressionAttributeValues: { ":c": "cy" } })`],
    ["Key range", `query({
  KeyConditionExpression: "customer = :c AND begins_with(placed, :m)",
  ExpressionAttributeValues: { ":c": "cy", ":m": "2025-03" }
})`],
    ["Scan vs query", `scan({ FilterExpression: "#s = :p", ExpressionAttributeNames: { "#s": "status" }, ExpressionAttributeValues: { ":p": "pending" } })
query({ IndexName: "by-status", KeyConditionExpression: "#s = :p", ExpressionAttributeNames: { "#s": "status" }, ExpressionAttributeValues: { ":p": "pending" } })`],
    ["Conditional write", `put({ Item: { customer: "ana", placed: "2025-04-01#o120", total: 22, status: "paid" }, ConditionExpression: "attribute_not_exists(placed)" })
put({ Item: { customer: "ana", placed: "2025-04-01#o120", total: 99, status: "paid" }, ConditionExpression: "attribute_not_exists(placed)" })`],
    ["Update", `update({
  Key: { customer: "ben", placed: "2025-03-02#o111" },
  UpdateExpression: "SET #s = :s ADD #t :x",
  ExpressionAttributeNames: { "#s": "status", "#t": "total" },
  ExpressionAttributeValues: { ":s": "shipped", ":x": 5 },
  ReturnValues: "ALL_NEW"
})`]
  ]
};
var NP_START = { mongo: NP_EX.mongo[0][1], redis: "GET page:home:views\nHGETALL user:ana\nZREVRANGE leaderboard 0 -1 WITHSCORES", ddb: NP_EX.ddb[0][1] };
var NP_HELP = {
  mongo: "mongosh syntax: db.<collection>.find / findOne / insertOne / insertMany / updateOne / updateMany / replaceOne / deleteOne / deleteMany / countDocuments / distinct / aggregate / createIndex / getIndexes / dropIndex / drop, with .sort() .limit() .skip() .count() .explain() after find. Also show collections.",
  redis: 'One command per line, as in redis-cli. Strings, lists, sets, hashes, sorted sets, expiry and KEYS/DBSIZE/TYPE. "sleep 30" moves the clock 30 seconds (not a Redis command).',
  ddb: "One table, Orders: partition key customer, sort key placed, and a global secondary index by-status (status, placed). Calls take the AWS SDK DocumentClient input: put({Item}), get({Key}), query({...}), scan({...}), update({Key, UpdateExpression}), delete({Key}), plus describe(). As in DynamoDB, reserved words such as status and total must be written through names like #s."
};
function npSplit(src, lines) {
  const out = [];
  let cur = "", depth = 0, q = "";
  const s = String(src);
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) {
      cur += c;
      if (c === "\\" && i + 1 < s.length) {
        cur += s[++i];
        continue;
      }
      if (c === q) q = "";
      continue;
    }
    if (c === '"' || c === "'" || c === "`") {
      q = c;
      cur += c;
      continue;
    }
    if (!lines && c === "/" && s[i + 1] === "/") {
      while (i < s.length && s[i] !== "\n") i++;
      i--;
      continue;
    }
    if (!lines && "([{".includes(c)) depth++;
    if (!lines && ")]}".includes(c)) depth = Math.max(0, depth - 1);
    if ((c === "\n" || c === ";") && depth === 0) {
      if (c === "\n" && !lines && /^\s*\./.test(s.slice(i + 1))) {
        cur += c;
        continue;
      }
      if (cur.trim()) out.push(cur.trim());
      cur = "";
      continue;
    }
    cur += c;
  }
  if (cur.trim()) out.push(cur.trim());
  return out.filter((x) => !/^(\/\/|#)/.test(x));
}
function npParen(s, i) {
  let depth = 0, q = "";
  for (let j = i; j < s.length; j++) {
    const c = s[j];
    if (q) {
      if (c === "\\") {
        j++;
        continue;
      }
      if (c === q) q = "";
      continue;
    }
    if (c === '"' || c === "'") {
      q = c;
      continue;
    }
    if (c === "(") depth++;
    else if (c === ")") {
      depth--;
      if (!depth) return { inner: s.slice(i + 1, j), end: j + 1 };
    }
  }
  throw new NqError("Syntax", 'missing ")"');
}
function npArgs(inner) {
  return inner.trim() ? nqParse("[" + inner + "]") : [];
}
function npChain(s, i) {
  const out = [];
  for (; ; ) {
    const m = /^\s*\.\s*([A-Za-z]\w*)\s*\(/.exec(s.slice(i));
    if (!m) break;
    const p = npParen(s, i + m[0].length - 1);
    out.push({ m: m[1], a: npArgs(p.inner) });
    i = p.end;
  }
  if (s.slice(i).trim()) throw new NqError("Syntax", `unexpected "${s.slice(i).trim().slice(0, 20)}"`);
  return out;
}
var npIds = (docs) => new Set(docs.map((d) => JSON.stringify(d._id)));
function npShowDocs(rows) {
  const more = rows.length - NP_MAX_SHOW;
  return (rows.length ? rows.slice(0, NP_MAX_SHOW).map((d) => nqShow(d)).join("\n") : "(no documents)") + (more > 0 ? `
… ${more} more (mongosh shows ${NP_MAX_SHOW} at a time; type "it" there for the next batch)` : "");
}
function npMongoRun(db, st) {
  if (/^show\s+(collections|tables)$/i.test(st) || /^db\.getCollectionNames\(\s*\)$/.test(st)) return { reply: [...db.colls.keys()].join("\n") || "(none)", say: `${db.colls.size} collection${db.colls.size === 1 ? "" : "s"}.` };
  if (/^show\s+dbs$/i.test(st)) return { reply: "shop", say: "One database here, shop." };
  if (/^(use|it)\b/i.test(st)) return { reply: "", say: "This playground has one database, shop, and shows results whole, so there is nothing to switch to." };
  const m = /^db\.([A-Za-z_]\w*)\.([A-Za-z]+)\s*\(/.exec(st);
  if (!m) throw new NqError("Syntax", "start with db.<collection>.<method>(…), for example db.products.find()");
  const [name, meth] = [m[1], m[2]];
  const p = npParen(st, m[0].length - 1), args = npArgs(p.inner), chain = npChain(st, p.end);
  const writes = ["insertOne", "insertMany", "updateOne", "updateMany", "replaceOne", "createIndex"];
  let c = db.colls.get(name);
  if (!c) {
    if (!writes.includes(meth) && meth !== "find" && meth !== "findOne" && meth !== "countDocuments" && meth !== "aggregate" && meth !== "getIndexes" && meth !== "drop") throw new NqError("NamespaceNotFound", `no collection ${name}`);
    if (writes.includes(meth)) {
      c = new NqCollection(name);
      db.colls.set(name, c);
    } else c = new NqCollection(name);
  }
  const H = { coll: name };
  const doc = (v) => {
    if (!mgDoc(v)) throw new NqError("BadValue", "expected a document { … }");
    return v;
  };
  const filt = (v) => v === void 0 ? {} : doc(v);
  switch (meth) {
    case "find": {
      const o = { projection: args[1] };
      let count = false, ex = null;
      for (const x of chain) {
        if (x.m === "sort") o.sort = doc(x.a[0]);
        else if (x.m === "limit") o.limit = +x.a[0] || 0;
        else if (x.m === "skip") o.skip = +x.a[0] || 0;
        else if (x.m === "count") count = true;
        else if (x.m === "explain") ex = x.a[0] || "queryPlanner";
        else if (["toArray", "pretty"].includes(x.m)) {
        } else throw new NqError("Syntax", `.${x.m}() is not supported after find here`);
      }
      const f = filt(args[0]), full = c.find(f, { sort: o.sort, skip: o.skip, limit: o.limit }), plan = c.plan(f, o.sort);
      H.read = npIds(plan.rows);
      H.hit = npIds(full);
      const met = [["Plan", plan.stage === "IXSCAN" ? `IXSCAN ${plan.index}` : "COLLSCAN", plan.stage === "IXSCAN" ? "ok" : ""], ["Docs examined", plan.docsExamined], ["Keys examined", plan.keysExamined], ["Returned", full.length]];
      if (ex) {
        const e = c.explain(f, o);
        const out = { queryPlanner: { namespace: "shop." + name, winningPlan: e.winningPlan } };
        if (ex !== "queryPlanner") out.executionStats = e.executionStats;
        return { reply: nqShow(out), say: `${esc4(e.why)} ${e.inMemorySort ? "The results are sorted in memory afterwards." : ""}`, met, H, stats: { stage: plan.stage, docs: plan.docsExamined, keys: plan.keysExamined, sort: e.inMemorySort }, val: out };
      }
      const stats = { stage: plan.stage, docs: plan.docsExamined, keys: plan.keysExamined, read: true, ordered: !!o.sort, sort: !!o.sort && c.explain(f, o).inMemorySort };
      if (count) return { reply: String(full.length), say: `${full.length} document${full.length === 1 ? "" : "s"} match.`, met, H, stats, val: full.length };
      return { stats, val: full.map((d) => nqProject(d, o.projection)), reply: npShowDocs(full.map((d) => nqProject(d, o.projection))), say: `${full.length} of ${c.docs.length} document${c.docs.length === 1 ? "" : "s"} match${plan.stage === "COLLSCAN" ? ", found by reading every document" : `, found through the index ${esc4(plan.index)}`}.`, met, H };
    }
    case "findOne": {
      const f = filt(args[0]), d = c.findOne(f);
      H.hit = d ? npIds([d]) : /* @__PURE__ */ new Set();
      return { val: d ? nqProject(d, args[1]) : null, stats: { read: true, ordered: true }, reply: d ? nqShow(nqProject(d, args[1])) : "null", say: d ? "The first matching document." : "Nothing matches, so findOne returns null.", H };
    }
    case "countDocuments": {
      const n = c.countDocuments(filt(args[0]));
      return { val: n, stats: { read: true, ordered: true }, reply: String(n), say: `${n} matching document${n === 1 ? "" : "s"}.`, H };
    }
    case "distinct": {
      if (typeof args[0] !== "string") throw new NqError("BadValue", 'distinct takes a field name, like distinct("cat")');
      const vals = [];
      c.find(filt(args[1])).forEach((d) => {
        const v = nqGet(d, args[0]);
        (Array.isArray(v) ? v : v === void 0 ? [] : [v]).forEach((x) => {
          if (!vals.some((y) => nqEq(x, y))) vals.push(x);
        });
      });
      vals.sort(nqCmp);
      return { val: vals, stats: { read: true, ordered: false }, reply: nqShow(vals), say: `${vals.length} different value${vals.length === 1 ? "" : "s"} of ${esc4(args[0])}.`, H };
    }
    case "insertOne": {
      const r = c.insertOne(doc(args[0]));
      H.fresh = npIds([{ _id: r.insertedId }]);
      return { reply: nqShow(r), say: `Inserted into ${esc4(name)}${args[0]._id === void 0 ? " with a new ObjectId" : ""}. Its shape did not have to match the others.`, H };
    }
    case "insertMany": {
      if (!Array.isArray(args[0])) throw new NqError("BadValue", "insertMany takes an array of documents");
      const r = c.insertMany(args[0].map(doc));
      H.fresh = npIds(r.insertedIds.map((_id) => ({ _id })));
      return { reply: nqShow(r), say: `${r.insertedIds.length} documents inserted.`, H };
    }
    case "updateOne":
    case "updateMany":
    case "replaceOne": {
      const f = filt(args[0]), before = c.find(f), one = meth !== "updateMany", touched = one ? before.slice(0, 1) : before;
      const r = c[meth](f, doc(args[1]), args[2] || {});
      H.fresh = npIds(touched);
      if (r.upsertedId !== null) H.fresh.add(JSON.stringify(r.upsertedId));
      const out = { acknowledged: true, insertedId: r.upsertedId, matchedCount: r.matchedCount, modifiedCount: r.modifiedCount, upsertedCount: r.upsertedId === null ? 0 : 1 };
      return { reply: nqShow(out), say: r.upsertedId !== null ? "Nothing matched, so upsert inserted a new document built from the filter and the update." : `${r.matchedCount} matched, ${r.modifiedCount} changed${r.matchedCount > r.modifiedCount ? " (a document that already had those values is not rewritten)" : ""}.`, H };
    }
    case "deleteOne":
    case "deleteMany": {
      const f = filt(args[0]);
      const r = c[meth](f);
      return { reply: nqShow(r), say: `${r.deletedCount} document${r.deletedCount === 1 ? "" : "s"} deleted.`, H };
    }
    case "aggregate": {
      if (!Array.isArray(args[0])) throw new NqError("BadValue", "aggregate takes an array of stages");
      const all = Object.fromEntries([...db.colls.entries()]), rows = c.aggregate(args[0], all);
      return { val: rows, stats: { read: true, ordered: args[0].some((x) => x && (x.$sort || x.$sortByCount)) }, reply: npShowDocs(rows), say: `${args[0].length} stage${args[0].length === 1 ? "" : "s"}, ${rows.length} result${rows.length === 1 ? "" : "s"}. Aggregation builds new documents; the collection itself is unchanged.`, met: [["Stages", args[0].length], ["Results", rows.length]], H };
    }
    case "createIndex": {
      const n = c.createIndex(doc(args[0]), args[1] || {});
      return { reply: `'${n}'`, say: `Index ${esc4(n)} built on ${esc4(name)}. Run the same find with .explain() to see it chosen.`, H };
    }
    case "getIndexes":
      return { reply: nqShow(c.indexes.map((ix) => ({ v: 2, key: Object.fromEntries(ix.key), name: ix.name, ...ix.unique && ix.name !== "_id_" ? { unique: true } : {} }))), say: `${c.indexes.length} index${c.indexes.length === 1 ? "" : "es"} on ${esc4(name)}.`, H };
    case "dropIndex": {
      c.dropIndex(String(args[0]));
      return { reply: "{ nIndexesWas: " + (c.indexes.length + 1) + ", ok: 1 }", say: `Index ${esc4(args[0])} dropped.`, H };
    }
    case "drop": {
      const had = db.colls.delete(name);
      return { reply: String(had), say: had ? `Collection ${esc4(name)} and its indexes are gone.` : "There was no such collection." };
    }
    default:
      throw new NqError("Syntax", `${meth}() is not supported in this playground`);
  }
}
function npMongoView(db, hl) {
  const H = hl || {}, cols = [...db.colls.entries()].map(([name, c]) => {
    const F = Object.entries(c.docs[0] || { _id: 1 }).filter(([, v]) => v === null || typeof v !== "object" || v instanceof Date).map(([k]) => k).slice(0, 4), mine = H.coll === name;
    const cls = (d) => {
      const k = JSON.stringify(d._id);
      if (!mine) return "";
      if (H.fresh && H.fresh.has(k)) return "fresh";
      if (H.hit && H.hit.has(k)) return "cur";
      if (H.read && H.read.has(k)) return "look";
      return H.hit || H.read ? "dim" : "";
    };
    return { id: "c-" + name, title: name, cap: `${c.docs.length} doc${c.docs.length === 1 ? "" : "s"} · ${c.indexes.length} index${c.indexes.length === 1 ? "" : "es"}`, empty: "empty", docs: c.docs.map((d) => ({ d, k: "np-" + name + JSON.stringify(d._id), fields: F, cls: cls(d) })) };
  });
  return mgFlow(cols, { cls: "np-flow" }) + (H.hit || H.read ? `<p class="np-key"><span class="cur">returned</span><span class="look">read, not returned</span><span class="fresh">written</span></p>` : "");
}
function npRedisRun(db, st) {
  const r = db.r, sl = /^sleep\s+(\d+(?:\.\d+)?)\s*s?$/i.exec(st);
  if (sl) {
    const before = [...r.db.keys()];
    r.events = [];
    r.tick(Math.round(+sl[1] * 1e3));
    const gone = before.filter((k) => !r.db.has(k));
    return { reply: "", say: `${sl[1]} seconds pass on the model's clock (not a Redis command).${gone.length ? ` The background sweep deleted ${gone.map(nqEsc).join(", ")}.` : ""}`, met: [["Clock", (r.now / 1e3).toFixed(0) + " s"]], H: {} };
  }
  const argv = nqRSplit(st);
  r.events = [];
  const out = r.run(argv), C = (argv[0] || "").toUpperCase();
  const keys = new Set(["MSET"].includes(C) ? argv.slice(1).filter((_, i) => i % 2 === 0) : ["SINTER", "SUNION", "SDIFF", "DEL", "EXISTS", "MGET"].includes(C) ? argv.slice(1) : argv[1] !== void 0 ? [argv[1]] : []);
  const wr = NQ_R_CMDS[C] && NQ_R_CMDS[C].write;
  return { val: out.ok ? out.v : void 0, stats: { read: true, ordered: !["SMEMBERS", "SINTER", "SUNION", "SDIFF", "KEYS", "HGETALL"].includes(C) }, reply: out.ok ? nqRShow(out.v) : "(error) " + out.err, err: !out.ok, say: rdSay(argv, out, r, r.events), met: [["Keys", r.db.size]], H: out.ok ? wr ? { fresh: keys, hot: keys } : { hot: keys } : { bad: keys } };
}
var npRedisView = (db, hl) => rdKeys(db.r, Object.assign({ cap: `model clock: ${(db.r.now / 1e3).toFixed(0)} s` }, hl || {}));
function npPlain(v) {
  if (v instanceof Set) return [...v];
  if (Array.isArray(v)) return v.map(npPlain);
  if (v && typeof v === "object") {
    const o = {};
    for (const [k, x] of Object.entries(v)) if (x !== void 0) o[k] = npPlain(x);
    return o;
  }
  return v;
}
function npDdbRun(db, st) {
  const t = db.t, m = /^(?:client\.|ddb\.)?(put|get|query|scan|update|delete|describe)\s*\(/.exec(st);
  if (!m) throw new NqDdbError("ValidationException", "start with put(…), get(…), query(…), scan(…), update(…), delete(…) or describe()");
  const p = npParen(st, m[0].length - 1), a = npArgs(p.inner)[0] || {};
  npChain(st, p.end);
  if (a.TableName && a.TableName !== t.name) throw new NqDdbError("ResourceNotFoundException", `Requested resource not found: Table: ${a.TableName} not found`);
  const keyOf = (it) => ddK(t, it), H = {};
  const cu = (r) => r.ConsumedCapacity ? r.ConsumedCapacity.ReadCapacityUnits != null ? ["Read units", r.ConsumedCapacity.ReadCapacityUnits] : ["Write units", r.ConsumedCapacity.WriteCapacityUnits] : null;
  const out = (r, say, extra) => ({ val: npPlain(r.Items || r.Item || r.Attributes || null), stats: { read: true, ordered: m[1] === "query", op: m[1], scanned: r.ScannedCount }, reply: nqShow(npPlain(Object.fromEntries(Object.entries(r).filter(([k]) => !["bytesRead", "op"].includes(k))))), say, met: [cu(r), ...extra || []].filter(Boolean), H });
  switch (m[1]) {
    case "describe":
      return {
        reply: nqShow({ TableName: t.name, KeySchema: [{ AttributeName: t.pk, KeyType: "HASH" }, { AttributeName: t.sk, KeyType: "RANGE" }], GlobalSecondaryIndexes: t.gsi.map((g) => ({ IndexName: g.name, KeySchema: [{ AttributeName: g.pk, KeyType: "HASH" }, { AttributeName: g.sk, KeyType: "RANGE" }], Projection: { ProjectionType: g.projection } })), ItemCount: t.items.size, BillingMode: "PAY_PER_REQUEST" }),
        say: `Partition key ${t.pk}, sort key ${t.sk}, ${t.items.size} items. Only the key attributes are declared; every other attribute is free-form.`,
        H
      };
    case "put": {
      if (!a.Item) throw new NqDdbError("ValidationException", "put needs Item");
      const existed = t.items.has(t.key(a.Item));
      const r = t.put(a.Item, a);
      H.fresh = /* @__PURE__ */ new Set([keyOf(a.Item)]);
      return out(r, existed ? "An item with the same key already existed, so put replaced it whole: put never merges." : `New item stored in partition ${t.partitionOf(a.Item[t.pk], 3) + 1} of 3 (chosen by a hash of ${esc4(t.pk)}).`);
    }
    case "get": {
      if (!a.Key) throw new NqDdbError("ValidationException", "get needs Key");
      const r = t.get(a.Key, a);
      H.hot = new Set(r.Item ? [keyOf(a.Key)] : []);
      return out(r, r.Item ? `Read one item by its full key: ${a.ConsistentRead ? "a strongly consistent read costs 1 unit per 4 KB" : "an eventually consistent read costs half a unit per 4 KB"}.` : "No item has that key. A miss still costs a read.");
    }
    case "delete": {
      if (!a.Key) throw new NqDdbError("ValidationException", "delete needs Key");
      const had = t.items.has(t.key(a.Key));
      const r = t.delete(a.Key, a);
      return out(r, had ? "Item deleted." : "No item had that key; delete succeeds anyway (it is idempotent).");
    }
    case "update": {
      if (!a.Key) throw new NqDdbError("ValidationException", "update needs Key");
      const had = t.items.has(t.key(a.Key));
      const r = t.update(a.Key, a);
      H.fresh = /* @__PURE__ */ new Set([keyOf(a.Key)]);
      return out(r, had ? "Only the named attributes changed; the rest of the item is untouched." : "No item had that key, so update created one: update is an upsert.");
    }
    case "query":
    case "scan": {
      const r = t[m[1]](a);
      H.hot = new Set(r.Items.map((it) => keyOf(it)));
      const say = m[1] === "scan" ? `Scan reads the whole table (${r.ScannedCount} items) and pays for all of it; the filter then keeps ${r.Count}.` : `Query went straight to ${a.IndexName ? `the index ${esc4(a.IndexName)}` : "one partition"} and read ${r.ScannedCount} item${r.ScannedCount === 1 ? "" : "s"}${r.ScannedCount > r.Count ? `; the filter kept ${r.Count}, but you pay for all ${r.ScannedCount}` : ""}.`;
      return out(r, say + (r.LastEvaluatedKey ? " There are more: pass LastEvaluatedKey as ExclusiveStartKey for the next page." : ""), [["Scanned", r.ScannedCount], ["Returned", r.Count]]);
    }
  }
}
function npDdbView(db, hl) {
  const t = db.t, H = hl || {}, any = H.hot && H.hot.size;
  const v = ddParts(t, { P: 3, fields: ["customer", "placed", "total", "status"], cls: (it) => {
    const k = ddK(t, it);
    return H.fresh && H.fresh.has(k) ? "fresh" : H.hot && H.hot.has(k) ? "cur" : any ? "dim" : "";
  } });
  return ddDraw(v);
}
var NP_RUN = { mongo: npMongoRun, redis: npRedisRun, ddb: npDdbRun };
var NP_VIEW = { mongo: npMongoView, redis: npRedisView, ddb: npDdbView };
function npExec(e, db, src) {
  const outs = [];
  for (const st of npSplit(src, e === "redis").slice(0, 40)) {
    const t0 = performance.now();
    let r;
    try {
      r = NP_RUN[e](db, st);
    } catch (x) {
      const msg = x instanceof NqError || x instanceof NqDdbError ? x.message : "Error: " + x.message;
      const why = x.code === "ConditionalCheckFailedException" ? "The condition was false, so DynamoDB refused the write. " : x.code === "Syntax" ? "The line could not be read. " : "";
      r = { reply: e === "mongo" ? x instanceof NqError && x.code === "Syntax" ? "SyntaxError: " + x.message.replace(/^Syntax: /, "") : "MongoServerError: " + msg : msg, err: true, say: why + "Nothing was changed by this line.", H: {} };
    }
    r.ms = performance.now() - t0;
    r.st = st;
    outs.push(r);
    if (r.err) break;
  }
  return outs;
}
function npOutHtml(outs, e) {
  return outs.length ? outs.map((r) => `<article class="np-res${r.err ? " bad" : ""}">
      ${r.st ? `<pre class="np-cmd"><span>${e === "mongo" ? "shop&gt;" : "&gt;"}</span> ${esc4(r.st)}</pre>` : ""}
      ${r.reply ? `<pre class="np-reply">${esc4(r.reply)}</pre>` : ""}
      ${r.say ? `<p class="np-say">${r.say}</p>` : ""}
      ${r.met && r.met.length ? `<p class="np-met">${r.met.map(([k, v, tone]) => `<span class="${tone || ""}"><i>${esc4(k)}</i>${esc4(String(v))}</span>`).join("")}</p>` : ""}
    </article>`).join("") + (outs.some((r) => r.err) && outs.length > 1 ? '<p class="np-stop">Stopped at the first error; the lines before it ran.</p>' : "") : `<p class="np-empty">Press Run (Ctrl+Enter) to run every line, or select some lines to run only those.</p>`;
}
function npRun() {
  const ed = $("#np-ed");
  if (!ed) return;
  const src = ed.selectionEnd > ed.selectionStart ? ed.value.slice(ed.selectionStart, ed.selectionEnd) : ed.value;
  np.out = npExec(np.eng, npDb(np.eng), src);
  np.hl = null;
  np.out.forEach((r) => {
    if (r.H) np.hl = r.H;
  });
  if (!np.out.length) np.out.push({ st: "", reply: "", say: "Nothing to run: type a command, or pick an example above.", err: true });
  npDrawOut();
  npDrawState(true);
}
function npDrawOut() {
  const box = $("#np-out");
  if (box) box.innerHTML = npOutHtml(np.out, np.eng);
}
function npDrawState(anim) {
  const el = $("#np-state");
  if (!el) return;
  const html = NP_VIEW[np.eng](npDb(np.eng), np.hl);
  if (anim && typeof dbMorph === "function") dbMorph(el, html);
  else el.innerHTML = html;
}
function nqPlayRender(host) {
  const e = np.eng, [, title, engine] = NP_ENG.find((x) => x[0] === e);
  host.innerHTML = `<div class="np">
    <div class="seg np-eng" role="tablist" aria-label="Database">${NP_ENG.map(([k, t]) => `<button type="button" role="tab" data-npe="${k}" aria-selected="${k === e}">${t}</button>`).join("")}</div>
    <div class="np-grid">
      <section class="np-main" aria-label="${title} console">
        <div class="np-bar">
          <button type="button" class="btn-ink sm" id="np-run" title="Run (Ctrl+Enter). With text selected, only the selection runs.">${DS_ICON.play}<span>Run</span></button>
          <span class="np-ex">${NP_EX[e].map(([t], i) => `<button type="button" class="ds-tb" data-npx="${i}">${esc4(t)}</button>`).join("")}</span>
          <span class="spacer"></span>
          <button type="button" class="btn sm" id="np-reset" title="Put the starting data back">Reset data</button>
        </div>
        <p class="np-help"><span class="nq-model" tabindex="0" aria-describedby="np-model-tip">${esc4(NQ_ENGINES[engine].name)}<span class="nq-model-tip" role="tooltip" id="np-model-tip">${esc4(NQ_ENGINES[engine].real)}</span></span> ${esc4(NP_HELP[e])}</p>
        <textarea class="sq-ed np-ed" id="np-ed" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="${title} commands">${esc4(store.get("lr.nosql.play." + e) || NP_START[e])}</textarea>
        <div class="np-out" id="np-out" aria-live="polite"></div>
      </section>
      <section class="np-side" aria-label="What is stored now">
        <header><b>What's stored now</b><small>${e === "mongo" ? "database shop" : e === "redis" ? "one Redis database" : "table Orders, drawn over 3 partitions"}</small></header>
        <div class="np-state" id="np-state"></div>
      </section>
    </div></div>`;
  const ed = $("#np-ed");
  ed.oninput = () => store.set("lr.nosql.play." + e, ed.value);
  ed.onkeydown = (ev) => {
    if ((ev.ctrlKey || ev.metaKey) && ev.key === "Enter") {
      ev.preventDefault();
      npRun();
    } else if (ev.key === "Tab" && !ev.shiftKey) {
      ev.preventDefault();
      const s = ed.selectionStart;
      ed.setRangeText("  ", s, ed.selectionEnd, "end");
      ed.dispatchEvent(new Event("input"));
    }
  };
  $("#np-run").onclick = npRun;
  $("#np-reset").onclick = () => {
    delete np.db[e];
    np.hl = null;
    np.out = [{ st: "", reply: "", say: "The starting data is back. Your commands are still in the editor." }];
    npDrawOut();
    npDrawState(true);
  };
  host.querySelectorAll("[data-npx]").forEach((b) => b.onclick = () => {
    ed.value = NP_EX[e][+b.dataset.npx][1];
    ed.dispatchEvent(new Event("input"));
    ed.focus();
  });
  host.querySelectorAll("[data-npe]").forEach((b) => b.onclick = () => {
    if (np.eng === b.dataset.npe) return;
    np.eng = b.dataset.npe;
    np.out = [];
    np.hl = null;
    nqPlayRender(host);
    $("#np-ed").focus();
  });
  if (typeof dsTabKeys === "function") dsTabKeys(host);
  npDrawOut();
  npDrawState(false);
}
window.LR_NOSQL_PLAY = { state: np, split: npSplit, run(e, src) {
  np.eng = e;
  const db = npDb(e);
  return npSplit(src, e === "redis").map((st) => {
    try {
      return NP_RUN[e](db, st);
    } catch (x) {
      return { err: true, reply: x.message };
    }
  });
}, reset(e) {
  delete np.db[e];
} };

// src/js/42b-nosql-practice.js
import { $ as $2, esc as esc5, store as store2 } from "lr-shell";
import { mode, setMode } from "lr-shell";
import { routeSync } from "lr-shell";
var nqp = { lvl: "all", eng: "all", only: false, out: null, verdict: null, hints: 0, show: false, hl: null, db: null };
var NQP_LV = [["easy", "Easy"], ["medium", "Medium"], ["hard", "Hard"]];
var NQP_ENG = { mongo: "MongoDB", redis: "Redis", ddb: "DynamoDB" };
var NQP_TWEAK = { mongo: "other prices, stock and statuses, one more product and one more order", redis: "other values, one more user, set member and leaderboard score", ddb: "three more orders and one changed order" };
(NOSQL_DATA.problems || []).forEach((p, i) => p.n = i + 1);
var nqpById = (id) => (NOSQL_DATA.problems || []).find((p) => p.id === id);
function nqpState() {
  try {
    return JSON.parse(store2.get("lr.nosql.prob") || "{}");
  } catch (e) {
    return {};
  }
}
function nqpSave(id, patch) {
  const s = nqpState();
  s[id] = Object.assign(s[id] || {}, patch);
  store2.set("lr.nosql.prob", JSON.stringify(s));
}
var nqpCanon = (v) => JSON.stringify(nqCanon(npPlain(v)));
function nqpDump(e, db) {
  if (e === "mongo") return [...db.colls.entries()].sort((a, b) => a[0] < b[0] ? -1 : 1).map(([n, c]) => [n, c.docs.map((d) => nqpCanon(d)).sort(), c.indexes.map((ix) => JSON.stringify([ix.key, !!ix.unique])).sort()]);
  if (e === "redis") {
    const r = db.r;
    return [...r.db.keys()].filter((k) => !r.expired(r.db.get(k))).sort().map((k) => {
      const x = r.db.get(k);
      const v = x.type === "set" ? [...x.v].sort() : x.type === "hash" ? [...x.v].sort((a, b) => a[0] < b[0] ? -1 : 1) : x.type === "zset" ? [...x.v].sort((a, b) => a[0] < b[0] ? -1 : 1) : x.v;
      return [k, x.type, v, x.exp ? Math.ceil((x.exp - r.now) / 1e3) : -1];
    });
  }
  return [...db.t.items.values()].map((it) => nqpCanon(it)).sort();
}
var nqpLastRead = (outs) => [...outs].reverse().find((r) => r.stats && r.stats.read && !r.err);
function nqpRun(p, src, tw) {
  const db = NP_FRESH[p.engine](tw);
  if (p.setup) npExec(p.engine, db, p.setup);
  const outs = npExec(p.engine, db, src);
  return { db, outs };
}
function nqpSame(p, a, b) {
  if (p.judge === "state") return JSON.stringify(nqpDump(p.engine, a.db)) === JSON.stringify(nqpDump(p.engine, b.db));
  const x = nqpLastRead(a.outs), y = nqpLastRead(b.outs);
  if (!x || !y) return false;
  const ord = y.stats.ordered || p.ordered;
  const norm = (v) => Array.isArray(v) && !ord ? v.map(nqpCanon).sort().join("\n") : nqpCanon(v);
  return norm(x.val) === norm(y.val);
}
function nqpJudge(p, src) {
  const res = [];
  for (const tw of [false, true]) {
    const mine = nqpRun(p, src, tw), want = nqpRun(p, p.solution, tw);
    if (!tw) res.push(mine, want);
    const bad = mine.outs.find((r) => r.err);
    if (bad) return { ok: false, at: "error", why: `Line "${bad.st.slice(0, 60)}" gave an error, so the answer stops there.`, mine: mine.outs, want: want.outs };
    if (!mine.outs.length) return { ok: false, at: "error", why: "There is nothing to run yet.", mine: [], want: want.outs };
    if (p.judge !== "state" && !nqpLastRead(mine.outs)) return { ok: false, at: "error", why: "Your commands never read anything back. End with the read that answers the question.", mine: mine.outs, want: want.outs };
    if (!nqpSame(p, mine, want)) return tw ? { ok: false, at: "changed", why: `Right on the data you see, but wrong on a changed copy (${NQP_TWEAK[p.engine]}). Your commands probably depend on exact values you saw; express the rule instead.`, mine: res[0].outs, want: res[1].outs } : { ok: false, at: "visible", why: p.judge === "state" ? "What is stored afterwards is not what the task asks for." : "Your last read does not return what the task asks for.", mine: mine.outs, want: want.outs, db: mine.db, wdb: want.db };
  }
  const L = p.limits;
  if (L) {
    const r = nqpLastRead(res[0].outs), s = r && r.stats || {}, why = [];
    if (L.stage && s.stage !== L.stage) why.push(L.stage === "IXSCAN" ? `the query must use an index, and it ran as ${s.stage || "something else"}` : `the plan must be ${L.stage}`);
    if (L.max_docs != null && s.docs > L.max_docs) why.push(`it examined ${s.docs} documents; at most ${L.max_docs} are allowed`);
    if (L.no_sort && s.sort) why.push("the results were sorted in memory afterwards; the index should hand them over already in order");
    if (L.op && s.op !== L.op) why.push(`it must be a ${L.op}, not a ${s.op || "different call"}`);
    if (L.max_scanned != null && s.scanned > L.max_scanned) why.push(`it read ${s.scanned} items; at most ${L.max_scanned} are allowed`);
    if (why.length) return { ok: false, at: "limits", why: "The answer is right, but " + why.join("; ") + ".", mine: res[0].outs, want: res[1].outs };
  }
  return { ok: true, why: `Correct on the data you see and on a changed copy (${NQP_TWEAK[p.engine]}).`, mine: res[0].outs, want: res[1].outs };
}
function nqPracticeRender(host) {
  const P = NOSQL_DATA.problems || [], st = nqpState(), solved = P.filter((p) => st[p.id] && st[p.id].solved).length;
  const list = P.filter((p) => (nqp.lvl === "all" || p.level === nqp.lvl) && (nqp.eng === "all" || p.engine === nqp.eng) && (!nqp.only || !(st[p.id] && st[p.id].solved)));
  const seg = (k, opts, cur) => `<div class="seg nqp-seg" role="radiogroup" aria-label="${k}">${opts.map(([v, t]) => `<button type="button" role="radio" data-f="${k}" data-v="${v}" aria-checked="${cur === v}" aria-selected="${cur === v}">${t}</button>`).join("")}</div>`;
  host.innerHTML = `<div class="nqp">
    <p class="nqp-lede">${P.length} problems on the Playground's shop data. Your commands run on the same models, from the starting data, and are checked twice: on the data you see and on a changed copy. ${solved ? `<b>${solved} solved.</b>` : ""}</p>
    <div class="nqp-filters">${seg("lvl", [["all", "All levels"], ...NQP_LV], nqp.lvl)}${seg("eng", [["all", "All"], ...Object.entries(NQP_ENG)], nqp.eng)}
      <label class="nqp-only"><input type="checkbox" id="nqp-only" ${nqp.only ? "checked" : ""}> Unsolved only</label></div>
    ${NQP_LV.map(([k, t]) => {
    const ps = list.filter((p) => p.level === k);
    if (!ps.length) return "";
    const all = P.filter((p) => p.level === k), done = all.filter((p) => st[p.id] && st[p.id].solved).length;
    return `<section class="nqp-g"><h2>${t} <small>${done} of ${all.length} solved</small></h2><ol class="nqp-list">${ps.map((p) => {
      const s = st[p.id] || {};
      return `<li><button type="button" class="nqp-item${s.solved ? " done" : ""}" data-nqp="${p.id}"><span class="n tnum">${p.n}</span><span class="t">${esc5(p.title)}</span><span class="e e-${p.engine}">${NQP_ENG[p.engine]}</span><span class="s">${s.solved ? "Solved" : s.tried ? "Tried" : ""}</span></button></li>`;
    }).join("")}</ol></section>`;
  }).join("") || '<p class="nqp-none">No problems match these filters.</p>'}
  </div>`;
  host.querySelectorAll("[data-f]").forEach((b) => b.onclick = () => {
    nqp[b.dataset.f] = b.dataset.v;
    nqPracticeRender(host);
  });
  $2("#nqp-only").onchange = (e) => {
    nqp.only = e.target.checked;
    nqPracticeRender(host);
  };
  host.querySelectorAll("[data-nqp]").forEach((b) => b.onclick = () => nqOpenProblem(b.dataset.nqp));
}
function nqOpenProblem(id) {
  if (!nqpById(id)) return;
  nq.tab = "practice";
  nq.prob = id;
  nq.id = null;
  nqp.out = null;
  nqp.verdict = null;
  nqp.hints = 0;
  nqp.show = false;
  nqp.hl = null;
  nqp.db = null;
  if (mode !== "nosql") setMode("nosql");
  else {
    renderNosql();
    routeSync();
  }
  scrollTo(0, 0);
}
var nqpEdKey = (p) => "lr.nosql.prob.ed." + p.id;
function nqRenderProblem() {
  const box = $2("#nosql"), p = nqpById(nq.prob);
  if (!box) return;
  if (!p) {
    nq.prob = null;
    return renderNosql();
  }
  const P = NOSQL_DATA.problems, i = P.indexOf(p), prev = P[i - 1], next = P[i + 1], st = nqpState()[p.id] || {};
  const lessons = (p.lessons || []).filter((id) => NQ_LES[id]);
  box.innerHTML = `<div class="lr-subbar nq-hubbar"><button type="button" class="link-btn" id="nqp-back">← All NoSQL problems</button><span class="spacer"></span>
      ${prev ? `<button type="button" class="btn sm" data-go="${prev.id}">Previous</button>` : ""}${next ? `<button type="button" class="btn sm" data-go="${next.id}">Next problem</button>` : ""}</div>
    <div class="ds-in nqp-page">
      <aside class="nqp-brief" aria-label="The task">
        <p class="nqp-meta"><span class="tnum">#${p.n}</span><span class="lv lv-${p.level}">${esc5(p.level)}</span><span class="e e-${p.engine}">${NQP_ENG[p.engine]}</span>${st.solved ? '<span class="ok">Solved</span>' : ""}</p>
        <h1>${esc5(p.title)}</h1>
        <p class="nqp-prompt">${esc5(p.prompt)}</p>
        ${p.limits ? `<p class="nqp-rule"><b>Rule:</b> ${esc5(nqpRule(p.limits))}</p>` : ""}
        <p class="nqp-how">${p.judge === "state" ? "Checked by comparing everything stored after your commands with the expected result." : "Checked by comparing what your last read returns with the expected result."} ${p.setup ? "Before your commands, this runs: <code>" + esc5(p.setup) + "</code>" : ""}</p>
        <section class="nqp-hints">${(p.hints || []).slice(0, nqp.hints).map((h2, k) => `<p><b>Hint ${k + 1}.</b> ${esc5(h2)}</p>`).join("")}
          ${nqp.hints < (p.hints || []).length ? `<button type="button" class="btn sm" id="nqp-hint">Show ${nqp.hints ? "another" : "a"} hint</button>` : ""}</section>
        <section class="nqp-ans">${nqp.show || st.solved ? `<b>One answer</b><pre class="nq-code"><code>${esc5(p.solution.trim())}</code></pre><p>${esc5(p.explain)}</p>` : `<button type="button" class="link-btn" id="nqp-show">Show the answer</button>`}</section>
        ${lessons.length ? `<section class="nqp-les"><b>Lessons behind it</b><ul>${lessons.map((id) => `<li><button type="button" class="link-btn inline" data-les="${id}">${esc5(NQ_LES[id].title)}</button></li>`).join("")}</ul></section>` : ""}
      </aside>
      <section class="nqp-work" aria-label="Your answer">
        <div class="np-bar">
          <button type="button" class="btn sm" id="nqp-run" title="Run from the starting data (Ctrl+Enter)">${DS_ICON.play}<span>Run</span></button>
          <button type="button" class="btn-ink sm" id="nqp-sub" title="Check on the data you see and on a changed copy (Ctrl+Shift+Enter)">Submit</button>
          <span class="spacer"></span><span class="nq-model" tabindex="0">${esc5(NQ_ENGINES[{ mongo: "doc", redis: "redis", ddb: "ddb" }[p.engine]].name)}<span class="nq-model-tip" role="tooltip">${esc5(NQ_ENGINES[{ mongo: "doc", redis: "redis", ddb: "ddb" }[p.engine]].real)}</span></span>
        </div>
        <textarea class="sq-ed np-ed" id="nqp-ed" spellcheck="false" autocomplete="off" autocapitalize="off" aria-label="Your ${NQP_ENG[p.engine]} commands">${esc5(store2.get(nqpEdKey(p)) || p.starter || "")}</textarea>
        <p class="nqp-note">Every run starts from the starting data, so you can run as often as you like.</p>
        <div id="nqp-verdict" aria-live="polite"></div>
        <div class="nqp-split"><div class="np-out" id="nqp-out"></div>
          <section class="np-side nqp-side"><header><b>What's stored after your run</b></header><div class="np-state" id="nqp-state"></div></section></div>
      </section>
    </div>`;
  const ed = $2("#nqp-ed");
  ed.oninput = () => store2.set(nqpEdKey(p), ed.value);
  ed.onkeydown = (ev) => {
    if ((ev.ctrlKey || ev.metaKey) && ev.key === "Enter") {
      ev.preventDefault();
      ev.shiftKey ? nqpSubmit(p) : nqpRunIt(p);
    } else if (ev.key === "Tab" && !ev.shiftKey) {
      ev.preventDefault();
      const s = ed.selectionStart;
      ed.setRangeText("  ", s, ed.selectionEnd, "end");
      ed.dispatchEvent(new Event("input"));
    }
  };
  $2("#nqp-back").onclick = () => {
    nq.prob = null;
    renderNosql();
    routeSync();
  };
  box.querySelectorAll("[data-go]").forEach((b) => b.onclick = () => nqOpenProblem(b.dataset.go));
  box.querySelectorAll("[data-les]").forEach((b) => b.onclick = () => nqOpen(b.dataset.les));
  $2("#nqp-run").onclick = () => nqpRunIt(p);
  $2("#nqp-sub").onclick = () => nqpSubmit(p);
  const h = $2("#nqp-hint");
  if (h) h.onclick = () => {
    nqp.hints++;
    nqRenderProblem();
  };
  const sh = $2("#nqp-show");
  if (sh) sh.onclick = () => {
    nqp.show = true;
    nqpSave(p.id, { peeked: true });
    nqRenderProblem();
  };
  nqpDraw(p);
}
function nqpRule(L) {
  const r = [];
  if (L.stage === "IXSCAN") r.push("the final query must use an index (IXSCAN)");
  if (L.max_docs != null) r.push(`examine at most ${L.max_docs} document${L.max_docs === 1 ? "" : "s"}`);
  if (L.no_sort) r.push("no sorting in memory afterwards");
  if (L.op) r.push(`use ${L.op}, not scan`);
  if (L.max_scanned != null) r.push(`read at most ${L.max_scanned} item${L.max_scanned === 1 ? "" : "s"}`);
  return r.join("; ") + ".";
}
function nqpRunIt(p) {
  const src = $2("#nqp-ed").value, r = nqpRun(p, src, false);
  nqp.out = r.outs;
  nqp.db = r.db;
  nqp.hl = null;
  r.outs.forEach((o) => {
    if (o.H) nqp.hl = o.H;
  });
  if (!r.outs.length) nqp.out = [{ st: "", reply: "", say: "Nothing to run yet: type your commands above.", err: true }];
  nqp.verdict = null;
  nqpSave(p.id, { tried: true });
  nqpDraw(p, true);
}
function nqpSubmit(p) {
  const v = nqpJudge(p, $2("#nqp-ed").value);
  nqp.verdict = v;
  nqp.out = v.mine;
  const r = nqpRun(p, $2("#nqp-ed").value, false);
  nqp.db = r.db;
  nqp.hl = null;
  r.outs.forEach((o) => {
    if (o.H) nqp.hl = o.H;
  });
  nqpSave(p.id, v.ok ? { tried: true, solved: true, at: Date.now() } : { tried: true });
  if (v.ok && !nqp.show) {
    nqRenderProblem();
    return;
  }
  nqpDraw(p, true);
}
function nqpDraw(p, anim) {
  const out = $2("#nqp-out"), vd = $2("#nqp-verdict"), stEl = $2("#nqp-state");
  if (!out) return;
  const v = nqp.verdict;
  vd.innerHTML = v ? `<div class="nqp-v ${v.ok ? "ok" : "bad"}"><b>${v.ok ? "Solved." : v.at === "limits" ? "Almost." : "Not yet."}</b> ${esc5(v.why)}
      ${!v.ok && v.at === "visible" && p.judge !== "state" ? `<details><summary>Compare with the expected result</summary><div class="nqp-cmp"><div><b>Expected</b><pre>${esc5((nqpLastRead(v.want) || {}).reply || "")}</pre></div><div><b>Yours</b><pre>${esc5((nqpLastRead(v.mine) || {}).reply || "(no read)")}</pre></div></div></details>` : ""}
      ${!v.ok && v.at === "visible" && p.judge === "state" && v.wdb ? `<details><summary>Show what should be stored</summary><div class="np-state">${NP_VIEW[p.engine](v.wdb, null)}</div></details>` : ""}</div>` : "";
  out.innerHTML = nqp.out ? npOutHtml(nqp.out, p.engine) : `<p class="np-empty">Run shows what your commands return. Submit checks them.</p>`;
  const db = nqp.db || (() => {
    const d = NP_FRESH[p.engine](false);
    if (p.setup) npExec(p.engine, d, p.setup);
    return d;
  })();
  const html = NP_VIEW[p.engine](db, nqp.hl);
  if (anim && typeof dbMorph === "function") dbMorph(stEl, html);
  else stEl.innerHTML = html;
}
window.LR_NOSQL_PRACTICE = { problems: NOSQL_DATA.problems || [], judge: nqpJudge, run: nqpRun, dump: nqpDump };

// src/js/42c-nosql-interview.js
import { esc as esc6, store as store3 } from "lr-shell";
import { mode as mode2, setMode as setMode2 } from "lr-shell";
import { sqInline } from "lr-shell";
import { routeSync as routeSync2 } from "lr-shell";
NOSQL_DATA.interview = NOSQL_INTERVIEW;
NOSQL_INTERVIEW.forEach((q) => {
  q.lessons = (q.see || []).filter((s) => s.startsWith("nosql/")).map((s) => s.slice(6));
});
var nqi = { lvl: "all", area: "all", open: {} };
var NQI_LV = ["Junior", "Mid-level", "Senior"];
var NQI_ENG = { mongo: "MongoDB", redis: "Redis", ddb: "DynamoDB" };
function nqiState() {
  const R = iqJ(IQ_RATE), A = iqJ(IQ_ANS), out = {};
  NOSQL_INTERVIEW.forEach((q) => {
    if (R[q.id] || A[q.id]) out[q.id] = Object.assign({}, A[q.id], R[q.id] ? { r: R[q.id].r } : {});
  });
  return out;
}
function nqiSave(id, patch) {
  if (patch.r) iqSet(IQ_RATE, id, () => ({ r: patch.r, at: Date.now() }));
  const rest = Object.assign({}, patch);
  delete rest.r;
  if (Object.keys(rest).length) iqSet(IQ_ANS, id, (cur) => Object.assign({}, cur, rest));
}
function nqTryCode(engine, code) {
  np.eng = engine;
  np.out = [];
  np.hl = null;
  store3.set("lr.nosql.play." + engine, code.trim() + "\n");
  nqGo("play");
}
function nqiSee(ref) {
  const [kind, id] = ref.split("/");
  if (kind === "nosql" && NQ_LES[id]) return { t: NQ_LES[id].title, k: "Lesson", go: `data-nqilearn="${id}"` };
  if (kind === "nqp") {
    const p = nqpById(id);
    if (p) return { t: p.title, k: "Problem", go: `data-nqiprob="${id}"` };
  }
  return null;
}
function nqiCard(q, s) {
  const open = !!nqi.open[q.id], ticks = s.ticks || [];
  const see = (q.see || []).map(nqiSee).filter(Boolean);
  return `<article class="sqi-q${open ? " open" : ""}" id="nqi-${q.id}">
    <button type="button" class="sqi-h" data-nqiopen="${q.id}" aria-expanded="${open}"><span class="sqp-lv ${q.level === "Junior" ? "easy" : q.level === "Senior" ? "hard" : "medium"}">${esc6(q.level)}</span><span class="t">${sqInline(q.q)}</span><span class="r">${s.r ? esc6((IQ_RATES.find((x) => x[0] === s.r) || [])[1] || "") : ""}</span></button>
    ${open ? `<div class="sqi-b">
      ${q.code ? `<pre class="sqp-code">${esc6(q.code.trim())}</pre>` : ""}
      <textarea class="sqi-ans" data-nqians="${q.id}" rows="3" placeholder="Your answer, in your own words (stays in this browser)">${esc6(s.t || "")}</textarea>
      ${s.shown ? `<div class="sqi-a">${String(q.answer).trim().split(/\n\s*\n/).map((x) => `<p>${sqInline(x.trim())}</p>`).join("")}
        <p class="sqi-sub">Did you cover…</p><ul class="sqi-pts">${q.points.map((p, i) => `<li><label><input type="checkbox" data-nqitick="${q.id}" value="${i}" ${ticks.includes(i) ? "checked" : ""}> ${sqInline(p)}</label></li>`).join("")}</ul>
        <p class="sqi-trap"><b>Common trap</b> ${sqInline(q.trap)}</p>
        <p class="sqi-fu"><b>Likely follow-up</b> ${sqInline(q.follow)}</p>
        ${see.length || q.code ? `<p class="sqi-see">${q.code ? `<button type="button" class="btn sm" data-nqitry="${q.id}">Run it in the ${NQI_ENG[q.engine]} Playground</button> ` : ""}${see.map((x) => `<button type="button" class="ds-tb" ${x.go}>${x.k}: ${esc6(x.t)}</button>`).join(" ")}</p>` : ""}
        <div class="sqi-rate" role="group" aria-label="How did you do?">${IQ_RATES.map(([k, t]) => `<button type="button" class="ds-tb" data-nqirate="${q.id}" data-r="${k}" aria-pressed="${s.r === k}">${t}</button>`).join("")}</div></div>` : `<button type="button" class="btn-ink sm" data-nqishow="${q.id}">Show a strong answer</button>`}
    </div>` : ""}
  </article>`;
}
function nqInterviewRender(host) {
  const Q = NOSQL_INTERVIEW, st = nqiState();
  if (nq.iq && Q.some((q) => q.id === nq.iq)) {
    nqi.open[nq.iq] = true;
    if (nqi.lvl !== "all" || nqi.area !== "all") {
      const q = Q.find((x) => x.id === nq.iq);
      if (nqi.lvl !== "all" && q.level !== nqi.lvl || nqi.area !== "all" && q.area !== nqi.area) {
        nqi.lvl = "all";
        nqi.area = "all";
      }
    }
  }
  const areas = [...new Set(Q.map((q) => q.area))];
  const list = Q.filter((q) => (nqi.lvl === "all" || q.level === nqi.lvl) && (nqi.area === "all" || q.area === nqi.area));
  const rated = Q.filter((q) => st[q.id] && st[q.id].r).length, good = Q.filter((q) => st[q.id] && st[q.id].r === "good").length;
  const groups = areas.map((a) => {
    const qs = list.filter((q) => q.area === a);
    if (!qs.length) return "";
    return `<section class="sqi-g"><h2>${esc6(a)} <small>${qs.length}</small></h2>${qs.map((q) => nqiCard(q, st[q.id] || {})).join("")}</section>`;
  }).join("");
  host.innerHTML = `<div class="nqi"><div class="sqp-top"><p class="sqp-lede">${Q.length} questions from junior to senior. Answer out loud or in the box first, then open the strong answer, tick what you covered and rate yourself. The same questions, with the same progress, are under Interview, NoSQL.${rated ? ` <b>${good} of ${rated} rated "I had it".</b>` : ""}</p>
    <div class="sqp-f" role="group" aria-label="Level">${[["all", "All levels"], ...NQI_LV.map((l) => [l, l])].map(([k, t]) => `<button type="button" class="ds-tb" data-nqilv="${k}" aria-pressed="${nqi.lvl === k}">${t}</button>`).join("")}</div>
    <div class="sqp-f" role="group" aria-label="Area">${[["all", "All areas"], ...areas.map((a) => [a, a])].map(([k, t]) => `<button type="button" class="ds-tb" data-nqiarea="${esc6(k)}" aria-pressed="${nqi.area === k}">${esc6(t)}</button>`).join("")}</div></div>
    ${groups || '<p class="sq-muted">No questions match these filters.</p>'}</div>`;
  const re = (id) => {
    nq.iq = nqi.open[id] ? id : null;
    nqInterviewRender(host);
    routeSync2();
    const el = document.getElementById("nqi-" + id);
    if (el) el.scrollIntoView({ block: "nearest" });
  };
  host.querySelectorAll("[data-nqilv]").forEach((b) => b.onclick = () => {
    nqi.lvl = b.dataset.nqilv;
    nq.iq = null;
    nqInterviewRender(host);
    routeSync2();
  });
  host.querySelectorAll("[data-nqiarea]").forEach((b) => b.onclick = () => {
    nqi.area = b.dataset.nqiarea;
    nq.iq = null;
    nqInterviewRender(host);
    routeSync2();
  });
  host.querySelectorAll("[data-nqiopen]").forEach((b) => b.onclick = () => {
    const id = b.dataset.nqiopen;
    nqi.open[id] = !nqi.open[id];
    re(id);
  });
  host.querySelectorAll("[data-nqishow]").forEach((b) => b.onclick = () => {
    const id = b.dataset.nqishow, t = host.querySelector(`[data-nqians="${id}"]`);
    nqiSave(id, { shown: true, t: t ? t.value : "" });
    re(id);
  });
  host.querySelectorAll("[data-nqians]").forEach((t) => t.oninput = () => nqiSave(t.dataset.nqians, { t: t.value }));
  host.querySelectorAll("[data-nqitick]").forEach((c) => c.onchange = () => {
    const id = c.dataset.nqitick;
    nqiSave(id, { ticks: [...host.querySelectorAll(`[data-nqitick="${id}"]`)].filter((x) => x.checked).map((x) => +x.value) });
  });
  host.querySelectorAll("[data-nqirate]").forEach((b) => b.onclick = () => {
    nqiSave(b.dataset.nqirate, { r: b.dataset.r });
    re(b.dataset.nqirate);
  });
  host.querySelectorAll("[data-nqilearn]").forEach((b) => b.onclick = () => nqOpen(b.dataset.nqilearn));
  host.querySelectorAll("[data-nqiprob]").forEach((b) => b.onclick = () => nqOpenProblem(b.dataset.nqiprob));
  host.querySelectorAll("[data-nqitry]").forEach((b) => b.onclick = () => {
    const q = Q.find((x) => x.id === b.dataset.nqitry);
    if (q) nqTryCode(q.engine, q.code);
  });
  if (nq.iq) {
    const el = document.getElementById("nqi-" + nq.iq);
    if (el) requestAnimationFrame(() => el.scrollIntoView({ block: "start" }));
  }
}
function nqOpenQuestion(id) {
  if (!NOSQL_INTERVIEW.some((q) => q.id === id)) return;
  nqStop();
  nq.tab = "interview";
  nq.id = null;
  nq.iq = id;
  nqi.open[id] = true;
  if (mode2 !== "nosql") setMode2("nosql");
  else {
    renderNosql();
    routeSync2();
  }
}
window.LR_NOSQL_INTERVIEW = {
  questions: NOSQL_INTERVIEW,
  run: (id) => {
    const q = NOSQL_INTERVIEW.find((x) => x.id === id);
    const db = NP_FRESH[q.engine](false);
    return npExec(q.engine, db, q.code).map((o) => ({ st: o.st, err: !!o.err, reply: o.reply }));
  }
};

// src/js/42-nosql-page.js
var NQ = NOSQL_DATA;
var NQ_LES = {};
NQ.lessons.forEach((L) => NQ_LES[L.id] = L);
var NQ_ORDER = NQ.tracks.flatMap((t) => t.lessons);
var nqTrackOf = (id) => NQ.tracks.find((t) => t.lessons.includes(id));
var nq = { tab: "learn", id: null, ch: "story", focus: false, open: {}, q: "", player: null, p: {} };
var nqP = (id) => {
  try {
    return JSON.parse(store4.get("lr.nosql." + id) || "null") || {};
  } catch (e) {
    return {};
  }
};
var nqSave = (id, f) => {
  const p = nqP(id);
  f(p);
  p.at = Date.now();
  store4.set("lr.nosql." + id, JSON.stringify(p));
};
var nqDone = (id) => !!nqP(id).watched;
var NQ_TABS = [["learn", "Learn", DS_ICON.learn], ["play", "Playground", DS_ICON.flask], ["practice", "Practice", DS_ICON.code], ["interview", "Interview prep", DS_ICON.check]];
document.addEventListener("keydown", (e) => {
  const P = nq.player;
  if (!P || !P.alive || mode3 !== "nosql" || !document.querySelector("#nosql .nq-stage")) return;
  if (e.target.closest && e.target.closest('input,textarea,select,[contenteditable="true"],.cm-editor')) return;
  if (e.key === " ") {
    e.preventDefault();
    P.act("play");
  } else if (e.key === "ArrowRight") {
    e.preventDefault();
    P.act("fwd");
  } else if (e.key === "ArrowLeft") {
    e.preventDefault();
    P.act("back");
  } else if (e.key === "Home") {
    e.preventDefault();
    P.act("first");
  } else if (e.key === "End") {
    e.preventDefault();
    P.act("last");
  } else if ((e.key === "f" || e.key === "F") && nq.id) {
    e.preventDefault();
    nqFocus(!nq.focus);
  }
});
function nqCounts() {
  return { all: NQ_ORDER.length, done: NQ_ORDER.filter(nqDone).length };
}
function nqNext() {
  const last = NQ_ORDER.map((id2) => [id2, nqP(id2).at || 0]).filter((x) => x[1]).sort((a, b) => b[1] - a[1])[0];
  if (last && !nqDone(last[0])) return { id: last[0], why: "Continue where you left off" };
  const id = NQ_ORDER.find((x) => !nqDone(x));
  return id ? { id, why: last ? "Next lesson" : "Start here" } : null;
}
function nqRows(t, cur) {
  const qq = nq.q.trim().toLowerCase();
  return t.lessons.map((id) => NQ_LES[id]).filter((L) => !qq || L.title.toLowerCase().includes(qq) || (L.tags || []).some((x) => x.includes(qq))).map((L) => {
    const st = nqDone(L.id) ? "done" : nqP(L.id).ch ? "started" : "new";
    const ico = st === "done" ? `<span class="ds-st done" aria-label="Complete">${DS_ICON.check}</span>` : st === "started" ? '<span class="ds-st started" aria-label="Started"></span>' : '<span class="ds-st" aria-label="Not started"></span>';
    return `<li class="ds-t db-tile${cur === L.id ? " cur" : ""}"><button type="button" data-les="${L.id}" ${cur === L.id ? 'aria-current="page"' : ""}><span class="db-thumb" data-thumb="${L.id}"></span><span class="db-tile-f">${ico}<span class="ds-tn">${esc7(L.title)}</span><span class="ds-tl">${esc7(L.level)}</span></span></button></li>`;
  }).join("");
}
function nqHotTrack() {
  const last = NQ_ORDER.map((id2) => [id2, nqP(id2).at || 0]).filter((x) => x[1]).sort((a, b) => b[1] - a[1])[0];
  const id = last ? last[0] : (nqNext() || {}).id;
  const t = NQ.tracks.find((t2) => t2.lessons.includes(id)) || NQ.tracks[0];
  return t && t.id;
}
function nqIndex() {
  const hot = nqHotTrack();
  return `<div class="ds-learn db-learn">
    <label class="ds-search">${DS_ICON.search}<input type="search" id="nq-q" placeholder="Find a topic, like quorum or sort key" value="${esc7(nq.q)}" autocomplete="off"></label>
    <ol class="ds-mods">${NQ.tracks.map((t, i) => {
    const rows = nqRows(t);
    if (nq.q && !rows) return "";
    const open = nq.q || nq.open[t.id] || nq.open[t.id] === void 0 && t.id === hot, done = t.lessons.filter(nqDone).length;
    return `<li class="ds-mod${open ? " open" : ""}"><button type="button" class="ds-mh" data-mod="${t.id}" aria-expanded="${!!open}">${lrRing("ds-mn", String(i + 1).padStart(2, "0"), done, t.lessons.length)}<span class="ds-mt"><b>${esc7(t.title)}</b><span>${esc7(t.blurb)}</span></span>
        <span class="ds-mc"><span class="tnum">${done}/${t.lessons.length}</span> lessons</span><svg class="ico ds-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>
        <ul class="ds-topics db-tiles" ${open ? "" : "hidden"}>${rows}</ul></li>`;
  }).join("")}</ol></div>`;
}
var NQ_THUMB = {};
function nqThumbs(box) {
  const els = [...box.querySelectorAll("[data-thumb]")];
  const one = () => {
    const el = els.shift();
    if (!el) return;
    if (!document.contains(el)) return;
    const id = el.dataset.thumb, L = NQ_LES[id], S = L && NQ_SIMS[L.sim];
    if (S) {
      if (!(id in NQ_THUMB)) NQ_THUMB[id] = nqTry(() => {
        const p = {};
        S.controls.forEach((c) => p[c.k] = c.def);
        const r = S.run(p);
        const st = r.steps[Math.floor((r.steps.length - 1) * 2 / 3)];
        return S.draw(st.view, p);
      }, "");
      if (NQ_THUMB[id]) dbThumb(el, NQ_THUMB[id]);
    }
    setTimeout(one, 0);
  };
  setTimeout(one, 30);
}
function nqWireIndex(box) {
  box.querySelectorAll("[data-les]").forEach((b) => b.onclick = () => nqOpen(b.dataset.les));
  box.querySelectorAll("[data-mod]").forEach((b) => b.onclick = () => {
    const li = b.parentElement, ul = li.querySelector(".ds-topics");
    nq.open[b.dataset.mod] = ul.hidden;
    ul.hidden = !nq.open[b.dataset.mod];
    li.classList.toggle("open", !ul.hidden);
    b.setAttribute("aria-expanded", !ul.hidden);
  });
  const qi = box.querySelector("#nq-q");
  if (qi) qi.oninput = () => {
    nq.q = qi.value;
    const pos = qi.selectionStart;
    renderNosql();
    const n = $3("#nq-q");
    n.focus();
    n.setSelectionRange(pos, pos);
  };
}
var NQ_GUIDE = [["story", "Story"], ["try", "Try it"], ["real", "Code"], ["trade", "Costs"], ["test", "Quiz"]];
function nqOpen(id, ch) {
  if (!NQ_LES[id]) return;
  if (typeof lrMark === "function") lrMark("nosql", id);
  nq.tab = "learn";
  nq.id = id;
  nq.ch = NQ_GUIDE.some((c) => c[0] === ch) ? ch : "story";
  if (mode3 !== "nosql") setMode3("nosql");
  else {
    renderNosql();
    routeSync3();
  }
  scrollTo(0, 0);
}
function nqRenderLesson() {
  const L = NQ_LES[nq.id], t = nqTrackOf(L.id), k = NQ_ORDER.indexOf(L.id), box = $3("#nosql");
  box.innerHTML = `<div class="ds-lesson nq-lesson${nq.focus ? " focus" : ""}">
    <div class="lr-subbar ds-sub"><button type="button" class="lr-back" id="nq-back">${DS_ICON.back}All NoSQL lessons</button><span class="lr-crumb">${esc7(t.title)} · ${t.lessons.indexOf(L.id) + 1} of ${t.lessons.length}</span><span class="spacer"></span>
      <div class="lr-pn"><button type="button" class="lr-pn-b" id="nq-pl" ${k > 0 ? "" : "disabled"}>${DS_ICON.prev}<span>Previous lesson</span></button><button type="button" class="lr-pn-b" id="nq-nl" ${k < NQ_ORDER.length - 1 ? "" : "disabled"}><span>Next lesson</span>${DS_ICON.next}</button></div></div>
    <div class="ds-desk">
      <div class="ds-guide" id="nq-guide" aria-label="Understand the concept">
        <header class="ds-lh"><p class="ds-lv">${esc7(L.level)} · ${esc7(t.title)}</p><h1>${esc7(L.title)}</h1></header>
        <div class="ds-basics"><section><h2>In one sentence</h2><p>${esc7(L.what)}</p></section><section><h2>In everyday terms</h2><p>${esc7(L.analogy)}</p></section></div>
        <section class="ds-now" id="nq-now" aria-label="Right now" aria-live="polite"></section>
        <div class="ds-gpart"><div class="ds-gtabs" role="tablist" aria-label="Lesson guide"></div><div class="ds-chbody" id="nq-chbody" role="tabpanel"></div><div class="ds-chnav" id="nq-chnav"></div></div>
      </div>
      <main class="ds-centre" id="nq-main" aria-label="Live simulation"><div class="ds-ctop"><button type="button" class="ds-tb ds-unfocus" id="nq-unfocus" ${nq.focus ? "" : "hidden"}>${DS_ICON.side}<span>Show the guide</span></button></div><div id="nq-player"></div></main>
    </div></div>`;
  const on = (s, f) => {
    const b = box.querySelector(s);
    if (b) b.onclick = f;
  };
  on("#nq-back", () => nqGo("learn"));
  on("#nq-pl", () => nqOpen(NQ_ORDER[k - 1]));
  on("#nq-nl", () => nqOpen(NQ_ORDER[k + 1]));
  on("#nq-unfocus", () => nqFocus(false));
  nqCentre(L);
  nqGuide(L);
}
function nqFocus(on) {
  nq.focus = on;
  const les = $3("#nosql .nq-lesson");
  if (!les) return;
  les.classList.toggle("focus", on);
  const u = $3("#nq-unfocus");
  if (u) u.hidden = !on;
  const b = $3('#nq-player [data-a="focus"]');
  if (b) b.setAttribute("aria-pressed", on);
}
function nqCentre(L) {
  if (nq.player) nq.player.kill();
  const host = $3("#nq-player");
  nq.player = nqPlayer(host, L.sim, {
    sims: NQ_SIMS,
    engines: NQ_ENGINES,
    focused: nq.focus,
    onFocus: () => nqFocus(!nq.focus),
    onStep: (P, st) => {
      const el = $3("#nq-now");
      if (el) el.innerHTML = `<p class="ds-now-h"><span>Right now</span><span class="tnum">${P.i + 1} of ${P.run.steps.length}</span></p><p class="ds-now-w">${st.note}</p>${st.why ? `<p class="ds-now-y">${st.why}</p>` : ""}`;
    },
    onEnd: () => {
      if (!nqP(L.id).watched) nqSave(L.id, (p) => {
        p.watched = 1;
      });
    }
  });
  if (!dsReduce()) nq.player.start();
}
function nqGuide(L) {
  const box = $3("#nosql"), ci = NQ_GUIDE.findIndex((c) => c[0] === nq.ch), k = NQ_ORDER.indexOf(L.id);
  nqSave(L.id, (p) => {
    p.ch = p.ch || {};
    p.ch[nq.ch] = 1;
  });
  const seen = nqP(L.id).ch || {};
  const tabs = box.querySelector(".ds-gtabs");
  tabs.innerHTML = NQ_GUIDE.map(([c, t]) => `<button type="button" role="tab" id="nq-gt-${c}" class="ds-gtab${seen[c] ? " seen" : ""}" data-ch="${c}" aria-selected="${c === nq.ch}" aria-controls="nq-chbody" tabindex="${c === nq.ch ? 0 : -1}">${t}</button>`).join("");
  box.querySelector("#nq-chbody").setAttribute("aria-labelledby", "nq-gt-" + nq.ch);
  box.querySelector("#nq-chnav").innerHTML = `${ci > 0 ? `<button type="button" class="btn sm" data-ch="${NQ_GUIDE[ci - 1][0]}">${DS_ICON.prev}${NQ_GUIDE[ci - 1][1]}</button>` : "<span></span>"}
    ${ci < NQ_GUIDE.length - 1 ? `<button type="button" class="btn sm" data-ch="${NQ_GUIDE[ci + 1][0]}">${NQ_GUIDE[ci + 1][1]} ${DS_ICON.next}</button>` : k < NQ_ORDER.length - 1 ? `<button type="button" class="btn sm" id="nq-nl2">Next lesson ${DS_ICON.next}</button>` : ""}`;
  const go = (c) => {
    nq.ch = c;
    nqGuide(L);
    routeSync3();
    const g = box.querySelector("#nq-guide"), part = box.querySelector(".ds-gpart");
    if (g && !dsNarrow()) g.scrollTop = Math.min(g.scrollTop, part.offsetTop - 8);
    else {
      const t = box.querySelector(".ds-gtabs");
      if (t && t.getBoundingClientRect().top < 48) t.scrollIntoView({ block: "start" });
    }
  };
  box.querySelectorAll(".ds-gpart [data-ch]").forEach((b) => b.onclick = () => {
    go(b.dataset.ch);
    if (b.getAttribute("role") === "tab") box.querySelector("#nq-gt-" + nq.ch).focus();
  });
  const nl = box.querySelector("#nq-nl2");
  if (nl) nl.onclick = () => nqOpen(NQ_ORDER[k + 1]);
  const T = [...tabs.querySelectorAll('[role="tab"]')];
  T.forEach((t, i) => t.onkeydown = (e) => {
    const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!d) return;
    e.preventDefault();
    e.stopPropagation();
    go(T[(i + d + T.length) % T.length].dataset.ch);
    box.querySelector("#nq-gt-" + nq.ch).focus();
  });
  NQ_CHAPTER[nq.ch](L, box.querySelector("#nq-chbody"));
}
var NQ_CHAPTER = {
  story: DB_CHAPTER.story,
  try(L, el) {
    el.innerHTML = `<div class="ds-read"><section class="ds-card"><span class="ds-kick">Change the inputs and watch what changes</span><p class="ds-note">Each button sets the simulation's inputs and plays it again from the start.</p>
      <ol class="nq-tries">${L.tries.map((x, i) => `<li><p>${esc7(x.say)}</p><button type="button" class="btn sm" data-try="${i}">${DS_ICON.play}Try it</button>${x.see ? `<p class="nq-see"><b>What you should see.</b> ${esc7(x.see)}</p>` : ""}</li>`).join("")}</ol></section>
      <section class="ds-card"><span class="ds-kick">On your own</span><p>${esc7(L.explore)}</p></section></div>`;
    el.querySelectorAll("[data-try]").forEach((b) => b.onclick = () => {
      const x = L.tries[+b.dataset.try];
      if (nq.player && nq.player.alive) {
        nq.player.set(x.set);
        const c = $3("#nq-main");
        if (c && dsNarrow()) c.scrollIntoView({ block: "start", behavior: "smooth" });
      }
    });
  },
  real(L, el) {
    el.innerHTML = `<div class="ds-read">${L.real.map((r) => `<section class="ds-card"><span class="ds-kick">${esc7(r.title)}</span>${r.note ? `<p>${esc7(r.note)}</p>` : ""}<pre class="nq-code"><code>${esc7(r.code)}</code></pre><p class="nq-lang">${esc7(r.lang)}</p></section>`).join("")}
      <p class="ds-note">This is the syntax you would type against the real product. The simulation runs the same operations on its model, labelled above the stage.</p></div>`;
  },
  trade: DB_CHAPTER.trade,
  test(L, el) {
    const st = nq.quiz && nq.quiz.id === L.id ? nq.quiz : nq.quiz = { id: L.id, ans: {} };
    const probs = (NQ.problems || []).filter((p) => (p.lessons || []).includes(L.id));
    const ivq = (NQ.interview || []).filter((q) => (q.lessons || []).includes(L.id));
    el.innerHTML = `<div class="ds-read"><section class="ds-card"><span class="ds-kick">Questions (optional)</span><ol class="ds-quiz">${L.quiz.map((x, i) => {
      const a = st.ans[i];
      return `<li><p class="ds-qq">${esc7(x.q)}</p><div class="ds-qo" role="group" aria-label="Answers">${x.opts.map((o, j) => `<button type="button" class="ds-qb${a != null && j === x.a ? " ok" : ""}${a === j && j !== x.a ? " no" : ""}" data-q="${i}" data-o="${j}" ${a != null ? "disabled" : ""}>${esc7(o)}</button>`).join("")}</div>
        ${a != null ? `<p class="ds-qr"><span class="${a === x.a ? "good" : "bad"}">${a === x.a ? "Right." : "Not quite."}</span> ${esc7(x.why)}</p>` : ""}</li>`;
    }).join("")}</ol></section>
      ${probs.length ? `<section class="ds-card"><span class="ds-kick">Practise it</span><ul class="ds-probs">${probs.map((p) => `<li><button type="button" class="ds-prob" data-prob="${p.id}"><span class="tnum">${p.n}</span><b>${esc7(p.title)}</b><small>${esc7(p.level)}</small></button></li>`).join("")}</ul></section>` : ""}
      ${ivq.length ? `<section class="ds-card"><span class="ds-kick">In interviews</span><ul class="nq-ivl">${ivq.map((q) => `<li><button type="button" class="link-btn inline" data-iq="${q.id}">${sqInline2(q.q)}</button></li>`).join("")}</ul></section>` : ""}</div>`;
    el.querySelectorAll("[data-q]").forEach((b) => b.onclick = () => {
      st.ans[+b.dataset.q] = +b.dataset.o;
      if (Object.keys(st.ans).length === L.quiz.length && !nqP(L.id).quiz) nqSave(L.id, (s) => {
        s.quiz = { right: L.quiz.filter((x, i) => st.ans[i] === x.a).length, of: L.quiz.length };
      });
      NQ_CHAPTER.test(L, el);
    });
    el.querySelectorAll("[data-prob]").forEach((b) => b.onclick = () => {
      if (typeof nqOpenProblem === "function") nqOpenProblem(b.dataset.prob);
    });
    el.querySelectorAll("[data-iq]").forEach((b) => b.onclick = () => {
      if (typeof nqOpenQuestion === "function") nqOpenQuestion(b.dataset.iq);
    });
  }
};
function nqStop() {
  if (nq.player) nq.player.kill();
  nq.player = null;
  if (typeof nqPlayStop === "function") nqPlayStop();
}
function nqGo(tab) {
  nq.tab = tab;
  if (tab === "learn") nq.id = null;
  if (mode3 !== "nosql") setMode3("nosql");
  else {
    renderNosql();
    routeSync3();
  }
  scrollTo(0, 0);
}
function nqTabReady(k) {
  return k === "learn" || k === "play" && typeof nqPlayRender === "function" || k === "practice" && typeof nqPracticeRender === "function" || k === "interview" && typeof nqInterviewRender === "function";
}
function renderNosql() {
  const box = $3("#nosql");
  if (!box) return;
  nqStop();
  if (!nqTabReady(nq.tab)) nq.tab = "learn";
  if (nq.tab === "learn" && nq.id && NQ_LES[nq.id]) return nqRenderLesson();
  if (nq.tab === "practice" && nq.prob && typeof nqRenderProblem === "function") return nqRenderProblem();
  let body = "";
  if (nq.tab === "learn") body = nqIndex();
  else body = '<div id="nq-root"></div>';
  const c = nqCounts(), tabs = NQ_TABS.filter((t) => nqTabReady(t[0])), nx = nqNext();
  const lede = "Documents, keys, columns, graphs and vectors, and what happens when your data lives on many machines. Every lesson runs a live model you can change and break.";
  const facts = [[NQ.lessons.length, "lessons"], [NQ.tracks.length, NQ.tracks.length === 1 ? "track" : "tracks"], [(NQ.problems || []).length, "problems"], [(NQ.interview || []).length, "interview questions"]].filter((x) => x[0]);
  const head = nq.tab === "learn" ? dbHero({
    id: "nq-mach",
    kick: "Course 2 · Databases",
    title: "NoSQL and Distributed Databases",
    lede,
    facts,
    done: c.done,
    all: c.all,
    next: nx ? { attr: `data-les="${nx.id}"`, text: `${nx.why}: ${NQ_LES[nx.id].title}` } : null
  }) : `<header class="ds-head"><h1>NoSQL and Distributed Databases</h1><p class="ds-lede">${esc7(lede)}</p></header>`;
  box.innerHTML = `<div class="lr-subbar nq-hubbar">${typeof lrAreaBack === "function" ? lrAreaBack("databases") : ""}</div><div class="ds-in db-mod">${head}
    ${tabs.length > 1 ? `<nav class="ds-tabs" role="tablist" aria-label="NoSQL sections">${tabs.map(([k, t, i]) => `<button type="button" role="tab" class="ds-tab" data-tab="${k}" aria-selected="${nq.tab === k}">${i}<span>${t}</span></button>`).join("")}</nav>` : ""}<div class="ds-body">${body}</div></div>`;
  box.querySelectorAll("[data-tab]").forEach((b) => b.onclick = () => nqGo(b.dataset.tab));
  dsTabKeys(box);
  if (nq.tab === "learn") {
    nqWireIndex(box);
    dbMachine($3("#nq-mach"), "nosql", { live: true, title: "Live: a cluster of nodes" });
    nqThumbs(box);
  } else if (nq.tab === "play" && typeof nqPlayRender === "function") nqPlayRender($3("#nq-root"));
  else if (nq.tab === "practice" && typeof nqPracticeRender === "function") nqPracticeRender($3("#nq-root"));
  else if (nq.tab === "interview" && typeof nqInterviewRender === "function") nqInterviewRender($3("#nq-root"));
}
PAGES.nosql = {
  el: "#nosql",
  tab: "databases",
  render: renderNosql,
  stop: nqStop,
  home() {
    nqStop();
    nq.id = null;
    nq.tab = "learn";
    renderNosql();
    routeSync3();
  },
  route: () => nq.tab === "learn" ? nq.id ? "/" + nq.id + (nq.ch !== "story" ? "/" + nq.ch : "") : "" : "/" + nq.tab + (nq.tab === "practice" && nq.prob ? "/" + nq.prob : nq.tab === "interview" && nq.iq ? "/" + nq.iq : ""),
  open(rest) {
    const p = (rest || "").split("/");
    if (NQ_LES[p[0]]) {
      const ch = NQ_GUIDE.some((c) => c[0] === p[1]) ? p[1] : "story";
      if (nq.tab === "learn" && nq.id === p[0] && $3("#nq-guide")) {
        if (nq.ch !== ch) {
          nq.ch = ch;
          nqGuide(NQ_LES[p[0]]);
        }
      } else {
        nq.tab = "learn";
        nq.id = p[0];
        nq.ch = ch;
        renderNosql();
      }
    } else if (["play", "practice", "interview"].includes(p[0])) {
      nq.tab = p[0];
      nq.id = null;
      if (p[0] === "practice") nq.prob = p[1] || null;
      if (p[0] === "interview") nq.iq = p[1] || null;
      renderNosql();
    } else {
      nq.tab = "learn";
      nq.id = null;
      renderNosql();
    }
  },
  search(add) {
    add("NoSQL and distributed databases", "Databases · the curriculum", () => nqGo("learn"));
    NQ.lessons.forEach((L) => add(L.title, "NoSQL lesson · " + nqTrackOf(L.id).title, () => nqOpen(L.id)));
  }
};
lrTrack({
  id: "nosql",
  stats: () => [[NQ.lessons.length, "lessons"], [(NQ.problems || []).length, "problems"], [(NQ.interview || []).length, "interview questions"]].filter((x) => x[0]),
  progress: () => {
    const c = nqCounts();
    return c.done ? `${c.done} of ${c.all} lessons done` : "";
  },
  pct: () => {
    const c = nqCounts();
    return c.done / Math.max(1, c.all);
  },
  next: () => {
    const n = nqNext();
    return n ? `${n.why === "Start here" ? "Start" : "Continue"}: ${NQ_LES[n.id].title}` : "";
  },
  visual: (el) => dbMachine(el, "nosql", { title: "Live: writes spreading over the nodes" })
});
window.LR_NOSQL = { data: NQ, sims: NQ_SIMS, state: nq, open: nqOpen, player: () => nq.player };
export {
  CS_CL,
  CS_COL,
  CS_MSGS,
  CS_ORDERS,
  CS_POSTS,
  DD_F,
  DD_KC,
  DD_ORDERS,
  GR_ACCTS,
  GR_ACTED,
  GR_APOS,
  GR_BORN,
  GR_BUY,
  GR_CITY,
  GR_DIRECTED,
  GR_F,
  GR_FANS,
  GR_FARM,
  GR_FILMS,
  GR_FPOS,
  GR_IDS,
  GR_PATS,
  GR_PEOPLE,
  GR_PROD,
  GR_ROADS,
  GR_SHE,
  GR_SHPOS,
  GR_SN_FRIEND,
  GR_SN_POS,
  GR_SPOS,
  GR_TEDGES,
  GR_TOWN,
  GR_TPOS,
  GR_WEB,
  GR_WEB_LINKS,
  MG_16MB,
  MG_ARRAY_Q,
  MG_COMMENT,
  MG_ESR,
  MG_ORDERS,
  MG_PRODUCTS,
  MG_SCHEMA,
  NOSQL_DATA,
  NP_DDB_TWEAK,
  NP_ENG,
  NP_EX,
  NP_FRESH,
  NP_HELP,
  NP_MAX_SHOW,
  NP_ORDERS,
  NP_REDIS_SEED,
  NP_REDIS_TWEAK,
  NP_RUN,
  NP_START,
  NP_VIEW,
  NQ,
  NQI_ENG,
  NQI_LV,
  NQP_ENG,
  NQP_LV,
  NQP_TWEAK,
  NQ_BLOG,
  NQ_BSONTYPE,
  NQ_BSON_TYPE,
  NQ_CAP,
  NQ_CHAPTER,
  NQ_CRC16,
  NQ_DDB_RESERVED,
  NQ_ENGINES,
  NQ_FOODS,
  NQ_FRIENDS,
  NQ_GLYPH,
  NQ_GUIDE,
  NQ_LES,
  NQ_METRIC,
  NQ_OK,
  NQ_ORDER,
  NQ_PEOPLE,
  NQ_R_CMDS,
  NQ_R_OVERHEAD,
  NQ_SIMS,
  NQ_TABS,
  NQ_THUMB,
  NQ_TYPE_NAMES,
  NQ_TYPE_ORDER,
  NqCollection,
  NqDdbError,
  NqError,
  NqGraph,
  NqHnsw,
  NqLsm,
  NqRedis,
  NqRedisError,
  NqTable,
  RD_LABEL,
  VX_DOCS,
  VX_H,
  VX_HQ,
  VX_POLICY,
  VX_Q,
  VX_SHOP,
  VX_W,
  csChip,
  csDraw,
  csFlow,
  csIx,
  csLsmView,
  csMsgs,
  csNodeCol,
  csQuorumView,
  csRing,
  csSp,
  ddBigOrders,
  ddDraw,
  ddJ,
  ddK,
  ddOrders,
  ddParts,
  ddShort,
  ddText,
  ddTry,
  ddU,
  grDraw,
  grFilmName,
  grFilmView,
  grFilms,
  grList,
  grMins,
  grPl,
  grScene,
  grTown,
  mgCatalogue,
  mgChanged,
  mgChip,
  mgDoc,
  mgFlow,
  mgFlowDraw,
  mgIndexDraw,
  mgIndexView,
  mgKey,
  mgOne,
  mgParse,
  mgPostSize,
  mgShop,
  mgWhy,
  np,
  npArgs,
  npChain,
  npDb,
  npDdb,
  npDdbRun,
  npDdbView,
  npDrawOut,
  npDrawState,
  npExec,
  npIds,
  npMongo,
  npMongoRun,
  npMongoView,
  npOutHtml,
  npParen,
  npPlain,
  npRedis,
  npRedisRun,
  npRedisView,
  npRun,
  npShowDocs,
  npSplit,
  nq,
  nqAcc,
  nqAggregate,
  nqApplyUpdate,
  nqBlogDocs,
  nqBloom,
  nqBound,
  nqBson,
  nqBucket,
  nqBytes,
  nqCandidates,
  nqCanon,
  nqCentre,
  nqChip,
  nqClone,
  nqCloud,
  nqCmp,
  nqComparable,
  nqCos,
  nqCounts,
  nqCrc16,
  nqDdbApplyUpdate,
  nqDdbClone,
  nqDdbCmp,
  nqDdbCond,
  nqDdbEq,
  nqDdbEval,
  nqDdbGetPath,
  nqDdbLex,
  nqDdbNumSize,
  nqDdbParser,
  nqDdbProject,
  nqDdbReserved,
  nqDdbSize,
  nqDdbType,
  nqDdbVal,
  nqDdbValSize,
  nqDeltaOfDelta,
  nqDocCard,
  nqDone,
  nqDot,
  nqDrop,
  nqEq,
  nqEuc,
  nqExpandPath,
  nqExpr,
  nqFieldMatch,
  nqFnv,
  nqFocus,
  nqGet,
  nqGlob,
  nqGo,
  nqGuide,
  nqHotLoad,
  nqHotTrack,
  nqInB,
  nqIndex,
  nqInterviewRender,
  nqIvf,
  nqKeySlot,
  nqKmeans,
  nqKnn,
  nqLeaderSim,
  nqMachine,
  nqMatch,
  nqMurmur3,
  nqNext,
  nqNorm,
  nqOid,
  nqOpMatch,
  nqOpen,
  nqOpenProblem,
  nqOpenQuestion,
  nqOrders,
  nqP,
  nqParse,
  nqPathTree,
  nqPct,
  nqPick,
  nqPlayRender,
  nqPracticeRender,
  nqPreds,
  nqProject,
  nqQueueMs,
  nqQuorumSim,
  nqRFloat,
  nqRInt,
  nqRPop,
  nqRScore,
  nqRSetExp,
  nqRShow,
  nqRSplit,
  nqRand,
  nqRange,
  nqRebalance,
  nqRecall,
  nqRenderLesson,
  nqRenderProblem,
  nqRing,
  nqRows,
  nqSave,
  nqSeries,
  nqSet,
  nqShow,
  nqSort,
  nqSortKey,
  nqStage,
  nqStop,
  nqTabReady,
  nqTable,
  nqThumbs,
  nqTokenFrac,
  nqTrackOf,
  nqTruthy,
  nqTryCode,
  nqType,
  nqUnset,
  nqUtf8,
  nqValidate,
  nqWireIndex,
  nqWires,
  nqZBound,
  nqZsorted,
  nqi,
  nqiCard,
  nqiSave,
  nqiSee,
  nqiState,
  nqp,
  nqpById,
  nqpCanon,
  nqpDraw,
  nqpDump,
  nqpEdKey,
  nqpJudge,
  nqpLastRead,
  nqpRule,
  nqpRun,
  nqpRunIt,
  nqpSame,
  nqpSave,
  nqpState,
  nqpSubmit,
  rdDraw,
  rdKeys,
  rdQ,
  rdRun,
  rdSay,
  rdScript,
  rdSp,
  renderNosql,
  vxCloud,
  vxDraw,
  vxF,
  vxPct,
  vxPlane,
  vxX,
  vxY
};
