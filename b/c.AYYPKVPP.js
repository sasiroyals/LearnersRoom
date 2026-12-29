import {
  SD_GLOSSARY
} from "./c.DFV54LCO.js";

// src/js/gen/design.SD_PROBLEMS.js
import { lrLight } from "lr-shell";
var SD_PROBLEMS = { "ad-clicks": { "id": "ad-clicks", "title": "Ad click counting", "level": "Hard", "focus": "Stream processing, deduplication, reconciliation", "analogy": "Think of a coupon desk at a shopping centre. You hand over a coupon, the clerk drops a copy in a tray and points you to the shop straight away. Behind the desk, someone tallies the tray every minute for the shops' live dashboards, and at night an accountant recounts every coupon to make sure nobody was over-charged.", "summary": "When someone clicks an ad, send them to the advertiser's site instantly, and record the click so advertisers can see click counts per ad, per minute, within seconds. Advertisers pay per click, so the counts must be accurate and fraud-resistant.", "edge": [["browser", "click"], ["browser", "site"], ["click", "stream"], ["stream", "agg"], ["agg", "olap"], ["stream", "raw"], ["raw", "recon"], ["recon", "olap"], ["dash", "olap"]], "node": [{ "id": "browser", "label": "User's browser", "kind": "client", "tools": "Web browser, iOS or Android app", "x": 90, "y": 200, "note": "Shows an ad. When clicked, the link goes to our click service first, which then redirects to the advertiser." }, { "id": "click", "label": "Click service", "kind": "service", "tools": "Go, Java Spring Boot or Node.js, run on Kubernetes", "x": 300, "y": 200, "note": "Records the click event on the stream and redirects the user. It must be fast and must not lose clicks; it does no counting itself." }, { "id": "site", "label": "Advertiser site", "kind": "ext", "tools": "The advertiser's own website", "x": 300, "y": 420, "note": "Where the user wanted to go. The redirect should add only a few milliseconds." }, { "id": "stream", "label": "Click stream", "kind": "stream", "tools": "Apache Kafka, Amazon Kinesis", "x": 530, "y": 90, "note": "Kafka or Kinesis, partitioned by ad ID. Keeps every click for days, so the aggregation can be replayed and checked." }, { "id": "agg", "label": "Stream aggregator", "kind": "worker", "tools": "Apache Flink, Spark Structured Streaming", "x": 770, "y": 90, "note": "Flink jobs that count clicks per ad per minute, in memory, and write each finished minute to the analytics database." }, { "id": "raw", "label": "Click archive", "kind": "store", "tools": "Amazon S3, Google Cloud Storage", "x": 530, "y": 260, "note": "Every raw click, copied from the stream to object storage. The ground truth for reconciliation and audits." }, { "id": "recon", "label": "Reconcile job", "kind": "worker", "tools": "Apache Spark batch job, Airflow", "x": 530, "y": 430, "note": "A nightly batch job (such as Spark) that recounts yesterday's clicks from the archive and corrects any minute where the streaming count was off." }, { "id": "olap", "label": "Analytics DB", "kind": "db", "tools": "Apache Druid, ClickHouse, Apache Pinot", "x": 770, "y": 290, "note": "A column store built for fast aggregate queries over time ranges, such as ClickHouse or Pinot. Stores one row per ad per minute, not one per click." }, { "id": "dash", "label": "Advertiser dashboard", "kind": "client", "tools": "Web browser, iOS or Android app", "x": 770, "y": 460, "note": "Advertisers query clicks over time ranges, grouped by ad, campaign or minute." }], "chapters": 5 }, "api-metering": { "id": "api-metering", "title": "API usage metering", "level": "Hard", "focus": "Exactly-once counts for billing, quotas, late events", "analogy": "Think of a toll road. Every booth counts cars and phones a running total to head office now and then, so a driver who has used up their monthly pass can be stopped at the next booth within a minute. Separately, every ticket goes into a sealed box that is counted carefully at the end of the month, each ticket once and only once, because that count is what drivers are billed for.", "summary": "Customers pay per API call. Count every call accurately enough to bill on (never twice, never missed), stop customers who reach their plan's limit within seconds, and show them their usage live, while handling crashes, retries and events that arrive late.", "edge": [["client", "gw"], ["gw", "backend"], ["gw", "quota"], ["gw", "stream"], ["stream", "agg"], ["agg", "usage"], ["agg", "quota"], ["billing", "usage"]], "node": [{ "id": "client", "label": "Customer's code", "kind": "client", "tools": "Any program with an API key", "x": 90, "y": 240, "note": "Calls our API with its key. Sometimes retries the same request." }, { "id": "gw", "label": "API gateways", "kind": "gateway", "tools": "Envoy, NGINX or a custom gateway", "x": 280, "y": 240, "note": "Check the key and the quota, pass the call on, and emit one usage event per call with a unique request id." }, { "id": "backend", "label": "Backend APIs", "kind": "service", "tools": "Our product services", "x": 480, "y": 400, "note": "Do the actual work the customer pays for." }, { "id": "quota", "label": "Quota counters", "kind": "cache", "tools": "Redis cluster", "x": 480, "y": 70, "note": "Approximate live usage per customer this month, updated every second by gateways. Good enough to enforce limits, not to bill on." }, { "id": "stream", "label": "Usage events", "kind": "stream", "tools": "Kafka with idempotent producers", "x": 480, "y": 240, "note": "One event per call, partitioned by customer, kept 7 days." }, { "id": "agg", "label": "Usage aggregators", "kind": "worker", "tools": "Flink, Kafka Streams with transactions", "x": 690, "y": 240, "note": "Drop duplicate request ids, sum calls per customer per hour, and write totals together with their stream position in one transaction." }, { "id": "usage", "label": "Usage ledger", "kind": "db", "tools": "PostgreSQL or a warehouse table", "x": 690, "y": 420, "note": "Hourly totals per customer and endpoint. The figure invoices are made from." }, { "id": "billing", "label": "Billing", "kind": "service", "tools": "Invoicing service", "x": 880, "y": 420, "note": "Turns closed months of usage into invoices; shows customers their live usage." }], "chapters": 5 }, "audit-log": { "id": "audit-log", "title": "Tamper-evident audit log", "level": "Medium", "focus": "Append-only writes, hash chains, cheap long retention", "analogy": "Think of a bound ledger with numbered pages, where every new line also copies a fingerprint of the line above it. Tear out a page or change one word, and every fingerprint after it stops matching. Once a day the last fingerprint is read out and written down somewhere you cannot reach, so not even the ledger's keeper can quietly rewrite history.", "summary": "Record who did what to which data (viewed a medical record, changed a salary, exported a customer list) across every service, keep it for seven years, and be able to prove to an auditor that nobody, including our own administrators, has changed or deleted a single entry.", "edge": [["apps", "ingest"], ["ingest", "stream"], ["stream", "writer"], ["writer", "hot"], ["writer", "archive"], ["writer", "witness"], ["auditor", "query"], ["query", "hot"], ["query", "archive"], ["query", "witness"]], "node": [{ "id": "apps", "label": "Our services", "kind": "service", "tools": "Every service that touches sensitive data", "x": 90, "y": 230, "note": "Each sends 'Dr Rao viewed patient 18's record at 09:14 from ward PC 7' through a small audit library." }, { "id": "ingest", "label": "Audit intake", "kind": "service", "tools": "Small HTTP or gRPC service", "x": 260, "y": 230, "note": "Checks the record's shape and the caller's identity, and only answers 'saved' once the record is safely in the stream." }, { "id": "stream", "label": "Audit stream", "kind": "stream", "tools": "Kafka or Kinesis, replicated 3 times", "x": 430, "y": 230, "note": "Holds records in order, per partition, until the chain writers have handled them." }, { "id": "writer", "label": "Chain writers", "kind": "worker", "tools": "One writer per partition", "x": 610, "y": 230, "note": "Give each record a sequence number and a hash that includes the previous record's hash. That link is what makes tampering visible." }, { "id": "hot", "label": "Recent records", "kind": "db", "tools": "Append-only table: OpenSearch, ClickHouse or PostgreSQL", "x": 610, "y": 70, "note": "The last 90 days, indexed for search. The database user the writers use can insert but never update or delete." }, { "id": "archive", "label": "Write-once archive", "kind": "store", "tools": "Object storage with a compliance lock (S3 Object Lock, GCS retention)", "x": 610, "y": 420, "note": "Hourly compressed files kept for seven years. The storage itself refuses deletes until the retention date, even for administrators." }, { "id": "witness", "label": "Outside witness", "kind": "ext", "tools": "A separate account run by another team, or a public timestamping service", "x": 860, "y": 420, "note": "Each day's final hash is published here. Even someone with full control of our systems cannot change what was published." }, { "id": "query", "label": "Audit search", "kind": "service", "tools": "Search and verification service", "x": 810, "y": 150, "note": "Answers 'who looked at patient 18 this year?' and checks the hash chain while it reads." }, { "id": "auditor", "label": "Auditor", "kind": "client", "tools": "Browser", "x": 860, "y": 40, "note": "A compliance officer or outside auditor." }], "chapters": 5 }, "chat": { "id": "chat", "title": "Chat messaging", "level": "Hard", "focus": "WebSockets, delivery guarantees, offline users", "analogy": "Think of a post office that also runs a delivery van to your door. While you are home (online), the van drops letters off instantly. When you are out, letters wait in your PO box (the inbox) and you get a text saying `you have mail`. A letter is taken out of the PO box only when you sign for it, so nothing is ever lost.", "summary": "Send messages between people and groups in real time, keep them for people who are offline, and deliver every message even when phones lose signal halfway through.", "edge": [["alice", "chat1"], ["bob", "chat2"], ["chat1", "pubsub"], ["chat2", "pubsub"], ["chat1", "db"], ["chat2", "db"], ["chat1", "push"], ["push", "bob"]], "node": [{ "id": "alice", "label": "Alice's phone", "kind": "client", "tools": "Web browser, iOS or Android app", "x": 90, "y": 120, "note": "Keeps one WebSocket connection open to a chat server while the app is open. Messages go both ways on it with no new request each time. (A load balancer in front picks the server when she connects; it is left out to keep the picture clear.)" }, { "id": "bob", "label": "Bob's phone", "kind": "client", "tools": "Web browser, iOS or Android app", "x": 90, "y": 390, "note": "Bob's connection landed on a different chat server. Each server holds connections for hundreds of thousands of users." }, { "id": "chat1", "label": "Chat server 1", "kind": "service", "tools": "Go, Java Spring Boot or Node.js, run on Kubernetes", "x": 400, "y": 120, "note": "Holds Alice's open connection. It stores messages, acknowledges them, and passes them on through pub/sub. Chat servers keep no important data themselves, so losing one only drops connections, which clients reopen." }, { "id": "chat2", "label": "Chat server 2", "kind": "service", "tools": "Go, Java Spring Boot or Node.js, run on Kubernetes", "x": 400, "y": 390, "note": "Holds Bob's connection. When Bob connected, this server subscribed to Bob's channel, so anything published for Bob reaches it." }, { "id": "pubsub", "label": "Pub/sub", "kind": "stream", "tools": "Redis Pub/Sub, NATS", "x": 640, "y": 265, "note": "Redis pub/sub with one channel per user. A chat server publishes to `user:bob` without needing to know which server Bob is on; whichever server subscribed gets it." }, { "id": "db", "label": "Message store", "kind": "db", "tools": "Cassandra, ScyllaDB, Amazon DynamoDB", "x": 880, "y": 120, "note": "Every message, plus an inbox of undelivered message IDs for each user. Partitioned by chat ID and sorted by time, in a store built for heavy writes such as Cassandra or DynamoDB." }, { "id": "push", "label": "Push service", "kind": "ext", "tools": "Apple Push Notification service, Firebase Cloud Messaging", "x": 250, "y": 488, "note": "Apple and Google's push notification services. Used only to wake up a phone whose app is closed, so it can reconnect and fetch messages." }], "chapters": 5 }, "collab-editor": { "id": "collab-editor", "title": "Collaborative editor", "level": "Hard", "focus": "Operational transforms, CRDTs, presence", "analogy": "Think of two people editing one printed page with a referee in the middle. Each says what they changed (`insert 'Hi' at position 0`), not the whole page. If two changes cross, the referee adjusts the later one so it still lands in the right place, and reads the final order out to both. Little name tags on the page show where everyone's pen is.", "summary": "Several people edit the same document at once and see each other's typing and cursors live. Every edit must end with everyone seeing exactly the same text, even when two people type at the same spot at the same moment.", "edge": [["ana", "lb"], ["ben", "lb"], ["lb", "doc"], ["doc", "log"], ["doc", "snap"], ["doc", "presence"]], "node": [{ "id": "ana", "label": "Ana's browser", "kind": "client", "tools": "Web browser, iOS or Android app", "x": 90, "y": 120, "note": "Applies her own keystrokes instantly, sends them as small operations, and applies others' operations as they arrive." }, { "id": "ben", "label": "Ben's browser", "kind": "client", "tools": "Web browser, iOS or Android app", "x": 90, "y": 400, "note": "Same document, open at the same time." }, { "id": "lb", "label": "Load balancer", "kind": "lb", "tools": "NGINX, HAProxy, AWS Application Load Balancer", "x": 320, "y": 260, "note": "Sends every connection for one document to the same document server (sticky by document ID)." }, { "id": "doc", "label": "Document server", "kind": "service", "tools": "Go, Java Spring Boot or Node.js, run on Kubernetes", "x": 570, "y": 260, "note": "Holds the live document in memory, puts operations in one order, transforms ones that crossed, and broadcasts them over WebSockets." }, { "id": "log", "label": "Operation log", "kind": "db", "tools": "PostgreSQL, Amazon DynamoDB", "x": 840, "y": 120, "note": "Every operation in order, with its version number. Written before it is broadcast." }, { "id": "snap", "label": "Snapshots", "kind": "store", "tools": "Amazon S3, Google Cloud Storage", "x": 840, "y": 400, "note": "The full document every few hundred operations, so loading it does not replay its whole history." }, { "id": "presence", "label": "Presence", "kind": "cache", "tools": "Redis", "x": 570, "y": 450, "note": "Who is in the document and where their cursor is. Kept in memory only; it does not matter if it is lost." }], "chapters": 5 }, "distributed-cache": { "id": "distributed-cache", "title": "Distributed cache", "level": "Hard", "focus": "Eviction, consistent hashing, replication", "analogy": "Think of a row of lockers in a school corridor. Your name decides which locker you use, so you always know where to look without asking anyone. When a locker is full, the thing nobody has touched for longest is thrown out. If one locker breaks, only the people who used that locker move, and a spare key copy (a replica) means their stuff is not lost.", "summary": "Build a fast in-memory key-value store, like Redis, spread across many machines: get and set in about a millisecond, expire old keys, evict when memory is full, and keep working when a machine dies.", "edge": [["app", "n1"], ["app", "n2"], ["app", "n3"], ["n2", "r2"], ["app", "db"], ["config", "app"], ["app", "r2"]], "node": [{ "id": "app", "label": "App server", "kind": "client", "tools": "Web browser, iOS or Android app", "x": 90, "y": 260, "note": "Uses a cache client library that knows the hash ring, so it can work out which node holds a key without asking anyone." }, { "id": "n1", "label": "Cache node A", "kind": "cache", "tools": "Redis Cluster, Memcached", "x": 420, "y": 90, "note": "Holds the keys whose hash lands in its part of the ring. A hash map for lookups plus a linked list in least-recently-used order." }, { "id": "n2", "label": "Cache node B", "kind": "cache", "tools": "Redis Cluster, Memcached", "x": 420, "y": 260, "note": "Another slice of the keys. Copies every write to its replica." }, { "id": "n3", "label": "Cache node C", "kind": "cache", "tools": "Redis Cluster, Memcached", "x": 420, "y": 430, "note": "A third slice. Adding more nodes adds more memory and more throughput." }, { "id": "r2", "label": "Replica of B", "kind": "cache", "tools": "Redis replica", "x": 700, "y": 350, "note": "Receives node B's writes asynchronously. If B dies, it is promoted and takes over B's keys." }, { "id": "config", "label": "Cluster config", "kind": "db", "tools": "ZooKeeper, etcd, Consul", "x": 700, "y": 80, "note": "Knows which nodes are alive and where they sit on the ring (for example ZooKeeper or etcd). Clients watch it and update their ring when it changes." }, { "id": "db", "label": "Database", "kind": "db", "tools": "PostgreSQL, MySQL, Amazon DynamoDB", "x": 700, "y": 450, "note": "The real source of truth. The cache only holds copies, so anything evicted or lost can be fetched again from here." }], "chapters": 5 }, "email-delivery": { "id": "email-delivery", "title": "Bulk email delivery", "level": "Medium", "focus": "Send queues, provider limits, bounces and suppression", "analogy": "Think of a post office sending a million letters for a school. It sorts them by destination town first, because each town's sorting office only accepts so many sacks an hour. It never posts to an address that came back 'no such person' last time, and it keeps a ledger of what was posted, delivered and returned. Post too fast or to bad addresses, and towns start refusing everything with your stamp on it.", "summary": "Customers send newsletters and receipts to millions of people through our API. Receiving mail servers limit how fast each sender may deliver, and punish senders who mail bad addresses. Send as fast as each receiver allows, never mail people who unsubscribed or bounced, and tell customers what happened to every message.", "edge": [["sender", "api"], ["api", "suppress"], ["api", "queue"], ["api", "status"], ["queue", "mta"], ["mta", "mx"], ["mta", "events"], ["events", "status"], ["events", "suppress"]], "node": [{ "id": "sender", "label": "Customer's app", "kind": "client", "tools": "A school, shop or newsletter using our API", "x": 90, "y": 240, "note": "Asks us to send a message to one person or a campaign to a list." }, { "id": "api", "label": "Send API", "kind": "service", "tools": "REST service", "x": 270, "y": 240, "note": "Checks the request, drops suppressed addresses, saves each message and queues it by receiving domain." }, { "id": "suppress", "label": "Suppression list", "kind": "cache", "tools": "Redis set or Bloom filter, backed by a database", "x": 270, "y": 60, "note": "Addresses we must never mail again for this customer: unsubscribed, hard-bounced or marked as spam." }, { "id": "queue", "label": "Send queues", "kind": "queue", "tools": "One queue per receiving domain (SQS, RabbitMQ, Kafka partitions)", "x": 480, "y": 240, "note": "Messages waiting to go out, split by receiving domain so each can be paced on its own." }, { "id": "mta", "label": "Mail senders", "kind": "worker", "tools": "Mail transfer agents (Postfix, Haraka, custom)", "x": 680, "y": 240, "note": "Open SMTP connections to receiving servers, sign each message (DKIM), and pace each domain to what it accepts." }, { "id": "mx", "label": "Receiving mail servers", "kind": "ext", "tools": "The mail servers of every inbox provider and company", "x": 870, "y": 240, "note": "Accept, delay (4xx) or reject (5xx) each message. They watch our bounce and complaint rates." }, { "id": "events", "label": "Delivery events", "kind": "stream", "tools": "Kafka or Kinesis", "x": 680, "y": 430, "note": "Delivered, deferred, bounced, complained, opened: one event per thing that happens to a message." }, { "id": "status", "label": "Message status", "kind": "db", "tools": "Cassandra or DynamoDB", "x": 400, "y": 430, "note": "The latest state of every message, so customers can look up any message and see campaign totals." }], "chapters": 5 }, "feature-flags": { "id": "feature-flags", "title": "Feature flag service", "level": "Medium", "focus": "Read-mostly config, local evaluation, fast safe rollout", "analogy": "Think of a theatre's lighting board. The technician sets the cues once, and each lamp keeps shining from its own memory of the cue until it hears a change. If the cable to the board is cut mid-show, the lamps do not go dark: they hold their last setting. A good flag system works the same way: decisions are made beside each app, from a copy of the rules, and a change reaches every copy in seconds.", "summary": "Let engineers turn features on for 10% of users, one country or one customer, and switch a broken feature off everywhere within seconds. Apps check flags on almost every request, so a check must cost microseconds and keep working even if the flag service is down.", "edge": [["admin", "api"], ["api", "rules"], ["api", "bus"], ["api", "snap"], ["bus", "relay"], ["relay", "app"], ["app", "snap"], ["user", "app"]], "node": [{ "id": "admin", "label": "Flag dashboard", "kind": "client", "tools": "Internal web app", "x": 90, "y": 110, "note": "Where engineers create flags, set rollout percentages and targeting rules, and press the kill switch." }, { "id": "api", "label": "Flag admin API", "kind": "service", "tools": "Go or Java service", "x": 290, "y": 110, "note": "Checks who may change which flag, validates the rules, saves a new version and announces it." }, { "id": "rules", "label": "Flag rules", "kind": "db", "tools": "PostgreSQL", "x": 500, "y": 50, "note": "Every flag, its rules and every past version, with who changed what and when. Small: a few thousand flags." }, { "id": "bus", "label": "Change stream", "kind": "stream", "tools": "Kafka, NATS, Redis Streams", "x": 500, "y": 200, "note": "Carries 'flag checkout-v2 is now version 18' to every relay." }, { "id": "snap", "label": "Rules snapshot", "kind": "cdn", "tools": "S3 or GCS behind a CDN", "x": 760, "y": 90, "note": "The whole rule set as one file, rewritten on every change. New app servers download it at start-up, and every SDK re-reads it every 60 seconds as a safety net." }, { "id": "relay", "label": "Flag relays", "kind": "service", "tools": "Server-sent events or gRPC streams", "x": 760, "y": 260, "note": "Hold an open connection to every app server's flag SDK and push each change down it." }, { "id": "app", "label": "App servers (with SDK)", "kind": "service", "tools": "Your services, each with the flag SDK library inside", "x": 500, "y": 400, "note": "The SDK keeps the full rule set in memory and evaluates flags locally: no network call per check. It keeps the last good rules if it loses contact." }, { "id": "user", "label": "Customer's browser", "kind": "client", "tools": "Any browser or app", "x": 250, "y": 430, "note": "Never talks to the flag system. It simply gets whichever version of the feature its request was given." }], "chapters": 5 }, "file-sync": { "id": "file-sync", "title": "File storage and sync", "level": "Medium", "focus": "Large uploads, presigned URLs, change sync", "analogy": "Think of a library that stores books in numbered chapters. When you hand in a new edition where only chapter 37 changed, the librarian only takes chapter 37 from you, because the other 99 chapters are already on the shelf. Every reader's copy is then updated by checking a list of `what changed since you last visited`.", "summary": "Upload files of any size, download them anywhere, and keep every device in sync automatically. The key ideas: file bytes never pass through our servers, big files move in chunks, and devices ask only for what changed.", "edge": [["laptop", "gw"], ["phone", "gw"], ["gw", "meta"], ["meta", "db"], ["laptop", "store"], ["phone", "store"], ["store", "meta"]], "node": [{ "id": "laptop", "label": "Laptop", "kind": "client", "tools": "Web browser, iOS or Android app", "x": 90, "y": 110, "note": "The desktop app watches a local folder. When a file changes, it splits it into 4 MB chunks, fingerprints each chunk with a hash, and uploads only what is new." }, { "id": "phone", "label": "Phone", "kind": "client", "tools": "Web browser, iOS or Android app", "x": 90, "y": 410, "note": "Another device signed in to the same account. It keeps asking `what changed since my last sync?` and downloads the answer." }, { "id": "gw", "label": "API gateway", "kind": "gateway", "tools": "AWS API Gateway, Kong, NGINX", "x": 300, "y": 160, "note": "Checks the user's sign-in and routes metadata requests. File bytes never come through here." }, { "id": "meta", "label": "File service", "kind": "service", "tools": "Go, Java Spring Boot or Node.js, run on Kubernetes", "x": 550, "y": 160, "note": "Handles everything except the bytes: file names, folders, versions, sharing, and the list of chunks that make up each file. It signs short-lived URLs that let a device talk to storage directly." }, { "id": "db", "label": "Metadata DB", "kind": "db", "tools": "PostgreSQL, MySQL (Vitess)", "x": 840, "y": 160, "note": "One row per file and per chunk, plus a change log per user with an increasing sequence number. Devices remember the last number they saw." }, { "id": "store", "label": "Blob storage", "kind": "store", "tools": "Amazon S3, Google Cloud Storage", "x": 550, "y": 440, "note": "Object storage such as Amazon S3. Holds the chunks, named by their hash. It is built for huge amounts of data and lets clients upload and download directly with presigned URLs." }], "chapters": 5 }, "fraud-check": { "id": "fraud-check", "title": "Real-time fraud check", "level": "Hard", "focus": "Millisecond budgets, live features, fail-open or fail-closed", "analogy": "Think of a shop assistant at a busy till who has two seconds to decide whether to accept a card. They do not phone the bank's head office; they glance at a few things they already know: has this person tried three cards already today, is this far more than they usually spend, does the address match. If their notes are missing, they still decide, using simple house rules: small sums go through, big ones need ID.", "summary": "Every card payment on our platform must be scored for fraud before it is approved, inside a budget of about 30 milliseconds. Use live facts about the card, device and shopper that are seconds old, block card-testing attacks as they happen, and decide sensibly when part of the system is down.", "edge": [["checkout", "score"], ["score", "feat"], ["score", "review"], ["score", "labels"], ["checkout", "stream"], ["stream", "agg"], ["agg", "feat"], ["analyst", "review"], ["analyst", "labels"]], "node": [{ "id": "checkout", "label": "Payment service", "kind": "service", "tools": "Our payment API", "x": 90, "y": 240, "note": "Asks 'approve, decline or check further?' before sending a payment to the card network. Will not wait longer than its budget." }, { "id": "score", "label": "Fraud scorer", "kind": "service", "tools": "Model server with a rules engine (Go, Java, ONNX runtime)", "x": 320, "y": 240, "note": "Fetches live features, runs the model and the rules, and returns a decision within the budget." }, { "id": "feat", "label": "Live features", "kind": "cache", "tools": "Redis or an in-memory feature store", "x": 540, "y": 90, "note": "Counts and averages per card, device, email and address: payments in the last 10 minutes, cards seen on this device today, usual spend." }, { "id": "stream", "label": "Payment events", "kind": "stream", "tools": "Kafka or Kinesis", "x": 320, "y": 430, "note": "Every payment attempt and its outcome, used to keep features fresh." }, { "id": "agg", "label": "Feature builders", "kind": "worker", "tools": "Stream processors (Flink, Kafka Streams)", "x": 540, "y": 430, "note": "Update sliding-window counts within a second or two of each payment." }, { "id": "review", "label": "Review queue", "kind": "queue", "tools": "Work queue with a case tool", "x": 760, "y": 240, "note": "Payments the model was unsure about, held for a person to look at." }, { "id": "labels", "label": "Decisions and outcomes", "kind": "db", "tools": "Data warehouse table", "x": 760, "y": 430, "note": "Every decision, the features behind it and the eventual truth (chargeback or not). Used to retrain the model." }, { "id": "analyst", "label": "Fraud analyst", "kind": "client", "tools": "Case review tool", "x": 880, "y": 90, "note": "Reviews held payments and marks confirmed fraud." }], "chapters": 5 }, "id-generator": { "id": "id-generator", "title": "Unique ID generator", "level": "Easy", "focus": "Time-ordered 64-bit IDs, clocks, no coordination", "analogy": "Think of a bakery where every counter prints its own ticket numbers. Each ticket starts with the time, then the counter's own number, then how many tickets that counter has printed this second. Two counters can never print the same ticket, and nobody has to phone a central office to get the next number.", "summary": "Hand every service in the company a unique 64-bit number before it writes a row, about 120,000 times a second. The numbers should sort roughly by time, and making them must never wait on a database.", "edge": [["orders", "lb"], ["lb", "ida"], ["lb", "idb"], ["ida", "registry"], ["idb", "registry"], ["ida", "clock"], ["idb", "clock"], ["orders", "db"]], "node": [{ "id": "orders", "label": "Order service", "kind": "client", "tools": "Any internal service: Java, Go or Python, on Kubernetes", "x": 100, "y": 250, "note": "One of hundreds of services that need an ID before they can save something. It calls the ID service, then writes its row with that ID as the primary key." }, { "id": "lb", "label": "Load balancer", "kind": "lb", "tools": "Envoy, NGINX, AWS Network Load Balancer", "x": 290, "y": 250, "note": "Spreads calls across the ID servers in two zones and stops sending to a server that fails its health check." }, { "id": "ida", "label": "ID servers, zone A", "kind": "service", "tools": "A small Go or Rust service; Twitter's open-source Snowflake design, Sony's Sonyflake", "x": 500, "y": 130, "note": "Builds each ID from three parts: milliseconds since our own start date, this server's worker number and a counter for this millisecond. Needs nothing from any other server to do it." }, { "id": "idb", "label": "ID servers, zone B", "kind": "service", "tools": "Same service, in a second availability zone", "x": 500, "y": 370, "note": "An identical group in another zone, with different worker numbers. If zone A is lost, these keep handing out IDs." }, { "id": "registry", "label": "Worker registry", "kind": "db", "tools": "etcd, Apache ZooKeeper, Consul", "x": 760, "y": 250, "note": "Hands each starting server a worker number (0 to 1,023) on a short lease. While a server holds the lease, no other server can use its number." }, { "id": "clock", "label": "Time source", "kind": "ext", "tools": "NTP or chrony, Amazon Time Sync Service", "x": 760, "y": 440, "note": "Keeps each server's clock close to real time. IDs depend on the clock, so a clock that jumps backwards is the main danger." }, { "id": "db", "label": "Orders database", "kind": "db", "tools": "PostgreSQL, MySQL, Cassandra", "x": 290, "y": 440, "note": "Not part of the ID service. It stores the order row, keyed by the new ID. Time-ordered keys keep its index pages filling in order." }], "chapters": 5 }, "inference-router": { "id": "inference-router", "title": "AI inference router", "level": "Hard", "focus": "GPU pools, batching, admission control, streaming", "analogy": "Think of a busy pizza kitchen with a few huge ovens. Baking one pizza at a time would waste them, so the chef slides each new pizza in as soon as there is room, alongside the ones already baking. Small, simple orders go to a quick side oven. And when the ticket rail is full, the host tells new arrivals honestly how long the wait is instead of taking orders the kitchen cannot cook.", "summary": "Developers send prompts to our AI models through one API and watch the answer stream back word by word. GPU servers are expensive and few, so keep them full by batching many requests together, send each request to the right model pool, refuse work fairly when there is too much, and keep streams alive when a server dies.", "edge": [["user", "gw"], ["gw", "router"], ["router", "registry"], ["router", "queue"], ["queue", "gpu"], ["gpu", "router"], ["router", "small"], ["gpu", "usage"], ["small", "usage"]], "node": [{ "id": "user", "label": "Developers' apps", "kind": "client", "tools": "Any app calling our API", "x": 80, "y": 240, "note": "Send a prompt and read the answer as a stream of tokens." }, { "id": "gw", "label": "API gateway", "kind": "gateway", "tools": "Envoy or a custom gateway", "x": 240, "y": 240, "note": "Checks the API key and the customer's token-per-minute budget, and keeps the streaming connection open." }, { "id": "router", "label": "Inference router", "kind": "service", "tools": "Go or Rust service", "x": 420, "y": 240, "note": "Picks the model pool, checks how long the wait would be, queues the request or refuses it, and relays tokens back." }, { "id": "registry", "label": "Model registry", "kind": "db", "tools": "PostgreSQL", "x": 420, "y": 60, "note": "Which models exist, which GPU pools serve them, and each pool's current health." }, { "id": "queue", "label": "Request queues", "kind": "queue", "tools": "One in-memory priority queue per model pool", "x": 600, "y": 140, "note": "Requests waiting for a free batch slot, ordered by priority tier, then arrival." }, { "id": "gpu", "label": "Large-model GPU servers", "kind": "worker", "tools": "8-GPU servers running an inference engine (vLLM, TensorRT-LLM, TGI)", "x": 800, "y": 140, "note": "Each runs one copy of the large model and generates tokens for many requests at once in a shared batch." }, { "id": "small", "label": "Small-model pool", "kind": "worker", "tools": "Single-GPU servers", "x": 800, "y": 360, "note": "A faster, cheaper model for simple tasks such as classifying or short answers." }, { "id": "usage", "label": "Token usage", "kind": "stream", "tools": "Kafka", "x": 600, "y": 450, "note": "Input and output token counts per request, for billing and budgets." }], "chapters": 5 }, "inventory-hold": { "id": "inventory-hold", "title": "Checkout stock reservation", "level": "Medium", "focus": "Atomic decrements, expiring holds, no overselling", "analogy": "Think of a bakery with three cakes left and a queue of customers. The baker does not let two people both buy the last cake: whoever reaches the counter first gets a ticket that holds that cake for ten minutes while they fetch their wallet. If they do not come back in time, the ticket is torn up and the cake goes back on the shelf for the next person.", "summary": "A shop sells limited stock, sometimes a few hundred items to a crowd of thousands in seconds. When a shopper starts checkout, hold one unit for them for ten minutes. Never sell more units than exist, give abandoned holds back automatically, and keep product pages fast while it all happens.", "edge": [["shopper", "pages"], ["pages", "stock"], ["shopper", "checkout"], ["checkout", "stock"], ["checkout", "holds"], ["checkout", "pay"], ["sweeper", "holds"], ["sweeper", "stock"]], "node": [{ "id": "shopper", "label": "Shopper", "kind": "client", "tools": "Web or mobile app", "x": 90, "y": 240, "note": "Looks at the product, then presses 'Buy'." }, { "id": "pages", "label": "Product pages", "kind": "service", "tools": "Web servers", "x": 300, "y": 90, "note": "Show the product and roughly how many are left. A count a second old is fine here." }, { "id": "checkout", "label": "Checkout service", "kind": "service", "tools": "Stateless service", "x": 300, "y": 390, "note": "Places holds, takes payment and turns holds into orders." }, { "id": "stock", "label": "Stock counters", "kind": "cache", "tools": "Redis with an atomic script per product", "x": 560, "y": 240, "note": "One number per product: units still available. Every change is a single atomic step, so two checkouts can never both take the last one." }, { "id": "holds", "label": "Holds and orders", "kind": "db", "tools": "PostgreSQL", "x": 560, "y": 440, "note": "Every hold with its expiry time, and every confirmed order. The permanent record; counters can be rebuilt from it." }, { "id": "pay", "label": "Payment provider", "kind": "ext", "tools": "Card processor", "x": 830, "y": 390, "note": "Charges the shopper's card." }, { "id": "sweeper", "label": "Hold sweeper", "kind": "worker", "tools": "Scheduled job every few seconds", "x": 830, "y": 120, "note": "Finds holds past their expiry time and gives their units back." }], "chapters": 5 }, "job-scheduler": { "id": "job-scheduler", "title": "Job scheduler", "level": "Hard", "focus": "Time-based queues, at-least-once execution", "analogy": "Think of a kitchen with a wall of order tickets sorted by the time each dish is due. A runner walks past every few seconds, pulls the tickets that are due, and hands them to free cooks. A cook who takes a ticket writes their name on it; if they faint, the ticket goes back on the wall after a while so another cook can make the dish.", "summary": "Let people schedule jobs to run once at a set time or on a repeating schedule (like cron), run millions of them on time across many workers, retry failures, and never silently drop a job.", "edge": [["user", "api"], ["api", "db"], ["sched", "db"], ["sched", "queue"], ["queue", "w1"], ["queue", "w2"], ["w1", "db"], ["w2", "db"]], "node": [{ "id": "user", "label": "Developer", "kind": "client", "tools": "Web browser, iOS or Android app", "x": 90, "y": 260, "note": "Creates jobs: `send the report every Monday at 9:00` or `charge this card in 3 days`." }, { "id": "api", "label": "Job API", "kind": "service", "tools": "Go, Java Spring Boot or Node.js, run on Kubernetes", "x": 320, "y": 260, "note": "Validates a job, works out its next run time, and saves it." }, { "id": "db", "label": "Jobs DB", "kind": "db", "tools": "PostgreSQL, Amazon DynamoDB", "x": 560, "y": 90, "note": "Job definitions plus one row per execution, indexed by run time so `what is due now?` is a fast range query." }, { "id": "sched", "label": "Scheduler", "kind": "worker", "tools": "Temporal, Airflow scheduler, Quartz", "x": 820, "y": 90, "note": "Every few seconds, finds executions due soon and puts them on the queue at the right moment." }, { "id": "queue", "label": "Ready queue", "kind": "queue", "tools": "Amazon SQS (delay queues), Redis sorted sets", "x": 820, "y": 290, "note": "Jobs that are due now. Workers take from it; a job taken but not finished becomes visible again after a timeout." }, { "id": "w1", "label": "Worker 1", "kind": "worker", "tools": "Kubernetes jobs, Celery, AWS Lambda", "x": 560, "y": 440, "note": "Runs jobs, sends heartbeats while working, and records the result." }, { "id": "w2", "label": "Worker 2", "kind": "worker", "tools": "Kubernetes jobs, Celery, AWS Lambda", "x": 820, "y": 460, "note": "Another worker. Add more to run more jobs at once." }], "chapters": 4 }, "leaderboard": { "id": "leaderboard", "title": "Live game leaderboard", "level": "Easy", "focus": "Sorted sets, rank queries, hot keys", "analogy": "Picture a sports-day scoreboard kept by one fast clerk with a very tidy list: every new result is slotted straight into the right place, so reading out the top ten or telling a runner their place takes a glance, not a recount. A second clerk copies the list for the crowd, and every result is also written in a notebook in case the board is wiped.", "summary": "A mobile game shows a live top-100 and each player's own rank after every match. Scores change 6,000 times a second at peak and ranks are read far more often, so the design is about keeping a sorted structure in memory and protecting it.", "edge": [["player", "gw"], ["gw", "score"], ["score", "board"], ["score", "replica"], ["board", "replica"], ["score", "events"], ["events", "writer"], ["writer", "history"]], "node": [{ "id": "player", "label": "Player's phone", "kind": "client", "tools": "iOS or Android game client", "x": 90, "y": 250, "note": "Sends a score at the end of each match and opens the leaderboard screen, which shows the top 100 and the player's own rank." }, { "id": "gw", "label": "API gateway", "kind": "gateway", "tools": "AWS API Gateway, Kong, NGINX", "x": 250, "y": 250, "note": "Checks the player's session token and rate-limits score posts, so a cheating client cannot flood the board." }, { "id": "score", "label": "Score service", "kind": "service", "tools": "Go or Kotlin on Kubernetes", "x": 430, "y": 250, "note": "Validates each result against the match server's record, updates the board and records the event. Reads go to the replica." }, { "id": "board", "label": "Leaderboard (primary)", "kind": "cache", "tools": "Redis sorted set (ZADD, ZREVRANK, ZREVRANGE), Valkey", "x": 650, "y": 120, "note": "One sorted set per board: member = player id, score = best score. Inserting or ranking costs about log n steps, so 5 million players still answer in microseconds." }, { "id": "replica", "label": "Leaderboard replica", "kind": "cache", "tools": "Redis replica, read-only", "x": 650, "y": 370, "note": "A copy of the primary, a few milliseconds behind. Serves every rank and top-100 read, which keeps the primary free for writes." }, { "id": "events", "label": "Score events", "kind": "queue", "tools": "Kafka, Amazon Kinesis", "x": 430, "y": 440, "note": "Every accepted score is also written here. It is the durable record: the board can always be rebuilt from it." }, { "id": "writer", "label": "History writer", "kind": "worker", "tools": "Kafka consumer in Go or Java", "x": 650, "y": 470, "note": "Reads score events in batches and stores them, for match history, anti-cheat checks and season reports." }, { "id": "history", "label": "Score history", "kind": "db", "tools": "PostgreSQL, Cassandra, Amazon DynamoDB", "x": 870, "y": 440, "note": "Every score ever posted, by player and time. Slow to rank, perfect to keep." }], "chapters": 4 }, "local-reviews": { "id": "local-reviews", "title": "Nearby places and reviews", "level": "Medium", "focus": "Geo search, rating aggregates", "analogy": "Think of a city guidebook that is cut into map squares. To find coffee near you, you open only the squares around where you stand, not the whole book. Each café's page shows a running average of its star ratings, updated every time a visitor writes one, so the guide never has to re-add every review.", "summary": "Search for businesses near you by name or category, see their average rating, and leave one review per business. The interesting parts are fast location search and keeping average ratings correct as reviews pour in.", "edge": [["user", "gw"], ["gw", "search"], ["gw", "review"], ["search", "db"], ["review", "db"]], "node": [{ "id": "user", "label": "User's app", "kind": "client", "tools": "Web browser, iOS or Android app", "x": 90, "y": 260, "note": "Sends the user's location with each search, and posts reviews." }, { "id": "gw", "label": "API gateway", "kind": "gateway", "tools": "AWS API Gateway, Kong, NGINX", "x": 300, "y": 260, "note": "Routes searches and reviews, and checks the user is signed in before they can review." }, { "id": "search", "label": "Search service", "kind": "service", "tools": "Go, Java Spring Boot or Node.js, run on Kubernetes", "x": 540, "y": 110, "note": "Turns `coffee within 1 km of here` into an indexed query, and ranks the results. Read-heavy, so it runs many copies and caches popular areas." }, { "id": "review", "label": "Review service", "kind": "service", "tools": "Go, Java Spring Boot or Node.js, run on Kubernetes", "x": 540, "y": 410, "note": "Saves reviews and keeps each business's average rating up to date in the same transaction." }, { "id": "db", "label": "Places DB", "kind": "db", "tools": "PostgreSQL with PostGIS", "x": 810, "y": 260, "note": "Postgres with a geospatial index (PostGIS) on business locations, a text index on names and categories, and the reviews. At around 10 million businesses, one well-indexed database with read replicas is enough." }], "chapters": 5 }, "metrics": { "id": "metrics", "title": "Server metrics and alerts", "level": "Hard", "focus": "Time-series storage, ingestion, alerting", "analogy": "Think of a hospital ward where every bed has a monitor. Each monitor writes a number every few seconds onto a long paper roll, one roll per patient and measurement. Nurses do not watch every roll; a small alarm on each roll beeps if the number stays too high for a few minutes. Old rolls are folded into hourly summaries so the archive does not fill the building.", "summary": "Collect numbers like CPU use, request counts and error rates from thousands of servers every few seconds, draw them on dashboards, and alert someone when something goes wrong. It is a firehose of small writes, a storage problem over time, and a watching problem.", "edge": [["agent", "ingest"], ["ingest", "kafka"], ["kafka", "tsdb"], ["kafka", "alert"], ["alert", "pager"], ["user", "query"], ["query", "tsdb"]], "node": [{ "id": "agent", "label": "Server agents", "kind": "client", "tools": "Web browser, iOS or Android app", "x": 90, "y": 150, "note": "A small program on every server that gathers metrics and sends them in batches every 10 seconds." }, { "id": "ingest", "label": "Ingest service", "kind": "service", "tools": "OpenTelemetry Collector, Vector", "x": 320, "y": 150, "note": "Accepts batches, checks them and writes them to the stream. Stateless, so it scales out easily." }, { "id": "kafka", "label": "Metrics stream", "kind": "stream", "tools": "Apache Kafka, Amazon Kinesis", "x": 560, "y": 150, "note": "A buffer (for example Kafka) partitioned by metric and tags, so a burst never overwhelms storage." }, { "id": "tsdb", "label": "Time-series DB", "kind": "db", "tools": "Prometheus, InfluxDB, M3, ClickHouse", "x": 820, "y": 280, "note": "Stores (series, time, value), compressed. Recent data at full detail, older data rolled up to minute or hour averages." }, { "id": "alert", "label": "Alert evaluator", "kind": "worker", "tools": "Prometheus Alertmanager, Grafana alerting", "x": 820, "y": 90, "note": "Checks alert rules against fresh data, such as `error rate above 5% for 5 minutes`." }, { "id": "pager", "label": "On-call pager", "kind": "ext", "tools": "PagerDuty, Opsgenie", "x": 640, "y": 470, "note": "Wakes up the engineer on call (by push, SMS or phone)." }, { "id": "user", "label": "Engineer's dashboard", "kind": "client", "tools": "Web browser, iOS or Android app", "x": 90, "y": 420, "note": "Shows graphs of chosen metrics over time." }, { "id": "query", "label": "Query service", "kind": "service", "tools": "Go, Java Spring Boot or Node.js, run on Kubernetes", "x": 380, "y": 420, "note": "Turns `p95 latency for checkout, last 7 days` into a read of the right series and resolution." }], "chapters": 5 }, "news-feed": { "id": "news-feed", "title": "Social news feed", "level": "Medium", "focus": "Fan-out on write vs read, celebrities", "analogy": "Think of a mail room in a big office. When someone sends a memo, a clerk copies it into the pigeonhole of everyone who follows them, so in the morning you just empty your own pigeonhole. That works for most people. But copying the CEO's memo into 50,000 pigeonholes takes all day, so the CEO's memos are pinned on one notice board that you glance at on your way in.", "summary": "Users post, follow each other, and open a feed of recent posts from everyone they follow. The challenge is building that feed fast when some people follow thousands of accounts and some accounts have millions of followers.", "edge": [["client", "gw"], ["gw", "post"], ["gw", "feed"], ["post", "posts"], ["post", "queue"], ["queue", "workers"], ["workers", "follows"], ["workers", "fcache"], ["feed", "fcache"], ["feed", "posts"], ["feed", "follows"]], "node": [{ "id": "client", "label": "User's app", "kind": "client", "tools": "Web browser, iOS or Android app", "x": 90, "y": 260, "note": "The phone or web app. It posts, and it scrolls the feed, asking for 20 posts at a time." }, { "id": "gw", "label": "API gateway", "kind": "gateway", "tools": "AWS API Gateway, Kong, NGINX", "x": 260, "y": 260, "note": "Routes writes to the post service and feed reads to the feed service." }, { "id": "post", "label": "Post service", "kind": "service", "tools": "Go, Java Spring Boot or Node.js, run on Kubernetes", "x": 450, "y": 90, "note": "Saves new posts and kicks off the fan-out. It returns to the user as soon as the post is saved; spreading it to followers happens in the background." }, { "id": "feed", "label": "Feed service", "kind": "service", "tools": "Go, Java Spring Boot or Node.js, run on Kubernetes", "x": 450, "y": 430, "note": "Builds the page of the feed: reads the precomputed list of post IDs, mixes in posts from celebrities, and fetches the post contents." }, { "id": "posts", "label": "Posts store", "kind": "db", "tools": "Cassandra, Amazon DynamoDB", "x": 710, "y": 40, "note": "Every post, keyed by post ID, with author and time. Hot posts are also cached, because one viral post is read millions of times." }, { "id": "queue", "label": "Fan-out queue", "kind": "queue", "tools": "Amazon SQS, RabbitMQ", "x": 710, "y": 165, "note": "A message queue (such as Kafka or SQS) holding `new post` events. It absorbs bursts and lets workers retry if something fails." }, { "id": "workers", "label": "Fan-out workers", "kind": "worker", "tools": "Kubernetes jobs, Celery, AWS Lambda", "x": 900, "y": 260, "note": "Take a new post, look up the author's followers, and add the post ID to each follower's feed list. Many workers run in parallel." }, { "id": "follows", "label": "Follows store", "kind": "db", "tools": "MySQL, Amazon DynamoDB", "x": 710, "y": 320, "note": "Who follows whom. Indexed both ways: `followers of X` for fan-out, and `who does Y follow` for reading celebrity posts." }, { "id": "fcache", "label": "Feed cache", "kind": "cache", "tools": "Redis lists", "x": 710, "y": 470, "note": "One list per user in Redis: the IDs of the latest few hundred posts for their feed, newest first. Reading a feed starts here." }], "chapters": 5 }, "notifications": { "id": "notifications", "title": "Notification system", "level": "Medium", "focus": "Fan-out, retries, user preferences", "analogy": "Think of a post room in a big office. Any department can drop a letter in the inbox tray. A clerk checks each person's note on the wall (`email only, never after 22:00`) and puts the letter in the right outgoing bag: email, SMS or phone push. If a courier comes back saying `no one home`, the letter goes back in the bag to try again later.", "summary": "One shared service that every other team uses to notify users by push, SMS and email. It respects each user's preferences, sends through outside providers, retries failures, and never spams people with duplicates.", "edge": [["svc", "api"], ["api", "prefs"], ["api", "q_push"], ["api", "q_email"], ["q_push", "w_push"], ["q_email", "w_email"], ["w_push", "apns"], ["w_email", "mail"], ["w_push", "log"], ["w_email", "log"]], "node": [{ "id": "svc", "label": "Other services", "kind": "client", "tools": "Web browser, iOS or Android app", "x": 90, "y": 260, "note": "Orders, chat, marketing and so on. They say `notify user 7 about X`, not how." }, { "id": "api", "label": "Notification service", "kind": "service", "tools": "Go, Java Spring Boot or Node.js, run on Kubernetes", "x": 300, "y": 260, "note": "Accepts requests, removes duplicates, checks preferences, renders the message, and puts it on the right channel's queue." }, { "id": "prefs", "label": "Preferences", "kind": "db", "tools": "PostgreSQL, MySQL, Amazon DynamoDB", "x": 300, "y": 450, "note": "Per user: which channels they allow for which kinds of message, quiet hours, device tokens and email address." }, { "id": "q_push", "label": "Push queue", "kind": "queue", "tools": "Amazon SQS, RabbitMQ", "x": 530, "y": 120, "note": "Push notifications waiting to be sent." }, { "id": "q_email", "label": "Email queue", "kind": "queue", "tools": "Amazon SQS, RabbitMQ", "x": 530, "y": 400, "note": "Emails waiting to be sent. A separate queue so a slow email provider never delays pushes." }, { "id": "w_push", "label": "Push senders", "kind": "worker", "tools": "Kubernetes jobs, Celery, AWS Lambda", "x": 760, "y": 120, "note": "Send pushes through Apple and Google, retrying with backoff." }, { "id": "w_email", "label": "Email senders", "kind": "worker", "tools": "Kubernetes jobs, Celery, AWS Lambda", "x": 760, "y": 400, "note": "Send emails through an email provider." }, { "id": "apns", "label": "Push platforms", "kind": "ext", "tools": "Apple Push Notification service, Firebase Cloud Messaging", "x": 900, "y": 260, "note": "The phone platforms' push services. They deliver to the device." }, { "id": "mail", "label": "Email provider", "kind": "ext", "tools": "Amazon SES, SendGrid, Mailgun", "x": 900, "y": 490, "note": "Sends the email (for example SES or SendGrid)." }, { "id": "log", "label": "Delivery log", "kind": "db", "tools": "Cassandra, Amazon DynamoDB", "x": 640, "y": 260, "note": "Every notification and its status: sent, failed, opened. Also used to block duplicates." }], "chapters": 4 }, "online-exam": { "id": "online-exam", "title": "Online exam platform", "level": "Medium", "focus": "Start-time bursts, autosave, timed submissions", "analogy": "Think of an exam hall on results day for the whole country. The papers are delivered to every hall the night before in sealed envelopes, so nobody queues at the printer at 9 o'clock. Invigilators collect scraps of work as students go, so a spilled drink loses a minute, not an hour. And the clock on the wall, not each student's watch, decides when pens go down.", "summary": "Run a national online exam: 400,000 students start at exactly 9:00, answer for an hour and must finish at exactly 10:00. Nobody may see the paper early, no student may lose work if their laptop dies, and every deadline must be fair and enforced by the server.", "edge": [["student", "cdn"], ["student", "lb"], ["lb", "exam"], ["exam", "papers"], ["exam", "answers"], ["exam", "subq"], ["subq", "grader"], ["grader", "answers"]], "node": [{ "id": "student", "label": "Student's browser", "kind": "client", "tools": "Exam web app", "x": 90, "y": 240, "note": "Shows questions, keeps a local copy of answers, and sends changes every few seconds." }, { "id": "cdn", "label": "App files (CDN)", "kind": "cdn", "tools": "CloudFront, Fastly", "x": 260, "y": 70, "note": "The exam app and the encrypted paper, downloaded before the start." }, { "id": "lb", "label": "Load balancer", "kind": "lb", "tools": "Managed load balancer", "x": 260, "y": 330, "note": "Spreads students across exam servers." }, { "id": "exam", "label": "Exam service", "kind": "service", "tools": "Stateless service", "x": 470, "y": 330, "note": "Releases the paper key at the start time, saves answers, keeps the official clock and closes each student's exam." }, { "id": "papers", "label": "Exam papers", "kind": "cache", "tools": "In-memory cache of encrypted papers and keys", "x": 470, "y": 110, "note": "Papers are encrypted; the key is only handed out at 9:00." }, { "id": "answers", "label": "Answer store", "kind": "db", "tools": "DynamoDB or Cassandra, keyed by student", "x": 700, "y": 330, "note": "The latest answers per student and question, each with a version number." }, { "id": "subq", "label": "Submission queue", "kind": "queue", "tools": "SQS or Kafka", "x": 470, "y": 470, "note": "Every closed exam waits here to be marked." }, { "id": "grader", "label": "Markers", "kind": "worker", "tools": "Marking workers", "x": 700, "y": 470, "note": "Mark multiple-choice and short answers automatically; essays go to human markers." }], "chapters": 5 }, "payments": { "id": "payments", "title": "Payment system", "level": "Hard", "focus": "Idempotency, ledgers, webhooks", "analogy": "Think of a careful shop cashier with a receipt book. Every sale gets a numbered slip before the card machine is even touched, so if the machine freezes they can check slip 41 instead of charging twice. Money is never just changed in one place: every sale is written as `+40 to the shop, -40 from the customer` in a ledger that only ever grows. At the end, a runner tells the shop owner `sale 41 is done`, and keeps knocking until the owner answers.", "summary": "Let online shops charge customers' cards through one API. A payment must never be charged twice, money must always be accounted for, and the shop must reliably hear the result, even when networks fail halfway.", "edge": [["shop", "api"], ["api", "db"], ["api", "bank"], ["bank", "api"], ["api", "ledger"], ["api", "hooks"], ["hooks", "shop"], ["recon", "bank"], ["recon", "ledger"]], "node": [{ "id": "shop", "label": "Shop's server", "kind": "client", "tools": "Web browser, iOS or Android app", "x": 90, "y": 260, "note": "The online shop's backend. It creates payments with our API and receives webhooks about their results." }, { "id": "api", "label": "Payment service", "kind": "service", "tools": "Go, Java Spring Boot or Node.js, run on Kubernetes", "x": 340, "y": 260, "note": "Creates payments, checks idempotency keys, talks to the card network, and moves each payment through its states." }, { "id": "db", "label": "Payments DB", "kind": "db", "tools": "PostgreSQL, MySQL", "x": 340, "y": 450, "note": "One row per payment with its state, and a table of idempotency keys with the saved response." }, { "id": "bank", "label": "Card network", "kind": "ext", "tools": "Visa, Mastercard via Adyen or a card processor", "x": 640, "y": 90, "note": "Visa, Mastercard and the customer's bank, reached through a processor. Approves or declines the charge." }, { "id": "ledger", "label": "Ledger", "kind": "db", "tools": "PostgreSQL (double-entry), TigerBeetle", "x": 640, "y": 290, "note": "Append-only double-entry records: every movement of money is a debit and an equal credit. Balances are sums of entries." }, { "id": "hooks", "label": "Webhook sender", "kind": "worker", "tools": "Kubernetes jobs, Celery, AWS Lambda", "x": 640, "y": 460, "note": "Tells shops about results by calling their webhook URL, retrying with backoff until they reply 200." }, { "id": "recon", "label": "Reconciliation", "kind": "worker", "tools": "Kubernetes jobs, Celery, AWS Lambda", "x": 880, "y": 200, "note": "Every day, compares our ledger with the processor's settlement files and flags any difference." }], "chapters": 5 }, "photo-sharing": { "id": "photo-sharing", "title": "Photo sharing", "level": "Hard", "focus": "Media storage, CDN, hybrid feed", "analogy": "Think of a photo club's notice board. Members do not hand their photos to the club secretary; they pin them in a big shared archive and give the secretary a card saying `new photo, here`. The secretary slips that card into each follower's pigeonhole. Prints of popular photos are kept at every branch, so nobody waits for the archive.", "summary": "Users post photos with captions, follow each other, and scroll a feed of photos from people they follow. It is a news feed plus heavy media: photo bytes must go straight to storage and be served from a CDN, while the feed stays fast.", "edge": [["poster", "gw"], ["viewer", "gw"], ["poster", "store"], ["gw", "post"], ["gw", "feed"], ["post", "db"], ["store", "post"], ["post", "fcache"], ["feed", "fcache"], ["feed", "db"], ["viewer", "cdn"], ["cdn", "store"]], "node": [{ "id": "poster", "label": "Poster's phone", "kind": "client", "tools": "Web browser, iOS or Android app", "x": 90, "y": 90, "note": "Takes a photo, uploads it straight to storage with a presigned URL, and sends the caption to the API." }, { "id": "viewer", "label": "Viewer's phone", "kind": "client", "tools": "Web browser, iOS or Android app", "x": 90, "y": 450, "note": "Loads the feed (small JSON), then downloads each photo from the CDN at a size that fits the screen." }, { "id": "gw", "label": "API gateway", "kind": "gateway", "tools": "AWS API Gateway, Kong, NGINX", "x": 330, "y": 270, "note": "Routes post and feed requests. Photo bytes never pass through it." }, { "id": "store", "label": "Photo storage", "kind": "store", "tools": "Amazon S3, Google Cloud Storage", "x": 330, "y": 90, "note": "Object storage holding the original photo and resized copies (thumbnail, 640 px, 1080 px)." }, { "id": "post", "label": "Post service", "kind": "service", "tools": "Go, Java Spring Boot or Node.js, run on Kubernetes", "x": 570, "y": 90, "note": "Creates posts, hands out upload URLs, makes resized copies when an upload lands, and starts the fan-out to followers." }, { "id": "db", "label": "Posts DB", "kind": "db", "tools": "PostgreSQL, Cassandra", "x": 830, "y": 90, "note": "Posts, follows and photo locations. Partitioned by user so a profile page is one range read." }, { "id": "feed", "label": "Feed service", "kind": "service", "tools": "Go, Java Spring Boot or Node.js, run on Kubernetes", "x": 570, "y": 270, "note": "Reads the precomputed feed list and turns post IDs into posts with photo links. Pulls in posts from very popular accounts at read time." }, { "id": "fcache", "label": "Feed cache", "kind": "cache", "tools": "Redis lists", "x": 830, "y": 270, "note": "One list of post IDs per user, newest first, built by fan-out when people they follow post." }, { "id": "cdn", "label": "CDN", "kind": "cdn", "tools": "Cloudflare, Akamai, Amazon CloudFront", "x": 570, "y": 450, "note": "Caches photos in cities around the world. Almost every photo view is served here, close to the viewer." }], "chapters": 4 }, "product-search": { "id": "product-search", "title": "Product search", "level": "Medium", "focus": "Inverted indexes, indexing pipeline, typo tolerance", "analogy": "Think of the index at the back of a thick cookbook. To find every recipe with lemon, you do not read all 900 pages: you look up 'lemon' and get a list of page numbers. To find lemon cakes, you take the 'lemon' list and the 'cake' list and keep the pages that appear in both. A search engine is that index, kept up to date every time a recipe changes, split into chapters so many people can look things up at once.", "summary": "Shoppers type a few words, often misspelt, and expect the best matching products from a catalogue of 50 million in a fraction of a second. Sellers change prices and stock all day, and those changes must show up in search within seconds.", "edge": [["shopper", "api"], ["api", "qcache"], ["api", "index"], ["seller", "catalog"], ["catalog", "feed"], ["feed", "indexer"], ["indexer", "index"]], "node": [{ "id": "shopper", "label": "Shopper", "kind": "client", "tools": "Web or app search box", "x": 90, "y": 120, "note": "Types a query, often short and misspelt." }, { "id": "api", "label": "Search service", "kind": "service", "tools": "Stateless query service", "x": 300, "y": 120, "note": "Cleans up the query, fixes typos, asks every index shard, merges and ranks the answers." }, { "id": "qcache", "label": "Query cache", "kind": "cache", "tools": "Redis or in-process cache", "x": 300, "y": 300, "note": "Recent answers to popular queries, kept for about a minute." }, { "id": "index", "label": "Search index shards", "kind": "search", "tools": "Elasticsearch, OpenSearch, Vespa or Lucene-based", "x": 560, "y": 120, "note": "The catalogue split into shards; each shard keeps, for every word, the list of products containing it. Each shard has a replica." }, { "id": "seller", "label": "Seller tools", "kind": "client", "tools": "Seller dashboard and bulk feeds", "x": 90, "y": 430, "note": "Where sellers change titles, prices and stock." }, { "id": "catalog", "label": "Product catalogue", "kind": "db", "tools": "PostgreSQL or DynamoDB", "x": 300, "y": 430, "note": "The source of truth for every product." }, { "id": "feed", "label": "Change feed", "kind": "stream", "tools": "Change data capture into Kafka (Debezium, DynamoDB Streams)", "x": 560, "y": 430, "note": "Every change to the catalogue, in order." }, { "id": "indexer", "label": "Indexers", "kind": "worker", "tools": "Stream consumers", "x": 790, "y": 300, "note": "Turn a product into searchable words and send it to the right shard." }], "chapters": 5 }, "rate-limiter": { "id": "rate-limiter", "title": "Rate limiter", "level": "Medium", "focus": "Token buckets, shared counters, atomic updates", "analogy": "Think of a ticket machine at a fairground ride. Everyone gets 5 tickets, and one new ticket drops into their pocket every second. Each ride costs a ticket. Run out, and you wait. The bouncer at the gate (the gateway) checks tickets before you reach the ride, and every gate shares one record of who has how many tickets.", "summary": "Stop any one user, IP or API key from sending more requests than allowed, across many servers at once, while adding almost no delay to the requests that are allowed through.", "edge": [["client", "gw"], ["client", "gw2"], ["gw", "redis"], ["gw2", "redis"], ["gw", "api"], ["gw2", "api"], ["api", "db"], ["rules", "gw"], ["rules", "gw2"]], "node": [{ "id": "client", "label": "Client", "kind": "client", "tools": "Web browser, iOS or Android app", "x": 90, "y": 260, "note": "A browser, phone app or another company's server calling our API. Some clients misbehave, by accident (a retry loop) or on purpose (scraping)." }, { "id": "gw", "label": "Gateway 1", "kind": "gateway", "tools": "AWS API Gateway, Kong, NGINX", "x": 320, "y": 150, "note": "The rate limiter runs here, as middleware in the API gateway, before any real work is done. A rejected request costs us almost nothing." }, { "id": "gw2", "label": "Gateway 2", "kind": "gateway", "tools": "AWS API Gateway, Kong, NGINX", "x": 320, "y": 380, "note": "A second copy of the gateway behind the load balancer. It must see the same counts as gateway 1, or a user could get twice their limit by being spread across both." }, { "id": "redis", "label": "Counter store", "kind": "cache", "tools": "Redis", "x": 600, "y": 260, "note": "Redis holds one small token bucket per user: tokens left and the last refill time. A Lua script reads and updates it in one atomic step, so two gateways can never both take the last token." }, { "id": "rules", "label": "Rules config", "kind": "db", "tools": "etcd, Consul, a config file", "x": 600, "y": 60, "note": "The limits themselves, such as `free tier: 100 requests a minute`. Gateways load them into memory at start-up and refresh them every so often, so rules can change without a deploy." }, { "id": "api", "label": "API servers", "kind": "service", "tools": "Go, Java Spring Boot or Node.js, run on Kubernetes", "x": 600, "y": 460, "note": "The real application. It only sees requests the limiter allowed." }, { "id": "db", "label": "App database", "kind": "db", "tools": "PostgreSQL, MySQL, Amazon DynamoDB", "x": 860, "y": 460, "note": "The application's own data. Protecting this from overload is one of the main reasons to rate limit at all." }], "chapters": 5 }, "ride-hailing": { "id": "ride-hailing", "title": "Ride hailing", "level": "Hard", "focus": "Location updates, geo indexes, matching locks", "analogy": "Think of a taxi dispatcher with a big wall map. Every cab radios its position every few seconds and the dispatcher moves its pin. When someone calls for a cab, the dispatcher looks at the pins nearby, calls one driver, and nobody else may give that driver a job until they answer or ten seconds pass.", "summary": "Riders ask for a ride and get matched with a nearby driver in seconds. Millions of drivers send their position every few seconds, and no driver may be offered two rides at once.", "edge": [["rider", "gw"], ["driver", "gw"], ["gw", "ride"], ["gw", "loc"], ["ride", "db"], ["ride", "match"], ["match", "geo"], ["match", "locks"], ["match", "driver"], ["loc", "geo"]], "node": [{ "id": "rider", "label": "Rider app", "kind": "client", "tools": "Web browser, iOS or Android app", "x": 90, "y": 110, "note": "Asks for a fare estimate, requests a ride, and watches the driver approach." }, { "id": "driver", "label": "Driver app", "kind": "client", "tools": "Web browser, iOS or Android app", "x": 90, "y": 430, "note": "Sends its GPS position every few seconds while online, and accepts or declines ride offers." }, { "id": "gw", "label": "API gateway", "kind": "gateway", "tools": "AWS API Gateway, Kong, NGINX", "x": 300, "y": 270, "note": "Authenticates riders and drivers and routes their requests." }, { "id": "ride", "label": "Ride service", "kind": "service", "tools": "Go, Java Spring Boot or Node.js, run on Kubernetes", "x": 540, "y": 110, "note": "Owns the ride: estimate, request, status changes (requested, accepted, picked up, completed). Hands requests to matching." }, { "id": "match", "label": "Matching service", "kind": "service", "tools": "Go, Java Spring Boot or Node.js, run on Kubernetes", "x": 540, "y": 270, "note": "Finds nearby available drivers, ranks them, and offers the ride to one at a time, holding a short lock on that driver." }, { "id": "loc", "label": "Location service", "kind": "service", "tools": "Go, Java Spring Boot or Node.js, run on Kubernetes", "x": 540, "y": 430, "note": "Receives a flood of tiny location updates and writes them to the geo index. Kept separate so this write-heavy load cannot slow down ride requests." }, { "id": "db", "label": "Rides DB", "kind": "db", "tools": "PostgreSQL, Amazon DynamoDB", "x": 820, "y": 110, "note": "Rides and fares. Transactions make sure a ride is assigned to only one driver." }, { "id": "locks", "label": "Driver locks", "kind": "cache", "tools": "Redis with expiring keys", "x": 820, "y": 270, "note": "Redis keys such as `offer:d4` with a 10-second expiry, so a driver is offered only one ride at a time and an ignored offer frees the driver automatically." }, { "id": "geo", "label": "Driver locations", "kind": "cache", "tools": "Redis GEO commands", "x": 820, "y": 430, "note": "Redis geospatial index (`GEOADD`, `GEOSEARCH`), which stores points by geohash so `drivers within 3 km` is fast. Only the latest position matters, so it lives in memory." }], "chapters": 5 }, "ticket-booking": { "id": "ticket-booking", "title": "Event ticket booking", "level": "Medium", "focus": "Contention, seat holds, waiting rooms", "analogy": "Think of a cinema box office on the night of a sold-out premiere. You point at a seat, the clerk puts a `reserved` sign on it for 10 minutes while you pay, and if you wander off the sign is removed. Two people can never buy the same seat, and when the crowd is huge, everyone queues outside and is let in a few at a time.", "summary": "Let people find events, pick seats and buy tickets, without ever selling the same seat twice, even when a million fans arrive in the same minute for a sold-out show.", "edge": [["client", "gw"], ["gw", "event"], ["gw", "book"], ["gw", "wait"], ["event", "search"], ["event", "db"], ["book", "holds"], ["book", "db"], ["book", "pay"], ["db", "search"]], "node": [{ "id": "client", "label": "Fan's app", "kind": "client", "tools": "Web browser, iOS or Android app", "x": 90, "y": 260, "note": "The website or app a fan uses to search, view the seat map, and buy." }, { "id": "gw", "label": "API gateway", "kind": "gateway", "tools": "AWS API Gateway, Kong, NGINX", "x": 270, "y": 260, "note": "Routes requests, checks sign-in, and for hot events only lets in requests that carry a waiting-room token." }, { "id": "event", "label": "Event service", "kind": "service", "tools": "Go, Java Spring Boot or Node.js, run on Kubernetes", "x": 490, "y": 80, "note": "Read-only: event details, venues, seat maps and search. By far the most traffic, and easy to cache because events change rarely." }, { "id": "book", "label": "Booking service", "kind": "service", "tools": "Go, Java Spring Boot or Node.js, run on Kubernetes", "x": 490, "y": 270, "note": "The careful part: places holds on seats, takes payment and marks tickets sold. Every write that could double-sell a seat goes through here." }, { "id": "wait", "label": "Waiting room", "kind": "queue", "tools": "Queue-it, Redis sorted set", "x": 490, "y": 450, "note": "For the biggest on-sales only. Fans join a queue and are let into the booking flow a few hundred at a time, so the booking service sees a steady stream instead of a flood." }, { "id": "search", "label": "Search index", "kind": "search", "tools": "Elasticsearch, OpenSearch", "x": 760, "y": 60, "note": "Elasticsearch, kept in sync from the database by change data capture. Handles free-text search like `taylor london` that a database index cannot do well." }, { "id": "holds", "label": "Seat holds", "kind": "cache", "tools": "Redis with expiring keys", "x": 740, "y": 185, "note": "Redis keys like `hold:event9:A12` that expire after 10 minutes. `SET ... NX` succeeds for only one caller, so only one fan can hold a seat at a time, and an abandoned hold disappears by itself." }, { "id": "db", "label": "Tickets database", "kind": "db", "tools": "PostgreSQL, MySQL, Amazon DynamoDB", "x": 900, "y": 340, "note": "Postgres: events, venues, tickets and bookings. A ticket row's `status` (available or sold) is the final truth, and changes to it run in transactions." }, { "id": "pay", "label": "Payment provider", "kind": "ext", "tools": "Stripe, Adyen, PayPal", "x": 760, "y": 460, "note": "An outside payment provider. We send an idempotency key with each charge so a retried request can never charge a fan twice." }], "chapters": 8 }, "top-k": { "id": "top-k", "title": "Trending top lists", "level": "Hard", "focus": "Stream counting, time windows, heaps", "analogy": "Think of a busy cinema chain counting ticket sales. Each cinema keeps a tally sheet per film, per minute, and a short list of its own top 10. Head office never counts every ticket; it just merges each cinema's short list to get the national top 10.", "summary": "Count billions of video views as they happen and answer `what are the 100 most viewed videos in the last hour, day, month or all time?` in milliseconds. You cannot afford to sort every video on each request, so the answer is computed continuously as views stream in.", "edge": [["players", "gw"], ["reader", "gw"], ["gw", "stream"], ["stream", "counter"], ["counter", "counts"], ["counter", "topk"], ["gw", "query"], ["query", "topk"], ["query", "counts"]], "node": [{ "id": "players", "label": "Video players", "kind": "client", "tools": "Web browser, iOS or Android app", "x": 90, "y": 150, "note": "Every player sends a small view event when someone has watched a video for a few seconds. Billions a day." }, { "id": "reader", "label": "Trending page", "kind": "client", "tools": "Web browser, iOS or Android app", "x": 90, "y": 420, "note": "Asks for the top videos for a time window. Read often, and the answer may be up to a minute old." }, { "id": "gw", "label": "API gateway", "kind": "gateway", "tools": "AWS API Gateway, Kong, NGINX", "x": 290, "y": 285, "note": "Accepts view events and top-K queries. View events are acknowledged as soon as they are on the stream." }, { "id": "stream", "label": "View events", "kind": "stream", "tools": "Apache Kafka, Amazon Kinesis", "x": 510, "y": 150, "note": "A Kafka topic partitioned by video ID. Durable, replayable, and it lets counting fall behind briefly without losing anything." }, { "id": "counter", "label": "Stream counter", "kind": "worker", "tools": "Apache Flink, Kafka Streams", "x": 750, "y": 150, "note": "A stream processor (such as Flink). Each instance owns some partitions, so it sees every view of its videos and can count them in memory, per minute." }, { "id": "counts", "label": "Window counts", "kind": "db", "tools": "Apache Druid, ClickHouse", "x": 890, "y": 310, "note": "Per-video counts per minute and per hour, flushed from the counters every few seconds. Used to rebuild state and answer unusual windows." }, { "id": "topk", "label": "Top K cache", "kind": "cache", "tools": "Redis sorted sets", "x": 750, "y": 430, "note": "The current top 1,000 for each window (hour, day, month, all time), kept as sorted sets. A query reads the first K entries." }, { "id": "query", "label": "Top K service", "kind": "service", "tools": "Go, Java Spring Boot or Node.js, run on Kubernetes", "x": 510, "y": 420, "note": "Answers top-K requests from the cache. Because each counter keeps a top list for its own videos, the service merges a few small lists rather than sorting millions of videos." }], "chapters": 5 }, "url-shortener": { "id": "url-shortener", "title": "URL shortener", "level": "Easy", "focus": "Read-heavy lookups, unique IDs, caching", "analogy": "Think of a coat check. You hand over a big, awkward coat (the long link) and get a small numbered ticket (the short code). Anyone with the ticket can get the coat back. The cloakroom must never give two people the same ticket number, and it should hand coats back quickly because people collect far more often than they drop off.", "summary": "Turn a long link into a short code, and send anyone who opens the short code to the original page. Almost all traffic is redirects, so the design is about making reads cheap and codes unique.", "edge": [["client", "gw"], ["gw", "write"], ["gw", "read"], ["write", "counter"], ["write", "db"], ["read", "cache"], ["read", "db"], ["client", "site"]], "node": [{ "id": "client", "label": "Browser", "kind": "client", "tools": "Web browser, iOS or Android app", "x": 90, "y": 250, "note": "The person's browser or app. It sends a long URL to be shortened, or opens a short link." }, { "id": "gw", "label": "API gateway", "kind": "gateway", "tools": "AWS API Gateway, Kong, NGINX", "x": 270, "y": 250, "note": "One front door for every request. It terminates HTTPS, checks rate limits and routes **POST** requests to the write service and **GET** requests to the redirect service." }, { "id": "write", "label": "Write service", "kind": "service", "tools": "Go, Java Spring Boot or Node.js, run on Kubernetes", "x": 470, "y": 120, "note": "Creates short links. It gets a unique number, turns it into a short code, and stores the mapping. Stateless, so you can run as many copies as you need." }, { "id": "read", "label": "Redirect service", "kind": "service", "tools": "Go, Java Spring Boot or Node.js, run on Kubernetes", "x": 470, "y": 380, "note": "Answers `GET /{code}` with a redirect. It checks the cache first and falls back to the database. This path carries about 99.9% of the traffic." }, { "id": "counter", "label": "ID counter", "kind": "cache", "tools": "Redis INCR", "x": 700, "y": 60, "note": "A Redis key whose `INCR` command hands out the next number atomically, so two write servers can never get the same one. Each server can also take a block of 1,000 numbers at once to call it less often." }, { "id": "cache", "label": "URL cache", "kind": "cache", "tools": "Redis, Memcached", "x": 700, "y": 400, "note": "An in-memory map from short code to long URL. Popular links are read thousands of times, so keeping them in memory saves the database almost all of that work." }, { "id": "db", "label": "URL database", "kind": "db", "tools": "PostgreSQL, MySQL, Amazon DynamoDB", "x": 890, "y": 230, "note": "The source of truth: one row per short link, keyed by the short code. The primary key on the code makes a duplicate impossible, even for custom aliases." }, { "id": "site", "label": "Original page", "kind": "ext", "tools": "Any website on the internet", "x": 270, "y": 450, "note": "The long URL's website. It is not part of our system; the browser goes there on its own after our redirect." }], "chapters": 6 }, "video-streaming": { "id": "video-streaming", "title": "Video upload and streaming", "level": "Hard", "focus": "Chunked uploads, transcoding, adaptive streaming", "analogy": "Think of a bakery that bakes one giant cake and then slices it into small portions in several sizes. Customers never carry the whole cake home; they take slice after slice, in whatever size fits their plate right now. Copies of the slices sit in corner shops all over town (the CDN), so nobody has to come back to the bakery.", "summary": "Creators upload huge video files; viewers anywhere in the world press play and the video starts in a second, at a quality that suits their connection. The work splits into a heavy upload-and-process pipeline and a read path served almost entirely by a CDN.", "edge": [["creator", "raw"], ["raw", "queue"], ["queue", "workers"], ["workers", "processed"], ["raw", "workers"], ["workers", "video"], ["creator", "gw"], ["viewer", "gw"], ["gw", "video"], ["video", "db"], ["viewer", "cdn"], ["cdn", "processed"]], "node": [{ "id": "creator", "label": "Creator", "kind": "client", "tools": "Web browser, iOS or Android app", "x": 90, "y": 80, "note": "Uploads a video file, which can be many gigabytes. The app splits it into parts and uploads them directly to storage." }, { "id": "raw", "label": "Raw uploads", "kind": "store", "tools": "Amazon S3, Google Cloud Storage", "x": 330, "y": 80, "note": "Object storage for the original files exactly as uploaded. When an upload finishes, storage emits an event that starts processing." }, { "id": "queue", "label": "Job queue", "kind": "queue", "tools": "Amazon SQS, RabbitMQ", "x": 570, "y": 80, "note": "Holds processing jobs: one per video segment per output quality. Workers take jobs at their own pace, and a job that fails is retried." }, { "id": "workers", "label": "Transcoders", "kind": "worker", "tools": "FFmpeg on GPU or CPU workers, AWS Elemental MediaConvert", "x": 820, "y": 80, "note": "A large pool of machines that convert video into several resolutions (240p to 4K) and cut it into segments of a few seconds. Many segments are processed in parallel, so a two-hour film is ready in minutes." }, { "id": "gw", "label": "API gateway", "kind": "gateway", "tools": "AWS API Gateway, Kong, NGINX", "x": 330, "y": 270, "note": "Handles small API calls: start an upload, get video details, search. Video bytes never pass through it." }, { "id": "video", "label": "Video service", "kind": "service", "tools": "Go, Java Spring Boot or Node.js, run on Kubernetes", "x": 570, "y": 270, "note": "Owns video metadata: title, owner, status, and where the playlist (manifest) for each quality lives. Signs upload URLs." }, { "id": "db", "label": "Video metadata", "kind": "db", "tools": "PostgreSQL, MySQL, Amazon DynamoDB", "x": 820, "y": 270, "note": "One row per video, partitioned by video ID. Read far more than written, so it is heavily cached." }, { "id": "viewer", "label": "Viewer", "kind": "client", "tools": "Web browser, iOS or Android app", "x": 90, "y": 450, "note": "The video player. It downloads a manifest that lists segments at each quality, then fetches segments one by one, switching quality as its bandwidth changes." }, { "id": "cdn", "label": "CDN", "kind": "cdn", "tools": "Cloudflare, Akamai, Amazon CloudFront", "x": 330, "y": 450, "note": "Servers in hundreds of cities that cache segments close to viewers. Almost every segment request is answered here without reaching our storage." }, { "id": "processed", "label": "Video segments", "kind": "store", "tools": "Amazon S3 (HLS / DASH segments)", "x": 570, "y": 450, "note": "Object storage for the transcoded segments and manifests. The CDN fetches from here only when its own copy is missing." }], "chapters": 5 }, "warehouse-tracking": { "id": "warehouse-tracking", "title": "Warehouse tracking", "level": "Medium", "focus": "Scanner events, live state, late and duplicate data", "analogy": "Think of a large sorting office where every parcel is stamped as it passes each desk. Some desk stamps arrive at head office twice because a runner was unsure the first copy got through; some arrive an hour late because a runner was stuck in the basement. Head office keeps one card per parcel and only moves it forward when a stamp is newer than what the card already says.", "summary": "A network of warehouses scans every parcel at every step: received, shelved, picked, packed, loaded. Show the live position of every parcel to staff and customers, keep the full history, and stay correct even though handheld scanners lose Wi-Fi, resend scans and upload them out of order.", "edge": [["scanner", "intake"], ["intake", "stream"], ["stream", "builder"], ["builder", "state"], ["builder", "history"], ["dash", "api"], ["api", "state"], ["api", "history"]], "node": [{ "id": "scanner", "label": "Handheld scanners", "kind": "client", "tools": "Barcode guns on warehouse Wi-Fi", "x": 90, "y": 240, "note": "Each scan gets an id from the device (scanner id plus its own counter) and the time it happened. Scans are kept on the device until the server confirms them." }, { "id": "intake", "label": "Scan intake", "kind": "gateway", "tools": "Lightweight HTTP or MQTT gateway", "x": 270, "y": 240, "note": "Checks the scanner's identity, adds the time it arrived, and writes to the stream." }, { "id": "stream", "label": "Scan stream", "kind": "stream", "tools": "Kafka or Kinesis, partitioned by parcel id", "x": 450, "y": 240, "note": "All scans of one parcel land on the same partition, in arrival order." }, { "id": "builder", "label": "State builders", "kind": "worker", "tools": "Stream processors (Flink, Kafka Streams, plain consumers)", "x": 630, "y": 240, "note": "Drop duplicates, append every scan to the history, and move each parcel's live state forward only for newer scans." }, { "id": "state", "label": "Live parcel state", "kind": "cache", "tools": "Redis or DynamoDB", "x": 630, "y": 70, "note": "One record per parcel: where it is now, and the time of the scan that put it there." }, { "id": "history", "label": "Scan history", "kind": "db", "tools": "Cassandra or a time-series store", "x": 630, "y": 420, "note": "Every scan of every parcel, ordered by when it happened. Kept 90 days." }, { "id": "api", "label": "Tracking API", "kind": "service", "tools": "REST service", "x": 840, "y": 240, "note": "Answers 'where is parcel P?' and 'what happened to it?'." }, { "id": "dash", "label": "Floor dashboard", "kind": "client", "tools": "Browser on a big screen, or a customer's phone", "x": 860, "y": 70, "note": "Shows staff the live state of the floor, and customers where their parcel is." }], "chapters": 5 }, "web-crawler": { "id": "web-crawler", "title": "Web crawler", "level": "Hard", "focus": "Queues, politeness, fault tolerance", "analogy": "Think of a team of librarians copying the internet. One person keeps the to-do list of addresses, runners fetch pages, readers pull out the text and any new addresses, and a checker crosses off addresses already done. Everyone is polite: no runner visits the same shop more than once every couple of seconds.", "summary": "Start from a few seed URLs, download pages, pull out their links and keep going until billions of pages are fetched, for example to collect text for training a model. It has to be fast, polite to every website, and able to survive machines failing for days on end.", "edge": [["seeds", "frontier"], ["frontier", "crawler"], ["crawler", "web"], ["crawler", "dns"], ["crawler", "pages"], ["crawler", "parseq"], ["parseq", "parser"], ["parser", "pages"], ["parser", "seen"], ["seen", "frontier"], ["crawler", "seen"]], "node": [{ "id": "seeds", "label": "Seed URLs", "kind": "ext", "tools": "A starting list of URLs", "x": 90, "y": 120, "note": "A starting list of well-known sites. Everything else is discovered by following links." }, { "id": "frontier", "label": "URL frontier", "kind": "queue", "tools": "Kafka, Amazon SQS, Redis", "x": 300, "y": 120, "note": "The queue of URLs waiting to be fetched (for example Kafka or SQS). Messages are only removed once a page has been fetched and stored, so a crash means a retry, not a lost URL." }, { "id": "crawler", "label": "Fetchers", "kind": "worker", "tools": "Kubernetes jobs, Celery, AWS Lambda", "x": 560, "y": 120, "note": "Download pages. They do only that, so their slowness (network waits) never holds up parsing. Thousands of concurrent requests per machine." }, { "id": "web", "label": "Websites", "kind": "ext", "tools": "The public internet", "x": 830, "y": 120, "note": "The open web: slow servers, broken pages, redirect loops, and sites that will block you if you request too fast." }, { "id": "dns", "label": "DNS + robots cache", "kind": "cache", "tools": "Redis, a local DNS resolver", "x": 830, "y": 300, "note": "Caches each domain's IP address, its robots.txt rules, and when it was last fetched. Looking these up every time would be slow and impolite." }, { "id": "parseq", "label": "Parse queue", "kind": "queue", "tools": "Amazon SQS, RabbitMQ", "x": 560, "y": 300, "note": "Holds `page stored at X` messages for the parsers. Separating fetching from parsing lets each scale on its own." }, { "id": "pages", "label": "Page store", "kind": "store", "tools": "Amazon S3, Google Cloud Storage", "x": 830, "y": 460, "note": "Object storage for raw HTML and extracted text. Cheap, effectively unlimited, and safe to re-read if parsing needs to be redone." }, { "id": "parser", "label": "Parsers", "kind": "worker", "tools": "Python with lxml, jsoup", "x": 300, "y": 460, "note": "Extract text and links from stored pages. CPU-heavy work, separate from network-heavy fetching." }, { "id": "seen", "label": "URL metadata", "kind": "db", "tools": "Cassandra, Amazon DynamoDB (plus a Bloom filter)", "x": 300, "y": 300, "note": "Every URL ever seen, with its status and a hash of its content. Used to skip duplicates before queueing, which stops the crawler going round in circles." }], "chapters": 4 }, "webhooks": { "id": "webhooks", "title": "Webhook delivery", "level": "Medium", "focus": "Retries with backoff, per-customer isolation, signatures", "analogy": "Think of a courier firm delivering parcels to thousands of shops. Most shops sign at the door. Some are closed, some are slow, a few have moved. The courier never throws a parcel away: it writes down every attempt, tries again later with longer and longer gaps, and makes sure one shop with a jammed door does not hold up the whole van.", "summary": "When something happens on our platform (an order is paid, a refund is made), we send an HTTP request to every customer who asked to hear about it. Their servers can be slow, down or wrong, and we must never lose an event, never let one bad endpoint delay everyone else, and let customers see and replay every attempt.", "edge": [["orders", "log"], ["log", "disp"], ["disp", "subs"], ["disp", "endpoint"], ["disp", "attempts"], ["disp", "retry"], ["retry", "disp"], ["portal", "api"], ["api", "subs"], ["api", "attempts"], ["api", "retry"]], "node": [{ "id": "orders", "label": "Order service", "kind": "service", "tools": "Any of our own services", "x": 100, "y": 250, "note": "Where events happen. It writes 'order 7712 was paid' to the event log and moves on; it never calls customers itself." }, { "id": "log", "label": "Event log", "kind": "stream", "tools": "Kafka, Kinesis, Pulsar", "x": 290, "y": 250, "note": "Keeps every event in order for 7 days. Dispatchers read from it and remember how far they got." }, { "id": "disp", "label": "Dispatchers", "kind": "worker", "tools": "Async HTTP workers (Go, Node, Rust)", "x": 500, "y": 250, "note": "For each event, find who wants it, sign the body, send it, and record what happened. Each holds hundreds of requests in flight at once." }, { "id": "subs", "label": "Subscriptions", "kind": "cache", "tools": "Redis or in-memory copy of a database table", "x": 500, "y": 70, "note": "Which customer wants which event types, at which URL, with which signing secret." }, { "id": "attempts", "label": "Delivery attempts", "kind": "db", "tools": "Cassandra, DynamoDB or partitioned PostgreSQL", "x": 500, "y": 430, "note": "One row per attempt: event, endpoint, status code, time taken, next retry. Kept 30 days so customers can debug." }, { "id": "retry", "label": "Retry queue", "kind": "queue", "tools": "Delay queue: SQS with delay, Redis sorted set", "x": 720, "y": 430, "note": "Holds failed deliveries until their next try is due: 1 minute, 5 minutes, 30 minutes, then hours." }, { "id": "endpoint", "label": "Customer endpoints", "kind": "ext", "tools": "Thousands of servers we do not run", "x": 860, "y": 250, "note": "Each customer's own HTTPS URL. Some answer in 50 ms, some in 20 seconds, some not at all." }, { "id": "api", "label": "Webhooks API", "kind": "service", "tools": "REST service", "x": 720, "y": 70, "note": "Lets customers add endpoints, see every attempt and replay events." }, { "id": "portal", "label": "Developer dashboard", "kind": "client", "tools": "Browser", "x": 880, "y": 70, "note": "Where a customer's developer manages endpoints and reads the delivery log." }], "chapters": 5 } };
lrLight(SD_PROBLEMS, ["ad-clicks"], ["walk", "sim", "arch", "play"], "sd-p-0");
lrLight(SD_PROBLEMS, ["api-metering"], ["walk", "sim", "arch", "play"], "sd-p-1");
lrLight(SD_PROBLEMS, ["audit-log"], ["walk", "sim", "arch", "play"], "sd-p-2");
lrLight(SD_PROBLEMS, ["chat"], ["walk", "sim", "arch", "play"], "sd-p-3");
lrLight(SD_PROBLEMS, ["collab-editor"], ["walk", "sim", "arch", "play"], "sd-p-4");
lrLight(SD_PROBLEMS, ["distributed-cache"], ["walk", "sim", "arch", "play"], "sd-p-5");
lrLight(SD_PROBLEMS, ["email-delivery"], ["walk", "sim", "arch", "play"], "sd-p-6");
lrLight(SD_PROBLEMS, ["feature-flags"], ["walk", "sim", "arch", "play"], "sd-p-7");
lrLight(SD_PROBLEMS, ["file-sync"], ["walk", "sim", "arch", "play"], "sd-p-8");
lrLight(SD_PROBLEMS, ["fraud-check"], ["walk", "sim", "arch", "play"], "sd-p-9");
lrLight(SD_PROBLEMS, ["id-generator"], ["walk", "sim", "arch", "play"], "sd-p-10");
lrLight(SD_PROBLEMS, ["inference-router"], ["walk", "sim", "arch", "play"], "sd-p-11");
lrLight(SD_PROBLEMS, ["inventory-hold"], ["walk", "sim", "arch", "play"], "sd-p-12");
lrLight(SD_PROBLEMS, ["job-scheduler"], ["walk", "sim", "arch", "play"], "sd-p-13");
lrLight(SD_PROBLEMS, ["leaderboard"], ["walk", "sim", "arch", "play"], "sd-p-14");
lrLight(SD_PROBLEMS, ["local-reviews"], ["walk", "sim", "arch", "play"], "sd-p-15");
lrLight(SD_PROBLEMS, ["metrics"], ["walk", "sim", "arch", "play"], "sd-p-16");
lrLight(SD_PROBLEMS, ["news-feed"], ["walk", "sim", "arch", "play"], "sd-p-17");
lrLight(SD_PROBLEMS, ["notifications"], ["walk", "sim", "arch", "play"], "sd-p-18");
lrLight(SD_PROBLEMS, ["online-exam"], ["walk", "sim", "arch", "play"], "sd-p-19");
lrLight(SD_PROBLEMS, ["payments"], ["walk", "sim", "arch", "play"], "sd-p-20");
lrLight(SD_PROBLEMS, ["photo-sharing"], ["walk", "sim", "arch", "play"], "sd-p-21");
lrLight(SD_PROBLEMS, ["product-search"], ["walk", "sim", "arch", "play"], "sd-p-22");
lrLight(SD_PROBLEMS, ["rate-limiter"], ["walk", "sim", "arch", "play"], "sd-p-23");
lrLight(SD_PROBLEMS, ["ride-hailing"], ["walk", "sim", "arch", "play"], "sd-p-24");
lrLight(SD_PROBLEMS, ["ticket-booking"], ["walk", "sim", "arch", "play"], "sd-p-25");
lrLight(SD_PROBLEMS, ["top-k"], ["walk", "sim", "arch", "play"], "sd-p-26");
lrLight(SD_PROBLEMS, ["url-shortener"], ["walk", "sim", "arch", "play"], "sd-p-27");
lrLight(SD_PROBLEMS, ["video-streaming"], ["walk", "sim", "arch", "play"], "sd-p-28");
lrLight(SD_PROBLEMS, ["warehouse-tracking"], ["walk", "sim", "arch", "play"], "sd-p-29");
lrLight(SD_PROBLEMS, ["web-crawler"], ["walk", "sim", "arch", "play"], "sd-p-30");
lrLight(SD_PROBLEMS, ["webhooks"], ["walk", "sim", "arch", "play"], "sd-p-31");

// src/js/12-parts.js
var SD_KIND = { dns: "DNS server", client: "client", lb: "load balancer", gateway: "API gateway", service: "service", cache: "cache", db: "database", queue: "queue", store: "object storage", cdn: "CDN", worker: "worker", search: "search index", ext: "external", stream: "stream" };
var SD_RIG = { client: "client", dns: "dns", lb: "lb", gateway: "gateway", service: "app", worker: "worker", cache: "cache", db: "sql", queue: "queue", stream: "kafka", store: "blob", cdn: "cdn", search: "search", ext: "ext" };
var PL_CAP = { client: 1e9, ext: 1e9, cdn: 1e6, lb: 5e4, gateway: 2e4, service: 3e3, worker: 1e3, cache: 8e4, db: 4e3, queue: 2e4, stream: 5e4, store: 5e3, search: 3e3, dns: 5e4 };
var PL_MS = { client: 0, ext: 60, cdn: 1, lb: 1, gateway: 1, service: 2, worker: 5, cache: 1, db: 5, queue: 3, stream: 3, store: 30, search: 20, dns: 2 };
var PL_COST = { client: 0, ext: 0, cdn: 400, lb: 200, gateway: 150, service: 120, worker: 120, cache: 300, db: 900, queue: 150, stream: 400, store: 100, search: 600, dns: 100 };

// src/js/12y-sd-build-cta.js
import { LR_META } from "lr-shell";
import { esc, store } from "lr-shell";
import { chOpen } from "lr-shell";
function chSaved(id) {
  try {
    return JSON.parse(store.get("lr.build.ch." + id + ".p") || "null") || {};
  } catch (e) {
    return {};
  }
}
function chLessonCta(kind, id) {
  const c = LR_META.chl[kind + ":" + id];
  if (!c) return "";
  const C = { id: c[0], title: c[1] }, p = chSaved(C.id);
  return `<div class="ch-cta"><div><b>${p.solved ? "You built this one" : "Now build it yourself"}</b><span>${esc(C.title)}: ${kind === "problem" && c[2] ? "the same system" : kind === "problem" ? "a system that needs the same ideas" : "a system that needs this idea"}, from an empty canvas, with real numbers. Your design is run under traffic and failures; the answer stays hidden unless you ask for it.</span></div><button type="button" class="btn-ink" data-chgo="${C.id}">${p.solved ? "Open it again" : "Now build it yourself"} <svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></button></div>`;
}
function chCtaBind(root) {
  (root || document).querySelectorAll("[data-chgo]").forEach((b) => b.onclick = () => chOpen(b.dataset.chgo));
}
function chTopBtn(kind, id) {
  const c = LR_META.chl[kind + ":" + id];
  if (!c) return "";
  return `<button type="button" class="ghost ws-btn" data-chgo="${esc(c[0])}" title="${esc(c[1])}: build it in the Architecture Playground from an empty canvas"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h16M6 16l4-4 3 3 5-6"/></svg><span>Build it yourself</span></button>`;
}

// src/js/12a-arch.js
import { $ as $9, RM as RM7, esc as esc9 } from "lr-shell";
import { lrSteps as lrSteps3 } from "lr-shell";

// src/js/12-design.js
import { LR_META as LR_META2 } from "lr-shell";
import { $ as $8, RM as RM6, esc as esc8, lrAdv, lrEmit, lrMark, store as store8 } from "lr-shell";
import { lrSteps as lrSteps2 } from "lr-shell";
import { lrHas, lrMaybe, lrMod, lrWith } from "lr-shell";
import { mode as mode3, setMode as setMode3 } from "lr-shell";
import { drStart, labStart, lmOpen, mlOpen, nqOpen, opLabStart, sqOpen } from "lr-shell";

// src/js/12b-focus.js
import { $, esc as esc2, lrOn, store as store2 } from "lr-shell";
import { mode } from "lr-shell";

// src/js/gen/design.SD_CONCEPTS.js
import { lrLight as lrLight2 } from "lr-shell";
var SD_CONCEPTS = { "api-styles": { "id": "api-styles", "title": "REST, GraphQL and gRPC", "stage": "lifecycle", "focus": "Three ways to shape an API, measured on the same screen", "lab": "apistyle", "icon": "gateway", "summary": "An API is a contract for how clients ask for things. **REST** models resources with URLs and HTTP methods: simple, cacheable, understood by every tool, but a screen may need several calls and get fields it never shows. **GraphQL** lets the client ask for exactly the fields it needs in one request, moving the work of joining data to the server. **gRPC** sends compact binary messages over HTTP/2 using a strict schema, ideal between services.", "analogy": "Ordering food. REST is a set menu: each dish comes whole, and for a full meal you order several dishes one after another. GraphQL is a waiter who takes one detailed order (this, without that, plus a side of the other) and brings it all at once; the kitchen does the extra work. gRPC is two restaurant kitchens trading ingredients by numbered crates on a fixed schedule: fast and compact, but both sides must agree the crate list.", "edge": [["phone", "gw"], ["gw", "orders"], ["gw", "users"], ["orders", "catalog"], ["orders", "db"], ["gw", "catalog"]], "node": [{ "id": "phone", "label": "Mobile app", "kind": "client", "tools": "iOS and Android apps, web front ends", "x": 90, "y": 260, "note": "Shows a **My orders** screen: the user's name and photo, and each order with its product's title and picture." }, { "id": "gw", "label": "API layer", "kind": "gateway", "tools": "Express or Spring REST controllers, Apollo or GraphQL Java, Envoy for gRPC", "x": 320, "y": 260, "note": "Where the public API lives. It can be REST endpoints, one GraphQL endpoint, or a gRPC service." }, { "id": "users", "label": "Users service", "kind": "service", "tools": "gRPC service with protocol buffers", "x": 580, "y": 90, "note": "Owns user profiles." }, { "id": "orders", "label": "Orders service", "kind": "service", "tools": "gRPC service with protocol buffers", "x": 580, "y": 290, "note": "Owns orders. Calls the catalog for product details." }, { "id": "catalog", "label": "Catalog service", "kind": "service", "tools": "gRPC service with protocol buffers", "x": 820, "y": 170, "note": "Owns products: titles, images, prices." }, { "id": "db", "label": "Orders DB", "kind": "db", "tools": "PostgreSQL", "x": 820, "y": 410, "note": "The orders service's own database." }], "chapters": 1 }, "auth-sessions": { "id": "auth-sessions", "title": "Authentication and sessions", "stage": "reliable", "focus": "Passwords, session cookies, JWTs and signing in with Google", "icon": "gateway", "lab": "jwt", "summary": "Every request after logging in has to answer one question cheaply: who is this? Logging in checks a password once, slowly on purpose. After that the browser carries proof on every request: either a random session id the server looks up, or a signed token (a JWT) the server can check without looking anything up. Signing in with Google hands the password check to Google and gives us a signed statement of who the user is.", "analogy": "A festival. At the gate they check your ticket and ID once, carefully. Then you get either a wristband with a number they look up in a list when you enter a tent (a session), or a wristband with a tamper-proof stamp any steward can check by eye (a signed token). The list can be crossed out the moment a wristband is stolen; the stamp is good until its date.", "edge": [["user", "gw"], ["gw", "auth"], ["gw", "sess"], ["gw", "svc"], ["auth", "sess"], ["auth", "idp"], ["user", "idp"]], "node": [{ "id": "user", "label": "Student's browser", "kind": "client", "tools": "Chrome, Safari, the mobile app", "x": 90, "y": 260, "note": "Keeps the session id or token in an **HttpOnly, Secure** cookie, so page scripts cannot read it." }, { "id": "gw", "label": "API gateway", "kind": "gateway", "tools": "Envoy, NGINX, Kong, AWS API Gateway", "x": 330, "y": 260, "note": "Checks who is calling on **every** request before passing it on, so the services behind it do not each re-check." }, { "id": "auth", "label": "Auth service", "kind": "service", "tools": "Our service, or Auth0, Amazon Cognito, Firebase Auth, Keycloak", "x": 590, "y": 110, "note": "Checks passwords, talks to Google, and issues sessions and tokens. The only part that sees passwords." }, { "id": "sess", "label": "Session store", "kind": "cache", "tools": "Redis, Amazon ElastiCache, DynamoDB", "x": 590, "y": 270, "note": "Maps a random session id to a user id, with an expiry. Also holds refresh tokens, so they can be revoked." }, { "id": "svc", "label": "Orders service", "kind": "service", "tools": "Our service", "x": 590, "y": 420, "note": "Receives the user id from the gateway and only checks what this user may do: **authorisation**." }, { "id": "idp", "label": "Google sign-in", "kind": "ext", "tools": "Google, Apple, Microsoft, GitHub (OpenID Connect)", "x": 860, "y": 110, "note": "Checks the user's Google password and 2-step verification, then vouches for who they are." }], "chapters": 1 }, "authorization": { "id": "authorization", "title": "Authorization, roles and service identities", "stage": "reliable", "focus": "Who may do what to which record: roles, ownership, policies and least-privilege services", "lab": "authz", "icon": "gateway", "summary": "Authentication says **who** is calling; authorization decides **what they may do, to which record**. Roles (**RBAC**) cover the kind of action: customers read, admins delete. But the most common real bug is skipping the check on the **specific record**, letting a user read someone else's invoice by changing an ID in the URL. Rules that depend on attributes such as region or tenant (**ABAC**) and **least-privilege identities** for services (scoped tokens, IAM roles) close the rest.", "analogy": "A hotel. Checking in proves who you are (authentication). Your key card opens your room, the gym and the lift, but not other guests' rooms (ownership), and housekeeping's card opens every room on their floor during their shift (attributes). The laundry van's driver has a pass for the loading bay and nothing else (a scoped service identity).", "edge": [["user", "gw"], ["gw", "api"], ["api", "policy"], ["api", "db"], ["email", "api"], ["email", "iam"], ["api", "iam"]], "node": [{ "id": "user", "label": "Signed-in user", "kind": "client", "tools": "Browser or app with a session or access token", "x": 90, "y": 200, "note": "Already authenticated. The token says who they are and perhaps their roles; it doesn't say which records they may touch." }, { "id": "gw", "label": "API gateway", "kind": "gateway", "tools": "AWS API Gateway, Kong, Envoy", "x": 290, "y": 200, "note": "Checks the token is valid and coarse rules (is this a customer route?). Fine-grained decisions need the data, so they happen in the service." }, { "id": "api", "label": "Invoices service", "kind": "service", "tools": "Any API server", "x": 510, "y": 260, "note": "Decides on every request: may this caller do this action to this invoice? Default deny." }, { "id": "policy", "label": "Policy engine", "kind": "service", "tools": "Open Policy Agent, Cedar (Amazon Verified Permissions), OpenFGA, Casbin, or a well-tested module in the service", "x": 740, "y": 110, "optional": true, "note": "Evaluates rules written as policy: roles, ownership, attributes, relationships. Keeps the rules in one reviewable place." }, { "id": "db", "label": "Invoices DB", "kind": "db", "tools": "PostgreSQL (with row-level security), MySQL", "x": 740, "y": 300, "note": "Each invoice has an owner and a region, the attributes rules are checked against." }, { "id": "email", "label": "Email service", "kind": "worker", "tools": "Another internal service", "x": 290, "y": 430, "note": "Needs to read invoices to email them. Nothing more." }, { "id": "iam", "label": "Identity for services", "kind": "service", "tools": "AWS IAM roles, Kubernetes service accounts, SPIFFE/SPIRE, OAuth client credentials", "x": 740, "y": 450, "note": "Gives each service its own identity and short-lived credentials, with only the permissions (scopes) it needs." }], "chapters": 1 }, "autoscaling": { "id": "autoscaling", "title": "Autoscaling", "stage": "cloud", "focus": "Adding and removing servers as demand changes, and why it always lags", "lab": "autoscale", "icon": "lb", "summary": "Traffic rises and falls through the day, and sometimes spikes. **Autoscaling** adds servers when a metric (CPU, requests per server, queue depth) goes above a target and removes them when it falls, so you pay for roughly what you use. But it always **lags**: the metric is a minute old and a new server takes time to start. So keep headroom, make servers start fast, scale on the metric that actually limits you, and for known events (a sale, a launch) **scale ahead of time**.", "analogy": "A supermarket opening tills. The manager watches the queues and calls staff from the back when they get long, but each new cashier takes a few minutes to arrive and log in. That's fine for the after-work rush that builds slowly; for the doors opening on Black Friday, the manager has everyone at their tills before the doors open.", "edge": [["users", "lb"], ["lb", "asg"], ["asg", "db"], ["mon", "asg"], ["lb", "mon"]], "node": [{ "id": "users", "label": "Users", "kind": "client", "tools": "Browsers, apps", "x": 90, "y": 270, "note": "Traffic that rises and falls." }, { "id": "lb", "label": "Load balancer", "kind": "lb", "tools": "AWS ALB, NGINX", "x": 300, "y": 270, "note": "Spreads traffic over however many servers exist right now, and reports request counts." }, { "id": "asg", "label": "Server group (2-40)", "kind": "service", "tools": "AWS Auto Scaling group, Kubernetes HPA + cluster autoscaler, Google managed instance group", "x": 540, "y": 270, "note": "Between a minimum and a maximum number of servers; the autoscaler sets the desired count." }, { "id": "mon", "label": "Metrics + scaling policy", "kind": "service", "tools": "CloudWatch target tracking, Prometheus + KEDA, Kubernetes HPA", "x": 540, "y": 90, "note": "Compares a metric with a target, for example average CPU 60%, and changes the desired count." }, { "id": "db", "label": "Database", "kind": "db", "tools": "PostgreSQL, MySQL", "x": 780, "y": 270, "note": "Doesn't autoscale like the servers do; more servers means more connections and queries." }], "chapters": 1 }, "backpressure": { "id": "backpressure", "title": "Backpressure and load shedding", "stage": "async", "focus": "Saying no early: bounded queues, 429s, priorities and slowing producers", "lab": "shed", "icon": "queue", "summary": "Every system has a maximum rate. When more work arrives than it can finish, the excess has to go somewhere. Queued without limit, it turns into long waits, timeouts and wasted work on requests nobody is waiting for. **Backpressure** pushes the limit back upstream so producers slow down; **load shedding** rejects excess work early and cheaply, ideally the least important work first. Both keep the work you do accept fast and useful.", "analogy": `A popular restaurant on a Saturday. Letting everyone in and seating them in the corridor means nobody gets food before they give up and leave, and the kitchen cooks meals for empty tables. A good host says "we're full, try at nine" at the door, keeps reserved tables for bookings, and tells the bar to stop sending people through for a while.`, "edge": [["client", "gw"], ["gw", "api"], ["api", "queue"], ["queue", "worker"], ["worker", "db"], ["api", "db"]], "node": [{ "id": "client", "label": "Users and partners", "kind": "client", "tools": "Browsers, apps, partner integrations", "x": 90, "y": 260, "note": "Time out after a second or so, and may retry. A request answered after they gave up is wasted work." }, { "id": "gw", "label": "API gateway", "kind": "gateway", "tools": "Envoy, NGINX, Kong, AWS API Gateway", "x": 260, "y": 260, "note": "The cheapest place to say no: rejects with 429 or 503 before any expensive work, and can prioritise by route." }, { "id": "api", "label": "Order API", "kind": "service", "tools": "Any service with a bounded worker pool and request queue", "x": 450, "y": 260, "note": "Can finish about 1,000 requests a second. Its request queue is deliberately short." }, { "id": "queue", "label": "Job queue", "kind": "queue", "tools": "Kafka, SQS, RabbitMQ", "x": 640, "y": 120, "note": "Absorbs bursts of background work. Its length is a signal: if it keeps growing, producers must slow down." }, { "id": "worker", "label": "Workers", "kind": "worker", "tools": "Kafka consumers, Celery, Sidekiq", "x": 820, "y": 120, "note": "Pull work at the rate they can handle: pulling is backpressure built in." }, { "id": "db", "label": "Database", "kind": "db", "tools": "PostgreSQL, MySQL", "x": 700, "y": 420, "note": "The real limit behind everything. Protecting it is the point of shedding upstream." }], "chapters": 1 }, "bloom-filters": { "id": "bloom-filters", "title": "Bloom filters", "stage": "data", "focus": "Answering 'seen it before?' in a few bits per item", "icon": "cache", "lab": "bloom", "summary": "A Bloom filter answers 'have I seen this before?' using a few bits per item instead of storing the items. It can say 'definitely not' or 'probably yes', never a wrong 'no'. Crawlers use one to skip billions of URLs they have already fetched, databases use them to skip files that cannot hold a key, and browsers once used one to check URLs against a list of dangerous sites.", "analogy": "A bouncer with a sheet of tick boxes instead of a guest list. For each guest he ticks three boxes chosen from their name. To check someone, he looks at their three boxes: if any is empty, they were never here. If all three are ticked, they probably were, though other guests might have ticked those same boxes.", "edge": [["crawlers", "web"], ["crawlers", "frontier"], ["frontier", "bloom"], ["bloom", "seen"], ["frontier", "seen"]], "node": [{ "id": "crawlers", "label": "Crawler workers", "kind": "worker", "tools": "Our workers, using a fast HTML parser", "x": 120, "y": 260, "note": "Fetch pages and pull out every link: about **50 links** per page, most of them pointing at pages we already have." }, { "id": "web", "label": "The web", "kind": "ext", "tools": "Billions of websites", "x": 120, "y": 440, "note": "Where pages come from. Fetching one takes **hundreds of milliseconds**, so fetching a page twice is a real waste." }, { "id": "frontier", "label": "URL frontier", "kind": "queue", "tools": "Kafka or a set of per-host queues", "x": 380, "y": 260, "note": "The queue of URLs still to fetch. A URL must only be added once." }, { "id": "bloom", "label": "Bloom filter", "kind": "cache", "tools": "Guava BloomFilter, RedisBloom (BF.ADD, BF.EXISTS), a bit array in memory", "x": 640, "y": 130, "note": "**1.2 GB** of bits that remembers **1 billion** URLs with about **1%** false positives. Storing the URLs themselves would take about **100 GB**." }, { "id": "seen", "label": "Seen-URL table", "kind": "db", "tools": "Cassandra, Bigtable, RocksDB", "x": 640, "y": 400, "note": "The exact list of every URL ever queued, on disk. Checking it costs about **5 ms** of disk work." }], "chapters": 1 }, "caching": { "id": "caching", "title": "Caching", "stage": "scale", "focus": "Cache-aside, TTL, eviction and stale data", "icon": "cache", "summary": "Most systems read the same data again and again. A cache keeps recent answers in memory, where reading takes a fraction of a millisecond, so the database only does the work once. It is the single most useful trick in system design, and it comes with one big catch: the copy can go out of date.", "analogy": "A chef's counter. The pantry downstairs has everything, but each trip takes a minute. So the chef keeps the ingredients used most often on the counter. The counter is small, so things nobody has used for a while go back downstairs. And if the pantry gets a fresh delivery, whatever is on the counter may be the old batch.", "edge": [["client", "app"], ["app", "cache"], ["app", "db"]], "node": [{ "id": "client", "label": "Shoppers", "kind": "client", "tools": "Browsers and mobile apps", "x": 90, "y": 260, "note": "People opening product pages. The same popular products are opened thousands of times an hour." }, { "id": "app", "label": "App server", "kind": "service", "tools": "Node.js, Spring Boot, Django, Go", "x": 360, "y": 260, "note": "Runs the **cache-aside** pattern: read the cache first; on a miss, read the database and save the result in the cache. On a change, update the database and delete the cached copy." }, { "id": "cache", "label": "Cache", "kind": "cache", "tools": "Redis, Memcached, Amazon ElastiCache", "x": 660, "y": 100, "note": "A key-value store kept in memory. Fast (well under a millisecond) but small and forgetful: entries expire after their **TTL**, and when memory is full the **least recently used** ones are thrown out." }, { "id": "db", "label": "Database", "kind": "db", "tools": "PostgreSQL, MySQL, Amazon DynamoDB", "x": 660, "y": 420, "note": "The **source of truth**. Everything is here, safely on disk. It is slower and much harder to scale than the cache, so we want to protect it from repeated reads." }], "chapters": 1 }, "cap": { "id": "cap", "title": "Consistency and CAP", "stage": "distributed", "focus": "What to do when the network splits", "lab": "cap", "icon": "db", "summary": "When data is copied across machines, the network between them will sometimes fail. At that moment each copy must choose: keep answering and risk giving an out-of-date answer (available), or refuse until it can be sure (consistent). That forced choice is the CAP theorem. Even when the network is fine, staying perfectly in step costs time on every write.", "analogy": "Two branches of a bank sharing one account by phone. If the phone line goes dead, a branch can keep paying out cash (available, but the account may be overdrawn twice) or stop all withdrawals until the line is back (consistent, but customers are turned away). There is no third option while the line is down.", "edge": [["client", "lon"], ["nyc_user", "nyc"], ["lon", "nyc"], ["lon", "vote"]], "node": [{ "id": "client", "label": "Buyers in Europe", "kind": "client", "tools": "Browsers and apps", "x": 90, "y": 120, "note": "Served by the London data centre." }, { "id": "nyc_user", "label": "Buyers in America", "kind": "client", "tools": "Browsers and apps", "x": 90, "y": 400, "note": "Served by the New York data centre." }, { "id": "lon", "label": "London copy", "kind": "db", "tools": "A replica of a distributed database: Spanner, CockroachDB, Cassandra, DynamoDB global tables", "x": 450, "y": 120, "note": "Holds a full copy of the ticket counts. About **75 ms** round trip from New York." }, { "id": "nyc", "label": "New York copy", "kind": "db", "tools": "A replica of the same database", "x": 450, "y": 400, "note": "Holds the other full copy. Copies changes to and from London over the Atlantic." }, { "id": "vote", "label": "Tie-breaker", "kind": "service", "tools": "A third voting replica or a consensus service: etcd, ZooKeeper, Raft", "x": 820, "y": 120, "note": "A third vote, placed with London. A side needs 2 of 3 votes (a **majority**) to accept writes, so only one side can ever win." }], "chapters": 1 }, "capacity": { "id": "capacity", "title": "Throughput, concurrency and saturation", "stage": "capacity", "focus": "Little's law, utilisation and why queues explode near 100%", "lab": "little", "icon": "worker", "summary": "Three numbers describe how loaded a system is. **Throughput**: requests finished per second. **Concurrency**: requests in progress at one moment. **Utilisation**: the share of time a resource is busy. They are tied together by **Little's law** (in progress = rate × time each takes), and queueing maths says what happens near the top: as utilisation approaches 100%, waiting time does not rise gently, it explodes. Capacity planning is choosing how much headroom to keep below that cliff.", "analogy": "A supermarket with eight tills. If customers arrive a little slower than the tills can serve, queues stay short. As arrivals approach the tills' limit, a small burst leaves several people waiting, the queue never quite clears, and waits grow far faster than the extra customers would suggest. Opening one more till at 90% busy shortens the queue dramatically; opening one at 30% busy changes almost nothing.", "edge": [["client", "lb"], ["lb", "w"], ["w", "db"]], "node": [{ "id": "client", "label": "Arrivals", "kind": "client", "tools": "Users and other services", "x": 90, "y": 260, "note": "Requests arrive at random moments, not evenly spaced. That randomness is what creates queues before 100%." }, { "id": "lb", "label": "Queue in front", "kind": "lb", "tools": "A load balancer, a thread pool's queue, a connection pool's wait list", "x": 330, "y": 260, "note": "Wherever requests wait for a free worker. Its length is the most direct sign of saturation." }, { "id": "w", "label": "8 workers", "kind": "service", "tools": "Threads, processes, containers or machines", "x": 590, "y": 260, "note": "Each serves one request at a time, taking 50 ms on average. Together they can finish at most 8 ÷ 0.05 = 160 a second." }, { "id": "db", "label": "Database", "kind": "db", "tools": "PostgreSQL", "x": 850, "y": 260, "note": "Has its own capacity. A system's throughput is capped by its most saturated resource." }], "chapters": 1 }, "cdn": { "id": "cdn", "title": "CDN", "stage": "scale", "focus": "Serving files from a server near the user", "icon": "cdn", "summary": "A content delivery network is a few hundred caching servers spread around the world. Users fetch images, video, scripts and styles from the one nearest them instead of from your servers in one region. Pages load faster because the trip is short, and your own servers only see the rare request the CDN has never seen.", "analogy": "A publisher with one warehouse in Virginia. Shipping every book from there to Tokyo takes days. So it keeps a few copies of the popular books in a small shop in every big city. The first reader in Tokyo waits for the warehouse; everyone after that picks a copy off the local shelf.", "edge": [["client", "cdn"], ["cdn", "origin"], ["origin", "store"], ["client", "origin"]], "node": [{ "id": "client", "label": "Viewers in Tokyo", "kind": "client", "tools": "Browsers and apps", "x": 90, "y": 260, "note": "About **5 ms** from a CDN edge in Tokyo, but about **150 ms** from our servers in Virginia, one way and back." }, { "id": "cdn", "label": "CDN edge, Tokyo", "kind": "cdn", "tools": "Cloudflare, Amazon CloudFront, Akamai, Fastly", "x": 330, "y": 260, "note": "One of hundreds of edge locations. It keeps copies of files that viewers near it asked for, each with a TTL, and evicts what nobody wants." }, { "id": "origin", "label": "Origin, Virginia", "kind": "service", "tools": "Our web servers, or an S3 bucket set as the origin", "x": 600, "y": 260, "note": "Where the real files come from. The CDN only asks it on a **miss**: the first request, or after a copy expires." }, { "id": "store", "label": "Object storage", "kind": "store", "tools": "Amazon S3, Google Cloud Storage", "x": 860, "y": 260, "note": "Holds every image and video file. Reading one takes about **30 ms** to the first byte." }], "chapters": 1 }, "client-server": { "id": "client-server", "title": "Clients, servers and tiers", "stage": "foundations", "focus": "Who asks, who answers: web, application and database servers", "lab": "tiers", "icon": "service", "summary": "Every web system is a conversation: a **client** asks, a **server** answers. Behind one address there are usually three kinds of server, each good at one job: a **web server** that handles connections and files, an **application server** that runs your code, and a **database server** that keeps the data safe. Knowing which one does what tells you where a slow page or a crash really comes from.", "analogy": "A restaurant. You (the client) never walk into the kitchen. The front of house (web server) greets you, hands out bread and water straight away, and passes real orders back. The kitchen (application server) cooks. The pantry and cold room (database server) hold the ingredients and a record of every one used. Each part can get busier, or bigger, on its own.", "edge": [["client", "web"], ["web", "app"], ["app", "db"], ["web", "files"]], "node": [{ "id": "client", "label": "Browser or app", "kind": "client", "tools": "Chrome, Safari, a mobile app, curl, another service", "x": 90, "y": 260, "note": "The **client** starts every conversation. It never reads the database itself; it can only send requests and show what comes back." }, { "id": "web", "label": "Web server", "kind": "lb", "tools": "NGINX, Apache httpd, Caddy, Envoy", "x": 320, "y": 260, "note": "Holds thousands of open connections cheaply, decrypts HTTPS, sends static files (images, CSS, JavaScript) itself, and passes everything else to the application server." }, { "id": "files", "label": "Static files", "kind": "store", "tools": "Files on the web server's disk, Amazon S3", "x": 320, "y": 450, "note": "Files that are the same for everyone. Serving them needs no code and no database: the web server reads them and sends them." }, { "id": "app", "label": "App server", "kind": "service", "tools": "Node.js, Spring Boot (Java), Django or FastAPI (Python), Go, Ruby on Rails", "x": 580, "y": 260, "note": "Runs **your code**: checks who you are, applies the business rules, asks the database, and builds the reply. This is where most CPU time goes." }, { "id": "db", "label": "Database server", "kind": "db", "tools": "PostgreSQL, MySQL, SQL Server, Oracle", "x": 850, "y": 260, "note": "Stores the data on disk so it survives restarts, answers queries, and makes sure two writers cannot corrupt it." }], "chapters": 1 }, "connection-pooling": { "id": "connection-pooling", "title": "Connection pooling", "stage": "capacity", "focus": "Reusing database connections, sizing pools, and the 100-connection wall", "lab": "pool", "icon": "db", "summary": "Opening a database connection is slow and costly: a TCP handshake, TLS, a login, and in PostgreSQL a whole new server process. A **connection pool** opens a few connections once and lends them to requests, so each query skips the setup. Pools need sizing: too small and requests queue for a connection; too big, and multiplied by every app server, they exceed what the database allows. A pooler such as **PgBouncer** lets thousands of app connections share a few real ones.", "analogy": "A company car pool. Hiring a car for every errand means paperwork and a wait each time. Keeping ten cars that staff borrow and return is fast. But if every office in the company keeps its own ten cars, the car park overflows; a shared desk that hands out a smaller set of cars to everyone keeps it under control.", "edge": [["client", "app"], ["app", "bouncer"], ["bouncer", "db"], ["app", "db"]], "node": [{ "id": "client", "label": "Users", "kind": "client", "tools": "Browsers and apps", "x": 90, "y": 260, "note": "Each request needs one or two quick queries." }, { "id": "app", "label": "App servers × 4", "kind": "service", "tools": "HikariCP (Java), SQLAlchemy pool (Python), node-postgres Pool, Go database/sql", "x": 340, "y": 260, "note": "Each keeps a **pool** of open connections. A request borrows one for its query and returns it straight after." }, { "id": "bouncer", "label": "PgBouncer", "kind": "lb", "tools": "PgBouncer, Amazon RDS Proxy, Odyssey, pgcat", "x": 600, "y": 110, "note": "A connection pooler in front of the database. Accepts thousands of client connections and shares a few dozen real ones between them, one transaction at a time." }, { "id": "db", "label": "PostgreSQL", "kind": "db", "tools": "PostgreSQL (max_connections default 100), MySQL (default 151)", "x": 850, "y": 260, "note": "Starts one server process per connection, each using several megabytes. Throughput peaks with a few busy connections per core; beyond that they mostly wait on each other." }], "chapters": 1 }, "consistency-models": { "id": "consistency-models", "title": "Consistency models", "stage": "distributed", "focus": "Strong, eventual, read-your-writes and monotonic reads", "lab": "consist", "icon": "db", "summary": "When data has several copies, a read can land on a copy that has not heard about the latest write. A **consistency model** is the promise a system makes about what reads may return. **Strong** (linearizable): every read sees the latest write, as if there were one copy. **Eventual**: copies agree if writes stop, but a read may be stale meanwhile. In between are promises users actually notice: **read your own writes**, and **monotonic reads** (a refresh never goes back in time).", "analogy": "A shop with one price board at the entrance and copies in each aisle. Staff update the entrance board first and then walk round updating the copies. A shopper who reads an aisle copy just after a change sees the old price (eventual). If the shop promises you always see a price at least as new as one you have already seen, you never watch a price jump back (monotonic reads). If it promises that you always see the change you just asked for, you are sent to the entrance board until the aisle copy has caught up (read your writes).", "edge": [["client", "lb"], ["lb", "api"], ["api", "leader"], ["api", "f1"], ["api", "f2"], ["leader", "f1"], ["leader", "f2"]], "node": [{ "id": "client", "label": "Asha's phone", "kind": "client", "tools": "A mobile app or a browser", "x": 90, "y": 260, "note": "Changes data and then reads it back. What it is allowed to see depends on the promise the backend makes." }, { "id": "lb", "label": "Load balancer", "kind": "lb", "tools": "AWS Application Load Balancer, NGINX, Envoy", "x": 250, "y": 260, "note": "Sends each request to any API server. Consecutive requests from Asha can land on different servers, and from there on different copies of the data." }, { "id": "api", "label": "Profile service", "kind": "service", "tools": "Any stateless service: Node.js, Spring Boot, Django, Go", "x": 440, "y": 260, "note": "Sends writes to the leader and chooses which copy serves each read. That choice is where the consistency promise is made or broken." }, { "id": "leader", "label": "Leader", "kind": "db", "tools": "PostgreSQL primary, MySQL source, a MongoDB primary", "x": 680, "y": 110, "note": "Takes every write and always has the latest data. It copies changes to the followers, usually asynchronously." }, { "id": "f1", "label": "Follower 1", "kind": "db", "tools": "PostgreSQL streaming replica, MySQL replica, a MongoDB secondary", "x": 820, "y": 260, "note": "A read-only copy that receives the leader's changes a little later: usually milliseconds, sometimes seconds when it is busy." }, { "id": "f2", "label": "Follower 2", "kind": "db", "tools": "PostgreSQL streaming replica, MySQL replica, a MongoDB secondary", "x": 680, "y": 420, "note": "Another read-only copy. Each follower has its own lag, so two followers can be at different points in time." }], "chapters": 1 }, "consistent-hashing": { "id": "consistent-hashing", "title": "Consistent hashing", "stage": "data", "focus": "Adding a server without moving every key", "lab": "ring", "icon": "cache", "summary": "The simple way to spread keys over N servers is `hash(key) mod N`. It works until N changes: add one server and almost every key moves to a different one, which empties every cache at once. Consistent hashing places servers and keys on a ring and gives each key to the next server clockwise. Adding or removing a server then moves only the keys next to it, about 1 in N.", "analogy": "Seats around a round table with name cards. Each guest sits at the next card clockwise from where they enter. If a new card is added, only the guests between it and the card before it move; everyone else keeps their seat. With the `mod N` rule, adding one card would reshuffle the whole room.", "edge": [["client", "ring"], ["ring", "a"], ["ring", "b"], ["ring", "c"], ["ring", "d"]], "node": [{ "id": "client", "label": "App servers", "kind": "client", "tools": "Any backend with a cache client library", "x": 90, "y": 260, "note": "Read 200,000 keys a second from a cache cluster. Every miss goes to the database." }, { "id": "ring", "label": "Hash ring", "kind": "gateway", "tools": "Built into Memcached and Redis clients, Cassandra, DynamoDB, Envoy's ring hash", "x": 340, "y": 260, "note": "Hashes keys and servers onto the same circle (0 to 2³² − 1). A key belongs to the first server clockwise from it." }, { "id": "a", "label": "Cache A", "kind": "cache", "tools": "Memcached or Redis node", "x": 650, "y": 50, "note": "Owns the arc of the ring just before its position." }, { "id": "b", "label": "Cache B", "kind": "cache", "tools": "Memcached or Redis node", "x": 860, "y": 200, "note": "Owns its own arc." }, { "id": "c", "label": "Cache C", "kind": "cache", "tools": "Memcached or Redis node", "x": 860, "y": 380, "note": "Owns its own arc." }, { "id": "d", "label": "Cache D (new)", "kind": "cache", "tools": "Memcached or Redis node", "x": 650, "y": 480, "note": "Added on a busy evening. With consistent hashing it only takes over part of one neighbour's arc." }], "chapters": 1 }, "containers": { "id": "containers", "title": "Containers and Docker", "stage": "cloud", "focus": "Packaging an app with everything it needs, and packing many onto a machine", "lab": "pack", "icon": "service", "summary": "A **container** packages an app with its runtime and libraries into an **image** that runs the same on a laptop, in CI and in production. Unlike a virtual machine, a container shares the host's operating system kernel, so it starts in about a second and many fit on one machine. Docker made the workflow popular: a Dockerfile describes the image, a **registry** stores it, and any machine can pull and run it. Once you have many containers on many machines, something must decide where each runs and restart it when it dies: an **orchestrator**.", "analogy": "Shipping containers. Before them, every cargo was loaded differently and ships waited days in port. A standard box with everything inside can go on any ship, train or truck without being repacked, and a ship can stack hundreds. The box doesn't care what's inside; the crane doesn't care either.", "edge": [["dev", "ci"], ["ci", "reg"], ["reg", "h1"], ["reg", "h2"], ["lb", "h1"], ["lb", "h2"]], "node": [{ "id": "dev", "label": "Developer laptop", "kind": "client", "tools": "Docker Desktop, Podman", "x": 90, "y": 120, "note": "Builds and runs the same image locally that production will run." }, { "id": "ci", "label": "CI pipeline", "kind": "worker", "tools": "GitHub Actions, GitLab CI, Jenkins", "x": 300, "y": 120, "note": "Builds the image from the Dockerfile on every merge, runs the tests inside it, tags it with the commit." }, { "id": "reg", "label": "Image registry", "kind": "store", "tools": "Amazon ECR, Docker Hub, GitHub Container Registry, Google Artifact Registry", "x": 520, "y": 120, "note": "Stores versioned images. Machines pull from here." }, { "id": "lb", "label": "Load balancer", "kind": "lb", "tools": "AWS ALB, NGINX", "x": 300, "y": 380, "note": "Sends traffic to whichever containers are running the service." }, { "id": "h1", "label": "Machine 1 (12 containers)", "kind": "service", "tools": "A VM running containerd or Docker", "x": 620, "y": 330, "note": "One operating system, many isolated containers sharing its kernel." }, { "id": "h2", "label": "Machine 2 (12 containers)", "kind": "service", "tools": "A VM running containerd or Docker", "x": 820, "y": 430, "note": "Another host. Any image can run on either." }], "chapters": 1 }, "cost": { "id": "cost", "title": "Infrastructure cost optimisation", "stage": "cloud", "focus": "Where the cloud bill goes, and the changes that cut it", "lab": "bill", "icon": "store", "summary": "Cloud bills grow quietly: servers sized for a launch that never came, machines running at 10% CPU, data transfer nobody measured, old files in the most expensive storage class. Cost is a design property like latency. The usual order: **measure** (tag resources, see cost per service), **remove waste** (idle and oversized resources), **rightsize**, then **commit** (savings plans, reserved capacity) on what's left, use **spot** for interruptible work, and fix architecture that's expensive by design, such as chatty cross-zone traffic or serving files from servers instead of a CDN.", "analogy": "A household budget. First find out where the money goes. Then cancel the gym membership nobody uses, move to a smaller flat if the big one is half empty, and only then sign the two-year phone contract for the discount: committing before trimming just locks in the waste.", "edge": [["users", "cdn"], ["users", "lb"], ["lb", "app"], ["app", "db"], ["app", "s3"], ["cdn", "s3"], ["batch", "s3"]], "node": [{ "id": "users", "label": "Users", "kind": "client", "tools": "Browsers, apps", "x": 90, "y": 270, "note": "Downloading pages and files: data transfer out is billed." }, { "id": "cdn", "label": "CDN", "kind": "cdn", "tools": "CloudFront, Cloudflare, Fastly", "x": 300, "y": 100, "optional": true, "note": "Serves static files from the edge; often cheaper per GB than serving from origin, and offloads servers." }, { "id": "lb", "label": "Load balancer", "kind": "lb", "tools": "AWS ALB", "x": 300, "y": 370, "note": "Billed per hour and per unit of traffic processed." }, { "id": "app", "label": "App servers (avg 15% CPU)", "kind": "service", "tools": "EC2, ECS, Kubernetes nodes", "x": 530, "y": 370, "note": "The biggest line on most bills. Often oversized." }, { "id": "db", "label": "Managed database", "kind": "db", "tools": "RDS, Aurora, Cloud SQL", "x": 780, "y": 370, "note": "Priced by instance size, storage and I/O; replicas each cost a full instance." }, { "id": "s3", "label": "Object storage", "kind": "store", "tools": "Amazon S3, Google Cloud Storage", "x": 640, "y": 130, "note": "Priced per GB-month by storage class, plus requests and transfer." }, { "id": "batch", "label": "Nightly batch jobs", "kind": "worker", "tools": "EC2 Spot, Kubernetes jobs, AWS Batch", "x": 860, "y": 200, "note": "Interruptible work that can retry: a good fit for spot capacity." }], "chapters": 1 }, "cqrs": { "id": "cqrs", "title": "CQRS: separate reads from writes", "stage": "apparch", "focus": "Read models shaped for queries, kept up to date from writes", "lab": "cqrs", "icon": "db", "summary": "Most systems read far more than they write, and the shape that is good for writing (normalised tables, one fact in one place) is often bad for reading (a page that joins five tables). **CQRS**, command query responsibility segregation, uses one model for writes and one or more **read models** shaped for each query. A read model can live in the same database, updated in the same transaction, or in a separate store fed by events, which scales further but is **eventually consistent**.", "analogy": "A restaurant kitchen keeps its stock records by ingredient, which is right for ordering supplies. But waiters don't read stock sheets: they read a menu, written for diners, updated whenever the kitchen changes something. Two views of the same facts, each shaped for the people using it.", "edge": [["client", "api"], ["api", "db"], ["api", "view"], ["db", "relay"], ["relay", "store"], ["api", "store"]], "node": [{ "id": "client", "label": "Shoppers", "kind": "client", "tools": "Browser, mobile app", "x": 90, "y": 270, "note": "Mostly read product pages; occasionally place orders or leave reviews." }, { "id": "api", "label": "Product service", "kind": "service", "tools": "Any API server", "x": 300, "y": 270, "note": "Handles commands (writes) and queries (reads). With CQRS, the two go to different models." }, { "id": "db", "label": "Write model (normalised)", "kind": "db", "tools": "PostgreSQL, MySQL", "x": 560, "y": 130, "note": "Products, prices, stock and reviews in separate tables: each fact stored once, with constraints. Right for writes." }, { "id": "view", "label": "Read model table", "kind": "db", "tools": "A denormalised table or materialised view in the same database", "x": 560, "y": 290, "note": "One row per product page, already joined. Updated in the same transaction as the write, so never stale." }, { "id": "relay", "label": "Event relay", "kind": "stream", "tools": "Outbox relay, Debezium, Kafka", "x": 790, "y": 130, "note": "Publishes each committed change as an event." }, { "id": "store", "label": "Separate read store", "kind": "search", "tools": "Elasticsearch, OpenSearch, Redis, a document database", "x": 790, "y": 410, "optional": true, "note": "A store built for one kind of query (search, a feed, a page cache), fed by events. Scales on its own; lags writes slightly." }], "chapters": 1 }, "databases": { "id": "databases", "title": "SQL and NoSQL", "stage": "data", "focus": "Tables, documents and key-value: how to choose", "lab": "dbpick", "icon": "db", "summary": "There is no best database, only a best fit for each kind of data and question. Relational (SQL) databases keep data in tables with strict rules and can change several rows all-or-nothing. NoSQL is a family of others, each built to be very good at one shape of data: key-value, document, wide-column, graph and time-series. Big systems often use several, one per job.", "analogy": "Storage at home. A filing cabinet with labelled folders (relational) is perfect for tax papers that must all match. A key hook by the door (key-value) is the fastest place to grab one thing you know the name of. A box per hobby (document) keeps odd-shaped things together. A pinboard with strings (graph) shows who knows whom. You use all of them, each for what it is good at.", "edge": [["client", "app"], ["app", "sql"], ["app", "kv"], ["app", "doc"], ["app", "wide"]], "node": [{ "id": "client", "label": "Shop app", "kind": "client", "tools": "Web and mobile apps", "x": 90, "y": 260, "note": "Users log in, browse products, pay and chat with sellers. Each of these has very different data." }, { "id": "app", "label": "App servers", "kind": "service", "tools": "Any backend language with a driver for each database", "x": 330, "y": 260, "note": "Our code decides which store each piece of data belongs in. It talks to each one in that store's own way." }, { "id": "sql", "label": "PostgreSQL", "kind": "db", "tools": "PostgreSQL, MySQL, Amazon Aurora, Google Spanner", "x": 640, "y": 60, "note": "**Relational.** Tables with a fixed schema, joins, and transactions: several changes happen all together or not at all. Home of orders, payments and accounts." }, { "id": "kv", "label": "Key-value store", "kind": "cache", "tools": "Redis, Amazon DynamoDB, etcd", "x": 860, "y": 200, "note": "**Key-value.** Put and get a value by its key, in about 1 ms, at huge scale. No joins, no queries by other fields. Home of sessions, carts and counters." }, { "id": "doc", "label": "Document store", "kind": "db", "tools": "MongoDB, Amazon DocumentDB, Firestore, Couchbase", "x": 860, "y": 340, "note": "**Document.** Each record is a JSON document, and two documents can have different fields. Home of product catalogs and user profiles." }, { "id": "wide", "label": "Wide-column store", "kind": "db", "tools": "Apache Cassandra, ScyllaDB, Google Bigtable, HBase", "x": 640, "y": 460, "note": "**Wide-column.** Rows grouped by a partition key and sorted inside it, spread over many machines. Takes millions of writes a second. Home of messages, feeds and event logs." }], "chapters": 1 }, "delivery-guarantees": { "id": "delivery-guarantees", "title": "Delivery guarantees, duplicates and ordering", "stage": "async", "focus": "At most once, at least once, effectively once, and out-of-order events", "lab": "delivery", "icon": "queue", "summary": "When messages cross a network, a sender cannot always tell whether a message arrived or was processed. Systems choose what can go wrong: **at most once** (never twice, sometimes never), **at least once** (never lost, sometimes twice), or **effectively once**: at-least-once delivery plus a consumer that recognises repeats, so each effect happens once. Separately, events can arrive **out of order**: the fixes are partitioning by key and checking versions.", "analogy": "Paying a bill by post. Post it once and hope (at most once): sometimes it is lost and you pay a late fee. Post it, and post it again if no receipt comes (at least once): sometimes the company gets two cheques. Write the invoice number on the cheque, and the company cashes only the first one it sees (effectively once). And if you send a change of address and then a payment, they had better process them in that order.", "edge": [["prod", "log"], ["log", "c1"], ["log", "c2"], ["c1", "db"], ["c2", "db"]], "node": [{ "id": "prod", "label": "Orders service", "kind": "service", "tools": "Any producer, publishing through an outbox", "x": 110, "y": 260, "note": "Publishes order events: created, paid, shipped. Several events for the same order follow each other quickly." }, { "id": "log", "label": "Event log", "kind": "stream", "tools": "Kafka, Amazon Kinesis, Redpanda, Pulsar; queues such as SQS and RabbitMQ behave similarly per message", "x": 360, "y": 260, "note": "Keeps events in partitions. Within a partition, order is preserved; across partitions, there is no order." }, { "id": "c1", "label": "Consumer 1", "kind": "worker", "tools": "A Kafka consumer group member, an SQS worker", "x": 620, "y": 120, "note": "Reads events, applies them to the database, then acknowledges (commits its offset)." }, { "id": "c2", "label": "Consumer 2", "kind": "worker", "tools": "A Kafka consumer group member, an SQS worker", "x": 620, "y": 400, "note": "Another consumer in the same group, reading other partitions in parallel." }, { "id": "db", "label": "Order status database", "kind": "db", "tools": "PostgreSQL, DynamoDB", "x": 860, "y": 260, "note": "Where the consumers write the effect of each event: the order's latest status. It also stores processed event IDs and versions." }], "chapters": 1 }, "deployments": { "id": "deployments", "title": "Rolling, blue-green and canary deployments", "stage": "cloud", "focus": "Shipping new versions without downtime, and limiting the damage of a bad one", "lab": "deploy", "icon": "service", "summary": "Most outages are caused by changes. A deployment strategy decides how a new version replaces the old one. **All at once** is simple and causes downtime. **Rolling** replaces servers in batches, with no downtime. **Blue-green** runs a full second copy and switches traffic in one step, so rolling back is one step too. **Canary** sends a small share of traffic to the new version first and widens only if its metrics look healthy, so a bad release hurts few users. Database changes need their own care: **expand, then contract**.", "analogy": "Changing a restaurant's menu. Closing for a day to reprint everything is all at once. Swapping one table's menus at a time is rolling. Setting up a second dining room with the new menu and walking guests across is blue-green. Offering the new dish to a few tables first and watching their faces is a canary.", "edge": [["users", "lb"], ["lb", "blue"], ["lb", "green"], ["blue", "db"], ["green", "db"], ["ci", "green"], ["mon", "lb"], ["ci", "mon"]], "node": [{ "id": "users", "label": "Users", "kind": "client", "tools": "Browsers, apps", "x": 90, "y": 270, "note": "10,000 requests a minute in this example." }, { "id": "lb", "label": "Load balancer / router", "kind": "lb", "tools": "AWS ALB weighted target groups, Envoy, Istio, Argo Rollouts", "x": 300, "y": 270, "note": "Decides how much traffic goes to each version." }, { "id": "blue", "label": "Blue: version 1.4 (current)", "kind": "service", "tools": "A server group or Kubernetes Deployment", "x": 540, "y": 130, "note": "The version users run today." }, { "id": "green", "label": "Green: version 1.5 (new)", "kind": "service", "tools": "A second server group or Deployment", "x": 540, "y": 410, "note": "The new version, started alongside." }, { "id": "db", "label": "Database", "kind": "db", "tools": "PostgreSQL, MySQL", "x": 790, "y": 270, "note": "Shared by both versions during the deploy, so its schema must work for both." }, { "id": "ci", "label": "CI/CD pipeline", "kind": "worker", "tools": "GitHub Actions, Argo CD, Spinnaker, AWS CodeDeploy", "x": 300, "y": 470, "note": "Runs the rollout steps and stops or rolls back automatically on bad metrics." }, { "id": "mon", "label": "Metrics and alarms", "kind": "service", "tools": "CloudWatch alarms, Prometheus, Datadog", "x": 300, "y": 70, "note": "Compares the new version's error rate and latency with the old one's." }], "chapters": 1 }, "disaster-recovery": { "id": "disaster-recovery", "title": "Disaster recovery: backups, RPO and RTO", "stage": "reliable", "focus": "How much data you can lose, how long you can be down, and proving it", "lab": "dr", "icon": "db", "summary": "Disasters are rarer than outages but much worse: a region goes dark, a bad script deletes a table, ransomware encrypts the disks. Two numbers frame the plan: **RPO**, how much recent data you can afford to lose, and **RTO**, how long you can afford to be down. Strategies range from **backup and restore** (cheap, hours to recover) through **pilot light** and **warm standby** to **active-active** in two regions (expensive, a minute). Replicas are not backups, and a backup you have never restored is a hope, not a plan.", "analogy": "Fire safety for a shop. Photocopies of the accounts in a safe at home (backups) mean you lose at most a day's records but take a week to reopen. A second, smaller shop across town with stock already on the shelves (warm standby) reopens tomorrow. Running two full shops (active-active) means customers barely notice, at twice the rent. And a fire drill is the only way to know the plan works.", "edge": [["users", "dns"], ["dns", "appA"], ["dns", "appB"], ["appA", "dbA"], ["appB", "dbB"], ["dbA", "dbB"], ["dbA", "backup"], ["backup", "dbB"], ["appA", "dbB"]], "node": [{ "id": "users", "label": "Users", "kind": "client", "tools": "Browsers, mobile apps", "x": 90, "y": 260, "note": "Reach the service by name; DNS decides which region answers." }, { "id": "dns", "label": "DNS with health checks", "kind": "dns", "tools": "Route 53 failover records, Cloudflare load balancing, Azure Traffic Manager", "x": 270, "y": 260, "note": "Points users at the healthy region. Changing where it points is part of the RTO." }, { "id": "appA", "label": "Region A: app servers", "kind": "service", "tools": "EC2, ECS, Kubernetes", "x": 480, "y": 110, "note": "The primary region, serving all traffic." }, { "id": "dbA", "label": "Region A: database", "kind": "db", "tools": "PostgreSQL, Aurora, MySQL", "x": 720, "y": 110, "note": "The primary database. Ships its changes to region B and its backups to object storage." }, { "id": "appB", "label": "Region B: app servers", "kind": "service", "tools": "EC2, ECS, Kubernetes", "x": 480, "y": 410, "optional": true, "note": "Off (pilot light), small (warm standby) or full size (active-active), depending on the strategy." }, { "id": "dbB", "label": "Region B: database", "kind": "db", "tools": "A cross-region replica, Aurora Global Database, a restored copy", "x": 720, "y": 410, "note": "A replica kept seconds behind, or a database restored from backup when needed." }, { "id": "backup", "label": "Backups (another region and account)", "kind": "store", "tools": "S3 with versioning and Object Lock, AWS Backup, pgBackRest, WAL-G", "x": 880, "y": 260, "note": "Snapshots plus continuous logs, stored somewhere a mistake or an attacker in the main account can't delete." }], "chapters": 1 }, "distributed-locks": { "id": "distributed-locks", "title": "Distributed locks and leader election", "stage": "distributed", "focus": "One writer at a time: leases, fencing tokens, leaders", "icon": "db", "lab": "lease", "summary": "Sometimes only one machine may do a thing at a time: sell the last seat, run tonight's billing job, process one user's queue. A distributed lock is a record in a strongly consistent store that says who holds it and until when. Because machines pause and crash, every lock is a lease that runs out, and the thing being protected checks a fencing token so a holder who woke up too late cannot do damage.", "analogy": "A key to the one meeting room, signed out at reception for an hour at a time. If you fall asleep inside, reception gives the key to the next person when your hour is up. Each sign-out gets a higher number, and the room's door only opens for the highest number it has seen, so the sleeper's old key no longer works.", "edge": [["buyers", "a"], ["buyers", "b"], ["a", "lock"], ["b", "lock"], ["a", "seats"], ["b", "seats"]], "node": [{ "id": "buyers", "label": "Ticket buyers", "kind": "client", "tools": "Browsers and apps", "x": 90, "y": 260, "note": "Two people press **Buy** on the last seat, **row F, seat 12**, within the same 50 ms." }, { "id": "a", "label": "Booking server A", "kind": "service", "tools": "Our service in Java or Go", "x": 340, "y": 130, "note": "Handles one buyer's request. Like every program, it can **pause**: a long garbage collection, a slow disk, a frozen virtual machine." }, { "id": "b", "label": "Booking server B", "kind": "service", "tools": "Our service in Java or Go", "x": 340, "y": 400, "note": "Handles the other buyer's request at the same moment." }, { "id": "lock", "label": "Lock service", "kind": "db", "tools": "etcd, Apache ZooKeeper, Consul; Redis for best-effort locks", "x": 620, "y": 260, "note": "Three or five machines that agree on every change with **Raft**. A lock is a key with a **lease**: it disappears if the holder stops renewing it." }, { "id": "seats", "label": "Seat database", "kind": "db", "tools": "PostgreSQL", "x": 880, "y": 260, "note": "Stores who owns each seat. With fencing it also remembers the **highest token** it has accepted for each seat." }], "chapters": 1 }, "distributed-transactions": { "id": "distributed-transactions", "title": "Distributed transactions and two-phase commit", "stage": "distributed", "focus": "All or nothing across databases, and why 2PC blocks", "lab": "twopc", "icon": "db", "summary": "Inside one database, a transaction makes several changes all-or-nothing. When the changes live in **different** databases or services, no single database can promise that. **Two-phase commit (2PC)** adds a coordinator: in phase one every participant **prepares** (makes the change durable but undecided, holding its locks) and votes; in phase two the coordinator tells all to **commit**, or all to abort. It gives atomicity, at the price of extra round trips, locks held across the network, and **blocking** if the coordinator fails at the wrong moment.", "analogy": 'A wedding. The officiant asks each partner "do you?" (prepare). Each says "I do" and from that moment cannot walk away alone. Only when both have said yes does the officiant declare them married (commit). If the officiant faints after both said "I do" but before the declaration, the couple stand there, promised but not married, until someone can find out what was decided.', "edge": [["client", "coord"], ["coord", "accA"], ["coord", "accB"], ["coord", "log"], ["other", "accA"]], "node": [{ "id": "client", "label": "Transfer request", "kind": "client", "tools": "A banking app, an internal transfer job", "x": 90, "y": 260, "note": "Wants 100 dollars moved from an account in one database to an account in another: both changes or neither." }, { "id": "coord", "label": "Coordinator", "kind": "service", "tools": "A transaction manager: XA in Java (Narayana, Atomikos), PostgreSQL PREPARE TRANSACTION, MySQL XA", "x": 320, "y": 260, "note": "Runs the protocol: sends prepare, collects votes, decides, records the decision in its log, and tells everyone." }, { "id": "log", "label": "Decision log", "kind": "store", "tools": "The coordinator's own durable log on disk", "x": 320, "y": 450, "note": 'Where the coordinator writes "commit" or "abort" before telling anyone, so it can finish the job after a crash.' }, { "id": "accA", "label": "Accounts DB (A)", "kind": "db", "tools": "PostgreSQL, MySQL, Oracle with XA support", "x": 600, "y": 110, "note": "Holds Asha's account. When prepared it has written the change durably but not made it visible, and it keeps the row locked." }, { "id": "accB", "label": "Accounts DB (B)", "kind": "db", "tools": "PostgreSQL, MySQL, Oracle with XA support", "x": 600, "y": 410, "note": "Holds Ben's account, in another database, possibly run by another team." }, { "id": "other", "label": "Other transactions", "kind": "service", "tools": "Anything else touching Asha's account: card payments, interest, statements", "x": 850, "y": 110, "note": "Want to read or change the same rows. While a participant is prepared, they wait for its locks." }], "chapters": 1 }, "dns": { "id": "dns", "title": "DNS", "stage": "foundations", "focus": "Turning a name into an address, and caching it", "lab": "dns", "icon": "dns", "summary": "People remember names; networks route by numbers. DNS is the worldwide, many-layered address book that turns `shop.example.com` into `203.0.113.10`, and it is fast because nearly every answer is remembered for a while.", "analogy": "Finding a friend's flat in a city you do not know. You ask the help desk at the station (the resolver). They do not know every street, so they ask the country office, which points to the city office, which points to the building manager, who finally gives the flat number. The help desk writes it on a sticky note, so the next person who asks gets the answer at once.", "edge": [["client", "resolver"], ["resolver", "root"], ["resolver", "tld"], ["resolver", "auth"], ["client", "old"], ["client", "new"]], "node": [{ "id": "client", "label": "Your laptop", "kind": "client", "tools": "Browser and operating system DNS cache", "x": 90, "y": 250, "note": "Wants to visit `shop.example.com`. It keeps its own short-lived cache of answers, then asks the resolver it was given by the network." }, { "id": "resolver", "label": "Resolver", "kind": "dns", "tools": "Your internet provider's resolver, Cloudflare 1.1.1.1, Google 8.8.8.8, Quad9", "x": 330, "y": 250, "note": "A **recursive resolver** does the legwork: it asks the root, then the top-level domain, then the domain's own servers, and caches every answer for its **TTL**. Thousands of users share one resolver, so popular names are almost always already cached." }, { "id": "root", "label": "Root server", "kind": "dns", "tools": "13 named root servers (a.root-servers.net to m.root-servers.net), copied to over 1,500 places by anycast", "x": 580, "y": 70, "note": "The top of the tree. It does not know any website, only who is in charge of each ending such as `.com`, `.org` or `.uk`." }, { "id": "tld", "label": ".com server", "kind": "dns", "tools": "Run by the registry for each ending (Verisign runs .com)", "x": 830, "y": 190, "note": "The top-level domain server. It does not know `shop.example.com` either, but it knows which name servers are in charge of `example.com`." }, { "id": "auth", "label": "example.com DNS", "kind": "dns", "tools": "Amazon Route 53, Cloudflare DNS, Google Cloud DNS, NS1", "x": 830, "y": 400, "note": "The **authoritative** name server for our domain. We edit its records ourselves; it gives the final answer, with the TTL we chose." }, { "id": "old", "label": "Old server", "kind": "service", "tools": "The server the name used to point to", "x": 330, "y": 460, "note": "Where `shop.example.com` pointed before we moved. Anyone with the old answer still cached keeps coming here until their TTL runs out." }, { "id": "new", "label": "New server", "kind": "service", "tools": "The server the name points to now", "x": 580, "y": 460, "note": "Where `shop.example.com` points after the change. Traffic moves here gradually, as cached answers expire around the world." }], "chapters": 1 }, "event-sourcing": { "id": "event-sourcing", "title": "Event sourcing", "stage": "apparch", "focus": "Storing every change as an event, and rebuilding state from history", "lab": "events", "icon": "stream", "summary": 'Most databases store the **current state**: the balance is £70. Event sourcing stores the **events** that led there: opened, deposited £100, withdrew £30. Current state is computed by replaying them. You get a full audit history, the ability to answer "what was true on 3 March?", and new read models built by replaying history. The costs: replays get slower as history grows (so you keep **snapshots**), events can never be changed, only added to, and their format must be versioned forever.', "analogy": "A bank statement versus a balance. The balance tells you where you are; the statement tells you how you got there, and you can always add it up again. If you lost the balance, the statement rebuilds it. But adding up ten years of statements every time you check your balance is slow, so the bank also prints a running total at the end of each month.", "edge": [["client", "api"], ["api", "es"], ["es", "api"], ["es", "proj"], ["proj", "rm"], ["client", "rm"], ["api", "snap"]], "node": [{ "id": "client", "label": "Customer", "kind": "client", "tools": "Mobile app, web", "x": 90, "y": 270, "note": "Deposits, withdraws and checks the balance." }, { "id": "api", "label": "Account service", "kind": "service", "tools": "Any application server; Axon, EventStoreDB clients, Marten", "x": 310, "y": 270, "note": "To handle a command, loads the account by replaying its events, checks the rules, then appends new events." }, { "id": "es", "label": "Event store", "kind": "db", "tools": "EventStoreDB, PostgreSQL append-only table, DynamoDB, Kafka (as a log, with care)", "x": 560, "y": 170, "note": "An append-only log per account. Events are never updated or deleted. Appends use the expected version to stop two writers clashing." }, { "id": "snap", "label": "Snapshots", "kind": "db", "tools": "A table of (account, version, state)", "x": 560, "y": 420, "optional": true, "note": "The account's state as of event N, saved every so often, so loading replays only the events after it." }, { "id": "proj", "label": "Projector", "kind": "worker", "tools": "A consumer of the event stream", "x": 790, "y": 170, "note": "Reads new events and updates read models. A new projector can replay all history to build a new view." }, { "id": "rm", "label": "Read model", "kind": "db", "tools": "PostgreSQL, Redis, Elasticsearch", "x": 790, "y": 400, "note": "Current balances and statements, shaped for queries. Can be thrown away and rebuilt from events." }], "chapters": 1 }, "fault-tolerance": { "id": "fault-tolerance", "title": "Failover and circuit breakers", "stage": "reliable", "focus": "Timeouts, fallbacks and failing gracefully", "lab": "breaker", "icon": "service", "summary": "Every dependency will be slow or down at some point. The danger is not the failure itself but how it spreads: a slow service holds your threads, your callers wait on you, and soon everything is down. Timeouts cap the wait, fallbacks keep the page useful, circuit breakers stop calling something that is broken, and redundancy with failover replaces the broken part.", "analogy": "A restaurant whose dessert supplier has not delivered. A bad manager makes every table wait for dessert before bringing the bill, and the whole room grinds to a halt. A good one sets a limit (if it is not here in five minutes, carry on), offers ice cream from the freezer instead, and stops phoning the supplier every minute until they call back.", "edge": [["client", "web"], ["web", "recs"], ["web", "db"], ["recs", "recs2"]], "node": [{ "id": "client", "label": "Shoppers", "kind": "client", "tools": "Browsers", "x": 90, "y": 260, "note": "100 product page views a second." }, { "id": "web", "label": "Product pages", "kind": "service", "tools": "Web servers with 200 worker threads each pool; Resilience4j, Polly, Envoy for timeouts and breakers", "x": 340, "y": 260, "note": "Builds each product page: product details from the database, plus `you may also like` from the recommendations service." }, { "id": "db", "label": "Product DB", "kind": "db", "tools": "PostgreSQL", "x": 640, "y": 440, "note": "Essential: without it there is no page." }, { "id": "recs", "label": "Recommendations", "kind": "service", "tools": "An internal ML service", "x": 640, "y": 120, "note": "Nice to have. Normally 50 ms. Today it is having a bad day." }, { "id": "recs2", "label": "Recs (other zone)", "kind": "service", "tools": "A copy of the service in another availability zone", "x": 880, "y": 260, "note": "A standby copy. Health checks move traffic here if the main one fails." }], "chapters": 1 }, "geospatial": { "id": "geospatial", "title": "Geospatial indexes", "stage": "data", "focus": "Finding what is nearby with geohash cells", "icon": "cache", "lab": "geo", "summary": "Ride hailing, food delivery, dating apps and maps all ask one question thousands of times a second: what is near this point? A normal index sorts by one number, but a location is two. A geospatial index cuts the map into named cells, so 'near me' becomes 'in my cell or the cells around it', which is a quick lookup instead of measuring the distance to every row.", "analogy": "Finding a friend in a big city. You would not phone every person in the city and ask how far away they are. You say 'I am in the Midtown block, meet me there or one block over', and only look in those few blocks.", "edge": [["rider", "match"], ["drivers", "loc"], ["loc", "geo"], ["match", "geo"], ["match", "trips"]], "node": [{ "id": "rider", "label": "Rider's phone", "kind": "client", "tools": "iOS and Android apps", "x": 90, "y": 160, "note": "Asks for drivers near one point: latitude **40.7484**, longitude **-73.9857** (Midtown Manhattan)." }, { "id": "drivers", "label": "Driver phones", "kind": "client", "tools": "iOS and Android apps with GPS", "x": 90, "y": 400, "note": "**200,000** drivers online, each sending its position every **4 seconds**: about **50,000** updates a second." }, { "id": "match", "label": "Matching service", "kind": "service", "tools": "Our service in Go or Java", "x": 360, "y": 160, "note": "Finds drivers near the rider, ranks them by distance and offers the trip to the best one." }, { "id": "loc", "label": "Location service", "kind": "service", "tools": "Our service, often behind a WebSocket gateway", "x": 360, "y": 400, "note": "Takes every position update and writes it to the geo index. It does no searching." }, { "id": "geo", "label": "Geo index", "kind": "cache", "tools": "Redis GEOADD / GEOSEARCH, PostGIS, Elasticsearch geo_point, H3", "x": 630, "y": 280, "note": "Keeps each driver under the **cell** that contains them. Finding drivers near a point reads a few cells, in about **1 ms**." }, { "id": "trips", "label": "Trips database", "kind": "db", "tools": "PostgreSQL, Amazon Aurora", "x": 870, "y": 160, "note": "Stores trips and payments. It is the source of truth for money, not for where drivers are right now." }], "chapters": 1 }, "handshakes": { "id": "handshakes", "title": "Handshakes and connection management", "stage": "lifecycle", "focus": "TCP, TLS, resumption, QUIC, WebSockets and mTLS: what each connection costs and how to reuse it", "lab": "handshake", "icon": "lb", "summary": "Before a server can do any work, the two sides must **set up a connection**: TCP agrees to talk, TLS agrees secret keys and proves who the server is, and sometimes the connection is **upgraded** to a WebSocket or both sides prove who they are with **mutual TLS**. Each setup message costs a **round trip**, and far from the servers a round trip can cost more than the work itself. Good designs set connections up as rarely as possible: they resume sessions, keep connections alive, pool them behind the load balancer, and end TLS close to users.", "analogy": "Calling a bank. The first time, you wait for an answer (TCP), then you prove who you are and they prove they are really the bank (TLS) before you can ask anything. If you call back soon, they remember you and skip most of the checks (resumption). If you just stay on the line, you can ask the next question at once (keep-alive). And bank branches keep a few phone lines to head office open all day, so no one waits for a dial tone (pooling).", "edge": [["client", "edge"], ["edge", "lb"], ["client", "lb"], ["wifi", "lb"], ["lb", "ca"], ["lb", "app"], ["app", "pay"], ["app", "pool"], ["pool", "db"]], "node": [{ "id": "client", "label": "Phone", "kind": "client", "tools": "Any browser or app; the operating system runs TCP, the browser or app library runs TLS and QUIC", "x": 90, "y": 250, "note": "Asha's phone in a city far from the servers: one **round trip** there and back takes about 100 ms. Every handshake message has to cross that distance." }, { "id": "wifi", "label": "Attacker on café Wi-Fi", "kind": "ext", "tools": "Anyone on the same network: a packet capture tool is enough to copy encrypted packets", "x": 130, "y": 440, "note": "Cannot read encrypted traffic, but can **copy** packets and send them again. That is enough to cause harm if the server accepts replayed early data." }, { "id": "edge", "label": "CDN edge (near users)", "kind": "cdn", "tools": "Cloudflare, Amazon CloudFront, Akamai, Fastly", "x": 330, "y": 90, "note": "A server about 10 ms from the phone. When TLS ends here, the expensive handshakes happen over a short distance, and the edge sends requests on to the origin over connections it keeps open." }, { "id": "lb", "label": "Load balancer (TLS)", "kind": "lb", "tools": "AWS Application Load Balancer, NGINX, Envoy, HAProxy", "x": 420, "y": 280, "note": "Ends TLS at the origin: it holds the certificate and private key, staples the OCSP answer, keeps idle connections to clients and a pool of connections to the app servers, and passes WebSocket upgrades through." }, { "id": "ca", "label": "Certificate authority", "kind": "ext", "tools": "Let's Encrypt, DigiCert, AWS Certificate Manager; inside: a private CA such as AWS Private CA or Vault", "x": 560, "y": 450, "note": "Signed the server's certificate, so browsers that trust this authority trust the certificate. It also answers **OCSP** questions (is this certificate revoked?), which the load balancer asks ahead of time and staples to its handshake." }, { "id": "app", "label": "App server", "kind": "service", "tools": "Node.js, Java Spring Boot, Go, Python, behind the load balancer", "x": 640, "y": 250, "note": "Builds the checkout page (about 40 ms of work). It keeps connections open to the payments service and borrows database connections from the pooler." }, { "id": "pay", "label": "Payments service", "kind": "service", "tools": "An internal service; mutual TLS through a service mesh such as Istio or Linkerd, or SPIFFE identities", "x": 850, "y": 110, "note": "Charges cards. It accepts only callers that present a valid certificate from the company's internal CA: **mutual TLS**." }, { "id": "pool", "label": "Connection pooler", "kind": "lb", "tools": "PgBouncer, Amazon RDS Proxy, HikariCP inside the app", "x": 700, "y": 430, "note": "Keeps a small set of database connections open and lends them out, so no request pays for a new database connection." }, { "id": "db", "label": "Database", "kind": "db", "tools": "PostgreSQL, MySQL", "x": 890, "y": 400, "note": "Each new connection costs handshakes, a login and (in PostgreSQL) a new server process, which is why it is reached through the pooler." }], "chapters": 1 }, "http-apis": { "id": "http-apis", "title": "HTTP and APIs", "stage": "lifecycle", "focus": "Methods, status codes, REST and what a good API looks like", "lab": "http", "icon": "gateway", "summary": "An API is the menu a service offers to other programs. On the web it is almost always HTTP: a method that says what you want to do, a path that says to what, a few headers, and maybe a body. The reply carries a status code that says how it went. Getting these right is what makes an API easy to use and safe to retry.", "analogy": "A post office counter. The form you fill in has a kind (send, collect, change address), the parcel number, your ID and maybe the parcel itself. The clerk always answers with a short stamp: done, created, not found, not allowed, try later. Anyone in the queue can read the stamp and know what happened without reading a letter.", "edge": [["client", "gw"], ["gw", "auth"], ["gw", "svc"], ["svc", "db"]], "node": [{ "id": "client", "label": "Shop app", "kind": "client", "tools": "A mobile app, a web page using fetch(), curl, Postman", "x": 90, "y": 260, "note": "Any program that calls the API. It builds a request (method, path, headers, body) and reads the status code and body of the reply." }, { "id": "gw", "label": "API gateway", "kind": "gateway", "tools": "AWS API Gateway, Kong, NGINX, Envoy", "x": 330, "y": 260, "note": "The single front door for the API. It checks who is calling (with the auth service), applies rate limits, and routes each path to the right service." }, { "id": "auth", "label": "Auth service", "kind": "service", "tools": "Auth0, Amazon Cognito, Keycloak, your own JWT check", "x": 590, "y": 420, "note": "Checks the token in the `Authorization` header and says who the caller is. No valid token means **401**; a valid token without permission means **403**." }, { "id": "svc", "label": "Products service", "kind": "service", "tools": "Spring Boot, Express, FastAPI, Go net/http", "x": 590, "y": 110, "note": "Owns the products and orders. It turns each request into a database read or write and picks the right status code for the reply." }, { "id": "db", "label": "Database", "kind": "db", "tools": "PostgreSQL, MySQL", "x": 840, "y": 260, "note": "Stores products and orders. A primary key lookup finds one product in a few milliseconds." }], "chapters": 1 }, "http-versions": { "id": "http-versions", "title": "HTTP/1.1, HTTP/2 and HTTP/3", "stage": "lifecycle", "focus": "Many files over one connection, and why a lost packet matters", "lab": "httpver", "icon": "lb", "summary": "A page is not one request: it is the HTML plus dozens of scripts, styles and images. **HTTP/1.1** sends one request at a time per connection, so browsers open about six connections and queue the rest. **HTTP/2** sends them all at once over one connection, but on top of TCP, where a single lost packet stalls every file. **HTTP/3** keeps the many-at-once idea and moves to QUIC, so a loss stalls only the file it hit.", "analogy": "Six checkout lanes where each cashier serves one customer at a time (HTTP/1.1); one super-cashier who scans everyone's items interleaved, but stops completely if one item will not scan (HTTP/2); the same super-cashier who sets a problem item aside and keeps scanning everyone else's (HTTP/3).", "edge": [["browser", "cdn"], ["cdn", "origin"]], "node": [{ "id": "browser", "label": "Browser", "kind": "client", "tools": "Chrome, Firefox, Safari: all speak HTTP/1.1, HTTP/2 and HTTP/3", "x": 120, "y": 260, "note": "Needs 60 files for one page. Which HTTP version it uses is agreed with the server during the TLS handshake (ALPN), or advertised for HTTP/3." }, { "id": "cdn", "label": "CDN edge", "kind": "cdn", "tools": "Cloudflare, Amazon CloudFront, Fastly, Akamai", "x": 470, "y": 260, "note": "Speaks HTTP/2 and HTTP/3 to browsers, whatever the origin speaks. Most sites get HTTP/3 this way without changing their servers." }, { "id": "origin", "label": "Origin server", "kind": "service", "tools": "NGINX, Envoy, any app server", "x": 820, "y": 260, "note": "Our own server. Inside the data centre the link is short and clean, so HTTP/1.1 with keep-alive is often fine here." }], "chapters": 1 }, "idempotency": { "id": "idempotency", "title": "Retries and idempotency", "stage": "reliable", "focus": "Making a retried request safe to run twice", "lab": "idem", "icon": "service", "summary": "Networks lose messages, so clients retry. But when a request times out, the client cannot know whether it failed or whether only the reply was lost. Retrying is safe only if doing the request twice has the same effect as doing it once: that is idempotency. For actions like payments, an idempotency key lets the server spot a repeat and return the first result instead of acting again.", "analogy": "Posting a cheque by mail and hearing nothing. Did it get lost, or did the bank cash it and the receipt get lost? If you send another cheque, you might pay twice. If both cheques carry the same invoice number and the bank refuses to pay an invoice twice, you can safely send another.", "edge": [["client", "api"], ["api", "keys"], ["api", "psp"]], "node": [{ "id": "client", "label": "Shop app", "kind": "client", "tools": "Mobile app on a train with patchy signal", "x": 90, "y": 260, "note": "Sends `pay $40 for order 881`. Waits 5 seconds for a reply, then retries." }, { "id": "api", "label": "Payments API", "kind": "service", "tools": "Any backend", "x": 380, "y": 260, "note": "Charges cards through a payment provider. Stores the result of each request under its idempotency key." }, { "id": "keys", "label": "Idempotency store", "kind": "db", "tools": "A table in PostgreSQL with a unique key column, or Redis with a TTL", "x": 680, "y": 100, "note": "Rows like `key: ord-881 → status: done, response: 200 charged`. Kept for about 24 hours." }, { "id": "psp", "label": "Payment provider", "kind": "ext", "tools": "Stripe, Adyen, Braintree (they accept idempotency keys too)", "x": 760, "y": 400, "note": "Actually moves the money. About 300 to 800 ms per charge." }], "chapters": 1 }, "indexing": { "id": "indexing", "title": "Database indexes", "stage": "data", "focus": "Why one lookup in a billion rows is still fast", "lab": "index", "icon": "db", "summary": "Without help, a database finds a row by reading every row: fine for a thousand, hopeless for a billion. An index is a sorted copy of one or more columns with pointers back to the rows, kept as a shallow tree. Finding a row then takes three or four steps instead of a billion. The price is extra disk space and slower writes, because every index must be updated too.", "analogy": "The index at the back of a textbook. To find `photosynthesis` you could read all 600 pages, or turn to the index, find the word in its alphabetical list and jump to page 212. The index costs a few extra pages, and the author has to update it whenever a page changes.", "edge": [["client", "svc"], ["svc", "db"], ["db", "idx"]], "node": [{ "id": "client", "label": "Login page", "kind": "client", "tools": "A browser", "x": 90, "y": 260, "note": "A user types their email and password. The server must find their row among a billion." }, { "id": "svc", "label": "Auth service", "kind": "service", "tools": "Any backend", "x": 330, "y": 260, "note": "Runs `SELECT * FROM users WHERE email = ?`. Whether that takes 2 ms or 2 minutes depends on one index." }, { "id": "db", "label": "users table", "kind": "db", "tools": "PostgreSQL, MySQL", "x": 600, "y": 260, "note": "**1 billion rows**, about 200 GB on disk. Rows are stored in the order they were inserted, not by email." }, { "id": "idx", "label": "Index on email", "kind": "search", "tools": "A B-tree index: CREATE INDEX ON users (email)", "x": 860, "y": 260, "note": "Every email in sorted order, each pointing at its row, as a tree about **4 levels deep**. Around 40 GB." }], "chapters": 1 }, "inside-a-server": { "id": "inside-a-server", "title": "Inside a server: CPU, memory, disk, threads", "stage": "foundations", "focus": "Cores, RAM, disk, processes and threads, and how one machine serves many requests at once", "lab": "threads", "icon": "service", "summary": "A server is a computer: a few **CPU cores** that do the work, **memory** that is fast but forgets on restart, and **disk** that is slow but keeps data. Your program runs as a **process**; inside it, **threads** (or an **event loop**) let it work on many requests at once. Most requests spend far more time **waiting** for a database or another service than computing, and that decides how a server should be built.", "analogy": "A kitchen with four cooks (cores). Orders arrive faster than any one cook can finish them, but most of an order's time is waiting for the oven. If each cook stands by the oven until their dish is done (one thread per request, blocked), the kitchen jams with four orders. Give each cook a timer and let them start other dishes while the oven works (non-blocking I/O), and four cooks handle dozens of orders.", "edge": [["client", "proc"], ["proc", "cpu"], ["proc", "mem"], ["proc", "disk"], ["proc", "db"]], "node": [{ "id": "client", "label": "Requests", "kind": "client", "tools": "Browsers, apps, other services", "x": 90, "y": 260, "note": "Many requests arrive at the same moment. The server must work on them **concurrently**: several in progress at once." }, { "id": "proc", "label": "App process", "kind": "service", "tools": "A JVM (Spring Boot), a Python process (Gunicorn workers, Uvicorn), a Node.js process", "x": 360, "y": 260, "note": "Your running program. It has its own memory and one or more **threads**, each a separate line of execution the operating system schedules onto a core." }, { "id": "cpu", "label": "CPU: 4 cores", "kind": "worker", "tools": "Intel Xeon, AMD EPYC, AWS Graviton (Arm)", "x": 620, "y": 80, "note": "Each core runs one thread at a time, billions of simple steps a second. Four cores means at most four threads truly running at any instant; the rest wait their turn." }, { "id": "mem", "label": "RAM: 8 GB", "kind": "cache", "tools": "DRAM; the operating system's page cache lives here too", "x": 620, "y": 260, "note": "Working memory: about **100 ns** to read. Holds the program, each thread's stack and recently read files. Lost on restart." }, { "id": "disk", "label": "SSD", "kind": "store", "tools": "NVMe SSD, a network disk such as Amazon EBS", "x": 620, "y": 440, "note": "Keeps data across restarts. A random read takes about **0.1 ms** on a local SSD, about 1,000 times slower than memory." }, { "id": "db", "label": "Database", "kind": "db", "tools": "PostgreSQL, MySQL, Redis", "x": 850, "y": 260, "note": "Another server across the network. A query takes milliseconds, during which the calling thread has nothing to compute." }], "chapters": 1 }, "job-scheduling": { "id": "job-scheduling", "title": "Distributed job scheduling", "stage": "async", "focus": "Running scheduled work once, on time, across many machines", "lab": "sched", "icon": "worker", "summary": "Billing every hour, reports every night, reminders at 9 a.m.: scheduled jobs are everywhere. On one machine, cron does it. Across a fleet, two problems appear: a job must run **exactly once** per schedule even though several machines could run it, and it must still run when a machine is down. Distributed schedulers solve this with a **single decision per run**, from an elected scheduler, a lock or a lease, and by handing runs to **workers through a queue**, with retries and idempotent jobs.", "analogy": "An office where someone must lock up every evening. If it is always Sam's job, the office stays open the night Sam is off sick. If everyone does it, the alarm is set five times and someone gets locked in. The fix is a sign-out board: whoever signs it first tonight locks up, and if nobody has signed by seven, the manager is called.", "edge": [["sched", "lease"], ["sched2", "lease"], ["sched", "queue"], ["sched2", "queue"], ["queue", "w1"], ["queue", "w2"], ["w1", "db"], ["w2", "db"], ["sched", "db"], ["sched2", "db"]], "node": [{ "id": "sched", "label": "Scheduler A", "kind": "service", "tools": "Quartz (clustered), Kubernetes CronJob controller, Temporal schedules, Airflow scheduler, a home-made scheduler", "x": 130, "y": 150, "note": "Knows the schedule of every job. Only the instance holding the lease may enqueue runs." }, { "id": "sched2", "label": "Scheduler B (standby)", "kind": "service", "tools": "A second instance of the same scheduler", "x": 130, "y": 390, "note": "Waits. If Scheduler A stops renewing its lease, B takes the lease and carries on." }, { "id": "lease", "label": "Lease store", "kind": "db", "tools": "etcd, ZooKeeper, Consul, a database row with an expiry", "x": 380, "y": 270, "note": "Grants a time-limited lease to one scheduler. Built on consensus or a database lock, so two cannot hold it at once." }, { "id": "queue", "label": "Job queue", "kind": "queue", "tools": "SQS, RabbitMQ, Redis-backed queues, Kafka", "x": 560, "y": 150, "note": "Holds runs to be done. Workers pull them; failed runs return for retry." }, { "id": "w1", "label": "Worker 1", "kind": "worker", "tools": "Celery, Sidekiq, a Kubernetes Job pod", "x": 790, "y": 110, "note": "Runs jobs it pulls from the queue. Jobs must be idempotent: a crash mid-run means the job runs again." }, { "id": "w2", "label": "Worker 2", "kind": "worker", "tools": "Celery, Sidekiq, a Kubernetes Job pod", "x": 790, "y": 300, "note": "Another worker. More workers, more parallel runs." }, { "id": "db", "label": "Jobs database", "kind": "db", "tools": "PostgreSQL, MySQL", "x": 560, "y": 430, "note": "Records each run: scheduled time, status, attempts. A unique key on (job, scheduled time) stops a run being recorded twice." }], "chapters": 1 }, "kubernetes": { "id": "kubernetes", "title": "Kubernetes fundamentals", "stage": "cloud", "focus": "Declaring what should run, and letting controllers keep it that way", "lab": "kube", "icon": "service", "summary": 'Kubernetes runs containers across a cluster of machines (**nodes**). You declare what you want, such as "3 replicas of this image, each needing half a CPU", and **controllers** continually compare that with reality and fix the difference: scheduling **pods** onto nodes with room, replacing pods that die, rolling out new versions gradually. A **Service** gives a stable name and load balancing over the pods; **probes** tell Kubernetes when a pod is alive and ready for traffic.', "analogy": `A thermostat, not a to-do list. You don't tell it "turn on the heater for 20 minutes"; you set 21 degrees and it keeps checking and correcting. Kubernetes is a set of thermostats: replicas, placement, versions, each nudging the cluster towards what you declared.`, "edge": [["user", "svc"], ["svc", "n1"], ["svc", "n2"], ["svc", "n3"], ["cp", "n1"], ["cp", "n2"], ["cp", "n3"], ["dev", "cp"]], "node": [{ "id": "dev", "label": "Engineer / CI", "kind": "client", "tools": "kubectl, Helm, Argo CD", "x": 90, "y": 100, "note": "Applies the desired state: a Deployment with an image, replica count, resources and probes." }, { "id": "cp", "label": "Control plane", "kind": "service", "tools": "API server, etcd, scheduler, controller manager (EKS, GKE, AKS manage it for you)", "x": 330, "y": 100, "note": "Stores the desired state in etcd; the scheduler places pods; controllers keep counts right." }, { "id": "user", "label": "Users", "kind": "client", "tools": "Browsers, apps", "x": 90, "y": 380, "note": "Reach the app through an ingress or load balancer." }, { "id": "svc", "label": "Service (stable name)", "kind": "lb", "tools": "Kubernetes Service, Ingress, Gateway API", "x": 330, "y": 380, "note": "A stable address that load-balances over pods that are ready. Pods come and go; the Service stays." }, { "id": "n1", "label": "Node 1", "kind": "service", "tools": "A VM running kubelet and containerd", "x": 620, "y": 120, "note": "Runs pods the scheduler placed here; the kubelet reports their health." }, { "id": "n2", "label": "Node 2", "kind": "service", "tools": "A VM running kubelet and containerd", "x": 620, "y": 290, "note": "Another node, ideally in another zone." }, { "id": "n3", "label": "Node 3", "kind": "service", "tools": "A VM running kubelet and containerd", "x": 620, "y": 460, "note": "Another node." }], "chapters": 1 }, "latency": { "id": "latency", "title": "Latency and throughput", "stage": "capacity", "focus": "Queues, slow tails, distance and quick maths", "lab": "estimate", "icon": "service", "summary": "**Latency** is how long one request takes. **Throughput** is how many a system answers each second. See what pushes them apart: queues, distance, slow parts and slow disks. Then turn users into requests a second and tell whether a design will hold.", "analogy": "Planning a trip across town. You know a walk to the corner shop takes 2 minutes, a bus ride 20, and a flight to another country a whole day. You do not need exact times to know that a plan with three flights in it will not get you home for dinner.", "edge": [["client", "svc"], ["svc", "cache"], ["svc", "db"], ["svc", "store"], ["svc", "far"]], "node": [{ "id": "client", "label": "User in London", "kind": "client", "tools": "A phone or laptop", "x": 90, "y": 260, "note": "About 10 to 40 ms from a data centre in the same country or continent." }, { "id": "svc", "label": "App server", "kind": "service", "tools": "Any web server in a London data centre", "x": 340, "y": 260, "note": "Does the work for one request. Every call it makes adds to the user's wait, unless calls run at the same time." }, { "id": "cache", "label": "Redis", "kind": "cache", "tools": "Redis, Memcached", "x": 610, "y": 70, "note": "In-memory reads over the local network: about **0.5 to 1 ms**." }, { "id": "db", "label": "Database", "kind": "db", "tools": "PostgreSQL, MySQL", "x": 860, "y": 200, "note": "An indexed read: about **1 to 10 ms**. A full scan of a big table: seconds." }, { "id": "store", "label": "Object storage", "kind": "store", "tools": "Amazon S3, Google Cloud Storage", "x": 860, "y": 400, "note": "Reading a file: about **20 to 100 ms** to the first byte." }, { "id": "far", "label": "Service in Sydney", "kind": "ext", "tools": "Any server on another continent", "x": 610, "y": 460, "note": "A round trip from London to Sydney is about **250 to 300 ms**, set by the speed of light in fibre." }], "chapters": 4 }, "load-balancing": { "id": "load-balancing", "title": "Load balancing", "stage": "scale", "focus": "Spreading requests, health checks, layer 4 and 7, draining", "lab": "lb", "icon": "lb", "summary": "One server can only answer so many requests. Put several identical servers behind one address, and let a load balancer hand each request to one of them, skipping any that are broken. It is the first move in almost every design that has to grow.", "analogy": "The host at a busy restaurant. Guests do not choose a waiter; the host seats each party at whichever section is free, and if a waiter goes home sick, the host simply stops seating people there. Guests never notice.", "edge": [["client", "lb"], ["lb", "a"], ["lb", "b"], ["lb", "c"], ["a", "sess"], ["b", "sess"], ["c", "sess"]], "node": [{ "id": "client", "label": "Users", "kind": "client", "tools": "Browsers and mobile apps", "x": 90, "y": 260, "note": "Thousands of people sending requests. They all use one address: the load balancer's. They never know how many servers sit behind it." }, { "id": "lb", "label": "Load balancer", "kind": "lb", "tools": "AWS Application Load Balancer, Google Cloud Load Balancing, NGINX, HAProxy, Envoy", "x": 330, "y": 260, "note": "Receives every request and forwards it to one healthy server, using a rule such as **round robin** or **least connections**. It checks each server's health every few seconds." }, { "id": "a", "label": "Server A", "kind": "service", "tools": "Any web server: Node.js, Spring Boot, Django, Go", "x": 590, "y": 80, "note": "One of three identical copies of our app. It keeps no user data in its own memory, so any request can go to any copy." }, { "id": "b", "label": "Server B", "kind": "service", "tools": "Any web server: Node.js, Spring Boot, Django, Go", "x": 590, "y": 260, "note": "An identical copy. If it crashes, the load balancer notices within seconds and stops sending it work." }, { "id": "c", "label": "Server C", "kind": "service", "tools": "Any web server: Node.js, Spring Boot, Django, Go", "x": 590, "y": 440, "note": "An identical copy. Add more copies like this one when traffic grows." }, { "id": "sess", "label": "Session store", "kind": "cache", "tools": "Redis, Memcached, Amazon DynamoDB", "x": 850, "y": 260, "note": "Keeps who is logged in, shared by every server. Because the servers keep nothing of their own, they are **stateless**: any one of them can serve any user." }], "chapters": 2 }, "microservices": { "id": "microservices", "title": "Microservices and API gateways", "stage": "apparch", "focus": "Splitting a system into services, and the front door", "icon": "gateway", "summary": "A big app can be split into small services, each owning one job and its own data: catalog, orders, payments. Teams ship them separately and scale each one on its own. An API gateway is the one front door in front of them: it checks who you are, applies limits and routes each request to the right service. The price is that every call between services is now a network call that can be slow or fail.", "analogy": "A food court instead of one big restaurant. Each stall has its own cooks, its own fridge and its own menu, and can stay open late or hire more staff without asking the others. At the entrance there is one host desk that checks tickets and tells you which stall to go to. If the pizza stall runs out of dough, the noodle stall keeps serving.", "edge": [["client", "gw"], ["gw", "catalog"], ["gw", "orders"], ["gw", "pay"], ["catalog", "catdb"], ["orders", "odb"], ["orders", "pay"], ["orders", "catalog"], ["pay", "ext"]], "node": [{ "id": "client", "label": "Shoppers", "kind": "client", "tools": "Web and mobile apps", "x": 90, "y": 260, "note": "The apps only know **one** address: the gateway. They never see how many services sit behind it." }, { "id": "gw", "label": "API gateway", "kind": "gateway", "tools": "Kong, Amazon API Gateway, Envoy, NGINX", "x": 280, "y": 260, "note": "The front door. Checks the login token, applies rate limits, and routes `/products` to catalog, `/orders` to orders. Adds about **1 to 3 ms**." }, { "id": "catalog", "label": "Catalog service", "kind": "service", "tools": "Its own code, team and deploys", "x": 500, "y": 100, "note": "Owns products and prices. Most traffic is browsing, so it runs the most copies." }, { "id": "orders", "label": "Orders service", "kind": "service", "tools": "Its own code, team and deploys", "x": 500, "y": 260, "note": "Owns orders. Calls catalog for prices and payments to charge the card." }, { "id": "pay", "label": "Payments service", "kind": "service", "tools": "Its own code, team and deploys", "x": 500, "y": 420, "note": "Owns payments. Talks to the outside card provider, which can take **hundreds of ms**." }, { "id": "catdb", "label": "Catalog DB", "kind": "db", "tools": "PostgreSQL, or a document store", "x": 760, "y": 100, "note": "Only the catalog service may read or write it. Other services must ask catalog." }, { "id": "odb", "label": "Orders DB", "kind": "db", "tools": "PostgreSQL", "x": 760, "y": 260, "note": "Only the orders service owns it. **Database per service** keeps teams from breaking each other." }, { "id": "ext", "label": "Card provider", "kind": "ext", "tools": "Stripe, Adyen", "x": 760, "y": 420, "note": "Outside our control. Usually **200 to 400 ms**, sometimes much slower." }], "chapters": 1 }, "multi-region": { "id": "multi-region", "title": "Multi-region: active-passive and active-active", "stage": "cloud", "focus": "Serving users worldwide and surviving the loss of a whole region", "lab": "regions", "icon": "dns", "summary": "One region can't be close to everyone, and a whole region can fail. Going **multi-region** has two flavours. **Active-passive**: one region serves, another holds a replicated standby that takes over after a failover; it protects availability but doesn't make distant users faster. **Active-active**: several regions serve at once, so users are served nearby and a lost region just shifts traffic. The hard part is writes: either each record has a **home region** that alone writes it, or regions accept writes anywhere and must resolve **conflicts**.", "analogy": "A company with offices in New York, London and Singapore. Active-passive is keeping a fully stocked spare office in London that opens only if New York closes. Active-active is all three open for business; the trick is not having two offices change the same customer's order at the same time, so each customer has a home office that owns their file.", "edge": [["na", "geo"], ["eu", "geo"], ["as", "geo"], ["geo", "rna"], ["geo", "reu"], ["geo", "ras"], ["rna", "reu"], ["reu", "ras"], ["rna", "ras"]], "node": [{ "id": "na", "label": "Users in N. America", "kind": "client", "tools": "Browsers, apps", "x": 90, "y": 90, "note": "About 20 ms from a North American region." }, { "id": "eu", "label": "Users in Europe", "kind": "client", "tools": "Browsers, apps", "x": 90, "y": 270, "note": "About 80 ms from North America, 20 ms from a European region." }, { "id": "as", "label": "Users in Asia", "kind": "client", "tools": "Browsers, apps", "x": 90, "y": 450, "note": "About 150 ms from North America." }, { "id": "geo", "label": "Geo DNS / anycast", "kind": "dns", "tools": "Route 53 latency or geolocation routing, Cloudflare, Global Accelerator, Google global load balancer", "x": 320, "y": 270, "note": "Sends each user to the nearest healthy region." }, { "id": "rna", "label": "Region: us-east", "kind": "service", "tools": "App servers and database in three zones", "x": 600, "y": 90, "note": "A full stack in North America." }, { "id": "reu", "label": "Region: eu-west", "kind": "service", "tools": "App servers and database in three zones", "x": 760, "y": 270, "note": "A full stack in Europe." }, { "id": "ras", "label": "Region: ap-southeast", "kind": "service", "tools": "App servers and database in three zones", "x": 600, "y": 450, "optional": true, "note": "A full stack in Asia." }], "chapters": 1 }, "multi-tenancy": { "id": "multi-tenancy", "title": "Multi-tenant architecture", "stage": "apparch", "focus": "Serving many customer companies from one system: pooled, siloed or both", "lab": "tenancy", "icon": "db", "summary": "Business software (SaaS) serves many customer organisations, **tenants**, from one system. The core choice is how much they share. **Pooled**: shared tables with a tenant_id column, cheapest and easiest to run, but one forgotten filter leaks data and one heavy tenant slows the rest. **Siloed**: a schema or database per tenant, strong isolation, but thousands of databases to operate. Most products end up **hybrid**, with a tenant catalog that routes each tenant to its home, **per-tenant limits**, and tenant context enforced everywhere.", "analogy": "Offices for small companies. A co-working floor (pooled) is cheap and easy to run, but you need locked drawers so nobody reads another company's papers, and one loud team on a call disturbs everyone. A private office per company (siloed) is quiet and secure, but a building of ten thousand private offices is a nightmare to maintain. So the building offers both: hot desks for small firms, private suites for the big ones.", "edge": [["small", "api"], ["big", "api"], ["api", "catalog"], ["api", "limit"], ["api", "pool"], ["api", "silo"]], "node": [{ "id": "small", "label": "Small tenants (99%)", "kind": "client", "tools": "Thousands of small companies' users", "x": 90, "y": 150, "note": "Each company is small; together they are most of the customers." }, { "id": "big", "label": "Enterprise tenant", "kind": "client", "tools": "One large company's users", "x": 90, "y": 390, "note": "Much more data and traffic than a typical tenant; may require its own database by contract." }, { "id": "api", "label": "App servers", "kind": "service", "tools": "Any API server, shared by every tenant", "x": 320, "y": 270, "note": "Learn the tenant from the token (never from a URL parameter the user controls), then carry that tenant context through every query and call." }, { "id": "catalog", "label": "Tenant catalog", "kind": "cache", "tools": "A small table cached in Redis or memory", "x": 560, "y": 80, "note": "Maps each tenant to its plan, limits and home: which database or shard holds its data." }, { "id": "limit", "label": "Per-tenant limits", "kind": "service", "tools": "Rate limiter keyed by tenant, query timeouts, connection quotas", "x": 560, "y": 460, "note": "Caps how much of the shared capacity one tenant can use at once." }, { "id": "pool", "label": "Pooled database", "kind": "db", "tools": "PostgreSQL with row-level security, MySQL, DynamoDB keyed by tenant", "x": 800, "y": 200, "note": "Shared tables; every row has tenant_id. Row-level security makes the database itself filter by the current tenant." }, { "id": "silo", "label": "Dedicated database", "kind": "db", "tools": "A separate database or cluster for one tenant", "x": 800, "y": 380, "optional": true, "note": "For tenants that need isolation, their own region, or their own scale." }], "chapters": 1 }, "network-security": { "id": "network-security", "title": "Network security, firewalls and WAF", "stage": "reliable", "focus": "Private subnets, security groups, a WAF at the edge, and defence in depth", "lab": "netsec", "icon": "gateway", "summary": "Every server with a public address is scanned within minutes of going online. Network security decides **what can reach what**: public traffic only reaches the load balancer, servers and databases live in **private subnets** with no route from the internet, **security groups** (stateful firewalls) allow each tier to reach only the next on its port, and a **WAF** at the edge filters floods and common attacks. No single layer is enough, so they are stacked: **defence in depth**, with secure code as the last layer.", "analogy": "An office building. The public can enter the lobby (the load balancer) and talk to reception. Staff badges open only the floors you work on (security groups). The server room has no outside door at all (private subnet). A guard at the entrance turns away anyone pushing a trolley of junk mail (the WAF). And staff are still trained not to hand files to strangers (secure code).", "edge": [["users", "edge"], ["attacker", "edge"], ["edge", "lb"], ["lb", "web"], ["web", "db"], ["web", "paydb"], ["admin", "bastion"], ["bastion", "web"], ["attacker", "db"], ["attacker", "web"]], "node": [{ "id": "users", "label": "Customers", "kind": "client", "tools": "Browsers, mobile apps", "x": 80, "y": 120, "note": "Legitimate traffic, arriving over HTTPS." }, { "id": "attacker", "label": "Attacker", "kind": "client", "tools": "Port scanners, botnets, injection toolkits", "x": 80, "y": 400, "note": "Scans every public address for open ports, floods endpoints and tries injection." }, { "id": "edge", "label": "CDN + WAF", "kind": "cdn", "tools": "AWS WAF + CloudFront, Cloudflare, Akamai, Fastly", "x": 270, "y": 260, "note": "Absorbs floods across many locations, rate-limits, and blocks common attack patterns before they reach you." }, { "id": "lb", "label": "Load balancer (public subnet)", "kind": "lb", "tools": "AWS ALB, NGINX, Envoy", "x": 450, "y": 260, "note": "The only thing with a public address. Its security group accepts 443 from anywhere (or only from the CDN)." }, { "id": "web", "label": "App servers (private subnet)", "kind": "service", "tools": "EC2, ECS, Kubernetes pods", "x": 640, "y": 260, "note": "No public IP. Accept traffic only from the load balancer's security group, on the app port." }, { "id": "db", "label": "Orders DB (private subnet)", "kind": "db", "tools": "PostgreSQL, MySQL", "x": 860, "y": 140, "note": "Accepts connections only from the app servers' security group, on 5432." }, { "id": "paydb", "label": "Payments DB (isolated)", "kind": "db", "tools": "PostgreSQL in its own subnet or account", "x": 860, "y": 400, "note": "Reachable only from the payments service, not from every app server." }, { "id": "admin", "label": "Engineer", "kind": "client", "tools": "Laptop with SSO and MFA", "x": 450, "y": 460, "optional": true, "note": "Needs occasional access to servers for debugging." }, { "id": "bastion", "label": "Session manager / bastion", "kind": "gateway", "tools": "AWS Systems Manager Session Manager, Teleport, a hardened bastion host", "x": 640, "y": 460, "optional": true, "note": "The one audited way in for humans, with SSO and MFA. No SSH port open to the internet." }], "chapters": 1 }, "networking": { "id": "networking", "title": "Networks: IP addresses, ports and packets", "stage": "foundations", "focus": "How data finds a machine and a program: addresses, ports, sockets, packets", "lab": "packets", "icon": "lb", "summary": "To reach a program on another machine you need two numbers: the machine's **IP address** and the program's **port**. Data does not travel as one piece: it is cut into **packets** of about 1,500 bytes, each with headers saying where it goes, and routers pass each one along hop by hop. A **socket** is one end of a conversation: an IP address plus a port. Knowing this explains port exhaustion, why tiny messages are wasteful and why some packets go missing.", "analogy": "Sending a long letter through the post as numbered postcards. The street address is the IP address; the flat number is the port, because many people live at one address. Each postcard travels on its own, sometimes by a different route, and a few get lost. The person receiving them puts them back in order and asks for the missing ones again.", "edge": [["laptop", "home"], ["home", "isp"], ["isp", "router"], ["router", "srv"], ["srv", "db"]], "node": [{ "id": "laptop", "label": "Laptop", "kind": "client", "tools": "Any device with a network card", "x": 90, "y": 260, "note": "Has a private address on the home network, such as `192.168.1.23`, and opens a new **port** (say 51,234) for each connection it makes." }, { "id": "home", "label": "Home router (NAT)", "kind": "gateway", "tools": "A Wi-Fi router, a mobile carrier's gateway", "x": 270, "y": 260, "note": "Shares one public IP address between every device at home. It rewrites outgoing packets to its own address and remembers which reply belongs to which device: **NAT**." }, { "id": "isp", "label": "Internet provider", "kind": "lb", "tools": "Your broadband or mobile provider's network", "x": 450, "y": 260, "note": "Carries packets towards their destination. Each router looks only at the destination address and picks the next hop." }, { "id": "router", "label": "Routers on the way", "kind": "lb", "tools": "Backbone routers that use BGP to learn routes", "x": 630, "y": 260, "note": "Ten to twenty hops is typical across a continent. A packet can be dropped at any of them when a queue is full." }, { "id": "srv", "label": "Web server", "kind": "service", "tools": "Listening on port 443 at 198.51.100.4", "x": 820, "y": 160, "note": "Its program **listens** on port 443. The operating system hands every packet that arrives for port 443 to that program." }, { "id": "db", "label": "Database", "kind": "db", "tools": "PostgreSQL listening on port 5432", "x": 820, "y": 400, "note": "Another program on another port. Inside a data centre, private addresses such as `10.0.3.17` are used; it is not reachable from the internet at all." }], "chapters": 1 }, "object-storage": { "id": "object-storage", "title": "Object storage", "stage": "data", "focus": "Big files, presigned URLs, upload straight to storage", "lab": "upload", "icon": "store", "summary": "Object storage keeps files (photos, videos, backups, logs) as objects in buckets, addressed by a key, with practically unlimited space and very high durability. It is cheap and massively parallel but not a database: you put and get whole objects. The key design move is to keep big bytes away from your own servers: clients upload and download straight to storage with short-lived presigned URLs, and only small metadata goes through your API and database.", "analogy": "A self-storage warehouse. You do not carry every box through the company office; the office gives you a gate code valid for an hour, you drive straight to the unit, and the office just writes down which unit holds what. The warehouse is huge, cheap per box, and safe, but you cannot ask it `which boxes contain winter clothes?` — that is what the office's records are for.", "edge": [["client", "api"], ["api", "db"], ["client", "s3"], ["s3", "cdn"], ["cdn", "viewer"], ["s3", "worker"]], "node": [{ "id": "client", "label": "Phone", "kind": "client", "tools": "Mobile app", "x": 90, "y": 200, "note": "Uploads a 200 MB video over a mobile connection at about 10 MB/s." }, { "id": "api", "label": "Upload API", "kind": "service", "tools": "Any backend with the cloud SDK", "x": 330, "y": 80, "note": "Checks the user, decides the object key, and signs a presigned URL. Never touches the video bytes." }, { "id": "db", "label": "Metadata DB", "kind": "db", "tools": "PostgreSQL, DynamoDB", "x": 600, "y": 60, "note": "Small rows: video ID, owner, object key, size, status (`uploading`, `ready`)." }, { "id": "s3", "label": "Object storage", "kind": "store", "tools": "Amazon S3, Google Cloud Storage, Azure Blob Storage, Cloudflare R2", "x": 470, "y": 300, "note": "Buckets of objects by key, such as `videos/u77/v9.mp4`. Stores every object on several devices across zones: 99.999999999% durability." }, { "id": "worker", "label": "Transcoder", "kind": "worker", "tools": "Lambda, a worker pool reading S3 event notifications", "x": 770, "y": 200, "note": "Woken by an `object created` event. Makes smaller versions and thumbnails, writes them back to storage." }, { "id": "cdn", "label": "CDN", "kind": "cdn", "tools": "CloudFront, Cloudflare", "x": 650, "y": 450, "note": "Serves popular objects from edges near viewers." }, { "id": "viewer", "label": "Viewers", "kind": "client", "tools": "Browsers and apps", "x": 900, "y": 440, "note": "Watch the video through the CDN." }], "chapters": 1 }, "observability": { "id": "observability", "title": "Monitoring and alerts", "stage": "reliable", "focus": "Metrics, traces, logs and alerts that page for the right reasons", "icon": "stream", "lab": "slo", "summary": "A system you cannot see into is one you cannot fix. Metrics say that something is wrong and how badly, traces say where a slow request spent its time, and logs say exactly what happened to one request. Alerts turn metrics into a page for a person, and the best ones fire when users are being hurt, not whenever a number twitches.", "analogy": "A hospital ward. The monitors by each bed show pulse and blood pressure all the time (metrics). When a patient gets worse, the chart shows every test and where each hour went (trace). The nurse's notes say what exactly was given and when (logs). The alarm only rings when a reading stays dangerous, not every time a patient sits up.", "edge": [["users", "gw"], ["gw", "svc"], ["svc", "db"], ["svc", "pay"], ["svc", "otel"], ["gw", "otel"]], "node": [{ "id": "users", "label": "Shoppers", "kind": "client", "tools": "Browsers and apps", "x": 90, "y": 260, "note": "Pressing **Pay**. They do not care about CPU graphs, only whether checkout works and is quick." }, { "id": "gw", "label": "API gateway", "kind": "gateway", "tools": "Envoy, NGINX, AWS API Gateway", "x": 300, "y": 260, "note": "Starts a **trace** for every request: a trace id that every service passes on in a header." }, { "id": "svc", "label": "Checkout service", "kind": "service", "tools": "Our service, instrumented with OpenTelemetry", "x": 530, "y": 140, "note": "Counts requests, errors and durations (the **RED** metrics), records a **span** for each step, and writes structured logs with the trace id." }, { "id": "db", "label": "Orders database", "kind": "db", "tools": "PostgreSQL", "x": 530, "y": 400, "note": "Its queries show up as spans inside each trace." }, { "id": "pay", "label": "Payment provider", "kind": "ext", "tools": "Stripe, Adyen", "x": 790, "y": 140, "note": "Outside our control. Normally answers in about **250 ms**." }, { "id": "otel", "label": "Telemetry store", "kind": "stream", "tools": "Prometheus or Datadog (metrics), Grafana Tempo or Jaeger (traces), Loki or Elasticsearch (logs)", "x": 790, "y": 400, "note": "Receives metrics every **15 s**, sampled traces and logs. Grafana shows them; Alertmanager pages people." }], "chapters": 1 }, "outbox-cdc": { "id": "outbox-cdc", "title": "Transactional outbox and change data capture", "stage": "async", "focus": "Publishing events exactly when data changes: polling relays and CDC", "lab": "outbox", "icon": "db", "summary": "A service that changes its database and must tell others about it faces the **dual-write problem**: the database and the message broker cannot be updated atomically. The **transactional outbox** writes the event into an outbox table in the same transaction as the change; something then moves it to the broker. That something is either a **polling relay** that queries the table, or **change data capture (CDC)**, which reads the database's own commit log and turns committed changes into events.", "analogy": "A shop that must tell the warehouse about every sale. Shouting to the warehouse after ringing up a sale sometimes gets forgotten when the till jams. Instead, the till prints a copy of every receipt into a tray, as part of the sale itself. A runner can empty the tray every few minutes (polling), or the warehouse can read the till's own journal roll as it prints (CDC). Either way, no sale goes unannounced.", "edge": [["client", "api"], ["api", "db"], ["db", "relay"], ["db", "cdc"], ["relay", "broker"], ["cdc", "broker"], ["broker", "cons"]], "node": [{ "id": "client", "label": "Shoppers", "kind": "client", "tools": "A web shop or app", "x": 90, "y": 260, "note": "Place orders. They only wait for the database commit, never for the broker." }, { "id": "api", "label": "Orders service", "kind": "service", "tools": "Spring Boot, Django, Node.js", "x": 260, "y": 260, "note": "Writes the order and an outbox row in one transaction. It never talks to the broker directly." }, { "id": "db", "label": "Orders database", "kind": "db", "tools": "PostgreSQL (logical replication), MySQL (binlog), MongoDB (change streams)", "x": 470, "y": 260, "note": "Holds the orders table and the outbox table. Every commit is also written to its log (the WAL in PostgreSQL, the binlog in MySQL)." }, { "id": "relay", "label": "Polling relay", "kind": "worker", "tools": "A small worker with a SELECT … FOR UPDATE SKIP LOCKED loop", "x": 660, "y": 110, "note": "Queries the outbox for unsent rows every interval, publishes them, and marks them sent." }, { "id": "cdc", "label": "CDC connector", "kind": "worker", "tools": "Debezium (with its outbox event router), AWS DMS, Google Datastream", "x": 660, "y": 420, "note": "Reads the database's commit log through a replication slot and publishes each committed outbox row, in commit order." }, { "id": "broker", "label": "Kafka", "kind": "stream", "tools": "Apache Kafka, Amazon MSK, Redpanda, Pulsar", "x": 840, "y": 260, "note": "Receives the events, partitioned by order ID so each order's events stay in order." }, { "id": "cons", "label": "Consumers", "kind": "service", "tools": "Email, stock, analytics and search indexers", "x": 840, "y": 450, "note": "React to the events. Delivery is at least once, so they ignore events they have already handled." }], "chapters": 1 }, "proxies": { "id": "proxies", "title": "Forward and reverse proxies", "stage": "lifecycle", "focus": "The middlemen: who they act for, and what they take off your servers", "lab": "proxy", "icon": "gateway", "summary": "A **proxy** is a server that sits in the middle of a conversation and passes it on. A **forward proxy** acts for clients: a company's laptops reach the internet through it, so it can filter, log and cache. A **reverse proxy** acts for servers: users reach it, and it decides which server answers, while handling HTTPS, slow clients, compression and caching so the application servers do not have to. Load balancers, API gateways and CDNs are all reverse proxies with a particular focus.", "analogy": "A forward proxy is a company's post room: staff hand their outgoing letters to it, it checks them and sends them on with the company's return address, so the outside world sees the company, not the person. A reverse proxy is a hotel reception: guests ask reception, never knock on staff doors, and reception decides who deals with each request.", "edge": [["staff", "fwd"], ["fwd", "site"], ["user", "rev"], ["rev", "app1"], ["rev", "app2"]], "node": [{ "id": "staff", "label": "Office laptops", "kind": "client", "tools": "Company devices configured to use the proxy", "x": 90, "y": 120, "note": "Inside a company network. Their traffic to the internet is sent to the forward proxy, by configuration or by network rules." }, { "id": "fwd", "label": "Forward proxy", "kind": "gateway", "tools": "Squid, Zscaler, a corporate secure web gateway", "x": 340, "y": 120, "note": "Acts **for the clients**. Can block sites, scan downloads, log who went where, and cache popular files. Websites see the proxy's address, not the laptop's." }, { "id": "site", "label": "Outside website", "kind": "ext", "tools": "Any site on the internet", "x": 620, "y": 120, "note": "Sees requests coming from the company's proxy address." }, { "id": "user", "label": "Users on phones", "kind": "client", "tools": "Browsers and apps", "x": 90, "y": 380, "note": "Reach the site's one address. They have no idea how many servers are behind it." }, { "id": "rev", "label": "Reverse proxy", "kind": "lb", "tools": "NGINX, Envoy, HAProxy, Traefik, Caddy", "x": 340, "y": 380, "note": "Acts **for the servers**. Terminates HTTPS, buffers slow clients, compresses, caches, routes by path and balances load." }, { "id": "app1", "label": "App server A", "kind": "service", "tools": "Any application server", "x": 640, "y": 300, "note": "Has a fixed number of workers. Freed from slow clients and TLS, each worker spends its time on actual work." }, { "id": "app2", "label": "App server B", "kind": "service", "tools": "Any application server", "x": 640, "y": 460, "note": "A second copy. The reverse proxy spreads requests and skips a copy that fails health checks." }], "chapters": 1 }, "pubsub": { "id": "pubsub", "title": "Pub/sub and event streams", "stage": "async", "focus": "One event, many listeners, replayable logs", "lab": "stream", "icon": "stream", "summary": "With publish/subscribe, a service announces that something happened (an order was placed) without knowing who cares. Every interested service subscribes and gets its own copy. Event streams like Kafka go further: events are kept in an ordered, durable log, split into partitions, and each reader keeps its own place, so a slow reader falls behind without slowing anyone else and can even rewind.", "analogy": "A newspaper. The newsroom prints each edition once. Anyone can subscribe, and a new reader does not change how the paper is written. Each reader reads at their own pace, and the library keeps back issues, so someone who was away can catch up or reread last week.", "edge": [["orders", "topic"], ["topic", "email"], ["topic", "stock"], ["topic", "analytics"]], "node": [{ "id": "orders", "label": "Order service", "kind": "service", "tools": "Any backend with a Kafka or Pub/Sub client", "x": 110, "y": 260, "note": "Publishes `OrderPlaced` once. It does not know, or care, who listens." }, { "id": "topic", "label": "orders topic", "kind": "stream", "tools": "Apache Kafka, Amazon Kinesis, Google Pub/Sub, Redpanda, Pulsar", "x": 400, "y": 260, "note": "An append-only log split into **partitions**. Events with the same key (order ID) go to the same partition, so they stay in order. Kept for, say, 7 days." }, { "id": "email", "label": "Email service", "kind": "worker", "tools": "A consumer group of email workers", "x": 760, "y": 80, "note": "Consumer group `email`: sends the confirmation. Fast, about 1,000 events a second per consumer." }, { "id": "stock", "label": "Stock service", "kind": "worker", "tools": "A consumer group of stock workers", "x": 820, "y": 260, "note": "Consumer group `stock`: reserves the items." }, { "id": "analytics", "label": "Analytics", "kind": "worker", "tools": "A consumer group feeding a data warehouse", "x": 760, "y": 440, "note": "Consumer group `analytics`: slow, about 300 events a second per consumer. Often behind." }], "chapters": 1 }, "queues": { "id": "queues", "title": "Message queues", "stage": "async", "focus": "Do slow work later, absorb spikes, retry safely", "lab": "queue", "icon": "queue", "summary": "A message queue lets one part of a system hand work to another without waiting for it. The web server drops a job on the queue and answers the user at once; workers take jobs off the queue at their own pace. Spikes pile up in the queue instead of crashing anything, and a job that fails is simply tried again.", "analogy": "The order spike at a busy café. The cashier takes your order and payment, writes it on a ticket and clips it to the rail. You step aside at once. The baristas take tickets in order as fast as they can. A rush makes the rail longer, not the queue at the till, and if a barista drops a cup, the ticket is still there to remake it.", "edge": [["client", "web"], ["web", "q"], ["q", "w"], ["w", "mail"], ["q", "dlq"]], "node": [{ "id": "client", "label": "Buyer", "kind": "client", "tools": "Browser or app", "x": 90, "y": 260, "note": "Presses Pay and wants an answer in well under a second." }, { "id": "web", "label": "Order API", "kind": "service", "tools": "Any web backend", "x": 300, "y": 260, "note": "Saves the order, puts a `send receipt` job on the queue, and replies straight away." }, { "id": "q", "label": "Job queue", "kind": "queue", "tools": "Amazon SQS, RabbitMQ, Google Pub/Sub, Redis streams, Celery, Sidekiq", "x": 530, "y": 260, "note": "Stores jobs safely until a worker takes one. A job stays hidden while a worker has it, and comes back if the worker does not confirm it in time." }, { "id": "w", "label": "Workers", "kind": "worker", "tools": "A pool of worker processes, scaled on queue length", "x": 760, "y": 160, "note": "Each takes a job, does it (about 100 ms), then **acknowledges** it so it is deleted." }, { "id": "mail", "label": "Email provider", "kind": "ext", "tools": "Amazon SES, SendGrid, Postmark", "x": 860, "y": 400, "note": "An outside service that is sometimes slow or down. A good reason to keep it out of the user's request." }, { "id": "dlq", "label": "Dead-letter queue", "kind": "queue", "tools": "An SQS DLQ, a RabbitMQ dead-letter exchange", "x": 530, "y": 460, "note": "Where a job goes after failing, say, 5 times, so an engineer can look at it instead of it retrying forever." }], "chapters": 1 }, "raft": { "id": "raft", "title": "Consensus and leader election (Raft)", "stage": "distributed", "focus": "Majorities, terms, elections and why split brain cannot commit", "lab": "raft", "icon": "db", "summary": "Some decisions must be made by exactly one server at a time: who is the database leader, who holds a lock, what the next entry in a shared log is. **Consensus** lets a group of servers agree on such decisions even when some crash or the network splits. **Raft** does it with a simple rule: a **majority** must agree. One leader, elected by a majority, appends entries to a log; an entry counts as **committed** once a majority has stored it. Two majorities always overlap, so two leaders can never both commit.", "analogy": "A committee of five that can only act with three signatures. If the room splits into two and three, only the group of three can sign anything. If the chair walks out with one colleague, they can talk all they like but cannot sign, while the other three pick a new chair and carry on. When the old chair returns, the minutes show a newer chair and later decisions, and the old chair simply catches up.", "edge": [["client", "s1"], ["s1", "s2"], ["s1", "s3"], ["s1", "s4"], ["s1", "s5"], ["s2", "s3"], ["s3", "s4"], ["s4", "s5"], ["s2", "s5"], ["s3", "s5"]], "node": [{ "id": "client", "label": "Clients", "kind": "client", "tools": "Kubernetes API server (to etcd), a Kafka broker (to KRaft), a database client (to CockroachDB)", "x": 90, "y": 260, "note": "Send writes to the leader. If they reach a follower, it tells them who the leader is." }, { "id": "s1", "label": "Server 1", "kind": "db", "tools": "etcd, Consul, ZooKeeper (ZAB, a similar protocol), CockroachDB, TiKV, Kafka KRaft controllers", "x": 330, "y": 260, "note": "Starts as the leader. Each server keeps the log, the current **term** (an election counter) and whom it voted for in that term." }, { "id": "s2", "label": "Server 2", "kind": "db", "tools": "etcd, Consul, ZooKeeper, CockroachDB", "x": 560, "y": 90, "note": "A follower: stores what the leader sends and votes in elections." }, { "id": "s3", "label": "Server 3", "kind": "db", "tools": "etcd, Consul, ZooKeeper, CockroachDB", "x": 800, "y": 160, "note": "A follower: stores what the leader sends and votes in elections." }, { "id": "s4", "label": "Server 4", "kind": "db", "tools": "etcd, Consul, ZooKeeper, CockroachDB", "x": 800, "y": 380, "note": "A follower: stores what the leader sends and votes in elections." }, { "id": "s5", "label": "Server 5", "kind": "db", "tools": "etcd, Consul, ZooKeeper, CockroachDB", "x": 560, "y": 440, "note": "A follower: stores what the leader sends and votes in elections." }], "chapters": 1 }, "rate-limiting": { "id": "rate-limiting", "title": "Rate limiting", "stage": "scale", "focus": "Token buckets and protecting the system from floods", "lab": "rate", "icon": "gateway", "summary": "A rate limiter caps how many requests one client can make in a period of time. It protects the system from bots, bugs and abuse, keeps one heavy user from slowing everyone else, and turns an overload into a clear `429 Too Many Requests` instead of a slow death. The token bucket is the most common way to do it: it allows short bursts but caps the average.", "analogy": "A ticket machine at a busy deli counter that gives each customer a numbered slip only every few minutes. A regular can come back often enough, a family can take a few slips at once for a big order, but one person cannot grab a hundred slips and block the whole queue.", "edge": [["client", "gw"], ["bot", "gw"], ["gw", "redis"], ["gw", "api"]], "node": [{ "id": "client", "label": "Normal users", "kind": "client", "tools": "Apps and browsers", "x": 90, "y": 140, "note": "A few requests a second each, sometimes a short burst when an app syncs." }, { "id": "bot", "label": "Scraper bot", "kind": "client", "tools": "A script with stolen or free API keys", "x": 90, "y": 400, "note": "Hundreds of requests a second, all day, from one API key." }, { "id": "gw", "label": "API gateway", "kind": "gateway", "tools": "Kong, Envoy, NGINX limit_req, AWS API Gateway, Cloudflare", "x": 360, "y": 260, "note": "Checks each request against the caller's limit before it reaches the API. Rejected requests cost almost nothing." }, { "id": "redis", "label": "Limit counters", "kind": "cache", "tools": "Redis with an atomic Lua script or INCR + EXPIRE", "x": 620, "y": 80, "note": "Shared by every gateway server, so a client cannot dodge the limit by hitting different servers. One key per client, such as `rl:key_abc`." }, { "id": "api", "label": "API servers", "kind": "service", "tools": "Any backend", "x": 700, "y": 330, "note": "Can serve about 100 requests a second in total in this example." }], "chapters": 1 }, "realtime": { "id": "realtime", "title": "Real-time updates", "stage": "async", "focus": "Polling, long polling, server-sent events, WebSockets", "lab": "realtime", "icon": "gateway", "summary": "HTTP is built for the browser to ask and the server to answer. When new data appears on the server (a message, a score), the browser does not know to ask. You can ask over and over (polling), ask and let the server hold the question until there is news (long polling), or keep a connection open so the server can push (server-sent events and WebSockets). Each trades delay, cost and complexity differently.", "analogy": "Waiting for a parcel. You can walk to the door every five minutes to check (polling), stand at the door until it comes (long polling), or give the courier your number so they ring you (push). Ringing is quickest and least wasteful, but the courier must keep a list of everyone waiting.", "edge": [["client", "lb"], ["lb", "ws"], ["ws", "bus"], ["chat", "bus"], ["chat", "db"]], "node": [{ "id": "client", "label": "Browser", "kind": "client", "tools": "fetch(), EventSource, WebSocket in every modern browser", "x": 90, "y": 260, "note": "Wants to show new messages within a fraction of a second." }, { "id": "lb", "label": "Load balancer", "kind": "lb", "tools": "AWS ALB, NGINX, Envoy (with WebSocket support and long idle timeouts)", "x": 300, "y": 260, "note": "Must allow long-lived connections and not cut them after 60 seconds." }, { "id": "ws", "label": "Connection servers", "kind": "gateway", "tools": "Node.js, Go or Elixir servers holding connections; Socket.IO, Pusher, Ably", "x": 520, "y": 260, "note": "Each holds tens of thousands of open connections and remembers which users are on it." }, { "id": "bus", "label": "Pub/sub bus", "kind": "stream", "tools": "Redis Pub/Sub, NATS, Kafka", "x": 760, "y": 130, "note": "Lets any server announce `new message for chat 42`, so the connection server holding those users can push it." }, { "id": "chat", "label": "Chat service", "kind": "service", "tools": "Any backend", "x": 760, "y": 400, "note": "Saves messages and publishes an event for each one." }, { "id": "db", "label": "Messages DB", "kind": "db", "tools": "Cassandra, PostgreSQL", "x": 900, "y": 260, "note": "Where messages are stored, so clients that were offline can fetch what they missed." }], "chapters": 1 }, "regions-zones": { "id": "regions-zones", "title": "Availability zones and regions", "stage": "cloud", "focus": "Where servers physically run, and surviving the loss of a building", "lab": "zones", "icon": "lb", "summary": "Cloud providers group data centres into **availability zones** (separate buildings with their own power and networking, a millisecond or so apart) and zones into **regions** (a metropolitan area, such as us-east-1 or eu-west-1, hundreds or thousands of kilometres from the next). Spreading servers and database replicas across **three zones** in one region survives a building failing with almost no latency cost, as long as the remaining zones have the capacity to carry the load. Surviving a whole region failing is a bigger, costlier step: multi-region.", "analogy": "A bank with three branches in one city. If one branch floods, customers walk to another a few streets away, provided the other branches have enough tellers. If the whole city loses power, you need a branch in another city, which is a much bigger operation.", "edge": [["users", "lb"], ["lb", "a1"], ["lb", "b1"], ["lb", "c1"], ["a1", "dba"], ["b1", "dba"], ["c1", "dba"], ["dba", "dbb"], ["dba", "dbc"], ["b1", "dbb"]], "node": [{ "id": "users", "label": "Users", "kind": "client", "tools": "Browsers, mobile apps", "x": 90, "y": 270, "note": "Reach the region through one address." }, { "id": "lb", "label": "Load balancer (all zones)", "kind": "lb", "tools": "AWS ALB/NLB, Google Cloud Load Balancing, Azure Load Balancer", "x": 280, "y": 270, "note": "A regional service with nodes in every zone. Stops sending traffic to a zone whose servers fail health checks." }, { "id": "a1", "label": "Servers, zone a", "kind": "service", "tools": "An Auto Scaling group or Kubernetes nodes spread over zones", "x": 500, "y": 100, "note": "A third of the capacity." }, { "id": "b1", "label": "Servers, zone b", "kind": "service", "tools": "Same group, another zone", "x": 500, "y": 270, "note": "A third of the capacity." }, { "id": "c1", "label": "Servers, zone c", "kind": "service", "tools": "Same group, another zone", "x": 500, "y": 440, "note": "A third of the capacity." }, { "id": "dba", "label": "Primary DB (zone a)", "kind": "db", "tools": "Amazon RDS Multi-AZ, Aurora, Cloud SQL HA", "x": 740, "y": 170, "note": "Commits are copied synchronously to a standby in another zone, which adds about a millisecond." }, { "id": "dbb", "label": "Standby DB (zone b)", "kind": "db", "tools": "The provider's managed standby or replica", "x": 870, "y": 340, "note": "Takes over automatically if zone a fails, typically within a minute or two." }, { "id": "dbc", "label": "Replica (zone c)", "kind": "db", "tools": "A read replica", "x": 680, "y": 440, "optional": true, "note": "Serves reads and can be promoted." }], "chapters": 1 }, "replication": { "id": "replication", "title": "Replication", "stage": "data", "focus": "Leader and followers, read replicas, lag, failover", "icon": "db", "summary": "Replication keeps copies of the same database on several machines. One machine, the leader, takes every write and streams the changes to followers. Followers serve reads, so read capacity grows with each copy, and if the leader dies a follower takes over. The catch is lag: a follower can be a little behind, so a read right after a write may not see it.", "analogy": "A teacher writing on the main whiteboard while assistants copy it onto boards at the back of a big hall. Students at the back read the nearest board, so the teacher is not crowded. But the copies are a few seconds behind, and if the teacher goes home sick, one assistant becomes the new teacher.", "edge": [["client", "app"], ["app", "leader"], ["app", "r1"], ["app", "r2"], ["leader", "r1"], ["leader", "r2"]], "node": [{ "id": "client", "label": "Users", "kind": "client", "tools": "Browsers and apps", "x": 90, "y": 260, "note": "About 9 reads for every write: browsing far outnumbers posting." }, { "id": "app", "label": "App servers", "kind": "service", "tools": "Any backend, with a database driver that knows the leader and the replicas", "x": 320, "y": 260, "note": "Sends writes to the leader and spreads reads across the replicas." }, { "id": "leader", "label": "Leader", "kind": "db", "tools": "PostgreSQL primary, MySQL source, Amazon RDS primary", "x": 600, "y": 260, "note": "The only copy that accepts writes. Every change goes into its log, which it streams to the followers." }, { "id": "r1", "label": "Replica 1", "kind": "db", "tools": "PostgreSQL streaming replica, RDS read replica", "x": 860, "y": 110, "note": "A follower: applies the leader's log, usually **milliseconds** behind, and serves reads." }, { "id": "r2", "label": "Replica 2", "kind": "db", "tools": "PostgreSQL streaming replica, RDS read replica", "x": 860, "y": 410, "note": "Another follower, often in a different zone, so a whole data centre can fail." }], "chapters": 1 }, "request-journeys": { "id": "request-journeys", "title": "Five request journeys", "stage": "async", "focus": "Read, write with an outbox, async, real-time and failed, both ways", "lab": "journey", "icon": "client", "summary": "Most of what a backend does is one of five trips. A **read** that a cache can answer. A **write** that must be saved and announced exactly once. An **asynchronous** job that takes too long to wait for. A **real-time** message the server sends without being asked. And a **failed** request, where a part on the path stops answering. Follow each one in and back out, hop by hop, and the parts you have learned fall into place.", "analogy": `A restaurant on a busy night. A regular orders the soup that is already on the stove (a read from the cache). A table orders a meal and the kitchen writes the ticket and pins a copy for the bar on the same board (a write with an outbox). Someone orders a whole cake to collect tomorrow and gets a receipt (an asynchronous job). A waiter calls out "your table's ready" without being asked (real-time). And when the card machine freezes, the waiter tries once more, then apologises instead of leaving the guest standing there (a failed request).`, "edge": [["client", "cdn"], ["client", "lb"], ["lb", "api"], ["api", "cache"], ["api", "db"], ["api", "queue"], ["queue", "worker"], ["db", "worker"], ["worker", "store"], ["client", "rt"], ["rt", "api"], ["rt", "queue"], ["api", "ext"]], "node": [{ "id": "client", "label": "Users' phones", "kind": "client", "tools": "An iPhone or Android app, a browser", "x": 90, "y": 270, "note": "Where every journey starts and ends. The phone sends a request and waits for the response, or keeps a connection open so the server can send it messages first." }, { "id": "cdn", "label": "CDN edge", "kind": "cdn", "tools": "CloudFront, Cloudflare, Fastly, Akamai", "optional": true, "x": 240, "y": 80, "note": "**Optional.** Serves the app's files (scripts, styles, images) from a city near the user. Without it, the same files come from our servers, one long round trip away. The journeys still work; they are just slower and our servers do more." }, { "id": "lb", "label": "Load balancer", "kind": "lb", "tools": "AWS Application Load Balancer, NGINX, Envoy, HAProxy", "x": 250, "y": 270, "note": "Ends the HTTPS connection and hands each request to a healthy API server. Every request and every response passes through it." }, { "id": "rt", "label": "Real-time gateway", "kind": "gateway", "tools": "A WebSocket server (Socket.IO, ws for Node.js, Phoenix Channels), AWS API Gateway WebSockets", "x": 250, "y": 450, "note": "Holds an open WebSocket to every phone that is online, so the server can send a message the moment it exists. Only needed for real-time features." }, { "id": "api", "label": "API servers", "kind": "service", "tools": "Node.js, Spring Boot, Django, Go, run as several identical copies", "x": 450, "y": 270, "note": "Runs our code: checks who the user is, applies the rules, reads and writes data, and calls other services. Stateless, so any copy can serve any request." }, { "id": "cache", "label": "Cache", "kind": "cache", "tools": "Redis, Memcached", "optional": true, "x": 450, "y": 80, "note": "**Optional.** Keeps hot answers in memory, under a millisecond away. If it is missing or down, the API reads the database instead: slower, and the database takes all the load." }, { "id": "db", "label": "Database", "kind": "db", "tools": "PostgreSQL, MySQL", "x": 660, "y": 270, "note": "The source of truth. A write is only done when the database has committed it. With an outbox, the event announcing the write is committed in the same transaction." }, { "id": "queue", "label": "Queue / log", "kind": "queue", "tools": "Kafka, Amazon SQS, RabbitMQ, Redis Streams", "x": 470, "y": 450, "note": "Holds messages until a consumer takes them: jobs for workers, events for other services, and chat messages on their way to the real-time gateways." }, { "id": "worker", "label": "Workers", "kind": "worker", "tools": "Celery, Sidekiq, a Kafka consumer, AWS Lambda, Debezium for change data capture", "x": 680, "y": 450, "note": "Do the work nobody should wait for: exports, emails, and relaying outbox rows to the queue. They take messages at their own pace and retry on failure." }, { "id": "store", "label": "Object storage", "kind": "store", "tools": "Amazon S3, Google Cloud Storage, Azure Blob Storage", "x": 880, "y": 450, "note": "Holds large finished files, such as an export, and hands them out through short-lived download links." }, { "id": "ext", "label": "Payment provider", "kind": "ext", "tools": "Stripe, Adyen, PayPal, Braintree", "x": 870, "y": 110, "note": "Someone else's system. We cannot fix it when it is slow or down, so every call to it has a timeout, a limited number of retries and an idempotency key." }], "chapters": 1 }, "request-lifecycle": { "id": "request-lifecycle", "title": "The life of a request", "stage": "foundations", "focus": "DNS, connection, server, database and back, timed", "lab": "lifecycle", "icon": "client", "summary": "You type an address and press Enter. About a quarter of a second later a page appears. In between, your request finds an address, opens a safe line, crosses a load balancer, wakes a server, reads a cache and a database, and comes back. Every interview design is this trip, made bigger.", "analogy": "Ordering from a restaurant you have never been to. First you look up its address (DNS). You phone and check it is really them (the connection and TLS). The host sends your order to a free cook (load balancer). The cook checks the warming shelf before cooking from scratch (cache, then database). The meal comes back, and the side dishes arrive from a kitchen around the corner (CDN).", "edge": [["client", "dns"], ["client", "lb"], ["lb", "web"], ["web", "cache"], ["web", "db"], ["client", "cdn"]], "node": [{ "id": "client", "label": "Your browser", "kind": "client", "tools": "Chrome, Safari, Firefox, a mobile app", "x": 90, "y": 260, "note": "Starts every trip and finishes it: it looks up the address, opens the connection, sends the request and finally draws the page. It also keeps small caches of its own (DNS answers, files it has seen)." }, { "id": "dns", "label": "DNS resolver", "kind": "dns", "tools": "Your internet provider's resolver, Cloudflare 1.1.1.1, Google 8.8.8.8", "x": 300, "y": 80, "note": "Turns a name like `shop.example.com` into an IP address like `203.0.113.10`. It remembers recent answers for as long as their **TTL** allows, so most lookups are answered straight from its memory." }, { "id": "lb", "label": "Load balancer", "kind": "lb", "tools": "AWS Application Load Balancer, NGINX, HAProxy, Cloudflare", "x": 330, "y": 280, "note": "The public address the DNS answer points to. It ends the secure TLS connection and passes each request to one of several identical web servers, skipping any that are unhealthy." }, { "id": "web", "label": "Web server", "kind": "service", "tools": "Node.js, Java Spring Boot, Python Django, Go, run on Kubernetes or VMs", "x": 570, "y": 280, "note": "Runs our code. It reads the request, gathers the data it needs from the cache and the database, fills in an HTML template (or a JSON reply) and sends it back. There are several identical copies behind the load balancer." }, { "id": "cache", "label": "Cache", "kind": "cache", "tools": "Redis, Memcached", "x": 800, "y": 130, "note": "Keeps recent answers in memory. Reading it takes well under a millisecond, so the server asks it before the database." }, { "id": "db", "label": "Database", "kind": "db", "tools": "PostgreSQL, MySQL", "x": 800, "y": 410, "note": "Where the products are stored safely on disk. Slower than the cache, but it never forgets." }, { "id": "cdn", "label": "CDN", "kind": "cdn", "tools": "Cloudflare, Amazon CloudFront, Akamai, Fastly", "x": 330, "y": 460, "note": "Servers spread around the world that keep copies of files that rarely change: pictures, CSS and JavaScript. The browser gets them from the copy nearest to it." }], "chapters": 1 }, "resharding": { "id": "resharding", "title": "Resharding and data migration", "stage": "data", "focus": "Adding shards without moving everything or stopping writes", "lab": "reshard", "icon": "db", "summary": "Shards fill up, so sooner or later you add more. How much data moves depends on how keys map to shards: with **hash mod N**, changing N re-maps most keys; with **consistent hashing** or **fixed slots**, only the share the new shard takes over moves. And moving terabytes takes hours, so the move happens **online**: copy in the background, write to both places, verify, then switch, with only seconds of disruption.", "analogy": `Moving a shop's stock to a bigger set of shelves. If every item's shelf is "item number mod shelf count", adding one shelf means re-shelving almost everything. If shelves own ranges of labelled bins, you carry a few bins to the new shelf. And you don't close the shop for the move: you stock the new shelf, keep both in step for a day, then take down the old sign.`, "edge": [["app", "router"], ["router", "s1"], ["router", "s2"], ["router", "s3"], ["router", "s4"], ["router", "s5"], ["mig", "s1"], ["mig", "s2"], ["mig", "s3"], ["mig", "s4"], ["mig", "s5"], ["router", "mig"]], "node": [{ "id": "app", "label": "App servers", "kind": "service", "tools": "Any application server", "x": 100, "y": 270, "note": "Reads and writes rows by key. Doesn't know which machine holds a key: it asks the router." }, { "id": "router", "label": "Shard router", "kind": "gateway", "tools": "Vitess VTGate, Citus coordinator, MongoDB mongos, a Redis Cluster-aware client, a shard map in the app", "x": 320, "y": 270, "note": "Holds the shard map: which shard owns which key or slot. Changing the map is how data moves are switched over." }, { "id": "s1", "label": "Shard 1", "kind": "db", "tools": "PostgreSQL, MySQL, MongoDB, Redis, Cassandra", "x": 600, "y": 60, "note": "One of the existing shards." }, { "id": "s2", "label": "Shard 2", "kind": "db", "tools": "PostgreSQL, MySQL, MongoDB, Redis, Cassandra", "x": 600, "y": 165, "note": "One of the existing shards." }, { "id": "s3", "label": "Shard 3", "kind": "db", "tools": "PostgreSQL, MySQL, MongoDB, Redis, Cassandra", "x": 600, "y": 270, "note": "One of the existing shards." }, { "id": "s4", "label": "Shard 4", "kind": "db", "tools": "PostgreSQL, MySQL, MongoDB, Redis, Cassandra", "x": 600, "y": 375, "note": "One of the existing shards." }, { "id": "s5", "label": "Shard 5 (new)", "kind": "db", "tools": "PostgreSQL, MySQL, MongoDB, Redis, Cassandra", "x": 600, "y": 480, "note": "The shard being added. It starts empty and must receive its share of the keys." }, { "id": "mig", "label": "Migration job", "kind": "worker", "tools": "Vitess VReplication, gh-ost-style copiers, Redis Cluster slot migration, a custom backfill with change data capture", "x": 860, "y": 270, "note": "Copies data to its new shard in the background, throttled so live traffic doesn't suffer, then keeps the copy up to date until the switch." }], "chapters": 1 }, "saga": { "id": "saga", "title": "Sagas and compensation", "stage": "distributed", "focus": "Local transactions, undo steps, orchestration and choreography", "lab": "saga", "icon": "service", "summary": "A **saga** keeps a multi-service operation consistent without a distributed transaction. It is a sequence of **local transactions**, one per service, each committed on its own. If a later step fails, the saga runs **compensations** for the steps already done, in reverse order: release the stock, refund the card, cancel the order. Steps are driven either by an **orchestrator** that tells each service what to do, or by **choreography**, where each service reacts to the previous one's event.", "analogy": "Booking a trip yourself: flight, then hotel, then car. Each booking is confirmed on its own. If the car hire falls through and the trip is off, you do not get to rewind time: you cancel the hotel and request a refund for the flight, in that order. Some things, like the email telling your friends you are coming, cannot be cancelled, only followed by an apology, so you send it last.", "edge": [["client", "orch"], ["orch", "ord"], ["orch", "stock"], ["orch", "pay"], ["orch", "courier"], ["orch", "mail"], ["ord", "bus"], ["stock", "bus"], ["pay", "bus"], ["bus", "mail"]], "node": [{ "id": "client", "label": "Shopper", "kind": "client", "tools": "A web shop or mobile app", "x": 90, "y": 260, "note": 'Places an order. Gets "order received" at once, and the final result when the saga ends.' }, { "id": "orch", "label": "Order saga (orchestrator)", "kind": "service", "tools": "Temporal, AWS Step Functions, Camunda, Netflix Conductor, or a state machine in the orders service", "x": 290, "y": 260, "note": "Knows the steps and their compensations, and keeps the saga's state durably so it can continue after a crash." }, { "id": "ord", "label": "Orders service", "kind": "service", "tools": "Its own PostgreSQL database", "x": 520, "y": 80, "note": "Creates the order as pending, and confirms or cancels it at the end." }, { "id": "stock", "label": "Stock service", "kind": "service", "tools": "Its own database of stock levels", "x": 780, "y": 110, "note": "Reserves items; its compensation releases them." }, { "id": "pay", "label": "Payments service", "kind": "service", "tools": "Wraps Stripe or Adyen; its own ledger database", "x": 800, "y": 300, "note": "Charges the card; its compensation refunds it, which is a new transaction, not an erasure." }, { "id": "courier", "label": "Courier company", "kind": "ext", "tools": "A carrier's booking API", "x": 700, "y": 450, "note": "An outside system that books a pickup. It can refuse, for example when no slot is free." }, { "id": "mail", "label": "Email service", "kind": "worker", "tools": "Amazon SES, SendGrid, Postmark", "x": 330, "y": 450, "note": "Sends the confirmation. An email cannot be unsent, so this step should come last." }, { "id": "bus", "label": "Event bus", "kind": "queue", "tools": "Kafka, Amazon SNS + SQS, RabbitMQ", "x": 560, "y": 270, "note": "Used by choreography: services publish what they did, and others react." }], "chapters": 1 }, "scaling": { "id": "scaling", "title": "Vertical and horizontal scaling", "stage": "scale", "focus": "Bigger machine or more machines, and why stateless wins", "icon": "service", "summary": "When traffic outgrows one server you have two moves. Scale up: buy a bigger machine. Scale out: add more machines and spread the work. Scaling up is simple but has a ceiling and one point of failure; scaling out has no ceiling but needs servers that keep no private state.", "analogy": "A bakery with a queue out the door. You can buy a bigger oven (scale up): easy, but there is a biggest oven money can buy, and if it breaks the shop closes. Or you can open more counters with ordinary ovens (scale out): you need someone to direct customers, and every counter must use the same recipe book, but you can keep adding counters.", "edge": [["client", "app"], ["client", "lb"], ["lb", "app"], ["app", "db"]], "node": [{ "id": "client", "label": "Users", "kind": "client", "tools": "Browsers and apps", "x": 90, "y": 260, "note": "More users every month. Traffic also peaks in the evening at about three times the daily average." }, { "id": "lb", "label": "Load balancer", "kind": "lb", "tools": "AWS ALB, NGINX, HAProxy", "x": 330, "y": 420, "note": "Needed once there is more than one server: it spreads requests across them and skips broken ones." }, { "id": "app", "label": "App servers", "kind": "service", "tools": "EC2 or GCE instances, Kubernetes pods; autoscaling groups add and remove them", "x": 580, "y": 260, "note": "Runs our code. One copy at first; later several identical, **stateless** copies, so any of them can answer any request." }, { "id": "db", "label": "Database", "kind": "db", "tools": "PostgreSQL, MySQL, Amazon RDS", "x": 840, "y": 260, "note": "Holds the data. It is harder to scale out than app servers, because data must stay in one consistent place; that is what replication and sharding are for." }], "chapters": 1 }, "search": { "id": "search", "title": "Search and inverted indexes", "stage": "data", "focus": "How full-text search finds words fast", "lab": "search", "icon": "search", "summary": "Finding posts that contain some words cannot use a normal database index, and scanning every post is hopeless at scale. Search engines build an inverted index: for every word, the list of documents that contain it, like the index at the back of a book. A query looks up each word's list and intersects them, then ranks the matches by relevance. Words are normalised first, so `Running` finds `run`.", "analogy": "The index at the back of a cookbook. To find recipes with both garlic and lemon, you do not read every page: you look up `garlic` (pages 12, 40, 88), look up `lemon` (40, 61, 88) and see that pages 40 and 88 have both.", "edge": [["client", "api"], ["api", "es"], ["db", "cdc"], ["cdc", "es"], ["api", "db"]], "node": [{ "id": "client", "label": "Search box", "kind": "client", "tools": "Web and mobile apps", "x": 90, "y": 260, "note": "A user types `red running shoes` and expects results in a blink, best first." }, { "id": "api", "label": "Search API", "kind": "service", "tools": "Any backend", "x": 320, "y": 260, "note": "Turns the user's text into a search query and fetches the matching posts' details." }, { "id": "db", "label": "Posts DB", "kind": "db", "tools": "PostgreSQL, MySQL", "x": 600, "y": 80, "note": "The source of truth for posts. Great at lookups by ID; hopeless at `which posts contain these words` over a billion rows." }, { "id": "cdc", "label": "Change stream", "kind": "stream", "tools": "Debezium, Kafka, DynamoDB Streams", "x": 860, "y": 160, "note": "Every new or edited post is published as an event, so the search index can be updated within seconds." }, { "id": "es", "label": "Search index", "kind": "search", "tools": "Elasticsearch, OpenSearch, Apache Solr, Typesense, Postgres full-text for small cases", "x": 640, "y": 420, "note": "An **inverted index**: word → list of post IDs (and positions), split into shards across machines." }], "chapters": 1 }, "serverless": { "id": "serverless", "title": "Serverless functions", "stage": "cloud", "focus": "Paying per request, scaling to zero, and the price of cold starts", "lab": "fn", "icon": "worker", "summary": "With **serverless functions** (AWS Lambda, Google Cloud Run functions, Azure Functions) you upload code and the platform runs it per request or event, scaling from zero to thousands of copies and billing per request and per millisecond of compute. No servers to patch or size. The trade-offs: **cold starts** when a new instance has to start, limits on run time and memory, more care with database connections, and a price per unit of work that beats always-on servers at **low or spiky** traffic but loses at **steady, high** traffic.", "analogy": "Taxis versus owning a car. For a few trips a month a taxi is far cheaper: you pay per ride and nothing when you stay home. If you drive all day every day, owning the car wins. And when you call a taxi in a quiet village, you wait for one to come out.", "edge": [["client", "gw"], ["gw", "fn"], ["fn", "db"], ["queue", "fn"], ["fn", "proxy"], ["proxy", "db"]], "node": [{ "id": "client", "label": "Clients", "kind": "client", "tools": "Browsers, apps, webhooks", "x": 90, "y": 200, "note": "Make requests that trigger the function." }, { "id": "gw", "label": "API gateway / function URL", "kind": "gateway", "tools": "Amazon API Gateway, Lambda function URLs, Google Cloud Run", "x": 300, "y": 200, "note": "Receives HTTP requests and invokes the function." }, { "id": "queue", "label": "Events (queue, uploads, schedule)", "kind": "queue", "tools": "SQS, S3 events, EventBridge schedules, Pub/Sub", "x": 300, "y": 420, "note": "Functions also run on events: a message, a new file, a timer." }, { "id": "fn", "label": "Function instances (0-1000s)", "kind": "worker", "tools": "AWS Lambda, Azure Functions, Google Cloud Run functions", "x": 530, "y": 300, "note": "Each instance handles one request at a time (on Lambda). The platform starts more as needed and removes idle ones." }, { "id": "proxy", "label": "Connection pooler", "kind": "service", "tools": "Amazon RDS Proxy, PgBouncer", "x": 720, "y": 420, "optional": true, "note": "Lets thousands of short-lived function instances share a few database connections." }, { "id": "db", "label": "Database", "kind": "db", "tools": "DynamoDB, PostgreSQL, Aurora Serverless", "x": 760, "y": 200, "note": "Must cope with however many function instances the platform starts." }], "chapters": 1 }, "service-discovery": { "id": "service-discovery", "title": "Service discovery", "stage": "distributed", "focus": "Registries, heartbeats, DNS and finding healthy instances", "lab": "discovery", "icon": "dns", "summary": "In a fleet that autoscales, deploys and crashes, the addresses of a service's instances change all the time. **Service discovery** is how a caller finds a healthy instance right now. Instances **register** themselves (or are registered by the platform) and prove they are alive with **heartbeats** or health checks. Callers either look up the list themselves (**client-side** discovery) or call one stable name, a load balancer or DNS name, that does it for them (**server-side** discovery).", "analogy": "A hospital switchboard. Doctors sign in when their shift starts and the switchboard notes which are on duty. If a doctor's pager stops answering for a while, they are marked away. Callers never memorise pager numbers: they ask the switchboard for whoever is on duty in cardiology, or ask to be put through.", "edge": [["caller", "reg"], ["o1", "reg"], ["o2", "reg"], ["o3", "reg"], ["caller", "o1"], ["caller", "o2"], ["caller", "o3"], ["caller", "lb"], ["lb", "o1"], ["lb", "o2"], ["lb", "o3"], ["lb", "reg"]], "node": [{ "id": "caller", "label": "Checkout service", "kind": "service", "tools": "Any service: Spring Boot with Spring Cloud, a Go service with a Consul client, a pod in Kubernetes", "x": 110, "y": 260, "note": "Needs to call the orders service, but does not know in advance where its instances are." }, { "id": "reg", "label": "Service registry", "kind": "dns", "tools": "Consul, etcd, Eureka, ZooKeeper, Kubernetes Endpoints, AWS Cloud Map", "x": 380, "y": 80, "note": "Keeps the current list of instances for each service and their health. Usually runs on a consensus store (Raft) so it stays correct when one registry server fails." }, { "id": "lb", "label": "Load balancer / DNS name", "kind": "lb", "tools": "A Kubernetes Service (kube-proxy), AWS internal ALB, Envoy, CoreDNS", "x": 380, "y": 440, "note": "Server-side discovery: callers use one stable name like `orders.internal`, and this part keeps the instance list and picks one." }, { "id": "o1", "label": "Orders 1", "kind": "service", "tools": "An orders service instance: a VM, container or pod", "x": 700, "y": 110, "note": "One instance of the orders service. It registers on start, sends heartbeats, and deregisters on a clean shutdown." }, { "id": "o2", "label": "Orders 2", "kind": "service", "tools": "An orders service instance: a VM, container or pod", "x": 780, "y": 260, "note": "Another instance. Its address (10.0.4.27:8080, say) changes whenever it is replaced." }, { "id": "o3", "label": "Orders 3", "kind": "service", "tools": "An orders service instance: a VM, container or pod", "x": 700, "y": 420, "note": "Another instance, perhaps started a minute ago by autoscaling." }], "chapters": 1 }, "sharding": { "id": "sharding", "title": "Sharding", "stage": "data", "focus": "Splitting data across machines, and hot keys", "lab": "shard", "icon": "db", "summary": "When one database can no longer hold all the data or take all the writes, you split the data into pieces called shards and put each on its own machine. A shard key, such as the user ID, decides which shard each row lives on. A good key spreads data and traffic evenly and keeps each request on one shard; a bad one creates hot shards and queries that must ask every shard.", "analogy": "A library that outgrew its building. It opens four branches and splits the books by the first letter of the author's surname. Readers who know the author go straight to one branch. But if the split is by year of publication, every reader wants this year's books and one branch is packed while the others are empty.", "edge": [["client", "router"], ["router", "s1"], ["router", "s2"], ["router", "s3"]], "node": [{ "id": "client", "label": "App servers", "kind": "client", "tools": "Any backend", "x": 90, "y": 260, "note": "40,000 writes a second and 4 TB of user data: more than one database server can take." }, { "id": "router", "label": "Shard router", "kind": "gateway", "tools": "Vitess, Citus, MongoDB mongos, or a library in the app", "x": 340, "y": 260, "note": "Knows the rule: `shard = hash(user_id) mod 3`. Sends each query to the shard that holds the key, or to all shards if the query has no key." }, { "id": "s1", "label": "Shard 1", "kind": "db", "tools": "A PostgreSQL or MySQL server (with its own replicas)", "x": 640, "y": 80, "note": "Holds about a third of the users. Each shard is a full database with its own replicas." }, { "id": "s2", "label": "Shard 2", "kind": "db", "tools": "A PostgreSQL or MySQL server (with its own replicas)", "x": 640, "y": 260, "note": "Another third." }, { "id": "s3", "label": "Shard 3", "kind": "db", "tools": "A PostgreSQL or MySQL server (with its own replicas)", "x": 640, "y": 440, "note": "The last third." }], "chapters": 1 }, "slos": { "id": "slos", "title": "SLIs, SLOs and error budgets", "stage": "reliable", "focus": "Deciding how reliable is reliable enough, and spending the rest", "lab": "budget", "icon": "service", "summary": '"As reliable as possible" is not a target: every extra nine costs more and slows change. Teams instead pick an **SLI** (what to measure, such as the share of checkout requests that succeed in under 500 ms), set an **SLO** (the target, such as 99.9% over 30 days) and treat the gap to 100% as an **error budget**: room for releases, experiments and maintenance. When the budget runs out, the team slows down and fixes reliability. An **SLA** is the contract with customers, set looser than the SLO.', "analogy": "A train company promising 99% of trains arrive within five minutes. That figure is honest about late trains, and it tells the engineers how much lateness they can spend on track works this month. Promise 100% and no maintenance can ever be scheduled.", "edge": [["users", "lb"], ["lb", "api"], ["api", "db"], ["api", "pay"], ["lb", "mon"], ["mon", "team"], ["team", "api"]], "node": [{ "id": "users", "label": "Customers", "kind": "client", "tools": "Browsers, mobile apps", "x": 90, "y": 260, "note": "What they experience is what an SLI should measure: did my request work, and was it fast enough?" }, { "id": "lb", "label": "Load balancer", "kind": "lb", "tools": "AWS ALB, NGINX, Envoy", "x": 290, "y": 260, "note": "Sees every request and its status and latency: a good place to measure the SLI from, close to the user." }, { "id": "api", "label": "Checkout API", "kind": "service", "tools": "Any API server", "x": 500, "y": 160, "note": "The service the SLO is about." }, { "id": "db", "label": "Database", "kind": "db", "tools": "PostgreSQL, MySQL", "x": 720, "y": 90, "note": "A dependency. If it is 99.95% available, the checkout API can't be more than that." }, { "id": "pay", "label": "Payment provider", "kind": "ext", "tools": "Stripe, Adyen, a bank gateway", "x": 720, "y": 260, "note": "Another dependency in the same path. Availabilities in a row multiply." }, { "id": "mon", "label": "Monitoring", "kind": "service", "tools": "Prometheus, Grafana, Datadog, CloudWatch, Google Cloud Monitoring", "x": 500, "y": 420, "note": "Counts good and total requests, computes the SLI over the window, and alerts when the budget burns too fast." }, { "id": "team", "label": "On-call team", "kind": "client", "tools": "PagerDuty, Opsgenie", "x": 820, "y": 420, "note": "Gets paged when the error budget is burning fast enough to matter, not for every blip." }], "chapters": 1 }, "stream-processing": { "id": "stream-processing", "title": "Stream processing", "stage": "async", "focus": "Counting events in time windows as they arrive", "icon": "stream", "lab": "window", "summary": "Some questions need answers while the data is still arriving: how many clicks did each ad get this minute, which videos are trending now, is this card being used in two countries at once. A stream processor reads events from a log as they come, keeps running counts in memory, and writes a result for each time window. The hard parts are events that arrive late and machines that crash halfway through.", "analogy": "A teller counting cash at a busy bank. Every hour she writes the total in the ledger and starts a new pile. Sometimes a cheque dated 10:55 is handed in at 11:10, so she leaves the 10:00 page open a little while before she closes it. If she faints, a colleague starts from her last written total, not from zero.", "edge": [["phones", "api"], ["api", "log"], ["log", "proc"], ["proc", "olap"], ["olap", "dash"], ["log", "archive"], ["archive", "olap"]], "node": [{ "id": "phones", "label": "Ad viewers' phones", "kind": "client", "tools": "Web pages and apps showing ads", "x": 90, "y": 260, "note": "Each click carries the **time it happened** on the phone. Phones on a train may send it a minute later." }, { "id": "api", "label": "Click API", "kind": "service", "tools": "Our service behind a load balancer", "x": 290, "y": 260, "note": "Checks the click, gives it a unique **click_id**, writes it to the log and answers in a few milliseconds. It does no counting." }, { "id": "log", "label": "Click log", "kind": "stream", "tools": "Apache Kafka, Amazon Kinesis, Redpanda", "x": 490, "y": 260, "note": "An append-only log split into partitions. Keeps every click for 7 days, so anything can be read again." }, { "id": "proc", "label": "Stream processor", "kind": "worker", "tools": "Apache Flink, Kafka Streams, Spark Structured Streaming", "x": 700, "y": 140, "note": "Keeps a running count per **ad and minute** in memory, and saves a **checkpoint** of those counts with its log position every 10 seconds." }, { "id": "olap", "label": "Counts store", "kind": "db", "tools": "ClickHouse, Apache Druid, Apache Pinot", "x": 700, "y": 400, "note": "Holds one row per ad per minute. Fast at summing millions of rows for a dashboard." }, { "id": "dash", "label": "Advertisers", "kind": "client", "tools": "Our dashboard in the browser", "x": 900, "y": 400, "note": "Advertisers watch their clicks per minute and pay by them." }, { "id": "archive", "label": "Raw click archive", "kind": "store", "tools": "Amazon S3 with Parquet files, read by Spark", "x": 490, "y": 440, "note": "Every raw click, kept for years. A nightly batch job recounts from here to check the live numbers." }], "chapters": 1 }, "sync-async": { "id": "sync-async", "title": "Synchronous and asynchronous calls", "stage": "lifecycle", "focus": "Wait for the answer, or hand the work off: speed, coupling and failure", "lab": "syncasync", "icon": "queue", "summary": "When one part of a system needs another, it can **wait** for the answer (synchronous) or **hand the work off** and carry on (asynchronous). Synchronous calls are simple and give an immediate answer, but every call adds its time to the user's wait and its outages to yours. Asynchronous calls, usually through a queue or event stream, keep the user's request fast and survive the other side being down, at the cost of answers that arrive later and more moving parts.", "analogy": 'Phoning a shop to ask if a sofa is in stock: you stay on the line until they answer (synchronous). Ordering it and getting an email when it ships: you get on with your day and the shop works in its own time (asynchronous). You would never want to stay on the phone until the sofa is delivered; but you also would not want to be told "order placed" without knowing if your card was charged.', "edge": [["client", "checkout"], ["checkout", "pay"], ["checkout", "stock"], ["checkout", "queue"], ["queue", "email"], ["queue", "stats"]], "node": [{ "id": "client", "label": "Shopper", "kind": "client", "tools": "Web and mobile checkout", "x": 90, "y": 260, "note": "Presses Pay and waits for the screen to say what happened." }, { "id": "checkout", "label": "Checkout service", "kind": "service", "tools": "Any web service", "x": 320, "y": 260, "note": "Decides which calls it must wait for and which it can hand off." }, { "id": "pay", "label": "Payment provider", "kind": "ext", "tools": "Stripe, Adyen, PayPal", "x": 580, "y": 80, "note": "About 300 ms. The shopper must know the result, so checkout waits for it." }, { "id": "stock", "label": "Stock service", "kind": "service", "tools": "Internal service", "x": 580, "y": 230, "note": 'Reserves the items. Fast, and needed before saying "ordered".' }, { "id": "queue", "label": "Queue", "kind": "queue", "tools": "Amazon SQS, RabbitMQ, Kafka, Google Pub/Sub", "x": 580, "y": 400, "note": "Accepts a message in a few milliseconds and keeps it safe until a worker takes it." }, { "id": "email", "label": "Email worker", "kind": "worker", "tools": "A worker calling an email provider such as Amazon SES or SendGrid", "x": 840, "y": 330, "note": "Sends the receipt. Takes about 800 ms and is sometimes down." }, { "id": "stats", "label": "Analytics worker", "kind": "worker", "tools": "A worker writing to a data warehouse", "x": 840, "y": 470, "note": "Records the sale for reports. Nobody is waiting for it." }], "chapters": 1 }, "transactions": { "id": "transactions", "title": "Transactions and locks", "stage": "data", "focus": "ACID, double booking and how to prevent it", "lab": "txn", "icon": "db", "summary": "A transaction groups several reads and writes so they behave as one: all or nothing, and safe from other users working at the same time. Without care, two requests that each look correct can interleave and sell the same seat twice. Row locks, version checks and conditional updates are the everyday tools that stop it.", "analogy": "Two people booking the last table at a restaurant by phone, with two staff answering. Both staff look at the book, see the table is free, and both write a name in. The fix is simple: whoever picks up the pen first holds the book until they finish writing, or the second writer checks the line is still empty as they write.", "edge": [["alice", "app"], ["bob", "app"], ["app", "db"]], "node": [{ "id": "alice", "label": "Alice", "kind": "client", "tools": "A phone", "x": 90, "y": 120, "note": "Presses Buy on seat 12A." }, { "id": "bob", "label": "Bob", "kind": "client", "tools": "A laptop", "x": 90, "y": 400, "note": "Presses Buy on seat 12A at the same moment." }, { "id": "app", "label": "Booking service", "kind": "service", "tools": "Two copies of any backend, each handling one buyer", "x": 400, "y": 260, "note": "Runs the booking code for each buyer in parallel. Each copy is correct on its own." }, { "id": "db", "label": "seats table", "kind": "db", "tools": "PostgreSQL, MySQL", "x": 760, "y": 260, "note": "One row per seat. Seat 12A: owner = NULL (free). The database is where races are won or lost." }], "chapters": 1 }, "transport": { "id": "transport", "title": "TCP, UDP, QUIC and TLS", "stage": "foundations", "focus": "Reliable or fast, encrypted or not: what each handshake costs", "lab": "transport", "icon": "lb", "summary": "Packets on their own get lost and arrive out of order. A **transport protocol** decides what to do about it. **TCP** gives a reliable, ordered stream of bytes, at the price of a handshake and waiting for lost packets. **UDP** just sends packets and lets the application cope. **QUIC** is built on UDP but gives reliable streams that do not hold each other up, with encryption built in. **TLS** encrypts and proves the server's identity; it is the S in HTTPS.", "analogy": "TCP is a phone call to dictate a letter: you first agree you can hear each other, and if a word is garbled you say it again before moving on. UDP is shouting announcements across a station: fast, and if someone misses one, the next one is coming anyway. TLS is first checking the other person's ID and agreeing a secret code that eavesdroppers cannot read.", "edge": [["client", "edge"], ["edge", "app"], ["client", "voice"]], "node": [{ "id": "client", "label": "Phone", "kind": "client", "tools": "Any browser or app; the operating system implements TCP and UDP", "x": 90, "y": 260, "note": "Opens connections. For HTTPS it first needs a TCP (or QUIC) connection, then a TLS session on top." }, { "id": "edge", "label": "Load balancer (TLS)", "kind": "lb", "tools": "AWS ALB or NLB, NGINX, Envoy, Cloudflare", "x": 400, "y": 160, "note": "Ends the encrypted connection: holds the certificate and private key, decrypts, and forwards the request inside the data centre." }, { "id": "app", "label": "App server", "kind": "service", "tools": "Any web framework", "x": 750, "y": 160, "note": "Receives plain HTTP from the load balancer over a private network (or re-encrypted, for zero-trust setups)." }, { "id": "voice", "label": "Voice relay (UDP)", "kind": "stream", "tools": "WebRTC media servers, TURN relays, game servers", "x": 400, "y": 400, "note": "Live audio and games send small packets many times a second over UDP. A packet that is late is useless, so it is never resent." }], "chapters": 1 }, "unique-ids": { "id": "unique-ids", "title": "Unique ID generation", "stage": "data", "focus": "Auto-increment, UUIDs and time-ordered IDs", "lab": "ids", "icon": "service", "summary": "Every post, order and message needs an ID that no other record will ever get. With one database, an auto-increment counter does it. With many servers and shards, a single counter becomes a bottleneck and a single point of failure. Random UUIDs need no coordination but are large and unordered. Time-ordered IDs like Snowflake pack a timestamp, a server number and a sequence into 64 bits: unique, compact and sortable.", "analogy": "Numbering tickets at a festival with several entrances. One roll of numbered tickets at one gate is simple but makes a queue. Giving each gate its own roll starting at 1 makes duplicates. Writing `gate number, time, then a counter` on each ticket gives every gate its own space, and the numbers still go up through the day.", "edge": [["client", "app1"], ["client", "app2"], ["app1", "db"], ["app2", "db"], ["app1", "zk"], ["app2", "zk"]], "node": [{ "id": "client", "label": "Users", "kind": "client", "tools": "Apps creating posts", "x": 90, "y": 260, "note": "Create 100,000 posts a second at peak, across the world." }, { "id": "app1", "label": "Server A", "kind": "service", "tools": "An app server with an ID library", "x": 360, "y": 120, "note": "Machine ID 1. Makes IDs locally, without asking anyone." }, { "id": "app2", "label": "Server B", "kind": "service", "tools": "An app server with an ID library", "x": 360, "y": 400, "note": "Machine ID 2. Same code, different machine ID." }, { "id": "db", "label": "Posts (sharded)", "kind": "db", "tools": "Sharded MySQL, Cassandra", "x": 680, "y": 260, "note": "Many shards. A per-shard auto-increment would give the same number on every shard." }, { "id": "zk", "label": "Machine ID registry", "kind": "service", "tools": "ZooKeeper, etcd, or a config value per deployment", "x": 860, "y": 80, "note": "Hands each server a unique machine number (0 to 1,023) when it starts. Asked once, not per ID." }], "chapters": 1 } };
lrLight2(SD_CONCEPTS, ["api-styles"], ["learn", "sim", "play"], "sd-c-0");
lrLight2(SD_CONCEPTS, ["auth-sessions"], ["learn", "sim", "play"], "sd-c-1");
lrLight2(SD_CONCEPTS, ["authorization"], ["learn", "sim", "play"], "sd-c-2");
lrLight2(SD_CONCEPTS, ["autoscaling"], ["learn", "sim", "play"], "sd-c-3");
lrLight2(SD_CONCEPTS, ["backpressure"], ["learn", "sim", "play"], "sd-c-4");
lrLight2(SD_CONCEPTS, ["bloom-filters"], ["learn", "sim", "play"], "sd-c-5");
lrLight2(SD_CONCEPTS, ["caching"], ["learn", "sim", "play"], "sd-c-6");
lrLight2(SD_CONCEPTS, ["cap"], ["learn", "sim", "play"], "sd-c-7");
lrLight2(SD_CONCEPTS, ["capacity"], ["learn", "sim", "play"], "sd-c-8");
lrLight2(SD_CONCEPTS, ["cdn"], ["learn", "sim", "play"], "sd-c-9");
lrLight2(SD_CONCEPTS, ["client-server"], ["learn", "sim", "play"], "sd-c-10");
lrLight2(SD_CONCEPTS, ["connection-pooling"], ["learn", "sim", "play"], "sd-c-11");
lrLight2(SD_CONCEPTS, ["consistency-models"], ["learn", "sim", "play"], "sd-c-12");
lrLight2(SD_CONCEPTS, ["consistent-hashing"], ["learn", "sim", "play"], "sd-c-13");
lrLight2(SD_CONCEPTS, ["containers"], ["learn", "sim", "play"], "sd-c-14");
lrLight2(SD_CONCEPTS, ["cost"], ["learn", "sim", "play"], "sd-c-15");
lrLight2(SD_CONCEPTS, ["cqrs"], ["learn", "sim", "play"], "sd-c-16");
lrLight2(SD_CONCEPTS, ["databases"], ["learn", "sim", "play"], "sd-c-17");
lrLight2(SD_CONCEPTS, ["delivery-guarantees"], ["learn", "sim", "play"], "sd-c-18");
lrLight2(SD_CONCEPTS, ["deployments"], ["learn", "sim", "play"], "sd-c-19");
lrLight2(SD_CONCEPTS, ["disaster-recovery"], ["learn", "sim", "play"], "sd-c-20");
lrLight2(SD_CONCEPTS, ["distributed-locks"], ["learn", "sim", "play"], "sd-c-21");
lrLight2(SD_CONCEPTS, ["distributed-transactions"], ["learn", "sim", "play"], "sd-c-22");
lrLight2(SD_CONCEPTS, ["dns"], ["learn", "sim", "play"], "sd-c-23");
lrLight2(SD_CONCEPTS, ["event-sourcing"], ["learn", "sim", "play"], "sd-c-24");
lrLight2(SD_CONCEPTS, ["fault-tolerance"], ["learn", "sim", "play"], "sd-c-25");
lrLight2(SD_CONCEPTS, ["geospatial"], ["learn", "sim", "play"], "sd-c-26");
lrLight2(SD_CONCEPTS, ["handshakes"], ["learn", "sim", "play"], "sd-c-27");
lrLight2(SD_CONCEPTS, ["http-apis"], ["learn", "sim", "play"], "sd-c-28");
lrLight2(SD_CONCEPTS, ["http-versions"], ["learn", "sim", "play"], "sd-c-29");
lrLight2(SD_CONCEPTS, ["idempotency"], ["learn", "sim", "play"], "sd-c-30");
lrLight2(SD_CONCEPTS, ["indexing"], ["learn", "sim", "play"], "sd-c-31");
lrLight2(SD_CONCEPTS, ["inside-a-server"], ["learn", "sim", "play"], "sd-c-32");
lrLight2(SD_CONCEPTS, ["job-scheduling"], ["learn", "sim", "play"], "sd-c-33");
lrLight2(SD_CONCEPTS, ["kubernetes"], ["learn", "sim", "play"], "sd-c-34");
lrLight2(SD_CONCEPTS, ["latency"], ["learn", "sim", "play"], "sd-c-35");
lrLight2(SD_CONCEPTS, ["load-balancing"], ["learn", "sim", "play"], "sd-c-36");
lrLight2(SD_CONCEPTS, ["microservices"], ["learn", "sim", "play"], "sd-c-37");
lrLight2(SD_CONCEPTS, ["multi-region"], ["learn", "sim", "play"], "sd-c-38");
lrLight2(SD_CONCEPTS, ["multi-tenancy"], ["learn", "sim", "play"], "sd-c-39");
lrLight2(SD_CONCEPTS, ["network-security"], ["learn", "sim", "play"], "sd-c-40");
lrLight2(SD_CONCEPTS, ["networking"], ["learn", "sim", "play"], "sd-c-41");
lrLight2(SD_CONCEPTS, ["object-storage"], ["learn", "sim", "play"], "sd-c-42");
lrLight2(SD_CONCEPTS, ["observability"], ["learn", "sim", "play"], "sd-c-43");
lrLight2(SD_CONCEPTS, ["outbox-cdc"], ["learn", "sim", "play"], "sd-c-44");
lrLight2(SD_CONCEPTS, ["proxies"], ["learn", "sim", "play"], "sd-c-45");
lrLight2(SD_CONCEPTS, ["pubsub"], ["learn", "sim", "play"], "sd-c-46");
lrLight2(SD_CONCEPTS, ["queues"], ["learn", "sim", "play"], "sd-c-47");
lrLight2(SD_CONCEPTS, ["raft"], ["learn", "sim", "play"], "sd-c-48");
lrLight2(SD_CONCEPTS, ["rate-limiting"], ["learn", "sim", "play"], "sd-c-49");
lrLight2(SD_CONCEPTS, ["realtime"], ["learn", "sim", "play"], "sd-c-50");
lrLight2(SD_CONCEPTS, ["regions-zones"], ["learn", "sim", "play"], "sd-c-51");
lrLight2(SD_CONCEPTS, ["replication"], ["learn", "sim", "play"], "sd-c-52");
lrLight2(SD_CONCEPTS, ["request-journeys"], ["learn", "sim", "play"], "sd-c-53");
lrLight2(SD_CONCEPTS, ["request-lifecycle"], ["learn", "sim", "play"], "sd-c-54");
lrLight2(SD_CONCEPTS, ["resharding"], ["learn", "sim", "play"], "sd-c-55");
lrLight2(SD_CONCEPTS, ["saga"], ["learn", "sim", "play"], "sd-c-56");
lrLight2(SD_CONCEPTS, ["scaling"], ["learn", "sim", "play"], "sd-c-57");
lrLight2(SD_CONCEPTS, ["search"], ["learn", "sim", "play"], "sd-c-58");
lrLight2(SD_CONCEPTS, ["serverless"], ["learn", "sim", "play"], "sd-c-59");
lrLight2(SD_CONCEPTS, ["service-discovery"], ["learn", "sim", "play"], "sd-c-60");
lrLight2(SD_CONCEPTS, ["sharding"], ["learn", "sim", "play"], "sd-c-61");
lrLight2(SD_CONCEPTS, ["slos"], ["learn", "sim", "play"], "sd-c-62");
lrLight2(SD_CONCEPTS, ["stream-processing"], ["learn", "sim", "play"], "sd-c-63");
lrLight2(SD_CONCEPTS, ["sync-async"], ["learn", "sim", "play"], "sd-c-64");
lrLight2(SD_CONCEPTS, ["transactions"], ["learn", "sim", "play"], "sd-c-65");
lrLight2(SD_CONCEPTS, ["transport"], ["learn", "sim", "play"], "sd-c-66");
lrLight2(SD_CONCEPTS, ["unique-ids"], ["learn", "sim", "play"], "sd-c-67");

// src/js/12b-focus.js
var sdUI = { panel: store2.get("lr.sd.panel") !== "0", focus: store2.get("lr.sd.focus") === "1", drawer: false, drCat: null, q: "" };
function sdDrawerHtml(ri, ready, isC) {
  return `<div class="sd-scrim" id="sd-scrim" hidden></div>
  <aside class="sd-drawer" id="sd-drawer" aria-label="Switch topic" hidden>
    <div class="sd-dr-top"><b>Switch topic</b><button type="button" class="ghost ws-btn" id="sd-dr-x" aria-label="Close the topic list">Close</button></div>
    <div class="seg-tabs sd-dr-cats" role="tablist" aria-label="Topic type"><button role="tab" data-drcat="concepts">Concepts</button><button role="tab" data-drcat="problems">Design problems</button></div>
    <input type="search" class="sd-dr-q" id="sd-dr-q" placeholder="Find a topic" aria-label="Find a topic" autocomplete="off">
    <nav class="sd-dr-list" id="sd-dr-list" aria-label="Topics"></nav>
    <div class="sd-dr-foot lr-pn">
      <button type="button" class="lr-pn-b" id="sd-prev" ${ri > 0 ? "" : "disabled"} title="${ri > 0 ? esc2(ready[ri - 1].title) : ""}"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg><span>Previous ${isC ? "concept" : "problem"}</span></button>
      <button type="button" class="lr-pn-b" id="sd-next" ${ri < ready.length - 1 ? "" : "disabled"} title="${ri < ready.length - 1 ? esc2(ready[ri + 1].title) : ""}"><span>Next ${isC ? "concept" : "problem"}</span><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>
    </div>
  </aside>`;
}
function sdDrawerList() {
  const cat = sdUI.drCat || sd.cat, q = sdUI.q.trim().toLowerCase(), C = cat === "concepts";
  const D = sdD(), cats = C ? D.cc : D.pc, store_ = C ? SD_CONCEPTS : SD_PROBLEMS;
  const groups = (C ? D.st : D.ps).map((s) => [s.title, cats.filter((c) => c.stage === s.id)]);
  const match = (c) => !q || (c.title + " " + (c.focus || "")).toLowerCase().includes(q);
  const h = groups.map(([t, cs]) => {
    cs = cs.filter(match);
    if (!cs.length) return "";
    return `<h3>${esc2(t)}</h3><ul>` + cs.map((c) => {
      const on = c.id === sd.id, ok = !!store_[c.id];
      return `<li><button type="button" class="sd-dr-item${on ? " on" : ""}" data-drgo="${c.id}" ${ok ? "" : "disabled"} ${on ? 'aria-current="page"' : ""}><span class="sd-i">${cats.indexOf(c) + 1}</span><span class="sd-dr-t">${esc2(c.title)}</span>${on ? '<span class="sd-dr-here">here</span>' : ok ? "" : '<span class="sd-dr-here">soon</span>'}</button></li>`;
    }).join("") + `</ul>`;
  }).join("");
  const box = $("#sd-dr-list");
  if (!box) return;
  box.innerHTML = h || `<p class="sd-dr-none">No topic matches “${esc2(sdUI.q)}”.</p>`;
  document.querySelectorAll("#sd-drawer [data-drcat]").forEach((b) => b.setAttribute("aria-selected", b.dataset.drcat === cat));
  box.querySelectorAll("[data-drgo]:not([disabled])").forEach((b) => b.onclick = () => sdOpen(b.dataset.drgo, 0, cat));
}
function sdTopics(open) {
  const d = $("#sd-drawer"), s = $("#sd-scrim"), b = $("#sd-topics");
  sdUI.drawer = !!open && !!d;
  if (!d) return;
  d.hidden = !sdUI.drawer;
  s.hidden = !sdUI.drawer;
  b.setAttribute("aria-expanded", sdUI.drawer);
  if (sdUI.drawer) {
    const sub = $(".sd-sub");
    d.style.top = s.style.top = (sub ? Math.max(0, sub.getBoundingClientRect().bottom) : 0) + "px";
    sdUI.drCat = sd.cat;
    sdUI.q = "";
    $("#sd-dr-q").value = "";
    sdDrawerList();
    const on = d.querySelector(".sd-dr-item.on");
    if (on) on.scrollIntoView({ block: "center" });
    $("#sd-dr-q").focus({ preventScroll: true });
  } else if (document.activeElement && d.contains(document.activeElement)) b.focus();
}
function sdApplyUI() {
  const root = $("#sd"), inProb = mode === "design" && sd.view === "prob";
  $("#app").classList.toggle("sd-focus", inProb && sdUI.focus);
  if (!root) return;
  root.classList.toggle("sd-nopanel", inProb && !sdUI.panel);
  const p = $("#sd-panel-t"), f = $("#sd-focus-t");
  if (p) p.setAttribute("aria-pressed", sdUI.panel);
  if (f) {
    f.setAttribute("aria-pressed", sdUI.focus);
    f.querySelector("span").textContent = sdUI.focus ? "Exit focus" : "Focus";
  }
}
function sdSetPanel(on) {
  sdUI.panel = !!on;
  store2.set("lr.sd.panel", on ? "1" : "0");
  sdApplyUI();
  sdRefit();
}
function sdSetFocus(on) {
  on = !!on;
  if (on === sdUI.focus) return;
  sdUI.focus = on;
  store2.set("lr.sd.focus", on ? "1" : "0");
  if (on) {
    sdUI.panelBefore = sdUI.panel;
    sdUI.panel = false;
  } else if (sdUI.panelBefore !== void 0) sdUI.panel = sdUI.panelBefore;
  store2.set("lr.sd.panel", sdUI.panel ? "1" : "0");
  sdApplyUI();
  sdRefit();
}
function sdRefit() {
  requestAnimationFrame(() => {
    if (ar.on && $("#ar-canvas")) arDraw(ar.k ? arSeq(sdProb())[ar.k - 1] : null, false);
    else if (!sd.pending && $("#sd-canvas") && sd.mode !== "op" && !(sd.mode === "play" && (sdProb().play || sdProb().lab))) sdGo(sd.k, false);
  });
}
function sdWireFocus() {
  $("#sd-topics").onclick = () => sdTopics(!sdUI.drawer);
  $("#sd-dr-x").onclick = () => sdTopics(false);
  $("#sd-scrim").onclick = () => sdTopics(false);
  $("#sd-dr-q").oninput = (e) => {
    sdUI.q = e.target.value;
    sdDrawerList();
  };
  $("#sd-dr-q").onkeydown = (e) => {
    if (e.key === "Enter") {
      const b = $("#sd-dr-list [data-drgo]:not([disabled])");
      if (b) b.click();
    }
  };
  document.querySelectorAll("#sd-drawer [data-drcat]").forEach((b) => b.onclick = () => {
    sdUI.drCat = b.dataset.drcat;
    sdDrawerList();
  });
  $("#sd-panel-t").onclick = () => sdSetPanel(!sdUI.panel);
  $("#sd-focus-t").onclick = () => sdSetFocus(!sdUI.focus);
  sdUI.drawer = false;
  sdApplyUI();
}
document.addEventListener("keydown", (e) => {
  if (mode !== "design" || sd.view !== "prob" || e.altKey || e.ctrlKey || e.metaKey) return;
  if (e.key === "Escape") {
    if (sdUI.drawer) {
      e.preventDefault();
      sdTopics(false);
    } else if (sdUI.focus && !document.querySelector("#ws-keysbox")) {
      sdSetFocus(false);
    }
    return;
  }
  if (e.target.closest && e.target.closest("input, textarea, select, [contenteditable]")) return;
  const k = e.key.toLowerCase();
  if (k === "t") {
    e.preventDefault();
    sdTopics(!sdUI.drawer);
  } else if (k === "w" && !sdUI.drawer) {
    e.preventDefault();
    sdSetPanel(!sdUI.panel);
  } else if (k === "f" && !sdUI.drawer) {
    e.preventDefault();
    sdSetFocus(!sdUI.focus);
  }
});
lrOn("render:design", () => sdApplyUI());
lrOn("mode", () => sdApplyUI());

// src/js/12c-journey.js
import { $ as $2, RM, esc as esc3, store as store3 } from "lr-shell";
var SD_JOURNEY = [
  ["problem", "Problem", "Understand the problem"],
  ["goals", "Must do", "What the system must do"],
  ["load", "Workload", "Estimate the workload"],
  ["first", "First design", "Build the first design"],
  ["flow", "Watch", "Watch requests flow"],
  ["push", "Push", "Push the traffic"],
  ["improve", "Improve", "Improve the design"],
  ["fail", "Break it", "Break it and recover"],
  ["weigh", "Weigh it", "Weigh speed, reliability and cost"],
  ["defend", "Defend", "Build and defend the final design"]
];
var sdJKey = (id) => "lr.sd.defend." + id;
function sdJDefended(id) {
  try {
    return JSON.parse(store3.get(sdJKey(id)) || "{}");
  } catch (e) {
    return {};
  }
}
function sdJGoals(P, pick) {
  const G = ((P.play || {}).goal || []).map((g, i) => ({ g, i })).filter(({ g }) => pick(g));
  if (!G.length) return "";
  return `<ol class="sd-jgoals">${G.map(({ g }) => `<li>${sdFmt(g.text)}${g.win ? `<span class="sd-mini">${sdFmt(g.win)}</span>` : ""}</li>`).join("")}</ol><button type="button" class="btn sd-jrun" data-jrun="1">${P.sim.some((s) => s.live) ? "Open it in Operate It" : "Open Run it yourself"}</button>`;
}
function sdJFailSims(P) {
  return P.sim.map((s, j) => ({ s, j })).filter(({ s }) => (s.down || []).length || (s.cut || []).length || s.step.some((st2) => (st2.down || []).length || (st2.cut || []).length));
}
function sdJourney(P, W, key) {
  const A = P.arch || {}, R = W.req || {};
  let h = "";
  if (key === "problem") {
    h += `<p class="sd-lead">${sdFmt(P.summary)}</p>`;
    if (P.analogy) h += `<div class="sd-analogy"><b>In everyday terms</b><p>${sdFmt(P.analogy)}</p></div>`;
    if (R.intro) h += `<h3 class="desc-h">Where the difficulty is</h3><p>${sdFmt(R.intro)}</p>`;
    if (R.questions) h += `<h3 class="desc-h">Questions to settle before building</h3><p class="sd-mini">An engineer asks these before drawing anything. Guess the answer, then open each one to see what we assume.</p><div class="sd-qs">` + R.questions.map((x) => `<details><summary><span class="sd-who">Ask</span>${sdFmt(x.q)}</summary><p><span class="sd-who them">We assume</span>${sdFmt(x.a)}</p></details>`).join("") + `</div>`;
  } else if (key === "goals") {
    h += `<p class="sd-lead">Write down what the system must do, then put a number on every quality it needs. Each later decision should point back to one of these lines.</p>`;
    h += `<h3 class="desc-h">What people can do with it</h3>${sdList(R.functional)}`;
    h += `<h3 class="desc-h">The qualities it needs, with numbers</h3><p class="sd-mini">Each target forces something in the design. The right column says what.</p>` + (R.nfr ? `<div class="sd-tbl-wrap"><table class="sd-tbl sd-nfr"><thead><tr><th>Quality</th><th>Target</th><th>What it forces in the design</th></tr></thead><tbody>${R.nfr.map((r) => `<tr><th scope="row">${esc3(r.need)}</th><td class="sd-num">${sdFmt(r.target)}</td><td>${sdFmt(r.drives)}</td></tr>`).join("")}</tbody></table></div>` : sdList(R.nonfunctional));
    if (R.out) h += `<h3 class="desc-h">Left out on purpose</h3><p class="sd-mini">Naming what you are not building keeps the design focused.</p>${sdList(R.out, "muted")}`;
  } else if (key === "load") {
    h += `<p class="sd-lead">Turn the requirements into numbers: requests a second, bytes stored, servers needed. The numbers decide which parts the design needs, and which it does not.</p>`;
    if (R.capacity) h += `<div class="sd-calcs">` + R.capacity.map((c, i) => `<details class="sd-calc"><summary><span class="sd-n">${i + 1}</span>${sdFmt(c.q)}</summary><pre class="sd-code">${esc3(c.calc)}</pre><p class="sd-calc-r"><b>So:</b> ${sdFmt(c.result)}</p></details>`).join("") + `</div><p class="sd-mini">Work each one out on paper first, then open it to check.</p>`;
    if (R.numbers) h += `<h3 class="desc-h">What the numbers tell us</h3>${sdList(R.numbers, "nums")}`;
  } else if (key === "first") {
    h += `<p class="sd-lead">Start with the nouns of the system and the calls people make, then add one part per requirement. Press Watch it on any step to see that part of the design carry a real request.</p>`;
    h += `<h3 class="desc-h">The data it keeps</h3><div class="sd-ents">` + W.entities.map((e) => `<div class="sd-ent"><b>${esc3(e.name)}</b>${e.why ? `<p>${sdFmt(e.why)}</p>` : ""}<div class="sd-tbl-wrap"><table class="sd-tbl sd-fields"><tbody>${(e.field || []).map((f) => `<tr><td><code>${esc3(f.name)}</code></td><td class="sd-type">${esc3(f.type)}</td><td>${sdFmt(f.note || "")}</td></tr>`).join("")}</tbody></table></div></div>`).join("") + `</div>`;
    if (W.store) h += `<h3 class="desc-h">Where the data lives</h3><div class="sd-store"><p><b>${sdFmt(W.store.pick)}</b></p><p>${sdFmt(W.store.why)}</p>${W.store.code ? `<pre class="sd-code">${esc3(W.store.code)}</pre>` : ""}</div>`;
    h += `<h3 class="desc-h">The calls it answers</h3>` + W.api.map((a) => `<div class="sd-api"><div class="sd-ep"><span class="sd-verb v-${a.method.toLowerCase()}">${esc3(a.method)}</span><code>${esc3(a.path)}</code></div>${a.note ? `<p>${sdFmt(a.note)}</p>` : ""}${a.auth ? `<div class="sd-ret"><b>Who can call it:</b> ${sdFmt(a.auth)}</div>` : ""}${a.body ? `${a.response ? '<div class="sd-io">Request</div>' : ""}<pre class="sd-code">${esc3(a.body)}</pre>` : ""}${a.returns ? `<div class="sd-ret">Returns <code>${esc3(a.returns)}</code></div>` : ""}${a.response ? `<pre class="sd-code sd-resp">${esc3(a.response)}</pre>` : ""}${a.errors ? `<div class="sd-io">Errors</div><table class="sd-tbl sd-errs"><tbody>${a.errors.map((x) => `<tr><td><code>${esc3(x.code)}</code></td><td>${sdFmt(x.when)}</td></tr>`).join("")}</tbody></table>` : ""}</div>`).join("");
    h += `<h3 class="desc-h">Build it one requirement at a time</h3>` + W.hld.map((s, i) => `<div class="sd-hld"><div class="sd-hld-h"><span class="sd-n">${i + 1}</span><h3>${esc3(s.title)}</h3></div>${(s.text || []).map((p) => `<p>${sdFmt(p)}</p>`).join("")}${s.sim ? sdWatch(s.sim) : ""}</div>`).join("");
  } else if (key === "flow") {
    h += `<p class="sd-lead">Now send real requests through the design, one hop at a time. Each scenario is a different path; guess what happens before each step, then watch the parts light up.</p><ol class="sd-jsims">` + P.sim.map((s, j2) => `<li><div><b>${esc3(s.title)}</b><p>${sdFmt(s.intro || "")}</p><span class="sd-mini">${s.step.length} steps${s.step.some((st2) => st2.ask) ? ` · ${s.step.filter((st2) => st2.ask).length} guesses` : ""}</span></div><button type="button" class="sd-watch" data-watch="${j2}">Watch it</button></li>`).join("") + `</ol>`;
    h += `<p class="sd-mini">When you have seen every path, open <button type="button" class="link-btn inline" data-jarch="1">the whole architecture</button> to replay them together.</p>`;
  } else if (key === "push") {
    h += `<p class="sd-lead">A design that works for one request can still fall over at peak. Drag the traffic up in the live model, find the part that turns red first, and fix it.</p>`;
    if ((P.play || {}).intro) h += `<p>${sdFmt(P.play.intro)}</p>`;
    h += `<h3 class="desc-h">Goals to reach in the live model</h3>` + (sdJGoals(P, (g) => ("rps" in g || "overload" in g || "p95" in g) && !g.killed && !("cost" in g)) || '<p class="sd-mini">Open Run it yourself and push the traffic slider.</p>');
    const B = (A.risk || []).filter((r) => r.kind === "bottleneck");
    if (B.length) h += `<h3 class="desc-h">Where it strains first</h3><div class="sd-jrisks">${B.map((r) => `<div class="sd-jrisk"><b>${esc3(sdLabel(r.node))}</b><p>${sdFmt(r.what)}</p></div>`).join("")}</div><p class="sd-mini">Try to find each one in the live model before you read the fix in the next step.</p>`;
  } else if (key === "improve") {
    h += `<p class="sd-lead">Each hard question has more than one answer. Pick the one you would build before you read how each is graded, and watch the scenario that shows it.</p>`;
    h += sdChoose(W.deep);
    const B = (A.risk || []).filter((r) => r.kind === "bottleneck");
    if (B.length) h += `<h3 class="desc-h">How the strain points were fixed</h3><div class="sd-jrisks">${B.map((r) => `<div class="sd-jrisk"><b>${esc3(sdLabel(r.node))}</b><p>${sdFmt(r.then)}</p></div>`).join("")}</div>`;
  } else if (key === "fail") {
    h += `<p class="sd-lead">Every part fails sometimes. Decide what users should feel when it does, then break it on purpose and check.</p>`;
    const F = (A.risk || []).filter((r) => r.kind === "failure");
    if (F.length) h += `<h3 class="desc-h">What breaks, and how the design recovers</h3><div class="sd-jrisks">${F.map((r) => `<div class="sd-jrisk fail"><b>Failure: ${esc3(sdLabel(r.node))}</b><p>${sdFmt(r.what)}</p><p class="sd-jthen"><span>Recovery</span>${sdFmt(r.then)}</p></div>`).join("")}</div>`;
    const S = sdJFailSims(P);
    if (S.length) h += `<h3 class="desc-h">Watch a failure happen</h3><div class="sd-rel">${S.map(({ s, j: j2 }) => `<button type="button" class="sd-watch" data-watch="${j2}">Watch it: ${esc3(s.title)}</button>`).join("")}</div>`;
    const K = sdJGoals(P, (g) => g.killed || g.cache === false);
    if (K) h += `<h3 class="desc-h">Break it in the live model</h3>${K}`;
  } else if (key === "weigh") {
    h += `<p class="sd-lead">A finished design is a set of choices. Check each one against the targets from step 2, and say what it costs.</p>`;
    if (R.nfr) h += `<h3 class="desc-h">The targets it must meet</h3>${sdList(R.nfr.map((r) => `**${r.need}:** ${r.target}`))}`;
    h += sdTrades(W.tradeoffs);
    const C = sdJGoals(P, (g) => "cost" in g);
    if (C) h += `<h3 class="desc-h">Make it cheaper without breaking it</h3>${C}`;
  } else if (key === "defend") {
    h += `<p class="sd-lead">Put the whole design on one board, replay every flow end to end, and explain it. A strong explanation names a number or a reason for every part.</p>`;
    h += `<button type="button" class="btn primary sd-jrun" data-jarch="1">Open the whole architecture</button>`;
    if (A.solves) h += `<div class="ar-problem"><b>The design in one breath</b><p>${sdFmt(A.solves)}</p></div>`;
    if (R.nfr) {
      const D = sdJDefended(sd.id);
      h += `<h3 class="desc-h">Can you defend it?</h3><p class="sd-mini">Tick each target once you can explain, out loud and with numbers, how your design meets it.</p><ul class="sd-jcheck">${R.nfr.map((r, i) => `<li><label><input type="checkbox" data-jdef="${i}" ${D[i] ? "checked" : ""}> <span><b>${esc3(r.need)}</b> · ${sdFmt(r.target)}</span></label></li>`).join("")}</ul><p class="sd-mini" id="sd-jdef-n">${Object.values(D).filter(Boolean).length} of ${R.nfr.length} ready.</p>`;
    }
    if (A.takeaways) h += `<h3 class="desc-h">Points worth making</h3>${sdList(A.takeaways)}`;
    if (W.say && W.say.lines) h += `<h3 class="desc-h">Lines worth saying</h3>${W.say.lines.map((l) => `<blockquote class="sd-jline">${sdFmt(l)}</blockquote>`).join("")}`;
    if (W.say && W.say.strong) h += `<h3 class="desc-h">Say it with a reason</h3><p class="sd-mini">Same idea, two ways to say it. The strong one has a number or a reason.</p><div class="sd-strong">` + W.say.strong.map((x) => `<div class="sd-pair"><p class="weak"><span>Weak</span>${sdFmt(x.weak)}</p><p class="strong"><span>Strong</span>${sdFmt(x.strong)}</p></div>`).join("") + `</div>`;
    if (W.say && W.say.follow) h += `<h3 class="desc-h">Questions you will be asked</h3><div class="sd-qa">` + W.say.follow.map((f) => `<details><summary>${sdFmt(f.q)}</summary><p>${sdFmt(f.a)}</p></details>`).join("") + `</div>`;
    if (W.say && W.say.traps) h += `<h3 class="desc-h">Common mistakes</h3>${sdList(W.say.traps, "traps")}`;
  }
  const j = SD_JOURNEY.findIndex((x) => x[0] === key);
  if (j < SD_JOURNEY.length - 1) h += `<div class="sd-jnext"><button type="button" class="btn primary" data-jnext="${j + 1}">Next: ${esc3(SD_JOURNEY[j + 1][2])}</button></div>`;
  return h;
}
function sdJourneyBind(body) {
  body.querySelectorAll("[data-jnext]").forEach((b) => b.onclick = () => {
    sd.sec = +b.dataset.jnext;
    sdRenderWalk();
  });
  body.querySelectorAll("[data-jrun]").forEach((b) => b.onclick = () => {
    if (sdProb().sim.some((s) => s.live)) {
      sd.mode = "op";
      sd.guide = 2;
    } else sd.mode = "play";
    sd.run = "live";
    sdStop();
    sdRenderProb();
    const p = $2("#sd-playground");
    if (p) p.scrollIntoView({ block: "nearest", behavior: RM ? "auto" : "smooth" });
  });
  body.querySelectorAll("[data-jarch]").forEach((b) => b.onclick = () => {
    if (sd.mode !== "watch") {
      sd.mode = "watch";
      sdStop();
      sdRenderProb();
    }
    arOpen();
  });
  body.querySelectorAll("[data-jdef]").forEach((b) => b.onchange = () => {
    const D = sdJDefended(sd.id);
    D[b.dataset.jdef] = b.checked;
    store3.set(sdJKey(sd.id), JSON.stringify(D));
    const n = $2("#sd-jdef-n");
    if (n) n.textContent = `${Object.values(D).filter(Boolean).length} of ${(sdProb().walk.req.nfr || []).length} ready.`;
  });
}

// src/js/12d-evolution.js
import { $ as $3, RM as RM2, esc as esc4, store as store4 } from "lr-shell";
import { lrSteps } from "lr-shell";
import { routeSync } from "lr-shell";
import { RIG_KINDS, Rig, RigModel, rigFmt } from "lr-shell";
var EVO_W = 960;
var EVO_H = 600;
var EVO_USERS = 144;
var EVO_OK = (M) => M.errPct < 1 && M.p95 < 800;
var evN = (id, kind, x, y, label, o) => Object.assign({ id, kind, x, y, label }, o || {});
var evU = (y) => evN("u", "client", 60, y || 230, "Users");
var evDB = (x, y, o) => evN("db", "sql", x, y, "Postgres", o);
function evZoned(o) {
  const sh = o.shards ? { replicas: 2, shards: o.shards } : { replicas: 2 };
  const gw = o.gw ? [evN("gw", "gateway", 262, 140, "API gateway", { n: 6 })] : [];
  const x0 = o.gw ? 110 : 0;
  const nodes = [
    evU(),
    evN("cdn", "cdn", o.gw ? 150 : 170, 230, "CDN"),
    ...gw,
    evN("lb", "lb", 290 + x0 * 0.73, o.gw ? 250 : 230, "Load balancer", o.lbN ? { n: o.lbN } : {}),
    evN("appa", "app", 440 + x0 * 0.55, 130, "Zone A apps", { n: o.apps }),
    evN("appb", "app", 440 + x0 * 0.55, 330, "Zone B apps", { n: o.apps }),
    evN("cache", "cache", 620 + x0 * 0.36, o.blob ? 60 : 80, "Redis"),
    evN("q", "queue", 610 + x0 * 0.36, o.blob ? 400 : 380, "Queue"),
    evN("wk", "worker", 750 + x0 * 0.27, o.blob ? 400 : 380, "Workers", { n: o.workers }),
    evDB(870, 230, sh)
  ];
  const edges = [
    ["u", "cdn"],
    ...o.gw ? [["cdn", "gw"], ["gw", "lb"]] : [["cdn", "lb"]],
    ["lb", "appa"],
    ["lb", "appb"],
    ["appa", "cache"],
    ["appb", "cache"],
    ["cache", "db"],
    ["appa", "db"],
    ["appb", "db"],
    ["appa", "q"],
    ["appb", "q"],
    ["q", "wk"],
    ["wk", "db"]
  ];
  if (o.blob) {
    nodes.push(evN("s3", "blob", 700, 230, "Object storage"));
    edges.push(["appa", "s3"], ["appb", "s3"]);
  }
  if (o.mon) {
    nodes.push(evN("mon", "monitor", 880, 60, "Metrics and logs", { n: 4 }));
    edges.push(["appa", "mon"], ["appb", "mon"]);
  }
  return { nodes, edges };
}
function evServices(log) {
  const nodes = [
    evU(),
    evN("cdn", "cdn", 150, 230, "CDN"),
    evN("gw", "gateway", 280, 230, "API gateway", { n: 6 }),
    evN("acct", "app", 440, 90, "Accounts service", { n: 20 }),
    evN("ord", "app", 440, 230, "Orders service", { n: 20 }),
    evN("feed", "app", 440, 370, "Feed service", { n: 20 }),
    evN("cache", "cache", 640, 60, "Redis"),
    evN("s3", "blob", 660, 230, "Object storage"),
    log ? evN("q", "kafka", 640, 400, "Event log") : evN("q", "queue", 640, 400, "Queue"),
    evN("wk", "worker", 780, 400, log ? "Consumers" : "Workers", { n: 90 }),
    evDB(880, 230, { replicas: 2, shards: 8 }),
    evN("mon", "monitor", 880, 60, "Metrics and logs", { n: 4 })
  ];
  const S = ["acct", "ord", "feed"], edges = [["u", "cdn"], ["cdn", "gw"], ["cache", "db"], ["q", "wk"], ["wk", "db"]];
  S.forEach((s) => edges.push(["gw", s], [s, "cache"], [s, "db"], [s, "q"], [s, "mon"]));
  edges.push(["ord", "s3"], ["feed", "s3"]);
  return { nodes, edges };
}
function evRegions() {
  const side = (r, y, cy) => {
    const R = r.toUpperCase();
    return [
      evN("gw" + r, "gateway", 270, y, "Gateway " + R, { n: 6 }),
      evN("s" + r, "app", 400, y, "Services " + R, { n: 60 }),
      evN("c" + r, "cache", 540, cy, "Redis " + R),
      evN("q" + r, "kafka", 540, y, "Event log " + R),
      evN("w" + r, "worker", 680, y, "Consumers " + R, { n: 90 }),
      evN("db" + r, "sql", 840, y, "Postgres " + R, { replicas: 2, shards: 8 })
    ];
  };
  const nodes = [
    evU(320),
    evN("cdn", "cdn", 150, 220, "CDN + geo routing", { n: 2 }),
    ...side("a", 130, 40),
    ...side("b", 350, 480),
    evN("s3", "blob", 470, 240, "Object storage"),
    evN("mon", "monitor", 760, 240, "Metrics and logs", { n: 8 })
  ];
  const edges = [["u", "cdn"]];
  ["a", "b"].forEach((r) => edges.push(["cdn", "gw" + r], ["gw" + r, "s" + r], ["s" + r, "c" + r], ["c" + r, "db" + r], ["s" + r, "db" + r], ["s" + r, "q" + r], ["q" + r, "w" + r], ["w" + r, "db" + r], ["s" + r, "s3"], ["s" + r, "mon"]));
  return { nodes, edges };
}
var EVO_STAGES = [
  {
    id: "one",
    title: "One server",
    buys: "A start",
    design: () => ({ nodes: [evU(), evN("box", "app", 480, 230, "One server", { cap: 300, ms: 20, price: 70, help: "Your code, the web server and the database, all on one machine." })], edges: [["u", "box"]] }),
    change: "Everything runs on one machine: the code, the web server and the database. Users reach it through its domain name.",
    why: "It is the cheapest and simplest thing that works. One machine to deploy, one place to look when something breaks.",
    next: "The code and the database fight over the same CPU and memory, and the machine is a single point of failure: if it dies, the site is gone.",
    fail: { label: "The server dies", apply: (d) => {
      d.nodes.find((n) => n.id === "box").down = 1;
    } },
    concepts: ["client-server", "dns", "request-lifecycle"]
  },
  {
    id: "split",
    title: "The database gets its own server",
    buys: "Capacity",
    design: () => ({ nodes: [evU(), evN("app", "app", 400, 230, "App server"), evDB(740, 230)], edges: [["u", "app"], ["app", "db"]] }),
    change: "The database moves to a machine of its own. The app server keeps the code; Postgres keeps the data.",
    why: "Each tier can now be sized and tuned on its own, and the database no longer loses CPU to page rendering.",
    next: "The app server is now the narrow part. You can buy a bigger one, or add more of them.",
    concepts: ["databases", "inside-a-server"]
  },
  {
    id: "vertical",
    title: "A bigger machine",
    buys: "Capacity",
    design: () => ({ nodes: [evU(), evN("app", "app", 400, 230, "Bigger app server", { cap: 3e3, ms: 8, price: 175 }), evDB(740, 230)], edges: [["u", "app"], ["app", "db"]] }),
    change: "Scale up: the app server becomes a machine with 2.5 times the CPU, at 2.5 times the price.",
    why: "No code changes. For a while this is the fastest fix there is.",
    next: "There is a biggest machine you can rent, and it is still one machine: a reboot or a crash takes everything down. The next step is more machines, not a bigger one.",
    concepts: ["scaling", "capacity"]
  },
  {
    id: "lb",
    title: "A load balancer and more app servers",
    buys: "Capacity and resilience",
    design: () => ({ nodes: [evU(), evN("lb", "lb", 250, 230, "Load balancer"), evN("app", "app", 470, 230, "App servers", { n: 4 }), evDB(740, 230)], edges: [["u", "lb"], ["lb", "app"], ["app", "db"]] }),
    change: "Scale out: four ordinary app servers behind a load balancer, which gives users one address and sends each request to a healthy server.",
    why: "Capacity now grows by adding servers, and losing one server only removes its share. Try the switch below.",
    next: "Every server still reads and writes the one database. With enough app servers, Postgres becomes the bottleneck.",
    fail: { label: "One app server dies", apply: (d) => {
      d.nodes.find((n) => n.id === "app").down = 1;
    } },
    concepts: ["load-balancing", "scaling", "fault-tolerance"]
  },
  {
    id: "replicas",
    title: "Read replicas",
    buys: "Capacity",
    design: () => ({ nodes: [evU(), evN("lb", "lb", 250, 230, "Load balancer"), evN("app", "app", 470, 230, "App servers", { n: 10 }), evDB(740, 230, { replicas: 2, label: "Postgres + 2 replicas" })], edges: [["u", "lb"], ["lb", "app"], ["app", "db"]] }),
    change: "Postgres gets two read replicas, copies kept up to date from the primary. Reads spread over all three; every write still goes to the primary. App servers grow to ten.",
    why: "Nine in ten requests here are reads, so tripling read capacity goes a long way.",
    next: "Most reads ask for the same popular rows again and again, and each one still costs a trip to the database.",
    concepts: ["replication", "consistency-models"]
  },
  {
    id: "cache",
    title: "A cache in front of the database",
    buys: "Capacity and speed",
    design: () => ({
      nodes: [evU(), evN("lb", "lb", 250, 230, "Load balancer"), evN("app", "app", 450, 230, "App servers", { n: 24 }), evN("cache", "cache", 640, 110, "Redis"), evDB(800, 260, { replicas: 2, label: "Postgres + 2 replicas" })],
      edges: [["u", "lb"], ["lb", "app"], ["app", "cache"], ["cache", "db"], ["app", "db"]]
    }),
    change: "Redis keeps hot rows in memory. Reads try Redis first (9 in 10 are hits in this model) and only misses reach Postgres. App servers grow to 24.",
    why: "A hit costs under a millisecond and no database work, so the database now sees a tenth of the reads.",
    next: "Every image, script and page still crosses the internet to your servers, even though most of it is the same for everyone.",
    fail: { label: "Empty the cache (a restart)", apply: (d) => {
      d.nodes.find((n) => n.id === "cache").hit = 0;
    } },
    concepts: ["caching"]
  },
  {
    id: "cdn",
    title: "A CDN at the edge",
    buys: "Speed and capacity",
    design: () => ({
      nodes: [evU(), evN("cdn", "cdn", 190, 230, "CDN"), evN("lb", "lb", 320, 230, "Load balancer"), evN("app", "app", 480, 230, "App servers", { n: 24 }), evN("cache", "cache", 660, 110, "Redis"), evDB(800, 260, { replicas: 2, label: "Postgres + 2 replicas" })],
      edges: [["u", "cdn"], ["cdn", "lb"], ["lb", "app"], ["app", "cache"], ["cache", "db"], ["app", "db"]]
    }),
    change: "A CDN serves files and cacheable pages from a city near each user. In this model 8 in 10 reads are answered at the edge; only misses and writes reach your servers.",
    why: "Your servers stop doing the same work for everyone, and users get answers from nearby.",
    next: "Reads are well covered now. Writes are not: every write still lands on the one Postgres primary, and the whole app tier sits in one data centre.",
    concepts: ["cdn", "latency"]
  },
  {
    id: "zones",
    title: "Stateless apps in two zones",
    buys: "Resilience",
    design: () => ({
      nodes: [
        evU(),
        evN("cdn", "cdn", 190, 230, "CDN"),
        evN("lb", "lb", 320, 230, "Load balancer"),
        evN("appa", "app", 490, 130, "Zone A apps", { n: 12 }),
        evN("appb", "app", 490, 330, "Zone B apps", { n: 12 }),
        evN("cache", "cache", 680, 110, "Redis (sessions too)"),
        evDB(820, 280, { replicas: 2, label: "Postgres + 2 replicas" })
      ],
      edges: [["u", "cdn"], ["cdn", "lb"], ["lb", "appa"], ["lb", "appb"], ["appa", "cache"], ["appb", "cache"], ["cache", "db"], ["appa", "db"], ["appb", "db"]]
    }),
    change: "Sessions move out of the app servers into Redis, so any server can answer any user. The servers are split across two availability zones (separate buildings with their own power).",
    why: "This stage buys no capacity: the ceiling is the same as before. It buys survival. Lose a zone with the switch below and watch what is left.",
    next: "Slow work (emails, thumbnails, recounting totals) still happens inside the request, and every write waits for the primary.",
    fail: { label: "Zone A goes dark", apply: (d) => {
      const a = d.nodes.find((n) => n.id === "appa");
      a.down = a.n;
    } },
    concepts: ["regions-zones", "auth-sessions", "fault-tolerance"]
  },
  {
    id: "queue",
    title: "A queue and background workers",
    buys: "Fast writes, bursts absorbed",
    design: () => evZoned({ apps: 12, workers: 13 }),
    change: "Writes go into a queue and the app answers at once. Workers take jobs from the queue and write to Postgres at the pace it can take.",
    why: "A burst of writes now waits in the queue instead of failing, and users stop waiting for slow work.",
    next: "The workers can only write as fast as the one primary allows. Above that rate the queue grows without end: fine for a ten-minute spike, not for a busy day.",
    concepts: ["queues", "sync-async", "backpressure"]
  },
  {
    id: "shard",
    title: "Shard the database",
    buys: "Write capacity",
    design: () => evZoned({ apps: 12, workers: 50, shards: 4 }),
    change: "The data is split by key across four Postgres shards, each a primary with two replicas. Four primaries take writes in parallel, so the workers grow to 50.",
    why: "Writes were the one thing replicas and caches could not spread. Now they spread too.",
    next: "The design holds far more than the app servers can serve. They are the limit again, and a fixed count is either too many at night or too few at the peak.",
    concepts: ["sharding", "consistent-hashing", "resharding"]
  },
  {
    id: "autoscale",
    title: "Every tier scales with the load",
    buys: "Capacity",
    design: () => evZoned({ apps: 30, workers: 90, shards: 8, lbN: 2 }),
    change: "An autoscaler adds app servers and workers as the load rises and removes them as it falls. Shown here at the peak: 30 app servers per zone, 90 workers, 8 shards.",
    why: "You pay for peak capacity only at the peak. Every tier is sized together, so no one part is left far behind.",
    next: "All that capacity is open to anyone: one broken client or one scraper can take a share meant for everyone.",
    concepts: ["autoscaling", "cost"]
  },
  {
    id: "gateway",
    title: "An API gateway with rate limits",
    buys: "Protection",
    design: () => evZoned({ apps: 30, workers: 90, shards: 8, lbN: 2, gw: true }),
    change: "Every API call now passes an API gateway that checks the caller, applies a rate limit per client and routes the call.",
    why: "One misbehaving client hits its own limit (HTTP 429) instead of everyone's capacity. The checks live in one place, not in every service.",
    next: "Uploads and images are still stored on, and served from, your own machines.",
    concepts: ["rate-limiting", "proxies", "network-security"]
  },
  {
    id: "blob",
    title: "Files in object storage",
    buys: "Cheaper, durable files",
    design: () => evZoned({ apps: 30, workers: 90, shards: 8, lbN: 2, gw: true, blob: true }),
    change: "Images and uploads move to object storage, read by URL and cached by the CDN. The database keeps only each file's address.",
    why: "Object storage is cheap per gigabyte, keeps several copies for you and never fills a disk.",
    next: "The system is now large enough that nobody can tell where a slow request spent its time.",
    concepts: ["object-storage", "cdn"]
  },
  {
    id: "observe",
    title: "Metrics, logs and traces",
    buys: "Operations",
    design: () => evZoned({ apps: 30, workers: 90, shards: 8, lbN: 2, gw: true, blob: true, mon: true }),
    change: "Every request the app servers serve sends a log line and metrics to a telemetry pipeline, beside the request path.",
    why: "You see a slowdown before users report it, and you can follow one request through every part. If telemetry falls behind, you lose data, not users.",
    next: "One codebase with many teams in it: every change is a release of everything, and one slow feature can tie up the whole app tier.",
    concepts: ["observability", "slos"]
  },
  {
    id: "services",
    title: "Split into services",
    buys: "Teams move independently",
    design: () => evServices(false),
    change: "The app splits into three services (accounts, orders, feed), each deployed and scaled by its own team. The gateway sends each call to the service that owns it.",
    why: "Teams release on their own schedule, and a bad release of the feed does not take down sign-in.",
    next: "Services start calling each other for every change, so one slow service slows all of them.",
    concepts: ["microservices", "service-discovery", "deployments"]
  },
  {
    id: "events",
    title: "An event log between services",
    buys: "Loose coupling",
    design: () => evServices(true),
    change: "The queue becomes an event log (Kafka style): a service records what happened, and any number of consumers read it at their own pace and can replay it.",
    why: "A new feature (search, analytics, notifications) subscribes to events without changing the service that produced them. The picture shows one consumer group, the database writers; other groups read the same log at their own pace and are left out of the numbers.",
    next: "Everything still lives in one region. A regional outage takes the whole product down, and users far away wait on every round trip.",
    concepts: ["pubsub", "stream-processing", "outbox-cdc"]
  },
  {
    id: "regions",
    title: "A second region",
    buys: "Survives a region, closer to users",
    design: () => evRegions(),
    change: "The whole stack runs in two regions. The CDN routes each user to the nearest healthy region; each user's data has a home region and is replicated to the other.",
    why: "A whole region can fail and the product stays up. Switch region A off below: traffic moves to region B, which now carries everything.",
    next: "This is where most products stop. Beyond it are the trade-offs the concept lessons cover one by one: consistency across regions, cost per region and how fast to fail over.",
    fail: { label: "Region A goes dark", apply: (d) => {
      d.edges = d.edges.filter(([a, b]) => !(a === "cdn" && b === "gwa"));
      d.nodes.forEach((n) => {
        if (/^(gw|s|c|q|w|db)a$/.test(n.id)) n.down = n.n || 1;
      });
    } },
    concepts: ["multi-region", "disaster-recovery", "cap"]
  }
];
var evo = { k: 0, rps: 0, broken: false, R: null, M: null, cache: {}, play: 0, bar: null };
function evDesign(i, broken) {
  const S = EVO_STAGES[i], d = S.design();
  d.nodes = d.nodes.map((n) => Object.assign({}, n));
  d.edges = d.edges.slice();
  if (broken && S.fail) S.fail.apply(d);
  return d;
}
function evSolve(d, rps) {
  return RigModel.solve({ nodes: d.nodes, edges: d.edges, rps, reads: 0.9 });
}
function evCost(d) {
  return d.nodes.reduce((s, n) => {
    const k = RIG_KINDS[n.kind], each = n.price != null ? n.price : k.cost || 0;
    return s + each * (n.n || 1) * (n.kind === "sql" ? 1 + (n.replicas || 0) : 1) * (n.shards || 1);
  }, 0);
}
var evHeld = (M) => Object.values(M.node).reduce((s, r) => s + (r.held || 0), 0);
function evCeiling(i, broken) {
  const key = i + (broken ? "x" : "");
  if (evo.cache[key]) return evo.cache[key];
  const d = evDesign(i, broken);
  let lo = 10, hi = 5e6;
  if (!EVO_OK(evSolve(d, lo))) lo = 0;
  else for (let j = 0; j < 40; j++) {
    const m = Math.sqrt(lo * hi);
    if (EVO_OK(evSolve(d, m))) lo = m;
    else hi = m;
  }
  const M = evSolve(d, Math.max(10, lo) * 1.05);
  const busy = d.nodes.filter((n) => n.kind !== "client" && n.kind !== "monitor" && !(n.down >= (n.n || 1))).map((n) => ({ n, r: M.node[n.id] })).sort((a, b) => b.r.util - a.r.util);
  let pile = 0;
  if (d.nodes.some((n) => n.kind === "queue" || n.kind === "kafka") && lo > 0 && evHeld(evSolve(d, lo)) > lo * 1e-3) {
    let a = 10, b = lo;
    for (let j = 0; j < 40; j++) {
      const m = Math.sqrt(a * b);
      if (evHeld(evSolve(d, m)) > m * 1e-3) b = m;
      else a = m;
    }
    pile = a;
  }
  return evo.cache[key] = { rps: lo, top: busy[0], pile };
}
function evWhy(top) {
  if (!top) return "nothing is left to serve it";
  const n = top.n, r = top.r, L = `<b>${esc4(n.label)}</b>`;
  if (n.kind === "sql") {
    if (n.replicas && (r.utilW || 0) >= (r.utilR || 0)) return `${L} runs out first: every write goes to ${n.shards > 1 ? "a primary, and the primaries are" : "the one primary, and it is"} full`;
    if (n.replicas) return `${L} runs out first: all its copies are busy serving reads`;
    return `${L} runs out first: one machine serves every read and every write`;
  }
  if (n.kind === "app") return (n.n || 1) > 1 ? `${L} run out first: every server is busy, so requests queue and time out` : `${L} runs out first: it is busy every moment, so requests queue and time out`;
  if (n.kind === "worker") return `${L} run out first`;
  if (n.kind === "cdn") return `${L} runs out first (this model gives one CDN instance a fixed capacity; real CDNs add edges for you)`;
  return `${L} runs out first`;
}
var evUsers = (rps) => {
  const u = rps * EVO_USERS;
  return u >= 1e6 ? (u / 1e6).toFixed(u < 1e7 ? 1 : 0).replace(/\.0$/, "") + " million" : Math.round(u / 1e3).toLocaleString("en") + ",000";
};
var evUsersS = (rps) => rigFmt.rps(rps * EVO_USERS);
var evStart = (i) => i ? Math.round(evCeiling(i - 1, false).rps / 10) * 10 : 200;
var EVO_MIN = 50;
var EVO_MAX = 1e6;
function evStop() {
  if (evo.play) {
    clearInterval(evo.play);
    evo.play = 0;
  }
  if (evo.R) {
    Rig.stop(evo.R);
    evo.R = null;
  }
}
function evOpen() {
  if (typeof sdStop === "function") sdStop();
  evStop();
  sd.view = "evo";
  const root = $3("#sd");
  root.className = "sd view-list view-evo";
  const k = Math.max(0, Math.min(EVO_STAGES.length - 1, +(store4.get("lr.sd.evo") || 0) || 0));
  root.innerHTML = `<div class="pset-in evo-page" id="evo">
    <div class="pset-top"><div><h1>From one server to millions of users</h1>
      <p class="pset-sub">One design, grown in ${EVO_STAGES.length} steps. Each step fixes what broke the one before it. Every number is the live model's answer: push the traffic and see where this stage gives out.</p></div></div>
    <div class="evo-steps" id="evo-steps"></div>
    <div class="oplab evo-lab">
      <div class="op-main">
        <div class="op-card" id="evo-card">
          <div class="op-card-h"><span class="op-card-t"><span class="live" aria-hidden="true"></span><span id="evo-t"></span></span><span class="evo-buys" id="evo-buys"></span></div>
          <div class="op-rig" id="evo-rig"></div>
          <div class="op-ctl" id="evo-ctl"></div>
          <dl class="op-nums" id="evo-nums"></dl>
          <p class="op-say" id="evo-say" aria-live="polite"></p>
        </div>
        <details class="op-model"><summary>How this model works</summary>
          <p>Traffic enters at the users and flows along the wires. Each part serves up to a fixed number of requests a second per instance (an app server 1,200, Postgres 4,000, a worker 300, Redis 100,000, a CDN instance 400,000), and what it cannot serve fails there. Waiting time at a part grows as 1 / (1 − utilisation), and the latency percentiles come from sampling 2,000 requests through those waits. It is the same model as the architecture playground.</p>
          <p>Nine in ten requests are reads. A cache hit rate of 90% and a CDN hit rate of 80% are assumed. Read replicas share reads; writes go to the primary. App servers send writes to a queue when there is one, else to the database. A queue holds what its workers cannot take yet: that wait is shown as a backlog, not as errors.</p>
          <p>The ceiling is the most traffic a stage holds with under 1% errors and a p95 under 800 ms, found by bisection on the model. Daily users are requests a second × ${EVO_USERS}: each user makes 200 requests a day and the busiest hour runs at 3 times the daily average. Monthly cost adds assumed list prices per instance (2 vCPU class).</p>
          <p class="op-model-note">An educational simulation: it shows how these systems behave and why, with assumed numbers. Real systems differ, so never quote these figures as benchmarks.</p>
        </details>
      </div>
      <aside class="op-guide evo-guide" aria-label="This step" id="evo-guide"></aside>
    </div>
  </div>`;
  evo.bar = lrSteps($3("#evo-steps"), {
    id: "evo",
    restart() {
      evHalt();
      evGo(0);
    },
    back() {
      evHalt();
      evGo(evo.k - 1);
    },
    next() {
      evHalt();
      evGo(evo.k + 1);
    },
    play() {
      if (evo.play) {
        evHalt();
        return evSync();
      }
      if (evo.k >= EVO_STAGES.length - 1) evGo(0);
      evo.play = setInterval(() => {
        if (evo.k >= EVO_STAGES.length - 1) {
          evHalt();
          return evSync();
        }
        evGo(evo.k + 1);
      }, 4500);
      evSync();
    },
    jump(t) {
      evHalt();
      evGo(t - 1);
    },
    name(t) {
      return EVO_STAGES[t - 1].title;
    }
  });
  evGo(k);
  if (typeof routeSync === "function") routeSync();
}
function evHalt() {
  if (evo.play) {
    clearInterval(evo.play);
    evo.play = 0;
  }
}
function evSync() {
  evo.bar.sync({ k: evo.k + 1, n: EVO_STAGES.length, playing: !!evo.play, title: esc4(EVO_STAGES[evo.k].title) });
}
function evGo(i) {
  i = Math.max(0, Math.min(EVO_STAGES.length - 1, i));
  evo.k = i;
  evo.broken = false;
  evo.rps = evStart(i);
  store4.set("lr.sd.evo", String(i));
  const S = EVO_STAGES[i];
  $3("#evo-t").textContent = `${i + 1}. ${S.title}`;
  $3("#evo-buys").textContent = S.buys;
  evMount();
  evControls();
  evUpdate();
  evGuide();
  evSync();
}
function evMount() {
  if (evo.R) Rig.stop(evo.R);
  const d = evDesign(evo.k, evo.broken), last = evo.at === evo.k - 1 && !RM2 ? evDesign(evo.k - 1) : null;
  evo.at = evo.k;
  evo.R = Rig.mount($3("#evo-rig"), { id: "evo", solid: true, w: EVO_W, h: EVO_H, label: "Step " + (evo.k + 1) + ": " + EVO_STAGES[evo.k].title, nodes: d.nodes, edges: d.edges, fullEl: $3("#evo-card"), compact: true });
  if (last) {
    let i = 0;
    const was = Object.fromEntries(last.nodes.map((n) => [n.id, n]));
    d.nodes.forEach((n) => {
      const o = was[n.id], g = evo.R.gN.querySelector(`[data-id="${CSS.escape(n.id)}"]`);
      if (!g || o && (o.n || 1) === (n.n || 1) && o.kind === n.kind) return;
      g.style.setProperty("--at", i++ * 160 + "ms");
      g.classList.add(o ? "rig-more" : "rig-new");
      g.querySelector(".rig-halo").insertAdjacentHTML("afterend", `<path class="sd-ring" d="${g.querySelector(".rig-halo").getAttribute("d")}"/>`);
    });
  }
}
function evControls() {
  const S = EVO_STAGES[evo.k], el = $3("#evo-ctl");
  const pos = (v) => Math.round(1e3 * Math.log(v / EVO_MIN) / Math.log(EVO_MAX / EVO_MIN));
  el.innerHTML = `<label class="op-c op-range"><span class="op-c-h">Traffic at the peak <output id="evo-out"></output></span><input type="range" id="evo-rps" min="0" max="1000" step="1" value="${pos(evo.rps)}" aria-label="Traffic at the peak, requests a second"></label><div class="op-c op-act"><button type="button" class="btn" id="evo-edge">Just past this ceiling</button></div>` + (S.fail ? `<div class="op-c op-tog"><button type="button" class="tog" id="evo-fail" aria-pressed="${evo.broken}"><span class="tog-k" aria-hidden="true"></span>${esc4(S.fail.label)}</button></div>` : "");
  $3("#evo-rps").oninput = (e) => {
    const v = EVO_MIN * Math.pow(EVO_MAX / EVO_MIN, +e.target.value / 1e3);
    evo.rps = v < 1e3 ? Math.round(v / 10) * 10 : Math.round(v / 100) * 100;
    evUpdate();
  };
  $3("#evo-edge").onclick = () => {
    evo.rps = Math.round(evCeiling(evo.k, evo.broken).rps * 1.15 / 10) * 10;
    evControls();
    evUpdate();
  };
  if (S.fail) $3("#evo-fail").onclick = () => {
    evo.broken = !evo.broken;
    evMount();
    evControls();
    evUpdate();
    evGuide();
  };
}
function evUpdate() {
  const d = evDesign(evo.k, evo.broken), M = evSolve(d, evo.rps);
  evo.M = M;
  Rig.paint(evo.R, M);
  const out = $3("#evo-out");
  if (out) out.textContent = rigFmt.rps(evo.rps) + "/s";
  const held = evHeld(M), err = M.errPct, p95 = M.p95;
  const nums = [
    ["Daily users", "≈ " + evUsersS(evo.rps)],
    ["Requests", rigFmt.rps(evo.rps) + "/s"],
    ["Errors", rigFmt.pct(err), err >= 5 ? "bad" : err >= 1 ? "warn" : ""],
    ["p95", rigFmt.ms(p95), p95 >= 800 ? "bad" : p95 >= 300 ? "warn" : ""],
    ["Monthly cost", rigFmt.usd(evCost(d))]
  ];
  if (held >= 1) nums.push(["Queue backlog", "+" + rigFmt.rps(held) + " jobs/s", "warn"]);
  $3("#evo-nums").innerHTML = nums.map(([t, v, c]) => `<div class="${c || ""}"><dt>${esc4(t)}</dt><dd>${esc4(v)}</dd></div>`).join("");
  const C = evCeiling(evo.k, evo.broken);
  let say;
  if (EVO_OK(M) && held < 1) say = `Holding: ${rigFmt.rps(evo.rps)} requests a second with ${rigFmt.pct(err)} errors and a p95 of ${rigFmt.ms(p95)}.`;
  else if (EVO_OK(M)) say = `Users are fine, but writes arrive faster than the workers can save them: the queue grows by ${rigFmt.rps(held)} jobs every second.`;
  else say = `Past the ceiling: ${rigFmt.pct(err)} of requests fail${p95 >= 800 ? ` and the p95 is ${rigFmt.ms(p95)}` : ""}. Look for the red part.`;
  $3("#evo-say").innerHTML = esc4(say);
  $3("#evo").dataset.ok = EVO_OK(M) ? "1" : "0";
  $3("#evo").dataset.ceiling = Math.round(C.rps);
}
function evGuide() {
  const i = evo.k, S = EVO_STAGES[i], C = evCeiling(i, evo.broken), P = i ? evCeiling(i - 1, false) : null;
  const ceilTxt = C.rps > 0 ? `This ${evo.broken ? "damaged design" : "stage"} holds about <b>${rigFmt.rps(C.rps)} requests a second</b> (≈ ${evUsers(C.rps)} daily users). Past that, ${evWhy(C.top)}.` : `Nothing gets through: every request fails.`;
  const gain = !P || evo.broken ? "" : C.rps > P.rps * 1.05 ? ` That is ${C.rps / P.rps >= 2 ? (C.rps / P.rps).toFixed(1).replace(/\.0$/, "") + " times" : Math.round(100 * (C.rps / P.rps - 1)) + "% more than"} the last step's ceiling.` : ` About the same ceiling as the last step: this change is not about capacity.`;
  const pile = C.pile ? ` Writes start to pile up in the queue above about ${rigFmt.rps(C.pile)} requests a second.` : "";
  const links = S.concepts.filter((id) => SD_CONCEPTS[id]).map((id) => `<a class="evo-link" href="#/system-design/${id}">${esc4(SD_CONCEPTS[id].title)}</a>`).join("");
  $3("#evo-guide").innerHTML = `<div class="evo-sec"><h2>What changed</h2><p>${sdFmt(S.change)}</p></div>
    <div class="evo-sec"><h2>Why</h2><p>${sdFmt(S.why)}</p></div>
    <div class="evo-sec evo-ceil" id="evo-ceil"><h2>How far it goes</h2><p>${ceilTxt}${gain}${pile}</p></div>
    <div class="evo-sec"><h2>What breaks next</h2><p>${sdFmt(S.next)}</p></div>
    ${links ? `<div class="evo-sec"><h2>Learn the idea</h2><div class="evo-links">${links}</div></div>` : ""}
    ${i === EVO_STAGES.length - 1 ? `<div class="evo-sec"><button type="button" class="btn primary" id="evo-on" data-abgo="#/system-design/problems">Next step: Design products →</button></div>` : ""}`;
}
window.LR_EVO = { go: (i) => {
  evHalt();
  evGo(i);
}, concepts: () => Object.keys(SD_CONCEPTS), stages: EVO_STAGES, ceiling: evCeiling, design: evDesign, solve: evSolve, cost: evCost };

// src/js/12z-sd-start.js
import { $ as $4 } from "lr-shell";
import { PAGES, lrRoute, mode as mode2, setMode } from "lr-shell";
var sdDeckNext = null;
function sdNextDeck(d) {
  sdDeckNext = d;
}
PAGES.design = {
  el: "#sd",
  keys: (e) => sdKeys(e),
  render() {
    const d = sdDeckNext || "sd";
    if (d !== sd.deck && sd.view !== "list") sd.view = "list";
    sd.deck = d;
    sdDeckNext = null;
    renderDesign();
  },
  stop() {
    sdStop();
  },
  home() {
    sd.deck = "sd";
    sd.view = "list";
    renderDesign();
  },
  area() {
    return sd.deck === "ai" ? "ai-sd" : "";
  },
  hash() {
    if (sd.deck === "ai") return "#/ai-system-design" + (sd.view === "prob" && sd.id ? "/" + sd.id : sd.cat === "problems" ? "/problems" : "");
    if (sd.view === "evo") return "#/system-design/evolution";
    return sd.view === "prob" && sd.id ? "#/system-design/" + sd.id : "#/system-design/" + (sd.cat === "problems" ? "problems" : "concepts");
  }
};
lrRoute(/^#\/(ai-)?system-design(?:\/(.+))?$/, (m) => {
  const x = sdId(m[2] || ""), deck = m[1] ? "ai" : "sd";
  sdDeckNext = deck;
  if (mode2 !== "design") setMode("design");
  sd.deck = deck;
  sdDeckNext = null;
  if (x === "evolution" && deck === "sd") {
    if (sd.view !== "evo" || !$4("#evo")) evOpen();
  } else if (SD_CONCEPTS[x] || SD_PROBLEMS[x]) {
    if (!(sd.view === "prob" && sd.id === x)) sdOpen(x);
  } else {
    sd.cat = x === "problems" ? "problems" : "concepts";
    sd.view = "list";
    renderDesign();
  }
});

// src/js/13-play.js
import { $ as $5, esc as esc5 } from "lr-shell";

// src/js/70-aisd-0-model.js
import { RM as RM3, lrOn as lrOn2, store as store5 } from "lr-shell";
import { setMode as setMode2 } from "lr-shell";
import { lrTrack } from "lr-shell";
import { Rig as Rig2, RigModel as RigModel2 } from "lr-shell";

// src/js/gen/design.AI_CATALOG.js
var AI_CATALOG = [{ "id": "inference-router", "stage": "serving", "title": "AI inference router", "level": "Hard", "focus": "GPU pools, batching, admission control, streaming" }, { "id": "rag-chat", "stage": "retrieval", "title": "Chat over company documents", "level": "Medium", "focus": "Ingestion, vector store, retrieval, context budget, citations" }, { "id": "semantic-search", "stage": "retrieval", "title": "Semantic product search", "level": "Medium", "focus": "Embeddings, hybrid search, reranking, freshness" }, { "id": "doc-indexing", "stage": "retrieval", "title": "Document indexing at billions scale", "level": "Hard", "focus": "Vector memory maths, sharding, incremental updates, re-embedding without downtime" }, { "id": "code-assistant", "stage": "traffic", "title": "Code completion assistant", "level": "Hard", "focus": "Tight latency, small models, cancelling stale requests, prefix caching" }, { "id": "finetuned-models", "stage": "traffic", "title": "Many fine-tuned models on shared GPUs", "level": "Hard", "focus": "LoRA adapters, multi-tenancy, fair scheduling" }, { "id": "support-agent", "stage": "safe", "title": "Customer support agent with tools", "level": "Hard", "focus": "Tool calls with side effects, idempotency, guardrails, step budgets, hand-off to people" }, { "id": "content-moderation", "stage": "safe", "title": "Content moderation pipeline", "level": "Medium", "focus": "Classifier thresholds, an LLM for the borderline, human review, appeals" }, { "id": "eval-platform", "stage": "safe", "title": "AI evaluation and release platform", "level": "Hard", "focus": "Versioned test sets, batch runs on GPUs, graders you can trust, per-category gates, canaries" }, { "id": "fraud-check", "stage": "safe", "title": "Real-time fraud check", "level": "Hard", "focus": "Millisecond budgets, live features, fail-open or fail-closed" }, { "id": "rec-feed", "stage": "safe", "title": "Recommendation feed", "level": "Hard", "focus": "Two-stage retrieval and ranking, embeddings, fresh features, cold start" }, { "id": "meeting-transcription", "stage": "safe", "title": "Meeting transcription and summaries", "level": "Medium", "focus": "Streaming speech to text, live captions, queued summaries, consent and retention" }];

// src/js/gen/design.AI_CONCEPT_CATALOG.js
var AI_CONCEPT_CATALOG = [{ "id": "ai-request-path", "stage": "path", "title": "Anatomy of a model call", "focus": "From an app's prompt to streamed tokens, hop by hop", "needs": ["request-lifecycle"], "inside": ["llm/next-token-prediction", "llm/autoregressive-generation"] }, { "id": "tokens-cost", "stage": "path", "title": "Tokens: the unit of load and cost", "focus": "Why prompt length, history and answer length set the bill", "needs": ["ai-request-path"], "inside": ["llm/tokenization", "llm/bpe"] }, { "id": "streaming-tokens", "stage": "path", "title": "Streaming answers", "focus": "Time to first token, time per token, and keeping a stream alive", "needs": ["tokens-cost"], "inside": ["llm/streaming"] }, { "id": "ai-capacity", "stage": "path", "title": "Estimating AI capacity", "focus": "From daily users to tokens a second, GPU servers and a monthly bill", "needs": ["tokens-cost"], "inside": ["llm/token-throughput", "llm/inference-latency"] }, { "id": "gpu-memory", "stage": "gpu", "title": "What fits on a GPU", "focus": "Weights plus KV cache: the memory sum behind every serving decision", "needs": ["ai-capacity"], "inside": ["llm/kv-cache"] }, { "id": "continuous-batching", "stage": "gpu", "title": "Batching on GPU servers", "focus": "Why one GPU serves hundreds of requests at once, and what it costs each one", "needs": ["gpu-memory"], "inside": ["llm/batching", "llm/prefill-decode"] }, { "id": "kv-paging", "stage": "gpu", "title": "Paged KV cache and prefix reuse", "focus": "Stop reserving memory nobody uses, and stop re-reading the same instructions", "needs": ["continuous-batching"], "inside": ["llm/kv-cache"] }, { "id": "model-parallelism", "stage": "gpu", "title": "Models bigger than one GPU", "focus": "Tensor parallelism, pipeline parallelism and more copies", "needs": ["gpu-memory"], "inside": ["llm/transformer-block"] }, { "id": "quantization", "stage": "gpu", "title": "Quantization: fewer bytes per number", "focus": "8-bit and 4-bit weights: when they save GPUs, and what to check first", "needs": ["gpu-memory"], "inside": ["llm/quantization"] }, { "id": "gpu-autoscaling", "stage": "gpu", "title": "GPU autoscaling and cold starts", "focus": "Why a new GPU server takes minutes, and how warm pools and scheduled scaling hide it", "needs": ["ai-capacity", "autoscaling"] }, { "id": "model-routing", "stage": "traffic", "title": "Model routing and cascades", "focus": "Send each request to the cheapest model that answers it well", "needs": ["ai-capacity", "load-balancing"], "inside": ["llm/model-evaluation", "llm/distillation"] }, { "id": "admission-control", "stage": "traffic", "title": "Admission control and priority tiers", "focus": "Token budgets, tiers and shedding when demand is bigger than the GPUs", "needs": ["gpu-autoscaling", "rate-limiting", "backpressure"], "inside": ["llm/token-throughput"] }, { "id": "ai-fallbacks", "stage": "traffic", "title": "Fallbacks and failover", "focus": "Timeouts on the first token, retries, a second model or provider", "needs": ["model-routing", "fault-tolerance"], "inside": ["llm/inference-latency"] }, { "id": "lora-adapters", "stage": "traffic", "title": "Many fine-tuned models on shared GPUs", "focus": "LoRA adapters: one base model, a small adapter per customer", "needs": ["gpu-memory", "multi-tenancy"], "inside": ["llm/lora", "llm/supervised-fine-tuning"] }, { "id": "chunking-embeddings", "stage": "retrieval", "title": "Chunking and the embedding pipeline", "focus": "Cut documents into pieces, turn each into a vector, and keep up with changes", "needs": ["ai-capacity", "queues"], "inside": ["llm/embeddings", "llm/context-window"] }, { "id": "vector-stores", "stage": "retrieval", "title": "Vector stores at scale", "focus": "Approximate search, memory per vector, shards and copies", "needs": ["chunking-embeddings", "sharding", "replication"], "inside": ["llm/semantic-similarity"] }, { "id": "rag-path", "stage": "retrieval", "title": "The RAG request path", "focus": "Embed, search, filter, rerank, build the prompt, generate: and the context budget", "needs": ["vector-stores", "kv-paging"], "inside": ["llm/context-processing"] }, { "id": "hybrid-search", "stage": "retrieval", "title": "Hybrid search and reranking", "focus": "Keyword and vector search together, merged by rank, then reranked", "needs": ["vector-stores", "search"], "inside": ["llm/semantic-similarity"] }, { "id": "index-freshness", "stage": "retrieval", "title": "Keeping the index fresh", "focus": "Streaming updates, deletes, and re-embedding everything when the model changes", "needs": ["chunking-embeddings", "outbox-cdc"] }, { "id": "semantic-caching", "stage": "cost", "title": "Semantic caching", "focus": "Reuse answers to questions that mean the same thing, and only those", "needs": ["vector-stores", "caching"], "inside": ["llm/semantic-similarity", "llm/embeddings"] }, { "id": "prefix-reuse", "stage": "cost", "title": "Prompt prefix reuse", "focus": "Read the shared start of every prompt once", "needs": ["kv-paging", "rag-path"], "inside": ["llm/kv-cache", "llm/prefill-decode"] }, { "id": "batch-inference", "stage": "cost", "title": "Batch versus online inference", "focus": "Full batches in quiet hours for work nobody is waiting for", "needs": ["continuous-batching", "job-scheduling"], "inside": ["llm/batching"] }, { "id": "ai-cost", "stage": "cost", "title": "Cost per request", "focus": "Self-hosted GPUs or a per-token API, and where the lines cross", "needs": ["tokens-cost", "cost"], "inside": ["llm/token-throughput"] }, { "id": "guardrails", "stage": "safe", "title": "Guardrails", "focus": "Check what goes into the model and what comes out, and decide how to fail", "needs": ["ai-request-path", "fault-tolerance"], "inside": ["llm/guardrails", "llm/prompt-injection", "ml/decision-threshold"] }, { "id": "ai-agents", "stage": "safe", "title": "Agents and tool calls", "focus": "A model that acts: timeouts, retries, idempotency keys and step budgets", "needs": ["guardrails", "idempotency", "ai-fallbacks"], "inside": ["llm/function-calling", "llm/agents", "llm/human-in-the-loop"] }, { "id": "ai-evals", "stage": "safe", "title": "Evaluation pipelines and release gates", "focus": "Prove a new model or prompt is not worse before customers see it", "needs": ["model-routing", "deployments"], "inside": ["llm/eval-frameworks", "llm/model-evaluation"] }, { "id": "ai-observability", "stage": "safe", "title": "AI observability", "focus": "Counters for every request, sampled traces for quality, and what to keep", "needs": ["observability", "slos", "tokens-cost"], "inside": ["llm/observability", "llm/token-throughput"] }, { "id": "ml-platforms", "stage": "safe", "title": "ML platforms: features, serving and rollout", "focus": "Fresh features in milliseconds, shadow rollouts, and catching a broken model before labels arrive", "needs": ["stream-processing", "caching", "ai-evals"], "inside": ["ml/feature-engineering", "ml/data-leakage", "ml/anomaly-detection"] }];

// src/js/70-aisd-0-model.js
var AI_GPUS = {
  h100: { name: "H100", mem: 8e10, bw: 335e10, flops: 989e12, usd: 6.88, note: "H100 SXM: 80 GB, 3.35 TB/s, 989 dense TFLOPS; $6.88 an hour (one of the 8 GPUs in an AWS p5.48xlarge at $55.04/h)" },
  l4: { name: "L4", mem: 24e9, bw: 3e11, flops: 121e12, usd: 0.8048, note: "L4: 24 GB, 300 GB/s, 121 dense TFLOPS; $0.80 an hour (AWS g6.xlarge)" }
};
var AI_MODELS = {
  "1b": { name: "1B model", params: 124e7, layers: 16, kvHeads: 8, headDim: 64, hidden: 2048 },
  "8b": { name: "8B model", params: 803e7, layers: 32, kvHeads: 8, headDim: 128, hidden: 4096 },
  "70b": { name: "70B model", params: 706e8, layers: 80, kvHeads: 8, headDim: 128, hidden: 8192 }
};
var AI_MEM_USE = 0.9;
var AI_BW_EFF = 0.8;
var AI_MFU = 0.5;
var AI_MAX_BATCH = 256;
var AI_STATIC_CTX = 4096;
var aiKvPerToken = (M) => 2 * M.layers * M.kvHeads * M.headDim * 2;
function aiServe(o) {
  const G = AI_GPUS[o.gpu || "h100"], M = AI_MODELS[o.model || "8b"];
  const tp = Math.max(1, o.tp || 1), P = Math.max(1, o.prompt || 1e3), O = Math.max(1, o.output || 250), bits = o.bits || 16;
  const paged = o.paged !== false, sh = paged ? Math.max(0, Math.min(o.shared || 0, P - 1)) : 0;
  const weights = M.params * bits / 8, mem = tp * G.mem * AI_MEM_USE, kvTok = aiKvPerToken(M);
  const kvFree = mem - weights - (o.extra || 0) - sh * kvTok, fits = mem - weights - (o.extra || 0) > 0;
  const own = P - sh + O / 2, ctx = paged ? own : Math.max(AI_STATIC_CTX, P + O), kvSeq = kvTok * ctx;
  const memBatch = fits && kvFree > 0 ? Math.floor(kvFree / kvSeq) : 0;
  const cap = o.batch ? Math.max(1, Math.round(o.batch)) : o.batching === false ? 1 : AI_MAX_BATCH;
  const batch = memBatch < 1 ? 0 : Math.min(cap, AI_MAX_BATCH, memBatch);
  const bw = tp * G.bw * AI_BW_EFF, fl = tp * G.flops * AI_MFU;
  const read = (B) => weights + sh * kvTok + B * kvTok * own;
  const work = (B) => B * (1 + (B > 1 ? (P - sh) / O : 0)) * 2 * M.params;
  const stepAt = (B) => Math.max(read(B) / bw, work(B) / fl);
  const step = batch ? stepAt(batch) : 0, memBound = batch ? read(batch) / bw >= work(batch) / fl : true;
  const decode = batch ? Math.max(read(batch) / bw, batch * 2 * M.params / fl) : 0;
  const prefill = 2 * M.params * (P - sh) / fl;
  const rps = !batch ? 0 : batch === 1 ? 1 / (O * step + prefill) : batch / (O * step);
  const usd = tp * G.usd;
  return {
    G,
    M,
    tp,
    P,
    O,
    bits,
    sh,
    weights,
    mem,
    fits,
    kvTok,
    kvSeq,
    kvFree: Math.max(0, kvFree),
    memBatch,
    batch,
    step,
    stepAt,
    decode,
    memBound,
    prefill,
    rps,
    tokS: rps * O,
    perUser: step ? 1 / step : 0,
    ttft: batch ? prefill + step : 0,
    gen: batch ? prefill + O * step : 0,
    kvUsed: batch * kvSeq + sh * kvTok,
    usdHour: usd,
    usdPerM: rps ? usd / (rps * O * 3600) * 1e6 : Infinity
  };
}
var aiFmt = {
  gb: (b) => (b / 1e9 >= 100 ? Math.round(b / 1e9) : (b / 1e9).toFixed(1).replace(/\.0$/, "")) + " GB",
  mb: (b) => b >= 1e9 ? aiFmt.gb(b) : Math.round(b / 1e6) + " MB",
  ms: (s) => s >= 10 ? s >= 120 ? (s >= 600 ? Math.round(s / 60) : (s / 60).toFixed(1).replace(/\.0$/, "")) + " min" : Math.round(s) + " s" : s >= 1 ? s.toFixed(1) + " s" : Math.round(s * 1e3) + " ms",
  usd: (v) => !isFinite(v) ? "—" : v >= 100 ? "$" + Math.round(v).toLocaleString("en-US") : v >= 1 ? "$" + v.toFixed(2) : "$" + v.toFixed(3),
  n: (v) => v >= 1e6 ? (v / 1e6).toFixed(1).replace(/\.0$/, "") + "M" : v >= 1e4 ? Math.round(v / 1e3) + "k" : v >= 1e3 ? (v / 1e3).toFixed(1).replace(/\.0$/, "") + "k" : v >= 10 ? String(Math.round(v)) : v.toFixed(1).replace(/\.0$/, "")
};
Object.assign(SD_KIND, { gpu: "GPU model server", vector: "vector store" });
Object.assign(SD_RIG, { gpu: "gpu", vector: "vector" });
Object.assign(PL_CAP, { gpu: 20, vector: 1500 });
Object.assign(PL_MS, { gpu: 300, vector: 8 });
Object.assign(PL_COST, { gpu: 5e3, vector: 700 });
var AI_SEEN_KEY = "lr.aisd.opened";
var aiSeen = () => {
  try {
    return JSON.parse(store5.get(AI_SEEN_KEY) || "[]");
  } catch (e) {
    return [];
  }
};
var aiLessons = () => AI_CONCEPT_CATALOG.concat(AI_CATALOG).map((c) => c.id).filter((id) => SD_CONCEPTS[id] || SD_PROBLEMS[id]);
lrOn2("sd:open", () => {
  if (sd.deck === "ai" && aiLessons().includes(sd.id)) {
    const s = aiSeen();
    if (!s.includes(sd.id)) {
      s.push(sd.id);
      store5.set(AI_SEEN_KEY, JSON.stringify(s));
    }
  }
});
function aiOpenDeck(cat) {
  sdNextDeck("ai");
  sd.cat = cat || "concepts";
  sd.view = "list";
  setMode2("design");
}
function aiLive(el) {
  const nodes = [{ id: "users", kind: "client", x: 46, y: 92, label: "Users" }, { id: "gw", kind: "gateway", x: 170, y: 92, label: "API gateway" }, { id: "gpu", kind: "gpu", n: 3, x: 300, y: 92, label: "GPU servers" }], edges = [["users", "gw"], ["gw", "gpu"]];
  el.classList.add("ai-live");
  el.innerHTML = '<div class="ai-live-r"></div><p class="ml-live-n tnum"></p>';
  const R = Rig2.mount(el.firstChild, { id: "aihub", solid: true, w: 350, h: 184, label: "A model server fleet under live traffic", compact: true, tools: false, nodes, edges });
  const load = [18, 30, 42, 54, 42, 30];
  let i = 0;
  const show = () => {
    const M = RigModel2.solve({ nodes, edges, rps: load[i], reads: 1 });
    Rig2.paint(R, M);
    el.lastChild.textContent = `${load[i]} prompts a second · GPUs ${Math.round(M.node.gpu.util * 100)}% busy`;
  };
  el.firstChild.inert = true;
  Rig2.draw(R);
  show();
  if (RM3) return;
  const tick = () => {
    if (!document.contains(el)) return Rig2.stop(R);
    i = (i + 1) % load.length;
    show();
    setTimeout(tick, 2200);
  };
  setTimeout(tick, 2200);
}
if (AI_CONCEPT_CATALOG.length) lrTrack({
  id: "ai-sd",
  stats: () => [[AI_CONCEPT_CATALOG.length, "concepts"]].concat(AI_CATALOG.length ? [[AI_CATALOG.length, "design problems"]] : []),
  progress: () => {
    const all = aiLessons(), d = aiSeen().filter((x) => all.includes(x)).length;
    return d ? `${d} of ${all.length} opened` : "";
  },
  pct: () => {
    const all = aiLessons();
    return aiSeen().filter((x) => all.includes(x)).length / Math.max(1, all.length);
  },
  next: () => {
    const s = aiSeen(), n = AI_CONCEPT_CATALOG.find((c) => SD_CONCEPTS[c.id] && !s.includes(c.id));
    return n ? `${s.length ? "Continue" : "Start"}: ${n.title}` : "";
  },
  visual: (el) => aiLive(el),
  open: () => aiOpenDeck("concepts")
});
window.LR_AISD = Object.assign(window.LR_AISD || {}, { serve: aiServe, gpus: AI_GPUS, models: AI_MODELS, open: aiOpenDeck });

// src/js/70-aisd-1-retrieval.js
var AI_SHARD = { name: "r7g.2xlarge", vcpu: 8, ram: 64 * 2 ** 30, usd: 0.4284 };
var AI_VEC_RAM = 0.7;
var AI_VEC_META = 100;
var AI_VEC_BUSY = 0.7;
var AI_VEC_BOOK = 2e-7;
var AI_VEC_BW = 35e8;
var AI_VEC_NET = 1e-3;
var AI_ENCODERS = {
  small: { name: "small encoder", params: 33e6, dims: 384 },
  base: { name: "base encoder", params: 11e7, dims: 768 },
  large: { name: "large encoder", params: 335e6, dims: 1024 }
};
var AI_ENC_MFU = 0.25;
var AI_QUERY_TOKENS = 30;
var AI_ENC_WAIT = 5e-3;
function aiVector(o) {
  const n = Math.max(1, o.n || 1e6), dims = o.dims || 768, bits = o.bits || 32, M = o.M || 16, ef = o.ef || 64;
  const vecBytes = dims * bits / 8, perVec = vecBytes + 2 * M * 4 + AI_VEC_META;
  const usable = AI_SHARD.ram * AI_VEC_RAM, perShard = Math.floor(usable / perVec), shards = Math.ceil(n / perShard);
  const dist = AI_VEC_BOOK + vecBytes / AI_VEC_BW;
  const comps = o.exact ? Math.ceil(n / shards) : ef * M;
  const cpu = comps * dist;
  const qps = AI_SHARD.vcpu * AI_VEC_BUSY / cpu;
  const usdHour = shards * AI_SHARD.usd;
  return {
    n,
    dims,
    bits,
    M,
    ef,
    vecBytes,
    perVec,
    bytes: n * perVec,
    usable,
    perShard,
    shards,
    dist,
    comps,
    cpu,
    qps,
    ms: (cpu + (shards > 1 ? AI_VEC_NET : 0)) * 1e3,
    usdHour,
    usdMonth: usdHour * 730,
    exact: !!o.exact
  };
}
function aiEmbed(o) {
  const E = AI_ENCODERS[o.model || "base"], G = AI_GPUS[o.gpu || "l4"], chunk = o.chunk || 400;
  const tokS = G.flops * AI_ENC_MFU / (2 * E.params);
  return { E, G, chunk, tokS, chunkS: tokS / chunk, queryS: tokS / AI_QUERY_TOKENS, queryMs: 1e3 * (AI_ENC_WAIT + AI_QUERY_TOKENS / tokS), usdHour: G.usd };
}
function aiRerank(o) {
  const E = aiEmbed({ model: o.model, gpu: o.gpu }), top = o.top || 50, chunk = o.chunk || 400, tokens = top * (AI_QUERY_TOKENS + chunk);
  return { E: E.E, G: E.G, top, chunk, tokens, tokS: E.tokS, qps: E.tokS / tokens, ms: 1e3 * (AI_ENC_WAIT + tokens / E.tokS), usdHour: E.usdHour };
}
Object.assign(SD_KIND, { embed: "embedding service" });
Object.assign(SD_RIG, { embed: "embed" });
{
  const V = aiVector({}), Q = aiEmbed({});
  Object.assign(PL_CAP, { vector: Math.round(V.qps), embed: Math.round(Q.queryS) });
  Object.assign(PL_MS, { vector: V.ms, embed: Q.queryMs });
  Object.assign(PL_COST, { vector: Math.round(V.usdMonth), embed: Math.round(Q.usdHour * 730) });
}
(window.LR_AISD = window.LR_AISD || {}).vector = aiVector;
(window.LR_AISD = window.LR_AISD || {}).embed = aiEmbed;
(window.LR_AISD = window.LR_AISD || {}).rerank = aiRerank;

// src/js/70-aisd-2-traffic.js
var AI_LORA_SLOW = 0.1;
var AI_LORA_MATS = 4;
function aiGuard(o) {
  const E = aiEmbed({ model: o.model || "small", gpu: o.gpu }), tokens = Math.max(1, o.tokens || 500);
  return { E: E.E, G: E.G, tokens, tokS: E.tokS, qps: E.tokS / tokens, ms: 1e3 * (AI_ENC_WAIT + tokens / E.tokS), usdHour: E.usdHour };
}
function aiLora(o) {
  const M = AI_MODELS[o.model || "8b"], r = o.rank || 16, kv = M.kvHeads * M.headDim;
  const perLayer = r * ((M.hidden + M.hidden) * 2 + (M.hidden + kv) * 2);
  const params = perLayer * M.layers, bytes = params * 2, n = Math.max(0, o.n || 0);
  return { M, r, params, bytes, n, total: bytes * n, share: params / M.params };
}
Object.assign(SD_KIND, { semcache: "semantic cache", guard: "guardrail" });
Object.assign(SD_RIG, { semcache: "semcache", guard: "guard" });
{
  const C = aiVector({ n: 1e6, dims: 384 }), Gd = aiGuard({});
  Object.assign(PL_CAP, { semcache: Math.round(C.qps), guard: Math.round(Gd.qps) });
  Object.assign(PL_MS, { semcache: C.ms + 1, guard: Gd.ms });
  Object.assign(PL_COST, { semcache: Math.round(C.usdMonth), guard: Math.round(Gd.usdHour * 730) });
}
(window.LR_AISD = window.LR_AISD || {}).guard = aiGuard;
(window.LR_AISD = window.LR_AISD || {}).lora = aiLora;

// src/js/13-play.js
var PL_TICK = 250;
var PL_KEEP = 80;
var pl = { on: false, timer: null, anim: null, rps: 0, cache: true, n: {}, killed: false, hist: [], goals: {}, hold: {}, last: null, log: [], sel: null, warned: {} };
function plCfg() {
  return sdProb().play;
}
function plNodes() {
  return Object.fromEntries(sdProb().node.map((n) => [n.id, n]));
}
function plSet(id) {
  const c = plCfg(), o = (c.node || []).find((x) => x.id === id) || {}, k = plNodes()[id].kind;
  const S = o.serve && typeof aiServe === "function" ? aiServe(o.serve) : null;
  if (S) return { cap: S.rps, ms: S.ttft * 1e3, cost: S.usdHour * 730, n0: o.n ?? 1, max: o.max ?? 40, fixed: false, serve: S };
  const V = o.vec && typeof aiVector === "function" ? aiVector(o.vec) : null;
  if (V) return { cap: V.qps, ms: V.ms, cost: V.usdMonth, n0: o.n ?? 1, max: o.max ?? 40, fixed: false, vec: V };
  const RR = o.rerank && typeof aiRerank === "function" ? aiRerank(o.rerank) : null;
  if (RR) return { cap: RR.qps, ms: RR.ms, cost: RR.usdHour * 730, n0: o.n ?? 1, max: o.max ?? 40, fixed: false, rerank: RR };
  const GD = o.guard && typeof aiGuard === "function" ? aiGuard(o.guard) : null;
  if (GD) return { cap: GD.qps, ms: GD.ms, cost: GD.usdHour * 730, n0: o.n ?? 1, max: o.max ?? 40, fixed: false, guard: GD };
  const E = o.embed && typeof aiEmbed === "function" ? aiEmbed(o.embed) : null;
  if (E) return { cap: o.embed.chunk ? E.chunkS : E.queryS, ms: o.embed.chunk ? 1e3 * (AI_ENC_WAIT + E.chunk / E.tokS) : E.queryMs, cost: E.usdHour * 730, n0: o.n ?? 1, max: o.max ?? 40, fixed: false, embed: E };
  return { cap: o.cap ?? PL_CAP[k], ms: o.ms ?? PL_MS[k], cost: o.cost ?? PL_COST[k], n0: o.n ?? 1, max: o.max ?? 40, fixed: k === "client" || k === "ext" };
}
function plReset() {
  const c = plCfg();
  pl.rps = c.rps || 1e3;
  pl.cache = true;
  pl.killed = false;
  pl.hist = [];
  pl.hold = {};
  pl.log = [];
  pl.warned = {};
  pl.sel = null;
  pl.n = {};
  plInvolved().forEach((id) => pl.n[id] = plSet(id).n0);
  if (!pl.goals[sdProb().id]) pl.goals[sdProb().id] = {};
}
function plCacheLabel() {
  const f = (plCfg().flow || []).find((f2) => f2.cache);
  return f ? plNodes()[f.cache].label : "Cache";
}
function plInvolved() {
  const s = /* @__PURE__ */ new Set();
  (plCfg().flow || []).forEach((f) => f.path.forEach((id) => s.add(id)));
  return [...s];
}
function plModel(st2 = pl) {
  const c = plCfg(), N = plNodes(), load = {}, util = {}, lat = {}, drop = {};
  const flows = (c.flow || []).map((f) => {
    const hit = st2.cache && f.cache && st2.n[f.cache] > 0 ? f.hit ?? 0.9 : 0;
    const hops = [];
    let share = 1;
    for (const id of f.path) {
      if (f.cache === id && (!st2.cache || st2.n[id] === 0)) continue;
      hops.push([id, share]);
      if (f.cache === id) share *= 1 - hit;
    }
    return { f, hops, hit };
  });
  flows.forEach(({ f, hops }) => hops.forEach(([id, s]) => {
    load[id] = (load[id] || 0) + st2.rps * f.share * s;
  }));
  Object.keys(load).forEach((id) => {
    const S = plSet(id), n = S.fixed ? 1 : st2.n[id];
    if (!n) {
      util[id] = Infinity;
      drop[id] = 1;
      lat[id] = 0;
      return;
    }
    const u = load[id] / (S.cap * n);
    util[id] = u;
    drop[id] = u > 1 ? 1 - 1 / u : 0;
    lat[id] = u >= 1 ? S.ms * 25 : S.ms / Math.max(0.06, 1 - u);
  });
  let served = 0, total = 0, latSum = 0, worst = 0;
  flows.forEach(({ f, hops, hit }) => {
    let ok = 1, l = c.internet ?? 40, missL = 0, hitL = 0;
    hops.forEach(([id, s]) => {
      ok *= 1 - s * drop[id];
    });
    let before = true;
    hops.forEach(([id]) => {
      const v = lat[id];
      if (before) hitL += v;
      missL += v;
      if (id === f.cache) before = false;
    });
    const avg = l + (f.cache && hit ? hit * hitL + (1 - hit) * missL : missL);
    const tail = l + missL;
    served += st2.rps * f.share * ok;
    total += st2.rps * f.share;
    latSum += avg * f.share;
    worst = Math.max(worst, tail);
  });
  const err = total ? Math.max(0, 1 - served / total) : 0;
  const busiest = Object.keys(util).filter((id) => !plSet(id).fixed).sort((a, b) => util[b] - util[a])[0];
  const p95 = Math.round(Math.max(latSum * 1.3, worst * (err > 1e-3 ? 1.6 : 1.15)));
  const cost = plInvolved().reduce((a, id) => a + (plSet(id).fixed ? 0 : plSet(id).cost * st2.n[id]), 0);
  return { load, util, lat, drop, served: Math.round(served), err, p95, cost, busiest, flows };
}
function plFmt(n) {
  return n >= 1e6 ? (n / 1e6).toFixed(1).replace(/\.0$/, "") + "M" : n >= 1e3 ? (n / 1e3).toFixed(n >= 1e4 ? 0 : 1).replace(/\.0$/, "") + "k" : String(Math.round(n));
}
function plSlider(v) {
  return Math.round(Math.pow(10, 2 + v / 1e3 * 3.3));
}
function plUnslider(r) {
  return Math.round((Math.log10(Math.max(100, r)) - 2) / 3.3 * 1e3);
}
function plRender() {
  const P = sdProb(), c = plCfg(), root = $5("#sd-playground");
  if (!root) return;
  root.innerHTML = `
    <p class="pl-intro">${sdFmt(c.intro || "Set the traffic and see what breaks.")}</p>
    <div class="pl-goals" id="pl-goals"></div>
    <div class="sd-canvas pl-canvas" id="pl-canvas"></div>
    <div class="pl-ctl">
      <label class="pl-rps"><span>Traffic</span><input type="range" id="pl-rps" min="0" max="1000" value="${plUnslider(pl.rps)}" aria-label="Requests per second"><b id="pl-rps-v"></b></label>
      <div class="pl-btns">
        ${(c.flow || []).some((f) => f.cache) ? `<button type="button" class="btn" id="pl-cache" aria-pressed="${pl.cache}"></button>` : ""}
        <button type="button" class="btn" id="pl-chaos" title="Kill one server on the busiest path">Kill a server</button>
        <button type="button" class="btn" id="pl-reset">Reset</button>
      </div>
    </div>
    <div class="pl-box" id="pl-box"></div>
    <div class="pl-charts" id="pl-charts"></div>
    <div class="pl-log" id="pl-log" aria-live="polite"></div>`;
  $5("#pl-rps").oninput = (e) => {
    pl.rps = plSlider(+e.target.value);
    plTick(true);
  };
  const cb = $5("#pl-cache");
  if (cb) cb.onclick = () => {
    pl.cache = !pl.cache;
    const L = plCacheLabel();
    plSay(pl.cache ? `${L} back on. Most requests stop there again.` : `${L} off. Every request now goes past it to the boxes behind.`);
    plTick(true);
  };
  $5("#pl-chaos").onclick = plChaos;
  $5("#pl-reset").onclick = () => {
    plReset();
    plRender();
  };
  plDrawDiagram();
  plTick(true);
}
function plBadgeY(n) {
  const below = n.y + SD_LBL + 24;
  return below > SD_Y0 + SD_VH - 14 ? n.y - SD_WORK : below;
}
function plDrawDiagram() {
  $5("#pl-canvas").innerHTML = plDiagram("Click a part to add or remove servers.");
  sdFit($5("#pl-canvas"));
  const inv = new Set(plInvolved());
  $5("#pl-canvas").querySelectorAll("[data-pn]").forEach((g) => {
    const f = () => {
      if (!inv.has(g.dataset.pn) || plSet(g.dataset.pn).fixed) return;
      pl.sel = pl.sel === g.dataset.pn ? null : g.dataset.pn;
      plTick(true);
    };
    g.onclick = f;
    g.onkeydown = (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        f();
      }
    };
  });
  plDots();
}
function plDiagram(hint) {
  sdUseScale(sdProb());
  const P = sdProb(), N = plNodes(), inv = new Set(plInvolved());
  let h = `<svg class="sd-svg" viewBox="${sdViewBox()}" role="img" aria-label="Live architecture of ${esc5(P.title)}"><defs><radialGradient id="pl-orb" cx="35%" cy="32%" r="70%"><stop offset="0" class="sd-o0"/><stop offset=".45" class="sd-o1"/><stop offset="1" class="sd-o2"/></radialGradient></defs>${sdFloor("pl-fl")}`;
  P.edge.forEach(([a, b]) => {
    const w = sdWire(N[a], N[b]), on = inv.has(a) && inv.has(b);
    h += `<path class="sd-pipe ${on ? "used" : ""}" d="${w.d}"/><path class="sd-edge ${on ? "used" : ""}" d="${w.d}"/>`;
  });
  h += `<g id="pl-dots"></g>`;
  P.node.forEach((n) => {
    h += `<g class="sd-node k-${n.kind} ${inv.has(n.id) ? "" : "pl-idle"}" data-pn="${n.id}" tabindex="0" role="button" aria-label="${esc5(n.label)}">${sdBlock(n)}<g class="sd-top">${sdFace(n)}</g>` + (inv.has(n.id) && !plSet(n.id).fixed ? `<g class="pl-badge" transform="translate(${n.x},${plBadgeY(n)})"><rect x="-56" y="-12" width="112" height="22" rx="11"/><text y="4" id="pl-b-${n.id}"></text></g>` : "") + `</g>`;
  });
  h += `</svg>`;
  return `<div class="sd-stage">${h}</div><p class="sd-hint">${esc5(hint)}</p>`;
}
function plDots(st2 = pl) {
  if (st2.anim) cancelAnimationFrame(st2.anim);
  const N = plNodes(), g = $5("#pl-dots");
  if (!g) return;
  const t0 = performance.now();
  const frame = (t) => {
    if (!st2.on || !g.isConnected) return;
    const m = st2.last;
    if (!m) {
      st2.anim = requestAnimationFrame(frame);
      return;
    }
    let h = "";
    m.flows.forEach(({ f, hops }, fi) => {
      const per = Math.max(1, Math.min(6, Math.round(Math.log10(Math.max(10, st2.rps * f.share))) - 1));
      for (let i = 0; i < hops.length - 1; i++) {
        const src = hops[i][0] === f.cache && i && !f.through ? hops[i - 1][0] : hops[i][0];
        const a = N[src], b = N[hops[i + 1][0]], load = st2.rps * f.share * hops[i + 1][1];
        if (load < 1) continue;
        const w = sdWire(a, b), bad = (m.drop[hops[i + 1][0]] || 0) > 0.02, speed = 900 + 200 * i;
        const nd = Math.max(1, Math.round(per * Math.min(1, hops[i + 1][1] * 1.5)));
        for (let d = 0; d < nd; d++) {
          const k = ((t - t0) / speed + d / nd + fi * 0.37) % 1, at = w.at(k);
          h += `<circle class="pl-dot rig-pkt${bad ? " bad" : ""}" r="${bad ? 4.5 : 4}" cx="${at.x.toFixed(1)}" cy="${at.y.toFixed(1)}"/>`;
        }
      }
    });
    g.innerHTML = h;
    st2.anim = requestAnimationFrame(frame);
  };
  st2.anim = requestAnimationFrame(frame);
}
function plTick(now) {
  const m = plModel();
  pl.last = m;
  if (!now || !pl.hist.length) {
    pl.hist.push({ p95: m.p95, served: m.served, err: m.err });
    if (pl.hist.length > PL_KEEP) pl.hist.shift();
  } else pl.hist[pl.hist.length - 1] = { p95: m.p95, served: m.served, err: m.err };
  const v = $5("#pl-rps-v");
  if (v) v.textContent = plFmt(pl.rps) + " requests a second";
  const cb = $5("#pl-cache");
  if (cb) {
    cb.textContent = `${plCacheLabel()}: ${pl.cache ? "on" : "off"}`;
    cb.setAttribute("aria-pressed", pl.cache);
    cb.classList.toggle("off", !pl.cache);
  }
  plBoxes(m);
  plBox(m);
  plCharts(m);
  plGoals(m);
  plNarrate(m);
}
function plBoxes(m, st2 = pl) {
  plInvolved().forEach((id) => {
    const g = document.querySelector(`[data-pn="${id}"]`), u = m.util[id], b = $5("#pl-b-" + id);
    if (!g) return;
    const lvl = !isFinite(u) ? "dead" : u > 1 ? "over" : u > 0.75 ? "warm" : u > 0 ? "ok" : "idle";
    g.classList.remove("pl-ok", "pl-warm", "pl-over", "pl-dead", "pl-sel");
    g.classList.add("pl-" + lvl);
    if (st2.sel === id) g.classList.add("pl-sel");
    if (b) b.textContent = !isFinite(u) ? "all servers down" : `${st2.n[id]} × · ${u === void 0 ? "idle" : Math.round(u * 100) + "% busy"}`;
  });
}
function plBox(m) {
  const box = $5("#pl-box");
  if (!box) return;
  if (!pl.sel) {
    box.innerHTML = `<p class="sd-mini">Tip: click a box on the diagram to add or remove its servers.</p>`;
    return;
  }
  const n = plNodes()[pl.sel], S = plSet(pl.sel), u = m.util[pl.sel];
  box.innerHTML = `<div class="pl-sel"><div><b>${esc5(n.label)}</b> <span class="sd-mini">${esc5(n.tools || "")}</span></div>
    <div class="pl-sel-row"><button type="button" class="btn" id="pl-minus" ${pl.n[pl.sel] ? "" : "disabled"}>Remove a server</button><span class="pl-count"><b>${pl.n[pl.sel]}</b> server${pl.n[pl.sel] === 1 ? "" : "s"}</span><button type="button" class="btn" id="pl-plus" ${pl.n[pl.sel] >= S.max ? "disabled" : ""}>Add a server</button></div>${S.max < 40 && pl.n[pl.sel] >= S.max ? `<p class="sd-mini">There can only be ${S.max === 1 ? "one" : S.max} of these. Adding servers cannot fix it.</p>` : ""}
    <p class="sd-mini">${S.serve ? `Each server runs one copy of the ${esc5(S.serve.M.name)} (${S.serve.bits}-bit) on ${S.serve.tp} × ${esc5(S.serve.G.name)} and finishes about <b>${plFmt(S.cap)}</b> requests a second (batches of ${S.serve.batch}, ${S.serve.P} tokens in and ${S.serve.O} out each). The first token arrives after about <b>${Math.round(S.ms)} ms</b> when not busy. It costs about $${Math.round(S.cost).toLocaleString("en-US")} a month.` : `Each server handles about <b>${plFmt(S.cap)}</b> requests a second and adds about <b>${S.ms} ms</b> when not busy. It costs about $${S.cost} a month.`} Right now it gets <b>${plFmt(m.load[pl.sel] || 0)}</b> a second${isFinite(u) && u > 0 ? `, so it is <b>${Math.round(u * 100)}%</b> busy` : ""}.</p></div>`;
  $5("#pl-minus").onclick = () => {
    pl.n[pl.sel]--;
    if (!pl.n[pl.sel]) plSay(`${n.label}: every server is gone.`);
    plTick(true);
  };
  $5("#pl-plus").onclick = () => {
    pl.n[pl.sel]++;
    plTick(true);
  };
}
function plVictim(m, st2 = pl) {
  const ids = plInvolved().filter((id) => !plSet(id).fixed && st2.n[id] > 0 && (m.load[id] || 0) > 0).sort((a, b) => (m.util[b] || 0) - (m.util[a] || 0));
  return ids.find((i) => plNodes()[i].kind === "service") || ids[0];
}
function plChaos() {
  const id = plVictim(pl.last || plModel());
  if (!id) return;
  pl.n[id]--;
  pl.killed = true;
  const n = plNodes()[id];
  plSay(pl.n[id] ? `A ${n.label} server crashed. ${pl.n[id]} left: the others take its share.` : `The only ${n.label} server crashed. Nothing is left to answer those requests!`, "bad");
  pl.sel = id;
  plTick(true);
}
function plSpark(vals, cls, max) {
  const W = 200, H = 46, mx = max || Math.max(1, ...vals);
  const pts = vals.map((v, i) => `${(i / (PL_KEEP - 1) * W).toFixed(1)},${(H - Math.min(1, v / mx) * (H - 4) - 2).toFixed(1)}`).join(" ");
  return `<svg viewBox="0 0 ${W} ${H}" class="pl-spark ${cls}" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}"/></svg>`;
}
function plCharts(m) {
  const el = $5("#pl-charts");
  if (!el) return;
  const H = pl.hist, p = H.map((x) => x.p95), s = H.map((x) => x.served), e = H.map((x) => x.err * 100);
  const pc = m.p95 > 300 ? "bad" : m.p95 > 120 ? "warn" : "good", ec = m.err > 0.05 ? "bad" : m.err > 5e-3 ? "warn" : "good";
  el.innerHTML = `
    <div class="pl-chart"><span>Slowest 5% of requests (p95)</span><b class="${pc}">${m.p95 >= 1e4 ? plFmt(m.p95 / 1e3) + " s" : plFmt(m.p95) + " ms"}</b>${plSpark(p, pc)}</div>
    <div class="pl-chart"><span>Answered per second</span><b>${plFmt(m.served)}</b>${plSpark(s, "good")}</div>
    <div class="pl-chart"><span>Failed requests</span><b class="${ec}">${(m.err * 100).toFixed(m.err < 0.01 ? 1 : 0)}%</b>${plSpark(e, ec, 100)}</div>
    <div class="pl-chart"><span>Servers cost</span><b>$${plFmt(m.cost)}/mo</b><p class="sd-mini">${m.busiest ? `Busiest: ${esc5(plNodes()[m.busiest].label)} at ${isFinite(m.util[m.busiest]) ? Math.round(m.util[m.busiest] * 100) + "%" : "down"}` : ""}</p></div>`;
}
function plGoalMet(g, m) {
  if (g.rps && pl.rps < g.rps) return false;
  if (g.p95 && m.p95 > g.p95) return false;
  if (g.err !== void 0 && m.err * 100 > g.err) return false;
  if (g.cost && m.cost > g.cost) return false;
  if (g.cache !== void 0 && pl.cache !== g.cache) return false;
  if (g.killed && !pl.killed) return false;
  if (g.overload && !((m.util[g.overload] || 0) > 1)) return false;
  return true;
}
function plGoals(m) {
  const el = $5("#pl-goals"), done = pl.goals[sdProb().id], G = plCfg().goal || [];
  if (!el) return;
  G.forEach((g, i) => {
    if (done[i]) return;
    if (plGoalMet(g, m)) {
      pl.hold[i] = (pl.hold[i] || 0) + 1;
      if (pl.hold[i] * PL_TICK >= (g.hold ?? 3) * 1e3) {
        done[i] = true;
        plSay(`Goal reached: ${g.text}${g.win ? " " + g.win : ""}`, "good");
      }
    } else pl.hold[i] = 0;
  });
  const n = G.filter((g, i) => done[i]).length;
  el.innerHTML = `<div class="pl-goals-h">Goals <b>${n} of ${G.length}</b></div><ol>${G.map((g, i) => {
    const prog = done[i] ? 1 : Math.min(1, (pl.hold[i] || 0) * PL_TICK / ((g.hold ?? 3) * 1e3));
    return `<li class="${done[i] ? "done" : prog ? "going" : ""}"><span class="pl-tick" aria-hidden="true">${done[i] ? "✓" : i + 1}</span><span>${sdFmt(g.text)}</span>${!done[i] && prog ? `<span class="pl-prog" style="--p:${prog}"></span>` : ""}</li>`;
  }).join("")}</ol>`;
}
function plSay(t, cls) {
  pl.log.unshift({ t, cls: cls || "" });
  pl.log = pl.log.slice(0, 4);
  const el = $5("#pl-log");
  if (el) el.innerHTML = pl.log.map((x, i) => `<p class="${x.cls}${i ? " old" : ""}">${sdFmt(x.t)}</p>`).join("");
}
function plNarrate(m) {
  plInvolved().forEach((id) => {
    const u = m.util[id], n = plNodes()[id], st2 = !isFinite(u) ? "dead" : u > 1 ? "over" : u > 0.8 ? "warm" : "ok", was = pl.warned[id] || "ok";
    if (st2 === was || plSet(id).fixed) return;
    pl.warned[id] = st2;
    if (st2 === "over") plSay(`${n.label} is overloaded (${Math.round(u * 100)}% of what it can take). Requests are queuing and timing out. ${pl.n[id] >= plSet(id).max ? "It cannot be scaled by adding servers: send it less work, or split its data." : `Add servers${n.kind === "db" ? ", add read replicas, or put a cache in front" : ""}.`}`, "bad");
    else if (st2 === "warm") plSay(`${n.label} is getting busy (${Math.round(u * 100)}%). Latency climbs fast near 100%.`, "warn");
    else if (st2 === "ok" && was !== "ok") plSay(`${n.label} is comfortable again.`, "good");
  });
}
function plStart() {
  plStop();
  pl.on = true;
  if (!pl.n || !Object.keys(pl.n).length || pl.pid !== sdProb().id) {
    pl.pid = sdProb().id;
    plReset();
  }
  plRender();
  pl.timer = setInterval(() => plTick(false), PL_TICK);
}
function plStop() {
  pl.on = false;
  if (pl.timer) {
    clearInterval(pl.timer);
    pl.timer = null;
  }
  if (pl.anim) {
    cancelAnimationFrame(pl.anim);
    pl.anim = null;
  }
}
window.LR_PLAY = { state: () => pl, model: () => plModel(), cfg: () => plCfg(), fixed: (id) => plSet(id).fixed, set: (r) => {
  pl.rps = r;
  plTick(true);
} };

// src/js/13s-story.js
import { $ as $6, RM as RM4, esc as esc6, store as store6 } from "lr-shell";

// src/js/13u-live-kit.js
function kRand(seed) {
  let a = seed >>> 0;
  return () => {
    a = a + 1831565813 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
var GO = 0;
var WAIT = 1;
var WORK = 2;
function kPlay({ n, rate, seed, make, setup, keep, look = 0, even }) {
  const R = kRand(seed || 7), gap = (m) => even ? m * (0.8 + 0.4 * R()) : -Math.log(1 - R()) * m, H = [], out = [];
  let seq = 0, left = n;
  const Q = [], O = [];
  let size = 0;
  const push = (t, f) => {
    const i = seq++;
    let k = size++;
    while (k) {
      const p = k - 1 >> 1, q = Q[p];
      if (q <= t) break;
      Q[k] = q;
      O[k] = O[p];
      H[k] = H[p];
      k = p;
    }
    Q[k] = t;
    O[k] = i;
    H[k] = f;
  };
  const pop = () => {
    const f = H[0];
    s.t = Q[0];
    const n2 = --size, t = Q[n2], i = O[n2], e = H[n2];
    H[n2] = null;
    let k = 0;
    for (; ; ) {
      let c = 2 * k + 1;
      if (c >= n2) break;
      const d = c + 1;
      if (d < n2 && (Q[d] < Q[c] || Q[d] === Q[c] && O[d] < O[c])) c = d;
      const q = Q[c];
      if (q > t || q === t && O[c] > i) break;
      Q[k] = q;
      O[k] = O[c];
      H[k] = H[c];
      k = c;
    }
    if (n2) {
      Q[k] = t;
      O[k] = i;
      H[k] = e;
    }
    return f;
  };
  const s = {
    t: 0,
    R,
    exp: (m) => -Math.log(1 - R()) * m,
    on: () => left > 0,
    at: (t, f) => push(t, f),
    st: (id, c, o) => Object.assign({ id, c, busy: 0, q: [], done: 0, work: 0, used: 0, idle: [] }, o),
    /* a place in S is given back: the first in line gets it */
    free(S) {
      S.busy--;
      next(S);
    },
    wake: (S) => next(S),
    /* something that is not a user's request (a health check, a copy to a replica): drawn, never counted */
    side(g, o) {
      const r = Object.assign({ t0: s.t, t3: Infinity, leg: [], bg: 1 }, o);
      out.push(r);
      step(r, g(r), null);
      return r;
    }
  };
  const next = (S) => {
    while (S.busy < S.c && S.q.length) {
      const w = S.lifo ? S.q.pop() : S.q.shift();
      if (w.gone) continue;
      S.busy++;
      w.go();
    }
  };
  function step(r, g, end) {
    const x = g.next();
    if (x.done) {
      if (end) end();
      else r.t3 = s.t;
      return;
    }
    const v = x.value;
    const on = () => step(r, g, end);
    if (typeof v === "number") return push(s.t + v, on);
    const [k, a, b, ms, cls, seen] = v;
    if (k === "go" || k === "back") {
      if (keep) r.leg.push([GO, a, b, s.t, s.t + Math.max(seen || look, ms), cls || (r.bg ? "ask" : k === "go" ? "req" : "res"), k === "back"]);
      return push(s.t + ms, on);
    }
    if (k === "all") {
      let open = a.length;
      if (!open) return on();
      a.forEach((c) => step(r, c, () => {
        if (!--open) on();
      }));
      return;
    }
    if (k === "in" || k === "take") {
      const from = k === "in" ? ms : b, t = s.t, S = a, look2 = k === "in" ? cls : ms;
      const go = () => {
        if (keep && s.t > t) r.leg.push([WAIT, S.id, from, t, s.t]);
        r.wait = (r.wait || 0) + s.t - t;
        if (k === "take") return on();
        const w = S.idle.length ? S.idle.shift() : S.used++;
        r.w = w;
        if (keep) r.leg.push([WORK, S.id, from, s.t, s.t + b, look2, w]);
        S.work += b;
        push(s.t + b, () => {
          S.idle.push(w);
          S.done++;
          S.busy--;
          next(S);
          on();
        });
      };
      if (S.busy < S.c && !S.q.length) {
        S.busy++;
        go();
      } else S.q.push({ go, r });
    }
  }
  const arrive = () => {
    const r = { t0: s.t, t3: Infinity, leg: [], i: n - left };
    out.push(r);
    left--;
    step(r, make(r, s), null);
    if (left > 0) push(s.t + gap(1e3 / (typeof rate === "function" ? rate(s.t) : rate)), arrive);
  };
  if (setup) setup(s);
  push(gap(1e3 / (typeof rate === "function" ? rate(0) : rate)), arrive);
  while (size) pop()();
  if (keep) out.sort((a, b) => a.t0 - b.t0);
  if (keep) out.forEach((r) => {
    r.show = Math.max(r.t3, ...r.leg.map((l) => l[4]));
  });
  out.sim = s;
  return out;
}
function kFleet(c, { w = 4, max = 4, ms = 20, rtt = 40, name = "App", group = "App servers", user = "Users", tightUser = "Users", kind = "app", lb = c.n > 1 } = {}) {
  const F = { w, ms, rtt, lb, name, group, user, tightUser, kind, n: c.n, down: c.down || 0, up: Math.max(0, c.n - (c.down || 0)), many: c.n > max, S: [] };
  F.cap = F.up * w * 1e3 / ms;
  F.id = (i) => "s" + (F.many ? 0 : i);
  F.setup = (s) => {
    F.S = Array.from({ length: F.up }, (_, i) => s.st(F.id(i), w));
  };
  F.via = function* (r, s, body) {
    const last = lb ? "lb" : F.id(0);
    yield ["go", "u", last, rtt / 2];
    if (!F.up) {
      r.bad = 1;
      yield ["back", "u", last, rtt / 2, "fail"];
      return;
    }
    const o = Math.floor(s.R() * F.up);
    let x = F.S[o];
    for (let j = 1; j < F.up; j++) {
      const y = F.S[(o + j) % F.up];
      if (y.busy + y.q.length < x.busy + x.q.length) x = y;
    }
    r.srv = F.S.indexOf(x);
    yield* body(x, last);
    const cls = r.bad ? "fail" : "res";
    if (lb) {
      yield ["back", "lb", x.id, 2.4, cls];
      yield ["back", "u", "lb", rtt / 2 - 2.4, cls];
    } else yield ["back", "u", x.id, rtt / 2, cls];
  };
  F.parts = (tight, look = {}, o = {}) => {
    const N = [kPart("u", "client", tight ? tightUser : user, 0, 0)], E = [], ids = [];
    if (c.off) return [N, E, ids, 0];
    if (lb) {
      N.push(kPart("lb", "lb", tight ? "LB" : "Load balancer", 2.9, 0));
      E.push(["u", "lb"]);
    }
    const x = lb ? 5.8 : 3.6, from = lb ? "lb" : "u";
    if (F.many) {
      ids.push("s0");
      N.push(kPart("s0", kind, `${tight ? group.split(" ")[0] : group} ×${c.n}`, x, 0, Object.assign({ n: Math.min(6, c.n), down: Math.min(F.down, 5) }, look, o)));
      E.push([from, "s0"]);
    } else for (let i = 0; i < c.n; i++) {
      const dead = i >= F.up, y = i - (c.n - 1) / 2;
      ids.push("s" + i);
      N.push(kPart("s" + i, kind, c.n === 1 ? o.one || name + " server" : name + " " + (i + 1), x + y * 0.7, y * 2.3, dead ? { n: 1, down: 1, tag: "Down", state: "dead" } : Object.assign({ pips: w <= 4 ? 1 : 0 }, look, c.n > 3 && look.state !== "over" ? { tag: "" } : {}, o)));
      E.push([from, "s" + i]);
    }
    return [N, E, ids, x + 3.2 + (F.many || c.n < 2 ? 0 : 0.3)];
  };
  return F;
}
function kStats(q, rate) {
  const a = q.filter((r) => !r.bg), b = a.slice(Math.floor(a.length * 0.1)), ok = b.filter((r) => !r.bad && isFinite(r.t3)), T = Float64Array.from(ok, (r) => r.t3 - r.t0).sort(), at = (p) => T.length ? T[Math.min(T.length - 1, Math.floor(p * T.length))] : NaN;
  const avg = T.reduce((s, v) => s + v, 0) / (T.length || 1), top = (at(0.99) || 1) * 1.25, bins = new Array(24).fill(0);
  T.forEach((v) => {
    bins[Math.min(23, Math.floor(v / top * 24))]++;
  });
  return { p50: at(0.5), p95: at(0.95), p99: at(0.99), avg, top, bins, bad: 1 - ok.length / (b.length || 1), out: rate * ok.length / (b.length || 1), wait: ok.reduce((s, r) => s + (r.wait || 0), 0) / (ok.length || 1), flight: rate * avg / 1e3 };
}
var kThin = (q, every) => {
  if (every > 1) q.forEach((r, i) => {
    if (!r.bg && i % every) r.leg = r.leg.filter((l) => l[0] === WAIT);
  });
  return q;
};
var kGate = (s, id) => s.st(id, 0);
var kOpen = (s, G) => {
  G.c = 1e9;
  s.wake(G);
};
function kKeep(f, max = 300) {
  const m = /* @__PURE__ */ new Map();
  return (c) => {
    const k = JSON.stringify(c);
    if (m.has(k)) return m.get(k);
    if (m.size > max) m.clear();
    const v = f(c);
    m.set(k, v);
    return v;
  };
}
function kDots(c, sc, q, t, put, wait, work) {
  if (c.off) return { now: 0, queue: 0, rows: 0 };
  let now = 0, queue = 0;
  const line = {}, busy = {};
  for (let i = q.lo || 0; i < q.length; i++) {
    const r = q[i];
    if (r.t0 > t) break;
    if ((r.show || r.t3) < t) {
      if (i === (q.lo || 0)) q.lo = i + 1;
      continue;
    }
    if (!r.bg && r.t3 >= t) now++;
    for (const l of r.leg) {
      if (t < l[3] || t >= l[4]) continue;
      const f = (t - l[3]) / (l[4] - l[3]);
      if (l[0] === GO) put(l[1], l[2], l[6] ? 1 - f : f, l[5]);
      else if (l[0] === WAIT) {
        const k = l[1] + "|" + l[2];
        line[k] = (line[k] || 0) + 1;
        queue++;
      } else {
        busy[l[1]] = (busy[l[1]] || 0) + 1;
        if (l[5] === "slow") work(l[1], "slow");
        const hop = Math.min(6, (l[4] - l[3]) * 0.5);
        if (l[2] && t - l[3] < hop) put(l[2], l[1], (t - l[3]) / hop, l[5] || "req", l[6]);
      }
    }
  }
  Object.entries(line).forEach(([k, v]) => {
    const [id, from] = k.split("|");
    wait(id, from, v);
  });
  sc.nodes.forEach((n) => {
    if (n.pips) work(n.id, busy[n.id] || 0);
  });
  return { now, queue, rows: 0 };
}
function kSpots(n) {
  const m = n > 4 ? Math.ceil(n / 2) : n;
  return Array.from({ length: n }, (_, i) => {
    const b = i >= m, k = b ? i - m : i, w = b ? n - m : m, y = (k - (w - 1) / 2) * 2.3;
    return [(b ? 3.1 : 0) + y * 0.3, y + (b && w === m ? 1.15 : 0)];
  });
}
var kAt = (X, Y) => [0.921 * X - 0.695 * Y, 0.389 * X + 1.645 * Y];
var kPart = (id, kind, label, x, y, o) => Object.assign({ id, kind, label, x, y }, o);
var kLoad = (b) => ({ state: b >= 1 ? "over" : b >= 0.9 ? "hot" : b >= 0.7 ? "warm" : "ok", tag: b >= 1 ? "Overloaded" : Math.round(b * 100) + "% busy" });
var kN = (v) => v == null || !isFinite(v) ? "–" : Math.abs(v) >= 1e6 ? (v / 1e6).toFixed(v >= 1e7 ? 0 : 1) + "M" : Math.round(v).toLocaleString("en");
var kMs = (v) => v == null || !isFinite(v) ? "–" : v >= 1e4 ? Math.round(v / 1e3) + " s" : v >= 1e3 ? (v / 1e3).toFixed(1) + " s" : v < 9.95 && v % 1 ? v.toFixed(1) + " ms" : Math.round(v) + " ms";
var kPct = (v) => !isFinite(v) ? "–" : v > 0 && v < 95e-4 ? (v * 100).toFixed(1) + "%" : v > 0.99 && v < 1 ? Math.min(99.9, v * 100).toFixed(1) + "%" : Math.round(v * 100) + "%";
var kRow = (a, b, c) => `<div class="st-row${c ? " " + c : ""}"><span>${a}</span><b>${b}</b></div>`;
function kBars(rows) {
  const m = Math.max(...rows.map((r) => r[1]).filter(isFinite), 1e-9);
  return `<div class="st-bars">${rows.map(([t, v, w, tone, me]) => `<div class="${tone || ""}${me ? " me" : ""}"><span>${t}</span><i><u style="width:${(100 * Math.min(1, (isFinite(v) ? v : m) / m)).toFixed(1)}%"></u></i><b>${w}</b></div>`).join("")}</div>`;
}
function kCurve(pts, me, lo, hi, bad) {
  const W = 210, H = 84, x0 = Math.min(...pts.map((p) => p[0])), x1 = Math.max(...pts.map((p) => p[0])), top = Math.max(...pts.map((p) => p[1])) * 1.04 || 1, x = (v) => 4 + (Math.max(x0, Math.min(x1, v)) - x0) / (x1 - x0 || 1) * (W - 8), y = (v) => H - 4 - Math.min(1, v / top) * (H - 10);
  return `<svg viewBox="0 0 ${W} ${H + 14}" class="st-plot"><path class="ax" d="M4 4V${H - 4}H${W - 4}"/><path class="ln" d="M${pts.map(([a, b]) => x(a).toFixed(1) + " " + y(b).toFixed(1)).join("L")}"/>${me ? `<circle class="me${bad ? " bad" : ""}" cx="${x(me[0]).toFixed(1)}" cy="${y(me[1]).toFixed(1)}" r="5"/>` : ""}<text x="4" y="${H + 11}">${lo}</text><text x="${W - 4}" y="${H + 11}" text-anchor="end">${hi}</text></svg>`;
}
var kGrow = (rps, out) => {
  const g = out ? (rps - out) / out : Infinity;
  return kRow("Arriving", kN(rps) + "/s") + kRow("Getting out", kN(out) + "/s") + kRow("Wait after 1 minute", kMs(6e4 * g), "bad") + kRow("Wait after 5 minutes", kMs(3e5 * g), "bad");
};
var kCards = (M, more) => [
  { k: "p50", t: "Half answered in", v: M.stuck ? NaN : M.p50, fmt: (v) => isFinite(v) ? kMs(v) : M.stuck ? "no limit" : "–", tone: M.stuck ? "bad" : "" },
  { k: "p99", t: M.stuck ? "A new request waits" : "Slowest 1% over", v: M.stuck ? NaN : M.p99, fmt: (v) => isFinite(v) ? kMs(v) : M.stuck ? "no limit" : "–", tone: M.stuck ? "bad" : "" },
  ...more
];
var kBusyCard = (v, t = "Servers busy") => ({ k: "busy", t, v, fmt: kPct, tone: v >= 0.9 ? "bad" : v >= 0.7 ? "warm" : "good" });
var kFailCard = (v) => ({ k: "bad", t: "Failed", v, fmt: kPct, tone: v > 1e-3 ? "bad" : "good" });
function kDiff(a, A, b, B, set, out) {
  const D = [];
  set.forEach(([k, t, w]) => {
    const v = typeof k === "function" ? k : (c) => c[k], x = v(a), y = v(b);
    if (x !== y && x != null && y != null) D.push({ t, x: w ? w(x) : x, y: w ? w(y) : y });
  });
  out.forEach(([t, v, w, less]) => {
    const x = v(A), y = v(B);
    if (x == null || y == null || Number.isNaN(x) || Number.isNaN(y) || w(x) === w(y) || Math.abs(x - y) < 0.04 * Math.abs(x)) return;
    D.push({ t, x: w(x), y: w(y), good: less == null ? void 0 : less ? y < x : y > x });
  });
  return D;
}
var kP99 = ["Slowest 1%", (M) => M.stuck ? Infinity : M.p99, (v) => v === Infinity ? "no limit" : kMs(v), true];
var kBusyOut = ["Servers busy", (M) => M.busy, (v) => isFinite(v) ? kPct(v) : "none left", true];
var kFail = ["Failed", (M) => M.bad, kPct, true];
function kPopular(n, a = 1) {
  const c = new Float64Array(n);
  let s = 0;
  for (let i = 0; i < n; i++) c[i] = s += 1 / Math.pow(i + 1, a);
  const p = (i) => (c[i] - (i ? c[i - 1] : 0)) / s;
  return { p, pick(u) {
    let lo = 0, hi = n - 1;
    u *= s;
    while (lo < hi) {
      const m = lo + hi >> 1;
      if (c[m] < u) lo = m + 1;
      else hi = m;
    }
    return lo;
  } };
}
function kWater(rows, end) {
  const all = rows.reduce((s, r) => s + r[1], 0), top = end || all || 1;
  let at = 0;
  return `<div class="st-water">${rows.map(([t, ms, tone]) => {
    const a = at;
    at += ms;
    return `<div class="${tone || ""}"><span>${t}</span><i><u style="margin-left:${(100 * a / top).toFixed(1)}%;width:${Math.max(1.5, 100 * ms / top).toFixed(1)}%"></u></i><b>${ms ? kMs(ms) : "–"}</b></div>`;
  }).join("")}</div>`;
}

// src/js/13s-story.js
import { RIG_KINDS as RIG_KINDS2 } from "lr-shell";
import { s3Floor, s3Grid, s3Image, s3Light, s3Picture, s3Plate, s3Road } from "lr-shell";
var ST_K = 100;
var ST_YAW = -0.4;
var ST_SLOW = 25;
var ST_F = s3Floor(ST_K, ST_YAW, ST_K, ST_K, 0, 0);
var ST_PLATE = s3Plate(ST_F);
var SD_LIVE = {};
var st = { host: null, raf: null, nodes: /* @__PURE__ */ new Map(), wires: /* @__PURE__ */ new Map(), cam: null, dots: [], t: 0, paused: false };
var stStop = () => {
  if (st.raf) cancelAnimationFrame(st.raf);
  st.raf = null;
};
var stOn = () => !!st.raf;
function stCfg(S, k) {
  const L = SD_LIVE[S.live], c = Object.assign({}, L.base);
  for (let i = 0; i < k; i++) Object.assign(c, S.step[i].set || {});
  if (!k) c.off = 1;
  return L.fix ? L.fix(c) : c;
}
function stMount(host, L, label) {
  stStop();
  host.innerHTML = `<div class="st-stage" id="st-stage"><svg class="sd-svg st-svg" id="st-svg" role="img" aria-label="${esc6(label)}"><defs>${s3Grid(ST_F, "st-fl")}</defs><g class="st-world"><rect class="s3-floor" x="-4000" y="-4000" width="8000" height="8000" fill="url(#st-fl)"/><g class="st-wires"></g><g class="st-nodes"></g><g class="st-dots"></g></g></svg>
    <dl class="st-cards" id="st-cards" aria-live="off"></dl>
    <div class="st-tools"><button type="button" class="ghost" id="st-replay"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.6-5.9M4 4v5h5"/></svg>Replay</button><button type="button" class="ghost" id="st-pause" aria-pressed="false">Pause</button></div>
    <p class="st-legend" aria-label="What the dots are"><span class="req">request</span><span class="res">answer</span><span class="wait">waiting</span>${(L.legend || []).map(([c, w]) => `<span class="${c}">${esc6(w)}</span>`).join("")}<i id="st-speed"></i></p>
    <div class="st-panel" id="st-panel" hidden></div></div>`;
  Object.assign(st, { host, L, svg: $6("#st-svg"), world: host.querySelector(".st-world"), nodes: /* @__PURE__ */ new Map(), wires: /* @__PURE__ */ new Map(), cam: null, dots: [], paused: false, c: null, q: null, t: 0, runs: 0, shown: {} });
  st.gW = host.querySelector(".st-wires");
  st.gN = host.querySelector(".st-nodes");
  st.gD = host.querySelector(".st-dots");
  if (innerWidth <= 640) {
    const old = document.querySelector(".st-under");
    if (old) old.remove();
    const p = $6("#st-panel"), cap = $6("#sd-cap");
    (cap && host.id === "sd-canvas" ? cap : $6("#st-stage")).after(p);
    p.classList.add("st-under");
  }
  $6("#st-pause").onclick = () => {
    st.paused = !st.paused;
    const b = $6("#st-pause");
    b.textContent = st.paused ? "Resume" : "Pause";
    b.setAttribute("aria-pressed", st.paused);
  };
  $6("#st-replay").onclick = () => {
    if (st.paused) $6("#st-pause").click();
    if (st.replay) st.replay();
  };
  stRoom();
  let W = 0;
  if (window.ResizeObserver) new ResizeObserver(() => {
    const box = $6("#st-stage");
    if (st.host !== host || !box) return;
    const w = box.clientWidth;
    if (w !== W) {
      W = w;
      stRoom();
      if (st.c) stFrame(false);
    }
  }).observe($6("#st-stage"));
}
function stRoom() {
  const box = $6("#st-stage");
  if (!box || st.host.id !== "sd-canvas" || innerWidth <= 640) return;
  let top = box.getBoundingClientRect().top + scrollY;
  for (let e = box.parentElement; e && e !== document.body; e = e.parentElement) top += e.scrollTop;
  box.style.setProperty("--st-rest", Math.max(372, Math.ceil(top) + 72) + "px");
}
function stSet(c, o = {}) {
  const L = st.L, go = o.animate && !RM4, was = st.M;
  st.c = c;
  st.M = L.solve(c);
  st.sc = L.scene(c, innerWidth <= 640);
  st.key = o.panel;
  const v = st.slow = typeof L.slow === "function" ? L.slow(c) : L.slow || ST_SLOW, say = $6("#st-speed");
  if (say) say.textContent = v === 1 ? "Shown at the speed of real life" : v >= 1 ? `Shown ${v} times slower than real life` : `Shown ${Math.round(1 / v)} times faster than real life`;
  if (say && L.thin && L.thin(c) > 1) say.textContent += `, 1 request in ${L.thin(c)} drawn`;
  const now = performance.now(), seen = /* @__PURE__ */ new Set();
  let late = 0;
  st.sc.nodes.forEach((n) => {
    seen.add(n.id);
    let g = st.nodes.get(n.id);
    const look = JSON.stringify([n.kind, n.n || 1, n.down || 0, n.state === "over", n.state === "dead"]);
    if (!g) {
      g = { x: n.x, y: n.y, el: null };
      st.nodes.set(n.id, g);
      stNode(g, n, go, late++ * 130);
    } else {
      if (g.look !== look || g.n.label !== n.label || g.n.tag !== n.tag || g.n.state !== n.state) stPaint(g, n, go && (g.look !== look || g.n.label !== n.label));
    }
    g.look = look;
    g.n = n;
    g.from = [g.x, g.y];
    g.to = [n.x, n.y];
    g.t0 = go ? now : -1e9;
  });
  [...st.nodes].forEach(([id, g]) => {
    if (!seen.has(id)) {
      st.nodes.delete(id);
      g.el.classList.add("st-gone");
      setTimeout(() => g.el.remove(), go ? 420 : 0);
    }
  });
  const keys = new Set(st.sc.edges.map((e) => e.join("|")));
  [...st.wires].forEach(([k, w]) => {
    if (!keys.has(k)) {
      st.wires.delete(k);
      w.el.remove();
    }
  });
  st.sc.edges.forEach(([a, b]) => {
    const k = a + "|" + b;
    if (st.wires.has(k)) return;
    const el = document.createElementNS("http://www.w3.org/2000/svg", "path");
    el.setAttribute("class", "st-wire" + (go ? " grow" : ""));
    el.setAttribute("pathLength", 1);
    if (go) el.style.setProperty("--at", late * 130 + 260 + "ms");
    st.gW.append(el);
    st.wires.set(k, { a, b, el });
  });
  const no = 1 + ++st.runs, play = () => {
    if (st.runs + 1 !== no || st.L !== L) return;
    st.q = L.run(c, 4e3, no);
    if (RM4) stLive();
  };
  st.q = null;
  stDark(0);
  stSoon(play);
  st.t = stFrom();
  st.hold = go && late ? now + 650 : 0;
  stCards(go && was);
  stPanel();
  stFrame(go);
  if (!st.raf) st.raf = requestAnimationFrame(stTick);
  if (RM4) stPlace(now);
}
var stSoon = (f) => requestAnimationFrame(() => setTimeout(f, 0));
function stAhead(S, k) {
  clearTimeout(st.ahead);
  const L = st.L, host = st.host, jobs = [], small = innerWidth <= 640, on = () => st.L === L && st.host === host && host.isConnected;
  for (let i = k + 1; i <= S.step.length; i++) {
    const c = stCfg(S, i), p = L.panels[S.step[i - 1].panel];
    jobs.push(() => L.solve(c), () => {
      L.scene(c, small);
      if (p) p(c, L.solve(c));
    });
  }
  const next = () => {
    if (!on() || !jobs.length) return;
    const t = performance.now();
    jobs.shift()();
    const d = performance.now() - t;
    if (d > 80 && !st.used) {
      const go = () => {
        if (st.used) return;
        st.used = true;
        if (on()) st.ahead = setTimeout(next, 60);
      };
      ["pointermove", "pointerdown", "keydown"].forEach((e) => addEventListener(e, go, { once: true, passive: true }));
      return;
    }
    st.ahead = setTimeout(next, Math.max(20, d));
  };
  const now = performance.now(), quick = now - (st.step || -1e9) < 1500;
  st.step = now;
  st.ahead = setTimeout(next, !k ? 300 : RM4 || quick ? 60 : 900);
}
function stNode(g, n, go, at) {
  const el = document.createElementNS("http://www.w3.org/2000/svg", "g"), tint = RIG_KINDS2[SD_RIG[n.kind] || n.kind].tint;
  el.setAttribute("class", `sd-node st-node${go ? " new" : ""}${n.small ? " small" : ""}`);
  el.dataset.node = n.id;
  el.style.setProperty("--k", tint);
  el.style.setProperty("--at", at + "ms");
  el.innerHTML = `<g class="st-in"><g class="sd-spot">${s3Image(ST_F, s3Light(tint), "s3-light")}<path class="sd-box" d="${ST_PLATE}"/></g><path class="sd-ring" d="${ST_PLATE}"/><g class="rig-g"></g></g><g class="st-px st-name" transform="translate(0,${0.42 * ST_K})"><text class="sd-lbl" text-anchor="middle" y="15"></text><g class="st-pips"></g></g><g class="st-px st-tag" transform="translate(0,${-0.98 * ST_K})"></g>`;
  g.el = el;
  st.gN.append(el);
  g.n = n;
  stPaint(g, n, false);
}
function stPaint(g, n, ring) {
  const el = g.el, tint = RIG_KINDS2[SD_RIG[n.kind] || n.kind].tint;
  el.querySelector(".rig-g").innerHTML = s3Image(ST_F, s3Picture(n.kind, tint, { n: n.n, down: n.down, bad: n.state === "over", yaw: ST_YAW }), "s3-pic");
  el.querySelector(".rig-g").setAttribute("transform", n.zoom ? `scale(${n.zoom})` : "");
  el.querySelector(".sd-lbl").textContent = n.label;
  el.dataset.state = n.state || "";
  const w = n.tag ? n.tag.length * 7.1 + 26 : 0;
  el.querySelector(".st-tag").setAttribute("transform", `translate(0,${(n.low ? 0.42 : -0.98) * ST_K})`);
  el.querySelector(".st-tag").innerHTML = n.tag ? `<g><g transform="translate(0,${n.low ? 47 : 0})"><rect x="${-w / 2}" y="-22" width="${w}" height="20" rx="10"/><circle cx="${-w / 2 + 11}" cy="-12" r="3.5"/><text x="${7}" y="-8" text-anchor="middle">${esc6(n.tag)}</text></g></g>` : "";
  el.querySelector(".st-pips").innerHTML = n.pips ? Array.from({ length: n.pips > 1 ? n.pips : 4 }, (_, i) => `<circle cx="${(i - ((n.pips > 1 ? n.pips : 4) - 1) / 2) * 11}" cy="27" r="3.6"/>`).join("") : "";
  if (ring) {
    const r = el.querySelector(".sd-ring"), c = r.cloneNode();
    c.style.setProperty("--at", "0ms");
    r.replaceWith(c);
  }
}
var ST_X = /* @__PURE__ */ ((o) => (x, y) => {
  const p = ST_F.at(x, y);
  return [p.x - o.x, p.y - o.y];
})(ST_F.at(0, 0));
var ST_A = ST_X(1, 0);
var ST_B = ST_X(0, 1);
var ST_D = ST_A[0] * ST_B[1] - ST_A[1] * ST_B[0];
function stApart(s, tight, slim) {
  const N = st.sc.nodes, W = N.map((n) => {
    const p = ST_F.at(n.x, n.y), x = p.x * s, y = p.y * s, w = n.label.length * 3.7 + 5, foot = y + 0.42 * ST_K * s, B = [[x - w, x + w, foot, foot + 22]];
    if (n.tag && !tight) {
      const v = n.tag.length * 3.55 + 16, top = n.low ? foot + 25 : y - 0.98 * ST_K * s - 22;
      B.push([x - v, x + v, top - (n.state === "over" && !n.low ? 16 : 0), top + 20]);
    }
    return B;
  });
  let any = false;
  const move = (n, dx, dy) => {
    n.x += (dx * ST_B[1] - dy * ST_B[0]) / ST_D / s;
    n.y += (dy * ST_A[0] - dx * ST_A[1]) / ST_D / s;
  };
  for (let i = 0; i < N.length; i++) for (let j = i + 1; j < N.length; j++) {
    let up = 0, side = 0;
    W[i].forEach((a) => W[j].forEach((b) => {
      const x = Math.min(a[1], b[1]) - Math.max(a[0], b[0]), y = Math.min(a[3], b[3]) - Math.max(a[2], b[2]);
      if (x > 1 && y > 1) {
        up = Math.max(up, y);
        side = Math.max(side, x);
      }
    }));
    if (!up) continue;
    any = true;
    const p = ST_F.at(N[i].x, N[i].y), q = ST_F.at(N[j].x, N[j].y), flat = !slim && (Math.abs(q.y - p.y) * s < 24 || side < up);
    const d = (flat ? side : up) / 2 + 2, z = flat ? q.x >= p.x ? 1 : -1 : q.y >= p.y ? 1 : -1;
    move(N[i], flat ? -z * d : 0, flat ? 0 : -z * d);
    move(N[j], flat ? z * d : 0, flat ? 0 : z * d);
  }
  return any;
}
function stFrame(go) {
  const box = $6("#st-stage");
  if (!box) return;
  const W = box.clientWidth, H = box.clientHeight;
  if (!W || !H) return;
  const rel = (e) => {
    const r = e.getBoundingClientRect(), b = box.getBoundingClientRect();
    return { x: r.left - b.left, y: r.top - b.top, w: r.width, h: r.height };
  };
  const busy = [$6("#st-cards"), box.querySelector(".st-tools"), $6("#st-panel"), box.querySelector(".st-legend")].filter((e) => e && !e.hidden && e.offsetWidth).map(rel);
  st.sc.nodes.forEach((n) => {
    if (n.x0 == null) {
      n.x0 = n.x;
      n.y0 = n.y;
    }
    n.x = n.x0;
    n.y = n.y0;
  });
  const at = (p, s, x, y) => ({ l: p.x * s + x - Math.max(0.74 * ST_K * s, p.name), r: p.x * s + x + Math.max(0.74 * ST_K * s, p.name), t: p.y * s + y - 0.98 * ST_K * s - p.tag, b: p.y * s + y + 0.42 * ST_K * s + p.foot });
  const fit = () => {
    const parts = st.sc.nodes.map((n) => {
      const p = ST_F.at(n.x, n.y);
      return { x: p.x, y: p.y, name: Math.max(n.label.length * 7.4, (n.tag || "").length * 7.1 + 26) / 2 + 4, word: n.label.length * 3.7 + 4, foot: n.low ? 66 : n.pips ? 34 : 20, tag: n.tag && !n.low ? 40 : 0 };
    });
    let best2 = null;
    box.classList.remove("tight");
    for (const tight of [false, true]) for (let s = 1.1; s >= 0.14 && !best2; s -= 0.04) {
      if (tight && !box.classList.contains("tight")) {
        box.classList.add("tight");
        parts.forEach((p) => {
          p.tag = 0;
          p.foot = 20;
          p.name = p.word;
        });
      }
      const B = parts.map((p) => at(p, s, 0, 0)), l = Math.min(...B.map((b2) => b2.l)), r = Math.max(...B.map((b2) => b2.r)), t = Math.min(...B.map((b2) => b2.t)), b = Math.max(...B.map((q) => q.b));
      if (r - l > W - 16 || b - t > H - 12) continue;
      for (let i = 0; i <= 14; i++) for (let j = 0; j <= 14; j++) {
        const x = 8 - l + (W - 16 - (r - l)) * i / 14, y = 6 - t + (H - 12 - (b - t)) * j / 14;
        const hit = B.some((q) => busy.some((o) => q.l + x < o.x + o.w + 6 && q.r + x > o.x - 6 && q.t + y < o.y + o.h + 4 && q.b + y > o.y - 4));
        if (hit) continue;
        const off = Math.abs(i - 7) + Math.abs(j - 7);
        if (!best2 || off < best2.off) best2 = { s, x, y, off };
      }
    }
    return best2;
  };
  let best = fit();
  for (let k = 0; k < 24 && best && stApart(best.s, box.classList.contains("tight"), W < 480); k++) best = fit();
  st.sc.nodes.forEach((n) => {
    const g = st.nodes.get(n.id);
    if (g) g.to = [n.x, n.y];
  });
  if (!best) {
    const parts = st.sc.nodes.map((n) => ST_F.at(n.x, n.y)), c = parts.reduce((a, p) => [a[0] + p.x / parts.length, a[1] + p.y / parts.length], [0, 0]);
    best = { s: 0.36, x: W / 2 - c[0] * 0.36, y: H / 2 - c[1] * 0.36 };
  }
  st.svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  st.camFrom = go && st.cam ? Object.assign({}, st.cam) : best;
  st.camTo = best;
  st.camT = go && st.cam ? performance.now() : -1e9;
  stCam(performance.now());
}
var stEase = (k) => k < 0.5 ? 4 * k * k * k : 1 - Math.pow(2 - 2 * k, 3) / 2;
var stPart = (now, t0, D) => Math.max(0, Math.min(1, (now - t0) / D));
function stCam(now) {
  const k = stEase(stPart(now, st.camT, 750)), a = st.camFrom, b = st.camTo;
  st.cam = { s: a.s + (b.s - a.s) * k, x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
  st.world.setAttribute("transform", `translate(${st.cam.x.toFixed(2)} ${st.cam.y.toFixed(2)}) scale(${st.cam.s.toFixed(4)})`);
  st.world.style.setProperty("--px", (1 / st.cam.s).toFixed(4));
}
function stPlace(now) {
  st.nodes.forEach((g) => {
    const k = stEase(stPart(now, g.t0, 750));
    g.x = g.from[0] + (g.to[0] - g.from[0]) * k;
    g.y = g.from[1] + (g.to[1] - g.from[1]) * k;
    const p = g.p = ST_F.at(g.x, g.y), s = `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`;
    if (g.s !== s) {
      g.s = s;
      g.el.setAttribute("transform", s);
    }
  });
  const all = [...st.nodes.values()], far = (g) => Math.round(ST_F.at(g.n.x0 ?? g.n.x, g.n.y0 ?? g.n.y).y), o = all.map((g) => [far(g), g]).sort((a, b) => a[0] - b[0] || (a[1].n.id < b[1].n.id ? -1 : 1)).map((v) => v[1]), ids = o.map((g) => g.n.id).join();
  if (ids !== st.order) {
    st.order = ids;
    o.forEach((g) => st.gN.append(g.el));
  }
  st.wires.forEach((w) => {
    const A = st.nodes.get(w.a), B = st.nodes.get(w.b);
    if (!A || !B) return;
    const key = A.s + B.s;
    if (w.key === key) return;
    w.key = key;
    const P = w.P = s3Road(ST_F, A.p, B.p);
    w.el.setAttribute("d", `M${P[0]}C${P[1]} ${P[2]} ${P[3]}`);
    w.at = (t) => {
      const u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
      return [a * P[0][0] + b * P[1][0] + c * P[2][0] + d * P[3][0], a * P[0][1] + b * P[1][1] + c * P[2][1] + d * P[3][1]];
    };
    w.len = Math.hypot(P[3][0] - P[0][0], P[3][1] - P[0][1]) || 1;
  });
}
function stTick(now) {
  if (!st.host || !st.host.isConnected || !$6("#st-stage")) return stStop();
  const dt = Math.min(60, now - (st.last || now));
  st.last = now;
  if (now - st.camT < 900) stCam(now);
  stPlace(now);
  stCount(now);
  if (!document.hidden && !RM4 && !st.paused && now > st.hold) st.t += dt / st.slow;
  if (!RM4) stLive();
  st.raf = requestAnimationFrame(stTick);
}
var stFrom = () => st.M.stuck ? (st.c.rtt || 40) / 2 : st.L.warm ? st.L.warm(st.c) : 900 + (st.c.rtt || 40);
var stDark = (i) => {
  for (let j = i; j < st.dots.length; j++) if (st.dots[j]._c !== "off") {
    st.dots[j]._c = "off";
    st.dots[j].setAttribute("class", "st-dot off");
  }
};
function stLive() {
  if (!st.cam) return;
  const q = st.q, L = st.L;
  if (!q) return;
  if (RM4) stPlace(performance.now());
  if (st.t > q[q.length - 1].t0 - 50 || st.M.stuck && st.t > 12e3) {
    q.lo = 0;
    st.t = stFrom();
  }
  let i = 0;
  const dot = (x, y, cls, r) => {
    let d = st.dots[i];
    if (!d) {
      d = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      st.gD.append(d);
      st.dots.push(d);
    }
    i++;
    if (d._c !== cls) {
      d._c = cls;
      d.setAttribute("class", "st-dot " + cls);
    }
    d.setAttribute("cx", x.toFixed(1));
    d.setAttribute("cy", y.toFixed(1));
    d.setAttribute("r", (r || 4.5) / st.cam.s);
  };
  const quiet = performance.now() < st.hold, slow = /* @__PURE__ */ new Set(), pips = {};
  const wire = (a, b) => st.wires.get(a + "|" + b);
  const asked = /* @__PURE__ */ new Set(), seen = L.dots(
    st.c,
    st.sc,
    q,
    st.t,
    (a, b, f, cls) => {
      const w = wire(a, b);
      if (!w || !w.at || quiet) return;
      const [x, y] = w.at(Math.max(0, Math.min(1, f))), side = cls === "res" ? 5 / st.cam.s : -5 / st.cam.s;
      dot(x, y + side * 0.55, cls);
    },
    (id, from, n) => {
      asked.add(id);
      const w = wire(from, id) || [...st.wires.values()].find((v) => v.b === id);
      const g = st.nodes.get(id);
      if (!w || !w.at || !g) return;
      const gap = 11 / st.cam.s / w.len, room = Math.max(3, Math.floor(0.92 / gap)), k = quiet ? 0 : Math.min(n, room);
      for (let j = 0; j < k; j++) {
        const [x, y] = w.at(1 - 0.02 - j * gap);
        dot(x, y - 3 / st.cam.s, "wait", 5);
      }
      stBadge(g, n > 1 && !quiet ? n + " waiting" : "");
    },
    (id, v) => {
      if (v === "slow") slow.add(id);
      else pips[id] = v;
    }
  );
  stDark(i);
  st.nodes.forEach((g, id) => {
    if (g.badge && !asked.has(id)) stBadge(g, "");
    if (g.n.pips) {
      const n = pips[id] || 0;
      if (g.lit !== n) {
        g.lit = n;
        g.el.querySelectorAll(".st-pips circle").forEach((c, j) => c.classList.toggle("on", j < n));
      }
    }
    const s = slow.has(id);
    if (g.slow !== s) {
      g.slow = s;
      g.el.classList.toggle("st-slow", s);
    }
  });
  st.seen = seen;
  const e = st.host.querySelector("[data-live=now]");
  if (RM4 || performance.now() - (st.said || 0) > 250) {
    st.said = performance.now();
    if (e) e.textContent = seen.now;
    if (st.M.stuck && !RM4) {
      const c = $6('#st-cards [data-c="p99"] dd');
      const wait = 1e3 * (seen.queue + seen.rows) / st.M.out;
      if (c) c.textContent = kMs(wait) + " ↑";
    }
  }
}
function stBadge(g, t) {
  if (g.badge === t) return;
  g.badge = t;
  let b = g.el.querySelector(".st-badge");
  if (!t) {
    if (b) b.remove();
    return;
  }
  if (!b) {
    b = document.createElementNS("http://www.w3.org/2000/svg", "g");
    b.setAttribute("class", "st-badge");
    g.el.querySelector(".st-tag").after(b);
    b.outerHTML = `<g class="st-px st-badge" transform="translate(0,${(g.n.low ? 0.42 : -0.98) * ST_K})"><g><text text-anchor="middle" y="${g.n.low ? 62 : g.n.tag ? -28 : -8}"></text></g></g>`;
    b = g.el.querySelector(".st-badge");
  }
  b.querySelector("text").textContent = t;
}
function stCards(go) {
  const el = $6("#st-cards"), C = st.L.cards(st.c, st.M), t0 = performance.now();
  el.hidden = !!st.c.off;
  st.host.querySelector(".st-legend").hidden = !!st.c.off;
  if (el.children.length !== C.length) el.innerHTML = C.map((c) => `<div data-c="${c.k}"><dt>${esc6(c.t)}</dt><dd></dd></div>`).join("");
  C.forEach((c, i) => {
    const d = el.children[i], old = st.shown[c.k];
    d.className = c.tone || "";
    d.querySelector("dt").textContent = c.t;
    d.classList.toggle("st-ch", !!go && old != null && c.fmt(old) !== c.fmt(c.v));
    c.el = d.querySelector("dd");
    c.from = go && old != null && isFinite(old) && isFinite(c.v) ? old : c.v;
    c.t0 = t0;
    st.shown[c.k] = c.v;
  });
  st.cards = C;
  stCount(go ? t0 : t0 + 1e4);
}
function stCount(now) {
  if (!st.cards) return;
  let live = false;
  st.cards.forEach((c) => {
    if (st.M.stuck && c.k === "p99" && c.done) return;
    const k = stEase(stPart(now, c.t0, 700));
    if (k < 1) live = true;
    else c.done = true;
    c.el.textContent = c.fmt(c.from + (c.v - c.from) * k);
  });
  if (!live) st.cards = null;
}
function stPanel() {
  const el = $6("#st-panel"), p = st.key && st.L.panels[st.key];
  el.hidden = !p;
  if (!p) return;
  const [t, h] = p(st.c, st.M);
  el.innerHTML = `<h3>${esc6(t)}</h3>${h}`;
}
function stShow(S, k, animate) {
  const host = $6("#sd-canvas"), L = SD_LIVE[S.live], s = k ? S.step[k - 1] : null;
  if (st.host !== host || !$6("#st-stage")) {
    stMount(host, L, S.title);
  }
  st.replay = () => {
    if (k) {
      stSet(stCfg(S, k - 1), { panel: k > 1 ? S.step[k - 2].panel : null });
      setTimeout(() => {
        if (st.host === host && $6("#st-stage")) stSet(stCfg(S, k), { animate: true, panel: s.panel });
      }, 500);
    } else stSet(stCfg(S, 0));
  };
  stSet(stCfg(S, k), { animate, panel: s && s.panel });
  stAhead(S, k);
}
function stWords(S, k) {
  const L = SD_LIVE[S.live], n = S.step.length;
  if (!k) return `<div class="sd-count">${n} steps</div><h2 class="st-t">${esc6(S.title)}</h2><p>${sdFmt(S.intro)}</p>`;
  const s = S.step[k - 1], a = stCfg(S, k - 1), b = stCfg(S, k), D = k > 1 ? L.diff(a, L.solve(a), b, L.solve(b)) : [];
  return `<div class="sd-count">Step <b>${k}</b> of ${n}<span class="st-kind ${esc6(s.kind)}">${esc6(s.kind)}</span></div><h2 class="st-t">${esc6(s.t)}</h2><p>${sdFmt(s.say)}</p>` + (D.length ? `<div class="st-diff"><h3>What changed</h3><dl>${D.map((d) => `<div${d.good == null ? "" : ` class="${d.good ? "good" : "bad"}"`}><dt>${esc6(d.t)}</dt><dd>${esc6(d.x)} <span aria-label="to">→</span> <b>${esc6(d.y)}</b></dd></div>`).join("")}</dl></div>` : "") + (s.idea ? `<p class="st-idea"><b>Keep this</b> ${sdFmt(s.idea)}</p>` : "");
}
function stOperate(id) {
  const L = SD_LIVE[id], O = L.operate, root = $6("#sd-playground"), key = "lr.sd.live." + id, done = new Set(JSON.parse(store6.get(key) || "[]"));
  let S = Object.assign({}, L.base, O.start), panel = O.panels[0][0];
  root.innerHTML = `<div class="st-op"><div class="st-board"><div id="st-host"></div><div class="st-why" id="st-why" aria-live="polite"></div></div><aside class="st-side"><div class="st-goals" id="st-goals"></div><div class="st-ctl" id="st-ctl"></div></aside></div>`;
  stMount($6("#st-host"), L, "The live system");
  const apply = (go) => {
    stSet(O.fix ? O.fix(Object.assign({}, S)) : L.fix ? L.fix(S) : Object.assign({}, S), { animate: go, panel });
    $6("#st-why").innerHTML = `<h3>Why it behaves like this</h3><p>${sdFmt(O.why(st.c, st.M))}</p>`;
    let hit = null;
    O.goals.forEach((g, i) => {
      if (!done.has(i) && g.test(st.c, st.M)) {
        done.add(i);
        hit = i;
      }
    });
    if (hit != null) store6.set(key, JSON.stringify([...done]));
    goals(hit);
  };
  const goals = (hit) => {
    const all = $6("#st-goals details"), open = !!all && all.open, next = O.goals.findIndex((g, i) => !done.has(i));
    $6("#st-goals").innerHTML = `<h3>Try this <span>${done.size} of ${O.goals.length} done</span></h3>${hit != null ? `<p class="st-won"><b>Done.</b> ${sdFmt(O.goals[hit].win)}</p>` : ""}${next >= 0 ? `<p class="st-next">${sdFmt(O.goals[next].text)}</p>` : '<p class="st-next">All done. Keep changing things and see what breaks first.</p>'}<details${open ? " open" : ""}><summary>All ${O.goals.length} goals</summary><ol>${O.goals.map((g, i) => `<li class="${done.has(i) ? "done" : i === next ? "on" : ""}${i === hit ? " just" : ""}"><span class="st-gn">${done.has(i) ? "✓" : i + 1}</span><div>${sdFmt(g.text)}${done.has(i) ? `<p>${sdFmt(g.win)}</p>` : ""}</div></li>`).join("")}</ol></details>`;
  };
  const seg = (k, label, opts) => `<div class="lab-grp"><span class="lab-grp-h">${esc6(label)}</span><div class="seg-tabs" role="group" aria-label="${esc6(label)}">${opts.map(([v, t]) => `<button type="button" data-k="${k}" data-v="${esc6(JSON.stringify(v))}" aria-pressed="${JSON.stringify(k === "panel" ? panel : S[k]) === JSON.stringify(v)}">${esc6(t)}</button>`).join("")}</div></div>`;
  const counts = O.counts || [];
  const U = O.per || [1, "a second"], pace = (v) => `${Math.round(v * U[0]).toLocaleString("en")} ${U[1]}`;
  const ctl = () => {
    const el = $6("#st-ctl"), lg = (v) => !O.rps ? 0 : Math.round(1e3 * Math.log(v / O.rps[0]) / Math.log(O.rps[1] / O.rps[0]));
    el.innerHTML = `${O.rps ? `<label class="lab-grp st-range"><span class="lab-grp-h">${esc6(O.rate || "Traffic")} <output id="st-rps-o">${pace(S.rps)}</output></span><input type="range" id="st-rps" min="0" max="1000" value="${lg(S.rps)}" aria-label="${esc6(O.rate || "Traffic")}"></label>` : ""}
      ${counts.filter((g) => !g.when || g.when(S)).map((g) => {
      const N = g.unit || "server", least = g.least ?? 1;
      return `<div class="st-srv"><span class="lab-grp-h">${esc6(g.t)}</span><div class="st-srv-b"><button type="button" class="btn" data-act="less" data-of="${g.k}" aria-label="Remove a ${N}" ${S[g.k] <= least ? "disabled" : ""}>−</button><b>${S[g.k]}</b><button type="button" class="btn" data-act="more" data-of="${g.k}" aria-label="Add a ${N}" ${S[g.k] >= g.most ? "disabled" : ""}>+</button></div>${g.down ? `<button type="button" class="btn st-kill" data-act="kill" data-of="${g.k}" ${S[g.k] - (S[g.down] || 0) < 1 ? "disabled" : ""}>Kill a ${N}</button><button type="button" class="btn" data-act="heal" data-of="${g.k}" ${S[g.down] ? "" : "disabled"}>Bring it back</button>` : ""}</div>`;
    }).join("")}
      ${O.segs.filter((g) => !g.when || g.when(S)).map((g) => seg(g.k, g.t, g.o)).join("")}${seg("panel", "Picture on the board", O.panels)}
      <button type="button" class="ghost st-reset" data-act="reset">Start again</button>`;
    if (O.rps) $6("#st-rps").oninput = (e) => {
      const v = O.rps[0] * Math.pow(O.rps[1] / O.rps[0], e.target.value / 1e3);
      S.rps = ((x) => x < 100 ? Math.round(x / (O.per ? 1 : 5)) * (O.per ? 1 : 5) : Math.round(x / 10) * 10)(v * U[0]) / U[0];
      $6("#st-rps-o").textContent = pace(S.rps);
      clearTimeout(st.wait);
      st.wait = setTimeout(() => {
        if ($6("#st-host")) apply(true);
      }, 60);
    };
    el.querySelectorAll("[data-k]").forEach((b) => b.onclick = () => {
      const v = JSON.parse(b.dataset.v);
      if (b.dataset.k === "panel") panel = v;
      else S[b.dataset.k] = v;
      ctl();
      apply(true);
      const same = [...el.querySelectorAll("[data-k]")].find((x) => x.dataset.k === b.dataset.k && x.dataset.v === b.dataset.v);
      if (same) same.focus();
    });
    el.querySelectorAll("[data-act]").forEach((b) => b.onclick = () => {
      const a = b.dataset.act, g = counts.find((x) => x.k === b.dataset.of);
      if (a === "more") S[g.k]++;
      if (a === "less") {
        S[g.k]--;
        if (g.down) S[g.down] = Math.min(S[g.down] || 0, S[g.k]);
      }
      if (a === "kill") S[g.down] = (S[g.down] || 0) + 1;
      if (a === "heal") S[g.down]--;
      if (a === "reset") {
        S = Object.assign({}, L.base, O.start);
        panel = O.panels[0][0];
      }
      ctl();
      apply(true);
      const same = el.querySelector(`[data-act="${a}"]${g ? `[data-of="${g.k}"]` : ""}:not([disabled])`);
      if (same) same.focus();
    });
  };
  st.replay = () => stSet(st.c, { panel });
  ctl();
  apply(false);
}
window.LR_LIVE = { state: () => ({ c: st.c, M: st.M, t: st.t, seen: st.seen, paused: st.paused, ready: !!st.q, nodes: [...st.nodes.keys()], at: st.camTo }), chapters: () => Object.keys(SD_LIVE), solve: (id, c) => SD_LIVE[id].solve(c), cfg: stCfg, range: (id) => SD_LIVE[id].operate.rps, run: (id, ...a) => SD_LIVE[id].run(...a) };

// src/js/12-design.js
import { RIG_GLYPH, RIG_KINDS as RIG_KINDS3 } from "lr-shell";
import { s3Fit, s3Grid as s3Grid2, s3Image as s3Image2, s3Light as s3Light2, s3Picture as s3Picture2, s3Plate as s3Plate2, s3Road as s3Road2 } from "lr-shell";

// src/js/20-ops.js
import { $ as $7, RM as RM5, esc as esc7, store as store7 } from "lr-shell";
import { toast } from "lr-shell";
import { opKey, opSaved } from "lr-shell";
import { Auth } from "lr-shell";
import { Rig as Rig3, rigFmt as rigFmt2, rigRand } from "lr-shell";
var OP_BEATS = [["problem", "The problem"], ["observe", "Observe"], ["experiment", "Experiment"], ["concept", "The concept"], ["why", "Why it works"], ["challenge", "Challenge"], ["test", "Test yourself"], ["takeaway", "Takeaway"]];
var OPS = {};
var OP_LABS = /* @__PURE__ */ new Set([
  "dns",
  "client-server",
  "inside-a-server",
  "networking",
  "request-lifecycle",
  "transport",
  "handshakes",
  "api-styles",
  "http-apis",
  "http-versions",
  "proxies",
  "sync-async",
  "capacity",
  "connection-pooling",
  "latency",
  "rate-limiting",
  "bloom-filters",
  "consistent-hashing",
  "databases",
  "geospatial",
  "indexing",
  "object-storage",
  "resharding",
  "search",
  "transactions",
  "unique-ids",
  "cap",
  "consistency-models",
  "distributed-locks",
  "distributed-transactions",
  "raft",
  "saga",
  "service-discovery",
  "backpressure",
  "delivery-guarantees",
  "job-scheduling",
  "outbox-cdc",
  "pubsub",
  "realtime",
  "request-journeys",
  "stream-processing",
  "cqrs",
  "event-sourcing",
  "multi-tenancy",
  "auth-sessions",
  "authorization",
  "disaster-recovery",
  "fault-tolerance",
  "idempotency",
  "network-security",
  "observability",
  "slos",
  "autoscaling",
  "containers",
  "cost",
  "deployments",
  "kubernetes",
  "multi-region",
  "regions-zones",
  "serverless",
  "ai-capacity",
  "streaming-tokens",
  "tokens-cost",
  "admission-control",
  "ai-fallbacks",
  "lora-adapters",
  "model-routing",
  "ai-agents",
  "ai-evals",
  "ai-observability",
  "guardrails",
  "ml-platforms",
  "ai-cost",
  "batch-inference",
  "prefix-reuse",
  "semantic-caching",
  "chunking-embeddings",
  "hybrid-search",
  "index-freshness",
  "rag-path",
  "vector-stores",
  "continuous-batching",
  "gpu-autoscaling",
  "gpu-memory",
  "kv-paging",
  "quantization",
  /* live traffic chapters (15z-live-*.js) */
  "cdn",
  "scaling",
  "microservices",
  "ai-request-path",
  "model-parallelism",
  "url-shortener",
  "ad-clicks",
  "api-metering",
  "audit-log",
  "chat",
  "collab-editor",
  "distributed-cache",
  "email-delivery",
  "feature-flags",
  "file-sync",
  "fraud-check",
  "id-generator",
  "inference-router",
  "inventory-hold",
  "job-scheduler",
  "leaderboard",
  "local-reviews",
  "metrics",
  "news-feed",
  "notifications",
  "online-exam",
  "payments",
  "photo-sharing",
  "product-search",
  "rate-limiter",
  "ride-hailing",
  "ticket-booking",
  "top-k",
  "video-streaming",
  "warehouse-tracking",
  "web-crawler",
  "webhooks",
  "code-assistant",
  "content-moderation",
  "doc-indexing",
  "eval-platform",
  "finetuned-models",
  "meeting-transcription",
  "rag-chat",
  "rec-feed",
  "semantic-search",
  "support-agent"
]);
var op = { id: null, L: null, S: null, beat: 0, timer: 0, R: null, hist: [], held: 0, quiz: {}, layoutKey: "" };
function opSave(patch) {
  const s = Object.assign(opSaved(op.id), patch);
  store7.set(opKey(op.id), JSON.stringify(s));
  if (typeof Auth !== "undefined" && Auth.save) Auth.save();
}
function opStop() {
  if (op.timer) {
    clearInterval(op.timer);
    op.timer = 0;
  }
  if (op.R) {
    Rig3.stop(op.R);
    op.R = null;
  }
}
function opHas(id) {
  return !!OPS[id];
}
function opMixQ(parts, q) {
  const tot = parts.reduce((s, p) => s + p[0], 0);
  if (tot <= 0) return 0;
  const tail = (t) => parts.reduce((s, [w, m]) => s + (m > 0 ? w * Math.exp(-t / m) : 0), 0) / tot;
  let lo = 0, hi = 1;
  while (tail(hi) > 1 - q && hi < 1e6) hi *= 2;
  for (let i = 0; i < 50; i++) {
    const mid = (lo + hi) / 2;
    if (tail(mid) > 1 - q) lo = mid;
    else hi = mid;
  }
  return hi;
}
var opFmtS = (s) => s < 1 ? Math.round(s * 1e3) + " ms" : s < 90 ? s.toFixed(s < 10 ? 1 : 0) + " s" : Math.round(s / 60) + " min";
function opStart(id) {
  opStop();
  const L = OPS[id], root = $7("#sd-playground");
  if (!L || !root) return;
  op.id = id;
  op.L = L;
  op.S = L.init();
  op.hist = [];
  op.held = 0;
  op.layoutKey = "";
  const saved = opSaved(id);
  op.beat = Math.min(saved.beat || 0, OP_BEATS.length - 1);
  op.quiz = saved.quiz || {};
  root.innerHTML = `<div class="oplab" id="op">
    <div class="op-main">
      <div class="op-card" id="op-card">
        <div class="op-card-h"><span class="op-card-t"><span class="live" aria-hidden="true"></span>${esc7(L.scene)}</span><span class="op-clock" id="op-clock"></span></div>
        ${L.paint ? `<div class="lab lab-k-${esc7(L.lab)} op-lab"><div class="lab-board"><div class="lab-main" id="op-rig"></div></div></div>` : '<div class="op-rig" id="op-rig"></div>'}
        <div class="op-ctl" id="op-ctl"></div>
        <dl class="op-nums" id="op-nums"></dl>
        <div class="op-extra" id="op-extra"></div>
        <p class="op-say" id="op-say" aria-live="polite"></p>
      </div>
      <details class="op-model"><summary>How this model works</summary>${L.model.map((p) => `<p>${sdFmt(p)}</p>`).join("")}<p class="op-model-note">An educational simulation: it shows how these systems behave and why, with assumed numbers. Real systems differ, so never quote these figures as benchmarks.</p></details>
    </div>
    <aside class="op-guide" aria-label="Guided lab">
      <ol class="op-track" id="op-track" aria-label="Lesson steps"></ol>
      <div class="op-beat" id="op-beat"></div>
    </aside>
  </div>`;
  opBeat(op.beat, true);
  op.timer = setInterval(opTick, 250);
}
function opDraw() {
  if (op.L.paint) return;
  const lay = op.L.layout(op.S), key = lay.nodes.map((n) => n.id + ":" + n.x + ":" + n.y + ":" + Math.min(3, n.n || 1)).join("|");
  if (op.R && key === op.layoutKey) {
    op.R.o.nodes = lay.nodes;
    op.R.o.edges = lay.edges;
    return;
  }
  op.layoutKey = key;
  if (op.R) Rig3.stop(op.R);
  op.R = Rig3.mount($7("#op-rig"), {
    id: "op",
    solid: true,
    w: lay.w,
    h: lay.h,
    label: op.L.scene,
    nodes: lay.nodes,
    edges: lay.edges,
    fullEl: $7("#op"),
    compact: true,
    onNode: (id) => {
      if (op.L.onNode && opUnlocked("experiment")) {
        op.L.onNode(op.S, id);
        opControls();
        opUpdate();
      }
    }
  });
}
function opUnlocked(k) {
  const i = OP_BEATS.findIndex((b) => b[0] === k);
  const sv = opSaved(op.id);
  return op.beat >= i || sv.done && true;
}
function opControls() {
  const L = op.L, S = op.S, el = $7("#op-ctl");
  if (!el) return;
  if (L.ctl) return L.ctl(el, S, () => {
    opControls();
    opUpdate();
  }, () => opUpdate());
  const vis = L.controls.filter((c) => opUnlocked(c.at || "problem"));
  el.innerHTML = vis.map((c) => {
    if (c.type === "range") {
      const v = c.get ? c.get(S) : S[c.key];
      const pos = c.log ? Math.round(100 * Math.log(v / c.min) / Math.log(c.max / c.min)) : v;
      return `<label class="op-c op-range"><span class="op-c-h">${esc7(c.label)} <output data-out="${c.key}">${esc7(c.fmt(v))}</output></span><input type="range" data-range="${c.key}" min="${c.log ? 0 : c.min}" max="${c.log ? 100 : c.max}" step="${c.log ? 1 : c.step || 1}" value="${pos}" aria-label="${esc7(c.label)}"></label>`;
    }
    if (c.type === "seg") return `<div class="op-c op-seg"><span class="op-c-h">${esc7(c.label)}</span><div class="seg-tabs" role="group" aria-label="${esc7(c.label)}">${c.opts.map(([v, t]) => `<button type="button" data-seg="${c.key}" data-v="${esc7(JSON.stringify(v))}" aria-pressed="${S[c.key] === v}" aria-selected="${S[c.key] === v}">${esc7(t)}</button>`).join("")}</div></div>`;
    if (c.type === "toggle") return `<div class="op-c op-tog"><button type="button" class="tog" data-tog="${c.key}" aria-pressed="${!!S[c.key]}"><span class="tog-k" aria-hidden="true"></span>${esc7(c.label)}</button></div>`;
    if (c.type === "act") return `<div class="op-c op-act"><button type="button" class="btn" data-act="${c.id}">${esc7(typeof c.label === "function" ? c.label(S) : c.label)}</button></div>`;
    return "";
  }).join("");
  const hidden = L.controls.length - vis.length;
  if (hidden) el.insertAdjacentHTML("beforeend", `<p class="op-more">${hidden} more control${hidden > 1 ? "s" : ""} unlock in Experiment</p>`);
  el.querySelectorAll("[data-range]").forEach((r) => r.oninput = () => {
    const c = L.controls.find((c2) => c2.key === r.dataset.range);
    const v = c.log ? Math.round(c.min * Math.pow(c.max / c.min, +r.value / 100) / (c.round || 1)) * (c.round || 1) : +r.value;
    if (c.set) c.set(S, v);
    else S[c.key] = v;
    el.querySelector(`[data-out="${c.key}"]`).textContent = c.fmt(v);
    opUpdate();
  });
  el.querySelectorAll("[data-seg]").forEach((b) => b.onclick = () => {
    S[b.dataset.seg] = JSON.parse(b.dataset.v);
    if (L.changed) L.changed(S, b.dataset.seg);
    opControls();
    opUpdate();
  });
  el.querySelectorAll("[data-tog]").forEach((b) => b.onclick = () => {
    S[b.dataset.tog] = !S[b.dataset.tog];
    if (L.changed) L.changed(S, b.dataset.tog);
    opControls();
    opUpdate();
  });
  el.querySelectorAll("[data-act]").forEach((b) => b.onclick = () => {
    L.controls.find((c) => c.id === b.dataset.act).run(S);
    opControls();
    opUpdate();
  });
}
function opTick() {
  if (!document.getElementById("op")) return opStop();
  if (document.hidden) return;
  const S = op.S;
  if (!op.L.paint) S.t = (S.t || 0) + 0.25;
  if (op.L.tick) op.L.tick(S, 0.25);
  opUpdate(true);
}
function opUpdate(fromTick) {
  const L = op.L, S = op.S;
  if (!L || !$7("#op-rig")) return;
  opDraw();
  const M = L.solve(S);
  op.M = M;
  if (L.paint) L.paint(S, M, $7("#op-rig"));
  else Rig3.paint(op.R, M.rig);
  $7("#op-clock").textContent = L.paint ? "" : "t = " + Math.floor(S.t || 0) + " s";
  $7("#op-nums").innerHTML = M.nums.map(([t, v, c]) => `<div class="${c || ""}"><dt>${esc7(t)}</dt><dd>${esc7(v)}</dd></div>`).join("");
  if (fromTick) {
    op.hist.push(M.series);
    if (op.hist.length > 160) op.hist.shift();
  }
  $7("#op-extra").innerHTML = (M.extra || "") + opChart(L.chart, op.hist);
  $7("#op-say").innerHTML = M.say;
  const B = L.beats[OP_BEATS[op.beat][0]];
  if (B && B.goal && fromTick) {
    const ok = B.goal(S, M);
    op.held = ok ? op.held + 0.25 : 0;
    const need = B.hold || 0;
    const g = $7("#op-goal");
    if (g && !g.classList.contains("done")) {
      if (op.held >= need && ok) {
        const sk = $7("#op-skip");
        if (sk) sk.parentNode.remove();
        g.classList.add("done");
        g.querySelector(".op-goal-s").textContent = B.won || "Done";
        opMark(OP_BEATS[op.beat][0]);
        opCelebrate(g);
        const n = $7("#op-next");
        if (n) n.disabled = false;
      } else g.querySelector(".op-goal-s").textContent = ok && need ? `Holding… ${Math.min(need, op.held).toFixed(1)} of ${need} s` : B.need ? B.need(S, M) : "Not yet";
    }
  }
  if (op.beat === OP_BEATS.findIndex((b) => b[0] === "why")) opBeatLive();
}
function opMark(k) {
  const sv = opSaved(op.id), got = sv.goals || {};
  got[k] = 1;
  opSave({ goals: got });
  opTrack();
}
function opCelebrate(el) {
  if (RM5) return;
  el.animate([{ transform: "scale(1)" }, { transform: "scale(1.015)" }, { transform: "scale(1)" }], { duration: 360, easing: "cubic-bezier(.22,1,.36,1)" });
}
function opChart(C, hist) {
  if (!C || hist.length < 2) return C ? `<div class="op-chart"><div class="op-chart-h"><span>${esc7(C.label)}</span><span>last 40 s</span></div><svg viewBox="0 0 400 80" class="op-chart-svg" aria-hidden="true"></svg></div>` : "";
  const W = 400, H = 80, n = 160, max = Math.max(C.max || 0, ...hist.map((v) => v || 0)) || 1;
  const xy = (v, i) => [(W * (i + n - hist.length) / (n - 1)).toFixed(1), (H - 4 - (H - 8) * Math.min(1, (v || 0) / max)).toFixed(1)];
  const pts = hist.map((v, i) => xy(v, i).join(",")).join(" ");
  const capY = C.cap ? (H - 4 - (H - 8) * Math.min(1, C.cap / max)).toFixed(1) : null;
  const last = hist[hist.length - 1];
  return `<div class="op-chart"><div class="op-chart-h"><span>${esc7(C.label)}</span><span class="op-chart-v">${esc7(C.fmt(last || 0))}</span></div>
    <svg viewBox="0 0 ${W} ${H}" class="op-chart-svg" preserveAspectRatio="none" role="img" aria-label="${esc7(C.label)} over the last 40 seconds">
      <path d="M0 ${H - 4}H${W}" class="op-chart-base"/>
      ${capY ? `<path d="M0 ${capY}H${W}" class="op-chart-cap"/><text x="${W - 4}" y="${+capY - 4}" text-anchor="end" class="op-chart-capt">${esc7(C.capLabel || "limit")}</text>` : ""}
      <polyline points="${pts}" class="op-chart-line" vector-effect="non-scaling-stroke"/>
    </svg></div>`;
}
function opTrack() {
  const sv = opSaved(op.id), el = $7("#op-track");
  if (!el) return;
  const reached = Math.max(sv.beat || 0, op.beat);
  el.innerHTML = OP_BEATS.map(([k, t], i) => `<li><button type="button" data-beat="${i}" aria-current="${i === op.beat ? "step" : "false"}" class="${i < reached || (sv.goals || {})[k] ? "seen" : ""}" ${i > reached && !sv.done ? "disabled" : ""}><span class="op-tn">${String(i + 1).padStart(2, "0")}</span><span class="op-tt">${esc7(t)}</span></button></li>`).join("");
  el.querySelectorAll("[data-beat]").forEach((b) => b.onclick = () => opBeat(+b.dataset.beat));
}
function opBeat(i, first) {
  op.beat = i;
  op.held = 0;
  const sv = opSaved(op.id);
  if (i > (sv.beat || 0)) opSave({ beat: i });
  const [k, title] = OP_BEATS[i], B = op.L.beats[k] || {}, el = $7("#op-beat");
  const goalDone = (opSaved(op.id).goals || {})[k];
  let h = `<p class="op-kicker">${String(i + 1).padStart(2, "0")} · ${esc7(title)}</p><h2 class="op-h">${esc7(B.h || title)}</h2>`;
  h += (B.body || []).map((p) => p.startsWith("<") ? p : `<p>${sdFmt(p)}</p>`).join("");
  if (B.list) h += `<ul class="op-list">${B.list.map((x) => `<li>${sdFmt(x)}</li>`).join("")}</ul>`;
  if (B.table) h += `<div class="op-tbl">${B.table.map(([a, b]) => `<div><b>${sdFmt(a)}</b><span>${sdFmt(b)}</span></div>`).join("")}</div>`;
  if (k === "why") h += `<div class="op-live" id="op-live"></div>`;
  if (B.goal) h += `<div class="op-goal${goalDone ? " done" : ""}" id="op-goal"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path class="ck" d="M8 12.5l2.7 2.7L16 9.5"/></svg><div><b>${sdFmt(B.goalText)}</b><span class="op-goal-s">${goalDone ? B.won || "Done" : "Not yet"}</span></div></div>`;
  if (B.quiz) h += `<div class="op-quiz">${B.quiz.map((q, qi) => {
    const pick = op.quiz[qi];
    const done = pick != null;
    return `<div class="op-q"><p class="op-qq"><span>${qi + 1}</span>${sdFmt(q.q)}</p><div class="op-qo">${q.o.map((o, oi) => `<button type="button" data-q="${qi}" data-o="${oi}" class="${done && oi === q.a ? "right" : ""}${done && oi === pick && pick !== q.a ? " wrong" : ""}" ${done ? "disabled" : ""}>${sdFmt(o)}</button>`).join("")}</div>${done ? `<p class="op-qw ${pick === q.a ? "ok" : "no"}"><b>${pick === q.a ? "Right." : "Not quite."}</b> ${sdFmt(q.why)}</p>` : ""}</div>`;
  }).join("")}
      ${Object.keys(op.quiz).length === B.quiz.length ? `<p class="op-score">${B.quiz.filter((q, qi) => op.quiz[qi] === q.a).length} of ${B.quiz.length} right · <button type="button" class="link-btn inline" id="op-retry">Try again</button></p>` : ""}</div>`;
  if (B.say) h += `<blockquote class="op-sayit"><span>Say it in an interview</span>${sdFmt(B.say)}</blockquote>`;
  const last = i === OP_BEATS.length - 1;
  const nextOk = !B.goal || goalDone || B.optional;
  h += `<div class="op-nav"><button type="button" class="btn" id="op-prev" ${i ? "" : "disabled"}>Back</button>${last ? opNextConcept() ? `<button type="button" class="btn-ink" id="op-done">Next ${opNextConcept().kind}: ${esc7(opNextConcept().title)}</button>` : "" : `<button type="button" class="btn-ink" id="op-next" ${nextOk ? "" : "disabled"}>${esc7(i === 0 ? "Start" : "Next: " + OP_BEATS[i + 1][1])}</button>`}</div>`;
  if (B.goal && !goalDone && !B.optional) h += `<p class="op-skip"><button type="button" class="link-btn inline" id="op-skip">Skip this step</button></p>`;
  el.innerHTML = h;
  if (!first) el.scrollTop = 0;
  if (last) {
    opSave({ done: 1 });
  }
  $7("#op-prev").onclick = () => opBeat(i - 1);
  const n = $7("#op-next");
  if (n) n.onclick = () => opBeat(i + 1);
  const sk = $7("#op-skip");
  if (sk) sk.onclick = () => opBeat(i + 1);
  const d = $7("#op-done");
  if (d) d.onclick = () => sdOpen(opNextConcept().id);
  el.querySelectorAll("[data-q]").forEach((b) => b.onclick = () => {
    op.quiz[+b.dataset.q] = +b.dataset.o;
    opSave({ quiz: op.quiz });
    opBeat(i);
  });
  const rt = $7("#op-retry");
  if (rt) rt.onclick = () => {
    op.quiz = {};
    opSave({ quiz: {} });
    opBeat(i);
  };
  if (B.enter) B.enter(op.S);
  opTrack();
  opControls();
  opUpdate();
}
function opBeatLive() {
  const el = $7("#op-live"), B = op.L.beats.why;
  if (el && B.live && op.M) el.innerHTML = B.live(op.S, op.M);
}
function opNextConcept() {
  const P = !!SD_PROBLEMS[op.id], L = P ? sdD().pc : sdD().cc, S = P ? SD_PROBLEMS : SD_CONCEPTS, i = L.findIndex((c) => c.id === op.id), nx = i < 0 ? null : L.slice(i + 1).find((c) => S[c.id]);
  return nx ? { id: nx.id, title: nx.title, kind: P ? "problem" : "concept" } : null;
}
OPS["load-balancing"] = {
  scene: "A shop on Monday morning",
  model: [
    "Each server answers a fixed number of requests a second: 2,000 for A, B and C, 1,000 for the older D. Traffic above that fails at that server.",
    "Round robin and random give every server in the pool the same share (random adds the natural wobble of picking at random each request). Least connections is modelled as sending traffic in proportion to capacity, because a faster server finishes sooner and so has fewer open connections. IP hash spreads users evenly, except one office behind a single address that sends 30% of all traffic, which always lands on the same server.",
    "Health checks run every *interval* seconds and two failures mark a server down, so a dead server keeps receiving its share for up to two intervals. A server that comes back joins after two good checks.",
    "A server with utilisation *u* adds a wait of 8 ms / (1 − u) (12 ms for D). The p95 is computed from that mix of waits, plus 35 ms of network."
  ],
  init: () => ({ rps: 2400, algo: "rr", hc: 5, servers: [{ id: "A", cap: 2e3, alive: true }, { id: "B", cap: 2e3, alive: true }, { id: "C", cap: 2e3, alive: true }, { id: "D", cap: 1e3, alive: true, old: true }], t: 0, seen: {} }),
  layout(S) {
    const n = S.servers.length, gap = Math.min(96, 340 / Math.max(1, n - 1)), top = 200 - gap * (n - 1) / 2;
    return {
      w: 640,
      h: 400,
      nodes: [
        { id: "users", kind: "client", x: 70, y: 200, label: "Shoppers" },
        { id: "lb", kind: "lb", x: 240, y: 200, label: "Load balancer", tools: "AWS ALB, NGINX, HAProxy, Envoy" },
        ...S.servers.map((s, i) => ({ id: "s" + s.id, kind: "app", x: 470, y: Math.round(top + gap * i), label: "Server " + s.id + (s.old ? " (old)" : ""), cap: s.cap, down: s.alive ? 0 : 1, help: s.old ? "An older machine with half the CPU of the others. It can serve 1,000 requests a second." : "Serves 2,000 requests a second. Click it to make it crash, click again to bring it back." }))
      ],
      edges: [["users", "lb"], ...S.servers.map((s) => ["lb", "s" + s.id])]
    };
  },
  onNode(S, id) {
    const s = S.servers.find((x) => "s" + x.id === id);
    if (!s) return;
    opLbToggle(S, s);
  },
  controls: [
    { type: "range", key: "rps", label: "Traffic", min: 500, max: 14e3, log: true, round: 100, fmt: (v) => rigFmt2.rps(v) + " requests/s", at: "problem" },
    { type: "seg", key: "algo", label: "Algorithm", opts: [["rr", "Round robin"], ["least", "Least connections"], ["random", "Random"], ["hash", "IP hash"]], at: "experiment" },
    { type: "seg", key: "hc", label: "Health check every", opts: [[1, "1 s"], [5, "5 s"], [15, "15 s"]], at: "experiment" },
    { type: "act", id: "add", label: "Add a server", run: (S) => {
      if (S.servers.length >= 6) return toast("Six servers is the most this lab draws.");
      const ids = "ABCDEFGH";
      const id = ids.split("").find((c) => !S.servers.some((s) => s.id === c));
      S.servers.push({ id, cap: 2e3, alive: true, upAt: S.t + S.hc * 2 });
    }, at: "experiment" },
    { type: "act", id: "rm", label: "Remove a server", run: (S) => {
      if (S.servers.length <= 1) return;
      S.servers.pop();
    }, at: "experiment" },
    { type: "act", id: "killb", label: (S) => S.servers.find((s) => s.id === "B" && !s.alive) ? "Bring server B back" : "Crash server B", run: (S) => {
      const b = S.servers.find((s) => s.id === "B");
      if (b) opLbToggle(S, b);
    }, at: "experiment" }
  ],
  tick(S) {
    S.servers.forEach((s) => {
      if (!s.alive && S.t >= s.deadAt + 2 * S.hc) S.seen.detected = 1;
    });
  },
  solve(S) {
    const inPool = (s) => s.alive ? s.upAt == null || S.t >= s.upAt : S.t < s.deadAt + 2 * S.hc;
    const pool = S.servers.filter(inPool);
    let w = S.servers.map((s) => inPool(s) ? 1 : 0);
    if (S.algo === "least") w = S.servers.map((s) => !inPool(s) ? 0 : s.alive ? s.cap : 2 * S.servers.reduce((a, x) => a + x.cap, 0) / S.servers.length);
    if (S.algo === "random") {
      const n = Math.max(1, S.rps * 0.25), k = pool.length;
      w = S.servers.map((s, i) => {
        if (!inPool(s)) return 0;
        const p = 1 / k, sd2 = Math.sqrt(n * p * (1 - p));
        return Math.max(0, n * p + sd2 * opGauss(S.t * 31 + i)) / n;
      });
    }
    const tw = w.reduce((a, b) => a + b, 0) || 1;
    w = w.map((x) => x / tw);
    if (S.algo === "hash" && pool.length) {
      const hot = pool.find((s) => s.id === "B") || pool[0];
      w = S.servers.map((s, i) => w[i] * 0.7 + (s === hot ? 0.3 : 0));
    }
    const rows = S.servers.map((s, i) => {
      const load = S.rps * w[i];
      const fail = !s.alive ? load : Math.max(0, load - s.cap);
      const u = s.alive ? load / s.cap : 0;
      const ms = s.old ? 12 : 8;
      return { s, load, fail, u, wait: ms / (1 - Math.min(u, 0.97)), ok: load - fail };
    });
    const failed = rows.reduce((a, r) => a + r.fail, 0), ok = S.rps - failed;
    const p95 = 35 + opMixQ(rows.filter((r) => r.ok > 0).map((r) => [r.ok, r.wait]), 0.95);
    const errPct = 100 * failed / S.rps, busiest = rows.filter((r) => r.s.alive).sort((a, b) => b.u - a.u)[0];
    const node = { users: { offered: S.rps, util: 0 }, lb: { offered: S.rps, served: S.rps, util: S.rps / 6e4, wait: 0.5 } }, edge = { "users>lb": { rate: S.rps, fail: 0 } };
    rows.forEach((r) => {
      node["s" + r.s.id] = { offered: r.load, served: r.ok, failed: r.fail, util: r.u, wait: r.wait };
      edge["lb>s" + r.s.id] = { rate: r.load, fail: r.fail };
    });
    if (busiest && busiest.u > 1) S.seen.over = 1;
    const undetected = rows.find((r) => !r.s.alive && r.load > 0);
    let say;
    if (!pool.length) say = `<b>No servers in the pool.</b> Every request fails. Add a server or bring one back.`;
    else if (undetected) say = `<b>Server ${undetected.s.id} is down, but the load balancer has not noticed yet.</b> Checks run every ${S.hc} s and two must fail, so for up to ${2 * S.hc} s it keeps sending ${rigFmt2.rps(undetected.load)} requests a second into a dead machine.${S.algo === "least" ? " With least connections it gets even more: a server that fails instantly looks idle." : ""}`;
    else if (busiest && busiest.u > 1) say = S.algo === "rr" || S.algo === "random" ? `<b>${S.algo === "rr" ? "Round robin" : "Random"} gives every server the same share</b>, ${rigFmt2.rps(busiest.load)} a second each. Server ${busiest.s.id} can only take ${rigFmt2.rps(busiest.s.cap)}, so ${rigFmt2.rps(busiest.fail)} a second fail there while others have room.` : S.algo === "hash" ? `<b>IP hash pins one big office to server ${busiest.s.id}.</b> It gets ${Math.round(100 * busiest.load / S.rps)}% of all traffic and overflows, however many servers you add.` : `<b>Every server is full.</b> ${rigFmt2.rps(S.rps)} requests a second against ${rigFmt2.rps(S.servers.filter((s) => s.alive).reduce((a, s) => a + s.cap, 0))} of capacity. Add servers.`;
    else if (busiest && busiest.u > 0.85) say = `Server ${busiest.s.id} is at ${Math.round(busiest.u * 100)}%. Requests queue there, which is what pushes p95 to ${Math.round(p95)} ms.`;
    else say = `All servers have room. The busiest, ${busiest ? "server " + busiest.s.id : "—"}, is at ${busiest ? Math.round(busiest.u * 100) : 0}%.`;
    const extra = `<div class="op-bars" aria-label="Share of traffic per server">${rows.map((r) => `<div class="op-bar${!r.s.alive ? " dead" : r.u > 1 ? " over" : r.u > 0.85 ? " hot" : ""}"><span class="op-bar-l">${r.s.id}</span><span class="op-bar-t"><i style="width:${Math.min(100, 100 * r.load / (r.s.cap * 1.5))}%"></i><em style="left:${100 / 1.5}%"></em></span><span class="op-bar-v">${r.s.alive ? rigFmt2.rps(r.load) + "/s · " + Math.round(r.u * 100) + "%" : r.load > 0 ? rigFmt2.rps(r.load) + "/s lost" : "out of pool"}</span></div>`).join("")}</div>`;
    return {
      rig: { node, edge },
      failed,
      errPct,
      p95,
      busiest,
      nums: [["Answered", rigFmt2.rps(ok) + "/s"], ["Failed", rigFmt2.pct(errPct), errPct >= 1 ? "bad" : errPct > 0 ? "warn" : ""], ["p95 latency", rigFmt2.ms(p95), p95 > 150 ? "warn" : ""], ["Busiest server", busiest ? busiest.s.id + " · " + Math.round(busiest.u * 100) + "%" : "—", busiest && busiest.u > 1 ? "bad" : ""]],
      say,
      extra,
      series: errPct
    };
  },
  chart: { label: "Failed requests", fmt: (v) => rigFmt2.pct(v), max: 5, cap: 1, capLabel: "1%" },
  beats: {
    problem: { h: "Monday, 9:00. The shop is slowing down", body: [
      "Last week one server ran the whole shop. Today traffic is climbing toward 5,000 requests a second, so you bought help: four servers behind a **load balancer**, one address in front of them all.",
      "Three servers are new. Server D is an older machine with half the CPU. Shoppers never see any of this: they only ever talk to the load balancer.",
      "Your job this morning: keep every request answered, quickly, even when a server dies."
    ] },
    observe: {
      h: "Push the traffic up",
      body: ["The load balancer starts with **round robin**: server A, then B, then C, then D, then A again. Drag the traffic toward 5,000 requests a second and watch the bars under the diagram."],
      goalText: "Make one server overload",
      goal: (S, M) => M.busiest && M.busiest.u > 1,
      won: "Server D went red first. Even shares overload the smallest machine."
    },
    experiment: {
      h: "Change how traffic is split",
      body: ["More controls are open now. Try each one and read the line under the numbers: it explains what the model is doing."],
      list: ["Switch to **Least connections**. D gets a smaller share because it finishes requests more slowly.", "Click **Server B** to crash it. Count how many seconds requests keep failing, then try a 1 s health check.", "Try **IP hash**. One office behind a single address sends 30% of traffic to the same server.", "Add servers until nothing is red at 8,000 requests a second."],
      goalText: "Crash a server and wait until the load balancer notices",
      goal: (S) => !!S.seen.detected,
      won: "Detected. The failures stop once the health checks remove it."
    },
    concept: {
      h: "Load balancing",
      body: ["A **load balancer** is one address that hands each request to one of many identical servers, and stops using any server that fails its **health checks**. How it picks is the **algorithm**:"],
      table: [["Round robin", "Each server in turn. Fair when servers are identical."], ["Least connections", "The server with the fewest requests in progress. Adapts to slow or uneven servers."], ["Random", "Pick any. Close to even at high traffic, lumpy at low traffic."], ["IP hash", "The same user always goes to the same server. Useful for stickiness, risky when one address sends a lot."]],
      say: "I would put the servers behind a load balancer with least-connections routing and fast health checks, and keep the servers stateless so any one can answer any request."
    },
    why: { h: "Why it works, in numbers", body: ["Two numbers explain almost everything you saw. These update as you change the lab."], live: (S, M) => {
      const pool = S.servers.filter((s) => s.alive), cap = pool.reduce((a, s) => a + s.cap, 0);
      return `<div class="op-tbl"><div><b>Utilisation</b><span>traffic ÷ capacity = ${rigFmt2.rps(S.rps)} ÷ ${rigFmt2.rps(cap)} = <code>${Math.round(100 * S.rps / Math.max(1, cap))}%</code> overall. Waiting time grows like 1 / (1 − u): at 50% a request waits 2× its work, at 90% 10×. That is why p95 explodes near the limit.</span></div>
        <div><b>Detection window</b><span>check interval × failures needed = ${S.hc} s × 2 = <code>${2 * S.hc} s</code>. During that window a dead server still gets about ${rigFmt2.rps(S.rps / Math.max(1, S.servers.length))} requests a second, so roughly <code>${rigFmt2.rps(S.rps / Math.max(1, S.servers.length) * 2 * S.hc)}</code> requests fail before it is removed.</span></div>
        <div><b>Even is not fair</b><span>Round robin gives D the same ${rigFmt2.rps(S.rps / Math.max(1, S.servers.length))}/s as A, but D has half the capacity, so D hits 100% at ${rigFmt2.rps(1e3 * S.servers.length)} requests a second, long before the others.</span></div></div>`;
    } },
    challenge: {
      h: "Flash sale with a broken server",
      body: ["Marketing just sent the email. Hold **6,000 requests a second** while **server B is dead**, with **under 0.5% failed** and **p95 under 150 ms**. You may use at most **6 servers**."],
      goalText: "Hold it for 5 seconds",
      hold: 5,
      goal: (S, M) => {
        const b = S.servers.find((s) => s.id === "B");
        return S.rps >= 6e3 && b && !b.alive && S.t >= b.deadAt + 2 * S.hc && M.errPct < 0.5 && M.p95 < 150 && S.servers.length <= 6;
      },
      need: (S, M) => {
        const b = S.servers.find((s) => s.id === "B");
        if (S.rps < 6e3) return "Traffic needs to be at least 6,000/s";
        if (!b || b.alive) return "Server B must be crashed";
        if (S.t < b.deadAt + 2 * S.hc) return "Waiting for health checks to notice B";
        if (M.errPct >= 0.5) return `Failed is ${rigFmt2.pct(M.errPct)}, needs under 0.5%`;
        if (M.p95 >= 150) return `p95 is ${Math.round(M.p95)} ms, needs under 150`;
        return "Too many servers";
      },
      won: "Held. Capacity-aware routing and spare servers kept the sale alive."
    },
    test: { h: "Check your understanding", quiz: [
      { q: "Round robin, four servers, one has half the capacity. Traffic rises. Which server fails first?", o: ["The half-capacity one", "All of them at once", "The first in the list", "None: round robin balances it"], a: 0, why: "Each server gets the same share, so the smallest one reaches 100% first while the others still have room." },
      { q: "Health checks every 10 s, three failures to mark a server down. How long can a dead server keep receiving traffic?", o: ["10 s", "About 30 s", "3 s", "It is removed at once"], a: 1, why: "Interval × failures needed: 10 s × 3 = up to 30 s of requests sent into a dead machine." },
      { q: "With least connections, a server starts failing every request instantly. What happens?", o: ["It is removed immediately", "It looks idle, so it receives more traffic", "Nothing changes", "Traffic is split evenly"], a: 1, why: "Instant failures mean zero open connections, so it looks like the least busy server. Health checks, not the algorithm, must catch it." }
    ] },
    takeaway: {
      h: "What to remember",
      body: ["Split traffic by **capacity**, not evenly. Detect failure **fast**, because every second of a dead server in the pool is lost requests. Keep servers **stateless** so any one of them can answer."],
      say: "Behind the load balancer every app server is stateless and identical. I would route by least connections, health-check every couple of seconds, and keep about 30% headroom so losing one server does not overload the rest."
    }
  }
};
function opLbToggle(S, s) {
  if (s.alive) {
    s.alive = false;
    s.deadAt = S.t;
  } else {
    s.alive = true;
    s.upAt = S.t + 2 * S.hc;
  }
}
function opGauss(seed) {
  const r = rigRand(Math.floor(seed * 1e3) + 1);
  let u = 0, v = 0;
  while (!u) u = r();
  while (!v) v = r();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}
var OP_K = 1e4;
var OP_ZIPF = (() => {
  const s = 0.9, w = Array.from({ length: OP_K }, (_, k) => 1 / Math.pow(k + 1, s));
  const t = w.reduce((a, b) => a + b, 0);
  return w.map((x) => x / t);
})();
OPS["caching"] = {
  scene: "Product pages at lunchtime",
  model: [
    "The shop has 10,000 products. Views follow a Zipf curve: the most popular product gets about 1 view in 9, the 100th about 1 in 600, which is what real catalogues look like.",
    "A product stays in Redis for *TTL* seconds after it is read from the database. A product viewed *r* times a second therefore hits the cache with probability r·T / (1 + r·T): one miss per expiry. Only the most popular products fit in the cache memory you choose.",
    "Postgres serves 4,000 cheap queries a second. The best-seller query on the hottest product costs 400 ms. When that entry expires, every view of it misses until one query refills it, unless a stampede guard lets one request refill while the others wait.",
    "Staleness: prices change for 5 random products a second. With TTL-only invalidation a changed product keeps its old price until it expires; deleting the entry on write removes that window."
  ],
  init: () => ({ rps: 6e3, on: false, ttl: 60, mem: 2e3, inval: "ttl", guard: false, t: 0, flushAt: null, seen: {}, spike: 0 }),
  layout(S) {
    return {
      w: 600,
      h: 300,
      nodes: [
        { id: "users", kind: "client", x: 62, y: 150, label: "Shoppers" },
        { id: "app", kind: "app", x: 210, y: 150, label: "App servers", n: 8, cap: 4e3 },
        ...S.on ? [{ id: "cache", kind: "cache", x: 380, y: 62, label: "Redis", tools: "Redis, Memcached, Valkey" }] : [],
        { id: "db", kind: "sql", x: 500, y: 190, label: "Postgres", tools: "PostgreSQL, MySQL" }
      ],
      edges: S.on ? [["users", "app"], ["app", "cache"], ["cache", "db"], ["app", "db"]] : [["users", "app"], ["app", "db"]]
    };
  },
  controls: [
    { type: "range", key: "rps", label: "Product views", min: 500, max: 4e4, log: true, round: 100, fmt: (v) => rigFmt2.rps(v) + "/s", at: "problem" },
    { type: "toggle", key: "on", label: "Redis cache", at: "observe" },
    { type: "range", key: "ttl", label: "TTL", min: 1, max: 3600, log: true, round: 1, fmt: (v) => v < 60 ? v + " s" : v < 3600 ? Math.round(v / 60) + " min" : "1 h", at: "experiment" },
    { type: "range", key: "mem", label: "Cache holds", min: 50, max: 1e4, log: true, round: 50, fmt: (v) => rigFmt2.rps(v) + " products", at: "experiment" },
    { type: "seg", key: "inval", label: "On price change", opts: [["ttl", "Wait for TTL"], ["del", "Delete the entry"]], at: "experiment" },
    { type: "toggle", key: "guard", label: "Stampede guard", at: "experiment" },
    { type: "act", id: "flush", label: "Flush the cache", run: (S) => {
      S.flushAt = S.t;
    }, at: "experiment" }
  ],
  changed(S, k) {
    if (k === "on" && S.on) S.flushAt = S.t;
  },
  solve(S) {
    const reads = S.rps, T = S.ttl, warmFor = S.flushAt == null ? 1e9 : S.t - S.flushAt;
    let H = 0, stale = 0;
    if (S.on) {
      const lim = Math.min(OP_K, S.mem), u = 5 / OP_K;
      for (let k = 0; k < lim; k++) {
        const p = OP_ZIPF[k], r = reads * p, hk = r * T / (1 + r * T) * (1 - Math.exp(-r * Math.max(0, warmFor)));
        H += p * hk;
        if (S.inval === "ttl") stale += p * hk * Math.min(1, u * T / 2);
      }
    }
    const dbBase = reads * (1 - H) + reads * 0.02;
    const uBase = dbBase / 4e3, refill = 0.4 / (1 - Math.min(0.95, uBase));
    let spike = 0;
    if (S.on && OP_K && Math.min(OP_K, S.mem) > 0) {
      const r0 = reads * OP_ZIPF[0], phase = S.t % T;
      if (phase < Math.max(0.25, refill)) spike = S.guard ? 1 : r0 * refill;
    }
    S.spike = spike;
    if (spike > 50) S.seen.stampede = 1;
    const connUse = uBase + spike / 100;
    const dbUtil = Math.max(uBase, connUse);
    const dbFail = dbUtil > 1 ? dbBase * (1 - 1 / dbUtil) : 0;
    const appCap = 8 * 4e3, appFail = Math.max(0, reads - appCap);
    const errPct = 100 * (appFail + dbFail) / reads;
    const wDb = 6 / (1 - Math.min(0.97, dbUtil)), wApp = 8 / (1 - Math.min(0.97, reads / appCap));
    const p95 = 35 + opMixQ([[H, wApp + 1], [1 - H, wApp + wDb]], 0.95);
    const node = { users: { offered: reads }, app: { offered: reads, served: reads - appFail, failed: appFail, util: reads / appCap, wait: wApp }, db: { offered: dbBase, failed: dbFail, util: dbUtil, wait: wDb } };
    const edge = { "users>app": { rate: reads, fail: appFail }, "app>db": { rate: S.on ? reads * 0.02 : dbBase, fail: dbFail * (S.on ? 0.02 : 1) } };
    if (S.on) {
      node.cache = { offered: reads, util: reads / 1e5, wait: 1, hits: reads * H };
      edge["app>cache"] = { rate: reads, fail: 0 };
      edge["cache>db"] = { rate: reads * (1 - H) + (spike > 1 ? spike : 0), fail: dbFail };
    }
    if (!S.on && dbUtil > 1) S.seen.dbOver = 1;
    let say;
    if (!S.on && dbUtil > 1) say = `<b>Postgres is drowning.</b> Every view runs the product query: ${rigFmt2.rps(dbBase)} a second against a limit of 4,000. Turn on the Redis cache.`;
    else if (!S.on) say = `Every view goes to Postgres, which is ${Math.round(dbUtil * 100)}% busy. It works now, but each extra shopper adds a database query.`;
    else if (spike > 50 && !S.guard) say = `<b>Stampede.</b> The best-seller's cache entry just expired, and ${Math.round(spike)} views missed at the same moment, each starting the same 400 ms query. That is ${Math.round(spike)} of 100 database connections.`;
    else if (warmFor < 10 && H < 0.8) say = `The cache is cold. Each product misses once before it is stored, so Postgres takes the full load for a few seconds while the hit ratio climbs (${Math.round(H * 100)}% now).`;
    else if (H < 0.7) say = `Only ${Math.round(H * 100)}% of views hit the cache. ${S.mem < 1e3 ? "The cache is too small: most products do not fit." : S.ttl < 10 ? "The TTL is so short that entries expire before they are reused." : ""}`;
    else say = `Redis answers ${Math.round(H * 100)}% of views in about a millisecond, so Postgres sees ${rigFmt2.rps(dbBase)} queries a second instead of ${rigFmt2.rps(reads * 1.02)}.${stale > 5e-3 ? ` But ${rigFmt2.pct(stale * 100)} of views show an old price.` : ""}`;
    return {
      rig: { node, edge },
      H,
      stale,
      dbUtil,
      errPct,
      p95,
      nums: [["Hit ratio", S.on ? rigFmt2.pct(H * 100) : "cache off"], ["Postgres busy", dbUtil > 9.99 ? "over 999%" : rigFmt2.pct(dbUtil * 100), dbUtil > 1 ? "bad" : dbUtil > 0.7 ? "warn" : ""], ["p95 latency", rigFmt2.ms(p95), p95 > 100 ? "warn" : ""], ["Stale prices", S.on ? rigFmt2.pct(stale * 100) : "0%", stale > 0.01 ? "warn" : ""]],
      say,
      series: dbUtil * 100
    };
  },
  chart: { label: "Postgres busy", fmt: (v) => Math.round(v) + "%", max: 120, cap: 100, capLabel: "100%" },
  beats: {
    problem: { h: "Lunchtime, and product pages take a second", body: ["Every product view runs the same query: fetch the product, its price, its stock and its reviews. A product changes a few times a week, but it is read thousands of times an hour.", "Right now there is no cache. Every one of those reads goes to Postgres."] },
    observe: { h: "Find the limit", body: ["Push product views past 5,000 a second with the cache off and watch Postgres."], goalText: "Overload Postgres with the cache off", goal: (S, M) => !S.on && M.dbUtil > 1, won: "Postgres hit its limit: every view is a query." },
    experiment: {
      h: "Turn the cache on, then break it",
      body: ["With Redis on, the app looks in the cache first and only asks Postgres on a miss, then stores the answer. Try these:"],
      list: ["Turn **Redis** on and watch the hit ratio climb as the cache warms.", "Shrink **Cache holds** to 100 products. Popular products still fit, so the hit ratio falls less than you expect.", "Drop the **TTL** to 5 s and watch Postgres spike every 5 s: a **stampede** on the best-seller.", "Turn on the **stampede guard**, then try **Flush the cache**."],
      goalText: "Get the hit ratio above 90%",
      goal: (S, M) => S.on && M.H > 0.9,
      won: "Above 90%: most reads never touch the database."
    },
    concept: {
      h: "Caching",
      body: ["A **cache** keeps a copy of hot data in memory, close to the code that needs it. The usual pattern is **cache-aside**: read the cache, on a miss read the database and store the result with a **TTL**."],
      table: [["Hit ratio", "Share of reads the cache answers. Most of the benefit comes from the most popular items."], ["TTL", "How long an entry lives. Longer means more hits but older data."], ["Eviction", "When memory is full, drop the least recently used entries."], ["Invalidation", "On a write, delete the entry so the next read fetches the new value."], ["Stampede", "A hot entry expires and many requests rebuild it at once."]]
    },
    why: { h: "Why it works, in numbers", body: ["The hit ratio of one product depends on how often it is read (r) and how long it lives (T)."], live: (S, M) => {
      const r0 = S.rps * OP_ZIPF[0], r100 = S.rps * OP_ZIPF[99], r5k = S.rps * OP_ZIPF[4999], h = (r) => r * S.ttl / (1 + r * S.ttl);
      return `<div class="op-tbl"><div><b>Best-seller</b><span>${rigFmt2.rps(r0)} views/s × ${S.ttl} s → r·T/(1+r·T) = <code>${rigFmt2.pct(100 * h(r0))}</code></span></div>
        <div><b>100th product</b><span>${r100.toFixed(1)} views/s → <code>${rigFmt2.pct(100 * h(r100))}</code></span></div>
        <div><b>5,000th product</b><span>${r5k.toFixed(2)} views/s → <code>${rigFmt2.pct(100 * h(r5k))}</code> ${S.mem < 5e3 ? "(and it does not fit in the cache)" : ""}</span></div>
        <div><b>Stampede size</b><span>views of the best-seller during one 400 ms refill: ${rigFmt2.rps(r0)} × 0.4 s ≈ <code>${Math.round(r0 * 0.4)}</code> identical queries, unless one request refills and the rest wait.</span></div></div>`;
    } },
    challenge: {
      h: "Black Friday",
      body: ["Serve **20,000 product views a second** with **Postgres under 70% busy**, **p95 under 120 ms** and **under 1% stale prices**. It must hold for 10 seconds, which is longer than a short TTL."],
      goalText: "Hold it for 10 seconds",
      hold: 10,
      goal: (S, M) => S.rps >= 2e4 && M.dbUtil < 0.7 && M.p95 < 120 && M.stale < 0.01 && M.errPct < 0.1,
      need: (S, M) => S.rps < 2e4 ? "Views need to be at least 20,000/s" : M.dbUtil >= 0.7 ? `Postgres is ${Math.round(M.dbUtil * 100)}% busy` : M.p95 >= 120 ? `p95 is ${Math.round(M.p95)} ms` : `Stale prices at ${rigFmt2.pct(M.stale * 100)}`,
      won: "Held through the peak. A big cache, a guarded hot key and delete-on-write did it."
    },
    test: { h: "Check your understanding", quiz: [
      { q: "A product is read 10 times a second. Its TTL goes from 30 s to 60 s. What happens to its hit ratio?", o: ["It doubles", "It barely changes: 99.7% to 99.8%", "It halves", "It drops to zero"], a: 1, why: "r·T/(1+r·T): 300/301 versus 600/601. Popular items are already near 100%; TTL matters for the long tail." },
      { q: "Which change stops a stampede on one hot key?", o: ["A longer TTL on every key", "Letting one request refill while others wait", "More database replicas", "A smaller cache"], a: 1, why: "Single-flight (or a lock, or refreshing early) turns hundreds of identical queries into one. Longer TTLs only make stampedes rarer." },
      { q: "You delete the cache entry when a price changes. How can an old price still appear?", o: ["It cannot", "A slow read can store the old value after the delete", "Redis ignores deletes", "The TTL overrides the delete"], a: 1, why: "Read old value → write happens → delete → slow read stores its old value. Short TTLs or versioned keys bound that race." }
    ] },
    takeaway: {
      h: "What to remember",
      body: ["Cache what is read far more often than it changes. Popularity is skewed, so a small cache catches most reads. Delete on write, put a TTL on everything, and guard hot keys against stampedes."],
      say: "Product reads go through Redis with cache-aside and a TTL of a few minutes. On writes I delete the key. For the hottest keys I add request coalescing so an expiry triggers one database query, not hundreds."
    }
  }
};
function opDbInit() {
  return { rps: 3e3, reads: 0.9, replicas: 0, shards: 1, sync: false, primaryUp: true, failAt: null, hot: false, salt: false, t: 0, lag: 0.02, lost: 0, seen: {} };
}
var OP_DB_MODEL = [
  "A primary takes every write: 1,500 writes a second, or 4,000 reads a second, or a mix of the two. A read replica serves 4,000 reads a second and spends a little of its time applying the primary's writes (it can apply 8,000 a second).",
  'With replicas, reads go to the replicas and writes to the primary. With shards, keys are split evenly by hash, so each shard gets 1/n of the traffic. A hot seller produces 10% of all writes, all on one shard, unless its key is split ("salted") over four shards.',
  "Asynchronous replication: a write is confirmed before replicas have it, so replicas run behind by the replication lag (20 ms when they keep up; growing when they cannot). A user who saves and reads again 300 ms later, from a replica, sees old data with probability lag ÷ 300 ms. Synchronous replication waits for a replica, adding 3 ms to every write, but nothing confirmed is ever lost.",
  "When the primary dies, writes to it fail. With a replica, failover takes 10 s to detect and 5 s to promote. With async replication, the writes inside the lag window at that moment are lost."
];
function opDbLayout(S) {
  const nodes = [{ id: "app", kind: "app", x: 80, y: 170, label: "App servers", n: 4 }, { id: "prim", kind: "sql", x: 300, y: 170, label: S.shards > 1 ? `Primaries` : "Primary", n: S.shards, help: "Takes every write for its shard.", down: S.primaryUp ? 0 : 1 }];
  const edges = [["app", "prim"]];
  if (S.replicas) {
    nodes.push({ id: "rep", kind: "sql", x: 500, y: 170, label: "Read replicas", n: S.replicas * S.shards, help: "Serves reads and applies a copy of every write." });
    edges.push(["prim", "rep"], ["app", "rep"]);
  }
  return { w: 600, h: 320, nodes, edges };
}
function opDbSolve(S) {
  const W = S.rps * (1 - S.reads), R = S.rps * S.reads, n = S.shards;
  const hotShare = S.hot ? 0.1 : 0, hotPer = S.salt ? Math.min(n, 4) : 1;
  const wShard = (i) => W * (1 - hotShare) / n + (i < hotPer ? W * hotShare / hotPer : 0);
  const wMax = wShard(0), rPer = R / n;
  const failing = !S.primaryUp;
  const primReads = S.replicas ? 0 : rPer;
  const uPrim = wMax / 1500 + primReads / 4e3;
  const uRep = S.replicas ? rPer / S.replicas / 4e3 + wMax / 8e3 : 0;
  if (S.replicas && !S.sync) {
    if (uRep > 1) S.lag += 0.25 * (uRep - 1) * 2;
    else S.lag = Math.max(0.02, S.lag - 0.25 * 0.5);
  } else S.lag = S.replicas ? 0 : 0;
  const writeFail = failing ? W * (1 / n) : uPrim > 1 ? Math.min(W, (uPrim - 1) / uPrim * (wMax + primReads)) : 0;
  const readFail = failing && !S.replicas ? R / n : uRep > 1 ? R * (1 - 1 / uRep) : 0;
  const failed = writeFail + readFail, errPct = 100 * failed / S.rps;
  const wPrim = 6 / (1 - Math.min(0.97, uPrim)) + (S.sync && S.replicas ? 3 : 0), wRep = 4 / (1 - Math.min(0.97, uRep));
  const p95 = 35 + 8 + opMixQ([[W, wPrim], [R, S.replicas ? wRep : wPrim]], 0.95);
  const stale = S.replicas && !S.sync ? Math.min(1, S.lag / 0.3) : 0;
  const node = { app: { offered: S.rps, util: S.rps / (4 * 2e3), wait: 8 }, prim: { offered: W + primReads * n, util: failing ? 0 : uPrim, failed: writeFail, wait: wPrim } };
  const edge = { "app>prim": { rate: W + primReads * n, fail: writeFail } };
  if (S.replicas) {
    node.rep = { offered: R, util: uRep, failed: readFail, wait: wRep };
    edge["app>rep"] = { rate: R, fail: readFail };
    edge["prim>rep"] = { rate: W, fail: 0 };
  }
  if (uPrim > 1) S.seen.primOver = 1;
  return { W, R, uPrim, uRep, wMax, errPct, p95, stale, failing, node, edge };
}
function opDbTick(S) {
  if (!S.primaryUp && S.replicas && S.failAt != null && S.t >= S.failAt + 15) {
    S.primaryUp = true;
    S.replicas -= 1;
    S.failAt = null;
    S.seen.failover = 1;
    toast("Failover done: a replica is the new primary.");
  }
}
function opDbKill(S) {
  if (!S.primaryUp) return;
  S.primaryUp = false;
  S.failAt = S.t;
  S.lost = S.sync || !S.replicas ? 0 : Math.round(S.rps * (1 - S.reads) / S.shards * S.lag);
  S.seen.killed = 1;
}
var OP_DB_NUMS = (S, D) => [["Failed", rigFmt2.pct(D.errPct), D.errPct >= 1 ? "bad" : D.errPct > 0 ? "warn" : ""], ["p95 latency", rigFmt2.ms(D.p95), D.p95 > 150 ? "warn" : ""], ["Busiest primary", S.primaryUp ? rigFmt2.pct(Math.min(999, D.uPrim * 100)) : "down", D.uPrim > 1 || !S.primaryUp ? "bad" : D.uPrim > 0.85 ? "warn" : ""], S.replicas ? ["Replication lag", S.sync ? "0 (sync)" : opFmtS(S.lag), S.lag > 0.3 ? "warn" : ""] : ["Read replicas", "none"]];
var OP_DB_CTL = (more) => [
  { type: "range", key: "rps", label: "Traffic", min: 500, max: 4e4, log: true, round: 100, fmt: (v) => rigFmt2.rps(v) + " requests/s", at: "problem" },
  { type: "seg", key: "reads", label: "Workload", opts: [[0.5, "Write-heavy 50%"], [0.9, "90% reads"], [0.99, "99% reads"]], at: "observe" },
  { type: "range", key: "replicas", label: "Read replicas per shard", min: 0, max: 6, fmt: (v) => String(v), at: "experiment" },
  { type: "seg", key: "sync", label: "Replication", opts: [[false, "Async"], [true, "Sync"]], at: "experiment" },
  { type: "range", key: "shards", label: "Shards", min: 1, max: 8, fmt: (v) => String(v), at: "experiment" },
  ...more,
  { type: "act", id: "kill", label: (S) => S.primaryUp ? "Crash the primary" : S.replicas ? "Failing over…" : "Restore the primary", run: (S) => {
    if (S.primaryUp) opDbKill(S);
    else if (!S.replicas) {
      S.primaryUp = true;
      S.failAt = null;
    }
  }, at: "experiment" }
];
function opDbSay(S, D) {
  if (!S.primaryUp) return S.replicas ? `<b>The primary is down.</b> Writes fail while the system detects it and promotes a replica (${Math.max(0, Math.ceil(S.failAt + 15 - S.t))} s left).${S.lost ? ` <b>${S.lost.toLocaleString("en-US")} confirmed writes were lost</b>: they were in the ${opFmtS(S.lag)} the replicas were behind.` : " Nothing confirmed was lost."}` : `<b>The only copy is down.</b> With no replica there is nothing to fail over to: writes and reads fail until someone restores it.`;
  if (D.uPrim > 1) return S.reads >= 0.9 && !S.replicas ? `<b>The primary is overloaded by reads.</b> ${rigFmt2.rps(D.R)} reads a second all land on one machine. Add read replicas.` : `<b>The primary is overloaded by writes.</b> ${rigFmt2.rps(D.wMax)} writes a second land on ${S.shards > 1 ? "the busiest shard" : "one primary"}, which takes 1,500. Replicas cannot help: every replica must apply every write too.${S.hot && !S.salt ? " The hot seller puts 10% of all writes on one shard." : ""}`;
  if (D.uRep > 1) return `<b>The replicas cannot keep up</b>, so replication lag grows: ${opFmtS(S.lag)} and climbing. Users start to see old data.`;
  if (D.stale > 0.02) return `Replicas are ${opFmtS(S.lag)} behind, so ${rigFmt2.pct(D.stale * 100)} of users who save and immediately reload see their old data.`;
  return `Healthy. The busiest primary is at ${Math.round(D.uPrim * 100)}%${S.replicas ? `, replicas at ${Math.round(D.uRep * 100)}%` : ""}.`;
}
OPS["replication"] = {
  scene: "A social app's profile service",
  model: OP_DB_MODEL,
  init: opDbInit,
  layout: opDbLayout,
  tick: opDbTick,
  controls: OP_DB_CTL([]),
  solve(S) {
    const D = opDbSolve(S);
    return { rig: { node: D.node, edge: D.edge }, ...D, nums: OP_DB_NUMS(S, D).concat([["Stale reads", rigFmt2.pct(D.stale * 100), D.stale > 0.01 ? "warn" : ""]]), say: opDbSay(S, D), series: S.replicas && !S.sync ? S.lag * 1e3 : 0 };
  },
  chart: { label: "Replication lag (ms)", fmt: (v) => Math.round(v) + " ms", max: 400, cap: 300, capLabel: "300 ms" },
  beats: {
    problem: { h: "One database, and it is at 95%", body: ["The profile service is 90% reads: people look at profiles far more than they edit them. Everything runs on one Postgres server, and it is close to its limit."] },
    observe: { h: "Find the limit", body: ["Push traffic to 6,000 requests a second and watch the primary."], goalText: "Overload the primary", goal: (S, D) => D.uPrim > 1, won: "One machine cannot serve every read and every write." },
    experiment: {
      h: "Copy the data",
      body: ["A **read replica** is a copy of the primary that serves reads. Try:"],
      list: ["Add **replicas** and watch the reads move off the primary.", "Switch to **Write-heavy**: replicas stop helping, because each one applies every write too.", "**Crash the primary**, with async and then with sync replication, and compare what is lost."],
      goalText: "Crash the primary and let it fail over",
      goal: (S) => !!S.seen.failover,
      won: "A replica took over. Check whether anything was lost."
    },
    concept: { h: "Replication", body: ["The **primary** takes writes and streams them to **replicas** that serve reads."], table: [["Asynchronous", "Confirm the write, then copy it. Fast, but replicas lag and a crash can lose the last writes."], ["Synchronous", "Wait for a replica before confirming. No loss, slower writes."], ["Replication lag", 'How far behind a replica is. Causes "I saved it but it is gone" bugs.'], ["Failover", "Promote a replica when the primary dies. Takes seconds and needs a clear leader."]] },
    why: { h: "Why it works, in numbers", body: ["Reads divide across copies; writes do not."], live: (S, D) => `<div class="op-tbl"><div><b>Reads</b><span>${rigFmt2.rps(D.R)}/s ÷ ${Math.max(1, S.replicas)} replica${S.replicas === 1 ? "" : "s"} per shard = <code>${rigFmt2.rps(D.R / Math.max(1, S.replicas) / S.shards)}/s each</code></span></div><div><b>Writes</b><span>every copy applies all ${rigFmt2.rps(D.W)}/s, so replicas add no write capacity</span></div><div><b>Stale reads</b><span>lag ÷ 300 ms re-read time = ${S.sync ? "0 (sync)" : opFmtS(S.lag) + " ÷ 300 ms"} = <code>${rigFmt2.pct(D.stale * 100)}</code></span></div><div><b>Loss on crash</b><span>writes/s × lag = ${rigFmt2.rps(D.W / S.shards)} × ${S.sync ? "0" : opFmtS(S.lag)} ≈ <code>${S.sync || !S.replicas ? 0 : Math.round(D.W / S.shards * S.lag)}</code> writes</span></div></div>` },
    challenge: {
      h: "Launch day",
      body: ["Serve **12,000 requests a second at 90% reads** with **under 1% failed**, **under 1% stale reads**, and a setup that **loses no confirmed writes** if the primary dies."],
      goalText: "Hold it for 5 seconds",
      hold: 5,
      goal: (S, D) => S.rps >= 12e3 && S.reads === 0.9 && D.errPct < 1 && D.stale < 0.01 && S.replicas > 0 && S.sync && S.primaryUp,
      need: (S, D) => S.rps < 12e3 ? "Traffic must be at least 12,000/s" : S.reads !== 0.9 ? "Workload must be 90% reads" : !S.replicas ? "You need replicas to survive a crash" : !S.sync ? "Async replication can lose confirmed writes" : D.errPct >= 1 ? `Failed is ${rigFmt2.pct(D.errPct)}` : "Stale reads too high",
      won: "Enough replicas for the reads, and sync replication so a crash loses nothing."
    },
    test: { h: "Check your understanding", quiz: [
      { q: "Adding read replicas increases which capacity?", o: ["Writes", "Reads", "Both equally", "Neither"], a: 1, why: "Each replica serves reads but must also apply every write, so write capacity stays the primary's." },
      { q: "Async replicas are 200 ms behind, writes run at 2,000 a second, and the primary dies. How many confirmed writes can be lost?", o: ["None", "About 400", "About 2,000", "All of them"], a: 1, why: "2,000 writes/s × 0.2 s ≈ 400 writes that the primary confirmed but no replica had." },
      { q: "A user saves their bio, reloads, and sees the old one. Most likely cause?", o: ["The write failed", "The reload read from a lagging replica", "The cache is too big", "DNS"], a: 1, why: `Route a user's reads to the primary for a few seconds after they write ("read your writes"), or wait for the replica to catch up.` }
    ] },
    takeaway: {
      h: "What to remember",
      body: ["Replicas scale reads and give you a standby, but every replica pays for every write. Async is fast and can lose the last writes; sync is safe and slower. Plan for lag in the product, not just the database."],
      say: "Reads go to replicas, writes to the primary. I would use semi-synchronous replication so at least one replica has every confirmed write, and route a user's own reads to the primary right after they write."
    }
  }
};
OPS["sharding"] = {
  scene: "An orders database at peak",
  model: OP_DB_MODEL,
  layout: opDbLayout,
  tick: opDbTick,
  init: () => Object.assign(opDbInit(), { reads: 0.5, rps: 2e3 }),
  controls: OP_DB_CTL([{ type: "toggle", key: "hot", label: "Hot seller", at: "experiment" }, { type: "toggle", key: "salt", label: "Split the hot key", at: "experiment" }]),
  solve(S) {
    const D = opDbSolve(S);
    return { rig: { node: D.node, edge: D.edge }, ...D, nums: OP_DB_NUMS(S, D), say: opDbSay(S, D), series: Math.min(200, D.uPrim * 100) };
  },
  chart: { label: "Busiest primary", fmt: (v) => Math.round(v) + "%", max: 150, cap: 100, capLabel: "100%" },
  beats: {
    problem: { h: "Too many writes for one machine", body: ["Orders are half reads and half writes. One primary can take 1,500 writes a second. A sale is coming that will bring 8,000."] },
    observe: { h: "Find the write limit", body: ["With the write-heavy workload, push traffic to 4,000 requests a second."], goalText: "Overload the primary with writes", goal: (S, D) => D.uPrim > 1 && S.reads <= 0.5, won: "2,000 writes a second, one machine that takes 1,500." },
    experiment: {
      h: "Split the data",
      body: ["**Sharding** splits the rows across several primaries by key, so each one takes only part of the writes."],
      list: ["Add **replicas** first. They do not help writes.", "Add **shards** and watch the busiest primary drop.", "Turn on the **hot seller**: 10% of all writes share one key, so one shard is always busiest.", "Turn on **Split the hot key** to spread that seller over four shards."],
      goalText: "Get under 70% with 4 or more shards",
      goal: (S, D) => S.shards >= 4 && D.uPrim < 0.7 && S.rps >= 4e3 && S.reads <= 0.5,
      won: "Each shard takes a quarter of the writes."
    },
    concept: { h: "Sharding", body: ["Pick a **shard key**, like the order's user id. A hash of the key decides the shard, so each shard holds a slice of the data and takes a slice of the writes."], table: [["Hash sharding", "Even spread. Range queries hit every shard."], ["Range sharding", "Good for ranges. New keys pile onto the last shard."], ["Hot key", "One key with outsized traffic overloads its shard. Split it or cache it."], ["Resharding", "Moving data when you add shards. Consistent hashing keeps it small."]] },
    why: { h: "Why it works, in numbers", body: ["Per-shard load is total load divided by the number of shards, plus whatever the hot key adds."], live: (S, D) => `<div class="op-tbl"><div><b>Even share</b><span>${rigFmt2.rps(D.W)} writes/s × ${S.hot ? "90%" : "100%"} ÷ ${S.shards} shards = <code>${rigFmt2.rps(D.W * (S.hot ? 0.9 : 1) / S.shards)}/s</code></span></div><div><b>Hot seller</b><span>${S.hot ? `10% of writes = ${rigFmt2.rps(D.W * 0.1)}/s, ${S.salt ? "split over " + Math.min(S.shards, 4) + " shards" : "all on one shard"}` : "off"}</span></div><div><b>Busiest shard</b><span><code>${rigFmt2.rps(D.wMax)}/s</code> of 1,500 = ${Math.round(D.wMax / 15)}%</span></div></div>` },
    challenge: {
      h: "The big sale",
      body: ["Take **16,000 requests a second at 50% writes** with the **hot seller on**, under **1% failed**, and **p95 under 100 ms**."],
      goalText: "Hold it for 5 seconds",
      hold: 5,
      goal: (S, D) => S.rps >= 16e3 && S.reads <= 0.5 && S.hot && D.errPct < 1 && D.p95 < 100 && S.primaryUp,
      need: (S, D) => S.rps < 16e3 ? "Traffic must be at least 16,000/s" : S.reads > 0.5 ? "Use the write-heavy workload" : !S.hot ? "Turn the hot seller on" : D.errPct >= 1 ? `Failed is ${rigFmt2.pct(D.errPct)}` : !S.replicas && D.uPrim > 0.85 ? `p95 is ${Math.round(D.p95)} ms. Each primary is also serving reads` : `p95 is ${Math.round(D.p95)} ms`,
      won: "Enough shards for the writes, and the hot key split so no shard takes it alone."
    },
    test: { h: "Check your understanding", quiz: [
      { q: "Why don't read replicas fix a write bottleneck?", o: ["They are slower", "Every replica must apply every write", "They only store indexes", "They do, with enough of them"], a: 1, why: "Replication copies all writes everywhere. Only splitting the data reduces writes per machine." },
      { q: "8 shards, 8,000 writes a second, one key takes 10% of writes. Roughly how many writes hit the busiest shard?", o: ["1,000/s", "1,700/s", "800/s", "8,000/s"], a: 1, why: "7,200 ÷ 8 = 900 for everyone, plus all 800 of the hot key on one shard: about 1,700." },
      { q: "You shard orders by user_id. Which query gets expensive?", o: ["A user's own orders", "All orders for one product", "One order by id and user", "Inserting an order"], a: 1, why: "Orders for one product are spread over every shard, so the query must ask all of them and merge (scatter-gather)." }
    ] },
    takeaway: {
      h: "What to remember",
      body: ["Shard when writes or data outgrow one machine. The shard key decides everything: it should spread load evenly and keep the common queries on one shard. Watch for hot keys."],
      say: "I would shard orders by user_id with consistent hashing, so a user's orders live on one shard. Very hot sellers get their keys salted across shards, and product-wide queries go to a separate search index."
    }
  }
};
OPS["queues"] = {
  scene: "Checkout and the payment workers",
  model: [
    "Checkouts add one job a second each to the queue. Each worker processes 60 jobs a second. A job fails with the probability you set and is retried up to the limit; after that it goes to the dead-letter queue (DLQ), if there is one.",
    "Poison messages are 1% of jobs that fail every time (a malformed order). With unlimited retries and no DLQ they are retried forever and keep taking worker time.",
    "Each tick: waiting jobs grow by new jobs plus retries, and shrink by what the workers finish. The age of the oldest job is waiting jobs ÷ jobs finished per second (Little's law)."
  ],
  init: () => ({ rate: 200, workers: 4, fail: 2, retries: 3, dlq: true, poison: false, depth: 0, dlqN: 0, stuck: 0, t: 0, burstUntil: 0, burstMax: 0, seen: {} }),
  layout(S) {
    return {
      w: 640,
      h: 300,
      nodes: [
        { id: "checkout", kind: "app", x: 70, y: 130, label: "Checkout", n: 3 },
        { id: "q", kind: "queue", x: 230, y: 130, label: "Orders queue", tools: "SQS, RabbitMQ, Kafka", depth: S.depth },
        { id: "w", kind: "worker", x: 390, y: 130, label: "Payment workers", n: S.workers },
        { id: "db", kind: "sql", x: 550, y: 130, label: "Payments DB" },
        ...S.dlq ? [{ id: "dlq", kind: "queue", x: 390, y: 250, label: "Dead letters", depth: S.dlqN, help: "Jobs that failed every retry wait here for a person to look at them." }] : []
      ],
      edges: [["checkout", "q"], ["q", "w"], ["w", "db"], ...S.dlq ? [["w", "dlq"]] : []]
    };
  },
  controls: [
    { type: "range", key: "rate", label: "Checkouts", min: 20, max: 2e3, log: true, round: 10, fmt: (v) => rigFmt2.rps(v) + "/s", at: "problem" },
    { type: "act", id: "burst", label: "Flash sale burst (5× for 20 s)", run: (S) => {
      S.burstUntil = S.t + 20;
      S.burstMax = 0;
      S.seen.burst = 1;
    }, at: "observe" },
    { type: "range", key: "workers", label: "Workers", min: 1, max: 40, fmt: (v) => String(v), at: "experiment" },
    { type: "range", key: "fail", label: "Job failure rate", min: 0, max: 50, fmt: (v) => v + "%", at: "experiment" },
    { type: "seg", key: "retries", label: "Retries", opts: [[0, "0"], [1, "1"], [3, "3"], [5, "5"], [99, "Forever"]], at: "experiment" },
    { type: "toggle", key: "dlq", label: "Dead-letter queue", at: "experiment" },
    { type: "toggle", key: "poison", label: "Poison messages", at: "experiment" }
  ],
  changed(S, k) {
    if (k === "dlq" && !S.dlq && S.retries !== 99) {
    }
  },
  tick(S, dt) {
    const burst = S.t < S.burstUntil, rate = S.rate * (burst ? 5 : 1), f = S.fail / 100, r = S.retries === 99 || !S.dlq && S.retries === 99 ? Infinity : S.retries;
    const inJobs = rate * dt, poisonIn = S.poison ? inJobs * 0.01 : 0, normalIn = inJobs - poisonIn;
    const attempts = r === Infinity ? f < 1 ? 1 / (1 - f) : 50 : f === 1 ? r + 1 : (1 - Math.pow(f, r + 1)) / (1 - f);
    const work = normalIn * attempts;
    const cap = S.workers * 60 * dt;
    if (r === Infinity) S.stuck += poisonIn;
    else S.dlqOut = S.dlqOut || 0;
    const poisonWork = r === Infinity ? Math.min(cap * 0.9, S.stuck * 0.5) : poisonIn * (r + 1);
    const avail = Math.max(0, cap - poisonWork);
    S.depth = Math.max(0, S.depth + work - avail);
    const done = Math.min(work + Math.max(0, S.depth), avail);
    S.thru = done / dt;
    S.cap = cap / dt;
    const toDlq = r === Infinity ? 0 : normalIn * Math.pow(f, r + 1) + poisonIn;
    if (S.dlq) S.dlqN += toDlq;
    else S.dropped = (S.dropped || 0) + toDlq;
    S.lagS = S.thru > 0 ? S.depth / (Math.min(S.thru, avail / dt) || 1) : S.depth > 0 ? 999 : 0;
    if (burst) S.burstMax = Math.max(S.burstMax, S.lagS);
    if (!burst && S.burstUntil && S.t >= S.burstUntil && S.t < S.burstUntil + 0.3) {
      S.seen.burstDone = 1;
      S.lastBurstMax = S.burstMax;
    }
    if (S.depth > 1e3) S.seen.backlog = 1;
    if (S.stuck > 0) S.seen.stuck = 1;
  },
  solve(S) {
    const burst = S.t < S.burstUntil, rate = S.rate * (burst ? 5 : 1);
    const node = {
      checkout: { offered: rate, util: rate / 6e3, wait: 5 },
      q: { offered: rate, util: Math.min(1.2, S.depth / 2e4), wait: 1 },
      w: { offered: S.thru || 0, util: S.cap ? Math.min(1.5, ((S.thru || 0) + (S.depth > 1 ? S.cap : 0) * 0) / S.cap + (S.depth > 50 ? 1 : 0) * 0 + (S.thru || 0) / S.cap * 0) : 0, wait: 16 },
      db: { offered: S.thru || 0, util: (S.thru || 0) / 4e3, wait: 6 }
    };
    node.w.util = S.cap ? S.depth > 50 ? 1.02 : (S.thru || 0) / S.cap : 0;
    const edge = { "checkout>q": { rate, fail: 0 }, "q>w": { rate: S.thru || 0, fail: 0 }, "w>db": { rate: (S.thru || 0) * (1 - S.fail / 100), fail: 0 } };
    if (S.dlq) {
      node.dlq = { offered: 0, util: 0, wait: 0 };
      edge["w>dlq"] = { rate: rate * (S.poison ? 0.01 : 0) + rate * Math.pow(S.fail / 100, (S.retries === 99 ? 50 : S.retries) + 1), fail: 0 };
    }
    const lag = S.lagS || 0;
    let say;
    if (S.stuck > 1 && S.retries === 99) say = `<b>Poison messages are stuck.</b> ${Math.round(S.stuck)} jobs that can never succeed are retried forever and eat ${Math.round(100 * Math.min(0.9, S.stuck * 0.5 / ((S.cap || 1) * 0.25)))}% of worker time. Cap the retries and add a dead-letter queue.`;
    else if (S.depth > 1 && lag > 5) say = `<b>The queue is growing.</b> ${rigFmt2.rps(rate)} jobs a second arrive${S.fail ? ` (plus ${S.fail}% retries)` : ""}, the workers finish ${rigFmt2.rps(S.thru || 0)}. The oldest order has waited ${opFmtS(lag)}. Checkout still answers instantly: the queue absorbs the burst.`;
    else if (S.depth > 1) say = `Draining: ${Math.round(S.depth).toLocaleString("en-US")} jobs waiting, oldest ${opFmtS(lag)}.`;
    else say = `Workers keep up: ${rigFmt2.rps(S.thru || 0)} jobs a second, ${Math.round(100 * (S.thru || 0) / (S.cap || 1))}% of their capacity.${S.dlqN >= 1 ? ` ${Math.round(S.dlqN).toLocaleString("en-US")} jobs in the dead-letter queue for a person to check.` : ""}`;
    return {
      rig: { node, edge },
      lag,
      nums: [["Waiting jobs", Math.round(S.depth).toLocaleString("en-US"), S.depth > 5e3 ? "bad" : S.depth > 500 ? "warn" : ""], ["Oldest job", opFmtS(lag), lag > 30 ? "bad" : lag > 5 ? "warn" : ""], ["Finished", rigFmt2.rps(S.thru || 0) + "/s"], [S.dlq ? "Dead letters" : "Stuck forever", Math.round(S.dlq ? S.dlqN : S.stuck).toLocaleString("en-US"), !S.dlq && S.stuck > 0 ? "bad" : ""]],
      say,
      series: S.depth
    };
  },
  chart: { label: "Waiting jobs", fmt: (v) => Math.round(v).toLocaleString("en-US"), max: 1e3 },
  beats: {
    problem: { h: "The payment provider is slow today", body: ["Checkout used to call the payment provider directly. When the provider slowed down, every checkout waited with it, and at peak, checkouts timed out.", "Now checkout drops a job on a **queue** and answers the shopper at once. Payment workers take jobs from the queue at their own pace."] },
    observe: { h: "Send a burst", body: ["Press **Flash sale burst**: five times the checkouts for 20 seconds. Watch the queue fill, then drain."], goalText: "Build a backlog of 1,000 jobs", goal: (S) => !!S.seen.backlog, won: "The queue absorbed the burst. Nobody's checkout failed." },
    experiment: {
      h: "Workers, failures and poison",
      body: ["Try:"],
      list: ["Add **workers** until the backlog drains in seconds.", "Raise the **failure rate** to 20%: retries multiply the work.", "Turn on **poison messages**, set retries to **Forever** and turn the **dead-letter queue** off. Watch them clog the workers.", "Now cap retries at 3 and turn the dead-letter queue back on."],
      goalText: "Get poison messages stuck, then free the workers",
      goal: (S) => !!S.seen.stuck && S.retries !== 99 && S.dlq,
      won: "Bad jobs now go to the dead-letter queue instead of looping forever."
    },
    concept: { h: "Message queues", body: ["A **queue** sits between a producer and its consumers so each can run at its own speed. Delivery is usually **at least once**, so consumers must be safe to run twice."], table: [["Backlog", "Jobs waiting. Fine if it drains; a problem if it only grows."], ["Retries with backoff", "Try again later, waiting longer each time."], ["Dead-letter queue", "Where jobs go after the last retry, for a person to inspect."], ["Idempotency", "Processing the same job twice has the same effect as once."]] },
    why: { h: "Why it works, in numbers", body: ["Two formulas describe every queue."], live: (S, M) => {
      const f = S.fail / 100, r = S.retries === 99 ? Infinity : S.retries, a = r === Infinity ? 1 / (1 - Math.min(0.99, f)) : (1 - Math.pow(f, r + 1)) / (1 - Math.min(0.999, f));
      return `<div class="op-tbl"><div><b>Little's law</b><span>wait = waiting jobs ÷ jobs per second = ${Math.round(S.depth).toLocaleString("en-US")} ÷ ${rigFmt2.rps(S.thru || 1)} = <code>${opFmtS(M.lag)}</code></span></div><div><b>Work per job</b><span>with ${S.fail}% failures and ${S.retries === 99 ? "unlimited" : S.retries} retries, each job takes <code>${a.toFixed(2)}</code> attempts on average</span></div><div><b>Capacity needed</b><span>${rigFmt2.rps(S.rate)}/s × ${a.toFixed(2)} = ${rigFmt2.rps(S.rate * a)} attempts/s ÷ 60 per worker = <code>${Math.ceil(S.rate * a / 60)} workers</code> just to keep up</span></div></div>`;
    } },
    challenge: {
      h: "Survive the flash sale",
      body: ["At **300 checkouts a second** with **5% failures** and **poison messages on**, run a **flash sale burst** and keep the **oldest job under 30 s**, with **nothing stuck**."],
      goalText: "Finish a burst within the limits",
      goal: (S) => S.rate >= 300 && S.fail >= 5 && S.poison && S.dlq && S.retries !== 99 && S.seen.burstDone && S.lastBurstMax < 30 && S.t < S.burstUntil + 30,
      need: (S) => S.rate < 300 ? "Checkouts must be at least 300/s" : S.fail < 5 ? "Failure rate must be at least 5%" : !S.poison ? "Turn poison messages on" : !S.dlq || S.retries === 99 ? "Poison messages need finite retries and a DLQ" : !S.seen.burstDone ? "Run a burst and let it finish" : `Oldest job reached ${opFmtS(S.lastBurstMax || 0)} in the last burst`,
      won: "The burst came and went. Orders waited a little, none were lost, none got stuck."
    },
    test: { h: "Check your understanding", quiz: [
      { q: "6,000 jobs are waiting and workers finish 200 a second. How long has the newest job to wait?", o: ["3 s", "30 s", "200 s", "6,000 s"], a: 1, why: "Little's law: 6,000 ÷ 200 = 30 seconds." },
      { q: "What is a dead-letter queue for?", o: ["Making jobs faster", "Holding jobs that failed every retry", "Deleting old jobs", "Storing successful jobs"], a: 1, why: "It stops a bad job from being retried forever and keeps it for a person or a fix to handle." },
      { q: "A worker charges a card, then crashes before acknowledging the job. What protects the customer?", o: ["Nothing, they are charged twice", "An idempotency key on the charge", "A bigger queue", "More workers"], a: 1, why: "The job is delivered again. With an idempotency key the payment provider recognises the repeat and does not charge twice." }
    ] },
    takeaway: {
      h: "What to remember",
      body: ["Queues turn a burst into a delay instead of an outage. Size workers for arrival rate × attempts, cap retries with backoff, send the rest to a dead-letter queue, and make every consumer idempotent."],
      say: "Checkout writes the order and enqueues a payment job, then returns. Workers process with at-least-once delivery, retries with exponential backoff, a DLQ after five attempts, and an idempotency key per order so a retry can never double-charge."
    }
  }
};
window.LR_OPS = { OPS, state: () => op, beat: (i) => opBeat(i), set: (k, v) => {
  op.S[k] = v;
  opControls();
  opUpdate();
}, tick: (n) => {
  for (let i = 0; i < n; i++) {
    op.S.t += 0.25;
    if (op.L.tick) op.L.tick(op.S, 0.25);
    opUpdate(true);
  }
} };

// src/js/gen/design.SD_CATALOG.js
var SD_CATALOG = [{ "id": "url-shortener", "stage": "core", "title": "URL shortener", "level": "Easy", "focus": "Read-heavy lookups, unique IDs, caching" }, { "id": "id-generator", "stage": "core", "title": "Unique ID generator", "level": "Easy", "focus": "Time-ordered 64-bit IDs, clocks, no coordination" }, { "id": "leaderboard", "stage": "core", "title": "Live game leaderboard", "level": "Easy", "focus": "Sorted sets, rank queries, hot keys" }, { "id": "rate-limiter", "stage": "core", "title": "Rate limiter", "level": "Medium", "focus": "Token buckets, shared counters, atomic updates" }, { "id": "distributed-cache", "stage": "core", "title": "Distributed cache", "level": "Hard", "focus": "Eviction, consistent hashing, replication" }, { "id": "feature-flags", "stage": "core", "title": "Feature flag service", "level": "Medium", "focus": "Read-mostly config, local evaluation, fast safe rollout" }, { "id": "notifications", "stage": "background", "title": "Notification system", "level": "Medium", "focus": "Fan-out, retries, user preferences" }, { "id": "webhooks", "stage": "background", "title": "Webhook delivery", "level": "Medium", "focus": "Retries with backoff, per-customer isolation, signatures" }, { "id": "email-delivery", "stage": "background", "title": "Bulk email delivery", "level": "Medium", "focus": "Send queues, provider limits, bounces and suppression" }, { "id": "job-scheduler", "stage": "background", "title": "Job scheduler", "level": "Hard", "focus": "Time-based queues, at-least-once execution" }, { "id": "audit-log", "stage": "background", "title": "Tamper-evident audit log", "level": "Medium", "focus": "Append-only writes, hash chains, cheap long retention" }, { "id": "web-crawler", "stage": "background", "title": "Web crawler", "level": "Hard", "focus": "Queues, politeness, fault tolerance" }, { "id": "ticket-booking", "stage": "contention", "title": "Event ticket booking", "level": "Medium", "focus": "Contention, seat holds, waiting rooms" }, { "id": "inventory-hold", "stage": "contention", "title": "Checkout stock reservation", "level": "Medium", "focus": "Atomic decrements, expiring holds, no overselling" }, { "id": "online-exam", "stage": "contention", "title": "Online exam platform", "level": "Medium", "focus": "Start-time bursts, autosave, timed submissions" }, { "id": "payments", "stage": "contention", "title": "Payment system", "level": "Hard", "focus": "Idempotency, ledgers, webhooks" }, { "id": "chat", "stage": "streams", "title": "Chat messaging", "level": "Hard", "focus": "WebSockets, delivery guarantees, offline users" }, { "id": "warehouse-tracking", "stage": "streams", "title": "Warehouse tracking", "level": "Medium", "focus": "Scanner events, live state, late and duplicate data" }, { "id": "collab-editor", "stage": "streams", "title": "Collaborative editor", "level": "Hard", "focus": "Operational transforms, CRDTs, presence" }, { "id": "metrics", "stage": "streams", "title": "Server metrics and alerts", "level": "Hard", "focus": "Time-series storage, ingestion, alerting" }, { "id": "ad-clicks", "stage": "streams", "title": "Ad click counting", "level": "Hard", "focus": "Stream processing, deduplication, reconciliation" }, { "id": "top-k", "stage": "streams", "title": "Trending top lists", "level": "Hard", "focus": "Stream counting, time windows, heaps" }, { "id": "fraud-check", "stage": "streams", "title": "Real-time fraud check", "level": "Hard", "focus": "Millisecond budgets, live features, fail-open or fail-closed" }, { "id": "api-metering", "stage": "streams", "title": "API usage metering", "level": "Hard", "focus": "Exactly-once counts for billing, quotas, late events" }, { "id": "news-feed", "stage": "global", "title": "Social news feed", "level": "Medium", "focus": "Fan-out on write vs read, celebrities" }, { "id": "photo-sharing", "stage": "global", "title": "Photo sharing", "level": "Hard", "focus": "Media storage, CDN, hybrid feed" }, { "id": "file-sync", "stage": "global", "title": "File storage and sync", "level": "Medium", "focus": "Large uploads, presigned URLs, change sync" }, { "id": "video-streaming", "stage": "global", "title": "Video upload and streaming", "level": "Hard", "focus": "Chunked uploads, transcoding, adaptive streaming" }, { "id": "local-reviews", "stage": "global", "title": "Nearby places and reviews", "level": "Medium", "focus": "Geo search, rating aggregates" }, { "id": "ride-hailing", "stage": "global", "title": "Ride hailing", "level": "Hard", "focus": "Location updates, geo indexes, matching locks" }, { "id": "product-search", "stage": "global", "title": "Product search", "level": "Medium", "focus": "Inverted indexes, indexing pipeline, typo tolerance" }, { "id": "inference-router", "stage": "global", "title": "AI inference router", "level": "Hard", "focus": "GPU pools, batching, admission control, streaming" }];

// src/js/gen/design.SD_PSTAGES.js
var SD_PSTAGES = [{ "id": "core", "title": "One service, one store", "blurb": "Reads and writes, caching, unique keys and counters. Each problem adds one idea to a small design." }, { "id": "background", "title": "Work that happens later", "blurb": "Queues, workers, retries and idempotency: the system answers now and finishes the job safely afterwards." }, { "id": "contention", "title": "Many people, one thing", "blurb": "Holds, locks and transactions for when thousands of people want the same seat, item or answer at once." }, { "id": "streams", "title": "Data in motion", "blurb": "Live connections and event streams: counting, routing and reacting to data while it is still arriving." }, { "id": "global", "title": "Serving everyone, everywhere", "blurb": "Fan-out, media, location and search at large scale, across regions and expensive hardware." }];

// src/js/gen/design.SD_STAGES.js
var SD_STAGES = [{ "id": "foundations", "title": "Servers and networks", "blurb": "What a server is, what is inside one, and how machines find and talk to each other." }, { "id": "lifecycle", "title": "Requests and communication", "blurb": "Follow one request from the browser to the data and back, and the ways services talk." }, { "id": "capacity", "title": "Capacity and performance", "blurb": "How fast, how much and how full: the numbers that tell you when a design will strain." }, { "id": "scale", "title": "Scaling and traffic", "blurb": "The moves you make when one server is no longer enough, and how traffic is shared out." }, { "id": "data", "title": "Databases and storage", "blurb": "Where data lives, how to find it fast, and how to keep copies in step." }, { "id": "distributed", "title": "Distributed systems", "blurb": "Many machines acting as one: agreement, consistency and transactions across the network." }, { "id": "async", "title": "Asynchronous and real-time", "blurb": "Doing slow work later, telling many parts at once, and pushing updates live." }, { "id": "apparch", "title": "Application architecture", "blurb": "How to split an application into parts, and how those parts find each other." }, { "id": "reliable", "title": "Reliability and security", "blurb": "Surviving overload, retries and broken parts, seeing what is wrong, and keeping intruders out." }, { "id": "cloud", "title": "Cloud infrastructure", "blurb": "Zones, regions, deployments and the bill: running the design for real." }];

// src/js/gen/design.SD_CONCEPT_CATALOG.js
var SD_CONCEPT_CATALOG = [{ "id": "request-lifecycle", "title": "The life of a request", "stage": "foundations", "focus": "DNS, connection, server, database and back, timed" }, { "id": "client-server", "title": "Clients, servers and tiers", "stage": "foundations", "focus": "Who asks, who answers: web, application and database servers", "needs": ["request-lifecycle"] }, { "id": "inside-a-server", "title": "Inside a server: CPU, memory, disk, threads", "stage": "foundations", "focus": "Cores, RAM, disk, processes and threads, and how one machine serves many requests at once", "needs": ["client-server"] }, { "id": "networking", "title": "Networks: IP addresses, ports and packets", "stage": "foundations", "focus": "How data finds a machine and a program: addresses, ports, sockets, packets", "needs": ["client-server"] }, { "id": "transport", "title": "TCP, UDP, QUIC and TLS", "stage": "foundations", "focus": "Reliable or fast, encrypted or not: what each handshake costs", "needs": ["networking"] }, { "id": "dns", "title": "DNS", "stage": "foundations", "focus": "Turning a name into an address, and caching it", "needs": ["request-lifecycle"] }, { "id": "handshakes", "title": "Handshakes and connection management", "stage": "lifecycle", "focus": "TCP, TLS, resumption, QUIC, WebSockets and mTLS: what each connection costs and how to reuse it", "needs": ["transport"] }, { "id": "http-apis", "title": "HTTP and APIs", "stage": "lifecycle", "focus": "Methods, status codes, REST and what a good API looks like", "needs": ["request-lifecycle"] }, { "id": "http-versions", "title": "HTTP/1.1, HTTP/2 and HTTP/3", "stage": "lifecycle", "focus": "Many files over one connection, and why a lost packet matters", "needs": ["http-apis", "transport"] }, { "id": "proxies", "title": "Forward and reverse proxies", "stage": "lifecycle", "focus": "The middlemen: who they act for, and what they take off your servers", "needs": ["client-server", "http-apis"] }, { "id": "api-styles", "title": "REST, GraphQL and gRPC", "stage": "lifecycle", "focus": "Three ways to shape an API, measured on the same screen", "needs": ["http-apis"] }, { "id": "sync-async", "title": "Synchronous and asynchronous calls", "stage": "lifecycle", "focus": "Wait for the answer, or hand the work off: speed, coupling and failure", "needs": ["http-apis"] }, { "id": "latency", "title": "Latency and throughput", "stage": "capacity", "focus": "Queues, slow tails, distance and quick maths", "needs": ["request-lifecycle"], "deeper": ["sql/query-performance"] }, { "id": "capacity", "title": "Throughput, concurrency and saturation", "stage": "capacity", "focus": "Little's law, utilisation and why queues explode near 100%", "needs": ["latency", "inside-a-server"] }, { "id": "connection-pooling", "title": "Connection pooling", "stage": "capacity", "focus": "Reusing database connections, sizing pools, and the 100-connection wall", "needs": ["capacity"], "deeper": ["sql/connection-pooling"] }, { "id": "scaling", "title": "Vertical and horizontal scaling", "stage": "scale", "focus": "Bigger machine or more machines, and why stateless wins", "needs": ["latency"] }, { "id": "load-balancing", "title": "Load balancing", "stage": "scale", "focus": "Spreading requests, health checks, layer 4 and 7, draining", "needs": ["scaling"] }, { "id": "caching", "title": "Caching", "stage": "scale", "focus": "Cache-aside, TTL, eviction and stale data", "needs": ["scaling"], "deeper": ["nosql/key-value-db"] }, { "id": "cdn", "title": "CDN", "stage": "scale", "focus": "Serving files from a server near the user", "needs": ["caching", "dns"] }, { "id": "rate-limiting", "title": "Rate limiting", "stage": "scale", "focus": "Token buckets and protecting the system from floods", "needs": ["load-balancing", "http-apis"] }, { "id": "databases", "title": "SQL and NoSQL", "stage": "data", "focus": "Tables, documents and key-value: how to choose", "needs": ["http-apis"], "deeper": ["nosql/sql-vs-nosql", "nosql/access-patterns", "sql/what-is-a-database"] }, { "id": "indexing", "title": "Database indexes", "stage": "data", "focus": "Why one lookup in a billion rows is still fast", "needs": ["databases"], "deeper": ["sql/btree-indexes", "sql/composite-indexes", "sql/execution-plans"] }, { "id": "replication", "title": "Replication", "stage": "data", "focus": "Leader and followers, read replicas, lag, failover", "needs": ["databases"], "deeper": ["sql/replication", "sql/read-replicas", "sql/failover"] }, { "id": "sharding", "title": "Sharding", "stage": "data", "focus": "Splitting data across machines, and hot keys", "needs": ["replication"], "deeper": ["sql/partitioning", "sql/sharding"] }, { "id": "consistent-hashing", "title": "Consistent hashing", "stage": "data", "focus": "Adding a server without moving every key", "needs": ["sharding"], "deeper": ["nosql/wide-column-db"] }, { "id": "resharding", "title": "Resharding and data migration", "stage": "data", "focus": "Adding shards without moving everything or stopping writes", "needs": ["consistent-hashing"], "deeper": ["sql/sharding", "sql/migrations"] }, { "id": "transactions", "title": "Transactions and locks", "stage": "data", "focus": "ACID, double booking and how to prevent it", "needs": ["databases"], "deeper": ["sql/acid", "sql/isolation-levels", "sql/optimistic-locking", "sql/pessimistic-locking", "sql/mvcc"] }, { "id": "object-storage", "title": "Object storage", "stage": "data", "focus": "Big files, presigned URLs, upload straight to storage", "needs": ["databases", "cdn"] }, { "id": "search", "title": "Search and inverted indexes", "stage": "data", "focus": "How full-text search finds words fast", "needs": ["indexing"] }, { "id": "geospatial", "title": "Geospatial indexes", "stage": "data", "focus": "Finding what is nearby with geohash cells", "needs": ["indexing"] }, { "id": "bloom-filters", "title": "Bloom filters", "stage": "data", "focus": "Answering 'seen it before?' in a few bits per item", "needs": ["caching"] }, { "id": "unique-ids", "title": "Unique ID generation", "stage": "data", "focus": "Auto-increment, UUIDs and time-ordered IDs", "needs": ["databases", "sharding"], "deeper": ["sql/primary-keys"] }, { "id": "cap", "title": "Consistency and CAP", "stage": "distributed", "focus": "What to do when the network splits", "needs": ["replication"], "deeper": ["nosql/cap", "nosql/pacelc", "nosql/consistency", "nosql/quorum"] }, { "id": "consistency-models", "title": "Consistency models", "stage": "distributed", "focus": "Strong, eventual, read-your-writes and monotonic reads", "needs": ["replication", "cap"], "deeper": ["nosql/consistency", "nosql/pacelc", "nosql/quorum"] }, { "id": "raft", "title": "Consensus and leader election (Raft)", "stage": "distributed", "focus": "Majorities, terms, elections and why split brain cannot commit", "needs": ["cap", "replication"] }, { "id": "distributed-locks", "title": "Distributed locks and leader election", "stage": "distributed", "focus": "One writer at a time: leases, fencing tokens, leaders", "needs": ["cap", "transactions"] }, { "id": "service-discovery", "title": "Service discovery", "stage": "distributed", "focus": "Registries, heartbeats, DNS and finding healthy instances", "needs": ["load-balancing", "dns", "raft"] }, { "id": "distributed-transactions", "title": "Distributed transactions and two-phase commit", "stage": "distributed", "focus": "All or nothing across databases, and why 2PC blocks", "needs": ["transactions", "raft"], "deeper": ["sql/transactions", "sql/acid"] }, { "id": "saga", "title": "Sagas and compensation", "stage": "distributed", "focus": "Local transactions, undo steps, orchestration and choreography", "needs": ["distributed-transactions"] }, { "id": "queues", "title": "Message queues", "stage": "async", "focus": "Do slow work later, absorb spikes, retry safely", "needs": ["http-apis", "scaling"] }, { "id": "backpressure", "title": "Backpressure and load shedding", "stage": "async", "focus": "Saying no early: bounded queues, 429s, priorities and slowing producers", "needs": ["queues", "rate-limiting"] }, { "id": "pubsub", "title": "Pub/sub and event streams", "stage": "async", "focus": "One event, many listeners, replayable logs", "needs": ["queues"] }, { "id": "outbox-cdc", "title": "Transactional outbox and change data capture", "stage": "async", "focus": "Publishing events exactly when data changes: polling relays and CDC", "needs": ["pubsub", "transactions"], "deeper": ["sql/write-ahead-logging", "sql/replication"] }, { "id": "delivery-guarantees", "title": "Delivery guarantees, duplicates and ordering", "stage": "async", "focus": "At most once, at least once, effectively once, and out-of-order events", "needs": ["outbox-cdc", "pubsub"] }, { "id": "job-scheduling", "title": "Distributed job scheduling", "stage": "async", "focus": "Running scheduled work once, on time, across many machines", "needs": ["queues", "distributed-locks"] }, { "id": "stream-processing", "title": "Stream processing", "stage": "async", "focus": "Counting events in time windows as they arrive", "needs": ["pubsub"] }, { "id": "realtime", "title": "Real-time updates", "stage": "async", "focus": "Polling, long polling, server-sent events, WebSockets", "needs": ["load-balancing", "pubsub"] }, { "id": "request-journeys", "title": "Five request journeys", "stage": "async", "focus": "Read, write with an outbox, async, real-time and failed, both ways", "needs": ["caching", "queues", "realtime"] }, { "id": "microservices", "title": "Microservices and API gateways", "stage": "apparch", "focus": "Splitting a system into services, and the front door", "needs": ["load-balancing", "queues"] }, { "id": "cqrs", "title": "CQRS: separate reads from writes", "stage": "apparch", "focus": "Read models shaped for queries, kept up to date from writes", "needs": ["outbox-cdc", "caching"], "deeper": ["sql/denormalization", "sql/normalization"] }, { "id": "event-sourcing", "title": "Event sourcing", "stage": "apparch", "focus": "Storing every change as an event, and rebuilding state from history", "needs": ["cqrs", "stream-processing"], "deeper": ["sql/optimistic-locking"] }, { "id": "multi-tenancy", "title": "Multi-tenant architecture", "stage": "apparch", "focus": "Serving many customer companies from one system: pooled, siloed or both", "needs": ["sharding", "rate-limiting", "microservices"], "deeper": ["sql/schemas"] }, { "id": "idempotency", "title": "Retries and idempotency", "stage": "reliable", "focus": "Making a retried request safe to run twice", "needs": ["queues", "http-apis"] }, { "id": "fault-tolerance", "title": "Failover and circuit breakers", "stage": "reliable", "focus": "Timeouts, fallbacks and failing gracefully", "needs": ["load-balancing", "latency"] }, { "id": "disaster-recovery", "title": "Disaster recovery: backups, RPO and RTO", "stage": "reliable", "focus": "How much data you can lose, how long you can be down, and proving it", "needs": ["replication", "fault-tolerance"], "deeper": ["sql/backup-recovery", "sql/failover"] }, { "id": "observability", "title": "Monitoring and alerts", "stage": "reliable", "focus": "Metrics, traces, logs and alerts that page for the right reasons", "needs": ["fault-tolerance"] }, { "id": "slos", "title": "SLIs, SLOs and error budgets", "stage": "reliable", "focus": "Deciding how reliable is reliable enough, and spending the rest", "needs": ["observability", "latency"] }, { "id": "auth-sessions", "title": "Authentication and sessions", "stage": "reliable", "focus": "Passwords, session cookies, JWTs and signing in with Google", "needs": ["http-apis", "load-balancing"] }, { "id": "authorization", "title": "Authorization, roles and service identities", "stage": "reliable", "focus": "Who may do what to which record: roles, ownership, policies and least-privilege services", "needs": ["auth-sessions"] }, { "id": "network-security", "title": "Network security, firewalls and WAF", "stage": "reliable", "focus": "Private subnets, security groups, a WAF at the edge, and defence in depth", "needs": ["networking", "proxies", "rate-limiting"] }, { "id": "regions-zones", "title": "Availability zones and regions", "stage": "cloud", "focus": "Where servers physically run, and surviving the loss of a building", "needs": ["load-balancing", "replication", "fault-tolerance"], "deeper": ["sql/failover"] }, { "id": "multi-region", "title": "Multi-region: active-passive and active-active", "stage": "cloud", "focus": "Serving users worldwide and surviving the loss of a whole region", "needs": ["regions-zones", "consistency-models", "disaster-recovery"], "deeper": ["nosql/consistency"] }, { "id": "containers", "title": "Containers and Docker", "stage": "cloud", "focus": "Packaging an app with everything it needs, and packing many onto a machine", "needs": ["inside-a-server"] }, { "id": "kubernetes", "title": "Kubernetes fundamentals", "stage": "cloud", "focus": "Declaring what should run, and letting controllers keep it that way", "needs": ["containers", "service-discovery", "load-balancing"] }, { "id": "autoscaling", "title": "Autoscaling", "stage": "cloud", "focus": "Adding and removing servers as demand changes, and why it always lags", "needs": ["scaling", "capacity", "backpressure"] }, { "id": "serverless", "title": "Serverless functions", "stage": "cloud", "focus": "Paying per request, scaling to zero, and the price of cold starts", "needs": ["autoscaling", "connection-pooling", "queues"], "deeper": ["sql/connection-pooling"] }, { "id": "deployments", "title": "Rolling, blue-green and canary deployments", "stage": "cloud", "focus": "Shipping new versions without downtime, and limiting the damage of a bad one", "needs": ["load-balancing", "slos", "containers"], "deeper": ["sql/migrations"] }, { "id": "cost", "title": "Infrastructure cost optimisation", "stage": "cloud", "focus": "Where the cloud bill goes, and the changes that cut it", "needs": ["autoscaling", "cdn", "object-storage"] }];

// src/js/gen/design.AI_PSTAGES.js
var AI_PSTAGES = [{ "id": "serving", "title": "Serving models", "blurb": "GPU fleets, batching, routing and admission control for model APIs." }, { "id": "retrieval", "title": "Retrieval and RAG", "blurb": "Chunking, embeddings, vector stores, hybrid search and reranking behind answers grounded in your own data." }, { "id": "traffic", "title": "Traffic control and cost", "blurb": "Small fast models, cancelled work, reused prompts and many fine-tunes on shared GPUs." }, { "id": "safe", "title": "Safe and measurable AI", "blurb": "Agents that act, checks around models, release gates, and the platforms behind real-time ML." }];

// src/js/gen/design.AI_STAGES.js
var AI_STAGES = [{ "id": "path", "title": "The AI request path", "blurb": "What happens between an app's prompt and the streamed answer, and how tokens become load, latency and cost." }, { "id": "gpu", "title": "Serving models on GPUs", "blurb": "What fits in GPU memory, how batching turns one expensive chip into hundreds of answers, and how fleets grow." }, { "id": "traffic", "title": "Traffic control for models", "blurb": "Which model answers, who gets in when the fleet is full, what happens when it fails, and many fine-tunes on one fleet." }, { "id": "retrieval", "title": "Retrieval at scale (RAG)", "blurb": "Turning documents into vectors, finding the right pieces fast, and answering from them with sources." }, { "id": "cost", "title": "Faster and cheaper", "blurb": "Answer repeated questions without the model, reuse what every prompt shares, move work to quiet hours, and price a request." }, { "id": "safe", "title": "Safe, reliable and measurable", "blurb": "Checks around the model, agents that call real tools, release gates, watching quality in production, and the platform behind ML models." }];

// src/js/12-design.js
var sd = { deck: "sd", seen: {}, quiz: {}, cat: store8.get("lr.sd.cat") === "problems" ? "problems" : "concepts", view: "list", id: null, sim: 0, k: 0, sec: 0, play: null, anim: null, sel: null, pending: 0, answers: {}, deepPick: {}, keepScroll: false, full: false, mode: "watch", run: "live" };
var SD_GRADE = { Weak: 0, Good: 1, Strong: 2 };
var SD_MOVED = {
  "local-delivery": "inventory-hold",
  "swipe-matching": "local-reviews",
  "code-judge": "online-exam",
  "live-comments": "chat",
  "activity-tracker": "warehouse-tracking",
  "online-auction": "inventory-hold",
  "ai-chat": "inference-router",
  "online-chess": "chat",
  "price-tracker": "notifications",
  "stock-trading": "fraud-check",
  "flash-sale": "inventory-hold",
  "post-search": "product-search",
  "news-aggregator": "news-feed"
};
for (const [old, now] of Object.entries(SD_MOVED)) if (SD_PROBLEMS[now] && !(old in SD_PROBLEMS)) Object.defineProperty(SD_PROBLEMS, old, { get: () => SD_PROBLEMS[now], enumerable: false });
var sdId = (id) => SD_MOVED[id] && SD_PROBLEMS[SD_MOVED[id]] ? SD_MOVED[id] : id;
(function sdMigrate() {
  try {
    const last = store8.get("lr.sd.last");
    if (last && sdId(last) !== last) store8.set("lr.sd.last", sdId(last));
    const L = JSON.parse(store8.get("lr.last") || "null");
    if (L && L.k === "sd" && sdId(L.id) !== L.id) {
      L.id = sdId(L.id);
      store8.set("lr.last", JSON.stringify(L));
    }
    const P = JSON.parse(store8.get("lr.plan") || "null");
    let ch = false;
    if (P && Array.isArray(P.tasks)) P.tasks.forEach((t) => {
      if (t && t.kind === "sd" && sdId(t.ref) !== t.ref) {
        t.ref = sdId(t.ref);
        ch = true;
      }
    });
    if (ch) store8.set("lr.plan", JSON.stringify(P));
  } catch (e) {
  }
})();
var SD_CSECTIONS = [["idea", "The idea"], ["how", "How it works"], ["choose", "Choices"], ["use", "In interviews"], ["check", "Check yourself"]];
var sdIsC = () => sd.cat === "concepts";
var sdSections = () => sdIsC() ? SD_CSECTIONS : SD_JOURNEY;
var SD_DECKS = {
  sd: { title: "System design", cc: SD_CONCEPT_CATALOG, st: SD_STAGES, pc: SD_CATALOG, ps: SD_PSTAGES },
  ai: { title: "AI system design", cc: AI_CONCEPT_CATALOG, st: AI_STAGES, pc: AI_CATALOG, ps: AI_PSTAGES }
};
var sdD = () => SD_DECKS[sd.deck] || SD_DECKS.sd;
function sdDeckOf(id) {
  const has = (k) => SD_DECKS[k].cc.some((c) => c.id === id) || SD_DECKS[k].pc.some((c) => c.id === id);
  return has(sd.deck) ? sd.deck : has("ai") ? "ai" : "sd";
}
function sdDeckTab() {
  if (mode3 !== "design") return;
  const tab = sd.deck === "ai" && document.querySelector('.modes .tab[data-mode="ai"]') ? "ai" : "design";
  document.querySelectorAll(".modes .tab").forEach((t) => {
    t.setAttribute("aria-selected", t.dataset.mode === tab);
    t.tabIndex = t.dataset.mode === tab ? 0 : -1;
  });
  document.body.dataset.area = sd.deck === "ai" ? "ai-sd" : "system-design";
}
var sdCatalog = () => sdIsC() ? sdD().cc : sdD().pc;
var sdStore = () => sdIsC() ? SD_CONCEPTS : SD_PROBLEMS;
var SD_W = 1e3;
var SD_H = 536;
var NW = 160;
var NH = 70;
var SD_DEPTH = 9;
var SD_SCALE = 1.25;
var SD_LBL = 52;
var SD_DATA = 64;
var SD_WORK = 60;
var SD_HALF = 53;
var SD_TOP = 48;
var SD_BOT = 62;
var SD_Y0 = 0;
var SD_VH = SD_H;
var SD_F = null;
function sdFloorOf(P) {
  if (P._floor) return P._floor;
  const ns = P.node || [];
  ns.forEach((n) => {
    n.fx = n.x;
    n.fy = n.y;
  });
  const F = s3Fit(ns.map((n) => ({ x: n.fx, y: n.fy, name: Math.min(176, String(n.label || "").length * 8.2), foot: n.optional ? 40 : 24 })), { x: 10, y: 0, w: SD_W - 20, h: ns.length > 6 ? 520 : 470 }, { max: ns.length > 6 ? 84 : 98 });
  ns.forEach((n) => {
    const p = F.at(n.fx, n.fy);
    n.x = Math.round(p.x);
    n.y = Math.round(p.y);
  });
  return P._floor = F;
}
function sdUseScale(P, tagw) {
  const F = SD_F = sdFloorOf(P), K = F.K;
  SD_SCALE = K / 46;
  SD_TAGW = tagw || 380;
  SD_LBL = Math.round(F.foot + 16);
  SD_DATA = SD_LBL + 12;
  SD_WORK = Math.round(F.top + 8);
  SD_HALF = Math.round(F.half);
  SD_TOP = Math.round(F.top);
  SD_BOT = SD_LBL + 10;
  const ns = P.node || [], ys = ns.map((n) => n.y);
  if (!ns.length) {
    SD_Y0 = 0;
    SD_VH = SD_H;
    return;
  }
  const note = {};
  (P.sim || []).forEach((S) => S.step.forEach((st2) => {
    if (st2.msg && (!st2.to || st2.to === st2.from)) note[st2.from] = Math.max(note[st2.from] || 0, sdTagBox(st2.msg, 0, 0).h);
  }));
  SD_Y0 = Math.min(...ns.map((n) => n.y - Math.max(SD_TOP, note[n.id] ? SD_WORK + note[n.id] - 13 : 0))) - 8;
  SD_VH = Math.max(...ns.map((n) => n.y + SD_LBL + (n.optional ? 26 : 12))) - SD_Y0;
  if (SD_VH < 480) {
    SD_Y0 -= 480 - SD_VH;
    SD_VH = 480;
  }
}
function sdDataTag(n, text, fresh) {
  const lines = String(text).split("\n").slice(0, 3), w = Math.min(600, Math.max(...lines.map((l) => l.length)) * 8.5 + 16), hgt = lines.length * 19 + 8, y = sdDataY(n, hgt);
  const x = Math.max(4, Math.min(SD_W - w - 4, n.x - w / 2)), cx = x + w / 2;
  return { box: { x, y, w, h: hgt }, svg: `<g class="sd-data${fresh ? " fresh" : ""}" data-of="${n.id}"><rect x="${x}" y="${y}" width="${w}" height="${hgt}" rx="6"/>${lines.map((l, i) => `<text x="${cx}" y="${y + 18 + i * 19}"${l ? ` textLength="${Math.min(w - 12, l.length * 8.4).toFixed(1)}" lengthAdjust="spacingAndGlyphs"` : ""}>${esc8(l)}</text>`).join("")}</g>` };
}
function sdDataY(n, hgt) {
  const y = n.y + SD_DATA;
  return y + hgt > SD_Y0 + SD_VH - 4 ? n.y - SD_TOP - hgt - 6 : y;
}
function sdViewBox() {
  return `0 ${SD_Y0} ${SD_W} ${SD_VH}`;
}
function sdMinH() {
  return `--sd-minh:${Math.round(SD_MIN * SD_VH)}px`;
}
var SD_MIN = 0.72;
var sdGear = (cx, cy, r1, r2, n) => {
  let d = "";
  for (let i = 0; i < n * 4; i++) {
    const a = i / (n * 4) * Math.PI * 2 - Math.PI / 2, r = i % 4 < 2 ? r2 : r1;
    d += (i ? "L" : "M") + (cx + r * Math.cos(a)).toFixed(1) + " " + (cy + r * Math.sin(a)).toFixed(1);
  }
  return d + "Z";
};
var SD_ART = {
  client: `<path class="s" d="M7 8h32v27H7z"/><path class="w" d="M10 11h26v21H10z"/><path class="t n" d="M13 14h9v6h-9z"/><path class="o" d="M25 15h8M25 19h6M13 24h20M13 28h14"/><path class="t" d="M3 36h40l6 8H9z"/><path class="s" d="M9 44h40v3H9z"/><path class="o" d="M12 39h26M14 41.5h26"/>
    <rect class="s" x="42" y="20" width="17" height="32" rx="3.5"/><rect class="f" x="40" y="19" width="17" height="32" rx="3.5"/><rect class="w" x="42.5" y="23" width="12" height="22" rx="1"/><path class="y" d="M44 26.5h9v5h-5.5l-3.5 3z"/><path class="o" d="M44.5 38h7M44.5 41h5"/><circle class="w n" cx="48.5" cy="48" r="1.3"/>`,
  gateway: `<path class="s" d="M50 26l7-4v30l-7 4z"/><path class="f" d="M7 26L28.5 11 50 26v30H7z"/><path class="t" d="M5 27L28.5 10 52 27 59 22 35.5 5z"/><path class="o hl" d="M10 34h7M40 34h7M10 41h7M40 41h7M10 48h7M40 48h7"/><path class="s" d="M19 56V42a9.5 9.5 0 0 1 19 0v14z"/><path class="o w2" d="M28.5 33v23"/><circle class="y n" cx="25" cy="46" r="1.5"/><circle class="y n" cx="32" cy="46" r="1.5"/><circle class="g" cx="51" cy="11" r="7.5"/><path class="o w2" d="M47.5 11l2.5 2.5 4.5-5"/>`,
  lb: `<path class="o k" d="M32 27V18M32 18L13 9M32 18L51 9M32 18V5"/><path class="k n" d="M9 7l6-1-2 5zM55 7l-6-1 2 5zM29 6l3-4 3 4z"/><path class="t" d="M6 38l26-13 26 13-26 13z"/><path class="f" d="M6 38l26 13v8L6 46z"/><path class="s" d="M32 51l26-13v8L32 59z"/><circle class="g" cx="12" cy="44" r="1.8"/><circle class="g" cx="18" cy="47" r="1.8"/><circle class="y" cx="24" cy="50" r="1.8"/><path class="o hl" d="M38 51l14-7"/>`,
  service: `<path class="t" d="M13 13l10-7h28l-10 7z"/><path class="s" d="M41 13l10-7v44l-10 7z"/><path class="f" d="M13 13h28v44H13z"/>
    <rect class="w" x="16" y="17" width="22" height="10" rx="1.5"/><rect class="w" x="16" y="30" width="22" height="10" rx="1.5"/><rect class="w" x="16" y="43" width="22" height="10" rx="1.5"/><circle class="g" cx="20" cy="22" r="2"/><circle class="g" cx="20" cy="35" r="2"/><circle class="y" cx="20" cy="48" r="2"/><path class="o" d="M25 22h10M25 35h10M25 48h10"/><path class="o hl" d="M44 16v34M47.5 13.5v34"/>`,
  cache: `<path class="o pin" d="M14 41l-5 2.5M20 44l-5 2.5M26 47l-5 2.5M38 47l5 2.5M44 44l5 2.5M50 41l5 2.5"/><path class="s" d="M8 38l24 12 24-12v5L32 55 8 43z"/><path class="f" d="M8 38l24-12 24 12-24 12z"/><path class="t" d="M17 38l15-7.5 15 7.5-15 7.5z"/><path class="y" d="M37 3L20 26h10l-5 17 19-25H33.5z"/>`,
  db: `<path class="f" d="M11 13v38c0 4 9.4 7 21 7s21-3 21-7V13"/><path class="s n" d="M42 18.6c6.700-1.300 11-3.400 11-5.600v38c0 2.200-4.300 4.300-11 5.600z"/><path class="o" d="M11 26c0 4 9.4 7 21 7s21-3 21-7M11 39c0 4 9.4 7 21 7s21-3 21-7"/><path class="o" d="M11 13v38c0 4 9.4 7 21 7s21-3 21-7V13"/><ellipse class="t" cx="32" cy="13" rx="21" ry="7"/><ellipse class="o hl2" cx="32" cy="13" rx="12" ry="3.5"/><path class="o hl" d="M16 18v29"/><circle class="g" cx="46" cy="37" r="1.8"/><circle class="g" cx="46" cy="50" r="1.8"/><circle class="y" cx="46" cy="24" r="1.8"/>`,
  queue: `<path class="o k" d="M14 9h34"/><path class="k n" d="M47 4l8 5-8 5z"/><rect class="f" x="5" y="25" width="16" height="12" rx="1.5"/><path class="o w2" d="M5.5 25.5l7.5 6 7.5-6"/><rect class="w" x="23.5" y="25" width="16" height="12" rx="1.5"/><path class="o" d="M24 25.5l7.5 6 7.5-6"/><rect class="w" x="42" y="25" width="16" height="12" rx="1.5"/><path class="o" d="M42.5 25.5l7.5 6 7.5-6"/>
    <path class="t" d="M2 44l6-6h56l-6 6z"/><path class="f" d="M2 44h56v8H2z"/><path class="s" d="M58 44l6-6v8l-6 6z"/><circle class="w n" cx="8" cy="48" r="2"/><circle class="w n" cx="20" cy="48" r="2"/><circle class="w n" cx="32" cy="48" r="2"/><circle class="w n" cx="44" cy="48" r="2"/><circle class="w n" cx="54" cy="48" r="2"/>`,
  stream: `<path class="o rs" d="M3 22c9-9 15 9 24 0s15-9 24 0 8 4 10 3"/><path class="o rf" d="M3 36c9-9 15 9 24 0s15-9 24 0 8 4 10 3"/><path class="o rs" d="M3 50c9-9 15 9 24 0s15-9 24 0 8 4 10 3"/><circle class="w" cx="15" cy="19" r="3.5"/><circle class="y" cx="39" cy="25" r="3.5"/><circle class="y" cx="15" cy="33" r="3.5"/><circle class="w" cx="39" cy="39" r="3.5"/><circle class="w" cx="27" cy="50" r="3.5"/><path class="k n" d="M57 30l6 6-6 6z"/>`,
  store: `<path class="s" d="M9 31l12-7h36l-12 7z"/><g transform="rotate(-12 22 20)"><rect class="w" x="13" y="5" width="18" height="26" rx="1.5"/><path class="o" d="M17 11h10M17 15.5h10M17 20h7"/></g><g transform="rotate(10 38 18)"><rect class="w" x="27" y="4" width="21" height="26" rx="1.5"/><path class="f n" d="M29.5 26l6-8 4.500 5 3-3 4 6z"/><circle class="y n" cx="42.5" cy="10" r="2.6"/></g>
    <path class="f" d="M9 31h36v26H9z"/><path class="s" d="M45 31l12-7v26l-12 7z"/><path class="t" d="M7 29h40v5H7z"/><path class="o w2" d="M21 43h12"/>`,
  cdn: `<ellipse class="o k dash" cx="30" cy="36" rx="28" ry="9" transform="rotate(-14 30 36)"/><circle class="f" cx="28" cy="34" r="20"/><path class="t n" d="M18 22c4-3 9-2 10 2s-3 5-7 6-6 6-9 4 0-9 6-12zM34 36c4-1 9 2 8 6s-6 7-9 4-3-9 1-10z"/><ellipse class="o hl" cx="28" cy="34" rx="8" ry="20"/><path class="o hl" d="M8 34h40"/><path class="o w2" d="M15 24a15 15 0 0 1 7-6"/>
    <path class="y" d="M51 3a7.5 7.5 0 0 0-7.5 7.5c0 5.500 7.500 13 7.500 13s7.5-7.5 7.5-13A7.5 7.5 0 0 0 51 3z"/><circle class="w" cx="51" cy="10.5" r="2.6"/>`,
  worker: `<circle class="s" cx="26" cy="40" r="18"/><g class="sd-spin"><path class="f" d="${sdGear(26, 36, 13.5, 18, 8)}"/><circle class="t" cx="26" cy="36" r="8"/><circle class="w" cx="26" cy="36" r="3.5"/></g><circle class="s" cx="48" cy="19" r="10"/><g class="sd-spin rev"><path class="y" d="${sdGear(48, 16, 7, 10, 6)}"/><circle class="w" cx="48" cy="16" r="3"/></g>`,
  search: `<rect class="s" x="9" y="9" width="28" height="38" rx="2" transform="rotate(-8 23 28)"/><rect class="w" x="12" y="6" width="28" height="38" rx="2"/><path class="o" d="M17 13h18M17 19h18M17 25h11M17 31h9"/><path class="o hdl" d="M47 47l11 11"/><circle class="lens" cx="38" cy="38" r="12"/><path class="o w2" d="M31 35a8 8 0 0 1 5-5"/>`,
  dns: `<path class="s" d="M44 12l9-6v44l-9 6z"/><path class="w" d="M12 12l9-6h32l-9 6z"/><path class="o" d="M16 9.5h30M19 7.5h30"/><path class="f" d="M12 12h32v44H12z"/><rect class="w" x="16" y="17" width="24" height="13" rx="2"/><path class="o" d="M19.5 21.5h14M19.5 25.5h9"/>
    <rect class="y" x="8" y="17" width="5" height="7" rx="1"/><rect class="g" x="8" y="27" width="5" height="7" rx="1"/><rect class="t" x="8" y="37" width="5" height="7" rx="1"/><path class="o w2" d="M18 43h12"/><path class="w n" d="M29 38.5l7 4.5-7 4.5z"/><circle class="y" cx="38.5" cy="43" r="3"/>`,
  ext: `<path class="s" d="M18 52a11 11 0 0 1-1.7-21.9A15 15 0 0 1 45.4 26a12.5 12.5 0 0 1 .6 26z"/><path class="t" d="M16 47a11 11 0 0 1-1.7-21.9A15 15 0 0 1 43.4 21a12.5 12.5 0 0 1 .6 26z"/><path class="o k" d="M24 40l12-12M27 28h9v9"/>`
};
function sdWrap(t, max = 12) {
  if (t.length <= max) return [t];
  const w = t.split(" ");
  let best = null;
  for (let i = 1; i < w.length; i++) {
    const a = w.slice(0, i).join(" "), b = w.slice(i).join(" "), m = Math.max(a.length, b.length);
    if (!best || m < best[2]) best = [a, b, m];
  }
  return best ? [best[0], best[1]] : [t];
}
var SD_ART_S = 66;
function sdRigTint(kind) {
  const r = SD_RIG[kind] || "app";
  return RIG_KINDS3[r].tint;
}
function sdGlyph(kind) {
  const r = SD_RIG[kind] || "app";
  if (r === "queue") return RIG_GLYPH.queue.replace('<g class="slots"></g>', '<g class="slots">' + Array.from({ length: 7 }, (_, i) => `<rect class="${i < 4 ? "k" : "sc"}" x="${-24 + i * 6.4}" y="-8" width="5" height="16" rx="1.2"/>`).join("") + "</g>");
  return RIG_GLYPH[r];
}
function sdIcon(kind) {
  return `<svg class="sd-art" viewBox="-34 -30 68 60" aria-hidden="true"><g class="rig-n" style="--k:${sdRigTint(kind)}">${sdGlyph(kind)}</g></svg>`;
}
function sdFace(n) {
  const kind = SD_RIG[n.kind] || "app", tint = RIG_KINDS3[kind].tint;
  return sdShape(n) + `<g class="rig-n sd-rg" transform="translate(${n.x},${n.y})" style="--k:${tint}"><g class="rig-g">${s3Image2(SD_F, s3Picture2(kind, tint, { yaw: SD_F.yaw }), "s3-pic")}</g></g><text class="sd-lbl" x="${n.x}" y="${n.y + SD_LBL}" text-anchor="middle"><tspan x="${n.x}">${esc8(n.label)}</tspan><title>${esc8(SD_KIND[n.kind] || n.kind)}</title></text>` + (n.optional ? `<text class="sd-opt" x="${n.x}" y="${n.y + SD_LBL + 17}" text-anchor="middle">optional</text>` : "");
}
function sdFit(root) {
  if (!root) return;
  const room = 176;
  root.querySelectorAll(".sd-node .sd-lbl tspan").forEach((el) => {
    try {
      if (el.getComputedTextLength() > room) {
        const t = el.parentNode;
        t.setAttribute("textLength", room);
        t.setAttribute("lengthAdjust", "spacingAndGlyphs");
      }
    } catch (e) {
    }
  });
}
var sdRx = (ms, fl) => ms.length ? new RegExp("(^|[^A-Za-z0-9])(" + ms.map((m) => m.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") + ")(?![A-Za-z0-9])", fl) : null;
SD_GLOSSARY.forEach((g) => {
  const ms = g.match || [g.term], up = ms.filter((m) => m === m.toUpperCase() && /[A-Z]/.test(m)), lo = ms.filter((m) => !up.includes(m));
  const a = sdRx(up, ""), b = sdRx(lo, "i");
  g.re = { test: (t) => !!(a && a.test(t) || b && b.test(t)) };
});
var sdResizeT = 0;
window.addEventListener("resize", () => {
  clearTimeout(sdResizeT);
  sdResizeT = setTimeout(() => {
    if (mode3 !== "design" || sd.view !== "prob") return;
    if (ar.on && $8("#ar-canvas")) return arDraw(ar.k ? arSeq(sdProb())[ar.k - 1] : null, false);
    if (!sd.pending) sdGo(sd.k, false);
  }, 150);
});
function sdFmt(s) {
  return esc8(s || "").replace(/`([^`]+)`/g, "<code>$1</code>").replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>");
}
function sdProb() {
  return sdStore()[sd.id];
}
function sdStop() {
  stStop();
  if (typeof evStop === "function") evStop();
  if (typeof opStop === "function") opStop();
  if (typeof plStop === "function") plStop();
  if (typeof lrMaybe("sdlabs").labStop === "function") lrMod("sdlabs").labStop();
  if (sd.play) {
    clearInterval(sd.play);
    sd.play = null;
  }
  if (sd.anim) {
    cancelAnimationFrame(sd.anim);
    sd.anim = null;
  }
  if (typeof arStop === "function") arStop();
}
function sdNeeds() {
  const r = sd.view === "prob" && sd.id && (SD_CONCEPTS[sd.id] || SD_PROBLEMS[sd.id]);
  return r && r._b && !lrHas(r._b) ? r._b : null;
}
function renderDesign() {
  const b = sdNeeds();
  if (b) return lrWith(b, () => {
    if (mode3 === "design") renderDesign();
  });
  const r = designDraw();
  lrEmit("render:design");
  return r;
}
function designDraw() {
  sdStop();
  if (sd.deck === "ai" && sd.view === "evo") sd.view = "list";
  sdDeckTab();
  const root = $8("#sd");
  if (sd.view === "prob" && sdStore()[sd.id]) return sdRenderProb();
  if (sd.view === "evo") return evOpen();
  sd.view = "list";
  root.className = "sd view-list" + (sd.deck === "ai" ? " sd-deck-ai" : "");
  const D = sdD(), ai = sd.deck === "ai";
  const arrow = '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>', way = (id, t, s) => `<button type="button" class="pset-algo" id="${id}"><span><b>${t}</b><span>${s}</span></span>${arrow}</button>`;
  const ways = ai ? way("sd-tosd", "New to servers and databases?", "Take System Design first: the load balancers, caches and queues every AI system is built on") : way("sd-drills", "Quick check: Architecture challenge", "Choose designs, estimate capacity, find the bottleneck. About 10 minutes") + (AI_CONCEPT_CATALOG.length ? way("sd-toai", "After this: AI System Design", "The same ideas for AI products: model calls, GPU servers, batching and cost") : "");
  root.innerHTML = `<div class="pset-in"><div class="pset-top"><div><h1>${esc8(D.title.charAt(0).toUpperCase() + D.title.slice(1))}</h1>
    <p class="pset-sub">${ai ? "How AI products run at scale. Follow the steps in order, or jump to the one you need." : "From what a server is to a design you can defend in an interview. Follow the steps in order, or jump to the one you need."}</p></div></div>` + sdNextCard() + (sdIsC() ? sdConceptList() : sdProblemList()) + `<div class="pset-ways">${ways}</div></div>`;
  root.querySelectorAll("[data-cat]").forEach((b) => b.onclick = () => {
    sd.cat = b.dataset.cat;
    store8.set("lr.sd.cat", sd.cat);
    renderDesign();
  });
  root.querySelectorAll("[data-sd]").forEach((b) => b.onclick = () => sdOpen(b.dataset.sd));
  root.querySelectorAll(".sd-st").forEach((d) => d.ontoggle = () => {
    sdOpenSt[d.dataset.st] = d.open;
  });
  if ($8("#sd-drills")) $8("#sd-drills").onclick = () => drStart("arch");
  if ($8("#sd-toai")) $8("#sd-toai").onclick = () => {
    sd.deck = "ai";
    sd.cat = "concepts";
    renderDesign();
    window.scrollTo(0, 0);
  };
  if ($8("#sd-tosd")) $8("#sd-tosd").onclick = () => {
    sd.deck = "sd";
    sd.cat = "concepts";
    renderDesign();
    window.scrollTo(0, 0);
  };
}
var sdP = (id) => {
  try {
    const p = JSON.parse(store8.get("lr.sd.p." + id) || "null");
    return p && Array.isArray(p.c) ? p : { c: [], n: 0 };
  } catch (e) {
    return { c: [], n: 0 };
  }
};
var sdDone = (id) => {
  const p = sdP(id);
  return p.n > 0 && p.c.length >= p.n;
};
function sdWatched(id, k, n) {
  const p = sdP(id);
  if (p.c.includes(k) && p.n === n) return;
  store8.set("lr.sd.p." + id, JSON.stringify({ c: [...new Set(p.c.concat(k))].filter((x) => x < n), n, at: Date.now() }));
}
function sdUpNext() {
  const L = sdCatalog().filter((c2) => sdStore()[c2.id]), last = L.find((c2) => c2.id === store8.get("lr.sd.last")), begun = L.some((c2) => sdP(c2.id).c.length) || !!last;
  const c = last && !sdDone(last.id) ? last : (last ? L.slice(L.indexOf(last) + 1).concat(L.slice(0, L.indexOf(last))) : L).find((x) => !sdDone(x.id));
  return c ? { c, i: L.indexOf(c), begun } : null;
}
function sdNextCard() {
  const N = sdUpNext(), isC = sdIsC();
  if (!N) return "";
  const c = N.c, C = sdStore()[c.id], p = sdP(c.id), D = sdD(), st2 = (isC ? D.st : D.ps).find((s) => s.id === c.stage), kind = isC ? C.icon || (C.node && C.node[1] ? C.node[1].kind : "service") : "service";
  return `<button type="button" class="sd-now" data-sd="${c.id}"><span class="sd-now-i" aria-hidden="true">${sdIcon(kind)}</span><span class="sd-now-t"><span class="sd-now-k">${N.begun ? p.c.length ? `Carry on: ${p.c.length} of ${p.n} watched` : "Up next" : "Start here"}</span><b>${esc8(c.title)}</b><span class="sd-now-s">${esc8(c.focus)}${st2 ? ` · ${esc8(st2.title)}` : ""}</span></span><span class="sd-now-go">${N.begun ? "Continue" : "Start"}<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span></button>`;
}
var sdOpenSt = {};
function sdStageList(stages, L, row, word) {
  const N = sdUpNext(), now = N ? N.c.stage : null, one = L.length === 1;
  return `<div class="sd-stages">` + stages.map((st2, si) => {
    const cs = L.filter((c) => c.stage === st2.id);
    if (!cs.length) return "";
    const d = cs.filter((c) => sdDone(c.id)).length, key = sd.deck + sd.cat + st2.id, open = key in sdOpenSt ? sdOpenSt[key] : now === st2.id || one;
    return `<details class="sd-st${d === cs.length ? " full" : ""}${now === st2.id ? " now" : ""}" data-st="${esc8(key)}"${open ? " open" : ""}><summary class="sd-stage-h"><span class="sd-stage-n">${d === cs.length ? '<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>' : si + 1}</span><span class="sd-st-t"><h2>${esc8(st2.title)}</h2><span class="sd-st-b">${esc8(st2.blurb)}</span></span><span class="sd-st-c tnum">${d ? `${d} of ${cs.length} done` : `${cs.length} ${cs.length === 1 ? word : word + "s"}`}</span><svg class="ico sd-st-v" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></summary><div class="pset-topic"><ul class="pset-rows">${cs.map((c) => row(c, N && N.c === c)).join("")}</ul></div></details>`;
  }).join("") + `</div>`;
}
var sdRowEnd = (id, fresh, next) => {
  const p = sdP(id);
  return sdDone(id) ? `<span class="lvl sd-r-done"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>Done</span>` : p.c.length ? `<span class="lvl">${p.c.length} of ${p.n}</span>` : next ? `<span class="lvl sd-r-next">Next</span>` : fresh;
};
function sdProblemList() {
  const D = sdD(), L = D.pc.filter((c) => SD_PROBLEMS[c.id]);
  return sdStageList(D.ps, L, (c, next) => `<li><button class="pset-row sd-row${next ? " sd-next" : ""}" data-sd="${c.id}"><span class="sd-i" aria-hidden="true">${D.pc.indexOf(c) + 1}</span><span class="pt">${esc8(c.title)}</span><span class="ps">${esc8(c.focus)}</span>${sdRowEnd(c.id, `<span class="lvl lvl-${esc8(c.level.toLowerCase())}">${esc8(c.level)}</span>`, false)}</button></li>`, "problem") + `<p class="sd-tm">Problems are named for what they do, not after any company's product. Where a company or product is mentioned in a lesson, its name and trademarks belong to its owner; Learners Room is an independent educational platform and is not affiliated with, sponsored by or endorsed by these companies.</p>`;
}
function sdConceptList() {
  const D = sdD(), L = D.cc.filter((c) => SD_CONCEPTS[c.id]);
  return sdStageList(D.st, L, (c, next) => {
    const C = SD_CONCEPTS[c.id], kind = C.icon || (C.node && C.node[1] ? C.node[1].kind : "service");
    return `<li><button class="pset-row sd-row sd-crow${next ? " sd-next" : ""}" data-sd="${c.id}"><span class="sd-i" aria-hidden="true">${D.cc.indexOf(c) + 1}</span><span class="sd-cico k-${esc8(kind)}" aria-hidden="true">${sdIcon(kind)}</span><span class="pt">${esc8(c.title)}</span><span class="ps">${esc8(c.focus)}</span>${sdRowEnd(c.id, `<span class="lvl">${C.chapters < 2 ? "Live" : C.chapters + " chapters"}</span>`, next)}</button></li>`;
  }, "concept");
}
function sdOpen(id, sim = 0, cat) {
  const r = sdOpenNow(id, sim, cat);
  lrEmit("sd:open", id);
  return r;
}
function sdOpenNow(id, sim = 0, cat) {
  id = sdId(id);
  sd.deck = sdDeckOf(id);
  sd.cat = cat || (SD_PROBLEMS[id] ? "problems" : SD_CONCEPTS[id] ? "concepts" : sd.cat);
  store8.set("lr.sd.cat", sd.cat);
  sd.view = "prob";
  sd.id = id;
  sd.sim = sim;
  arReset();
  sdTopics(false);
  sd.mode = "watch";
  sd.k = 0;
  sd.guide = 0;
  sd.sec = 0;
  sd.sel = null;
  sd.pending = 0;
  sd.answers = {};
  store8.set("lr.sd.last", id);
  lrMark("sd", id);
  if (mode3 !== "design") {
    sdNextDeck(sd.deck);
    setMode3("design");
  } else renderDesign();
  const s = $8("#sd");
  if (s) s.scrollTop = 0;
}
function sdRenderProb() {
  const P = sdProb(), root = $8("#sd"), live = (P.sim.find((s) => s.live) || {}).live, hasOp = !!live || typeof OPS !== "undefined" && (!!OPS[sd.id] || OP_LABS.has(sd.id));
  if (sd.mode === "op" && !hasOp) sd.mode = "watch";
  root.className = "sd view-prob" + (sd.mode === "op" ? " sd-opmode" : "");
  const isC = sdIsC(), ready = sdCatalog().filter((c) => sdStore()[c.id]);
  const ri = ready.findIndex((c) => c.id === sd.id), num = sdCatalog().findIndex((c) => c.id === sd.id) + 1;
  const stage = isC ? sdD().st.find((s) => s.id === P.stage) : null;
  const chips = isC ? `<ol class="sd-chapters" role="tablist" aria-label="Chapters"${P.sim.length < 2 ? " hidden" : ""}>${P.sim.map((s, j) => `<li><button role="tab" class="${sdP(sd.id).c.includes(j) ? "done" : ""}" data-scen="${j}" aria-pressed="${j === sd.sim}" aria-selected="${j === sd.sim}"><span class="sd-ch-n">${j + 1}</span><span class="sd-ch-t">${esc8(s.title)}</span></button></li>`).join("")}</ol>` : `<div class="sd-scen" role="tablist" aria-label="Scenario">${P.sim.map((s, j) => `<button role="tab" class="chip${s.live ? " sd-live-chip" : ""}" data-scen="${j}" aria-pressed="${j === sd.sim && !ar.on}" aria-selected="${j === sd.sim && !ar.on}">${s.live ? "The live story" : esc8(s.title)}</button>`).join("")}<button role="tab" class="chip sd-arch-chip" id="sd-arch-chip" aria-pressed="${ar.on}" aria-selected="${ar.on}" title="The final step: the whole design and how every request flows through it"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="8.5" y="14" width="7" height="7" rx="1.5"/><path d="M6.5 10v2h11v-2M12 12v2"/></svg>Overall architecture &amp; flow</button></div>`;
  const crumb = (sd.deck === "ai" ? "AI · " : "") + (isC ? `Concept ${num} of ${sdD().cc.length} · ${esc8(stage ? stage.title : "")}` : `Design problem ${num} of ${sdD().pc.length}`);
  const facts = isC ? `<span>${P.sim.length < 2 ? `A running model in ${P.sim[0].step.length} steps` : P.sim.length + " chapters"}</span>` : `<span class="sd-lv sd-lv-${esc8((P.level || "").toLowerCase())}">${esc8(P.level)}</span><span>${esc8(P.focus)}</span>`;
  root.innerHTML = `
  <div class="lr-subbar sd-sub">
    <button type="button" class="lr-back" id="sd-back"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg><span class="sd-wide">All ${isC ? "concepts" : "problems"}</span></button>
    <button type="button" class="sd-topics-b" id="sd-topics" aria-expanded="false" aria-controls="sd-drawer" title="Switch topic (T)"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h10"/></svg>Topics</button>
    <span class="lr-crumb">${crumb}</span>
    <span class="spacer"></span>
    <div class="ws-tools sd-tools">
      ${isC ? "" : chTopBtn("problem", sd.id)}
      <button type="button" class="ghost ws-btn" id="sd-panel-t" aria-pressed="${sdUI.panel}" aria-controls="sd-walkpanel" title="Show or hide the ${isC ? "lesson" : "ten steps"} beside the simulation (W)"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M14 4v16"/></svg><span>${isC ? "Lesson" : "Ten steps"}</span></button>
      <button type="button" class="ghost ws-btn" id="sd-focus-t" aria-pressed="${sdUI.focus}" title="Focus: hide everything but this topic (F)"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg><span>${sdUI.focus ? "Exit focus" : "Focus"}</span></button>
    </div>
  </div>
  ${sdDrawerHtml(ri, ready, isC)}
  <section class="sd-sim" aria-label="Simulation">
    <div class="sd-head"><h1 class="desc-title">${esc8(P.title)}</h1><p class="sd-meta">${facts}</p><p class="sd-sum">${sdFmt(P.summary)}</p></div>
    ${P.play || P.lab || hasOp ? `<div class="sd-mode" role="tablist" aria-label="Mode"><button role="tab" data-mode="watch" aria-selected="${sd.mode === "watch"}"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5v14l11-7z"/></svg>${live ? "Watch It" : "Watch it step by step"}</button>${hasOp ? `<button role="tab" data-mode="op" aria-selected="${sd.mode === "op"}"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h4l3-8 4 16 3-8h4"/></svg>${live ? "Operate It" : "Operate it"}</button>` : ""}${live ? "" : `<button role="tab" data-mode="play" aria-selected="${sd.mode === "play"}"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/></svg>Run it yourself</button>`}</div>` : ""}
    ${live && (OPS[sd.id] || OP_LABS.has(sd.id)) ? `<div class="seg-tabs sd-run" role="tablist" aria-label="Operate It" ${sd.mode === "op" ? "" : "hidden"}><button role="tab" data-guide="0" aria-selected="${!sd.guide}">The live system</button><button role="tab" data-guide="1" aria-selected="${sd.guide === 1}">${sd.id === "latency" ? "Estimate its size" : "Guided practice"}</button>${!isC && P.play ? `<button role="tab" data-guide="2" aria-selected="${sd.guide === 2}">Every part, free to change</button>` : ""}</div>` : ""}
    ${P.play && P.lab ? `<div class="seg-tabs sd-run" role="tablist" aria-label="Run it yourself" ${sd.mode === "play" ? "" : "hidden"}><button role="tab" data-run="live" aria-selected="${sd.run !== "lab"}"><span class="sd-live-dot" aria-hidden="true"></span>Live traffic</button><button role="tab" data-run="lab" aria-selected="${sd.run === "lab"}">Experiment</button></div>` : ""}
    <div id="sd-playground" class="sd-playground" ${sd.mode === "play" && (P.play || P.lab) || sd.mode === "op" ? "" : "hidden"}></div>
    <div class="sd-watch-wrap" ${sd.mode === "play" && (P.play || P.lab) || sd.mode === "op" ? "hidden" : ""}>
    ${chips}
    <div id="sd-watchbody" class="sd-watchbody">
    <div class="lr-stagecard sd-stagecard">
      <div class="sd-canvas" id="sd-canvas"></div>
      <div class="sd-ctl" id="sd-ctl"></div>
    </div>
    <div class="sd-cap" id="sd-cap" aria-live="polite"></div>
    <ol class="sd-steps" id="sd-steps"></ol>
    </div>
    ${isC ? "" : '<div id="sd-arch" class="sd-arch" hidden></div>'}
    </div>
  </section>
  <section class="panel sd-walk${isC ? " sd-learn" : ""}" id="sd-walkpanel" aria-label="${isC ? "Lesson" : "Ten steps"}">
    <div class="desc-tabs${isC ? "" : " sd-journey"}" role="tablist" aria-label="${isC ? "Lesson" : "Ten steps"}">${sdSections().map(([k, t, long], j) => `<button role="tab" data-sec="${j}" aria-selected="${j === sd.sec}"${long ? ` title="${j + 1}. ${esc8(long)}"` : ""}>${isC ? "" : `<span class="sd-jn">${j + 1}</span>`}${esc8(t)}</button>`).join("")}</div>
    <div class="desc-body sd-body" id="sd-body"></div>
  </section>`;
  $8("#sd-back").onclick = () => {
    sd.view = "list";
    renderDesign();
  };
  chCtaBind(root.querySelector(".sd-tools"));
  $8("#sd-prev").onclick = () => ri > 0 && sdOpen(ready[ri - 1].id);
  $8("#sd-next").onclick = () => ri < ready.length - 1 && sdOpen(ready[ri + 1].id);
  sdWireFocus();
  root.querySelectorAll("[data-scen]").forEach((b) => b.onclick = () => sdScenario(+b.dataset.scen, true));
  if ($8("#sd-arch-chip")) $8("#sd-arch-chip").onclick = arOpen;
  root.querySelectorAll("[data-sec]").forEach((b) => b.onclick = () => {
    sd.sec = +b.dataset.sec;
    sdRenderWalk();
  });
  sd.bar = lrSteps2($8("#sd-ctl"), {
    id: "sd",
    next() {
      sdPause();
      sdGo(sd.k + 1, true);
    },
    back() {
      sdPause();
      if (sd.pending) {
        sd.pending = 0;
        return sdGo(sd.k, false);
      }
      sdGo(sd.k - 1, false);
    },
    restart: sdRestart,
    play() {
      sd.play ? sdPause() : sdPlay();
    },
    jump(k) {
      sdPause();
      sdGo(k, k === sd.k + 1);
    },
    name(k) {
      const st2 = sdProb().sim[sd.sim].step[k - 1];
      return st2 ? String(st2.msg || sdLabel(st2.from)).replace(/<[^>]+>|`/g, "") : "";
    }
  });
  root.querySelectorAll("[data-mode]").forEach((b) => b.onclick = () => {
    sd.mode = b.dataset.mode;
    sdStop();
    sdRenderProb();
  });
  sdGo(sd.k, false);
  if (sd.mode === "op" && live && !sd.guide) stOperate(live);
  else if (sd.mode === "op" && live && sd.guide === 2) plStart();
  else if (sd.mode === "op") {
    if (OPS[sd.id]) opStart(sd.id);
    else opLabStart(sd.id);
  } else if (sd.mode === "play") {
    if (P.lab && (!P.play || sd.run === "lab")) labStart(P.lab);
    else if (P.play) plStart();
  }
  root.querySelectorAll("[data-guide]").forEach((b) => b.onclick = () => {
    sd.guide = +b.dataset.guide;
    sdStop();
    sdRenderProb();
  });
  root.querySelectorAll("[data-run]").forEach((b) => b.onclick = () => {
    sd.run = b.dataset.run;
    sdStop();
    sdRenderProb();
  });
  sdRenderWalk();
  if (ar.on) arShow();
}
function sdScenario(j, play) {
  sdStop();
  sd.sim = j;
  sd.k = 0;
  sd.pending = 0;
  if (ar.on) {
    ar.on = false;
    arShow();
  }
  document.querySelectorAll("#sd [data-scen]").forEach((b) => {
    const on = +b.dataset.scen === j;
    b.setAttribute("aria-pressed", on);
    b.setAttribute("aria-selected", on);
  });
  sdGo(0, false);
  sdSyncPlay();
  if (play) sdPlay();
}
function sdPlay() {
  const S = sdProb().sim[sd.sim];
  if (sd.k >= S.step.length) sdGo(0, false);
  sdGo(sd.k + 1, true);
  sd.play = setInterval(() => {
    if (sd.k >= S.step.length || sd.pending) return sdPause();
    sdGo(sd.k + 1, true);
  }, S.live ? 9e3 : RM6 ? 3200 : 3600);
  sdSyncPlay();
}
function sdPause() {
  if (sd.play) {
    clearInterval(sd.play);
    sd.play = null;
  }
  sdSyncPlay();
}
function sdSyncPlay() {
  sdBar();
}
function sdState(S, k) {
  const P = sdProb();
  const shown = new Set(sd.full ? P.node.map((n) => n.id) : S.start || (S.step.length ? [S.step[0].from] : []));
  const stats = Object.assign({}, S.stats || {}), used = /* @__PURE__ */ new Map(), data = Object.assign({}, S.data || {}), down = new Set(S.down || []), cut = new Set((S.cut || []).map(([a, b]) => sdKey(a, b)));
  for (let i = 0; i < k; i++) {
    const st2 = S.step[i];
    (st2.down || []).forEach((id) => {
      down.add(id);
      shown.add(id);
    });
    (st2.up || []).forEach((id) => down.delete(id));
    (st2.cut || []).forEach(([a, b]) => {
      cut.add(sdKey(a, b));
      shown.add(a);
      shown.add(b);
    });
    (st2.heal || []).forEach(([a, b]) => cut.delete(sdKey(a, b)));
    [st2.from, st2.to, st2.who, ...st2.add || [], ...Object.keys(st2.data || {})].filter(Boolean).forEach((a) => shown.add(a));
    if (st2.to && st2.from !== st2.to) used.set(sdKey(st2.from, st2.to), st2);
    Object.entries(st2.data || {}).forEach(([id, v]) => {
      if (v === "") delete data[id];
      else data[id] = v;
    });
    Object.assign(stats, st2.stats || {});
  }
  const end = k > 0 && k === S.step.length;
  if (end) P.node.forEach((n) => shown.add(n.id));
  return { shown, used, data, end, down, cut, stats };
}
var sdKey = (a, b) => a < b ? a + "|" + b : b + "|" + a;
function sdTime(st2) {
  if (st2.wait) return { wait: st2.wait };
  if (st2.ms !== void 0) return { ms: st2.ms, why: st2.took || "" };
  const N = Object.fromEntries(sdProb().node.map((n) => [n.id, n])), a = (N[st2.from] || {}).kind, b = st2.to ? (N[st2.to] || {}).kind : a;
  if (!st2.to || st2.from === st2.to) return a === "client" ? { ms: 1, why: "work on the device" } : { ms: 1, why: "a little work on the same machine" };
  if (a === "client" && b === "cdn" || a === "cdn" && b === "client") return { ms: 15, why: "a short trip to a nearby CDN server" };
  if (a === "client" || b === "client") return { ms: 40, why: "one trip over the internet" };
  if (b === "ext") return { ms: 120, why: "a call to an outside service over the internet" };
  if (a === "ext") return { ms: 40, why: "a message arriving from outside, over the internet" };
  const T = {
    cache: [1, "an in-memory lookup or write (like Redis)"],
    db: [5, "an indexed database read or write"],
    queue: [3, "adding a message to a queue"],
    stream: [3, "appending an event to a stream"],
    store: [30, "reading or writing object storage"],
    search: [20, "a search index query"],
    cdn: [30, "the CDN fetching a copy from our servers"]
  };
  if (T[b]) return { ms: T[b][0], why: T[b][1] };
  return { ms: 1, why: "a hop between servers in the same data centre" };
}
function sdMsFmt(ms) {
  return ms >= 1e3 ? Math.round(ms / 100) / 10 + " s" : ms + " ms";
}
function sdTotal(S, k) {
  let t = 0;
  for (let i = 0; i < k; i++) {
    const x = sdTime(S.step[i]);
    if (!x.wait) t += x.ms;
  }
  return t;
}
function sdToolsFor(id) {
  const n = sdProb().node.find((n2) => n2.id === id);
  return n && n.tools ? n.tools : "";
}
function sdLiveLayout(on) {
  const cap = $8("#sd-cap"), walk = $8("#sd-walkpanel"), body = $8("#sd-watchbody"), side = on && innerWidth > 980 && !sdUI.focus && sdUI.panel;
  if (!cap || !walk || !body) return;
  $8("#sd").classList.toggle("sd-live", on);
  if (side && cap.parentElement !== walk) walk.prepend(cap);
  else if (!side && cap.parentElement !== body) $8("#sd-steps").before(cap);
}
var sdAkey = (k) => sd.id + "|" + sd.sim + "|" + k;
function sdGo(k, animate) {
  const P = sdProb(), S = P.sim[sd.sim], n = S.step.length;
  k = Math.max(0, Math.min(n, k));
  if (sd.anim) {
    cancelAnimationFrame(sd.anim);
    sd.anim = null;
  }
  const nx = S.step[k - 1];
  if (k === sd.k + 1 && nx && nx.ask && !(sdAkey(k) in sd.answers)) {
    sd.pending = k;
    sdPause();
    return sdAsk(S, nx);
  }
  sd.pending = 0;
  if (!S.live) sdFitBoard(S);
  sd.k = k;
  const st2 = sd.k ? S.step[sd.k - 1] : null;
  if (S.live) stShow(S, sd.k, animate && !RM6);
  else sdDraw(S, st2, animate && !RM6);
  const cap = $8("#sd-cap");
  if (innerWidth <= 640) cap.tabIndex = 0;
  else cap.removeAttribute("tabindex");
  if (S.live) {
    sdLiveLayout(true);
    cap.innerHTML = stWords(S, sd.k);
    cap.scrollTop = 0;
  } else if (st2) {
    const words = sdWords(S, sd.k);
    cap.innerHTML = `<div class="sd-count">Step <b>${sd.k}</b> of ${n}${st2.to && st2.from !== st2.to ? ` · <span class="sd-hop">${esc8(sdLabel(st2.from))} → ${esc8(sdLabel(st2.to))}</span>` : ` · <span class="sd-hop">${esc8(sdLabel(st2.from))}</span>`}</div>` + (sdStepView() && st2.ask && sdAkey(sd.k) in sd.answers ? sdAskResult(st2, sd.answers[sdAkey(sd.k)]) : "") + (st2.talk ? `<p class="sd-talk${sdBubbled() ? " sr-only" : ""}"><b>${esc8(sdLabel(st2.who || st2.from))}:</b> ${sdFmt(st2.talk)}</p>` : "") + sdHeldLine(st2) + `<p>${sdFmt(st2.say)}</p>${st2.code ? `<pre class="sd-code">${esc8(st2.code)}</pre>` : ""}` + (!sdStepView() && st2.ask && sdAkey(sd.k) in sd.answers ? sdAskResult(st2, sd.answers[sdAkey(sd.k)]) : "") + sdFacts(S, st2) + (words.length ? `<details class="sd-words"${sd.words ? " open" : ""}><summary class="sd-words-h">Words to know: ${words.map(([t]) => esc8(t)).join(", ")}</summary><dl>${words.map(([t, d]) => `<div><dt>${esc8(t)}</dt><dd>${sdFmt(d)}</dd></div>`).join("")}</dl></details>` : "");
  } else {
    cap.innerHTML = `<div class="sd-count">${esc8(S.title)} · ${n} steps${sdAsks(S) ? ` · ${sdAsks(S)} guesses along the way` : ""}</div><p>${sdFmt(S.intro || "Press Start to send the first request.")}</p>` + (P.analogy && sd.sim === 0 ? `<div class="sd-analogy"><b>In everyday terms</b><p>${sdFmt(P.analogy)}</p></div>` : "");
  }
  sdStatsPlace();
  const wd = cap.querySelector("details.sd-words");
  if (wd) wd.ontoggle = () => {
    sd.words = wd.open;
  };
  if (sd.k === n && n) {
    const asks = S.step.map((s, i) => s.ask ? sd.answers[sdAkey(i + 1)] : void 0).filter((v) => v !== void 0);
    const right = S.step.filter((s, i) => s.ask && sd.answers[sdAkey(i + 1)] === s.ask.answer).length;
    sdWatched(sd.id, sd.sim, P.sim.length);
    const chip = document.querySelector(`#sd .sd-chapters [data-scen="${sd.sim}"]`);
    if (chip) chip.classList.add("done");
    if (S.live) cap.innerHTML += `<div class="sd-done"><p>${sdFmt(S.outro)}</p></div>${sdNextUp()}`;
    else cap.innerHTML += (sdIsC() ? `<p class="sd-whole-note">The diagram now shows <b>every part of this concept</b>: the lit links are the path you just followed, the faint ones are used by the other chapters.</p>` : `<p class="sd-whole-note">The diagram now shows the <b>whole architecture</b>: the lit links are the path you just followed, the faint ones are used by the other scenarios.</p>`) + `<div class="sd-done"><p>${sdFmt(S.outro || "That is the whole path. Try another scenario above, or open the walkthrough on the right.")}</p>${asks.length ? `<p class="sd-score">You guessed <b>${right} of ${asks.length}</b> right${right === asks.length ? ". Nicely done." : ". Press Restart to try the questions again."}</p>` : ""}</div>` + sdNextUp() + sdBudget(S);
    const nc = $8("#sd-nextc");
    if (nc) nc.onclick = () => sdOpen(nc.dataset.go);
    const nr = cap.querySelector("[data-nextch]");
    if (nr) nr.onclick = () => sdScenario(+nr.dataset.nextch);
    chCtaBind(cap);
    const nx2 = $8("#sd-nextup");
    if (nx2) nx2.onclick = () => {
      const t = nx2.dataset;
      if (t.modeGo) document.querySelector(`#sd .sd-mode [data-mode="${t.modeGo}"]`).click();
      else if (t.arch) arOpen();
      else if (t.ch) sdScenario(+t.ch);
      else if (t.go) sdOpen(t.go);
      else {
        sd.sec = 0;
        sdRenderWalk();
        if (innerWidth <= 980) $8(".sd-walk").scrollIntoView({ behavior: RM6 ? "auto" : "smooth" });
      }
    };
  }
  if (!S.live) sdLiveLayout(false);
  sdBar();
  $8("#sd-steps").innerHTML = S.step.map((s, i) => `<li class="${i < sd.k - 1 ? "done" : i === sd.k - 1 ? "on" : ""}"><button type="button" data-k="${i + 1}"><span class="sd-n">${i + 1}</span><span>${sdFmt(s.msg || sdLabel(s.from))}</span>${s.ask ? '<span class="sd-q" title="A question to guess">?</span>' : ""}</button></li>`).join("");
  $8("#sd-steps").querySelectorAll("[data-k]").forEach((b) => b.onclick = () => {
    sdPause();
    sdGo(+b.dataset.k, +b.dataset.k === sd.k + 1);
  });
  sdReveal();
}
function sdNextUp() {
  const P = sdProb();
  if (!sdIsC() && P.sim[sd.sim].live) return `<div class="sd-nextrow"><button type="button" class="btn primary sd-nextup" id="sd-nextup" data-mode-go="op">Now operate it yourself →</button><button type="button" class="btn" data-nextch="${sd.sim + 1}">Follow one request: ${esc8(P.sim[sd.sim + 1].title)} →</button></div>`;
  if (!sdIsC()) return sd.sim < P.sim.length - 1 ? `<button type="button" class="btn sd-nextup" id="sd-nextup" data-ch="${sd.sim + 1}">Next scenario: ${esc8(P.sim[sd.sim + 1].title)} →</button>` : `<button type="button" class="btn primary sd-nextup" id="sd-nextup" data-arch="1">Final step: Overall architecture &amp; flow →</button>`;
  if (sd.sim < P.sim.length - 1) return `<button type="button" class="btn primary sd-nextup" id="sd-nextup" data-ch="${sd.sim + 1}">Next chapter: ${esc8(P.sim[sd.sim + 1].title)} →</button>`;
  const ready = sdD().cc.filter((c) => SD_CONCEPTS[c.id]), nx = ready[ready.findIndex((c) => c.id === sd.id) + 1], op2 = document.querySelector('#sd .sd-mode [data-mode="op"]'), run = document.querySelector('#sd .sd-mode [data-mode="play"]'), on = op2 || run;
  return `<div class="sd-nextrow">${on ? `<button type="button" class="btn primary sd-nextup" id="sd-nextup" data-mode-go="${op2 ? "op" : "play"}">${op2 ? "Now operate it yourself" : "Now run it yourself"} →</button>` : `<button type="button" class="btn sd-nextup" id="sd-nextup" data-lesson="1">Read the lesson</button>`}` + (nx ? `<button type="button" class="btn${on ? "" : " primary"}" id="sd-nextc" data-go="${nx.id}">Next concept: ${esc8(nx.title)} →</button>` : `<button type="button" class="btn${on ? "" : " primary"}" data-abgo="${sd.deck === "ai" ? "#/ai-system-design/problems" : "#/system-design/evolution"}">Next step: ${sd.deck === "ai" ? "Design AI products" : "Grow one system"} →</button>`) + `</div>${chLessonCta("concept", sd.id)}`;
}
function sdFacts(S, st2) {
  const t = sdTime(st2), tot = sdTotal(S, sd.k), box = st2.to && st2.from !== st2.to ? st2.to : st2.from, tools = sdToolsFor(box);
  const time = t.wait ? `<div class="sd-fact"><span class="sd-fact-h">Time</span><span><b>waits ${esc8(t.wait)}</b>, not counted in the total</span><span class="sd-tot">Total so far <b>${sdMsFmt(tot)}</b></span></div>` : `<div class="sd-fact"><span class="sd-fact-h">Time</span><span><b>about ${sdMsFmt(t.ms)}</b>${t.why ? `: ${esc8(t.why)}` : ""}</span><span class="sd-tot">Total so far <b>${sdMsFmt(tot)}</b></span></div>`;
  const real = tools ? `<div class="sd-fact"><span class="sd-fact-h">Real tools</span><span><b>${esc8(sdLabel(box))}</b>: ${esc8(tools)}</span></div>` : "";
  return `<div class="sd-facts">${time}${real}</div>`;
}
function sdBudget(S) {
  const rows = S.step.map((st2, i) => {
    const t = sdTime(st2);
    return `<tr><td>${i + 1}</td><td>${esc8(sdLabel(st2.from))}${st2.to && st2.to !== st2.from ? " → " + esc8(sdLabel(st2.to)) : ""}</td><td>${t.wait ? "waits " + esc8(t.wait) : sdMsFmt(t.ms)}</td></tr>`;
  }).join("");
  return `<details class="sd-budget"><summary>Time budget: about <b>${sdMsFmt(sdTotal(S, S.step.length))}</b> in total. Show every step</summary><table><thead><tr><th>#</th><th>Step</th><th>Time</th></tr></thead><tbody>${rows}</tbody></table><p class="sd-mini">Rough numbers for a quick estimate: about 40 ms for a trip over the internet, 1 ms between servers in one data centre, 1 ms for an in-memory cache, about 5 ms for an indexed database query. Waiting time is not counted.</p></details>`;
}
function sdReveal() {
  const cap = $8("#sd-cap"), cv = $8("#sd-canvas"), pane = $8(".sd-sim");
  if (!cap || !cv || !pane || !sd.k) return;
  const key = sd.id + "|" + sd.sim + "|" + sd.k;
  if (sd.shown === key) return;
  sd.shown = key;
  const desk = innerWidth > 980, sv = sdStepView(), card = cv.closest(".sd-stagecard") || cv;
  const port = desk ? (() => {
    const r = pane.getBoundingClientRect();
    return { top: r.top, h: pane.clientHeight, el: pane };
  })() : sdPort();
  const say = desk && (cap.querySelector(":scope > p:not(.sd-talk)") || cap);
  const gap = sv ? 0 : 8, top = card.getBoundingClientRect().top - port.top, bottom = (say || cap).getBoundingClientRect().bottom - port.top;
  if (desk ? top >= gap - 1 && bottom <= port.h + 1 : Math.abs(top - gap) <= 1) return;
  if (port.el) port.el.scrollTop += top - gap;
  else scrollBy(0, top - gap);
}
function sdStatsMost(S) {
  const most = {};
  [S.stats || {}, ...S.step.map((x) => x.stats || {})].forEach((o) => Object.entries(o).forEach(([k, v]) => {
    if (!(k in most) || String(v).length > String(most[k]).length) most[k] = v;
  }));
  return Object.keys(most).length ? most : null;
}
function sdStatsHold(c, S) {
  const sts = c.querySelector(".sd-stats"), most = sdStatsMost(S);
  if (!sts || !most) return;
  const key = sd.id + "|" + sd.sim + "|" + c.clientWidth;
  if (!sd.statsH || sd.statsH.key !== key) {
    const tmp = document.createElement("div");
    tmp.innerHTML = sdStatsHtml(most, null);
    const m = tmp.firstElementChild;
    m.style.cssText = "visibility:hidden;position:absolute;left:0;right:0;top:0";
    c.appendChild(m);
    sd.statsH = { key, h: m.offsetHeight };
    m.remove();
  }
  sts.style.minHeight = sd.statsH.h + "px";
}
function sdStatsPlace() {
  const cap = $8("#sd-cap"), sts = document.querySelector("#sd-canvas .sd-stats");
  if (!cap || !sdStepView()) return;
  cap.querySelectorAll(":scope > .sd-stats").forEach((e) => e.remove());
  if (sts) cap.prepend(sts.cloneNode(true));
}
function sdBubbled() {
  const b = $8("#sd-bubble");
  return !!(b && !b.hidden && b.getClientRects().length);
}
function sdBar() {
  const S = sdProb().sim[sd.sim];
  if (!sd.bar || !S || !sd.bar.el.isConnected) return;
  const st2 = sd.k ? S.step[sd.k - 1] : null;
  sd.bar.sync({ k: sd.k, n: S.step.length, zero: true, playing: !!sd.play, held: !!sd.pending, title: st2 ? sdFmt(st2.msg || sdLabel(st2.from)) : "" });
}
function sdAsks(S) {
  return S.step.filter((s) => s.ask).length;
}
function sdAsk(S, st2) {
  const A = st2.ask, cap = $8("#sd-cap");
  cap.innerHTML = `<div class="sd-ask"><div class="sd-ask-h">Guess before you look</div><p class="sd-ask-q">${sdFmt(A.q)}</p><div class="sd-ask-opts">${A.options.map((o, i) => `<button type="button" class="sd-opt-btn" data-a="${i}">${sdFmt(o)}</button>`).join("")}</div></div>`;
  cap.querySelectorAll("[data-a]").forEach((b) => b.onclick = () => {
    sd.answers[sdAkey(sd.pending)] = +b.dataset.a;
    const k = sd.pending;
    sd.pending = 0;
    sdGo(k, true);
  });
  sdBar();
  const f = cap.querySelector("[data-a]");
  if (f) f.focus({ preventScroll: true });
  sdReveal();
}
function sdHeldLine(st2) {
  const svg = sdStepView() && document.querySelector("#sd-canvas .sd-svg");
  if (!svg || sd.full) return "";
  const said = String(st2.talk || "").toLowerCase().replace(/[^a-z0-9]+/g, "");
  return [.../* @__PURE__ */ new Set([st2.to || st2.from, st2.from])].map((id) => {
    const d = svg.querySelector(`.sd-data[data-of="${id}"]`), g = svg.querySelector(`[data-node="${id}"]`);
    if (!d || !d.classList.contains("sd-off") || id !== (st2.to || st2.from) && g && g.classList.contains("sd-off")) return "";
    const lines = [...d.querySelectorAll("text")].map((x) => x.textContent);
    if (said && said.includes(lines.join("").toLowerCase().replace(/[^a-z0-9]+/g, ""))) return "";
    return `<p class="sd-held${d.classList.contains("fresh") ? " fresh" : ""}" data-of="${id}"><b>${esc8(sdLabel(id))} holds</b>${lines.map((l) => `<span>${esc8(l)}</span>`).join("")}</p>`;
  }).join("");
}
function sdAskResult(st2, pick) {
  const A = st2.ask, ok = pick === A.answer;
  return `<div class="sd-ask-res ${ok ? "ok" : "no"}"><b>${ok ? "Right." : "Not quite."}</b> ${ok ? "" : `You picked “${sdFmt(A.options[pick])}”. The answer is “${sdFmt(A.options[A.answer])}”. `}${sdFmt(A.why || "")}</div>`;
}
function sdWords(S, k) {
  if (typeof SD_GLOSSARY === "undefined") return [];
  const seen = /* @__PURE__ */ new Set(), text = (st2) => (st2.say || "") + " " + (st2.talk || "") + " " + (st2.msg || "");
  const find = (t) => SD_GLOSSARY.filter((g) => g.re.test(t));
  for (let i = 0; i < k - 1; i++) find(text(S.step[i])).forEach((g) => seen.add(g.term));
  return find(text(S.step[k - 1])).filter((g) => !seen.has(g.term)).slice(0, 3).map((g) => [g.term, g.means]);
}
function sdLabel(id) {
  const n = sdProb().node.find((n2) => n2.id === id);
  return n ? n.label : id;
}
function sdClip(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  if (!dx && !dy) return { x: a.x, y: a.y };
  const sx = dx ? (NW / 2 + 4) / Math.abs(dx) : Infinity, sy = dy ? (NH / 2 + (dy > 0 ? SD_DEPTH + 4 : 4)) / Math.abs(dy) : Infinity, s = Math.min(sx, sy);
  return { x: a.x + dx * s, y: a.y + dy * s };
}
function sdShape(n) {
  const tint = sdRigTint(n.kind);
  return `<g class="sd-spot" transform="translate(${n.x},${n.y})" style="--k:${tint}">${s3Image2(SD_F, s3Light2(tint), "s3-light")}<path class="sd-box" d="${s3Plate2(SD_F)}"/></g>`;
}
function sdFloor(id) {
  return `<defs>${s3Grid2(SD_F, id)}</defs><rect class="s3-floor" x="-1000" y="-1000" width="3000" height="3000" fill="url(#${id})"/>`;
}
function sdBlock(n) {
  const hw = Math.round(44 * SD_SCALE + 6);
  return `<rect class="sd-hit" x="${n.x - hw}" y="${n.y - SD_TOP}" width="${hw * 2}" height="${SD_TOP + SD_BOT}"/>`;
}
function sdWire(A, B) {
  const P = s3Road2(SD_F, A, B);
  const at = (t) => {
    const u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
    return { x: a * P[0][0] + b * P[1][0] + c * P[2][0] + d * P[3][0], y: a * P[0][1] + b * P[1][1] + c * P[2][1] + d * P[3][1] };
  };
  return { d: `M${P[0]}C${P[1]} ${P[2]} ${P[3]}`, at };
}
function sdDraw(S, st2, animate) {
  sdSizeStepView();
  sdUseScale(sdProb(), sdStepView() ? innerWidth < 360 ? 180 : 240 : 380);
  const P = sdProb(), { shown, used, data, end, down, cut, stats } = sdState(S, sd.k), before = sd.k ? sdState(S, sd.k - 1) : null, prev = before ? before.shown : /* @__PURE__ */ new Set();
  const come = sd.full || !animate ? [] : [st2 && st2.from, st2 && st2.to].filter(Boolean).concat(P.node.map((n) => n.id).filter((id) => !st2 || id !== st2.from && id !== st2.to)).filter((id, i, a) => a.indexOf(id) === i && shown.has(id) && !prev.has(id));
  const wait = st2 && come.some((id) => id === st2.from || id === st2.to) ? 700 : 0, late = (i) => Math.min(i, 9) * (wait || !st2 ? 110 : 90) + (end && st2 && !wait ? 500 : 0);
  const changed = new Set(st2 ? Object.keys(st2.data || {}) : []);
  const N = Object.fromEntries(P.node.map((n) => [n.id, n]));
  const activeEdge = st2 && st2.to && st2.from !== st2.to ? sdKey(st2.from, st2.to) : null;
  const hot = new Set(st2 ? [st2.from, st2.to].filter(Boolean) : []);
  let fly = null;
  let h = `<svg class="sd-svg${wait ? " sd-wait" : ""}" viewBox="${sdViewBox()}" style="${sdMinH()}" role="img" aria-label="Architecture of ${esc8(P.title)}"><defs><marker id="sd-ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="sd-ahd"/></marker><radialGradient id="sd-orb" cx="35%" cy="32%" r="70%"><stop offset="0" class="sd-o0"/><stop offset=".45" class="sd-o1"/><stop offset="1" class="sd-o2"/></radialGradient></defs>${sdFloor("sd-fl")}`;
  P.edge.forEach(([a, b]) => {
    const both = shown.has(a) && shown.has(b);
    if (!both) return;
    const key = sdKey(a, b), isCut = cut.has(key);
    if (!sd.full && !end && !isCut && !used.has(key) && key !== activeEdge) return;
    const w = sdWire(N[a], N[b]);
    const cls = isCut ? "cut" : key === activeEdge ? "on" : used.has(key) ? "used" : "";
    const grow = animate && !sd.full && (come.includes(a) || come.includes(b) || key === activeEdge && !(before && before.used.has(key)));
    const gr = grow ? ` grow" pathLength="1" style="--off:${come.includes(a) && !come.includes(b) || key === activeEdge && st2.from === b ? -1 : 1};--at:${Math.max(late(come.indexOf(a)), late(come.indexOf(b)), 0) + (come.length ? 280 : 0)}ms` : "";
    h += `<path class="sd-pipe ${cls}${gr}" data-a="${a}" data-b="${b}" d="${w.d}"/><path class="sd-edge ${cls}${gr}" data-a="${a}" data-b="${b}" d="${w.d}"/>`;
    if (isCut) {
      const m = w.at(0.5);
      h += `<g class="sd-break" transform="translate(${m.x},${m.y})"><circle r="13"/><path d="M-5 -5L5 5M5 -5L-5 5"/></g>`;
    }
  });
  P.node.forEach((n) => {
    if (!shown.has(n.id)) return;
    const nth = come.indexOf(n.id), isNew = nth >= 0;
    const cls = [hot.has(n.id) ? "hot" : "", down.has(n.id) ? "down" : "", sd.sel === n.id ? "sel" : "", isNew ? "new" : "", n.kind === "ext" ? "ext" : ""].join(" ");
    h += `<g class="sd-node k-${n.kind} ${cls}" data-node="${n.id}"${isNew ? ` style="--at:${late(nth)}ms"` : ""} tabindex="0" role="button" aria-label="${esc8(n.label)}, ${esc8(SD_KIND[n.kind] || n.kind)}${n.optional ? ", optional" : ""}${down.has(n.id) ? ", down" : ""}">${sdBlock(n)}<g class="sd-top">${isNew ? `<g transform="translate(${n.x},${n.y})"><path class="sd-ring" d="${s3Plate2(SD_F)}"/></g>` : ""}${sdFace(n)}</g>${down.has(n.id) ? `<g class="sd-downmark" transform="translate(${n.x - NW / 2 + SD_ART_S - 4},${n.y - NH / 2 + 2})"><circle r="11"/><path d="M-4.5 -4.5L4.5 4.5M4.5 -4.5L-4.5 4.5"/></g>` : ""}</g>`;
  });
  const dataBoxes = [];
  P.node.forEach((n) => {
    if (!shown.has(n.id) || !data[n.id]) return;
    const t = sdDataTag(n, data[n.id], changed.has(n.id));
    dataBoxes.push(t.box);
    h += come.includes(n.id) ? t.svg.replace('class="sd-data', `style="--at:${late(come.indexOf(n.id))}ms" class="sd-data late`) : t.svg;
  });
  if (st2) {
    const A = N[st2.from], B = st2.to ? N[st2.to] : null;
    if (B && st2.from !== st2.to) {
      const w = sdWire(A, B), p = w.at(0), vert = Math.abs(B.x - A.x) < Math.abs(B.y - A.y) * 0.6;
      const spot = sdChipSpot(w, st2.msg || "", vert, Object.fromEntries(P.node.filter((n) => shown.has(n.id)).map((n) => [n.id, n])), null, dataBoxes), m = spot.at;
      h += `<path class="sd-flow" d="${w.d}" marker-end="url(#sd-ah)"/>`;
      h += `<g class="sd-work" id="sd-chip" data-rest="translate(${m.x},${m.y})" transform="translate(${animate ? p.x : m.x},${animate ? p.y : m.y})">${sdTag(st2.msg, spot.dir, spot.side)}</g>`;
      if (animate) h += `<circle class="sd-dot rig-pkt" id="sd-pkt" r="6" cx="${p.x}" cy="${p.y}"/>`;
      fly = Object.assign({ rest: spot.t }, w);
    } else if (st2.msg) {
      const half = sdTagBox(st2.msg, 0).w / 2 + 4, x = half * 2 > SD_W ? SD_W / 2 : Math.max(half, Math.min(SD_W - half, A.x));
      h += `<g class="sd-work${animate ? " pop" : ""}" transform="translate(${x},${A.y - SD_WORK})">${sdTag(st2.msg, 0)}</g>`;
    }
  }
  h += `</svg>`;
  const c = $8("#sd-canvas");
  const sv = sdStepView();
  const hint = sv ? `<div class="sd-maprow"><span class="sd-map-t">${sd.full ? "Every part" : "Where you are"}</span><button type="button" class="link-btn" id="sd-full">${sd.full ? "Back to this step" : "Show all"}</button></div>` : `<p class="sd-hint">Each part arrives when the request needs it. Click any part to see what it does. <button type="button" class="link-btn" id="sd-full">${sd.full ? "Build it step by step" : "Show the whole design"}</button></p>`;
  c.innerHTML = `<div class="sd-stage">${h}<div class="sd-bubble" id="sd-bubble" hidden></div></div><div class="sd-note" id="sd-note"${sd.sel ? "" : " hidden"}></div><div class="sd-clock" aria-live="off">${st2 ? `<b>${sdMsFmt(sdTotal(S, sd.k))}</b> ${end ? "in total" : "so far"}` : "Press Start"}</div>${end && !sd.full && !sdIsC() ? '<div class="sd-whole">The whole architecture</div>' : ""}${sdStatsHtml(stats, st2, sdStatsMost(S))}${hint}`;
  sdFit(c);
  sdWfMount(S);
  if (sv) {
    sdStatsPlace();
    sdCamera(c, S, st2, fly);
  } else {
    sdStatsHold(c, S);
    sdZoom(c, end);
  }
  $8("#sd-full").onclick = () => {
    sd.full = !sd.full;
    sdDraw(S, st2, false);
  };
  if (fly) sdFly(fly, wait);
  sdBubble(st2, N, animate, wait);
  sdGlide(c, animate);
  if (!sv && st2 && c.scrollWidth > c.clientWidth + 4) {
    const a = N[st2.from], z = st2.to ? N[st2.to] : a, mid = (a.x + z.x) / 2 / SD_W * c.scrollWidth;
    c.scrollTo({ left: Math.max(0, mid - c.clientWidth / 2), behavior: animate ? "smooth" : "auto" });
  }
  c.querySelectorAll("[data-node]").forEach((g) => {
    const f = () => {
      sd.sel = sd.sel === g.dataset.node ? null : g.dataset.node;
      sdDraw(S, st2, false);
    };
    g.onclick = f;
    g.onkeydown = (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        f();
      }
    };
  });
  if (sd.sel) {
    const n = N[sd.sel];
    if (n) $8("#sd-note").innerHTML = `<div class="sd-note-h"><b>${esc8(n.label)}</b><span>${esc8(SD_KIND[n.kind] || n.kind)}${n.optional ? " · optional" : ""}</span><button type="button" class="link-btn" id="sd-note-x" aria-label="Close">Close</button></div><p>${sdFmt(n.note || "")}</p>${n.tools ? `<p class="sd-note-tools"><b>Real tools:</b> ${esc8(n.tools)}</p>` : ""}`;
    const x = $8("#sd-note-x");
    if (x) x.onclick = () => {
      sd.sel = null;
      sdDraw(S, st2, false);
    };
  }
}
function sdStepView() {
  return innerWidth <= 640 && sd.mode !== "play" && sd.mode !== "op";
}
function sdPort() {
  const sc = $8("#sd"), hd = document.querySelector("header.top"), nav = document.querySelector(".modes");
  if (sc && sc.scrollHeight > sc.clientHeight + 2 && /auto|scroll/.test(getComputedStyle(sc).overflowY)) {
    const r = sc.getBoundingClientRect();
    return { top: r.top, h: sc.clientHeight, el: sc };
  }
  const top = hd && getComputedStyle(hd).position === "sticky" ? hd.getBoundingClientRect().bottom : 0;
  const bot = nav && getComputedStyle(nav).position === "fixed" ? nav.getBoundingClientRect().top : innerHeight;
  return { top, h: bot - top, el: null };
}
function sdSizeStepView() {
  const body = $8("#sd-watchbody");
  if (!body) return;
  const on = sdStepView();
  body.classList.toggle("sd-sv", on);
  if (!on) {
    body.style.removeProperty("--sd-port");
    body.style.removeProperty("--sd-board");
    return;
  }
  const h = Math.round(sdPort().h), most = Math.max(200, Math.min(340, Math.round(h * 0.46 - 50)));
  body.style.setProperty("--sd-port", h + "px");
  const fit = sd.fit && sd.fit.key === sdFitKey() ? sd.fit.h : 0;
  body.style.setProperty("--sd-board", (fit ? Math.max(170, Math.min(most, fit)) : most) + "px");
}
var sdFitKey = () => [sd.id, sd.sim, sd.full ? 1 : 0, innerWidth, innerHeight].join("|");
function sdFitBoard(S) {
  if (!sdStepView()) {
    sd.fit = null;
    return;
  }
  if (sd.full || sd.fit && sd.fit.key === sdFitKey()) return;
  sd.fit = null;
  const k0 = sd.k;
  let need = 0;
  for (let k = 0; k <= S.step.length; k++) {
    sd.k = k;
    sd.camNeed = 0;
    sdDraw(S, k ? S.step[k - 1] : null, false);
    need = Math.max(need, sd.camNeed || 9999);
  }
  sd.k = k0;
  if (sd.anim) {
    cancelAnimationFrame(sd.anim);
    sd.anim = null;
  }
  sd.fit = { key: sdFitKey(), h: Math.ceil(need) + 4 };
}
function sdBB(el) {
  try {
    const b = el.getBBox(), m = /translate\(\s*([-\d.]+)[ ,]+([-\d.]+)\s*\)/.exec(el.dataset.rest || el.getAttribute("transform") || "");
    return { x: b.x + (m ? +m[1] : 0), y: b.y + (m ? +m[2] : 0), w: b.width, h: b.height };
  } catch (e) {
    return null;
  }
}
function sdLblBB(el) {
  const b = el && sdBB(el);
  if (!b) return null;
  const s = parseFloat(getComputedStyle(el).strokeWidth) || 0;
  return { x: b.x - s, y: b.y - s, w: b.w + 2 * s, h: b.h + 2 * s };
}
function sdPartBB(g) {
  const n = g && sdProb().node.find((x) => x.id === g.dataset.node), K = SD_F && SD_F.K;
  return n && sdUnion([{ x: n.x - 0.66 * K, y: n.y - SD_TOP, w: 1.32 * K, h: SD_TOP + SD_F.foot }, sdLblBB(g.querySelector(".sd-lbl"))]);
}
var sdUnion = (bs) => {
  bs = bs.filter(Boolean);
  if (!bs.length) return null;
  const x = Math.min(...bs.map((b) => b.x)), y = Math.min(...bs.map((b) => b.y));
  return { x, y, w: Math.max(...bs.map((b) => b.x + b.w)) - x, h: Math.max(...bs.map((b) => b.y + b.h)) - y };
};
var SD_NEAR = 1.4;
function sdZoom(c, end) {
  const svg = c.querySelector(".sd-svg");
  if (!svg || sd.full || end) return;
  const r = SD_W / SD_VH, parts = sdUnion([...svg.querySelectorAll("[data-node]")].map(sdPartBB));
  if (!parts) return;
  const said = sdUnion([...svg.querySelectorAll(".sd-data, .sd-work")].map(sdBB));
  const T = sdUnion([{ x: parts.x - 6, y: parts.y - 4, w: parts.w + 12, h: parts.h + 8 }, said && { x: said.x - 6, y: said.y - 6, w: said.w + 12, h: said.h + 12 }]), U = sdUnion([T, { x: parts.x - 95, y: parts.y - 55, w: parts.w + 190, h: parts.h + 80 }]);
  const w = Math.max(Math.min(SD_W, Math.max(SD_W / SD_NEAR, U.w, U.h * r)), T.w, T.h * r), h = w / r;
  const mid = (at, size, lo, len) => Math.max(lo + len - size, Math.min(lo, at - size / 2));
  svg.setAttribute("viewBox", [mid(U.x + U.w / 2, w, T.x, T.w), mid(U.y + U.h / 2, h, T.y, T.h), w, h].map((v) => v.toFixed(1)).join(" "));
}
function sdGlide(c, animate) {
  if (sd.glide) {
    cancelAnimationFrame(sd.glide);
    sd.glide = null;
  }
  const svg = c.querySelector(".sd-svg"), key = [sd.id, sd.sim, innerWidth].join("|"), was = sd.cam;
  if (!svg) return;
  const to = svg.getAttribute("viewBox").split(" ").map(Number);
  sd.cam = { key, at: to };
  if (!animate || !was || was.key !== key || was.at.every((v, i) => Math.abs(v - to[i]) < 1)) return;
  const t0 = performance.now(), D = 650, set = (q) => {
    const at = was.at.map((v, i) => v + (to[i] - v) * q);
    sd.cam.at = at;
    svg.setAttribute("viewBox", at.map((v) => v.toFixed(1)).join(" "));
  };
  const tick = (t) => {
    const k = Math.max(0, Math.min(1, (t - t0) / D));
    set(k < 0.5 ? 4 * k * k * k : 1 - Math.pow(2 - 2 * k, 3) / 2);
    sd.glide = k < 1 ? requestAnimationFrame(tick) : null;
  };
  set(0);
  sd.glide = requestAnimationFrame(tick);
}
function sdCamera(c, S, st2, fly) {
  const svg = c.querySelector(".sd-svg");
  if (!svg) return;
  const W = svg.clientWidth || c.clientWidth, H = svg.clientHeight;
  if (!W || !H) return;
  const full = { x: 0, y: SD_Y0, w: SD_W, h: SD_VH };
  let cam = full;
  if (!sd.full) {
    const s0 = st2 || S.step[0], ids = s0 ? [...new Set([s0.from, s0.to].filter(Boolean))] : [];
    const part = (id) => sdPartBB(svg.querySelector(`[data-node="${id}"]`));
    const held = (id) => {
      const d = svg.querySelector(`.sd-data[data-of="${id}"]`);
      return d && sdBB(d);
    };
    const chip = st2 ? svg.querySelector("#sd-chip") || svg.querySelector(".sd-work") : null;
    const pad = (b) => b && { x: b.x - 8, y: b.y - 8, w: b.w + 16, h: b.h + 16 };
    const fits = (b) => b && Math.min(W / b.w, H / b.h) >= SD_MIN;
    const dest = ids[ids.length - 1];
    let T = pad(sdUnion(ids.flatMap((id) => [part(id), held(id)]).concat(chip && sdBB(chip))));
    if (!fits(T) && chip && fly && chip.id === "sd-chip") {
      const own = chip.getBBox(), name = svg.querySelector(`[data-node="${dest}"] .sd-lbl`), nb = name && sdBB(name);
      found: for (const withHeld of [true, false]) for (const t of [0.5, 0.55, 0.6, 0.65, 0.7, 0.75, 0.8, 0.85, 0.9]) {
        const at = fly.at(t), cb = { x: own.x + at.x, y: own.y + at.y, w: own.width, h: own.height };
        if (nb && sdOverlap(cb, nb) > 0) continue;
        if (cb.x < 2 || cb.x + cb.w > SD_W - 2 || cb.y < SD_Y0 + 2) continue;
        const U = pad(sdUnion([part(dest), withHeld && held(dest), cb]));
        if (fits(U)) {
          T = U;
          fly.rest = t;
          chip.dataset.rest = `translate(${at.x},${at.y})`;
          if (!svg.querySelector("#sd-pkt")) chip.setAttribute("transform", chip.dataset.rest);
          break found;
        }
      }
      const b = part(dest);
      if (!fits(T) && b) {
        const x = Math.max(4, Math.min(SD_W - own.width - 4, b.x + b.w / 2 - own.width / 2)), y = Math.max(SD_Y0 + 2, b.y - own.height - 6), U = pad(sdUnion([b, { x, y, w: own.width, h: own.height }]));
        if (fits(U)) {
          T = U;
          fly.restAt = { x: x - own.x, y: y - own.y };
          chip.dataset.rest = `translate(${(x - own.x).toFixed(1)},${(y - own.y).toFixed(1)})`;
          if (!svg.querySelector("#sd-pkt")) chip.setAttribute("transform", chip.dataset.rest);
        }
      }
    }
    if (!fits(T)) T = [pad(sdUnion([part(dest), held(dest), chip && sdBB(chip)])), pad(sdUnion([part(dest), chip && sdBB(chip)])), pad(part(dest))].find(fits) || pad(part(dest));
    if (T) {
      const k = Math.max(SD_MIN, Math.min(1.15, W / T.w, H / T.h)), w = W / k, h = H / k;
      const clampX = (x) => w >= SD_W ? (SD_W - w) / 2 : Math.max(0, Math.min(SD_W - w, x));
      const clampY = (y) => h >= SD_VH ? SD_Y0 + (SD_VH - h) / 2 : Math.max(SD_Y0, Math.min(SD_Y0 + SD_VH - h, y));
      const others = [...svg.querySelectorAll("[data-node]")].map((g) => part(g.dataset.node)).filter(Boolean);
      const whole = (x, y) => others.filter((b) => b.x >= x && b.y >= y && b.x + b.w <= x + w && b.y + b.h <= y + h).length;
      let best = null;
      for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) {
        const x = clampX(T.x + T.w - w + (w - T.w) * i / 8), y = clampY(T.y + T.h - h + (h - T.h) * j / 8);
        if (x > T.x + 0.5 || y > T.y + 0.5 || x + w < T.x + T.w - 0.5 || y + h < T.y + T.h - 0.5) continue;
        const n = whole(x, y), off2 = Math.abs(x + w / 2 - (T.x + T.w / 2)) + Math.abs(y + h / 2 - (T.y + T.h / 2));
        if (!best || n > best.n || n === best.n && off2 < best.off) best = { x, y, n, off: off2 };
      }
      cam = best ? { x: best.x, y: best.y, w, h } : { x: clampX(T.x + T.w / 2 - w / 2), y: clampY(T.y + T.h / 2 - h / 2), w, h };
      sd.camNeed = Math.min(H, T.h * k);
    }
  }
  if (cam === full) sd.camNeed = H;
  svg.setAttribute("viewBox", `${cam.x.toFixed(1)} ${cam.y.toFixed(1)} ${cam.w.toFixed(1)} ${cam.h.toFixed(1)}`);
  const inside = (b) => b && b.x >= cam.x - 1 && b.y >= cam.y - 1 && b.x + b.w <= cam.x + cam.w + 1 && b.y + b.h <= cam.y + cam.h + 1;
  const off = /* @__PURE__ */ new Set();
  svg.querySelectorAll("[data-node]").forEach((g) => {
    const b = sdPartBB(g);
    const out = !sd.full && !inside(b);
    g.classList.toggle("sd-off", out);
    if (out) off.add(g.dataset.node);
  });
  svg.querySelectorAll(".sd-data").forEach((d) => d.classList.toggle("sd-off", !sd.full && (off.has(d.dataset.of) || !inside(sdBB(d)))));
  svg.querySelectorAll("[data-a]").forEach((e) => e.classList.toggle("sd-off", off.has(e.dataset.a) || off.has(e.dataset.b)));
  const row = c.querySelector(".sd-maprow");
  if (!row) return;
  const P = sdProb(), N = Object.fromEntries(P.node.map((n) => [n.id, n])), hot = new Set(st2 ? [st2.from, st2.to] : []);
  const map = `<svg class="sd-map" viewBox="0 ${SD_Y0} ${SD_W} ${SD_VH}" aria-hidden="true">${P.edge.map(([a, b]) => `<line x1="${N[a].x}" y1="${N[a].y}" x2="${N[b].x}" y2="${N[b].y}"/>`).join("")}${P.node.map((n) => `<circle class="${hot.has(n.id) ? "hot" : off.has(n.id) || !svg.querySelector(`[data-node="${n.id}"]`) ? "off" : ""}" cx="${n.x}" cy="${n.y}" r="30"/>`).join("")}${sd.full ? "" : `<rect class="cam" x="${cam.x}" y="${cam.y}" width="${cam.w}" height="${cam.h}" rx="14"/>`}</svg>`;
  row.insertAdjacentHTML("afterbegin", map);
}
function sdStatsHtml(stats, st2, keep) {
  const keys = Object.keys(stats || {});
  if (!keys.length) return keep ? '<dl class="sd-stats"></dl>' : "";
  const fresh = new Set(Object.keys(st2 && st2.stats || {}));
  return `<dl class="sd-stats">${keys.map((k) => `<div class="${fresh.has(k) ? "fresh" : ""}"><dt>${esc8(k)}</dt><dd>${esc8(stats[k])}</dd></div>`).join("")}</dl>`;
}
var SD_WF = [["net", "Network", "over the internet"], ["dc", "Inside the data centre", "between our servers"], ["mem", "Memory", "cache reads and writes"], ["disk", "Database and storage", "disk and indexes"], ["dev", "On the device", "browser work"]];
function sdWfKind(st2) {
  const N = Object.fromEntries(sdProb().node.map((n) => [n.id, n])), a = (N[st2.from] || {}).kind, b = st2.to ? (N[st2.to] || {}).kind : a;
  if (st2.cat) return st2.cat;
  if (!st2.to || st2.from === st2.to) return a === "client" ? "dev" : "dc";
  if (a === "client" || b === "client" || a === "ext" || b === "ext" || a === "dns" || b === "dns") return "net";
  if (b === "cache" || a === "cache") return "mem";
  if (["db", "store", "search"].includes(b) || ["db", "store", "search"].includes(a)) return "disk";
  return "dc";
}
function sdWfMount(S) {
  let el = $8("#sd-wf");
  const cap = $8("#sd-cap");
  if (!sdIsC()) {
    if (el) el.remove();
    return;
  }
  if (!el && cap) {
    el = document.createElement("div");
    el.id = "sd-wf";
    el.className = "sd-wf-card";
    cap.after(el);
  }
  if (el) el.innerHTML = sdWaterfall(S);
}
function sdWaterfall(S) {
  const rows = S.step.map((st2, i) => ({ i, t: sdTime(st2), k: sdWfKind(st2), st: st2 })).filter((r) => !r.t.wait);
  const total = rows.reduce((a, r) => a + r.t.ms, 0);
  if (!total) return "";
  const sums = {};
  rows.forEach((r) => {
    if (r.i < sd.k) sums[r.k] = (sums[r.k] || 0) + r.t.ms;
  });
  const done = sdTotal(S, sd.k);
  const bars = rows.map((r) => `<span class="wf-${r.k}${r.i < sd.k - 1 ? " done" : r.i === sd.k - 1 ? " on" : ""}" style="flex:${Math.max(r.t.ms, total / 120)} 0 0" title="${r.i + 1}. ${esc8(sdLabel(r.st.from))}${r.st.to && r.st.to !== r.st.from ? " → " + esc8(sdLabel(r.st.to)) : ""}: ${sdMsFmt(r.t.ms)}"></span>`).join("");
  const legend = SD_WF.filter(([k]) => rows.some((r) => r.k === k)).map(([k, t, d]) => `<span class="wf-key"><i class="wf-${k}"></i>${esc8(t)} <b>${sdMsFmt(sums[k] || 0)}</b></span>`).join("");
  return `<div class="sd-wf" aria-label="Where the time goes"><div class="sd-wf-h"><span>Where the time goes</span><span class="sd-wf-t"><b>${sdMsFmt(done)}</b> of about ${sdMsFmt(total)} for this chapter</span></div><div class="sd-wf-bar">${bars}</div><div class="sd-wf-keys">${legend}</div></div>`;
}
var SD_TAGW = 380;
function sdTagLines(t) {
  const max = Math.max(8, Math.floor((SD_TAGW - 20) / 8.4));
  if (t.length <= max) return [t];
  const out = [];
  let rest = t;
  while (rest.length > max && out.length < 2) {
    let cut = -1;
    for (let i = max; i > max * 0.45; i--) if (/[\s,;{}()=&?\/]/.test(rest[i])) {
      cut = rest[i] === " " ? i : i + 1;
      break;
    }
    if (cut < 0) cut = max;
    out.push(rest.slice(0, cut).trimEnd());
    rest = rest.slice(cut).trimStart();
  }
  if (rest.length > max) rest = rest.slice(0, max - 1) + "…";
  return out.concat(rest ? [rest] : []);
}
function sdTag(msg, dir, side) {
  const t = String(msg || "").replace(/[`*]/g, "");
  if (!t) return "";
  const { x, y, w, h, lines } = sdTagBox(t, dir, side);
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6"/>${lines.map((l, i) => `<text x="${x + w / 2}" y="${y + 18 + i * 18}">${esc8(l)}</text>`).join("")}<title>${esc8(t)}</title>`;
}
function sdTagBox(t, dir, side) {
  const lines = sdTagLines(String(t).replace(/[`*]/g, "")), w = Math.max(...lines.map((l) => l.length)) * 8.4 + 20, h = 8 + lines.length * 18;
  return { w, h, lines, y: dir > 0 ? 14 : dir < 0 ? -10 - h : side ? -h / 2 : 13 - h, x: side > 0 ? 12 : side < 0 ? -w - 12 : -w / 2 };
}
function sdNodeBox(n) {
  const lw = Math.min(176, String(n.label || "").length * 8.2);
  const hw = Math.max(34 * SD_SCALE + 8, lw / 2 + 4);
  return { x: n.x - hw, y: n.y - SD_TOP, w: hw * 2, h: SD_TOP + SD_LBL + 8 };
}
var sdOverlap = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
function sdChipSpot(w, msg, vert, N, skip, extra) {
  const names = Object.values(N).map((n) => {
    const lw = Math.min(176, String(n.label || "").length * 8.2) + 8;
    return { x: n.x - lw / 2, y: n.y + SD_LBL - 15, w: lw, h: n.optional ? 38 : 22, k: 14 };
  });
  const boxes = Object.values(N).map(sdNodeBox).concat(extra || [], names);
  let best = null;
  for (const t of [0.5, 0.4, 0.6, 0.3, 0.7, 0.2, 0.8, 0.45, 0.55, 0.35, 0.65, 0.25, 0.75, 0.15, 0.85]) {
    const m = w.at(t);
    for (const [dir, side] of vert ? [[0, 1], [0, -1], [-1, 1], [1, 1], [-1, -1], [1, -1], [-1, 0], [1, 0]] : [[-1, 0], [1, 0], [0, 1], [0, -1], [-1, 1], [1, 1], [-1, -1], [1, -1]]) {
      const b = sdTagBox(msg, dir, side), r = { x: m.x + b.x, y: m.y + b.y, w: b.w, h: b.h };
      let cost = boxes.reduce((a, o) => a + sdOverlap(r, o) * (o.k || 1), 0);
      if (r.x < 0 || r.x + r.w > SD_W || r.y < SD_Y0 || r.y + r.h > SD_Y0 + SD_VH) cost += 1e6;
      cost += Math.abs(t - 0.5) * 40;
      if (!best || cost < best.cost) best = { t, dir, side, cost, at: m };
    }
  }
  return best;
}
function sdBubble(st2, N, animate, wait) {
  const b = $8("#sd-bubble");
  if (!b || !st2 || !st2.talk) return;
  const who = st2.who || st2.from, n = N[who], stage = b.parentElement, svg = stage.querySelector("svg"), g = stage.querySelector(`[data-node="${who}"]`);
  if (!n || !svg || !g) return;
  b.innerHTML = `<b>${esc8(n.label)}</b>${sdFmt(st2.talk)}`;
  b.hidden = false;
  const chip = stage.querySelector("#sd-chip"), was = chip && chip.getAttribute("transform");
  if (chip && chip.dataset.rest) chip.setAttribute("transform", chip.dataset.rest);
  const sr = stage.getBoundingClientRect(), r = g.getBoundingClientRect();
  b.style.left = "0px";
  b.style.width = "";
  b.style.maxWidth = Math.min(250, sr.width - 16) + "px";
  const bw0 = Math.max(120, Math.min(250, sr.width - 16, Math.ceil(b.getBoundingClientRect().width) + 2));
  const sizes = [bw0, 200, 160, 120].filter((w, i) => i === 0 || w < bw0 - 20).map((w) => {
    b.style.width = w + "px";
    return [w, b.offsetHeight];
  });
  b.style.maxWidth = "";
  const cx = r.left - sr.left + r.width / 2, cy = r.top - sr.top + r.height / 2;
  const others = [];
  stage.querySelectorAll(".sd-node").forEach((e) => {
    if (e === g) return;
    const k = e.classList.contains("hot") ? 1.5 : e.classList.contains("faint") ? 0.6 : 1, l = e.querySelector(".sd-lbl"), t = e.querySelector(".sd-top");
    if (l) {
      const q = l.getBoundingClientRect();
      others.push({ r: { left: q.left - 6, right: q.right + 6, top: q.top - 6, bottom: q.bottom + 6 }, w: 40 * k });
    }
    if (t) others.push({ r: t.getBoundingClientRect(), w: 3 * k });
  });
  stage.querySelectorAll(".sd-data, .sd-work").forEach((e) => {
    const q = e.getBoundingClientRect(), pad = e.classList.contains("sd-work") ? 8 : 4;
    others.push({ r: { left: q.left - pad, right: q.right + pad, top: q.top - pad, bottom: q.bottom + pad }, w: e.classList.contains("sd-work") ? 60 : e.classList.contains("fresh") ? 40 : 8 });
  });
  if (chip && was) chip.setAttribute("transform", was);
  const cover = (x, y, bw2, bh2) => others.reduce((a, o) => {
    const ox = Math.max(0, Math.min(x + bw2, o.r.right - sr.left) - Math.max(x, o.r.left - sr.left)), oy = Math.max(0, Math.min(y + bh2, o.r.bottom - sr.top) - Math.max(y, o.r.top - sr.top));
    return a + ox * oy * o.w;
  }, 0);
  const cands = [], T = r.top - sr.top, Bt = r.bottom - sr.top, L = r.left - sr.left, R = r.right - sr.left;
  for (const [bw2, bh2] of sizes) for (const d of [10, 22, 34, 48]) {
    const pay = (d - 10) * 40 + (bw0 - bw2) * 12;
    for (let dx = -(bw2 / 2 - 16); dx <= bw2 / 2 - 16; dx += 20) {
      cands.push(["above", cx - bw2 / 2 + dx, T - bh2 - d, bw2, bh2, pay + Math.abs(dx) * 6]);
      cands.push(["below", cx - bw2 / 2 + dx, Bt + d, bw2, bh2, pay + Math.abs(dx) * 6]);
    }
    for (let dy = -bh2 / 2 + 16; dy <= bh2 / 2 - 16 + 1e-6; dy += Math.max(4, (bh2 - 32) / 6)) {
      cands.push(["right", R + d + 2, cy - bh2 / 2 - dy, bw2, bh2, pay + Math.abs(dy) * 6]);
      cands.push(["left", L - bw2 - d - 2, cy - bh2 / 2 - dy, bw2, bh2, pay + Math.abs(dy) * 6]);
    }
  }
  const fits = cands.filter(([, x, y, bw2, bh2]) => x >= 4 && x + bw2 <= sr.width - 4 && y >= 0 && y + bh2 <= sr.height);
  const [side, left, top, bw, bh] = (fits.length ? fits : [["below", Math.max(8, Math.min(sr.width - bw0 - 8, cx - bw0 / 2)), Bt + 10, bw0, sizes[0][1], 0]]).map((c) => [...c.slice(0, 5), cover(c[1], c[2], c[3], c[4]) + c[5]]).sort((a, c) => a[5] - c[5])[0];
  b.style.width = bw + "px";
  b.style.left = left + "px";
  b.style.top = top + "px";
  b.style.setProperty("--tail", Math.max(14, Math.min(bw - 14, cx - left)) + "px");
  b.style.setProperty("--tail-y", Math.max(14, Math.min(bh - 14, cy - top)) + "px");
  b.dataset.side = side;
  const hit = others.some((o) => o.w >= 24 && Math.min(left + bw, o.r.right - sr.left) - Math.max(left, o.r.left - sr.left) >= 4 && Math.min(top + bh, o.r.bottom - sr.top) - Math.max(top, o.r.top - sr.top) >= 4);
  if (hit) {
    b.hidden = true;
    return;
  }
  if (animate) {
    b.classList.add("pop");
    b.style.animationDelay = Math.max(wait, 350) + "ms";
  }
}
function sdFly(w, wait) {
  const g = $8("#sd-pkt"), chip = $8("#sd-chip");
  if (!g) return;
  const t0 = performance.now() + (wait || 0), D = 1100;
  const tick = (t) => {
    const k = Math.max(0, Math.min(1, (t - t0) / D)), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2, at = w.at(e);
    g.setAttribute("cx", at.x);
    g.setAttribute("cy", at.y);
    if (chip) {
      const q = Math.min(e * 2, 1), p = w.at(q * (w.rest || 0.5)), c = w.restAt ? { x: p.x + (w.restAt.x - p.x) * q, y: p.y + (w.restAt.y - p.y) * q } : p;
      chip.setAttribute("transform", `translate(${c.x},${c.y})`);
    }
    if (k < 1) sd.anim = requestAnimationFrame(tick);
    else {
      sd.anim = null;
      g.classList.add("gone");
    }
  };
  sd.anim = requestAnimationFrame(tick);
}
function sdList(items, cls) {
  return items && items.length ? `<ul class="sd-ul ${cls || ""}">${items.map((t) => `<li>${sdFmt(t)}</li>`).join("")}</ul>` : "";
}
function sdWatch(simId, label) {
  const P = sdProb(), j = P.sim.findIndex((s) => s.id === simId);
  if (j < 0) return "";
  return `<button type="button" class="sd-watch" data-watch="${j}">${esc8(label || "Watch it: " + P.sim[j].title)}</button>`;
}
function sdChoose(list) {
  return (list || []).map((d, i) => {
    const pk = sd.id + "|" + i, pick = sd.deepPick[pk], multi = d.option.length > 1;
    const head = `<div class="sd-deep"><h3>${i + 1}. ${esc8(d.q)}</h3>${d.why ? `<p class="sd-mini">${sdFmt(d.why)}</p>` : ""}`;
    if (multi && pick === void 0) {
      const order = d.option.map((o, j) => j).sort((a, b) => (a * 7 + i * 3) % 5 - (b * 7 + i * 3) % 5);
      return head + `<div class="sd-pick"><span class="sd-pick-h">Which would you choose?</span>${order.map((j) => `<button type="button" class="sd-opt-btn" data-deep="${i}" data-o="${j}">${esc8(d.option[j].name)}</button>`).join("")}<button type="button" class="link-btn sd-pick-skip" data-deep="${i}" data-o="-1">Just show me</button></div></div>`;
    }
    const best = d.option.reduce((b, o, j) => SD_GRADE[o.grade] > SD_GRADE[d.option[b].grade] ? j : b, 0);
    const verdict = !multi || pick < 0 ? "" : pick === best ? `<p class="sd-ask-res ok"><b>Good call.</b> That is the strongest answer here.</p>` : `<p class="sd-ask-res no"><b>Close, but there is a stronger option.</b> Read why below.</p>`;
    return head + verdict + `<div class="sd-opts">` + d.option.map((o, j) => `<div class="sd-opt g-${o.grade.toLowerCase()}${multi && j === pick ? " picked" : ""}"><div class="sd-opt-h"><span class="sd-grade">${esc8(o.grade)}</span><b>${esc8(o.name)}</b>${multi && j === pick ? '<span class="sd-yours">your pick</span>' : ""}</div><p>${sdFmt(o.text)}</p>${o.sim ? sdWatch(o.sim) : ""}</div>`).join("") + `</div></div>`;
  }).join("");
}
function sdTrades(list) {
  return list && list.length ? `<h3 class="desc-h">Trade-offs to say out loud</h3><p class="sd-mini">Every choice gives something up. Naming what you gave up is what makes an answer sound senior.</p><div class="sd-trades">` + list.map((t) => `<div class="sd-trade"><div class="sd-trade-h">${esc8(t.choice)}</div><div class="sd-trade-pick"><span class="sd-grade ok">We pick</span><b>${sdFmt(t.pick)}</b><span class="sd-over">over ${sdFmt(t.over)}</span></div><p>${sdFmt(t.why)}</p></div>`).join("") + `</div>` : "";
}
function sdDeeper(ref) {
  const [k, id] = ref.split("/");
  const t = LR_META2.titles[k] && LR_META2.titles[k][id];
  if (!t) return null;
  if (k === "sql") return { t, track: "SQL", go: () => sqOpen(id) };
  if (k === "nosql") return { t, track: "NoSQL", go: () => nqOpen(id) };
  if (k === "llm") return { t, track: "LLMs", go: () => lmOpen(id) };
  if (k === "ml") return { t, track: "Machine Learning", go: () => mlOpen(id) };
  return null;
}
function sdLinks(id) {
  const c = SD_CONCEPT_CATALOG.find((x) => x.id === id) || AI_CONCEPT_CATALOG.find((x) => x.id === id);
  if (!c) return "";
  let h = "";
  const nd = (c.needs || []).filter((n) => SD_CONCEPTS[n]);
  if (nd.length) h += `<h3 class="desc-h">Builds on</h3><p class="sd-mini">This lesson uses ideas from these concepts. Open one first if a word here is new.</p><div class="sd-rel">${nd.map((n) => `<button type="button" class="sd-watch" data-rel="${n}">${esc8(SD_CONCEPTS[n].title)}</button>`).join("")}</div>`;
  const dp = (c.deeper || []).map((r) => [r, sdDeeper(r)]).filter((x) => x[1]);
  if (dp.length) h += `<h3 class="desc-h">Go deeper in Databases</h3><p class="sd-mini">The database tracks show what happens inside the database itself, on a real engine.</p><div class="sd-rel">${dp.map(([r, d]) => `<button type="button" class="sd-watch" data-deeper="${esc8(r)}">${esc8(d.t)} <span>${d.track}</span></button>`).join("")}</div>`;
  const ins = (c.inside || []).map((r) => [r, sdDeeper(r)]).filter((x) => x[1]);
  if (ins.length) h += `<h3 class="desc-h">How it works inside the model</h3><p class="sd-mini">This lesson is the fleet view. These lessons show the same idea inside one model, step by step.</p><div class="sd-rel">${ins.map(([r, d]) => `<button type="button" class="sd-watch" data-deeper="${esc8(r)}">${esc8(d.t)} <span>${d.track}</span></button>`).join("")}</div>`;
  return h;
}
function sdLesson(P, key) {
  const L = P.learn;
  let h = "";
  if (key === "idea") {
    h += L.idea.map((p, i) => `<p class="${i ? "sd-para" : "sd-lead"}">${sdFmt(p)}</p>`).join("");
    if (L.flow) h += `<h3 class="desc-h">${esc8(L.flow_title || "The whole idea in one line")}</h3><ol class="sd-strip">${L.flow.map((f, i) => `<li><span class="sd-n">${i + 1}</span><b>${esc8(f.t)}</b><span>${sdFmt(f.d)}</span></li>`).join("")}</ol>`;
    if (P.analogy) h += `<div class="sd-analogy"><b>In everyday terms</b><p>${sdFmt(P.analogy)}</p></div>`;
    if (L.key) {
      const kd = (ks) => `<dl class="sd-keys">${ks.map((k) => `<div><dt>${esc8(k.term)}</dt><dd>${sdFmt(k.means)}</dd></div>`).join("")}</dl>`;
      const core = L.key.filter((k) => !k.advanced), more = L.key.filter((k) => k.advanced);
      h += `<h3 class="desc-h">Words to know</h3>${kd(core)}` + (more.length ? lrAdv(`${more.length} more terms: ${esc8(more.map((k) => k.term).join(", "))}`, kd(more)) : "");
    }
    if (L.numbers) h += `<h3 class="desc-h">Numbers worth remembering</h3>${sdList(L.numbers, "nums")}`;
    h += sdLinks(P.id);
  } else if (key === "how") {
    h += `<p class="sd-lead">${sdFmt(L.how_intro || "The same ideas as the chapters on the left, one at a time. Press Watch it to replay the matching chapter.")}</p>`;
    h += L.how.map((s, i) => `<div class="sd-hld"><div class="sd-hld-h"><span class="sd-n">${i + 1}</span><h3>${esc8(s.title)}</h3></div>${(s.text || []).map((p) => `<p>${sdFmt(p)}</p>`).join("")}${s.code ? `<pre class="sd-code">${esc8(s.code)}</pre>` : ""}${s.sim ? sdWatch(s.sim) : ""}</div>`).join("");
  } else if (key === "choose") {
    h += `<p class="sd-lead">There is rarely one right answer. For each question, pick what you would do before you read the options.</p>` + sdChoose(L.choose) + sdTrades(L.tradeoffs);
  } else if (key === "use") {
    const I = L.interview;
    h += `<p class="sd-lead">${sdFmt(I.intro || "How this concept shows up in a system design interview, and how to talk about it.")}</p>`;
    h += `<h3 class="desc-h">When to bring it up</h3>${sdList(I.when)}`;
    if (I.say) h += `<h3 class="desc-h">Say it like a strong candidate</h3><p class="sd-mini">Same idea, two ways to say it. The strong one has a number or a reason.</p><div class="sd-strong">` + I.say.map((x) => `<div class="sd-pair"><p class="weak"><span>Weak</span>${sdFmt(x.weak)}</p><p class="strong"><span>Strong</span>${sdFmt(x.strong)}</p></div>`).join("") + `</div>`;
    if (I.traps) h += `<h3 class="desc-h">Common mistakes</h3>${sdList(I.traps, "traps")}`;
    const rel = (L.related || []).filter((id) => SD_PROBLEMS[id]);
    if (rel.length) h += `<h3 class="desc-h">See it in an interview problem</h3><p class="sd-mini">These problems lean on this concept. Open one to see it inside a whole design.</p><div class="sd-rel">${rel.map((id) => `<button type="button" class="sd-watch" data-rel="${id}">${esc8(SD_PROBLEMS[id].title)}</button>`).join("")}</div>`;
  } else if (key === "check") {
    const Q = L.check, got = Q.map((q, i) => sd.quiz[sd.id + "|" + i]), done = got.filter((v) => v !== void 0).length, right = Q.filter((q, i) => got[i] === q.answer).length;
    h += `<p class="sd-lead">${Q.length} quick questions. Answer from memory, then read why.</p><div class="sd-quiz-score"><span>Answered <b>${done} of ${Q.length}</b></span><span>Right <b>${right}</b></span>${done ? '<button type="button" class="link-btn" data-qz-reset>Start again</button>' : ""}</div>`;
    h += `<ol class="sd-quiz">` + Q.map((q, i) => {
      const pick = got[i], open = pick === void 0;
      return `<li class="${open ? "" : pick === q.answer ? "ok" : "no"}"><p class="sd-quiz-q">${sdFmt(q.q)}</p><div class="sd-quiz-opts">${q.options.map((o, j) => open ? `<button type="button" class="sd-opt-btn" data-qz="${i}" data-a="${j}">${sdFmt(o)}</button>` : `<span class="sd-quiz-o${j === q.answer ? " right" : ""}${j === pick && pick !== q.answer ? " wrong" : ""}">${sdFmt(o)}</span>`).join("")}</div>${open ? "" : `<p class="sd-ask-res ${pick === q.answer ? "ok" : "no"}"><b>${pick === q.answer ? "Right." : "Not quite."}</b> ${sdFmt(q.why)}</p>`}</li>`;
    }).join("") + `</ol>`;
    if (done === Q.length) h += `<div class="sd-done sd-quiz-end"><p>${right === Q.length ? "All right. You have this concept." : `You got ${right} of ${Q.length}. Replay the chapters for the ones you missed, then try again.`}</p></div>`;
  }
  return h;
}
function sdRenderWalk() {
  const P = sdProb(), W = P.walk, key = sdSections()[sd.sec][0];
  document.querySelectorAll("#sd [data-sec]").forEach((b) => b.setAttribute("aria-selected", +b.dataset.sec === sd.sec));
  let h = "";
  if (sdIsC()) h = sdLesson(P, key);
  else h = `<h2 class="sd-jh"><span>Step ${sd.sec + 1} of ${SD_JOURNEY.length}</span>${esc8(SD_JOURNEY[sd.sec][2])}</h2>` + sdJourney(P, W, key);
  const body = $8("#sd-body"), keep = sd.keepScroll;
  body.innerHTML = h;
  if (!keep) body.scrollTop = 0;
  body.querySelectorAll("[data-qz]").forEach((b) => b.onclick = () => {
    const y = body.scrollTop;
    sd.quiz[sd.id + "|" + b.dataset.qz] = +b.dataset.a;
    sd.keepScroll = true;
    sdRenderWalk();
    sd.keepScroll = false;
    body.scrollTop = y;
  });
  body.querySelectorAll("[data-qz-reset]").forEach((b) => b.onclick = () => {
    Object.keys(sd.quiz).forEach((k) => {
      if (k.startsWith(sd.id + "|")) delete sd.quiz[k];
    });
    sdRenderWalk();
  });
  body.querySelectorAll("[data-rel]").forEach((b) => b.onclick = () => sdOpen(b.dataset.rel));
  body.querySelectorAll("[data-deeper]").forEach((b) => b.onclick = () => {
    const d = sdDeeper(b.dataset.deeper);
    if (d) d.go();
  });
  body.querySelectorAll("[data-deep]").forEach((b) => b.onclick = () => {
    const y = body.scrollTop;
    sd.deepPick[sd.id + "|" + b.dataset.deep] = +b.dataset.o;
    sd.keepScroll = true;
    sdRenderWalk();
    sd.keepScroll = false;
    body.scrollTop = y;
  });
  if (!sdIsC()) sdJourneyBind(body);
  body.querySelectorAll("[data-watch]").forEach((b) => b.onclick = () => {
    if (sd.mode !== "watch") {
      sd.mode = "watch";
      sdStop();
      sdRenderProb();
    }
    sdScenario(+b.dataset.watch, true);
    const c = $8("#sd-canvas");
    if (c && innerWidth <= 980) c.scrollIntoView({ behavior: RM6 ? "auto" : "smooth", block: "center" });
  });
}
function sdRestart() {
  sdPause();
  Object.keys(sd.answers).forEach((k) => {
    if (k.startsWith(sd.id + "|" + sd.sim + "|")) delete sd.answers[k];
  });
  sd.pending = 0;
  sdGo(0, false);
}
function sdKeys(e) {
  if (sd.view !== "prob" || e.altKey || e.ctrlKey || e.metaKey) return;
  if (sd.mode === "op" || sd.mode === "play" && (sdProb().play || sdProb().lab)) return;
  if (e.target.closest && e.target.closest("input, textarea, summary")) return;
  if (ar.on) {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      $8("#ar-fw").click();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      $8("#ar-bk").click();
    } else if (e.key === "r" || e.key === "R") $8("#ar-restart").click();
    return;
  }
  if (e.key === "ArrowRight") {
    e.preventDefault();
    sdPause();
    sdGo(sd.k + 1, true);
  } else if (e.key === "ArrowLeft") {
    e.preventDefault();
    $8("#sd-bk").click();
  } else if (e.key === "r" || e.key === "R") {
    sdRestart();
  }
}
window.LR_SD = { open: sdOpen, go: (k) => {
  sdPause();
  sdGo(k, false);
}, list: (cat) => {
  sd.cat = cat;
  sd.view = "list";
  renderDesign();
}, state: () => ({ cat: sd.cat, id: sd.id, sim: sd.sim, k: sd.k, sec: sd.sec, mode: sd.mode }), sec: (k) => {
  sd.sec = k;
  sdRenderWalk();
}, problems: () => Object.keys(SD_PROBLEMS), concepts: () => Object.keys(SD_CONCEPTS), prob: () => sdProb(), port: () => {
  const p = sdPort();
  return { top: p.top, h: p.h };
}, scen: (j) => sdScenario(j, false), mode: (m) => {
  sd.mode = m;
  renderDesign();
} };

// src/js/12a-arch.js
var ar = { on: false, flow: -1, k: 0, play: null, anim: null, tab: 0, sel: null, evo: null, risk: null };
var AR_TABS = [["life", "Request lifecycle"], ["parts", "Components"], ["evo", "How it evolved"], ["why", "Decisions and trade-offs"], ["risk", "Bottlenecks and failures"], ["take", "Interview takeaways"]];
function arStop() {
  if (ar.play) {
    clearInterval(ar.play);
    ar.play = null;
  }
  if (ar.anim) {
    cancelAnimationFrame(ar.anim);
    ar.anim = null;
  }
  arSyncPlay();
}
function arReset() {
  arStop();
  Object.assign(ar, { on: false, flow: -1, k: 0, sel: null, evo: null, risk: null });
}
var arNodes = (P) => Object.fromEntries(P.node.map((n) => [n.id, n]));
function arSeq(P) {
  const js = ar.flow < 0 ? P.sim.map((s, j) => j).filter((j) => !P.sim[j].live) : [ar.flow];
  return js.flatMap((j) => P.sim[j].step.map((st2, i) => [j, i]));
}
function arOpen() {
  if (sdIsC()) return;
  sdPause();
  arStop();
  sd.sel = null;
  Object.assign(ar, { on: true, k: 0, flow: -1, sel: null, evo: null, risk: null });
  arShow();
  const box = $9("#sd-arch");
  if (box) box.scrollIntoView({ block: "nearest", behavior: RM7 ? "auto" : "smooth" });
}
function arShow() {
  const on = ar.on && !sdIsC(), wb = $9("#sd-watchbody"), box = $9("#sd-arch");
  if (!wb || !box) return;
  wb.hidden = on;
  box.hidden = !on;
  if (on) document.querySelectorAll("#sd [data-scen]").forEach((b) => {
    b.setAttribute("aria-pressed", false);
    b.setAttribute("aria-selected", false);
  });
  const c = $9("#sd-arch-chip");
  if (c) {
    c.setAttribute("aria-pressed", on);
    c.setAttribute("aria-selected", on);
  }
  if (on) arRender();
  else box.innerHTML = "";
}
function arRender() {
  const P = sdProb(), A = P.arch || {}, box = $9("#sd-arch");
  box.innerHTML = `
    <div class="ar-intro"><span class="ar-k">Final step</span><h2>Overall architecture and flow</h2><p>${sdFmt(A.solves || P.summary)}</p></div>
    <div class="lr-stagecard sd-stagecard ar-card">
      <div class="ar-flows" role="tablist" aria-label="Flow to replay"><span class="ar-flows-h">Replay</span><button role="tab" data-arflow="-1" aria-selected="${ar.flow < 0}">Every flow, end to end</button>${P.sim.map((s, j) => s.live ? "" : `<button role="tab" data-arflow="${j}" aria-selected="${ar.flow === j}">${esc9(s.title)}</button>`).join("")}</div>
      <div class="sd-canvas" id="ar-canvas"></div>
      <div class="sd-ctl" id="ar-ctl"></div>
    </div>
    <div class="sd-cap" id="ar-cap" aria-live="polite"></div>
    <div class="ar-tabs-wrap"><div class="seg-tabs ar-tabs" role="tablist" aria-label="About the whole design">${AR_TABS.map(([k, t], i) => `<button role="tab" data-artab="${i}" aria-selected="${i === ar.tab}">${t}</button>`).join("")}</div></div>
    <div class="ar-body" id="ar-body"></div>`;
  box.querySelectorAll("[data-arflow]").forEach((b) => b.onclick = () => {
    arStop();
    ar.flow = +b.dataset.arflow;
    ar.k = 0;
    box.querySelectorAll("[data-arflow]").forEach((x) => x.setAttribute("aria-selected", x === b));
    arGo(0, false);
    if (AR_TABS[ar.tab][0] === "life") arTab();
  });
  box.querySelectorAll("[data-artab]").forEach((b) => b.onclick = () => {
    ar.tab = +b.dataset.artab;
    arTab();
  });
  ar.bar = lrSteps3($9("#ar-ctl"), {
    id: "ar",
    next() {
      arStop();
      arGo(ar.k + 1, true);
    },
    back() {
      arStop();
      arGo(ar.k - 1, false);
    },
    restart() {
      arStop();
      arGo(0, false);
    },
    play() {
      ar.play ? arStop() : arPlay();
    },
    jump(k) {
      arStop();
      arGo(k, k === ar.k + 1);
    }
  });
  arGo(ar.k, false);
  arTab();
}
function arPlay() {
  const n = arSeq(sdProb()).length;
  ar.evo = null;
  ar.risk = null;
  if (ar.k >= n) arGo(0, false);
  arGo(ar.k + 1, true);
  ar.play = setInterval(() => {
    if (ar.k >= arSeq(sdProb()).length) return arStop();
    arGo(ar.k + 1, true);
  }, RM7 ? 2600 : 2400);
  arSyncPlay();
}
function arSyncPlay() {
  if (!ar.bar || !ar.bar.el.isConnected) return;
  const seq = arSeq(sdProb()), n = seq.length, flows = new Set(seq.map((x) => x[0])).size;
  ar.bar.sync({ k: ar.k, n, zero: true, playing: !!ar.play, total: `${n} steps${flows > 1 ? ` in ${flows} flows` : ""}` });
}
function arGo(k, animate) {
  const P = sdProb(), seq = arSeq(P), n = seq.length;
  k = Math.max(0, Math.min(n, k));
  ar.k = k;
  if (ar.anim) {
    cancelAnimationFrame(ar.anim);
    ar.anim = null;
  }
  if (k) {
    ar.evo = null;
    ar.risk = null;
  }
  const cur = k ? seq[k - 1] : null;
  arDraw(cur, animate && !RM7);
  arCaption(P, seq, cur);
  arSyncPlay();
  document.querySelectorAll("#ar-body [data-ark]").forEach((b) => b.closest("li").className = +b.dataset.ark < k ? "done" : +b.dataset.ark === k ? "on" : "");
}
function arEvolution(P) {
  const N = arNodes(P), seen = /* @__PURE__ */ new Set(), out = [];
  const partsOf = (S) => [...S.start || [], ...S.step.flatMap((st2) => [st2.from, st2.to, st2.who, ...st2.add || [], ...Object.keys(st2.data || {}), ...st2.down || []])].filter((id) => id && N[id]);
  P.walk.hld.forEach((h) => {
    const j = h.sim ? P.sim.findIndex((s) => s.id === h.sim) : -1, add = [];
    if (j >= 0) partsOf(P.sim[j]).forEach((id) => {
      if (!seen.has(id)) {
        seen.add(id);
        add.push(id);
      }
    });
    out.push({ title: h.title, text: (h.text || [])[0] || "", sim: j, add });
  });
  const rest = P.node.map((n) => n.id).filter((id) => !seen.has(id));
  if (rest.length) {
    const j = P.sim.findIndex((S) => !S.live && partsOf(S).some((id) => rest.includes(id)));
    out.push({ title: "The remaining parts", text: "These parts come in with the other scenarios, once the core requirements work.", sim: j, add: rest });
  }
  return out;
}
function arTraffic(P, a, b) {
  const fw = /* @__PURE__ */ new Set(), bw = /* @__PURE__ */ new Set();
  P.sim.forEach((S) => S.live || S.step.forEach((st2) => {
    if (!st2.msg) return;
    const m = String(st2.msg).replace(/[`*]/g, "");
    if (st2.from === a && st2.to === b) fw.add(m);
    else if (st2.from === b && st2.to === a) bw.add(m);
  }));
  return { fw: [...fw], bw: [...bw] };
}
function arStyle(N, a, b) {
  const k = [N[a].kind, N[b].kind];
  if (k.some((x) => x === "queue" || x === "stream")) return ["Asynchronous", "the sender leaves a message and moves on; the reader takes it when it is ready"];
  if (k.includes("ext")) return ["Outside call", "a call to a service we do not run, over the internet"];
  if (k.some((x) => x === "cache" || x === "db" || x === "store" || x === "search")) return ["Read or write", "a direct read or write where the data lives"];
  return ["Request and response", "the caller waits for the answer"];
}
var arFlowsOf = (P, id) => P.sim.filter((S) => !S.live && S.step.some((st2) => st2.from === id || st2.to === id || st2.who === id));
function arDraw(cur, animate) {
  sdUseScale(sdProb());
  const P = sdProb(), N = arNodes(P), c = $9("#ar-canvas");
  if (!c) return;
  let S = null, st2 = null, state = { used: /* @__PURE__ */ new Map(), data: {}, down: /* @__PURE__ */ new Set(), cut: /* @__PURE__ */ new Set() };
  if (cur) {
    S = P.sim[cur[0]];
    st2 = S.step[cur[1]];
    state = sdState(S, cur[1] + 1);
  }
  let have = null, fresh = /* @__PURE__ */ new Set(), evoT = "";
  if (ar.evo !== null) {
    const E = arEvolution(P);
    have = new Set(E.slice(0, ar.evo + 1).flatMap((e) => e.add));
    fresh = new Set(E[ar.evo].add);
    evoT = `Stage ${ar.evo + 1} of ${E.length}: ${E[ar.evo].title}`;
  }
  const risk = ar.risk !== null && P.arch && P.arch.risk ? P.arch.risk[ar.risk] : null;
  const activeEdge = st2 && st2.to && st2.from !== st2.to ? sdKey(st2.from, st2.to) : null;
  const hot = new Set(st2 ? [st2.from, st2.to].filter(Boolean) : []);
  let fly = null;
  let h = `<svg class="sd-svg" viewBox="${sdViewBox()}" role="img" aria-label="The whole architecture of ${esc9(P.title)}"><defs><marker id="ar-ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" class="sd-ahd"/></marker><radialGradient id="ar-orb" cx="35%" cy="32%" r="70%"><stop offset="0" class="sd-o0"/><stop offset=".45" class="sd-o1"/><stop offset="1" class="sd-o2"/></radialGradient></defs>${sdFloor("ar-fl")}`;
  P.edge.forEach(([a, b]) => {
    const key = sdKey(a, b), off = have && !(have.has(a) && have.has(b)), w = sdWire(N[a], N[b]);
    const cls = off ? "faint" : state.cut.has(key) ? "cut" : key === activeEdge ? "on" : state.used.has(key) ? "used" : "";
    h += `<path class="sd-pipe ${cls}" d="${w.d}"/><path class="sd-edge ${cls}" d="${w.d}"/>`;
    if (cls === "cut") {
      const m = w.at(0.5);
      h += `<g class="sd-break" transform="translate(${m.x},${m.y})"><circle r="13"/><path d="M-5 -5L5 5M5 -5L-5 5"/></g>`;
    }
  });
  P.node.forEach((n) => {
    const off = have && !have.has(n.id), isDown = state.down.has(n.id) || risk && risk.kind === "failure" && risk.node === n.id;
    const cls = [off ? "faint" : "", hot.has(n.id) ? "hot" : "", isDown ? "down" : "", ar.sel === n.id || risk && risk.node === n.id ? "sel" : "", fresh.has(n.id) ? "ar-new" : "", n.kind === "ext" ? "ext" : ""].join(" ");
    h += `<g class="sd-node k-${n.kind} ${cls}" data-node="${n.id}" tabindex="0" role="button" aria-label="${esc9(n.label)}, ${esc9(SD_KIND[n.kind] || n.kind)}. Inspect">${sdBlock(n)}<g class="sd-top">${sdFace(n)}</g>${isDown ? `<g class="sd-downmark" transform="translate(${n.x - NW / 2 + SD_ART_S - 4},${n.y - NH / 2 + 2})"><circle r="11"/><path d="M-4.5 -4.5L4.5 4.5M4.5 -4.5L-4.5 4.5"/></g>` : ""}</g>`;
  });
  const dataBoxes = [];
  if (cur) P.node.forEach((n) => {
    if (!state.data[n.id]) return;
    const t = sdDataTag(n, state.data[n.id], !!(st2 && st2.data && n.id in st2.data));
    dataBoxes.push(t.box);
    h += t.svg;
  });
  if (st2) {
    const A = N[st2.from], B = st2.to ? N[st2.to] : null;
    if (B && st2.from !== st2.to) {
      const w = sdWire(A, B), p = w.at(0), vert = Math.abs(B.x - A.x) < Math.abs(B.y - A.y) * 0.6;
      const spot = sdChipSpot(w, st2.msg || "", vert, N, null, dataBoxes), m = spot.at;
      h += `<path class="sd-flow" d="${w.d}" marker-end="url(#ar-ah)"/>`;
      h += `<g class="sd-work" id="ar-chip" transform="translate(${animate ? p.x : m.x},${animate ? p.y : m.y})">${sdTag(st2.msg, spot.dir, spot.side)}</g>`;
      if (animate) h += `<circle class="sd-dot rig-pkt" id="ar-pkt" r="6" cx="${p.x}" cy="${p.y}"/>`;
      fly = Object.assign({ rest: spot.t }, w);
    } else if (st2.msg) h += `<g class="sd-work${animate ? " pop" : ""}" transform="translate(${A.x},${A.y - SD_WORK})">${sdTag(st2.msg, 0)}</g>`;
  }
  h += `</svg>`;
  const flowMs = cur ? sdTotal(S, cur[1] + 1) : 0;
  const badge = evoT ? `<div class="sd-whole ar-badge-evo">${esc9(evoT)}</div>` : risk ? `<div class="sd-whole">${risk.kind === "failure" ? "Failure" : "Bottleneck"}: ${esc9(sdLabel(risk.node))}</div>` : `<div class="sd-whole">The whole architecture</div>`;
  c.innerHTML = `<div class="sd-stage">${h}</div><div class="sd-note ar-note" id="ar-note"${ar.sel ? "" : " hidden"}></div><div class="sd-clock" aria-live="off">${cur ? `<b>${sdMsFmt(flowMs)}</b> into this flow` : `${P.node.length} parts, ${P.edge.length} links`}</div>${badge}<p class="sd-hint">Click any part to inspect it: what it does, who it talks to, and what happens if it fails.</p>`;
  sdFit(c);
  if (fly) arFly(fly);
  if (cur && c.scrollWidth > c.clientWidth + 4) {
    const a = N[st2.from], z = st2.to ? N[st2.to] : a, mid = (a.x + z.x) / 2 / SD_W * c.scrollWidth;
    c.scrollTo({ left: Math.max(0, mid - c.clientWidth / 2), behavior: animate ? "smooth" : "auto" });
  }
  c.querySelectorAll("[data-node]").forEach((g) => {
    const f = () => {
      ar.sel = ar.sel === g.dataset.node ? null : g.dataset.node;
      arDraw(cur, false);
    };
    g.onclick = f;
    g.onkeydown = (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        f();
      }
    };
  });
  if (ar.sel && N[ar.sel]) {
    $9("#ar-note").innerHTML = arNote(P, ar.sel);
    const x = $9("#ar-note-x");
    if (x) x.onclick = () => {
      ar.sel = null;
      arDraw(cur, false);
    };
  }
}
function arFly(w) {
  const g = $9("#ar-pkt"), chip = $9("#ar-chip");
  if (!g) return;
  const t0 = performance.now(), D = 1100;
  const tick = (t) => {
    const k = Math.min(1, (t - t0) / D), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2, at = w.at(e);
    g.setAttribute("cx", at.x);
    g.setAttribute("cy", at.y);
    if (chip) {
      const c = w.at(Math.min(e * 2, 1) * (w.rest || 0.5));
      chip.setAttribute("transform", `translate(${c.x},${c.y})`);
    }
    if (k < 1) ar.anim = requestAnimationFrame(tick);
    else {
      ar.anim = null;
      g.classList.add("gone");
    }
  };
  ar.anim = requestAnimationFrame(tick);
}
function arNote(P, id) {
  const N = arNodes(P), n = N[id];
  const links = P.edge.filter((e) => e.includes(id)).map(([a, b]) => {
    const o = a === id ? b : a, t = arTraffic(P, id, o);
    return `<li><b>${esc9(N[o].label)}</b>${[...t.fw.map((m) => "→ " + m), ...t.bw.map((m) => "← " + m)].slice(0, 3).map((m) => ` <code>${esc9(m)}</code>`).join("")}</li>`;
  }).join("");
  const flows = arFlowsOf(P, id).map((S) => esc9(S.title)).join(", ");
  const risks = ((P.arch || {}).risk || []).filter((r) => r.node === id).map((r) => `<p class="ar-note-risk"><b>${r.kind === "failure" ? "If it fails" : "Under load"}:</b> ${sdFmt(r.then)}</p>`).join("");
  return `<div class="sd-note-h"><b>${esc9(n.label)}</b><span>${esc9(SD_KIND[n.kind] || n.kind)}</span><button type="button" class="link-btn" id="ar-note-x" aria-label="Close">Close</button></div><p>${sdFmt(n.note || "")}</p>${n.tools ? `<p class="sd-note-tools"><b>Real tools:</b> ${esc9(n.tools)}</p>` : ""}${links ? `<p class="ar-note-h">Talks to</p><ul class="ar-note-l">${links}</ul>` : ""}${flows ? `<p class="ar-note-f"><b>Used in:</b> ${flows}</p>` : ""}${risks}`;
}
function arCaption(P, seq, cur) {
  const cap = $9("#ar-cap"), flows = [...new Set(seq.map((x) => x[0]))];
  if (!cur) {
    cap.innerHTML = `<div class="sd-count">The finished design · ${P.node.length} parts · ${P.edge.length} connections · ${flows.length} flow${flows.length > 1 ? "s" : ""}</div><p>Every scenario you stepped through now runs on one board, with every part in place. Press <b>${ar.flow < 0 ? "Play" : "Start"}</b> to replay ${ar.flow < 0 ? "each flow end to end, one after another" : "this flow"}, pause at any point, and click a part to inspect it.</p><div class="ar-problem"><b>The problem it solves</b><p>${sdFmt(P.summary)}</p></div>`;
    return;
  }
  const [j, i] = cur, S = P.sim[j], st2 = S.step[i], t = sdTime(st2), last = i === S.step.length - 1, end = ar.k === seq.length;
  let h = `<div class="sd-count">${flows.length > 1 ? `Flow ${flows.indexOf(j) + 1} of ${flows.length}: ` : ""}${esc9(S.title)} · step ${i + 1} of ${S.step.length} · <span class="sd-hop">${esc9(sdLabel(st2.from))}${st2.to && st2.to !== st2.from ? " → " + esc9(sdLabel(st2.to)) : ""}</span></div>`;
  if (st2.talk) h += `<p class="sd-talk"><b>${esc9(sdLabel(st2.who || st2.from))}:</b> ${sdFmt(st2.talk)}</p>`;
  h += `<p>${sdFmt(st2.say)}</p>`;
  h += `<div class="sd-facts"><div class="sd-fact"><span class="sd-fact-h">Time</span><span>${t.wait ? `<b>waits ${esc9(t.wait)}</b>, not counted` : `<b>about ${sdMsFmt(t.ms)}</b>${t.why ? `: ${esc9(t.why)}` : ""}`}</span><span class="sd-tot">This flow so far <b>${sdMsFmt(sdTotal(S, i + 1))}</b></span></div></div>`;
  if (last) h += `<div class="sd-done"><p>${sdFmt(S.outro || "That is the end of this flow.")}</p></div>`;
  if (end) {
    const A = P.arch || {};
    h += `<div class="ar-end"><p><b>That is the whole system, working end to end.</b> ${sdFmt(A.solves || "")}</p><div class="sd-nextrow"><button type="button" class="btn" data-artab-go="4">Where it can break</button><button type="button" class="btn" data-artab-go="5">Interview takeaways →</button></div>${chLessonCta("problem", sd.id)}</div>`;
  }
  cap.innerHTML = h;
  chCtaBind(cap);
  cap.querySelectorAll("[data-artab-go]").forEach((b) => b.onclick = () => {
    ar.tab = +b.dataset.artabGo;
    arTab();
    const t2 = $9(".ar-tabs-wrap");
    if (t2) t2.scrollIntoView({ block: "start", behavior: RM7 ? "auto" : "smooth" });
  });
}
function arTab() {
  const P = sdProb(), W = P.walk, A = P.arch || {}, N = arNodes(P), key = AR_TABS[ar.tab][0], body = $9("#ar-body");
  if (!body) return;
  document.querySelectorAll("#sd-arch [data-artab]").forEach((b) => b.setAttribute("aria-selected", +b.dataset.artab === ar.tab));
  let h = "";
  if (key === "life") {
    const seq = arSeq(P);
    let K = 0;
    h += `<p class="sd-lead">The complete request lifecycle, hop by hop. Click any step to see it on the board.</p>`;
    [...new Set(seq.map((x) => x[0]))].forEach((j, f) => {
      const S = P.sim[j];
      h += `<h3 class="desc-h ar-life-h">${ar.flow < 0 ? `<span class="sd-n">${f + 1}</span>` : ""}${esc9(S.title)}<span>about ${sdMsFmt(sdTotal(S, S.step.length))}</span></h3>${S.intro ? `<p class="sd-mini">${sdFmt(S.intro)}</p>` : ""}<ol class="ar-life">` + S.step.map((st2, i) => {
        K++;
        return `<li class="${K < ar.k ? "done" : K === ar.k ? "on" : ""}"><button type="button" data-ark="${K}"><span class="ar-life-n">${i + 1}</span><span class="ar-life-hop">${esc9(sdLabel(st2.from))}${st2.to && st2.to !== st2.from ? " → " + esc9(sdLabel(st2.to)) : ""}${st2.msg ? ` <code>${esc9(String(st2.msg).replace(/[`*]/g, ""))}</code>` : ""}</span><span class="ar-life-say">${sdFmt(st2.say)}</span></button></li>`;
      }).join("") + `</ol>`;
    });
  } else if (key === "parts") {
    h += `<p class="sd-lead">Every part of the design, what it is responsible for, and who it talks to. Press a part to find it on the board.</p><div class="ar-parts">` + P.node.map((n) => {
      const nb = P.edge.filter((e) => e.includes(n.id)).map(([a, b]) => a === n.id ? b : a);
      return `<button type="button" class="ar-part${ar.sel === n.id ? " on" : ""}" data-arsel="${n.id}"><span class="ar-part-h"><span class="sd-cico k-${esc9(n.kind)}" aria-hidden="true">${sdIcon(n.kind)}</span><span><b>${esc9(n.label)}</b><span class="ar-part-k">${esc9(SD_KIND[n.kind] || n.kind)}</span></span></span><span class="ar-part-p">${sdFmt(n.note || "")}</span>${n.tools ? `<span class="ar-part-t"><b>Real tools:</b> ${esc9(n.tools)}</span>` : ""}${nb.length ? `<span class="ar-part-t"><b>Talks to:</b> ${nb.map((o) => esc9(N[o].label)).join(", ")}</span>` : ""}</button>`;
    }).join("") + `</div>`;
    h += `<h3 class="desc-h">How the parts communicate</h3><p class="sd-mini">Each connection on the board, the way it talks, and what the scenarios sent across it.</p><div class="sd-tbl-wrap"><table class="sd-tbl ar-links"><thead><tr><th>Between</th><th>How</th><th>What crosses it</th></tr></thead><tbody>` + P.edge.map(([a, b]) => {
      const [how, why] = arStyle(N, a, b), t = arTraffic(P, a, b), msgs = [...t.fw.map((m) => "→ " + m), ...t.bw.map((m) => "← " + m)].slice(0, 4);
      return `<tr><th scope="row">${esc9(N[a].label)} <span class="ar-dash">and</span> ${esc9(N[b].label)}</th><td><b>${how}</b><span class="ar-how">${why}</span></td><td>${msgs.length ? msgs.map((m) => `<code>${esc9(m)}</code>`).join(" ") : '<span class="ar-how">set up but not used in these scenarios</span>'}</td></tr>`;
    }).join("") + `</tbody></table></div>`;
  } else if (key === "evo") {
    const E = arEvolution(P), have = [];
    h += `<p class="sd-lead">The design did not appear all at once. Each stage answers one requirement and adds only the parts it needs. Press a stage to see the board at that point.</p><div class="ar-problem"><b>Where it started</b><p>${sdFmt(P.summary)}</p></div><ol class="ar-evo">` + E.map((e, i) => {
      have.push(...e.add);
      return `<li class="${ar.evo === i ? "on" : ""}"><div class="ar-evo-h"><span class="sd-n">${i + 1}</span><h3>${esc9(e.title)}</h3></div>${e.text ? `<p>${sdFmt(e.text)}</p>` : ""}<p class="ar-adds">${e.add.length ? `<span>Adds</span>${e.add.map((id) => `<b>${esc9(N[id].label)}</b>`).join("")}` : "<span>No new parts</span>this stage changes how the parts already on the board work together."}</p><div class="ar-evo-b"><button type="button" class="sd-watch" data-arevo="${i}">Show the board at stage ${i + 1} (${have.length} part${have.length === 1 ? "" : "s"})</button>${e.sim >= 0 ? `<button type="button" class="link-btn" data-arwatch="${e.sim}">Watch: ${esc9(P.sim[e.sim].title)}</button>` : ""}</div></li>`;
    }).join("") + `<li class="ar-evo-end${ar.evo === null ? " on" : ""}"><div class="ar-evo-h"><span class="sd-n">✓</span><h3>The finished design</h3></div><p>${sdFmt(A.solves || "")}</p><div class="ar-evo-b"><button type="button" class="sd-watch" data-arevo="-1">Show the whole design (${P.node.length} parts)</button></div></li></ol>`;
  } else if (key === "why") {
    h += `<p class="sd-lead">The decisions that shaped this design: for each hard question, the option a strong candidate picks.</p>`;
    h += (W.deep || []).map((d, i) => {
      const best = d.option.reduce((b, o) => SD_GRADE[o.grade] > SD_GRADE[b.grade] ? o : b, d.option[0]), first = (String(best.text).match(/^[\s\S]*?[.!?](?=\s|$)/) || [best.text])[0];
      return `<div class="ar-dec"><p class="ar-dec-q"><span class="sd-n">${i + 1}</span>${sdFmt(d.q)}</p><p class="ar-dec-a"><span class="sd-grade ok">We pick</span><b>${esc9(best.name)}</b></p><p>${sdFmt(first)}</p></div>`;
    }).join("");
    h += sdTrades(W.tradeoffs);
  } else if (key === "risk") {
    const R = (A.risk || []).map((r, i) => [r, i]);
    h += `<p class="sd-lead">Where this design strains under load, and what happens when a part fails. Press Show to see the part on the board.</p>`;
    [["bottleneck", "Bottlenecks", "How we handle it"], ["failure", "Failure scenarios", "What happens"]].forEach(([kind, title, then]) => {
      const L = R.filter(([r]) => r.kind === kind);
      if (!L.length) return;
      h += `<h3 class="desc-h">${title}</h3><div class="ar-risks">` + L.map(([r, i]) => `<div class="ar-risk ${kind}${ar.risk === i ? " on" : ""}"><div class="ar-risk-h"><span class="ar-tag">${kind === "failure" ? "Failure" : "Bottleneck"}</span><b>${esc9(sdLabel(r.node))}</b><button type="button" class="link-btn" data-arrisk="${i}">${ar.risk === i ? "Shown on the board" : "Show"}</button></div><p>${sdFmt(r.what)}</p><p class="ar-then"><b>${then}:</b> ${sdFmt(r.then)}</p></div>`).join("") + `</div>`;
    });
  } else if (key === "take") {
    h += `<p class="sd-lead">What to say about this design in the interview. Each one is a point an interviewer listens for.</p><ol class="ar-take">${(A.takeaways || []).map((t) => `<li>${sdFmt(t)}</li>`).join("")}</ol>`;
    if (A.solves) h += `<div class="ar-problem"><b>Say it in one breath</b><p>${sdFmt(A.solves)}</p></div>`;
    h += chLessonCta("problem", sd.id);
  }
  body.innerHTML = h;
  chCtaBind(body);
  const toBoard = () => {
    const c = $9("#ar-canvas");
    if (c) c.scrollIntoView({ block: "nearest", behavior: RM7 ? "auto" : "smooth" });
  };
  const cur = () => {
    const seq = arSeq(P);
    return ar.k ? seq[ar.k - 1] : null;
  };
  body.querySelectorAll("[data-ark]").forEach((b) => b.onclick = () => {
    arStop();
    arGo(+b.dataset.ark, true);
    toBoard();
  });
  body.querySelectorAll("[data-arsel]").forEach((b) => b.onclick = () => {
    ar.sel = b.dataset.arsel;
    arDraw(cur(), false);
    body.querySelectorAll("[data-arsel]").forEach((x) => x.classList.toggle("on", x === b));
    toBoard();
  });
  body.querySelectorAll("[data-arevo]").forEach((b) => b.onclick = () => {
    arStop();
    const v = +b.dataset.arevo;
    ar.k = 0;
    ar.risk = null;
    ar.evo = v < 0 ? null : v;
    arGo(0, false);
    ar.evo = v < 0 ? null : v;
    arDraw(null, false);
    arTab();
    toBoard();
  });
  body.querySelectorAll("[data-arrisk]").forEach((b) => b.onclick = () => {
    arStop();
    const v = +b.dataset.arrisk;
    ar.k = 0;
    ar.evo = null;
    arGo(0, false);
    ar.risk = v;
    ar.sel = P.arch.risk[v].node;
    arDraw(null, false);
    arTab();
    toBoard();
  });
  body.querySelectorAll("[data-arwatch]").forEach((b) => b.onclick = () => sdScenario(+b.dataset.arwatch, true));
}

export {
  SD_PROBLEMS,
  SD_KIND,
  SD_RIG,
  PL_CAP,
  PL_MS,
  PL_COST,
  chSaved,
  chLessonCta,
  chCtaBind,
  chTopBtn,
  ar,
  AR_TABS,
  arStop,
  arReset,
  arNodes,
  arSeq,
  arOpen,
  arShow,
  arRender,
  arPlay,
  arSyncPlay,
  arGo,
  arEvolution,
  arTraffic,
  arStyle,
  arFlowsOf,
  arDraw,
  arFly,
  arNote,
  arCaption,
  arTab,
  SD_CONCEPTS,
  sdUI,
  sdDrawerHtml,
  sdDrawerList,
  sdTopics,
  sdApplyUI,
  sdSetPanel,
  sdSetFocus,
  sdRefit,
  sdWireFocus,
  SD_JOURNEY,
  sdJKey,
  sdJDefended,
  sdJGoals,
  sdJFailSims,
  sdJourney,
  sdJourneyBind,
  EVO_W,
  EVO_H,
  EVO_USERS,
  EVO_OK,
  evN,
  evU,
  evDB,
  evZoned,
  evServices,
  evRegions,
  EVO_STAGES,
  evo,
  evDesign,
  evSolve,
  evCost,
  evHeld,
  evCeiling,
  evWhy,
  evUsers,
  evUsersS,
  evStart,
  EVO_MIN,
  EVO_MAX,
  evStop,
  evOpen,
  evHalt,
  evSync,
  evGo,
  evMount,
  evControls,
  evUpdate,
  evGuide,
  sdDeckNext,
  sdNextDeck,
  AI_CATALOG,
  AI_CONCEPT_CATALOG,
  AI_GPUS,
  AI_MODELS,
  AI_MEM_USE,
  AI_BW_EFF,
  AI_MFU,
  AI_MAX_BATCH,
  AI_STATIC_CTX,
  aiKvPerToken,
  aiServe,
  aiFmt,
  AI_SEEN_KEY,
  aiSeen,
  aiLessons,
  aiOpenDeck,
  aiLive,
  AI_SHARD,
  AI_VEC_RAM,
  AI_VEC_META,
  AI_VEC_BUSY,
  AI_VEC_BOOK,
  AI_VEC_BW,
  AI_VEC_NET,
  AI_ENCODERS,
  AI_ENC_MFU,
  AI_QUERY_TOKENS,
  AI_ENC_WAIT,
  aiVector,
  aiEmbed,
  aiRerank,
  AI_LORA_SLOW,
  AI_LORA_MATS,
  aiGuard,
  aiLora,
  PL_TICK,
  PL_KEEP,
  pl,
  plCfg,
  plNodes,
  plSet,
  plReset,
  plCacheLabel,
  plInvolved,
  plModel,
  plFmt,
  plSlider,
  plUnslider,
  plRender,
  plBadgeY,
  plDrawDiagram,
  plDiagram,
  plDots,
  plTick,
  plBoxes,
  plBox,
  plVictim,
  plChaos,
  plSpark,
  plCharts,
  plGoalMet,
  plGoals,
  plSay,
  plNarrate,
  plStart,
  plStop,
  OP_BEATS,
  OPS,
  OP_LABS,
  op,
  opSave,
  opStop,
  opHas,
  opMixQ,
  opFmtS,
  opStart,
  opDraw,
  opUnlocked,
  opControls,
  opTick,
  opUpdate,
  opMark,
  opCelebrate,
  opChart,
  opTrack,
  opBeat,
  opBeatLive,
  opNextConcept,
  opLbToggle,
  opGauss,
  OP_K,
  OP_ZIPF,
  opDbInit,
  OP_DB_MODEL,
  opDbLayout,
  opDbSolve,
  opDbTick,
  opDbKill,
  OP_DB_NUMS,
  OP_DB_CTL,
  opDbSay,
  SD_CATALOG,
  SD_PSTAGES,
  SD_STAGES,
  SD_CONCEPT_CATALOG,
  AI_PSTAGES,
  AI_STAGES,
  sd,
  SD_GRADE,
  SD_MOVED,
  sdId,
  SD_CSECTIONS,
  sdIsC,
  sdSections,
  SD_DECKS,
  sdD,
  sdDeckOf,
  sdDeckTab,
  sdCatalog,
  sdStore,
  SD_W,
  SD_H,
  NW,
  NH,
  SD_DEPTH,
  SD_SCALE,
  SD_LBL,
  SD_DATA,
  SD_WORK,
  SD_HALF,
  SD_TOP,
  SD_BOT,
  SD_Y0,
  SD_VH,
  SD_F,
  sdFloorOf,
  sdUseScale,
  sdDataTag,
  sdDataY,
  sdViewBox,
  sdMinH,
  SD_MIN,
  sdGear,
  SD_ART,
  sdWrap,
  SD_ART_S,
  sdRigTint,
  sdGlyph,
  sdIcon,
  sdFace,
  sdFit,
  sdRx,
  sdResizeT,
  sdFmt,
  sdProb,
  sdStop,
  sdNeeds,
  renderDesign,
  designDraw,
  sdP,
  sdDone,
  sdWatched,
  sdUpNext,
  sdNextCard,
  sdOpenSt,
  sdStageList,
  sdProblemList,
  sdConceptList,
  sdOpen,
  sdOpenNow,
  sdRenderProb,
  sdScenario,
  sdPlay,
  sdPause,
  sdSyncPlay,
  sdState,
  sdKey,
  sdTime,
  sdMsFmt,
  sdTotal,
  sdToolsFor,
  sdLiveLayout,
  sdAkey,
  sdGo,
  sdNextUp,
  sdFacts,
  sdBudget,
  sdReveal,
  sdStatsMost,
  sdStatsHold,
  sdStatsPlace,
  sdBubbled,
  sdBar,
  sdAsks,
  sdAsk,
  sdHeldLine,
  sdAskResult,
  sdWords,
  sdLabel,
  sdClip,
  sdShape,
  sdFloor,
  sdBlock,
  sdWire,
  sdDraw,
  sdStepView,
  sdPort,
  sdSizeStepView,
  sdFitKey,
  sdFitBoard,
  sdBB,
  sdLblBB,
  sdPartBB,
  sdUnion,
  SD_NEAR,
  sdZoom,
  sdGlide,
  sdCamera,
  sdStatsHtml,
  SD_WF,
  sdWfKind,
  sdWfMount,
  sdWaterfall,
  SD_TAGW,
  sdTagLines,
  sdTag,
  sdTagBox,
  sdNodeBox,
  sdOverlap,
  sdChipSpot,
  sdBubble,
  sdFly,
  sdList,
  sdWatch,
  sdChoose,
  sdTrades,
  sdDeeper,
  sdLinks,
  sdLesson,
  sdRenderWalk,
  sdRestart,
  sdKeys,
  kRand,
  kPlay,
  kFleet,
  kStats,
  kThin,
  kGate,
  kOpen,
  kKeep,
  kDots,
  kSpots,
  kAt,
  kPart,
  kLoad,
  kN,
  kMs,
  kPct,
  kRow,
  kBars,
  kCurve,
  kGrow,
  kCards,
  kBusyCard,
  kFailCard,
  kDiff,
  kP99,
  kBusyOut,
  kFail,
  kPopular,
  kWater,
  SD_LIVE,
  stStop,
  stOn,
  stCfg,
  stMount,
  stSet,
  stShow,
  stWords,
  stOperate
};
