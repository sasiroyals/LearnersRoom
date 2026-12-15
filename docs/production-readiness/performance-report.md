# Performance report (Phase 4, 15 Dec 2026)

Desktop and laptop first, as the brief and the owner's 2026-12-11 decision ask. Every number below was measured on
this branch's build (`launch-phase4`), served the way CloudFront serves it (`tools/serve_dist.py`: Brotli/gzip
copies, the same cache headers), in Chromium (Playwright's pinned build) on a 4-core cloud machine. Nothing here is
from production: production still runs main (PR 130), and the sandbox cannot reach learners-room.com.
Raw results and the scripts that made them are in `evidence/phase4/`.

## Summary

| Budget (brief, Part H 31) | Target | Measured (median, spread) | Result |
|---|---|---|---|
| Home, cold cache, compressed transfer | ≤ 350 KB | 253 KB (all 5 runs) | Met |
| Track entry, incremental transfer (from Home) | ≤ 600 KB | 198-358 KB across 15 tracks (Tony 358, I150 324) | Met |
| Desktop Lighthouse performance | ≥ 90 | 99-100 on all 15 pages (5 runs each; lowest single run 97) | Met |
| Lab LCP (desktop) | ≤ 2.5 s | 0.41-1.00 s | Met |
| CLS | ≤ 0.1 | 0.000-0.052 | Met |
| Lab TBT (desktop) | ≤ 200 ms | 0-46 ms (highest single run 113 ms, Practice) | Met |
| Simulation control response (Next) | ≤ 100 ms | ordinary laptop (CPU 2x slower): 24-72 ms median per track, worst press 96 ms | Met |
| Desktop animation | 60 FPS | 60 fps during Play in every track, 0 frames over 50 ms on the laptop profile | Met |
| Field INP p75 | ≤ 200 ms | No field data: the site collects none (telemetry needs your approval) | Not measurable |

Phone numbers stay report-only (owner decision 2026-12-11); the Phase 2B report has them (phone LCP 3.5-4.7 s on
lesson pages, LR-PERF-001).

## How it was measured

- **Lighthouse**: pinned Lighthouse, `--preset=desktop`, 5 runs per page, median and range, on cores kept free of
  other work (`evidence/phase4/lhd.cjs`). Pages: the 15 of `tools/lighthouse_budget.cjs`.
- **Transfer**: `tools/nav_timings.cjs` (encoded bytes of every request, 5 runs): cold deep link and the first
  switch from an idle Home into each track. Cold deep link is reported separately from incremental entry, as asked.
- **Next response**: the browser's Event Timing API (the measure behind INP: from the click to the next frame painted
  with its result), 1440x900, up to 10 presses per lesson, 3 sessions (`evidence/phase4/resp.cjs`). Profiles: fast
  desktop (no slowdown), ordinary laptop (CPU 2x slower), slow laptop (CPU 4x slower).
- **Memory**: `tests/e2e/check_long_session.cjs` for 20 minutes in one tab.

## Baseline (before Phase 4, build of 4d357c7)

- Lighthouse desktop: 99-100 on 14 pages, Home 100. LCP 0.35-1.01 s, TBT 0-59 ms, CLS ≤ 0.052.
- Transfer: Home 253 KB cold; track entry 201-324 KB; cold deep links 452-589 KB.
- Next on a fast desktop: 24-56 ms median. On the ordinary-laptop profile: 24-64 ms median (worst press 96 ms):
  the budget was already met there.
- On the slow-laptop profile (4x): Next over 100 ms in System Design (136-160 ms median), the course (112 ms),
  SQL (112 ms), DSA (96 ms, presses up to 136 ms).

So the load budgets were already met with a wide margin. The work went to what a learner feels after the page loads.

## What was changed

### LR-PERF-004: a lesson stage is fitted once per press (commit 8137ed1)

Profiling a press of Next on the slow profile showed `lrFitStage` (the Phase 3 code that sizes the stage to the
window) as the largest cost: one press called it several times (the step bar, the guess card, the picture's redraw),
and each call measured the stage, so the browser laid the page out again in the middle of the press. The step bar also
read its own width on every step. Now the fits are gathered and run once at the end of the press, before the browser
paints (so the first frame shown is already fitted), and the bar keeps its widths from its ResizeObserver. Nothing on
screen changes: the same zoom and widths are computed, once.

Slow profile, Next median before → after: DSA 96 → 64-72 ms, ML 80 → 56, LLM 88 → 64, NoSQL 80 → 56-64,
SQL 112 → 96. On the ordinary-laptop profile the change is within run-to-run noise (it was already fast there).

### LR-PERF-005: SQL lessons after the Playground no longer freeze the page (commit 9ec3606)

The 20-minute session showed about one long task (0.5 s on average) per round of the site. Timing each learner action
found the cause: only one PostgreSQL engine runs at a time (LR2-FUNC-006, to keep memory at one engine of about
190 MB), so coming back to a SQL lesson from the SQL Playground started a new engine, and PostgreSQL's `initdb` held
the page still for about 1.1 s every time. Now the first lesson engine to be closed leaves a copy of its wiped data
directory (gzipped, about 4 MB in memory, for this visit only), and later lesson engines start from it.

Lesson engine start after a Playground visit: 1.26-1.40 s with a 1.1 s long task → 0.35-0.41 s, longest task
≤ 170 ms. No copy is kept when the learner created something the wipe cannot remove (a role, a database, a server
setting); then the next engine is a fresh one, as before. `check_sql` step 5 checks both cases. Long tasks in the
standard 6-cycle long session: 16 in total, averaging 0.29 s (were averaging 0.51 s in the 20-minute run).

### New checks so these stay true

- `tests/e2e/check_responsiveness.cjs`: one lesson per track, CPU 2x slower, 1440x900. Fails if the median Next
  takes over 100 ms, any press over 250 ms, or Play drops more than 10 frames in 3 s. It passes today with medians of
  24-56 ms, and fails as it should on a 6x slower CPU (Java 104 ms, System Design 120 ms).
- `tools/lighthouse_budget.cjs`: the desktop score budget (≥ 90) now covers all 15 pages; it covered Home, one lesson
  and Important 150 only. All 15 score 99-100.

## Bundles

No change was needed. Every page downloads only its own bundles (`check_bundles`, `tests/test_bundles.py`), every track
entry is under 600 KB, and the shared chunks (`node tools/esm/chunks.cjs`) each hold code that their users really
share: the largest are Tony's search index (341 KB compressed, Tony only), the course data (course and drills) and the
SQL engine pages (SQL pages only). The biggest single file, a SQL recorded run (1.4 MB raw), is 32 KB compressed and
loads only in its own lesson. Runtimes load only when used: Skulpt on the first Python run, Pyodide in Important 150's
judge, PGlite when a SQL lesson is edited or the Playground opens.

## Memory

20 minutes in one tab: 55 rounds of 15 pages (825 switches, 275 of them left while still loading), 55 Python runs,
55 SQL queries, 55 Tony questions, 275 simulation starts and stops. JS heap 30.6 → 33.4 MB; DOM nodes (8,338) and
event listeners (1,025) flat; one WebAssembly memory; no intervals left running; every check passed
(`evidence/phase4/long-session-20min.log`). After LR-PERF-005, `check_sql_memory` still finds one engine
(191 MB) after 20 switches, with the JS heap 9.2 → 9.5 MB.

## What is left

| Item | Why it is left | What would close it |
|---|---|---|
| The first PostgreSQL start of a visit still freezes the page 1.2-2 s (first SQL edit, first Playground visit) | PGlite runs on the page's own thread; moving it to a background worker is an architecture change (worker script under the whole-graph SRI, CSP `worker-src`) | Accepted as is: you chose on 15 Dec 2026 not to move PGlite to a Web Worker |
| On a slow laptop (CPU 4x slower) System Design Next is still 112-144 ms median | The time is the browser drawing System Design's pictures (style, layout, paint), not our code; making it cheaper means changing how those pictures are built, and they must stay exactly as they are | Accept, or a later look at SVG paint cost that keeps every picture identical |
| Field INP | No real-user data is collected | Your decision on privacy-reviewed performance telemetry (the brief requires approval) |
| Firefox and WebKit numbers | Not installable in this sandbox | CI runs both engines for function, not timing |
