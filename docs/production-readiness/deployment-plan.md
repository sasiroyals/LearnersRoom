# Deployment plan: from local branch to a paid launch

Nothing below has happened yet. Every step marked **(you)** or **(your go)** waits for the owner. The order matters:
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
| 1 | Push branch `claude/project-thread-dfntxl` and open the PR | your go | yes |
| 2 | Protect `main`: required checks, one review (PR-SEC-002) | you (GitHub settings) | yes |
| 3 | Make the repository private; move the github.io forwarding page to its own tiny public repo (PR-SEC-001) | your go on the card | yes, but anything already copied stays copied |
| 4 | Merge the PR. Production gets the new build with locks **off**: `p/` is served like `b/` until step 8 | your go | yes (revert, see rollback plan) |
| 5 | Accounts stack: Google sign-in parts A–F in `infra/aws/README.md` (PR-AUTH-001) | you, about 45 min | yes |
| 6 | Paddle sandbox account; put its keys in Secrets Manager; `"payments": "sandbox"` in `cdk.json`; deploy | you + me | yes |
| 7 | End-to-end purchase in sandbox: buy, webhook grants, premium pass, refund removes access | me, with you watching | test mode only |
| 8 | Premium locks: key pair, hosting stack parameter, secret, `"premium": "on"` (README "Premium lessons") | you, about 15 min | yes (empty the parameter) |
| 9 | Legal pages published with your details (PR-LEGAL-001) | you + lawyer | yes |
| 10 | Live payments: live Paddle keys, `"paymentsLive": "on"` | **your explicit go** | refunds possible; sales are real |

Staging (`staging.learners-room.com`, about $0 to $1 a month) can run steps 5 to 8 first if you approve creating it.
