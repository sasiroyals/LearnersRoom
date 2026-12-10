"""The monitoring endpoint (lambda/rum): only well-formed reports from the site are counted, and only as counters."""
import importlib.util
import json
from pathlib import Path

import pytest

SRC = Path(__file__).resolve().parent.parent / "lambda" / "rum" / "handler.py"
GOOD = {"v": 1, "r": "#/dsa/learn/:id", "d": "phone", "b": "5d8b6bc1ae", "m": {"lcp": 1800, "cls": 0.02, "inp": 120, "ttfb": 300},
        "e": [{"k": "bundle", "s": "", "l": 0, "x": "sql"}, {"k": "error", "s": "dsa.1a2b3c4d5e.js", "l": 12, "x": "TypeError"}]}


@pytest.fixture()
def h():
    spec = importlib.util.spec_from_file_location("rum_handler", SRC)
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    mod.updates = []

    class T:
        def update_item(self, **kw):
            mod.updates.append(kw)
    mod._table = T()
    return mod


def post(h, body, country="IN"):
    raw = body if isinstance(body, str) else json.dumps(body)
    return h.handler({"routeKey": "POST /api/v1/rum", "headers": {"CloudFront-Viewer-Country": country, "X-Forwarded-For": "203.0.113.9"}, "body": raw}, None)


def test_a_report_becomes_counters_keyed_by_day_route_device_country_build(h):
    assert post(h, GOOD)["statusCode"] == 204
    (u,) = h.updates
    assert u["Key"]["pk"].startswith("RUM#") and u["Key"]["sk"] == "#/dsa/learn/:id|phone|in|5d8b6bc1ae"
    added = {u["ExpressionAttributeNames"][n]: u["ExpressionAttributeValues"][":" + n[1:]] for n in u["ExpressionAttributeNames"] if n.startswith("#a")}
    assert added == {"n": 1, "lcp_3": 1, "cls_1": 1, "inp_2": 1, "ttfb_2": 1, "err|bundle|:0|sql": 1, "err|error|dsa.1a2b3c4d5e.js:12|TypeError": 1}
    assert u["UpdateExpression"].startswith("ADD ") and "SET #exp = :exp" in u["UpdateExpression"]


def test_nothing_that_identifies_a_visitor_is_stored(h):
    post(h, GOOD)
    stored = json.dumps(h.updates, default=str)
    assert "203.0.113.9" not in stored and "Forwarded" not in stored


def test_unknown_country_header_is_xx(h):
    post(h, GOOD, country="<script>")
    assert h.updates[0]["Key"]["sk"].split("|")[2] == "xx"


@pytest.mark.parametrize("bad", [
    "not json", "[]", json.dumps({**GOOD, "v": 2}), json.dumps({**GOOD, "who": "me"}),
    json.dumps({**GOOD, "r": "#/dsa/learn/binary-search?email=a@b.c"}), json.dumps({**GOOD, "r": "https://evil/"}),
    json.dumps({**GOOD, "d": "fridge"}), json.dumps({**GOOD, "m": {"lcp": -1}}), json.dumps({**GOOD, "m": {"lcp": True}}),
    json.dumps({**GOOD, "m": {"fps": 60}}), json.dumps({**GOOD, "e": [{"k": "error", "s": "a.js", "l": 1, "x": "x", "msg": "secret"}]}),
    json.dumps({**GOOD, "e": [{"k": "error", "s": "a b.js", "l": 1, "x": "TypeError"}]}),
    json.dumps({**GOOD, "e": [{"k": "error", "s": "", "l": 0, "x": "x"}] * 6}),
    json.dumps({**GOOD, "b": "x" * 40}), "x" * 3000,
])
def test_anything_else_is_refused_and_not_counted(h, bad):
    assert post(h, bad)["statusCode"] == 400
    assert not h.updates


def test_other_routes_are_not_served(h):
    assert h.handler({"routeKey": "GET /api/v1/rum", "body": ""}, None)["statusCode"] == 404


def test_percentiles_come_from_the_buckets(h):
    items = [{"n": 10, "lcp_0": 5, "lcp_4": 3, "lcp_9": 2, "err|bundle|:0|sql": 1}, {"n": 2, "lcp_4": 2, "err|bundle|:0|sql": 2}]
    s = h.summarise(items)
    assert s["n"] == 12 and s["errors"] == {"bundle|:0|sql": 3}
    assert s["lcp"] == {"n": 12, "p50": 2500, "p75": 2500, "p95": ">10000"}
