"""Important 150 tooling.

  python tools/i150.py fill    write the expected answer after every test that has none, from the Python
                               reference solution, and stop if a written answer disagrees with it
  python tools/i150.py check   run every Python and Java reference solution against every test
  python tools/i150.py help    check every "Help me understand" walkthrough: all fields present, and the brute-force
                               solution gives the right answer on every test and can be traced (ids or topics narrow it)

tests/test_i150.py runs the same checks under pytest.
"""
import json
import re
import shutil
import subprocess
import sys
import tempfile
import tomllib
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DIR = ROOT / "content" / "dsa" / "i150"
sys.path.insert(0, str(ROOT / "src" / "judge"))
import harness  # noqa: E402

# Problems are grouped by their main idea (the file and `topic`), Easy to Medium to Hard inside a group.
TOPICS = [
    ("arrays", "Arrays", 6), ("strings", "Strings", 7), ("hash-maps", "Hash Maps and Sets", 9),
    ("two-pointers", "Two Pointers", 12), ("sliding-window", "Sliding Window", 4), ("prefix-sum", "Prefix Sum", 1),
    ("matrix", "Matrix", 5), ("intervals", "Intervals", 4), ("stack", "Stack", 6),
    ("linked-lists", "Linked Lists", 13), ("binary-search", "Binary Search", 8), ("trees", "Trees", 23),
    ("graphs", "Graphs", 9), ("tries", "Tries", 3), ("heaps", "Heaps", 5), ("backtracking", "Backtracking", 8),
    ("greedy", "Greedy", 4), ("dp", "Dynamic Programming", 15), ("bits", "Bit Manipulation", 5), ("math", "Math", 3),
]
# Secondary ideas a problem also uses (`tags`): any topic id, or one of these.
TAG_EXTRA = [
    ("divide-conquer", "Divide and Conquer"), ("queue", "Queue"), ("recursion", "Recursion"), ("sorting", "Sorting"),
    ("design", "Design"), ("bfs", "Breadth-first search"), ("dfs", "Depth-first search"), ("simulation", "Simulation"), ("counting", "Counting"),
]
# The problems anyone can open without buying Full Access.
FREE = ["best-trade", "majority-vote", "last-word-length", "find-in-text"]


def files():
    return sorted(DIR.glob("*.toml"))


def load_all():
    out = []
    for path in files():
        data = tomllib.loads(path.read_text())
        for p in data.get("problem", []):
            p["topic"] = data["topic"]
            p["file"] = path.name
            out.append(p)
    return out


def spec(p):
    s = {"kind": p.get("kind", "fn"), "cmp": p.get("cmp", "exact")}
    if s["kind"] == "design":
        s.update(cls=p["cls"], methods=p["methods"])
    else:
        s["sig"] = p["sig"]
    if p.get("size"):
        s["size"] = p["size"]
    return s


def run_python(p):
    return harness.run(p["py"], spec(p), p["tests"])


def fill():
    """Tests are TOML literal strings ('...'), so the JSON inside needs no escaping."""
    changed = 0
    for path in files():
        text = path.read_text()
        for p in tomllib.loads(text).get("problem", []):
            sp = spec(p)
            if sp["kind"] != "design":
                sp["_sig"] = harness.parse_sig(sp["sig"])
            try:
                scope = harness.load(p["py"])
            except Exception as e:
                raise SystemExit(f"{p['id']}: the Python solution does not load: {e}")
            for t in p["tests"]:
                args, want = harness.split_test(t)
                try:
                    got = harness.run_one(scope, sp, args)
                except Exception as e:
                    raise SystemExit(f"{p['id']}: the Python solution fails on {t}: {type(e).__name__}: {e}")
                if want is not None:
                    if not harness.same(sp["cmp"], got, want):
                        raise SystemExit(f"{p['id']}: test {t} expects {json.dumps(want)} but the solution gives {json.dumps(got)}")
                    continue
                old = "'" + t + "'"
                start = text.index(f'id = "{p["id"]}"')
                end = text.find("[[problem]]", start)
                end = len(text) if end < 0 else end
                at = text.find(old, start, end)
                if at < 0:
                    raise SystemExit(f"{p['id']}: test {t} must be written as a '...' literal string")
                text = text[:at] + "'" + t + " -> " + json.dumps(got, ensure_ascii=False) + "'" + text[at + len(old):]
                changed += 1
        path.write_text(text)
    print(f"filled {changed} expected answers")


def check_python(problems):
    bad = []
    for p in problems:
        res = run_python(p)
        if res.get("load"):
            bad.append(f"{p['id']}: Python does not load: {res['load']}")
            continue
        for t, r in zip(p["tests"], res["results"]):
            if not r["ok"]:
                bad.append(f"{p['id']}: Python fails {t}: {r.get('err') or 'got ' + r['got']}")
    return bad


# help.slow (optional): tests the brute force is too slow to finish, so the page shows it stopped there
HELP_FIELDS = {"brute": str, "brute_time": str, "limit": str, "time_why": list, "space_why": list}


def check_help(problems):
    """Every problem's [problem.help]: the brute force is real code that passes every test and traces like the
    reference solution, so the side-by-side runs on the page come from two real programs."""
    bad = []
    for p in problems:
        h = p.get("help")
        if not h:
            bad.append(f"{p['id']}: no [problem.help]")
            continue
        for k, t in HELP_FIELDS.items():
            v = h.get(k)
            if not isinstance(v, t) or not v or (t is list and not all(isinstance(x, str) and x.strip() for x in v)):
                bad.append(f"{p['id']}: help.{k} is missing or empty")
        if not isinstance(h.get("brute"), str):
            continue
        if h["brute"].strip() == p["py"].strip():
            bad.append(f"{p['id']}: help.brute is the reference solution itself")
        slow = h.get("slow", [])
        if not isinstance(slow, list) or not all(isinstance(i, int) and 0 <= i < len(p["tests"]) for i in slow):
            bad.append(f"{p['id']}: help.slow must list test numbers, counted from 0")
            continue
        # counted first, with the tracer's line limit, so a brute force that cannot finish is stopped, not waited for
        m = harness.measure(h["brute"], spec(p), p["tests"])
        if m.get("load"):
            bad.append(f"{p['id']}: help.brute does not load: {m['load']}")
            continue
        rows = m["rows"]
        for i, r in enumerate(rows):
            # a test listed in help.slow is one the brute force cannot finish: the page shows it being stopped
            if i in slow and r.get("err") != "did not finish":
                bad.append(f"{p['id']}: help.slow lists test {i}, but the brute force finishes it ({r})")
            if i not in slow and r.get("err") == "did not finish":
                bad.append(f"{p['id']}: help.brute does not finish test {i} {p['tests'][i]}; list it in help.slow if that is the point")
        fast = [t for i, t in enumerate(p["tests"]) if i not in slow and rows[i].get("err") != "did not finish"]
        res = harness.run(h["brute"], spec(p), fast)
        for t, r in zip(fast, res["results"]):
            if not r["ok"]:
                bad.append(f"{p['id']}: help.brute fails {t}: {r.get('err') or 'got ' + r['got']}")
        for t in fast:
            args, want = harness.split_test(t)
            tr = harness.trace(h["brute"], spec(p), args, want)
            if tr.get("err") or not tr.get("ok"):
                bad.append(f"{p['id']}: help.brute does not trace on {t}: {tr.get('err') or tr.get('result')}")
                break
    return bad


JAVA_HEAD = "import java.util.*;\nimport judge.*;\n"


def check_java(problems):
    """Compile every Java solution and run it on every test through tests/java/judge/Runner.java."""
    if not shutil.which("javac"):
        return None
    bad = []
    with tempfile.TemporaryDirectory() as tmp:
        tmp = Path(tmp)
        shutil.copytree(ROOT / "tests" / "java" / "judge", tmp / "judge")
        srcs = list((tmp / "judge").glob("*.java"))
        for p in problems:
            pkg = "p_" + p["id"].replace("-", "_")
            (tmp / pkg).mkdir()
            body = p["java"] if p.get("kind") == "design" else "class Solution {\n" + p["java"] + "\n}\n"
            f = tmp / pkg / "Solution.java"
            f.write_text(f"package {pkg};\n{JAVA_HEAD}{body}")
            srcs.append(f)
        r = subprocess.run(["javac", "-nowarn", "-encoding", "UTF-8", "-d", str(tmp / "out")] + [str(s) for s in srcs], capture_output=True, text=True)
        if r.returncode:
            return [f"Java does not compile:\n{r.stderr[:4000]}"]
        cases, meta = [], []
        for p in problems:
            pkg = "p_" + p["id"].replace("-", "_")
            for t in p["tests"]:
                args, want = harness.split_test(t)
                c = {"pkg": pkg, "args": args}
                if p.get("kind") == "design":
                    c.update(kind="design", cls=p["cls"])
                else:
                    c.update(kind="fn", name=harness.parse_sig(p["sig"])["name"])
                cases.append(json.dumps(c))
                meta.append((p, t, want))
        r = subprocess.run(["java", "-Xss64m", "-cp", str(tmp / "out"), "judge.Runner"], input="\n".join(cases) + "\n", capture_output=True, text=True, timeout=900)
        lines = [line for line in r.stdout.splitlines() if line.startswith("{")]
        if len(lines) != len(cases):
            return [f"Java runner printed {len(lines)} results for {len(cases)} cases: {r.stderr[-2000:]}"]
        for (p, t, want), line in zip(meta, lines):
            res = json.loads(line)
            if "err" in res:
                bad.append(f"{p['id']}: Java fails {t}: {res['err']}")
            elif not harness.same(p.get("cmp", "exact"), res["got"], want):
                bad.append(f"{p['id']}: Java gives {json.dumps(res['got'])} for {t}")
    return bad


def main():
    cmd = sys.argv[1] if len(sys.argv) > 1 else "check"
    if cmd == "fill":
        fill()
        return
    ps = load_all()
    only = sys.argv[2:]
    if only:
        ps = [p for p in ps if p["id"] in only or p["topic"] in only]
    if cmd == "help":
        bad = check_help(ps)
        slow = sum(len(p.get("help", {}).get("slow", [])) for p in ps)
        tests = sum(len(p["tests"]) for p in ps)
        print("\n".join(bad) if bad else f"{len(ps)} walkthroughs: the brute force passes {tests - slow} of {tests} tests and is too slow to finish the other {slow}, as each note says")
        sys.exit(1 if bad else 0)
    bad = check_python(ps)
    jb = check_java(ps)
    if jb is None:
        print("javac not found: Java solutions not checked")
    else:
        bad += jb
    print("\n".join(bad) if bad else f"{len(ps)} problems, {sum(len(p['tests']) for p in ps)} tests: Python and Java reference solutions pass")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
