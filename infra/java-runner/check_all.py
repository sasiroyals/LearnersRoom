"""Runs every Important 150 Java reference solution through the runner, as the page would: all tests judged, and the
first test recorded line by line. Prints one line per problem that fails, then a summary.

    python infra/java-runner/check_all.py [problem ids...]
"""
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path[:0] = [str(ROOT / "infra" / "java-runner"), str(ROOT / "tools")]
import i150  # noqa: E402
import runner  # noqa: E402

ps = [p for p in i150.load_all() if len(sys.argv) < 2 or p["id"] in sys.argv[1:]]
bad, steps, t0 = [], 0, time.time()
for p in ps:
    code = p["java"] if p.get("kind") == "design" else "class Solution {\n" + p["java"] + "\n}\n"
    spec = i150.spec(p)
    tests = [dict(zip(("args", "expect"), runner.harness.split_test(t))) for t in p["tests"]]
    r = runner.judge(code, spec, tests)
    wrong = [x["i"] for x in r["results"] if not x["ok"]]
    if r.get("load") or wrong or "limit" in r or len(r["results"]) != len(tests):
        bad.append(f"{p['id']}: judge {r.get('load') or ''} wrong={wrong} limit={r.get('limit')}")
    R = runner.trace(code, spec, tests[0]["args"], tests[0]["expect"])
    if R.get("err") or not R.get("ok") or not R["steps"]:
        bad.append(f"{p['id']}: trace err={R.get('err')} ok={R.get('ok')} steps={len(R['steps'])}")
    steps += len(R["steps"])
print("\n".join(bad))
print(f"{len(ps)} problems: {len(ps) - len({b.split(':')[0] for b in bad})} judged and recorded right in Java ({steps:,} steps, {time.time() - t0:.0f} s)")
sys.exit(1 if bad else 0)
