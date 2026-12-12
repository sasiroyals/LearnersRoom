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
point-in-time recovery (35 days) once deployed. A restore goes to a new table (see the disaster-recovery plan, still
to be written and tested: PR-DR-001).
