"""Learners Room purchases (Full Access, one-time) through Paddle Billing, merchant of record.

POST /v1/checkout       (Bearer token, JWT authorizer) -> {"transaction_id", "client_token", "environment"}
    Creates the Paddle transaction here, on the server, with the one Full Access price (PRICE_ID in the secret) and
    remembers which account it is for (pk=TXN#<id>). The page opens Paddle's checkout on that transaction; the learner
    cannot change the price or the account. 409 when the account already has Full Access.
POST /v1/pay/webhook    (no token: Paddle calls it; the Paddle-Signature header is checked instead)
    transaction.completed  -> Full Access for the account the transaction was made for (ENT#full_access)
    adjustment.created/updated, approved full refund or chargeback -> Full Access removed
    adjustment chargeback_reverse (approved)                       -> Full Access back

Access is granted ONLY here, from a signed webhook about a transaction this API created with the right price, never
because a page reached a success screen. Each event is applied once (EVT#<event_id>, kept 90 days); events may come
twice or out of order: a refund that arrives before its payment leaves the transaction refunded, and the payment
then grants nothing.

Purchase and transaction records carry the environment they were made in ("env"): a test-card purchase opens the
lessons only while the stack is in test mode (TEST_PURCHASES), never once live payments are on.

Test mode only: the secret's "environment" must be "sandbox" unless the stack was deployed with live payments allowed
(ALLOW_LIVE=yes, which needs the owner's explicit go).

Secret (Secrets Manager, SECRET): {"api_key", "webhook_secret", "client_token", "price_id", "environment"}.
Logs hold ids and event types only: no names, emails, card details or tokens.
"""
import base64
import hashlib
import hmac
import json
import os
import re
import time
import urllib.error
import urllib.request

import boto3

TABLE = boto3.resource("dynamodb").Table(os.environ["TABLE"])
SECRET = os.environ.get("SECRET", "learnersroom/paddle")
ALLOW_LIVE = os.environ.get("ALLOW_LIVE") == "yes"
TOLERANCE = int(os.environ.get("SIGNATURE_TOLERANCE", "30"))     # seconds between Paddle's ts and now
CHECKOUTS_PER_HOUR = int(os.environ.get("CHECKOUTS_PER_HOUR", "10"))
API = {"sandbox": "https://sandbox-api.paddle.com", "production": "https://api.paddle.com"}
EVENT_DAYS = 90
TEST_PURCHASES = os.environ.get("TEST_PURCHASES") == "yes"     # set only while payments are in test mode
_CFG = {}


def reply(status, body):
    return {"statusCode": status, "headers": {"content-type": "application/json", "cache-control": "no-store"}, "body": json.dumps(body)}


def log(**kv):
    print(json.dumps({"pay": kv}, sort_keys=True))


def cfg():
    if _CFG.get("until", 0) < time.time():        # read again every 5 minutes, so new keys work without a deploy
        c = json.loads(boto3.client("secretsmanager").get_secret_value(SecretId=SECRET)["SecretString"])
        env = c.get("environment")
        if env not in API or (env == "production" and not ALLOW_LIVE):
            raise RuntimeError("payments: environment must be sandbox (live payments are not switched on)")
        _CFG.clear()
        _CFG.update(c, until=time.time() + 300)
    return _CFG


# ---------- the signature Paddle puts on every webhook: Paddle-Signature: ts=<unix>;h1=<hex>[;h1=<hex> while rotating]
def signature_ok(header, raw, secret, now=None):
    parts = [p.split("=", 1) for p in (header or "").split(";") if "=" in p]
    ts = [v for k, v in parts if k == "ts"]
    h1 = [v for k, v in parts if k == "h1"]
    if len(ts) != 1 or not h1 or not ts[0].isdigit():
        return False
    if abs((now or time.time()) - int(ts[0])) > TOLERANCE:
        return False
    want = hmac.new(secret.encode(), ts[0].encode() + b":" + raw, hashlib.sha256).hexdigest()
    return any(hmac.compare_digest(want, h) for h in h1)


# ---------- the purchase record ----------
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


def grant(account, txn, env):
    TABLE.put_item(Item={"pk": "USER#" + account, "sk": "ENT#full_access", "level": "full", "since": int(time.time() * 1000), "source": txn, "env": env})


def revoke(account, txn):
    """removes Full Access only if it came from this transaction"""
    try:
        TABLE.delete_item(Key={"pk": "USER#" + account, "sk": "ENT#full_access"}, ConditionExpression="#s = :t",
                          ExpressionAttributeNames={"#s": "source"}, ExpressionAttributeValues={":t": txn})
    except TABLE.meta.client.exceptions.ConditionalCheckFailedException:
        pass


def txn_item(txn):
    return TABLE.get_item(Key={"pk": "TXN#" + txn, "sk": "TXN"}, ConsistentRead=True).get("Item")


def set_state(txn, state):
    TABLE.update_item(Key={"pk": "TXN#" + txn, "sk": "TXN"}, UpdateExpression="SET #st = :s, changed = :t",
                      ExpressionAttributeNames={"#st": "state"}, ExpressionAttributeValues={":s": state, ":t": int(time.time() * 1000)})


# ---------- POST /v1/checkout ----------
def checkout(account):
    if full_access(TABLE.get_item(Key={"pk": "USER#" + account, "sk": "ENT#full_access"}, ConsistentRead=True).get("Item")):
        return reply(409, {"error": "already_full_access"})
    hour = int(time.time()) // 3600
    try:
        TABLE.update_item(Key={"pk": "USER#" + account, "sk": f"RATE#PAY{hour}"}, UpdateExpression="ADD c :one SET #x = :exp",
                          ConditionExpression="attribute_not_exists(c) OR c < :cap", ExpressionAttributeNames={"#x": "exp"},
                          ExpressionAttributeValues={":one": 1, ":cap": CHECKOUTS_PER_HOUR, ":exp": (hour + 2) * 3600})
    except TABLE.meta.client.exceptions.ConditionalCheckFailedException:
        return reply(429, {"error": "too many checkouts started; try again later"})
    c = cfg()
    body = json.dumps({"items": [{"price_id": c["price_id"], "quantity": 1}], "custom_data": {"lr_account": account}}).encode()
    req = urllib.request.Request(API[c["environment"]] + "/transactions", data=body, method="POST",
                                 headers={"authorization": "Bearer " + c["api_key"], "content-type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=8) as r:
            txn = json.loads(r.read())["data"]["id"]
    except (urllib.error.URLError, TimeoutError, KeyError, ValueError) as e:
        log(event="checkout_failed", error=type(e).__name__)
        return reply(502, {"error": "the payment service did not answer; nothing was charged"})
    TABLE.put_item(Item={"pk": "TXN#" + txn, "sk": "TXN", "account": account, "env": c["environment"], "state": "created", "t": int(time.time() * 1000)})
    log(event="checkout", txn=txn)
    return reply(200, {"transaction_id": txn, "client_token": c["client_token"], "environment": c["environment"]})


# ---------- POST /v1/pay/webhook ----------
def apply(ev, c):
    kind, d = ev.get("event_type"), ev.get("data") or {}
    if kind == "transaction.completed":
        txn = d.get("id", "")
        rec = txn_item(txn)
        if not rec:
            log(event="unknown_transaction", txn=txn)          # not made by this API: no access (alarm: PayUnknown)
            return "unknown_transaction"
        items = d.get("items") or []
        if d.get("status") != "completed" or len(items) != 1 or (items[0].get("price") or {}).get("id") != c["price_id"] or items[0].get("quantity") != 1:
            log(event="wrong_items", txn=txn)
            return "wrong_items"
        if rec["state"] in ("refunded", "chargeback"):
            return "already_reversed"
        set_state(txn, "paid")
        grant(rec["account"], txn, rec["env"])
        return "granted"
    if kind in ("adjustment.created", "adjustment.updated"):
        txn, action = d.get("transaction_id", ""), d.get("action")
        rec = txn_item(txn)
        if not rec or d.get("status") != "approved":
            return "ignored"
        if (action == "refund" and d.get("type") == "full") or action == "chargeback":
            state = "refunded" if action == "refund" else "chargeback"
            if rec["state"] in ("refunded", "chargeback"):
                return "already_reversed"
            set_state(txn, state)
            revoke(rec["account"], txn)
            return "revoked"
        if action == "chargeback_reverse" and rec["state"] == "chargeback":
            set_state(txn, "paid")
            grant(rec["account"], txn, rec["env"])
            return "granted"
        return "ignored"                                     # partial refunds, credits, warnings: access stays
    return "ignored"


def webhook(event):
    raw = event.get("body") or ""
    raw = base64.b64decode(raw) if event.get("isBase64Encoded") else raw.encode()
    headers = {k.lower(): v for k, v in (event.get("headers") or {}).items()}
    c = cfg()
    if not signature_ok(headers.get("paddle-signature"), raw, c["webhook_secret"]):
        log(event="bad_signature")
        return reply(401, {"error": "bad signature"})
    try:
        ev = json.loads(raw)
        eid = ev["event_id"]
    except (ValueError, KeyError, TypeError):
        return reply(400, {"error": "not an event"})
    if TABLE.get_item(Key={"pk": "EVT#" + eid, "sk": "EVT"}, ConsistentRead=True).get("Item"):
        return reply(200, {"result": "duplicate"})
    result = apply(ev, c)
    TABLE.put_item(Item={"pk": "EVT#" + eid, "sk": "EVT", "type": ev.get("event_type", ""), "result": result,
                         "exp": int(time.time()) + EVENT_DAYS * 86400})
    log(event=ev.get("event_type"), id=eid, result=result)
    return reply(200, {"result": result})


def _handle(event, _context):
    route = event.get("routeKey")
    if route == "POST /v1/pay/webhook":
        return webhook(event)
    if route == "POST /v1/checkout":
        account = account_key(event["requestContext"]["authorizer"]["jwt"]["claims"])
        if not account:
            return reply(401, {"error": "not signed in"})
        return checkout(account)
    return reply(404, {"error": "no such route"})


FN = "pay"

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
