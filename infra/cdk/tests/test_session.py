"""The sign-in session Lambda (lambda/session): the refresh token only ever travels in an HttpOnly cookie (LR-SEC-003)."""
import importlib.util
import json
from pathlib import Path

import pytest

SRC = Path(__file__).resolve().parent.parent / "lambda" / "session" / "handler.py"
SITE = "https://learners-room.com"


@pytest.fixture()
def s(monkeypatch):
    monkeypatch.setenv("SITE", SITE)
    monkeypatch.setenv("COGNITO", "https://auth.example")
    monkeypatch.setenv("CLIENT_ID", "client-1")
    spec = importlib.util.spec_from_file_location("session_handler", SRC)
    h = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(h)
    h.calls = []
    h.refresh_ok = {"rt-1"}

    def fake(path, form):   # Cognito's token and revoke endpoints
        h.calls.append((path, form))
        if path == "/oauth2/revoke":
            h.refresh_ok.discard(form["token"])
            return 200, {}
        if form["grant_type"] == "authorization_code":
            return (200, {"id_token": "id", "access_token": "acc", "refresh_token": "rt-1", "expires_in": 3600}) if form["code"] == "good" else (400, {"error": "invalid_grant"})
        return (200, {"id_token": "id2", "access_token": "acc2", "expires_in": 3600}) if form["refresh_token"] in h.refresh_ok else (400, {"error": "invalid_grant"})
    h.cognito = fake
    return h


def call(h, what, body=None, cookie=None, origin=SITE, ctype="application/json"):
    ev = {"routeKey": f"POST /api/v1/session/{what}", "headers": {"Origin": origin, "Content-Type": ctype},
          "body": json.dumps(body if body is not None else {})}
    if cookie:
        ev["cookies"] = [f"other=1", f"lr_rt={cookie}"]
    r = h.handler(ev, None)
    return r["statusCode"], json.loads(r["body"]), r.get("cookies", [])


def test_start_returns_short_tokens_and_keeps_the_refresh_token_in_an_httponly_cookie(s):
    st, body, cookies = call(s, "start", {"code": "good", "verifier": "v" * 43, "redirect_uri": SITE + "/"})
    assert st == 200 and body == {"id_token": "id", "access_token": "acc", "expires_in": 3600}
    assert "rt-1" not in json.dumps(body)
    assert cookies == ["lr_rt=rt-1; Max-Age=7776000; Path=/api/v1/session; Secure; HttpOnly; SameSite=Strict"]
    assert s.calls[0][1]["code_verifier"] == "v" * 43 and s.calls[0][1]["redirect_uri"] == SITE + "/"


def test_start_refuses_a_bad_code_or_another_redirect(s):
    assert call(s, "start", {"code": "bad", "verifier": "v", "redirect_uri": SITE + "/"})[0] == 400
    assert call(s, "start", {"code": "good", "verifier": "v", "redirect_uri": "https://evil.example/"})[0] == 400
    assert call(s, "start", {"code": "good"})[0] == 400


def test_refresh_reads_only_the_cookie_and_ends_cleanly(s):
    st, body, _ = call(s, "refresh", cookie="rt-1")
    assert st == 200 and body["access_token"] == "acc2"
    assert call(s, "refresh")[0] == 401                        # no cookie
    st, body, cookies = call(s, "refresh", cookie="expired")
    assert st == 401 and body == {"error": "invalid_grant"} and "Max-Age=0" in cookies[0]


def test_end_revokes_and_removes_the_cookie(s):
    st, body, cookies = call(s, "end", cookie="rt-1")
    assert st == 200 and body == {"revoked": True} and "Max-Age=0" in cookies[0]
    assert ("/oauth2/revoke", {"token": "rt-1"}) in s.calls
    assert call(s, "refresh", cookie="rt-1")[0] == 401


def test_only_the_site_can_call_it(s):
    assert call(s, "refresh", cookie="rt-1", origin="https://evil.example")[0] == 403
    assert call(s, "refresh", cookie="rt-1", origin=None)[0] == 403
    assert call(s, "refresh", cookie="rt-1", ctype="application/x-www-form-urlencoded")[0] == 415   # a plain form from elsewhere
    assert call(s, "nope")[0] == 404
