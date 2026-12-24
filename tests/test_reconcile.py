"""tools/reconcile_entitlements.py against a moto DynamoDB table shaped like the accounts stack's."""
import json
import os
import sys
from pathlib import Path

import boto3
import pytest

moto = pytest.importorskip("moto")
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "tools"))


@pytest.fixture
def table():
    for k, v in (("AWS_DEFAULT_REGION", "us-east-1"), ("AWS_ACCESS_KEY_ID", "testing"), ("AWS_SECRET_ACCESS_KEY", "testing")):
        os.environ.setdefault(k, v)
    with moto.mock_aws():
        ddb = boto3.resource("dynamodb", region_name="us-east-1")
        t = ddb.create_table(TableName="learners", BillingMode="PAY_PER_REQUEST",
                             KeySchema=[{"AttributeName": "pk", "KeyType": "HASH"}, {"AttributeName": "sk", "KeyType": "RANGE"}],
                             AttributeDefinitions=[{"AttributeName": "pk", "AttributeType": "S"}, {"AttributeName": "sk", "AttributeType": "S"}])
        put = t.put_item
        put(Item={"pk": "TXN#t_ok", "sk": "TXN", "env": "sandbox", "account": "a", "state": "paid"})
        put(Item={"pk": "USER#a", "sk": "ENT#full_access", "level": "full", "env": "sandbox", "source": "t_ok"})
        put(Item={"pk": "TXN#t_lost", "sk": "TXN", "env": "sandbox", "account": "b", "state": "created"})            # webhook never arrived
        put(Item={"pk": "TXN#t_ref", "sk": "TXN", "env": "sandbox", "account": "c", "state": "refunded"})
        put(Item={"pk": "USER#c", "sk": "ENT#full_access", "level": "full", "env": "sandbox", "source": "t_ref"})
        put(Item={"pk": "USER#d", "sk": "ENT#full_access", "level": "full", "env": "sandbox", "source": "t_never"})  # no payment
        put(Item={"pk": "USER#a", "sk": "PROG#x", "v": 1})
        yield t


def test_every_mismatch_is_listed_and_apply_only_adds_lost_payments(table, tmp_path):
    import reconcile_entitlements as R
    paid = tmp_path / "paid.json"
    paid.write_text(json.dumps(["t_ok", "t_lost", "t_ref", "t_stranger"]))
    r = R.reconcile(table, json.loads(paid.read_text()))
    assert r["ok"] == 1
    assert r["missing_access"] == [{"txn": "t_lost", "account": "b", "env": "sandbox"}]
    assert r["unknown_transaction"] == [{"txn": "t_stranger"}]
    assert r["refunded_with_access"] == [{"txn": "t_ref", "account": "c"}]
    assert {"account": "d", "source": "t_never"} in r["access_without_payment"]
    assert R.main(["--table", "learners", "--paddle-json", str(paid)]) == 1            # mismatches: non-zero exit
    assert table.get_item(Key={"pk": "USER#b", "sk": "ENT#full_access"}).get("Item") is None   # read-only by default
    R.main(["--table", "learners", "--paddle-json", str(paid), "--apply"])
    assert table.get_item(Key={"pk": "USER#b", "sk": "ENT#full_access"})["Item"]["source"] == "t_lost"
    # nothing else was changed: the unpaid and the refunded access are left for a person to decide
    assert table.get_item(Key={"pk": "USER#d", "sk": "ENT#full_access"}).get("Item")
    assert table.get_item(Key={"pk": "USER#c", "sk": "ENT#full_access"}).get("Item")
    assert table.get_item(Key={"pk": "USER#b", "sk": "ENT#full_access"})["Item"]["env"] == "sandbox"
    live = R.reconcile(table, [], "production")            # test-card records are not part of the live books
    assert live["access_without_payment"] == [] and live["ok"] == 0
    r2 = R.reconcile(table, json.loads(paid.read_text()))
    assert r2["missing_access"] == [] and r2["ok"] == 2


def test_the_paddle_key_never_follows_a_next_page_to_another_host(monkeypatch):
    import io
    import reconcile_entitlements as rec

    sent = []

    def fake_open(req, timeout=0):
        sent.append(req.full_url)
        body = {"data": [{"id": "t1"}], "meta": {"pagination": {"has_more": True, "next": "https://evil.example/transactions?after=t1"}}}
        return io.BytesIO(json.dumps(body).encode())

    monkeypatch.setattr(rec.urllib.request, "urlopen", fake_open)
    with pytest.raises(SystemExit):
        rec.paddle_completed("sandbox", "k")
    assert sent == [sent[0]] and sent[0].startswith("https://sandbox-api.paddle.com/")
