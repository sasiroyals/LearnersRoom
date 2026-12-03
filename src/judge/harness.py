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
}


def py_starter(spec):
    """The empty function a student starts from."""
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
        return to_list_node(v)
    if t == "TreeNode":
        return to_tree(v)
    if t == "ListNode[]":
        return [to_list_node(x) for x in v]
    if isinstance(v, list):
        return json.loads(json.dumps(v))  # a fresh copy, so one test cannot change another
    return v


def value_out(t, v):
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


def short(v, n=400):
    s = json.dumps(v)
    return s if len(s) <= n else s[: n - 1] + "…"


def user_error(e):
    """Only the lines of the student's own code, not the harness."""
    tb = traceback.extract_tb(e.__traceback__)
    mine = [f for f in tb if f.filename == "solution.py"]
    where = f" (line {mine[-1].lineno})" if mine else ""
    return f"{type(e).__name__}: {e}{where}", (mine[-1].lineno if mine else None)


def load(code):
    scope = {"ListNode": ListNode, "TreeNode": TreeNode, "List": list, "Optional": None, "__name__": "solution"}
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
