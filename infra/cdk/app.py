#!/usr/bin/env python3
"""CDK app for the Learners Room backend (accounts and progress). Deployed by infra/aws/golive.sh."""
import os
import sys

import aws_cdk as cdk

from learnersroom_backend.quota import java_runner_fits
from learnersroom_backend.stack import AccountsStack

app = cdk.App()
# "-c env=staging": the copy behind staging.learners-room.com. Same code, with the names, addresses and secrets under
# "staging" in cdk.json, so nothing it owns is shared with production.
env_name = app.node.try_get_context("env") or "production"
if env_name not in ("production", "staging"):
    sys.exit(f"env must be production or staging, not {env_name}")
if env_name == "staging":
    for key, value in app.node.try_get_context("staging").items():
        app.node.set_context(key, value)
if app.node.try_get_context("javaRunner") == "on":
    fits = java_runner_fits()
    if fits is not None and not fits[0]:
        app.node.set_context("javaRunner", "off")
        print(f"NOTE: the Java runner stays off: this AWS account may run only {fits[1]} Lambda functions at once.\n"
              f"      Ask for more (free): Service Quotas > AWS Lambda > Concurrent executions > Request increase to 1000.\n"
              f"      Once it is approved, deploy again to switch the Java runner on. Sign-in deploys now as usual.", file=sys.stderr)
AccountsStack(
    app,
    "learnersroom-staging-accounts" if env_name == "staging" else "learnersroom-accounts",
    env=cdk.Environment(account=os.environ.get("CDK_DEFAULT_ACCOUNT"), region="us-east-1"),
    description="Learners Room accounts: Sign in with Google (Cognito), progress API (API Gateway + Python Lambda), DynamoDB.",
)
app.synth()
