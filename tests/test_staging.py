"""The staging site (infra/aws/learnersroom-staging.yaml, .github/workflows/deploy-staging.yml) behaves like
learners-room.com where it matters and cannot reach production: same viewer-request logic for compressed copies, same
upload rules, its own names, a deploy role only the GitHub "staging" environment can use, and never indexed."""
import json
import re
import shutil
import subprocess
from pathlib import Path

import pytest
import yaml

ROOT = Path(__file__).resolve().parent.parent
STAGING = (ROOT / "infra/aws/learnersroom-staging.yaml").read_text()
PROD = (ROOT / "infra/aws/learnersroom-hosting.yaml").read_text()
WORKFLOW = (ROOT / ".github/workflows/deploy-staging.yml").read_text()
PROD_DEPLOY = (ROOT / ".github/workflows/deploy-aws.yml").read_text()
PUBLISH = (ROOT / "infra/aws/publish-site.sh").read_text()


class Loader(yaml.SafeLoader):
    pass


for tag in ("!Ref", "!Sub", "!GetAtt", "!If", "!Equals", "!Not", "!And", "!Or", "!Select", "!Join"):
    Loader.add_multi_constructor(tag, lambda loader, suffix, node: None)
    Loader.add_constructor(tag, lambda loader, node: None)


def resources(text):
    return yaml.load(text, Loader=Loader)["Resources"]


def function_code(text, domain):
    m = re.search(r"FunctionCode: !Sub \|\n((?:        .*\n|\n)+)", text)
    return "\n".join(line[8:] for line in m.group(1).splitlines()).replace("${DomainName}", domain)


def block(code, start, end):
    i = code.index(start)
    return code[i:code.index(end, i)]


def run(code, uri, host, accept=None):
    headers = {"host": {"value": host}}
    if accept is not None:
        headers["accept-encoding"] = {"value": accept}
    js = code + f"\nconsole.log(JSON.stringify(handler({json.dumps({'request': {'uri': uri, 'headers': headers, 'querystring': {}}})})));"
    return json.loads(subprocess.run(["node", "-e", js], capture_output=True, text=True, check=True).stdout)


def test_same_compressed_copy_logic_as_production():
    s, p = function_code(STAGING, "staging.learners-room.com"), function_code(PROD, "learners-room.com")
    assert block(s, "var PRECOMPRESSED", "function handler") == block(p, "var PRECOMPRESSED", "function handler")
    assert block(s, "var uri =", "return req;") == block(p, "var uri =", "return req;")


def test_staging_function_answers_like_production():
    code = function_code(STAGING, "staging.learners-room.com")
    assert run(code, "/", "staging.learners-room.com", "gzip, deflate, br, zstd")["uri"] == "/index.html.br"
    assert run(code, "/", "staging.learners-room.com", "br;q=0, gzip")["uri"] == "/index.html.gz"
    assert run(code, "/", "staging.learners-room.com")["uri"] == "/"
    r = run(code, "/x", "d1234.cloudfront.net")
    assert r["statusCode"] == 301 and r["headers"]["location"]["value"] == "https://staging.learners-room.com/x"


def test_names_never_collide_with_production():
    def names(text):
        return set(re.findall(r"(?:BucketName|RoleName|BudgetName|TopicName|AlarmName|Name): (\"?[\w${}:.-]+\"?)", text))
    shared = {n for n in names(STAGING) & names(PROD) if "staging" not in n}
    assert not shared, shared
    assert "learnersroom-staging-${AWS::AccountId}" in STAGING and "learnersroom-site-" not in STAGING


def test_only_the_staging_environment_can_deploy_and_only_to_staging():
    role = resources(STAGING)["StagingDeployRole"]["Properties"]
    assert role["RoleName"] == "learnersroom-staging-deploy"
    assert "environment:staging" in STAGING and "refs/heads/main" not in STAGING
    actions = [a for st in role["Policies"][0]["PolicyDocument"]["Statement"] for a in ([st["Action"]] if isinstance(st["Action"], str) else st["Action"])]
    assert set(actions) <= {"cloudformation:DescribeStacks", "s3:ListBucket", "s3:GetObject", "s3:PutObject", "s3:DeleteObject",
                            "cloudfront:CreateInvalidation", "cloudfront:GetInvalidation"}
    wf = yaml.safe_load(WORKFLOW)
    assert list(wf[True]) == ["workflow_dispatch"], "staging deploys by hand only"
    assert wf["jobs"]["deploy"]["environment"] == "staging"
    assert "AWS_DEPLOY_ROLE_ARN" not in WORKFLOW.replace("AWS_STAGING_DEPLOY_ROLE_ARN", "")
    assert "learnersroom-staging" in WORKFLOW and "learnersroom-hosting" not in WORKFLOW


def test_never_indexed_and_cheap():
    r = resources(STAGING)
    items = r["StagingHeaders"]["Properties"]["ResponseHeadersPolicyConfig"]["CustomHeadersConfig"]["Items"]
    assert {"Header": "X-Robots-Tag", "Value": "noindex, nofollow", "Override": True} in items
    assert "Disallow: /" in WORKFLOW
    cfg = r["StagingDistribution"]["Properties"]["DistributionConfig"]
    assert cfg["PriceClass"] == "PriceClass_100"
    assert "WebACLId" not in cfg and not any(v["Type"] == "AWS::WAFv2::WebACL" for v in r.values())


def test_upload_rules_match_the_production_deploy():
    """publish-site.sh is the production "upload files" step, line for line (cd/bucket lines aside)."""
    start = PROD_DEPLOY.index("cd dist\n")
    step = PROD_DEPLOY[start:PROD_DEPLOY.index("\n      - name:", start)]   # up to the next step
    norm = lambda t: [l.strip() for l in t.splitlines() if l.strip() and not l.strip().startswith("#") and not l.strip().startswith("cd ")]
    script = PUBLISH[PUBLISH.index('skip=('):]
    assert norm(step) == norm(script)


def test_templates_pass_cfn_lint():
    if not shutil.which("cfn-lint"):
        pytest.skip("cfn-lint is not installed (CI installs it)")
    r = subprocess.run(["cfn-lint", str(ROOT / "infra/aws/learnersroom-staging.yaml")], capture_output=True, text=True)
    assert r.returncode == 0, r.stdout + r.stderr
