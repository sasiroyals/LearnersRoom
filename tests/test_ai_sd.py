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

from aisd_serve import serve
from test_concepts import CONCEPT_KINDS, check_concept
from test_concepts import CAT as SD_CCAT
from test_design import CATALOG as SD_PROBLEMS

ROOT = Path(__file__).resolve().parent.parent
FOLDER = ROOT / "content" / "ai-sd"
CAT = tomllib.loads((FOLDER / "catalog.toml").read_text())
CCAT = tomllib.loads((FOLDER / "concepts" / "catalog.toml").read_text())
CFILES = sorted(p for p in (FOLDER / "concepts").glob("*.toml") if p.name != "catalog.toml")
PFILES = sorted(p for p in FOLDER.glob("*.toml") if p.name != "catalog.toml")
KINDS = CONCEPT_KINDS | {"gpu", "vector"}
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


def test_needs_and_inside_links():
    order = [c["id"] for c in CCAT["concept"]]
    sd = {c["id"] for c in SD_CCAT["concept"]}
    for c in CCAT["concept"]:
        for n in c.get("needs", []):
            assert n in sd or (n in order and order.index(n) < order.index(c["id"])), f"{c['id']} needs {n}: an earlier AI concept or a System Design concept"


@pytest.mark.parametrize("path", CFILES, ids=lambda p: p.stem)
def test_concept(path):
    check_concept(path, CCAT, PROBLEM_IDS, KINDS)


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
         {"batch": 64, "paged": False}, {"shared": 500}, {"shared": 3000, "prompt": 3500}, {"shared": 500, "paged": False}]


def js_serve(cases):
    src = (ROOT / "src" / "js" / "70-aisd-0-model.js").read_text()
    head = src[: src.index("/* ---------- the lessons")]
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
    assert base["batch"] == 256 and 15 < base["rps"] < 25, base               # an 8B model on one H100: about 19 answers/s
    assert serve(batching=False)["rps"] * 20 < base["rps"], "batching must multiply throughput"
    assert serve(paged=False)["batch"] < base["batch"], "a static cache reserves the whole window, so fewer requests fit"
    assert not serve(model="70b")["fits"], "140 GB of 16-bit weights cannot fit in one 80 GB GPU"
    assert serve(model="70b", bits=4)["fits"], "4-bit weights (35 GB) fit"
    assert serve(model="70b", tp=4)["rps"] > serve(model="70b", tp=2)["rps"], "more GPUs per copy leave room for a bigger batch"
    assert serve(prompt=8000)["rps"] < base["rps"] / 4, "long prompts cost prefill time and cache memory"
    assert serve(gpu="l4")["step"] > base["step"] * 4, "an L4 has about a tenth of the H100's memory bandwidth"
    assert serve(batch=32)["batch"] == 32 and serve(batch=32)["step"] < base["step"], "a smaller batch steps faster but finishes fewer answers"
    assert serve(shared=500)["rps"] > base["rps"] and serve(shared=500)["mem_batch"] > base["mem_batch"], "a shared prefix saves prefill and cache"


def test_lab_keys_unique():
    """LABS is one object across src/js/15*.js: a second `stream: {` silently replaces the first lab."""
    keys = [m for p in sorted((ROOT / "src" / "js").glob("15*.js")) for m in re.findall(r"^([a-zA-Z]+): \{$", p.read_text(), re.M)]
    dupes = sorted({k for k in keys if keys.count(k) > 1})
    assert not dupes, f"lab keys defined twice: {dupes}"
