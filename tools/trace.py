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
import re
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


def code_hash(lang: str, code: str, stdin: str | None = None) -> str:
    return hashlib.sha256((lang + "\n" + code + ("\n#in:" + stdin if stdin is not None else "")).encode()).hexdigest()[:16]


def lessons():
    """Yield (lang, lesson) for every lesson in content/course/<lang>/*.toml."""
    for lang in ("py", "java"):
        for path in sorted((COURSE / lang).glob("*.toml")):
            with path.open("rb") as f:
                data = tomllib.load(f)
            for lesson in data.get("lesson", []):
                yield lang, lesson
                for i, v in enumerate(lesson.get("try", [])):
                    yield lang, {"id": f"{lesson['id']}~{i + 1}", "code": try_code(lesson, v), "input": v.get("input", lesson.get("input"))}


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
                and text(st["line"]).endswith("{") and prev["frames"][-1]["name"].startswith("new ")):
            out[-1] = {**prev, "next": st["next"]}  # a constructor's own line: it only calls super()
            continue
        out.append(st)
    return out


def echo_input(steps: list[dict], code: str, stdin: str) -> None:
    """Show what was typed in the output, after the prompt, as a terminal would (the JVM does not echo it)."""
    src = code.split("\n")
    typed = iter(stdin.split("\n"))
    inserts: list[tuple[int, str]] = []
    for st in steps:
        raw = st["out"]
        if st["ev"] in ("line", "end", "error") and re.search(r"\.next(Line|Int|Double|Long|Boolean)?\(", src[st["line"] - 1]):
            inserts.append((len(raw), next(typed, "") + "\n"))
        out, last = "", 0
        for pos, text in inserts:
            if pos <= len(raw):
                out += raw[last:pos] + text
                last = pos
        st["out"] = out + raw[last:]


def run_java(code: str, stdin: str | None = None) -> list[dict]:
    if not shutil.which("javac"):
        raise SystemExit("javac was not found: install a JDK 17 or newer to trace Java lessons")
    with tempfile.TemporaryDirectory() as tmp:
        src = Path(tmp) / "Main.java"
        src.write_text(code)
        subprocess.run(["javac", "-g", "-d", str(Path(tmp) / "out"), str(src)], check=True, capture_output=True, text=True)
        args = ["java", str(ROOT / "tools" / "JTrace.java"), str(Path(tmp) / "out"), "Main"]
        if stdin is not None:
            (Path(tmp) / "stdin.txt").write_text(stdin + "\n")
            args.append(str(Path(tmp) / "stdin.txt"))
        res = subprocess.run(args,
                             capture_output=True, text=True, check=True)
        data = json.loads(res.stdout)
        steps = data["steps"]
        if stdin is not None:
            echo_input(steps, code, stdin)
        err = data["err"].strip()
        if err and steps:
            first = err.split("\n")[0]
            msg = re.sub(r'^Exception in thread "\w+" ', "", first)
            msg = re.sub(r"^(\w+\.)+(?=\w+(:|$))", "", msg)  # java.lang.ArithmeticException -> ArithmeticException
            last = {k: v for k, v in steps[-1].items() if k not in ("caught", "ret")}
            where = steps[-1]["next"] if steps[-1]["ev"] == "line" and steps[-1].get("next") else steps[-1]["line"]
            last.update(ev="error", error=msg, line=where, next=None, frames=steps[-1]["frames"][:1])
            steps.append(last)
        return steps


def trace(lang: str, code: str, stdin: str | None = None) -> list[dict]:
    code = code.strip("\n") + "\n"
    steps = trace_py.trace(code, stdin) if lang == "py" else run_java(code, stdin)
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
        h = code_hash(lang, lesson["code"], lesson.get("input"))
        if path.exists() and not every and not only:
            old = json.loads(path.read_text())
            if old.get("hash") == h:
                continue
        steps = trace(lang, lesson["code"], lesson.get("input"))
        path.write_text(json.dumps({"hash": h, "steps": steps}, ensure_ascii=False, separators=(",", ":")) + "\n")
        print(f"traced {lid}: {len(steps)} steps")
    for path in TRACES.glob("*.json"):
        if path.stem not in seen:
            path.unlink()
            print(f"removed {path.name}")


if __name__ == "__main__":
    main(sys.argv[1:])
