/* 60-llm-1-kit.js: the simulation registry and picture kit for the LLMs and AI Engineering module.

   A simulation has the same shape as the NoSQL module's (41-nosql-0-kit.js), so the same step player runs it:
     LM_SIMS[id] = { title, engine:'model'|'bpe'|'text', controls:[…], run(p) -> {steps:[…]}, draw(view, p) -> html }
   run() computes everything with 60-llm-0-engine.js; draw() turns one step into a picture. Pieces carry data-k so the
   player glides them from step to step, and groups carry data-home so a piece that changes group visibly travels. */
import { esc } from './00-core.js';
import { LM_MAPW, lmMap, lmPrompt } from './60-llm-0-engine.js';
export const LM_SIMS = {};
export const LM_ENGINES = {
  model:{name:'Teaching model', real:'Real maths on Learners Room\'s own tiny transformer: one layer, two attention heads, 7,764 weights, trained on 111 short sentences we wrote (content/llm/corpus.txt). It reads whole words and knows only those 60. Production models work the same way with billions of weights; their internal numbers are not shown here.'},
  bpe:{name:'BPE tokenizer', real:'A real byte-level BPE tokenizer (the algorithm GPT-2 introduced), trained in your browser on a short text we wrote about a bakery. Production tokenizers are trained the same way on far more text, so their pieces and ids differ.'},
  search:{name:'Search engine', real:'A real search engine running in your browser over a small help centre we wrote for a made-up bike hire shop (content/llm/kb.toml): BM25 keyword search, embeddings from latent semantic analysis (TF-IDF and an exact eigen-decomposition), cosine search, hybrid fusion, an IVF index and a sentence-level reranker. Answers are quoted from the documents by an extractive answerer, not written by a language model. Production systems use neural embedding models and an LLM; the retrieval steps are the same.'},
  app:{name:'App runtime', real:'Real application code running in your browser: JSON parsing, JSON Schema checks, the bike shop\'s tools and rules, MCP-style JSON-RPC messages, an agent loop with budgets and approvals, guardrail checks and token counts with this module\'s tokenizer. Where a real app would ask a language model to choose, fixed rules written by us or your own typed reply stand in, and the stage says so. No model is called.'},
  serve:{name:'Serving model', real:'A worked cost model, not a measurement: it counts the operations and bytes a request needs from the model\'s shape, then divides by stated round numbers for one accelerator (300 trillion operations a second, 2 TB/s of memory bandwidth, 80 GB of memory, 16-bit weights). Real servers reach a fraction of these peaks; the shapes of the curves, not the exact times, are the lesson.'},
  text:{name:'Text maths', real:'Plain counting and UTF-8 encoding of the text you type. Nothing is estimated.'},
};
export const lmF = (x, d)=>{ const t = Math.abs(x).toFixed(d==null ? 2 : d); return (x < 0 && +t ? '−' : '') + t; };
export const lmPc = x => (100*x).toFixed(x >= .995 || x < .0005 ? 0 : x < .1 ? 1 : 0) + '%';
export const lmSafe = s => esc(String(s));
/* token colour: one of five existing accent colours, chosen by id, so equal tokens always share a colour */
export const lmTone = id => 'c' + (((id % 5) + 5) % 5);

/* a token chip: its text, and optionally its id under it */
export function lmChip(text, o={}){
  return `<span class="lm-tok ${o.tone || ''}${o.cls ? ' ' + o.cls : ''}"${o.k ? ` data-k="${lmSafe(o.k)}"` : ''}${o.title ? ` title="${lmSafe(o.title)}"` : ''}><b>${lmSafe(text)}</b>${o.id!=null ? `<small class="tnum">${lmSafe(o.id)}</small>` : ''}</span>`;
}
/* a labelled row of pieces; home names the group so a piece moving between rows travels visibly */
export function lmRow(label, inner, home, o={}){
  return `<div class="lm-row${o.cls ? ' ' + o.cls : ''}" data-home="${lmSafe(home)}"><span class="lm-rl">${label}</span><div class="lm-rc">${inner}</div></div>`;
}
/* a vector as a strip of coloured cells: blue-ish for positive, warm for negative, stronger for larger */
export function lmVec(v, o={}){
  const max = o.max || Math.max(1e-9, ...v.map(Math.abs));
  return `<span class="lm-vec${o.cls ? ' ' + o.cls : ''}"${o.k ? ` data-k="${lmSafe(o.k)}"` : ''} role="img" aria-label="${lmSafe(o.label || 'vector of ' + v.length + ' numbers')}">${v.map(x=>{ const a = Math.min(1, Math.abs(x)/max);
    return `<i class="${x >= 0 ? 'p' : 'n'}" style="--a:${(a*100).toFixed(0)}%" title="${lmF(x, 3)}">${o.nums ? lmF(x, o.dec==null ? 2 : o.dec) : ''}</i>`; }).join('')}</span>`;
}
/* a matrix of weights as a heat grid: rows and cols are labels; null cells are masked (a word cannot see ahead) */
export function lmHeat(rows, cols, M, o={}){
  const max = o.max || Math.max(1e-9, ...M.flat().filter(x=> x!=null).map(Math.abs));
  return `<div class="lm-heat${o.cls ? ' ' + o.cls : ''}" style="--cols:${cols.length}" role="table" aria-label="${lmSafe(o.label || 'attention weights')}">
    <span class="lm-hc0" role="columnheader">${o.corner || ''}</span>${cols.map((c, j)=> `<span class="lm-hch${o.colHi===j ? ' hi' : ''}" role="columnheader">${lmSafe(c)}</span>`).join('')}
    ${M.map((r, i)=> `<span class="lm-hrh${o.rowHi===i ? ' hi' : ''}" role="rowheader">${lmSafe(rows[i])}</span>${r.map((x, j)=> x==null ? `<span class="lm-hx m" role="cell" title="hidden: later word"></span>`
      : `<span class="lm-hx${o.rowHi===i ? ' on' : ''}${o.dimRows && o.rowHi!=null && o.rowHi!==i ? ' dim' : ''}${x < 0 ? ' n' : ''}" role="cell" style="--a:${(Math.min(1, Math.abs(x)/max)*100).toFixed(0)}%"${o.k ? ` data-k="${lmSafe(o.k)}-${i}-${j}"` : ''}>${o.nums===false ? '' : lmF(x, o.dec==null ? 2 : o.dec)}</span>`).join('')}`).join('')}</div>`;
}
/* odds for the next word as bars; mark names words to highlight, cut names words removed by a filter */
export function lmOdds(list, o={}){
  const max = o.max || Math.max(1e-9, ...list.map(x=> x.show!=null ? x.show : x.p));
  return `<div class="lm-odds${o.cls ? ' ' + o.cls : ''}">${list.map(x=>{ const v = x.show!=null ? x.show : x.p;
    return `<div class="lm-odd${o.mark && o.mark.includes(x.w) ? ' hi' : ''}${o.cut && o.cut.includes(x.w) ? ' cut' : ''}" data-k="${lmSafe((o.k || 'o') + '-' + x.w)}"><span class="lm-ow">${lmSafe(x.w)}</span><span class="lm-ot"><i style="width:${Math.max(0, Math.min(100, 100*v/max)).toFixed(1)}%"></i></span><span class="lm-ov tnum">${o.fmt ? o.fmt(x) : lmPc(v)}</span></div>`; }).join('')}</div>`;
}
/* the embedding map: every vocabulary word at its 2-D position, chosen words lit, optional lines between them */
export function lmScatter(o={}){
  const M = lmMap(), xs = LM_MAPW.map(w=> M.at[w][0]), ys = LM_MAPW.map(w=> M.at[w][1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const px = x => 6 + 88*(x - x0)/(x1 - x0), py = y => 8 + 84*(1 - (y - y0)/(y1 - y0));
  const hi = new Set(o.hi || []), near = new Set(o.near || []), lines = o.lines || [];
  /* words whose points (nearly) coincide share one dot and one label, so a cluster reads "apple · cake · soup"
     instead of a pile of overlapping text; every word keeps its true position */
  const groups = [];
  LM_MAPW.forEach(w=>{ const x = px(M.at[w][0]), y = py(M.at[w][1]), g = groups.find(G=> Math.abs(G.x - x) < 3.2 && Math.abs(G.y - y) < 3.4);
    if(g) g.ws.push(w); else groups.push({x, y, ws:[w]}); });
  return `<div class="lm-map" role="img" aria-label="${lmSafe(o.label || 'Every word of the teaching model placed by its embedding')}">
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${lines.map(([a, b, c])=> `<line class="${c || ''}" x1="${px(M.at[a][0])}" y1="${py(M.at[a][1])}" x2="${px(M.at[b][0])}" y2="${py(M.at[b][1])}"/>`).join('')}</svg>
    ${groups.map(G=>{ const on = G.ws.some(w=> hi.has(w)), nr = G.ws.some(w=> near.has(w));
      return `<span class="lm-pt${on ? ' hi' : hi.size ? ' dim' : ''}${nr ? ' near' : ''}${G.x > 72 ? ' r' : ''}" data-k="pt-${lmSafe(G.ws[0])}" style="left:${G.x.toFixed(2)}%;top:${G.y.toFixed(2)}%"><i></i><span>${G.ws.map(w=> hi.has(w) || near.has(w) ? `<b>${lmSafe(w)}</b>` : lmSafe(w)).join(' · ')}</span></span>`; }).join('')}</div>`;
}
/* the words of a prompt for the teaching model, checked: unknown words are named rather than skipped silently */
export function lmCheck(text){
  const P = lmPrompt(text);
  if(P.unknown.length) throw new Error(`The teaching model only knows the 60 words of its stories. Not in them: ${P.unknown.join(', ')}. Try words like the, dog, found, its, sky, is, anna, ate.`);
  if(P.ids.length < 2) throw new Error('Type at least one word the model knows, like "the" or "anna".');
  return P;
}
export const LM_WORD_OPTS = ()=> LM_MAPW.map(w=> [w, w]);
/* a line chart: series = [{pts:[[x, y]…], cls}], with an optional marker at [x, y] and axis captions */
export function lmCurve(series, o={}){
  const all = series.flatMap(s=> s.pts), xs = all.map(p=> p[0]), ys = all.map(p=> p[1]).concat(o.y0!=null ? [o.y0] : []);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const X = x => 6 + 88*(x - x0)/((x1 - x0) || 1), Y = y => 10 + 78*(1 - (y - y0)/((y1 - y0) || 1));
  return `<div class="lm-chart" role="img" aria-label="${lmSafe(o.label || 'chart')}"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
    ${series.map(s=> `<polyline class="${s.cls || ''}" points="${s.pts.map(p=> `${X(p[0]).toFixed(2)},${Y(p[1]).toFixed(2)}`).join(' ')}"/>`).join('')}</svg>
    ${o.at ? `<span class="lm-dot" data-k="dot" style="left:${X(o.at[0])}%;top:${Y(o.at[1])}%"></span><span class="lm-lab" style="left:${X(o.at[0])}%;top:${Math.max(3, Y(o.at[1]) - 13)}%">${lmSafe(o.atLabel || '')}</span>` : ''}
    ${series.filter(s=> s.name).map((s, i)=> `<span class="lm-key ${s.cls || ''}" style="top:${8 + i*7}%">${lmSafe(s.name)}</span>`).join('')}
    <span class="lm-ax y">${lmSafe(o.y || '')}</span><span class="lm-ax x">${lmSafe(o.x || '')}</span></div>`;
}
