"""Checks every System Design problem in content/design/ is complete and consistent."""
import tomllib
from pathlib import Path

import pytest

DESIGN = Path(__file__).resolve().parent.parent / "content" / "design"
_CAT = tomllib.loads((DESIGN / "catalog.toml").read_text())
CATALOG, STAGES = _CAT["problem"], {s["id"] for s in _CAT["stage"]}
FILES = sorted(p for p in DESIGN.glob("*.toml") if p.name not in ("catalog.toml", "glossary.toml"))
KINDS = {"client", "lb", "gateway", "service", "cache", "db", "queue", "store", "cdn", "worker", "search", "ext", "stream"}
GRADES = {"Weak", "Good", "Strong"}


def test_catalog_ids_unique():
    ids = [c["id"] for c in CATALOG]
    assert len(ids) == len(set(ids))
    for c in CATALOG:
        assert c["level"] in {"Easy", "Medium", "Hard"} and c["title"] and c["focus"]
        assert c["stage"] in STAGES, f"{c['id']}: unknown stage"
        assert "like" not in c, "problems are not labelled with a company's product"


@pytest.mark.parametrize("path", FILES, ids=lambda p: p.stem)
def test_problem(path):
    check_problem(path, CATALOG, KINDS)


def check_problem(path, catalog, kinds):
    """One problem file against its catalog. AI System Design (tests/test_ai_sd.py) checks its problems with this too."""
    d = tomllib.loads(path.read_text())
    assert d["id"] == path.stem, "file name must match id"
    assert "like" not in d, "problems are not labelled with a company's product"
    entry = next((c for c in catalog if c["id"] == d["id"]), None)
    assert entry, "problem must be listed in catalog.toml"
    for k in ("title", "level", "focus"):
        assert d[k] == entry[k], f"{k} differs from catalog.toml"
    nodes = {n["id"]: n for n in d["node"]}
    assert len(nodes) == len(d["node"]), "duplicate node id"
    for n in d["node"]:
        assert n["kind"] in kinds, n
        assert 70 <= n["x"] <= 930 and 30 <= n["y"] <= 490, f"{n['id']} is off the canvas"
        assert n.get("note"), f"{n['id']} needs a note"
        assert n.get("tools"), f"{n['id']} needs real-world tool examples"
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
            for box in st.get("data", {}):
                assert box in nodes, f"{s['id']}: data for unknown box {box}"
            if "ask" in st:
                a = st["ask"]
                assert a["q"] and len(a["options"]) >= 2 and 0 <= a["answer"] < len(a["options"]) and a["why"], st
            if "ms" in st:
                assert isinstance(st["ms"], int) and st["ms"] >= 0 and st.get("took"), st
            if "wait" in st:
                assert isinstance(st["wait"], str) and st["wait"] and "ms" not in st, st
            if "who" in st:
                assert st["who"] in nodes
            if st.get("to") and st["to"] != st["from"]:
                assert frozenset((st["from"], st["to"])) in edges, f"{s['id']}: no edge {st['from']} - {st['to']}"
        for box in s.get("data", {}):
            assert box in nodes, f"{s['id']}: data for unknown box {box}"
    assert d.get("analogy"), "every problem needs an everyday comparison"
    assert all(st.get("talk") for s in d["sim"] if "live" not in s for st in s["step"]), "every step of a request needs a talk line"
    assert sum(1 for s in d["sim"] for st in s["step"] if "ask" in st) >= 2, "at least two guess questions"
    w = d["walk"]
    assert w["req"]["functional"] and (w["req"].get("nonfunctional") or w["req"].get("nfr"))
    for r in w["req"].get("nfr", []):
        assert r["need"] and r["target"] and r["drives"], r
    for q in w["req"].get("questions", []):
        assert q["q"] and q["a"], q
    for c in w["req"].get("capacity", []):
        assert c["q"] and c["calc"] and c["result"], c
    for e in w["entities"]:
        assert e.get("fields") or e.get("field"), e["name"]
        for f in e.get("field", []):
            assert f["name"] and f["type"] and "note" in f, f
    for a in w["api"]:
        for x in a.get("errors", []):
            assert x["code"].isdigit() and x["when"], x
    if "store" in w:
        assert w["store"]["pick"] and w["store"]["why"]
    for t in w.get("tradeoffs", []):
        assert t["choice"] and t["pick"] and t["over"] and t["why"], t
    for x in w["say"].get("strong", []):
        assert x["weak"] and x["strong"], x
    # every problem is taught at full depth: a playground and an expert walkthrough
    assert "play" in d, "needs a [play] playground"
    check_play(d["play"], nodes)
    r = w["req"]
    assert len(r.get("questions", [])) >= 3 and r.get("nfr") and len(r.get("capacity", [])) >= 3, "requirements need questions, an nfr table and capacity maths"
    assert all(e.get("field") for e in w["entities"]), "entities need typed fields"
    assert w.get("store") and len(w.get("tradeoffs", [])) >= 2, "needs a data store and trade-offs"
    assert any(a.get("response") for a in w["api"]), "at least one API needs a response example"
    assert w["say"].get("strong") and w["say"].get("lines"), "needs strong phrasing and lines worth saying"
    # our own ten-step journey (src/js/12c-journey.js) replaces timed interview plans and level rubrics
    assert "plan" not in w["say"] and "levels" not in w["say"], "no timed interview plan or level rubric: the journey covers this"
    assert w["entities"] and w["api"] and w["hld"] and w["deep"]
    for h in w["hld"]:
        assert h.get("sim", s["id"]) in sims, h
    for q in w["deep"]:
        for o in q["option"]:
            assert o["grade"] in GRADES, o
            assert o.get("sim", s["id"]) in sims, o
    check_arch(d.get("arch"), nodes)


def check_arch(arch, nodes):
    """The final "Overall architecture and flow" step: how the design solves the problem, where it strains,
    what breaks, and what to say. Risks must name real parts of this design, never new infrastructure."""
    assert arch, "needs an [arch] section for the final Overall architecture and flow step"
    assert arch.get("solves") and len(arch["solves"]) >= 80, "arch.solves: say how the whole design solves the problem"
    assert len(arch.get("takeaways", [])) >= 3 and all(t.strip() for t in arch["takeaways"]), "at least three interview takeaways"
    risks = arch.get("risk", [])
    kinds = {r["kind"] for r in risks}
    assert {"bottleneck", "failure"} <= kinds, "needs at least one bottleneck and one failure scenario"
    for r in risks:
        assert r["kind"] in ("bottleneck", "failure"), r
        assert r["node"] in nodes, f"arch risk names unknown part {r['node']}"
        assert r.get("what") and r.get("then"), r


def check_play(play, nodes):
    """The "Run it yourself" playground: flows follow real boxes, overrides and goals are sane."""
    assert play.get("intro") and play.get("flow") and play.get("goal")
    assert abs(sum(f["share"] for f in play["flow"]) - 1) < 1e-6, "flow shares must add up to 1"
    for f in play["flow"]:
        assert f["name"] and len(f["path"]) >= 2, f
        assert all(p in nodes for p in f["path"]), f
        if "cache" in f:
            assert f["cache"] in f["path"] and nodes[f["cache"]]["kind"] in ("cache", "cdn", "semcache"), f
            assert 0 < f.get("hit", 0.9) < 1, f
    for o in play.get("node", []):
        assert o["id"] in nodes, o
        assert o.get("n", 1) >= 1 and o.get("cap", 1) > 0, o
    for g in play["goal"]:
        assert g["text"], g
        assert set(g) <= {"text", "rps", "p95", "err", "cost", "cache", "killed", "overload", "hold", "win"}, g
        assert any(k in g for k in ("rps", "p95", "err", "cost", "cache", "killed", "overload")), g
        if "overload" in g:
            assert g["overload"] in nodes, g
