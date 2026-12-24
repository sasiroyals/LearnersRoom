"""The functions that read or write a learner's records find them under the same key and judge a purchase alike."""
import re
from pathlib import Path

LAMBDA = Path(__file__).resolve().parent.parent / "lambda"


def body(fn, name):
    src = (LAMBDA / fn / "handler.py").read_text()
    m = re.search(rf"^def {name}\(.*?(?=^\S)", src, re.S | re.M)
    assert m, f"{fn} has no {name}"
    return m.group(0).strip()


def test_every_function_uses_the_same_account_key():
    assert len({body(fn, "account_key") for fn in ("api", "premium", "pay", "javagate")}) == 1


def test_every_function_judges_a_purchase_the_same_way():
    assert len({body(fn, "full_access") for fn in ("api", "premium", "pay")}) == 1


def test_the_key_is_the_google_number_and_falls_back_to_cognitos_id():
    ns = {"re": re}
    exec(body("api", "account_key"), ns)
    key = ns["account_key"]
    assert key({"sub": "s", "username": "google_123"}) == "g.123" == key({"sub": "s", "cognito:username": "Google_123"})
    assert key({"sub": "s", "username": "someone_123"}) == "s" == key({"sub": "s", "username": "google_12x"})
    assert key({}) is None
