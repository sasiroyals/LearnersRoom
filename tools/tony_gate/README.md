# Tony's "not covered" gate, Phase 3 (developer tuning only)

- `dev_questions.json`: the developer's own questions (117 supported, 55 outside), written with the lessons open.
- `dev2_questions.json`: 75 supported questions written from randomly sampled catalogue titles only (seed 4242), plus 16 outside.
- `features.cjs`: prints the top hit's score, cover and unknown share for each question of a file.

The gate (src/js/33-tony-kb.js TK_FLOOR, TK_MAYBE, TK_NOT_STUDY; 34-tony-brain.js tbLibrary) was tuned on these two
files only. The sealed set 3 (project files final-audit/phase3/eval-frozen-3/) is scored once, after this, with
`node tools/tony_eval.cjs <file> <out>`.

Before -> after on these files (tony_eval.cjs):
- dev: supported told "not covered" 31 -> 30 (1 now "unsure"); outside answered from the library 9 -> 3, plus 2 "unsure".
- dev2: supported told "not covered" 15 -> 9 (6 now "unsure"); outside 15/16 -> 16/16 refused.

Sealed set 3, scored once on 9fdae80 (results in project files final-audit/phase3/tony-eval/): top-1 72.2%, top-3
85.0%, supported told "not covered" 84 of 180 (50 with the right item first), outside refused 74 of 80. The code
before the change (28cc100), run for context: the same 84, outside refused 77 of 80. The "unsure" reply moved no
supported question and 3 outside ones, so it was removed; the request/small-talk refusal changed nothing on set 3
(those were already refused) and stays. The lexical gate cannot tell paraphrased and scenario questions from
outside ones: 50 refusals had the right item first.
