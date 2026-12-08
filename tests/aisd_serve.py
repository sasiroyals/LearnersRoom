"""A second, independent copy of aiServe (src/js/70-aisd-0-model.js) in Python.

tests/test_ai_sd.py runs the JavaScript version under Node and checks both give the same numbers, and the goal tests
use this copy to check every AI playground goal can be reached. Keep the two in step: same specs, same assumptions."""
import math

GPUS = {
    "h100": dict(mem=80e9, bw=3.35e12, flops=989e12, usd=6.88),
    "l4": dict(mem=24e9, bw=300e9, flops=121e12, usd=0.8048),
}
MODELS = {
    "1b": dict(params=1.24e9, layers=16, kv_heads=8, head_dim=64),
    "8b": dict(params=8.03e9, layers=32, kv_heads=8, head_dim=128),
    "70b": dict(params=70.6e9, layers=80, kv_heads=8, head_dim=128),
}
MEM_USE, BW_EFF, MFU, MAX_BATCH, STATIC_CTX = 0.9, 0.8, 0.5, 256, 4096


def serve(gpu="h100", model="8b", bits=16, tp=1, prompt=1000, output=250, batching=True, paged=True, batch=None, shared=0, extra=0):
    G, M = GPUS[gpu], MODELS[model]
    tp, P, O = max(1, tp), max(1, prompt), max(1, output)
    sh = max(0, min(shared, P - 1)) if paged else 0
    weights = M["params"] * bits / 8
    mem = tp * G["mem"] * MEM_USE
    kv_tok = 2 * M["layers"] * M["kv_heads"] * M["head_dim"] * 2
    kv_free = mem - weights - extra - sh * kv_tok
    fits = mem - weights - extra > 0
    own = P - sh + O / 2
    ctx = own if paged else max(STATIC_CTX, P + O)
    mem_batch = math.floor(kv_free / (kv_tok * ctx)) if fits and kv_free > 0 else 0
    cap = max(1, round(batch)) if batch else 1 if not batching else MAX_BATCH
    b = 0 if mem_batch < 1 else min(cap, MAX_BATCH, mem_batch)
    bw, fl = tp * G["bw"] * BW_EFF, tp * G["flops"] * MFU
    # chunked prefill: each step also reads the prompts of the b / O requests that replace finished ones
    # (one request at a time has nothing to hide its prompt behind, so it reads the prompt on its own first)
    step = max((weights + sh * kv_tok + b * kv_tok * own) / bw, b * (1 + ((P - sh) / O if b > 1 else 0)) * 2 * M["params"] / fl) if b else 0
    prefill = 2 * M["params"] * (P - sh) / fl
    rps = 0 if not b else 1 / (O * step + prefill) if b == 1 else b / (O * step)
    usd = tp * G["usd"]
    return dict(fits=fits, batch=b, mem_batch=mem_batch, step=step, prefill=prefill, rps=rps, tok_s=rps * O,
                ttft=prefill + step if b else 0, usd_hour=usd, usd_per_m=usd / (rps * O * 3600) * 1e6 if rps else math.inf)


# ---------- retrieval: a copy of aiVector and aiEmbed (src/js/70-aisd-1-retrieval.js) ----------
SHARD = dict(vcpu=8, ram=64 * 2**30, usd=0.4284)
VEC_RAM, VEC_META, VEC_BUSY, VEC_BOOK, VEC_BW, VEC_NET = 0.7, 100, 0.7, 0.2e-6, 3.5e9, 0.001
ENCODERS = {"small": dict(params=33e6, dims=384), "base": dict(params=110e6, dims=768), "large": dict(params=335e6, dims=1024)}
ENC_MFU, QUERY_TOKENS, ENC_WAIT = 0.25, 30, 0.005


def vector(n=1e6, dims=768, bits=32, M=16, ef=64, exact=False):
    n = max(1, n)
    vec_bytes = dims * bits / 8
    per_vec = vec_bytes + 2 * M * 4 + VEC_META
    per_shard = math.floor(SHARD["ram"] * VEC_RAM / per_vec)
    shards = math.ceil(n / per_shard)
    dist = VEC_BOOK + vec_bytes / VEC_BW
    comps = math.ceil(n / shards) if exact else ef * M
    cpu = comps * dist
    usd = shards * SHARD["usd"]
    return dict(per_vec=per_vec, per_shard=per_shard, shards=shards, comps=comps, cpu=cpu, qps=SHARD["vcpu"] * VEC_BUSY / cpu,
                ms=(cpu + (VEC_NET if shards > 1 else 0)) * 1000, usd_hour=usd, usd_month=usd * 730)


def embed(model="base", chunk=400, gpu="l4"):
    E, G = ENCODERS[model], GPUS[gpu]
    tok_s = G["flops"] * ENC_MFU / (2 * E["params"])
    return dict(tok_s=tok_s, chunk_s=tok_s / chunk, query_s=tok_s / QUERY_TOKENS, query_ms=1000 * (ENC_WAIT + QUERY_TOKENS / tok_s),
                usd_hour=G["usd"])


def rerank(model="base", top=50, chunk=400, gpu="l4"):
    E = embed(model=model, gpu=gpu)
    tokens = top * (QUERY_TOKENS + chunk)
    return dict(tokens=tokens, qps=E["tok_s"] / tokens, ms=1000 * (ENC_WAIT + tokens / E["tok_s"]), usd_hour=E["usd_hour"])


# ---------- traffic control: a copy of aiGuard and aiLora (src/js/70-aisd-2-traffic.js) ----------
LORA_SLOW = 0.1
HIDDEN = {"1b": 2048, "8b": 4096, "70b": 8192}


def guard(model="small", tokens=500, gpu="l4"):
    E = embed(model=model, gpu=gpu)
    tokens = max(1, tokens)
    return dict(tokens=tokens, qps=E["tok_s"] / tokens, ms=1000 * (ENC_WAIT + tokens / E["tok_s"]), usd_hour=E["usd_hour"])


def lora(model="8b", rank=16, n=0):
    M, h = MODELS[model], HIDDEN[model]
    kv = M["kv_heads"] * M["head_dim"]
    params = rank * ((h + h) * 2 + (h + kv) * 2) * M["layers"]
    return dict(params=params, bytes=params * 2, total=params * 2 * max(0, n), share=params / M["params"])
