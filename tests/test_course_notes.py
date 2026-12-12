"""LR2-EDU-003: authored step notes in the Python and Java course.

A note is keyed by the line number (or `call.<name>` for a call), optionally with `.N` for the N-th time the trace
reaches it; a plain key means the first time (coNote in 10a-course.js). This file holds the floor from the audit:
authored notes on at least 40% of the steps of every lesson with 8 or more steps, no lesson without notes. It also
checks that every note is reached by its lesson's trace (a dead note teaches nothing) and that the speaker (`who`) is
the output or a name the learner can see on the stage at that step."""
import json
import tomllib
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
COURSE = ROOT / "content" / "course"
FLOOR, BIG = 0.4, 8


def lessons():
    for f in sorted(COURSE.glob("*/*.toml")):
        for x in tomllib.loads(f.read_text()).get("lesson", []):
            tr = COURSE / "traces" / f"{x['id']}.json"
            if tr.exists():
                yield x, json.loads(tr.read_text())["steps"]


def walk(steps):
    """(step, key, visit) for every step, keys as coNote builds them"""
    seen = {}
    for s in steps:
        key = ("call." + s["frames"][-1]["name"]) if s["ev"] == "call" else str(s["line"])
        seen[key] = seen.get(key, 0) + 1
        yield s, key, seen[key]


def note_for(notes, key, visit):
    return notes.get(f"{key}.{visit}") or (notes.get(key) if visit == 1 else None)


ALL = list(lessons())


def test_floor_of_authored_notes():
    low, none = [], []
    for x, steps in ALL:
        notes = x.get("step") or {}
        hit = sum(1 for _, k, v in walk(steps) if note_for(notes, k, v))
        if not hit:
            none.append(x["id"])
        if len(steps) >= BIG and hit < FLOOR * len(steps):
            low.append(f"{x['id']} {hit}/{len(steps)}")
    assert not none, f"lessons with no authored note: {none}"
    assert not low, f"lessons with {BIG}+ steps below {FLOOR:.0%} authored notes: {low}"


@pytest.mark.parametrize("x,steps", ALL, ids=[x["id"] for x, _ in ALL])
def test_every_note_is_reached_and_speaker_is_on_stage(x, steps):
    notes = x.get("step") or {}
    used = set()
    for s, k, v in walk(steps):
        for name in (f"{k}.{v}", k if v == 1 else None):
            if name and name in notes:
                used.add(name)
                who = notes[name].get("who")
                if who and who != "out":
                    names = {n for fr in s["frames"] for n, _ in fr["vars"]}
                    classes = {o.get("name") for o in s.get("heap", {}).values()} | {o.get("cls") for o in s.get("heap", {}).values()}
                    assert who in names or who in classes, f"{x['id']} note {name}: speaker {who!r} is not on the stage"
                break
    dead = sorted(set(notes) - used)
    assert not dead, f"{x['id']}: notes no step reaches: {dead}"
