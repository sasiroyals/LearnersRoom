"""Learners Room account API (behind API Gateway with a Cognito JWT authorizer).

GET  /v1/me        -> who is signed in and their access level ("free" or "full")
GET  /v1/progress  -> saved progress items newer than ?since=<ms>
PUT  /v1/progress  -> {"set": {key: value}} saves items; each gets the server time
GET  /v1/export    -> everything the account holds, as one JSON file (the learner's copy of their data)
DELETE /v1/me      -> {"confirm": "delete"}: deletes the account's progress and its sign-in (the Cognito user). The
                      purchase record (ENT#full_access) is kept, marked with the deletion time: it holds no learner
                      data beyond the payment id, and the owner's records of sales must outlive the account

Table layout (one table, partition key pk, sort key sk):
  pk=USER#<account key>  sk=PROG#<progress key>  v=<string value>  t=<server ms>
  pk=USER#<account key>  sk=ENT#full_access   level="full", since=<ms>, source=<payment id>, env="sandbox"|"production"
                                              (written only by the payment webhook)
The account key is the learner's Google account number (account_key below), so it outlives the Cognito user.
"""
import base64
import json
import os
import re
import time

import boto3
from boto3.dynamodb.conditions import Key

TABLE = boto3.resource("dynamodb").Table(os.environ["TABLE"])
USER_POOL_ID = os.environ.get("USER_POOL_ID", "")
TEST_PURCHASES = os.environ.get("TEST_PURCHASES") == "yes"     # set only while payments are in test mode

# The same keys the site syncs (LR_KEYS.sync in src/js/00b-learner.js; tests/test_learner_keys.py keeps the
# two lists equal). Anything else is refused: Tony's conversations and the browser's own keys never come here.
SYNC_PREFIXES = ("cs.trophy", "cs.last", "cs.solved", "cs.draft", "lr.course", "lr.sd", "lr.op", "lr.algo", "lr.drill", "lr.daily",
                 "lr.plan", "lr.notes", "lr.dsa", "lr.i150", "lr.build", "lr.coach", "lr.iq", "lr.last",
                 "lr.sql", "lr.nosql", "lr.ml", "lr.llm", "lr.aisd")
SYNC = re.compile(r"^(" + "|".join(re.escape(p) for p in SYNC_PREFIXES) + r")(\.|$)")
MAX_VALUE_BYTES = 380_000      # a DynamoDB item may be 400 KB; leave room for the key and attributes
MAX_ITEMS = 400                # per request
MAX_KEY_LEN = 500
# Per-learner limits (LR-SEC-005), so one account cannot use up the shared API or grow the table without bound.
# The site's own pace is far below them: it saves at most every 2 seconds and reads on load and on return to the tab.
PER_MINUTE = int(os.environ.get("PER_MINUTE", "120"))              # requests a minute, every route
ITEMS_PER_MINUTE = int(os.environ.get("ITEMS_PER_MINUTE", "2000"))  # progress items written a minute
ITEMS_PER_DAY = int(os.environ.get("ITEMS_PER_DAY", "20000"))       # progress items written a day


def reply(status, body):
    return {"statusCode": status, "headers": {"content-type": "application/json", "cache-control": "no-store"}, "body": json.dumps(body)}


def over_limit(pk, items):
    """Counts this request (and the items it writes) for the learner; a reply 429 when a limit is reached, else None.
    Counters are items of the learner's own partition (sk RATE#M<minute>, RATE#D<day>) that DynamoDB deletes itself
    (TTL on exp) once they are past."""
    now = int(time.time())
    for sk, ttl, per, cap in ((f"RATE#M{now // 60}", 120, PER_MINUTE, ITEMS_PER_MINUTE), (f"RATE#D{now // 86400}", 172800, None, ITEMS_PER_DAY)):
        cond, names, vals = [], {"#w": "w", "#x": "exp"}, {":one": 1, ":n": items, ":exp": now + ttl}
        if per is not None:
            cond.append("(attribute_not_exists(c) OR c < :per)")
            vals[":per"] = per
        if items:
            cond.append("(attribute_not_exists(#w) OR #w <= :room)")
            vals[":room"] = cap - items
        if not cond:          # a read does not count towards the day's writes
            continue
        try:
            TABLE.update_item(
                Key={"pk": pk, "sk": sk},
                UpdateExpression="ADD c :one, #w :n SET #x = :exp",
                ConditionExpression=" AND ".join(cond),
                ExpressionAttributeNames=names, ExpressionAttributeValues=vals)
        except TABLE.meta.client.exceptions.ConditionalCheckFailedException:
            wait = 60 - now % 60 if sk.startswith("RATE#M") else 86400 - now % 86400
            r = reply(429, {"error": "too many requests for this account; try again later", "retry_after": wait})
            r["headers"]["retry-after"] = str(wait)
            return r
    if items > ITEMS_PER_MINUTE:
        return reply(429, {"error": "too many items at once"})
    return None


def claims(event):
    return event["requestContext"]["authorizer"]["jwt"]["claims"]


def account_key(c):
    """The learner's own key in the table: their Google account number, "g.<number>", from the token's user name
    ("google_<number>", which Cognito makes and the learner cannot change). Cognito's own id (sub) changes when the
    sign-in system is rebuilt or an account is deleted and made again; the Google number does not, so a purchase still
    belongs to its learner. The same function is in lambda/api, premium, pay and javagate (tests/test_account_key.py)."""
    m = re.match(r"google_(\d+)$", c.get("username") or c.get("cognito:username") or "", re.I)
    return "g." + m.group(1) if m else c.get("sub")


def full_access(item):
    """A purchase record that opens the lessons. One made with Paddle's test cards (env "sandbox") counts only while the
    stack is in test mode (TEST_PURCHASES), so it can never become real access once live payments are on."""
    return bool(item) and item.get("level") == "full" and (item.get("env") != "sandbox" or TEST_PURCHASES)


def access_level(pk):
    item = TABLE.get_item(Key={"pk": pk, "sk": "ENT#full_access"}, ConsistentRead=True).get("Item")
    if full_access(item):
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


def account_items(pk):
    out, start = [], None
    while True:
        args = {"KeyConditionExpression": Key("pk").eq(pk), "ConsistentRead": True}
        if start:
            args["ExclusiveStartKey"] = start
        page = TABLE.query(**args)
        out += page["Items"]
        start = page.get("LastEvaluatedKey")
        if not start:
            return out


def export(pk, c):
    items = account_items(pk)
    ent = next((it for it in items if it["sk"] == "ENT#full_access"), None)
    progress = {it["sk"][5:]: {"v": it["v"], "t": int(it["t"])} for it in items if it["sk"].startswith("PROG#")}
    r = reply(200, {
        "format": "learners-room-export/1",
        "exported_at": int(time.time() * 1000),
        "account": {"sub": c.get("sub"), **({"email": c["email"]} if c.get("email") else {})},
        "purchase": {k: (int(v) if k == "since" else v) for k, v in ent.items() if k in ("level", "since", "source", "env")} if ent else None,
        "progress": progress,
    })
    r["headers"]["content-disposition"] = 'attachment; filename="learners-room-data.json"'
    return r


def delete_account(pk, c, body):
    if not isinstance(body, dict) or body.get("confirm") != "delete":
        return reply(400, {"error": 'send {"confirm": "delete"} to delete this account'})
    items = account_items(pk)
    gone = 0
    with TABLE.batch_writer() as batch:
        for it in items:
            if it["sk"] == "ENT#full_access":
                continue
            batch.delete_item(Key={"pk": pk, "sk": it["sk"]})
            gone += 1 if it["sk"].startswith("PROG#") else 0
    kept = any(it["sk"] == "ENT#full_access" for it in items)
    if kept:
        TABLE.update_item(Key={"pk": pk, "sk": "ENT#full_access"}, UpdateExpression="SET account_deleted_at = :t",
                          ExpressionAttributeValues={":t": int(time.time() * 1000)})
    user = c.get("cognito:username") or c.get("username")
    if USER_POOL_ID and user:
        boto3.client("cognito-idp").admin_delete_user(UserPoolId=USER_POOL_ID, Username=user)
    return reply(200, {"deleted_progress_items": gone, "sign_in_removed": bool(USER_POOL_ID and user), "purchase_record_kept": kept})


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


def _handle(event, _context):
    c = claims(event)
    sub = c.get("sub")
    if not sub:
        return reply(401, {"error": "not signed in"})
    pk = "USER#" + account_key(c)
    route = event.get("routeKey")
    body = None
    if route in ("PUT /v1/progress", "DELETE /v1/me"):
        raw = event.get("body") or ""
        if event.get("isBase64Encoded"):
            raw = base64.b64decode(raw).decode("utf-8")
        try:
            body = json.loads(raw)
        except ValueError:
            return reply(400, {"error": "body is not JSON"})
    values = body.get("set") if isinstance(body, dict) and route == "PUT /v1/progress" else None
    limited = over_limit(pk, len(values) if isinstance(values, dict) and len(values) <= MAX_ITEMS else 0)
    if limited:
        return limited
    if route == "GET /v1/me":
        return reply(200, {"sub": sub, **access_level(pk)})
    if route == "GET /v1/progress":
        try:
            since = int((event.get("queryStringParameters") or {}).get("since") or 0)
        except ValueError:
            return reply(400, {"error": "since must be a number"})
        return reply(200, {"items": get_progress(pk, since)})
    if route == "PUT /v1/progress":
        return put_progress(pk, body)
    if route == "GET /v1/export":
        return export(pk, c)
    if route == "DELETE /v1/me":
        return delete_account(pk, c, body)
    return reply(404, {"error": "no such route"})


FN = "api"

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
