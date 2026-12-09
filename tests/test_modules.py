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
