"""AI System Design (content/ai-sd/): every concept and problem is complete, the lists and files agree, links point
at real lessons, and the serving maths in src/js/70-aisd-0-model.js matches the independent copy in aisd_serve.py."""
import json
import math
import re
import shutil
import subprocess
import tomllib
from pathlib import Path

import pytest

from aisd_serve import embed, guard, lora, serve, vector
from test_concepts import CONCEPT_KINDS, check_concept
from test_concepts import CAT as SD_CCAT
from test_design import CATALOG as SD_PROBLEMS
from test_design import check_problem

ROOT = Path(__file__).resolve().parent.parent
FOLDER = ROOT / "content" / "ai-sd"
CAT = tomllib.loads((FOLDER / "catalog.toml").read_text())
CCAT = tomllib.loads((FOLDER / "concepts" / "catalog.toml").read_text())
CFILES = sorted(p for p in (FOLDER / "concepts").glob("*.toml") if p.name != "catalog.toml")
PFILES = sorted(p for p in FOLDER.glob("*.toml") if p.name != "catalog.toml")
KINDS = CONCEPT_KINDS | {"gpu", "vector", "embed", "semcache", "guard"}
PROBLEM_IDS = {p["id"] for p in CAT["problem"]} | {p["id"] for p in SD_PROBLEMS}


def test_concept_catalog():
    ids = [c["id"] for c in CCAT["concept"]]
    assert len(ids) == len(set(ids)), "duplicate concept id"
    assert ids, "at least one concept"
    stages = [s["id"] for s in CCAT["stage"]]
    for s in CCAT["stage"]:
        assert s["title"] and s["blurb"], s
    for c in CCAT["concept"]:
        assert c["stage"] in stages and c["title"] and c["focus"], c
    seq = [stages.index(c["stage"]) for c in CCAT["concept"]]
    assert seq == sorted(seq), "concepts of one stage sit together, in stage order"
    assert all(any(c["stage"] == s for c in CCAT["concept"]) for s in stages), "a stage with no concept would be an empty heading"


def test_every_listed_concept_is_written():
    assert {c["id"] for c in CCAT["concept"]} == {p.stem for p in CFILES}


def test_ids_do_not_clash_with_system_design():
    sd = {c["id"] for c in SD_CCAT["concept"]} | {p["id"] for p in SD_PROBLEMS}
    assert not ({p.stem for p in CFILES} | {p.stem for p in PFILES}) & sd


INSIDE = {f"{k}/{l['id']}" for k in ("llm", "ml") for f in (ROOT / "content" / k / "lessons").glob("*.toml")
          for l in tomllib.loads(f.read_text())["lesson"]}


def test_needs_and_inside_links():
    order = [c["id"] for c in CCAT["concept"]]
    sd = {c["id"] for c in SD_CCAT["concept"]}
    for c in CCAT["concept"]:
        for n in c.get("needs", []):
            assert n in sd or (n in order and order.index(n) < order.index(c["id"])), f"{c['id']} needs {n}: an earlier AI concept or a System Design concept"
        for r in c.get("inside", []):
            assert r in INSIDE, f"{c['id']} links {r}, which is not a written LLM or ML lesson"


@pytest.mark.parametrize("path", CFILES, ids=lambda p: p.stem)
def test_concept(path):
    check_concept(path, CCAT, PROBLEM_IDS, KINDS)


@pytest.mark.parametrize("path", PFILES, ids=lambda p: p.stem)
def test_problem(path):
    check_problem(path, CAT["problem"], KINDS)


def test_problem_catalog():
    stages = {s["id"] for s in CAT["stage"]}
    ids = [p["id"] for p in CAT["problem"]]
    assert len(ids) == len(set(ids))
    for p in CAT["problem"]:
        assert p["stage"] in stages and p["level"] in {"Easy", "Medium", "Hard"} and p["title"] and p["focus"], p
        assert (FOLDER / f"{p['id']}.toml").exists() or p["id"] in {x["id"] for x in SD_PROBLEMS}, f"{p['id']} has no file"
        sd = next((x for x in SD_PROBLEMS if x["id"] == p["id"]), None)
        if sd:  # a System Design problem listed here keeps its own title, level and focus
            assert (p["title"], p["level"], p["focus"]) == (sd["title"], sd["level"], sd["focus"]), p["id"]


def test_free_preview_is_pinned_by_id():
    assert {c["id"] for c in CCAT["concept"] if c.get("free")} <= {"ai-request-path", "tokens-cost", "streaming-tokens", "ai-capacity"}


# ---------- the serving maths ----------
CASES = [{}, {"batching": False}, {"paged": False}, {"model": "70b"}, {"model": "70b", "tp": 2}, {"model": "70b", "tp": 4},
         {"model": "70b", "bits": 8, "tp": 2}, {"model": "70b", "bits": 4}, {"gpu": "l4"}, {"gpu": "l4", "bits": 4},
         {"prompt": 8000}, {"prompt": 200, "output": 50}, {"prompt": 4000, "output": 1000, "tp": 2}, {"batch": 32},
         {"batch": 64, "paged": False}, {"shared": 500}, {"shared": 3000, "prompt": 3500}, {"shared": 500, "paged": False},
         {"extra": 5e9}, {"extra": 27.3e6 * 100, "shared": 800},
         {"model": "1b", "prompt": 1500, "output": 40, "batch": 16}, {"model": "1b", "gpu": "l4"}]


def classic(text: str) -> str:
    """A pure-function part of an ES module as a plain script for node -e: no import lines, no export keywords
    (the parts these tests cut out use nothing they import)."""
    return re.sub(r"^export ", "", re.sub(r"^import [^\n]*\n", "", text, flags=re.M), flags=re.M)


def js_serve(cases):
    src = (ROOT / "src" / "js" / "70-aisd-0-model.js").read_text()
    head = classic(src[: src.index("/* ---------- the lessons")])
    prog = head + f"\nconsole.log(JSON.stringify({json.dumps(cases)}.map(o=>{{ const S = aiServe(o); return {{batch:S.batch, rps:S.rps, step:S.step, ttft:S.ttft, usd:S.usdHour}}; }})));"
    return json.loads(subprocess.run(["node", "-e", prog], capture_output=True, text=True, check=True).stdout)


@pytest.mark.skipif(not shutil.which("node"), reason="needs Node to run the JavaScript model")
def test_js_and_python_models_agree():
    for o, j in zip(CASES, js_serve(CASES)):
        p = serve(**o)
        assert j["batch"] == p["batch"], o
        for k, pk in (("rps", "rps"), ("step", "step"), ("ttft", "ttft"), ("usd", "usd_hour")):
            assert math.isclose(j[k], p[pk], rel_tol=1e-9, abs_tol=1e-12), (o, k, j[k], p[pk])


def test_model_behaves_like_the_physics():
    base = serve()
    assert base["batch"] == 256 and 20 < base["rps"] < 30, base               # an 8B model on one H100: about 25 answers/s
    assert serve(batching=False)["rps"] * 20 < base["rps"], "batching must multiply throughput"
    assert serve(paged=False)["batch"] < base["batch"], "a static cache reserves the whole window, so fewer requests fit"
    assert not serve(model="70b")["fits"], "140 GB of 16-bit weights cannot fit in one 80 GB GPU"
    assert serve(model="70b", bits=4)["fits"], "4-bit weights (35 GB) fit"
    assert serve(model="70b", tp=4)["rps"] > serve(model="70b", tp=2)["rps"], "more GPUs per copy leave room for a bigger batch"
    assert serve(prompt=8000)["rps"] < base["rps"] / 4, "long prompts cost prefill time and cache memory"
    assert serve(gpu="l4", batching=False)["step"] > serve(batching=False)["step"] * 4, "an L4 has about a tenth of the H100's memory bandwidth"
    assert base["step"] > serve(batch=32)["step"] * 3, "a full batch also reads 256 prompts in chunks, so the step is compute-bound"
    assert serve(batch=32)["batch"] == 32 and serve(batch=32)["step"] < base["step"], "a smaller batch steps faster but finishes fewer answers"
    assert serve(shared=500)["rps"] > base["rps"] and serve(shared=500)["mem_batch"] > base["mem_batch"], "a shared prefix saves prefill and cache"


def test_lab_keys_unique():
    """LABS is one object across src/js/15*.js: a second `stream: {` silently replaces the first lab."""
    keys = [m for p in sorted((ROOT / "src" / "js").glob("15*.js")) for m in re.findall(r"^([a-zA-Z]+): \{$", p.read_text(), re.M)]
    dupes = sorted({k for k in keys if keys.count(k) > 1})
    assert not dupes, f"lab keys defined twice: {dupes}"


# ---------- the retrieval maths ----------
VCASES = [{}, {"n": 1e8}, {"n": 1e8, "bits": 8}, {"n": 1e9}, {"dims": 1536, "ef": 96}, {"ef": 32}, {"dims": 384, "n": 5e7},
          {"n": 1e6, "exact": True}, {"n": 3e7, "exact": True, "dims": 1536}]
ECASES = [{}, {"model": "small"}, {"model": "large", "chunk": 800}, {"gpu": "h100"}]


@pytest.mark.skipif(not shutil.which("node"), reason="needs Node to run the JavaScript model")
def test_js_and_python_retrieval_agree():
    a = (ROOT / "src" / "js" / "70-aisd-0-model.js").read_text()
    b = (ROOT / "src" / "js" / "70-aisd-1-retrieval.js").read_text()
    prog = (classic(a[: a.index("/* ---------- the lessons")] + b[: b.index("/* ---------- the retrieval parts")])
            + f"\nconsole.log(JSON.stringify([{json.dumps(VCASES)}.map(o=>{{ const V = aiVector(o); return [V.shards, V.comps, V.qps, V.ms, V.usdMonth]; }}),"
            + f" {json.dumps(ECASES)}.map(o=>{{ const E = aiEmbed(o); return [E.tokS, E.chunkS, E.queryS, E.queryMs]; }})]));")
    jv, je = json.loads(subprocess.run(["node", "-e", prog], capture_output=True, text=True, check=True).stdout)
    for o, j in zip(VCASES, jv):
        p = vector(**o)
        assert [j[0], j[1]] == [p["shards"], p["comps"]], o
        for x, y in zip(j[2:], (p["qps"], p["ms"], p["usd_month"])):
            assert math.isclose(x, y, rel_tol=1e-9), (o, x, y)
    for o, j in zip(ECASES, je):
        p = embed(**o)
        for x, y in zip(j, (p["tok_s"], p["chunk_s"], p["query_s"], p["query_ms"])):
            assert math.isclose(x, y, rel_tol=1e-9), (o, x, y)


def test_retrieval_behaves_like_its_calibration():
    # Weaviate's published DBPedia OpenAI run: 1M × 1,536, M 16, ef 96, about 5,600 queries/s on 16 vCPUs
    one = vector(dims=1536, ef=96)
    on16 = one["qps"] / 0.7 * 16 / 8
    assert 4500 < on16 < 6500, on16
    assert vector(n=1e8)["shards"] > vector(n=1e8, bits=8)["shards"] * 2, "int8 cuts memory per vector about 3×"
    assert vector(n=1e6, exact=True)["qps"] * 500 < vector()["qps"], "exact search compares the query with every vector"
    assert embed(model="small")["tok_s"] > embed(model="large")["tok_s"] * 9


# ---------- the traffic-control maths ----------
GCASES = [{}, {"tokens": 2000}, {"model": "base", "tokens": 300}]
LCASES = [{}, {"rank": 8, "n": 100}, {"model": "70b", "rank": 64, "n": 20}]


@pytest.mark.skipif(not shutil.which("node"), reason="needs Node to run the JavaScript model")
def test_js_and_python_traffic_agree():
    a = (ROOT / "src" / "js" / "70-aisd-0-model.js").read_text()
    b = (ROOT / "src" / "js" / "70-aisd-1-retrieval.js").read_text()
    c = (ROOT / "src" / "js" / "70-aisd-2-traffic.js").read_text()
    prog = (classic(a[: a.index("/* ---------- the lessons")] + b[: b.index("/* ---------- the retrieval parts")] + c[: c.index("/* ---------- the parts")])
            + f"\nconsole.log(JSON.stringify([{json.dumps(GCASES)}.map(o=>{{ const G = aiGuard(o); return [G.qps, G.ms]; }}),"
            + f" {json.dumps(LCASES)}.map(o=>{{ const L = aiLora(o); return [L.params, L.bytes, L.total, L.share]; }})]));")
    jg, jl = json.loads(subprocess.run(["node", "-e", prog], capture_output=True, text=True, check=True).stdout)
    for o, j in zip(GCASES, jg):
        p = guard(**o)
        assert all(math.isclose(x, y, rel_tol=1e-9) for x, y in zip(j, (p["qps"], p["ms"]))), o
    for o, j in zip(LCASES, jl):
        p = lora(**o)
        assert all(math.isclose(x, y, rel_tol=1e-9) for x, y in zip(j, (p["params"], p["bytes"], p["total"], p["share"]))), o


def test_traffic_numbers_are_sane():
    one = lora()
    assert 20e6 < one["bytes"] < 35e6, "a rank-16 adapter on an 8B model is tens of MB"
    assert one["share"] < 0.005, "an adapter is a fraction of a percent of the model"
    assert serve(extra=lora(n=100)["total"])["mem_batch"] < serve()["mem_batch"], "adapters take memory from the KV cache"
    assert 800 < guard()["qps"] < 1000 and guard()["ms"] < 10


def test_ai_files_do_not_redeclare_globals():
    """All src/js files share one script scope: a second top-level `const aiCos` stops the whole page."""
    files = [p for p in sorted((ROOT / "src" / "js").glob("*.js")) if re.match(r"(70-aisd|15[mnop]-)", p.name)]
    names = [m for p in files for m in re.findall(r"^(?:const|let|function)\s+([A-Za-z_$][\w$]*)", p.read_text(), re.M)]
    dupes = sorted({n for n in names if names.count(n) > 1})
    assert not dupes, f"declared twice: {dupes}"


def test_interview_bank():
    """content/ai-sd/interview/: the "AI Design" topic of the Interview section (src/js/32-interview.js). At least 100
    questions from junior to senior, the same fields as the other banks, ids unique across every bank, and every `see`
    opens something real: an AI or SD lesson or problem (sd/<id>), a playground challenge (build/<id>), or an LLM or
    ML lesson (llm/<id>, ml/<id>)."""
    import sys
    sys.path.insert(0, str(ROOT))
    import build
    qs = build.load_aisd_interview()
    assert len(qs) >= 100, f"only {len(qs)} questions"
    levels = [q["level"] for q in qs]
    assert set(levels) == {"Junior", "Mid-level", "Senior"} and min(levels.count(x) for x in set(levels)) >= 15
    other = ({q["id"] for t in build.load_interview() for q in t["q"]} | {q["id"] for q in build.load_sql_interview()}
             | {q["id"] for q in build.load_nosql_interview()} | {q["id"] for q in build.load_llm_interview()}
             | {q["id"] for q in build.load_ml_interview()})
    ids = [q["id"] for q in qs]
    assert len(set(ids)) == len(ids), "duplicate ids"
    assert not set(ids) & other, "id clashes with another question bank"
    lessons = lambda folder: {l["id"] for p in (ROOT / "content" / folder / "lessons").glob("*.toml") for l in tomllib.loads(p.read_text()).get("lesson", [])}
    _, sd_problems, _ = build.load_design()
    _, sd_concepts = build.load_concepts()
    targets = {
        "sd": set(sd_problems) | set(sd_concepts) | {c["id"] for c in CCAT["concept"]} | {p["id"] for p in CAT["problem"]},
        "build": {c["id"] for c in build.load_challenges()},
        "llm": lessons("llm"), "ml": lessons("ml"),
    }
    required = {"id", "level", "area", "q", "answer", "points", "trap", "follow", "see"}
    for q in qs:
        assert re.fullmatch(r"aiq-[a-z0-9-]+", q["id"]), q["id"]
        assert set(q) == required, (q["id"], set(q) ^ required)
        for f in ("q", "trap", "follow"):
            assert len(q[f].strip()) >= 12, (q["id"], f)
        assert len(q["answer"]) >= 120, q["id"]
        assert 3 <= len(q["points"]) <= 6 and len(set(q["points"])) == len(q["points"]), q["id"]
        assert "TODO" not in str(q) and "coming soon" not in str(q).lower(), q["id"]
        assert q["see"], f"{q['id']}: nothing to open"
        for ref in q["see"]:
            kind, _, ident = ref.partition("/")
            assert ident in targets.get(kind, ()), f"{q['id']}: {ref} opens nothing"
    # the AI challenges in the Architecture Playground are all reachable from at least one question
    ai_ch = {p.stem for p in (ROOT / "content" / "design" / "challenges").glob("*.toml") if 56 <= tomllib.loads(p.read_text())["order"] <= 67}
    linked = {r.partition("/")[2] for q in qs for r in q["see"] if r.startswith("build/")}
    assert ai_ch <= linked, f"AI challenges no question links to: {sorted(ai_ch - linked)}"
