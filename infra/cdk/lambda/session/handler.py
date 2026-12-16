"""Learners Room sign-in session: keeps the Google sign-in's refresh token out of reach of the page (LR-SEC-003).

The site reaches this through its own address (CloudFront sends https://learners-room.com/api/* here), so the
cookie is first-party and the page's scripts never see the refresh token:

POST /api/v1/session/start    {"code", "verifier", "redirect_uri"} -> exchanges the one-time code with Cognito,
                              returns {"id_token", "access_token", "expires_in"} and sets the refresh token as an
                              HttpOnly, Secure, SameSite=Strict cookie limited to /api/v1/session
POST /api/v1/session/refresh  (cookie) -> fresh id and access tokens; 401 {"error": "invalid_grant"} when it ended
POST /api/v1/session/end      (cookie) -> revokes the refresh token at Cognito and removes the cookie

Every call must come from the site itself: its Origin header must be the site, and the body must be JSON (so a form
on another site cannot post here, and a browser always asks first before sending JSON from elsewhere).
Access and id tokens stay short-lived (1 hour) and live only in the page's memory.
"""
import json
import time
import os
import urllib.error
import urllib.parse
import urllib.request

SITE = os.environ.get("SITE", "")                       # https://learners-room.com
COGNITO = os.environ.get("COGNITO", "")                 # https://auth.learners-room.com (tests: the stand-in)
CLIENT = os.environ.get("CLIENT_ID", "")
COOKIE = "lr_rt"
COOKIE_PATH = "/api/v1/session"
MAX_AGE = int(os.environ.get("REFRESH_DAYS", "90")) * 86400


def reply(status, body=None, cookies=None):
    r = {"statusCode": status, "headers": {"content-type": "application/json", "cache-control": "no-store"},
         "body": json.dumps(body if body is not None else {})}
    if cookies:
        r["cookies"] = cookies
    return r


def set_cookie(value, max_age):
    return f"{COOKIE}={value}; Max-Age={max_age}; Path={COOKIE_PATH}; Secure; HttpOnly; SameSite=Strict"


def cookie_of(event):
    for c in event.get("cookies") or []:
        k, _, v = c.partition("=")
        if k.strip() == COOKIE:
            return v.strip()
    return None


def cognito(path, form):
    data = urllib.parse.urlencode(dict(form, client_id=CLIENT)).encode()
    req = urllib.request.Request(COGNITO + path, data=data, method="POST", headers={"content-type": "application/x-www-form-urlencoded"})
    try:
        with urllib.request.urlopen(req, timeout=8) as r:
            return r.status, json.loads(r.read() or b"{}")
    except urllib.error.HTTPError as e:
        try:
            return e.code, json.loads(e.read() or b"{}")
        except ValueError:
            return e.code, {}
    except (urllib.error.URLError, TimeoutError):
        return 502, {"error": "unreachable"}


def tokens(j):
    return {"id_token": j.get("id_token"), "access_token": j.get("access_token"), "expires_in": j.get("expires_in", 3600)}


def _handle(event, _context):
    headers = {k.lower(): v for k, v in (event.get("headers") or {}).items()}
    route = event.get("routeKey", "")
    if headers.get("origin") != SITE:
        return reply(403, {"error": "wrong_origin"})
    if not headers.get("content-type", "").startswith("application/json"):
        return reply(415, {"error": "json_only"})
    try:
        body = json.loads(event.get("body") or "{}")
    except ValueError:
        return reply(400, {"error": "bad_json"})
    if not isinstance(body, dict):
        return reply(400, {"error": "bad_json"})

    if route == "POST /api/v1/session/start":
        code, verifier, back = body.get("code"), body.get("verifier"), body.get("redirect_uri")
        if not all(isinstance(x, str) and x for x in (code, verifier, back)) or back != SITE + "/":
            return reply(400, {"error": "invalid_request"})
        status, j = cognito("/oauth2/token", {"grant_type": "authorization_code", "code": code, "code_verifier": verifier, "redirect_uri": back})
        if status != 200 or not j.get("refresh_token"):
            return reply(400 if status < 500 else 502, {"error": j.get("error", "sign_in_failed")})
        return reply(200, tokens(j), [set_cookie(j["refresh_token"], MAX_AGE)])

    if route == "POST /api/v1/session/refresh":
        rt = cookie_of(event)
        if not rt:
            return reply(401, {"error": "invalid_grant"})
        status, j = cognito("/oauth2/token", {"grant_type": "refresh_token", "refresh_token": rt})
        if status == 200:
            return reply(200, tokens(j))
        if j.get("error") == "invalid_grant":
            return reply(401, {"error": "invalid_grant"}, [set_cookie("", 0)])
        return reply(502, {"error": j.get("error", "unreachable")})

    if route == "POST /api/v1/session/end":
        rt = cookie_of(event)
        revoked = True
        if rt:
            status, _ = cognito("/oauth2/revoke", {"token": rt})
            revoked = status == 200
        return reply(200, {"revoked": revoked}, [set_cookie("", 0)])

    return reply(404, {"error": "no_such_route"})


FN = "session"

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
