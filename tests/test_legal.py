"""The pricing, terms, privacy, refund and contact pages (content/legal, build.py load_legal): nothing is on the site until
the owner publishes them, they cannot be published half filled in, and they say what the site and its plan say."""
import json
import re
import shutil
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))
import build  # noqa: E402

FILLED = {"legal_name": "Test <Seller> & Co", "address": "1 Test Street", "email": "help@example.com", "jurisdiction": "Testland",
          "minimum_age": "13", "refund_days": "14", "effective_date": "2027-01-15", "liability": ""}


def folder(tmp_path, published=True, **change):
    shutil.copytree(ROOT / "content" / "legal", tmp_path / "legal")
    vals = {**FILLED, **change}
    (tmp_path / "legal" / "owner.toml").write_text(f"published = {str(published).lower()}\n" + "".join(f"{k} = {json.dumps(v)}\n" for k, v in vals.items()))
    return tmp_path / "legal"


def test_the_site_matches_the_owners_switch():
    """no page, text or link while owner.toml says published = false"""
    pages = build.load_legal()
    meta = json.loads(re.search(r'id="lr-data">(.*?)</script>', (ROOT / "index.html").read_text(), re.S).group(1))["meta"]
    assert meta["legal"] == ([[k, t] for k, t in build.LEGAL_PAGES] if pages else [])


def test_every_page_is_complete_when_published(tmp_path):
    pages = build.load_legal(folder(tmp_path))
    assert list(pages) == [k for k, _ in build.LEGAL_PAGES]
    for k, h in pages.items():
        assert not re.search(r"[{}]|\*\*|\]\(|\[[A-Z ]+\]|<p>\s*</p>", h), (k, re.search(r"[{}]|\*\*|\]\(|\[[A-Z ]+\]|<p>\s*</p>", h))
        assert h.count("<h1>") == 1 and "<Seller>" not in h, k
        for to in re.findall(r'href="#/legal/([^"]+)"', h):
            assert to in pages, (k, to)
    assert "Test &lt;Seller&gt; &amp; Co" in pages["terms"]            # Paddle checks that the terms name the seller
    assert f"${build.PLAN['price']}" in pages["pricing"] and f"first {build.PREVIEW} lessons" in pages["pricing"]
    assert "14 days" in pages["pricing"] and "<b>14 days</b>" in pages["refunds"] and "15 January 2027" in pages["privacy"]
    assert '<div id="lg-buy"></div>' in pages["pricing"]


def test_no_refund_window_reads_right(tmp_path):
    pages = build.load_legal(folder(tmp_path, refund_days="0", address="", liability="Our liability is limited to the price paid."))
    assert "0 days" not in pages["refunds"] + pages["pricing"] and "where the law gives you the right" in pages["refunds"]
    assert "Our liability is limited" in pages["terms"]


@pytest.mark.parametrize("change", [{k: ""} for k in build.LEGAL_NEEDED] + [{"email": "nobody"}, {"refund_days": "two weeks"}, {"effective_date": "soon"}])
def test_an_unfinished_page_cannot_be_published(tmp_path, change):
    with pytest.raises(SystemExit, match=next(iter(change))):
        build.load_legal(folder(tmp_path, **change))


def test_unpublished_gives_nothing(tmp_path):
    assert build.load_legal(folder(tmp_path, published=False)) == {}
