"""The split site (Phase 2, B2): index.html is the shell and every track is a bundle in b/ named by its content hash.

These tests read the committed build (tests/test_lessons.py already checks it is up to date) and build it again in
fresh interpreters to prove the output does not depend on the run."""
import base64
import gzip
import hashlib
import json
import os
import re
import subprocess
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
KB = 1024
# what a visitor may download before a page works (gzip -9, what CloudFront serves when the browser has no brotli)
HOME_BUDGET = 350 * KB
PAGE_BUDGET = 600 * KB


def manifest() -> dict:
    page = (ROOT / "index.html").read_text()
    m = re.search(r"^const LR_BUNDLES = (\{.*?\});$", page, re.M)
    assert m, "index.html has no LR_BUNDLES manifest"
    return json.loads(m.group(1))


def closure(M: dict, b: str) -> list[str]:
    seen: list[str] = []

    def walk(x):
        if x in seen:
            return
        seen.append(x)
        for d in M[x]["deps"]:
            walk(d)
    walk(b)
    return seen


def gz(path: Path) -> int:
    return len(gzip.compress(path.read_bytes(), 9))


def test_every_bundle_in_the_manifest_is_the_file_it_names():
    M = manifest()
    assert M, "no bundles"
    for b, v in M.items():
        f = ROOT / v["src"]
        assert f.exists(), f"{b}: {v['src']} missing"
        data = f.read_bytes()
        assert v["src"] == f"b/{b}.{hashlib.sha256(data).hexdigest()[:10]}.js", f"{b}: name is not its content hash"
        assert v["sri"] == "sha384-" + base64.b64encode(hashlib.sha384(data).digest()).decode(), f"{b}: SRI does not match"
        assert v["bytes"] == len(data), f"{b}: size in the manifest is wrong"
        assert data.decode().rstrip().endswith(f'lrBundleDone("{b}");'), f"{b}: does not announce itself"
    assert sorted(p.name for p in (ROOT / "b").glob("*.js")) == sorted(Path(v["src"]).name for v in M.values()), "b/ holds files the manifest does not name"


def test_dependencies_exist_and_have_no_cycles():
    M = manifest()
    state: dict = {}

    def visit(b, path):
        assert b in M, f"{path[-1]} depends on unknown bundle {b}"
        if state.get(b) == "done":
            return
        assert state.get(b) != "open", "cycle: " + " -> ".join(path + [b])
        state[b] = "open"
        for d in M[b]["deps"]:
            visit(d, path + [b])
        state[b] = "done"
    for b in M:
        visit(b, [b])


def test_every_page_lives_in_exactly_one_bundle():
    M = manifest()
    owners: dict = {}
    for b, v in M.items():
        for p in v["pages"]:
            owners.setdefault(p, []).append(b)
    assert {p: bs for p, bs in owners.items() if len(bs) > 1} == {}
    for p in ["lesson", "practice", "design", "dsa", "algorithms", "build", "interview", "drills", "plan", "tony", "sql", "nosql", "learnml", "llms"]:
        assert p in owners, f"page {p} is in no bundle"


def test_home_loads_no_bundle_and_fits_its_budget():
    page = (ROOT / "index.html").read_text()
    assert '<script src="b/' not in page, "the shell must not load a bundle with a script tag"
    assert gz(ROOT / "index.html") <= HOME_BUDGET


# Pages that read every other track: Tony (answers about any lesson from its library of every track). It breaks the
# 600 KB budget today; strict, so fixing it fails here
# until it leaves this list.
OVER_BUDGET = {"tony"}


@pytest.mark.parametrize("page", sorted({p for v in manifest().values() for p in v["pages"]}))
def test_entering_a_page_downloads_at_most_600_kb(page, request):
    if page in OVER_BUDGET:
        request.applymarker(pytest.mark.xfail(strict=True, reason="LR-PERF-001: reads every track's bundle"))
    M = manifest()
    b = next(b for b, v in M.items() if page in v["pages"])
    total = sum(gz(ROOT / M[x]["src"]) for x in closure(M, b))
    assert total <= PAGE_BUDGET, f"{page}: {total // KB} KB ({', '.join(closure(M, b))})"


def _build_digest(seed: str) -> dict:
    code = ("import build, hashlib, json, sys; f = build.build(); g = build.build(single=True);"
            "print(json.dumps({k: hashlib.sha256(v.encode()).hexdigest() for k, v in {**f, 'single': g['index.html']}.items()}))")
    env = {**os.environ, "PYTHONHASHSEED": seed}
    out = subprocess.run([sys.executable, "-c", code], cwd=ROOT, env=env, capture_output=True, text=True, check=True)
    return json.loads(out.stdout)


def test_build_is_deterministic():
    a, b = _build_digest("1"), _build_digest("4242")
    assert a == b
    M = manifest()
    assert sorted(k for k in a if k.startswith("b/")) == sorted(v["src"] for v in M.values())


def test_single_build_is_one_page_with_no_bundles():
    page = subprocess.run([sys.executable, "build.py", "--single", "--stdout"], cwd=ROOT, capture_output=True, text=True, check=True).stdout
    assert "const LR_BUNDLES = null;" in page
    assert not re.search(r"^lrBundleDone\(", page, re.M), "the single page announces bundles it does not have"
    assert 'src="b/' not in page
