# Phase 1 closeout (audit Phase 2, Part A)

Prepared locally. Not pushed and not opened: it waits for the owner's go.

**Merging this PR to `main` deploys production.** `deploy-aws.yml` runs on `workflow_run` after the `main` checks pass,
so a merge is a release. Merge only after the release gates below.

## What it does

Closes the open ends of Phase 1 (PR #120, live since main 3ca68a7): the items the audit's Phase 2 brief listed as
Part A (A1-A10). One commit per finding or closely related fix, oldest first:

| Commit | Finding | Change | Proof |
|---|---|---|---|
| 7eb529e | LR-CONTENT-002 | Course lessons say "recorded from a real run, replayed step by step", not "live". | `tests/test_recorded_wording.py` |
| e844831 | LR-SEC-003 | One-page review of the sign-in session API: domain, cookie, origins, logout, lifetimes. | `docs/accounts/session-api.md` |
| 25e35b9 | LR2-EDU-001 | Export every rewritten and shared DSA reason for review (110 per-outcome, 153 shared, 17 reworded). | `tools/export_dsa_reasons.cjs`, `docs/phase1-closeout/dsa-reasons.csv` |
| 26217fb | LR2-FUNC-005 | ML pictures never draw a negative size mid-glide (frame time before start is clamped). | `check_ml_motion.cjs` fails before, passes after |
| 7d728fc | LR2-FUNC-006 | One PostgreSQL engine at a time on the SQL pages (382 to 191 MB after visiting all SQL pages). | `check_sql_memory.cjs` |
| d73f58a | LR-FUNC-003 | Mock interview: term lists and contradictions earn no credit; a known mistake earns nothing, not half. | `check_interview_scoring.cjs` (lists 30/40 to 0, contradictions 19/35 to 7) |
| a4a2538 | LR2-FUNC-003 | Tony measured on the audit's original 40 questions and a frozen held-out set (no tuning on it). | `tests/tony/heldout.json` |
| f9a59e3 | LR-SEC-002 | Profile migration keeps a versioned backup (`lr.bak.profiles.1`, names and dates only, no hashes), restores from it, and can be rolled back. Fixes an empty leftover profile after Google sign-in with an old profile's email. | `check_profile_migration.cjs` on storage captured from the real d0f4f8b build (20 failures before, 0 after); `check_accounts` step 10b; rollback reader in `tools/rollback/` |
| aa097f6 | SD phones (A9/A9b) | A data tag left off the phone board is said in words; a guess's answer comes first; board height fits the scenario. | `check_sd_workspace.cjs` (41 problems on 5 boards before, 0 after) |
| 26dfff4 | SD phones, Firefox | The camera frames a part's name with its halo stroke. | `BROWSER=firefox check_sd_workspace.cjs` (49 to 1) |
| 6cd1a1a | A8 | Firefox and WebKit runs of accounts, two learners and SD; Brotli/gzip/plain decoding; real-cookie sign-in in all three engines. Fixes a WebKit "ResizeObserver loop" error in the step bar. | `check_decoding.cjs`, `check_session_engines.cjs` |
| 111d294 | A4 | The visibility sweep in the audit's shape, System Design included, with a written definition of one "problem". | `tests/e2e/lib/sweep.cjs`, `tools/sweep_report.cjs`, `docs/phase1-closeout/sweep/` |

## Tests run locally

- `python3 -m pytest`: 3945 passed, 1 expected failure (the Phase 2 shell budget).
- `node tests/e2e/run_all.cjs` in Chromium (two shards): 58 of 58 suites as expected, 55 passed and 3 expected
  failures (axe; visibility sweep desktop 26 problems, phone 7). The sweep counts rose from 24 and 6 only because
  System Design is now measured too (2 desktop lines, 1 phone line); every other line is unchanged.
- Firefox 155 and WebKit 26.6: `check_accounts`, `check_two_learners`, `check_sd_workspace`, `check_decoding`,
  `check_session_engines`.

## Known limits

- WebKit `check_two_learners` passed 3 of 4 runs; 1 run showed the wrong learner after a switch. Not explained yet.
- Firefox: one System Design phone step (disaster recovery #3, step 4) still frames a part badly; the Phase 1 build has it too.
- Interview: answers in a learner's own words earn 103 of 150 points; the rules recognise fewer paraphrases than they should.
- Tony: held-out top-1 27/48 and 6 questions wrongly answered "not covered".

## Release gates (before merging)

1. CI passes on this branch.
2. Staging. Not built yet; it needs its own credentials, its own data, its own deploy role and access restriction.
   `noindex` only keeps it out of search results; it is not access control.
3. A check on a real iPhone and a real Android phone (sign-in, profile switch, SD phone view).

## Rollback

Revert the merge on `main`; the deploy republishes the previous build. Learners whose profiles were migrated keep
working on the old build only with the reader in `tools/rollback/` (see its README); without it, the old build
refuses migrated profiles after logout, but nothing is deleted.
