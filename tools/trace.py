#!/usr/bin/env python3
"""Run every course lesson's code for real and save what happened, step by step.

    python tools/trace.py            trace lessons whose code changed
    python tools/trace.py --all      trace every lesson again
    python tools/trace.py py-names   trace one lesson

Python lessons run in CPython (tools/trace_py.py). Java lessons are compiled
with javac -g and run under the Java debugger (tools/JTrace.java), so Java
needs a JDK 17 or newer on the PATH.

Each trace is written to content/course/traces/<lesson id>.json with a hash of
the code it came from; build.py reads them and tests/test_course.py fails when
a lesson's code changed but its trace was not refreshed.
"""
from __future__ import annotations

import hashlib
import json
import shutil
import subprocess
import sys
import tempfile
import tomllib
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
COURSE = ROOT / "content" / "course"
TRACES = COURSE / "traces"
sys.path.insert(0, str(ROOT / "tools"))
import trace_py  # noqa: E402


def code_hash(lang: str, code: str) -> str:
    return hashlib.sha256((lang + "\n" + code).encode()).hexdigest()[:16]


def lessons():
    """Yield (lang, lesson) for every lesson in content/course/<lang>/*.toml."""
    for lang in ("py", "java"):
        for path in sorted((COURSE / lang).glob("*.toml")):
            with path.open("rb") as f:
                data = tomllib.load(f)
            for lesson in data.get("lesson", []):
                yield lang, lesson
                for i, v in enumerate(lesson.get("try", [])):
                    yield lang, {"id": f"{lesson['id']}~{i + 1}", "code": try_code(lesson, v)}


def try_code(lesson: dict, variant: dict) -> str:
    code = lesson["code"]
    assert variant["from"] in code, f"{lesson['id']}: try.from {variant['from']!r} is not in the code"
    return code.replace(variant["from"], variant["to"], 1)


def tidy(steps: list[dict], code: str) -> list[dict]:
    """Fold Java's closing-brace stops into the line before them."""
    src = code.split("\n")
    text = lambda n: src[n - 1].strip() if n and 1 <= n <= len(src) else ""
    out: list[dict] = []
    for st in steps:
        if text(st["line"]) == "}":
            if st["ev"] == "line":
                continue
            prev = out[-1] if out else None
            if prev is not None and prev["ev"] == "line" and prev.get("next") == st["line"] and len(prev["frames"]) == len(st["frames"]):
                out[-1] = {**st, "line": prev["line"]}
                continue
        prev = out[-1] if out else None
        if (st["ev"] == "line" and prev is not None and prev["ev"] == "call" and prev.get("next") == st["line"]
                and text(st["line"]).endswith("{")):
            out[-1] = {**prev, "next": st["next"]}  # a constructor's own line: it only calls super()
            continue
        out.append(st)
    return out


def run_java(code: str) -> list[dict]:
    if not shutil.which("javac"):
        raise SystemExit("javac was not found: install a JDK 17 or newer to trace Java lessons")
    with tempfile.TemporaryDirectory() as tmp:
        src = Path(tmp) / "Main.java"
        src.write_text(code)
        subprocess.run(["javac", "-g", "-d", str(Path(tmp) / "out"), str(src)], check=True, capture_output=True, text=True)
        res = subprocess.run(["java", str(ROOT / "tools" / "JTrace.java"), str(Path(tmp) / "out"), "Main"],
                             capture_output=True, text=True, check=True)
        data = json.loads(res.stdout)
        steps = data["steps"]
        err = data["err"].strip()
        if err and steps:
            first = err.split("\n")[0]
            msg = first.split(": ", 1)[-1] if first.startswith("Exception in thread") else first
            last = dict(steps[-1])
            last.update(ev="error", error=msg.replace("java.lang.", ""), next=None)
            steps[-1] = last
        return steps


def trace(lang: str, code: str) -> list[dict]:
    code = code.strip("\n") + "\n"
    steps = trace_py.trace(code) if lang == "py" else run_java(code)
    return tidy(steps, code)


def main(argv: list[str]) -> None:
    TRACES.mkdir(parents=True, exist_ok=True)
    only = [a for a in argv if not a.startswith("--")]
    every = "--all" in argv
    seen = set()
    for lang, lesson in lessons():
        lid = lesson["id"]
        seen.add(lid)
        if only and lid.split("~")[0] not in only:
            continue
        path = TRACES / f"{lid}.json"
        h = code_hash(lang, lesson["code"])
        if path.exists() and not every and not only:
            old = json.loads(path.read_text())
            if old.get("hash") == h:
                continue
        steps = trace(lang, lesson["code"])
        path.write_text(json.dumps({"hash": h, "steps": steps}, ensure_ascii=False, separators=(",", ":")) + "\n")
        print(f"traced {lid}: {len(steps)} steps")
    for path in TRACES.glob("*.json"):
        if path.stem not in seen:
            path.unlink()
            print(f"removed {path.name}")


if __name__ == "__main__":
    main(sys.argv[1:])
