# Findings

62 findings: 0 P0, 12 P1, 31 P2, 19 P3

## LR-COM-001 (P1) 

- Module: Commercial
- Status: Still open
- Evidence label: Verified browser observation
- Effort: Large

**Problem.** There is no pricing, checkout, privacy policy, terms, refund policy or contact route.

**Evidence.** Production: /privacy, /terms, /pricing return 403; footer links are Python course, Java course, Practice, System Design, Open-source credits; no such strings in the source.

**Root cause.** Not built yet.

**Student impact.** No way to ask for help or learn how data is handled.

**Business impact.** Cannot legally or practically take payment; app-store and payment-provider review would fail.

**Recommended fix.** Privacy policy and terms (accurate about browser-only storage today), contact address, pricing page describing the planned split; then checkout with a payment provider and entitlement webhook.

**Dependencies.** Legal text; payment provider

**Acceptance criteria.** Pages reachable from the footer on every screen; checkout tested end to end in a sandbox.

## LR-CONTENT-001 (P1) 

- Module: Important 150
- Status: Still open (now deliberate; needs owner and legal decision)
- Evidence label: Verified source-code finding
- Effort: Small

**Problem.** All 150 problem titles are identical to LeetCode titles, and each page links to leetcode.com.

**Evidence.** docs/i150-originality/README.md (2026-12-07): "Every title therefore equals its LeetCode title; this is deliberate and is listed for legal review." Page: "Also on LeetCode as " with a not-affiliated note (29-i150.js:306). The repository's own check found no shared test inputs and no six-word overlaps with public statements; Byte Sized Algorithms was not compared. Function names keep the earlier titles (best_trade for "Best Time to Buy and Sell Stock").

**Root cause.** Owner decision to use familiar names.

**Student impact.** Familiar names help; function names that differ from titles confuse slightly.

**Business impact.** Trademark and terms-of-use exposure for a paid product; dependence on a competitor's catalogue.

**Recommended fix.** No change made (owner instruction). Decision needed before charging: legal review of using the names and links commercially; if kept, add a visible attribution policy and remove the names from marketing.

**Dependencies.** Legal review

**Acceptance criteria.** Written legal sign-off recorded in docs/legal before paid launch.

## LR-DATA-001 (P1) 

- Module: Accounts / progress
- Status: Still open (larger)
- Evidence label: Verified browser observation
- Effort: Medium

**Problem.** Five modules are outside account isolation and sync: one learner's Tony conversations and SQL, NoSQL, ML and LLM progress stay in the browser after logout and are inherited by the next person who signs in.

**Evidence.** Local test on the frozen build: user A signed up, chatted with Tony and opened NoSQL, ML and LLM lessons, then logged out. Keys still present: lr.tony.chats, lr.nosql.*, lr.ml.*, lr.llm.* (course keys were parked under lr.acct.). A logged-out visitor and then user B, on the same browser, saw A's Tony conversation in "Past conversations". Source: the sync allowlist in src/js/10-auth.js:12 and infra/cdk/lambda/api/handler.py:23 lists course, sd, op, algo, drill, daily, plan, notes, dsa, i150, build, coach, iq, last only.

**Root cause.** The allowlist was written before the SQL, NoSQL, ML, LLM and Tony modules existed and has not been extended; logout parks only allowlisted keys.

**Student impact.** On a shared or family computer another person can read your questions to Tony and takes over your progress in four courses. When server accounts are switched on, progress in those courses will not follow the learner to another device.

**Business impact.** Privacy defect on shared devices today; data-loss complaints the day sync launches. Covers about 313 lessons, 260 problems or exercises and all Tony history.

**Recommended fix.** Derive the allowlist from the learning catalog (one prefix per registered module) in both client and Lambda; park or clear every lr.* learning key on logout; extend the existing two-learner test (tests/e2e/check_audit.cjs:35, which checks only i150, notes, course and dsa keys) to every module and assert nothing crosses.

**Dependencies.** None

**Acceptance criteria.** Two-user test passes for every module in the catalog; adding a module without a sync prefix fails CI.

## LR-FUNC-001 (P1) 

- Module: Java
- Status: Still open
- Evidence label: Verified browser observation
- Effort: Medium

**Problem.** Java code cannot be run or practised: 100 Java lessons, zero Java practice problems, Important 150 Java disabled.

**Evidence.** #/practice/java: "Java problems arrive with the Java runner. Switch to Python to practice now, or use the blank editor to read and edit Java." Important 150 says Java is not run until the accounts stack enables it (config/accounts.json 403 in production). Deep links #/practice/java/ show the Python problem. The runner is built and capped at 3 concurrent runs.

**Root cause.** Java needs a server; accounts backend is not live.

**Student impact.** A Java learner can watch but never write and test code.

**Business impact.** Half of the "Python and Java" promise on the home page.

**Recommended fix.** Turn on the accounts stack and the runner for signed-in users; raise concurrency with a per-user limit; hide the Java practice tab until it works.

**Dependencies.** Accounts live; LR-SEC-005

**Acceptance criteria.** A signed-in learner submits a Java answer and gets real test results; the limit protects cost.

## LR-FUNC-003 (P1) 

- Module: Mock interview
- Status: Still open
- Evidence label: Verified browser observation
- Effort: Medium

**Problem.** The mock interview gives "Lean hire" to answers with no content.

**Evidence.** Python mock interview (5 questions, 5 follow-ups) answered three ways. The same content-free 38-word sentence every time: verdict "Lean hire", Communication "Strong", Depth of understanding "Good" ("your follow-up answers added about 1 key point each") although the card also says "covered 0 of their 22 key points". Repeating each question back: 5 of 22 key points credited, "Lean no hire", Communication "Strong". "Not sure." each time: "No hire".

**Root cause.** 31-interviewer.js: Communication is the average words per answer (>= 25 words scores 4 of 4, line 376-377); a key point counts when 40% of its longer words appear anywhere (ivCovers); the verdict averages the scored dimensions (line 451); unmatched follow-ups of 20+ words score 2.

**Student impact.** A learner who rambles is told they are near hire level. Incorrect evaluation is worse than none because it is believed.

**Business impact.** The interview feature is positioned as preparation for real interviews and is part of the premium plan.

**Recommended fix.** Cap the verdict by knowledge: no "hire" band below 50% key-point coverage; score Communication only on answers that cover at least one key point; do not credit terms that appear in the question; show "not enough evidence" instead of a verdict when coverage is under a floor. Add these three scripted answer styles as regression tests.

**Dependencies.** None

**Acceptance criteria.** Filler and echo scripts both end "No hire" (or "Not enough evidence"); a model answer from the bank ends "Hire" or better; tests in CI.

## LR-PERF-001 (P1) 

- Module: Platform / delivery
- Status: Still open (worse)
- Evidence label: Measured performance result
- Effort: Large

**Problem.** Every route loads the entire product: one inline script of 11.75 MB and 553 KB of CSS, now 12.33 MB (9.38 MB at the first audit).

**Evidence.** index.html = 12,333,713 B: one inline script 11,753,875 B (95.3%), one style block 553,111 B. 153 JS files and 681 content files are concatenated by build.py. Best-case compressed size 2.71 MB (Brotli q11). Lighthouse 12 mobile lab, Home: performance 27 to 28, LCP 16.9 to 17.1 s and total blocking time 1.7 to 2.0 s over three runs even with Brotli compression (first audit: 26, 13.7 s); desktop 54, LCP 3.0 s.

**Root cause.** Single-file build (build.py) with all lesson content inline; no route-level loading.

**Student impact.** Long first load and high memory on phones; every deploy re-downloads everything because the one file changes.

**Business impact.** CDN cost grows with every lesson added; the 10 MB CloudFront limit has already been crossed once (LR2-PERF-001).

**Recommended fix.** Keep the single-page app and the build script, but emit a small shell (router, top bar, home, design tokens) plus one content-hashed bundle per track (course-py, course-java, dsa, i150, sql, nosql, ml, llm, sd, aisd, build, interview, tony index), loaded on first entry to the track and cached for a year. No framework migration is needed.

**Dependencies.** LR2-PERF-001 first (hours); then this

**Acceptance criteria.** Home transfers = 80 on Home and >= 70 on a lesson; unchanged tracks are served from cache after a deploy.

## LR-SEC-004 (P1) 

- Module: Premium content / commercial
- Status: Still open
- Evidence label: Verified source-code finding
- Effort: Extra Large

**Problem.** Everything planned as premium is shipped to every browser, and the lock is a client-side constant.

**Evidence.** src/js/07b-access.js: `const LR_LOCKS_ON = false`, `lrHasFullAccess(){ return false; }`; all DSA, Important 150 (including reference solutions and tests), System Design and interview answers are inside the public index.html. The handler has an ENT#full_access record shape but no purchase path exists.

**Root cause.** Locks were designed (tiers, previews, Tony respects lrCanSee) but server-side delivery was deferred.

**Student impact.** None today (everything is free).

**Business impact.** The premium tier cannot be enforced; content can be copied wholesale from one file. Blocks paid launch.

**Recommended fix.** Deliver premium tracks as separate bundles behind CloudFront signed cookies issued by the API after an entitlement check (ties to LR-PERF-001 bundle split); keep previews in the public bundles.

**Dependencies.** LR-PERF-001, accounts live, payment provider

**Acceptance criteria.** An unauthenticated or unentitled request for a premium bundle returns 403; previews still load; automated test for both.

## LR2-EDU-001 (P1) 

- Module: DSA
- Status: New
- Evidence label: Verified browser observation
- Effort: Small

**Problem.** The binary search lesson shows the wrong reason on every "too big" step; two-pointers has the same mismatch.

**Evidence.** #/dsa/learn/binary-search, step 10 of 15, 1440x900 light: caption "56 is bigger than 23. The list is sorted, so every box to its right is too big as well." and directly under it "Sorted order means every value left of mid is even smaller, so none of them can be the target." Two-pointers step 5: "12 is too big..." with the reason "a too-small sum can only grow by moving lo right." Found by scanning all 4,217 DSA steps for explanations that contradict their step.

**Root cause.** The "why" text is keyed to the code-line tag (why.lt in content/dsa) and shown whenever that line runs, whichever way the comparison went (27-dsa.js:196-197).

**Student impact.** The sentence that is meant to justify discarding half the list describes the opposite half. A beginner who reads it carefully is taught a false statement at the exact moment the idea should click.

**Business impact.** A correctness error in the flagship algorithm of the free DSA track undermines trust in every other explanation.

**Recommended fix.** Key reasons by outcome (for example why.lt.true / why.lt.false) or attach the reason to the step tag that follows the branch; add a content test that every step with a comparison has a reason for the branch taken.

**Dependencies.** None

**Acceptance criteria.** On binary-search every "bigger" step shows a right-half reason and every "smaller" step a left-half reason; the automated scan reports zero branch-mismatched reasons across all DSA lessons.

## LR2-PERF-001 (P1) 

- Module: Platform / delivery
- Status: New (regression)
- Evidence label: Measured performance result
- Effort: Small

**Problem.** Production serves the whole application uncompressed: 12.33 MB over the wire on every fresh load (3.09 MB at the previous audit).

**Evidence.** Read-only production check on 2026-12-09 02:58 UTC: /index.html content-length 12,333,713, no Content-Encoding, transferSize 12,334,013 B, cache-control no-cache. SHA-256 equals the frozen build. CloudFront documentation: objects are compressed only between 1,000 and 10,000,000 bytes. Local measurement of the same file: gzip -9 3.49 MB, Brotli q9 2.96 MB, Brotli q11 2.71 MB. Lighthouse 12 lab, page served uncompressed as production does: mobile first paint 61 s and LCP 63 s (17 s with Brotli); desktop LCP 10.3 s against 3.0 s with Brotli and 2.4 s at the first audit.

**Root cause.** index.html grew from 9.38 MB to 12.33 MB between PR #93 and PR #119 and crossed CloudFront's 10 MB automatic-compression limit. The hosting template sets Compress: true (infra/aws/learnersroom-hosting.yaml:134) but the deploy uploads the raw file (deploy-aws.yml "upload files").

**Student impact.** A learner on a 1.6 Mbps connection waits about a minute for the first screen; on metered mobile data each deploy costs 12 MB again because the page is no-cache. A first SQL lesson totals about 22 MB.

**Business impact.** Four times the CDN transfer per visit; first-visit abandonment on mobile networks in India and South-East Asia, the regions the owner wants to serve.

**Recommended fix.** In the deploy step, pre-compress index.html with Brotli (quality 11) and gzip and upload with Content-Encoding set (or serve .br/.gz variants by Accept-Encoding); add a CI check that fails when any served object is over 9.5 MB uncompressed without a pre-compressed variant. This is independent of the larger bundle split (LR-PERF-001).

**Dependencies.** None

**Acceptance criteria.** Production response for / has Content-Encoding: br and transfers <= 2.9 MB; CI fails if an uncompressed deployable exceeds 9.5 MB; deploy workflow verifies the encoding header after invalidation.

## LR2-VIS-001 (P1) 

- Module: NoSQL, ML, DSA lesson layout
- Status: New
- Evidence label: Verified browser observation
- Effort: Medium

**Problem.** On a 1440x900 screen the Next step button is below the fold for most of a NoSQL or ML lesson, and entirely off-screen on 36% of DSA steps.

**Evidence.** Bounding-rectangle sweep at 1440x900, page at its opening scroll position: Next fully visible on 14 of 458 NoSQL steps (3%) and 17 of 342 ML steps (5%); 83 of 85 NoSQL and 68 of 73 ML lessons never show it fully. DSA: Next is entirely outside the screen on 1,521 of 4,217 steps (36%) and clipped on a further 264, so it is fully visible on 2,432 (58%); 34 of 130 lessons never show it fully. At 1280x800 it is entirely outside on 2,078 steps (49%) and fully visible on 39%; 56 lessons never show it fully. LLM is better (224/270 visible) and SQL (394/479).

**Root cause.** The stage card (toolbar + inputs + canvas + caption + step bar) is taller than the viewport; inputs open by default in NoSQL/ML; the page scrolls instead of the card fitting.

**Student impact.** The simulation plays by itself while its controls are off-screen. To step, the learner scrolls down and loses the top of the picture; to read the guide, scrolls back.

**Business impact.** First impression of the newest tracks on the most common laptop size.

**Recommended fix.** Make the stage card fit the viewport height (canvas flexes; inputs collapsed until asked); keep the step bar pinned to the bottom of the card; verify with the sweep in CI at 1440x900 and 1280x800.

**Dependencies.** None

**Acceptance criteria.** Sweep: Next step, caption and canvas fully visible on >= 99% of steps at 1440x900 and 1280x800 without scrolling.

## LR2-VIS-002 (P1) 

- Module: Python and Java course layout
- Status: New
- Evidence label: Verified browser observation
- Effort: Medium

**Problem.** The explanation of the current step is cut off by the bottom of the screen on a third of course steps at 1440x900 and on most steps at 1280x800.

**Evidence.** Sweep of 2,222 steps: explanation box not fully visible on 726 steps (32.7%) at 1440x900 (Java 526 of 946 = 55.6%); at 1280x800 on 1,356 steps (61%), entirely outside on 483. Prediction prompts not fully visible on 108 of 472 at 1440x900 and 249 at 1280x800. Meanwhile the area under the stage on the right is empty.

**Root cause.** Left column stacks title, big idea, code and explanation; longer Java programs push the explanation down while the right column has unused height.

**Student impact.** The learner presses Run line, sees memory change, and must scroll an inner panel to read why. Many will not.

**Business impact.** This is the core lesson screen of the two free courses.

**Recommended fix.** Move the step explanation under the stage (right column) where space is free, or cap the code box height and scroll it to the active line; keep prediction prompts in the same fixed slot.

**Dependencies.** None

**Acceptance criteria.** Sweep: current line, explanation, stage and Next all fully visible on >= 98% of steps at 1440x900 and >= 95% at 1280x800.

## LR2-VIS-003 (P1) 

- Module: Mobile learning
- Status: New
- Evidence label: Verified browser observation
- Effort: Large

**Problem.** On a phone the running code line is never on screen with the picture and the Next button.

**Evidence.** 390x844 sweeps. Course: the active code line is below the fold on 2,222 of 2,222 steps (order on the page: stage, output, controls, explanation, then code); even at the best scroll position, code line + stage + Next fit in the usable height on 28% of steps; all 472 prediction prompts are partly off-screen; the value-change bubble is not drawn. DSA: active code line outside on 93% of steps. NoSQL: Next fully visible on 13% of steps; ML 6%.

**Root cause.** Desktop three-column layouts were stacked for mobile without a mobile-specific step view.

**Student impact.** The learner presses "Run line 3" without seeing line 3, then scrolls to find what happened. The link between code and memory, the point of the product, is broken on phones.

**Business impact.** Phones are the main device for the owner's target regions; "mobile learner" journey fails at step 3.

**Recommended fix.** A mobile step view: active line (with one line of context) pinned above the stage, explanation as a sheet under it, Next in a fixed bottom bar above the tab bar. Hide the full code behind a tab.

**Dependencies.** LR2-VIS-002

**Acceptance criteria.** Sweep at 390x844 and 320x568: active line, changed value, explanation and Next visible together on >= 95% of steps.

## LR-A11Y-001 (P2) 

- Module: Navigation / accessibility
- Status: Still open
- Evidence label: Verified browser observation
- Effort: Small

**Problem.** Keyboard and screen-reader users cannot reach the main sections from Home, there is no skip link, and every page has the same title.

**Evidence.** Tab from the top of Home visits brand, search, Log in, Sign up, theme, Start learning; none of the nine section tabs. src/index.html:54 marks the main nav role="tablist" with role="tab" buttons. No skip link in the source. document.title is "Learners Room" on 4,070 of 4,070 crawled routes.

**Root cause.** Navigation implemented as tabs with roving focus; router never sets the title.

**Student impact.** A keyboard-only learner is stuck on Home; history, bookmarks and screen-reader announcements cannot tell pages apart.

**Business impact.** WCAG 2.4.1, 2.4.2, 2.1.1 failures; SEO and shareability.

**Recommended fix.** Make the main nav a list of links inside  (aria-current on the active one), add a skip link, set document.title per route ("Binary search - DSA - Learners Room").

**Dependencies.** None

**Acceptance criteria.** All sections reachable by Tab from any page; unique titles on every route (crawl check); skip link is the first focus stop.

## LR-A11Y-002 (P2) 

- Module: Accessibility / colour
- Status: Still open
- Evidence label: Confirmed test result
- Effort: Small

**Problem.** Text contrast fails WCAG AA on 362 elements, mostly the difficulty pills.

**Evidence.** axe-core on 46 screens (light): color-contrast on 362 nodes across 11 screens: Important 150 list 150, practice list 119, challenge list 66 (Easy / Medium / Hard pills), Java lesson line numbers (#95979e, ratio 2.91) 11. 333 nodes at the first audit.

**Root cause.** Pill and gutter colours chosen for softness; token pairs not checked.

**Student impact.** Low-vision learners cannot read difficulty labels or line numbers that explanations refer to.

**Business impact.** WCAG 1.4.3.

**Recommended fix.** Darken the three pill text tokens and the gutter number token to >= 4.5:1 in both themes; add a contrast check on token pairs to CI.

**Dependencies.** None

**Acceptance criteria.** axe color-contrast = 0 on the 46 key screens in both themes.

## LR-A11Y-003 (P2) 

- Module: Accessibility / semantics
- Status: Still open
- Evidence label: Confirmed test result
- Effort: Medium

**Problem.** Invalid ARIA patterns remain on lesson and playground screens.

**Evidence.** axe (light, 46 screens): label-content-name-mismatch 90 nodes on 44 screens (header tabs whose accessible name differs from the visible label), aria-required-parent 36 (LLM playground cells), nested-interactive 18 on 12 screens (focusable parts inside the rig SVG), aria-allowed-attr 12 (role=tab with aria-pressed on System Design scenario chips), aria-required-children 4 (code-language tablists with non-tab children), scrollable-region-focusable 4 (code panels), target-size 6 (SQL playground table buttons 78 x 17 px), definition-list 1, aria-prohibited-attr 2.

**Root cause.** Tabs used for toggles and filters; custom widgets without a checked pattern.

**Student impact.** Screen-reader output is confusing or wrong on the main learning screens; voice-control users cannot activate header tabs by their visible names.

**Business impact.** WCAG 4.1.2, 2.5.3, 2.5.8.

**Recommended fix.** Use buttons with aria-pressed (no tab role) for toggles; make accessible names start with the visible text; give scrollable code tabindex=0; restructure the LLM grid as a real table or role=grid with rows.

**Dependencies.** None

**Acceptance criteria.** axe reports 0 critical and 0 serious violations on the 46 key screens in both themes.

## LR-ENG-001 (P2) 

- Module: Code structure
- Status: Still open
- Evidence label: Verified source-code finding
- Effort: Large

**Problem.** 49,315 lines of JavaScript share one scope and extend each other by wrapping functions.

**Evidence.** 153 files concatenated into one inline script; setMode is wrapped or replaced in 07a-catalog.js, 12b-focus.js, 16-router.js and 25-workspace.js; file order (numeric prefixes) is the dependency system. New modules do use a registry (lrTrack, PAGES, kb()), which is the right direction.

**Root cause.** Organic growth of a single-file app.

**Student impact.** Indirect: regressions when one module changes a shared function.

**Business impact.** Cost of change rises with each module; blocks bundle splitting.

**Recommended fix.** Make each track an ES module with explicit imports, registered through the existing catalog; one navigation event instead of wrapped setMode. Do it together with the bundle split.

**Dependencies.** LR-PERF-001

**Acceptance criteria.** No function reassignment across files; each track builds and loads on its own.

## LR-FUNC-002 (P2) 

- Module: Architecture challenges
- Status: Partially fixed
- Evidence label: Verified browser observation
- Effort: Medium

**Problem.** 13 of 66 challenges can be passed with only app servers, and many checks pass on a design that serves nothing.

**Evidence.** Real UI, challenge "Design a reminder service" (Medium): Users -> 50 app servers, no queue, no scheduler, no database: "5 of 5 tests pass. Your design meets every requirement the simulator checks", marked solved, while the assessment line reads "0% of writes reach durable storage." Using the app's own evaluator on all 66 challenges: 13 pass fully with that design (2 easy, 8 medium, 3 hard); with only the Users part on the canvas 147 of 430 checks still pass (cost 66, utilisation 47, queue drain 26). The empty-canvas case from the first audit is fixed in the UI: availability now measures 0% and the challenge fails (2 of 7 on URL shortener).

**Root cause.** Checks such as "database stays under 70% busy" or "costs no more than" are true when the part is absent; some challenges have no check that a write is stored (writes_stored) or queued.

**Student impact.** A wrong design is certified as meeting every requirement. The learner leaves believing a stateless service can remember reminders.

**Business impact.** Challenges are the playground's proof of learning and feed Tony's design review.

**Recommended fix.** Make every utilisation and cost check conditional on the path carrying traffic (fail when the measured part does not exist or receives no requests); add writes_stored or writes_queued to every challenge whose brief stores data; add a CI test that the 3 degenerate designs fail every challenge.

**Dependencies.** None

**Acceptance criteria.** Client-only, disconnected and app-only designs pass 0 of 66 challenges; reference designs still pass 66 of 66.

## LR-MOB-001 (P2) 

- Module: Mobile navigation
- Status: Still open
- Evidence label: Verified browser observation
- Effort: Medium

**Problem.** Nine destinations share the phone tab bar; at 320 px the labels run into each other and at 390 px each target is 43 px wide.

**Evidence.** 390x844: nine tabs at 43 px each. 320x568 screenshot: "Interview" and "My Plan" labels touch.

**Root cause.** One tab per top-level section; sections grew from 7 to 9.

**Student impact.** Mis-taps; labels too small to scan.

**Business impact.** First impression on phones.

**Recommended fix.** Five tabs (Learn, Practice, Design, Interview, More) with the rest in a sheet, or group Databases and AI under Learn on phones.

**Dependencies.** None

**Acceptance criteria.** No tab narrower than 60 px at 320 px; no touching labels.

## LR-SEC-001 (P2) 

- Module: Accounts
- Status: Partially fixed
- Evidence label: Verified browser observation
- Effort: Small

**Problem.** Accounts exist only in the browser. The page now says so, but the same page still promises "Continue anywhere".

**Evidence.** Production /config/accounts.json returns 403, so the site runs in browser-only mode. #/signup footnote: "Accounts and progress are kept in this browser only; nothing is sent to a server. To continue on another device, save your progress to a file..." Left panel on the same page: "Keep your progress. Lessons, problems, notes and your plan follow your account. Continue anywhere." Home: "Progress is saved in this browser."

**Root cause.** Disclosure was added; marketing lines were not updated.

**Student impact.** A learner may clear browser data or switch device and lose progress they believed was in an account.

**Business impact.** Trust; support load.

**Recommended fix.** Change the panel copy to match reality until server accounts are on; show "This browser only" next to the avatar.

**Dependencies.** None

**Acceptance criteria.** No screen claims cross-device continuity while config/accounts.json is absent.

## LR-SEC-002 (P2) 

- Module: Accounts (browser-only mode)
- Status: Still open
- Evidence label: Verified source-code finding
- Effort: Small

**Problem.** Local account passwords are stored as one salted SHA-256 in localStorage.

**Evidence.** src/js/10-auth.js:203-205 `crypto.subtle.digest('SHA-256', ...)`; lr.users record observed: name, salt, hash (64 hex), created.

**Root cause.** Simple local gate.

**Student impact.** Anyone with access to the browser profile can brute-force a reused password offline.

**Business impact.** Reputational if reported; disappears when Cognito is live.

**Recommended fix.** Use PBKDF2 (>= 600,000 iterations) via WebCrypto, or drop passwords in local mode and call it a "profile on this device".

**Dependencies.** None

**Acceptance criteria.** No single-round hash of a password is stored.

## LR-SEC-003 (P2) 

- Module: Web security
- Status: Still open
- Evidence label: Verified source-code finding
- Effort: Medium

**Problem.** No Content-Security-Policy; 452 innerHTML writes; third-party scripts load without integrity; refresh tokens would live in localStorage for 90 days.

**Evidence.** Production response headers: no Content-Security-Policy, Permissions-Policy or COOP. grep: 452 innerHTML sites (394 before), no `integrity` attribute (Skulpt 1.2.0 and Pyodide 0.29.5 from cdn.jsdelivr.net). 10-auth.js:70 keeps id, access and refresh tokens via store.set (localStorage); stack.py:108 refresh_token_validity 90 days. Local injection probes on 14 sinks (Tony chat, search, sign-up name, playground labels, plan, program output, SQL results) executed nothing: no confirmed XSS.

**Root cause.** Inline single-file app makes a strict CSP hard; escaping is by convention (esc()).

**Student impact.** No confirmed exploit. If one XSS is ever introduced, it can read tokens and all progress.

**Business impact.** Defence in depth is missing where accounts and payments will sit.

**Recommended fix.** After the bundle split, ship a CSP (script-src self + the two CDN hosts with SRI hashes, no unsafe-inline), self-host Skulpt and Pyodide or pin with SRI, keep refresh tokens out of localStorage (shorter life, rotation), add apostrophe to esc().

**Dependencies.** LR-PERF-001

**Acceptance criteria.** CSP header present and report-only violations at zero for a week; SRI on every third-party script; securityheaders-style check in the deploy workflow.

## LR-SEC-005 (P2) 

- Module: Accounts API
- Status: Still open
- Evidence label: Verified source-code finding
- Effort: Small

**Problem.** The API has one stage-wide throttle and no per-user limit.

**Evidence.** infra/cdk/learnersroom_backend/stack.py:166 ThrottleSettings(rate_limit=50, burst_limit=100); handler limits are per request (400 items, 380 KB each). Under the workload model, 50 requests a second is the peak of about 288,000 registered users; one abusive client can consume it.

**Root cause.** Cost guard chosen over fairness.

**Student impact.** Sync failures for everyone when one client misbehaves.

**Business impact.** Availability; DynamoDB write cost exposure of up to 400 x 380 KB per call.

**Recommended fix.** Per-user token bucket in the Lambda (DynamoDB conditional counter) or API Gateway usage plans; lower the per-call payload to what the client needs; WAF rate rule on the API.

**Dependencies.** Accounts live

**Acceptance criteria.** A single user is limited to N writes a minute without affecting others (load test).

## LR-UI-001 (P2) 

- Module: Design system
- Status: Still open
- Evidence label: Verified source-code finding
- Effort: Medium

**Problem.** Design tokens exist but hard-coded values outnumber them.

**Evidence.** app.css: 63 custom properties in use against 86 distinct hex colours, 28 font sizes and 18 border radii (8 px x117, 10 px x94, 12 px x70, 4 px x41, 6 px x35, 14 px x31, plus 3, 5, 7, 9, 11 px).

**Root cause.** Per-module CSS files (8) added values locally.

**Student impact.** Subtle inconsistency; dark-theme and contrast fixes must be made in many places.

**Business impact.** Slower UI work; harder accessibility fixes.

**Recommended fix.** A scale of 4 radii, 7 type sizes and semantic colour tokens; lint that rejects raw hex and px radii outside tokens.css.

**Dependencies.** None

**Acceptance criteria.** Raw hex colours outside the token file = 0; radii and font sizes limited to the scale.

## LR-UX-001 (P2) 

- Module: Home / onboarding
- Status: Still open
- Evidence label: Verified browser observation
- Effort: Small

**Problem.** "Start learning" opens a list of 136 lessons, not the first lesson.

**Evidence.** Journey A: click 1 on #home-start lands on #/learn/py (chapter map); the first lesson needs a second click. The line under the button says "Begins with the Python course."

**Root cause.** Button routes to the course home.

**Student impact.** A decision (which of 136?) at the moment of highest motivation.

**Business impact.** Activation.

**Recommended fix.** New visitors go straight to lesson 1 with the map one click away; returning users keep "Continue learning" (which already resumes correctly).

**Dependencies.** None

**Acceptance criteria.** One click from Home to a running first lesson.

## LR-UX-004 (P2) 

- Module: System Design problems
- Status: Still open
- Evidence label: Verified browser observation
- Effort: Medium

**Problem.** A design-problem page has four layers of controls before the content.

**Evidence.** #/system-design/url-shortener at 1440x900: page bar (All problems, Topics, Ten steps, Focus), mode toggle (Watch it step by step / Run it yourself), six scenario chips, and a ten-step strip (Problem, Must do, Workload, First design, Watch, Push, Improve, Break it, Weigh it, Defend), each changing a different region.

**Root cause.** Features added side by side.

**Student impact.** The learner must work out which control drives which panel before learning anything.

**Business impact.** The premium track's main page.

**Recommended fix.** Let the ten steps be the only navigation; each step selects its own scenario and mode.

**Dependencies.** None

**Acceptance criteria.** At most two control rows above the stage; usability check with five learners.

## LR-UX-006 (P2) 

- Module: Interview practice
- Status: Still open
- Evidence label: Verified browser observation
- Effort: Medium

**Problem.** Interview practice is spread over many surfaces with different rules, and five of nine topics offer "Mock interview" addresses that silently show the question list.

**Evidence.** Interview page (9 topics; mock only for Python, Java, DSA, System Design: #/interview/sql/mock, nosql, llm, ml and aisd render the list), Important 150 "Interview test", challenge "Interview" mode, Tony "Interview me", SQL / NoSQL / ML / LLM "Interview prep" tabs, Practice "Interview mode".

**Root cause.** Each module added its own.

**Student impact.** Unclear where to go to rehearse; results are not comparable.

**Business impact.** Dilutes a premium feature.

**Recommended fix.** One Interview hub that launches each format and keeps one history; hide Mock where it does not exist.

**Dependencies.** LR-FUNC-003

**Acceptance criteria.** Every interview format is started from one page; no dead mock route.

## LR2-A11Y-001 (P2) 

- Module: Accessibility / phones
- Status: New
- Evidence label: Confirmed test result
- Effort: Small

**Problem.** On phones the Previous lesson, Next lesson and Back buttons lose their text and have no accessible name.

**Evidence.** axe at 390x844: button-name (critical) on 32 buttons across 11 screens (#ds-pl, #ix-pp, #sq-pl, #nq-pl, #ml-pl, #lm-pl, #sd-back).

**Root cause.** Labels hidden with display:none at small widths.

**Student impact.** Screen-reader users on phones cannot tell what these buttons do.

**Business impact.** Polish and trust.

**Recommended fix.** Keep the label as visually hidden text or add aria-label.

**Dependencies.** None

**Acceptance criteria.** axe button-name = 0 at 390 px.

## LR2-EDU-002 (P2) 

- Module: Python and Java course
- Status: New
- Evidence label: Verified browser observation
- Effort: Medium

**Problem.** Fallback narration appears on the steps that carry the lesson: 87 steps in 52 lessons say "This line ran, but it did not make or change any variable or object."; 132 Python steps call a function "the method".

**Evidence.** Sweep of all 2,222 course steps: 87 generic captions (py-multi-except 6, py-try 4, py-else-finally 4, py-match 3, py-dataclass 3, py-decorator 3, java-this 3, java-builder 3). Example: #/learn/py/py-decorator step 3 of 16, line 10 `def greet(name):` under `@announce`: caption as above and bubble "Nothing in memory changed on this line." Return steps use "The method is finished. Its frame is removed..." in Python lessons too (132 steps).

**Root cause.** coAuto() in src/js/10a-course.js:260-273 describes only memory changes; control flow (try/except, match, decorator application, with) has no template, and the return template is written for Java.

**Student impact.** In the decorator lesson the moment `greet` is rebound to the wrapper is narrated as "nothing changed". The learner sees the idea stated in the heading and not shown where it happens.

**Business impact.** These are the intermediate and advanced lessons that distinguish the course from a beginner tutorial.

**Recommended fix.** Author step notes for the 87 fallback steps (start with the 8 lessons above); add control-flow templates (branch not taken, exception path chosen, name rebound by decorator); use "function" in Python text; add a test that no lesson shows the last-resort caption on a line containing a keyword of the lesson.

**Dependencies.** None

**Acceptance criteria.** Zero occurrences of the last-resort caption in the step sweep; zero "method" wording in Python lessons where no class is involved.

## LR2-EDU-003 (P2) 

- Module: Python and Java course
- Status: New
- Evidence label: Verified source-code finding
- Effort: Large

**Problem.** Only 21% of Python steps and 12% of Java steps have an authored explanation; long lessons are mostly template narration.

**Evidence.** Content dump: authored step notes cover 264 of 1,276 Python steps and 113 of 946 Java steps. Lessons with 8 or more steps and no authored note include py-decorator (16), py-methods (13), py-enum-zip (12), py-dict-count (12), py-property (11), py-multilevel (11); java-overloading, java-foreach, java-composition, java-abstract (10 each). py-memo has 49 steps and 2 authored notes. Templates account for 860 of 2,222 captions (38.7%).

**Root cause.** Authoring effort concentrated on the first chapters (py-print, py-assign are fully authored).

**Student impact.** Early lessons explain why; later lessons mostly report what. The step-to-step thread ("what changed and why it matters for the idea") thins exactly as difficulty rises.

**Business impact.** Retention through the intermediate chapters, where learners decide whether to keep going.

**Recommended fix.** Set a floor: every lesson gets an authored note on each step where the lesson's named idea is exercised (typically 3 to 5 per lesson). Prioritise by chapter difficulty: recursion, classes, exceptions, closures and decorators, generators, then DS&A.

**Dependencies.** LR2-EDU-002

**Acceptance criteria.** Authored coverage >= 40% of steps in every lesson with 8 or more steps; no lesson with zero authored notes.

## LR2-EDU-004 (P2) 

- Module: DSA curriculum
- Status: New
- Evidence label: Verified source-code finding
- Effort: Medium

**Problem.** Four DSA lessons come before the prerequisite they name; the free Foundations module teaches merge sort and amortized analysis before the first array lesson.

**Evidence.** Curriculum order vs each lesson's own `needs`: merge-sort (lesson 4) needs insertion-sort (lesson 33); two-pointers (8) needs binary-search (25); heapify needs heap-delete; greedy-fail needs dp-coins. Foundations = big-o, factorial (recursion and the call stack), dyn-array (Intermediate, amortized cost), merge-sort (Intermediate), references.

**Root cause.** Foundations was assembled as "ideas you need everywhere" and not re-checked against the dependency data the lessons already carry.

**Student impact.** A learner who follows "Start here" in order meets divide-and-conquer recursion and amortized cost in lessons 3 and 4. The page tells them it comes "after" a lesson that is 29 lessons ahead.

**Business impact.** Foundations is the free preview under the planned pricing: it is the sample that sells the DSA track.

**Recommended fix.** Move merge-sort to Sorting (after insertion sort) and dyn-array to Arrays; keep big-o, references and a gentler recursion lesson in Foundations; remove binary-search from two-pointers' prerequisites or move the lesson; add a build check that no lesson precedes its `needs`.

**Dependencies.** None

**Acceptance criteria.** Build fails on any prerequisite that appears later in the order; Foundations contains only Beginner lessons.

## LR2-EDU-005 (P2) 

- Module: SQL curriculum
- Status: New
- Evidence label: Verified browser observation
- Effort: Small

**Problem.** WHERE is taught after UPDATE and DELETE, which already depend on it; ten schema lessons come before the first SELECT.

**Evidence.** Lesson order on #/sql: What is a database, Inside a relational database, Tables rows columns, Data types, Primary keys, Foreign keys, Unique constraints, Composite keys, Relationships, Schemas, SELECT, INSERT, UPDATE, DELETE, WHERE. The DELETE lesson's own code is `DELETE FROM tracks WHERE seconds < 60`.

**Root cause.** Order follows a reference-manual outline (DDL concepts, then DML verbs, then clauses).

**Student impact.** The learner uses a clause two lessons before it is explained, and waits ten lessons to run the first query on a platform whose promise is "write real SQL".

**Business impact.** Early drop-off in the track with the strongest technical differentiator (real PostgreSQL in the browser).

**Recommended fix.** Reorder: What is a database, Tables rows columns, SELECT, WHERE, ORDER BY, LIMIT, then keys and constraints, then INSERT / UPDATE / DELETE.

**Dependencies.** None

**Acceptance criteria.** No lesson uses a clause that is introduced later; first runnable query by lesson 3.

## LR2-EDU-006 (P2) 

- Module: Machine Learning curriculum
- Status: New
- Evidence label: Expert educational assessment
- Effort: Medium

**Problem.** The ML track opens with 16 mathematics lessons before the first model lesson.

**Evidence.** #/learnml: "Start here: What linear algebra is for"; track 01 "The maths you need" has 16 lessons (linear algebra, vectors, matrices, matrix multiplication, dot product, probability, conditional probability, Bayes, mean/median/variance, standard deviation, normal distribution, derivatives, partial derivatives, gradients, ..., gradient descent). Each lesson does tie the maths to a model in one sentence.

**Root cause.** "From the maths up" sequencing.

**Student impact.** A motivated beginner must complete 16 abstract lessons before seeing a model learn; the pay-off that justifies the maths is delayed. This is a known drop-off pattern for maths-first curricula (assessment, not measured here).

**Business impact.** The ML landing already shows a line learning from twelve points; the course then withholds that experience.

**Recommended fix.** Open with 2 or 3 "watch a model learn" lessons (the existing playground can supply them), then introduce each maths lesson just before the model that needs it. Keep the maths track available as a reference path.

**Dependencies.** None

**Acceptance criteria.** A new learner trains a model within the first three lessons; each maths lesson is linked from the model lesson that needs it.

## LR2-EDU-007 (P2) 

- Module: First lessons across tracks
- Status: New
- Evidence label: Verified source-code finding
- Effort: Medium

**Problem.** Several entry lessons carry more new ideas than a first exposure can hold.

**Evidence.** DSA lesson 1 (big-o): the idea paragraph introduces Big-O, Big-Omega and Big-Theta, and the goals ask to rank seven growth classes including O(n!). System Design concept 1 (life of a request): 8 key terms (IP address, DNS, round trip, TCP, TLS, HTTP, load balancer, latency) and 1,345 words in the lesson panel. Caching: 9 key terms including stampede, single-flight and write-through. First design problem (URL shortener): 5,213 words, the longest of all 42. java-class-blueprint lists 9 terms (class, object, field, method, constructor, this, heap, stack, reference) on 20 lines of code. Java first program shows public static void main(String[] args) with no "ignore this for now" note.

**Root cause.** Completeness was optimised per lesson; first lessons were not held to a smaller budget.

**Student impact.** Extraneous load at the moment confidence is lowest. The learner cannot tell which three terms matter today.

**Business impact.** First-lesson completion drives everything downstream.

**Recommended fix.** Give entry lessons a budget of at most 3 new terms; move Omega/Theta, stampede/single-flight/write-through and the long "deep dive / defend" sections behind an "Advanced" disclosure; split java-class-blueprint into "a class and one object" and "two objects, two references".

**Dependencies.** None

**Acceptance criteria.** No first lesson of a track introduces more than 3 glossary terms; advanced sections are collapsed by default and marked.

## LR2-EDU-008 (P2) 

- Module: DSA, SQL, NoSQL, ML, LLM lessons
- Status: New
- Evidence label: Verified browser observation
- Effort: Medium

**Problem.** Simulations start playing by themselves and never ask the learner to predict; the learner can finish a lesson by watching.

**Evidence.** Sweeps: the step player was already playing 0.7 to 1.5 s after opening on 130/130 DSA, 78/78 SQL, 85/85 NoSQL, 73/73 ML and 77/77 LLM lessons (27-dsa.js:440 `if(autoplay && !calm) ds.player.start()`). Walking all 4,217 DSA steps raised 0 prediction prompts; predictions sit in a separate "Test yourself" tab whose own text says "Nothing is asked unless you choose to." The Python/Java course, by contrast, stops twice per lesson (472 gates in 236 lessons).

**Root cause.** Predictions were made optional when the DSA lesson layout was rebuilt; auto-play was added as a "live" first impression.

**Student impact.** Motion starts before the learner has read what the algorithm is for, and nothing checks understanding before the answer is shown. This is the "watching, not learning" risk the owner named.

**Business impact.** The predict-before-run mechanic is the product's strongest learning device and is missing from five of seven tracks.

**Recommended fix.** Do not auto-play on first open (keep it after the learner presses Play once); bring one or two inline predictions into the default path of every lesson, using the questions that already exist in each lesson's data.

**Dependencies.** None

**Acceptance criteria.** No simulation is playing on open; every lesson stops for at least one prediction before its key step unless the learner turns predictions off.

## LR2-EDU-009 (P2) 

- Module: SQL lessons
- Status: New
- Evidence label: Verified source-code finding
- Effort: Small

**Problem.** SQL lessons are thinly assessed: 13 of 78 have no check question and 62 have one.

**Evidence.** content dump of SQL_CONCEPTS: quiz length 0 on 13 lessons, 1 on 62, 2 on 3; 12 lessons have no "common mistake". DSA, NoSQL, ML and LLM lessons have 2 questions each.

**Root cause.** Module added later with a lighter template.

**Student impact.** Completion of an SQL lesson says little about understanding; there is nothing to feed revision.

**Business impact.** Weak evidence of learning in a track with 100 practice problems that could supply questions.

**Recommended fix.** Bring every SQL lesson to two questions (one "what will this return", one misconception) and a common-mistake note.

**Dependencies.** None

**Acceptance criteria.** Every SQL lesson has >= 2 check questions and one mistake note (enforced by tools/sql_checklist.py).

## LR2-EDU-011 (P2) 

- Module: NoSQL, ML, LLM curriculum
- Status: New
- Evidence label: Verified source-code finding
- Effort: Medium

**Problem.** 235 lessons in NoSQL, ML and LLM carry no prerequisite data, and no track states what it assumes from another track.

**Evidence.** `needs` is absent on all 85 NoSQL, 73 ML and 77 LLM lessons (DSA lessons all have it). The LLM attention lesson does not point to the ML lessons on dot products or softmax; AI System Design says "System Design basics ... the parts every AI system is built on" but individual concepts do not link the specific basics.

**Root cause.** New tracks were built on the lesson kit without the DSA prerequisite field.

**Student impact.** A learner entering mid-track cannot tell what to study first; Tony and My Plan cannot sequence these tracks.

**Business impact.** Limits the plan feature and cross-selling between tracks.

**Recommended fix.** Add `needs` to the three tracks (including cross-track ids) and show "after: ..." as DSA lessons do; reuse the DSA order check.

**Dependencies.** LR2-EDU-004

**Acceptance criteria.** Every lesson except a track's first lists at least one prerequisite; cross-track prerequisites render as links.

## LR2-FUNC-002 (P2) 

- Module: Practice
- Status: New
- Evidence label: Verified browser observation
- Effort: Small

**Problem.** "Review the lesson" on a practice problem opens the chapter list, not the lesson.

**Evidence.** #/practice/py/swap: link "Review the lesson: What does = do?" lands on #/learn/py. The 119 problems reference a legacy lesson id set (start_print, val_assign, ...); only 1 id matches the 136-lesson course.

**Root cause.** Practice problems were written against the earlier lesson set and not remapped.

**Student impact.** The one bridge from "I am stuck" back to the explanation drops the learner on a list of 136 lessons.

**Business impact.** Practice and lessons feel like two products.

**Recommended fix.** Map each problem to a course lesson id (and each lesson to its problem), and add a "Practise this" button at the end of each lesson.

**Dependencies.** None

**Acceptance criteria.** Every problem's link opens a lesson; every lesson with a matching problem links to it; build check for dangling ids.

## LR2-FUNC-003 (P2) 

- Module: Tony
- Status: New
- Evidence label: Verified browser observation
- Effort: Medium

**Problem.** Tony answers questions it has no answer for, and can give a wrong figure with a library label.

**Evidence.** "time complexity of merge sort" -> "The site's best approach runs in O(m + n) time and O(1) space" (from the problem Merge Two Sorted Lists). "What is the difference between a process and a thread?" -> an ML kernel-trick passage and the Python lesson "What is the difference between 3 and 0.5?". "Tell me about quantum computing" -> gradient descent, SELECT and event sourcing, all under "From the Learners Room library". Source: tbLibrary keeps passages scoring >= 55% of the top hit with no absolute floor; tbComplexity takes the first cost or Important 150 hit; the returned confidence is never read.

**Root cause.** Relative-only ranking threshold; complexity intent does not prefer lessons over problems or check the title.

**Student impact.** A plausible, sourced, wrong answer. The honesty of "we only quote our library" is lost when the quote is about something else.

**Business impact.** Tony is the product's named mentor.

**Recommended fix.** Add an absolute relevance floor and a title/term match requirement; when under it, say "I do not have a lesson on that" and offer the nearest topics; in complexity answers require the algorithm name to match the passage title; extend tests/tony/retrieval.json with negative and complexity cases.

**Dependencies.** None

**Acceptance criteria.** Out-of-library questions get the "not covered" reply; "time complexity of merge sort" returns the merge sort lesson's O(n log n); retrieval test set includes at least 10 negative cases.

## LR2-OPS-001 (P2) 

- Module: Operations
- Status: New
- Evidence label: Verified source-code finding
- Effort: Medium

**Problem.** There is no error or performance monitoring of the live site and no robots.txt or sitemap.

**Evidence.** No analytics, RUM or error-reporting code in the source (only fetch calls are config, token and API); /robots.txt and /sitemap.xml return 403; CloudFront logging and WAF are not in the hosting template. Field Core Web Vitals therefore do not exist for this audit.

**Root cause.** Privacy-first, static-first build.

**Student impact.** Errors in the field go unseen (the compression regression was live and unnoticed).

**Business impact.** No data to prioritise; no alert when a deploy degrades the site.

**Recommended fix.** Privacy-preserving RUM (web-vitals to a first-party endpoint or CloudWatch RUM), an error beacon, CloudFront standard logs, a post-deploy synthetic check of size and encoding.

**Dependencies.** Privacy policy

**Acceptance criteria.** Dashboard with LCP, INP, CLS by country; alert on error-rate or transfer-size regression.

## LR2-PERF-002 (P2) 

- Module: SQL / delivery
- Status: New
- Evidence label: Measured performance result
- Effort: Small

**Problem.** The SQL engine data file is served uncompressed: 6.30 MB that compresses to 1.34 MB.

**Evidence.** Production GET /assets/vendor/pglite-0.6.2/pglite.data: content-type binary/octet-stream, no Content-Encoding, 6,298,042 B transferred. pglite.wasm is Brotli-compressed by CloudFront (3,440,296 B of 9,465,583). Local Brotli q5 of pglite.data = 1,342,313 B.

**Root cause.** binary/octet-stream is not a content type CloudFront compresses; the deploy step sets a type only for .mjs and .wasm.

**Student impact.** Every first SQL lesson of the day downloads about 5 MB more than needed (assets cache for one day only).

**Business impact.** Avoidable transfer; slower first SQL experience.

**Recommended fix.** Upload pglite.data pre-compressed (Content-Encoding: br) and give the versioned vendor folder a one-year immutable cache.

**Dependencies.** None

**Acceptance criteria.** pglite.data transfers <= 1.5 MB; vendor assets return cache-control max-age=31536000, immutable.

## LR2-TEST-001 (P2) 

- Module: Build and CI
- Status: New
- Evidence label: Confirmed test result
- Effort: Small

**Problem.** One of the repository's own browser suites fails at the frozen commit, which stops the 20 suites chained after it from running in CI; deploys do not wait for checks.

**Evidence.** check_build_tools.cjs exits 1: "library groups: Networking,Compute,Caching,Storage,Messaging,Security,Reliability,Observability,Outside services,AI" (line 29 expects the list without AI; the AI group arrived with AI System Design). package.json chains the suites with &&, so check_build_parts through check_llm_tabs (20 suites) are skipped after the failure. deploy-aws.yml runs on every push to main and does not depend on the checks workflow. A 40th suite, check_sql_problems.cjs, is not in the chain or in any workflow. Run here in a scratch copy; the status of the hosted CI run could not be read in this session.

**Root cause.** A feature added a tenth library group; the assertion was not updated; suites are chained instead of run independently.

**Student impact.** None directly; regressions in SQL, NoSQL, ML, LLM, challenges and accounts would not be caught before release.

**Business impact.** The safety net for half the product is silently off while main keeps deploying.

**Recommended fix.** Update the assertion; run suites as a matrix or with a runner that reports every suite; make deploy depend on checks passing.

**Dependencies.** None

**Acceptance criteria.** All 40 suites run and report on every push; a failing check blocks deploy.

## LR2-UX-001 (P2) 

- Module: Cross-module journeys
- Status: New
- Evidence label: Verified browser observation
- Effort: Small

**Problem.** The paths between learning and doing are missing in two places: lesson to practice, and design problem to its challenge.

**Evidence.** End of #/learn/py/py-print: actions are Restart, Next lesson and the check question; no practice link (the matching problem "Print a banner" exists). #/system-design/url-shortener: no link containing build, playground or challenge, although #/build/c/url-shortener links back to the lesson. DSA lessons do this well ("Practise it" list in Takeaways).

**Root cause.** Modules were built separately; only DSA got the lesson-to-problem link.

**Student impact.** After understanding, the learner is not invited to try. The "independent problem-solving" step depends on discovering another tab.

**Business impact.** Lower practice volume per lesson.

**Recommended fix.** Add "Now try it" at the end of each course lesson and "Build it yourself" on each design problem, reusing existing ids.

**Dependencies.** LR2-FUNC-002

**Acceptance criteria.** Journey A reaches a practice problem in one click from the end of a lesson; journey D reaches the challenge in one click from the problem.

## LR2-VIS-004 (P2) 

- Module: Shared step player
- Status: New
- Evidence label: Verified browser observation
- Effort: Small

**Problem.** The Next button moves up and down between steps.

**Evidence.** Next changes vertical position on 557 of 4,087 DSA step transitions (36 lessons move it more than 40 px; trie 370 px, prim and dijkstra 346 px), 132 of 401 SQL, 97 of 373 NoSQL, 67 of 193 LLM transitions; on mobile NoSQL 242 of 373.

**Root cause.** Caption and canvas heights follow their content, and the step bar sits after them in the flow.

**Student impact.** The learner has to re-aim the pointer or thumb while trying to watch a change; repeated presses can land on another control.

**Business impact.** Polish of the most-used control.

**Recommended fix.** Reserve a fixed caption height (clamp with scroll) and a fixed canvas height per lesson; pin the step bar.

**Dependencies.** LR2-VIS-001

**Acceptance criteria.** Zero vertical movement of Next within a lesson in the sweep.

## LR-CONTENT-002 (P3) 

- Module: Course copy
- Status: Still open
- Evidence label: Verified browser observation
- Effort: Small

**Problem.** The course is described as running live; lessons replay a recording of a real run.

**Evidence.** #/learn/py: "Every lesson runs a real program one line at a time ... on a live stage". tools/trace.py records CPython and JDK runs at build time.

**Root cause.** See evidence.

**Student impact.** Small honesty gap in an otherwise carefully labelled product.

**Business impact.** Polish and trust.

**Recommended fix.** Say "recorded from a real run, replayed step by step"; label the stage "Recording".

**Dependencies.** None

**Acceptance criteria.** No "runs live" wording on recorded lessons.

## LR-ENG-003 (P3) 

- Module: Theme
- Status: Still open
- Evidence label: Verified source-code finding
- Effort: Small

**Problem.** The first visit ignores the system dark setting.

**Evidence.** src/index.html:43 sets light when nothing is stored.

**Root cause.** See evidence.

**Student impact.** Minor friction.

**Business impact.** Polish and trust.

**Recommended fix.** Use prefers-color-scheme as the default.

**Dependencies.** None

**Acceptance criteria.** First paint matches the system theme.

## LR-FUNC-004 (P3) 

- Module: Routing
- Status: Still open
- Evidence label: Verified browser observation
- Effort: Small

**Problem.** Unknown and legacy addresses show another page without saying so.

**Evidence.** #/ai-sd keeps its address and renders Home (router pattern /^#\/([a-z]+)/ cannot match the hyphen; 16-router.js:50). #/does-not-exist renders Home; #/learn/py/nope the chapter map; #/dsa/150/nope the DSA list.

**Root cause.** No not-found state.

**Student impact.** A mistyped or stale link looks like a broken site or silently changes context.

**Business impact.** Shared links and SEO.

**Recommended fix.** A not-found view with search and "go to Home"; redirect #/ai-sd to #/ai-system-design.

**Dependencies.** None

**Acceptance criteria.** Unknown hashes show the not-found view; legacy keys redirect.

## LR-FUNC-005 (P3) 

- Module: Routing
- Status: Still open
- Evidence label: Verified browser observation
- Effort: Small

**Problem.** No not-found page (merged with LR-FUNC-004).

**Evidence.** #/does-not-exist renders Home.

**Root cause.** See evidence.

**Student impact.** Minor friction.

**Business impact.** Polish and trust.

**Recommended fix.** See LR-FUNC-004.

**Dependencies.** None

**Acceptance criteria.** See LR-FUNC-004.

## LR-FUNC-006 (P3) 

- Module: Tony
- Status: Still open
- Evidence label: Confirmed test result
- Effort: Small

**Problem.** Tony's retrieval quality is modest on the repository's own labelled set.

**Evidence.** tests/tony/retrieval.json: 40 questions with floors hit@1 0.60 and recall@3 0.85; re-run at this commit: hit@1 0.63, recall@3 0.95 over 3,824 passages (check_tony passes). New probes: LR2-FUNC-003.

**Root cause.** See evidence.

**Student impact.** Minor friction.

**Business impact.** Polish and trust.

**Recommended fix.** Raise floors after adding title boosts and negative cases.

**Dependencies.** None

**Acceptance criteria.** hit@1 >= 0.80 on an extended set.

## LR-MOB-002 (P3) 

- Module: Playground on phones
- Status: Still open
- Evidence label: Verified browser observation
- Effort: Small

**Problem.** The parts library is cut on the right on phones.

**Evidence.** 390x844 dark screenshot: columns after Storage clipped.

**Root cause.** See evidence.

**Student impact.** Minor friction.

**Business impact.** Polish and trust.

**Recommended fix.** Scrollable row with a visible affordance, or a sheet.

**Dependencies.** None

**Acceptance criteria.** All part categories reachable at 320 px.

## LR-SEC-006 (P3) 

- Module: Escaping
- Status: Still open
- Evidence label: Verified source-code finding
- Effort: Small

**Problem.** esc() does not escape the apostrophe.

**Evidence.** src/js/00-core.js:12.

**Root cause.** See evidence.

**Student impact.** None today.

**Business impact.** Defence in depth.

**Recommended fix.** Add it.

**Dependencies.** None

**Acceptance criteria.** esc("'") returns an entity.

## LR-SEO-001 (P3) 

- Module: SEO
- Status: Still open
- Evidence label: Verified source-code finding
- Effort: Small

**Problem.** Hash routes, one title, no robots.txt or sitemap, and a meta description that mentions only Python and System Design.

**Evidence.** Production 403 on /robots.txt and /sitemap.xml; index.html line 8.

**Root cause.** See evidence.

**Student impact.** Minor friction.

**Business impact.** Discovery; the product now has seven tracks the description does not mention.

**Recommended fix.** Route titles, updated description, sitemap; consider path routes with the bundle split.

**Dependencies.** None

**Acceptance criteria.** Each lesson has an indexable title and description.

## LR-UI-002 (P3) 

- Module: DSA toolbar
- Status: Still open
- Evidence label: Verified browser observation
- Effort: Small

**Problem.** The simulation toolbar truncates its input label ("Sorted numb...").

**Evidence.** 1440x900 screenshots of DSA lessons and playground.

**Root cause.** See evidence.

**Student impact.** Minor friction.

**Business impact.** Polish and trust.

**Recommended fix.** Let the label wrap or show the input on its own line.

**Dependencies.** None

**Acceptance criteria.** No truncated labels at 1280 px and wider.

## LR-UNSLOP-001 (P3) 

- Module: Tony landing
- Status: Partially fixed
- Evidence label: Subjective design recommendation
- Effort: Small

**Problem.** Tony's welcome uses a voice-waveform orb, a greeting headline and six icon cards.

**Evidence.** #/tony screenshot. Copy is now accurate ("Your engineering mentor").

**Root cause.** See evidence.

**Student impact.** Minor friction.

**Business impact.** Polish and trust.

**Recommended fix.** One Tony mark; replace the greeting with what Tony can do with the current page; fewer, plainer entry points.

**Dependencies.** None

**Acceptance criteria.** No voice imagery; first screen shows the learner's current context.

## LR-UNSLOP-002 (P3) 

- Module: Landings
- Status: Still open
- Evidence label: Subjective design recommendation
- Effort: Small

**Problem.** The same hero (title, stats row, live model card, challenge chips) is used on seven or more landing pages; Home and auth have decorative curves.

**Evidence.** Key screenshots of Home, Databases, SQL, NoSQL, AI, ML, LLM landings.

**Root cause.** See evidence.

**Student impact.** Minor friction.

**Business impact.** Polish and trust.

**Recommended fix.** Keep the live card on Home; start track landings with the curriculum; remove curves and the fake code snippet.

**Dependencies.** None

**Acceptance criteria.** Track landings show the first lessons above the fold at 1280x800.

## LR-UX-003 (P3) 

- Module: SQL landing
- Status: Still open
- Evidence label: Verified browser observation
- Effort: Small

**Problem.** The lesson list starts below the first screen.

**Evidence.** Measured at 1440x900 and 1280x800: Start here y = 481, tabs y = 742, first module y = 896.

**Root cause.** See evidence.

**Student impact.** Minor friction.

**Business impact.** Polish and trust.

**Recommended fix.** Collapse the hero for returning learners.

**Dependencies.** None

**Acceptance criteria.** First module heading above y = 600 at 1280x800.

## LR2-EDU-010 (P3) 

- Module: DSA / binary search
- Status: New
- Evidence label: Verified browser observation
- Effort: Small

**Problem.** The default binary search run never shows the "not found" ending and never says in words what lo and hi are.

**Evidence.** 15-step default run ends "Found it in box 5." The loop exit lo > hi and `return -1` (code lines 3 and 11) are not reached unless the learner types an absent target. lo, hi and mid appear as markers; the first sentence that names one is step 6 "lo moves to 5".

**Root cause.** One default input.

**Student impact.** The termination condition, the usual source of off-by-one bugs, is only described in the pitfalls list.

**Business impact.** Minor.

**Recommended fix.** Add a second guided run "looking for 40 (not in the list)" and one sentence at step 1: "lo and hi mark the first and last box still in play."

**Dependencies.** None

**Acceptance criteria.** Default path shows both endings; step 1 defines lo and hi.

## LR2-ENG-002 (P3) 

- Module: Build and CI
- Status: New
- Evidence label: Verified source-code finding
- Effort: Small

**Problem.** Small build and CI gaps.

**Evidence.** build.py --help rebuilds the page (no argument parsing); check_sql_problems.cjs is not in the npm test chain; playwright 1.47.2 has one high advisory (npm audit); GitHub Actions pinned by tag.

**Root cause.** See evidence.

**Student impact.** None.

**Business impact.** Supply-chain hygiene.

**Recommended fix.** argparse in build.py; add the suite; upgrade Playwright to 1.55.1 or later; pin actions by commit.

**Dependencies.** None

**Acceptance criteria.** npm audit clean; 40 of 40 suites in CI.

## LR2-FUNC-004 (P3) 

- Module: Tony
- Status: New
- Evidence label: Verified browser observation
- Effort: Small

**Problem.** Small inconsistencies in the coding-mentor path.

**Evidence.** Tony offers "Hint 1 of 3" for a problem whose page offers "Show hint 1 of 6". "just give me the solution" returns the common-mistakes text again with no pointer to "Understand Optimal". Test my knowledge draws only on DSA and Python/Java questions (tbQuizPool), not SQL, NoSQL, ML, LLM or System Design.

**Root cause.** Two hint sources; attached context forces the review-code intent.

**Student impact.** Confusion at the moment of asking for help.

**Business impact.** Minor.

**Recommended fix.** One hint ladder; a "show me the approach" reply that opens Understand Optimal; add other tracks' quiz items to the pool.

**Dependencies.** None

**Acceptance criteria.** Same hint count in both places; solution request links the optimal view.

## LR2-FUNC-005 (P3) 

- Module: ML lessons
- Status: New
- Evidence label: Verified browser observation
- Effort: Small

**Problem.** Four ML lessons log SVG errors while animating.

**Evidence.** Console: " attribute height: A negative value is not valid" on linear-algebra (the first ML lesson) and normal-distribution; negative width on attention; negative circle radius on derivatives.

**Root cause.** Animated values pass through negative sizes.

**Student impact.** No visible break observed; bars may flicker.

**Business impact.** Noise in error monitoring.

**Recommended fix.** Clamp sizes at zero in the ML drawing kit.

**Dependencies.** None

**Acceptance criteria.** Zero console errors across the ML sweep.

## LR2-FUNC-006 (P3) 

- Module: SQL
- Status: New
- Evidence label: Potential risk
- Effort: Small

**Problem.** Two browser tabs crashed on SQL pages during a memory-constrained crawl.

**Evidence.** Crawl with six browsers on 7 GB: "Target crashed" on #/sql/play/warehouse and #/sql/practice; not reproduced in single-browser runs.

**Root cause.** See evidence.

**Student impact.** Possible tab reload on low-memory devices.

**Business impact.** Polish and trust.

**Recommended fix.** Measure memory across SQL database switches on a 4 GB phone; dispose the previous database instance.

**Dependencies.** None

**Acceptance criteria.** No growth across 20 database switches.

## LR2-UX-002 (P3) 

- Module: Consistency
- Status: New
- Evidence label: Verified browser observation
- Effort: Small

**Problem.** Small inconsistencies across modules.

**Evidence.** Measured: five heading sizes (26 to 40 px); three wordings for previous/next lesson; language toggle on Tony and Credits; "Course 1" on both ML and LLM; 15 px vs 14 px captions; five tab styles; function best_trade under the title "Best Time to Buy and Sell Stock".

**Root cause.** See evidence.

**Student impact.** Minor friction.

**Business impact.** Polish and trust.

**Recommended fix.** One heading size per page type, one prev/next component, one tab component; hide the language toggle where it does nothing.

**Dependencies.** None

**Acceptance criteria.** Consistency matrix shows one value per row.

## LR2-VIS-005 (P3) 

- Module: Lesson kit
- Status: New
- Evidence label: Verified browser observation
- Effort: Small

**Problem.** The same sentence is shown two or three times on one screen.

**Evidence.** The "Right now" panel repeats the caption under the stage word for word on 4,141 of 4,217 DSA steps and on every SQL, NoSQL, ML and LLM step; in ML the sentence is also the step title in the control bar.

**Root cause.** Guide panel and stage each render the step note.

**Student impact.** Split attention: the eye visits three places and gains nothing; the copy with the extra "why" line is the one most often clipped (411 DSA steps).

**Business impact.** Minor.

**Recommended fix.** Keep one caption next to the picture and use the guide panel for the "why" and the common mistake only.

**Dependencies.** None

**Acceptance criteria.** Each step sentence appears once per screen.

