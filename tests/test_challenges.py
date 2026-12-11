"""Checks every Interview Challenge in content/design/challenges/ is complete and consistent.

The browser test tests/e2e/check_challenges.cjs runs each challenge's reference, alternative and broken designs
through the evaluation engine; this file checks the data those runs depend on."""
import json
import tomllib
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
FOLDER = ROOT / "content" / "design" / "challenges"
FILES = sorted(FOLDER.glob("*.toml"))
KINDS = {"client", "dns", "cdn", "lb", "gateway", "web", "app", "worker", "cache", "sql", "nosql", "blob",
         "queue", "kafka", "firewall", "ratelimit", "monitor", "search", "ws", "stream", "ext", "auth",
         "cron", "breaker", "registry", "cdc", "geo", "dwh",
         "gpu", "semcache", "vector", "embed", "guard"}
# AI parts are called by services; a semantic cache stands in front of a model server (bdCanLink in 24a-build-edit.js)
AI_CALLED = {"gpu", "semcache", "vector", "embed", "guard"}
# the option lists the inspector offers for AI parts (BD_AI in src/js/24-build.js)
AI_OPTS = {"model": {"1b", "8b", "70b", "small", "base", "large"}, "gpu": {"l4", "h100"}, "tp": {1, 2, 4, 8},
           "bits": {16, 8, 4, 32}, "prompt": {300, 1000, 4000, 16000}, "output": {50, 250, 1000},
           "vectors": {1e6, 1e7, 1e8, 1e9}, "dims": {384, 768, 1024}, "tokens": {100, 500, 2000}}
SCENS = {"normal", "peak", "spike", "cold", "appfail", "dbfail", "zone", "backlog", "slowdep", "viral", "authfail", "extfail", "indexfail"}
METRICS = {"avail", "p95", "p99", "err", "cost", "depth_max", "drain_s", "writes_stored", "writes_queued",
           "reads_cached", "guarded", "telemetry", "stream_lag"}
LEVELS = {"easy", "medium", "hard"}
# wires a design may not contain; the same rules as bdCanLink in src/js/24a-build-edit.js
NEVER_SEND = {"blob", "monitor", "search", "ext", "registry", "geo", "dwh", "gpu", "vector", "embed", "guard"}


def lesson_ids():
    design = ROOT / "content" / "design"
    ai = ROOT / "content" / "ai-sd"
    problems = {p.stem for d in (design, ai) for p in d.glob("*.toml") if p.stem not in ("catalog", "glossary")}
    concepts = {p.stem for d in (design, ai) for p in (d / "concepts").glob("*.toml") if p.stem != "catalog"}
    return problems, concepts


def check_design(d, where):
    ids = [n["id"] for n in d["nodes"]]
    assert len(ids) == len(set(ids)), f"{where}: duplicate node id"
    kind = {n["id"]: n["kind"] for n in d["nodes"]}
    assert set(kind.values()) <= KINDS, f"{where}: unknown kind {set(kind.values()) - KINDS}"
    assert list(kind.values()).count("client") == 1, f"{where}: needs exactly one Users part"
    seen = set()
    for a, b in d["edges"]:
        assert a in kind and b in kind, f"{where}: wire {a}>{b} names a missing part"
        assert (a, b) not in seen and (b, a) not in seen, f"{where}: duplicate or opposite wire {a}>{b}"
        seen.add((a, b))
        assert kind[a] not in NEVER_SEND, f"{where}: {kind[a]} cannot send requests ({a}>{b})"
        assert kind[b] != "client", f"{where}: nothing sends to Users ({a}>{b})"
        if kind[a] in ("sql", "nosql"):
            assert kind[b] in ("cdc", "monitor"), f"{where}: a database only feeds change data capture ({a}>{b})"
        if kind[b] == "cdc":
            assert kind[a] in ("sql", "nosql"), f"{where}: change data capture reads a database ({a}>{b})"
        if kind[a] == "cdc":
            assert kind[b] in ("kafka", "queue", "monitor"), f"{where}: change data capture publishes to a log ({a}>{b})"
        assert kind[b] != "cron", f"{where}: nothing sends to a scheduler ({a}>{b})"
        if kind[a] == "cron":
            assert kind[b] in ("queue", "kafka", "web", "app", "worker"), f"{where}: a scheduler hands jobs to a queue or servers ({a}>{b})"
        if kind[b] in ("registry", "breaker"):
            assert kind[a] in ("web", "app", "worker"), f"{where}: only services use a {kind[b]} ({a}>{b})"
        if kind[a] == "breaker":
            assert kind[b] in ("ext", "web", "app", "worker", "monitor"), f"{where}: a breaker guards a service or an outside API ({a}>{b})"
        if kind[b] == "dwh":
            assert kind[a] in ("web", "app", "worker", "stream"), f"{where}: a warehouse is fed by servers, workers or streams ({a}>{b})"
        if kind[a] in ("queue", "kafka"):
            assert kind[b] in ("worker", "app", "web", "stream", "monitor"), f"{where}: a queue only feeds compute ({a}>{b})"
        if kind[a] == "cache":
            assert kind[b] in ("sql", "nosql", "blob", "search", "geo", "monitor"), f"{where}: a cache only falls through to storage ({a}>{b})"
        if kind[a] == "stream":
            assert kind[b] in ("sql", "nosql", "blob", "search", "geo", "dwh", "cache", "queue", "kafka", "monitor"), f"{where}: a stream processor only writes results ({a}>{b})"
        if kind[b] == "stream":
            assert kind[a] in ("queue", "kafka"), f"{where}: a stream processor reads a log or queue ({a}>{b})"
        if kind[b] in AI_CALLED:
            ok = ("web", "app", "worker", "semcache") if kind[b] == "gpu" else ("web", "app", "worker")
            assert kind[a] in ok, f"{where}: only services call a {kind[b]} ({a}>{b})"
        if kind[a] == "semcache":
            assert kind[b] in ("gpu", "monitor"), f"{where}: a semantic cache only falls through to a model server ({a}>{b})"
        if kind[b] == "ext":
            assert kind[a] in ("web", "app", "worker", "breaker"), f"{where}: only servers and workers call an outside API ({a}>{b})"
    # every design must be buildable with the editor's controls (src/js/24-build.js: BD_MAX_N and the sliders)
    for n in d["nodes"]:
        assert 1 <= n.get("n", 1) <= 250, f"{where}: {n['id']} has more instances than the editor allows"
        assert 0 <= n.get("hit", 0) <= 0.99, f"{where}: {n['id']} hit rate is above the editor's 99%"
        assert 0 <= n.get("replicas", 0) <= 6 and 1 <= n.get("shards", 1) <= 16, f"{where}: {n['id']} replicas or shards out of the editor's range"
        assert 1 <= n.get("poll", 5) <= 60 and 1 <= n.get("win", 10) <= 60, f"{where}: {n['id']} poll or window out of the editor's range"
        assert n.get("mode", "session") in ("session", "token"), f"{where}: {n['id']} unknown auth mode"
        for k, ok in AI_OPTS.items():
            if k in n and n["kind"] in AI_CALLED:
                assert n[k] in ok, f"{where}: {n['id']} {k}={n[k]} is not an option the editor offers"
    users = next(i for i, k in kind.items() if k == "client")
    assert any(a == users for a, _ in d["edges"]), f"{where}: Users are not connected"


def test_some_challenges():
    assert FILES, "no challenges"


def test_ids_and_titles_unique():
    data = [tomllib.loads(p.read_text()) for p in FILES]
    assert len({d["title"] for d in data}) == len(data), "two challenges share a title"
    # no two challenges may be graded by the same set of tests
    sigs = [json.dumps(sorted((c["scen"], c["metric"], c["op"], c["value"]) for c in d["check"])) for d in data]
    assert len(set(sigs)) == len(sigs), "two challenges have identical tests"


@pytest.mark.parametrize("path", FILES, ids=lambda p: p.stem)
def test_challenge(path):
    d = tomllib.loads(path.read_text())
    assert d["id"] == path.stem, "file name must match id"
    assert d["level"] in LEVELS
    assert d.get("source", "interview") in ("interview", "lesson")
    if d.get("source") == "lesson":
        assert d["lessons"] and d["lessons"][0].startswith("problem:"), "a lesson challenge names its lesson first"
    assert 10 <= d["minutes"] <= 90
    for k in ("title", "brief", "limits"):
        assert len(d[k].strip()) > 20 or k == "title", f"{k} is too short"
    assert len(d["functional"]) >= 2 and len(d["nonfunctional"]) >= 2
    assert len(d["hints"]) >= 3, "at least three progressive hints"
    assert d["topics"] and d["concepts"] and d["experience"]
    problems, concepts = lesson_ids()
    for ref in d.get("lessons", []):
        kind, _, lid = ref.partition(":")
        assert (kind == "problem" and lid in problems) or (kind == "concept" and lid in concepts), f"unknown lesson {ref}"

    # company labels only with a public source, a date when the source gives one, and a stated confidence
    for r in d.get("reported", []):
        assert r["company"] and r["asked"] and r["source"], "a report names the company, the question (in our own words) and the source"
        assert "as_asked" not in r, "reported questions are paraphrased, never quoted"
        assert len(r["verified"]) == 10 and r["verified"][4] == "-", "verified: the date we last checked the source lists it"
        assert r["url"].startswith("https://"), "a report links its source"
        assert r["confidence"] in ("high", "medium", "low")
        assert r["date"] == "" or len(r["date"]) == 10 and r["date"][4] == "-" and r["date"][7] == "-", "date is YYYY-MM-DD or empty"

    T = d["traffic"]
    assert 0 < T["rps"] <= T["peak"] <= T["spike"]
    assert 0 < T["reads"] < 1
    assert T["p95"] < T["p99"] and T["budget"] > 0
    assert T["storage"] and T["availability"]
    # traffic shape (hard challenges): see RigModel.solve in src/js/17-rig.js
    assert 0 <= T.get("hot", 0) < 1 and 0 <= T.get("viral", 0) < 1
    assert T.get("fanout", 1) >= 1 and isinstance(T.get("scatter", False), bool)
    # facts a challenge fixes for the newer parts (RigModel spec.poll, spec.keys, spec.quota)
    assert all(T.get(k, 1) > 0 for k in ("poll", "keys", "quota")) and T.get("poll", 1) <= 60
    # ... and for the second batch (scheduler jobs, geo radius and density, report scans)
    assert all(T.get(k, 1) > 0 for k in ("jobs", "radius", "density", "scan", "days", "keep"))
    assert 0 <= T.get("olap", 0) <= 0.5 and T.get("days", 1) <= T.get("keep", 365) and T.get("radius", 1) <= 20
    # facts an AI challenge fixes for every model server, vector store and guardrail (chAiFacts in 24c)
    assert T.get("prompt", 1000) in AI_OPTS["prompt"] and T.get("output", 250) in AI_OPTS["output"]
    assert T.get("vectors", 1e6) in AI_OPTS["vectors"] and T.get("tokens", 500) in AI_OPTS["tokens"]
    assert T.get("model", "8b") in ("1b", "8b", "70b"), "model: the language model the challenge requires"
    assert 0 <= T.get("repeat", 0) < 1, "repeat: the share of prompts a semantic cache can answer"
    ai = {n["kind"] for n in d["reference"]["nodes"]} & AI_CALLED
    if "gpu" in ai:
        assert "prompt" in T and "output" in T, "a challenge with a model server fixes the prompt and answer lengths"
    if "semcache" in ai:
        assert "repeat" in T, "a challenge with a semantic cache fixes how many prompts repeat" 
    if any(c["scen"] == "viral" for c in d["check"]):
        assert T.get("viral", 0) > T.get("hot", 0), "a viral test needs a viral share above the normal hot share"
    if T.get("hot") or T.get("fanout", 1) > 1 or T.get("scatter"):
        assert d["level"] == "hard", "traffic shapes are for hard challenges"

    checks = d["check"]
    assert len(checks) >= 5, "at least five tests"
    assert len({c["id"] for c in checks}) == len(checks), "duplicate test id"
    assert len({c["scen"] for c in checks}) >= 3, "tests must cover at least three scenarios"
    assert any(c["metric"] == "cost" for c in checks), "every challenge has a budget test"
    for c in checks:
        assert c["scen"] in SCENS, f"unknown scenario {c['scen']}"
        m = c["metric"]
        assert m in METRICS or (m.split(":")[0] in ("util", "reach") and m.split(":")[1] in KINDS), f"unknown metric {m}"
        assert c["op"] in ("<=", ">=")
        assert c["label"] and len(c["fix"]) > 20, f"{c['id']}: needs a label and a useful fix"

    R = d["reference"]
    check_design(R, "reference")
    assert R["summary"] and len(R["decisions"]) >= 3 and len(R["tradeoffs"]) >= 2
    ids = {n["id"] for n in R["nodes"]}
    assert len(R["flow"]) >= 3 and all(f["node"] in ids and f["say"] for f in R["flow"]), "flow steps must name reference parts"
    assert d.get("alt"), "at least one different design that also passes"
    assert d.get("bad"), "at least one broken design that must fail"
    for a in d["alt"]:
        check_design(a, "alt " + a["name"])
    for b in d["bad"]:
        check_design(b, "bad " + b["name"])


def test_every_design_problem_offers_a_challenge():
    """LR2-UX-001: each System Design problem links to a playground challenge (the same system when one exists)."""
    import sys
    sys.path.insert(0, str(ROOT))
    import build
    chs = [tomllib.loads(p.read_text()) for p in sorted((ROOT / "content/design/challenges").glob("*.toml"))]
    chl = build.ch_for_lessons(chs)
    probs = [p["id"] for p in tomllib.loads((ROOT / "content/design/catalog.toml").read_text())["problem"]]
    missing = [p for p in probs if "problem:" + p not in chl]
    assert not missing, missing
    same = [p for p in probs if chl["problem:" + p][2]]
    assert len(same) >= 24, "problems with a challenge of the same system must keep it"
