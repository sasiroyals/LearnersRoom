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


def site_data() -> dict:
    """The page's JSON block: {"bundles": the manifest, "meta": LR_META} (build.py)."""
    page = (ROOT / "index.html").read_text()
    m = re.search(r'<script type="application/json" id="lr-data">(.*?)</script>', page, re.S)
    assert m, "index.html has no lr-data block"
    return json.loads(m.group(1))


def manifest() -> dict:
    return site_data()["bundles"]


def shell_src() -> str:
    m = re.search(r'<script src="(b/shell\.[0-9a-f]{10}\.js)" integrity="(sha384-[^"]+)" defer></script>', (ROOT / "index.html").read_text())
    assert m, "index.html does not load the shell's code"
    return m.group(1)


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
    assert sorted(p.name for p in (ROOT / "b").glob("*.js")) == sorted([Path(v["src"]).name for v in M.values()] + [Path(shell_src()).name]), "b/ holds files the page does not name"


def test_the_page_carries_no_inline_code_but_its_two_boot_scripts():
    """B4: the app's code is b/shell.<hash>.js with integrity, preloaded; the manifest and LR_META are a JSON block."""
    page = (ROOT / "index.html").read_text()
    src = shell_src()
    data = (ROOT / src).read_bytes()
    assert src == f"b/shell.{hashlib.sha256(data).hexdigest()[:10]}.js"
    assert f'integrity="sha384-{base64.b64encode(hashlib.sha384(data).digest()).decode()}"' in page
    assert f'<link rel="preload" href="{src}" as="script"' in page
    inline = [m.group(1) for m in re.finditer(r"<script>(.*?)</script>", page, re.S)]
    assert len(inline) == 2 and all(len(x) < 4000 for x in inline), "only the progress move and the first-paint theme are inline"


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
    loaded = re.findall(r'<script src="(b/[^"]+)"', page)
    assert loaded == [shell_src()], "the page loads only the shell's code; track bundles come through lrNeed"
    assert gz(ROOT / "index.html") + gz(ROOT / shell_src()) <= HOME_BUDGET


# Pages allowed over the 600 KB budget, strict xfail (a fix fails here until the page leaves the list). Empty since
# Tony's library is built ahead of time (content/tony/index.json): Tony opens with the search index only, the passage
# text comes in shards tony-t0..7 and the tracks only when a quiz, plan or problem needs them.
OVER_BUDGET: set = set()


def test_tony_opens_without_its_passage_text_or_the_tracks():
    M = manifest()
    b = next(b for b, v in M.items() if "tony" in v["pages"])
    c = set(closure(M, b))
    assert "tony-idx" in c
    assert not {x for x in c if x.startswith("tony-t")}, "the passage text must stay out of Tony's first download"
    assert not c & {"course", "dsa", "i150", "sd-c", "ai-c", "sql", "ml", "interview", "build", "plan"}
    shards = sorted(x for x in M if x.startswith("tony-t"))
    assert shards == [f"tony-t{k}" for k in range(8)]
    assert all(sum(gz(ROOT / M[y]["src"]) for y in closure(M, s) if y not in c) <= 100 * KB for s in shards)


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
    assert sorted(k for k in a if k.startswith("b/")) == sorted([v["src"] for v in M.values()] + [shell_src()])


def test_single_build_is_one_page_with_no_bundles():
    page = subprocess.run([sys.executable, "build.py", "--single", "--stdout"], cwd=ROOT, capture_output=True, text=True, check=True).stdout
    assert "const LR_BUNDLES = null;" in page
    assert not re.search(r"^lrBundleDone\(", page, re.M), "the single page announces bundles it does not have"
    assert 'src="b/' not in page


def test_a_course_lesson_brings_only_its_own_chapter():
    """B12: each chapter's recorded runs are a bundle of their own (build.py course_split), so a lesson does not
    download the other 46 chapters; the lists and Tony's quiz keep what they read in the course bundle."""
    M = manifest()
    chapters = sorted(b for b in M if b.startswith("co-"))
    assert len(chapters) >= 40
    assert all(M[b]["deps"] == ["course"] for b in chapters)
    course = (ROOT / M["course"]["src"]).read_text()
    assert '"trace":' not in course and '"check":' in course
    assert all(gz(ROOT / M[b]["src"]) <= 20 * KB for b in chapters)
