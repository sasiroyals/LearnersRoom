"""Checks the LLMs and AI Engineering module (content/llm/, src/js/60-llm-*.js).

1. Content: every listed lesson exists with every part filled in, and every lesson's simulation exists.
2. Numbers: the browser's forward pass gives the same logits as the Python trainer (tools/llm/train_tiny.py); the
   browser's BPE learns the same merges and cuts text the same way as an independent Python BPE; the embedding map
   matches NumPy's principal components.
3. Every "Try it" input runs without an error, and every number its "see" line quotes is in what the simulation shows.
The pages themselves are driven in a browser by tests/e2e/check_llm.cjs."""
import json
import math
import re
import subprocess
import sys
import tomllib
from collections import Counter
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
LLM = ROOT / "content" / "llm"
JS = "\n".join(p.read_text() for p in sorted((ROOT / "src" / "js").glob("6*-llm-*.js")))
SIMS = set(re.findall(r"LM_SIMS\['([\w-]+)'\] = \{", JS))
TEXT = ["what", "analogy", "problem", "why", "idea", "explore", "use", "avoid"]
LISTS = {"watch": 3, "costs": 2, "mistakes": 2, "tries": 1, "real": 1, "quiz": 2, "tags": 2}
BANNED = re.compile(r"\b(todo|fixme|tbd|lorem|coming soon|placeholder)\b", re.I)
sys.path.insert(0, str(ROOT / "tools" / "llm"))
import train_tiny  # noqa: E402


def load():
    cur = tomllib.loads((LLM / "curriculum.toml").read_text())["track"]
    lessons = {}
    for path in sorted((LLM / "lessons").glob("*.toml")):
        for lesson in tomllib.loads(path.read_text())["lesson"]:
            assert lesson["id"] not in lessons, f"duplicate lesson {lesson['id']}"
            lessons[lesson["id"]] = lesson
    return cur, lessons


def run(job):
    res = subprocess.run(["node", str(ROOT / "tests" / "llm" / "run.cjs")], input=json.dumps(job), capture_output=True, text=True, cwd=ROOT, check=True)
    return json.loads(res.stdout)


def test_every_listed_lesson_exists_once_and_every_lesson_is_listed():
    cur, lessons = load()
    listed = [x for t in cur for x in t["lessons"]]
    assert len(listed) == len(set(listed)), "a lesson is listed twice"
    assert set(listed) == set(lessons), set(listed) ^ set(lessons)


def test_lessons_have_every_part_filled_in():
    _, lessons = load()
    for L in lessons.values():
        for f in TEXT:
            assert isinstance(L.get(f), str) and len(L[f].strip()) > 20, f"{L['id']}: {f} missing or too short"
        for f, n in LISTS.items():
            assert isinstance(L.get(f), list) and len(L[f]) >= n, f"{L['id']}: needs at least {n} {f}"
        assert L["level"] in ("Beginner", "Intermediate", "Advanced"), L["id"]
        assert L["sim"] in SIMS, f"{L['id']}: no simulation {L['sim']}"
        for q in L["quiz"]:
            assert q["q"] and len(q["opts"]) >= 2 and 0 <= q["a"] < len(q["opts"]) and q["why"], f"{L['id']}: bad quiz item"
            assert len(set(q["opts"])) == len(q["opts"]), f"{L['id']}: repeated option in {q['q']}"
        for r in L["real"]:
            assert r["title"] and r["code"].strip() and r["lang"], f"{L['id']}: incomplete code sample"
        for t in L["tries"]:
            assert t["say"] and t["see"] and isinstance(t["set"], dict) and t["set"], f"{L['id']}: incomplete try"
        blob = json.dumps(L)
        assert not BANNED.search(blob), f"{L['id']}: placeholder wording"


def test_try_inputs_name_real_controls():
    _, lessons = load()
    for L in lessons.values():
        start = JS.index(f"LM_SIMS['{L['sim']}'] = {{")
        block = JS[start:JS.index("run(p)", start)]
        keys = set(re.findall(r"\{k:'(\w+)'", block))
        for t in L["tries"]:
            assert set(t["set"]) <= keys, f"{L['id']}: try sets {set(t['set']) - keys}, not a control of {L['sim']}"


def test_browser_forward_pass_matches_the_python_trainer():
    M = json.loads((LLM / "tiny-model.json").read_text())
    W = {k: np.array(v) for k, v in M["w"].items()}
    ix = {w: i for i, w in enumerate(M["vocab"])}
    prompts = ["the dog found its", "the sky is", "anna ate the sweet", "one two three four five", "maya", "the bee lost its hive ."]
    ids = [[ix["<s>"]] + [ix[w] for w in p.split()] for p in prompts]
    js = run({"forward": ids})["forward"]
    P = train_tiny.positions()
    for seq, got in zip(ids, js):
        want = train_tiny.forward(W, np.array([seq]), P)[0]
        assert np.abs(np.array(got) - want).max() < 1e-9, f"logits differ for {seq}"


def test_the_model_file_is_what_the_trainer_makes():
    M = json.loads((LLM / "tiny-model.json").read_text())
    assert M["vocab"] == train_tiny.vocab_of([x for x in (LLM / "corpus.txt").read_text().split("\n") if x])
    assert M["params"] == sum(np.array(v).size for v in M["w"].values())
    assert (M["d"], M["heads"], M["hidden"], M["ctx"]) == (train_tiny.D, train_tiny.HEADS, train_tiny.HIDDEN, train_tiny.CTX)


def py_bpe(text, merges):
    """an independent byte-level BPE with the same rules: GPT-2 style pieces, most frequent pair, ties to the pair
    whose text sorts first"""
    pieces = re.findall(r" ?[A-Za-z]+| ?[0-9]| ?[^\sA-Za-z0-9]+|\s+(?!\S)|\s+", text)
    words = {tuple(p.encode()): n for p, n in Counter(pieces).items()}
    vocab = {i: bytes([i]) for i in range(256)}

    def show(b):
        return "".join("␣" if c == 32 else "↵" if c == 10 else chr(c) if 32 < c < 127 else f"<0x{c:02X}>" for c in b)
    out = []
    for _ in range(merges):
        pairs = Counter()
        for w, n in words.items():
            for a, b in zip(w, w[1:]):
                pairs[a, b] += n
        if not pairs:
            break
        (a, b), _n = min(pairs.items(), key=lambda kv: (-kv[1], show(vocab[kv[0][0]]) + show(vocab[kv[0][1]]), kv[0][0]))
        new = len(vocab)
        vocab[new] = vocab[a] + vocab[b]
        out.append([a, b])
        nw = {}
        for w, n in words.items():
            s, i = [], 0
            while i < len(w):
                if i + 1 < len(w) and w[i] == a and w[i + 1] == b:
                    s.append(new)
                    i += 2
                else:
                    s.append(w[i])
                    i += 1
            nw[tuple(s)] = nw.get(tuple(s), 0) + n
        words = nw
    return out


def py_encode(merges, text):
    rank = {tuple(m): i for i, m in enumerate(merges)}
    ids = []
    for p in re.findall(r" ?[A-Za-z]+| ?[0-9]| ?[^\sA-Za-z0-9]+|\s+(?!\S)|\s+", text):
        s = list(p.encode())
        while True:
            cand = [(rank[(x, y)], i) for i, (x, y) in enumerate(zip(s, s[1:])) if (x, y) in rank]
            if not cand:
                break
            r = min(cand)[0]
            a, b = merges[r]
            n, i = [], 0
            while i < len(s):
                if i + 1 < len(s) and s[i] == a and s[i + 1] == b:
                    n.append(256 + r)
                    i += 2
                else:
                    n.append(s[i])
                    i += 1
            s = n
        ids += s
    return ids


def test_browser_bpe_matches_an_independent_python_bpe():
    texts = ["The bakers rebaked unbelievably fresh loaves.", "café 🎂  the The", "rebaking 288 rolls"]
    js = run({"bpe": {"merges": 400, "texts": texts}})["bpe"]
    merges = py_bpe((LLM / "tokenizer-text.txt").read_text(), 400)
    assert js["merges"] == merges
    for t, got in zip(texts, js["enc"]):
        assert got == py_encode(merges, t), t


def test_embedding_map_matches_numpy_pca():
    M = json.loads((LLM / "tiny-model.json").read_text())
    words = [w for w in M["vocab"] if w not in ("<s>", ".")]
    E = np.array([M["w"]["emb"][M["vocab"].index(w)] for w in words])
    X = E - E.mean(0)
    vals, vecs = np.linalg.eigh(X.T @ X / len(X))
    got = run({"pca": True})["pca"]
    for c in range(2):
        v = vecs[:, -1 - c]
        v = v if v[np.argmax(np.abs(v))] > 0 else -v
        assert np.abs(np.array(got["comps"][c]) - v).max() < 1e-6
    for i, w in enumerate(words[:10]):
        assert abs(got["at"][w][0] - X[i] @ vecs[:, -1] * np.sign(vecs[np.argmax(np.abs(vecs[:, -1])), -1])) < 1e-6


def test_rag_search_matches_independent_numpy_maths():
    """BM25 (k1 1.2, b .75), TF-IDF and LSA re-done in Python from the same chunk terms."""
    r = run({"rag": True})["rag"]
    docs, N = r["chunks"], len(r["chunks"])
    avg = sum(len(d) for d in docs) / N
    df = {}
    for d in docs:
        for t in set(d):
            df[t] = df.get(t, 0) + 1
    for q, row in zip(r["qterms"], r["bm25"]):
        for d, got in zip(docs, row):
            want = 0.0
            for t in set(q):
                f = d.count(t)
                if f and t in df:
                    idf = math.log((N - df[t] + 0.5) / (df[t] + 0.5) + 1)
                    want += idf * f * 2.2 / (f + 1.2 * (0.25 + 0.75 * len(d) / avg))
            assert abs(got - want) < 1e-9
    vocab = sorted(df)
    col = {t: j for j, t in enumerate(vocab)}

    def tfidf(terms):
        v = np.zeros(len(vocab))
        for t in set(terms):
            if t in col:
                v[col[t]] = (1 + math.log(terms.count(t))) * (math.log((1 + N) / (1 + df[t])) + 1)
        n = np.linalg.norm(v)
        return v / n if n else v

    X = np.array([tfidf(d) for d in docs])
    U, S, Vt = np.linalg.svd(X, full_matrices=False)
    k = len(r["sv"])
    assert np.abs(np.array(r["sv"]) - S[:k]).max() < 1e-6

    def emb(v):
        e = Vt[:k] @ v
        n = np.linalg.norm(e)
        return e / n if n else e

    E = np.array([emb(x) for x in X])
    for q, row in zip(r["qterms"], r["cos"]):
        assert np.abs(E @ emb(tfidf(q)) - np.array(row)).max() < 1e-6


APP_CASES = [
    ("price_quote", {"bike": "city", "hours": 3}),
    ("price_quote", {"bike": "city", "hours": "3"}),
    ("price_quote", {"bike": "scooter", "hours": 3}),
    ("price_quote", {"bike": "city", "hours": 0}),
    ("price_quote", {"bike": "city", "hours": 13}),
    ("price_quote", {"bike": "city", "hours": 2.5}),
    ("price_quote", {"bike": "electric", "hours": 3, "count": 2, "member": True}),
    ("price_quote", {"bike": "electric", "hours": 3, "member": "yes"}),
    ("price_quote", {"hours": 3}),
    ("price_quote", {"bike": "city", "hours": 3, "colour": "red"}),
    ("search_help", {"query": "dog"}),
    ("search_help", {"query": "do"}),
    ("search_help", {}),
    ("check_availability", {"bike": "electric", "date": "2027-05-02"}),
    ("check_availability", {"bike": "electric", "date": "2027-05-09"}),
    ("check_availability", {"bike": "electric", "date": "2 May"}),
    ("book_bike", {"bike": "city", "count": 2, "date": "2027-05-01", "time": "10:00"}),
    ("book_bike", {"bike": "city", "count": 2, "date": "2027-05-01", "time": "07:30"}),
    ("book_bike", {"bike": "city", "count": 11, "date": "2027-05-01", "time": "10:00"}),
    ("cancel_booking", {"booking_id": "B-1001", "hours_before": 10}),
    ("cancel_booking", {"booking_id": "B-1001", "hours_before": -1}),
    ("cancel_booking", {"booking_id": "1001", "hours_before": 30}),
    ("cancel_booking", {"booking_id": "B-1001", "hours_before": 2.5}),
]
APP_QUOTES = [
    {"bike": "city", "hours": 1}, {"bike": "city", "hours": 3}, {"bike": "city", "hours": 8},
    {"bike": "electric", "hours": 2}, {"bike": "electric", "hours": 4, "count": 3}, {"bike": "electric", "hours": 3, "count": 2, "member": True},
]


def test_app_schema_checker_agrees_with_jsonschema_and_prices_follow_the_help_centre():
    import jsonschema
    r = run({"app": {"cases": APP_CASES, "quotes": APP_QUOTES}})["app"]
    schemas = {t["name"]: t["schema"] for t in r["tools"]}
    for (name, args), errs in zip(APP_CASES, r["checks"]):
        want = sorted(e.message for e in jsonschema.Draft202012Validator(schemas[name]).iter_errors(args))
        assert bool(errs) == bool(want), f"{name} {args}: ours {errs}, jsonschema {want}"
        assert len(errs) == len(want), f"{name} {args}: ours {errs}, jsonschema {want}"
    # prices from the help centre's own words (content/llm/kb.toml, "prices" and "membership")
    kb = tomllib.loads((LLM / "kb.toml").read_text())
    prices = next(d["text"] for d in kb["doc"] if d["id"] == "prices")
    member = next(d["text"] for d in kb["doc"] if d["id"] == "membership")
    city_day, city_hour = map(int, re.search(r"city bike costs (\d+) pounds for a full day and (\d+) pounds per hour", prices).groups())
    e_day, e_hour = map(int, re.search(r"electric bike costs (\d+) pounds per day or (\d+) pounds per hour", prices).groups())
    off = int(re.search(r"(\d+) percent off", member).group(1)) / 100
    rate = {"city": (city_hour, city_day), "electric": (e_hour, e_day)}
    for q, got in zip(APP_QUOTES, r["quotes"]):
        hour, day = rate[q["bike"]]
        want = min(q["hours"] * hour, day) * q.get("count", 1) * ((1 - off) if q.get("member") else 1)
        assert abs(got - want) < 1e-9, (q, got, want)


def test_every_try_runs_and_its_numbers_are_on_screen():
    _, lessons = load()
    jobs = [(L["id"], t) for L in lessons.values() for t in L["tries"]]
    got = run({"tries": [[lessons[i]["sim"], t["set"]] for i, t in jobs]})["tries"]
    for (lid, t), r in zip(jobs, got):
        if "error" in r:
            # a try may show a refusal on purpose (an unknown word); its "see" line must then name the problem
            assert "not in" in t["see"].lower(), f"{lid}: {t['say']} -> {r['error']}"
            continue
        for num in re.findall(r"\d+(?:\.\d+)?%?", t["see"]):
            assert num in r["text"], f"{lid}: '{t['say']}' quotes {num}, which the simulation does not show"


def test_defaults_run_for_every_simulation():
    got = run({"tries": [[s, {}] for s in sorted(SIMS)]})["tries"]
    for s, r in zip(sorted(SIMS), got):
        assert "error" not in r and r["steps"] >= 3, f"{s}: {r}"


def test_corpus_is_what_the_corpus_script_writes():
    sys.path.insert(0, str(ROOT / "tools" / "llm"))
    import random

    import make_corpus
    assert "\n".join(make_corpus.sentences(random.Random(7))) + "\n" == (LLM / "corpus.txt").read_text()


def test_checklist_is_up_to_date():
    sys.path.insert(0, str(ROOT / "tools"))
    import llm_checklist
    assert (ROOT / "docs" / "llm" / "checklist.md").read_text() == llm_checklist.build(), "run python tools/llm_checklist.py"


def load_interview():
    out = []
    for path in sorted((LLM / "interview").glob("*.toml")):
        out += tomllib.loads(path.read_text())["question"]
    return out


def test_interview_bank_is_complete_and_links_real_lessons():
    """The LLM interview questions (content/llm/interview/): the LLM page's Interview prep tab and the "LLMs" topic
    of the Interview section. Same rules as the main bank (tests/test_interview.py), and every `see` opens a lesson."""
    sys.path.insert(0, str(ROOT))
    import build
    qs = load_interview()
    assert len(qs) >= 100, f"only {len(qs)} questions"
    _, lessons = load()
    other = {q["id"] for t in build.load_interview() for q in t["q"]} | {q["id"] for q in build.load_sql_interview()} | {q["id"] for q in build.load_nosql_interview()}
    ids = [q["id"] for q in qs]
    assert len(set(ids)) == len(ids), "duplicate ids"
    assert not set(ids) & other, "id clashes with another question bank"
    assert {q["level"] for q in qs} == {"Junior", "Mid-level", "Senior"}
    required = {"id", "level", "area", "q", "answer", "points", "trap", "follow", "see"}
    for q in qs:
        assert re.fullmatch(r"[a-z][a-z0-9-]+", q["id"]), q["id"]
        assert required <= set(q) <= required | {"code"}, (q["id"], set(q) ^ required)
        for f in ("q", "trap", "follow"):
            assert len(q[f].strip()) >= 12, (q["id"], f)
        assert len(q["answer"]) >= 120, q["id"]
        assert 3 <= len(q["points"]) <= 6 and len(set(q["points"])) == len(q["points"]), q["id"]
        assert not BANNED.search(str(q)), q["id"]
        assert q["see"], f"{q['id']}: nothing to open"
        for ref in q["see"]:
            kind, _, ident = ref.partition("/")
            assert kind == "llm" and ident in lessons, f"{q['id']}: {ref} is no lesson"


PROBLEM_FIELDS = {"id", "level", "kind", "title", "lessons", "prompt", "solution", "wrong", "hints", "explain"}
KIND_FIELDS = {"prompt": {"want", "rank", "min_p", "max_words", "ban", "gen"}, "sample": {"context", "kept", "kept_max", "keep", "drop", "want", "min_q"},
               "tokens": {"words", "min_tokens", "max_tokens", "min_chars", "max_chars", "must"}, "search": {"mode", "target", "top", "max_words", "ban"},
               "call": set(), "mcp": set(), "plan": {"no_errors", "max_calls", "before"}, "schema": {"accept", "reject"}, "guard": {"catch", "pass"},
               "number": {"calc", "tol"}}


def test_practice_exercises_are_complete_solvable_and_catch_their_mistake():
    """The 50 exercises (content/llm/problems/): 15 easy, 20 medium, 15 hard; every field filled in; each runs through
    the judge (src/js/60-llm-c-judge.js): the reference answer passes and the common mistake fails."""
    probs = [p for path in sorted((LLM / "problems").glob("*.toml")) for p in tomllib.loads(path.read_text())["problem"]]
    _, lessons = load()
    assert Counter(p["level"] for p in probs) == {"easy": 15, "medium": 20, "hard": 15}
    ids = [p["id"] for p in probs]
    assert len(set(ids)) == len(ids)
    for p in probs:
        assert PROBLEM_FIELDS <= set(p), (p["id"], PROBLEM_FIELDS - set(p))
        assert set(p) <= PROBLEM_FIELDS | {"start"} | KIND_FIELDS[p["kind"]], (p["id"], set(p) - PROBLEM_FIELDS - KIND_FIELDS[p["kind"]])
        assert p["lessons"] and all(x in lessons for x in p["lessons"]), p["id"]
        assert len(p["hints"]) >= 2 and len(p["explain"]) > 60 and len(p["prompt"]) > 40, p["id"]
        assert p["solution"].strip() != p["wrong"].strip() and not BANNED.search(str(p)), p["id"]
    out = run({"judge": True})["judge"]
    assert [x["id"] for x in out] == ids
    for x in out:
        assert x["sol"], f"{x['id']}: the reference answer fails: {x['solWhy']}"
        assert not x["wrong"], f"{x['id']}: the common mistake passes"
        assert x["rules"] >= 1, x["id"]
