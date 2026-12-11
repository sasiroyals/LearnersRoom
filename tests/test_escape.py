"""esc() in src/js/00-core.js makes text safe for HTML content and for attributes quoted either way (LR-SEC-006)."""
import json
import re
import shutil
import subprocess
from pathlib import Path

import pytest

CORE = Path(__file__).resolve().parent.parent / "src" / "js" / "00-core.js"


def esc(text):
    line = next(l for l in CORE.read_text().splitlines() if l.startswith("export const esc =")).removeprefix("export ")
    js = line + f"\nprocess.stdout.write(JSON.stringify(esc({json.dumps(text)})));"
    return json.loads(subprocess.run(["node", "-e", js], capture_output=True, text=True, check=True).stdout)


@pytest.mark.skipif(not shutil.which("node"), reason="needs node")
def test_all_five_characters_become_entities():
    assert esc("&<>\"'") == "&amp;&lt;&gt;&quot;&#39;"


@pytest.mark.skipif(not shutil.which("node"), reason="needs node")
def test_an_attribute_in_single_quotes_cannot_be_closed():
    out = esc("x' onmouseover='alert(1)")
    assert "'" not in out and not re.search(r"[<>\"]", out)
