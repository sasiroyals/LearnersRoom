import {
  DS_EXT,
  DS_LES,
  ds,
  dsGo,
  dsModOf,
  dsOpen,
  renderDsa
} from "./c.5HXJG2OL.js";
import {
  I150
} from "./c.F22LBPQ7.js";
import "./c.BMWK6SOT.js";
import {
  DS_EASE,
  DS_ICON,
  alAdd,
  alCells,
  alPtr,
  alTreeSvg,
  dsCodeHidden,
  dsMorph,
  dsNarrow,
  dsReduce
} from "./c.RWPEW3MO.js";
import {
  pyJudgeSend,
  pyJudgeStart,
  pyJudgeStop
} from "./c.RPUAZKBY.js";

// src/js/gen/i150.I150_TOPICS.js
var I150_TOPICS = [{ "id": "arrays", "title": "Arrays", "count": 6 }, { "id": "strings", "title": "Strings", "count": 7 }, { "id": "hash-maps", "title": "Hash Maps and Sets", "count": 9 }, { "id": "two-pointers", "title": "Two Pointers", "count": 12 }, { "id": "sliding-window", "title": "Sliding Window", "count": 4 }, { "id": "prefix-sum", "title": "Prefix Sum", "count": 1 }, { "id": "matrix", "title": "Matrix", "count": 5 }, { "id": "intervals", "title": "Intervals", "count": 4 }, { "id": "stack", "title": "Stack", "count": 6 }, { "id": "linked-lists", "title": "Linked Lists", "count": 13 }, { "id": "binary-search", "title": "Binary Search", "count": 8 }, { "id": "trees", "title": "Trees", "count": 23 }, { "id": "graphs", "title": "Graphs", "count": 9 }, { "id": "tries", "title": "Tries", "count": 3 }, { "id": "heaps", "title": "Heaps", "count": 5 }, { "id": "backtracking", "title": "Backtracking", "count": 8 }, { "id": "greedy", "title": "Greedy", "count": 4 }, { "id": "dp", "title": "Dynamic Programming", "count": 15 }, { "id": "bits", "title": "Bit Manipulation", "count": 5 }, { "id": "math", "title": "Math", "count": 3 }];

// src/js/gen/i150.I150_TAGS.js
var I150_TAGS = { "arrays": "Arrays", "strings": "Strings", "hash-maps": "Hash Maps and Sets", "two-pointers": "Two Pointers", "sliding-window": "Sliding Window", "prefix-sum": "Prefix Sum", "matrix": "Matrix", "intervals": "Intervals", "stack": "Stack", "linked-lists": "Linked Lists", "binary-search": "Binary Search", "trees": "Trees", "graphs": "Graphs", "tries": "Tries", "heaps": "Heaps", "backtracking": "Backtracking", "greedy": "Greedy", "dp": "Dynamic Programming", "bits": "Bit Manipulation", "math": "Math", "divide-conquer": "Divide and Conquer", "queue": "Queue", "recursion": "Recursion", "sorting": "Sorting", "design": "Design", "bfs": "Breadth-first search", "dfs": "Depth-first search", "simulation": "Simulation", "counting": "Counting" };

// src/js/gen/i150.I150_HARNESS.js
var I150_HARNESS = `"""Test harness for Important 150.

The same file runs in three places:
  * in the browser, inside Pyodide in a Web Worker (src/js/29-i150-judge.js),
  * in CPython, in tests/test_i150.py, to check every reference solution,
  * in tools/i150.py, to fill in expected answers from the reference solution.

A problem's signature is written once, Java style ("int[] twoSum(int[] nums, int target)").
The Python function is the snake_case name (two_sum). Arguments and results travel as JSON;
ListNode and TreeNode are converted from and to plain lists here.
"""
import io
import json
import re
import sys
import time
import traceback

# ---------------------------------------------------------------- data structures given to students


class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

    def __repr__(self):
        return f"ListNode({self.val})"


class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right

    def __repr__(self):
        return f"TreeNode({self.val})"


class RandomNode:
    """A linked-list node with a second pointer, random, that can point at any node of the list or be None."""
    def __init__(self, val=0, next=None, random=None):
        self.val = val
        self.next = next
        self.random = random

    def __repr__(self):
        return f"RandomNode({self.val})"


class NextNode:
    """A binary-tree node with one more pointer, next, to the node on its right on the same level."""
    def __init__(self, val=0, left=None, right=None, next=None):
        self.val = val
        self.left = left
        self.right = right
        self.next = next

    def __repr__(self):
        return f"NextNode({self.val})"


class GraphNode:
    """A node of an undirected graph: a value and the list of its neighbours."""
    def __init__(self, val=0, neighbors=None):
        self.val = val
        self.neighbors = neighbors if neighbors is not None else []

    def __repr__(self):
        return f"GraphNode({self.val})"


class QuadNode:
    """A node of a quad tree. A leaf has is_leaf True and val 0 or 1; an inner node has four children."""
    def __init__(self, val=0, is_leaf=False, top_left=None, top_right=None, bottom_left=None, bottom_right=None):
        self.val = val
        self.is_leaf = is_leaf
        self.top_left = top_left
        self.top_right = top_right
        self.bottom_left = bottom_left
        self.bottom_right = bottom_right

    def __repr__(self):
        return f"QuadNode({'leaf ' + str(self.val) if self.is_leaf else 'split'})"


NODE_TYPES = (ListNode, TreeNode, RandomNode, NextNode, GraphNode, QuadNode)


def to_list_node(values):
    head = None
    for v in reversed(values or []):
        head = ListNode(v, head)
    return head


def from_list_node(head, limit=100000):
    out = []
    while head is not None:
        out.append(head.val)
        head = head.next
        if len(out) > limit:
            raise ValueError("the list has a cycle (or is far too long)")
    return out


def to_tree(values):
    """Level order with None for a missing child, like [3, 9, 20, None, None, 15, 7]."""
    if not values or values[0] is None:
        return None
    nodes = [None if v is None else TreeNode(v) for v in values]
    kids = iter(nodes[1:])
    for node in nodes:
        if node is None:
            continue
        node.left = next(kids, None)
        node.right = next(kids, None)
    return nodes[0]


def to_loop_list(v):
    """{"nodes": [3, 1, 4], "tail_to": 1}: a list whose last node points back at node 1 (-1: no loop)."""
    head = to_list_node(v["nodes"])
    if head is not None and v.get("tail_to", -1) >= 0:
        nodes, cur = [], head
        while cur:
            nodes.append(cur)
            cur = cur.next
        nodes[-1].next = nodes[v["tail_to"]]
    return head


def to_random_list(pairs):
    """[[7, null], [13, 0]]: each node's value and the index its random pointer points at."""
    nodes = [RandomNode(v) for v, _ in pairs]
    for i, (_, r) in enumerate(pairs):
        if i + 1 < len(nodes):
            nodes[i].next = nodes[i + 1]
        nodes[i].random = nodes[r] if r is not None else None
    return nodes[0] if nodes else None


def from_random_list(head, limit=100000):
    nodes, index, cur = [], {}, head
    while cur is not None:
        if not isinstance(cur, RandomNode):
            raise TypeError(f"the list holds a {type(cur).__name__}, not a RandomNode")
        if id(cur) in index or len(nodes) > limit:
            raise ValueError("the list has a cycle along next")
        index[id(cur)] = len(nodes)
        nodes.append(cur)
        cur = cur.next
    out = []
    for n in nodes:
        if n.random is not None and id(n.random) not in index:
            raise ValueError(f"the random pointer of node {n.val} points outside the returned list")
        out.append([n.val, index[id(n.random)] if n.random is not None else None])
    return out


def to_next_tree(values):
    if not values or values[0] is None:
        return None
    nodes = [None if v is None else NextNode(v) for v in values]
    kids = iter(nodes[1:])
    for node in nodes:
        if node is None:
            continue
        node.left = next(kids, None)
        node.right = next(kids, None)
    return nodes[0]


def from_next_tree(root):
    """Each level as read by following next from its leftmost node."""
    out, level = [], [root] if root else []
    while level:
        row, cur, seen = [], level[0], set()
        while cur is not None:
            if id(cur) in seen or len(row) > 100000:
                raise ValueError("the next pointers go round in a loop")
            seen.add(id(cur))
            row.append(cur.val)
            cur = cur.next
        out.append(row)
        level = [c for n in level for c in (n.left, n.right) if c is not None]
    return out


def to_graph(adj):
    """[[2, 4], [1, 3], ...]: node i + 1's neighbours. Returns node 1, or None for an empty graph."""
    nodes = [GraphNode(i + 1) for i in range(len(adj))]
    for i, ns in enumerate(adj):
        nodes[i].neighbors = [nodes[j - 1] for j in ns]
    return nodes[0] if nodes else None


def from_graph(node, limit=100000):
    """Adjacency lists by value, each sorted, so any order of neighbours in the copy is accepted."""
    if node is None:
        return []
    seen, order = {id(node): node}, [node]
    for n in order:
        for m in n.neighbors:
            if id(m) not in seen:
                seen[id(m)] = m
                order.append(m)
        if len(order) > limit:
            raise ValueError("the graph is far too big")
    vals = sorted(n.val for n in order)
    if vals != list(range(1, len(order) + 1)):
        raise ValueError(f"the returned graph's values are {vals[:20]}, not 1 to {len(order)}")
    by = {n.val: n for n in order}
    return [sorted(m.val for m in by[v].neighbors) for v in vals]  # the order of a node's neighbours does not matter


def from_quad(node, depth=0):
    """A leaf is its value, 0 or 1; an inner node is [top left, top right, bottom left, bottom right]."""
    if node is None or depth > 40:
        raise ValueError("a quad tree node is missing (or the tree is far too deep)")
    if node.is_leaf:
        return 1 if node.val else 0
    return [from_quad(c, depth + 1) for c in (node.top_left, node.top_right, node.bottom_left, node.bottom_right)]


def reachable(roots):
    """ids of every node reachable from the arguments, to check a copy shares none of them."""
    seen, todo = set(), [r for r in roots if isinstance(r, NODE_TYPES)]
    while todo:
        o = todo.pop()
        if id(o) in seen:
            continue
        seen.add(id(o))
        for k in ("next", "random", "left", "right"):
            x = getattr(o, k, None)
            if isinstance(x, NODE_TYPES):
                todo.append(x)
        todo += [m for m in getattr(o, "neighbors", []) if isinstance(m, NODE_TYPES)]
    return seen


def from_tree(root):
    out, queue, i = [], [root], 0
    while i < len(queue):
        node = queue[i]
        i += 1
        if node is None:
            out.append(None)
            continue
        out.append(node.val)
        queue.append(node.left)
        queue.append(node.right)
        if len(out) > 200000:
            raise ValueError("the tree is far too big (does it contain a cycle?)")
    while out and out[-1] is None:
        out.pop()
    return out


# ---------------------------------------------------------------- signatures

SIG = re.compile(r"^\\s*([\\w<>\\[\\], ]+?)\\s+(\\w+)\\s*\\((.*)\\)\\s*$")


def split_params(text):
    out, depth, cur = [], 0, ""
    for ch in text:
        if ch == "<":
            depth += 1
        elif ch == ">":
            depth -= 1
        if ch == "," and depth == 0:
            out.append(cur.strip())
            cur = ""
        else:
            cur += ch
    if cur.strip():
        out.append(cur.strip())
    return [tuple(p.rsplit(" ", 1)) for p in out]


def snake(name):
    return re.sub(r"(?<=[a-z0-9])([A-Z])|(?<=[A-Z])([A-Z])(?=[a-z])", lambda m: "_" + (m.group(1) or m.group(2)), name).lower()


def parse_sig(sig):
    m = SIG.match(sig)
    if not m:
        raise ValueError(f"bad signature: {sig}")
    ret, name, params = m.groups()
    return {"ret": ret.strip(), "name": name, "py": snake(name), "params": split_params(params)}


PY_TYPE = {
    "int": "int", "long": "int", "double": "float", "boolean": "bool", "String": "str", "char": "str",
    "int[]": "list[int]", "long[]": "list[int]", "double[]": "list[float]", "boolean[]": "list[bool]",
    "char[]": "list[str]", "String[]": "list[str]", "int[][]": "list[list[int]]", "char[][]": "list[list[str]]",
    "String[][]": "list[list[str]]", "List<Integer>": "list[int]", "List<String>": "list[str]",
    "List<List<Integer>>": "list[list[int]]", "List<List<String>>": "list[list[str]]",
    "ListNode": "ListNode | None", "TreeNode": "TreeNode | None", "ListNode[]": "list[ListNode | None]", "void": "None",
    "RandomNode": "RandomNode | None", "NextNode": "NextNode | None", "GraphNode": "GraphNode | None", "QuadNode": "QuadNode",
    "List<Double>": "list[float]", "List<List<Double>>": "list[list[float]]",
}


NODE_NOTES = {
    "RandomNode": "RandomNode(val, next=None, random=None) has .val, .next and .random",
    "NextNode": "NextNode(val, left=None, right=None, next=None) has .val, .left, .right and .next",
    "GraphNode": "GraphNode(val, neighbors=None) has .val and .neighbors, a list of GraphNode",
    "QuadNode": "QuadNode(val, is_leaf, top_left, top_right, bottom_left, bottom_right); a leaf has is_leaf True and val 1 or 0",
}


def node_notes(spec, java=False):
    """One comment line for each of the less common node classes a problem uses, so a student knows its fields."""
    sigs = spec["methods"] if spec.get("kind") == "design" else [spec["sig"]]
    text = " ".join(sigs)
    out = []
    for k, note in NODE_NOTES.items():
        if re.search(r"\\b" + k + r"\\b", text):
            if java:
                note = note.replace("is_leaf True", "isLeaf true").replace("val 1 or 0", "val true or false").replace("=None", "")
                note = note.replace("is_leaf", "isLeaf").replace("top_left, top_right, bottom_left, bottom_right", "topLeft, topRight, bottomLeft, bottomRight")
                note = re.sub(r"\\.(?=[a-z])", "", note)
            out.append(("// " if java else "# ") + note)
    return "".join(line + "\\n" for line in out)


def py_starter(spec):
    """The empty function a student starts from."""
    return node_notes(spec) + _py_starter(spec)


def _py_starter(spec):
    if spec.get("kind") == "design":
        lines = [f"class {spec['cls']}:"]
        for m in spec["methods"]:
            s = parse_sig(m if " " in m.split("(")[0] else "void " + m)
            args = ", ".join(["self"] + [f"{n}: {PY_TYPE.get(t, t)}" for t, n in s["params"]])
            if s["name"] == spec["cls"]:
                lines += [f"    def __init__({args}):", "        pass", ""]
            else:
                lines += [f"    def {s['py']}({args}) -> {PY_TYPE.get(s['ret'], s['ret'])}:", "        pass", ""]
        return "\\n".join(lines).rstrip() + "\\n"
    s = parse_sig(spec["sig"])
    args = ", ".join(f"{n}: {PY_TYPE.get(t, t)}" for t, n in s["params"])
    return f"def {s['py']}({args}) -> {PY_TYPE.get(s['ret'], s['ret'])}:\\n    # Write your code here\\n    pass\\n"


# ---------------------------------------------------------------- converting values


def arg_in(t, v):
    if t == "ListNode":
        return to_loop_list(v) if isinstance(v, dict) else to_list_node(v)
    if t == "RandomNode":
        return to_random_list(v)
    if t == "NextNode":
        return to_next_tree(v)
    if t == "GraphNode":
        return to_graph(v)
    if t == "TreeNode":
        return to_tree(v)
    if t == "ListNode[]":
        return [to_list_node(x) for x in v]
    if isinstance(v, list):
        return json.loads(json.dumps(v))  # a fresh copy, so one test cannot change another
    return v


def value_out(t, v):
    if t == "RandomNode" or isinstance(v, RandomNode):
        return from_random_list(v)
    if t == "NextNode" or isinstance(v, NextNode):
        return from_next_tree(v)
    if t == "GraphNode" or isinstance(v, GraphNode):
        return from_graph(v)
    if t == "QuadNode" or isinstance(v, QuadNode):
        return from_quad(v)
    if t == "ListNode" or isinstance(v, ListNode):
        return from_list_node(v)
    if t == "TreeNode" or isinstance(v, TreeNode):
        return from_tree(v)
    if isinstance(v, tuple):
        v = list(v)
    if isinstance(v, (set, frozenset)):
        v = sorted(v)
    if isinstance(v, list):
        return [value_out(None, x) for x in v]
    if isinstance(v, float) and v == int(v) and t in ("int", "long"):
        return int(v)
    return v


def same(cmp, got, want):
    """Compare a result with the expected one, the way the problem says."""
    if cmp == "float":  # a number, or a list of numbers, within 1e-5
        if isinstance(want, list):
            return isinstance(got, list) and len(got) == len(want) and all(same("float", g, w) for g, w in zip(got, want))
        return isinstance(got, (int, float)) and not isinstance(got, bool) and abs(got - want) <= 1e-5 * max(1, abs(want))
    if cmp == "sorted":
        return isinstance(got, list) and sorted(got, key=json.dumps) == sorted(want, key=json.dumps)
    if cmp == "pick":  # {"any": [...]} in the expected answer accepts any one of those values there
        if isinstance(want, dict) and "any" in want:
            return any(same("pick", got, w) for w in want["any"])
        if isinstance(want, list):
            return isinstance(got, list) and len(got) == len(want) and all(same("pick", g, w) for g, w in zip(got, want))
        return same("exact", got, want)
    if cmp == "nested":
        def norm(x):
            return sorted((sorted(i, key=json.dumps) if isinstance(i, list) else i for i in x), key=json.dumps)
        return isinstance(got, list) and all(isinstance(i, list) for i in got) and norm(got) == norm(want)
    if cmp == "outer":  # the order of the lists does not matter, the order inside each one does
        return isinstance(got, list) and sorted(got, key=json.dumps) == sorted(want, key=json.dumps)
    if isinstance(want, bool) or isinstance(got, bool):
        return type(got) is type(want) and got == want
    return got == want


# ---------------------------------------------------------------- running a test


def split_test(line):
    """'[[2, 7, 11, 15], 9] -> [0, 1]' gives (args, expect); the expect part is optional."""
    for m in re.finditer(r"\\s->\\s", line):
        left = line[: m.start()]
        try:
            args = json.loads(left)
        except ValueError:
            continue
        return args, json.loads(line[m.end():])
    return json.loads(line), None


ANY = re.compile(r'\\{"any": \\[([^\\[\\]{}]*)\\]\\}')


def short(v, n=400):
    s = ANY.sub(lambda m: m.group(1).replace(", ", " or "), json.dumps(v))  # {"any": [3, 7]} reads "3 or 7"
    return s if len(s) <= n else s[: n - 1] + "…"


def user_error(e):
    """Only the lines of the student's own code, not the harness."""
    tb = traceback.extract_tb(e.__traceback__)
    mine = [f for f in tb if f.filename == "solution.py"]
    where = f" (line {mine[-1].lineno})" if mine else ""
    return f"{type(e).__name__}: {e}{where}", (mine[-1].lineno if mine else None)


def load(code):
    scope = {"ListNode": ListNode, "TreeNode": TreeNode, "RandomNode": RandomNode, "NextNode": NextNode, "GraphNode": GraphNode,
             "QuadNode": QuadNode, "List": list, "Optional": None, "__name__": "solution"}
    exec("from typing import List, Optional\\nimport collections, heapq, math, bisect, functools, itertools\\n", scope)
    exec(compile(code, "solution.py", "exec"), scope)
    return scope


def run_one(scope, spec, args):
    if spec.get("kind") == "design":
        names, params = args
        obj, out = None, []
        sigs = {}
        for m in spec["methods"]:
            s = parse_sig(m if " " in m.split("(")[0] else "void " + m)
            sigs[s["name"]] = s
        for name, ps in zip(names, params):
            s = sigs[name]
            vals = [arg_in(t, v) for (t, _), v in zip(s["params"], ps)]
            if name == spec["cls"]:
                obj = scope[spec["cls"]](*vals)
                out.append(None)
            else:
                r = getattr(obj, s["py"])(*vals)
                out.append(None if s["ret"] == "void" else value_out(s["ret"], r))
        return out
    s = spec["_sig"]
    vals = [arg_in(t, v) for (t, _), v in zip(s["params"], args)]
    fn = scope.get(s["py"])
    if fn is None:
        raise NameError(f"define a function called {s['py']}")
    r = fn(*vals)
    if s["ret"] in ("RandomNode", "GraphNode"):  # a copy must be made of new nodes
        shared = reachable(vals) & reachable([r])
        if shared:
            raise ValueError("the result reuses nodes of the input: make new nodes for the copy")
    if s["ret"] == "void":  # changes its first argument in place
        return value_out(s["params"][0][0], vals[0])
    return value_out(s["ret"], r)


def run(code, spec, tests, report=None):
    """Run every test. report(result) is called after each one, so a time limit can say which test was running."""
    spec = dict(spec)
    if spec.get("kind") != "design":
        spec["_sig"] = parse_sig(spec["sig"])
    results = []
    try:
        scope = load(code)
    except BaseException as e:  # a syntax error or an error at the top level of the code
        msg, line = (f"{type(e).__name__}: {e.msg} (line {e.lineno})", e.lineno) if isinstance(e, SyntaxError) else user_error(e)
        return {"load": msg, "line": line, "results": []}
    for i, t in enumerate(tests):
        args, want = (t["args"], t.get("expect")) if isinstance(t, dict) else split_test(t)
        buf, old = io.StringIO(), sys.stdout
        sys.stdout = buf
        t0 = time.perf_counter()
        r = {"i": i, "args": short(args), "expect": short(want)}
        try:
            got = run_one(scope, spec, args)
            r["ok"] = same(spec.get("cmp", "exact"), got, want)
            r["got"] = short(got)
        except RecursionError:
            r.update(ok=False, err="RecursionError: too many nested calls (does the recursion ever stop?)")
        except BaseException as e:
            r["ok"] = False
            r["err"], r["line"] = user_error(e)
        finally:
            sys.stdout = old
        r["ms"] = round((time.perf_counter() - t0) * 1000, 2)
        r["out"] = buf.getvalue()[:2000]
        results.append(r)
        if report:
            report(json.dumps(r))
    return {"results": results}


def run_json(code, spec_json, tests_json, report=None):
    """The entry point used from JavaScript."""
    return json.dumps(run(code, json.loads(spec_json), json.loads(tests_json), report))


# ---------------------------------------------------------------- watching code run, line by line
#
# trace() runs one test with sys.settrace and records every line of solution.py that runs: the line,
# the call stack, and a picture of the variables of the function that is running. The page draws its
# simulation from these steps, so what you watch is what the code really did, never a hand-made animation.
# measure() runs every test and counts the lines run, which is the work the complexity panel shows.

TRACE_STEPS = 1200        # steps recorded; the code keeps running (and is counted) after that
TRACE_LINES = 400_000     # lines run before the code is stopped as an endless loop
TRACE_ITEMS = 64          # items shown of one list, dict or set
TRACE_NODES = 160         # list or tree nodes shown
HIDDEN = {"ListNode", "TreeNode", "RandomNode", "NextNode", "GraphNode", "QuadNode", "List", "Optional", "collections", "heapq", "math", "bisect", "functools", "itertools"}


class Stop(Exception):
    pass


class Snap:
    """Turns Python values into small JSON pictures. Nodes and objects keep the same id for the whole run."""

    def __init__(self):
        self.ids, self.keep, self.budget = {}, [], 0

    def nid(self, o):
        k = id(o)
        if k not in self.ids:
            self.ids[k] = len(self.ids) + 1
            self.keep.append(o)  # so the id is never reused by a new object
        return self.ids[k]

    def nodes(self, roots, heap):
        todo = list(roots)
        while todo and len(heap) < TRACE_NODES:
            o = todo.pop()
            i = self.nid(o)
            if i in heap:
                continue
            if isinstance(o, ListNode):
                nx = o.next if isinstance(o.next, ListNode) else None
                heap[i] = [self.v(o.val, None, 2), self.nid(nx) if nx else None]
                if nx:
                    todo.append(nx)
            elif isinstance(o, (RandomNode, NextNode, GraphNode, QuadNode)):
                # the newer node kinds are drawn from a small object: k says which picture to draw
                ref = lambda c, cls=type(o): self.nid(c) if isinstance(c, cls) else None
                val = self.v(o.val, None, 2)
                if isinstance(o, RandomNode):
                    heap[i] = {"k": "r", "v": val, "n": ref(o.next), "r": ref(o.random)}
                    todo += [c for c in (o.next, o.random) if isinstance(c, RandomNode)]
                elif isinstance(o, NextNode):
                    heap[i] = {"k": "x", "v": val, "l": ref(o.left), "r": ref(o.right), "n": ref(o.next)}
                    todo += [c for c in (o.left, o.right, o.next) if isinstance(c, NextNode)]
                elif isinstance(o, GraphNode):
                    ns = [c for c in (o.neighbors or []) if isinstance(c, GraphNode)]
                    heap[i] = {"k": "g", "v": val, "e": [self.nid(c) for c in ns]}
                    todo += ns
                else:
                    kids = [o.top_left, o.top_right, o.bottom_left, o.bottom_right]
                    heap[i] = {"k": "q", "v": val, "leaf": bool(o.is_leaf), "c": [ref(c) for c in kids]}
                    todo += [c for c in kids if isinstance(c, QuadNode)]
            else:
                kids = [c if isinstance(c, TreeNode) else None for c in (o.left, o.right)]
                heap[i] = [self.v(o.val, None, 2)] + [self.nid(c) if c else None for c in kids]
                todo += [c for c in kids if c]

    def v(self, x, heap, depth=0):
        if x is None or isinstance(x, (bool, int)):
            return x if not isinstance(x, int) or abs(x) < 2 ** 53 else {"_": "num", "v": str(x)}
        if isinstance(x, float):
            return x if x == x and abs(x) != float("inf") else {"_": "num", "v": "inf" if x > 0 else "-inf" if x < 0 else "nan"}
        if isinstance(x, str):
            return x if len(x) <= 200 else x[:200] + "…"
        if isinstance(x, NODE_TYPES):
            if heap is not None:
                self.nodes([x], heap)
            kind = {ListNode: "ln", TreeNode: "tn", RandomNode: "rn", NextNode: "xn", GraphNode: "gn", QuadNode: "qn"}[type(x)]
            return {"_": kind, "id": self.nid(x)}
        self.budget -= 1
        if depth > 12 or self.budget < 0:  # deep enough for a trie of nested dicts, small enough to send every step
            return {"_": "more", "t": type(x).__name__}
        if isinstance(x, (list, tuple)) or type(x).__name__ == "deque":
            t = "tuple" if isinstance(x, tuple) else "deque" if not isinstance(x, list) else "list"
            return {"_": t, "n": len(x), "v": [self.v(i, heap, depth + 1) for i in list(x)[:TRACE_ITEMS]]}
        if isinstance(x, dict):
            items = list(x.items())[:TRACE_ITEMS]
            t = "counter" if type(x).__name__ == "Counter" else "dict"
            return {"_": t, "n": len(x), "id": self.nid(x), "v": [[self.v(k, heap, depth + 1), self.v(w, heap, depth + 1)] for k, w in items]}
        if isinstance(x, (set, frozenset)):
            try:
                items = sorted(x)
            except TypeError:
                items = sorted(x, key=repr)
            return {"_": "set", "n": len(x), "v": [self.v(i, heap, depth + 1) for i in items[:TRACE_ITEMS]]}
        if callable(x) or type(x).__name__ == "module":
            return None
        d = getattr(x, "__dict__", None)
        if d is not None and type(x).__module__ in ("solution", "builtins", __name__):
            return {"_": "obj", "cls": type(x).__name__, "id": self.nid(x),
                    "v": {k: self.v(w, heap, depth + 1) for k, w in d.items() if not callable(w)}}
        return {"_": "repr", "v": repr(x)[:120]}

    def frame(self, f, heap):
        out, self.budget = {}, 1500
        for k, x in f.f_locals.items():
            if k.startswith("__") or k in HIDDEN or (callable(x) and not hasattr(x, "__dict__")) or type(x).__name__ in ("module", "type", "function"):
                continue
            if isinstance(x, type) or (callable(x) and type(x).__name__ in ("function", "builtin_function_or_method")):
                continue
            out[k] = self.v(x, heap)
        return out


def _size(v):
    """The size of one input, n: the length of a list or string, the number of nodes, or the value of a number."""
    if isinstance(v, bool) or v is None:
        return 0
    if isinstance(v, (int, float)):
        return abs(v)
    if isinstance(v, str):
        return len(v)
    if isinstance(v, list):
        if v and all(isinstance(i, list) for i in v):
            return sum(len(i) for i in v)
        return len(v)
    return 0


SIZE_FNS = {"__builtins__": {}, "len": len, "max": max, "min": min, "abs": abs, "sum": sum}


def input_size(spec, args):
    """n for the complexity panel. A problem can say what n is (size = "amount * len(coins)"), in the names of its
    parameters; otherwise it is the number of calls (design), or the longest list or string, or the biggest number.
    Trees and linked lists count their nodes, not the empty places in their list form."""
    if spec.get("kind") == "design":
        return len(args[0])
    s = spec.get("_sig") or parse_sig(spec["sig"])
    if spec.get("size"):
        return eval(spec["size"], SIZE_FNS, {n: a for (_, n), a in zip(s["params"], args)})
    args = [a["nodes"] if t == "ListNode" and isinstance(a, dict) else
            [x for x in a if x is not None] if t in ("TreeNode", "ListNode", "NextNode") and isinstance(a, list) else a
            for (t, _), a in zip(s["params"], args)]
    sizes = [_size(a) for a in args]
    lists = [s for a, s in zip(args, sizes) if isinstance(a, (list, str))]
    return max(lists) if lists else max(sizes or [0])


def _prepare(code, spec):
    spec = dict(spec)
    if spec.get("kind") != "design":
        spec["_sig"] = parse_sig(spec["sig"])
    try:
        return spec, load(code), None
    except BaseException as e:
        msg, line = (f"{type(e).__name__}: {e.msg} (line {e.lineno})", e.lineno) if isinstance(e, SyntaxError) else user_error(e)
        return spec, None, {"load": msg, "line": line}


def trace(code, spec, args, expect=None):
    """Run one test and record the steps. Returns {steps, result, ok, err, line, counts, truncated}."""
    spec, scope, bad = _prepare(code, spec)
    if bad:
        return bad
    snap, steps = Snap(), []
    counts = {"lines": 0, "calls": 0, "depth": 0}
    per_line = {}
    stack, frames = [], []  # function names and frames of solution.py, outermost first

    def mine(f):
        return f.f_code.co_filename == "solution.py"

    def shown(f):
        return not f.f_code.co_name.startswith("<") or f.f_code.co_name == "<module>"

    def record(ev, f, ret=None):
        if len(steps) >= TRACE_STEPS:
            return
        heap = {}
        s = {"e": ev, "l": f.f_lineno, "fn": f.f_code.co_name, "st": [n for n in stack], "v": snap.frame(f, heap)}
        if len(frames) > 1:  # in a helper or a recursive call, keep drawing the lists and trees the first call holds
            snap.nodes([x for x in frames[0].f_locals.values() if isinstance(x, NODE_TYPES)], heap)
        if ev == "return":
            s["r"] = snap.v(ret, heap)
        if heap:
            s["h"] = heap
        steps.append(s)

    def local(f, ev, arg):
        if ev == "line":
            counts["lines"] += 1
            per_line[f.f_lineno] = per_line.get(f.f_lineno, 0) + 1
            if counts["lines"] > TRACE_LINES:
                raise Stop()
            if shown(f):
                record("line", f)
        elif ev == "return":
            if shown(f):
                record("return", f, arg)
                stack.pop()
                frames.pop()
        return local

    def glob(f, ev, arg):
        if ev != "call" or not mine(f):
            return None
        if shown(f):
            counts["calls"] += 1
            stack.append(f.f_code.co_name)
            frames.append(f)
            counts["depth"] = max(counts["depth"], len(stack))
            record("call", f)
        return local

    buf, old = io.StringIO(), sys.stdout
    out = {"steps": steps}
    sys.stdout = buf
    sys.settrace(glob)
    try:
        got = run_one(scope, spec, args)
        out["result"] = got
        if expect is not None:
            out["ok"] = same(spec.get("cmp", "exact"), got, expect)
    except Stop:
        out["err"] = f"Stopped after {TRACE_LINES:,} lines: the code does not seem to finish."
    except RecursionError:
        out["err"] = "RecursionError: too many nested calls (does the recursion ever stop?)"
    except BaseException as e:
        out["err"], out["line"] = user_error(e)
    finally:
        sys.settrace(None)
        sys.stdout = old
    out["counts"] = counts
    out["perLine"] = per_line
    out["truncated"] = len(steps) >= TRACE_STEPS
    out["print"] = buf.getvalue()[:2000]
    out["n"] = input_size(spec, args)
    return out


def measure(code, spec, tests):
    """Count the lines run, the calls and the deepest stack on every test, with the input size n of each."""
    spec, scope, bad = _prepare(code, spec)
    if bad:
        return bad
    rows = []
    for t in tests:
        args, want = (t["args"], t.get("expect")) if isinstance(t, dict) else split_test(t)
        c = {"lines": 0, "calls": 0, "depth": 0, "d": 0}

        def local(f, ev, arg):
            if ev == "line":
                c["lines"] += 1
                if c["lines"] > TRACE_LINES:
                    raise Stop()
            elif ev == "return":
                c["d"] -= 1
            return local

        def glob(f, ev, arg):
            if ev != "call" or f.f_code.co_filename != "solution.py":
                return None
            c["calls"] += 1
            c["d"] += 1
            c["depth"] = max(c["depth"], c["d"])
            return local

        buf, old = io.StringIO(), sys.stdout
        sys.stdout = buf
        sys.settrace(glob)
        row = {"n": input_size(spec, args), "args": short(args, 120)}
        try:
            got = run_one(scope, spec, args)
            row["ok"] = same(spec.get("cmp", "exact"), got, want) if want is not None else None
        except Stop:
            row["err"] = "did not finish"
        except BaseException as e:
            row["err"] = user_error(e)[0]
        finally:
            sys.settrace(None)
            sys.stdout = old
        row.update(lines=c["lines"], calls=c["calls"], depth=c["depth"])
        rows.append(row)
    return {"rows": rows}


def trace_json(code, spec_json, args_json, expect_json="null"):
    return json.dumps(trace(code, json.loads(spec_json), json.loads(args_json), json.loads(expect_json)), allow_nan=False)


def measure_json(code, spec_json, tests_json):
    return json.dumps(measure(code, json.loads(spec_json), json.loads(tests_json)), allow_nan=False)
`;

// src/js/29-i150.js
import { $, esc as esc3, lrEmit, lrMark, lrOn, store as store2 } from "lr-shell";
import { lrHas, lrWith } from "lr-shell";
import { PAGES, mode, setMode } from "lr-shell";
import { dsHl as dsHl2 } from "lr-shell";
import { tnAskAbout } from "lr-shell";
import { dsDone, ivP, ivSolved } from "lr-shell";
import { Auth, openAuth } from "lr-shell";
import { routeSync } from "lr-shell";

// src/js/29a-i150-watch.js
import { esc, store } from "lr-shell";
import { lrSteps } from "lr-shell";
import { dsHl } from "lr-shell";
var IW_STEPS_MS = 1e4;
var IW_MEASURE_MS = 2e4;
var IW_IDX = /^(i|j|k|l|r|lo|hi|low|high|left|right|mid|start|end|slow|fast|read|write|idx|index|pos|head|tail|p|q|p1|p2|i1|i2|a|b|x|y|col|row|top|bottom|first|last|cur|w|best_i)$/;
var IW_RC = [["r", "c"], ["row", "col"], ["i", "j"], ["nr", "nc"], ["x", "y"], ["y", "x"]];
var iw = { tok: 0, src: null, lg: "py", test: 0, custom: null, run: null, P: null, form: false, pid: null };
var IW_NODE = { ln: 1, tn: 1, rn: 1, xn: 1, gn: 1, qn: 1 };
var iwIsNode = (v) => !!(v && typeof v === "object" && IW_NODE[v._]);
var iwNV = (x) => Array.isArray(x) ? x[0] : x.k === "q" ? x.leaf ? { _: "repr", v: "leaf " + iwFmt(x.v) } : { _: "repr", v: "split" } : x.v;
var iwScalar = (v) => v === null || typeof v !== "object" || v._ === "num";
function iwFmt(v, h, n = 0) {
  if (v === null) return "None";
  if (v === true) return "True";
  if (v === false) return "False";
  if (typeof v === "number") return String(v);
  if (typeof v === "string") return `'${v}'`;
  if (v._ === "num") return v.v === "inf" ? "inf" : v.v === "-inf" ? "-inf" : v.v;
  if (IW_NODE[v._]) {
    const x = h && h[v.id];
    return x ? `node ${iwFmt(iwNV(x))}` : "a node";
  }
  if (v._ === "more") return "…";
  if (v._ === "repr") return v.v;
  if (v._ === "obj") return v.cls;
  const more = v.n > v.v.length ? ", …" : "";
  if (n > 1) return v._ === "dict" || v._ === "counter" ? "{…}" : v._ === "set" ? "{…}" : "[…]";
  if (v._ === "tuple") return "(" + v.v.map((x) => iwFmt(x, h, n + 1)).join(", ") + (v.v.length === 1 ? "," : "") + more + ")";
  if (v._ === "list" || v._ === "deque") return "[" + v.v.map((x) => iwFmt(x, h, n + 1)).join(", ") + more + "]";
  if (v._ === "set") return v.n ? "{" + v.v.map((x) => iwFmt(x, h, n + 1)).join(", ") + more + "}" : "set()";
  if (v._ === "dict" || v._ === "counter") return "{" + v.v.map(([k, x]) => iwFmt(k, h, n + 1) + ": " + iwFmt(x, h, n + 1)).join(", ") + more + "}";
  return "?";
}
var iwShort = (v, h, max = 40) => {
  const s = iwFmt(v, h);
  return s.length > max ? s.slice(0, max - 1) + "…" : s;
};
var iwSame = (a, b) => JSON.stringify(a) === JSON.stringify(b);
var iwKey = (k) => JSON.stringify(k);
function iwDiffVal(name, a, b, ha, hb, out) {
  if (out.length > 4) return;
  if (iwSame(a, b) && !(iwIsNode(b) && ha && hb && !iwSame(ha[b.id], hb[b.id]))) return;
  if (a === void 0) {
    out.push(`<code>${esc(name)} = ${esc(iwShort(b, hb))}</code>`);
    return;
  }
  if (iwScalar(a) || iwScalar(b) || a._ !== b._) {
    if (iwIsNode(a) && iwIsNode(b) && a.id === b.id) return;
    out.push(`<code>${esc(name)}</code> ${esc(iwShort(a, ha, 24))} → <b>${esc(iwShort(b, hb, 24))}</b>`);
    return;
  }
  if (iwIsNode(b)) {
    out.push(`<code>${esc(name)}</code> moves to ${esc(iwFmt(b, hb))}`);
    return;
  }
  if (b._ === "obj") {
    Object.keys(b.v).forEach((k) => iwDiffVal(name + "." + k, a.v[k], b.v[k], ha, hb, out));
    return;
  }
  if (b._ === "list" || b._ === "deque" || b._ === "tuple") {
    const A = a.v, B = b.v;
    if (b.n === a.n + 1 && iwSame(A, B.slice(0, A.length))) out.push(`<code>${esc(name)}</code> gets <b>${esc(iwShort(B[B.length - 1], hb, 24))}</b> at the end`);
    else if (b.n === a.n + 1 && iwSame(A, B.slice(1))) out.push(`<code>${esc(name)}</code> gets <b>${esc(iwShort(B[0], hb, 24))}</b> at the front`);
    else if (b.n === a.n - 1 && iwSame(B, A.slice(0, B.length)) && a.n <= A.length) out.push(`<code>${esc(name)}</code> loses <b>${esc(iwShort(A[A.length - 1], ha, 24))}</b> from the end`);
    else if (b.n === a.n - 1 && iwSame(B, A.slice(1))) out.push(`<code>${esc(name)}</code> loses <b>${esc(iwShort(A[0], ha, 24))}</b> from the front`);
    else if (b.n === a.n) {
      const ch = [];
      B.forEach((x, i) => {
        if (!iwSame(x, A[i])) ch.push(i);
      });
      if (ch.length && ch.length <= 2) ch.forEach((i) => out.push(`<code>${esc(name)}[${i}]</code> ${esc(iwShort(A[i], ha, 20))} → <b>${esc(iwShort(B[i], hb, 20))}</b>`));
      else if (ch.length) out.push(`<code>${esc(name)}</code> changes in ${ch.length} places`);
    } else out.push(`<code>${esc(name)}</code> now has ${b.n} item${b.n === 1 ? "" : "s"}`);
    return;
  }
  if (b._ === "dict" || b._ === "counter") {
    const ma = new Map(a.v.map(([k, x]) => [iwKey(k), x]));
    const mb = new Map(b.v.map(([k, x]) => [iwKey(k), x]));
    const ks = b.v.filter(([k]) => !ma.has(iwKey(k))), cs = b.v.filter(([k, x]) => ma.has(iwKey(k)) && !iwSame(ma.get(iwKey(k)), x)), gone = a.v.filter(([k]) => !mb.has(iwKey(k)));
    ks.slice(0, 2).forEach(([k, x]) => out.push(`<code>${esc(name)}[${esc(iwFmt(k, hb))}] = ${esc(iwShort(x, hb, 24))}</code> is added`));
    cs.slice(0, 2).forEach(([k, x]) => out.push(`<code>${esc(name)}[${esc(iwFmt(k, hb))}]</code> ${esc(iwShort(ma.get(iwKey(k)), ha, 20))} → <b>${esc(iwShort(x, hb, 20))}</b>`));
    gone.slice(0, 2).forEach(([k]) => out.push(`<code>${esc(name)}[${esc(iwFmt(k, ha))}]</code> is removed`));
    return;
  }
  if (b._ === "set") {
    const sa = new Set(a.v.map(iwKey)), sb = new Set(b.v.map(iwKey));
    const add = b.v.filter((x) => !sa.has(iwKey(x))), rm = a.v.filter((x) => !sb.has(iwKey(x)));
    if (add.length) out.push(`<code>${esc(name)}</code> gets ${add.slice(0, 3).map((x) => `<b>${esc(iwShort(x, hb, 16))}</b>`).join(", ")}`);
    if (rm.length) out.push(`<code>${esc(name)}</code> loses ${rm.slice(0, 3).map((x) => `<b>${esc(iwShort(x, ha, 16))}</b>`).join(", ")}`);
  }
}
function iwDiffHeap(ha, hb, out) {
  if (!ha || !hb) return;
  Object.keys(hb).forEach((id) => {
    const a = ha[id], b = hb[id];
    if (!a || iwSame(a, b) || out.length > 4) return;
    const nm = (x) => x == null ? "None" : hb[x] ? "node " + iwFmt(iwNV(hb[x])) : "a node";
    if (!Array.isArray(b)) {
      const me = `node ${esc(iwFmt(iwNV(b)))}`;
      [["n", "next"], ["r", b.k === "r" ? "random" : "right"], ["l", "left"]].forEach(([f, word]) => {
        if (f in b && a[f] !== b[f]) out.push(`${me}'s <code>${word}</code> → <b>${esc(nm(b[f]))}</b>`);
      });
      if (b.e && !iwSame(a.e, b.e)) out.push(`${me} now has ${b.e.length} neighbour${b.e.length === 1 ? "" : "s"}`);
      if (b.c && !iwSame(a.c, b.c)) out.push(`${me} gets its four parts`);
      if (!iwSame(a.v, b.v) || a.leaf !== b.leaf) out.push(`a node becomes <b>${esc(iwFmt(iwNV(b)))}</b>`);
      return;
    }
    if (b.length === 2 && a[1] !== b[1]) out.push(`node ${esc(iwFmt(b[0]))}'s <code>next</code> → <b>${esc(nm(b[1]))}</b>`);
    if (b.length === 3) {
      if (a[1] !== b[1]) out.push(`node ${esc(iwFmt(b[0]))}'s <code>left</code> → <b>${esc(nm(b[1]))}</b>`);
      if (a[2] !== b[2]) out.push(`node ${esc(iwFmt(b[0]))}'s <code>right</code> → <b>${esc(nm(b[2]))}</b>`);
    }
    if (a[0] !== b[0] && !iwSame(a[0], b[0])) out.push(`a node's value ${esc(iwFmt(a[0]))} → <b>${esc(iwFmt(b[0]))}</b>`);
  });
}
var iwIndent = (t) => (t.match(/^\s*/) || [""])[0].length;
function iwBranch(lines, from, to) {
  const t = (lines[from - 1] || "").trim(), deeper = to > from && iwIndent(lines[to - 1] || "") > iwIndent(lines[from - 1] || "");
  if (/^(if|elif)\b/.test(t)) return deeper ? "The condition is <b>true</b>, so its block runs." : "The condition is <b>false</b>, so its block is skipped.";
  if (/^while\b/.test(t)) return deeper ? "The loop condition is <b>true</b>: one more pass." : "The loop condition is <b>false</b>: the loop ends.";
  if (/^for\b/.test(t)) return deeper ? "" : "Nothing is left to loop over: the loop ends.";
  if (/^else\b/.test(t)) return "";
  return "";
}
function iwSay(R, i, lines) {
  const S = R.steps, s = S[i], pv = S[i - 1];
  const args = (v) => Object.keys(v).filter((k) => k !== "self" && k !== "this").map((k) => `${k}=${iwShort(v[k], s.h, 22)}`).join(", ");
  if (s.e === "call") {
    const back = s.st.length > 1 ? ` <code>${esc(s.st[s.st.length - 2])}</code> waits for it; the stack is ${s.st.length} calls deep.` : "";
    return `Call <code>${esc(s.fn)}(${esc(args(s.v))})</code>.${back}`;
  }
  if (s.e === "return") {
    const last = i === S.length - 1;
    return `<code>${esc(s.fn)}</code> returns <b>${esc(iwShort(s.r, s.h, 60))}</b>` + (s.st.length > 1 ? ` to <code>${esc(s.st[s.st.length - 2])}</code>.` : ".") + (last ? "" : "");
  }
  if (!pv) return `Start on line ${s.l}.`;
  if (pv.e === "call" && pv.fn === s.fn) return `<code>${esc(s.fn)}</code> starts on line ${s.l}.`;
  if (pv.e === "return") {
    return `Back in <code>${esc(s.fn)}</code>: the call to <code>${esc(pv.fn)}</code> gave <b>${esc(iwShort(pv.r, pv.h, 40))}</b>.`;
  }
  const out = [];
  if (pv.fn === s.fn && pv.st.length === s.st.length) {
    const ks = Object.keys(s.v);
    ks.forEach((k) => iwDiffVal(k, pv.v[k], s.v[k], pv.h, s.h, out));
    iwDiffHeap(pv.h, s.h, out);
  }
  const code = (lines[pv.l - 1] || "").trim();
  const head = `Line ${pv.l} <code>${esc(code.length > 50 ? code.slice(0, 48) + "…" : code)}</code>`;
  if (out.length) return `${head} ran. Now ${out.slice(0, 4).join("; ")}.`;
  const br = iwBranch(lines, pv.l, s.l);
  return `${head} ran. ${br || "No variable changed."}`;
}
function iwPtrs(v, len) {
  const o = {};
  Object.keys(v).forEach((k) => {
    const x = v[k];
    if (typeof x === "number" && Number.isInteger(x) && IW_IDX.test(k) && x >= 0 && x < len) alPtr(o, x, k);
  });
  return o;
}
function iwCells(name, x, s, pv) {
  const was = pv && pv.v && iwPath(pv.v, name), ptr = iwPtrs(s.v, x.v.length), cls = {}, seen = {};
  const old = was && was._ === x._ ? was.v : null;
  x.v.forEach((y, i) => {
    if (old && (i >= old.length || !iwSame(old[i], y))) alAdd(cls, i, "win");
    if (ptr[i]) alAdd(cls, i, "cur");
  });
  const keys = x.v.map((y) => {
    const k = iwFmt(y, s.h);
    seen[k] = (seen[k] || 0) + 1;
    return esc(name + ":" + k + ":" + seen[k]);
  });
  const wide = x.v.some((y) => iwFmt(y, s.h).length > 3);
  const body = x.v.length ? alCells(x.v, { cls, ptr, fmt: (y) => iwShort(y, s.h, 14), keys, small: x.v.length > 14, label: `${name}: ${iwShort(x, s.h, 200)}` }) : '<p class="iw-empty">empty</p>';
  return `<div class="iw-cells${wide ? " wide" : ""}">${body}${x.n > x.v.length ? `<p class="iw-more">… and ${x.n - x.v.length} more</p>` : ""}</div>`;
}
function iwStr(name, x, s) {
  const ch = [...x], ptr = iwPtrs(s.v, ch.length), cls = {};
  Object.keys(ptr).forEach((i) => alAdd(cls, i, "cur"));
  return `<div class="iw-cells">${alCells(ch, { cls, ptr, small: ch.length > 14, fmt: (c) => c === " " ? "␣" : c, label: `${name}: '${x}'` })}</div>`;
}
function iwGrid(name, x, s, pv) {
  const rows = x.v, was = pv && iwPath(pv.v, name), mark = {};
  IW_RC.forEach(([a, b]) => {
    const r = s.v[a], c = s.v[b];
    if (Number.isInteger(r) && Number.isInteger(c) && r >= 0 && c >= 0 && r < rows.length && rows[r] && c < rows[r].v.length) mark[r + "," + c] = a + "," + b;
  });
  const cols = Math.max(...rows.map((r) => r.v.length), 1);
  const ri = Number.isInteger(s.v.i) && !Object.values(mark).length ? s.v.i : -1;
  return `<div class="iw-grid" style="--cols:${cols}" role="img" aria-label="${esc(name)}: a grid of ${rows.length} rows and ${cols} columns">${rows.map((r, i) => r.v.map((y, j) => {
    const o = was && was.v && was.v[i] && was.v[i].v, ch = o && !iwSame(o[j], y), m = mark[i + "," + j];
    return `<span class="iw-g${ch ? " chg" : ""}${m ? " on" : ""}${i === ri ? " row" : ""}" title="${esc(name)}[${i}][${j}]">${esc(typeof y === "string" ? y.slice(0, 5) : iwShort(y, s.h, 6))}${m ? `<i>${esc(m.replace(",", ", "))}</i>` : ""}</span>`;
  }).join("")).join("")}</div>${x.n > rows.length ? `<p class="iw-more">… and ${x.n - rows.length} more rows</p>` : ""}`;
}
function iwDictRefs(v, out = {}, pre = "") {
  Object.keys(v).forEach((k) => {
    const x = v[k];
    if (x && x._ === "dict" && x.id) (out[x.id] = out[x.id] || []).push(pre + k);
    if (x && x._ === "obj") iwDictRefs(x.v, out, pre + k + ".");
  });
  return out;
}
function iwTrie(name, x, s) {
  const refs = iwDictRefs(s.v), nodes = [], edges = [], st = {};
  let leaf = 0, maxD = 0, k = 0;
  const walk = (d, key, depth) => {
    const id = "d" + k++, kids = [], end = d.v && d.v.some(([kk]) => kk === "$");
    maxD = Math.max(maxD, depth);
    if (d.v && nodes.length < 80) d.v.forEach(([kk, y]) => {
      if (kk !== "$" && y && y._ === "dict") kids.push(walk(y, kk, depth + 1));
    });
    const x0 = kids.length ? (kids[0].x + kids[kids.length - 1].x) / 2 : 24 + leaf++ * 40;
    const me = { id, x: x0, y: 24 + depth * 52, t: key, sub: d.id && refs[d.id] && depth ? refs[d.id].filter((r) => r !== name).join(" ") : "" };
    nodes.push(me);
    kids.forEach((c) => edges.push([id, c.id, refs[c.did] ? "on" : ""]));
    if (end) st[id] = "done";
    if (d.id && refs[d.id] && refs[d.id].some((r) => r !== name)) st[id] = (st[id] ? st[id] + " " : "") + "active";
    me.did = d.id;
    return me;
  };
  walk(x, "·", 0);
  const W = Math.max(leaf * 40 + 8, 200), dx = (W - leaf * 40 - 8) / 2;
  nodes.forEach((n) => n.x += dx);
  return alTreeSvg(nodes, edges, st, { w: W, h: (maxD + 1) * 52 + 28, max: W, r: 14, label: `${name}: a trie of ${nodes.length} nodes` }) + '<p class="iw-more">Green: a word ends here.</p>';
}
function iwMap(name, x, s, pv) {
  if (x.v.some(([k, y]) => y && y._ === "dict")) return iwTrie(name, x, s);
  const was = pv && iwPath(pv.v, name), old = was && was.v ? new Map(was.v.map(([k, y]) => [iwKey(k), y])) : null;
  if (!x.v.length) return '<p class="iw-empty">empty</p>';
  return `<div class="al-map"><table><thead><tr><th>key</th><th>value</th></tr></thead><tbody>${x.v.map(([k, y]) => {
    const kk = iwKey(k), cl = old ? !old.has(kk) ? "new" : !iwSame(old.get(kk), y) ? "hit" : "" : "";
    return `<tr class="${cl}"><td>${esc(iwShort(k, s.h, 24))}</td><td>${esc(iwShort(y, s.h, 32))}</td></tr>`;
  }).join("")}</tbody></table>${x.n > x.v.length ? `<p class="iw-more">… and ${x.n - x.v.length} more</p>` : ""}</div>`;
}
function iwSet(name, x, s, pv) {
  const was = pv && iwPath(pv.v, name), old = was && was.v ? new Set(was.v.map(iwKey)) : null;
  return x.v.length ? `<div class="iw-set">${x.v.map((y) => `<b class="${old && !old.has(iwKey(y)) ? "new" : ""}" data-k="${esc(name + ":" + iwKey(y))}">${esc(iwShort(y, s.h, 16))}</b>`).join("")}${x.n > x.v.length ? `<span class="iw-more">… and ${x.n - x.v.length} more</span>` : ""}</div>` : '<p class="iw-empty">empty</p>';
}
function iwPath(v, name) {
  const [a, ...rest] = name.split(".");
  let x = v[a];
  for (const part of rest) x = x && x._ === "obj" ? x.v[part] : void 0;
  return x;
}
function iwChains(refs, h) {
  const inDeg = {};
  Object.keys(h).forEach((id) => {
    const n = h[id];
    if (n.length === 2 && n[1] != null) inDeg[n[1]] = (inDeg[n[1]] || 0) + 1;
  });
  const order = [], drawn = /* @__PURE__ */ new Set(), labels = {};
  refs.forEach(([nm, id]) => (labels[id] = labels[id] || []).push(nm));
  const starts = [...refs.map((r) => r[1]).filter((id) => !inDeg[id]), ...Object.keys(h).map(Number).filter((id) => !inDeg[id] && h[id].length === 2), ...refs.map((r) => r[1])];
  starts.forEach((id) => {
    if (drawn.has(id) || !h[id]) return;
    const ch = [];
    let cur = id, end = "none";
    while (cur != null) {
      if (drawn.has(cur)) {
        end = cur;
        break;
      }
      if (!h[cur]) {
        end = "more";
        break;
      }
      drawn.add(cur);
      ch.push(cur);
      cur = h[cur][1];
    }
    order.push({ ch, end });
  });
  const lab = (id) => `<span class="al-p">${(labels[id] || []).map((p) => `<i>${esc(p)}</i>`).join("")}</span>`;
  return order.map(({ ch, end }) => `<div class="al-ll" role="img" aria-label="Linked list ${ch.map((id) => iwFmt(h[id][0])).join(" to ")}">${ch.map((id, k) => `<div class="al-node${labels[id] ? " cur" : ""}" data-k="n${id}"><span class="al-v">${esc(iwShort(h[id][0], h, 6))}</span>${lab(id)}</div><div class="al-ar">→</div>`).join("")}${end === "none" ? '<div class="al-none">None</div>' : end === "more" ? '<div class="al-none">…</div>' : `<div class="al-none">node ${esc(iwFmt(h[end][0]))}${ch.includes(end) ? " (a cycle)" : ""}</div>`}</div>`).join("");
}
function iwTrees(refs, h) {
  const kids = /* @__PURE__ */ new Set();
  Object.values(h).forEach((n) => {
    if (n.length === 3) {
      if (n[1] != null) kids.add(n[1]);
      if (n[2] != null) kids.add(n[2]);
    }
  });
  const labels = {};
  refs.forEach(([nm, id]) => (labels[id] = labels[id] || []).push(nm));
  const roots = [.../* @__PURE__ */ new Set([...Object.keys(h).map(Number).filter((id) => h[id].length === 3 && !kids.has(id)), ...refs.map((r) => r[1])])];
  const done = /* @__PURE__ */ new Set();
  return roots.map((root) => {
    if (done.has(root) || !h[root]) return "";
    const nodes = [], edges = [];
    let x = 0, maxD = 0;
    const walk = (id, d) => {
      if (id == null || !h[id] || done.has(id) || nodes.length > 63) return null;
      done.add(id);
      const n = h[id];
      const l = walk(n[1], d + 1);
      const me = { id, x: 28 + x++ * 44, y: 26 + d * 58, t: iwShort(n[0], h, 4), sub: (labels[id] || []).join(" ") };
      nodes.push(me);
      maxD = Math.max(maxD, d);
      const r = walk(n[2], d + 1);
      if (l != null) edges.push([id, l, labels[l] ? "on" : ""]);
      if (r != null) edges.push([id, r, labels[r] ? "on" : ""]);
      return id;
    };
    walk(root, 0);
    const st = {};
    nodes.forEach((n) => {
      if (labels[n.id]) st[n.id] = "active";
    });
    const W = Math.max(x * 44 + 12, 220), dx = (W - x * 44 - 12) / 2;
    nodes.forEach((n) => n.x += dx);
    return alTreeSvg(nodes, edges, st, { w: W, h: (maxD + 1) * 58 + 24, max: W, label: "Binary tree" });
  }).join("");
}
var iwLabels = (refs) => {
  const l = {};
  refs.forEach(([nm, id]) => (l[id] = l[id] || []).push(nm));
  return l;
};
function iwRandList(refs, h) {
  const ids = Object.keys(h).map(Number).filter((id) => h[id].k === "r"), inDeg = {}, labels = iwLabels(refs), drawn = /* @__PURE__ */ new Set(), out = [];
  ids.forEach((id) => {
    const n = h[id].n;
    if (n != null) inDeg[n] = (inDeg[n] || 0) + 1;
  });
  [...ids.filter((id) => !inDeg[id]), ...refs.map((r) => r[1]), ...ids].forEach((id) => {
    if (drawn.has(id) || !h[id]) return;
    const ch = [];
    let cur = id;
    while (cur != null && h[cur] && !drawn.has(cur)) {
      drawn.add(cur);
      ch.push(cur);
      cur = h[cur].n;
    }
    const nm = (x) => x == null ? "None" : h[x] ? iwShort(h[x].v, h, 5) : "…";
    out.push(`<div class="al-ll" role="img" aria-label="List ${ch.map((i) => iwFmt(h[i].v)).join(" to ")}">${ch.map((i) => `<div class="al-node${labels[i] ? " cur" : ""}" data-k="n${i}"><span class="al-v">${esc(iwShort(h[i].v, h, 6))}</span><small class="iw-rnd">random → ${esc(nm(h[i].r))}</small><span class="al-p">${(labels[i] || []).map((p) => `<i>${esc(p)}</i>`).join("")}</span></div><div class="al-ar">→</div>`).join("")}<div class="al-none">${cur == null ? "None" : "…"}</div></div>`);
  });
  return out.join("");
}
function iwNextTree(refs, h) {
  const labels = iwLabels(refs), kids = /* @__PURE__ */ new Set(), ids = Object.keys(h).map(Number).filter((id) => h[id].k === "x");
  ids.forEach((id) => {
    const n = h[id];
    if (n.l != null) kids.add(n.l);
    if (n.r != null) kids.add(n.r);
  });
  const done = /* @__PURE__ */ new Set();
  return [.../* @__PURE__ */ new Set([...ids.filter((id) => !kids.has(id)), ...refs.map((r) => r[1])])].map((root) => {
    if (done.has(root) || !h[root]) return "";
    const nodes = [], edges = [], levels = [];
    let x = 0, maxD = 0;
    const walk = (id, d) => {
      if (id == null || !h[id] || done.has(id) || nodes.length > 63) return null;
      done.add(id);
      const n = h[id];
      (levels[d] = levels[d] || []).push(id);
      const l = walk(n.l, d + 1);
      nodes.push({ id, x: 28 + x++ * 44, y: 26 + d * 58, t: iwShort(n.v, h, 4), sub: (labels[id] || []).join(" ") });
      maxD = Math.max(maxD, d);
      const r = walk(n.r, d + 1);
      if (l != null) edges.push([id, l, ""]);
      if (r != null) edges.push([id, r, ""]);
      return id;
    };
    walk(root, 0);
    const st = {};
    nodes.forEach((n) => {
      if (labels[n.id]) st[n.id] = "active";
    });
    const W = Math.max(x * 44 + 12, 220), dx = (W - x * 44 - 12) / 2;
    nodes.forEach((n) => n.x += dx);
    const rows = levels.map((lv, d) => {
      const seen = /* @__PURE__ */ new Set(), ch = [];
      let cur = lv[0];
      while (cur != null && h[cur] && !seen.has(cur) && ch.length < 64) {
        seen.add(cur);
        ch.push(cur);
        cur = h[cur].n;
      }
      const missing = lv.length - ch.filter((i) => lv.includes(i)).length;
      return `<li><span>level ${d}</span> ${ch.map((i) => `<b${labels[i] ? ' class="cur"' : ""}>${esc(iwShort(h[i].v, h, 5))}</b>`).join(" → ")} → ${cur == null ? "None" : "…"}${missing ? ` <em>${missing} not linked yet</em>` : ""}</li>`;
    });
    return alTreeSvg(nodes, edges, st, { w: W, h: (maxD + 1) * 58 + 24, max: W, label: "Binary tree with next links" }) + `<ol class="iw-lv">${rows.join("")}</ol>`;
  }).join("");
}
function iwGraph(refs, h) {
  const labels = iwLabels(refs), ids = Object.keys(h).map(Number).filter((id) => h[id].k === "g"), comp = [], seen = /* @__PURE__ */ new Set();
  [...refs.map((r) => r[1]), ...ids].forEach((s) => {
    if (seen.has(s) || !h[s]) return;
    const c = [s];
    seen.add(s);
    for (let i = 0; i < c.length; i++) (h[c[i]].e || []).forEach((m) => {
      if (h[m] && !seen.has(m)) {
        seen.add(m);
        c.push(m);
      }
    });
    comp.push(c);
  });
  return comp.slice(0, 4).map((c) => {
    c = c.slice(0, 40).sort((a, b) => (+h[a].v || 0) - (+h[b].v || 0));
    const n = c.length, R = n < 2 ? 0 : Math.max(46, n * 13), W = 2 * R + 60, nodes = c.map((id, i) => ({ id, x: W / 2 + R * Math.sin(2 * Math.PI * i / n), y: W / 2 - R * Math.cos(2 * Math.PI * i / n), t: iwShort(h[id].v, h, 4), sub: (labels[id] || []).join(" ") }));
    const inC = new Set(c), edges = [], key = /* @__PURE__ */ new Set();
    c.forEach((a) => (h[a].e || []).forEach((b) => {
      if (!inC.has(b)) return;
      const k = a < b ? a + "-" + b : b + "-" + a;
      if (key.has(k)) return;
      key.add(k);
      edges.push([a, b, labels[a] || labels[b] ? "on" : ""]);
    }));
    const st = {};
    c.forEach((id) => {
      if (labels[id]) st[id] = "active";
    });
    return alTreeSvg(nodes, edges, st, { w: W, h: W + 14, max: W, label: "Graph" });
  }).join("");
}
function iwQuad(refs, h) {
  const labels = iwLabels(refs), ids = Object.keys(h).map(Number).filter((id) => h[id].k === "q"), kids = /* @__PURE__ */ new Set();
  ids.forEach((id) => (h[id].c || []).forEach((c) => {
    if (c != null) kids.add(c);
  }));
  const box = (id, d) => {
    const n = h[id];
    if (id == null) return '<div class="iw-q none">·</div>';
    if (!n || d > 6) return '<div class="iw-q none">…</div>';
    const cur = labels[id] ? " cur" : "", tip = labels[id] ? ` title="${esc(labels[id].join(" "))}"` : "";
    return n.leaf ? `<div class="iw-q leaf v${n.v ? 1 : 0}${cur}"${tip}><b>${n.v ? 1 : 0}</b></div>` : `<div class="iw-q split${cur}"${tip}>${(n.c || []).map((c) => box(c, d + 1)).join("")}</div>`;
  };
  return [.../* @__PURE__ */ new Set([...ids.filter((id) => !kids.has(id)), ...refs.map((r) => r[1])])].slice(0, 3).map((r) => `<div class="iw-qt" role="img" aria-label="Quad tree">${box(r, 0)}</div>`).join("");
}
function iwDraw(s, pv) {
  const blocks = [], scal = [], v = s.v, h = s.h || {};
  const R = { ln: [], tn: [], rn: [], xn: [], gn: [], qn: [] }, lref = R.ln, tref = R.tn;
  const block = (name, x) => {
    if (iwIsNode(x)) {
      R[x._].push([name, x.id]);
      return;
    }
    if (iwScalar(x)) {
      scal.push([name, x]);
      return;
    }
    if (x._ === "obj") {
      Object.keys(x.v).forEach((k) => block(name + "." + k, x.v[k]));
      return;
    }
    if (x._ === "more" || x._ === "repr") {
      scal.push([name, x]);
      return;
    }
    let body = "";
    if (x._ === "list" || x._ === "tuple" || x._ === "deque") {
      const grid = x.v.length && x.v.every((r) => r && r._ === "list" && r.v.every(iwScalar)) && x.v.some((r) => r.v.length > 1);
      const nodes = x.v.length && x.v.every((y) => y === null || iwIsNode(y));
      if (nodes) {
        x.v.forEach((y, i) => {
          if (y) R[y._].push([`${name}[${i}]`, y.id]);
        });
        return;
      }
      body = grid ? iwGrid(name, x, s, pv) : iwCells(name, x, s, pv);
    } else if (x._ === "dict" || x._ === "counter") body = iwMap(name, x, s, pv);
    else if (x._ === "set") body = iwSet(name, x, s, pv);
    blocks.push(`<figure class="iw-b"><figcaption><code>${esc(name)}</code><span>${esc(x._ === "counter" ? "Counter" : x._ === "deque" ? "deque" : x._)}${x.n != null ? " · " + x.n : ""}</span></figcaption>${body}</figure>`);
  };
  Object.keys(v).forEach((k) => {
    const x = v[k];
    if (typeof x === "string" && x.length > 1 && x.length <= 48) blocks.push(`<figure class="iw-b"><figcaption><code>${esc(k)}</code><span>str · ${x.length}</span></figcaption>${iwStr(k, x, s)}</figure>`);
    else block(k, x);
  });
  const hv = Object.values(h), kind = (k) => hv.some((n) => n.k === k);
  if (R.gn.length || kind("g")) blocks.unshift(`<figure class="iw-b"><figcaption><span>Graph</span></figcaption>${iwGraph(R.gn, h)}</figure>`);
  if (R.qn.length || kind("q")) blocks.unshift(`<figure class="iw-b"><figcaption><span>Quad tree</span></figcaption>${iwQuad(R.qn, h)}</figure>`);
  if (R.xn.length || kind("x")) blocks.unshift(`<figure class="iw-b"><figcaption><span>Tree with next links</span></figcaption>${iwNextTree(R.xn, h)}</figure>`);
  if (R.rn.length || kind("r")) blocks.unshift(`<figure class="iw-b"><figcaption><span>List with random links</span></figcaption>${iwRandList(R.rn, h)}</figure>`);
  if (lref.length || hv.some((n) => n.length === 2)) blocks.unshift(`<figure class="iw-b"><figcaption><span>Linked list</span></figcaption>${iwChains(lref, h)}</figure>`);
  if (tref.length || hv.some((n) => n.length === 3)) blocks.unshift(`<figure class="iw-b"><figcaption><span>Tree</span></figcaption>${iwTrees(tref, h)}</figure>`);
  const sc = scal.length ? `<div class="iw-sc">${scal.map(([k, x]) => {
    const was = pv && pv.fn === s.fn ? iwPath(pv.v, k) : void 0, ch = pv && pv.fn === s.fn && !iwSame(was, x);
    return `<span class="${ch ? "chg" : ""}"><code>${esc(k)}</code><b>${esc(iwShort(x, h, 18))}</b></span>`;
  }).join("")}</div>` : "";
  const ret = s.e === "return" ? `<p class="iw-ret">returns <b>${esc(iwShort(s.r, h, 60))}</b></p>` : "";
  return sc + blocks.join("") + ret || '<p class="iw-empty">No variables yet.</p>';
}
function iwCanSeeSolution(p) {
  return ivCanSee(p);
}
function iwArgs(p) {
  if (iw.custom) return iw.custom;
  const [a, w] = ivSplit(p.tests[Math.min(iw.test, p.tests.length - 1)]);
  return { args: a, expect: w };
}
function iwPanel(p, host, src) {
  if (iw.pid !== p.id) {
    iw.pid = p.id;
    iw.test = 0;
    iw.custom = null;
    iw.run = null;
    iw.form = false;
  }
  if (iw.src !== src) {
    iw.src = src;
    iw.run = null;
  }
  iw.lg = src === "mine" && iv.lang === "java" && ivJavaReady() ? "java" : "py";
  const fields = p.kind === "design" ? [["calls", "Calls"], ["args", "Arguments"]] : p.params.map((n) => [n, n]);
  const cur = iwArgs(p), vals = p.kind === "design" ? [cur.args[0], cur.args[1]] : cur.args;
  const R = iv.res[p.id], failed = src === "mine" && R && !R.own && R.lg === iw.lg ? new Set(R.results.filter((x) => !x.ok).map((x) => x.i)) : /* @__PURE__ */ new Set();
  host.innerHTML = `<div class="iw">
    <div class="iw-bar">
      <div class="iw-tests" role="radiogroup" aria-label="Input">${p.tests.map((t, i) => `<button type="button" role="radio" data-t="${i}" aria-checked="${!iw.custom && iw.test === i}"${failed.has(i) ? ' class="no" title="Your code failed this test"' : ""}>${failed.has(i) ? '<span aria-hidden="true">✗ </span>' : ""}Test ${i + 1}${failed.has(i) ? '<span class="sr-only"> (failed)</span>' : ""}</button>`).join("")}<button type="button" role="radio" data-t="own" aria-checked="${!!iw.custom}" aria-expanded="${iw.form}">${DS_ICON.edit}Your input</button></div>
    </div>
    <form class="iw-form" ${iw.form ? "" : "hidden"}><p class="ds-note">Each value is written as JSON, like <code>[2, 7, 11]</code>, <code>"text"</code> or <code>[[1, 0], [0, 1]]</code>. Keep it small: every step is drawn.</p>${fields.map(([k, t], i) => `<label class="al-f"><span>${esc(t)}</span><input name="${esc(k)}" value="${esc(JSON.stringify(vals[i]))}" autocomplete="off" spellcheck="false"></label>`).join("")}
      <div class="al-fbtn"><button type="submit" class="btn-ink sm">Watch with this input</button></div><p class="al-err" role="alert" hidden></p></form>
    <div id="iw-player"></div>
    ${src === "mine" && iw.lg === "py" ? `<details class="ds-card iw-cost" id="iw-costd"><summary><span class="ds-kick">Count my code's work on every test</span></summary><div id="iw-cost"></div></details>` : ""}
  </div>`;
  host.querySelectorAll("[data-t]").forEach((b) => b.onclick = () => {
    if (b.dataset.t === "own") {
      iw.form = !iw.form;
      iwPanel(p, host, src);
      if (iw.form) host.querySelector(".iw-form input").focus();
      return;
    }
    iw.test = +b.dataset.t;
    iw.custom = null;
    iw.form = false;
    iwPanel(p, host, src);
  });
  const f = host.querySelector(".iw-form");
  f.onsubmit = async (e) => {
    e.preventDefault();
    const got = ivReadForm(p, f);
    if (!got) return;
    const err = f.querySelector(".al-err");
    if (JSON.stringify(got).length > 4e3) {
      err.textContent = "That input is too big to watch step by step. Keep it under about 4,000 characters; Solve can run bigger inputs.";
      err.hidden = false;
      return;
    }
    let expect = null;
    try {
      const r = await ivJudge(p, p.py, [{ args: got }]), r0 = r.results && r.results[0];
      if (r0 && !r0.err) expect = JSON.parse(r0.got);
      else if (r0 && r0.err) {
        err.textContent = "This input breaks the problem's rules (our solution stops with " + r0.err.replace(/ \(line \d+\)$/, "") + "). Check the rules in the problem panel.";
        err.hidden = false;
        return;
      }
    } catch (x) {
    }
    iw.custom = { args: got, expect };
    iw.form = false;
    iwPanel(p, host, src);
  };
  const cd = host.querySelector("#iw-costd");
  if (cd) cd.ontoggle = () => {
    if (cd.open && !cd.dataset.done) {
      cd.dataset.done = 1;
      iwCost(p, host.querySelector("#iw-cost"), ivMine(p, "py"), iw.run, "mine");
    }
  };
  iwRecord(p, host);
}
async function iwRecord(p, host) {
  const ph = host.querySelector("#iw-player"), lg = iw.src === "ref" ? "py" : iw.lg, code = iw.src === "ref" ? p.py : ivMine(p, lg);
  const { args, expect } = iwArgs(p), key = JSON.stringify([iw.src, lg, code, args]), tok = ++iw.tok;
  if (iw.P) {
    iw.P.kill();
    iw.P = null;
  }
  if (iw.run && iw.run.key === key) {
    iwPlay(p, ph, iw.run, code);
    return;
  }
  ph.innerHTML = `<p class="iw-wait"><span class="ix-spin" aria-hidden="true"></span>${lg === "java" ? "Compiling your Java and running it line by line on our Java runner…" : ivJ.w ? "Running the code line by line…" : "Starting Python in your browser. The first time downloads about 12 MB, then it stays ready."} <button type="button" class="link-btn inline" id="iw-stop">Stop</button></p>`;
  const sb = ph.querySelector("#iw-stop");
  if (sb) sb.onclick = () => ivStop();
  let R;
  try {
    R = lg === "java" ? await ivJavaTrace(p, code, args, expect) : await ivAsk({ type: "trace", code, spec: JSON.stringify(p.spec), args: JSON.stringify(args), expect: JSON.stringify(expect === void 0 ? null : expect) }, IW_STEPS_MS);
  } catch (e) {
    ph.innerHTML = `<p class="iw-wait bad">${esc(e.message)}</p>`;
    return;
  }
  if (!host.isConnected || tok !== iw.tok) return;
  if (R.cancelled) {
    ph.innerHTML = `<p class="iw-wait">Stopped. <button type="button" class="link-btn inline" id="iw-again">Run it again</button></p>`;
    ph.querySelector("#iw-again").onclick = () => iwRecord(p, host);
    return;
  }
  if (R.fail) {
    ph.innerHTML = `<p class="iw-wait bad">${esc(R.fail)} <button type="button" class="link-btn inline" id="iw-again">Try again</button></p>`;
    ph.querySelector("#iw-again").onclick = () => iwRecord(p, host);
    return;
  }
  R.key = key;
  R.args = args;
  R.expect = expect;
  R.src = iw.src;
  R.lang = lg;
  iw.run = R;
  iwPlay(p, ph, R, code);
}
function iwPlay(p, ph, R, code, o = {}) {
  if (R.limit) {
    ph.innerHTML = `<p class="iw-wait bad">The code ran for more than ${IW_STEPS_MS / 1e3} seconds, so it was stopped. Is there a loop that never ends?</p>`;
    return;
  }
  if (R.load) {
    ph.innerHTML = `<p class="iw-wait bad">${R.lang === "java" ? "The code did not compile" : "The code did not load"}: ${esc(R.load)}</p>`;
    return;
  }
  const lg = R.lang === "java" ? "java" : "py", lines = code.replace(/\n$/, "").split("\n"), S = R.steps;
  if (!S.length) {
    ph.innerHTML = `<p class="iw-wait bad">${R.err ? esc(R.err) : "No line of the code ran."}</p>`;
    return;
  }
  const empty = R.src === "mine" && !R.err && (code.trim() === (lg === "java" ? p.start_java : p.start_py).trim() || S.filter((s) => s.e === "line").length <= 1);
  const P = { i: 0, play: false, timer: 0, alive: true, host: ph };
  ph.innerHTML = `${empty ? `<p class="ds-note iw-hint">Your function does no work yet, so there is little to watch. Write some code in the Code tab${iwCanSeeSolution(p) ? ", or watch the solution" : ""}.</p>` : ""}<div class="ds-ws${o.compact ? " compact iw-two" : dsCodeHidden() ? " noside" : ""}">
    <section class="ds-stage" aria-label="Your code running, line by line">
      <div class="ds-stage-top"><span class="ds-inp">${esc(p.kind === "design" ? R.args[0].join(", ") : p.params.map((n, i) => `${n} = ${JSON.stringify(R.args[i])}`).join("   ·   ")).slice(0, 160)}</span><span class="spacer"></span><span class="ds-chip" title="Lines of code run so far, counted as the code runs"><span>Lines run</span><b class="tnum" data-c="lines">0</b></span>${o.compact ? "" : `<button type="button" class="ds-tb" data-a="side" aria-pressed="${!dsCodeHidden()}" title="Show or hide the code and variables panel">${DS_ICON.code}<span>Code panel</span></button><button type="button" class="ds-tb" data-a="full" aria-label="Full screen" title="Full screen">${DS_ICON.full}</button>`}</div>
      <div class="al-canvas ds-canvas iw-canvas"></div>
      <div class="ds-say"><div aria-live="polite" class="ds-said"><p class="ds-what"></p><p class="ds-ev iw-stack" aria-label="Call stack"></p></div></div>
      <div class="ds-ctl"></div>
      <div class="iw-end" hidden></div>
    </section>
    <aside class="ds-side">
      <section class="al-panel ds-codep" aria-label="Code"><div class="al-ph"><span>${o.name || (R.src === "ref" ? "Our solution" : "Your code")} · ${lg === "java" ? "Java" : "Python"}</span><span class="iw-hits-k">runs per line</span></div><pre class="al-code ds-code">${lines.map((t, j) => `<div class="ln" data-ln="${j + 1}"><span class="n">${j + 1}</span><span>${dsHl(t, lg) || " "}</span><span class="iw-hit tnum"></span></div>`).join("")}</pre></section>
      <section class="al-panel" aria-label="State"><div class="al-ph"><span>Variables</span><span class="iw-fn"></span></div><dl class="al-vars ds-vars"></dl>
        <div class="al-ph ds-cph"><span>Counted as it runs</span></div><dl class="ds-ctr"><div><dt>Lines run</dt><dd class="tnum" data-c="lines">0</dd></div><div><dt>Function calls</dt><dd class="tnum" data-c="calls">0</dd></div><div><dt>Call stack depth</dt><dd class="tnum" data-c="depth">0</dd></div></dl></section>
    </aside></div>`;
  const q = (s) => ph.querySelector(s);
  const cum = [];
  {
    let ln = 0, cl = 0;
    S.forEach((s) => {
      if (s.e === "call") cl++;
      cum.push({ lines: ln, calls: cl, depth: s.st.length });
      if (s.e === "line") ln++;
    });
  }
  const hits = (i) => {
    const o2 = {};
    for (let k = 0; k < i; k++) if (S[k].e === "line") o2[S[k].l] = (o2[S[k].l] || 0) + 1;
    return o2;
  };
  P.stop = () => {
    clearTimeout(P.timer);
    P.play = false;
    P.sync();
  };
  P.kill = () => {
    clearTimeout(P.timer);
    P.play = false;
    P.alive = false;
  };
  P.sync = () => {
    if (P.bar) P.bar.sync({ k: P.i + 1, n: S.length, playing: P.play });
  };
  P.go = (i) => {
    if (!P.alive) return;
    P.i = Math.max(0, Math.min(S.length - 1, i));
    const s = S[P.i], pv = S[P.i - 1], last = P.i === S.length - 1;
    dsMorph(q(".iw-canvas"), iwDraw(s, pv && pv.fn === s.fn ? pv : null));
    q(".ds-what").innerHTML = iwSay(R, P.i, lines);
    q(".iw-stack").innerHTML = s.st.length > 1 ? s.st.map((f, k) => `<code>${k ? "→ " : ""}${esc(f)}</code>`).join("") : "";
    const pre = q(".ds-code"), H = hits(P.i);
    pre.querySelectorAll(".ln").forEach((l) => {
      const n = +l.dataset.ln, on = n === s.l;
      l.classList.toggle("active", on);
      if (on) l.setAttribute("aria-current", "true");
      else l.removeAttribute("aria-current");
      l.classList.toggle("err", last && !!R.err && R.line === n);
      l.querySelector(".iw-hit").textContent = H[n] ? "×" + H[n] : "";
    });
    const a = pre.querySelector(".ln.active");
    if (a) {
      const t = a.offsetTop - pre.offsetTop;
      if (t < pre.scrollTop || t > pre.scrollTop + pre.clientHeight - 24) pre.scrollTop = t - 40;
    }
    const vv = q(".ds-vars"), ks = Object.keys(s.v);
    q(".iw-fn").textContent = s.fn === "<module>" ? "" : "in " + s.fn;
    vv.innerHTML = ks.length ? ks.map((k) => `<div class="${pv && pv.fn === s.fn && !iwSame(pv.v[k], s.v[k]) ? "chg" : ""}"><dt>${esc(k)}</dt><dd>${esc(iwShort(s.v[k], s.h, 60))}</dd></div>`).join("") : '<p class="al-none-v">No variables yet.</p>';
    const c = cum[P.i], c0 = cum[P.i - 1] || { lines: 0, calls: 0, depth: 0 };
    ph.querySelectorAll("[data-c]").forEach((d) => {
      const k = d.dataset.c, before = d.textContent;
      d.textContent = c[k].toLocaleString("en-US");
      const row = d.closest(".ds-ctr > div");
      if (row) row.classList.toggle("chg", c[k] !== c0[k]);
      if (d.closest(".ds-chip") && before !== d.textContent && !dsReduce()) d.animate([{ transform: "translateY(-6px)", color: "var(--ref)" }, { transform: "none" }], { duration: 360, easing: DS_EASE });
    });
    P.sync();
    const end = q(".iw-end");
    end.hidden = !last;
    if (last && !end.dataset.on) {
      end.dataset.on = 1;
      end.innerHTML = iwEnd(p, R, lines);
      end.querySelectorAll("[data-go]").forEach((b) => b.onclick = () => P.go(+b.dataset.go));
      const ab = end.querySelector("[data-ask]");
      if (ab) ab.onclick = () => ivAskAbout(p, { code, lg, own: !!iw.custom, args: R.args }, { args: JSON.stringify(R.args), expect: JSON.stringify(R.expect), got: R.err ? "" : JSON.stringify(R.result), err: R.err || "" }, ab.dataset.ask);
      const cb = end.querySelector("[data-cmp]");
      if (cb) cb.onclick = () => ivCompare(p);
    }
    if (!last) end.dataset.on = "";
  };
  P.act = (a) => {
    if (a === "first") {
      P.stop();
      P.go(0);
    } else if (a === "back") {
      P.stop();
      P.go(P.i - 1);
    } else if (a === "fwd") {
      P.stop();
      P.go(P.i + 1);
    } else if (a === "next") {
      P.stop();
      P.go(P.i >= S.length - 1 ? 0 : P.i + 1);
    } else if (a === "last") {
      P.stop();
      P.go(S.length - 1);
    } else if (a === "play") {
      if (P.play) return P.stop();
      P.start();
    } else if (a === "side") {
      const hide = !dsCodeHidden();
      store.set("lr.dsa.code", hide ? "hide" : "show");
      q(".ds-ws").classList.toggle("noside", hide);
      q('[data-a="side"]').setAttribute("aria-pressed", !hide);
    } else if (a === "full") {
      const el = q(".ds-ws");
      if (document.fullscreenElement) document.exitFullscreen();
      else if (el.requestFullscreen) el.requestFullscreen().catch((e) => console.warn("Full screen was refused:", e && e.message));
    }
  };
  P.start = () => {
    if (P.i >= S.length - 1) P.go(0);
    P.play = true;
    P.sync();
    const tick = () => {
      if (!P.play || !P.alive || !ph.isConnected) return;
      if (P.i >= S.length - 1) {
        P.stop();
        return;
      }
      P.go(P.i + 1);
      P.timer = setTimeout(tick, 850);
    };
    P.timer = setTimeout(tick, 850);
  };
  P.bar = lrSteps(q(".ds-ctl"), { restart: () => P.act("first"), back: () => P.act("back"), next: () => P.act("fwd"), play: () => P.act("play"), jump: (k) => {
    P.stop();
    P.go(k - 1);
  } });
  ph.querySelectorAll(".ds-stage-top [data-a]").forEach((b) => b.onclick = () => P.act(b.dataset.a));
  if (!o.own) iw.P = ds.player = P;
  P.go(0);
  P.sync();
  if (!dsReduce() && !empty && !o.still) P.start();
  return P;
}
function iwEnd(p, R, lines) {
  const mine = R.src === "mine", res = R.err ? `<span class="bad">Error.</span> ${esc(R.err)}` : `${mine ? "Your code returned" : "Result"} <code>${esc(ivJson(R.result))}</code>`;
  const chk = R.err || R.expect == null ? R.expect == null && !R.err ? ' <span class="ds-note">This input has no expected answer to check against.</span>' : "" : R.ok ? ` <span class="good">That is the expected answer.</span>` : ` <span class="bad">The expected answer is <code>${esc(ivJson(R.expect))}</code>.</span>`;
  const tr = R.truncated ? `<p class="ds-note">The first ${R.steps.length.toLocaleString("en-US")} steps are shown. The code went on to the end: ${R.counts.lines.toLocaleString("en-US")} lines and ${R.counts.calls.toLocaleString("en-US")} calls in all. A smaller input shows every step.</p>` : "";
  const why = mine && !R.ok && R.expect != null ? iwWhy(p, R, lines) : null;
  const ask = mine && !R.ok && R.expect != null ? ivAskName() : "";
  return `<p>${res}${chk}</p>${R.print ? `<pre class="iw-print">${esc(R.print)}</pre>` : ""}${tr}${why ? `<div class="iw-why">${why.html}</div>` : ""}
    ${ask || mine && R.ok ? `<div class="ds-links">${ask ? `<button type="button" class="btn sm" data-ask="${esc(why && why.step || "")}">${esc(ask)}</button>` : ""}${mine && R.ok && !ivTest() && R.lang !== "java" ? '<button type="button" class="btn sm" data-cmp>Compare with the optimal solution</button>' : ""}</div>` : ""}`;
}
function iwWhy(p, R, lines) {
  const S = R.steps, out = [];
  let step = "";
  if (R.err) {
    const at = S.length - 1;
    out.push(`<p>The error happened on line ${R.line || S[at].l}, <code>${esc((lines[(R.line || S[at].l) - 1] || "").trim())}</code>. The last step shows the variables at that moment. <button type="button" class="link-btn inline" data-go="${at}">Go to that step</button></p>`);
    return { html: out.join(""), step: `step ${at + 1}: line ${R.line || S[at].l}` };
  }
  if (R.truncated || p.kind === "design") return null;
  if (Array.isArray(R.expect) && Array.isArray(R.result)) {
    const n = Math.min(R.expect.length, R.result.length);
    let i = 0;
    while (i < n && JSON.stringify(R.expect[i]) === JSON.stringify(R.result[i])) i++;
    if (i < n) out.push(`<p>The first wrong item is at index ${i}: <code>${esc(ivJson(R.result[i]))}</code> where <code>${esc(ivJson(R.expect[i]))}</code> was expected.</p>`);
    else if (R.expect.length !== R.result.length) out.push(`<p>The answer has ${R.result.length} item${R.result.length === 1 ? "" : "s"}; ${R.expect.length} were expected.</p>`);
  }
  let ri = -1;
  for (let k = S.length - 1; k >= 0; k--) if (S[k].e === "return" && S[k].st.length === 1) {
    ri = k;
    break;
  }
  if (ri < 0) return out.length ? { html: out.join(""), step } : null;
  const src = (lines[S[ri].l - 1] || "").trim(), m = src.match(/^return\s+([A-Za-z_]\w*)\s*$/);
  if (!m) {
    out.push(`<p>The answer was returned on line ${S[ri].l}, <code>${esc(src)}</code>. <button type="button" class="link-btn inline" data-go="${ri}">Go to that step</button></p>`);
    step = `step ${ri + 1}: return on line ${S[ri].l}`;
    return { html: out.join(""), step };
  }
  const name = m[1], fn = S[ri].fn;
  let j = -1;
  for (let k = ri; k > 0; k--) {
    const a = S[k], b = S[k - 1];
    if (a.st.length !== 1 || a.fn !== fn || b.st.length !== 1) continue;
    if (JSON.stringify(a.v[name]) !== JSON.stringify(b.v[name])) {
      j = k;
      break;
    }
  }
  if (j > 0) {
    const L = S[j - 1].l;
    const loop = S.slice(0, j).filter((x) => x.e === "line" && x.l === L).length;
    out.push(`<p>Your function returned <code>${esc(name)}</code>. It was last changed by line ${L}, <code>${esc((lines[L - 1] || "").trim())}</code>${loop > 1 ? ` (the ${loop}${["th", "st", "nd", "rd"][loop % 100 > 10 && loop % 100 < 14 || loop % 10 > 3 ? 0 : loop % 10]} time that line ran)` : ""}, which set it to <code>${esc(iwShort(S[j].v[name], S[j].h, 60))}</code>. Was that the right moment to change it? <button type="button" class="link-btn inline" data-go="${j}">Go to that step</button></p>`);
    step = `step ${j + 1}: line ${L} set ${name} = ${iwShort(S[j].v[name], S[j].h, 40)}`;
  } else out.push(`<p>Your function returned <code>${esc(name)}</code>, which never changed after it was first set. <button type="button" class="link-btn inline" data-go="${ri}">Go to the return</button></p>`);
  return { html: out.join(""), step };
}
async function iwCost(p, el, code, R, src) {
  if (!el) return;
  el.innerHTML = `<span class="ds-kick">How the work grows</span><p class="iw-wait"><span class="ix-spin" aria-hidden="true"></span>Counting the lines run on all ${p.tests.length} tests…</p>`;
  let M;
  try {
    M = await ivAsk({ type: "measure", code, spec: JSON.stringify(p.spec), tests: JSON.stringify(p.tests) }, IW_MEASURE_MS);
  } catch (e) {
    el.innerHTML = `<span class="ds-kick">How the work grows</span><p class="bad">${esc(e.message)}</p>`;
    return;
  }
  if (!el.isConnected) return;
  if (M.limit || M.load) {
    el.innerHTML = `<span class="ds-kick">How the work grows</span><p class="bad">${M.limit ? "Counting took too long and was stopped." : "The code did not load."}</p>`;
    return;
  }
  const rows = M.rows.map((r, i) => Object.assign({ i }, r)), byN = [...rows].sort((a, b) => a.n - b.n || a.lines - b.lines);
  const busy = R && R.perLine ? Object.entries(R.perLine).sort((a, b) => b[1] - a[1])[0] : null;
  const lines = code.split("\n");
  const showSpace = src === "ref";
  el.innerHTML = `<span class="ds-kick">How the work grows</span>
    ${showSpace ? `<p class="ds-space"><b>Time</b> <code>${esc(p.time)}</code> · <b>Space</b> <code>${esc(p.space)}</code> <span class="ds-note">for the solution</span></p>` : ""}
    ${busy && R.n ? `<p>On this input (n = ${R.n.toLocaleString("en-US")}), the busiest line was line ${busy[0]}, <code>${esc((lines[busy[0] - 1] || "").trim())}</code>, which ran <b>${busy[1].toLocaleString("en-US")}</b> time${busy[1] == 1 ? "" : "s"}: ${iwRatio(busy[1], R.n, p)}.${R.counts.depth > 1 ? ` The call stack went ${R.counts.depth} calls deep, and each waiting call keeps its own variables, which is extra memory.` : ""}</p>` : ""}
    ${iwChart(byN)}
    <table class="iw-tab"><thead><tr><th>Test</th><th>n${p.spec.size ? " = " + esc(p.spec.size.replace(/\*/g, "×")) : ""}</th><th>Lines run</th><th>Calls</th><th>Deepest stack</th><th>Lines ÷ n</th></tr></thead><tbody>${byN.map((r) => `<tr><td>${r.i + 1}${r.err ? ` <span class="bad">${esc(r.err)}</span>` : r.ok === false ? ' <span class="bad">wrong</span>' : ""}</td><td class="tnum">${r.n.toLocaleString("en-US")}</td><td class="tnum">${r.lines.toLocaleString("en-US")}</td><td class="tnum">${r.calls.toLocaleString("en-US")}</td><td class="tnum">${r.depth}</td><td class="tnum">${r.n ? (r.lines / r.n).toFixed(1) : "–"}</td></tr>`).join("")}</tbody></table>
    <p class="ds-note">n is the size of the input: ${p.spec.size ? `here <code>${esc(p.spec.size.replace(/\*/g, "×"))}</code>, the quantity the time bound is written in` : p.kind === "design" ? "the number of calls" : "the length of the longest list or string, the number of nodes, or the number when there is no list"}. Every number here was counted while ${src === "ref" ? "our solution" : "your code"} ran these tests in your browser. If lines ÷ n stays about the same as n grows, the work grows like n; if it grows in step with n, the work grows like n².</p>`;
}
function iwRatio(k, n, p) {
  const r = k / n;
  if (p.kind === "design") return `${r.toFixed(1)} times per call`;
  if (r >= 0.8 && r <= 1.25) return `about once per item (${k} for ${n})`;
  const sq = /²|\^2|n \* n|n × n/.test(p.time), near = (a, b) => Math.abs(a - b) <= Math.max(1, b * 0.1);
  if (sq && n > 3 && near(k, n * n)) return `about n × n times (${n} × ${n} = ${n * n})`;
  if (sq && n > 3 && near(k, n * (n - 1) / 2)) return `about n × (n − 1) ÷ 2 times, once per pair (${n} × ${n - 1} ÷ 2 = ${n * (n - 1) / 2})`;
  if (n > 7 && /log/.test(p.time) && k <= Math.ceil(Math.log2(n)) + 1) return `about log₂ n times (log₂ ${n} ≈ ${Math.log2(n).toFixed(1)}), because each pass halves what is left`;
  return `${r.toFixed(1)} times per item of the input`;
}
function iwChart(rows) {
  const pts = rows.filter((r) => r.n > 0 && !r.err);
  if (pts.length < 2) return "";
  const W = 520, H = 160, L = 46, B = 26, mx = Math.max(...pts.map((r) => r.n)), my = Math.max(...pts.map((r) => r.lines), 1);
  const X = (n) => L + n / mx * (W - L - 14), Y = (v) => H - B - v / my * (H - B - 12);
  return `<svg class="iw-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Lines run against input size, one point per test"><line class="ax" x1="${L}" y1="${H - B}" x2="${W - 8}" y2="${H - B}"/><line class="ax" x1="${L}" y1="8" x2="${L}" y2="${H - B}"/>
    <text x="${L - 6}" y="${Y(my) + 4}" text-anchor="end">${my.toLocaleString("en-US")}</text><text x="${L - 6}" y="${H - B + 4}" text-anchor="end">0</text><text x="${W - 8}" y="${H - 6}" text-anchor="end">n = ${mx.toLocaleString("en-US")}</text><text x="${L}" y="${H - 6}">input size n →</text>
    <polyline class="ln" points="${pts.map((r) => `${X(r.n).toFixed(1)},${Y(r.lines).toFixed(1)}`).join(" ")}"/>${pts.map((r) => `<circle cx="${X(r.n).toFixed(1)}" cy="${Y(r.lines).toFixed(1)}" r="4"><title>Test ${r.i + 1}: n = ${r.n}, ${r.lines} lines</title></circle>`).join("")}</svg>`;
}
(window.LR_I150 = window.LR_I150 || {}).watch = { trace: (p, code, args, expect) => ivAsk({ type: "trace", code, spec: JSON.stringify(p.spec), args: JSON.stringify(args), expect: JSON.stringify(expect === void 0 ? null : expect) }, IW_STEPS_MS), draw: iwDraw, say: iwSay, state: iw };

// src/js/29b-i150-help.js
import { esc as esc2 } from "lr-shell";
var ih = { test: 0, custom: null, P: [], tok: 0, pid: null };
var ihKill = () => {
  ih.P.forEach((P) => P && P.kill());
  ih.P = [];
};
function ihArgs(p) {
  if (ih.custom) return ih.custom;
  const [a, w] = ivSplit(p.tests[Math.min(ih.test, p.tests.length - 1)]);
  return { args: a, expect: w };
}
function ihCompare(p, host, code) {
  ihKill();
  if (ih.pid !== p.id) {
    ih.pid = p.id;
    ih.test = 0;
    ih.custom = null;
  }
  if (ivTest()) {
    host.innerHTML = `<section class="ds-card ix-gate"><p>Comparing with our solution is locked while a test is running.</p></section>`;
    return;
  }
  ivSave(p.id, (s) => {
    s.saw = 1;
  });
  host.innerHTML = `<div class="ih">
    <section class="ih-sec ih-run"><div class="ih-runh"><span class="ds-kick">Both on the same input</span>
      <div class="iw-tests" role="radiogroup" aria-label="Input">${p.tests.map((t, i) => `<button type="button" role="radio" data-t="${i}" aria-checked="${ih.test === i}">Test ${i + 1}</button>`).join("")}</div></div>
      <p class="ih-vs" id="ih-vs" aria-live="polite"></p>
      <div class="ih-two"><div class="ih-col"><p class="ih-colh"><b>Your code</b></p><div id="ih-a"></div></div><div class="ih-col"><p class="ih-colh"><b>Our solution</b><code>${esc2(p.time)}</code></p><div id="ih-b"></div></div></div></section>
    <section class="ds-card ih-sec" id="ih-grow"><span class="ds-kick">Every test, counted</span></section>
  </div>`;
  host.querySelectorAll("[data-t]").forEach((b) => b.onclick = () => {
    ih.test = +b.dataset.t;
    ihCompare(p, host, code);
  });
  ihRun(p, host, code);
}
async function ihRun(p, host, code) {
  const { args, expect } = ihArgs(p), tok = ++ih.tok, A = host.querySelector("#ih-a"), B = host.querySelector("#ih-b");
  const wait = `<p class="iw-wait"><span class="ix-spin" aria-hidden="true"></span>${ivJ.w ? "Running the code line by line…" : "Starting Python in your browser. The first time downloads about 12 MB, then it stays ready."}</p>`;
  A.innerHTML = B.innerHTML = wait;
  const ask = (c) => ivAsk({ type: "trace", code: c, spec: JSON.stringify(p.spec), args: JSON.stringify(args), expect: JSON.stringify(expect === void 0 ? null : expect) }, IW_STEPS_MS);
  let Ra, Rb;
  try {
    Ra = await ask(code);
    if (!host.isConnected || tok !== ih.tok) return;
    Rb = await ask(p.py);
  } catch (e) {
    A.innerHTML = B.innerHTML = `<p class="iw-wait bad">${esc2(e.message)}</p>`;
    return;
  }
  if (!host.isConnected || tok !== ih.tok) return;
  if (Ra.cancelled || Rb.cancelled) {
    A.innerHTML = B.innerHTML = '<p class="iw-wait">Stopped.</p>';
    return;
  }
  Ra.args = Rb.args = args;
  Ra.expect = Rb.expect = expect;
  Ra.src = "mine";
  Rb.src = "ref";
  ihKill();
  ih.P = [iwPlay(p, A, Ra, code, { compact: 1, own: 1, name: "Your code" }), iwPlay(p, B, Rb, p.py, { compact: 1, own: 1, name: "Our solution" })];
  if (ih.P[1]) ds.player = ih.P[1];
  const vs = host.querySelector("#ih-vs"), la = Ra.counts && Ra.counts.lines, lb = Rb.counts && Rb.counts.lines;
  if (vs && la && lb) vs.innerHTML = `On test ${ih.test + 1}, your code runs <b class="tnum">${la.toLocaleString("en-US")}</b> lines and our solution <b class="tnum">${lb.toLocaleString("en-US")}</b>. Both are counted from the runs, not estimated.`;
  ihGrow(p, host.querySelector("#ih-grow"), code);
}
async function ihGrow(p, el, code) {
  const head = '<span class="ds-kick">Every test, counted</span>';
  el.innerHTML = head + `<p class="iw-wait"><span class="ix-spin" aria-hidden="true"></span>Running both programs on all ${p.tests.length} tests with a line counter…</p>`;
  const ask = (c) => ivAsk({ type: "measure", code: c, spec: JSON.stringify(p.spec), tests: JSON.stringify(p.tests) }, IW_MEASURE_MS);
  let Ma, Mb;
  try {
    Ma = await ask(code);
    Mb = await ask(p.py);
  } catch (e) {
    el.innerHTML = head + `<p class="bad">${esc2(e.message)}</p>`;
    return;
  }
  if (!el.isConnected) return;
  if (Ma.limit || Mb.limit || Ma.load || Mb.load || Ma.cancelled || Mb.cancelled) {
    el.innerHTML = head + '<p class="bad">Counting took too long, was stopped, or the code did not load, so there is nothing to compare.</p>';
    return;
  }
  const rows = Ma.rows.map((r, i) => ({ i, n: r.n, a: r.lines, b: Mb.rows[i].lines, stopA: r.err === "did not finish", okA: r.ok !== false && !r.err, okB: Mb.rows[i].ok !== false && !Mb.rows[i].err })).sort((x, y) => x.n - y.n || x.a - y.a);
  rows.forEach((r) => {
    if (r.stopA) r.a -= 1;
  });
  const max = Math.max(1, ...rows.map((r) => Math.max(r.stopA ? 0 : r.a, r.b)));
  const bar = (v, k) => `<span class="ih-bar ${k}"><i style="width:${Math.min(100, Math.max(0.6, 100 * v / max)).toFixed(1)}%"></i></span>`;
  el.innerHTML = head + `<p>Lines of code run on each test, smallest input first.</p>
    <table class="iw-tab ih-tab"><thead><tr><th>Test</th><th>n${p.spec.size ? " = " + esc2(p.spec.size.replace(/\*/g, "×")) : ""}</th><th>Your code</th><th>Our solution</th></tr></thead><tbody>${rows.map((r) => `<tr><td>${r.i + 1}</td><td class="tnum">${r.n.toLocaleString("en-US")}</td><td>${bar(r.a, "a")}<span class="tnum">${r.a.toLocaleString("en-US")}${r.stopA ? "+" : ""}</span>${r.stopA ? ' <span class="bad">stopped</span>' : r.okA ? "" : ' <span class="bad">wrong</span>'}</td><td>${bar(r.b, "b")}<span class="tnum">${r.b.toLocaleString("en-US")}</span>${r.okB ? "" : ' <span class="bad">wrong</span>'}</td></tr>`).join("")}</tbody></table>
    <p class="ds-note">Counted in your browser while each program ran. These are lines run, not seconds: they show how the work grows with n. The tests are small, so the gap here is the start of the curve, not its end.</p>`;
}
(window.LR_I150 = window.LR_I150 || {}).help = { state: ih, measure: (p, code) => ivAsk({ type: "measure", code, spec: JSON.stringify(p.spec), tests: JSON.stringify(p.tests) }, IW_MEASURE_MS) };

// src/js/29-i150.js
var I150_BY = {};
I150.forEach((p, i) => {
  p.n = i + 1;
  I150_BY[p.id] = p;
});
var IV_TOPIC = {};
I150_TOPICS.forEach((t) => IV_TOPIC[t.id] = t);
var I150_RETIRED = { "running-total": "last-word-length", "squeeze-runs": "one-of-each", "smallest-missing": "all-selections", "triangle-row": "cheapest-way-down", "next-arrangement": "find-in-text", "squares-sorted": "many-trades", "swap-vowels": "zeros-to-back", "closest-three": "best-ring-stretch", "best-k-days": "flip-k-zeros", "repaint-k": "fewest-pins", "scrambled-inside": "digit-square-chain", "stretches-summing-to": "keep-the-loners", "fewest-cancellations": "sort-the-chain", "rooms-needed": "most-frequent-k", "queue-of-two-stacks": "copy-with-random", "biggest-poster": "bracket-sums", "expand-repeats": "loop-in-chain", "middle-link": "keep-the-loners", "dedupe-sorted-chain": "sort-the-chain", "weave-ends": "link-each-level", "widest-path": "level-averages", "shared-ancestor": "closest-common-ancestor", "unbeaten-nodes": "flatten-to-a-chain", "paint-bucket": "copy-the-graph", "shortest-clear-path": "spreading-mould", "extra-cable": "closest-pair-in-bst", "cheap-flights": "evenly-balanced", "mirror-pieces": "longest-mirror-stretch", "mountain-top": "find-a-peak", "slowest-reading-speed": "search-sorted-grid", "letter-blocks": "weave-two-strings", "coin-mixes": "k-trades", "number-messages": "largest-solid-square", "even-split": "the-one-not-in-three", "grow-the-capital": "most-frequent-k", "smallest-pair-sums": "smash-stones", "even-lines": "zeros-to-back", "quad-tree-grid": "evenly-balanced", "ladders-and-slides": "spreading-mould", "gene-edits": "signal-delay", "exchange-rates": "friend-groups", "all-words-in-a-row": "flip-k-zeros", "most-on-one-line": "missing-ticket", "and-of-a-range": "count-the-ones", "zeros-at-the-end": "three-colour-sort", "impact-score": "warmer-day", "zigzag-rows": "flip-the-chain", "pick-a-member": "all-selections", "fair-stickers": "shared-thread" };
(function ivMigrate() {
  try {
    const re = (id) => I150_RETIRED[id] && I150_BY[I150_RETIRED[id]] ? I150_RETIRED[id] : null;
    const P = JSON.parse(store2.get("lr.plan") || "null");
    let ch = false;
    if (P && Array.isArray(P.tasks)) P.tasks.forEach((t) => {
      const to = t && t.kind === "i150" && !t.done && re(t.ref);
      if (to) {
        const q = I150_BY[to];
        t.ref = to;
        t.title = q.title;
        t.sub = "Important 150 · " + q.level;
        ch = true;
      } else if (t && t.kind === "i150" && I150_BY[t.ref] && t.title !== I150_BY[t.ref].title) {
        t.title = I150_BY[t.ref].title;
        ch = true;
      }
    });
    if (ch) store2.set("lr.plan", JSON.stringify(P));
    const T = JSON.parse(store2.get("lr.i150.test") || "null");
    if (T && Array.isArray(T.ids) && T.ids.some(re)) {
      T.ids = T.ids.map((id) => re(id) || id).filter((id, i, a) => I150_BY[id] && a.indexOf(id) === i);
      T.res = Object.fromEntries(Object.entries(T.res || {}).filter(([id]) => I150_BY[id]));
      store2.set("lr.i150.test", JSON.stringify(T));
    }
    const L = JSON.parse(store2.get("lr.last") || "null");
    if (L && L.k === "i150" && !I150_BY[L.id]) store2.set("lr.last", "null");
    const live = JSON.parse(store2.get("lr.cx.live") || "null");
    if (live && live.kind === "coding" && !I150_BY[live.ref]) store2.set("lr.cx.live", "null");
  } catch (e) {
  }
})();
var IV_LIMIT = 5e3;
var IV_EXAMPLES = 3;
var iv = { id: null, topic: "all", level: "all", q: "", guide: "problem", lang: store2.get("lr.i150.lang") === "java" ? "java" : "py", res: {}, busy: false, testOpen: false };
function ivSave(id, f) {
  const p = ivP(id);
  f(p);
  p.last = Date.now();
  store2.set("lr.i150." + id, JSON.stringify(p));
}
var ivDraftKey = (id, lg) => "lr.i150.code." + id + "." + lg;
var ivCode = (p, lg) => {
  const d = store2.get(ivDraftKey(p.id, lg));
  return d != null ? d : lg === "java" ? p.start_java : p.start_py;
};
var ivJ = { w: null, ready: null, version: "", cancel: null };
function ivWorker() {
  if (ivJ.ready) return ivJ.ready;
  ivJ.ready = pyJudgeStart(I150_HARNESS).then((v) => {
    ivJ.w = true;
    ivJ.version = v;
  }, (e) => {
    ivJ.ready = null;
    ivJ.w = null;
    throw e;
  });
  return ivJ.ready;
}
function ivKill() {
  pyJudgeStop();
  ivJ.w = null;
  ivJ.ready = null;
}
function ivStop() {
  if (ivJ.cancel) ivJ.cancel();
}
var ivChain = Promise.resolve();
function ivSerial(f) {
  const r = ivChain.then(f, f);
  ivChain = r.catch(() => {
  });
  return r;
}
function ivJudge(p, code, tests, onOne) {
  return ivSerial(() => ivJudge1(p, code, tests, onOne));
}
async function ivJudge1(p, code, tests, onOne) {
  await ivWorker();
  return new Promise((ok) => {
    const got = [];
    let timer = 0, over = false;
    const end = (v) => {
      if (over) return;
      over = true;
      clearTimeout(timer);
      ivJ.cancel = null;
      ok(v);
    };
    const arm = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        ivKill();
        end({ results: got, limit: got.length });
      }, IV_LIMIT);
    };
    ivJ.cancel = () => {
      ivKill();
      end({ results: got, cancelled: true });
    };
    const job = pyJudgeSend({ type: "run", code, spec: JSON.stringify(p.spec), tests: JSON.stringify(tests) }, (r) => {
      if (over) return;
      got.push(r);
      if (onOne) onOne(r);
      arm();
    });
    arm();
    job.done.then((out) => end(out || { results: got, cancelled: true }));
  });
}
function ivAsk(msg, ms) {
  return ivSerial(() => ivAsk1(msg, ms));
}
async function ivAsk1(msg, ms) {
  await ivWorker();
  return new Promise((ok) => {
    let over = false;
    const end = (v) => {
      if (over) return;
      over = true;
      clearTimeout(timer);
      ivJ.cancel = null;
      ok(v);
    };
    const timer = setTimeout(() => {
      ivKill();
      end({ limit: true });
    }, ms);
    ivJ.cancel = () => {
      ivKill();
      end({ cancelled: true });
    };
    pyJudgeSend(msg).done.then((out) => end(out || { cancelled: true }));
  });
}
function ivSplit(t) {
  const i = t.lastIndexOf(" -> ");
  return i < 0 ? [JSON.parse(t), void 0] : [JSON.parse(t.slice(0, i)), JSON.parse(t.slice(i + 4))];
}
var ivJson = (v) => JSON.stringify(v).replace(/\{"any":\[([^[\]{}]*)\]\}/g, (m, a) => a.split(",").join(" or ")).replace(/,(?=\S)/g, ", ");
function ivInputs(p, args) {
  if (p.kind === "design") return `<div class="ix-io-r"><span>calls</span><code>${esc3(args[0].map((m, i) => m + "(" + args[1][i].map(ivJson).join(", ") + ")").join(", "))}</code></div>`;
  return args.map((a, i) => `<div class="ix-io-r"><span>${esc3(p.params[i] || "arg" + i)}</span><code>${esc3(ivJson(a))}</code></div>`).join("");
}
function ivLevel(l) {
  return `<span class="ix-lv ${l.toLowerCase()}">${l}</span>`;
}
function ivStatus(id) {
  const p = ivP(id);
  return p.solved ? "done" : p.tries || p.code ? "started" : "new";
}
function ivDot(id) {
  const s = ivStatus(id);
  return s === "done" ? `<span class="ds-st done" aria-label="Solved">${DS_ICON.check}</span>` : s === "started" ? '<span class="ds-st started" aria-label="Attempted"></span>' : '<span class="ds-st" aria-label="Not started"></span>';
}
function ivPre(code, lg) {
  return `<pre class="al-code ix-sol">${code.replace(/\n$/, "").split("\n").map((t, j) => `<div class="ln"><span class="n">${j + 1}</span><span>${dsHl2(t, lg) || " "}</span></div>`).join("")}</pre>`;
}
function ivCount() {
  return { solved: I150.filter((p) => ivSolved(p.id)).length, all: I150.length };
}
function ivNext() {
  const last = I150.map((p2) => [p2, ivP(p2.id).last || 0]).filter((x) => x[1] && !ivSolved(x[0].id)).sort((a, b) => b[1] - a[1])[0];
  if (last) return { p: last[0], why: "Continue" };
  const p = I150.find((x) => !ivSolved(x.id));
  return p ? { p, why: ivCount().solved ? "Next problem" : "Start with" } : null;
}
function ivRows() {
  const q = iv.q.trim().toLowerCase();
  return I150.filter((p) => (iv.topic === "all" || p.topic === iv.topic) && (iv.level === "all" || p.level === iv.level) && (!q || p.title.toLowerCase().includes(q) || (p.former || "").toLowerCase().includes(q) || p.story.toLowerCase().includes(q)));
}
function ivRender() {
  if (iv.testOpen || ivTest()) return ivTestHome();
  const c = ivCount(), nx = ivNext(), rows = ivRows();
  const byTopic = I150_TOPICS.map((t) => ({ t, ps: rows.filter((p) => p.topic === t.id) })).filter((g) => g.ps.length);
  return `<div class="ix-list">
    <div class="ds-prog"><div class="ds-prog-t"><b class="tnum">${c.solved}</b> of ${c.all} solved<span>· Python answers run for real in your browser</span></div><div class="ds-bar"><i style="width:${Math.round(100 * c.solved / c.all)}%"></i></div>
      ${nx ? `<button type="button" class="btn-ink ds-cont" data-iv="${nx.p.id}">${esc3(nx.why)}: ${esc3(nx.p.title)} ${DS_ICON.next}</button>` : ""}</div>
    <section class="ix-test-cta"><div><b>Interview test</b><span>Two or three problems against the clock, with hints and solutions locked. You get a report at the end.</span></div><button type="button" class="btn" id="ix-test">${DS_ICON.code}Start a test</button></section>
    <div class="ix-filters">
      <div class="ix-topics" role="radiogroup" aria-label="Topic"><button type="button" role="radio" data-top="all" aria-checked="${iv.topic === "all"}">All <span class="tnum">${I150.length}</span></button>${I150_TOPICS.map((t) => {
    const s = I150.filter((p) => p.topic === t.id && ivSolved(p.id)).length;
    return `<button type="button" role="radio" data-top="${t.id}" aria-checked="${iv.topic === t.id}">${esc3(t.title)} <span class="tnum">${s ? s + "/" : ""}${t.count}</span></button>`;
  }).join("")}</div>
      <div class="ix-frow"><label class="ds-search">${DS_ICON.search}<input type="search" id="ix-q" placeholder="Find a problem" value="${esc3(iv.q)}" autocomplete="off"></label>
        <div class="seg" role="radiogroup" aria-label="Level">${["all", "Easy", "Medium", "Hard"].map((l) => `<button type="button" role="radio" data-lev="${l}" aria-checked="${iv.level === l}">${l === "all" ? "All levels" : l}</button>`).join("")}</div></div>
    </div>
    ${rows.length ? byTopic.map((g) => `<section class="ix-group"><h2>${esc3(g.t.title)}<span class="tnum">${g.ps.filter((p) => ivSolved(p.id)).length}/${g.ps.length}</span></h2><ol class="ix-rows">${g.ps.map((p) => `<li><button type="button" data-iv="${p.id}">${ivDot(p.id)}<span class="ix-n tnum">${p.n}</span><span class="ix-t">${esc3(p.title)}</span>${p.kind === "design" ? '<span class="ix-tag">design</span>' : ""}${ivLevel(p.level)}</button></li>`).join("")}</ol></section>`).join("") : '<p class="ds-note">No problem matches. Try another word or level.</p>'}</div>`;
}
function ivWire(box) {
  box.querySelectorAll("[data-iv]").forEach((b) => b.onclick = () => ivOpen(b.dataset.iv, ivTest() ? "solve" : void 0));
  box.querySelectorAll("[data-top]").forEach((b) => b.onclick = () => {
    iv.topic = b.dataset.top;
    renderDsa();
  });
  box.querySelectorAll("[data-lev]").forEach((b) => b.onclick = () => {
    iv.level = b.dataset.lev;
    renderDsa();
  });
  const qi = box.querySelector("#ix-q");
  if (qi) qi.oninput = () => {
    iv.q = qi.value;
    const pos = qi.selectionStart;
    renderDsa();
    const n = $("#ix-q");
    n.focus();
    n.setSelectionRange(pos, pos);
  };
  const t = box.querySelector("#ix-test");
  if (t) t.onclick = () => {
    iv.testOpen = true;
    renderDsa();
  };
  ivWireTest(box);
}
var IV_MODES = [["problem", "Problem", "learn", "Problem"], ["solve", "Solve", "code", "Solve"], ["mine", "Visualize My Code", "play", "Visualize"], ["optimal", "Understand Optimal", "check", "Optimal"]];
var IV_ROUTE = { problem: "", solve: "solve", mine: "visualize", optimal: "optimal" };
var IV_OPT = [["idea", "Intuition"], ["algo", "Algorithm"], ["watch", "Watch it run"], ["code", "Code"], ["cost", "Complexity"]];
iv.mode = "problem";
iv.opt = "idea";
iv.left = store2.get("lr.i150.left") ? store2.get("lr.i150.left") !== "hide" : !dsNarrow();
var ivTagT = (t) => I150_TAGS[t] || t;
var ivCanSee = (p) => !ivTest() && (ivP(p.id).solved || ivP(p.id).saw || (ivP(p.id).stuck || 0) >= ivLadder(p).length);
var ivInTest = (p) => {
  const T = ivTest();
  return !!(T && T.ids.includes(p.id));
};
var ivMine = (p, lg = "py") => $("#ix-code") && iv.lang === lg ? $("#ix-code").value : ivCode(p, lg);
var ivUntouched = (p, lg = "py") => ivMine(p, lg).trim() === (lg === "java" ? p.start_java : p.start_py).trim();
function ivOpen(id, m) {
  if (!I150_BY[id]) return;
  lrMark("i150", id);
  ds.tab = "150";
  iv.id = id;
  iv.mode = IV_ROUTE.hasOwnProperty(m) ? m : ivStatus(id) === "new" ? "problem" : "solve";
  iv.opt = "idea";
  iv.compare = false;
  if (mode !== "dsa") setMode("dsa");
  else {
    renderDsa();
    routeSync();
  }
  scrollTo(0, 0);
}
function ivSetMode(m) {
  if (!IV_ROUTE.hasOwnProperty(m) || iv.mode === m) return;
  const p = I150_BY[iv.id];
  if (!p) return;
  if (m === "optimal" && ivInTest(p)) return;
  iv.mode = m;
  if (iv.P) {
    iv.P.kill();
    iv.P = null;
  }
  ivRenderProblem();
  routeSync();
  const t = $("#ix-mt-" + m);
  if (t) t.focus({ preventScroll: true });
}
function ivRenderProblem() {
  const r = ivDrawProblem();
  lrEmit("i150:problem");
  return r;
}
function ivDrawProblem() {
  const p = I150_BY[iv.id], box = $("#dsa"), list = I150, k = list.indexOf(p), inTest = ivInTest(p);
  if (inTest && iv.mode === "optimal") iv.mode = "solve";
  if (iw.P) {
    iw.P.kill();
    iw.P = null;
  }
  ihKill();
  ih.tok++;
  const m = iv.mode, read = m === "problem";
  box.innerHTML = `<div class="ds-lesson ix-page ix-m-${m}${!read && iv.left ? "" : " ix-noleft"}">
    <div class="lr-subbar ds-sub"><button type="button" class="lr-back" id="ix-back">${DS_ICON.back}${inTest ? "Test overview" : "Important 150"}</button><span class="lr-crumb">${esc3(IV_TOPIC[p.topic].title)} · ${p.n} of ${list.length}</span><span class="spacer"></span>
      ${inTest ? `<span class="ix-clock tnum" id="ix-clock" aria-live="off"></span><button type="button" class="btn-ink sm" id="ix-finish">Finish test</button>` : `<div class="lr-pn"><button type="button" class="lr-pn-b" id="ix-pp" ${k > 0 ? "" : "disabled"}>${DS_ICON.prev}<span>Previous</span></button><button type="button" class="lr-pn-b" id="ix-np" ${k < list.length - 1 ? "" : "disabled"}><span>Next</span>${DS_ICON.next}</button></div>`}</div>
    <div class="ix-bar">
      <button type="button" class="ds-tb ix-lefttog" id="ix-lefttog" aria-pressed="${iv.left}" aria-controls="ds-guide" title="Show or hide the problem panel" ${read ? "hidden" : ""}>${DS_ICON.side}<span>Problem panel</span></button>
      <div class="ix-modes" role="tablist" aria-label="Learning mode">${IV_MODES.map(([c, t, ic, sh], i) => `<button type="button" role="tab" id="ix-mt-${c}" data-mode="${c}" aria-selected="${c === m}" aria-controls="ds-main" tabindex="${c === m ? 0 : -1}" ${inTest && c === "optimal" ? 'disabled title="Locked during the test"' : ""}><span class="ix-mn tnum" aria-hidden="true">${i + 1}</span>${DS_ICON[ic]}<span class="ix-ml">${t}</span><span class="ix-ms" aria-hidden="true">${sh}</span></button>`).join("")}</div>
    </div>
    <div class="ds-desk ix-desk">
      <aside class="ds-guide ix-left" id="ds-guide" aria-label="The problem and hints" ${read || !iv.left ? "hidden" : ""}></aside>
      <main class="ds-centre ix-centre" id="ds-main" role="tabpanel" aria-labelledby="ix-mt-${m}"></main>
    </div></div>`;
  const on = (s, f) => {
    const b = box.querySelector(s);
    if (b) b.onclick = f;
  };
  on("#ix-back", () => {
    iv.id = null;
    renderDsa();
    routeSync();
    scrollTo(0, 0);
  });
  on("#ix-pp", () => ivOpen(list[k - 1].id));
  on("#ix-np", () => ivOpen(list[k + 1].id));
  on("#ix-finish", () => ivFinishTest());
  on("#ix-lefttog", () => ivToggleLeft());
  const tabs = [...box.querySelectorAll("[data-mode]:not([disabled])")];
  tabs.forEach((t, i) => {
    t.onclick = () => ivSetMode(t.dataset.mode);
    t.onkeydown = (e) => {
      const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      ivSetMode(tabs[(i + d + tabs.length) % tabs.length].dataset.mode);
    };
  });
  if (!read) ivLeft(p);
  const main = box.querySelector("#ds-main");
  ({ problem: ivMProblem, solve: ivMSolve, mine: ivMMine, optimal: ivMOptimal })[m](p, main);
  if (inTest) ivTick();
}
function ivToggleLeft(force) {
  iv.left = force == null ? !iv.left : !!force;
  store2.set("lr.i150.left", iv.left ? "show" : "hide");
  const page = $("#dsa .ix-page"), g = $("#ds-guide"), b = $("#ix-lefttog");
  if (!page || !g) return;
  page.classList.toggle("ix-noleft", !iv.left);
  g.hidden = !iv.left;
  if (b) b.setAttribute("aria-pressed", iv.left);
  if (iv.left && !g.innerHTML) ivLeft(I150_BY[iv.id]);
}
function ivLeft(p) {
  const el = $("#ds-guide");
  if (!el) return;
  const ex = p.tests.slice(0, 2).map(ivSplit), inTest = ivInTest(p);
  el.innerHTML = `<header class="ds-lh"><p class="ds-lv">${ivLevel(p.level)}${ivSolved(p.id) ? `<span class="ix-ok">${DS_ICON.check}Solved</span>` : ""}</p><h1>${esc3(p.title)}</h1></header>
    <div class="ds-read ix-lread">
      <p class="ix-story">${esc3(p.story)}</p>${p.kind === "design" ? `<p class="ix-methods">${p.methods.map((x) => `<code>${esc3(x)}</code>`).join(" ")}</p>` : ""}
      ${ex.map(([a, w], i) => `<div class="ix-ex ix-exs"><span class="ds-kick">Example ${i + 1}</span>${ivInputs(p, a)}<div class="ix-io-r out"><span>${p.kind === "design" ? "returns" : "answer"}</span><code>${esc3(ivJson(w))}</code></div></div>`).join("")}
      <details class="ix-rules"><summary>Rules</summary><ul class="ds-goals">${p.rules.map((r) => `<li>${esc3(r)}</li>`).join("")}</ul></details>
      <section class="ix-hints" aria-label="Hints"><h2 class="ds-kick">Hints</h2><div id="ix-ladder"></div></section>
      <button type="button" class="link-btn inline ix-more-p" id="ix-full">Read the whole problem ${DS_ICON.next}</button>
    </div>`;
  el.querySelector("#ix-full").onclick = () => ivSetMode("problem");
  if (inTest) el.querySelector("#ix-ladder").innerHTML = '<p class="ds-note">Hints are locked during the test.</p>';
  else ivHints(p, el.querySelector("#ix-ladder"));
}
function ivRungs(p) {
  const L = p.lesson && DS_LES[p.lesson];
  return [
    { k: "Hint 1", t: p.hints[0] },
    { k: "Hint 2", t: p.hints[1] },
    { k: "Hint 3", t: p.hints[2] },
    { k: "The pattern", t: p.pattern, les: L || null },
    { k: "The approach most people try first", t: p.natural },
    { k: "The idea", t: p.idea, steps: p.steps }
  ].filter((r) => r.t);
}
function ivLadder(p) {
  return ivRungs(p).map((r) => ({ k: r.k, h: r.les ? `<b>${esc3(r.t)}</b><button type="button" class="link-btn inline ds-watch" data-les="${r.les.id}">${DS_ICON.play}Watch it in the lesson “${esc3(r.les.title)}”</button>` : r.steps ? `${esc3(r.t)}<ol class="ds-derive">${r.steps.map((s) => `<li>${esc3(s)}</li>`).join("")}</ol>` : esc3(r.t) }));
}
function ivHints(p, el) {
  const steps = ivLadder(p), n = Math.min(ivP(p.id).stuck || 0, steps.length);
  el.innerHTML = `${n ? `<ol class="ix-ladder">${steps.slice(0, n).map((s, i) => `<li class="on"><span class="ds-kick">${i + 1}. ${s.k}</span><p>${s.h}</p></li>`).join("")}</ol>` : `<p class="ds-note">${steps.length} hints, from a small nudge to the whole idea. Take one at a time and go back to your code after each.</p>`}
    ${n < steps.length ? `<button type="button" class="btn sm" id="ix-more">Show hint ${n + 1} of ${steps.length}</button>` : `<button type="button" class="btn sm" id="ix-toopt">See the full solution ${DS_ICON.next}</button>`}`;
  const mb = el.querySelector("#ix-more");
  if (mb) mb.onclick = () => {
    ivSave(p.id, (s) => {
      s.stuck = Math.min(steps.length, (s.stuck || 0) + 1);
    });
    ivHints(p, el);
    const on = el.querySelectorAll(".on");
    if (on.length) on[on.length - 1].scrollIntoView({ block: "nearest" });
    const b = el.querySelector("#ix-more, #ix-toopt");
    if (b) b.focus({ preventScroll: true });
  };
  const ob = el.querySelector("#ix-toopt");
  if (ob) ob.onclick = () => {
    iv.opt = "idea";
    ivSetMode("optimal");
  };
  el.querySelectorAll("[data-les]").forEach((b) => b.onclick = () => ivLesson(p, b.dataset.les));
}
function ivLesson(p, id) {
  const sim = id === p.lesson ? p.sim : null;
  dsOpen(id, "problem");
  if (sim) {
    ds.sim = sim;
    renderDsa();
  }
}
function ivMProblem(p, el) {
  const ex = p.tests.slice(0, 2).map(ivSplit), st = ivP(p.id), learn = (p.learn || []).filter((id) => DS_LES[id]), inTest = ivInTest(p);
  el.innerHTML = `<article class="ix-doc">
    <header class="ix-doch"><p class="ds-lv">${ivLevel(p.level)}<span class="ix-con">${esc3(IV_TOPIC[p.topic].title)}</span>${ivSolved(p.id) ? `<span class="ix-ok">${DS_ICON.check}Solved</span>` : ""}</p><h1>${esc3(p.title)}</h1></header>
    <p class="ds-lead ix-story">${esc3(p.story)}</p>${p.kind === "design" ? `<p class="ix-methods">${p.methods.map((x) => `<code>${esc3(x)}</code>`).join(" ")}</p>` : ""}
    <div class="ix-exg">${ex.map(([a, w], i) => `<section class="ds-card ix-ex"><span class="ds-kick">Example ${i + 1}</span>${ivInputs(p, a)}<div class="ix-io-r out"><span>${p.kind === "design" ? "returns" : "answer"}</span><code>${esc3(ivJson(w))}</code></div>${i === 0 ? `<p class="ix-why">${esc3(p.why)}</p>` : ""}</section>`).join("")}</div>
    <div class="ix-meta">
      <section><h2 class="ds-kick">Rules</h2><ul class="ds-goals">${p.rules.map((r) => `<li>${esc3(r)}</li>`).join("")}</ul>${p.cmp && p.cmp !== "exact" ? `<p class="ds-note">${{ sorted: "Any order of the answer is accepted.", nested: "Any order is accepted, inside the groups too.", outer: "The groups may come in any order.", float: "Numbers are accepted within 0.00001.", pick: "Where a call may return any one of several values, each of them is accepted." }[p.cmp]}</p>` : ""}</section>
      <section><h2 class="ds-kick">Ideas it uses</h2><p class="ix-tags"><span class="ix-tag ix-tagm">${esc3(IV_TOPIC[p.topic].title)}</span>${(p.tags || []).map((t) => `<span class="ix-tag">${esc3(ivTagT(t))}</span>`).join("")}</p></section>
    </div>
    ${learn.length && !inTest ? `<section class="ix-learn"><h2 class="ds-kick">Watch these lessons first</h2><div class="ix-lgrid">${learn.map((id) => {
    const L = DS_LES[id], md = dsModOf(id);
    return `<button type="button" class="ds-card ix-lcard" data-les="${id}">${dsDone(id) ? `<span class="ds-st done" aria-label="Watched">${DS_ICON.check}</span>` : `<span class="ix-lplay" aria-hidden="true">${DS_ICON.play}</span>`}<span><b>${esc3(L.title)}</b><small>${md ? esc3(md.title) : "DSA lesson"}${dsDone(id) ? " · watched" : ""}</small></span></button>`;
  }).join("")}</div></section>` : ""}
    <section class="ix-start"><p>${st.solved ? `Solved${st.slang === "py" ? " in Python" : st.slang === "java" ? " in Java" : ""} after ${st.tries || 1} submission${(st.tries || 1) === 1 ? "" : "s"}${st.stuck ? `, with ${st.stuck} hint${st.stuck === 1 ? "" : "s"}` : " without hints"}${st.saw ? " (you had seen the solution)" : ""}.` : st.tries ? `${st.tries} submission${st.tries === 1 ? "" : "s"} so far, best ${st.best || 0} of ${p.tests.length} tests.` : "Try it yourself first. Then watch your own code run, and only after that look at our solution."}</p>
      <button type="button" class="btn-ink" id="ix-go">${st.tries || st.code ? "Back to my code" : "Start solving"} ${DS_ICON.next}</button></section>
    ${p.leetcode && !inTest ? `<p class="ix-also">Also on LeetCode as <a href="https://leetcode.com/problems/${encodeURIComponent(p.leetcode)}/" target="_blank" rel="noopener noreferrer">${esc3(p.title)}<span class="sr-only"> (opens in a new tab)</span></a>. Learners Room is independent and not affiliated with LeetCode; the wording, examples, tests and solutions here are our own.</p>` : ""}
  </article>`;
  el.querySelector("#ix-go").onclick = () => ivSetMode("solve");
  el.querySelectorAll("[data-les]").forEach((b) => b.onclick = () => ivLesson(p, b.dataset.les));
}
var ivSavedT = 0;
function ivMSolve(p, el) {
  const fields = p.kind === "design" ? [["calls", "Calls"], ["args", "Arguments"]] : p.params.map((n) => [n, n]);
  const [a0] = ivSplit(p.tests[0]), v0 = p.kind === "design" ? [a0[0], a0[1]] : a0, own = iv.own && iv.own.id === p.id ? iv.own : null;
  el.innerHTML = `<section class="ix-ed" aria-label="Code editor">
      <div class="ds-ltabs ix-ltabs" role="tablist" aria-label="Language">${[["py", "Python 3"], ["java", "Java"]].map(([l, t]) => `<button type="button" role="tab" data-lg="${l}" aria-selected="${iv.lang === l}">${t}</button>`).join("")}<span class="spacer"></span><span class="ed-saved" id="ix-saved" aria-live="polite"></span><button type="button" class="link-btn inline ix-reset" id="ix-reset" title="Put the starting code back">Reset</button></div>
      <div class="ed-body ix-body"><div class="ed-gutter" id="ix-gutter" aria-hidden="true">1</div><textarea id="ix-code" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="Your ${iv.lang === "java" ? "Java" : "Python"} code"></textarea></div>
      <form class="iw-form ix-own" id="ix-own" ${iv.ownOpen ? "" : "hidden"}><p class="ds-note">Run your code on your own input. Each value is JSON, like <code>[2, 7, 11]</code>, <code>"text"</code> or <code>[[1, 0], [0, 1]]</code>. The expected answer comes from our solution.</p>${fields.map(([k, t], i) => `<label class="al-f"><span>${esc3(t)}</span><input name="${esc3(k)}" value="${esc3(JSON.stringify(own ? p.kind === "design" ? own.args[i] : own.args[i] : v0[i]))}" autocomplete="off" spellcheck="false"></label>`).join("")}
        <div class="al-fbtn"><button type="submit" class="btn sm">Run on this input</button></div><p class="al-err" role="alert" hidden></p></form>
      <div class="ed-foot ix-foot" id="ix-foot"></div>
    </section>
    <section class="ix-res" id="ix-res" aria-live="polite"></section>`;
  el.querySelectorAll("[data-lg]").forEach((b) => b.onclick = () => {
    iv.lang = b.dataset.lg;
    store2.set("lr.i150.lang", iv.lang);
    ivMSolve(p, el);
  });
  ivEditor(p);
  ivShowRes(p);
  const f = el.querySelector("#ix-own");
  f.onsubmit = (e) => {
    e.preventDefault();
    const args = ivReadForm(p, f);
    if (args) ivRunOwn(p, args);
  };
}
function ivReadForm(p, f) {
  const err = f.querySelector(".al-err"), got = [];
  err.hidden = true;
  for (const inp of f.querySelectorAll("input")) {
    try {
      got.push(JSON.parse(inp.value));
    } catch (x) {
      err.textContent = `${inp.name} is not valid JSON. Check the brackets, commas and quotes.`;
      err.hidden = false;
      inp.focus();
      return null;
    }
  }
  if (p.kind === "design" && !(Array.isArray(got[0]) && Array.isArray(got[1]) && got[0].length === got[1].length && got[1].every(Array.isArray) && got[0][0] === p.cls)) {
    err.textContent = `Calls is a list of method names starting with "${p.cls}", and Arguments one list of arguments per call, the same length.`;
    err.hidden = false;
    return null;
  }
  return got;
}
function ivEditor(p) {
  const ta = $("#ix-code"), gut = $("#ix-gutter"), lg = iv.lang;
  ta.value = ivCode(p, lg);
  const gutter = () => {
    gut.textContent = Array.from({ length: ta.value.split("\n").length }, (_, i) => i + 1).join("\n");
  };
  gutter();
  ta.oninput = () => {
    gutter();
    store2.set(ivDraftKey(p.id, lg), ta.value);
    if (!ivP(p.id).code) ivSave(p.id, (s) => {
      s.code = 1;
    });
    const el = $("#ix-saved");
    clearTimeout(ivSavedT);
    el.textContent = "Saving…";
    ivSavedT = setTimeout(() => {
      el.textContent = "Saved";
      ivSavedT = setTimeout(() => {
        el.textContent = "";
      }, 1500);
    }, 300);
  };
  ta.onscroll = () => {
    gut.scrollTop = ta.scrollTop;
  };
  ta.onkeydown = (e) => {
    if (e.key === "Tab" && !e.shiftKey) {
      e.preventDefault();
      ta.setRangeText("    ", ta.selectionStart, ta.selectionEnd, "end");
      ta.oninput();
    } else if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      ivRun(p, e.shiftKey);
    } else if (e.key === "Enter") {
      const s = ta.selectionStart, line = ta.value.slice(ta.value.lastIndexOf("\n", s - 1) + 1, s), ind = (line.match(/^\s*/) || [""])[0] + (/[:{]\s*$/.test(line) ? "    " : "");
      e.preventDefault();
      ta.setRangeText("\n" + ind, s, ta.selectionEnd, "end");
      ta.oninput();
    }
  };
  $("#ix-reset").onclick = () => {
    ta.value = lg === "java" ? p.start_java : p.start_py;
    store2.set(ivDraftKey(p.id, lg), ta.value);
    gutter();
    ta.focus();
  };
  ivFoot(p);
}
function ivFoot(p) {
  const foot = $("#ix-foot");
  if (!foot) return;
  const busy = iv.busy;
  if (iv.lang === "java" && !ivJavaOn()) {
    foot.innerHTML = `<p class="ix-java">${esc3(ivJavaWhy())}</p>${ivJavaReady() ? '<button type="button" class="btn-ink sm" id="ix-login">Log in to run Java</button>' : ""}<button type="button" class="btn sm" id="ix-copy">Copy code</button>`;
    const c = foot.querySelector("#ix-copy"), ta = $("#ix-code"), li = foot.querySelector("#ix-login");
    c.onclick = () => {
      const done = () => {
        c.textContent = "Copied";
        setTimeout(() => {
          c.textContent = "Copy code";
        }, 1500);
      };
      if (navigator.clipboard) navigator.clipboard.writeText(ta.value).then(done, () => ta.select());
      else ta.select();
    };
    if (li) li.onclick = () => openAuth("login");
    if (Auth.ready && !ivJavaSeen) {
      ivJavaSeen = true;
      Auth.ready.then(() => {
        if (iv.lang === "java" && $("#ix-foot")) ivFoot(p);
      });
    }
    return;
  }
  foot.innerHTML = `${busy ? `<button type="button" class="btn" id="ix-stop" title="Stop the code that is running">${DS_ICON.close}Stop</button>` : `<button type="button" class="btn" id="ix-run" title="Run the examples (Ctrl+Enter)">Run examples</button><button type="button" class="btn-ink" id="ix-sub" title="Run every test (Ctrl+Shift+Enter)">Submit</button>`}
    <button type="button" class="ds-tb" id="ix-owntog" aria-expanded="${!!iv.ownOpen}" aria-controls="ix-own" ${busy ? "disabled" : ""}>${DS_ICON.edit}<span>Your input</span></button><span class="spacer"></span><span class="ed-note">${p.tests.length} tests · checks answers, not speed</span>`;
  const on = (s, f) => {
    const b = foot.querySelector(s);
    if (b) b.onclick = f;
  };
  on("#ix-run", () => ivRun(p, false));
  on("#ix-sub", () => ivRun(p, true));
  on("#ix-stop", () => ivStop());
  on("#ix-owntog", () => {
    iv.ownOpen = !iv.ownOpen;
    const f = $("#ix-own");
    f.hidden = !iv.ownOpen;
    foot.querySelector("#ix-owntog").setAttribute("aria-expanded", iv.ownOpen);
    if (iv.ownOpen) f.querySelector("input").focus();
  });
}
var ivJavaSeen = false;
var ivJavaReady = () => typeof Auth !== "undefined" && Auth.java;
var ivJavaOn = () => ivJavaReady() && !!Auth.user;
var ivJavaWhy = () => !ivJavaReady() ? "Java answers run on our Java runner, which is not switched on for this site yet. Your Java code is saved as you type. Switch to Python 3 to run your answer now; our Java solution is in Understand the solution." : "Java answers are compiled and run on our Java runner, which needs you to be logged in. Your Java code is saved as you type; Python 3 runs in your browser without logging in.";
async function ivJudgeLang(p, lg, code, tests, onOne) {
  if (lg === "py") return ivJudge(p, code, tests, onOne);
  if (!ivJavaOn()) return { fail: ivJavaWhy(), results: [] };
  return ivJavaJudge(p, code, tests, onOne);
}
function ivJavaCall(op, body) {
  return new Promise((ok) => {
    let done = false;
    const end = (v) => {
      if (done) return;
      done = true;
      if (ivJ.cancel === cancel) ivJ.cancel = null;
      ok(v);
    };
    const cancel = () => end({ cancelled: true });
    ivJ.cancel = cancel;
    Auth.javaRun(op, body).then(end, (e) => end({ fail: e.limit === "day" ? `You have used today’s ${e.cap} Java runs. They start again at ${new Date(Date.now() + e.wait * 1e3).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}. Python 3 answers run in your browser with no limit.` : e.limit === "minute" ? `That is ${e.cap} Java runs in one minute. Try again in ${e.wait} seconds.` : e.status === 429 || e.status === 503 ? "The Java runner is busy right now. Try again in a moment." : e.friendly || e.message || "The Java runner could not be reached." }));
  });
}
async function ivJavaJudge(p, code, tests, onOne) {
  const T = tests.map((t) => typeof t === "string" ? (([args, expect]) => ({ args, expect }))(ivSplit(t)) : t);
  const out = await ivJavaCall("judge", { code, spec: p.spec, tests: T });
  if (out.cancelled || out.fail) return Object.assign({ results: [] }, out);
  (out.results || []).forEach((r) => {
    if (onOne) onOne(r);
  });
  return out;
}
async function ivJavaTrace(p, code, args, expect) {
  const R = await ivJavaCall("trace", { code, spec: p.spec, args, expect: expect === void 0 ? null : expect });
  return R;
}
async function ivRun(p, all) {
  if (iv.busy) return;
  const lg = iv.lang, code = $("#ix-code").value, tests = all ? p.tests : p.tests.slice(0, IV_EXAMPLES);
  iv.busy = true;
  iv.res[p.id] = { all, lg, tests: tests.length, results: [], loading: lg === "py" && !ivJ.w, running: true };
  ivShowRes(p);
  ivFoot(p);
  let out;
  try {
    out = await ivJudgeLang(p, lg, code, tests, (r) => {
      const R2 = iv.res[p.id];
      if (R2) {
        R2.loading = false;
        R2.results.push(r);
        ivShowRes(p);
      }
    });
  } catch (e) {
    out = { fail: e.message, results: [] };
  }
  iv.busy = false;
  ivFoot(p);
  const R = iv.res[p.id] = { all, lg, code, tests: tests.length, results: out.results || [], load: out.load, line: out.line, limit: out.limit, fail: out.fail, cancelled: out.cancelled };
  const passed = R.results.filter((x) => x.ok).length, ok = !R.load && !R.fail && !R.cancelled && R.limit == null && passed === tests.length;
  if (all && !R.fail && !R.cancelled) {
    ivSave(p.id, (s) => {
      s.tries = (s.tries || 0) + 1;
      s.best = Math.max(s.best || 0, passed);
      if (ok && !s.solved) {
        s.solved = Date.now();
        s.slang = lg;
      }
    });
    ivTestRecord(p, passed, ok);
  }
  R.solved = all && ok;
  ivShowRes(p);
  if (R.solved && lg === "py" && !ivInTest(p)) ivWaste(p, code);
  else if (R.solved && lg === "java" && !ivInTest(p)) {
    const el = $("#ix-waste");
    if (el) el.innerHTML = '<p class="ds-note">Counting the work on every test is done for Python answers, in your browser. Java answers are checked for the right answer only.</p>';
  }
}
async function ivRunOwn(p, args) {
  if (iv.busy) return;
  if (JSON.stringify(args).length > 2e5) {
    iv.res[p.id] = { fail: "That input is too big to run here. Keep it under about 200,000 characters.", results: [], tests: 1 };
    ivShowRes(p);
    return;
  }
  iv.own = { id: p.id, args };
  const lg = iv.lang, code = $("#ix-code").value;
  iv.busy = true;
  iv.res[p.id] = { own: true, lg, tests: 1, results: [], loading: !ivJ.w, running: true };
  ivShowRes(p);
  ivFoot(p);
  let want = null, out;
  try {
    const ref = await ivJudge(p, p.py, [{ args }]);
    const r0 = ref.results && ref.results[0];
    if (ref.cancelled) {
      out = { cancelled: true, results: [] };
    } else if (!r0 || r0.err) {
      out = { fail: "This input breaks the problem's rules" + (r0 && r0.err ? ` (our solution stops with ${r0.err.replace(/ \(line \d+\)$/, "")})` : "") + ". Check the rules in the problem panel.", results: [] };
    } else {
      want = JSON.parse(r0.got);
      out = await ivJudgeLang(p, lg, code, [{ args, expect: want }]);
    }
  } catch (e) {
    out = { fail: e.message, results: [] };
  }
  iv.busy = false;
  ivFoot(p);
  iv.res[p.id] = { own: true, args, lg, code, tests: 1, results: out.results || [], load: out.load, line: out.line, limit: out.limit, fail: out.fail, cancelled: out.cancelled };
  ivShowRes(p);
}
function ivShowRes(p) {
  const el = $("#ix-res");
  if (!el) return;
  const R = iv.res[p.id];
  if (!R) {
    el.innerHTML = `<p class="ix-idle">${iv.lang === "py" || ivJavaOn() ? `Results appear here. <b>Run examples</b> checks the first ${Math.min(IV_EXAMPLES, p.tests.length)} tests; <b>Submit</b> checks all ${p.tests.length}.` : "Java answers run on our Java runner, which is not switched on for this site yet. Your Java code is saved as you type; switch to Python 3 to run your answer now."}${iv.lang === "java" && ivJavaOn() ? " Java runs on our server, so each run takes a second or two." : ""}</p>`;
    return;
  }
  const passed = R.results.filter((x) => x.ok).length, what = R.own ? "your input" : R.all ? "tests" : "examples";
  let head;
  if (R.running) head = R.loading ? `<span class="ix-spin" aria-hidden="true"></span>Starting Python in your browser. The first run downloads about 12 MB, then it stays ready.` : `<span class="ix-spin" aria-hidden="true"></span>${R.own ? "Running on your input…" : `Running test ${R.results.length + 1} of ${R.tests}…`}`;
  else if (R.cancelled) head = `<span class="bad">Stopped.</span> You stopped the run${R.results.length ? ` after ${R.results.length} test${R.results.length === 1 ? "" : "s"}` : ""}.`;
  else if (R.fail) head = `<span class="bad">Could not run.</span> ${esc3(R.fail)}`;
  else if (R.load) head = `<span class="bad">Your code did not load.</span> ${esc3(R.load)}`;
  else if (R.limit != null) head = `<span class="bad">Stopped.</span> ${R.own ? "Your input" : `Test ${R.limit + 1}`} ran for more than ${IV_LIMIT / 1e3} seconds, so it was stopped. Is there a loop that never ends?`;
  else if (R.own) head = passed ? `<span class="good">Your code gives the expected answer.</span>` : `<span class="bad">Your code gives a different answer from ours.</span>`;
  else head = R.solved ? `<span class="good">Accepted.</span> All ${R.tests} tests pass.` : passed === R.tests ? `<span class="good">All ${R.tests} examples pass.</span> Submit to run every test.` : `<span class="bad">${passed} of ${R.tests} ${what} pass.</span>`;
  const first = R.results.find((x) => !x.ok);
  const rows = R.results.map((r) => {
    const a = R.own ? R.args : ivSplit(p.tests[r.i])[0], isFirst = r === first;
    return `<details class="ix-t ${r.ok ? "ok" : "no"}" ${isFirst ? "open" : ""}><summary><span class="ix-mark" aria-hidden="true">${r.ok ? "✓" : "✗"}</span>${R.own ? "Your input" : "Test " + (r.i + 1)}<span class="sr-only">${r.ok ? " passed" : " failed"}</span><span class="spacer"></span><span class="tnum">${r.ms} ms</span></summary>
      <div class="ix-io">${ivInputs(p, a)}<div class="ix-io-r"><span>expected</span><code>${esc3(r.expect)}</code></div>${r.err ? `<div class="ix-io-r bad"><span>error</span><code>${esc3(r.err)}</code></div>` : `<div class="ix-io-r ${r.ok ? "" : "bad"}"><span>yours</span><code>${esc3(r.got)}</code></div>`}${!r.ok && !r.err ? ivFirstDiff(r) : ""}${r.out ? `<div class="ix-io-r"><span>printed</span><pre>${esc3(r.out)}</pre></div>` : ""}</div>
      ${R.lg === "py" || ivJavaOn() ? `<button type="button" class="link-btn inline ix-wt" data-wt="${R.own ? "own" : r.i}">${DS_ICON.play}Visualize my code on this ${R.own ? "input" : "test"}</button>` : ""}</details>`;
  }).join("");
  const fail = !R.running && !R.solved && !R.cancelled && !(R.own && passed) && (first || R.load || R.limit != null);
  el.innerHTML = `<div class="ix-rh${R.solved ? " win" : ""}"><p>${head}</p></div>${rows}${R.load && R.line ? `<p class="ds-note">The error is on line ${R.line} of your code.</p>` : ""}
    ${fail && !ivInTest(p) ? ivDebugBox(p, R, first) : ""}<div id="ix-waste"></div>`;
  el.querySelectorAll("[data-wt]").forEach((x) => x.onclick = () => x.dataset.wt === "own" ? ivWatchOn(p, 0, { args: R.args, expect: JSON.parse(R.results[0].expect) }) : ivWatchOn(p, +x.dataset.wt));
  if (fail && !ivInTest(p)) ivWireDebug(p, R, first);
  if (R.load && R.line) {
    const ta = $("#ix-code");
    if (ta) {
      const lines = ta.value.split("\n"), at = lines.slice(0, R.line - 1).join("\n").length + (R.line > 1 ? 1 : 0);
      ta.setSelectionRange(at, at + (lines[R.line - 1] || "").length);
    }
  }
}
function ivFirstDiff(r) {
  let want, got;
  try {
    want = JSON.parse(r.expect);
    got = JSON.parse(r.got);
  } catch (e) {
    return "";
  }
  if (Array.isArray(want) && Array.isArray(got)) {
    const n = Math.min(want.length, got.length);
    for (let i = 0; i < n; i++) if (JSON.stringify(want[i]) !== JSON.stringify(got[i]) && !(want[i] && want[i].any)) return `<p class="ix-diff">First difference at index ${i}: yours has <code>${esc3(ivJson(got[i]))}</code>, expected <code>${esc3(ivJson(want[i]))}</code>.</p>`;
    if (want.length !== got.length) return `<p class="ix-diff">Yours has ${got.length} item${got.length === 1 ? "" : "s"}; the expected answer has ${want.length}.</p>`;
  }
  if (typeof want === "string" && typeof got === "string") {
    let i = 0;
    while (i < want.length && want[i] === got[i]) i++;
    return `<p class="ix-diff">The texts first differ at position ${i}.</p>`;
  }
  return "";
}
function ivFacts(p, args) {
  const out = [], seen = /* @__PURE__ */ new Set();
  const look = (v, name) => {
    if (Array.isArray(v)) {
      if (!v.length) out.push(`<code>${esc3(name)}</code> is empty.`);
      else if (v.length === 1) out.push(`<code>${esc3(name)}</code> has just one item.`);
      const flat = v.filter((x) => typeof x === "number" || typeof x === "string");
      if (flat.length === v.length && v.length > 1) {
        if (new Set(flat.map((x) => JSON.stringify(x))).size < flat.length) out.push(`<code>${esc3(name)}</code> has repeated values.`);
        if (flat.every((x) => x === flat[0])) out.push(`Every value in <code>${esc3(name)}</code> is the same.`);
        if (flat.some((x) => typeof x === "number" && x < 0)) out.push(`<code>${esc3(name)}</code> has negative numbers.`);
        if (flat.some((x) => x === 0)) out.push(`<code>${esc3(name)}</code> has a 0 in it.`);
        if (flat.every((x, i) => !i || flat[i - 1] <= x)) out.push(`<code>${esc3(name)}</code> is already sorted.`);
        else if (flat.every((x, i) => !i || flat[i - 1] >= x)) out.push(`<code>${esc3(name)}</code> is sorted from largest to smallest.`);
      }
    } else if (typeof v === "string") {
      if (!v.length) out.push(`<code>${esc3(name)}</code> is an empty text.`);
      else if (v.length === 1) out.push(`<code>${esc3(name)}</code> is a single letter.`);
    } else if (typeof v === "number") {
      if (v === 0) out.push(`<code>${esc3(name)}</code> is 0.`);
      else if (v < 0) out.push(`<code>${esc3(name)}</code> is negative.`);
    } else if (v === null) out.push(`<code>${esc3(name)}</code> is empty (None).`);
  };
  if (p.kind !== "design") args.forEach((v, i) => {
    const n = p.params[i] || "arg" + i;
    if (!seen.has(n)) {
      seen.add(n);
      look(v, n);
    }
  });
  return out;
}
function ivDebugSteps(p, R, r) {
  const steps = [];
  if (R.limit != null) steps.push({ k: "Look for a loop that never ends", h: "Find each <code>while</code> loop and ask: what changes on every pass, and does it always move toward the end condition? Visualize My Code shows the first steps, so you can see which variables stop changing." });
  if (R.load) steps.push({ k: "Read the error", h: `${esc3(R.load)}. The line number points at where Python gave up; the mistake is often on that line or the one above it.` });
  if (r && r.err) steps.push({ k: "Read the error", h: `Your code stopped with <code>${esc3(r.err)}</code>. ${/IndexError/.test(r.err) ? "An index went past the end (or before the start) of a list. Check the first and last values your index takes." : /KeyError/.test(r.err) ? "A key was read from a dict before it was put in. Check what happens the first time you see a value." : /TypeError|AttributeError/.test(r.err) ? "A value was not the type you expected, often None. Check what your variables hold when the input is small or empty." : /Recursion/.test(r.err) ? "The recursion never reaches its base case for this input." : "Visualize My Code stops on the line that failed and shows the variables at that moment."}` });
  if (r) {
    const args = R.own ? R.args : ivSplit(p.tests[r.i])[0], f = ivFacts(p, args);
    steps.push({ k: "What is special about this input?", h: f.length ? `${f.join(" ")} Does your code handle that case? Try it by hand with the smallest input like this one.` : "Work through this input by hand, writing down each variable after every line, and compare with what your code prints." });
  }
  p.mistakes.forEach((m, i) => steps.push({ k: `A common mistake${p.mistakes.length > 1 ? ` (${i + 1} of ${p.mistakes.length})` : ""}`, h: esc3(m) + ". Does your code do this?" }));
  return steps;
}
function ivDebugBox(p, R, r) {
  const steps = ivDebugSteps(p, R, r), n = Math.min(iv.dbg && iv.dbg.id === p.id ? iv.dbg.n : 0, steps.length), ask = ivAskName();
  return `<section class="ds-card ix-dbg" aria-label="Debugging help"><span class="ds-kick">Find the bug</span>
    ${n ? `<ol class="ix-ladder">${steps.slice(0, n).map((s, i) => `<li class="on"><span class="ds-kick">${i + 1}. ${s.k}</span><p>${s.h}</p></li>`).join("")}</ol>` : "<p>Read the failing test above first. Then take one debugging hint at a time.</p>"}
    <div class="ds-links">${n < steps.length ? `<button type="button" class="btn sm" id="ix-dbg-more">${n ? "Another debugging hint" : "Give me a debugging hint"}</button>` : ""}
      ${(R.lg === "py" || ivJavaOn()) && (r || R.limit != null) ? `<button type="button" class="btn sm" id="ix-dbg-watch">${DS_ICON.play}Visualize my code on this ${R.own ? "input" : "test"}</button>` : ""}
      ${ask ? `<button type="button" class="btn sm" id="ix-dbg-ask">${esc3(ask)}</button>` : ""}</div></section>`;
}
function ivWireDebug(p, R, r) {
  const el = $("#ix-res");
  if (!el) return;
  const mb = el.querySelector("#ix-dbg-more");
  if (mb) mb.onclick = () => {
    iv.dbg = { id: p.id, n: (iv.dbg && iv.dbg.id === p.id ? iv.dbg.n : 0) + 1 };
    ivShowRes(p);
    const on = $("#ix-res .ix-dbg .on:last-child");
    if (on) on.scrollIntoView({ block: "nearest" });
    const b = $("#ix-dbg-more") || $("#ix-dbg-watch");
    if (b) b.focus({ preventScroll: true });
  };
  const wb = el.querySelector("#ix-dbg-watch");
  if (wb) wb.onclick = () => R.own ? ivWatchOn(p, 0, { args: R.args, expect: r ? JSON.parse(r.expect) : null }) : ivWatchOn(p, r ? r.i : R.limit || 0);
  const ab = el.querySelector("#ix-dbg-ask");
  if (ab) ab.onclick = () => ivAskAbout(p, R, r);
}
function ivAskName() {
  return "Ask Tony";
}
function ivAskAbout(p, R, r, step) {
  const ctx = { code: R.code || ivMine(p, R.lg || "py"), lang: R.lg || "py", input: r ? R.own ? JSON.stringify(R.args) : r.args || JSON.stringify(ivSplit(p.tests[r.i])[0]) : "", expected: r ? r.expect || "" : "", actual: r ? r.got || "" : "", error: r && r.err || R.load || (R.limit != null ? `ran for more than ${IV_LIMIT / 1e3} seconds and was stopped` : ""), step: step || "" };
  tnAskAbout("i150", p.id, ctx);
}
async function ivWaste(p, code) {
  const el = $("#ix-waste");
  if (!el) return;
  el.innerHTML = `<p class="ds-note"><span class="ix-spin" aria-hidden="true"></span>Counting the work your code does on every test…</p>`;
  let A, B;
  try {
    A = await LR_I150.help.measure(p, code);
    B = A.limit || A.load || A.cancelled ? null : await LR_I150.help.measure(p, p.py);
  } catch (e) {
    el.innerHTML = "";
    return;
  }
  if (!el.isConnected) return;
  if (!A || !B || A.limit || A.load || B.limit || B.load || A.cancelled || B.cancelled) {
    el.innerHTML = "";
    return;
  }
  const rows = A.rows.map((r, i) => ({ i, n: r.n, a: r.lines, b: B.rows[i].lines })).filter((r) => r.n > 0);
  if (!rows.length) {
    el.innerHTML = "";
    return;
  }
  const big = rows.reduce((x, y) => y.n > x.n || y.n === x.n && y.a > x.a ? y : x);
  const slope = (k) => {
    const pts = rows.filter((r) => r.n >= 2 && r[k] > 0);
    if (new Set(pts.map((r) => r.n)).size < 3) return null;
    const X = pts.map((r) => Math.log(r.n)), Y = pts.map((r) => Math.log(r[k])), mx = X.reduce((a, b2) => a + b2) / X.length, my = Y.reduce((a, b2) => a + b2) / Y.length;
    const d = X.reduce((a, x) => a + (x - mx) ** 2, 0);
    return d ? X.reduce((a, x, i) => a + (x - mx) * (Y[i] - my), 0) / d : null;
  };
  const sa = slope("a"), sb = slope("b"), ratio = big.a / Math.max(1, big.b), grows = sa != null && sb != null && sa - sb >= 0.4;
  if (ratio < 2.5 && !(grows && ratio > 1.3)) {
    el.innerHTML = `<p class="ds-note ix-eff">Counted on every test: your code ran ${big.a.toLocaleString("en-US")} lines on the largest test and our solution ${big.b.toLocaleString("en-US")}${sa != null && sb != null ? `, and both grow at about the same rate as n grows` : ""}.</p>`;
    return;
  }
  el.innerHTML = `<section class="ds-card ix-eff"><span class="ds-kick">It passes, but it does extra work</span>
    <p>On test ${big.i + 1} (n = ${big.n.toLocaleString("en-US")}), your code ran <b class="tnum">${big.a.toLocaleString("en-US")}</b> lines and our solution <b class="tnum">${big.b.toLocaleString("en-US")}</b>: about ${ratio >= 10 ? Math.round(ratio) : ratio.toFixed(1)} times as many.${grows ? ` The gap widens as n grows: across the tests your count grew about like n<sup>${sa.toFixed(1)}</sup> and ours like n<sup>${sb.toFixed(1)}</sup>, so on the largest inputs the rules allow, yours would be far slower.` : ""} Both were counted in your browser while the code ran.</p>
    <p class="ds-note" id="ix-busy"></p>
    <div class="ds-links"><button type="button" class="btn sm" id="ix-cmp">Compare my code with the optimal solution</button></div></section>`;
  el.querySelector("#ix-cmp").onclick = () => ivCompare(p);
  const [args, want] = ivSplit(p.tests[big.i]);
  const R = await LR_I150.watch.trace(p, code, args, want);
  const b = $("#ix-busy");
  if (!b || !R || !R.perLine) return;
  const top = Object.entries(R.perLine).sort((x, y) => y[1] - x[1])[0], line = (code.split("\n")[top[0] - 1] || "").trim();
  b.innerHTML = `The busiest line was line ${top[0]}, <code>${esc3(line)}</code>, which ran ${top[1].toLocaleString("en-US")} times on that test. Where is it being repeated, and could you remember something instead?`;
}
function ivWatchOn(p, test, custom) {
  iw.pid = p.id;
  iw.test = test || 0;
  iw.custom = custom || null;
  iw.form = false;
  iw.run = null;
  if (iv.mode === "mine") ivMMine(p, $("#ds-main"));
  else ivSetMode("mine");
}
function ivCompare(p) {
  iv.compare = true;
  if (iv.mode === "mine") ivMMine(p, $("#ds-main"));
  else ivSetMode("mine");
}
function ivMMine(p, el) {
  if (iv.compare) {
    iv.compare = false;
    el.innerHTML = `<div class="ix-cmph"><button type="button" class="link-btn inline" id="ix-cmpback">${DS_ICON.back}Back to my code only</button><p>Your code and our solution on the same input, each traced line by line. You asked for this comparison; it is never shown on its own.</p></div><section class="ih-host" id="ih-host"></section>`;
    el.querySelector("#ix-cmpback").onclick = () => ivMMine(p, el);
    ihCompare(p, el.querySelector("#ih-host"), ivMine(p, "py"));
    return;
  }
  if (iv.lang === "java" && !ivJavaOn()) {
    el.innerHTML = `<section class="ds-card ix-gate"><span class="ds-kick">Visualize My Code · Java</span><p>${ivJavaReady() ? "Java code is traced on our Java runner, which needs you to be logged in." : "Java code is traced on our Java runner, which is not switched on for this site yet, so there is no Java trace to show. Nothing is made up in its place."}</p><p class="ds-note">Python 3 code is traced right here in your browser.</p><div class="ds-links">${ivJavaReady() ? '<button type="button" class="btn-ink sm" id="ix-login">Log in to run Java</button>' : ""}<button type="button" class="btn sm" id="ix-topy">Switch to Python 3</button></div></section>`;
    el.querySelector("#ix-topy").onclick = () => {
      iv.lang = "py";
      store2.set("lr.i150.lang", "py");
      ivMMine(p, el);
    };
    const li = el.querySelector("#ix-login");
    if (li) li.onclick = () => openAuth("login");
    return;
  }
  if (ivUntouched(p, iv.lang)) {
    el.innerHTML = `<section class="ds-card ix-gate"><span class="ds-kick">Visualize My Code</span><p>Write your answer in Solve first. Then come back here to watch your own code run, line by line, with every variable, pointer and call it makes.</p><div class="ds-links"><button type="button" class="btn-ink sm" id="ix-tosolve">Go to Solve ${DS_ICON.next}</button></div></section>`;
    el.querySelector("#ix-tosolve").onclick = () => ivSetMode("solve");
    return;
  }
  el.innerHTML = `<section class="iw-host" id="iw-host" aria-label="Your code, running"></section>`;
  iwPanel(p, el.querySelector("#iw-host"), "mine");
}
function ivMOptimal(p, el) {
  if (!ivCanSee(p)) {
    el.innerHTML = `<section class="ds-card ix-gate"><span class="ds-kick">Understand Optimal</span><p>This shows our solution: the idea behind it, a live run, the code and what it costs. It opens by itself once you solve the problem or use every hint.</p><p class="ds-note">Not ready? The hints in the problem panel give one step at a time. Looking now is fine too; your progress will note it.</p>
      <div class="ds-links"><button type="button" class="btn sm" id="ix-hint">Get a hint instead</button><button type="button" class="btn-ink sm" id="ix-saw">Show me the solution</button></div></section>`;
    el.querySelector("#ix-saw").onclick = () => {
      ivSave(p.id, (s) => {
        s.saw = 1;
      });
      ivMOptimal(p, el);
    };
    el.querySelector("#ix-hint").onclick = () => {
      ivSetMode("solve");
      ivToggleLeft(true);
      const h = $("#ix-ladder");
      if (h) h.scrollIntoView({ block: "nearest" });
      const b = $("#ix-more");
      if (b) b.focus();
    };
    return;
  }
  const k = IV_OPT.findIndex((x) => x[0] === iv.opt), nx = IV_OPT[k + 1];
  el.innerHTML = `<nav class="ix-steps" aria-label="Understand the optimal solution">${IV_OPT.map(([c, t], i) => `<button type="button" data-o="${c}" aria-current="${c === iv.opt ? "step" : "false"}" class="${i < k ? "done" : ""}"><span class="tnum">${i + 1}</span>${t}</button>`).join("")}</nav>
    <div class="ix-opt" id="ix-opt"></div>
    ${nx ? `<div class="ix-optnext"><button type="button" class="btn-ink" id="ix-onext">Next: ${nx[1]} ${DS_ICON.next}</button></div>` : ""}`;
  el.querySelectorAll("[data-o]").forEach((b) => b.onclick = () => {
    iv.opt = b.dataset.o;
    ivMOptimal(p, el);
    const t = el.querySelector(`[data-o="${iv.opt}"]`);
    if (t) t.focus({ preventScroll: true });
  });
  const nb = el.querySelector("#ix-onext");
  if (nb) nb.onclick = () => {
    iv.opt = nx[0];
    ivMOptimal(p, el);
    el.scrollIntoView({ block: "start" });
  };
  const box = el.querySelector("#ix-opt"), H = p.help || {}, li = (xs) => `<ol class="ds-derive">${xs.map((x) => `<li>${esc3(x)}</li>`).join("")}</ol>`;
  if (iv.opt === "idea") box.innerHTML = `<section class="ix-idea"><span class="ds-kick">The idea · ${esc3(p.pattern)}</span><p class="ix-big">${esc3(p.idea)}</p>
      <p class="ds-note">Why not the first thing most people try? ${esc3(p.natural)}</p></section>`;
  else if (iv.opt === "algo") box.innerHTML = `<section class="ds-card"><span class="ds-kick">The algorithm, step by step</span><ol class="ix-algo">${p.steps.map((s) => `<li>${esc3(s)}</li>`).join("")}</ol></section>
      <section class="ds-card"><span class="ds-kick">Common mistakes</span><ul class="ds-goals">${p.mistakes.map((m) => `<li>${esc3(m)}</li>`).join("")}</ul>${p.lesson && DS_LES[p.lesson] ? `<button type="button" class="link-btn inline ds-watch" data-les="${p.lesson}">${DS_ICON.play}Watch the pattern in “${esc3(DS_LES[p.lesson].title)}”</button>` : ""}</section>`;
  else if (iv.opt === "watch") {
    box.innerHTML = `<section class="iw-host" id="iw-host" aria-label="Our solution, running"></section>`;
    iwPanel(p, box.querySelector("#iw-host"), "ref");
  } else if (iv.opt === "code") {
    const lg = iv.solLang || "py";
    box.innerHTML = `<section class="ds-card ix-solc"><div class="ds-ltabs" role="tablist" aria-label="Solution language">${[["py", "Python 3"], ["java", "Java"]].map(([l, t]) => `<button type="button" role="tab" data-sl="${l}" aria-selected="${lg === l}">${t}</button>`).join("")}</div>${ivPre(lg === "py" ? p.py : p.java, lg)}</section>
      <p class="ds-note">Both versions pass every test, checked on every change to the site. The live run in Watch it run is the Python version.</p>`;
    box.querySelectorAll("[data-sl]").forEach((b) => b.onclick = () => {
      iv.solLang = b.dataset.sl;
      ivMOptimal(p, el);
    });
  } else if (iv.opt === "cost") {
    box.innerHTML = `<section class="ds-card"><span class="ds-kick">Time: <code>${esc3(p.time)}</code></span>${H.time_why ? li(H.time_why) : ""}<span class="ds-kick ih-k2">Space: <code>${esc3(p.space)}</code></span>${H.space_why ? li(H.space_why) : ""}</section>
      <section class="ds-card iw-cost" id="iw-cost" aria-label="How the work grows"></section>
      ${H.brute ? `<details class="ds-card ix-brute"><summary><span class="ds-kick">The slower first idea (brute force) · <code>${esc3(H.brute_time)}</code></span></summary><p>${esc3(p.natural)}</p><p>${esc3(H.limit)}</p>${ivPre(H.brute, "py")}</details>` : ""}`;
    iwCost(p, box.querySelector("#iw-cost"), p.py, null, "ref");
  }
  box.querySelectorAll("[data-les]").forEach((b) => b.onclick = () => ivLesson(p, b.dataset.les));
}
var ivTest = () => {
  try {
    const t = JSON.parse(store2.get("lr.i150.test") || "null");
    return t && !t.over ? t : null;
  } catch (e) {
    return null;
  }
};
function ivTestSave(t) {
  store2.set("lr.i150.test", JSON.stringify(t));
}
function ivTestHome() {
  const T = ivTest();
  if (T) return `<section class="ix-test"><h2>Interview test in progress</h2><p class="ix-clock-big tnum" id="ix-clock"></p><ol class="ix-rows">${T.ids.map((id, i) => {
    const r = T.res[id] || {};
    return `<li><button type="button" data-iv="${id}">${r.ok ? `<span class="ds-st done">${DS_ICON.check}</span>` : r.best ? '<span class="ds-st started"></span>' : '<span class="ds-st"></span>'}<span class="ix-n tnum">${i + 1}</span><span class="ix-t">${esc3(I150_BY[id].title)}</span>${ivLevel(I150_BY[id].level)}</button></li>`;
  }).join("")}</ol>
    <div class="ds-links"><button type="button" class="btn-ink" id="ix-finish2">Finish and see the report</button></div></section>`;
  const hist = (() => {
    try {
      return JSON.parse(store2.get("lr.i150.tests") || "[]");
    } catch (e) {
      return [];
    }
  })();
  return `<section class="ix-test"><button type="button" class="link-btn inline" id="ix-tback">${DS_ICON.back}All problems</button><h2>Interview test</h2>
    <p>You get problems you have not solved yet, a clock, and Python tests. Hints and solutions are locked until the end, like in an interview. When time is up, the report shows what you solved and how long each took.</p>
    <div class="ix-plans">${[[2, 45, "Two problems, 45 minutes", "One Easy or Medium, one Medium"], [3, 60, "Three problems, 60 minutes", "Easy, Medium and Medium or Hard"]].map(([n, m, t, s]) => `<button type="button" class="ds-card ix-plan" data-tn="${n}" data-tm="${m}"><b>${t}</b><span>${s}</span></button>`).join("")}</div>
    ${hist.length ? `<h3>Your past tests</h3><ol class="ix-hist">${hist.slice(-8).reverse().map((h) => `<li><span>${new Date(h.at).toLocaleDateString()}</span><span>${h.solved} of ${h.n} solved</span><span class="tnum">${Math.round(h.used / 6e4)} of ${h.mins} min</span></li>`).join("")}</ol>` : ""}</section>`;
}
function ivWireTest(box) {
  const b = box.querySelector("#ix-tback");
  if (b) b.onclick = () => {
    iv.testOpen = false;
    renderDsa();
  };
  box.querySelectorAll("[data-tn]").forEach((x) => x.onclick = () => ivStartTest(+x.dataset.tn, +x.dataset.tm));
  const f = box.querySelector("#ix-finish2");
  if (f) f.onclick = () => ivFinishTest();
  if (ivTest()) ivTick();
}
function ivPick(levels, not) {
  const pool = I150.filter((p) => levels.includes(p.level) && !not.includes(p.id) && p.kind !== "design");
  const fresh = pool.filter((p) => !ivSolved(p.id)), from = fresh.length ? fresh : pool;
  return from[Math.floor(Math.random() * from.length)].id;
}
function ivStartTest(n, mins) {
  const ids = [];
  const plan = n === 2 ? [["Easy", "Medium"], ["Medium"]] : [["Easy"], ["Medium"], ["Medium", "Hard"]];
  plan.forEach((l) => ids.push(ivPick(l, ids)));
  const t = { at: Date.now(), end: Date.now() + mins * 6e4, mins, ids, res: {} };
  ivTestSave(t);
  iv.testOpen = true;
  ivOpen(ids[0], "solve");
}
function ivTestRecord(p, passed, ok) {
  const t = ivTest();
  if (!t || !t.ids.includes(p.id)) return;
  const r = t.res[p.id] = t.res[p.id] || { best: 0, tries: 0 };
  r.tries++;
  r.best = Math.max(r.best, passed);
  r.of = p.tests.length;
  if (ok && !r.ok) {
    r.ok = 1;
    r.ms = Date.now() - t.at;
  }
  ivTestSave(t);
}
var ivClockT = 0;
function ivTick() {
  clearTimeout(ivClockT);
  const t = ivTest(), el = $("#ix-clock");
  if (!t || !el) return;
  const left = t.end - Date.now();
  if (left <= 0) {
    ivFinishTest(true);
    return;
  }
  const m = Math.floor(left / 6e4), s = Math.floor(left / 1e3) % 60;
  el.textContent = `${m}:${String(s).padStart(2, "0")} left`;
  el.classList.toggle("low", left < 5 * 6e4);
  ivClockT = setTimeout(ivTick, 1e3);
}
function ivFinishTest(timeUp) {
  const t = ivTest();
  if (!t) return;
  clearTimeout(ivClockT);
  t.over = Date.now();
  ivTestSave(t);
  const solved = t.ids.filter((id) => t.res[id] && t.res[id].ok).length;
  let hist = [];
  try {
    hist = JSON.parse(store2.get("lr.i150.tests") || "[]");
  } catch (e) {
  }
  hist.push({ at: t.at, n: t.ids.length, solved, used: Math.min(t.end, t.over) - t.at, mins: t.mins, ids: t.ids });
  store2.set("lr.i150.tests", JSON.stringify(hist.slice(-50)));
  ds.tab = "150";
  iv.id = null;
  iv.testOpen = true;
  renderDsa();
  routeSync();
  scrollTo(0, 0);
  const box = $(".ds-body");
  if (!box) return;
  box.innerHTML = `<section class="ix-test ix-report"><h2>${timeUp ? "Time is up" : "Test finished"}: ${solved} of ${t.ids.length} solved</h2>
    <p>Used ${Math.round((Math.min(t.end, t.over) - t.at) / 6e4)} of ${t.mins} minutes. Hints and solutions are open again.</p>
    <ol class="ix-rows">${t.ids.map((id, i) => {
    const r = t.res[id] || {}, p = I150_BY[id];
    return `<li><button type="button" data-iv="${id}">${r.ok ? `<span class="ds-st done">${DS_ICON.check}</span>` : '<span class="ds-st"></span>'}<span class="ix-n tnum">${i + 1}</span><span class="ix-t">${esc3(p.title)}<small>${r.ok ? `Solved at ${Math.round(r.ms / 6e4)} min, ${r.tries} submission${r.tries === 1 ? "" : "s"}` : r.tries ? `Best ${r.best} of ${r.of} tests, ${r.tries} submission${r.tries === 1 ? "" : "s"}` : "Not submitted"}</small></span>${ivLevel(p.level)}</button></li>`;
  }).join("")}</ol>
    <p class="ds-note">Open a problem to read its solution and compare. Practising the ones you missed, then taking another test in a few days, is the fastest way to improve.</p>
    <div class="ds-links"><button type="button" class="btn" id="ix-tback">${DS_ICON.back}All problems</button><button type="button" class="btn-ink" id="ix-again">Take another test</button></div></section>`;
  box.querySelectorAll("[data-iv]").forEach((b) => b.onclick = () => {
    iv.testOpen = false;
    ivOpen(b.dataset.iv);
  });
  box.querySelector("#ix-tback").onclick = () => {
    iv.testOpen = false;
    renderDsa();
  };
  box.querySelector("#ix-again").onclick = () => {
    iv.testOpen = true;
    renderDsa();
  };
}
lrOn("i150:problem", () => {
  const p = I150_BY[iv.id], bar = document.querySelector("#dsa .ix-page .lr-subbar");
  if (!p || !bar || ivTest() && ivTest().ids.includes(p.id)) return;
  const b = document.createElement("button");
  b.type = "button";
  b.className = "lr-pn-b cx-askbtn";
  b.id = "cx-ask-p";
  b.innerHTML = '<span class="sig" aria-hidden="true"></span><span>Ask Tony</span>';
  b.title = "Ask Tony about this problem, with your code and its test runs";
  b.onclick = () => tnAskAbout("i150", p.id);
  const pn = bar.querySelector(".lr-pn");
  if (pn) bar.insertBefore(b, pn);
  else bar.appendChild(b);
});
DS_EXT.i150 = {
  /* a problem's text, tests and help arrive in its own bundle (build.py heavy_split, i150-p-<n>): fetched first */
  problem() {
    if (!(iv.id && I150_BY[iv.id])) return false;
    const b = I150_BY[iv.id]._b, id = iv.id;
    if (b && !lrHas(b)) {
      lrWith(b, () => {
        if (mode === "dsa" && ds.tab === "150" && iv.id === id) ivRenderProblem();
      });
      return true;
    }
    ivRenderProblem();
    return true;
  },
  render: () => ivRender(),
  wire: (box) => ivWire(box),
  route: () => iv.id ? "/" + iv.id + (IV_ROUTE[iv.mode] ? "/" + IV_ROUTE[iv.mode] : "") : "",
  /* false when that problem in that mode is already on screen */
  open(pid, pm) {
    const id = pid && I150_BY[pid] ? pid : null, m = Object.keys(IV_ROUTE).find((k) => IV_ROUTE[k] === (pm || "")) || "problem";
    if (id && iv.id === id && iv.mode === m && $("#dsa .ix-page")) return false;
    iv.mode = m;
    iv.id = id;
    return true;
  }
};
{
  const s = PAGES.dsa.search;
  PAGES.dsa.search = (add) => {
    s(add);
    add("Important 150", "DSA · interview problems", () => dsGo("150"));
    I150.forEach((p) => add(p.title, "Important 150 · " + IV_TOPIC[p.topic].title + " · " + p.level, () => ivOpen(p.id)));
  };
}
window.LR_I150 = Object.assign(window.LR_I150 || {}, { problems: I150, topics: I150_TOPICS, state: iv, open: ivOpen, judge: ivJudge, solved: ivSolved, rungs: ivRungs });
export {
  I150,
  I150_BY,
  I150_HARNESS,
  I150_RETIRED,
  I150_TAGS,
  I150_TOPICS,
  IV_EXAMPLES,
  IV_LIMIT,
  IV_MODES,
  IV_OPT,
  IV_ROUTE,
  IV_TOPIC,
  IW_IDX,
  IW_MEASURE_MS,
  IW_NODE,
  IW_RC,
  IW_STEPS_MS,
  ih,
  ihArgs,
  ihCompare,
  ihGrow,
  ihKill,
  ihRun,
  iv,
  ivAsk,
  ivAsk1,
  ivAskAbout,
  ivAskName,
  ivCanSee,
  ivChain,
  ivClockT,
  ivCode,
  ivCompare,
  ivCount,
  ivDebugBox,
  ivDebugSteps,
  ivDot,
  ivDraftKey,
  ivDrawProblem,
  ivEditor,
  ivFacts,
  ivFinishTest,
  ivFirstDiff,
  ivFoot,
  ivHints,
  ivInTest,
  ivInputs,
  ivJ,
  ivJavaCall,
  ivJavaJudge,
  ivJavaOn,
  ivJavaReady,
  ivJavaSeen,
  ivJavaTrace,
  ivJavaWhy,
  ivJson,
  ivJudge,
  ivJudge1,
  ivJudgeLang,
  ivKill,
  ivLadder,
  ivLeft,
  ivLesson,
  ivLevel,
  ivMMine,
  ivMOptimal,
  ivMProblem,
  ivMSolve,
  ivMine,
  ivNext,
  ivOpen,
  ivPick,
  ivPre,
  ivReadForm,
  ivRender,
  ivRenderProblem,
  ivRows,
  ivRun,
  ivRunOwn,
  ivRungs,
  ivSave,
  ivSavedT,
  ivSerial,
  ivSetMode,
  ivShowRes,
  ivSplit,
  ivStartTest,
  ivStatus,
  ivStop,
  ivTagT,
  ivTest,
  ivTestHome,
  ivTestRecord,
  ivTestSave,
  ivTick,
  ivToggleLeft,
  ivUntouched,
  ivWaste,
  ivWatchOn,
  ivWire,
  ivWireDebug,
  ivWireTest,
  ivWorker,
  iw,
  iwArgs,
  iwBranch,
  iwCanSeeSolution,
  iwCells,
  iwChains,
  iwChart,
  iwCost,
  iwDictRefs,
  iwDiffHeap,
  iwDiffVal,
  iwDraw,
  iwEnd,
  iwFmt,
  iwGraph,
  iwGrid,
  iwIndent,
  iwIsNode,
  iwKey,
  iwLabels,
  iwMap,
  iwNV,
  iwNextTree,
  iwPanel,
  iwPath,
  iwPlay,
  iwPtrs,
  iwQuad,
  iwRandList,
  iwRatio,
  iwRecord,
  iwSame,
  iwSay,
  iwScalar,
  iwSet,
  iwShort,
  iwStr,
  iwTrees,
  iwTrie,
  iwWhy
};
