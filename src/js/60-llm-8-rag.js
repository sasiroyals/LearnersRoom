/* 60-llm-8-rag.js: a small, real search engine for track 5 ("Retrieval-augmented generation").

   It indexes the help centre of Larkfield Bike Hire (content/llm/kb.toml, written for Learners Room) in the browser:
   - chunking: by paragraph, or by windows of n words with an overlap;
   - keyword search: BM25 (k1 = 1.2, b = 0.75);
   - embeddings: latent semantic analysis (TF-IDF, then the top singular vectors of the chunk-by-word matrix, found
     with an exact Jacobi eigen-decomposition), so chunks and questions become dense vectors compared by cosine;
   - hybrid search (reciprocal rank fusion), an IVF index (k-means clusters), a reranker, query expansion;
   - an extractive answerer: it picks the best sentence from the retrieved chunks and cites it, or says it cannot
     answer. It does not write text; no language model runs in this track.
   Production systems use neural embedding models and an LLM to write the answer; the retrieval steps are the same. */
import { lmBpe, lmBpeEncode, lmRng } from './60-llm-0-engine.js';
import { LLM_DATA } from './gen/llm.LLM_DATA.js';

export const RAG = LLM_DATA.kb;
export const RAG_STOP = new Set(('a an and are as at be been but by can could did do does for from get got had has have how i if in into is it its ' +
  'me my no not of on or our so than that the their them then there these they this to up us was we were what when where which who why will ' +
  'with would you your just also any all each about after before over under per one').split(' '));

/* words → search terms: lower case, letters and digits only, common words dropped, simple plurals folded */
export function ragTerms(text){
  return String(text).toLowerCase().replace(/['’]s\b/g, '').split(/[^a-z0-9]+/).filter(w=> w && !RAG_STOP.has(w)).map(w=>
    w.length > 4 && w.endsWith('ies') ? w.slice(0, -3) + 'y' : w.length > 3 && w.endsWith('s') && !/(ss|us|is)$/.test(w) ? w.slice(0, -1) : w);
}
export const ragSentences = text => String(text).replace(/\s+/g, ' ').trim().split(/(?<=[.!?])\s+(?=[A-Z0-9])/).filter(Boolean);

/* ---------- chunking ---------- */
/* o.size = 0: one chunk per paragraph; otherwise windows of o.size words that start every (size − overlap) words */
export function ragChunks(o={}, docs){
  const out = [], size = o.size || 0, step = Math.max(1, size - (o.overlap || 0));
  (docs || RAG.doc).forEach(d=>{
    const paras = d.text.split(/\n\s*\n/).map(x=> x.replace(/\s+/g, ' ').trim()).filter(Boolean);
    const pieces = [];
    if(!size) paras.forEach(p=> pieces.push(p));
    else { const w = paras.join(' ').split(' '); for(let i = 0; i < w.length; i += step){ pieces.push(w.slice(i, i + size).join(' ')); if(i + size >= w.length) break; } }
    pieces.forEach((t, i)=> out.push({id:`${d.id}#${i + 1}`, doc:d.id, title:d.title, section:d.section, updated:d.updated, replaced:d.replaced_by || null, text:t, terms:ragTerms(d.title + ' ' + t)}));
  });
  return out;
}

/* ---------- exact eigen-decomposition of a symmetric matrix (cyclic Jacobi) ---------- */
export function ragJacobi(A0){
  const n = A0.length, A = A0.map(r=> r.slice()), V = A0.map((_, i)=> A0.map((__, j)=> i===j ? 1 : 0));
  for(let sweep = 0; sweep < 60; sweep++){
    let off = 0; for(let p = 0; p < n; p++) for(let q = p + 1; q < n; q++) off += A[p][q]*A[p][q];
    if(off < 1e-22) break;
    for(let p = 0; p < n; p++) for(let q = p + 1; q < n; q++){
      const apq = A[p][q]; if(Math.abs(apq) < 1e-14) continue;
      const th = (A[q][q] - A[p][p])/(2*apq), t = Math.sign(th || 1)/(Math.abs(th) + Math.sqrt(th*th + 1)), c = 1/Math.sqrt(t*t + 1), s = t*c;
      for(let k = 0; k < n; k++){ const akp = A[k][p], akq = A[k][q]; A[k][p] = c*akp - s*akq; A[k][q] = s*akp + c*akq; }
      for(let k = 0; k < n; k++){ const apk = A[p][k], aqk = A[q][k]; A[p][k] = c*apk - s*aqk; A[q][k] = s*apk + c*aqk; }
      for(let k = 0; k < n; k++){ const vkp = V[k][p], vkq = V[k][q]; V[k][p] = c*vkp - s*vkq; V[k][q] = s*vkp + c*vkq; }
    }
  }
  return A.map((_, i)=> ({val:A[i][i], vec:V.map(r=> r[i])})).sort((a, b)=> b.val - a.val);
}

/* ---------- the index ---------- */
export const RAG_K1 = 1.2, RAG_B = .75, RAG_DIMS = 24;
export const RAG_CACHE = {};
export const ragNorm = v => { const n = Math.sqrt(v.reduce((s, x)=> s + x*x, 0)); return n ? v.map(x=> x/n) : v.slice(); };
export function ragIndex(o={}){
  const key = JSON.stringify([o.size || 0, o.overlap || 0, o.docs ? o.docs.map(d=> d.id) : null]);
  if(RAG_CACHE[key]) return RAG_CACHE[key];
  const chunks = ragChunks(o, o.docs), N = chunks.length, df = {};
  chunks.forEach(c=> new Set(c.terms).forEach(t=> df[t] = (df[t] || 0) + 1));
  const vocab = Object.keys(df).sort(), col = Object.fromEntries(vocab.map((t, j)=> [t, j]));
  const idf = Object.fromEntries(vocab.map(t=> [t, Math.log((1 + N)/(1 + df[t])) + 1]));
  const avgdl = chunks.reduce((s, c)=> s + c.terms.length, 0)/N;
  const tfidf = terms => { const v = new Array(vocab.length).fill(0), cnt = {}; terms.forEach(t=> cnt[t] = (cnt[t] || 0) + 1);
    Object.entries(cnt).forEach(([t, n])=>{ if(t in col) v[col[t]] = (1 + Math.log(n))*idf[t]; }); return ragNorm(v); };
  const X = chunks.map(c=> tfidf(c.terms));
  /* LSA: eigenvectors of X·Xᵀ give the chunks' coordinates; V = Xᵀ·u / σ maps any word vector into the same space */
  const G = X.map(a=> X.map(b=> a.reduce((s, x, j)=> s + x*b[j], 0))), eig = ragJacobi(G).filter(e=> e.val > 1e-9).slice(0, Math.min(RAG_DIMS, N - 1));
  const V = vocab.map((_, j)=> eig.map(e=> X.reduce((s, row, i)=> s + row[j]*e.vec[i], 0)/Math.sqrt(e.val)));
  const embed = v => ragNorm(eig.map((_, k)=> v.reduce((s, x, j)=> x ? s + x*V[j][k] : s, 0)));
  const E = X.map(embed);
  const I = {key, chunks, N, df, vocab, col, idf, avgdl, tfidf, X, eig, V, embed, E, energy:eig.reduce((s, e)=> s + e.val, 0)/G.reduce((s, r, i)=> s + r[i], 0)};
  RAG_CACHE[key] = I; return I;
}
export const ragQ = (I, q)=> I.embed(I.tfidf(ragTerms(q)));
export const ragCos = (a, b)=> a.reduce((s, x, i)=> s + x*b[i], 0);

/* ---------- searching ---------- */
export function ragBm25(I, terms, c){
  const cnt = {}; c.terms.forEach(t=> cnt[t] = (cnt[t] || 0) + 1);
  return [...new Set(terms)].reduce((s, t)=>{ const f = cnt[t] || 0; if(!f || !(t in I.df)) return s;
    const idf = Math.log((I.N - I.df[t] + .5)/(I.df[t] + .5) + 1);
    return s + idf*f*(RAG_K1 + 1)/(f + RAG_K1*(1 - RAG_B + RAG_B*c.terms.length/I.avgdl)); }, 0);
}
export const ragRank = list => list.sort((a, b)=> b.score - a.score || (a.c.id < b.c.id ? -1 : 1));
/* every chunk ranked by one method: 'bm25', 'vec' (cosine of LSA vectors) or 'hybrid' (reciprocal rank fusion, k = 60) */
export function ragSearch(I, q, mode, o={}){
  const pool = o.only ? I.chunks.filter(o.only) : I.chunks;
  if(mode==='bm25'){ const t = o.terms || ragTerms(q); return ragRank(pool.map(c=> ({c, score:ragBm25(I, t, c)}))); }
  if(mode==='vec'){ const qv = ragQ(I, q); return ragRank(pool.map(c=> ({c, score:ragCos(qv, I.E[I.chunks.indexOf(c)])}))); }
  const a = ragSearch(I, q, 'bm25', o), b = ragSearch(I, q, 'vec', o), r = {};
  a.forEach((x, i)=> r[x.c.id] = {c:x.c, score:1/(61 + i), ra:i + 1});
  b.forEach((x, i)=>{ r[x.c.id].score += 1/(61 + i); r[x.c.id].rb = i + 1; });
  return ragRank(Object.values(r));
}
/* documents in the order their first chunk appears */
export const ragDocs = ranked => { const seen = new Set(), out = []; ranked.forEach(x=>{ if(!seen.has(x.c.doc)){ seen.add(x.c.doc); out.push(x.c.doc); } }); return out; };
/* recall@k (share of questions with an answering document in the top k) and mean reciprocal rank */
export function ragEval(rankFn, k){
  let hit = 0, rr = 0; const per = [];
  RAG.question.forEach(Q=>{ const docs = ragDocs(rankFn(Q.q)), pos = docs.findIndex(d=> Q.gold.includes(d));
    if(pos >= 0 && pos < k) hit++; rr += pos >= 0 ? 1/(pos + 1) : 0; per.push({Q, pos:pos + 1, top:docs[0]}); });
  return {recall:hit/RAG.question.length, mrr:rr/RAG.question.length, per};
}

/* ---------- an IVF index: k-means clusters, then search only the nearest clusters ---------- */
export function ragIvf(I, nlist, seed){
  const key = 'ivf' + nlist + ':' + seed; if(I[key]) return I[key];
  const rnd = lmRng(seed), E = I.E, d = E[0].length;
  let cent = []; const pick = new Set(); while(cent.length < nlist){ const i = Math.floor(rnd()*E.length); if(!pick.has(i)){ pick.add(i); cent.push(E[i].slice()); } }
  let assign = [];
  for(let it = 0; it < 25; it++){
    assign = E.map(v=>{ let b = 0, bs = -2; cent.forEach((c, j)=>{ const s = ragCos(v, c); if(s > bs){ bs = s; b = j; } }); return b; });
    cent = cent.map((c, j)=>{ const m = new Array(d).fill(0); let n = 0; E.forEach((v, i)=>{ if(assign[i]===j){ n++; v.forEach((x, k)=> m[k] += x); } }); return n ? ragNorm(m) : c; });
  }
  return (I[key] = {cent, assign});
}
export function ragIvfSearch(I, q, nlist, nprobe, seed){
  const F = ragIvf(I, nlist, seed), qv = ragQ(I, q);
  const near = F.cent.map((c, j)=> ({j, s:ragCos(qv, c)})).sort((a, b)=> b.s - a.s).slice(0, nprobe).map(x=> x.j);
  const pool = I.chunks.map((c, i)=> ({c, i})).filter(x=> near.includes(F.assign[x.i]));
  return {near, compared:pool.length + F.cent.length, ranked:ragRank(pool.map(x=> ({c:x.c, score:ragCos(qv, I.E[x.i])})))};
}

/* ---------- reranking: read the question against every sentence of each candidate ----------
   score = the best single sentence's cosine with the question in the LSA space (title + sentence). It is slower than the
   first stage (one vector per sentence, per question), so it only runs on the top candidates. */
export function ragRerank(I, q, cands){
  const qv = ragQ(I, q);
  return ragRank(cands.map(x=>{ const sc = ragSentences(x.c.text).map(s=> ({s, v:ragCos(qv, I.embed(I.tfidf(ragTerms(x.c.title + ' ' + s))))})).sort((a, b)=> b.v - a.v);
    return {c:x.c, score:sc[0] ? sc[0].v : 0, sent:sc[0] ? sc[0].s : '', first:x.score}; }));
}

/* ---------- query expansion: add the words whose LSA direction is closest to the question's ---------- */
export function ragExpand(I, q, n){
  const qv = ragQ(I, q), own = new Set(ragTerms(q));
  return I.vocab.map((t, j)=> ({t, s:ragCos(qv, ragNorm(I.V[j]))})).filter(x=> !own.has(x.t) && I.df[x.t] > 1).sort((a, b)=> b.s - a.s).slice(0, n);
}

/* ---------- the extractive answerer ---------- */
/* the best sentence among the top chunks, scored like the reranker; below the threshold it declines to answer */
export const RAG_MIN = .5;
export function ragAnswer(I, q, top){
  const qt = [...new Set(ragTerms(q))], qv = I.tfidf(qt), cands = [];
  top.forEach(x=> ragSentences(x.c.text).forEach(s=>{ const st = new Set(ragTerms(s)), cover = qt.length ? qt.filter(t=> st.has(t)).length/qt.length : 0;
    cands.push({s, c:x.c, cover, cos:ragCos(qv, I.tfidf(ragTerms(s))), score:cover + ragCos(qv, I.tfidf(ragTerms(s)))}); }));
  cands.sort((a, b)=> b.score - a.score);
  return {best:cands[0] || null, ok:!!cands[0] && cands[0].score >= RAG_MIN, cands};
}
export const ragTokens = text => lmBpeEncode(lmBpe(), text).length;
