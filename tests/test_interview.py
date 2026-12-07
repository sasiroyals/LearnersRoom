"""Checks the interview question bank in content/interview/ (shown on the Interview page, src/js/32-interview.js).

Every question must be complete, every id unique across topics, and every `see` link must open real content on
this site: a course lesson, a DSA simulation, a System Design concept or problem, an Important 150 problem, a
practice problem or a build challenge. A link to something that does not exist would be a dead button."""
from __future__ import annotations

import re
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
import build  # noqa: E402

TOPICS = build.load_interview()
QUESTIONS = [(t["topic"], q) for t in TOPICS for q in t["q"]]
LEVELS = {"Junior", "Mid-level", "Senior"}
REQUIRED = {"id", "level", "area", "q", "answer", "points", "trap", "follow", "see"}
OPTIONAL = {"code"}


def site_ids() -> dict[str, set[str]]:
    course = build.load_course()
    curriculum, _ = build.load_dsa()
    _, problems, _ = build.load_design()
    _, concepts = build.load_concepts()
    return {
        "lesson": {l["id"] for lg in course.values() for ch in lg for l in ch["lessons"]},
        "dsa": {t["lesson"] for m in curriculum["module"] for t in m["topic"] if t.get("lesson")},
        "sd": set(problems) | set(concepts),
        "i150": {p["id"] for p in build.i150.load_all()},
        "problem": {p["id"] for ps in build.load_problems().values() for p in ps},
        "build": {c["id"] for c in build.load_challenges()},
    }


IDS = site_ids()


def test_four_topics_in_tab_order():
    assert [t["topic"] for t in TOPICS] == ["python", "java", "dsa", "sd"]
    for t in TOPICS:
        assert t["title"] and len(t["q"]) >= 20, f"{t['topic']}: at least 20 questions"


def test_ids_unique():
    ids = [q["id"] for _, q in QUESTIONS]
    dupes = {i for i in ids if ids.count(i) > 1}
    assert not dupes, f"duplicate question ids: {dupes}"
    for i in ids:
        assert re.fullmatch(r"[a-z][a-z0-9-]+", i), i


def test_every_level_present_per_topic():
    for t in TOPICS:
        assert {q["level"] for q in t["q"]} == LEVELS, f"{t['topic']} should cover junior to senior"


@pytest.mark.parametrize("topic,q", QUESTIONS, ids=[q["id"] for _, q in QUESTIONS])
def test_question_complete(topic, q):
    keys = set(q)
    assert REQUIRED <= keys, f"missing {REQUIRED - keys}"
    assert keys <= REQUIRED | OPTIONAL, f"unknown fields {keys - REQUIRED - OPTIONAL}"
    assert q["level"] in LEVELS
    assert isinstance(q["area"], str) and len(q["area"].strip()) >= 3
    for f in ("q", "trap", "follow"):
        assert isinstance(q[f], str) and len(q[f].strip()) >= 12, f
    assert len(q["answer"]) >= 120, "a strong answer explains, not just names"
    assert 3 <= len(q["points"]) <= 6 and all(isinstance(p, str) and p.strip() for p in q["points"])
    assert len(set(q["points"])) == len(q["points"]), "points are used as an enum for Claude's feedback"
    if "code" in q:
        assert q["code"].strip(), "empty code block"
    assert "TODO" not in str(q) and "coming soon" not in str(q).lower()


@pytest.mark.parametrize("topic,q", QUESTIONS, ids=[q["id"] for _, q in QUESTIONS])
def test_see_links_open_real_content(topic, q):
    for ref in q["see"]:
        kind, _, ident = ref.partition("/")
        assert kind in IDS, f"{ref}: unknown kind"
        assert ident in IDS[kind], f"{ref}: no such {kind} on the site"


def test_nearly_every_question_links_somewhere():
    bare = [q["id"] for _, q in QUESTIONS if not q["see"]]
    assert len(bare) <= 2, f"questions with nothing to open: {bare}"


def test_python_code_questions_compile():
    """Python snippets are opened in the editor and run, so they must at least be valid Python."""
    for topic, q in QUESTIONS:
        if topic == "python" and "code" in q:
            compile(q["code"], q["id"], "exec")
