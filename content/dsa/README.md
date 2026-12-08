# DSA content

The DSA section (`#/dsa`) has three tabs: **All Algorithms** (the curriculum and
its lessons), **Important 150** (150 interview problems, judged in the browser, each with a live simulation)
and **Algorithm Playground** (any simulation on your own input, and the
Algorithm Race).

Lessons are data. A lesson file never contains JavaScript: it names the
simulations it uses and supplies the words around them. `build.py` turns these
files into `DSA_CURRICULUM` and `DSA_LESSONS` inside `index.html`.

## Files

```
content/dsa/
  curriculum.toml        the 14 modules, their order, prerequisites and topics
  lessons/NN-module.toml the lessons of one module
src/js/
  21-algo.js             simulation engine and the original 12 simulations (Python)
  26-dsa-code.js         Java, pseudocode, input generators and counters for those 12
  26a-dsa-sims.js        the newer simulations (all three languages in one place)
  26b-dsa-bigo.js        the Big-O lab (isometric blocks, growth curves, tables)
  27-dsa.js              the DSA page: curriculum, lesson workspace, shared player
  28-dsa-play.js         Algorithm Playground and Algorithm Race
tests/test_dsa.py        every lesson has every part; curriculum links are valid
tests/e2e/check_dsa.cjs  every simulation's Python and Java print what it shows
tests/e2e/check_algos.cjs  same programs in Skulpt (the in-browser "Run it")
```

## curriculum.toml

```toml
[[module]]
id = "searching"        # used by lessons/…toml `module =`
n = 4                   # display number
title = "Searching"
blurb = "One sentence."
needs = ["arrays"]      # module ids that come first

[[module.topic]]
name = "Binary search"
lesson = "binary-search"   # a lesson id, or "" for "coming later"
```

Several topics may point at one lesson (for example "Lower bound" and "Upper
bound" both open the `bounds` lesson). Every lesson must appear at least once.

## A lesson

A lesson page has three columns (see `docs/dsa-visual-lessons/README.md`): the guide on the left (What is it? / Why
do we need it? / A real-world example / How it works / Right now, a card that follows the current step in plain words,
then **Story → Cost → Test yourself → Takeaways**), the live simulation in the
centre, and the code with variables, counters and complexity on the right (collapsible). The simulation never stops
by itself; questions are optional. A lesson counts as watched when its simulation reaches the last step.

```toml
[[lesson]]
id = "binary-search"
title = "Binary search"
analogy = "guessing a number between 1 and 100 …"  # shown as "A real-world example"
what = "One sentence a beginner understands, no jargon."   # "What is it?"
need = "The problem it solves, with a number if you can."   # "Why do we need it?"
how = ["Short step.", "Short step.", "…"]                   # "How it works", 3 to 5 steps
level = "Beginner"            # Beginner | Intermediate | Advanced
needs = ["linear-search"]     # lesson ids; [] for none
sims = ["binary-search"]      # simulation ids (or a lab id such as "bigo-lab");
                              # several sims show a "Version" switch
naive = "linear-search"       # optional: the slower approach to compare against
goals = ["…", "…"]
problem = "A concrete situation."
natural = "What most people would try first."
limit = "Where that breaks, with numbers."
idea = "The better idea in plain words."

[lesson.why]                  # shown under "Right now" when a step lands on that tag
lt = "Why this line is right."
[lesson.pitfall]              # the common mistake on that line, shown with the step
right = "lo = mid can loop for ever."

[[lesson.predict]]            # an optional question in "Test yourself": the learner opens it, the simulation
                              # jumps to a step with this tag, and the answer is what the next step really does
at = "lt"                     # the tag of the step that triggers it
opts = [{label = "Keep the right half", tags = ["right"]},
        {label = "Keep the left half", tags = ["left"]}]
q = "Which half is kept?"
why = "Shown after answering."

[[lesson.predict]]            # or: predict a variable's next value
at = "loop"
only = ["mid"]                # optional: only when the next step has one of these tags
var = "mid"
q = "What will mid be?"
why = "mid = (lo + hi) // 2."

[lesson.cost]
derive = ["Step-by-step derivation, one line each."]
space = "O(1)"

[[lesson.quiz]]               # at least two
q = "Question?"
opts = ["A", "B", "C", "D"]
a = 0                         # index of the right option
why = "Why."

[lesson.cheat]
use = "When to use it."
spot = "How to recognise it in a problem."
time = "O(log n)"
space = "O(1)"
mistakes = ["…"]
related = ["Problem names"]
```

**Tags** are the `#@name` marks at the end of lines in a simulation's Python
source (`//@name` in Java, `#@name` in pseudocode). The same tags must appear in
all three languages; `check_dsa.cjs` fails if a lesson names a tag its
simulation does not have.

## Counting is real

The counters under every simulation (comparisons, swaps, hash lookups, calls,
…) are incremented by the simulation as it runs, never computed from a formula.
Each simulation also has a `count(input)` function that counts the same events
without recording steps; the tests check both agree on every input. The Big-O
lab and the Algorithm Race use `count()` so they can run on 100,000 values.
Formulas (n², n log n) appear only in the Big-O lab's formula table, clearly
labelled, and timings are labelled as including the counting itself.

## Adding a simulation

Add an `ALGOS.push({...})` block to `26a-dsa-sims.js` following the existing
ones: `src` (Python with tags), `java`, `pseudo`, `inputs`, `trace(I, T)` that
calls `T.s(tag, note, vars, view)` per step and `T.op(kind)` per counted event,
`view(v)`, `count(I)` and `gen(n, kind)`. Then run `node tests/e2e/check_dsa.cjs`,
which compiles and runs the Python and Java on random inputs and compares their
output with what the simulation shows.

## Important 150 (`i150/`)

One file per idea (`01-arrays.toml` … `20-math.toml`), each a list of `[[problem]]` tables ordered Easy, then
Medium, then Hard. The page shows the ideas in file order, and that order is ours, not any other site's. The
counts per idea are fixed in `tools/i150.py` (`TOPICS`) and add up to 150. Every problem has:

- `id`, `title` (the familiar name the problem is known by in interviews, like "Two Sum"), `level` (Easy, Medium or Hard), `pattern`, `story` (the statement), `why` (explains example 1),
  `rules`, `hints` (exactly three), `natural` (the first approach most people try), `idea`, `steps`, `time`,
  `space`, `mistakes`, and reference solutions `py` and `java`.
- `leetcode`: the slug of the public LeetCode problem that asks the same question (the page links to it as
  "also on LeetCode", hidden in an interview test). The 150 slugs are all different. The page says the site is
  not affiliated with LeetCode.
- `tags`: other ideas the problem uses, shown under the title (a topic id from `TOPICS` or one of `TAG_EXTRA`).
- `learn`: DSA lesson ids to study first, shown as "Learn first" links; each must be a real lesson.
- `former` (optional): the title we used before, so search still finds it.
- `free = true` on exactly the four Easy problems of the free tier (`FREE` in `tools/i150.py`). The lock for the
  other 146 is not built yet; it needs a server-side check.
- Either `sig` (a Java signature such as `int bestTrade(int[] prices)`; the Python name is its snake_case form)
  or, for a design problem, `kind = "design"`, `cls` and `methods`.
- `tests`: at least five lines like `'[args as JSON] -> expected JSON'`. Write a test without ` -> …` and
  `python tools/i150.py fill` adds the answer from the Python reference solution. It stops if a written answer
  disagrees with the solution.
- Optional: `cmp` (`sorted`, `nested`, `outer`, `float`, or `pick`, where an expected value written
  `{"any": [3, 7]}` accepts any one of those values; exact is the default), `lesson` (a lesson id) and `sim`
  (a simulation id) for the "I'm stuck" ladder.
- Optional: `size`, what n means for the complexity panel when the longest list is not it, written in the
  parameter names, like `size = "amount * len(coins)"`.

**Four modes.** Every problem opens in Problem (statement, examples, rules, tags, what to learn first; no
solution), with Solve (editor, own input, Run, Submit, hints one at a time, debugging help on a failure),
Visualize my code (a real trace of the student's own code, never ours) and Understand the solution (one large
simulation of our solution; the brute force stays in a closed section and the side-by-side comparison only opens
when the student asks). The route is `#/dsa/150/<id>[/solve|/visualize|/optimal]`.

**Watch it run.** Every problem page has a live simulation drawn from a real run, not an animation made by hand:
`harness.trace` runs one test under `sys.settrace` and records each line of the code, the call stack and the
variables (lists, dicts, sets, linked lists and trees by node, objects by field), and `harness.measure` counts the
lines run on every test for "How the work grows". `src/js/29a-i150-watch.js` draws the steps. Nothing has to be
written per problem: a new problem gets its simulation from its solution and tests.

**Brute force and comparison.** A closed section in Understand the solution, and "Compare with ours" after the
student's code passes. It runs the brute force (or the student's code) and the reference solution side by side on
the same input, both traced like "Watch it run", then
counts the lines of both on every test. Every problem has a `[problem.help]` table:

- `brute`: the brute-force Python solution, same function name and signature as `py`. It must be real code that
  gives the right answer; it should do the obvious, slower thing that `natural` describes, with its loops written
  out (a loop hidden inside a built-in is not counted as lines run).
- `brute_time`: its cost, like `"O(n²)"`. `limit`: why it does not scale, with numbers from the problem's rules.
- `time_why`, `space_why`: the steps that derive the solution's `time` and `space`, one short sentence each.
- `slow` (optional): tests, counted from 0, that the brute force is too slow to finish. The tracer stops it after
  400,000 lines and the page shows it stopped; `limit` must say so. `tools/i150.py help` checks that it really
  does not finish them, and passes every other test.

`ListNode` and `TreeNode` values are JSON lists (trees in level order, with `null` for gaps). A `void` function
changes its first argument, which is then compared. The less common node kinds:

- A list with a loop: `{"nodes": [3, 1, 4], "tail_to": 1}` (the last node points back at node 1; −1 for no loop).
- `RandomNode` (`val`, `next`, `random`): `[[value, index random points to or null], ...]`.
- `NextNode` (`val`, `left`, `right`, `next`): built from a level-order list; the answer is each level read by
  following `next` from its leftmost node.
- `GraphNode` (`val`, `neighbors`): adjacency lists, entry i holding the neighbours of node i + 1; the function gets
  node 1. Answers sort each node's neighbours, so their order does not matter.
- `QuadNode` (`val`, `is_leaf`, four children): the answer writes a leaf as 0 or 1 and an inner node as
  `[top left, top right, bottom left, bottom right]`.

A function that returns a `RandomNode` or `GraphNode` copy fails if the copy reuses a node of the input. The Java
classes are in `tests/java/judge/`, and the starters name each class's fields.

**Retired problems.** When a problem leaves the set, add its id to `I150_RETIRED` in `src/js/29-i150.js` with the
problem that replaced it, and never reuse the id.

**Originality.** Write examples, tests and wording of our own. Do not copy an example input, a statement or a
storyline from LeetCode or any other site, even for a classic problem; a tiny edge case such as `[]` or `n = 1` is fine.
`docs/i150-originality/` records how every problem was checked.

**Hidden tests.** `python tools/i150_hidden.py generate --out <path outside the repo>` makes fresh tests for a
server-side judge and `python tools/i150_hidden.py verify <file>` checks them with the Python reference, the Java
reference and the brute force. Never commit that file or build it into the site: the repository and the site are public.

`python tools/i150.py check` runs every Python and Java reference solution on every test, and `python tools/i150.py help`
checks every walkthrough's brute force. `tests/test_i150.py`
runs the same checks, plus starters that compile and wrong answers that must fail. `tests/e2e/check_i150.cjs` runs
all 150 Python solutions through the in-browser judge (Pyodide; set `PYODIDE_DIR` to an unpacked
`npm pack pyodide@0.29.5` when the CDN is blocked). Why Java is not judged in the browser yet, and the options to
change that, are in `docs/java-judging.md`.
