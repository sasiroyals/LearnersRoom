"""Every kind of part the rig knows has a picture (Phase 2, owner ask on System Design parts).

Six playground parts (scheduler, circuit breaker, service registry, change data capture, geo index, data warehouse)
had no entry in RIG_GLYPH, so they were drawn as nothing at all: an empty space with a name under it."""
import re
from pathlib import Path

RIG = (Path(__file__).resolve().parent.parent / "src" / "js" / "17-rig.js").read_text()


def block(name: str, until: str) -> str:
    start = RIG.index(f"export const {name} = {{")
    return RIG[start:RIG.index(until, start)]


def test_every_part_kind_has_a_glyph():
    kinds = re.findall(r"^  ([a-z]+):\s*\{name:", block("RIG_KINDS", "\nexport const "), re.M)
    glyphs = re.findall(r"^  ([a-z]+):`", block("RIG_GLYPH", "\nexport function rigGear"), re.M)
    assert len(kinds) >= 33
    assert [k for k in kinds if k not in glyphs] == []


def test_glyphs_have_a_tinted_body():
    # every glyph has a body (.b); app.css tints it with the part's colour, so no picture is plain white or grey
    found = re.findall(r"^  ([a-z]+):`(.*)`,$", block("RIG_GLYPH", "\nexport function rigGear"), re.M)
    assert len(found) >= 33
    for kind, svg in found:
        assert 'class="b"' in svg, kind
