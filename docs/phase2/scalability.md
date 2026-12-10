# Global scale and future paid-content boundaries (Phase 2, B11)

Status: **modelled, not load-tested.** Nothing here was provisioned. The numbers come from `tools/scale_model.py`; every
assumption is a named constant in that file. Prices are AWS US East list prices, with the date each was read, after
free tiers that renew every month. Read with `docs/phase2/edge-and-cache.md` (edge locations and the cache plan) and
`docs/phase2/monitoring.md`.

## 1. What runs today (verified in the repository)

```
 learner's browser ──HTTPS──► CloudFront (learners-room.com, PriceClass_200 today, CloudFront Function: www/old-address
   │  Python runs here        │   moves + Brotli/gzip choice, SiteHeaders policy, optional WAF)
   │  (Skulpt, Pyodide),      ▼
   │  SQL (PGlite), Tony,   S3 site bucket (private, Origin Access Control, versioned)       us-east-1
   │  simulations
   │
   └── accounts (OFF until the owner's setup steps A-E) ───────────────────────────────────────────
        Cognito Lite (Google only) ─ API Gateway HTTP API (JWT, 50 req/s, burst 100) ─ Lambda arm64
        ─ DynamoDB on-demand (PITR on, RETAIN) ; Java runner Lambda (OFF, 3 reserved, 2 GB, 30 s)
```

Facts checked in `infra/aws/learnersroom-hosting.yaml` and `infra/cdk/learnersroom_backend/stack.py`:

- Hosting: S3 + CloudFront with Origin Access Control, ACM certificate, Route 53, a CloudFront Function, an optional
  WAF (500 `/api/*` requests per address per 5 minutes), an SNS alert topic, a CloudWatch alarm and a monthly budget.
- Accounts stack (not deployed): Cognito user pool (Lite tier, Google only), HTTP API with a JWT authorizer and a
  stage throttle of 50 requests a second (burst 100), Lambdas on arm64 (256 MB, 10 s), DynamoDB on demand with
  point-in-time recovery and per-learner rate counters that expire by TTL (LR-SEC-005).
- Java runner (not deployed): one Lambda with 3 reserved concurrent executions. The owner's go-live list already
  names the 1,000 concurrency quota request.
- All Python, SQL, Tony and simulation work runs in the learner's browser. It costs the site nothing per run and
  scales with learners by itself; it is limited by the learner's device, which B12 measures.

## 2. What Phase 2 changes

```
 browser ─► CloudFront ─► S3
   index.html (shell page, no-cache) ─► b/shell.<hash>.js (immutable, SRI)
   lr-data manifest ─► b/<track>.<hash>.js loaded on first use (immutable, SRI) ; assets/vendor/* (self-hosted runners)
   + report-only security policy, Permissions-Policy, COOP ; optional access logs (off) ; monitoring script (off)
```

- A deploy that changes one track changes one bundle name and the manifest; every other bundle stays cached.
- Old bundles stay 30 days and for the last 3 deploys (owner's choice), so open tabs keep working.
- The price class is a parameter (`EdgeLocations`). The owner chose all edges, so its default is `PriceClass_All`
  from the next stack update.

## 3. Future multi-region (a design, not a plan to build)

```
                 Route 53 health check (only once an SLA asks for it)
 CloudFront ──► origin group: S3 us-east-1 (primary) ─failover─► S3 replica (second region, CRR)
 accounts:  Cognito pool is regional (no built-in replica) ; DynamoDB global table only if RPO < PITR window matters
```

The brief says no active-active, Kubernetes or new regions now, and this document recommends none. The site is
already served from edge caches worldwide. One origin region is enough until monitoring shows otherwise.

## 4. Capacity and cost model

Assumptions (all in `tools/scale_model.py`):

| Assumption | Value |
|---|---|
| Daily active / registered | 10% (sensitivity 5% and 20%) |
| Monthly active / registered | 35% |
| Sessions per daily learner, length | 1.2, 25 min |
| Busiest hour vs daily average | 3x |
| Cold-cache sessions | 20% |
| Bytes per session | 0.90 MB cold (Home + one track, compressed), 0.06 MB warm |
| Pyodide judge | 4.7 MB, once per browser per version, 5% of learners |
| CDN requests per session | 18 cold, 4 warm |
| Signed in (once accounts are on) | 60% of active learners |
| API calls per signed-in session | 8 (session refresh, progress read, about 6 debounced writes) |
| Storage per signed-in learner | 50 KB |
| Lambda per API call | 256 MB for 100 ms |
| Geography (CloudFront price per GB) | US/Canada 30% ($0.085), India 30% ($0.109), Europe 15% ($0.085), Pakistan 8% ($0.110), SE Asia 7% ($0.120), Australia/NZ 5% ($0.114), South America 5% ($0.110) |

Prices: CloudFront always-free 1 TB and 10 M requests a month (read 2026-12-10); HTTP API $1.00 per million (read
2026-12-08); Lambda arm $0.20 per million and $0.0000133334 per GB-second, 1 M requests and 400k GB-s free (read
2026-12-09); DynamoDB on demand $0.625 per million write units, $0.125 per million read units, $0.25 per GB after
25 GB (read 2026-12-10); Cognito Lite 10,000 MAU free, then $0.0055 and $0.0046 per MAU (read 2026-12-10).

Formulas: daily active = registered x share; peak concurrent = daily x sessions x minutes / 1,440 x peak factor;
CDN GB = sessions x (cold share x 0.90 + warm share x 0.06) + Pyodide; each cost line = max(0, use - free) x price.

At 10% daily active:

| Registered | Daily active (10%) | Peak concurrent | Sessions / month | CDN out / month | Site cost / month | API calls / month (peak per s) | Accounts + sync cost / month (when on) | Of which Cognito |
|---|---|---|---|---|---|---|---|---|
| 100 | 10 | 0.62 | 360 | 0.16 GB | $0.05 | 1,728 (0.00) | $0.01 | $0.00 |
| 1,000 | 100 | 6.2 | 3,600 | 1.6 GB | $0.05 | 17,280 (0.02) | $0.06 | $0.00 |
| 10,000 | 1,000 | 62 | 36,000 | 16 GB | $0.05 | 172,800 (0.20) | $0.60 | $0.00 |
| 100,000 | 10,000 | 625 | 360,000 | 163 GB | $0.05 | 1,728,000 (2.0) | $67 | $60 |
| 1,000,000 | 100,000 | 6,250 | 3,600,000 | 1,628 GB | $76 | 17,280,000 (20) | $1,066 | $1,001 |
| 10,000,000 | 1,000,000 | 62,500 | 36,000,000 | 16,277 GB | $1,774 | 172,800,000 (200) | $10,452 | $9,695 |

Sensitivity (site / accounts per month): at 5% daily active, 1 M learners cost $2.5 / $1,034 and 10 M cost
$831 / $10,103. At 20%, 1 M cost $265 / $1,136 and 10 M cost $3,660 / $11,149. So the range for 1 M registered
learners is about $1,000 to $1,400 a month with accounts on, and $3 to $265 without.

What the model says:

- The static site stays inside the CloudFront free tier up to about 600,000 registered learners. Splitting the
  bundles (Phase 2) helps keep it there: the old build sent 2.78 MB for every cold page, about 3x the 0.90 MB
  modelled here for Home plus one track.
- Once accounts are on, Cognito is about 95% of the account cost from 100k learners up. It is billed per monthly
  active signed-in learner. The lever is the Cognito tier and who must sign in, not the API.
- The API's stage throttle (50 a second, burst 100) covers about 2.5 M registered learners at the modelled peak
  (20 a second at 1 M). At 10 M the modelled peak is 200 a second, so the throttle would need raising. That is a
  one-line change, but it should follow real monitoring numbers, not this model.
- Java runs: 3 reserved executions serve about 3 runs at once (each up to 30 s). The 1,000 quota request on the
  go-live list is for launch. Python stays free because it runs in the browser.

## 5. Serverless limits that matter (defaults, to confirm in the account before launch)

| Limit | Default | Where it bites first |
|---|---|---|
| Lambda concurrent executions per region | 1,000 (new accounts can be lower; quota request on the go-live list) | Java runner |
| API Gateway HTTP API | 10,000 requests a second per account per region; this stage is capped at 50 | 10 M learners |
| DynamoDB on demand | scales by itself; a new table starts at about 4,000 writes a second | not reached in the model |
| CloudFront | no practical limit at these sizes | none |
| Cognito | per-API request-rate quotas (sign-in, token refresh) | a class signing in at once; refresh is spread by the session cookie |

Abuse limits already prepared: per-learner API limits (LR-SEC-005), the stage throttle, the optional WAF rate rule,
and the monthly budget alarm. None of them is load-tested. A load test needs a deployed stack, so it needs the
owner's go.

## 6. Latency, failover, RTO and RPO

- Edge vs origin: cached files come from the nearest CloudFront edge. Only `index.html` (no-cache, revalidated) and
  `/api/*` go back toward us-east-1. Zero global latency is impossible: a learner in Sydney still pays the round trip
  to Virginia for each API call (about 200 ms), which is why progress writes are debounced and never block the page.
- Site: RTO is the time to re-run the deploy workflow (minutes) once S3 or CloudFront is back. RPO is zero because
  the site is rebuilt from git. A second-region S3 replica with a CloudFront origin group would cut RTO for a region
  outage. It adds storage and replication cost and is not recommended until there is an SLA.
- Accounts: DynamoDB point-in-time recovery gives an RPO of about 5 minutes to 35 days back. Learners' progress is
  also kept in their browser, and the merge on sign-in (`combine()`) re-sends it, so a lost write is usually
  recovered at the next visit. Cognito has no cross-region replica: a region outage stops sign-in. Learning keeps
  working because sign-in is optional.
- Conflicts: progress items carry a server time; the newest write wins per item, and merges are per item, not per
  learner. A global table would add cross-region last-writer-wins. That is the same rule, so it would not change
  behaviour.
- Payments and entitlements (future, owner-gated): the entitlement item (`ENT#full_access`) is written only by the
  payment provider's webhook, in one region, and read with a strongly consistent read before any signed cookie is
  issued. Never grant from the browser. If the webhook is late, the learner sees "purchase pending" and a retry, not
  free access.

## 7. Paid content boundaries (design only, nothing activated)

LR-SEC-004 (premium tracks as separate bundles behind CloudFront signed cookies after an entitlement check) stays a
Phase 5 launch blocker. LR-FUNC-001, LR-COM-001 and LR-CONTENT-001 stay owner-gated.

- **Lazy loading is not authorization.** Every bundle in `b/` today is public and listed in the manifest in
  `index.html`. Anyone can download every track without signing in, and that is correct while everything is free.
- **Future boundary:** premium bundles move to a second, private path (for example `/p/`) served by a CloudFront
  behaviour that requires signed cookies. The cookie is issued by the API only after the entitlement read above.
  Free previews (DSA Foundations, the first 4 easy Important 150 problems, the first 4 SD concepts and the URL
  shortener) stay in public bundles, keyed by item id, not order.
- **Leaks to close before any paywall:**
  - the public manifest lists premium bundle names and hashes, so it must list only names, with no premium URLs in
    public files;
  - search and Tony indexes are built from all content, so a premium passage or title would be readable from the
    public index; the index must be split by tier;
  - cached assets: the immutable caching of `b/` means a premium bundle once served publicly stays in browsers and
    shared caches;
  - recorded traces and `content/` in the repository while the repository is public.
- **Content that has already been distributed cannot be made secret again.** Everything shipped publicly to date
  (all tracks, today's bundles and older deploys kept for 30 days) should be treated as public for good. Only content
  written or rewritten after the boundary exists can be protected.

## 8. What would make this better evidence

- A load test of the accounts stack in staging (needs the go for staging).
- Real daily-active share, session length and geography from monitoring (needs the go for the monitoring card).
- CloudFront access logs for real cache hit rates (`EnableAccessLogs`, off).
