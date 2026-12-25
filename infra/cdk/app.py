#!/usr/bin/env python3
"""CDK app for the Learners Room backend (accounts and progress). Deployed by infra/aws/golive.sh."""
import os
import sys

import aws_cdk as cdk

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
AccountsStack(
    app,
    "learnersroom-staging-accounts" if env_name == "staging" else "learnersroom-accounts",
    env=cdk.Environment(account=os.environ.get("CDK_DEFAULT_ACCOUNT"), region="us-east-1"),
    description="Learners Room accounts: Sign in with Google (Cognito), progress API (API Gateway + Python Lambda), DynamoDB.",
)
app.synth()
