# AWS infrastructure review (Phase 5, 16 Dec 2026)

This covers the two stacks in this repository:
- `learnersroom-hosting`: CloudFormation, `infra/aws/learnersroom-hosting.yaml`.
- `learnersroom-accounts`: CDK, `infra/cdk`.

"Deployed" is claimed only where there is evidence:
- The deploy workflow's own runs (deploy-aws 49651444556 on 15 Dec: upload, live index hash, smoke checks, headers).
- The production checks of 12 Dec (`/config/accounts.json` and `/api/*` answer 403 from S3).

I have no AWS console or CLI access from here, so nothing was read from the account itself.

## What is deployed

| Service | Where | Deployed | Evidence / notes |
|---|---|---|---|
| S3 (site bucket) | hosting | Yes | Deploys succeed. Block Public Access on; SSE-S3; versioning (30 days of old versions); HTTPS-only bucket policy; only this distribution can read it (OAC + SourceArn) |
| CloudFront | hosting | Yes | Live site; TLS cert from ACM; security headers policy (HSTS 1 year, XFO DENY, report-only CSP); `/assets/run/*` gets the enforced sandbox CSP; `/p/*` signed-cookie behaviour only when `PremiumPublicKeyPem` is set (not yet) |
| Route 53, ACM | hosting | Yes | learners-room.com and www served with a valid certificate |
| IAM: GitHub deploy role | hosting | Yes | OIDC, trusted only for `refs/heads/main` of this repository; may only list/read/write/delete objects in the site bucket, invalidate this distribution, and read this stack's outputs. No long-lived keys anywhere |
| SNS alerts, CloudWatch alarm, Budgets | hosting | Yes | Site 5xx > 5% for 10 minutes → email; monthly cost budget (forecast 100%, actual 80%) → email |
| AWS WAF | hosting | No (`EnableWaf` = no) | Template ready; costs about $6/month plus requests. Not needed for a static site at today's traffic; turn on with the accounts API if abuse appears |
| CloudFront access logs | hosting | No (`EnableAccessLogs` = no) | Template ready (30-day expiry). Needs your privacy review before turning on, since logs hold IP addresses |
| Cognito (Google sign-in) | accounts | **No** | Stack not deployed (prod `/config/accounts.json` 403). Your steps A–F in `infra/aws/README.md` |
| API Gateway (HTTP API) + Lambda (Python 3.12) | accounts | **No** | JWT authorizer from Cognito; stage throttle 50 req/s, burst 100 |
| DynamoDB (learners table) | accounts | **No** | On-demand; PITR on; deletion protection; Retain on stack delete; TTL for rate counters |
| Secrets Manager | accounts | **No** | Google client secret, premium signing key, Paddle keys; each Lambda may read only its own secret |
| SQS | — | Not used | Webhooks are applied directly and idempotently (EVT# dedupe). Paddle retries failed deliveries for days, which covers what a queue would; a queue is not added only to look more complete |

**Environment separation.**
- The site has a staging template (`learnersroom-staging.yaml`, its own bucket and distribution). Whether it is deployed is unknown from here.
- The accounts stack has no staging copy. Payments run in Paddle's sandbox until you approve live, which keeps test purchases separate from real ones.
- Proposal: deploy the accounts stack twice (`learnersroom-accounts-staging` with Paddle sandbox, then production). That adds no fixed cost: everything is pay-per-request.

## Checks against the brief (Part G 26)

| Requirement | Status |
|---|---|
| Least-privilege IAM | Met in code. Deploy role scoped to one bucket and one distribution. Each Lambda gets table access plus its own secret only. The API Lambda's Cognito `AdminDeleteUser` permission is limited to the one user pool |
| Encryption | At rest: S3 SSE-S3, DynamoDB AWS-owned key (default), Secrets Manager KMS. In transit: TLS 1.2+ at CloudFront and API Gateway, and the S3 bucket refuses plain HTTP |
| Private resources | Bucket not public; API reachable only through CloudFront's `/api/*` or its own HTTPS endpoint behind the JWT authorizer. The webhook route has no token but checks Paddle's HMAC signature with a 30 s tolerance |
| Controlled network access | All managed services: no VPC, no open ports, no servers |
| Secret rotation | Manual, documented in the runbook ("Rotating secrets"). Paddle allows two webhook secrets during a rotation (the handler accepts any matching `h1`). The premium signing key rotates by adding a second public key to the key group first. No automatic rotation: none of these providers offers a rotation hook, and a scheduled Lambda would add moving parts for little gain |
| Resource quotas | **Open, yours.** New AWS accounts often start with a Lambda concurrency limit of 10, not 1,000. With 10, a burst of sign-ins could be refused. Check Service Quotas → Lambda → Concurrent executions (us-east-1) and request 1,000 before launch. The new `*Throttles` alarms tell you if it happens |
| API throttling | Stage throttle 50 req/s, burst 100. Per-learner rate counters for progress writes and checkouts (10 per hour). The cost model says raise to about 200 req/s before roughly 30k active learners |
| Budget alerts | Live (monthly budget email) |
| Deployment reproducibility | Site: `build.py` is deterministic (tested), and deploys run only from main through OIDC with SHA-pinned actions. Infra: both stacks are code; CDK context in `cdk.json` |
| Rollback | Site: re-run the deploy for an earlier commit, or restore S3 object versions (30 days). See `rollback-plan.md` |

## Reliability (Part G 28)

What a learner sees when something fails, and the check that proves it:

| Failure | Behaviour | Proved by |
|---|---|---|
| A bundle or simulation asset cannot load, or is tampered with | "Try again" box with the reason; the rest of the site keeps working | `check_bundles`, `check_sri`, `check_states` |
| Account API down, or session expired | Progress keeps saving in the browser and syncs later; sign-in shows its own message | `check_accounts` |
| Payment webhook delayed | The page checks the server for up to 90 s, then says "Your payment went through. Full Access can take a few minutes; reload the page soon. Nothing more to pay." Paddle retries delivery; the reconciliation tool finds anything still missing | `check_accounts` step 13, `test_pay.py`, `tools/reconcile_entitlements.py` |
| Python or Java run fails or loops | Runs in a sandboxed frame with time, memory and output limits; the page stays responsive | `check_sandbox`, `check_long_session` |
| Tony unavailable | Tony is a separate bundle; lessons do not depend on it | `check_bundles` (each page loads only its own bundles) |
| Network interrupted | The part that failed shows "Try again" (no automatic retry loop, so a dead network is not hammered); what is already loaded keeps working | `check_states`, `check_bundles` |
| Half-finished deploy | Hashed bundles upload first and index.html last, so an old page keeps its own bundles (one year immutable) | `check_releases`, `check_deploy` |

## Backup and disaster recovery (Part G 29)

| Data / service | Backup | RPO (data you could lose) | RTO (time to restore) |
|---|---|---|---|
| Purchases, progress (DynamoDB) | PITR, 35 days, per second | Under 5 minutes (PITR restores to any second; allow for detection) | About 1 hour: restore into a new table, point the stack at it (rehearsed script; real timing comes from the first run) |
| Purchases (source of truth) | Paddle keeps every transaction | 0 for payments: anything lost can be rebuilt from Paddle with `tools/reconcile_entitlements.py --apply` | Minutes after the table is back |
| Sign-in accounts (Cognito) | None (Cognito has no backup) | Learners sign in again with Google | Recreate the pool from code (minutes). **Catch:** a new pool gives new account ids, and purchases are keyed by account id. Recovery path: Paddle transaction → customer email → new account id → reconciliation. Documented in the runbook |
| Site files | S3 versioning (30 days) + git | 0 (git is the source) | 10–15 minutes: re-run the deploy for a commit |
| Infrastructure | Code in git (CloudFormation + CDK) | 0 | 1–2 hours to rebuild both stacks in a fresh account (certificate validation and DNS are the slow parts) |
| Secrets | Secrets Manager (7–30 day deletion window) | 0 | Minutes to re-enter from Google / Paddle consoles |

**Restore test.**
- `tools/dr/restore_test.sh` restores the table from PITR into a new table named `learnersroom-restore-test-<time>`. The live table is only read.
- It compares purchases, transactions and progress, checks that one purchase record is identical, records the seconds taken, and always deletes the copy.
- Rehearsed against a local DynamoDB emulator: passed (`evidence/phase5/restore-rehearsal-moto.json`). This proves the script, not AWS.
- The real test needs the accounts stack to exist and your go. It costs a few cents. Until it has run, recoverability is claimed as planned, not proven.

## Findings and actions

| # | Finding | Severity | Action | Who |
|---|---|---|---|---|
| 1 | Accounts stack (Cognito, API, DynamoDB, payments) not deployed | Launch blocker for paid launch | Steps A–F, then the restore test | You, then me |
| 2 | Lambda concurrency quota may be 10 | High | Check and raise to 1,000 in Service Quotas | You |
| 3 | No accounts staging environment | Medium | Deploy a staging copy with Paddle sandbox before going live | You + me |
| 4 | Alarms were generic, and none covered latency, database or throttling | Medium | **Fixed** (a11db44): every alarm names the failure and its runbook section; adds p95 latency, DynamoDB throttles and errors, and per-Lambda throttles | Done |
| 5 | Only the payment Lambda wrote structured logs | Medium | **Fixed** (a11db44): one JSON line per request with API Gateway's request id, route, status and time; no tokens or learner data | Done |
| 6 | No way to repair a lost webhook | Medium | **Fixed** (24fae19): `tools/reconcile_entitlements.py` | Done |
| 7 | No branch protection on main, while a merge deploys production | High | Require the checks job and a PR before merging (GitHub settings) | You |
| 8 | WAF and access logs off | Low | Keep off until traffic or abuse justifies the cost, and logs pass privacy review | Later |
