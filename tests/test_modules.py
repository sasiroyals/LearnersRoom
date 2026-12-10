"""Phase 2 B3 / Phase 2B: src/js keeps the rules that let it run as ES modules split into bundles (tools/check_modules.cjs,
which also runs tools/esm/check_esm.cjs). One name, one file; no file writes a binding it imports; imports stay inside
the bundles a bundle needs; lrMod only where that bundle has been fetched; only the loader calls import(); nothing is
read at load time before its module has run."""
import json
import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
NEEDS_NODE = pytest.mark.skipif(not shutil.which("node") or not (ROOT / "node_modules" / "acorn").exists(), reason="needs node and npm install")


def _check(d):
    return subprocess.run(["node", str(ROOT / "tools" / "check_modules.cjs"), str(d)], capture_output=True, text=True)


@NEEDS_NODE
def test_src_js_keeps_the_module_rules():
    subprocess.run(["python3", str(ROOT / "build.py")], check=True, capture_output=True)
    r = _check(ROOT / "src" / "js")
    assert r.returncode == 0, r.stdout + r.stderr
    assert "check_esm: ok" in r.stdout


def _tree(tmp_path, files, modules, deps):
    (tmp_path / "gen").mkdir()
    for name, text in files.items():
        (tmp_path / name).write_text(text)
    (tmp_path / "gen" / "bundles.json").write_text(json.dumps({"modules": modules, "deps": deps}))


@NEEDS_NODE
def test_the_check_catches_a_duplicate_a_write_to_an_import_and_a_stray_import(tmp_path):
    _tree(tmp_path, {
        "00-a.js": "export function draw(){ return 1; }\nexport let n = 0;\nexport function twice(){}\n",
        "01-b.js": "import { n } from './00-a.js';\nexport function bump(){ n = n + 1; }\nexport function twice(){}\nexport function ok(){ let n = 2; n = 3; }\n",
        "50-t.js": "export function trackDraw(){ return 1; }\n",
        "02-c.js": "import { trackDraw } from './50-t.js';\nexport function home(){ return trackDraw(); }\n",
    }, {"00-a.js": "shell", "01-b.js": "shell", "02-c.js": "shell", "50-t.js": "t"}, {"shell": [], "t": []})
    r = _check(tmp_path)
    assert r.returncode == 1
    assert "twice is declared at the top level of 00-a.js and 01-b.js" in r.stdout
    assert "01-b.js: assigns to n, which it imports" in r.stdout
    assert "the shell bundle imports 50-t.js of the t bundle" in r.stdout


@NEEDS_NODE
def test_the_check_catches_an_unfetched_bundle_and_import(tmp_path):
    _tree(tmp_path, {
        "00-shell.js": ("export function lrWith(b, go){ go(); }\nexport function lrMod(b){ return {}; }\nexport function lrMaybe(b){ return {}; }\n"
                        "export function home(){ return lrMod('t').trackDraw(); }\n"
                        "export function ok(){ lrWith('t', ()=> lrMod('t').trackSafe()); }\n"
                        "export function ok2(){ if(typeof lrMaybe('t').trackSafe==='function') lrMod('t').trackSafe(); }\n"
                        "export function sneaky(){ return import('./50-t.js'); }\n"),
    }, {"00-shell.js": "shell"}, {"shell": [], "t": []})
    r = _check(tmp_path)
    assert r.returncode == 1, r.stdout
    assert "00-shell.js:4: lrMod('t').trackDraw: not inside lrWith('t', ...)" in r.stdout
    assert "trackSafe" not in r.stdout   # behind lrWith or a typeof check
    assert "00-shell.js:7: import() outside the loader" in r.stdout


@NEEDS_NODE
def test_no_new_value_reaches_innerhtml_unescaped(tmp_path):
    r = subprocess.run(["node", str(ROOT / "tools" / "check_html_sinks.cjs")], capture_output=True, text=True)
    assert r.returncode == 0, r.stdout + r.stderr
