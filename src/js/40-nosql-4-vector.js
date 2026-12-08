/* 40-nosql-4-vector.js: vector search, graph and time-series models for the NoSQL module.

   Everything here is computed, not drawn from canned answers: distances, k nearest neighbours (exact and approximate),
   an HNSW index (Malkov and Yashunin, 2018) with its layers and search path, an IVF index (k-means lists probed at
   query time), BM25 keyword scores, reciprocal rank fusion for hybrid search, graph traversals and time-series
   bucketing. Recall is always measured against an exact search on the same data.

   About the embeddings in the lessons: real embedding models output hundreds of numbers learned from text. The
   lessons use small vectors built by hand with named dimensions (so a student can read every number) and seeded
   random point clouds (for index behaviour at scale). Every scene says which one it shows. */

/* ---------- distances ---------- */
const nqDot = (a, b)=> a.reduce((s, x, i)=> s + x*b[i], 0);
const nqNorm = a => Math.sqrt(nqDot(a, a));
const nqCos = (a, b)=>{ const d = nqNorm(a)*nqNorm(b); return d ? nqDot(a, b) / d : 0; };
const nqEuc = (a, b)=> Math.sqrt(a.reduce((s, x, i)=> s + (x - b[i])**2, 0));
const NQ_METRIC = {cosine:{f:(a, b)=> 1 - nqCos(a, b), name:'cosine distance (1 − cosine similarity)'}, euclidean:{f:nqEuc, name:'Euclidean distance'}, dot:{f:(a, b)=> -nqDot(a, b), name:'negative dot product'}};

/* ---------- exact k nearest neighbours: compare the query with every vector ---------- */
function nqKnn(points, q, k, metric, filter){
  const f = NQ_METRIC[metric || 'euclidean'].f; let comps = 0;
  const all = []; points.forEach((p, i)=>{ if(filter && !filter(p)) return; comps++; all.push({i, d:f(p.v, q)}); });
  all.sort((a, b)=> a.d - b.d || a.i - b.i);
  return {hits:all.slice(0, k), comps};
}

/* ---------- seeded point clouds: a few clusters in 2 or 3 dimensions ---------- */
function nqCloud(n, dims, seed, clusters){
  const r = nqRand(seed || 7), c = clusters || 5, gauss = ()=>{ let u = 0, v = 0; while(!u) u = r(); while(!v) v = r(); return Math.sqrt(-2*Math.log(u)) * Math.cos(2*Math.PI*v); };
  const centres = Array.from({length:c}, ()=> Array.from({length:dims}, ()=> .15 + r()*.7));
  const cats = ['books', 'music', 'games', 'tools', 'food', 'films'];
  return Array.from({length:n}, (_, i)=>{ const ci = i % c; return {id:i, v:centres[ci].map(x=> Math.max(0, Math.min(1, x + gauss()*.07))), c:ci, cat:cats[Math.floor(r()*cats.length)], price:Math.round(5 + r()*95)}; });
}

/* ---------- HNSW: a layered "small world" graph. Each point gets a random top layer (fewer points higher up);
   search starts at the top, walks greedily towards the query, drops a layer, and on layer 0 keeps the ef best. ---------- */
class NqHnsw{
  constructor(o={}){ this.M = o.M || 6; this.M0 = 2*this.M; this.efC = o.efC || 32; this.metric = o.metric || 'euclidean'; this.mL = 1 / Math.log(this.M); this.r = nqRand(o.seed || 11); this.nodes = []; this.entry = -1; this.top = -1; this.comps = 0; }
  dist(a, b){ this.comps++; return NQ_METRIC[this.metric].f(a, b); }
  level(){ return Math.floor(-Math.log(Math.max(1e-9, this.r())) * this.mL); }
  /* the ef closest points found on one layer, starting from the entry points */
  layerSearch(q, eps, ef, lc, trace){
    const vis = new Set(eps), cand = eps.map(e=> ({i:e, d:this.dist(q, this.nodes[e].v)})), best = cand.slice();
    while(cand.length){
      cand.sort((a, b)=> a.d - b.d); const c = cand.shift();
      best.sort((a, b)=> a.d - b.d); const far = best[best.length - 1];
      if(c.d > far.d && best.length >= ef) break;
      if(trace) trace.push({layer:lc, at:c.i});
      for(const nb of this.nodes[c.i].links[lc] || []){
        if(vis.has(nb)) continue; vis.add(nb);
        const d = this.dist(q, this.nodes[nb].v);
        best.sort((a, b)=> a.d - b.d);
        if(best.length < ef || d < best[best.length - 1].d){ cand.push({i:nb, d}); best.push({i:nb, d}); if(best.length > ef){ best.sort((a, b)=> a.d - b.d); best.pop(); } }
      }
    }
    return best.sort((a, b)=> a.d - b.d || a.i - b.i);
  }
  /* keep the closest neighbours (the paper's simple selection) */
  select(cands, m){ return cands.slice(0, m).map(c=> c.i); }
  add(v, extra){
    const i = this.nodes.length, L = this.level();
    this.nodes.push({id:i, v, L, links:Array.from({length:L + 1}, ()=> []), ...(extra || {})});
    if(this.entry < 0){ this.entry = i; this.top = L; return i; }
    let ep = [this.entry];
    for(let lc=this.top; lc>L; lc--) ep = [this.layerSearch(v, ep, 1, lc)[0].i];
    for(let lc=Math.min(L, this.top); lc>=0; lc--){
      const W = this.layerSearch(v, ep, this.efC, lc), m = lc ? this.M : this.M0;
      const nb = this.select(W, this.M);
      this.nodes[i].links[lc] = nb.slice();
      for(const n of nb){
        const L2 = this.nodes[n].links[lc]; L2.push(i);
        if(L2.length > m){ const sorted = L2.map(x=> ({i:x, d:NQ_METRIC[this.metric].f(this.nodes[n].v, this.nodes[x].v)})).sort((a, b)=> a.d - b.d); this.nodes[n].links[lc] = this.select(sorted, m); }
      }
      ep = W.map(w=> w.i);
    }
    if(L > this.top){ this.top = L; this.entry = i; }
    return i;
  }
  search(q, k, ef){
    this.comps = 0; const trace = [];
    let ep = [this.entry];
    for(let lc=this.top; lc>0; lc--){ const r = this.layerSearch(q, ep, 1, lc, trace); ep = [r[0].i]; }
    const res = this.layerSearch(q, ep, Math.max(ef || k, k), 0, trace);
    return {hits:res.slice(0, k), comps:this.comps, trace};
  }
}
/* recall@k: the share of the exact top k that the approximate search also found */
function nqRecall(exact, approx){ const s = new Set(exact.map(h=> h.i)); return exact.length ? approx.filter(h=> s.has(h.i)).length / exact.length : 1; }

/* ---------- k-means (seeded, k-means++ starts) and an IVF index on top of it ---------- */
function nqKmeans(points, k, seed, iters){
  const r = nqRand(seed || 3), P = points.map(p=> p.v || p), steps = [];
  const cent = [P[Math.floor(r()*P.length)].slice()];
  while(cent.length < k){ const d = P.map(p=> Math.min(...cent.map(c=> nqEuc(p, c)))**2), sum = d.reduce((s, x)=> s + x, 0); let t = r()*sum, i = 0; while(i < d.length - 1 && t > d[i]){ t -= d[i]; i++; } cent.push(P[i].slice()); }
  let assign = P.map(()=> -1);
  for(let it=0; it<(iters || 20); it++){
    const na = P.map(p=>{ let b = 0, bd = Infinity; cent.forEach((c, j)=>{ const d = nqEuc(p, c); if(d < bd){ bd = d; b = j; } }); return b; });
    const moved = na.filter((a, i)=> a!==assign[i]).length; assign = na;
    cent.forEach((c, j)=>{ const mine = P.filter((_, i)=> assign[i]===j); if(mine.length) cent[j] = c.map((_, d)=> mine.reduce((s, p)=> s + p[d], 0) / mine.length); });
    steps.push({cent:cent.map(c=> c.slice()), assign:assign.slice(), moved});
    if(!moved) break;
  }
  return {cent, assign, steps};
}
function nqIvf(points, nlist, seed){
  const km = nqKmeans(points, nlist, seed);
  const lists = km.cent.map(()=> []); km.assign.forEach((a, i)=> lists[a].push(i));
  return {cent:km.cent, lists, search(q, k, nprobe, metric){
    const order = km.cent.map((c, j)=> ({j, d:nqEuc(q, c)})).sort((a, b)=> a.d - b.d).slice(0, nprobe);
    let comps = km.cent.length; const f = NQ_METRIC[metric || 'euclidean'].f, all = [];
    order.forEach(o=> lists[o.j].forEach(i=>{ comps++; all.push({i, d:f(points[i].v, q)}); }));
    all.sort((a, b)=> a.d - b.d || a.i - b.i);
    return {hits:all.slice(0, k), comps, probed:order.map(o=> o.j)};
  }};
}

/* ---------- BM25 keyword scoring (k1 = 1.2, b = 0.75) and reciprocal rank fusion ---------- */
const nqWords = s => String(s).toLowerCase().match(/[a-z0-9]+/g) || [];
function nqBm25(docs, query, k1, b){
  k1 = k1 ?? 1.2; b = b ?? .75;
  const toks = docs.map(d=> nqWords(d)), avg = toks.reduce((s, t)=> s + t.length, 0) / Math.max(1, toks.length), N = docs.length;
  const q = [...new Set(nqWords(query))];
  const df = w => toks.filter(t=> t.includes(w)).length;
  return toks.map((t, i)=>{ let s = 0; const parts = {};
    q.forEach(w=>{ const f = t.filter(x=> x===w).length; if(!f) return; const n = df(w), idf = Math.log(1 + (N - n + .5) / (n + .5)); const v = idf * f*(k1 + 1) / (f + k1*(1 - b + b*t.length/avg)); parts[w] = v; s += v; });
    return {i, s, parts}; });
}
function nqRrf(lists, k){ k = k || 60; const sc = new Map(); lists.forEach(L=> L.forEach((id, r)=> sc.set(id, (sc.get(id) || 0) + 1/(k + r + 1)))); return [...sc.entries()].map(([id, s])=> ({id, s})).sort((a, b)=> b.s - a.s || (a.id < b.id ? -1 : 1)); }

/* ---------- a property graph ---------- */
class NqGraph{
  constructor(){ this.nodes = new Map(); this.out = new Map(); this.inn = new Map(); this.edges = []; }
  addNode(id, label, props){ this.nodes.set(id, {id, label, props:props || {}}); if(!this.out.has(id)) this.out.set(id, []); if(!this.inn.has(id)) this.inn.set(id, []); return this; }
  addEdge(a, type, b, props){ const e = {a, type, b, props:props || {}}; this.edges.push(e); this.out.get(a).push(e); this.inn.get(b).push(e); return this; }
  nbrs(id, type, dir){ const o = (dir==='in' ? [] : this.out.get(id).filter(e=> !type || e.type===type).map(e=> e.b)); const i = (dir==='out' ? [] : dir==='in' || dir==='both' ? this.inn.get(id).filter(e=> !type || e.type===type).map(e=> e.a) : []); return [...o, ...i]; }
  /* breadth-first: the frontier at each hop, and how many edges were followed (index-free adjacency: each step reads
     only the node's own edge list) */
  bfs(start, type, maxHops, dir){
    const dist = new Map([[start, 0]]), layers = [[start]]; let touched = 0, parent = new Map();
    for(let h=0; h<(maxHops || 9); h++){
      const next = [];
      for(const n of layers[h]){ const ns = this.nbrs(n, type, dir || 'out'); touched += ns.length; for(const m of ns){ if(!dist.has(m)){ dist.set(m, h + 1); parent.set(m, n); next.push(m); } } }
      if(!next.length) break; layers.push(next);
    }
    return {layers, dist, touched, parent};
  }
  path(a, b, type, dir){ const r = this.bfs(a, type, 50, dir); if(!r.dist.has(b)) return null; const p = [b]; while(p[0]!==a) p.unshift(r.parent.get(p[0])); return p; }
  /* friends of friends who are not already friends, ranked by mutual friends */
  suggest(id, type){
    const mine = new Set(this.nbrs(id, type, 'both')); const score = new Map();
    for(const f of mine) for(const g of this.nbrs(f, type, 'both')){ if(g===id || mine.has(g)) continue; score.set(g, (score.get(g) || []).concat(f)); }
    return [...score.entries()].map(([n, via])=> ({n, via, mutual:via.length})).sort((a, b)=> b.mutual - a.mutual || (a.n < b.n ? -1 : 1));
  }
  degree(id){ return this.out.get(id).length + this.inn.get(id).length; }
  /* edges leaving a node in a direction: [{e, to}] */
  hop(id, type, dir){ const o = dir==='in' ? [] : this.out.get(id).filter(e=> !type || e.type===type).map(e=> ({e, to:e.b}));
    const i = dir==='out' ? [] : this.inn.get(id).filter(e=> !type || e.type===type).map(e=> ({e, to:e.a})); return [...o, ...i]; }
  /* pattern matching as in Cypher: pattern = {vars:{p:'Person', m:'Movie'}, edges:[['p', 'ACTED_IN', 'm'], …]}.
     Binds the first variable by scanning its label, then follows edges from bound nodes. A relationship is used at most
     once per match (Cypher's relationship uniqueness). Returns the rows and, per start node, how many edges it read. */
  match(pat){
    const vars = Object.keys(pat.vars), rows = [], starts = [];
    const ok = (v, id)=> !pat.vars[v] || this.nodes.get(id).label===pat.vars[v];
    const order = [vars[0]], todo = pat.edges.slice(), plan = [];
    while(todo.length){ const i = todo.findIndex(([a, , b])=> order.includes(a) || order.includes(b)); const [a, t, b] = todo.splice(i, 1)[0];
      const fwd = order.includes(a); plan.push({from: fwd ? a : b, to: fwd ? b : a, type:t, dir: fwd ? 'out' : 'in'}); [a, b].forEach(v=>{ if(!order.includes(v)) order.push(v); }); }
    for(const id of this.nodes.keys()){ if(!ok(vars[0], id)) continue; const st = {id, read:0, rows:[]}; starts.push(st);
      const go = (k, bind, used)=>{
        if(k===plan.length){ const r = Object.assign({}, bind); r.$e = used.slice(); rows.push(r); st.rows.push(r); return; }
        const s = plan[k]; for(const {e, to} of this.hop(bind[s.from], s.type, s.dir)){ st.read++;
          if(used.includes(e) || !ok(s.to, to) || (bind[s.to]!=null && bind[s.to]!==to)) continue;
          const was = bind[s.to]; bind[s.to] = to; used.push(e); go(k + 1, bind, used); used.pop(); if(was==null) delete bind[s.to]; }
      };
      go(0, {[vars[0]]:id}, []);
    }
    return {rows, starts};
  }
  /* variable-length traversal with relationship uniqueness: every trail of 1..maxHops edges from start.
     Per hop: how many trails end there and how many distinct nodes they reach. */
  trails(start, type, maxHops, dir){
    const per = Array.from({length:maxHops}, ()=> ({paths:0, ends:new Set(), first:null})); let read = 0;
    const go = (at, used, nodes)=>{ if(used.length===maxHops) return;
      for(const {e, to} of this.hop(at, type, dir || 'both')){ read++; if(used.includes(e)) continue;
        const h = per[used.length]; h.paths++; if(to!==start) h.ends.add(to); if(!h.first) h.first = nodes.concat(to);
        used.push(e); go(to, used, nodes.concat(to)); used.pop(); } };
    go(start, [], [start]);
    return {per:per.map(h=> ({paths:h.paths, ends:[...h.ends], first:h.first})), read};
  }
  /* Dijkstra on a numeric edge property, both directions (roads). Returns the order nodes were settled in. */
  dijkstra(a, prop, type){
    const dist = new Map([[a, 0]]), parent = new Map(), done = new Set(), order = []; let read = 0;
    while(true){ let u = null; for(const [n, d] of dist) if(!done.has(n) && (u===null || d < dist.get(u) || (d===dist.get(u) && n < u))) u = n;
      if(u===null) break; done.add(u); const front = [];
      for(const {e, to} of this.hop(u, type, 'both')){ read++; const nd = dist.get(u) + e.props[prop];
        if(!done.has(to) && (!dist.has(to) || nd < dist.get(to))){ dist.set(to, nd); parent.set(to, u); front.push(to); } }
      order.push({n:u, d:dist.get(u), relaxed:front}); }
    return {order, dist, parent, read, path:b=>{ if(!dist.has(b)) return null; const p = [b]; while(p[0]!==a) p.unshift(parent.get(p[0])); return p; }};
  }
  /* connected components, ignoring direction, over the given relationship types */
  components(types){
    const seen = new Set(), out = [];
    for(const id of this.nodes.keys()){ if(seen.has(id)) continue; const comp = [id]; seen.add(id);
      for(let i=0; i<comp.length; i++) for(const {e, to} of this.hop(comp[i], null, 'both')){ if(types && !types.includes(e.type)) continue; if(!seen.has(to)){ seen.add(to); comp.push(to); } }
      out.push(comp); }
    return out;
  }
  /* PageRank by power iteration on out-edges. Pages without out-links share their rank with every page (as NetworkX
     does). Returns the rank after each iteration, starting with the uniform guess. */
  pagerank(d, iters, type){
    const ids = [...this.nodes.keys()], N = ids.length; let r = new Map(ids.map(x=> [x, 1/N])); const hist = [r];
    for(let it=0; it<iters; it++){ const nx = new Map(ids.map(x=> [x, (1 - d)/N])); let dang = 0;
      for(const u of ids){ const outs = this.nbrs(u, type, 'out'); if(!outs.length){ dang += r.get(u); continue; } for(const v of outs) nx.set(v, nx.get(v) + d*r.get(u)/outs.length); }
      ids.forEach(x=> nx.set(x, nx.get(x) + d*dang/N)); r = nx; hist.push(r); }
    return hist;
  }
}

/* ---------- time series: points bucketed into time chunks; downsampling and retention work on whole chunks ---------- */
function nqSeries(n, seed, stepSec){
  const r = nqRand(seed || 5); let v = 21; const out = [];
  for(let i=0;i<n;i++){ v += (r() - .5)*.8 + Math.sin(i/12)*.15; out.push({t:i*(stepSec || 60), v:Math.round(v*10)/10}); }
  return out;
}
function nqBucket(points, sizeSec, fn){
  const m = new Map();
  points.forEach(p=>{ const b = Math.floor(p.t / sizeSec)*sizeSec; (m.get(b) || m.set(b, []).get(b)).push(p.v); });
  return [...m.entries()].map(([t, vs])=> ({t, n:vs.length, v: fn==='max' ? Math.max(...vs) : fn==='min' ? Math.min(...vs) : Math.round(vs.reduce((s, x)=> s + x, 0) / vs.length * 100)/100}));
}
/* delta-of-delta encoding of timestamps (the idea behind Gorilla-style compression): regular readings shrink to zeros */
function nqDeltaOfDelta(ts){ const d = ts.map((t, i)=> i ? t - ts[i - 1] : t); return d.map((x, i)=> i < 2 ? x : x - d[i - 1]); }

if(typeof module!=='undefined') module.exports = Object.assign(module.exports || {}, {nqDot, nqCos, nqEuc, nqKnn, nqCloud, NqHnsw, nqRecall, nqKmeans, nqIvf, nqBm25, nqRrf, NqGraph, nqSeries, nqBucket, nqDeltaOfDelta, NQ_METRIC});
