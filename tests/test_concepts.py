"""Checks every System Design concept in content/design/concepts/ is complete and consistent."""
import re
import tomllib
from pathlib import Path

import pytest

from test_design import CATALOG as PROBLEMS, GRADES, KINDS, check_play

FOLDER = Path(__file__).resolve().parent.parent / "content" / "design" / "concepts"
CAT = tomllib.loads((FOLDER / "catalog.toml").read_text())
STAGES = {s["id"] for s in CAT["stage"]}
FILES = sorted(p for p in FOLDER.glob("*.toml") if p.name != "catalog.toml")
CONCEPT_KINDS = KINDS | {"dns"}
# the labs: each is a top-level `kind: {` entry in src/js/15*.js
LABS = {m for p in (FOLDER.parents[2] / "src" / "js").glob("15*.js") for m in re.findall(r"^([a-z]+): \{", p.read_text(), re.M)}


def test_catalog():
    ids = [c["id"] for c in CAT["concept"]]
    assert len(ids) == len(set(ids)), "duplicate concept id"
    assert not set(ids) & {p["id"] for p in PROBLEMS}, "a concept and a problem share an id"
    assert len(STAGES) == len(CAT["stage"])
    for s in CAT["stage"]:
        assert s["title"] and s["blurb"]
    for c in CAT["concept"]:
        assert c["stage"] in STAGES and c["title"] and c["focus"], c


@pytest.mark.parametrize("path", FILES, ids=lambda p: p.stem)
def test_concept(path):
    check_concept(path, CAT, {p["id"] for p in PROBLEMS})


def check_concept(path, cat, problem_ids, kinds=CONCEPT_KINDS):
    """One concept file against its catalog. AI System Design (tests/test_ai_sd.py) checks its concepts with this too."""
    d = tomllib.loads(path.read_text())
    assert d["id"] == path.stem, "file name must match id"
    entry = next((c for c in cat["concept"] if c["id"] == d["id"]), None)
    assert entry, "concept must be listed in concepts/catalog.toml"
    for k in ("title", "stage", "focus"):
        assert d[k] == entry[k], f"{k} differs from the catalog"
    assert d.get("summary") and d.get("analogy"), "needs a summary and an everyday comparison"
    nodes = {n["id"]: n for n in d["node"]}
    assert len(nodes) == len(d["node"]), "duplicate node id"
    assert d.get("icon", "service") in kinds
    for n in d["node"]:
        assert n["kind"] in kinds, n
        assert 70 <= n["x"] <= 930 and 30 <= n["y"] <= 490, f"{n['id']} is off the canvas"
        assert n.get("note") and n.get("tools"), f"{n['id']} needs a note and real tools"
    edges = set()
    for a, b in d["edge"]:
        assert a in nodes and b in nodes, (a, b)
        edges.add(frozenset((a, b)))
    sims = {s["id"] for s in d["sim"]}
    live = [s for s in d["sim"] if "live" in s]   # a live chapter (13s-story.js): one board, a running model, no static steps
    assert len(sims) == len(d["sim"]) and (live or len(sims) >= 2), "at least two chapters, with unique ids"
    for s in live:
        assert s["live"] == d["id"] and s is d["sim"][0] and (ROOT / f"src/js/14-{d['id']}.js").exists(), "a live chapter comes first and has its own model"
        assert s["title"] and s["intro"] and s["outro"] and len(s["step"]) >= 8, "the story: scenario, how it works, problem, impact, solution, trade-off, complete design"
        assert all(st.get(k) for st in s["step"] for k in ("msg", "kind", "t", "say", "idea")), "every live step has a name, a title, words and an idea to keep"
        assert {"how it works", "problem", "solution", "complete design"} <= {st["kind"] for st in s["step"]}
        assert all("set" in st or "panel" in st for st in s["step"]), "every live step changes the model or shows a picture of it"
    asks = 0
    for s in d["sim"]:
        if "live" in s:
            continue
        assert s["title"] and s.get("intro") and s.get("outro") and s["step"], s["id"]
        for box in s.get("data", {}):
            assert box in nodes, f"{s['id']}: data for unknown box {box}"
        for st in s["step"]:
            assert st["from"] in nodes and st.get("say") and st.get("talk"), st
            for box in st.get("data", {}):
                assert box in nodes, f"{s['id']}: data for unknown box {box}"
            for key in ("down", "up"):
                assert all(x in nodes for x in st.get(key, [])), st
            for key in ("cut", "heal"):
                assert all(frozenset(e) in edges for e in st.get(key, [])), st
            if "ask" in st:
                asks += 1
                a = st["ask"]
                assert a["q"] and len(a["options"]) >= 2 and 0 <= a["answer"] < len(a["options"]) and a["why"], st
            if "ms" in st:
                assert isinstance(st["ms"], int) and st["ms"] >= 0 and st.get("took"), st
            if "wait" in st:
                assert isinstance(st["wait"], str) and st["wait"] and "ms" not in st, st
            if st.get("to") and st["to"] != st["from"]:
                assert st["to"] in nodes
                assert frozenset((st["from"], st["to"])) in edges, f"{s['id']}: no edge {st['from']} - {st['to']}"
            for box, v in st.get("data", {}).items():
                if nodes[box]["x"] <= 90 or nodes[box]["x"] >= 820:
                    assert len(v) <= 22, f"{s['id']}: data chip on {box} is too long to fit: {v!r}"
    assert live or asks >= 4, "at least four guess questions across the chapters"
    assert "play" in d, "every concept needs live traffic in Run it yourself: a [play] playground"
    assert "lab" not in d or d["lab"] in LABS, "unknown lab"
    if "play" in d:
        check_play(d["play"], nodes)

    L = d["learn"]
    assert len(L["idea"]) >= 2 and L.get("key") and len(L["key"]) >= 4, "the idea needs paragraphs and words to know"
    for k in L["key"]:
        assert k["term"] and k["means"], k
    for f in L.get("flow", []):
        assert f["t"] and f["d"], f
    assert len(L["how"]) >= len(d["sim"]), "explain every chapter in How it works"
    watched = set()
    for h in L["how"]:
        assert h["title"] and h["text"], h
        if "sim" in h:
            assert h["sim"] in sims, h
            watched.add(h["sim"])
    assert watched == sims, "every chapter needs a Watch it button in How it works"
    assert len(L["choose"]) >= 2, "at least two choices"
    for q in L["choose"]:
        assert q["q"] and len(q["option"]) >= 2, q
        for o in q["option"]:
            assert o["grade"] in GRADES and o["name"] and o["text"], o
            assert o.get("sim", next(iter(sims))) in sims, o
        assert any(o["grade"] == "Strong" for o in q["option"]), q["q"]
    for t in L.get("tradeoffs", []):
        assert t["choice"] and t["pick"] and t["over"] and t["why"], t
    I = L["interview"]
    assert I["when"] and I.get("say") and I.get("traps"), "In interviews needs when, say and traps"
    for x in I["say"]:
        assert x["weak"] and x["strong"], x
    for r in L.get("related", []):
        assert r in problem_ids, f"related problem {r} does not exist"
    assert len(L["check"]) >= 4, "at least four Check yourself questions"
    for q in L["check"]:
        assert q["q"] and len(q["options"]) >= 2 and 0 <= q["answer"] < len(q["options"]) and q["why"], q


ROOT = FOLDER.parents[2]
SQL_IDS = {c["id"] for p in (ROOT / "content" / "sql" / "concepts").glob("*.toml") for c in tomllib.loads(p.read_text()).get("concept", [])}
NOSQL_IDS = {l["id"] for p in (ROOT / "content" / "nosql" / "lessons").glob("*.toml") for l in tomllib.loads(p.read_text()).get("lesson", [])}


def test_every_listed_concept_is_written():
    """The list never shows a lesson that does not exist (no 'Soon' rows)."""
    written = {p.stem for p in FILES}
    assert {c["id"] for c in CAT["concept"]} == written


def test_prerequisites_come_first():
    order = [c["id"] for c in CAT["concept"]]
    for c in CAT["concept"]:
        for n in c.get("needs", []):
            assert n in order and order.index(n) < order.index(c["id"]), f"{c['id']} needs {n}, which must come earlier"


def test_stages_in_order():
    """Concepts of one stage sit together, in the order of the stages."""
    st = [s["id"] for s in CAT["stage"]]
    seq = [st.index(c["stage"]) for c in CAT["concept"]]
    assert seq == sorted(seq)


def test_deeper_links_exist():
    for c in CAT["concept"]:
        for ref in c.get("deeper", []):
            kind, _, rid = ref.partition("/")
            assert (kind == "sql" and rid in SQL_IDS) or (kind == "nosql" and rid in NOSQL_IDS), f"{c['id']}: {ref} is not a lesson"
