"""A second, independent copy of aiServe (src/js/70-aisd-0-model.js) in Python.

tests/test_ai_sd.py runs the JavaScript version under Node and checks both give the same numbers, and the goal tests
use this copy to check every AI playground goal can be reached. Keep the two in step: same specs, same assumptions."""
import math

GPUS = {
    "h100": dict(mem=80e9, bw=3.35e12, flops=989e12, usd=6.88),
    "l4": dict(mem=24e9, bw=300e9, flops=121e12, usd=0.8048),
}
MODELS = {
    "8b": dict(params=8.03e9, layers=32, kv_heads=8, head_dim=128),
    "70b": dict(params=70.6e9, layers=80, kv_heads=8, head_dim=128),
}
MEM_USE, BW_EFF, MFU, MAX_BATCH, STATIC_CTX = 0.9, 0.8, 0.5, 256, 4096


def serve(gpu="h100", model="8b", bits=16, tp=1, prompt=1000, output=250, batching=True, paged=True, batch=None, shared=0):
    G, M = GPUS[gpu], MODELS[model]
    tp, P, O = max(1, tp), max(1, prompt), max(1, output)
    sh = max(0, min(shared, P - 1)) if paged else 0
    weights = M["params"] * bits / 8
    mem = tp * G["mem"] * MEM_USE
    kv_tok = 2 * M["layers"] * M["kv_heads"] * M["head_dim"] * 2
    kv_free = mem - weights - sh * kv_tok
    fits = mem - weights > 0
    own = P - sh + O / 2
    ctx = own if paged else max(STATIC_CTX, P + O)
    mem_batch = math.floor(kv_free / (kv_tok * ctx)) if fits and kv_free > 0 else 0
    cap = max(1, round(batch)) if batch else 1 if not batching else MAX_BATCH
    b = 0 if mem_batch < 1 else min(cap, MAX_BATCH, mem_batch)
    bw, fl = tp * G["bw"] * BW_EFF, tp * G["flops"] * MFU
    step = max((weights + sh * kv_tok + b * kv_tok * own) / bw, b * 2 * M["params"] / fl) if b else 0
    prefill = 2 * M["params"] * (P - sh) / fl
    rps = b / (O * step + b * prefill) if b else 0
    usd = tp * G["usd"]
    return dict(fits=fits, batch=b, mem_batch=mem_batch, step=step, prefill=prefill, rps=rps, tok_s=rps * O,
                ttft=prefill + step if b else 0, usd_hour=usd, usd_per_m=usd / (rps * O * 3600) * 1e6 if rps else math.inf)
