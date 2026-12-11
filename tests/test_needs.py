"""LR2-EDU-011: every NoSQL, ML and LLM lesson names what to learn first (`needs`), like DSA lessons.

build.py turns `needs` into `after` links (title + route); it refuses an unknown id or a same-module lesson that comes
later. These tests hold the floor: every lesson but the documented first ones has at least one need, every need
resolves, and the page shows the links (dsAfter in 20k-kit.js)."""
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
import build  # noqa: E402

# lessons a learner can start with: nothing in the site comes before them
NO_NEEDS = {"nosql": {"why-nosql"}, "ml": {"what-is-ml", "linear-algebra", "probability"}, "llm": set()}
LOAD = {"nosql": build.load_nosql, "ml": build.load_ml, "llm": build.load_llm}


def lessons(mod):
    d = LOAD[mod]()
    return d["lessons"] if isinstance(d.get("lessons"), list) else list(d["lessons"].values())


@pytest.mark.parametrize("mod", sorted(LOAD))
def test_every_lesson_names_what_comes_first(mod):
    missing = [L["id"] for L in lessons(mod) if not L.get("needs") and L["id"] not in NO_NEEDS[mod]]
    assert not missing, f"{mod} lessons without needs: {missing}"


@pytest.mark.parametrize("mod", sorted(LOAD))
def test_needs_resolve_to_links(mod):
    for L in lessons(mod):
        assert len(L.get("after", [])) == len(L.get("needs", [])), L["id"]
        for a in L.get("after", []):
            assert a["t"] and a["h"].startswith("#/"), (L["id"], a)


def test_unknown_or_later_need_is_refused():
    order = [{"id": "a", "title": "A"}, {"id": "b", "title": "B", "needs": ["c"]}, {"id": "c", "title": "C"}]
    with pytest.raises(SystemExit, match="comes later"):
        build.resolve_needs("nosql", order)
    with pytest.raises(SystemExit, match="not a lesson"):
        build.resolve_needs("nosql", [{"id": "a", "title": "A", "needs": ["ml:no-such-lesson"]}])


def test_pages_show_the_links():
    kit = (ROOT / "src" / "js" / "20k-kit.js").read_text()
    assert "export function dsAfter" in kit
    for f in ("42-nosql-page.js", "52-ml-9-page.js", "61-llm-page.js"):
        assert "dsAfter(" in (ROOT / "src" / "js" / f).read_text(), f


def test_dsa_lessons_come_after_what_they_need():
    """LR2-EDU-004 (owner chose the reorder): Foundations keeps beginner lessons only, and the build refuses a lesson
    placed before one it needs."""
    _, lessons = build.load_dsa()
    found = [L for L in lessons if L["module"] == "foundations"]
    assert found and all(L["level"] == "Beginner" for L in found), [(L["id"], L["level"]) for L in found]
    ids = [L["id"] for L in lessons]
    assert ids.index("merge-sort") == ids.index("insertion-sort") + 1
    assert next(L for L in lessons if L["id"] == "dyn-array")["module"] == "arrays"
    bad = [dict(lessons[0], needs=[lessons[1]["id"]])] + lessons[1:]
    with pytest.raises(SystemExit, match="comes later"):
        build.dsa_order_check(bad)


def test_dsa_reorder_changes_no_free_lesson():
    """Moving lessons between DSA modules must not change which lessons are free (pricing is the owner's call)."""
    _, lessons = build.load_dsa()
    free = [L["id"] for L in lessons if L["module"] == "foundations" or L["id"] in build.DSA_FREE_MOVED]
    assert sorted(free) == sorted(["big-o", "factorial", "dyn-array", "merge-sort", "references"])
