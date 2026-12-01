"""Checks every System Design problem in content/design/ is complete and consistent."""
import tomllib
from pathlib import Path

import pytest

DESIGN = Path(__file__).resolve().parent.parent / "content" / "design"
CATALOG = tomllib.loads((DESIGN / "catalog.toml").read_text())["problem"]
FILES = sorted(p for p in DESIGN.glob("*.toml") if p.name != "catalog.toml")
KINDS = {"client", "lb", "gateway", "service", "cache", "db", "queue", "store", "cdn", "worker", "search", "ext", "stream"}
GRADES = {"Weak", "Good", "Strong"}


def test_catalog_ids_unique():
    ids = [c["id"] for c in CATALOG]
    assert len(ids) == len(set(ids))
    for c in CATALOG:
        assert c["level"] in {"Easy", "Medium", "Hard"} and c["title"] and c["focus"]


@pytest.mark.parametrize("path", FILES, ids=lambda p: p.stem)
def test_problem(path):
    d = tomllib.loads(path.read_text())
    assert d["id"] == path.stem, "file name must match id"
    entry = next((c for c in CATALOG if c["id"] == d["id"]), None)
    assert entry, "problem must be listed in catalog.toml"
    for k in ("title", "level", "focus"):
        assert d[k] == entry[k], f"{k} differs from catalog.toml"
    nodes = {n["id"]: n for n in d["node"]}
    assert len(nodes) == len(d["node"]), "duplicate node id"
    for n in d["node"]:
        assert n["kind"] in KINDS, n
        assert 70 <= n["x"] <= 930 and 30 <= n["y"] <= 490, f"{n['id']} is off the canvas"
        assert n.get("note"), f"{n['id']} needs a note"
    edges = set()
    for a, b in d["edge"]:
        assert a in nodes and b in nodes, (a, b)
        edges.add(frozenset((a, b)))
    sims = {s["id"] for s in d["sim"]}
    assert len(sims) == len(d["sim"])
    for s in d["sim"]:
        assert s["step"], s["id"]
        for st in s["step"]:
            assert st["from"] in nodes, st
            assert st.get("say"), st
            if st.get("to") and st["to"] != st["from"]:
                assert frozenset((st["from"], st["to"])) in edges, f"{s['id']}: no edge {st['from']} - {st['to']}"
    w = d["walk"]
    assert w["req"]["functional"] and w["req"]["nonfunctional"]
    assert w["entities"] and w["api"] and w["hld"] and w["deep"] and w["say"]["plan"]
    for h in w["hld"]:
        assert h.get("sim", s["id"]) in sims, h
    for q in w["deep"]:
        for o in q["option"]:
            assert o["grade"] in GRADES, o
            assert o.get("sim", s["id"]) in sims, o
