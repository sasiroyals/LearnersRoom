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
