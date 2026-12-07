"""Hidden tests for the Important 150, for a server-side judge.

The public tests in content/dsa/i150/*.toml ship inside the site, so a learner can read them. A hosted judge also needs
tests the learner has never seen. This tool makes them, from a random seed that is never stored in the repository, and
checks every one of them three ways before it is used.

  python tools/i150_hidden.py generate --out /private/place/hidden.json [--small 6] [--large 4] [ids...]
      Writes fresh random tests: --small of them small enough for the brute-force solution in [problem.help],
      --large of them bigger (closer to each problem's limits). Every input respects the problem's rules (sorted
      where it must be sorted, exactly one answer where the statement promises one, and so on). Answers come from the
      Python reference solution. Refuses to write inside the repository: the repository and the site are public.
  python tools/i150_hidden.py verify /private/place/hidden.json [ids...]
      Re-runs every hidden test through the Python reference, the Java reference (tests/java/judge/Runner.java) and,
      for the small ones, the brute-force solution, and checks that each input still follows the rules.

Never commit the output file, never copy it under content/, src/ or assets/, and never build it into index.html.
"""
import hashlib
import itertools
import json
import random
import secrets
import string
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
import i150  # noqa: E402

H = i150.harness
INT_MAX = 2 ** 31 - 1


# ---------- small helpers ----------

def ints(r, n, lo, hi):
    return [r.randint(lo, hi) for _ in range(n)]


def word(r, n, alpha=string.ascii_lowercase):
    return "".join(r.choice(alpha) for _ in range(n))


def tree_shape(r, n):
    """A random binary tree with n nodes, as nested [left, right] slots filled in insertion order."""
    nodes = [[None, None]]
    free = [(0, 0), (0, 1)]
    for _ in range(n - 1):
        i, side = free.pop(r.randrange(len(free)))
        nodes.append([None, None])
        nodes[i][side] = len(nodes) - 1
        free += [(len(nodes) - 1, 0), (len(nodes) - 1, 1)]
    return nodes


def level_order(nodes, vals):
    """Level-order JSON list (null for gaps, trailing nulls trimmed) of a tree given as child-index pairs."""
    if not nodes:
        return []
    out, q = [], [0]
    while q:
        nq = []
        for i in q:
            if i is None:
                out.append(None)
                continue
            out.append(vals[i])
            nq += [nodes[i][0], nodes[i][1]]
        q = nq if any(x is not None for x in nq) else []
    while out and out[-1] is None:
        out.pop()
    return out


def rand_tree(r, n, vals):
    return level_order(tree_shape(r, n), vals) if n else []


def bst(values):
    """Insert values in the given order into a BST; returns child-index nodes and their values."""
    nodes, vals = [], []
    for v in values:
        if not nodes:
            nodes.append([None, None]); vals.append(v); continue
        i = 0
        while True:
            side = 0 if v < vals[i] else 1
            if nodes[i][side] is None:
                nodes.append([None, None]); vals.append(v); nodes[i][side] = len(nodes) - 1; break
            i = nodes[i][side]
    return nodes, vals


def bst_level(values):
    nodes, vals = bst(values)
    return level_order(nodes, vals)


def preorder_inorder(nodes, vals):
    pre, ino = [], []

    def walk(i):
        if i is None:
            return
        pre.append(vals[i]); walk(nodes[i][0]); ino.append(vals[i]); walk(nodes[i][1])
    walk(0)
    return pre, ino


def height(nodes, i=0):
    if i is None or not nodes:
        return 0
    return 1 + max(height(nodes, nodes[i][0]), height(nodes, nodes[i][1]))


def roman(n):
    out = ""
    for v, s in [(1000, "M"), (900, "CM"), (500, "D"), (400, "CD"), (100, "C"), (90, "XC"), (50, "L"), (40, "XL"), (10, "X"), (9, "IX"), (5, "V"), (4, "IV"), (1, "I")]:
        while n >= v:
            out += s; n -= v
    return out


def grid_path_word(r, grid, length):
    rows, cols = len(grid), len(grid[0])
    for _ in range(50):
        y, x = r.randrange(rows), r.randrange(cols)
        seen, w = {(y, x)}, grid[y][x]
        while len(w) < length:
            nb = [(y + dy, x + dx) for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1)) if 0 <= y + dy < rows and 0 <= x + dx < cols and (y + dy, x + dx) not in seen]
            if not nb:
                break
            y, x = r.choice(nb); seen.add((y, x)); w += grid[y][x]
        if len(w) == length:
            return w
    return grid[0][0]


# ---------- one generator per problem: g(r, big) -> list of arguments ----------

def sudoku(r, valid):
    base = [[(row * 3 + row // 3 + c) % 9 + 1 for c in range(9)] for row in range(9)]
    perm = list(range(1, 10)); r.shuffle(perm)
    bands = [0, 1, 2]; r.shuffle(bands)
    rows = [b * 3 + i for b in bands for i in r.sample(range(3), 3)]
    g = [[str(perm[base[y][x] - 1]) for x in range(9)] for y in rows]
    keep = r.uniform(0.25, 0.6)
    b = [[v if r.random() < keep else "." for v in row] for row in g]
    if valid:
        return b
    # copy a digit to an empty cell of the same row, column or box: the grid becomes invalid
    while True:
        y, x = r.randrange(9), r.randrange(9)
        if b[y][x] == ".":
            continue
        kind = r.choice("rcb")
        cells = [(y, c) for c in range(9)] if kind == "r" else [(c, x) for c in range(9)] if kind == "c" else [(y // 3 * 3 + i, x // 3 * 3 + j) for i in range(3) for j in range(3)]
        empty = [(a, c) for a, c in cells if b[a][c] == "."]
        if empty:
            a, c = r.choice(empty); b[a][c] = b[y][x]
            return b


def unique_pair(r, n, sorted_list, lo, hi):
    while True:
        a = ints(r, n, lo, hi)
        if sorted_list:
            a.sort()
        i, j = sorted(r.sample(range(n), 2))
        t = a[i] + a[j]
        pairs = sum(1 for x, y in itertools.combinations(range(n), 2) if a[x] + a[y] == t) if n <= 400 else None
        if pairs == 1:
            return a, t


def postfix(r, depth):
    def expr(d):
        if d == 0 or r.random() < 0.3:
            v = r.randint(-20, 20)
            return [str(v)], v
        lt, lv = expr(d - 1)
        rt, rv = expr(d - 1)
        op = r.choice("+-*/")
        if op == "/" and rv == 0:
            op = "+"
        v = {"+": lv + rv, "-": lv - rv, "*": lv * rv}.get(op) if op != "/" else int(lv / rv)
        if abs(v) > INT_MAX:
            raise ValueError
        return lt + rt + [op], v
    while True:
        try:
            return expr(depth)[0]
        except ValueError:
            continue


def design_ops(r, n, make):
    ops, args = [], []
    state = {}
    for _ in range(n):
        o, a = make(r, state)
        ops.append(o); args.append(a)
    return ops, args


def gen_minstack(r, n):
    def mk(r, st):
        size = st.get("n", 0)
        o = r.choice(["push", "push", "pop", "top", "getMin"]) if size else "push"
        st["n"] = size + (1 if o == "push" else -1 if o == "pop" else 0)
        return o, [r.randint(-50, 50)] if o == "push" else []
    ops, args = design_ops(r, n, mk)
    return [["MinStack"] + ops, [[]] + args]


def gen_cache(r, n, cap):
    keys = max(2, cap * 2)
    ops = ["RecentCache"]; args = [[cap]]
    for _ in range(n):
        if r.random() < 0.5:
            ops.append("put"); args.append([r.randint(1, keys), r.randint(0, 999)])
        else:
            ops.append("get"); args.append([r.randint(1, keys)])
    return [ops, args]


def gen_trie(r, n):
    pool = [word(r, r.randint(1, 6), "abcde") for _ in range(max(3, n // 3))]
    ops, args = ["PrefixTree"], [[]]
    for _ in range(n):
        w = r.choice(pool)
        o = r.choice(["insert", "search", "startsWith"])
        if o == "startsWith":
            w = w[:r.randint(1, len(w))]
        ops.append(o); args.append([w])
    return [ops, args]


def gen_wild(r, n):
    pool = [word(r, r.randint(1, 5), "abcd") for _ in range(max(3, n // 3))]
    ops, args = ["WildcardWords"], [[]]
    for _ in range(n):
        w = r.choice(pool)
        if r.random() < 0.45:
            ops.append("addWord"); args.append([w])
        else:
            w = list(w)
            for i in r.sample(range(len(w)), min(len(w), r.randint(0, 2))):
                w[i] = "."
            ops.append("search"); args.append(["".join(w)])
    return [ops, args]


def gen_median(r, n):
    ops, args, added = ["RunningMedian"], [[]], 0
    for _ in range(n):
        if added and r.random() < 0.4:
            ops.append("median"); args.append([])
        else:
            ops.append("add"); args.append([r.randint(-100, 100)]); added += 1
    if ops[-1] != "median":
        ops.append("median"); args.append([])
    return [ops, args]


def word_ladder(r, big):
    L = 3 if not big else 4
    alpha = "abcd" if not big else "abcde"
    words = list({word(r, L, alpha) for _ in range(40 if not big else 300)})
    start = word(r, L, alpha)
    end = r.choice(words) if r.random() < 0.85 else word(r, L, alpha)
    return [start, end, words]


def dag(r, n, m, cyclic):
    order = list(range(n)); r.shuffle(order)
    pos = {v: i for i, v in enumerate(order)}
    pairs = set()
    while len(pairs) < m:
        a, b = r.sample(range(n), 2)
        if pos[a] < pos[b]:
            a, b = b, a          # b before a in the hidden order: [a, b] means b comes first
        pairs.add((a, b))
    pairs = [list(p) for p in pairs]
    if cyclic and n >= 2:
        if pairs:
            a, b = r.choice(pairs); pairs.append([b, a])      # a direct loop
        else:
            a, b = r.sample(range(n), 2); pairs += [[a, b], [b, a]]
    r.shuffle(pairs)
    return pairs


def exchange(r, big):
    names = [word(r, r.randint(1, 3), "abcdefgh") for _ in range(12 if big else 6)]
    names = list(dict.fromkeys(names))
    val = {x: round(r.uniform(0.5, 8.0), 2) for x in names}
    eqs, vals = [], []
    for i in range(1, len(names)):
        if r.random() < 0.8:
            a, b = names[i], names[r.randrange(i)]
            if r.random() < 0.5:
                a, b = b, a
            eqs.append([a, b]); vals.append(round(val[a] / val[b], 6))
    if not eqs:
        eqs.append([names[0], names[1]]); vals.append(round(val[names[0]] / val[names[1]], 6))
    qs = [[r.choice(names), r.choice(names)] for _ in range(6 if big else 4)] + [[r.choice(names), "zz"]]
    return [eqs, vals, qs]


def grid(r, rows, cols, vals, weights=None):
    return [[r.choices(vals, weights)[0] for _ in range(cols)] for _ in range(rows)]


def fuel(r, n):
    while True:
        f = ints(r, n, 0, 20); c = ints(r, n, 0, 20)
        if sum(f) < sum(c) and r.random() < 0.7:
            continue
        ok = []
        for s in range(n):
            tank = 0
            for i in range(n):
                j = (s + i) % n
                tank += f[j] - c[j]
                if tank < 0:
                    break
            else:
                ok.append(s)
        if len(ok) <= 1:
            return [f, c]


def reachable_jumps(r, n):
    """Random jump lengths, then the fewest fixes that make the last stone reachable (the statement promises it is)."""
    a = ints(r, n, 0, 4)
    far = 0
    for i in range(n):
        if i > far:
            a[i - 1] = max(a[i - 1], 1)   # stone i - 1 was reached, so a jump of 1 from it reaches i
            far = i
        far = max(far, i + a[i])
    return [a]


def fits(v):
    return v <= INT_MAX


def gen_power(r):
    while True:
        kind = r.random()
        if kind < 0.15:
            x, n = r.choice([1.0, -1.0]), r.randint(-INT_MAX - 1, INT_MAX)
        elif kind < 0.3:
            x, n = round(r.uniform(0.999, 1.001), 5), r.randint(-3000, 3000)
        else:
            x, n = round(r.uniform(-3, 3), 2), r.randint(-12, 12)
        if x == 0 and n < 0:
            continue
        try:
            v = x ** n
        except (OverflowError, ZeroDivisionError):
            continue
        if abs(v) <= 1e4:
            return [x, n]


def rock_paths(g):
    rows, cols = len(g), len(g[0])
    w = [[0] * cols for _ in range(rows)]
    for y in range(rows):
        for x in range(cols):
            if g[y][x]:
                continue
            w[y][x] = 1 if y == x == 0 else (w[y - 1][x] if y else 0) + (w[y][x - 1] if x else 0)
    return w[-1][-1]


def postorder_inorder(nodes, vals):
    post, ino = [], []

    def walk(i):
        if i is None:
            return
        walk(nodes[i][0]); ino.append(vals[i]); walk(nodes[i][1]); post.append(vals[i])
    walk(0)
    return ino, post


def spaced_words(r, count, length, alpha=string.ascii_lowercase):
    """Words split by one or more spaces, maybe with spaces at both ends."""
    gap = lambda lo: " " * r.choice([lo, lo, lo, lo + 1, lo + 2])
    return gap(0) + "".join(word(r, r.randint(1, length), alpha) + (gap(1) if i < count - 1 else "") for i in range(count)) + gap(0)


def gen_pickset(r, n):
    ops, args, live = ["RandomPickSet"], [[]], set()
    for _ in range(n):
        o = r.choice(["add", "add", "drop", "pickAny"]) if live else r.choice(["add", "add", "drop"])
        v = r.choice(sorted(live)) if o == "drop" and live and r.random() < 0.7 else r.randint(-9, 9)
        if o == "add": live.add(v)
        if o == "drop": live.discard(v)
        ops.append(o); args.append([] if o == "pickAny" else [v])
    return [ops, args]


def pickset_answer(args):
    """The expected answers of a RandomPickSet run: pickAny may return any current member."""
    live, out = set(), []
    for o, a in zip(*args):
        if o == "RandomPickSet": out.append(None)
        elif o == "add": out.append(a[0] not in live); live.add(a[0])
        elif o == "drop": out.append(a[0] in live); live.discard(a[0])
        else:
            m = sorted(live); out.append(m[0] if len(m) == 1 else {"any": m})
    return out


def peaks(a):
    ext = [float("-inf")] + a + [float("-inf")]
    ps = [i for i in range(len(a)) if ext[i + 1] > ext[i] and ext[i + 1] > ext[i + 2]]
    return ps[0] if len(ps) == 1 else {"any": ps}


# answers for problems where more than one answer is right (cmp "pick"): worked out from the rules, not from the solution
PICK_ANSWER = {"pick-a-member": pickset_answer, "find-a-peak": lambda a: peaks(a[0])}


def gen_sum(r, budget, depth=0):
    """A valid sum of whole numbers, + and -, brackets and spaces. A minus only negates the first term of a sum."""
    sp = lambda: " " * r.choice([0, 0, 1, 1, 2])
    terms = []
    for k in range(r.randint(1, 4)):
        t = str(r.randint(0, 99))
        if depth < 4 and budget > 0 and r.random() < 0.35:
            t = "(" + sp() + gen_sum(r, budget - 1, depth + 1) + sp() + ")"
        if k == 0 and r.random() < 0.25:
            t = "-" + sp() + t
        terms.append(t)
    out = terms[0]
    for t in terms[1:]:
        out += sp() + r.choice("+-") + sp() + t
    return out


def gen_walker(r, m, big):
    vals = r.sample(range(0, 10**6 if big else 50), m)
    ops, args, left = ["InOrderWalker"], [[bst_level(vals)]], m
    for _ in range(m + r.randint(0, 3) if not big else 2 * m):
        o = r.choice(["next", "next", "hasNext"]) if left else "hasNext"
        left -= o == "next"
        ops.append(o); args.append([])
    return [ops, args]


def connected_graph(r, m, extra):
    adj = [set() for _ in range(m)]
    for v in range(1, m):
        u = r.randrange(v); adj[u].add(v); adj[v].add(u)
    for _ in range(extra):
        u, v = r.sample(range(m), 2) if m > 1 else (0, 0)
        if u != v: adj[u].add(v); adj[v].add(u)
    return [[x + 1 for x in r.sample(sorted(s), len(s))] for s in adj]


def gen_board(r, m):
    cells = m * m
    board = [[-1] * m for _ in range(m)]
    for s in range(2, cells):
        if r.random() < 0.2:
            q, c = divmod(s - 1, m); row, col = m - 1 - q, (c if q % 2 == 0 else m - 1 - c)
            board[row][col] = r.randint(1, cells)
    return board


def gen_genes(r, big):
    alpha = "ACGT"
    mutate = lambda g: (lambda i: g[:i] + r.choice([c for c in alpha if c != g[i]]) + g[i + 1:])(r.randrange(8))
    start = word(r, 8, alpha); chain = [start]
    for _ in range(r.randint(0, 5)):
        chain.append(mutate(chain[-1]))
    bank = set(chain[1:])
    while len(bank) < r.randint(len(bank), 10):
        bank.add(mutate(r.choice(sorted(bank) or [start])) if r.random() < 0.6 else word(r, 8, alpha))
    goal = r.choice(chain[1:] if len(chain) > 1 and r.random() < 0.7 else sorted(bank | {start, word(r, 8, alpha)}))
    bank = sorted(bank)[:10]; r.shuffle(bank)
    return [start, goal, bank]


def quad_grid(r, size, p_split):
    g = [[0] * size for _ in range(size)]

    def fill(top, left, s):
        if s > 1 and r.random() < p_split:
            h = s // 2
            for dr, dc in ((0, 0), (0, h), (h, 0), (h, h)): fill(top + dr, left + dc, h)
        else:
            v = r.randint(0, 1)
            for i in range(top, top + s):
                for j in range(left, left + s): g[i][j] = v
    fill(0, 0, size)
    return g


def no_equal_neighbours(r, m, lo, hi):
    a = [r.randint(lo, hi)]
    while len(a) < m:
        v = r.randint(lo, hi)
        if v != a[-1]: a.append(v)
    return a


def points_on_lines(r, m, span):
    pts = set()
    while len(pts) < m:
        if pts and r.random() < 0.6:
            (x0, y0), (x1, y1) = r.sample(sorted(pts), 2) if len(pts) > 1 else (next(iter(pts)), (r.randint(-span, span), r.randint(-span, span)))
            dx, dy = x1 - x0, y1 - y0
            k = r.randint(-3, 3)
            x, y = x0 + k * dx, y0 + k * dy
            if -span <= x <= span and -span <= y <= span: pts.add((x, y))
        else:
            pts.add((r.randint(-span, span), r.randint(-span, span)))
    out = [list(p) for p in pts]; r.shuffle(out)
    return out


def weave(r, a, b):
    i = j = 0; out = ""
    while i < len(a) or j < len(b):
        if j == len(b) or (i < len(a) and r.random() < 0.5): out += a[i]; i += 1
        else: out += b[j]; j += 1
    return out


def G(pid, r, big):
    n = (lambda a, b: r.randint(a, b))
    if pid == "best-trade": return [ints(r, n(1, 8) if not big else n(1000, 5000), 0, 10**4)]
    if pid == "majority-vote":
        m = n(1, 9) if not big else n(1000, 5000)
        w = r.randint(-100, 100); c = m // 2 + 1
        a = [w] * c + ints(r, m - c, -100, 100); r.shuffle(a); return [a]
    if pid == "rotate-right": return [ints(r, n(1, 8) if not big else 3000, -99, 99), n(0, 20) if not big else n(0, 10**5)]
    if pid == "product-of-others":
        while True:
            a = ints(r, n(2, 7), -9, 9) if not big else [r.choice([1, -1, 1, -1, 2, -2, 3, 0]) if i < 25 else r.choice([1, -1]) for i in range(n(20, 200))]
            if big: r.shuffle(a)
            prods = []
            for i in range(len(a)):
                p = 1
                for j, v in enumerate(a):
                    if j != i: p *= v
                prods.append(p)
            if all(abs(p) <= INT_MAX for p in prods): return [a]
    if pid == "best-stretch": return [ints(r, n(1, 9) if not big else 4000, -10**4, 10**4)]
    if pid == "merge-into":
        m_, k_ = (n(0, 5), n(0, 5)) if not big else (n(50, 200), n(50, 200))
        a = sorted(ints(r, m_, -50, 50)) + [0] * k_
        return [a, m_, sorted(ints(r, k_, -50, 50)), k_]
    if pid == "common-start":
        base = word(r, n(0, 6), "abc")
        return [[base[:n(0, len(base))] + word(r, n(0, 4), "abc") if r.random() < 0.3 else base + word(r, n(0, 4), "abc") for _ in range(n(1, 5) if not big else 150)]]
    if pid == "clean-palindrome":
        half = "".join(r.choice("abAB12 ,.!") for _ in range(n(0, 6) if not big else 3000))
        s = half + half[::-1] if r.random() < 0.6 else half + r.choice("xyz") + half
        return [s if s else "a"]
    if pid == "reverse-words":
        ws = [word(r, n(1, 6)) for _ in range(n(1, 5) if not big else 800)]
        return ["".join(" " * n(0 if i else 0, 3) + w for i, w in enumerate(ws)) + " " * n(0, 3)]
    if pid == "roman-to-number": return [roman(n(1, 3999))]
    if pid == "number-to-roman": return [n(1, 3999)]
    if pid == "zigzag-rows": return [word(r, n(1, 12) if not big else 1000, string.ascii_uppercase), n(1, 5) if not big else n(1, 1000)]
    if pid == "impact-score": return [ints(r, n(1, 8) if not big else 5000, 0, 10 if not big else 1000)]
    if pid == "rain-between-walls": return [ints(r, n(1, 10) if not big else 5000, 0, 9 if not big else 10**5)]
    if pid == "add-one-digit":
        m = n(1, 6) if not big else 100
        d = [r.choice([9, 9, r.randint(0, 9)]) for _ in range(m)]
        if m > 1 and d[0] == 0: d[0] = 1
        return [d]
    if pid == "add-binary":
        def b(m): return "0" if m == 0 else "1" + word(r, m - 1, "01")
        return [b(n(0, 6) if not big else n(500, 3000)), b(n(0, 6) if not big else n(500, 3000))]
    if pid == "pair-in-sorted":
        a, t = unique_pair(r, n(2, 8) if not big else 300, True, -50 if not big else -10**4, 50 if not big else 10**4); return [a, t]
    if pid == "hidden-in-order":
        long = word(r, n(0, 10) if not big else 5000, "abc")
        if r.random() < 0.5 and long:
            idx = sorted(r.sample(range(len(long)), min(len(long), n(0, 5) if not big else 100)))
            return ["".join(long[i] for i in idx), long]
        return [word(r, n(0, 4) if not big else 100, "abc"), long]
    if pid == "three-to-zero": return [ints(r, n(3, 8), -5, 5) if not big else ints(r, 200, -60, 60)]
    if pid == "widest-tank": return [ints(r, n(2, 9) if not big else 5000, 0, 10**4)]
    if pid == "no-repeat-run": return [word(r, n(0, 10) if not big else 5000, "abcdef !" if not big else string.printable[:90])]
    if pid == "shortest-to-reach":
        a = ints(r, n(1, 8) if not big else 5000, 1, 10 if not big else 10**4); return [n(1, sum(a) + 5), a]
    if pid == "smallest-cover":
        text = word(r, n(1, 12) if not big else 5000, "abcAB")
        return [text, word(r, n(1, 3) if not big else 20, "abcAB")]
    if pid == "pair-for-target":
        a, t = unique_pair(r, n(2, 8) if not big else 300, False, -50 if not big else -10**5, 50 if not big else 10**5); return [a, t]
    if pid == "repeat-within-k": return [ints(r, n(1, 9) if not big else 5000, 0, 6 if not big else 3000), n(0, 4) if not big else n(0, 50)]
    if pid == "same-letters":
        a = word(r, n(1, 8) if not big else 5000, "abcd")
        b = "".join(r.sample(a, len(a))) if r.random() < 0.5 else word(r, len(a) + r.choice([0, 0, 1]), "abcd")
        return [a, b]
    if pid == "group-by-letters":
        base = [word(r, n(0, 4), "abc") for _ in range(4 if not big else 60)]
        return [["".join(r.sample(w, len(w))) for w in r.choices(base, k=n(1, 7) if not big else 800)]]
    if pid == "cut-out-letters": return [word(r, n(1, 5) if not big else 2000, "abcd"), word(r, n(1, 9) if not big else 5000, "abcd")]
    if pid == "letter-code":
        a = word(r, n(1, 8) if not big else 5000, "abcd")
        if r.random() < 0.5:
            src = list("abcd"); dst = r.sample("wxyz!", 4); m = dict(zip(src, dst)); return [a, "".join(m[c] for c in a)]
        return [a, word(r, len(a), "wxyz")]
    if pid == "pattern-words":
        pat = word(r, n(1, 6) if not big else 300, "abc")
        if r.random() < 0.5:
            m = dict(zip("abc", r.sample(["red", "sun", "map", "owl"], 3))); return [pat, " ".join(m[c] for c in pat)]
        return [pat, " ".join(r.choice(["red", "sun", "map"]) for _ in range(len(pat) + r.choice([0, 0, 1, -1]) or 1))]
    if pid == "longest-streak": return [ints(r, n(0, 9) if not big else 5000, -15 if not big else -10**9, 15 if not big else 10**9) if not big else ints(r, 5000, -3000, 3000)]
    if pid == "spiral-read":
        rows, cols = (n(1, 4), n(1, 4)) if not big else (n(5, 10), n(5, 10))
        return [[ints(r, cols, -99, 99) for _ in range(rows)]]
    if pid == "turn-the-picture":
        m = n(1, 4) if not big else n(10, 20); return [[ints(r, m, -99, 99) for _ in range(m)]]
    if pid == "zero-the-lines":
        rows, cols = (n(1, 4), n(1, 4)) if not big else (n(50, 200), n(50, 200))
        return [grid(r, rows, cols, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], [1 if not big else 0.05] + [1] * 9)]
    if pid == "check-number-grid": return [sudoku(r, r.random() < 0.5)]
    if pid == "life-step":
        rows, cols = (n(1, 5), n(1, 5)) if not big else (n(10, 25), n(10, 25)); return [grid(r, rows, cols, [0, 1])]
    if pid == "join-bookings":
        out = []
        for _ in range(n(1, 6) if not big else 3000):
            s = r.randint(0, 30 if not big else 10**4); out.append([s, min(s + r.randint(0, 8 if not big else 300), 10**4)])
        return [out]
    if pid == "add-a-booking":
        pts = sorted(r.sample(range(0, 60 if not big else 10**5), 2 * (n(0, 4) if not big else 2000)))
        bk = [[pts[i], pts[i + 1]] for i in range(0, len(pts), 2)]
        s = r.randint(0, 60 if not big else 10**5); return [bk, [s, s + r.randint(0, 15 if not big else 5000)]]
    if pid == "summarise-runs":
        return [sorted(r.sample(range(-10, 15), n(0, 8) if not big else 20))]
    if pid == "brackets-close":
        if r.random() < 0.5:
            s, st = "", []
            for _ in range(n(1, 6) if not big else 2000):
                if st and r.random() < 0.5:
                    s += {"(": ")", "[": "]", "{": "}"}[st.pop()]
                else:
                    c = r.choice("([{"); st.append(c); s += c
            return [s + "".join({"(": ")", "[": "]", "{": "}"}[c] for c in reversed(st))]
        return ["".join(r.choice("()[]{}") for _ in range(n(1, 8) if not big else 2000))]
    if pid == "stack-with-min": return gen_minstack(r, n(3, 10) if not big else 3000)
    if pid == "postfix-calculator": return [postfix(r, 2 if not big else 9)]
    if pid == "tidy-path":
        segs = [r.choice(["a", "bb", ".", "..", "", "...", "x.y"]) for _ in range(n(1, 6) if not big else 400)]
        return ["/" + "/".join(segs) + r.choice(["", "/"])]
    if pid == "zip-sorted-chains": return [sorted(ints(r, n(0, 5) if not big else 50, -50, 50)), sorted(ints(r, n(0, 5) if not big else 50, -50, 50))]
    if pid == "drop-kth-from-end":
        a = ints(r, n(1, 8) if not big else 30, 0, 99); return [a, n(1, len(a))]
    if pid == "add-digit-chains":
        def num(m):
            d = ints(r, m, 0, 9)
            if m > 1 and d[-1] == 0: d[-1] = r.randint(1, 9)
            return d
        return [num(n(1, 4) if not big else 100), num(n(1, 4) if not big else n(1, 100))]
    if pid == "turn-the-chain": return [ints(r, n(0, 7) if not big else 500, -99, 99), n(0, 15) if not big else n(0, 2 * 10**9)]
    if pid == "split-around-x": return [ints(r, n(0, 8) if not big else 200, -9, 9), n(-10, 10)]
    if pid == "flip-a-section":
        a = ints(r, n(1, 8) if not big else 500, -99, 99); lo = n(1, len(a)); return [a, lo, n(lo, len(a))]
    if pid == "recent-cache": return gen_cache(r, n(3, 12) if not big else 3000, n(1, 3) if not big else n(10, 100))
    if pid in ("tree-height", "floor-by-floor", "snake-levels", "view-from-the-right", "mirror-the-tree"):
        m = n(0, 8) if not big else (100 if pid in ("view-from-the-right", "mirror-the-tree") else 2000)
        return [rand_tree(r, m, ints(r, m, -99, 99))]
    if pid == "twin-trees":
        m = n(0, 7) if not big else 100; vals = ints(r, m, 0, 5); shape = tree_shape(r, m) if m else []
        a = level_order(shape, vals)
        if r.random() < 0.5 or m == 0: return [a, list(a)]
        b = list(a); i = r.choice([k for k, v in enumerate(b) if v is not None]); b[i] = b[i] + 1
        return [a, b]
    if pid == "mirror-image":
        m = n(0, 4) if not big else 300
        shape = tree_shape(r, m) if m else []; vals = ints(r, m, 0, 3)
        # build root + mirrored halves
        nodes, out = [[None, None]], [r.randint(0, 9)]

        def copy(i, mirror):
            if i is None: return None
            k = len(nodes); nodes.append([None, None]); out.append(vals[i])
            l, rr = shape[i]
            if mirror: l, rr = rr, l
            nodes[k][0] = copy(l, mirror); nodes[k][1] = copy(rr, mirror)
            return k
        if m:
            nodes[0][0] = copy(0, False); nodes[0][1] = copy(0, True)
        t = level_order(nodes, out)
        if r.random() < 0.35 and len(t) > 1:
            i = r.choice([k for k, v in enumerate(t) if v is not None and k]); t[i] += 1
        return [t]
    if pid == "path-to-total":
        m = n(0, 8) if not big else 3000; t = rand_tree(r, m, ints(r, m, -20, 20)); return [t, n(-30, 30)]
    if pid == "really-a-search-tree":
        m = n(1, 8) if not big else 3000
        vals = r.sample(range(-INT_MAX - 1, INT_MAX) if big else range(-20, 20), m)
        t = bst_level(vals)
        if r.random() < 0.5:
            i = r.choice([k for k, v in enumerate(t) if v is not None])
            t[i] = r.choice([v for v in [t[i] + 1, t[i] - 1, r.randint(-30, 30)] if -INT_MAX - 1 <= v <= INT_MAX])
        return [t]
    if pid == "kth-in-order":
        m = n(1, 9) if not big else 3000; vals = r.sample(range(-5000, 5000), m); return [bst_level(vals), n(1, m)]
    if pid == "rebuild-the-tree":
        m = n(1, 8) if not big else 2000; shape = tree_shape(r, m); vals = r.sample(range(-5000, 5000), m)
        return list(preorder_inorder(shape, vals))
    if pid == "sorted-to-search-tree": return [sorted(r.sample(range(-10**4, 10**4), n(1, 9) if not big else 3000))]
    if pid == "richest-path":
        m = n(1, 9) if not big else 5000; return [rand_tree(r, m, ints(r, m, -1000, 1000))]
    if pid == "digit-paths":
        while True:
            m = n(1, 9) if not big else n(60, 300); shape = tree_shape(r, m)
            if height(shape) <= 10: return [level_order(shape, ints(r, m, 0, 9))]
    if pid == "count-islands":
        rows, cols = (n(1, 5), n(1, 5)) if not big else (n(50, 120), n(50, 120)); return [grid(r, rows, cols, ["1", "0"])]
    if pid == "can-finish-courses":
        m = n(1, 6) if not big else 1000; return [m, dag(r, m, min(m * (m - 1) // 2, n(0, 6) if not big else 3000), r.random() < 0.4)]
    if pid == "course-order":
        m = n(1, 6) if not big else 1000; return [m, dag(r, m, min(m * (m - 1) // 2, n(0, 6) if not big else 3000), r.random() < 0.3)]
    if pid == "word-steps": return word_ladder(r, big)
    if pid == "exchange-rates": return exchange(r, big)
    if pid == "capture-regions":
        rows, cols = (n(1, 5), n(1, 5)) if not big else (n(50, 150), n(50, 150)); return [grid(r, rows, cols, ["X", "O"], [3, 2])]
    if pid == "prefix-tree": return gen_trie(r, n(3, 10) if not big else 3000)
    if pid == "wildcard-words": return gen_wild(r, n(3, 10) if not big else 3000)
    if pid == "find-words-in-grid":
        rows, cols = (n(1, 3), n(1, 3)) if not big else (n(6, 12), n(6, 12)); g = grid(r, rows, cols, list("abcde"))
        ws = {grid_path_word(r, g, n(1, min(6, rows * cols))) for _ in range(3 if not big else 300)} | {word(r, n(1, 5), "abcde") for _ in range(3 if not big else 300)}
        return [g, sorted(ws)]
    if pid == "all-orderings": return [r.sample(range(-20, 20), n(1, 4) if not big else 7)]
    if pid == "coin-combos": return [r.sample(range(2, 41), n(1, 4) if not big else n(5, 30)), n(1, 15) if not big else n(20, 40)]
    if pid == "keypad-words": return ["".join(r.choice("23456789") for _ in range(n(0, 2) if not big else 4))]
    if pid == "balanced-brackets": return [n(6, 7) if not big else 8]
    if pid == "peaceful-queens": return [n(7, 9)]
    if pid == "trace-a-word":
        rows, cols = (n(1, 3), n(1, 3)) if not big else (n(4, 6), n(4, 6)); g = grid(r, rows, cols, list("ABCD"))
        w = grid_path_word(r, g, n(1, min(rows * cols, 15))) if r.random() < 0.5 else word(r, n(1, 6 if not big else 15), "ABCD")
        return [g, w]
    if pid == "where-it-goes":
        a = sorted(r.sample(range(-50, 50) if not big else range(-10**5, 10**5), n(1, 8) if not big else 5000)); return [a, r.choice(a + [r.randint(-60, 60)])]
    if pid == "first-and-last":
        a = sorted(ints(r, n(0, 9) if not big else 5000, -5 if not big else -500, 5 if not big else 500)); return [a, r.choice(a + [n(-6, 6)]) if a else n(-5, 5)]
    if pid == "turned-list-search":
        a = sorted(r.sample(range(-100, 100) if not big else range(-10**4, 10**4), n(1, 8) if not big else 5000)); k = r.randrange(len(a)); a = a[k:] + a[:k]
        return [a, r.choice(a + [r.randint(-120, 120)])]
    if pid == "turned-list-minimum":
        a = sorted(r.sample(range(-100, 100) if not big else range(-10**4, 10**4), n(1, 8) if not big else 5000)); k = r.randrange(len(a)); return [a[k:] + a[:k]]
    if pid == "whole-square-root": return [n(0, 200) if not big else n(0, INT_MAX)]
    if pid == "middle-of-two":
        m, k = (n(0, 4), n(0, 4)) if not big else (n(0, 1000), n(1, 1000))
        if m + k == 0: k = 1
        return [sorted(ints(r, m, -50, 50)), sorted(ints(r, k, -50, 50))]
    if pid == "kth-biggest":
        a = ints(r, n(1, 9) if not big else 5000, -99, 99); return [a, n(1, len(a))]
    if pid == "zip-k-chains": return [[sorted(ints(r, n(0, 4) if not big else n(0, 200), -50, 50)) for _ in range(n(0, 4) if not big else 40)]]
    if pid == "running-median": return gen_median(r, n(2, 9) if not big else 3000)
    if pid == "stepping-stones": return [ints(r, n(1, 8) if not big else 5000, 0, 3)]
    if pid == "fewest-hops": return reachable_jumps(r, n(1, 8) if not big else 3000)
    if pid == "fuel-loop": return fuel(r, n(1, 6) if not big else 1000)
    if pid == "fair-stickers": return [ints(r, n(1, 8) if not big else 5000, 0, 5 if not big else 2 * 10**4)]
    if pid == "stair-ways": return [n(1, 12) if not big else n(30, 45)]
    if pid == "no-neighbours": return [ints(r, n(1, 9) if not big else 100, 0, 400)]
    if pid == "fewest-coins": return [r.sample(range(1, 30 if not big else 500), n(1, 3) if not big else n(3, 12)), n(0, 20) if not big else n(1000, 10**4)]
    if pid == "longest-climb": return [ints(r, n(1, 9) if not big else 2500, -20, 20) if not big else ints(r, 2500, -10**4, 10**4)]
    if pid == "fix-the-typo": return [word(r, n(0, 5) if not big else 500, "abc"), word(r, n(0, 5) if not big else 500, "abc")]
    if pid == "split-into-words":
        ws = list({word(r, n(1, 3), "ab") for _ in range(n(1, 4) if not big else 30)})
        text = "".join(r.choice(ws) for _ in range(n(1, 4) if not big else 60))[:300]
        if r.random() < 0.4: text = text[:-1] + r.choice("ab") if len(text) > 1 else text
        return [text, ws]
    if pid == "paths-past-rocks":
        while True:
            rows, cols = (n(1, 4), n(1, 4)) if not big else (n(10, 30), n(10, 30))
            g = grid(r, rows, cols, [0, 1], [5, 1])
            if fits(rock_paths(g)): return [g]
    if pid == "the-loner":
        m = n(0, 4) if not big else 5000; vals = r.sample(range(-10**4, 10**4), m + 1); a = vals[:m] * 2 + [vals[m]]; r.shuffle(a); return [a]
    if pid == "quick-power": return gen_power(r)
    if pid == "last-word-length": return [spaced_words(r, n(1, 4) if not big else n(500, 2000), 5)]
    if pid == "find-in-text":
        t = word(r, n(1, 12) if not big else 10**4, "ab " if not big else "ab")
        w = t[(i := r.randrange(len(t))):i + n(1, 4 if not big else 60)] if r.random() < 0.6 else word(r, n(1, 4 if not big else 60), "ab")
        return [t, w]
    if pid == "even-lines":
        width = n(3, 16) if not big else n(30, 100)
        ws = [word(r, n(1, width), string.ascii_lowercase + ".,!") for _ in range(n(1, 8) if not big else 300)]
        return [ws, width]
    if pid == "best-ring-stretch": return [ints(r, n(1, 9) if not big else 3 * 10**4, -20 if not big else -3 * 10**4, 20 if not big else 3 * 10**4)]
    if pid == "pick-a-member": return gen_pickset(r, n(3, 10) if not big else 3000)
    if pid == "drop-a-value": return [ints(r, n(0, 9) if not big else 100, 0, 4 if not big else 100), n(0, 4) if not big else n(0, 100)]
    if pid == "one-of-each": return [sorted(ints(r, n(1, 9) if not big else 3 * 10**4, -5 if not big else -100, 5 if not big else 100))]
    if pid == "at-most-two": return [sorted(ints(r, n(1, 9) if not big else 3 * 10**4, -4 if not big else -10**4, 4 if not big else 10**4))]
    if pid == "many-trades": return [ints(r, n(1, 9) if not big else 3 * 10**4, 0, 20 if not big else 10**4)]
    if pid == "all-words-in-a-row":
        w = n(1, 3) if not big else n(2, 5); k = n(1, 3) if not big else n(2, 40); alpha = "ab" if not big else "abc"
        ws = [word(r, w, alpha) for _ in range(k)]
        s = word(r, n(0, 4), alpha)
        for _ in range(n(1, 2) if not big else n(20, 100)):
            part = ws[:]; r.shuffle(part); s += "".join(part) if r.random() < 0.7 else word(r, w * k, alpha)
            s += word(r, n(0, 3), alpha)
        return [s[:10**4], ws]
    if pid == "digit-square-chain": return [n(1, 1000) if not big else n(1, INT_MAX)]
    if pid == "fewest-pins":
        m = n(1, 7) if not big else 2 * 10**4; span = 20 if not big else INT_MAX
        out = []
        for _ in range(m):
            a = r.randint(-span - (0 if not big else 1), span); out.append([a, min(span, a + r.randint(0, 6 if not big else 10**8))])
        return [out]
    if pid == "bracket-sums": return [gen_sum(r, 3 if not big else 40)]
    if pid == "loop-in-chain":
        m = n(0, 8) if not big else 10**4
        return [{"nodes": ints(r, m, -9, 9), "tail_to": r.choice([-1, r.randrange(m)]) if m else -1}]
    if pid == "copy-with-random":
        m = n(0, 6) if not big else 1000; return [[[r.randint(-50, 50), r.choice([None, r.randrange(m)])] for _ in range(m)]]
    if pid == "flip-in-groups":
        m = n(1, 9) if not big else 5000; return [ints(r, m, 0, 20), n(1, m) if not big else r.choice([1, 2, 3, 7, n(1, m)])]
    if pid == "keep-the-loners": return [sorted(ints(r, n(0, 9) if not big else 300, -4 if not big else -100, 4 if not big else 100))]
    if pid == "sort-the-chain": return [ints(r, n(0, 9) if not big else 2 * 10**4, -20 if not big else -10**5, 20 if not big else 10**5)]
    if pid == "rebuild-from-in-and-post":
        m = n(1, 8) if not big else 2000; shape = tree_shape(r, m); vals = r.sample(range(-5000, 5000), m)
        return list(postorder_inorder(shape, vals))
    if pid in ("link-each-level", "flatten-to-a-chain", "level-averages"):
        m = n(0 if pid != "level-averages" else 1, 8) if not big else 2000
        lo, hi = (-INT_MAX - 1, INT_MAX) if pid == "level-averages" and r.random() < 0.3 else (-100, 100)
        return [rand_tree(r, m, ints(r, m, lo, hi))]
    if pid == "in-order-walker": return gen_walker(r, n(1, 7) if not big else 3000, big)
    if pid == "count-a-complete-tree": return [list(range(1, (n(0, 15) if not big else n(1000, 5 * 10**4)) + 1))]
    if pid == "closest-common-ancestor":
        m = n(2, 9) if not big else 2000; vals = r.sample(range(-10**4, 10**4), m); p, q = r.sample(vals, 2)
        return [rand_tree(r, m, vals), p, q]
    if pid == "closest-pair-in-bst":
        m = n(2, 9) if not big else 10**4; return [bst_level(r.sample(range(0, 60 if not big else 10**5 + 1), m))]
    if pid == "copy-the-graph":
        m = n(0, 6) if not big else 100; return [connected_graph(r, m, n(0, m) if not big else n(0, 300)) if m else []]
    if pid == "ladders-and-slides": return [gen_board(r, n(2, 3) if not big else n(8, 20))]
    if pid == "gene-edits": return gen_genes(r, big)
    if pid == "choose-k":
        m = n(1, 8) if not big else n(9, 12); return [m, n(1, m)]
    if pid == "quad-tree-grid": return [quad_grid(r, 2 ** (n(0, 2) if not big else n(4, 6)), 0.6)]
    if pid == "search-sorted-grid":
        rows, cols = (n(1, 4), n(1, 4)) if not big else (n(30, 100), n(30, 100))
        flat = sorted(r.sample(range(-10**4, 10**4 + 1), rows * cols))
        return [[flat[i * cols:(i + 1) * cols] for i in range(rows)], r.choice(flat + [r.randint(-10**4, 10**4)])]
    if pid == "find-a-peak": return [no_equal_neighbours(r, n(1, 9) if not big else 1000, -9 if not big else -INT_MAX - 1, 9 if not big else INT_MAX)]
    if pid == "grow-the-capital":
        m = n(1, 6) if not big else 10**4
        return [n(1, 4) if not big else n(1, 10**4), n(0, 6) if not big else n(0, 1000), ints(r, m, 0, 9 if not big else 10**4), ints(r, m, 0, 12 if not big else 10**6)]
    if pid == "smallest-pair-sums":
        a = sorted(ints(r, n(1, 5) if not big else 2000, -20 if not big else -10**9, 20 if not big else 10**9))
        b = sorted(ints(r, n(1, 5) if not big else 2000, -20 if not big else -10**9, 20 if not big else 10**9))
        return [a, b, n(1, min(10**4, len(a) * len(b)))]
    if pid == "mirror-the-bits": return [r.choice([n(0, 255), n(0, 2**32 - 1), (n(0, 255) << 24)])]
    if pid == "ones-in-binary": return [r.choice([n(0, 1000), n(0, INT_MAX)])]
    if pid == "the-one-not-in-three":
        m = n(0, 3) if not big else 9999; vals = r.sample(range(-INT_MAX - 1, INT_MAX) if big else range(-50, 50), m + 1)
        a = vals[:m] * 3 + [vals[m]]; r.shuffle(a); return [a]
    if pid == "and-of-a-range":
        lo = n(0, 200) if not big else n(0, INT_MAX); return [lo, min(INT_MAX, lo + (n(0, 40) if not big else r.choice([n(0, 10), n(0, 10**6), INT_MAX])))]
    if pid == "number-palindrome":
        if r.random() < 0.5:
            h = str(n(1, 99999)); v = int(h + h[::-1][r.randint(0, 1):])
            return [v if v <= INT_MAX else n(0, 10**6)]
        return [n(-10**6, 10**6) if not big else n(-INT_MAX - 1, INT_MAX)]
    if pid == "zeros-at-the-end": return [n(0, 200) if not big else n(0, 10**4)]
    if pid == "most-on-one-line": return [points_on_lines(r, n(1, 7) if not big else 300, 6 if not big else 10**4)]
    if pid == "cheapest-way-down":
        rows = n(1, 7) if not big else 200; return [[ints(r, k + 1, -9 if not big else -10**4, 9 if not big else 10**4) for k in range(rows)]]
    if pid == "cheapest-grid-path":
        rows, cols = (n(1, 4), n(1, 4)) if not big else (n(100, 200), n(100, 200)); return [[ints(r, cols, 0, 9 if not big else 200) for _ in range(rows)]]
    if pid == "longest-mirror-stretch": return [word(r, n(1, 10) if not big else 1000, "ab" if r.random() < 0.6 else "abc1")]
    if pid == "weave-two-strings":
        a, b = word(r, n(0, 4) if not big else n(50, 100), "ab"), word(r, n(0, 4) if not big else n(50, 100), "ab")
        c = weave(r, a, b)
        if c and r.random() < 0.4:
            i = r.randrange(len(c)); c = c[:i] + ("b" if c[i] == "a" else "a") + c[i + 1:]
        return [a, b, c]
    if pid == "two-trades": return [ints(r, n(1, 9) if not big else 2 * 10**4, 0, 20 if not big else 10**5)]
    if pid == "k-trades": return [n(1, 3) if not big else n(1, 100), ints(r, n(1, 8) if not big else 1000, 0, 20 if not big else 1000)]
    if pid == "largest-solid-square":
        rows, cols = (n(1, 4), n(1, 4)) if not big else (n(50, 120), n(50, 120))
        return [grid(r, rows, cols, ["0", "1"], [1, 4])]
    raise KeyError(pid)


# ---------- rule checks, run on every hidden test (and usable on the public ones) ----------

def rules_ok(pid, a):
    if pid == "pair-in-sorted":
        x, t = a; return x == sorted(x) and sum(1 for i, j in itertools.combinations(range(len(x)), 2) if x[i] + x[j] == t) == 1
    if pid == "pair-for-target":
        x, t = a; return sum(1 for i, j in itertools.combinations(range(len(x)), 2) if x[i] + x[j] == t) == 1
    if pid == "majority-vote":
        x = a[0]; return max(x.count(v) for v in set(x)) * 2 > len(x)
    if pid in ("sorted-to-search-tree", "where-it-goes"):
        return a[0] == sorted(a[0])
    if pid == "check-number-grid":
        return len(a[0]) == 9 and all(len(row) == 9 and all(c == "." or c in "123456789" for c in row) for row in a[0])
    if pid in ("turned-list-search", "turned-list-minimum"):
        x = a[0]; return len(set(x)) == len(x)
    if pid == "fewest-hops":
        far = 0
        for i, v in enumerate(a[0]):
            if i > far: return False
            far = max(far, i + v)
        return True
    if pid == "the-loner":
        c = {}
        for v in a[0]: c[v] = c.get(v, 0) + 1
        return sorted(c.values()).count(1) == 1 and all(k in (1, 2) for k in c.values())
    if pid == "find-a-peak":
        x = a[0]; return all(x[i] != x[i + 1] for i in range(len(x) - 1))
    if pid == "all-words-in-a-row":
        return len({len(w) for w in a[1]}) == 1 and len(a[0]) <= 10**4
    if pid == "fewest-pins":
        return all(-INT_MAX - 1 <= s <= e <= INT_MAX for s, e in a[0])
    if pid == "choose-k":
        return 1 <= a[1] <= a[0] <= 20
    if pid == "even-lines":
        return all(1 <= len(w) <= a[1] for w in a[0])
    if pid == "quad-tree-grid":
        m = len(a[0]); return m & (m - 1) == 0 and all(len(row) == m for row in a[0])
    if pid == "copy-the-graph":
        g = a[0]
        return all(1 <= v <= len(g) and v != i + 1 and (i + 1) in g[v - 1] for i, ns in enumerate(g) for v in ns) and all(len(set(ns)) == len(ns) for ns in g)
    if pid == "ladders-and-slides":
        b = a[0]; m = len(b); last = b[0][0] if m % 2 == 0 else b[0][m - 1]   # square m² is top-left or top-right
        return b[m - 1][0] == -1 and last == -1 and all(v == -1 or 1 <= v <= m * m for row in b for v in row)
    if pid == "the-one-not-in-three":
        c = {}
        for v in a[0]: c[v] = c.get(v, 0) + 1
        return sorted(c.values()).count(1) == 1 and all(k in (1, 3) for k in c.values())
    if pid == "coin-combos":
        c, amt = a; return len(set(c)) == len(c) and all(2 <= v <= 40 for v in c) and 1 <= amt <= 40
    return True


# ---------- generate and verify ----------

def make(problems, small, large, seed):
    r = random.Random(seed)
    out = {}
    for p in problems:
        sp = i150.spec(p)
        if sp["kind"] != "design":
            sp["_sig"] = H.parse_sig(sp["sig"])
        scope = H.load(p["py"])
        tests, seen, made_small = [], {json.dumps(H.split_test(t)[0]) for t in p["tests"]}, 0
        for big in [False] * small + [True] * large:
            for _ in range(200):
                args = G(p["id"], r, big)
                key = json.dumps(args)
                if key in seen or not rules_ok(p["id"], args):
                    continue
                got = H.run_one(scope, sp, json.loads(key))
                if p.get("cmp") == "pick":   # several answers are right: list them all, and check the solution's is one
                    ref, got = got, PICK_ANSWER[p["id"]](args)
                    if not H.same("pick", ref, got):
                        raise SystemExit(f"{p['id']}: the reference answer {ref} is not among {got}")
                if sp["kind"] != "design" and sp["sig"].split()[0] == "int" and isinstance(got, int) and not -INT_MAX - 1 <= got <= INT_MAX:
                    continue   # the Java signature returns int: an answer past 32 bits breaks the problem's promise
                seen.add(key)
                tests.append(key + " -> " + json.dumps(got, ensure_ascii=False))
                made_small += not big
                break
            else:
                # a problem whose only input is a small number (n queens, n bracket pairs) runs out of fresh inputs
                if tests:
                    continue
                raise SystemExit(f"{p['id']}: could not make a fresh valid test")
        out[p["id"]] = {"small": made_small, "tests": tests}
    return out


def verify(path, only):
    data = json.loads(Path(path).read_text())
    ps = [p for p in i150.load_all() if not only or p["id"] in only or p["topic"] in only]
    hidden = data["problems"]
    rows, bad = [], []
    copies = []
    for p in ps:
        h = hidden.get(p["id"])
        if not h:
            bad.append(f"{p['id']}: no hidden tests"); continue
        q = dict(p); q["tests"] = h["tests"]; copies.append(q)
        for t in h["tests"]:
            if not rules_ok(p["id"], H.split_test(t)[0]):
                bad.append(f"{p['id']}: a hidden test breaks the problem's rules: {t[:120]}")
            if t in p["tests"]:
                bad.append(f"{p['id']}: a hidden test is also public: {t[:120]}")
    pyb = i150.check_python(copies)
    jb = i150.check_java(copies)
    bad += pyb + (jb if jb is not None else ["javac not found: Java not checked"])
    brute_ok = brute_n = 0
    for q in copies:
        small = q["tests"][:hidden[q["id"]]["small"]]
        m = H.measure(q["help"]["brute"], i150.spec(q), small)
        if m.get("load"):
            bad.append(f"{q['id']}: brute force does not load"); continue
        fin = [t for t, row in zip(small, m["rows"]) if row.get("err") != "did not finish"]
        res = H.run(q["help"]["brute"], i150.spec(q), fin)
        for t, rr in zip(fin, res["results"]):
            brute_n += 1
            if rr["ok"]:
                brute_ok += 1
            else:
                bad.append(f"{q['id']}: brute force disagrees on hidden {t[:120]}: {rr.get('err') or rr.get('got')}")
        rows.append((q["id"], len(q["tests"]), len(fin)))
    total = sum(n for _, n, _ in rows)
    print("\n".join(bad) if bad else f"{len(rows)} problems, {total} hidden tests: every input follows its rules and none is public; "
          f"the Python and Java reference solutions agree with every answer; the brute-force solution agrees on {brute_ok} of the small ones it could finish")
    return rows, bad, brute_ok, brute_n


def main():
    args = sys.argv[1:]
    if not args or args[0] not in ("generate", "verify"):
        raise SystemExit(__doc__)
    if args[0] == "verify":
        _, bad, _, _ = verify(args[1], args[2:])
        sys.exit(1 if bad else 0)
    out = small = large = None
    small, large, only, i = 6, 4, [], 1
    while i < len(args):
        if args[i] == "--out": out = Path(args[i + 1]).resolve(); i += 2
        elif args[i] == "--small": small = int(args[i + 1]); i += 2
        elif args[i] == "--large": large = int(args[i + 1]); i += 2
        else: only.append(args[i]); i += 1
    if not out:
        raise SystemExit("--out is required")
    if ROOT in out.parents or out == ROOT:
        raise SystemExit("refusing to write hidden tests inside the repository: the repository and the site are public")
    ps = [p for p in i150.load_all() if not only or p["id"] in only or p["topic"] in only]
    seed = secrets.randbits(64)
    problems = make(ps, small, large, seed)
    body = {"problems": problems}
    meta = {"generated": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()), "tool": "tools/i150_hidden.py",
            "per_problem": {"small": small, "large": large}, "problems": len(problems),
            "tests": sum(len(v["tests"]) for v in problems.values()),
            "seed_sha256": hashlib.sha256(str(seed).encode()).hexdigest(),
            "note": "Private. Do not commit, publish or build into the site."}
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps({"meta": meta, **body}, ensure_ascii=False, indent=0))
    print(f"wrote {meta['tests']} hidden tests for {meta['problems']} problems to {out}")


if __name__ == "__main__":
    main()
