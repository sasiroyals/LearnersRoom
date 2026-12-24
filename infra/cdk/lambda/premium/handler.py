"""Learners Room premium pass (LR-SEC-004): the Full Access cookie for the premium lessons in /p/*.

POST /api/v1/premium/pass   (Bearer access token; the API Gateway JWT authorizer has checked it)
  -> 200 {"expires_in": 3600} and three cookies CloudFront checks on every /p/* request
     (CloudFront-Policy, CloudFront-Signature, CloudFront-Key-Pair-Id; Path=/p/, Secure, HttpOnly, SameSite=Strict),
     when the learner's purchase record says Full Access (pk=USER#<account key>, sk=ENT#full_access, level="full")
  -> 403 {"error": "no_full_access"} and the cookies removed, otherwise (never bought, refunded, disputed)

The record is read with a consistent read on every call, so a refund takes effect at the next renewal: the page
renews the pass every 50 minutes and a pass lasts PASS_SECONDS (1 hour). The policy names only this site's /p/*.

The signing key is the private half of the key pair whose public half is the hosting stack's PremiumPublicKeyPem;
it lives in Secrets Manager (SECRET: {"private_key_pem": "...", "key_id": "K..."}) and only this function may read
it. CloudFront checks an RSA signature over SHA-1 of the policy (PKCS #1 v1.5), as its documentation for signed
cookies describes; the Lambda runtime has no crypto package, so rsa_sign() below does that with Python integers
(checked against the cryptography package in infra/cdk/tests/test_premium.py).
"""
import base64
import hashlib
import json
import os
import re
import time

import boto3

SITE = os.environ.get("SITE", "")                      # https://learners-room.com
PASS_SECONDS = int(os.environ.get("PASS_SECONDS", "3600"))
TABLE = boto3.resource("dynamodb").Table(os.environ["TABLE"])
TEST_PURCHASES = os.environ.get("TEST_PURCHASES") == "yes"     # set only while payments are in test mode
_KEY = {}


def reply(status, body, cookies=None):
    r = {"statusCode": status, "headers": {"content-type": "application/json", "cache-control": "no-store"}, "body": json.dumps(body)}
    if cookies:
        r["cookies"] = cookies
    return r


# ---------- RSA PKCS #1 v1.5 signing with SHA-1, from a PEM private key (PKCS #1 or PKCS #8) ----------
def _der(data, i):
    """(tag, value, next index) of the DER element at i"""
    tag, n = data[i], data[i + 1]
    i += 2
    if n & 0x80:
        k = n & 0x7F
        n = int.from_bytes(data[i:i + k], "big")
        i += k
    return tag, data[i:i + n], i + n


def _ints(seq):
    out, i = [], 0
    while i < len(seq):
        tag, val, i = _der(seq, i)
        if tag == 0x02:
            out.append(int.from_bytes(val, "big"))
        else:
            out.append(val)
    return out


def load_private_key(pem):
    """(n, e, d, p, q, dp, dq, qinv) from an RSA private key in PEM"""
    body = "".join(l for l in pem.strip().splitlines() if not l.startswith("-----"))
    der = base64.b64decode(body)
    tag, seq, _ = _der(der, 0)
    items = _ints(seq)
    if len(items) == 3 and isinstance(items[2], bytes):      # PKCS #8: version, algorithm, OCTET STRING(PKCS #1 key)
        _t, seq, _ = _der(items[2], 0)
        items = _ints(seq)
    _version, n, e, d, p, q, dp, dq, qinv = items[:9]
    return n, e, d, p, q, dp, dq, qinv


SHA1_PREFIX = bytes.fromhex("3021300906052b0e03021a05000414")


def rsa_sign(key, message):
    n, e, _d, p, q, dp, dq, qinv = key
    k = (n.bit_length() + 7) // 8
    t = SHA1_PREFIX + hashlib.sha1(message).digest()
    em = b"\x00\x01" + b"\xff" * (k - len(t) - 3) + b"\x00" + t
    m = int.from_bytes(em, "big")
    # Chinese remainder theorem, then a check that the signature verifies (guards against a fault giving away the key)
    s1, s2 = pow(m, dp, p), pow(m, dq, q)
    s = s2 + q * ((qinv * (s1 - s2)) % p)
    if pow(s, e, n) != m:
        raise ValueError("signature check failed")
    return s.to_bytes(k, "big")


def cf_b64(raw):
    """CloudFront's URL-safe base64: + -> -, = -> _, / -> ~"""
    return base64.b64encode(raw).decode().replace("+", "-").replace("=", "_").replace("/", "~")


def signing_key():
    if "key" not in _KEY:
        sec = json.loads(boto3.client("secretsmanager").get_secret_value(SecretId=os.environ["SECRET"])["SecretString"])
        _KEY["key"], _KEY["id"] = load_private_key(sec["private_key_pem"]), sec["key_id"]
    return _KEY["key"], _KEY["id"]


def cookie(name, value, max_age):
    return f"{name}={value}; Max-Age={max_age}; Path=/p/; Secure; HttpOnly; SameSite=Strict"


def gone():
    return [cookie(n, "", 0) for n in ("CloudFront-Policy", "CloudFront-Signature", "CloudFront-Key-Pair-Id")]


def pass_cookies(now):
    key, key_id = signing_key()
    exp = now + PASS_SECONDS
    policy = json.dumps({"Statement": [{"Resource": f"{SITE}/p/*", "Condition": {"DateLessThan": {"AWS:EpochTime": exp}}}]},
                        separators=(",", ":")).encode()
    return [cookie("CloudFront-Policy", cf_b64(policy), PASS_SECONDS),
            cookie("CloudFront-Signature", cf_b64(rsa_sign(key, policy)), PASS_SECONDS),
            cookie("CloudFront-Key-Pair-Id", key_id, PASS_SECONDS)]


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


def _handle(event, _context):
    headers = {k.lower(): v for k, v in (event.get("headers") or {}).items()}
    if headers.get("origin") not in (None, SITE):
        return reply(403, {"error": "wrong_origin"})
    claims = ((event.get("requestContext") or {}).get("authorizer") or {}).get("jwt", {}).get("claims") or {}
    sub = claims.get("sub")
    if not sub:
        return reply(401, {"error": "not_signed_in"})
    item = TABLE.get_item(Key={"pk": "USER#" + account_key(claims), "sk": "ENT#full_access"}, ConsistentRead=True).get("Item")
    if not full_access(item):
        return reply(403, {"error": "no_full_access"}, gone())
    return reply(200, {"expires_in": PASS_SECONDS}, pass_cookies(int(time.time())))


FN = "premium"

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
