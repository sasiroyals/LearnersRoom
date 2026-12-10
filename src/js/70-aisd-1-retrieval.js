/* 70-aisd-1-retrieval.js: AI System Design, retrieval. The maths behind the vector store and the embedding service,
   in the same style as aiServe: every assumption is stated here, and tests/aisd_serve.py keeps a Python copy.

   Vector store (aiVector): an HNSW index held in RAM on memory-optimised machines.
   - Memory per vector = dims × bytes per number (4 for float32, 1 for int8 scalar quantization) + the bottom layer's
     2 × M links of 4 bytes + 100 bytes of id and metadata (assumed). 70% of a machine's RAM holds the index (the rest is
     the operating system, upper graph layers, filters and headroom: assumed).
   - Vectors that do not fit on one machine are split into shards. Every query goes to every shard (scatter and
     gather), so a full copy of the index answers as many queries as one shard does.
   - A query computes about ef × M distances (the search keeps ef candidates and checks the neighbours of each).
     One distance costs 0.2 µs of graph bookkeeping and memory misses plus reading the vector at 3.5 GB/s per vCPU.
     These two figures are calibrated on Weaviate's published ANN benchmark (DBPedia OpenAI, 1M × 1,536 numbers,
     M 16, ef 96: about 5,600 queries a second on 16 vCPUs at 97% recall@10, docs.weaviate.io, read 2026-12-08):
     the formula gives about 5,300. Machines run at most 70% busy.
   - Exact (flat) search compares the query with every vector: n distances.
   Machine: AWS r7g.2xlarge, 8 vCPUs, 64 GiB, $0.4284 an hour on demand in us-east-1 (checked 2026-12-08).

   Embedding service (aiEmbed): an encoder model on one L4 GPU. Encoding is arithmetic-bound: 2 × parameters
   operations per token. Short texts keep a GPU far from its peak, so it runs at 25% of peak arithmetic (assumed;
   the generators in aiServe run at 50%). Encoder sizes are the standard small, base and large shapes
   (33M, 110M and 335M parameters giving 384, 768 and 1,024 numbers). A query also waits for a batch and the network.
   No model runs here. */
import { PL_CAP, PL_COST, PL_MS, SD_KIND, SD_RIG } from './12-parts.js';
import { AI_GPUS } from './70-aisd-0-model.js';
export const AI_SHARD = {name:'r7g.2xlarge', vcpu:8, ram:64 * 2**30, usd:0.4284};
export const AI_VEC_RAM = .7, AI_VEC_META = 100, AI_VEC_BUSY = .7, AI_VEC_BOOK = .2e-6, AI_VEC_BW = 3.5e9, AI_VEC_NET = .001;
export const AI_ENCODERS = {
  small:{name:'small encoder', params:33e6, dims:384},
  base: {name:'base encoder',  params:110e6, dims:768},
  large:{name:'large encoder', params:335e6, dims:1024},
};
export const AI_ENC_MFU = .25, AI_QUERY_TOKENS = 30, AI_ENC_WAIT = .005;   /* a query waits up to a few ms for a batch and crosses the network: 5 ms (assumed) */

/* o: {n (vectors), dims, bits (32|8), M, ef, exact (true for flat search)} */
export function aiVector(o){
  const n = Math.max(1, o.n || 1e6), dims = o.dims || 768, bits = o.bits || 32, M = o.M || 16, ef = o.ef || 64;
  const vecBytes = dims * bits/8, perVec = vecBytes + 2*M*4 + AI_VEC_META;
  const usable = AI_SHARD.ram * AI_VEC_RAM, perShard = Math.floor(usable / perVec), shards = Math.ceil(n / perShard);
  const dist = AI_VEC_BOOK + vecBytes / AI_VEC_BW;                   /* seconds for one distance on one vCPU */
  const comps = o.exact ? Math.ceil(n / shards) : ef * M;            /* per shard */
  const cpu = comps * dist;                                          /* seconds of one vCPU per query, per shard */
  const qps = AI_SHARD.vcpu * AI_VEC_BUSY / cpu;                    /* one full copy (every shard answers every query) */
  const usdHour = shards * AI_SHARD.usd;
  return {n, dims, bits, M, ef, vecBytes, perVec, bytes: n*perVec, usable, perShard, shards, dist, comps, cpu, qps,
    ms: (cpu + (shards > 1 ? AI_VEC_NET : 0)) * 1000, usdHour, usdMonth: usdHour*730, exact: !!o.exact};
}
/* o: {model (small|base|large), chunk (tokens per chunk), gpu} */
export function aiEmbed(o){
  const E = AI_ENCODERS[o.model || 'base'], G = AI_GPUS[o.gpu || 'l4'], chunk = o.chunk || 400;
  const tokS = G.flops * AI_ENC_MFU / (2 * E.params);
  return {E, G, chunk, tokS, chunkS: tokS/chunk, queryS: tokS/AI_QUERY_TOKENS, queryMs: 1000 * (AI_ENC_WAIT + AI_QUERY_TOKENS / tokS), usdHour: G.usd};
}

/* a reranker is an encoder too (a cross-encoder): it reads the question with each candidate chunk and scores the pair,
   so one question costs top × (question + chunk) tokens. o: {model, top (candidates), chunk (tokens), gpu} */
export function aiRerank(o){
  const E = aiEmbed({model:o.model, gpu:o.gpu}), top = o.top || 50, chunk = o.chunk || 400, tokens = top * (AI_QUERY_TOKENS + chunk);
  return {E: E.E, G: E.G, top, chunk, tokens, tokS: E.tokS, qps: E.tokS/tokens, ms: 1000*(AI_ENC_WAIT + tokens/E.tokS), usdHour: E.usdHour};
}

/* ---------- the retrieval parts on the System Design canvases ---------- */
Object.assign(SD_KIND, {embed:'embedding service'});
Object.assign(SD_RIG, {embed:'embed'});
{ const V = aiVector({}), Q = aiEmbed({});
  Object.assign(PL_CAP, {vector: Math.round(V.qps), embed: Math.round(Q.queryS)});
  Object.assign(PL_MS, {vector: V.ms, embed: Q.queryMs});
  Object.assign(PL_COST, {vector: Math.round(V.usdMonth), embed: Math.round(Q.usdHour*730)}); }
(window.LR_AISD = window.LR_AISD || {}).vector = aiVector; (window.LR_AISD = window.LR_AISD || {}).embed = aiEmbed; (window.LR_AISD = window.LR_AISD || {}).rerank = aiRerank;
