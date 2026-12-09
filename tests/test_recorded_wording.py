"""Recorded lessons say they are recorded (audit finding LR-CONTENT-002).

The Python and Java course lessons replay a recording of a real CPython / JDK run made at build time (tools/trace.py);
nothing runs while the learner watches. The course page, the home page card and the lesson stage must say so, and no
wording about the course may claim it "runs live" or shows a "live stage". DSA lessons run a JavaScript simulation of
the code shown, so their operation counter says that rather than "as the code runs".
"""
import re
from pathlib import Path

SRC = Path(__file__).resolve().parent.parent / "src" / "js"
LIVE = re.compile(r"live stage|runs? live|running live|live run of the program", re.I)


def test_course_copy_does_not_claim_live_runs():
    for name in ("10a-course.js", "18-home.js"):
        for n, line in enumerate((SRC / name).read_text().splitlines(), 1):
            assert not LIVE.search(line), f"{name}:{n} calls a recorded lesson live: {line.strip()[:120]}"


def test_course_page_says_recorded():
    text = (SRC / "10a-course.js").read_text()
    lede = re.search(r'<p class="co-lede">(.*?)</p>', text).group(1)
    assert "recorded from a real run" in lede.lower() and "replayed step by step" in lede.lower()
    # the lesson stage carries the same label next to the program's output
    assert re.search(r'class="co-rec"[^>]*>Recorded from a real run<', text)


def test_dsa_counter_is_a_simulation():
    text = (SRC / "27-dsa.js").read_text()
    assert "Counted as the code runs" not in text
    assert "simulation of this code" in text
