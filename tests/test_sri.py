"""The Python runners we serve from assets/vendor carry integrity values that match the copies (LR-SEC-003, Phase 2 B4)."""
import importlib.util
from pathlib import Path

spec = importlib.util.spec_from_file_location("sri", Path(__file__).resolve().parent.parent / "tools" / "sri.py")
sri = importlib.util.module_from_spec(spec)
spec.loader.exec_module(sri)


def test_each_runner_script_has_an_integrity_value_matching_our_copy():
    assert len(sri.in_source()) == len(sri.FILES)
    assert sri.main(["--check"]) == 0


def test_the_source_loads_scripts_with_integrity_and_cors():
    tracer = (sri.ROOT / "src/js/04-tracer.js").read_text()
    assert "s.integrity=sri" in tracer and "s.crossOrigin='anonymous'" in tracer
    judge = (sri.ROOT / "src/js/29-i150.js").read_text()
    assert "crypto.subtle.digest('SHA-384'" in judge and "m.sri" in judge


def test_no_script_comes_from_jsdelivr_any_more():
    src = "\n".join(p.read_text(encoding="utf-8") for p in (sri.ROOT / "src").rglob("*.js"))
    assert "cdn.jsdelivr.net" not in src
    assert all((sri.ROOT / path).is_file() for path, *_ in sri.FILES)


def test_a_changed_copy_fails_the_check(tmp_path, monkeypatch):
    import shutil
    fake = tmp_path / "root"
    for rel in ["src/js/04-tracer.js", "src/js/29-i150.js"] + [p for p, *_ in sri.FILES] + \
            [f"assets/vendor/{pkg}/{n}" for pkg, files in sri.COPIES.items() for n in files]:
        (fake / rel).parent.mkdir(parents=True, exist_ok=True)
        shutil.copy(sri.ROOT / rel, fake / rel)
    with open(fake / "assets/vendor/skulpt-1.2.0/skulpt.min.js", "ab") as f:
        f.write(b"\n")
    monkeypatch.setattr(sri, "ROOT", fake)
    assert sri.main(["--check"]) == 1
