"""What the synthesized CloudFormation must and must not contain."""
import aws_cdk as cdk
from aws_cdk.assertions import Match, Template

from learnersroom_backend.stack import AccountsStack


def template(**extra):
    app = cdk.App(context={**extra, 
        "domain": "learners-room.com", "authSubdomain": "auth", "googleSecretName": "learnersroom/google-oauth",
        "deployRoleName": "learnersroom-github-deploy", "alertTopicName": "learnersroom-alerts",
        "hosted-zone:account=123456789012:domainName=learners-room.com:region=us-east-1":
            {"Id": "/hostedzone/Z0123456789ABC", "Name": "learners-room.com."},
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


def test_every_route_needs_a_signed_in_learner():
    t = template()
    routes = t.find_resources("AWS::ApiGatewayV2::Route")
    assert {r["Properties"]["RouteKey"] for r in routes.values()} == {"GET /v1/me", "GET /v1/progress", "PUT /v1/progress"}
    assert all(r["Properties"]["AuthorizationType"] == "JWT" for r in routes.values())


def test_learner_data_survives_stack_deletion():
    t = template()
    t.has_resource("AWS::DynamoDB::Table", {"DeletionPolicy": "Retain"})
    t.has_resource("AWS::Cognito::UserPool", {"DeletionPolicy": "Retain"})
    t.has_resource_properties("AWS::Cognito::UserPool", {"UserPoolTier": "LITE", "DeletionProtection": "ACTIVE"})


def test_java_runner_is_off_unless_switched_on():
    t = template()
    assert not t.find_resources("AWS::Lambda::Function", {"Properties": {"PackageType": "Image"}})
    assert not t.find_resources("AWS::EC2::VPC")


def test_java_runner_has_no_way_out_and_only_signed_in_learners_reach_it():
    t = template(javaRunner="on")
    fns = t.find_resources("AWS::Lambda::Function", {"Properties": {"PackageType": "Image"}})
    assert len(fns) == 1
    fn = next(iter(fns.values()))["Properties"]
    assert fn["ReservedConcurrentExecutions"] == 3
    assert fn["Timeout"] == 30 and fn["VpcConfig"]
    assert not t.find_resources("AWS::EC2::NatGateway") and not t.find_resources("AWS::EC2::InternetGateway")
    for sg in t.find_resources("AWS::EC2::SecurityGroup").values():
        assert "SecurityGroupIngress" not in sg["Properties"]
        assert all(e.get("CidrIp") == "255.255.255.255/32" for e in sg["Properties"].get("SecurityGroupEgress", []))  # CDK's "no egress" rule
    routes = t.find_resources("AWS::ApiGatewayV2::Route")
    keys = {r["Properties"]["RouteKey"] for r in routes.values()}
    assert {"POST /v1/java/judge", "POST /v1/java/trace"} <= keys
    assert all(r["Properties"]["AuthorizationType"] == "JWT" for r in routes.values())
    # its role may only write logs and attach to its isolated subnets: two AWS managed policies, nothing of ours
    role = [k for k in t.find_resources("AWS::IAM::Role") if k.startswith("JavaRunnerServiceRole")][0]
    managed = str(t.find_resources("AWS::IAM::Role")[role]["Properties"]["ManagedPolicyArns"])
    assert "AWSLambdaBasicExecutionRole" in managed and "AWSLambdaVPCAccessExecutionRole" in managed
    assert not any(role in str(p["Properties"]["Roles"]) for p in t.find_resources("AWS::IAM::Policy").values())
