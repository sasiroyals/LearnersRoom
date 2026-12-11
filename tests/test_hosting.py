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
    # the list also holds the Python runner frame's behavior (Phase 2B, /assets/run/*, always there)
    cond, b, off = next(x["If"] for x in DIST["CacheBehaviors"] if "If" in x)
    assert cond == "HasAccountsApi" and off == {"Ref": "AWS::NoValue"}
    assert b["PathPattern"] == "/api/*" and b["TargetOriginId"] == "accounts-api" and b["ViewerProtocolPolicy"] == "https-only"
    assert b["CachePolicyId"] == "4135ea2d-6df8-44a3-9df3-4b5a84be39ad"            # Managed-CachingDisabled
    assert b["OriginRequestPolicyId"] == "b689b0a8-53d0-40ab-baf2-68738e2966ac"    # Managed-AllViewerExceptHostHeader
    assert "POST" in b["AllowedMethods"]


def test_edge_locations_default_to_all_as_the_owner_chose():
    """Phase 2 B8: the edge set is a parameter; the owner chose all edges, PriceClass_200 stays allowed as the way back."""
    p = DOC["Parameters"]["EdgeLocations"]
    assert p["Default"] == "PriceClass_All"  # owner chose all edges (2026-12-10)
    assert set(p["AllowedValues"]) == {"PriceClass_200", "PriceClass_All"}
    assert DIST["PriceClass"] == {"Ref": "EdgeLocations"}


def test_hashed_files_are_cached_a_year_and_the_page_is_always_checked():
    """B1 cache plan: bundles (content-hashed names) and versioned vendor folders are immutable for a year; the page
    revalidates on every visit, so a deploy reaches learners at once and unchanged tracks stay cached."""
    wf = (T.parent.parent.parent / ".github" / "workflows" / "deploy-aws.yml").read_text()
    up = wf[wf.index("- name: upload files"):]
    up = up[:up.index("\n      - name:", 10)]
    assert 'long="public, max-age=31536000, immutable"' in up
    assert 'aws s3 sync b "s3://$BUCKET/b"' in up and '--cache-control "$long"' in up.split('aws s3 sync b')[1].split("\n          #")[0]
    page = up.split('aws s3 cp index.html')[1]
    assert '--cache-control "no-cache"' in page.split("\n\n")[0]
    assert DIST["DefaultCacheBehavior"]["CachePolicyId"] == "658327ea-f89d-4fab-a63d-7e88639e58f6"   # honours those headers


def test_access_logs_are_off_and_kept_30_days_when_on():
    """Phase 2 B5: CDN logs hold IP addresses, so they are off until the owner says yes; when on, private and short-lived."""
    assert DOC["Parameters"]["EnableAccessLogs"]["Default"] == "no"
    b = DOC["Resources"]["SiteLogBucket"]
    assert b["Condition"] == "HasAccessLogs"
    assert all(b["Properties"]["PublicAccessBlockConfiguration"].values())
    assert b["Properties"]["LifecycleConfiguration"]["Rules"][0]["ExpirationInDays"] == 30
    cond, on, off = DIST["Logging"]["If"]
    assert cond == "HasAccessLogs" and off == {"Ref": "AWS::NoValue"} and on["IncludeCookies"] is False
