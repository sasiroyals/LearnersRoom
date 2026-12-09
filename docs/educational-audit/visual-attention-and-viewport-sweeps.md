# Step sweeps (measured in real Chrome, frozen build, bounding rectangles)
## Course (Python + Java), 1440x900 light -- data/sweep/course_desktop_*.json
- 236 lessons, 2,222 steps walked (matches recorded trace length in every lesson), 472 prediction gates (2 per lesson), 0 errors, 0 console errors.
- Caption kinds: generic "This line ran, but it did not make or change any variable or object." on 87 steps (3.9%) in 52 lessons (py-multi-except 6, py-try 4, py-else-finally 4, py-match 3, py-dataclass 3, py-decorator 3, java-this 3, java-builder 3...). Template captions: return "The method is finished. Its frame is removed..." 275 (132 of them in PYTHON lessons, where the thing is a function), print "The line printed its result in the output box." 267, call "The call jumps into X. It gets a fresh frame..." 212, end 19. Total templated = 860/2,222 = 38.7%. Remaining 1,362 = authored (377 by source count) + change-derived sentences.
- Example (screenshot /tmp/probe.png -> re-shoot): py-decorator step 3 of 16: line 10 `def greet(name):` under `@announce` -> caption "This line ran, but it did not make or change any variable or object." bubble "Nothing in memory changed on this line." The decorator being applied is the lesson's whole point.
- Visibility at 1440x900: current code line, stage, bubble, controls, Next button inside viewport on 2,222/2,222 steps. Explanation box (#co-cap) extends past the bottom of the viewport on 726 steps (32.7%): Java 526/946 (55.6%), Python 200/1,276 (15.7%); median overflow 95 px, max 559 px; on 284 steps less than 60 px of the box is in view. The #course container scrolls (overflow:auto; e.g. java-bubble-sort scrollHeight 919 vs 844) so the learner must scroll to read the explanation of the step.
- Prediction gates: 108 of 472 gates render with the box bottom below the fold.
- Caption length: median 20 words, p90 70, max 93.
## DSA lessons, 1440x900 light -- data/sweep/dsa_desktop_*.json
- 131 lessons opened; 130 have a step player (big-o is a lab). 4,217 steps walked. 0 console errors. Median 28 steps per lesson; longest n-queens 124, merge-sort 101, lcs 93, quick-sort 89, permutations 84, dijkstra 83.
- AUTO-PLAY: 130/130 simulations are already playing when the lesson opens (button shows Pause 0.7 s after navigation; source 27-dsa.js:440 `if(autoplay && !calm) ds.player.start()`).
- Page is taller than the viewport on 130/130 lessons at 1440x900 (median 1,008 px, max 1,699 px).
- With the page at its initial scroll position: Next step button fully outside the visible area on 1,521/4,217 steps (36.1%), partly on 264; control bar fully hidden 1,250 (29.6%); caption under the stage fully hidden on 615 (14.6%) and partly on 635; canvas partly cut on 599. Lessons: Next not fully visible on every step in 34 lessons, at the start in 38, on at least one step in 54 of 130.
- Next button moves vertically between steps (caption/canvas height changes): 557 of 4,087 step transitions; 36 lessons with > 40 px travel; max 370 px (trie), 346 px (prim, dijkstra), 264 (adj-lists), 245 (max-heap).
- Active code line and variables panel: fully visible on 4,217/4,217 steps (code panel scrolls itself to the line).
- "Right now" panel (left) repeats the caption under the stage word for word on 4,141/4,217 steps (same sentence in two places; also a third time as step title in ML). The extra "why" sentence appears on 2,969 steps (70%); it is partly/fully clipped by the left panel's scroll area on 411 steps in 31 lessons.
- No inline prediction gate appeared while stepping (0 in 4,217 steps); predictions live in the "Test yourself" tab.
- Caption length: median 9 words, p90 16, max 50.
- CORRECTNESS DEFECT (verified, screenshot shots/evidence/dsa-binary-search-step10-wrong-why-1440.png): binary-search step 10 of 15: caption "56 is bigger than 23. The list is sorted, so every box to its right is too big as well." but the why line under it reads "Sorted order means every value left of mid is even smaller, so none of them can be the target." (why text is keyed to the code line tag `lt`, shown for both outcomes). Same on every "bigger" step. Heuristic scan of all 4,217 steps found this one clear contradiction and one mild mismatch (two-pointers).
- Binary search 10-point review: (1) why sorted: yes, step 5; (2) lo/hi/mid: drawn as markers but never defined in words in the steps; (3) mid formula: shown only as code line 4, caption says "jump to the middle" (prediction in Test tab covers formula); (4) why a half is removed: yes; (5) which half remains: yes ("Only boxes 5 to 9 are left"); (6) why lo/hi change: yes ("mid itself was checked"); (7) stop condition: found-case only; lo > hi never occurs in the default run; (8) absent target: not shown unless the learner types their own input; (9) O(log n): Cost chapter + live comparison counter, not tied to the steps; (10) when to use vs linear: quiz, cheat sheet, and a "Natural approach: Linear search" toggle.
- two-pointers: step 5 '12 is too big...' shows why 'a too-small sum can only grow by moving lo right' (branch-mismatched why; same mechanism as binary-search).
## NoSQL / ML / LLM lessons, 1440x900 light -- data/sweep/{nosql,ml,llm}_desktop_*.json (page at initial scroll position)
- NoSQL: 85 lessons, 458 steps, 0 errors. Auto-play on open 85/85. Page taller than viewport (median 1,011 px). Next step button FULLY visible on only 14/458 steps (3.1%); fully outside on 202 (44%), partly on 242. 83 of 85 lessons never show the Next button fully without scrolling. Caption fully hidden on 41, partly on 41. Next moves vertically on 97/373 transitions. Median 5 steps per lesson (max 14). Caption median 20 words (max 66).
- ML: 73 lessons, 342 steps. Auto-play 73/73. Median page height 1,043 px. Next fully visible on 17/342 steps (5.0%); outside on 205 (60%), partly 120. 68 of 73 lessons never show it fully. Median 4 steps per lesson (max 15). 4 lessons log a console message (see below).
- LLM: 77 lessons, 270 steps. Auto-play 77/77. Median page height 956 px. Next fully visible on 224/270 (83%); 7 lessons never, 18 on some step. Median 3 steps per lesson (max 15).
- In all three, the caption under the stage is repeated word for word in the left "Right now" panel on 100% of steps (458/458, 342/342, 270/270); in ML the same sentence is also the step title in the control bar (three copies on screen).
- ML console errors (SVG negative size during animation): linear-algebra (first ML lesson), normal-distribution, derivatives, attention.
## SQL lessons, 1440x900 -- data/sweep/sql_desktop_*.json
- 78 lessons, 479 steps, 0 errors. Auto-play on open 78/78. Median page height 956 px. Next fully visible 394/479 (82%); 6 lessons never, 26 on some step. Next moves vertically on 132/401 transitions. "Right now" panel in the left guide is below the fold on 446/479 steps (it duplicates the caption 479/479). Median 6 steps per lesson (max 12).
## Course at three viewports (2,222 steps each; page at scroll top; sweeps never auto-scrolled: scrollY stayed 0 on every step)
| Viewport | line+explanation+stage+Next all fully visible | explanation not fully visible | explanation fully outside | code line outside | Next not fully visible | prediction gates not fully visible |
| 1440x900 | 1,496 (67.3%) | 726 (32.7%) | 0 | 0 | 0 | 108/472 |
| 1280x800 | 866 (39.0%) | 1,356 (61.0%) | 483 (21.7%) | 18 partly | 0 | 249/472 |
| 390x844 | 0 (0%) | 2,218 | 990 | 2,222 (100%) | 683 (409 fully outside) | 472/472 |
- Mobile layout order: tabs, title, big idea, stage (y~430), output, controls (y~726-836), explanation (y~851), code (y~1027). The running code line is below the fold on every step. Even allowing the best scroll position, code line + stage + Next fit together in the usable height (844 - 56 header - 64 tab bar = 724 px) on only 621/2,222 steps (27.9%); code line + Next fit on 87.4%. The value-change bubble is not rendered on mobile (absent on 2,222 steps).
- 1280x800: code line + stage + Next always fit (100%); adding the explanation box fits on 65.7% of steps at the best scroll position (88.2% at 1440x900).
## DSA at 1440x900 vs 1280x800 (4,217 steps)
| Viewport | active line + caption + canvas + Next all fully visible | Next fully outside | caption fully outside | lessons where Next is never fully visible | canvas+caption+Next fit in one screen at best scroll |
| 1440x900 | 2,432 (57.7%) | 1,521 | 615 | 34/130 | 3,348 (79.4%) |
| 1280x800 | 1,659 (39.3%) | 2,078 | 984 | 56/130 | 2,782 (66.0%) |
## DSA at 390x844 (4,217 steps)
- Order on the page: toolbar, canvas, caption, step bar, then code, then variables; the "Right now" guide panel is not shown. Active code line outside the viewport on 3,940 steps (93.4%) (fully visible on 176 = 4.2%); variables panel never in view at scroll top; Next fully visible on 2,315 (54.9%), fully outside on 1,512; 35 lessons never show Next fully. At the best scroll position canvas + caption + Next fit in the usable 724 px on 3,655 steps (86.7%), but code line + canvas + Next fit on only 1,364 (32.3%). Median page height 3,300 px.
## NoSQL / ML at 390x844
- NoSQL: Next fully visible on 61/458 steps (13.3%), fully outside on 367; 72 of 85 lessons never show it fully; caption fully visible on 164; Next moves vertically on 242/373 transitions; median page height 2,374 px.
- ML: Next fully visible on 19/342 (5.6%), outside on 297; 66 of 73 lessons never; Next moves on 118/269 transitions; median page height 2,403 px.
(LLM and SQL mobile: see data/sweep when finished.)
## Laptop 1280x800 kit sweeps: see below (appended by analysis)
== nosql laptop: lessons 85, with steps 85, steps 458, errors 0 [], no player 0, console 0
   next   missing     0 hidden   458 partly     0 full     0
   lessons: Next not fully visible on every step 85 | on some step 85 | at open 85
== ml laptop: lessons 73, with steps 73, steps 342, errors 0 [], no player 0, console 3
   next   missing     0 hidden   342 partly     0 full     0
   lessons: Next not fully visible on every step 73 | on some step 73 | at open 73
== llm laptop: lessons 77, with steps 77, steps 270, errors 0 [], no player 0, console 0
   next   missing     0 hidden   214 partly    27 full    29
   lessons: Next not fully visible on every step 62 | on some step 75 | at open 65
== sql laptop: lessons 78, with steps 78, steps 479, errors 0 [], no player 0, console 0
   next   missing     0 hidden   199 partly    47 full   233
   lessons: Next not fully visible on every step 17 | on some step 53 | at open 22
## System Design (67 + 28 concepts, 32 + 12 problems), 1440x900 -- data/sweep/sd_desktop_*.json (first scenario of each page)
- 139 pages, 0 errors, 0 console errors. 90 of 95 concepts open on "Watch it step by step"; 5 open on "Operate it" (there the traffic controls are partly below the fold and the status sentence #op-say is fully below it on all 5).
- Concepts: 657 states walked incl. 125 prediction gates (median 7 per first chapter). Next and the step bar fully visible on 653/657 (99.4%); stage 653/657. The page fits the viewport (no page scroll).
- Problems: 365 states incl. 46 gates; Next fully visible on 364/365.
- Captions are long: median 57 words on concepts (p90 79, max 88) and 63 on problems, against 20 in the course and 9 in DSA; the caption box is slightly clipped at the bottom on 635/657 concept steps (see fraction below) and 73/365 problem steps.
- Concept caption visible fraction: median 62%; under 90% on 458, under 75% on 361, under 50% on 170 of 657 steps.
