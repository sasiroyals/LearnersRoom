"""infra/aws/golive.sh from an empty account to live payments, against stand-ins for aws, npx (CDK) and Paddle.

The stand-ins keep a small state file, so the test sees what a real account would hold after each step: which stack got
which parameters, what is in Secrets Manager and which switches CDK was given."""
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))

STUB = r'''#!%(py)s
import json, os, sys
S = os.environ["LR_STATE"]; st = json.load(open(S)); a = sys.argv[1:]; name = os.path.basename(sys.argv[0])
def opt(k): return a[a.index(k) + 1] if k in a else None
def save(): json.dump(st, open(S, "w"))
def out(v): print(v)
def fail(m="does not exist"): print(m, file=sys.stderr); sys.exit(254)
st["log"].append([name] + a); save()
if name == "npx":
    if "bootstrap" in a: st["stacks"]["CDKToolkit"] = {}; save(); sys.exit()
    flags = dict(a[i + 1].split("=", 1) for i, x in enumerate(a) if x == "-c")
    env = flags.pop("env"); stg = env == "staging"
    if flags.get("premium") == "on" and not flags.get("payments"): sys.exit(1)
    host = ("staging." if stg else "") + "learners-room.com"
    cfg = {"site": "https://" + host, "authDomain": "auth", "clientId": "c", "api": "https://api"}
    if flags.get("payments"): cfg["checkout"] = "paddle"
    if flags.get("premium") == "on": cfg["premium"] = "on"
    st["stacks"]["learnersroom-staging-accounts" if stg else "learnersroom-accounts"] = {"flags": flags, "SiteConfig": json.dumps(cfg, separators=(",", ":")),
        "ApiOriginDomain": "abc.execute-api.us-east-1.amazonaws.com", "PaddleWebhookURL": "https://api/v1/pay/webhook"}
    save(); sys.exit()
cmd = " ".join(a[:2])
if cmd == "sts get-caller-identity": out("123456789012")
elif cmd == "lambda get-account-settings": out(st["concurrency"])
elif cmd == "cloudformation describe-stacks":
    s = st["stacks"].get(opt("--stack-name"))
    if s is None: fail()
    q = opt("--query")
    out("UPDATE_COMPLETE" if "StackStatus" in q else s.get(q.split("'")[1], "None"))
elif cmd == "cloudformation deploy":
    n = opt("--stack-name"); assert os.path.isfile(opt("--template-file"))
    s = st["stacks"].setdefault(n, {})
    s.update({"SiteBucketName": n + "-bucket", "DistributionId": "E1", "DeployRoleArn": "arn:role"})
    if "--parameter-overrides" in a:
        for kv in a[a.index("--parameter-overrides") + 1:]:
            k, v = kv.split("=", 1); s["param:" + k] = v
            if k == "PremiumPublicKeyPem": s["PremiumProtected"] = "yes" if v else "no"; s["PremiumKeyId"] = "K1"
    save()
elif cmd == "ssm get-parameter":
    v = st["ssm"].get(opt("--name")); out(v) if v else fail()
elif cmd == "ssm put-parameter": st["ssm"][opt("--name")] = opt("--value"); save()
elif cmd == "secretsmanager describe-secret": opt("--secret-id") in st["secrets"] or fail()
elif cmd in ("secretsmanager create-secret", "secretsmanager put-secret-value"):
    f = opt("--secret-string"); assert f.startswith("file://")
    st["secrets"][opt("--name") or opt("--secret-id")] = json.load(open(f[7:])); st["versions"] = st.get("versions", 0) + 1; save(); out("v%%d" %% st["versions"])
elif cmd == "s3 cp": st["s3"][a[3]] = json.load(open(a[2])); save()
elif cmd == "route53 list-hosted-zones-by-name": out("/hostedzone/Z0ABC")
elif cmd in ("service-quotas request-service-quota-increase", "cloudfront create-invalidation"): pass
else: fail("stub: " + " ".join(a))
'''


@pytest.fixture()
def cloud(tmp_path):
    bin_, state = tmp_path / "bin", tmp_path / "state.json"
    bin_.mkdir()
    for n in ("aws", "npx"):
        (bin_ / n).write_text(STUB % {"py": sys.executable})
        (bin_ / n).chmod(0o755)
    venv = tmp_path / "venv" / "bin"          # the CDK's own Python packages are not needed: npx is a stand-in
    venv.mkdir(parents=True)
    for n in ("python", "pip"):
        (venv / n).write_text("#!/bin/sh\n")
        (venv / n).chmod(0o755)
    # an uploaded ZIP of the repository: no .git, and tools/check_paddle_price.py answered by a stand-in Paddle
    repo = tmp_path / "LearnersRoom-main"
    for d in ("infra/aws", "infra/cdk", "tools", "content"):
        (repo / d).mkdir(parents=True)
    (repo / "content/legal").mkdir(parents=True)
    (repo / "content/legal/owner.toml").write_text("published = false\n")
    for f in ("infra/aws/golive.sh", "infra/aws/learnersroom-hosting.yaml", "infra/aws/learnersroom-staging.yaml",
              "infra/cdk/requirements.txt", "infra/cdk/cdk.json", "content/plan.json"):
        shutil.copy(ROOT / f, repo / f)
    (repo / "tools/check_paddle_price.py").write_text(
        "import os,sys\nassert os.environ['LR_KEY'].startswith('pdl_')\nsys.exit(1 if sys.argv[2] == 'pri_wrong' else 0)\n")
    (repo / "tools/check_google_client.py").write_text(
        "import os,sys\nassert sys.argv[1].startswith('https://auth')\nsys.exit(1 if 'wrong' in os.environ['LR_B'] else 0)\n")
    state.write_text(json.dumps({"stacks": {"learnersroom-hosting": {"SiteBucketName": "prod-bucket", "DistributionId": "E9"}},
                                 "ssm": {}, "secrets": {}, "s3": {}, "log": [], "concurrency": 10}))

    class Cloud:
        def __init__(self):
            self.repo = repo

        def run(self, *args, answers=()):
            env = {**os.environ, "PATH": f"{bin_}:{os.environ['PATH']}", "LR_STATE": str(state), "LR_VENV": str(venv.parent)}
            r = subprocess.run(["bash", str(repo / "infra/aws/golive.sh"), *args], input="".join(a + "\n" for a in answers),
                               capture_output=True, text=True, env=env, cwd=tmp_path)
            self.text = r.stdout + r.stderr
            return r.returncode

        @property
        def state(self):
            return json.loads(state.read_text())

        def set(self, **kw):
            state.write_text(json.dumps({**self.state, **kw}))
    return Cloud()


GOOGLE = ["123-abc.apps.googleusercontent.com", "GOCSPX-abcdefghijklmnopqrst"]
TEST_KEYS = ["pdl_sdbx_apikey_1", "pdl_ntfset_1", "test_abc", "pri_1"]
LIVE_KEYS = ["pdl_live_apikey_9", "pdl_ntfset_9", "live_abc", "pri_9"]


def test_from_nothing_to_staging_with_test_payments_then_production_with_real_ones(cloud):
    assert cloud.run() == 0 and "golive.sh staging-site" in cloud.text, cloud.text
    assert cloud.run("sign-in", "staging") == 1 and "staging-site" in cloud.text
    assert cloud.run("staging-site") == 0, cloud.text
    assert cloud.state["stacks"]["learnersroom-staging"]["param:HostedZoneId"] == "Z0ABC" and "arn:role" in cloud.text
    assert cloud.run() == 0 and "golive.sh sign-in staging" in cloud.text

    assert cloud.run("sign-in", "staging", answers=GOOGLE) == 0, cloud.text
    s = cloud.state
    assert s["secrets"] == {"learnersroom-staging/google-oauth": {"client_id": GOOGLE[0], "client_secret": GOOGLE[1]}}
    assert s["stacks"]["learnersroom-staging"]["param:AccountsApiDomain"] == "abc.execute-api.us-east-1.amazonaws.com"
    assert s["s3"]["s3://learnersroom-staging-bucket/config/accounts.json"]["site"] == "https://staging.learners-room.com"

    assert cloud.run("premium", "staging") == 1 and "payments staging" in cloud.text      # no locks without a checkout
    assert cloud.run("payments", "staging", answers=TEST_KEYS) == 0, cloud.text
    assert cloud.state["secrets"]["learnersroom-staging/paddle"] == {
        "api_key": "pdl_sdbx_apikey_1", "webhook_secret": "pdl_ntfset_1", "client_token": "test_abc", "price_id": "pri_1", "environment": "sandbox"}
    assert cloud.run("premium", "staging") == 0, cloud.text
    s = cloud.state
    assert s["secrets"]["learnersroom-staging/premium-signing"]["key_id"] == "K1"
    assert "PRIVATE KEY" in s["secrets"]["learnersroom-staging/premium-signing"]["private_key_pem"]
    pem = s["stacks"]["learnersroom-staging"]["param:PremiumPublicKeyPem"]
    assert pem.startswith("-----BEGIN PUBLIC KEY-----\\n") and "\n" not in pem and "PRIVATE" not in pem
    assert s["stacks"]["learnersroom-staging-accounts"]["flags"] == {"googleSecretVersion": "v1", "payments": "sandbox", "premium": "on"}
    # production was not touched by any of it
    assert set(s["stacks"]["learnersroom-hosting"]) == {"SiteBucketName", "DistributionId"} and "learnersroom-accounts" not in s["stacks"]

    assert cloud.run("sign-in", "production", answers=GOOGLE) == 0, cloud.text
    assert cloud.run("payments", "production", answers=["GO LIVE", *LIVE_KEYS]) == 1 and "content/legal/owner.toml" in cloud.text   # no selling without terms
    (cloud.repo / "content/legal/owner.toml").write_text("published = true\n")
    assert cloud.run("payments", "production", answers=["yes"]) == 1                      # the exact words, or nothing
    assert "learnersroom/paddle" not in cloud.state["secrets"] and "payments" not in cloud.state["ssm"]["/learnersroom/production/switches"]
    assert cloud.run("payments", "production", answers=["GO LIVE", *LIVE_KEYS]) == 0, cloud.text
    s = cloud.state
    assert s["secrets"]["learnersroom/paddle"]["environment"] == "production"
    assert s["stacks"]["learnersroom-accounts"]["flags"] == {"googleSecretVersion": "v4", "payments": "sandbox", "paymentsLive": "on"}
    assert cloud.run("premium", "production", answers=["LOCK"]) == 0, cloud.text
    assert cloud.state["s3"]["s3://learnersroom-hosting-bucket/config/accounts.json"]["premium"] == "on"
    assert cloud.run() == 0 and "Everything is on." in cloud.text and "REAL money" in cloud.text


def test_no_secret_is_ever_printed_or_passed_on_a_command_line(cloud):
    cloud.run("staging-site")
    cloud.run("sign-in", "staging", answers=GOOGLE)
    text = cloud.text
    cloud.run("payments", "staging", answers=TEST_KEYS)
    text += cloud.text + json.dumps(cloud.state["log"])
    for secret in (GOOGLE[1], TEST_KEYS[0] + '"', TEST_KEYS[1] + '"'):
        assert secret not in text


def test_a_wrong_google_secret_saves_nothing_and_a_new_one_reaches_the_sign_in(cloud):
    cloud.run("staging-site")
    assert cloud.run("sign-in", "staging", answers=[GOOGLE[0], "GOCSPX-wrong-wrong-wrong"]) == 1 and "Add secret" in cloud.text
    assert cloud.state["secrets"] == {} and "learnersroom-staging-accounts" not in cloud.state["stacks"]
    assert cloud.run("sign-in", "staging", answers=GOOGLE) == 0, cloud.text
    assert cloud.run("sign-in", "staging", answers=[GOOGLE[0], GOOGLE[1] + "new"]) == 0, cloud.text
    assert cloud.state["stacks"]["learnersroom-staging-accounts"]["flags"]["googleSecretVersion"] == "v2"


def test_google_check_only_minds_a_refused_client():
    from check_google_client import verdict
    assert "secret is invalid" in verdict({"error": "invalid_client", "error_description": "The provided client secret is invalid."})
    assert verdict({"error": "invalid_grant", "error_description": "Malformed auth code."}) is None and verdict({}) is None


def test_live_keys_are_refused_on_staging_and_a_wrong_price_saves_nothing(cloud):
    cloud.run("staging-site"); cloud.run("sign-in", "staging", answers=GOOGLE)
    assert cloud.run("payments", "staging", answers=["pdl_live_apikey_9"] * 5) == 1 and "pdl_sdbx_apikey_" in cloud.text
    assert cloud.run("payments", "staging", answers=[*TEST_KEYS[:3], "pri_wrong"]) == 1
    assert "learnersroom-staging/paddle" not in cloud.state["secrets"]


def test_a_later_deploy_keeps_every_switch_and_locks_can_be_taken_off(cloud):
    cloud.run("staging-site"); cloud.run("sign-in", "staging", answers=GOOGLE)
    cloud.run("payments", "staging", answers=TEST_KEYS); cloud.run("premium", "staging")
    key = cloud.state["secrets"]["learnersroom-staging/premium-signing"]
    assert cloud.run("premium", "staging") == 0                                          # again: the key is not replaced
    assert cloud.state["secrets"]["learnersroom-staging/premium-signing"] == key
    assert cloud.run("deploy", "staging") == 0, cloud.text
    assert cloud.state["stacks"]["learnersroom-staging-accounts"]["flags"] == {"googleSecretVersion": "v1", "payments": "sandbox", "premium": "on"}
    assert cloud.run("premium", "staging", "off") == 0, cloud.text
    assert cloud.state["stacks"]["learnersroom-staging"]["PremiumProtected"] == "no"
    assert "premium" not in cloud.state["s3"]["s3://learnersroom-staging-bucket/config/accounts.json"]


def test_the_quota_is_asked_for_once(cloud):
    assert cloud.run("quota") == 0 and any("L-B99A9384" in c for c in cloud.state["log"])
    cloud.set(concurrency=1000)
    assert cloud.run("quota") == 0 and "Nothing to ask for" in cloud.text


def test_the_price_check():
    import check_paddle_price as C
    plan = json.loads((ROOT / "content/plan.json").read_text())
    ok = {"unit_price": {"amount": str(round(float(plan["price"]) * 100)), "currency_code": plan["currency"]}, "billing_cycle": None, "status": "active"}
    assert C.problems(ok, plan) == []
    assert "the site says" in C.problems({**ok, "unit_price": {"amount": "1999", "currency_code": "USD"}}, plan)[0]
    assert "subscription" in C.problems({**ok, "billing_cycle": {"interval": "month"}}, plan)[0]
    assert "archived" in C.problems({**ok, "status": "archived"}, plan)[0]
