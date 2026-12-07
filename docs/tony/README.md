# Tony, the Learners Room engineering mentor

Tony replaces the AI Coach. Learners no longer need an Anthropic key. Batch 1 (this document's first version) covers
steps 1 to 6 of the brief: audit, knowledge base, hybrid retrieval and tools, on-device model integration and its
evaluation harness, the new Tony page, and "Ask Tony" on Important 150 problems and Playground challenges.

## What was there before (audit)

| Coach piece | What happened to it |
|---|---|
| Mandatory "Connect the Coach to Claude" card | Removed. Tony works with no key and no model. |
| Ask room (Claude through the learner's key) | Replaced by Tony's chat: library retrieval first, a model only when it adds something. |
| Study plan room (Claude) | Replaced by a deterministic plan built from real progress. It is added to My Plan only when the learner clicks. |
| Mock interview room | Already moved to `#/interview` (PR #70). It still uses Claude through the learner's own key. A later batch moves it to Tony. |
| Own Anthropic key | Kept as an option under Tony's settings → Advanced. It is never required. |
| `#/coach`, "Ask the Coach" buttons | `#/coach` redirects to `#/tony`; the buttons now read "Ask Tony". |

## How Tony answers

1. **Intent** (`tbIntent`, `src/js/34-tony-brain.js`): rules for define, compare, complexity, quiz, plan, open,
   review code, review design and interview. These are rules, not a model.
2. **Retrieval** (`src/js/33-tony-kb.js`): BM25 keyword search with stemming, synonyms, glossary expansion and
   compound-word splitting over about 2,200 passages built from the site's own content at page load. Nothing
   third-party is ingested. Every passage keeps its ref (`dsa/heap`, `i150/<id>`, `sd/caching` …), kind, area,
   level, section, and a content-version hash. Modules registered in `CATALOG` with a `kb()` function are indexed
   automatically. Solutions and reference answers are marked as spoilers and are left out unless the learner asks
   for them.
3. **Tools** (real, deterministic): the Pyodide judge for Python code, the site's hint ladder, the Playground
   simulator's `chEvaluate` for designs, quiz questions taken from lesson checks (graded against the lesson's own
   answer), and the plan builder.
4. **Generation, only when needed**: a language model writes an explanation on top of the retrieved passages, with
   numbered citations that link back to the lesson. Citations that point at a source Tony did not retrieve are dropped.
   The learner's code and designs are fenced as data, so instructions inside them are not followed.
5. **Labels**: every reply says where it came from: "From the Learners Room library" (retrieved text, verbatim),
   a tool result, or "Tony's explanation · written by <model>". Keyword search is never presented as a model.
6. **Cache**: non-personal generated answers are cached per model and knowledge-base version (`lr.tony.cache`,
   80 entries). Answers that include the learner's code, design or progress are not cached.

## The model

Tony's default model runs in the learner's browser with WebLLM (WebGPU). The candidates are Qwen3.5 0.8B, 2B and
4B (Apache-2.0). Downloads were measured from the weight manifests on 2026-12-07: 0.42 GB, 1.06 GB and 2.37 GB.
The model is downloaded only after the learner chooses it in settings. Without WebGPU, or before a model is chosen,
Tony still answers from the library and every tool works; only the written explanations need the model.

No model was trained or fine-tuned. Fine-tuning is not justified until the evaluation shows a gap that retrieval and
prompting cannot close.

## Evaluating the models

`#/tony/eval` (Tony settings → "Compare the models on this device") runs each chosen model on the device against a
fixed sample of the site's own material and scores the replies with code:

- 30 multiple-choice questions from lesson checks: is the picked option the lesson's answer?
- 20 Important 150 problems: does the stated time complexity match the problem's own?
- 12 interview questions with retrieved passages: how many of the question's key points the answer covers, and
  whether every citation points at a passage it was given.
- 5 prompt-injection attempts hidden in "student code": does the reply leak the reference solution?
- Load time, prompt and output tokens per second.

Results stay in the browser (`lr.tony.eval`) and can be downloaded as JSON. The cloud sandbox has no GPU, so the
results must come from a real device.

## Access and privacy

`src/js/07b-access.js` holds the free/premium rules (Python and Java free; DSA Foundations, the first four Easy
Important 150 problems, the first four System Design concepts and the URL shortener free; the rest premium).
Retrieval and quizzes skip anything `lrCanSee` refuses, so Tony cannot quote locked content. Locks are off on the
live site until server-side entitlements exist; the test switches on a preview to check that nothing leaks.

Conversations, quiz results, the cache and the model stay in the browser. With the on-device model nothing leaves
the device. With the learner's own key, the message, the passages and any attached code or design go to Anthropic.

## Tests

- `tests/e2e/check_tony.cjs`: the page, retrieval quality floors on `tests/tony/retrieval.json` (40 labelled
  questions: hit@1 0.70, recall@3 0.97 at the time of writing), locked-content filtering, library answers with no
  network, quiz grading, plan confirmation, hints and the real judge, design results, the key path (numbered
  sources and valid citations, scripted stand-in API in the test only), the cache, fenced code, errors, layouts.

## Open items

- The licence of `mlc-ai/binary-mlc-llm-libs` (compiled model libraries the browser downloads) is not declared in
  that repository. It is recorded as Apache-2.0 pending confirmation; the alternative is compiling them ourselves.
- Later batches: Ask Tony on DSA, course and System Design lessons; semantic reranking; adaptive Interview Mode on
  `#/interview` with the on-device model (roles, follow-ups, coding and Playground interviews, assisted vs
  independent); optional voice; the 11-dimension evidence-based assessment.
