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

  return {rng, gauss, dot, add, sub, scale, norm, cosine, angleDeg, transpose, matmul, matvec, det2,
    sum, mean, median, variance, std, erf, normPdf, normCdf, normalSample, histogram,
    EXPERIMENTS, experiment, bayesCounts, FUNCS, secant, BOWL, HILL, descend2,
    predictLine, mse, mae, lineGrad, fitLine, leastSquares, lineData, logLoss, huber};
})();
if(typeof module!=='undefined' && module.exports) module.exports = ML;
