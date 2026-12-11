/* 41-nosql-6-vector.js: simulations for the vector databases track. Every number is computed by the models in
   40-nosql-4-vector.js: real distances, an exact k-nearest-neighbour scan, a real HNSW graph built point by point, a
   real IVF index on seeded k-means, BM25 and reciprocal rank fusion, scalar quantization and chunked retrieval.
   Recall is always measured against an exact search on the same points.

   The points are either small vectors built by hand with named dimensions (so every number can be read) or seeded
   2-D and 8-D point clouds (so index behaviour shows at scale). Real embedding models output hundreds of numbers;
   every scene says which kind it draws. Nothing here is a vector database product. */
import { nqBm25, nqRrf, nqWords } from './20k-kit.js';
import { nqEsc } from './39-db-player.js';
import { NqHnsw, nqCloud, nqCos, nqDot, nqEuc, nqIvf, nqKmeans, nqKnn, nqRecall } from './40-nosql-4-vector.js';
import { NQ_SIMS } from './41-nosql-0-kit.js';
import { mgFlow } from './41-nosql-2-mongo.js';
import { rdSp } from './41-nosql-4-redis.js';

export const VX_W = 600, VX_H = 360;
export const vxX = x => 22 + x*556, vxY = y => 338 - y*316;
export const vxF = n => n.toFixed(1);
/* a 2-D plane as SVG. o: {pts:[{v, c, cls, r}], links:[[va, vb, cls]], q, cent:[{v, cls, t}], ring:[v], labels:[{v, t, cls}], title, path:[v…]} */
export function vxPlane(o={}){
  const pts = (o.pts || []).map(p=> `<circle class="vx-p${p.c!=null ? ' k' + (p.c % 8) : ''}${p.cls ? ' ' + p.cls : ''}" cx="${vxF(vxX(p.v[0]))}" cy="${vxF(vxY(p.v[1]))}" r="${p.r || 3.2}"/>`).join('');
  const links = (o.links || []).map(([a, b, c])=> `<line class="vx-l${c ? ' ' + c : ''}" x1="${vxF(vxX(a[0]))}" y1="${vxF(vxY(a[1]))}" x2="${vxF(vxX(b[0]))}" y2="${vxF(vxY(b[1]))}"/>`).join('');
  const path = o.path && o.path.length > 1 ? `<polyline class="vx-path" points="${o.path.map(v=> vxF(vxX(v[0])) + ',' + vxF(vxY(v[1]))).join(' ')}"/>` : '';
  const ring = (o.ring || []).map(v=> `<circle class="vx-ring" cx="${vxF(vxX(v[0]))}" cy="${vxF(vxY(v[1]))}" r="7"/>`).join('');
  const cent = (o.cent || []).map(c=> `<g class="vx-cent${c.cls ? ' ' + c.cls : ''}"><rect x="${vxF(vxX(c.v[0]) - 6)}" y="${vxF(vxY(c.v[1]) - 6)}" width="12" height="12" rx="2"/>${c.t ? `<text x="${vxF(vxX(c.v[0]) + 9)}" y="${vxF(vxY(c.v[1]) - 8)}">${nqEsc(c.t)}</text>` : ''}</g>`).join('');
  const labels = (o.labels || []).map(l=> `<text class="vx-t${l.cls ? ' ' + l.cls : ''}" x="${vxF(vxX(l.v[0]) + 7)}" y="${vxF(vxY(l.v[1]) + 4)}">${nqEsc(l.t)}</text>`).join('');
  const q = o.q ? `<g class="vx-q"><circle cx="${vxF(vxX(o.q[0]))}" cy="${vxF(vxY(o.q[1]))}" r="7"/><text x="${vxF(vxX(o.q[0]) + 10)}" y="${vxF(vxY(o.q[1]) - 9)}">query</text></g>` : '';
  return `<figure class="vx-fig${o.cls ? ' ' + o.cls : ''}">${o.title ? `<figcaption>${o.title}</figcaption>` : ''}<svg class="vx-pl" viewBox="0 0 ${VX_W} ${VX_H}" role="img" aria-label="${nqEsc(o.aria || 'Points on a plane')}"><rect class="vx-bg" x="1" y="1" width="${VX_W - 2}" height="${VX_H - 2}" rx="10"/>${links}${path}${pts}${ring}${cent}${labels}${q}</svg></figure>`;
}
export const vxDraw = v => v.html;
/* a seeded 2-D cloud stretched to fill the plane, so clusters are easy to see */
export function vxCloud(n, seed, c){ const P = nqCloud(n, 2, seed, c), lo = [0, 1].map(d=> Math.min(...P.map(p=> p.v[d]))), hi = [0, 1].map(d=> Math.max(...P.map(p=> p.v[d])));
  P.forEach(p=> p.v = p.v.map((x, d)=> .03 + .94*(x - lo[d]) / ((hi[d] - lo[d]) || 1))); return P; }
export const vxPct = x => (100*x).toFixed(0) + '%';

/* ---------- 1. Distance: Euclidean, cosine, dot product ---------- */
/* hand-built vectors: [how much about sport, how much about cooking], longer arrows = longer texts */
export const VX_DOCS = {'match report (short)':[1.2, .15], 'match report (long)':[3.6, .5], 'recipe blog':[.3, 3.1], 'food-at-the-stadium piece':[2.1, 2.0], 'quick tip: pasta':[.15, .9], 'cricket diary':[2.6, .1]};
export const VX_Q = {sport:[1, .1], cooking:[.1, 1], both:[1, 1]};
NQ_SIMS['vec-distance'] = {
  title:'Three ways to measure "close"', engine:'vector',
  controls:[{k:'q', type:'seg', label:'Query is about', opts:[['sport', 'sport'], ['cooking', 'cooking'], ['both', 'sport and food']], def:'sport'}, {k:'metric', type:'seg', label:'Rank by', opts:[['euclidean', 'Euclidean'], ['cosine', 'cosine'], ['dot', 'dot product']], def:'euclidean'}],
  run(p){
    const q = VX_Q[p.q], docs = Object.entries(VX_DOCS).map(([n, v], i)=> ({i, n, v})), steps = [], M = 4;
    const sc = {euclidean:d=> nqEuc(d.v, q), cosine:d=> nqCos(d.v, q), dot:d=> nqDot(d.v, q)};
    const order = m => docs.slice().sort((a, b)=> m==='euclidean' ? sc[m](a) - sc[m](b) : sc[m](b) - sc[m](a));
    const draw = (o={})=>{ const S = x => 22 + x*(556/M), T = y => 338 - y*(316/M);
      const arrow = (v, cls, t)=> `<g class="vx-arw ${cls}"><line x1="${S(0)}" y1="${T(0)}" x2="${vxF(S(v[0]))}" y2="${vxF(T(v[1]))}"/><circle cx="${vxF(S(v[0]))}" cy="${vxF(T(v[1]))}" r="4"/><text x="${vxF(S(v[0]) + (S(v[0]) > 430 ? -4 : 7))}" y="${vxF(T(v[1]) - (cls==='q' ? -16 : 7))}" text-anchor="${S(v[0]) > 430 ? 'end' : 'start'}">${nqEsc(t)}</text></g>`;
      const rank = o.rank ? `<ol class="vx-rank">${o.rank.map((d, i)=> `<li class="${i===0 ? 'top' : ''}" data-k="r-${d.i}"><b>${i + 1}</b><span>${nqEsc(d.n)}</span><em>${sc[o.m](d).toFixed(2)}</em></li>`).join('')}</ol>` : '';
      return {html:`<div class="vx-split"><figure class="vx-fig"><svg class="vx-pl" viewBox="0 0 ${VX_W} ${VX_H}" role="img" aria-label="Text vectors as arrows"><rect class="vx-bg" x="1" y="1" width="${VX_W - 2}" height="${VX_H - 2}" rx="10"/><text class="vx-ax" x="${VX_W - 30}" y="${VX_H - 8}" text-anchor="end">sport →</text><text class="vx-ax" x="30" y="20">↑ cooking</text>${docs.map(d=> arrow(d.v, o.top && o.top===d.i ? 'top' : '', d.n)).join('')}${arrow(q, 'q', 'query')}</svg></figure>${rank}</div>`}; };
    steps.push({note:'Six texts as vectors built by hand: how much each is about sport (right) and about cooking (up). Longer texts have longer arrows, because they say more of the same thing.', view:draw()});
    steps.push({note:`The query is about ${p.q==='both' ? 'sport and food equally' : p.q}: a short arrow pointing ${p.q==='sport' ? 'right' : p.q==='cooking' ? 'up' : 'diagonally'}.`, view:draw(), metrics:[['Query vector', `[${q.join(', ')}]`]]});
    const names = {euclidean:'Euclidean distance (straight line, smaller is closer)', cosine:'cosine similarity (angle only, 1 = same direction)', dot:'dot product (direction × length, bigger is closer)'};
    const r = order(p.metric);
    steps.push({note:`Rank every text by ${names[p.metric]}. Winner: ${r[0].n}.`, view:draw({rank:r, m:p.metric, top:r[0].i}), metrics:r.slice(0, 3).map(d=> [d.n, sc[p.metric](d).toFixed(3)])});
    const w = {euclidean:order('euclidean')[0].n, cosine:order('cosine')[0].n, dot:order('dot')[0].n};
    steps.push({note:`Same vectors, ranked three ways: Euclidean picks ${w.euclidean}, cosine picks ${w.cosine}, dot product picks ${w.dot}. Euclidean prefers texts of similar length, cosine ignores length, dot product favours long texts.`, view:draw({rank:r, m:p.metric, top:r[0].i}), metrics:[['Euclidean', w.euclidean], ['Cosine', w.cosine], ['Dot product', w.dot]],
      deep:'Use the metric the embedding model was trained for. Many models output vectors of length 1; then cosine, dot product and Euclidean give the same ranking, and dot product is the cheapest to compute.'});
    return {steps};
  },
  draw:vxDraw,
};

/* ---------- 2. Exact search: compare with everything ---------- */
NQ_SIMS['vec-knn'] = {
  title:'Exact search compares with every vector', engine:'vector',
  controls:[{k:'n', type:'seg', label:'Vectors stored', opts:[['300', '300'], ['1000', '1,000'], ['3000', '3,000']], def:'1000'}, {k:'k', type:'range', label:'k (results)', min:1, max:10, def:5}],
  run(p){
    const n = +p.n, k = p.k, pts = vxCloud(n, 9, 6), q = [.52, .47], steps = [];
    const dot = (best, upto, cls)=> pts.map((x, i)=> ({v:x.v, c:x.c, cls: best.has(i) ? 'top' : i < upto ? 'seen' : 'dim'}));
    steps.push({note:`${n.toLocaleString('en-US')} stored vectors (a seeded 2-D cloud, so you can see them) and one query. Exact search measures the distance to every one and keeps the ${k} smallest.`, view:{html:vxPlane({pts:dot(new Set(), 0), q})}});
    [.25, .5, .75, 1].forEach(fr=>{ const upto = Math.round(n*fr), r = nqKnn(pts.slice(0, upto), q, k);
      steps.push({note: fr < 1 ? `${upto.toLocaleString('en-US')} compared so far. The best ${k} so far are ringed; they can still be beaten by vectors not yet checked.` : `All ${n.toLocaleString('en-US')} compared. ${k===1 ? 'This one is' : `These ${k} are`} guaranteed to be the true nearest: recall is 100% by definition.`,
        view:{html:vxPlane({pts:dot(new Set(r.hits.map(h=> h.i)), upto), q, ring:r.hits.map(h=> pts[h.i].v)})}, kind: fr===1 ? 'ok' : '', metrics:[['Distances computed', upto.toLocaleString('en-US')], ['Nearest distance', r.hits[0].d.toFixed(4)]]}); });
    const dims = 768, N = 1e6;
    steps.push({note:`The cost grows with every vector stored. With 1 million vectors of ${dims} numbers, one query is ${(N*dims/1e6).toLocaleString('en-US')} million multiply-adds. That is why vector databases build approximate indexes.`, view:steps[steps.length - 1].view,
      metrics:[['Here', `${n.toLocaleString('en-US')} distances of 2 numbers`], ['1M × 768 dims', `${(N*dims/1e9).toFixed(2)} billion multiply-adds per query`, 'bad']], deep:'Exact (flat) search is still the right choice for small collections, for measuring recall, and inside one filtered partition. pgvector, FAISS and most vector databases offer it.'});
    return {steps};
  },
  draw:vxDraw,
};

/* ---------- 3. HNSW: building the graph ---------- */
NQ_SIMS['vec-hnsw-build'] = {
  title:'HNSW: a graph with express lanes', engine:'vector',
  controls:[{k:'M', type:'seg', label:'M (links per point)', opts:[['2', '2'], ['4', '4'], ['8', '8']], def:'4'}],
  run(p){
    const M = +p.M, pts = vxCloud(60, 31, 4), H = new NqHnsw({M, efC:24, seed:5}), steps = [];
    const view = (upto, o={})=>{ const nodes = H.nodes.slice(0, upto), L = o.layer || 0, links = [];
      nodes.forEach(nd=> (nd.links[L] || []).forEach(j=>{ if(j < upto && j > nd.id) links.push([nd.v, H.nodes[j].v, o.fresh===nd.id || o.fresh===j ? 'new' : '']); }));
      return vxPlane({pts:nodes.map(nd=> ({v:nd.v, c:nd.L, r: (o.layer!=null ? 6 : 3) + nd.L*1.6, cls: nd.L >= L ? (o.fresh===nd.id ? 'top' : '') : 'dim'})), links:links.filter(l=> !o.layer || true), title:o.title, ring: o.fresh!=null && o.fresh < upto ? [H.nodes[o.fresh].v] : []}); };
    const marks = [1, 2, 6, 15, 30, 60];
    let at = 0;
    marks.forEach(m=>{ while(at < m){ H.add(pts[at].v); at++; } const nd = H.nodes[m - 1];
      steps.push({note: m===1 ? `The first point is the entry. Each point draws a random top layer: most stay on layer 0, a few reach layer 1, fewer layer 2 (bigger dots are higher).` : `${m} points in. Point ${m - 1} (layer ${nd.L}) searches the graph for its nearest points and links to up to ${M} of them on each of its layers.`,
        view:{html:view(m, {fresh:m - 1})}, metrics:[['Points', m], ['Top layer', H.top], ['Links of the new point (layer 0)', nd.links[0].length]]}); });
    const per = l => H.nodes.filter(nd=> nd.L >= l).length;
    const layers = H.top > 2 ? [H.top, 1, 0] : Array.from({length:H.top + 1}, (_, l)=> H.top - l);
    steps.push({note:`The finished index, layer by layer${H.top > 2 ? ` (the top layer, layer 1 and layer 0 of ${H.top + 1})` : ''}. Upper layers have few points and long links (express lanes); layer 0 has every point and short links to its true neighbours.`, view:{html:`<div class="vx-row">${layers.map(l=> view(60, {layer:l, title:`layer ${l}: ${per(l)} point${per(l)===1 ? '' : 's'}`})).join('')}</div>`},
      metrics:layers.map(l=> [`Layer ${l}`, `${per(l)} points`]), deep:`Each point's top layer is floor(−ln(random) × mL) with mL = 1/ln(M) = ${(1/Math.log(M)).toFixed(2)}, as in Malkov and Yashunin's paper. Layer 0 allows 2M = ${2*M} links per point.`});
    const avg = (H.nodes.reduce((s, nd)=> s + nd.links[0].length, 0) / H.nodes.length).toFixed(1);
    steps.push({note:`M = ${M}: on average ${avg} links per point on layer 0. ${M===2 ? 'Too few links and the graph can split into islands a search can\'t cross.' : M===8 ? 'More links mean better recall but more memory and slower inserts.' : 'A middle setting: real systems often use M = 16 for hundreds of dimensions.'}`, view:{html:view(60)}, metrics:[['Average links (layer 0)', avg], ['Memory for links', `${H.nodes.reduce((s, nd)=> s + nd.links.reduce((t, l)=> t + l.length, 0), 0)} ids`]]});
    return {steps};
  },
  draw:vxDraw,
};

/* ---------- 4. HNSW: searching ---------- */
NQ_SIMS['vec-hnsw-search'] = {
  title:'HNSW search: zoom in layer by layer', engine:'vector',
  controls:[{k:'ef', type:'seg', label:'ef_search (candidates kept)', opts:[['10', '10'], ['40', '40'], ['120', '120']], def:'40'}, {k:'q', type:'seg', label:'Query', opts:[['a', 'in a cluster'], ['b', 'between clusters']], def:'a'}],
  run(p){
    const pts = vxCloud(500, 9, 6), H = new NqHnsw({M:6, efC:32, seed:4}); pts.forEach(x=> H.add(x.v));
    const q = p.q==='a' ? pts[37].v.map(x=> x + .012) : [.45, .6], k = 10, ef = +p.ef, steps = [];
    const r = H.search(q, k, ef), ex = nqKnn(pts, q, k), rec = nqRecall(ex.hits, r.hits);
    const byL = l => r.trace.filter(t=> t.layer===l).map(t=> t.at);
    const view = (l, o={})=>{ const vis = byL(l), seen = new Set(vis); const links = [];
      if(!o.res) vis.forEach(i=> (H.nodes[i].links[l] || []).forEach(j=> links.push([H.nodes[i].v, H.nodes[j].v, seen.has(j) ? 'on' : ''])));
      return vxPlane({pts:H.nodes.map(nd=> ({v:nd.v, r: nd.L >= l ? 2.6 + l*1.4 : 1.6, cls: o.res && o.res.has(nd.id) ? 'top' : seen.has(nd.id) ? 'seen' : nd.L >= l ? '' : 'dim'})), links, q, path:o.path ? vis.map(i=> H.nodes[i].v) : null, ring:o.miss ? o.miss.map(i=> pts[i].v) : [], title:o.title}); };
    steps.push({note:`500 points in an HNSW index (M = 6, top layer ${H.top}). The search starts at the single entry point on the top layer.`, view:{html:view(H.top, {title:`layer ${H.top}`})}});
    for(let l=H.top; l>0; l--){ const v = byL(l);
      steps.push({note:`Layer ${l}: from the entry, hop to whichever linked point is closer to the query, until no link gets closer. ${v.length} point${v.length===1 ? '' : 's'} expanded; the last one is the way down.`, view:{html:view(l, {path:true, title:`layer ${l}`})}, metrics:[['Points expanded here', v.length]]}); }
    const v0 = byL(0);
    steps.push({note:`Layer 0 has every point. Keeping the ${ef} best candidates, the search explores the neighbourhood: ${v0.length} points expanded, ${r.comps} distances computed in all.`, view:{html:view(0, {title:'layer 0'})}, metrics:[['Distances computed', `${r.comps} of 500`], ['ef_search', ef]]});
    const miss = ex.hits.filter(h=> !r.hits.some(x=> x.i===h.i)).map(h=> h.i);
    steps.push({note:`Result: the ${k} best found (green). Exact search agrees on ${Math.round(rec*k)} of ${k}: recall ${vxPct(rec)}.${miss.length ? ` Ringed: the ${miss.length} true neighbour${miss.length > 1 ? 's' : ''} it missed. Raise ef_search to look wider.` : ''}`, view:{html:view(0, {res:new Set(r.hits.map(h=> h.i)), miss, title:'layer 0'})}, kind: rec===1 ? 'ok' : 'stale',
      metrics:[['Recall@10', vxPct(rec), rec===1 ? 'ok' : 'bad'], ['Distances computed', `${r.comps} (exact: 500)`], ['Work saved', vxPct(1 - r.comps/500)]],
      deep:'This is a real HNSW (Malkov and Yashunin) on these points. Recall is checked against an exact scan of all 500. Products such as pgvector, Qdrant, Weaviate, Milvus and OpenSearch expose the same knobs: M, ef_construction and ef_search.'});
    return {steps};
  },
  draw:vxDraw,
};

/* ---------- 5. IVF: clusters and nprobe ---------- */
NQ_SIMS['vec-ivf'] = {
  title:'IVF: search only the nearest clusters', engine:'vector',
  controls:[{k:'nlist', type:'seg', label:'nlist (clusters)', opts:[['4', '4'], ['8', '8'], ['16', '16']], def:'8'}, {k:'nprobe', type:'range', label:'nprobe (clusters searched)', min:1, max:4, def:1}],
  run(p){
    const pts = vxCloud(400, 17, 6), nl = +p.nlist, np = Math.min(p.nprobe, nl), steps = [], q = [.46, .42], k = 10;
    const km = nqKmeans(pts, nl, 5), ivf = nqIvf(pts, nl, 5);
    const pv = (assign, o={})=> pts.map((x, i)=> ({v:x.v, c:assign[i] < 0 ? null : assign[i], cls: o.res && o.res.has(i) ? 'top' : o.on && !o.on.has(assign[i]) ? 'dim' : ''}));
    steps.push({note:`400 vectors. IVF first groups them with k-means into nlist = ${nl} clusters, each with a centre (square).`, view:{html:vxPlane({pts:pts.map(x=> ({v:x.v}))})}});
    const shown = km.steps.length <= 4 ? km.steps : [km.steps[0], km.steps[1], km.steps[Math.floor(km.steps.length/2)], km.steps[km.steps.length - 1]];
    shown.forEach((s, i)=> steps.push({note: i===0 ? 'k-means round 1: every vector joins its nearest centre, then each centre moves to the middle of its members.' : `Round ${km.steps.indexOf(s) + 1}: ${s.moved} vector${s.moved===1 ? '' : 's'} changed cluster.${s.moved===0 ? ' Nothing moved: the clusters are final.' : ''}`,
      view:{html:vxPlane({pts:pv(s.assign), cent:s.cent.map((c, j)=> ({v:c, cls:'k' + (j % 8)}))})}, metrics:[['Round', km.steps.indexOf(s) + 1], ['Vectors that moved', s.moved]]}));
    const order = ivf.cent.map((c, j)=> ({j, d:nqEuc(q, c)})).sort((a, b)=> a.d - b.d), probe = new Set(order.slice(0, np).map(o=> o.j));
    steps.push({note:`A query arrives. Step 1: compare it with the ${nl} centres only. The nearest ${np} (nprobe) are chosen.`, view:{html:vxPlane({pts:pv(km.assign, {on:probe}), q, cent:ivf.cent.map((c, j)=> ({v:c, cls:'k' + (j % 8) + (probe.has(j) ? ' on' : ' off'), t: probe.has(j) ? `#${order.findIndex(o=> o.j===j) + 1}` : ''}))})}, metrics:[['Distances so far', nl]]});
    const r = ivf.search(q, k, np), ex = nqKnn(pts, q, k), rec = nqRecall(ex.hits, r.hits), miss = ex.hits.filter(h=> !r.hits.some(x=> x.i===h.i)).map(h=> pts[h.i].v);
    steps.push({note:`Step 2: scan only the vectors in ${np===1 ? 'that cluster' : `those ${np} clusters`}: ${r.comps - nl} of 400. Recall ${vxPct(rec)}.${miss.length ? ` Ringed: true neighbours sitting just over a cluster border, in a list that wasn't searched. Raise nprobe.` : ''}`,
      view:{html:vxPlane({pts:pv(km.assign, {on:probe, res:new Set(r.hits.map(h=> h.i))}), q, ring:miss, cent:ivf.cent.map((c, j)=> ({v:c, cls:'k' + (j % 8) + (probe.has(j) ? ' on' : ' off')}))})}, kind: rec===1 ? 'ok' : 'stale',
      metrics:[['Recall@10', vxPct(rec), rec===1 ? 'ok' : 'bad'], ['Distances computed', `${r.comps} of 400`], ['Lists searched', `${np} of ${nl}`]],
      deep:'IVF is used by FAISS (IndexIVFFlat) and pgvector (ivfflat, where nprobe is ivfflat.probes). Its lists are built from the data at index time, so a big change in the data calls for a rebuild.'});
    return {steps};
  },
  draw:vxDraw,
};

/* ---------- 6. The recall / speed trade-off ---------- */
NQ_SIMS['vec-tradeoff'] = {
  title:'Recall versus work', engine:'vector',
  controls:[{k:'index', type:'seg', label:'Show', opts:[['both', 'HNSW and IVF'], ['hnsw', 'HNSW only'], ['ivf', 'IVF only']], def:'both'}],
  run(p){
    const pts = nqCloud(1500, 2, 9, 6), qs = nqCloud(30, 2, 123, 6), k = 10, N = pts.length, steps = [];
    const H = new NqHnsw({M:8, efC:40, seed:4}); pts.forEach(x=> H.add(x.v));
    const ivf = nqIvf(pts, 24, 5), exact = qs.map(q=> nqKnn(pts, q.v, k).hits);
    const run = (fn)=>{ let r = 0, c = 0; qs.forEach((q, i)=>{ const o = fn(q.v); r += nqRecall(exact[i], o.hits); c += o.comps; }); return {rec:r/qs.length, work:c/qs.length/N}; };
    const series = [];
    if(p.index!=='ivf') series.push({id:'hnsw', name:'HNSW', knob:'ef', pts:[10, 20, 40, 80, 160].map(ef=> ({knob:ef, ...run(q=> H.search(q, k, ef))}))});
    if(p.index!=='hnsw') series.push({id:'ivf', name:'IVF (24 lists)', knob:'nprobe', pts:[1, 2, 4, 8].map(np=> ({knob:np, ...run(q=> ivf.search(q, k, np))}))});
    const chart = upto =>{ const X = w => 60 + w*520/ .6, Y = r => 320 - (r - .5)*560; let done = 0;
      const body = series.map(s=>{ const shown = s.pts.slice(0, Math.max(0, upto - done)); done += s.pts.length;
        return `<polyline class="vx-curve ${s.id}" points="${shown.map(x=> vxF(X(Math.min(x.work, .6))) + ',' + vxF(Y(Math.max(x.rec, .5)))).join(' ')}"/>${shown.map((x, xi)=> `<g class="vx-dot ${s.id}"><circle cx="${vxF(X(Math.min(x.work, .6)))}" cy="${vxF(Y(Math.max(x.rec, .5)))}" r="5"/><text x="${vxF(X(Math.min(x.work, .6)) + 6)}" y="${vxF(Y(Math.max(x.rec, .5)) + (s.id==='ivf' ? -10 : xi % 2 ? -10 : 18))}">${x.knob}</text></g>`).join('')}`; }).join('');
      const grid = [.5, .6, .7, .8, .9, 1].map(r=> `<line class="vx-grid" x1="60" x2="580" y1="${Y(r)}" y2="${Y(r)}"/><text class="vx-ax" x="52" y="${Y(r) + 4}" text-anchor="end">${r*100}%</text>`).join('') + [0, .1, .2, .3, .4, .5, .6].map(w=> `<text class="vx-ax" x="${X(w)}" y="342" text-anchor="middle">${w*100}%</text>`).join('');
      return {html:`<figure class="vx-fig"><svg class="vx-pl" viewBox="0 0 ${VX_W} ${VX_H}" role="img" aria-label="Recall against work"><rect class="vx-bg" x="1" y="1" width="${VX_W - 2}" height="${VX_H - 2}" rx="10"/>${grid}<text class="vx-ax" x="320" y="356" text-anchor="middle">share of the 1,500 vectors compared (exact search = 100%)</text><text class="vx-ax" x="14" y="20">recall@10</text>${body}</svg><figcaption class="vx-leg">${series.map(s=> `<span class="${s.id}"><i></i>${s.name} (labels: ${s.knob})</span>`).join('')}</figcaption></figure>`}; };
    steps.push({note:'1,500 vectors, 30 test queries. For each setting, average recall@10 (how many of the true 10 nearest were found) against how much of the collection was compared.', view:chart(0)});
    let n = 0; series.forEach(s=> s.pts.forEach(x=>{ n++; steps.push({note:`${s.name}, ${s.knob} = ${x.knob}: recall ${vxPct(x.rec)} after comparing ${(100*x.work).toFixed(1)}% of the vectors.`, view:chart(n), metrics:[['Recall@10', vxPct(x.rec)], ['Work vs exact', (100*x.work).toFixed(1) + '%']]}); }));
    const best = series.map(s=> s.pts.find(x=> x.rec >= .95)).filter(Boolean);
    const flat = series.filter(s=> s.pts.length > 2 && s.pts[s.pts.length - 1].rec - s.pts[s.pts.length - 3].rec < .005).map(s=> s.name);
    steps.push({note:`Every index trades recall for work: turn the knob up and the work always rises, while recall climbs and then levels off${flat.length ? ` (${flat.join(' and ')} stops near ${vxPct(series.find(s=> s.name===flat[0]).pts.slice(-1)[0].rec)} here: a few true neighbours sit where the search never reaches)` : ''}. ${best.length ? `95% recall costs ${best.map((b, i)=> `${series[i].name} ${(100*b.work).toFixed(1)}%`).join(', ')} of an exact scan here.` : ''} Pick the point your product can live with, and measure it on your own data.`, view:chart(n),
      deep:'Measured on this seeded 2-D cloud with real HNSW and IVF indexes. In hundreds of dimensions the curves keep their shape but shift; the only way to know is to measure recall on a sample of your queries against exact search.'});
    return {steps};
  },
  draw:vxDraw,
};

/* ---------- 7. Filtered search ---------- */
NQ_SIMS['vec-filter'] = {
  title:'Filters: before or after the search?', engine:'vector',
  controls:[{k:'mode', type:'seg', label:'Filter', opts:[['post', 'after: top 5, then filter'], ['over', 'after: top 40, then filter'], ['pre', 'before: filter, then search']], def:'post'}, {k:'cat', type:'seg', label:'Only category', opts:[['books', 'books'], ['food', 'food']], def:'books'}],
  run(p){
    const pts = vxCloud(300, 21, 6), q = [.55, .5], k = 5, steps = [], keep = x=> x.cat===p.cat;
    const share = pts.filter(keep).length;
    const view = (o={})=> ({html:vxPlane({pts:pts.map((x, i)=> ({v:x.v, cls: o.res && o.res.has(i) ? 'top' : o.cand && o.cand.has(i) ? (keep(x) ? 'seen' : 'bad') : keep(x) ? 'cat' : 'dim'})), q, ring:o.ring || []})});
    steps.push({note:`300 products as vectors; ${share} are ${p.cat} (highlighted). The user wants the ${k} nearest that are ${p.cat}.`, view:view()});
    const truth = nqKnn(pts, q, k, 'euclidean', keep).hits;
    if(p.mode==='pre'){
      const r = nqKnn(pts, q, k, 'euclidean', keep);
      steps.push({note:`Filter first: only the ${share} matching vectors are compared. Always ${k} results, and exactly the right ones.`, view:view({res:new Set(r.hits.map(h=> h.i))}), kind:'ok', metrics:[['Results', `${r.hits.length} of ${k}`, 'ok'], ['Distances computed', r.comps]]});
      steps.push({note:'The catch: with an index, filtering first breaks the graph or lists into the matching subset. Narrow filters work best as a scan of the subset; broad ones need the index to filter while it searches.', view:view({res:new Set(r.hits.map(h=> h.i))}),
        deep:'Databases handle this differently: pgvector applies WHERE after the index returns candidates (iterative scans help), Qdrant and Weaviate filter inside the HNSW search, and many pick a plan by how selective the filter is.'});
    } else {
      const fetch = p.mode==='post' ? k : 40, top = nqKnn(pts, q, fetch).hits, kept = top.filter(h=> keep(pts[h.i])).slice(0, k);
      const missing = truth.filter(h=> !kept.some(x=> x.i===h.i));
      steps.push({note:`Search first: the index returns the ${fetch} nearest of any category (ringed red if not ${p.cat}).`, view:view({cand:new Set(top.map(h=> h.i))}), metrics:[['Candidates', fetch], [`Of them ${p.cat}`, top.filter(h=> keep(pts[h.i])).length]]});
      steps.push({note:`Then drop the ones that aren't ${p.cat}: ${kept.length} of ${k} left.${kept.length < k ? ` The user asked for ${k} and gets ${kept.length}, although ${share} matching products exist.` : ' Enough this time, because the search fetched extra.'}`, view:view({res:new Set(kept.map(h=> h.i)), ring:missing.map(h=> pts[h.i].v)}), kind: kept.length < k ? 'fail' : 'ok',
        metrics:[['Results', `${kept.length} of ${k}`, kept.length < k ? 'bad' : 'ok'], ['Right answers missed', missing.length, missing.length ? 'bad' : 'ok']]});
      steps.push({note: p.mode==='post' ? 'Post-filtering silently returns too few results whenever the filter is selective. Fetch more candidates (try "top 40"), or filter before.' : kept.length < k ? `Fetching 8 times as many helped, but ${kept.length} of ${k} is still short: only filtering before, or inside, the search guarantees ${k}.` : 'Fetching extra fixes it here, at the cost of more work, and only if the filter isn\'t much narrower than the extra you fetch.', view:view({res:new Set(kept.map(h=> h.i))})});
    }
    return {steps};
  },
  draw:vxDraw,
};

/* ---------- 8. Hybrid search: keywords + vectors + rank fusion ---------- */
/* hand-built vectors: [outdoors, footwear, keeps you dry] */
export const VX_SHOP = [
  {id:'d1', t:'TX-90 trail running shoe, light mesh', v:[.8, .9, .1]},
  {id:'d2', t:'Waterproof hiking boot with sealed lining', v:[.9, .9, .9]},
  {id:'d3', t:'Rain jacket, packable, taped seams', v:[.8, 0, .95]},
  {id:'d4', t:'Leather office shoe, size 44', v:[0, .9, .1]},
  {id:'d5', t:'Wellington boots for gardening in the rain', v:[.5, .8, .9]},
  {id:'d6', t:'Compact umbrella, wind resistant', v:[.3, 0, .8]},
  {id:'d7', t:'Wool hiking socks, two pairs', v:[.7, .5, .1]},
  {id:'d8', t:'Waterproof phone case', v:[.3, 0, .7]},
];
export const VX_HQ = {code:{t:'TX-90', v:[.7, .8, .2]}, meaning:{t:'something to stay dry on a walk', v:[.8, .3, .9]}, both:{t:'waterproof boots', v:[.7, .85, .85]}};
NQ_SIMS['vec-hybrid'] = {
  title:'Hybrid search: keywords and meaning', engine:'vector',
  controls:[{k:'q', type:'seg', label:'Search for', opts:[['code', '"TX-90"'], ['meaning', '"something to stay dry on a walk"'], ['both', '"waterproof boots"']], def:'meaning'}],
  run(p){
    const Q = VX_HQ[p.q], docs = VX_SHOP, steps = [], K = 4;
    const bm = nqBm25(docs.map(d=> d.t), Q.t).filter(x=> x.s > 0).sort((a, b)=> b.s - a.s).map(x=> ({id:docs[x.i].id, s:x.s}));
    const vec = docs.map(d=> ({id:d.id, s:nqCos(d.v, Q.v)})).sort((a, b)=> b.s - a.s);
    const fused = nqRrf([bm.map(x=> x.id), vec.slice(0, 6).map(x=> x.id)]);
    const T = id => docs.find(d=> d.id===id).t;
    const col = (id, title, cap, list, fmt, o={})=> ({id, title, cap, docs:list.slice(0, K).map((x, i)=> ({d:{}, k:'h-' + x.id, cls: o.hl && o.hl.has(x.id) ? 'fresh' : '', text:`${rdSp('#' + (i + 1), 1)}${rdSp(T(x.id))}${rdSp(fmt(x))}`})), empty:'no matches'});
    const cols = (stage)=> [col('kw', 'Keyword (BM25)', `${bm.length} match${bm.length===1 ? '' : 'es'}`, stage >= 1 ? bm : [], x=> x.s.toFixed(2), {}), col('vec', 'Vector (cosine)', 'top 6', stage >= 2 ? vec : [], x=> x.s.toFixed(3)), ...(stage >= 3 ? [{...col('rrf', 'Fused (RRF, k = 60)', 'final', fused, x=> x.s.toFixed(4), {hl:new Set(fused.slice(0, 1).map(x=> x.id))}), gate:'fuse', cls:'dd-out'}] : [])];
    const view = s => ({cols:cols(s), cls:'dd-flow vx-hy', legend:'rank · product · score'});
    steps.push({note:`The shopper types "${nqEsc(Q.t)}". Eight products; each has its text and a vector built by hand from three qualities (outdoors, footwear, keeps you dry).`, view:view(0)});
    steps.push({note: bm.length ? `Keyword search (BM25) scores products by the query's words, weighting rare words higher: ${bm.length} product${bm.length > 1 ? 's share' : ' shares'} a word with the query.` : 'Keyword search (BM25) finds nothing: no product contains any of these words.', view:view(1), kind: bm.length ? '' : 'stale', metrics:bm.slice(0, 3).map(x=> [T(x.id), x.s.toFixed(3)])});
    steps.push({note:`Vector search ranks every product by cosine similarity to the query's vector, so related products score well even with no shared words.`, view:view(2), metrics:vec.slice(0, 3).map(x=> [T(x.id), x.s.toFixed(3)])});
    steps.push({note:`Reciprocal rank fusion adds 1/(60 + rank) from each list. Items near the top of both lists rise; scores don't need to be comparable. Winner: ${T(fused[0].id)}.`, view:view(3), kind:'ok', metrics:fused.slice(0, 3).map(x=> [T(x.id), x.s.toFixed(4)])});
    steps.push({note: p.q==='code' ? 'Exact codes, names and numbers are where keywords win: vectors blur "TX-90" into "some running shoe". Hybrid keeps the exact hit on top.' : p.q==='meaning' ? 'Here meaning wins: no shared words, but the vectors know a rain jacket keeps you dry. Hybrid keeps that answer even when keywords are empty.' : 'When both agree, fusion makes the shared favourite a clear winner.', view:view(3),
      deep:'BM25 here uses k1 = 1.2 and b = 0.75 over these eight texts. Elasticsearch/OpenSearch, Weaviate, Qdrant, MongoDB Atlas and pgvector with full-text search all offer a way to combine the two lists; RRF with k = 60 is a common default.'});
    return {steps};
  },
  draw:v=> mgFlow(v.cols, v) + (v.legend ? `<p class="dd-legend">${v.legend}</p>` : ''),
};

/* ---------- 9. Quantization ---------- */
NQ_SIMS['vec-quant'] = {
  title:'Quantization: smaller vectors', engine:'vector',
  controls:[{k:'bits', type:'seg', label:'Bits per number', opts:[['32', '32 (float)'], ['8', '8'], ['4', '4'], ['1', '1 (binary)']], def:'8'}, {k:'rescore', type:'seg', label:'Rescore top 40 with full vectors', opts:[['no', 'no'], ['yes', 'yes']], def:'no'}],
  run(p){
    const D = 8, pts = nqCloud(1000, D, 41, 8), qs = nqCloud(30, D, 77, 8), b = +p.bits, k = 10, steps = [];
    const lv = 2**Math.min(b, 16), qz = v => b >= 32 ? v.slice() : b===1 ? v.map(x=> x >= .5 ? 1 : 0) : v.map(x=> Math.round(x*(lv - 1)) / (lv - 1));
    const Z = pts.map(x=> ({v:qz(x.v)}));
    let rec = 0; qs.forEach(q=>{ const ex = nqKnn(pts, q.v, k).hits; let got = nqKnn(Z, qz(q.v), p.rescore==='yes' ? 40 : k).hits; if(p.rescore==='yes') got = got.map(h=> ({i:h.i, d:nqEuc(pts[h.i].v, q.v)})).sort((a, c)=> a.d - c.d).slice(0, k); rec += nqRecall(ex, got); });
    rec /= qs.length;
    const one = pts[3].v, oneQ = qz(one), bytes = D*b/8;
    const cells = (v, cls)=> `<div class="vx-vec ${cls}">${v.map((x, i)=> `<span data-k="${cls}${i}" style="--h:${(x*100).toFixed(0)}%"><i></i><em>${b===1 && cls==='z' ? x : x.toFixed(b >= 32 || cls==='f' ? 3 : b >= 8 ? 3 : 2)}</em></span>`).join('')}</div>`;
    const view = (o={})=> ({html:`<div class="vx-qz"><div class="vx-qrow"><b>original (32-bit floats)</b>${cells(one, 'f')}</div>${o.z ? `<div class="vx-qrow"><b>${b >= 32 ? 'stored as is' : `stored in ${b} bit${b > 1 ? 's' : ''} each`}</b>${cells(oneQ, 'z')}</div>` : ''}${o.m ? `<div class="vx-meter"><span>memory per vector</span><i class="dd-bar"><em style="width:${(100*bytes/32).toFixed(1)}%"></em></i><small>${bytes} of 32 bytes</small></div><div class="vx-meter"><span>recall@10</span><i class="dd-bar"><em class="${rec < .9 ? 'bad' : ''}" style="width:${(100*rec).toFixed(1)}%"></em></i><small>${vxPct(rec)}</small></div>` : ''}</div>`});
    steps.push({note:`One stored vector: ${D} numbers (seeded data; real models use hundreds), each a 32-bit float, ${D*4} bytes.`, view:view()});
    steps.push({note: b >= 32 ? 'Kept at full precision: nothing is rounded.' : b===1 ? 'Binary quantization keeps one bit per number: above the middle or not. Everything else is thrown away.' : `Scalar quantization: each number is rounded to one of ${lv} levels, stored in ${b} bits.`, view:view({z:true}), metrics:[['Bytes per vector', `${bytes} (was 32)`], ['Shrink', `${(32/bytes).toFixed(0)}×`]]});
    steps.push({note:`Search 1,000 vectors with the ${b >= 32 ? 'full' : 'rounded'} numbers, for 30 test queries${p.rescore==='yes' ? ', take the top 40, and re-rank them with the full vectors' : ''}. Recall@10 against exact search: ${vxPct(rec)}.`, view:view({z:true, m:true}), kind: rec >= .95 ? 'ok' : rec >= .8 ? 'stale' : 'fail',
      metrics:[['Recall@10', vxPct(rec), rec >= .95 ? 'ok' : 'bad'], ['Memory for 1M × 768 dims', `${(768*b/8*1e6/2**30).toFixed(2)} GiB (float: ${(768*4*1e6/2**30).toFixed(2)} GiB)`]]});
    steps.push({note: p.rescore==='yes' ? (rec >= .9 ? 'Search small, then check the shortlist with the full vectors: most of the memory saving, most of the recall back. The full vectors can live on disk.' : `Rescoring helps, but recall is still ${vxPct(rec)}: with only ${D} numbers, ${b} bit${b > 1 ? 's' : ''} each hold${b > 1 ? '' : 's'} too little to pick good candidates. Binary codes work with hundreds of dimensions, not ${D}.`) : 'Smaller vectors fit more in memory and compare faster, but rounding blurs near ties. Turn on rescoring to win most of it back.', view:view({z:true, m:true}),
      deep:'Rounding here is uniform over 0 to 1, where this data lives; real systems learn the range per dimension. Product quantization (PQ) and binary quantization with rescoring are offered by FAISS, Qdrant, Weaviate, Milvus and pgvector (halfvec, bit).'});
    return {steps};
  },
  draw:vxDraw,
};

/* ---------- 10. Chunking for retrieval ---------- */
export const VX_POLICY = [
  'Welcome to the Learners Room store help page.',
  'Orders ship within two working days.',
  'Delivery inside the country is free over 30 euros.',
  'You can return most items within 30 days of delivery.',
  'Headphones and earbuds can be returned only if the seal is unopened.',
  'Opened headphones are exchanged for the same model when faulty.',
  'Refunds go back to the original card within five days.',
  'Gift cards cannot be returned or exchanged.',
  'Our support team answers chat messages from 9 to 17.',
  'Large items are collected from your home for free.',
];
NQ_SIMS['vec-chunk'] = {
  title:'Chunking: what retrieval can find', engine:'vector',
  controls:[{k:'size', type:'seg', label:'Sentences per chunk', opts:[['1', '1'], ['2', '2'], ['5', '5']], def:'1'}, {k:'overlap', type:'seg', label:'Overlap', opts:[['0', 'none'], ['1', '1 sentence']], def:'0'}],
  run(p){
    const size = +p.size, ov = Math.min(+p.overlap, size - 1), q = 'can I return opened headphones', steps = [], top = 2;
    const chunks = []; for(let s=0; s < VX_POLICY.length; s += size - ov){ chunks.push({id:'c' + (chunks.length + 1), from:s, to:Math.min(s + size, VX_POLICY.length) - 1}); if(s + size >= VX_POLICY.length) break; }
    chunks.forEach(c=> c.text = VX_POLICY.slice(c.from, c.to + 1).join(' '));
    const sc = nqBm25(chunks.map(c=> c.text), q).map((x, i)=> ({...chunks[i], s:x.s})).sort((a, b)=> b.s - a.s || a.from - b.from), got = sc.slice(0, top);
    const need = [4, 5], has = need.filter(n=> got.some(c=> n >= c.from && n <= c.to));
    const words = got.reduce((s, c)=> s + nqWords(c.text).length, 0);
    const view = (o={})=>{ const pick = new Set((o.got || []).map(c=> c.id));
      return {cols:[{id:'doc', title:'chunks', cap:`${chunks.length} chunks`, cls:'vx-chunks', docs:chunks.map(c=> ({d:{}, k:'c-' + c.id, cls: pick.has(c.id) ? 'fresh' : o.got ? 'dim' : '', text:`${rdSp(c.id, 1)}${rdSp(c.from===c.to ? `s${c.from + 1}` : `s${c.from + 1}–${c.to + 1}`)}${o.s ? rdSp('score ' + (sc.find(x=> x.id===c.id).s).toFixed(2)) : ''}<span class="vx-ct">${nqEsc(c.text)}</span>`}))},
        ...(o.got ? [{id:'ctx', title:'sent to the model', cap:`${words} words`, gate:'top ' + top, cls:'dd-out', docs:o.got.map(c=> ({d:{}, k:'g-' + c.id, text:`${rdSp(c.id, 1)}<span class="vx-ct">${nqEsc(c.text)}</span>`}))}] : [])], cls:'dd-flow vx-ck'}; };
    steps.push({note:`A help page of ${VX_POLICY.length} sentences is split into chunks of ${size} sentence${size > 1 ? 's' : ''}${ov ? ', each overlapping the previous by one' : +p.overlap ? ' (overlap needs chunks of 2 or more sentences)' : ''}. Each chunk is indexed separately; retrieval returns whole chunks.`, view:view()});
    steps.push({note:`The question: "${q}". Each chunk is scored (BM25 on its words here; a vector index ranks the same chunks by meaning).`, view:view({s:true}), metrics:sc.slice(0, 3).map(c=> [c.id, c.s.toFixed(3)])});
    steps.push({note:`The top ${top} chunks go into the prompt. The full answer needs sentence 5 (only sealed headphones can be returned) and sentence 6 (opened ones are exchanged if faulty). ${has.length===2 ? 'Both are in the retrieved text.' : `Retrieved: ${has.length ? 'sentence ' + has.map(n=> n + 1).join(' and ') : 'neither'}. The model would answer from half the policy.`}`,
      view:view({s:true, got}), kind: has.length===2 ? 'ok' : 'fail', metrics:[['Answer sentences retrieved', `${has.length} of 2`, has.length===2 ? 'ok' : 'bad'], ['Words sent', words, words > 60 ? 'bad' : '']]});
    steps.push({note: size===1 ? 'One sentence per chunk is precise but cuts related sentences apart. Try 2 sentences, or add overlap.' : size===5 ? `Big chunks keep context but carry noise: ${words} words, most unrelated, cost tokens and can distract the model.` : 'Small chunks with neighbours together: the answer fits, with little noise.', view:view({s:true, got}),
      deep:'Chunk size and overlap are tuned by measuring retrieval on real questions. Common practice splits on headings and paragraphs rather than a fixed count, and stores the source and position with each chunk so answers can cite it.'});
    return {steps};
  },
  draw:v=> mgFlow(v.cols, v),
};
