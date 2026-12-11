"""Load a trained Tony model (train.py) and rank library items for a question: the Python twin of encoder.js."""
import json, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
import tok
class Model:
    def __init__(self, base):
        m = json.load(open(base + '.json')); B, D, N = m['B'], m['D'], len(m['units'])
        raw = open(base + '.bin', 'rb').read(); o = 0
        def take(n, dt):
            nonlocal o; a = np.frombuffer(raw, dt, n, o); o += n * np.dtype(dt).itemsize; return a
        Eq = take(B * D, np.int8).reshape(B, D); Wq = take(N * D, np.int8).reshape(N, D)
        Es = take(B, np.float32); Ws = take(N, np.float32); self.bias = take(N, np.float32)
        self.E = Eq.astype(np.float32) * Es[:, None]; self.W = Wq.astype(np.float32) * Ws[:, None]
        self.units = m['units']; self.B = B; self.meta = m
    def probs(self, q):
        f = tok.features(tok.tokens(q), self.B)
        if not f: return None
        tot = sum(w for _, w in f); h = np.zeros(self.E.shape[1], np.float32)
        for c, w in f: h += self.E[c] * (w / tot)
        z = self.W @ h + self.bias; z -= z.max(); p = np.exp(z); return p / p.sum()
    def rank(self, q, k=10):
        p = self.probs(q)
        if p is None: return []
        i = np.argsort(-p)[:k]; return [(self.units[j], float(p[j])) for j in i]
