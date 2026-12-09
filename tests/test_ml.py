"""Checks the Machine Learning module's content (content/ml/) is complete and consistent with its simulations.

The maths is checked against NumPy and scikit-learn by tests/ml/check_ml.py, every simulation input and every
"Try it" by tests/ml/sims.test.cjs, and the pages in a browser by tests/e2e/check_ml.cjs."""
import re
import tomllib
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ML = ROOT / "content" / "ml"
JS = "\n".join(p.read_text() for p in sorted((ROOT / "src" / "js").glob("52-ml-*.js")))
SIMS = set(re.findall(r"ML_SIMS\['([\w-]+)'\] = \{", JS))
ENGINES = set(re.findall(r"^\s+(\w+):\{name:'", JS[JS.index("const ML_ENGINES"):], re.M))
TEXT = ["what", "analogy", "problem", "why", "idea", "explore"]
LISTS = {"watch": 3, "uses": 2, "mistakes": 2, "tries": 2, "real": 1, "quiz": 2, "tags": 2}
BANNED = re.compile(r"\b(todo|fixme|tbd|lorem|coming soon|placeholder)\b", re.I)


def load():
    cur = tomllib.loads((ML / "curriculum.toml").read_text())["track"]
    lessons = {}
    for path in sorted((ML / "lessons").glob("*.toml")):
        for lesson in tomllib.loads(path.read_text())["lesson"]:
            assert lesson["id"] not in lessons, f"duplicate lesson {lesson['id']}"
            lessons[lesson["id"]] = lesson
    return cur, lessons


def test_every_listed_lesson_exists_once_and_every_lesson_is_listed():
    cur, lessons = load()
    listed = [x for t in cur for x in t["lessons"]]
    assert len(listed) == len(set(listed)), "a lesson is listed twice"
    assert set(listed) == set(lessons), set(listed) ^ set(lessons)
    for t in cur:
        assert t["id"] and t["title"] and t["blurb"] and t["lessons"]


def test_lessons_have_every_part_filled_in():
    _, lessons = load()
    for L in lessons.values():
        for f in TEXT:
            assert isinstance(L.get(f), str) and len(L[f].strip()) > 20, f"{L['id']}: {f} missing or too short"
        for f, n in LISTS.items():
            assert isinstance(L.get(f), list) and len(L[f]) >= n, f"{L['id']}: needs at least {n} {f}"
        assert L["level"] in ("Beginner", "Intermediate", "Advanced"), L["id"]
        for q in L["quiz"]:
            assert q["q"] and len(q["opts"]) >= 2 and 0 <= q["a"] < len(q["opts"]) and q["why"], f"{L['id']}: bad quiz item {q['q']}"
            assert len(set(q["opts"])) == len(q["opts"]), f"{L['id']}: repeated option in {q['q']}"
        for r in L["real"]:
            assert r["title"] and r["code"].strip() and r["lang"], f"{L['id']}: incomplete code sample"
        for t in L["tries"]:
            assert t["say"] and t["set"] and len(t["see"]) > 20, f"{L['id']}: incomplete try"


def test_no_filler_text():
    for path in [ML / "curriculum.toml", *sorted((ML / "lessons").glob("*.toml"))]:
        body = "\n".join(line for line in path.read_text().splitlines() if not line.lstrip().startswith("#"))
        m = BANNED.search(body)
        assert not m, f"{path.name}: filler word {m.group(0)!r}"


def test_every_lesson_runs_its_own_simulation_and_every_simulation_is_taught():
    _, lessons = load()
    used = [L["sim"] for L in lessons.values()]
    assert set(used) <= SIMS, set(used) - SIMS
    assert SIMS <= set(used), f"simulations no lesson uses: {SIMS - set(used)}"
    assert len(used) == len(set(used)), "two lessons share one simulation: every concept gets its own"


def test_every_simulation_names_what_computes_it():
    for sim in SIMS:
        start = JS.index(f"ML_SIMS['{sim}'] = {{")
        m = re.search(r"engine:'(\w+)'", JS[start:start + 400])
        assert m and m.group(1) in ENGINES, f"{sim}: engine label missing or unknown"


def test_code_samples_that_show_output_are_runnable_python():
    """tests/ml/check_ml.py runs them with NumPy; here we only make sure they parse"""
    _, lessons = load()
    for L in lessons.values():
        for r in L["real"]:
            if r["lang"].startswith("Python"):
                compile(r["code"], f"{L['id']}:{r['title']}", "exec")


def test_verification_checklist_is_current():
    import subprocess
    import sys
    r = subprocess.run([sys.executable, str(ROOT / "tools" / "ml_checklist.py"), "--check"], capture_output=True, text=True)
    assert r.returncode == 0, r.stderr


def test_code_exercises_expect_what_their_solution_returns_and_starters_fail():
    """content/ml/code.toml: every `expect` is repr() of the call on the solution (CPython), the starter fails at least one
    test, levels are 8 Easy / 10 Medium / 7 Hard or more, and each points at a real lesson. The browser run (Skulpt) is
    tests/e2e/check_ml_code.cjs; the maths against NumPy/scikit-learn is in tests/ml/check_ml.py."""
    _, lessons = load()
    code = tomllib.loads((ML / "code.toml").read_text())["code"]
    assert len(code) >= 25 and len({c["id"] for c in code}) == len(code)
    levels = [c["level"] for c in code]
    assert levels.count("Easy") >= 8 and levels.count("Medium") >= 10 and levels.count("Hard") >= 7
    for c in code:
        assert c["lesson"] in lessons, c["id"]
        assert len(c["tests"]) >= 3 and len(c["hints"]) >= 2 and c["why"] and not BANNED.search(c["story"] + c["why"])
        sol, start = {}, {}
        exec(c["solution"], sol)
        exec(c["starter"], start)
        missed = 0
        for t in c["tests"]:
            assert repr(eval(t["call"], sol)) == t["expect"], f"{c['id']}: {t['call']}"
            try:
                missed += repr(eval(t["call"], start)) != t["expect"]
            except Exception:
                missed += 1
        assert missed, f"{c['id']}: the starter already passes"
