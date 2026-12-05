"""Hidden tests for a server-side judge (tools/i150_hidden.py): fresh inputs that follow each problem's rules, answered
by the Python reference and confirmed by the Java reference and the brute force. The real hidden set is private and
lives outside the repository; these tests make a small throwaway set to prove the tool works."""
import json
import shutil
import subprocess
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
TOOL = ROOT / "tools" / "i150_hidden.py"
sys.path.insert(0, str(ROOT / "tools"))
import i150  # noqa: E402
import i150_hidden  # noqa: E402


def run(*args):
    return subprocess.run([sys.executable, str(TOOL), *args], capture_output=True, text=True, timeout=600)


def test_every_problem_has_a_generator():
    import random
    r = random.Random(7)
    for p in i150.load_all():
        for big in (False, True):
            args = i150_hidden.G(p["id"], r, big)
            assert isinstance(args, list), p["id"]
            json.dumps(args)


@pytest.mark.skipif(not shutil.which("javac"), reason="needs javac")
def test_generate_then_verify_all_150(tmp_path):
    out = tmp_path / "hidden.json"
    r = run("generate", "--out", str(out), "--small", "2", "--large", "1")
    assert r.returncode == 0, r.stderr + r.stdout
    data = json.loads(out.read_text())
    assert data["meta"]["problems"] == 150
    public = {p["id"]: set(p["tests"]) for p in i150.load_all()}
    for pid, h in data["problems"].items():
        assert h["tests"], pid
        assert not set(h["tests"]) & public[pid], f"{pid}: a hidden test repeats a public one"
    v = run("verify", str(out))
    assert v.returncode == 0, v.stdout[-3000:] + v.stderr[-2000:]


def test_refuses_to_write_inside_the_repository():
    r = run("generate", "--out", str(ROOT / "content" / "hidden.json"), "running-total")
    assert r.returncode != 0 and "refusing" in (r.stdout + r.stderr)
    assert not (ROOT / "content" / "hidden.json").exists()


def test_the_site_build_never_reads_hidden_tests():
    build = (ROOT / "build.py").read_text()
    assert "i150_hidden" not in build and "hidden-tests" not in build
