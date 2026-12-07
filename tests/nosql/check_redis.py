"""The Redis model (src/js/40-nosql-1-redis.js) against a real redis-server: random command sequences, every reply compared.

Needs redis-server on PATH and the redis Python package. Run: python3 tests/nosql/check_redis.py
"""
import json, random, shutil, socket, subprocess, sys, time
from pathlib import Path
import redis

ROOT = Path(__file__).resolve().parents[2]
UNORDERED = {"SMEMBERS", "SINTER", "SUNION", "SDIFF", "KEYS"}

def gen(rng):
    keys = ["a", "b", "c", "list", "s1", "s2", "h", "z", "n"]
    k = lambda: rng.choice(keys)
    num = lambda: str(rng.choice([0, 1, 2, 5, -3, 10, 99]))
    word = lambda: rng.choice(["x", "y", "z", "red", "blue", "7", "3.5", "-2", ""])
    fl = lambda: rng.choice(["1", "2", "2.5", "-1", "10", "0", "1e2", "(1", "+inf", "-inf"])
    opts = [
        lambda: ["SET", k(), word()] + rng.choice([[], ["NX"], ["XX"], ["GET"], ["EX", "100"], ["PX", "5000"], ["NX", "GET"], ["KEEPTTL"], ["EX", "0"]]),
        lambda: ["GET", k()], lambda: ["SETNX", k(), word()], lambda: ["INCR", k()], lambda: ["INCRBY", k(), num()], lambda: ["DECRBY", k(), num()],
        lambda: ["APPEND", k(), word()], lambda: ["STRLEN", k()], lambda: ["MSET", k(), word(), k(), word()], lambda: ["MGET", k(), k(), k()],
        lambda: ["DEL", k(), k()], lambda: ["EXISTS", k(), k()], lambda: ["TYPE", k()], lambda: ["GETDEL", k()],
        lambda: ["EXPIRE", k(), rng.choice(["100", "50", "-1"])] + rng.choice([[], ["NX"], ["XX"], ["GT"], ["LT"]]), lambda: ["TTL", k()], lambda: ["PERSIST", k()],
        lambda: ["LPUSH", k(), word(), word()], lambda: ["RPUSH", k(), word()], lambda: ["LPOP", k()], lambda: ["RPOP", k(), "2"],
        lambda: ["LRANGE", k(), rng.choice(["0", "1", "-2"]), rng.choice(["-1", "0", "2", "5"])], lambda: ["LLEN", k()], lambda: ["LINDEX", k(), rng.choice(["0", "-1", "3"])], lambda: ["LTRIM", k(), "1", "-1"],
        lambda: ["SADD", k(), word(), word()], lambda: ["SREM", k(), word()], lambda: ["SMEMBERS", k()], lambda: ["SISMEMBER", k(), word()], lambda: ["SCARD", k()],
        lambda: ["SINTER", k(), k()], lambda: ["SUNION", k(), k()], lambda: ["SDIFF", k(), k()],
        lambda: ["HSET", k(), word(), word(), word(), word()], lambda: ["HGET", k(), word()], lambda: ["HGETALL", k()], lambda: ["HDEL", k(), word()],
        lambda: ["HINCRBY", k(), rng.choice(["n", "x"]), num()], lambda: ["HLEN", k()], lambda: ["HEXISTS", k(), word()], lambda: ["HKEYS", k()], lambda: ["HMGET", k(), word(), word()],
        lambda: ["ZADD", k()] + rng.choice([[], ["NX"], ["XX"], ["GT"], ["LT"], ["CH"], ["INCR"], ["XX", "CH"]]) + [fl().strip("("), word()] + rng.choice([[], [fl().strip("("), word()]]),
        lambda: ["ZINCRBY", k(), fl().strip("("), word()], lambda: ["ZSCORE", k(), word()], lambda: ["ZRANK", k(), word()], lambda: ["ZREVRANK", k(), word()],
        lambda: ["ZRANGE", k(), rng.choice(["0", "1"]), rng.choice(["-1", "2"])] + rng.choice([[], ["WITHSCORES"], ["REV"], ["REV", "WITHSCORES"]]),
        lambda: ["ZRANGE", k(), fl(), fl(), "BYSCORE"] + rng.choice([[], ["WITHSCORES"]]), lambda: ["ZRANGEBYSCORE", k(), fl(), fl()] + rng.choice([[], ["WITHSCORES"]]),
        lambda: ["ZCOUNT", k(), fl(), fl()], lambda: ["ZREM", k(), word()], lambda: ["ZCARD", k()], lambda: ["ZREMRANGEBYSCORE", k(), fl(), fl()], lambda: ["ZREVRANGE", k(), "0", "-1"],
        lambda: ["KEYS", rng.choice(["*", "s*", "?", "l*t"])], lambda: ["DBSIZE"], lambda: ["PING"],
    ]
    return [rng.choice(opts)() for _ in range(rng.randint(5, 40))]

def norm(cmd, v):
    if isinstance(v, bytes): return v.decode()
    if isinstance(v, list):
        out = [norm(cmd, x) for x in v]
        return sorted(out) if cmd.upper() in UNORDERED else out
    return v

def start_server(*args):
    """start a redis-server on a free port and wait until it answers; retries on a port race, fails loudly"""
    for attempt in range(5):
        s = socket.socket(); s.bind(("127.0.0.1", 0)); port = s.getsockname()[1]; s.close()
        srv = subprocess.Popen(["redis-server", "--port", str(port), "--bind", "127.0.0.1", "--save", "", *args], stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
        deadline = time.time() + 20
        while time.time() < deadline:
            if srv.poll() is not None:
                break   # exited early (for example the port was taken in between): try another port
            try:
                redis.Redis(port=port, protocol=2, socket_connect_timeout=1).ping()
                return srv, port
            except redis.ConnectionError:
                time.sleep(.1)
        out = srv.stdout.read() if srv.poll() is not None else ""
        stop(srv)
        print(f"redis-server attempt {attempt + 1} on port {port} did not answer; output: {out[-500:]!r}", file=sys.stderr)
    raise SystemExit("could not start redis-server " + " ".join(args))


def stop(srv):
    srv.terminate()
    try: srv.wait(10)
    except subprocess.TimeoutExpired: srv.kill(); srv.wait()


def main():
    if not shutil.which("redis-server"):
        print("redis-server not installed: skipped"); return
    srv, port = start_server("--appendonly", "no")
    try:
        rng = random.Random(20261207)
        cases = [gen(rng) for _ in range(400)]
        model = json.loads(subprocess.run(["node", str(ROOT / "tests/nosql/redis_model_run.cjs")], input=json.dumps(cases), capture_output=True, text=True, check=True).stdout)
        conn = redis.Connection(port=port, protocol=2); conn.connect()
        n = 0
        for cmds, replies in zip(cases, model):
            conn.send_command("FLUSHALL"); conn.read_response()
            for c, m in zip(cmds, replies):
                conn.send_command(*c)
                try: real = {"v": norm(c[0], conn.read_response())}
                except redis.ResponseError as e: real = {"err": str(e)}
                mine = {"v": norm(c[0], m["v"])} if "v" in m else m
                if "err" in real and "err" in mine:
                    # redis-py drops the error kind (ERR) from the message; WRONGTYPE and others stay
                    assert mine["err"] in (real["err"], "ERR " + real["err"]), f"{c}: redis {real} model {mine}"
                else:
                    assert real == mine, f"{c}: redis {real} model {mine}\nsequence {cmds}"
                n += 1
        print(f"redis model: {n} replies match redis-server {redis.Redis(port=port).info()['redis_version']}")
    finally:
        stop(srv)
    keyslots()

def keyslots():
    """CLUSTER KEYSLOT on a real cluster-mode server against the model's CRC16 hash slots"""
    import tempfile
    d = tempfile.mkdtemp()
    srv, port = start_server("--cluster-enabled", "yes", "--cluster-config-file", d + "/n.conf", "--dir", d)
    try:
        r = redis.Redis(port=port, protocol=2)
        rng = random.Random(5)
        keys = ["user:1000", "{user:1}:cart", "foo{}bar", "a{b}c{d}", "", "ünï", "session:" + "x" * 40] + ["k%d:%d" % (rng.randint(0, 9999), i) for i in range(300)]
        model = json.loads(subprocess.run(["node", "-e", "const {nqKeySlot}=require(process.argv[1]); console.log(JSON.stringify(JSON.parse(process.argv[2]).map(nqKeySlot)))", str(ROOT / "src/js/40-nosql-1-redis.js"), json.dumps(keys)], capture_output=True, text=True, check=True).stdout)
        real = [r.execute_command("CLUSTER KEYSLOT", k) for k in keys]
        assert real == model, [(k, a, b) for k, a, b in zip(keys, real, model) if a != b][:5]
        print(f"redis cluster slots: {len(keys)} keys match CLUSTER KEYSLOT")
    finally:
        stop(srv)

if __name__ == "__main__":
    main()
