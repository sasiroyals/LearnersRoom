# Module lifecycle, content boundaries and execution safety (Phase 2 B10)

## Dependency map (the real one: `build.py` BUNDLES, checked by `tools/check_modules.cjs --bundles`)

| Bundle | Pages it draws | Needs | gzip KB |
|---|---|---|---|
| shell (`b/shell.<hash>.js`) | Home, hubs, Practice hub, search, credits, router, catalog, storage, accounts, rig | none | about 110 |
| course, co-py-0..24, co-java-0..21 | lesson, practice (Python/Java) | pyrun; each chapter bundle needs course | 194 + one chapter 1 to 15 |
| dsa | DSA, algorithms | kit | 345 |
| i150 | Important 150 (DSA tab) | dsa | 184 |
| sd, sd-p, sd-c, ai-p, ai-c | System Design, AI System Design (light catalog first, heavy fields on demand) | kit / sd | 200 / 196 / 284 / 44 / 96 |
| build, sdlabs | Architecture Playground, SD labs | sd (+kit) | 178 / 152 |
| sql, nosql, ml, llm | their pages | dbfx + own interview bank (+pyrun for ML, +nosql for LLM) | 180 / 284 / 234 / 226 |
| interview, mock, drills, plan | Interview, mock interview, drills, My Plan | question banks / interview / course / none | 82 / 22 / 17 / 13 |
| tony, tony-idx, tony-t0..7 | Tony | kit + its prebuilt search index; passage text in 8 shards on demand; a track only when a quiz, plan or problem needs it | 22 + 325 (index) = 364 with kit; shards 81 to 89 each |
| kit, pyrun, dbfx, iq-* | shared helpers, Python runner glue, database look, question banks | none | 7 to 40 |

Heavy runtimes are files of their own, loaded only when used:
- Skulpt: on the first Run or trace.
- Pyodide: on the first Important 150 judge run, in a worker.
- PGlite: on the first SQL query, as one engine at a time.
- The ML/LLM teaching models: on their pages.

## Lifecycle

- **Registration.** A bundle registers its pages in `PAGES` (`render`, `search`, `el`, `tab`) and its address handlers with `lrRoute(pattern, go)`. The shell knows a page's bundle from the manifest (`pages`), not from code.
- **Navigation is one event.**
  - `setMode(m)` fetches what the page needs (`lrPageNeeds` → `lrWith`), then emits `mode:leave` and `mode`.
  - No file reassigns or wraps another file's function. That is B3, enforced by `check_modules`.
  - Pages clean up when the learner leaves. On `mode:leave` the side editor closes, the practice focus ends and the DSA hero timer stops. Lesson players are killed when DSA draws again (`dsStop`), and the ML/LLM play loops stop when their pages draw again.
  - Gap: SQL keeps its one engine open after the learner leaves, so a return is instant. Phase 1 limited it to one engine at a time, about 190 MB. Closing it on leave would free that memory at the cost of a 1 to 3 s restart.
- **Newest navigation wins** (`lrSeq`, `lrNavigated`). A slow bundle that arrives after the learner moved on does not pull them back. Covered by `check_bundles`: stale navigation, retry after a failed download, SRI tamper, slow network.
- **Failure.**
  - A failed or tampered bundle shows a retry bar (`lr-retry`), never a blank page. `bundle:fail` is emitted for monitoring (off).
  - Direct links, reload and Back/Forward are covered by `check_bundles` and `check_titles`.

## Content boundaries

- **LR_META.** The shell carries ids and titles only, so Home, hubs, search and Practice counts work before any bundle: course chapters, DSA and I150 titles, SD catalog, practice ids, titles, free items.
  - Its numbers come from the same generated data the bundles carry (`check_bundles` compares them).
  - Home does not load solutions, the search corpus or Tony's library.
- **Tony's library is built ahead of time.** `tools/tony_index.cjs` exports the library the site builds from every track (`tkExport`) to `content/tony/index.json`; `build.py` turns it into `tony-idx` (terms, passage list, term weights) and 8 text shards. Tony searches the index at once and fetches the passages an answer quotes (`tkWithText`). Before, opening Tony downloaded every track (2.1 MB gzip). `check_tony` fails when the index no longer matches the content (rerun the tool after content changes).
- **Heavy SD fields.** Solutions, deep dives and long text move to `sd-p`/`sd-c`/`ai-p`/`ai-c` (`lrLight`/`lrHeavy`), so the SD catalog opens without them.
- **Stable ids are unchanged.** Hints, cross-module links (`cxRef`), My Plan tasks and progress keys all use them.
- **Course chapters on demand (B12).** The course bundle carries every lesson's id, name, title, idea and check question (the lists, Home, search, My Plan and Tony's quiz need them); each chapter's recorded runs, code, flow charts and questions are a bundle of their own (`co-<lang>-<n>`, 1 to 15 KB gzip, `build.py course_split`), fetched when one of its lessons opens, the next chapter's fetched ahead while a lesson is read. A phone lesson deep link went from 567 to 459 KB.
- **Not yet split.** DSA still carries every lesson's recorded trace, and Important 150 needs the whole DSA bundle (its total is the largest deep link, about 770 KB). Splitting those the same way is the next step.

## Execution safety

| Runtime | Where it runs | Limits and cleanup | Integrity |
|---|---|---|---|
| Skulpt (learner Python) | page | step and time limits, `input()` from the page; needs `'unsafe-eval'` (isolation proposal in `security-headers.md`) | self-hosted, SRI |
| Pyodide (judge) | dedicated worker from a checked blob | 5 s per test; on timeout the worker is killed (`ivKill`) and a new one starts on the next run | self-hosted, SHA-384 checked in the worker; other files byte-checked in CI |
| PGlite (SQL) | page (WebAssembly) | one engine at a time (Phase 1: 382→191 MB): starting one closes the other; nothing is closed in use | self-hosted, versioned folder |
| Java runner | server (off) | not active: needs the owner's go | n/a |

A worker is a separate scope, not a full sandbox: it can fetch same-origin URLs. This is acceptable because the code is
the learner's own and runs only in their own browser.

## Identity and async work

- **Profile switch and logout.**
  - Pending results are bound to the learner who started them: every write goes through `store`, which writes only into the current learner's keys.
  - A stale tab cannot write after a switch (Phase 1 write guard, `check_two_learners`, `check_profile_migration`).
  - No delayed write crosses profiles in the tests: sync, judge results and SQL progress.
- **Local profiles are conveniences, not security boundaries.** Anyone using the browser can open them; the login page says so.
- **Google account linking: finding.** When a learner signs in with Google, a profile on that browser saved with the same email is merged into the account automatically (`10-auth.js`, an approved Phase 1 migration).
  - Matching an email is not proof of ownership. Old browser-only accounts were created with whatever email someone typed.
  - Anyone on a shared browser could already move any profile into their account explicitly, so this grants no new power. The real problem is that the merge happens silently. Proposal: ask first ("A profile on this browser uses this email: move its work into your account?"). This is an owner decision because it changes approved behaviour. Recorded for the decision list.

## Session API review (accounts not active)

- Refresh token: only in an `HttpOnly; Secure; SameSite=Strict` cookie, `Path=/api/v1/session`.
- Access and id tokens: in memory only.
- Every session call must carry `Origin` equal to the site and a JSON body. That blocks cross-site forms, so no CSRF token is needed.
- Expiry and rotation: Cognito's refresh token lifetime. Revocation: `end` revokes the token at Cognito. Covered by `infra/cdk/tests/test_session.py`.
- COOP `same-origin` does not affect sign-in: it is a full-page redirect, not a popup.
- **Not verifiable until the planned domains exist** (needs the owner's go): SameSite on `learners-room.com` with `auth.learners-room.com`.
- Per-learner rate limits:
  - Tested in `infra/cdk/tests/test_api.py`: a legitimate 300-key batch sync passes, a second one in the same minute is limited, and other learners are not affected. The clock fix was folded into this PR.
  - Gap: concurrent calls are not tested. The counter is a DynamoDB atomic add, so they should count correctly, but no test proves it.

## ES modules (B3): owner chose one full conversion in the next phase

The brief asks for each track as an ES module with explicit imports. This branch stops one step short, as the brief
allows when converting everything would put the phase at risk:

- Done: navigation is one event (`mode:leave`, `mode`), no file wraps or reassigns another file's function, and no
  name is declared twice (`tools/check_modules.cjs`, in CI). Each track is its own bundle that registers its pages
  and addresses, and `check_modules --bundles` refuses a call into a bundle that has not been fetched.
- Not done: `import`/`export`. The 168 source files share one global scope with 2,934 top-level names, and the
  bundles rely on that (a bundle's functions become globals the shell calls through `PAGES` and `lrRoute`).
  Converting means naming every cross-file use as an import, which touches every file again right after the split.

Owner decision (10 December 2026): convert everything at once, as its own phase after this PR, not one track
per PR. The staged proposal below is kept for the record; the track order still serves as the conversion and
testing order inside that phase.

Staged proposal (not chosen), one track per later PR, suites green after each:
1. NoSQL first (the most self-contained: its own engine, page and question bank). `build.py` emits it as
   `<script type="module">`; it imports the shared helpers it uses from a `kit` module and registers itself.
2. Measure: size, first switch time and the suites. Stop if anything regresses.
3. Then SQL, ML, LLM, System Design, DSA/Important 150, the course and the shell, in that order.

The other option is to convert everything now in this PR, which delays it by several days and repeats the
whole verification.
