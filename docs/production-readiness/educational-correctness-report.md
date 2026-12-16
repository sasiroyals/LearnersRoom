# Educational correctness report (16 Dec 2026)

What a learner is shown must be true: the code a lesson runs, the state its picture draws, the numbers a simulation
prints and the answer a quiz accepts. This report lists how each module is checked against an independent reference,
where it was verified, and what is still open. "CI" means the `checks` workflow on every pull request and on main;
the last green run on main is 49644704048 (15 Dec 2026, merge of PR 131), which production serves.

## How correctness is checked

| Module | What is checked | Reference it is compared with | Where |
|---|---|---|---|
| Python and Java course | Every lesson step: running line, variables, memory picture, caption, end card | Traces recorded by running each program for real (`tools/trace.py`: CPython, or Java under the debugger); golden snapshots per step | `check_edu_state.cjs` + `tests/golden/edu/` (CI), `check_course.cjs`, `tests/test_course_notes.py` (483 notes reachable and on the right step) |
| Learners' own Python | Output, `input()`, tracing, memory view, Visualize My Code | Pyodide in the sandboxed runner frame | `check_sandbox.cjs`, `check_practice_hub.cjs`, `check_journeys.cjs` (CI) |
| DSA and Important 150 | Each algorithm's states and result on many inputs; each problem's reference solution passes its tests | Brute force / direct execution of the reference solutions | `check_algos.cjs`, `check_dsa_steps.cjs`, `check_i150.cjs`, `check_problems.cjs`, `tests/test_i150*.py` (CI) |
| SQL | Every lesson query and quiz answer | Real PostgreSQL (PGlite 0.6.2) compiled to WebAssembly (PGlite), not a mock | `check_sql.cjs`, `check_sql_runs.cjs`, `check_sql_quiz.cjs` (78 of 78 quizzes answerable), `check_sql_problems.cjs` (CI) |
| NoSQL | Document queries, BSON bytes, Redis commands, DynamoDB behaviour, partitioning, graph and vector maths | mingo, PyMongo, redis-server, moto, the Cassandra driver's Murmur3, NetworkX, SciPy | `nosql` CI job (8 steps) |
| Machine learning | Maths engine, every simulation input, every "Try it" line, every Playground model | NumPy and scikit-learn | `ml-oracles` CI job |
| LLMs | The tiny teaching transformer's outputs | Its own NumPy trainer | `tests/test_llm.py` (CI) |
| System Design and AI System Design | Every chapter has Watch / Operate / Run, its own scenario, numbers derived from the model, no generic sim | Chapter models and scenario files | `check_sd_modes.cjs`, `check_sd_focus.cjs`, `check_evolution.cjs`, `check_degenerate_designs.cjs` (CI) |
| Interview and Tony | Answers point to real lessons; judge scores | Sealed blind question sets, scored once | `tools/tony_eval.cjs`, `tools/interview_eval.cjs` (results in project files `final-audit/phase3/`) |

## Equivalence across refactors

Phase 2B's ES-module conversion was checked step by step: 822 lessons and 12,016 steps identical before and after
(`check_edu_state.cjs`). The same golden files guard every later change; they were re-recorded only where a lesson
was intentionally changed (Phase 3, listed in `final-audit/phase3/edu-golden-changes.txt`). Phases 4 to 6 changed no
lesson content.

## Can the learner see it? (desktop first)

Phase 3 measured, for every lesson step, whether the Next button, the explanation, the picture and the running line
are all on screen without scrolling (`check_sweep_desktop.cjs`):

| Track | 1440x900 | 1280x800 |
|---|---|---|
| Python/Java course | 99.7% | 98.8% |
| DSA | 99.7% | 100% |
| NoSQL | 99.0% | 93.6% |
| ML | 98.2% | 97.5% |
| LLMs | 96.9% | 92.2% |
| SQL | 97.0% | 88.7% |
| System Design | 84.3% | 73.6% |

The Next button never moves while stepping (0 moves in every track). The remaining steps are long lists (for example
some MongoDB result sets) that scroll to the active item; they are listed in `tests/e2e/expected-failures.json` and in
the tracker (PR-SWEEP-001). System Design visuals were deliberately left untouched at the owner's request.

## Open

| Item | State | Owner |
|---|---|---|
| Tony top-1 72.2% on sealed set 3 (goal 90%); "not covered" for some supported questions | Lexical retrieval cannot separate paraphrases; a model-based retriever needs the owner's decision and a new blind set | Owner |
| Interview judge gives false credit to keyword-stuffed answers (114 of 128 on set 3) | Same: needs a model-based judge decision | Owner |
| Java lessons show real recorded runs, but a learner's own Java code cannot run: the Java runner (Lambda) is built but off | Needs the Lambda quota and the owner's go | Owner |
| Firefox and WebKit not run in this sandbox | CI runs all three engines on every PR | CI |
