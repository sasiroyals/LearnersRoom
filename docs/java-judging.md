# Judging Java answers in Important 150

_Last checked: 3 December 2026. Prices and terms change, so check the linked pages before deciding._

## What the site does today

- **Python is judged for real.** Pyodide (CPython compiled to WebAssembly, version 0.29.5) runs in a Web Worker on
  the learner's device. The worker uses the same harness (`src/judge/harness.py`) that `tools/i150.py` and
  `tests/test_i150.py` use to check the reference solutions. Each test may run for at most 5 seconds; after that the
  worker is stopped and the result says so. The first run downloads about 12 MB from jsDelivr, and the browser
  caches it.
- **Java is not judged in the browser.** The Java tab keeps the learner's code, gives a starter that compiles
  (`tests/test_i150.py::test_java_starters_compile`), and shows the reference solution. Every Java reference solution
  is compiled and run against every test by `python tools/i150.py check`, in CI.
- **The tests are not hidden.** They ship with the page, so a determined learner can read them. The tests check
  answers, not speed: a slow but correct answer passes.

## Options for judging Java

| Option | How it works | Cost | Keeps the site static? | Notes |
| --- | --- | --- | --- | --- |
| **CheerpJ 5** (recommended to try first) | A Java runtime in WebAssembly. Since 5.0, `javac` runs in the browser too. | Community licence £0 for personal, educational and hobby use. The "Application Community" licence is £0 with a "Built with CheerpJ" credit. Small Business is £100 per developer per month. | Yes | Large first download (a full JDK). The licence must be confirmed for this site's use. Java 8 to 21, with 25 in preview. |
| **Judge0 CE, self-hosted** | An open-source judge in Docker on a small server. The site sends code to it. | A small VPS, typically a few dollars to about $15 a month, plus upkeep | No: it needs a server, abuse limits and HTTPS | Handles hidden tests and time limits on the server side. |
| **Judge0, hosted** | The same judge as a paid service. | Pro €27/month (2,000 submissions/day), Ultra €54 (5,000/day), Mega €107 (10,000/day), plus €0.001 per extra submission | No: the API key must stay secret, so a small proxy is needed | The least work to run. |
| **Piston public API** | — | — | — | Closed to the public since 15 February 2026. Keys go only to some non-commercial projects, and individual projects are refused. Self-hosting is possible (MIT licence), like Judge0 CE. |

### Recommendation

1. Prototype CheerpJ 5 in a branch: compile `Solution.java` together with `tests/java/judge/*.java`, then run
   `judge.Runner` on the same JSON cases that CI uses. If the download size and start-up time are acceptable on a
   phone, Java gets the same browser-only judging as Python, with no server.
2. If CheerpJ is too heavy, or its licence does not fit, self-host Judge0 CE behind a small proxy. That is also the
   route to truly hidden tests.

### Sources

- Judge0 plans: <https://judge0.com/>
- Piston status and licence: <https://github.com/engineer-man/piston>
- CheerpJ licensing: <https://cheerpj.com/licensing/>
- CheerpJ 5.0, with `javac` in the browser: <https://labs.leaningtech.com/blog/cheerpj-5.0>
