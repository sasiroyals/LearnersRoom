# DSA content

The DSA section (`#/dsa`) has three tabs: **All Algorithms** (the curriculum and
its lessons), **Important 150** (practice problems, coming in a later update)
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

Each lesson walks the same journey, one chapter each:
**Problem → Idea → Watch → Cost → Check → Summary**.

```toml
[[lesson]]
id = "binary-search"
title = "Binary search"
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

[lesson.why]                  # shown under the stage when a step lands on that tag
lt = "Why this line is right."
[lesson.pitfall]              # the common mistake on that line
right = "lo = mid can loop for ever."

[[lesson.predict]]            # pause and ask before a step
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
