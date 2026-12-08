"""Graph model (NqGraph in src/js/40-nosql-4-vector.js) against NetworkX and brute force, on seeded random graphs:
breadth-first hop counts, Dijkstra distances, connected components, PageRank, variable-length trails (relationship
uniqueness) and pattern matching. The graph databases lessons draw every number from these methods.
Run: python3 tests/nosql/check_graph.py"""
import json, random, subprocess
from collections import Counter
from pathlib import Path
import networkx as nx

ROOT = Path(__file__).resolve().parents[2]
JS = r"""
const {NqGraph} = require(process.argv[1]); const T = JSON.parse(process.argv[2]); const out = {};
const mk = (nodes, edges, label)=>{ const g = new NqGraph(); nodes.forEach(n=> g.addNode(n, label ? label(n) : 'N')); edges.forEach(([a, t, b, w])=> g.addEdge(a, t, b, {w})); return g; };
{ const g = mk(T.road.nodes, T.road.edges); const r = g.bfs('n0', null, 99, 'both'); out.bfs = Object.fromEntries(r.dist);
  const d = g.dijkstra('n0', 'w'); out.dij = Object.fromEntries(d.dist); out.path = d.path(T.road.nodes[T.road.nodes.length - 1]); }
{ const g = mk(T.comp.nodes, T.comp.edges); out.comp = g.components(['A', 'B']).map(c=> c.slice().sort()); }
{ const g = mk(T.web.nodes, T.web.edges); const h = g.pagerank(.85, 200); out.pr = Object.fromEntries(h[h.length - 1]); const h5 = g.pagerank(.5, 200); out.pr5 = Object.fromEntries(h5[h5.length - 1]); }
{ const g = mk(T.small.nodes, T.small.edges); const t = g.trails('n0', 'F', 5, 'both'); out.trails = t.per.map(x=> [x.paths, x.ends.length]); }
{ const g = mk(T.bip.nodes, T.bip.edges, n=> n[0]==='p' ? 'Person' : 'Movie');
  out.costar = g.match({vars:{a:'Person', m:'Movie', b:'Person'}, edges:[['a', 'ACTED_IN', 'm'], ['b', 'ACTED_IN', 'm']]}).rows.length;
  out.actdir = g.match({vars:{p:'Person', m:'Movie'}, edges:[['p', 'ACTED_IN', 'm'], ['p', 'DIRECTED', 'm']]}).rows.length; }
console.log(JSON.stringify(out));
"""
rng = random.Random(11)
def rand_edges(n, m, types=("R",)):
    seen, out = set(), []
    while len(out) < m:
        a, b = rng.randrange(n), rng.randrange(n)
        if a == b or (a, b) in seen: continue
        seen.add((a, b)); out.append([f"n{a}", rng.choice(types), f"n{b}", rng.randint(1, 20)])
    return out
T = {
  "road": {"nodes": [f"n{i}" for i in range(60)], "edges": rand_edges(60, 150)},
  "comp": {"nodes": [f"n{i}" for i in range(80)], "edges": rand_edges(80, 70, ("A", "B", "C"))},
  "web": {"nodes": [f"n{i}" for i in range(50)], "edges": rand_edges(50, 140)},
  "small": {"nodes": [f"n{i}" for i in range(10)], "edges": rand_edges(10, 19, ("F",))},
}
people, films = [f"p{i}" for i in range(12)], [f"m{i}" for i in range(6)]
bip = []
for p in people:
    for m in rng.sample(films, rng.randint(1, 3)): bip.append([p, "ACTED_IN", m, 1])
    if rng.random() < .4: bip.append([p, "DIRECTED", rng.choice(films), 1])
T["bip"] = {"nodes": people + films, "edges": bip}
r = subprocess.run(["node", "-e", JS, str(ROOT / "src/js/40-nosql-4-vector.js"), json.dumps(T)], capture_output=True, text=True)
assert r.returncode == 0, r.stderr
out = json.loads(r.stdout)
n = 0

# hop counts and Dijkstra ignore direction (roads); NetworkX on the undirected multigraph with the cheapest parallel edge
G = nx.Graph()
G.add_nodes_from(T["road"]["nodes"])
for a, _, b, w in T["road"]["edges"]:
    if not G.has_edge(a, b) or G[a][b]["w"] > w: G.add_edge(a, b, w=w)
assert out["bfs"] == dict(nx.single_source_shortest_path_length(G, "n0")), "BFS hop counts"; n += 1
assert out["dij"] == dict(nx.single_source_dijkstra_path_length(G, "n0", weight="w")), "Dijkstra distances"; n += 1
last = T["road"]["nodes"][-1]
if out["path"]:
    assert sum(G[a][b]["w"] for a, b in zip(out["path"], out["path"][1:])) == nx.dijkstra_path_length(G, "n0", last, weight="w"); n += 1

C = nx.Graph(); C.add_nodes_from(T["comp"]["nodes"]); C.add_edges_from((a, b) for a, t, b, _ in T["comp"]["edges"] if t in ("A", "B"))
assert sorted(out["comp"]) == sorted(sorted(c) for c in nx.connected_components(C)), "components"; n += 1

W = nx.DiGraph(); W.add_nodes_from(T["web"]["nodes"]); W.add_edges_from((a, b) for a, _, b, _ in T["web"]["edges"])
assert any(W.out_degree(x) == 0 for x in W), "the web graph should have a page without links"
for d, key in ((.85, "pr"), (.5, "pr5")):
    ref = nx.pagerank(W, alpha=d, tol=1e-12, max_iter=1000)
    assert max(abs(ref[k] - out[key][k]) for k in ref) < 1e-9, f"PageRank d={d}"; n += 1

# trails: every walk of 1..5 edges from n0 that never reuses an edge (Cypher's relationship uniqueness), by brute force
E = [(a, b) for a, _, b, _ in T["small"]["edges"]]
per = [Counter() for _ in range(5)]
def walk(at, used, depth):
    if depth == 5: return
    for i, (a, b) in enumerate(E):
        if i in used or at not in (a, b): continue
        to = b if at == a else a
        per[depth][to] += 1
        walk(to, used | {i}, depth + 1)
walk("n0", frozenset(), 0)
assert out["trails"] == [[sum(c.values()), len([k for k in c if k != "n0"])] for c in per], (out["trails"], per); n += 1

# pattern matching by brute force over every binding
acted = {(p, m) for p, t, m, _ in bip if t == "ACTED_IN"}
acted_list = [(p, m) for p, t, m, _ in bip if t == "ACTED_IN"]
directed = [(p, m) for p, t, m, _ in bip if t == "DIRECTED"]
costar = sum(1 for i, (a, m) in enumerate(acted_list) for j, (b, m2) in enumerate(acted_list) if m == m2 and i != j)
assert out["costar"] == costar, (out["costar"], costar); n += 1
actdir = sum(1 for (p, m) in acted_list for (q, m2) in directed if p == q and m == m2)
assert out["actdir"] == actdir, (out["actdir"], actdir); n += 1
print(f"graph model: {n} checks match NetworkX and brute force (Dijkstra, BFS, components, PageRank, trails, patterns)")
