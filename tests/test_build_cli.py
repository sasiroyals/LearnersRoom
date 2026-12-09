"""build.py parses its arguments (LR2-ENG-002): --help prints usage and writes nothing; unknown flags fail."""
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def run(*args):
    return subprocess.run([sys.executable, "build.py", *args], cwd=ROOT, capture_output=True, text=True)


def test_help_prints_usage_and_does_not_build():
    before = (ROOT / "index.html").stat().st_mtime_ns
    r = run("--help")
    assert r.returncode == 0
    assert "usage" in r.stdout and "--check" in r.stdout
    assert "wrote" not in r.stdout
    assert (ROOT / "index.html").stat().st_mtime_ns == before


def test_unknown_flag_is_refused():
    r = run("--chek")
    assert r.returncode != 0
    assert "unrecognized arguments" in r.stderr
