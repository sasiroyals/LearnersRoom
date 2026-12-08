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


def test_problems_are_grouped_by_idea_from_easy_to_hard():
    """One file per main idea, in teaching order; inside a group Easy comes before Medium before Hard."""
    order = [t for t, _, _ in i150.TOPICS]
    files = [f for f in i150.files()]
    assert [tomllib.loads(f.read_text())["topic"] for f in files] == order, "files must follow TOPICS order"
    rank = {"Easy": 0, "Medium": 1, "Hard": 2}
    for f in files:
        levels = [rank[p["level"]] for p in tomllib.loads(f.read_text())["problem"]]
        assert levels == sorted(levels), f"{f.name}: problems must run from Easy to Medium to Hard"


def test_tags_and_prerequisite_lessons():
    known = {t for t, _, _ in i150.TOPICS} | {t for t, _ in i150.TAG_EXTRA}
    for p in PROBLEMS:
        tags = p.get("tags")
        assert isinstance(tags, list), f"{p['id']}: tags (secondary ideas) must be a list"
        assert len(set(tags)) == len(tags), f"{p['id']}: repeated tag"
        for t in tags:
            assert t in known, f"{p['id']}: unknown tag {t}"
            assert t != p["topic"], f"{p['id']}: the main idea is not repeated as a tag"
        learn = p.get("learn")
        assert learn, f"{p['id']}: link at least one lesson to learn first (learn = [...])"
        for les in learn:
            assert les in LESSONS, f"{p['id']}: no lesson {les}"


def test_free_problems_are_the_four_easy_ones_we_promised():
    free = [p["id"] for p in PROBLEMS if p.get("free")]
    assert sorted(free) == sorted(i150.FREE) and len(free) == 4
    assert all(p["level"] == "Easy" for p in PROBLEMS if p.get("free"))


def test_every_problem_is_complete():
    ids = set()
    for p in PROBLEMS:
        assert re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", p["id"]), p["id"]
        assert p["id"] not in ids, f"duplicate id {p['id']}"
        ids.add(p["id"])
        for f in FIELDS:
            assert p.get(f), f"{p['id']}: missing {f}"
        assert p["level"] in ("Easy", "Medium", "Hard"), p["id"]
        assert p.get("cmp", "exact") in ("exact", "sorted", "nested", "outer", "float", "pick"), p["id"]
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
    p = next(x for x in PROBLEMS if x["id"] == "best-trade")
    res = i150.harness.run(i150.harness.py_starter(i150.spec(p)), i150.spec(p), p["tests"])
    assert not any(r["ok"] for r in res["results"])
    wrong = "def best_trade(prices):\n    return max(prices) - min(prices)\n"  # ignores that the sale must come after the buy
    res = i150.harness.run(wrong, i150.spec(p), p["tests"])
    assert not all(r["ok"] for r in res["results"])
    boom = "def best_trade(prices):\n    return prices[len(prices)]\n"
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


# ---------------------------------------------------------------- the live simulations (harness.trace, harness.measure)


@pytest.mark.parametrize("p", PROBLEMS, ids=[p["id"] for p in PROBLEMS])
def test_every_reference_solution_can_be_watched(p):
    """Each problem's "Watch it run" is recorded from a real run: every test traces, gives the right answer, and
    the steps are JSON the page can draw."""
    import json
    spec = i150.spec(p)
    for t in p["tests"]:
        args, want = i150.harness.split_test(t)
        r = i150.harness.trace(p["py"], spec, args, want)
        assert not r.get("err"), f"{p['id']} {t}: {r.get('err')}"
        assert r["ok"], f"{p['id']} {t}: traced result {r['result']} is not {want}"
        assert r["steps"] and r["steps"][0]["e"] == "call", p["id"]
        assert r["counts"]["lines"] >= sum(1 for s in r["steps"] if s["e"] == "line"), p["id"]
        assert all(s["l"] >= 1 for s in r["steps"]), p["id"]
        json.dumps(r, allow_nan=False)
    m = i150.harness.measure(p["py"], spec, p["tests"])
    assert len(m["rows"]) == len(p["tests"])
    for row in m["rows"]:
        assert row["ok"] and row["lines"] > 0 and row["n"] >= 0, f"{p['id']}: {row}"


def test_trace_shows_what_changed():
    p = next(x for x in PROBLEMS if x["id"] == "pair-for-target")
    r = i150.harness.trace(p["py"], i150.spec(p), [[8, 3, 12, 5], 17], [2, 3])
    seen = [{k: v for k, v in s["v"]["seen"].items() if k != "id"} for s in r["steps"] if "seen" in s["v"]]
    assert {"_": "dict", "n": 1, "v": [[8, 0]]} in seen
    assert r["steps"][-1]["e"] == "return" and r["steps"][-1]["r"] == {"_": "list", "n": 2, "v": [2, 3]}


def test_trace_draws_linked_lists_and_trees_by_node():
    flip = next(x for x in PROBLEMS if x["id"] == "flip-in-groups")
    r = i150.harness.trace(flip["py"], i150.spec(flip), [[1, 2, 3], 3], [3, 2, 1])
    first, last = r["steps"][0], r["steps"][-1]
    assert first["h"] == {1: [1, 2], 2: [2, 3], 3: [3, None]}
    assert last["h"][1] == [1, None] and last["h"][3] == [3, 2]
    tall = next(x for x in PROBLEMS if x["id"] == "tree-height")
    r = i150.harness.trace(tall["py"], i150.spec(tall), [[3, 9, 20, None, None, 15, 7]], 3)
    deep = next(s for s in r["steps"] if len(s["st"]) == 3)
    assert len(deep["h"]) == 5, "a recursive call still sees the whole tree"


def test_trace_stops_an_endless_loop_and_reports_errors():
    p = next(x for x in PROBLEMS if x["id"] == "pair-for-target")
    r = i150.harness.trace("def pair_for_target(prices, target):\n    while True:\n        pass\n", i150.spec(p), [[1], 1])
    assert r["err"].startswith("Stopped") and r["truncated"]
    r = i150.harness.trace("def pair_for_target(prices, target):\n    return prices[9]\n", i150.spec(p), [[1], 1])
    assert r["err"].startswith("IndexError") and r["line"] == 2
    r = i150.harness.trace("def pair_for_target(prices, target)\n", i150.spec(p), [[1], 1])
    assert "SyntaxError" in r["load"]


def test_sizes_are_written_in_the_parameters():
    for p in PROBLEMS:
        if p.get("size"):
            assert p.get("kind") != "design"
            names = [n for _, n in i150.harness.parse_sig(p["sig"])["params"]]
            for w in re.findall(r"[a-z_]+", p["size"]):
                assert w in names + ["len"], f"{p['id']}: size uses {w}"


# ---------------------------------------------------------------- "Help me understand" (29b-i150-help.js)


@pytest.mark.parametrize("p", PROBLEMS, ids=[p["id"] for p in PROBLEMS])
def test_every_problem_has_a_real_brute_force_walkthrough(p):
    """Every problem's walkthrough runs a second, real program beside the solution: it has every field, it is not
    the solution itself, and it gives the right answer on every test it can finish. A test it cannot finish
    (help.slow) must really be stopped by the line limit, and its note must say so."""
    bad = i150.check_help([p])
    assert not bad, "\n".join(bad)
    for i in p["help"].get("slow", []):
        assert "stopped" in p["help"]["limit"], f"{p['id']}: help.limit should say the brute force is stopped on test {i + 1}"


QUAD_PY = """def build(grid):
    def make(top, left, size):
        vals = {grid[i][j] for i in range(top, top + size) for j in range(left, left + size)}
        if len(vals) == 1:
            return QuadNode(vals.pop(), True)
        h = size // 2
        return QuadNode(0, False, make(top, left, h), make(top, left + h, h), make(top + h, left, h), make(top + h, left + h, h))
    return make(0, 0, len(grid))
"""


def test_newer_node_kinds_round_trip_and_trace():
    """Lists with random links, trees with next links, graphs and quad trees: built from JSON, read back, and drawn."""
    h = i150.harness
    by = {p["id"]: p for p in PROBLEMS}
    # a loop list: the last node points back at node 1
    head = h.to_loop_list({"nodes": [9, 6, 4], "tail_to": 1})
    assert head.next.next.next is head.next
    # a copy must not reuse the input's nodes
    p = by["copy-with-random"]
    res = h.run("def copy_with_random(head):\n    return head\n", i150.spec(p), p["tests"][:1])
    assert "reuses nodes" in res["results"][0]["err"]
    p = by["copy-the-graph"]
    res = h.run("def copy_graph(node):\n    return node\n", i150.spec(p), p["tests"][:1])
    assert "reuses nodes" in res["results"][0]["err"]
    kinds = {"copy-with-random": "r", "link-each-level": "x", "copy-the-graph": "g"}
    for pid, k in kinds.items():
        p = by[pid]
        args, want = h.split_test(p["tests"][0])
        r = h.trace(p["py"], i150.spec(p), args, want)
        assert r["ok"], (pid, r.get("err"))
        seen = [n for s in r["steps"] for n in (s.get("h") or {}).values() if isinstance(n, dict)]
        assert seen and all(n["k"] == k for n in seen), pid
        refs = [v for s in r["steps"] for v in s["v"].values() if isinstance(v, dict) and v.get("_") in ("rn", "xn", "gn", "qn")]
        assert refs, f"{pid}: no variable points at a node"
    # quad trees: no problem in the set returns one today, but the judge still reads and draws them
    p = {"id": "quad", "sig": "QuadNode build(int[][] grid)", "py": QUAD_PY}
    args, want = [[[1, 1], [0, 1]]], [1, 1, 0, 1]
    r = h.trace(p["py"], i150.spec(p), args, want)
    assert r["ok"], r.get("err")
    assert all(len(n["c"]) == 4 for s in r["steps"] for n in (s.get("h") or {}).values())
    assert h.run(p["py"], i150.spec(p), ["[[[0, 0], [0, 0]]] -> 0"])["results"][0]["ok"]


def test_pick_accepts_any_listed_answer():
    same = i150.harness.same
    assert same("pick", [None, True, 5], [None, True, {"any": [3, 5]}])
    assert not same("pick", [None, True, 4], [None, True, {"any": [3, 5]}])
    assert same("pick", 2, {"any": [0, 2]}) and not same("pick", 1, {"any": [0, 2]})
    assert i150.harness.short([None, {"any": [3, 5]}]) == "[null, 3 or 5]"


def test_every_problem_links_its_public_counterpart():
    """Each problem names the public LeetCode problem that asks the same question: 150 different slugs."""
    slugs = [p.get("leetcode") for p in PROBLEMS]
    assert all(s and re.fullmatch(r"[a-z0-9]+(-[a-z0-9]+)*", s) for s in slugs), "every problem needs a leetcode slug"
    assert len(set(slugs)) == len(slugs), "two problems point at the same LeetCode problem"
    assert "leetcode.com/problems/${encodeURIComponent(p.leetcode)}/" in JS
