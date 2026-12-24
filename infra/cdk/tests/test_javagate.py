"""Java runs are counted per learner before the runner is called (infra/cdk/lambda/javagate)."""
import io
import json
import sys
from pathlib import Path

import boto3
import pytest
from moto import mock_aws

FN = Path(__file__).resolve().parent.parent / "lambda" / "javagate"


@pytest.fixture()
def gate(monkeypatch):
    for k, v in {"AWS_DEFAULT_REGION": "us-east-1", "AWS_ACCESS_KEY_ID": "t", "AWS_SECRET_ACCESS_KEY": "t", "TABLE": "learners",
                 "RUNNER": "java", "JAVA_PER_DAY": "3", "JAVA_PER_MINUTE": "2"}.items():
        monkeypatch.setenv(k, v)
    with mock_aws():
        boto3.client("dynamodb").create_table(
            TableName="learners", BillingMode="PAY_PER_REQUEST",
            KeySchema=[{"AttributeName": "pk", "KeyType": "HASH"}, {"AttributeName": "sk", "KeyType": "RANGE"}],
            AttributeDefinitions=[{"AttributeName": "pk", "AttributeType": "S"}, {"AttributeName": "sk", "AttributeType": "S"}])
        sys.path.insert(0, str(FN))
        sys.modules.pop("handler", None)
        import handler
        handler.calls, handler.mode = [], "ok"
        clock = {"t": 86400 * 20000}
        handler.clock = clock
        monkeypatch.setattr(handler.time, "time", lambda: clock["t"])

        def invoke(**kw):
            handler.calls.append(json.loads(kw["Payload"]))
            if handler.mode == "busy":
                raise handler.LAMBDA.exceptions.TooManyRequestsException({"Error": {"Code": "TooManyRequestsException"}}, "Invoke")
            out = {"statusCode": 200, "headers": {}, "body": json.dumps({"results": []})}
            return {"Payload": io.BytesIO(json.dumps(out).encode()), **({"FunctionError": "Unhandled"} if handler.mode == "crash" else {})}
        monkeypatch.setattr(handler.LAMBDA, "invoke", invoke)
        yield handler
        sys.path.remove(str(FN))


def run(h, who="google_1"):
    r = h.handler({"routeKey": "POST /v1/java/judge", "rawPath": "/v1/java/judge", "body": "{}",
                   "requestContext": {"authorizer": {"jwt": {"claims": {"sub": "s", "username": who} if who else {}}}}}, None)
    return r["statusCode"], json.loads(r["body"])


def test_the_request_reaches_the_runner_and_its_answer_comes_back(gate):
    assert run(gate) == (200, {"results": []})
    assert gate.calls[0]["rawPath"] == "/v1/java/judge" and gate.calls[0]["body"] == "{}"


def test_a_minutes_and_a_days_runs_each_learner_on_their_own(gate):
    assert [run(gate)[0] for _ in range(3)] == [200, 200, 429]
    assert run(gate)[1]["limit"] == "minute"
    assert run(gate, "google_2")[0] == 200
    gate.clock["t"] += 60
    assert run(gate)[0] == 200                       # the refused runs were not counted against the day
    s, r = run(gate)
    assert s == 429 and r["limit"] == "day" and r["cap"] == 3 and r["retry_after"] == 86400 - 60
    gate.clock["t"] += 86400
    assert run(gate)[0] == 200
    assert len(gate.calls) == 5


def test_a_busy_runner_gives_the_run_back(gate):
    gate.mode = "busy"
    for _ in range(4):
        assert run(gate) == (503, {"error": "busy"})
        gate.clock["t"] += 60
    gate.mode = "ok"
    assert run(gate)[0] == 200


def test_a_crashed_runner_and_a_stranger(gate):
    gate.mode = "crash"
    assert run(gate)[0] == 502
    assert run(gate, None)[0] == 401 and len(gate.calls) == 1
