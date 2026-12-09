"""Every storage key the site writes belongs to someone (audit finding LR-DATA-001).

src/js/00b-learner.js lists the browser's own keys (LR_KEYS.device); every other lr./cs. key is a learner's and is
parked when the learner signs out. This test reads every key the source names and checks that each one is either a
device key or listed as a learner's (synced to a Google account, or kept in this browser only), so a new module's
keys are a deliberate choice; and that the account API accepts exactly the synced list.
"""
import ast
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "src" / "js"


def lists():
    text = (SRC / "00b-learner.js").read_text()
    block = text[text.index("const LR_KEYS = {"):text.index("};", text.index("const LR_KEYS = {"))]
    out = {}
    for name in ("device", "sync", "local"):
        m = re.search(name + r":\s*\[([^\]]*)\]", block)
        out[name] = re.findall(r"'([^']+)'", m.group(1))
    return out


def covered(key, prefixes):
    return any(key == p or key.startswith(p + ".") for p in prefixes)


def source_keys():
    keys = set()
    for path in sorted(SRC.glob("*.js")) + [ROOT / "src" / "index.html"]:
        for m in re.finditer(r"""['"`]((?:lr|cs)\.[a-zA-Z0-9_]+(?:\.[a-zA-Z0-9_~]+)*)""", path.read_text()):
            keys.add(m.group(1))
    return keys


def test_every_key_in_the_source_is_a_device_key_or_a_learners_key():
    L = lists()
    learner = L["sync"] + L["local"]
    unknown = sorted(k for k in source_keys() if not covered(k, L["device"]) and not covered(k, learner))
    assert not unknown, f"keys not listed in LR_KEYS (src/js/00b-learner.js): {unknown}"


def test_no_prefix_is_both_device_and_learner():
    L = lists()
    both = [p for p in L["device"] if covered(p, L["sync"] + L["local"])] + [p for p in L["sync"] + L["local"] if covered(p, L["device"])]
    assert not both, both
    assert not set(L["sync"]) & set(L["local"])


def test_tony_and_the_interview_in_progress_stay_in_the_browser():
    L = lists()
    assert "lr.tony" in L["local"] and "lr.cx" in L["local"]
    assert not covered("lr.tony.chats", L["sync"])


def test_the_account_api_accepts_exactly_the_synced_keys():
    tree = ast.parse((ROOT / "infra" / "cdk" / "lambda" / "api" / "handler.py").read_text())
    api = next(ast.literal_eval(n.value) for n in tree.body if isinstance(n, ast.Assign) and getattr(n.targets[0], "id", "") == "SYNC_PREFIXES")
    assert list(api) == lists()["sync"]


def test_every_module_writes_under_a_learner_prefix():
    keys = source_keys()
    L = lists()
    for module in ("lr.sql", "lr.nosql", "lr.ml", "lr.llm", "lr.tony"):
        assert any(k.startswith(module) for k in keys), module
        assert covered(module, L["sync"] + L["local"]), module
