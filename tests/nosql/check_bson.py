"""BSON bytes from the document engine (nqBson in src/js/40-nosql-0-doc.js) against PyMongo's bson encoder.

The "Document databases" lessons show the bytes a document becomes; every byte must match the real encoder.
Random documents mix int32, int64, doubles, Unicode strings, booleans, nulls, dates, ObjectIds, nested documents and
arrays. Needs pymongo. Run: python3 tests/nosql/check_bson.py
"""
import datetime, json, random, subprocess
from pathlib import Path
import bson
from bson.objectid import ObjectId

ROOT = Path(__file__).resolve().parents[2]
UTC = datetime.timezone.utc


def value(rng, depth):
    kind = rng.choice(["i32", "i64", "f", "s", "b", "null", "date", "oid"] + (["doc", "arr"] if depth < 3 else []))
    if kind == "i32": return rng.choice([0, 1, -1, 7, 2**31 - 1, -2**31, rng.randint(-10**6, 10**6)])
    if kind == "i64": return rng.choice([2**31, -2**31 - 1, 2**53 - 1, -(2**53 - 1), rng.randint(2**32, 2**50)])
    if kind == "f": return rng.choice([0.5, -2.25, 3.14159, 1e-9, 6.02e23, rng.uniform(-1e6, 1e6)])
    if kind == "s": return "".join(rng.choice("abcxyz é漢字🙂-_ 0") for _ in range(rng.randint(0, 12)))
    if kind == "b": return rng.random() < .5
    if kind == "null": return None
    if kind == "date": return datetime.datetime.fromtimestamp(rng.randint(0, 2**33) / 1000 * 1000 // 1000 + rng.randint(0, 999) / 1000, UTC).replace(microsecond=rng.randint(0, 999) * 1000)
    if kind == "oid": return ObjectId(bytes(rng.randrange(256) for _ in range(12)))
    if kind == "doc": return {f"k{i}{rng.choice(['', 'é', '.x'])}": value(rng, depth + 1) for i in range(rng.randint(0, 4))}
    return [value(rng, depth + 1) for _ in range(rng.randint(0, 4))]


def to_json(v):
    if isinstance(v, datetime.datetime): return {"$date": (v - datetime.datetime(1970, 1, 1, tzinfo=UTC)) // datetime.timedelta(milliseconds=1)}
    if isinstance(v, ObjectId): return {"$oid": str(v)}
    if isinstance(v, dict): return {k: to_json(x) for k, x in v.items()}
    if isinstance(v, list): return [to_json(x) for x in v]
    return v


def main():
    rng = random.Random(11)
    docs = [{f"f{i}": value(rng, 0) for i in range(rng.randint(1, 6))} for _ in range(400)]
    docs.append({"name": "Lin", "address": {"city": "Pune", "zip": "411001"}, "langs": ["Go", "SQL"]})
    js = """const {nqBson} = require(process.argv[1]);
      const fix = v => Array.isArray(v) ? v.map(fix) : v && typeof v==='object' ? (v.$date!=null ? new Date(v.$date) : v.$oid ? v : Object.fromEntries(Object.entries(v).map(([k, x])=> [k, fix(x)]))) : v;
      const docs = JSON.parse(require('fs').readFileSync(0, 'utf8'));
      console.log(JSON.stringify(docs.map(d=> Buffer.from(nqBson(fix(d)).bytes).toString('hex'))));"""
    out = subprocess.run(["node", "-e", js, str(ROOT / "src/js/40-nosql-0-doc.js")], input=json.dumps([to_json(d) for d in docs]), capture_output=True, text=True, check=True).stdout
    mine = json.loads(out)
    bad = [(d, a, bson.encode(d).hex()) for d, a in zip(docs, mine) if a != bson.encode(d).hex()]
    assert not bad, f"{len(bad)} documents differ, first: {bad[0]}"
    print(f"bson: {len(docs)} documents encode to the same bytes as PyMongo")


if __name__ == "__main__":
    main()
