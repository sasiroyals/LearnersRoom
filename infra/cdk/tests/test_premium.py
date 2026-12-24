"""The premium pass (LR-SEC-004): who gets the Full Access cookie for /p/*, and whether CloudFront would accept it.
Run: pytest infra/cdk/tests"""
import base64
import json
import sys
import time
from pathlib import Path

import boto3
import pytest
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import padding, rsa
from moto import mock_aws

FN = Path(__file__).resolve().parent.parent / "lambda" / "premium"
SITE = "https://learners-room.com"


def pem_pair(fmt):
    key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    pem = key.private_bytes(serialization.Encoding.PEM, fmt, serialization.NoEncryption()).decode()
    return key, pem


@pytest.fixture(params=["pkcs8", "pkcs1"])
def fn(request, monkeypatch):
    fmt = serialization.PrivateFormat.PKCS8 if request.param == "pkcs8" else serialization.PrivateFormat.TraditionalOpenSSL
    key, pem = pem_pair(fmt)
    for k, v in {"AWS_DEFAULT_REGION": "us-east-1", "AWS_ACCESS_KEY_ID": "testing", "AWS_SECRET_ACCESS_KEY": "testing",
                 "TABLE": "learners", "SECRET": "learnersroom/premium-signing", "SITE": SITE}.items():
        monkeypatch.setenv(k, v)
    with mock_aws():
        boto3.client("dynamodb").create_table(
            TableName="learners", BillingMode="PAY_PER_REQUEST",
            KeySchema=[{"AttributeName": "pk", "KeyType": "HASH"}, {"AttributeName": "sk", "KeyType": "RANGE"}],
            AttributeDefinitions=[{"AttributeName": "pk", "AttributeType": "S"}, {"AttributeName": "sk", "AttributeType": "S"}])
        boto3.client("secretsmanager").create_secret(Name="learnersroom/premium-signing",
                                                     SecretString=json.dumps({"private_key_pem": pem, "key_id": "K2TESTKEYID"}))
        sys.path.insert(0, str(FN))
        sys.modules.pop("handler", None)
        import handler
        handler.public_key = key.public_key()
        yield handler
        sys.path.remove(str(FN))


def call(h, sub="user-a", origin=SITE):
    ev = {"routeKey": "POST /api/v1/premium/pass", "headers": {"origin": origin} if origin else {},
          "requestContext": {"authorizer": {"jwt": {"claims": {"sub": sub}} if sub else {}}}}
    r = h.handler(ev, None)
    return r["statusCode"], json.loads(r["body"]), {c.split("=", 1)[0]: c for c in r.get("cookies", [])}


def grant(sub, level="full"):
    boto3.resource("dynamodb").Table("learners").put_item(Item={"pk": "USER#" + sub, "sk": "ENT#full_access", "level": level, "since": 1})


def unb64(v):
    return base64.b64decode(v.replace("-", "+").replace("_", "=").replace("~", "/"))


def value(c):
    return c.split("=", 1)[1].split(";", 1)[0]


def test_no_purchase_no_pass(fn):
    code, body, cookies = call(fn, "user-a")
    assert code == 403 and body == {"error": "no_full_access"}
    # and any old pass is removed
    assert all("Max-Age=0" in c for c in cookies.values()) and len(cookies) == 3


def test_full_access_gets_a_pass_cloudfront_accepts(fn):
    grant("user-a")
    code, body, cookies = call(fn, "user-a")
    assert code == 200 and body == {"expires_in": 3600}
    assert set(cookies) == {"CloudFront-Policy", "CloudFront-Signature", "CloudFront-Key-Pair-Id"}
    for c in cookies.values():
        assert "Path=/p/" in c and "Secure" in c and "HttpOnly" in c and "SameSite=Strict" in c and "Max-Age=3600" in c
    policy = unb64(value(cookies["CloudFront-Policy"]))
    P = json.loads(policy)
    st = P["Statement"][0]
    assert st["Resource"] == SITE + "/p/*"
    assert abs(st["Condition"]["DateLessThan"]["AWS:EpochTime"] - (time.time() + 3600)) < 5
    # the signature verifies with the public half, as CloudFront checks it: RSA PKCS #1 v1.5 over SHA-1 of the policy
    fn.public_key.verify(unb64(value(cookies["CloudFront-Signature"])), policy, padding.PKCS1v15(), hashes.SHA1())
    assert value(cookies["CloudFront-Key-Pair-Id"]) == "K2TESTKEYID"


def test_a_tampered_policy_does_not_verify(fn):
    grant("user-a")
    _c, _b, cookies = call(fn, "user-a")
    policy = unb64(value(cookies["CloudFront-Policy"])).replace(b"/p/*", b"/*")
    with pytest.raises(Exception):
        fn.public_key.verify(unb64(value(cookies["CloudFront-Signature"])), policy, padding.PKCS1v15(), hashes.SHA1())


def test_other_accounts_purchase_does_not_count(fn):
    grant("user-a")
    assert call(fn, "user-b")[0] == 403


def test_refund_ends_the_pass_at_next_renewal(fn):
    grant("user-a")
    assert call(fn, "user-a")[0] == 200
    grant("user-a", level="refunded")
    assert call(fn, "user-a")[0] == 403


def test_not_signed_in_and_wrong_origin(fn):
    grant("user-a")
    assert call(fn, None)[0] == 401
    assert call(fn, "user-a", origin="https://evil.example")[0] == 403


def test_signature_matches_cryptography_exactly(fn):
    """PKCS #1 v1.5 is deterministic: our signature must be byte for byte the cryptography package's"""
    key, pem = pem_pair(serialization.PrivateFormat.PKCS8)
    msg = b'{"Statement":[]}'
    ours = fn.rsa_sign(fn.load_private_key(pem), msg)
    assert ours == key.sign(msg, padding.PKCS1v15(), hashes.SHA1())


def test_a_test_card_purchase_opens_lessons_only_in_test_mode(fn):
    boto3.resource("dynamodb").Table("learners").put_item(
        Item={"pk": "USER#user-t", "sk": "ENT#full_access", "level": "full", "since": 1, "env": "sandbox"})
    assert call(fn, "user-t")[0] == 403
    fn.TEST_PURCHASES = True
    assert call(fn, "user-t")[0] == 200
