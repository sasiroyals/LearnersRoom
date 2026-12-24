# Java runner (Important 150)

Compiles a learner's Java answer, runs it on the problem's tests, and records one test line by line for
"Visualize my code". Python answers never come here: they run in the browser.

* `runner.py`: the Lambda handler (`POST /v1/java/judge`, `POST /v1/java/trace`) and a local server
  (`python infra/java-runner/runner.py serve 8787`). Answers are compared with `src/judge/harness.py`, the same code
  that checks Python answers.
* `JudgeTrace.java`: the recorder. It starts `tests/java/judge/Runner.java` on one test under the Java debugger (JDI)
  and writes the steps in the same JSON shape as Python's `harness.trace`, so the page draws both the same way.
* `Dockerfile`: the Lambda image (Amazon Corretto 21 JDK on the Lambda Python base image).
* `check_all.py`: every reference solution judged and recorded through the runner (all 150 pass).

## Limits

| | |
|---|---|
| code | 20,000 characters |
| one test | 4 s; the first test past it ends the run (`limit` in the answer, as in the browser) |
| all tests | 12 s |
| memory | 256 MB heap per program |
| recording | 1,200 steps drawn, stopped after 100,000 lines or 8 s (Python's line limit is 400,000; Java steps cost more) |

## Untrusted code

Each program runs with an empty environment (no AWS keys), in its own process group, killed at its deadline and when
the request ends; in Lambda every leftover process is killed after each request (`LR_SWEEP=1`). The function has no
network route out (isolated subnets, no NAT, a security group with no rules) and a role that can only write logs.
Only signed-in learners reach it (the Cognito JWT authorizer of the accounts API), and at most `javaConcurrency`
(default 3) run at once. Each learner gets 150 runs a day and 10 a minute (`infra/cdk/lambda/javagate`).

## Switching it on

`bash infra/aws/golive.sh java production on` (`infra/aws/README.md`, "Going live"; the cost is there too). It is off until then.
