"""Important 150: every problem is complete, and its Python and Java reference solutions pass every test.

The same harness (src/judge/harness.py) runs students' code in the browser, so a passing reference here means the
browser judge accepts a correct answer."""
import re
import shutil
import subprocess
import sys
import tomllib
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import i150  # noqa: E402

PROBLEMS = i150.load_all()
FIELDS = ["id", "title", "level", "pattern", "story", "why", "rules", "tests", "hints", "natural", "idea", "steps", "time", "space", "mistakes", "py", "java"]
JS = "\n".join(p.read_text() for p in sorted((ROOT / "src" / "js").glob("*.js")))
LESSONS = {L["id"] for f in sorted((ROOT / "content" / "dsa" / "lessons").glob("*.toml")) for L in tomllib.loads(f.read_text())["lesson"]}
LESSON_SIMS = {s for f in sorted((ROOT / "content" / "dsa" / "lessons").glob("*.toml")) for L in tomllib.loads(f.read_text())["lesson"] for s in L.get("sims", []) + ([L["naive"]] if L.get("naive") else [])}


def test_topics_match_the_planned_distribution():
    counts = {}
    for p in PROBLEMS:
        counts[p["topic"]] = counts.get(p["topic"], 0) + 1
    planned = {t: n for t, _, n in i150.TOPICS}
    for t in counts:
        assert t in planned, f"unknown topic {t}"
        assert counts[t] <= planned[t], f"{t}: {counts[t]} problems, planned {planned[t]}"
    if len(PROBLEMS) == 150:
        assert counts == planned


def test_every_problem_is_complete():
    ids = set()
    for p in PROBLEMS:
        assert re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", p["id"]), p["id"]
        assert p["id"] not in ids, f"duplicate id {p['id']}"
        ids.add(p["id"])
        for f in FIELDS:
            assert p.get(f), f"{p['id']}: missing {f}"
        assert p["level"] in ("Easy", "Medium", "Hard"), p["id"]
        assert p.get("cmp", "exact") in ("exact", "sorted", "nested", "outer", "float"), p["id"]
        assert len(p["hints"]) == 3, f"{p['id']}: three hints, from a nudge to nearly the answer"
        assert len(p["tests"]) >= 5, f"{p['id']}: at least five tests"
        for t in p["tests"]:
            assert i150.harness.split_test(t)[1] is not None or " -> " in t, f"{p['id']}: {t} has no expected answer (run tools/i150.py fill)"
        if p.get("kind") == "design":
            assert p.get("cls") and p.get("methods"), p["id"]
        else:
            sig = i150.harness.parse_sig(p["sig"])
            assert f"def {sig['py']}(" in p["py"], f"{p['id']}: the Python solution must define {sig['py']}"
            assert f" {sig['name']}(" in p["java"], f"{p['id']}: the Java solution must define {sig['name']}"
            for t, _ in sig["params"] + [(sig["ret"], "")]:
                assert t in i150.harness.PY_TYPE, f"{p['id']}: type {t} is not supported by the judge"
        if p.get("lesson"):
            assert p["lesson"] in LESSONS, f"{p['id']}: no lesson {p['lesson']}"
        if p.get("sim"):
            # a simulation is defined in the JS, or named by a lesson (check_dsa.cjs proves every lesson's simulations exist)
            known = re.search(r"\bid:\s*'" + re.escape(p["sim"]) + "'", JS) or p["sim"] in LESSON_SIMS
            assert known, f"{p['id']}: no simulation {p['sim']}"


def test_every_expected_answer_is_filled_in():
    for p in PROBLEMS:
        for t in p["tests"]:
            assert i150.harness.split_test(t)[1] is not None or t.rstrip().endswith("-> null"), f"{p['id']}: {t}"


def test_python_reference_solutions_pass():
    bad = i150.check_python(PROBLEMS)
    assert not bad, "\n".join(bad[:30])


@pytest.mark.skipif(not shutil.which("javac"), reason="needs a JDK")
def test_java_reference_solutions_pass():
    bad = i150.check_java(PROBLEMS)
    assert not bad, "\n".join(bad[:30])


def test_a_wrong_answer_fails():
    """The judge must not pass everything: an empty solution fails, and an off-by-one fails."""
    p = next(x for x in PROBLEMS if x["id"] == "running-total")
    res = i150.harness.run(i150.harness.py_starter(i150.spec(p)), i150.spec(p), p["tests"])
    assert not any(r["ok"] for r in res["results"])
    wrong = "def running_total(sales):\n    return [sum(sales[:i]) for i in range(len(sales))]\n"
    res = i150.harness.run(wrong, i150.spec(p), p["tests"])
    assert not all(r["ok"] for r in res["results"])
    boom = "def running_total(sales):\n    return sales[len(sales)]\n"
    res = i150.harness.run(boom, i150.spec(p), p["tests"])
    assert res["results"][0]["err"].startswith("IndexError") and res["results"][0]["line"] == 2


@pytest.mark.skipif(not shutil.which("javac"), reason="needs a JDK")
def test_java_starters_compile(tmp_path):
    """The Java code a student starts from (written by build.py) compiles, for every problem."""
    sys.path.insert(0, str(ROOT))
    import build  # noqa: E402
    shutil.copytree(ROOT / "tests" / "java" / "judge", tmp_path / "judge")
    srcs = list((tmp_path / "judge").glob("*.java"))
    for p in PROBLEMS:
        pkg = "p_" + p["id"].replace("-", "_")
        (tmp_path / pkg).mkdir()
        f = tmp_path / pkg / "Solution.java"
        f.write_text(f"package {pkg};\n{i150.JAVA_HEAD}{build.java_starter(p)}")
        srcs.append(f)
    r = subprocess.run(["javac", "-nowarn", "-encoding", "UTF-8", "-d", str(tmp_path / "out")] + [str(s) for s in srcs], capture_output=True, text=True)
    assert r.returncode == 0, r.stderr[:3000]


def test_python_starters_load_and_fail():
    """Every Python starter loads in the judge and fails its tests instead of crashing it."""
    for p in PROBLEMS:
        res = i150.harness.run(i150.harness.py_starter(i150.spec(p)), i150.spec(p), p["tests"][:1])
        assert "load" not in res, f"{p['id']}: the starter does not load: {res.get('load')}"
        assert not res["results"][0]["ok"], f"{p['id']}: the empty starter passes"
