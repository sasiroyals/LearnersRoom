"""Turn a lesson's program into a flowchart tree, for the lesson player's Flowchart view.

The tree is built from the code's shape (indentation in Python, braces in Java),
and each box keeps the line it came from, so the player can light up the box for
the line that just ran. Box text is the line's pseudocode when the lesson has it.

    {"main": [node, ...], "funcs": [{"name": str, "line": int, "body": [node, ...]}]}

    node = {"t": "stmt", "line": n, "text": str}
         | {"t": "if",   "line": n, "text": str, "then": [...], "else": [...]}
         | {"t": "loop", "line": n, "text": str, "body": [...], "do": bool}
"""
from __future__ import annotations

import re


def build(code: str, lang: str, pseudo: list[str] | None = None) -> dict:
    lines = code.rstrip("\n").split("\n")
    pseudo = pseudo or []

    def text(n: int) -> str:
        p = pseudo[n - 1].strip() if n - 1 < len(pseudo) else ""
        return p or lines[n - 1].strip().lstrip("}").strip().rstrip("{").strip().rstrip(";").rstrip(":").strip()

    return (_python if lang == "py" else _java)(lines, text)


# ---------------- Python: blocks by indentation ----------------
def _python(lines, text):
    items = []
    for i, raw in enumerate(lines, 1):
        s = raw.strip()
        if not s or s.startswith("#"):
            continue
        items.append((len(raw) - len(raw.lstrip()), s, i))
    funcs = []

    def block(k, indent, owner=""):
        out = []
        while k < len(items) and items[k][0] >= indent:
            ind, s, n = items[k]
            if ind > indent:  # a continuation line: belongs to the statement above
                k += 1
                continue
            head = s.split("(")[0].split(":")[0].split()[0] if s.split() else ""
            if s.startswith(("def ", "async def ")):
                name = re.match(r"(?:async )?def (\w+)", s).group(1)
                body, k = block(k + 1, _child(items, k))
                funcs.append({"name": f"{owner}.{name}" if owner else name, "line": n, "body": body})
                if not owner:
                    out.append({"t": "stmt", "line": n, "text": text(n), "def": True})
                continue
            if s.startswith("class "):
                cname = re.match(r"class (\w+)", s).group(1)
                _, k = block(k + 1, _child(items, k), owner=cname)
                out.append({"t": "stmt", "line": n, "text": text(n), "def": True})
                continue
            if head == "if":
                node, k = _py_if(items, k, block, text)
                out.append(node)
                continue
            if head in ("for", "while"):
                body, k = block(k + 1, _child(items, k))
                out.append({"t": "loop", "line": n, "text": text(n), "body": body})
                if k < len(items) and items[k][0] == indent and items[k][1].startswith("else"):
                    eb, k = block(k + 1, _child(items, k))
                    out.extend(eb)
                continue
            if head == "match":
                node, k = _py_match(items, k, block, text)
                out.append(node)
                continue
            if head == "try":
                body, k = block(k + 1, _child(items, k))
                out.append({"t": "stmt", "line": n, "text": text(n)})
                out.extend(body)
                handlers = []
                while k < len(items) and items[k][0] == indent and items[k][1].split()[0].rstrip(":") in ("except", "else", "finally"):
                    _, hs, hn = items[k]
                    hb, k = block(k + 1, _child(items, k))
                    word = hs.split()[0].rstrip(":")
                    if word == "except":
                        handlers.append((hn, hb))
                    else:
                        if handlers:
                            out.append(_chain(handlers, text))
                            handlers = []
                        out.append({"t": "stmt", "line": hn, "text": text(hn)})
                        out.extend(hb)
                if handlers:
                    out.append(_chain(handlers, text))
                continue
            if head == "with":
                body, k = block(k + 1, _child(items, k))
                out.append({"t": "stmt", "line": n, "text": text(n)})
                out.extend(body)
                continue
            out.append({"t": "stmt", "line": n, "text": text(n)})
            k += 1
        return out, k

    main, _ = block(0, items[0][0] if items else 0)
    return {"main": main, "funcs": funcs}


def _child(items, k):
    return items[k + 1][0] if k + 1 < len(items) and items[k + 1][0] > items[k][0] else items[k][0] + 4


def _chain(handlers, text):
    """except blocks as a chain of questions: did this kind of error happen?"""
    node = None
    for hn, hb in reversed(handlers):
        node = {"t": "if", "line": hn, "text": text(hn), "then": hb, "else": [node] if node else []}
    return node


def _py_if(items, k, block, text):
    ind, s, n = items[k]
    then, k = block(k + 1, _child(items, k))
    node = {"t": "if", "line": n, "text": text(n), "then": then, "else": []}
    if k < len(items) and items[k][0] == ind:
        word = items[k][1].split()[0].rstrip(":")
        if word == "elif":
            sub, k = _py_if(items, k, block, text)
            node["else"] = [sub]
        elif word == "else":
            node["else"], k = block(k + 1, _child(items, k))
    return node, k


def _py_match(items, k, block, text):
    ind, s, n = items[k]
    k += 1
    cases = []
    while k < len(items) and items[k][0] > ind and items[k][1].startswith("case"):
        cn = items[k][2]
        body, k = block(k + 1, _child(items, k))
        cases.append((cn, body))
    node = None
    for cn, body in reversed(cases):
        node = {"t": "if", "line": cn, "text": text(cn), "then": body, "else": [node] if node else []}
    return node or {"t": "stmt", "line": n, "text": text(n)}, k


# ---------------- Java: blocks by braces ----------------
CONTROL = re.compile(r"^(if|for|while|do|switch|try|catch|finally|else)\b")


def _java(lines, text):
    rows = []  # (line number, leading closes, header text, opens a block)
    for i, raw in enumerate(lines, 1):
        s = raw.strip()
        if not s or s.startswith("//") or s.startswith("/*") or s.startswith("*"):
            continue
        closes = 0
        while s.startswith("}"):
            closes += 1
            s = s[1:].strip()
        opens = s.endswith("{")
        if s.endswith("{") and s.count("{") > 1 and "}" in s:  # e.g. an array literal then a block: rare
            opens = True
        rows.append((i, closes, s.rstrip("{").strip(), opens))
    funcs = []
    pos = 0

    def take_block():
        """Read statements until the '}' that closes this block. Returns (nodes, header text after that '}')."""
        nonlocal pos
        out = []
        while pos < len(rows):
            n, closes, s, opens = rows[pos]
            if closes:
                rows[pos] = (n, closes - 1, s, opens)
                if closes - 1 == 0 and not s:
                    pos += 1
                return out
            if not s:
                pos += 1
                continue
            out.extend(statement())
        return out

    def statement():
        nonlocal pos
        n, _, s, opens = rows[pos]
        pos += 1
        word = CONTROL.match(s)
        word = word.group(1) if word else ""
        if opens and re.match(r"^(public |private |protected |static |final |abstract |sealed )*(class|interface|enum|record)\b", s):
            owner = re.search(r"(class|interface|enum|record)\s+(\w+)", s).group(2)
            members(owner)
            return []
        if word == "if":
            return [if_chain(n, s)]
        if word in ("for", "while"):
            if opens:
                body = take_block()
                after()
                return [{"t": "loop", "line": n, "text": text(n), "body": body}]
            return [{"t": "loop", "line": n, "text": text(n), "body": []}]
        if word == "do":
            body = take_block()
            wn, _, ws, _ = rows[pos - 1] if pos - 1 < len(rows) else (n, 0, "", False)
            # the closing line reads "} while (cond);"
            tail = rows[pos] if pos < len(rows) else None
            if tail and tail[2].startswith("while"):
                pos += 1
                return [{"t": "loop", "line": tail[0], "text": text(tail[0]), "body": body, "do": True}]
            return [{"t": "loop", "line": n, "text": text(n), "body": body, "do": True}]
        if word == "switch":
            return [switch(n)]
        if word == "try":
            body = take_block()
            out = [{"t": "stmt", "line": n, "text": text(n)}] + body
            handlers = []
            while pos < len(rows) and rows[pos][2].startswith(("catch", "finally")):
                hn, _, hs, _ = rows[pos]
                pos += 1
                hb = take_block()
                if hs.startswith("catch"):
                    handlers.append((hn, hb))
                else:
                    if handlers:
                        out.append(_chain(handlers, text))
                        handlers = []
                    out.append({"t": "stmt", "line": hn, "text": text(hn)})
                    out.extend(hb)
            if handlers:
                out.append(_chain(handlers, text))
            after()
            return out
        if opens:  # a lone block or a lambda body: read it as plain statements
            inner = take_block()
            after()
            return [{"t": "stmt", "line": n, "text": text(n)}] + inner
        return [{"t": "stmt", "line": n, "text": text(n)}]

    def after():
        """Skip a bare '}' row left over after a block closed."""
        nonlocal pos
        if pos < len(rows) and rows[pos][1] == 0 and not rows[pos][2]:
            pos += 1

    def if_chain(n, s):
        then = take_block()
        node = {"t": "if", "line": n, "text": text(n), "then": then, "else": []}
        if pos < len(rows) and rows[pos][1] == 0 and rows[pos][2].startswith("else"):
            en, _, es, _ = rows[pos]
            take_else(node, en, es)
        else:
            after()
        return node

    def take_else(node, en, es):
        nonlocal pos
        pos += 1
        if es.startswith("else if"):
            node["else"] = [if_chain(en, es)]
        else:
            node["else"] = take_block()
            after()

    def switch(n):
        nonlocal pos
        cases = []
        cur = None
        while pos < len(rows):
            cn, closes, cs, opens = rows[pos]
            if closes:
                rows[pos] = (cn, closes - 1, cs, opens)
                if closes - 1 == 0 and not cs:
                    pos += 1
                break
            if cs.startswith(("case ", "default")):
                cur = (cn, [])
                cases.append(cur)
                pos += 1
                rest = re.split(r"->|:", cs, maxsplit=1)
                if len(rest) > 1 and rest[1].strip() and rest[1].strip() != "{":
                    cur[1].append({"t": "stmt", "line": cn, "text": rest[1].strip().rstrip(";")})
                if opens:
                    cur[1].extend(take_block())
                continue
            stmts = statement()
            if cur:
                cur[1].extend(stmts)
        node = None
        for cn, body in reversed(cases):
            node = {"t": "if", "line": cn, "text": text(cn), "then": body, "else": [node] if node else []}
        return {"t": "stmt", "line": n, "text": text(n)} if node is None else {**node, "switch": n}

    def members(owner):
        nonlocal pos
        while pos < len(rows):
            n, closes, s, opens = rows[pos]
            if closes:
                rows[pos] = (n, closes - 1, s, opens)
                if closes - 1 == 0 and not s:
                    pos += 1
                return
            pos += 1
            if opens and re.match(r"^(public |private |protected |static |final |abstract |sealed )*(class|interface|enum|record)\b", s):
                members(re.search(r"(class|interface|enum|record)\s+(\w+)", s).group(2))
                continue
            if opens and "(" in s and not CONTROL.match(s) and "=" not in s.split("(")[0]:
                m = re.search(r"(\w+)\s*\(", s)
                name = m.group(1) if m else "method"
                body = take_block()
                label = "main" if name == "main" else (f"new {owner}" if name == owner else f"{owner}.{name}")
                funcs.append({"name": label, "line": n, "body": body})
            elif opens:  # an enum body, a static block or an array initialiser on many lines
                take_block()

    while pos < len(rows):
        n, closes, s, opens = rows[pos]
        if closes:
            pos += 1
            continue
        statement()
    main = next((f for f in funcs if f["name"] == "main"), None)
    others = [f for f in funcs if f is not main]
    return {"main": main["body"] if main else [], "funcs": others}


if __name__ == "__main__":
    import json
    import sys
    lang = sys.argv[1]
    print(json.dumps(build(open(sys.argv[2]).read(), lang), indent=1))
