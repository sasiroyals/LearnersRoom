/* 52-ml-0-engine.js: the Machine Learning module's maths. Plain functions with no page code, so the same file runs in
   the browser and in Node, where tests/ml/check_ml.py compares every result with NumPy and scikit-learn.

   Everything a lesson shows is computed here from its inputs: no number on an ML stage is typed in by hand. Random
   data always comes from a seeded generator, so the same inputs replay the same way. */
const ML = (()=>{
  /* ---------- seeded randomness ---------- */
  /* mulberry32: a small, well-mixed 32-bit generator. Same seed, same numbers, on every browser */
  function rng(seed){ let a = seed >>> 0; return ()=>{ a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  /* Box-Muller: two uniform numbers become one normally distributed number */
  function gauss(r){ let u = 0; while(u===0) u = r(); const v = r(); return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v); }

  /* ---------- vectors and matrices ---------- */
  const dot = (a, b)=> a.reduce((s, x, i)=> s + x*b[i], 0);
  const add = (a, b)=> a.map((x, i)=> x + b[i]);
  const sub = (a, b)=> a.map((x, i)=> x - b[i]);
  const scale = (a, k)=> a.map(x=> x*k);
  const norm = a => Math.sqrt(dot(a, a));
  const cosine = (a, b)=>{ const d = norm(a)*norm(b); return d ? dot(a, b)/d : 0; };
  const angleDeg = (a, b)=> Math.acos(Math.max(-1, Math.min(1, cosine(a, b))))*180/Math.PI;
  const transpose = A => A[0].map((_, j)=> A.map(r=> r[j]));
  function matmul(A, B){
    if(A[0].length!==B.length) throw new Error(`cannot multiply a ${A.length}×${A[0].length} matrix by a ${B.length}×${B[0].length} one: the inner sizes ${A[0].length} and ${B.length} differ`);
    return A.map(r=> B[0].map((_, j)=> r.reduce((s, x, k)=> s + x*B[k][j], 0)));
  }
  const matvec = (A, v)=> A.map(r=> dot(r, v));
  const det2 = M => M[0][0]*M[1][1] - M[0][1]*M[1][0];

  /* ---------- describing data ---------- */
  const sum = a => a.reduce((s, x)=> s + x, 0);
  const mean = a => sum(a)/a.length;
  function median(a){ const s = [...a].sort((x, y)=> x - y), n = s.length; return n % 2 ? s[(n - 1)/2] : (s[n/2 - 1] + s[n/2])/2; }
  /* ddof 0 = divide by n (the whole population), 1 = divide by n-1 (a sample), as NumPy's var(ddof=...) */
  function variance(a, ddof=0){ const m = mean(a); return sum(a.map(x=> (x - m)**2))/(a.length - ddof); }
  const std = (a, ddof=0)=> Math.sqrt(variance(a, ddof));
  /* the error function (Abramowitz and Stegun 7.1.26, error below 1.5e-7), for the normal curve's areas */
  function erf(x){ const s = Math.sign(x), t = 1/(1 + .3275911*Math.abs(x)); const y = 1 - (((((1.061405429*t - 1.453152027)*t) + 1.421413741)*t - .284496736)*t + .254829592)*t*Math.exp(-x*x); return s*y; }
  const normPdf = (x, mu=0, sd=1)=> Math.exp(-((x - mu)**2)/(2*sd*sd))/(sd*Math.sqrt(2*Math.PI));
  const normCdf = (x, mu=0, sd=1)=> .5*(1 + erf((x - mu)/(sd*Math.SQRT2)));
  function normalSample(n, mu, sd, seed){ const r = rng(seed); return Array.from({length:n}, ()=> mu + sd*gauss(r)); }
  /* counts in equal-width bins from lo to hi; values outside are clipped into the end bins */
  function histogram(a, lo, hi, bins){ const c = new Array(bins).fill(0), w = (hi - lo)/bins; a.forEach(x=>{ c[Math.max(0, Math.min(bins - 1, Math.floor((x - lo)/w)))]++; }); return c; }

  /* ---------- probability by counting ---------- */
  /* a run of a simple experiment: every trial's outcome, and whether it counted as the event */
  const EXPERIMENTS = {
    heads: {name:'a coin lands heads', p:1/2, roll:r=> r() < .5 ? 'H' : 'T', hit:o=> o==='H'},
    six: {name:'a die shows 6', p:1/6, roll:r=> 1 + Math.floor(r()*6), hit:o=> o===6},
    seven: {name:'two dice add up to 7', p:6/36, roll:r=>{ const a = 1 + Math.floor(r()*6), b = 1 + Math.floor(r()*6); return a + '+' + b; }, hit:o=>{ const [a, b] = o.split('+').map(Number); return a + b===7; }},
  };
  function experiment(kind, n, seed){ const E = EXPERIMENTS[kind], r = rng(seed); let hits = 0; return Array.from({length:n}, (_, i)=>{ const o = E.roll(r), h = E.hit(o); hits += h; return {o, h, freq:hits/(i + 1)}; }); }
  /* Bayes on a whole population of people, counted rather than looked up: how many are ill, how many test positive */
  function bayesCounts(pop, prevalence, sensitivity, falsePos){
    const ill = Math.round(pop*prevalence), well = pop - ill;
    const tp = Math.round(ill*sensitivity), fn = ill - tp, fp = Math.round(well*falsePos), tn = well - fp;
    return {pop, ill, well, tp, fn, fp, tn, pos:tp + fp, posterior: tp + fp ? tp/(tp + fp) : 0,
      formula: (prevalence*sensitivity)/(prevalence*sensitivity + (1 - prevalence)*falsePos)};
  }

  /* ---------- slopes ---------- */
  const FUNCS = {
    square: {name:'x²', tex:'x²', f:x=> x*x, d:x=> 2*x, dtex:'2x', lo:-3, hi:3},
    cube: {name:'x³ − 3x', tex:'x³ − 3x', f:x=> x**3 - 3*x, d:x=> 3*x*x - 3, dtex:'3x² − 3', lo:-2.4, hi:2.4},
    sine: {name:'sin x', tex:'sin x', f:Math.sin, d:Math.cos, dtex:'cos x', lo:-3.2, hi:3.2},
  };
  /* the slope of the straight line through (x, f(x)) and (x+h, f(x+h)) */
  const secant = (f, x, h)=> (f(x + h) - f(x))/h;
  /* a bowl with a tilt, f(x, y) = x² + 2y² + xy − 2x: its partial slopes are 2x + y − 2 and 4y + x */
  const BOWL = {f:(x, y)=> x*x + 2*y*y + x*y - 2*x, dx:(x, y)=> 2*x + y - 2, dy:(x, y)=> 4*y + x, tex:'x² + 2y² + xy − 2x', dxtex:'2x + y − 2', dytex:'4y + x'};
  const HILL = {f:(x, y)=> Math.sin(x)*Math.cos(y) + .1*(x*x + y*y), dx:(x, y)=> Math.cos(x)*Math.cos(y) + .2*x, dy:(x, y)=> -Math.sin(x)*Math.sin(y) + .2*y, tex:'sin x · cos y + 0.1(x² + y²)', dxtex:'cos x · cos y + 0.2x', dytex:'−sin x · sin y + 0.2y'};
  /* walk downhill on a surface: p ← p − rate · gradient */
  function descend2(S, x, y, rate, steps){ const path = [[x, y, S.f(x, y)]]; for(let i = 0; i < steps; i++){ const gx = S.dx(x, y), gy = S.dy(x, y); x -= rate*gx; y -= rate*gy; path.push([x, y, S.f(x, y)]); if(!isFinite(x) || Math.abs(x) > 1e6) break; } return path; }

  /* ---------- losses and the line that learns ---------- */
  const predictLine = (w, b, xs)=> xs.map(x=> w*x + b);
  const mse = (y, p)=> mean(y.map((v, i)=> (v - p[i])**2));
  const mae = (y, p)=> mean(y.map((v, i)=> Math.abs(v - p[i])));
  /* the gradient of the mean squared error of y ≈ w·x + b, with respect to w and to b */
  function lineGrad(xs, ys, w, b){ const n = xs.length; let gw = 0, gb = 0; xs.forEach((x, i)=>{ const e = w*x + b - ys[i]; gw += 2*e*x/n; gb += 2*e/n; }); return [gw, gb]; }
  /* full-batch gradient descent on a straight line. Each record is the state before that update */
  function fitLine(xs, ys, w, b, rate, steps){
    const out = [];
    for(let i = 0; i <= steps; i++){
      const p = predictLine(w, b, xs), loss = mse(ys, p), [gw, gb] = lineGrad(xs, ys, w, b);
      out.push({i, w, b, loss, gw, gb});
      if(i===steps || !isFinite(loss) || loss > 1e12) break;
      w -= rate*gw; b -= rate*gb;
    }
    return out;
  }
  /* the exact best line (least squares), to compare with what descent reaches */
  function leastSquares(xs, ys){ const mx = mean(xs), my = mean(ys); const sxx = sum(xs.map(x=> (x - mx)**2)), sxy = sum(xs.map((x, i)=> (x - mx)*(ys[i] - my))); const w = sxy/sxx; return {w, b: my - w*mx}; }
  /* a small seeded dataset that roughly follows y = w·x + b */
  function lineData(n, w, b, noise, seed, lo=0, hi=10){ const r = rng(seed); const xs = Array.from({length:n}, (_, i)=> +(lo + (hi - lo)*(i + .5)/n + (r() - .5)*(hi - lo)/n*.8).toFixed(2)); return {xs, ys: xs.map(x=> +(w*x + b + noise*gauss(r)).toFixed(2))}; }
  /* binary cross-entropy (log loss) for probabilities p of the true class being 1 */
  const logLoss = (y, p)=> mean(y.map((v, i)=>{ const q = Math.min(1 - 1e-15, Math.max(1e-15, p[i])); return -(v*Math.log(q) + (1 - v)*Math.log(1 - q)); }));
  const huber = (y, p, d=1)=> mean(y.map((v, i)=>{ const a = Math.abs(v - p[i]); return a <= d ? .5*a*a : d*(a - .5*d); }));

  /* ---------- how models learn: datasets, splits, fits ---------- */
  /* a seeded shuffle of 0..n-1 (Fisher-Yates) */
  function shuffle(n, seed){ const r = rng(seed), a = [...Array(n).keys()]; for(let i = n - 1; i > 0; i--){ const j = Math.floor(r()*(i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  /* hold out a share of the rows for testing; the rest are for training */
  function split(n, testShare, seed){ const s = shuffle(n, seed), t = Math.round(n*testShare); return {test:s.slice(0, t).sort((a, b)=> a - b), train:s.slice(t).sort((a, b)=> a - b)}; }
  const r2 = v => +v.toFixed(2);
  /* labelled clouds of points around centres: class k sits around centres[k] */
  function blobs(centres, per, spread, seed){ const r = rng(seed), X = [], y = []; centres.forEach((c, k)=>{ for(let i = 0; i < per; i++){ X.push([r2(c[0] + spread*gauss(r)), r2(c[1] + spread*gauss(r))]); y.push(k); } }); return {X, y}; }
  /* class 0 in a small ring, class 1 in a wide ring around it: no straight line can split them */
  function rings(per, seed){ const r = rng(seed), X = [], y = []; [1, 2.6].forEach((rad, k)=>{ for(let i = 0; i < per; i++){ const a = 2*Math.PI*r(), d = rad + .3*gauss(r); X.push([r2(d*Math.cos(a)), r2(d*Math.sin(a))]); y.push(k); } }); return {X, y}; }
  /* two interlocking half moons */
  function moons(per, noise, seed){ const r = rng(seed), X = [], y = []; for(let k = 0; k < 2; k++) for(let i = 0; i < per; i++){ const t = Math.PI*r(); const x = k ? 1 - Math.cos(t) : Math.cos(t), z = k ? .5 - Math.sin(t) : Math.sin(t); X.push([r2(x + noise*gauss(r)), r2(z + noise*gauss(r))]); y.push(k); } return {X, y}; }
  /* Pearson correlation: +1 rises together, −1 one falls as the other rises, 0 no straight-line link */
  function corr(a, b){ const ma = mean(a), mb = mean(b); let sab = 0, saa = 0, sbb = 0; a.forEach((x, i)=>{ sab += (x - ma)*(b[i] - mb); saa += (x - ma)**2; sbb += (b[i] - mb)**2; }); return sab/Math.sqrt(saa*sbb); }
  /* solve A·x = b by Gaussian elimination with partial pivoting */
  function solve(A, b){ const n = b.length, M = A.map((r, i)=> [...r, b[i]]);
    for(let c = 0; c < n; c++){ let p = c; for(let r = c + 1; r < n; r++) if(Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r; [M[c], M[p]] = [M[p], M[c]];
      if(Math.abs(M[c][c]) < 1e-300) throw new Error('singular system'); for(let r = c + 1; r < n; r++){ const f = M[r][c]/M[c][c]; for(let k = c; k <= n; k++) M[r][k] -= f*M[c][k]; } }
    const x = new Array(n).fill(0); for(let r = n - 1; r >= 0; r--){ let s = M[r][n]; for(let k = r + 1; k < n; k++) s -= M[r][k]*x[k]; x[r] = s/M[r][r]; } return x; }
  /* least squares with any number of features, by the normal equations; lam > 0 adds ridge (L2) regularisation that
     shrinks every weight except the intercept: minimises mean((y − X·w − b)²) + lam·Σw² */
  function linearFit(X, y, lam=0){ const n = X.length, A = X.map(r=> [1, ...r]), d = A[0].length;
    const G = Array.from({length:d}, (_, i)=> Array.from({length:d}, (_, j)=> sum(A.map(r=> r[i]*r[j])) + (i===j && i > 0 ? n*lam : 0)));
    const c = solve(G, Array.from({length:d}, (_, i)=> sum(A.map((r, k)=> r[i]*y[k])))); return {b:c[0], w:c.slice(1)}; }
  const linearPredict = (m, X)=> X.map(r=> dot(m.w, r) + m.b);
  /* polynomial curves: features x, x², …, x^deg */
  const powers = (x, deg)=> Array.from({length:deg}, (_, i)=> x**(i + 1));
  const polyFit = (xs, ys, deg, lam=0)=> deg ? linearFit(xs.map(x=> powers(x, deg)), ys, lam) : {b:mean(ys), w:[]};
  const polyAt = (m, x)=> m.b + dot(m.w, powers(x, m.w.length));
  /* full-batch gradient descent on y ≈ X·w + b with any number of features; one record per update (before it) */
  function linearGD(X, y, w, b, rate, steps){ const n = X.length, out = []; w = w.slice();
    for(let i = 0; i <= steps; i++){ const e = X.map((r, k)=> dot(w, r) + b - y[k]), loss = mean(e.map(v=> v*v));
      const gw = w.map((_, j)=> 2*sum(e.map((v, k)=> v*X[k][j]))/n), gb = 2*mean(e); out.push({i, w:w.slice(), b, loss, gw, gb});
      if(i===steps || !isFinite(loss) || loss > 1e12) break; w = w.map((v, j)=> v - rate*gw[j]); b -= rate*gb; }
    return out; }
  /* mini-batch gradient descent on a line: shuffle each epoch, update after every batch. batch = n is full batch,
     batch = 1 is stochastic. Each record is the state after an update, with the loss on all the data */
  function lineSGD(xs, ys, w, b, rate, epochs, batch, seed){ const n = xs.length, out = [{u:0, epoch:0, w, b, loss:mse(ys, predictLine(w, b, xs))}];
    for(let e = 0; e < epochs; e++){ const ord = shuffle(n, seed*1000 + e);
      for(let s = 0; s < n; s += batch){ const idx = ord.slice(s, s + batch); const [gw, gb] = lineGrad(idx.map(i=> xs[i]), idx.map(i=> ys[i]), w, b);
        w -= rate*gw; b -= rate*gb; out.push({u:out.length, epoch:e + 1, w, b, loss:mse(ys, predictLine(w, b, xs)), batch:idx}); } }
    return out; }
  /* standardise each column: subtract its mean, divide by its spread (÷ n, as scikit-learn's StandardScaler) */
  function standardize(X){ const cols = transpose(X), mu = cols.map(c=> mean(c)), sd = cols.map(c=> std(c)); return {mu, sd, Z:X.map(r=> r.map((v, j)=> (v - mu[j])/sd[j]))}; }

  /* ---------- yes/no models ---------- */
  const sigmoid = z => 1/(1 + Math.exp(-z));
  /* logistic regression by full-batch gradient descent on log loss; one record per update (before it) */
  function logisticGD(X, y, w, b, rate, steps){ const n = X.length, out = []; w = w.slice();
    for(let i = 0; i <= steps; i++){ const p = X.map(r=> sigmoid(dot(w, r) + b)), e = p.map((v, k)=> v - y[k]);
      const gw = w.map((_, j)=> sum(e.map((v, k)=> v*X[k][j]))/n), gb = mean(e); out.push({i, w:w.slice(), b, loss:logLoss(y, p), acc:mean(p.map((v, k)=> +((v >= .5)===(y[k]===1)))), gw, gb});
      if(i===steps) break; w = w.map((v, j)=> v - rate*gw[j]); b -= rate*gb; }
    return out; }
  const sqDist = (a, b)=> a.reduce((s, x, i)=> s + (x - b[i])**2, 0);
  /* k nearest neighbours: the k closest training points vote; a tie goes to the class of the nearest of the tied */
  function knn(X, y, q, k){ const nb = X.map((r, i)=> ({i, d:Math.sqrt(sqDist(r, q))})).sort((a, b)=> a.d - b.d || a.i - b.i).slice(0, k);
    const votes = {}; nb.forEach(o=>{ votes[y[o.i]] = (votes[y[o.i]] || 0) + 1; }); const top = Math.max(...Object.values(votes));
    const label = y[nb.find(o=> votes[y[o.i]]===top).i]; return {label, nbrs:nb, votes}; }
  /* k-means: start from k of the points (seeded), then repeat: assign each point to its nearest centre, move each
     centre to the mean of its points. One record per half-step */
  function kmeans(X, k, seed, maxIter=20){ let C = shuffle(X.length, seed).slice(0, k).map(i=> X[i].slice()); const out = []; let prev = null;
    for(let it = 0; it < maxIter; it++){ const a = X.map(p=>{ let best = 0; C.forEach((c, j)=>{ if(sqDist(p, c) < sqDist(p, C[best])) best = j; }); return best; });
      const inertia = sum(X.map((p, i)=> sqDist(p, C[a[i]]))); out.push({it, kind:'assign', C:C.map(c=> c.slice()), a, inertia});
      if(prev && prev.every((v, i)=> v===a[i])) break; prev = a;
      C = C.map((c, j)=>{ const m = X.filter((_, i)=> a[i]===j); return m.length ? [mean(m.map(p=> p[0])), mean(m.map(p=> p[1]))] : c; });
      out.push({it, kind:'move', C:C.map(c=> c.slice()), a, inertia:sum(X.map((p, i)=> sqDist(p, C[a[i]])))}); }
    return out; }
  const accuracy = (y, p)=> mean(y.map((v, i)=> +(v===p[i])));

  return {rng, gauss, dot, add, sub, scale, norm, cosine, angleDeg, transpose, matmul, matvec, det2,
    sum, mean, median, variance, std, erf, normPdf, normCdf, normalSample, histogram,
    EXPERIMENTS, experiment, bayesCounts, FUNCS, secant, BOWL, HILL, descend2,
    predictLine, mse, mae, lineGrad, fitLine, leastSquares, lineData, logLoss, huber,
    shuffle, split, blobs, rings, moons, corr, solve, linearFit, linearPredict, powers, polyFit, polyAt, linearGD, lineSGD, standardize,
    sigmoid, logisticGD, sqDist, knn, kmeans, accuracy};
})();
if(typeof module!=='undefined' && module.exports) module.exports = ML;
