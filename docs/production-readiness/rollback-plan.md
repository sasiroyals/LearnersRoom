# Rollback plan

## Site release (index.html and bundles)

**When:** a deploy breaks a page, a track, or sign-in.

1. Revert the merge on `main` (a new revert commit; published history is never rewritten) through a PR, or merge
   the revert directly if `main` is broken and you approve it.
2. **checks** passes, **deploy to AWS** publishes the previous build. Its bundles are still in S3 (kept 30 days and for
   the last 3 deploys), so the switch is only `index.html`.
3. Tabs opened on the broken release keep their own bundles and work until reloaded (`check_deploy.cjs` step 5).

**Learner progress is not touched by a rollback.** Storage written by a newer release is read back byte-identical by
the older one and back again (`check_releases.cjs`: current production 614d552 → this build → 614d552 → this build).

**Time to roll back:** the checks run (about 35 minutes) plus the deploy (about 6 minutes; on 12 Dec 2026: checks 36 min, deploy 6 min). Faster, if you
approve it at the time: run **deploy to AWS** by hand on a commit that already passed its checks.

## Premium locks

Empty the hosting stack's `PremiumPublicKeyPem` and set `"premium": "off"` in `cdk.json`, deploy both, run the site
deploy. `p/` is then served like `b/` and the page stops showing locks. Purchase records are kept.

## Payments

Set `"payments"` off and deploy the accounts stack: the checkout button disappears (the site config no longer says
`"checkout"`), and webhooks stop being accepted. Paddle keeps retrying failed webhooks for a while; once payments
are back on, events not yet applied are applied once (`EVT#` deduplication).

## Accounts stack

The DynamoDB table has deletion protection, keeps its data if the stack is removed (`RemovalPolicy.RETAIN`), and has
point-in-time recovery (35 days) once deployed. A restore goes to a new table: `operations-runbook.md`, section
"Disaster recovery", and the rehearsal script `tools/dr/restore_test.sh` (rehearsed on moto, to be run once on AWS
when the table exists: PR-DR-001). Lost or doubled access after an incident is found with
`tools/reconcile_entitlements.py` (lists every mismatch; `--apply` only restores access for payments that were made).

## Rollback drill (verified)

The 15 Dec 2026 release (PR 131) was checked the same way before merging: `check_releases.cjs` opened storage written
by an earlier production build (614d552 here, the Phase 2 release 6ddb9ca in CI), by the new build, and by the old one
again, byte for byte; `check_deploy.cjs` kept an
open tab working across the switch. Both pass in CI on every PR.
