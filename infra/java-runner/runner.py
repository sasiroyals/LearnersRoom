"""The Java runner for Important 150: compiles a student's Java answer, runs it on the tests, or records one test line
by line for "Visualize my code". It runs as an AWS Lambda function behind the accounts API (POST /v1/java/judge and
/v1/java/trace, signed-in learners only; see infra/cdk) and, for development and the browser tests, as a small local
server:

    python infra/java-runner/runner.py serve 8787

Answers are compared with src/judge/harness.py, the same code the browser judge uses for Python, so a Java answer is
right exactly when a Python answer with the same value would be.

The student's code is untrusted. Every Java process starts with an empty environment (no AWS keys), a 256 MB heap
and a time limit, and is killed with its whole process group when the request ends. In Lambda (LR_SWEEP=1) every
other process left in the sandbox is killed too, so nothing outlives one request. The function's role can only write
its logs, and it has no network route out (see infra/cdk).
"""
import base64
import json
import os
import re
import shutil
import signal
import subprocess
import sys
import tempfile
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent
for d in (HERE, ROOT / "src" / "judge"):
    if (d / "harness.py").exists():
        sys.path.insert(0, str(d))
        break
import harness  # noqa: E402

MAX_CODE = 20_000          # characters of Java
MAX_BODY = 300_000         # bytes of request
MAX_TESTS = 60
CASE_MS = 4_000            # one test
RUN_S = 12                 # all tests of one submission
TRACE_LINES = 100_000      # lines recorded before a run is stopped as endless (Python's limit is 400,000: Java steps cost more)
TRACE_STEPS = harness.TRACE_STEPS
TRACE_MS = 8_000
PKG = "u"
JVM = ["-Xmx256m", "-Xss64m", "-XX:+UseSerialGC", "-XX:TieredStopAtLevel=1", "-XX:ActiveProcessorCount=2"]
NAME = re.compile(r"^[A-Za-z_][A-Za-z0-9_]*$")


class Bad(Exception):
    """A request the runner will not take (HTTP 400)."""


# ---------------------------------------------------------------- the tools: a JDK, the judge classes and the tracer


def _bin(tool):
    home = os.environ.get("LR_JAVA_HOME")
    if home:
        return str(Path(home) / "bin" / tool)
    found = shutil.which(tool)
    if not found:
        raise RuntimeError(f"{tool} not found")
    return str(Path(found).resolve())


_tools = {}


def tools():
    """Compiled judge classes and tracer: from the image (LR_JUDGE_CLASSES, LR_TRACER) or compiled once here."""
    if _tools:
        return _tools
    judge, tracer = os.environ.get("LR_JUDGE_CLASSES"), os.environ.get("LR_TRACER")
    if not (judge and tracer):
        out = Path(tempfile.mkdtemp(prefix="lr-java-tools-"))
        judge, tracer = str(out / "judge"), str(out / "tracer")
        srcs = [str(s) for s in (ROOT / "tests" / "java" / "judge").glob("*.java")]
        subprocess.run([_bin("javac"), "-nowarn", "-encoding", "UTF-8", "-d", judge] + srcs, check=True, capture_output=True, env=_env())
        subprocess.run([_bin("javac"), "-nowarn", "-encoding", "UTF-8", "-d", tracer, str(HERE / "JudgeTrace.java")], check=True, capture_output=True, env=_env())
    _tools.update(judge=judge, tracer=tracer)
    return _tools


def _env(work=None):
    """What a Java process sees: nothing from this process (no keys), only a language and a home of its own."""
    return {"LANG": "C.UTF-8", "HOME": str(work or tempfile.gettempdir()), "PATH": "/usr/bin:/bin"}


def _run(cmd, work, stdin, timeout):
    """Run a command in its own process group; kill the group at the deadline. Returns (code, out, err, timed_out)."""
    p = subprocess.Popen(cmd, cwd=work, env=_env(work), stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                         start_new_session=True)
    try:
        out, err = p.communicate(stdin.encode() if stdin is not None else None, timeout=timeout)
        return p.returncode, out.decode("utf-8", "replace"), err.decode("utf-8", "replace"), False
    except subprocess.TimeoutExpired:
        _kill(p)
        out, err = p.communicate()
        return p.returncode, out.decode("utf-8", "replace"), err.decode("utf-8", "replace"), True
    finally:
        _kill(p)


def _kill(p):
    try:
        os.killpg(p.pid, signal.SIGKILL)
    except (ProcessLookupError, PermissionError):
        pass


def sweep():
    """In Lambda: kill every process but this one and its parents, so no student program outlives its request."""
    if os.environ.get("LR_SWEEP") != "1":
        return
    keep, pid = {os.getpid()}, os.getpid()
    while pid > 1:
        try:
            pid = int(Path(f"/proc/{pid}/stat").read_text().rsplit(")", 1)[1].split()[1])
        except (OSError, ValueError, IndexError):
            break
        keep.add(pid)
    for d in Path("/proc").iterdir():
        if d.name.isdigit() and int(d.name) not in keep and int(d.name) != 1:
            try:
                os.kill(int(d.name), signal.SIGKILL)
            except (ProcessLookupError, PermissionError):
                pass


# ---------------------------------------------------------------- compiling


def check_spec(spec):
    if not isinstance(spec, dict):
        raise Bad("spec must be an object")
    if spec.get("kind") == "design":
        if not NAME.match(str(spec.get("cls", ""))):
            raise Bad("spec.cls must be a class name")
        return spec["cls"], None
    try:
        name = harness.parse_sig(str(spec.get("sig", "")))["name"]
    except Exception:
        raise Bad("spec.sig is not a Java signature")
    if not NAME.match(name):
        raise Bad("spec.sig is not a Java signature")
    return "Solution", name


def compile_java(code, cls, work):
    """Compile the answer as package u, keeping its line numbers: the package and imports go on its first line.
    Returns None, or {"load": message, "line": n} for a compile error."""
    if not isinstance(code, str) or not code.strip():
        raise Bad("code is empty")
    if len(code) > MAX_CODE:
        raise Bad(f"code is longer than {MAX_CODE:,} characters")
    code = re.sub(r"(?m)^\s*package\s+[\w.]+\s*;", lambda m: " " * len(m.group(0)), code)   # ours is the only package
    src = Path(work) / PKG / f"{cls}.java"
    src.parent.mkdir(parents=True)
    src.write_text(f"package {PKG}; import java.util.*; import java.util.function.*; import java.util.stream.*; import judge.*; " + code, encoding="utf-8")
    rc, _, err, late = _run([_bin("javac"), "-J-Xmx384m", "-J-XX:TieredStopAtLevel=1", "-J-XX:+UseSerialGC", "-proc:none", "-g",
                             "-nowarn", "-Xlint:none", "-Xmaxerrs", "3", "-encoding", "UTF-8", "-cp", tools()["judge"],
                             "-d", str(Path(work) / "out"), str(src)], work, None, 25)
    if late:
        return {"load": "Compiling took too long.", "line": None}
    if rc:
        m = re.search(r"\.java:(\d+): error: (.*)", err)
        if not m:
            return {"load": "Compile error: " + err.strip()[-400:], "line": None}
        return {"load": f"Compile error: {m.group(2).strip()} (line {m.group(1)})", "line": int(m.group(1))}
    return None


def _case(spec, cls, name, args):
    c = {"pkg": PKG, "args": args}
    c.update({"kind": "design", "cls": cls} if spec.get("kind") == "design" else {"kind": "fn", "name": name})
    return json.dumps(c)


def _classpath(work):
    return f"{Path(work) / 'out'}{os.pathsep}{tools()['judge']}"


# ---------------------------------------------------------------- judging and tracing


def judge(code, spec, tests):
    """Every test, in the shape of harness.run: {"results": [...]} or {"load", "line"}; "limit": i when test i ran
    past the time limit (the rest did not run)."""
    cls, name = check_spec(spec)
    if not isinstance(tests, list) or not tests or len(tests) > MAX_TESTS:
        raise Bad(f"tests must be a list of 1 to {MAX_TESTS}")
    cases = []
    for t in tests:
        if not isinstance(t, dict) or not isinstance(t.get("args"), list):
            raise Bad("each test needs args")
        cases.append((t["args"], t.get("expect")))
    work = tempfile.mkdtemp(prefix="lr-java-")
    try:
        bad = compile_java(code, cls, work)
        if bad:
            return dict(bad, results=[])
        stdin = "\n".join(_case(spec, cls, name, a) for a, _ in cases) + "\n"
        rc, out, err, late = _run([_bin("java")] + JVM + [f"-Dlr.limit={CASE_MS}", "-Dlr.stop=true", "-cp", _classpath(work), "judge.Runner"], work, stdin, RUN_S)
        lines = [json.loads(x) for x in out.splitlines() if x.startswith("{")]
        results, limit = [], None
        for i, (args, want) in enumerate(cases):
            r = {"i": i, "args": harness.short(args), "expect": harness.short(want)}
            if i >= len(lines):
                if late:
                    limit = i
                else:
                    results.append(dict(r, ok=False, err="The Java program stopped: " + _tail(err)))
                break
            x = lines[i]
            if "err" in x:
                if x["err"].startswith("time limit"):
                    limit = i
                    break
                r.update(ok=False, err=x["err"], line=x.get("line"))
            else:
                r.update(ok=harness.same(spec.get("cmp", "exact"), x["got"], want), got=harness.short(x["got"]))
            r["ms"] = x.get("ms", 0)
            r["out"] = x.get("out", "")
            results.append(r)
        res = {"results": results}
        if limit is not None:
            res["limit"] = limit
        return res
    finally:
        shutil.rmtree(work, ignore_errors=True)


def trace(code, spec, args, expect=None):
    """One test recorded line by line, in the shape of harness.trace."""
    cls, name = check_spec(spec)
    if not isinstance(args, list):
        raise Bad("args must be a list")
    work = tempfile.mkdtemp(prefix="lr-java-")
    try:
        bad = compile_java(code, cls, work)
        if bad:
            return bad
        case = Path(work) / "case.json"
        case.write_text(_case(spec, cls, name, args), encoding="utf-8")
        rc, out, err, late = _run([_bin("java"), "-Xmx384m", "-XX:+UseSerialGC", "-cp", tools()["tracer"], "JudgeTrace", _classpath(work), PKG,
                                   str(case), str(TRACE_LINES), str(TRACE_STEPS), str(TRACE_MS)], work, None, TRACE_MS / 1000 + 6)
        line = next((x for x in reversed(out.splitlines()) if x.startswith('{"steps"')), None)
        if late or not line:
            return {"steps": [], "err": "Recording the run took too long." if late else "The recorder stopped: " + _tail(err),
                    "counts": {"lines": 0, "calls": 0, "depth": 0}, "perLine": {}, "truncated": False}
        R = json.loads(line)
        run = R.pop("run", None)
        if run is not None:
            if "err" in run:
                R["err"], R["line"] = run["err"], run.get("line")
            else:
                R["result"] = run["got"]
                if expect is not None:
                    R["ok"] = harness.same(spec.get("cmp", "exact"), run["got"], expect)
            R["print"] = run.get("out", "")
        try:
            sp = dict(spec)
            if sp.get("kind") != "design":
                sp["_sig"] = harness.parse_sig(sp["sig"])
            R["n"] = harness.input_size(sp, args)
        except Exception:
            R["n"] = None
        R["lang"] = "java"
        return R
    finally:
        shutil.rmtree(work, ignore_errors=True)


def _tail(s):
    s = re.sub(r"(?m)^Picked up .*\n?", "", s).strip()
    return s[-300:] if s else "no message"


# ---------------------------------------------------------------- HTTP


def answer(path, body):
    """(status, JSON) for POST /v1/java/judge or /v1/java/trace."""
    try:
        if len(body) > MAX_BODY:
            raise Bad("request too large")
        req = json.loads(body or b"{}")
        if not isinstance(req, dict):
            raise Bad("send a JSON object")
        op = path.rstrip("/").rsplit("/", 1)[-1]
        if op == "judge":
            return 200, judge(req.get("code"), req.get("spec"), req.get("tests"))
        if op == "trace":
            return 200, trace(req.get("code"), req.get("spec"), req.get("args"), req.get("expect"))
        return 404, {"error": "not found"}
    except Bad as e:
        return 400, {"error": str(e)}
    except ValueError:
        return 400, {"error": "the body is not JSON"}
    finally:
        sweep()


def handler(event, _context):
    """AWS Lambda, API Gateway HTTP API (payload 2.0). The JWT authorizer has already checked the learner."""
    body = event.get("body") or ""
    raw = base64.b64decode(body) if event.get("isBase64Encoded") else body.encode()
    t0 = time.time()
    status, out = answer(event.get("rawPath", ""), raw)
    who = ((event.get("requestContext") or {}).get("authorizer") or {}).get("jwt", {}).get("claims", {}).get("sub", "?")
    print(json.dumps({"path": event.get("rawPath"), "status": status, "ms": round((time.time() - t0) * 1000), "sub": who}))
    return {"statusCode": status, "headers": {"content-type": "application/json"}, "body": json.dumps(out, allow_nan=False)}


def serve(port):
    """A local runner for development and tests, with CORS open to any page."""
    from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

    class H(BaseHTTPRequestHandler):
        def _head(self, status):
            self.send_response(status)
            self.send_header("access-control-allow-origin", "*")
            self.send_header("access-control-allow-headers", "authorization, content-type")
            self.send_header("access-control-allow-methods", "POST, OPTIONS")

        def do_OPTIONS(self):
            self._head(204)
            self.end_headers()

        def do_POST(self):
            n = int(self.headers.get("content-length") or 0)
            status, out = answer(self.path, self.rfile.read(min(n, MAX_BODY + 1)))
            data = json.dumps(out, allow_nan=False).encode()
            self._head(status)
            self.send_header("content-type", "application/json")
            self.send_header("content-length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)

        def log_message(self, *a):
            pass

    tools()
    print(f"Java runner on http://127.0.0.1:{port}/v1/java/judge and /v1/java/trace", flush=True)
    ThreadingHTTPServer(("127.0.0.1", port), H).serve_forever()


if __name__ == "__main__":
    if len(sys.argv) > 1 and sys.argv[1] == "serve":
        serve(int(sys.argv[2]) if len(sys.argv) > 2 else 8787)
    else:
        print(__doc__)
