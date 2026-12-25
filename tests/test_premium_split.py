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
    return iid not in free[fam]


# The owner's decision (2026-12-24): Python and Java are free; in every other module the first 3 lessons are free, and
# so are the first 3 of each other list. Pinned by id: reordering content must not change access without being noticed.
FREE = {
    "dsa": ["big-o", "factorial", "references"], "i150": ["best-trade", "majority-vote", "add-one-digit"],
    "sd": ["ai-request-path", "client-server", "id-generator", "inference-router", "inside-a-server", "leaderboard", "rag-chat",
           "request-lifecycle", "semantic-search", "streaming-tokens", "tokens-cost", "url-shortener"],   # 3 of each: concepts and problems, both decks
    "build": ["url-shortener", "text-sharing", "rate-limiter"],
    "sql": ["what-is-a-database", "tables-rows-columns", "select"], "sqlp": ["e01-pune-customers", "e02-out-of-stock", "e03-five-priciest"],
    "nosql": ["why-nosql", "sql-vs-nosql", "document-db"], "nqp": ["nq-e01-cheap-herbs", "nq-e02-empty-shelves", "nq-e03-pet-safe"],
    "ml": ["what-is-ml", "training-loop", "features-and-labels"],
    "mlx": ["circles-logistic", "xor-logistic", "logistic-steps", "dot-product", "mean-and-spread", "mse"],
    "llm": ["what-is-nlp", "tokenization", "bpe"], "lmp": ["lp-e01-blue-sky", "lp-e02-dog-bone", "lp-e03-count-on"],
    "iq": ["dq-big-o", "dq-array-list", "dq-amortized", "sq-approach", "sq-request", "sq-scaling", "sqi-logical-order", "sqi-null-compare",
           "sqi-not-in-null", "nqi-why-nosql", "nqi-families", "nqi-schema-less", "lmi-what-is-token", "lmi-bpe", "lmi-vocab-size",
           "mli-what-is-ml", "mli-supervised-unsupervised", "mli-regression-classification", "aiq-request-path", "aiq-why-gpu", "aiq-tokens-cost"],
}


def test_free_previews_are_the_ones_the_owner_chose():
    meta = page_data()["meta"]
    assert meta["plan"] == {"price": "29.99", "currency": "USD", "preview": 3}
    assert meta["free"] == FREE


def test_every_lesson_bundle_is_where_its_access_says():
    free = page_data()["meta"]["free"]
    rows = slots()
    assert len(rows) > 700
    wrong = [(b, item, src) for b, item, src, prem in rows
             if expected_premium(item, free) != prem or src.startswith("p/") != prem or not (ROOT / src).is_file()]
    assert wrong == []
    # every module that is not free has premium lessons: none was forgotten
    assert {item.partition(":")[0] for _b, item, _src, prem in rows if prem} == {"dsa", "i150", "sd", "build", "sql", "nosql", "ml", "llm"}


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
        "ml.ML_DATA": "ml-l", "llm.LLM_DATA": "lm-l", "sql.SQL_CONCEPTS": "sql-l"}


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
    prem = [q for q in qs if q["id"].split("-")[0] not in ("pyq", "jq") and q["id"] not in FREE["iq"]]
    assert len(prem) > 600
    pub = public_text()
    own = "\n".join(f.read_text() for f in (ROOT / "p").glob("iq-*.js"))
    leaks, checked = [], 0
    for q in prem:
        for phrase in plain_phrases({k: q[k] for k in ("answer", "points", "trap", "follow") if k in q}, n=2):
            checked += 1
            assert phrase in own, (q["id"], phrase)
            if phrase in pub:
                leaks.append((q["id"], phrase))
    assert checked > 400 and sorted(map(list, leaks)) == RESIDUE["iq"]
    # the free answers are public: Python, Java and the previews
    free = [q for q in qs if q not in prem]
    assert len(free) == 56 + 21 and all(p in pub for q in free for p in plain_phrases({"a": q.get("answer", "")}, n=1))


def test_premium_practice_only_in_p():
    """the problems and exercises after each list's preview: their task, solution, hints and tests are only in p/"""
    import tomllib
    pub = public_text()
    leaks, checked = [], 0
    for kind, glob, key, pb, keep in (("sqlp", "sql/problems/*.toml", "problem", "sql-prem", ()), ("nqp", "nosql/problems/*.toml", "problem", "nosql-prem", ()),
                                      ("mlx", "ml/challenges.toml", "challenge", "ml-prem", ("goal", "data")), ("mlx", "ml/code.toml", "code", "ml-prem", ("starter",)),
                                      ("lmp", "llm/problems/*.toml", "problem", "llm-prem", ())):
        [own] = [f.read_text() for f in (ROOT / "p").glob(f"{pb}.*.js")]
        recs = [r for f in sorted((ROOT / "content").glob(glob)) for r in tomllib.loads(f.read_text())[key]]
        assert len(recs) >= 25
        for r in recs:
            text = {k: v for k, v in r.items() if k not in ("id", "title", *keep)}
            for phrase in plain_phrases(text):
                if r["id"] in FREE[kind]:
                    assert phrase in pub, (r["id"], phrase)
                    continue
                checked += 1
                assert phrase in own, (r["id"], phrase)
                if phrase in pub:
                    leaks.append([kind, r["id"], phrase])
    assert checked > 300
    assert sorted(leaks) == sorted(RESIDUE["practice"])


def test_recorded_sql_runs_follow_their_lesson():
    """a premium SQL lesson's recorded run (its rows and plans) is in p/ like the lesson; a free one's is public"""
    at = json.loads(re.search(r"SQL_RUN_AT = (\{.*?\});", next(GEN.glob("sql.SQL_RUN_AT.js")).read_text()).group(1))
    assert {i for i, n in at.items() if n == 0} <= set(FREE["sql"]) and set(at) & set(FREE["sql"]) == {i for i, n in at.items() if n == 0}
    assert [f.name.split(".")[0] for f in (ROOT / "b").glob("sql-r*.js")] == ["sql-r0"]
    assert {f.name.split(".")[0] for f in (ROOT / "p").glob("sql-r*.js")} == {f"sql-r{n}" for n in at.values() if n}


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
