# Release process: Development → CI → Staging → Acceptance → Owner approval → Production

Phase 2B mandatory addition 10. **This is a proposal. The real workflows and AWS stacks are unchanged.** Turning it on
needs the owner's yes, a stack update in the AWS console and one GitHub setting.

## What happens today

- `checks.yml` runs on every push to `main` and on pull requests.
- `deploy-aws.yml` starts when `checks` finishes on a push to `main`. If the checks passed, it publishes that commit to
  production. Merging a PR is therefore also a production deploy, with no staging step and no human approval.
- `deploy-aws.yml` can also be started by hand (`workflow_dispatch`). It then deploys `main` as it is.
- `deploy-staging.yml` is manual only. It deploys any branch to `staging.learners-room.com`, once the staging stack exists. It does not exist yet.
- The production deploy role trusts any job on `refs/heads/main` (`infra/aws/learnersroom-hosting.yaml`, the role
  `learnersroom-github-deploy`). The staging role trusts only jobs in the GitHub environment `staging`.

The risk: a merge can reach learners without anyone opening the build first.

## Proposed flow

| Step | What runs | Who | Blocks the next step when |
|---|---|---|---|
| 1. Development | local branch, the suites that the change touches | Claude / developer | — |
| 2. CI | `checks.yml` on the PR and on `main`: every suite, case-level expected failures, time limits, evidence on failure | GitHub | any job fails |
| 3. Staging | a new `release.yml` deploys the checked commit to staging. It builds once, uploads the build as an artifact, and the later steps reuse those exact bytes | GitHub, environment `staging` | deploy fails |
| 4. Acceptance | automatic: smoke suite against `https://staging.learners-room.com` (every track opens, a Python run, a SQL query, a Tony answer, SRI and headers, the Python runner frame headers). Manual: the device checklist below | GitHub, then the owner | smoke fails; owner does not tick the checklist |
| 5. Owner approval | the production job waits in the GitHub environment `production` with the owner as required reviewer. GitHub notifies the owner (web, mail, GitHub mobile) | owner | not approved |
| 6. Production | the same artifact goes to the production bucket in the existing order (bundles first, `index.html` last, old bundles kept 30 days / 3 deploys), then a production smoke run | GitHub, environment `production` | smoke fails → rollback below |

`deploy-aws.yml` would lose its `workflow_run` trigger. A merge would then only start steps 3 and 4, never production
by itself.

## Deployment-protection capabilities of this repository (checked 2026-12-11)

- The repository is **public** (`gh api repos/sasiroyals/LearnersRoom`: `visibility: public`). GitHub documents that
  environments, environment secrets and deployment protection rules (required reviewers, wait timer, deployment
  branch policy) are available for public repositories on every plan
  ([Managing environments for deployment](https://docs.github.com/actions/deployment/targeting-different-environments/using-environments-for-deployment),
  [Deployments and environments](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments)).
- Not verified from here: the environments the repository already has. The proxy refuses `GET /repos/.../environments`.
  The `staging` environment is referenced by `deploy-staging.yml`. Whether it exists is visible in Settings → Environments.
- If the repository becomes private (the repository-privacy plan), required reviewers on a private repository need a
  paid GitHub plan. The fallback then is a production workflow with only `workflow_dispatch`, which the owner starts.
  That keeps the same rule: no automatic production deploy.

## Isolation between staging and production

| | Staging | Production |
|---|---|---|
| Stack | `learnersroom-staging` (own bucket, CloudFront, certificate, `noindex`) | `learnersroom-hosting` |
| Deploy role trust | `environment:staging` only (exists) | **proposed:** `environment:production` only, instead of `ref:refs/heads/main` |
| Learner data | none (no API, no sign-in on staging; browser storage is per origin, so staging never sees production learners' local work) | learners' browsers; accounts API when switched on |
| Config | repository/environment variables per environment | same |

## Release checklist (owner)

1. CI green on the commit; expected-failure cases unchanged (the run summary says "as expected").
2. **Release order for Phase 2B:** update the `learnersroom-hosting` stack first (Python runner frame headers,
   `/assets/run/*` behaviour, page policy without `'unsafe-eval'`). Then deploy the site. In the other order, production
   sends `X-Frame-Options: DENY` to the runner frame, and every Python run shows "The Python runner was blocked from opening".
3. Staging deployed from the same commit; the smoke run is green.
4. Device checks on staging (below), each ticked or written down as not done.
5. Approve the production job.
6. Production smoke green; open learners-room.com on a phone and check one lesson and one Python run.

## Staging acceptance: device protocol

Run on `staging.learners-room.com`. Results from emulation are labelled "emulated", never "device".

| Device | Network | Checks |
|---|---|---|
| iPhone (Safari, current iOS) | phone 4G | Home, one SD lesson Watch → Operate → Run, one Python course run with `input()`, a SQL query, Tony answer, dark mode, rotate |
| Android phone (Chrome) | throttled "Slow 4G" in DevTools remote | same, plus leave a lesson while it loads and come back |
| Laptop (Chrome, Firefox, Safari) | normal | every track's first lesson, Playground challenge, mock interview, profile switch |
| Tablet (iPad Safari, 768 px) | normal | course, DSA, SD (focused view), keyboard where present |
| Low-memory Android (≤ 3 GB) | normal | Important 150 judge (Pyodide), SQL lesson edit (PGlite), 15 minutes of lessons without a reload |
| Any | offline after load | the loader's "Try again" on a missing bundle, then success once online |

Write each down as: device, browser version, pass/fail, screenshot or note.

## Rollback

- **Site (the usual case):** re-run the production job for the previous release's artifact. Proposed:
  `release.yml` keeps the last 5 build artifacts and takes a `release` input. `index.html` goes back.
  - The bundles of both releases are still in the bucket, so open tabs keep working.
  - Proven locally:
    - `tests/e2e/check_deploy.cjs`: a tab opened on one release survives a deploy and a rollback; an interrupted deploy changes nothing.
    - `tests/e2e/check_releases.cjs`: Phase 2 → Phase 2B → Phase 2 → Phase 2B with real learner work. Every learner key stays byte-identical.
- **Learner data:** releases do not rewrite stored keys (Phase 2B adds no key and changes no stored format, checked
  against the Phase 1 and Phase 2 sources). A rollback to Phase 2 therefore reads everything Phase 2B wrote.
  Phase 1 storage (password profiles) migrates forward with a backup (`check_profile_migration.cjs`). A rollback past
  that migration needs the reader patch in `tools/rollback/`.
- **Hosting stack:** CloudFormation keeps the previous template. "Update stack" with the earlier file restores the
  headers. If the stack is rolled back while Phase 2B is live, Python runs stop (release order above). So roll the
  site back first, then the stack.
- **When to roll back:** the production smoke run fails, or a learner-visible break is confirmed on a device. The rollback
  itself needs no new approval if the release checklist says so (the owner decides that rule).
