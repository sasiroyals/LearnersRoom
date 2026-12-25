"""Purchases through Paddle (infra/cdk/lambda/pay) against moto: signed webhooks only, server-made transactions only,
each event once, refunds and chargebacks take access away, test mode only."""
import hashlib
import hmac
import io
import json
import sys
import time
from pathlib import Path

import boto3
import pytest
from boto3.dynamodb.conditions import Key
from moto import mock_aws

PAY = Path(__file__).resolve().parent.parent / "lambda" / "pay"
SECRET = {"api_key": "pdl_sdbx_apikey_test", "webhook_secret": "pdl_ntfset_test", "client_token": "test_ctok",
          "price_id": "pri_fullaccess", "environment": "sandbox"}


@pytest.fixture()
def pay(monkeypatch):
    for k, v in {"AWS_DEFAULT_REGION": "us-east-1", "AWS_ACCESS_KEY_ID": "t", "AWS_SECRET_ACCESS_KEY": "t", "TABLE": "learners", "SECRET": "learnersroom/paddle", "TEST_PURCHASES": "yes"}.items():
        monkeypatch.setenv(k, v)
    with mock_aws():
        boto3.client("dynamodb").create_table(
            TableName="learners", BillingMode="PAY_PER_REQUEST",
            KeySchema=[{"AttributeName": "pk", "KeyType": "HASH"}, {"AttributeName": "sk", "KeyType": "RANGE"}],
            AttributeDefinitions=[{"AttributeName": "pk", "AttributeType": "S"}, {"AttributeName": "sk", "AttributeType": "S"}])
        boto3.client("secretsmanager").create_secret(Name="learnersroom/paddle", SecretString=json.dumps(SECRET))
        sys.path.insert(0, str(PAY))
        sys.modules.pop("handler", None)
        import handler
        sent = []

        def fake_urlopen(req, timeout=0):
            sent.append({"url": req.full_url, "auth": req.headers.get("Authorization"), "body": json.loads(req.data)})
            return io.BytesIO(json.dumps({"data": {"id": "txn_%02d" % len(sent)}}).encode())
        monkeypatch.setattr(handler.urllib.request, "urlopen", fake_urlopen)
        handler.sent = sent
        yield handler
        sys.path.remove(str(PAY))


def checkout(h, sub="user-a"):
    r = h.handler({"routeKey": "POST /v1/checkout", "requestContext": {"authorizer": {"jwt": {"claims": {"sub": sub}}}}}, None)
    return r["statusCode"], json.loads(r["body"])


def hook(h, event, secret=SECRET["webhook_secret"], ts=None, sig=None):
    raw = json.dumps(event)
    ts = str(int(time.time())) if ts is None else str(ts)
    sig = sig or hmac.new(secret.encode(), (ts + ":" + raw).encode(), hashlib.sha256).hexdigest()
    r = h.handler({"routeKey": "POST /v1/pay/webhook", "headers": {"Paddle-Signature": f"ts={ts};h1={sig}"}, "body": raw}, None)
    return r["statusCode"], json.loads(r["body"])


def paid(txn, eid="evt_1", price="pri_fullaccess", qty=1):
    return {"event_id": eid, "event_type": "transaction.completed", "data": {"id": txn, "status": "completed",
            "custom_data": {"lr_account": "someone-else"}, "items": [{"price": {"id": price}, "quantity": qty}]}}


def adjusted(txn, action="refund", kind="full", status="approved", eid="evt_2", et="adjustment.updated"):
    return {"event_id": eid, "event_type": et, "data": {"transaction_id": txn, "action": action, "type": kind, "status": status}}


def access(h, sub="user-a"):
    it = h.TABLE.get_item(Key={"pk": "USER#" + sub, "sk": "ENT#full_access"}).get("Item")
    return it and it["level"]


def test_checkout_is_made_on_the_server_with_the_one_price_for_this_account(pay):
    assert checkout(pay) == (200, {"transaction_id": "txn_01", "client_token": "test_ctok", "environment": "sandbox"})
    [s] = pay.sent
    assert s["url"] == "https://sandbox-api.paddle.com/transactions" and s["auth"] == "Bearer pdl_sdbx_apikey_test"
    assert s["body"] == {"items": [{"price_id": "pri_fullaccess", "quantity": 1}], "custom_data": {"lr_account": "user-a"}}
    assert pay.txn_item("txn_01")["account"] == "user-a"


def test_the_purchase_belongs_to_the_google_account_not_to_the_sign_in_record(pay):
    def start(claims):
        r = pay.handler({"routeKey": "POST /v1/checkout", "requestContext": {"authorizer": {"jwt": {"claims": claims}}}}, None)
        return r["statusCode"]
    assert start({"sub": "first-id", "username": "google_1234567890"}) == 200
    hook(pay, paid("txn_01"))
    assert access(pay, "g.1234567890") == "full" and access(pay, "first-id") is None
    # the sign-in system was rebuilt: Cognito's id is new, the Google account is the same, so it is already bought
    assert start({"sub": "second-id", "username": "Google_1234567890"}) == 409


def test_a_test_card_purchase_counts_for_nothing_once_live(pay):
    checkout(pay); hook(pay, paid("txn_01"))
    rec = pay.TABLE.get_item(Key={"pk": "USER#user-a", "sk": "ENT#full_access"})["Item"]
    assert rec["env"] == "sandbox" and pay.full_access(rec)
    pay.TEST_PURCHASES = False                    # the stack is deployed with paymentsLive: on
    assert not pay.full_access(rec)
    assert pay.full_access({**rec, "env": "production"})
    assert checkout(pay)[0] == 200                # so the learner can really buy


def test_paid_webhook_grants_the_account_the_transaction_was_made_for_not_custom_data(pay):
    checkout(pay)
    assert access(pay) is None                    # starting a checkout (or reaching a success page) grants nothing
    assert hook(pay, paid("txn_01")) == (200, {"result": "granted"})
    assert access(pay) == "full" and access(pay, "someone-else") is None


def test_unsigned_wrongly_signed_stale_or_other_secret_webhooks_do_nothing(pay):
    checkout(pay)
    ev = paid("txn_01")
    assert hook(pay, ev, secret="not-the-secret")[0] == 401
    assert hook(pay, ev, ts=int(time.time()) - 3600)[0] == 401
    assert hook(pay, ev, sig="00" * 32)[0] == 401
    r = pay.handler({"routeKey": "POST /v1/pay/webhook", "headers": {}, "body": json.dumps(ev)}, None)
    assert r["statusCode"] == 401
    assert access(pay) is None


def test_rotating_secret_any_h1_may_match(pay):
    ts, raw = str(int(time.time())), json.dumps(paid("txn_x"))
    good = hmac.new(SECRET["webhook_secret"].encode(), (ts + ":" + raw).encode(), hashlib.sha256).hexdigest()
    assert pay.signature_ok(f"ts={ts};h1={'ab' * 32};h1={good}", raw.encode(), SECRET["webhook_secret"])
    assert not pay.signature_ok(f"ts={ts};ts={ts};h1={good}", raw.encode(), SECRET["webhook_secret"])


def test_a_transaction_not_made_by_this_api_or_with_another_price_grants_nothing(pay):
    assert hook(pay, paid("txn_made_in_the_browser"))[1]["result"] == "unknown_transaction"
    checkout(pay)
    assert hook(pay, paid("txn_01", eid="e1", price="pri_free_test"))[1]["result"] == "wrong_items"
    assert hook(pay, paid("txn_01", eid="e2", qty=2))[1]["result"] == "wrong_items"
    assert access(pay) is None


def test_each_event_is_applied_once(pay):
    checkout(pay)
    assert hook(pay, paid("txn_01"))[1]["result"] == "granted"
    assert hook(pay, adjusted("txn_01"))[1]["result"] == "revoked"
    assert hook(pay, paid("txn_01"))[1]["result"] == "duplicate"      # the old payment event replayed
    assert access(pay) is None


def test_full_refund_and_chargeback_remove_access_partial_refund_does_not(pay):
    checkout(pay); checkout(pay, "user-b")
    hook(pay, paid("txn_01", eid="p1")); hook(pay, paid("txn_02", eid="p2"))
    assert hook(pay, adjusted("txn_01", kind="partial", eid="a1"))[1]["result"] == "ignored"
    assert hook(pay, adjusted("txn_01", status="pending_approval", eid="a2"))[1]["result"] == "ignored"
    assert access(pay) == "full"
    assert hook(pay, adjusted("txn_01", eid="a3"))[1]["result"] == "revoked"
    assert access(pay) is None and access(pay, "user-b") == "full"
    assert hook(pay, adjusted("txn_02", action="chargeback", kind=None, eid="c1", et="adjustment.created"))[1]["result"] == "revoked"
    assert access(pay, "user-b") is None
    assert hook(pay, adjusted("txn_02", action="chargeback_reverse", kind=None, eid="c2", et="adjustment.created"))[1]["result"] == "granted"
    assert access(pay, "user-b") == "full"


def test_refund_before_payment_event_leaves_no_access(pay):
    checkout(pay)
    hook(pay, adjusted("txn_01", eid="a1"))
    assert hook(pay, paid("txn_01", eid="p1"))[1]["result"] == "already_reversed"
    assert access(pay) is None


def test_refund_of_an_old_transaction_does_not_remove_access_bought_by_a_newer_one(pay):
    checkout(pay); hook(pay, paid("txn_01", eid="p1"))
    pay.TABLE.delete_item(Key={"pk": "USER#user-a", "sk": "ENT#full_access"})
    checkout(pay); hook(pay, paid("txn_02", eid="p2"))
    hook(pay, adjusted("txn_01", eid="a1"))
    assert access(pay) == "full"


def test_checkout_refused_when_already_full_and_limited_per_hour(pay):
    checkout(pay); hook(pay, paid("txn_01"))
    assert checkout(pay)[0] == 409
    for _ in range(pay.CHECKOUTS_PER_HOUR):
        assert checkout(pay, "user-c")[0] == 200
    assert checkout(pay, "user-c")[0] == 429


def test_live_payments_refused_unless_switched_on(pay):
    boto3.client("secretsmanager").put_secret_value(SecretId="learnersroom/paddle", SecretString=json.dumps({**SECRET, "environment": "production"}))
    pay._CFG.clear()
    with pytest.raises(RuntimeError):
        checkout(pay)
    assert pay.sent == []


def test_events_expire_and_logs_hold_no_personal_data(pay, capsys):
    checkout(pay); hook(pay, paid("txn_01"))
    evt = pay.TABLE.query(KeyConditionExpression=Key("pk").eq("EVT#evt_1"))["Items"][0]
    assert evt["exp"] > time.time() + 80 * 86400
    out = capsys.readouterr().out
    assert "user-a" not in out and "pdl_" not in out and "test_ctok" not in out
