# NoSQL content

Everything under `content/nosql/` is read by `build.py` and shipped as `NOSQL_DATA`. The build fails if
`curriculum.toml` lists a lesson that has no file. `tests/test_nosql.py` checks the fields below.

## Lessons: `lessons/*.toml`, key `[[lesson]]`

`id`, `title`, `sim` (an `NQ_SIMS` id), and the guide parts `what`, `analogy`, `problem`, `why`, `idea`, `watch`,
`tries` (`{say, set, see}`; every `see` line must match what the simulation shows for `set`), `explore`, `real`,
`use`, `avoid`, `costs`, `mistakes`, `quiz`, `tags`.

## Practice problems: `problems/{1-easy,2-medium,3-hard}.toml`, key `[[problem]]`

Answers run on the same models as the Playground (`src/js/42a-nosql-play.js`), starting from its shop data.

| Field | Meaning |
|---|---|
| `id` | `nq-<e/m/h><two digits>-<words>`; the letter matches `level` |
| `level` | `easy`, `medium` or `hard` (15 / 25 / 20, test-enforced) |
| `engine` | `mongo`, `redis` or `ddb` |
| `title`, `prompt` | what the learner sees |
| `lessons` | lesson ids the problem practises; the lesson's Test yourself section links back |
| `judge` | `result`: the last read's result must equal the solution's (order matters only for sorted reads or `ordered = true`). `state`: everything stored afterwards must equal the solution's |
| `setup` | optional commands run before the answer (and before the solution) |
| `limits` | optional: `stage` (`IXSCAN`), `max_docs`, `no_sort` (no in-memory sort), `op` (`query`), `max_scanned` |
| `solution` | the reference answer |
| `wrong` | a common mistake; it must fail |
| `hints` | shown one at a time |
| `explain` | shown with the answer |

Each answer is judged twice: on the data the learner sees, and on a changed copy (`npMongo(true)`, `npRedis(true)`,
`npDdb(true)`), so an answer that copies values from the screen fails. `tests/e2e/check_nosql_problems.cjs` checks
that every solution passes, every `wrong` fails, and at least 85% of the problems give a different answer on the
changed copy.

## Interview questions: `interview/*.toml`, key `[[question]]`

| Field | Meaning |
|---|---|
| `id` | `nqi-<words>` |
| `level` | `Junior`, `Mid-level` or `Senior` (at least 15 of each) |
| `area` | the group heading on the list, such as `MongoDB` or `Design scenarios` |
| `q`, `answer` | the question and a strong answer (paragraphs split by a blank line; `backticks` for code) |
| `points` | at least 3 things the interviewer listens for; learners tick them |
| `trap`, `follow` | an answer that loses marks, and a likely follow-up |
| `see` | `nosql/<lesson id>` or `nqp/<problem id>`; the lesson page lists the question under "In interviews" |
| `code`, `engine` | optional, together: commands for the Playground console `mongo`, `redis` or `ddb`, run on its starting data. If they end in an error, the answer must name that error |

The questions are built into `NOSQL_INTERVIEW` (next to the main Interview bank), so the NoSQL page and the
Interview section's NoSQL topic share them and their progress.
