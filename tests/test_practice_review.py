"""Every practice problem names the lesson to review, and the build refuses one that names no lesson (LR2-FUNC-002).

The problems were written against the first lesson set (content/python) and kept its ids after the course
(content/course/py) replaced it, so "Review the lesson" opened the chapter list instead. Each problem now has
review = a Python course lesson id, or "dsa:<id>" for a DSA lesson. tests/e2e/check_practice_links.cjs clicks them.
"""
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
import build  # noqa: E402


def test_every_problem_reviews_a_real_lesson():
    targets = build.review_targets()
    problems = [p for ps in build.load_problems().values() for p in ps]
    assert len(problems) == 119
    assert all(p["review"] in targets for p in problems)
    # the old first-lesson-set ids are no longer what Practice opens
    assert not any(p["review"] == p["lesson"] for p in problems)


def test_build_refuses_a_dangling_review(monkeypatch):
    real = build.load_toml

    def broken(path):
        data = real(path)
        if Path(path).parent.name == "problems" and data.get("topic") == "03":
            data["problem"][0]["review"] = "str_index"  # an old id, as before the fix
        return data

    monkeypatch.setattr(build, "load_toml", broken)
    with pytest.raises(SystemExit, match="first_last.*str_index"):
        build.load_problems()
