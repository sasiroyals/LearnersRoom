# Learners' Python in a sandboxed frame (Phase 2B, the sandbox gate)

Status: implemented and verified locally (Chromium, Firefox, WebKit). The hosting change it needs is prepared in the
templates and is **not deployed**. Production still runs Python in the page until the owner approves the release.

## What changed

| | Before (Phase 2) | Now (Phase 2B) |
|---|---|---|
| Skulpt (course lessons, Practice, side editor, drills, ML exercises) | loaded into the page with `<script integrity>`, ran in the page | runs only in `<iframe sandbox="allow-scripts">` (`assets/run/frame.<hash>.html`) |
| Pyodide (Important 150 judge, Visualize My Code, Tony "run my code", mock interview) | a Worker of the page, same origin as the page, files from `assets/vendor` (only `pyodide.js` hash-checked) | a Worker **inside the frame**; every file hash-checked by the page and handed over as a Blob; no network |
| Page content policy | needed `'unsafe-eval'` (Skulpt compiles Python to JavaScript) | no `'unsafe-eval'` (prepared in both templates; still report-only in production until the owner enforces it) |
| Hash checks | 3 runner files | all 7 runner files (Skulpt 2, Pyodide 5) plus the frame's own engine |

Files: `src/run/frame.html` (the frame page and its content policy), `src/run/boot.js` (its one inline script, pinned by
hash), `src/run/engine.js` (Skulpt tracer and runner, the Pyodide worker, the message handling), `src/js/04r-runframe.js`
(the page side: creates the frame, checks every file and every message), `build.py run_files()`.

## What the frame can and cannot do

The frame has an **opaque origin** (sandbox without `allow-same-origin`), so it has no cookies, no localStorage, no
sessionStorage, no IndexedDB, no Cache Storage, and no access to the page's window, document, functions or data. Without
`allow-popups`, `allow-top-navigation`, `allow-forms`, `allow-modals` and `allow-downloads` it cannot open windows, move
the page, submit forms, show dialogs or download. Its content policy (`default-src 'none'; connect-src blob:`) gives it
no network: fetch, XMLHttpRequest, WebSocket, EventSource, beacons, images and scripts from any address are refused,
for the frame page, for workers it starts and for the Pyodide worker. The page never sends it learner data: only the
program, its typed input, and the public runner files.

Learners' Python inside the frame additionally cannot import `document`, `webbrowser`, `urllib`, `processing`, `webgl`,
`image`, `turtle` or `signal`, and Skulpt's `jseval()` (which ran JavaScript from Python) is removed.

## Threats and controls

| Threat | Example | Control | Proof (tests/e2e/check_sandbox.cjs unless named) |
|---|---|---|---|
| Code from someone else steals another profile's data on this device | a "solution" pasted from a forum reads `localStorage` | opaque origin; no `document` module; no `jseval` | JavaScript in the frame cannot read storage, cookies, IndexedDB, `parent.document`, `parent.localStorage`; the probe note is unchanged |
| Code acts as the learner (privileged actions) | Pyodide `js.fetch('/api/...', credentials)` with the session cookie | frame has no network (`connect-src blob:`); cookies never reach the frame | fetch, XHR, WebSocket, beacon, image, worker fetch/importScripts, Pyodide `js.fetch` / `XMLHttpRequest` / `WebSocket` / `importScripts`: **0 requests reached the server** |
| Code calls the page's functions | `parent.lrSetSession('evil')` | cross-origin window | throws; signed-in learner unchanged |
| Code navigates the page or opens windows | `top.location = ...`, `window.open` | no `allow-top-navigation` / `allow-popups` | page URL unchanged, no new window |
| The frame navigates itself away | `location = 'https://elsewhere'` | the page closes a frame that loads a second time; the next run gets a new frame | frame replaced, next run works |
| Forged or malformed results | another window or frame posts `{kind:'result'}`; the frame sends a wrong shape | page accepts a message only from its frame's window, origin `null`, `{lr:'run', v:1}`, a known kind, the id of a job it is waiting for, and a result of the expected types and sizes (`pyCleanTrace`, `pyCleanRun`, `pyPlain`); a wrong shape replaces the frame | forged results ignored; wrong shape refused and frame replaced; a forged recording full of HTML renders as text (`window.__pwned` stays unset) |
| Result lands in another learner's profile | learner switches while code runs | each job remembers the learner; a result for another learner is dropped; a learner change gives a new frame (no Python state carries over) | mid-run switch: result dropped with a message; module change by learner A invisible to learner B |
| Endless loop / recursion | `while True: pass` | Skulpt time limit (4 s run, 600 steps trace), yields every 50 ms; page watchdog removes the frame after 12 s (run) / 30 s (trace); judge limit 5 s per test | loop ends with TimeLimitError, page timers keep running; recursion ends with an error |
| Memory exhaustion | `[0] * 10**9`, `'a' * 10**9`, `range(10**9)`, doubling text | memory guard in the engine: checks size **before** repetition, joining and `range()`; 20 million values per run | each ends with MemoryError in under 0.4 s; next run works |
| Output flood | `while True: print('x' * 1000)` | 100,000 characters (run), 20,000 (recording), replies over 32 MB not sent | stopped with OutputLimit at the cap |
| Huge recording | big list traced for 590 steps | recording stops at 1,000,000 values (TraceLimit) | stopped |
| Work continues after Stop | Stop pressed during a loop | cancel removes the frame; its jobs end at once | ends in < 1.5 s, frame gone, **no message** for 5 s afterwards, next run works |
| Changed runner files (supply chain) | a modified `skulpt.min.js` or `pyodide.asm.wasm` | page checks SHA-384 of each file before handing it over | `check_sri.cjs`: each of the 7 files and the engine, changed by one byte, is refused, nothing runs, learner is told |
| HTML from output reaching the page | `print('<img onerror=...>')` | all renderers escape (unchanged); results are plain data | forged recording renders as text; `check_xss.cjs` |

The suite also checks that the page itself cannot evaluate text (its content policy enforced without `'unsafe-eval'`),
that the frame is exactly `sandbox="allow-scripts"`, and that no request leaves the site at all.

**The suite catches mistakes.** Deliberately broken copies, each caught: frame with `allow-same-origin` (caught by the
attribute check; the header's own `sandbox` directive still kept the frame opaque), no sender check (forged result
accepted), no learner check (result kept after a switch, same frame for the next learner), frame allowed to connect
(`connect-src blob: https:`: worker and Pyodide requests reached the server, without cookies).

## Still possible (residual risks)

1. **Only if JavaScript runs inside the frame** (it cannot from Python now that `jseval` and the page modules are gone;
   this would need a Skulpt or Pyodide escape): WebRTC may be present, and the frame can navigate itself. Neither reaches
   learner data, because the frame never has any: the worst case is sending out the learner's own program. The page
   closes a frame that navigates.
2. **Same process.** Chromium (as tested) and WebKit run the frame in the page's process; a frame that exhausts memory
   would close the tab (the same was true before, in the page). The memory guard stops the one-step explosions; a
   comprehension over a range of up to 2 million numbers can still use about 0.2 GB, and an endless comprehension over
   `itertools.count()` about 0.5 GB before the 4 s limit.
3. **Results are self-reported.** A learner can make their own tests "pass" (for example with `js.postMessage` in the
   judge). Progress is the learner's own and local; it is not a security boundary.
4. **Production needs the hosting change first.** Today the site sends `X-Frame-Options: DENY` for every file, so the
   frame cannot open in production until the hosting stack is updated with `RunFrameHeaders` and the `/assets/run/*`
   behavior. If the site were released first, Python would show "The Python runner was blocked from opening" (there is
   no silent fallback to running in the page). Release order: stack update, then site.
5. **The page's content policy is still report-only in production.** Dropping `'unsafe-eval'` is prepared; enforcing
   the policy is a separate owner decision.

## Kept the same for learners

`input()` (typed inputs, as before), line-by-line tracing, the memory view, Visualize My Code and every lesson's steps:
`check_edu_state.cjs` with `EDU_ONLY=live,course` compares 236 course lessons (3,402 steps) and 5 live runs (Skulpt
course code, Visualize My Code, Important 150 "Watch it run") with the recordings made before the change: identical.
New only when a limit is reached: MemoryError, OutputLimit and TraceLimit messages in plain words.

## Hosting change (prepared, not deployed)

`infra/aws/learnersroom-hosting.yaml` and `learnersroom-staging.yaml`:

* `RunFrameHeaders`: `Content-Security-Policy: sandbox allow-scripts; frame-ancestors 'self'; default-src 'none';
  script-src 'unsafe-inline' 'unsafe-eval' 'wasm-unsafe-eval' blob:; worker-src blob:; connect-src blob:; base-uri 'none';
  form-action 'none'` (enforced; the frame's own meta policy narrows scripts to its one hashed boot script),
  `X-Frame-Options: SAMEORIGIN`, `Referrer-Policy: no-referrer`, the site's Permissions-Policy,
  `Cross-Origin-Resource-Policy: same-origin`.
* a `/assets/run/*` cache behavior using it (same bucket, cache policy and viewer function as the site).
* the site's report-only policy without `'unsafe-eval'`.

`tests/test_headers.py` checks all of this; every browser suite serves `assets/run/` with these headers
(`tests/e2e/lib/site.cjs`). `cfn-lint` passes both templates. The deploy workflow needs no change (`assets/` is already
uploaded).
