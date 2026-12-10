# Phase 2: architecture, speed and the owner's add-ons (audit Phase 2, B2-B13)


**Merging this PR to `main` deploys production.** `deploy-aws.yml` runs on `workflow_run` after the `main` checks pass,
so a merge is a release. Merge only after the release gates below. This PR also carries the CI fix (eed0d63) that the
closeout merge (PR #122, main cbcccd2) still needs: production runs main 3ca68a7 (Phase 1) until this PR's checks pass.

## What it does

Turns the one 2.8 MB page into a shell plus one bundle per track, measured against the brief's budgets, and folds in
what the owner asked for on 2026-12-09/10 (vivid System Design parts, every module richer, one Practice hub). Every
switch that touches infrastructure, monitoring or the content policy is prepared and **off**. One commit per finding or
closely related fix, oldest first:

| Commit | Item | Change | Proof |
|---|---|---|---|
| 532fed7 | Owner ask | System Design parts in colour with glow, hover and traffic pulse, bigger; 6 part kinds that were invisible are drawn. | `tests/test_rig_glyphs.py` (2 failed before); `check_sd_board` 0 overlaps |
| e3f0a60 | CI flake | Per-learner limit tests hold the clock. | `infra/cdk/tests` |
| e17c0e9 | Owner ask | One Practice hub for every subject; drills under Interview; lessons try code in a side editor. | `check_practice_hub.cjs` |
| 2b520f4 | B3 | Page events replace cross-file wrapping; one name per file. Fixes the interview clock (NaN:NaN). | `check_interview_mode.cjs` fails before |
| 4ea31af | LR-PERF-001 (B2) | Shell + hashed per-track bundles with SRI; loader with Try again; old addresses work. | `tests/test_bundles.py`, `check_bundles.cjs`, `check_modules.cjs --bundles` |
| 53f349e | LR-ENG-003 (B7) | First visit follows the device's light/dark setting. | `check_theme.cjs` fails before |
| edb0370 | LR-SEO-001 (B6) | Title and description per address, robots.txt, sitemap. | `tests/test_seo.py`, `check_titles.cjs` fails before |
| 30cede2 | LR-SEC-003 (B4) | No inline app code; report-only content policy with no report address; missing headers prepared. | `tests/test_headers.py`, `check_csp.cjs`, `run_all --csp` |
| eed0d63 | CI | Browsers and brotli for the closeout suites; time limits; shard timings. | `tests/test_ci.py` |
| ebc6e1c | Owner ask | Chapter progress rings in each subject's colour; live binary search on DSA; 320 px top bar fits. | `check_rich.cjs` |
| 580f0cd | LR-SEC-003 (B4) | Skulpt and Pyodide served from our own site (owner's choice); jsDelivr gone. | `tests/test_sri.py`, `tools/sri.py --npm` |
| 377e366 | LR-SEO-001 | All 4,072 audit routes crawled on the split site; own titles for questions and problems. | `tools/crawl_routes.cjs`, `check_titles.cjs` |
| 4587db8 | DSA hero | Room below it on tablets and phones. | `check_rich.cjs` |
| 551eb3a | B8 | Edge locations as a parameter; cache plan checked; cost/latency note. | `tests/test_hosting.py`, `docs/phase2/edge-and-cache.md` |
| bca6446 | LR2-OPS-001 (B5) | Real-visitor monitoring prepared and off; CDN logs switch (off); live smoke check after each deploy. | `check_monitor.cjs`, `docs/phase2/monitoring.md` |
| a9a85fd | B10/B11 | Module lifecycle, scale and cost model, path-URL proposal; CloudFront stand-in. | `docs/phase2/*.md` |
| 8698935 | B8 | All CloudFront edges (owner's choice); PriceClass_200 stays the way back. | `tests/test_hosting.py` |
| e212ead | LR2-OPS-001 (B5) | Own monitoring endpoint (owner's choice), off unless `monitor: on`. | `infra/cdk/tests` |
| e8b9459 | LR-PERF-001 (B12) | A deep link fetches its whole bundle closure at once. | `check_bundles.cjs` deep-link case fails before |
| 0d1160a | LR2-TEST-001 | Suites run on the split build; expected failures tracked case by case; CI runs under the policy. | `tests/e2e/lib/cases.cjs`, `expected-failures.json` |
| a545416 | B9 | Lighthouse budgets in CI (Home, a lesson, an Important 150 problem; mobile and desktop). | `tools/lighthouse_budget.cjs`, `tests/test_ci.py` |
| b38d4db | Build | Rebuild index.html and bundles from the sources above. | `check_build.cjs` |
| c4fe1e9 | B13 | Loading, Try again and new-learner states at 6 sizes, both themes; reduced motion. | `check_states.cjs` (62 checks) |
| f131cc7 | LR-PERF-001 | Tony's library built ahead of time: opening Tony 364 KB gzip (was 2.1 MB). | `check_tony.cjs` 1b, `test_bundles` |
| e68db9d | B12 | Deploy test: old tabs, interrupted upload, missing bundle, rollback. | `check_deploy.cjs` (10 checks) |
| d7ada61 | LR2-TEST-001 | Suites with long case lists no longer cut the list off in a pipe. | `run_all` judge |
| 20a0f3e | LR-PERF-001 (B12) | Phone speed: own typefaces, Home painted before the code, course chapters on demand, deep links show a loading line instead of Home. | `check_bundles.cjs` section 8, `test_bundles` |
| 66af154 | LR-PERF-001 | `check_catalog` waits for Home's deferred track list (assertion unchanged). | `check_catalog.cjs` |
| 420cef5 | SD in Firefox | Long part names squeezed on the `<text>`: Firefox ignores `textLength` on a `<tspan>` and drew them past the board's edge. | `BROWSER=firefox check_sd_workspace` 30 problems before (closeout build too), 0 after; CI step |
| 5cd2a6e | LR2-TEST-001 | Deep-link order check holds each bundle 400 ms, so CPU load can't read as sequential loading. | fails on the build before e8b9459, passes now |
| d394e72 | B3 | ES-module staged plan for the owner; current theme-script hash in the docs. | `docs/phase2/module-lifecycle.md` |
| aab2316 | B3 | Owner chose one full ES-module conversion as the next phase. | `docs/phase2/module-lifecycle.md` |
| 215a25f | B9 | The Lighthouse budgets this build still misses, with their measured medians. | `tools/lighthouse-known-misses.json` |
| 6df2ef3 | B1 engines | The Practice hub no longer downloads the Python engine (Skulpt) it does not use. | `check_practice_hub.cjs` fails before |
| 515f837 | LR2-TEST-001 | `check_practice_hub` waits for the lesson itself (chapters load on demand). | 4 of 4 runs pass |
| a83af1e | Owner's choice (SQL) | SQL lessons open on a run recorded from the real engine (78 lessons, one bundle per level); the engine is fetched on "Your SQL", started on typing, and every Run is live. | `check_sql_runs.cjs` (2 failed before), `tests/test_sql_runs.py` |
| d0c64a8 | Owner's choice (accounts) | Google sign-in asks before a same-email profile on the browser joins the account. | `check_accounts` 10b/10c: 4 failed before; Chromium, Firefox, WebKit |
| 2aa907d | CI | NoSQL vector oracle takes BM25 and rank fusion from the kit (moved there by the split). | `nosql-oracles` job |
| 968aa81 | LR-PERF-001 | SQL lesson drawn once with its stage; the stage keeps its tallest step's height. | `check_sql_runs` phone layout shift 0.304 before, 0.004 after |
| 39b6c71 | LR-SEC-003 | The SQL stage's step view recorded as a reviewed HTML write. | `check_html_sinks.cjs` |
| 17571f7 | LR2-A11Y-001 | The step slider has values from the start (axe flapped on lessons still loading); SQL memory suite traces its steps on CI. | `check_sql_runs` slider check fails before; `check_axe` |
| a521ee9 | Docs | This text: today's commits and numbers. | |
| 18ee70a | B9 | Two Lighthouse misses CI now meets are removed, so they are enforced; CI's numbers next to the local ones. | `lighthouse` job |
| 12b18db | LR2-FUNC-006 | `check_sql_memory` counts WebAssembly memories through weak references: the heap walk it used crashed GitHub's runner. | with the one-engine fix switched off it reports 2 engines (382 MB) and fails |

## Budgets (B12)

Lighthouse 13.7.0, median of 5 runs per page and preset, the same local CloudFront stand-in before (main 3ca68a7)
and after. Phone = Lighthouse's slow 4G with a 4x slower CPU. Full tables, ranges and raw JSON are in the report.

| Page | Phone before → after | Desktop before → after |
|---|---|---|
| Home | 27 → **95** (LCP 16.2 → 1.9 s, 2,719 → 267 KB) | 57 → **100** |
| Python lesson | 27 → **84** (LCP 14.9 → 4.0 s) | 55 → **100** |
| DSA lesson | 27 → **71** | 62 → **99** |
| System Design | 28 → 67 | 61 → **99** |
| Important 150 problem | 29 → 64 | 64 → **98** |
| SQL / NoSQL / ML / LLM lesson | 23 / 27 / 27 / 27 → **71** / **71** / **75** / 63 | 35 / 53 / 53 / 56 → **99** / **99** / **98** / **97** |

- Home: 267 KB with everything a usable Home needs (budget 350). Largest track with its needs: 594 KB gzip (budget 600).
- Missed: phone LCP on every track page (4.0 to 6.2 s against 2.5), phone TBT on the track pages, phone score on
  System Design, Important 150 and LLM. The SQL lesson now opens on a recorded run (owner's choice): phone 33 → 71,
  LCP 28 → 4.7 s, 4.8 MB → 505 KB, layout shift 0.003. All are LR-PERF-001; the CI pages are listed in `tools/lighthouse-known-misses.json`.
- Phone first switch from Home (slow 4G): 1.5 to 2.4 s for most tracks; Important 150 3.3 s, System Design 3.2 s and
  LLM 3.6 s miss the 3 s goal. Second visits are under 0.2 s.

## Tests run locally

- `python3 -m pytest`: 4,008 passed, 0 failed, 0 expected failures (the 350 KB Home test now passes and is unmarked).
- `infra/cdk`: 48 passed.
- `node tests/e2e/run_all.cjs --csp` in Chromium (two shards): 68 of 68 suites as expected: 65 passed, 3 expected
  failures tracked case by case (axe 221 cases; visibility sweep desktop 26, phone 7: Phase 3/4 findings). Content
  policy: 0 violations.
- Firefox 155 and WebKit 26.6: `check_accounts`, `check_two_learners`, `check_sd_workspace`; all three engines:
  `check_decoding`, `check_session_engines`.
- `tools/check_modules.cjs` (and `--bundles`), the 4,072-route crawl (0 errors, 0 blank, 0 overflow, 0 policy reports).

## Switched off in this PR (each needs its own go)

- Content policy is **report-only with no report address**: nothing is collected.
- Real-visitor monitoring (`config/monitor.json` absent, `monitor` not `on` in `cdk.json`): no observer, no request.
- CloudFront access logs (`EnableAccessLogs=no`).
- Accounts and the Java runner stay as Phase 1 left them (off until the go-live steps).
- Staging: template only, not created.

## Known limits

- Budgets still missed are listed above with their real numbers and in `tools/lighthouse-known-misses.json`. They are
  all on track pages whose bundle is still one piece (DSA and Important 150 above all); the course shows the fix
  (chapters on demand).
- ES modules (B3): not converted. Navigation events and the no-wrapping check are done. The owner chose one full
  conversion as its own next phase (`docs/phase2/module-lifecycle.md`).
- `'unsafe-eval'` stays in the content policy for Skulpt until Skulpt runs in a worker (proposal, about 2 days).
- `mobile | i150 | tbt` sits on the 200 ms line on CI (169 / 251 / 280 ms in three runs): the Lighthouse job can fail on
  a run where it is met, because a listed miss that is met must be removed. The fix is the next speed step (split DSA
  by chapter).
- Lab numbers only: no real phone, no field data (monitoring is off).
- Interview own-words recall (103 of 150) and Tony's held-out top-1 (27 of 48) are unchanged from the closeout.

## Release gates (before merging)

1. CI passes on this branch, including the new `lighthouse` job (fails on any miss not listed in
   `tools/lighthouse-known-misses.json`).
2. Staging, when the owner says go: deploy this build there first and run `tools/smoke_live.cjs` against it.
3. A check on a real iPhone and a real Android phone: Home, a lesson, an Important 150 problem, System Design phone view.
4. The hosting stack update (SiteHeaders v2, edges) is a CloudFormation change: review the change set before applying.

## Rollback

Revert the merge on `main`; the deploy republishes the previous build. Bundles are named by content hash and kept
30 days plus the last 3 deploys, so a tab still open on this build keeps loading its own bundles after a rollback, and
a tab on the old build keeps working after this one goes live (`check_deploy.cjs` covers both directions). The
hosting stack change rolls back by redeploying the previous template (Managed-SecurityHeadersPolicy, PriceClass_200).

🤖 Generated with [Claude Code](https://claude.com/claude-code)

https://claude.ai/code/session_01KRKXeAuD2Jv2YjusRM1huE
