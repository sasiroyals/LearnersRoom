# DSA as live visual stories

The plan, audit and coverage record for rebuilding the DSA section so that a beginner understands an algorithm by
watching it. Work is split into reviewable pull requests (see "Delivery" at the end). Design work follows the
[unslop](https://github.com/heydamir/unslop) skill by Damir Sokolovsky (CC BY 4.0) in polish mode: the site's
background, colours, type and theme stay; the richness goes into one place per screen, the simulation.

## 1. What the reference app does well

Studied: byte-sized-algorithms.vercel.app (Algo Lab), lessons Dynamic arrays, Collision handling, Reversing a list
and Recursion, in its dark theme. Nothing from it is copied (no code, art, copy or branding). These are the
interaction patterns worth learning from:

| Pattern | What it does | Why it teaches |
| --- | --- | --- |
| One big scene | The illustration takes the whole left two thirds; the text column is narrow | The eye lands on the data, not on chrome |
| Physical memory | Arrays are a slab with numbered sockets, values are blocks that sit in them, an empty socket looks empty | "Size" and "capacity" become things you can count |
| Named steps | A step bar under the scene names every step ("No room", "Make a bigger one", "Move everything across") | The learner always knows where they are in the story |
| One idea per step | Each step has a kind badge (Concept, Fix one, Rewrite, Base case) and two short paragraphs | Nothing to skim past |
| Live side numbers | Small meters next to the scene (keys stored, places looked at, who is waiting) | Cost is seen while it happens, not read afterwards |
| Pseudocode in sync | The lines that belong to the step are highlighted | Code is attached to a picture the learner already understands |
| Pointer arrows drawn in the scene | A linked list's next arrows, a head flag, dashed arrows for the one being rewritten | References are visible objects |
| The call stack as a pile | Frames stacked on a tray, each with what it is waiting for | Recursion becomes "who is waiting for whom" |

Where we go further than the reference:

- **Real execution.** Every step comes from running the algorithm on the learner's own input; the same programs
  are run in real Python and Java by the tests. The reference walks a fixed story.
- **Three languages.** Python, Java and pseudocode, with the running line marked in each.
- **Counted cost.** Counters are incremented by the run itself, and the cost chapter grows n to 10,000 by
  running the algorithm again, never by a formula.
- **Your input, random input, backwards.** Any step can be reached by scrubbing, and stepping back is exact.

## 2. Audit of our DSA section (before)

Seen at 1440 × 900 in light and dark mode, lesson "Binary search".

1. The simulation stops itself. A "Predict" box appears inside the stage, playback halts, and the controls are
   held until the question is answered. The "Next: predict what happens" button announces it. This is the main
   complaint and it is in the engine (`P.due` / `P.showAsk` in `27-dsa.js`).
2. Small data in a big empty box. Cells are 48 px on a 360 px tall canvas inside a 600 px wide stage, so most of
   the screen is graph paper.
3. Too many competing parts. Stage toolbar, caption, "why" text, events, prediction box, controls, a second
   "Next" button and a 380 px code column fight for attention; the guide column has five tabs and a growth table.
4. The explanation of the current step lives only under the stage; the guide column on the left does not follow
   the simulation at all.
5. Code cannot be hidden, and there is no distraction-free mode, so a beginner meets Python before the picture.
6. Steps are timed the same (900 ms) whether the caption is three words or three lines.
7. A lesson only counts as complete when the quiz is finished, which makes the quiz a gate on progress.
8. The Algorithm Race refuses to run until you predict the winner.
9. "Related problems" are plain text, even where an Important 150 problem practises the lesson.

## 3. Direction (unslop, polish mode)

- **Product.** Learners Room teaches students to program by watching code run.
- **Character.** Patient, exact, a little warm.
- **World.** A student's graph-paper notebook on a desk: ink, sticky notes, a highlighter.
- **Moment.** The simulation stage. It gets the size, the colour and the motion; everything around it is quiet.
- **Signature.** The ink wire: a curved reference arrow, already used on the home page, now used for every
  pointer and reference in the DSA scenes.

## 4. The new lesson desk

- **Left, "Understand".** Concept name and a one-line analogy; a "This step" card that follows the simulation
  (what happened, why, the usual mistake); then the story in the order of the teaching method: the problem, why
  it matters, the natural approach (watchable), where it breaks (counted), the better idea, and what to watch
  for. Below that: Cost, **Test your understanding** (optional predictions and the quiz) and Key takeaways
  (cheat sheet plus the Important 150 problems that practise the lesson).
- **Centre, the simulation.** As large as the screen allows, data drawn at a size you can read from a metre
  away, a caption in plain words, and a timeline whose marks show what kind of thing happens at each step.
- **Right, "Code and execution".** Python, Java, pseudocode, the running line, variables, counters and time and
  space. It collapses, and the choice is remembered.
- **Focus mode** hides both side panels; **full screen** puts the stage on the whole screen.

Playback never stops by itself. Predictions are asked only when the learner opens one from "Test your
understanding": it jumps the simulation to the moment before the answer, and "See it happen" plays that step.

## 5. Delivery

1. Workspace, uninterrupted engine, quiz gates removed (this document's first PR).
2. Visual components per data structure: memory slab for arrays and dynamic arrays, hash buckets with the hash
   calculation, linked nodes with ink-wire references, the call stack and recursion tree, trees and heaps,
   graphs, DP tables, bit rows; new lessons for topics still marked "later".
3. "Help me understand" for all 150 problems: brute force and optimised runs side by side, complexity
   derivations, common mistakes, custom input. With a coverage report generated from the content.

The coverage report lives in `docs/dsa-visual-lessons/coverage.md` and is regenerated by `tools/dsa_coverage.py`.
