# System Design concepts: audit and coverage matrix

Audit of `#/system-design/concepts` and its source (`content/design/concepts/`, labs in `src/js/15*.js`, "Operate it"
labs in `src/js/20-ops.js`, the System Design interview bank `content/interview/system-design.toml`), made on
2026-12-08 against the brief "Complete System Design Concepts and Learning Flow".

Status words:

- **Complete**: covered with chapters, a live simulation, a lesson and a check. Kept as it is.
- **Improve**: the concept exists but is missing depth the brief asks for. The existing lesson is extended (new chapter, lab
  control or lesson section); no new lesson is made.
- **New**: nothing covers it yet. A new concept is written with step-by-step chapters, live traffic, a concept-specific lab
  computed from a stated model, a lesson, a check and interview questions.
- **Link**: the SQL or NoSQL track already teaches it properly on a real engine. The System Design concept links there
  ("Go deeper in Databases") instead of repeating it.

## What the audit found

31 concepts in six stages, each with step-by-step chapters, live traffic ("Run it yourself"), and 26 with a
concept-specific lab; load balancing, caching, replication, sharding and queues also have a guided "Operate it" lab.
The content is generally accurate and in plain words. Specific findings:

| Finding | Where | Fix |
| --- | --- | --- |
| S3 object size limit stated as 5 TB. Amazon raised it to 50 TB in December 2025. | object-storage (chapter 2 outro, numbers) | Corrected, with the date of the change. |
| "TCP: nothing is lost or arrives out of order" is oversimplified: packets are lost all the time; TCP resends them and delivers bytes in order. | request-lifecycle, Words to know | Reworded. |
| Automatic failover "10 to 60 seconds" is optimistic for managed databases. | replication, numbers | Now "30 seconds to 2 minutes", with what happens to writes in the gap. |
| Database throughput quoted as 5,000 to 20,000 queries a second in one lesson and 10,000 to 50,000 in another. | latency vs databases | Made consistent (indexed simple queries, far fewer for heavy ones). |
| The free preview was "the first four concepts in list order", so any reordering would silently change who can open what. | src/js/07b-access.js | The first 3 are free by the owner's choice (24 Dec 2026); `tests/test_premium_split.py` pins them by id, so a reorder that changes access fails. |
| The list could show unwritten concepts as "Soon". | catalog | The catalog now lists only written concepts; a test checks it. |
| No prerequisites or links to the SQL and NoSQL tracks, which already teach indexes, isolation, replication, quorum and PACELC on real engines. | every lesson | `needs` and `deeper` added; shown as "Builds on" and "Go deeper in Databases". |
| No lessons on the server itself, networking below HTTP, transport protocols, capacity maths, pools, API styles, distributed transactions, cloud infrastructure or deployments. | whole curriculum | New concepts, below. |

## The learning flow

Ten concept stages in the order of the brief, then the architecture evolution track and interview preparation:

1. Servers and networks
2. Requests and communication
3. Capacity and performance
4. Scaling and traffic
5. Databases and storage
6. Distributed systems
7. Asynchronous and real-time
8. Application architecture
9. Reliability and security
10. Cloud infrastructure
11. From One Server to Millions of Users (its own track)
12. Interview preparation (the Interview section's System Design topic and mock interview)

"The life of a request" stays first: it is the one-page overview of the whole path that every later lesson zooms into,
and it is part of the free preview. Lesson ids and URLs do not change, so progress, bookmarks and links carry over.
The free preview stays exactly: the life of a request, DNS, HTTP and APIs, latency and estimates, and the URL shortener
problem.

## Progress

| Batch | What | State |
| --- | --- | --- |
| 1 | Audit, corrections, ten-stage flow, prerequisites, links to SQL and NoSQL | Done |
| 2 | Server and networking foundations: 10 new concepts with labs, load-balancing chapters, 36 interview questions | Done |
| 3 | Five request journeys: one concept with five two-way chapters, optional parts marked on the diagram, a journey lab, 4 interview questions | Done |
| 4 | Distributed systems, async flows and application architecture: 12 new concepts with labs (consistency models, Raft, service discovery, 2PC, sagas, outbox and CDC, delivery guarantees, backpressure, job scheduling, resharding, CQRS, event sourcing), new chapters on cache stampedes, consumer-group rebalancing and rate-limiting algorithms, modular monolith, 36 interview questions | Done |
| 5 | Reliability, security and cloud: 13 new concepts with labs (SLOs, disaster recovery, network security, authorization, multi-tenancy, zones and regions, multi-region, containers, Kubernetes, autoscaling, serverless, deployments, cost; serverless prices are AWS us-east-1 list prices checked 2026-12-08), 39 interview questions | Done |
| 6 | From One Server to Millions of Users: 17 stages at `#/system-design/evolution` on the playground's traffic model, each with a live ceiling and bottleneck found by bisection, a traffic slider, five break-it switches (server, app server, cache, zone, region) and links to the concepts | Done |
| 7 | Concept round in the System Design mock interview (a bank question on a concept the design leans on, follow-up chosen from the missed points, scored as "Concept knowledge"); Tony indexes the 17 evolution stages; completion report | Done |

## Coverage matrix

### Server and networking foundations

| Topic | Status | Where |
| --- | --- | --- |
| Client-server architecture | New | `client-server` |
| Web, application and database servers | New | `client-server` |
| CPU, RAM, disk, processes and threads | New | `inside-a-server` |
| How servers process concurrent requests | New | `inside-a-server` (thread pools vs event loop) |
| Networking, IP addresses, ports, sockets, packets | New | `networking` |
| TCP, UDP, QUIC and TLS | New | `transport` |
| HTTP/1.1, HTTP/2, HTTP/3 | New | `http-versions` |
| Forward and reverse proxies | New | `proxies` |
| Layer 4 and layer 7 load balancing | Improve | `load-balancing`: new chapters "Layer 4 or layer 7" and "Deploy without dropping a request" (connection draining) |
| Throughput, concurrency, utilisation | New | `capacity` (Little's law) |
| Capacity management and resource saturation | New | `capacity` |
| Connection pooling | New + Link | `connection-pooling`; database side in SQL `connection-pooling` |
| Stateful and stateless architecture | Complete | `scaling` chapter "Scale out" and `load-balancing` chapter "Who remembers the login?" already teach it; `client-server` and `inside-a-server` add where state lives on one machine. A further chapter would repeat them. |
| Synchronous and asynchronous communication | New | `sync-async` |
| REST, gRPC and GraphQL | New | `api-styles` (REST basics stay in `http-apis`) |

### Distributed systems

| Topic | Status | Where |
| --- | --- | --- |
| Service discovery | New | `service-discovery` |
| Distributed consensus and Raft | New | `raft` |
| Leader election and split brain | New + Complete | `raft` (elections, terms, partitions); leases and fencing stay in `distributed-locks` |
| Quorum reads and writes | Link | NoSQL `quorum`, linked from `cap` and `consistency-models` |
| Consistency models and PACELC | New + Link | `consistency-models`; NoSQL `pacelc` and `consistency` |
| Distributed transactions, two-phase commit | New | `distributed-transactions` |
| Saga pattern and compensation | New | `saga` |
| Transactional outbox | New | `outbox-cdc` |
| Change data capture | New | `outbox-cdc` |
| CQRS | New | `cqrs` |
| Event sourcing | New | `event-sourcing` |
| Message delivery guarantees | New | `delivery-guarantees` |
| Duplicate and out-of-order events | New | `delivery-guarantees` |
| Backpressure and load shedding | New | `backpressure` |
| Distributed job scheduling | New | `job-scheduling` (links the Job scheduler problem) |
| Resharding and data migration | New | `resharding` |

### Production engineering

| Topic | Status | Where |
| --- | --- | --- |
| Availability zones and regions | New | `regions-zones` |
| Multi-region, active-active, active-passive | New | `multi-region` |
| Autoscaling | New | `autoscaling` |
| Rolling, blue-green and canary deployments | New | `deployments` |
| Docker and containers | New | `containers` |
| Kubernetes fundamentals | New | `kubernetes` |
| Serverless | New | `serverless` |
| Disaster recovery, backups and restoration, RPO and RTO | New + Link | `disaster-recovery`; SQL `backup-recovery` |
| Network security, firewalls and WAF | New | `network-security` |
| Authentication and authorization | Complete + New | `auth-sessions` (authentication); `authorization` (roles, policies) |
| IAM and service identities | New | `authorization` |
| Multi-tenant architecture | New | `multi-tenancy` |
| Infrastructure cost optimisation | New | `cost` |
| SLI, SLO, SLA and error budgets | New | `slos` (alerting on burn rate stays in `observability`) |

### Request lifecycle simulations

`request-journeys` sits at the end of stage 7 (Asynchronous and real-time), after caching, queues and real-time, so every
part on its paths has been taught; "The life of a request" stays the first-stage overview. Optional parts (CDN, cache)
carry an "optional" mark on the diagram (`optional = true` on a node).

| Journey | Status | Where |
| --- | --- | --- |
| Read request | Done | `request-journeys` |
| Write request (with outbox) | Done | `request-journeys` |
| Asynchronous request | Done | `request-journeys` |
| Real-time request | Done | `request-journeys` |
| Failed request | Done | `request-journeys` |

### Existing concepts to deepen

| Topic | Status | Where |
| --- | --- | --- |
| Caching patterns and cache stampedes | Improve | `caching` |
| Load-balancing algorithms and connection draining | Improve | `load-balancing` |
| Replication and replication lag | Complete + Link | `replication`; SQL `replication`, `read-replicas`, `failover` |
| Sharding and rebalancing | Improve | `sharding`, plus `resharding` |
| Consistency and distributed transactions | Improve | `cap`, plus the new distributed concepts |
| Kafka consumer groups, ordering and rebalancing | Improve | `pubsub` |
| Rate-limiting algorithms | Improve | `rate-limiting` (leaky bucket, sliding log and counter) |
| Monolith, modular monolith, microservices | Improve | `microservices` |
| Observability and incident investigation | Improve | `observability` |
| Authentication, authorization and service security | Improve + New | `auth-sessions`, `authorization`, `network-security` |
| Indexes, isolation levels, MVCC | Complete + Link | `indexing`, `transactions`; SQL track |

### Architecture evolution and interviews

| Topic | Status | Where |
| --- | --- | --- |
| From One Server to Millions of Users (17 stages) | New | `#/system-design/evolution` (`src/js/12d-evolution.js`), on the same traffic model as the Architecture Playground; checked by `tests/e2e/check_evolution.cjs` |
| Interview questions for every new concept (junior, mid-level, senior, scenario) | New | `content/interview/system-design.toml` |
| Tony and the mock interview use the new questions | New | Tony's knowledge base indexes every concept and question automatically; the System Design mock interview gains a concept round with follow-ups chosen from the points the answer missed |

## Delivery

Pull requests to main, in this order:

1. This audit, the ten-stage flow, prerequisites, database links, the pinned free preview and the corrections above.
2. Server and networking foundations, requests and communication, capacity and performance.
3. The five request journeys.
4. Distributed systems and application architecture, with the improvements to caching, sharding, Kafka, rate limiting and microservices.
5. Reliability, security and cloud infrastructure.
6. From One Server to Millions of Users.
7. Interview round for concepts in the mock interview, and the verified completion report.

Each new concept is only added to the list once it is written and tested, so the site never shows an empty lesson.
