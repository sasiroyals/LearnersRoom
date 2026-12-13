"""The safety net (LR2-TEST-001, LR2-ENG-002): every browser suite runs in CI and reports, deploys wait for the
checks, actions are pinned by commit and the browser driver is past its security advisory."""
import json
import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
E2E = ROOT / "tests" / "e2e"
CHECKS = (ROOT / ".github/workflows/checks.yml").read_text()
DEPLOY = (ROOT / ".github/workflows/deploy-aws.yml").read_text()


def listed(*args):
    out = subprocess.run(["node", str(E2E / "run_all.cjs"), "--list", *args], capture_output=True, text=True, check=True).stdout
    return [line.split()[0] for line in out.splitlines() if line.strip()]


def test_npm_runs_every_suite_through_the_runner():
    script = json.loads((ROOT / "package.json").read_text())["scripts"]["test:e2e"]
    assert script == "node tests/e2e/run_all.cjs", "a chain of && stops at the first failure and forgets new suites"


def test_runner_finds_every_suite_including_sql_problems():
    files = sorted(p.name for p in E2E.glob("check_*.cjs"))
    assert "check_sql_problems.cjs" in files
    assert listed() == files


def test_ci_shards_cover_every_suite_exactly_once():
    m = re.search(r"shard: \[([\d, ]+)\]", CHECKS)
    assert m, "the browser job runs as a matrix of shards"
    n = len(m.group(1).split(","))
    assert f"run_all.cjs --csp --shard ${{{{ matrix.shard }}}}/{n}" in CHECKS   # every suite under the report-only policy (B4)
    assert "fail-fast: false" in CHECKS
    seen = [f for i in range(1, n + 1) for f in listed("--shard", f"{i}/{n}")]
    assert sorted(seen) == sorted(p.name for p in E2E.glob("check_*.cjs"))


def test_expected_failures_name_real_suites_and_findings():
    exp = json.loads((E2E / "expected-failures.json").read_text())
    for suite, e in exp.items():
        assert (E2E / suite).exists(), suite
        assert set(e) == {"finding", "cases"}, suite
        assert re.fullmatch(r"LR2?-[A-Z0-9]+-\d{3}( \+ LR2?-[A-Z0-9]+-\d{3})*", e["finding"]), e["finding"]
        # failures are tracked case by case (lib/cases.cjs), never as a whole suite
        assert e["cases"] and e["cases"] == sorted(set(e["cases"])), suite
        assert "report(" in (E2E / suite).read_text(), f"{suite} must print its failing cases"


def test_run_all_judges_expected_failures_by_case():
    js = r'''
      const { judge } = require('./tests/e2e/run_all.cjs');
      const E = { finding: 'X', cases: ['a', 'b'] };
      const out = (fail, n = 5) => fail.map(k => 'CASE-FAIL ' + k).join('\n') + (n == null ? '' : '\nCASES-CHECKED ' + n);
      console.log(JSON.stringify([
        judge({ code: 1, out: out(['a', 'b']) }, E),
        judge({ code: 1, out: out(['a', 'b', 'c']) }, E),
        judge({ code: 1, out: out(['a']) }, E),
        judge({ code: 1, out: 'TypeError: boom' }, E),
        judge({ code: 0, out: out([]) }, E),
      ]));'''
    got = json.loads(subprocess.run(["node", "-e", js], cwd=ROOT, capture_output=True, text=True, check=True).stdout)
    assert got == ["expected failure", "FAILED", "CASES NOW PASS", "FAILED", "UNEXPECTED PASS"]


def test_deploy_waits_for_checks_on_main():
    assert "push:" not in DEPLOY.split("jobs:")[0], "deploy must not start on push before the checks finish"
    assert "workflow_run:" in DEPLOY and "workflows: [checks]" in DEPLOY
    assert "github.event.workflow_run.conclusion == 'success'" in DEPLOY
    assert "github.event.workflow_run.head_sha" in DEPLOY, "deploy the commit that was checked"


def test_actions_are_pinned_by_commit():
    for wf in (ROOT / ".github/workflows").glob("*.yml"):
        for use in re.findall(r"uses:\s*(\S+)", wf.read_text()):
            assert re.search(r"@[0-9a-f]{40}$", use), f"{wf.name}: {use} is pinned by tag"


def test_playwright_is_past_the_advisory():
    v = json.loads((ROOT / "package.json").read_text())["devDependencies"]["playwright"]
    assert tuple(map(int, v.split("."))) >= (1, 55, 1)


def test_browser_job_has_the_runner_files_that_suites_tamper_with():
    """check_sri.cjs serves changed copies of Skulpt and pyodide.js, so it needs the real files on disk. In CI they come
    from npm (the packages assets/vendor copies)."""
    job = CHECKS[CHECKS.index("\n  browser:"):CHECKS.index("\n  ml-oracles:")]
    assert "npm pack skulpt@1.2.0 pyodide@0.29.5" in job
    for name in ("SKULPT_DIR", "PYODIDE_DIR"):
        assert re.search(rf"echo \"{name}=[^\"]+\" >> \$GITHUB_ENV", job), f"{name} is not set for the browser suites"
    assert job.index("GITHUB_ENV") < job.index("run_all.cjs --csp --shard")


def test_lighthouse_budgets_are_the_briefs_and_misses_are_tracked_exactly():
    """Phase 2 B9: tools/lighthouse_budget.cjs checks the brief's budgets; a miss must be listed, a fixed miss unlisted."""
    js = r'''
      const L = require('./tools/lighthouse_budget.cjs');
      const m = (score, lcp, tbt, cls, bytes) => ({ median: { score, lcp, tbt, cls, bytes } });
      const ok = { mobile: { home: m(90, 2000, 100, 0, 200 * 1024), lesson: m(80, 2000, 100, 0, 500 * 1024), i150: m(80, 2000, 100, 0, 500 * 1024) },
                   desktop: { home: m(95, 900, 10, 0, 200 * 1024), lesson: m(95, 900, 10, 0, 500 * 1024), i150: m(95, 900, 10, 0, 500 * 1024) } };
      const bad = JSON.parse(JSON.stringify(ok)); bad.mobile.home.median.score = 79; bad.mobile.lesson.median.lcp = 2600; bad.desktop.home.median.bytes = 351 * 1024;
      const keys = l => l.filter(c => !c.pass).map(c => c.key);
      console.log(JSON.stringify({ all: L.cases(ok).length, passOk: keys(L.cases(ok)), bad: keys(L.cases(bad)),
        judgeNew: L.judge(L.cases(bad), { misses: {} }), judgeKnown: L.judge(L.cases(bad), { misses: { 'mobile | home | score': 'x', 'mobile | lesson | lcp': 'x', 'desktop | home | bytes': 'x' } }),
        judgeFixed: L.judge(L.cases(ok), { misses: { 'desktop | home | bytes': 'x' } }), median: [L.median([3, 1, 2]), L.median([4, 1, 2, 3])],
        reportOnly: [...L.REPORT_ONLY] }));'''
    got = json.loads(subprocess.run(["node", "-e", js], cwd=ROOT, capture_output=True, text=True, check=True).stdout)
    assert got["all"] == 6 + 3 * 2 * 3 + 2   # score on 3 pages per preset, LCP/TBT/CLS on 3 pages x 2 presets, Home bytes on 2
    assert got["passOk"] == []
    assert sorted(got["bad"]) == ["desktop | home | bytes", "mobile | home | score", "mobile | lesson | lcp"]
    # owner 2026-12-11: phone budgets are measured and reported but never fail the job; desktop misses still do
    assert got["reportOnly"] == ["mobile"]
    assert got["judgeNew"]["unexpected"] == ["desktop | home | bytes"] and got["judgeKnown"]["unexpected"] == [] and got["judgeKnown"]["fixed"] == []
    assert got["judgeFixed"]["fixed"] == ["desktop | home | bytes"]
    assert got["median"] == [2, 2.5]
    src = (ROOT / "tools" / "lighthouse_budget.cjs").read_text()
    for budget in ("['score', 'mobile', ['home'], 80]", "['score', 'mobile', TRACKS, 70]", "['score', 'desktop', ['home', 'lesson', 'i150'], 90]",
                   "['lcp', 'both', 'all', 2500]", "['tbt', 'both', 'all', 200]", "['cls', 'both', 'all', 0.1]", "['bytes', 'both', ['home'], 350 * KB]"):
        assert budget in src, budget
    known = json.loads((ROOT / "tools" / "lighthouse-known-misses.json").read_text())
    assert set(known) == {"note", "misses"}
    for key, why in known["misses"].items():
        assert re.fullmatch(r"desktop \| (home|lesson|i150|java|practice|dsa|sd|sql|nosql|ml|llm|build|aisd|mock|tony) \| (score|lcp|tbt|cls|bytes)", key), key
        assert re.search(r"LR2?-[A-Z0-9]+-\d{3}", why), why
    # Phase 2B: every track has a page, and every track page has the mobile score budget (>= 70)
    pages = json.loads(subprocess.run(["node", "-e", "console.log(JSON.stringify(Object.keys(require('./tools/lighthouse_budget.cjs').PAGES)))"], cwd=ROOT, capture_output=True, text=True, check=True).stdout)
    assert set(pages) == {"home", "lesson", "i150", "java", "practice", "dsa", "sd", "sql", "nosql", "ml", "llm", "build", "aisd", "mock", "tony"}
    assert "const TRACKS = Object.keys(PAGES).filter(k => k !== 'home');" in src
    assert "lighthouse_budget.cjs" in CHECKS and "lighthouse" in json.loads((ROOT / "package.json").read_text())["devDependencies"]


def test_every_ci_job_has_a_time_limit_and_failed_suites_leave_evidence():
    """Phase 2B (12): no job can run for GitHub's 6-hour default, and failed browser suites upload their traces."""
    import yaml
    wf = yaml.safe_load((ROOT / '.github' / 'workflows' / 'checks.yml').read_text())
    for name, job in wf['jobs'].items():
        assert 0 < job.get('timeout-minutes', 0) <= 90, f'job {name} has no time limit of at most 90 minutes'
    steps = wf['jobs']['browser']['steps']
    up = [s for s in steps if str(s.get('uses', '')).startswith('actions/upload-artifact@')]
    assert up and up[0].get('if') == 'failure()' and 'lr-diag' in up[0]['with']['path']
    run = next(s for s in steps if 'run_all.cjs' in str(s.get('run', '')))
    assert 'LR_DIAG_ROOT' in run.get('env', {}) and '--no-diag' not in run['run']
    runner = (ROOT / 'tests' / 'e2e' / 'run_all.cjs').read_text()
    assert "detached: true" in runner and "process.kill(-child.pid" in runner, 'a timed-out suite must take its browsers with it'
    assert 'flaky' in runner and 'the first result stands' in runner, 'the evidence run must never turn a failure into a pass'


def _jobs(text):
    """{job name: its text} for one workflow file (jobs are the two-space keys under `jobs:`)."""
    body = text.split("\njobs:\n", 1)[1]
    parts = re.split(r"(?m)^  ([a-z][\w-]*):\n", body)
    return dict(zip(parts[1::2], parts[2::2]))


def test_every_job_that_builds_or_bundles_installs_esbuild_first():
    """build.py and tests/lib/esm.cjs bundle with esbuild since Phase 2B; a job without `npm ci` fails with
    ERR_MODULE_NOT_FOUND (the ml-oracles job and both deploys did, the first time Phase 2B reached main)."""
    for wf in sorted((ROOT / ".github/workflows").glob("*.yml")):
        for name, job in _jobs(wf.read_text()).items():
            uses = [m.start() for m in re.finditer(r"python3? build\.py|tests/ml/sims\.test\.cjs|tests/ml/play\.test\.cjs|tests/nosql/\w+\.test\.cjs", job)]
            if uses:
                ci = job.find("npm ci")
                assert 0 <= ci < min(uses), f"{wf.name} job {name}: run `npm ci` before build.py or the bundled tests"


def test_ml_simulation_tests_have_the_generated_lesson_data():
    job = _jobs(CHECKS)["ml-oracles"]
    assert job.index("run: python build.py") < job.index("tests/ml/sims.test.cjs"), "src/js/gen is not committed: build it first"


def test_ci_minutes_are_spent_once_per_pull_request_and_main_always_runs_everything():
    import yaml
    wf = yaml.safe_load((ROOT / ".github/workflows/checks.yml").read_text())
    assert wf["concurrency"]["cancel-in-progress"] == "${{ github.event_name == 'pull_request' }}"
    for job in ("browser", "lighthouse", "ml-oracles", "nosql-oracles"):
        assert wf["jobs"][job]["if"].startswith("github.event_name == 'push' ||"), job
    assert "if" not in wf["jobs"]["lessons"] and "if" not in wf["jobs"]["backend"]
