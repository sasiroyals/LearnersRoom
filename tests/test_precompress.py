"""Size and encoding of what the site ships (LR2-PERF-001, LR2-PERF-002, budget for LR-PERF-001).

CloudFront compresses only objects under 10,000,000 bytes with a type on its list. Every deployable file it would
serve uncompressed must get pre-compressed copies at deploy, the hosting template's viewer-request function must
serve them, and the deploy must check the encoding on the live site afterwards."""
import gzip
import json
import re
import subprocess
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
import precompress  # noqa: E402

TEMPLATE = (ROOT / "infra/aws/learnersroom-hosting.yaml").read_text()
DEPLOY = (ROOT / ".github/workflows/deploy-aws.yml").read_text()
KB = 1024


def function_code():
    m = re.search(r"FunctionCode: !Sub \|\n((?:        .*\n|\n)+)", TEMPLATE)
    return "\n".join(line[8:] for line in m.group(1).splitlines()).replace("${DomainName}", "learners-room.com")


def run_function(uri, accept=None, host="learners-room.com"):
    headers = {"host": {"value": host}}
    if accept is not None:
        headers["accept-encoding"] = {"value": accept}
    event = {"request": {"uri": uri, "headers": headers, "querystring": {}}}
    js = function_code() + f"\nconsole.log(JSON.stringify(handler({json.dumps(event)})));"
    out = subprocess.run(["node", "-e", js], capture_output=True, text=True, check=True).stdout
    return json.loads(out)


def test_every_file_cloudfront_would_not_compress_gets_copies():
    plan = precompress.plan()
    for p in precompress.deployable():
        if p.stat().st_size > precompress.LIMIT:
            assert precompress.site_path(p) in plan, f"{p.name} is over 9.5 MB and would be served uncompressed"
    assert "/index.html" in plan and "/assets/vendor/pglite-0.6.2/pglite.data" in plan
    # the track bundles are deployed too, and each is small enough for CloudFront to compress itself
    bundles = [p for p in precompress.deployable() if p.parent.name == "b"]
    assert bundles and all(precompress.site_path(p) not in plan for p in bundles)


def test_template_serves_exactly_the_planned_copies():
    m = re.search(r"var PRECOMPRESSED = (\{[^}]*\});", TEMPLATE)
    assert m, "the viewer-request function lists the pre-compressed files"
    assert sorted(json.loads(m.group(1))) == sorted(precompress.plan())


@pytest.mark.parametrize("uri,accept,want", [
    ("/", "gzip, deflate, br, zstd", "/index.html.br"),
    ("/", "gzip, deflate", "/index.html.gz"),
    ("/index.html", "br", "/index.html.br"),
    ("/", None, "/"),
    ("/", "identity", "/"),
    ("/", "brotli-not-really", "/"),
    ("/assets/vendor/pglite-0.6.2/pglite.data", "br;q=1.0, gzip;q=0.5", "/assets/vendor/pglite-0.6.2/pglite.data.br"),
    ("/assets/vendor/pglite-0.6.2/pglite.wasm", "br", "/assets/vendor/pglite-0.6.2/pglite.wasm"),
    # q=0 means "not acceptable" (RFC 9110 12.5.3): never send a copy the browser has refused
    ("/", "br;q=0, gzip", "/index.html.gz"),
    ("/", "gzip;q=0, br;q=0", "/"),
    ("/", "br;q=0.0", "/"),
    ("/", "gzip;q=0.000, deflate", "/"),
    ("/", "gzip ; q=0.5", "/index.html.gz"),
    ("/", "BR, GZIP", "/index.html.br"),
    ("/", "*", "/index.html.br"),
    ("/", "*;q=0, identity", "/"),
    ("/", "br;q=0, *", "/index.html.gz"),
])
def test_function_picks_the_copy_the_browser_accepts(uri, accept, want):
    assert run_function(uri, accept)["uri"] == want


def test_function_still_redirects_other_hosts():
    r = run_function("/", "br", host="www.learners-room.com")
    assert r["statusCode"] == 301 and r["headers"]["location"]["value"] == "https://learners-room.com/"


def test_deploy_uploads_copies_and_checks_the_live_encoding():
    assert "python tools/precompress.py --out dist" in DEPLOY
    assert '--content-encoding "$enc"' in DEPLOY
    assert "check / br 2900000" in DEPLOY and "pglite.data br 1500000" in DEPLOY
    assert "max-age=31536000, immutable" in DEPLOY


def test_page_does_not_grow_past_todays_size():
    """A ceiling, not the goal: index.html gzip-compressed was 3,488,256 bytes at the audit (12.33 MB raw)."""
    size = len(gzip.compress((ROOT / "index.html").read_bytes(), 9))
    print(f"index.html: {(ROOT / 'index.html').stat().st_size:,} bytes raw, {size:,} gzip")
    assert size <= 3_600_000


def test_home_transfers_at_most_350_kb():
    """LR-PERF-001 (Phase 2 B2): Home is the shell alone, the track bundles load when a track opens."""
    assert len(gzip.compress((ROOT / "index.html").read_bytes(), 9)) <= 350 * KB
