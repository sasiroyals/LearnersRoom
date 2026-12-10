"""Learners Room real-visitor monitoring endpoint (Phase 2 B5, LR2-OPS-001). PREPARED, SWITCHED OFF.

The owner chose a first-party endpoint (2026-12-10) over CloudWatch RUM. It exists only when cdk.json says
"monitor": "on", and the site sends nothing until config/monitor.json names this address. Both need the owner's go
and a privacy notice first (docs/phase2/monitoring.md).

POST /api/v1/rum   one report per sampled page view, from src/js/00g-monitor.js:
    {"v": 1, "r": "#/dsa/learn/:id", "d": "phone", "b": "5d8b6bc1ae", "m": {"lcp", "cls", "inp", "ttfb"},
     "e": [{"k", "s", "l", "x"}]}

What is kept: counters only. Each report adds 1 to one item per day, route template, device class, country and build
(fixed histogram buckets for each timing, and a count per error kind/file/line/name). The report itself, the
address it came from and every header are dropped once counted. The country is CloudFront's two-letter guess from
the connection (CloudFront-Viewer-Country), or "xx". Counters expire after 13 months (TTL). Percentiles are read
from the buckets (summarise()).
Anything that does not match the shape above is refused with 400 and nothing is counted.
"""
import datetime
import json
import os
import re
import time

TABLE = os.environ.get("TABLE", "")
KEEP_DAYS = 400
MAX_BODY = 2048

# histogram upper bounds; a value above the last bound counts in the last bucket ("more")
BOUNDS = {
    "lcp": [500, 1000, 1500, 2000, 2500, 3000, 4000, 6000, 10000],      # ms
    "inp": [50, 100, 200, 300, 500, 1000],                                # ms
    "ttfb": [100, 200, 400, 800, 1200, 2000],                             # ms
    "cls": [0.01, 0.05, 0.1, 0.15, 0.25, 0.5],                            # unitless
}
LIMIT = {"lcp": 120000, "inp": 60000, "ttfb": 60000, "cls": 50}
ROUTE = re.compile(r"^#/[A-Za-z0-9_:/-]{0,80}$")
BUILD = re.compile(r"^[A-Za-z0-9]{0,16}$")
FILE = re.compile(r"^[A-Za-z0-9_.-]{0,60}$")
NAME = re.compile(r"^[A-Za-z0-9_-]{0,40}$")
DEVICES = {"phone", "tablet", "desktop"}
KINDS = {"error", "rejection", "bundle"}

_table = None


def table():
    global _table
    if _table is None:
        import boto3
        _table = boto3.resource("dynamodb").Table(TABLE)
    return _table


def reply(status, body=None):
    return {"statusCode": status, "headers": {"content-type": "application/json", "cache-control": "no-store"},
            "body": json.dumps(body if body is not None else {})}


def bucket(metric, value):
    for i, top in enumerate(BOUNDS[metric]):
        if value <= top:
            return i
    return len(BOUNDS[metric])


def parse(raw):
    """The report as counters to add, or None when it is not a report from the site."""
    if not isinstance(raw, str) or len(raw.encode()) > MAX_BODY:
        return None
    try:
        r = json.loads(raw)
    except ValueError:
        return None
    if not isinstance(r, dict) or r.get("v") != 1 or set(r) - {"v", "r", "d", "b", "m", "e"}:
        return None
    route, dev, build, m, errs = r.get("r"), r.get("d"), r.get("b", ""), r.get("m", {}), r.get("e", [])
    if not (isinstance(route, str) and ROUTE.match(route) and dev in DEVICES and isinstance(build, str) and BUILD.match(build)):
        return None
    if not isinstance(m, dict) or set(m) - set(BOUNDS) or not isinstance(errs, list) or len(errs) > 5:
        return None
    add = {"n": 1}
    for k, v in m.items():
        if isinstance(v, bool) or not isinstance(v, (int, float)) or not 0 <= v <= LIMIT[k]:
            return None
        add[f"{k}_{bucket(k, v)}"] = 1
    for e in errs:
        if not isinstance(e, dict) or set(e) - {"k", "s", "l", "x"} or e.get("k") not in KINDS:
            return None
        s, line, x = e.get("s", ""), e.get("l", 0), e.get("x", "")
        if not (isinstance(s, str) and FILE.match(s) and isinstance(x, str) and NAME.match(x)
                and isinstance(line, int) and not isinstance(line, bool) and 0 <= line <= 10_000_000):
            return None
        add[f"err|{e['k']}|{s}:{line}|{x}"] = 1
    return {"route": route, "device": dev, "build": build, "add": add}


def handler(event, _ctx):
    if event.get("routeKey") != "POST /api/v1/rum":
        return reply(404, {"error": "not_found"})
    headers = {k.lower(): v for k, v in (event.get("headers") or {}).items()}
    body = event.get("body") or ""
    if event.get("isBase64Encoded"):
        import base64
        try:
            body = base64.b64decode(body).decode()
        except ValueError:
            return reply(400, {"error": "bad_report"})
    rep = parse(body)
    if rep is None:
        return reply(400, {"error": "bad_report"})
    cc = headers.get("cloudfront-viewer-country", "")
    cc = cc.lower() if re.fullmatch(r"[A-Za-z]{2}", cc or "") else "xx"
    count(rep, cc, time.time())
    return reply(204, None) | {"body": ""}


def count(rep, cc, now):
    day = datetime.datetime.fromtimestamp(now, datetime.timezone.utc).strftime("%Y-%m-%d")
    names, values, sets = {"#exp": "exp"}, {":exp": int(now) + KEEP_DAYS * 86400}, []
    for i, (k, v) in enumerate(sorted(rep["add"].items())):
        names[f"#a{i}"] = k
        values[f":a{i}"] = v
        sets.append(f"#a{i} :a{i}")
    table().update_item(
        Key={"pk": f"RUM#{day}", "sk": f"{rep['route']}|{rep['device']}|{cc}|{rep['build']}"},
        UpdateExpression="ADD " + ", ".join(sets) + " SET #exp = :exp",
        ExpressionAttributeNames=names, ExpressionAttributeValues=values,
    )


def summarise(items):
    """Counters of one or more items -> {"n", metric: {"p50", "p75", "p95"} (bucket upper bounds), "errors": {...}}."""
    total, hist, errors = 0, {k: [0] * (len(b) + 1) for k, b in BOUNDS.items()}, {}
    for it in items:
        total += int(it.get("n", 0))
        for k, v in it.items():
            m = re.fullmatch(r"(lcp|inp|ttfb|cls)_(\d+)", k)
            if m and int(m.group(2)) < len(hist[m.group(1)]):
                hist[m.group(1)][int(m.group(2))] += int(v)
            elif k.startswith("err|"):
                errors[k[4:]] = errors.get(k[4:], 0) + int(v)
    out = {"n": total, "errors": errors}
    for k, h in hist.items():
        seen = sum(h)
        if not seen:
            continue
        out[k] = {"n": seen}
        for p in (50, 75, 95):
            run, need = 0, seen * p / 100
            for i, c in enumerate(h):
                run += c
                if run >= need:
                    out[k][f"p{p}"] = BOUNDS[k][i] if i < len(BOUNDS[k]) else f">{BOUNDS[k][-1]}"
                    break
    return out
