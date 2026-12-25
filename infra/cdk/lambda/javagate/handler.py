"""Learners Room Java runs: counts each signed-in learner's runs, then passes the request to the Java runner.

POST /v1/java/judge, POST /v1/java/trace   (Bearer token, JWT authorizer)
  -> the runner's own answer (infra/java-runner)
  -> 429 {"error", "limit": "day" | "minute", "retry_after"} when this learner has used their runs
  -> 503 {"error": "busy"} when every copy of the runner is in use; that run is given back

Java runs cost money and the runner has only a few copies, so without this one account could use them all day. The
runner executes learners' code, so it has no network and no access to the table: the counting happens here, in a
function that never runs that code. Counters are items of the learner's own partition (sk RATE#JM<minute>,
RATE#JD<day>) that DynamoDB deletes itself (TTL on exp).
"""
import json
import os
import re
import time

import boto3
from botocore.config import Config

TABLE = boto3.resource("dynamodb").Table(os.environ["TABLE"])
RUNNER = os.environ["RUNNER"]
PER_DAY = int(os.environ.get("JAVA_PER_DAY", "150"))
PER_MINUTE = int(os.environ.get("JAVA_PER_MINUTE", "10"))
# one attempt only: a repeated call would run (and bill) the learner's program twice
LAMBDA = boto3.client("lambda", config=Config(read_timeout=29, connect_timeout=3, retries={"total_max_attempts": 1}))


def reply(status, body):
    return {"statusCode": status, "headers": {"content-type": "application/json", "cache-control": "no-store"}, "body": json.dumps(body)}


def account_key(c):
    """The learner's own key in the table: their Google account number, "g.<number>", from the token's user name
    ("google_<number>", which Cognito makes and the learner cannot change). Cognito's own id (sub) changes when the
    sign-in system is rebuilt or an account is deleted and made again; the Google number does not, so a purchase still
    belongs to its learner. The same function is in lambda/api, premium, pay and javagate (tests/test_account_key.py)."""
    m = re.match(r"google_(\d+)$", c.get("username") or c.get("cognito:username") or "", re.I)
    return "g." + m.group(1) if m else c.get("sub")


def take(pk, sk, cap, exp):
    """counts one run; False when the learner has had them all"""
    try:
        TABLE.update_item(Key={"pk": pk, "sk": sk}, UpdateExpression="ADD c :one SET #x = :exp",
                          ConditionExpression="attribute_not_exists(c) OR c < :cap", ExpressionAttributeNames={"#x": "exp"},
                          ExpressionAttributeValues={":one": 1, ":cap": cap, ":exp": exp})
        return True
    except TABLE.meta.client.exceptions.ConditionalCheckFailedException:
        return False


def give_back(pk, sk):
    TABLE.update_item(Key={"pk": pk, "sk": sk}, UpdateExpression="ADD c :m", ExpressionAttributeValues={":m": -1})


def refused(limit, cap, wait):
    r = reply(429, {"error": f"at most {cap} Java runs a {limit}", "limit": limit, "cap": cap, "retry_after": wait})
    r["headers"]["retry-after"] = str(wait)
    return r


def _handle(event, _context):
    c = ((event.get("requestContext") or {}).get("authorizer") or {}).get("jwt", {}).get("claims") or {}
    account = account_key(c)
    if not account:
        return reply(401, {"error": "not signed in"})
    pk, now = "USER#" + account, int(time.time())
    minute, day = f"RATE#JM{now // 60}", f"RATE#JD{now // 86400}"
    if not take(pk, minute, PER_MINUTE, now + 120):
        return refused("minute", PER_MINUTE, 60 - now % 60)
    if not take(pk, day, PER_DAY, now + 172800):
        return refused("day", PER_DAY, 86400 - now % 86400)
    try:
        r = LAMBDA.invoke(FunctionName=RUNNER, InvocationType="RequestResponse", Payload=json.dumps(event).encode())
    except LAMBDA.exceptions.TooManyRequestsException:
        give_back(pk, day)
        return reply(503, {"error": "busy"})
    if r.get("FunctionError"):
        return reply(502, {"error": "the Java runner stopped before it answered"})
    return json.loads(r["Payload"].read())


FN = "javagate"

def handler(event, context):
    """Phase 5 (observability): one structured line per request, with API Gateway's request id as the correlation
    id the learner's browser also sees (apigw-requestid header). Route, status and time only: no tokens, no learner
    data. An unexpected error is logged with its type and raised again, so Lambda's Errors metric (and its alarm) see it."""
    t0 = time.time()
    rid = ((event or {}).get("requestContext") or {}).get("requestId", "")
    route = (event or {}).get("routeKey", "")
    try:
        r = _handle(event, context)
    except Exception as e:
        print(json.dumps({"req": rid, "fn": FN, "route": route, "status": 500, "ms": int((time.time() - t0) * 1000), "error": type(e).__name__}, sort_keys=True))
        raise
    print(json.dumps({"req": rid, "fn": FN, "route": route, "status": (r or {}).get("statusCode"), "ms": int((time.time() - t0) * 1000)}, sort_keys=True))
    return r
