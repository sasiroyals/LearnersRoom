"""Record what a Python program does, one line at a time, for the lesson player.

    python tools/trace_py.py file.py        prints the trace as JSON

The trace is a list of steps. Each step says which line just ran (`line`),
which line runs next (`next`), and the state after it: the call frames with
their names, the objects those names point at, and everything printed so far.

Values are either drawn inline (`{"p": "7"}`, numbers, text, True, None) or
point at an object (`{"r": 3}`) kept in `heap`, keyed by a small stable number.
"""
from __future__ import annotations

import io
import re
import json
import os
import shutil
import tempfile
import sys
import types

INLINE = (int, float, str, bool, type(None), complex)
MAX_STEPS = 400


class Tracer:
    def __init__(self, code: str, stdin: str | None = None):
        self.code = code
        self.stdin = stdin
        self.steps: list[dict] = []
        self.ids: dict[int, int] = {}
        self.keep: list[object] = []  # holds traced objects so ids are never reused
        self.out = io.StringIO()
        self.pending: dict | None = None  # the line now running, with its frame stack
        self.user_frames: set = set()

    # ---- values ----
    def ref(self, obj) -> int:
        k = id(obj)
        if k not in self.ids:
            self.ids[k] = len(self.ids) + 1
            self.keep.append(obj)
        return self.ids[k]

    def val(self, v, heap: dict, depth=0):
        if isinstance(v, bool) or v is None or isinstance(v, (int, float, complex)):
            return {"p": repr(v)}
        if isinstance(v, str):
            return {"p": repr(v)}
        r = self.ref(v)
        if r not in heap and depth < 8:
            heap[r] = None  # placeholder stops cycles
            heap[r] = self.obj(v, heap, depth + 1)
        return {"r": r}

    def obj(self, v, heap, depth):
        if type(v).__name__ == "deque":
            return {"t": "list", "cls": "deque", "items": [self.val(x, heap, depth) for x in v]}
        if isinstance(v, list):
            return {"t": "list", "items": [self.val(x, heap, depth) for x in v]}
        if isinstance(v, tuple):
            return {"t": "tuple", "items": [self.val(x, heap, depth) for x in v]}
        if isinstance(v, (set, frozenset)):
            return {"t": "set", "items": [self.val(x, heap, depth) for x in sorted(v, key=repr)]}
        if isinstance(v, dict):
            return {"t": "dict", "entries": [[self.val(k, heap, depth), self.val(x, heap, depth)] for k, x in v.items()]}
        if isinstance(v, types.FunctionType):
            out = {"t": "func", "name": v.__name__}
            if v.__closure__:  # a closure: show the outer values it remembers
                out["fields"] = [[n, self.val(c.cell_contents, heap, depth)] for n, c in zip(v.__code__.co_freevars, v.__closure__)
                                 if n != v.__name__ and not isinstance(c.cell_contents, type)]
            return out
        if isinstance(v, type):
            fields = [[k, self.val(x, heap, depth)] for k, x in vars(v).items()
                      if not k.startswith("__") and not k.startswith("_abc") and not isinstance(x, (types.FunctionType, staticmethod, classmethod, property))]
            methods = [k for k, x in vars(v).items() if isinstance(x, types.FunctionType) and k != "__replace__"]
            base = v.__bases__[0].__name__ if v.__bases__ and v.__bases__[0] is not object else None
            return {"t": "class", "name": v.__name__, "fields": fields, "methods": methods, "base": base}
        if isinstance(v, types.ModuleType):
            return {"t": "other", "text": f"module {v.__name__}"}
        if isinstance(v, io.IOBase) and hasattr(v, "mode"):
            return {"t": "other", "text": f"file {v.name!r}, " + ("closed" if v.closed else f"open to {'write' if 'w' in v.mode or 'a' in v.mode else 'read'}")}
        if isinstance(v, (types.GeneratorType,)):
            return {"t": "gen", "name": v.__name__}
        if hasattr(v, "__dict__") or hasattr(type(v), "__slots__"):
            d = dict(getattr(v, "__dict__", {}))
            for s in getattr(type(v), "__slots__", ()):
                if hasattr(v, s):
                    d[s] = getattr(v, s)
            return {"t": "obj", "cls": type(v).__name__, "fields": [[k, self.val(x, heap, depth)] for k, x in d.items()]}
        if type(v).__name__.endswith("_iterator"):  # iter(list), iter(str)...: what it walks over and where it is
            try:
                _, (seq,), at = v.__reduce__()
                return {"t": "obj", "cls": "iterator", "fields": [["over", self.val(seq, heap, depth)], ["next index", self.val(at, heap, depth)]]}
            except Exception:
                pass
        return {"t": "other", "text": re.sub(r" (object )?at 0x[0-9a-f]+", "", repr(v))[:40]}

    @staticmethod
    def imported(v) -> bool:
        """Classes and functions brought in with import are tools, not the lesson's data: keep them off the stage."""
        return isinstance(v, (type, types.FunctionType, types.BuiltinFunctionType)) and getattr(v, "__module__", "__main__") != "__main__"

    # ---- state ----
    def snapshot(self, frame, ret=None):
        stack = []
        f = frame
        while f is not None:
            if f in self.user_frames:
                stack.append(f)
            f = f.f_back
        stack.reverse()
        heap: dict = {}
        frames = []
        for f in stack:
            name = "global" if f.f_code.co_name == "<module>" else f.f_code.co_name
            names = [(k, v) for k, v in f.f_locals.items() if not (k.startswith("__") and k.endswith("__"))]
            if name == "global":
                names = [(k, v) for k, v in names if k not in ("print", "input") and not self.imported(v)]
            frames.append({"name": name, "vars": [[k, self.val(v, heap)] for k, v in names]})
        if ret is not None:
            frames[-1]["ret"] = self.val(ret[0], heap)
        return {"frames": frames, "heap": {str(k): v for k, v in heap.items()}, "out": self.out.getvalue()}

    def emit(self, line, nxt, frame, ev="line", ret=None):
        st = self.snapshot(frame, ret)
        st.update(line=line, next=nxt, ev=ev)
        self.steps.append(st)
        if len(self.steps) > MAX_STEPS:
            raise RuntimeError("too many steps")

    def trace(self, frame, event, arg):
        if frame.f_code.co_filename != "<lesson>":
            return None
        if event == "call":
            name = frame.f_code.co_name
            back = frame.f_back
            if back is not None and back.f_code.co_filename == "<lesson>":
                src = self.src[back.f_lineno - 1].lstrip()
                if src.startswith("class ") and name != "<module>":
                    return None  # a class body: its result appears as the class object
            if name.startswith("<") and name != "<module>":
                return None  # comprehensions and generator expressions run as one step
            self.user_frames.add(frame)
            if frame.f_code.co_name != "<module>" and self.steps is not None and frame.f_back in self.user_frames:
                # the caller's line is still running; show the new frame arriving
                self.emit(frame.f_back.f_lineno, frame.f_lineno, frame, ev="call")
            self.pending = None
            return self.trace
        if event == "line":
            caught = frame in self.raising
            self.raising.discard(frame)
            last = self.last_line.get(frame)
            if last == frame.f_lineno and not caught:
                return self.trace  # an inlined comprehension going round: the whole line is one step
            if last is not None:
                self.emit(last, frame.f_lineno, frame)
                if caught:  # an exception happened on that line and an except block took it
                    self.steps[-1]["caught"] = self.error
            self.last_line[frame] = frame.f_lineno
            return self.trace
        if event == "return":
            last = self.last_line.pop(frame, None)
            if frame in self.raising:  # an error is leaving this frame: the error step says so
                if frame.f_code.co_name != "<module>":  # show the error passing through, then the frame dropping
                    back = frame.f_back
                    self.emit(last or frame.f_lineno, back.f_lineno if back else None, frame)
                    self.steps[-1]["raised"] = self.error
                self.raising.discard(frame)
                self.user_frames.discard(frame)
                return self.trace
            if frame.f_code.co_name == "<module>":
                if last is not None:
                    self.emit(last, None, frame, ev="end")
            else:
                back = frame.f_back
                self.emit(last or frame.f_lineno, back.f_lineno if back else None, frame, ev="return", ret=(arg,))
            self.user_frames.discard(frame)
            return self.trace
        if event == "exception":
            exc, value, _ = arg
            self.error = f"{exc.__name__}: {value}"
            if not self.raising:  # where the error started (the innermost frame)
                self.error_line = frame.f_lineno
            self.raising.add(frame)
            return self.trace
        return self.trace

    def run(self):
        self.last_line = {}
        self.raising = set()
        self.src = self.code.split("\n")
        self.error = None
        g = {"__name__": "__main__"}
        if self.stdin is not None:
            typed = iter(self.stdin.split("\n"))

            def fake_input(prompt=""):  # what the student "types" is shown after the prompt, like a terminal
                value = next(typed)
                self.out.write(str(prompt) + value + "\n")
                return value
            g["input"] = fake_input
        compiled = compile(self.code, "<lesson>", "exec")
        old, cwd = sys.stdout, os.getcwd()
        work = tempfile.mkdtemp()  # file lessons write here, never into the repository
        os.chdir(work)
        sys.stdout = self.out
        sys.settrace(self.trace)
        try:
            exec(compiled, g)
            self.error = None
        except Exception as e:  # the lesson may end with an error on purpose
            self.error = f"{type(e).__name__}: {e}"
            last = {k: v for k, v in (self.steps[-1] if self.steps else {"frames": [], "heap": {}}).items() if k not in ("raised", "caught")}
            last["frames"] = last["frames"][:1]  # every function frame has been left; only the program's is shown
            self.steps.append({**last,
                               "line": self.error_line, "next": None, "ev": "error", "error": self.error,
                               "out": self.out.getvalue()})
        finally:
            sys.settrace(None)
            sys.stdout = old
            os.chdir(cwd)
            shutil.rmtree(work, ignore_errors=True)
        return self.steps


def trace(code: str, stdin: str | None = None) -> list[dict]:
    return Tracer(code, stdin).run()


if __name__ == "__main__":
    print(json.dumps(trace(open(sys.argv[1]).read()), indent=1))
