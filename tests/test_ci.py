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
    assert f"run_all.cjs --shard ${{{{ matrix.shard }}}}/{n}" in CHECKS
    assert "fail-fast: false" in CHECKS
    seen = [f for i in range(1, n + 1) for f in listed("--shard", f"{i}/{n}")]
    assert sorted(seen) == sorted(p.name for p in E2E.glob("check_*.cjs"))


def test_expected_failures_name_real_suites_and_findings():
    exp = json.loads((E2E / "expected-failures.json").read_text())
    for suite, finding in exp.items():
        assert (E2E / suite).exists(), suite
        assert re.fullmatch(r"LR2?-[A-Z0-9]+-\d{3}( \+ LR2?-[A-Z0-9]+-\d{3})*", finding), finding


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
    from npm (the same packages jsDelivr serves); without them the suite stops before testing anything."""
    job = CHECKS[CHECKS.index("\n  browser:"):CHECKS.index("\n  ml-oracles:")]
    assert "npm pack skulpt@1.2.0 pyodide@0.29.5" in job
    for name in ("SKULPT_DIR", "PYODIDE_DIR"):
        assert re.search(rf"echo \"{name}=[^\"]+\" >> \$GITHUB_ENV", job), f"{name} is not set for the browser suites"
    assert job.index("GITHUB_ENV") < job.index("run_all.cjs --shard")
