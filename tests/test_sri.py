"""Every script loaded from jsDelivr carries an integrity value (LR-SEC-003); tools/sri.py checks it."""
import importlib.util
from pathlib import Path

spec = importlib.util.spec_from_file_location("sri", Path(__file__).resolve().parent.parent / "tools" / "sri.py")
sri = importlib.util.module_from_spec(spec)
spec.loader.exec_module(sri)


def test_each_cdn_script_has_an_integrity_value():
    assert len(sri.in_source()) == len(sri.FILES)
    assert sri.main(["--check"]) == 0


def test_the_source_loads_scripts_with_integrity_and_cors():
    tracer = (sri.ROOT / "src/js/04-tracer.js").read_text()
    assert "s.integrity=sri" in tracer and "s.crossOrigin='anonymous'" in tracer
    judge = (sri.ROOT / "src/js/29-i150.js").read_text()
    assert "crypto.subtle.digest('SHA-384'" in judge and "m.sri" in judge
