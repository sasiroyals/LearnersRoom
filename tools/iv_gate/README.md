# Interview false credit, Phase 3 (developer tuning only)

`dev_answers.json`: the developer's own 25 answers (wrong-detail, wrong-claim, confident-wrong, full, alt-term) to 24
randomly sampled bank questions (seed 777). The change (src/js/31-interviewer.js ivWrongDetail) was tuned on this file
and on tests/interview/ only; the sealed set 3 (project files final-audit/phase3/eval-frozen-3/interview_eval3.json)
is scored once afterwards with `node tools/interview_eval.cjs <file> <out>`.

On this file: false credit 25 -> 13 of 40 forbidden points, recall 58 of 61 before and after.
