"""SQL lessons open on a run recorded from the real engine (owner's choice, 2026-12-10).

tools/record_sql_runs.cjs writes content/sql/runs/<lesson>.json with the key of the content the run was built from.
build.py leaves out a run whose key no longer matches its lesson (that lesson then runs live), so this test is what
makes a content change re-record its run: every lesson has a run, every run's key matches, and the built site puts
each run in its level's bundle. tests/e2e/check_sql_runs.cjs checks the runs against the engine itself.
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
import build  # noqa: E402

RUNS = ROOT / "content" / "sql" / "runs"


def test_every_lesson_has_a_current_recorded_run():
    keys = build.sql_run_keys()
    _d, catalog, _c, _p = build.sql_content()
    lessons = [c for lv in catalog["level"] for c in lv["concepts"] if c in keys]
    missing = [c for c in lessons if not (RUNS / f"{c}.json").is_file()]
    stale = [c for c in lessons if c not in missing and json.loads((RUNS / f"{c}.json").read_text())["key"] != keys[c]]
    assert not missing, f"no recorded run for {missing}: run  node tools/record_sql_runs.cjs"
    assert not stale, f"recorded runs out of date for {stale}: run  node tools/record_sql_runs.cjs {' '.join(stale)}"


def test_no_run_for_a_lesson_that_is_gone():
    keys = build.sql_run_keys()
    extra = [f.stem for f in RUNS.glob("*.json") if f.stem not in keys]
    assert not extra, f"recorded runs for lessons that no longer exist: {extra}"


def test_runs_go_to_their_level_bundle():
    _d, catalog, _c, _p = build.sql_content()
    rec = build.sql_recorded()
    for lv in catalog["level"]:
        free = set(rec[0]) & set(lv["concepts"])      # the free preview's runs are apart (sql-r0, public)
        assert set(rec.get(lv["n"], {})) == set(lv["concepts"]) - free, f"level {lv['n']}"
    assert set(rec[0]) == set(catalog["level"][0]["concepts"][:build.PREVIEW])
    names = [n for n, _t in build.sql_run_parts()]
    assert all(build.bundle_of(n) == f"sql-r{n.rsplit('.', 1)[1]}" for n in names)
    assert "const SQL_RUN_AT = " in build.sql_js()


def test_a_changed_lesson_drops_its_run(monkeypatch):
    real = build.sql_content

    def changed():
        d, cat, concepts, p = real()
        concepts = {k: dict(v) for k, v in concepts.items()}
        concepts["where"]["sql"] = concepts["where"]["sql"] + "\n-- changed"
        return d, cat, concepts, p
    monkeypatch.setattr(build, "sql_content", changed)
    monkeypatch.setattr(build, "_SQL_RECORDED", None)
    rec = build.sql_recorded()
    assert "where" not in {c for runs in rec.values() for c in runs}
    assert "select" in {c for runs in rec.values() for c in runs}
    monkeypatch.setattr(build, "_SQL_RECORDED", None)
