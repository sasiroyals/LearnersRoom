/* Runs LLM module code for tests/test_llm.py. Reads a JSON job on stdin, writes JSON on stdout.
   {tries:[[sim, set], …]}  -> every step's note, why, deep, metrics and log as one text per try, or its error
   {forward:[[id, …], …]}   -> the teaching model's logits for each prompt
   {bpe:{merges:n, texts:[…]}} -> the learned merges and the encoding of each text
   {pca:true}                -> the 2-D map's coordinates and component directions
   {app:{cases, quotes}}     -> schema errors for each tool-argument case, and price quotes
   {judge:true}              -> every practice exercise's verdict on its reference answer and on its common mistake
   {rag:true}                -> the help centre's chunk terms, question terms, BM25 scores, LSA singular values and embedding cosines */
const H = require('./harness.cjs');
const job = JSON.parse(require('fs').readFileSync(0, 'utf8'));
const out = {};
const strip = s => String(s == null ? '' : s).replace(/<[^>]+>/g, '').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
if (job.tries) out.tries = job.tries.map(([id, set]) => {
  const S = H.LM_SIMS[id]; if (!S) return { error: 'no simulation ' + id };
  const p = {}; S.controls.forEach(c => p[c.k] = c.def); Object.assign(p, set);
  try {
    const r = S.run(p);
    r.steps.forEach(st => S.draw(st.view, p));
    return { steps: r.steps.length, text: r.steps.map(st => [st.note, st.why, st.deep, ...(st.metrics || []).map(m => m.join(' ')), ...(st.log || []).map(l => l.join(' '))].map(strip).join('\n')).join('\n') };
  } catch (e) { return { error: e.message }; }
});
if (job.forward) out.forward = job.forward.map(ids => H.lmForward(ids).logits);
if (job.bpe) { const B = H.lmBpe(); out.bpe = { merges: B.merges.slice(0, job.bpe.merges).map(([a, b]) => [a, b]), enc: job.bpe.texts.map(t => H.lmBpeEncode(B, t).map(x => x.id)) }; }
if (job.pca) { const M = H.lmMap(); out.pca = { comps: M.comps, at: M.at }; }
if (job.rag) {
  const R = H.rag, I = R.ragIndex({}), qs = H.RAG.question.map(q => q.q);
  out.rag = { chunks: I.chunks.map(c => c.terms), qterms: qs.map(q => R.ragTerms(q)), sv: I.eig.map(e => Math.sqrt(e.val)),
    bm25: qs.map(q => I.chunks.map(c => R.ragBm25(I, R.ragTerms(q), c))), cos: qs.map(q => { const e = R.ragQ(I, q); return I.E.map(x => R.ragCos(e, x)); }) };
}
if (job.app) {
  const A = H.app;
  out.app = { tools: A.APP_TOOLS.map(t => ({ name: t.name, schema: t.inputSchema })),
    checks: job.app.cases.map(([name, args]) => A.appCheck(A.APP_TOOLS.find(t => t.name === name).inputSchema, args, '')),
    quotes: job.app.quotes.map(q => A.appQuote(q).total) };
}
if (job.judge) out.judge = H.judge.problems.map(P => { const a = H.judge.lmpJudge(P, P.solution), b = H.judge.lmpJudge(P, P.wrong);
  return { id: P.id, sol: a.ok, solWhy: a.err || a.checks.filter(c => !c.ok).map(c => c.t).join('; '), wrong: b.ok, rules: a.checks.length }; });
process.stdout.write(JSON.stringify(out));
