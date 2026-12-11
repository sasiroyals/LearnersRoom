/* 70-aisd-2-traffic.js: AI System Design, traffic control and cost. The maths behind the guardrail part, LoRA
   adapters and the semantic cache, in the same style as aiServe: every assumption is stated here, and
   tests/aisd_serve.py keeps a Python copy.

   Guardrail (aiGuard): a small classifier (an encoder, as in aiEmbed) on an L4 reads the text it checks once.
   Checks per second = encoder tokens a second ÷ tokens checked per request; each check adds the 5 ms batch and
   network wait plus the reading time. A check of the model's answer runs on the same classifier.

   LoRA adapters (aiLora): a fine-tune stored as two thin matrices (rank r) beside each attention matrix (query, key,
   value, output). One adapter holds r × (in + out) numbers per matrix: in a Llama-3-shaped model the query and output
   matrices are hidden × hidden and the key and value matrices hidden × (KV heads × head size). 16-bit numbers.
   A server that mixes requests for different adapters in one batch does a little extra work per step: assumed 10%
   (published multi-adapter servers such as S-LoRA and Punica report overheads of this order; real numbers vary).

   Semantic cache: one vector-store machine (aiVector) holding the embeddings of answered prompts. Whether a lookup
   hits, and whether the hit was right, is decided in the lessons on real cosine similarity between hand-made
   vectors: no number is typed in. No model runs here. */
import { PL_CAP, PL_COST, PL_MS, SD_KIND, SD_RIG } from './12-parts.js';
import { AI_MODELS } from './70-aisd-0-model.js';
import { AI_ENC_WAIT, aiEmbed, aiVector } from './70-aisd-1-retrieval.js';
export const AI_LORA_SLOW = .1, AI_LORA_MATS = 4;

/* o: {model (small|base|large encoder), tokens (checked per request), gpu} */
export function aiGuard(o){
  const E = aiEmbed({model:o.model || 'small', gpu:o.gpu}), tokens = Math.max(1, o.tokens || 500);
  return {E: E.E, G: E.G, tokens, tokS: E.tokS, qps: E.tokS/tokens, ms: 1000*(AI_ENC_WAIT + tokens/E.tokS), usdHour: E.usdHour};
}
/* o: {model ('8b'|'70b'), rank, n (adapters held in GPU memory)} */
export function aiLora(o){
  const M = AI_MODELS[o.model || '8b'], r = o.rank || 16, kv = M.kvHeads * M.headDim;
  const perLayer = r * ((M.hidden + M.hidden) * 2 + (M.hidden + kv) * 2);   /* query + output, key + value */
  const params = perLayer * M.layers, bytes = params * 2, n = Math.max(0, o.n || 0);
  return {M, r, params, bytes, n, total: bytes * n, share: params / M.params};
}

/* ---------- the parts on the System Design canvases ---------- */
Object.assign(SD_KIND, {semcache:'semantic cache', guard:'guardrail'});
Object.assign(SD_RIG, {semcache:'semcache', guard:'guard'});
{ const C = aiVector({n:1e6, dims:384}), Gd = aiGuard({});
  Object.assign(PL_CAP, {semcache: Math.round(C.qps), guard: Math.round(Gd.qps)});
  Object.assign(PL_MS, {semcache: C.ms + 1, guard: Gd.ms});
  Object.assign(PL_COST, {semcache: Math.round(C.usdMonth), guard: Math.round(Gd.usdHour*730)}); }
(window.LR_AISD = window.LR_AISD || {}).guard = aiGuard; (window.LR_AISD = window.LR_AISD || {}).lora = aiLora;
