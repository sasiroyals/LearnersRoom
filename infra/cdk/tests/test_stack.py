"""What the synthesized CloudFormation must and must not contain."""
import json

import aws_cdk as cdk
from aws_cdk.assertions import Match, Template

from learnersroom_backend.stack import AccountsStack


def template(_over=None, **extra):
    app = cdk.App(context={**extra, 
        "domain": "learners-room.com", "authSubdomain": "auth", "googleSecretName": "learnersroom/google-oauth",
        "deployRoleName": "learnersroom-github-deploy", "alertTopicName": "learnersroom-alerts",
        "hosted-zone:account=123456789012:domainName=learners-room.com:region=us-east-1":
            {"Id": "/hostedzone/Z0123456789ABC", "Name": "learners-room.com."},
        **(_over or {}),
    })
    return Template.from_stack(AccountsStack(app, "t", env=cdk.Environment(account="123456789012", region="us-east-1")))


def test_site_client_is_public_code_flow_with_google_only():
    template().has_resource_properties("AWS::Cognito::UserPoolClient", {
        "GenerateSecret": False,
        "AllowedOAuthFlows": ["code"],
        "CallbackURLs": ["https://learners-room.com/"],
        "LogoutURLs": ["https://learners-room.com/"],
        "SupportedIdentityProviders": ["Google"],
        "ExplicitAuthFlows": ["ALLOW_REFRESH_TOKEN_AUTH"],
    })


def test_google_secret_comes_from_secrets_manager():
    template().has_resource_properties("AWS::Cognito::UserPoolIdentityProvider", {
        "ProviderType": "Google",
        "ProviderDetails": Match.object_like({
            "client_secret": "{{resolve:secretsmanager:learnersroom/google-oauth:SecretString:client_secret::}}"}),
    })


def test_a_new_google_secret_reaches_cognito():
    template(googleSecretVersion="0f1e-2").has_resource_properties("AWS::Cognito::UserPoolIdentityProvider", {
        "ProviderDetails": Match.object_like({
            "client_id": "{{resolve:secretsmanager:learnersroom/google-oauth:SecretString:client_id::0f1e-2}}",
            "client_secret": "{{resolve:secretsmanager:learnersroom/google-oauth:SecretString:client_secret::0f1e-2}}"}),
    })


SESSION = {"POST /api/v1/session/start", "POST /api/v1/session/refresh", "POST /api/v1/session/end"}


def test_every_route_needs_a_signed_in_learner_except_the_cookie_session():
    t = template()
    routes = {r["Properties"]["RouteKey"]: r["Properties"] for r in t.find_resources("AWS::ApiGatewayV2::Route").values()}
    assert set(routes) == {"GET /v1/me", "GET /v1/progress", "PUT /v1/progress", "GET /v1/export", "DELETE /v1/me"} | SESSION
    assert all(p["AuthorizationType"] == "JWT" for k, p in routes.items() if k not in SESSION)
    # the session routes carry their own credential (the HttpOnly cookie) and check the Origin themselves
    assert all(p.get("AuthorizationType", "NONE") == "NONE" for k, p in routes.items() if k in SESSION)


def test_session_lambda_knows_the_site_cognito_and_client():
    t = template()
    fns = t.find_resources("AWS::Lambda::Function", {"Properties": {"Description": Match.string_like_regexp("sign-in session")}})
    assert len(fns) == 1
    env = next(iter(fns.values()))["Properties"]["Environment"]["Variables"]
    assert env["SITE"] == "https://learners-room.com" and env["COGNITO"] == "https://auth.learners-room.com" and env["CLIENT_ID"]
    t.has_output("ApiOriginDomain", {})
    assert '"session":"/api/v1/session"' in str(t.find_outputs("SiteConfig"))


def test_learner_data_survives_stack_deletion():
    t = template()
    t.has_resource("AWS::DynamoDB::Table", {"DeletionPolicy": "Retain"})
    t.has_resource("AWS::Cognito::UserPool", {"DeletionPolicy": "Retain"})
    t.has_resource_properties("AWS::Cognito::UserPool", {"UserPoolTier": "LITE", "DeletionProtection": "ACTIVE"})


def test_no_server_that_bills_by_the_hour_or_runs_learners_code():
    t = template()
    assert not t.find_resources("AWS::Lambda::Function", {"Properties": {"PackageType": "Image"}})
    assert not t.find_resources("AWS::EC2::VPC")


def test_test_card_purchases_count_only_in_test_mode():
    def marked(**kw):
        R = template(**kw).to_json()["Resources"]
        return sum("TEST_PURCHASES" in r["Properties"].get("Environment", {}).get("Variables", {}) for r in R.values() if r["Type"] == "AWS::Lambda::Function")
    assert marked() == 0
    assert marked(payments="sandbox", premium="on") == 3      # api, premium, pay
    assert marked(payments="sandbox", premium="on", paymentsLive="on") == 0


def test_per_learner_limits_are_configured_and_counters_expire():
    t = template()
    t.has_resource_properties("AWS::DynamoDB::Table", {"TimeToLiveSpecification": {"AttributeName": "exp", "Enabled": True}})
    fns = t.find_resources("AWS::Lambda::Function", {"Properties": {"Description": Match.string_like_regexp("account API")}})
    env = next(iter(fns.values()))["Properties"]["Environment"]["Variables"]
    assert env["PER_MINUTE"] == "120" and env["ITEMS_PER_MINUTE"] == "2000" and env["ITEMS_PER_DAY"] == "20000"
    assert "dynamodb:UpdateItem" in str(t.find_resources("AWS::IAM::Policy"))


def test_monitoring_endpoint_is_off_unless_switched_on():
    t = template()
    routes = {r["Properties"]["RouteKey"] for r in t.find_resources("AWS::ApiGatewayV2::Route").values()}
    assert "POST /api/v1/rum" not in routes
    assert not t.find_outputs("MonitorEndpoint")


def test_monitoring_endpoint_when_on_keeps_counters_only():
    t = template(monitor="on")
    routes = {r["Properties"]["RouteKey"]: r["Properties"] for r in t.find_resources("AWS::ApiGatewayV2::Route").values()}
    assert routes["POST /api/v1/rum"].get("AuthorizationType", "NONE") == "NONE"   # visitors are not signed in
    fn = [f["Properties"] for f in t.find_resources("AWS::Lambda::Function").values() if "real-visitor" in f["Properties"].get("Description", "")]
    assert len(fn) == 1 and fn[0]["ReservedConcurrentExecutions"] == 5 and fn[0]["Timeout"] == 3
    tables = [x["Properties"] for x in t.find_resources("AWS::DynamoDB::Table").values() if x["Properties"].get("TimeToLiveSpecification", {}).get("AttributeName") == "exp"]
    assert len(tables) == 2   # the accounts table (rate counters) and the monitoring counters
    # the function may only add to its own table: no read, scan, delete or other table
    pol = [p["Properties"]["PolicyDocument"]["Statement"] for p in t.find_resources("AWS::IAM::Policy").values()
           if "RumFn" in json.dumps(p["Properties"].get("Roles", []))]
    acts = {a for st in pol for s in st for a in ([s["Action"]] if isinstance(s["Action"], str) else s["Action"])}
    assert acts == {"dynamodb:UpdateItem"}, acts


def test_premium_pass_off_by_default():
    t = template()
    assert not [r for r in t.to_json()["Resources"].values()
                if r["Type"] == "AWS::Lambda::Function" and "premium pass" in r["Properties"].get("Description", "")]
    assert '"premium"' not in json.dumps(t.to_json()["Outputs"]["SiteConfig"])


def test_premium_pass_least_privilege_and_jwt():
    t = template(premium="on", payments="sandbox").to_json()
    R = t["Resources"]
    [fn_id] = [k for k, r in R.items() if r["Type"] == "AWS::Lambda::Function" and "premium pass" in r["Properties"].get("Description", "")]
    role = R[fn_id]["Properties"]["Role"]["Fn::GetAtt"][0]
    pols = [r for r in R.values() if r["Type"] == "AWS::IAM::Policy" and {"Ref": role} in r["Properties"]["Roles"]]
    actions = sorted({a for p in pols for st in p["Properties"]["PolicyDocument"]["Statement"] for a in ([st["Action"]] if isinstance(st["Action"], str) else st["Action"])})
    assert actions == ["dynamodb:GetItem", "secretsmanager:GetSecretValue"]
    [route] = [r for r in R.values() if r["Type"] == "AWS::ApiGatewayV2::Route" and r["Properties"]["RouteKey"] == "POST /api/v1/premium/pass"]
    assert route["Properties"]["AuthorizationType"] == "JWT"
    assert '"premium":"on"' in json.dumps(t["Outputs"]["SiteConfig"]).replace('\\"', '"').replace(" ", "")


def test_account_deletion_may_remove_only_users_of_this_pool():
    R = template().to_json()["Resources"]
    [fn_id] = [k for k, r in R.items() if r["Type"] == "AWS::Lambda::Function" and "account API" in r["Properties"].get("Description", "")]
    role = R[fn_id]["Properties"]["Role"]["Fn::GetAtt"][0]
    sts = [st for r in R.values() if r["Type"] == "AWS::IAM::Policy" and {"Ref": role} in r["Properties"]["Roles"]
           for st in r["Properties"]["PolicyDocument"]["Statement"]]
    [cog] = [st for st in sts if "cognito" in json.dumps(st["Action"])]
    assert cog["Action"] == "cognito-idp:AdminDeleteUser"
    [pool] = [k for k, r in R.items() if r["Type"] == "AWS::Cognito::UserPool"]
    assert cog["Resource"] == {"Fn::GetAtt": [pool, "Arn"]}
    assert R[fn_id]["Properties"]["Environment"]["Variables"]["USER_POOL_ID"] == {"Ref": pool}


def test_locks_need_a_checkout():
    import pytest
    with pytest.raises(ValueError):
        template(premium="on")


def test_payments_off_by_default_and_test_mode_only_unless_live_is_switched_on():
    R = template().to_json()["Resources"]
    assert not [r for r in R.values() if r["Type"] == "AWS::Lambda::Function" and "purchases" in r["Properties"].get("Description", "")]
    t = template(payments="sandbox").to_json()
    [fn] = [r for r in t["Resources"].values() if r["Type"] == "AWS::Lambda::Function" and "purchases" in r["Properties"].get("Description", "")]
    assert "ALLOW_LIVE" not in fn["Properties"]["Environment"]["Variables"]
    routes = {r["Properties"]["RouteKey"]: r["Properties"] for r in t["Resources"].values() if r["Type"] == "AWS::ApiGatewayV2::Route"}
    assert routes["POST /v1/checkout"]["AuthorizationType"] == "JWT"
    assert routes["POST /v1/pay/webhook"].get("AuthorizationType", "NONE") == "NONE"   # Paddle's signature is checked in the function
    assert '"checkout":"paddle"' in json.dumps(t["Outputs"]["SiteConfig"]).replace('\\"', '"').replace(" ", "")
    live = template(payments="sandbox", paymentsLive="on").to_json()
    [fn] = [r for r in live["Resources"].values() if r["Type"] == "AWS::Lambda::Function" and "purchases" in r["Properties"].get("Description", "")]
    assert fn["Properties"]["Environment"]["Variables"]["ALLOW_LIVE"] == "yes"


def test_payment_problems_email_at_once():
    R = template(payments="sandbox").to_json()["Resources"]
    alarms = {r["Properties"]["AlarmDescription"][:40]: r["Properties"] for r in R.values() if r["Type"] == "AWS::CloudWatch::Alarm"}
    unapplied = [a for d, a in alarms.items() if d.startswith("A payment webhook could not be matched")]
    assert unapplied and unapplied[0]["Threshold"] == 1 and unapplied[0]["AlarmActions"]
    filters = [r["Properties"]["FilterPattern"] for r in R.values() if r["Type"] == "AWS::Logs::MetricFilter"]
    assert any("unknown_transaction" in f and "wrong_items" in f for f in filters) and any("bad_signature" in f for f in filters)


def test_every_alarm_names_its_failure_and_runbook():
    """Phase 5: latency, database and throttle alarms exist, and no two alarms share one generic description."""
    R = template(payments="sandbox", premium="on").to_json()["Resources"]
    al = [r["Properties"] for r in R.values() if r["Type"] == "AWS::CloudWatch::Alarm"]
    descs = [a["AlarmDescription"] for a in al]
    assert len(descs) == len(set(descs))
    assert all("Runbook:" in d for d in descs)
    names = " ".join(descs)
    for w in ("p95 latency", "DynamoDB throttled", "DynamoDB system errors", "Lambda Api was throttled", "Lambda Pay failed", "Lambda Premium failed"):
        assert w in names, w


def test_staging_shares_no_name_address_or_secret_with_production():
    from pathlib import Path
    ctx = json.loads((Path(__file__).resolve().parent.parent / "cdk.json").read_text())["context"]["staging"]
    t = template(**{"payments": "sandbox", "premium": "on"}, _over=ctx)
    text = json.dumps(t.to_json())
    t.has_resource_properties("AWS::Cognito::UserPool", {"UserPoolName": "learnersroom-staging-learners"})
    t.has_resource_properties("AWS::ApiGatewayV2::Api", {"Name": "learnersroom-staging-api", "CorsConfiguration": Match.object_like({"AllowOrigins": ["https://staging.learners-room.com"]})})
    t.has_resource_properties("AWS::Cognito::UserPoolClient", {"CallbackURLs": ["https://staging.learners-room.com/"]})
    t.has_resource_properties("AWS::Cognito::UserPoolDomain", {"Domain": "auth-staging.learners-room.com"})
    for name in ("google-oauth", "paddle", "premium-signing"):
        assert f"learnersroom-staging/{name}" in text and f"learnersroom/{name}" not in text
    assert "learnersroom-staging-deploy" in text and "learnersroom-github-deploy" not in text
    assert "https://learners-room.com" not in text
