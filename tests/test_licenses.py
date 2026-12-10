"""tools/licenses.py: the inventory covers what the site uses, and the check catches what it should."""
import copy
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "tools"))
import licenses  # noqa: E402


def test_inventory_is_complete_and_written_files_are_current():
    inv = licenses.load()
    assert licenses.problems(inv) == []
    assert licenses.NOTICES.read_text(encoding="utf-8") == licenses.notices(inv)
    assert licenses.SBOM.read_text(encoding="utf-8") == licenses.sbom(inv)


def test_check_catches_a_missing_entry():
    inv = copy.deepcopy(licenses.load())
    inv["dep"] = [d for d in inv["dep"] if d["name"] != "Pyodide"]
    assert any("assets/vendor/pyodide-0.29.5/pyodide.asm.wasm" in e for e in licenses.problems(inv))


def test_check_catches_a_version_drift():
    inv = copy.deepcopy(licenses.load())
    next(d for d in inv["dep"] if d["name"] == "Skulpt")["version"] = "1.1.0"
    assert any("assets/vendor/skulpt-1.2.0/skulpt.min.js: its name says 1.2.0" in e for e in licenses.problems(inv))


def test_check_rejects_a_licence_not_on_the_allowed_list():
    inv = copy.deepcopy(licenses.load())
    next(d for d in inv["dep"] if d["name"] == "Skulpt")["licence"] = "GPL-3.0-only"
    assert any("GPL-3.0-only" in e for e in licenses.problems(inv))


def test_check_catches_an_unlisted_build_tool():
    inv = copy.deepcopy(licenses.load())
    inv["dep"] = [d for d in inv["dep"] if d["name"] != "playwright"]
    assert any(e.startswith("playwright") for e in licenses.problems(inv))


def test_credits_page_shows_no_build_tools():
    names = {d["name"] for d in licenses.credits_data(licenses.load())}
    assert "playwright" not in names and "Pyodide" in names and "@anthropic-ai/sdk" not in names
