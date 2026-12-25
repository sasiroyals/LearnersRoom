"""Security headers and the report-only content policy (Phase 2 B4, rest of LR-SEC-003).

The policy lives in the hosting templates; the page it guards comes from build.py. These tests keep the two in
step: every script the built page runs inline is allowed by its hash, nothing else runs inline, no report address
is named (collecting reports needs the owner's approval), and the deploy workflow checks the live headers.
"""
import base64
import hashlib
import re
from pathlib import Path

import yaml

ROOT = Path(__file__).resolve().parent.parent
HOSTING = ROOT / "infra" / "aws" / "learnersroom-hosting.yaml"
STAGING = ROOT / "infra" / "aws" / "learnersroom-staging.yaml"
DEPLOY = ROOT / ".github" / "workflows" / "deploy-aws.yml"


class Loader(yaml.SafeLoader):
    pass


def _tag(loader, suffix, node):
    if isinstance(node, yaml.ScalarNode):
        return {suffix: loader.construct_scalar(node)}
    if isinstance(node, yaml.SequenceNode):
        return {suffix: loader.construct_sequence(node, deep=True)}
    return {suffix: loader.construct_mapping(node, deep=True)}


Loader.add_multi_constructor("!", _tag)


def load(p):
    return yaml.load(p.read_text(), Loader=Loader)


def items(policy):
    return {i["Header"].lower(): i["Value"] for i in policy["Properties"]["ResponseHeadersPolicyConfig"]["CustomHeadersConfig"]["Items"]}


def directives(csp):
    out = {}
    for part in csp.split(";"):
        words = part.split()
        if words:
            out[words[0]] = words[1:]
    return out


HOST = load(HOSTING)
SITE = HOST["Resources"]["SiteHeaders"]
SITE_ITEMS = items(SITE)
CSP_IF = SITE_ITEMS["content-security-policy-report-only"]["If"]
CSP_API = CSP_IF[1]["Sub"]          # with the accounts API switched on
CSP = CSP_IF[2]                     # without it (today)


def inline_scripts(html):
    """Bodies of <script> blocks the browser runs (a JSON data block is data, not code)."""
    out = []
    for attrs, body in re.findall(r"<script(\b[^>]*)>(.*?)</script>", html, re.S):
        if "src=" in attrs:
            continue
        t = re.search(r'type="([^"]+)"', attrs)
        if t and t.group(1) not in ("text/javascript", "module"):
            continue
        out.append(body)
    return out


def sha(body):
    return "'sha256-" + base64.b64encode(hashlib.sha256(body.encode()).digest()).decode() + "'"


def test_the_page_runs_only_inline_scripts_the_policy_allows_by_hash():
    page = (ROOT / "index.html").read_text(encoding="utf-8")
    bodies = inline_scripts(page)
    assert len(bodies) == 2, "the page should carry only the old-address move and the first-paint theme inline"
    allowed = [w for w in directives(CSP)["script-src"] if w.startswith("'sha256-")]
    assert sorted(sha(b) for b in bodies) == sorted(allowed), "rebuild changed a boot script: update the hashes in both templates"


def test_scripts_never_run_from_inline_text_or_unexpected_hosts():
    for csp in (CSP, CSP_API):
        d = directives(csp)
        assert "'unsafe-inline'" not in d["script-src"]
        paddle = {"https://cdn.paddle.com"} if csp is CSP_API else set()     # the checkout, only with accounts on
        assert set(d["script-src"]) - {w for w in d["script-src"] if w.startswith("'sha256-")} == {
            "'self'", "blob:", "'wasm-unsafe-eval'"} | paddle, "Phase 2B: no 'unsafe-eval' on the page; Python runs in the runner frame"
        assert d["connect-src"][0] == "'self'" and "https://cdn.jsdelivr.net" not in csp, "the Python runners are self-hosted"
        assert d["object-src"] == ["'none'"] and d["base-uri"] == ["'none'"]
        assert d["frame-ancestors"] == ["'none'"] and d["default-src"] == ["'self'"]


def test_the_page_never_evaluates_text():
    # Skulpt compiles learners' Python to JavaScript with new Function(): since Phase 2B it runs only in the runner frame
    # (src/run/), so the page's policy has no 'unsafe-eval' and nothing in the page's code evaluates text.
    src = "\n".join(p.read_text(encoding="utf-8") for p in sorted((ROOT / "src" / "js").glob("*.js")))
    assert not re.search(r"(?<![\w.])eval\(|new Function\(|setTimeout\(\s*['\"`]|setInterval\(\s*['\"`]", src)
    assert "skulpt" not in "\n".join(inline_scripts((ROOT / "index.html").read_text(encoding="utf-8"))).lower()


RUN = HOST["Resources"]["RunFrameHeaders"]
RUN_ITEMS = items(RUN)
# CloudFront's own security headers: it refuses them in CustomHeadersConfig (400 InvalidRequest "... is a security
# header and cannot be set as custom header"), which rolled back the first Phase 2B stack update.
CF_SECURITY_HEADERS = {"content-security-policy", "strict-transport-security", "x-content-type-options",
                       "x-frame-options", "referrer-policy", "x-xss-protection"}


PAY = 'payment=(self "https://buy.paddle.com" "https://sandbox-buy.paddle.com")'


def run_csp(policy):
    return policy["Properties"]["ResponseHeadersPolicyConfig"]["SecurityHeadersConfig"]["ContentSecurityPolicy"]


def test_no_response_headers_policy_sets_a_cloudfront_security_header_as_a_custom_header():
    for name, tmpl in (("hosting", HOST), ("staging", load(STAGING))):
        for rid, r in tmpl["Resources"].items():
            if r.get("Type") != "AWS::CloudFront::ResponseHeadersPolicy":
                continue
            custom = set(items(r)) if r["Properties"]["ResponseHeadersPolicyConfig"].get("CustomHeadersConfig") else set()
            assert not custom & CF_SECURITY_HEADERS, f"{name} {rid}: {sorted(custom & CF_SECURITY_HEADERS)} must go in SecurityHeadersConfig"
            sec = r["Properties"]["ResponseHeadersPolicyConfig"].get("SecurityHeadersConfig", {})
            if "ContentSecurityPolicy" in sec:
                assert len(sec["ContentSecurityPolicy"]["ContentSecurityPolicy"]) <= 1783, "CloudFront limit"


def test_the_runner_frame_is_sandboxed_by_its_headers_too():
    """Phase 2B: assets/run/ gets its own headers. The page frames it with sandbox="allow-scripts"; the header's own
    sandbox directive keeps it on an opaque origin even when opened on its own, only the site may frame it, and it has no
    network but blob: addresses. Enforced, not report-only."""
    assert run_csp(RUN)["Override"] is True
    csp = run_csp(RUN)["ContentSecurityPolicy"]
    d = directives(csp)
    assert d["sandbox"] == ["allow-scripts"], "never allow-same-origin together with scripts"
    assert d["frame-ancestors"] == ["'self'"] and d["default-src"] == ["'none'"] and d["connect-src"] == ["blob:"]
    assert d["worker-src"] == ["blob:"] and d["base-uri"] == ["'none'"] and d["form-action"] == ["'none'"]
    assert "'self'" not in d["script-src"] and not any(w.startswith("http") for w in d["script-src"])
    assert "content-security-policy-report-only" not in RUN_ITEMS and "report-uri" not in csp and "report-to" not in csp
    sec = RUN["Properties"]["ResponseHeadersPolicyConfig"]["SecurityHeadersConfig"]
    assert sec["FrameOptions"]["FrameOption"] == "SAMEORIGIN" and sec["ReferrerPolicy"]["ReferrerPolicy"] == "no-referrer"
    # the runner frame may not ask the browser to pay; the site's page and Paddle's card form may
    assert RUN_ITEMS["permissions-policy"] == SITE_ITEMS["permissions-policy"].replace(PAY, "payment=()")
    dist = HOST["Resources"]["SiteDistribution"]["Properties"]["DistributionConfig"]
    run = [b for b in dist["CacheBehaviors"] if isinstance(b, dict) and b.get("PathPattern") == "/assets/run/*"]
    assert len(run) == 1 and run[0]["ResponseHeadersPolicyId"] == {"Ref": "RunFrameHeaders"} and run[0]["TargetOriginId"] == "site-bucket"
    st = load(STAGING)["Resources"]
    assert run_csp(st["StagingRunFrameHeaders"])["ContentSecurityPolicy"] == csp


def test_the_runner_frame_page_runs_only_its_pinned_boot_script():
    built = sorted((ROOT / "assets" / "run").glob("frame.*.html"))
    assert len(built) == 1, "run python build.py"
    html = built[0].read_text(encoding="utf-8")
    bodies = inline_scripts(html)
    meta = re.search(r'<meta http-equiv="Content-Security-Policy" content="([^"]+)">', html).group(1)
    d = directives(meta)
    assert len(bodies) == 1 and d["script-src"][0] == sha(bodies[0])
    assert "'unsafe-inline'" not in d["script-src"] and d["default-src"] == ["'none'"] and d["connect-src"] == ["blob:"]
    assert html.count("<script") == 1, "the frame page loads no script file"


def test_nothing_is_collected():
    for csp in (CSP, CSP_API):
        assert "report-uri" not in csp and "report-to" not in csp
    assert "report-to" not in SITE_ITEMS and "reporting-endpoints" not in SITE_ITEMS


def test_the_policy_is_report_only_until_the_owner_enforces_it():
    assert "content-security-policy" not in SITE_ITEMS
    assert "content-security-policy-report-only" in SITE_ITEMS


def test_the_accounts_api_is_reachable_only_when_switched_on():
    assert CSP_IF[0] == "HasAccountsApi"
    # with accounts on, the policy also allows Paddle's checkout: its script and styles, and its card form in a frame
    api, off = directives(CSP_API), directives(CSP)
    assert api.pop("connect-src") == off.pop("connect-src") + ["https://${AccountsApiDomain}"]
    assert api.pop("frame-src") == ["'self'", "https://buy.paddle.com", "https://sandbox-buy.paddle.com"]
    assert api.pop("script-src") == off.pop("script-src") + ["https://cdn.paddle.com"]
    assert api.pop("style-src") == off.pop("style-src") + ["https://cdn.paddle.com"]
    assert api == off and "paddle" not in CSP


def test_the_other_headers_the_audit_found_missing():
    pp = dict(x.strip().split("=", 1) for x in SITE_ITEMS["permissions-policy"].split(","))
    for feature in ("camera", "microphone", "geolocation", "usb"):
        assert pp[feature] == "()"
    assert PAY in SITE_ITEMS["permissions-policy"]
    assert "fullscreen" not in pp and "clipboard-write" not in pp, "simulations go full screen; links are copied"
    assert SITE_ITEMS["cross-origin-opener-policy"] == "same-origin-allow-popups"
    sec = SITE["Properties"]["ResponseHeadersPolicyConfig"]["SecurityHeadersConfig"]
    assert sec["ContentTypeOptions"]["Override"] is True
    assert sec["FrameOptions"]["FrameOption"] == "DENY"
    assert sec["ReferrerPolicy"]["ReferrerPolicy"] == "strict-origin-when-cross-origin"
    hsts = sec["StrictTransportSecurity"]
    assert hsts["AccessControlMaxAgeSec"] >= 31536000 and hsts["Override"] is True


def test_the_site_uses_these_headers_and_the_api_keeps_its_own():
    dist = HOST["Resources"]["SiteDistribution"]["Properties"]["DistributionConfig"]
    assert dist["DefaultCacheBehavior"]["ResponseHeadersPolicyId"] == {"Ref": "SiteHeaders"}
    assert HOST["Outputs"]["SecurityHeaders"]["Value"] == "v2"


def test_staging_sends_the_same_policy_and_stays_out_of_search():
    st = items(load(STAGING)["Resources"]["StagingHeaders"])
    assert st["content-security-policy-report-only"] == SITE_ITEMS["content-security-policy-report-only"]
    assert st["permissions-policy"] == SITE_ITEMS["permissions-policy"]
    assert st["cross-origin-opener-policy"] == SITE_ITEMS["cross-origin-opener-policy"]
    assert st["x-robots-tag"] == "noindex, nofollow"


def test_each_deploy_checks_the_live_headers():
    wf = yaml.safe_load(DEPLOY.read_text())
    steps = [s for j in wf["jobs"].values() for s in j["steps"]]
    run = next(s["run"] for s in steps if "security headers" in s.get("name", ""))
    for h in ("strict-transport-security", "x-content-type-options", "referrer-policy", "x-frame-options",
              "content-security-policy-report-only", "permissions-policy", "cross-origin-opener-policy"):
        assert f"has {h}" in run
    assert "report-(uri|to)" in run and "sha256" in run
    assert 'echo "headers=$(out SecurityHeaders)"' in DEPLOY.read_text()


def test_each_deploy_opens_every_track_like_a_learner():
    """Phase 2 B5: after the upload, tools/smoke_live.cjs opens Home and one page per track on the live site."""
    wf = DEPLOY.read_text()
    assert 'node tools/smoke_live.cjs "$URL"' in wf
    assert wf.index("smoke_live.cjs") > wf.index("- name: refresh CloudFront")
    smoke = (ROOT / "tools" / "smoke_live.cjs").read_text()
    assert "HOME_BUDGET = 350 * 1024" in smoke
