"""The account API against an in-memory DynamoDB (moto). Run: pytest infra/cdk/tests"""
import json
import os
import sys
from pathlib import Path

import boto3
import pytest
from moto import mock_aws

API = Path(__file__).resolve().parent.parent / "lambda" / "api"


@pytest.fixture()
def api(monkeypatch):
    monkeypatch.setenv("AWS_DEFAULT_REGION", "us-east-1")
    monkeypatch.setenv("AWS_ACCESS_KEY_ID", "testing")
    monkeypatch.setenv("AWS_SECRET_ACCESS_KEY", "testing")
    monkeypatch.setenv("TABLE", "learners")
    with mock_aws():
        boto3.client("dynamodb").create_table(
            TableName="learners", BillingMode="PAY_PER_REQUEST",
            KeySchema=[{"AttributeName": "pk", "KeyType": "HASH"}, {"AttributeName": "sk", "KeyType": "RANGE"}],
            AttributeDefinitions=[{"AttributeName": "pk", "AttributeType": "S"}, {"AttributeName": "sk", "AttributeType": "S"}])
        sys.path.insert(0, str(API))
        sys.modules.pop("handler", None)
        import handler
        yield handler
        sys.path.remove(str(API))


def call(h, route, sub="user-a", body=None, since=None):
    ev = {"routeKey": route, "requestContext": {"authorizer": {"jwt": {"claims": {"sub": sub}}}}}
    if body is not None:
        ev["body"] = json.dumps(body)
    if since is not None:
        ev["queryStringParameters"] = {"since": str(since)}
    r = h.handler(ev, None)
    return r["statusCode"], json.loads(r["body"])


def test_new_learner_is_free_with_no_progress(api):
    assert call(api, "GET /v1/me") == (200, {"sub": "user-a", "access": "free"})
    assert call(api, "GET /v1/progress") == (200, {"items": {}})


def test_saved_progress_comes_back_and_only_newer_items_after_since(api):
    s, r = call(api, "PUT /v1/progress", body={"set": {"lr.course": '{"py":[1,2]}', "cs.solved.two-sum": "1"}})
    assert s == 200 and r["saved"] == 2 and r["skipped"] == []
    s, got = call(api, "GET /v1/progress")
    assert {k: v["v"] for k, v in got["items"].items()} == {"lr.course": '{"py":[1,2]}', "cs.solved.two-sum": "1"}
    assert call(api, "GET /v1/progress", since=r["t"])[1] == {"items": {}}


def test_learners_never_see_each_others_progress(api):
    call(api, "PUT /v1/progress", sub="user-a", body={"set": {"lr.plan": "a's plan"}})
    assert call(api, "GET /v1/progress", sub="user-b")[1] == {"items": {}}


def test_the_newer_modules_sync_and_tony_conversations_never_do(api):
    # LR-DATA-001: SQL, NoSQL, ML, LLM and AI System Design progress follows the account; Tony's chats stay in the browser
    body = {"set": {"lr.sql.p.select": "1", "lr.nosql.quorum": "{}", "lr.ml.bayes": "{}", "lr.llm.bpe": "{}", "lr.aisd.opened": "[]"}}
    assert call(api, "PUT /v1/progress", body=body)[0] == 200
    assert set(call(api, "GET /v1/progress")[1]["items"]) == set(body["set"])
    assert call(api, "PUT /v1/progress", body={"set": {"lr.tony.chats": "[]"}})[0] == 400
    assert call(api, "PUT /v1/progress", body={"set": {"lr.sqlx": "1"}})[0] == 400


def test_refuses_keys_the_site_does_not_sync_and_bad_bodies(api):
    assert call(api, "PUT /v1/progress", body={"set": {"lr.cloud.auth": "token"}})[0] == 400
    assert call(api, "PUT /v1/progress", body={"set": {"lr.course": 5}})[0] == 400
    assert call(api, "PUT /v1/progress", body=["nope"])[0] == 400
    assert call(api, "PUT /v1/progress", body={"set": {f"cs.draft.{i}": "x" for i in range(401)}})[0] == 413
    assert call(api, "GET /v1/progress")[1] == {"items": {}}


def test_an_item_too_large_for_dynamodb_is_reported_not_lost_silently(api):
    s, r = call(api, "PUT /v1/progress", body={"set": {"cs.draft.big": "x" * 400_000, "cs.draft.small": "ok"}})
    assert s == 200 and r["saved"] == 1 and r["skipped"] == ["cs.draft.big"]


def test_access_level_comes_only_from_the_access_item(api):
    # the payment webhook (next phase) writes this item; nothing a learner sends can
    assert call(api, "PUT /v1/progress", body={"set": {"lr.access": "full"}})[0] == 400
    boto3.resource("dynamodb").Table("learners").put_item(Item={"pk": "USER#user-a", "sk": "ENT#full_access", "level": "full", "since": 5})
    assert call(api, "GET /v1/me")[1] == {"sub": "user-a", "access": "full", "since": 5}


def test_unknown_route(api):
    assert call(api, "DELETE /v1/progress")[0] == 404


# a fixed clock, 20 s into a minute, mid-morning UTC: the limits count per minute and per day, so a test on the real
# clock can fail when it happens to run across a minute boundary (seen in CI on 2026-12-09)
T0 = 1_800_000_020

def test_one_learner_is_limited_per_minute_without_affecting_others(api, monkeypatch):
    # LR-SEC-005: 120 requests a minute per learner (the site needs a handful)
    # the clock is held 20 s into a minute: on the real clock the loop could cross into the next minute and reset the count
    monkeypatch.setattr(api.time, "time", lambda: T0)
    for _ in range(api.PER_MINUTE):
        assert call(api, "GET /v1/me", sub="busy")[0] == 200
    s, body = call(api, "GET /v1/me", sub="busy")
    assert s == 429 and 0 < body["retry_after"] <= 60
    assert call(api, "GET /v1/me", sub="calm")[0] == 200


def test_items_written_are_capped_per_minute_and_per_day(api, monkeypatch):
    monkeypatch.setattr(api, "ITEMS_PER_MINUTE", 500)
    monkeypatch.setattr(api, "ITEMS_PER_DAY", 900)
    batch = {"set": {f"lr.notes.k{i}": "x" for i in range(300)}}
    monkeypatch.setattr(api.time, "time", lambda: T0)
    assert call(api, "PUT /v1/progress", sub="w", body=batch)[0] == 200
    assert call(api, "PUT /v1/progress", sub="w", body=batch)[0] == 429          # 600 > 500 this minute
    assert call(api, "PUT /v1/progress", sub="w", body={"set": {"lr.notes.a": "1"}})[0] == 200
    assert call(api, "PUT /v1/progress", sub="other", body=batch)[0] == 200      # others are not affected
    # a new minute: the day's cap still holds
    monkeypatch.setattr(api.time, "time", lambda: T0 + 61)
    assert call(api, "PUT /v1/progress", sub="w", body=batch)[0] == 200          # 601 today
    monkeypatch.setattr(api.time, "time", lambda: T0 + 122)
    assert call(api, "PUT /v1/progress", sub="w", body=batch)[0] == 429          # 901 > 900 today


def test_rate_counters_expire_and_are_not_progress(api):
    call(api, "GET /v1/me", sub="t")
    items = boto3.resource("dynamodb").Table("learners").scan()["Items"]
    rate = [i for i in items if i["sk"].startswith("RATE#")]
    assert rate and all("exp" in i for i in rate)
    assert call(api, "GET /v1/progress", sub="t")[1] == {"items": {}}


# ---------- the learner's own data: export and account deletion (production readiness PR-PRIV-001) ----------
def test_export_holds_the_accounts_progress_and_purchase_and_nothing_of_others(api):
    call(api, "PUT /v1/progress", body={"set": {"lr.dsa.done": "[1]", "lr.notes.x": "mine"}})
    call(api, "PUT /v1/progress", sub="user-b", body={"set": {"lr.notes.x": "theirs"}})
    api.TABLE.put_item(Item={"pk": "USER#user-a", "sk": "ENT#full_access", "level": "full", "since": 5, "source": "pay_1"})
    ev = {"routeKey": "GET /v1/export", "requestContext": {"authorizer": {"jwt": {"claims": {"sub": "user-a", "email": "a@example.test"}}}}}
    r = api.handler(ev, None)
    assert r["statusCode"] == 200 and "attachment" in r["headers"]["content-disposition"]
    j = json.loads(r["body"])
    assert j["format"] == "learners-room-export/1" and j["account"] == {"sub": "user-a", "email": "a@example.test"}
    assert {k: v["v"] for k, v in j["progress"].items()} == {"lr.dsa.done": "[1]", "lr.notes.x": "mine"}
    assert j["purchase"] == {"level": "full", "since": 5, "source": "pay_1"}
    assert not any(k.startswith("RATE") for k in j["progress"])


def test_delete_needs_the_confirmation_word(api):
    call(api, "PUT /v1/progress", body={"set": {"lr.notes.x": "mine"}})
    assert call(api, "DELETE /v1/me")[0] == 400
    assert call(api, "DELETE /v1/me", body={"confirm": True})[0] == 400
    assert call(api, "GET /v1/progress")[1]["items"]["lr.notes.x"]["v"] == "mine"


def test_delete_removes_progress_and_sign_in_keeps_the_purchase_record_and_spares_others(api, monkeypatch):
    idp = boto3.client("cognito-idp")
    pool = idp.create_user_pool(PoolName="p")["UserPool"]["Id"]
    idp.admin_create_user(UserPoolId=pool, Username="google_123")
    monkeypatch.setattr(api, "USER_POOL_ID", pool)
    call(api, "PUT /v1/progress", sub="g.123", body={"set": {"lr.notes.x": "mine", "lr.dsa.done": "[1]"}})
    call(api, "PUT /v1/progress", sub="user-b", body={"set": {"lr.notes.x": "theirs"}})
    api.TABLE.put_item(Item={"pk": "USER#g.123", "sk": "ENT#full_access", "level": "full", "since": 5, "source": "pay_1"})
    ev = {"routeKey": "DELETE /v1/me", "body": json.dumps({"confirm": "delete"}),
          "requestContext": {"authorizer": {"jwt": {"claims": {"sub": "user-a", "cognito:username": "google_123"}}}}}
    r = api.handler(ev, None)
    assert r["statusCode"] == 200
    assert json.loads(r["body"]) == {"deleted_progress_items": 2, "sign_in_removed": True, "purchase_record_kept": True}
    left = api.TABLE.query(KeyConditionExpression=boto3.dynamodb.conditions.Key("pk").eq("USER#g.123"))["Items"]
    assert [it["sk"] for it in left] == ["ENT#full_access"] and left[0]["account_deleted_at"] > 0
    assert idp.list_users(UserPoolId=pool)["Users"] == []
    assert call(api, "GET /v1/progress", sub="user-b")[1]["items"]["lr.notes.x"]["v"] == "theirs"


def test_progress_follows_the_google_account_when_cognitos_id_changes(api):
    def me(route, claims, body=None):
        r = api.handler({"routeKey": route, "requestContext": {"authorizer": {"jwt": {"claims": claims}}},
                         "body": json.dumps(body) if body else None}, None)
        return json.loads(r["body"])
    me("PUT /v1/progress", {"sub": "old", "username": "google_42"}, {"set": {"lr.plan": "x"}})
    assert me("GET /v1/progress", {"sub": "new", "username": "google_42"})["items"]["lr.plan"]["v"] == "x"
    assert me("GET /v1/progress", {"sub": "new", "username": "google_43"})["items"] == {}


def test_a_test_card_purchase_is_not_full_access_once_live(api):
    api.TABLE.put_item(Item={"pk": "USER#user-a", "sk": "ENT#full_access", "level": "full", "since": 1, "env": "sandbox"})
    assert call(api, "GET /v1/me")[1]["access"] == "free"
    api.TEST_PURCHASES = True
    assert call(api, "GET /v1/me")[1]["access"] == "full"
