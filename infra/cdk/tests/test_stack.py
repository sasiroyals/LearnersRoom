"""What the synthesized CloudFormation must and must not contain."""
import aws_cdk as cdk
from aws_cdk.assertions import Match, Template

from learnersroom_backend.stack import AccountsStack


def template():
    app = cdk.App(context={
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
