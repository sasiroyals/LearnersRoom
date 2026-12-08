"""Checks the NoSQL module's content (content/nosql/) is complete and consistent with its simulations.

The engines are checked against real or independent implementations by tests/nosql/check_*.py and *.cjs
(mingo, PyMongo's bson, redis-server, moto, the Cassandra driver); the pages and every "Try it" input are driven in
a browser by tests/e2e/check_nosql.cjs."""
import re
import tomllib
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
NOSQL = ROOT / "content" / "nosql"
JS = "\n".join(p.read_text() for p in sorted((ROOT / "src" / "js").glob("4*-nosql-*.js")))
SIMS = set(re.findall(r"NQ_SIMS\['([\w-]+)'\] = \{", JS))
ENGINES = set(re.findall(r"^\s+(\w+):\{name:'", JS, re.M))
TEXT = ["what", "analogy", "problem", "why", "idea", "explore", "use", "avoid"]
LISTS = {"watch": 3, "costs": 2, "mistakes": 2, "tries": 1, "real": 1, "quiz": 2, "tags": 2}
BANNED = re.compile(r"\b(todo|fixme|tbd|lorem|coming soon|placeholder)\b", re.I)


def load():
    cur = tomllib.loads((NOSQL / "curriculum.toml").read_text())["track"]
    lessons = {}
    for path in sorted((NOSQL / "lessons").glob("*.toml")):
        for lesson in tomllib.loads(path.read_text())["lesson"]:
            assert lesson["id"] not in lessons, f"duplicate lesson {lesson['id']}"
            lessons[lesson["id"]] = lesson
    return cur, lessons


def sim_controls(sim):
    """the control keys and options a simulation declares, read from its source"""
    start = JS.index(f"NQ_SIMS['{sim}'] = {{")
    block = JS[start:JS.index("run(p)", start)]
    keys = re.findall(r"\{k:'(\w+)', type:'(\w+)'", block)
    return {k: t for k, t in keys}, block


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


def test_no_filler_text():
    for path in [NOSQL / "curriculum.toml", *sorted((NOSQL / "lessons").glob("*.toml"))]:
        body = "\n".join(line for line in path.read_text().splitlines() if not line.lstrip().startswith("#"))
        m = BANNED.search(body)
        assert not m, f"{path.name}: filler word {m.group(0)!r}"


def test_every_lesson_runs_a_real_simulation_and_every_simulation_is_taught():
    _, lessons = load()
    used = {L["sim"] for L in lessons.values()}
    assert used <= SIMS, used - SIMS
    assert SIMS <= used, f"simulations no lesson uses: {SIMS - used}"


def test_every_simulation_names_an_engine_label():
    for sim in SIMS:
        _, block = sim_controls(sim)
        m = re.search(r"engine:'(\w+)'", block)
        assert m and m.group(1) in ENGINES, f"{sim}: engine label missing or unknown"


def test_try_inputs_are_controls_of_the_lesson_simulation():
    _, lessons = load()
    for L in lessons.values():
        ctl, block = sim_controls(L["sim"])
        for t in L["tries"]:
            assert t["say"] and t["see"] and t["set"], f"{L['id']}: incomplete try"
            for k, v in t["set"].items():
                assert k in ctl, f"{L['id']}: try sets {k}, which {L['sim']} has no control for"
                if ctl[k] == "seg":
                    assert f"['{v}', " in block, f"{L['id']}: {k} = {v!r} is not one of the options"
                if ctl[k] == "range":
                    assert isinstance(v, int), f"{L['id']}: {k} must be a number"


def test_problems_and_interview_questions_point_at_real_lessons():
    _, lessons = load()
    for sub, key in (("problems", "problem"), ("interview", "question")):
        folder = NOSQL / sub
        if not folder.is_dir():
            continue
        for path in folder.glob("*.toml"):
            for item in tomllib.loads(path.read_text()).get(key, []):
                assert set(item.get("lessons", [])) <= set(lessons), f"{path.name}: {item.get('id')} names an unknown lesson"


PROBLEM_FIELDS = ["id", "level", "engine", "title", "lessons", "prompt", "judge", "solution", "wrong", "hints", "explain"]
LIMITS = {"stage", "max_docs", "no_sort", "op", "max_scanned"}


def load_problems():
    return [p for path in sorted((NOSQL / "problems").glob("*.toml")) for p in tomllib.loads(path.read_text())["problem"]]


def test_sixty_practice_problems_15_easy_25_medium_20_hard():
    probs = load_problems()
    levels = [p["level"] for p in probs]
    assert (levels.count("easy"), levels.count("medium"), levels.count("hard")) == (15, 25, 20)
    assert len({p["id"] for p in probs}) == len(probs), "duplicate problem id"
    assert {p["engine"] for p in probs} == {"mongo", "redis", "ddb"}


def test_practice_problems_are_complete():
    for p in load_problems():
        for f in PROBLEM_FIELDS:
            assert p.get(f), f"{p.get('id')}: {f} is missing or empty"
        assert re.fullmatch(r"nq-[emh]\d\d-[a-z0-9-]+", p["id"]) and p["id"][3] == p["level"][0], p["id"]
        assert p["judge"] in ("result", "state"), p["id"]
        assert p["solution"].strip() != p["wrong"].strip(), p["id"]
        assert p["hints"] and all(h.strip() for h in p["hints"]), p["id"]
        assert set(p.get("limits", {})) <= LIMITS, p["id"]
        for f in ("prompt", "explain", "title"):
            assert not BANNED.search(p[f]), p["id"]


IQ_FIELDS = ["id", "level", "area", "q", "answer", "points", "trap", "follow", "see"]


def test_over_100_interview_questions_with_every_part():
    _, lessons = load()
    problems = {p["id"] for p in load_problems()}
    qs = [q for path in sorted((NOSQL / "interview").glob("*.toml")) for q in tomllib.loads(path.read_text())["question"]]
    assert len(qs) >= 100, f"only {len(qs)} interview questions (the brief asks for 100+)"
    assert len({q["id"] for q in qs}) == len(qs), "duplicate question id"
    for lv in ("Junior", "Mid-level", "Senior"):
        assert sum(q["level"] == lv for q in qs) >= 15, f"too few {lv} questions"
    for q in qs:
        for f in IQ_FIELDS:
            assert q.get(f), f"{q.get('id')}: {f} is missing or empty"
        assert q["id"].startswith("nqi-") and q["level"] in ("Junior", "Mid-level", "Senior"), q["id"]
        assert len(q["points"]) >= 3, f"{q['id']}: give at least 3 points to tick"
        for ref in q["see"]:
            kind, _, rid = ref.partition("/")
            assert (kind == "nosql" and rid in lessons) or (kind == "nqp" and rid in problems), f"{q['id']}: unknown see ref {ref}"
        assert bool(q.get("code")) == bool(q.get("engine")), f"{q['id']}: code and engine go together"
        assert q.get("engine", "mongo") in ("mongo", "redis", "ddb"), q["id"]
        for f in ("q", "answer", "trap", "follow"):
            assert not BANNED.search(q[f]), q["id"]


def test_verification_checklist_is_current():
    import subprocess, sys
    r = subprocess.run([sys.executable, str(ROOT / "tools" / "nosql_checklist.py"), "--check"], capture_output=True, text=True)
    assert r.returncode == 0, r.stderr
