# SQL and Relational Databases content

Everything a learner sees in the SQL track (`#/sql`) comes from this folder. `build.py` turns it into the
`SQL_*` constants in `index.html`; the code that uses them is `src/js/41-sql-db.js` to `45-sql-sims.js`.

| Path | What it holds |
| --- | --- |
| `curriculum.toml` | the four levels and the concept ids in teaching order (78 topics) |
| `concepts/*.toml` | the lessons, one `[[concept]]` per topic |
| `datasets.toml`, `datasets/*.sql` | the six practice databases of the Playground (original, fictional data) |
| `problems/*.toml` | practice problems (`[[problem]]`), added in later batches |
| `interview/*.toml` | interview questions (`[[question]]`), shown on the Interview tab |

## Real PostgreSQL, not an imitation

Lessons, the Playground and practice problems run on PGlite 0.6.2 (PostgreSQL 19 compiled to WebAssembly,
vendored in `assets/vendor/pglite-0.6.2/`, loaded only when a SQL page opens). Every row, error, plan and number on a
SQL page came back from that engine. The one exception is a lesson with `engine = "model"`: PGlite has a single
connection, so lessons about two sessions at once (locks, isolation anomalies, deadlocks) use a teaching model and
say so on the stage.

## A concept

```toml
[[concept]]
id = "where"                 # must be listed in curriculum.toml
title = "WHERE: keep only the rows you want"
sim = "pipeline"             # script | pipeline | arch | query | scan | btree | plans | joinalg | versions | sessions | nodes | pool
engine = "real"              # optional; "model" only for the teaching-model lessons
setup = "CREATE TABLE …"     # SQL run in a fresh scratch database before the lesson (or dataset = "shop")
sql = "SELECT …"             # what the simulation runs; the learner can edit it
what / need / analogy        # one short paragraph each; `code` in backticks, **bold** in double stars
how = ["…"]                  # the steps in plain words
takeaways = ["…"]
mistake = "…"                # optional: one common mistake
play = "…"; play_ds = "shop" # the "Try it" SQL and the Playground dataset it runs on
keywords = ["…"]             # optional, for the curriculum search
edit_say / intro             # optional: text above the SQL editor / the first caption of a script lesson
links = true                 # script lessons: draw a line from every foreign key value to its row
watch = ["t1", "t2"]         # script lessons: only draw these tables

[[concept.steps]]            # script lessons: one per statement, in order
pre = "…"                    # optional caption for the step that lights the rows an UPDATE/DELETE will touch
say = "…"                    # caption after the statement runs
why = "…"                    # optional
expect = "ok"                # "ok" or "error": checked against PostgreSQL every time the lesson builds

[concept.say]                # pipeline lessons: captions for stages (from, where, where_why, select, distinct,
from = "…"                   # order, limit, done); arch lessons: client

[[concept.quiz]]             # optional "Test yourself" questions
q = "…"; opts = ["…"]; a = 0; why = "…"
```

Narration is shown only while the lesson's own SQL is unchanged. When the learner edits the SQL, the captions are
written from the new run instead, so they can never describe something that didn't happen.

## Level 3 and 4 simulations

| sim | engine | what it draws | extra fields |
| --- | --- | --- | --- |
| `scan` | real | the table's pages from ctids; full scan vs index path with real buffer counts | `zoom = true` opens page 0 |
| `btree` | real | the index's real pages (pageinspect): root to leaf, sideways, fetch by ctid | |
| `plans` | real | the same query before/after a change, compared on pages, cost and time | `[[concept.variants]]` label, pre, pre_say, sql, force, differs, say; `walk = true` |
| `joinalg` | real | nested loop / hash / merge join replayed on the exact rows | `algo` |
| `versions` | real | every row version in a table's pages (xmin, xmax, status) and the WAL written per statement | `watch`, `[[concept.steps]]` |
| `sessions` | model | two sessions (`A:` / `B:` before each statement): snapshots, waits, deadlocks, serialization errors; values computed by PostgreSQL; final table checked against a serial replay | `watch`, `[[concept.steps]]` with `expect = "ok" / "error" / "wait"` |
| `nodes` | model | servers as schemas: `primary:` / `replica:` / `router:` / `backup:` lines, `APPLY`, `CRASH`, `PROMOTE`, `TAKE`, `RESTORE UNTIL n` | `nodes = [...]`, `shard = {table, key}`, `sync = true` |
| `pool` | model | clients with and without a connection pool, in model ticks | `pool = {clients, max, size, open, run}` |

VACUUM can't run inside a lesson's `setup` (the setup runs as one transaction); put it in a variant's `pre`.

## Practice problems

`problems/*.toml`, one `[[problem]]` each:

```toml
[[problem]]
id = "e01-pune-customers"    # stable: progress is stored by id
level = "easy"               # easy | medium | hard
title = "Customers in Pune"
dataset = "shop"             # which practice database it runs on
tables = ["customers"]       # shown as buttons that preview the table
topics = ["select", "where"] # concept ids, linked as "Lessons that help"
prompt = "…"                 # the task; paragraphs split by a blank line
ordered = true               # optional: row order must match
solution = "SELECT …"        # the reference answer
hints = ["…", "…"]           # revealed one at a time
explain = "…"                # shown with the solution
setup = "…"                  # optional SQL run after the dataset
check = "SELECT …"           # optional: for problems that change data, the query whose result is compared
tweak = "…"                  # optional: replaces the dataset's own `tweak` for the second check
```

An answer is judged on real PostgreSQL next to `solution`, twice: on the dataset and on its changed copy (the
dataset's `tweak` in `datasets.toml`). Both runs must return the same rows (column count and values; names may
differ). `tests/e2e/check_sql_problems.cjs` checks every solution passes, a wrong answer fails, and that the changed
copy changes the answer for at least 85% of problems.

## Interview questions

`interview/*.toml` holds `[[question]]` entries, shown on the Interview tab (`src/js/50-sql-interview.js`):

| Field | Meaning |
| --- | --- |
| `id` | stable id, `sqi-…`; progress is stored under it (`lr.sql.iq`) |
| `level` | `Junior`, `Mid-level` or `Senior` |
| `area` | group heading and filter (e.g. `Indexes`) |
| `q` | the question; backticks mark inline SQL |
| `answer` | a strong answer, short paragraphs separated by blank lines |
| `points` | 3 or more things a good answer covers; the learner ticks them |
| `trap`, `follow` | a common wrong turn, and the follow-up an interviewer is likely to ask |
| `see` | `sql/<concept id>` (lesson) or `sqlp/<problem id>` (practice problem) |
| `code`, `ds` | optional: example SQL and the dataset it runs on; adds "Run it in the Playground" |

`tests/test_sql.py` checks the shape and every `see` link; `tests/e2e/check_sql_problems.cjs` runs every `code` on its
dataset in real PostgreSQL and drives the tab.

## Checks

- `tests/test_sql.py`: the files' shape, curriculum and dataset consistency, and that `docs/sql/checklist.md` is current.
- `tests/e2e/check_sql.cjs`: builds every lesson on real PostgreSQL in Chromium, checks every `expect`, checks that
  pipeline lessons end on exactly PostgreSQL's result, and exercises the Playground.
- `python tools/sql_checklist.py` rewrites `docs/sql/checklist.md`, the per-item verification list.
