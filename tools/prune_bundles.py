"""Which old track bundles the deploy may delete from the site bucket (Phase 2, B2; owner's choice: 30 days and the
last 3 deploys).

A bundle's name is its content hash (build.py), so a new deploy uploads new names next to the old ones. A visitor
whose tab still runs an older index.html keeps fetching the bundles that page names, so the deploy keeps:
  - every bundle a recent deploy named (the last KEEP_DEPLOYS deploy records in deploys/), and
  - every bundle uploaded in the last KEEP_DAYS days,
and deletes only what is older than both.

    python tools/prune_bundles.py --objects objects.json --deploys DIR [--now ISO]
        objects.json: the output of  aws s3api list-objects-v2 --bucket B --prefix b/ (and --prefix p/, merged)
        DIR: the deploy records (deploys/<time>-<commit>.txt, one bundle path per line)
        prints the keys to delete, one per line
"""
from __future__ import annotations

import argparse
import json
from datetime import datetime, timedelta, timezone
from pathlib import Path

KEEP_DAYS = 30
KEEP_DEPLOYS = 3


def to_delete(objects: list[dict], deploys: dict[str, list[str]], now: datetime,
              keep_days: int = KEEP_DAYS, keep_deploys: int = KEEP_DEPLOYS) -> list[str]:
    """objects: [{"Key": "b/x.js", "LastModified": "2026-12-10T00:00:00+00:00"}]; deploys: {record name: [keys]}.
    Record names sort by time (deploys/<UTC time>-<commit>.txt)."""
    recent = sorted(deploys)[-keep_deploys:]
    named = {k for r in recent for k in deploys[r]}
    if not named:
        return []   # no record of what the live page needs: delete nothing
    cutoff = now - timedelta(days=keep_days)
    out = []
    for o in objects:
        key = o["Key"]
        if not key.startswith(("b/", "p/")) or not key.endswith(".js") or key in named:
            continue
        when = datetime.fromisoformat(o["LastModified"].replace("Z", "+00:00"))
        if when < cutoff:
            out.append(key)
    return sorted(out)


def main(argv: list[str] | None = None) -> None:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--objects", required=True)
    ap.add_argument("--deploys", required=True)
    ap.add_argument("--now", help="ISO time (tests); default now")
    a = ap.parse_args(argv)
    data = json.loads(Path(a.objects).read_text() or "{}")
    objects = data.get("Contents", []) if isinstance(data, dict) else data
    deploys = {p.name: [line.strip() for line in p.read_text().splitlines() if line.strip()]
               for p in sorted(Path(a.deploys).glob("*.txt"))}
    now = datetime.fromisoformat(a.now) if a.now else datetime.now(timezone.utc)
    for key in to_delete(objects, deploys, now):
        print(key)


if __name__ == "__main__":
    main()
