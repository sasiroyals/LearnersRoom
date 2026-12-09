"""Learners Room account API (behind API Gateway with a Cognito JWT authorizer).

GET  /v1/me        -> who is signed in and their access level ("free" or "full")
GET  /v1/progress  -> saved progress items newer than ?since=<ms>
PUT  /v1/progress  -> {"set": {key: value}} saves items; each gets the server time

Table layout (one table, partition key pk, sort key sk):
  pk=USER#<sub>  sk=PROG#<progress key>  v=<string value>  t=<server ms>
  pk=USER#<sub>  sk=ENT#full_access   level="full", since=<ms>, source=<payment id>   (written only by the payment webhook)
"""
import base64
import json
import os
import re
import time

import boto3
from boto3.dynamodb.conditions import Key

TABLE = boto3.resource("dynamodb").Table(os.environ["TABLE"])

# The same keys the site syncs (LR_KEYS.sync in src/js/00b-learner.js; tests/test_learner_keys.py keeps the
# two lists equal). Anything else is refused: Tony's conversations and the browser's own keys never come here.
SYNC_PREFIXES = ("cs.trophy", "cs.last", "cs.solved", "cs.draft", "lr.course", "lr.sd", "lr.op", "lr.algo", "lr.drill", "lr.daily",
                 "lr.plan", "lr.notes", "lr.dsa", "lr.i150", "lr.build", "lr.coach", "lr.iq", "lr.last",
                 "lr.sql", "lr.nosql", "lr.ml", "lr.llm", "lr.aisd")
SYNC = re.compile(r"^(" + "|".join(re.escape(p) for p in SYNC_PREFIXES) + r")(\.|$)")
MAX_VALUE_BYTES = 380_000      # a DynamoDB item may be 400 KB; leave room for the key and attributes
MAX_ITEMS = 400                # per request
MAX_KEY_LEN = 500


def reply(status, body):
    return {"statusCode": status, "headers": {"content-type": "application/json", "cache-control": "no-store"}, "body": json.dumps(body)}


def claims(event):
    return event["requestContext"]["authorizer"]["jwt"]["claims"]


def access_level(pk):
    item = TABLE.get_item(Key={"pk": pk, "sk": "ENT#full_access"}, ConsistentRead=True).get("Item")
    if item and item.get("level") == "full":
        return {"access": "full", "since": int(item.get("since", 0))}
    return {"access": "free"}


def get_progress(pk, since):
    items, start = {}, None
    while True:
        args = {"KeyConditionExpression": Key("pk").eq(pk) & Key("sk").begins_with("PROG#")}
        if start:
            args["ExclusiveStartKey"] = start
        page = TABLE.query(**args)
        for it in page["Items"]:
            t = int(it["t"])
            if t > since:
                items[it["sk"][5:]] = {"v": it["v"], "t": t}
        start = page.get("LastEvaluatedKey")
        if not start:
            return items


def put_progress(pk, body):
    values = body.get("set") if isinstance(body, dict) else None
    if not isinstance(values, dict):
        return reply(400, {"error": 'expected {"set": {key: value}}'})
    if len(values) > MAX_ITEMS:
        return reply(413, {"error": f"at most {MAX_ITEMS} items per save"})
    for k, v in values.items():
        if not isinstance(k, str) or len(k) > MAX_KEY_LEN or not SYNC.match(k) or not isinstance(v, str):
            return reply(400, {"error": "not a progress item: " + str(k)[:80]})
    now = int(time.time() * 1000)
    skipped, saved = [], 0
    with TABLE.batch_writer() as batch:          # retries unprocessed items itself
        for k, v in values.items():
            if len(v.encode("utf-8")) > MAX_VALUE_BYTES:
                skipped.append(k)
                continue
            batch.put_item(Item={"pk": pk, "sk": "PROG#" + k, "v": v, "t": now})
            saved += 1
    return reply(200, {"saved": saved, "skipped": skipped, "t": now})


def handler(event, _context):
    c = claims(event)
    sub = c.get("sub")
    if not sub:
        return reply(401, {"error": "not signed in"})
    pk = "USER#" + sub
    route = event.get("routeKey")
    if route == "GET /v1/me":
        return reply(200, {"sub": sub, **access_level(pk)})
    if route == "GET /v1/progress":
        try:
            since = int((event.get("queryStringParameters") or {}).get("since") or 0)
        except ValueError:
            return reply(400, {"error": "since must be a number"})
        return reply(200, {"items": get_progress(pk, since)})
    if route == "PUT /v1/progress":
        raw = event.get("body") or ""
        if event.get("isBase64Encoded"):
            raw = base64.b64decode(raw).decode("utf-8")
        try:
            body = json.loads(raw)
        except ValueError:
            return reply(400, {"error": "body is not JSON"})
        return put_progress(pk, body)
    return reply(404, {"error": "no such route"})
