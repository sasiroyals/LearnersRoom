"""The hosting template's security switches (LR-SEC-003, LR-SEC-005): off by default, and right when on."""
from pathlib import Path

import yaml

T = Path(__file__).resolve().parent.parent / "infra" / "aws" / "learnersroom-hosting.yaml"


class Loader(yaml.SafeLoader):
    pass


def _tag(loader, suffix, node):
    if isinstance(node, yaml.ScalarNode):
        return {suffix: loader.construct_scalar(node)}
    if isinstance(node, yaml.SequenceNode):
        return {suffix: loader.construct_sequence(node, deep=True)}
    return {suffix: loader.construct_mapping(node, deep=True)}


Loader.add_multi_constructor("!", _tag)
DOC = yaml.load(T.read_text(), Loader=Loader)
DIST = DOC["Resources"]["SiteDistribution"]["Properties"]["DistributionConfig"]


def test_waf_costs_money_so_it_is_off_unless_switched_on():
    assert DOC["Parameters"]["EnableWaf"]["Default"] == "no"
    waf = DOC["Resources"]["SiteWaf"]
    assert waf["Condition"] == "HasWaf" and waf["Properties"]["Scope"] == "CLOUDFRONT"
    rules = {r["Name"]: r for r in waf["Properties"]["Rules"]}
    assert rules["sign-in-per-address"]["Statement"]["RateBasedStatement"]["ScopeDownStatement"]["ByteMatchStatement"]["SearchString"] == "/api/"
    assert all(r["Action"] == {"Block": {}} for r in rules.values())
    assert DIST["WebACLId"] == {"If": ["HasWaf", {"GetAtt": "SiteWaf.Arn"}, {"Ref": "AWS::NoValue"}]}


def test_the_sign_in_route_is_never_cached_and_passes_cookies():
    assert DOC["Parameters"]["AccountsApiDomain"]["Default"] == ""
    cond, on, off = DIST["CacheBehaviors"]["If"]
    assert cond == "HasAccountsApi" and off == {"Ref": "AWS::NoValue"}
    b = on[0]
    assert b["PathPattern"] == "/api/*" and b["TargetOriginId"] == "accounts-api" and b["ViewerProtocolPolicy"] == "https-only"
    assert b["CachePolicyId"] == "4135ea2d-6df8-44a3-9df3-4b5a84be39ad"            # Managed-CachingDisabled
    assert b["OriginRequestPolicyId"] == "b689b0a8-53d0-40ab-baf2-68738e2966ac"    # Managed-AllViewerExceptHostHeader
    assert "POST" in b["AllowedMethods"]
