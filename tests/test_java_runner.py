"""The Java runner (infra/java-runner): real javac and JVM. All 150 problems: python infra/java-runner/check_all.py."""
import shutil
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(ROOT / "infra" / "java-runner"), str(ROOT / "tools")]
import i150  # noqa: E402
import runner  # noqa: E402

pytestmark = pytest.mark.skipif(not shutil.which("javac"), reason="needs a JDK")
P = {p["id"]: p for p in i150.load_all()}


def case(pid):
    p = P[pid]
    code = p["java"] if p.get("kind") == "design" else "class Solution {\n" + p["java"] + "\n}\n"
    tests = [dict(zip(("args", "expect"), runner.harness.split_test(t))) for t in p["tests"]]
    return code, i150.spec(p), tests


@pytest.mark.parametrize("pid", ["pair-for-target", "flip-the-chain", "tree-height", "recent-cache"])
def test_reference_solutions_pass_and_record(pid):
    code, spec, tests = case(pid)
    r = runner.judge(code, spec, tests)
    assert [x["ok"] for x in r["results"]] == [True] * len(tests)
    R = runner.trace(code, spec, tests[0]["args"], tests[0]["expect"])
    assert R["ok"] and R["steps"] and not R.get("err")
    assert {s["e"] for s in R["steps"]} >= {"call", "line"}
    assert R["counts"]["lines"] == sum(R["perLine"].values())


def test_line_numbers_are_the_learners_own():
    code, spec, tests = case("pair-for-target")
    bad = code.replace("class Solution {\n", "class Solution {\n    int broken = ;\n", 1)
    r = runner.judge(bad, spec, tests)
    assert r["load"].startswith("Compile error") and r["line"] == 2
    boom = "import java.util.*;\nclass Solution {\n    public int[] pairForTarget(int[] prices, int target) {\n        int[] a = null;\n        return new int[]{a[0], 0};\n    }\n}\n"
    x = runner.judge(boom, spec, tests[:1])["results"][0]
    assert x["line"] == 5 and "NullPointerException" in x["err"]


def test_endless_code_is_stopped_and_the_rest_not_run():
    code, spec, tests = case("pair-for-target")
    loop = "class Solution {\n    public int[] pairForTarget(int[] prices, int target) {\n        while (prices.length > 0) { target++; }\n        return null;\n    }\n}\n"
    r = runner.judge(loop, spec, tests)
    assert r["limit"] == 0 and r["results"] == []


def test_the_program_sees_no_secrets():
    code, spec, tests = case("pair-for-target")
    spy = "class Solution {\n    public int[] pairForTarget(int[] prices, int target) {\n        System.out.print(System.getenv().keySet());\n        return new int[]{0, 1};\n    }\n}\n"
    out = runner.judge(spy, spec, tests[:1])["results"][0]["out"]
    assert sorted(out.strip("[]").split(", ")) == ["HOME", "LANG", "PATH"]


def test_bad_requests_are_refused():
    assert runner.answer("/v1/java/judge", b"[1]")[0] == 400
    assert runner.answer("/v1/java/judge", b'{"code": "x", "spec": {"sig": "int f("}, "tests": [{"args": []}]}')[0] == 400
    assert runner.answer("/v1/java/judge", b"x" * (runner.MAX_BODY + 1))[0] == 400
    assert runner.answer("/v1/java/other", b"{}")[0] == 404
