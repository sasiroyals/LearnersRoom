"""Whether this AWS account can hold the Java runner's reserved Lambda runs."""

JAVA_MIN_ACCOUNT_CONCURRENCY = 100


def java_runner_fits():
    """The Java runner reserves a few Lambda runs. A new AWS account may only run 10 Lambdas at once, and Lambda refuses
    any reservation that leaves fewer than 10 unreserved, which would fail the whole deploy (sign-in included). So with
    AWS credentials at hand, the runner is only switched on when the account allows at least 100 at once.
    Returns True, False, or None when the account cannot be read (CI synth without credentials: keep cdk.json's word)."""
    try:
        import boto3
        limit = boto3.client("lambda", region_name="us-east-1").get_account_settings()["AccountLimit"]["ConcurrentExecutions"]
    except Exception:
        return None
    return limit >= JAVA_MIN_ACCOUNT_CONCURRENCY, limit
