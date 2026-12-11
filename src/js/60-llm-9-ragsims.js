/* 60-llm-9-ragsims.js: simulations for track 5, "Retrieval-augmented generation". All of them run the search engine in
   60-llm-8-rag.js over the Larkfield Bike Hire help centre; nothing is scripted, so new questions give new results. */
import { esc } from './00-core.js';
import { lmWords } from './60-llm-0-engine.js';
import { LM_SIMS, lmChip, lmF, lmOdds, lmPc, lmRow, lmSafe, lmVec } from './60-llm-1-kit.js';
import { lmTimeline } from './60-llm-6-infer.js';
import { RAG, RAG_MIN, ragAnswer, ragBm25, ragCos, ragEval, ragExpand, ragIndex, ragIvf, ragIvfSearch, ragQ, ragRerank, ragSearch, ragSentences, ragTerms, ragTokens } from './60-llm-8-rag.js';

export const RAG_QOPTS = ()=> RAG.question.map(Q=> [Q.id, Q.q]);
export const ragQText = id => (RAG.question.find(Q=> Q.id===id) || RAG.question[0]).q;
export const ragGold = id => (RAG.question.find(Q=> Q.id===id) || {gold:[]}).gold;
export const ragAsk = q => { const t = String(q || '').trim(); if(!t) throw new Error('Type a question for the bike hire help centre.'); return t; };
/* a retrieved chunk as a card: its id, title, text (sentence `hi` lit), score */
export function ragCard(x, o={}){
  const text = o.hi ? lmSafe(x.c.text).replace(lmSafe(o.hi), `<mark>${lmSafe(o.hi)}</mark>`) : lmSafe(x.c.text);
  return `<div class="lm-card rag-card${o.on ? ' on' : ''}${o.dim ? ' dim' : ''}" data-k="${lmSafe((o.k || 'c') + x.c.id)}"><h4><span class="rag-id">${lmSafe(x.c.id)}</span> ${lmSafe(x.c.title)}${o.score!=null ? `<span class="rag-sc tnum">${lmSafe(o.score)}</span>` : ''}</h4>${o.short ? '' : `<p class="rag-tx">${text}</p>`}${o.meta ? `<span class="lm-cap">${lmSafe(o.meta)}</span>` : ''}</div>`;
}
export const ragList = (list, o={})=> `<div class="rag-list">${list.map((x, i)=> ragCard(x, {...o, score:o.fmt ? o.fmt(x, i) : null, on:o.gold && o.gold.includes(x.c.doc), hi:o.hiOf ? o.hiOf(x) : null})).join('')}</div>`;
export const ragF = x => x.toFixed(3);

/* ---------- 1. Why retrieval ---------- */
LM_SIMS['rag'] = {
  title:'Answering from documents the model never saw', engine:'search',
  controls:[{k:'q', type:'select', label:'Question', opts:RAG_QOPTS(), def:'q1'}],
  run(p){
    const q = ragQText(p.q), I = ragIndex({}), lw = lmWords(q.toLowerCase().split(/[^a-z0-9]+/).filter(w=> /^[a-z]+$/.test(w)).join(' ')), top = ragSearch(I, q, 'hybrid').slice(0, 3), A = ragAnswer(I, q, top), steps = [];
    steps.push({note:`A customer asks: "${esc(q)}". The answer is in Larkfield Bike Hire's help centre, ${RAG.doc.length} documents written for this lesson.`, view:{s:'q', q}});
    steps.push({note:`No model was trained on these documents. Our teaching model does not even know ${lw.unknown.length} of the ${lw.words.length} words in the question (${lw.unknown.slice(0, 5).map(w=> `"${esc(w)}"`).join(', ')}${lw.unknown.length > 5 ? ', …' : ''}). A large model trained on the web would not know this shop's details either.`, view:{s:'q', q, unknown:lw.unknown},
      metrics:[['Question words the teaching model knows', `${lw.words.length - lw.unknown.length} of ${lw.words.length}`]], why:'A model only knows what was in its training data, frozen at the time it was trained. Private, new or changing facts are not in it.'});
    steps.push({note:`Retrieve: search the ${I.N} passages and keep the 3 most relevant. Top: ${top.map(x=> esc(x.c.id)).join(', ')}.`, view:{s:'top', top}, metrics:[['Passages searched', I.N], ['Kept', 3]]});
    const prompt = `Answer using only the sources below. Cite the source. If they do not contain the answer, say so.\n\n${top.map((x, i)=> `[${i + 1}] ${x.c.text}`).join('\n')}\n\nQuestion: ${q}`;
    steps.push({note:`Augment: put those passages into the prompt with an instruction to answer only from them. The prompt is ${ragTokens(prompt)} tokens (counted with the BPE tokenizer from track 1).`, view:{s:'prompt', prompt}, metrics:[['Prompt tokens', ragTokens(prompt)]]});
    steps.push({note: A.ok ? `Generate: here an extractive answerer quotes the best-matching sentence, with its source: "${esc(A.best.s)}" [${esc(A.best.c.id)}].` : 'Generate: no sentence in the passages matches well enough, so the answerer says it does not know rather than guess.',
      view:{s:'ans', top, A}, metrics:[['Answer source', A.ok ? A.best.c.id : 'none']],
      deep:'This is retrieval-augmented generation: retrieve, augment the prompt, generate. In production an LLM writes the answer from the passages. Here a transparent answerer quotes a sentence, so you can see exactly where every word comes from.'});
    return {steps};
  },
  draw(v){
    if(v.s==='q') return `<div class="lm-pad"><div class="rag-q">${lmSafe(v.q)}</div>${v.unknown ? `<p class="lm-cap">Unknown to the teaching model: ${v.unknown.map(w=> `<b>${lmSafe(w)}</b>`).join(' · ')}</p>` : ''}</div>`;
    if(v.s==='top') return `<div class="lm-pad">${ragList(v.top, {fmt:x=> 'rank ' + (v.top.indexOf(x) + 1)})}</div>`;
    if(v.s==='prompt') return `<div class="lm-pad"><pre class="rag-pr">${lmSafe(v.prompt)}</pre></div>`;
    return `<div class="lm-pad">${v.A.ok ? `<div class="rag-ans" data-k="ans">${lmSafe(v.A.best.s)} <span class="rag-id">[${lmSafe(v.A.best.c.id)}]</span></div>` : '<div class="rag-ans no" data-k="ans">I could not find that in the help centre.</div>'}${ragList(v.top, {hiOf:x=> v.A.ok && x.c.id===v.A.best.c.id ? v.A.best.s : null})}</div>`;
  },
};

/* ---------- 2. Preparing the knowledge base ---------- */
LM_SIMS['knowledge-base'] = {
  title:'Turning documents into searchable text', engine:'search',
  controls:[{k:'doc', type:'select', label:'Document', opts:RAG.doc.map(d=> [d.id, d.title]), def:'deposit'}],
  run(p){
    const d = RAG.doc.find(x=> x.id===p.doc) || RAG.doc[0], I = ragIndex({}), steps = [];
    const secs = {}; RAG.doc.forEach(x=> secs[x.section] = (secs[x.section] || 0) + 1);
    const first = ragSentences(d.text)[0], raw = first.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean), terms = ragTerms(first);
    const top = Object.entries(I.df).sort((a, b)=> b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).slice(0, 8);
    steps.push({note:`The help centre has ${RAG.doc.length} documents in ${Object.keys(secs).length} sections. Each keeps its title, section and the date it was last updated, because a good answer may depend on them.`, view:{s:'secs', secs}, metrics:Object.entries(secs).slice(0, 4)});
    steps.push({note:`"${esc(d.title)}": section ${esc(d.section)}, updated ${esc(d.updated)}${d.replaced_by ? `, replaced by "${esc(d.replaced_by)}"` : ''}. ${d.text.split(/\n\s*\n/).length} paragraph${d.text.split(/\n\s*\n/).length===1 ? '' : 's'}, ${d.text.split(/\s+/).length} words.`, view:{s:'doc', d}, metrics:[['Section', d.section], ['Updated', d.updated]]});
    steps.push({note:`For keyword search each sentence becomes terms: lower case, common words dropped, simple plurals folded. "${esc(first)}" gives ${terms.map(t=> `"${esc(t)}"`).join(', ')}.`, view:{s:'terms', raw, terms}, metrics:[['Words', raw.length], ['Terms kept', terms.length]]});
    steps.push({note:`Across all passages there are ${I.vocab.length} distinct terms. The most widespread: ${top.slice(0, 5).map(([t, n])=> `"${esc(t)}" in ${n}`).join(', ')} of ${I.N} passages.`, view:{s:'df', top, N:I.N}, metrics:[['Distinct terms', I.vocab.length], ['Passages', I.N]],
      deep:'Real pipelines also strip page furniture (menus, footers), convert PDFs and tables carefully, remove duplicates, and keep access rights with each document so users only retrieve what they may see.'});
    return {steps};
  },
  draw(v){
    if(v.s==='secs') return `<div class="lm-pad">${lmOdds(Object.entries(v.secs).map(([w, n])=> ({w, p:n})), {fmt:x=> x.p + ' docs', k:'s'})}</div>`;
    if(v.s==='doc') return `<div class="lm-pad"><div class="lm-card rag-card"><h4><span class="rag-id">${lmSafe(v.d.id)}</span> ${lmSafe(v.d.title)}</h4><span class="lm-cap">${lmSafe(v.d.section)} · updated ${lmSafe(v.d.updated)}</span>${v.d.text.split(/\n\s*\n/).map(t=> `<p class="rag-tx">${lmSafe(t)}</p>`).join('')}</div></div>`;
    if(v.s==='terms') return `<div class="lm-pad">${lmRow('Words', v.raw.map((w, i)=> lmChip(w, {k:'w' + i, cls:v.terms.some(t=> t===w || w.startsWith(t)) ? '' : 'cut'})).join(''), 'a')}${lmRow('Terms', v.terms.map((t, i)=> lmChip(t, {k:'t' + i, tone:'c0'})).join(''), 'b')}</div>`;
    return `<div class="lm-pad">${lmOdds(v.top.map(([w, n])=> ({w, p:n})), {fmt:x=> `${x.p} of ${v.N}`, k:'d', max:v.N})}</div>`;
  },
};

/* ---------- 3. Chunking ---------- */
export const RAG_SIZES = [['0', 'Paragraphs'], ['20', '20 words'], ['40', '40 words'], ['80', '80 words']];
LM_SIMS['chunking'] = {
  title:'Cutting documents into passages', engine:'search',
  controls:[
    {k:'size', type:'seg', label:'Chunk size', opts:RAG_SIZES, def:'20'},
    {k:'overlap', type:'seg', label:'Overlap', opts:[['0', 'None'], ['10', '10 words']], def:'0'},
    {k:'q', type:'select', label:'Question', opts:RAG_QOPTS(), def:'q2'},
  ],
  run(p){
    const size = +p.size, ov = size ? +p.overlap : 0, I = ragIndex({size, overlap:ov}), q = ragQText(p.q), gold = ragGold(p.q), steps = [];
    const words = I.chunks.map(c=> c.text.split(' ').length), avg = words.reduce((a, b)=> a + b, 0)/words.length;
    const mine = I.chunks.filter(c=> gold.includes(c.doc)), top = ragSearch(I, q, 'hybrid').slice(0, 3), ev = ragEval(x=> ragSearch(I, x, 'hybrid'), 3);
    const all = RAG_SIZES.map(([s, l])=>{ const J = ragIndex({size:+s, overlap:+s ? ov : 0}); return {l, N:J.N, ev:ragEval(x=> ragSearch(J, x, 'hybrid'), 3)}; });
    steps.push({note:`${size ? `Windows of ${size} words${ov ? `, each starting ${size - ov} words after the last (so ${ov} words overlap)` : ''}` : 'One chunk per paragraph'}: the ${RAG.doc.length} documents become ${I.N} chunks of about ${Math.round(avg)} words.`, view:{s:'chunks', list:mine.map(c=> ({c}))}, metrics:[['Chunks', I.N], ['Average words', Math.round(avg)]]});
    steps.push({note:`"${esc(gold[0])}" is cut into ${mine.length} chunk${mine.length===1 ? '' : 's'}. ${size && size <= 20 ? 'Small chunks can split a sentence, so the answer may be cut in half.' : 'Larger chunks keep sentences together but mix several topics in one passage.'}`, view:{s:'chunks', list:mine.map(c=> ({c}))}});
    steps.push({note:`For "${esc(q)}", the top 3: ${top.map(x=> esc(x.c.id)).join(', ')}.`, view:{s:'top', top, gold}, metrics:[['Answer in the top 3', top.some(x=> gold.includes(x.c.doc)) ? 'yes' : 'no', top.some(x=> gold.includes(x.c.doc)) ? 'good' : 'bad']]});
    const flat = ov ? ragEval(x=> ragSearch(ragIndex({size, overlap:0}), x, 'hybrid'), 3) : null;
    steps.push({note:`Over all ${RAG.question.length} test questions: ${all.map(x=> `${x.l.toLowerCase()} ${lmPc(x.ev.recall)} found in the top 3 (MRR ${ragF(x.ev.mrr)})`).join('; ')}.${flat ? ` For ${size}-word windows, the overlap moves MRR from ${ragF(flat.mrr)} without overlap to ${ragF(ev.mrr)}.` : ''}`, view:{s:'all', all, cur:RAG_SIZES.findIndex(r=> +r[0]===size)},
      metrics:[['Found in top 3', lmPc(ev.recall)], ['MRR', ragF(ev.mrr)]], why:'Chunk size is a trade-off: too small and the answer is split; too big and each passage blurs several topics and wastes prompt space.',
      deep:'MRR (mean reciprocal rank) is 1 when the right document always comes first, 0.5 when it is usually second. Real systems often chunk by headings and paragraphs, then cap the size in tokens.'});
    return {steps};
  },
  draw(v){
    if(v.s==='chunks') return `<div class="lm-pad">${ragList(v.list)}</div>`;
    if(v.s==='top') return `<div class="lm-pad">${ragList(v.top, {gold:v.gold})}</div>`;
    return `<div class="lm-pad">${lmOdds(v.all.map((x, i)=> ({w:x.l, p:x.ev.mrr})), {fmt:x=> 'MRR ' + ragF(x.p), max:1, mark:[v.all[v.cur].l], k:'m'})}</div>`;
  },
};

/* ---------- 4. Text embeddings ---------- */
LM_SIMS['text-embeddings'] = {
  title:'Meaning as a vector', engine:'search',
  controls:[
    {k:'a', type:'text', label:'Text A', def:'Can I bring my dog?'},
    {k:'b', type:'text', label:'Text B', def:'pets welcome'},
  ],
  run(p){
    const I = ragIndex({}), a = ragAsk(p.a), b = ragAsk(p.b), ta = ragTerms(a), tb = ragTerms(b), steps = [];
    const xa = I.tfidf(ta), xb = I.tfidf(tb), ea = ragQ(I, a), eb = ragQ(I, b), nz = x => x.filter(Boolean).length;
    const known = t => t.filter(w=> w in I.col);
    steps.push({note:`Text A has the terms ${ta.map(t=> `"${esc(t)}"`).join(', ') || 'none'}. As a word-count (TF-IDF) vector over all ${I.vocab.length} terms, only ${nz(xa)} ${nz(xa)===1 ? 'entry is' : 'entries are'} not zero.`, view:{s:'sparse', ta, known:known(ta)}, metrics:[['Vector length', I.vocab.length], ['Non-zero', nz(xa)]]});
    steps.push({note:`Word-count vectors only match shared words. A and B share ${ta.filter(t=> tb.includes(t)).length} term${ta.filter(t=> tb.includes(t)).length===1 ? '' : 's'}, so their cosine similarity is ${ragF(ragCos(xa, xb))}.`, view:{s:'two', a:ta, b:tb}, metrics:[['Word-count similarity', ragF(ragCos(xa, xb))]]});
    steps.push({note:`The embedding squeezes those ${I.vocab.length} numbers into ${I.eig.length} directions learned from which words appear together in the help centre (latent semantic analysis). A becomes ${I.eig.length} numbers.`, view:{s:'dense', ea, eb}, metrics:[['Dimensions', I.eig.length], ['Share of the variation kept', lmPc(I.energy)]],
      why:'Words used in the same passages ("dog", "pet", "basket") end up pointing the same way, so related texts get similar vectors even without shared words.'});
    steps.push({note:`In the embedding, A and B have similarity ${ragF(ragCos(ea, eb))}${ragCos(ea, eb) > ragCos(xa, xb) + .1 ? ', far closer than their shared words suggest' : ragCos(ea, eb) < .2 ? ': the help centre never uses their words together, so it learned no link' : ''}.`, view:{s:'dense', ea, eb, both:true}, metrics:[['Embedding similarity', ragF(ragCos(ea, eb))], ['Word-count similarity', ragF(ragCos(xa, xb))]],
      deep:'Production embedding models are neural networks trained on billions of sentence pairs, so they know far more relations (puncture ≈ flat tyre) than an LSA model learned from 25 documents. They work the same way: text in, a fixed-length vector out, compared by cosine.'});
    return {steps};
  },
  draw(v){
    if(v.s==='sparse') return `<div class="lm-pad">${lmRow('Terms', v.ta.map((t, i)=> lmChip(t, {k:'a' + i, tone:v.known.includes(t) ? 'c0' : '', cls:v.known.includes(t) ? '' : 'cut', title:v.known.includes(t) ? 'in the help centre' : 'never used in the help centre'})).join(''), 'a')}</div>`;
    if(v.s==='two') return `<div class="lm-pad">${lmRow('A', v.a.map((t, i)=> lmChip(t, {k:'a' + i, tone:v.b.includes(t) ? 'c1' : 'c0'})).join(''), 'a')}${lmRow('B', v.b.map((t, i)=> lmChip(t, {k:'b' + i, tone:v.a.includes(t) ? 'c1' : 'c2'})).join(''), 'b')}</div>`;
    return `<div class="lm-pad">${lmRow('A', lmVec(v.ea, {k:'ea'}), 'a')}${v.both ? lmRow('B', lmVec(v.eb, {k:'eb'}), 'b') : ''}</div>`;
  },
};

/* ---------- 5. Vector search ---------- */
LM_SIMS['vector-search'] = {
  title:'Finding the nearest passages', engine:'search',
  controls:[{k:'q', type:'text', label:'Question', def:'Can I bring my dog along?'}],
  run(p){
    const q = ragAsk(p.q), I = ragIndex({}), qv = ragQ(I, q), r = ragSearch(I, q, 'vec'), steps = [];
    if(!qv.some(Boolean)) throw new Error('None of these words appear in the help centre, so the question has no embedding. Try words like bike, price, dog or helmet.');
    steps.push({note:`Embed the question with the same model as the passages: ${I.eig.length} numbers.`, view:{s:'q', qv}});
    steps.push({note:`Compare it with all ${I.N} passage vectors by cosine similarity (1 = same direction, 0 = unrelated). That is ${I.N} dot products of ${I.eig.length} numbers.`, view:{s:'all', r:r.slice(0, 12)}, metrics:[['Comparisons', I.N], ['Multiply-adds', I.N*I.eig.length]]});
    steps.push({note:`Nearest: ${r.slice(0, 3).map(x=> `${esc(x.c.id)} (${ragF(x.score)})`).join(', ')}.`, view:{s:'top', top:r.slice(0, 3)}, metrics:r.slice(0, 3).map(x=> [x.c.id, ragF(x.score)]),
      why:'Checking every vector (exact or "flat" search) is simple and always finds the true nearest. It gets slow only with millions of vectors; then an index helps (next lesson).', deep:'Vector databases (pgvector, FAISS, and managed services) store the vectors and do this search. Cosine on length-1 vectors is the same as the dot product.'});
    return {steps};
  },
  draw(v){
    if(v.s==='q') return `<div class="lm-pad">${lmRow('Question', lmVec(v.qv, {k:'q'}), 'a')}</div>`;
    if(v.s==='all') return `<div class="lm-pad">${lmOdds(v.r.map(x=> ({w:x.c.id, p:Math.max(0, x.score), s:x.score})), {fmt:x=> ragF(x.s), max:1, k:'v'})}</div>`;
    return `<div class="lm-pad">${ragList(v.top, {fmt:x=> ragF(x.score)})}</div>`;
  },
};

/* ---------- 6. Vector indexes (IVF) ---------- */
LM_SIMS['vector-index'] = {
  title:'Searching only the nearest clusters', engine:'search',
  controls:[
    {k:'nlist', type:'seg', label:'Clusters', opts:[['4', '4'], ['8', '8']], def:'8'},
    {k:'nprobe', type:'seg', label:'Clusters searched', opts:[['1', '1'], ['2', '2'], ['4', '4']], def:'1'},
    {k:'q', type:'select', label:'Question', opts:RAG_QOPTS(), def:'q10'},
  ],
  run(p){
    const I = ragIndex({}), nl = +p.nlist, np = Math.min(+p.nprobe, nl), q = ragQText(p.q), F = ragIvf(I, nl, 11), steps = [];
    const sizes = F.cent.map((_, j)=> F.assign.filter(a=> a===j).length), S = ragIvfSearch(I, q, nl, np, 11), exact = ragSearch(I, q, 'vec').slice(0, 3);
    const got = S.ranked.slice(0, 3).map(x=> x.c.id), rec = exact.filter(x=> got.includes(x.c.id)).length;
    let tr = 0, tc = 0; RAG.question.forEach(Q=>{ const e = ragSearch(I, Q.q, 'vec').slice(0, 3).map(x=> x.c.id), a = ragIvfSearch(I, Q.q, nl, np, 11); tc += a.compared; tr += e.filter(id=> a.ranked.slice(0, 3).some(x=> x.c.id===id)).length/3; });
    steps.push({note:`Build the index once: k-means groups the ${I.N} passage vectors into ${nl} clusters (sizes ${sizes.join(', ')}), each with a centre.`, view:{s:'cl', sizes, near:[]}, metrics:[['Clusters', nl]]});
    steps.push({note:`A question is compared with the ${nl} centres first, then only with the passages in the nearest ${np}: ${S.compared} comparisons instead of ${I.N}.`, view:{s:'cl', sizes, near:S.near}, metrics:[['Comparisons', S.compared], ['Exact search', I.N]]});
    steps.push({note:`For "${esc(q)}" it finds ${rec} of the exact top 3${rec < 3 ? ': the rest sit in clusters it did not search' : ''}.`, view:{s:'cmp', exact, got:S.ranked.slice(0, 3)}, metrics:[['Exact top 3 found', `${rec} of 3`]]});
    steps.push({note:`Over all ${RAG.question.length} test questions: ${lmPc(tr/RAG.question.length)} of the exact top 3 found, with ${Math.round(tc/RAG.question.length)} comparisons on average instead of ${I.N}.`, view:{s:'cmp', exact, got:S.ranked.slice(0, 3)},
      metrics:[['Recall against exact search', lmPc(tr/RAG.question.length)], ['Average comparisons', Math.round(tc/RAG.question.length)]],
      why:'Approximate indexes trade a little recall for a lot of speed. Searching more clusters raises recall and cost together.', deep:'IVF is one family; HNSW (a layered graph) is the other common one. With 49 passages exact search is instant; indexes matter from about a million vectors.'});
    return {steps};
  },
  draw(v){
    if(v.s==='cl') return `<div class="lm-pad"><div class="rag-cl">${v.sizes.map((n, j)=> `<span class="rag-clb${v.near.includes(j) ? ' on' : v.near.length ? ' dim' : ''}" data-k="cl${j}"><b>cluster ${j + 1}</b>${Array.from({length:n}, ()=> '<i></i>').join('')}<small>${n}</small></span>`).join('')}</div></div>`;
    return `<div class="lm-pad lm-two"><div><p class="lm-cap">Exact search</p>${ragList(v.exact, {short:true})}</div><div><p class="lm-cap">Index</p>${ragList(v.got, {short:true, k:'g'})}</div></div>`;
  },
};

/* ---------- 7. Keyword search (BM25) ---------- */
LM_SIMS['keyword-search'] = {
  title:'Scoring passages by their words', engine:'search',
  controls:[{k:'q', type:'text', label:'Question', def:'What does error E42 mean in the app?'}],
  run(p){
    const q = ragAsk(p.q), I = ragIndex({}), t = [...new Set(ragTerms(q))], r = ragSearch(I, q, 'bm25'), v = ragSearch(I, q, 'vec'), steps = [];
    const idf = t.map(w=> ({w, df:I.df[w] || 0, idf:w in I.df ? Math.log((I.N - I.df[w] + .5)/(I.df[w] + .5) + 1) : 0}));
    const best = r[0], parts = t.map(w=> ({w, s:ragBm25(I, [w], best.c)})).filter(x=> x.s > 0);
    steps.push({note:`Terms: ${t.map(w=> `"${esc(w)}"`).join(', ')}. Rare terms count for more: ${idf.map(x=> `${esc(x.w)} in ${x.df} passage${x.df===1 ? '' : 's'}`).join(', ')}.`, view:{s:'idf', idf}, metrics:idf.slice(0, 4).map(x=> [x.w, `idf ${lmF(x.idf)}`])});
    steps.push({note:`BM25 adds up, for each term in a passage, its rarity times how often it appears (with diminishing returns, and adjusted for passage length). ${esc(best.c.id)} scores ${parts.map(x=> `${esc(x.w)} ${lmF(x.s)}`).join(' + ')} = ${lmF(best.score)}.`, view:{s:'parts', parts}, metrics:[['Top score', lmF(best.score)]]});
    const gold = best.c.doc, vpos = v.findIndex(x=> x.c.doc===gold) + 1;
    steps.push({note:`Ranking: ${r.slice(0, 3).map(x=> `${esc(x.c.id)} ${lmF(x.score)}`).join(', ')}. Embedding search puts ${esc(gold)} at rank ${vpos}.`, view:{s:'top', top:r.slice(0, 3)}, metrics:[['Rank by BM25', 1], ['Rank by embedding', vpos]],
      why:'Keyword search is exact: codes, names and numbers (E42, Mill Lane) match perfectly. It misses synonyms: "pets" will not find "dog".', deep:'BM25 (from the 1990s) is still the standard keyword ranker in Elasticsearch, OpenSearch and Lucene. k1 = 1.2 limits how much repeating a word helps; b = 0.75 evens out long and short passages.'});
    return {steps};
  },
  draw(v){
    if(v.s==='idf') return `<div class="lm-pad">${lmOdds(v.idf.map(x=> ({w:x.w, p:x.idf})), {fmt:x=> 'idf ' + lmF(x.p), k:'i'})}</div>`;
    if(v.s==='parts') return `<div class="lm-pad">${lmOdds(v.parts.map(x=> ({w:x.w, p:x.s})), {fmt:x=> lmF(x.p), k:'i'})}</div>`;
    return `<div class="lm-pad">${ragList(v.top, {fmt:x=> lmF(x.score)})}</div>`;
  },
};

/* ---------- 8. Hybrid search ---------- */
LM_SIMS['hybrid-search'] = {
  title:'Combining keyword and embedding search', engine:'search',
  controls:[{k:'q', type:'select', label:'Question', opts:RAG_QOPTS(), def:'q3'}],
  run(p){
    const I = ragIndex({}), q = ragQText(p.q), gold = ragGold(p.q), a = ragSearch(I, q, 'bm25'), b = ragSearch(I, q, 'vec'), h = ragSearch(I, q, 'hybrid'), steps = [];
    const rank = (L)=> L.findIndex(x=> gold.includes(x.c.doc)) + 1;
    const ev = m => ragEval(x=> ragSearch(I, x, m), 3), E = {bm25:ev('bm25'), vec:ev('vec'), hybrid:ev('hybrid')};
    steps.push({note:`Keyword search (BM25) for "${esc(q)}": ${a.slice(0, 3).map(x=> esc(x.c.id)).join(', ')}. The answer is at rank ${rank(a)}.`, view:{s:'one', top:a.slice(0, 5), gold, lab:'BM25'}, metrics:[['Answer rank, BM25', rank(a)]]});
    steps.push({note:`Embedding search: ${b.slice(0, 3).map(x=> esc(x.c.id)).join(', ')}. The answer is at rank ${rank(b)}.`, view:{s:'one', top:b.slice(0, 5), gold, lab:'Embedding'}, metrics:[['Answer rank, embedding', rank(b)]]});
    steps.push({note:`Reciprocal rank fusion: each passage scores 1/(60 + rank) in each list, added up. Agreement between the two lists wins: ${h.slice(0, 3).map(x=> `${esc(x.c.id)} (ranks ${x.ra} and ${x.rb})`).join(', ')}.`, view:{s:'one', top:h.slice(0, 5), gold, lab:'Hybrid', fuse:true}, metrics:[['Answer rank, hybrid', rank(h)]],
      why:'Scores from BM25 and cosine are on different scales, so adding them directly is unreliable. Fusing ranks avoids that.'});
    steps.push({note:`Over all ${RAG.question.length} questions, MRR: BM25 ${ragF(E.bm25.mrr)}, embedding ${ragF(E.vec.mrr)}, hybrid ${ragF(E.hybrid.mrr)}.`, view:{s:'ev', E}, metrics:[['MRR, BM25', ragF(E.bm25.mrr)], ['MRR, embedding', ragF(E.vec.mrr)], ['MRR, hybrid', ragF(E.hybrid.mrr)]],
      deep:'Most production RAG systems use hybrid search: keywords catch exact codes and names, embeddings catch paraphrases. The 60 in the formula is the usual default; it damps the effect of the very top ranks.'});
    return {steps};
  },
  draw(v){
    if(v.s==='ev') return `<div class="lm-pad">${lmOdds([{w:'BM25', p:v.E.bm25.mrr}, {w:'embedding', p:v.E.vec.mrr}, {w:'hybrid', p:v.E.hybrid.mrr}], {fmt:x=> 'MRR ' + ragF(x.p), max:1, k:'e'})}</div>`;
    return `<div class="lm-pad"><p class="lm-cap">${lmSafe(v.lab)}</p>${ragList(v.top, {gold:v.gold, short:true, fmt:(x, i)=> v.fuse ? `${(x.score*1000).toFixed(1)}‰ · ${x.ra} + ${x.rb}` : '#' + (i + 1)})}</div>`;
  },
};

/* ---------- 9. Metadata filtering ---------- */
LM_SIMS['metadata-filtering'] = {
  title:'Filtering by date, section and status', engine:'search',
  controls:[
    {k:'filter', type:'seg', label:'Filter', opts:[['none', 'No filter'], ['current', 'Current documents only'], ['prices', 'Section: Prices']], def:'current'},
    {k:'q', type:'select', label:'Question', opts:RAG_QOPTS(), def:'q3'},
  ],
  run(p){
    const I = ragIndex({}), q = ragQText(p.q), gold = ragGold(p.q), steps = [];
    const fl = {none:null, current:c=> !c.replaced, prices:c=> c.section==='Prices'}[p.filter];
    const raw = ragSearch(I, q, 'hybrid').slice(0, 3), f = fl ? ragSearch(I, q, 'hybrid', {only:fl}).slice(0, 3) : raw, kept = fl ? I.chunks.filter(fl).length : I.N;
    const stale = raw.filter(x=> x.c.replaced);
    steps.push({note:`Without a filter, "${esc(q)}" gets ${raw.map(x=> `${esc(x.c.id)} (${esc(x.c.updated)})`).join(', ')}.${stale.length ? ` ${esc(stale[0].c.id)} is out of date: it was replaced by ${esc(stale[0].c.replaced)}.` : ''}`, view:{s:'list', top:raw, gold}, metrics:[['Out-of-date passages in the top 3', stale.length, stale.length ? 'bad' : 'good']]});
    steps.push({note: fl ? `Filter first, then search: ${p.filter==='current' ? 'keep only documents that have not been replaced' : 'keep only the Prices section'}. ${kept} of ${I.N} passages remain.` : 'No filter: every passage can be returned, current or not.', view:{s:'list', top:raw, gold, dim:fl}, metrics:[['Passages searched', kept]]});
    steps.push({note:`Result: ${f.map(x=> `${esc(x.c.id)} (${esc(x.c.updated)})`).join(', ')}.`, view:{s:'list', top:f, gold}, metrics:[['Answer document first', gold.includes(f[0].c.doc) ? 'yes' : 'no', gold.includes(f[0].c.doc) ? 'good' : 'bad']],
      why:'Similarity alone cannot tell old from new or public from private. Metadata (date, status, section, product, permissions) can.', deep:'Vector databases support filters alongside the similarity search. Filtering by user permissions is essential so one customer can never retrieve another customer\'s documents.'});
    return {steps};
  },
  draw(v){ return `<div class="lm-pad">${ragList(v.top, {gold:v.gold, meta:null, fmt:x=> x.c.updated + (x.c.replaced ? ' · replaced' : ''), dim:false})}</div>`; },
};

/* ---------- 10. Reranking ---------- */
LM_SIMS['reranking'] = {
  title:'A second, closer look at the candidates', engine:'search',
  controls:[
    {k:'first', type:'seg', label:'First stage', opts:[['bm25', 'BM25'], ['vec', 'Embedding']], def:'bm25'},
    {k:'q', type:'select', label:'Question', opts:RAG_QOPTS(), def:'q9'},
  ],
  run(p){
    const I = ragIndex({}), q = ragQText(p.q), gold = ragGold(p.q), a = ragSearch(I, q, p.first), cand = a.slice(0, 10), rr = ragRerank(I, q, cand), steps = [];
    const rank = L => L.findIndex(x=> gold.includes(x.c.doc)) + 1;
    const e0 = ragEval(x=> ragSearch(I, x, p.first), 3), e1 = ragEval(x=>{ const s = ragSearch(I, x, p.first); return ragRerank(I, x, s.slice(0, 10)).concat(s.slice(10)); }, 3);
    steps.push({note:`The first stage (${p.first==='bm25' ? 'BM25' : 'embedding search'}) is fast and scores whole passages. It returns 10 candidates; the answer is at rank ${rank(cand) || 'not in the top 10'}.`, view:{s:'list', top:cand.slice(0, 5), gold}, metrics:[['Candidates', cand.length], ['Answer rank before', rank(cand) || '–']]});
    steps.push({note:`The reranker reads the question against every sentence of each candidate and keeps the best match. For ${esc(rr[0].c.id)}: "${esc(rr[0].sent)}" (${ragF(rr[0].score)}).`, view:{s:'sent', top:rr.slice(0, 3)}, metrics:[['Sentences read', cand.reduce((s, x)=> s + ragSentences(x.c.text).length, 0)]]});
    steps.push({note:`New order: ${rr.slice(0, 3).map(x=> esc(x.c.id)).join(', ')}. The answer moves from rank ${rank(cand) || '–'} to ${rank(rr) || '–'}.`, view:{s:'list', top:rr.slice(0, 5), gold}, metrics:[['Answer rank after', rank(rr) || '–']]});
    steps.push({note:`Over all ${RAG.question.length} questions, MRR goes from ${ragF(e0.mrr)} to ${ragF(e1.mrr)} with the reranker.`, view:{s:'ev', e0, e1}, metrics:[['MRR before', ragF(e0.mrr)], ['MRR after', ragF(e1.mrr)]],
      why:'Two stages: a cheap search over everything, then an expensive, more careful scorer over a few candidates.', deep:'Production rerankers are cross-encoders: a transformer reads the question and the passage together and outputs one relevance score. They are far stronger than this sentence matcher, and far slower, which is why they only see the top 20 to 100.'});
    return {steps};
  },
  draw(v){
    if(v.s==='ev') return `<div class="lm-pad">${lmOdds([{w:'first stage', p:v.e0.mrr}, {w:'with reranker', p:v.e1.mrr}], {fmt:x=> 'MRR ' + ragF(x.p), max:1, k:'e'})}</div>`;
    if(v.s==='sent') return `<div class="lm-pad">${ragList(v.top, {fmt:x=> ragF(x.score), hiOf:x=> x.sent})}</div>`;
    return `<div class="lm-pad">${ragList(v.top, {gold:v.gold, short:true, fmt:(x, i)=> '#' + (i + 1)})}</div>`;
  },
};

/* ---------- 11. Query rewriting ---------- */
LM_SIMS['query-rewriting'] = {
  title:'Adding related words to the question', engine:'search',
  controls:[
    {k:'q', type:'select', label:'Question', opts:RAG_QOPTS(), def:'q22'},
    {k:'n', type:'seg', label:'Words added', opts:[['2', '2'], ['4', '4'], ['8', '8']], def:'4'},
  ],
  run(p){
    const I = ragIndex({}), q = ragQText(p.q), gold = ragGold(p.q), n = +p.n, ex = ragExpand(I, q, n), t0 = ragTerms(q), t1 = t0.concat(ex.map(x=> x.t)), steps = [];
    const r0 = ragSearch(I, q, 'bm25'), r1 = ragSearch(I, q, 'bm25', {terms:t1}), rank = L => L.findIndex(x=> gold.includes(x.c.doc)) + 1;
    const e0 = ragEval(x=> ragSearch(I, x, 'bm25'), 3), e1 = ragEval(x=> ragSearch(I, x, 'bm25', {terms:ragTerms(x).concat(ragExpand(I, x, n).map(y=> y.t))}), 3);
    steps.push({note:`"${esc(q)}" gives the terms ${t0.map(t=> `"${esc(t)}"`).join(', ')}. With BM25 the answer is at rank ${rank(r0)}.`, view:{s:'terms', t0, add:[]}, metrics:[['Answer rank before', rank(r0)]]});
    steps.push({note:`Add the ${n} words whose embedding direction is closest to the question's: ${ex.map(x=> `"${esc(x.t)}"`).join(', ')}.`, view:{s:'terms', t0, add:ex}, why:'Rewriting bridges the gap between the user\'s words and the documents\' words.'});
    steps.push({note:`Search again with the longer query: the answer moves from rank ${rank(r0)} to ${rank(r1)}.`, view:{s:'cmp', a:r0.slice(0, 3), b:r1.slice(0, 3), gold}, metrics:[['Answer rank after', rank(r1)]]});
    steps.push({note:`Over all ${RAG.question.length} questions, BM25 MRR goes from ${ragF(e0.mrr)} to ${ragF(e1.mrr)}. ${e1.mrr >= e0.mrr ? 'It helps on average, though it can also pull in off-topic words.' : 'On average it hurts: added words drift off topic as often as they help.'}`, view:{s:'ev', e0, e1}, metrics:[['MRR before', ragF(e0.mrr)], ['MRR after', ragF(e1.mrr)]],
      deep:'Production systems usually ask an LLM to rewrite the question: fix spelling, resolve "it" from the chat history, split a compound question, or write a hypothetical answer to search with (HyDE). Here the expansion comes from the search engine\'s own embedding, with no language model.'});
    return {steps};
  },
  draw(v){
    if(v.s==='terms') return `<div class="lm-pad">${lmRow('Question', v.t0.map((t, i)=> lmChip(t, {k:'t' + i, tone:'c0'})).join(''), 'a')}${v.add.length ? lmRow('Added', v.add.map((x, i)=> lmChip(x.t, {k:'x' + i, tone:'c2', id:ragF(x.s)})).join(''), 'b') : ''}</div>`;
    if(v.s==='ev') return `<div class="lm-pad">${lmOdds([{w:'question as asked', p:v.e0.mrr}, {w:'with added words', p:v.e1.mrr}], {fmt:x=> 'MRR ' + ragF(x.p), max:1, k:'e'})}</div>`;
    return `<div class="lm-pad lm-two"><div><p class="lm-cap">As asked</p>${ragList(v.a, {gold:v.gold, short:true})}</div><div><p class="lm-cap">Rewritten</p>${ragList(v.b, {gold:v.gold, short:true, k:'r'})}</div></div>`;
  },
};

/* ---------- 12. Context assembly ---------- */
LM_SIMS['context-assembly'] = {
  title:'Fitting the best passages into the prompt', engine:'search',
  controls:[
    {k:'budget', type:'seg', label:'Token budget for sources', opts:[['150', '150'], ['300', '300'], ['600', '600']], def:'300'},
    {k:'k', type:'seg', label:'Passages retrieved', opts:[['3', '3'], ['5', '5'], ['8', '8']], def:'5'},
    {k:'q', type:'select', label:'Question', opts:RAG_QOPTS(), def:'q8'},
  ],
  run(p){
    const I = ragIndex({}), q = ragQText(p.q), gold = ragGold(p.q), B = +p.budget, top = ragSearch(I, q, 'hybrid').slice(0, +p.k), steps = [];
    const sized = top.map((x, i)=> ({...x, tok:ragTokens(`[${i + 1}] ${x.c.title}: ${x.c.text}`)}));
    let used = 0; const inn = [], out = [];
    sized.forEach(x=>{ if(used + x.tok <= B){ inn.push(x); used += x.tok; } else out.push(x); });
    const head = 'Answer using only the sources. Cite them like [1]. If the sources do not answer, say you do not know.';
    steps.push({note:`Retrieve ${top.length} passages and count their tokens: ${sized.map(x=> `${esc(x.c.id)} ${x.tok}`).join(', ')}.`, view:{s:'sized', sized, B, inn:[], gold}, metrics:[['Tokens if all included', sized.reduce((s, x)=> s + x.tok, 0)]]});
    steps.push({note:`Add them best first until the ${B}-token budget is full: ${inn.length} fit (${used} tokens)${out.length ? `, ${out.length} left out (${out.map(x=> esc(x.c.id)).join(', ')})` : ''}.`, view:{s:'sized', sized, B, inn:inn.map(x=> x.c.id), gold}, metrics:[['Tokens used', used], ['Passages in', inn.length], ['Answer passage in', inn.some(x=> gold.includes(x.c.doc)) ? 'yes' : 'no', inn.some(x=> gold.includes(x.c.doc)) ? 'good' : 'bad']]});
    const prompt = `${head}\n\n${inn.map((x, i)=> `[${i + 1}] ${x.c.title} (${x.c.id}, updated ${x.c.updated}): ${x.c.text}`).join('\n\n')}\n\nQuestion: ${q}`;
    steps.push({note:`The prompt: an instruction, the numbered sources with their titles and dates, then the question. ${ragTokens(prompt)} tokens in all.`, view:{s:'prompt', prompt}, metrics:[['Prompt tokens', ragTokens(prompt)]],
      why:'Numbering the sources lets the answer cite them; dates let it prefer newer information; the instruction tells it to stay inside them.', deep:'More context is not always better: models can miss facts in the middle of a long prompt, every token costs money and time, and off-topic passages invite wrong answers. Keep the budget tight and the best passages first.'});
    return {steps};
  },
  draw(v){
    if(v.s==='prompt') return `<div class="lm-pad"><pre class="rag-pr">${lmSafe(v.prompt)}</pre></div>`;
    return `<div class="lm-pad">${lmOdds(v.sized.map(x=> ({w:x.c.id, p:x.tok})), {fmt:x=> x.p + ' tokens', mark:v.inn, cut:v.inn.length ? v.sized.filter(x=> !v.inn.includes(x.c.id)).map(x=> x.c.id) : [], k:'z'})}${lmTimeline(v.sized.filter(x=> v.inn.includes(x.c.id)).map(x=> [x.c.id, x.tok, 'a']).concat([['free', Math.max(0, v.B - v.sized.filter(x=> v.inn.includes(x.c.id)).reduce((s, x)=> s + x.tok, 0)), 'w']]).filter(x=> x[1] > 0), {k:'bud', total:v.B, fmt:x=> x + ' tok', label:'token budget'})}</div>`;
  },
};

/* ---------- 13. Grounded answers ---------- */
export const RAG_ASK_OPTS = ()=> RAG_QOPTS().concat([['x1', 'Do you sell scooters?'], ['x2', 'What is the capital of France?']]);
LM_SIMS['grounded-answers'] = {
  title:'Answering only from the sources, with citations', engine:'search',
  controls:[{k:'q', type:'select', label:'Question', opts:RAG_ASK_OPTS(), def:'q12'}],
  run(p){
    const q = (RAG_ASK_OPTS().find(x=> x[0]===p.q) || RAG_ASK_OPTS()[0])[1], I = ragIndex({}), top = ragSearch(I, q, 'hybrid').slice(0, 3), A = ragAnswer(I, q, top), steps = [];
    steps.push({note:`Retrieve for "${esc(q)}": ${top.map(x=> esc(x.c.id)).join(', ')}.`, view:{s:'top', top}});
    steps.push({note:`Score every sentence in those passages: the share of the question's terms it contains plus its word-vector similarity. Best: "${esc(A.best.s)}" (${ragF(A.best.score)}).`, view:{s:'cands', c:A.cands.slice(0, 4)}, metrics:[['Sentences scored', A.cands.length], ['Best score', ragF(A.best.score)], ['Needed to answer', ragF(RAG_MIN)]]});
    steps.push({note: A.ok ? `${ragF(A.best.score)} clears the bar of ${RAG_MIN}, so the answer quotes it and cites the source: [${esc(A.best.c.id)}].` : `${ragF(A.best.score)} is below the bar of ${RAG_MIN}: the sources do not answer this, so the honest reply is "I don't know".`,
      view:{s:'ans', A, top}, metrics:[['Answered', A.ok ? 'yes' : 'no, declined']],
      why:'Grounding means every claim can be traced to a source. Declining when the sources are silent is what stops a confident made-up answer.', deep:'With an LLM, grounding is asked for in the instruction and then checked: does each sentence of the answer appear in, or follow from, a cited passage? Evaluation tools score this as "faithfulness". This lesson\'s answerer is extractive, so it can only quote, never invent; it can still quote the wrong sentence when retrieval is wrong.'});
    return {steps};
  },
  draw(v){
    if(v.s==='top') return `<div class="lm-pad">${ragList(v.top, {short:true})}</div>`;
    if(v.s==='cands') return `<div class="lm-pad">${lmOdds(v.c.map((x, i)=> ({w:x.s.length > 90 ? x.s.slice(0, 88) + '…' : x.s, p:x.score})), {fmt:x=> ragF(x.p), max:2, k:'c', cls:'rag-sents'})}</div>`;
    return `<div class="lm-pad">${v.A.ok ? `<div class="rag-ans" data-k="ans">${lmSafe(v.A.best.s)} <span class="rag-id">[${lmSafe(v.A.best.c.id)}]</span></div>` : '<div class="rag-ans no" data-k="ans">I don\'t know: the help centre does not cover this.</div>'}</div>`;
  },
};

/* ---------- 14. Retrieval evaluation ---------- */
LM_SIMS['retrieval-evaluation'] = {
  title:'Measuring retrieval on a test set', engine:'search',
  controls:[
    {k:'m', type:'seg', label:'Method', opts:[['bm25', 'BM25'], ['vec', 'Embedding'], ['hybrid', 'Hybrid'], ['rerank', 'Hybrid + rerank']], def:'hybrid'},
    {k:'k', type:'seg', label:'k', opts:[['1', '1'], ['3', '3'], ['5', '5']], def:'3'},
  ],
  run(p){
    const I = ragIndex({}), k = +p.k, fn = p.m==='rerank' ? (x=>{ const s = ragSearch(I, x, 'hybrid'); return ragRerank(I, x, s.slice(0, 10)).concat(s.slice(10)); }) : (x=> ragSearch(I, x, p.m)), E = ragEval(fn, k), steps = [];
    const miss = E.per.filter(x=> !(x.pos >= 1 && x.pos <= k));
    steps.push({note:`The test set: ${RAG.question.length} questions, each labelled with the document that answers it. Building such a set is the first job of any serious RAG project.`, view:{s:'set'}, metrics:[['Questions', RAG.question.length]]});
    steps.push({note:`Run every question. Recall@${k}: the answer is in the top ${k} for ${Math.round(E.recall*RAG.question.length)} of ${RAG.question.length} (${lmPc(E.recall)}). MRR ${ragF(E.mrr)}.`, view:{s:'per', per:E.per, k}, metrics:[[`Recall@${k}`, lmPc(E.recall)], ['MRR', ragF(E.mrr)]]});
    steps.push({note: miss.length ? `Misses: ${miss.slice(0, 4).map(x=> `"${esc(x.Q.q)}" (answer at rank ${x.pos || 'none'})`).join('; ')}${miss.length > 4 ? '; …' : ''}. Each miss is a lead: a vocabulary gap, a missing document, or a chunk cut badly.` : `No misses at k = ${k}. Try k = 1, or a weaker method, to see where it breaks.`,
      view:{s:'per', per:E.per, k, only:true}, metrics:[['Misses', miss.length]],
      why:'Measure retrieval on its own first: if the right passage is not retrieved, no model can answer correctly from it.', deep:'Other common measures: precision@k (how many retrieved passages are relevant), nDCG (rewards relevant passages near the top). For the whole pipeline, also score answer correctness and faithfulness to the sources.'});
    return {steps};
  },
  draw(v){
    if(v.s==='set') return `<div class="lm-pad"><div class="lm-sent">${RAG.question.slice(0, 10).map((Q, i)=> `<span data-k="q${i}">${lmSafe(Q.q)} → ${lmSafe(Q.gold.join(', '))}</span>`).join('')}<span>…</span></div></div>`;
    const rows = v.only ? v.per.filter(x=> !(x.pos >= 1 && x.pos <= v.k)) : v.per;
    return `<div class="lm-pad"><div class="rag-ev">${rows.map(x=> `<span class="${x.pos >= 1 && x.pos <= v.k ? 'ok' : 'no'}" data-k="e${x.Q.id}" title="${lmSafe(x.Q.q)}"><b>${lmSafe(x.Q.id)}</b><small>${x.pos || '–'}</small></span>`).join('') || '<span class="ok"><b>none</b></span>'}</div></div>`;
  },
};

/* ---------- 15. Keeping the index up to date ---------- */
LM_SIMS['index-updates'] = {
  title:'When the documents change', engine:'search',
  controls:[{k:'state', type:'seg', label:'Index', opts:[['old', 'Before the update'], ['added', 'New page added'], ['swapped', 'New page added, old removed']], def:'swapped'}],
  run(p){
    const q = ragQText('q3'), base = RAG.doc.filter(d=> d.id!=='late-2026'), docs = p.state==='old' ? base : p.state==='added' ? RAG.doc : RAG.doc.filter(d=> d.id!=='late-2025');
    const I = ragIndex({docs}), top = ragSearch(I, q, 'hybrid').slice(0, 3), A = ragAnswer(I, q, top), steps = [];
    steps.push({note:`On 1 April 2026 the shop changed its late fee and published a new page, "late-2026". The old page, "late-2025", says 5 pounds per hour.`, view:{s:'docs', st:p.state}});
    steps.push({note:`${p.state==='old' ? 'The index was built before the change' : p.state==='added' ? 'The new page is chunked, embedded and added, but the old page is still in the index' : 'The new page is added and the old one removed'}: ${I.N} passages from ${docs.length} documents.`, view:{s:'docs', st:p.state}, metrics:[['Documents indexed', docs.length], ['Passages', I.N]]});
    steps.push({note:`"${esc(q)}" now retrieves ${top.map(x=> esc(x.c.id)).join(', ')}, and the answer quotes [${esc(A.best.c.id)}]: "${esc(A.best.s)}"`, view:{s:'ans', top, A}, metrics:[['Answer comes from', A.best.c.doc, A.best.c.doc==='late-2026' ? 'good' : 'bad']],
      why:'A RAG system is only as current as its index. Adding new pages is not enough: replaced pages must be removed or marked, or the old answer keeps winning.', deep:'Production pipelines watch the source systems, re-chunk and re-embed changed documents, delete removed ones, and record a version per chunk. Changing the embedding model means re-embedding everything, because old and new vectors cannot be compared.'});
    return {steps};
  },
  draw(v){
    if(v.s==='docs') return `<div class="lm-pad lm-cmp"><div class="lm-card${v.st==='swapped' ? ' dim' : ''}"><h4><span class="rag-id">late-2025</span> ${v.st==='swapped' ? 'removed' : 'in the index'}</h4><p class="rag-tx">${lmSafe(RAG.doc.find(d=> d.id==='late-2025').text)}</p></div><div class="lm-card${v.st==='old' ? ' dim' : ' on'}"><h4><span class="rag-id">late-2026</span> ${v.st==='old' ? 'not indexed yet' : 'in the index'}</h4><p class="rag-tx">${lmSafe(RAG.doc.find(d=> d.id==='late-2026').text.split(/\n\s*\n/)[0])}</p></div></div>`;
    return `<div class="lm-pad"><div class="rag-ans" data-k="ans">${lmSafe(v.A.best.s)} <span class="rag-id">[${lmSafe(v.A.best.c.id)}]</span></div>${ragList(v.top, {short:true})}</div>`;
  },
};
