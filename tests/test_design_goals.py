"""Every "Run it yourself" goal of every System Design problem and concept must be reachable in the live model.

This mirrors plModel / plGoalMet / plChaos in src/js/13-play.js and searches for a server count per part that meets
each goal. A goal no learner can reach would be a fake goal, so this fails the build instead."""
import math
import tomllib
from pathlib import Path

import pytest

from aisd_serve import embed, guard, rerank, serve, vector

DESIGN = Path(__file__).resolve().parent.parent / "content" / "design"
FILES = sorted(p for p in DESIGN.glob("*.toml") if p.name not in ("catalog.toml", "glossary.toml"))
# concepts share the same live-traffic model; a concept without a [play] section has only a lab
FILES += sorted(p for p in (DESIGN / "concepts").glob("*.toml")
                if p.name != "catalog.toml" and "play" in tomllib.loads(p.read_text()))
# AI System Design (content/ai-sd/) uses the same model; its GPU servers work their capacity out with aisd_serve
AISD = DESIGN.parent / "ai-sd"
FILES += sorted(p for p in [*AISD.glob("*.toml"), *(AISD / "concepts").glob("*.toml")]
                if p.name != "catalog.toml" and "play" in tomllib.loads(p.read_text()))
CAP = {"semcache": round(vector(n=1e6, dims=384)["qps"]), "guard": round(guard()["qps"]), "gpu": 20, "vector": round(vector()["qps"]), "embed": round(embed()["query_s"]), "client": 1e9, "ext": 1e9, "cdn": 1e6, "lb": 50000, "gateway": 20000, "service": 3000, "worker": 1000, "cache": 80000,
       "db": 4000, "queue": 20000, "stream": 50000, "store": 5000, "search": 3000, "dns": 50000}
MS = {"semcache": vector(n=1e6, dims=384)["ms"] + 1, "guard": guard()["ms"], "gpu": 300, "vector": vector()["ms"], "embed": embed()["query_ms"], "client": 0, "ext": 60, "cdn": 1, "lb": 1, "gateway": 1, "service": 2, "worker": 5, "cache": 1, "db": 5, "queue": 3,
      "stream": 3, "store": 30, "search": 20, "dns": 2}
COST = {"semcache": round(vector(n=1e6, dims=384)["usd_month"]), "guard": round(guard()["usd_hour"] * 730), "gpu": 5000, "vector": round(vector()["usd_month"]), "embed": round(embed()["usd_hour"] * 730), "client": 0, "ext": 0, "cdn": 400, "lb": 200, "gateway": 150, "service": 120, "worker": 120, "cache": 300, "db": 900,
        "queue": 150, "stream": 400, "store": 100, "search": 600, "dns": 100}
SLIDER = sorted({round(10 ** (2 + v / 1000 * 3.3)) for v in range(1001)})


class Model:
    def __init__(self, d):
        self.play, self.kind = d["play"], {n["id"]: n["kind"] for n in d["node"]}
        over = {o["id"]: o for o in self.play.get("node", [])}
        self.ids = list(dict.fromkeys(i for f in self.play["flow"] for i in f["path"]))
        self.set = {}
        for i in self.ids:
            k, o = self.kind[i], over.get(i, {})
            if "serve" in o:  # a GPU model server: plSet works capacity, first-token time and price out with aiServe
                S = serve(**o["serve"])
                self.set[i] = dict(cap=S["rps"], ms=S["ttft"] * 1000, cost=S["usd_hour"] * 730, n0=o.get("n", 1),
                                   max=o.get("max", 40), fixed=False)
                continue
            if "guard" in o:  # a guardrail classifier: aiGuard
                Gd = guard(**o["guard"])
                self.set[i] = dict(cap=Gd["qps"], ms=Gd["ms"], cost=Gd["usd_hour"] * 730, n0=o.get("n", 1), max=o.get("max", 40), fixed=False)
                continue
            if "rerank" in o:  # a cross-encoder reranker: aiRerank
                R = rerank(**o["rerank"])
                self.set[i] = dict(cap=R["qps"], ms=R["ms"], cost=R["usd_hour"] * 730, n0=o.get("n", 1), max=o.get("max", 40), fixed=False)
                continue
            if "vec" in o or "embed" in o:  # a vector store copy or an embedding service: aiVector / aiEmbed
                V = vector(**o["vec"]) if "vec" in o else None
                E = embed(**o["embed"]) if "embed" in o else None
                chunks = E and "chunk" in o["embed"]  # embedding documents: chunks a second
                self.set[i] = dict(cap=V["qps"] if V else E["chunk_s"] if chunks else E["query_s"],
                                   ms=V["ms"] if V else 1000 * (0.005 + o["embed"]["chunk"] / E["tok_s"]) if chunks else E["query_ms"],
                                   cost=V["usd_month"] if V else E["usd_hour"] * 730, n0=o.get("n", 1), max=o.get("max", 40), fixed=False)
                continue
            self.set[i] = dict(cap=o.get("cap", CAP[k]), ms=o.get("ms", MS[k]), cost=o.get("cost", COST[k]), n0=o.get("n", 1),
                               max=o.get("max", 40), fixed=k in ("client", "ext"))

    def run(self, rps, n, cache=True):
        load, util, lat, drop = {}, {}, {}, {}
        flows = []
        for f in self.play["flow"]:
            hit = f.get("hit", 0.9) if cache and f.get("cache") and n[f["cache"]] > 0 else 0
            hops, share = [], 1
            for i in f["path"]:
                if f.get("cache") == i and (not cache or n[i] == 0):
                    continue
                hops.append((i, share))
                if f.get("cache") == i:
                    share *= 1 - hit
            flows.append((f, hops, hit))
        for f, hops, _ in flows:
            for i, s in hops:
                load[i] = load.get(i, 0) + rps * f["share"] * s
        for i, ld in load.items():
            S = self.set[i]
            k = 1 if S["fixed"] else n[i]
            if not k:
                util[i], drop[i], lat[i] = math.inf, 1, 0
                continue
            u = ld / (S["cap"] * k)
            util[i] = u
            drop[i] = 1 - 1 / u if u > 1 else 0
            lat[i] = S["ms"] * 25 if u >= 1 else S["ms"] / max(0.06, 1 - u)
        served = total = lat_sum = worst = 0
        for f, hops, hit in flows:
            ok, base = 1, self.play.get("internet", 40)
            for i, s in hops:
                ok *= 1 - s * drop[i]
            hit_l = miss_l = 0
            before = True
            for i, _ in hops:
                if before:
                    hit_l += lat[i]
                miss_l += lat[i]
                if i == f.get("cache"):
                    before = False
            avg = base + (hit * hit_l + (1 - hit) * miss_l if f.get("cache") and hit else miss_l)
            served += rps * f["share"] * ok
            total += rps * f["share"]
            lat_sum += avg * f["share"]
            worst = max(worst, base + miss_l)
        err = max(0, 1 - served / total) if total else 0
        p95 = round(max(lat_sum * 1.3, worst * (1.6 if err > 0.001 else 1.15)))
        cost = sum(0 if self.set[i]["fixed"] else self.set[i]["cost"] * n[i] for i in self.ids)
        return dict(util=util, err=err, p95=p95, cost=cost, load=load)

    def kill(self, rps, n, cache):
        """plChaos: one server of the busiest part on the path (a service if there is one) goes away."""
        m = self.run(rps, n, cache)
        ids = sorted((i for i in self.ids if not self.set[i]["fixed"] and n[i] > 0 and m["load"].get(i, 0) > 0),
                     key=lambda i: -m["util"].get(i, 0))
        pick = next((i for i in ids if self.kind[i] == "service"), ids[0] if ids else None)
        n = dict(n)
        if pick:
            n[pick] -= 1
        return n

    def met(self, g, m):
        return ((not g.get("p95") or m["p95"] <= g["p95"]) and ("err" not in g or m["err"] * 100 <= g["err"])
                and (not g.get("cost") or m["cost"] <= g["cost"])
                and (not g.get("overload") or m["util"].get(g["overload"], 0) > 1))

    def reachable(self, g):
        cache = g.get("cache", True)
        rps_list = [next(r for r in SLIDER if r >= g["rps"])] if g.get("rps") else SLIDER[::25] + [SLIDER[-1]]
        for rps in rps_list:
            if g.get("overload"):
                n = {i: max(1, self.set[i]["n0"]) for i in self.ids}
                if self.met(g, self.run(rps, n, cache)):
                    return True
                continue
            for target in (0.95, 0.9, 0.85, 0.8, 0.75, 0.7, 0.6, 0.5, 0.4, 0.3):
                n = {i: self.set[i]["n0"] for i in self.ids}
                # size every part so it sits at or below the target, plus one spare when a server will be killed
                for i in self.ids:
                    S = self.set[i]
                    if S["fixed"]:
                        continue
                    ld = self.run(rps, {**n, **{j: max(1, n[j]) for j in self.ids}}, cache)["load"].get(i, 0)
                    need = math.ceil(ld / (S["cap"] * target)) if ld else S["n0"]
                    n[i] = min(S["max"], max(1 if ld else S["n0"], need + (1 if g.get("killed") and ld else 0)))
                trial = self.kill(rps, n, cache) if g.get("killed") else n
                if self.met(g, self.run(rps, trial, cache)):
                    return True
        return False


@pytest.mark.parametrize("path", FILES, ids=lambda p: p.stem)
def test_goals_reachable(path):
    d = tomllib.loads(path.read_text())
    M = Model(d)
    for g in d["play"]["goal"]:
        assert M.reachable(g), f"goal cannot be reached in the live model: {g['text']}"


@pytest.mark.parametrize("path", FILES, ids=lambda p: p.stem)
def test_more_traffic_hurts(path):
    """the playground must react: at the top of the slider something is overloaded"""
    d = tomllib.loads(path.read_text())
    M = Model(d)
    n = {i: M.set[i]["n0"] for i in M.ids}
    low, high = M.run(100, n), M.run(SLIDER[-1], n)
    assert high["err"] > low["err"] and high["p95"] > low["p95"]
