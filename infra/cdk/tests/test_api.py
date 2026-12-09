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
