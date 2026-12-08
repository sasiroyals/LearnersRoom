"""app.py keeps the Java runner off on an account too small for its reserved runs, so sign-in still deploys."""
import sys
import types

from learnersroom_backend import quota as app


def fake_boto(limit):
    client = types.SimpleNamespace(get_account_settings=lambda: {"AccountLimit": {"ConcurrentExecutions": limit}})
    return types.SimpleNamespace(client=lambda *a, **k: client)


def test_new_accounts_with_10_runs_keep_the_runner_off(monkeypatch):
    monkeypatch.setitem(sys.modules, "boto3", fake_boto(10))
    assert app.java_runner_fits() == (False, 10)
    monkeypatch.setitem(sys.modules, "boto3", fake_boto(1000))
    assert app.java_runner_fits() == (True, 1000)


def test_without_credentials_cdk_json_decides(monkeypatch):

    def boom(*a, **k):
        raise RuntimeError("no credentials")
    monkeypatch.setitem(sys.modules, "boto3", types.SimpleNamespace(client=boom))
    assert app.java_runner_fits() is None
