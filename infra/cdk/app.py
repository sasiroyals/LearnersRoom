#!/usr/bin/env python3
"""CDK app for the Learners Room backend (accounts and progress). Deploy steps: ../aws/README.md, "Sign in with Google"."""
import os

import aws_cdk as cdk

from learnersroom_backend.stack import AccountsStack

app = cdk.App()
AccountsStack(
    app,
    "learnersroom-accounts",
    env=cdk.Environment(account=os.environ.get("CDK_DEFAULT_ACCOUNT"), region="us-east-1"),
    description="Learners Room accounts: Sign in with Google (Cognito), progress API (API Gateway + Python Lambda), DynamoDB.",
)
app.synth()
