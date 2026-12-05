# System Design: how the problem set was built (provenance record)

Last updated 2026-12-05. This file records where each System Design problem in Learners Room came from and what was
done to make the set our own. It supports the copyright review of December 2026. It is a factual record, not legal
advice, and it does not claim that the content is free of every possible legal issue.

## Why this record exists

The December 2026 review found that our 32 design problems matched, one for one, the 32 problem breakdowns that one
commercial interview-preparation site publishes, and that each problem was labelled "like <product>". The wording we
sampled was our own, but the selection and the labels followed that list. A selection and arrangement can carry its own
protection, so the set was rebuilt to stand on its own.

## What changed

| Area | Before | After |
| --- | --- | --- |
| Problem list | 32 problems, the same 32 as that site | 32 problems: 19 kept, 13 retired, 13 new |
| Overlap with that site's list | 32 of 32 | 19 of 32 (the 19 are design problems taught widely: URL shortener, chat, news feed, rate limiter and so on) |
| Grouping and order | Their order and grouping by difficulty | Our five stages by engineering idea: One service, one store; Work that happens later; Many people, one thing; Data in motion; Serving everyone, everywhere |
| Product labels | "like Bitly", "like Ticketmaster" … on every problem | Removed; problems use generic names only |
| Method | Requirements, entities, API, high-level design, deep dives, timed interview plan, level expectations | Our own ten-step journey (below); the timed plan and level expectations were removed |
| Sample company names in text | Some intros named real products | Generic wording |
| Example domains | A real domain (short.ly) and others | Reserved example domains (lr.example, *.example) |

### Our ten-step journey

Every problem is taught through the same ten steps, built around the live simulation that is the core of Learners Room:
understand the problem; what it must do; estimate the workload; first design; watch requests flow; push the traffic;
improve it; break it (a failure-and-recovery simulation); weigh performance, reliability and cost; defend the final
design. The step names, the order and the "break it" and "defend it" steps are ours.

## Retired problems and where their learners go

Old links, bookmarks, My Plan tasks, Coach history and "continue" all open the closest new problem (see `SD_MOVED` in
`src/js/12-design.js`).

| Retired | Now opens |
| --- | --- |
| local-delivery | inventory-hold |
| swipe-matching | local-reviews |
| code-judge | online-exam |
| live-comments | chat |
| activity-tracker | warehouse-tracking |
| online-auction | inventory-hold |
| ai-chat | inference-router |
| online-chess | chat |
| price-tracker | notifications |
| stock-trading | fraud-check |
| flash-sale | inventory-hold |
| post-search | product-search |
| news-aggregator | news-feed |

## Per-problem record

"New" problems were chosen by us for the idea each stage needs and written from scratch on 2026-12-05: scenario,
numbers, requirements, entities, API, simulations, failure scenarios, playground and goals. No outside course,
breakdown or article was used as a template. Tool names (Kafka, Redis, PostgreSQL …) are named only as examples of
well-known open-source or cloud products. Every playground goal is checked to be reachable by `tests/test_design_goals.py`.

"Kept" problems are standard design problems found in many textbooks, courses and blogs. Their text was written by us
earlier in 2026; on 2026-12-05 each gained an original failure-and-recovery simulation, product labels and real
domains were removed, and two were checked line by line against the free public page of the closest breakdown on that
site (see "Checks against public material").

| Stage | Problem | Status | Notes |
| --- | --- | --- | --- |
| core | URL shortener | Kept | Own scenario numbers (20 M daily clickers, 2 M links a day, 99.95%, 80 ms) replace figures that matched the public breakdown; lr.example domain |
| core | Unique ID generator | New | Snowflake-style IDs; sims: make, start, clock skew, zone loss |
| core | Live game leaderboard | New | Sorted sets per board; sims: post, read, node failure |
| core | Rate limiter | Kept | Failure sim marked (limiter store down, fail open) |
| core | Distributed cache | Kept | Failure sim marked (node down, replica promoted) |
| core | Feature flag service | New | Local evaluation, push plus snapshot; sims: rollout, check, kill switch, relay outage |
| background | Notification system | Kept | New sim: push platform outage |
| background | Webhook delivery | New | Durable log, signatures, backoff, per-endpoint limits; sims: deliver, retry, slow endpoint, dispatcher crash |
| background | Bulk email delivery | New | Per-domain queues and pacing, suppression; sims: send, pace, bounce, sender crash |
| background | Job scheduler | Kept | Failure sim marked (worker crash) |
| background | Tamper-evident audit log | New | Hash chains, outside witness, write-once archive; sims: record, tamper, search, writer outage |
| background | Web crawler | Kept | Failure sim marked (site timeout) |
| contention | Event ticket booking | Kept | Functional requirements rewritten in our own order and words; new sim: hold cache fails |
| contention | Checkout stock reservation | New | Atomic check-and-take, expiring holds; sims: hold, race, expiry, counter loss |
| contention | Online exam platform | New | Preloaded encrypted papers, versioned autosave, server deadlines; sims: start, autosave, deadline, server crash |
| contention | Payment system | Kept | New sim: card network timeout with unknown outcome |
| streams | Chat messaging | Kept | New sim: chat server crash and resend |
| streams | Warehouse tracking | New | Device scan ids, event time, forward-only state; sims: scan, duplicate, late, builder crash |
| streams | Collaborative editor | Kept | New sim: document server crash and replay |
| streams | Server metrics and alerts | Kept | New sim: time-series database outage |
| streams | Ad click counting | Kept | New sim: aggregator crash and checkpoint resume |
| streams | Trending top lists | Kept | New sim: counter crash, stale list labelled |
| streams | Real-time fraud check | New | 30 ms budget, streaming features, fallbacks; sims: score, attack, unsure, feature store down |
| streams | API usage metering | New | Fast quotas versus exact billing; sims: meter, quota, late and duplicate, aggregator outage |
| global | Social news feed | Kept | New sim: feed cache node lost |
| global | Photo sharing | Kept | New sim: posts database fails |
| global | File storage and sync | Kept | New sim: file service down mid-upload |
| global | Video upload and streaming | Kept | New sim: transcoder dies mid-video |
| global | Nearby places and reviews | Kept | New sim: primary database fails |
| global | Ride hailing | Kept | New sim: matcher crashes mid-offer |
| global | Product search | New | Inverted index, change feed, typo tolerance; sims: search, postings, indexing, node failure |
| global | AI inference router | New | Continuous batching, admission control; sims: request, batching, overload, GPU server failure |

## Checks against public material

Only freely available pages were read. No paywall, login or access control was bypassed, and nothing was scraped.

| Source | What was checked | Result |
| --- | --- | --- |
| The interview site's list of problem breakdowns | Titles and order | Our list now shares 19 of 32 problems, in a different grouping and order, with no product labels |
| Its free URL shortener page | Requirements, entities, numbers | Requirements are the standard ones for this problem; the matching numbers (1 B URLs, 100 M daily users, 99.99%, under 100 ms) were replaced with our own scenario |
| Its free ticket booking page | Requirements and entities | Our functional list followed the same three lines in the same order; rewritten as four lines in our own order |
| Its free fitness-tracking page (earlier review) | Wording | No copied wording |
| Interview-report articles used for challenge company labels | Each labelled question | Paraphrased, linked, dated "verified 2026-12-05", shown as candidate reports, not confirmed |

Not checked: the paid parts of that site (not accessed), and the other 17 kept problems line by line against any
outside page. Those need a human review before charging for the content.

## What still needs a person

- A lawyer's view on whether keeping 19 widely taught problems, written in our own words, is acceptable.
- A line-by-line comparison of the remaining 17 kept problems with any course the reviewer is concerned about.
