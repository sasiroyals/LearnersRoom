# Machine Learning content

`build.py` reads this folder into `ML_DATA` (curriculum, lessons, challenges, code). The build stops on a missing lesson,
a duplicate id, or a code exercise with fewer than 3 tests.

## curriculum.toml and lessons/*.toml
Tracks list lesson ids in teaching order. Each lesson runs one simulation from `src/js/52-ml-*.js` (`sim = "<id>"`).
`tests/test_ml.py` checks every field is filled in; `tests/ml/sims.test.cjs` checks every "see" line against the sim's output.

## challenges.toml (Playground challenges)
`[[challenge]]` with `id, title, level (Easy|Medium|Hard), story, data = {set, noise, n}`, `model` or `models`,
`start` (settings that miss the goal), `fixed` (settings the learner cannot change), optional `free_n`,
`goal = [[metric, op, value], ...]` (metric `te` test accuracy, `tr` training accuracy, `gap` in points), `hint`, `why`,
`lesson`, `solution`. A challenge is solved when every goal holds on the sample shown and on sample #101 trained from
scratch. `tests/ml/play.test.cjs` checks the start fails and the solution passes on both samples.

## code.toml (code exercises)
`[[code]]` with `id, title, level, lesson, story, hints, why, starter, solution` and `[[code.tests]]` with `call` (a
Python expression) and `expect` (its `repr()` on the solution, made in CPython). Plain Python only: the browser runs
it with Skulpt, which has no NumPy. Numbers are compared to 1e-6, so round in `call` only where the text asks for it.
The first two tests are shown as examples. Checks: `tests/test_ml.py` (expects match CPython, starters fail),
`tests/ml/check_ml.py` (solutions vs NumPy/scikit-learn/SciPy on random inputs), `tests/e2e/check_ml_code.cjs`
(every solution passes and every starter fails in Skulpt, in a real browser).
