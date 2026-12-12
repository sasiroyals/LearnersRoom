"""Shape and consistency of the SQL track's content (content/sql/). The lessons themselves are run on real
PostgreSQL by tests/e2e/check_sql.cjs; this file checks what can be checked without a browser."""
import re
import subprocess
import sys
import tomllib
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
SQL = ROOT / "content" / "sql"
SIMS = {"script", "pipeline", "arch", "query", "scan", "btree", "plans", "joinalg", "versions", "sessions", "nodes", "pool"}
REQUIRED = ["id", "title", "sim", "sql", "what", "need", "analogy", "how", "takeaways", "play", "play_ds"]


def load(p):
    with p.open("rb") as f:
        return tomllib.load(f)


CUR = load(SQL / "curriculum.toml")["level"]
DATASETS = load(SQL / "datasets.toml")["dataset"]
CONCEPTS = [c for p in sorted((SQL / "concepts").glob("*.toml")) for c in load(p)["concept"]]
BY = {c["id"]: c for c in CONCEPTS}
LISTED = [i for lv in CUR for i in lv["concepts"]]


def test_curriculum_ids_unique_and_complete():
    assert len(LISTED) == len(set(LISTED))
    assert [lv["n"] for lv in CUR] == [1, 2, 3, 4]
    assert len(LISTED) >= 60


def test_every_concept_is_listed_once():
    assert len(CONCEPTS) == len(BY), "duplicate concept id"
    for c in CONCEPTS:
        assert c["id"] in LISTED, f"{c['id']} is not in curriculum.toml"


@pytest.mark.parametrize("c", CONCEPTS, ids=lambda c: c["id"])
def test_concept_shape(c):
    for k in REQUIRED:
        assert c.get(k), f"{c['id']}: missing {k}"
    assert c["sim"] in SIMS
    assert c.get("engine", "real") in ("real", "model")
    assert len(c["how"]) >= 3 and len(c["takeaways"]) >= 3
    assert c["play_ds"] in {d["id"] for d in DATASETS}
    if c.get("dataset"):
        assert c["dataset"] in {d["id"] for d in DATASETS}
    text = " ".join(str(v) for v in c.values())
    assert not re.search(r"\b(TODO|FIXME|lorem|coming soon|placeholder)\b", text, re.I), f"{c['id']}: placeholder text"
    for q in c.get("quiz", []):
        assert 0 <= q["a"] < len(q["opts"]) and len(q["opts"]) >= 2 and q["why"]


@pytest.mark.parametrize("c", [c for c in CONCEPTS if c["sim"] == "script"], ids=lambda c: c["id"])
def test_script_narration_matches_statements(c):
    stmts = [s for s in re.split(r";\s*\n", c["sql"].strip()) if s.strip()]
    steps = c.get("steps", [])
    assert len(steps) <= len(stmts), f"{c['id']}: {len(steps)} narrated steps for {len(stmts)} statements"
    for s in steps:
        assert s.get("say"), f"{c['id']}: a step without say"
        assert s.get("expect") in (None, "ok", "error")


@pytest.mark.parametrize("c", [c for c in CONCEPTS if c["sim"] == "pipeline"], ids=lambda c: c["id"])
def test_pipeline_is_one_select(c):
    assert c["sql"].strip().upper().startswith("SELECT")
    assert c["sql"].strip().rstrip(";").count(";") == 0
    assert set(c.get("say", {})) <= {"from", "where", "where_why", "select", "distinct", "order", "limit", "done"}


@pytest.mark.parametrize("d", DATASETS, ids=lambda d: d["id"])
def test_dataset_tables_match_sql(d):
    text = (SQL / "datasets" / f"{d['id']}.sql").read_text()
    created = re.findall(r"CREATE TABLE (\w+)", text)
    assert sorted(created) == sorted(d["tables"]), f"{d['id']}: datasets.toml tables {d['tables']} vs SQL {created}"
    assert "random(" not in text.lower(), "datasets must be deterministic"
    assert "fictional" in text.splitlines()[0].lower() or "invented" in text.splitlines()[0].lower()


def test_checklist_is_current():
    r = subprocess.run([sys.executable, str(ROOT / "tools" / "sql_checklist.py"), "--check"], capture_output=True, text=True)
    assert r.returncode == 0, r.stderr or r.stdout


PROBLEMS = [p for f in sorted((SQL / "problems").glob("*.toml")) for p in load(f)["problem"]]
P_REQUIRED = ["id", "level", "title", "dataset", "tables", "topics", "prompt", "solution", "hints", "explain"]


def test_problem_ids_unique():
    ids = [p["id"] for p in PROBLEMS]
    assert len(ids) == len(set(ids))


@pytest.mark.parametrize("p", PROBLEMS, ids=lambda p: p["id"])
def test_problem_shape(p):
    for k in P_REQUIRED:
        assert p.get(k), f"{p['id']} has no {k}"
    assert p["level"] in ("easy", "medium", "hard")
    ds = next((d for d in DATASETS if d["id"] == p["dataset"]), None)
    assert ds, f"{p['id']}: unknown dataset {p['dataset']}"
    for t in p["tables"]:
        assert t in ds["tables"], f"{p['id']}: {t} is not a table of {p['dataset']}"
    for t in p["topics"]:
        assert t in BY, f"{p['id']}: topic {t} is not a concept id"
    if p.get("ordered"):
        assert re.search(r"\border\s+by\b", p["solution"], re.I), f"{p['id']} is ordered but its solution has no ORDER BY"


def test_every_dataset_has_a_tweak():
    for d in DATASETS:
        assert d.get("tweak", "").strip(), f"{d['id']} has no tweak (the changed copy problems are judged on)"


def test_problem_levels_match_the_brief():
    n = {lv: sum(p["level"] == lv for p in PROBLEMS) for lv in ("easy", "medium", "hard")}
    assert n == {"easy": 30, "medium": 40, "hard": 30}, n


QUESTIONS = [q for f in sorted((SQL / "interview").glob("*.toml")) for q in load(f)["question"]]
Q_REQUIRED = ["id", "level", "area", "q", "answer", "points", "trap", "follow", "see"]
PROBLEM_IDS = {p["id"] for p in PROBLEMS}


def test_interview_bank_size_and_ids():
    ids = [q["id"] for q in QUESTIONS]
    assert len(ids) >= 100, f"only {len(ids)} interview questions (the brief asks for 100+)"
    assert len(ids) == len(set(ids))
    for lv in ("Junior", "Mid-level", "Senior"):
        assert sum(q["level"] == lv for q in QUESTIONS) >= 15, f"too few {lv} questions"


@pytest.mark.parametrize("q", QUESTIONS, ids=lambda q: q["id"])
def test_interview_question_shape(q):
    for k in Q_REQUIRED:
        assert q.get(k), f"{q['id']} has no {k}"
    assert q["level"] in ("Junior", "Mid-level", "Senior")
    assert len(q["points"]) >= 3, f"{q['id']}: give at least 3 points to tick"
    for ref in q["see"]:
        kind, _, rid = ref.partition("/")
        assert (kind == "sql" and rid in BY) or (kind == "sqlp" and rid in PROBLEM_IDS), f"{q['id']}: unknown see ref {ref}"
    assert bool(q.get("code")) == bool(q.get("ds")), f"{q['id']}: code and ds go together"
    if q.get("ds"):
        assert any(d["id"] == q["ds"] for d in DATASETS), f"{q['id']}: unknown dataset {q['ds']}"


def test_first_query_by_lesson_three():
    """LR2-EDU-005 (owner chose the reorder): what a database is, tables, then SELECT; reading before keys, keys before
    INSERT, UPDATE and DELETE."""
    import tomllib
    first = tomllib.loads((ROOT / "content/sql/curriculum.toml").read_text())["level"][0]["concepts"]
    assert first.index("select") <= 2
    assert first.index("where") < first.index("order-by") < first.index("limit-offset") < first.index("primary-keys")
    assert max(first.index(k) for k in ("primary-keys", "unique-constraints", "foreign-keys")) < first.index("insert")
    assert first.index("insert") < first.index("update") < first.index("delete")
