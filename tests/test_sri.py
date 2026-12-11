"""The Python runners we serve from assets/vendor carry integrity values that match the copies (LR-SEC-003, Phase 2 B4)."""
import importlib.util
from pathlib import Path

spec = importlib.util.spec_from_file_location("sri", Path(__file__).resolve().parent.parent / "tools" / "sri.py")
sri = importlib.util.module_from_spec(spec)
spec.loader.exec_module(sri)


def test_each_runner_script_has_an_integrity_value_matching_our_copy():
    assert len(sri.in_source()) == len(sri.FILES)
    assert sri.main(["--check"]) == 0


def test_every_runner_file_is_checked_before_the_frame_gets_it():
    """Phase 2B: all seven files (not only skulpt.min.js, skulpt-stdlib.js and pyodide.js) go through lrGet, which
    compares the SHA-384 of the bytes with the pinned value before anything uses them."""
    bridge = (sri.ROOT / "src/js/04r-runframe.js").read_text()
    assert "checked(SK[0], PY_SRI[SK[0]])" in bridge.replace("textOf", "checked") and "checked(PYO + n, PY_SRI[PYO + n])" in bridge
    assert "lrGet(p, sri)" in bridge
    loader = (sri.ROOT / "src/js/00c-loader.js").read_text()
    assert "crypto.subtle.digest('SHA-384', buf)" in loader and "does not match its integrity hash: refused" in loader
    assert {p for p, *_ in sri.FILES} == {f"assets/vendor/{pkg}/{n}" for pkg in ("skulpt-1.2.0", "pyodide-0.29.5") for n in sri.COPIES[pkg]}


def test_no_script_comes_from_jsdelivr_any_more():
    src = "\n".join(p.read_text(encoding="utf-8") for p in (sri.ROOT / "src").rglob("*.js"))
    assert "cdn.jsdelivr.net" not in src
    assert all((sri.ROOT / path).is_file() for path, *_ in sri.FILES)


def test_a_changed_copy_fails_the_check(tmp_path, monkeypatch):
    import shutil
    fake = tmp_path / "root"
    for rel in ["src/js/04r-runframe.js"] + [p for p, *_ in sri.FILES] + \
            [f"assets/vendor/{pkg}/{n}" for pkg, files in sri.COPIES.items() for n in files]:
        (fake / rel).parent.mkdir(parents=True, exist_ok=True)
        shutil.copy(sri.ROOT / rel, fake / rel)
    with open(fake / "assets/vendor/skulpt-1.2.0/skulpt.min.js", "ab") as f:
        f.write(b"\n")
    monkeypatch.setattr(sri, "ROOT", fake)
    assert sri.main(["--check"]) == 1
