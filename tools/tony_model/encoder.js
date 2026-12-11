/* Tony's on-device model, PROTOTYPE (not part of the site; see train.py). The browser half: turns a question into the
   same hashed features as tok.py and ranks the library items. tokens = the site's own tkTokens (LR_TONY_KB.tokens).
     const M = TonyModel(arrayBuffer, meta, tokens); M.rank('why is my loop endless', 40) -> [[ref, p], ...]
   Blend (frozen before the sealed set was opened): reciprocal-rank fusion of today's search and the model, equal
   weights, k 20; "covered" when today's library check finds an answer OR the model's top item has p >= 0.6. */
(function(){
  function fnv(s){ let h = 0x811c9dc5; for(let i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h >>> 0; }
  function features(toks, B){
    const f = [];
    toks.forEach((w, i)=>{
      f.push([fnv('w:' + w) % B, 1]);
      if(i) f.push([fnv('b:' + toks[i - 1] + ' ' + w) % B, 1]);
      if(w.length >= 4){ const g = '<' + w + '>'; for(let j = 0; j < g.length - 2; j++) f.push([fnv('c:' + g.slice(j, j + 3)) % B, 0.5]); }
    });
    return f;
  }
  function TonyModel(buf, meta, tokens){
    const {B, D} = meta, N = meta.units.length;
    let o = 0; const take = (n, T)=>{ const a = new T(buf, o, n); o += n * T.BYTES_PER_ELEMENT; return a; };
    const E = take(B * D, Int8Array), W = take(N * D, Int8Array);
    o = Math.ceil(o / 4) * 4;   // B*D and N*D are multiples of 4 here (D = 96)
    const Es = take(B, Float32Array), Ws = take(N, Float32Array), bias = take(N, Float32Array);
    function probs(q){
      const f = features(tokens(q), B); if(!f.length) return null;
      let tot = 0; f.forEach(x=> tot += x[1]);
      const h = new Float32Array(D);
      f.forEach(([c, w])=>{ const s = Es[c] * w / tot, r = c * D; for(let d = 0; d < D; d++) h[d] += E[r + d] * s; });
      const z = new Float32Array(N); let mx = -Infinity;
      for(let n = 0; n < N; n++){ let s = 0; const r = n * D; for(let d = 0; d < D; d++) s += W[r + d] * h[d]; z[n] = s * Ws[n] + bias[n]; if(z[n] > mx) mx = z[n]; }
      let sum = 0; for(let n = 0; n < N; n++){ z[n] = Math.exp(z[n] - mx); sum += z[n]; }
      for(let n = 0; n < N; n++) z[n] /= sum;
      return z;
    }
    function rank(q, k = 40){
      const p = probs(q); if(!p) return [];
      const idx = [...p.keys()].sort((a, b)=> p[b] - p[a]).slice(0, k);
      return idx.map(i=> [meta.units[i], p[i]]);
    }
    return {probs, rank, units:meta.units};
  }
  /* search: today's ranked units [[ref,...]] and the model's [[ref,p]] -> blended refs, best first */
  function blend(today, model, k = 3){
    const s = new Map();
    today.forEach((r, i)=> s.set(r[0], (s.get(r[0]) || 0) + 0.5 / (20 + i)));
    model.forEach((r, i)=> s.set(r[0], (s.get(r[0]) || 0) + 0.5 / (20 + i)));
    return [...s.keys()].sort((a, b)=> s.get(b) - s.get(a)).slice(0, k);
  }
  const TAU = 0.6;
  const api = {TonyModel, blend, features, fnv, TAU};
  if(typeof module!=='undefined' && module.exports) module.exports = api; else globalThis.TonyModelKit = api;
})();
