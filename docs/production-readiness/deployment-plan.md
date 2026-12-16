# Deployment plan: from local branch to a paid launch

State on 16 Dec 2026: steps 1 and 4 are done for Phases 0, 1 and 4 (PR 131, merged and deployed 15 Dec, locks,
accounts and payments off). Phases 5 to 7 are on a local branch, waiting for your go to push. Every step marked **(you)** or **(your go)** waits for the owner. The order matters:
a later step assumes the earlier ones are done.

## How a release reaches production today

1. A pull request to `main` runs the **checks** workflow (unit tests, browser suites in shards, Lighthouse desktop
   budgets).
2. A merge to `main` runs **checks** again. When they pass, **deploy to AWS** publishes exactly that commit:
   bundles first (`b/`, `p/`, never deleted at once), Brotli and gzip copies, then `index.html` last. It then checks the
   live page's hash, smoke-tests every track, reads the security headers, and (once protected) checks that `p/`
   answers 403 without the Full Access cookie.
3. Old bundles stay 30 days and for the last 3 deploys, so open tabs keep working through a deploy
   (`check_deploy.cjs`, `check_releases.cjs`).

## Launch sequence

| Step | What | Who | Reversible |
|---|---|---|---|
| 1 | Push branch `claude/project-thread-dfntxl` and open the PR (done for Phases 0/1/4: PR 131; Phases 5–7: card open) | your go | yes |
| 2 | Protect `main`: required checks, one review (PR-SEC-002) | you (GitHub settings) | yes |
| 3 | Make the repository private; move the github.io forwarding page to its own tiny public repo (PR-SEC-001) | your go on the card | yes, but anything already copied stays copied |
| 4 | Merge the PR (done 15 Dec for PR 131). Production gets the new build with locks **off**: `p/` is served like `b/` until step 8 | your go | yes (revert, see rollback plan) |
| 5 | Accounts stack: Google sign-in parts A–F in `infra/aws/README.md` (PR-AUTH-001) | you, about 45 min | yes |
| 6 | Paddle sandbox account; put its keys in Secrets Manager; `"payments": "sandbox"` in `cdk.json`; deploy | you + me | yes |
| 7 | End-to-end purchase in sandbox: buy, webhook grants, premium pass, refund removes access | me, with you watching | test mode only |
| 8 | Premium locks: key pair, hosting stack parameter, secret, `"premium": "on"` (README "Premium lessons") | you, about 15 min | yes (empty the parameter) |
| 9 | Legal pages published with your details (PR-LEGAL-001) | you + lawyer | yes |
| 10 | Live payments: live Paddle keys, `"paymentsLive": "on"` | **your explicit go** | refunds possible; sales are real |

Staging (`staging.learners-room.com`, about $0 to $1 a month) can run steps 5 to 8 first if you approve creating it.

## After every deploy (automatic, in `deploy to AWS`)

1. The live `index.html` is byte-identical to the build, compressed copies decode to it.
2. Every bundle the page names answers 200 with the right type; `robots.txt` and `sitemap.xml` are right.
3. `tools/smoke_live.cjs`: a learner's first visit to every track works on the live site.
4. Security headers present (HSTS, X-Frame-Options, report-only CSP); the Python runner frame has its enforced policy.
5. Once premium is on: `p/` answers 403 without the Full Access cookie.

A failure stops the workflow and GitHub sends its failed-run notification. Roll back as in `rollback-plan.md`.

## After the accounts stack is deployed (manual, me with your go)

1. `GET /api/v1/me` without a token: 401. With a test account: 200 and only that account's data.
2. Sign in with Google in two browsers as two test accounts: neither sees the other's progress (`check_two_learners.cjs` does this locally).
3. Sandbox purchase: checkout, webhook, Full Access shown, premium lesson opens; refund removes access.
4. `tools/dr/restore_test.sh learnersroom-accounts` once; keep its JSON as evidence.
5. `tools/reconcile_entitlements.py --table ... --paddle-env sandbox`: no mismatches.
