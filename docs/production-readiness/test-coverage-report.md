# Test coverage report (16 Dec 2026)

What is tested, where it runs, and the latest result. "Local" runs were on this branch in Chromium on a 4-core cloud
machine; CI runs the same suites on every pull request and on main, in Chromium, Firefox and WebKit where a suite
asks for more than one engine.

## Layers

| Layer | What | Count | Local (16 Dec) | CI |
|---|---|---|---|---|
| Content and unit tests | Lesson files well formed, every lesson's notes reachable, I150 reference solutions and hidden tests, quiz answers, generated data, build rules, licences, workflow guards, reconciliation | 4,380 tests (`pytest tests/`) | 4,380 passed | every PR |
| Infrastructure and Lambdas | Account API (isolation per account, limits, export, delete), premium pass, payments (signatures, replay, refunds, chargebacks, price and quantity), session cookie, stack (alarms, retention, deletion protection, throttles) | 84 tests (`infra/cdk/tests`) | 84 passed | every PR |
| Browser suites | Every track, lesson stepping, runners, accounts, premium locks, security (CSP, SRI, XSS, sandbox), accessibility, visibility sweeps, upgrades and rollback, responsiveness, long session, whole learner journey | 79 suites (`tests/e2e/run_all.cjs --csp`) | 77 of 79 as expected in the full run; the other 2 (`check_interview_scoring`, `check_releases`) passed when run again: both read lesson data before it had loaded while the machine was busy, a timing race in the test, not a product fault | every PR, 4 shards |
| Independent references | ML maths vs NumPy and scikit-learn; NoSQL engines vs mingo, PyMongo, redis-server, moto, Cassandra driver, NetworkX | 2 CI jobs | not rerun (no change since PR 131) | every PR |
| Performance budgets | Desktop Lighthouse ≥ 90 on 15 pages (blocking), phone report only | 15 pages × 3 runs | 99-100 (Phase 4) | every PR |
| Educational state | 822 lessons, 12,016 steps compared with golden snapshots | 1 suite | part of the browser run | every PR |

Content policy: 0 violations in every suite (report-only policy of the live site).

## Known, listed failures (not skips)

`tests/e2e/expected-failures.json` lists cases that are known and tracked; a suite fails if any **other** case fails,
or if a listed case starts passing (so the list cannot hide new problems or go stale):

| Suite | Cases | Finding |
|---|---|---|
| `check_axe.cjs` | 219 accessibility rule hits, by page, theme and rule (mostly a visible label that differs from the accessible name) | LR-A11Y-002/003, LR2-A11Y-001 |
| `check_sweep_desktop.cjs` | 6 track-size pairs where some steps need scrolling (long result lists) | LR2-VIS-001/002/004 |
| `check_sweep_phone.cjs` | 7 tracks on a phone (phone is report-only by the owner's decision) | LR2-VIS-003 |

## Not covered here

- Firefox and WebKit: cannot be downloaded in this sandbox; CI covers them.
- Anything against production other than the read-only smoke checks of the deploy workflow (the brief forbids
  destructive tests on production).
- Real Google sign-in and a real Paddle sandbox purchase: the owner's accounts are needed (tested against Cognito's
  and Paddle's documented formats with simulated signed events).
- Load tests: not run on production by design; the cost and scale model is analytical (`cost-and-scalability-model.md`).
