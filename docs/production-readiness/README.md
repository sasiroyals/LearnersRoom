# Production readiness: baseline and plan (Phase 0)

Started 2026-12-12 from the owner's "Master production readiness and commercial launch" brief. This folder holds
the tracker, the PR traceability table and the reports the brief asks for. Each claim says where it was verified:
**local** (this repository, a test run here), **CI** (GitHub Actions), **staging** or **production**.

## Baseline (2026-12-12, 21:48 UTC)

| What | Value | Evidence |
| --- | --- | --- |
| Pull requests | 129 in total: 128 merged, #3 closed without merging. Every merged PR's merge commit is in main (#37 was merged into a feature branch, and that branch reached main later) | `pr-traceability.csv` (GitHub API plus `git merge-base --is-ancestor` on a full clone) |
| main | `614d552` (merge of PR 129, Phase 3) | `git rev-parse origin/main` |
| Production | Serves exactly `614d552`. The live `index.html` has sha256 `a5c82847…6159`, the same as `python build.py` on 614d552 (`build.py --check`: up to date) | Fetched in the owner's browser. This sandbox and the owner's device VM can't reach learners-room.com through their proxies |
| Last deploy | `deploy to AWS` run 48986070757 succeeded, 2026-12-12 14:33 UTC | GitHub Actions API |
| Checks on main | `checks` run 48982571271: success (lessons, backend, 4 browser shards, Lighthouse, ML oracles) | GitHub Actions API |
| Nightly full sweep | Red since before Phase 3 (run 48899337281). 6 known gaps listed in `tests/e2e/expected-failures.json` | GitHub Actions API |
| Local tests | pytest: 4370 passed (tests/). CDK and Lambda tests: 48 passed (infra/cdk/tests) | Run here on 614d552 |
| Hosting | S3 (private) behind CloudFront, stack `learnersroom-hosting`, us-east-1; HSTS 1 year, X-Frame-Options DENY, COOP same-origin, page CSP **report-only** | Production response headers |
| Accounts / API | **Not deployed.** `/config/accounts.json` and `/api/*` return S3 AccessDenied (403) on production, so Google sign-in is off and everyone is a browser-only learner | Production fetch |
| Premium access | **Not enforced.** `src/js/07b-access.js` has `LR_LOCKS_ON = false`. Every premium bundle is public, e.g. `b/i150-p-1.*.js` returns 200 from learners-room.com **and** from the GitHub Pages copy. The repository itself is **public**, so `content/` is readable on GitHub | Production and Pages fetch; GitHub API `visibility: public` |
| Branch protection | None on main (API: "Branch not protected"). A merge to main deploys to production automatically (`deploy-aws.yml` on `workflow_run` of `checks`) | GitHub API, workflow file |
| Payments | None. No provider chosen yet (card posted 2026-12-12, Paddle recommended) | Code search: no checkout or webhook |
| Java runner | Code in main, switched off (`javaRunner` context not "on") | `infra/cdk/learnersroom_backend/stack.py` |
| Tony | No AI model (owner decision, 2026-12-07). The on-device prototype wasn't shipped. Sealed set 3 scores: top-1 72.2%, top-3 85.0% | Phase 3 report, `final-audit/phase3/tony-eval/` |

## Commercial launch blockers (P0)

1. **Premium content is public** (LR-SEC-004, PR-SEC-001). This needs server-side delivery of premium bundles, and also a private repository and the GitHub Pages copy taken off the content.
2. **No accounts in production** (PR-AUTH-001). The owner's setup steps A–E in `infra/aws/README.md` haven't been done yet.
3. **No payments** (LR-COM-001, PR-COM-002). Waiting on the provider decision.
4. **No account deletion or data export** (PR-PRIV-001). This is required before collecting customer accounts.
5. **Legal pages are unpublished drafts** with owner details missing (PR-LEGAL-001).

## Plan, in order

| Phase | Work | Needs the owner for |
| --- | --- | --- |
| 1 | Premium delivery: premium item bundles move to `p/`, served only with a CloudFront signed cookie that the API issues after an entitlement check. Tony's library and the premium interview banks split the same way. Lock icons and a Full Access panel, keeping the existing design. Account deletion and export. Two-account isolation tests against the real Lambdas | Deploy of the accounts stack (steps A–E), the hosting stack update, a private repo, a key pair for CloudFront |
| 2 | Checkout in provider test mode: server-set price, signed webhooks, idempotent entitlement writes, refunds and disputes, purchase restore | Provider choice; a sandbox account and keys put in Secrets Manager by the owner |
| 3 | Educational correctness: close the 6 sweep gaps, re-verify simulations and runners per module, Java runner isolation review | Java runner cost and quota |
| 4 | Performance and maintainability: re-measure Lighthouse budgets on main, desktop first | — |
| 5 | Infrastructure and reliability: alarms (API, CloudFront 5xx, payments, budget), runbooks, DR plan, restore test in a separate stack | Restore test in their account |
| 6–7 | Final quality gate, deployment and rollback plan, release approval | Release yes |

Nothing is pushed, merged or deployed without the owner's explicit yes. Merging to main deploys production.
