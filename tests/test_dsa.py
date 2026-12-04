"""Checks the DSA curriculum and lesson files (content/dsa/) are complete and consistent.

The simulations themselves are checked against real Python and Java by tests/e2e/check_dsa.cjs."""
import re
import tomllib
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DSA = ROOT / "content" / "dsa"
JS = "\n".join(p.read_text() for p in sorted((ROOT / "src" / "js").glob("*.js")))
SIMS = set(re.findall(r"\bid:\s*'([\w-]+)'", JS)) | set(re.findall(r"id: ins \? '([\w-]+)' : '([\w-]+)'", JS)[0]) | {"lower-bound", "upper-bound"}
LABS = set(re.findall(r"DS_LABS\['([\w-]+)'\]", JS))
REQUIRED = ["id", "title", "analogy", "what", "need", "how", "level", "needs", "sims", "goals", "problem", "natural", "limit", "idea", "cost", "predict", "quiz", "cheat"]
CHEAT = ["use", "spot", "time", "space", "mistakes", "related"]


def load():
    cur = tomllib.loads((DSA / "curriculum.toml").read_text())["module"]
    lessons = {}
    for path in sorted((DSA / "lessons").glob("*.toml")):
        data = tomllib.loads(path.read_text())
        for lesson in data["lesson"]:
            assert lesson["id"] not in lessons, f"duplicate lesson {lesson['id']}"
            lessons[lesson["id"]] = dict(lesson, module=data["module"], file=path.name)
    return cur, lessons


def test_curriculum_has_fourteen_modules_and_known_lessons():
    cur, lessons = load()
    assert len(cur) == 14
    ids = {m["id"] for m in cur}
    for m in cur:
        assert set(m["needs"]) <= ids, m["id"]
        for t in m["topic"]:
            assert t["lesson"] == "" or t["lesson"] in lessons, f"{m['id']}: {t['name']} -> unknown lesson {t['lesson']}"
    used = {t["lesson"] for m in cur for t in m["topic"]}
    for lid in lessons:
        assert lid in used, f"lesson {lid} is not on the curriculum"


def test_every_lesson_has_the_full_journey():
    _, lessons = load()
    for lid, L in lessons.items():
        for f in REQUIRED:
            assert f in L and (f == "needs" or L[f]), f"{lid}: missing {f}"
        for f in CHEAT:
            assert L["cheat"].get(f), f"{lid}: cheat sheet missing {f}"
        assert L["cost"].get("derive") and L["cost"].get("space"), f"{lid}: cost needs derive and space"
        assert len(L["quiz"]) >= 2, f"{lid}: at least two quiz questions"
        for q in L["quiz"]:
            assert 0 <= q["a"] < len(q["opts"]) and q["why"], f"{lid}: bad quiz {q['q']}"
        for n in L["needs"]:
            assert n in lessons, f"{lid}: needs unknown lesson {n}"


def test_simulations_and_predictions_point_at_real_things():
    _, lessons = load()
    for lid, L in lessons.items():
        for s in L["sims"] + ([L["naive"]] if L.get("naive") else []):
            assert s in SIMS or s in LABS, f"{lid}: no simulation {s}"
        for p in L["predict"]:
            assert p.get("q") and p.get("why"), f"{lid}: predict needs q and why"
            if "choice" in p:
                assert 0 <= p["answer"] < len(p["choice"])
            elif "var" in p:
                assert p.get("at"), f"{lid}: value predict needs at"
            else:
                assert p.get("at") and len(p["opts"]) >= 2 and all(o["tags"] for o in p["opts"]), f"{lid}: bad predict"


def test_coverage_report_is_current():
    import subprocess, sys
    from pathlib import Path
    root = Path(__file__).resolve().parent.parent
    r = subprocess.run([sys.executable, str(root / "tools" / "dsa_coverage.py"), "--check"], capture_output=True, text=True)
    assert r.returncode == 0, r.stdout
