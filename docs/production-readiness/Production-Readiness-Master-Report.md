# Learners Room: Production Readiness Master Report

16 December 2026. Covers the launch programme from the baseline on 12 Dec 2026 to the end of Phase 7.
Every claim names where it was verified: **local** (this repository, a run here), **CI** (GitHub Actions),
**production** (learners-room.com). Nothing was verified on a staging copy: none exists for the accounts stack.

## 1. Verdicts

| Environment | Verdict | Why |
|---|---|---|
| Local development | **Ready** | Reproducible build (`build.py --check`), 4,380 unit tests, 84 infrastructure tests and 79 browser suites run here; see section 6 |
| Staging | **Not ready** | A staging template and workflow exist for the static site, but there is no staging copy of accounts and payments (PR-INFRA-002), so sign-in and checkout cannot be tried before production |
| Private beta (free, invited learners) | **Ready with conditions** | Everything learners use is live and tested end to end (`check_journeys.cjs`). Conditions: progress lives in each browser only until sign-in is deployed (learners can move it with the progress file); protect `main` first (PR-SEC-002) |
| Public free launch | **Ready with conditions** | This is what production serves today (PR 131, deployed 15 Dec, all checks green). Conditions: protect `main` (PR-SEC-002); the repository is public, so premium-to-be lessons are readable there (acceptable only while everything is free) |
| Paid commercial launch | **Not ready** | Five launch blockers need the owner: no sign-in in production, no payment provider or sandbox purchase, premium protection off and the repository public, legal pages unpublished, no branch protection. One unresolved commercial security issue (public premium content, PR-SEC-001) alone blocks a paid launch |
| Global scalability | **Ready with conditions** for the static site; **insufficient evidence** for the backend | The site is static files on CloudFront; every learning engine (Python, SQL, ML, LLM) runs in the learner's browser, so serving cost grows with bytes, not with compute (cost model). The accounts and payments backend has never run in AWS and was not load-tested (no production load tests, as the brief requires) |

These verdicts are not averaged: the paid-launch verdict is "Not ready" however good the rest is.

## 2. What existed before (baseline, 12 Dec 2026)

A complete learning site in production at learners-room.com: Python and Java courses, DSA with the Important 150,
System Design and AI System Design, SQL on real PostgreSQL in the browser, NoSQL, Machine Learning, LLMs, Tony (a
library-based mentor, no AI model by the owner's choice), a mock interview, a Playground. 129 pull requests,
production serving exactly main `614d552`. Static hosting on S3 + CloudFront with HSTS, a 5xx alarm and a cost
budget. Accounts, sign-in and payments were built in part but not deployed. Full detail: `README.md` in this folder.

## 3. What was broken or missing

| Finding | Severity | State at baseline |
|---|---|---|
| Premium lessons were ordinary public files; locks only in the browser (LR-SEC-004) | P0 | Anyone could download every premium lesson |
| Repository and GitHub Pages copy public (PR-SEC-001) | P0 | Lesson sources readable on GitHub |
| No payments at all (LR-COM-001) | P0 | No provider, no checkout, no webhook |
| No account deletion or data export (PR-PRIV-001) | P1 | Required before collecting accounts |
| No branch protection; a merge deploys production (PR-SEC-002) | P1 | Settings change |
| Monitoring partial; no runbook; no tested restore (PR-OPS-001, PR-DR-001) | P1 | |
| CI would cost money once the repository is private (311 runs a month) | P1 | Found while planning PR-SEC-001 |
| SQL lab switch froze the tab 1.1 s; Next on slower laptops up to 216 ms (LR-PERF-004/005) | P2 | Measured |

The full list (102 rows, with source, severity, evidence and next action) is `production-readiness-tracker.csv`.

## 4. What was changed, and why

| Phase | Change | Where verified | Released |
|---|---|---|---|
| 0 | Baseline, tracker (102 rows), PR traceability (129 PRs) | local + GitHub API | PR 131 |
| 1 | Premium lessons built apart into `p/`, served only with a CloudFront signed cookie that the API gives after checking the account's entitlement; lock marks and a Full Access note in the existing design; account data export and deletion; payment backend (Paddle, sandbox only): server-made checkout, signed webhooks, replay and refund handling, access only from the webhook | local + CI | PR 131 (switched off) |
| 1 | CI trimmed (superseded runs cancelled, heavy jobs skip drafts, nightly sweep weekly) so a private repository fits GitHub's free minutes | CI | PR 130 |
| 4 | Step-bar layout batched (one layout pass per frame); SQL lab starts from a snapshot of a clean database (1.3 s → 0.4 s); desktop Lighthouse budget ≥ 90 enforced in CI; responsiveness test on a 2x slower CPU | local + CI | PR 131 |
| 5 | One structured log line per API request (request id, route, status, time; no personal data); 12 to 14 alarms, each naming its failure and runbook section; reconciliation of payments against access; disaster-recovery restore rehearsal; infrastructure review; runbook | local | local (push card open) |
| 6 | Whole learner journey in one tab; security re-audit (one hardening fix); remaining risks; educational correctness and test coverage reports | local | local |
| 7 | Deployment plan, rollback plan, launch checklist, this report | local | local |

Why: each change closes a tracker row named in the table of section 3, or a budget of the brief (Part H). Nothing
was redesigned: no visual change was made outside the lock marks and the Full Access note, which reuse existing
components.

**Files modified** since the baseline: 602 files, mostly rebuilt bundles (`b/`, `p/`). Sources: `src/js/`
(07b-access, 00a-steps, 00c-loader, 41-sql-db, accounts), `infra/cdk/` (stack, Lambdas `api`, `premium`, `pay`,
`session`), `infra/aws/learnersroom-hosting.yaml`, `build.py`, `.github/workflows/checks.yml`, `tests/`, `tools/`
(`reconcile_entitlements.py`, `dr/restore_test.sh`) and this folder. Every commit is listed in
`pr-traceability.csv` and the pull requests.

## 5. What improved (measured)

| Measure | Before | After | Where |
|---|---|---|---|
| Premium files served without paying | All | None once switched on (403 without the cookie) | local + CI (`check_premium_locks.cjs`) |
| Desktop Lighthouse (15 pages) | 98-100 | 99-100, enforced ≥ 90 in CI | local + CI |
| Home cold transfer | 253 KB | 253 KB (budget 350) | local |
| Track entry | 201-324 KB | 198-358 KB (budget 600) | local |
| Next response, ordinary laptop (CPU 2x) | 24-64 ms median | 24-72 ms median, worst 96 ms (budget 100) | local + CI |
| Next response, slow laptop (CPU 4x), System Design | 136-216 ms | 112-144 ms median (over 100: the browser drawing System Design's pictures, kept exactly as they are; report only) | local |
| SQL lab switch | 1.3 s (1.1 s frozen) | 0.35-0.4 s | local |
| 20-minute session heap | 30.6 → 33.4 MB | same, no leak | local |
| Alarms naming their runbook section | 0 | 12 with payments on (14 with the Java runner), deploy with the accounts stack | local |

Full method and raw data: `performance-report.md`, `evidence/phase4/`.

## 6. How it was tested

| Suite | Result | Where |
|---|---|---|
| Unit and content tests (`pytest tests/`) | 4,380 tests | local + CI |
| Infrastructure and Lambda tests (`infra/cdk/tests`) | 84 tests | local + CI |
| Browser suites (`tests/e2e/run_all.cjs`, Chromium here; Chromium, Firefox and WebKit in CI) | 77 of 79 as expected; 2 passed on a rerun (test timing race under load, see `test-coverage-report.md`); 0 content-policy reports | local + CI |
| Whole learner journey in one tab (`check_journeys.cjs`) | pass: 9 steps, progress and own code kept after reload | local |
| Educational correctness against independent references (NumPy, scikit-learn, mingo, PyMongo, redis-server, moto, NetworkX, PostgreSQL) | pass | CI |
| PR 131 checks before merge; checks and deploy on main | 9/9 green; deploy succeeded 15 Dec 21:30 UTC | CI + production |

No test was skipped or weakened. Firefox and WebKit cannot be downloaded in this sandbox; CI runs them.

## 7. What remains unresolved

See `remaining-risks.md` (ordered) and `commercial-launch-checklist.md`. The owner's steps, in order:

1. Protect `main` (GitHub settings, 5 minutes).
2. Create the public `sasiroyals.github.io` forwarder repository (files ready), then make LearnersRoom private.
3. Google sign-in parts A–F (`infra/aws/README.md`), and the Lambda quota request.
4. Choose the payment provider (Paddle recommended) and open a Paddle sandbox; then a test-mode purchase end to end.
5. Turn premium protection on (README "Premium lessons").
6. Legal pages with the seller's real details and a lawyer's review; decide the refund window and purchase-record retention.
7. Only then: live payments, with an explicit go.

Also the owner's call: Tony and interview-judge accuracy (model-based retrieval needs a decision and a new blind set),
which previews of premium content stay free, and whether AI System Design is premium.

## 8. Is it ready for paying customers?

**No, not yet.** The code for paid access is built and tested (server-side premium delivery, signed webhooks,
refunds, export and deletion, monitoring, reconciliation), and the free product is live and healthy. Taking money
needs the owner steps in section 7, then a sandbox purchase verified end to end. Those steps are external actions
(accounts, provider, legal), not missing code.
