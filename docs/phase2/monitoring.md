# Monitoring (Phase 2 B5, finding LR2-OPS-001): prepared, switched off

Nobody knows today what real learners experience on the live site. This phase prepares the pieces and switches
none of them on. Two owner decisions come first: which tool receives the data, and a privacy notice that covers it.
Until both exist, nothing is collected.

## What is prepared

| Piece | Where | Off how | On how |
|---|---|---|---|
| Real-visitor timings and errors | `src/js/00g-monitor.js` | no `config/monitor.json` in the repository → `LR_META.monitor` is `null` → no observer, no listener, no request (`tests/e2e/check_monitor.cjs`) | commit `config/monitor.json` `{"endpoint": "...", "sample": 0.1}` after the decisions below |
| CDN access logs | `learnersroom-hosting.yaml` `EnableAccessLogs` | default `"no"` | `"yes"`: private bucket, server-side encryption, deleted after 30 days, cookies never logged |
| Post-deploy check | `deploy-aws.yml` + `tools/smoke_live.cjs` | runs on every deploy (it is a visitor, not a monitor; it sends nothing anywhere) | already on: Home and 15 track pages in a fresh browser; fails on page errors, 404s, integrity refusals, blank pages, Home over 350 KB |
| Header, size and encoding checks | `deploy-aws.yml` | run on every deploy | already on (Phase 1 sizes/encodings; B4 headers) |

## What one report would hold (when on)

One small JSON body per page load, sent when the page is hidden (`fetch` with `keepalive`, `credentials: 'omit'`):

```
{"v":1, "r":"#/dsa/learn/:id", "d":"phone", "b":"0455a12426",
 "m":{"lcp":1840, "cls":0.02, "inp":96, "ttfb":120},
 "e":[{"k":"error", "s":"dsa.7c4900de02.js", "l":212, "x":"TypeError"}, {"k":"bundle", "s":"", "l":0, "x":"nosql"}]}
```

- `r`: the route template. Lesson, problem and question ids become `:id`, and query strings are dropped.
- `d`: phone, tablet or desktop, from the window width.
- `b`: the shell build, to tell deploys apart.
- `m`: LCP, CLS, INP (the slowest interaction) and TTFB.
- `e`: up to five errors, by kind, file, line and error name.

The report never carries:
- error messages (they can quote a learner's code) or stacks;
- user or profile ids, cookies, notes, chats, answers or code;
- the country. A receiving end may derive a coarse country from the connection, and the privacy notice must say so.

Visitors are sampled at the configured rate (10% suggested).

## First-party endpoint vs CloudWatch RUM (owner chose first-party, 2026-12-10)

| | First-party: `/api/rum` → a Lambda that keeps only aggregates | Amazon CloudWatch RUM |
|---|---|---|
| What is stored | Counts and percentiles per route template, device and country, per day. Raw reports are dropped after aggregation. | RUM events (page loads, errors, web vitals) with its own session ids and user-agent details, in CloudWatch. |
| Privacy | IP used only to derive the country, then discarded. No cookies. | Its web client sets session and user cookies unless they are disabled, and records more per event. Needs configuring down to this level. |
| Cost (list prices, 2026-12-10) | Lambda + API calls: cents a month at 10k learners (one call per sampled page load). | $1 per 100,000 events; 1 million events free once per account. At 10k learners × 20 visits × 10% sampled × about 5 events: 100k events, about $1 a month. |
| Effort | About a day: Lambda, DynamoDB counters, a CDK route on the existing accounts API, tests. | About half a day: app monitor, identity pool for unauthenticated sends, its script (a third-party script under our content policy, self-hosted). |
| Dashboards and alerts | Ours to build (CloudWatch metrics from the aggregates) | Built in |

Recommendation: first-party. It keeps the "no tracking" promise easy to state, stores only aggregates and costs
cents. RUM is the quicker start if dashboards matter more than minimal data.

**Chosen: first-party (decision card, 2026-12-10). Built, switched off:**

- `infra/cdk/lambda/rum/handler.py`: `POST /api/v1/rum` on the accounts API, reached through CloudFront `/api/*`
  (its origin request policy, Managed-AllViewerExceptHostHeader, passes `CloudFront-Viewer-Country`). It refuses
  anything that is not exactly the report `00g-monitor.js` sends (400, nothing counted) and adds the rest to one
  DynamoDB item per day, route template, device class, country and build: a count, fixed histogram buckets for LCP,
  INP, TTFB and CLS, and a count per error kind, file, line and name. The report, the IP address and the headers are
  dropped. Counters expire after 13 months. `summarise()` turns counters into p50/p75/p95.
- `infra/cdk/learnersroom_backend/stack.py`: the table, the function (128 MB, 3 s, at most 5 at once, may only
  `UpdateItem` its own table) and the route exist only with `"monitor": "on"` in `cdk.json`.
- Tests: `infra/cdk/tests/test_rum.py` (shape, refusals, no identifiers stored, percentiles) and `test_stack.py`
  (off by default; when on: no sign-in needed, the limits, the one permission).
- To switch on, after the privacy notice and the owner's go: set `"monitor": "on"`, deploy the accounts stack, then
  commit `config/monitor.json` with `{"endpoint": "/api/v1/rum", "sample": 0.1}`.

## Minimisation, retention, access

- Raw reports are never stored. Aggregates are kept 13 months, so a year can be compared. CDN logs are deleted after 30 days.
- Access is limited to the owner's AWS account. There are no third-party processors with the first-party option.
- The privacy notice has to name: what is measured, the sampling, the country derivation from IP, CDN logs and their 30 days, and that nothing identifies a learner.

## Proposed alerts (not created)

| Alert | Source | Threshold (proposal) |
|---|---|---|
| Site errors | CloudFront 5xx rate (exists: `SiteErrorsAlarm`) | as today |
| Learner-side errors | error reports ÷ page loads | > 2% for 15 minutes |
| Failed bundle loads | `bundle` errors | > 0.5% of page loads for 15 minutes |
| Slow pages | p75 LCP per route template | > 2.5 s for a day |
| Transfer size | CloudFront BytesDownloaded per request | Home > 350 KB on average for a day (also caught at deploy by the smoke check) |
| Cost | AWS Budgets (exists) | as today |
