"""Checks for the Python and Java courses in content/course/.

Every lesson's program was run for real by tools/trace.py; these tests make sure
the saved trace matches the code, and that everything the lesson says points at a
step that really happens.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT / "tools"))
import build  # noqa: E402
import trace as tracer  # noqa: E402

COURSE = build.load_course()
WORDS = {w["term"]: w for w in build.load_toml(ROOT / "content" / "course" / "glossary.toml")["word"]}
LESSONS = [(lang, ch, l) for lang, chs in COURSE.items() for ch in chs for l in ch["lessons"]]
IDS = [l["id"] for _, _, l in LESSONS]
BY_ID = {l["id"]: (lang, ch, l) for lang, ch, l in LESSONS}


def test_ids_are_unique():
    assert len(IDS) == len(set(IDS))


def test_chapters_are_numbered_in_order():
    for lang, chs in COURSE.items():
        nums = [c["chapter"] for c in chs]
        assert nums == sorted(nums) and len(nums) == len(set(nums)), lang
        for c in chs:
            for field in ("title", "level", "book", "about", "planned"):
                assert c.get(field), f"{lang} chapter {c['chapter']} is missing {field}"


@pytest.mark.parametrize("lesson_id", IDS)
def test_trace_matches_code(lesson_id):
    lang, _, l = BY_ID[lesson_id]
    path = ROOT / "content" / "course" / "traces" / f"{lesson_id}.json"
    saved = json.loads(path.read_text())
    src = next(x for x in tracer.lessons() if x[1]["id"] == lesson_id)[1]
    assert saved["hash"] == tracer.code_hash(lang, src["code"], src.get("input")), "the code changed: run  python tools/trace.py"
    assert saved["steps"], "the program did nothing"
    assert len(saved["steps"]) <= 60, "keep a lesson under 60 steps"


def step_keys(steps):
    keys = set()
    seen = {}
    for st in steps:
        key = "call." + st["frames"][-1]["name"] if st["ev"] == "call" else str(st["line"])
        seen[key] = seen.get(key, 0) + 1
        keys.add(key)
        keys.add(f"{key}.{seen[key]}")
    return keys


@pytest.mark.parametrize("lesson_id", IDS)
def test_lesson_fields(lesson_id):
    _, _, l = BY_ID[lesson_id]
    for field in ("name", "title", "idea", "analogy", "code", "pseudo", "recap", "check", "step", "ask"):
        assert l.get(field), f"missing {field}"
    assert len(l["ask"]) >= 2, "ask at least two guess questions"
    lines = l["code"].rstrip("\n").split("\n")
    assert len(l["pseudo"]) == len(lines), f"pseudo needs one entry per code line ({len(lines)}), '' for blank lines"


@pytest.mark.parametrize("lesson_id", IDS)
def test_lesson_is_a_planned_topic(lesson_id):
    _, ch, l = BY_ID[lesson_id]
    assert l["name"] in ch["planned"], f"name {l['name']!r} is not in chapter {ch['chapter']}'s planned topics"
    same = [x["id"] for x in ch["lessons"] if x["name"] == l["name"]]
    assert same == [lesson_id], f"two lessons teach {l['name']!r}: {same}"


@pytest.mark.parametrize("lesson_id", IDS)
def test_narration_points_at_real_steps(lesson_id):
    _, _, l = BY_ID[lesson_id]
    keys = step_keys(l["trace"])
    for key, note in l["step"].items():
        assert key in keys, f"step.{key} never happens; real steps are {sorted(keys)}"
        assert note.get("say") and note.get("talk"), f"step.{key} needs talk and say"


@pytest.mark.parametrize("lesson_id", IDS)
def test_questions_are_well_formed(lesson_id):
    _, _, l = BY_ID[lesson_id]
    lines = {st["line"] for st in l["trace"]}
    for a in l["ask"]:
        assert a["line"] in lines, f"ask on line {a['line']}, which never runs"
        assert 0 <= a["answer"] < len(a["options"]) and a.get("why")
    c = l["check"]
    assert 0 <= c["answer"] < len(c["options"]) and len(c["why"]) == len(c["options"])


@pytest.mark.parametrize("lesson_id", IDS)
def test_words_are_in_the_glossary(lesson_id):
    lang, _, l = BY_ID[lesson_id]
    for w in l.get("words", []):
        assert w in WORDS, f"{w!r} is not in content/course/glossary.toml"
        assert WORDS[w].get("lang", lang) == lang, f"{w!r} is a {WORDS[w]['lang']} word"
