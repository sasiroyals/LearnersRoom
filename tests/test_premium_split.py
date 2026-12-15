"""Premium lessons are delivered from p/, never from the public b/ or the page (LR-SEC-004, production readiness).

build.py writes a premium lesson's own bundle (its heavy fields: text, solutions, simulations, tests) to p/, which
CloudFront serves only with the Full Access cookie. These tests read the built site and check that:
  * every premium lesson's bundle is in p/ and every free lesson's bundle stays in b/;
  * no phrase from a premium lesson's heavy fields appears in b/, index.html or the free side of the site;
  * the free lists are the access policy's (07b-access.js lrTierOf / LR_META.free), so the split cannot drift from it.
"""
import json
import re
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent
GEN = ROOT / "src" / "js" / "gen"


def page_data():
    t = (ROOT / "index.html").read_text()
    return json.loads(re.search(r'id="lr-data">(.*?)</script>', t, re.S).group(1))


def more_manifests():
    D = page_data()
    out = {}
    for fam, f in D["more"]["files"].items():
        text = (ROOT / f).read_text()
        out[fam] = json.loads(text[len("export default "):].rstrip().rstrip(";"))
    return out


def slots():
    """[(bundle, item, src, premium)] for every lesson bundle"""
    rows = []
    for fam, M in more_manifests().items():
        for b, e in M["bundles"].items():
            if e.get("item"):
                rows.append((b, e["item"], e["src"], bool(e.get("premium"))))
    return rows


def expected_premium(item, free):
    fam, _, iid = item.partition(":")
    if fam in ("dsa", "i150", "sd"):
        return iid not in free[fam]
    if fam == "build":
        return iid != "url-shortener"
    return False


def test_every_lesson_bundle_is_where_its_access_says():
    free = page_data()["meta"]["free"]
    rows = slots()
    assert len(rows) > 700
    wrong = [(b, item, src) for b, item, src, prem in rows
             if expected_premium(item, free) != prem or src.startswith("p/") != prem or not (ROOT / src).is_file()]
    assert wrong == []
    # the free previews the owner chose (2026-12-05) are still free
    assert set(free["i150"]) and len(free["i150"]) == 4
    assert "url-shortener" in free["sd"]
    assert {"big-o", "factorial", "references"} <= set(free["dsa"])


def plain_phrases(value, n=3):
    """long runs of plain words in a lesson's text: they survive any JavaScript string escaping unchanged"""
    out = []
    def walk(v):
        if isinstance(v, str):
            for m in re.finditer(r"[A-Za-z][A-Za-z ,]{50,}", v):
                out.append(m.group(0)[:50])
        elif isinstance(v, dict):
            for x in v.values():
                walk(x)
        elif isinstance(v, list):
            for x in v:
                walk(x)
    walk(value)
    return out[:n]


def heavy_values():
    """{(var, slot n): heavy fields} from the generated heavy parts"""
    out = {}
    for f in GEN.glob("*.heavy.*.js"):
        m = re.match(r"(.+)\.heavy\.(\d+)\.js$", f.name)
        if not m:
            continue        # the course's chapters (course.heavy.<lang>.<n>): Python and Java are free
        text = f.read_text()
        i = text.index("lrHeavy(")
        j = text.index("{", i)
        value, _ = json.JSONDecoder().raw_decode(text, j)
        out[(m.group(1), int(m.group(2)))] = value
    return out


DECK = {"design.SD_PROBLEMS": "sd-p", "design.SD_PROBLEMS.ai": "ai-p", "design.SD_CONCEPTS": "sd-c", "design.SD_CONCEPTS.ai": "ai-c",
        "dsa.DSA_LESSONS": "dsa-l", "i150.I150": "i150-p", "challenges.CH_DATA": "ch", "nosql.NOSQL_DATA": "nq-l",
        "ml.ML_DATA": "ml-l", "llm.LLM_DATA": "lm-l"}


def public_text():
    files = [ROOT / "index.html"] + sorted((ROOT / "b").glob("*.js"))
    return "\n".join(f.read_text() for f in files)


# Known, tracked residue (PR-SEC-003 in docs/production-readiness/production-readiness-tracker.csv): the DSA
# algorithm library (alDef in 21-algo.js and 26c-*.js: each simulation's code and step narration) is track code in the
# public dsa bundle, and a lesson that repeats its catalog summary word for word shares it with the public list. Any
# other phrase found in public files fails the test; an entry here that no longer leaks fails it too.
RESIDUE = json.loads((ROOT / "tests" / "fixtures" / "premium_residue.json").read_text())


def test_no_premium_lesson_text_in_public_files():
    by_bundle = {b: (src, prem) for b, _item, src, prem in slots()}
    pub = public_text()
    checked, leaks = 0, []
    for (var, n), value in heavy_values().items():
        src, prem = by_bundle[f"{DECK[var]}-{n}"]
        if not prem:
            continue
        own = (ROOT / src).read_text()
        for phrase in plain_phrases(value):
            assert phrase in own, (src, phrase)        # the phrase is really in the lesson's own (premium) file
            checked += 1
            if phrase in pub:
                leaks.append([var, n, phrase])
    assert checked > 1000
    assert sorted(leaks) == sorted(RESIDUE["leaks"])


def test_free_lessons_stay_public():
    """the free previews must work for a learner without an account: their files are in b/"""
    for b, item, src, prem in slots():
        if not prem:
            assert src.startswith("b/"), (b, item, src)


@pytest.mark.parametrize("wf", [".github/workflows/deploy-aws.yml", "infra/aws/publish-site.sh"])
def test_deploys_upload_and_keep_p(wf):
    text = (ROOT / wf).read_text()
    assert 'aws s3 sync p "s3://$BUCKET/p"' in text
    assert "ls b/*.js p/*.js > deploy-record.txt" in text


def interview_questions():
    import tomllib
    out = []
    for f in sorted((ROOT / "content").glob("**/interview/*.toml")):
        d = tomllib.loads(f.read_text())
        for v in d.values():
            if isinstance(v, list):
                out += [q for q in v if isinstance(q, dict) and "id" in q]
    return out


def test_premium_interview_answers_only_in_p():
    qs = interview_questions()
    prem = [q for q in qs if q["id"].split("-")[0] in ("dq", "sq", "aiq")]
    assert len(prem) > 250
    pub = public_text()
    [own] = [f.read_text() for f in (ROOT / "p").glob("iq-prem.*.js")]
    leaks, checked = [], 0
    for q in prem:
        for phrase in plain_phrases({k: q[k] for k in ("answer", "points", "trap", "follow") if k in q}, n=2):
            checked += 1
            assert phrase in own, (q["id"], phrase)
            if phrase in pub:
                leaks.append((q["id"], phrase))
    assert checked > 400 and sorted(map(list, leaks)) == RESIDUE["iq"]
    # the free topics' answers are still public (Python, Java, SQL, NoSQL, ML, LLM)
    free = [q for q in qs if q["id"].split("-")[0] in ("pyq", "jq", "sqi", "nqi", "mli", "lmi")]
    assert free and all(p in pub for q in free[:40] for p in plain_phrases({"a": q.get("answer", "")}, n=1))


def test_tony_premium_passages_only_in_p():
    idx = json.loads((ROOT / "content" / "tony" / "index.json").read_text())
    pub = public_text()
    own = "\n".join(f.read_text() for f in (ROOT / "p").glob("tony-q*.js"))
    prem = [t for d, t in zip(idx["docs"], idx["text"]) if d[7] == "premium"]
    assert len(prem) > 500
    leaks, checked = [], 0
    for t in prem:
        for phrase in plain_phrases(t, n=1):
            checked += 1
            assert phrase in own
            if phrase in pub:
                leaks.append(phrase)
    assert checked > 300
    # a premium passage may quote words its free lesson list also shows (a title, a one-line summary): no more than that
    assert len(leaks) <= RESIDUE["tony_max"], leaks[:5]
