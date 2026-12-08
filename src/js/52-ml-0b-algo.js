/* 52-ml-0b-algo.js: the classic machine learning algorithms, added to ML (52-ml-0-engine.js). Plain functions with
   no page code; tests/ml/check_ml.py compares each one with scikit-learn or SciPy on fixed inputs.

   Classifiers take X (rows of numbers) and y (class numbers 0, 1, …). Everything is deterministic: where an
   algorithm needs randomness (bootstrap samples, starting points) it takes a seed. */
(function(M){
  const {sum, mean, dot, sqDist, rng, shuffle, transpose} = M;
  const argmax = a => a.reduce((b, v, i)=> v > a[b] ? i : b, 0);
  const classes = y => Math.max(...y) + 1;

  /* ---------- naive Bayes (Gaussian): each feature, in each class, is a bell curve ---------- */
  function nbFit(X, y){
    const K = classes(y), d = X[0].length, n = X.length;
    /* like scikit-learn, add a tiny share (1e-9) of the largest feature variance so no bell curve is infinitely thin */
    const eps = 1e-9*Math.max(...transpose(X).map(c=> M.variance(c)));
    const cls = Array.from({length:K}, (_, k)=>{ const R = X.filter((_, i)=> y[i]===k); const cols = transpose(R);
      return {k, n:R.length, prior:R.length/n, mu:cols.map(c=> mean(c)), v:cols.map(c=> M.variance(c) + eps)}; });
    return {K, d, cls};
  }
  /* log of prior × product of bell-curve heights, per class; and the chances after normalising */
  function nbScores(m, x){ return m.cls.map(c=> Math.log(c.prior) + sum(x.map((v, j)=> -.5*Math.log(2*Math.PI*c.v[j]) - (v - c.mu[j])**2/(2*c.v[j])))); }
  function nbProba(m, x){ const s = nbScores(m, x), top = Math.max(...s), e = s.map(v=> Math.exp(v - top)), z = sum(e); return e.map(v=> v/z); }
  const nbPredict = (m, x)=> argmax(nbScores(m, x));

  /* ---------- decision trees (CART) ---------- */
  const gini = c =>{ const n = sum(c); return n ? 1 - sum(c.map(v=> (v/n)**2)) : 0; };
  const entropy = c =>{ const n = sum(c); return n ? -sum(c.filter(v=> v).map(v=> v/n*Math.log2(v/n))) : 0; };
  const counts = (y, idx, K)=>{ const c = new Array(K).fill(0); idx.forEach(i=> c[y[i]]++); return c; };
  /* every candidate cut of one feature: thresholds halfway between neighbouring distinct values (as scikit-learn) */
  function cuts(X, y, idx, f, K, crit){
    const I = crit==='entropy' ? entropy : gini, s = idx.slice().sort((a, b)=> X[a][f] - X[b][f] || a - b), n = s.length, L = new Array(K).fill(0), R = counts(y, s, K), out = [];
    for(let i = 0; i < n - 1; i++){ L[y[s[i]]]++; R[y[s[i]]]--; const a = X[s[i]][f], b = X[s[i + 1]][f]; if(a===b) continue;
      out.push({f, t:(a + b)/2, nl:i + 1, nr:n - i - 1, il:I(L), ir:I(R), w:((i + 1)*I(L) + (n - i - 1)*I(R))/n, L:L.slice(), R:R.slice()}); }
    return out;
  }
  /* grow a classification tree. o: {depth, minLeaf, crit:'gini'|'entropy'}. Nodes are numbered in the order they are
     split (breadth first), so a picture can grow the tree one split at a time */
  function treeFit(X, y, o={}){
    const K = o.K || classes(y), crit = o.crit || 'gini', I = crit==='entropy' ? entropy : gini, maxD = o.depth==null ? 99 : o.depth, minLeaf = o.minLeaf || 1;
    const nodes = [], queue = [{idx:X.map((_, i)=> i), depth:0, box:o.box || null}];
    while(queue.length){ const nd = queue.shift(); nd.id = nodes.length; nodes.push(nd); nd.c = counts(y, nd.idx, K); nd.imp = I(nd.c); nd.label = argmax(nd.c);
      if(nd.imp===0 || nd.depth >= maxD || nd.idx.length < 2*minLeaf) continue;
      let best = null; for(let f = 0; f < X[0].length; f++) for(const c of cuts(X, y, nd.idx, f, K, crit)){ if(c.nl < minLeaf || c.nr < minLeaf) continue; if(!best || c.w < best.w - 1e-12) best = c; }
      if(!best || best.w >= nd.imp - 1e-12) continue;
      nd.f = best.f; nd.t = best.t; nd.gain = nd.imp - best.w;
      const l = {idx:nd.idx.filter(i=> X[i][best.f] <= best.t), depth:nd.depth + 1, parent:nd.id, side:'l'}, r = {idx:nd.idx.filter(i=> X[i][best.f] > best.t), depth:nd.depth + 1, parent:nd.id, side:'r'};
      nd.kids = [l, r]; queue.push(l, r); }
    nodes.forEach(nd=>{ if(nd.kids){ nd.l = nd.kids[0].id; nd.r = nd.kids[1].id; delete nd.kids; } });
    return {nodes, K, crit};
  }
  /* follow the questions from the root to a leaf; upTo limits the tree to its first splits (for growing pictures) */
  function treeLeaf(T, x, upTo=Infinity){ let nd = T.nodes[0]; while(nd.f!=null && nd.id < upTo){ nd = T.nodes[x[nd.f] <= nd.t ? nd.l : nd.r]; } return nd; }
  const treePredict = (T, x, upTo)=> treeLeaf(T, x, upTo).label;
  const treeSplits = T => T.nodes.filter(nd=> nd.f!=null).length;

  /* a regression tree for boosting: the same cuts, scored by squared error; leaves hold the mean */
  function regTreeFit(X, y, depth){
    const nodes = [], queue = [{idx:X.map((_, i)=> i), depth:0}];
    while(queue.length){ const nd = queue.shift(); nd.id = nodes.length; nodes.push(nd); const v = nd.idx.map(i=> y[i]); nd.value = mean(v);
      if(nd.depth >= depth || nd.idx.length < 2) continue;
      let best = null;
      for(let f = 0; f < X[0].length; f++){ const s = nd.idx.slice().sort((a, b)=> X[a][f] - X[b][f] || a - b), n = s.length, tot = sum(s.map(i=> y[i])); let sl = 0;
        for(let i = 0; i < n - 1; i++){ sl += y[s[i]]; const a = X[s[i]][f], b = X[s[i + 1]][f]; if(a===b) continue; const nl = i + 1, nr = n - nl, ml = sl/nl, mr = (tot - sl)/nr, gain = nl*nr/n*(ml - mr)**2;
          if(!best || gain > best.gain + 1e-12) best = {f, t:(a + b)/2, gain}; } }
      if(!best || best.gain <= 1e-12) continue;
      nd.f = best.f; nd.t = best.t;
      const l = {idx:nd.idx.filter(i=> X[i][best.f] <= best.t), depth:nd.depth + 1}, r = {idx:nd.idx.filter(i=> X[i][best.f] > best.t), depth:nd.depth + 1};
      nd.kids = [l, r]; queue.push(l, r); }
    nodes.forEach(nd=>{ if(nd.kids){ nd.l = nd.kids[0].id; nd.r = nd.kids[1].id; delete nd.kids; } });
    return {nodes};
  }
  const regTreeAt = (T, x)=>{ let nd = T.nodes[0]; while(nd.f!=null) nd = T.nodes[x[nd.f] <= nd.t ? nd.l : nd.r]; return nd.value; };
  /* gradient boosting for squared error: start at the mean, then each small tree fits what is still wrong */
  function boost(X, y, rounds, rate, depth){
    const base = mean(y), F = y.map(()=> base), trees = [], hist = [{m:0, F:F.slice(), loss:M.mse(y, F)}];
    for(let m = 1; m <= rounds; m++){ const r = y.map((v, i)=> v - F[i]), T = regTreeFit(X, r, depth); trees.push(T);
      X.forEach((x, i)=>{ F[i] += rate*regTreeAt(T, x); }); hist.push({m, F:F.slice(), loss:M.mse(y, F), r}); }
    return {base, rate, trees, hist, at:(x, upto=trees.length)=> base + rate*sum(trees.slice(0, upto).map(T=> regTreeAt(T, x)))};
  }

  /* ---------- random forests: many trees, each on a bootstrap sample, voting ---------- */
  function forestFit(X, y, nTrees, depth, seed){
    const K = classes(y), r = rng(seed), trees = [];
    for(let t = 0; t < nTrees; t++){ const pick = X.map(()=> Math.floor(r()*X.length)), Xs = pick.map(i=> X[i]), ys = pick.map(i=> y[i]); trees.push({pick, T:treeFit(Xs, ys, {depth, K})}); }
    return {K, trees};
  }
  function forestVotes(F, x, upto=F.trees.length){ const v = new Array(F.K).fill(0); F.trees.slice(0, upto).forEach(t=> v[treePredict(t.T, x)]++); return v; }
  const forestPredict = (F, x, upto)=> argmax(forestVotes(F, x, upto));

  /* ---------- support vector machines: the widest street between the classes ----------
     Solves the dual problem with the same pair-at-a-time method as LIBSVM (which scikit-learn's SVC uses): pick the
     most violating pair, solve for those two exactly, repeat until no pair violates by more than tol. y is ±1 here */
  const KERNELS = {linear:()=> (a, b)=> dot(a, b), rbf:g=> (a, b)=> Math.exp(-g*sqDist(a, b))};
  function svmFit(X, y01, C, kernel='linear', gamma=1, tol=1e-6, maxIter=100000){
    const y = y01.map(v=> v ? 1 : -1), n = X.length, k = KERNELS[kernel](gamma), Kx = X.map(a=> X.map(b=> k(a, b)));
    const a = new Array(n).fill(0), G = new Array(n).fill(-1), snaps = [];
    const up = i => (y[i] > 0 && a[i] < C) || (y[i] < 0 && a[i] > 0), low = i => (y[i] > 0 && a[i] > 0) || (y[i] < 0 && a[i] < C);
    let it = 0;
    for(; it < maxIter; it++){
      let i = -1, gmax = -Infinity, gmin = Infinity, j = -1;
      for(let t = 0; t < n; t++){ const v = -y[t]*G[t]; if(up(t) && v > gmax){ gmax = v; i = t; } }
      for(let t = 0; t < n; t++){ const v = -y[t]*G[t]; if(low(t) && v < gmin){ gmin = v; j = t; } }
      if(i < 0 || j < 0 || gmax - gmin < tol) break;
      /* move along y_i·a_i + y_j·a_j = constant, as far as the box [0, C] allows */
      const eta = Math.max(Kx[i][i] + Kx[j][j] - 2*Kx[i][j], 1e-12), step = (gmax - gmin)/eta;
      let di = y[i]*step, dj = -y[j]*step;
      const lim = (v, d)=> d > 0 ? (C - v)/d : d < 0 ? -v/d : Infinity, s = Math.min(1, lim(a[i], di), lim(a[j], dj));
      di *= s; dj *= s; a[i] += di; a[j] += dj;
      for(let t = 0; t < n; t++) G[t] += y[t]*(y[i]*Kx[t][i]*di + y[j]*Kx[t][j]*dj);
      if(kernel==='linear' && (it < 8 || it % 4===0)) snaps.push({it, a:a.slice()});
    }
    /* the offset: averaged over points strictly inside the box (on the margin), as LIBSVM does */
    const free = a.map((v, i)=> v > 1e-9 && v < C - 1e-9 ? i : -1).filter(i=> i >= 0);
    let b;
    if(free.length) b = -mean(free.map(i=> y[i]*G[i]));
    else { let ub = Infinity, lb = -Infinity; a.forEach((_, i)=>{ const v = -y[i]*G[i]; if(up(i)) ub = Math.min(ub, -v); if(low(i)) lb = Math.max(lb, -v); }); b = -(ub + lb)/2; }
    const sv = a.map((v, i)=> v > 1e-9 ? i : -1).filter(i=> i >= 0);
    const f = x => sum(sv.map(i=> a[i]*y[i]*k(X[i], x))) + b;
    const w = kernel==='linear' ? X[0].map((_, d)=> sum(X.map((x, i)=> a[i]*y[i]*x[d]))) : null;
    return {a, b, sv, f, w, iters:it, snaps, y, kernel, gamma, C};
  }

  /* ---------- clustering ---------- */
  /* k-means from several seeded starts, keeping the lowest total squared distance (as scikit-learn's n_init) */
  function kmeansBest(X, k, starts, seed){ let best = null; for(let s = 0; s < starts; s++){ const H = M.kmeans(X, k, seed*100 + s), h = H[H.length - 1]; if(!best || h.inertia < best.end.inertia - 1e-12) best = {H, end:h, start:seed*100 + s}; } return best; }
  /* agglomerative clustering: start with every point alone, repeatedly merge the two closest groups.
     link: 'single' (closest pair), 'complete' (farthest pair), 'average' (mean of all pairs) */
  function agglomerate(X, link){
    const D = X.map(a=> X.map(b=> Math.sqrt(sqDist(a, b)))), groups = X.map((_, i)=> ({id:i, pts:[i]})), merges = [];
    const gd = (A, B)=>{ const ds = []; A.pts.forEach(i=> B.pts.forEach(j=> ds.push(D[i][j]))); return link==='single' ? Math.min(...ds) : link==='complete' ? Math.max(...ds) : mean(ds); };
    let next = X.length;
    while(groups.length > 1){ let bi = 0, bj = 1, bd = Infinity;
      for(let i = 0; i < groups.length; i++) for(let j = i + 1; j < groups.length; j++){ const d = gd(groups[i], groups[j]); if(d < bd - 1e-12){ bd = d; bi = i; bj = j; } }
      const A = groups[bi], B = groups[bj], C = {id:next++, pts:A.pts.concat(B.pts)}; merges.push({a:A.id, b:B.id, d:bd, size:C.pts.length, pts:C.pts.slice()});
      groups.splice(bj, 1); groups.splice(bi, 1, C); }
    return merges;
  }
  /* cut the merge history to leave k groups: labels by group, numbered in order of each group's first point */
  function cutTree(n, merges, k){ const lab = Array.from({length:n}, (_, i)=> i); merges.slice(0, n - k).forEach(m=>{ const keep = Math.min(...m.pts.map(i=> lab[i])); m.pts.forEach(i=> lab[i] = keep); });
    const ids = [...new Set(lab)].sort((a, b)=> a - b); return lab.map(v=> ids.indexOf(v)); }
  /* DBSCAN: a point with at least minPts points (itself included) within eps is a core; clusters grow from cores.
     Points reached by no core are noise (−1). Clusters are numbered in the order they are found, as scikit-learn */
  function dbscan(X, eps, minPts){
    const n = X.length, nb = X.map(a=> X.map((b, j)=> sqDist(a, b) <= eps*eps ? j : -1).filter(j=> j >= 0)), core = nb.map(v=> v.length >= minPts), lab = new Array(n).fill(-1), order = [];
    let c = 0;
    for(let i = 0; i < n; i++){ if(lab[i]!==-1 || !core[i]) continue;
      const stack = [i]; lab[i] = c; order.push(i);
      while(stack.length){ const p = stack.pop(); if(!core[p]) continue; nb[p].forEach(q=>{ if(lab[q]===-1){ lab[q] = c; order.push(q); stack.push(q); } }); }
      c++; }
    return {lab, core, clusters:c, order, nb};
  }

  /* ---------- PCA: the directions along which the data spreads most ---------- */
  /* eigen-decomposition of a symmetric matrix by Jacobi rotations; values sorted largest first */
  function symEigen(A){ const n = A.length, S = A.map(r=> r.slice()), V = A.map((_, i)=> A.map((_, j)=> +(i===j)));
    for(let sweep = 0; sweep < 100; sweep++){ let off = 0; for(let i = 0; i < n; i++) for(let j = i + 1; j < n; j++) off += S[i][j]**2; if(off < 1e-30) break;
      for(let p = 0; p < n; p++) for(let q = p + 1; q < n; q++){ if(Math.abs(S[p][q]) < 1e-300) continue;
        const th = (S[q][q] - S[p][p])/(2*S[p][q]), t = Math.sign(th || 1)/(Math.abs(th) + Math.sqrt(th*th + 1)), c = 1/Math.sqrt(t*t + 1), s = t*c;
        for(let k = 0; k < n; k++){ const a = S[k][p], b = S[k][q]; S[k][p] = c*a - s*b; S[k][q] = s*a + c*b; }
        for(let k = 0; k < n; k++){ const a = S[p][k], b = S[q][k]; S[p][k] = c*a - s*b; S[q][k] = s*a + c*b; }
        for(let k = 0; k < n; k++){ const a = V[k][p], b = V[k][q]; V[k][p] = c*a - s*b; V[k][q] = s*a + c*b; } } }
    return S.map((r, i)=> ({value:r[i], vec:V.map(row=> row[i])})).sort((a, b)=> b.value - a.value); }
  function pca(X){ const n = X.length, mu = transpose(X).map(c=> mean(c)), Z = X.map(r=> r.map((v, j)=> v - mu[j]));
    const C = mu.map((_, i)=> mu.map((_, j)=> sum(Z.map(r=> r[i]*r[j]))/(n - 1))), E = symEigen(C);
    /* fix each direction's sign so its largest entry is positive (one of two equally valid choices) */
    E.forEach(e=>{ const big = e.vec.reduce((b, v, i)=> Math.abs(v) > Math.abs(e.vec[b]) ? i : b, 0); if(e.vec[big] < 0) e.vec = e.vec.map(v=> -v); });
    const tot = sum(E.map(e=> e.value));
    return {mu, Z, comps:E.map(e=> e.vec), vars:E.map(e=> e.value), share:E.map(e=> e.value/tot), project:(r, k)=> E.slice(0, k).map(e=> dot(e.vec, r.map((v, j)=> v - mu[j])))}; }

  /* ---------- lasso: least squares with a fine on the size of the weights, which zeroes some out ----------
     minimises (1/2n)·Σ(y − X·w − b)² + alpha·Σ|w| by cyclic coordinate descent, as scikit-learn's Lasso */
  function lasso(X, y, alpha, tol=1e-12, maxSweeps=100000){
    const n = X.length, d = X[0].length, mx = transpose(X).map(c=> mean(c)), my = mean(y), Z = X.map(r=> r.map((v, j)=> v - mx[j])), t = y.map(v=> v - my);
    const sq = Array.from({length:d}, (_, j)=> sum(Z.map(r=> r[j]*r[j]))), w = new Array(d).fill(0), res = t.slice();
    let sweeps = 0;
    for(; sweeps < maxSweeps; sweeps++){ let change = 0;
      for(let j = 0; j < d; j++){ if(!sq[j]) continue; const old = w[j]; const rho = sum(Z.map((r, i)=> r[j]*(res[i] + r[j]*old)));
        const nw = Math.sign(rho)*Math.max(Math.abs(rho) - n*alpha, 0)/sq[j]; if(nw!==old){ Z.forEach((r, i)=> res[i] -= r[j]*(nw - old)); w[j] = nw; change = Math.max(change, Math.abs(nw - old)); } }
      if(change < tol) break; }
    return {w, b:my - dot(w, mx), sweeps};
  }

  /* ---------- anomaly detection: how unusual is a point, given the shape of normal data? ---------- */
  function gaussFit(X){ const n = X.length, mu = transpose(X).map(c=> mean(c)), Z = X.map(r=> r.map((v, j)=> v - mu[j])), C = mu.map((_, i)=> mu.map((_, j)=> sum(Z.map(r=> r[i]*r[j]))/(n - 1)));
    const det = M.det2(C), inv = [[C[1][1]/det, -C[0][1]/det], [-C[1][0]/det, C[0][0]/det]];
    return {mu, C, inv, dist:x=>{ const z = x.map((v, j)=> v - mu[j]); return Math.sqrt(dot(z, M.matvec(inv, z))); }}; }

  /* ---------- recommendations by matrix factorisation (alternating least squares) ----------
     R: ratings with null for unknown. Each person and each item gets k hidden numbers; a predicted rating is their dot
     product. Alternately solve every person's numbers, then every item's, by ridge least squares */
  function als(R, k, lam, rounds, seed){
    const nu = R.length, ni = R[0].length, r = rng(seed), U = Array.from({length:nu}, ()=> Array.from({length:k}, ()=> +(r()*.5 + .1).toFixed(3))), V = Array.from({length:ni}, ()=> Array.from({length:k}, ()=> +(r()*.5 + .1).toFixed(3)));
    const U0 = U.map(x=> x.slice()), V0 = V.map(x=> x.slice());
    const err = ()=>{ let s = 0, c = 0; R.forEach((row, u)=> row.forEach((v, i)=>{ if(v!=null){ s += (v - dot(U[u], V[i]))**2; c++; } })); return Math.sqrt(s/c); };
    const solveFor = (A, b)=> M.solve(A.map((row, i)=> row.map((v, j)=> v + (i===j ? lam : 0))), b);
    const hist = [{round:0, rmse:err(), U:U.map(x=> x.slice()), V:V.map(x=> x.slice())}];
    for(let t = 1; t <= rounds; t++){
      for(let u = 0; u < nu; u++){ const items = R[u].map((v, i)=> v!=null ? i : -1).filter(i=> i >= 0); if(!items.length) continue;
        U[u] = solveFor(Array.from({length:k}, (_, a)=> Array.from({length:k}, (_, b)=> sum(items.map(i=> V[i][a]*V[i][b])))), Array.from({length:k}, (_, a)=> sum(items.map(i=> V[i][a]*R[u][i])))); }
      for(let i = 0; i < ni; i++){ const users = R.map((row, u)=> row[i]!=null ? u : -1).filter(u=> u >= 0); if(!users.length) continue;
        V[i] = solveFor(Array.from({length:k}, (_, a)=> Array.from({length:k}, (_, b)=> sum(users.map(u=> U[u][a]*U[u][b])))), Array.from({length:k}, (_, a)=> sum(users.map(u=> U[u][a]*R[u][i])))); }
      hist.push({round:t, rmse:err(), U:U.map(x=> x.slice()), V:V.map(x=> x.slice())}); }
    return {U, V, U0, V0, hist, predict:(u, i)=> dot(U[u], V[i])};
  }

  Object.assign(M, {argmax, nbFit, nbScores, nbProba, nbPredict, gini, entropy, cuts, treeFit, treeLeaf, treePredict, treeSplits, regTreeFit, regTreeAt, boost,
    forestFit, forestVotes, forestPredict, svmFit, kmeansBest, agglomerate, cutTree, dbscan, symEigen, pca, lasso, gaussFit, als});
  if(typeof module!=='undefined' && module.exports && typeof ML==='undefined') module.exports = M;
})(typeof ML!=='undefined' ? ML : require('./52-ml-0-engine.js'));
