/* 60-llm-0-engine.js: the maths behind the LLMs and AI Engineering module. Everything the lessons show is computed
   here, in the browser, from data in LLM_DATA (built from content/llm/):

   - a byte-level BPE tokenizer (the same algorithm GPT-2 introduced) trained on content/llm/tokenizer-text.txt;
   - the teaching model: a one-layer decoder-only transformer with about 7,800 weights, trained by
     tools/llm/train_tiny.py on the 111 sentences of content/llm/corpus.txt. lmForward repeats its forward pass
     exactly (tests/test_llm.py checks it against the Python trainer) and keeps every intermediate number so a lesson
     can show any of them;
   - softmax, temperature, top-k, top-p and a seeded random number generator for sampling;
   - cosine similarity and a 2-D map of the embeddings (principal components, found by power iteration).

   The model reads whole words, not BPE pieces, so each of its 60 vocabulary entries can be named on screen. It knows
   only what the corpus says. It is not a chatbot and is never presented as one. */
import { LLM_DATA } from './gen/llm.LLM_DATA.js';
export const LM = LLM_DATA;
export const LMM = LM.model;
export const LM_V = LMM.vocab;
export const LM_IX = Object.fromEntries(LM_V.map((w, i)=> [w, i]));
export const LM_D = LMM.d, LM_H = LMM.heads, LM_DH = LMM.d / LMM.heads, LM_CTX = LMM.ctx, LM_BOS = LMM.bos;
export const LM_W = LMM.w;

/* ---------- small linear algebra on plain arrays ---------- */
export const lmDot = (a, b)=>{ let s = 0; for(let i = 0; i < a.length; i++) s += a[i]*b[i]; return s; };
export const lmAdd = (a, b)=> a.map((x, i)=> x + b[i]);
export const lmScale = (a, k)=> a.map(x=> x*k);
export const lmLen = a => Math.sqrt(lmDot(a, a));
export const lmCos = (a, b)=>{ const d = lmLen(a)*lmLen(b); return d ? lmDot(a, b)/d : 0; };
export const lmDist = (a, b)=> Math.sqrt(a.reduce((s, x, i)=> s + (x - b[i])**2, 0));
/* a row vector times a matrix stored as rows: v (n) · M (n × m) -> m */
export function lmVM(v, M){ const m = M[0].length, out = new Array(m).fill(0); for(let k = 0; k < v.length; k++){ const r = M[k], x = v[k]; if(!x) continue; for(let j = 0; j < m; j++) out[j] += x*r[j]; } return out; }
export function lmLayerNorm(x, g, b){
  const n = x.length, mu = x.reduce((s, v)=> s + v, 0)/n, va = x.reduce((s, v)=> s + (v - mu)**2, 0)/n, inv = 1/Math.sqrt(va + 1e-5);
  return x.map((v, i)=> (v - mu)*inv*g[i] + b[i]);
}
export function lmSoftmax(z, T){
  const t = T==null ? 1 : T, s = z.map(x=> x/t), m = Math.max(...s), e = s.map(x=> Math.exp(x - m)), sum = e.reduce((a, b)=> a + b, 0);
  return e.map(x=> x/sum);
}

/* ---------- position code: the sine and cosine waves of the original transformer paper ---------- */
export function lmPosition(pos, d){
  const out = new Array(d || LM_D);
  for(let i = 0; i < out.length; i += 2){ const ang = pos / Math.pow(10000, i/out.length); out[i] = Math.sin(ang); out[i + 1] = Math.cos(ang); }
  return out;
}
export const LM_POS = Array.from({length:LM_CTX}, (_, p)=> lmPosition(p));

/* ---------- the teaching model's own word tokenizer ---------- */
/* lowercase words and full stops; a word the model never saw is reported, never guessed */
export function lmWords(text){
  const parts = String(text).toLowerCase().match(/[a-z]+|\./g) || [];
  const unknown = parts.filter(w=> !(w in LM_IX));
  return {words:parts, unknown:[...new Set(unknown)], ids:parts.filter(w=> w in LM_IX).map(w=> LM_IX[w])};
}
/* the ids the model reads: the start marker, then the words, keeping the last ctx-1 words if there are too many */
export function lmPrompt(text, ctx){
  const t = lmWords(text), room = Math.min(LM_CTX, ctx || LM_CTX) - 1, dropped = Math.max(0, t.ids.length - room);
  const ids = [LM_IX[LM_BOS], ...t.ids.slice(dropped)];
  return {ids, words:ids.map(i=> LM_V[i]), unknown:t.unknown, dropped:t.words.filter(w=> w in LM_IX).slice(0, dropped)};
}

/* ---------- the forward pass, keeping every number ----------
   ids: token ids starting with the start marker. o.causal=false lets every word see every other word (an encoder).
   Returns per position: emb, pos, x0 (their sum), the attention inputs, q/k/v, per-head scores and weights, the
   attention output, x1 (after the first residual add), the MLP's hidden layer, x2, f (final norm), logits and probs. */
export function lmForward(ids, o={}){
  if(ids.length > LM_CTX) throw new Error(`The teaching model reads at most ${LM_CTX} tokens; this input has ${ids.length}.`);
  const W = LM_W, T = ids.length, causal = o.causal!==false;
  const emb = ids.map(i=> W.emb[i].slice()), pos = ids.map((_, p)=> LM_POS[p].slice());
  const x0 = emb.map((e, p)=> lmAdd(e, pos[p]));
  const aIn = x0.map(x=> lmLayerNorm(x, W.ln1_g, W.ln1_b));
  const q = aIn.map(x=> lmVM(x, W.wq)), k = aIn.map(x=> lmVM(x, W.wk)), v = aIn.map(x=> lmVM(x, W.wv));
  const heads = [];
  for(let h = 0; h < LM_H; h++){
    const sl = r => r.slice(h*LM_DH, (h + 1)*LM_DH);
    const qh = q.map(sl), kh = k.map(sl), vh = v.map(sl);
    const scores = qh.map((qi, i)=> kh.map((kj, j)=> (!causal || j <= i) ? lmDot(qi, kj)/Math.sqrt(LM_DH) : null));
    const att = scores.map(row=>{ const live = row.map((s, j)=> s==null ? -Infinity : s), m = Math.max(...live), e = live.map(s=> s===-Infinity ? 0 : Math.exp(s - m)), z = e.reduce((a, b)=> a + b, 0); return e.map(x=> x/z); });
    const out = att.map(row=>{ const r = new Array(LM_DH).fill(0); row.forEach((w, j)=>{ if(w) for(let d = 0; d < LM_DH; d++) r[d] += w*vh[j][d]; }); return r; });
    heads.push({q:qh, k:kh, v:vh, scores, att, out});
  }
  const cat = Array.from({length:T}, (_, i)=> heads.flatMap(H=> H.out[i]));
  const attn = cat.map(x=> lmVM(x, W.wo));
  const x1 = x0.map((x, i)=> lmAdd(x, attn[i]));
  const mIn = x1.map(x=> lmLayerNorm(x, W.ln2_g, W.ln2_b));
  const hid = mIn.map(x=> lmAdd(lmVM(x, W.w1), W.b1).map(z=> Math.max(0, z)));
  const mlp = hid.map(x=> lmAdd(lmVM(x, W.w2), W.b2));
  const x2 = x1.map((x, i)=> lmAdd(x, mlp[i]));
  const f = x2.map(x=> lmLayerNorm(x, W.lnf_g, W.lnf_b));
  const logits = f.map(x=> lmAdd(lmVM(x, W.wout), W.bout));
  return {ids, words:ids.map(i=> LM_V[i]), emb, pos, x0, aIn, q, k, v, heads, cat, attn, x1, mIn, hid, mlp, x2, f, logits, probs:logits.map(z=> lmSoftmax(z))};
}
/* the next-word odds after a prompt: [{w, id, p, logit}] sorted, most likely first */
export function lmNext(ids, T){
  const F = lmForward(ids), z = F.logits[F.logits.length - 1], p = lmSoftmax(z, T);
  return p.map((x, i)=> ({w:LM_V[i], id:i, p:x, logit:z[i]})).sort((a, b)=> b.p - a.p || a.id - b.id);
}

/* ---------- sampling ---------- */
/* mulberry32: a small seeded generator, so the same seed always draws the same words */
export function lmRng(seed){ let a = seed >>> 0; return ()=>{ a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
/* keep the k most likely, or the smallest set whose odds add up to at least p, then share the odds out again */
export function lmFilter(list, o={}){
  let keep = list.slice();
  if(o.k) keep = keep.slice(0, o.k);
  if(o.p!=null && o.p < 1){ let s = 0; const out = []; for(const x of keep){ out.push(x); s += x.p; if(s >= o.p - 1e-12) break; } keep = out; }
  const z = keep.reduce((s, x)=> s + x.p, 0);
  return keep.map(x=> ({...x, q:x.p/z}));
}
export function lmDraw(kept, r){ let s = 0; for(const x of kept){ s += x.q; if(r < s) return x; } return kept[kept.length - 1]; }

/* ---------- the embedding map: the two directions along which the word vectors spread out most ---------- */
export function lmPca2(rows){
  const n = rows.length, d = rows[0].length, mean = new Array(d).fill(0);
  rows.forEach(r=> r.forEach((x, j)=> mean[j] += x/n));
  const X = rows.map(r=> r.map((x, j)=> x - mean[j]));
  const C = Array.from({length:d}, (_, i)=> Array.from({length:d}, (_, j)=> X.reduce((s, r)=> s + r[i]*r[j], 0)/n));
  const comps = [];
  for(let c = 0; c < 2; c++){
    let v = Array.from({length:d}, (_, i)=> 1 + i/d);
    for(let it = 0; it < 500; it++){
      let w = lmVM(v, C);
      comps.forEach(u=>{ const pr = lmDot(w, u); w = w.map((x, i)=> x - pr*u[i]); });
      const L = lmLen(w); v = w.map(x=> x/L);
    }
    let big = 0; v.forEach((x, i)=>{ if(Math.abs(x) > Math.abs(v[big])) big = i; });
    if(v[big] < 0) v = v.map(x=> -x);
    comps.push(v);
  }
  const share = comps.map(u=> lmDot(lmVM(u, C), u)), total = C.reduce((s, r, i)=> s + r[i], 0);
  return {comps, mean, share:share.map(x=> x/total), pts:X.map(r=> comps.map(u=> lmDot(r, u)))};
}
/* the words placed on the map: every vocabulary word except the start marker and the full stop, which are not words */
export const LM_MAPW = LM_V.filter(w=> w!==LM_BOS && w!=='.');
export let LM_MAP = null;
export function lmMap(){
  if(LM_MAP) return LM_MAP;
  const P = lmPca2(LM_MAPW.map(w=> LM_W.emb[LM_IX[w]]));
  const at = {}; LM_MAPW.forEach((w, i)=> at[w] = P.pts[i]);
  return LM_MAP = {...P, at};
}
/* the n words whose embeddings point most nearly the same way as w's */
export function lmNearest(w, n){
  const e = LM_W.emb[LM_IX[w]];
  return LM_MAPW.filter(x=> x!==w).map(x=> ({w:x, cos:lmCos(e, LM_W.emb[LM_IX[x]])})).sort((a, b)=> b.cos - a.cos).slice(0, n || 5);
}

/* ---------- byte-level BPE ----------
   Text is first cut into pieces (a word with the space before it, a single digit, a run of punctuation), as GPT-2's
   tokenizer does. Every piece starts as its UTF-8 bytes; the 256 possible bytes are the first 256 tokens. Training
   then repeatedly finds the most common pair of neighbouring tokens and merges it into one new token. Ties go to the
   pair that sorts first, so training always gives the same merges. */
export const LM_ENC = new TextEncoder();
export function lmPieces(text){ return String(text).match(/ ?[A-Za-z]+| ?[0-9]| ?[^\sA-Za-z0-9]+|\s+(?!\S)|\s+/g) || []; }
export const lmBytes = s => [...LM_ENC.encode(s)];
/* how a token looks: printable ASCII as itself with a space shown as ␣, any other byte as <0xNN> */
export function lmTokText(bytes){
  let s = '';
  for(const b of bytes){ if(b===32) s += '␣'; else if(b===10) s += '↵'; else if(b > 32 && b < 127) s += String.fromCharCode(b); else s += '<0x' + b.toString(16).toUpperCase().padStart(2, '0') + '>'; }
  return s;
}
export function lmBpeTrain(text, merges){
  const counts = new Map();
  lmPieces(text).forEach(p=> counts.set(p, (counts.get(p) || 0) + 1));
  const words = [...counts].map(([p, n])=> ({p, n, s:lmBytes(p)}));
  const vocab = Array.from({length:256}, (_, b)=> [b]);
  const out = [], history = [];
  for(let m = 0; m < merges; m++){
    const pc = new Map();
    words.forEach(W=>{ for(let i = 0; i + 1 < W.s.length; i++){ const k = W.s[i] + ' ' + W.s[i + 1]; pc.set(k, (pc.get(k) || 0) + W.n); } });
    if(!pc.size) break;
    const top = [...pc].map(([k, n])=>{ const [a, b] = k.split(' ').map(Number); return {a, b, n, t:lmTokText(vocab[a]) + lmTokText(vocab[b])}; })
      .sort((x, y)=> y.n - x.n || (x.t < y.t ? -1 : x.t > y.t ? 1 : x.a - y.a));
    const best = top[0], id = vocab.length;
    vocab.push([...vocab[best.a], ...vocab[best.b]]);
    out.push([best.a, best.b, best.n]);
    history.push(top.slice(0, 6));
    words.forEach(W=>{ const s = []; for(let i = 0; i < W.s.length; i++){ if(i + 1 < W.s.length && W.s[i]===best.a && W.s[i + 1]===best.b){ s.push(id); i++; } else s.push(W.s[i]); } W.s = s; });
  }
  return {merges:out, vocab, history, pieces:words.length, rank:new Map(out.map(([a, b], i)=> [a + ' ' + b, i]))};
}
/* encode with the first m merges (all of them when m is left out): in each piece, keep merging the neighbouring
   pair whose merge was learned earliest, until no learned pair is left */
export function lmBpeEncode(bpe, text, m){
  const lim = m==null ? bpe.merges.length : m, toks = [];
  lmPieces(text).forEach(p=>{
    let s = lmBytes(p);
    for(;;){
      let best = -1, at = -1;
      for(let i = 0; i + 1 < s.length; i++){ const r = bpe.rank.get(s[i] + ' ' + s[i + 1]); if(r!=null && r < lim && (best < 0 || r < best)){ best = r; at = i; } }
      if(best < 0) break;
      const id = 256 + best, [a, b] = bpe.merges[best], n = [];
      for(let i = 0; i < s.length; i++){ if(i + 1 < s.length && s[i]===a && s[i + 1]===b){ n.push(id); i++; } else n.push(s[i]); }
      s = n;
    }
    s.forEach(id=> toks.push({id, t:lmTokText(bpe.vocab[id]), piece:p}));
  });
  return toks;
}
export function lmBpeDecode(bpe, ids){ return new TextDecoder().decode(new Uint8Array(ids.flatMap(i=> bpe.vocab[i]))); }
/* trained once, on first use: 400 merges is enough for most words of the tokenizer text to become one token */
export const LM_BPE_MAX = 400;
export let LM_BPE = null;
export const lmBpe = ()=> LM_BPE || (LM_BPE = lmBpeTrain(LM.tokText, LM_BPE_MAX));
