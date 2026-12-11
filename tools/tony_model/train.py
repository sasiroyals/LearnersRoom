"""Tony's on-device model, PROTOTYPE (Phase 2B, owner-approved as a local prototype only; shipping needs a separate yes).
A small self-trained text classifier in the style of fastText: a question becomes hashed features (words, word pairs,
character 3-grams, see tok.py); their learned vectors are averaged into one D-number vector h; every library item
(a "unit": dsa/binary-search, track/sql:union, iq/sq-threads ...) has a learned vector, and softmax(h . U + b) says
how likely each item is to be the one the question is about. Trained only on the site's own text (content/tony/index.json):
item titles and every sentence and short span of its passages are the training questions, the item is the answer.
No outside data, no third-party weights.
  python3 tools/tony_model/train.py [--B 32768] [--D 64] [--epochs 12] [--out content/tony/model]
Writes <out>.bin (int8 E, int8 U, float32 scales, float32 bias) and <out>.json (units, B, D, scales, sizes)."""
import argparse, json, re, random, sys, time, os
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
import tok

def units_of(index):
    U, at, texts = [], {}, {}
    for doc, tx in zip(index['docs'], index['text']):
        kind, id_, sec, title = doc[:4]
        ref = kind + '/' + (':'.join(id_.split(':')[:2]) if kind == 'track' else id_)
        if ref not in at: at[ref] = len(U); U.append({'ref': ref, 'title': title}); texts[ref] = []
        texts[ref].append(tx[0])
    return U, at, texts

def examples(U, texts, rng, per_unit=90):
    X, Y = [], []
    for u_i, u in enumerate(U):
        title = tok.tokens(u['title'])
        ex = [title] * 4
        sents = []
        for t in texts[u['ref']]:
            for s in re.split(r'(?<=[.?!])\s+|\n+', t):
                ts = tok.tokens(s)
                if len(ts) >= 2: sents.append(ts)
        for ts in sents:
            ex.append(ts[:30])
            for _ in range(2):
                if len(ts) > 3:
                    n = rng.randint(2, min(6, len(ts))); a = rng.randint(0, len(ts) - n); ex.append(ts[a:a+n])
        if title:
            for ts in sents[:20]:   # title words with a few words of the item's own text: "x in y" style questions
                ex.append(title + rng.sample(ts, min(3, len(ts))))
        if len(ex) > per_unit: ex = ex[:4] + rng.sample(ex[4:], per_unit - 4)
        for e in ex:
            if e: X.append(e); Y.append(u_i)
    return X, Y

def featurize(X, B, drop=0.0, rng=None):
    rows, cols, vals = [], [], []
    for r, toks in enumerate(X):
        if drop and rng and len(toks) > 2: toks = [w for w in toks if rng.random() > drop] or toks
        f = tok.features(toks, B)
        tot = sum(w for _, w in f) or 1
        for c, w in f: rows.append(r); cols.append(c); vals.append(w / tot)
    return np.array(rows, np.int64), np.array(cols, np.int64), np.array(vals, np.float32)

def train(X, Y, n_units, B, D, epochs, lr0, seed, log=print):
    rng = np.random.default_rng(seed); prng = random.Random(seed)
    E = (rng.standard_normal((B, D)) * 0.1).astype(np.float32)
    W = (rng.standard_normal((n_units, D)) * 0.1).astype(np.float32); bias = np.zeros(n_units, np.float32)
    GE = np.full(B, 1e-6, np.float32); GW = np.full(n_units, 1e-6, np.float32); Gb = np.full(n_units, 1e-6, np.float32)
    N = len(X); order = np.arange(N); bs = 256
    Y = np.array(Y)
    for ep in range(epochs):
        rng.shuffle(order); tl = 0; t0 = time.time()
        for s in range(0, N, bs):
            idx = order[s:s+bs]; n = len(idx); lr = lr0
            r, c, v = featurize([X[i] for i in idx], B, drop=0.15, rng=prng)
            h = np.zeros((n, D), np.float32); np.add.at(h, r, E[c] * v[:, None])
            z = h @ W.T + bias; z -= z.max(1, keepdims=True); p = np.exp(z); p /= p.sum(1, keepdims=True)
            y = Y[idx]; tl += -np.log(p[np.arange(n), y] + 1e-9).sum()
            p[np.arange(n), y] -= 1; p /= n
            gW = p.T @ h + 1e-5 * W; gb = p.sum(0); gh = p @ W
            gE = np.zeros((B, D), np.float32); np.add.at(gE, c, gh[r] * v[:, None]); rowsE = np.unique(c)
            # row-wise Adagrad: rare words and items still learn at a useful pace
            GW += (gW * gW).mean(1); W -= lr * gW / np.sqrt(GW)[:, None]
            Gb += gb * gb; bias -= lr * gb / np.sqrt(Gb)
            g = gE[rowsE]; GE[rowsE] += (g * g).mean(1); E[rowsE] -= lr * g / np.sqrt(GE[rowsE])[:, None]
        log(f'epoch {ep+1}/{epochs} loss {tl/N:.3f} ({time.time()-t0:.0f}s)')
    return E, W, bias

def quantize(M):
    s = np.abs(M).max(1, keepdims=True) / 127 + 1e-12
    return np.round(M / s).astype(np.int8), s[:, 0].astype(np.float32)

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--B', type=int, default=32768); ap.add_argument('--D', type=int, default=64)
    ap.add_argument('--epochs', type=int, default=12); ap.add_argument('--lr', type=float, default=0.1)
    ap.add_argument('--seed', type=int, default=1); ap.add_argument('--per-unit', type=int, default=90)
    ap.add_argument('--index', default='content/tony/index.json'); ap.add_argument('--out', default='content/tony/model')
    a = ap.parse_args()
    index = json.load(open(a.index))
    U, at, texts = units_of(index)
    X, Y = examples(U, texts, random.Random(a.seed), a.per_unit)
    print(f'{len(U)} items, {len(X)} training questions, B {a.B}, D {a.D}')
    E, W, bias = train(X, Y, len(U), a.B, a.D, a.epochs, a.lr, a.seed)
    Eq, Es = quantize(E); Wq, Ws = quantize(W)
    with open(a.out + '.bin', 'wb') as f:
        for arr in (Eq, Wq, Es, Ws, bias.astype(np.float32)): f.write(arr.tobytes())
    meta = {'ver': 1, 'B': a.B, 'D': a.D, 'units': [u['ref'] for u in U], 'index_ver': index['ver'],
            'layout': ['E int8 B*D', 'U int8 N*D', 'E scale f32 B', 'U scale f32 N', 'bias f32 N'],
            'train': {'epochs': a.epochs, 'lr': a.lr, 'seed': a.seed, 'per_unit': a.per_unit, 'questions': len(X)}}
    json.dump(meta, open(a.out + '.json', 'w'))
    print('wrote', a.out + '.bin', os.path.getsize(a.out + '.bin'), 'bytes')

if __name__ == '__main__': main()
