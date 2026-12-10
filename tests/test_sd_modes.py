"""Operate it: the list the page uses to show the tab before the labs bundle loads (OP_LABS in 20-ops.js)
must name exactly the chapters that have a scenario (OPLAB[...] in the 15z-ops-*.js and 15z-live-*.js files), and
every scenario must name a lab that exists (or, live:true, a chapter with live traffic) and carry all eight beats plus
test clicks for each goal."""
import pathlib
import re

JS = pathlib.Path(__file__).resolve().parent.parent / "src" / "js"
BEATS = ["problem", "observe", "experiment", "concept", "why", "challenge", "test", "takeaway"]


def op_labs():
    src = (JS / "20-ops.js").read_text()
    m = re.search(r"OP_LABS = new Set\(\[(.*?)\]\)", src, re.S)
    return re.findall(r"'([^']+)'", m.group(1))


def scenarios():
    out = {}
    for f in sorted([*JS.glob("15z-ops-*.js"), *JS.glob("15z-live-*.js")]):
        src = f.read_text()
        heads = list(re.finditer(r"^OPLAB(?:\.([\w]+)|\['([\w-]+)'\]) = \{", src, re.M))
        for i, h in enumerate(heads):
            end = heads[i + 1].start() if i + 1 < len(heads) else len(src)
            out[h.group(1) or h.group(2)] = (f.name, src[h.start():end])
    return out


def live_chapters():
    """chapters whose Run it yourself is live traffic only: a [play] section and no lab"""
    import tomllib
    root = JS.parent.parent / "content"
    out = set()
    for f in [*root.glob("design/*.toml"), *root.glob("design/concepts/*.toml"), *root.glob("ai-sd/*.toml"), *root.glob("ai-sd/concepts/*.toml")]:
        if f.name == "catalog.toml":
            continue
        d = tomllib.loads(f.read_text())
        if "play" in d and not d.get("lab"):
            out.add(d["id"])
    return out


def test_every_live_chapter_has_a_scenario():
    """the owner's rule (10 Dec 2026): every System Design chapter has Operate it with its own scenario"""
    hand = set(re.findall(r"^OPS\['([\w-]+)'\] = \{", (JS / "20-ops.js").read_text(), re.M))   # the hand-built Operate labs
    assert hand >= {"caching", "load-balancing", "queues", "replication", "sharding"}
    assert sorted(live_chapters() - set(scenarios()) - hand) == []


def test_op_labs_matches_scenarios():
    names = op_labs()
    assert len(names) == len(set(names)), "OP_LABS has a duplicate"
    assert sorted(names) == sorted(scenarios())


def test_scenarios_are_complete():
    labs = "".join(p.read_text() for p in JS.glob("15*-labs*.js"))
    live = live_chapters()
    for cid, (fname, body) in scenarios().items():
        if re.search(r"^\s*live: true,", body, re.M):
            assert cid in live, f"{cid}: live scenario but the chapter has no live traffic ([play]) or has a lab"
        else:
            lab = re.search(r"lab: '([\w-]+)'", body).group(1)
            assert re.search(rf"^\s*'?{re.escape(lab)}'?\s*:\s*\{{", labs, re.M), f"{cid}: no lab {lab}"
        for b in BEATS:
            assert re.search(rf"\b{b}: \{{", body), f"{cid} ({fname}): missing beat {b}"
        via = re.search(r"via: \{(.*)\}", body, re.S).group(1)
        for b in ("observe", "experiment", "challenge"):
            assert f"{b}:" in via, f"{cid}: no test clicks for {b}"
        assert body.count("{q:") >= 3, f"{cid}: fewer than 3 quiz questions"
