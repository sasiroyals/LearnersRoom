"""Test harness for Important 150.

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

SIG = re.compile(r"^\s*([\w<>\[\], ]+?)\s+(\w+)\s*\((.*)\)\s*$")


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
        if re.search(r"\b" + k + r"\b", text):
            if java:
                note = note.replace("is_leaf True", "isLeaf true").replace("val 1 or 0", "val true or false").replace("=None", "")
                note = note.replace("is_leaf", "isLeaf").replace("top_left, top_right, bottom_left, bottom_right", "topLeft, topRight, bottomLeft, bottomRight")
                note = re.sub(r"\.(?=[a-z])", "", note)
            out.append(("// " if java else "# ") + note)
    return "".join(line + "\n" for line in out)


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
        return "\n".join(lines).rstrip() + "\n"
    s = parse_sig(spec["sig"])
    args = ", ".join(f"{n}: {PY_TYPE.get(t, t)}" for t, n in s["params"])
    return f"def {s['py']}({args}) -> {PY_TYPE.get(s['ret'], s['ret'])}:\n    # Write your code here\n    pass\n"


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
    for m in re.finditer(r"\s->\s", line):
        left = line[: m.start()]
        try:
            args = json.loads(left)
        except ValueError:
            continue
        return args, json.loads(line[m.end():])
    return json.loads(line), None


ANY = re.compile(r'\{"any": \[([^\[\]{}]*)\]\}')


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
    exec("from typing import List, Optional\nimport collections, heapq, math, bisect, functools, itertools\n", scope)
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
