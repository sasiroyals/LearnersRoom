/* 52-ml-0c-eval.js: how to judge a model, added to ML (52-ml-0-engine.js). Plain functions with no page code;
   tests/ml/check_ml.py compares each one with scikit-learn on fixed inputs.

   y holds true classes (0 or 1, 1 = the class we hunt for), pred holds predicted classes, s holds scores
   (higher = more likely class 1). Folds and samples take a seed, so every run replays exactly. */
(function(M){
  const {sum, mean, rng, shuffle} = M;

  /* the four counts behind every classification metric */
  function confusion(y, pred){ const c = {tp:0, fp:0, tn:0, fn:0}; y.forEach((v, i)=>{ const p = pred[i]; if(v && p) c.tp++; else if(!v && p) c.fp++; else if(!v && !p) c.tn++; else c.fn++; }); return c; }
  /* zero_division = 0, as scikit-learn reports when nothing was predicted positive */
  function rates(c){ const n = c.tp + c.fp + c.tn + c.fn, prec = c.tp + c.fp ? c.tp/(c.tp + c.fp) : 0, rec = c.tp + c.fn ? c.tp/(c.tp + c.fn) : 0;
    return {acc:(c.tp + c.tn)/n, prec, rec, f1: prec + rec ? 2*prec*rec/(prec + rec) : 0, spec: c.tn + c.fp ? c.tn/(c.tn + c.fp) : 0, fpr: c.tn + c.fp ? c.fp/(c.tn + c.fp) : 0}; }
  const threshold = (s, t)=> s.map(v=> +(v >= t));

  /* ROC: one point per distinct score, from the strictest threshold (nothing flagged) to the loosest (everything);
     like scikit-learn's roc_curve(drop_intermediate=False) */
  function roc(y, s){ const P = sum(y), N = y.length - P, o = s.map((v, i)=> i).sort((a, b)=> s[b] - s[a]);
    const fpr = [0], tpr = [0], thr = [Infinity]; let tp = 0, fp = 0;
    o.forEach((i, k)=>{ if(y[i]) tp++; else fp++; if(k===o.length - 1 || s[o[k + 1]]!==s[i]){ fpr.push(fp/N); tpr.push(tp/P); thr.push(s[i]); } });
    return {fpr, tpr, thr}; }
  const trapz = (x, y)=> x.reduce((a, _, i)=> i ? a + (x[i] - x[i - 1])*(y[i] + y[i - 1])/2 : 0, 0);
  const rocAuc = (y, s)=>{ const R = roc(y, s); return trapz(R.fpr, R.tpr); };
  /* precision-recall pairs per threshold and average precision = Σ (Rₙ − Rₙ₋₁)·Pₙ (scikit-learn's definition) */
  function prc(y, s){ const R = roc(y, s), P = sum(y), N = y.length - P, prec = [], rec = [];
    R.thr.forEach((t, i)=>{ if(!i) return; const tp = R.tpr[i]*P, fp = R.fpr[i]*N; prec.push(tp/(tp + fp)); rec.push(R.tpr[i]); });
    return {prec, rec, thr:R.thr.slice(1)}; }
  function averagePrecision(y, s){ const C = prc(y, s); let ap = 0, prev = 0; C.rec.forEach((r, i)=>{ ap += (r - prev)*C.prec[i]; prev = r; }); return ap; }

  /* regression errors */
  const rmse = (y, p)=> Math.sqrt(M.mse(y, p));
  function r2(y, p){ const m = mean(y), tot = sum(y.map(v=> (v - m)**2)); return 1 - sum(y.map((v, i)=> (v - p[i])**2))/tot; }

  /* k folds over n rows after one seeded shuffle; fold sizes differ by at most one, the larger ones first (like KFold) */
  function kfold(n, k, seed){ const s = seed==null ? [...Array(n).keys()] : shuffle(n, seed), out = []; let at = 0;
    for(let f = 0; f < k; f++){ const size = Math.floor(n/k) + (f < n % k ? 1 : 0), test = s.slice(at, at + size).sort((a, b)=> a - b); at += size;
      const inTest = new Set(test); out.push({test, train:[...Array(n).keys()].filter(i=> !inTest.has(i))}); }
    return out; }
  /* fitScore(trainIdx, testIdx) -> number, run once per fold */
  function crossVal(n, k, seed, fitScore){ const folds = kfold(n, k, seed), scores = folds.map(f=> fitScore(f.train, f.test)); return {folds, scores, mean:mean(scores), sd:M.std(scores)}; }

  /* nearest centroid: the class whose average point is closest (scikit-learn's NearestCentroid) */
  function centroidFit(X, y){ const K = Math.max(...y) + 1; return Array.from({length:K}, (_, c)=>{ const R = X.filter((_, i)=> y[i]===c); return R[0].map((_, j)=> mean(R.map(r=> r[j]))); }); }
  const centroidPredict = (C, x)=> C.reduce((b, c, k)=> M.sqDist(x, c) < M.sqDist(x, C[b]) ? k : b, 0);
  /* indices of the m columns most correlated (in size) with y: the same ranking as scikit-learn's f_classif for two classes */
  function topFeatures(X, y, m){ const cols = X[0].length, score = Array.from({length:cols}, (_, j)=> Math.abs(M.corr(X.map(r=> r[j]), y)));
    return score.map((v, j)=> j).sort((a, b)=> score[b] - score[a] || a - b).slice(0, m).sort((a, b)=> a - b); }

  /* rows of plain noise: n rows, d columns of standard normal numbers and a random 0/1 label unrelated to them */
  function noiseData(n, d, seed){ const r = rng(seed); return {X:Array.from({length:n}, ()=> Array.from({length:d}, ()=> +M.gauss(r).toFixed(4))), y:Array.from({length:n}, (_, i)=> i % 2)}; }

  Object.assign(M, {confusion, rates, threshold, roc, trapz, rocAuc, prc, averagePrecision, rmse, r2, kfold, crossVal, centroidFit, centroidPredict, topFeatures, noiseData});
  if(typeof module!=='undefined' && module.exports && typeof ML==='undefined') module.exports = M;
})(typeof ML!=='undefined' ? ML : require('./52-ml-0b-algo.js'));
