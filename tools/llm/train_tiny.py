"""Trains the LLM module's teaching model on content/llm/corpus.txt and writes content/llm/tiny-model.json.

The model is a one-layer decoder-only transformer, the same shape as a real GPT-style model, just tiny:
  token embedding (vocab x 24) + fixed sine/cosine positions
  -> layer norm -> 2-head causal self-attention (Wq, Wk, Wv, Wo) -> add back (residual)
  -> layer norm -> MLP 24 -> 48 -> 24 with ReLU -> add back (residual)
  -> final layer norm -> output layer (24 x vocab) -> softmax over the next word.
It reads whole words (59 of them plus a start marker), so every number in the lessons can be named.

Everything here is plain NumPy with hand-written gradients, checked by finite differences (--check). The run is
seeded, so the same corpus always gives the same weights. The browser repeats the forward pass in
src/js/60-llm-0-engine.js; tests/test_llm.py checks the two agree.
Run:  python tools/llm/train_tiny.py            (about half a minute)
      python tools/llm/train_tiny.py --check    (gradient check only)"""
import json
import sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
CORPUS = ROOT / "content" / "llm" / "corpus.txt"
OUT = ROOT / "content" / "llm" / "tiny-model.json"
D, HEADS, HIDDEN, CTX = 24, 2, 48, 10
BOS = "<s>"
STEPS, LR, SEED = 2500, 0.01, 3
DECIMALS = 4  # weights are stored rounded; the model is evaluated with the rounded weights


def vocab_of(lines):
    return [BOS] + sorted({w for line in lines for w in line.split()})


def positions(n=CTX, d=D):
    """the sine/cosine position code from the original transformer paper: pair i uses wavelength 10000^(2i/d)"""
    P = np.zeros((n, d))
    for pos in range(n):
        for i in range(0, d, 2):
            ang = pos / (10000 ** (i / d))
            P[pos, i], P[pos, i + 1] = np.sin(ang), np.cos(ang)
    return P


def init(V, rng):
    s = lambda *shape, scale: rng.normal(0, scale, shape)
    return {
        "emb": s(V, D, scale=0.3),
        "ln1_g": np.ones(D), "ln1_b": np.zeros(D),
        "wq": s(D, D, scale=D ** -0.5), "wk": s(D, D, scale=D ** -0.5), "wv": s(D, D, scale=D ** -0.5), "wo": s(D, D, scale=D ** -0.5),
        "ln2_g": np.ones(D), "ln2_b": np.zeros(D),
        "w1": s(D, HIDDEN, scale=D ** -0.5), "b1": np.zeros(HIDDEN), "w2": s(HIDDEN, D, scale=HIDDEN ** -0.5), "b2": np.zeros(D),
        "lnf_g": np.ones(D), "lnf_b": np.zeros(D),
        "wout": s(D, V, scale=D ** -0.5), "bout": np.zeros(V),
    }


def ln_fwd(x, g, b, eps=1e-5):
    mu = x.mean(-1, keepdims=True)
    var = ((x - mu) ** 2).mean(-1, keepdims=True)
    inv = 1 / np.sqrt(var + eps)
    xh = (x - mu) * inv
    return xh * g + b, (xh, inv, g)


def ln_bwd(dy, cache):
    xh, inv, g = cache
    dg = (dy * xh).reshape(-1, xh.shape[-1]).sum(0)
    db = dy.reshape(-1, xh.shape[-1]).sum(0)
    dxh = dy * g
    n = xh.shape[-1]
    dx = inv / n * (n * dxh - dxh.sum(-1, keepdims=True) - xh * (dxh * xh).sum(-1, keepdims=True))
    return dx, dg, db


def forward(W, ids, P, keep=False):
    """ids: (B, T) token ids. Returns logits (B, T, V) and, with keep, every intermediate for the backward pass."""
    B, T = ids.shape
    dh = D // HEADS
    x0 = W["emb"][ids] + P[:T]
    a_in, c1 = ln_fwd(x0, W["ln1_g"], W["ln1_b"])
    q, k, v = a_in @ W["wq"], a_in @ W["wk"], a_in @ W["wv"]
    split = lambda t: t.reshape(B, T, HEADS, dh).transpose(0, 2, 1, 3)  # (B, H, T, dh)
    qh, kh, vh = split(q), split(k), split(v)
    scores = qh @ kh.transpose(0, 1, 3, 2) / np.sqrt(dh)
    mask = np.triu(np.ones((T, T), bool), 1)
    scores = np.where(mask, -1e9, scores)
    att = np.exp(scores - scores.max(-1, keepdims=True))
    att /= att.sum(-1, keepdims=True)
    oh = att @ vh
    o = oh.transpose(0, 2, 1, 3).reshape(B, T, D)
    x1 = x0 + o @ W["wo"]
    m_in, c2 = ln_fwd(x1, W["ln2_g"], W["ln2_b"])
    hpre = m_in @ W["w1"] + W["b1"]
    h = np.maximum(hpre, 0)
    x2 = x1 + h @ W["w2"] + W["b2"]
    f, c3 = ln_fwd(x2, W["lnf_g"], W["lnf_b"])
    logits = f @ W["wout"] + W["bout"]
    if not keep:
        return logits
    return logits, dict(ids=ids, a_in=a_in, c1=c1, qh=qh, kh=kh, vh=vh, att=att, o=o, m_in=m_in, c2=c2, hpre=hpre, h=h, f=f, c3=c3)


def loss_and_grads(W, ids, targets, weight, P):
    """mean cross-entropy over the positions where weight is 1, and its gradient for every weight"""
    logits, C = forward(W, ids, P, keep=True)
    B, T, V = logits.shape
    dh = D // HEADS
    z = logits - logits.max(-1, keepdims=True)
    p = np.exp(z) / np.exp(z).sum(-1, keepdims=True)
    n = weight.sum()
    picked = p[np.arange(B)[:, None], np.arange(T)[None, :], targets]
    loss = -(np.log(picked + 1e-12) * weight).sum() / n
    dlog = p.copy()
    dlog[np.arange(B)[:, None], np.arange(T)[None, :], targets] -= 1
    dlog *= weight[..., None] / n
    G = {}
    G["wout"] = C["f"].reshape(-1, D).T @ dlog.reshape(-1, V)
    G["bout"] = dlog.reshape(-1, V).sum(0)
    dx2, G["lnf_g"], G["lnf_b"] = ln_bwd(dlog @ W["wout"].T, C["c3"])
    # MLP branch
    G["w2"] = C["h"].reshape(-1, HIDDEN).T @ dx2.reshape(-1, D)
    G["b2"] = dx2.reshape(-1, D).sum(0)
    dh_ = (dx2 @ W["w2"].T) * (C["hpre"] > 0)
    G["w1"] = C["m_in"].reshape(-1, D).T @ dh_.reshape(-1, HIDDEN)
    G["b1"] = dh_.reshape(-1, HIDDEN).sum(0)
    dm, G["ln2_g"], G["ln2_b"] = ln_bwd(dh_ @ W["w1"].T, C["c2"])
    dx1 = dx2 + dm
    # attention branch
    G["wo"] = C["o"].reshape(-1, D).T @ dx1.reshape(-1, D)
    do = (dx1 @ W["wo"].T).reshape(B, T, HEADS, dh).transpose(0, 2, 1, 3)
    datt = do @ C["vh"].transpose(0, 1, 3, 2)
    dvh = C["att"].transpose(0, 1, 3, 2) @ do
    dsc = C["att"] * (datt - (datt * C["att"]).sum(-1, keepdims=True)) / np.sqrt(dh)
    dqh = dsc @ C["kh"]
    dkh = dsc.transpose(0, 1, 3, 2) @ C["qh"]
    merge = lambda t: t.transpose(0, 2, 1, 3).reshape(B, T, D)
    dq, dk, dv = merge(dqh), merge(dkh), merge(dvh)
    a = C["a_in"].reshape(-1, D)
    G["wq"], G["wk"], G["wv"] = a.T @ dq.reshape(-1, D), a.T @ dk.reshape(-1, D), a.T @ dv.reshape(-1, D)
    da = dq @ W["wq"].T + dk @ W["wk"].T + dv @ W["wv"].T
    dx0a, G["ln1_g"], G["ln1_b"] = ln_bwd(da, C["c1"])
    dx0 = dx1 + dx0a
    G["emb"] = np.zeros_like(W["emb"])
    np.add.at(G["emb"], C["ids"], dx0)
    return loss, G


def batch(lines, vocab):
    idx = {w: i for i, w in enumerate(vocab)}
    seqs = [[idx[BOS]] + [idx[w] for w in line.split()] for line in lines]
    T = max(len(s) for s in seqs) - 1
    assert T <= CTX, "a sentence is longer than the context window"
    ids = np.zeros((len(seqs), T), int)
    tg = np.zeros((len(seqs), T), int)
    wt = np.zeros((len(seqs), T))
    for r, s in enumerate(seqs):
        ids[r, :len(s) - 1] = s[:-1]
        tg[r, :len(s) - 1] = s[1:]
        wt[r, :len(s) - 1] = 1
    return ids, tg, wt


def grad_check():
    rng = np.random.default_rng(0)
    lines = CORPUS.read_text().split("\n")[:6]
    vocab = vocab_of([x for x in lines if x])
    W = init(len(vocab), rng)
    for k in W:
        W[k] = W[k] + rng.normal(0, 0.05, W[k].shape)
    ids, tg, wt = batch([x for x in lines if x], vocab)
    P = positions()
    _, G = loss_and_grads(W, ids, tg, wt, P)
    worst = 0.0
    for k in W:
        for _ in range(4):
            i = tuple(rng.integers(0, s) for s in W[k].shape)
            old = W[k][i]
            W[k][i] = old + 1e-5
            lp, _ = loss_and_grads(W, ids, tg, wt, P)
            W[k][i] = old - 1e-5
            lm, _ = loss_and_grads(W, ids, tg, wt, P)
            W[k][i] = old
            num = (lp - lm) / 2e-5
            err = abs(num - G[k][i]) / max(1e-6, abs(num) + abs(G[k][i]))
            worst = max(worst, err)
            assert err < 1e-4, f"gradient of {k}{i}: numeric {num} vs analytic {G[k][i]}"
    print(f"gradients match finite differences (worst relative error {worst:.1e})")


def train():
    lines = [x for x in CORPUS.read_text().split("\n") if x]
    vocab = vocab_of(lines)
    rng = np.random.default_rng(SEED)
    W = init(len(vocab), rng)
    ids, tg, wt = batch(lines, vocab)
    P = positions()
    m = {k: np.zeros_like(v) for k, v in W.items()}
    s = {k: np.zeros_like(v) for k, v in W.items()}
    b1, b2 = 0.9, 0.999
    curve = []
    for step in range(1, STEPS + 1):
        loss, G = loss_and_grads(W, ids, tg, wt, P)
        for k in W:
            g = G[k] + (1e-3 * W[k] if k.startswith("w") or k == "emb" else 0)
            m[k] = b1 * m[k] + (1 - b1) * g
            s[k] = b2 * s[k] + (1 - b2) * g * g
            W[k] -= LR * (m[k] / (1 - b1 ** step)) / (np.sqrt(s[k] / (1 - b2 ** step)) + 1e-8)
        if step == 1 or step % 50 == 0:
            curve.append([step, round(float(loss), 4)])
    W = {k: np.round(v, DECIMALS) for k, v in W.items()}
    final, _ = loss_and_grads(W, ids, tg, wt, P)
    return vocab, W, curve, float(final), len(lines)


def main():
    grad_check()
    if "--check" in sys.argv:
        return
    vocab, W, curve, final, n = train()
    params = int(sum(v.size for v in W.values()))
    doc = {
        "about": "Learners Room's teaching model, trained by tools/llm/train_tiny.py on content/llm/corpus.txt. Do not edit by hand.",
        "d": D, "heads": HEADS, "hidden": HIDDEN, "ctx": CTX, "bos": BOS, "vocab": vocab,
        "params": params, "sentences": n, "steps": STEPS, "seed": SEED, "loss": round(final, 4), "curve": curve,
        "w": {k: v.tolist() for k, v in W.items()},
    }
    OUT.write_text(json.dumps(doc, separators=(",", ":")) + "\n")
    print(f"wrote {OUT.relative_to(ROOT)}: {params} weights, vocab {len(vocab)}, final loss {final:.4f}, {OUT.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
