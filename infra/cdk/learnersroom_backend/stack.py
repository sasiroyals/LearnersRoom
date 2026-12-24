"""Learners Room accounts stack.

  learner ──▶ learners-room.com ──"Continue with Google"──▶ auth.learners-room.com (Cognito) ──▶ Google
                    │                                               │
                    │◀──────────── back with a one-time code ───────┘   (authorization code + PKCE, no secret in the site)
                    │
                    ├── Bearer token ──▶ API Gateway (checks the Cognito token) ──▶ Python Lambda ──▶ DynamoDB
                    │
                    └── /api/v1/session/* (same address, through CloudFront) ──▶ session Lambda: trades the code
                        for tokens and keeps the refresh token in an HttpOnly cookie the page cannot read

The Google client secret never appears in code, chat or CloudFormation parameters: it is read from the
Secrets Manager secret named in cdk.json (googleSecretName) when CloudFormation creates the Google provider.
"""
from pathlib import Path

import aws_cdk as cdk
from aws_cdk import (
    aws_apigatewayv2 as apigw,
    aws_apigatewayv2_authorizers as authz,
    aws_apigatewayv2_integrations as integ,
    aws_certificatemanager as acm,
    aws_cloudwatch as cw,
    aws_cloudwatch_actions as cw_actions,
    aws_cognito as cognito,
    aws_dynamodb as ddb,
    aws_ec2 as ec2,
    aws_ecr_assets as ecr_assets,
    aws_iam as iam,
    aws_lambda as lambda_,
    aws_logs as logs,
    aws_route53 as r53,
    aws_route53_targets as r53t,
    aws_sns as sns,
)
from constructs import Construct

LAMBDA_DIR = Path(__file__).resolve().parent.parent / "lambda"
REPO = Path(__file__).resolve().parents[3]


class AccountsStack(cdk.Stack):
    @property
    def availability_zones(self):
        # the Java runner's VPC uses two named zones, so synth needs no AWS lookup (and no credentials in CI)
        return [f"{self.region}a", f"{self.region}b"]

    def __init__(self, scope: Construct, cid: str, **kw) -> None:
        super().__init__(scope, cid, **kw)
        ctx = self.node.try_get_context
        domain = ctx("domain")
        auth_domain = f"{ctx('authSubdomain')}.{domain}"
        site = f"https://{ctx('siteDomain') or domain}"      # staging: staging.learners-room.com, in the same hosted zone
        prefix = ctx("namePrefix") or "learnersroom"

        zone = r53.HostedZone.from_lookup(self, "Zone", domain_name=domain)
        google = cdk.SecretValue.secrets_manager(ctx("googleSecretName"), json_field="client_secret")
        google_id = cdk.SecretValue.secrets_manager(ctx("googleSecretName"), json_field="client_id").unsafe_unwrap()

        # ---------- who the learners are ----------
        presignup = lambda_.Function(
            self, "PreSignUp",
            runtime=lambda_.Runtime.PYTHON_3_13, architecture=lambda_.Architecture.ARM_64,
            handler="handler.handler",
            code=lambda_.Code.from_asset(str(LAMBDA_DIR / "presignup")),
            timeout=cdk.Duration.seconds(5),
            log_group=logs.LogGroup(self, "PreSignUpLogs", retention=logs.RetentionDays.ONE_MONTH),
            description="Refuses sign-ups that do not come through Continue with Google",
        )
        pool = cognito.UserPool(
            self, "Learners",
            user_pool_name=f"{prefix}-learners",
            feature_plan=cognito.FeaturePlan.LITE,          # first 10,000 monthly users free
            self_sign_up_enabled=True,                       # needed for Google sign-ups; PreSignUp refuses the rest
            standard_attributes=cognito.StandardAttributes(
                email=cognito.StandardAttribute(required=False, mutable=True),
                fullname=cognito.StandardAttribute(required=False, mutable=True),
                profile_picture=cognito.StandardAttribute(required=False, mutable=True),
            ),
            account_recovery=cognito.AccountRecovery.NONE,
            lambda_triggers=cognito.UserPoolTriggers(pre_sign_up=presignup),
            deletion_protection=True,
            removal_policy=cdk.RemovalPolicy.RETAIN,
        )
        google_idp = cognito.UserPoolIdentityProviderGoogle(
            self, "Google",
            user_pool=pool,
            client_id=google_id,
            client_secret_value=google,
            scopes=["openid", "email", "profile"],
            attribute_mapping=cognito.AttributeMapping(
                email=cognito.ProviderAttribute.GOOGLE_EMAIL,
                email_verified=cognito.ProviderAttribute.other("email_verified"),
                fullname=cognito.ProviderAttribute.GOOGLE_NAME,
                profile_picture=cognito.ProviderAttribute.GOOGLE_PICTURE,
            ),
        )
        client = pool.add_client(
            "Site",
            user_pool_client_name="learners-room-site",
            generate_secret=False,                            # a public web page cannot keep a secret: PKCE instead
            auth_flows=cognito.AuthFlow(user=False, user_password=False, user_srp=False, admin_user_password=False, custom=False),
            o_auth=cognito.OAuthSettings(
                flows=cognito.OAuthFlows(authorization_code_grant=True),
                scopes=[cognito.OAuthScope.OPENID, cognito.OAuthScope.EMAIL, cognito.OAuthScope.PROFILE],
                callback_urls=[site + "/"],
                logout_urls=[site + "/"],
            ),
            supported_identity_providers=[cognito.UserPoolClientIdentityProvider.GOOGLE],
            access_token_validity=cdk.Duration.hours(1),
            id_token_validity=cdk.Duration.hours(1),
            refresh_token_validity=cdk.Duration.days(90),
            enable_token_revocation=True,
            prevent_user_existence_errors=True,
        )
        client.node.add_dependency(google_idp)

        # auth.learners-room.com: Google's consent screen then names learners-room.com, not amazoncognito.com
        cert = acm.Certificate(self, "AuthCert", domain_name=auth_domain, validation=acm.CertificateValidation.from_dns(zone))
        pool_domain = pool.add_domain(
            "Domain",
            custom_domain=cognito.CustomDomainOptions(domain_name=auth_domain, certificate=cert),
            managed_login_version=cognito.ManagedLoginVersion.CLASSIC_HOSTED_UI,
        )
        for rtype, cls in (("A", r53.ARecord), ("AAAA", r53.AaaaRecord)):
            cls(self, f"Auth{rtype}", zone=zone, record_name=auth_domain,
                target=r53.RecordTarget.from_alias(r53t.UserPoolDomainTarget(pool_domain)))

        # Purchases made with Paddle's test cards open lessons only while payments are in test mode; once live payments
        # are on, those records count for nothing (lambda/*/handler.py full_access).
        test_mode = {"TEST_PURCHASES": "yes"} if ctx("payments") == "sandbox" and ctx("paymentsLive") != "on" else {}

        # ---------- what they have done ----------
        table = ddb.Table(
            self, "Learners Table",
            partition_key=ddb.Attribute(name="pk", type=ddb.AttributeType.STRING),
            sort_key=ddb.Attribute(name="sk", type=ddb.AttributeType.STRING),
            billing_mode=ddb.BillingMode.PAY_PER_REQUEST,
            time_to_live_attribute="exp",          # the per-learner rate counters (RATE#...) delete themselves
            point_in_time_recovery_specification=ddb.PointInTimeRecoverySpecification(point_in_time_recovery_enabled=True),
            deletion_protection=True,
            removal_policy=cdk.RemovalPolicy.RETAIN,
        )
        api_fn = lambda_.Function(
            self, "Api",
            runtime=lambda_.Runtime.PYTHON_3_13, architecture=lambda_.Architecture.ARM_64,
            handler="handler.handler",
            code=lambda_.Code.from_asset(str(LAMBDA_DIR / "api")),
            memory_size=256,
            timeout=cdk.Duration.seconds(10),
            # per-learner limits (LR-SEC-005): requests a minute, progress items written a minute and a day
            environment={"TABLE": table.table_name, "PER_MINUTE": "120", "ITEMS_PER_MINUTE": "2000", "ITEMS_PER_DAY": "20000",
                         "USER_POOL_ID": pool.user_pool_id, **test_mode},   # DELETE /v1/me removes the learner's sign-in too
            log_group=logs.LogGroup(self, "ApiLogs", retention=logs.RetentionDays.ONE_MONTH),
            description="Learners Room account API: /me, /progress, /export and account deletion",
        )
        table.grant(api_fn, "dynamodb:Query", "dynamodb:GetItem", "dynamodb:BatchWriteItem", "dynamodb:PutItem", "dynamodb:UpdateItem")
        # account deletion (DELETE /v1/me): the learner's own Cognito user, this pool only
        api_fn.add_to_role_policy(iam.PolicyStatement(actions=["cognito-idp:AdminDeleteUser"], resources=[pool.user_pool_arn]))

        jwt = authz.HttpJwtAuthorizer(
            "Cognito",
            jwt_issuer=f"https://cognito-idp.{self.region}.amazonaws.com/{pool.user_pool_id}",
            jwt_audience=[client.user_pool_client_id],
        )
        api = apigw.HttpApi(
            self, "Http",
            api_name=f"{prefix}-api",
            create_default_stage=False,
            cors_preflight=apigw.CorsPreflightOptions(
                allow_origins=[site],
                allow_methods=[apigw.CorsHttpMethod.GET, apigw.CorsHttpMethod.PUT, apigw.CorsHttpMethod.POST, apigw.CorsHttpMethod.DELETE],
                allow_headers=["authorization", "content-type"],
                max_age=cdk.Duration.minutes(10),
            ),
        )
        apigw.HttpStage(
            self, "Live", http_api=api, stage_name="$default", auto_deploy=True,
            throttle=apigw.ThrottleSettings(rate_limit=50, burst_limit=100),   # caps cost if someone floods it
        )
        to_fn = integ.HttpLambdaIntegration("Fn", api_fn)
        for method, path in ((apigw.HttpMethod.GET, "/v1/me"), (apigw.HttpMethod.GET, "/v1/progress"), (apigw.HttpMethod.PUT, "/v1/progress"),
                             (apigw.HttpMethod.GET, "/v1/export"), (apigw.HttpMethod.DELETE, "/v1/me")):
            api.add_routes(path=path, methods=[method], integration=to_fn, authorizer=jwt)

        # ---------- the sign-in session (LR-SEC-003): the refresh token lives in an HttpOnly cookie ----------
        # CloudFront serves https://<site>/api/* from this API (learnersroom-hosting.yaml and -staging.yaml, parameter
        # AccountsApiDomain), so the cookie is first-party and the page's scripts never see the refresh token.
        session_fn = lambda_.Function(
            self, "Session",
            runtime=lambda_.Runtime.PYTHON_3_13, architecture=lambda_.Architecture.ARM_64,
            handler="handler.handler",
            code=lambda_.Code.from_asset(str(LAMBDA_DIR / "session")),
            memory_size=128,
            timeout=cdk.Duration.seconds(10),
            environment={"SITE": site, "COGNITO": f"https://{auth_domain}", "CLIENT_ID": client.user_pool_client_id, "REFRESH_DAYS": "90"},
            log_group=logs.LogGroup(self, "SessionLogs", retention=logs.RetentionDays.ONE_MONTH),
            description="Learners Room sign-in session: code exchange, refresh and sign-out with an HttpOnly cookie",
        )
        to_session = integ.HttpLambdaIntegration("SessionFn", session_fn)
        for path in ("/api/v1/session/start", "/api/v1/session/refresh", "/api/v1/session/end"):
            api.add_routes(path=path, methods=[apigw.HttpMethod.POST], integration=to_session)   # no JWT: the cookie is the credential

        # ---------- real-visitor monitoring (Phase 2 B5): the owner chose our own endpoint (2026-12-10) ----------
        # Off until cdk.json says "monitor": "on", which needs the owner's go and a privacy notice
        # (docs/phase2/monitoring.md). Counters only, in a table of their own that keeps nothing about a learner;
        # at most 5 copies run at once, so a flood cannot cost more than the stage throttle allows.
        rum_fn = None
        if ctx("monitor") == "on":
            rum_table = ddb.Table(
                self, "Rum",
                partition_key=ddb.Attribute(name="pk", type=ddb.AttributeType.STRING),
                sort_key=ddb.Attribute(name="sk", type=ddb.AttributeType.STRING),
                billing_mode=ddb.BillingMode.PAY_PER_REQUEST,
                time_to_live_attribute="exp",          # counters expire after 13 months
                removal_policy=cdk.RemovalPolicy.DESTROY,   # aggregates only: nothing a learner would lose
            )
            rum_fn = lambda_.Function(
                self, "RumFn",
                runtime=lambda_.Runtime.PYTHON_3_13, architecture=lambda_.Architecture.ARM_64,
                handler="handler.handler",
                code=lambda_.Code.from_asset(str(LAMBDA_DIR / "rum")),
                memory_size=128,
                timeout=cdk.Duration.seconds(3),
                reserved_concurrent_executions=5,
                environment={"TABLE": rum_table.table_name},
                log_group=logs.LogGroup(self, "RumLogs", retention=logs.RetentionDays.ONE_WEEK),
                description="Learners Room real-visitor timings and errors: adds to daily counters, keeps no report",
            )
            rum_table.grant(rum_fn, "dynamodb:UpdateItem")
            api.add_routes(path="/api/v1/rum", methods=[apigw.HttpMethod.POST], integration=integ.HttpLambdaIntegration("RumInt", rum_fn))
            cdk.CfnOutput(self, "MonitorEndpoint", value="/api/v1/rum",
                          description='config/monitor.json: {"endpoint": "/api/v1/rum", "sample": 0.1}, once the owner says go')

        # ---------- Java answers for Important 150 (infra/java-runner) ----------
        # Off until cdk.json says "javaRunner": "on": it costs money per run, so it needs the owner's yes.
        # The student's code is untrusted, so the function has no network route out (an isolated VPC with no NAT and a
        # security group with no rules), a role that can only write logs, and at most javaConcurrency copies at once.
        java_fn = None
        if ctx("javaRunner") == "on":
            vpc = ec2.Vpc(
                self, "JavaVpc", max_azs=2, nat_gateways=0,
                subnet_configuration=[ec2.SubnetConfiguration(name="isolated", subnet_type=ec2.SubnetType.PRIVATE_ISOLATED, cidr_mask=24)],
            )
            closed = ec2.SecurityGroup(self, "JavaClosed", vpc=vpc, allow_all_outbound=False,
                                       description="Java runner: nothing in, nothing out")
            java_fn = lambda_.DockerImageFunction(
                self, "JavaRunner",
                code=lambda_.DockerImageCode.from_image_asset(
                    str(REPO), file="infra/java-runner/Dockerfile", platform=ecr_assets.Platform.LINUX_AMD64,   # CloudShell builds it natively
                    ignore_mode=cdk.IgnoreMode.DOCKER,
                    exclude=["*", "!infra/java-runner/", "!tests/java/judge/", "!src/judge/harness.py"],
                ),
                architecture=lambda_.Architecture.X86_64,
                memory_size=2048,                       # javac, the debugger and the program each start a JVM
                timeout=cdk.Duration.seconds(30),
                reserved_concurrent_executions=int(ctx("javaConcurrency") or 3),
                vpc=vpc, vpc_subnets=ec2.SubnetSelection(subnet_type=ec2.SubnetType.PRIVATE_ISOLATED), security_groups=[closed],
                log_group=logs.LogGroup(self, "JavaLogs", retention=logs.RetentionDays.TWO_WEEKS),
                description="Learners Room Java runner: compile, judge and record Important 150 answers",
            )
            # Learners reach the runner only through a small function that counts their runs (a day's worth and a minute's
            # worth each), because the runner itself, which executes their code, must not see the table.
            gate_fn = lambda_.Function(
                self, "JavaGate",
                runtime=lambda_.Runtime.PYTHON_3_13, architecture=lambda_.Architecture.ARM_64,
                handler="handler.handler",
                code=lambda_.Code.from_asset(str(LAMBDA_DIR / "javagate")),
                memory_size=256,
                timeout=cdk.Duration.seconds(30),
                environment={"TABLE": table.table_name, "RUNNER": java_fn.function_name,
                             "JAVA_PER_DAY": str(ctx("javaPerDay") or 150), "JAVA_PER_MINUTE": str(ctx("javaPerMinute") or 10)},
                log_group=logs.LogGroup(self, "JavaGateLogs", retention=logs.RetentionDays.ONE_MONTH),
                description="Learners Room Java runs: counts each learner's runs, then calls the Java runner",
            )
            table.grant(gate_fn, "dynamodb:UpdateItem")
            java_fn.grant_invoke(gate_fn)
            to_java = integ.HttpLambdaIntegration("Java", gate_fn)
            for path in ("/v1/java/judge", "/v1/java/trace"):
                api.add_routes(path=path, methods=[apigw.HttpMethod.POST], integration=to_java, authorizer=jwt)

        # ---------- the premium pass (LR-SEC-004): the Full Access cookie for /p/* ----------
        # Off until cdk.json says "premium": "on". Then the owner has made the signing key pair, put the private half in
        # Secrets Manager (premiumSecretName, {"private_key_pem", "key_id"}) and the public half in the hosting stack
        # (PremiumPublicKeyPem): infra/aws/README.md, "Premium lessons". Only this function can read that secret, and it
        # can only read purchase records (GetItem), never write them.
        premium_fn = None
        if ctx("premium") == "on":
            secret_name = ctx("premiumSecretName") or f"{prefix}/premium-signing"
            premium_fn = lambda_.Function(
                self, "Premium",
                runtime=lambda_.Runtime.PYTHON_3_13, architecture=lambda_.Architecture.ARM_64,
                handler="handler.handler",
                code=lambda_.Code.from_asset(str(LAMBDA_DIR / "premium")),
                memory_size=256,
                timeout=cdk.Duration.seconds(5),
                environment={"TABLE": table.table_name, "SITE": site, "SECRET": secret_name, "PASS_SECONDS": "3600", **test_mode},
                log_group=logs.LogGroup(self, "PremiumLogs", retention=logs.RetentionDays.ONE_MONTH),
                description="Learners Room premium pass: signs the Full Access cookie for /p/* after checking the purchase record",
            )
            table.grant(premium_fn, "dynamodb:GetItem")
            premium_fn.add_to_role_policy(iam.PolicyStatement(
                actions=["secretsmanager:GetSecretValue"],
                resources=[f"arn:aws:secretsmanager:{self.region}:{self.account}:secret:{secret_name}-??????"]))
            api.add_routes(path="/api/v1/premium/pass", methods=[apigw.HttpMethod.POST],
                           integration=integ.HttpLambdaIntegration("PremiumInt", premium_fn), authorizer=jwt)

        # ---------- purchases (Full Access, one-time) through Paddle, test mode ----------
        # Off until cdk.json says "payments": "sandbox". The owner has a Paddle sandbox account and has put its keys in
        # Secrets Manager (paymentsSecretName: {"api_key", "webhook_secret", "client_token", "price_id",
        # "environment": "sandbox"}). Live payments also need "paymentsLive": "on" (the owner's explicit go); without it
        # the function refuses a live secret. Only the webhook (signed by Paddle) writes purchase records.
        pay_fn = None
        if ctx("payments") == "sandbox":
            pay_secret = ctx("paymentsSecretName") or f"{prefix}/paddle"
            pay_fn = lambda_.Function(
                self, "Pay",
                runtime=lambda_.Runtime.PYTHON_3_13, architecture=lambda_.Architecture.ARM_64,
                handler="handler.handler",
                code=lambda_.Code.from_asset(str(LAMBDA_DIR / "pay")),
                memory_size=256,
                timeout=cdk.Duration.seconds(10),
                environment={"TABLE": table.table_name, "SECRET": pay_secret, "SIGNATURE_TOLERANCE": "30", "CHECKOUTS_PER_HOUR": "10", **test_mode,
                             **({"ALLOW_LIVE": "yes"} if ctx("paymentsLive") == "on" else {})},
                log_group=logs.LogGroup(self, "PayLogs", retention=logs.RetentionDays.ONE_YEAR),
                description="Learners Room purchases: server-made Paddle checkout and signed webhooks write the purchase record",
            )
            table.grant(pay_fn, "dynamodb:GetItem", "dynamodb:PutItem", "dynamodb:UpdateItem", "dynamodb:DeleteItem")
            pay_fn.add_to_role_policy(iam.PolicyStatement(
                actions=["secretsmanager:GetSecretValue"],
                resources=[f"arn:aws:secretsmanager:{self.region}:{self.account}:secret:{pay_secret}-??????"]))
            to_pay = integ.HttpLambdaIntegration("PayInt", pay_fn)
            api.add_routes(path="/v1/checkout", methods=[apigw.HttpMethod.POST], integration=to_pay, authorizer=jwt)
            # Paddle calls this one; the function checks the Paddle-Signature header (HMAC with the webhook secret)
            api.add_routes(path="/v1/pay/webhook", methods=[apigw.HttpMethod.POST], integration=to_pay)
            # a payment that could not be applied (someone paid but has no access) or forged webhooks: an email at once
            pay_logs = pay_fn.log_group
            for name, words, threshold, why in (
                    ("PayUnapplied", '"unknown_transaction" || "wrong_items"', 1, "A payment webhook could not be matched to a checkout made by the site: someone may have paid without getting Full Access. Runbook: payments."),
                    ("PayBadSignatures", '"bad_signature"', 5, "Payment webhooks with a wrong signature: the webhook secret may have changed, or someone is sending forged events. Runbook: payments.")):
                mf = logs.MetricFilter(self, name + "Filter", log_group=pay_logs, metric_namespace="LearnersRoom",
                                       metric_name=name, filter_pattern=logs.FilterPattern.any_term(*[w.strip('" ') for w in words.split("||")]),
                                       metric_value="1")
                a = cw.Alarm(self, name, metric=mf.metric(period=cdk.Duration.minutes(5), statistic="Sum"), threshold=threshold,
                             comparison_operator=cw.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD, evaluation_periods=1,
                             treat_missing_data=cw.TreatMissingData.NOT_BREACHING, alarm_description=why)
                a.add_alarm_action(cw_actions.SnsAction(sns.Topic.from_topic_arn(self, name + "Topic", f"arn:aws:sns:{self.region}:{self.account}:{ctx('alertTopicName')}")))
            cdk.CfnOutput(self, "PaddleWebhookURL", value=api.api_endpoint + "/v1/pay/webhook",
                          description="Paddle > Developer tools > Notifications > New destination (transaction.completed, adjustment.created, adjustment.updated)")
        if premium_fn and not pay_fn:
            raise ValueError('"premium": "on" needs "payments" too: with the lessons locked and no checkout nobody could open them')

        # ---------- someone is told when it breaks ----------
        topic = sns.Topic.from_topic_arn(self, "Alerts", f"arn:aws:sns:{self.region}:{self.account}:{ctx('alertTopicName')}")
        # Phase 5: each alarm says what is failing and which runbook section to open (docs/production-readiness/
        # operations-runbook.md); latency, database and throttling alarms added. Thresholds: 5 in 5 minutes for errors
        # (one bad request is not an incident), p95 latency over 3 s for 15 minutes, any throttled database request.
        five = cdk.Duration.minutes(5)
        fns = [("Api", api_fn, "progress saving and account data")] + ([("Premium", premium_fn, "opening premium lessons")] if premium_fn else []) + (
            [("Pay", pay_fn, "checkout and payment webhooks")] if pay_fn else []) + ([("Java", java_fn, "running Java"), ("JavaGate", gate_fn, "starting Java runs")] if java_fn else [])
        checks = [("Api5xx", api.metric_server_error(period=five), 5, 1, "The account API returned 5 or more server errors in 5 minutes: sign-in, progress saving or Full Access may be failing. Runbook: API errors."),
                  ("ApiLatency", api.metric_latency(period=five, statistic="p95"), 3000, 3, "Account API p95 latency over 3 s for 15 minutes. Runbook: API errors."),
                  ("TableThrottles", table.metric_throttled_requests_for_operations(period=five, operations=[ddb.Operation.GET_ITEM, ddb.Operation.PUT_ITEM, ddb.Operation.QUERY, ddb.Operation.DELETE_ITEM, ddb.Operation.UPDATE_ITEM, ddb.Operation.BATCH_WRITE_ITEM]), 1, 1, "DynamoDB throttled requests on the learners table. Runbook: database."),
                  ("TableErrors", table.metric_system_errors_for_operations(period=five, operations=[ddb.Operation.GET_ITEM, ddb.Operation.PUT_ITEM, ddb.Operation.QUERY, ddb.Operation.DELETE_ITEM, ddb.Operation.UPDATE_ITEM, ddb.Operation.BATCH_WRITE_ITEM]), 1, 1, "DynamoDB system errors on the learners table. Runbook: database.")]
        for name, fn, what in fns:
            checks.append((name + "Errors", fn.metric_errors(period=five), 5, 1, f"Lambda {name} failed 5 or more times in 5 minutes: {what} may be failing. Runbook: API errors."))
            checks.append((name + "Throttles", fn.metric_throttles(period=five), 1, 1, f"Lambda {name} was throttled (concurrency limit): {what} is being refused. Runbook: quotas."))
        for name, metric, threshold, periods, why in checks:
            alarm = cw.Alarm(self, name, metric=metric, threshold=threshold, evaluation_periods=periods,
                             comparison_operator=cw.ComparisonOperator.GREATER_THAN_OR_EQUAL_TO_THRESHOLD,
                             treat_missing_data=cw.TreatMissingData.NOT_BREACHING, alarm_description=why)
            alarm.add_alarm_action(cw_actions.SnsAction(topic))

        # ---------- the site deploy reads these outputs and publishes /config/accounts.json ----------
        deploy_role = iam.Role.from_role_name(self, "DeployRole", ctx("deployRoleName"))
        iam.Policy(self, "DeployReadsAccounts", roles=[deploy_role], statements=[
            iam.PolicyStatement(actions=["cloudformation:DescribeStacks"], resources=[self.stack_id]),
        ])

        config = cdk.Fn.to_json_string({
            "site": site,
            "authDomain": auth_domain,
            "clientId": client.user_pool_client_id,
            "api": api.api_endpoint,
            "session": "/api/v1/session",
            **({"java": "on"} if java_fn else {}),
            **({"premium": "on"} if premium_fn else {}),
            **({"checkout": "paddle"} if pay_fn else {}),
        })
        cdk.CfnOutput(self, "SiteConfig", value=config, description="Published by the site deploy as /config/accounts.json")
        cdk.CfnOutput(self, "GoogleRedirectURI", value=f"https://{auth_domain}/oauth2/idpresponse",
                      description="Google Cloud > Clients > Authorized redirect URIs")
        cdk.CfnOutput(self, "ApiOriginDomain", value=cdk.Fn.select(2, cdk.Fn.split("/", api.api_endpoint)),
                      description="learnersroom-hosting parameter AccountsApiDomain: CloudFront sends /api/* here")
        cdk.CfnOutput(self, "UserPoolId", value=pool.user_pool_id)
        cdk.CfnOutput(self, "TableName", value=table.table_name)
