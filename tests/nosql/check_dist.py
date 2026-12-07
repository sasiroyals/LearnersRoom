"""Distributed models (src/js/40-nosql-3-dist.js): Murmur3 tokens against the DataStax Cassandra driver, and the
behaviour the lessons rely on (quorum overlap, read repair, hinted handoff, elections, rollback, LSM reads).
Run: python3 tests/nosql/check_dist.py"""
import json, random, subprocess
from pathlib import Path
from cassandra.murmur3 import murmur3

ROOT = Path(__file__).resolve().parents[2]
rng = random.Random(3)
keys = ["", "a", "user:42", "ünïcødé", "x" * 15, "y" * 16, "z" * 17, "partition-key-that-is-long-enough-for-two-blocks"] + ["".join(rng.choice("abcdef0123456789-ÿé") for _ in range(rng.randint(0, 40))) for _ in range(400)]
out = subprocess.run(["node", "-e", "const {nqMurmur3}=require(process.argv[1]); console.log(JSON.stringify(JSON.parse(process.argv[2]).map(k=> nqMurmur3(k).toString())))", str(ROOT / "src/js/40-nosql-3-dist.js"), json.dumps(keys)], capture_output=True, text=True, check=True).stdout
mine = [int(x) for x in json.loads(out)]
real = [murmur3(k.encode()) for k in keys]
bad = [(k, a, b) for k, a, b in zip(keys, real, mine) if a != b]
assert not bad, bad[:3]
print(f"murmur3: {len(keys)} tokens match the Cassandra driver")
r = subprocess.run(["node", str(ROOT / "tests/nosql/dist_behaviour.cjs")], capture_output=True, text=True)
print(r.stdout.strip()); assert r.returncode == 0, r.stderr
