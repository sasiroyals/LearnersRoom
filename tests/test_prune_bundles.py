"""tools/prune_bundles.py and the deploy steps around it (Phase 2 B2: old bundles stay 30 days and for the last 3 deploys)."""
import sys
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))
import prune_bundles as pb  # noqa: E402

NOW = datetime(2026, 12, 10, tzinfo=timezone.utc)


def obj(key, day):
    return {"Key": key, "LastModified": f"2026-{day}T00:00:00+00:00"}


def test_keeps_bundles_of_the_last_three_deploys_however_old():
    objs = [obj("b/a.1.js", "01-01"), obj("b/a.2.js", "02-01"), obj("b/a.3.js", "03-01"), obj("b/a.4.js", "04-01")]
    deploys = {"20260101-x.txt": ["b/a.1.js"], "20260201-x.txt": ["b/a.2.js"], "20260301-x.txt": ["b/a.3.js"], "20260401-x.txt": ["b/a.4.js"]}
    assert pb.to_delete(objs, deploys, NOW) == ["b/a.1.js"]


def test_keeps_anything_uploaded_in_the_last_30_days():
    objs = [obj("b/old.js", "11-01"), obj("b/new.js", "11-20"), obj("b/live.js", "01-01")]
    assert pb.to_delete(objs, {"20261209-x.txt": ["b/live.js"]}, NOW) == ["b/old.js"]


def test_without_deploy_records_deletes_nothing():
    assert pb.to_delete([obj("b/old.js", "01-01")], {}, NOW) == []


def test_only_touches_bundles():
    objs = [obj("b/notes.txt", "01-01"), obj("index.html", "01-01"), obj("b/x.js", "01-01")]
    assert pb.to_delete(objs, {"r.txt": ["b/y.js"]}, NOW) == ["b/x.js"]


def test_deploy_uploads_bundles_before_the_page_and_prunes_after():
    wf = (ROOT / ".github/workflows/deploy-aws.yml").read_text()
    up, page, prune = wf.index('aws s3 sync b "s3://$BUCKET/b"'), wf.index('aws s3 cp index.html "s3://$BUCKET/index.html"'), wf.index("tools/prune_bundles.py")
    assert up < page < prune
    sync = wf[up:wf.index("\n", wf.index("--cache-control", up))]
    assert "--delete" not in sync and "immutable" in wf[up - 400:up + 300]
    assert "deploys/" in wf[up:page]
