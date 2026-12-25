"""The split site (Phase 2 B2; ES modules since Phase 2B): index.html is the shell's page, b/shell.<hash>.js the shell
module, and every track a bundle: an entry module b/<bundle>.<hash>.js that imports shared chunks b/c.<hash>.js, which
esbuild chooses from the import graph. The page's JSON block lists each bundle's files and each file's SHA-384.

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
    """The page's JSON block: {"bundles", "chunks", "shell", "meta"} (build.py)."""
    page = (ROOT / "index.html").read_text()
    m = re.search(r'<script type="application/json" id="lr-data">(.*?)</script>', page, re.S)
    assert m, "index.html has no lr-data block"
    return json.loads(m.group(1))


def more_data() -> dict:
    """The second manifests (build.py: b/more-<family>.<hash>.js, named in the page): the lesson slots and umbrellas of
    System Design, DSA and Important 150, merged."""
    out: dict = {"bundles": {}, "chunks": {}}
    for f in site_data()["more"]["files"].values():
        text = (ROOT / f).read_text()
        assert text.startswith("export default ") and text.endswith(";\n")
        d = json.loads(text[len("export default "):-2])
        out["bundles"].update(d["bundles"]); out["chunks"].update(d["chunks"])
    return out


def manifest() -> dict:
    """every bundle the loader can fetch: the page's and the second manifest's"""
    return {**site_data()["bundles"], **more_data()["bundles"]}


def chunks() -> dict:
    return {**site_data()["chunks"], **more_data()["chunks"]}


def shell_src() -> str:
    m = re.search(r'<script type="module" src="(b/shell\.[0-9a-f]{10}\.js)" integrity="(sha384-[^"]+)"></script>', (ROOT / "index.html").read_text())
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


def files_of(M: dict, b: str) -> set[str]:
    """every file a visitor downloads to open bundle b: its files and those of the bundles it needs"""
    return {f for x in closure(M, b) for f in M[x]["files"]}


def gz(path: Path) -> int:
    return len(gzip.compress(path.read_bytes(), 9))


def test_every_file_in_the_manifest_is_the_file_it_names():
    M, C = manifest(), {f: c for f, c in chunks().items() if f.startswith(("b/", "p/"))}   # p/: premium (LR-SEC-004)
    assert M, "no bundles"
    for f, c in C.items():
        data = (ROOT / f).read_bytes()
        if f in site_data()["more"]["files"].values():
            assert re.fullmatch(rf"b/more-[a-z0-9]+\.{hashlib.sha256(data).hexdigest()[:10]}\.js", f) and c["imports"] == []
        else:
            assert re.fullmatch(r"[bp]/([a-z0-9-]+|c)\.[A-Z0-9]{8}\.js", f), f"{f}: not an esbuild entry or chunk name"
        assert c["sri"] == "sha384-" + base64.b64encode(hashlib.sha384(data).digest()).decode(), f"{f}: SRI does not match"
        for i in c["imports"]:
            assert i in C, f"{f} imports {i}, which the manifest does not list"
            assert f'"./{Path(i).name}"' in data.decode(), f"{f}: does not import {i} as the loader expects"
        code = re.sub(r"//[^\n]*", "", data.decode())
        assert not re.search(r"(?<![\w.])import\(", code), f"{f}: a bundle never calls import(); only the loader does"
    for b, v in M.items():
        if v["src"] is None:   # an umbrella: no code of its own, it brings its deps
            assert v["files"] == [] and v["deps"] and v["pages"] == [], b
            continue
        d = "p" if v.get("premium") else "b"
        assert v["src"] == v["files"][0] and re.fullmatch(rf"{d}/{re.escape(b)}\.[A-Z0-9]{{8}}\.js", v["src"]), b
        assert set(v["files"]) == {v["src"]} | {i for f in v["files"] for i in C[f]["imports"]}, f"{b}: files is not the entry's import closure"
        assert v["bytes"] == sum((ROOT / f).stat().st_size for f in v["files"]), f"{b}: size in the manifest is wrong"
    assert sorted(p.name for p in (ROOT / "b").glob("*.js")) == sorted([Path(f).name for f in C if f.startswith("b/")] + [Path(shell_src()).name]), "b/ holds files the page does not name"
    assert sorted(p.name for p in (ROOT / "p").glob("*.js")) == sorted(Path(f).name for f in C if f.startswith("p/")), "p/ holds files the page does not name"


def test_the_page_carries_no_inline_code_but_its_two_boot_scripts():
    """B4: the app's code is b/shell.<hash>.js, a module with integrity; the manifest and LR_META are a JSON block."""
    page = (ROOT / "index.html").read_text()
    src = shell_src()
    data = (ROOT / src).read_bytes()
    assert src == f"b/shell.{hashlib.sha256(data).hexdigest()[:10]}.js"
    assert f'integrity="sha384-{base64.b64encode(hashlib.sha384(data).digest()).decode()}"' in page
    assert site_data()["shell"] == src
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
    loaded = re.findall(r'<script[^>]* src="(b/[^"]+)"', page)
    assert loaded == [shell_src()], "the page loads only the shell's code; track bundles come through lrNeed"
    assert "modulepreload" not in page, "WebKit ignores integrity on modulepreload: the loader fetches and checks each file"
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
    first = files_of(M, b)
    assert not first & {M[x]["src"] for x in M if x.startswith("tony-t") or x in {"course", "dsa", "i150", "sql", "ml", "interview", "build", "plan"}}
    shards = sorted(x for x in M if x.startswith("tony-t"))
    assert shards == [f"tony-t{k}" for k in range(8)]
    assert all(sum(gz(ROOT / f) for f in files_of(M, s) - first) <= 100 * KB for s in shards)


@pytest.mark.parametrize("page", sorted({p for v in manifest().values() for p in v["pages"]}))
def test_entering_a_page_downloads_at_most_600_kb(page, request):
    if page in OVER_BUDGET:
        request.applymarker(pytest.mark.xfail(strict=True, reason="LR-PERF-001: reads every track's bundle"))
    M = manifest()
    b = next(b for b, v in M.items() if page in v["pages"])
    total = sum(gz(ROOT / f) for f in files_of(M, b))
    assert total <= PAGE_BUDGET, f"{page}: {total // KB} KB ({', '.join(sorted(files_of(M, b)))})"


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
    assert sorted(k for k in a if k.startswith("b/")) == sorted([c for c in chunks() if c.startswith("b/")] + [shell_src()])


def test_single_build_is_one_page_with_no_bundles():
    page = subprocess.run([sys.executable, "build.py", "--single", "--stdout"], cwd=ROOT, capture_output=True, text=True, check=True).stdout
    # no manifest: the JSON block holds only LR_META and the Python runner frame's address (Phase 2B), so gen/meta.js
    # gives LR_BUNDLES = null and nothing is fetched
    data = json.loads(re.search(r'<script type="application/json" id="lr-data">(.*?)</script>', page, re.S).group(1))
    assert list(data) == ["meta", "run"]
    assert data["run"]["frame"].startswith("assets/run/frame.") and data["run"]["sri"].startswith("sha384-")
    assert 'src="b/' not in page and 'type="module"' not in page and "lrRegister(" in page


def test_a_course_lesson_brings_only_its_own_chapter():
    """B12: each chapter's recorded runs are a bundle of their own (build.py course_split), so a lesson does not
    download the other 46 chapters; the lists and Tony's quiz keep what they read in the course bundle."""
    M = manifest()
    chapters = sorted(b for b in M if b.startswith("co-"))
    assert len(chapters) >= 40
    assert all(M[b]["deps"] == ["course"] for b in chapters)
    course = "".join((ROOT / f).read_text() for f in files_of(M, "course"))
    assert '"trace":' not in course and '"check":' in course
    assert all(sum(gz(ROOT / f) for f in files_of(M, b) - files_of(M, "course")) <= 20 * KB for b in chapters)


def test_a_lesson_brings_only_its_own_text():
    """Phase 2B (LR-PERF-001): each System Design lesson's chapters, each DSA lesson's page text, each Important 150
    problem's text, solutions and help and each Architecture Playground challenge's brief, tests and reference are a
    bundle of their own (build.py heavy_split), so a lesson page does not
    download all its deck's lessons; the umbrellas (sd-p, ai-p, sd-c, ai-c, dsa-l, i150-p, ch, nq-l, ml-l, lm-l, sql-l) still bring a whole deck
    for the interview bank, the mock interview and Tony. The page itself carries none of their hashes (each family's
    second manifest does)."""
    M, page, more = manifest(), site_data(), more_data()
    fam = page["more"]["decks"]
    assert fam == {"sd-p": "sd", "ai-p": "sd", "sd-c": "sd", "ai-c": "sd", "dsa-l": "dsa", "i150-p": "i150", "ch": "build", "nq-l": "nosql", "ml-l": "ml", "lm-l": "llm", "sql-l": "sql"}
    assert set(fam) <= set(more["bundles"]) and not set(fam) & set(page["bundles"])
    slots = {b: v for b, v in M.items() if re.fullmatch(r"((sd|ai)-[pc]|dsa-l|i150-p|ch|nq-l|ml-l|lm-l|sql-l)-\d+", b)}
    assert set(slots) <= set(more["bundles"]) and not set(slots) & set(page["bundles"])
    deck = lambda b: b.rsplit("-", 1)[0]
    assert all(v["deps"] == [fam[deck(b)]] for b, v in slots.items())
    count = lambda d: sum(1 for b in slots if deck(b) == d)
    assert count("sd-p") + count("ai-p") + count("sd-c") + count("ai-c") >= 130 and count("dsa-l") >= 120 and count("i150-p") == 150 and count("ch") >= 60 and count("nq-l") >= 80 and count("ml-l") >= 70 and count("lm-l") >= 70
    items = [v["item"] for v in slots.values()]
    assert len(items) == len(set(items)), "two slots bring the same lesson"
    assert all(v["item"].startswith(fam[deck(b)] + ":") for b, v in slots.items())
    for d in fam:
        assert sorted(M[d]["deps"]) == sorted(b for b in slots if deck(b) == d)
    assert not any(v["src"] in page["chunks"] for v in slots.values()), "a slot's hash is in the page"
    for b, v in slots.items():
        own = sum(gz(ROOT / f) for f in files_of(M, b) - files_of(M, fam[deck(b)]))
        assert own <= 60 * KB, (b, v["item"], own)


def test_a_track_stylesheet_travels_with_its_track_in_its_old_place():
    """Phase 2B (LR-PERF-001): NoSQL's, ML's and LLMs' stylesheets are not in every page's first response; the page keeps
    an empty <style id="lr-css-<name>"> where each was, in the same order, and the bundle that draws with it fills it."""
    import build
    page = (ROOT / "index.html").read_text()
    order = [p.stem for p in build.css_files()]
    places = re.findall(r'<style id="lr-css-([\w-]+)"></style>', page)
    assert places == [n for n in order if n + ".css" in build.TRACK_CSS]
    M = manifest()
    for f, b in build.TRACK_CSS.items():
        css = (ROOT / "src" / "css" / f).read_text()
        assert css[:200] not in page, f"{f} is still inline"
        probe = [ln for ln in css.splitlines() if len(ln) > 60 and not re.search(r'["\'\\]', ln)][:3]   # lines esbuild keeps as they are
        assert probe and all(any(ln in (ROOT / x).read_text() for x in M[b]["files"]) for ln in probe), f"{f} is not in {b}"
