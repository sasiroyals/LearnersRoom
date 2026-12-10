"""LR-SEO-001 (Phase 2 B6): robots.txt and a sitemap for the live site, "don't index" for staging, and a site
description that covers every subject. Per-address titles are checked in the browser (tests/e2e/check_titles.cjs)."""
import re
import xml.etree.ElementTree as ET
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def test_robots_allows_crawling_and_names_the_sitemap():
    t = (ROOT / "robots.txt").read_text()
    assert "User-agent: *" in t and "Disallow: /\n" not in t
    assert "Sitemap: https://learners-room.com/sitemap.xml" in t


def test_sitemap_lists_only_real_documents():
    root = ET.parse(ROOT / "sitemap.xml").getroot()
    locs = [e.text for e in root.iter("{http://www.sitemaps.org/schemas/sitemap/0.9}loc")]
    assert locs == ["https://learners-room.com/"]
    assert not any("#" in u for u in locs), "hash addresses are not documents a crawler can fetch"


def test_staging_stays_out_of_search():
    wf = (ROOT / ".github/workflows/deploy-staging.yml").read_text()
    assert "Disallow: /" in wf and "x-robots-tag: noindex" in wf


def test_deploy_uploads_and_checks_robots_and_sitemap():
    wf = (ROOT / ".github/workflows/deploy-aws.yml").read_text()
    assert 'aws s3 cp robots.txt' in wf and 'aws s3 cp sitemap.xml' in wf
    assert '"$URL/robots.txt"' in wf and '"$URL/sitemap.xml"' in wf


def test_site_description_covers_every_subject():
    page = (ROOT / "src" / "index.html").read_text()
    d = re.search(r'<meta name="description" content="([^"]+)"', page).group(1)
    for w in ["Python", "Java", "algorithms", "System Design", "SQL", "NoSQL", "machine learning", "LLMs"]:
        assert w in d, w
