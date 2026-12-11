/* 60-llm-4-train.js: training maths that runs live in the browser, for track 3 ("Training").

   Training the whole teaching model again in the browser would take too long to watch, so the lessons train the parts
   that can be trained in a second or two, for real:
   - a bigram model (one table of scores: "after word A, how likely is word B") trained from zero by gradient descent;
   - the teaching model's output layer (Wout, bout), on top of its frozen transformer: full fine-tuning of that layer,
     LoRA (a low-rank update A·B instead), distillation targets, and preference training (DPO, and a reward-weighted
     update with a KL penalty as in RLHF).
   Every update below is plain gradient descent on a stated loss. Nothing is scripted. */

/* every (feature vector, next word) pair in a list of sentences: the frozen transformer's final vector at each position */
import { LM_BOS, LM_D, LM_IX, LM_V, LM_W, lmAdd, lmDot, lmForward, lmPrompt, lmRng, lmSoftmax, lmVM, lmWords } from './60-llm-0-engine.js';
export function lmPairs(sentences){
  const out = [];
  sentences.forEach(s=>{
    const P = lmPrompt(s); if(P.unknown.length) throw new Error(`Not in the stories: ${P.unknown.join(', ')}.`);
    const F = lmForward(P.ids);
    for(let t = 0; t + 1 < P.ids.length; t++) out.push({f:F.f[t], y:P.ids[t + 1], ctx:P.words.slice(1, t + 1).join(' ')});
  });
  return out;
}
export const lmHead0 = ()=> ({W:LM_W.wout.map(r=> r.slice()), b:LM_W.bout.slice()});
/* the output layer's odds for one feature vector; an optional LoRA update adds (f·A)·B to the scores */
export function lmHeadOdds(H, f, T){
  const z = lmAdd(lmVM(f, H.W), H.b);
  if(H.A){ const h = lmVM(f, H.A); const d = lmVM(h, H.B); for(let j = 0; j < z.length; j++) z[j] += d[j]; }
  return lmSoftmax(z, T);
}
/* average −log(odds of the right word): the loss every lesson plots */
export function lmLoss(H, pairs){ return pairs.reduce((s, x)=> s - Math.log(Math.max(1e-12, lmHeadOdds(H, x.f)[x.y])), 0) / pairs.length; }

/* gradient descent on the output layer.
   o.mode: 'full' trains W and b; 'lora' keeps W and b fixed and trains A (24×r) and B (r×60), B starting at zero.
   o.target(x) may return a whole distribution to match (distillation) instead of the one right word. */
export function lmTrainHead(pairs, o={}){
  const H = lmHead0(), V = LM_V.length, D = LM_D, lr = o.lr || .5, steps = o.steps || 60, snaps = [];
  if(o.mode==='lora'){ const r = o.r || 2, rnd = lmRng(o.seed || 5);
    H.A = Array.from({length:D}, ()=> Array.from({length:r}, ()=> (rnd() - .5)*.6)); H.B = Array.from({length:r}, ()=> new Array(V).fill(0)); }
  const keep = new Set(o.snaps || [0, steps]);
  for(let s = 0; s <= steps; s++){
    if(keep.has(s)) snaps.push({step:s, loss:lmLoss(H, pairs), H:JSON.parse(JSON.stringify(H))});
    if(s===steps) break;
    const gW = o.mode==='lora' ? null : LM_W.wout.map(r=> new Array(r.length).fill(0)), gb = new Array(V).fill(0);
    const gA = H.A ? H.A.map(r=> new Array(r.length).fill(0)) : null, gB = H.B ? H.B.map(r=> new Array(r.length).fill(0)) : null;
    pairs.forEach(x=>{
      const p = lmHeadOdds(H, x.f), t = o.target ? o.target(x) : null;
      const d = p.map((v, j)=> (v - (t ? t[j] : j===x.y ? 1 : 0)) / pairs.length);
      if(gW){ for(let i = 0; i < D; i++){ const fi = x.f[i]; if(fi) for(let j = 0; j < V; j++) gW[i][j] += fi*d[j]; } d.forEach((v, j)=> gb[j] += v); }
      if(gA){ const h = lmVM(x.f, H.A), dh = H.B.map(row=> lmDot(row, d));
        for(let k = 0; k < h.length; k++) for(let j = 0; j < V; j++) gB[k][j] += h[k]*d[j];
        for(let i = 0; i < D; i++) for(let k = 0; k < h.length; k++) gA[i][k] += x.f[i]*dh[k]; }
    });
    if(gW){ for(let i = 0; i < D; i++) for(let j = 0; j < V; j++) H.W[i][j] -= lr*gW[i][j]; for(let j = 0; j < V; j++) H.b[j] -= lr*gb[j]; }
    if(gA){ for(let i = 0; i < D; i++) for(let k = 0; k < gA[i].length; k++) H.A[i][k] -= lr*gA[i][k]; for(let k = 0; k < gB.length; k++) for(let j = 0; j < V; j++) H.B[k][j] -= lr*gB[k][j]; }
  }
  return {H, snaps};
}

/* ---------- a bigram model trained from zero: scores S[a][b] for "b follows a" ---------- */
export function lmBigramPairs(sentences){
  const out = [];
  sentences.forEach(s=>{ const ids = [LM_IX[LM_BOS], ...lmWords(s).ids]; for(let t = 0; t + 1 < ids.length; t++) out.push([ids[t], ids[t + 1]]); });
  return out;
}
export function lmBigramTrain(pairs, o={}){
  const V = LM_V.length, S = Array.from({length:V}, ()=> new Array(V).fill(0)), lr = o.lr || 5, steps = o.steps || 40, curve = [], snaps = {};
  const loss = ()=> pairs.reduce((s, [a, b])=> s - Math.log(lmSoftmax(S[a])[b]), 0) / pairs.length;   /* always against the real next word */
  for(let s = 0; s <= steps; s++){
    curve.push(loss());
    if((o.snaps || []).includes(s)) snaps[s] = S.map(r=> r.slice());
    if(s===steps) break;
    const G = Array.from({length:V}, ()=> new Array(V).fill(0));
    /* a pair may carry a whole distribution to match (a teacher's odds) instead of one right word */
    pairs.forEach(([a, b, t])=>{ const p = lmSoftmax(S[a]); for(let j = 0; j < V; j++) G[a][j] += (p[j] - (t ? t[j] : j===b ? 1 : 0)) / pairs.length; });
    for(let a = 0; a < V; a++) for(let j = 0; j < V; j++) S[a][j] -= lr*G[a][j];
  }
  return {S, curve, snaps};
}

/* ---------- quantization: store every weight in fewer bits, then run the same forward pass ---------- */
/* symmetric per-row quantization: each row keeps one scale; numbers become whole numbers in [−(2^(b−1)−1), 2^(b−1)−1] */
export function lmQuantize(M, bits){
  const q = 2**(bits - 1) - 1;
  const one = row=>{ const s = Math.max(...row.map(Math.abs)) / q || 1; return row.map(x=> Math.round(x/s)*s); };
  return Array.isArray(M[0]) ? M.map(one) : one(M);
}
/* run fn with the model's weights swapped for quantized ones, then put the real weights back */
export function lmWithWeights(W2, fn){
  const keep = {}; Object.keys(W2).forEach(k=>{ keep[k] = LM_W[k]; LM_W[k] = W2[k]; });
  try{ return fn(); } finally { Object.keys(keep).forEach(k=> LM_W[k] = keep[k]); }
}
/* matrices are quantized; the small vectors (biases and layer-norm scales) stay as they are, as most real schemes do */
export function lmQuantWeights(bits){ const W2 = {}; Object.keys(LM_W).forEach(k=>{ if(Array.isArray(LM_W[k][0])) W2[k] = lmQuantize(LM_W[k], bits); }); return W2; }
