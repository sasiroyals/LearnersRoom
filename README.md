# Learners Room

Learn Python and Java through animated, step-by-step simulations. Live at
https://learners-room.com/#/ (the only address: the old GitHub Pages and cloudfront.net addresses forward there)

- **Lessons:** each lesson runs real code one line at a time and draws the names, objects, frames and classes as they change, with a prediction, a recap and a final check. The stage also shows where each line is looking: the item a `for` loop is on (and the empty slot after the last one when it ends), index variables such as `lo`, `mid`, `hi` and `i` as pointers under the list or array they index (slots outside `lo..hi` greyed out), and the slot or dict entry a line reads. All of it is worked out from the recorded run and only drawn when it matches it.
- **DSA:** a 14-module data structures and algorithms curriculum. Every algorithm runs step by step on your own input with Python, Java and pseudocode side by side, counters for the real work done, predictions, a Big-O lab and an Algorithm Race. See `content/dsa/README.md`.
- **Practice:** an in-browser Python editor with a step debugger (Back / Step / Step over / Step out).
- **System Design:** interview problems, each with a live step-through simulation of requests moving through the architecture and a walkthrough of how to answer (requirements, entities and API, design, deep dives, interview plan).
- **Databases:** SQL and Relational Databases, taught on a real PostgreSQL database that runs in the browser (PGlite): lessons where rows visibly pass or fail WHERE, slide into ORDER BY, bounce off constraints with PostgreSQL's real error, and follow a query through the server; and a Playground with six original practice databases, query plans, a relationship diagram, query comparison and row generation.
- **Interview:** its own section. Pick Python, Java, DSA or System Design and get that topic's interview questions, junior to senior (`content/interview/`): write your answer, compare it with a strong answer and the points an interviewer listens for, rate yourself, and open the lessons and simulations that show the idea running. With the Coach connected, Claude reads your written answer and says what it covered and missed. The Mock interview switch on the same page runs the Coach's live interview room for that topic.
- **AI Coach:** a tutor for DSA, Python, Java and System Design that can see your real progress and open the site's own lessons and problems, live mock interviews (coding answers run against the real tests) with a written scorecard, and a weekly study plan that goes into My Plan. Replies come from Claude through the official Anthropic SDK; learners add their own API key (kept only in their browser), or the site can run the optional proxy in `tools/coach-proxy/`.
- **Curriculum:** beginner to professional with full OOP coverage, following Python Crash Course, Learning Python and Fluent Python (Python) and Head First Java, Core Java and Effective Java (Java).

## How the project is organised

```
content/                  what students learn (edit these to change lessons)
  curriculum.toml         the course map: topics, levels, books, planned lessons
  python/NN-topic.toml    the lessons of one topic, in order
  dsa/                    the DSA curriculum and lessons (see content/dsa/README.md)
src/                      how the site works
  index.html              page markup
  css/app.css             styles
  js/NN-*.js              the app, in load order (see below)
  shims/*.py              small Python modules the in-browser runner lacks
build.py                  assembles everything into index.html
tests/test_lessons.py     checks every lesson file (pytest)
tests/e2e/                runs every lesson in a real browser
index.html                the built site that GitHub Pages serves (generated)
```

The JavaScript files share one scope and are joined in number order:

| File | Job |
| --- | --- |
| `00-core.js` | storage, DOM helpers |
| `00a-steps.js` | the step player every module uses: "Step 3 of 9", a track with one segment per step, Restart, Previous step, Play and Next step (`lrSteps`) |
| `01-alias-content.js`, `02-alias-lesson.js` | the hand-animated lesson "Why did both lists change?" |
| `03-outline-nav.js` | course outline, trophies, navigation |
| `04-tracer.js` | runs Python (Skulpt) and records a snapshot of every line |
| `05-explain.js` | turns two snapshots into "What Python did" sentences |
| `06-memory-view.js` | draws frames, objects and classes |
| `07-practice.js` | Practice mode and the debugger panel |
| `08-trace-lessons.js` | lesson player: predictions, variants, code and flowchart views |
| `07a-catalog.js` | the learning catalog: subject areas (Programming, DSA, Databases, System Design, Machine Learning, LLMs, AI System Design) and the tracks that register into them with `lrTrack()`. A hub area gets its header tab and its hub page (`#/databases`) only once a track exists, and every track also joins the home page's track list |
| `09-home.js` | home page and keyboard shortcuts |
| `10-auth.js` | log in and sign up pages, account menu, progress sync |
| `11-boot.js` | language switching and start-up |
| `12-design.js` | System Design mode: problem list, simulation player, interview walkthrough |
| `13-play.js` | the System Design "Run it yourself" playground |
| `15-labs.js` … `15e-labs-more.js` | the concept labs (Experiment tab); `15e` holds geospatial, stream windows, lock leases, SLO alerts, signed tokens and Bloom filters |
| `14-home.js` | home page interactions: floating navigation, hero stage, workflow canvas, demos and use cases |
| `21-algo.js`, `26-dsa-code.js`, `26a-dsa-sims.js` | DSA simulation engine and the 31 simulations (Python, Java, pseudocode) |
| `26b-dsa-bigo.js` | the Big-O lab |
| `27-dsa.js` | the DSA page: curriculum, lessons, shared simulation player |
| `28-dsa-play.js` | Algorithm Playground and Algorithm Race |
| `29-i150.js` | Important 150: problem pages and the in-browser Python judge |
| `24-build.js`, `24a-build-edit.js`, `24b-build-tools.js` | the Architecture Playground (`#/build`): drag-to-connect handles, wire rules taken from the traffic model, wire editing, undo/redo, right-click menus and shortcuts; the grouped parts library, group editing, Tidy, saved designs, export and the bottleneck tag |
| `24c-challenge-engine.js`, `24d-challenges.js` | Interview Challenges (`#/build/challenges`, `#/build/c/<id>`): the evaluation engine runs the learner's own design through timed scenarios (normal, peak, spike, cold cache, app server, database and zone failures, queue backlog, slow dependency, viral moment) and measures each test. Hard challenges can add a traffic shape in `[traffic]`: `hot` and `viral` (share of traffic on the hottest key of a sharded store or cache cluster), `fanout` (writes copied per follower or member) and `scatter = true` (every read asks every shard); RigModel.solve in `17-rig.js` documents the maths, and queue consumers pause while every database they write to is down; the library, brief, hints, test results, live replay of a test on the canvas, and the reference design with its own results and request flow. Challenges live in `content/design/challenges/*.toml` (`source = "lesson"` marks one built after a lesson; problem and concept lessons end with "Now build it yourself" when a challenge lists them), each with a reference, alternative designs that must pass and broken designs that must fail (`tests/test_challenges.py`, `tests/e2e/check_challenges.cjs`) |
| `24e-challenge-modes.js` | How a challenge is practised: Guided (hints one at a time and a path through the test scenarios that names the next failing test, its fix and the run to watch) and Interview (the challenge's minutes on a clock, a separate canvas, no hints or reference, 3 test runs, a report from the final design). The daily fix (`#/build/daily`): the date picks one of the challenges' broken designs; it counts as fixed when every test passes, with a streak, and shows on My Plan as a task on study days when the plan includes system design. Finished interviews (`lr.build.ivlog`) complete a plan's mock-interview task |
| `41-sql-db.js` … `45-sql-sims.js` | the SQL and Relational Databases track (`#/sql`): the real PostgreSQL engine (PGlite, loaded on demand from `assets/vendor/pglite-0.6.2/`), the track page and curriculum, the SQL Playground, the lesson desk and player, and the simulation builders. Content and its format: `content/sql/README.md`; verification list: `docs/sql/checklist.md` |
| `30-coach.js` | the AI Coach: Ask, Mock interview, Study plan and its settings (SDK in `assets/vendor/`). "Ask the Coach" on an architecture challenge sends the learner's own parts, sizes, wires and the real results of its last test run (`cxDesignText`); challenges are in the catalog as `lr:build/ID` and can go into study plans |
| `30-coach.js` | the AI Coach: Ask, Study plan, settings, and the mock interview room that the Interview page shows (SDK in `assets/vendor/`). "Ask the Coach" on an architecture challenge sends the learner's own parts, sizes, wires and the real results of its last test run (`cxDesignText`); challenges are in the catalog as `lr:build/ID` and can go into study plans |
| `32-interview.js` | the Interview page (`#/interview/<topic>`, topic py, java, dsa or sd): topic tabs, the question bank from `content/interview/*.toml` (checked by `tests/test_interview.py`), self-rating in `lr.iq.rate`, answers and Claude's feedback in `lr.iq.ans`, and the Mock interview switch |

### Design in one paragraph

Lessons are **data, not code**: a lesson file says what program to run, what to explain on which line, and what to ask. One generic **lesson player** turns any lesson file into an animated lesson, by running the code through the **tracer** and handing each snapshot to the **explainer** and the **memory view**. Adding a lesson never means writing JavaScript. Python modules the browser runner lacks (dataclasses, contextlib, heapq, file I/O) are provided by small **shims** written in Python.

## Working on it

```
python build.py            # rebuild index.html after any change
python -m pytest           # check every lesson file
npm install && npx playwright install chromium
npm run test:e2e           # run every lesson in a browser
```

Commit the rebuilt `index.html` with your change; CI fails if it is out of date.

### Adding a lesson

1. Open the topic file in `content/python/`, copy an existing `[[lesson]]` block, and give it a new `id`.
2. Write the `code`, one `pseudo` entry per code line (`"(blank)"` for blank lines), explanations under `[lesson.lines.N]`, a `[lesson.predict]` question, at least one `[[lesson.variants]]`, a `recap`, and a `[lesson.check]`.
3. Run `python build.py`, `python -m pytest` and `npm run test:e2e`.

## AI Coach

The Coach calls Claude from the visitor's browser with the official SDK (`assets/vendor/anthropic-sdk-1.17.0.mjs`,
loaded only when the Coach opens). By default each learner adds their own Anthropic API key in Coach settings; it is
checked with Anthropic before it is saved, stored only in that browser (`lr.ai.key`) and never synced. To let
learners use it without a key, deploy `tools/coach-proxy/` and point `src/config/coach.json` at it (steps in that
folder's README). Interview scorecards (`lr.coach.iv`) sync with the account like other progress.

## Accounts

Learners sign in with Google through Amazon Cognito (authorization code flow with PKCE; the page holds no
secret). Their progress is saved to a DynamoDB table through a small Python API, so it follows them to every
device, and on the first sign-in on a device the browser's existing progress joins the account. The backend is a
CDK app in `infra/cdk/`; setup steps are in `infra/aws/README.md`. The site turns Google accounts on when it
finds `/config/accounts.json`, which the AWS deploy writes from the `learnersroom-accounts` stack. Without that
file (GitHub Pages, a copy opened from disk) the older browser-only accounts are used.

## Practice problems

`content/problems/NN.toml` holds one original problem for every lesson
sub-topic, laid out like a coding-practice site: a problem list, then a page
with **Description**, **Hints** (opened one at a time) and **Solution** tabs
next to the editor. **Run** checks the first two tests (shown as examples),
**Submit** checks them all, and **Step through** runs example 1 in the
debugger, for the student's code or the solution.

Each `[[problem]]` has `id`, `lesson` (the sub-topic it practises), `title`,
`level` (Easy, Medium or Hard), `kind`, `story`, `hints` (a list), `approach`
(the idea behind the solution), `gfg` (search words for similar problems on
GeeksforGeeks), `starter` and `solution`.

- `kind = "function"`: `[[problem.tests]]` have an optional `setup`, a `call`
  expression and the `expect`ed `repr()` of its result.
- `kind = "output"` (topics 00 to 07, before functions are taught): tests have
  an optional `before` that sets the input names, and the exact `output`.

`tests/test_problems.py` checks every solution in CPython, and
`tests/e2e/check_problems.cjs` checks them in the browser runner. A solved
problem is stored as `cs.solved.py.<id>`; drafts as `cs.draft.py.<id>`.

## System Design problems

`content/design/catalog.toml` lists every problem in order. A problem opens
once `content/design/<id>.toml` exists; the rest show as "Soon". All text is
written for Learners Room; other sites are used only for the list of topics.

Each problem file has:

- `[[node]]` boxes (`id`, `label`, `kind`, `x`, `y` on a 1000 x 520 canvas, a `note` shown when the box is clicked, and `tools`: real products that do this job, such as `Redis, Memcached`) and an `edge` list of connected pairs. The diagram builds up as the steps play: a box appears when a step first reaches it.
- `analogy`: an everyday comparison shown before the first scenario.
- `[[sim]]` scenarios with an optional starting `data`, and a `step` list. Each step has `from`, `to` (a hop along an edge, or the same box for work done inside it), `msg` (the label that travels along the arrow), `talk` (what the acting box says, in a speech bubble), `say` (the explanation) and optionally `code`, `data = { box = "what it now holds" }` (shown under the box) `ask = { q, options, answer, why }` (a guess asked before the step runs). Each step's time is estimated from the kinds of box at each end (about 40 ms over the internet, 1 ms between servers, 1 ms for a cache, 5 ms for a database); set `ms` and `took` to give a step its own time, or `wait` for time spent waiting, which is not added to the total.
- `content/design/glossary.toml` holds plain meanings for jargon; a step shows the ones it uses the first time they appear.
- `[walk]`: `req` (functional, non-functional, out of scope, numbers), `entities`, `api`, `hld` (design steps, each can link a `sim`), `deep` (questions with Weak / Good / Strong options) and `say` (an interview time plan, follow-up questions and common mistakes).
- Expert depth (required on every problem): `req.questions` (`q`, `a`: what to ask first), `req.nfr` (`need`, `target`, `drives`: a table that replaces the plain non-functional list), `req.capacity` (`q`, `calc`, `result`: maths the student works out, then opens), entity `field` rows (`name`, `type`, `note`) in place of `fields`, `store` (`pick`, `why`, `code`: where the data lives), API `auth`, `response` and `errors` (`code`, `when`), `tradeoffs` (`choice`, `pick`, `over`, `why`), `say.strong` (`weak`, `strong` phrasing) and `say.levels` (`level`, `expect`).
- `[play]` (required) adds a **Run it yourself** playground: the student sets traffic, adds or removes servers, turns the cache off and kills servers while charts show p95 latency, answered and failed requests, and cost. `flow` lists request paths (`name`, `share` adding up to 1, `path` of box ids, and an optional `cache` box with a `hit` rate), `node` overrides a box's capacity per server (`cap`, requests a second), starting count `n`, `ms` and monthly `cost`, `rps` is the starting traffic, and each `goal` has `text` plus any of `rps` (at least), `p95` and `err` (at most, in ms and %), `cost` (at most, a month), `cache` (on or off), `killed` (a server was killed), `overload` (a box past 100%), `hold` (seconds it must hold, default 3) and `win` (the lesson shown when reached).

`tests/test_design.py` checks every reference, and `tests/e2e/check_design.cjs`
steps through every scenario in the browser.

## Licence and third-party software

Learners Room's own code and content are proprietary: see [LICENSE](LICENSE) (a draft until ownership and wording
are confirmed). Open-source software, fonts and other third-party material keep their own licences.

- `third_party/inventory.toml` lists every third-party piece the site ships, loads from a CDN, or is built and
  tested with: version, source, licence, copyright, whether we changed it, and where its licence text came from.
- `python tools/licenses.py` writes [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) and a CycloneDX SBOM
  (`third_party/sbom.cdx.json`) from it. CI runs `python tools/licenses.py --check`, which fails when the code uses
  something the inventory does not list (a jsDelivr package, a Google Fonts family, a file in `assets/vendor/`, an npm
  or pip dependency, a GitHub Action), when a version differs, or when a licence is not on the allowed list.
- Licence texts live in `assets/licenses/`, so they are deployed with the site. The site's Open-source credits page
  (`#/credits`, linked from the footer) is built from the same inventory.
- To add a dependency: add a `[[dep]]` entry and its licence text, run `python tools/licenses.py`, and commit both.
