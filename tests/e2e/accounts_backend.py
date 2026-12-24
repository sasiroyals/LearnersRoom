"""Test-only stand-in for Cognito + Google and API Gateway, used by check_accounts.cjs.

The progress API is the real Lambda (infra/cdk/lambda/api/handler.py) running on an in-memory DynamoDB (moto).
The sign-in side follows Cognito's OAuth endpoints closely enough to check what the site sends: PKCE (S256),
identity_provider=Google, the exact redirect URI, single-use codes, refresh, revoke and logout.
Tokens are unsigned here; in AWS, API Gateway checks Cognito's signature before the Lambda runs.

  python3 tests/e2e/accounts_backend.py <port>       (needs: pip install boto3 "moto[dynamodb]")
"""
import base64
import hashlib
import json
import os
import secrets
import sys
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlencode, urlparse

os.environ.update(AWS_DEFAULT_REGION="us-east-1", AWS_ACCESS_KEY_ID="test", AWS_SECRET_ACCESS_KEY="test", TABLE="learners")
from moto import mock_aws  # noqa: E402

mock = mock_aws()
mock.start()
import boto3  # noqa: E402

boto3.client("dynamodb").create_table(
    TableName="learners", BillingMode="PAY_PER_REQUEST",
    KeySchema=[{"AttributeName": "pk", "KeyType": "HASH"}, {"AttributeName": "sk", "KeyType": "RANGE"}],
    AttributeDefinitions=[{"AttributeName": "pk", "AttributeType": "S"}, {"AttributeName": "sk", "AttributeType": "S"}])
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "infra" / "cdk" / "lambda" / "api"))
import handler  # noqa: E402
import importlib.util  # noqa: E402

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 0
os.environ.update(SITE="https://lr.test", COGNITO=f"http://127.0.0.1:{PORT}", CLIENT_ID="test-client")
_spec = importlib.util.spec_from_file_location("session_handler", Path(__file__).resolve().parents[2] / "infra" / "cdk" / "lambda" / "session" / "handler.py")
session = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(session)   # the real session Lambda; its Cognito calls come back to this stand-in

SITE, CLIENT = "https://lr.test", "test-client"
# A Lambda instance answers one request at a time, so handler.py keeps one boto3 table for all of them. This server is
# threaded, and boto3 resources are not safe to share between threads: two parallel reads could swap each other's
# query and fail with "missed key schema element: pk". One at a time here too.
one_at_a_time = threading.Lock()
state = {"next": {"sub": "g-asha", "email": "asha@gmail.com", "name": "Asha Rao"}, "deny": False,
         "codes": {}, "refresh": {}, "access": {}, "revoked": [], "log": []}


def username(sub):
    """what Cognito calls a Google learner: google_<their Google account number>"""
    return "google_%d" % int(hashlib.sha256(sub.encode()).hexdigest()[:12], 16)


def pk(sub):
    return "USER#" + handler.account_key({"username": username(sub)})


def b64(d):
    return base64.urlsafe_b64encode(json.dumps(d).encode()).decode().rstrip("=")


def tokens(who):
    exp = int(time.time()) + 3600
    idt = "h." + b64({"sub": who["sub"], "email": who["email"], "name": who["name"], "aud": CLIENT, "exp": exp}) + ".s"
    acc = "h." + b64({"sub": who["sub"], "username": username(who["sub"]), "client_id": CLIENT, "exp": exp, "n": secrets.token_hex(4)}) + ".s"
    state["access"][acc] = who
    return {"id_token": idt, "access_token": acc, "expires_in": 3600, "token_type": "Bearer"}


class H(BaseHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def send(self, status, body=None, headers=None):
        self.send_response(status)
        self.send_header("access-control-allow-origin", SITE)
        self.send_header("access-control-allow-headers", "authorization,content-type")
        self.send_header("access-control-allow-methods", "GET,PUT,POST,DELETE")
        for k, v in (headers or {}).items():
            self.send_header(k, v)
        data = b"" if body is None else (body if isinstance(body, bytes) else json.dumps(body).encode())
        if body is not None:
            self.send_header("content-type", "application/json")
        self.send_header("content-length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_OPTIONS(self):
        self.send(204)

    def form(self):
        n = int(self.headers.get("content-length") or 0)
        return {k: v[0] for k, v in parse_qs(self.rfile.read(n).decode()).items()}

    def do_GET(self):
        u = urlparse(self.path)
        q = {k: v[0] for k, v in parse_qs(u.query).items()}
        if u.path == "/oauth2/authorize":
            state["log"].append({"authorize": q})
            ok = (q.get("response_type") == "code" and q.get("client_id") == CLIENT and q.get("redirect_uri") == SITE + "/"
                  and q.get("identity_provider") == "Google" and q.get("code_challenge_method") == "S256"
                  and len(q.get("code_challenge", "")) == 43 and q.get("state") and "openid" in q.get("scope", ""))
            if not ok:
                return self.send(400, {"error": "invalid_request", "got": q})
            if state["deny"]:
                back = {"error": "access_denied", "state": q["state"]}
            else:
                code = secrets.token_urlsafe(12)
                state["codes"][code] = {"who": state["next"], "challenge": q["code_challenge"], "redirect": q["redirect_uri"]}
                back = {"code": code, "state": q["state"]}
            return self.send(302, headers={"location": q["redirect_uri"] + "?" + urlencode(back)})
        if u.path == "/logout":
            if q.get("client_id") != CLIENT or q.get("logout_uri") != SITE + "/":
                return self.send(400, {"error": "bad logout"})
            state["log"].append({"logout": q})
            return self.send(302, headers={"location": q["logout_uri"]})
        if u.path == "/test/state":
            return self.send(200, {"revoked": len(state["revoked"]), "log": state["log"], "refresh": list(state["refresh"])})
        return self.api("GET", u)

    def do_POST(self):
        u = urlparse(self.path)
        if u.path.startswith("/api/v1/session/"):   # what CloudFront sends to API Gateway and the session Lambda
            n = int(self.headers.get("content-length") or 0)
            cookies = [c.strip() for c in (self.headers.get("cookie") or "").split(";") if c.strip()]
            ev = {"routeKey": f"POST {u.path}", "headers": dict(self.headers.items()), "cookies": cookies,
                  "body": self.rfile.read(n).decode() if n else None}
            r = session.handler(ev, None)
            if u.path.endswith("/start") and r["statusCode"] == 200:
                state["log"].append({"session_start": True})
            self.send_response(r["statusCode"])
            data = r["body"].encode()
            for c in r.get("cookies", []):
                self.send_header("set-cookie", c)
            self.send_header("content-type", "application/json")
            self.send_header("content-length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
            return
        f = self.form()
        if u.path == "/test/next":
            state.update(json.loads(f["json"]))
            return self.send(200, {})
        if u.path == "/test/expire":            # the learner's refresh token is no longer valid
            state["refresh"].clear()
            state["access"].clear()
            return self.send(200, {})
        if u.path == "/test/items":             # what the table holds for one learner (account deletion check)
            from boto3.dynamodb.conditions import Key
            items = boto3.resource("dynamodb").Table("learners").query(KeyConditionExpression=Key("pk").eq(pk(f["sub"])))["Items"]
            return self.send(200, {"sk": sorted(it["sk"] for it in items)})
        if u.path == "/test/access":            # what the payment webhook will write
            boto3.resource("dynamodb").Table("learners").put_item(Item={"pk": pk(f["sub"]), "sk": "ENT#full_access", "level": "full", "since": 1})
            return self.send(200, {})
        if u.path == "/oauth2/token":
            if f.get("client_id") != CLIENT:
                return self.send(400, {"error": "invalid_client"})
            if f.get("grant_type") == "authorization_code":
                c = state["codes"].pop(f.get("code"), None)
                verifier = f.get("code_verifier", "")
                want = base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest()).decode().rstrip("=")
                if not c or c["redirect"] != f.get("redirect_uri") or c["challenge"] != want:
                    return self.send(400, {"error": "invalid_grant"})
                t = tokens(c["who"])
                t["refresh_token"] = secrets.token_urlsafe(16)
                state["refresh"][t["refresh_token"]] = c["who"]
                return self.send(200, t)
            if f.get("grant_type") == "refresh_token":
                who = state["refresh"].get(f.get("refresh_token"))
                return self.send(200, tokens(who)) if who else self.send(400, {"error": "invalid_grant"})
            return self.send(400, {"error": "unsupported_grant_type"})
        if u.path == "/oauth2/revoke":
            state["refresh"].pop(f.get("token"), None)
            state["revoked"].append(f.get("token"))
            return self.send(200, {})
        return self.send(404, {"error": "no"})

    def do_PUT(self):
        self.api("PUT", urlparse(self.path))

    def do_DELETE(self):
        self.api("DELETE", urlparse(self.path))

    def api(self, method, u):
        auth = self.headers.get("authorization", "")
        who = state["access"].get(auth[7:]) if auth.startswith("Bearer ") else None
        if not who:
            return self.send(401, {"message": "Unauthorized"})
        n = int(self.headers.get("content-length") or 0)
        ev = {"routeKey": f"{method} {u.path}", "requestContext": {"authorizer": {"jwt": {"claims": {"sub": who["sub"], "username": username(who["sub"])}}}},
              "queryStringParameters": {k: v[0] for k, v in parse_qs(u.query).items()} or None,
              "body": self.rfile.read(n).decode() if n else None, "isBase64Encoded": False}
        with one_at_a_time:
            r = handler.handler(ev, None)
        self.send(r["statusCode"], r["body"].encode())


if __name__ == "__main__":
    srv = ThreadingHTTPServer(("127.0.0.1", PORT), H)
    print("ready", flush=True)
    srv.serve_forever()
