"""Phase 2 B3: src/js keeps the rules that let it split into bundles (tools/check_modules.cjs).
No file replaces another file's function (page events in 00-core.js instead), and no top-level name is declared twice."""
import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent


@pytest.mark.skipif(not shutil.which("node") or not (ROOT / "node_modules" / "acorn").exists(), reason="needs node and npm install")
def test_src_js_keeps_the_module_rules():
    r = subprocess.run(["node", str(ROOT / "tools" / "check_modules.cjs"), str(ROOT / "src" / "js")], capture_output=True, text=True)
    assert r.returncode == 0, r.stdout + r.stderr


@pytest.mark.skipif(not shutil.which("node") or not (ROOT / "node_modules" / "acorn").exists(), reason="needs node and npm install")
def test_the_check_catches_a_wrapper_and_a_duplicate(tmp_path):
    (tmp_path / "01-a.js").write_text("function draw(){ return 1; }\nfunction twice(){}\n")
    (tmp_path / "02-b.js").write_text("{ const d = draw; draw = function(){ return d() + 1; }; }\nfunction twice(){}\nfunction ok(){ let draw = 2; draw = 3; }\n")
    r = subprocess.run(["node", str(ROOT / "tools" / "check_modules.cjs"), str(tmp_path)], capture_output=True, text=True)
    assert r.returncode == 1
    assert "02-b.js:1: assigns to draw()" in r.stdout
    assert "twice is declared at the top level of 01-a.js and 02-b.js" in r.stdout
    assert "02-b.js:3" not in r.stdout  # a local of the same name is fine


NEEDS_NODE = pytest.mark.skipif(not shutil.which("node") or not (ROOT / "node_modules" / "acorn").exists(), reason="needs node and npm install")


def _bundles_check(d):
    return subprocess.run(["node", str(ROOT / "tools" / "check_modules.cjs"), "--bundles", str(d)], capture_output=True, text=True)


@NEEDS_NODE
def test_every_bundle_only_calls_code_it_has_fetched(tmp_path):
    subprocess.run(["python3", str(ROOT / "build.py"), "--parts", str(tmp_path)], check=True, capture_output=True)
    r = _bundles_check(tmp_path)
    assert r.returncode == 0, r.stdout + r.stderr


@NEEDS_NODE
def test_the_bundle_check_catches_an_ungated_call(tmp_path):
    import json
    (tmp_path / "00-shell.js").write_text("function lrWith(b, go){ go(); }\nfunction home(){ return trackDraw(); }\nfunction ok(){ lrWith('t', ()=> trackSafe()); }\nfunction ok2(){ if(typeof trackSafe==='function') trackSafe(); }\n")
    (tmp_path / "50-track.js").write_text("function trackDraw(){ return 1; }\nfunction trackSafe(){ return 2; }\n")
    (tmp_path / "bundles.json").write_text(json.dumps({"parts": [{"file": "00-shell.js", "bundle": "shell"}, {"file": "50-track.js", "bundle": "t"}], "deps": {"shell": [], "t": []}}))
    r = _bundles_check(tmp_path)
    assert r.returncode == 1, r.stdout
    assert "shell -> t: in functions trackDraw (00-shell.js)" in r.stdout
    assert "trackSafe" not in r.stdout   # behind lrWith or a typeof guard


@NEEDS_NODE
def test_no_new_value_reaches_innerhtml_unescaped(tmp_path):
    r = subprocess.run(["node", str(ROOT / "tools" / "check_html_sinks.cjs")], capture_output=True, text=True)
    assert r.returncode == 0, r.stdout + r.stderr
