# Tony, the Learners Room engineering mentor

Tony replaces the AI Coach. **It uses no AI model of any kind**: no API key, no hosted model, no in-browser model and
no downloads (the person's decision, 2026-12-07). Every reply is either text from the Learners Room library or the
result of one of the site's own tools, and it is labelled as such.

## What was there before

| Coach piece | What happened to it |
|---|---|
| "Connect the Coach to Claude" card and the learner's own key | Removed, with the Anthropic SDK bundle and the optional Cloudflare proxy (`tools/coach-proxy/`). |
| Ask room (Claude) | Replaced by Tony's chat: library retrieval plus tools. |
| Study plan room (Claude) | Replaced by a plan built from real progress, added to My Plan only when the learner clicks. |
| Mock interview room (Claude) | Rebuilt as a rule-based interviewer (`src/js/31-interviewer.js`), below. |
| "Get feedback from Claude" on interview answers | Replaced by **Check my key points** (term matching against the question's own points). |
| On-device model (WebLLM, Qwen3.5) and the `#/tony/eval` page | Removed, with their vendored files and licence entries. |
| `#/coach`, "Ask the Coach" buttons | `#/coach` redirects to `#/tony`; the buttons read "Ask Tony". |

## How Tony answers

1. **Intent** (`tbIntent`, `src/js/34-tony-brain.js`): rules for define, compare, complexity, quiz, plan, open,
   review code, review design and interview.
2. **Retrieval** (`src/js/33-tony-kb.js`): BM25 keyword search with stemming, synonyms, glossary expansion and
   compound-word splitting over about 2,200 passages built from the site's own content at page load. Every passage
   keeps its ref (`dsa/heap`, `i150/<id>`, `sd/caching` …). Modules in `CATALOG` with a `kb()` function are indexed
   automatically. Solutions are marked as spoilers and left out unless asked for.
3. **Tools**: the Pyodide judge for Python code, the problem's hint ladder (each rung counted as help), its list of
   common mistakes and its target complexity, the Playground simulator's results for designs, quiz questions from
   lesson checks (graded against the lesson's own answer), and the plan builder.
4. **When the library has nothing**, Tony says so and offers topics. It never writes an answer of its own.
5. **Labels**: "From the Learners Room library" or the tool that produced the result.

## The mock interview (`#/interview/<topic>/mock`)

A script built from the site's content, one question at a time, on the clock:

- **Coding** (an Important 150 problem): clarifying questions are answered from the problem's rules; the stated
  complexity is checked against the problem's own and a non-optimal answer gets one push; "hint" gives the next rung
  of the hint ladder and is counted; "done" needs a passing run of all tests; failing runs are raised by the
  interviewer; edge cases come from the problem's known mistakes; then final complexity.
- **System design**: questions answered from the problem's own Q&A, then numbers, data model and API, high-level
  design, two deep dives graded against the problem's options, one of its trade-offs, then a concept round: one
  bank question on a concept the design leans on (the concept lessons that list the problem as related). When the
  answer misses key points, the follow-up is chosen from the missed points: the question's own follow-up if it is
  about one of them, otherwise a pointer to the missed idea by a few of its words, never the point read out. The
  scorecard adds "Concept knowledge" and links the question.
- **Python / Java**: questions from the bank by level and area, with the question's own follow-up when key points
  are missing.

The **scorecard** is computed by fixed rules from that evidence (points matched by key terms, real test results,
hints used, numbers with units, components named, words per answer). Every score shows its evidence, and the report
says it is practice feedback from term matching, not a hiring decision. Matching can miss an idea put in very
different words; the learner can compare with the strong answer.

## Access and privacy

`src/js/07b-access.js` holds the free/premium rules (Python and Java free; DSA Foundations, the first four Easy
Important 150 problems, the first four System Design concepts and the URL shortener free; the rest premium).
Retrieval and quizzes skip anything `lrCanSee` refuses, so Tony cannot quote locked content. Locks are off on the
live site until server-side entitlements exist; the test switches on a preview to check that nothing leaks.

Conversations and quiz results stay in the browser. Tony makes no network request of its own; the only download
is Pyodide, when the learner runs Python code.

## Tests

- `tests/e2e/check_tony.cjs`: the page, no model code on it, retrieval quality floors on `tests/tony/retrieval.json`
  (40 labelled questions), locked-content filtering, library answers, the "not in the library" reply, quiz grading,
  plan confirmation, hints, common mistakes, target complexity, the real judge, a failed run handed over from the
  problem page, design results, the data page, layouts, and that no request leaves the page.
- `tests/e2e/check_interview.cjs`: the question bank, Check my key points, and full coding, system design and Python
  mock interviews through to their scorecards (real Pyodide with `PYODIDE_DIR` or in CI).

## Open items

- Later batches: Ask Tony on DSA, course and System Design lessons; SQL and NoSQL passages in the knowledge base
  (their modules need `kb()`); semantic reranking without a model.
