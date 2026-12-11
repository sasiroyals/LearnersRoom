"""LR2-EDU-007: first lessons stay gentle.

A beginner's first lesson in a module, and the first lesson of each course chapter, may bring in at most three new
words. Extra detail moves behind an "Advanced" disclosure instead of being deleted.
"""
import glob
import tomllib
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
FIRST_BUDGET = 3     # new words in the first lesson of a chapter / module
LESSON_BUDGET = 4    # new words in any course lesson (java-primitives names four types at once)


def load(p):
    with open(p, "rb") as f:
        return tomllib.load(f)


def course_chapters(lang):
    return [load(p) for p in sorted(glob.glob(str(ROOT / f"content/course/{lang}/*.toml")))]


@pytest.mark.parametrize("lang", ["py", "java"])
def test_course_lessons_bring_few_new_words(lang):
    seen, bad = set(), []
    for ch in course_chapters(lang):
        for i, lesson in enumerate(ch.get("lesson", [])):
            words = lesson.get("words", [])
            new = [w for w in words if w not in seen]
            budget = FIRST_BUDGET if i == 0 else LESSON_BUDGET
            if len(new) > budget:
                bad.append(f"{lesson['id']}: {len(new)} new words {new} (budget {budget})")
            seen |= set(words)
    assert not bad, "\n".join(bad)


def test_first_dsa_lesson_keeps_extra_notation_advanced():
    first = load(ROOT / "content/dsa/lessons/01-foundations.toml")["lesson"][0]
    assert first["id"] == "big-o"
    shown = " ".join([first.get("goal", ""), first.get("idea", "") if isinstance(first.get("idea"), str)
                      else " ".join(first.get("idea", []))])
    for word in ("Omega", "Theta", "Ω", "Θ"):
        assert word not in shown, f"{word} belongs in the Advanced part of big-o"
    adv = first.get("advanced")
    assert adv and adv.get("title") and adv.get("text"), "big-o keeps the extra notation in an Advanced part"


def sd_concepts():
    cat = load(ROOT / "content/design/concepts/catalog.toml")
    return [c["id"] for c in cat["concept"]]


def test_first_sd_concept_shows_three_words_or_fewer():
    first = sd_concepts()[0]
    key = load(ROOT / f"content/design/concepts/{first}.toml")["learn"]["key"]
    core = [k for k in key if not k.get("advanced")]
    assert 1 <= len(core) <= FIRST_BUDGET, f"{first}: {len(core)} core words"
    assert len(key) > len(core), "the other words stay, behind the Advanced disclosure"


@pytest.mark.parametrize("cid", sd_concepts())
def test_sd_concepts_with_advanced_words_keep_a_short_core(cid):
    key = load(ROOT / f"content/design/concepts/{cid}.toml").get("learn", {}).get("key", [])
    if not any(k.get("advanced") for k in key):
        return
    core = [k for k in key if not k.get("advanced")]
    assert 1 <= len(core) <= FIRST_BUDGET, f"{cid}: {len(core)} core words"
