// src/js/04r-runframe.js
import { LR_RUN } from "lr-shell";
import { lrGet } from "lr-shell";
import { lrWho } from "lr-shell";

// src/js/gen/shims.js
var SHIMS = { "src/lib/abc.py": `def abstractmethod(f):
    f.__isabstractmethod__ = True
    return f

class ABC:
    def __new__(cls, *args, **kwargs):
        missing = []
        for k in dir(cls):
            v = getattr(cls, k, None)
            if getattr(v, '__isabstractmethod__', False):
                missing.append(k)
        if missing:
            raise TypeError("Can't instantiate abstract class " + cls.__name__ + " with abstract method " + ', '.join(sorted(missing)))
        return object.__new__(cls)
`, "src/lib/contextlib.py": "class _GeneratorCM:\n    def __init__(self, gen):\n        self.gen = gen\n    def __enter__(self):\n        return next(self.gen)\n    def __exit__(self, t, v, tb):\n        try:\n            next(self.gen)\n        except StopIteration:\n            pass\n        return False\n\ndef contextmanager(fn):\n    def helper(*args, **kwargs):\n        return _GeneratorCM(fn(*args, **kwargs))\n    return helper\n", "src/lib/dataclasses.py": `def _fields_of(cls):
    found = []
    for k in list(cls.__dict__.keys()):
        if k.startswith('_dc_'):
            found.append(k)
    found.sort()
    out = []
    for k in found:
        name = k[8:]
        out.append((name, cls.__dict__[k]))
        delattr(cls, k)
    return out

def dataclass(cls=None, frozen=False):
    def wrap(cls):
        fields = _fields_of(cls)
        names = [n for n, d in fields]
        defaults = {}
        for n, d in fields:
            if d != '__DC_MISSING__':
                defaults[n] = d
        def __init__(self, *args, **kwargs):
            if len(args) > len(names):
                raise TypeError('__init__() takes ' + str(len(names)) + ' positional arguments but ' + str(len(args)) + ' were given')
            for i in range(len(names)):
                n = names[i]
                if i < len(args):
                    v = args[i]
                elif n in kwargs:
                    v = kwargs[n]
                elif n in defaults:
                    v = defaults[n]
                else:
                    raise TypeError("__init__() missing required argument: '" + n + "'")
                object.__setattr__(self, n, v)
        def __repr__(self):
            return cls.__name__ + '(' + ', '.join([n + '=' + repr(getattr(self, n)) for n in names]) + ')'
        def __eq__(self, other):
            if other.__class__ is not self.__class__:
                return NotImplemented
            return [getattr(self, n) for n in names] == [getattr(other, n) for n in names]
        cls.__init__ = __init__
        cls.__repr__ = __repr__
        cls.__eq__ = __eq__
        if frozen:
            def __setattr__(self, n, v):
                raise AttributeError("cannot assign to field '" + n + "'")
            cls.__setattr__ = __setattr__
        return cls
    if cls is None:
        return wrap
    return wrap(cls)
`, "src/lib/functools.py": "def wraps(wrapped):\n    def deco(f):\n        f.__name__ = wrapped.__name__\n        f.__doc__ = wrapped.__doc__\n        f.__wrapped__ = wrapped\n        return f\n    return deco\n\ndef reduce(fn, items, *start):\n    it = iter(items)\n    acc = start[0] if start else next(it)\n    for x in it:\n        acc = fn(acc, x)\n    return acc\n", "src/lib/heapq.py": '"""heapq for the in-browser runner (Skulpt ships it unimplemented).\nA min-heap kept in a plain list: heap[0] is always the smallest item."""\n\n\ndef _up(heap, i):\n    item = heap[i]\n    while i > 0:\n        parent = (i - 1) // 2\n        if item < heap[parent]:\n            heap[i] = heap[parent]\n            i = parent\n        else:\n            break\n    heap[i] = item\n\n\ndef _down(heap, i):\n    n = len(heap)\n    item = heap[i]\n    while True:\n        child = 2 * i + 1\n        if child >= n:\n            break\n        if child + 1 < n and heap[child + 1] < heap[child]:\n            child += 1\n        if heap[child] < item:\n            heap[i] = heap[child]\n            i = child\n        else:\n            break\n    heap[i] = item\n\n\ndef heappush(heap, item):\n    heap.append(item)\n    _up(heap, len(heap) - 1)\n\n\ndef heappop(heap):\n    last = heap.pop()\n    if not heap:\n        return last\n    top = heap[0]\n    heap[0] = last\n    _down(heap, 0)\n    return top\n\n\ndef heapify(x):\n    for i in range(len(x) // 2 - 1, -1, -1):\n        _down(x, i)\n\n\ndef heapreplace(heap, item):\n    top = heap[0]\n    heap[0] = item\n    _down(heap, 0)\n    return top\n\n\ndef heappushpop(heap, item):\n    if heap and heap[0] < item:\n        item, heap[0] = heap[0], item\n        _down(heap, 0)\n    return item\n\n\ndef nsmallest(n, iterable, key=None):\n    return sorted(iterable, key=key)[:n]\n\n\ndef nlargest(n, iterable, key=None):\n    return sorted(iterable, key=key, reverse=True)[:n]\n', "src/lib/memfs.py": `_files = {}

class TextFile:
    def __init__(self, name, mode):
        self.name = name
        self.mode = mode
        self.closed = False
        self._pos = 0
        if 'w' in mode:
            _files[name] = ''
        elif 'a' in mode:
            _files[name] = _files.get(name, '')
        elif name not in _files:
            raise IOError("No such file or directory: '" + name + "'")
    def _check(self):
        if self.closed:
            raise ValueError('I/O operation on closed file.')
    def write(self, s):
        self._check()
        _files[self.name] = _files[self.name] + s
        return len(s)
    def read(self):
        self._check()
        data = _files[self.name][self._pos:]
        self._pos = len(_files[self.name])
        return data
    def readlines(self):
        return self.read().splitlines(True)
    def __iter__(self):
        return iter(self.readlines())
    def close(self):
        self.closed = True
    def __enter__(self):
        return self
    def __exit__(self, t, v, tb):
        self.close()
        return False

def open(name, mode='r'):
    return TextFile(name, mode)
`, "src/lib/typing.py": "class Protocol:\n    pass\n\ndef runtime_checkable(cls):\n    return cls\n\nAny = object\n" };

// src/js/04r-runframe.js
var PY_SRI = {
  "assets/vendor/skulpt-1.2.0/skulpt.min.js": "sha384-xKdsXwmsmIOznHB5nMknv/xlle/iCeNcEabalNUx5oSJIBHdxM1Qfnb50Y/w1zRU",
  "assets/vendor/skulpt-1.2.0/skulpt-stdlib.js": "sha384-b3ccRbwiT8uaTe6Waa6GHLF96Yp3wDxTEVKf885pMqeZUqj4hG2zY3rwMD7WmX1g",
  "assets/vendor/pyodide-0.29.5/pyodide.js": "sha384-VR47TfKeAmT7vMej7bwOVg0tHTQLLGMSIpsXtFMCZG5OpKZSIXoSLtGY//qHcxc6",
  "assets/vendor/pyodide-0.29.5/pyodide.asm.js": "sha384-8mBRd9rjeP9blbPmWuCum2qq484+GPVFDSaebLOh+ryUrQZz9SJ4v2dh4STKX9Jo",
  "assets/vendor/pyodide-0.29.5/pyodide.asm.wasm": "sha384-8LoW84uYNGn2avpfQNVvzVXqylKrFwJgbBNJ87g6D5Ud+8bzAJzOV38jQkOpVBq7",
  "assets/vendor/pyodide-0.29.5/python_stdlib.zip": "sha384-qFTVfVvRHvt1V/9yXR9tJ0uAKF7men+qhxh13+YPQPYWYMAq4dKaaL6N+/DIo4gR",
  "assets/vendor/pyodide-0.29.5/pyodide-lock.json": "sha384-xDHcZeNLjl7+brzrlYDRbrxe3I9kROtVuWNljcqvsUtLl47M+jg2UGQ13S7KV5Xc"
};
var SK = ["assets/vendor/skulpt-1.2.0/skulpt.min.js", "assets/vendor/skulpt-1.2.0/skulpt-stdlib.js"];
var PYO = "assets/vendor/pyodide-0.29.5/";
var PYO_TYPE = {
  "pyodide.js": "text/javascript",
  "pyodide.asm.js": "text/javascript",
  "pyodide.asm.wasm": "application/wasm",
  "python_stdlib.zip": "application/zip",
  "pyodide-lock.json": "application/json"
};
var PY_LIMITS = { boot: 3e4, judgeBoot: 12e4, trace: 3e4, run: 12e3, reply: 32e6 };
var rf = {
  el: null,
  win: null,
  up: null,
  ready: false,
  gen: 0,
  seq: 0,
  jobs: /* @__PURE__ */ new Map(),
  chain: Promise.resolve(),
  who: null,
  judge: null,
  judgeFiles: 0,
  boot: null,
  resets: 0
};
var files = {};
function checked(p, sri) {
  return files[p] = files[p] || lrGet(p, sri).catch((e) => {
    delete files[p];
    throw e;
  });
}
var textOf = (p, sri) => checked(p, sri).then((b) => new TextDecoder().decode(b));
var pyReady = () => rf.ready;
var post = (m) => rf.win && rf.win.postMessage(Object.assign({ lr: "run", v: 1 }, m), "*");
function pyStart() {
  if (rf.up && rf.who !== lrWho) pyReset("learner");
  if (rf.up) return rf.up;
  if (!LR_RUN) return Promise.reject(new Error("The Python runner is missing from this copy of the site. Reload the page."));
  const gen = ++rf.gen;
  rf.who = lrWho;
  rf.up = new Promise((ok, no) => {
    const f = document.createElement("iframe");
    f.setAttribute("sandbox", "allow-scripts");
    f.setAttribute("referrerpolicy", "no-referrer");
    f.setAttribute("aria-hidden", "true");
    f.tabIndex = -1;
    f.title = "Python runner";
    f.className = "lr-runframe";
    f.style.cssText = "position:fixed;left:-20px;top:-20px;width:1px;height:1px;border:0;opacity:0;pointer-events:none";
    let loads = 0;
    f.addEventListener("load", () => {
      if (++loads > 1) {
        if (rf.gen === gen) pyReset("navigated");
        return;
      }
      setTimeout(() => {
        if (rf.gen === gen && rf.boot && !rf.boot.hello) fail(new Error("The Python runner was blocked from opening. Reload the page; if it keeps happening, tell us."));
      }, 3e3);
    });
    const timer = setTimeout(() => fail(new Error("The Python runner did not start. Reload the page and try again.")), PY_LIMITS.boot);
    function fail(e) {
      clearTimeout(timer);
      if (rf.gen === gen) pyReset("boot");
      no(e);
    }
    rf.boot = {
      gen,
      hello: false,
      async onHello() {
        try {
          const code = await Promise.all([textOf(SK[0], PY_SRI[SK[0]]), textOf(SK[1], PY_SRI[SK[1]]), textOf(LR_RUN.engine, LR_RUN.sri)]);
          if (rf.gen === gen) post({ kind: "boot", code, shims: SHIMS });
        } catch (e) {
          fail(e);
        }
      },
      onReady() {
        clearTimeout(timer);
        rf.ready = true;
        ok();
      },
      onFail(msg) {
        fail(new Error("The Python runner could not start: " + msg));
      }
    };
    f.src = new URL(LR_RUN.frame, document.baseURI).href;
    rf.el = f;
    document.body.appendChild(f);
    rf.win = f.contentWindow;
  });
  rf.up.catch(() => {
  });
  return rf.up;
}
function pyReset(reason) {
  rf.gen++;
  rf.resets++;
  if (rf.el) rf.el.remove();
  rf.el = rf.win = rf.up = rf.boot = null;
  rf.ready = false;
  rf.judgeFiles = 0;
  const jobs = [...rf.jobs.values()];
  rf.jobs.clear();
  jobs.forEach((J) => J.end(reason || "reset"));
  if (rf.judge) {
    const j = rf.judge;
    rf.judge = null;
    j.no(new Error("Python stopped."));
  }
}
var pyCancel = () => pyReset("cancel");
var isStr = (v, max) => typeof v === "string" && v.length <= max;
var isNum = (v) => typeof v === "number" && Number.isFinite(v);
var lineOf = (v) => isNum(v) && v >= 0 && v < 1e7 ? Math.floor(v) : null;
function bad(why) {
  const e = new Error("The Python runner sent back something unexpected (" + why + "), so it was ignored.");
  e.lrBad = true;
  return e;
}
function cleanVal(v) {
  if (v === null || v === void 0) return null;
  if (typeof v !== "object") throw bad("value");
  if ("r" in v) {
    if (!isNum(v.r)) throw bad("ref");
    return { r: v.r };
  }
  if (!isStr(v.p, 400)) throw bad("value text");
  const o = { p: v.p };
  if (v.t !== void 0) {
    if (!isStr(v.t, 80)) throw bad("type");
    o.t = v.t;
  }
  if (v.fn) o.fn = 1;
  return o;
}
var cleanPairs = (a, max) => {
  if (!Array.isArray(a) || a.length > max) throw bad("entries");
  return a.map((e) => {
    if (!Array.isArray(e) || e.length !== 2 || !isStr(e[0], 400)) throw bad("entry");
    return [e[0], cleanVal(e[1])];
  });
};
var HEAP_KINDS = /* @__PURE__ */ new Set(["class", "obj", "list", "tuple", "dict", "set"]);
function cleanStep(s) {
  if (!s || typeof s !== "object" || !Array.isArray(s.frames) || s.frames.length > 400 || !s.heap || typeof s.heap !== "object") throw bad("step");
  const frames = s.frames.map((f) => {
    if (!f || !isStr(f.name, 400)) throw bad("frame");
    const o2 = { name: f.name, vars: cleanPairs(f.vars, 5e3), line: lineOf(f.line) };
    if (f.fn !== void 0) {
      if (!isStr(f.fn, 400)) throw bad("frame name");
      o2.fn = f.fn;
    }
    return o2;
  });
  const heap = {}, keys = Object.keys(s.heap);
  if (keys.length > 2e4) throw bad("heap");
  keys.forEach((k) => {
    const h = s.heap[k];
    if (!/^\d{1,7}$/.test(k) || !h || h.id !== +k || !isStr(h.label, 400) || !HEAP_KINDS.has(h.kind)) throw bad("object");
    const o2 = { id: h.id, label: h.label, kind: h.kind };
    if (h.name !== void 0) {
      if (!isStr(h.name, 400)) throw bad("class name");
      o2.name = h.name;
    }
    if (h.cname !== void 0) {
      if (!isStr(h.cname, 400)) throw bad("class name");
      o2.cname = h.cname;
    }
    if (h.items !== void 0) {
      if (!Array.isArray(h.items) || h.items.length > 1e5) throw bad("items");
      o2.items = h.items.map(cleanVal);
    }
    if (h.entries !== void 0) o2.entries = cleanPairs(h.entries, 1e5);
    if (h.cls !== void 0) o2.cls = cleanVal(h.cls);
    if (h.base !== void 0) o2.base = cleanVal(h.base);
    heap[k] = o2;
  });
  const o = { frames, heap, out: isStr(s.out, 1e6) ? s.out : "", line: lineOf(s.line) };
  if (s.done) o.done = true;
  if (s.error !== void 0) {
    if (!isStr(s.error, 2e4)) throw bad("error");
    o.error = s.error;
  }
  if (s.errorType !== void 0) {
    if (!(s.errorType === null || isStr(s.errorType, 80))) throw bad("error type");
    o.errorType = s.errorType;
  }
  return o;
}
function pyCleanTrace(res, code) {
  if (!res || !Array.isArray(res.steps) || res.steps.length < 1 || res.steps.length > 602) throw bad("recording");
  return { steps: res.steps.map(cleanStep), src: String(code).split("\n") };
}
function pyCleanRun(res) {
  if (!res || typeof res !== "object" || !isStr(res.out, 2e5)) throw bad("run");
  const o = { out: res.out };
  if (res.error !== void 0) {
    if (!isStr(res.error, 2e4) || !(res.errorType === void 0 || res.errorType === null || isStr(res.errorType, 80))) throw bad("error");
    o.error = res.error;
    o.errorType = res.errorType || "Error";
    o.line = lineOf(res.line);
    o.lines = Array.isArray(res.lines) ? res.lines.slice(0, 1e3).map(lineOf) : [];
  }
  return o;
}
function pyPlain(x) {
  let t;
  try {
    t = JSON.stringify(x);
  } catch (e) {
    throw bad("judge data");
  }
  if (t === void 0 || t.length > PY_LIMITS.reply) throw bad("judge data");
  return JSON.parse(t);
}
var KINDS = /* @__PURE__ */ new Set(["hello", "ready", "fail", "result", "judge-ready", "judge-fail", "judge-one", "judge-done"]);
function pyOnMessage(e) {
  if (!rf.win || e.source !== rf.win || e.origin !== "null") return;
  const m = e.data;
  if (!m || typeof m !== "object" || m.lr !== "run" || m.v !== 1 || !KINDS.has(m.kind)) return;
  const B = rf.boot;
  if (m.kind === "hello") {
    if (B && !B.hello) {
      B.hello = true;
      B.onHello();
    }
    return;
  }
  if (m.kind === "ready") {
    if (B && B.hello && !rf.ready) B.onReady();
    return;
  }
  if (m.kind === "fail") {
    if (B && !rf.ready) B.onFail(isStr(m.msg, 2e3) ? m.msg : "unknown error");
    return;
  }
  if (m.kind === "judge-ready" || m.kind === "judge-fail") {
    const j = rf.judge;
    if (!j || j.state !== "starting") return;
    if (m.kind === "judge-ready") {
      j.state = "ready";
      j.ok(isStr(m.version, 40) ? m.version : "");
    } else {
      rf.judge = null;
      j.no(new Error("Python could not start: " + (isStr(m.msg, 2e3) ? m.msg : "unknown error")));
    }
    return;
  }
  if (typeof m.id !== "number") return;
  const J = rf.jobs.get(m.id);
  if (!J || m.kind === "result" !== (J.kind === "trace" || J.kind === "run")) return;
  if (J.who !== lrWho) {
    rf.jobs.delete(m.id);
    J.stale();
    return;
  }
  try {
    if (m.kind === "result") {
      rf.jobs.delete(m.id);
      if (m.error !== void 0) return J.no(new Error(isStr(m.error, 2e3) ? m.error : "Python failed."));
      J.ok(J.kind === "trace" ? pyCleanTrace(m.res, J.code) : pyCleanRun(m.res));
    } else if (m.kind === "judge-one") J.one(pyPlain(m.data));
    else {
      rf.jobs.delete(m.id);
      J.ok(pyPlain(m.data));
    }
  } catch (err) {
    rf.jobs.delete(m.id);
    pyReset("bad");
    J.no(err);
  }
}
addEventListener("message", pyOnMessage);
var failRun = (msg, type) => ({ out: "", error: msg, errorType: type, line: null, lines: [] });
var failTrace = (code, msg, type) => ({ steps: [{ frames: [], heap: {}, out: "", error: msg, errorType: type, line: null }], src: String(code).split("\n") });
var TOO_LONG = "Took too long. A loop may never end.";
function serial(f) {
  const r = rf.chain.then(f, f);
  rf.chain = r.catch(() => {
  });
  return r;
}
function skJob(kind, code, inputs) {
  return serial(async () => {
    await pyStart();
    const id = ++rf.seq, who = rf.who;
    return new Promise((ok, no) => {
      const timer = setTimeout(() => {
        if (rf.jobs.has(id)) pyReset("timeout");
      }, kind === "trace" ? PY_LIMITS.trace : PY_LIMITS.run);
      const done = (f) => (v) => {
        clearTimeout(timer);
        f(v);
      };
      rf.jobs.set(id, {
        kind,
        who,
        code,
        ok: done(ok),
        no: done(no),
        stale: done(() => no(new Error("Another learner signed in on this device while this ran, so the result was not kept."))),
        end: done((reason) => reason === "learner" ? no(new Error("Another learner signed in on this device while this ran, so the result was not kept.")) : ok(kind === "trace" ? failTrace(code, reason === "cancel" ? "Stopped." : TOO_LONG, reason === "cancel" ? "Cancelled" : "TimeLimitError") : failRun(reason === "cancel" ? "Stopped." : TOO_LONG, reason === "cancel" ? "Cancelled" : "TimeLimitError")))
      });
      post({ kind, id, code, inputs: inputs || [] });
    });
  });
}
var pyTrace = (code, inputs) => skJob("trace", String(code), (inputs || []).map(String));
var pyRun = (code) => skJob("run", String(code));
function pyJudgeStart(harness) {
  if (rf.judge) return rf.judge.p;
  const j = { state: "starting" };
  j.p = new Promise((ok, no) => {
    j.ok = ok;
    j.no = no;
  });
  rf.judge = j;
  const timer = setTimeout(() => {
    if (rf.judge === j && j.state === "starting") {
      pyJudgeStop();
      j.no(new Error("Python took too long to download. Check your connection and try again."));
    }
  }, PY_LIMITS.judgeBoot);
  j.p.then(() => clearTimeout(timer), () => clearTimeout(timer));
  (async () => {
    await pyStart();
    if (rf.judge !== j) return;
    if (rf.judgeFiles !== rf.gen) {
      const blobs = {};
      await Promise.all(Object.keys(PYO_TYPE).map(async (n) => {
        blobs[n] = new Blob([await checked(PYO + n, PY_SRI[PYO + n])], { type: PYO_TYPE[n] });
      }));
      if (rf.judge !== j) return;
      rf.judgeFiles = rf.gen;
      post({ kind: "judge-init", files: blobs, harness: String(harness) });
    } else post({ kind: "judge-start" });
  })().catch((e) => {
    if (rf.judge === j) {
      rf.judge = null;
      j.no(e);
    }
  });
  j.p.catch(() => {
  });
  return j.p;
}
function pyJudgeStop() {
  [...rf.jobs].forEach(([id, J]) => {
    if (J.kind === "judge") {
      rf.jobs.delete(id);
      J.end("cancel");
    }
  });
  if (rf.judge) {
    rf.judge = null;
    post({ kind: "judge-stop" });
  }
}
function pyJudgeSend(msg, onOne) {
  const id = ++rf.seq, who = rf.who;
  const done = new Promise((ok) => {
    rf.jobs.set(id, { kind: "judge", who, ok, no: () => ok(null), one: (r) => {
      if (onOne) onOne(r);
    }, stale: () => ok(null), end: () => ok(null) });
  });
  post({ kind: "judge", id, msg });
  return { id, done };
}

export {
  PY_SRI,
  PY_LIMITS,
  rf,
  pyReady,
  pyStart,
  pyReset,
  pyCancel,
  pyCleanTrace,
  pyCleanRun,
  pyPlain,
  pyOnMessage,
  pyTrace,
  pyRun,
  pyJudgeStart,
  pyJudgeStop,
  pyJudgeSend
};
