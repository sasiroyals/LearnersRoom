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
